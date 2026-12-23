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
  const seatOf = (n) => (n === 2 ? [0, 2] : [0, 1, 2, 3]);
  function newGame(G) {
    Object.assign(G, { ph: "ready", gid: N.rid(6), pl: [], r: 0, tot: {}, red: {}, best: {}, b: [], ord: [], k: 0, mv: null, dr: null, res: null, final: null, applied: [], tb: 0, tbs: null });
  }
  function startRound(G, ctx) {
    const ix = G.tbs ? G.pl.map((p, i) => i).filter((i) => G.tbs.includes(G.pl[i].t)) : G.pl.map((_, i) => i);
    /* ثلاثة لاعبين: زاوية وحدة تكون بين الاثنين، فيتبادلونها كل جولة (العكس من دوران البداية) */
    if (G.pl.length === 3) G.pl.forEach((p, i) => (p.s = seat3(i, G.r)));
    G.b = [];
    G.mv = G.dr = G.res = null;
    G.k = 0;
    G.ord = order(ix.length, G.r, G.tbs ? 2 : G.q).map((i) => ix[i]);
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
      v.ps = L.map((p, i) => ({ pid: p.pid, t: p.t, nm: p.nm, av: p.av, s: p.s == null ? S[i] : p.s, tot: G.tot[p.t] || 0 }));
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
        G.dr = { a: an, p: pw };
        const now = ctx.now();
        if (now - (G.drT || 0) < 240) return 0;
        G.drT = now;
        return true;
      }
      if (a !== "go") return "";
      launch(G, ctx, an, pw);
      return true;
    },
    ctl(G, c, d, ctx) {
      if (c === "start" && G.ph === "ready") {
        const R = roster(ctx);
        if (R.length < 2) return "تحتاج لاعبين اثنين على الأقل";
        const S = seatOf(R.length);
        G.pl = R.slice(0, 4).map((p, i) => Object.assign(p, { s: S[i] }));
        G.RN = G.pl.length * G.x;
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
        } else launch(G, ctx, G.dr ? G.dr.a : cenA(p.s), G.dr ? G.dr.p : 30);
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
      const tk = `${v.gid}|${v.r}|${v.ph === "aim" ? v.k : v.ph + v.k}`;
      if (st.tk !== tk) {
        st.tk = tk;
        st.sent = 0;
        const c = cur(v);
        if (c && c.pid === api.me) {
          /* دوري: نبدأ من اتجاه المركز، والقوة على آخر قوة رميت فيها */
          st.a = cenA(c.s);
          st.p = st.p == null ? 45 : st.p;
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
  const SYM = ["★", "●", "▲", "■"];
  function shell() {
    const tc = matchMedia("(pointer:coarse)").matches;
    return `<div class="frx tb${tc ? " is-touch" : ""}">
<div class="fr-stage" data-fr="stage"><canvas class="fr-cv" aria-label="طاولة التصادم"></canvas>
<div class="fr-top"><div class="fr-chip" data-fr="rd"></div><div class="ti-nx" data-fr="nx"><small></small><i><u></u></i></div><div class="tb-key"><span style="--c:#e8323a">100</span><span style="--c:#2fae55">50</span><span style="--c:#e9e4ee">25</span></div></div>
<div class="fr-ros" data-fr="ros"></div>
<div class="fr-msg" data-fr="msg" aria-live="polite"></div><div class="fr-pop" data-fr="pop"></div>
<div class="tb-ctl" data-fr="ctl"><button type="button" class="tb-n" data-tb="-1" aria-label="لف يسار">⟲</button><div class="tb-pw" data-tb="pw" role="slider" aria-label="قوة الضربة" aria-valuemin="0" aria-valuemax="100" tabindex="0"><b><u></u></b><span></span></div><button type="button" class="tb-n" data-tb="1" aria-label="لف يمين">⟳</button><button type="button" class="tb-go" data-tb="go">اضرب</button></div>
<div class="fr-load" data-fr="load"><i></i><b>جاري تجهيز الطاولة…</b></div></div>
<p class="fr-help">التصويب: <kbd>الماوس</kbd> أو <kbd>A</kbd><kbd>D</kbd> · القوة: <kbd>العجلة</kbd> أو <kbd>W</kbd><kbd>S</kbd> · الضرب: <kbd>كليك</kbd> أو <kbd>مسافة</kbd></p></div>`;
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
          return `<div class="fr-pc${p.pid === api.me ? " me" : ""}${i === now ? " now" : ""}" style="--tc:${colOf(p)}"><img src="${avI(p.av)}" alt=""><span><b>${esc(p.nm)}</b><small>${SYM[p.s]} ${"●".repeat(left)}${"○".repeat(Math.max(0, v.ord.filter((j) => j === i).length - left))}</small></span><em>${top && p.tot === top ? "👑" : ""}<strong>${p.tot}</strong>${i === nxt && i !== now ? "<i>التالي</i>" : ""}</em></div>`;
        })
        .join(""),
    );
    let m = "";
    const nm = (t) => esc(N.teamName(t));
    if (v.ph === "ready") m = "استعدوا…";
    else if (v.ph === "intro") m = `<strong>${v.tb ? "الجولة الفاصلة" : "الجولة " + (v.r + 1)}</strong><small>ترتيب الرمي</small><div class="tb-or">${v.ord.slice(0, new Set(v.ord).size).map((i) => `<span style="--tc:${colOf(v.ps[i])}">${esc(v.ps[i].nm)}</span>`).join("<i>←</i>")}</div>`;
    const M = set("msg", m);
    M.hidden = !m;
    const me = cur(v) && cur(v).pid === api.me;
    el.querySelector(".frx").classList.toggle("aim", !!me);
    if (v.ph === "cnt" && st.rs !== v.gid + v.r) {
      st.rs = v.gid + v.r;
      st.ck = 0;
    }
  }
  /* نتيجة الجولة تطلع بعد ما تنكشف نقاط كل قرص */
  function resHTML(v) {
    const nm = (t) => esc(N.teamName(t)),
      T = [...new Set(v.ps.map((p) => p.t))].map((t) => ({ t, p: v.res.pts[t] || 0, a: v.ps.find((q) => q.t === t).tot })).sort((a, b) => b.a - a.a);
    return `<strong>نقاط الجولة</strong><ol>${T.map((r, i) => `<li style="--tc:${TC[r.t]}"><i>${i + 1}</i><b>${nm(r.t)}</b><em dir="ltr">+${r.p}</em><span>${r.a}</span></li>`).join("")}</ol><small>${v.res.next === 2 ? "⚔️ تعادل! جولة فاصلة…" : v.res.next ? "الجولة الجاية بعد شوي…" : "النتيجة النهائية بعد شوي…"}</small>`;
  }
  function finalHTML(v) {
    const F = v.final || [],
      nm = (t) => esc(N.teamName(t)),
      av = (t) => avI((v.ps.find((p) => p.t === t) || {}).av),
      tie = F[1] && F[1].p === F[0].p;
    return `<div class="frx fr-final"><h2>طاولة <b>التصادم</b></h2><h3>${tie ? "🤝 تعادل على الصدارة" : `👑 ${F[0] ? nm(F[0].t) : ""} سيّد الطاولة`}</h3><table><thead><tr><th>#</th><th>اللاعب</th><th>المجموع</th><th>أقراص بالأحمر</th><th>أفضل جولة</th></tr></thead><tbody>${F.map((r, i) => `<tr class="${i ? "" : "win"}" style="--tc:${TC[r.t]}"><td>${i + 1}</td><td><img src="${av(r.t)}" alt=""> ${nm(r.t)}</td><td>${r.p}</td><td>${r.d}</td><td>${r.b}</td></tr>`).join("")}</tbody></table></div>`;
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
  function draft(st) {
    const v = st.v,
      n = performance.now();
    if (!mine(st) || n - (st.dt || 0) < 260 || st.da === st.a + "|" + st.p) return;
    st.dt = n;
    st.da = st.a + "|" + st.p;
    st.api.send("dr", { r: v.r, k: v.k, a: st.a, p: st.p });
  }
  function go(el) {
    const st = el._st,
      v = st.v;
    if (!mine(st) || st.api.now() < v.at + 250) return;
    st.sent = 1;
    st.gt = st.api.now();
    st.api.send("go", { r: v.r, k: v.k, a: st.a, p: st.p });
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
        f = (K.t = K.l || K.r || K.u || K.d ? (K.t || 0) + dt : 0),
        q = f < 0.25 ? 0.35 : Math.min(3, f * 2);
      if (K.l || K.r) st.a = clampA(me.s, st.a + (K.r ? 1 : -1) * Math.max(1, Math.round(300 * q * dt)));
      if (K.u || K.d) {
        st.pf = (st.pf == null ? st.p : st.pf) + (K.u ? 1 : -1) * 45 * dt;
        st.pf = Math.max(0, Math.min(100, st.pf));
        st.p = Math.round(st.pf);
      } else st.pf = null;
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
    const pw = el.querySelector('[data-tb="pw"]');
    if (st.p != null && pw._p !== st.p) {
      pw._p = st.p;
      pw.style.setProperty("--p", st.p);
      pw.querySelector("span").textContent = `القوة ${st.p}%`;
      pw.setAttribute("aria-valuenow", st.p);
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
      if (n > (st.ck || 0) - 1 && n < lab.length && n >= 0) (st.ck = n + 1), sfx(api, v.res.D[n] === 100 ? "sparkle" : v.res.D[n] ? "tick" : "land");
      const M = el.querySelector('[data-fr="msg"]');
      if (n >= lab.length + 1) {
        if (M.hidden) (M.hidden = false), (M.innerHTML = M._h = resHTML(v)), sfx(api, "reveal");
      }
    }
    if (!st.g3) return;
    const aim = c ? (me ? { a: st.a, p: st.p } : v.dr || { a: cenA(c.s), p: 40 }) : null;
    let line = null;
    if (c) {
      const key = `${v.r}|${v.k}|${aim.a}|${aim.p}|${v.b.length}`;
      if (st.lk !== key) (st.lk = key), (st.ln = path(v.b, shot(c.s, aim.a, aim.p)));
      line = { pts: st.ln, i: v.ord[v.k], s: c.s, a: aim.a, p: aim.p, me: c.pid === api.me ? 1 : 0 };
    }
    const my = v.ps.find((p) => p.pid === api.me);
    st.g3.update({ now, dt, D, P, lab, lead, aim: line, view: my ? my.s : 0, cnt: v.ph === "cnt" ? 1 : 0, W: v.ph === "cnt" ? v.res.pts : null, ps: v.ps.map((p) => ({ id: p.pid, s: p.s, t: p.t, col: colOf(p), sym: SYM[p.s] })) });
  }
  /* خط التوقع: أول 3.2 متر من المحاكاة الحقيقية نفسها (وما يبيّن وين بيوقف) */
  function path(b, s) {
    const M = sim(b.map((d) => [d[0], d[1]]), s, 1.6),
      j = M.n - 1,
      o = [[s.x, s.z]];
    let L = 0;
    for (let f = 1; f < M.nf && L < 3.2; f++) {
      const x = M.F[(f * M.n + j) * 2],
        z = M.F[(f * M.n + j) * 2 + 1],
        l = o[o.length - 1];
      L += Math.hypot(x - l[0], z - l[1]);
      o.push([x, z]);
    }
    return o;
  }
  function bind(el) {
    if (el._tbB) return;
    el._tbB = 1;
    const st = el._st;
    const KM = { KeyA: "l", ArrowLeft: "l", KeyD: "r", ArrowRight: "r", KeyW: "u", ArrowUp: "u", KeyS: "d", ArrowDown: "d" };
    const kd = (e) => {
      if (!el.isConnected) return document.removeEventListener("keydown", kd), document.removeEventListener("keyup", ku);
      if (st.key !== "live" || (e.target && /INPUT|TEXTAREA|SELECT/.test(e.target.tagName))) return;
      if (e.code === "Space" || e.code === "Enter") {
        if (!mine(st) && e.code === "Enter") return;
        e.preventDefault();
        if (!e.repeat) go(el);
      } else if (KM[e.code]) {
        e.preventDefault();
        st.K[KM[e.code]] = 1;
      }
    };
    const ku = (e) => KM[e.code] && (st.K[KM[e.code]] = 0);
    document.addEventListener("keydown", kd);
    document.addEventListener("keyup", ku);
    window.addEventListener("blur", () => (st.K = {}));
    const aimAt = (e) => {
      const c = mine(st);
      if (!c || !st.g3) return;
      const q = st.g3.pick(e.clientX, e.clientY);
      if (!q) return;
      const dx = q[0] - SPN[c.s][0],
        dz = q[1] - SPN[c.s][1];
      if (Math.hypot(dx, dz) > 0.35) st.a = clampA(c.s, (Math.atan2(dz, dx) * 1800) / Math.PI);
    };
    const setP = (e) => {
      const r = el.querySelector('[data-tb="pw"]').getBoundingClientRect();
      st.p = Math.max(0, Math.min(100, Math.round(((e.clientX - r.left - 8) / (r.width - 16)) * 100)));
    };
    let dg = null;
    el.addEventListener("pointerdown", (e) => {
      if (st.key !== "live" || !e.target.closest(".fr-stage")) return;
      const b = e.target.closest("[data-tb]");
      if (b) {
        e.preventDefault();
        const k = b.dataset.tb;
        if (k === "go") return go(el);
        dg = { id: e.pointerId, k };
        try {
          b.setPointerCapture(e.pointerId);
        } catch (_) {}
        if (k === "pw") setP(e);
        else st.K[k === "1" ? "r" : "l"] = 1;
        return;
      }
      if (!e.target.closest("canvas")) return;
      e.preventDefault();
      if (e.pointerType === "mouse") {
        if (e.button === 0) aimAt(e), go(el);
        return;
      }
      dg = { id: e.pointerId, k: "aim" };
      aimAt(e);
    });
    el.addEventListener("pointermove", (e) => {
      if (dg && e.pointerId === dg.id) dg.k === "pw" ? setP(e) : dg.k === "aim" && aimAt(e);
      else if (e.pointerType === "mouse" && e.target.closest && e.target.closest("canvas")) aimAt(e);
    });
    const up = (e) => {
      if (!dg || e.pointerId !== dg.id) return;
      st.K.l = st.K.r = 0;
      dg = null;
    };
    el.addEventListener("pointerup", up);
    el.addEventListener("pointercancel", up);
    el.addEventListener(
      "wheel",
      (e) => {
        if (st.key !== "live" || !e.target.closest(".fr-stage") || !mine(st)) return;
        e.preventDefault();
        st.p = Math.max(0, Math.min(100, st.p + (e.deltaY < 0 ? 2 : -2)));
      },
      { passive: false },
    );
    el.addEventListener("contextmenu", (e) => e.target.closest(".fr-stage") && e.preventDefault());
  }
  window.TFM_TBL = SIM;
})();
