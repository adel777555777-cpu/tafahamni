/* =====================================================================
   منصة الألوان 🟨🟥🟩 — لعبة بقاء ثلاثية الأبعاد
   سبع منصات سداسية فوق الماء: ست ملونة حول مركز رمادي. كل موجة ينعلن لون، وخلال مهلة قصيرة
   لازم تكون واقف على المنصة بنفس اللون. باقي المنصات (والمركز) تنزل بالماء، واللي فوقها يطيح.
   آخر ناجي يفوز بالجولة. المهلة تقصر مع كل موجة (4 ثواني لين 1.8).

   التحكيم (جهاز الهوست هو المرجع):
   • كل جهاز يرسل موقعه مع وقته (بساعة الهوست المتزامنة). عند الحسم يحسب الهوست موقع كل لاعب
     «لحظة انتهاء المهلة بالضبط» من تاريخ مواقعه، بعد انتظار صغير معلن (450ms) لوصول الرسائل،
     عشان النت البطيء ما يظلم أحد. بعد انتهاء المهلة يتجمد التحكم عند الكل.
   • القاعدة المعلنة: تنجو بس إذا كنت «واقف على الأرض» فوق منصة اللون الصحيح لحظة انتهاء الوقت
     (اللي بالهوا ما ينجو)، والحكم على مركز القدم داخل شكل المنصة — مو على لون الصورة.
   • الهوست يتحقق من السرعة (ما فيه انتقال فوري) ومن عدم الحركة بعد القفل.
   • إذا طاح الكل بنفس الموجة: ما ينقصى أحد وتنعاد الموجة (بحد 3 مرات، بعدها تعادل).
   • في الفرق: كل لاعب يتحرك لحاله، والجولة لفريق آخر لاعب باقي.
   ===================================================================== */
