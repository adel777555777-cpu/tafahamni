/* =====================================================================
   تحدي الرامي (arc) — عدّائين يركضون بالمسار، ولاعب مخفي ما يشوفونه يشغّل عليهم الفخاخ.
   · يفوز العدّاؤون لو وصل أغلبهم قبل نهاية الوقت، وإلا يفوز المتحكم. دور المتحكم يدور كل جولة.
   · المسار والفخاخ دالة ثابتة من الـseed: كل الأجهزة تبنيها لحالها. اللي ينرسل بس: أي فخ ومتى.
   · كل فخ: إنذار قصير يشوفه العدّائين، ثم يشتغل، ثم يرجع. وكل عدّاء يحاكي حركته بنفسه بدون تأخير.
   المحاور: d لقدام (متر) · x يمين(+)/يسار(−) العدّاء · y ارتفاع.
   ===================================================================== */
(function () {
  "use strict";
  const N = window.NET;
  if (!N) return;
  const { esc, TC } = N;
  /* كل الأرقام قابلة للضبط */
  const C = {
    L: 118, HW: 2, PR: 0.3, /* طول المسار، نصف العرض (بلاطتين)، نصف عرض اللاعب */
    SPD: 4.3, ACC: 34, AIR: 0.55, JV: 6.4, G: 18, COY: 0.22, /* المهلة بعد الحافة: فرصة إنقاذ */
    DASH: 10, DT: 0.2, DCD: 3000, /* الاندفاع */
    PCD: 950, PR2: 1.6, PKB: 6.6, PTH: 9.2, PSF: 950, SAFE: 1000, /* الدفع: التبريد، المدى، القوة، الحماية */
    T: 70000, AFTER: 12000, INTRO: 6000, RRES: 8000, RESP: 2000,
    EN: 4, REG: 2300, TCD: 7500, TGAP: 450, LEAD: 130, W: 0.62, /* المتحكم: طاقته، رجوع الشحنة، تبريد كل فخ، بين الفخين، مهلة الشبكة، والإنذار بالثواني */
  };
  const WIN_PTS = 300;
  function rng(s) {
    return () => ((s = (s + 0x6d2b79f5) | 0), (s = Math.imul(s ^ (s >>> 15), 1 | s)), (s ^= s + Math.imul(s ^ (s >>> 7), 61 | s)), ((s ^ (s >>> 14)) >>> 0) / 4294967296);
  }
  const cl = (v, a, b) => Math.max(a, Math.min(b, v));
  /* ---------------- المسار ---------------- */
  const memo = {};
  /* الفخاخ: الاسم والرمز ومدة الشغل بالثواني (بعد الإنذار) */
  const TK = {
    pit: { n: "حفرة", e: "🕳️", a: 2 },
    rise: { n: "طلعة", e: "⬆️", a: 1.9 },
    slab: { n: "نزلة", e: "⬇️", a: 1.7 },
    fire: { n: "فرن ناري", e: "🔥", a: 1.6 },
    ham: { n: "مطرقة", e: "🔨", a: 1.9 },
    pist: { n: "كبّاس", e: "👊", a: 0.8 },
    log: { n: "جذع شوك", e: "🪵", a: 2.2 },
  };
  function course(seed) {
    if (memo[seed]) return memo[seed];
    const r = rng(seed || 1),
      sh = (L) => {
        for (let i = L.length - 1; i > 0; i--) {
          const j = Math.floor(r() * (i + 1));
          [L[i], L[j]] = [L[j], L[i]];
        }
        return L;
      };
    const O = { boxes: [], holes: [], tr: [], cp: [0] };
    /* عقبات المسار الثابتة بأماكنها، والباقي فخاخ من الأنواع السبعة (كل نوع يطلع قبل ما يتكرر) */
    const st = sh(["gap", "lhole", "beam", "step"]);
    let bag = [],
      last = "";
    const kind = () => {
      if (!bag.length) bag = sh(Object.keys(TK));
      if (bag[bag.length - 1] === last && bag.length > 1) bag.unshift(bag.pop());
      return (last = bag.pop());
    };
    const trap = (d) => {
      const k = kind(),
        o = { i: O.tr.length, k, d, x0: -2, x1: 2, d0: d, d1: d + 2.3 };
      if (k === "pit") [o.x0, o.x1] = [[-2, 0], [0, 2], [-2, 0.75], [-0.75, 2]][Math.floor(r() * 4)];
      else if (k === "fire" || k === "slab") [o.x0, o.x1] = [[-2, 0.75], [-0.75, 2]][Math.floor(r() * 2)];
      else if (k === "rise") o.d1 = d + 1.5;
      else if (k === "ham" || k === "pist") (o.d0 = d - 0.1), (o.d1 = d + 1.3);
      else if (k === "log") (o.d0 = d - 5), (o.d1 = d + 12);
      O.tr.push(o);
    };
    for (let i = 0; i < 14; i++) {
      const d = 8 + i * 7.7;
      O.cp.push(d - 2.6);
      const k = i % 3 === 2 && i < 12 ? st[(i / 3) | 0] : "";
      if (!k) trap(d);
      else {
        if (k === "gap") O.holes.push({ x0: -3, x1: 3, d0: d, d1: d + 1.7 });
        else if (k === "lhole") O.holes.push({ x0: -3, x1: 0, d0: d - 1, d1: d + 3 });
        else if (k === "beam") {
          O.holes.push({ x0: -3, x1: -0.75, d0: d - 1, d1: d + 2.8 });
          O.holes.push({ x0: 0.75, x1: 3, d0: d - 1, d1: d + 2.8 });
        } else O.boxes.push({ k: "step", x0: -2, x1: 2, d0: d - 1, d1: d + 2.6, h: 0.75 });
        if (i < 11) trap(d + 4.6);
      }
    }
    return (memo[seed] = O);
  }
  /* حالة الفخ: ثواني من بداية شغله (سالب = إنذار)، أو null = ساكن */
  function phase(o, T, ts) {
    const t = T && T[o.i];
    if (t == null) return null;
    const u = ts - t - C.W;
    return u < -C.W || u > TK[o.k].a + 0.7 ? null : u;
  }
  const S01 = (u) => ((u = cl(u, 0, 1)), u * u * (3 - 2 * u));
  /* ارتفاع الطلعة: تنطلق فجأة وتنزل بهدوء */
  const riseH = (u) => (u == null || u < 0 ? 0 : 1.5 * Math.min(S01(u / 0.14), S01((TK.rise.a + 0.4 - u) / 0.4)));
  /* النزلة: ارتفاع قاع البلاطة عن الأرض */
  const slabY = (u) => (u == null ? 5.2 : u < 0 ? 5.2 + Math.sin(u * 70) * 0.03 : u < 0.24 ? 5.2 * (1 - (u / 0.24) * (u / 0.24)) : u < 1.3 ? 0 : 5.2 * S01((u - 1.3) / 0.9));
  const pitOpen = (u) => (u == null || u < 0 ? 0 : Math.min(S01(u / 0.12), S01((TK.pit.a + 0.35 - u) / 0.35)));
  /* المطرقة: ضربة رايحة وضربة راجعة */
  const hamA = (u) => (u == null || u < 0 ? 1.15 : 1.15 * Math.cos((Math.min(u, 1.9) / 1.9) * Math.PI * 2));
  const hamX = (u) => Math.sin(hamA(u)) * 4.35 * 0.72;
  const pistU = (u) => (u == null || u < 0 ? 0 : u < 0.14 ? u / 0.14 : u < 0.45 ? 1 : 1 - S01((u - 0.45) / 0.35));
  const tipX = (u) => 3 - pistU(u) * 3.9;
  const logD = (o, u) => o.d1 - Math.max(0, u) * ((o.d1 - o.d0) / TK.log.a);
  /* الصناديق المتحركة: طلعة مرفوعة أو نزلة نازلة */
  function dyn(O, T, ts) {
    const L = [];
    T &&
      O.tr.forEach((o) => {
        if (o.k !== "rise" && o.k !== "slab") return;
        const u = phase(o, T, ts);
        if (o.k === "rise") {
          const h = riseH(u);
          h > 0.25 && L.push({ k: "dyn", x0: o.x0, x1: o.x1, d0: o.d0, d1: o.d1, h });
        } else if (u != null && u >= 0.24 && u < 1.42) L.push({ k: "dyn", x0: o.x0, x1: o.x1, d0: o.d0, d1: o.d1, h: 0.95 });
      });
    return L;
  }
  /* أعلى أرض تحت القدم: −99 = فراغ */
  function ground(O, x, d, T, ts, y, D) {
    if (Math.abs(x) > C.HW + 0.12) return -99;
    for (const b of O.boxes) if (x > b.x0 - 0.12 && x < b.x1 + 0.12 && d > b.d0 - 0.12 && d < b.d1 + 0.12 && b.k === "step") return b.h;
    for (const b of D || []) if (x > b.x0 - 0.12 && x < b.x1 + 0.12 && d > b.d0 - 0.12 && d < b.d1 + 0.12 && y >= b.h - 0.35) return b.h;
    for (const h of O.holes) if (x > h.x0 && x < h.x1 && d > h.d0 && d < h.d1) return -99;
    if (T) for (const o of O.tr) if (o.k === "pit" && x > o.x0 && x < o.x1 && d > o.d0 && d < o.d1 && pitOpen(phase(o, T, ts)) > 0.45) return -99;
    return 0;
  }
  const GR = window.TFM_GRAB;
  const fresh = (x) => ({ d: 1, x, y: 0, vd: 0, vx: 0, vy: 0, kx: 0, kd: 0, gr: 1, air: 0, dash: -9, stun: -9, safe: -9, cp: 0 });
  /* خطوة محاكاة وحدة. mx يمين/يسار، mz لقدام. ts ثواني الجولة. T أوقات تشغيل الفخاخ. ترجع سبب السقوط لو طاح */
  function step(P, mx, mz, jump, dt, ts, seed, ev, T) {
    const O = course(seed),
      D = dyn(O, T, ts);
    const ml = Math.hypot(mx, mz);
    if (ml > 1) (mx /= ml), (mz /= ml);
    const stun = ts < P.stun ? 0.35 : 1,
      ac = C.ACC * (P.gr > 0 ? 1 : C.AIR) * dt;
    P.vx += cl(mx * C.SPD * stun - P.vx, -ac, ac);
    P.vd += cl(mz * C.SPD * stun - P.vd, -ac, ac);
    const dash = ts - P.dash < C.DT;
    const vx = (dash ? (P.ux || 0) * C.DASH : P.vx) + P.kx,
      vd = (dash ? (P.ud == null ? 1 : P.ud) * C.DASH : P.vd) + P.kd;
    const fr = Math.exp(-dt * (P.gr > 0 ? 4.2 : 2.2));
    P.kx *= fr;
    P.kd *= fr;
    let x = P.x + vx * dt,
      d = cl(P.d + vd * dt, 0, C.L + 6);
    /* الدرجة والطلعة والنزلة: جدار لو ما ارتفعت فوقه */
    for (const b of O.boxes.concat(D)) {
      const R = b.k === "dyn" ? 0.26 : 0.12;
      if (x <= b.x0 - R || x >= b.x1 + R || d <= b.d0 - R || d >= b.d1 + R || P.y >= b.h - 0.12) continue;
      if (P.d <= b.d0 - R + 0.02) (d = b.d0 - R), (P.vd = 0), (P.kd = 0);
      else if (P.d >= b.d1 + R - 0.02) (d = b.d1 + R), (P.vd = 0), (P.kd = 0);
      else if (b.x0 > -2 || b.x1 < 2) (x = b.x0 > -2 ? b.x0 - R : b.x1 + R), (P.vx = 0), (P.kx = 0);
    }
    P.x = cl(x, -4.5, 4.5);
    P.d = d;
    /* الارتفاع */
    const g = ground(O, P.x, P.d, T, ts, P.y, D);
    P.gr = P.y <= g + 0.02 && P.vy <= 0 && P.y > g - 0.35 ? 1 : Math.max(0, P.gr === 1 ? 1 - dt / C.COY : P.gr - dt / C.COY);
    if (jump && P.gr > 0 && P.y > -0.5) {
      P.vy = C.JV;
      P.gr = 0;
      ev && ev("jump");
    }
    P.vy -= C.G * dt;
    let y = P.y + P.vy * dt;
    if (g > -90 && y <= g && P.y >= g - 0.35) {
      if (P.air > 0.25) ev && ev("land");
      y = g;
      P.vy = 0;
      P.gr = 1;
    }
    P.y = y;
    P.air = P.gr === 1 ? 0 : (P.air || 0) + dt;
    /* الفخاخ */
    let why = "";
    if (T)
      for (const o of O.tr) {
        const u = phase(o, T, ts);
        if (u == null || u < 0) continue;
        const inn = P.x > o.x0 - 0.1 && P.x < o.x1 + 0.1 && P.d > o.d0 - 0.1 && P.d < o.d1 + 0.1,
          hit = (kx, kd, vy, s) => {
            P.kx = kx;
            P.kd = kd;
            if (vy) (P.vy = vy), (P.gr = 0);
            P.safe = ts + 1.1;
            P.stun = ts + (s || 0.45);
            ev && ev("slam", o);
          };
        if (o.k === "pit") {
          if (inn && P.y < 0.05 && pitOpen(u) > 0.45) P.tp = [o.i, ts];
        } else if (o.k === "rise") {
          /* واقف عليها لحظة الطلوع: تقذفه لفوق ولورا */
          if (inn && u < 0.16 && P.y < 1.2 && ts > (P.rs || -9)) {
            P.rs = ts + 1;
            hit(0, -7.5, 8.2, 0.3);
            P.y = Math.max(P.y, riseH(u) + 0.02);
          }
        } else if (ts <= P.safe) continue;
        else if (o.k === "fire") {
          if (inn && u < TK.fire.a && P.y < 1.7) (why = "burn"), (P.tp = [o.i, ts]);
        } else if (o.k === "slab") {
          if (inn && u > 0.12 && u < 0.3 && P.y < 1.5) (why = "crush"), (P.tp = [o.i, ts]);
        } else if (o.k === "ham") {
          const hx = hamX(u);
          if (Math.abs(P.d - o.d - 0.6) < 0.7 && Math.abs(P.x - hx) < 0.8 && P.y < 1.35) hit((hamX(u + 0.03) >= hx ? 1 : -1) * 9.5, 0, 2.2);
        } else if (o.k === "pist") {
          if (u < 0.5 && Math.abs(P.d - o.d - 0.6) < 0.78 && P.x > tipX(u) - 0.35 && P.y < 1.2) hit(-10, 0, 0, 0.4);
        } else if (o.k === "log") {
          if (u < TK.log.a && Math.abs(P.d - logD(o, u)) < 0.62 && P.y < 0.78) hit(0, -9, 3.2, 0.6);
        }
      }
    if (P.d > O.cp[P.cp + 1] && P.gr === 1 && g === 0) P.cp++;
    return why || (P.y < -3.5 ? "fell" : "");
  }
  const SIM = { C, TK, course, ground, phase, riseH, slabY, pitOpen, hamA, hamX, pistU, tipX, logD, step, fresh };

  /* ---------------- الهوست ---------------- */
  const roster = (ctx) => N.SD().flatMap((t) => ctx.team(t).map((p) => ({ pid: p.pid, t, nm: p.name, av: p.av || "" })));
  const rint = (n) => crypto.getRandomValues(new Uint32Array(1))[0] % n;
  const team = () => N.MODE.md !== "ind";
  const num = (v) => typeof v === "number" && v === v && Math.abs(v) < 1e14;
  function newGame(G) {
    Object.assign(G, { applied: [], ph: "ready", gid: N.rid(6), pl: [], S: {}, rd: 0, order: [], who: "", pts: {}, wn: {}, st: {}, ev: [], evi: 0, ars: [], res: null, final: null, A: null, tr: [] });
  }
  const event = (G, ctx, o) => {
    G.ev.push(Object.assign({ i: ++G.evi, t: Math.round(ctx.now()) }, o));
    if (G.ev.length > 8) G.ev.shift();
  };
  const runners = (G) => G.pl.filter((p) => p.pid !== G.who);
  const stat = (G, pid) => (G.st[pid] = G.st[pid] || { fin: 0, hit: 0, shot: 0, push: 0 });
  const score = (G, pid, n) => {
    const p = G.pl.find((q) => q.pid === pid);
    if (p) G.pts[p.t] = (G.pts[p.t] || 0) + n;
  };
  function startRound(G, ctx) {
    G.seed = 1 + rint(1e9);
    G.who = G.order[G.rd % G.order.length];
    G.t0 = ctx.now() + C.INTRO;
    G.ph = "run";
    G.res = null;
    G.ev = [];
    G.tr = [];
    G.S = {};
    G.f2 = 0;
    G.A = { am: C.EN, at: G.t0, cd: 0 };
    runners(G).forEach((p, i) => {
      const n = G.pl.length - 1,
        x = n < 2 ? 0 : +(-1.3 + (2.6 * i) / (n - 1)).toFixed(2);
      G.S[p.pid] = { i, x0: x, s: [[G.t0, x, 1, 0, 0, 0]], fin: 0, falls: 0, safe: 0, pc: 0, sh: 0 };
    });
  }
  /* رجوع شحنات المتحكم مع الوقت */
  function refill(G, now) {
    const A = G.A;
    if (A.am >= C.EN) A.at = now;
    while (A.am < C.EN && now - A.at >= C.REG) (A.am++, (A.at += C.REG));
  }
  /* كم عدّاء لازم يوصل؟ أغلبهم */
  const need = (G) => Math.max(1, Math.ceil(runners(G).length * 0.6));
  function endRound(G, ctx) {
    const L = runners(G),
      nFin = L.filter((p) => G.S[p.pid].fin).length,
      rw = nFin >= need(G),
      ar = G.pl.find((p) => p.pid === G.who);
    if (rw) L.forEach((p) => score(G, p.pid, 2));
    else score(G, G.who, 5);
    const win = rw ? L : [ar];
    win.forEach((p) => (G.wn[p.pid] = (G.wn[p.pid] || 0) + 1));
    G.rd++;
    G.res = {
      rw: rw ? 1 : 0,
      nFin,
      need: need(G),
      who: G.who,
      L: L.map((p) => ({ pid: p.pid, t: p.t, nm: p.nm, f: G.S[p.pid].fin ? +((G.S[p.pid].fin - G.t0) / 1000).toFixed(1) : 0, d: Math.round(Math.min(C.L, G.S[p.pid].s[G.S[p.pid].s.length - 1][2])), falls: G.S[p.pid].falls })).sort((a, b) => (a.f || 1e9) - (b.f || 1e9) || b.d - a.d),
      hits: stat(G, G.who).rh === G.rd - 1 ? stat(G, G.who).rn : 0,
      more: G.rd < G.rn ? 1 : 0,
    };
    G.ph = "rres";
    G.resAt = ctx.now() + C.RRES;
    ctx.log(`😈 تحدي الرامي · الجولة ${G.rd}: ${rw ? `فاز العدّاؤون (${nFin} وصلوا)` : `فاز المتحكم ${ar.nm}`}`, "sys");
  }
  function advance(G, ctx) {
    if (G.ph !== "run") return false;
    const now = ctx.now();
    if (now < G.t0) return false;
    refill(G, now);
    let ch = false;
    const L = runners(G),
      n = L.filter((p) => G.S[p.pid].fin).length;
    if (n >= need(G) && !G.f2) (G.f2 = now), (ch = true);
    if (n >= L.length || now >= G.t0 + C.T || (G.f2 && now - G.f2 > C.AFTER)) return endRound(G, ctx), true;
    return ch;
  }
  /* جهاز الهوست نام أو وقف ورجع: نزحزح الجولة بقدر الفراغ */
  function thaw(G, now) {
    const gap = now - (G.lt || now);
    G.lt = now;
    if (gap < 2500 || G.ph !== "run") return false;
    G.t0 += gap;
    if (G.f2) G.f2 += gap;
    G.A.at += gap;
    G.tr = G.tr.map((t) => (t ? t + gap : t));
    Object.values(G.S).forEach((S) => {
      S.s.forEach((q) => (q[0] += gap));
      S.fin && (S.fin += gap);
      GR.shift(S, gap);
    });
    return true;
  }
  function move(G, who, d, ctx) {
    const S = G.S[who.pid],
      now = ctx.now();
    if (!S || !d || d.r !== G.rd) return 0;
    let key = false;
    (Array.isArray(d.s) ? d.s.slice(-4) : []).forEach((q) => {
      if (!Array.isArray(q) || q.length !== 6 || !q.every(num)) return;
      const l = S.s[S.s.length - 1];
      let [t, x, dd, vx, vd, y] = q;
      if (t <= l[0] || t > now + 250 || t < G.t0 - 100) return;
      /* ما يقفز لقدام أسرع من الممكن (الرجوع للخلف مسموح: سقوط) */
      dd = cl(dd, 0, Math.min(C.L + 6, l[2] + ((t - l[0]) / 1000) * 14 + 0.8));
      S.s.push([Math.round(t), +cl(x, -4.5, 4.5).toFixed(2), +dd.toFixed(2), +cl(vx, -12, 12).toFixed(2), +cl(vd, -12, 12).toFixed(2), +cl(y, -5, 3).toFixed(2)]);
      if (!S.fin && dd >= C.L && now - G.t0 > C.L / 14 * 1000) {
        S.fin = Math.round(t);
        key = true;
        const first = !runners(G).some((p) => p.pid !== who.pid && G.S[p.pid].fin);
        score(G, who.pid, first ? 4 : 3);
        stat(G, who.pid).fin++;
        event(G, ctx, { k: "f", a: who.pid });
      }
    });
    while (S.s.length > 40) S.s.shift();
    /* ضربة فخ: تنحسب للمتحكم لو الفخ فعلاً اشتغل قبل شوي */
    const x = d.x | 0,
      ti = Array.isArray(d.ti) ? d.ti[0] | 0 : -1,
      real = ti >= 0 && G.tr[ti] && now - G.tr[ti] < 6000;
    if (x > (S.x || 0) && x < 400) {
      S.x = x;
      if (real) {
        const q = stat(G, G.who);
        q.hit++;
        if (q.rh !== G.rd) (q.rh = G.rd), (q.rn = 0);
        const own = (pid) => (G.pl.find((p) => p.pid === pid) || {}).t;
        /* الفخ يضرب الكل، بس صيد زميله بالفريق ما يحسب له نقطة */
        if (own(G.who) !== own(who.pid) && ++q.rn <= 8) score(G, G.who, 1);
        key = true;
        event(G, ctx, { k: "t", a: who.pid, i: ti });
      }
    }
    const f = d.f | 0;
    if (f > S.falls && f < 200) {
      S.falls = f;
      key = true;
      event(G, ctx, { k: "o", a: who.pid });
    }
    return advance(G, ctx) || key ? true : 2;
  }
  function trigger(G, who, d, ctx) {
    const now = ctx.now(),
      A = G.A,
      i = d && d.i | 0;
    if (G.ph !== "run" || who.pid !== G.who || !d || d.r !== G.rd || now < G.t0 || !course(G.seed).tr[i]) return 0;
    refill(G, now);
    if (A.am <= 0 || now - A.cd < C.TGAP - 150 || (G.tr[i] && now - G.tr[i] < C.TCD - 250)) return 0;
    if (A.am === C.EN) A.at = now;
    A.am--;
    A.cd = now;
    G.tr[i] = Math.round(now + C.LEAD);
    stat(G, G.who).shot++;
    return true;
  }
  /* الدفع: الحكم للهوست (المدى والتبريد والحماية) */
  function grabIt(G, who, d, ctx) {
    const now = ctx.now(),
      S = G.S[who.pid];
    if (G.ph !== "run" || !S || S.fin || !d || d.r !== G.rd || now < G.t0 + 800) return 0;
    const me = G.pl.find((p) => p.pid === who.pid),
      T = runners(G).find((p) => p.pid === d.to),
      B = T && T.t !== me.t && !G.S[T.pid].fin ? G.S[T.pid] : null,
      a = S.s[S.s.length - 1],
      b = B && B.s[B.s.length - 1],
      r = GR.grab(G.S, who.pid, B ? T.pid : "", now, b && Math.abs(b[5] - a[5]) < 0.9 ? Math.hypot(b[1] - a[1], b[2] - a[2]) : 99);
    if (!r) return 0;
    event(G, ctx, { k: "g", a: who.pid, b: r === 2 ? T.pid : 0, dg: r === 2 ? 0 : GR.dgd(B, B && T.pid, now) });
    return true;
  }
  function push(G, who, d, ctx) {
    const now = ctx.now(),
      S = G.S[who.pid];
    if (G.ph !== "run" || !S || !d || d.r !== G.rd || now < G.t0 + 800 || GR.held(S, now) || now < (S.nop || 0)) return 0;
    const pv = GR.prey(G.S, who.pid, now);
    if ((!pv && now - S.pc < C.PCD - 250) || GR.early(G.S, pv, now)) return 0;
    S.pc = now;
    const me = G.pl.find((p) => p.pid === who.pid),
      a = S.s[S.s.length - 1];
    let B = null,
      bd = C.PR2 + (pv ? 1.6 : 0.6);
    runners(G).forEach((p) => {
      const Q = G.S[p.pid];
      if (p.pid === who.pid || p.t === me.t || Q.fin || (pv ? p.pid !== pv : now < Q.safe)) return;
      const b = Q.s[Q.s.length - 1],
        l = Math.hypot(b[1] - a[1], b[2] - a[2]) + (p.pid === d.to ? -0.3 : 0);
      if (l < bd && Math.abs(b[5] - a[5]) < 0.9) (bd = l), (B = { p, Q, b });
    });
    if (!B) return event(G, ctx, { k: "p", a: who.pid }), true;
    if (!pv && GR.safe(B.Q, now)) return event(G, ctx, { k: "p", a: who.pid, dg: B.p.pid }), true;
    B.Q.safe = now + C.PSF;
    B.Q.nop = now + 380; /* الأفضلية للي ضغط أول */
    GR.free(G.S, B.p.pid, now);
    if (GR.held(B.Q, now)) B.Q.gu = Math.round(now);
    const KB = (pv ? C.PTH : C.PKB) * GR.soft(B.Q, now);
    let dx = B.b[1] - a[1],
      dd = B.b[2] - a[2];
    const l = Math.hypot(dx, dd) || 1;
    stat(G, who.pid).push++;
    event(G, ctx, { k: "p", a: who.pid, b: B.p.pid, kx: +((dx / l) * KB).toFixed(2), kd: +((dd / l) * KB).toFixed(2), th: pv ? 1 : 0 });
    return true;
  }

  N.reg({
    id: "arc",
    title: "تحدي الرامي",
    skin: "gx-fire",
    preload: () => load3d().catch(() => {}),
    fast: {
      a: { mv: 1 },
      get: (G, pid) => {
        if (G.ph !== "run") return 0;
        if (pid === G.who) return 0;
        const S = G.S && G.S[pid];
        return S ? { p: pid, r: G.rd, s: S.s[S.s.length - 1] } : 0;
      },
      ap(v, q) {
        if (v.ph !== "run" || v.rd !== q.r) return;
        const p = v.ps.find((x) => x.pid === q.p);
        if (p && p.s && q.s[0] > p.s[0]) p.s = q.s;
      },
    },
    how: "عدّائين يحاولون يوصلون آخر المسار، و<b>واحد منكم مخفي ما يشوفونه يشغّل عليهم الفخاخ</b>: حفر، طلعة، نزلة، فرن ناري، مطرقة، كبّاس، وجذع شوك. كل فخ له <b>إنذار أحمر</b> لحظة قبل ما يشتغل. يفوز العدّاؤون لو <b>وصل أغلبهم</b> قبل نهاية الوقت. دور المتحكم يدور على الكل.",
    defaults: () => ({ rn: 4 }),
    setupHTML(o) {
      const S = (k, L, t, d) => `<div class="nx-opts"><b>${t}</b><div class="seg2">${L.map(([v, x]) => `<button type="button" data-nx="opt" data-k="${k}" data-v="${v}" aria-pressed="${String((o && o[k]) || d) === String(v)}">${x}</button>`).join("")}</div></div>`;
      return S("rn", [[2, "جولتين"], [4, "4 جولات"], [8, "8 جولات"]], "عدد الجولات", 4);
    },
    check(ctx) {
      const n = roster(ctx).length;
      return n < 3 ? "تحتاج 3 لاعبين على الأقل: عدّائين ومتحكم بالفخاخ" : n > 6 ? "تنلعب حتى 6 لاعبين" : "";
    },
    live: (G) => G.pl.reduce((o, p) => ((o[p.t] = [G.pts[p.t] || 0, String(G.pts[p.t] || 0)]), o), {}),
    standing(G) {
      const o = {};
      G.pl.forEach((p) => (o[p.t] = (G.pts[p.t] || 0) * 10));
      return o;
    },
    init(ctx, o) {
      const G = { rn: [2, 4, 8].includes(+(o || {}).rn) ? +o.rn : 4 }; /* بثلاثة لاعبين تنقص لثلاث جولات وقت البداية عشان العدل */
      newGame(G);
      return G;
    },
    view(G, who, ctx) {
      const list = G.ph === "ready" ? roster(ctx) : G.pl;
      const v = { ph: G.ph, gid: G.gid, rd: G.rd, RN: G.rn, t0: G.t0 || 0, seed: G.seed || 0, team: team() ? 1 : 0, who: G.who, ev: G.ph === "run" ? G.ev : [], f2: G.f2 || 0 };
      v.ps = list.map((p) => {
        const S = G.S[p.pid],
          o = { pid: p.pid, t: p.t, nm: p.nm, av: p.av, pts: G.pts[p.t] || 0 };
        if (S) Object.assign(o, { x0: S.x0, i: S.i, s: S.s[S.s.length - 1], fin: S.fin, falls: S.falls }), GR.out(S, o, ctx.now());
        return o;
      });
      if (G.ph === "run") {
        v.tr = Array.from(G.tr, (t) => t || 0);
        v.need = need(G);
        if (who.pid === G.who || who.role === "host") (v.am = G.A.am), (v.amAt = G.A.at);
      }
      if (G.ph === "rres" || G.ph === "final") v.res = G.res;
      if (G.ph === "final") v.final = G.final;
      if (who.role === "host") {
        v.status = list.map((p) => {
          const S = G.S[p.pid];
          return { pid: p.pid, sd: p.t, r: "", x: G.ph === "ready" ? "جاهز" : p.pid === G.who ? "😈 المتحكم" : !S ? "" : S.fin ? "🏁 وصل" : `${Math.round(S.s[S.s.length - 1][2])} م`, ok: true, now: false };
        });
        v.ctl = G.ph === "ready" ? [{ c: "start", t: "▶ ابدأ تحدي الرامي" }] : G.ph === "rres" ? [{ c: "next", t: "⏩ التالي الحين", ghost: true }] : G.ph === "final" ? [{ c: "redo", t: "🔁 إعادة اللعبة", ghost: true }] : [];
      }
      return v;
    },
    act(G, who, a, d, ctx) {
      if (thaw(G, ctx.now())) return true;
      if (a === "trap") return trigger(G, who, d, ctx);
      if (a === "push") return push(G, who, d, ctx);
      if (a === "grab") return grabIt(G, who, d, ctx);
      if (a === "dg") return GR.dodge(G.S, who.pid, ctx.now(), d);
      if (a === "esc") {
        const now = ctx.now(),
          r = GR.esc(G.S, who.pid, now, d && d.n),
          b = r === 3 && G.S[who.pid].gb,
          Q = b && G.S[b];
        if (Q && !Q.fin) {
          const p = G.S[who.pid].s.slice(-1)[0],
            q = Q.s.slice(-1)[0],
            dx = q[1] - p[1],
            dd = q[2] - p[2],
            l = Math.hypot(dx, dd) || 1;
          Q.nop = now + 380;
          event(G, ctx, { k: "p", a: who.pid, b, kx: +((dx / l) * C.PKB).toFixed(2), kd: +((dd / l) * C.PKB).toFixed(2), th: 0, ct: 1 });
        }
        return r ? true : 0;
      }
      if (a === "rel") return GR.free(G.S, who.pid, ctx.now()) ? true : 0;
      if (a !== "mv" || G.ph !== "run") return 0;
      return move(G, who, d, ctx);
    },
    ctl(G, c, d, ctx) {
      if (c === "start" && G.ph === "ready") {
        const R = roster(ctx);
        if (R.length < 3 || R.length > 6) return "تنلعب من 3 إلى 6 لاعبين";
        G.pl = R;
        /* ترتيب الرماة عشوائي، وبالفرق يتبادل الفريقين */
        const sh = R.map((p) => [rint(1e6), p])
          .sort((a, b) => a[0] - b[0])
          .map((q) => q[1]);
        const A = sh.filter((p) => p.t === sh[0].t),
          B = sh.filter((p) => p.t !== sh[0].t);
        if (R.length === 3 && G.rn > 2) G.rn = G.rn === 4 ? 3 : G.rn === 8 ? 6 : G.rn;
        /* خمسة أو ستة: كل واحد ياخذ دور المتحكم بنفس العدد */
        if (R.length > 4 && G.rn > 2) G.rn = R.length * (G.rn === 8 ? 2 : 1);
        G.order = (team() && A.length === B.length ? A.flatMap((p, i) => [p, B[i]]) : sh).map((p) => p.pid);
        startRound(G, ctx);
        ctx.log("😈 تحدي الرامي: بدأ", "sys");
        return true;
      }
      if (c === "next" && G.ph === "rres") return (G.resAt = ctx.now()), true;
      if (c === "redo" && G.ph === "final") {
        (G.applied || []).forEach(([t, p]) => ctx.add(t, -p, "إعادة تحدي الرامي: سحب المكافأة"));
        newGame(G);
        return true;
      }
      return "";
    },
    tick(G, ctx) {
      const now = ctx.now();
      if (thaw(G, now)) return true;
      if (G.ph === "run") {
        return advance(G, ctx);
      }
      if (G.ph === "rres" && now >= G.resAt) {
        if (G.res.more) startRound(G, ctx);
        else {
          G.ph = "final";
          const D = this.standing(G),
            S = Object.keys(D).map(Number).sort((a, b) => D[b] - D[a]);
          G.final = S.map((t) => {
            const q = G.pl.filter((p) => p.t === t).map((p) => stat(G, p.pid)),
              sum = (k) => q.reduce((s, x) => s + x[k], 0);
            return { t, p: G.pts[t] || 0, f: sum("fin"), h: sum("hit"), s: sum("shot"), k: sum("push") };
          });
          S.filter((t) => D[t] === D[S[0]]).forEach((t) => {
            if (ctx.add(t, WIN_PTS, "تحدي الرامي: المركز الأول", `arc:${G.gid}:${t}`)) G.applied.push([t, WIN_PTS]);
          });
          ctx.log("😈 تحدي الرامي: انتهت اللعبة", "sys");
        }
        return true;
      }
      return false;
    },
    render(el, v, api) {
      const st = el._st || (el._st = { keys: {}, joy: [0, 0], ar: [] });
      st.v = v;
      st.api = api;
      if (!v || v.ph == null) {
        el.innerHTML = '<div class="frx"><p class="fr-muted">…</p></div>';
        return;
      }
      if (v.ph === "final") {
        if (st.key !== "final") {
          st.key = "final";
          drop(st);
          el.innerHTML = finalHTML(v);
          sfx(api, "fanfare");
        }
        return;
      }
      if (st.key !== "live") {
        st.key = "live";
        st.rk = "";
        el.innerHTML = shell();
        bind(el);
        init3d(el);
      }
      const rk = `${v.gid}|${v.rd}|${v.seed}`;
      if (v.ph === "run" && st.rk !== rk) newRound(el, rk);
      if (v.ph === "run") events(el);
      hud(el);
    },
  });

  /* ---------------- الواجهة ---------------- */
  const sfx = (api, k) => {
    try {
      api.sfx[k] && api.sfx[k]();
    } catch (e) {}
  };
  const buzz = (n) => {
    try {
      navigator.vibrate && navigator.vibrate(n);
    } catch (e) {}
  };
  const avI = (k) => (/^[a-z]+$/.test(k || "") ? `img/ui/av_${k}.webp` : "img/ui/av_blue.webp");
  const RCF = ["#31c54a", "#2f86ff", "#f04444"],
    rcOf = (p) => window.TFM_PAL.ui(p.pid, RCF[p.i || 0]); /* كل عدّاء بلون شخصيته */
  const nmOf = (v, pid) => esc((v.ps.find((p) => p.pid === pid) || {}).nm || "");
  const roleOf = (v, me) => (!v.ps.some((p) => p.pid === me) ? "watch" : me === v.who ? "master" : "runner");
  function shell() {
    return `<div class="frx rn arc${matchMedia("(pointer:coarse)").matches ? " is-touch" : ""}">
<div class="fr-stage" data-fr="stage"><canvas class="fr-cv" aria-label="تحدي الرامي"></canvas>
<div class="fr-top"><div class="fr-chip" data-fr="rd"></div><div class="rn-bar" data-fr="bar"><i></i><span data-fr="dots"></span><em>🏁</em></div><div class="fr-chip" data-fr="tm"></div></div>
<div class="fr-ros" data-fr="ros"></div>
<div class="fr-cd" data-fr="cd" aria-live="polite"></div><div class="fr-msg" data-fr="msg" aria-live="polite"></div><div class="fr-pop" data-fr="pop"></div><div class="fr-burn" data-fr="burn"></div>
<div class="fr-jz" data-fr="jz"></div><div class="fr-joy" data-fr="joy"><i></i></div>
<button type="button" class="fr-jump" data-fr="jump"><b>اقفز</b></button>
<button type="button" class="ar-b ar-dash" data-fr="dash"><span>💨</span><b>اندفع</b></button>
<button type="button" class="ar-b ar-push" data-fr="push"><span>🥊</span><b>بوكس</b></button>
<button type="button" class="ar-b ar-grab" data-fr="grab"><span>✊</span><b>امسك</b></button>
<div class="tp-lay" data-fr="lay"></div>
<div class="tp-bar" data-fr="en"></div>
<div class="fr-load" data-fr="load"><i></i><b>جاري تجهيز الساحة…</b></div></div>
<p class="fr-help" data-fr="help"></p></div>`;
  }
  const now0 = (api) => api.now();
  function newRound(el, rk) {
    const st = el._st,
      v = st.v,
      api = st.api,
      me = v.ps.find((p) => p.pid === api.me);
    st.rk = rk;
    st.role = roleOf(v, api.me);
    st.evk = 0;
    st.cdn = null;
    st.mv = {};
    st.sm = {};
    st.keys = {};
    st.joy = [0, 0];
    st.lag = 150;
    st.cam = { off: 0, f: 10 };
    st.used = {};
    st.ue = null;
    st.snd = {};
    st.loc = null;
    if (st.role === "runner" && me && me.s) {
      /* دخل من جديد وسط الجولة: يكمل من آخر مكان */
      st.loc = Object.assign(fresh(me.x0), { d: me.s[2], x: me.s[1], t: 0, falls: me.falls || 0, fin: me.fin ? 1 : 0, sent: 0, q: [], fx: {}, hx: 0, ti: [-1, 0] });
      const O = course(v.seed);
      while (O.cp[st.loc.cp + 1] < st.loc.d) st.loc.cp++;
    }
    const q = el.querySelector(".frx");
    q.dataset.role = st.role;
    const lay = el.querySelector('[data-fr="lay"]');
    lay.innerHTML = st.role === "master" ? course(v.seed).tr.map((o) => `<button type="button" class="tp-b" data-tp="${o.i}" aria-label="${TK[o.k].n}"><span>${TK[o.k].e}</span><b>${TK[o.k].n}</b></button>`).join("") : "";
    el.querySelector('[data-fr="help"]').innerHTML =
      st.role === "master" ? "😈 اضغط على الفخ (أو رقمه <kbd>1</kbd>–<kbd>9</kbd>) لما يقربون منه · الكاميرا تتبعهم، وحركها بـ <kbd>A</kbd><kbd>D</kbd> أو السحب" : st.role === "runner" ? "الحركة <kbd>WASD</kbd> · القفز <kbd>مسافة</kbd> · الاندفاع <kbd>Shift</kbd> · البوكس <kbd>J</kbd> أو كليك · المسك <kbd>G</kbd> أو كليك يمين" : "أنت تتفرج على الساحة";
  }
  function pop(el, x, c) {
    const p = el.querySelector('[data-fr="pop"]');
    if (!p) return;
    p.textContent = x;
    p.className = "fr-pop";
    void p.offsetWidth;
    p.className = "fr-pop on " + (c || "");
  }
  const set = (el, k, h) => {
    const e = el.querySelector(`[data-fr="${k}"]`);
    if (e && e._h !== h) (e._h = h), (e.innerHTML = h);
    return e;
  };
  function hud(el) {
    const st = el._st,
      v = st.v,
      api = st.api;
    set(el, "rd", `الجولة ${Math.min(v.RN, v.rd + (v.ph === "rres" ? 0 : 1))} / ${v.RN}`);
    let m = "";
    if (v.ph === "ready") m = "استعدوا…";
    else if (v.ph === "rres" && v.res) {
      const R = v.res;
      m = `<strong>${R.rw ? "🏁 فاز العدّاؤون!" : "😈 فاز المتحكم!"}</strong><ol>${R.L.map((r, i) => `<li style="--tc:${TC[r.t]}"><i>${i + 1}</i><b>${esc(r.nm)}</b><span>${r.f ? `🏁 ${r.f} ث` : `وصل ${r.d} م`}</span><em>${r.falls ? `🔥${r.falls}` : ""}</em></li>`).join("")}</ol><small>😈 المتحكم ${nmOf(v, R.who)}: ${R.hits} ضربة فخ · ${R.more ? "الجولة الجاية بمتحكم جديد…" : "النتيجة النهائية بعد شوي…"}</small>`;
      if (st.rs !== v.gid + v.rd) {
        st.rs = v.gid + v.rd;
        sfx(api, (R.rw ? api.me !== R.who : api.me === R.who) ? "win" : "reveal");
      }
    }
    set(el, "msg", m).hidden = !m;
    el.querySelector(".frx").classList.toggle("playing", v.ph === "run" && st.role === "runner" && !(st.loc && st.loc.fin));
    el.querySelector(".frx").classList.toggle("master", v.ph === "run" && st.role === "master");
  }
  function finalHTML(v) {
    const F = v.final || [],
      nm = (t) => esc(N.teamName(t)),
      av = (t) => avI((v.ps.find((p) => p.t === t) || {}).av);
    return `<div class="frx fr-final"><h2>تحدي <b>الرامي</b></h2><h3>👑 ${F[0] ? nm(F[0].t) : ""}</h3><table><thead><tr><th>#</th><th>${v.team ? "الفريق" : "اللاعب"}</th><th>النقاط</th><th>مرات الوصول</th><th>ضربات/فخاخ</th><th>لكمات</th></tr></thead><tbody>${F.map((r, i) => `<tr class="${i ? "" : "win"}" style="--tc:${TC[r.t]}"><td>${i + 1}</td><td><img src="${av(r.t)}" alt=""> ${nm(r.t)}</td><td>${r.p}</td><td>${r.f}</td><td>${r.h}/${r.s}</td><td>${r.k}</td></tr>`).join("")}</tbody></table></div>`;
  }

  /* ---------------- التشغيل ---------------- */
  const loadScript = (u) =>
    (loadScript.m = loadScript.m || {})[u] ||
    (loadScript.m[u] = new Promise((ok, no) => {
      const s = document.createElement("script");
      s.src = u;
      s.onload = ok;
      s.onerror = () => {
        delete loadScript.m[u];
        no(new Error(u));
      };
      document.head.appendChild(s);
    }));
  async function load3d() {
    const b = "?v=" + (window.TFM_BUILD || "1");
    if (!window.THREE) await loadScript("js/vendor/three.min.js?v=158").catch(() => loadScript("https://cdn.jsdelivr.net/npm/three@0.158.0/build/three.min.js"));
    if (!window.TFM_CHAR) await loadScript("js/char3d.js" + b);
    if (!window.TFM_CINE) await loadScript("js/cine3d.js" + b);
    if (!window.ARC3D) await loadScript("js/arc3d.js" + b);
  }
  function drop(st) {
    st.tok = (st.tok || 0) + 1;
    try {
      st.g3 && st.g3.dispose();
    } catch (e) {}
    st.g3 = null;
  }
  async function init3d(el) {
    const st = el._st,
      tok = (st.tok = (st.tok || 0) + 1),
      ld = el.querySelector('[data-fr="load"]');
    try {
      await load3d();
      if (st.tok !== tok || !el.isConnected) return;
      st.g3 = window.ARC3D.create(window.THREE, el.querySelector(".fr-cv"), SIM);
      ld.hidden = true;
    } catch (e) {
      console.warn("arc3d", e);
      ld.innerHTML = "<b>⚠️ جهازك ما يدعم الرسم ثلاثي الأبعاد (WebGL)</b>";
    }
    let last = performance.now();
    const loop = (t) => {
      if (st.tok !== tok) return;
      if (!el.isConnected) return drop(st);
      requestAnimationFrame(loop);
      const dt = Math.min(0.1, Math.max(0.001, (t - last) / 1000));
      last = t;
      try {
        frame(el, dt);
      } catch (e) {
        console.error(e);
      }
    };
    requestAnimationFrame(loop);
  }
  function events(el) {
    const st = el._st,
      v = st.v,
      api = st.api,
      L = st.loc,
      now = api.now(),
      me = api.me;
    (v.ev || []).forEach((e) => {
      if (e.i <= st.evk) return;
      st.evk = e.i;
      if (now - e.t > 2000) return;
      GR.dodged(e, me, L, (t, k) => pop(el, t, k));
      const fx = (id) => (st.sm[id] = st.sm[id] || {});
      if (e.k === "g") {
        if (e.a !== me) fx(e.a).gn = now;
        if (!e.b) return;
        if (e.a === me && L) (L.gw = GR.C.CD), (L.gc = e.t + L.gw);
        TFM_SHOVE.show(el, api, v, e.a, e.b, "g");
        if (e.b === me) pop(el, "قاوم! اضغط بسرعة", "bad"), buzz(60);
        return;
      }
      if (e.k === "p") {
        if (e.a !== me) fx(e.a).pn = now - 100;
        if (!e.b) return;
        fx(e.b).ht = now;
        fx(e.b).hm = e.th;
        fx(e.b).hs = (e.kx || 0) >= 0 ? 1 : -1;
        GR.broke(e, me, L, now, (t, k) => pop(el, t, k));
        TFM_SHOVE.show(el, api, v, e.a, e.b, e.th ? "t" : "h");
        if (e.b === me && L) {
          const ts = (now - v.t0) / 1000;
          L.kx += e.kx;
          L.kd += e.kd;
          L.stun = ts + 0.25;
          L.safe = Math.max(L.safe, ts + 0.3);
          buzz(60);
        }
      } else if (e.k === "t") {
        const o = course(v.seed).tr[e.i];
        fx(e.a).ht = now;
        if (st.role === "master" && o) pop(el, `${TK[o.k].e} صدت ${nmOf(v, e.a)}!`, "near"), sfx(api, "win");
      } else if (e.k === "f") {
        if (e.a !== me) pop(el, `🏁 ${nmOf(v, e.a)} وصل`, "near"), sfx(api, "success");
      } else if (e.k === "o" && e.a !== me) {
        if (!(st.role === "master" && now - ((st.sm[e.a] || {}).ht || 0) < 900)) pop(el, `🔥 ${nmOf(v, e.a)} طاح بالحمم`, "near");
        sfx(api, "burn");
      }
    });
  }
  /* أوقات تشغيل الفخاخ بثواني الجولة (ضغطة المتحكم تبان عنده على طول) */
  function trigs(st) {
    const v = st.v,
      T = (v.tr || []).map((t) => (t ? (t - v.t0) / 1000 : null));
    for (const i in st.used) if (!v.tr || !(v.tr[i] >= st.used[i] - 400)) T[i] = (st.used[i] - v.t0) / 1000;
    return T;
  }
  function energy(st, now) {
    const v = st.v;
    let n = v.am || 0,
      at = v.amAt || now;
    if (st.ue && now - st.ue.t < 900 && !(v.tr && v.tr[st.ue.i] >= st.ue.t - 400)) n = Math.min(n, st.ue.n);
    while (n < C.EN && now - at >= C.REG) n++, (at += C.REG);
    return [n, n >= C.EN ? 1 : cl((now - at) / C.REG, 0, 1)];
  }
  function spring(el, i) {
    const st = el._st,
      v = st.v,
      now = st.api.now();
    if (st.role !== "master" || v.ph !== "run" || now < v.t0) return;
    const [n] = energy(st, now),
      o = course(v.seed).tr[i],
      l = Math.max((v.tr && v.tr[i]) || 0, st.used[i] || 0);
    if (!o || now - l < C.TCD || now - (st.lt || 0) < C.TGAP) return;
    if (n <= 0) return pop(el, "⚡ انتظر الشحن", "bad"), sfx(st.api, "no");
    st.lt = now;
    st.used[i] = now + C.LEAD;
    st.ue = { t: now, n: n - 1, i };
    sfx(st.api, "lockIn");
    buzz(25);
    st.api.send("trap", { r: v.rd, i });
  }
  function dash(el) {
    const st = el._st,
      L = st.loc,
      v = st.v,
      now = st.api.now(),
      ts = (now - v.t0) / 1000;
    if (!L || v.ph !== "run" || ts < 0 || L.fin || now < (L.dc || 0)) return;
    const H = GR.me(v, st.api.me, now);
    if (H.by) return GR.wiggle(L, st.api, v.rd);
    if (H.prey) return;
    L.dc = now + C.DCD;
    L.dash = ts;
    L.kx = L.kd = 0;
    L.stun = -9;
    st.api.send("dg", { r: v.rd, t: Math.round(now) }); /* الاندفاع يتفادى الضرب والمسك */
    const [mx, mz] = input(st);
    const l = Math.hypot(mx, mz);
    (L.ux = l > 0.2 ? mx / l : 0), (L.ud = l > 0.2 ? mz / l : 1);
    sfx(st.api, "boost");
  }
  function doPush(el) {
    const st = el._st,
      L = st.loc,
      v = st.v,
      now = st.api.now();
    if (!L || v.ph !== "run" || L.fin || now < v.t0 + 800) return;
    const H = GR.me(v, st.api.me, now);
    if (H.by) return GR.wiggle(L, st.api, v.rd);
    if (!H.prey && now < (L.pc || 0)) return;
    L.pc = now + C.PCD;
    (st.sm[st.api.me] = st.sm[st.api.me] || {}).pn = now;
    st.api.send("push", { r: v.rd, to: H.prey || nearest(st, C.PR2) });
  }
  function nearest(st, R) {
    const L = st.loc;
    let to = 0,
      bd = R;
    (st.P || []).forEach((o) => {
      if (o.me || o.fin || o.role !== "runner") return;
      const l = Math.hypot(o.d - L.d, o.x - L.x);
      if (l < bd) (bd = l), (to = o.id);
    });
    return to;
  }
  /* au: إعادة محاولة والزر مضغوط (بدون صوت ولا حركة لو ما فيه أحد) */
  function doGrab(el, au) {
    const st = el._st,
      L = st.loc,
      v = st.v,
      now = st.api.now();
    if (!L || v.ph !== "run" || L.fin || L.dead || now < v.t0 + 800) return;
    const H = GR.me(v, st.api.me, now);
    if (au && (H.by || H.prey)) return;
    if (H.by) return GR.wiggle(L, st.api, v.rd);
    if (H.prey) return st.api.send("rel", { r: v.rd });
    if (now < (L.gc || 0)) return;
    const to = nearest(st, GR.C.R + 0.1);
    if (au && !to) return;
    L.gw = GR.C.MISS; /* التبريد الكامل بس لما الهوست يأكد المسكة */
    L.gc = now + L.gw;
    (st.sm[st.api.me] = st.sm[st.api.me] || {}).gn = now;
    sfx(st.api, "swing");
    st.api.send("grab", { r: v.rd, to });
  }
  function doJump(el) {
    const st = el._st,
      L = st.loc;
    if (!L) return;
    const H = GR.me(st.v, st.api.me, st.api.now());
    if (H.by) return GR.wiggle(L, st.api, st.v.rd);
    if (!H.prey) L.want = st.api.now();
  }
  function input(st) {
    const K = st.keys;
    return [cl(st.joy[0] + (K.r ? 1 : 0) - (K.l ? 1 : 0), -1, 1), cl(st.joy[1] + (K.u ? 1 : 0) - (K.d ? 1 : 0), -1, 1)];
  }
  function runner(el, dt, ts, now) {
    const st = el._st,
      v = st.v,
      api = st.api,
      L = st.loc;
    if (L.dead) {
      /* طاح: يرجع لآخر نقطة أمان بعد لحظة */
      if (L.why === "fell") L.y -= dt * 4;
      if (now - L.dead > C.RESP) {
        const O = course(v.seed),
          d = L.cp ? O.cp[L.cp] : 1;
        Object.assign(L, fresh(0), { d, hx: L.hx, ti: L.ti, cp: L.cp, safe: ts + 1.5, t: ts, dead: 0, falls: L.falls, q: L.q, sent: 0, fx: L.fx, fin: 0, dc: L.dc, pc: L.pc, now: 1 });
      }
    } else if (ts >= 0 && !L.fin) {
      let [mx, mz] = input(st);
      const H = GR.me(v, api.me, now);
      if (H.prey) (mx *= GR.C.SPD), (mz *= GR.C.SPD);
      if (H.by) {
        /* الممسوك ينسحب لماسكه بسرعة محسوبة، فالجدران والحفر تشتغل طبيعي */
        const [ax, ad] = GR.drag(L, st.P, H.by, dt, "d");
        mx = mz = L.vx = L.vd = 0;
        L.dash = -9;
        L.kx = ax / Math.max(dt, 1e-3);
        L.kd = ad / Math.max(dt, 1e-3);
      }
      if (!L.t) L.t = ts;
      if (ts - L.t > 0.6 || ts < L.t - 0.3) L.t = ts - 0.05;
      const T = trigs(st);
      const ev = (k, o) => {
        if (k === "jump") sfx(api, "jumpUp");
        else if (k === "land") sfx(api, "land"), st.g3 && st.g3.burst("land", L.x, L.d, L.y);
        else {
          sfx(api, "thud");
          buzz(90);
          o && (L.hx++, (L.ti = [o.i, 1]), (L.now = 1), pop(el, `${TK[o.k].e} ${o.k === "rise" ? "طيّرتك!" : TK[o.k].n + " ضربك!"}`, "bad"));
          (st.sm[api.me] = st.sm[api.me] || {}).ht = now;
        }
      };
      while (L.t < ts && !L.dead) {
        const h = Math.min(1 / 90, ts - L.t);
        L.t += h;
        const jump = L.want && now - L.want < 160;
        const vy = L.vy;
        const why = step(L, mx, mz, jump, h, L.t, v.seed, ev, T);
        if (L.vy > vy + 3) L.want = 0;
        if (why) {
          const by = L.tp && L.t - L.tp[1] < 2.2 ? L.tp[0] : -1;
          L.dead = now;
          L.why = why;
          L.falls++;
          L.now = 1;
          if (by >= 0) L.hx++, (L.ti = [by, 1]);
          sfx(api, why === "burn" ? "burn" : why === "crush" ? "punchBig" : "fallOut");
          pop(el, why === "burn" ? "🔥 احترقت بالفرن! بترجع بعد لحظة" : why === "crush" ? "⬇️ النزلة سحقتك! بترجع بعد لحظة" : by >= 0 ? "🕳️ وقعت بالحفرة! بترجع بعد لحظة" : "🔥 طحت! بترجع بعد لحظة", "bad");
          buzz(150);
        }
        if (L.d >= C.L && L.gr === 1) {
          L.fin = 1;
          L.now = 1;
          sfx(api, "win");
          pop(el, "🏁 وصلت!", "near");
          break;
        }
      }
      /* الأجسام ما تتداخل */
      (st.P || []).forEach((o) => {
        if (o.me || o.fin || o.role !== "runner" || o.id === H.by || o.id === H.prey || Math.abs(o.d - L.d) > 0.5 || Math.abs(o.y - L.y) > 0.8) return;
        const ox = L.x - o.x;
        if (Math.abs(ox) < 0.55) L.x += Math.sign(ox || (api.me > o.id ? 1 : -1)) * (0.55 - Math.abs(ox)) * Math.min(1, dt * 6);
      });
    } else if (L.fin) {
      if (L.d < C.L + 4) (L.d += dt * 2.5), (L.vd = 2.5);
      else L.vd = 0;
      L.vx = 0;
    }
    const pn = performance.now();
    if (ts >= 0 && (L.now || pn - L.sent > (api.ms ? api.ms() : 100))) {
      const imp = L.now;
      L.sent = pn;
      L.now = 0;
      L.q.push([Math.round(now), +L.x.toFixed(2), +L.d.toFixed(2), L.dead ? 0 : +(L.vx + L.kx).toFixed(2), L.dead ? 0 : +(L.vd + L.kd).toFixed(2), +Math.max(-5, L.y).toFixed(2)]);
      L.q = L.q.slice(-3);
      const M = { r: v.rd, s: L.q, f: L.falls, x: L.hx, ti: L.ti };
      if (api.fast) api.fast("mv", M);
      if (!api.fast || imp) api.send("mv", M);
    }
  }
  function frame(el, dt) {
    GR.C.D = 0.74; /* بُعد الممسوك حسب مقاس الشخصية */
    const st = el._st,
      v = st.v,
      api = st.api,
      now = api.now(),
      run = v.ph === "run",
      ts = run ? (now - v.t0) / 1000 : -9,
      live = run && ts >= 0;
    if (!st.role) return;
    /* بطاقة الدور ثم العد التنازلي */
    let ct = "";
    if (run && ts < 0.9) ct = ts < -3 ? (st.role === "master" ? "😈 أنت المتحكم بالفخاخ! ما يشوفونك" : st.role === "runner" ? "🏃 اركض! فيه واحد مخفي يشغّل الفخاخ" : `المتحكم: ${(v.ps.find((p) => p.pid === v.who) || {}).nm || ""}`) : ts < 0 ? String(Math.ceil(-ts)) : "انطلق!";
    if (st.cdn !== ct) {
      st.cdn = ct;
      const cd = el.querySelector('[data-fr="cd"]');
      cd.textContent = ct;
      cd.className = "fr-cd" + (ct ? " on" : "") + (ct.length > 1 ? " go" : "");
      if (/^\d$/.test(ct)) sfx(api, "count");
      else if (ct === "انطلق!") sfx(api, "go");
    }
    const L = st.loc;
    if (L && run) runner(el, dt, ts, now);
    /* كل الشخصيات */
    let lagS = 0,
      lagN = 0;
    const P = v.ps.map((p) => {
      const F = st.sm[p.pid] || (st.sm[p.pid] = {}),
        mine = p.pid === api.me,
        o = { id: p.pid, me: mine ? 1 : 0, role: p.pid === v.who ? "master" : "runner", col: rcOf(p), nm: p.nm, pn: (now - (F.pn || 0)) / 1000, gn: (now - (F.gn || 0)) / 1000, ht: (now - (F.ht || 0)) / 1000, hs: F.hs || 1, hm: F.hm, x: p.x0 || 0, d: 1, y: 0, vx: 0, vd: 0, fin: p.fin ? 1 : 0, falls: p.falls || 0 };
      if (o.role === "master") return o;
      if (mine && L) Object.assign(o, { x: L.x, d: L.d, y: L.y, vx: L.dead ? 0 : L.vx, vd: L.dead ? 0 : L.vd, air: L.gr < 0.99, dead: L.dead ? L.why : "", fin: L.fin, dash: ts - L.dash < C.DT ? 1 : 0, safe: ts < L.safe ? 1 : 0 });
      else if (p.s) {
        const m = TFM_MV.at(st.mv, p.pid, p.s, now, { ex: 0.25 });
        lagS += m[4];
        lagN++;
        F.y = F.y == null || Math.abs(F.y - p.s[5]) > 3 ? p.s[5] : F.y + (p.s[5] - F.y) * Math.min(1, dt * 14);
        Object.assign(o, { x: m[0], d: m[1], vx: m[2], vd: m[3], y: F.y, air: Math.abs(F.y - Math.max(0, p.s[5] > 0.7 ? 0.75 : 0)) > 0.12 });
      }
      return o;
    });
    if (lagN) st.lag += (lagS / lagN - st.lag) * Math.min(1, dt * 3);
    if (run) GR.pose(v, P, now, "d", -1);
    st.P = P;
    /* الكاميرا */
    const R = P.filter((o) => o.role === "runner"),
      al = R.filter((o) => !o.fin),
      pack = (al.length ? al : R).reduce((s, o) => s + o.d, 0) / Math.max(1, al.length || R.length);
    const cam = st.cam;
    const mast = st.role === "master";
    if (mast) {
      const pan = (st.keys.r ? 1 : 0) - (st.keys.l ? 1 : 0);
      cam.off = pan ? cl(cam.off + pan * dt * 22, -40, 40) : st.pan ? cam.off : cam.off * Math.exp(-dt * 0.5);
    }
    cam.f += (cl(pack + 5 + cam.off, 6, C.L - 3) - cam.f) * Math.min(1, dt * (mast ? 4 : 2.2));
    const T = run ? trigs(st) : [],
      TR = v.seed ? course(v.seed).tr : [];
    /* أصوات الفخاخ القريبة: إنذار ثم شغل */
    if (live)
      TR.forEach((o) => {
        const u = phase(o, T, ts);
        if (u == null) return;
        const near = L ? Math.abs(o.d - L.d) < 13 : Math.abs(o.d - cam.f) < 18,
          k = o.i + "|" + T[o.i];
        if (near && u < 0 && !st.snd[k]) (st.snd[k] = 1), sfx(api, "tick"), L && Math.abs(o.d - L.d) < 7 && sfx(api, "deny");
        if (near && u >= 0 && st.snd[k] !== 2) (st.snd[k] = 2), sfx(api, { pit: "tileFall", rise: "boom", slab: "thud", fire: "burn", ham: "swing", pist: "boost", log: "creak" }[o.k]);
      });
    live && bar(el, P, ts, now);
    if (mast && run && st.g3) {
      /* أزرار الفخاخ فوق أماكنها بالمسار */
      const lay = el.querySelector('[data-fr="lay"]'),
        [n, k] = energy(st, now),
        W = lay.clientWidth;
      const vis = [];
      TR.forEach((o) => {
        const b = lay.children[o.i];
        if (!b) return;
        const q = st.g3.project((o.x0 + o.x1) / 2, o.k === "log" ? o.d1 - 3 : (o.d0 + o.d1) / 2, 2.1),
          on = q[0] > 26 && q[0] < W - 26,
          l = Math.max((v.tr && v.tr[o.i]) || 0, st.used[o.i] || 0),
          cd = l ? cl(1 - (now - l) / C.TCD, 0, 1) : 0;
        if (b._on !== on) (b._on = on), (b.style.display = on ? "" : "none");
        if (!on) return;
        vis.push([q[0], o.i, b, q[1]]);
        const c = Math.round(cd * 40),
          hot = !cd && n > 0 && R.some((p) => !p.fin && p.d > o.d0 - (o.k === "log" ? 1 : 3.4) && p.d < o.d1 + 0.4);
        if (b._c !== c) (b._c = c), b.style.setProperty("--cd", c * 9 + "deg"), b.classList.toggle("wait", c > 0);
        if (b._h !== hot) (b._h = hot), b.classList.toggle("hot", hot);
      });
      vis.sort((a, b) => a[0] - b[0]).forEach((q, j) => {
        const s = j < 9 ? String(j + 1) : "";
        if (q[2].dataset.n !== s) q[2].dataset.n = s;
        /* زرين فوق بعض: الثاني يرتفع */
        const w = q[2].offsetWidth + 6;
        while (vis.slice(0, j).some((p) => Math.abs(p[0] - q[0]) < w && Math.abs(p[3] - q[3]) < w + 16)) q[3] -= 12;
        q[2].style.transform = `translate(${q[0].toFixed(1)}px,${q[3].toFixed(1)}px) translate(-50%,-50%)`;
      });
      st.vis = vis.map((q) => q[1]);
      const eb = set(el, "en", `<b>⚡</b>${Array.from({ length: C.EN }, (_, i) => `<i class="${i < n ? "on" : ""}"><u></u></i>`).join("")}`),
        nx = eb.children[n + 1];
      if (nx) nx.firstChild.style.width = Math.round(k * 100) + "%";
    } else if (L) {
      GR.button(el, L, GR.me(v, api.me, now), now, live && !!nearest(st, GR.C.R + 0.1), live && !L.fin && !L.dead);
      for (const [k, t, max] of [["dash", L.dc, C.DCD], ["push", L.pc, C.PCD]]) {
        const b = el.querySelector(`[data-fr="${k}"]`),
          q = Math.round(cl(((t || 0) - now) / max, 0, 1) * 36);
        if (b._q !== q) (b._q = q), b.style.setProperty("--cd", q * 10 + "deg");
      }
    }
    const me = P.find((o) => o.me);
    st.g3 &&
      st.g3.update({
        dt, ts: run ? Math.max(0, ts) : 0, now, seed: v.seed, P, me, role: st.role, T, focus: cam.f,
      });
  }
  function bar(el, P, ts, now) {
    const st = el._st,
      v = st.v,
      n = performance.now();
    if (n - (st.bT || 0) < 160) return;
    st.bT = n;
    const R = P.filter((o) => o.role === "runner"),
      pc = (d) => cl((d / C.L) * 100, 0, 100).toFixed(1);
    const D = el.querySelector('[data-fr="dots"]');
    if (D.children.length !== R.length) D.innerHTML = R.map(() => "<b></b>").join("");
    R.forEach((p, i) => {
      const e = D.children[i];
      e.style.setProperty("--tc", p.col);
      e.classList.toggle("me", !!p.me);
      e.style.insetInlineStart = pc(p.d) + "%";
    });
    const nf = R.filter((o) => o.fin).length,
      left = Math.max(0, Math.ceil((v.f2 ? Math.min(C.T / 1000 - ts, (C.AFTER - (now - v.f2)) / 1000) : C.T / 1000 - ts)));
    const T = set(el, "tm", `⏱ ${left} · 🏁 ${nf}/${v.need || 2}`);
    T.classList.toggle("hot", left <= 15);
    set(el, "ros", R.map((p) => `<div class="fr-pc${p.me ? " me" : ""}" style="--tc:${p.col}"><i>${p.fin ? "🏁" : "🏃"}</i><span><b>${esc(p.nm)}</b></span></div>`).join(""));
  }
  function bind(el) {
    if (el._arB) return;
    el._arB = 1;
    const st = el._st;
    const KM = { KeyA: "l", ArrowLeft: "l", KeyD: "r", ArrowRight: "r", KeyW: "u", ArrowUp: "u", KeyS: "d", ArrowDown: "d" };
    const kd = (e) => {
      if (!el.isConnected) return document.removeEventListener("keydown", kd), document.removeEventListener("keyup", ku), window.removeEventListener("pointerup", rel);
      if (st.key !== "live" || (e.target && /INPUT|TEXTAREA|SELECT/.test(e.target.tagName))) return;
      if (KM[e.code]) e.preventDefault(), (st.keys[KM[e.code]] = 1);
      else if (e.code === "Space") {
        e.preventDefault();
        if (e.repeat) return;
        doJump(el);
      } else if (/^(Digit|Numpad)[1-9]$/.test(e.code) && st.role === "master") !e.repeat && st.vis && st.vis[+e.code.slice(-1) - 1] != null && spring(el, st.vis[+e.code.slice(-1) - 1]);
      else if (e.code === "ShiftLeft" || e.code === "ShiftRight") e.preventDefault(), !e.repeat && dash(el);
      else if (e.code === "KeyJ" || e.code === "KeyF" || e.code === "KeyE") e.preventDefault(), !e.repeat && doPush(el);
      else if (e.code === "KeyG") e.preventDefault(), doGrab(el, e.repeat ? 1 : 0);
    };
    const ku = (e) => {
      if (KM[e.code]) st.keys[KM[e.code]] = 0;
    };
    const rel = () => {};
    document.addEventListener("keydown", kd);
    document.addEventListener("keyup", ku);
    window.addEventListener("pointerup", rel);
    window.addEventListener("blur", () => (st.keys = {}));
    let jp = null,
      ap = null;
    const mv = (e) => {
      let dx = e.clientX - jp.x,
        dy = e.clientY - jp.y;
      const l = Math.hypot(dx, dy);
      if (l > jp.R) (dx *= jp.R / l), (dy *= jp.R / l);
      jp.j.querySelector("i").style.transform = `translate(${dx}px,${dy}px)`;
      st.joy = l < jp.R * 0.18 ? [0, 0] : [cl((dx / jp.R) * 1.25, -1, 1), cl((-dy / jp.R) * 1.25, -1, 1)];
    };
    el.addEventListener("pointerdown", (e) => {
      const t = e.target;
      if (t.closest('[data-fr="jump"]')) return e.preventDefault(), doJump(el);
      if (st.role === "runner" && (t.closest('[data-fr="grab"]') || (e.pointerType === "mouse" && e.button === 2 && t.closest(".fr-stage")))) return e.preventDefault(), doGrab(el), GR.latch(e, () => { const v = st.v; if (el.isConnected && v && v.ps && GR.me(v, st.api.me, st.api.now()).prey) st.api.send("rel", { r: v.rd }); }, () => doPush(el), () => el.isConnected && doGrab(el, 1));
      if (t.closest('[data-fr="dash"]')) return e.preventDefault(), dash(el);
      if (t.closest('[data-fr="push"]')) return e.preventDefault(), doPush(el);
      if (st.role === "master") {
        const b = t.closest("[data-tp]");
        if (b) return e.preventDefault(), spring(el, +b.dataset.tp);
        if (!t.closest(".fr-stage")) return;
        e.preventDefault();
        /* الأزرار تتحرك مع الكاميرا: الضغط جنب الزر أو على مكان الفخ بالطريق ينحسب له */
        let best = null,
          bd = 1;
        (st.vis || []).forEach((i) => {
          const r = el.querySelector(`[data-tp="${i}"]`).getBoundingClientRect(),
            dx = Math.abs(e.clientX - r.x - r.width / 2) / 52,
            dy = e.clientY - r.y - r.height / 2,
            q = Math.max(dx, dy > 0 ? dy / 150 : -dy / 60);
          if (q < bd) (bd = q), (best = i);
        });
        if (best != null) return spring(el, best);
        ap = { id: e.pointerId, x: e.clientX };
        st.pan = 1;
        return;
      }
      if (st.role === "watch") return;
      if (st.role === "runner" && e.pointerType === "mouse" && e.button === 0 && t.closest(".fr-stage") && !el.querySelector(".is-touch")) return e.preventDefault(), doPush(el);
      if (jp || !t.closest('[data-fr="jz"],[data-fr="joy"]')) return;
      e.preventDefault();
      const j = el.querySelector('[data-fr="joy"]'),
        s = el.querySelector('[data-fr="stage"]').getBoundingClientRect(),
        R = j.offsetWidth / 2,
        x = Math.max(s.left + R + 4, Math.min(s.right - R, e.clientX)),
        y = Math.max(s.top + R, Math.min(s.bottom - R - 4, e.clientY));
      j.style.left = x - s.left - R + "px";
      j.style.top = y - s.top - R + "px";
      j.style.bottom = "auto";
      jp = { id: e.pointerId, j, x, y, R };
      try {
        t.setPointerCapture(e.pointerId);
      } catch (_) {}
      mv(e);
    });
    el.addEventListener("pointermove", (e) => {
      if (jp && e.pointerId === jp.id) return mv(e);
      if (ap && e.pointerId === ap.id && st.cam) {
        st.cam.off = cl(st.cam.off - (e.clientX - ap.x) * 0.045, -40, 40);
        ap.x = e.clientX;
      }
    });
    const up = (e) => {
      if (ap && e.pointerId === ap.id) (ap = null), (st.pan = 0);
      if (!jp || e.pointerId !== jp.id) return;
      jp.j.querySelector("i").style.transform = "";
      jp.j.style.left = jp.j.style.top = jp.j.style.bottom = "";
      jp = null;
      st.joy = [0, 0];
    };
    el.addEventListener("pointerup", up);
    el.addEventListener("pointercancel", up);
    el.addEventListener("contextmenu", (e) => e.target.closest(".fr-stage") && e.preventDefault());
  }
  window.TFM_ARC = SIM;
})();
