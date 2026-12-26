/* =====================================================================
   صائد المتخفّين 🎯 — لعبة تمويه ثلاثية الأبعاد
   لاعب واحد «قناص» فوق سطح مبنى، والباقين «متخفّين» وسط حشد شخصيات آلية (NPC)
   كلها بنفس الشكل بالضبط. المتخفّي يجمع العملات والجواهر والصناديق ويحاول يتصرف مثل الحشد،
   والقناص يراقب بالمنظار ويحاول يصيب اللاعبين الحقيقيين قبل ما يخلص الوقت.
   القناص يتبدّل كل جولة، وكل لاعب ياخذ دور القناص مرة وحدة.

   • ما فيه أي اسم أو علامة أو لون يفرّق اللاعب الحقيقي عن الآلي (ولا حتى للهوست).
   • حركة الشخصيات الآلية «محددة سلفًا» من رقم بذرة الجولة: كل جهاز يحسبها بنفسه وتطلع متطابقة
     بكل الشاشات بدون ما تنرسل على الشبكة. اللي ينرسل بس: مواقع المتخفّين، الأغراض، الطلقات.
   • جهاز الهوست هو المرجع: يتحقق من سرعة الحركة والتصادم، ومن مسافة الجمع (كل غرض ينجمع مرة وحدة)،
     ومن مسار الطلقة (يحسب مواقع الكل لحظة الإطلاق، وأول جسم يقطعه الشعاع هو المصاب).
   • الفلوس (بالدولار بالضبط، التسعيرة 1:1 من PRIZE0 في content.js):
     كنز $700 (1 بالماب) · جوهرة $300 (2) · كوينز $100 (3). الغرض اللي ينأخذ يختفي، وبعد فترة يطلع غيره بمكان بعيد
     المتخفّي الصامد ياخذ $300 كل 30 ثانية، والقناص $1000 على كل لاعب يصيده.
   • القناص عنده 3 محاولات: كل شخصية آلية يصيبها تحسب محاولة، وبعد الثالثة تنتهي الجولة ويجي القناص اللي بعده.
   • الوقوف: اللي يوقف 5 ثواني بمكانه يجيه تحذير، ولو ما تحرك خلال ثانيتين يصير أحمر بالكامل 3 ثواني (وقت أخذ الغرض ما ينحسب).
   ===================================================================== */
