/* =====================================================================
   رحلة النجوم (star) — وضع خريطة لأربعة (الناقص يكمله بوت)، على وزنية ألعاب الحفلات:
   قرعة ترتيب بمكعب 1–10، دور لكل لاعب، لعبة مصغرة بعد كل جولة، خانات زرقاء/حمراء تتضاعف آخر 5 جولات،
   بائع نجوم متنقل، متجر وحرامي بالمرور، ونجوم إضافية بالنهاية. الفلوس بالدولار (الوحدة الداخلية = $1,000).
   الهوست هو الحكم: النرد، الحركة، الخانات، الفلوس، النجوم، مكان البائع.
   الألعاب المصغرة تنطلق عبر platform/js/starmode.js وترجع النتيجة لـ mgDone.
   ===================================================================== */
(function () {
  "use strict";
  const N = window.NET;
  if (!N) return;
  const { esc, TC } = N;
  const STEP = 540,
    DICE = 2540,
    HIT = 160 /* المكعب ينطلق فور الضغطة */,
    T_GOT = 4400 /* مشهد أخذ النجمة وانتقال البائع */,
    COINS0 = 10,
    WIN_PTS = 100;
  const T_ROLL = 25000,
    T_PICK = 15000,
    T_EVENT = 2900,
    T_ORDER = 15000,
    T_SHOW = 3800,
    T_ROUL = 4600,
    T_LOAD = 9000 /* ننتظر الكل يرجع للجزيرة بعد اللعبة المصغرة */,
    T_MGRES = 8800,
    T_POOR = 2800,
    T_INTRO = 4500,
    T_FIVE = 4200,
    /* مواجهة أسرع يد: تعريف، انتظار الإشارة، مهلة الضغط، النتيجة */
    T_VS = 2600,
    T_VSGO = 2600,
    T_VSR = 3800,
    STAKE = 5,
    GLOVE = 6,
    T_BONUS = 3000;
  const money = (c) => "\u2066$" + (c * 1000).toLocaleString("en-US") + "\u2069";

  /* ---------------- الخريطة: حلقة كبيرة + جسرين مختصرين ---------------- */
  const NODES = [];
  const L = 34;
  const zoneAt = (i) => ["start", "forest", "forest", "castle", "castle", "ice", "ice", "market", "market", "volcano", "volcano", "forest"][Math.floor((i / L) * 12) % 12];
  const HGT = { start: 0, forest: 0.5, castle: 1.9, ice: 1.1, market: 0.3, volcano: 0.9 };
  /* حلقة مربعة مدوّرة، والخانات عليها بمسافة وحدة بالضبط (نقيس طول المنحنى ونقسمه) */
  const RX = 27,
    RZ = 20;
  let GAP = 0;
  {
    const P = [],
      N0 = 4000;
    let len = 0;
    for (let i = 0; i <= N0; i++) {
      const a = Math.PI / 2 + (i / N0) * Math.PI * 2,
        p = (v) => Math.sign(v) * Math.pow(Math.abs(v), 0.75),
        q = [p(Math.cos(a)) * RX, p(Math.sin(a)) * RZ];
      if (i) len += Math.hypot(q[0] - P[i - 1][0], q[1] - P[i - 1][1]);
      P.push([q[0], q[1], len]);
    }
    GAP = len / L;
    for (let i = 0, k = 0; i < L; i++) {
      while (P[k][2] < i * GAP - 1e-6) k++;
      const z = zoneAt(i);
      NODES.push({ x: +P[k][0].toFixed(2), z: +P[k][1].toFixed(2), y: HGT[z], zone: z, next: [(i + 1) % L], type: "coin" });
    }
  }
  /* تنعيم الارتفاعات عشان تصير درج ومنحدرات */
  {
    const h = NODES.map((n) => n.y);
    NODES.forEach((n, i) => (n.y = +((h[(i + L - 1) % L] + h[i] * 2 + h[(i + 1) % L]) / 4).toFixed(2)));
  }
  /* الجسر: نفس مسافة الحلقة بين كل خانتين، وعدد خاناته يطلع من طوله */
  const BR = [];
  function branch(from, to, mid, name, types) {
    const A = NODES[from],
      B = NODES[to],
      q = (u, a, m, b) => (1 - u) * (1 - u) * a + 2 * u * (1 - u) * m + u * u * b,
      T = [[0, 0]],
      ids = [from];
    let len = 0;
    for (let k = 1; k <= 600; k++) {
      const u = k / 600,
        v = (k - 1) / 600;
      len += Math.hypot(q(u, A.x, mid[0], B.x) - q(v, A.x, mid[0], B.x), q(u, A.z, mid[1], B.z) - q(v, A.z, mid[1], B.z));
      T.push([u, len]);
    }
    const n = types.length;
    let prev = from;
    for (let k = 1; k <= n; k++) {
      const u = T.find((e) => e[1] >= (len * k) / (n + 1))[0],
        id = NODES.length;
      NODES.push({ x: +q(u, A.x, mid[0], B.x).toFixed(2), z: +q(u, A.z, mid[1], B.z).toFixed(2), y: +q(u, A.y, mid[2], B.y).toFixed(2), zone: "bridge", next: [to], type: types[k - 1], br: name });
      if (prev === from) A.next.push(id), (A.br1 = name);
      else NODES[prev].next = [id];
      prev = id;
      ids.push(id);
    }
    BR.push(ids.concat(to));
    SIMLEN.push(+(len / (n + 1)).toFixed(2));
  }
  const SIMLEN = [];
  /* أربع خانات بس: أزرق = فلوس، أحمر = خصم، ؟ = مفاجأة، هدية = أداة عشوائية من المتجر */
  const TYPES = { 3: "event", 4: "loss", 6: "item", 9: "loss", 10: "item", 11: "event", 13: "loss", 16: "event", 18: "item", 19: "loss", 21: "event", 25: "loss", 26: "item", 28: "event", 30: "loss", 32: "event" };
  /* خانات زرقاء عندها كشك المتجر: يفتح لأي أحد يمر */
  const SHOPS = [8, 23];
  NODES.forEach((n, i) => (n.type = TYPES[i] || "coin"));
  branch(6, 19, [-1, -3, 2.6], "جسر القلعة", ["coin", "event", "item", "coin", "loss", "coin", "event", "loss", "coin"]);
  branch(24, 3, [2, 5, 1.6], "جسر الغابة", ["item", "coin", "event", "loss", "coin", "event", "coin", "loss", "item"]);
  /* أماكن بائع النجوم (منها وحدة بنص كل جسر) */
  const SPOTS = [4, 7, 10, 12, 15, 18, 22, 25, 28, 31, BR[0][5], BR[1][5]];
  const ITEMS = {
    boots: ["👟", "حذاء السرعة", "يزيد 5 خطوات على نردك", 5],
    two: ["🎲", "مكعب ثاني", "ترمي مكعبين بدورك", 8],
    shield: ["🛡️", "درع", "يحميك من خسارة وحدة (تلقائي)", 5],
    glove: ["🧤", "قفاز السرقة", "تسرق $6,000 من لاعب تختاره", 5],
    portal: ["🚪", "بوابة النجمة", "تنقلك قبل بائع النجوم مباشرة", 15],
  };
  const SHOP_MIN = 5;
  /* باكجات الألعاب المصغرة (كلها تنلعب بأربعة) */
  const PACKS = {
    all: ["🎉", "الكل", null],
    action: ["🏃", "حركة وأكشن", ["tbl", "fire", "tile", "bomb", "mng", "run", "arc"]],
    aim: ["🎯", "تصويب ومعارك", ["lzr", "snb", "hnt", "ball", "arc"]],
    brain: ["🧠", "ذكاء وتركيز", ["cpl", "cut", "diff", "brg", "shf", "jsr"]],
    talk: ["💬", "أسئلة وكلام", ["trivia", "quiz", "ltr", "stop", "khl"]],
    mine: ["✅", "من اختياري", []],
  };
  const MINI = [...new Set(Object.values(PACKS).flatMap((p) => p[2] || []))];
  const BONUS = { mg: ["🏅", "نجمة الألعاب", "أكثر فلوس من الألعاب المصغرة"], max: ["💰", "نجمة الغنى", "أكبر رصيد وصل له"], ev: ["❓", "نجمة المغامرة", "أكثر وقوف على علامة الاستفهام"] };
  /* جوائز اللعبة المصغرة حسب المركز (نسبة من جائزة الأول) */
  const SHARE = [1, 0.5, 0.3, 0.1];
  /* لحظة كشف كل مركز على المنصة (الأول آخر واحد) */
  const REV = { mgres: [3900, 2700, 1800, 900], over: [5400, 3800, 2500, 1200] };
  const SIM = { REV, NODES, SPOTS, BR, RX, RZ, GAP, SIMLEN, SHOPS, ITEMS, MINI, PACKS, STEP, DICE, L };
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
  function phase(G, ctx, ph, ms) {
    G.ph = ph;
    wait(G, ctx, ph, ms);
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
    q.max = Math.max(q.max, q.c);
    return real;
  }
  const by = (G, pid) => G.pl.find((p) => p.pid === pid);
  /* خسارة: الدرع يصدها */
  function lose(G, ctx, pid, v) {
    const q = G.S[pid],
      k = q.items.indexOf("shield");
    if (k >= 0) {
      q.items.splice(k, 1);
      note(G, ctx, `🛡️ درع ${by(G, pid).nm} صدّ الخسارة`);
      return 0;
    }
    return pay(G, pid, -v);
  }
  const lastFive = (G) => G.rounds >= 10 && G.round > G.rounds - 5;
  /* بوت: وقته قصير */
  const T = (G, ms) => (me(G).bot ? 1500 : ms);
  /* المتصدر: واحد بس فوق الكل ومعه نجمة على الأقل */
  const leaderOf = (G) => {
    const o = order(G),
      a = G.S[o[0].pid],
      b = o[1] && G.S[o[1].pid];
    return a.s > 0 && !(b && a.s === b.s && a.c === b.c) ? o[0].pid : "";
  };
  /* إعلان بوسط الشاشة للكل */
  const call = (G, k, pid, x) => (G.call = { i: (G.call ? G.call.i : 0) + 1, k, pid, x, at: 0 });
  function lead(G, ctx) {
    const l = leaderOf(G);
    if (!l || l === G.ld) return;
    if (G.ld) call(G, "lead", l, `${by(G, l).nm} خطف الصدارة!`), (G.call.at = ctx.now());
    G.ld = l;
  }
  /* واحد يأخذ من الثاني (الدرع يصد)، والمأخوذ منه يصير له ثأر */
  function take(G, ctx, from, to, v) {
    const got = -lose(G, ctx, from, v);
    if (got > 0) pay(G, to, got);
    G.S[from].foe = to;
    if (G.S[to].foe === from) G.S[to].foe = "";
    return got;
  }
  /* ---- مواجهة أسرع يد ---- */
  function rival(G) {
    if (G.round < 2) return null;
    const p = me(G),
      n = S(G).n,
      near = (m) => m === n || NODES[n].next.includes(m) || NODES[m].next.includes(n),
      ld = leaderOf(G),
      L2 = G.pl.filter((o) => o !== p && near(G.S[o.pid].n) && (G.S[o.pid].c > 0 || S(G).c > 0) && !(p.bot && o.bot));
    return L2.sort((a, b) => (S(G).foe === b.pid) - (S(G).foe === a.pid) || (b.pid === ld) - (a.pid === ld) || G.S[b.pid].c - G.S[a.pid].c)[0] || null;
  }
  function vsStart(G, ctx, o) {
    const p = me(G),
      ld = leaderOf(G),
      why = S(G).foe === o.pid || G.S[o.pid].foe === p.pid ? "foe" : ld && (ld === p.pid || ld === o.pid) ? "lead" : "",
      go = T_VS + 1100 + rnd(2300);
    G.vs = { a: p.pid, b: o.pid, why, v: STAKE * (why ? 2 : 1), go, r: {} };
    [p, o].forEach((x) => x.bot && (G.vs.r[x.pid] = 290 + rnd(330)));
    wait(G, ctx, "vs", go + T_VSGO);
  }
  /* ms: من لحظة ما شاف الإشارة على جهازه، فالنت ما يظلم أحد. قبل الإشارة = بدري (خسارة) */
  function vsHit(G, ctx, pid, d) {
    const X = G.vs;
    if (G.sub !== "vs" || !X || (pid !== X.a && pid !== X.b) || X.r[pid] != null) return 0;
    const t = ctx.now() - G.at,
      ms = d && +d.ms;
    if (t < T_VS - 300) return 0;
    X.r[pid] = d && d.e ? -1 : Math.max(90, Math.min(T_VSGO, Math.round(ms > 0 ? ms : t - X.go)));
    /* ضغط بدري = خسر على طول */
    if (X.r[pid] < 0) return vsEnd(G, ctx), true;
    if (X.r[X.a] != null && X.r[X.b] != null) {
      /* البوت ما «يضغط» قبل وقته */
      const late = Math.max(0, X.go + Math.max(X.r[X.a], X.r[X.b]) - t);
      if (late > 40) (G.until = ctx.now() + late), ctx.later(late + 20);
      else vsEnd(G, ctx);
    }
    return true;
  }
  function vsEnd(G, ctx) {
    const X = G.vs,
      val = (id) => (X.r[id] == null ? 9e3 : X.r[id] < 0 ? 9e4 : X.r[id]),
      a = val(X.a),
      b = val(X.b);
    X.w = a === b || Math.min(a, b) >= 9e3 && Math.max(a, b) < 9e4 ? "" : a < b ? X.a : X.b;
    if (X.w) {
      const l = X.w === X.a ? X.b : X.a;
      X.got = take(G, ctx, l, X.w, X.v);
      note(G, ctx, `⚡ ${by(G, X.w).nm} كسب المواجهة ضد ${by(G, l).nm}`);
    } else X.got = 0;
    wait(G, ctx, "vsr", T_VSR);
  }
  function startTurn(G, ctx) {
    lead(G, ctx);
    G.vs = null;    G.ph = "turn";
    G.dice = null;
    G.path = null;
    G.left = 0;
    G.boost = 0;
    G.two = 0;
    G.used = 0;
    G.fx = null;
    wait(G, ctx, "roll", T(G, T_ROLL));
  }
  const d10 = () => 1 + rnd(10);
  function roll(G, ctx) {
    if (G.ph !== "turn" || G.sub !== "roll") return 0;
    const d = [d10()];
    if (G.two) d.push(d10());
    G.dice = { d, plus: G.boost, n: (G.dice ? G.dice.n : 0) + 1 + G.round * 8 + G.ti };
    G.left = d.reduce((a, b) => a + b, 0) + G.boost;
    wait(G, ctx, "dice", DICE);
    return true;
  }
  /* نمشي لين أول توقف: تقاطع، بائع، متجر، حرامي، أو نهاية الخطوات */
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
      if (nx === G.star) {
        why = "star";
        break;
      }
      if (SHOPS.includes(nx) && (G.left === 0 || (q.items.length < 2 && q.c >= SHOP_MIN))) {
        why = "shop";
        break;
      }
    }
    G.path = path;
    G.why = why;
    wait(G, ctx, "move", (path.length - 1) * STEP + 150);
  }
  function afterMove(G, ctx) {
    /* ما يكفي فلوسه: يوقف لحظة عند البائع ويشوف كم ناقصه ويكمل */
    if (G.why === "star" && S(G).c < G.price) return wait(G, ctx, "star", T_POOR), true;
    if (G.why === "fork" || G.why === "star" || G.why === "shop") return wait(G, ctx, G.why, T(G, T_PICK)), true;
    return land(G, ctx), true;
  }
  /* بعد التوقف: نكمل المشي أو ننفذ الخانة */
  function resume(G, ctx) {
    if (G.left > 0) return walk(G, ctx);
    land(G, ctx);
  }
  function land(G, ctx) {
    const o = !G.vs && rival(G);
    if (o) return vsStart(G, ctx, o);
    tile(G, ctx);
  }
  function endTurnSoon(G, ctx) {
    wait(G, ctx, "event", T_EVENT);
  }
  function fx(G, ctx, k, v, text) {
    G.fx = { k, v: v || 0, pid: me(G).pid, i: (G.fxi = (G.fxi || 0) + 1), tx: text.replace(/^[^\u0600-\u06ff]+/, "") };
    note(G, ctx, text);
  }
  function gift(G) {
    const q = S(G),
      keys = Object.keys(ITEMS);
    if (q.items.length >= 2) return null;
    const it = keys[rnd(keys.length)];
    q.items.push(it);
    return it;
  }
  function tile(G, ctx) {
    const p = me(G),
      q = S(G),
      t = NODES[q.n].type,
      x = lastFive(G) ? 2 : 1;
    if (t === "coin") {
      pay(G, p.pid, 3 * x);
      fx(G, ctx, "coin", 3 * x, `🔵 ${p.nm} +${money(3 * x)}`);
    } else if (t === "loss") {
      const v = lose(G, ctx, p.pid, 3 * x);
      fx(G, ctx, "loss", v, `🔴 ${p.nm} خسر ${money(-v)}`);
    } else if (t === "item") {
      const it = gift(G);
      if (it) fx(G, ctx, "gift", 0, `🎁 هدية ${p.nm}: ${ITEMS[it][1]}`), (G.fx.it = it);
      else (pay(G, p.pid, 5), fx(G, ctx, "coin", 5, `🎁 حقيبة ${p.nm} مليانة: +${money(5)}`));
    } else event(G, ctx);
    endTurnSoon(G, ctx);
  }
  function boss(G, ctx) {
    const p = me(G),
      k = rnd(3);
    if (k === 0) {
      const v = lose(G, ctx, p.pid, 10);
      fx(G, ctx, "loss", v, `👹 الوحش أخذ من ${p.nm} ${money(-v)}`);
    } else if (k === 1) {
      G.pl.forEach((x) => lose(G, ctx, x.pid, 5));
      fx(G, ctx, "loss", -5, `👹 غضب الوحش: الكل يدفع ${money(5)}`);
      G.fx.x = "all";
    } else {
      const v = lose(G, ctx, p.pid, Math.floor(S(G).c / 2));
      fx(G, ctx, "loss", v, `👹 الوحش أخذ نص فلوس ${p.nm}: ${money(-v)}`);
    }
    G.fx.boss = 1;
  }
  function event(G, ctx) {
    const p = me(G),
      others = G.pl.filter((x) => x.pid !== p.pid);
    S(G).ev++;
    /* هدية، فلوس، خصم من الوحش، أو تغيير بالخريطة */
    const k = rnd(7);
    if (k > 4) return boss(G, ctx);
    const it = k === 4 && gift(G);
    if (it) {
      fx(G, ctx, "gift", 0, `🎁 مفاجأة ${p.nm}: ${ITEMS[it][1]}`);
      G.fx.it = it;
    } else if (k === 0) {
      G.pl.forEach((x) => pay(G, x.pid, 3));
      fx(G, ctx, "coin", 3, `🌧️ مطر فلوس: الكل +${money(3)}`);
      G.fx.x = "rain";
    } else if (k === 1 || k === 4) {
      pay(G, p.pid, 10);
      fx(G, ctx, "coin", 10, `💰 ${p.nm} لقى كنز: +${money(10)}`);
    } else if (k === 2) {
      moveStar(G);
      fx(G, ctx, "star", 0, "🌠 بائع النجوم غيّر مكانه!");
    } else {
      const o = others[rnd(others.length)],
        a = G.S[p.pid].n;
      G.S[p.pid].n = G.S[o.pid].n;
      G.S[o.pid].n = a;
      G.path = null;
      fx(G, ctx, "swap", 0, `🔄 تبديل أماكن: ${p.nm} و ${o.nm}`);
    }
  }
  const humans = (G) => G.pl.filter((p) => !p.bot);
  function eligible(G) {
    const pk = PACKS[G.pack] || PACKS.all;
    const ids = G.pack === "mine" ? G.list : pk[2] || MINI;
    const ok = (id) => N.games[id] && (id !== "arc" || humans(G).length >= 4) && (!N.prepLineup || N.prepLineup(id).st !== "lock");
    const E = ids.filter(ok);
    return E.length ? E : MINI.filter(ok);
  }
  function endTurn(G, ctx) {
    G.ti++;
    if (G.ti < G.pl.length) return startTurn(G, ctx);
    G.ti = 0;
    if (G.every && (G.round % G.every === 0 || G.round === G.rounds)) {
      const E = eligible(G);
      const fresh = E.filter((id) => !G.played.includes(id));
      const list = fresh.length ? fresh : E.filter((id) => id !== (G.mg || {}).id).concat(E.length === 1 ? E : []);
      if (list.length) {
        if (!fresh.length) G.played = [];
        const id = list[rnd(list.length)];
        G.played.push(id);
        /* عجلة اختيار اللعبة: 5 أسماء وتوقف على المختارة */
        const rest = E.filter((x) => x !== id).sort(() => Math.random() - 0.5).slice(0, 4);
        const opts = rest.concat(id).sort(() => Math.random() - 0.5);
        G.mg = { id, t: (N.games[id] || {}).title || id, n: (G.mg ? G.mg.n : 0) + 1, res: null, bot: 0, opts: opts.map((x) => (N.games[x] || {}).title || x), sel: opts.indexOf(id) };
        return phase(G, ctx, "roul", T_ROUL);
      }
    }
    nextRound(G, ctx);
  }
  function nextRound(G, ctx) {
    if (G.round >= G.rounds) return bonus(G, ctx);
    G.round++;
    if (G.rounds >= 10 && G.round === G.rounds - 4) {
      note(G, ctx, "🔥 آخر 5 جولات: الأزرق والأحمر يتضاعف");
      return phase(G, ctx, "five", T_FIVE);
    }
    if (G.round === G.rounds) {
      const o = order(G),
        a = G.S[o[0].pid],
        b = G.S[o[1].pid],
        ds = a.s - b.s;
      G.gap = leaderOf(G) ? `المتصدر ${o[0].nm}، والفرق بينه وبين ${o[1].nm} ${ds > 1 ? (ds === 2 ? "نجمتين" : ds + (ds < 11 ? " نجوم" : " نجمة")) : ds ? "نجمة وحدة" : money(a.c - b.c)}` : "ما فيه متصدر للحين، أي واحد يقدر يخطفها";
      return phase(G, ctx, "last", T_FIVE + 600);
    }
    startTurn(G, ctx);
  }
  /* نتيجة اللعبة المصغرة: كل مركز له جائزته، والمتعادلين نفس المركز. البوت ما يدخل اللعبة، ومركزه بالحظ (20% الأول).
     res: [اللاعب، الجائزة، المركز، رصيده قبل] مرتبة من الأول */
  function mgDone(G, vals, ctx) {
    ctx = ctx || N.ctx;
    const res = [];
    if (vals) {
      const val = (p) => +vals[p.t] || 0,
        H = humans(G).sort((a, b) => val(b) - val(a)),
        any = H.some((p) => val(p) !== 0);
      /* مجموعات المراكز: كل مجموعة لاعبين متعادلين */
      const rows = [];
      H.forEach((p, i) => (i && val(p) === val(H[i - 1]) ? rows[rows.length - 1].push(p) : rows.push([p])));
      G.pl.filter((p) => p.bot).forEach((p) => rows.splice(Math.random() < 0.2 ? 0 : 1 + rnd(rows.length), 0, [p]));
      let k = 0;
      rows.forEach((r) => {
        r.forEach((p) => {
          const b = G.S[p.pid].c,
            c = any || p.bot ? Math.max(1, Math.round(G.prize * SHARE[k])) : 0;
          if (c) pay(G, p.pid, c), (G.S[p.pid].mg += c);
          res.push([p.pid, c, k + 1, b]);
        });
        k += r.length;
      });
    }
    G.ph = "mgres";
    if (G.mg) G.mg.res = res;
    G.here = {};
    wait(G, ctx, "load", res.length ? T_LOAD : 3500);
  }
  /* كل الأجهزة رجعت للجزيرة؟ نبدأ التتويج عند الكل سوا */
  function here(G, ctx, pid) {
    if (G.ph !== "mgres" || G.sub !== "load" || !G.mg || !G.mg.res.length || G.here[pid]) return 0;
    G.here[pid] = 1;
    if (humans(G).every((p) => G.here[p.pid] || !ctx.online(p.pid))) wait(G, ctx, "show", T_MGRES);
    return true;
  }
  const order = (G) => G.pl.slice().sort((a, b) => G.S[b.pid].s - G.S[a.pid].s || G.S[b.pid].c - G.S[a.pid].c);
  /* نجوم إضافية: تنكشف وحدة وحدة، وتنحسب بعد الكشف */
  function bonus(G, ctx) {
    const keys = Object.keys(BONUS)
      .sort(() => Math.random() - 0.5)
      .slice(0, G.rounds >= 20 ? 3 : 2);
    G.bonus = keys.map((k) => {
      const top = Math.max(...G.pl.map((p) => G.S[p.pid][k]));
      return { k, pids: top > 0 ? G.pl.filter((p) => G.S[p.pid][k] === top).map((p) => p.pid) : [] };
    });
    phase(G, ctx, "bonus", T_BONUS * (keys.length + 1));
  }
  function finish(G, ctx) {
    if (G.ph === "bonus") G.bonus.forEach((b) => b.pids.forEach((pid) => G.S[pid].s++));
    G.ph = "over";
    G.sub = "over";
    const o = order(G),
      top = G.S[o[0].pid];
    G.win = o.filter((p) => G.S[p.pid].s === top.s && G.S[p.pid].c === top.c).map((p) => p.pid);
    /* لو البوت طلع الأول: نقاط الفوز بالمسابقة تروح لأفضل لاعب حقيقي */
    const H = o.filter((p) => !p.bot),
      eq = (a, b) => G.S[a.pid].s === G.S[b.pid].s && G.S[a.pid].c === G.S[b.pid].c;
    H.filter((p) => eq(p, H[0])).forEach((p) => {
      const pid = p.pid;
      ctx.add(p.t, WIN_PTS, "رحلة النجوم: المركز الأول", `star:${G.gid}:${pid}`);
    });
    /* مكافأة كل لاعب بالمسابقة (نفس حساب المنصة) */
    try {
      const pv = N.gainPreview && N.gainPreview("star", mod.standing(G));
      G.prz = {};
      if (pv) humans(G).forEach((p) => (G.prz[p.pid] = pv[p.t] || 0));
    } catch (e) {
      G.prz = {};
    }
    ctx.log(`⭐ رحلة النجوم: ${G.win.length > 1 ? "تعادل" : "فاز " + o[0].nm} (${top.s} نجمة)`, "sys");
  }
  /* قرعة الترتيب: كل واحد يضرب المكعب (أرقام ما تتكرر) */
  function drawNum(G) {
    const used = Object.values(G.ord);
    const free = [1, 2, 3, 4, 5, 6, 7, 8, 9, 10].filter((n) => !used.includes(n));
    return free[rnd(free.length)];
  }
  function hitBlock(G, ctx, pid) {
    if (G.ph !== "order" || G.sub !== "order" || G.ord[pid] != null) return 0;
    G.ord[pid] = drawNum(G);
    if (G.pl.every((p) => G.ord[p.pid] != null)) wait(G, ctx, "sorted", T_SHOW);
    return true;
  }
  function advance(G, ctx) {
    if (G.ph === "ready" || G.ph === "over") return false;
    const now = ctx.now();
    if (now < G.until) return false;
    if (G.ph === "order") {
      if (G.sub === "order") G.pl.forEach((p) => hitBlock(G, ctx, p.pid));
      else {
        G.pl.sort((a, b) => G.ord[b.pid] - G.ord[a.pid]);
        note(G, ctx, `🎲 الترتيب: ${G.pl.map((p) => p.nm).join(" ← ")}`);
        G.pl.forEach((p) => pay(G, p.pid, COINS0));
        moveStar(G);
        phase(G, ctx, "intro", T_INTRO);
      }
      return true;
    }
    if (G.ph === "intro" || G.ph === "five" || G.ph === "last") return startTurn(G, ctx), true;
    if (G.ph === "bonus") return finish(G, ctx), true;
    if (G.ph === "roul") {
      phase(G, ctx, "mg", 60000);
      if (window.TFM_STAR && window.TFM_STAR.launch) {
        const id = G.mg.id;
        setTimeout(() => window.TFM_STAR.launch(G, id), 0);
      } else mgDone(G, null, ctx);
      return true;
    }
    if (G.ph === "mg") return mgDone(G, null, ctx), true;
    if (G.ph === "mgres") return G.sub === "load" && G.mg && G.mg.res.length ? wait(G, ctx, "show", T_MGRES) : nextRound(G, ctx), true;
    const bot = me(G).bot;
    if (G.sub === "roll") return bot && botPrep(G, ctx), roll(G, ctx), true;
    if (G.sub === "dice") return walk(G, ctx), true;
    if (G.sub === "move") return afterMove(G, ctx);
    if (G.sub === "fork") return walk(G, ctx, bot ? botFork(G) : NODES[S(G).n].next[0]), true;
    if (G.sub === "vs") return vsEnd(G, ctx), true;
    if (G.sub === "vsr") return tile(G, ctx), true;
    if (G.sub === "star") return buy(G, ctx, !!bot), true;
    if (G.sub === "shop") return shop(G, ctx, bot ? botShop(G) : null), true;
    if (G.sub === "got") return G.left > 0 ? walk(G, ctx) : endTurn(G, ctx), true;
    if (G.sub === "event") return endTurn(G, ctx), true;
    return false;
  }
  /* ---- البوت ---- */
  const botFork = (G) =>
    NODES[S(G).n].next
      .slice()
      .sort((a, b) => (a === G.star ? -1 : steps(a)[G.star]) - (b === G.star ? -1 : steps(b)[G.star]))[0];
  function botPrep(G, ctx) {
    const q = S(G);
    const k = q.items.find((x) => x !== "shield" && (x !== "portal" || q.c >= G.price));
    const ld = leaderOf(G),
      o = G.pl.filter((p) => p !== me(G) && G.S[p.pid].c > 0).sort((a, b) => (b.pid === q.foe) - (a.pid === q.foe) || (b.pid === ld) - (a.pid === ld) || G.S[b.pid].c - G.S[a.pid].c)[0];
    if (k && Math.random() < 0.7) useItem(G, ctx, k, o && o.pid);
  }
  function botShop(G) {
    const q = S(G);
    const can = Object.keys(ITEMS).filter((k) => k !== "portal" && ITEMS[k][3] <= q.c - (q.c >= G.price ? G.price : 0));
    return can.length && Math.random() < 0.6 ? can[rnd(can.length)] : null;
  }
  function useItem(G, ctx, k, to) {
    const q = S(G),
      i = q.items.indexOf(k);
    if (G.used || i < 0 || k === "shield" || !ITEMS[k]) return 0;
    const vic = k === "glove" && to && to !== me(G).pid && by(G, to);
    if (k === "glove" && !vic) return 0;
    q.items.splice(i, 1);
    G.used = 1;
    if (k === "boots") G.boost = 5;
    else if (k === "glove") {
      const v = take(G, ctx, vic.pid, me(G).pid, GLOVE);
      fx(G, ctx, "coin", v, `🧤 ${me(G).nm} سرق ${money(v)} من ${vic.nm}`);
      G.fx.from = vic.pid;
      call(G, "steal", me(G).pid, v ? `${me(G).nm} سرق ${money(v)} من ${vic.nm}` : `درع ${vic.nm} صدّ السرقة!`);
      G.call.at = ctx.now();
      return true;
    } else if (k === "two") G.two = 1;
    else {
      const before = NODES.findIndex((n) => n.next.includes(G.star));
      q.n = before;
      G.path = null;
    }
    note(G, ctx, `${ITEMS[k][0]} ${me(G).nm} استخدم ${ITEMS[k][1]}`);
    return true;
  }
  function buy(G, ctx, yes) {
    const p = me(G),
      q = S(G);
    if (yes && q.c >= G.price) {
      pay(G, p.pid, -G.price);
      q.s++;
      G.got = { from: G.star };
      moveStar(G);
      fx(G, ctx, "star", 1, `⭐ ${p.nm} اشترى نجمة! والبائع انتقل`);
      wait(G, ctx, "got", T_GOT);
    } else resume(G, ctx);
  }
  function shop(G, ctx, k) {
    const p = me(G),
      q = S(G),
      it = k && ITEMS[k];
    if (it && q.c >= it[3] && q.items.length < 2) {
      pay(G, p.pid, -it[3]);
      q.items.push(k);
      fx(G, ctx, "shop", -it[3], `🛒 ${p.nm} اشترى ${it[1]}`);
    }
    resume(G, ctx);
  }
  function newGame(G) {
    Object.assign(G, { ph: "ready", sub: "", gid: N.rid(6), pl: [], S: {}, ord: {}, bonus: null, round: 1, ld: "", call: null, vs: null, gap: "", ti: 0, star: SPOTS[rnd(SPOTS.length)], feed: [], note: null, fx: null, fxi: 0, mg: null, played: [], win: null, dice: null, path: null, at: 0, until: 0 });
  }

  const mod = {
    id: "star",
    title: "رحلة النجوم",
    skin: "gx-fire",
    preload: () => load3d().catch(() => {}),
    how: "خريطة وحدة: قرعة، نرد، ولعبة مصغرة بعد كل جولة. اجمع الفلوس واشتر النجوم من البائع المتجول. <b>أكثر نجوم يفوز</b>، والفلوس تكسر التعادل.",
    defaults: () => ({ rounds: 10, price: 10, prize: 10, every: 1, pack: "all", list: [] }),
    check(ctx) {
      const n = roster(ctx).length;
      return n < 2 ? "تحتاج لاعبين اثنين على الأقل" : n > 6 ? "تنلعب حتى 6 لاعبين" : "";
    },
    live: (G) => humans(G).reduce((o, p) => ((o[p.t] = [G.S[p.pid].s * 1000 + G.S[p.pid].c, `⭐${G.S[p.pid].s} ${money(G.S[p.pid].c)}`]), o), {}),
    standing: (G) => humans(G).reduce((o, p) => ((o[p.t] = G.S[p.pid].s * 1000 + G.S[p.pid].c), o), {}),
    mgDone,
    init(ctx, o) {
      o = o || {};
      const pick = (v, L2, d) => (v != null && L2.includes(+v) ? +v : d);
      const G = { rounds: pick(o.rounds, [5, 10, 15, 20], 10), price: pick(o.price, [10, 20, 30], 10), prize: pick(o.prize, [5, 10, 20], 10), every: pick(o.every, [0, 1, 2], 1), pack: PACKS[o.pack] ? o.pack : "all", list: Array.isArray(o.list) ? o.list.filter((id) => MINI.includes(id)) : [] };
      newGame(G);
      return G;
    },
    view(G, who, ctx) {
      const list = G.ph === "ready" ? roster(ctx) : G.pl;
      const v = { ph: G.ph, sub: G.sub, gid: G.gid, round: G.round, rounds: G.rounds, price: G.price, prize: G.prize, x2: lastFive(G), ord: G.ord, bonus: G.bonus, every: G.every, star: G.star, at: G.at, until: G.until, ti: G.ti, dice: G.dice, path: G.path, left: G.left, two: G.two, boost: G.boost, used: G.used, note: G.note, fx: G.fx, feed: G.feed, mg: G.mg, win: G.win, call: G.call, gap: G.gap, ld: G.ph === "turn" || G.ph === "last" || G.ph === "roul" || G.ph === "five" ? leaderOf(G) : "", vs: G.vs && (G.sub === "vs" || G.sub === "vsr") ? Object.assign({}, G.vs, G.sub === "vs" ? { r: Object.fromEntries(Object.entries(G.vs.r).filter(([k]) => !by(G, k).bot).map(([k, x]) => [k, x < 0 ? -1 : 1])) } : {}) : null, prz: G.ph === "over" ? G.prz : null, got: G.sub === "got" ? G.got : null };
      v.ps = list.map((p, i) => {
        const q = G.S[p.pid];
        return { pid: p.pid, t: p.t, nm: p.nm, av: p.av, bot: p.bot || 0, col: p.col != null ? p.col : i, i, n: q ? q.n : 0, c: q ? q.c : 0, s: q ? q.s : 0, foe: q ? q.foe || "" : "", items: q ? q.items : [] };
      });
      if (who.role === "host") {
        /* جاهزية البداية تمشي تلقائي (مهم للهوست اللاعب)، وبعدها الدور يتحكم فيه اللاعبين */
        v.hold = G.ph === "ready" ? 0 : 1;
        v.status = list.map((p) => {
          const q = G.S[p.pid];
          return { pid: p.pid, sd: p.t, r: "", x: q ? `⭐${q.s} ${money(q.c)}` : "جاهز", ok: true, now: false };
        });
        v.ctl = G.ph === "ready" ? [{ c: "start", t: "▶ ابدأ الرحلة" }] : G.ph === "turn" ? [{ c: "skip", t: "⏭ تمرير الدور", ghost: true }, { c: "end", t: "⏹ إنهاء الرحلة", ghost: true }] : [];
      }
      return v;
    },
    act(G, who, a, d, ctx) {
      if (a === "block") return hitBlock(G, ctx, who.pid);
      if (a === "here") return here(G, ctx, who.pid);
      if (a === "hit") return G.ph === "turn" ? vsHit(G, ctx, who.pid, d) : 0;
      if (G.ph !== "turn" || !me(G) || who.pid !== me(G).pid) return 0;
      const q = S(G);
      if (a === "roll") return roll(G, ctx);
      if (a === "use" && G.sub === "roll") return useItem(G, ctx, d && d.k, d && d.pid);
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
        if (R.length < 2 || R.length > 6) return "تنلعب من 2 إلى 6 لاعبين (وأقل من 4 يكملهم بوت)";
        for (let k = 1; R.length < 4; k++) R.push({ pid: "bot" + k, t: "bot" + k, nm: "بوت " + k, av: "", bot: 1 });
        R.forEach((p, i) => (p.col = i));
        G.pl = R;
        R.forEach((p) => (G.S[p.pid] = { n: 0, c: 0, s: 0, items: [], mg: 0, max: 0, ev: 0, foe: "" }));
        G.ph = "order";
        G.ord = {};
        wait(G, ctx, "order", T_ORDER);
        G.pl.filter((p) => p.bot).forEach((p) => hitBlock(G, ctx, p.pid));
        ctx.log("⭐ رحلة النجوم: قرعة الترتيب", "sys");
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
      v && v.ph != null && paint(v);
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
  const COL = ["#2f86ff", "#31c54a", "#ffc928", "#f04444", "#35e4ea", "#ff7ac8"];
  const paint = (v) => v.ps && window.TFM_PAL.fill(v.ps.map((p) => p.pid)).forEach((c, k) => (COL[v.ps[k].col] = c));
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
    return `<div class="frx stj"><div class="stj-stage" data-fr="stage"><canvas class="stj-cv" aria-label="خريطة رحلة النجوم"></canvas><div class="stj-vig"></div>
<div class="stj-ps" data-fr="ps"></div><div class="stj-round" data-fr="round"></div>
<button type="button" class="stj-map" data-a="map" aria-pressed="false" aria-label="الخريطة كاملة">${IC.map}</button>
<div class="stj-feed" data-fr="feed"></div><div class="stj-turn" data-fr="turn" aria-live="polite"></div>
<div class="stj-banner" data-fr="banner" aria-live="polite"></div>
<div class="stj-res" data-fr="res" dir="ltr"></div>
<div class="stj-panel" data-fr="panel"></div>
<div class="stj-vs" data-fr="vs"></div><div class="stj-call" data-fr="call" aria-live="assertive"></div>
<div class="stj-load" data-fr="load"><div><i></i><b>جاري بناء الجزيرة…</b></div></div></div></div>`;
  }
  /* أيقونات مرسومة بدل الإيموجي */
  const IC = {
    star: '<svg viewBox="0 0 24 24"><path d="M12 1.800l3.100 6.500 7.100.9-5.200 4.900 1.300 7.100L12 17.700l-6.300 3.500L7 14.100 1.800 9.200l7.100-.9z" fill="#ffc928" stroke="#a85a00" stroke-width="1.400" stroke-linejoin="round"/></svg>',
    coin: '<svg viewBox="0 0 24 24"><circle cx="12" cy="12" r="10" fill="#ffc21c" stroke="#a85a00" stroke-width="1.400"/><circle cx="12" cy="12" r="6.800" fill="none" stroke="#fff3b0" stroke-width="1.300"/><path d="M14.800 9.300c-.6-1-1.600-1.300-2.800-1.300-1.500 0-2.600.7-2.600 1.900 0 2.700 5.300 1.300 5.300 4.100 0 1.300-1.200 2-2.700 2-1.300 0-2.400-.5-2.900-1.500M12 6.600v10.800" fill="none" stroke="#8a4700" stroke-width="1.500" stroke-linecap="round"/></svg>',
    map: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linejoin="round"><path d="M3 6l6-2.500 6 2.500 6-2.500V18l-6 2.500L9 18l-6 2.500zM9 3.500V18M15 6v14.500"/></svg>',
    die: '<svg viewBox="0 0 24 24"><rect x="2.500" y="2.500" width="19" height="19" rx="5" fill="#fff" stroke="#7a3d00" stroke-width="1.500"/><g fill="#7a1fb0"><circle cx="8" cy="8" r="1.900"/><circle cx="16" cy="8" r="1.900"/><circle cx="12" cy="12" r="1.900"/><circle cx="8" cy="16" r="1.900"/><circle cx="16" cy="16" r="1.900"/></g></svg>',
    bot: '<svg viewBox="0 0 24 24" fill="none" stroke="#fff" stroke-width="2" stroke-linecap="round"><rect x="4" y="8" width="16" height="11" rx="4"/><path d="M12 8V4.500M9 13v1M15 13v1"/><circle cx="12" cy="3.600" r="1.200" fill="#fff"/></svg>',
  };
  /* رسمة كل أداة بالمتجر */
  const ITIC = {
    boots: '<svg viewBox="0 0 64 64"><path d="M20 8h17c2 0 3 1 3 3v18c0 4 3 6 8 7 7 2 11 6 11 12v4H18z" fill="#ff5a3c" stroke="#5a1408" stroke-width="3" stroke-linejoin="round"/><path d="M17 50h43v4c0 2-2 4-4 4H21c-2 0-4-2-4-4z" fill="#fff" stroke="#5a1408" stroke-width="3"/><path d="M20 16h20M36 30l-6 5M41 35l-5 5" stroke="#ffe08a" stroke-width="4" stroke-linecap="round"/><path d="M3 22h10M1 32h12M5 42h9" stroke="#ffd23a" stroke-width="4" stroke-linecap="round"/></svg>',
    two: '<svg viewBox="0 0 64 64"><g stroke="#3a1470" stroke-width="3" stroke-linejoin="round"><rect x="5" y="22" width="34" height="34" rx="8" fill="#ffd23a" transform="rotate(-10 22 39)"/><rect x="28" y="7" width="31" height="31" rx="8" fill="#fff" transform="rotate(12 43 22)"/></g><g fill="#6a1aa8"><circle cx="14" cy="33" r="3.600"/><circle cx="22" cy="39" r="3.600"/><circle cx="30" cy="45" r="3.600"/><circle cx="38" cy="14" r="3.300"/><circle cx="50" cy="17" r="3.300"/><circle cx="36" cy="27" r="3.300"/><circle cx="48" cy="30" r="3.300"/></g></svg>',
    shield: '<svg viewBox="0 0 64 64"><path d="M32 5c8 6 16 8 25 8 0 24-6 38-25 46C13 51 7 37 7 13c9 0 17-2 25-8z" fill="#fff" stroke="#0a2a68" stroke-width="3" stroke-linejoin="round"/><path d="M32 12c6 4 12 6 18 6-1 18-5 27-18 34z" fill="#1a62e0"/><path d="M32 12c-6 4-12 6-18 6 1 18 5 27 18 34z" fill="#4aa2ff"/><path d="M32 21l3.500 7 7.500 1-5.500 5.300 1.400 7.700L32 38.300 25.100 42l1.400-7.700L21 29l7.500-1z" fill="#ffd23a" stroke="#8a4a00" stroke-width="1.500"/></svg>',
    glove: '<svg viewBox="0 0 64 64"><path d="M16 30V17c0-5 7-5 7 0V12c0-5 7-5 7 0v-1c0-5 8-5 8 0v4c0-5 7-5 7 0v20l3-5c3-5 9-2 7 3l-8 16c-2 4-6 6-11 6h-9c-7 0-11-5-11-12z" fill="#fff" stroke="#2a1050" stroke-width="3" stroke-linejoin="round"/><path d="M23 17v12M30 12v16M38 13v15" stroke="#2a1050" stroke-width="2.500" stroke-linecap="round"/><rect x="17" y="49" width="29" height="10" rx="4" fill="#8a3cf0" stroke="#2a1050" stroke-width="3"/><circle cx="31" cy="39" r="8.500" fill="#ffc21c" stroke="#8a4a00" stroke-width="2.500"/><path d="M31 34v10M28.500 36.500h4c2 0 2 2.500 0 2.500h-3c-2 0-2 2.500 0 2.500h4" stroke="#8a4a00" stroke-width="1.600" fill="none" stroke-linecap="round"/></svg>',
    portal: '<svg viewBox="0 0 64 64"><ellipse cx="32" cy="33" rx="22" ry="27" fill="#2a0a5a" stroke="#c08aff" stroke-width="5"/><path d="M32 14c13 0 15 12 13 20s-9 13-16 10-8-13-2-17 13 1 10 7" fill="none" stroke="#8ae8ff" stroke-width="4.500" stroke-linecap="round"/><path d="M50 4l2.300 5 5.400.7-4 3.700 1 5.400-4.700-2.700-4.800 2.700 1-5.400-4-3.700 5.500-.7z" fill="#ffd23a" stroke="#8a4a00" stroke-width="1.300"/></svg>',
  };
  const avOf = (p) => (p.bot ? `<span class="stj-av">${IC.bot}</span>` : `<span class="stj-av"><img src="${p.av ? "img/ui/av_" + String(p.av).replace(/[^a-z]/g, "") + ".webp" : "img/ui/av_blue.webp"}" alt=""></span>`);
  const nmOf = (v, pid) => (v.ps.find((p) => p.pid === pid) || {}).nm || "";
  const places = (v) => {
    const L2 = v.ps.slice().sort((a, b) => b.s - a.s || b.c - a.c);
    return v.ps.map((p) => 1 + L2.findIndex((q) => q.s === p.s && q.c === p.c));
  };
  function hud(el) {
    const st = el._st,
      v = st.v,
      api = st.api,
      act = v.ps[v.ti],
      mine = v.ps.find((p) => p.pid === api.me),
      my = act && act.pid === api.me && v.ph === "turn";
    const stg = el.querySelector(".stj-stage"),
      cls = "stj-stage ph-" + v.ph + " sb-" + (v.sub || "x") + (my ? " mine" : "");
    if (stg._c !== cls) (stg._c = cls), (stg.className = cls);
    set(el, "round", v.ph === "ready" || v.ph === "over" ? "" : v.ph === "order" ? "<b>قرعة الترتيب</b>" : `<small>الجولة</small><b>${Math.min(v.round, v.rounds)}<i>/${v.rounds}</i></b>${v.x2 ? "<em>×2</em>" : ""}`);
    const pl = places(v),
      live = !["ready", "order"].includes(v.ph);
    const show = v.ph === "mgres" && v.mg && v.mg.res;
    set(el, "ps", v.ph === "ready" || v.ph === "over" || (v.ph === "mgres" && v.sub === "show") ? "" : v.ps.map((p, k) => `<div class="stj-p${v.ph === "turn" && p.i === v.ti ? " now" : ""}${p.pid === api.me ? " me" : ""} r${live ? pl[k] : 0}" style="--tc:${COL[p.col]}">${avOf(p)}<div class="stj-in"><b>${esc(p.nm)}</b><p><span>${IC.star}<u>${p.s}</u></span><span class="c">${IC.coin}<u data-c="${p.pid}">${money(show ? (v.mg.res.find((r) => r[0] === p.pid) || [0, 0, 0, p.c])[3] : p.c)}</u></span></p></div>${live ? `<i>${pl[k]}</i>` : ""}${p.items.length ? `<small>${p.items.map((x) => `<s>${ITIC[x]}</s>`).join("")}</small>` : ""}</div>`).join(""));
    set(el, "feed", ["turn", "intro", "five", "last"].includes(v.ph) ? (v.feed || []).slice(-2).map((x) => `<div>${esc(x)}</div>`).join("") : "");
    /* لافتة بداية الدور */
    set(el, "turn", v.ph === "turn" && v.sub === "roll" && act && !v.used ? `<div style="--tc:${COL[act.col]}">${avOf(act)}<b>${my ? "دورك!" : "دور " + esc(act.nm)}</b></div>` : "");
    let ban = "",
      pan = "";
    if (v.ph === "ready") ban = "<strong>لحظات ونبدأ…</strong>";
    else if (v.ph === "order") {
      ban = `<span>${v.sub === "sorted" ? "الأعلى يبدأ: " + v.ps.slice().sort((a, b) => v.ord[b.pid] - v.ord[a.pid]).map((p) => esc(p.nm)).join(" ← ") : "الأعلى رقمًا يلعب أول"}</span>`;
      pan = mine && !api.ro && v.ord[api.me] == null ? `<button type="button" class="stj-btn stj-go" data-a="block">${IC.die} اضرب مكعبك</button>` : v.sub === "sorted" ? "" : `<p>ننتظر الباقين…</p>`;
    } else if (v.ph === "intro") ban = `<strong>⭐ رحلة النجوم</strong><span>كل لاعب أخذ <b>${money(COINS0)}</b><br>النجمة بـ <b>${money(v.price)}</b> · الفائز باللعبة المصغرة <b>+${money(v.prize)}</b><br>أكثر نجوم بعد ${v.rounds} جولات يفوز.</span>`;
    else if (v.ph === "five") ban = `<strong>🔥 آخر 5 جولات!</strong><span>الخانة الزرقاء والحمراء صارت <b>${money(6)}</b></span>`;
    else if (v.ph === "last") ban = `<strong>🔥 الجولة الأخيرة!</strong><span>${esc(v.gap || "")}</span>`;
    else if (v.ph === "mg") ban = `<strong>🎮 ${esc(v.mg.t)}</strong><span>الفائز +${money(v.prize)}</span>`;
    else if (v.ph === "mgres") ban = !v.mg.res || !v.mg.res.length ? "<strong>انلغت اللعبة</strong><span>ما فيه مكافآت هالمرة</span>" : `<strong>نتيجة ${esc(v.mg.t)}</strong>`;
    else if (v.ph === "over") ban = "<strong>نهاية رحلة النجوم</strong>";
    else if (v.ph === "turn" && act) {
      const who = my ? "دورك" : `<b style="color:${COL[act.col]}">${esc(act.nm)}</b>`;
      const can = mine && my && !api.ro;
      if (v.sub === "roll") {
        const items = act.items.filter((k) => k !== "shield");
        pan = can && st.aim && items.includes("glove") && !v.used
          ? `<div class="stj-ask">${ITIC.glove}<b>تسرق من مين؟</b><div class="stj-row stj-who">${v.ps.filter((p) => p.pid !== act.pid).map((p) => `<button type="button" class="stj-btn" style="--tc:${COL[p.col]}" data-a="aim" data-p="${p.pid}"${p.c ? "" : " disabled"}>${avOf(p)}<b>${esc(p.nm)}</b><small>${money(p.c)}</small></button>`).join("")}</div><button type="button" class="stj-btn stj-no" data-a="aimx">رجوع</button></div>`
          : can
          ? `<button type="button" class="stj-btn stj-go" data-a="roll">${IC.die} ارمِ النرد${v.two ? " (مكعبين)" : ""}${v.boost ? " +5" : ""}</button>${!v.used && items.length ? `<div class="stj-row">${[...new Set(items)].map((k) => `<button type="button" class="stj-btn" data-a="use" data-k="${k}">${ITIC[k]} ${ITEMS[k][1]}</button>`).join("")}</div>` : ""}`
          : "";
      } else if (v.sub === "fork") {
        const nx = NODES[act.n].next;
        pan = can ? `<p>وين تبي تروح؟ باقي <b>${v.left}</b></p><div class="stj-row">${nx.map((n, k) => `<button type="button" class="stj-btn ${k ? "stj-alt" : "stj-go"}" data-a="fork" data-n="${n}">${k ? "🌉 " + (NODES[act.n].br1 || "الجسر") : "➡️ الطريق الرئيسي"}</button>`).join("")}</div>` : `<p>${who} · يختار الطريق…</p>`;
      } else if (v.sub === "star") {
        const poor = act.c < v.price;
        pan = can
          ? `<div class="stj-ask">${IC.star}<b>تشتري النجمة بـ ${money(v.price)}؟</b>${poor ? `<small>رصيدك ${money(act.c)} · ناقصك ${money(v.price - act.c)}</small>` : ""}<div class="stj-row"><button type="button" class="stj-btn stj-go" data-a="buy" data-y="1"${poor ? " disabled" : ""}>نعم</button><button type="button" class="stj-btn stj-no" data-a="buy" data-y="0">لا</button></div></div>`
          : `<p>${who} · ${poor ? "ما يكفي فلوسه للنجمة" : "عند بائع النجوم"}</p>`;
      }
      else if (v.sub === "shop") {
        const full = act.items.length > 1;
        pan = can
          ? `<div class="stj-store"><header><b>المتجر</b><span>${IC.coin}${money(act.c)}</span></header>${full ? "<small>معك أداتين، استخدم وحدة عشان تشتري غيرها</small>" : ""}<div class="stj-goods">${Object.entries(ITEMS)
              .map(([k, it]) => `<button type="button" data-a="shop" data-k="${k}"${full || act.c < it[3] ? " disabled" : ""}><i>${ITIC[k]}</i><b>${it[1]}</b><small>${it[2]}</small><u>${IC.coin}${money(it[3])}</u></button>`)
              .join("")}</div><button type="button" class="stj-btn stj-no" data-a="shop">خروج بدون شراء</button></div>`
          : `<p>${who} · يتسوق بالمتجر</p>`;
      }
      else if (v.sub === "event" && v.fx && v.fx.tx) {
        /* وش طلع لك: بطاقة وحدة واضحة */
        const f = v.fx,
          up = f.v > 0 || f.k === "gift" || f.k === "star";
        pan = `<div class="stj-hap ${f.k === "loss" ? "bad" : up ? "good" : ""}">${f.it ? `<i>${ITIC[f.it]}</i>` : f.k === "coin" || f.k === "loss" ? IC.coin : f.k === "star" ? IC.star : ""}<div><b>${esc(f.tx)}</b>${f.it ? `<small>${ITEMS[f.it][2]}</small>` : ""}</div></div>`;
      }
    }
    if (v.ph !== "roul" && v.ph !== "bonus") set(el, "banner", ban);
    set(el, "panel", pan);
    vsUI(el);
    board(el);
    /* رجعنا للجزيرة: نبلغ الهوست إننا جاهزين للتتويج */
    if (v.ph === "mgres" && v.sub === "load" && st.ready && mine && !api.view && st.hereK !== v.at) (st.hereK = v.at), api.send("here");
  }
  /* بطاقات المراكز تحت المنصة، بنفس ترتيب الوقوف: الثاني، الأول، الثالث، الرابع */
  const rowsOf = (v) =>
    v.ph === "mgres"
      ? v.mg && v.mg.res && v.sub === "show" ? v.mg.res.map(([pid, c, k, b]) => ({ p: v.ps.find((x) => x.pid === pid), k, c, b })).filter((r) => r.p) : []
      : v.ph === "over"
        ? v.ps.slice().sort((a, b) => b.s - a.s || b.c - a.c).map((p, i, L2) => ({ p, k: 1 + L2.findIndex((q) => q.s === p.s && q.c === p.c), z: (v.prz || {})[p.pid] }))
        : [];
  /* شاشة المواجهة: وجهين وإشارة بالنص. الضغط من أي مكان بالشاشة أو المسافة */
  const sec = (x) => "\u2066" + (x / 1000).toFixed(3) + "\u2069 ث";
  function vsUI(el) {
    const st = el._st,
      v = st.v,
      X = v.vs;
    if (!X) return set(el, "vs", "");
    const A = v.ps.find((p) => p.pid === X.a),
      B = v.ps.find((p) => p.pid === X.b),
      done = v.sub === "vsr",
      mine = !st.api.view && (st.api.me === X.a || st.api.me === X.b),
      sent = mine && (X.r[st.api.me] != null || st.vsSent === v.at),
      side = (p) => {
        const r = X.r[p.pid];
        return `<div class="${done ? (X.w === p.pid ? "win" : X.w ? "lose" : "") : ""}" style="--tc:${COL[p.col]}">${v.ld === p.pid ? "<s>👑</s>" : ""}${avOf(p)}<b>${esc(p.nm)}</b><u>${done ? (r == null ? "ما ضغط" : r < 0 ? "ضغط بدري!" : sec(r)) : r != null || (p.pid === st.api.me && sent) ? "ضغط ✓" : ""}</u>${done && X.w && X.got ? `<em>${X.w === p.pid ? "+" : "−"}${money(X.got)}</em>` : ""}</div>`;
      };
    const e = set(
      el,
      "vs",
      `<header><b>${done ? (X.w ? esc((X.w === X.a ? A : B).nm) + " أسرع!" : "تعادل!") : "مواجهة: أسرع يد"}</b><span>${X.why === "foe" ? "<i>ثأر ×2</i>" : X.why === "lead" ? "<i>ضد المتصدر ×2</i>" : ""}${done && X.w && !X.got ? "الخسران ما طلع منه شيء" : "على " + money(X.v)}</span></header><section>${side(A)}<button type="button" data-a="hit"${mine && !done && !sent ? "" : " disabled"}><b></b></button>${side(B)}</section>`,
    );
    if (e) e.classList.toggle("me", mine && !done && !sent);
    st.vsS = "";
  }
  /* الإشارة تتبدل بوقت الهوست: انتظر ← استعد (أحمر) ← اضغط (أخضر) */
  function vsTick(el, now) {
    const st = el._st,
      v = st.v,
      X = v.vs,
      e = X && el.querySelector('[data-fr="vs"]');
    if (!e) return;
    const t = now - v.at,
      s = v.sub === "vsr" ? "end" : t < 2600 ? "in" : t < X.go ? "red" : "go";
    if (st.vsS === s) return;
    st.vsS = s;
    if (s === "go" && st.vsAt !== v.at) (st.vsAt = v.at), (st.goT = performance.now());
    ["in", "red", "go", "end"].forEach((k) => e.classList.toggle("s-" + k, k === s));
    const b = e.querySelector("button b");
    if (b) b.textContent = { in: "VS", red: "استعد…", go: "اضغط!", end: X.w ? "⚡" : "=" }[s];
    if (st.vsK !== v.at + s) (st.vsK = v.at + s), ui(st.api, { in: "suspense", red: "lock", go: "start", end: X.w ? "success" : "no" }[s]);
  }
  function vsPress(el) {
    const st = el._st,
      v = st.v,
      X = v && v.vs;
    if (!X || v.sub !== "vs" || st.api.view || (st.api.me !== X.a && st.api.me !== X.b) || st.vsSent === v.at || X.r[st.api.me] != null) return false;
    /* الإشارة من الوقت نفسه، مو من آخر رسمة، عشان ما تضيع ولا لمسة */
    const t = st.api.now() - v.at,
      seen = st.vsAt === v.at;
    if (t < 2600 && !seen) return true;
    st.vsSent = v.at;
    st.api.send("hit", seen ? { ms: Math.max(1, Math.round(performance.now() - st.goT)) } : { e: 1 });
    vsUI(el);
    return true;
  }
  function board(el) {
    const st = el._st,
      v = st.v,
      R = rowsOf(v);
    const plain = (x) => "\u2066$" + Math.round(x).toLocaleString("en-US") + "\u2069";
    const e = set(el, "res", R.length ? [1, 0, 2, 3].filter((i) => R[i]).map((i) => { const r = R[i]; return `<div class="k${r.k}" data-i="${i}" style="--tc:${COL[r.p.col]}"><em>${r.k}</em>${avOf(r.p)}<b dir="auto">${esc(r.p.nm)}</b>${v.ph === "over" ? `<span>${IC.star}<u>${r.p.s}</u> ${IC.coin}<u>${money(r.p.c)}</u></span>${r.z ? `<strong><small dir="rtl">المكافأة</small> +${plain(r.z)}</strong>` : ""}` : `<strong>+${money(r.c)}</strong><span>${IC.coin}<u data-n="${i}">${money(r.b)}</u></span>`}</div>`; }).join("") : "");
    if (e && !R.length) st.revN = -1;
  }
  function bind(el) {
    const st = el._st;
    /* المواجهة: أول لمسة تنحسب، ما ننتظر رفع الإصبع */
    el.addEventListener("pointerdown", (e) => {
      if (e.target.closest(".stj-stage") && vsPress(el)) e.stopPropagation(), e.preventDefault();
    }, true);
    const kd = (e) => {
      if (!el.isConnected) return document.removeEventListener("keydown", kd);
      if ((e.code === "Space" || e.code === "Enter") && !e.repeat && !/^(INPUT|TEXTAREA)$/.test(e.target.tagName) && vsPress(el)) e.preventDefault();
    };
    document.addEventListener("keydown", kd);
    el.addEventListener("click", (e) => {
      const b = e.target.closest("[data-a]");
      if (!b) return;
      const a = b.dataset.a;
      if (a === "hit") return;
      if (a === "aimx" || (a === "use" && b.dataset.k === "glove")) {
        st.aim = a === "use";
        return hud(el);
      }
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
      else if (a === "aim") (st.aim = 0), st.api.send("use", { k: "glove", pid: b.dataset.p });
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
    return window.STAR3D.load();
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
      const kit = await load3d();
      /* خط الأرقام لازم يكون جاهز قبل ما نرسمها على المكعب */
      try {
        await Promise.race([document.fonts.load("400 60px Lalezar", "0123456789+"), new Promise((r) => setTimeout(r, 1500))]);
      } catch (e) {}
      if (st.dead || !el.isConnected) return;
      st.g3 = window.STAR3D.create(window.THREE, el.querySelector(".stj-cv"), SIM, kit);
      /* أول رسمة قبل ما نشيل شاشة التحميل */
      frame(el, 0.016);
      ld.hidden = true;
    } catch (e) {
      console.warn("star3d", e);
      /* لو الرسم ما اشتغل، اللعب يكمل بالأزرار والقوائم */
      ld.innerHTML = "<b>⚠️ جهازك ما يدعم الرسم ثلاثي الأبعاد · تقدر تكمل بالأزرار</b>";
    }
    st.ready = 1;
    hud(el);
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
  const ui = (api, k) => {
    if (api.view) return;
    try {
      window.TFH_SOUND.play(k);
    } catch (e) {}
  };
  /* كشف المراكز واحد واحد من الأخير للأول، وعدّ الفلوس */
  function reveal(el, now) {
    const st = el._st,
      v = st.v,
      T3 = SIM.REV[v.ph],
      box = el.querySelector('[data-fr="res"]');
    if (!T3 || !box || box.hidden) return;
    const t = now - v.at;
    let n = 0;
    [...box.children].forEach((c) => {
      const i = +c.dataset.i,
        u = t - T3[i];
      if (u >= 0) n++;
      c.classList.toggle("on", u >= 0);
      const r = v.ph === "mgres" && v.mg.res[i];
      if (!r) return;
      const x = money(Math.round(r[3] + r[1] * Math.min(1, Math.max(0, (u - 450) / 800))));
      [c.querySelector("[data-n]"), el.querySelector(`[data-c="${r[0]}"]`)].forEach((e) => e && e.textContent !== x && (e.textContent = x));
    });
    if (st.revN !== n) {
      if (n > 0 && t < T3[0] + 1500) ui(st.api, n === box.children.length ? "fanfare" : "pick");
      st.revN = n;
    }
  }
  function frame(el, dt) {
    const st = el._st,
      v = st.v,
      api = st.api,
      now = api.now();
    /* النرد: ما ينكشف الرقم إلا بعد ما يوقف */
    const rolling = v.ph === "turn" && v.sub === "dice" && now - v.at < HIT;
    /* أصوات الرمية والمشاهد (الخطوات بدون صوت) */
    const once = (k, f) => st.once !== k && ((st.once = k), f());
    if (v.ph === "turn" && v.dice && v.sub === "dice" && !rolling) once((now - v.at > HIT + 900 ? "num" : "hit") + v.dice.n, () => ui(api, now - v.at > HIT + 900 ? "ok" : "pop"));
    if (v.ph === "turn" && v.sub === "got" && now - v.at > 1150) once("got" + v.at, () => sfx(api, "fanfare"));
    if (v.ph === "order") {
      const q = Object.keys(v.ord).length;
      if (st.ordN !== q) (st.ordN = q), q && ui(api, "pop");
    }
    if (v.ph === "roul" && v.mg) {
      /* عجلة تتباطأ وتوقف على المختارة */
      const n = v.mg.opts.length,
        u = Math.min(1, Math.max(0, (now - v.at) / (T_ROUL - 1300))),
        k = Math.floor((1 - Math.pow(1 - u, 3)) * (n * 4 + v.mg.sel)) % n;
      if (st.roulK !== k) (st.roulK = k), sfx(api, "tick");
      set(el, "banner", `<strong>🎡 اللعبة الجاية</strong><div class="stj-roul">${v.mg.opts.map((t, i) => `<div class="${i === k ? "on" : ""}${u >= 1 && i === k ? " win" : ""}">${esc(t)}</div>`).join("")}</div>`);
    }
    if (v.ph === "bonus" && v.bonus) {
      const shown = Math.min(v.bonus.length, Math.floor((now - v.at) / T_BONUS));
      if (st.bonusN !== shown) (st.bonusN = shown), shown && sfx(api, "fanfare");
      set(el, "banner", `<strong>🌟 النجوم الإضافية</strong>${v.bonus
        .map((b, i) => `<div class="stj-bonus${i < shown ? " on" : ""}"><b>${BONUS[b.k][0]} ${BONUS[b.k][1]}</b><small>${BONUS[b.k][2]}</small><span>${i < shown ? (b.pids.length ? b.pids.map((id) => esc(nmOf(v, id))).join(" و ") + " +⭐" : "ما أحد") : "؟"}</span></div>`)
        .join("")}`);
    }
    const fxI = v.fx ? v.fx.i : 0;
    if (st.fxI !== fxI) {
      if (st.fxI != null && v.fx && !v.fx.from) sfx(api, v.fx.boss ? "rockRoar" : v.fx.k === "star" ? "sparkle" : v.fx.k === "loss" ? "no" : v.fx.k === "coin" ? "coin" : "sparkle");
      st.fxI = fxI;
    }
    reveal(el, now);
    vsTick(el, now);
    /* إعلان الصدارة والسرقة */
    const C = v.call,
      show = C && now - C.at < 2600 && now - C.at > -500 && v.ph === "turn";
    if (st.callI !== (show ? C.i : 0)) {
      st.callI = show ? C.i : 0;
      const p = show && v.ps.find((q) => q.pid === C.pid);
      set(el, "call", p ? `<div style="--tc:${COL[p.col]}">${C.k === "lead" ? "<i>👑</i>" : `<i>${ITIC.glove}</i>`}<b>${esc(C.x)}</b></div>` : "");
      if (p) ui(api, C.k === "lead" ? "reveal" : "coin");
    }
    if (v.ph !== "turn" || v.sub !== "roll") st.aim = 0;
    window.TFM_STAR_ME = api.view ? "" : api.me;
    st.g3 && st.g3.update({ dt, now, v, over: !!st.over, rolling, col: COL });
  }
})();
