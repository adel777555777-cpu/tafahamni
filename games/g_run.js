/* =====================================================================
   سباق النجاة (run) — الكل يركض تلقائيًا باتجاه الكاميرا، وصخرة وحشية تتدحرج وراهم.
   حفر حمم (اقفز)، أسطوانات شوك (اقفز)، صناديق (تفادَ)، ومنصات تسريع. اللي يطيح أو تلحقه الصخرة يطلع.
   · المسار والصخرة دوال ثابتة من (الـseed + وقت الجولة): كل الأجهزة تحسبها لحالها بدون إرسال.
   · كل لاعب يحاكي حركته بنفس الدالة step وبدون تأخير، والهوست هو الحكم: السرعة، الحفر، الصخرة، النهاية، والضرب.
   المسافة d لقدام (متر)، و x يمين/يسار الشاشة.
   ===================================================================== */
(function () {
  "use strict";
  const N = window.NET;
  if (!N) return;
  const { esc, TC } = N;
  /* كل الأرقام قابلة للضبط */
  const GR = window.TFM_GRAB;
  const C = {
    L: 190, HW: 4, LN: 2, T: 2, /* طول السباق، نصف العرض، عرض الحارة، طول البلاطة */
    PR: 0.3, SPD: 5.2, SX: 4.4, AX: 34, ACC: 13, DEC: 34, AIR: 0.7, AV: 0.93, LV: 0.12, /* القفز واللف ياكلون شوي من السرعة: الطريق الأذكى أسرع */
    JV: 5.87, G: 15.65, JT: (2 * 5.87) / 15.65, CDJ: 0.05, BUF: 170, COY: 0.09, HCOY: 170,
    CMP: 1.12, BST: 1.62, BT: 0.95, STM: 0.42, STT: 0.7, /* التسريع ومدته، والتعثر */
    RH: 0.6, RR: 0.42, BH: 1.15, BD: 0.62, /* الأسطوانة: ارتفاع اللمس ونصف العمق، الصندوق: الارتفاع ونصف العمق */
    K0: -7, KD: 1.2, KV: 5.1, KA: 0.03, KR: 0.4, /* الصخرة: البداية، التأخير، السرعة، التسارع، مقدمتها */
    HR: 1.5, HCD: 950, WU: 0.2, SLW: 0.42, SLT: 0.4, HWT: 90, HLK: 400, SAFE: 1300, KOT: 2500, /* الضربة */
    CD: 3600, RRES: 7000, LATE: 900,
  };
  function rng(s) {
    return () => ((s = (s + 0x6d2b79f5) | 0), (s = Math.imul(s ^ (s >>> 15), 1 | s)), (s ^= s + Math.imul(s ^ (s >>> 7), 61 | s)), ((s ^ (s >>> 14)) >>> 0) / 4294967296);
  }
  const lx = (l) => (l - 1.5) * C.LN;
  /* المسار: صفوف، وكل صف ينعبر دايمًا (الصناديق بحارتين بالكثير، والباقي كله ينقفز) */
  const memo = {};
  function course(seed) {
    if (memo[seed]) return memo[seed];
    const r = rng(seed),
      O = [];
    const put = (k, d, l, o) => O.push(Object.assign({ i: O.length, k, d, x: lx(l), l, w: 1 }, o));
    const mix = () => {
      const a = [0, 1, 2, 3];
      for (let i = 3; i; i--) {
        const j = Math.floor(r() * (i + 1));
        [a[i], a[j]] = [a[j], a[i]];
      }
      return a;
    };
    let d = 14,
      pv = "",
      since = 2;
    while (d <= C.L - 12) {
      const p = d / C.L;
      let k;
      if (since >= 4 || (since >= 3 && r() < 0.4)) (k = "pad"), (since = 0);
      else {
        const W = [["pit", 3], ["box", 2.4], ["rol", 2.4], ["wall", p > 0.25 ? 1.6 : 0], ["bar", p > 0.18 ? 1.6 : 0.5], ["sld", p > 0.2 ? 2 : 0], ["mix", p > 0.35 ? 2.6 : 0]].filter((w) => w[0] !== pv);
        let q = r() * W.reduce((a, w) => a + w[1], 0);
        k = W.find((w) => (q -= w[1]) <= 0)[0];
        since++;
      }
      const m = mix();
      if (k === "pit") m.slice(0, r() < 0.45 + p * 0.4 ? 3 : 2).forEach((l) => put("pit", d, l));
      else if (k === "wall") m.forEach((l) => put("pit", d, l));
      else if (k === "box") m.slice(0, 2).forEach((l) => put("box", d, l));
      else if (k === "rol") m.slice(0, 2).forEach((l) => put("rol", d, l));
      else if (k === "bar") [0.5, 2.5].forEach((l) => put("rol", d, l, { w: 2 }));
      else if (k === "sld") put("rol", d, 1.5, { w: 2, a: 2, f: 1.5 + r() * 0.8, h: r() * 6.28 });
      else if (k === "mix") {
        put("box", d, m[0]);
        put("pit", d, m[1]);
        put(r() < 0.5 ? "pit" : "rol", d, m[2]);
      } else {
        /* منصات التسريع متناظرة، والحارتين الباقيتين فيها حفر أحيانًا */
        const a = r() < 0.5 ? [0, 3] : [1, 2];
        a.forEach((l) => put("pad", d, l));
        if (p > 0.3 && r() < 0.6) [0, 1, 2, 3].filter((l) => !a.includes(l)).forEach((l) => put("pit", d, l));
      }
      const hard = k === "box" || k === "mix";
      pv = k;
      d += p > 0.55 && !hard && r() < 0.55 ? 6 : 8;
    }
    return (memo[seed] = O);
  }
  /* مكان مقدمة الصخرة بوقت t (ثواني): على الوقت بس، وما تعرف أحد */
  const rock = (t) => {
    const u = Math.max(0, t - C.KD);
    return C.K0 + C.KV * u + (C.KA * u * u) / 2;
  };
  const endT = (() => {
    let t = 0;
    while (rock(t) < C.L + 1) t += 0.05;
    return t;
  })();
  const jumpY = (tj, t) => {
    const u = t - tj;
    return u > 0 && u < C.JT ? C.JV * u - (C.G * u * u) / 2 : 0;
  };
  const rx = (o, t) => (o.a ? o.x + Math.sin(t * o.f + o.h) * o.a : o.x);
  /* خطوة محاكاة وحدة. P: {d,x,v,vx,j(وقت القفزة),un,st,sl,bt,h}. الأحداث بـ ev */
  function step(P, mx, dt, ts, seed, ev) {
    const y = jumpY(P.j, ts),
      air = y > 0;
    /* بعد التعثر أو الضربة: تعويض بسيط لمدة ثانية */
    const bad = Math.max(P.st, P.sl),
      tg = C.SPD * (P.hs || 1) * (ts < P.st ? C.STM : ts < P.sl ? C.SLW : bad && ts < bad + 1.1 ? C.CMP : 1) * (ts < P.bt ? C.BST : 1) * (air ? C.AV : 1);
    P.v += Math.max(-C.DEC * dt, Math.min(C.ACC * dt * (ts < P.bt ? 2.5 : 1), tg - P.v));
    const gx = mx * C.SX - P.vx;
    P.vx += Math.max(-1, Math.min(1, gx / (C.AX * dt * (air ? C.AIR : 1)))) * C.AX * dt * (air ? C.AIR : 1);
    let d = P.d + P.v * dt * (1 - (C.LV * Math.abs(P.vx)) / C.SX),
      x = P.x + P.vx * dt,
      pit = 0;
    const lim = C.HW - C.PR;
    if (x > lim) (x = lim), (P.vx = 0);
    if (x < -lim) (x = -lim), (P.vx = 0);
    for (const o of course(seed)) {
      const dd = d - o.d;
      if (dd < -2.2 || dd > 2.2) continue;
      const hw = o.w * (C.LN / 2);
      if (o.k === "box") {
        const nx = x - o.x,
          w = hw - 0.08 + C.PR,
          z = C.BD + C.PR;
        if (Math.abs(nx) >= w || Math.abs(dd) >= z || y > C.BH) continue;
        if (P.d <= o.d - z + 0.05) {
          /* صدمة أمامية: يوقف وينزلق لأقرب طرف */
          d = o.d - z;
          if (P.v > 1.2) ev && ev("bump", o);
          P.v = Math.min(P.v, 0.3);
          const s = nx === 0 ? (o.x > 0 ? -1 : 1) : Math.sign(nx),
            q = Math.abs(o.x + s * w) > lim ? -s : s;
          x += q * 2.1 * dt;
        } else {
          x = o.x + Math.sign(nx || 1) * w;
          P.vx = 0;
        }
      } else if (o.k === "rol") {
        if (Math.abs(x - rx(o, ts)) < hw - 0.12 + C.PR * 0.6 && Math.abs(dd) < C.RR + C.PR * 0.5 && y < C.RH && !P.h[o.i]) {
          P.h[o.i] = 1;
          P.st = ts + C.STT;
          P.v *= 0.5;
          ev && ev("trip", o);
        }
      } else if (o.k === "pad") {
        if (!air && Math.abs(x - o.x) < hw && Math.abs(dd) < 0.95 && !P.h[o.i]) {
          P.h[o.i] = 1;
          P.bt = ts + C.BT;
          P.st = P.sl = 0;
          ev && ev("boost", o);
        }
      } else if (!air && Math.abs(x - o.x) < hw + 0.02 && Math.abs(dd) < C.T / 2 - 0.14) pit = 1;
    }
    P.d = d;
    P.x = x;
    P.un = pit ? P.un + dt : 0;
    if (P.un > C.COY) return "pit";
    if (rock(ts) + C.KR >= P.d) return "rock";
    return "";
  }
  const fresh = (x) => ({ d: 0, x, v: 0, vx: 0, j: -9, un: 0, st: 0, sl: 0, bt: 0, h: {} });
  const WIN_PTS = 100;
  const SIM = { C, course, rock, jumpY, rx, lx, step, fresh, endT };

  /* ---------------- الهوست ---------------- */
  const roster = (ctx) => N.SD().flatMap((t) => ctx.team(t).map((p) => ({ pid: p.pid, t, nm: p.name, av: p.av || "" })));
  const rint = (n) => crypto.getRandomValues(new Uint32Array(1))[0] % n;
  const team = () => N.MODE.md !== "ind";
  const num = (v) => (v = +v) === v && Math.abs(v) < 1e14;
  function newGame(G) {
    Object.assign(G, { applied: [], ph: "ready", gid: N.rid(6), pl: [], S: {}, rd: 0, pts: {}, wn: {}, bt: {}, ko: {}, fn: {}, ev: [], evi: 0, res: null, final: null });
  }
  function startRound(G, ctx) {
    G.seed = rint(1e9);
    G.t0 = ctx.now() + C.CD;
    G.ph = "run";
    G.res = null;
    G.ev = [];
    G.S = {};
    const n = G.pl.length;
    if (!G.rd) G.off = rint(n);
    /* أماكن البداية تدور كل جولة */
    G.pl.forEach((p, i) => {
      const k = (i + G.rd + G.off) % n,
        x = +(n < 2 ? 0 : -3 + (6 * k) / (n - 1)).toFixed(2);
      G.S[p.pid] = { x0: x, s: [[G.t0, 0, x, 0, 0]], j: [], e: G.t0, dead: 0, fin: 0, d: 0, x, u: 0, fb: 0, bt: 0, hc: 0, hb: null };
    });
  }
  const event = (G, ctx, o) => {
    G.ev.push(Object.assign({ i: ++G.evi, t: Math.round(ctx.now()) }, o));
    if (G.ev.length > 6) G.ev.shift();
  };
  function posAt(s, t) {
    let i = s.length - 1;
    while (i > 0 && s[i][0] > t) i--;
    const a = s[i],
      b = s[i + 1];
    if (!b || t <= a[0]) return [a[1], a[2]];
    const k = (t - a[0]) / (b[0] - a[0]);
    return [a[1] + (b[1] - a[1]) * k, a[2] + (b[2] - a[2]) * k];
  }
  function advance(G, ctx) {
    if (G.ph !== "run") return false;
    const now = ctx.now(),
      end = G.t0 + (endT + 1) * 1000;
    let ch = false;
    G.pl.forEach((p) => {
      const S = G.S[p.pid];
      if (S.dead || S.fin) return;
      const lm = Math.min(end, Math.max(Math.min(S.s[S.s.length - 1][0], now), now - C.LATE));
      while (S.e < lm) {
        const t = Math.min(lm, S.e + 1000 / 120),
          ts = (t - G.t0) / 1000;
        const [d, x] = posAt(S.s, t);
        let y = 0;
        for (let i = S.j.length - 1; i >= 0 && !y; i--) y = jumpY((S.j[i] - G.t0) / 1000, ts);
        S.e = t;
        S.d = d;
        S.x = x;
        if (d >= C.L) {
          S.fin = Math.round(t);
          G.fn[p.t] = (G.fn[p.t] || 0) + 1;
          ctx.log(`🏁 ${p.nm} وصل (${ts.toFixed(1)} ث)`, "act");
          ch = true;
          break;
        }
        const pit = !y && course(G.seed).some((o) => o.k === "pit" && Math.abs(d - o.d) < C.T / 2 - 0.4 && Math.abs(x - o.x) < C.LN / 2 - 0.25);
        if (!pit || GR.guard(S, t)) S.u = 0;
        else if (!S.u) S.u = t;
        const fb = S.fb && t >= S.fb;
        const rk = rock(ts) + C.KR - 0.45 >= d;
        if (fb || rk || (S.u && t - S.u > C.HCOY)) {
          S.dead = Math.round(fb ? S.fb : t);
          GR.free(G.S, p.pid, now);
          S.why = fb ? S.fw : rk ? "rock" : "pit";
          ctx.log(`${S.why === "rock" ? "🪨" : "🕳️"} ${p.nm} ${S.why === "rock" ? "لحقته الصخرة" : "طاح بالحمم"} (${Math.round(d)} م)`, "act");
          const K = S.hb && t - S.hb.t < C.KOT && G.pl.find((q) => q.pid === S.hb.by);
          if (K) {
            G.ko[K.t] = (G.ko[K.t] || 0) + 1;
            event(G, ctx, { k: "ko", a: K.pid, b: p.pid });
          }
          ch = true;
          break;
        }
      }
    });
    if (G.pl.every((p) => G.S[p.pid].dead || G.S[p.pid].fin)) return endRound(G, ctx), true;
    return ch;
  }
  /* الواصلين حسب الوقت، ثم المقصيين حسب المسافة */
  const place = (G) =>
    G.pl
      .map((p) => ({ p, S: G.S[p.pid] }))
      .sort((a, b) => (b.S.fin ? 1 : 0) - (a.S.fin ? 1 : 0) || (a.S.fin ? a.S.fin - b.S.fin : b.S.d - a.S.d || b.S.dead - a.S.dead));
  function endRound(G, ctx) {
    const L = place(G),
      n = L.length,
      sc = {},
      seats = [...new Set(G.pl.map((p) => p.t))];
    seats.forEach((t) => (sc[t] = 0));
    L.forEach((o, i) => (sc[o.p.t] += n - 1 - i));
    const S = seats.map((t) => ({ t, q: sc[t] })).sort((a, b) => b.q - a.q || L.findIndex((o) => o.p.t === a.t) - L.findIndex((o) => o.p.t === b.t));
    S.forEach((o, i) => {
      o.r = i + 1;
      G.pts[o.t] = (G.pts[o.t] || 0) + o.q;
      const b = Math.max(...L.filter((e) => e.p.t === o.t).map((e) => Math.min(C.L, e.S.d)));
      G.bt[o.t] = (G.bt[o.t] || 0) + b;
    });
    const w = S[0].t;
    G.wn[w] = (G.wn[w] || 0) + 1;
    G.rd++;
    const more = G.rd < G.rn;
    G.res = { win: w, L: L.map((o) => ({ pid: o.p.pid, t: o.p.t, nm: o.p.nm, f: o.S.fin ? +((o.S.fin - G.t0) / 1000).toFixed(2) : 0, d: Math.round(Math.min(C.L, o.S.d)), p: n - 1 - L.indexOf(o), y: o.S.why || "" })), more: more ? 1 : 0, at: ctx.now() };
    G.ph = "rres";
    G.resAt = ctx.now() + C.RRES;
    ctx.log(`🏃 سباق النجاة · الجولة ${G.rd}: فاز ${N.teamName(w)}`, "sys");
  }
  /* جهاز الهوست نام أو وقف ورجع: نزحزح الجولة بقدر الفراغ قبل أي حكم (ما أحد يخسر بسببه) */
  function thaw(G, now) {
    const gap = now - (G.lt || now);
    G.lt = now;
    if (gap < 2500 || G.ph !== "run") return false;
    G.t0 += gap;
    Object.values(G.S).forEach((S) => {
      S.s.forEach((q) => (q[0] += gap));
      S.j = S.j.map((t) => t + gap);
      ["e", "dead", "fin", "u", "fb", "bt", "hc"].forEach((k) => S[k] && (S[k] += gap));
      if (S.hb) S.hb.t += gap;
      GR.shift(S, gap);
    });
    return true;
  }
  /* الضربة: الحكم للهوست بس (المدى، أمامه أو جنبه، التبريد، الحماية) */
  /* الأولوية لمن ضرب أول: الضربات تنتظر لحظة قصيرة وتترتب بوقت الضغطة الفعلي،
     واللي انضرب تنلغي ضربته وما يقدر يرد لين يتوازن */
  function strike(G, who, d, ctx, g) {
    const now = ctx.now();
    if (G.ph !== "run" || !d || d.r !== G.rd) return 0;
    const Q = (G.hq = G.hq || []);
    if (Q.some((h) => h.p === who.pid)) return 0;
    Q.push({ p: who.pid, g: g ? 1 : 0, d: { r: d.r, to: d.to }, at: now, t: num(d.t) ? Math.max(now - 260, Math.min(now, +d.t)) : now });
    ctx.later && ctx.later(C.HWT + 6);
    return 0;
  }
  function judge(G, ctx) {
    const Q = G.hq || [],
      now = ctx.now();
    if (!Q.length || now - Q[0].at < C.HWT) return false;
    G.hq = [];
    let ch = false;
    Q.sort((a, b) => a.t - b.t).forEach((h) => {
      const S = G.S[h.p];
      if (!S || S.dead || GR.held(S, now)) return;
      if (S.hb && now - S.hb.t < C.HLK) return event(G, ctx, { k: "x", a: h.p, b: S.hb.by }), (ch = true);
      if ((h.g ? grabOne : hitOne)(G, { pid: h.p }, h.d, ctx)) ch = true;
    });
    return ch;
  }
  /* المسكة: الاثنين يبطون، والممسوك أكثر. القفز يبقى شغال عشان الحفر */
  function grabOne(G, who, d, ctx) {
    const S = G.S[who.pid],
      now = ctx.now();
    if (G.ph !== "run" || !S || S.dead || S.fin || d.r !== G.rd || now - G.t0 < 1000) return 0;
    const at = (s) => {
      const u = Math.min(0.3, Math.max(0, (now - s[0]) / 1000));
      return [s[1] + s[3] * u, s[2] + s[4] * u];
    };
    const me = G.pl.find((p) => p.pid === who.pid),
      /* الكل يركض، فمكان الخصم على شاشته متأخر شوي: لو ما حدد أحد، الهوست يختار الأقرب بالأماكن الفعلية */
      near = () => {
        let b = null,
          bd = GR.C.R + 0.5;
        const e = at(S.s[S.s.length - 1]);
        G.pl.forEach((p) => {
          const Q = G.S[p.pid];
          if (p.t === me.t || Q.dead || Q.fin) return;
          const f = at(Q.s[Q.s.length - 1]),
            l = Math.hypot(f[0] - e[0], f[1] - e[1]);
          if (l < bd && f[0] > e[0] - 0.75) (bd = l), (b = p);
        });
        return b;
      },
      T = G.pl.find((p) => p.pid === d.to) || near(),
      B = T && T.t !== me.t && !G.S[T.pid].dead && !G.S[T.pid].fin && G.S[T.pid].s[G.S[T.pid].s.length - 1][1] < C.L - 4 ? G.S[T.pid] : null;
    const p = at(S.s[S.s.length - 1]),
      q = B && at(B.s[B.s.length - 1]),
      /* الصخرة قريبة؟ ما فيه مسك: ما نبي أحد يطلع بسبب مسكة */
      r = GR.grab(G.S, who.pid, B && q[0] - rock((now - G.t0) / 1000) - C.KR > 5 ? T.pid : "", now, q ? Math.hypot(q[0] - p[0], q[1] - p[1]) : 99);
    if (!r) return 0;
    if (r === 2) B.hb = { by: who.pid, t: now - 1000 };
    event(G, ctx, { k: "g", a: who.pid, b: r === 2 ? T.pid : 0, dg: r === 2 ? 0 : GR.dgd(B, B && T.pid, now) });
    return true;
  }
  function hitOne(G, who, d, ctx) {
    const S = G.S[who.pid],
      now = ctx.now(),
      ts = (now - G.t0) / 1000;
    if (G.ph !== "run" || !S || S.dead || S.fin || !d || d.r !== G.rd || ts < 1) return 0;
    const pv = GR.prey(G.S, who.pid, now);
    if ((!pv && now - S.hc < C.HCD - 250) || GR.early(G.S, pv, now)) return 0;
    const me = G.pl.find((p) => p.pid === who.pid),
      a = S.s[S.s.length - 1];
    const at = (s) => {
      const u = Math.min(0.3, Math.max(0, (now - s[0]) / 1000));
      return [s[1] + s[3] * u, s[2] + s[4] * u];
    };
    const [ad, ax] = at(a);
    let B = null,
      bd = 9;
    G.pl.forEach((p) => {
      const Q = G.S[p.pid];
      if (p.t === me.t || Q.dead || Q.fin || (pv && p.pid !== pv)) return;
      const [qd, qx] = at(Q.s[Q.s.length - 1]),
        l = Math.hypot(qd - ad, qx - ax);
      if (l > C.HR + (pv ? 1.6 : 0.55) || qd < ad - 0.75 || qd > C.L - 2) return;
      const k = l + (p.pid === d.to ? -2 : 0);
      if (k < bd) (bd = k), (B = { p, Q });
    });
    S.hc = now;
    if (!B || (!pv && (GR.safe(B.Q, now) || (B.Q.hb && now - B.Q.hb.t < C.SAFE)))) return event(G, ctx, { k: "w", a: who.pid, dg: B ? GR.dgd(B.Q, B.p.pid, now) : 0 }), true;
    GR.free(G.S, B.p.pid, now);
    if (GR.held(B.Q, now)) B.Q.gu = Math.round(now);
    B.Q.hb = { by: who.pid, t: now };
    event(G, ctx, { k: "h", a: who.pid, b: B.p.pid, th: pv ? 1 : 0 });
    return true;
  }

  N.reg({
    id: "run",
    title: "سباق النجاة",
    skin: "gx-fire",
    preload: () => load3d().catch(() => {}),
    fast: {
      a: { mv: 1 },
      get: (G, pid) => {
        const S = G.S && G.S[pid];
        return G.ph === "run" && S && !S.dead && !S.fin ? { p: pid, r: G.rd, s: S.s[S.s.length - 1], j: S.j[S.j.length - 1] || 0 } : 0;
      },
      ap(v, q) {
        const p = v.ph === "run" && v.rd === q.r && v.ps.find((x) => x.pid === q.p);
        if (p && p.s && !p.d && q.s[0] > p.s[0]) (p.s = q.s), q.j && (p.j = q.j);
      },
    },
    how: "",
    defaults: () => ({ rn: 3 }),
    setupHTML(o) {
      const S = (k, L, t, d) => `<div class="nx-opts"><b>${t}</b><div class="seg2">${L.map(([v, x]) => `<button type="button" data-nx="opt" data-k="${k}" data-v="${v}" aria-pressed="${String((o && o[k]) || d) === String(v)}">${x}</button>`).join("")}</div></div>`;
      return S("rn", [[1, "جولة"], [3, "3 جولات"], [5, "5 جولات"]], "عدد الجولات", 3);
    },
    check(ctx) {
      const R = roster(ctx);
      return R.length < 2 ? "تحتاج لاعبين اثنين على الأقل" : R.length > 6 ? "تنلعب حتى 6 لاعبين" : "";
    },
    live: (G) => G.pl.reduce((o, p) => ((o[p.t] = [(G.pts[p.t] || 0) + (G.bt[p.t] || 0) / 1e4, String(G.pts[p.t] || 0)]), o), {}),
    standing(G) {
      const o = {};
      G.pl.forEach((p) => (o[p.t] = Math.round((G.pts[p.t] || 0) * 1e5 + (G.wn[p.t] || 0) * 5000 + Math.min(4999, G.bt[p.t] || 0))));
      return o;
    },
    init(ctx, o) {
      const G = { rn: [1, 3, 5].includes(+(o || {}).rn) ? +o.rn : 3 };
      newGame(G);
      return G;
    },
    view(G, who, ctx) {
      const list = G.ph === "ready" ? roster(ctx) : G.pl;
      const v = { ph: G.ph, gid: G.gid, rd: G.rd, RN: G.rn, t0: G.t0 || 0, seed: G.seed || 0, team: team() ? 1 : 0, ev: G.ph === "run" ? G.ev : [] };
      v.ps = list.map((p) => {
        const S = G.S[p.pid],
          o = { pid: p.pid, t: p.t, nm: p.nm, av: p.av, pts: G.pts[p.t] || 0 };
        if (S) Object.assign(o, { x0: S.x0, s: S.s[S.s.length - 1], j: S.j[S.j.length - 1] || 0, d: S.dead, f: S.fin, w: S.why || "", D: +S.d.toFixed(2), X: +S.x.toFixed(2), bt: S.bt }), GR.out(S, o, ctx.now());
        return o;
      });
      if (G.ph === "rres" || G.ph === "final") v.res = G.res;
      if (G.ph === "final") v.final = G.final;
      if (who.role === "host") {
        v.status = list.map((p) => {
          const S = G.S[p.pid];
          return { pid: p.pid, sd: p.t, r: "", x: !S ? "جاهز" : S.fin ? "🏁 وصل" : S.dead ? "طلع" : `${Math.round(S.d)} م`, ok: true, now: false };
        });
        v.ctl = G.ph === "ready" ? [{ c: "start", t: "▶ ابدأ سباق النجاة" }] : G.ph === "rres" ? [{ c: "next", t: "⏩ التالي الحين", ghost: true }] : G.ph === "final" ? [{ c: "redo", t: "🔁 إعادة اللعبة", ghost: true }] : [];
      }
      return v;
    },
    act(G, who, a, d, ctx) {
      if (thaw(G, ctx.now())) return true;
      if (a === "hit" || a === "grab") return strike(G, who, d, ctx, a === "grab");
      if (a === "dg") return GR.dodge(G.S, who.pid, ctx.now(), d);
      if (a === "esc") {
        const now = ctx.now(),
          r = GR.esc(G.S, who.pid, now, d && d.n),
          b = r === 3 && G.S[who.pid].gb,
          Q = b && G.S[b];
        if (Q && !Q.dead && !Q.fin) (Q.hb = { by: who.pid, t: now }), event(G, ctx, { k: "h", a: who.pid, b, th: 0, ct: 1 });
        return r ? true : 0;
      }
      if (a === "rel") return GR.free(G.S, who.pid, ctx.now()) ? true : 0;
      if (a !== "mv") return "";
      const S = G.S[who.pid];
      if (G.ph !== "run" || !S || S.dead || S.fin || !d || d.r !== G.rd) return 0;
      const now = ctx.now();
      let key = false;
      const tj = +d.j,
        lj = S.j[S.j.length - 1] || 0;
      if (num(tj) && tj >= G.t0 && tj <= now + 150 && tj >= S.e - 40 && tj !== lj && tj - lj >= (C.JT + C.CDJ) * 1000 - 40) {
        S.j.push(Math.round(tj));
        if (S.j.length > 3) S.j.shift();
        key = true;
      }
      if (num(d.b) && d.b > G.t0 && d.b <= now + 150 && now - d.b < 1500) (S.fb = Math.round(d.b)), (S.fw = d.w === "rock" ? "rock" : "pit");
      (Array.isArray(d.s) ? d.s.slice(-4) : []).forEach((q) => {
        if (!Array.isArray(q) || !q.every(num)) return;
        const l = S.s[S.s.length - 1];
        let [t, dd, x, v, vx] = q.map(Number);
        if (t <= l[0] || t > now + 150 || t < G.t0) return;
        const dt = (t - l[0]) / 1000;
        /* السرعة: التسريع مسموح بس للي مر على منصة فعلًا */
        const mx = C.SPD * 1.15 * (l[0] < S.bt ? C.BST : 1) * dt + (l[0] < S.bt ? 0.3 : 0.2);
        const pad = course(G.seed).find((o) => o.k === "pad" && o.d > l[1] - 1.4 && o.d < dd + 1.4 && Math.abs(x - o.x) < 1.5);
        if (pad) (S.bt = Math.round(t + C.BT * 1000 + 250)), (key = true);
        dd = Math.max(l[1], Math.min(dd, l[1] + (pad ? C.SPD * C.BST * dt + 0.3 : mx)));
        x = Math.max(-C.HW + C.PR, Math.min(C.HW - C.PR, Math.max(l[2] - C.SX * 1.2 * dt - 0.25, Math.min(l[2] + C.SX * 1.2 * dt + 0.25, x))));
        const cv = (w, m) => +Math.max(-m, Math.min(m, w || 0)).toFixed(2);
        S.s.push([Math.round(t), +dd.toFixed(3), +x.toFixed(3), cv(v, 9), cv(vx, 5)]);
      });
      while (S.s.length > 16) S.s.shift();
      const jd = judge(G, ctx);
      if (advance(G, ctx) || jd) return true;
      return S.bt !== S.bt0 ? ((S.bt0 = S.bt), true) : 2;
    },
    ctl(G, c, d, ctx) {
      if (c === "start" && G.ph === "ready") {
        const R = roster(ctx);
        if (R.length < 2) return "تحتاج لاعبين اثنين على الأقل";
        G.pl = R.slice(0, 6);
        startRound(G, ctx);
        ctx.log("🏃 سباق النجاة: بدأ", "sys");
        return true;
      }
      if (c === "next" && G.ph === "rres") return (G.resAt = ctx.now()), true;
      if (c === "redo" && G.ph === "final") {
        (G.applied || []).forEach(([t, p]) => ctx.add(t, -p, "إعادة سباق النجاة: سحب المكافأة"));
        newGame(G);
        return true;
      }
      return "";
    },
    tick(G, ctx) {
      const now = ctx.now();
      if (thaw(G, now)) return true;
      if (G.ph === "run") {
        const j = judge(G, ctx);
        return (now > G.t0 && advance(G, ctx)) || j;
      }
      if (G.ph === "rres" && now >= G.resAt) {
        if (G.res.more) startRound(G, ctx);
        else {
          G.ph = "final";
          const D = this.standing(G),
            S = Object.keys(D).map(Number).sort((a, b) => D[b] - D[a]);
          G.final = S.map((t) => ({ t, p: G.pts[t] || 0, w: G.wn[t] || 0, f: G.fn[t] || 0, k: G.ko[t] || 0, d: Math.round(G.bt[t] || 0) }));
          S.filter((t) => D[t] === D[S[0]]).forEach((t) => {
            if (ctx.add(t, WIN_PTS, "سباق النجاة: المركز الأول", `run:${G.gid}:${t}`)) G.applied.push([t, WIN_PTS]);
          });
          ctx.log("🏃 سباق النجاة: انتهت اللعبة", "sys");
        }
        return true;
      }
      return false;
    },
    render(el, v, api) {
      const st = el._st || (el._st = { keys: {}, joy: [0, 0], fx: {} });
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
        el.innerHTML = shell(v);
        bind(el);
        init3d(el);
      }
      const rk = `${v.gid}|${v.rd}|${v.seed}`;
      if (v.ph === "run" && st.rk !== rk) {
        st.rk = rk;
        const me = v.ps.find((p) => p.pid === api.me);
        /* دخل من جديد وسط الجولة: يكمل من آخر مكان عند الهوست */
        st.loc = me && me.s && !me.d && !me.f ? Object.assign(fresh(me.x0), { d: me.s[1], x: me.s[2], t: 0, want: 0, jt: 0, dead: 0, q: [], sent: 0, hc: 0, pn: 0 }) : null;
        st.fx = {};
        st.evk = 0;
        st.cdn = null;
      }
      if (v.ph === "run") events(el);
      hud(el);
    },
  });

  /* ---------------- الواجهة ---------------- */
  const sfx = (api, k, a) => {
    try {
      api.sfx[k] && api.sfx[k](a);
    } catch (e) {}
  };
  const avI = (k) => (/^[a-z]+$/.test(k || "") ? `img/ui/av_${k}.webp` : "img/ui/av_blue.webp");
  const colOf = (v, p) => (v.team ? (v.ps.filter((q) => q.t === p.t).indexOf(p) ? ["#7fc4ff", "#ff9a8a"][p.t] || "#fff" : TC[p.t]) : TC[p.t]) || "#ffd25a";
  const nmOf = (v, pid) => esc((v.ps.find((p) => p.pid === pid) || {}).nm || "");
  function shell() {
    return `<div class="frx rn${matchMedia("(pointer:coarse)").matches ? " is-touch" : ""}">
<div class="fr-stage" data-fr="stage"><canvas class="fr-cv" aria-label="مسار سباق النجاة"></canvas>
<div class="rn-near" data-fr="near"></div>
<div class="fr-top"><div class="fr-chip" data-fr="rd"></div><div class="rn-bar" data-fr="bar"><i></i><b class="rn-rk" style="inset-inline-start:0">🪨</b><span data-fr="dots"></span><em>🏁</em></div><div class="fr-chip rn-gap" data-fr="gap"></div></div>
<div class="fr-ros" data-fr="ros"></div>
<div class="fr-cd" data-fr="cd" aria-live="polite"></div><div class="fr-msg" data-fr="msg" aria-live="polite"></div><div class="fr-pop" data-fr="pop"></div><div class="fr-burn" data-fr="burn"></div>
<div class="fr-jz" data-fr="jz"></div><div class="fr-joy" data-fr="joy"><i></i></div><button type="button" class="fr-jump" data-fr="jump"><b>اقفز</b></button><button type="button" class="fr-hit" data-fr="hit" aria-label="بوكس"><span>🥊</span><b>بوكس</b><kbd>J</kbd></button>${GR.html()}
<div class="fr-load" data-fr="load"><i></i><b>جاري تجهيز المسار…</b></div></div>
<p class="fr-help">يمين ويسار: <kbd>A</kbd><kbd>D</kbd> أو الأسهم · القفز: <kbd>مسافة</kbd> · البوكس: <kbd>J</kbd> أو كليك · المسك: <kbd>G</kbd> أو كليك يمين · التفادي: <kbd>C</kbd></p></div>`;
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
      api = st.api,
      nm = (t) => esc(N.teamName(t));
    set(el, "rd", `الجولة ${Math.min(v.RN, v.rd + (v.ph === "rres" ? 0 : 1))} / ${v.RN}`);
    let m = "";
    if (v.ph === "ready") m = "استعدوا…";
    else if (v.ph === "rres" && v.res) {
      m = `<strong>👑 ${nm(v.res.win)} ${v.team ? "فاز بالجولة" : "الأول"}!</strong><ol>${v.res.L.map((r, i) => `<li style="--tc:${TC[r.t]}"><i>${i + 1}</i><b>${esc(r.nm)}</b><span>${r.f ? `🏁 ${r.f.toFixed(1)} ث` : `${r.y === "rock" ? "🪨" : "🕳️"} ${r.d} م`}</span><em dir="ltr">+${r.p}</em></li>`).join("")}</ol><small>${v.res.more ? "الجولة الجاية بعد شوي…" : "النتيجة النهائية بعد شوي…"}</small>`;
      if (st.rs !== v.gid + v.rd) {
        st.rs = v.gid + v.rd;
        const me = v.ps.find((p) => p.pid === api.me);
        sfx(api, me && v.res.win === me.t ? "win" : "reveal");
      }
    }
    set(el, "msg", m).hidden = !m;
    const me = v.ps.find((p) => p.pid === api.me);
    el.querySelector(".frx").classList.toggle("playing", !!(me && !me.d && !me.f && (v.ph === "run" || v.ph === "ready")));
  }
  function finalHTML(v) {
    const F = v.final || [],
      nm = (t) => esc(N.teamName(t)),
      av = (t) => avI((v.ps.find((p) => p.t === t) || {}).av);
    return `<div class="frx fr-final"><h2>سباق <b>النجاة</b></h2><h3>👑 ${F[0] ? nm(F[0].t) : ""} أسرع ناجي</h3><table><thead><tr><th>#</th><th>اللاعب</th><th>النقاط</th><th>جولات فاز فيها</th><th>مرات الوصول</th><th>طيّح</th><th>المسافة</th></tr></thead><tbody>${F.map((r, i) => `<tr class="${i ? "" : "win"}" style="--tc:${TC[r.t]}"><td>${i + 1}</td><td><img src="${av(r.t)}" alt=""> ${nm(r.t)}</td><td>${r.p}</td><td>${r.w}</td><td>${r.f}</td><td>${r.k}</td><td>${r.d} م</td></tr>`).join("")}</tbody></table></div>`;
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
    if (!window.RUN3D) await loadScript("js/run3d.js" + b);
  }
  function drop(st) {
    st.tok = (st.tok || 0) + 1;
    try {
      st.g3 && st.g3.dispose();
    } catch (e) {}
    st.g3 = null;
    st.hum && st.hum.stop();
    st.hum = null;
  }
  async function init3d(el) {
    const st = el._st,
      tok = (st.tok = (st.tok || 0) + 1),
      ld = el.querySelector('[data-fr="load"]');
    try {
      await load3d();
      if (st.tok !== tok || !el.isConnected) return;
      st.g3 = window.RUN3D.create(window.THREE, el.querySelector(".fr-cv"), SIM);
      ld.hidden = true;
    } catch (e) {
      console.warn("run3d", e);
      ld.innerHTML = "<b>⚠️ جهازك ما يدعم الرسم ثلاثي الأبعاد (WebGL)</b>";
    }
    let last = performance.now();
    const loop = (t) => {
      if (st.tok !== tok) return;
      if (!el.isConnected) return drop(st);
      requestAnimationFrame(loop);
      const dt = Math.min(0.1, Math.max(0.001, (t - last) / 1000));
      last = t;
      frame(el, dt);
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
      if (now - e.t > 1600) return;
      GR.dodged(e, me, L, (t, k) => pop(el, t, k));
      const A = (st.fx[e.a] = st.fx[e.a] || {}),
        B = e.b && (st.fx[e.b] = st.fx[e.b] || {});
      if ((e.k === "h" || e.k === "w") && e.a !== me) (A.pn = now - (e.k === "h" ? 90 : 0)), (A.pt = e.b || 0);
      if (e.k === "g") {
        if (e.a === me && e.b && L) (L.gw = GR.C.CD), (L.gc = e.t + L.gw), (L.pt = e.b);
        if (e.a !== me) (A.gn = now), (A.pt = e.b || A.pt);
        if (!e.b) return;
        TFM_SHOVE.show(el, api, v, e.a, e.b, "g");
        if (e.b === me) {
          pop(el, `✊ ${nmOf(v, e.a)} مسكك! قاوم: اضغط بسرعة`, "bad");
          try {
            navigator.vibrate && navigator.vibrate([40, 40, 40]);
          } catch (_) {}
        } else if (e.a === me) pop(el, `✊ مسكت ${nmOf(v, e.b)}!`, "near");
        return;
      }
      if (e.k === "x") {
        if (e.a === me) L && (L.pn = 0), pop(el, `⚡ ${nmOf(v, e.b)} سبقك!`, "bad");
        else A.pn = 0;
        return;
      }
      if (e.k === "h") {
        B.ht = now + 60;
        B.pn = 0;
        B.hb = e.a;
        GR.broke(e, me, L, now, (t, k) => pop(el, t, k));
        TFM_SHOVE.show(el, api, v, e.a, e.b, e.th ? "t" : "h");
        if (e.b === me && L && !L.dead) {
          /* إبطاء قصير بس، والقفز يبقى شغال */
          L.sl = (now - v.t0) / 1000 + C.SLT * (e.th ? 1.5 : 1);
          L.pn = 0;
          L.hc = Math.max(L.hc, now + C.HLK);
          try {
            navigator.vibrate && navigator.vibrate(60);
          } catch (_) {}
        }
      } else if (e.k === "ko") pop(el, `💥 ${nmOf(v, e.a)} تسبب بخروج ${nmOf(v, e.b)}!`, e.b === me ? "bad" : "near");
    });
  }
  function nearest(st, R) {
    const L = st.loc,
      v = st.v,
      m = v.ps.find((p) => p.pid === st.api.me);
    let b = 0,
      bd = R;
    (st.P || []).forEach((o) => {
      const q = v.ps.find((p) => p.pid === o.id);
      if (!q || !m || o.me || q.t === m.t || o.dead || o.fin) return;
      const l = Math.hypot(o.d - L.d, o.x - L.x);
      if (l < bd && o.d > L.d - 0.75) (bd = l), (b = o.id);
    });
    return b;
  }
  /* au: إعادة محاولة والزر مضغوط (بدون صوت ولا حركة لو ما فيه أحد) */
  function doGrab(el, au) {
    const st = el._st,
      L = st.loc,
      v = st.v,
      now = st.api.now();
    if (v.ph !== "run" || !L || L.dead || L.fin || now < v.t0 + 1000) return;
    const H = GR.me(v, st.api.me, now);
    if (au && (H.by || H.prey)) return;
    if (H.by) return GR.wiggle(L, st.api, v.rd);
    if (H.prey) return st.api.send("rel", { r: v.rd });
    if (now < (L.gc || 0)) return;
    const b = nearest(st, GR.C.R + 0.2);
    if (au && !b) return;
    L.gn = now;
    L.pt = b;
    L.gw = GR.C.MISS; /* التبريد الكامل بس لما الهوست يأكد المسكة */
    L.gc = now + L.gw;
    st.api.send("grab", { r: v.rd, to: b, t: Math.round(now) });
  }
  function doHit(el) {
    const st = el._st,
      L = st.loc,
      v = st.v,
      now = st.api.now();
    if (v.ph !== "run" || !L || L.dead || L.fin || now < v.t0 + 1000) return;
    const H = GR.me(v, st.api.me, now);
    if (H.by) return GR.wiggle(L, st.api, v.rd);
    if (!H.prey && now < L.hc) return;
    L.pn = now;
    L.pt = 0;
    L.hc = now + C.HCD;
    sfx(st.api, "swing");
    const b = H.prey || nearest(st, C.HR);
    /* زمن التجهيز: الضربة توصل للهوست بعده */
    L.pt = b;
    const r = v.rd;
    st.api.send("hit", { r, to: b, t: Math.round(now) });
  }
  const doJump = (el) => {
    const L = el._st.loc;
    if (!L) return;
    L.want = el._st.api.now();
    /* الممسوك: القفز شغال، وينحسب محاولة إفلات */
    if (GR.me(el._st.v, el._st.api.me, L.want).by) GR.wiggle(L, el._st.api, el._st.v.rd);
  };
  function die(el, why, ts) {
    const st = el._st,
      L = st.loc,
      v = st.v;
    L.dead = Math.round(v.t0 + ts * 1000);
    L.why = why;
    sfx(st.api, why === "rock" ? "rockHit" : "fallOut");
    pop(el, why === "rock" ? "🪨 لحقتك الصخرة!" : "🕳️ طحت بالحمم!", "bad");
    const b = el.querySelector('[data-fr="burn"]');
    b.className = "fr-burn";
    void b.offsetWidth;
    b.className = "fr-burn on";
    try {
      navigator.vibrate && navigator.vibrate(120);
    } catch (e) {}
  }
  function frame(el, dt) {
    GR.C.D = 1.12; /* بُعد الممسوك حسب مقاس الشخصية */
    const st = el._st,
      v = st.v,
      api = st.api,
      L = st.loc,
      now = api.now(),
      run = v.ph === "run",
      raw = v.t0 ? (now - v.t0) / 1000 : -9;
    /* ساعة ناعمة: تمشي مع الجهاز وتصحح نفسها شوي شوي بدل النقز مع تحديثات النت */
    if (st.ck == null || Math.abs(raw - st.ck - dt) > 0.18) st.ck = raw;
    else st.ck += dt + (raw - st.ck - dt) * Math.min(1, dt * 1.5);
    const ts = st.ck,
      live = run && ts >= 0;
    const me = v.ps.find((p) => p.pid === api.me);
    /* العد التنازلي */
    let ct = "";
    if (run && ts < 0.8) ct = ts < 0 ? (ts > -3 ? String(Math.ceil(-ts)) : "") : "اهرب!";
    if (st.cdn !== ct) {
      st.cdn = ct;
      const cd = el.querySelector('[data-fr="cd"]');
      cd.textContent = ct;
      cd.className = "fr-cd" + (ct ? " on" : "") + (ts >= 0 ? " go" : "");
      if (/^\d$/.test(ct)) sfx(api, "count");
      else if (ct) sfx(api, "go"), sfx(api, "rockRoar");
    }
    if (L && live && !L.dead && !L.fin) {
      const K = st.keys,
        H = GR.me(v, api.me, now);
      if (H.by) L.sl = Math.max(L.sl, ts + 0.05);
      L.hs = H.prey ? 0.74 : 1;
      const mx = Math.max(-1, Math.min(1, st.joy[0] * 1.25 + (K.r ? 1 : 0) - (K.l ? 1 : 0)));
      if (!L.t && L.d > 1) L.t = ts; /* دخل من جديد وسط الجولة */
      /* الهوست وقف ورجع (الجولة تزحزحت): نكمل من آخر مكان عنده */
      if (ts < L.t - 0.35 && me && me.s) Object.assign(L, { t: ts, d: me.s[1], x: me.s[2], j: -9, un: 0, st: 0, sl: 0, bt: 0, want: 0, q: [] });
      if (ts - L.t > 1.2) L.t = ts - 1.2; /* تعليقة قصيرة نعوضها كاملة، والطويلة (نوم الجهاز) ما نعوضها */
      let jn = 0;
      const ev = (k, o) => {
        if (k === "trip") sfx(api, "thud"), pop(el, "😖 تعثرت!", "bad");
        else if (k === "bump") sfx(api, "thud");
        else sfx(api, "boost");
        st.g3 && st.g3.burst(k, L.x, L.d, o);
        L.now = 1;
      };
      /* خطوات ثابتة صغيرة: نفس النتيجة على جهاز سريع أو بطيء */
      while (L.t < ts && !L.dead && !L.fin) {
        const h = Math.min(1 / 120, ts - L.t);
        L.t += h;
        if (L.want) {
          const rdy = L.j + C.JT + C.CDJ;
          if (L.t >= rdy) {
            if (rdy - (L.want - v.t0) / 1000 <= C.BUF / 1000) (L.j = L.t), (jn = 1), sfx(api, "jumpUp");
            L.want = 0;
          }
        }
        const why = step(L, mx, h, L.t, v.seed, ev);
        if (L.d >= C.L) {
          L.fin = L.t;
          L.now = 1;
          sfx(api, "win");
          pop(el, "🏁 وصلت!", "near");
        } else if (why && !(why !== "rock" && GR.pguard(me, now))) die(el, why, L.t), (L.now = 1);
      }
      if (now - (L.dg || 0) < 200) L.x = Math.max(-C.HW + C.PR, Math.min(C.HW - C.PR, L.x + L.dx * dt * 6));
      /* الأجسام ما تتداخل */
      (st.P || []).forEach((o) => {
        if (o.me || o.dead || o.fin || Math.abs(o.d - L.d) > 0.5) return;
        const ox = L.x - o.x;
        if (o.id === H.by) {
          /* الممسوك ينسحب جنب ماسكه */
          const tx = o.x + Math.sign(ox || 1) * 0.72;
          L.x = Math.max(-C.HW + C.PR, Math.min(C.HW - C.PR, L.x + (tx - L.x) * Math.min(1, dt * 9)));
        } else if (o.id !== H.prey && Math.abs(ox) < 0.56) L.x = Math.max(-C.HW + C.PR, Math.min(C.HW - C.PR, L.x + Math.sign(ox || (api.me > o.id ? 1 : -1)) * (0.56 - Math.abs(ox)) * Math.min(1, dt * 7)));
      });
      const y = jumpY(L.j, ts);
      if (L.air && !y) sfx(api, "land"), st.g3 && st.g3.burst("land", L.x, L.d);
      L.air = y > 0;
      const pn = performance.now();
      if (jn || L.now || pn - L.sent > (api.ms ? api.ms() : 100)) {
        const imp = L.now;
        L.sent = pn;
        L.now = 0;
        L.q.push([Math.round(v.t0 + L.t * 1000), +L.d.toFixed(3), +L.x.toFixed(3), +L.v.toFixed(2), +L.vx.toFixed(2)]);
        L.q = L.q.slice(-3);
        const M = { r: v.rd, s: L.q, j: L.j > 0 ? Math.round(v.t0 + L.j * 1000) : 0, b: L.dead || 0, w: L.why || "" };
        if (api.fast) api.fast("mv", M);
        if (!api.fast || imp || L.dead) api.send("mv", M);
      }
    } else if (L && L.fin && ts < L.fin + 1.6) {
      /* بعد الخط: يهدّي ويحتفل */
      L.v = Math.max(0, L.v - dt * 4.2);
      L.d += L.v * dt;
    }
    /* كل اللاعبين */
    const P = v.ps.map((p, i) => {
      const F = st.fx[p.pid] || {},
        mine = p.pid === api.me && L;
      const o = { id: p.pid, col: colOf(v, p), av: p.av, me: p.pid === api.me ? 1 : 0, pn: (now - ((mine ? L.pn : F.pn) || 0)) / 1000, gn: (now - ((mine ? L.gn : F.gn) || 0)) / 1000, ht: (now - (F.ht || 0)) / 1000, y: 0, v: 0, vx: 0, dead: 0, fin: 0 };
      if (mine) {
        Object.assign(o, { d: L.d, x: L.x, v: live && !L.dead ? L.v : 0, vx: L.vx, y: L.dead || L.fin ? 0 : jumpY(L.j, ts), ju: (ts - L.j) / C.JT, bst: ts > 0 && ts < L.bt ? 1 : 0, trp: ts < L.st ? 1 : 0 });
        if (L.dead) (o.dead = (now - L.dead) / 1000), (o.why = L.why);
        if (L.fin) o.fin = 1;
      } else if (p.s) {
        if (p.d) Object.assign(o, { d: p.D, x: p.X, dead: Math.max(0.001, (now - p.d) / 1000), why: p.w });
        else if (p.f) {
          const u = Math.min(1.24, Math.max(0, (now - p.f) / 1000));
          Object.assign(o, { d: C.L + C.SPD * u - 2.1 * u * u, x: p.X, v: C.SPD - 4.2 * u, fin: 1 });
        } else {
          /* مكانه الناعم بين آخر عيّنتين */
          const m = TFM_MV.at((st.mv = st.mv || {}), p.pid, p.s, now, { ex: 0.32 }),
            jl = Math.min(m[4], 110) / 1000;
          Object.assign(o, { d: live ? m[0] : p.s[1], x: Math.max(-3.7, Math.min(3.7, m[1])), v: live ? m[2] : 0, vx: m[3], sm: 1, y: p.j ? jumpY((p.j - v.t0) / 1000, ts - jl) : 0, ju: p.j ? (ts - jl - (p.j - v.t0) / 1000) / C.JT : 0, bst: now < (p.bt || 0) - 250 ? 1 : 0 });
        }
      } else (o.d = 0), (o.x = v.ps.length < 2 ? 0 : -3 + (6 * i) / (v.ps.length - 1));
      if (v.ph === "rres" && v.res && v.res.win === p.t) o.win = 1;
      return o;
    });
    /* اتجاه الضربة: اللكمة تروح لجهة الخصم، والمضروب ينزاح للجهة الثانية */
    P.forEach((o) => {
      const F = st.fx[o.id] || {},
        T = P.find((q) => q.id === (o.me && L ? L.pt : F.pt)),
        A = P.find((q) => q.id === F.hb);
      if (T) (o.ps = T.x >= o.x ? 1 : -1), (o.pa = Math.atan2(T.x - o.x, Math.max(0.15, T.d - o.d)));
      if (A) o.hs = o.x >= A.x ? 1 : -1;
    });
    if (run) {
      GR.pose(v, P, now, "d");
      P.forEach((o) => {
        const q = o.gr && v.ps.find((p) => p.gb && p.gb[0] === o.id && now < p.gb[2]),
          T = q && P.find((x) => x.id === q.pid);
        if (T) (o.ps = T.x >= o.x ? 1 : -1), (o.pa = Math.atan2(T.x - o.x, Math.max(0.15, T.d - o.d)));
      });
    }
    st.P = P;
    const rs = run ? ts : v.res ? Math.min(ts, (v.res.at - v.t0) / 1000 + 2.5) : 0,
      rk = rock(Math.max(0, rs));
    /* الكاميرا على لاعبي، ولو طلع (أو الهوست) على المتصدر الباقي */
    const al = P.filter((p) => !p.dead && !p.fin),
      mp = P.find((p) => p.me),
      foc = mp && !mp.dead ? mp : (mp && mp.dead < 1.3 && mp) || al.sort((a, b) => b.d - a.d)[0] || P.slice().sort((a, b) => b.d - a.d)[0];
    live && bar(el, P, rk, foc);
    const gp = foc ? foc.d - rk : 9,
      nr = live && mp && !mp.dead && !mp.fin ? Math.max(0, Math.min(1, (4.2 - gp) / 3)) : 0,
      ne = el.querySelector('[data-fr="near"]');
    if (Math.abs((ne._n || 0) - nr) > 0.03) (ne._n = nr), (ne.style.opacity = nr);
    if (live && !st.hum && window.TFH_SOUND && TFH_SOUND.fireHum) st.hum = TFH_SOUND.fireHum();
    if (st.hum) live ? st.hum.set(Math.max(0.08, Math.min(1, 1.15 - gp / 12))) : (st.hum.stop(), (st.hum = null));
    if (nr > 0.15 && now - (st.hbt || 0) > 900 - nr * 420) (st.hbt = now), sfx(api, "beat");
    el._dg = () => {
      const l = el._st.loc,
        K = el._st.keys,
        mx = el._st.joy[0] + (K.r ? 1 : 0) - (K.l ? 1 : 0);
      GR.evade(el._st, {
        ok: live && l && !l.dead && !l.fin,
        dir: [Math.abs(mx) > 0.15 ? mx : l && l.x > 0 ? -1 : 1, 0],
        go(x) {
          l.dx = x;
          l.sl = 0;
        },
      });
    };
    if (L) GR.button(el, L, GR.me(v, api.me, now), now, live && !!nearest(st, GR.C.R + 0.2), live && !L.dead && !L.fin);
    const hb = el.querySelector('[data-fr="hit"]');
    if (hb && L) {
      const q = Math.round(Math.max(0, Math.min(1, (L.hc - now) / C.HCD)) * 40);
      if (hb._q !== q) (hb._q = q), hb.style.setProperty("--cd", q * 9 + "deg"), hb.classList.toggle("wait", q > 0);
      const on = live && !q && mp && P.some((o) => !o.me && !o.dead && !o.fin && Math.hypot(o.d - L.d, o.x - L.x) < C.HR && o.d > L.d - 0.75 && (v.ps.find((p) => p.pid === o.id) || {}).t !== (me || {}).t);
      if (hb._o !== on) (hb._o = on), hb.classList.toggle("near", !!on);
    }
    st.g3 && st.g3.update({ dt, ts: rs, seed: v.seed, P, rock: rk, foc, live: live ? 1 : 0, near: nr, show: v.seed ? 1 : 0 });
  }
  /* شريط التقدم والترتيب المباشر */
  function bar(el, P, rk, foc) {
    const st = el._st,
      v = st.v,
      n = performance.now();
    if (n - (st.bT || 0) < 120) return;
    st.bT = n;
    const pc = (d) => Math.max(0, Math.min(100, (d / C.L) * 100)).toFixed(1);
    const D = el.querySelector('[data-fr="dots"]');
    if (D.children.length !== P.length) D.innerHTML = P.map((p) => `<b style="--tc:${p.col}" class="${p.me ? "me" : ""}"></b>`).join("");
    P.forEach((p, i) => {
      const e = D.children[i];
      e.style.insetInlineStart = pc(p.d) + "%";
      e.classList.toggle("out", !!p.dead);
    });
    const R = el.querySelector(".rn-bar .rn-rk");
    R.style.insetInlineStart = pc(rk) + "%";
    el.querySelector(".rn-bar i").style.width = pc(rk) + "%";
    const g = foc ? Math.max(0, Math.round(foc.d - rk)) : 0,
      G = set(el, "gap", foc && !foc.fin && !foc.dead ? `🪨 ${g} م` : `🏁 ${foc ? Math.max(0, Math.round(C.L - foc.d)) : ""}`);
    G.classList.toggle("hot", g < 4 && foc && !foc.fin && !foc.dead);
    const O = P.map((p, i) => [p, v.ps[i]]).sort((a, b) => (b[0].fin ? 1 : 0) - (a[0].fin ? 1 : 0) || (a[0].fin && a[1].f && b[1].f ? a[1].f - b[1].f : b[0].d - a[0].d));
    set(el, "ros", O.map(([p, q], i) => `<div class="fr-pc${p.dead ? " out" : ""}${p.me ? " me" : ""}" style="--tc:${p.col}"><i>${i + 1}</i><img src="${avI(q.av)}" alt=""><span><b>${esc(q.nm)}</b></span><em>${p.dead ? (p.why === "rock" ? "🪨" : "🕳️") : p.fin ? "🏁" : ""}</em></div>`).join(""));
  }
  function bind(el) {
    if (el._frB) return;
    el._frB = 1;
    const st = el._st;
    const KM = { KeyA: "l", ArrowLeft: "l", KeyD: "r", ArrowRight: "r" };
    const kd = (e) => {
      if (!el.isConnected) return document.removeEventListener("keydown", kd), document.removeEventListener("keyup", ku);
      if (st.key !== "live" || (e.target && /INPUT|TEXTAREA|SELECT/.test(e.target.tagName))) return;
      if (e.code === "Space" || e.code === "KeyW" || e.code === "ArrowUp") {
        e.preventDefault();
        if (!e.repeat) doJump(el);
      } else if (e.code === "KeyJ" || e.code === "KeyF" || e.code === "KeyE") {
        e.preventDefault();
        if (!e.repeat) doHit(el);
      } else if (e.code === "KeyG") {
        e.preventDefault();
        doGrab(el, e.repeat ? 1 : 0);
      } else if (KM[e.code]) {
        e.preventDefault();
        st.keys[KM[e.code]] = 1;
      } else if (e.code === "ArrowDown") e.preventDefault();
    };
    const ku = (e) => KM[e.code] && (st.keys[KM[e.code]] = 0);
    document.addEventListener("keydown", kd);
    document.addEventListener("keyup", ku);
    window.addEventListener("blur", () => (st.keys = {}));
    let jp = null;
    const mv = (e) => {
      const dx = Math.max(-jp.R, Math.min(jp.R, e.clientX - jp.x));
      jp.j.querySelector("i").style.transform = `translate(${dx}px,0)`;
      st.joy = Math.abs(dx) < jp.R * 0.16 ? [0, 0] : [dx / jp.R, 0];
    };
    el.addEventListener("pointerdown", (e) => {
      if (e.target.closest('[data-fr="jump"]')) return e.preventDefault(), doJump(el);
      if (e.target.closest('[data-fr="grab"]') || (e.pointerType === "mouse" && e.button === 2 && e.target.closest(".fr-stage"))) return e.preventDefault(), doGrab(el), GR.latch(e, () => { const v = st.v; if (el.isConnected && v && v.ps && GR.me(v, st.api.me, st.api.now()).prey) st.api.send("rel", { r: v.rd }); }, () => doHit(el), () => el.isConnected && doGrab(el, 1));
      if (e.target.closest('[data-fr="hit"]') || (e.pointerType === "mouse" && e.button === 0 && e.target.closest(".fr-stage") && !el.querySelector(".is-touch"))) return e.preventDefault(), doHit(el);
      if (jp || !e.target.closest('[data-fr="jz"],[data-fr="joy"]')) return;
      e.preventDefault();
      const j = el.querySelector('[data-fr="joy"]'),
        s = el.querySelector('[data-fr="stage"]').getBoundingClientRect(),
        R = j.offsetWidth / 2,
        x = Math.max(s.left + R + 4, Math.min(s.right - R, e.clientX)),
        y = Math.max(s.top + R, Math.min(s.bottom - R - 4, e.clientY));
      j.style.left = x - s.left - R + "px";
      j.style.top = y - s.top - R + "px";
      j.style.bottom = "auto";
      jp = { id: e.pointerId, j, x, R };
      try {
        e.target.setPointerCapture(e.pointerId);
      } catch (_) {}
      mv(e);
    });
    el.addEventListener("pointermove", (e) => jp && e.pointerId === jp.id && mv(e));
    const up = (e) => {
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
  window.TFM_RUN = SIM;
})();
