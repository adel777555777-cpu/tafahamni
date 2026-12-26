/* =====================================================================
   تبادل القنبلة (bomb) — 2 إلى 4 لاعبين. واحد معه قنبلة مؤقتة يمررها بالقرب،
   واللي تنفجر بيده يطلع (أو ينقص قلب). آخر واحد باقي يفوز بالجولة.
   · مؤقت القنبلة ما يرجع من جديد عند التمرير، والهوست هو الحكم بالتمرير والانفجار.
   · كل لاعب يحاكي حركته على جهازه، والهوست يتأكد من السرعة والتصادم.
   · بيانات الماب (MAP) منفصلة عن الرسم (js/bomb3d.js) عشان التعديل يكون من مكان واحد.
   ===================================================================== */
(function () {
  "use strict";
  const N = window.NET;
  if (!N) return;
  const { esc, TC } = N;
  const TAU = Math.PI * 2;

  /* كل الأرقام هنا قابلة للضبط (وحدة = متر) */
  const C = {
    X: 20, Z: 13, H: 1.8, /* نصف عرض وعمق الساحة (٣ أضعاف المساحة الأولى 11.5×7.5)، وارتفاع الجسر */
    PR: 0.43, SUP: 0.16, STEP: 0.36,
    SPD: 4.4, AC: 26, DC: 30, AIR: 0.7, JV: 6.6, G: 19, BUF: 160, COY: 110,
    HSPD: 1.13, BOOST: 1.16, BOOSTT: 800, /* حامل القنبلة أسرع شوي، ودفعة قصيرة للمستلم */
    PASS: 2.0, LAG: 0.7, PDY: 1.1, PCD: 750, BACK: 1500, /* مدى التمرير، سماحة الاتصال، فرق الارتفاع، مهلة التمرير، منع الإرجاع الفوري */
    CD: 3600, NEXT: 3200, ENDW: 2600, RRES: 6000, OFF: 8000, OFFH: 3000, STUN: 1100,
  };

  /* ---------------- الماب ---------------- */
  const box = (k, x0, x1, z0, z1, h) => ({ k, x0, x1, z0, z1, h });
  const MAP = [];
  [-1, 1].forEach((s) => {
    const xs = (a, b) => (s < 0 ? [-b, -a] : [a, b]);
    /* الدرج: يطلع من قدّام لورا على طرف الساحة */
    MAP.push(Object.assign(box("stair", ...xs(8.8, 10.4), 0.8, 4.2, C.H), { lo: 4.2, hi: 0.8 }));
    MAP.push(box("deck", ...xs(6.5, 10.4), -1.8, 0.8, C.H));
    MAP.push(box("bridge", ...xs(3.7, 6.5), -1.35, 0.35, C.H));
    /* الجدران الخلفية (شكل ∩) */
    MAP.push(box("wall", ...xs(1.9, 4.4), -4.6, -4.15, 1.15));
    MAP.push(box("wall", ...xs(3.95, 4.4), -4.15, -2.9, 1.15));
    /* جدران L الأمامية */
    MAP.push(box("wall", ...xs(3.95, 4.4), 3.4, 5.35, 1.15));
    MAP.push(box("wall", ...xs(2.1, 4.4), 5.35, 5.8, 1.15));
    /* الحوش الأوسط الواطي (جانبه) */
    MAP.push(box("low", ...xs(1.4, 1.85), 2.2, 3.9, 0.7));
    /* صناديق */
    MAP.push(box("crate", ...xs(2.0, 2.85), -6.4, -5.55, 0.85));
    MAP.push(box("crate", ...xs(2.95, 3.8), -6.4, -5.55, 0.85));
    MAP.push(box("crate", ...xs(5.3, 6.15), 2.2, 3.05, 0.85));
    MAP.push(box("crate", ...xs(6.25, 7.1), 2.2, 3.05, 0.85));
    MAP.push(box("crate", ...xs(10.1, 11.0), 5.9, 6.8, 0.85));
    /* أحواض الزرع */
    MAP.push(box("plant", ...xs(5.6, 7.8), -5.9, -5.1, 0.65));
    MAP.push(box("plant", ...xs(6.3, 8.7), 5.4, 6.2, 0.65));
  });
  /* ---- التوسعة حول الساحة القديمة: برج بكل جنب، سطح ورا، حوش قدّام، وزوايا للّف والاختباء ---- */
  [-1, 1].forEach((s) => {
    const xs = (a, b) => (s < 0 ? [-b, -a] : [a, b]);
    /* برج الجنب بدرجين (قدّام وورا)، وبينه وبين السطح القديم فتحة تنقفز */
    MAP.push(Object.assign(box("deck", ...xs(14.2, 17.8), -2.2, 1.6, C.H), { na: 1 }));
    MAP.push(box("bridge", ...xs(12.6, 14.2), -1.35, 0.35, C.H));
    MAP.push(Object.assign(box("stair", ...xs(15.2, 16.8), 1.6, 5.0, C.H), { lo: 5.0, hi: 1.6 }));
    MAP.push(Object.assign(box("stair", ...xs(15.2, 16.8), -5.6, -2.2, C.H), { lo: -5.6, hi: -2.2 }));
    /* درج السطح الخلفي */
    MAP.push(Object.assign(box("stair", ...xs(1.7, 3.3), -10.4, -7.4, C.H), { lo: -7.4, hi: -10.4 }));
    /* الزاوية الخلفية */
    MAP.push(box("wall", ...xs(13.2, 16.5), -8.9, -8.45, 1.15));
    MAP.push(box("wall", ...xs(13.2, 13.65), -8.45, -7.0, 1.15));
    MAP.push(box("plant", ...xs(15.0, 17.4), -11.7, -10.9, 0.65));
    MAP.push(box("crate", ...xs(18.0, 18.85), -7.0, -6.15, 0.85));
    MAP.push(box("crate", ...xs(6.6, 7.45), -10.6, -9.75, 0.85));
    MAP.push(box("crate", ...xs(7.55, 8.4), -10.6, -9.75, 0.85));
    MAP.push({ k: "pillar", x: s * 10.9, z: -8.6, r: 0.65, h: 2.4 });
    /* الزاوية الأمامية */
    MAP.push(box("wall", ...xs(12.8, 16.1), 8.3, 8.75, 1.15));
    MAP.push(box("wall", ...xs(12.8, 13.25), 8.75, 10.3, 1.15));
    MAP.push(box("plant", ...xs(17.0, 19.0), 7.0, 7.8, 0.65));
    MAP.push(box("crate", ...xs(16.8, 17.65), 10.7, 11.55, 0.85));
    MAP.push(box("crate", ...xs(17.75, 18.6), 10.7, 11.55, 0.85));
    MAP.push(box("low", ...xs(7.2, 9.8), 8.4, 8.85, 0.7));
    MAP.push(box("crate", ...xs(8.0, 8.85), 10.6, 11.45, 0.85));
    MAP.push({ k: "pillar", x: s * 5.2, z: 9.4, r: 0.6, h: 1.5 });
    /* الحوش الأمامي */
    MAP.push(box("low", ...xs(2.4, 2.85), 9.0, 10.8, 0.7));
  });
  MAP.push(box("deck", -4.2, 4.2, -12.3, -10.4, C.H));
  MAP.push(box("low", -1.2, 1.2, 11.3, 11.75, 0.7));
  MAP.push(box("low", -1.4, 1.4, 2.2, 2.65, 0.7));
  MAP.push(box("low", -1.4, 1.4, 3.45, 3.9, 0.7));
  MAP.push(box("core", -2.1, 2.1, -2.0, 1.0, C.H));
  /* الأعمدة الثلاثة على المحور الأوسط */
  MAP.push({ k: "pillar", x: 0, z: -5.6, r: 0.75, h: 3.0 });
  MAP.push({ k: "pillar", x: 0, z: -0.6, r: 0.6, h: C.H + 1.7, base: C.H });
  MAP.push({ k: "pillar", x: 0, z: 5.6, r: 0.65, h: 1.5 });
  const SPAWN = [[-12.2, -5.6], [12.2, -5.6], [-12, 6.6], [12, 6.6], [0, -8.2], [0, 8]];

  const cl = (v, a, b) => Math.max(a, Math.min(b, v));
  /* ارتفاع سطح العنصر عند أقرب نقطة منه (الدرج مائل) */
  const topAt = (o, x, z) => (o.k === "stair" ? C.H * cl((cl(z, o.z0, o.z1) - o.lo) / (o.hi - o.lo), 0, 1) : o.h);
  const distTo = (o, x, z) => (o.r ? Math.max(0, Math.hypot(x - o.x, z - o.z) - o.r) : Math.hypot(x - cl(x, o.x0, o.x1), z - cl(z, o.z0, o.z1)));
  /* الأرض اللي تحت القدم لواحد ارتفاعه y */
  function ground(x, z, y) {
    let g = 0;
    for (const o of MAP) {
      if (distTo(o, x, z) > C.SUP) continue;
      const t = topAt(o, x, z);
      if (t <= y + C.STEP && t > g) g = t;
    }
    return g;
  }
  /* ما تدخل بشي أعلى من خطوتك: نطلّعك لأقرب حافة */
  function collide(x, z, y) {
    const R = C.PR;
    for (let pass = 0; pass < 2; pass++)
      for (const o of MAP) {
        if (distTo(o, x, z) >= R || topAt(o, x, z) <= y + C.STEP) continue;
        if (o.r) {
          const dx = x - o.x,
            dz = z - o.z,
            d = Math.hypot(dx, dz) || 0.001;
          x = o.x + (dx / d) * (o.r + R);
          z = o.z + (dz / d) * (o.r + R);
          continue;
        }
        const nx = cl(x, o.x0, o.x1),
          nz = cl(z, o.z0, o.z1),
          d = Math.hypot(x - nx, z - nz);
        if (d > 0.001) (x = nx + ((x - nx) / d) * R), (z = nz + ((z - nz) / d) * R);
        else {
          const e = [x - o.x0, o.x1 - x, z - o.z0, o.z1 - z],
            m = Math.min(...e),
            i = e.indexOf(m);
          if (i === 0) x = o.x0 - R;
          else if (i === 1) x = o.x1 + R;
          else if (i === 2) z = o.z0 - R;
          else z = o.z1 + R;
        }
      }
    return [cl(x, -C.X + R, C.X - R), cl(z, -C.Z + R, C.Z - R)];
  }
  /* خطوة فيزياء وحدة للاعب P {x,z,y,vy}. ترجع "land" أول ما ينزل */
  function fall(P, dt) {
    const g = ground(P.x, P.z, P.y);
    if (P.vy > 0 || P.y > g + 0.001) {
      /* ماشي على منحدر أو نازل درجة صغيرة: يلصق بالأرض */
      if (P.vy <= 0 && !P.air && P.y - g <= C.STEP) return (P.y = g), (P.vy = 0), "";
      P.vy -= C.G * dt;
      P.y += P.vy * dt;
      P.air = 1;
      const g2 = ground(P.x, P.z, Math.max(P.y, P.y - P.vy * dt));
      if (P.vy <= 0 && P.y <= g2) {
        P.y = g2;
        P.vy = 0;
        P.air = 0;
        return "land";
      }
      return "";
    }
    const was = P.air;
    P.y = g;
    P.vy = 0;
    P.air = 0;
    return was ? "land" : "";
  }
  /* هل بينهم خط نظر؟ (ما يمر التمرير من ورا جدار أو عمود) */
  function sight(a, b) {
    const n = Math.ceil(Math.hypot(b[0] - a[0], b[1] - a[1]) / 0.12) + 1,
      y = Math.max(a[2], b[2]) + 0.9;
    for (let i = 1; i < n; i++) {
      const k = i / n,
        x = a[0] + (b[0] - a[0]) * k,
        z = a[1] + (b[1] - a[1]) * k;
      for (const o of MAP) if (distTo(o, x, z) <= 0.01 && topAt(o, x, z) > y) return false;
    }
    return true;
  }
  const canPass = (a, b, slack) => Math.hypot(b[0] - a[0], b[1] - a[1]) <= C.PASS + (slack || 0) && Math.abs(a[2] - b[2]) <= C.PDY + (slack ? 0.4 : 0) && sight(a, b);
  const WIN_PTS = 100;
  const SIM = { C, MAP, SPAWN, topAt, ground, collide, fall, sight, canPass };

  /* ---------------- الهوست ---------------- */
  const roster = (ctx) => N.SD().flatMap((t) => ctx.team(t).map((p) => ({ pid: p.pid, t, nm: p.name, av: p.av || "" })));
  const rint = (n) => crypto.getRandomValues(new Uint32Array(1))[0] % n;
  const team = () => N.MODE.md !== "ind";
  const num = (v) => (v = +v) === v && Math.abs(v) < 1e14;
  const last = (S) => S.s[S.s.length - 1];
  const at3 = (S) => [last(S)[1], last(S)[2], last(S)[5] || 0];
  const alive = (G) => G.pl.filter((p) => !G.S[p.pid].out);
  const sides = (G) => new Set(alive(G).map((p) => p.t)).size;
  function newGame(G) {
    Object.assign(G, { applied: [], ph: "ready", gid: N.rid(6), pl: [], S: {}, rd: 0, pts: {}, wn: {}, bx: {}, ps_: {}, ev: [], evi: 0, held: {}, bomb: null, res: null, final: null });
  }
  const event = (G, ctx, o) => {
    G.ev.push(Object.assign({ i: ++G.evi, t: Math.round(ctx.now()) }, o));
    if (G.ev.length > 6) G.ev.shift();
  };
  function startRound(G, ctx) {
    const now = ctx.now();
    G.t0 = now + C.CD;
    G.ph = "run";
    G.bomb = null;
    G.next = G.t0 + 400;
    G.end = 0;
    G.res = null;
    G.ev = [];
    G.S = {};
    const spots = SPAWN.map((s) => [s, rint(1e6)]).sort((a, b) => a[1] - b[1]);
    G.pl.forEach((p, i) => {
      const [x, z] = spots[i % 6][0];
      G.S[p.pid] = { s: [[G.t0, x, z, 0, 0, 0]], j: 0, l: G.lives, out: 0, sp: 0, off: 0 };
    });
    ctx.later && ctx.later(C.CD + 420);
  }
  function arm(G, ctx) {
    const now = ctx.now(),
      A = alive(G);
    /* اللي حملها أقل مرات له الأولوية، والتعادل بالقرعة: ما تتكرر على نفس الشخص */
    const low = Math.min(...A.map((p) => G.held[p.pid] || 0)),
      cand = A.filter((p) => (G.held[p.pid] || 0) === low),
      p = cand[rint(cand.length)];
    G.held[p.pid] = (G.held[p.pid] || 0) + 1;
    G.bomb = { n: ++G.evi, h: p.pid, st: now, at: now + G.fuse * 1000, cd: now + 900, bk: "", bu: 0 };
    event(G, ctx, { k: "arm", a: p.pid });
    ctx.later && ctx.later(G.fuse * 1000 + 5);
  }
  function explode(G, ctx) {
    const now = ctx.now(),
      B = G.bomb,
      S = G.S[B.h],
      p = G.pl.find((q) => q.pid === B.h);
    G.bomb = null;
    S.l--;
    G.bx[p.t] = (G.bx[p.t] || 0) + 1;
    const l = last(S);
    if (S.l <= 0) S.out = now;
    else S.stun = now + C.STUN;
    event(G, ctx, { k: "boom", a: p.pid, x: l[1], z: l[2], y: l[5] || 0, out: S.out ? 1 : 0 });
    ctx.log(`💥 انفجرت القنبلة بيد ${p.nm}${S.out ? " وطلع" : ""}`, "act");
    after(G, ctx);
  }
  function after(G, ctx) {
    const now = ctx.now();
    if (sides(G) <= 1) G.end = now + C.ENDW;
    else if (!G.bomb) G.next = now + C.NEXT;
    ctx.later && ctx.later((G.end ? C.ENDW : C.NEXT) + 5);
  }
  function endRound(G, ctx) {
    const now = ctx.now(),
      INF = 1e15;
    const seats = [...new Set(G.pl.map((p) => p.t))];
    const T = seats.map((t) => [t, Math.max(...G.pl.filter((p) => p.t === t).map((p) => G.S[p.pid].out || INF + G.S[p.pid].l))]).sort((a, b) => b[1] - a[1]);
    const rk = [];
    T.forEach(([t, v], i) => (rk[i] = { t, v, r: i && rk[i - 1].v - v < 1 && (v < INF || rk[i - 1].v === v) ? rk[i - 1].r : i + 1 }));
    const n = seats.length;
    /* آخر ناجي له المركز الأول لحاله حتى لو قلوبه أقل من غيره الباقيين (ما يصير إلا واحد) */
    rk.forEach((o) => {
      const same = rk.filter((q) => q.r === o.r).length;
      o.p = same === n ? 0 : n - o.r - (same - 1) / 2;
      G.pts[o.t] = (G.pts[o.t] || 0) + o.p;
    });
    const win = rk.filter((o) => o.r === 1).map((o) => o.t);
    if (win.length === 1) G.wn[win[0]] = (G.wn[win[0]] || 0) + 1;
    G.rd++;
    const L = seats.map((t) => G.pts[t] || 0).sort((a, b) => b - a),
      rest = G.rn - G.rd;
    const more = rest > 0 && L[0] - (L[1] || 0) <= rest * (n - 1);
    G.res = { win, rk: rk.map((o) => ({ t: o.t, r: o.r, p: o.p })), more: more ? 1 : 0, at: now };
    G.bomb = null;
    G.ph = "rres";
    G.resAt = now + C.RRES;
    ctx.later && ctx.later(C.RRES + 5);
    ctx.log(`🧨 تبادل القنبلة · الجولة ${G.rd}: ${win.length === 1 ? "فاز " + N.teamName(win[0]) : "تعادل"}`, "sys");
  }
  function pass(G, who, d, ctx) {
    const now = ctx.now(),
      B = G.bomb;
    if (G.ph !== "run" || !B || !d || d.r !== G.rd || d.b !== B.n || B.h !== who.pid || now < B.cd || now >= B.at) return 0;
    const me = G.pl.find((p) => p.pid === who.pid),
      T = G.pl.find((p) => p.pid === d.to);
    if (!T || T.pid === me.pid || T.t === me.t) return 0;
    const Q = G.S[T.pid];
    if (Q.out || (Q.stun && now < Q.stun) || (T.pid === B.bk && now < B.bu) || !ctx.online(T.pid)) return 0;
    if (!canPass(at3(G.S[who.pid]), at3(Q), C.LAG)) return 0;
    B.bk = who.pid;
    B.bu = now + C.BACK;
    B.h = T.pid;
    B.n = ++G.evi;
    B.cd = now + C.PCD;
    Q.sp = Math.round(now + C.BOOSTT);
    G.ps_[me.t] = (G.ps_[me.t] || 0) + 1;
    event(G, ctx, { k: "pass", a: who.pid, b: T.pid });
    return true;
  }
  /* اللي ينقطع: ينشال بعدل، ولو القنبلة معه تنتقل لغيره بدون ما يبدأ وقتها من جديد (وفيه حد أدنى) */
  function offline(G, ctx) {
    const now = ctx.now();
    let ch = false;
    alive(G).forEach((p) => {
      const S = G.S[p.pid];
      if (ctx.online(p.pid)) return (S.off = 0);
      S.off = S.off || now;
      const holds = G.bomb && G.bomb.h === p.pid;
      if (now - S.off < (holds ? C.OFFH : C.OFF)) return;
      S.out = now;
      S.l = 0;
      event(G, ctx, { k: "left", a: p.pid });
      ch = true;
      const A = alive(G);
      if (holds) {
        if (sides(G) > 1) {
          const q = A[rint(A.length)];
          Object.assign(G.bomb, { h: q.pid, n: ++G.evi, cd: now + 1200, bk: "", at: Math.max(G.bomb.at, now + 8000) });
          event(G, ctx, { k: "arm", a: q.pid });
        } else G.bomb = null;
      }
      if (sides(G) <= 1) (G.bomb = null), after(G, ctx);
    });
    return ch;
  }

  N.reg({
    id: "bomb",
    title: "تبادل القنبلة",
    skin: "gx-fire",
    preload: () => load3d().catch(() => {}),
    fast: {
      a: { mv: 1 },
      get: (G, pid) => {
        const S = G.S && G.S[pid];
        return G.ph === "run" && S && !S.out ? { p: pid, r: G.rd, s: last(S), j: S.j } : 0;
      },
      ap(v, q) {
        const p = v.ph === "run" && v.rd === q.r && v.ps.find((x) => x.pid === q.p);
        if (p && p.s && !p.d && q.s[0] > p.s[0]) (p.s = q.s), q.j && (p.j = q.j);
      },
    },
    how: "",
    defaults: () => ({ fz: 25, lv: 1, rn: 3, pm: "b" }),
    setupHTML(o) {
      const S = (k, L, t, d) => `<div class="nx-opts"><b>${t}</b><div class="seg2">${L.map(([v, x]) => `<button type="button" data-nx="opt" data-k="${k}" data-v="${v}" aria-pressed="${String((o && o[k]) || d) === String(v)}">${x}</button>`).join("")}</div></div>`;
      return S("fz", [[20, "20 ث"], [25, "25 ث"], [30, "30 ث"]], "وقت القنبلة", 25) + S("lv", [[1, "تطلع على طول"], [2, "قلبين"]], "لما تنفجر بيدك", 1) + S("pm", [["b", "بزر التمرير"], ["a", "تلقائي باللمس"]], "طريقة التمرير", "b") + S("rn", [[1, "جولة"], [3, "3 جولات"], [5, "5 جولات"]], "عدد الجولات", 3);
    },
    check(ctx) {
      const R = roster(ctx);
      return R.length < 2 ? "تحتاج لاعبين اثنين على الأقل" : R.length > 6 ? "تنلعب حتى 6 لاعبين" : "";
    },
    live: (G) => G.pl.reduce((o, p) => ((o[p.t] = [G.pts[p.t] || 0, String(G.pts[p.t] || 0)]), o), {}),
    standing(G) {
      const o = {};
      G.pl.forEach((p) => (o[p.t] = Math.round((G.pts[p.t] || 0) * 1000 + (G.wn[p.t] || 0) * 50 - Math.min(40, G.bx[p.t] || 0))));
      return o;
    },
    init(ctx, o) {
      o = o || {};
      const G = { fuse: [20, 25, 30].includes(+o.fz) ? +o.fz : 25, lives: +o.lv === 2 ? 2 : 1, rn: [1, 3, 5].includes(+o.rn) ? +o.rn : 3, pm: o.pm === "a" ? "a" : "b" };
      newGame(G);
      return G;
    },
    view(G, who, ctx) {
      const list = G.ph === "ready" ? roster(ctx) : G.pl;
      const v = { ph: G.ph, gid: G.gid, rd: G.rd, RN: G.rn, fuse: G.fuse, lives: G.lives, pm: G.pm, t0: G.t0 || 0, team: team() ? 1 : 0, ev: G.ph === "run" ? G.ev : [], bomb: G.ph === "run" && G.bomb ? G.bomb : null };
      v.ps = list.map((p) => {
        const S = G.S[p.pid],
          o = { pid: p.pid, t: p.t, nm: p.nm, av: p.av, pts: G.pts[p.t] || 0 };
        if (S) Object.assign(o, { s: last(S), j: S.j, l: S.l, d: S.out, sp: S.sp, stun: S.stun || 0 });
        return o;
      });
      if (G.ph === "rres" || G.ph === "final") v.res = G.res;
      if (G.ph === "final") v.final = G.final;
      if (who.role === "host") {
        v.status = list.map((p) => {
          const S = G.S[p.pid];
          return { pid: p.pid, sd: p.t, r: "", x: G.ph === "ready" ? "جاهز" : S && S.out ? "💥 طلع" : G.bomb && G.bomb.h === p.pid ? "🧨 معه القنبلة" : "باقي", ok: true, now: false };
        });
        v.ctl = G.ph === "ready" ? [{ c: "start", t: "▶ ابدأ تبادل القنبلة" }] : G.ph === "rres" ? [{ c: "next", t: "⏩ الجولة الجاية الحين", ghost: true }] : G.ph === "final" ? [{ c: "redo", t: "🔁 إعادة اللعبة", ghost: true }] : [];
      }
      return v;
    },
    act(G, who, a, d, ctx) {
      if (a === "pass") return pass(G, who, d, ctx);
      if (a !== "mv") return "";
      const S = G.S[who.pid];
      if (G.ph !== "run" || !S || S.out || !d || d.r !== G.rd) return 0;
      const now = ctx.now();
      if (num(d.j) && d.j > S.j && d.j >= G.t0 && d.j <= now + 150) S.j = Math.round(d.j);
      (Array.isArray(d.s) ? d.s.slice(-4) : []).forEach((q) => {
        if (!Array.isArray(q) || !q.every(num)) return;
        const l = last(S);
        let [t, x, z, vx, vz, y] = q.map(Number);
        if (t <= l[0] || t > now + 150 || t < G.t0) return;
        /* السرعة: ما يتعدى أقصى مسافة ممكنة من آخر مكان مقبول */
        const mx = (C.SPD * C.HSPD * C.BOOST * 1.1 * (t - l[0])) / 1000 + 0.15,
          dd = Math.hypot(x - l[1], z - l[2]);
        if (dd > mx) (x = l[1] + ((x - l[1]) * mx) / dd), (z = l[2] + ((z - l[2]) * mx) / dd);
        y = cl(y || 0, 0, 3.6);
        [x, z] = collide(x, z, y);
        const cv = (w) => +cl(w || 0, -12, 12).toFixed(2);
        S.s.push([Math.round(t), +x.toFixed(3), +z.toFixed(3), cv(vx), cv(vz), +y.toFixed(2)]);
      });
      while (S.s.length > 16) S.s.shift();
      if (G.bomb && now >= G.bomb.at) return explode(G, ctx), true;
      return 2;
    },
    ctl(G, c, d, ctx) {
      if (c === "start" && G.ph === "ready") {
        const R = roster(ctx);
        if (R.length < 2) return "تحتاج لاعبين اثنين على الأقل";
        G.pl = R.slice(0, 6);
        startRound(G, ctx);
        ctx.log("🧨 تبادل القنبلة: بدأت", "sys");
        return true;
      }
      if (c === "next" && G.ph === "rres") {
        G.resAt = ctx.now();
        return true;
      }
      if (c === "redo" && G.ph === "final") {
        (G.applied || []).forEach(([t, p]) => ctx.add(t, -p, "إعادة تبادل القنبلة: سحب المكافأة"));
        newGame(G);
        return true;
      }
      return "";
    },
    tick(G, ctx) {
      const now = ctx.now(),
        gap = now - (G.lt || now);
      G.lt = now;
      if (G.ph === "run") {
        /* بعد الإيقاف المؤقت أو نوم الهوست: نزحزح المؤقتات بقدر الفراغ */
        if (gap > 2500) {
          G.t0 += gap;
          G.next += gap;
          if (G.end) G.end += gap;
          if (G.bomb) ["st", "at", "cd", "bu"].forEach((k) => (G.bomb[k] += gap));
          G.pl.forEach((p) => G.S[p.pid].s.forEach((q) => (q[0] += gap)));
          return true;
        }
        const ch = offline(G, ctx);
        if (G.end) {
          if (now < G.end) return ch;
          endRound(G, ctx);
          return true;
        }
        if (G.bomb) {
          if (now < G.bomb.at) return ch;
          explode(G, ctx);
          return true;
        }
        if (now >= G.next) {
          if (sides(G) <= 1) endRound(G, ctx);
          else arm(G, ctx);
          return true;
        }
        return ch;
      }
      if (G.ph === "rres" && now >= G.resAt) {
        if (G.res.more) startRound(G, ctx);
        else {
          G.ph = "final";
          const seats = [...new Set(G.pl.map((p) => p.t))];
          const D = this.standing(G);
          G.final = seats.map((t) => ({ t, p: G.pts[t] || 0, w: G.wn[t] || 0, ps: G.ps_[t] || 0, bx: G.bx[t] || 0 })).sort((a, b) => D[b.t] - D[a.t]);
          const top = Math.max(...seats.map((t) => D[t]));
          seats.filter((t) => D[t] === top).forEach((t) => {
            if (ctx.add(t, WIN_PTS, "تبادل القنبلة: آخر ناجي", `bomb:${G.gid}:${t}`)) G.applied.push([t, WIN_PTS]);
          });
          ctx.log("🧨 تبادل القنبلة: انتهت اللعبة", "sys");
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
      const rk = v.gid + v.rd + (v.ph === "ready" ? "w" : "r") + v.t0;
      if (v.ph === "run" && st.rk !== rk) {
        st.rk = rk;
        const me = v.ps.find((p) => p.pid === api.me);
        st.loc = me && me.s && !me.d ? { x: me.s[1], z: me.s[2], y: me.s[5] || 0, vy: 0, vx: 0, vz: 0, h: Math.atan2(-me.s[1], -me.s[2]), j: 0, q: [], sent: 0, want: 0, un: 0, pc: 0 } : null;
        st.evk = 0;
        st.cdn = null;
        st.rem = {};
      }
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
  const buzz = (p) => {
    try {
      navigator.vibrate && navigator.vibrate(p);
    } catch (e) {}
  };
  const calm = () => {
    try {
      return localStorage.getItem("tfh_bomb_calm") === "1";
    } catch (e) {
      return false;
    }
  };
  const avI = (k) => (/^[a-z]+$/.test(k || "") ? `img/ui/av_${k}.webp` : "img/ui/av_blue.webp");
  const colOf = (v, p) => (v.team ? (v.ps.filter((q) => q.t === p.t).indexOf(p) ? ["#7fc4ff", "#ff9a8a"][p.t] || "#fff" : TC[p.t]) : TC[p.t]) || "#ffd25a";
  const nmOf = (v, pid) => esc((v.ps.find((p) => p.pid === pid) || {}).nm || "");
  function shell() {
    return `<div class="frx ti bm${matchMedia("(pointer:coarse)").matches ? " is-touch" : ""}">
<div class="fr-stage" data-fr="stage"><canvas class="fr-cv" aria-label="ساحة تبادل القنبلة"></canvas>
<div class="fr-top"><div class="fr-chip" data-fr="rd"></div><div class="bm-tm" data-fr="tm" hidden><span>🧨</span><b dir="ltr"></b><small></small></div><button type="button" class="fr-chip bm-calm" data-fr="calm" aria-pressed="${calm()}" title="تقليل المؤثرات">✨</button></div>
<div class="fr-ros" data-fr="ros"></div>
<canvas class="bm-map" data-fr="map" aria-label="خريطة الساحة"></canvas><div class="bm-arrow" data-fr="arrow" hidden>➤</div>
<div class="fr-cd" data-fr="cd" aria-live="polite"></div><div class="fr-msg" data-fr="msg" aria-live="polite"></div><div class="fr-pop" data-fr="pop"></div><div class="fr-burn" data-fr="burn"></div>
<div class="fr-jz" data-fr="jz"></div><div class="fr-joy" data-fr="joy"><i></i></div><button type="button" class="fr-jump" data-fr="jump"><b>اقفز</b></button><button type="button" class="fr-hit" data-fr="pass" aria-label="مرّر القنبلة"><span>🧨</span><b>مرّر</b><kbd>E</kbd></button>
<div class="fr-load" data-fr="load"><i></i><b>جاري تجهيز الساحة…</b></div></div>
<p class="fr-help">الحركة: <kbd>W</kbd><kbd>A</kbd><kbd>S</kbd><kbd>D</kbd> أو الأسهم · القفز: <kbd>مسافة</kbd> · تمرير القنبلة: <kbd>E</kbd> أو كليك</p></div>`;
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
    set("rd", `الجولة ${Math.min(v.RN, v.rd + (v.ph === "rres" ? 0 : 1))} / ${v.RN}`);
    const hold = v.bomb && v.bomb.h;
    set(
      "ros",
      v.ps.map((p) => `<div class="fr-pc${p.d ? " out" : ""}${p.pid === api.me ? " me" : ""}${p.pid === hold ? " bm-hold" : ""}" style="--tc:${colOf(v, p)}"><img src="${avI(p.av)}" alt=""><span><b>${esc(p.nm)}</b><small>${p.d ? "💥 طلع" : v.lives > 1 ? "❤️".repeat(p.l == null ? v.lives : p.l) : "باقي"}${v.team ? "" : ` · ${p.pts} نقطة`}</small></span>${p.pid === hold ? "<em>🧨</em>" : ""}</div>`).join(""),
    );
    let m = "";
    if (v.ph === "ready") m = "استعدوا…";
    else if (v.ph === "rres" && v.res) {
      const nm = (t) => esc(N.teamName(t));
      m = `<strong>${v.res.win.length === 1 ? `👑 ${nm(v.res.win[0])} آخر ناجي!` : "🤝 تعادل!"}</strong><ol>${v.res.rk.map((r) => `<li style="--tc:${TC[r.t]}"><i>${r.r}</i><b>${nm(r.t)}</b><span></span><em dir="ltr">+${r.p}</em></li>`).join("")}</ol><small>${v.res.more ? "الجولة الجاية بعد شوي…" : "النتيجة النهائية بعد شوي…"}</small>`;
      if (st.rs !== v.gid + v.rd) {
        st.rs = v.gid + v.rd;
        const me = v.ps.find((p) => p.pid === api.me);
        sfx(api, me && v.res.win.includes(me.t) ? "win" : "reveal");
      }
    }
    const M = set("msg", m);
    M.hidden = !m;
    const me = v.ps.find((p) => p.pid === api.me);
    el.querySelector(".frx").classList.toggle("playing", !!(me && !me.d && (v.ph === "run" || v.ph === "ready")));
  }
  function finalHTML(v) {
    const F = v.final || [],
      nm = (t) => esc(N.teamName(t));
    const av = (t) => avI((v.ps.find((p) => p.t === t) || {}).av);
    const w = F[0];
    return `<div class="frx fr-final"><h2>تبادل <b>القنبلة</b></h2><h3>👑 ${w ? nm(w.t) : ""} الفائز</h3><table><thead><tr><th>#</th><th>اللاعب</th><th>النقاط</th><th>جولات فاز فيها</th><th>مرات مرّر</th><th>انفجرت بيده</th></tr></thead><tbody>${F.map((r, i) => `<tr class="${i ? "" : "win"}" style="--tc:${TC[r.t]}"><td>${i + 1}</td><td><img src="${av(r.t)}" alt=""> ${nm(r.t)}</td><td>${r.p}</td><td>${r.w}</td><td>${r.ps}</td><td>${r.bx}</td></tr>`).join("")}</tbody></table></div>`;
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
    if (!window.BOMB3D) await loadScript("js/bomb3d.js" + b);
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
      st.g3 = window.BOMB3D.create(window.THREE, el.querySelector(".fr-cv"), SIM);
      ld.hidden = true;
    } catch (e) {
      console.warn("bomb3d", e);
      ld.innerHTML = "<b>⚠️ جهازك ما يدعم الرسم ثلاثي الأبعاد (WebGL)</b>";
    }
    let prev = performance.now();
    const step = (t) => {
      if (st.tok !== tok) return;
      if (!el.isConnected) return drop(st);
      requestAnimationFrame(step);
      const dt = Math.min(0.1, (t - prev) / 1000);
      prev = t;
      frame(el, dt);
    };
    requestAnimationFrame(step);
  }
  function events(el) {
    const st = el._st,
      v = st.v,
      api = st.api,
      now = api.now(),
      me = api.me;
    (v.ev || []).forEach((e) => {
      if (e.i <= st.evk) return;
      st.evk = e.i;
      if (now - e.t > 2000) return;
      if (e.k === "arm") {
        sfx(api, "suspense");
        if (e.a === me) pop(el, "🧨 القنبلة معك! قرّب من أحد ومرّرها", "bad"), buzz([80, 60, 80]);
        else pop(el, `🧨 القنبلة مع ${nmOf(v, e.a)}… ابعد عنه`, "near");
      } else if (e.k === "pass") {
        st.pt = performance.now();
        st.g3 && st.g3.pass(e.a, e.b);
        sfx(api, e.a === me || e.b === me ? "pop" : "tick");
        if (e.b === me) pop(el, `🧨 ${nmOf(v, e.a)} عطاك القنبلة!`, "bad"), buzz([60, 40, 60]);
        else if (e.a === me) pop(el, `😮‍💨 مرّرتها لـ ${nmOf(v, e.b)}`, "near");
      } else if (e.k === "boom") {
        st.g3 && st.g3.boom(e.x, e.y, e.z, calm());
        sfx(api, "boom");
        pop(el, e.a === me ? (e.out ? "💥 انفجرت بيدك! تفرّج على الباقين" : "💥 انفجرت بيدك! خسرت قلب") : `💥 انفجرت بيد ${nmOf(v, e.a)}!`, e.a === me ? "bad" : "near");
        if (e.a === me) {
          buzz(250);
          if (st.loc) st.loc.vx = st.loc.vz = 0;
        }
        if (!calm()) {
          const b = el.querySelector('[data-fr="burn"]');
          b.className = "fr-burn";
          void b.offsetWidth;
          b.className = "fr-burn on";
        }
      } else if (e.k === "left") pop(el, `🔌 ${nmOf(v, e.a)} انقطع وطلع من الجولة`, "near");
    });
  }
  /* أقرب هدف يقدر يستلم الحين */
  function target(st) {
    const v = st.v,
      B = v.bomb,
      me = st.api.me,
      L = st.loc,
      now = st.api.now();
    if (!B || B.h !== me || !L || now < B.cd) return "";
    const my = v.ps.find((p) => p.pid === me);
    let best = "",
      bd = 99;
    (st.P || []).forEach((o) => {
      const p = v.ps.find((q) => q.pid === o.id);
      if (!p || o.me || o.dead || p.t === my.t || (o.id === B.bk && now < B.bu)) return;
      const d = Math.hypot(o.x - L.x, o.z - L.z);
      if (d < bd && canPass([L.x, L.z, L.y], [o.x, o.z, o.y], 0)) (bd = d), (best = o.id);
    });
    return best;
  }
  function doPass(el) {
    const st = el._st,
      v = st.v,
      L = st.loc;
    if (v.ph !== "run" || !L) return;
    const to = target(st),
      now = st.api.now();
    if (!to || now - L.pc < 250) return;
    L.pc = now;
    L.sent = 0; /* مكاني يوصل للهوست قبل طلب التمرير */
    send(el, true);
    st.api.send("pass", { r: v.rd, b: v.bomb.n, to });
  }
  function doJump(el) {
    const st = el._st;
    if (st.loc) st.loc.want = performance.now();
  }
  function send(el, force) {
    const st = el._st,
      L = st.loc,
      v = st.v,
      api = st.api,
      pn = performance.now(),
      mvg = Math.hypot(L.rvx || 0, L.rvz || 0) > 0.05 || L.air;
    if (!force && pn - L.sent <= (mvg || L.mvg ? (api.ms ? api.ms() : 100) : 180)) return;
    L.sent = pn;
    L.mvg = mvg;
    L.q.push([Math.round(api.now()), +L.x.toFixed(3), +L.z.toFixed(3), +(L.rvx || 0).toFixed(2), +(L.rvz || 0).toFixed(2), +L.y.toFixed(2)]);
    L.q = L.q.slice(-3);
    const M = { r: v.rd, s: L.q, j: L.j || 0 };
    if (api.fast && !force) api.fast("mv", M);
    else api.send("mv", M);
  }
  function frame(el, dt) {
    const st = el._st,
      v = st.v,
      api = st.api,
      L = st.loc,
      now = api.now(),
      ts = (now - v.t0) / 1000,
      run = v.ph === "run",
      B = run ? v.bomb : null;
    const me = v.ps.find((p) => p.pid === api.me);
    const cd = el.querySelector('[data-fr="cd"]');
    let ct = "";
    if (run && ts < 0.8) ct = ts < 0 ? (ts > -3 ? String(Math.ceil(-ts)) : "") : "ابدأ!";
    if (st.cdn !== ct) {
      st.cdn = ct;
      cd.textContent = ct;
      cd.className = "fr-cd" + (ct ? " on" : "") + (ts >= 0 ? " go" : "");
      if (/^\d$/.test(ct)) sfx(api, "count");
      else if (ct) sfx(api, "go");
    }
    /* المؤقت والنبض المتسارع */
    const tm = el.querySelector('[data-fr="tm"]'),
      left = B ? Math.max(0, (B.at - now) / 1000) : 0;
    tm.hidden = !B;
    if (B) {
      const s = String(Math.ceil(left)),
        who = B.h === api.me ? "معك!" : "مع " + ((v.ps.find((p) => p.pid === B.h) || {}).nm || "");
      if (tm.children[1].textContent !== s) tm.children[1].textContent = s;
      if (tm.children[2].textContent !== who) tm.children[2].textContent = who;
      tm.classList.toggle("hot", left <= 5);
      tm.classList.toggle("mine", B.h === api.me);
      const every = left > 5 ? 1000 : Math.max(170, left * 110);
      if (left > 0 && performance.now() - (st.bt || 0) >= every) (st.bt = performance.now()), sfx(api, left > 5 ? "tick" : "beat");
    }
    /* حركتي */
    if (L && run && me && !me.d) {
      const K = st.keys;
      let mx = st.joy[0] + (K.d ? 1 : 0) - (K.a ? 1 : 0),
        mz = st.joy[1] + (K.s ? 1 : 0) - (K.w ? 1 : 0);
      const m = Math.hypot(mx, mz);
      if (m > 1) (mx /= m), (mz /= m);
      if (ts < 0 || now < (me.stun || 0)) mx = mz = 0;
      const SP = C.SPD * (B && B.h === api.me ? C.HSPD : 1) * (now < (me.sp || 0) ? C.BOOST : 1);
      const px = L.x,
        pz = L.z;
      /* خطوات صغيرة عشان ما يخترق شي لو الجهاز بطيء */
      for (let n = Math.max(1, Math.ceil(dt / 0.017)), h = dt / n; n--; ) {
        const gx = mx * SP - L.vx,
          gz = mz * SP - L.vz,
          gd = Math.hypot(gx, gz),
          mv = (m > 0.05 ? C.AC : C.DC) * (L.air ? C.AIR : 1) * h;
        if (gd > 1e-4) {
          const q = Math.min(1, mv / gd);
          L.vx += gx * q;
          L.vz += gz * q;
        }
        [L.x, L.z] = collide(L.x + L.vx * h, L.z + L.vz * h, L.y);
        if (!L.air) L.un = performance.now();
        if (L.want && performance.now() - L.want <= C.BUF && ts >= 0 && now >= (me.stun || 0) && L.vy <= 0 && (!L.air || performance.now() - L.un <= C.COY)) {
          L.want = 0;
          L.vy = C.JV;
          L.air = 1;
          L.un = -1e9;
          L.j = Math.round(now);
          L.sent = 0;
          sfx(api, "jumpUp");
        }
        if (fall(L, h) === "land") sfx(api, "land");
      }
      L.rvx = (L.x - px) / Math.max(dt, 1e-3);
      L.rvz = (L.z - pz) / Math.max(dt, 1e-3);
      if (Math.hypot(L.vx, L.vz) > 0.3 && Math.hypot(L.rvx, L.rvz) > 0.2) L.h = Math.atan2(L.rvx, L.rvz);
      send(el);
    }
    /* الباقين */
    const P = v.ps.map((p, i) => {
      const o = { id: p.pid, col: colOf(v, p), me: p.pid === api.me ? 1 : 0, dead: p.d || 0, hold: B && B.h === p.pid ? 1 : 0, win: v.ph === "rres" && v.res && v.res.win.includes(p.t) && !p.d ? 1 : 0 };
      if (o.me && L) return Object.assign(o, { x: L.x, z: L.z, y: L.y, h: L.h, air: L.air, vy: L.vy });
      if (!p.s) {
        const s = SPAWN[i % 6];
        return Object.assign(o, { x: s[0], z: s[1], y: 0 });
      }
      const R = ((st.rem = st.rem || {})[p.pid] = st.rem[p.pid] || { x: p.s[1], z: p.s[2], y: p.s[5] || 0, vy: 0, air: 0, j: p.j || 0 });
      const m = TFM_MV.at((st.mv = st.mv || {}), p.pid, p.s, now, { ex: 0.25 });
      [R.x, R.z] = run ? collide(m[0], m[1], R.y) : [p.s[1], p.s[2]];
      /* قفزته وسقوطه نحسبها هنا بنفس الفيزياء عشان تطلع ناعمة */
      if (p.j && p.j !== R.j) {
        R.j = p.j;
        if (now - p.j < 500) (R.vy = C.JV), (R.air = 1);
      }
      fall(R, dt);
      if (!R.air && Math.abs((p.s[5] || 0) - R.y) > 1.2 && Math.hypot(m[2], m[3]) < 0.2) R.y = p.s[5] || 0;
      Object.assign(o, { x: R.x, z: R.z, y: R.y, air: R.air, vy: R.vy, sm: 1 });
      if (Math.hypot(m[2], m[3]) > 0.3) o.h = Math.atan2(m[2], m[3]);
      return o;
    });
    st.P = P;
    /* زر التمرير */
    const hb = el.querySelector('[data-fr="pass"]'),
      mine = !!(B && B.h === api.me && me && !me.d);
    if (hb._m !== mine) (hb._m = mine), hb.classList.toggle("bm-off", !mine);
    const to = mine ? target(st) : "";
    if (hb._o !== !!to) (hb._o = !!to), hb.classList.toggle("near", !!to);
    const k = mine ? Math.max(0, Math.min(1, (B.cd - now) / C.PCD)) : 0,
      q = Math.round(k * 40);
    if (hb._q !== q) (hb._q = q), hb.style.setProperty("--cd", q * 9 + "deg"), hb.classList.toggle("wait", q > 0);
    if (to && v.pm === "a") doPass(el);
    if (!st.g3) return;
    st.g3.update({ now, dt, P, left, fuse: v.fuse, calm: calm(), zoom: performance.now() - (st.pt || -1e9) < 350 });
    minimap(el, P, B);
    /* سهم على حامل القنبلة لو طلع برا الشاشة، ولو هي معك: على أقرب واحد تمررها له */
    const ar = el.querySelector('[data-fr="arrow"]'),
      H = B && B.h !== api.me ? P.find((o) => o.id === B.h) : mine && L ? near(v, P, L, me) : null,
      s = H ? st.g3.screen(H.x, H.y + 1, H.z) : null,
      off = !!(s && (Math.abs(s[0]) > 0.96 || Math.abs(s[1]) > 0.96));
    ar.hidden = !off;
    if (off) {
      const a = Math.atan2(-s[1], s[0]);
      ar.style.left = 50 + cl(s[0], -0.86, 0.86) * 50 + "%";
      ar.style.top = 50 - cl(s[1], -0.62, 0.62) * 50 + "%";
      ar.style.transform = `translate(-50%,-50%) rotate(${a}rad)`;
    }
  }
  /* أقرب خصم باقي (أي مسافة) */
  function near(v, P, L, me) {
    let b = null,
      bd = 1e9;
    P.forEach((o) => {
      const p = v.ps.find((q) => q.pid === o.id);
      if (o.me || o.dead || !p || p.t === me.t) return;
      const d = Math.hypot(o.x - L.x, o.z - L.z);
      if (d < bd) (bd = d), (b = o);
    });
    return b;
  }
  /* خريطة صغيرة: الساحة كاملة، كل لاعب بلونه، وحامل القنبلة ينبض */
  function minimap(el, P, B) {
    const c = el.querySelector('[data-fr="map"]'),
      st = el._st,
      t = performance.now();
    if (!c || t - (st.mt || 0) < 66) return;
    st.mt = t;
    const S = 10,
      W = C.X * 2 * S,
      H = C.Z * 2 * S,
      px = (x) => (x + C.X) * S,
      pz = (z) => (z + C.Z) * S;
    if (!st.mb) {
      const b = (st.mb = document.createElement("canvas")),
        g = b.getContext("2d");
      b.width = W;
      b.height = H;
      g.fillStyle = "#1b1220";
      g.fillRect(0, 0, W, H);
      MAP.forEach((o) => {
        g.fillStyle = { stair: "#c98a45", deck: "#94673f", bridge: "#94673f", core: "#94673f", plant: "#3f7a34", crate: "#7a5230" }[o.k] || "#6b5a5e";
        if (o.r) g.beginPath(), g.arc(px(o.x), pz(o.z), o.r * S, 0, TAU), g.fill();
        else g.fillRect(px(o.x0), pz(o.z0), (o.x1 - o.x0) * S, (o.z1 - o.z0) * S);
      });
    }
    if (c.width !== W) (c.width = W), (c.height = H);
    const g = c.getContext("2d");
    g.drawImage(st.mb, 0, 0);
    P.slice()
      .sort((a, b) => (a.me || 0) - (b.me || 0))
      .forEach((o) => {
        if (o.dead) return;
        const x = px(o.x),
          z = pz(o.z);
        if (B && B.h === o.id) {
          g.fillStyle = `rgba(255,70,20,${0.35 + 0.3 * Math.sin(t / 110)})`;
          g.beginPath();
          g.arc(x, z, 31, 0, TAU);
          g.fill();
        }
        g.beginPath();
        g.arc(x, z, o.me ? 15 : 13, 0, TAU);
        g.fillStyle = o.col;
        g.fill();
        g.lineWidth = o.me ? 6 : 3;
        g.strokeStyle = o.me ? "#fff" : "#000";
        g.stroke();
      });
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
      } else if (e.code === "KeyE" || e.code === "KeyF") {
        e.preventDefault();
        if (!e.repeat) doPass(el);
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
      const c = e.target.closest('[data-fr="calm"]');
      if (c) {
        const on = !calm();
        try {
          localStorage.setItem("tfh_bomb_calm", on ? "1" : "0");
        } catch (_) {}
        c.setAttribute("aria-pressed", on);
        pop(el, on ? "المؤثرات مخففة" : "المؤثرات كاملة", "near");
        return;
      }
      if (e.target.closest('[data-fr="jump"]')) {
        e.preventDefault();
        doJump(el);
        return;
      }
      if (e.target.closest('[data-fr="pass"]') || (e.pointerType === "mouse" && e.button === 0 && e.target.closest(".fr-stage") && !el.querySelector(".is-touch"))) {
        e.preventDefault();
        doPass(el);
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
  window.TFM_BOMB = SIM;
})();