(function () {
  "use strict";
  const N = window.NET;
  if (!N) return;
  const { esc, TC } = N;

  /* ---------------- الإعدادات ---------------- */
  const PRIZE = 300; /* جائزة الفائز بكل جولة */
  const COUNT = 3000,
    W0 = 4000,
    WMIN = 1800,
    WSTEP = 250,
    WARN = 700,
    LAG = 450,
    DROP = 450,
    HOLD = 1100,
    RAISE = 500,
    GAP = 900,
    RRES = 5000;
  const SPD = 5.0;
  const R = 2.0; /* نصف قطر المنصة (من المركز للرأس) */
  const RI = (R * Math.sqrt(3)) / 2; /* نصف القطر الداخلي */
  const COLS = [
    { k: "y", nm: "أصفر", c: "#ffc93a", e: "🟨" },
    { k: "r", nm: "أحمر", c: "#ff4a4a", e: "🟥" },
    { k: "g", nm: "أخضر", c: "#4fd84a", e: "🟩" },
    { k: "p", nm: "وردي", c: "#ff7ac0", e: "🩷" },
    { k: "v", nm: "بنفسجي", c: "#9a5af0", e: "🟪" },
    { k: "c", nm: "سماوي", c: "#3ad8f0", e: "🟦" },
  ];
  /* مواقع المنصات: المركز (6) + ست حوله بزوايا متساوية — نفس المسافة لكل لون */
  const HEX = (() => {
    const A = [];
    /* الترتيب بالصورة المعتمدة: أصفر (فوق يسار)، أحمر (فوق يمين)، أخضر (يمين)، وردي، بنفسجي، سماوي */
    const ang = [-120, -60, 0, 60, 120, 180];
    ang.forEach((d, i) => {
      const a = (d * Math.PI) / 180;
      A.push({ i, x: +(Math.cos(a) * 2 * RI).toFixed(4), z: +(Math.sin(a) * 2 * RI).toFixed(4) });
    });
    A.push({ i: 6, x: 0, z: 0 });
    return A;
  })();
  function inHex(px, pz, h) {
    const x = Math.abs(px - h.x),
      z = Math.abs(pz - h.z);
    return x <= RI && x * 0.5 + z * (Math.sqrt(3) / 2) <= RI;
  }
  function hexAt(x, z) {
    for (const h of HEX) if (inHex(x, z, h)) return h.i;
    return -1;
  }
  window.CPL_GEO = { HEX, R, RI, inHex, hexAt, COLS };

  const M$ = (p) => {
    const T = window.TFH_MONEY;
    const r = T ? T.rate("cpl") : 1;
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
  const HIST = new Map();
  function newGame(G) {
    G.ph = "ready";
    G.gid = N.rid(6);
    G.rd = 0;
    G.wins = {};
    G.applied = [];
    G.res = null;
    G.final = null;
  }
  function startRound(G, ctx) {
    const now = ctx.now();
    G.pl = roster(ctx).slice(0, 6);
    G.st = {};
    /* نقاط بداية متماثلة على المنصة الوسطى */
    const n = G.pl.length;
    G.pl.forEach((p, i) => {
      const a = (i / n) * Math.PI * 2 + Math.PI / 4;
      const x = +(Math.cos(a) * 0.95).toFixed(3),
        z = +(Math.sin(a) * 0.95).toFixed(3);
      G.st[p.pid] = { x, z, h: +(a + Math.PI).toFixed(3), g: 1, t: now, dead: 0, dw: 0, sw: 0 };
      HIST.set(G.gid + G.rd + p.pid, [{ t: now, x, z, g: 1 }]);
    });
    G.wave = 0;
    G.redo = 0;
    G.last = -1;
    G.used = [0, 0, 0, 0, 0, 0];
    G.ph = "count";
    G.A = now + COUNT; /* أول إعلان */
    setWave(G, G.A);
    G.res = null;
    ctx.log(`🟨 منصة الألوان: الجولة ${G.rd + 1}`, "sys");
  }
  function setWave(G, A) {
    /* لون عشوائي بدون تكرار مباشر، مع موازنة التكرار عبر الجولة */
    const min = Math.min(...G.used.filter((_, i) => i !== G.last));
    const C = [0, 1, 2, 3, 4, 5].filter((i) => i !== G.last && G.used[i] <= min + 1);
    const c = C[rint(C.length)];
    G.col = c;
    G.used[c]++;
    G.last = c;
    const W = Math.max(WMIN, W0 - WSTEP * G.wave);
    G.A = A;
    G.W = W;
    G.E = A + W; /* نهاية المهلة */
    G.D = G.E + LAG; /* بداية النزول */
    G.U = G.D + DROP + HOLD; /* بداية الصعود */
    G.N = G.U + RAISE + GAP; /* الإعلان الجاي */
  }
  function posAt(H, t) {
    let best = H[0];
    for (const s of H) {
      if (s.t <= t) best = s;
      else break;
    }
    return best;
  }
  function resolve(G, ctx) {
    const alive = G.pl.filter((p) => !G.st[p.pid].dead);
    const fail = [];
    alive.forEach((p) => {
      const s = G.st[p.pid];
      const H = HIST.get(G.gid + G.rd + p.pid) || [{ t: s.t, x: s.x, z: s.z, g: s.g }];
      const q = posAt(H, G.E + 40);
      const off = ctx.online(p.pid) === false && ctx.now() - (s.t || 0) > 6000;
      const ok = !off && !q.f && q.g && hexAt(q.x, q.z) === G.col;
      if (!ok) fail.push(p);
      s.rx = q.x;
      s.rz = q.z;
    });
    G.lastFail = fail.map((p) => p.pid);
    if (fail.length && fail.length === alive.length) {
      /* طاح الكل: ما ينقصى أحد وتنعاد الموجة */
      G.redo++;
      G.allFail = 1;
      if (G.redo >= 3) {
        endRound(G, ctx, alive, "تعادل: الكل طاح 3 مرات ورا بعض");
        return;
      }
      /* اللي طاحوا بالماء يرجعون على المنصة الوسطى بمواقع متماثلة */
      alive.forEach((p, i) => {
        const s = G.st[p.pid];
        if (hexAt(s.rx, s.rz) < 0 || s.x == null || hexAt(s.x, s.z) < 0) {
          const a = (i / alive.length) * Math.PI * 2 + Math.PI / 4;
          s.x = +(Math.cos(a) * 0.95).toFixed(3);
          s.z = +(Math.sin(a) * 0.95).toFixed(3);
        }
        s.rs = (s.rs || 0) + 1;
        s.t = G.U + RAISE;
        const H = HIST.get(G.gid + G.rd + p.pid) || [];
        H.push({ t: s.t, x: s.x, z: s.z, g: 1 });
        HIST.set(G.gid + G.rd + p.pid, H);
      });
      ctx.log("🌊 الكل طاح! الموجة تنعاد بدون إقصاء", "act");
    } else {
      G.allFail = 0;
      G.redo = 0;
      fail.forEach((p) => {
        G.st[p.pid].dead = ctx.now();
        G.st[p.pid].dw = G.wave + 1;
      });
      if (fail.length) ctx.log(`💦 طاح: ${fail.map((p) => p.nm).join("، ")}`, "act");
    }
    const left = G.pl.filter((p) => !G.st[p.pid].dead);
    left.forEach((p) => {
      if (!G.allFail) G.st[p.pid].sw = G.wave + 1;
    });
    const sides = new Set(left.map((p) => p.t));
    if (left.length <= 1 || (team() && sides.size === 1)) G.endPend = 1;
  }
  function endRound(G, ctx, winners, why) {
    G.ph = "rres";
    G.resAt = ctx.now();
    const W = winners || [];
    const share = W.length ? Math.round(PRIZE / (team() ? 1 : W.length)) : 0;
    const sides = [...new Set(W.map((p) => p.t))];
    if (team() && sides.length === 1) {
      const t = sides[0];
      if (ctx.add(t, PRIZE, "منصة الألوان: فوز بالجولة", `cpl:${G.gid}:${G.rd}:t${t}`)) G.applied.push([t, PRIZE]);
      G.wins["t" + t] = (G.wins["t" + t] || 0) + 1;
    } else
      W.forEach((p) => {
        const amt = team() ? Math.round(PRIZE / W.length) : share;
        if (ctx.add(p.t, amt, "منصة الألوان: فوز بالجولة", `cpl:${G.gid}:${G.rd}:${p.pid}`)) G.applied.push([p.t, amt]);
      });
    W.forEach((p) => (G.wins[p.pid] = (G.wins[p.pid] || 0) + 1));
    G.res = {
      rd: G.rd,
      why,
      win: W.map((p) => p.pid),
      rows: G.pl
        .map((p) => {
          const s = G.st[p.pid];
          return { pid: p.pid, t: p.t, nm: p.nm, av: p.av, sw: s.sw, dw: s.dw, win: W.some((w) => w.pid === p.pid) ? 1 : 0 };
        })
        .sort((a, b) => b.win - a.win || (b.dw || 999) - (a.dw || 999) || b.sw - a.sw),
    };
    ctx.log(`🏁 منصة الألوان: ${why}`, "sys");
  }

  N.reg({
    id: "cpl",
    title: "منصة الألوان",
    skin: "gx-cpl",
    how: "سبع منصات فوق الماء: ست ملونة ومركز رمادي. كل موجة <b>ينعلن لون</b>، وخلال مهلة قصيرة <b>انتقل للمنصة بنفس اللون</b>. باقي المنصات (حتى المركز) <b>تنزل بالماء</b> واللي فوقها يطيح. المهلة تقصر كل موجة. <b>تنجو بس إذا كنت واقف على المنصة الصحيحة لحظة انتهاء الوقت — اللي بالهوا ما ينجو.</b> آخر ناجي يفوز بالجولة (" +
      "$300). إذا طاح الكل بنفس الموجة تنعاد بدون إقصاء.",
    defaults: () => ({ rounds: 3 }),
    setupHTML(o) {
      return `<div class="nx-opts"><b>عدد الجولات</b><div class="seg2">${[1, 3, 5].map((v) => `<button type="button" data-nx="opt" data-k="rounds" data-v="${v}" aria-pressed="${String(o.rounds) === String(v)}">${v === 1 ? "جولة وحدة" : v + " جولات"}</button>`).join("")}</div></div>`;
    },
    check(ctx) {
      return roster(ctx).length < 2 ? "تحتاج لاعبين اثنين على الأقل" : "";
    },
    init(ctx, o) {
      const G = { o: { rounds: [1, 3, 5].includes(+o.rounds) ? +o.rounds : 3 } };
      newGame(G);
      return G;
    },
    view(G, who, ctx) {
      const v = { ph: G.ph, gid: G.gid, rd: G.rd, nr: G.o.rounds, team: team() ? 1 : 0 };
      const live = G.ph === "count" || G.ph === "play" || G.ph === "rres";
      const R0 = roster(ctx);
      v.ps = (live ? G.pl : R0).map((p) => {
        const s = live && G.st ? G.st[p.pid] : null;
        return s
          ? { pid: p.pid, t: p.t, nm: p.nm, av: p.av, on: ctx.online(p.pid), x: +s.x.toFixed(2), z: +s.z.toFixed(2), h: +(+s.h).toFixed(2), g: s.g ? 1 : 0, j: s.j || 0, ts: s.t, vx: s.vx || 0, vz: s.vz || 0, dead: s.dead, rx: s.rx, rz: s.rz, sw: s.sw, rs: s.rs || 0 }
          : { pid: p.pid, t: p.t, nm: p.nm, av: p.av, on: ctx.online(p.pid) };
      });
      if (live) Object.assign(v, { wave: G.wave, col: G.col, A: G.A, W: G.W, E: G.E, D: G.D, U: G.U, Nx: G.N, allFail: G.allFail || 0, fail: G.lastFail || [] });
      v.wins = G.wins;
      if (G.ph === "rres") {
        v.res = G.res;
        v.resAt = G.resAt;
      }
      if (G.ph === "final") v.final = G.final;
      if (who.role === "player" && N.isSeat(who.side)) v.me = { t: who.side };
      if (who.role === "host") {
        v.status = v.ps.map((p) => ({ pid: p.pid, sd: p.t, r: "", x: !live ? "جاهز" : p.dead ? "💦 طاح" : "🟢 صامد", ok: true, now: false }));
        v.ctl =
          G.ph === "ready"
            ? [{ c: "start", t: "▶ ابدأ" }]
            : G.ph === "final"
              ? [{ c: "redo", t: "🔁 إعادة اللعبة (تنسحب المكاسب)", ghost: true }]
              : G.ph === "rres"
                ? [{ c: "next", t: "⏩ الجولة الجاية الحين", ghost: true }]
                : [{ c: "force", t: "⏭ أنهِ الجولة (تعادل)", ghost: true }];
      }
      return v;
    },
    fast: {
      a: { mv: 1 },
      get: (G, pid) => {
        const s = (G.ph === "play" || G.ph === "count") && G.st && G.st[pid];
        return s && !s.dead ? { p: pid, r: G.rd, x: +s.x.toFixed(3), z: +s.z.toFixed(3), h: +(+s.h).toFixed(2), g: s.g ? 1 : 0, j: s.j || 0, ts: s.t, vx: s.vx || 0, vz: s.vz || 0 } : 0;
      },
      ap(v, q) {
        const p = v.rd === q.r && v.ps.find((x) => x.pid === q.p);
        if (!p || p.dead || !(q.ts > p.ts)) return;
        const { r, p: _, ...o } = q;
        Object.assign(p, o);
      },
    },
    act(G, who, a, d, ctx) {
      if (a !== "mv") return "";
      if (!N.isSeat(who.side)) return 0;
      if (G.ph !== "play" && G.ph !== "count") return 0;
      const s = G.st && G.st[who.pid];
      if (!s || s.dead) return 0;
      const now = ctx.now();
      d = d || {};
      let x = +d.x,
        z = +d.z;
      if (!isFinite(x) || !isFinite(z)) return 0;
      /* وقت العيّنة (بساعة الهوست) — ما نقبل وقت مستقبلي ولا قديم كثير */
      let t = Math.round(+d.t || now);
      t = Math.max(now - 900, Math.min(now + 60, t));
      if (t <= s.t) t = s.t + 1;
      /* بعد انتهاء المهلة وقبل ما ترجع المنصات: الموقع ما يتغير */
      if (G.ph === "play" && t > G.E && t < G.U + RAISE) {
        if (Math.hypot(x - s.x, z - s.z) > 0.05) {
          x = s.x;
          z = s.z;
        }
      }
      const dt = Math.max(0.03, (t - s.t) / 1000);
      const maxd = SPD * 1.3 * dt + 0.35;
      const dd = Math.hypot(x - s.x, z - s.z);
      if (dd > maxd) {
        x = s.x + ((x - s.x) * maxd) / dd;
        z = s.z + ((z - s.z) * maxd) / dd;
      }
      s.x = x;
      s.z = z;
      s.h = isFinite(+d.h) ? +d.h : s.h;
      s.vx = isFinite(+d.vx) ? +Math.max(-9, Math.min(9, +d.vx)).toFixed(2) : 0;
      s.vz = isFinite(+d.vz) ? +Math.max(-9, Math.min(9, +d.vz)).toFixed(2) : 0;
      s.g = d.g ? 1 : 0;
      s.j = d.j ? 1 : 0;
      s.t = t;
      const H = HIST.get(G.gid + G.rd + who.pid) || [];
      H.push({ t, x, z, g: s.g, f: d.f ? 1 : 0 });
      while (H.length > 110) H.shift();
      HIST.set(G.gid + G.rd + who.pid, H);
      /* طاح بالماء بنفسه أثناء المهلة (طلع برا المنصات) */
      if (d.f && G.ph === "play" && hexAt(x, z) === -1 && t < G.E) {
        s.ff = 1;
      }
      return 2;
    },
    ctl(G, c, d, ctx) {
      if (c === "start" && G.ph === "ready") {
        if (roster(ctx).length < 2) return "تحتاج لاعبين اثنين على الأقل";
        G.rd = 0;
        G.wins = {};
        startRound(G, ctx);
        return true;
      }
      if (c === "force" && (G.ph === "play" || G.ph === "count")) {
        endRound(
          G,
          ctx,
          G.pl.filter((p) => !G.st[p.pid].dead),
          "الهوست أنهى الجولة"
        );
        return true;
      }
      if (c === "next" && G.ph === "rres") {
        G.resAt = ctx.now() - RRES;
        return true;
      }
      if (c === "redo" && G.ph === "final") {
        (G.applied || []).forEach(([t, p]) => ctx.add(t, -p, "إعادة منصة الألوان: سحب المكاسب"));
        newGame(G);
        ctx.log("الهوست أعاد «منصة الألوان»", "sys");
        return true;
      }
      return "";
    },
    tick(G, ctx) {
      const now = ctx.now();
      if (G.ph === "count" && now >= G.A) {
        G.ph = "play";
        return true;
      }
      if (G.ph === "play") {
        if (!G.resolved && now >= G.D) {
          G.resolved = 1;
          resolve(G, ctx);
          return true;
        }
        if (G.resolved && now >= G.U + RAISE) {
          G.resolved = 0;
          if (G.endPend) {
            G.endPend = 0;
            const left = G.pl.filter((p) => !G.st[p.pid].dead);
            endRound(G, ctx, left, left.length ? `${left.map((p) => p.nm).join(" و")} آخر ${left.length > 1 ? "الناجين" : "ناجي"}!` : "ما نجا أحد");
            return true;
          }
          if (!G.allFail) G.wave++;
          setWave(G, G.U + RAISE + GAP);
          return true;
        }
        /* المنقطع أكثر من 8 ثواني = يطيح */
        let ch = false;
        G.pl.forEach((p) => {
          const s = G.st[p.pid];
          if (!s.dead && ctx.online(p.pid) === false && now - s.t > 8000) {
            s.dead = now;
            s.dw = G.wave + 1;
            ch = true;
          }
        });
        if (ch) {
          const left = G.pl.filter((p) => !G.st[p.pid].dead);
          if (left.length <= 1 || (team() && new Set(left.map((p) => p.t)).size === 1)) endRound(G, ctx, left, "انقطع الباقين");
        }
        return ch;
      }
      if (G.ph === "rres" && now > G.resAt + RRES) {
        G.rd++;
        if (G.rd >= G.o.rounds) {
          G.ph = "final";
          const R0 = roster(ctx);
          G.final = R0.map((p) => ({ pid: p.pid, t: p.t, nm: p.nm, av: p.av, w: G.wins[p.pid] || 0 })).sort((a, b) => b.w - a.w);
          ctx.log("🏁 منصة الألوان: انتهت اللعبة", "sys");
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
      if (!v || v.ph == null) return;
      if (v.ph === "ready") {
        if (st.key !== "ready") {
          st.key = "ready";
          teardown(st);
          el.innerHTML = readyHTML(v);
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
      const key = "live|" + v.gid + "|" + v.rd;
      if (st.key !== key) {
        st.key = key;
        teardown(st);
        el.innerHTML = liveHTML(v);
        st.loc = null;
        st.ev = {};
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
  function teardown(st) {
    st.tok = (st.tok || 0) + 1;
    if (st.g3) {
      try {
        st.g3.dispose();
      } catch (e) {}
      st.g3 = null;
    }
  }

  /* ---------------- الشاشات ---------------- */
  const LOGO = `<i class="cp-logo" aria-hidden="true">${COLS.slice(0, 4)
    .map((c) => `<b style="background:${c.c}"></b>`)
    .join("")}</i>`;
  function readyHTML(v) {
    return `<div class="cp cp-ready"><div class="cp-title">${LOGO}<span>منصة الألوان</span></div>
<div class="cp-cover"><img src="img/g_cpl.webp" alt=""></div>
<ul class="cp-rules"><li>📢 ينعلن لون… انتقل للمنصة بنفس اللون بسرعة</li><li>🌊 باقي المنصات (حتى الرمادي) تنزل بالماء</li><li>🦶 لازم تكون <b>واقف</b> عليها لحظة انتهاء الوقت (اللي بالهوا ما ينجو)</li><li>🏆 آخر ناجي يفوز بالجولة: ${M$(PRIZE)}</li></ul>
<div class="cp-ros">${v.ps.map((p) => `<div class="cp-pc" style="--tc:${colOf(p.t)}"><img src="${av(p.av)}" alt=""><b>${esc(p.nm)}</b></div>`).join("")}</div>
<p class="cp-muted">بانتظار بداية الهوست…</p></div>`;
  }
  function liveHTML(v) {
    return `<div class="cp cp-live">
<div class="cp-stage">
<canvas class="cp-cv" aria-label="منصة الألوان"></canvas>
<div class="cp-top">
 <div class="cp-chip"><small>الجولة</small><b dir="ltr">⚑ ${v.rd + 1} / ${v.nr}</b></div>
 <div class="cp-title">${LOGO}<span>منصة الألوان</span></div>
 <div class="cp-chip"><small>الوقت</small><b dir="ltr" data-cp="time">⏱ --</b></div>
</div>
<div class="cp-ann" data-cp="ann" hidden></div>
<div class="cp-big" data-cp="big" hidden></div>
<div class="cp-hint" data-cp="hint"><span class="cp-ex">!</span> <span data-cp="htx">استعد…</span></div>
<div class="cp-ctl"><div class="cp-joy" data-cp="joy"><i></i></div><button type="button" class="cp-jump" data-cp="jump" aria-label="قفز">⤒<small>قفز</small></button></div>
<div class="cp-ov" data-cp="ov" hidden></div>
<div class="cp-load" data-cp="load">⏳ جاري تجهيز المنصات…</div>
</div>
<div class="cp-ros" data-cp="ros"></div></div>`;
  }
  function finalHTML(v, api) {
    const F = v.final || [];
    const top = F.length ? F[0].w : 0;
    return `<div class="cp cp-final"><div class="cp-title">${LOGO}<span>منصة الألوان</span></div><h3 class="cp-sub">🏆 النتائج النهائية</h3>
<table class="cp-tab"><thead><tr><th>اللاعب</th><th>جولات فاز فيها</th></tr></thead><tbody>${F.map((r) => `<tr class="${r.w === top && top > 0 ? "win" : ""}${r.pid === api.me ? " me" : ""}" style="--tc:${colOf(r.t)}"><td><img src="${av(r.av)}" alt=""> ${esc(r.nm)}${r.w === top && top > 0 ? " 👑" : ""}</td><td>${r.w}</td></tr>`).join("")}</tbody></table>
<p class="cp-muted">كل جولة فوز = ${M$(PRIZE)} انضافت للأرصدة</p></div>`;
  }
  function paint(el) {
    const st = el._st,
      v = st.v,
      api = st.api;
    if (!st.key || !st.key.startsWith("live")) return;
    const q = (k) => el.querySelector(`[data-cp="${k}"]`);
    const ros = q("ros");
    if (ros) {
      const h = v.ps.map((p) => `<div class="cp-pc${p.pid === api.me ? " me" : ""}${p.dead ? " dead" : ""}${p.on === false ? " off" : ""}" style="--tc:${colOf(p.t)}"><img src="${av(p.av)}" alt=""><b>${esc(p.nm)}</b><i>${p.dead ? "💦 طاح" : v.wins && v.wins[p.pid] ? "🏆×" + v.wins[p.pid] : ""}</i></div>`).join("");
      if (ros._h !== h) {
        ros._h = h;
        ros.innerHTML = h;
      }
    }
    const ov = q("ov");
    if (ov) {
      let h = "";
      if (v.ph === "rres" && v.res) {
        const R0 = v.res;
        h = `<div class="cp-card"><h3>نهاية الجولة ${R0.rd + 1}</h3><p class="cp-win">${esc(R0.why)}</p>
<table class="cp-tab"><thead><tr><th>اللاعب</th><th>الموجات</th><th></th></tr></thead><tbody>${R0.rows.map((r) => `<tr class="${r.pid === api.me ? "me" : ""}${r.win ? " win" : ""}" style="--tc:${colOf(r.t)}"><td><img src="${av(r.av)}" alt=""> ${esc(r.nm)}</td><td>${r.sw}</td><td>${r.win ? `🏆 +${M$(v.team ? PRIZE : Math.round(PRIZE / Math.max(1, R0.win.length)))}` : r.dw ? `💦 بالموجة ${r.dw}` : ""}</td></tr>`).join("")}</tbody></table>
<p class="cp-muted">${v.rd + 1 < v.nr ? "الجولة الجاية بعد شوي…" : "النتائج النهائية جاية…"}</p></div>`;
      }
      if (ov._h !== h) {
        ov._h = h;
        ov.innerHTML = h;
        ov.hidden = !h;
        if (h) sfx(api, "win");
      }
    }
  }
  /* الإعلانات والمؤقت كل إطار */
  function hud(el, now) {
    const st = el._st,
      v = st.v,
      api = st.api;
    const q = (k) => el.querySelector(`[data-cp="${k}"]`);
    const ev = st.ev || (st.ev = {});
    const C = COLS[v.col] || COLS[0];
    const tm = q("time"),
      ann = q("ann"),
      big = q("big"),
      htx = q("htx"),
      hint = q("hint");
    let ttx = "⏱ --",
      atx = "",
      btx = "",
      hx = "استعد…",
      warn = false;
    const wk = v.rd + ":" + v.A;
    if (v.ph === "count" || now < v.A) {
      const s = Math.ceil((v.A - now) / 1000);
      if (v.wave === 0 && v.ph === "count") {
        btx = s > 0 ? String(s) : "";
        hx = "الجولة تبدأ… استعد";
        if (s > 0 && s <= 3 && !ev["c" + v.rd + s]) {
          ev["c" + v.rd + s] = 1;
          sfx(api, "count");
        }
      } else hx = v.allFail ? "🌊 الكل طاح! الموجة تنعاد بدون إقصاء" : "الموجة الجاية…";
    } else if (v.ph === "play" && now < v.E) {
      const left = v.E - now;
      ttx = "⏱ " + (left / 1000).toFixed(1);
      warn = left <= WARN;
      atx = `<span class="cp-sw" style="background:${C.c}"></span> ${C.nm}`;
      hx = "انتقل بسرعة إلى اللون المطلوب";
      if (!ev["a" + wk]) {
        ev["a" + wk] = 1;
        sfx(api, "go");
      }
      if (warn && !ev["w" + wk]) {
        ev["w" + wk] = 1;
        sfx(api, "tick");
      }
    } else if (v.ph === "play") {
      ttx = "⏱ 0.0";
      atx = `<span class="cp-sw" style="background:${C.c}"></span> ${C.nm}`;
      hx = now < v.D ? "🔒 انتهى الوقت!" : now < v.U ? "🌊 المنصات تنزل…" : "⬆️ المنصات ترجع";
      if (now >= v.D && !ev["d" + wk]) {
        ev["d" + wk] = 1;
        sfx(api, "drop");
      }
    }
    if (tm && tm.textContent !== ttx) tm.textContent = ttx;
    if (tm) tm.parentElement.classList.toggle("warn", warn);
    if (ann) {
      const h = atx ? `<small>اللون المطلوب</small><b>${atx}</b>` : "";
      if (ann._h !== h) {
        ann._h = h;
        ann.innerHTML = h;
        ann.hidden = !h;
        ann.style.setProperty("--cc", C.c);
      }
      ann.classList.toggle("warn", warn);
    }
    if (big) {
      big.hidden = !btx;
      if (btx && big.textContent !== btx) big.textContent = btx;
    }
    if (htx && htx.textContent !== hx) htx.textContent = hx;
    if (hint) hint.classList.toggle("warn", warn);
    /* إشعار طيحتي */
    const me = v.ps.find((p) => p.pid === api.me);
    if (me && me.dead && !ev["dd" + v.rd]) {
      ev["dd" + v.rd] = 1;
      sfx(api, "lose");
    }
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
    const tok = st.tok;
    const cv = el.querySelector(".cp-cv");
    const ld = el.querySelector('[data-cp="load"]');
    try {
      if (!window.THREE) await loadScript(THREE_URLS[0]).catch(() => loadScript(THREE_URLS[1]));
      if (!window.TFM_CHAR) await loadScript("js/char3d.js?v=" + (window.TFM_BUILD || "1"));
      if (!window.TFM_CINE) await loadScript("js/cine3d.js?v=" + (window.TFM_BUILD || "1"));
      await loadScript("js/cpl3d.js?v=" + (window.TFM_BUILD || "1"));
      if (st.tok !== tok || !el.isConnected) return;
      const t = document.createElement("canvas");
      if (!(t.getContext("webgl2") || t.getContext("webgl"))) throw new Error("webgl");
      st.g3 = window.CPL3D.create(window.THREE, cv, { geo: window.CPL_GEO });
      if (ld) ld.hidden = true;
      let last = performance.now();
      let acc = 0;
      const fr = () => {
        if (st.tok !== tok || !el.isConnected || !st.g3) {
          if (!el.isConnected) teardown(st);
          return;
        }
        requestAnimationFrame(fr);
        const pn = performance.now();
        let dt = Math.min(0.1, (pn - last) / 1000);
        last = pn;
        /* فيزياء بخطوة ثابتة (نفس السلوك بكل الأجهزة مهما كان معدل الإطارات) */
        acc += dt;
        let n = 0;
        while (acc >= 1 / 120 && n < 24) {
          step(el, 1 / 120);
          acc -= 1 / 120;
          n++;
        }
        const now = st.api.now();
        hud(el, now);
        sendPos(el, now);
        st.g3.update(st.v, { now, dt, loc: st.loc, me: st.api.me, plat: platY, colOf });
      };
      requestAnimationFrame(fr);
    } catch (e) {
      if (ld) ld.textContent = "⚠️ جهازك ما يدعم الرسم ثلاثي الأبعاد (WebGL)";
    }
  }
  /* ارتفاع كل منصة (0 = فوق، سالب = نازلة) حسب جدول الموجة — نفس الحساب بكل جهاز */
  function platY(v, i, now) {
    if (!v || v.ph !== "play" || v.D == null) return 0;
    if (v.col === i && i !== 6) return 0;
    if (v.allFail && now < v.A) return 0;
    const ease = (u) => (u < 0.5 ? 2 * u * u : 1 - Math.pow(-2 * u + 2, 2) / 2);
    const DEEP = -2.9;
    if (now < v.D) return 0;
    if (now < v.D + DROP) return DEEP * ease((now - v.D) / DROP);
    if (now < v.U) return DEEP;
    if (now < v.U + RAISE) return DEEP * (1 - ease((now - v.U) / RAISE));
    return 0;
  }
  /* حركة اللاعب المحلية */
  const GRAV = 18,
    JV = 5.8,
    ACC = 20,
    DEC = 25;
  function step(el, dt) {
    const st = el._st,
      v = st.v,
      api = st.api;
    const me = v.ps.find((p) => p.pid === api.me);
    if (!me || me.x == null) {
      st.loc = null;
      return;
    }
    const now = api.now();
    if (!st.loc || st.loc.rd !== v.rd) st.loc = { rd: v.rd, x: me.x, z: me.z, y: 0, vx: 0, vz: 0, vy: 0, h: me.h, g: 1, coy: 0, jb: 0, f: 0, sp: 0, d: 0, land: 0 };
    const L = st.loc;
    /* الهوست رجّعني (موجة انعادت) أو أنا طايح والهوست يقول صامد: نرجع لموقعه المعتمد */
    const outDrop = v.ph !== "play" || now < v.D || now > v.U + RAISE + 150;
    const mism = L.f && L.fDrop && v.A !== L.fwA && hexAt(me.x, me.z) >= 0;
    if (!me.dead && outDrop && ((me.rs || 0) !== (L.rs || 0) || mism)) {
      Object.assign(L, { x: me.x, z: me.z, y: 0, vy: 0, vx: 0, vz: 0, f: 0, g: 1, rs: me.rs || 0, forceFall: 0 });
      st.sendNow = 1;
    }
    if (me.dead && !L.f && L.y > -0.5) {
      /* الهوست حكم إني طحت: المنصة تنزل من تحتي */
      L.forceFall = 1;
    }
    if (L.f) {
      L.vy -= GRAV * dt;
      L.y = Math.max(-6, L.y + L.vy * dt);
      return;
    }
    const locked = v.ph === "play" && now >= v.E && now < v.U + RAISE;
    const canMove = !me.dead && (v.ph === "play" || v.ph === "count") && !locked;
    let ix = 0,
      iz = 0;
    if (canMove) {
      const inp = st.inp || { x: 0, y: 0 };
      ix = inp.x;
      iz = -inp.y;
      const K = st.keys || {};
      ix += (K.d ? 1 : 0) - (K.a ? 1 : 0);
      iz += (K.s ? 1 : 0) - (K.w ? 1 : 0);
      const m = Math.hypot(ix, iz);
      if (m > 1) {
        ix /= m;
        iz /= m;
      }
    }
    /* تسارع وتباطؤ */
    const tx = ix * SPD,
      tz = iz * SPD;
    const a = Math.hypot(ix, iz) > 0.05 ? ACC : DEC;
    const dvx = tx - L.vx,
      dvz = tz - L.vz,
      dm = Math.hypot(dvx, dvz),
      mx = a * dt;
    if (dm > mx) {
      L.vx += (dvx / dm) * mx;
      L.vz += (dvz / dm) * mx;
    } else {
      L.vx = tx;
      L.vz = tz;
    }
    if (locked) {
      L.vx = L.vz = 0;
    }
    const ox = L.x,
      oz = L.z;
    L.x += L.vx * dt;
    L.z += L.vz * dt;
    /* حدود عامة (ما يطلع بعيد) */
    const rr = Math.hypot(L.x, L.z);
    if (rr > 9) {
      L.x *= 9 / rr;
      L.z *= 9 / rr;
    }
    const md = Math.hypot(L.x - ox, L.z - oz);
    L.d += md;
    L.sp = md / dt;
    if (L.sp > 0.3) L.h = Math.atan2(L.vx, L.vz);
    /* الأرض تحت القدم */
    const hi = hexAt(L.x, L.z);
    const top = hi >= 0 ? platY(v, hi, now) : -99;
    if (L.g) {
      L.coy = now;
      if (top < L.y - 0.02) L.g = 0; /* طلعت برا المنصة أو نزلت من تحتي */
      else L.y = top;
    }
    /* القفز (مع coyote time و jump buffer) */
    if (st.jumpReq && now - st.jumpReq < 120 && canMove && (L.g || now - L.coy < 100)) {
      L.vy = JV;
      L.g = 0;
      L.y += 0.01;
      st.jumpReq = 0;
      L.jt = now;
      sfx(api, "swing");
    }
    if (!L.g) {
      L.vy -= GRAV * dt;
      L.y += L.vy * dt;
      if (L.vy <= 0 && top > -50 && L.y <= top && L.y > top - 0.6) {
        L.y = top;
        L.vy = 0;
        L.g = 1;
        L.land = now;
        sfx(api, "land");
      }
      if (L.y < -0.7) {
        L.f = 1; /* بالماء */
        L.ft = now;
        L.fwA = v.A;
        L.fDrop = v.ph === "play" && now >= v.D ? 1 : 0;
        sfx(api, "thud");
        st.sendNow = 1;
      }
    }
    if (L.forceFall && L.g && top < L.y - 0.02) L.g = 0;
  }
  function sendPos(el, now) {
    const st = el._st,
      L = st.loc,
      v = st.v;
    if (!L || !(v.ph === "play" || v.ph === "count")) return;
    const me = v.ps.find((p) => p.pid === st.api.me);
    if (!me || me.dead) return;
    const ch = Math.abs(L.x - (L.sx ?? 1e9)) > 0.02 || Math.abs(L.z - (L.sz ?? 1e9)) > 0.02 || L.g !== L.sg || L.f !== L.sf;
    /* لحظة انتهاء المهلة نرسل الموقع النهائي فورًا */
    const atEnd = v.E && now >= v.E && !st.ev["e" + v.rd + ":" + v.A];
    if (atEnd) st.ev["e" + v.rd + ":" + v.A] = 1;
    if (!(st.sendNow || atEnd || (ch && now - (L.st || 0) > (st.api.ms ? st.api.ms() : 180)) || now - (L.st || 0) > 1500)) return;
    const imp = st.sendNow || atEnd || L.f;
    st.sendNow = 0;
    L.st = now;
    L.sx = L.x;
    L.sz = L.z;
    L.sg = L.g;
    L.sf = L.f;
    const M = { x: +L.x.toFixed(3), z: +L.z.toFixed(3), h: +L.h.toFixed(2), g: L.g ? 1 : 0, j: L.g ? 0 : 1, f: L.f ? 1 : 0, t: Math.round(now), vx: L.f ? 0 : +L.vx.toFixed(2), vz: L.f ? 0 : +L.vz.toFixed(2) }; /* الطايح ثابت مكانه */
    /* المهم (سقوط، موقع نهاية المهلة) على الخط المضمون، والمشي على السريع */
    (imp || !st.api.fast ? st.api.send : st.api.fast)("mv", M);
  }

  /* ---------------- التحكم ---------------- */
  function bind(el) {
    if (el._cpB) return;
    el._cpB = 1;
    const st = el._st;
    const jump = () => {
      st.jumpReq = st.api ? st.api.now() : Date.now();
    };
    let jp = null;
    el.addEventListener("pointerdown", (e) => {
      const joy = e.target.closest('[data-cp="joy"]');
      if (joy) {
        e.preventDefault();
        jp = { id: e.pointerId, el: joy };
        try {
          joy.setPointerCapture(e.pointerId);
        } catch (x) {}
        mv(e);
        return;
      }
      if (e.target.closest('[data-cp="jump"]')) {
        e.preventDefault();
        jump();
      }
    });
    const mv = (e) => {
      const r = jp.el.getBoundingClientRect();
      const R0 = r.width / 2;
      let dx = (e.clientX - r.left - R0) / R0,
        dy = (e.clientY - r.top - R0) / R0;
      const m = Math.hypot(dx, dy);
      if (m > 1) {
        dx /= m;
        dy /= m;
      }
      st.inp = { x: dx, y: -dy };
      jp.el.querySelector("i").style.transform = `translate(${dx * R0 * 0.55}px,${dy * R0 * 0.55}px)`;
    };
    el.addEventListener("pointermove", (e) => {
      if (jp && e.pointerId === jp.id) mv(e);
    });
    const up = (e) => {
      if (jp && e.pointerId === jp.id) {
        jp.el.querySelector("i").style.transform = "";
        jp = null;
        st.inp = { x: 0, y: 0 };
      }
    };
    el.addEventListener("pointerup", up);
    el.addEventListener("pointercancel", up);
    const map = { KeyW: "w", ArrowUp: "w", KeyS: "s", ArrowDown: "s", KeyA: "a", ArrowLeft: "a", KeyD: "d", ArrowRight: "d" };
    const kd = (e) => {
      if (!el.isConnected) {
        document.removeEventListener("keydown", kd);
        document.removeEventListener("keyup", ku);
        return;
      }
      if (!st.key || !st.key.startsWith("live")) return;
      if (/input|textarea|select/i.test((e.target && e.target.tagName) || "")) return;
      const k = map[e.code];
      if (k) {
        (st.keys || (st.keys = {}))[k] = 1;
        e.preventDefault();
      } else if (e.code === "Space") {
        e.preventDefault();
        if (!e.repeat) jump();
      }
    };
    const ku = (e) => {
      const k = map[e.code];
      if (k && st.keys) st.keys[k] = 0;
    };
    document.addEventListener("keydown", kd);
    document.addEventListener("keyup", ku);
    window.addEventListener("blur", () => (st.keys = {}));
  }
})();