(function () {
  "use strict";
  const N = window.NET;
  if (!N) return;
  const { esc, TC } = N;

  /* ---------------- الإعدادات ---------------- */
  /* v: المكافأة، n: العدد الموجود بالماب دايمًا، t: وقت الأخذ */
  const KIND = {
    chest: { v: 700, n: 1, t: 4000, nm: "كنز" },
    gem: { v: 300, n: 2, t: 2500, nm: "جوهرة" },
    coin: { v: 100, n: 3, t: 800, nm: "كوينز" },
  };
  const SNIPE = 1000; /* مكافأة القناص على كل لاعب */
  const TRIES = 3; /* كم شخصية آلية يقدر يصيب قبل ما يخرج */
  const SURV = 300,
    SURV_T = 30000; /* مكافأة الصمود للمتخفّي */
  const STILL = 5000, /* وقوف قبل التحذير */
    WARN = 2000, /* مهلة التحذير */
    RED = 3000, /* مدة اللون الأحمر */
    STILL_R = 0.5; /* لازم يبعد هالمسافة (متر) عشان تنحسب حركة */
  /* مفاجآت الماب: 3 بكل جولة بترتيب عشوائي (المدة بالثواني) */
  const FX = {
    smoke: { d: 11, t: "💨 دخان! القناص ما يشوف هالجهة" },
    dance: { d: 6, t: "🕺 الحشد يرقص! وقف مكانك وارقص معهم" },
    gold: { d: 13, t: "🪙 مطر ذهبي! كوينز زيادة عند النافورة" },
  };
  const GOLD_N = 5;
  const LIM = 90; /* مدة الجولة بالثواني */
  const RELOAD = 1100; /* بين كل طلقة وطلقة */
  const RESPAWN = { chest: 22000, gem: 14000, coin: 9000 }; /* بعد هالوقت يطلع غيره بمكان بعيد */
  const TAUNT = 200, TAUNT_CD = 14000, /* صفير المتخفّي: فلوس مقابل إنه يكشف منطقته */
    PING = 4500, SCAN_R = 4.6, TAUNT_R = 3.4;
  const INTRO = 6000,
    INTRO2 = 3600, /* الجولات اللي بعد الأولى تبدأ أسرع */
    RRES = 1700; /* نتيجة سريعة ثم الجولة الجاية على طول */
  const WALK = 1.45,
    RUN = 3.1; /* سرعة المتخفّي (الآليين يمشون بين 1.05 و1.5) */
  const PICK_R = 1.7;
  const BODY_R = 0.42,
    BODY_H = 1.75; /* جسم الإصابة */
  const NPC_OPT = { s: 12, m: 16, l: 24 };
  const M$ = (p) => {
    const T = window.TFH_MONEY;
    const r = T ? T.rate("hnt") : 1;
    const v = Math.round((+p || 0) * r);
    return T ? T.fmt(v) : "$" + v;
  };
  const av = (k) => (k ? "img/ui/av_" + String(k).replace(/[^a-z]/g, "") + ".webp" : "img/ui/av_blue.webp");
  const rint = (k) => {
    try {
      const a = new Uint32Array(1);
      crypto.getRandomValues(a);
      return a[0] % k;
    } catch (e) {
      return Math.floor(Math.random() * k);
    }
  };

  /* =================== المحاكاة المشتركة (نفس النتيجة بكل جهاز) =================== */
  const SIM = (function () {
    const HALF = 13.6; /* حدود الساحة المفتوحة للمشي */
    function rng(s) {
      return () => {
        s |= 0;
        s = (s + 0x6d2b79f5) | 0;
        let t = Math.imul(s ^ (s >>> 15), 1 | s);
        t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
        return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
      };
    }
    /* العوائق: دوائر {c:1,x,y,r} أو مستطيلات {x,y,w,h} (w على x و h على y) */
    const OBS = [
      { c: 1, x: 0, y: 0, r: 2.5, k: "fountain" },
      { x: 0, y: 4.3, w: 1.7, h: 0.55, k: "bench" },
      { x: 0, y: -4.3, w: 1.7, h: 0.55, k: "bench" },
      { x: 4.3, y: 0, w: 0.55, h: 1.7, k: "bench" },
      { x: -4.3, y: 0, w: 0.55, h: 1.7, k: "bench" },
      { c: 1, x: 7.6, y: 7.6, r: 0.85, k: "palm" },
      { c: 1, x: -7.6, y: 7.6, r: 0.85, k: "palm" },
      { c: 1, x: 7.6, y: -7.6, r: 0.85, k: "palm" },
      { c: 1, x: -7.6, y: -7.6, r: 0.85, k: "palm" },
      { x: -10.6, y: -2.6, w: 2.0, h: 3.4, k: "stall", rot: 1 },
      { x: 10.6, y: 2.6, w: 2.0, h: 3.4, k: "stall", rot: 3 },
      { x: 2.6, y: -10.6, w: 3.4, h: 2.0, k: "stall", rot: 0 },
      { x: -2.6, y: 10.6, w: 3.4, h: 2.0, k: "stall", rot: 2 },
      { x: -5.2, y: -10.4, w: 3.0, h: 0.95, k: "hedge" },
      { x: 5.2, y: 10.4, w: 3.0, h: 0.95, k: "hedge" },
      { x: 10.4, y: -5.2, w: 0.95, h: 3.0, k: "hedge" },
      { x: -10.4, y: 5.2, w: 0.95, h: 3.0, k: "hedge" },
      { x: -12.4, y: -8.2, w: 1.0, h: 1.0, k: "crate" },
      { x: 12.4, y: 8.2, w: 1.0, h: 1.0, k: "crate" },
      { x: 8.2, y: -12.4, w: 1.0, h: 1.0, k: "crate" },
      { x: -8.2, y: 12.4, w: 1.0, h: 1.0, k: "crate" },
    ];
    function clear(x, y, pad) {
      if (Math.abs(x) > HALF - pad + 0.35 || Math.abs(y) > HALF - pad + 0.35) return false;
      for (const o of OBS) {
        if (o.c) {
          if (Math.hypot(x - o.x, y - o.y) < o.r + pad) return false;
        } else if (Math.abs(x - o.x) < o.w / 2 + pad && Math.abs(y - o.y) < o.h / 2 + pad) return false;
      }
      return true;
    }
    function los(ax, ay, bx, by, pad) {
      const d = Math.hypot(bx - ax, by - ay),
        n = Math.max(1, Math.ceil(d / 0.3));
      for (let i = 0; i <= n; i++) {
        const k = i / n;
        if (!clear(ax + (bx - ax) * k, ay + (by - ay) * k, pad)) return false;
      }
      return true;
    }
    /* إزاحة نقطة برا العوائق وداخل الساحة (للاعب الحقيقي) */
    function push(x, y, rad) {
      const lim = HALF - rad + 0.35;
      for (let it = 0; it < 3; it++) {
        for (const o of OBS) {
          if (o.c) {
            const dx = x - o.x,
              dy = y - o.y,
              d = Math.hypot(dx, dy),
              m = o.r + rad;
            if (d < m) {
              const k = d > 1e-6 ? m / d : 0;
              x = d > 1e-6 ? o.x + dx * k : o.x + m;
              y = d > 1e-6 ? o.y + dy * k : o.y;
            }
          } else {
            const ex = o.w / 2 + rad,
              ey = o.h / 2 + rad,
              lx = x - o.x,
              ly = y - o.y;
            if (Math.abs(lx) < ex && Math.abs(ly) < ey) {
              if (ex - Math.abs(lx) < ey - Math.abs(ly)) x = o.x + Math.sign(lx || 1) * ex;
              else y = o.y + Math.sign(ly || 1) * ey;
            }
          }
        }
        x = Math.max(-lim, Math.min(lim, x));
        y = Math.max(-lim, Math.min(lim, y));
      }
      return [x, y];
    }
    /* شبكة نقاط المشي، وكل نقطة تعرف النقاط اللي تشوفها بخط مستقيم */
    let NODES = null;
    function nodes() {
      if (NODES) return NODES;
      const L = [];
      for (let i = -7; i <= 7; i++)
        for (let j = -7; j <= 7; j++) {
          const x = i * 1.8,
            y = j * 1.8;
          if (clear(x, y, 0.95)) L.push({ x, y, v: [] });
        }
      for (let a = 0; a < L.length; a++)
        for (let b = a + 1; b < L.length; b++) {
          const d = Math.hypot(L[a].x - L[b].x, L[a].y - L[b].y);
          if (d < 2.4 || d > 11) continue;
          if (los(L[a].x, L[a].y, L[b].x, L[b].y, 0.8)) {
            L[a].v.push(b);
            L[b].v.push(a);
          }
        }
      NODES = L;
      return L;
    }
    /* جدول حركة شخصية آلية: مقاطع متتالية (مشي، وقفة، التفات، التقاط وهمي) */
    function npc(seed, i) {
      const r = rng((seed | 0) * 7919 + i * 104729 + 17);
      const L = nodes();
      let ni = Math.floor(r() * L.length);
      const jx = () => (r() - 0.5) * 0.7;
      let x = L[ni].x + jx(),
        y = L[ni].y + jx();
      let h = r() * Math.PI * 2;
      const segs = [];
      let t = 0,
        dist = 0,
        last = -1;
      const look = r() * 10;
      /* بداية: وقفة قصيرة بأطوال مختلفة عشان ما يتحركون كلهم بنفس اللحظة */
      segs.push({ k: "idle", t0: -30, t1: r() * 1.6, x0: x, y0: y, x1: x, y1: y, h0: h, h1: h, d0: 0 });
      t = segs[0].t1;
      function more() {
        const q = r();
        let s;
        if (q < 0.64) {
          const V = L[ni].v;
          let nj = V.length ? V[Math.floor(r() * V.length)] : ni;
          if (nj === last && V.length > 1) nj = V[Math.floor(r() * V.length)];
          const tx = L[nj].x + jx(),
            ty = L[nj].y + jx();
          const d = Math.hypot(tx - x, ty - y);
          const sp = 1.05 + r() * 0.45;
          const h1 = Math.atan2(tx - x, ty - y);
          s = { k: "walk", t0: t, t1: t + Math.max(0.4, d / sp), x0: x, y0: y, x1: tx, y1: ty, h0: h, h1, d0: dist, sp };
          dist += d;
          last = ni;
          ni = nj;
          x = tx;
          y = ty;
          h = h1;
        } else if (q < 0.79) {
          s = { k: "idle", t0: t, t1: t + 0.8 + r() * 2.2, x0: x, y0: y, x1: x, y1: y, h0: h, h1: h, d0: dist };
        } else if (q < 0.91) {
          /* الآليين ينحنون نفس مدد اللاعبين (1 أو 3 أو 5 ثواني) عشان الانحناء لحاله ما يفضح */
          const w = r();
          s = { k: "pick", t0: t, t1: t + (w < 0.5 ? 1 : w < 0.8 ? 3 : 5), x0: x, y0: y, x1: x, y1: y, h0: h, h1: h, d0: dist };
        } else {
          const h1 = h + (r() - 0.5) * 3.2;
          s = { k: "look", t0: t, t1: t + 1 + r() * 1.4, x0: x, y0: y, x1: x, y1: y, h0: h, h1, d0: dist };
          h = h1;
        }
        segs.push(s);
        t = s.t1;
      }
      let cur = 0;
      const o = {
        look,
        /* الحالة عند الثانية ts من بداية الجولة */
        at(ts) {
          while (t <= ts) more();
          if (segs[cur].t0 > ts) cur = 0;
          while (cur < segs.length - 1 && segs[cur].t1 <= ts) cur++;
          const s = segs[cur];
          const u = Math.max(0, Math.min(1, (ts - s.t0) / Math.max(1e-3, s.t1 - s.t0)));
          const out = { k: s.k, x: s.x0 + (s.x1 - s.x0) * u, y: s.y0 + (s.y1 - s.y0) * u, h: s.h1, d: s.d0, sp: 0, pk: 0, lk: 0 };
          if (s.k === "walk") {
            const tt = ts - s.t0;
            const turn = Math.min(1, tt / 0.35);
            out.h = lerpA(s.h0, s.h1, turn);
            out.d = s.d0 + Math.hypot(out.x - s.x0, out.y - s.y0);
            out.sp = s.sp;
            out.e = Math.max(0, Math.min(1, tt / 0.3, (s.t1 - ts) / 0.3));
          } else if (s.k === "look") out.h = lerpA(s.h0, s.h1, Math.min(1, (ts - s.t0) / 0.6));
          else if (s.k === "pick") out.pk = digPk(ts - s.t0, s.t1 - s.t0);
          if (s.k === "idle" || s.k === "look") out.lk = 1;
          return out;
        },
      };
      return o;
    }
    function lerpA(a, b, k) {
      const d = ((b - a + Math.PI) % (Math.PI * 2) + Math.PI * 2) % (Math.PI * 2) - Math.PI;
      return a + d * k;
    }
    /* منحنى الانحناء لأخذ غرض: ينزل، يشتغل بيديه، ثم يقوم (0..1 ووسطه أقصى انحناء) */
    function digPk(e, d) {
      if (e < 0 || e > d) return 0;
      const a = 0.35;
      if (e < a) return (e / a) * 0.5;
      if (e > d - a) return 0.5 + ((e - d + a) / a) * 0.5;
      return 0.5 + Math.sin((e - a) * 7) * 0.09;
    }
    /* وقت الرقصة الحشد يوقف مكانه، وبعدها يكمل طريقه من نفس النقطة (نفس الحساب بكل جهاز) */
    function warp(ts, fx) {
      const d = (fx || []).find((q) => q.k === "dance");
      return !d || ts <= d.s ? ts : ts < d.s + d.d ? d.s : ts - d.d;
    }
    const fxOn = (fx, k, ts) => (fx || []).find((q) => q.k === k && ts >= q.s && ts < q.s + q.d) || null;
    const cache = new Map();
    function crowd(seed, n) {
      const key = seed + ":" + n;
      if (!cache.has(key)) {
        if (cache.size > 6) cache.clear();
        const A = [];
        for (let i = 0; i < n; i++) A.push(npc(seed, i));
        cache.set(key, A);
      }
      return cache.get(key);
    }
    /* تقاطع شعاع مع جسم واقف (أسطوانة) — يرجع المسافة أو Infinity */
    function rayBody(o, d, x, z, dead) {
      if (dead) return Infinity;
      const ox = o[0] - x,
        oz = o[2] - z;
      const a = d[0] * d[0] + d[2] * d[2];
      if (a < 1e-9) return Infinity;
      const b = 2 * (ox * d[0] + oz * d[2]);
      const c = ox * ox + oz * oz - BODY_R * BODY_R;
      const disc = b * b - 4 * a * c;
      if (disc < 0) return Infinity;
      const sq = Math.sqrt(disc);
      for (const t of [(-b - sq) / (2 * a), (-b + sq) / (2 * a)]) {
        if (t <= 0) continue;
        const yy = o[1] + d[1] * t;
        if (yy >= 0 && yy <= BODY_H) return t;
      }
      /* من فوق (الطلقة نازلة على الراس) */
      if (d[1] < 0) {
        const t = (BODY_H - o[1]) / d[1];
        if (t > 0) {
          const px = ox + d[0] * t,
            pz = oz + d[2] * t;
          if (px * px + pz * pz <= BODY_R * BODY_R) return t;
        }
      }
      return Infinity;
    }
    return { OBS, HALF, clear, los, push, nodes, crowd, rayBody, rng, lerpA, digPk, warp, fxOn };
  })();
  window.HNT_SIM = SIM;

  /* =================== منطق اللعبة (جهاز الهوست) =================== */
  function roster(ctx) {
    return N.SD().flatMap((t) => ctx.team(t).map((p) => ({ pid: p.pid, t, nm: p.name, av: p.av || "" })));
  }
  const HIST = new Map(); /* تاريخ مواقع المتخفّين (ما ينحفظ بحالة اللعبة) */
  function newGame(G) {
    G.ph = "ready";
    G.gid = N.rid(6);
    G.pl = [];
    G.order = [];
    G.rd = 0;
    G.tot = {};
    G.hits = {};
    G.applied = [];
    G.res = null;
  }
  /* إضافة مبلغ لرصيد لاعب (ومعها إشعار يطلع على شاشته) */
  function pay(G, ctx, p, amt, why, key) {
    if (!ctx.add(p.t, amt, "صائد المتخفّين: " + why, `hnt:${G.gid}:${G.rd}:${key}`)) return;
    G.applied.push([p.t, amt]);
    G.tot[p.pid] = (G.tot[p.pid] || 0) + amt;
    G.gain[p.pid] = (G.gain[p.pid] || 0) + amt;
    G.ev[p.pid] = { i: (G.ev[p.pid] ? G.ev[p.pid].i : 0) + 1, a: amt, w: why };
  }
  function spawnItem(G, k, z, far) {
    const L = SIM.nodes();
    for (let tries = 0; tries < 300; tries++) {
      const nd = L[rint(L.length)];
      if (z && Math.hypot(nd.x, nd.y) > 8.5) continue; /* المطر الذهبي حول النافورة */
      const x = +(nd.x + (Math.random() - 0.5) * 1.2).toFixed(2),
        y = +(nd.y + (Math.random() - 0.5) * 1.2).toFixed(2);
      if (!SIM.clear(x, y, 0.5)) continue;
      if (far && tries < 200 && Math.hypot(far[0] - x, far[1] - y) < 8) continue;
      if (G.items.some((it) => Math.hypot(it.x - x, it.y - y) < (z ? 1.1 : tries < 100 ? 2.6 : 1.4))) continue;
      G.items.push({ i: ++G.iseq, k, x, y, z: z || 0 });
      return;
    }
  }
  function startRound(G, ctx) {
    const now = ctx.now();
    const sn = G.order[G.rd];
    G.sn = sn.pid;
    G.seed = 1 + rint(2e9);
    G.hid = G.pl.filter((p) => p.pid !== sn.pid).slice(0, 5);
    /* أرقام خانات عشوائية للمتخفّين (ما تنربط بالأسماء بالترتيب) */
    const slots = [0, 1, 2, 3, 4].slice(0, G.hid.length);
    for (let i = slots.length - 1; i > 0; i--) {
      const j = rint(i + 1);
      [slots[i], slots[j]] = [slots[j], slots[i]];
    }
    G.hp = {};
    const L = SIM.nodes();
    const used = [];
    G.hid.forEach((p, i) => {
      let nd;
      for (let k = 0; k < 40; k++) {
        nd = L[rint(L.length)];
        if (used.every((u) => Math.hypot(u.x - nd.x, u.y - nd.y) > 6)) break;
      }
      used.push(nd);
      G.hp[p.pid] = { s: slots[i], x: nd.x, y: nd.y, h: Math.random() * 6.28, r: 0, t: now, pk: 0, dg: null, dead: 0, red: 0 };
      HIST.set(G.gid + p.pid, [{ t: now, x: nd.x, y: nd.y }]);
    });
    G.items = [];
    G.iseq = 0;
    G.resp = [];
    for (const k in KIND) for (let i = 0; i < KIND[k].n + (G.hid.length > 3 && k !== "chest" ? G.hid.length - 3 : 0); i++) spawnItem(G, k);
    G.gain = {};
    G.ev = {};
    G.sv = 0; /* كم مرة انصرفت مكافأة الصمود */
    G.miss = 0;
    G.out = 0;
    G.dn = {};
    {
      const ks = Object.keys(FX);
      for (let i = ks.length - 1; i > 0; i--) {
        const j = rint(i + 1);
        [ks[i], ks[j]] = [ks[j], ks[i]];
      }
      const p = L[rint(L.length)];
      G.fx = ks.map((k, i) => ({ k, s: G.o.lim < 80 ? 9 + i * 16 + rint(3) : 14 + i * 24 + rint(6), d: FX[k].d, x: +(p.x * 0.7).toFixed(1), y: +(p.y * 0.7).toFixed(1) }));
      G.gold = 0;
    }
    G.shots = [];
    G.rel = 0;
    G.aim = null;
    G.t0 = now + (G.rd ? INTRO2 : INTRO);
    G.png = [];
    G.scan = 0;
    G.hid.forEach((p) => {
      const h = G.hp[p.pid];
      h.an = { x: h.x, y: h.y, t: G.t0 }; /* آخر مكان وقف فيه ومتى */
    });
    G.until = G.t0 + G.o.lim * 1000;
    G.endAt = 0;
    G.rhits = 0;
    G.ph = "intro";
    G.res = null;
    G.mvT = 0;
    ctx.log(`🎯 صائد المتخفّين: الجولة ${G.rd + 1} · القناص ${sn.nm}`, "sys");
  }
  const busy = (G, i) => G.hid.some((p) => G.hp[p.pid].dg && G.hp[p.pid].dg.i === i);
  /* وقوف 5 ثواني ← تحذير ثانيتين ← أحمر 3 ثواني */
  function checkStill(G, ctx, now) {
    let ch = false;
    const dance = SIM.fxOn(G.fx, "dance", (now - G.t0) / 1000);
    G.hid.forEach((p) => {
      const h = G.hp[p.pid];
      if (h.dead) return;
      if (dance) h.an.t = now; /* الوقوف وقت الرقصة مسموح */
      if (h.red && now >= h.red + RED) {
        h.red = 0;
        h.an = { x: h.x, y: h.y, t: now };
        ch = true;
      } else if (!h.red && !h.dg && now >= h.an.t + STILL + WARN) {
        h.red = now;
        ctx.log(`🔴 ${p.nm} وقف كثير وصار ظاهر للقناص`, "act");
        ch = true;
      }
    });
    return ch;
  }
  /* إلغاء الأخذ: وقت الأخذ ما ينحسب وقوف */
  function dropDig(h, now) {
    h.an.t += now - h.pk;
    h.dg = null;
    h.pk = 0;
  }
  /* اللي خلّص وقت الأخذ ياخذ الغرض ومكافأته */
  function finishDigs(G, ctx, now) {
    let ch = false;
    G.hid.forEach((p) => {
      const h = G.hp[p.pid];
      if (!h.dg || now < h.dg.u || h.dg.u > G.until) return;
      const D = h.dg;
      h.dg = null;
      h.pk = 0;
      h.an = { x: h.x, y: h.y, t: now };
      G.items = G.items.filter((q) => q.i !== D.i);
      if (!D.z) G.resp.push({ t: now + RESPAWN[D.k], k: D.k, f: [h.x, h.y] });
      pay(G, ctx, p, KIND[D.k].v, KIND[D.k].nm, "it:" + D.i);
      ch = true;
    });
    return ch;
  }
  function endRound(G, ctx, why) {
    if (G.ph !== "run") return false;
    G.ph = "rres";
    G.resAt = ctx.now();
    const R = G.pl.map((p) => {
      const h = G.hp[p.pid];
      return { pid: p.pid, t: p.t, nm: p.nm, av: p.av, sn: p.pid === G.sn ? 1 : 0, got: G.gain[p.pid] || 0, dead: h ? (h.dead ? 1 : 0) : 0, hits: p.pid === G.sn ? G.rhits || 0 : 0, tot: G.tot[p.pid] || 0 };
    });
    G.res = { rd: G.rd, why, rows: R, sn: G.sn, out: G.out ? 1 : 0, miss: G.miss, hits: G.rhits || 0, npc: Object.keys(G.dn).length };
    ctx.log(`🎯 نهاية الجولة ${G.rd + 1}: ${why}`, "sys");
    return true;
  }
  function hitTest(G, o, d, t, ctx) {
    const ts = SIM.warp((t - G.t0) / 1000, G.fx);
    const C = SIM.crowd(G.seed, G.o.npc);
    let best = Infinity,
      who = null;
    C.forEach((n, i) => {
      const deadAt = G.dn[i];
      if (deadAt && deadAt < t) return;
      const s = n.at(ts);
      const tt = SIM.rayBody(o, d, s.x, s.y, 0);
      if (tt < best) {
        best = tt;
        who = { k: "n", i, x: s.x, y: s.y };
      }
    });
    /* المتخفّي: نجرب مواقعه آخر ثانية (تأخير الشبكة عند القناص) */
    G.hid.forEach((p) => {
      const h = G.hp[p.pid];
      if (!h || h.dead) return;
      const H = HIST.get(G.gid + p.pid) || [{ t: h.t, x: h.x, y: h.y }];
      for (const back of [0, 160, 320, 500, 800]) {
        const q = posAtHist(H, t - back);
        const tt = SIM.rayBody(o, d, q.x, q.y, 0);
        if (tt < best - 0.05) {
          best = tt;
          who = { k: "h", pid: p.pid, x: q.x, y: q.y };
        }
      }
    });
    return { best, who };
  }
  function posAtHist(H, t) {
    if (t <= H[0].t) return H[0];
    for (let i = H.length - 1; i >= 0; i--) {
      if (H[i].t <= t) {
        const a = H[i],
          b = H[i + 1];
        if (!b) return a;
        const k = (t - a.t) / Math.max(1, b.t - a.t);
        return { x: a.x + (b.x - a.x) * k, y: a.y + (b.y - a.y) * k };
      }
    }
    return H[H.length - 1];
  }

  N.reg({
    id: "hnt",
    title: "صائد المتخفّين",
    skin: "gx-hnt",
    how: "",
    defaults: () => ({ npc: "m" }),
    setupHTML(o) {
      return `<div class="nx-opts"><b>عدد الشخصيات الآلية</b><div class="seg2">${[["s", "قليل 12"], ["m", "متوسط 16"], ["l", "كثير 24"]].map(([k, t]) => `<button type="button" data-nx="opt" data-k="npc" data-v="${k}" aria-pressed="${o.npc === k}">${t}</button>`).join("")}</div></div>`;
    },
    check(ctx) {
      return roster(ctx).length < 2 ? "تحتاج لاعبين اثنين على الأقل" : "";
    },
    init(ctx, o) {
      const G = { o: { lim: LIM, npc: NPC_OPT[o.npc] || NPC_OPT.m } };
      newGame(G);
      return G;
    },
    view(G, who, ctx) {
      const now = ctx.now();
      const v = { ph: G.ph, gid: G.gid, rd: G.rd, nr: G.order.length, lim: G.o.lim, n: G.o.npc, tr: G.tr || TRIES };
      const list = G.ph === "ready" ? roster(ctx) : G.pl;
      const live = G.ph === "intro" || G.ph === "run" || G.ph === "rres";
      v.ps = list.map((p) => {
        const h = live && G.hp ? G.hp[p.pid] : null;
        return { pid: p.pid, t: p.t, nm: p.nm, av: p.av, on: ctx.online(p.pid), r: live ? (p.pid === G.sn ? "snp" : h ? (h.dead ? "dead" : "hid") : "out") : "", tot: G.tot[p.pid] || 0 };
      });
      if (live) {
        Object.assign(v, { seed: G.seed, t0: G.t0, until: G.until, sn: G.sn, miss: G.miss, snx: G.out ? 1 : 0, rel: G.rel, endAt: G.endAt });
        v.items = G.items.map((it) => [it.i, it.k, it.x, it.y, it.z || 0]);
        v.fx = G.fx;
        v.png = (G.png || []).filter((q) => now - q.t < PING + 500);
        v.scan = G.scan ? 1 : 0;
        v.hid = G.hid.map((p) => {
          const h = G.hp[p.pid];
          return [h.s, +h.x.toFixed(2), +h.y.toFixed(2), +h.h.toFixed(2), h.r, h.pk, h.dead, h.t, h.dg ? KIND[h.dg.k].t : 0, h.dead ? 0 : h.red];
        });
        v.dn = G.dn;
        v.shots = G.shots;
        v.aim = G.aim;
        v.left = G.hid.filter((p) => !G.hp[p.pid].dead).length;
      }
      if (who.role === "player" && N.isSeat(who.side)) {
        const h = live && G.hp ? G.hp[who.pid] : null;
        v.me = { r: live ? (who.pid === G.sn ? "snp" : h ? (h.dead ? "dead" : "hid") : "out") : "", t: who.side };
        if (h) Object.assign(v.me, { tn: h.tn || 0, s: h.s, x: h.x, y: h.y, h: h.h, dg: h.dg ? h.dg.i : 0, an: h.an, red: h.red });
        if (live) Object.assign(v.me, { got: (G.gain || {})[who.pid] || 0, ev: (G.ev || {})[who.pid] || null });
      }
      if (G.ph === "rres" || G.ph === "final") {
        v.res = G.res;
        v.resAt = G.resAt;
      }
      if (G.ph === "final") v.final = G.final;
      if (who.role === "host") {
        v.status = list.map((p) => {
          const r = (v.ps.find((q) => q.pid === p.pid) || {}).r;
          return { pid: p.pid, sd: p.t, r: "", x: G.ph === "ready" ? "جاهز" : r === "snp" ? "🎯 القناص" : r === "dead" ? "انكشف" : r === "hid" ? "متخفّي" : "—", ok: true, now: false };
        });
        v.ctl =
          G.ph === "ready"
            ? [{ c: "start", t: "▶ ابدأ" }]
            : G.ph === "run" || G.ph === "intro"
              ? [{ c: "force", t: "⏭ أنهِ الجولة الحين", ghost: true }]
              : G.ph === "rres"
                ? [{ c: "next", t: "⏩ الجولة الجاية الحين", ghost: true }]
                : [{ c: "redo", t: "🔁 إعادة اللعبة (تنسحب المكاسب)", ghost: true }];
      }
      return v;
    },
    fast: {
      a: { mv: 1, aim: 1 },
      get(G, pid) {
        if (G.ph !== "run") return 0;
        if (pid === G.sn) return G.aim ? { sd: G.seed, am: G.aim } : 0;
        const h = G.hp && G.hp[pid];
        return h && !h.dead ? { sd: G.seed, i: h.s, x: +h.x.toFixed(2), y: +h.y.toFixed(2), h: +h.h.toFixed(2), r: h.r, t: h.t } : 0;
      },
      ap(v, q) {
        if (v.seed !== q.sd) return;
        if (q.am) return void (v.aim = q.am);
        const H = (v.hid || []).find((x) => x[0] === q.i);
        if (H && !H[6] && q.t > H[7]) (H[1] = q.x), (H[2] = q.y), (H[3] = q.h), (H[4] = q.r), (H[7] = q.t);
      },
    },
    act(G, who, a, d, ctx) {
      if (a === "end") return G.ph === "run" && ctx.now() > G.until ? endRound(G, ctx, "خلص الوقت") : 0;
      if (!["mv", "pk", "px", "pf", "st", "sh", "aim", "tn", "rd"].includes(a)) return "";
      if (!N.isSeat(who.side)) return "المتفرج يشاهد بس";
      const now = ctx.now();
      if (G.ph !== "run" || now < G.t0) return 0;
      d = d || {};
      if (a === "aim") {
        if (who.pid !== G.sn || G.out) return 0;
        const yw = +d.y,
          pt = +d.p;
        if (!isFinite(yw) || !isFinite(pt)) return 0;
        G.aim = { y: +yw.toFixed(3), p: +pt.toFixed(3), z: Math.max(1, Math.min(8, +d.z || 1)), t: now };
        return 2;
      }
      /* كشّاف القناص: مرة بالجولة، يحدد منطقة فيها متخفّي (مو مكانه بالضبط) */
      if (a === "rd") {
        if (who.pid !== G.sn || G.out || G.scan) return 0;
        const L = G.hid.filter((p) => !G.hp[p.pid].dead);
        if (!L.length) return 0;
        const h = G.hp[L[rint(L.length)].pid],
          an = Math.random() * 6.283,
          rr = Math.random() * SCAN_R * 0.75;
        G.scan = now;
        G.png.push({ i: ++G.iseq, x: +(h.x + Math.cos(an) * rr).toFixed(1), y: +(h.y + Math.sin(an) * rr).toFixed(1), r: SCAN_R, t: now, k: "s" });
        ctx.log("📡 القناص شغّل الكشّاف", "act");
        return true;
      }
      if (a === "sh") {
        if (who.pid !== G.sn) return "مو دورك قناص";
        if (G.out) return "خلصت محاولاتك";
        if (now < G.rel - 450) return "إعادة التلقيم…";
        const o = (d.o || []).map(Number),
          dv = (d.d || []).map(Number);
        if (o.length !== 3 || dv.length !== 3 || o.concat(dv).some((x) => !isFinite(x))) return 0;
        const L = Math.hypot(dv[0], dv[1], dv[2]);
        if (L < 1e-6) return 0;
        const dn = dv.map((x) => x / L);
        const t = Math.max(now - 1500, Math.min(now, +d.t || now));
        G.rel = now + RELOAD;
        const { best, who: hit } = hitTest(G, o, dn, t, ctx);
        /* نقطة نهاية الطلقة: الجسم المصاب أو الأرض */
        let tEnd = best;
        if (!isFinite(tEnd)) tEnd = dn[1] < -1e-3 ? -o[1] / dn[1] : 60;
        const end = [o[0] + dn[0] * tEnd, Math.max(0, o[1] + dn[1] * tEnd), o[2] + dn[2] * tEnd].map((x) => +x.toFixed(2));
        const shot = { id: N.rid(5), at: now, o: o.map((x) => +x.toFixed(2)), e: end, k: hit ? hit.k : "" };
        if (hit && hit.k === "n") {
          G.dn[hit.i] = now;
          G.miss++;
          ctx.log(`🎯 القناص أصاب شخصية آلية (المحاولة ${G.miss} من ${G.tr || TRIES})`, "act");
          if (G.miss >= (G.tr || TRIES)) {
            G.out = now + 1700; /* يشوف نتيجة طلقته ثم يخرج */
            G.aim = null;
            ctx.log("🚫 القناص خلّص محاولاته وخرج", "sys");
          }
        } else if (hit && hit.k === "h") {
          const h = G.hp[hit.pid];
          h.dead = now;
          h.dg = null;
          h.pk = 0;
          h.x = +hit.x.toFixed(2);
          h.y = +hit.y.toFixed(2);
          shot.s = h.s;
          G.rhits = (G.rhits || 0) + 1;
          G.hits[G.sn] = (G.hits[G.sn] || 0) + 1;
          const p = G.pl.find((q) => q.pid === hit.pid);
          ctx.log(`💥 القناص كشف ${p ? p.nm : "متخفّي"}!`, "act");
          ctx.toast(hit.pid, "💥 أصابك القناص! انكشفت");
          shot.nm = p ? p.nm : "";
          const sp = G.pl.find((q) => q.pid === G.sn);
          /* ما فيه مكافأة على صيد زميلك بنفس الفريق */
          if (sp && p && sp.t !== p.t) pay(G, ctx, sp, SNIPE, "صيد " + p.nm, "hit:" + hit.pid);
          if (G.hid.every((q) => G.hp[q.pid].dead)) G.endAt = now + 2600;
        }
        G.shots.push(shot);
        if (G.shots.length > 6) G.shots.shift();
        return true;
      }
      const h = G.hp[who.pid];
      if (!h) return 0;
      if (h.dead) return a === "pk" ? "انكشفت، ما تقدر تجمع" : 0;
      if (a === "mv") {
        let x = +d.x,
          y = +d.y;
        if (!isFinite(x) || !isFinite(y)) return 0;
        const dt = Math.max(0.05, (now - h.t) / 1000);
        const maxd = RUN * 1.35 * dt + 0.6;
        const dd = Math.hypot(x - h.x, y - h.y);
        if (dd > maxd) {
          x = h.x + ((x - h.x) * maxd) / dd;
          y = h.y + ((y - h.y) * maxd) / dd;
        }
        [x, y] = SIM.push(x, y, 0.38);
        h.x = x;
        h.y = y;
        h.h = isFinite(+d.h) ? +(+d.h).toFixed(3) : h.h;
        h.r = d.r ? 1 : 0;
        h.t = Math.max((h.t || 0) + 1, Math.min(now, Math.max(now - 500, +d.t || now)));
        /* لو تحرك من مكانه ينلغي الأخذ */
        const mvd = h.dg && Math.hypot(x - h.dg.x, y - h.dg.y) > 0.5;
        if (mvd) dropDig(h, now);
        if (Math.hypot(x - h.an.x, y - h.an.y) > STILL_R) h.an = { x, y, t: now };
        const H = HIST.get(G.gid + who.pid) || [];
        H.push({ t: h.t, x, y });
        while (H.length > 70) H.shift();
        HIST.set(G.gid + who.pid, H);
        /* نوزّع التحديثات بحد أقصى 4 مرات بالثانية للكل */
        return mvd ? true : 2;
      }
      /* صفير: $200 بس المنطقة حولك تبان للقناص */
      if (a === "tn") {
        if (now - (h.tn || 0) < TAUNT_CD) return 0;
        h.tn = now;
        const an = Math.random() * 6.283,
          rr = Math.random() * TAUNT_R * 0.8;
        G.png.push({ i: ++G.iseq, x: +(h.x + Math.cos(an) * rr).toFixed(1), y: +(h.y + Math.sin(an) * rr).toFixed(1), r: TAUNT_R, t: now, k: "t" });
        if (G.png.length > 5) G.png.shift();
        pay(G, ctx, G.pl.find((q) => q.pid === who.pid), TAUNT, "صفير", "tn:" + who.pid + ":" + now);
        return true;
      }
      if (a === "pf") return finishDigs(G, ctx, now) || 0; /* الوقت عند الهوست هو الحكم */
      if (a === "st") return checkStill(G, ctx, now) || 0;
      if (a === "px") {
        if (!h.dg) return 0;
        dropDig(h, now);
        return true;
      }
      if (a === "pk") {
        if (h.dg) return 0;
        const it = G.items.find((q) => q.i === +d.i);
        if (!it) return "سبقك أحد عليه";
        if (Math.hypot(it.x - h.x, it.y - h.y) > PICK_R + 0.6) return "قرّب أكثر";
        if (busy(G, it.i)) return "لاعب ثاني ياخذه الحين";
        h.dg = { i: it.i, k: it.k, z: it.z, x: h.x, y: h.y, u: now + KIND[it.k].t };
        h.pk = now;
        return true;
      }
      return 0;
    },
    ctl(G, c, d, ctx) {
      if (c === "start" && G.ph === "ready") {
        const R = roster(ctx);
        if (R.length < 2) return "تحتاج لاعبين اثنين على الأقل";
        G.pl = R.slice(0, 6);
        /* فوق 4 لاعبين: جولات أقصر (60 ثانية)، ومحاولات القناص بعدد المتخفّين */
        G.o.lim = G.pl.length > 4 ? 60 : LIM;
        G.tr = Math.max(TRIES, G.pl.length - 1);
        /* ترتيب القناصين: كل لاعب مرة وحدة، بترتيب عشوائي */
        const O = G.pl.slice();
        for (let i = O.length - 1; i > 0; i--) {
          const j = rint(i + 1);
          [O[i], O[j]] = [O[j], O[i]];
        }
        G.order = O;
        G.rd = 0;
        G.tot = {};
        startRound(G, ctx);
        return true;
      }
      if (c === "force" && (G.ph === "run" || G.ph === "intro")) {
        if (G.ph === "intro") G.ph = "run";
        return endRound(G, ctx, "الهوست أنهى الجولة");
      }
      if (c === "next" && G.ph === "rres") {
        G.resAt = ctx.now() - RRES;
        return true;
      }
      if (c === "redo" && G.ph === "final") {
        (G.applied || []).forEach(([t, p]) => ctx.add(t, -p, "إعادة صائد المتخفّين: سحب المكاسب"));
        newGame(G);
        ctx.log("الهوست أعاد «صائد المتخفّين»", "sys");
        return true;
      }
      return "";
    },
    tick(G, ctx) {
      const now = ctx.now();
      if (G.ph === "intro" && now >= G.t0) {
        G.ph = "run";
        return true;
      }
      if (G.ph === "run") {
        let ch = false;
        /* مكافأة الصمود كل 30 ثانية (تشمل آخر ثانية بالجولة) */
        const nS = Math.floor((Math.min(now, G.until) - G.t0) / SURV_T);
        while (G.sv < nS) {
          G.sv++;
          G.hid.forEach((p) => {
            if (!G.hp[p.pid].dead) pay(G, ctx, p, SURV, "صمود 30 ثانية", `sv${G.sv}:${p.pid}`);
          });
          ch = true;
        }
        if (finishDigs(G, ctx, now)) ch = true;
        if (checkStill(G, ctx, now)) ch = true;
        if (G.out && now >= G.out) return endRound(G, ctx, "القناص خلّص محاولاته");
        if (now > G.until) return endRound(G, ctx, "خلص الوقت");
        if (G.endAt && now > G.endAt) return endRound(G, ctx, "القناص كشف كل المتخفّين");
        /* المطر الذهبي: كوينز زيادة تنزل ثم تختفي */
        const gOn = SIM.fxOn(G.fx, "gold", (now - G.t0) / 1000);
        if (gOn && !G.gold) {
          G.gold = 1;
          for (let i = 0; i < GOLD_N; i++) spawnItem(G, "coin", 1);
          ch = true;
        } else if (!gOn && G.gold === 1) {
          G.gold = 2;
          G.items = G.items.filter((q) => !q.z || busy(G, q.i));
          ch = true;
        }
        /* أغراض جديدة مكان اللي انجمعت */
        G.resp = G.resp.filter((q) => {
          if (q.t <= now) {
            spawnItem(G, q.k, 0, q.f);
            ch = true;
            return false;
          }
          return true;
        });
        /* الشخصيات الآلية أحيانًا تمر على كوينز وتاخذه (عشان اختفاء الكوينز ما يفضح المتخفّي). الكنوز والجواهر للاعبين بس */
        const ts = SIM.warp((now - G.t0) / 1000, G.fx);
        const C = SIM.crowd(G.seed, G.o.npc);
        for (const it of G.items.slice()) {
          if (it.k !== "coin" || busy(G, it.i)) continue;
          for (let i = 0; i < C.length; i++) {
            if (G.dn[i]) continue;
            const s = C[i].at(ts);
            if (Math.hypot(s.x - it.x, s.y - it.y) < 0.75 && Math.random() < 0.12) {
              G.items = G.items.filter((q) => q !== it);
              if (!it.z) G.resp.push({ t: now + RESPAWN[it.k], k: it.k, f: [it.x, it.y] });
              ch = true;
              break;
            }
          }
        }
        return ch;
      }
      if (G.ph === "rres" && now > G.resAt + RRES) {
        G.rd++;
        if (G.rd >= G.order.length) {
          G.ph = "final";
          const T = G.pl.map((p) => ({ pid: p.pid, t: p.t, nm: p.nm, av: p.av, tot: G.tot[p.pid] || 0, hits: G.hits[p.pid] || 0 }));
          T.sort((a, b) => b.tot - a.tot || b.hits - a.hits);
          G.final = T;
          ctx.log("🎯 صائد المتخفّين: انتهت اللعبة", "sys");
        } else startRound(G, ctx);
        return true;
      }
      return false;
    },
    render(el, v, api) {
      const st = el._st || (el._st = {});
      st.v = v;
      st.api = api;
      bind(el);
      if (!v || v.ph == null) {
        el.innerHTML = '<div class="hn"><p class="hn-muted">…</p></div>';
        return;
      }
      if (v.ph === "ready") {
        if (st.key !== "ready") {
          st.key = "ready";
          teardown(st);
          el.innerHTML = readyHTML(v, api);
        }
        return;
      }
      if (v.ph === "final") {
        if (st.key !== "final") {
          st.key = "final";
          teardown(st);
          el.innerHTML = finalHTML(v, api);
          sfx(api, "fanfare");
        }
        return;
      }
      /* intro / run / rres = نفس المشهد */
      const role = v.me ? v.me.r : "watch";
      const key = "live|" + v.gid + "|" + v.rd + "|" + role.replace("dead", "hid");
      if (st.key !== key) {
        st.key = key;
        teardown(st);
        el.innerHTML = liveHTML(v, api, role);
        st.role = role === "dead" ? "hid" : role;
        st.loc = null;
        if (st.seenR !== v.gid + v.rd) st.seen = {};
        st.seenR = v.gid + v.rd;
        st.near = null;
        st.gone = {};
        st.keys = {};
        st.inp = { x: 0, y: 0 };
        st.runJ = st.auto = st.fireAt = st.tnS = 0;
        init3d(el);
      }
      paint(el);
    },
  });

  const sfx = (api, k) => {
    try {
      api.sfx[k] && api.sfx[k]();
    } catch (e) {}
  };
  const colOf = (t) => TC[t] || "#ffd25a";
  const isTouch = () => matchMedia("(pointer:coarse)").matches || !matchMedia("(any-pointer:fine)").matches;
  const unlock = () => {
    try {
      if (document.pointerLockElement && document.pointerLockElement.closest(".hn-stage")) document.exitPointerLock();
    } catch (e) {}
  };
  function teardown(st) {
    unlock();
    if (st.g3) {
      try {
        st.g3.dispose();
      } catch (e) {}
      st.g3 = null;
    }
    st.loading = 0;
  }

  /* علامة السكوب: خطوط رفيعة بتدريج ونقطة حمراء بالوسط */
  const RET = (() => {
    let h = '<circle r="98.5" fill="none" stroke="#000" stroke-width="3"/><circle r="96" fill="none" stroke="#9fd8ff" stroke-opacity=".16" stroke-width="1"/>';
    const th = 'stroke="#05060a" stroke-width="2.6"',
      tn = 'stroke="#05060a" stroke-width=".7"';
    for (const [x, y] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
      h += `<path d="M${x * 97} ${y * 97}L${x * 52} ${y * 52}" ${th}/><path d="M${x * 52} ${y * 52}L${x * 4} ${y * 4}" ${tn}/>`;
      for (let i = 1; i <= 4; i++) {
        const q = i * 10.4,
          w = i % 2 ? 1.6 : 2.8;
        h += `<path d="M${x * q - y * w} ${y * q - x * w}L${x * q + y * w} ${y * q + x * w}" ${tn}/>`;
      }
    }
    return h + '<circle r="1.1" fill="#ff2d3d"/><circle r="2.6" fill="none" stroke="#ff2d3d" stroke-opacity=".55" stroke-width=".5"/>';
  })();

  /* ---------------- الشاشات ---------------- */
  function head(v, extra) {
    return `<header class="hn-hd"><div class="hn-brand">تفهمني</div><h2 class="hn-title"><span aria-hidden="true">⌖</span> صائد المتخفّين</h2><div class="hn-rd">${v.nr ? `الجولة ${Math.min(v.rd + 1, v.nr)} / ${v.nr}` : ""}</div>${extra || ""}</header>`;
  }
  function readyHTML(v, api) {
    return `<div class="hn hn-ready">${head(v)}
<div class="hn-cover"><img src="img/cv_hnt.webp" alt=""></div>
<div class="hn-ros">${v.ps.map((p) => `<div class="hn-pc" style="--tc:${colOf(p.t)}"><img src="${av(p.av)}" alt=""><b>${esc(p.nm)}</b></div>`).join("")}</div>
<p class="hn-muted">بانتظار بداية الهوست…</p></div>`;
  }
  function liveHTML(v, api, role) {
    const snp = role === "snp",
      hid = role === "hid" || role === "dead";
    return `<div class="hn hn-live${snp ? " is-snp" : hid ? " is-hid" : " is-watch"}${isTouch() ? " is-touch" : " is-pc"}">
<div class="hn-stage" data-hn="stage">
<canvas class="hn-cv" aria-label="ساحة صائد المتخفّين"></canvas>
<div class="hn-hud">
 <div class="hn-top"><div class="hn-brand">تفهمني</div><div class="hn-title"><span aria-hidden="true">⌖</span> صائد المتخفّين</div><div class="hn-rd">الجولة ${v.rd + 1} / ${v.nr}</div></div>
 <div class="hn-l"><div class="hn-box" data-hn="lbox"></div></div>
 <div class="hn-r"><div class="hn-box hn-time"><small>الوقت المتبقي</small><b data-hn="time" dir="ltr">--:--</b></div></div>
</div>
${snp ? `<div class="hn-scope" data-hn="scope" aria-hidden="true"><svg viewBox="-100 -100 200 200">${RET}</svg><b class="hn-zv" data-hn="zv" dir="ltr">x4.0</b></div><div class="hn-cross" data-hn="cross" aria-hidden="true"></div>
<div class="hn-zbar" dir="ltr"><button type="button" data-hn="zin" aria-label="قرّب">＋</button><div class="hn-zsl" data-hn="zsl"><i data-hn="zth"></i></div><button type="button" data-hn="zout" aria-label="بعّد">－</button></div>
<div class="hn-ctl hn-sctl"><button type="button" class="hn-zoom" data-hn="zoom"><span data-hn="zic">🔭</span><small data-hn="zlb">سكوب</small></button><div class="hn-ammo" data-hn="ammo"></div><button type="button" class="hn-zoom hn-rdr" data-hn="rd"><span>📡</span><small>كشّاف <kbd>R</kbd></small></button><button type="button" class="hn-fire" data-hn="fire" aria-label="إطلاق">⌖</button></div>
<div class="hn-keys"><span><kbd>كليك / Space</kbd> إطلاق</span><span><kbd>كليك يمين</kbd> سكوب</span><span><kbd>العجلة</kbd> زوم</span></div>` : ""}
${hid ? `<div class="hn-jz" data-hn="jz"></div><div class="hn-joy" data-hn="joy"><i></i><em data-hn="jl">🏃<small>ركض</small></em></div>
<button type="button" class="hn-pick" data-hn="pick"><span aria-hidden="true">✋</span><small>جمع</small></button><button type="button" class="hn-tn" data-hn="tn"><span aria-hidden="true">🎵</span><small>صفّر +$200</small></button>
<div class="hn-keys"><span><kbd>W</kbd><kbd>A</kbd><kbd>S</kbd><kbd>D</kbd> مشي</span><span><kbd>Shift</kbd> ركض</span><span><kbd>E</kbd> جمع</span><span><kbd>Q</kbd> صفير</span></div>` : ""}
${hid ? '<div class="hn-edge" data-hn="edge"></div><div class="hn-warn" data-hn="warn" hidden></div>' : ""}${hid ? '<div class="hn-dig" data-hn="dig" hidden><b></b><i></i></div>' : ""}${snp || hid ? '<div class="hn-lockm" data-hn="lockm" hidden>🖱️ اضغط للتحكم</div>' : ""}
<div class="hn-fx" data-hn="fx" hidden></div>${snp ? '<div class="hn-muz" data-hn="muz"></div><div class="hn-hm" data-hn="hm"></div>' : ""}
<div class="hn-flash" data-hn="flash" hidden></div>
<div class="hn-ov" data-hn="ov" hidden></div>
<div class="hn-load" data-hn="load">⏳ جاري تحميل المدينة…</div>
</div>
<div class="hn-under"><div class="hn-ros" data-hn="ros"></div></div>
</div>`;
  }
  function finalHTML(v, api) {
    const F = v.final || [];
    const top = F.length ? F[0].tot : 0;
    return `<div class="hn hn-final">${head(v)}
<h3 class="hn-sub">🏆 النتائج النهائية</h3>
<table class="hn-tab"><thead><tr><th>اللاعب</th><th>المجموع</th><th>صيد القناص</th></tr></thead><tbody>
${F.map((r) => `<tr class="${r.tot === top && top > 0 ? "win" : ""}${r.pid === api.me ? " me" : ""}" style="--tc:${colOf(r.t)}"><td><img src="${av(r.av)}" alt=""> ${esc(r.nm)}${r.tot === top && top > 0 ? " 👑" : ""}</td><td dir="ltr">${M$(r.tot)}</td><td>${r.hits}</td></tr>`).join("")}
</tbody></table></div>`;
  }
  function rosHTML(v, api) {
    return v.ps
      .map((p) => {
        const tag = p.r === "snp" ? "🎯 القناص" : p.r === "dead" ? "💥 انكشف" : p.r === "hid" ? "🕵️ متخفّي" : "";
        return `<div class="hn-pc${p.pid === api.me ? " me" : ""}${p.r === "dead" ? " dead" : ""}${p.on === false ? " off" : ""}" style="--tc:${colOf(p.t)}"><img src="${av(p.av)}" alt=""><b>${esc(p.nm)}</b><i>${tag}</i></div>`;
      })
      .join("");
  }
  function resHTML(v, api) {
    const R = v.res;
    if (!R) return "";
    const rows = R.rows
      .map((r) => `<tr class="${r.pid === api.me ? "me" : ""}" style="--tc:${colOf(r.t)}"><td><img src="${av(r.av)}" alt=""> ${esc(r.nm)}</td><td>${r.sn ? "🎯 قناص" + (R.out ? " (خرج)" : "") : r.dead ? "💥 انكشف" : "🕵️ نجا"}</td><td><bdi dir="ltr">${(r.got ? "+" : "") + M$(r.got)}</bdi></td></tr>`)
      .join("");
    return `<div class="hn-card"><h3>نهاية الجولة ${R.rd + 1}</h3><table class="hn-tab"><thead><tr><th>اللاعب</th><th>الدور</th><th>الجولة</th></tr></thead><tbody>${rows}</tbody></table></div>`;
  }

  /* ---------------- التحديث الدوري للواجهة ---------------- */
  function paint(el) {
    const st = el._st;
    const v = st.v,
      api = st.api;
    if (!v || !st.key || !st.key.startsWith("live")) return;
    const q = (k) => el.querySelector(`[data-hn="${k}"]`);
    const ros = q("ros");
    if (ros) {
      const h = rosHTML(v, api);
      if (ros._h !== h) {
        ros._h = h;
        ros.innerHTML = h;
      }
    }
    const lb = q("lbox");
    if (lb) {
      const me = v.me || {};
      const h =
        st.role === "snp"
          ? `<div><small>المتخفّين بالميدان</small><b>${v.left ?? "-"}</b></div><div><small>الشخصيات</small><b>${(v.n || 0) + (v.hid || []).length}</b></div>`
          : st.role === "hid"
            ? `<div class="hn-money"><small>رصيدك بالجولة</small><b dir="ltr">${M$(me.got || 0)}</b></div>`
            : `<div><small>القناص</small><b>${esc((v.ps.find((p) => p.pid === v.sn) || {}).nm || "")}</b></div><div><small>بالميدان</small><b>${v.left ?? "-"}</b></div>`;
      if (lb._h !== h) {
        lb._h = h;
        lb.innerHTML = h;
      }
    }
    /* الطبقة العلوية: تعريف الدور / نتيجة الجولة */
    const ov = q("ov");
    if (ov) {
      let h = "";
      if (v.ph === "intro") {
        const snName = (v.ps.find((p) => p.pid === v.sn) || {}).nm || "";
        h =
          st.role === "snp"
            ? `<div class="hn-card hn-role"><div class="hn-ic">🎯</div><h3>أنت القناص</h3><p>صيد اللاعبين الحقيقيين · كل واحد <b>${M$(SNIPE)}</b></p><p class="hn-muted">${TRIES} محاولات · 📡 كشّاف مرة وحدة</p></div>`
            : st.role === "hid"
              ? `<div class="hn-card hn-role"><div class="hn-ic">🕵️</div><h3>أنت متخفّي</h3><p>القناص: <b>${esc(snName)}</b></p><div class="hn-pr">${Object.keys(KIND).map((k) => `<span class="k-${k}"><b>${KIND[k].nm}</b><i>${M$(KIND[k].v)}</i></span>`).join("")}</div><p class="hn-muted">لا توقف 5 ثواني · صمود 30 ثانية ${M$(SURV)}</p></div>`
              : `<div class="hn-card hn-role"><div class="hn-ic">👀</div><h3>القناص: ${esc(snName)}</h3></div>`;
        h += `<div class="hn-cd" data-hn="cd"></div>`;
      } else if (v.ph === "rres") h = resHTML(v, api);
      if (ov._h !== h) {
        ov._h = h;
        ov.innerHTML = h;
        ov.hidden = !h;
      }
    }
    /* أصوات الأحداث (الطلقات والجمع) — مرة وحدة لكل حدث */
    const seen = st.seen || (st.seen = {});
    (v.shots || []).forEach((s) => {
      if (seen[s.id]) return;
      seen[s.id] = 1;
      if (api.now() - s.at > 4000) return;
      if (st.role !== "snp") sfx(api, "sniperFar");
      if (s.k === "h") setTimeout(() => sfx(api, "hit"), 120);
      /* نتيجة الطلقة بشكل كبير للكل: لاعب حقيقي ولا شخصية آلية */
      if (s.k === "h" || s.k === "n") {
        const me = v.me && s.s === v.me.s && st.role === "hid",
          left = Math.max(0, (v.tr || TRIES) - (v.miss || 0));
        if (s.k === "h") verdict(el, "h", me ? "💥" : "👤", me ? "أصابك القناص!" : "لاعب حقيقي!", me ? "انكشفت" : s.nm ? "صاد " + s.nm : "القناص كشف متخفّي");
        else verdict(el, "n", "🤖", "شخصية آلية (بوت)", st.role === "snp" ? (left ? `باقي لك ${left} ${left === 1 ? "محاولة" : "محاولات"}` : "خلصت محاولاتك") : "القناص غلط وما صاد أحد");
      }
    });
    if (v.ph === "rres" && !seen["r" + v.rd]) {
      seen["r" + v.rd] = 1;
      sfx(api, "drum");
    }
    /* تنبيه القناص لما ينكشف واقف */
    if (st.role === "snp")
      (v.hid || []).forEach((q) => {
        if (!q[9] || seen["d" + q[9] + q[0]]) return;
        seen["d" + q[9] + q[0]] = 1;
        flash(el, "🔴 فيه متخفّي انكشف! صيده بسرعة", "bad");
        sfx(api, "count");
      });
    (v.png || []).forEach((q) => {
      if (seen["p" + q.i]) return;
      seen["p" + q.i] = 1;
      if (api.now() - q.t > 2500) return;
      if (q.k === "t" && st.role !== "hid") sfx(api, "whistle"), st.role === "snp" && flash(el, "🎵 صفير! شف الدائرة", "good");
      if (q.k === "s") st.role === "snp" ? flash(el, "📡 فيه متخفّي داخل الدائرة", "good") : (sfx(api, "radar"), flash(el, "📡 القناص شغّل الكشّاف!", "bad"));
    });
    /* إشعار كل مبلغ يدخل للاعب */
    const ev = v.me && v.me.ev;
    if (ev && !seen["e" + ev.i]) {
      seen["e" + ev.i] = 1;
      if (st.loc && !v.me.dg) st.loc.dig = null;
      setTimeout(() => flash(el, `+${M$(ev.a)} ${ev.w}`, "good"), st.role === "snp" ? 900 : 0);
      sfx(api, ev.a >= 700 ? "cash" : ev.a >= 300 ? "sparkle" : "coin");
    }
    const ammo = q("ammo");
    if (ammo) {
      const h = `<small>المحاولات</small><span>${Array.from({ length: (v.tr || TRIES) }, (_, i) => (i < (v.tr || TRIES) - (v.miss || 0) ? "<u>●</u>" : "<s>✕</s>")).join("")}</span>`;
      if (ammo._h !== h) {
        ammo._h = h;
        ammo.innerHTML = h;
      }
    }
  }
  /* إشعار مفاجآت الماب: تنبيه قبل الرقصة، وعنوان الحدث مع وقته */
  function fxUI(el, st, v, now, running) {
    const b = el.querySelector('[data-hn="fx"]');
    if (!b) return;
    const ts = (now - v.t0) / 1000;
    let tx = "";
    if (running)
      for (const q of v.fx || []) {
        if (ts >= q.s && ts < q.s + q.d) {
          tx = `${st.role === "snp" ? { smoke: "💨 دخان يغطي جزء من الساحة", dance: "🕺 الحشد يرقص! شوف مين ما يرقص", gold: "🪙 مطر ذهبي! راقب النافورة" }[q.k] : FX[q.k].t} · ${Math.ceil(q.s + q.d - ts)}`;
          const k = "fx" + v.rd + q.k;
          if (!st.seen[k]) {
            st.seen[k] = 1;
            sfx(st.api, { smoke: "whoosh", dance: "party", gold: "cash" }[q.k]);
          }
        } else if (q.k === "dance" && ts >= q.s - 3 && ts < q.s) tx = `🕺 الرقصة بعد ${Math.ceil(q.s - ts)}…`;
      }
    if (b.textContent !== tx) {
      b.textContent = tx;
      b.hidden = !tx;
    }
  }
  function verdict(el, k, ic, title, sub) {
    const host = el.querySelector(".hn-stage") || el;
    host.querySelector(".hn-verdict")?.remove();
    const d = document.createElement("div");
    d.className = "hn-verdict " + k;
    d.innerHTML = `<i>${ic}</i><b>${esc(title)}</b><small>${esc(sub)}</small>`;
    host.appendChild(d);
    setTimeout(() => d.remove(), 2800);
  }
  function flash(el, txt, cls) {
    const f = el.querySelector('[data-hn="flash"]');
    if (!f) return;
    f.textContent = txt;
    f.className = "hn-flash " + (cls || "");
    f.hidden = false;
    clearTimeout(f._t);
    f._t = setTimeout(() => (f.hidden = true), 2200);
  }

  /* ---------------- المشهد ثلاثي الأبعاد ---------------- */
  const THREE_URLS = ["js/vendor/three.min.js?v=158", "https://cdn.jsdelivr.net/npm/three@0.158.0/build/three.min.js"];
  const scr = {};
  function loadScript(u) {
    return (
      scr[u] ||
      (scr[u] = new Promise((res, rej) => {
        const s = document.createElement("script");
        s.src = u;
        s.async = true;
        s.onload = res;
        s.onerror = () => {
          delete scr[u];
          s.remove();
          rej(new Error(u));
        };
        document.head.appendChild(s);
      }))
    );
  }
  async function init3d(el) {
    const st = el._st;
    const tok = (st.tok = (st.tok || 0) + 1);
    const cv = el.querySelector(".hn-cv");
    const ld = el.querySelector('[data-hn="load"]');
    try {
      if (!window.THREE) await loadScript(THREE_URLS[0]).catch(() => loadScript(THREE_URLS[1]));
      await loadScript("js/char3d.js?v=" + (window.TFM_BUILD || "1"));
      await loadScript("js/hnt3d.js?v=" + (window.TFM_BUILD || "1"));
      if (st.tok !== tok || !el.isConnected) return;
      const t = document.createElement("canvas");
      const gl = t.getContext("webgl2") || t.getContext("webgl");
      gl && gl.getExtension("WEBGL_lose_context")?.loseContext();
      if (!gl) throw new Error("webgl");
      st.g3 = window.HNT3D.create(window.THREE, cv, { sim: SIM, mode: st.role === "snp" ? "snp" : st.role === "hid" ? "tp" : "ov" });
      if (ld) ld.hidden = true;
      loop(el, tok);
    } catch (e) {
      if (ld) ld.textContent = "⚠️ جهازك ما يدعم الرسم ثلاثي الأبعاد (WebGL)";
    }
  }
  /* حلقة الإطار: المحاكاة المحلية + الإرسال + الرسم */
  function loop(el, tok) {
    const st = el._st;
    let last = performance.now();
    const fr = () => {
      if (st.tok !== tok || !el.isConnected || !st.g3) {
        if (!el.isConnected) teardown(st);
        return;
      }
      requestAnimationFrame(fr);
      const pn = performance.now();
      const dt = Math.min(0.1, (pn - last) / 1000);
      last = pn;
      frame(el, dt);
    };
    requestAnimationFrame(fr);
  }
  function frame(el, dt) {
    const st = el._st;
    const v = st.v,
      api = st.api,
      g = st.g3;
    const now = api.now();
    const me = v.me || {};
    const running = v.ph === "run" && now >= v.t0;
    /* المؤقت */
    const tm = el.querySelector('[data-hn="time"]');
    if (tm) {
      const left = v.ph === "intro" ? v.lim * 1000 : v.ph === "run" ? Math.max(0, v.until - now) : 0;
      const s = Math.ceil(left / 1000);
      const txt = String(Math.floor(s / 60)).padStart(2, "0") + ":" + String(s % 60).padStart(2, "0");
      if (tm.textContent !== txt) tm.textContent = txt;
      tm.parentElement.classList.toggle("warn", v.ph === "run" && s <= 10);
    }
    const cd = el.querySelector('[data-hn="cd"]');
    if (cd) {
      const s = Math.ceil((v.t0 - now) / 1000);
      const txt = s > 0 ? String(s) : "انطلق!";
      if (cd.textContent !== txt) {
        cd.textContent = txt;
        if (s > 0 && s <= 3) sfx(api, "count");
        if (s <= 0) sfx(api, "go");
      }
    }
    /* حركة المتخفّي المحلية */
    if (st.role === "hid" && me.r === "hid" && me.s != null) {
      if (!st.loc) st.loc = { x: me.x, y: me.y, h: me.h, camY: me.h, camP: 0.34, vx: 0, vy: 0, run: 0, pk: 0, dig: null, sent: 0, lastS: 0, d: 0, sp: 0 };
      const L = st.loc;
      const inp = st.inp || { x: 0, y: 0 };
      const K = st.keys || {};
      let mx = inp.x + (K.d ? 1 : 0) - (K.a ? 1 : 0),
        my = inp.y + (K.w ? 1 : 0) - (K.s ? 1 : 0);
      if (st.auto && !mx && !my) my = 1; /* قفل الركض بالجوال */
      const m = Math.hypot(mx, my);
      /* وقت أخذ الغرض: واقف مكانه، وأي حركة جديدة تلغي الأخذ */
      if (L.dig) {
        if (m < 0.18) L.dig.held = 0;
        if (!running || (now - L.dig.t0 > 900 && !me.dg)) L.dig = null;
        else if (now >= L.dig.t0 + L.dig.d && now - (L.dig.pf || 0) > 150) {
          L.dig.pf = now;
          (st.gone || (st.gone = {}))[L.dig.i] = now;
          api.send("pf", {});
        } else if (m > 0.18 && !L.dig.held) {
          L.dig = null;
          api.send("px", {});
        }
      }
      const go = running && m > 0.18 && !L.dig;
      L.run = go && !!(K.shift || st.runJ || st.auto);
      const sp = go ? (L.run ? RUN : WALK) : 0;
      /* الاتجاه بالنسبة للكاميرا: W قدام، S ورا، A يسار، D يمين */
      const a = Math.atan2(-mx, my) + L.camY;
      const ac = 1 - Math.exp(-dt * (go ? 11 : 14)); /* تسارع ووقوف ناعم */
      L.vx += (Math.sin(a) * sp - L.vx) * ac;
      L.vy += (Math.cos(a) * sp - L.vy) * ac;
      const ov = Math.hypot(L.vx, L.vy);
      if (ov > 0.05) {
        const [px, py] = SIM.push(L.x + L.vx * dt, L.y + L.vy * dt, 0.38);
        const mv = Math.hypot(px - L.x, py - L.y);
        L.d += mv;
        L.x = px;
        L.y = py;
        L.sp += (mv / Math.max(dt, 1e-3) - L.sp) * Math.min(1, dt * 12);
      } else L.sp += (0 - L.sp) * Math.min(1, dt * 12);
      if (go) L.h = SIM.lerpA(L.h, a, 1 - Math.exp(-dt * 11));
      if (running && now - L.lastS > (api.ms ? Math.max(66, api.ms()) : 300) && (Math.abs(L.x - (L.sx ?? 1e9)) > 0.01 || Math.abs(L.y - (L.sy ?? 1e9)) > 0.01 || L.run !== L.sr || Math.abs(L.h - (L.sh ?? 0)) > 0.15)) {
        L.lastS = now;
        L.sx = L.x;
        L.sy = L.y;
        L.sr = L.run;
        L.sh = L.h;
        (api.fast || api.send)("mv", { x: +L.x.toFixed(2), y: +L.y.toFixed(2), h: +L.h.toFixed(2), r: L.run ? 1 : 0, t: Math.round(now) });
      }
      warnUI(el, st, me, now, running);
      /* زر الجمع يتفعل لما فيه غرض قريب */
      const near = nearItem(v, L, st.gone);
      const pb = el.querySelector('[data-hn="pick"]');
      if (pb) {
        pb.classList.toggle("on", !!near && running && !L.dig);
        pb.classList.toggle("dig", !!L.dig);
        pb.style.setProperty("--dg", String(L.dig ? Math.min(1, (now - L.dig.t0) / L.dig.d) : 0));
        const K = L.dig ? KIND[L.dig.k] : near ? KIND[near[1]] : null;
        const lb = L.dig ? Math.max(0, Math.ceil((L.dig.t0 + L.dig.d - now) / 1000)) + "ث" : K ? `${K.nm} ${M$(K.v)}` : "جمع";
        const sm = pb.querySelector("small");
        if (sm.textContent !== lb) sm.textContent = lb;
      }
      const db = el.querySelector('[data-hn="dig"]');
      if (db) {
        if (db.hidden === !!L.dig) db.hidden = !L.dig;
        if (L.dig) {
          const K = KIND[L.dig.k],
            tx = `${K.nm} ${M$(K.v)}`;
          db.style.setProperty("--dg", String(Math.min(1, (now - L.dig.t0) / L.dig.d)));
          if (db.firstChild.textContent !== tx) db.firstChild.textContent = tx;
        }
      }
      st.near = near;
    } else if (st.role === "hid" && me.r === "dead" && st.loc) {
      st.loc.dead = 1;
      warnUI(el, st, me, now, false);
    }
    /* القناص: إرسال التصويب (عشان الكل يشوف الليزر الأحمر) */
    const lm = el.querySelector('[data-hn="lockm"]');
    if (lm) {
      const show = running && !isTouch() && st.canLock !== false && !document.pointerLockElement && me.r !== "dead" && !(st.loc && st.loc.dig);
      if (lm.hidden === show) lm.hidden = !show;
    }
    /* خلص الوقت: ننبه الهوست بنفس اللحظة بدل ما ننتظر فحصه الدوري */
    if (v.ph === "run" && now > v.until + 60 && now - (st.endS || 0) > 400) {
      st.endS = now;
      api.send("end", 1);
    }
    const tb = el.querySelector('[data-hn="tn"]');
    if (tb) {
      const cdn = Math.max(0, (Math.max(me.tn || 0, st.tnS || 0) + TAUNT_CD - now) / TAUNT_CD);
      tb.style.setProperty("--rl", String(cdn));
      tb.disabled = !running || cdn > 0 || me.r === "dead";
    }
    const sb = el.querySelector('[data-hn="rd"]');
    if (sb) sb.disabled = !running || !!v.scan || !!v.snx;

    if (st.seen) fxUI(el, st, v, now, running);
    const tip = el.querySelector(".hn-tip");
    if (tip) tip.hidden = now - v.t0 > 14000;
    if (st.role === "snp") zoomUI(el, st);
    if (st.fireQ && now >= st.fireQ) {
      st.fireQ = 0;
      if (running && st.role === "snp") st.fire && st.fire();
    }
    if (st.role === "snp" && running) {
      const a = g.snpAim();
      if (now - (st.aimS || 0) > (api.ms ? 110 : 330) && (Math.abs(a.y - (st.ay ?? 9)) > 0.004 || Math.abs(a.p - (st.ap ?? 9)) > 0.004 || a.z !== st.az)) {
        st.aimS = now;
        st.ay = a.y;
        st.ap = a.p;
        st.az = a.z;
        (api.fast || api.send)("aim", { y: a.y, p: a.p, z: a.z });
      }
      const fb = el.querySelector('[data-hn="fire"]');
      const rel = Math.max(0, (v.rel || 0) - now);
      if (fb) {
        fb.disabled = !!v.snx || rel > 0;
        fb.style.setProperty("--rl", String(rel / RELOAD));
      }
    }
    g.update(st.gone && Object.keys(st.gone).length ? Object.assign({}, v, { items: (v.items || []).filter((q) => !(st.gone[q[0]] && now - st.gone[q[0]] < 2500)) }) : v, { rel: Math.max(v.rel || 0, st.fireAt || 0), reload: RELOAD, now, dt, loc: st.loc, role: st.role, me });
  }
  /* واجهة السكوب: المقياس والمنزلق وزر التبديل */
  const Z8 = Math.log(8);
  function zoomUI(el, st) {
    const z = st.g3.snpZ();
    if (st.zShown === z && el._zc === el.querySelector('[data-hn="zv"]')) return;
    st.zShown = z;
    const q = (k) => el.querySelector(`[data-hn="${k}"]`);
    el._zc = q("zv");
    const on = z > 1;
    q("scope").classList.toggle("on", on);
    q("cross").classList.toggle("off", on);
    el.querySelector(".hn-live").classList.toggle("scoped", on);
    if (on) q("zv").textContent = "x" + z.toFixed(1);
    q("zth").style.bottom = (Math.log(z) / Z8) * 100 + "%";
    q("zic").textContent = on ? "👁️" : "🔭";
    q("zlb").textContent = on ? "نظرة عامة" : "سكوب";
  }
  /* خطوة تقريب/تبعيد ناعمة: من النظرة العامة يفتح السكوب على x2، وتحت x2 يرجع للنظرة العامة */
  function zoomBy(st, f) {
    if (!st.g3) return;
    const z = st.g3.snpZ();
    if (z <= 1) {
      if (f > 1) st.g3.snpSet(2);
    } else st.g3.snpSet(z * f);
  }
  /* تحذير الوقوف: عد تنازلي ثم إشعار «أنت ظاهر» */
  function warnUI(el, st, me, now, running) {
    const w = el.querySelector('[data-hn="warn"]');
    const L = st.loc;
    let tx = "",
      red = false;
    if (w && running && me.an) {
      /* نحسب الوقوف بجهاز اللاعب نفسه عشان التحذير يطلع أكيد حتى لو تأخر الهوست */
      const busyD = !!(L.dig || me.dg || SIM.fxOn(st.v.fx, "dance", (now - st.v.t0) / 1000));
      if (!L.an || me.red || busyD || L.wasD || Math.hypot(L.x - L.an.x, L.y - L.an.y) > STILL_R) L.an = { x: L.x, y: L.y, t: L.an ? now : me.an.t };
      L.wasD = busyD;
      const s = now - L.an.t;
      if (me.red && now < me.red + RED) {
        red = true;
        tx = `🔴 القناص يشوفك! اهرب ${Math.ceil((me.red + RED - now) / 1000)}`;
      } else if (s > STILL) tx = `⚠️ تحرك! بتنكشف بعد ${Math.max(1, Math.ceil((STILL + WARN - s) / 1000))}`;
      /* ننبه الهوست على الوقت بالضبط بدل ما ينتظر فحصه الدوري */
      const due = me.red ? now >= me.red + RED : tx && s >= STILL + WARN;
      if (due && now - (st.stS || 0) > 200) {
        st.stS = now;
        st.api.send("st", {});
      }
    }
    if (!w) return;
    if (w.textContent !== tx) {
      if (tx) sfx(st.api, red ? "hit" : "count");
      w.textContent = tx;
      w.hidden = !tx;
      w.classList.toggle("red", red);
      el.querySelector('[data-hn="edge"]').className = "hn-edge" + (red ? " red" : tx ? " warn" : "");
    }
  }
  function nearItem(v, L, gone) {
    let best = null,
      bd = PICK_R;
    (v.items || []).forEach((it) => {
      if (gone && gone[it[0]]) return;
      const d = Math.hypot(it[2] - L.x, it[3] - L.y);
      if (d < bd) {
        bd = d;
        best = it;
      }
    });
    return best;
  }

  /* ---------------- التحكم ---------------- */
  function bind(el) {
    if (el._hnB) return;
    el._hnB = 1;
    const st = el._st;
    /* الأخذ: ضغطة تبدأ، والوقت حسب الغرض. ضغطة ثانية (tog) أو أي حركة تلغي */
    const doPick = (tog) => {
      const v = st.v,
        api = st.api,
        L = st.loc;
      if (!L || L.dead || !v || v.ph !== "run") return;
      if (L.dig) {
        if (tog) {
          L.dig = null;
          api.send("px", {});
        }
        return;
      }
      const it = st.near;
      sfx(api, "tap");
      if (!it) return;
      const K = st.keys || {},
        J = st.inp || { x: 0, y: 0 };
      st.auto = 0;
      L.dig = { i: it[0], k: it[1], t0: api.now(), d: KIND[it[1]].t, held: K.w || K.a || K.s || K.d || Math.hypot(J.x, J.y) > 0.18 ? 1 : 0 };
      L.vx = L.vy = 0;
      L.h = Math.atan2(it[2] - L.x, it[3] - L.y);
      api.send("mv", { x: +L.x.toFixed(2), y: +L.y.toFixed(2), h: +L.h.toFixed(2), r: 0 });
      api.send("pk", { i: it[0] });
    };
    const doFire = () => {
      const v = st.v,
        api = st.api;
      if (!st.g3 || !v || v.ph !== "run" || st.role !== "snp") return;
      if (v.snx) return;
      /* لسا يتلقّم: صوت زناد فاضي، ولو باقي أقل من نص ثانية الطلقة تنطلق لحالها أول ما يجهز */
      const ready = st.fireAt || v.rel || 0;
      if (api.now() < ready) {
        if (ready - api.now() < 500) st.fireQ = ready;
        sfx(api, "dry");
        return;
      }
      st.fireQ = 0;
      st.fireAt = api.now() + RELOAD;
      const s = st.g3.snpShot();
      sfx(api, "sniper");
      setTimeout(() => sfx(api, "bolt"), 420);
      /* الأثر يطلع بنفس اللحظة على شاشة القناص بدون انتظار النت، والهوست يأكد مين انصاب */
      const mk = st.g3.snpLocal(s);
      if (mk) {
        setTimeout(() => sfx(api, "hitmark"), 70);
        const hm = el.querySelector('[data-hn="hm"]');
        if (hm) {
          hm.classList.remove("on");
          void hm.offsetWidth;
          hm.classList.add("on");
        }
      }
      const fl = el.querySelector('[data-hn="muz"]');
      if (fl) {
        fl.classList.remove("on");
        void fl.offsetWidth;
        fl.classList.add("on");
      }
      try {
        navigator.vibrate && navigator.vibrate(70);
      } catch (e) {}
      api.send("sh", { o: s.o, d: s.d, t: api.now() });
    };
    st.fire = doFire;
    const doTaunt = () => {
      const v = st.v,
        n = st.api.now();
      if (st.role !== "hid" || !v || v.ph !== "run" || n < v.t0 || (st.loc || {}).dead || n - Math.max((v.me || {}).tn || 0, st.tnS || 0) < TAUNT_CD) return;
      st.tnS = n;
      sfx(st.api, "whistle");
      st.api.send("tn", 1);
    };
    const doScan = () => {
      const v = st.v;
      if (st.role !== "snp" || !v || v.ph !== "run" || v.scan || v.snx) return;
      sfx(st.api, "radar");
      st.api.send("rd", 1);
    };
    el.addEventListener("click", (e) => {
      const b = e.target.closest("[data-hn]");
      if (!b) return;
      const k = b.dataset.hn;
      if (k === "tn") doTaunt();
      else if (k === "rd") doScan();
      else if (k === "pick") doPick(1);
      else if (k === "fire") doFire();
      else if (k === "zoom" && st.g3) {
        st.g3.snpToggle();
        sfx(st.api, "click");
      } else if (k === "zin") zoomBy(st, 1.35);
      else if (k === "zout") zoomBy(st, 1 / 1.35);
    });
    const look = (dx, dy, s) => {
      if (!st.g3) return;
      if (st.role === "snp") st.g3.snpLook(dx * s, dy * s);
      else if (st.loc) {
        st.loc.camY -= dx * 0.0062 * s;
        st.loc.camP = Math.max(-0.12, Math.min(1.15, st.loc.camP + dy * 0.0048 * s));
      } else st.g3.ovLook(dx);
    };
    const live = () => st.v && (st.v.ph === "run" || st.v.ph === "intro") && (st.role === "snp" || st.role === "hid");
    const locked = () => document.pointerLockElement && el.contains(document.pointerLockElement);
    const lock = () => {
      const cv = el.querySelector(".hn-cv");
      if (!cv || !cv.requestPointerLock || locked() || st.canLock === false) return;
      try {
        const p = cv.requestPointerLock();
        /* لو المتصفح ما يسمح (مرتين ورا بعض) نرجع للسحب بالماوس والضغطة للإطلاق */
        if (p && p.then) p.then(() => { st.lkF = 0; st.lkOk = 1; }, () => { st.lkF = (st.lkF || 0) + 1; if (st.lkF > 1) st.canLock = false; });
      } catch (e) {
        st.canLock = false;
      }
    };
    /* عصا الجوال: تطلع مكان إصبعك يسار الشاشة. دفعة كاملة لفوق = ركض، وتوصيلها لعلامة 🏃 = ركض مقفول */
    let jp = null,
      pinch = null,
      zs = null;
    const T = new Map(); /* أصابع الكاميرا */
    const cap = (n, e) => {
      try {
        n.setPointerCapture(e.pointerId);
      } catch (x) {}
    };
    const setZ = (e) => {
      const r = zs.el.getBoundingClientRect();
      const u = Math.max(0, Math.min(1, (r.bottom - e.clientY) / r.height));
      st.g3 && st.g3.snpSet(u < 0.17 ? 1 : Math.max(2, Math.exp(u * Z8)));
    };
    const moveJoy = (e) => {
      const R = jp.R;
      let dx = (e.clientX - jp.x) / R,
        dy = (e.clientY - jp.y) / R;
      const m = Math.hypot(dx, dy);
      const up = -dy > Math.abs(dx) * 1.2;
      st.runJ = up && m > 1.15 ? 1 : 0;
      jp.lock = up && m > 1.75;
      jp.el.classList.toggle("run", !!st.runJ);
      jp.el.classList.toggle("lk", jp.lock);
      if (m > 1) {
        dx /= m;
        dy /= m;
      }
      st.inp = { x: dx, y: -dy };
      jp.el.querySelector("i").style.transform = `translate(${dx * R * 0.7}px,${dy * R * 0.7}px)`;
    };
    el.addEventListener("pointerdown", (e) => {
      const stg = e.target.closest(".hn-stage");
      if (!stg) return;
      const live3 = stg.closest(".hn-live");
      if (live3) {
        live3.classList.toggle("is-touch", e.pointerType !== "mouse");
        live3.classList.toggle("is-pc", e.pointerType === "mouse");
      }
      const zl = e.target.closest('[data-hn="zsl"]');
      if (zl) {
        e.preventDefault();
        zs = { id: e.pointerId, el: zl };
        cap(zl, e);
        setZ(e);
        return;
      }
      if (e.target.closest("button")) return;
      if (e.pointerType === "mouse") {
        if (!live()) return;
        if (locked()) {
          if (e.button === 0) st.role === "snp" ? doFire() : doPick();
          else if (e.button === 2 && st.role === "snp") {
            st.g3 && st.g3.snpToggle();
            sfx(st.api, "click");
          }
          return;
        }
        if (e.button === 2) {
          if (st.role === "snp" && st.g3) st.g3.snpToggle();
          return;
        }
        lock();
        /* لو سبق وانقفل الماوس أو المتصفح منعه: الضغطة نفسها تطلق، ما تضيع */
        T.set(e.pointerId, { x: e.clientX, y: e.clientY, tap: st.canLock === false || st.lkOk || st.lkF > 0, x0: e.clientX, y0: e.clientY });
        if (st.canLock === false) cap(stg, e);
        return;
      }
      if (e.target.closest('[data-hn="jz"],[data-hn="joy"]')) {
        e.preventDefault();
        if (jp) return;
        const j = el.querySelector('[data-hn="joy"]');
        const sr = stg.getBoundingClientRect(),
          R = j.offsetWidth / 2;
        const x = Math.max(sr.left + R + 6, Math.min(sr.right - R, e.clientX)),
          y = Math.max(sr.top + R, Math.min(sr.bottom - R - 6, e.clientY));
        j.style.left = x - sr.left - R + "px";
        j.style.top = y - sr.top - R + "px";
        j.style.bottom = "auto";
        j.classList.add("jact");
        st.auto = 0;
        jp = { id: e.pointerId, el: j, x, y, R };
        cap(stg, e);
        moveJoy(e);
        return;
      }
      T.set(e.pointerId, { x: e.clientX, y: e.clientY });
      cap(stg, e);
      if (T.size === 2 && st.role === "snp" && st.g3) {
        const [a, b] = [...T.values()];
        pinch = { d: Math.hypot(a.x - b.x, a.y - b.y) || 1, z: st.g3.snpZ() };
      }
    });
    el.addEventListener("pointermove", (e) => {
      if (zs && e.pointerId === zs.id) return setZ(e);
      if (jp && e.pointerId === jp.id) return moveJoy(e);
      if (locked()) return; /* الماوس المقفول ينقرأ من mousemove */
      const t = T.get(e.pointerId);
      if (!t) return;
      const dx = e.clientX - t.x,
        dy = e.clientY - t.y;
      t.x = e.clientX;
      t.y = e.clientY;
      if (pinch && T.size >= 2) {
        const [a, b] = [...T.values()];
        const z = pinch.z * (Math.hypot(a.x - b.x, a.y - b.y) / pinch.d);
        st.g3 && st.g3.snpSet(z > 1.25 && z < 2 && pinch.z <= 1 ? 2 : z);
        return;
      }
      look(dx, dy, e.pointerType === "mouse" ? 1 : 1.15);
    });
    const mm = (e) => {
      if (!el.isConnected) return document.removeEventListener("mousemove", mm);
      /* نتجاهل القفزات الوهمية اللي تطلع من بعض المتصفحات */
      if (locked() && live() && Math.abs(e.movementX) < 400 && Math.abs(e.movementY) < 400) look(e.movementX, e.movementY, 0.5);
    };
    document.addEventListener("mousemove", mm);
    const up = (e) => {
      if (zs && e.pointerId === zs.id) zs = null;
      if (jp && e.pointerId === jp.id) {
        const j = jp.el;
        st.auto = jp.lock && e.type === "pointerup" ? 1 : 0;
        j.querySelector("i").style.transform = "";
        j.classList.remove("jact", "run");
        j.classList.toggle("lk", !!st.auto);
        j.style.left = j.style.top = j.style.bottom = "";
        jp = null;
        st.runJ = 0;
        st.inp = { x: 0, y: 0 };
      }
      const t = T.get(e.pointerId);
      if (t && t.tap && e.type === "pointerup" && Math.hypot(e.clientX - t.x0, e.clientY - t.y0) < 6) st.role === "snp" ? doFire() : doPick();
      T.delete(e.pointerId);
      if (T.size < 2) pinch = null;
    };
    el.addEventListener("pointerup", up);
    el.addEventListener("pointercancel", up);
    el.addEventListener("contextmenu", (e) => {
      if (e.target.closest(".hn-stage")) e.preventDefault();
    });
    el.addEventListener(
      "wheel",
      (e) => {
        if (st.role === "snp" && st.g3 && e.target.closest(".hn-stage")) {
          e.preventDefault();
          zoomBy(st, e.deltaY < 0 ? 1.22 : 1 / 1.22);
        }
      },
      { passive: false }
    );
    /* الكيبورد: WASD / الأسهم، Shift ركض، E أو F جمع، Space إطلاق، Q السكوب */
    const map = { KeyW: "w", ArrowUp: "w", KeyS: "s", ArrowDown: "s", KeyA: "a", ArrowLeft: "a", KeyD: "d", ArrowRight: "d", ShiftLeft: "shift", ShiftRight: "shift" };
    const kd = (e) => {
      if (!el.isConnected) {
        document.removeEventListener("keydown", kd);
        document.removeEventListener("keyup", ku);
        return;
      }
      if (/input|textarea/i.test((e.target && e.target.tagName) || "")) return;
      const k = map[e.code];
      if (k && st.role === "hid") {
        (st.keys || (st.keys = {}))[k] = 1;
        e.preventDefault();
      } else if ((e.code === "KeyE" || e.code === "KeyF") && st.role === "hid") e.repeat || doPick(1);
      else if (e.code === "KeyQ" && st.role === "hid") e.repeat || doTaunt();
      else if (e.code === "KeyR" && st.role === "snp") e.repeat || doScan();
      else if (e.code === "KeyQ" && st.role === "snp") st.g3 && !e.repeat && st.g3.snpToggle();
      else if (e.code === "Space" && st.role === "snp") {
        e.preventDefault();
        doFire();
      }
    };
    const ku = (e) => {
      const k = map[e.code];
      if (k && st.keys) st.keys[k] = 0;
    };
    document.addEventListener("keydown", kd);
    document.addEventListener("keyup", ku);
    /* لو طلع من الصفحة وهو ضاغط زر، ما يكمل يمشي لحاله */
    window.addEventListener("blur", () => (st.keys = {}));
  }
})();
