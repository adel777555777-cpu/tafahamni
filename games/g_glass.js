/* =====================================================================
   زراعة الألغام — جسر الزجاج (ثلاثي الأبعاد)
   جسر 8 صفوف × 3 ألواح زجاج فوق هاوية. جهة تزرع 4 ألغام بالسر (لغم واحد بالكثير بكل صف)
   والكاميرا من فوق، وبعدها لاعب واحد يعبر بنفسه: يتحرك ويقفز من لوح للوح والكل يتفرج.
   - لوح سليم: يضوي أخضر ويكمل. لغم: ينفجر اللوح ويطيح اللاعب. وقفزة غلط = يطيح.
   - بالفرق: إذا طاح لاعب يكمل زميله من البداية، والمكسور يبقى مكسور (المحاولات = حجم أكبر فريق).
   - كل محاولة 60 ثانية. النقاط حسب أبعد صف سليم × 10، وخط النهاية 100.
   الهوست هو المرجع: مكان الألغام ما ينرسل للي يعبر أبدًا، والحكم على كل لوح عند الهوست.
   ===================================================================== */
(function () {
  "use strict";
  const N = window.NET;
  if (!N) return;
  const { esc, n, TC, teamName } = N;
  const GR = 8,
    GC = 3,
    MINES = 4;
  const C = {
    SPD: 4.4, AC: 34, DC: 40, AIR: 0.4, JV: 5.87, G: 15.65, JT: 0.75, CDJ: 0.05, COY: 110, BUF: 160,
    PLANT: 60000, RUN: 60000, CD: 3600, SUS: 700, FALL: 2700, END: 9000,
  };
  /* الأبعاد: لوح 2.2 م، فراغ جانبي 0.35 وفراغ بين الصفوف 0.9 */
  const HW = 1.1,
    PX = 2.55,
    PZ = 3.1,
    D0 = 0.9;
  const G3 = { GR, GC, HW, PX, END: D0 + (GR - 1) * PZ + HW * 2 + 0.9, cx: (c) => (1 - c) * PX, dz: (r) => D0 + HW + r * PZ };
  const PWX = 4.3;
  /* وش تحت القدم؟ "S" بداية، "F" نهاية، رقم اللوح، أو -1 هاوية */
  function ground(x, d, brk, m) {
    m = m == null ? 0.14 : m;
    if (Math.abs(x) <= PWX + 0.3) {
      if (d <= m) return "S";
      if (d >= G3.END - m) return "F";
    }
    const r = Math.round((d - D0 - HW) / PZ),
      c = Math.round(1 - x / PX);
    if (r < 0 || r >= GR || c < 0 || c >= GC) return -1;
    if (Math.abs(d - G3.dz(r)) > HW + m || Math.abs(x - G3.cx(c)) > HW + m) return -1;
    const k = r * GC + c;
    return brk && brk.includes(k) ? -1 : k;
  }
  const jumpY = (tj, t) => {
    const u = (t - tj) / 1000;
    return u > 0 && u < C.JT ? C.JV * u - (C.G * u * u) / 2 : 0;
  };
  const SIM = { C, G: G3, ground, jumpY };

  const IND = () => N.MODE.md === "ind";
  const pSides = (R) => (Array.isArray(R.p) ? R.p : [R.p]);
  const isP = (R, t) => pSides(R).includes(t);
  const row = (k) => Math.floor(k / GC);

  /* ---------------- الهوست ---------------- */
  function needOf(G) {
    const out = {},
      P = G.planters.length;
    if (!P) return out;
    /* فوق 4 لاعبين: لغم لكل واحد من اللي يزرعون (5 ألغام لـ6 لاعبين) */
    const M = Math.max(MINES, IND() ? P : 0),
      base = Math.floor(M / P);
    let extra = M - base * P;
    G.planters.forEach((p) => (out[p] = base + (extra-- > 0 ? 1 : 0)));
    return out;
  }
  const minesOf = (G, pid) => Object.keys(G.mines).filter((k) => G.mines[k] === pid).map(Number);
  function autoPlant(G) {
    const need = needOf(G),
      used = new Set(Object.keys(G.mines).map((k) => row(k)));
    G.planters.forEach((pid) => {
      let have = minesOf(G, pid).length;
      const free = [...Array(GR).keys()].filter((r) => !used.has(r));
      while (have < (need[pid] || 0) && free.length) {
        const r = free.splice(Math.floor(Math.random() * free.length), 1)[0];
        used.add(r);
        G.mines[r * GC + Math.floor(Math.random() * GC)] = pid;
        have++;
      }
      G.mlk[pid] = true;
    });
  }
  function newRound(G, ctx) {
    const R = G.rounds[G.r];
    Object.assign(G, { ph: "plant", mines: {}, mlk: {}, walkers: [], steps: [], pend: null, pos: -1, best: 0, tn: 0, tries: 1, fall: null, brk: [], cw: null, win: 0, rvAll: false, ri: N.rid(6), applied: [], pdl: ctx.now() + (G.rounds.length > 4 ? 30000 : C.PLANT), t0: 0, until: 0, nx: 0, plk: -1 });
    G.planters = pSides(R).flatMap((t) => ctx.team(t).map((p) => p.pid));
  }
  const chooser = (G) => (G.walkers.length ? G.walkers[(G.tn + (G.turnOff || 0)) % G.walkers.length] : null);
  function startTry(G, ctx) {
    const now = ctx.now();
    G.t0 = now + C.CD;
    G.until = G.t0 + C.RUN;
    G.pos = -1;
    G.pend = null;
    G.fall = null;
    G.nx = 0;
    G.plk = -1;
    G.cw = { s: [now, 0, -2.4, 0, 0], j: 0 };
  }
  function startWalk(G, ctx) {
    const R = G.rounds[G.r];
    G.ph = "walk";
    G.walkers = ctx.team(R.w).map((p) => p.pid);
    /* نفس عدد المحاولات للفريقين حتى لو واحد أصغر */
    G.tries = IND() ? 1 : Math.max(1, ctx.team(0).length, ctx.team(1).length);
    G.tn = 0;
    G.turnOff = 0;
    startTry(G, ctx);
    ctx.log(`بدأ العبور: ${n(Object.keys(G.mines).length)} ألغام`, "sys");
  }
  function finishRound(G, ctx, dist) {
    const R = G.rounds[G.r];
    G.ph = "end";
    G.rvAll = true;
    G.endAt = ctx.now() + C.END;
    G.dist[R.w] = dist;
    const p = dist >= GR ? 100 : Math.min(8, Math.max(0, dist)) * 10;
    if (p && ctx.add(R.w, p, dist >= GR ? "وصلوا خط النهاية" : `عبروا ${dist} من ${GR}`, `gb:${G.ri}`)) G.applied.push([R.w, p]);
    ctx.log(`${teamName(R.w)}: المسافة ${dist}/${GR}`, "sys");
  }
  function setFall(G, ctx, why, k, x, d) {
    if (G.fall) return;
    const s = G.cw ? G.cw.s : [0, 0, 0, 0, 0];
    G.fall = { at: ctx.now(), why, k: k == null ? -1 : k, x: x == null ? s[1] : x, d: d == null ? s[2] : d, pid: chooser(G) };
    G.pend = null;
    G.nx = ctx.now() + C.FALL;
    ctx.log(`${why === "boom" ? "💥" : why === "time" ? "⏰" : "🕳️"} ${ctx.pname(chooser(G))} ${why === "boom" ? "داس لغم" : why === "time" ? "خلص وقته" : "طاح"} (وصل ${n(G.pos + 1)} من ${n(GR)})`, "act");
  }
  const num = (v) => (v = +v) === v && Math.abs(v) < 1e14;
  const people = (ctx) => N.SD().flatMap((t) => ctx.team(t).map((p) => ({ pid: p.pid, t, nm: p.name, av: p.av || "" })));

  N.reg({
    id: "glass",
    title: "زراعة الألغام",
    skin: "gx-fire",
    preload: () => load3d().catch(() => {}),
    how: "جسر من <b>8 صفوف × 3 ألواح زجاج</b>. جهة تزرع <b>4 ألغام</b> بالسر، ولغم واحد بالكثير في كل صف. بعدها لاعب من الجهة الثانية يعبر بنفسه: يتحرك ويقفز من لوح للوح. اللغم يفجّر اللوح ويطيّحه، والقفزة الغلط تطيّحه. بالفرق يكمل زميله من البداية والمكسور يبقى مكسور. كل صف سليم <b>10</b>، والوصول للنهاية <b>100</b>.",
    defaults: () => ({ first: 0 }),
    setupHTML(o) {
      if (IND()) return '<div class="nx-opts"><b>طريقة اللعب</b><span>كل لاعب يعبر مرة وحدة، والباقين يزرعون له الألغام</span></div>';
      return `<div class="nx-opts"><b>مين يعبر أول؟</b><div class="seg2">${[0, 1].map((v) => `<button type="button" data-nx="opt" data-k="first" data-v="${v}" aria-pressed="${o.first === v}">${esc(teamName(v))}</button>`).join("")}</div></div>`;
    },
    check(ctx) {
      if (IND()) return N.SD().filter((t) => ctx.team(t).length).length >= 2 ? "" : "تحتاج لاعبين اثنين على الأقل";
      for (const t of [0, 1]) if (!ctx.team(t).length) return `${teamName(t)} يحتاج لاعب واحد على الأقل`;
      return "";
    },
    init(ctx, o) {
      const f = +(o || {}).first ? 1 : 0,
        S = N.SD(),
        K = S.length,
        f2 = Math.floor(Math.random() * K);
      const G = {
        rounds: IND()
          ? S.map((i) => {
              const w = (f2 + i) % K;
              return { w, p: S.filter((x) => x !== w) };
            }).filter((R) => ctx.team(R.w).length)
          : [{ w: f, p: 1 - f }, { w: 1 - f, p: f }],
        r: 0,
        dist: S.map(() => null),
        turnOff: 0,
      };
      newRound(G, ctx);
      return G;
    },
    view(G, who, ctx) {
      const R = G.rounds[G.r] || {},
        ch = chooser(G);
      const role = who.role === "host" ? "host" : who.role === "spec" ? (who.side === "n" ? "pub" : isP(R, who.side) ? "pl" : "wk") : isP(R, who.side) ? "pl" : "wk";
      const v = {
        ph: G.ph, r: G.r, nr: G.rounds.length, w: R.w, p: Array.isArray(R.p) ? "all" : R.p, pnm: Array.isArray(R.p) ? "الباقين" : "", role, GR, ri: G.ri, dist: G.dist.slice(),
        steps: G.steps.map((s) => ({ r: s.r, c: s.c, m: s.m, pid: s.pid, at: s.at })), pos: G.pos, best: G.best, pend: G.pend, brk: G.brk, tn: G.tn, tries: G.tries, t0: G.t0, until: G.ph === "plant" ? G.pdl : G.until, fall: G.fall, cw: G.cw, win: G.win, team: IND() ? 0 : 1, rvAll: G.rvAll,
      };
      v.turn = G.ph === "plant" ? (Array.isArray(R.p) ? undefined : R.p) : G.ph === "walk" ? R.w : undefined;
      v.ps = people(ctx).map((p) => Object.assign(p, { on: ctx.online(p.pid) ? 1 : 0 }));
      if (ch) v.ch = { pid: ch, nm: ctx.pname(ch) };
      const need = needOf(G),
        tot = Object.keys(G.mines).length;
      if (G.ph === "plant") v.pst = G.planters.map((p) => ({ pid: p, nm: ctx.pname(p), need: need[p] || 0, have: minesOf(G, p).length, lk: G.mlk[p] ? 1 : 0 }));
      /* الألغام: للزرّاعين بس، وللكل بعد نهاية الجولة. شاشة الهوست العامة ما تكشفها */
      if (G.rvAll || role === "pl") v.mines = Object.keys(G.mines).map((k) => ({ k: +k, pid: G.mines[k] }));
      if (who.role === "player" && G.ph === "plant" && G.planters.includes(who.pid)) (v.me = { need: need[who.pid] || 0, lk: G.mlk[who.pid] ? 1 : 0 }), (v.can = !G.mlk[who.pid]);
      if (G.ph === "over") v.final = true;
      if (who.role === "host") {
        v.status =
          G.ph === "plant"
            ? G.planters.map((p) => ({ pid: p, sd: ctx.pside(p), r: "يزرع", x: G.mlk[p] ? "خلّص ✓" : `${n(minesOf(G, p).length)} من ${n(need[p] || 0)}`, ok: !!G.mlk[p], now: !G.mlk[p] }))
            : ctx.team(R.w).map((p) => ({ pid: p.pid, sd: R.w, r: "يعبر", x: G.ph === "walk" ? (ch === p.pid ? "على الجسر" : "ينتظر") : "—", now: G.ph === "walk" && ch === p.pid }));
        const all = G.planters.length && G.planters.every((p) => G.mlk[p]);
        v.ctl =
          G.ph === "plant"
            ? [{ c: "walk", t: all ? "▶ ابدأ العبور" : "▶ العبور (بانتظار الزراعة)", off: !all }, { c: "forcewalk", t: "⏭ ابدأ العبور بالألغام الحالية", ghost: true, off: !tot }]
            : G.ph === "walk"
              ? [{ c: "pass", t: "⇄ خلّ لاعب ثاني يعبر", ghost: true, off: G.walkers.length < 2 || !!G.fall }]
              : G.ph === "end"
                ? [{ c: "nextr", t: G.r >= G.rounds.length - 1 ? "🏁 النتيجة النهائية" : "⏭ الجولة التالية" }]
                : [];
      }
      return v;
    },
    fast: {
      a: { mv: 1 },
      get: (G, pid) => (G.ph === "walk" && !G.fall && G.cw && chooser(G) === pid ? { a: G.tn, s: G.cw.s, j: G.cw.j } : 0),
      ap(v, q) {
        if (v.ph === "walk" && v.cw && v.tn === q.a && !v.fall && q.s[0] > v.cw.s[0]) v.cw = { ...v.cw, s: q.s, j: q.j };
      },
    },
    act(G, who, a, d, ctx) {
      const R = G.rounds[G.r],
        t = who.side,
        now = ctx.now();
      if (!N.isSeat(t)) return "المتفرج ما يقدر يلعب";
      if (G.ph === "plant") {
        if (!G.planters.includes(who.pid)) return a === "mine" ? "أنتم تعبرون هالجولة" : 0;
        if (G.mlk[who.pid]) return 0;
        const need = needOf(G)[who.pid] || 0;
        if (a === "mine") {
          const k = +d;
          if (!(k >= 0 && k < GR * GC && k % 1 === 0)) return "";
          if (G.mines[k] != null) {
            if (G.mines[k] !== who.pid) return "هذا لغم زميلك";
            delete G.mines[k];
            return true;
          }
          const same = Object.keys(G.mines).find((x) => row(x) === row(k));
          /* لغمي بنفس الصف: ينتقل للوح الجديد */
          if (same != null) {
            if (G.mines[same] !== who.pid) return "زميلك حط لغم في هذا الصف";
            delete G.mines[same];
          } else if (minesOf(G, who.pid).length >= need) return `عندك ${n(need)} ألغام بس، شيل واحد أول`;
          G.mines[k] = who.pid;
          return true;
        }
        if (a === "lock") {
          if (minesOf(G, who.pid).length < need) return `حط ${n(need)} ألغام أول`;
          G.mlk[who.pid] = true;
          ctx.log(`${who.name} زرع ألغامه`, "act");
          return true;
        }
        return "";
      }
      if (G.ph !== "walk" || chooser(G) !== who.pid || !d || d.a !== G.tn || G.fall) return 0;
      if (a === "mv") {
        const s = d.s;
        if (!Array.isArray(s) || s.length !== 5 || !s.every(num) || s[0] <= G.cw.s[0] || s[0] > now + 200) return 0;
        G.cw.s = [Math.round(s[0]), +(+s[1]).toFixed(3), +(+s[2]).toFixed(3), +(+s[3]).toFixed(2), +(+s[4]).toFixed(2)];
        const nj = num(d.j) && +d.j !== G.cw.j && +d.j <= now + 200;
        if (nj) G.cw.j = Math.round(+d.j);
        return 2;
      }
      if (now < G.t0) return 0;
      if (a === "land") {
        const k = +d.k,
          r = row(k);
        if (!(k >= 0 && k < GR * GC && k % 1 === 0) || G.pend || G.brk.includes(k)) return 0;
        /* ما فيه نط فوق صف كامل، ولا انتقال فوري */
        if (r > G.pos + 1 || (k !== G.plk && now - (G.lt0 || 0) < 250)) return 0;
        G.lt0 = now;
        G.plk = k;
        if (num(d.x) && num(d.d)) (G.cw.s[1] = +(+d.x).toFixed(3)), (G.cw.s[2] = +(+d.d).toFixed(3));
        if (G.steps.some((s) => !s.m && s.r * GC + s.c === k)) {
          /* لوح مجرّب وسليم */
          if (r > G.pos) return (G.pos = r), true;
          return 0;
        }
        G.pend = { r, c: k % GC, pid: who.pid, at: now };
        return true;
      }
      if (a === "fall") {
        if (G.pend) return 0;
        setFall(G, ctx, "pit", -1, num(d.x) ? +d.x : null, num(d.d) ? +d.d : null);
        return true;
      }
      if (a === "fin") {
        if (G.pos !== GR - 1 || G.pend) return 0;
        G.win = 1;
        G.best = GR;
        finishRound(G, ctx, GR);
        return true;
      }
      return "";
    },
    ctl(G, c, d, ctx) {
      if ((c === "walk" || c === "forcewalk") && G.ph === "plant") {
        if (!Object.keys(G.mines).length) return "ما فيه ألغام مزروعة";
        if (c === "walk" && !G.planters.every((p) => G.mlk[p])) return "بانتظار كل الزرّاعين يثبّتون";
        startWalk(G, ctx);
        return true;
      }
      if (c === "pass" && G.ph === "walk" && !G.fall && G.walkers.length > 1) {
        G.turnOff = (G.turnOff || 0) + 1;
        startTry(G, ctx);
        return true;
      }
      if (c === "nextr" && G.ph === "end") {
        if (G.r >= G.rounds.length - 1) {
          G.ph = "over";
          return true;
        }
        G.r++;
        newRound(G, ctx);
        return true;
      }
      if (c === "redo") {
        (G.applied || []).forEach(([t, p]) => ctx.add(t, -p, "إعادة الجولة: سحب نقاطها"));
        G.dist[G.rounds[G.r].w] = null;
        newRound(G, ctx);
        ctx.log("الهوست أعاد الجولة", "sys");
        return true;
      }
      return "";
    },
    tick(G, ctx) {
      const now = ctx.now(),
        gap = now - (G.lt || now);
      G.lt = now;
      /* بعد الإيقاف المؤقت أو نوم الهوست: نزحزح المواعيد بقدر الفراغ */
      if (gap > 2500) {
        ["pdl", "t0", "until", "nx", "endAt"].forEach((k) => G[k] && (G[k] += gap));
        if (G.pend) G.pend.at += gap;
        if (G.fall) G.fall.at += gap;
        return true;
      }
      if (G.ph === "plant") {
        const cur = pSides(G.rounds[G.r]).flatMap((t) => ctx.team(t).map((p) => p.pid)),
          add = cur.filter((p) => !G.planters.includes(p));
        if (add.length) return G.planters.push(...add), true;
        if (G.planters.length && G.planters.every((p) => G.mlk[p])) return startWalk(G, ctx), true;
        if (now >= G.pdl) {
          autoPlant(G);
          startWalk(G, ctx);
          return true;
        }
        return false;
      }
      if (G.ph === "walk") {
        if (G.fall) {
          if (now < G.nx) return false;
          if (G.tn + 1 < G.tries && G.best < GR) {
            G.tn++;
            startTry(G, ctx);
          } else finishRound(G, ctx, G.best);
          return true;
        }
        if (G.pend) {
          if (now < G.pend.at + C.SUS) return false;
          const s = G.pend,
            k = s.r * GC + s.c,
            m = G.mines[k] != null;
          G.pend = null;
          G.steps.push({ r: s.r, c: s.c, m, pid: s.pid, at: now });
          if (m) {
            G.brk.push(k);
            setFall(G, ctx, "boom", k, null, null);
          } else {
            G.pos = Math.max(G.pos, s.r);
            G.best = Math.max(G.best, G.pos + 1);
          }
          return true;
        }
        if (now >= G.until) return setFall(G, ctx, "time"), true;
        return false;
      }
      if (G.ph === "end" && now >= G.endAt) return this.ctl(G, "nextr", 0, ctx);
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
      if (v.final) {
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
        st.ns = -1;
        el.innerHTML = shell();
        bind(el);
        init3d(el);
      }
      /* محاولة جديدة: أنا اللي أعبر؟ */
      const tk = v.ri + ":" + v.tn + ":" + (v.ch ? v.ch.pid : "") + ":" + v.t0;
      if (v.ph === "walk" && st.tk !== tk) {
        st.tk = tk;
        st.loc = v.ch && v.ch.pid === api.me ? { x: 0, d: -2.4, vx: 0, v: 0, h: 0, j: 0, y: 0, on: "S", lock: -1, lt: 0, un: 0, dead: 0, want: 0, sent: 0, fin: 0 } : null;
        st.cdn = null;
      }
      if (v.ph === "plant") st.loc = null;
      events(el);
      hud(el);
    },
  });

  /* ---------------- الواجهة ---------------- */
  const sfx = (api, k, a) => {
    try {
      api.sfx[k] && api.sfx[k](a);
    } catch (e) {}
  };
  const avI = (k) => (/^[a-z]+$/.test(k || "") ? `img/ui/av_${k}.webp` : "img/ui/av_potato.webp");
  const colOf = (v, p) => (v.team ? (v.ps.filter((q) => q.t === p.t).indexOf(p) ? ["#7fc4ff", "#ff9a8a"][p.t] || "#fff" : TC[p.t]) : TC[p.t]) || "#ffd25a";
  const nmT = (t) => esc(N.teamName(t));
  function shell() {
    return `<div class="frx gl${matchMedia("(pointer:coarse)").matches ? " is-touch" : ""}">
<div class="fr-stage" data-fr="stage"><canvas class="fr-cv" aria-label="جسر الزجاج"></canvas>
<div class="fr-top"><div class="fr-chip" data-fr="rd"></div><div class="gl-pg" data-fr="pg"></div><div class="fr-chip fr-tm" data-fr="tm"></div></div>
<div class="gl-who" data-fr="who"></div>
<div class="fr-cd" data-fr="cd" aria-live="polite"></div><div class="fr-msg" data-fr="msg" aria-live="polite"></div><div class="fr-pop" data-fr="pop"></div><div class="fr-burn" data-fr="burn"></div>
<div class="gl-foot" data-fr="foot"></div>
<div class="fr-jz" data-fr="jz"></div><div class="fr-joy" data-fr="joy"><i></i></div><button type="button" class="fr-jump" data-fr="jump"><b>اقفز</b></button>
<div class="fr-load" data-fr="load"><i></i><b>جاري تجهيز الجسر…</b></div></div>
<p class="fr-help">الحركة: <kbd>W</kbd><kbd>A</kbd><kbd>S</kbd><kbd>D</kbd> أو الأسهم · القفز: <kbd>مسافة</kbd></p></div>`;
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
    const mine = v.ch && v.ch.pid === api.me;
    set("rd", `الجولة ${n(v.r + 1)} / ${n(v.nr)}`);
    /* تقدم العبور: نقطة لكل صف */
    const pg = set("pg", v.ph === "plant" ? "" : Array.from({ length: GR }, (_, r) => `<i class="${v.win || r < v.best ? "ok" : ""}${v.ph === "walk" && r === v.pos + 1 ? " nx" : ""}"></i>`).join("") + '<em>🏁</em>');
    pg.hidden = v.ph === "plant";
    let w = "";
    if (v.ph === "plant") w = v.can || v.me ? "" : v.role === "wk" ? `<b>🙈 ${v.pnm || nmT(v.p)} يزرعون الألغام</b><small>${mine ? "" : "استعد… بعد شوي العبور"}</small>` : `<b>💣 ${v.pnm || nmT(v.p)} يزرعون</b><small>${v.pst.filter((p) => p.lk).length} / ${v.pst.length} خلّصوا</small>`;
    else if (v.ph === "walk" && v.ch) {
      const p = v.ps.find((q) => q.pid === v.ch.pid);
      w = `<img src="${avI(p && p.av)}" alt=""><b style="--tc:${p ? colOf(v, p) : "#fff"}">${mine ? "دورك تعبر!" : esc(v.ch.nm)}</b>${v.tries > 1 ? `<small>المحاولة ${n(v.tn + 1)} / ${n(v.tries)}</small>` : ""}`;
    }
    set("who", w).hidden = !w;
    /* شريط الزراعة */
    let f = "";
    if (v.ph === "plant" && v.me) {
      const have = (v.mines || []).filter((m) => m.pid === api.me).length;
      f = `<span class="gl-mn">${Array.from({ length: v.me.need }, (_, i) => `<i class="${i < have ? "on" : ""}">💣</i>`).join("")}</span>` + (v.me.lk ? "<b>✓ جاهز، ننتظر الباقين</b>" : have < v.me.need ? "<b>اضغط على لوح عشان تزرع</b>" : '<button type="button" class="gl-ok" data-gl="lock">✓ ثبّت الألغام</button>');
    }
    set("foot", f).hidden = !f;
    let m = "";
    if (v.ph === "end") {
      const d = v.dist[v.w] || 0;
      m = `<strong>${v.win ? `🏁 ${nmT(v.w)} عبر الجسر!` : `${nmT(v.w)} وصل ${n(d)} من ${n(GR)}`}</strong><small>${v.r < v.nr - 1 ? "الجولة الجاية بعد شوي…" : "النتيجة النهائية بعد شوي…"}</small>`;
      if (st.es !== v.ri) (st.es = v.ri), sfx(api, v.win ? "win" : "reveal");
    }
    const M = set("msg", m);
    M.hidden = !m;
    const x = el.querySelector(".frx");
    x.classList.toggle("playing", !!(mine && v.ph === "walk" && !v.fall));
    x.classList.toggle("plant", !!(v.can && v.ph === "plant"));
  }
  function finalHTML(v) {
    const F = N.SD().filter((t) => v.dist[t] != null).sort((a, b) => v.dist[b] - v.dist[a]);
    const top = F.length ? v.dist[F[0]] : 0,
      W = F.filter((t) => v.dist[t] === top);
    return `<div class="frx fr-final"><h2>زراعة <b>الألغام</b></h2><h3>${W.length === 1 ? "👑 " + nmT(W[0]) + " الأبعد" : "🤝 تعادل"}</h3><table><thead><tr><th>#</th><th>اللاعب</th><th>المسافة</th></tr></thead><tbody>${F.map((t) => `<tr class="${v.dist[t] === top ? "win" : ""}" style="--tc:${TC[t]}"><td>${1 + F.filter((q) => v.dist[q] > v.dist[t]).length}</td><td><img src="${avI((v.ps.find((p) => p.t === t) || {}).av)}" alt=""> ${nmT(t)}</td><td dir="ltr">${v.dist[t] >= GR ? "🏁 " : ""}${n(v.dist[t])} / ${n(GR)}</td></tr>`).join("")}</tbody></table></div>`;
  }
  /* لحظات الجسر على كل الأجهزة: لوح سليم، انفجار، طيحة، وصول */
  function events(el) {
    const st = el._st,
      v = st.v,
      api = st.api,
      now = api.now(),
      mine = v.ch && v.ch.pid === api.me;
    if (st.eri !== v.ri) (st.eri = v.ri), (st.ns = v.steps.length), (st.fk = v.fall ? v.fall.at : 0), (st.pk = v.pend ? v.pend.at : 0), (st.wn = v.win), (st.bm = null);
    if (v.pend && st.pk !== v.pend.at) {
      st.pk = v.pend.at;
      sfx(api, "creak");
      sfx(api, "suspense");
      st.g3 && !mine && st.g3.burst("land", v.pend.r * GC + v.pend.c);
    }
    while (st.ns < v.steps.length) {
      const s = v.steps[st.ns++],
        k = s.r * GC + s.c;
      if (now - s.at > 2500) continue;
      if (s.m) {
        sfx(api, "boom"), sfx(api, "glass"), sfx(api, "popBal");
        st.g3 && st.g3.burst("boom", k);
        const b = el.querySelector('[data-fr="burn"]');
        b.className = "fr-burn";
        void b.offsetWidth;
        b.className = "fr-burn on";
        try {
          mine && navigator.vibrate && navigator.vibrate([80, 40, 160]);
        } catch (e) {}
      } else {
        sfx(api, s.r === GR - 1 ? "success" : "ok");
        st.g3 && st.g3.burst("safe", k);
        if (mine) pop(el, s.r === GR - 1 ? "اركض للنهاية!" : "✓ سليم", "near");
      }
    }
    if (v.fall && st.fk !== v.fall.at) {
      st.fk = v.fall.at;
      st.bm = performance.now();
      if (v.fall.why !== "boom") sfx(api, "fallOut");
      const nx = v.tn + 1 < v.tries;
      pop(el, `${v.fall.why === "boom" ? "💥 لغم!" : v.fall.why === "time" ? "⏰ خلص الوقت!" : "🕳️ طاح!"}${nx ? " يكمل زميله" : ""}`, "bad");
      if (st.loc) st.loc.dead = st.loc.dead || now;
    }
    if (v.win && !st.wn) {
      st.wn = 1;
      st.g3 && st.g3.burst("win", 0, { x: v.cw.s[1], d: G3.END + 2 });
    }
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
    if (!window.GLASS3D) await loadScript("js/glass3d.js" + b);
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
      st.g3 = window.GLASS3D.create(window.THREE, el.querySelector(".fr-cv"), SIM);
      ld.hidden = true;
    } catch (e) {
      console.warn("glass3d", e);
      ld.innerHTML = "<b>⚠️ جهازك ما يدعم الرسم ثلاثي الأبعاد (WebGL)</b>";
    }
    let last = performance.now();
    const step = (t) => {
      if (st.tok !== tok) return;
      if (!el.isConnected) return drop(st);
      requestAnimationFrame(step);
      const dt = Math.min(0.1, Math.max(0, (t - last) / 1000));
      last = t;
      frame(el, dt);
    };
    requestAnimationFrame(step);
  }
  /* حركتي المحلية (خطوات صغيرة ثابتة عشان الجهاز البطيء ما يعدي الفراغ) */
  function move(st, dt, now, can) {
    const L = st.loc,
      v = st.v,
      K = st.keys,
      api = st.api;
    /* يمين الشاشة = x سالب لأن الكاميرا ورا اللاعب */
    let mx = -(st.joy[0] + (K.d ? 1 : 0) - (K.a ? 1 : 0)),
      mz = -(st.joy[1] + (K.s ? 1 : 0) - (K.w ? 1 : 0));
    const m = Math.hypot(mx, mz);
    if (m > 1) (mx /= m), (mz /= m);
    const hold = L.lock >= 0;
    if (!can || hold) mx = mz = 0;
    if (L.fin) (mx = Math.max(-1, Math.min(1, -L.x))), (mz = L.d < G3.END + 2.6 ? 0.8 : 0);
    const gx = mx * C.SPD - L.vx,
      gz = mz * C.SPD - L.v,
      gd = Math.hypot(gx, gz),
      air = L.y > 0,
      a = (Math.hypot(mx, mz) > 0.05 ? C.AC : C.DC) * (air ? C.AIR : 1) * dt;
    if (gd > 1e-4) {
      const q = Math.min(1, a / gd);
      L.vx += gx * q;
      L.v += gz * q;
    }
    L.x += L.vx * dt;
    L.d += L.v * dt;
    if (L.on === "S" || L.on === "F") L.x = Math.max(-PWX, Math.min(PWX, L.x));
    L.d = Math.max(-5.4, Math.min(G3.END + 5.6, L.d));
    if (Math.hypot(L.vx, L.v) > 0.4) L.h = Math.atan2(L.vx, L.v);
    if (L.fin && Math.hypot(L.vx, L.v) < 0.4) L.h = Math.PI;
    if (!can) return;
    const rdy = L.j + (C.JT + C.CDJ) * 1000;
    if (L.want && now >= rdy && !hold && !L.fin) {
      if (now - L.want <= C.BUF + (rdy > L.want ? 60 : 0)) {
        L.j = Math.round(now);
        L.jn = 1;
        L.on = "A";
        sfx(api, "jumpUp");
      }
      L.want = 0;
    }
    L.y = jumpY(L.j, now);
    if (L.y > 0) return void (L.un = 0);
    const g = ground(L.x, L.d, v.brk);
    if (g === -1) {
      if (!L.un) L.un = now;
      else if (now - L.un > (L.on === "A" ? 30 : C.COY)) {
        L.dead = Math.round(now);
        L.dw = "pit";
        sfx(api, "fallOut");
        st.bm = performance.now();
        api.send("fall", { a: v.tn, x: +L.x.toFixed(2), d: +L.d.toFixed(2) });
      }
      return;
    }
    L.un = 0;
    if (g === L.on) return;
    const was = L.on;
    L.on = g;
    if (was === "A") sfx(api, "land");
    if (g === "F") {
      if (!L.fin && v.pos >= GR - 1) (L.fin = 1), api.send("fin", { a: v.tn });
      else if (!L.fin) L.on = "A";
      return;
    }
    if (g === "S") return;
    st.g3 && st.g3.burst("land", g);
    const known = v.steps.some((s) => !s.m && s.r * GC + s.c === g);
    if (!known) (L.lock = g), (L.lt = now);
    api.send("land", { a: v.tn, k: g, x: +L.x.toFixed(2), d: +L.d.toFixed(2) });
  }
  function frame(el, dt) {
    const st = el._st,
      v = st.v,
      api = st.api,
      L = st.loc,
      now = api.now(),
      ts = (now - v.t0) / 1000,
      walk = v.ph === "walk";
    /* العد التنازلي */
    const cd = el.querySelector('[data-fr="cd"]');
    let ct = "";
    if (walk && !v.fall && ts < 0.8) ct = ts < 0 ? (ts > -3 ? String(Math.ceil(-ts)) : "") : "اعبر!";
    if (st.cdn !== ct) {
      st.cdn = ct;
      cd.textContent = ct;
      cd.className = "fr-cd" + (ct ? " on" : "") + (ts >= 0 ? " go" : "");
      if (/^\d$/.test(ct)) sfx(api, "count");
      else if (ct) sfx(api, "go");
    }
    const tm = el.querySelector('[data-fr="tm"]'),
      lf = v.ph === "plant" ? v.until - now : walk && !v.fall ? Math.min(C.RUN, v.until - now) : -1,
      tt = lf >= 0 ? "⏱ " + Math.ceil(lf / 1000) : "";
    if (tm.textContent !== tt) (tm.textContent = tt), tm.classList.toggle("hot", lf >= 0 && lf < 10000);
    tm.hidden = !tt;
    /* حركتي */
    const can = !!(walk && L && !v.fall && !L.dead && ts >= 0 && now < v.until);
    if (L && walk) {
      if (L.lock >= 0) {
        const s = v.steps.find((q) => q.r * GC + q.c === L.lock);
        if (s && !s.m) L.lock = -1;
        else if (!s && !v.pend && now - L.lt > 1500) (L.lt = now), api.send("land", { a: v.tn, k: L.lock, x: +L.x.toFixed(2), d: +L.d.toFixed(2) });
      }
      if (!L.dead) {
        const k = Math.max(1, Math.ceil(dt / 0.017));
        for (let i = 0; i < k && !L.dead; i++) move(st, dt / k, now - (1 - (i + 1) / k) * dt * 1000, can);
        const pn = performance.now(),
          mv = Math.hypot(L.vx, L.v) > 0.05;
        if (can && (L.jn || pn - L.sent > (mv || L.mv ? (api.ms ? api.ms() : 95) : 400))) {
          L.sent = pn;
          L.mv = mv;
          L.jn = 0;
          (api.fast || api.send)("mv", { a: v.tn, s: [Math.round(now), +L.x.toFixed(3), +L.d.toFixed(3), +L.vx.toFixed(2), +L.v.toFixed(2)], j: L.j });
        }
      } else if (!v.fall && now - L.dead > 1500) L.dead = 0, L.un = 0; /* الهوست ما أكد */
    } else if (L && v.ph === "end") move(st, dt, now, false);
    if (!st.g3) return;
    /* الشخصيات: اللي يعبر، زملاؤه على منصة البداية، والخصوم عند النهاية */
    const P = [],
      cnt = { a: 0, b: 0 },
      dead = v.fall ? (now - v.fall.at) / 1000 : 0;
    let foc = null;
    v.ps.forEach((p) => {
      const o = { id: p.pid, col: colOf(v, p), me: p.pid === api.me ? 1 : 0, pn: -1, ht: -1, v: 0, vx: 0, y: 0 };
      if ((walk || v.ph === "end") && v.ch && p.pid === v.ch.pid) {
        const s = v.cw.s;
        if (L && o.me) Object.assign(o, { x: L.x, d: L.d, v: L.dead ? 0 : L.v, vx: L.dead ? 0 : L.vx, h: L.h, y: L.dead ? 0 : L.y, ju: (now - L.j) / 1000 / C.JT });
        else {
          const m = walk && !v.fall ? TFM_MV.at((st.mvb = st.mvb || {}), p.pid + v.tn, s, now, { ex: 0.22 }) : [s[1], s[2], s[3], s[4], 0],
            jt = now - Math.min(m[4], 160);
          Object.assign(o, { x: m[0], d: m[1], vx: v.pend ? 0 : m[2], v: v.pend ? 0 : m[3], sm: 1, y: v.fall ? 0 : jumpY(v.cw.j, jt), ju: (jt - v.cw.j) / 1000 / C.JT });
          if (v.pend) (o.vx = o.v = 0);
          if (Math.hypot(s[3], s[4]) > 0.4) st.wh = Math.atan2(s[3], s[4]);
          else if (ts < 0) st.wh = 0;
          o.h = st.wh || 0;
        }
        if (v.fall) Object.assign(o, { dead: Math.max(0.001, st.bm ? (performance.now() - st.bm) / 1000 : dead), why: v.fall.why === "boom" ? "boom" : "pit" }, L && o.me ? {} : { x: v.fall.x, d: v.fall.d });
        else if (L && o.me && L.dead) Object.assign(o, { dead: Math.max(0.001, (now - L.dead) / 1000), why: "pit" });
        if (v.ph === "end" && v.win) {
          if (!(L && o.me)) Object.assign(o, { x: s[1] * 0.3, d: G3.END + 2.6, v: 0, vx: 0, h: Math.PI });
          o.win = 1;
        } else if (v.ph === "end") o.dead = 9;
        foc = { x: o.x, d: Math.min(o.d, G3.END + 1), y: o.dead ? 0 : o.y };
      } else if (p.t === v.w) {
        const i = cnt.a++;
        Object.assign(o, { x: (i % 2 ? 1 : -1) * (2.9 - Math.floor(i / 2) * 0.9), d: -2.6 - Math.floor(i / 2), h: 0 });
      } else {
        const i = cnt.b++;
        Object.assign(o, { x: (i % 2 ? 1 : -1) * (2.7 - Math.floor(i / 2) * 1.2), d: G3.END + 3.9, h: Math.PI, win: v.ph === "end" && !v.win ? 1 : 0 });
      }
      P.push(o);
    });
    /* حالات الألواح */
    const pan = [];
    for (let k = 0; k < GR * GC; k++) pan[k] = v.brk.includes(k) ? 4 : 0;
    v.steps.forEach((s) => !s.m && (pan[s.r * GC + s.c] = 3));
    if (v.pend) pan[v.pend.r * GC + v.pend.c] = 2;
    else if (L && L.lock >= 0 && !L.dead && pan[L.lock] === 0) pan[L.lock] = 2;
    if (walk && !v.fall && !v.pend && v.pos + 1 < GR) for (let c = 0; c < GC; c++) pan[(v.pos + 1) * GC + c] || (pan[(v.pos + 1) * GC + c] = 1);
    const mines = v.mines || [];
    if (v.ph === "plant")
      mines.forEach((m) => {
        for (let c = 0; c < GC; c++) pan[row(m.k) * GC + c] = 6;
        pan[m.k] = 5;
      });
    if (v.ph === "end") mines.forEach((m) => pan[m.k] !== 4 && (pan[m.k] = 5));
    if (v.ph === "plant" && v.can) for (let k = 0; k < pan.length; k++) pan[k] === 0 && (pan[k] = 1);
    /* نهاية الجولة: نشوف الطيحة أو الاحتفال أول، ثم الكشف من فوق */
    if (v.ph === "end" && st.ek !== v.ri) (st.ek = v.ri), (st.et = performance.now());
    const late = v.ph === "end" && performance.now() - st.et > (v.win ? 2600 : 300);
    st.g3.update({ dt, P, foc, pan, mines: v.ph === "end" && !late ? [] : mines.map((m) => ({ k: m.k, own: m.pid === api.me ? 1 : 0 })), mode: v.ph === "plant" ? "top" : late ? "end" : "run" });
  }
  function bind(el) {
    if (el._frB) return;
    el._frB = 1;
    const st = el._st;
    const KM = { KeyW: "w", ArrowUp: "w", KeyS: "s", ArrowDown: "s", KeyA: "a", ArrowLeft: "a", KeyD: "d", ArrowRight: "d" };
    const jump = () => st.loc && (st.loc.want = st.api.now());
    const kd = (e) => {
      if (!el.isConnected) return document.removeEventListener("keydown", kd), document.removeEventListener("keyup", ku);
      if (st.key !== "live" || (e.target && /INPUT|TEXTAREA|SELECT/.test(e.target.tagName))) return;
      if (e.code === "Space") {
        if (e.target && e.target.closest && e.target.closest('[data-gl="lock"]')) return;
        e.preventDefault();
        if (!e.repeat) jump();
      } else if (KM[e.code]) {
        e.preventDefault();
        st.keys[KM[e.code]] = 1;
      }
    };
    const ku = (e) => KM[e.code] && (st.keys[KM[e.code]] = 0);
    document.addEventListener("keydown", kd);
    document.addEventListener("keyup", ku);
    window.addEventListener("blur", () => (st.keys = {}));
    let jp = null,
      tap = null;
    const mv = (e) => {
      const dx = e.clientX - jp.x,
        dy = e.clientY - jp.y,
        d = Math.hypot(dx, dy) || 1,
        k = Math.min(1, d / jp.R);
      jp.j.querySelector("i").style.transform = `translate(${(dx / d) * k * jp.R}px,${(dy / d) * k * jp.R}px)`;
      st.joy = k < 0.18 ? [0, 0] : [(dx / d) * k, (dy / d) * k];
    };
    el.addEventListener("click", (e) => {
      const b = e.target.closest('[data-gl="lock"]');
      if (!b || !st.v.can) return;
      b.disabled = true;
      sfx(st.api, "lockIn");
      st.api.send("lock", 1);
    });
    el.addEventListener("pointerdown", (e) => {
      if (st.key !== "live") return;
      if (st.v.can && st.v.ph === "plant" && e.target.closest(".fr-stage") && !e.target.closest("button")) return void (tap = { x: e.clientX, y: e.clientY });
      if (e.target.closest('[data-fr="jump"]')) return e.preventDefault(), jump();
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
    el.addEventListener("pointermove", (e) => {
      if (jp && e.pointerId === jp.id) return mv(e);
      if (e.pointerType === "mouse" && st.g3 && st.v.can && st.v.ph === "plant") el.querySelector(".fr-stage").style.cursor = st.g3.pick(e.clientX, e.clientY) >= 0 ? "pointer" : "";
    });
    const up = (e) => {
      if (tap && e.type === "pointerup" && Math.hypot(e.clientX - tap.x, e.clientY - tap.y) < 14 && st.g3 && st.v.can) {
        const k = st.g3.pick(e.clientX, e.clientY);
        if (k >= 0) {
          const own = (st.v.mines || []).some((m) => m.k === k && m.pid === st.api.me);
          sfx(st.api, own ? "blkDn" : "lockIn");
          st.g3.burst("land", k);
          st.api.send("mine", k);
        }
      }
      tap = null;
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
  window.TFM_GLASS = SIM;
})();
