/* =====================================================================
   القطع المثالي 🔪 — اقطع الستيك نصفين متساويين
   كل جولة قطعة ستيك بشكل مختلف. ارسم خط القطع بأي زاوية ومكان (طولي، عرضي، مايل) وثبّته، والأقرب لـ 50% / 50%
   بمساحة الستيك الفعلية (مو منتصف الشاشة) يفوز. 5 جولات، 13 ثانية للجولة.
   • نقاط الجولة = 1000 × الدقة، والدقة = 100 − 2 × |50 − النسبة|. بدون قطع = صفر.
   • الهوست هو المرجع: يولّد الشكل، ويستقبل موضع القطع، ويحسب النسب بنفسه.
     موضع الخصم ونسبته ما ينرسلون قبل الكشف.
   • الفرق: ممثل واحد من كل فريق بكل جولة بالتناوب.
   • الفوز بأقل مجموع خطأ. لو الفرق أقل من 0.1 نقطة: جولة فاصلة (لين 3) ثم تنقسم الجائزة.
   ===================================================================== */
(function () {
  "use strict";
  const N = window.NET;
  if (!N) return;
  const { esc, TC } = N;

  const PRIZE = 300,
    ROUNDS = 5,
    MAXTB = 3,
    T_INTRO = 3000,
    T_PREV = 1200,
    T_SEL = 13000,
    GRACE = 350,
    T_DROP = 1250, /* بعد الكشف: الخطوط ثم السكين */
    T_SPLIT = 1750,
    T_REV = 7600,
    TIE = 0.1,
    TRACK = 2.5, /* مدى خط القطع بوحدات الطاولة، ثابت عشان ما يلمّح لمكان الستيك */
    MINPART = 0.5,
    T_DRAW = 7000,
    ERX = 2.6, /* بيضاوي أطراف السكين المشترك */
    ERZ = 1.85,
    PCOL = ["#ffc53d", "#3ee0c8", "#ff6fae"],
    PNAME = ["الثنائي الأول", "الثنائي الثاني", "الثنائي الثالث"];

  /* ---------------- الأشكال ---------------- */
  function rng(s) {
    return () => {
      s |= 0;
      s = (s + 0x6d2b79f5) | 0;
      let t = Math.imul(s ^ (s >>> 15), 1 | s);
      t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
  }
  function area(P) {
    let a = 0;
    for (let i = 0, n = P.length; i < n; i++) {
      const p = P[i],
        q = P[(i + 1) % n];
      a += p[0] * q[1] - q[0] * p[1];
    }
    return Math.abs(a) / 2;
  }
  /* الجزء من المضلع على يسار (side=1) أو يمين (side=-1) الخط x = c */
  function half(P, c, side) {
    const out = [];
    for (let i = 0, n = P.length; i < n; i++) {
      const p = P[i],
        q = P[(i + 1) % n],
        pin = (p[0] - c) * side <= 0,
        qin = (q[0] - c) * side <= 0;
      if (pin) out.push(p);
      if (pin !== qin) out.push([c, p[1] + ((q[1] - p[1]) * (c - p[0])) / (q[0] - p[0])]);
    }
    return out;
  }
  /* الخط بأي زاوية: a زاوية ميلانه عن الطولي (−90..90 درجة بالراديان)، و c بُعده عن نص الطاولة.
     نلف الستيك عكس الزاوية فيصير الخط طولي، ونحسب نفس الحساب. */
  const rot = (P, a) => {
    if (!a) return P;
    const c = Math.cos(a),
      s = Math.sin(a);
    return P.map((p) => [p[0] * c + p[1] * s, -p[0] * s + p[1] * c]);
  };
  const halfA = (P, c, a, side) => rot(half(rot(P, a), c, side), -a || 0);
  const mid = (P) => {
    let x = 0,
      z = 0,
      A = 0;
    P.forEach((p, i) => {
      const q = P[(i + 1) % P.length],
        k = p[0] * q[1] - q[0] * p[1];
      A += k;
      x += (p[0] + q[0]) * k;
      z += (p[1] + q[1]) * k;
    });
    return A ? [x / (3 * A), z / (3 * A)] : [0, 0];
  };
  /* طرفين الخط على الطاولة */
  const ext = (a) => 1.86 + 0.75 * Math.abs(Math.sin(a));
  const ends = (c, a) => {
    const n = [Math.cos(a), Math.sin(a)],
      d = [-n[1], n[0]],
      e = ext(a);
    return [
      [n[0] * c + d[0] * e, n[1] * c + d[1] * e],
      [n[0] * c - d[0] * e, n[1] * c - d[1] * e],
    ];
  };
  const norm = (c, a) => {
    while (a > Math.PI / 2) (a -= Math.PI), (c = -c);
    while (a <= -Math.PI / 2) (a += Math.PI), (c = -c);
    return [Math.max(-TRACK, Math.min(TRACK, c)), a];
  };
  const leftPct = (P, c, a) => (100 * area(half(rot(P, a || 0), c, 1))) / area(P);
  function balance(P, an) {
    P = rot(P, an || 0);
    let a = -9,
      b = 9;
    for (let i = 0; i < 40; i++) {
      const m = (a + b) / 2;
      if (leftPct(P, m) < 50) a = m;
      else b = m;
    }
    return (a + b) / 2;
  }
  /* قطع بأحجام مختلفة: [نص العرض، نص العمق] */
  const CUTS = [
    { n: "🥖 قطعة طويلة ورفيعة", w: 2.3, d: 0.6 },
    { n: "🍖 قطعة عريضة ضخمة", w: 2.1, d: 1.52 },
    { n: "🥩 قطعة صغيرة", w: 1.1, d: 0.82 },
    { n: "📏 قطعة طويلة بالعرض", w: 0.78, d: 1.56 },
    { n: "🥩🥩 قطعة كبيرة", w: 2.2, d: 1.3 },
    { n: "🟫 قطعة مربعة سميكة", w: 1.45, d: 1.4 },
    { n: "🔪 شريحة طويلة وعريضة", w: 2.3, d: 1.02 },
  ];
  /* ترتيب القطع يختلف كل لعبة */
  const cutOf = (seed, rd) => {
    const R = rng(seed),
      o = CUTS.map((_, i) => i);
    for (let i = o.length - 1; i > 0; i--) {
      const j = (R() * (i + 1)) | 0;
      [o[i], o[j]] = [o[j], o[i]];
    }
    return o[(rd - 1) % o.length];
  };
  /* خط القطع من طرفين (زاويتين على البيضاوي) */
  const endPt = (t) => [ERX * Math.cos(t), ERZ * Math.sin(t)];
  function lineOf(T) {
    const p = endPt(T[0]),
      q = endPt(T[1]),
      a = Math.atan2(-(q[0] - p[0]), q[1] - p[1]);
    return norm(p[0] * Math.cos(a) + p[1] * Math.sin(a), a);
  }
  /* lv: 1 بيضاوي · 2 حافة غير متماثلة · 3 انحناء · 4 أعرض من جهة · 5+ معقد بتجويفات */
  function shape(seed, lv, C) {
    let best = null;
    for (let t = 0; t < 60; t++) {
      const R = rng(seed + t * 977),
        r = (a, b) => a + R() * (b - a),
        sg = () => (R() < 0.5 ? -1 : 1);
      const a2 = lv >= 2 ? r(0.05, 0.11) : r(0, 0.02),
        a3 = lv >= 2 ? r(0.03, 0.08) : r(0, 0.02),
        p2 = r(0, 6.3),
        p3 = r(0, 6.3),
        bend = lv === 3 || lv >= 5 ? sg() * r(0.16, 0.34) : 0,
        skew = lv >= 4 ? sg() * r(0.25, 0.45) : lv === 2 ? sg() * r(0.08, 0.18) : sg() * r(0, 0.05),
        notches = [];
      if (lv >= 5) for (let i = 0; i < 2; i++) notches.push({ at: r(0, 6.3), d: r(0.14, 0.26), w: r(0.14, 0.24) });
      else if (lv >= 3) notches.push({ at: r(0, 6.3), d: r(0.07, 0.13), w: r(0.16, 0.26) });
      const P = [];
      for (let i = 0; i < 96; i++) {
        const th = (i / 96) * Math.PI * 2;
        let k = 1 + a2 * Math.sin(2 * th + p2) + a3 * Math.sin(3 * th + p3) + 0.012 * Math.sin(9 * th + p2 * 3);
        notches.forEach((n) => {
          const d = Math.atan2(Math.sin(th - n.at), Math.cos(th - n.at));
          k -= n.d * Math.exp(-(d * d) / (n.w * n.w));
        });
        const c = Math.cos(th),
          s = Math.sin(th),
          x = Math.sign(c) * Math.pow(Math.abs(c), 0.88) * k;
        let z = Math.sign(s) * Math.pow(Math.abs(s), 0.88) * k * (1 + skew * x);
        z += bend * (x * x - 0.45);
        P.push([x, z]);
      }
      const xs = P.map((p) => p[0]),
        zs = P.map((p) => p[1]);
      const x0 = Math.min(...xs),
        x1 = Math.max(...xs),
        z0 = Math.min(...zs),
        z1 = Math.max(...zs);
      const hw = C ? C.w * r(0.96, 1.04) : r(1.6, 2.05),
        hd = C ? C.d * r(0.96, 1.04) : r(1.02, 1.3),
        ox = hw > 1.9 ? r(-0.18, 0.18) : r(-0.35, 0.35);
      const Q = P.map((p) => [+(ox + ((p[0] - (x0 + x1) / 2) * 2 * hw) / (x1 - x0)).toFixed(3), +((((p[1] - (z0 + z1) / 2) * 2) / (z1 - z0)) * hd).toFixed(3)]);
      const off = Math.abs(balance(Q) - ox) / hw;
      if (!best || off > best.off) best = { P: Q, off };
      if (lv < 2 || off >= (lv >= 4 ? 0.07 : 0.03)) return Q;
    }
    return best.P;
  }
  const score = (P, x, a) => {
    if (x == null) return { l: null, err: 50, pts: 0 };
    const l = leftPct(P, x, a),
      err = Math.abs(50 - l);
    return { l, err, pts: Math.round(1000 * Math.max(0, 1 - (2 * err) / 100)) };
  };
  const valid = (P, x, a) => {
    const l = leftPct(P, x, a);
    return l > MINPART && l < 100 - MINPART;
  };
  window.CUT_LOGIC = { endPt, lineOf, ERX, ERZ, rot, halfA, mid, ends, ext, norm, area, half, leftPct, balance, shape, score, valid, TRACK };

  /* ---------------- اللعبة ---------------- */
  const M$ = (p) => {
    const T = window.TFH_MONEY;
    const r = T ? T.rate("cut") : 1;
    const v = Math.round((+p || 0) * r);
    return T ? T.fmt(v) : "$" + v;
  };
  const av = (k) => (k ? "img/ui/av_" + String(k).replace(/[^a-z]/g, "") + ".webp" : "img/ui/av_blue.webp");
  const colOf = (t) => TC[t] || "#ffd25a";
  const rint = (k) => {
    try {
      const a = new Uint32Array(1);
      crypto.getRandomValues(a);
      return a[0] % k;
    } catch (e) {
      return Math.floor(Math.random() * k);
    }
  };
  const team = () => N.MODE && N.MODE.md !== "ind";
  function roster(ctx) {
    return N.SD().flatMap((t) => ctx.team(t).map((p) => ({ pid: p.pid, t, nm: p.name, av: p.av || "" })));
  }
  /* الطرف اللي ينحسب له: الثنائي في نظام الثنائيات، وإلا الفريق/اللاعب */
  const unit = (G, p) => (G.pm ? p.pr : p.t);
  const sidesOf = (G) => [...new Set(G.pl.map((p) => unit(G, p)))].sort((a, b) => a - b);
  const rounds = () => ROUNDS;
  const shuffle = (a) => {
    for (let i = a.length - 1; i > 0; i--) {
      const j = rint(i + 1);
      [a[i], a[j]] = [a[j], a[i]];
    }
    return a;
  };
  /* الفرق 2 ضد 2 (أو 2×3): كل فريق يقطع مع بعض بسكين واحد، كل واحد ماسك طرف. الفردي كل واحد لحاله */
  function makePairs(G) {
    G.pm = team() && N.SD().every((t) => G.pl.filter((p) => p.t === t).length === 2 || !G.pl.some((p) => p.t === t)) && G.pl.length >= 4 ? 1 : 0;
    G.drawn = 0;
    if (G.pm) G.pl.forEach((p) => (p.pr = p.t));
  }
  function newGame(G) {
    G.ph = "ready";
    G.gid = N.rid(6);
    G.applied = [];
    G.res = null;
  }
  /* الممثلين: لاعب واحد من كل طرف (بالفرق يتناوبون)، ويتخطى المنقطع لو زميله متصل */
  function reps(G, ctx, sides) {
    if (G.pm) return G.pl.filter((p) => sides.includes(p.pr)).map((p) => p.pid);
    return sides.map((s) => {
      const L = G.pl.filter((p) => p.t === s);
      for (let i = 0; i < L.length; i++) {
        const p = L[(G.rd - 1 + i) % L.length];
        if (ctx.online(p.pid)) return p.pid;
      }
      return L[(G.rd - 1) % L.length].pid;
    });
  }
  function startRound(G, ctx, now) {
    G.rd++;
    const nr = rounds(G),
      lv = G.rd <= nr ? G.rd : 5;
    G.cut = cutOf(G.seed, G.rd);
    G.poly = shape((G.seed + G.rd * 7919) | 0, lv, CUTS[G.cut]);
    G.ends = {};
    if (G.pm) sidesOf(G).forEach((u) => (G.ends[u] = [-Math.PI / 2, Math.PI / 2]));
    G.playing = reps(G, ctx, G.tied || sidesOf(G));
    G.S = now + T_PREV;
    G.E = G.S + T_SEL;
    G.pos = {};
    G.conf = {};
    G.cur = null;
    G.ph = "sel";
  }
  function lockRound(G, ctx, now) {
    const rows = G.playing.map((pid) => {
      const p = G.pl.find((q) => q.pid === pid),
        [x, a] = G.pos[pid] || [null, 0],
        s = score(G.poly, x, a);
      return { pid, t: p.t, u: unit(G, p), x, a, b: x == null ? 0 : +balance(G.poly, a).toFixed(4), l: s.l, err: s.err, pts: s.pts };
    });
    const min = Math.min(...rows.map((r) => r.err));
    rows.forEach((r) => (r.win = r.x != null && r.err - min < TIE ? 1 : 0));
    const seenU = {};
    rows.forEach((r) => {
      /* القطع المشترك ينحسب مرة وحدة للثنائي */
      if (!G.pm || !seenU[r.u]) {
        seenU[r.u] = 1;
        G.tot[r.u] = (G.tot[r.u] || 0) + r.pts;
        G.errs[r.u] = (G.errs[r.u] || 0) + r.err;
      }
      (G.hist[r.pid] = G.hist[r.pid] || []).push({ l: r.l, err: r.err, x: r.x, a: r.a, rd: G.rd, tb: G.rd > rounds(G) ? 1 : 0 });
    });
    G.polys = G.polys || {};
    G.polys[G.rd] = G.poly.filter((_, i) => i % 2 === 0).map((p) => [+p[0].toFixed(2), +p[1].toFixed(2)]);
    G.cur = { rows };
    G.R = now;
    G.ph = "rev";
    const W = rows.filter((r) => r.win).map((r) => G.pl.find((p) => p.pid === r.pid).nm);
    ctx.log(`🔪 الجولة ${G.rd}: ${W.length ? "الأدق " + W.join(" و") : "ما أحد قطع"}`, "act");
  }
  function finish(G, ctx, units, why) {
    G.ph = "final";
    /* الجائزة تروح لأطراف أعضاء الفايز (كل فريق/لاعب مرة وحدة) */
    const sides = [...new Set(G.pl.filter((p) => units.includes(unit(G, p))).map((p) => p.t))];
    const share = sides.length ? Math.round(PRIZE / sides.length) : 0;
    sides.forEach((s) => {
      if (ctx.add(s, share, "القطع المثالي: فوز", `cut:${G.gid}:${s}`)) G.applied.push([s, share]);
    });
    const names = (u) => G.pl.filter((p) => unit(G, p) === u).map((p) => p.nm).join(" و");
    G.res = {
      why: why || (units.length === 1 ? `${G.pm || !team() ? "" : "فريق "}${names(units[0])} ${G.pm ? "أدق ثنائي بالسكين! 🏆" : "صاحب أدق سكين! 🏆"}` : units.length ? "تعادل 🤝 تنقسم الجائزة" : "ما فيه فايز"),
      share,
      pm: G.pm,
      polys: G.polys || {},
      rows: sidesOf(G)
        .map((u) => ({
          t: u,
          tn: G.pm ? N.teamName(u) : "",
          nm: names(u),
          av: G.pl.find((p) => unit(G, p) === u).av,
          pts: G.tot[u] || 0,
          err: G.errs[u] || 0,
          win: units.includes(u) ? 1 : 0,
          m: G.pl
            .filter((p) => unit(G, p) === u)
            .map((p) => {
              const H = (G.hist[p.pid] || []).filter((h) => !h.tb);
              return { pid: p.pid, t: p.t, nm: p.nm, av: p.av, cuts: H.map((h) => ({ rd: h.rd, l: h.l == null ? null : +h.l.toFixed(1), x: h.x == null ? null : +h.x.toFixed(3), a: +(h.a || 0).toFixed(3) })), acc: H.length ? Math.max(0, +(100 - (2 * H.reduce((a, h) => a + h.err, 0)) / H.length).toFixed(1)) : 0 };
            }),
        }))
        .sort((a, b) => b.win - a.win || a.err - b.err),
    };
    ctx.log(`🔪 القطع المثالي: ${G.res.why}`, "sys");
  }
  /* بعد كشف الجولة: جولة جديدة أو فاصلة أو نهاية */
  function after(G, ctx, now) {
    const NR = rounds(G);
    if (G.rd < NR) return startRound(G, ctx, now + 200);
    let best;
    if (!G.tied) {
      const S = sidesOf(G),
        min = Math.min(...S.map((s) => G.errs[s] || 0));
      best = S.filter((s) => (G.errs[s] || 0) - min < TIE);
    } else {
      const min = Math.min(...G.cur.rows.map((r) => r.err));
      const sum = {};
      G.cur.rows.forEach((r) => (sum[r.u] = (sum[r.u] || 0) + r.err));
      const m2 = Math.min(...Object.values(sum));
      best = G.tied.filter((u) => sum[u] != null && sum[u] - m2 < TIE);
    }
    if (best.length > 1 && G.rd < NR + MAXTB) {
      G.tied = best;
      return startRound(G, ctx, now + 200);
    }
    finish(G, ctx, best);
  }

  N.reg({
    id: "cut",
    title: "القطع المثالي",
    skin: "gx-cut",
    how: "كل جولة قطعة ستيك بشكل وحجم مختلف (طويلة، عريضة، صغيرة، ضخمة). <b>في 2 ضد 2 تقطعون سوا</b>: كل واحد ماسك طرف من السكين، والقطع ينحسب لما تتفقون. <b>ارسم خط القطع بأي زاوية</b>: طولي، عرضي، أو مايل، وحرّكه ولفّه، واضغط <b>اقطع</b> قبل ما يخلص الوقت. الأقرب إلى <b>50% / 50%</b> من مساحة الستيك نفسه يفوز. <b>مع 4 أو 6 لاعبين</b> قرعة ثنائيات وثلاث قطع بأحجام مختلفة (مو منتصف الشاشة!). 5 جولات، والأدق بمجموعها يفوز بـ$300.",
    defaults: () => ({}),
    setupHTML() {
      return "";
    },
    check(ctx) {
      return roster(ctx).length < 2 ? "تحتاج لاعبين اثنين على الأقل" : "";
    },
    init() {
      const G = {};
      newGame(G);
      return G;
    },
    view(G, who, ctx) {
      const v = { ph: G.ph, gid: G.gid, rd: G.rd || 0, nr: G.pl ? rounds(G) : ROUNDS, team: team() ? 1 : 0, pm: G.pl && G.pm ? 1 : 0, drawn: G.drawn ? 1 : 0 };
      const open = G.ph === "sel",
        shown = G.ph === "rev" || G.ph === "final";
      v.pl = (G.pl || roster(ctx)).map((p) => {
        const o = { pid: p.pid, t: p.t, nm: p.nm, av: p.av, on: ctx.online(p.pid) };
        if (G.pm && p.pr != null) o.pr = p.pr;
        if (G.pl && G.playing) {
          o.pl = G.playing.includes(p.pid) ? 1 : 0;
          o.tot = G.tot[unit(G, p)] || 0;
          if (open) o.ch = G.conf[p.pid] ? 1 : 0;
        }
        return o;
      });
      if (G.pl && G.poly && (open || shown)) Object.assign(v, { cn: CUTS[G.cut].n, poly: G.poly, S: G.S, E: G.E, tb: G.rd > rounds(G) ? 1 : 0 });
      if (G.pl && shown && G.cur) Object.assign(v, { rows: G.cur.rows, R: G.R, D: G.R + T_DROP, Z: G.R + T_SPLIT, NX: G.R + T_REV });
      if (G.ph === "intro" || G.ph === "draw") v.t0 = G.t0;
      if (who.role === "player" && N.isSeat(who.side)) {
        v.me = { t: who.side };
        if (open) {
          [v.me.x, v.me.a] = G.pos[who.pid] || [null, 0]; /* موضعك أنت فقط */
          v.me.conf = G.conf[who.pid] ? 1 : 0;
          const p = G.pm && G.pl.find((q) => q.pid === who.pid);
          if (p && G.ends[p.pr]) {
            const M = G.pl.filter((q) => q.pr === p.pr);
            v.me.ends = G.ends[p.pr];
            v.me.k = M.findIndex((q) => q.pid === who.pid);
          }
        }
      }
      if (G.ph === "final") v.res = G.res;
      if (who.role === "host") {
        v.status = v.pl.map((p) => ({ pid: p.pid, sd: p.t, r: "", x: !G.pl ? "جاهز" : G.ph === "sel" ? (!p.pl ? "👀 يشاهد" : p.ch ? "🔪 قطع" : "🤔 يحدد") : `${p.tot || 0} نقطة`, ok: true, now: false }));
        v.ctl = G.ph === "ready" ? [{ c: "start", t: "▶ ابدأ" }] : G.ph === "final" ? [{ c: "redo", t: "🔁 إعادة اللعبة (تنسحب المكاسب)", ghost: true }] : [{ c: "force", t: "⏭ أنهِ اللعبة", ghost: true }];
      }
      return v;
    },
    act(G, who, a, d, ctx) {
      if (a !== "pos" && a !== "cut" && a !== "end") return "";
      if (!N.isSeat(who.side)) return 0;
      if (G.ph !== "sel" || !G.playing.includes(who.pid) || (!G.pm && G.conf[who.pid])) return 0;
      const now = ctx.now();
      if (now < G.S - 100) return a === "cut" ? "انتظر… لسا ما بدأ الوقت" : 0;
      if (now > G.E + GRACE) return a === "cut" ? "انتهى الوقت" : 0;
      if (G.pm) {
        const me = G.pl.find((p) => p.pid === who.pid),
          M = G.pl.filter((p) => p.pr === me.pr),
          T = G.ends[me.pr].slice(),
          s = +(d && d.s) || 0;
        if (s && s <= (G.seq[who.pid] || 0)) return 0;
        if (s) G.seq[who.pid] = s;
        if (a === "end") {
          const k = d && d.k === 1 ? 1 : 0,
            t = +(d && d.t);
          /* كل واحد يحرك طرفه، إلا لو زميله منقطع */
          if (!(Math.abs(t) <= 7) || (M[k] !== me && M[k] && ctx.online(M[k].pid))) return 0;
          T[k] = +t.toFixed(4);
        } else if (a !== "cut") return 0;
        const [x, an] = lineOf(T);
        const ok = valid(G.poly, x, an);
        if (a === "end") {
          G.ends[me.pr] = T;
          M.forEach((p) => delete G.conf[p.pid]); /* تغيّر الخط: لازم يتفقون من جديد */
        } else if (!ok) return "الخط ما يمر على الستيك… حرّكوه";
        if (ok) M.forEach((p) => (G.pos[p.pid] = [+x.toFixed(4), +an.toFixed(4)]));
        if (a === "cut") G.conf[who.pid] = 1;
        return true;
      }
      if (a === "end") return 0;
      const u = d && d.u;
      if (typeof u !== "number" || !(u >= -1 && u <= 1)) return 0;
      const s = +d.s || 0;
      if (s && s <= (G.seq[who.pid] || 0)) return 0;
      if (s) G.seq[who.pid] = s;
      const an = +d.a || 0;
      if (!(Math.abs(an) <= 1.5709)) return 0;
      const x = u * TRACK;
      if (!valid(G.poly, x, an)) return a === "cut" ? "الخط ما يمر على الستيك… حرّكه" : 0;
      G.pos[who.pid] = [+x.toFixed(4), +an.toFixed(4)];
      if (a === "cut") G.conf[who.pid] = 1;
      return true;
    },
    ctl(G, c, d, ctx) {
      const now = ctx.now();
      if (c === "start" && G.ph === "ready") {
        const R = roster(ctx);
        if (R.length < 2) return "تحتاج لاعبين اثنين على الأقل";
        G.pl = R.slice(0, 6);
        makePairs(G);
        G.hist = {};
        G.tot = {};
        G.errs = {};
        G.polys = {};
        G.seq = {};
        G.rd = 0;
        G.tied = null;
        G.poly = null;
        G.playing = null;
        G.cur = null;
        G.seed = 1 + rint(2e9);
        G.ph = G.drawn ? "draw" : "intro";
        G.t0 = now + (G.drawn ? T_DRAW : T_INTRO);
        ctx.log("🔪 القطع المثالي: بدأت", "sys");
        return true;
      }
      if (c === "force" && (G.ph === "sel" || G.ph === "rev" || G.ph === "intro" || G.ph === "draw")) {
        const S = sidesOf(G).filter((s) => G.errs[s] != null);
        const min = Math.min(...S.map((s) => G.errs[s]));
        finish(G, ctx, S.filter((s) => G.errs[s] - min < TIE), "الهوست أنهى اللعبة");
        return true;
      }
      if (c === "redo" && G.ph === "final") {
        (G.applied || []).forEach(([t, p]) => ctx.add(t, -p, "إعادة القطع المثالي: سحب المكاسب"));
        newGame(G);
        ctx.log("الهوست أعاد «القطع المثالي»", "sys");
        return true;
      }
      return "";
    },
    tick(G, ctx) {
      const now = ctx.now();
      if (G.ph === "draw" && now >= G.t0) {
        G.ph = "intro";
        G.t0 = now + T_INTRO;
        return true;
      }
      if (G.ph === "intro" && now >= G.t0) {
        startRound(G, ctx, now);
        return true;
      }
      if (G.ph === "sel") {
        /* الكل قطع: ما ننتظر باقي الوقت */
        if (now >= G.E + GRACE || (now >= G.S && G.playing.every((id) => G.conf[id] || (G.pm && !ctx.online(id))) && G.playing.some((id) => G.conf[id]) && (G.all || (G.all = now + 500)) <= now)) {
          G.all = 0;
          lockRound(G, ctx, now);
          return true;
        }
        return false;
      }
      if (G.ph === "rev" && now >= G.R + T_REV) {
        after(G, ctx, now);
        return true;
      }
      return false;
    },
    render(el, v, api) {
      const st = el._st || (el._st = {});
      st.v = v;
      st.api = api;
      bind(el);
      if (!v || v.ph == null) return;
      if (v.ph === "ready") {
        if (st.key !== "ready") {
          st.key = "ready";
          teardown(st);
          el.innerHTML = readyHTML(v);
        }
        return;
      }
      const key = "live|" + v.gid;
      if (st.key !== key) {
        st.key = key;
        teardown(st);
        el.innerHTML = liveHTML();
        st.ev = {};
        st.rd = 0;
        st.u = null;
        init3d(el);
        loop(el);
      }
      sync(st);
      paint(el);
    },
  });

  const sfx = (api, k) => {
    try {
      api.sfx[k] && api.sfx[k]();
    } catch (e) {}
  };
  function teardown(st) {
    st.tok = (st.tok || 0) + 1;
    if (st.g3) {
      try {
        st.g3.dispose();
      } catch (e) {}
      st.g3 = null;
    }
  }
  /* حالة الخط المحلي: تتصفّر مع كل جولة، وترجع من الهوست بعد إعادة الاتصال */
  function sync(st) {
    const v = st.v;
    if (v.ph !== "sel") return;
    if (st.rd !== v.rd) {
      st.rd = v.rd;
      st.u = null;
      st.a = 0;
      st.sent = null;
      st.done = 0;
      st.th = null;
      st.cutAt = 0;
    }
    if (v.pm) {
      if (!v.me || !v.me.ends) return;
      const k = v.me.k;
      st.k = k;
      st.T = v.me.ends.slice();
      if (st.th) Object.keys(st.th).forEach((i) => (st.T[i] = st.th[i]));
      st.done = v.me.conf || performance.now() - st.cutAt < 900 ? 1 : 0;
      const [c, a] = lineOf(st.T);
      st.u = c / TRACK;
      st.a = a;
      return;
    }
    if (v.me && st.u == null && v.me.x != null) (st.u = v.me.x / TRACK), (st.a = v.me.a || 0), (st.sent = st.u + "|" + st.a);
    if (v.me && v.me.conf) st.done = 1;
  }
  /* كل لاعب يشوف شاشته: هو والثنائي حقه بس */
  function pairView(v, me) {
    const p = v.pm && v.pl.find((q) => q.pid === me);
    if (!p) return v;
    const ids = v.pl.filter((q) => q.pr === p.pr).map((q) => q.pid);
    return Object.assign({}, v, { pl: v.pl.filter((q) => ids.includes(q.pid)), rows: v.rows && v.rows.filter((r) => ids.includes(r.pid)) });
  }
  function drawHTML(v, me) {
    const k = v.pl.length / 2;
    let h = `<div class="pc-draw"><div class="pc-dice">🎲</div><h3>قرعة الثنائيات</h3><div class="pc-spin">${v.pl.map((p, i) => `<img src="${av(p.av)}" alt="" style="animation-delay:${i * -0.35}s">`).join("")}</div><div class="pc-pairs pc-n${k}">`;
    for (let i = 0; i < k; i++) {
      const m = v.pl.filter((p) => p.pr === i);
      h += `<div class="pc-pair${m.some((p) => p.pid === me) ? " me" : ""}" style="--pc:${PCOL[i]};animation-delay:${1.8 + i * 1.2}s"><small>${PNAME[i]}</small>${m.map((p) => `<div class="pc-pm"><img src="${av(p.av)}" alt=""><b>${esc(p.nm)}</b></div>`).join('<i>🤝</i>')}</div>`;
    }
    return h + `</div></div>`;
  }
  /* رسمة صغيرة للستيك وعليها القطع الفعلي: النصين بلونين والخط بينهم */
  function mini(P, x, a, cls) {
    if (!P) return "";
    const pt = (Q) => Q.map((p) => p.map((k) => k.toFixed(2)).join(",")).join(" ");
    if (x == null) return `<svg class="pc-mini ${cls || ""}" viewBox="-2.5 -1.75 5 3.5"><polygon class="no" points="${pt(P)}"/></svg>`;
    const [e, f] = ends(x, a);
    return `<svg class="pc-mini ${cls || ""}" viewBox="-2.5 -1.75 5 3.5"><polygon class="l" points="${pt(halfA(P, x, a, 1))}"/><polygon class="r" points="${pt(halfA(P, x, a, -1))}"/><line x1="${e[0].toFixed(2)}" y1="${e[1].toFixed(2)}" x2="${f[0].toFixed(2)}" y2="${f[1].toFixed(2)}"/></svg>`;
  }
  const accOf = (l) => (l == null ? 0 : Math.max(0, 100 - 2 * Math.abs(50 - l)));
  const grade = (a) => (a >= 99 ? ["g4", "🔥 قطعة خرافية!"] : a >= 96 ? ["g3", "👏 ممتاز"] : a >= 90 ? ["g2", "👌 قريب"] : a >= 75 ? ["g1", "😅 نص نص"] : ["g0", "🙈 بعيد"]);
  /* شاشة النتائج النهائية: كل طرف بعمود، وقطعاته الفعلية مرسومة، ودقته بشكل واضح */
  function boardHTML(v, me) {
    const R = v.res,
      n = R.rows.length,
      col = (r) => colOf(r.t),
      acc = (r) => r.m.reduce((a, p) => a + p.acc, 0) / Math.max(1, r.m.length),
      win = R.rows.filter((r) => r.win);
    const one = (c) => `<div class="pc-shot ${c.l == null ? "g0" : grade(accOf(c.l))[0]}">${mini(R.polys[c.rd], c.x, c.a)}<b dir="ltr">${c.l == null ? "ما قطع" : fx1(accOf(c.l)) + "%"}</b><small dir="ltr">${c.l == null ? "" : fx1(c.l) + " / " + fx1(100 - c.l)}</small></div>`;
    return `<div class="pc-board"><h3 class="pc-bt">🔪 النتيجة النهائية</h3><div class="pc-split pc-n${Math.min(3, n)}">${R.rows
      .map(
        (r, i) => `<section class="pc-side${r.win ? " win" : " lose"}" style="--pc:${col(r)};animation-delay:${i * 0.25}s">
<header><span class="pc-rk">${r.win ? "👑" : i + 1}</span>${R.pm ? `<small>${esc(r.tn || "")}</small>` : ""}<div class="pc-ring" style="--a:${acc(r).toFixed(1)}"><b dir="ltr">${acc(r).toFixed(1)}%</b><small>الدقة</small></div></header>
${r.m.map((p) => `<div class="pc-man${p.pid === me ? " me" : ""}"><div class="pc-who"><img src="${av(p.av)}" alt=""><b>${esc(p.nm)}</b>${r.m.length > 1 ? `<i dir="ltr">${p.acc}%</i>` : ""}</div><div class="pc-shots">${p.cuts.map(one).join("")}</div></div>`).join("")}</section>`,
      )
      .join("")}</div>
<div class="pc-crowned" style="animation-delay:${n * 0.25 + 0.6}s">${win.length ? "🏆 " : ""}${esc(R.why)}${R.share ? `<small>+${esc(M$(R.share))} ${win.length === 1 && !win[0].m.every((p) => p.t === win[0].m[0].t) ? "لكل لاعب" : ""}</small>` : ""}</div></div>`;
  }
  const mine = (st) => {
    const v = st.v;
    return !!(v.me && v.ph === "sel" && v.pl.some((p) => p.pid === st.api.me && p.pl));
  };

  /* ---------------- الواجهات ---------------- */
  function readyHTML(v) {
    return `<div class="pc pc-ready"><div class="pc-pill">تفهمني</div><h2 class="pc-title">🔪 القطع المثالي 🔪</h2>
<div class="pc-cover"><img src="img/cv_cut.webp" alt=""></div>
<ul class="pc-rules"><li>🥩 كل جولة ستيك بشكل مختلف… ارسم خط القطع بأي زاوية وثبّته</li><li>⚖️ الأقرب إلى 50% / 50% من مساحة الستيك يفوز (مو منتصف الشاشة!)</li><li>👥 4 لاعبين أو 6: قرعة ثنائيات، وثلاث قطع بأحجام مختلفة، وكل ثنائي بشاشته</li><li>⏱ 13 ثانية للجولة · 5 جولات</li><li>🏆 الأدق بمجموع الجولات يفوز ${M$(PRIZE)}${v.team ? " · يقطع واحد من كل فريق بالتناوب" : ""}</li></ul>
<div class="pc-ros">${v.pl.map((p) => `<div class="pc-p" style="--tc:${colOf(p.t)}"><img src="${av(p.av)}" alt=""><b>${esc(p.nm)}</b></div>`).join("")}</div>
<p class="pc-muted">بانتظار بداية الهوست…</p></div>`;
  }
  function liveHTML() {
    return `<div class="pc pc-live">
<div class="pc-stage"><canvas class="pc-cv" aria-label="طاولة الستيك"></canvas>
 <div class="pc-top"><div class="pc-chip"><small>الجولة</small><b data-pc="rd" dir="ltr">1</b></div><div class="pc-name">🔪 القطع المثالي</div><div class="pc-chip"><small>الوقت</small><b data-pc="time" dir="ltr">--</b></div></div>
 <div class="pc-pct" data-pc="pct" dir="ltr" hidden></div>
 <div class="pc-ends" data-pc="ends" dir="ltr" hidden></div>
 <div class="pc-msg" data-pc="msg"></div>
 <div class="pc-big" data-pc="big" hidden></div>
 <div class="pc-load" data-pc="load">⏳ جاري تجهيز الطاولة…</div>
</div>
<div class="pc-panel" data-pc="panel"></div>
<div class="pc-ros" data-pc="ros"></div>
<div class="pc-ov" data-pc="ov" hidden></div></div>`;
  }
  const fx1 = (n) => n.toFixed(1);
  function paint(el) {
    const st = el._st,
      v = st.v,
      api = st.api;
    const q = (k) => el.querySelector(`[data-pc="${k}"]`);
    const me = v.pl.find((p) => p.pid === api.me);
    const pv = pairView(v, api.me);
    const rd = q("rd");
    if (rd) rd.textContent = v.tb ? "فاصلة" : `${Math.max(1, Math.min(v.rd, v.nr))} / ${v.nr}`;
    el.querySelector(".pc-live")?.classList.toggle("pc-done", !!(v.ph === "final" && v.res));
    const panel = q("panel");
    if (panel) {
      let h = "";
      if (v.ph === "draw") h = `<div class="pc-info">🎲 نسحب القرعة… كل اثنين فريق</div>`;
      else if (v.ph === "intro" && v.pm) {
        const mate = me && v.pl.find((p) => p.pr === me.pr && p.pid !== me.pid);
        h = `<div class="pc-info">${mate ? `🤝 تقطع مع <b>${esc(mate.nm)}</b>: ` : ""}سكين واحد، كل واحد ماسك طرف. حرّكوا الطرفين واضغطوا <b>اقطع</b> سوا.</div>`;
      } else if (v.ph === "intro") h = `<div class="pc-info">🥩 اقطع الستيك إلى <b>نصفين متساويين</b>. ارسم الخط على الستيك بأي زاوية، ثم اضغط <b>اقطع</b></div>`;
      else if (v.ph === "sel") {
        if (mine(st) && v.pm) {
          const mate = mateOf(st),
            mc = v.pl.find((p) => p.pid === (mate || {}).pid);
          h = `<div class="pc-info">🤝 أنت ماسك طرف، و<b>${esc(mate ? mate.nm : "")}</b> الطرف الثاني${mc && mc.ch ? " · <b>هو جاهز ✓</b>" : ""}</div>
<div class="pc-ctl" dir="ltr"><button type="button" class="pc-nudge" data-me="-1" aria-label="لف طرفك">↺</button><button type="button" class="pc-cut" data-pc="cut">${st.done ? "✓ جاهز… ننتظر زميلك" : "🔪 اقطع"}</button><button type="button" class="pc-nudge" data-me="1" aria-label="لف طرفك">↻</button></div>`;
        } else if (mine(st)) {
          h = st.done
            ? `<div class="pc-info">🔪 ثبّتّ القطع… ننتظر الباقين</div>`
            : `<div class="pc-dirs"><button type="button" data-a="0"><i>|</i>طولي</button><button type="button" data-a="90"><i>—</i>عرضي</button><button type="button" data-a="-45"><i>╲</i>مايل</button><button type="button" data-a="45"><i>╱</i>مايل</button></div>
<div class="pc-ctl" dir="ltr"><button type="button" class="pc-nudge" data-d="-1" aria-label="حرّك الخط">◀</button><label><input type="range" class="pc-range" min="-1000" max="1000" step="1" aria-label="موضع القطع"><small>المكان</small></label><button type="button" class="pc-nudge" data-d="1" aria-label="حرّك الخط">▶</button></div>
<div class="pc-ctl" dir="ltr"><button type="button" class="pc-nudge" data-r="-1" aria-label="لف الخط">↺</button><label><input type="range" class="pc-range pc-ang" min="-900" max="900" step="1" aria-label="زاوية القطع"><small>الزاوية <b data-pc="deg">0°</b></small></label><button type="button" class="pc-nudge" data-r="1" aria-label="لف الخط">↻</button></div>
<button type="button" class="pc-cut" data-pc="cut">🔪 اقطع</button>`;
        } else h = `<div class="pc-info">👀 ${v.me ? "زميلك يقطع هالجولة… تابع" : "اللاعبين يحددون القطع…"}</div>`;
      } else if ((v.ph === "rev" || v.ph === "final") && v.rows) {
        const rows = [...pv.rows].sort((a, b) => a.err - b.err).filter((r, i, L) => !v.pm || L.findIndex((q) => q.u === r.u) === i);
        h = `<div class="pc-cards${api.now() < v.Z + 900 ? " hide" : ""}">${rows
          .map((r, i) => {
            const p = v.pl.find((x) => x.pid === r.pid) || {},
              ac = accOf(r.l),
              gr = r.x == null ? ["g0", "ما قطع"] : grade(ac);
            return `<div class="pc-res ${gr[0]}${r.win ? " win" : ""}${r.pid === api.me ? " me" : ""}" style="--tc:${colOf(r.t)};animation-delay:${i * 0.12}s"><span class="pc-rk">${r.win ? "🏆" : i + 1}</span>${mini(v.poly, r.x, r.a)}<div class="pc-rt"><b>${esc(v.pm ? v.pl.filter((x) => x.pr === p.pr).map((x) => x.nm).join(" و") : p.nm || "")}</b><small>${gr[1]}</small></div><div class="pc-rn"><b dir="ltr">${r.x == null ? "0%" : fx1(ac) + "%"}</b><small dir="ltr">${r.x == null ? "—" : fx1(r.l) + " / " + fx1(100 - r.l)}</small></div></div>`;
          })
          .join("")}</div>`;
      }
      const key = h + "|" + v.ph + "|" + v.rd;
      if (panel._h !== key) {
        panel._h = key;
        panel.innerHTML = h;
      }
      const co = panel.querySelector("[data-me]");
      if (co) {
        const open = api.now() >= v.S;
        panel.querySelectorAll("button").forEach((b) => (b.disabled = !open));
        const cut = panel.querySelector(".pc-cut");
        cut.disabled = !open || !!st.done || !v.poly || !valid(v.poly, curC(st), st.a || 0);
      }
      const rg = panel.querySelector(".pc-range");
      if (rg) {
        const open = api.now() >= v.S;
        panel.querySelectorAll("input,button").forEach((b) => (b.disabled = !open));
        const cut = panel.querySelector(".pc-cut");
        if (cut) cut.disabled = !open || st.u == null;
        knobs(el);
      }
    }
    const ros = q("ros");
    if (ros) {
      const h = pv.pl
        .map((p) => {
          const tag = v.ph === "sel" ? (!p.pl ? "👀" : p.ch ? "🔪" : "🤔") : `${p.tot || 0}`;
          return `<div class="pc-p${p.pid === api.me ? " me" : ""}${p.on === false ? " off" : ""}" style="--tc:${colOf(p.t)}"><img src="${av(p.av)}" alt=""><b>${esc(p.nm)}</b><i>${tag}</i></div>`;
        })
        .join("");
      if (ros._h !== h) {
        ros._h = h;
        ros.innerHTML = h;
      }
    }
    const ov = q("ov");
    if (ov) {
      let h = "";
      if (v.ph === "draw") h = drawHTML(v, api.me);
      else if (v.ph === "final" && v.res) h = boardHTML(v, api.me);
      if (ov._h !== h) {
        ov._h = h;
        ov.innerHTML = h;
        ov.hidden = !h;
        if (h) sfx(api, v.ph === "draw" ? "reveal" : v.res.rows.some((r) => r.win && me && r.t === (v.res.pm ? me.pr : me.t)) ? "win" : "fanfare");
      }
    }
  }
  /* العداد والرسائل والأصوات */
  function hud(el, now) {
    const st = el._st,
      v = st.v,
      api = st.api;
    const q = (k) => el.querySelector(`[data-pc="${k}"]`);
    const ev = st.ev;
    const once = (k, f) => {
      if (!ev[k]) {
        ev[k] = 1;
        f();
      }
    };
    let t = "--",
      m = "",
      b = "",
      pct = "",
      warn = false;
    if (v.ph === "draw") {
      m = "";
      (v.pl.length / 2 > 2 ? [0, 1, 2] : [0, 1]).forEach((i) => now >= v.t0 - T_DRAW + 1800 + i * 1200 && once("dr" + i, () => sfx(api, "pick")));
    } else if (v.ph === "intro") {
      const s = Math.ceil((v.t0 - now) / 1000);
      b = s > 0 ? String(s) : "";
      m = "استعد… السكاكين جاهزة";
      if (s > 0 && s <= 3) once("c" + s, () => sfx(api, "count"));
    } else if (v.ph === "sel") {
      if (now < v.S) {
        m = v.tb ? "⚔️ جولة فاصلة!" : v.cn || "👀 شوف شكل القطعة…";
        t = String(T_SEL / 1000);
      } else {
        const left = Math.max(0, v.E - now);
        t = (left / 1000).toFixed(1);
        warn = left <= 2500;
        m = mine(st) && v.pm ? (st.done ? "🔒 بانتظار زميلك" : "✋ اسحب حول القطعة وحرّك طرفك") : mine(st) ? (st.done ? "🔒 تم" : st.u == null ? "👆 ارسم خط القطع على الستيك بأي اتجاه" : "حرّكه، أو اسحب طرفه تلفّه") : "⏳ لحظة القطع";
        const k = "s" + v.rd;
        once(k, () => {
          sfx(api, "go");
          paint(el);
        });
        const sec = Math.ceil(left / 1000);
        if (left <= 3000 && sec > 0) once(k + "t" + sec, () => sfx(api, "tick"));
        /* قرب الوقت ينتهي: أرسل آخر موضع */
        if (left < 250) flush(st, true);
      }
    } else if (v.rows) {
      t = "0.0";
      const r = shownRow(v, api.me);
      if (now < v.D) m = "🔒 كشف خطوط القطع…";
      else if (now < v.Z) m = "🔪 قطع!";
      else m = "✨ الخط الذهبي = النص المثالي لنفس زاويتك";
      if (r && r.x != null && now >= v.Z) {
        const gr = grade(accOf(r.l)),
          big = r.l >= 50;
        pct = `<div class="pc-h ${big ? "hi" : "lo"}" data-h="1"><b>${fx1(r.l)}%</b></div><div class="pc-h ${big ? "lo" : "hi"}" data-h="-1"><b>${fx1(100 - r.l)}%</b></div><div class="pc-gr ${gr[0]}" dir="rtl"><small>${r.pid === api.me ? "دقتك" : "دقة " + esc((v.pl.find((p) => p.pid === r.pid) || {}).nm || "")}</small><b dir="ltr">${fx1(accOf(r.l))}%</b><i>${gr[1]}</i></div>`;
      }
      once("r" + v.R, () => sfx(api, "reveal"));
      if (now >= v.D + 250) once("d" + v.R, () => sfx(api, "land"));
      if (now >= v.Z) once("z" + v.R, () => {
        const me = v.rows.find((x) => x.pid === api.me);
        if (me) sfx(api, me.win ? "ok" : "lose");
        paint(el);
      });
      if (now >= v.Z + 900) once("y" + v.R, () => ((el.querySelector(".pc-panel")._h = ""), paint(el)));
    }
    const ends_ = q("ends");
    if (ends_) {
      const on = v.ph === "sel" && v.pm && mine(st) && st.T;
      ends_.hidden = !on;
      if (on) {
        const me = v.pl.find((p) => p.pid === api.me),
          M = v.pl.filter((p) => p.pr === me.pr),
          h = M.map((p, i) => `<div class="pc-end${p.pid === api.me ? " me" : ""}" data-k="${i}"><img src="${av(p.av)}" alt=""><small dir="rtl">${p.pid === api.me ? "أنت" : esc(p.nm)}</small></div>`).join("");
        if (ends_._h !== h) (ends_._h = h), (ends_.innerHTML = h);
        ends_.querySelectorAll(".pc-end").forEach((e) => {
          const pt = endPt(st.T[+e.dataset.k]),
            sc = toScr(el, pt[0], pt[1]);
          sc && (e.style.transform = `translate(${sc[0].toFixed(0)}px,${sc[1].toFixed(0)}px) translate(-50%,-50%)`);
        });
      }
    }
    const tm = q("time"),
      msg = q("msg"),
      big = q("big"),
      pc = q("pct");
    if (tm) {
      if (tm.textContent !== t) tm.textContent = t;
      tm.parentElement.classList.toggle("warn", warn);
    }
    if (msg && msg.textContent !== m) {
      msg.textContent = m;
      msg.hidden = !m;
    }
    if (big) {
      big.hidden = !b;
      if (b && big.textContent !== b) big.textContent = b;
    }
    if (pc && pc._h !== pct) {
      pc._h = pct;
      pc.innerHTML = pct;
      pc.hidden = !pct;
    }
    /* كل نسبة فوق نصها بالضبط */
    if (pc && pct) {
      const r = shownRow(v, api.me);
      const at = [];
      pc.querySelectorAll(".pc-h").forEach((e, i) => {
        const sd = +e.dataset.h,
          c = mid(halfA(v.poly, r.x, r.a, sd)),
          k = 0.42 * sd,
          p = toScr(el, c[0] - Math.cos(r.a) * k, c[1] - Math.sin(r.a) * k);
        p && (at[i] = [e, p, e.offsetWidth, e.offsetHeight]);
      });
      /* ما يتراكبون: لو قريبين نباعدهم */
      if (at[0] && at[1]) {
        const dx = at[1][1][0] - at[0][1][0],
          dy = at[1][1][1] - at[0][1][1],
          wx = (at[0][2] + at[1][2]) / 2 + 8 - Math.abs(dx),
          wy = (at[0][3] + at[1][3]) / 2 + 8 - Math.abs(dy);
        if (wx > 0 && wy > 0) {
          const i = wx < wy * 1.6 ? 0 : 1,
            k = ((i ? wy : wx) / 2) * ((i ? dy : dx) < 0 ? -1 : 1);
          (at[0][1][i] -= k), (at[1][1][i] += k);
        }
        at.forEach(([e, p]) => (e.style.transform = `translate(${p[0].toFixed(0)}px,${p[1].toFixed(0)}px) translate(-50%,-50%)`));
      }
    }
  }

  /* ---------------- التحكم ---------------- */
  let seq = 0;
  const nextSeq = () => (seq = Math.max(seq + 1, Date.now() % 1e9));
  function flush(st, force) {
    const v = st.v;
    if (v.pm) {
      if (!mine(st) || !st.dirty || st.api.now() < v.S) return;
      const t = performance.now();
      if (!force && t - (st.tSend || 0) < 160) return;
      st.tSend = t;
      Object.keys(st.dirty).forEach((i) => st.api.send("end", { k: +i, t: st.T[i], s: nextSeq() }));
      st.dirty = null;
      return;
    }
    const k = st.u + "|" + st.a;
    if (!mine(st) || st.done || st.u == null || k === st.sent) return;
    const t = performance.now();
    if (!force && t - (st.tSend || 0) < 220) return;
    if (st.api.now() < v.S) return;
    st.tSend = t;
    st.sent = k;
    st.api.send("pos", { u: st.u, a: st.a, s: nextSeq() });
  }
  const shownRow = (v, me) => v.rows.find((r) => r.pid === me && r.x != null) || [...v.rows].sort((a, b) => a.err - b.err)[0];
  /* نقطة على الطاولة ↔ نقطة على الشاشة (وللرسم المسطّح نفس الشي) */
  const flat = (cv) => Math.min(cv.clientWidth / 6, cv.clientHeight / 4.4);
  function toScr(el, x, z) {
    const st = el._st,
      cv = el.querySelector(".pc-cv");
    if (st.g3) return st.g3.project(x, z);
    return cv && [cv.clientWidth / 2 + x * flat(cv), cv.clientHeight / 2 + z * flat(cv)];
  }
  function toTab(el, e) {
    const st = el._st,
      cv = el.querySelector(".pc-cv"),
      r = cv.getBoundingClientRect(),
      px = e.clientX - r.left,
      py = e.clientY - r.top;
    if (st.g3) return st.g3.pick(px, py);
    return [(px - r.width / 2) / flat(cv), (py - r.height / 2) / flat(cv)];
  }
  function knobs(el) {
    const st = el._st,
      rg = el.querySelector(".pc-range:not(.pc-ang)"),
      an = el.querySelector(".pc-ang"),
      c = el.querySelector(".pc-cut"),
      dg = el.querySelector('[data-pc="deg"]'),
      deg = ((st.a || 0) * 180) / Math.PI;
    if (rg) rg.value = st.u == null ? 0 : Math.round(st.u * 1000);
    if (an) an.value = Math.round(deg * 10);
    if (dg) dg.textContent = Math.round(deg) + "°";
    if (c) c.disabled = st.u == null || st.api.now() < st.v.S;
    el.querySelectorAll(".pc-dirs button").forEach((b) => b.classList.toggle("on", st.u != null && Math.abs(Math.abs(+b.dataset.a) === 90 ? 90 - Math.abs(deg) : +b.dataset.a - deg) < 3));
  }
  /* الخط: المكان (وحدات الطاولة) والزاوية بأي قيمة */
  function setL(el, c, a) {
    const st = el._st;
    if (!mine(st) || st.done || st.api.now() < st.v.S) return;
    [c, a] = norm(c, a);
    st.u = +(c / TRACK).toFixed(4);
    st.a = +a.toFixed(4);
    knobs(el);
    flush(st);
  }
  const curC = (st) => (st.u || 0) * TRACK;
  const mateOf = (st) => st.v.pl.find((p) => p.pr === (st.v.pl.find((q) => q.pid === st.api.me) || {}).pr && p.pid !== st.api.me);
  /* القطع المشترك: أحرك طرفي (وطرف زميلي لو انقطع) */
  function setEnd(el, k, t) {
    const st = el._st;
    if (!mine(st) || !st.T || st.api.now() < st.v.S) return;
    const mate = mateOf(st);
    if (k !== st.k && mate && mate.on !== false) return;
    t = +Math.atan2(Math.sin(t), Math.cos(t)).toFixed(4);
    (st.th = st.th || {})[k] = t;
    (st.dirty = st.dirty || {})[k] = 1;
    st.T[k] = t;
    st.done = 0;
    st.cutAt = 0;
    const [c, a] = lineOf(st.T);
    st.u = c / TRACK;
    st.a = a;
    flush(st);
  }
  const nudge = (el, d) => el._st.T && setEnd(el, el._st.k, el._st.T[el._st.k] + d);
  /* أي طرف أسحب من هالنقطة */
  const endAt = (st, p) => {
    const mate = mateOf(st);
    if (!mate || mate.on !== false) return st.k;
    const d = st.T.map((t) => Math.hypot(endPt(t)[0] - p[0], endPt(t)[1] - p[1]));
    return d[0] < d[1] ? 0 : 1;
  };
  const toEnd = (p) => Math.atan2(p[1] / ERZ, p[0] / ERX);
  /* لفّ الخط حول نص الستيك (مو نص الطاولة)، فيبقى على القطعة */
  function turn(el, a) {
    const st = el._st,
      P = st.v.poly;
    if (!P) return;
    const o = mid(P),
      a0 = st.a || 0,
      off = st.u == null ? 0 : curC(st) - (o[0] * Math.cos(a0) + o[1] * Math.sin(a0));
    setL(el, o[0] * Math.cos(a) + o[1] * Math.sin(a) + off, a);
  }
  function doCut(el) {
    const st = el._st;
    if (st.v.pm && mine(st) && !st.done && st.T && st.api.now() >= st.v.S && valid(st.v.poly, curC(st), st.a)) {
      flush(st, true);
      st.done = 1;
      st.cutAt = performance.now();
      st.api.send("cut", { s: nextSeq() });
      sfx(st.api, "pick");
      paint(el);
      return;
    }
    if (!mine(st) || st.done || st.u == null || st.api.now() < st.v.S) return;
    const P = st.v.poly;
    if (!valid(P, curC(st), st.a)) {
      const m = el.querySelector(".pc-cut");
      if (m) {
        m.textContent = "⚠️ الخط برّا الستيك… حرّكه";
        setTimeout(() => (m.textContent = "🔪 اقطع"), 1300);
      }
      return;
    }
    st.done = 1;
    st.sent = st.u + "|" + st.a;
    st.api.send("cut", { u: st.u, a: st.a, s: nextSeq() });
    sfx(st.api, "pick");
    paint(el);
  }
  function bind(el) {
    if (el._pcB) return;
    el._pcB = 1;
    const st = el._st,
      RAD = Math.PI / 180;
    el.addEventListener("input", (e) => {
      if (e.target.classList.contains("pc-ang")) turn(el, (e.target.value / 10) * RAD);
      else if (e.target.classList.contains("pc-range")) setL(el, (e.target.value / 1000) * TRACK, st.a || 0);
    });
    el.addEventListener("change", (e) => {
      if (e.target.classList.contains("pc-range")) flush(st, true);
    });
    el.addEventListener("click", (e) => {
      const m = e.target.closest("[data-me]");
      if (m && !m.disabled) nudge(el, +m.dataset.me * 3 * RAD);
      const n = e.target.closest(".pc-nudge:not([data-me])");
      if (n && !n.disabled) n.dataset.r ? turn(el, (st.a || 0) + +n.dataset.r * RAD) : setL(el, curC(st) + +n.dataset.d * 0.015, st.a || 0);
      const d = e.target.closest(".pc-dirs button");
      if (d && !d.disabled) turn(el, +d.dataset.a * RAD), sfx(st.api, "tap");
      const c = e.target.closest(".pc-cut");
      if (c && !c.disabled) doCut(el);
    });
    /* على الطاولة: ارسم خط جديد بأي اتجاه، أو اسحب طرف الخط تلفّه، أو اسحبه من نصه تحرّكه. وبإصبعين تلفّه */
    let drag = null,
      two = null;
    const pts = new Map();
    const through = (p, q) => {
      const dx = q[0] - p[0],
        dz = q[1] - p[1];
      if (Math.hypot(dx, dz) < 0.35) return;
      const a = Math.atan2(-dx, dz);
      setL(el, p[0] * Math.cos(a) + p[1] * Math.sin(a), a);
    };
    el.addEventListener("pointerdown", (e) => {
      const cv = e.target.closest(".pc-cv");
      if (!cv || !mine(st) || (st.done && !st.v.pm) || st.api.now() < st.v.S) return;
      e.preventDefault();
      const p = toTab(el, e);
      if (!p) return;
      if (st.v.pm) {
        if (!st.T) return;
        try {
          cv.setPointerCapture(e.pointerId);
        } catch (x) {}
        drag = { id: e.pointerId, k: "co", i: endAt(st, p) };
        setEnd(el, drag.i, toEnd(p));
        return;
      }
      try {
        cv.setPointerCapture(e.pointerId);
      } catch (x) {}
      pts.set(e.pointerId, [e.clientX, e.clientY]);
      if (pts.size === 2) {
        const [A, B] = [...pts.values()];
        two = { a: Math.atan2(B[1] - A[1], B[0] - A[0]), s: st.a || 0 };
        drag = null;
        return;
      }
      drag = { id: e.pointerId, k: "new", p };
      if (st.u != null) {
        const c = curC(st),
          a = st.a || 0,
          E = ends(c, a),
          d = E.map((q) => Math.hypot(q[0] - p[0], q[1] - p[1])),
          i = d[0] < d[1] ? 0 : 1,
          off = p[0] * Math.cos(a) + p[1] * Math.sin(a) - c;
        if (d[i] < 0.62) drag = { id: e.pointerId, k: "end", o: E[1 - i] };
        else if (Math.abs(off) < 0.42) drag = { id: e.pointerId, k: "mv", off };
      }
    });
    el.addEventListener("pointermove", (e) => {
      if (pts.has(e.pointerId)) pts.set(e.pointerId, [e.clientX, e.clientY]);
      if (two && pts.size >= 2) {
        const [A, B] = [...pts.values()];
        return turn(el, two.s + Math.atan2(B[1] - A[1], B[0] - A[0]) - two.a);
      }
      if (!drag || e.pointerId !== drag.id) return;
      const p = toTab(el, e);
      if (!p) return;
      if (drag.k === "co") setEnd(el, drag.i, toEnd(p));
      else if (drag.k === "new") through(drag.p, p);
      else if (drag.k === "end") through(drag.o, p);
      else setL(el, p[0] * Math.cos(st.a) + p[1] * Math.sin(st.a) - drag.off, st.a);
    });
    const up = (e) => {
      pts.delete(e.pointerId);
      if (pts.size < 2) two = null;
      if (!drag || e.pointerId !== drag.id) return;
      drag = null;
      flush(st, true);
    };
    el.addEventListener("pointerup", up);
    el.addEventListener("pointercancel", up);
    el.addEventListener(
      "wheel",
      (e) => {
        if (!e.target.closest(".pc-cv") || !mine(st)) return;
        e.preventDefault();
        if (st.v.pm) return nudge(el, Math.sign(e.deltaY) * 3 * RAD);
        if (st.done) return;
        turn(el, (st.a || 0) + Math.sign(e.deltaY) * (e.shiftKey ? 0.5 : 2.5) * RAD);
      },
      { passive: false },
    );
    const kd = (e) => {
      if (!el.isConnected) {
        document.removeEventListener("keydown", kd);
        return;
      }
      if (!st.v || !mine(st) || /^(TEXTAREA)$/.test(e.target.tagName) || (e.target.tagName === "INPUT" && e.target.type !== "range")) return;
      const k = e.code,
        f = e.shiftKey ? 0.25 : 1;
      if (st.v.pm && /^(Arrow|Key[ADQE])/.test(k)) {
        e.preventDefault();
        nudge(el, (/Left|KeyA|KeyQ|Down/.test(k) ? -1 : 1) * 3 * f * RAD);
      } else if (k === "ArrowLeft" || k === "KeyA" || k === "ArrowRight" || k === "KeyD") {
        e.preventDefault();
        setL(el, curC(st) + (k === "ArrowLeft" || k === "KeyA" ? -1 : 1) * 0.03 * f, st.a || 0);
      } else if (k === "ArrowUp" || k === "KeyE" || k === "ArrowDown" || k === "KeyQ") {
        e.preventDefault();
        turn(el, (st.a || 0) + (k === "ArrowUp" || k === "KeyE" ? 1 : -1) * 2 * f * RAD);
      } else if (k === "Enter" || k === "Space") {
        e.preventDefault();
        !e.repeat && doCut(el);
      }
    };
    document.addEventListener("keydown", kd);
  }

  /* ---------------- المشهد ---------------- */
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
  /* العداد يشتغل حتى لو المشهد ثلاثي الأبعاد ما اشتغل */
  function loop(el) {
    const st = el._st,
      tok = st.tok;
    let last = performance.now();
    const fr = () => {
      if (st.tok !== tok || !el.isConnected) {
        if (!el.isConnected) teardown(st);
        return;
      }
      requestAnimationFrame(fr);
      const pn = performance.now(),
        dt = Math.min(0.1, (pn - last) / 1000);
      last = pn;
      const now = st.api.now();
      hud(el, now);
      flush(st);
      if (st.g3) st.g3.update(pairView(st.v, st.api.me), { now, dt, me: st.api.me, u: mine(st) ? st.u : null, a: st.a || 0, done: st.done, ends: st.v.pm && mine(st) && st.T ? { T: st.T, ids: st.v.pl.filter((p) => p.pr === (st.v.pl.find((q) => q.pid === st.api.me) || {}).pr).map((p) => p.pid) } : null, colOf });
      else if (st.no3d) draw2d(el, now);
    };
    requestAnimationFrame(fr);
  }
  /* بديل بسيط للأجهزة بدون WebGL: نفس الحساب برسم مسطّح */
  function draw2d(el, now) {
    const st = el._st,
      v = st.v,
      cv = el.querySelector(".pc-cv");
    if (!cv) return;
    const w = (cv.width = cv.clientWidth),
      h = (cv.height = cv.clientHeight),
      x = cv.getContext("2d");
    if (!x || !v.poly) return;
    const s = Math.min(w / 6, h / 4.4),
      X = (a) => w / 2 + a * s,
      Y = (a) => h / 2 + a * s;
    x.fillStyle = "#8c2a1e";
    x.beginPath();
    v.poly.forEach((p, i) => (i ? x.lineTo(X(p[0]), Y(p[1])) : x.moveTo(X(p[0]), Y(p[1]))));
    x.fill();
    const line = (c, a, col) => {
      const [p, q] = ends(c, a || 0);
      x.strokeStyle = col;
      x.lineWidth = 3;
      x.beginPath();
      x.moveTo(X(p[0]), Y(p[1]));
      x.lineTo(X(q[0]), Y(q[1]));
      x.stroke();
    };
    if (v.ph === "sel" && mine(st) && st.u != null) line(st.u * TRACK, st.a, "#ffd23a");
    if (v.rows && now >= v.R) {
      v.rows.forEach((r) => r.x != null && line(r.x, r.a, colOf(r.t)));
      const r = shownRow(v, st.api.me);
      if (now >= v.Z && r.x != null) line(r.b, r.a, "#ffd23a");
    }
  }
  async function init3d(el) {
    const st = el._st;
    const tok = st.tok;
    const ld = el.querySelector('[data-pc="load"]');
    st.no3d = 0;
    try {
      const t = document.createElement("canvas");
      const gl = t.getContext("webgl2") || t.getContext("webgl");
      gl && gl.getExtension("WEBGL_lose_context")?.loseContext();
      if (!gl) throw new Error("webgl");
      const V = "?v=" + (window.TFM_BUILD || "1");
      if (!window.THREE) await loadScript(THREE_URLS[0]).catch(() => loadScript(THREE_URLS[1]));
      if (!window.TFM_CHAR) await loadScript("js/char3d.js" + V);
      if (!window.TFM_CINE) await loadScript("js/cine3d.js" + V);
      await loadScript("js/cut3d.js" + V);
      if (st.tok !== tok || !el.isConnected) return;
      st.g3 = window.CUT3D.create(window.THREE, el.querySelector(".pc-cv"), { logic: window.CUT_LOGIC });
      if (ld) ld.hidden = true;
    } catch (e) {
      console.warn("cut3d", e);
      st.no3d = 1;
      if (ld) ld.hidden = true;
    }
  }
})();
