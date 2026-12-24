/* =====================================================================
   القطع المثالي 🔪 — اقطع الستيك نصفين متساويين
   كل جولة قطعة ستيك بشكل مختلف. حرّك خط القطع يمين ويسار وثبّته، والأقرب لـ 50% / 50%
   بمساحة الستيك الفعلية (مو منتصف الشاشة) يفوز. 5 جولات، 8 ثواني للجولة.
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
    T_SEL = 8000,
    GRACE = 350,
    T_DROP = 900, /* بعد الكشف: الخطوط ثم السكين */
    T_SPLIT = 1300,
    T_REV = 5200,
    TIE = 0.1,
    TRACK = 2.5, /* مدى خط القطع بوحدات الطاولة، ثابت عشان ما يلمّح لمكان الستيك */
    MINPART = 0.5,
    T_DRAW = 7000,
    PR = 3, /* جولات نظام الثنائيات: قطعة صغيرة ووسط وكبيرة */
    SIZES = [0.64, 0.82, 1],
    SIZEN = ["القطعة الصغيرة 🥩", "القطعة الوسط 🥩🥩", "القطعة الكبيرة 🥩🥩🥩"],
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
  const leftPct = (P, c) => (100 * area(half(P, c, 1))) / area(P);
  function balance(P) {
    let a = -9,
      b = 9;
    for (let i = 0; i < 40; i++) {
      const m = (a + b) / 2;
      if (leftPct(P, m) < 50) a = m;
      else b = m;
    }
    return (a + b) / 2;
  }
  /* lv: 1 بيضاوي · 2 حافة غير متماثلة · 3 انحناء · 4 أعرض من جهة · 5+ معقد بتجويفات */
  function shape(seed, lv) {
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
      const hw = r(1.6, 2.05),
        hd = r(1.02, 1.3),
        ox = r(-0.35, 0.35);
      const Q = P.map((p) => [+(ox + ((p[0] - (x0 + x1) / 2) * 2 * hw) / (x1 - x0)).toFixed(3), +((((p[1] - (z0 + z1) / 2) * 2) / (z1 - z0)) * hd).toFixed(3)]);
      const off = Math.abs(balance(Q) - ox) / hw;
      if (!best || off > best.off) best = { P: Q, off };
      if (lv < 2 || off >= (lv >= 4 ? 0.07 : 0.03)) return Q;
    }
    return best.P;
  }
  const score = (P, x) => {
    if (x == null) return { l: null, err: 50, pts: 0 };
    const l = leftPct(P, x),
      err = Math.abs(50 - l);
    return { l, err, pts: Math.round(1000 * Math.max(0, 1 - (2 * err) / 100)) };
  };
  const valid = (P, x) => {
    const l = leftPct(P, x);
    return l > MINPART && l < 100 - MINPART;
  };
  window.CUT_LOGIC = { area, half, leftPct, balance, shape, score, valid, TRACK };

  /* ---------------- اللعبة ---------------- */
  const M$ = (p) => {
    const T = window.TFH_MONEY;
    const r = T ? T.rate("cut") : 1;
    const v = Math.round((+p || 0) * r);
    return T ? T.fmt(v) : "$" + v;
  };
  const av = (k) => (k ? "img/ui/av_" + String(k).replace(/[^a-z]/g, "") + ".webp" : "img/duck.webp");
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
  const rounds = (G) => (G.pm ? PR : ROUNDS);
  const shuffle = (a) => {
    for (let i = a.length - 1; i > 0; i--) {
      const j = rint(i + 1);
      [a[i], a[j]] = [a[j], a[i]];
    }
    return a;
  };
  /* 4 لاعبين أو 6: ثنائيات. الفرق 2 ضد 2 كل فريق ثنائي، وغيرها قرعة */
  function makePairs(G) {
    const n = G.pl.length;
    G.pm = n === 4 || n === 6 ? 1 : 0;
    G.drawn = 0;
    if (!G.pm) return;
    if (team() && n === 4 && G.pl.filter((p) => p.t === 0).length === 2) {
      G.pl.forEach((p) => (p.pr = p.t ? 1 : 0));
    } else {
      shuffle(G.pl.map((p) => p)).forEach((p, i) => (p.pr = i >> 1));
      G.drawn = 1;
    }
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
      lv = G.pm ? Math.min(4, G.rd + 1) : G.rd <= nr ? G.rd : 5;
    G.poly = shape((G.seed + G.rd * 7919) | 0, lv);
    if (G.pm) {
      const k = SIZES[Math.min(G.rd, nr) - 1];
      G.poly = G.poly.map((q) => [+(q[0] * k).toFixed(3), +(q[1] * k).toFixed(3)]);
    }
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
        x = G.pos[pid] ?? null,
        s = score(G.poly, x);
      return { pid, t: p.t, u: unit(G, p), x, l: s.l, err: s.err, pts: s.pts };
    });
    const min = Math.min(...rows.map((r) => r.err));
    rows.forEach((r) => (r.win = r.x != null && r.err - min < TIE ? 1 : 0));
    rows.forEach((r) => {
      G.tot[r.u] = (G.tot[r.u] || 0) + r.pts;
      G.errs[r.u] = (G.errs[r.u] || 0) + r.err;
      (G.hist[r.pid] = G.hist[r.pid] || []).push({ l: r.l, err: r.err, tb: G.rd > rounds(G) ? 1 : 0 });
    });
    G.cur = { rows, best: +balance(G.poly).toFixed(4) };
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
      rows: sidesOf(G)
        .map((u) => ({
          t: u,
          nm: names(u),
          av: G.pl.find((p) => unit(G, p) === u).av,
          pts: G.tot[u] || 0,
          err: G.errs[u] || 0,
          win: units.includes(u) ? 1 : 0,
          m: G.pl
            .filter((p) => unit(G, p) === u)
            .map((p) => {
              const H = (G.hist[p.pid] || []).filter((h) => !h.tb);
              return { pid: p.pid, t: p.t, nm: p.nm, av: p.av, cuts: H.map((h) => (h.l == null ? null : +h.l.toFixed(1))), acc: H.length ? Math.max(0, +(100 - (2 * H.reduce((a, h) => a + h.err, 0)) / H.length).toFixed(1)) : 0 };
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
    how: "كل جولة قطعة ستيك بشكل مختلف. <b>حرّك خط القطع</b> يمين ويسار واضغط <b>اقطع</b> قبل ما يخلص الوقت. الأقرب إلى <b>50% / 50%</b> من مساحة الستيك نفسه يفوز. <b>مع 4 أو 6 لاعبين</b> قرعة ثنائيات وثلاث قطع بأحجام مختلفة (مو منتصف الشاشة!). 5 جولات، والأدق بمجموعها يفوز بـ$300.",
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
      if (G.pl && G.poly && (open || shown)) Object.assign(v, { poly: G.poly, S: G.S, E: G.E, tb: G.rd > rounds(G) ? 1 : 0 });
      if (G.pl && shown && G.cur) Object.assign(v, { rows: G.cur.rows, best: G.cur.best, R: G.R, D: G.R + T_DROP, Z: G.R + T_SPLIT, NX: G.R + T_REV });
      if (G.ph === "intro" || G.ph === "draw") v.t0 = G.t0;
      if (who.role === "player" && N.isSeat(who.side)) {
        v.me = { t: who.side };
        if (open) {
          v.me.x = G.pos[who.pid] ?? null; /* موضعك أنت فقط */
          v.me.conf = G.conf[who.pid] ? 1 : 0;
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
      if (a !== "pos" && a !== "cut") return "";
      if (!N.isSeat(who.side)) return 0;
      if (G.ph !== "sel" || !G.playing.includes(who.pid) || G.conf[who.pid]) return 0;
      const now = ctx.now();
      if (now < G.S - 100) return a === "cut" ? "انتظر… لسا ما بدأ الوقت" : 0;
      if (now > G.E + GRACE) return a === "cut" ? "انتهى الوقت" : 0;
      const u = d && d.u;
      if (typeof u !== "number" || !(u >= -1 && u <= 1)) return 0;
      const s = +d.s || 0;
      if (s && s <= (G.seq[who.pid] || 0)) return 0;
      if (s) G.seq[who.pid] = s;
      const x = u * TRACK;
      if (!valid(G.poly, x)) return a === "cut" ? "الخط ما يمر على الستيك… حرّكه" : 0;
      G.pos[who.pid] = x;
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
        if (now >= G.E + GRACE || (now >= G.S && G.playing.every((id) => G.conf[id]) && (G.all || (G.all = now + 500)) <= now)) {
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
      st.sent = null;
      st.done = 0;
    }
    if (v.me && st.u == null && v.me.x != null) st.u = st.sent = v.me.x / TRACK;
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
  /* شاشة النتائج: مقسمة على عدد الثنائيات */
  function boardHTML(v, me) {
    const R = v.res,
      n = R.rows.length,
      order = [...R.rows].sort((a, b) => a.t - b.t);
    const lab = ["صغيرة", "وسط", "كبيرة"];
    const cut = (l, i) => `<div class="pc-cutv"><small>${lab[i]}</small>${l == null ? '<b class="no">—</b>' : `<span class="pc-bar"><i style="width:${l}%"></i></span><b dir="ltr">${Math.round(l * 10) / 10}<em>/</em>${Math.round((100 - l) * 10) / 10}</b>`}</div>`;
    const acc = (r) => (r.m.reduce((a, p) => a + p.acc, 0) / r.m.length).toFixed(1);
    const win = R.rows.filter((r) => r.win);
    return `<div class="pc-board"><h3 class="pc-bt">🔪 نتائج التقطيع</h3><div class="pc-split pc-n${n}">${order
      .map(
        (r, i) => `<section class="pc-side${r.win ? " win" : " lose"}" style="--pc:${PCOL[r.t]};animation-delay:${i * 0.35}s">
<header>${r.win ? '<span class="pc-crown">👑</span>' : ""}<small>${PNAME[r.t]}</small></header>
${r.m.map((p) => `<div class="pc-man${p.pid === me ? " me" : ""}"><div class="pc-who"><img src="${av(p.av)}" alt=""><b>${esc(p.nm)}</b></div>${p.cuts.map(cut).join("")}<div class="pc-acc">دقته <b dir="ltr">${p.acc}%</b></div></div>`).join("")}
<footer><small>دقة الثنائي</small><b dir="ltr">${acc(r)}%</b></footer></section>`
      )
      .join("")}</div>
<div class="pc-crowned" style="animation-delay:${n * 0.35 + 0.8}s">${win.length ? "🏆 " : ""}${esc(R.why)}${R.share ? `<small>+${esc(M$(R.share))} ${win.length === 1 && !win[0].m.every((p) => p.t === win[0].m[0].t) ? "لكل لاعب" : ""}</small>` : ""}</div></div>`;
  }
  const mine = (st) => {
    const v = st.v;
    return !!(v.me && v.ph === "sel" && v.pl.some((p) => p.pid === st.api.me && p.pl));
  };

  /* ---------------- الواجهات ---------------- */
  function readyHTML(v) {
    return `<div class="pc pc-ready"><div class="pc-pill">تفهمني</div><h2 class="pc-title">🔪 القطع المثالي 🔪</h2>
<div class="pc-cover"><img src="img/g_cut.webp" alt=""></div>
<ul class="pc-rules"><li>🥩 كل جولة ستيك بشكل مختلف… حرّك خط القطع وثبّته</li><li>⚖️ الأقرب إلى 50% / 50% من مساحة الستيك يفوز (مو منتصف الشاشة!)</li><li>👥 4 لاعبين أو 6: قرعة ثنائيات، وثلاث قطع بأحجام مختلفة، وكل ثنائي بشاشته</li><li>⏱ 8 ثواني للجولة · 5 جولات</li><li>🏆 الأدق بمجموع الجولات يفوز ${M$(PRIZE)}${v.team ? " · يقطع واحد من كل فريق بالتناوب" : ""}</li></ul>
<div class="pc-ros">${v.pl.map((p) => `<div class="pc-p" style="--tc:${colOf(p.t)}"><img src="${av(p.av)}" alt=""><b>${esc(p.nm)}</b></div>`).join("")}</div>
<p class="pc-muted">بانتظار بداية الهوست…</p></div>`;
  }
  function liveHTML() {
    return `<div class="pc pc-live">
<div class="pc-stage"><canvas class="pc-cv" aria-label="طاولة الستيك"></canvas>
 <div class="pc-top"><div class="pc-chip"><small>الجولة</small><b data-pc="rd" dir="ltr">1</b></div><div class="pc-name">🔪 القطع المثالي</div><div class="pc-chip"><small>الوقت</small><b data-pc="time" dir="ltr">--</b></div></div>
 <div class="pc-pct" data-pc="pct" dir="ltr" hidden></div>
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
    el.querySelector(".pc-live")?.classList.toggle("pc-done", !!(v.ph === "final" && v.res && v.res.pm));
    const panel = q("panel");
    if (panel) {
      let h = "";
      if (v.ph === "draw") h = `<div class="pc-info">🎲 نسحب القرعة… كل اثنين فريق</div>`;
      else if (v.ph === "intro" && v.pm) {
        const mate = me && v.pl.find((p) => p.pr === me.pr && p.pid !== me.pid);
        h = `<div class="pc-info">${mate ? `🤝 ثنائيك: <b>${esc(mate.nm)}</b> · ` : ""}ثلاث قطع: صغيرة ثم وسط ثم كبيرة، والأقرب لـ50/50 مجموعكم يفوز</div>`;
      } else if (v.ph === "intro") h = `<div class="pc-info">🥩 اقطع الستيك إلى <b>نصفين متساويين</b>. اسحب على الطاولة أو من الشريط، ثم اضغط <b>اقطع</b></div>`;
      else if (v.ph === "sel") {
        if (mine(st)) {
          h = st.done
            ? `<div class="pc-info">🔪 ثبّتّ القطع… ننتظر الباقين</div>`
            : `<div class="pc-ctl" dir="ltr"><button type="button" class="pc-nudge" data-d="-1" aria-label="حرّك يسار">◀</button><input type="range" class="pc-range" min="-1000" max="1000" step="1" aria-label="موضع القطع"><button type="button" class="pc-nudge" data-d="1" aria-label="حرّك يمين">▶</button></div>
<button type="button" class="pc-cut" data-pc="cut">🔪 اقطع</button>`;
        } else h = `<div class="pc-info">👀 ${v.me ? "زميلك يقطع هالجولة… تابع" : "اللاعبين يحددون القطع…"}</div>`;
      } else if ((v.ph === "rev" || v.ph === "final") && v.rows) {
        const rows = [...pv.rows].sort((a, b) => a.err - b.err);
        h = `<table class="pc-tab${api.now() < v.Z ? " hide" : ""}"><tbody>${rows
          .map((r) => {
            const p = v.pl.find((x) => x.pid === r.pid) || {};
            return `<tr class="${r.win ? "win" : ""}${r.pid === api.me ? " me" : ""}" style="--tc:${colOf(r.t)}"><td><i class="pc-dot"></i>${esc(p.nm || "")}${r.win ? " 🏆" : ""}</td><td dir="ltr">${r.x == null ? "—" : fx1(r.l) + " | " + fx1(100 - r.l)}</td><td>${r.x == null ? "ما قطع" : "دقة " + fx1(100 - 2 * r.err) + "%"}</td><td dir="ltr">+${r.pts}</td></tr>`;
          })
          .join("")}</tbody></table>`;
      }
      const key = h + "|" + v.ph + "|" + v.rd;
      if (panel._h !== key) {
        panel._h = key;
        panel.innerHTML = h;
      }
      const rg = panel.querySelector(".pc-range");
      if (rg) {
        const open = api.now() >= v.S;
        panel.querySelectorAll("input,button").forEach((b) => (b.disabled = !open));
        const cut = panel.querySelector(".pc-cut");
        if (cut) cut.disabled = !open || st.u == null;
        if (document.activeElement !== rg || st.u != null) rg.value = st.u == null ? -1000 : Math.round(st.u * 1000);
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
      else if (v.ph === "final" && v.res && v.res.pm) h = boardHTML(v, api.me);
      else if (v.ph === "final" && v.res) {
        const R = v.res;
        h = `<div class="pc-card"><h3>🏁 النتيجة</h3><p class="pc-win">${esc(R.why)}</p><table class="pc-tab"><tbody>${R.rows.map((r) => `<tr class="${me && r.t === me.t ? "me" : ""}${r.win ? " win" : ""}" style="--tc:${colOf(r.t)}"><td><img src="${av(r.av)}" alt=""> ${esc(r.nm)}</td><td dir="ltr">${r.pts}</td><td>${r.win ? "🏆 +" + M$(R.share) : ""}</td></tr>`).join("")}</tbody></table></div>`;
      }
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
        m = v.tb ? "⚔️ جولة فاصلة!" : v.pm ? SIZEN[v.rd - 1] : "👀 شوف شكل القطعة…";
        t = String(T_SEL / 1000);
      } else {
        const left = Math.max(0, v.E - now);
        t = (left / 1000).toFixed(1);
        warn = left <= 2500;
        m = mine(st) ? (st.done ? "🔒 تم" : st.u == null ? "👆 اسحب لتحديد القطع" : "ثبّت قطعك ✂️") : "⏳ لحظة القطع";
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
      const r = v.rows.find((x) => x.pid === api.me) || [...v.rows].sort((a, c) => a.err - c.err)[0];
      if (now < v.D) m = "🔒 كشف خطوط القطع…";
      else if (now < v.Z) m = "🔪 قطع!";
      else m = "✨ الخط الذهبي = القطع المثالي";
      if (r && r.x != null && now >= v.Z) pct = `<b>${fx1(r.l)}%</b><span>${r.pid === api.me ? "قطعك" : esc((v.pl.find((p) => p.pid === r.pid) || {}).nm || "")}</span><b>${fx1(100 - r.l)}%</b>`;
      once("r" + v.R, () => sfx(api, "reveal"));
      if (now >= v.D + 250) once("d" + v.R, () => sfx(api, "land"));
      if (now >= v.Z) once("z" + v.R, () => {
        const me = v.rows.find((x) => x.pid === api.me);
        if (me) sfx(api, me.win ? "ok" : "lose");
        paint(el);
      });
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
  }

  /* ---------------- التحكم ---------------- */
  let seq = 0;
  const nextSeq = () => (seq = Math.max(seq + 1, Date.now() % 1e9));
  function flush(st, force) {
    const v = st.v;
    if (!mine(st) || st.done || st.u == null || st.u === st.sent) return;
    const t = performance.now();
    if (!force && t - (st.tSend || 0) < 220) return;
    if (st.api.now() < v.S) return;
    st.tSend = t;
    st.sent = st.u;
    st.api.send("pos", { u: st.u, s: nextSeq() });
  }
  function setU(el, u) {
    const st = el._st;
    if (!mine(st) || st.done || st.api.now() < st.v.S) return;
    st.u = Math.max(-1, Math.min(1, +u.toFixed(4)));
    const rg = el.querySelector(".pc-range"),
      c = el.querySelector(".pc-cut");
    if (rg) rg.value = Math.round(st.u * 1000);
    if (c) c.disabled = false;
    flush(st);
  }
  function doCut(el) {
    const st = el._st;
    if (!mine(st) || st.done || st.u == null || st.api.now() < st.v.S) return;
    const P = st.v.poly;
    if (!valid(P, st.u * TRACK)) {
      const m = el.querySelector(".pc-cut");
      if (m) {
        m.textContent = "⚠️ الخط برّا الستيك… حرّكه";
        setTimeout(() => (m.textContent = "🔪 اقطع"), 1300);
      }
      return;
    }
    st.done = 1;
    st.sent = st.u;
    st.api.send("cut", { u: st.u, s: nextSeq() });
    sfx(st.api, "pick");
    paint(el);
  }
  function bind(el) {
    if (el._pcB) return;
    el._pcB = 1;
    const st = el._st;
    el.addEventListener("input", (e) => {
      if (e.target.classList.contains("pc-range")) setU(el, e.target.value / 1000);
    });
    el.addEventListener("change", (e) => {
      if (e.target.classList.contains("pc-range")) flush(st, true);
    });
    el.addEventListener("click", (e) => {
      const n = e.target.closest(".pc-nudge");
      if (n && !n.disabled) setU(el, (st.u ?? 0) + +n.dataset.d * 0.006);
      const c = e.target.closest(".pc-cut");
      if (c && !c.disabled) doCut(el);
    });
    /* السحب على الطاولة: حركة نسبية (أدق من اللمس المباشر) */
    let drag = null;
    el.addEventListener("pointerdown", (e) => {
      const cv = e.target.closest(".pc-cv");
      if (!cv || !mine(st) || st.done || st.api.now() < st.v.S) return;
      e.preventDefault();
      const r = cv.getBoundingClientRect();
      /* أول لمسة تحط الخط تحت إصبعك تقريبًا */
      if (st.u == null) setU(el, ((e.clientX - r.left) / r.width - 0.5) * 2.4);
      drag = { id: e.pointerId, x: e.clientX, w: r.width };
      try {
        cv.setPointerCapture(e.pointerId);
      } catch (x) {}
    });
    el.addEventListener("pointermove", (e) => {
      if (!drag || e.pointerId !== drag.id) return;
      setU(el, (st.u ?? 0) + ((e.clientX - drag.x) / drag.w) * 2.1);
      drag.x = e.clientX;
    });
    const up = (e) => {
      if (!drag || e.pointerId !== drag.id) return;
      drag = null;
      flush(st, true);
    };
    el.addEventListener("pointerup", up);
    el.addEventListener("pointercancel", up);
    const kd = (e) => {
      if (!el.isConnected) {
        document.removeEventListener("keydown", kd);
        return;
      }
      if (!st.v || !mine(st) || /^(TEXTAREA)$/.test(e.target.tagName) || (e.target.tagName === "INPUT" && e.target.type !== "range")) return;
      const k = e.code;
      if (k === "ArrowLeft" || k === "KeyA" || k === "ArrowRight" || k === "KeyD") {
        e.preventDefault();
        setU(el, (st.u ?? 0) + (k === "ArrowLeft" || k === "KeyA" ? -1 : 1) * (e.shiftKey ? 0.04 : 0.008));
      } else if (k === "Enter" || k === "Space") {
        e.preventDefault();
        doCut(el);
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
      if (st.g3) st.g3.update(pairView(st.v, st.api.me), { now, dt, me: st.api.me, u: mine(st) ? st.u : null, colOf });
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
    const line = (c, col) => {
      x.strokeStyle = col;
      x.lineWidth = 3;
      x.beginPath();
      x.moveTo(X(c), h * 0.12);
      x.lineTo(X(c), h * 0.88);
      x.stroke();
    };
    if (v.ph === "sel" && mine(st) && st.u != null) line(st.u * TRACK, "#ffd23a");
    if (v.rows && now >= v.R) {
      v.rows.forEach((r) => r.x != null && line(r.x, colOf(r.t)));
      if (now >= v.Z) line(v.best, "#ffd23a");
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
