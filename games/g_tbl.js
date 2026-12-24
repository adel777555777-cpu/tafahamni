/* =====================================================================
   طاولة التصادم (tbl) — كل لاعب يرمي أقراصه بالدور على طاولة مستطيلة.
   · النقاط تنحسب مرة وحدة بعد ما تخلص كل أقراص الجولة: أحمر 100، أخضر 50، أبيض 25 (حسب مركز القرص).
   · ترتيب الرمي يدور كل جولة، وينعكس كل رمية (أ ب ج د ثم د ج ب أ).
   · الفيزياء ثابتة الخطوة بعمليات حسابية بس، فنفس الرمية تعطي نفس النتيجة على كل جهاز:
     الهوست يرسل الرمية وأماكن الأقراص، وكل جهاز يرسم الحركة بنفسه، والحكم عند الهوست.
   ===================================================================== */
(function () {
  "use strict";
  const N = window.NET;
  if (!N) return;
  const { esc, TC } = N;
  const POW = window.TFM_POW;
  /* كل الأرقام قابلة للضبط (متر وثانية) */
  const C = {
    W: 6, D: 4, R: 0.34, PX: 5.5, PZ: 3.5, PR: 0.72, /* نصف الطاولة، القرص، منصات الزوايا */
    FR: 2.4, V0: 0.8, V1: 9, EB: 0.93, EW: 0.72, EP: 0.86, HZ: 240, /* الاحتكاك، السرعة، الارتداد بين الأقراص/الحواف/المصدات */
    Z: [[0.85, 100], [1.65, 50], [2.45, 25]],
    INTRO: 3200, AIM: 18000, OFF: 4000, PUSH: 420, REST: 550, CNT: 5200, SPAN: 780, /* أقصى زاوية عن المركز (أعشار الدرجة) */
  };
  /* المصدات: ثمانية متناظرة. [x, z, نصف الطول، نصف العرض، cos، sin] */
  const BARS = [];
  [[1, 1], [-1, 1], [1, -1], [-1, -1]].forEach(([a, b]) => BARS.push([2.55 * a, 2.92 * b, 0.62, 0.13, 0.94, -0.3412 * a * b]));
  BARS.push([0, 3.8, 0.8, 0.2, 1, 0], [0, -3.8, 0.8, 0.2, 1, 0], [5.1, 0, 0.13, 0.62, 1, 0], [-5.1, 0, 0.13, 0.62, 1, 0]);
  const PADS = [[-C.PX, C.PZ], [-C.PX, -C.PZ], [C.PX, -C.PZ], [C.PX, C.PZ]];
  const D0 = Math.sqrt(C.PX * C.PX + C.PZ * C.PZ),
    q3 = (v) => Math.round(v * 1000) / 1000;
  /* مكان انطلاق القرص من كل منصة: قدامها باتجاه المركز */
  const SPN = PADS.map(([x, z]) => {
    const k = (D0 - C.PR - C.R - 0.03) / D0;
    return [q3(x * k), q3(z * k)];
  });
  const cenA = (s) => Math.round((Math.atan2(-SPN[s][1], -SPN[s][0]) * 1800) / Math.PI);
  const wrap = (a) => ((((a + 1800) % 3600) + 3600) % 3600) - 1800;
  const clampA = (s, a) => cenA(s) + Math.max(-C.SPAN, Math.min(C.SPAN, Math.round(wrap(a - cenA(s)))));
  /* الرمية: السرعة مقرّبة قبل ما تنرسل، فما يفرق جهاز عن جهاز */
  function shot(s, a, p) {
    const v = C.V0 + ((C.V1 - C.V0) * p) / 100,
      r = (a * Math.PI) / 1800;
    return { x: SPN[s][0], z: SPN[s][1], vx: q3(Math.cos(r) * v), vz: q3(Math.sin(r) * v) };
  }
  const zone = (x, z) => {
    const d = x * x + z * z;
    for (const [r, p] of C.Z) if (d <= r * r) return p;
    return 0;
  };
  /* B: [[x, z]…] الأقراص الواقفة، s: الرمية (قرص جديد بآخر القائمة). يرجع لقطات 60 بالثانية */
  function sim(B, s, maxT) {
    const n = B.length + 1,
      dt = 1 / C.HZ,
      x = B.map((b) => b[0]).concat(s.x),
      z = B.map((b) => b[1]).concat(s.z),
      vx = B.map(() => 0).concat(s.vx),
      vz = B.map(() => 0).concat(s.vz);
    const F = [],
      ev = [],
      lw = Array(n).fill(-99),
      lp = {};
    const snap = () => {
      for (let i = 0; i < n; i++) F.push(x[i], z[i]);
    };
    const off = (i, nx, nz, pen, e, k, t) => {
      x[i] += nx * pen;
      z[i] += nz * pen;
      const vn = vx[i] * nx + vz[i] * nz;
      if (vn >= 0) return;
      vx[i] -= (1 + e) * vn * nx;
      vz[i] -= (1 + e) * vn * nz;
      if (-vn > 0.25 && t - lw[i] > 0.05) (lw[i] = t), ev.push({ t, k, s: -vn, x: x[i] - nx * C.R, z: z[i] - nz * C.R });
    };
    snap();
    let st = 0;
    const M = (maxT || 14) * C.HZ;
    for (st = 1; st <= M; st++) {
      const t = st * dt;
      let mv = 0;
      for (let i = 0; i < n; i++) {
        const v = Math.sqrt(vx[i] * vx[i] + vz[i] * vz[i]);
        if (v === 0) continue;
        const k = Math.max(0, v - C.FR * dt) / v;
        vx[i] *= k;
        vz[i] *= k;
        if (k === 0) continue;
        mv = 1;
        x[i] += vx[i] * dt;
        z[i] += vz[i] * dt;
        const mx = C.W - C.R,
          mz = C.D - C.R;
        if (x[i] > mx) off(i, -1, 0, x[i] - mx, C.EW, "w", t);
        else if (x[i] < -mx) off(i, 1, 0, -mx - x[i], C.EW, "w", t);
        if (z[i] > mz) off(i, 0, -1, z[i] - mz, C.EW, "w", t);
        else if (z[i] < -mz) off(i, 0, 1, -mz - z[i], C.EW, "w", t);
        for (const P of PADS) {
          const dx = x[i] - P[0],
            dz = z[i] - P[1],
            d2 = dx * dx + dz * dz,
            m = C.PR + C.R;
          if (d2 >= m * m || d2 < 1e-9) continue;
          const d = Math.sqrt(d2);
          off(i, dx / d, dz / d, m - d, C.EW, "w", t);
        }
        for (const Q of BARS) {
          const dx = x[i] - Q[0],
            dz = z[i] - Q[1];
          if (dx * dx + dz * dz > 1.7) continue;
          const c = Q[4],
            s1 = Q[5],
            u = dx * c + dz * s1,
            w = -dx * s1 + dz * c,
            cu = Math.max(-Q[2], Math.min(Q[2], u)),
            cw = Math.max(-Q[3], Math.min(Q[3], w));
          let eu = u - cu,
            ew = w - cw,
            d = Math.sqrt(eu * eu + ew * ew);
          if (d >= C.R || d < 1e-9) continue;
          eu /= d;
          ew /= d;
          off(i, eu * c - ew * s1, eu * s1 + ew * c, C.R - d, C.EP, "b", t);
        }
      }
      for (let i = 0; i < n; i++)
        for (let j = i + 1; j < n; j++) {
          const dx = x[i] - x[j],
            dz = z[i] - z[j],
            d2 = dx * dx + dz * dz;
          if (d2 >= 4 * C.R * C.R || d2 < 1e-9) continue;
          const d = Math.sqrt(d2),
            nx = dx / d,
            nz = dz / d,
            h = (2 * C.R - d) / 2;
          x[i] += nx * h;
          z[i] += nz * h;
          x[j] -= nx * h;
          z[j] -= nz * h;
          const vn = (vx[i] - vx[j]) * nx + (vz[i] - vz[j]) * nz;
          if (vn >= 0) continue;
          const J = (-(1 + C.EB) * vn) / 2;
          vx[i] += J * nx;
          vz[i] += J * nz;
          vx[j] -= J * nx;
          vz[j] -= J * nz;
          mv = 1;
          const key = i * 32 + j;
          if (-vn > 0.2 && t - (lp[key] || -9) > 0.05) (lp[key] = t), ev.push({ t, k: "h", s: -vn, x: x[j] + nx * C.R, z: z[j] + nz * C.R, i, j });
        }
      if (st % 4 === 0) snap();
      if (!mv) break;
    }
    if (st % 4) snap();
    return { n, F, nf: F.length / 2 / n, dur: Math.round((F.length / 2 / n - 1) * (1000 / 60)), ev, end: x.map((v, i) => [q3(v), q3(z[i])]) };
  }
  /* ترتيب الرمي لجولة كاملة: يبدأ لاعب ثاني كل جولة، وكل رمية ثانية معكوسة */
  function order(n, r, q) {
    const o = [];
    for (let k = 0; k < q; k++) {
      const s = r + (k >> 1),
        L = Array.from({ length: n }, (_, i) => (i + s) % n);
      o.push(...(k & 1 ? L.reverse() : L));
    }
    return o;
  }
  const seat3 = (i, r) => (((i - r) % 3) + 3) % 3;
  const SIM = { seat3, C, BARS, PADS, SPN, shot, sim, zone, order, cenA, clampA };

  /* ---------------- الهوست ---------------- */
  const WIN_PTS = 100;
  const team = () => N.MODE.md !== "ind";
  function roster(ctx) {
    const T = N.SD().map((t) => ctx.team(t).filter((p) => p.on !== false).slice(0, team() ? 2 : 1).map((p) => ({ pid: p.pid, t, nm: p.name, av: p.av || "" })));
    const o = [];
    /* الفرق: بالتناوب، والزميل بالزاوية المقابلة */
    for (let k = 0; k < 2; k++) T.forEach((L) => L[k] && o.push(L[k]));
    return o;
  }
  const seatOf = (n) => (n === 2 ? [0, 2] : [0, 1, 2, 3, 0, 2]);
  /* 5 و6: زاويتين متقابلتين فيها اثنين، ومين يتشارك يتبدل كل جولة */
  const seat6 = (i, r, n) => seatOf(6)[(i + 2 * r) % n];
  function newGame(G) {
    Object.assign(G, { ph: "ready", gid: N.rid(6), pl: [], r: 0, tot: {}, red: {}, best: {}, b: [], ord: [], k: 0, mv: null, dr: null, res: null, final: null, applied: [], tb: 0, tbs: null });
  }
  function startRound(G, ctx) {
    const ix = G.tbs ? G.pl.map((p, i) => i).filter((i) => G.tbs.includes(G.pl[i].t)) : G.pl.map((_, i) => i);
    /* ثلاثة لاعبين: زاوية وحدة تكون بين الاثنين، فيتبادلونها كل جولة (العكس من دوران البداية) */
    if (G.pl.length === 3) G.pl.forEach((p, i) => (p.s = seat3(i, G.r)));
    if (G.pl.length > 4) G.pl.forEach((p, i, L) => (p.s = seat6(i, G.r, L.length)));
    G.b = [];
    G.mv = G.dr = G.res = null;
    G.k = 0;
    G.ord = order(ix.length, ix.length > 4 ? G.r * 3 : G.r, G.tbs ? 2 : G.q).map((i) => ix[i]);
    G.ph = "intro";
    G.until = ctx.now() + C.INTRO;
  }
  function turn(G, ctx) {
    G.dr = null;
    G.mv = null;
    if (G.k >= G.ord.length) return count(G, ctx);
    G.ph = "aim";
    G.at = ctx.now();
    G.adl = G.at + C.AIM;
  }
  function launch(G, ctx, a, p) {
    const i = G.ord[G.k],
      s = shot(G.pl[i].s, a, p),
      B = G.b.map((d) => [d[0], d[1]]),
      M = sim(B, s);
    G.mv = { id: N.rid(6), at: Math.round(ctx.now() + C.PUSH), i, s, p, B: G.b.map((d) => d.slice()) };
    G.end = M.end;
    G.b.push([s.x, s.z, i]);
    G.ph = "move";
    G.until = G.mv.at + M.dur + C.REST;
  }
  function count(G, ctx) {
    const pts = {},
      D = G.b.map((d) => zone(d[0], d[1]));
    G.pl.forEach((p) => (pts[p.t] = pts[p.t] || 0));
    G.b.forEach((d, j) => {
      const t = G.pl[d[2]].t;
      pts[t] += D[j];
      if (D[j] === 100) G.red[t] = (G.red[t] || 0) + 1;
    });
    Object.keys(pts).forEach((t) => {
      G.tot[t] = (G.tot[t] || 0) + pts[t];
      G.best[t] = Math.max(G.best[t] || 0, pts[t]);
    });
    G.r++;
    G.res = { D, pts, at: Math.round(ctx.now()) };
    /* بعد آخر جولة: تعادل على الصدارة = جولة فاصلة متناظرة للمتعادلين بس (مرتين بالكثير) */
    const S = Object.keys(G.tot).map(Number),
      top = Math.max(...S.map((t) => G.tot[t])),
      eq = S.filter((t) => G.tot[t] === top);
    G.next = G.r < G.RN ? 1 : eq.length > 1 && G.tb < 2 ? 2 : 0;
    G.res.next = G.next;
    if (G.next === 2) (G.tbs = eq), G.tb++;
    G.ph = "cnt";
    G.until = ctx.now() + C.CNT + 260 * G.b.length;
    ctx.log(`🎯 طاولة التصادم · ${G.tb && G.r > G.RN ? "الجولة الفاصلة" : "الجولة " + G.r}: ${S.map((t) => `${N.teamName(t)} +${pts[t]}`).join("، ")}`, "sys");
  }
  const num = (v) => (v = +v) === v && Math.abs(v) < 1e14;

  N.reg({
    id: "tbl",
    title: "طاولة التصادم",
    skin: "gx-fire",
    preload: () => load3d().catch(() => {}),
    how: "",
    defaults: () => ({ q: 0, x: 1 }),
    setupHTML(o) {
      const S = (k, L, t, d) => `<div class="nx-opts"><b>${t}</b><div class="seg2">${L.map(([v, x]) => `<button type="button" data-nx="opt" data-k="${k}" data-v="${v}" aria-pressed="${String(o && o[k] != null ? o[k] : d) === String(v)}">${x}</button>`).join("")}</div></div>`;
      return S("q", [[0, "تلقائي"], [2, "قرصين"], [3, "3 أقراص"]], "أقراص كل لاعب", 0) + S("x", [[1, "كل واحد يبدأ مرة"], [2, "كل واحد يبدأ مرتين"]], "عدد الجولات", 1);
    },
    check(ctx) {
      const R = roster(ctx);
      if (R.length < 2) return "تحتاج لاعبين اثنين على الأقل";
      if (team()) {
        const c = [0, 1].map((t) => R.filter((p) => p.t === t).length);
        if (c[0] !== c[1]) return "لازم عدد الفريقين متساوي (1 ضد 1 أو 2 ضد 2)";
      }
      return "";
    },
    live(G) {
      const o = {};
      G.pl.forEach((p) => (o[p.t] = [G.tot[p.t] || 0, String(G.tot[p.t] || 0)]));
      return o;
    },
    standing(G) {
      const o = {};
      G.pl.forEach((p) => (o[p.t] = G.tot[p.t] || 0));
      return o;
    },
    init(ctx, o) {
      const G = { q0: [2, 3].includes(+(o || {}).q) ? +o.q : 0, x: +(o || {}).x === 2 ? 2 : 1 };
      newGame(G);
      return G;
    },
    view(G, who, ctx) {
      const L = G.ph === "ready" ? roster(ctx) : G.pl,
        S = seatOf(L.length);
      const v = { ph: G.ph, gid: G.gid, r: G.r, RN: G.RN || 0, team: team() ? 1 : 0, tb: G.tbs ? 1 : 0, b: G.b, k: G.k, ord: G.ord, q: G.q || 0 };
      v.ps = L.map((p, i) => ({ pid: p.pid, t: p.t, nm: p.nm, av: p.av, s: p.s == null ? S[i] : p.s, y: L.length > 4 ? i : p.s == null ? S[i] : p.s, tot: G.tot[p.t] || 0 }));
      if (G.ph === "intro") v.until = G.until;
      if (G.ph === "aim") Object.assign(v, { at: G.at, adl: G.adl, dr: G.dr });
      if (G.ph === "move") v.mv = G.mv;
      if (G.ph === "cnt") v.res = G.res;
      if (G.ph === "final") v.final = G.final;
      if (who.role === "host") {
        const cur = G.ph === "aim" ? G.ord[G.k] : -1;
        v.status = L.map((p, i) => ({ pid: p.pid, sd: p.t, r: "", x: i === cur ? "يصوّب…" : G.ph === "ready" ? "جاهز" : `${G.tot[p.t] || 0}`, ok: i !== cur, now: i === cur }));
        v.ctl = G.ph === "ready" ? [{ c: "start", t: "▶ ابدأ طاولة التصادم" }] : G.ph === "aim" ? [{ c: "skip", t: "⏭ ارمِ عنه الحين", ghost: true }] : G.ph === "final" ? [{ c: "redo", t: "🔁 إعادة اللعبة", ghost: true }] : [];
      }
      return v;
    },
    act(G, who, a, d, ctx) {
      if (G.ph !== "aim" || !d || d.k !== G.k || d.r !== G.r) return 0;
      const i = G.ord[G.k],
        p = G.pl[i];
      if (p.pid !== who.pid || !num(d.a) || !num(d.p)) return 0;
      const an = clampA(p.s, +d.a),
        pw = Math.max(0, Math.min(100, Math.round(+d.p)));
      if (a === "dr") {
        /* c: متى بدأ يشحن (كل الأجهزة تحسب التردد من نفس اللحظة) */
        const c0 = num(d.c) && d.c >= G.at && d.c <= ctx.now() + 150 ? Math.round(d.c) : 0,
          sw = (c0 ? 1 : 0) !== (G.dr && G.dr.c ? 1 : 0);
        G.dr = { a: an, c: c0 };
        const now = ctx.now();
        if (!sw && now - (G.drT || 0) < 240) return 0;
        G.drT = now;
        return true;
      }
      if (a !== "go") return "";
      launch(G, ctx, an, Math.max(5, pw));
      return true;
    },
    ctl(G, c, d, ctx) {
      if (c === "start" && G.ph === "ready") {
        const R = roster(ctx);
        if (R.length < 2) return "تحتاج لاعبين اثنين على الأقل";
        const S = seatOf(R.length);
        G.pl = R.slice(0, 6).map((p, i) => Object.assign(p, { s: S[i] }));
        G.RN = G.pl.length > 4 ? 2 : G.pl.length * G.x;
        G.q = G.q0 || (G.pl.length === 2 ? 3 : 2);
        startRound(G, ctx);
        ctx.log("🎯 طاولة التصادم: بدأت", "sys");
        return true;
      }
      if (c === "skip" && G.ph === "aim") {
        G.adl = 0;
        return true;
      }
      if (c === "redo" && G.ph === "final") {
        (G.applied || []).forEach(([t, p]) => ctx.add(t, -p, "إعادة طاولة التصادم: سحب المكافأة"));
        newGame(G);
        return true;
      }
      return "";
    },
    tick(G, ctx) {
      const now = ctx.now(),
        gap = now - (G.lt || now);
      G.lt = now;
      /* بعد الإيقاف المؤقت أو نوم الهوست: كل المواعيد تتأخر بقدره */
      if (gap > 2500 && !["ready", "final"].includes(G.ph)) {
        ["until", "at", "adl"].forEach((k) => G[k] && (G[k] += gap));
        if (G.mv) G.mv.at += gap;
        return true;
      }
      if (G.ph === "intro" && now >= G.until) return turn(G, ctx), true;
      if (G.ph === "aim") {
        const p = G.pl[G.ord[G.k]],
          on = ctx.online(p.pid);
        if (now < G.adl && (on || now < G.at + C.OFF)) return false;
        /* خلص الوقت: ترمي على آخر تصويب له، ولو ما صوّب رمية ضعيفة للمركز. والمنقطع ينتقل دوره */
        if (!on && !G.dr) {
          G.k++;
          turn(G, ctx);
        } else launch(G, ctx, G.dr ? G.dr.a : cenA(p.s), G.dr && G.dr.c ? POW.level(Math.min(now, G.adl) - G.dr.c) : 30);
        return true;
      }
      if (G.ph === "move" && now >= G.until) {
        G.b = G.b.map((q, i) => [G.end[i][0], G.end[i][1], q[2]]);
        G.k++;
        turn(G, ctx);
        return true;
      }
      if (G.ph === "cnt" && now >= G.until) {
        if (G.next) startRound(G, ctx);
        else {
          G.ph = "final";
          const S = [...new Set(G.pl.map((p) => p.t))];
          G.final = S.map((t) => ({ t, p: G.tot[t] || 0, d: G.red[t] || 0, b: G.best[t] || 0 })).sort((a, b) => b.p - a.p);
          S.filter((t) => G.tot[t] === G.final[0].p).forEach((t) => {
            if (ctx.add(t, WIN_PTS, "طاولة التصادم: أعلى مجموع", `tbl:${G.gid}:${t}`)) G.applied.push([t, WIN_PTS]);
          });
          ctx.log("🎯 طاولة التصادم: انتهت اللعبة", "sys");
        }
        return true;
      }
      return false;
    },
    render(el, v, api) {
      const st = el._st || (el._st = { K: {} });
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
          crown(el, api);
        }
        return;
      }
      if (st.key !== "live") {
        st.key = "live";
        el.innerHTML = shell();
        bind(el);
        init3d(el);
      }
      const tk = `${v.gid}|${v.r}|${v.ph === "aim" ? v.k : v.ph + v.k}`;
      if (st.tk !== tk) {
        st.tk = tk;
        st.sent = 0;
        const c = cur(v);
        if (c && c.pid === api.me) {
          st.a = cenA(c.s);
          st.ch = 0;
          st.K = {};
          pop(el, "🎯 دورك!", "near");
          sfx(api, "go");
          try {
            navigator.vibrate && navigator.vibrate(50);
          } catch (e) {}
        }
        if (v.ph === "intro" && v.tb) pop(el, "⚔️ جولة فاصلة للمتعادلين", "bad");
      }
      if (v.mv && (!st.M || st.M.id !== v.mv.id)) st.M = Object.assign(sim(v.mv.B, v.mv.s), { id: v.mv.id, ei: 0 });
      hud(el);
    },
  });
  const cur = (v) => (v.ph === "aim" ? v.ps[v.ord[v.k]] : null);

  /* ---------------- الواجهة ---------------- */
  const sfx = (api, k, a) => {
    try {
      api.sfx[k] && api.sfx[k](a);
    } catch (e) {}
  };
  const avI = (k) => (/^[a-z]+$/.test(k || "") ? `img/ui/av_${k}.webp` : "img/ui/av_potato.webp");
  /* الفرق: كل لاعب بلون فريقه */
  const colOf = (p) => TC[p.t] || "#ffd25a";
  const SYM = ["★", "●", "▲", "■", "◆", "✚"];
  function shell() {
    const tc = matchMedia("(pointer:coarse)").matches;
    return `<div class="frx tb${tc ? " is-touch" : ""}">
<div class="fr-stage" data-fr="stage"><canvas class="fr-cv" aria-label="طاولة التصادم"></canvas>
<div class="fr-top"><div class="fr-chip" data-fr="rd"></div><div class="ti-nx" data-fr="nx"><small></small><i><u></u></i></div><div class="tb-key"><span style="--c:#e8323a">100</span><span style="--c:#2fae55">50</span><span style="--c:#e9e4ee">25</span></div></div>
<div class="fr-ros" data-fr="ros"></div>
<div class="fr-msg" data-fr="msg" aria-live="polite"></div><div class="fr-pop" data-fr="pop"></div>
<button type="button" class="tb-hold" data-tb="hold"><b>اضغط مطوّل</b><small>واترك للرمي</small></button>
<div class="fr-load" data-fr="load"><i></i><b>جاري تجهيز الطاولة…</b></div></div>
<p class="fr-help">التصويب: <kbd>الماوس</kbd> أو <kbd>A</kbd><kbd>D</kbd> · القوة: <kbd>كليك مطوّل</kbd> أو <kbd>مسافة</kbd> واترك للرمي · إلغاء: <kbd>كليك يمين</kbd></p></div>`;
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
    set("rd", v.ph === "ready" ? "استعدوا" : v.tb ? "⚔️ الفاصلة" : `الجولة ${Math.min(v.RN, v.r + (v.ph === "cnt" ? 0 : 1))} / ${v.RN}`);
    const now = v.ph === "aim" ? v.ord[v.k] : v.mv ? v.mv.i : -1,
      nxt = v.ph === "aim" || v.ph === "move" ? v.ord[v.k + 1] : v.ph === "intro" ? v.ord[0] : -1,
      done = v.ph === "move" ? v.k + 1 : v.k,
      top = Math.max(...v.ps.map((p) => p.tot));
    set(
      "ros",
      v.ps
        .map((p, i) => {
          const left = v.ord.slice(done).filter((j) => j === i).length;
          return `<div class="fr-pc${p.pid === api.me ? " me" : ""}${i === now ? " now" : ""}" style="--tc:${colOf(p)}"><img src="${avI(p.av)}" alt=""><span><b>${esc(p.nm)}</b><small>${SYM[p.y]} ${"●".repeat(left)}${"○".repeat(Math.max(0, v.ord.filter((j) => j === i).length - left))}</small></span><em>${top && p.tot === top ? "👑" : ""}<strong>${p.tot}</strong>${i === nxt && i !== now ? "<i>التالي</i>" : ""}</em></div>`;
        })
        .join(""),
    );
    let m = "";
    const nm = (t) => esc(N.teamName(t));
    if (v.ph === "ready") m = "استعدوا…";
    else if (v.ph === "intro") m = `<strong>${v.tb ? "الجولة الفاصلة" : "الجولة " + (v.r + 1)}</strong><small>ترتيب الرمي</small><div class="tb-or tbx-or">${v.ord.slice(0, new Set(v.ord).size).map((i, k) => `<span style="--tc:${colOf(v.ps[i])};animation-delay:${k * 0.15}s"><em>${k + 1}</em><img src="${avI(v.ps[i].av)}" alt=""><b>${esc(v.ps[i].nm)}</b></span>`).join("")}</div>`;
    /* لوحة نتيجة الجولة ملكها عدّاد النقاط: لو مسحناها هنا ترجع تنفتح مع كل تحديث ويتكرر صوتها */
    if (v.ph !== "cnt" || st.shown !== v.gid + v.r) {
      const M = set("msg", m);
      M.hidden = !m;
    }
    const me = cur(v) && cur(v).pid === api.me;
    el.querySelector(".frx").classList.toggle("aim", !!me);
    if (v.ph === "cnt" && st.rs !== v.gid + v.r) {
      st.rs = v.gid + v.r;
      /* رجع متأخر وسط العد؟ يكمل من مكانه بدون ما يعيد الأصوات */
      st.ck = Math.max(0, Math.floor((api.now() - v.res.at - 500) / 260));
    }
  }
  /* نتيجة الجولة تطلع بعد ما تنكشف نقاط كل قرص */
  const avsOf = (v, t) => v.ps.filter((p) => p.t === t).map((p) => `<img src="${avI(p.av)}" alt="">`).join("");
  const nmOf = (v, t) => {
    const m = v.ps.filter((p) => p.t === t);
    return esc(v.team && m.length > 1 ? N.teamName(t) : (m[0] || {}).nm || N.teamName(t));
  };
  function resHTML(v) {
    const T = [...new Set(v.ps.map((p) => p.t))].map((t) => ({ t, p: v.res.pts[t] || 0, a: v.ps.find((q) => q.t === t).tot })).sort((a, b) => b.a - a.a),
      top = Math.max(1, ...T.map((r) => r.a));
    return `<strong>📊 ترتيب الطاولة</strong><ol class="tbx-rank">${T.map(
      (r, i) => `<li style="--tc:${TC[r.t]};animation-delay:${(T.length - 1 - i) * 0.12}s"><i>${["🥇", "🥈", "🥉"][i] || i + 1}</i><span class="tbx-av">${avsOf(v, r.t)}</span><span class="tbx-mid"><b>${nmOf(v, r.t)}</b><u><s style="width:${Math.max(4, Math.round((100 * r.a) / top))}%"></s></u></span><em dir="ltr">+${r.p}</em><strong class="tbx-tot">${r.a}</strong></li>`,
    ).join("")}</ol><small>${v.res.next === 2 ? "⚔️ تعادل! جولة فاصلة…" : v.res.next ? "الجولة الجاية بعد شوي…" : "👑 التتويج بعد شوي…"}</small>`;
  }
  function finalHTML(v) {
    const F = v.final || [],
      tie = F[1] && F[1].p === F[0].p,
      win = F.filter((r) => r.p === (F[0] || {}).p),
      n = F.length;
    /* ترتيب المنصة: الثاني، الأول، الثالث، الرابع. ويطلعون من الأخير للأول */
    const slots = [F[1], F[0], F[2], F[3], F[4], F[5]].filter(Boolean);
    const rank = (r) => F.findIndex((x) => x.p === r.p) + 1;
    return `<div class="tbx-final"><div class="tbx-rays"></div>
<small class="tbx-kick">🎯 طاولة التصادم</small><h2>${tie ? "تعادل على العرش! 🤝" : "سيّد الطاولة"}</h2>
<div class="tbx-champ${win.length > 1 ? " two" : ""}">${win.map((r) => `<div style="--tc:${TC[r.t]}"><span class="tbx-crown">👑</span><span class="tbx-face">${avsOf(v, r.t)}</span><b>${nmOf(v, r.t)}</b><strong data-count="${r.p}">0</strong><small>نقطة</small></div>`).join("")}</div>
<div class="tbx-podium tbx-n${n}">${slots
      .map((r) => {
        const k = rank(r),
          d = (n - F.indexOf(r) - 1) * 0.5 + 0.2;
        return `<div class="tbx-col tbx-r${k}" style="--tc:${TC[r.t]};--d:${d}s"><span class="tbx-av">${avsOf(v, r.t)}</span><b>${nmOf(v, r.t)}</b><div class="tbx-step"><em>${k}</em><strong>${r.p}</strong></div></div>`;
      })
      .join("")}</div>
<div class="tbx-stats">${F.map((r) => `<div style="--tc:${TC[r.t]}"><b>${nmOf(v, r.t)}</b><span>🔴 ${r.d} <small>بالأحمر</small></span><span>⭐ ${r.b} <small>أفضل جولة</small></span></div>`).join("")}</div></div>`;
  }
  function crown(el, api) {
    const st = el._st,
      t0 = performance.now();
    const E = [...el.querySelectorAll("[data-count]")];
    const n = (st.v.final || []).length;
    /* لحن واحد مع طلعة البطل، بدون نغمات فوق بعض */
    setTimeout(() => st.key === "final" && el.isConnected && sfx(api, "fanfare"), (n - 1) * 500 + 300);
    const tick = () => {
      if (!el.isConnected || st.key !== "final") return;
      const k = Math.max(0, Math.min(1, (performance.now() - t0 - 1200) / 1400));
      E.forEach((e) => (e.textContent = Math.round(+e.dataset.count * (1 - Math.pow(1 - k, 3)))));
      if (k < 1) requestAnimationFrame(tick);
    };
    requestAnimationFrame(tick);
    setTimeout(() => E.forEach((e) => (e.textContent = e.dataset.count)), 2700);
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
    if (!window.TBL3D) await loadScript("js/tbl3d.js" + b);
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
      st.g3 = window.TBL3D.create(window.THREE, el.querySelector(".fr-cv"), SIM);
      ld.hidden = true;
    } catch (e) {
      console.warn("tbl3d", e);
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
  const mine = (st) => {
    const c = cur(st.v);
    return c && c.pid === st.api.me && st.sent !== 1 ? c : null;
  };
  function draft(st, force) {
    const v = st.v,
      n = performance.now(),
      k = st.a + "|" + (st.ch || 0);
    if (!mine(st) || (!force && n - (st.dt || 0) < 260) || st.da === k) return;
    st.dt = n;
    st.da = k;
    st.api.send("dr", { r: v.r, k: v.k, a: st.a, p: 0, c: st.ch || 0 });
  }
  /* الشحن: ضغطة مطوّلة، والترك يرمي بالقوة اللي وقف عليها السهم */
  function charge(el) {
    const st = el._st,
      now = st.api.now();
    if (!mine(st) || st.ch || now < st.v.at + 200) return;
    st.ch = Math.round(now);
    st._hk = -1;
    draft(st, 1);
  }
  function cancel(st) {
    if (!st.ch) return;
    st.ch = 0;
    draft(st, 1);
  }
  function release(el) {
    const st = el._st,
      v = st.v,
      ms = st.api.now() - st.ch;
    if (!st.ch) return;
    if (!mine(st)) return void (st.ch = 0);
    if (ms < POW.TAP) return cancel(st), pop(el, "اضغط مطوّل على السهم", "near");
    const p = POW.level(ms);
    st.sent = 1;
    st.ch = 0;
    st.lp = p;
    st.api.send("go", { r: v.r, k: v.k, a: st.a, p });
    sfx(st.api, "swing");
  }
  function frame(el, dt) {
    const st = el._st,
      v = st.v,
      api = st.api,
      now = api.now();
    const c = cur(v),
      me = mine(st);
    if (me) {
      const K = st.K,
        f = (K.t = K.l || K.r ? (K.t || 0) + dt : 0),
        q = f < 0.25 ? 0.35 : Math.min(3, f * 2);
      if ((K.l || K.r) && !st.ch) st.a = clampA(me.s, st.a + (K.r ? 1 : -1) * Math.max(1, Math.round(300 * q * dt)));
      /* الوقت بيخلص وهو يشحن: ترمي على قوته الحين */
      if (st.ch && v.adl - now < 180) release(el);
      draft(st);
    }
    /* لوحة الدور والوقت */
    const nx = el.querySelector('[data-fr="nx"]'),
      lf = v.adl ? Math.max(0, v.adl - now) : 0;
    nx.hidden = !c;
    if (c) {
      const x = `${c.pid === api.me ? "دورك!" : "دور " + c.nm} · ${Math.ceil(lf / 1000)}`;
      if (nx.children[0].textContent !== x) nx.children[0].textContent = x;
      nx.classList.add("red");
      nx.classList.toggle("hot", lf < 5000);
      nx.querySelector("u").style.width = Math.min(100, (lf / C.AIM) * 100) + "%";
      const s5 = Math.ceil(lf / 1000);
      if (me && s5 <= 5 && st.s5 !== s5) sfx(api, "tick");
      st.s5 = s5;
    }
    /* أماكن الأقراص الحين */
    let D = v.b.map((d) => ({ x: d[0], z: d[1], i: d[2] })),
      P = null,
      lead = null;
    if (v.mv && st.M && st.M.id === v.mv.id) {
      const M = st.M,
        t = (now - v.mv.at) / 1000,
        f = Math.max(0, Math.min(M.nf - 1, t * 60)),
        a = Math.floor(f),
        b = Math.min(M.nf - 1, a + 1),
        k = f - a;
      D = D.map((d, j) => ({ i: d.i, x: M.F[(a * M.n + j) * 2] * (1 - k) + M.F[(b * M.n + j) * 2] * k, z: M.F[(a * M.n + j) * 2 + 1] * (1 - k) + M.F[(b * M.n + j) * 2 + 1] * k }));
      P = { i: v.mv.i, t: t, p: v.mv.p };
      if (t > 0 && f < M.nf - 1) lead = D[D.length - 1];
      if (t >= 0 && !M.go) (M.go = 1), t < 0.5 && sfx(api, "puckGo", v.mv.p / 100);
      while (M.ei < M.ev.length && M.ev[M.ei].t <= t) {
        const e = M.ev[M.ei++];
        if (t - e.t > 0.4) continue;
        sfx(api, e.k === "h" ? "clack" : "railHit", e.s);
        st.g3 && st.g3.hit(e);
      }
    }
    /* عد النقاط: قرص قرص */
    let lab = null;
    if (v.ph === "cnt") {
      const n = Math.floor((now - v.res.at - 500) / 260);
      lab = v.res.D.map((p, j) => (j <= n ? p : -1));
      /* صوت واحد لكل قرص جاب نقاط بس (الأصفار ساكتة) */
      if (n >= (st.ck || 0) && n < lab.length && n >= 0) {
        st.ck = n + 1;
        if (v.res.D[n] > 0) sfx(api, "tbPt", { v: v.res.D[n], n: v.res.D.slice(0, n).filter((x) => x > 0).length });
      }
      const M = el.querySelector('[data-fr="msg"]');
      if (n >= lab.length + 1) {
        const key = v.gid + v.r;
        if (st.shown !== key) {
          st.shown = key;
          M.hidden = false;
          M.innerHTML = M._h = resHTML(v);
          /* الصوت مرة وحدة، ومو للي دخل متأخر */
          if (n < lab.length + 5) sfx(api, "tbSum");
        }
      }
    }
    if (!st.g3) return;
    let line = null;
    if (c) {
      const own = c.pid === api.me,
        q = own && st.a != null ? { a: st.a, c: st.ch } : v.dr || { a: cenA(c.s), c: 0 },
        pw = q.c ? POW.level(now - q.c) : own && st.sent ? st.lp || 0 : 0;
      if (own && st.ch) POW.hum(st, api, pw);
      line = { L: 2.6, i: v.ord[v.k], s: c.s, a: q.a, p: pw, on: q.c ? 1 : 0, me: own ? 1 : 0 };
      st.line = line;
    }
    const my = v.ps.find((p) => p.pid === api.me);
    st.g3.update({ now, dt, D, P, lab, lead, aim: line, view: my ? my.s : 0, cnt: v.ph === "cnt" ? 1 : 0, W: v.ph === "cnt" ? v.res.pts : null, ps: v.ps.map((p) => ({ id: p.pid, s: p.s, o: v.ps.filter((q) => q.s === p.s).length < 2 ? 0 : v.ps.find((q) => q.s === p.s) === p ? -1 : 1, t: p.t, col: colOf(p), sym: SYM[p.y] })) });
  }
  function bind(el) {
    if (el._tbB) return;
    el._tbB = 1;
    const st = el._st;
    const KM = { KeyA: "l", ArrowLeft: "l", KeyD: "r", ArrowRight: "r" };
    const kd = (e) => {
      if (!el.isConnected) return document.removeEventListener("keydown", kd), document.removeEventListener("keyup", ku);
      if (st.key !== "live" || (e.target && /INPUT|TEXTAREA|SELECT/.test(e.target.tagName))) return;
      if (e.code === "Space") {
        e.preventDefault();
        if (!e.repeat) charge(el);
      } else if (e.code === "Escape") cancel(st);
      else if (KM[e.code]) {
        e.preventDefault();
        st.K[KM[e.code]] = 1;
      }
    };
    const ku = (e) => (e.code === "Space" ? release(el) : KM[e.code] && (st.K[KM[e.code]] = 0));
    document.addEventListener("keydown", kd);
    document.addEventListener("keyup", ku);
    window.addEventListener("blur", () => ((st.K = {}), cancel(st)));
    const aimAt = (e) => {
      const c = mine(st);
      if (!c || !st.g3 || st.ch) return;
      const q = st.g3.pick(e.clientX, e.clientY);
      if (!q) return;
      const dx = q[0] - SPN[c.s][0],
        dz = q[1] - SPN[c.s][1];
      if (Math.hypot(dx, dz) > 0.35) st.a = clampA(c.s, (Math.atan2(dz, dx) * 1800) / Math.PI);
    };
    let dg = null;
    const cap = (e) => {
      try {
        e.target.setPointerCapture(e.pointerId);
      } catch (_) {}
    };
    el.addEventListener("pointerdown", (e) => {
      if (st.key !== "live" || !e.target.closest(".fr-stage")) return;
      const hold = e.target.closest('[data-tb="hold"]'),
        cv = e.target.closest("canvas");
      if (!hold && !cv) return;
      e.preventDefault();
      if (e.pointerType === "mouse" && e.button !== 0) return cancel(st);
      if (dg) return;
      let k = "hold";
      if (cv && e.pointerType === "mouse") aimAt(e);
      else if (cv && st.g3) {
        /* الجوال: الضغط على السهم أو القرص يشحن، وأي مكان ثاني يوجّه */
        const q = st.g3.pick(e.clientX, e.clientY),
          l = st.line;
        if (!(q && l && l.me && POW.near(q[0], q[1], SPN[l.s][0], SPN[l.s][1], (l.a * Math.PI) / 1800, l.L + 0.35, 0.62))) k = "aim";
      }
      dg = { id: e.pointerId, k };
      cap(e);
      k === "aim" ? aimAt(e) : charge(el);
    });
    el.addEventListener("pointermove", (e) => {
      /* كليك يمين واليسار مضغوط يجي كـ pointermove */
      if (e.buttons & 2) return cancel(st);
      if (dg ? dg.k === "aim" && e.pointerId === dg.id : e.pointerType === "mouse" && e.target.closest && e.target.closest("canvas")) aimAt(e);
    });
    const up = (e) => {
      if (!dg || e.pointerId !== dg.id) return;
      const k = dg.k;
      dg = null;
      if (k === "hold") e.type === "pointerup" ? release(el) : cancel(st);
    };
    el.addEventListener("pointerup", up);
    el.addEventListener("pointercancel", up);
    el.addEventListener("contextmenu", (e) => e.target.closest(".fr-stage") && e.preventDefault());
  }
  window.TFM_TBL = SIM;
})();
