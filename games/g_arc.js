/* =====================================================================
   تحدي الرامي (arc) — ثلاثة عدّائين (منظور خلف الشخصية) ضد رامي سهام على منصة جانبية.
   · يفوز العدّاؤون لو وصل اثنين على الأقل قبل نهاية الوقت، وإلا يفوز الرامي. دور الرامي يدور كل جولة.
   · المسار دالة ثابتة من الـseed: كل الأجهزة تبنيه لحالها.
   · كل عدّاء يحاكي حركته بنفسه بدون تأخير، والهوست هو الحكم على السهام والدفع (مع تعويض تأخير الرامي).
   المحاور: d لقدام (متر) · x يمين(+)/يسار(−) العدّاء · y ارتفاع. الرامي على يمين المسار، والسهم يدفع لليسار.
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
    PCD: 950, PR2: 1.6, PKB: 4.2, PTH: 7.6, PSF: 560, SAFE: 1000, /* الدفع: التبريد، المدى، القوة، الحماية */
    T: 105000, AFTER: 15000, INTRO: 6000, RRES: 8000, RESP: 2000,
    AMMO: 6, FCD: 2000, REG: 5000, /* السهام: المخزن، بين الرمية والثانية، رجوع سهم */
    AX: 12.5, AY: 4.6, AG: 7, V0: 24, V1: 40, KB: 6.5, KB1: 11,
    ASP: 7.5, YM: 1.2, PD: -0.95, PU: 0.3, /* الرامي: سرعة مشيه على المنصة، وحدود لفّ النظرة يمين ويسار وتحت وفوق */
  };
  const WIN_PTS = 300;
  function rng(s) {
    return () => ((s = (s + 0x6d2b79f5) | 0), (s = Math.imul(s ^ (s >>> 15), 1 | s)), (s ^= s + Math.imul(s ^ (s >>> 7), 61 | s)), ((s ^ (s >>> 14)) >>> 0) / 4294967296);
  }
  const cl = (v, a, b) => Math.max(a, Math.min(b, v));
  /* ---------------- المسار ---------------- */
  const memo = {};
  function course(seed) {
    if (memo[seed]) return memo[seed];
    const r = rng(seed || 1),
      mix = ["gap", "lhole", "ham", "pist", "beam", "step"];
    for (let i = mix.length - 1; i; i--) {
      const j = Math.floor(r() * (i + 1));
      [mix[i], mix[j]] = [mix[j], mix[i]];
    }
    /* ثلاث مناطق غطاء موزعة، والباقي عقبات. ما تتجمع عقبتين بنفس المكان */
    const slots = [mix[0], "cover", mix[1], mix[2], "cover", mix[3], mix[4], "cover", mix[5], "cover", mix[1], mix[3], "cover", mix[0]];
    const O = { boxes: [], holes: [], ham: [], pist: [], cp: [0] };
    slots.forEach((k, i) => {
      const d = 8 + i * 7.7;
      O.cp.push(d - 2.6);
      if (k === "cover") {
        const two = r() < 0.5;
        O.boxes.push({ k: "crate", x0: 0.75, x1: 2, d0: d - 1.3, d1: d + (two ? 0 : 1.1), h: 1.55 });
        if (two) O.boxes.push({ k: "crate", x0: 0.75, x1: 2, d0: d + 1.6, d1: d + 2.8, h: 1.55 });
      } else if (k === "gap") O.holes.push({ x0: -3, x1: 3, d0: d, d1: d + 1.7 });
      else if (k === "lhole") O.holes.push({ x0: -3, x1: 0, d0: d - 1, d1: d + 3 });
      else if (k === "beam") {
        O.holes.push({ x0: -3, x1: -0.75, d0: d - 1, d1: d + 2.8 });
        O.holes.push({ x0: 0.75, x1: 3, d0: d - 1, d1: d + 2.8 });
      } else if (k === "step") {
        O.boxes.push({ k: "step", x0: -2, x1: 2, d0: d - 1, d1: d + 2.6, h: 0.75 });
      } else if (k === "ham") O.ham.push({ d: d + 0.6, ph: r() * 6.28, w: 1.8 + r() * 0.5 });
      else if (k === "pist") O.pist.push({ d: d + 0.6, ph: r() * 3.4, T: 3.4 });
    });
    return (memo[seed] = O);
  }
  /* أعلى أرض تحت القدم: −99 = فراغ */
  function ground(O, x, d) {
    if (Math.abs(x) > C.HW + 0.12) return -99;
    for (const b of O.boxes) if (x > b.x0 - 0.12 && x < b.x1 + 0.12 && d > b.d0 - 0.12 && d < b.d1 + 0.12 && b.k === "step") return b.h;
    for (const h of O.holes) if (x > h.x0 && x < h.x1 && d > h.d0 && d < h.d1) return -99;
    return 0;
  }
  const hamX = (o, t) => Math.sin(t * o.w + o.ph) * 2.5;
  /* المكبس: تحذير 0.8 ثانية ثم دفعة سريعة */
  function pistU(o, t) {
    const u = (t + o.ph) % o.T;
    return u < 2.6 ? 0 : u < 2.8 ? (u - 2.6) / 0.2 : u < 3.05 ? 1 : 1 - (u - 3.05) / 0.35;
  }
  const pistWarn = (o, t) => {
    const u = (t + o.ph) % o.T;
    return u > 1.8 && u < 2.6;
  };
  const tipX = (o, t) => 3 - pistU(o, t) * 3.6;
  const GR = window.TFM_GRAB;
  const fresh = (x) => ({ d: 1, x, y: 0, vd: 0, vx: 0, vy: 0, kx: 0, kd: 0, gr: 1, air: 0, dash: -9, stun: -9, safe: -9, cp: 0 });
  /* خطوة محاكاة وحدة. mx يمين/يسار، mz لقدام. ts ثواني الجولة */
  function step(P, mx, mz, jump, dt, ts, seed, ev) {
    const O = course(seed);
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
    /* الصناديق والدرجة: جدار لو ما ارتفعت فوقه */
    for (const b of O.boxes) {
      const R = b.k === "crate" ? C.PR : 0.12;
      if (x <= b.x0 - R || x >= b.x1 + R || d <= b.d0 - R || d >= b.d1 + R || P.y >= b.h - 0.12) continue;
      if (P.d <= b.d0 - R + 0.02) (d = b.d0 - R), (P.vd = 0), (P.kd = 0);
      else if (P.d >= b.d1 + R - 0.02) (d = b.d1 + R), (P.vd = 0), (P.kd = 0);
      else (x = P.x <= (b.x0 + b.x1) / 2 ? b.x0 - R : b.x1 + R), (P.vx = 0), (P.kx = 0);
    }
    P.x = cl(x, -4.5, 4.5);
    P.d = d;
    /* الارتفاع */
    const g = ground(O, P.x, P.d);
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
    /* المطرقة والمكبس */
    if (ts > P.safe) {
      for (const o of O.ham) {
        const hx = hamX(o, ts);
        if (Math.abs(P.d - o.d) < 0.65 && Math.abs(P.x - hx) < 0.75 && P.y < 1.25) {
          P.kx = (Math.cos(ts * o.w + o.ph) >= 0 ? 1 : -1) * 9;
          P.safe = ts + 1;
          P.stun = ts + 0.45;
          ev && ev("slam");
        }
      }
      for (const o of O.pist)
        if (pistU(o, ts) > 0.2 && Math.abs(P.d - o.d) < 0.75 && P.x > tipX(o, ts) - 0.35 && P.y < 1.2) {
          P.kx = -9;
          P.safe = ts + 1;
          P.stun = ts + 0.4;
          ev && ev("slam");
        }
    }
    if (P.d > O.cp[P.cp + 1] && P.gr === 1 && g === 0) P.cp++;
    return P.y < -3.5 ? "fell" : "";
  }
  /* ---------------- السهم ---------------- */
  /* ينطلق من الرامي ويمر بنقطة التصويب بالضبط بقوس خفيف */
  function arrow(a) {
    const A = [C.AX, C.AY, a.ad],
      T = [0, a.ty, a.td],
      V = C.V0 + (C.V1 - C.V0) * a.c,
      T0 = Math.max(0.15, Math.hypot(T[0] - A[0], T[1] - A[1], T[2] - A[2]) / V);
    const pos = (u) => {
      const k = u / T0;
      return [A[0] + (T[0] - A[0]) * k, A[1] + (T[1] - A[1]) * k + 0.5 * C.AG * u * (T0 - u), A[2] + (T[2] - A[2]) * k];
    };
    return { pos, T0 };
  }
  /* وين يوقفه المسار (صندوق/أرض/مطرقة ما تنحسب). يرجع زمن التوقف وهل هو قبل الهدف */
  function arrowStop(a, seed) {
    const O = course(seed),
      R = arrow(a),
      end = R.T0 * 1.6;
    for (let u = 0.02; u < end; u += 1 / 240) {
      const [x, y, d] = R.pos(u);
      let hit = y < -4;
      if (!hit && Math.abs(x) <= C.HW) {
        for (const b of O.boxes) if (x > b.x0 && x < b.x1 && d > b.d0 && d < b.d1 && y < b.h && y > -0.5) hit = 1;
        if (!hit && y <= 0 && y > -0.4 && ground(O, x, d) > -90) hit = 1;
      }
      if (hit) return { u, early: u < R.T0 - 0.04 };
    }
    return { u: end, early: false };
  }
  const arrowHits = (p, x, y, d) => Math.hypot(p[0] - x, p[2] - d) < 0.52 && p[1] > y - 0.1 && p[1] < y + 1.45;
  const SIM = { C, course, ground, hamX, pistU, pistWarn, tipX, step, fresh, arrow, arrowStop, arrowHits };

  /* ---------------- الهوست ---------------- */
  const roster = (ctx) => N.SD().flatMap((t) => ctx.team(t).map((p) => ({ pid: p.pid, t, nm: p.name, av: p.av || "" })));
  const rint = (n) => crypto.getRandomValues(new Uint32Array(1))[0] % n;
  const team = () => N.MODE.md !== "ind";
  const num = (v) => typeof v === "number" && v === v && Math.abs(v) < 1e14;
  function newGame(G) {
    Object.assign(G, { applied: [], ph: "ready", gid: N.rid(6), pl: [], S: {}, rd: 0, order: [], who: "", pts: {}, wn: {}, st: {}, ev: [], evi: 0, ars: [], res: null, final: null, A: null });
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
    G.ars = [];
    G.S = {};
    G.f2 = 0;
    G.A = { am: C.AMMO, at: G.t0, cd: 0, ad: 4, td: 10, ty: 0.7, c: 0 };
    runners(G).forEach((p, i) => {
      const x = [-1.2, 0, 1.2][i] || 0;
      G.S[p.pid] = { i, x0: x, s: [[G.t0, x, 1, 0, 0, 0]], fin: 0, falls: 0, safe: 0, pc: 0, sh: 0 };
    });
  }
  function posAt(s, t) {
    let i = s.length - 1;
    while (i > 0 && s[i][0] > t) i--;
    const a = s[i],
      b = s[i + 1];
    if (!b || t <= a[0]) return [a[1], a[2], a[5]];
    const k = (t - a[0]) / (b[0] - a[0]);
    return [a[1] + (b[1] - a[1]) * k, a[2] + (b[2] - a[2]) * k, a[5] + (b[5] - a[5]) * k];
  }
  /* رجوع السهام مع الوقت */
  function refill(G, now) {
    const A = G.A;
    if (A.am >= C.AMMO) A.at = now;
    while (A.am < C.AMMO && now - A.at >= C.REG) (A.am++, (A.at += C.REG));
  }
  /* فحص السهام الطايرة: نقارن بمكان العدّاء مثل ما كان يشوفه الرامي */
  function flights(G, ctx) {
    const now = ctx.now();
    let ch = false;
    G.ars.forEach((a) => {
      if (a.done) return;
      const R = arrow(a);
      while (!a.done && a.u < a.end) {
        const u = Math.min(a.end, a.u + 1 / 90),
          wall = a.t + u * 1000,
          seen = wall - a.lag;
        if (wall > now) break;
        const P = runners(G).filter((p) => !G.S[p.pid].fin && p.t !== a.tm);
        /* ننتظر وصول مكان العدّاء لهالوقت، وبحد أقصى 700ms */
        if (now - wall < 700 && P.some((p) => G.S[p.pid].s[G.S[p.pid].s.length - 1][0] < seen)) break;
        a.u = u;
        const q = R.pos(u);
        for (const p of P) {
          const S = G.S[p.pid],
            [x, d, y] = posAt(S.s, seen);
          if (now < S.safe || !arrowHits(q, x, y, d)) continue;
          a.done = 1;
          a.end = +u.toFixed(3);
          a.hit = p.pid;
          S.safe = now + C.SAFE;
          const k = C.KB + (C.KB1 - C.KB) * a.c,
            V = R.pos(u + 0.02),
            kd = cl(((V[2] - q[2]) / Math.max(0.05, q[0] - V[0])) * k * 0.6, -3.5, 3.5);
          event(G, ctx, { k: "h", a: G.who, b: p.pid, ar: a.i, kx: -+k.toFixed(2), kd: +kd.toFixed(2) });
          stat(G, G.who).hit++;
          if (stat(G, G.who).rh !== G.rd) (stat(G, G.who).rh = G.rd), (stat(G, G.who).rn = 0);
          if (++stat(G, G.who).rn <= 8) score(G, G.who, 1);
          ch = true;
          break;
        }
      }
      if (a.u >= a.end) a.done = 1;
    });
    G.ars = G.ars.filter((a) => now - a.t < 2600);
    return ch;
  }
  function endRound(G, ctx) {
    const L = runners(G),
      nFin = L.filter((p) => G.S[p.pid].fin).length,
      rw = nFin >= 2,
      ar = G.pl.find((p) => p.pid === G.who);
    if (rw) L.forEach((p) => score(G, p.pid, 2));
    else score(G, G.who, 5);
    const win = rw ? L : [ar];
    win.forEach((p) => (G.wn[p.pid] = (G.wn[p.pid] || 0) + 1));
    G.rd++;
    G.res = {
      rw: rw ? 1 : 0,
      nFin,
      who: G.who,
      L: L.map((p) => ({ pid: p.pid, t: p.t, nm: p.nm, f: G.S[p.pid].fin ? +((G.S[p.pid].fin - G.t0) / 1000).toFixed(1) : 0, d: Math.round(Math.min(C.L, G.S[p.pid].s[G.S[p.pid].s.length - 1][2])), falls: G.S[p.pid].falls })).sort((a, b) => (a.f || 1e9) - (b.f || 1e9) || b.d - a.d),
      hits: stat(G, G.who).rh === G.rd - 1 ? stat(G, G.who).rn : 0,
      more: G.rd < G.rn ? 1 : 0,
    };
    G.ph = "rres";
    G.resAt = ctx.now() + C.RRES;
    ctx.log(`🔱 تحدي الرامي · الجولة ${G.rd}: ${rw ? `فاز العدّاؤون (${nFin} وصلوا)` : `فاز الرامي ${ar.nm}`}`, "sys");
  }
  function advance(G, ctx) {
    if (G.ph !== "run") return false;
    const now = ctx.now();
    if (now < G.t0) return false;
    refill(G, now);
    let ch = flights(G, ctx);
    const L = runners(G),
      n = L.filter((p) => G.S[p.pid].fin).length;
    if (n >= 2 && !G.f2) (G.f2 = now), (ch = true);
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
    G.ars = [];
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
    const f = d.f | 0;
    if (f > S.falls && f < 200) {
      S.falls = f;
      key = true;
      event(G, ctx, { k: "o", a: who.pid });
    }
    return advance(G, ctx) || key ? true : 2;
  }
  function shoot(G, who, d, ctx) {
    const now = ctx.now(),
      A = G.A;
    if (G.ph !== "run" || who.pid !== G.who || !d || d.r !== G.rd || now < G.t0) return 0;
    refill(G, now);
    if (A.am <= 0 || now - A.cd < C.FCD - 300) return 0;
    if (![d.t, d.ad, d.td, d.ty, d.c].every(num)) return 0;
    const a = { i: ++G.evi, t: Math.round(cl(d.t, now - 900, now)), ad: +cl(d.ad, 0, C.L).toFixed(2), td: +cl(d.td, -45, C.L + 45).toFixed(2), ty: +cl(d.ty, -8, 9).toFixed(2), c: +cl(d.c, 0, 1).toFixed(2), lag: Math.round(cl(+d.lag || 0, 0, 700)), tm: G.pl.find((p) => p.pid === G.who).t, u: 0, done: 0 };
    if (A.am === C.AMMO) A.at = now;
    A.am--;
    A.cd = now;
    a.end = +arrowStop(a, G.seed).u.toFixed(3);
    G.ars.push(a);
    stat(G, G.who).shot++;
    flights(G, ctx);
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
    event(G, ctx, { k: "g", a: who.pid, b: r === 2 ? T.pid : 0 });
    return true;
  }
  function push(G, who, d, ctx) {
    const now = ctx.now(),
      S = G.S[who.pid];
    if (G.ph !== "run" || !S || !d || d.r !== G.rd || now < G.t0 + 800 || GR.held(S, now) || now < (S.nop || 0)) return 0;
    const pv = GR.prey(G.S, who.pid, now);
    if (!pv && now - S.pc < C.PCD - 250) return 0;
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
    B.Q.safe = now + C.PSF;
    B.Q.nop = now + 380; /* الأفضلية للي ضغط أول */
    GR.free(G.S, B.p.pid, now);
    if (GR.held(B.Q, now)) B.Q.gu = Math.round(now);
    const KB = pv ? C.PTH : C.PKB;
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
      a: { mv: 1, am: 1 },
      get: (G, pid) => {
        if (G.ph !== "run") return 0;
        if (pid === G.who) return { p: pid, r: G.rd, am: [G.A.ad, G.A.td, G.A.ty, G.A.c] };
        const S = G.S && G.S[pid];
        return S ? { p: pid, r: G.rd, s: S.s[S.s.length - 1] } : 0;
      },
      ap(v, q) {
        if (v.ph !== "run" || v.rd !== q.r) return;
        if (q.am) return void (v.aim = q.am);
        const p = v.ps.find((x) => x.pid === q.p);
        if (p && p.s && q.s[0] > p.s[0]) p.s = q.s;
      },
    },
    how: "ثلاثة <b>عدّائين</b> يحاولون يوصلون آخر المسار، ورابعهم <b>رامي رماح</b> على منصة فوق. يفوز العدّاؤون لو <b>وصل اثنين</b> قبل نهاية الوقت. الرمح يدفعك لليسار ناحية الحمم، فعاكسه واقفز. دور الرامي يدور على الكل.",
    defaults: () => ({ rn: 4 }),
    setupHTML(o) {
      const S = (k, L, t, d) => `<div class="nx-opts"><b>${t}</b><div class="seg2">${L.map(([v, x]) => `<button type="button" data-nx="opt" data-k="${k}" data-v="${v}" aria-pressed="${String((o && o[k]) || d) === String(v)}">${x}</button>`).join("")}</div></div>`;
      return S("rn", [[2, "جولتين"], [4, "4 (كل واحد رامي)"], [8, "8 جولات"]], "عدد الجولات", 4);
    },
    check(ctx) {
      return roster(ctx).length === 4 ? "" : "تنلعب بأربعة لاعبين بالضبط: ثلاثة عدّائين ورامي";
    },
    live: (G) => G.pl.reduce((o, p) => ((o[p.t] = [G.pts[p.t] || 0, String(G.pts[p.t] || 0)]), o), {}),
    standing(G) {
      const o = {};
      G.pl.forEach((p) => (o[p.t] = (G.pts[p.t] || 0) * 10));
      return o;
    },
    init(ctx, o) {
      const G = { rn: [2, 4, 8].includes(+(o || {}).rn) ? +o.rn : 4 };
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
        v.ars = G.ars.map((a) => ({ i: a.i, t: a.t, ad: a.ad, td: a.td, ty: a.ty, c: a.c, end: a.end }));
        v.am = G.A.am;
        v.amAt = G.A.at;
        v.cd = G.A.cd;
        v.aim = [G.A.ad, G.A.td, G.A.ty, G.A.c];
      }
      if (G.ph === "rres" || G.ph === "final") v.res = G.res;
      if (G.ph === "final") v.final = G.final;
      if (who.role === "host") {
        v.status = list.map((p) => {
          const S = G.S[p.pid];
          return { pid: p.pid, sd: p.t, r: "", x: G.ph === "ready" ? "جاهز" : p.pid === G.who ? "🔱 الرامي" : !S ? "" : S.fin ? "🏁 وصل" : `${Math.round(S.s[S.s.length - 1][2])} م`, ok: true, now: false };
        });
        v.ctl = G.ph === "ready" ? [{ c: "start", t: "▶ ابدأ تحدي الرامي" }] : G.ph === "rres" ? [{ c: "next", t: "⏩ التالي الحين", ghost: true }] : G.ph === "final" ? [{ c: "redo", t: "🔁 إعادة اللعبة", ghost: true }] : [];
      }
      return v;
    },
    act(G, who, a, d, ctx) {
      if (thaw(G, ctx.now())) return true;
      if (a === "shot") return shoot(G, who, d, ctx);
      if (a === "push") return push(G, who, d, ctx);
      if (a === "grab") return grabIt(G, who, d, ctx);
      if (a === "esc") return GR.esc(G.S, who.pid, ctx.now(), d && d.n);
      if (a === "rel") return GR.free(G.S, who.pid, ctx.now()) ? true : 0;
      if (a === "am") {
        if (G.ph !== "run" || who.pid !== G.who || !d || d.r !== G.rd || !Array.isArray(d.am) || !d.am.every(num)) return 0;
        Object.assign(G.A, { ad: d.am[0], td: d.am[1], ty: d.am[2], c: d.am[3] });
        return advance(G, ctx) ? true : 2;
      }
      if (a !== "mv" || G.ph !== "run") return 0;
      return move(G, who, d, ctx);
    },
    ctl(G, c, d, ctx) {
      if (c === "start" && G.ph === "ready") {
        const R = roster(ctx);
        if (R.length !== 4) return "تنلعب بأربعة لاعبين بالضبط";
        G.pl = R;
        /* ترتيب الرماة عشوائي، وبالفرق يتبادل الفريقين */
        const sh = R.map((p) => [rint(1e6), p])
          .sort((a, b) => a[0] - b[0])
          .map((q) => q[1]);
        const A = sh.filter((p) => p.t === sh[0].t),
          B = sh.filter((p) => p.t !== sh[0].t);
        G.order = (team() && A.length === 2 && B.length === 2 ? [A[0], B[0], A[1], B[1]] : sh).map((p) => p.pid);
        startRound(G, ctx);
        ctx.log("🔱 تحدي الرامي: بدأ", "sys");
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
        if (G.ars.some((a) => !a.done) && ctx.later) ctx.later(60);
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
          ctx.log("🔱 تحدي الرامي: انتهت اللعبة", "sys");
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
  const avI = (k) => (/^[a-z]+$/.test(k || "") ? `img/ui/av_${k}.webp` : "img/ui/av_potato.webp");
  const RC = ["#31c54a", "#2f86ff", "#f04444"]; /* ألوان العدّائين الثلاثة ثابتة طول الجولة */
  const nmOf = (v, pid) => esc((v.ps.find((p) => p.pid === pid) || {}).nm || "");
  const roleOf = (v, me) => (!v.ps.some((p) => p.pid === me) ? "watch" : me === v.who ? "archer" : "runner");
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
<div class="ar-ammo" data-fr="ammo"></div>
<div class="ar-cam" data-fr="cam"><button type="button" data-cam="z" aria-label="تقريب">🔍</button></div>
<div class="ar-x" data-fr="x"><i></i><i></i><i></i><i></i><b></b></div><div class="ar-lock" data-fr="lock" hidden>اضغط عشان تتحكم بالتصويب بالماوس</div>
<button type="button" class="ar-fire" data-fr="fire"><b>🔱 ارمِ</b><small>اضغط مطوّل للقوة</small></button>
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
    st.ar = [];
    st.seen = {};
    st.mv = {};
    st.sm = {};
    st.keys = {};
    st.joy = [0, 0];
    st.lag = 150;
    st.aim = { td: 10, ty: 0.7 };
    st.cam = { zoom: 0, f: 10 };
    /* الرامي: مكانه على المنصة ونظرته، كلها من تحكمه */
    st.w = { d: v.aim && now0(api) > v.t0 ? cl(v.aim[0], 0, C.L) : 4, v: 0, yaw: 0.35, pit: -0.3 };
    st.ch = 0;
    st.cd = 0;
    st.loc = null;
    if (st.role === "runner" && me && me.s) {
      /* دخل من جديد وسط الجولة: يكمل من آخر مكان */
      st.loc = Object.assign(fresh(me.x0), { d: me.s[2], x: me.s[1], t: 0, falls: me.falls || 0, fin: me.fin ? 1 : 0, sent: 0, q: [], fx: {} });
      const O = course(v.seed);
      while (O.cp[st.loc.cp + 1] < st.loc.d) st.loc.cp++;
    }
    const q = el.querySelector(".frx");
    q.dataset.role = st.role;
    if (st.role === "archer" && matchMedia("(pointer:coarse) and (orientation:portrait)").matches) setTimeout(() => el.isConnected && pop(el, "📱 لف الجوال بالعرض أحسن", "near"), 6500);
    el.querySelector('[data-fr="help"]').innerHTML =
      st.role === "archer" ? "المشي على المنصة <kbd>A</kbd><kbd>D</kbd> · التصويب بالماوس · كليك مطوّل للقوة وأفلت للرمي · كليك يمين تقريب" : st.role === "runner" ? "الحركة <kbd>WASD</kbd> · القفز <kbd>مسافة</kbd> · الاندفاع <kbd>Shift</kbd> · البوكس <kbd>J</kbd> أو كليك · المسك <kbd>G</kbd> أو كليك يمين" : "أنت تتفرج على الساحة";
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
      m = `<strong>${R.rw ? "🏁 فاز العدّاؤون!" : "🔱 فاز الرامي!"}</strong><ol>${R.L.map((r, i) => `<li style="--tc:${TC[r.t]}"><i>${i + 1}</i><b>${esc(r.nm)}</b><span>${r.f ? `🏁 ${r.f} ث` : `وصل ${r.d} م`}</span><em>${r.falls ? `🔥${r.falls}` : ""}</em></li>`).join("")}</ol><small>🔱 الرامي ${nmOf(v, R.who)}: ${R.hits} إصابة · ${R.more ? "الجولة الجاية برامي جديد…" : "النتيجة النهائية بعد شوي…"}</small>`;
      if (st.rs !== v.gid + v.rd) {
        st.rs = v.gid + v.rd;
        sfx(api, (R.rw ? api.me !== R.who : api.me === R.who) ? "win" : "reveal");
      }
    }
    set(el, "msg", m).hidden = !m;
    el.querySelector(".frx").classList.toggle("playing", v.ph === "run" && st.role === "runner" && !(st.loc && st.loc.fin));
    el.querySelector(".frx").classList.toggle("aiming", v.ph === "run" && st.role === "archer");
  }
  function finalHTML(v) {
    const F = v.final || [],
      nm = (t) => esc(N.teamName(t)),
      av = (t) => avI((v.ps.find((p) => p.t === t) || {}).av);
    return `<div class="frx fr-final"><h2>تحدي <b>الرامي</b></h2><h3>👑 ${F[0] ? nm(F[0].t) : ""}</h3><table><thead><tr><th>#</th><th>${v.team ? "الفريق" : "اللاعب"}</th><th>النقاط</th><th>مرات الوصول</th><th>إصابات/رماح</th><th>لكمات</th></tr></thead><tbody>${F.map((r, i) => `<tr class="${i ? "" : "win"}" style="--tc:${TC[r.t]}"><td>${i + 1}</td><td><img src="${av(r.t)}" alt=""> ${nm(r.t)}</td><td>${r.p}</td><td>${r.f}</td><td>${r.h}/${r.s}</td><td>${r.k}</td></tr>`).join("")}</tbody></table></div>`;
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
      const fx = (id) => (st.sm[id] = st.sm[id] || {});
      if (e.k === "g") {
        if (e.a !== me) fx(e.a).gn = now;
        if (!e.b) return;
        if (e.a === me && L) (L.gw = GR.C.CD), (L.gc = e.t + L.gw);
        TFM_SHOVE.show(el, api, v, e.a, e.b, "g");
        if (e.b === me) pop(el, "اضغط بسرعة عشان تفلت!", "bad"), buzz(60);
        return;
      }
      if (e.k === "h" || e.k === "p") {
        if (e.k === "p" && e.a !== me) fx(e.a).pn = now - 100;
        if (e.k === "h") {
          const a = st.ar.find((q) => q.i === e.ar || q.srv === e.ar);
          if (a) a.hit = 1;
        }
        if (!e.b) return;
        fx(e.b).ht = now;
        fx(e.b).hm = e.k === "h" || e.th;
        fx(e.b).hs = (e.kx || 0) >= 0 ? 1 : -1;
        e.k === "h" ? sfx(api, "punchBig") : TFM_SHOVE.show(el, api, v, e.a, e.b, e.th ? "t" : "h");
        if (e.b === me && L) {
          const ts = (now - v.t0) / 1000;
          L.kx += e.kx;
          L.kd += e.kd;
          L.stun = ts + 0.25;
          L.safe = ts + (e.k === "h" ? 1 : 0.5);
          if (e.k === "h") (L.vy = Math.max(L.vy, 2.6)), (L.gr = Math.max(0.001, Math.min(L.gr, 0.99)));
          if (e.k === "h") pop(el, "🔱 انصبت! عاكس واقفز", "bad");
          buzz(e.k === "h" ? 130 : 60);
        } else if (e.a === me && e.k === "h") pop(el, `🎯 أصبت ${nmOf(v, e.b)}!`, "near");
      } else if (e.k === "f") {
        if (e.a !== me) pop(el, `🏁 ${nmOf(v, e.a)} وصل`, "near"), sfx(api, "success");
      } else if (e.k === "o" && e.a !== me) pop(el, `🔥 ${nmOf(v, e.a)} طاح بالحمم`, "near"), sfx(api, "burn");
    });
    /* سهام الباقين */
    (v.ars || []).forEach((a) => {
      let q = st.ar.find((o) => o.srv === a.i || (o.mine && Math.abs(o.t - a.t) < 2));
      if (q) return (q.srv = a.i), void (q.end = a.end);
      if (now - a.t > 1500 || st.seen[a.i]) return;
      st.seen[a.i] = 1;
      st.ar.push(Object.assign({ srv: a.i }, a));
      sfx(api, "whoosh");
    });
  }
  /* عدد السهام على جهاز الرامي (نفس حساب الهوست) */
  function ammo(st, now) {
    const v = st.v;
    let n = v.am,
      at = v.amAt;
    if (st.used && st.used.cd > v.cd + 5) (n = Math.min(n, st.used.n)), (at = st.used.at);
    while (n < C.AMMO && now - at >= C.REG) n++, (at += C.REG);
    return [n, at];
  }
  function fire(el) {
    const st = el._st,
      v = st.v,
      api = st.api,
      now = api.now(),
      c = Math.min(1, (performance.now() - st.ch) / 700);
    st.ch = 0;
    if (st.role !== "archer" || v.ph !== "run" || now < v.t0) return;
    const [n, at] = ammo(st, now);
    if (n <= 0) return pop(el, "خلصت الرماح، انتظر شوي", "bad");
    if (now - st.cd < C.FCD) return;
    st.cd = now;
    const a = { t: Math.round(now), ad: +st.w.d.toFixed(2), td: +st.aim.td.toFixed(2), ty: +st.aim.ty.toFixed(2), c: +c.toFixed(2) };
    st.used = { cd: now, n: n - 1, at: n === C.AMMO ? now : at };
    st.ar.push(Object.assign({ mine: 1, end: arrowStop(a, v.seed).u }, a));
    sfx(api, "swing");
    sfx(api, "whoosh");
    api.send("shot", Object.assign({ r: v.rd, lag: Math.round(st.lag) }, a));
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
      L.y -= dt * 4;
      if (now - L.dead > C.RESP) {
        const O = course(v.seed),
          d = L.cp ? O.cp[L.cp] : 1;
        Object.assign(L, fresh(0), { d, cp: L.cp, safe: ts + 1.5, t: ts, dead: 0, falls: L.falls, q: L.q, sent: 0, fx: L.fx, fin: 0, dc: L.dc, pc: L.pc, now: 1 });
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
      const ev = (k) => {
        if (k === "jump") sfx(api, "jumpUp");
        else if (k === "land") sfx(api, "land"), st.g3 && st.g3.burst("land", L.x, L.d, L.y);
        else sfx(api, "thud"), buzz(90), pop(el, "💥 العقبة ضربتك!", "bad");
      };
      while (L.t < ts && !L.dead) {
        const h = Math.min(1 / 90, ts - L.t);
        L.t += h;
        const jump = L.want && now - L.want < 160;
        const vy = L.vy;
        const why = step(L, mx, mz, jump, h, L.t, v.seed, ev);
        if (L.vy > vy + 3) L.want = 0;
        if (why === "fell") {
          L.dead = now;
          L.falls++;
          L.now = 1;
          sfx(api, "fallOut");
          pop(el, "🔥 طحت! بترجع بعد لحظة", "bad");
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
      const M = { r: v.rd, s: L.q, f: L.falls };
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
    if (run && ts < 0.9) ct = ts < -3 ? (st.role === "archer" ? "أنت الرامي 🔱" : st.role === "runner" ? "أنت عدّاء 🏃" : `الرامي: ${(v.ps.find((p) => p.pid === v.who) || {}).nm || ""}`) : ts < 0 ? String(Math.ceil(-ts)) : "انطلق!";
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
        o = { id: p.pid, me: mine ? 1 : 0, role: p.pid === v.who ? "archer" : "runner", col: RC[p.i || 0], nm: p.nm, pn: (now - (F.pn || 0)) / 1000, gn: (now - (F.gn || 0)) / 1000, ht: (now - (F.ht || 0)) / 1000, hs: F.hs || 1, hm: F.hm, x: p.x0 || 0, d: 1, y: 0, vx: 0, vd: 0, fin: p.fin ? 1 : 0, falls: p.falls || 0 };
      if (o.role === "archer") return o;
      if (mine && L) Object.assign(o, { x: L.x, d: L.d, y: L.y, vx: L.dead ? 0 : L.vx, vd: L.dead ? 0 : L.vd, air: L.gr < 0.99, fin: L.fin, dash: ts - L.dash < C.DT ? 1 : 0, safe: ts < L.safe ? 1 : 0 });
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
    if (st.role === "archer" && run) {
      /* مشيه على طول المنصة: على حسب جهة نظره، ومن تحكمه بس */
      const W = st.w,
        [ix, iy] = input(st),
        go = ts >= 0 || ts > -3 ? cl(ix * Math.cos(W.yaw) + iy * Math.sin(W.yaw), -1, 1) * C.ASP * (st.ch ? 0.55 : 1) : 0;
      W.v += (go - W.v) * (1 - Math.exp(-dt * 12));
      W.d = cl(W.d + W.v * dt, 0, C.L);
      if (W.d <= 0 || W.d >= C.L) W.v = 0;
    }
    cam.f += (cl(pack + 3, 6, C.L - 3) - cam.f) * Math.min(1, dt * 2.2);
    /* التصويب */
    let aim = null;
    if (st.role === "archer" && live) {
      /* نقطة التصويب = وسط الشاشة بالضبط */
      const cv = el.querySelector(".fr-cv"),
        q = st.g3 && cv.clientWidth && st.g3.pick(cv.clientWidth / 2, cv.clientHeight / 2);
      if (q) (st.aim.td = cl(q[0], st.w.d - 44, st.w.d + 44)), (st.aim.ty = cl(q[1], -7.5, 8.5));
      const c = st.ch ? Math.min(1, (performance.now() - st.ch) / 700) : 0,
        a = { ad: st.w.d, td: st.aim.td, ty: st.aim.ty, c },
        s = arrowStop(a, v.seed);
      aim = { a, end: s.u, blocked: s.early, c, on: !!st.ch };
      if (now - (st.amS || 0) > (api.ms ? Math.max(120, api.ms()) : 150)) {
        st.amS = now;
        api.fast && api.fast("am", { r: v.rd, am: [+st.w.d.toFixed(2), +st.aim.td.toFixed(2), +st.aim.ty.toFixed(2), +c.toFixed(1)] });
      }
    } else if (run && v.aim) {
      st.va = st.va || v.aim.slice();
      v.aim.forEach((x, i) => (st.va[i] += (x - st.va[i]) * Math.min(1, dt * 9)));
    }
    const va = st.role === "archer" ? [st.w.d, st.aim.td, st.aim.ty, aim ? aim.c : 0] : st.va || [4, 10, 0.7, 0];
    const xh = el.querySelector('[data-fr="x"]');
    if (xh && st.role === "archer") {
      const c = aim ? aim.c : 0;
      xh.style.setProperty("--g", Math.round(15 - c * 10) + "px");
      xh.classList.toggle("block", !!(aim && aim.blocked));
      xh.classList.toggle("full", c >= 1);
      const lk = el.querySelector('[data-fr="lock"]');
      lk.hidden = !live || !!st.noLock || !!document.pointerLockElement || matchMedia("(pointer:coarse)").matches;
    }
    if (document.pointerLockElement && el.contains(document.pointerLockElement) && (st.role !== "archer" || !run)) document.exitPointerLock();
    st.ar = st.ar.filter((a) => now - a.t < 2200);
    live && bar(el, P, ts, now);
    if (st.role === "archer" && run) {
      const [n] = ammo(st, now),
        cool = Math.max(0, 1 - (now - st.cd) / C.FCD);
      set(el, "ammo", Array.from({ length: C.AMMO }, (_, i) => `<i class="${i < n ? "on" : ""}">🔱</i>`).join(""));
      const b = el.querySelector('[data-fr="fire"]'),
        c = st.ch ? Math.min(1, (performance.now() - st.ch) / 700) : 0;
      b.style.setProperty("--ch", Math.round(c * 360) + "deg");
      b.style.setProperty("--cd", Math.round(cool * 360) + "deg");
      b.classList.toggle("block", !!(aim && aim.blocked));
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
        dt, ts: run ? Math.max(0, ts) : 0, now, seed: v.seed, P, me, role: st.role, ars: st.ar, aim, va, ad: va[0], focus: cam.f, zoom: cam.zoom, w: st.role === "archer" ? st.w : null, thr: Math.min(9, ...st.ar.map((a) => (now - a.t) / 1000).filter((x) => x >= 0)),
        whoName: (v.ps.find((p) => p.pid === v.who) || {}).nm || "",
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
    const T = set(el, "tm", `⏱ ${left} · 🏁 ${nf}/2`);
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
        if (st.role === "archer") st.ch = performance.now();
        else doJump(el);
      } else if (e.code === "KeyQ" && st.role === "archer") !e.repeat && (st.cam.zoom ^= 1);
      else if (e.code === "ShiftLeft" || e.code === "ShiftRight") e.preventDefault(), !e.repeat && dash(el);
      else if (e.code === "KeyJ" || e.code === "KeyF" || e.code === "KeyE") e.preventDefault(), !e.repeat && doPush(el);
      else if (e.code === "KeyG") e.preventDefault(), doGrab(el, e.repeat ? 1 : 0);
    };
    const ku = (e) => {
      if (KM[e.code]) st.keys[KM[e.code]] = 0;
      else if (e.code === "Space" && st.ch && st.role === "archer") fire(el);
    };
    let ch = null;
    const rel = (e) => {
      if (ch != null && e.pointerId === ch) {
        ch = null;
        if (st.ch) fire(el);
      }
    };
    document.addEventListener("keydown", kd);
    document.addEventListener("keyup", ku);
    window.addEventListener("pointerup", rel);
    window.addEventListener("blur", () => ((st.keys = {}), (st.ch = 0)));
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
    /* نظرة الرامي: يمين/يسار/فوق/تحت بحريته، وأبطأ وقت التقريب عشان الدقة */
    const look = (dx, dy, k) => {
      const W = st.w;
      if (!W || st.role !== "archer" || Math.abs(dx) > 400 || Math.abs(dy) > 400) return;
      k *= st.cam.zoom ? 0.45 : 1;
      W.yaw = cl(W.yaw + dx * k, -C.YM, C.YM);
      W.pit = cl(W.pit - dy * k, C.PD, C.PU);
    };
    const mine = () => st.key === "live" && st.role === "archer" && st.v && st.v.ph === "run";
    const lockd = () => document.pointerLockElement && el.contains(document.pointerLockElement);
    const mm = (e) => {
      if (!el.isConnected) return document.removeEventListener("mousemove", mm), window.removeEventListener("mouseup", mu);
      if (mine() && (lockd() || (st.noLock && e.target.closest && e.target.closest(".fr-stage")))) look(e.movementX, e.movementY, 0.0024);
    };
    const mu = (e) => {
      if (st.role !== "archer") return;
      if (e.button === 0 && st.ch) fire(el);
      if (e.button === 2) st.cam.zoom = 0;
    };
    document.addEventListener("mousemove", mm);
    window.addEventListener("mouseup", mu);
    el.addEventListener("mousedown", (e) => {
      if (!mine() || el.querySelector(".is-touch") || !e.target.closest(".fr-stage") || e.target.closest("[data-cam]")) return;
      e.preventDefault();
      const cv = el.querySelector(".fr-cv");
      if (!lockd() && !st.noLock) {
        try {
          const p = cv.requestPointerLock ? cv.requestPointerLock() : ((st.noLock = 1), null);
          p && p.catch && p.catch(() => (st.noLock = 1));
        } catch (_) {
          st.noLock = 1;
        }
        return;
      }
      if (e.button === 2) st.cam.zoom = 1;
      else if (e.button === 0) st.ch = performance.now();
    });
    el.addEventListener("pointerdown", (e) => {
      const t = e.target;
      if (t.closest('[data-fr="jump"]')) return e.preventDefault(), doJump(el);
      if (st.role === "runner" && (t.closest('[data-fr="grab"]') || (e.pointerType === "mouse" && e.button === 2 && t.closest(".fr-stage")))) return e.preventDefault(), doGrab(el), GR.latch(e, () => { const v = st.v; if (el.isConnected && v && v.ps && GR.me(v, st.api.me, st.api.now()).prey) st.api.send("rel", { r: v.rd }); }, () => doPush(el), () => el.isConnected && doGrab(el, 1));
      if (t.closest('[data-fr="dash"]')) return e.preventDefault(), dash(el);
      if (t.closest('[data-fr="push"]')) return e.preventDefault(), doPush(el);
      const cb = t.closest("[data-cam]");
      if (cb) {
        e.preventDefault();
        if (cb.dataset.cam === "z") st.cam.zoom ^= 1;
        return;
      }
      if (st.role === "archer") {
        if (e.pointerType === "mouse") return; /* الماوس من mousedown تحت */
        /* اللمس: عصا المشي يسار، زر الرمي (والسحب عليه يحرك التصويب)، وباقي الشاشة تصويب */
        if (t.closest('[data-fr="fire"]')) (st.ch = performance.now()), (ch = e.pointerId);
        else if (!t.closest(".fr-stage")) return;
        if (ch === e.pointerId || !t.closest('[data-fr="jz"],[data-fr="joy"]')) {
          e.preventDefault();
          if (!ap || ch === e.pointerId) ap = { id: e.pointerId, x: e.clientX, y: e.clientY };
          return;
        }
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
      if (st.role !== "archer") return;
      if (ap && e.pointerId === ap.id) {
        look(e.clientX - ap.x, e.clientY - ap.y, 0.0052);
        ap.x = e.clientX;
        ap.y = e.clientY;
      }
    });
    const up = (e) => {
      if (ap && e.pointerId === ap.id) ap = null;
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
