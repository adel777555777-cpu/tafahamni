/* =====================================================================
   أرض الحمم (tile) — ساحة 8×8 بلاطات، مجموعات منها تحمر ثم تطيح وما ترجع.
   اللي يطيح يطلع من الجولة، وآخر ناجي يفوز.
   · كل موجة تطيّح من الوسط ومن الأطراف، والساحة تصغر مع الوقت.
   · جدول السقوط دالة ثابتة من الـseed: كل الأجهزة تحسب نفس البلاطات بنفس اللحظة بدون إرسالها،
     وما له علاقة بأماكن اللاعبين (ما يستهدف أحد).
   · كل لاعب يحاكي حركته محليًا بدون تأخير، والحكم عند الهوست على الخط الزمني لكل لاعب.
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
    N: 8, T: 1.6, P: 1.65, H: 6.6, /* الشبكة: العدد، مقاس البلاطة، المسافة بين المراكز، نصف الضلع */
    PR: 0.23, M: 0.14, MH: 0.36, COY: 110, HCOY: 280, /* هامش الوقوف على الحافة (اللاعب والحكم) ومهلة الحافة */
    SPD: 4.2, AC: 24, DC: 30, AIR: 0.65, JV: 6.2, G: 18, JT: (2 * 6.2) / 18, CDJ: 0.1, BUF: 160,
    SAFE0: 3, WARN: [2.2, 1.9, 1.6, 1.35], GAP: [3.6, 3.2, 3.2, 2.9], FR: [0.16, 0.17], TW: [2, 1.7], TD: 2.1, /* الموجات الراجعة: إنذارها، ومدة بقاء البلاطات تحت */ SEQ: [3, 3], RW: [2.8, 2.5], LAST: 5, /* مراحل الصعوبة، ومدة آخر بلاطة */
    CD: 3600, RRES: 6000, SAME: 60, LATE: 900,
    HR: 1.4, HCD: 850, HD: 1.45, HTD: 1.95, HDG: 3.1, HT: 0.23, STUN: 240, HWT: 90, HLK: 380, SAFE: 950, /* الدفعة: المدى، التبريد، المسافة (والقفاز الكبير)، الاندفاع، الدوخة، الحماية بعدها */
    KOT: 3000, SPK: 1.35, SPT: 5000, ITL: 7, ITR: 0.75,
    GLT: 8000, SHT: 6000, AMMO: 3, GUNR: 9, GCD: 750, WVR: 3.6, /* القفازات، الدرع، طلقات مسدس القفاز ومداه، مدى موجة الدفع */
  };
  /* ---------------- المحاكاة المشتركة (هوست وأجهزة) ---------------- */
  function rng(s) {
    return () => ((s = (s + 0x6d2b79f5) | 0), (s = Math.imul(s ^ (s >>> 15), 1 | s)), (s ^= s + Math.imul(s ^ (s >>> 7), 61 | s)), ((s ^ (s >>> 14)) >>> 0) / 4294967296);
  }
  const memo = {};
  const NB = (i) => {
    const r = (i / C.N) | 0,
      c = i % C.N,
      L = [];
    if (r) L.push(i - C.N);
    if (r < C.N - 1) L.push(i + C.N);
    if (c) L.push(i - 1);
    if (c < C.N - 1) L.push(i + 1);
    return L;
  };
  const cen = (i) => [((i % C.N) + 0.5) * C.P - C.H, (((i / C.N) | 0) + 0.5) * C.P - C.H];
  /* المتبقي لازم يكون قطعة وحدة متصلة، وكل بلاطة حمراء قريبة كفاية من بر الأمان */
  function fair(up, out, D) {
    const ok = [...up].filter((i) => !out.has(i));
    if (!ok.length) return false;
    const seen = new Set([ok[0]]),
      q = [ok[0]];
    while (q.length) NB(q.pop()).forEach((j) => up.has(j) && !out.has(j) && !seen.has(j) && (seen.add(j), q.push(j)));
    if (seen.size !== ok.length) return false;
    let f = ok,
      d = 0;
    const far = new Set(ok);
    while (f.length && d < D) {
      d++;
      const n = [];
      f.forEach((i) => NB(i).forEach((j) => up.has(j) && !far.has(j) && (far.add(j), n.push(j))));
      f = n;
    }
    return far.size === up.size;
  }
  /* جدول الجولة: W = الموجات [إنذار، سقوط، البلاطات]. الـseed الفردي = سرعة أعلى */
  function plan(seed) {
    if (memo[seed]) return memo[seed];
    const r = rng(seed),
      k = seed & 1 ? 0.78 : 1,
      n2 = C.N * C.N,
      up = new Set(Array.from({ length: n2 }, (_, i) => i)),
      W = [],
      wa = Array(n2).fill(1e9),
      fa = Array(n2).fill(1e9),
      tmp = Array.from({ length: n2 }, () => []);
    const pick = (S) => [...S][Math.floor(r() * S.size)];
    /* حلقة البلاطة: 0 = الطرف … 3 = الوسط */
    const ring = (i) => Math.min(i % C.N, C.N - 1 - (i % C.N), (i / C.N) | 0, C.N - 1 - ((i / C.N) | 0));
    let lv = 0;
    /* كم بلاطة لازم تبقى متصلة داخل كل مرحلة جاية (الساحة الأصغر) */
    const KEEP = [0, 13, 5];
    const good = (out, D) => {
      if (!fair(up, out, D)) return false;
      for (let q = lv + 1; q < KEEP.length; q++) {
        const box = new Set([...up].filter((i) => ring(i) >= q)),
          o = new Set([...out].filter((i) => box.has(i)));
        if (box.size - o.size < KEEP[q] || !fair(box, o, 99)) return false;
      }
      return true;
    };
    let t = C.SAFE0;
    const put = (out, w, gap, rg) => {
      const f = +(t + w).toFixed(3);
      out.forEach((j) => ((wa[j] = t), (fa[j] = f), up.delete(j)));
      W.push({ w: t, f, L: [...out], left: up.size, r: rg });
      t = +(t + gap).toFixed(3);
    };
    /* الموجات الراجعة: نقوش كبيرة تطيح مع بعض (أو تتابع مثل الموجة) ثم ترجع تطلع من الحمم.
       كل نقشة ترجّع تأخير البلاطة بالثواني، أو −1 = تبقى */
    let lastP = -1;
    const pats = () => {
      const p = r() < 0.5 ? 0 : 1,
        a = 1 + Math.floor(r() * 5),
        fl = r() < 0.5;
      return [
        (y, x) => (y % 2 === p ? 0 : -1) /* صفوف */,
        (y, x) => (x % 2 === p ? 0 : -1) /* أعمدة */,
        (y, x) => (((y >> 1) + (x >> 1)) % 2 === p ? 0 : -1) /* شطرنج */,
        (y, x) => ((y + (fl ? x : 7 - x) + p * 2) % 4 < 2 ? 0 : -1) /* مايل */,
        (y, x) => (ring(y * C.N + x) % 2 === p ? 0 : -1) /* حلقات */,
        (y, x) => (y === 3 || y === 4 || x === 3 || x === 4 ? 0 : -1) /* صليب */,
        (y, x) => ((y < 4) === (x < 4) === !!p ? 0 : -1) /* أرباع */,
        (y, x) => (x === a || x === a + 1 ? -1 : (fl ? y : 7 - y) * 0.2) /* موجة تمشي بالطول وفيها ممر آمن */,
        (y, x) => (y === a || y === a + 1 ? -1 : (fl ? x : 7 - x) * 0.2) /* موجة بالعرض */,
      ];
    };
    const swing = (s) => {
      const w = C.TW[s] * k,
        D = Math.max(1, Math.floor(((w - 0.45) * C.SPD) / C.P));
      for (let q = 0; q < 24; q++) {
        const L = pats(),
          pi = Math.floor(r() * L.length);
        if (pi === lastP) continue;
        const dl = new Map();
        up.forEach((i) => {
          const d = L[pi]((i / C.N) | 0, i % C.N);
          if (d >= 0) dl.set(i, d);
        });
        /* فيه بر أمان كافي وقريب من كل بلاطة */
        const safe = [...up].filter((i) => !dl.has(i));
        if (dl.size < up.size * 0.3 || safe.length < 3) continue;
        const far = new Set(safe);
        let f = safe;
        for (let d = 0; d < D && f.length; d++) {
          const n = [];
          f.forEach((i) => NB(i).forEach((j) => up.has(j) && !far.has(j) && (far.add(j), n.push(j))));
          f = n;
        }
        if (far.size !== up.size) continue;
        lastP = pi;
        let mx = 0;
        dl.forEach((d, i) => ((mx = Math.max(mx, d)), tmp[i].push([+(t + d).toFixed(3), +(t + w + d).toFixed(3), +(t + w + d + C.TD).toFixed(3)])));
        W.push({ w: t, f: +(t + w).toFixed(3), L: [...dl.keys()], left: up.size - dl.size, r: 0, tmp: 1 });
        t = +(t + w + mx + C.TD + 0.45).toFixed(3);
        return;
      }
    };
    /* المراحل: موجات عشوائية، ثم الطرف كامل يطيح والساحة تصغر، وهكذا */
    C.SEQ.forEach((cnt, s) => {
      for (let i = 0; i < cnt; i++) {
        const w = C.WARN[s] * k,
          D = Math.max(1, Math.floor(((w - 0.5) * C.SPD) / C.P)),
          n = Math.max(1, Math.round(up.size * C.FR[s]));
        let out = null;
        for (let a = 0; a < 90 && !out; a++) {
          /* بقع متلاصقة من 2 إلى 6 بلاطات */
          const o = new Set(),
            mid = new Set([...up].filter((i) => ring(i) >= 2)),
            rim = new Set([...up].filter((i) => ring(i) < 2));
          /* كل موجة فيها من الوسط (بحساب، عشان يبقى وسط يطيح لآخر الجولة) والباقي من الأطراف */
          const nm = Math.min(mid.size, a < 60 ? 2 : 1);
          while (o.size < n) {
            const Z = o.size < nm ? mid : rim,
              top = o.size < nm ? nm : n;
            let c = pick(Z);
            for (let m = 2 + Math.floor(r() * 5); m > 0 && o.size < top; m--) {
              o.add(c);
              const x = NB(c).filter((j) => Z.has(j) && !o.has(j));
              if (!x.length) break;
              c = x[Math.floor(r() * x.length)];
            }
          }
          if (good(o, D)) out = o;
        }
        if (!out) {
          /* وحدة وحدة */
          out = new Set();
          for (let m = 0; m < 160 && out.size < n; m++) {
            const c = pick(up);
            if (out.has(c)) continue;
            out.add(c);
            if (!good(out, D)) out.delete(c);
          }
        }
        if (out.size) put(out, w, C.GAP[s] * k, 0);
        swing(s);
      }
      /* الطرف كامل: مهلته تطول لو الطريق للداخل أبعد */
      const out = new Set([...up].filter((i) => ring(i) === lv));
      let D = 1;
      while (D < 20 && !fair(up, out, D)) D++;
      const w = Math.max(C.RW[s] * k, (D * C.P) / C.SPD + 0.6);
      put(out, w, w + 2 * k, 1);
      lv++;
    });
    /* الختام داخل الوسط: مربعين مربعين ثم واحد واحد */
    while (up.size > 1) {
      let L = null;
      if (up.size > 5)
        for (let a = 0; a < 30 && !L; a++) {
          const c = pick(up),
            x = NB(c).filter((j) => up.has(j)),
            o = new Set(x.length ? [c, x[Math.floor(r() * x.length)]] : [c]);
          if (fair(up, o, 2)) L = [...o];
        }
      while (!L) {
        const c = pick(up);
        if (fair(up, new Set([c]), 1)) L = [c];
      }
      put(L, C.WARN[3] * k, C.GAP[3] * k, 0);
    }
    t += (C.LAST - C.GAP[3]) * k;
    put([...up], C.WARN[3] * k, 0, 0);
    return (memo[seed] = { W, wa, fa, tmp, end: W[W.length - 1].f });
  }
  /* حدث البلاطة بوقت t: [بداية الإنذار، السقوط، الرجوع (أو ما ترجع)] */
  function evOf(P, i, t) {
    if (t >= P.wa[i]) return [P.wa[i], P.fa[i], 1e9];
    for (const e of P.tmp[i]) if (t >= e[0] && t < e[2]) return e;
    return null;
  }
  const gone = (P, i, t) => {
    const e = evOf(P, i, t);
    return !!e && t >= e[1];
  };
  /* البلاطة اللي تحت القدم بوقت t (وفيه هامش للحافة)، أو -1 */
  function under(seed, t, x, z, m) {
    const P = plan(seed);
    const at = (a, b) => {
      const c = Math.floor((a + C.H) / C.P),
        r = Math.floor((b + C.H) / C.P);
      if (c < 0 || r < 0 || c >= C.N || r >= C.N) return -1;
      const i = r * C.N + c;
      return gone(P, i, t) ? -1 : i;
    };
    let i = at(x, z);
    if (i >= 0) return i;
    for (const [a, b] of [[m, 0], [-m, 0], [0, m], [0, -m], [m, m], [-m, m], [m, -m], [-m, -m]]) if ((i = at(x + a * (a && b ? 0.7 : 1), z + b * (a && b ? 0.7 : 1))) >= 0) return i;
    return -1;
  }
  const waveAt = (seed, t) => plan(seed).W.find((w) => t < w.f);
  const jumpY = (tj, t) => {
    const u = (t - tj) / 1000;
    return u > 0 && u < C.JT ? C.JV * u - (C.G * u * u) / 2 : 0;
  };
  const clampR = (x, z) => {
    const m = C.H - C.PR;
    return [Math.max(-m, Math.min(m, x)), Math.max(-m, Math.min(m, z))];
  };
  /* القوى: تطلع بس على بلاطات ما راح تطيح طول مدتها */
  const IT = {
    sp: ["⚡", "سرعة", "أسرع 5 ثواني"],
    gl: ["🥊", "القفاز الكبير", "8 ثواني ضرباتك تطيّر"],
    bg: ["🔫", "مسدس القفاز", "3 طلقات قفاز من بعيد"],
    sh: ["🛡️", "الدرع", "6 ثواني ما أحد يقدر يدفك"],
    wv: ["💨", "موجة الدفع", "تدف كل اللي حولك"],
  };
  const imemo = {};
  function items(seed) {
    if (imemo[seed]) return imemo[seed];
    const q = rng(seed ^ 0x3c6ef372),
      P = plan(seed),
      L = [];
    let t = 5 + q() * 2,
      n = 0;
    while (t < P.end - 8) {
      const ok = P.wa.map((w, i) => (w > t + C.ITL && !P.tmp[i].some((e) => e[1] < t + C.ITL && e[2] > t) ? i : -1)).filter((i) => i >= 0),
        c = q(),
        d = q();
      if (ok.length > 3) {
        const [x, z] = cen(ok[Math.floor(c * ok.length)]);
        /* أول غرض دايمًا مسدس القفاز */
        const k = !n++ ? "bg" : d < 0.2 ? "bg" : d < 0.45 ? "gl" : d < 0.66 ? "sp" : d < 0.82 ? "sh" : "wv";
        L.push({ i: L.length, t, k, x, z });
      }
      t += 4.5 + q() * 3;
    }
    return (imemo[seed] = L);
  }
  const itemsAt = (seed, ts, tk) => items(seed).filter((o) => ts >= o.t && ts < o.t + C.ITL && !(tk && tk[o.i]));
  const WIN_PTS = 100;
  const SIM = { evOf, C, plan, under, cen, waveAt, jumpY, clampR, IT, itemsAt };

  /* ---------------- الهوست ---------------- */
  const roster = (ctx) => N.SD().flatMap((t) => ctx.team(t).map((p) => ({ pid: p.pid, t, nm: p.name, av: p.av || "" })));
  const rint = (n) => crypto.getRandomValues(new Uint32Array(1))[0] % n;
  const team = () => N.MODE.md !== "ind";
  function newGame(G) {
    Object.assign(G, { applied: [], ph: "ready", gid: N.rid(6), pl: [], S: {}, rd: 0, pts: {}, wn: {}, sv: {}, bn: {}, ko: {}, ev: [], evi: 0, tk: {}, hist: [], res: null, final: null });
  }
  function startRound(G, ctx) {
    const now = ctx.now();
    G.seed = rint(5e8) * 2 + (G.lv === "f" ? 1 : 0);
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
        x = +(Math.cos(a) * 4.2).toFixed(2),
        z = +(Math.sin(a) * 4.2).toFixed(2);
      G.S[p.pid] = { s: [[G.t0, x, z, 0, 0]], j: [], e: G.t0, dead: 0, n: 0, x, z, sp: 0, gl: 0, sh: 0, am: 0, u: 0, fb: 0, hc: 0, kt: 0, kv: 0, hb: null };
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
  const lim = (G) => (plan(G.seed).end + C.JT + 1.2) * 1000;
  const waves = (G, t) => plan(G.seed).W.filter((w) => G.t0 + w.f * 1000 < t).length;
  /* فحص كل لاعب على خطه الزمني لين آخر معلومة وصلت منه (واللي ينقطع نكمل عليه بعد مهلة) */
  function advance(G, ctx) {
    if (G.ph !== "run") return false;
    const now = ctx.now(),
      end = G.t0 + lim(G);
    let ch = false;
    G.pl.forEach((p) => {
      const S = G.S[p.pid];
      if (S.dead) return;
      const lm = Math.min(end, Math.max(Math.min(S.s[S.s.length - 1][0], now), now - C.LATE));
      while (S.e < lm) {
        const t = Math.min(lm, S.e + 1000 / 120);
        const ts = (t - G.t0) / 1000;
        const [x, z] = posAt(S.s, t);
        let y = 0;
        for (let i = S.j.length - 1; i >= 0 && !y; i--) y = jumpY(S.j[i], t);
        /* ما تحته أرض: مهلة قصيرة (فرق النت والتقريب) ثم يطيح. وبلاغ اللاعب عن نفسه «طحت» مقبول على طول */
        if (y > 0 || GR.guard(S, t) || under(G.seed, ts, x, z, C.MH) >= 0) S.u = 0;
        else if (!S.u) S.u = t;
        S.e = t;
        const fb = S.fb && t >= S.fb;
        if (fb || (S.u && t - S.u > C.HCOY)) {
          S.dead = Math.round(fb ? S.fb : S.u);
          GR.free(G.S, p.pid, now);
          S.x = +x.toFixed(2);
          S.z = +z.toFixed(2);
          ctx.log(`🕳️ ${p.nm} طاح (بعد ${Math.round(ts)} ثانية)`, "act");
          /* تطييح: طاح بعد دفعة قريبة */
          const K = S.hb && t - S.hb.t < C.KOT && G.pl.find((q) => q.pid === S.hb.by);
          if (K) {
            const n = new Set(G.pl.map((q) => q.t)).size,
              pt = n > 2 ? (p.t === G.cr ? 2 : 1) : 0;
            G.ko[K.t] = (G.ko[K.t] || 0) + 1;
            if (pt) G.pts[K.t] = (G.pts[K.t] || 0) + pt;
            event(G, ctx, { k: "ko", a: K.pid, b: p.pid, p: pt });
            ctx.log(`🥊 ${K.nm} طيّح ${p.nm}${pt ? ` (+${pt})` : ""}`, "act");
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
    const over = G.t0 + lim(G);
    const done = live.length ? live.every((p) => G.S[p.pid].e >= over - 1) : true;
    /* جهة وحدة باقية: ننتظر لين نتأكد إنها ما احترقت بنفس اللحظة */
    const one = new Set(live.map((p) => p.t)).size <= 1 && last && live.every((p) => G.S[p.pid].e >= last + C.SAME);
    if (!done && !one) return false;
    endRound(G, ctx);
    return true;
  }
  function endRound(G, ctx) {
    const now = ctx.now(),
      INF = G.t0 + lim(G) + 1e6;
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
      S.n = waves(G, S.dead || now);
      G.sv[p.t] = (G.sv[p.t] || 0) + ((S.dead || Math.min(now, G.t0 + lim(G))) - G.t0) / 1000;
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
    ctx.log(`🟥 أرض الحمم · الجولة ${G.rd}: ${win.length === 1 ? "فاز " + N.teamName(win[0]) : "تعادل"}`, "sys");
  }
  /* الضربة: الهوست يتأكد من المدى والتبريد، ويبلّغ الكل باتجاه الدفع (والمضروب يطبقها على جهازه فورًا) */
  /* الأولوية لمن ضرب أول: الضربات تنتظر لحظة قصيرة وتترتب بوقت الضغطة الفعلي،
     واللي انضرب تنلغي ضربته وما يقدر يرد لين يتوازن */
  function strike(G, who, d, ctx, g) {
    const now = ctx.now();
    if (G.ph !== "run" || !d || d.r !== G.rd) return 0;
    const Q = (G.hq = G.hq || []);
    if (Q.some((h) => h.p === who.pid)) return 0;
    Q.push({ p: who.pid, g: g ? 1 : 0, d: { r: d.r, to: d.to, h: d.h }, at: now, t: num(d.t) ? Math.max(now - 260, Math.min(now, +d.t)) : now });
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
    /* معه مسدس القفاز: طلقة من بعيد */
    if (S.am > 0 && !pv) return shoot(G, who, d, ctx, S, me, T, B, now);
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
    if (now < (B.sh || 0)) return event(G, ctx, { k: "w", a: who.pid, b: T.pid, sh: 1 }), true;
    if (!pv && (GR.safe(B, now) || (B.hb && now - B.hb.t < C.SAFE))) return event(G, ctx, { k: "w", a: who.pid, dg: GR.dgd(B, T.pid, now) }), true;
    GR.free(G.S, T.pid, now);
    if (GR.held(B, now)) B.gu = Math.round(now);
    const big = now < (S.gl || 0) ? 1 : 0,
      D = +((big ? C.HDG : pv ? C.HTD : C.HD) * GR.soft(B, now)).toFixed(2);
    B.hb = { by: who.pid, t: now };
    B.kt = now + 1100;
    B.kv = Math.max(D, C.HD) / C.HT;
    event(G, ctx, { k: "h", a: who.pid, b: T.pid, dx: +(dx / l).toFixed(3), dz: +(dz / l).toFixed(3), D, m: big, th: pv ? 1 : 0 });
    return true;
  }
  /* يطبّق الدفعة على المضروب */
  function knock(G, ctx, by, pid, B, D, dx, dz, now) {
    const l = Math.hypot(dx, dz) || 1;
    GR.free(G.S, pid, now);
    if (GR.held(B, now)) B.gu = Math.round(now);
    B.hb = { by, t: now };
    B.kt = now + 1100;
    B.kv = Math.max(D, C.HD) / C.HT;
    event(G, ctx, { k: "h", a: by, b: pid, dx: +(dx / l).toFixed(3), dz: +(dz / l).toFixed(3), D, m: 1, th: 0 });
  }
  function shoot(G, who, d, ctx, S, me, T, B, now) {
    if (now - S.hc < C.GCD - 250) return 0;
    S.hc = now;
    S.am--;
    const p = S.s[S.s.length - 1];
    let pid = 0,
      tx,
      tz;
    if (T && B && !B.dead && T.t !== me.t) {
      const q = B.s[B.s.length - 1];
      if (Math.hypot(q[1] - p[1], q[2] - p[2]) <= C.GUNR + 1.2) (pid = T.pid), (tx = q[1]), (tz = q[2]);
    }
    if (!pid) {
      const h = num(d.h) ? d.h : 0;
      (tx = p[1] + Math.sin(h) * C.GUNR), (tz = p[2] + Math.cos(h) * C.GUNR);
    }
    const stop = pid && now < (B.sh || 0);
    event(G, ctx, { k: "sh", a: who.pid, b: pid, x: +p[1].toFixed(2), z: +p[2].toFixed(2), tx: +tx.toFixed(2), tz: +tz.toFixed(2), sh: stop ? 1 : 0 });
    if (pid && !stop) knock(G, ctx, who.pid, pid, B, +(C.HDG * GR.soft(B, now)).toFixed(2), tx - p[1], tz - p[2], now);
    return true;
  }
  /* موجة الدفع: كل خصم قريب ينرمي لبرا */
  function blast(G, ctx, pid, S, now) {
    const me = G.pl.find((p) => p.pid === pid),
      a = S.s[S.s.length - 1];
    G.pl.forEach((p) => {
      const B = G.S[p.pid];
      if (p.t === me.t || !B || B.dead || now < (B.sh || 0)) return;
      const q = B.s[B.s.length - 1];
      if (Math.hypot(q[1] - a[1], q[2] - a[2]) <= C.WVR) knock(G, ctx, pid, p.pid, B, C.HTD, q[1] - a[1], q[2] - a[2], now);
    });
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
    id: "tile",
    title: "أرض الحمم",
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
    defaults: () => ({ lv: "n", rn: 3 }),
    setupHTML(o) {
      const S = (k, L, t, d) => `<div class="nx-opts"><b>${t}</b><div class="seg2">${L.map(([v, x]) => `<button type="button" data-nx="opt" data-k="${k}" data-v="${v}" aria-pressed="${String((o && o[k]) || d) === String(v)}">${x}</button>`).join("")}</div></div>`;
      return S("lv", [["n", "عادية"], ["f", "سريعة"]], "سرعة السقوط", "n") + S("rn", [[1, "جولة"], [3, "3 جولات"], [5, "5 جولات"]], "عدد الجولات", 3);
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
      const G = { lv: (o || {}).lv === "f" ? "f" : "n", rn: [1, 3, 5].includes(+(o || {}).rn) ? +o.rn : 3 };
      newGame(G);
      return G;
    },
    view(G, who, ctx) {
      const list = G.ph === "ready" ? roster(ctx) : G.pl;
      const v = { ph: G.ph, gid: G.gid, rd: G.rd, RN: G.rn, lv: G.lv, t0: G.t0 || 0, seed: G.seed || 0, team: team() ? 1 : 0, ev: G.ph === "run" ? G.ev : [], tk: G.tk || {}, cr: G.ph === "run" ? G.cr : -1 };
      v.ps = list.map((p) => {
        const S = G.S[p.pid],
          o = { pid: p.pid, t: p.t, nm: p.nm, av: p.av, on: ctx.online(p.pid) ? 1 : 0, pts: G.pts[p.t] || 0, ko: G.ko[p.t] || 0 };
        if (S) {
          const l = S.s[S.s.length - 1];
          Object.assign(o, { s: l, j: S.j[S.j.length - 1] || 0, d: S.dead, n: S.n, sp: S.sp, gl: S.gl, sh: S.sh || 0, am: S.am || 0 });
          if (S.dead) (o.x = S.x), (o.z = S.z);
          GR.out(S, o, ctx.now());
        }
        return o;
      });
      if (G.ph === "rres" || G.ph === "final") v.res = G.res;
      if (G.ph === "rres") v.resAt = G.resAt;
      if (G.ph === "final") v.final = G.final;
      if (who.role === "host") {
        v.status = list.map((p) => ({ pid: p.pid, sd: p.t, r: "", x: G.ph === "ready" ? "جاهز" : G.S[p.pid] && G.S[p.pid].dead ? "🕳️ طاح" : "ناجي", ok: true, now: false }));
        v.ctl = G.ph === "ready" ? [{ c: "start", t: "▶ ابدأ أرض الحمم" }] : G.ph === "rres" ? [{ c: "next", t: "⏩ الجولة الجاية الحين", ghost: true }] : G.ph === "final" ? [{ c: "redo", t: "🔁 إعادة اللعبة", ghost: true }] : [];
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
      if (num(d.b) && d.b > G.t0 && d.b <= now + 150 && now - d.b < 1500) S.fb = Math.round(d.b);
      (Array.isArray(d.s) ? d.s.slice(-4) : []).forEach((q) => {
        if (!Array.isArray(q) || !q.every(num)) return;
        const l = S.s[S.s.length - 1];
        let [t, x, z, vx, vz] = q.map(Number);
        if (t <= l[0] || t > now + 150 || t < G.t0) return;
        /* السرعة: ما يتعدى أقصى مسافة ممكنة من آخر مكان مقبول */
        const mx = ((C.SPD * 1.12 * (t < S.sp + 250 ? C.SPK : 1) + (t < S.kt ? S.kv : 0)) * (t - l[0])) / 1000 + 0.12,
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
        event(G, ctx, { k: "it", a: who.pid, it: o.k });
        if (o.k === "sp") S.sp = Math.round(now + C.SPT);
        else if (o.k === "gl") S.gl = Math.round(now + C.GLT);
        else if (o.k === "sh") S.sh = Math.round(now + C.SHT);
        else if (o.k === "bg") S.am = C.AMMO;
        else if (o.k === "wv") blast(G, ctx, who.pid, S, now);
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
        ctx.log("🟥 أرض الحمم: بدأت", "sys");
        return true;
      }
      if (c === "next" && G.ph === "rres") {
        G.resAt = ctx.now();
        return true;
      }
      if (c === "redo" && G.ph === "final") {
        (G.applied || []).forEach(([t, p]) => ctx.add(t, -p, "إعادة أرض الحمم: سحب المكافأة"));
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
          ["sp", "u", "fb", "hc", "kt"].forEach((k) => S[k] && (S[k] += gap));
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
            if (ctx.add(t, WIN_PTS, "أرض الحمم: آخر ناجي", `tile:${G.gid}:${t}`)) G.applied.push([t, WIN_PTS]);
          });
          ctx.log("🟥 أرض الحمم: انتهت اللعبة", "sys");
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
        st.loc = me && me.s && !me.d ? { x: me.s[1], z: me.s[2], vx: 0, vz: 0, h: Math.atan2(-me.s[1], -me.s[2]), j: 0, q: [], sent: 0, want: 0, burn: 0, un: 0, wt: 0, wf: 0, y: 0, kx: 0, kz: 0, st: 0, hc: 0, hw: 0, pn: 0 } : null;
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
    return `<div class="frx ti${matchMedia("(pointer:coarse)").matches ? " is-touch" : ""}">
<div class="fr-stage" data-fr="stage"><canvas class="fr-cv" aria-label="ساحة أرض الحمم"></canvas>
<div class="fr-top"><div class="fr-chip" data-fr="rd"></div><div class="ti-nx" data-fr="nx"><small></small><b dir="ltr"></b><i><u></u></i></div><div class="fr-chip fr-tm" data-fr="tm"></div></div>
<div class="fr-ros" data-fr="ros"></div>
<div class="fr-cd" data-fr="cd" aria-live="polite"></div><div class="fr-msg" data-fr="msg" aria-live="polite"></div><div class="fr-pop" data-fr="pop"></div><div class="fr-burn" data-fr="burn"></div>
<div class="fr-jz" data-fr="jz"></div><div class="fr-joy" data-fr="joy"><i></i></div><button type="button" class="fr-jump" data-fr="jump"><b>اقفز</b></button><button type="button" class="fr-hit" data-fr="hit" aria-label="بوكس"><span>🥊</span><b>بوكس</b><kbd>F</kbd></button>${GR.html()}
<div class="fr-load" data-fr="load"><i></i><b>جاري تجهيز الساحة…</b></div></div>
<p class="fr-help">الحركة: <kbd>W</kbd><kbd>A</kbd><kbd>S</kbd><kbd>D</kbd> أو الأسهم · القفز: <kbd>مسافة</kbd> · البوكس: <kbd>F</kbd> أو كليك · المسك: <kbd>G</kbd> أو كليك يمين · التفادي: <kbd>C</kbd></p></div>`;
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
      v.ps.map((p) => `<div class="fr-pc${p.d ? " out" : ""}${p.pid === api.me ? " me" : ""}" style="--tc:${colOf(v, p)}"><img src="${avI(p.av)}" alt=""><span><b>${esc(p.nm)}</b><small>${p.d ? "🕳️ طاح" : "ناجي"}${v.team ? "" : ` · ${p.pts} نقطة`}</small></span>${p.d ? "" : `<em>${p.gl > api.now() ? "🥊" : ""}${p.am > 0 ? "🔫" : ""}${p.sh > api.now() ? "🛡️" : ""}${p.sp > api.now() ? "⚡" : ""}</em>`}</div>`).join(""),
    );
    let m = "";
    if (v.ph === "ready") m = "استعدوا…";
    else if (v.ph === "rres" && v.res) {
      const nm = (t) => esc(N.teamName(t));
      m = `<strong>${v.res.win.length === 1 ? `👑 ${nm(v.res.win[0])} آخر ناجي!` : "🤝 تعادل! طاحوا بنفس اللحظة"}</strong><ol>${v.res.rk.map((r) => `<li style="--tc:${TC[r.t]}"><i>${r.r}</i><b>${nm(r.t)}</b><span>${r.s < 0 ? "صمد للنهاية" : r.s + " ث"}</span><em dir="ltr">+${r.p}</em></li>`).join("")}</ol><small>${v.res.more ? "الجولة الجاية بعد شوي…" : "النتيجة النهائية بعد شوي…"}</small>`;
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
      pop(el, "🕳️ طحت! تفرّج على الباقين", "bad");
    }
  }
  function finalHTML(v, api) {
    const F = v.final || [],
      nm = (t) => esc(N.teamName(t));
    const av = (t) => avI((v.ps.find((p) => p.t === t) || {}).av);
    const w = F[0];
    return `<div class="frx fr-final"><h2>المربعات <b>المتساقطة</b></h2><h3>👑 ${w ? nm(w.t) : ""} آخر الناجين</h3><table><thead><tr><th>#</th><th>اللاعب</th><th>النقاط</th><th>جولات فاز فيها</th><th>مجموع الصمود</th><th>طيّح</th><th>موجات نجا منها</th></tr></thead><tbody>${F.map((r, i) => `<tr class="${i ? "" : "win"}" style="--tc:${TC[r.t]}"><td>${i + 1}</td><td><img src="${av(r.t)}" alt=""> ${nm(r.t)}</td><td>${r.p}</td><td>${r.w}</td><td>${r.s} ث</td><td>${r.k || 0}</td><td>${r.n}</td></tr>`).join("")}</tbody></table></div>`;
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
    if (!window.TILE3D) await loadScript("js/tile3d.js" + b);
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
      st.g3 = window.TILE3D.create(window.THREE, el.querySelector(".fr-cv"), SIM);
      ld.hidden = true;
    } catch (e) {
      console.warn("tile3d", e);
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
      if (e.k === "sh") {
        st.g3 && st.g3.shot && st.g3.shot(e.x, e.z, e.tx, e.tz);
        sfx(api, "whoosh");
        if (e.sh) pop(el, `🛡️ درع ${nmOf(v, e.b)} صدّها`, "near");
        return;
      }
      if (e.k === "w" && e.sh) pop(el, `🛡️ درع ${nmOf(v, e.b)} صدّها`, "near");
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
      } else if (e.k === "ko") pop(el, `💥 ${nmOf(v, e.a)} طيّح ${nmOf(v, e.b)}!${e.p ? ` +${e.p}` : ""}`, e.b === me ? "bad" : "near"), e.a === me && sfx(api, "win");
    });
  }
  /* أقرب خصم قدامي داخل المدى (لو ما فيه قدامي ناخذ الأقرب إذا ملاصق) */
  function aim(st, R, cone) {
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
      const f = (dx * Math.sin(L.h) + dz * Math.cos(L.h)) / (d || 1);
      if (cone && f < cone && d > C.HR) return;
      const sc = d + (1 - f) * 0.7;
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
      gun = !H.prey && me.am > 0,
      T = pq ? { id: pq.id, h: Math.atan2(pq.x - L.x, pq.z - L.z) } : gun ? aim(st, C.GUNR, 0.55) : aim(st);
    L.pn = now;
    L.hw = gun ? C.GCD : T ? C.HCD : 550;
    L.hc = now + L.hw;
    if (T) {
      L.h = T.h;
    }
    st.api.send("hit", { r: v.rd, to: T ? T.id : 0, t: Math.round(now), h: +L.h.toFixed(3) });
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
    GR.C.D = 0.9; /* بُعد الممسوك حسب مقاس الشخصية */
    const st = el._st,
      v = st.v,
      api = st.api,
      L = st.loc;
    const now = api.now(),
      ts = (now - v.t0) / 1000;
    const run = v.ph === "run",
      live = run && ts >= 0;
    const me = v.ps.find((p) => p.pid === api.me);
    /* وقت المشهد: يتجمد عند نهاية الجولة */
    const tz = run ? ts : v.seed && v.ph === "rres" ? Math.min(ts, (((v.res && v.res.at) || now) - v.t0) / 1000) : -9;
    const W = v.seed ? waveAt(v.seed, Math.max(0, tz)) : null;
    /* العد التنازلي */
    const cd = el.querySelector('[data-fr="cd"]');
    let ct = "";
    if (run && ts < 0.8) ct = ts < 0 ? (ts > -3 ? String(Math.ceil(-ts)) : "") : "اهرب من الأحمر!";
    if (st.cdn !== ct) {
      st.cdn = ct;
      cd.textContent = ct;
      cd.className = "fr-cd" + (ct ? " on" : "") + (ts >= 0 ? " go" : "");
      if (/^\d$/.test(ct)) sfx(api, "count");
      else if (ct) sfx(api, "go");
    }
    /* لوحة العد: كم باقي ويطيح الأحمر */
    const tm = el.querySelector('[data-fr="tm"]'),
      left = W ? W.left + W.L.length : v.seed ? 0 : 64,
      tt = run ? `🟫 ${left}` : "";
    if (tm.textContent !== tt) tm.textContent = tt;
    tm.hidden = !tt;
    const nx = el.querySelector('[data-fr="nx"]'),
      red = !!(live && W && ts >= W.w),
      lf = W ? W.f - ts : 0;
    nx.hidden = !(live && W);
    if (live && W) {
      const a = red ? (W.r ? "الساحة تصغر خلال" : W.tmp ? "🌋 نص الساحة ينزل خلال" : "المربعات تسقط خلال") : W.left ? "استعد…" : "آخر مربع!",
        b = red ? Math.max(0, lf).toFixed(1) : "";
      if (nx.children[0].textContent !== a) nx.children[0].textContent = a;
      if (nx.children[1].textContent !== b) nx.children[1].textContent = b;
      nx.classList.toggle("red", red);
      nx.classList.toggle("hot", red && lf < 0.6);
      nx.querySelector("u").style.width = (red ? Math.max(0, lf / (W.f - W.w)) * 100 : 0) + "%";
    }
    /* أصوات الموجة: إنذار، نبض متسارع، سقوط */
    if (live) {
      const wi = W ? W.f : 1e9,
        p = red ? (lf < 0.5 ? 10 + Math.floor((0.5 - lf) / 0.125) : lf < 1.1 ? 2 : 1) : 0;
      if (st.wi !== wi || st.wr !== st.rk) {
        if (st.wr === st.rk && st.wi < 1e9 && ts - st.wi < 1) {
          sfx(api, "tileFall");
          /* كنت على مربع أحمر قبل السقوط بلحظة ونجوت */
          if (L && me && !me.d && now - L.wt < 260) L.wf = now + 170;
        }
        st.wi = wi;
        st.wr = st.rk;
        st.wp = 0;
      }
      if (p && p !== st.wp) (st.wp = p), sfx(api, p === 1 ? "tileWarn" : "tick");
      if (red && W.r && st.sw !== st.rk + W.f) (st.sw = st.rk + W.f), pop(el, "⚠️ الساحة تصغر… ادخل للوسط!", "bad"), sfx(api, "suspense");
      if (W && !W.left && red && st.fin !== st.rk) (st.fin = st.rk), pop(el, "⚡ آخر مربع بيطيح!", "bad");
    }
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
      const SP = C.SPD * (now < (me.sp || 0) ? C.SPK : 1) * (H.prey ? GR.C.SPD : 1);
      /* تسارع وتباطؤ حقيقي، والتحكم بالهواء أقل */
      const airb = jumpY(L.j, now) > 0,
        gx = mx * SP - L.vx,
        gz = mz * SP - L.vz,
        gd = Math.hypot(gx, gz),
        mxv = (m > 0.05 ? C.AC : C.DC) * (airb ? C.AIR : 1) * dt * (L.burn ? 0.15 : 1);
      if (gd > 1e-4) {
        const q = Math.min(1, mxv / gd);
        L.vx += gx * q;
        L.vz += gz * q;
      }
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
          if (d < 0.56 && d > 0.01) (ax += (ox / d) * (0.56 - d) * dt * 5), (az += (oz / d) * (0.56 - d) * dt * 5);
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
        /* تحتي أرض؟ فيه مهلة قصيرة على الحافة تقدر تقفز فيها */
        L.y = y;
        if (y > 0 || GR.pguard(me, now)) L.un = 0;
        else {
          const u = under(v.seed, ts, L.x, L.z, C.M);
          if (u >= 0) {
            L.un = 0;
            if (evOf(plan(v.seed), u, ts)) L.wt = now;
          } else if (!L.un) L.un = now;
          else if (now - L.un > C.COY) L.burn = Math.round(now);
        }
        if (L.wf && now > L.wf) {
          L.wf = 0;
          if (!L.burn && !L.un) pop(el, "😱 نفذت بجلدك!", "near"), sfx(api, "sparkle");
        }
        if (L.burn) {
          sfx(api, "fallOut");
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
        if (jn || L.burn || pn - L.sent > (Math.hypot(L.kx, L.kz) > 0.5 ? 45 : mvg || L.mvg ? (api.ms ? api.ms() : 100) : 180)) {
          L.sent = pn;
          L.mvg = mvg;
          L.q.push([Math.round(now), +L.x.toFixed(3), +L.z.toFixed(3), +rvx.toFixed(2), +rvz.toFixed(2)]);
          L.q = L.q.slice(-3);
          const M = { r: v.rd, s: L.q, j: L.j || 0, b: L.burn || 0 };
          if (api.fast) api.fast("mv", M);
          if (!api.fast || L.burn) api.send("mv", M);
        }
      } else if (L.burn && performance.now() - L.bt > 1600) L.burn = 0; /* الهوست ما أكد: كمّل */
      if (Math.hypot(L.vx, L.vz) > 0.3 && now - L.pn > 260 && !H.by && !H.prey) L.h = Math.atan2(rvx, rvz);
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
      const gun = me && me.am > 0,
        on = can && !q && !!aim(st, gun ? C.GUNR : 0, gun ? 0.55 : 0);
      if (hb._o !== on) (hb._o = on), hb.classList.toggle("near", on);
      const g = me && now < (me.gl || 0) ? 1 : 0,
        am = (me && me.am) || 0;
      if (hb._am !== am) (hb._am = am), hb.classList.toggle("gun", am > 0), (hb.dataset.am = am);
      if (hb._g !== g) (hb._g = g), hb.classList.toggle("big", !!g);
    }
    /* الباقين: توقع لمكانهم الحين من آخر سرعة، وقفزتهم من وقتها الفعلي (تطابق النار) */
    const P = v.ps.map((p, i) => {
      const F = (st.fx || {})[p.pid] || {};
      const o = {
        gl: now < (p.gl || 0) ? 1 : 0, sh: now < (p.sh || 0) ? 1 : 0, am: p.am || 0, sp: now < (p.sp || 0) ? 1 : 0, cr: v.cr === p.t && !p.d ? 1 : 0,
        pn: (now - ((p.pid === api.me && L ? L.pn : F.pn) || 0)) / 1000, gn: (now - ((p.pid === api.me && L ? L.gn : F.gn) || 0)) / 1000, ht: (now - (F.ht || 0)) / 1000, hx: F.hx, hz: F.hz, hm: F.hm, gu: (now - (F.gu || 0)) / 1000, itk: (now - (F.it || 0)) / 1000, id: p.pid, av: p.av, col: colOf(v, p), me: p.pid === api.me ? 1 : 0, dead: p.d || 0 };
      if (o.me && L && (L.burn || p.d)) return Object.assign(o, { x: L.x, z: L.z, h: L.h, y: 0, f: (now - (L.burn || p.d)) / 1000 });
      if (p.d) return Object.assign(o, { x: p.x, z: p.z, y: 0, f: (now - p.d) / 1000 });
      if (o.me && L) return Object.assign(o, { x: L.x, z: L.z, h: L.h, y: live || v.ph === "rres" ? jumpY(L.j, now) : 0, jt: L.j, win: v.ph === "rres" && v.res && v.res.win.includes(p.t) ? 1 : 0 });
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
        o.x = Math.cos(a) * 4.2;
        o.z = Math.sin(a) * 4.2;
      }
      o.win = v.ph === "rres" && v.res && v.res.win.includes(p.t) ? 1 : 0;
      return o;
    });
    if (run) GR.pose(v, P, now);
    st.P = P;
    if (!st.g3) return;
    /* إعلان نزول الغرض */
    if (live)
      itemsAt(v.seed, ts, v.tk).forEach((o) => {
        const k = v.rd + ":" + o.i;
        if ((st.said || (st.said = {}))[k] || ts - o.t > 1) return;
        st.said[k] = 1;
        if (o.k === "bg") pop(el, "🔫 مسدس القفاز نزل! أول واحد ياخذه", "near"), sfx(api, "sparkle");
        else pop(el, `${IT[o.k][0]} نزل: ${IT[o.k][1]}`, "near");
      });
    st.g3.update({ items: live ? itemsAt(v.seed, ts, v.tk).map((o) => ({ i: o.i, k: o.k, x: o.x, z: o.z, u: ts - o.t, l: C.ITL - (ts - o.t) })) : [], now, dt, P, ts: tz, plan: v.seed ? plan(v.seed) : null, wave: red ? 1 - lf / (W.f - W.w) : 0 });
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
      } else if (KM[e.code]) {
        e.preventDefault();
        st.keys[KM[e.code]] = 1;
      }
    };
    const ku = (e) => KM[e.code] && (st.keys[KM[e.code]] = 0);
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
      jp = null;
      st.joy = [0, 0];
    };
    el.addEventListener("pointerup", up);
    el.addEventListener("pointercancel", up);
    el.addEventListener("contextmenu", (e) => e.target.closest(".fr-stage") && e.preventDefault());
  }
  window.TFM_TILE = SIM;
})();
