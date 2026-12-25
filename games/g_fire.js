/* =====================================================================
   حلقة النار (fire) — ساحة دائرية بوسطها عمود يدور منه ذراع نار.
   اقفز فوقه! اللي تلمسه النار يطلع من الجولة، وآخر ناجي يفوز.
   · زاوية النار دالة ثابتة من (seed + ساعة الهوست): كل الأجهزة ترسم نفس النار بنفس اللحظة بدون إرسالها.
   · كل لاعب يحاكي حركته محليًا (بدون تأخير)، ويرسل أماكنه وقفزاته بأوقاتها.
   · الحكم عند الهوست بس: يفحص كل لاعب على خطه الزمني هو بخطوات 1/120 ثانية، فتأخير النت ما يظلم أحد.
   ===================================================================== */
(function () {
  "use strict";
  const N = window.NET;
  if (!N) return;
  const { esc, TC } = N;
  const TAU = Math.PI * 2;
  const GR = window.TFM_GRAB;
  /* كل الأرقام هنا قابلة للضبط (وحدة = متر) */
  const C = {
    R: 9, RI: 3.2, RO: 8.3, /* الأرضية، وحدود الحركة (قرب العمود منطقة حامية) */
    PR: 0.3, BR: 0.17, BY: 0.52, BL: 8.6, /* نصف قطر اللاعب، والذراع، وارتفاعه، وطوله */
    SPD: 3.1, JV: 8.6, G: 26.5, JT: (2 * 8.6) / 26.5, CDJ: 0.06, BUF: 170,
    W0: 55, WMAX: 140, WEND: 185, /* سرعة الدوران بالدرجات/ثانية */
    LIM: 90000, ARM2: 35000, CD: 3600, RRES: 6000, SAME: 60, LATE: 900,
    HR: 1.75, HCD: 850, HD: 1.8, HTD: 2.6, HDG: 4, HT: 0.24, STUN: 240, HWT: 90, HLK: 380, SAFE: 950, /* الضربة: المدى، التبريد، مسافة الدفع (والقفاز الكبير)، زمن الاندفاع، الدوخة، الحماية بعدها */
    HI: 2.62, BH: 2.1, LT: 0.5, /* النار العالية (فوق الراس): ارتفاعها، طول الجسم، ومدة طلوعها/نزولها (تكون فيها منطفية) */
    RUN: 1.5, RUNT: 2.6, RUNR: 4.2, /* الركض: السرعة، كم ثانية يكفي النفس، وكم يحتاج يرجع */
    KOT: 3000, SPK: 1.45, SPT: 5000, IMM: 900, ITL: 9, ITR: 0.8, /* وقت احتساب التطييح، القوى */
  };
  /* ---------------- المحاكاة المشتركة (هوست وأجهزة) ---------------- */
  function rng(s) {
    return () => ((s = (s + 0x6d2b79f5) | 0), (s = Math.imul(s ^ (s >>> 15), 1 | s)), (s ^= s + Math.imul(s ^ (s >>> 7), 61 | s)), ((s ^ (s >>> 14)) >>> 0) / 4294967296);
  }
  const memo = {};
  /* جدول السرعات: كل 3–7 ثواني سرعة جديدة بانتقال ناعم، والصعوبة تزيد، وآخر 15 ثانية تسارع نهائي */
  function plan(seed) {
    if (memo[seed]) return memo[seed];
    const r = rng(seed);
    const L = [{ t: 0, d: 1, w: C.W0 }];
    let t = 3.5 + r() * 2.5;
    while (t < 75) {
      const k = Math.min(1, t / 60),
        lo = 48 + k * 40,
        hi = 85 + k * 55,
        pv = L[L.length - 1].w;
      let w = lo + r() * (hi - lo);
      if (Math.abs(w - pv) < 16) w = pv + (pv > (lo + hi) / 2 ? -22 : 22); /* الفرق لازم ينحس */
      L.push({ t: +t.toFixed(3), d: +(0.4 + r() * 0.6).toFixed(3), w: +Math.max(45, Math.min(C.WMAX, w)).toFixed(1) });
      t += 3 + r() * 4;
    }
    L.push({ t: 75.5, d: 1, w: 150 }, { t: 82, d: 1, w: C.WEND });
    /* زاوية تراكمية عند بداية كل مرحلة */
    let a = 0,
      w = 0;
    L.forEach((s, i) => {
      s.w0 = w;
      s.a = a;
      const len = (L[i + 1] ? L[i + 1].t : 1e4) - s.t;
      a += segA(s, len);
      w = s.w;
    });
    return (memo[seed] = L);
  }
  const segA = (s, u) => (u < s.d ? s.w0 * u + ((s.w - s.w0) * u * u) / (2 * s.d) : ((s.w0 + s.w) / 2) * s.d + s.w * (u - s.d));
  function seg(L, t) {
    let i = 0;
    while (i + 1 < L.length && L[i + 1].t <= t) i++;
    return i;
  }
  /* الزاوية (راديان) والسرعة والإنذار بوقت t (ثواني من بداية الجولة) */
  function fire(seed, a0, t) {
    const L = plan(seed);
    if (t <= 0) return { a: a0, w: 0, warn: 0 };
    const i = seg(L, t),
      s = L[i],
      u = t - s.t,
      n = L[i + 1];
    return {
      a: a0 + (segA(s, u) + s.a) * (Math.PI / 180),
      w: u < s.d ? s.w0 + ((s.w - s.w0) * u) / s.d : s.w,
      warn: n && n.t - t < 0.45 ? (n.w > s.w ? 1 : -1) : 0,
    };
  }
  /* الأذرع الموجودة بوقت t: [إزاحة الزاوية، طول الذراع] */
  function arms(mode, t) {
    if (mode === "1") return [[0, C.BL]];
    if (mode === "2") return [[0, C.BL], [Math.PI, C.BL]];
    const u = t - C.ARM2 / 1000;
    return u > 0 ? [[0, C.BL], [Math.PI, Math.min(1, u / 1.4) * C.BL]] : [[0, C.BL]];
  }
  /* ترنّح النار: كل ذراع مرة تحت (انقز) ومرة فوق الراس (لا تنقز). الجدول من الـseed فكل الأجهزة متطابقة.
     وقت الطلوع والنزول النار منطفية وما تحرق، عشان ما تصير لمسة ظالمة بالنص. */
  const lmemo = {};
  function sways(seed) {
    if (lmemo[seed]) return lmemo[seed];
    const q = rng(seed ^ 0x51ed27),
      L = [];
    let t = 6 + q() * 2.5,
      up = 1;
    while (t < C.LIM / 1000) {
      L.push([t, up]);
      const k = Math.min(1, t / 60);
      t += (up ? 1.7 + q() * 1.5 : 2.1 + q() * 2.1) * (1 - 0.25 * k) + C.LT;
      up ^= 1;
    }
    return (lmemo[seed] = L);
  }
  /* h ارتفاع الذراع i، on مشتعلة، hi عالية، warn باقي أقل من 0.6 ثانية ويتغير */
  function lift(seed, t, i) {
    const L = sways(seed);
    let j = -1;
    while (j + 1 < L.length && L[j + 1][0] <= t) j++;
    const inv = i && t > 9 ? 1 : 0, /* الذراع الثاني عكس الأول: وحدة تحت ووحدة فوق */
      cur = j < 0 ? 0 : L[j][1],
      u = j < 0 ? 9 : (t - L[j][0]) / C.LT,
      n = L[j + 1],
      a = cur ^ inv,
      b = (j < 0 ? 0 : 1 - cur) ^ inv,
      k = u >= 1 ? 1 : u * u * (3 - 2 * u),
      bob = Math.sin(t * 5.2 + i * 2) * 0.05;
    let h = (a ? C.HI : C.BY) * k + (b ? C.HI : C.BY) * (1 - k);
    /* لحظة دخول الذراع الثاني بالعكس */
    const g0 = i ? Math.min(1, Math.abs(t - 9) / C.LT) : 1;
    return { h: h + bob, hi: a, on: u >= 1 && g0 >= 1 ? 1 : 0, warn: n && n[0] - t < 0.6 ? 1 : 0 };
  }
  const jumpY = (tj, t) => {
    const u = (t - tj) / 1000;
    return u > 0 && u < C.JT ? C.JV * u - (C.G * u * u) / 2 : 0;
  };
  /* تصادم الجسم مع الذراع: قطعة شعاعية بسماكة. m = سماحية (موجبة = الحكم أشد) */
  function touch(a, len, x, z, y, m, H) {
    if (H && !H.on) return false;
    const ux = Math.cos(a),
      uz = Math.sin(a);
    const al = x * ux + z * uz;
    if (al < 0.7 || al > len + C.PR) return false;
    return Math.abs(x * uz - z * ux) <= C.PR + C.BR + m && (H && H.hi ? y + C.BH >= H.h - C.BR - m : y <= (H ? H.h : C.BY) + C.BR + m);
  }
  const clampR = (x, z) => {
    const r = Math.hypot(x, z) || 1e-6;
    const k = r > C.RO ? C.RO / r : r < C.RI ? C.RI / r : 1;
    return [x * k, z * k];
  };
  /* القوى اللي تطلع بالساحة: مكانها ووقتها من الـseed، فكل الأجهزة تشوف نفس الشي بنفس اللحظة */
  const IT = { sh: ["🛡️", "درع", "ينقذك من لمسة نار وحدة"], sp: ["⚡", "سرعة", "أسرع لمدة 5 ثواني"], gl: ["🥊", "القفاز الكبير", "ضربتك الجاية تطيّر"] };
  const imemo = {};
  function items(seed) {
    if (imemo[seed]) return imemo[seed];
    const q = rng(seed ^ 0x3c6ef372),
      L = [];
    let t = 4.5 + q() * 2,
      pk = "";
    while (t < 80) {
      const ks = ["sh", "sp", "gl"].filter((k) => k !== pk),
        k = (pk = ks[Math.floor(q() * ks.length)]),
        a = q() * TAU,
        d = 4.3 + q() * 3.2;
      L.push({ i: L.length, t, k, x: Math.cos(a) * d, z: Math.sin(a) * d });
      t += 5.5 + q() * 3.5;
    }
    return (imemo[seed] = L);
  }
  const itemsAt = (seed, ts, tk) => items(seed).filter((o) => ts >= o.t && ts < o.t + C.ITL && !(tk && tk[o.i]));
  const WIN_PTS = 100;
  const SIM = { lift, C, plan, fire, arms, jumpY, touch, clampR, IT, itemsAt };

  /* ---------------- الهوست ---------------- */
  const roster = (ctx) => N.SD().flatMap((t) => ctx.team(t).map((p) => ({ pid: p.pid, t, nm: p.name, av: p.av || "" })));
  const rint = (n) => crypto.getRandomValues(new Uint32Array(1))[0] % n;
  const team = () => N.MODE.md !== "ind";
  function newGame(G) {
    Object.assign(G, { applied: [], ph: "ready", gid: N.rid(6), pl: [], S: {}, rd: 0, pts: {}, wn: {}, sv: {}, bn: {}, ko: {}, ev: [], evi: 0, tk: {}, hist: [], res: null, final: null });
  }
  function startRound(G, ctx) {
    const now = ctx.now();
    G.seed = rint(1e9);
    G.t0 = now + C.CD;
    G.ph = "run";
    G.endAt = 0;
    G.res = null;
    const n = G.pl.length,
      off = (rint(3600) / 3600) * TAU;
    const ord = G.pl.map((p) => [p, rint(1e6)]).sort((a, b) => a[1] - b[1]);
    G.S = {};
    G.tk = {};
    G.ev = [];
    /* المتصدر بالنقاط يلبس التاج: اللي يطيّحه ياخذ نقطتين */
    const top = Math.max(0, ...Object.values(G.pts)),
      ld = Object.keys(G.pts).filter((t) => G.pts[t] === top);
    G.cr = top > 0 && ld.length === 1 ? +ld[0] : -1;
    ord.forEach(([p], i) => {
      const a = off + (i / n) * TAU,
        x = +(Math.cos(a) * 6.2).toFixed(2),
        z = +(Math.sin(a) * 6.2).toFixed(2);
      G.S[p.pid] = { s: [[G.t0, x, z, 0, 0]], j: [], e: G.t0, dead: 0, n: 0, x, z, sh: 0, sp: 0, gl: 0, im: 0, hc: 0, kt: 0, kv: 0, hb: null };
    });
    /* النار تبدأ بنص المسافة بين لاعبين (تعطي الكل وقت عادل قبل أول قفزة) */
    G.a0 = off + TAU / n / 2 + 0.05;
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
  /* فحص كل لاعب على خطه الزمني لين آخر معلومة وصلت منه (واللي ينقطع نكمل عليه بعد مهلة) */
  function advance(G, ctx) {
    if (G.ph !== "run") return false;
    const now = ctx.now(),
      end = G.t0 + C.LIM;
    let ch = false;
    G.pl.forEach((p) => {
      const S = G.S[p.pid];
      if (S.dead) return;
      const lim = Math.min(end, Math.max(Math.min(S.s[S.s.length - 1][0], now), now - C.LATE));
      while (S.e < lim) {
        const t = Math.min(lim, S.e + 1000 / 120);
        const ts = (t - G.t0) / 1000,
          f = fire(G.seed, G.a0, ts);
        const [x, z] = posAt(S.s, t);
        let y = 0;
        for (let i = S.j.length - 1; i >= 0 && !y; i--) y = jumpY(S.j[i], t);
        let hit = false;
        arms(G.arm, ts).forEach(([o, len], k) => {
          /* بلاغ اللاعب نفسه «احترقت» يشد السماحية، وغيره نتساهل شوي لفرق التقريب */
          const m = S.b && Math.abs(t - S.b) < 80 ? 0.12 : -0.05;
          if (touch(f.a + o, len, x, z, y, m, lift(G.seed, ts, k))) hit = true;
          /* عدّاد القفزات الناجحة: الذراع عبر زاوية اللاعب */
          const c = x * Math.sin(f.a + o) - z * Math.cos(f.a + o),
            al = x * Math.cos(f.a + o) + z * Math.sin(f.a + o),
            q = "c" + k;
          if (al > 0 && S[q] != null && S[q] * c < 0 && Math.abs(c) < 1 && len > 8) S.n++;
          S[q] = al > 0 ? c : null;
        });
        S.e = t;
        if (hit && (t < S.im || GR.guard(S, t))) hit = false;
        if (hit && S.sh) {
          hit = false;
          S.sh = 0;
          S.im = t + C.IMM;
          event(G, ctx, { k: "sv", a: p.pid });
          ch = true;
        }
        if (hit) {
          S.dead = Math.round(t);
          GR.free(G.S, p.pid, now);
          S.x = +x.toFixed(2);
          S.z = +z.toFixed(2);
          ctx.log(`🔥 ${p.nm} لمسته النار (بعد ${Math.round(ts)} ثانية)`, "act");
          /* تطييح: احترق بعد ضربة قريبة */
          const K = S.hb && t - S.hb.t < C.KOT && G.pl.find((q) => q.pid === S.hb.by);
          if (K) {
            const n = new Set(G.pl.map((q) => q.t)).size,
              pt = n > 2 ? (p.t === G.cr ? 2 : 1) : 0;
            G.ko[K.t] = (G.ko[K.t] || 0) + 1;
            if (pt) G.pts[K.t] = (G.pts[K.t] || 0) + pt;
            event(G, ctx, { k: "ko", a: K.pid, b: p.pid, p: pt });
            ctx.log(`🥊 ${K.nm} طيّح ${p.nm} بالنار${pt ? ` (+${pt})` : ""}`, "act");
          }
          ch = true;
          break;
        }
      }
    });
    return verdict(G, ctx, now) || ch;
  }
  function verdict(G, ctx, now) {
    const live = G.pl.filter((p) => !G.S[p.pid].dead),
      last = Math.max(0, ...G.pl.map((p) => G.S[p.pid].dead));
    const over = G.t0 + C.LIM;
    const done = live.length ? live.every((p) => G.S[p.pid].e >= over - 1) : true;
    /* جهة وحدة باقية: ننتظر لين نتأكد إنها ما احترقت بنفس اللحظة */
    const one = new Set(live.map((p) => p.t)).size <= 1 && last && live.every((p) => G.S[p.pid].e >= last + C.SAME);
    if (!done && !one) return false;
    endRound(G, ctx);
    return true;
  }
  function endRound(G, ctx) {
    const now = ctx.now(),
      INF = G.t0 + C.LIM + 1e6;
    const seats = [...new Set(G.pl.map((p) => p.t))];
    /* الجهة تصمد بقد أطول واحد فيها */
    const T = seats.map((t) => [t, Math.max(...G.pl.filter((p) => p.t === t).map((p) => G.S[p.pid].dead || INF))]).sort((a, b) => b[1] - a[1]);
    const rk = [];
    T.forEach(([t, v], i) => (rk[i] = { t, v, r: i && rk[i - 1].v - v <= C.SAME ? rk[i - 1].r : i + 1 }));
    const n = seats.length;
    rk.forEach((o) => {
      const same = rk.filter((q) => q.r === o.r).length;
      o.p = same === n ? 0 : n - o.r - (same - 1) / 2; /* المتعادلين يتقاسمون نقاط مراكزهم */
      G.pts[o.t] = (G.pts[o.t] || 0) + o.p;
    });
    const win = rk.filter((o) => o.r === 1).map((o) => o.t);
    if (win.length === 1) G.wn[win[0]] = (G.wn[win[0]] || 0) + 1;
    G.pl.forEach((p) => {
      const S = G.S[p.pid];
      G.sv[p.t] = (G.sv[p.t] || 0) + ((S.dead || Math.min(now, G.t0 + C.LIM)) - G.t0) / 1000;
      G.bn[p.t] = Math.max(G.bn[p.t] || 0, S.n);
    });
    G.rd++;
    /* حُسمت؟ ما أحد يقدر يلحق المتصدر */
    const L = seats.map((t) => G.pts[t] || 0).sort((a, b) => b - a),
      rest = G.rn - G.rd;
    const more = rest > 0 && L[0] - L[1] <= rest * (n > 2 ? 2 * n - 1 : 1);
    G.res = { win, rk: rk.map((o) => ({ t: o.t, r: o.r, p: o.p, s: o.v >= INF ? -1 : Math.round((o.v - G.t0) / 100) / 10 })), more: more ? 1 : 0, at: now };
    G.hist.push(win);
    G.ph = "rres";
    G.resAt = now + C.RRES;
    ctx.log(`🔥 حلقة النار · الجولة ${G.rd}: ${win.length === 1 ? "فاز " + N.teamName(win[0]) : "تعادل"}`, "sys");
  }
  /* الضربة: الهوست يتأكد من المدى والتبريد، ويبلّغ الكل باتجاه الدفع (والمضروب يطبقها على جهازه فورًا) */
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
  /* المسكة: نفس شروط الدفة، والحكم للهوست */
  function grabOne(G, who, d, ctx) {
    const S = G.S[who.pid],
      now = ctx.now();
    if (G.ph !== "run" || !S || S.dead || d.r !== G.rd || now < G.t0) return 0;
    const me = G.pl.find((p) => p.pid === who.pid),
      T = G.pl.find((p) => p.pid === d.to),
      B = T && T.t !== me.t && !G.S[T.pid].dead ? G.S[T.pid] : null,
      p = S.s[S.s.length - 1],
      q = B && B.s[B.s.length - 1],
      r = GR.grab(G.S, who.pid, B ? T.pid : "", now, q ? Math.hypot(q[1] - p[1], q[2] - p[2]) : 99);
    if (!r) return 0;
    if (r === 2) (B.kt = now + GR.C.HOLD + 400), (B.kv = 6), (B.hb = { by: who.pid, t: now - 1100 });
    event(G, ctx, { k: "g", a: who.pid, b: r === 2 ? T.pid : 0, dg: r === 2 ? 0 : GR.dgd(B, B && T.pid, now) });
    return true;
  }
  function hitOne(G, who, d, ctx) {
    const S = G.S[who.pid],
      now = ctx.now();
    if (G.ph !== "run" || !S || S.dead || !d || d.r !== G.rd || now < G.t0) return 0;
    /* ماسك أحد؟ الدفة تصير رمية */
    const pv = GR.prey(G.S, who.pid, now);
    const me = G.pl.find((p) => p.pid === who.pid),
      T = G.pl.find((p) => p.pid === (pv || d.to)),
      B = T && G.S[T.pid];
    if (!T) {
      if (now - (S.wh || 0) < 500) return 0;
      S.wh = now;
      event(G, ctx, { k: "w", a: who.pid });
      return true;
    }
    if ((!pv && now - S.hc < C.HCD - 250) || GR.early(G.S, pv, now) || B.dead || T.t === me.t) return 0;
    const p = S.s[S.s.length - 1],
      q = B.s[B.s.length - 1];
    let dx = q[1] - p[1],
      dz = q[2] - p[2],
      l = Math.hypot(dx, dz);
    if (l > C.HR + 1 + (pv ? 1 : 0)) return 0;
    if (l < 0.05) (dx = Math.cos(now)), (dz = Math.sin(now)), (l = 1);
    S.hc = now;
    if (!pv && (GR.safe(B, now) || (B.hb && now - B.hb.t < C.SAFE))) return event(G, ctx, { k: "w", a: who.pid, dg: GR.dgd(B, T.pid, now) }), true;
    GR.free(G.S, T.pid, now);
    if (GR.held(B, now)) B.gu = Math.round(now);
    const D = +((S.gl ? C.HDG : pv ? C.HTD : C.HD) * GR.soft(B, now)).toFixed(2);
    B.hb = { by: who.pid, t: now };
    B.kt = now + 1100;
    B.kv = Math.max(D, C.HD) / C.HT;
    event(G, ctx, { k: "h", a: who.pid, b: T.pid, dx: +(dx / l).toFixed(3), dz: +(dz / l).toFixed(3), D, m: S.gl ? 1 : 0, th: pv ? 1 : 0 });
    S.gl = 0;
    return true;
  }
  /* الممسوك يقاوم: لو كسر المسكة يدف ماسكه عنه */
  function resist(G, pid, ctx, d) {
    const now = ctx.now(),
      r = GR.esc(G.S, pid, now, d && d.n);
    if (r !== 3) return r;
    const S = G.S[pid],
      A = G.S[S.gb];
    if (!A || A.dead || S.dead) return true;
    const p = S.s[S.s.length - 1],
      q = A.s[A.s.length - 1],
      dx = q[1] - p[1],
      dz = q[2] - p[2],
      l = Math.hypot(dx, dz) || 1,
      D = C.HD;
    A.hb = { by: pid, t: now };
    A.kt = now + 1100;
    A.kv = D / C.HT;
    event(G, ctx, { k: "h", a: pid, b: S.gb, dx: +(dx / l).toFixed(3), dz: +(dz / l).toFixed(3), D, m: 0, th: 0, ct: 1 });
    return true;
  }
  const num = (v) => (v = +v) === v && Math.abs(v) < 1e14;

  N.reg({
    id: "fire",
    title: "حلقة النار",
    skin: "gx-fire",
    preload: () => load3d().catch(() => {}),
    fast: {
      a: { mv: 1 },
      get: (G, pid) => {
        const S = G.S && G.S[pid];
        return G.ph === "run" && S && !S.dead ? { p: pid, r: G.rd, s: S.s[S.s.length - 1], j: S.j[S.j.length - 1] || 0 } : 0;
      },
      ap(v, q) {
        const p = v.ph === "run" && v.rd === q.r && v.ps.find((x) => x.pid === q.p);
        if (p && p.s && !p.d && q.s[0] > p.s[0]) (p.s = q.s), q.j && (p.j = q.j);
      },
    },
    how: "",
    defaults: () => ({ arm: "g", rn: 3 }),
    setupHTML(o) {
      const S = (k, L, t, d) => `<div class="nx-opts"><b>${t}</b><div class="seg2">${L.map(([v, x]) => `<button type="button" data-nx="opt" data-k="${k}" data-v="${v}" aria-pressed="${String((o && o[k]) || d) === String(v)}">${x}</button>`).join("")}</div></div>`;
      return S("arm", [["g", "ذراع ثم ذراعين"], ["1", "ذراع واحد"], ["2", "ذراعين"]], "أذرع النار", "g") + S("rn", [[1, "جولة"], [3, "3 جولات"], [5, "5 جولات"]], "عدد الجولات", 3);
    },
    check(ctx) {
      const R = roster(ctx);
      return R.length < 2 ? "تحتاج لاعبين اثنين على الأقل" : R.length > 6 ? "تنلعب حتى 6 لاعبين" : "";
    },
    live: (G) => G.pl.reduce((o, p) => ((o[p.t] = [(G.pts[p.t] || 0) + (G.ko[p.t] || 0) / 100, String(G.pts[p.t] || 0)]), o), {}),
    /* مراكز الجائزة: مجموع النقاط، وعند التعادل اللي صمد وقت أطول */
    standing(G) {
      const o = {};
      G.pl.forEach((p) => (o[p.t] = Math.round((G.pts[p.t] || 0) * 1e5 + Math.min(40, G.ko[p.t] || 0) * 1000 + Math.min(999, G.sv[p.t] || 0))));
      return o;
    },
    init(ctx, o) {
      const G = { arm: ["g", "1", "2"].includes(String((o || {}).arm)) ? String(o.arm) : "g", rn: [1, 3, 5].includes(+(o || {}).rn) ? +o.rn : 3 };
      newGame(G);
      return G;
    },
    view(G, who, ctx) {
      const list = G.ph === "ready" ? roster(ctx) : G.pl;
      const v = { ph: G.ph, gid: G.gid, rd: G.rd, RN: G.rn, arm: G.arm, t0: G.t0 || 0, seed: G.seed || 0, a0: G.a0 || 0, team: team() ? 1 : 0, ev: G.ph === "run" ? G.ev : [], tk: G.tk || {}, cr: G.ph === "run" ? G.cr : -1 };
      v.ps = list.map((p) => {
        const S = G.S[p.pid],
          o = { pid: p.pid, t: p.t, nm: p.nm, av: p.av, on: ctx.online(p.pid) ? 1 : 0, pts: G.pts[p.t] || 0, ko: G.ko[p.t] || 0 };
        if (S) {
          const l = S.s[S.s.length - 1];
          Object.assign(o, { s: l, j: S.j[S.j.length - 1] || 0, d: S.dead, n: S.n, sh: S.sh, sp: S.sp, gl: S.gl, im: S.im });
          if (S.dead) (o.x = S.x), (o.z = S.z);
          GR.out(S, o, ctx.now());
        }
        return o;
      });
      if (G.ph === "rres" || G.ph === "final") v.res = G.res;
      if (G.ph === "rres") v.resAt = G.resAt;
      if (G.ph === "final") v.final = G.final;
      if (who.role === "host") {
        v.status = list.map((p) => ({ pid: p.pid, sd: p.t, r: "", x: G.ph === "ready" ? "جاهز" : G.S[p.pid] && G.S[p.pid].dead ? "🔥 احترق" : "ناجي", ok: true, now: false }));
        v.ctl = G.ph === "ready" ? [{ c: "start", t: "▶ ابدأ حلقة النار" }] : G.ph === "rres" ? [{ c: "next", t: "⏩ الجولة الجاية الحين", ghost: true }] : G.ph === "final" ? [{ c: "redo", t: "🔁 إعادة اللعبة", ghost: true }] : [];
      }
      return v;
    },
    act(G, who, a, d, ctx) {
      if (a === "hit" || a === "grab") return strike(G, who, d, ctx, a === "grab");
      if (a === "dg") return GR.dodge(G.S, who.pid, ctx.now(), d);
      if (a === "esc") return resist(G, who.pid, ctx, d);
      if (a === "rel") return GR.free(G.S, who.pid, ctx.now()) ? true : 0;
      if (a !== "mv") return "";
      const S = G.S[who.pid];
      if (G.ph !== "run" || !S || S.dead || !d || d.r !== G.rd) return 0;
      const now = ctx.now();
      let jumped = false;
      /* القفزة: ما تنقبل قبل نهاية اللي قبلها، ولا بوقت انحكم عليه خلاص */
      const tj = +d.j;
      if (num(tj) && tj > 0 && tj >= G.t0 && tj <= now + 150 && tj >= S.e - 20 && tj !== S.j[S.j.length - 1]) {
        const lj = S.j[S.j.length - 1] || 0;
        if (tj - lj >= C.JT * 1000 + C.CDJ * 1000 - 30) {
          S.j.push(Math.round(tj));
          if (S.j.length > 3) S.j.shift();
          jumped = true;
        }
      }
      if (num(d.b) && Math.abs(d.b - now) < 1500) S.b = +d.b;
      (Array.isArray(d.s) ? d.s.slice(-4) : []).forEach((q) => {
        if (!Array.isArray(q) || !q.every(num)) return;
        const l = S.s[S.s.length - 1];
        let [t, x, z, vx, vz] = q.map(Number);
        if (t <= l[0] || t > now + 150 || t < G.t0) return;
        /* السرعة: ما يتعدى أقصى مسافة ممكنة من آخر مكان مقبول */
        const mx = ((C.SPD * 1.12 * Math.min(1.9, C.RUN * (t < S.sp + 250 ? C.SPK : 1)) + (t < S.kt ? S.kv : 0)) * (t - l[0])) / 1000 + 0.12,
          dd = Math.hypot(x - l[1], z - l[2]);
        if (dd > mx) (x = l[1] + ((x - l[1]) * mx) / dd), (z = l[2] + ((z - l[2]) * mx) / dd);
        [x, z] = clampR(x, z);
        const cv = (w) => +Math.max(-12, Math.min(12, w || 0)).toFixed(2);
        S.s.push([Math.round(t), +x.toFixed(3), +z.toFixed(3), cv(vx), cv(vz)]);
      });
      while (S.s.length > 16) S.s.shift();
      /* التقاط القوى: أول واحد يوصل */
      const lp = S.s[S.s.length - 1];
      let got = 0;
      itemsAt(G.seed, (now - G.t0) / 1000, G.tk).forEach((o) => {
        if (Math.hypot(o.x - lp[1], o.z - lp[2]) > C.ITR) return;
        G.tk[o.i] = who.pid;
        if (o.k === "sp") S.sp = Math.round(now + C.SPT);
        else S[o.k] = 1;
        event(G, ctx, { k: "it", a: who.pid, it: o.k });
        got = 1;
      });
      const jd = judge(G, ctx);
      if (advance(G, ctx) || jd || got) return true;
      return 2; /* حركة بس: تمشي على الخط السريع */
    },
    ctl(G, c, d, ctx) {
      if (c === "start" && G.ph === "ready") {
        const R = roster(ctx);
        if (R.length < 2) return "تحتاج لاعبين اثنين على الأقل";
        G.pl = R.slice(0, 6);
        startRound(G, ctx);
        ctx.log("🔥 حلقة النار: بدأت", "sys");
        return true;
      }
      if (c === "next" && G.ph === "rres") {
        G.resAt = ctx.now();
        return true;
      }
      if (c === "redo" && G.ph === "final") {
        (G.applied || []).forEach(([t, p]) => ctx.add(t, -p, "إعادة حلقة النار: سحب المكافأة"));
        newGame(G);
        return true;
      }
      return "";
    },
    tick(G, ctx) {
      const now = ctx.now();
      /* بعد الإيقاف المؤقت أو نوم الهوست: نزحزح الجولة بقدر الفراغ */
      const gap = now - (G.lt || now);
      G.lt = now;
      if (gap > 2500 && G.ph === "run") {
        G.t0 += gap;
        G.pl.forEach((p) => {
          const S = G.S[p.pid];
          S.s.forEach((q) => (q[0] += gap));
          S.j = S.j.map((t) => t + gap);
          S.e += gap;
          if (S.dead) S.dead += gap;
          ["sp", "im", "hc", "kt"].forEach((k) => S[k] && (S[k] += gap));
          if (S.hb) S.hb.t += gap;
          GR.shift(S, gap);
        });
        return true;
      }
      if (G.ph === "run") {
        const j = judge(G, ctx);
        return (now > G.t0 && advance(G, ctx)) || j;
      }
      if (G.ph === "rres" && now >= G.resAt) {
        if (G.res.more) startRound(G, ctx);
        else {
          G.ph = "final";
          const seats = [...new Set(G.pl.map((p) => p.t))];
          G.final = seats.map((t) => ({ t, p: G.pts[t] || 0, w: G.wn[t] || 0, s: Math.round(G.sv[t] || 0), n: G.bn[t] || 0, k: G.ko[t] || 0 })).sort((a, b) => b.p - a.p || b.k - a.k || b.s - a.s);
          /* الفائز (أو المتعادلين تمامًا) ياخذ نقاط الفوز، وباقي المراكز من standing */
          const D = this.standing(G),
            top = Math.max(...seats.map((t) => D[t]));
          seats.filter((t) => D[t] === top).forEach((t) => {
            if (ctx.add(t, WIN_PTS, "حلقة النار: آخر ناجي", `fire:${G.gid}:${t}`)) G.applied.push([t, WIN_PTS]);
          });
          ctx.log("🔥 حلقة النار: انتهت اللعبة", "sys");
        }
        return true;
      }
      return false;
    },
    render(el, v, api) {
      const st = el._st || (el._st = { keys: {}, joy: [0, 0] });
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
          el.innerHTML = finalHTML(v, api);
          sfx(api, "fanfare");
        }
        return;
      }
      if (st.key !== "live") {
        st.key = "live";
        el.innerHTML = shell();
        bind(el);
        init3d(el);
      }
      const rk = v.gid + v.rd + v.ph.replace("rres", "run") + v.t0;
      if (v.ph === "run" && st.rk !== rk) {
        st.rk = rk;
        const me = v.ps.find((p) => p.pid === api.me);
        st.loc = me && me.s && !me.d ? { x: me.s[1], z: me.s[2], vx: 0, vz: 0, h: Math.atan2(-me.s[1], -me.s[2]), j: 0, q: [], sent: 0, want: 0, burn: 0, cr: {}, kx: 0, kz: 0, st: 0, hc: 0, hw: 0, im: 0, pn: 0 } : null;
        st.evk = 0;
        st.fx = {};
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
  function shell() {
    return `<div class="frx${matchMedia("(pointer:coarse)").matches ? " is-touch" : ""}">
<div class="fr-stage" data-fr="stage"><canvas class="fr-cv" aria-label="ساحة حلقة النار"></canvas>
<div class="fr-top"><div class="fr-chip" data-fr="rd"></div><div class="fr-chip fr-tm" data-fr="tm" dir="ltr"></div></div>
<div class="fr-ros" data-fr="ros"></div>
<div class="fr-sp" data-fr="sp"><small>سرعة النار</small><i><b></b></i></div>
<div class="fr-stm" data-fr="stm"><span>🏃</span><i><b></b></i></div><div class="fr-cd" data-fr="cd" aria-live="polite"></div><div class="fr-msg" data-fr="msg" aria-live="polite"></div><div class="fr-pop" data-fr="pop"></div><div class="fr-burn" data-fr="burn"></div>
<div class="fr-jz" data-fr="jz"></div><div class="fr-joy" data-fr="joy"><i></i></div><button type="button" class="fr-jump" data-fr="jump"><b>اقفز</b></button><button type="button" class="fr-hit" data-fr="hit" aria-label="بوكس"><span>🥊</span><b>بوكس</b><kbd>F</kbd></button>${GR.html()}
<div class="fr-load" data-fr="load"><i></i><b>جاري تجهيز الساحة…</b></div></div>
<p class="fr-help">الحركة: <kbd>W</kbd><kbd>A</kbd><kbd>S</kbd><kbd>D</kbd> أو الأسهم · الركض: <kbd>Shift</kbd> · القفز: <kbd>مسافة</kbd> · البوكس: <kbd>F</kbd> أو كليك · المسك: <kbd>G</kbd> أو كليك يمين · التفادي: <kbd>C</kbd></p></div>`;
  }
  function pop(el, x, c) {
    const p = el.querySelector('[data-fr="pop"]');
    if (!p) return;
    p.textContent = x;
    p.className = "fr-pop";
    void p.offsetWidth;
    p.className = "fr-pop on " + (c || "");
  }
  function hud(el) {
    const st = el._st,
      v = st.v,
      api = st.api;
    const set = (k, h) => {
      const e = el.querySelector(`[data-fr="${k}"]`);
      if (e && e._h !== h) (e._h = h), (e.innerHTML = h);
      return e;
    };
    set("rd", `الجولة ${Math.min(v.RN, v.rd + (v.ph === "run" ? 1 : 0) || 1)} / ${v.RN}`);
    set(
      "ros",
      v.ps.map((p) => `<div class="fr-pc${p.d ? " out" : ""}${p.pid === api.me ? " me" : ""}" style="--tc:${colOf(v, p)}"><img src="${avI(p.av)}" alt=""><span><b>${esc(p.nm)}</b><small>${p.d ? "🔥 احترق" : p.n ? `${p.n} قفزة` : "ناجي"}${v.team ? "" : ` · ${p.pts} نقطة`}</small></span>${p.d ? "" : `<em>${p.sh ? "🛡️" : ""}${p.gl ? "🥊" : ""}${p.sp > api.now() ? "⚡" : ""}</em>`}</div>`).join(""),
    );
    let m = "";
    if (v.ph === "ready") m = "استعدوا… النار بتشتغل بعد شوي";
    else if (v.ph === "rres" && v.res) {
      const nm = (t) => esc(N.teamName(t));
      m = `<strong>${v.res.win.length === 1 ? `👑 ${nm(v.res.win[0])} آخر ناجي!` : "🤝 تعادل! احترقوا بنفس اللحظة"}</strong><ol>${v.res.rk.map((r) => `<li style="--tc:${TC[r.t]}"><i>${r.r}</i><b>${nm(r.t)}</b><span>${r.s < 0 ? "صمد للنهاية" : r.s + " ث"}</span><em dir="ltr">+${r.p}</em></li>`).join("")}</ol><small>${v.res.more ? "الجولة الجاية بعد شوي…" : "النتيجة النهائية بعد شوي…"}</small>`;
      if (st.rs !== v.gid + v.rd) {
        st.rs = v.gid + v.rd;
        const me = v.ps.find((p) => p.pid === api.me);
        sfx(api, me && v.res.win.includes(me.t) ? "win" : "reveal");
      }
    }
    const M = set("msg", m);
    M.hidden = !m;
    const me = v.ps.find((p) => p.pid === api.me);
    const play = !!(me && !me.d && (v.ph === "run" || v.ph === "ready"));
    el.querySelector(".frx").classList.toggle("playing", play);
    if (v.ph === "run" && me && me.d && st.dk !== v.gid + v.rd) {
      st.dk = v.gid + v.rd;
      pop(el, "🔥 لمستك النار! تفرّج على الباقين", "bad");
    }
  }
  function finalHTML(v, api) {
    const F = v.final || [],
      nm = (t) => esc(N.teamName(t));
    const av = (t) => avI((v.ps.find((p) => p.t === t) || {}).av);
    const w = F[0];
    return `<div class="frx fr-final"><h2>حلقة <b>النار</b></h2><h3>👑 ${w ? nm(w.t) : ""} سيّد النار</h3><table><thead><tr><th>#</th><th>اللاعب</th><th>النقاط</th><th>جولات فاز فيها</th><th>مجموع الصمود</th><th>طيّح خصوم</th><th>أكثر قفزات بجولة</th></tr></thead><tbody>${F.map((r, i) => `<tr class="${i ? "" : "win"}" style="--tc:${TC[r.t]}"><td>${i + 1}</td><td><img src="${av(r.t)}" alt=""> ${nm(r.t)}</td><td>${r.p}</td><td>${r.w}</td><td>${r.s} ث</td><td>${r.k || 0}</td><td>${r.n}</td></tr>`).join("")}</tbody></table></div>`;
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
    if (!window.LaserArena3D) await loadScript("js/lzr3d.js" + b);
    if (!window.TFM_CHAR) await loadScript("js/char3d.js" + b);
    if (!window.TFM_CINE) await loadScript("js/cine3d.js" + b);
    if (!window.FIRE3D) await loadScript("js/fire3d.js" + b);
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
      st.g3 = window.FIRE3D.create(window.THREE, el.querySelector(".fr-cv"), SIM);
      ld.hidden = true;
    } catch (e) {
      console.warn("fire3d", e);
      ld.innerHTML = "<b>⚠️ جهازك ما يدعم الرسم ثلاثي الأبعاد (WebGL)</b>";
    }
    let last = performance.now();
    const step = (t) => {
      if (st.tok !== tok) return;
      if (!el.isConnected) return drop(st);
      requestAnimationFrame(step);
      const dt = Math.min(0.1, (t - last) / 1000);
      last = t;
      frame(el, dt);
    };
    requestAnimationFrame(step);
  }
  const nmOf = (v, pid) => esc((v.ps.find((p) => p.pid === pid) || {}).nm || "");
  /* أحداث الهوست: ضربة، قوة، درع، تطييح */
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
      const X = st.fx,
        A = (X[e.a] = X[e.a] || {}),
        B = e.b && (X[e.b] = X[e.b] || {});
      if ((e.k === "h" || e.k === "w") && e.a !== me) A.pn = now;
      if (e.k === "g") {
        if (e.a !== me) A.gn = now;
        if (!e.b) return;
        if (e.a === me && L) (L.gw = GR.C.CD), (L.gc = e.t + L.gw);
        TFM_SHOVE.show(el, api, v, e.a, e.b, "g");
        if (e.b === me && L) {
          L.pn = L.kx = L.kz = 0;
          pop(el, `✊ ${nmOf(v, e.a)} مسكك! قاوم: اضغط بسرعة`, "bad");
          try {
            navigator.vibrate && navigator.vibrate([40, 40, 40]);
          } catch (_) {}
        } else if (e.a === me) pop(el, `✊ مسكت ${nmOf(v, e.b)}! ارمِه`, "near");
        return;
      }
      if (e.k === "h") {
        /* المضروب يتأثر لحظة وصول القبضة، والضربة تنعرض من نصها لو وصلت متأخرة */
        if (e.a !== me) A.pn = now - 90;
        B.ht = now + 60;
        B.pn = 0;
        B.hx = e.dx;
        B.hz = e.dz;
        B.hm = e.m || e.th;
        A.gu = e.m ? now : 0;
        GR.broke(e, me, L, now, (t, k) => pop(el, t, k));
        TFM_SHOVE.show(el, api, v, e.a, e.b, e.th || e.m ? "t" : "h");
        if (e.b === me && L && !L.burn) {
          L.kx = (e.dx * e.D) / C.HT;
          L.kz = (e.dz * e.D) / C.HT;
          L.st = now + C.STUN;
          L.pn = 0;
          L.hc = Math.max(L.hc, now + C.HLK);
          L.hw = Math.max(1, L.hc - now);
          try {
            navigator.vibrate && navigator.vibrate(60);
          } catch (_) {}
        }
      } else if (e.k === "x") {
        /* انضرب قبل ما توصل ضربته: تنلغي */
        if (e.a === me) L && (L.pn = 0), pop(el, `⚡ ${nmOf(v, e.b)} سبقك!`, "bad");
        else A.pn = 0;
      } else if (e.k === "it") {
        A.it = now;
        if (e.a === me) pop(el, `${IT[e.it][0]} ${IT[e.it][1]}: ${IT[e.it][2]}`, "near"), sfx(api, "sparkle");
      } else if (e.k === "sv") {
        A.sv = now;
        if (e.a === me) {
          if (L) L.im = Math.max(L.im, now + 500);
          if (!L || !L.shT) pop(el, "🛡️ الدرع أنقذك!", "near"), sfx(api, "shieldUp");
        }
      } else if (e.k === "ko") pop(el, `💥 ${nmOf(v, e.a)} طيّح ${nmOf(v, e.b)}!${e.p ? ` +${e.p}` : ""}`, e.b === me ? "bad" : "near"), e.a === me && sfx(api, "win");
    });
  }
  /* أقرب خصم قدامي داخل المدى (لو ما فيه قدامي ناخذ الأقرب إذا ملاصق) */
  function aim(st, R) {
    const L = st.loc,
      v = st.v,
      me = v.ps.find((p) => p.pid === st.api.me);
    let b = null,
      bs = 9;
    (st.P || []).forEach((o) => {
      const p = v.ps.find((q) => q.pid === o.id);
      if (!p || o.me || o.dead || p.t === me.t) return;
      const dx = o.x - L.x,
        dz = o.z - L.z,
        d = Math.hypot(dx, dz);
      if (d > (R || C.HR)) return;
      const f = (dx * Math.sin(L.h) + dz * Math.cos(L.h)) / (d || 1),
        sc = d + (1 - f) * 0.7;
      if (sc < bs) (bs = sc), (b = { id: o.id, h: Math.atan2(dx, dz) });
    });
    return b;
  }
  function doHit(el) {
    const st = el._st,
      L = st.loc,
      v = st.v,
      now = st.api.now();
    const me = v.ps.find((p) => p.pid === st.api.me);
    if (v.ph !== "run" || !L || !me || me.d || L.burn || now < v.t0) return;
    const H = GR.me(v, st.api.me, now);
    if (H.by) return GR.wiggle(L, st.api, v.rd);
    if (!H.prey && (now < L.hc || now < L.st)) return;
    const pq = H.prey && (st.P || []).find((o) => o.id === H.prey),
      T = pq ? { id: pq.id, h: Math.atan2(pq.x - L.x, pq.z - L.z) } : aim(st);
    L.pn = now;
    L.hw = T ? C.HCD : 550;
    L.hc = now + L.hw;
    if (T) {
      L.h = T.h;
    }
    st.api.send("hit", { r: v.rd, to: T ? T.id : 0, t: Math.round(now) });
  }
  /* au: إعادة محاولة والزر مضغوط (بدون صوت ولا حركة لو ما فيه أحد) */
  function doGrab(el, au) {
    const st = el._st,
      L = st.loc,
      v = st.v,
      now = st.api.now();
    const me = v.ps.find((p) => p.pid === st.api.me);
    if (v.ph !== "run" || !L || !me || me.d || L.burn || now < v.t0) return;
    const H = GR.me(v, st.api.me, now);
    if (au && (H.by || H.prey)) return;
    if (H.by) return GR.wiggle(L, st.api, v.rd);
    if (H.prey) return st.api.send("rel", { r: v.rd });
    if (now < (L.gc || 0) || now < L.st) return;
    const T = aim(st, GR.C.R);
    if (au && !T) return;
    L.gn = now;
    L.gw = GR.C.MISS; /* التبريد الكامل بس لما الهوست يأكد المسكة */
    L.gc = now + L.gw;
    if (T) L.h = T.h;
    st.api.send("grab", { r: v.rd, to: T ? T.id : 0, t: Math.round(now) });
  }
  function doJump(el) {
    const st = el._st;
    if (!st.loc) return;
    const H = GR.me(st.v, st.api.me, st.api.now());
    if (H.by) return GR.wiggle(st.loc, st.api, st.v.rd);
    if (!H.prey) st.loc.want = st.api.now();
  }
  function frame(el, dt) {
    GR.C.D = 1.12; /* بُعد الممسوك حسب مقاس الشخصية */
    const st = el._st,
      v = st.v,
      api = st.api,
      L = st.loc;
    const now = api.now(),
      ts = (now - v.t0) / 1000;
    const run = v.ph === "run",
      live = run && ts >= 0;
    const me = v.ps.find((p) => p.pid === api.me);
    const f = v.seed ? fire(v.seed, v.a0, run ? ts : Math.min(ts, ((v.res && v.res.at) || now) / 1000 - v.t0 / 1000)) : { a: now / 4000, w: 14, warn: 0 };
    const A = v.seed ? arms(v.arm, Math.max(0, ts)) : arms(v.arm === "2" ? "2" : "1", 0);
    /* العد التنازلي */
    const cd = el.querySelector('[data-fr="cd"]');
    let ct = "";
    if (run && ts < 0.8) ct = ts < 0 ? (ts > -3 ? String(Math.ceil(-ts)) : "") : "اقفز فوق النار!";
    if (st.cdn !== ct) {
      st.cdn = ct;
      cd.textContent = ct;
      cd.className = "fr-cd" + (ct ? " on" : "") + (ts >= 0 ? " go" : "");
      if (/^\d$/.test(ct)) sfx(api, "count");
      else if (ct) sfx(api, "go");
    }
    const tm = el.querySelector('[data-fr="tm"]'),
      tt = run ? "⏱ " + Math.max(0, Math.ceil(C.LIM / 1000 - Math.max(0, ts))) : "";
    if (tm.textContent !== tt) (tm.textContent = tt), tm.classList.toggle("hot", ts > 75);
    tm.hidden = !tt;
    const sp = el.querySelector('[data-fr="sp"]');
    sp.classList.toggle("warn", !!f.warn && live);
    sp.querySelector("b").style.width = Math.min(100, (f.w / C.WEND) * 100) + "%";
    /* الإنذار قبل تغير السرعة، وظهور الذراع الثاني، والتسارع النهائي */
    if (live) {
      if (f.warn && st.wk !== Math.floor(ts)) (st.wk = Math.floor(ts)), st.wl !== f.warn && 0, sfx(api, f.warn > 0 ? "fireUp" : "fireDn");
      if (v.arm === "g" && ts > C.ARM2 / 1000 - 0.2 && st.a2 !== st.rk) (st.a2 = st.rk), pop(el, "🔥🔥 طلع الذراع الثاني!", "bad"), sfx(api, "boom");
      if (ts > 75 && st.fin !== st.rk) (st.fin = st.rk), pop(el, "⚡ التسارع النهائي!", "bad"), sfx(api, "suspense");
    }
    /* النار تترنّح: إنذار قبل ما تطلع أو تنزل، وتذكير أول مرة */
    if (live) {
      const H = lift(v.seed, ts, 0),
        k = H.hi ? "u" : "d";
      if (H.warn && st.lw !== st.rk + Math.floor(ts)) (st.lw = st.rk + Math.floor(ts)), sfx(api, H.hi ? "fireDn" : "fireUp");
      if (st.lk !== st.rk + k) {
        if (st.lk) pop(el, H.hi ? "🔵 النار فوق: لا تنقز!" : "🟠 نزلت تحت: انقز!", H.hi ? "near" : "bad");
        st.lk = st.rk + k;
      }
    }
    /* صوت النار المستمر: يعلى مع السرعة */
    if (live && !st.hum && window.TFH_SOUND && TFH_SOUND.fireHum) st.hum = TFH_SOUND.fireHum();
    if (st.hum) live ? st.hum.set(f.w / C.WEND) : (st.hum.stop(), (st.hum = null));
    /* حركتي المحلية */
    const can = live && L && me && !me.d && !L.burn,
      H = run && L ? GR.me(v, api.me, now) : { by: "", prey: "" };
    if (L && run && !me.d) {
      const K = st.keys;
      let mx = st.joy[0] + (K.d ? 1 : 0) - (K.a ? 1 : 0),
        mz = st.joy[1] + (K.s ? 1 : 0) - (K.w ? 1 : 0);
      const m = Math.hypot(mx, mz);
      if (m > 1) (mx /= m), (mz /= m);
      if (!can || now < L.st || H.by) mx = mz = 0;
      /* الركض: Shift أو العصا للآخر. النفس ينقص وهو يركض ويرجع وهو يمشي، ولو خلص يحتاج يرتاح شوي */
      if (L.en == null) L.en = 1;
      const rn = can && !H.prey && !H.by && m > 0.2 && (st.keys.run || st.jr) && (L.rn ? L.en > 0 : L.en > 0.22);
      if (rn && !L.rn) sfx(api, "whoosh");
      L.rn = rn ? 1 : 0;
      L.en = Math.max(0, Math.min(1, L.en + (rn ? -dt / C.RUNT : dt / C.RUNR)));
      const SP = C.SPD * Math.min(1.9, (now < (me.sp || 0) ? C.SPK : 1) * (rn ? C.RUN : 1)) * (H.prey ? GR.C.SPD : 1);
      const k = 1 - Math.exp(-dt * 16);
      L.vx += (mx * SP - L.vx) * k;
      L.vz += (mz * SP - L.vz) * k;
      const px = L.x,
        pz = L.z;
      /* اندفاع الضربة (يتلاشى)، والأجسام ما تتداخل */
      const kd = Math.exp(-dt / C.HT);
      let ax = L.vx * dt + L.kx * C.HT * (1 - kd),
        az = L.vz * dt + L.kz * C.HT * (1 - kd);
      L.kx *= kd;
      L.kz *= kd;
      if (can)
        (st.P || []).forEach((o) => {
          if (o.me || o.dead || o.id === H.by || o.id === H.prey) return;
          const ox = L.x - o.x,
            oz = L.z - o.z,
            d = Math.hypot(ox, oz);
          if (d < 0.7 && d > 0.01) (ax += (ox / d) * (0.7 - d) * dt * 5), (az += (oz / d) * (0.7 - d) * dt * 5);
        });
      if (H.by) ([ax, az] = GR.drag(L, st.P, H.by, dt)), (L.vx = L.vz = L.kx = L.kz = 0);
      [L.x, L.z] = clampR(L.x + ax, L.z + az);
      const rvx = (L.x - px) / Math.max(dt, 1e-3),
        rvz = (L.z - pz) / Math.max(dt, 1e-3);
      if (can) {
        let jn = 0;
        const rdy = L.j + (C.JT + C.CDJ) * 1000;
        /* الضغطة قبل ما ينزل بشوي تنحفظ له، وما تضيع ضغطة لو الجهاز بطيء */
        if (L.want && now >= rdy) {
          if (rdy - L.want <= C.BUF) {
            L.j = jn = Math.round(now);
            sfx(api, "jumpUp");
          }
          L.want = 0;
        }
        const y = jumpY(L.j, now);
        /* لمستني؟ نوقف على طول، والهوست يأكد */
        A.forEach(([o, len], i) => {
          const a = f.a + o;
          const H = lift(v.seed, ts, i);
          if (touch(a, len, L.x, L.z, y, 0, H) && now > Math.max(L.im, me.im || 0) && !GR.pguard(me, now)) {
            if (me.sh && !L.shT) {
              /* الدرع: ينقذني على طول والهوست يأكد */
              L.shT = now;
              L.im = now + C.IMM;
              L.sb = Math.round(now);
              pop(el, "🛡️ الدرع أنقذك!", "near");
              sfx(api, "shieldUp");
            } else L.burn = Math.round(now);
          }
          const al = L.x * Math.cos(a) + L.z * Math.sin(a),
            c = L.x * Math.sin(a) - L.z * Math.cos(a);
          if (al > 0 && L.cr[i] != null && L.cr[i] * c < 0 && Math.abs(c) < 1 && !L.burn && len > 8) {
            if (!H.hi && H.on) st.near = { t: now + 160, y, n: (st.near && st.near.n) || 0 };
          }
          L.cr[i] = al > 0 ? c : null;
        });
        if (L.shT && now - L.shT > 1500) L.shT = 0;
        if (st.near && now > st.near.t && st.near.y >= 0) {
          const g = st.near.y - (C.BY + C.BR);
          st.near.y = -1;
          if (g < 0.12) pop(el, "😱 نفذت بجلدك!", "near"), sfx(api, "sparkle");
        }
        if (L.burn) {
          sfx(api, "burn");
          L.bt = performance.now();
          const b = el.querySelector('[data-fr="burn"]');
          b.className = "fr-burn";
          void b.offsetWidth;
          b.className = "fr-burn on";
          try {
            navigator.vibrate && navigator.vibrate(120);
          } catch (e) {}
        }
        L.air = y > 0 ? 1 : (L.air && sfx(api, "land"), 0);
        const pn = performance.now();
        const mvg = Math.hypot(rvx, rvz) > 0.05;
        if (jn || L.burn || L.sb || pn - L.sent > (Math.hypot(L.kx, L.kz) > 0.5 ? 45 : mvg || L.mvg ? (api.ms ? api.ms() : 100) : 180)) {
          L.sent = pn;
          L.mvg = mvg;
          L.q.push([Math.round(now), +L.x.toFixed(3), +L.z.toFixed(3), +rvx.toFixed(2), +rvz.toFixed(2)]);
          L.q = L.q.slice(-3);
          const M = { r: v.rd, s: L.q, j: L.j || 0, b: L.burn || L.sb || 0 };
          if (api.fast) api.fast("mv", M);
          if (!api.fast || L.burn || L.sb) api.send("mv", M);
          L.sb = 0;
        }
      } else if (L.burn && performance.now() - L.bt > 1600) L.burn = 0; /* الهوست ما أكد: كمّل */
      if (Math.hypot(L.vx, L.vz) > 0.3 && now - L.pn > 260 && !H.by && !H.prey) L.h = Math.atan2(rvx, rvz);
    }
    const sm = el.querySelector('[data-fr="stm"]');
    if (sm && L) {
      const q = Math.round((L.en == null ? 1 : L.en) * 50),
        c = q + "|" + L.rn;
      if (sm._q !== c) (sm._q = c), (sm.querySelector("b").style.width = q * 2 + "%"), sm.classList.toggle("on", !!L.rn), sm.classList.toggle("low", q < 12);
    }
    el._dg = () => {
      const l = el._st.loc,
        K = el._st.keys;
      GR.evade(el._st, {
        ok: can && !l.burn,
        dir: [el._st.joy[0] + (K.d ? 1 : 0) - (K.a ? 1 : 0), el._st.joy[1] + (K.s ? 1 : 0) - (K.w ? 1 : 0)],
        go(x, z) {
          l.kx = (x * C.HD) / C.HT;
          l.kz = (z * C.HD) / C.HT;
          l.st = 0;
        },
      });
    };
    GR.button(el, L, H, now, can && !!aim(st, GR.C.R), can);
    /* زر الضربة: دائرة التبريد، ويضوي لما يكون فيه أحد بالمدى */
    const hb = el.querySelector('[data-fr="hit"]');
    if (hb && L) {
      const k = L.hw ? Math.max(0, Math.min(1, (L.hc - now) / L.hw)) : 0,
        q = Math.round(k * 40);
      if (hb._q !== q) (hb._q = q), hb.style.setProperty("--cd", q * 9 + "deg"), hb.classList.toggle("wait", q > 0);
      const on = can && !q && !!aim(st);
      if (hb._o !== on) (hb._o = on), hb.classList.toggle("near", on);
      const g = me && me.gl ? 1 : 0;
      if (hb._g !== g) (hb._g = g), hb.classList.toggle("big", !!g);
    }
    /* الباقين: توقع لمكانهم الحين من آخر سرعة، وقفزتهم من وقتها الفعلي (تطابق النار) */
    const P = v.ps.map((p, i) => {
      const F = (st.fx || {})[p.pid] || {};
      const o = {
        sh: p.sh && !(p.pid === api.me && L && L.shT) ? 1 : 0, gl: p.gl ? 1 : 0, sp: now < (p.sp || 0) ? 1 : 0, cr: v.cr === p.t && !p.d ? 1 : 0,
        pn: (now - ((p.pid === api.me && L ? L.pn : F.pn) || 0)) / 1000, gn: (now - ((p.pid === api.me && L ? L.gn : F.gn) || 0)) / 1000, ht: (now - (F.ht || 0)) / 1000, hx: F.hx, hz: F.hz, hm: F.hm, gu: (now - (F.gu || 0)) / 1000, sv: (now - (F.sv || 0)) / 1000, itk: (now - (F.it || 0)) / 1000, id: p.pid, av: p.av, col: colOf(v, p), me: p.pid === api.me ? 1 : 0, dead: p.d || 0 };
      if (p.d) return Object.assign(o, { x: p.x, z: p.z, y: 0, k: (now - p.d) / 1000, a: v.seed ? fire(v.seed, v.a0, (p.d - v.t0) / 1000).a : 0 });
      if (o.me && L) return Object.assign(o, { x: L.x, z: L.z, h: L.h, y: live || v.ph === "rres" ? jumpY(L.j, now) : 0, jt: L.j, burn: L.burn });
      if (p.s) {
        /* مكانه الناعم بين آخر عيّنتين (متأخر جزء بسيط حسب الاتصال) */
        const m = TFM_MV.at((st.mv = st.mv || {}), p.pid, p.s, now, { ex: 0.25 });
        [o.x, o.z] = run ? clampR(m[0], m[1]) : [p.s[1], p.s[2]];
        o.sm = 1;
        o.y = jumpY(p.j, now - Math.min(m[4], 110));
        o.jt = p.j;
        if (Math.hypot(m[2], m[3]) > 0.3 && (o.ht > 0.6 || o.ht < 0)) o.h = Math.atan2(m[2], m[3]);
      } else {
        const a = (i / v.ps.length) * TAU + 0.6;
        o.x = Math.cos(a) * 6.2;
        o.z = Math.sin(a) * 6.2;
      }
      o.win = v.ph === "rres" && v.res && v.res.win.includes(p.t) ? 1 : 0;
      return o;
    });
    if (run) GR.pose(v, P, now);
    st.P = P;
    if (!st.g3) return;
    st.g3.update({ lift: A.map((_, i) => (v.seed && ts > 0 ? lift(v.seed, ts, i) : { h: C.BY, on: 1, hi: 0, warn: 0 })), items: live ? itemsAt(v.seed, ts, v.tk).map((o) => ({ i: o.i, k: o.k, x: o.x, z: o.z, u: ts - o.t, l: C.ITL - (ts - o.t) })) : [], now, dt, f, arms: A, P, warn: live ? f.warn : 0, hot: live ? 1 : 0 });
  }
  function bind(el) {
    if (el._frB) return;
    el._frB = 1;
    const st = el._st;
    const KM = { KeyW: "w", ArrowUp: "w", KeyS: "s", ArrowDown: "s", KeyA: "a", ArrowLeft: "a", KeyD: "d", ArrowRight: "d" };
    const kd = (e) => {
      if (!el.isConnected) return document.removeEventListener("keydown", kd), document.removeEventListener("keyup", ku);
      if (st.key !== "live" || (e.target && /INPUT|TEXTAREA|SELECT/.test(e.target.tagName))) return;
      if (e.code === "Space") {
        e.preventDefault();
        if (!e.repeat) doJump(el);
      } else if (e.code === "KeyF" || e.code === "KeyJ" || e.code === "KeyE") {
        e.preventDefault();
        if (!e.repeat) doHit(el);
      } else if (e.code === "KeyG") {
        e.preventDefault();
        doGrab(el, e.repeat ? 1 : 0);
      } else if (/^Shift/.test(e.code)) st.keys.run = 1;
      else if (KM[e.code]) {
        e.preventDefault();
        st.keys[KM[e.code]] = 1;
      }
    };
    const ku = (e) => (/^Shift/.test(e.code) ? (st.keys.run = 0) : KM[e.code] && (st.keys[KM[e.code]] = 0));
    document.addEventListener("keydown", kd);
    document.addEventListener("keyup", ku);
    window.addEventListener("blur", () => (st.keys = {}));
    let jp = null;
    const mv = (e) => {
      const dx = e.clientX - jp.x,
        dy = e.clientY - jp.y,
        d = Math.hypot(dx, dy) || 1,
        k = Math.min(1, d / jp.R);
      jp.j.querySelector("i").style.transform = `translate(${(dx / d) * k * jp.R}px,${(dy / d) * k * jp.R}px)`;
      st.joy = k < 0.18 ? [0, 0] : [(dx / d) * k, (dy / d) * k];
      st.jr = d > jp.R * (st.jr ? 1 : 1.15); /* سحب العصا برا الدائرة = ركض */
      jp.j.classList.toggle("run", !!st.jr);
    };
    el.addEventListener("pointerdown", (e) => {
      if (e.target.closest('[data-fr="jump"]')) {
        e.preventDefault();
        doJump(el);
        return;
      }
      if (e.target.closest('[data-fr="grab"]') || (e.pointerType === "mouse" && e.button === 2 && e.target.closest(".fr-stage"))) {
        e.preventDefault();
        doGrab(el);
        GR.latch(e, () => { const v = st.v; if (el.isConnected && v && v.ps && GR.me(v, st.api.me, st.api.now()).prey) st.api.send("rel", { r: v.rd }); }, () => doHit(el), () => el.isConnected && doGrab(el, 1));
        return;
      }
      if (e.target.closest('[data-fr="hit"]') || (e.pointerType === "mouse" && e.button === 0 && e.target.closest(".fr-stage") && !el.querySelector(".is-touch"))) {
        e.preventDefault();
        doHit(el);
        return;
      }
      if (jp || !e.target.closest('[data-fr="jz"],[data-fr="joy"]')) return;
      e.preventDefault();
      const j = el.querySelector('[data-fr="joy"]'),
        s = el.querySelector('[data-fr="stage"]').getBoundingClientRect(),
        R = j.offsetWidth / 2;
      const x = Math.max(s.left + R + 4, Math.min(s.right - R, e.clientX)),
        y = Math.max(s.top + R, Math.min(s.bottom - R - 4, e.clientY));
      j.style.left = x - s.left - R + "px";
      j.style.top = y - s.top - R + "px";
      j.style.bottom = "auto";
      jp = { id: e.pointerId, j, x, y, R };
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
      jp.j.classList.remove("run");
      jp = null;
      st.jr = 0;
      st.joy = [0, 0];
    };
    el.addEventListener("pointerup", up);
    el.addEventListener("pointercancel", up);
    el.addEventListener("contextmenu", (e) => e.target.closest(".fr-stage") && e.preventDefault());
  }
  window.TFM_FIRE = SIM;
})();
