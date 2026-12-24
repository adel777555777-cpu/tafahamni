/* =====================================================================
   رحلة النجوم (star) — وضع طاولة اختياري، مستقل عن المسابقة الكلاسيكية.
   الهوست هو الحكم: النرد، الحركة، الخانات، العملات، النجوم، مكان البائع.
   الألعاب المصغرة تنطلق عبر platform/js/starmode.js وترجع النتيجة لـ mgDone.
   ===================================================================== */
(function () {
  "use strict";
  const N = window.NET;
  if (!N) return;
  const { esc, TC } = N;
  const STEP = 430,
    DICE = 2100,
    COINS0 = 10,
    WIN_PTS = 100;
  const T_ROLL = 25000,
    T_PICK = 15000,
    T_EVENT = 2800,
    T_MG = 4500,
    T_MGRES = 6000,
    T_INTRO = 4000;
  const MGR = [10, 6, 3, 1];

  /* ---------------- الخريطة: حلقة كبيرة + جسرين مختصرين ---------------- */
  const NODES = [];
  const L = 34;
  const zoneAt = (i) => ["start", "forest", "forest", "castle", "castle", "ice", "ice", "market", "market", "volcano", "volcano", "forest"][Math.floor((i / L) * 12) % 12];
  const HGT = { start: 0, forest: 0.5, castle: 1.9, ice: 1.1, market: 0.3, volcano: 0.9 };
  for (let i = 0; i < L; i++) {
    /* مربع مدوّر حتى ما تتقارب الخانات عند الأطراف */
    const a = Math.PI / 2 + (i / L) * Math.PI * 2,
      c = Math.cos(a),
      s = Math.sin(a),
      p = (v) => Math.sign(v) * Math.pow(Math.abs(v), 0.75);
    NODES.push({ x: +(p(c) * 17).toFixed(2), z: +(p(s) * 13.5).toFixed(2), y: HGT[zoneAt(i)], zone: zoneAt(i), next: [(i + 1) % L], type: "coin" });
  }
  /* تنعيم الارتفاعات عشان تصير درج ومنحدرات */
  {
    const h = NODES.map((n) => n.y);
    NODES.forEach((n, i) => (n.y = +((h[(i + L - 1) % L] + h[i] * 2 + h[(i + 1) % L]) / 4).toFixed(2)));
  }
  function branch(from, to, mid, n, name) {
    const A = NODES[from],
      B = NODES[to];
    let prev = from;
    for (let k = 1; k <= n; k++) {
      const u = k / (n + 1),
        q = (a, m, b) => (1 - u) * (1 - u) * a + 2 * u * (1 - u) * m + u * u * b,
        id = NODES.length;
      NODES.push({ x: +q(A.x, mid[0], B.x).toFixed(2), z: +q(A.z, mid[1], B.z).toFixed(2), y: +(q(A.y, mid[2], B.y)).toFixed(2), zone: "bridge", next: [to], type: "coin", br: name });
      if (prev === from) A.next.push(id), (A.br1 = name);
      else NODES[prev].next = [id];
      prev = id;
    }
  }
  branch(5, 20, [1, -1, 3], 5, "جسر القلعة");
  branch(24, 2, [-1, 3, 1.6], 4, "جسر الغابة");
  const TYPES = { 0: "start", 2: "coin", 3: "event", 4: "loss", 6: "luck", 8: "shop", 9: "duel", 11: "event", 13: "loss", 14: "warp", 16: "luck", 17: "loss", 19: "duel", 21: "event", 23: "shop", 26: "loss", 27: "luck", 29: "warp", 30: "event", 32: "loss", 36: "event", 38: "luck", 41: "loss", 42: "event" };
  NODES.forEach((n, i) => (n.type = TYPES[i] || "coin"));
  const SPOTS = [3, 7, 10, 12, 15, 18, 22, 25, 28, 31, 35, 40];
  const TINFO = {
    start: ["🏁", "ساحة البداية", "#f2f2f2"],
    coin: ["🪙", "خانة عملات", "#f2b42c"],
    loss: ["💸", "خانة خسارة", "#e0433c"],
    event: ["❓", "خانة حدث", "#9b59e0"],
    luck: ["🍀", "خانة حظ", "#2fbf71"],
    duel: ["⚔️", "مبارزة نرد", "#ff7a2f"],
    shop: ["🛒", "المتجر", "#2f8cff"],
    warp: ["🌀", "اختصار", "#31d5e0"],
  };
  const ITEMS = {
    boots: ["👟", "حذاء السرعة", "يزيد 3 خطوات على نردك", 8],
    two: ["🎲", "نرد ثاني", "ترمي نردين بدورك", 12],
    shield: ["🛡️", "درع", "يحميك من خسارة وحدة (تلقائي)", 6],
  };
  /* الألعاب المصغرة المسموحة */
  const MINI = ["tbl", "fire", "cpl", "mng", "tile", "run", "arc", "snb", "hnt"];
  const SIM = { NODES, SPOTS, TINFO, ITEMS, MINI, STEP, DICE, L };
  window.TFM_STARSIM = SIM;

  /* ---------------- الهوست ---------------- */
  const roster = (ctx) => N.SD().flatMap((t) => ctx.team(t).map((p) => ({ pid: p.pid, t, nm: p.name, av: p.av || "" })));
  const rnd = (n) => Math.floor(Math.random() * n);
  const me = (G) => G.pl[G.ti];
  const S = (G, pid) => G.S[pid || me(G).pid];
  function wait(G, ctx, sub, ms) {
    G.sub = sub;
    G.at = ctx.now();
    G.until = G.at + ms;
    ctx.later(ms + 30);
  }
  function note(G, ctx, x) {
    G.note = { i: (G.note ? G.note.i : 0) + 1, x };
    G.feed.push(x);
    if (G.feed.length > 5) G.feed.shift();
  }
  /* مسافة المشي (بعدد الخانات) من خانة لكل الباقي */
  function steps(from) {
    const D = { [from]: 0 },
      q = [from];
    while (q.length) {
      const i = q.shift();
      for (const j of NODES[i].next) if (D[j] == null) (D[j] = D[i] + 1), q.push(j);
    }
    return D;
  }
  /* البائع ينتقل لمكان قريب يمديك توصله (4 إلى 14 خانة) عشان ما تضيع اللعبة بالمشي */
  function moveStar(G) {
    /* قريب من أغنى لاعب (اللي يقدر يشتري) */
    const rich = G.pl.slice().sort((a, b) => G.S[b.pid].c - G.S[a.pid].c || Math.random() - 0.5)[0],
      D = steps(G.S[rich.pid].n),
      free = SPOTS.filter((s) => s !== G.star),
      near = free.filter((s) => D[s] >= 4 && D[s] <= 13);
    const L2 = near.length ? near : free;
    G.star = L2[rnd(L2.length)];
  }
  function pay(G, pid, v) {
    const q = G.S[pid],
      real = v < 0 ? -Math.min(q.c, -v) : v;
    q.c += real;
    return real;
  }
  /* خسارة: الدرع يصدها */
  function lose(G, ctx, pid, v) {
    const q = G.S[pid],
      k = q.items.indexOf("shield");
    const nm = G.pl.find((p) => p.pid === pid).nm;
    if (k >= 0) {
      q.items.splice(k, 1);
      note(G, ctx, `🛡️ درع ${nm} صدّ الخسارة`);
      return 0;
    }
    return pay(G, pid, -v);
  }
  function startTurn(G, ctx) {
    G.ph = "turn";
    G.dice = null;
    G.path = null;
    G.left = 0;
    G.boost = 0;
    G.two = 0;
    G.used = 0;
    G.fx = null;
    wait(G, ctx, "roll", T_ROLL);
  }
  function roll(G, ctx) {
    if (G.ph !== "turn" || G.sub !== "roll") return 0;
    const d = [1 + rnd(6)];
    if (G.two) d.push(1 + rnd(6));
    G.dice = { d, plus: G.boost, n: (G.dice ? G.dice.n : 0) + 1 + G.round * 8 + G.ti };
    G.left = d.reduce((a, b) => a + b, 0) + G.boost;
    wait(G, ctx, "dice", DICE);
    return true;
  }
  /* نمشي لين أول توقف: تقاطع، بائع، أو نهاية الخطوات */
  function walk(G, ctx, first) {
    const q = S(G);
    const path = [q.n];
    let why = "land";
    while (G.left > 0) {
      const nd = NODES[q.n];
      let nx = nd.next[0];
      if (nd.next.length > 1) {
        if (first != null) nx = first;
        else {
          why = "fork";
          break;
        }
      }
      first = null;
      q.n = nx;
      G.left--;
      path.push(nx);
      if (nx === G.star && q.c >= G.price) {
        why = "star";
        break;
      }
    }
    G.path = path;
    G.why = why;
    wait(G, ctx, "move", (path.length - 1) * STEP + 150);
  }
  function afterMove(G, ctx) {
    if (G.why === "fork") return wait(G, ctx, "fork", T_PICK), true;
    if (G.why === "star") return wait(G, ctx, "star", T_PICK), true;
    if (G.why === "warp") return endTurnSoon(G, ctx), true;
    return tile(G, ctx), true;
  }
  function endTurnSoon(G, ctx) {
    wait(G, ctx, "event", T_EVENT);
  }
  function fx(G, ctx, k, v, text) {
    G.fx = { k, v: v || 0, pid: me(G).pid, i: (G.fxi = (G.fxi || 0) + 1) };
    note(G, ctx, text);
  }
  function tile(G, ctx) {
    const p = me(G),
      q = S(G),
      t = NODES[q.n].type;
    if (t === "shop") {
      if (q.items.length < 2 && q.c >= 6) return wait(G, ctx, "shop", T_PICK);
      fx(G, ctx, "shop", 0, `🛒 ${p.nm} مرّ على المتجر`);
    } else if (t === "coin") {
      pay(G, p.pid, 3);
      fx(G, ctx, "coin", 3, `🪙 ${p.nm} +3`);
    } else if (t === "loss") {
      const v = lose(G, ctx, p.pid, 3);
      fx(G, ctx, "loss", v, `💸 ${p.nm} ${v}`);
    } else if (t === "start") {
      pay(G, p.pid, 5);
      fx(G, ctx, "coin", 5, `🏁 ${p.nm} +5`);
    } else if (t === "luck") {
      const v = rnd(3) ? 1 + rnd(8) : -(1 + rnd(5));
      const real = v > 0 ? pay(G, p.pid, v) : lose(G, ctx, p.pid, -v);
      fx(G, ctx, real < 0 ? "loss" : "luck", real, `🍀 حظ ${p.nm}: ${real > 0 ? "+" : ""}${real}`);
    } else if (t === "event") event(G, ctx);
    else if (t === "duel") duel(G, ctx);
    else if (t === "warp") {
      /* اختصار: ينقلك 4 خانات قدام على الحلقة */
      G.left = 4;
      note(G, ctx, `🌀 ${p.nm} دخل الاختصار: 4 خانات قدام`);
      walk(G, ctx, NODES[q.n].next[0]);
      if (G.why === "land") G.why = "warp";
      return;
    }
    endTurnSoon(G, ctx);
  }
  function event(G, ctx) {
    const p = me(G),
      others = G.pl.filter((x) => x.pid !== p.pid);
    const k = rnd(5);
    if (k === 0) {
      G.pl.forEach((x) => pay(G, x.pid, 3));
      fx(G, ctx, "coin", 3, "🌧️ مطر عملات: الكل +3");
    } else if (k === 1) {
      pay(G, p.pid, 10);
      fx(G, ctx, "coin", 10, `💰 ${p.nm} لقى كنز: +10`);
    } else if (k === 2) {
      moveStar(G);
      fx(G, ctx, "star", 0, "🌠 بائع النجوم غيّر مكانه!");
    } else if (k === 3 && others.length) {
      const o = others[rnd(others.length)],
        a = G.S[p.pid].n;
      G.S[p.pid].n = G.S[o.pid].n;
      G.S[o.pid].n = a;
      G.path = null;
      fx(G, ctx, "swap", 0, `🔄 تبديل أماكن: ${p.nm} و ${o.nm}`);
    } else {
      const q = G.S[p.pid],
        keys = Object.keys(ITEMS);
      if (q.items.length < 2) {
        const it = keys[rnd(keys.length)];
        q.items.push(it);
        fx(G, ctx, "gift", 0, `🎁 ${p.nm} أخذ ${ITEMS[it][1]} هدية`);
      } else {
        pay(G, p.pid, 4);
        fx(G, ctx, "coin", 4, `🎁 ${p.nm} +4`);
      }
    }
  }
  function duel(G, ctx) {
    const p = me(G),
      others = G.pl.filter((x) => x.pid !== p.pid);
    const o = others[rnd(others.length)];
    let a = 0,
      b = 0;
    while (a === b) (a = 1 + rnd(6)), (b = 1 + rnd(6));
    const [w, l] = a > b ? [p, o] : [o, p];
    const v = -lose(G, ctx, l.pid, 6);
    pay(G, w.pid, v);
    fx(G, ctx, "duel", v, `⚔️ ${p.nm} ${a} × ${b} ${o.nm} · ${w.nm} أخذ ${v}`);
  }
  function eligible() {
    return MINI.filter((id) => N.games[id] && (!N.prepLineup || N.prepLineup(id).st !== "lock"));
  }
  function endTurn(G, ctx) {
    G.ti++;
    if (G.ti < G.pl.length) return startTurn(G, ctx);
    G.ti = 0;
    if (G.round >= G.rounds) return finish(G, ctx);
    const due = G.every && G.round % G.every === 0;
    G.round++;
    if (due) {
      const E = eligible();
      const fresh = E.filter((id) => !G.played.includes(id));
      const list = fresh.length ? fresh : E;
      if (list.length) {
        const id = list[rnd(list.length)];
        G.played.push(id);
        G.ph = "mg";
        G.sub = "mg";
        G.mg = { id, t: (N.games[id] || {}).title || id, n: (G.mg ? G.mg.n : 0) + 1, res: null };
        G.at = ctx.now();
        G.until = G.at + T_MG;
        ctx.later(T_MG + 30);
        return;
      }
    }
    startTurn(G, ctx);
  }
  /* نتيجة اللعبة المصغرة: vals[مقعد] = ترتيب/نقاط (الأكبر أحسن)، أو null لو انلغت */
  function mgDone(G, vals, ctx) {
    ctx = ctx || N.ctx;
    const res = [];
    if (vals) {
      const L2 = G.pl.map((p) => ({ p, v: +vals[p.t] || 0 })).sort((a, b) => b.v - a.v);
      let rank = 0;
      const top = L2.length ? L2[0].v : 0;
      L2.forEach((q, i) => {
        if (i && q.v < L2[i - 1].v) rank = i;
        /* لو ما أحد سجّل شي، ما فيه جوائز */
        const c = top === 0 && L2.every((x) => x.v === 0) ? 0 : MGR[rank] || 0;
        G.S[q.p.pid].c += c;
        res.push([q.p.pid, c]);
      });
    }
    G.ph = "mgres";
    G.sub = "mgres";
    if (G.mg) G.mg.res = res;
    G.at = ctx.now();
    G.until = G.at + T_MGRES;
    ctx.later(T_MGRES + 30);
  }
  const order = (G) => G.pl.slice().sort((a, b) => G.S[b.pid].s - G.S[a.pid].s || G.S[b.pid].c - G.S[a.pid].c);
  function finish(G, ctx) {
    G.ph = "over";
    G.sub = "over";
    const o = order(G),
      top = G.S[o[0].pid];
    G.win = o.filter((p) => G.S[p.pid].s === top.s && G.S[p.pid].c === top.c).map((p) => p.pid);
    G.win.forEach((pid) => ctx.add(G.pl.find((p) => p.pid === pid).t, WIN_PTS, "رحلة النجوم: المركز الأول", `star:${G.gid}:${pid}`));
    ctx.log(`⭐ رحلة النجوم: ${G.win.length > 1 ? "تعادل" : "فاز " + o[0].nm} (${top.s} نجمة)`, "sys");
  }
  function advance(G, ctx) {
    if (G.ph === "ready" || G.ph === "over") return false;
    const now = ctx.now();
    if (now < G.until) return false;
    if (G.ph === "intro") return startTurn(G, ctx), true;
    if (G.ph === "mg") {
      if (window.TFM_STAR && window.TFM_STAR.launch) {
        const id = G.mg.id;
        G.until = now + 60000;
        setTimeout(() => window.TFM_STAR.launch(G, id), 0);
      } else mgDone(G, null, ctx);
      return true;
    }
    if (G.ph === "mgres") return startTurn(G, ctx), true;
    if (G.sub === "roll") return roll(G, ctx), true;
    if (G.sub === "dice") return walk(G, ctx), true;
    if (G.sub === "move") return afterMove(G, ctx);
    if (G.sub === "fork") return walk(G, ctx, NODES[S(G).n].next[0]), true;
    if (G.sub === "star") return buy(G, ctx, false), true;
    if (G.sub === "shop") return shop(G, ctx, null), true;
    if (G.sub === "event") return endTurn(G, ctx), true;
    return false;
  }
  function buy(G, ctx, yes) {
    const p = me(G),
      q = S(G);
    if (yes && q.c >= G.price) {
      q.c -= G.price;
      q.s++;
      moveStar(G);
      fx(G, ctx, "star", 1, `⭐ ${p.nm} اشترى نجمة! والبائع انتقل`);
    }
    if (G.left > 0) walk(G, ctx);
    else if (yes) endTurnSoon(G, ctx);
    else tile(G, ctx);
  }
  function shop(G, ctx, k) {
    const p = me(G),
      q = S(G),
      it = k && ITEMS[k];
    if (it && q.c >= it[3] && q.items.length < 2) {
      q.c -= it[3];
      q.items.push(k);
      fx(G, ctx, "shop", -it[3], `🛒 ${p.nm} اشترى ${it[1]}`);
    } else fx(G, ctx, "shop", 0, `🛒 ${p.nm} طلع من المتجر`);
    endTurnSoon(G, ctx);
  }
  function newGame(G) {
    Object.assign(G, { ph: "ready", sub: "", gid: N.rid(6), pl: [], S: {}, round: 1, ti: 0, star: SPOTS[rnd(SPOTS.length)], feed: [], note: null, fx: null, fxi: 0, mg: null, played: [], win: null, dice: null, path: null, at: 0, until: 0 });
  }

  const mod = {
    id: "star",
    title: "رحلة النجوم",
    skin: "gx-fire",
    preload: () => load3d().catch(() => {}),
    how: "ارمِ النرد وامشِ على الخريطة، اجمع العملات واشتر النجوم من البائع المتجول. <b>أكثر نجوم يفوز</b>، والعملات تكسر التعادل.",
    defaults: () => ({ rounds: 15, price: 20, every: 3 }),
    check(ctx) {
      const n = roster(ctx).length;
      return n < 2 ? "تحتاج لاعبين اثنين على الأقل" : n > 4 ? "تنلعب حتى 4 لاعبين" : "";
    },
    live: (G) => G.pl.reduce((o, p) => ((o[p.t] = [G.S[p.pid].s * 1000 + G.S[p.pid].c, `⭐${G.S[p.pid].s} 🪙${G.S[p.pid].c}`]), o), {}),
    standing: (G) => G.pl.reduce((o, p) => ((o[p.t] = G.S[p.pid].s * 1000 + G.S[p.pid].c), o), {}),
    mgDone,
    init(ctx, o) {
      o = o || {};
      const G = { rounds: [5, 10, 15, 20].includes(+o.rounds) ? +o.rounds : 15, price: [10, 20, 30].includes(+o.price) ? +o.price : 20, every: [0, 2, 3, 5].includes(+o.every) && o.every != null ? +o.every : 3 };
      newGame(G);
      return G;
    },
    view(G, who, ctx) {
      const list = G.ph === "ready" ? roster(ctx) : G.pl;
      const v = { ph: G.ph, sub: G.sub, gid: G.gid, round: G.round, rounds: G.rounds, price: G.price, every: G.every, star: G.star, at: G.at, until: G.until, ti: G.ti, dice: G.dice, path: G.path, left: G.left, two: G.two, boost: G.boost, used: G.used, note: G.note, fx: G.fx, feed: G.feed, mg: G.mg, win: G.win };
      v.ps = list.map((p, i) => {
        const q = G.S[p.pid];
        return { pid: p.pid, t: p.t, nm: p.nm, av: p.av, i, n: q ? q.n : 0, c: q ? q.c : COINS0, s: q ? q.s : 0, items: q ? q.items : [] };
      });
      if (who.role === "host") {
        /* جاهزية البداية تمشي تلقائي (مهم للهوست اللاعب)، وبعدها الدور يتحكم فيه اللاعبين */
        v.hold = G.ph === "ready" ? 0 : 1;
        v.status = list.map((p) => {
          const q = G.S[p.pid];
          return { pid: p.pid, sd: p.t, r: "", x: q ? `⭐${q.s} 🪙${q.c}` : "جاهز", ok: true, now: false };
        });
        v.ctl = G.ph === "ready" ? [{ c: "start", t: "▶ ابدأ الرحلة" }] : G.ph === "turn" ? [{ c: "skip", t: "⏭ تمرير الدور", ghost: true }, { c: "end", t: "⏹ إنهاء الرحلة", ghost: true }] : [];
      }
      return v;
    },
    act(G, who, a, d, ctx) {
      if (G.ph !== "turn" || !me(G) || who.pid !== me(G).pid) return 0;
      const q = S(G);
      if (a === "roll") return roll(G, ctx);
      if (a === "use" && G.sub === "roll" && !G.used) {
        const k = d && d.k,
          i = q.items.indexOf(k);
        if (i < 0 || k === "shield") return 0;
        q.items.splice(i, 1);
        G.used = 1;
        if (k === "boots") G.boost = 3;
        else G.two = 1;
        note(G, ctx, `${ITEMS[k][0]} ${me(G).nm} استخدم ${ITEMS[k][1]}`);
        return true;
      }
      if (a === "fork" && G.sub === "fork") {
        const nx = d && +d.n;
        if (!NODES[q.n].next.includes(nx)) return 0;
        walk(G, ctx, nx);
        return true;
      }
      if (a === "buy" && G.sub === "star") return buy(G, ctx, !!(d && d.y)), true;
      if (a === "shop" && G.sub === "shop") return shop(G, ctx, d && d.k), true;
      return 0;
    },
    ctl(G, c, d, ctx) {
      if (c === "start" && G.ph === "ready") {
        const R = roster(ctx);
        if (R.length < 2 || R.length > 4) return "تنلعب من 2 إلى 4 لاعبين";
        G.pl = R;
        R.forEach((p) => (G.S[p.pid] = { n: 0, c: COINS0, s: 0, items: [] }));
        moveStar(G);
        G.ph = "intro";
        G.sub = "intro";
        G.at = ctx.now();
        G.until = G.at + T_INTRO;
        ctx.later(T_INTRO + 30);
        ctx.log("⭐ رحلة النجوم: بدأت", "sys");
        return true;
      }
      if (c === "skip" && G.ph === "turn") return endTurn(G, ctx), true;
      if (c === "end" && G.ph !== "ready" && G.ph !== "over") return finish(G, ctx), true;
      return "";
    },
    tick(G, ctx) {
      return advance(G, ctx);
    },
    render(el, v, api) {
      const st = el._st || (el._st = {});
      st.v = v;
      st.api = api;
      if (!v || v.ph == null) {
        el.innerHTML = '<div class="frx"><p class="fr-muted">…</p></div>';
        return;
      }
      if (!st.built) {
        st.built = 1;
        el.innerHTML = shell();
        bind(el);
        init3d(el);
      }
      hud(el);
    },
  };
  N.reg(mod);

  /* ---------------- الواجهة ---------------- */
  const COL = ["#2f86ff", "#31c54a", "#ffc928", "#f04444"];
  const sfx = (api, k) => {
    try {
      api.sfx[k] && api.sfx[k]();
    } catch (e) {}
  };
  const set = (el, k, h) => {
    const e = el.querySelector(`[data-fr="${k}"]`);
    if (e && e._h !== h) (e._h = h), (e.innerHTML = h);
    if (e) e.hidden = !h;
    return e;
  };
  function shell() {
    return `<div class="frx stj"><div class="stj-stage" data-fr="stage"><canvas class="stj-cv" aria-label="خريطة رحلة النجوم"></canvas>
<div class="stj-top"><div class="stj-round" data-fr="round"></div><div class="stj-ps" data-fr="ps"></div></div>
<button type="button" class="stj-map" data-a="map" aria-pressed="false">🗺️</button>
<div class="stj-feed" data-fr="feed"></div><div class="stj-banner" data-fr="banner" aria-live="polite"></div>
<div class="stj-dice" data-fr="dice" aria-live="polite"></div>
<div class="stj-load" data-fr="load"><b>جاري تجهيز الخريطة…</b></div></div>
<div class="stj-panel" data-fr="panel"></div></div>`;
  }
  function hud(el) {
    const st = el._st,
      v = st.v,
      api = st.api,
      act = v.ps[v.ti],
      mine = v.ps.find((p) => p.pid === api.me),
      my = act && act.pid === api.me && v.ph === "turn";
    set(el, "round", v.ph === "ready" ? "⭐ رحلة النجوم" : `الجولة <b>${Math.min(v.round, v.rounds)}</b>/${v.rounds} · ⭐ = 🪙${v.price}`);
    set(el, "ps", v.ps.map((p) => `<div class="stj-p${v.ph === "turn" && p.i === v.ti ? " now" : ""}${p.pid === api.me ? " me" : ""}" style="--tc:${COL[p.i]}"><b>${esc(p.nm)}</b><span>⭐${p.s} 🪙${p.c}</span><small>${p.items.map((k) => ITEMS[k][0]).join("")}</small></div>`).join(""));
    set(el, "feed", (v.feed || []).slice(-3).map((x) => `<div>${esc(x)}</div>`).join(""));
    let ban = "",
      pan = "";
    if (v.ph === "ready") ban = "<strong>الهوست يبدأ الرحلة…</strong>";
    else if (v.ph === "intro") ban = `<strong>⭐ رحلة النجوم</strong><span>اجمع العملات واشتر النجوم من البائع المتجول.<br>أكثر نجوم بعد ${v.rounds} جولة يفوز.</span>`;
    else if (v.ph === "mg") ban = `<strong>🎮 لعبة مصغرة</strong><span>${esc(v.mg.t)}<br>المركز الأول +10 عملات</span>`;
    else if (v.ph === "mgres") ban = `<strong>🏅 ${esc(v.mg.t)}</strong><span>${v.mg.res && v.mg.res.length ? v.mg.res.map(([pid, c]) => `${esc((v.ps.find((p) => p.pid === pid) || {}).nm || "")} <b>+${c}🪙</b>`).join("<br>") : "انلغت اللعبة بدون مكافأة"}</span>`;
    else if (v.ph === "over") ban = `<strong>👑 ${esc((v.win || []).map((id) => (v.ps.find((p) => p.pid === id) || {}).nm).join(" و "))}</strong><ol>${v.ps.slice().sort((a, b) => b.s - a.s || b.c - a.c).map((p, i) => `<li style="--tc:${COL[p.i]}"><i>${i + 1}</i><b>${esc(p.nm)}</b><span>⭐${p.s} · 🪙${p.c}</span></li>`).join("")}</ol>`;
    else if (act) {
      const who = my ? "دورك" : `دور ${esc(act.nm)}`;
      const can = mine && my && !api.ro;
      if (v.sub === "roll") {
        const items = act.items.filter((k) => k !== "shield");
        pan = can
          ? `<button type="button" class="stj-btn stj-go" data-a="roll">🎲 ارمِ النرد${v.two ? " (نردين)" : ""}${v.boost ? " +3" : ""}</button>${!v.used && items.length ? `<div class="stj-row">${[...new Set(items)].map((k) => `<button type="button" class="stj-btn" data-a="use" data-k="${k}">${ITEMS[k][0]} ${ITEMS[k][1]}</button>`).join("")}</div>` : ""}`
          : `<p><b style="color:${COL[act.i]}">${who}</b> · يرمي النرد…</p>`;
      } else if (v.sub === "fork") {
        const nx = NODES[act.n].next;
        pan = can ? `<p>وين تبي تروح؟ باقي <b>${v.left}</b></p><div class="stj-row">${nx.map((n, k) => `<button type="button" class="stj-btn ${k ? "stj-alt" : "stj-go"}" data-a="fork" data-n="${n}">${k ? "🌉 " + (NODES[act.n].br1 || "الجسر") : "➡️ الطريق الرئيسي"}</button>`).join("")}</div>` : `<p>${who} · يختار الطريق…</p>`;
      } else if (v.sub === "star") pan = can ? `<p>⭐ بائع النجوم! تشتري نجمة بـ <b>${v.price}🪙</b>؟</p><div class="stj-row"><button type="button" class="stj-btn stj-go" data-a="buy" data-y="1">اشترِ النجمة</button><button type="button" class="stj-btn" data-a="buy" data-y="0">لا</button></div>` : `<p>${who} · عند بائع النجوم ⭐</p>`;
      else if (v.sub === "shop") pan = can ? `<div class="stj-shop">${Object.entries(ITEMS).map(([k, it]) => `<button type="button" class="stj-btn" data-a="shop" data-k="${k}"${act.c < it[3] ? " disabled" : ""}><b>${it[0]} ${it[1]} · ${it[3]}🪙</b><small>${it[2]}</small></button>`).join("")}</div><button type="button" class="stj-btn" data-a="shop">خروج من المتجر</button>` : `<p>${who} · بالمتجر 🛒</p>`;
      else pan = `<p><b style="color:${COL[act.i]}">${who}</b>${v.sub === "move" ? " · يمشي…" : v.sub === "dice" ? " · النرد يدور…" : ""}</p>`;
    }
    set(el, "banner", ban);
    set(el, "panel", pan);
  }
  function bind(el) {
    const st = el._st;
    el.addEventListener("click", (e) => {
      const b = e.target.closest("[data-a]");
      if (!b) return;
      const a = b.dataset.a;
      if (a === "map") {
        st.over = !st.over;
        b.setAttribute("aria-pressed", !!st.over);
        return;
      }
      /* نمنع تكرار الطلب لنفس المرحلة */
      const key = st.v.sub + "|" + st.v.at + "|" + a;
      if (st.sent === key) return;
      st.sent = key;
      sfx(st.api, "tap");
      if (a === "use") st.api.send("use", { k: b.dataset.k });
      else if (a === "fork") st.api.send("fork", { n: +b.dataset.n });
      else if (a === "buy") st.api.send("buy", { y: +b.dataset.y });
      else if (a === "shop") st.api.send("shop", { k: b.dataset.k || "" });
      else st.api.send(a);
    });
    /* الكاميرا: سحب بإصبع/ماوس للتدوير، قرص أو عجلة للتقريب */
    const P = new Map();
    let pinch = 0;
    el.addEventListener("pointerdown", (e) => {
      if (!e.target.classList.contains("stj-cv")) return;
      P.set(e.pointerId, [e.clientX, e.clientY]);
      try {
        e.target.setPointerCapture(e.pointerId);
      } catch (x) {}
    });
    el.addEventListener("pointermove", (e) => {
      const q = P.get(e.pointerId);
      if (!q || !st.g3) return;
      if (P.size === 1) st.g3.rotate((e.clientX - q[0]) * 0.006, (e.clientY - q[1]) * 0.004);
      q[0] = e.clientX;
      q[1] = e.clientY;
      if (P.size === 2) {
        const [a, b] = [...P.values()],
          d = Math.hypot(a[0] - b[0], a[1] - b[1]);
        if (pinch) st.g3.zoom(pinch / Math.max(1, d));
        pinch = d;
      }
    });
    const up = (e) => (P.delete(e.pointerId), (pinch = 0));
    el.addEventListener("pointerup", up);
    el.addEventListener("pointercancel", up);
    el.addEventListener(
      "wheel",
      (e) => {
        if (!e.target.classList.contains("stj-cv") || !st.g3) return;
        e.preventDefault();
        st.g3.zoom(e.deltaY > 0 ? 1.1 : 0.9);
      },
      { passive: false },
    );
  }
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
    if (!window.TFM_CINE) await loadScript("js/cine3d.js" + b);
    if (!window.STAR3D) await loadScript("js/star3d.js" + b);
  }
  function drop(st) {
    st.dead = 1;
    try {
      st.g3 && st.g3.dispose();
    } catch (e) {}
    st.g3 = null;
  }
  async function init3d(el) {
    const st = el._st,
      ld = el.querySelector('[data-fr="load"]');
    try {
      await load3d();
      if (st.dead || !el.isConnected) return;
      st.g3 = window.STAR3D.create(window.THREE, el.querySelector(".stj-cv"), SIM);
      ld.hidden = true;
    } catch (e) {
      console.warn("star3d", e);
      /* لو الرسم ما اشتغل، اللعب يكمل بالأزرار والقوائم */
      ld.innerHTML = "<b>⚠️ جهازك ما يدعم الرسم ثلاثي الأبعاد · تقدر تكمل بالأزرار</b>";
    }
    let last = performance.now();
    const loop = (t) => {
      if (st.dead) return;
      if (!el.isConnected) return drop(st);
      requestAnimationFrame(loop);
      const dt = Math.min(0.1, Math.max(0.001, (t - last) / 1000));
      last = t;
      try {
        frame(el, dt);
      } catch (e) {
        console.error(e);
      }
    };
    requestAnimationFrame(loop);
  }
  function frame(el, dt) {
    const st = el._st,
      v = st.v,
      api = st.api,
      now = api.now();
    /* النرد: ما ينكشف الرقم إلا بعد ما يوقف */
    const rolling = v.ph === "turn" && v.sub === "dice" && now - v.at < DICE - 500;
    let dc = "";
    if (v.ph === "turn" && v.dice && (v.sub === "dice" || v.sub === "move" || v.sub === "fork" || v.sub === "star")) {
      const total = v.dice.d.reduce((a, b) => a + b, 0) + v.dice.plus;
      if (!rolling) {
        const steps = v.sub === "move" && v.path ? v.left + Math.max(0, v.path.length - 1 - Math.floor((now - v.at) / STEP)) : v.sub === "dice" ? total : v.left;
        dc = v.sub === "dice" ? `<b>${total}</b>` : `<small>باقي</small><b>${steps}</b>`;
      }
      if (st.diceN !== v.dice.n) (st.diceN = v.dice.n), sfx(api, "tick"), (st.shown = 0);
      if (!rolling && v.sub === "dice" && !st.shown) (st.shown = 1), sfx(api, "pick");
    }
    set(el, "dice", dc);
    const fxI = v.fx ? v.fx.i : 0;
    if (st.fxI !== fxI) {
      if (st.fxI != null && v.fx) sfx(api, v.fx.k === "star" ? "fanfare" : v.fx.k === "loss" ? "no" : "sparkle");
      st.fxI = fxI;
    }
    if (v.ph === "over" && !st.won) (st.won = 1), sfx(api, "win");
    st.g3 && st.g3.update({ dt, now, v, over: !!st.over, rolling, col: COL });
  }
})();
