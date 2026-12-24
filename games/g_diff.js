/* =====================================================================
   اكتشف المختلف 🔍 — أربع خانات: ثلاث متطابقة وواحدة مختلفة
   كل جولة: كل لوح له وقته (بدري، نص، كامل، أو مقفل لين الأخير). الاختيار مفتوح من أول كشفة: ماوس أو لمس، مرة وحدة لكل لاعب.
   • النقاط حسب سرعة الاختيار الصحيح: الأول 5 ثم 3 ثم 2 ثم 1. الغلط أو المتأخر = 0.
     الوقت لحظة الضغطة نفسها (بحد 350ms تعويض للنت)، مو وقت وصولها.
   • رقم الخانة المختلفة ما ينرسل لأي جهاز قبل النتيجة، واختيارات الباقين ما تنكشف قبلها.
   • الصور ملف واحد img/diff_atlas.webp (مجسمات أصلية)، فالثلاث المتشابهة نفس الصورة بالضبط.
   • 5 جولات تتصعّب: نوع مختلف ← تفصيلة (ورقة/لون/قطعة) ← عدد (موز متصل…). تعادل = جولة فاصلة (لين 3).
   ===================================================================== */
(function () {
  "use strict";
  const N = window.NET;
  if (!N) return;
  const { esc, TC } = N;

  const PRIZE = 300,
    ROUNDS = 5,
    MAXTB = 3,
    PTS = [5, 3, 2, 1],
    T_INTRO = 3000,
    T_UP = 1400, /* تجهيز */
    T_MOVE = 500,
    T_ANS = 5000,
    GRACE = 300,
    T_RES = 4000,
    LAG = 350,
    T_FIRST = 450; /* بعد أول فتحة: ينفتح الاختيار */

  /* أسماء الصور بالترتيب داخل الأطلس 8×8 */
  const NAMES = ["banana2","banana3","banana4","banana5","apple","apple_noleaf","apple_green","apple_nostem","orange","orange_noleaf","pear","pear_noleaf","pear_yellow","lemon","lemon_noleaf","lemon_lime","strawberry","strawberry_noseeds","cherry1","cherry2","cherry3","cherry4","grapes","grapes_green","grapes_less","carrot2","carrot3","carrot4","carrot5","mush2","mush3","mush4","mush5","mush4_blue","donut","donut_blue","donut_plain","donut_choc","cupcake","cupcake_nocherry","cupcake_red","gift","gift_bluebow","gift_nobow","gift_green","balloon2","balloon3","balloon4","balloon5","crown3","crown4","crown5","crown4_bluegem","crown4_nogem","melon2","melon3","melon4","melon5","ball","ball_green","ice1","ice2","ice3","ice2_mint"];
  const ID = (n) => NAMES.indexOf(n);

  /* ---------------- مجموعات الأسئلة (مراجَعة يدويًا) ---------------- */
  const KINDS = "apple banana3 orange pear lemon strawberry cherry2 grapes carrot3 mush4 donut cupcake gift balloon3 crown4 melon4 ball ice2".split(" ");
  const fam = (n) => n.replace(/[0-9_].*$/, "");
  const DETAIL = "apple:apple_noleaf apple:apple_green apple:apple_nostem orange:orange_noleaf pear:pear_noleaf pear:pear_yellow lemon:lemon_noleaf lemon:lemon_lime strawberry:strawberry_noseeds grapes:grapes_green donut:donut_blue donut:donut_plain donut:donut_choc cupcake:cupcake_nocherry cupcake:cupcake_red gift:gift_bluebow gift:gift_nobow gift:gift_green ball:ball_green crown4:crown4_bluegem crown4:crown4_nogem mush4:mush4_blue ice2:ice2_mint".split(" ");
  const FLIP = "banana3 carrot3 lemon pear cupcake".split(" "); /* نفس الصورة معكوسة */
  const COUNT = "banana3:banana4 banana4:banana5 banana2:banana3 cherry2:cherry3 cherry3:cherry4 carrot2:carrot3 carrot3:carrot4 mush2:mush3 mush3:mush4 mush4:mush5 balloon3:balloon4 balloon4:balloon5 crown3:crown4 crown4:crown5 melon2:melon3 melon3:melon4 melon4:melon5 ice1:ice2 ice2:ice3 grapes:grapes_less".split(" ");
  const both = (L, type) => L.flatMap((s) => {
    const [a, b] = s.split(":");
    return [{ a, b, type }, { a: b, b: a, type }];
  });
  const SETS = {
    1: KINDS.flatMap((a) => KINDS.filter((b) => b !== a).map((b) => ({ a, b, type: "type" }))),
    2: [...both(DETAIL, "detail"), ...FLIP.map((a) => ({ a, b: a, type: "flip", fl: 1 }))],
    3: both(COUNT, "count"),
  };
  const WHY = { type: "نوع مختلف", detail: "تفصيلة مختلفة", flip: "اتجاه معكوس", count: "العدد مختلف" };
  const rint = (k) => {
    try {
      const a = new Uint32Array(1);
      crypto.getRandomValues(a);
      return a[0] % k;
    } catch (e) {
      return Math.floor(Math.random() * k);
    }
  };
  const shuffle = (a) => {
    for (let i = a.length - 1; i > 0; i--) {
      const j = rint(i + 1);
      [a[i], a[j]] = [a[j], a[i]];
    }
    return a;
  };
  /* سؤال جديد بدون تكرار نفس الغرض داخل اللعبة (قدر الإمكان) */
  function question(lv, used, ok) {
    let L = SETS[lv].filter((s) => !used.includes(fam(s.a)) && !used.includes(fam(s.b)));
    if (!L.length) L = SETS[lv];
    /* نختار العائلة أول عشان ما تطغى فئة على الثانية */
    const F = [...new Set(L.map((s) => fam(s.a)))],
      f = F[rint(F.length)],
      M = L.filter((s) => fam(s.a) === f),
      s = M[rint(M.length)];
    used.push(fam(s.a), fam(s.b));
    const slots = [0, 1, 2, 3].map((i) => (i === ok ? [ID(s.b), s.fl ? 1 : 0] : [ID(s.a), 0]));
    return { slots, ok, type: s.type };
  }
  /* ---------------- سيناريو الكشف ----------------
     كل خانة لها مقاطع: [بداية، نهاية، ارتفاع 0..1، اتجاه (1 تنكشف من تحت، -1 من فوق)، سرعة الفتح].
     كل خانة لها دور لحالها بالجولة:
       E بدري: تنفتح كاملة من البداية وتتقفل · H نص: تنفتح نص وتتقفل، وبعدين كاملة · F كاملة بالنص · L مقفلة لين الأخير.
     ما فيه خانتين تنفتح أو تتقفل بنفس اللحظة، والأربع ما تنكشف سوا أبدًا.
     الأدوار عشوائية وما لها علاقة بمكان المختلف، عشان ما يصير تلميح. */
  const PATS = ["EHFL", "EEHL", "HHFL", "EHLL", "EFHL"];
  function script(rd, pat) {
    const hard = Math.min(1, Math.max(0, (rd - 1) / 4)),
      hold = 1300 - hard * 250,
      r = (a, b) => a + rint(Math.round(b - a) + 1);
    const make = () => {
      const o = shuffle([0, 1, 2, 3]),
        S = [[], [], [], []],
        dir = () => (rint(2) ? 1 : -1),
        full = (i, a, l) => S[i].push([Math.round(a), Math.round(a + l), 1, dir(), r(170, 280)]),
        half = (i, a, l) => S[i].push([Math.round(a), Math.round(a + l), r(38, 58) / 100, dir(), 180]);
      let e = 0,
        h = 0,
        l = 0;
      [...pat].forEach((k, n) => {
        const i = o[n];
        if (k === "E") {
          const a = e++ * r(650, 950) + r(0, 120);
          full(i, a, hold + r(-120, 150));
          /* نظرة ثانية ناقصة لبعضها، والباقي يبقى مقفل */
          if (rint(3)) half(i, a + hold + r(1100, 2100), r(480, 700));
        } else if (k === "H") {
          const a = r(350, 800) + h++ * r(550, 800);
          half(i, a, r(520, 760));
          full(i, a + r(1750, 2350), hold + r(-150, 100));
        } else if (k === "F") full(i, r(1500, 2100), hold + r(-100, 200));
        else full(i, r(3700, 4100) + l++ * r(750, 1000), hold + r(0, 200));
      });
      return S;
    };
    /* نعيد لين تنضبط: فرق واضح بين كل فتحة وفتحة وكل تقفيلة وتقفيلة */
    const apart = (L, g) => L.sort((a, b) => a - b).every((x, k) => !k || x - L[k - 1] >= g);
    let S = null;
    for (let n = 0; n < 400; n++) {
      const Q = make(),
        A = Q.flat(),
        own = Q.every((L) => L.every((g, k) => !k || g[0] - L[k - 1][1] >= 250));
      S = S || Q;
      if (!own) continue;
      const end = Math.max(...A.map((g) => g[1]));
      let all = 0;
      for (let t = 0; t < end; t += 60) if (Q.every((L) => openAt(L, t)[0] > 0.15)) all++;
      if (all) continue;
      S = Q;
      if (apart(A.map((g) => g[0]), 170) && apart(A.map((g) => g[1]), 170)) break;
    }
    return { S, len: Math.max(...S.flat().map((g) => g[1])) + 80 };
  }
  /* كم مفتوح لوح الخانة عند اللحظة t: [ارتفاع، اتجاه، اهتزاز] */
  function openAt(L, t) {
    let h = 0,
      d = 1,
      j = 0;
    const e = (x) => ((x = Math.min(1, Math.max(0, x))), x * x * (3 - 2 * x));
    for (const [a, b, H, D, u] of L) {
      if (t > a - 170 && t < a) j = 1;
      if (t < a || t > b) continue;
      const v = H * Math.min(e((t - a) / u), e((b - t) / Math.min(230, u + 40)));
      if (v > h) (h = v), (d = D);
    }
    return [h, d, j];
  }
  window.DIFF_LOGIC = { SETS, NAMES, question, script, openAt, PATS };

  const M$ = (p) => {
    const T = window.TFH_MONEY;
    const r = T ? T.rate("diff") : 1;
    const v = Math.round((+p || 0) * r);
    return T ? T.fmt(v) : "$" + v;
  };
  const av = (k) => (k ? "img/ui/av_" + String(k).replace(/[^a-z]/g, "") + ".webp" : "img/duck.webp");
  const colOf = (t) => TC[t] || "#ffd25a";
  const team = () => N.MODE && N.MODE.md !== "ind";
  function roster(ctx) {
    return N.SD().flatMap((t) => ctx.team(t).map((p) => ({ pid: p.pid, t, nm: p.name, av: p.av || "" })));
  }
  const sidesOf = (G) => [...new Set(G.pl.map((p) => p.t))];
  const names = (G, s) => G.pl.filter((p) => p.t === s).map((p) => p.nm).join(" و");
  function newGame(G) {
    G.ph = "ready";
    G.gid = N.rid(6);
    G.applied = [];
    G.res = null;
  }
  const openPick = (G) => G.T0 + T_UP + Math.min(...G.sc.S.flat().map((g) => g[0])) + T_FIRST;
  function startRound(G, now) {
    G.rd++;
    G.all = 0;
    const lv = G.rd === 1 ? 1 : G.rd <= 3 ? 2 : 3;
    if (!G.bag.length) G.bag = shuffle([0, 1, 2, 3]);
    G.q = question(lv, G.used, G.bag.pop());
    G.T0 = now;
    if (!G.pats || !G.pats.length) G.pats = shuffle(PATS.slice());
    G.sc = script(G.rd, G.pats.pop());
    G.A = now + T_UP + G.sc.len + T_MOVE;
    G.E = G.A + T_ANS;
    G.pick = {};
    G.got = {};
    G.ph = "show";
  }
  function score(G, ctx, now) {
    const good = Object.entries(G.pick)
      .filter(([, p]) => p.i === G.q.ok)
      .sort((a, b) => a[1].at - b[1].at);
    good.forEach(([pid], k) => (G.got[pid] = { rank: k, pts: PTS[Math.min(k, PTS.length - 1)] }));
    G.rpts = {};
    G.pl.forEach((p) => {
      const n = (G.got[p.pid] || {}).pts || 0;
      G.rpts[p.t] = (G.rpts[p.t] || 0) + n;
      G.tot[p.pid] = (G.tot[p.pid] || 0) + n;
      G.side[p.t] = (G.side[p.t] || 0) + n;
    });
    G.R = now;
    G.ph = "res";
    const w = good.length ? G.pl.find((p) => p.pid === good[0][0]).nm : "";
    ctx.log(`🔍 الجولة ${G.rd}: ${w ? "الأسرع " + w : "ما أحد عرفها"}`, "act");
  }
  function finish(G, ctx, sides, why) {
    G.ph = "final";
    const share = sides.length ? Math.round(PRIZE / sides.length) : 0;
    sides.forEach((s) => {
      if (ctx.add(s, share, "اكتشف المختلف: فوز", `diff:${G.gid}:${s}`)) G.applied.push([s, share]);
    });
    G.res = {
      why: why || (sides.length === 1 ? `${team() ? "فريق " : ""}${names(G, sides[0])} أقوى عين! 🏆` : sides.length ? "تعادل 🤝 تنقسم الجائزة" : "ما فيه فايز"),
      share,
      rows: sidesOf(G)
        .map((s) => ({ t: s, nm: names(G, s), av: G.pl.find((p) => p.t === s).av, pts: G.side[s] || 0, win: sides.includes(s) ? 1 : 0 }))
        .sort((a, b) => b.win - a.win || b.pts - a.pts),
    };
    ctx.log(`🔍 اكتشف المختلف: ${G.res.why}`, "sys");
  }
  const top = (S, m) => {
    const max = Math.max(...S.map((s) => m[s] || 0));
    return S.filter((s) => (m[s] || 0) === max);
  };
  function after(G, ctx, now) {
    if (G.rd < ROUNDS) return startRound(G, now + 100);
    const best = G.tied ? top(G.tied, G.rpts) : top(sidesOf(G), G.side);
    if (best.length > 1 && G.rd < ROUNDS + MAXTB) {
      G.tied = best;
      return startRound(G, now + 100);
    }
    /* ما أحد سجل ولا نقطة: ما فيه فايز */
    finish(G, ctx, best.some((s) => G.side[s]) ? best : []);
  }

  N.reg({
    id: "diff",
    title: "اكتشف المختلف",
    skin: "gx-diff",
    how: "أربع خانات: <b>ثلاث متطابقة وواحدة مختلفة</b>. كل لوح ينفتح بوقته: بدري، نص، كامل، أو بالأخير. <b>اضغط الخانة متى ما عرفتها</b>، حتى والألواح تتحرك (اختيار واحد). الأول الصح ياخذ 5 نقاط ثم 3 ثم 2 ثم 1، والغلط صفر. 5 جولات، والأعلى نقاط يفوز بـ$300.",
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
      const v = { ph: G.ph, gid: G.gid, rd: G.rd || 0, nr: ROUNDS, team: team() ? 1 : 0 };
      v.pl = (G.pl || roster(ctx)).map((p) => {
        const o = { pid: p.pid, t: p.t, nm: p.nm, av: p.av, on: ctx.online(p.pid) };
        if (G.pl) {
          o.tot = G.tot[p.pid] || 0;
          if (G.ph === "ans" || G.ph === "show") o.ch = G.pick[p.pid] ? 1 + Object.values(G.pick).filter((q) => q.at < G.pick[p.pid].at).length : 0;
          if (G.ph === "res") {
            o.pk = G.pick[p.pid] ? G.pick[p.pid].i : -1;
            o.got = G.got[p.pid] || null;
          }
        }
        return o;
      });
      if (G.pl && G.q && G.ph !== "intro") {
        Object.assign(v, { T0: G.T0, A: G.A, E: G.E, tb: G.rd > ROUNDS ? 1 : 0 });
        if (G.ph === "show" || G.ph === "res") v.slots = G.q.slots;
        if (G.ph === "show") (v.sc = G.sc), (v.O = openPick(G));
        if (G.ph === "res") Object.assign(v, { okc: G.q.ok, why: WHY[G.q.type], R: G.R });
      }
      if (G.ph === "intro") v.t0 = G.t0;
      if (who.role === "player" && N.isSeat(who.side)) {
        v.me = { t: who.side };
        if (G.ph === "ans" || G.ph === "show") v.me.pk = G.pick[who.pid] ? G.pick[who.pid].i : -1;
      }
      if (G.ph === "final") v.res = G.res;
      if (who.role === "host") {
        v.status = v.pl.map((p) => ({ pid: p.pid, sd: p.t, r: "", x: !G.pl ? "جاهز" : G.ph === "ans" || G.ph === "show" ? (p.ch ? "✅ اختار" : "🤔 يفكر") : `${p.tot || 0} نقطة`, ok: true, now: false }));
        v.ctl = G.ph === "ready" ? [{ c: "start", t: "▶ ابدأ" }] : G.ph === "final" ? [{ c: "redo", t: "🔁 إعادة اللعبة (تنسحب المكاسب)", ghost: true }] : [{ c: "force", t: "⏭ أنهِ اللعبة", ghost: true }];
      }
      return v;
    },
    act(G, who, a, d, ctx) {
      if (a !== "pick") return "";
      if (!N.isSeat(who.side)) return 0;
      if ((G.ph !== "ans" && G.ph !== "show") || !G.pl.some((p) => p.pid === who.pid) || G.pick[who.pid]) return 0;
      const now = ctx.now();
      if (now > G.E + GRACE) return "انتهى الوقت";
      if (now < openPick(G)) return 0;
      const i = d && d.i;
      if (!(i === 0 || i === 1 || i === 2 || i === 3)) return 0;
      /* لحظة الضغطة من جهازه (نفس ساعة الهوست)، والنت البطيء ما يظلمه */
      const at = Number(d.at);
      G.pick[who.pid] = { i, at: at > 0 ? Math.max(now - LAG, openPick(G), Math.min(now, at)) : now };
      return true;
    },
    ctl(G, c, d, ctx) {
      const now = ctx.now();
      if (c === "start" && G.ph === "ready") {
        const R = roster(ctx);
        if (R.length < 2) return "تحتاج لاعبين اثنين على الأقل";
        Object.assign(G, { pl: R.slice(0, 4), tot: {}, side: {}, rd: 0, used: [], bag: [], tied: null, q: null });
        G.ph = "intro";
        G.t0 = now + T_INTRO;
        ctx.log("🔍 اكتشف المختلف: بدأت", "sys");
        return true;
      }
      if (c === "force" && (G.ph === "intro" || G.ph === "show" || G.ph === "ans" || G.ph === "res")) {
        const S = top(sidesOf(G), G.side);
        finish(G, ctx, S.some((s) => G.side[s]) ? S : [], "الهوست أنهى اللعبة");
        return true;
      }
      if (c === "redo" && G.ph === "final") {
        (G.applied || []).forEach(([t, p]) => ctx.add(t, -p, "إعادة اكتشف المختلف: سحب المكاسب"));
        newGame(G);
        ctx.log("الهوست أعاد «اكتشف المختلف»", "sys");
        return true;
      }
      return "";
    },
    tick(G, ctx) {
      const now = ctx.now();
      if (G.ph === "intro" && now >= G.t0) {
        startRound(G, now);
        return true;
      }
      if (G.ph === "show" && now >= G.A) {
        G.ph = "ans";
        return true;
      }
      if (G.ph === "ans" || G.ph === "show") {
        const all = G.pl.every((p) => G.pick[p.pid] || !ctx.online(p.pid));
        if (all && !G.all) G.all = now + LAG + 50;
        if (now >= G.E + GRACE || (G.all && now >= G.all)) {
          G.all = 0;
          score(G, ctx, now);
          return true;
        }
        return false;
      }
      if (G.ph === "res" && now >= G.R + T_RES) {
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
      preload();
      if (v.ph === "ready") {
        if (st.key !== "ready") {
          st.key = "ready";
          st.tok = (st.tok || 0) + 1;
          el.innerHTML = readyHTML(v);
        }
        return;
      }
      const key = "live|" + v.gid;
      if (st.key !== key) {
        st.key = key;
        st.tok = (st.tok || 0) + 1;
        el.innerHTML = liveHTML();
        st.ev = {};
        loop(el);
      }
      paint(el);
    },
  });

  const sfx = (api, k) => {
    try {
      api.sfx[k] && api.sfx[k]();
    } catch (e) {}
  };
  const ATLAS = "img/diff_atlas.webp";
  let pre = null,
    loaded = false;
  function preload() {
    if (pre) return;
    pre = new Image();
    pre.onload = () => (loaded = true);
    pre.onerror = () => (pre = null);
    pre.src = ATLAS;
  }
  const art = (s) => `<i class="df-art${s[1] ? " fl" : ""}" style="background-position:${((s[0] % 8) / 7) * 100}% ${(Math.floor(s[0] / 8) / 7) * 100}%"></i>`;
  const hero = (t, i) => `<i class="df-hero" style="background-position:${(i / 3) * 100}% 0"></i>`;
  function heroIx(t) {
    /* أقرب لون مجسم للون الطرف: أزرق، أخضر، أصفر، أحمر */
    const n = parseInt(colOf(t).replace("#", ""), 16),
      r = n >> 16,
      g = (n >> 8) & 255,
      b = n & 255;
    if (b > r && b > g) return 0;
    if (g > r) return 1;
    return g > 140 ? 2 : 3;
  }

  /* ---------------- الواجهات ---------------- */
  function readyHTML(v) {
    return `<div class="df df-ready"><div class="df-pill">تفهمني</div><h2 class="df-title">🔍 اكتشف المختلف</h2>
<div class="df-cover"><img src="img/g_diff.webp" alt=""></div>
<ul class="df-rules"><li>🖼 أربع خانات: ثلاث متطابقة وواحدة مختلفة</li><li>👀 كل لوح له وقته: بدري، نص، كامل، أو بالأخير</li><li>👆 اضغط الخانة متى ما عرفتها، ما يحتاج تنتظر</li><li>⚡ الأول الصح: 5 نقاط ثم 3 ثم 2 ثم 1 · الغلط صفر</li><li>🏆 5 جولات · الأعلى يفوز ${M$(PRIZE)}</li></ul>
<div class="df-ros">${v.pl.map((p) => `<div class="df-p" style="--tc:${colOf(p.t)}"><img src="${av(p.av)}" alt=""><b>${esc(p.nm)}</b></div>`).join("")}</div>
<p class="df-muted">بانتظار بداية الهوست…</p></div>`;
  }
  function liveHTML() {
    return `<div class="df df-live">
<div class="df-top"><div class="df-chip"><small>الجولة</small><b data-df="rd" dir="ltr">1</b></div><div class="df-name">🔍 اكتشف المختلف</div><div class="df-chip"><small>الوقت</small><b data-df="time" dir="ltr">--</b></div></div>
<div class="df-msg" data-df="msg"></div>
<div class="df-stage">
 <div class="df-slots" dir="ltr">${[0, 1, 2, 3].map((i) => `<button type="button" class="df-slot" data-i="${i}" aria-label="الخانة ${i + 1}"><span class="df-in"><span class="df-pic"></span><span class="df-door"><i></i></span></span><b class="df-num">${i + 1}</b><span class="df-who"></span></button>`).join("")}</div>
 <div class="df-big" data-df="big" hidden></div>
</div>
<div class="df-heroes" data-df="heroes" dir="ltr"></div>
<div class="df-ov" data-df="ov" hidden></div></div>`;
  }
  const set = (e, h) => {
    if (e && e._h !== h) {
      e._h = h;
      e.innerHTML = h;
      return true;
    }
    return false;
  };
  function paint(el) {
    const st = el._st,
      v = st.v,
      api = st.api;
    const q = (k) => el.querySelector(`[data-df="${k}"]`);
    const rd = q("rd");
    if (rd) rd.textContent = v.tb ? "فاصلة" : `${Math.max(1, Math.min(v.rd, v.nr))} / ${v.nr}`;
    if (st.rd !== v.rd) {
      st.rd = v.rd;
      st.mine = -1;
    }
    const live = v.ph === "ans" || (v.ph === "show" && api.now() >= v.O);
    if ((v.ph === "ans" || v.ph === "show") && v.me && v.me.pk >= 0) st.mine = v.me.pk;
    const me = v.pl.find((p) => p.pid === api.me);
    el.querySelectorAll(".df-slot").forEach((b, i) => {
      const pic = b.querySelector(".df-pic");
      set(pic, v.slots ? art(v.slots[i]) : "");
      const res = v.ph === "res" || v.ph === "final";
      const mine = v.ph === "ans" || v.ph === "show" ? st.mine : res && me && me.pk != null ? me.pk : -1;
      b.classList.toggle("on", mine === i);
      b.classList.toggle("good", res && v.okc === i);
      b.classList.toggle("bad", res && v.okc != null && v.okc !== i);
      b.disabled = !(live && v.me && st.mine < 0);
      b.classList.toggle("live", !b.disabled);
      set(b.querySelector(".df-who"), v.ph === "res" ? v.pl.filter((p) => p.pk === i).map((p) => `<img src="${av(p.av)}" alt="" style="--tc:${colOf(p.t)}">`).join("") : "");
    });
    const h = q("heroes");
    set(
      h,
      v.pl
        .map((p) => {
          let tag = `${p.tot || 0} نقطة`;
          if (v.ph === "ans" || v.ph === "show") tag = p.ch ? `⚡ اختار <bdi dir="ltr">#${p.ch}</bdi>` : p.pid === api.me && st.mine >= 0 ? "⚡ اختار" : "🤔";
          if (v.ph === "res") tag = p.got ? `✅ <bdi dir="ltr">#${p.got.rank + 1}</bdi> <em dir="ltr">+${p.got.pts}</em>` : p.pk >= 0 ? "❌" : "⌛";
          return `<div class="df-h${p.pid === api.me ? " me" : ""}${p.on === false ? " off" : ""}" style="--tc:${colOf(p.t)}">${hero(p.t, heroIx(p.t))}<b dir="rtl">${esc(p.nm)}</b><span dir="rtl">${tag}</span></div>`;
        })
        .join("")
    );
    const ov = q("ov");
    if (ov) {
      let x = "";
      if (v.ph === "final" && v.res) {
        const R = v.res;
        x = `<div class="df-card"><h3>🏁 النتيجة</h3><p class="df-win">${esc(R.why)}</p><table class="df-tab"><tbody>${R.rows.map((r) => `<tr class="${me && r.t === me.t ? "me" : ""}${r.win ? " win" : ""}"><td><img src="${av(r.av)}" alt=""> ${esc(r.nm)}</td><td>${r.pts} نقطة</td><td>${r.win ? "🏆 +" + M$(R.share) : ""}</td></tr>`).join("")}</tbody></table></div>`;
      }
      if (set(ov, x)) {
        ov.hidden = !x;
        if (x) sfx(api, v.res.rows.some((r) => r.win && me && r.t === me.t) ? "win" : "fanfare");
      }
    }
  }
  /* حركة الألواح والعداد من طوابع وقت الهوست */
  function hud(el, now) {
    const st = el._st,
      v = st.v,
      api = st.api,
      ev = st.ev;
    const q = (k) => el.querySelector(`[data-df="${k}"]`);
    const once = (k, f) => {
      if (!ev[k]) {
        ev[k] = 1;
        f();
      }
    };
    let t = "--",
      m = "",
      big = "",
      open = 0,
      sc = null,
      warn = false;
    if (v.ph === "intro") {
      const s = Math.ceil((v.t0 - now) / 1000);
      big = s > 0 ? String(s) : "";
      m = "استعد… ركّز على الخانات";
      if (s > 0 && s <= 3) once("c" + s, () => sfx(api, "count"));
    } else if (v.ph === "show" || v.ph === "ans") {
      const d = now - v.T0;
      if (d < T_UP) {
        m = v.tb ? "⚔️ جولة فاصلة!" : "👀 جهّز عيونك…";
      } else if (v.sc && d < T_UP + v.sc.len) {
        sc = d - T_UP;
        const can = now >= v.O;
        m = !v.me ? "👀 وين المختلف؟" : st.mine >= 0 ? "🔒 تم اختيارك… ننتظر الباقين" : can ? "👆 عرفتها؟ اضغط الخانة الحين!" : "وين المختلف؟ لا ترمش…";
        if (can) once("p" + v.T0, () => paint(el));
        /* صوت لكل حركة: كشف كامل، نص، أو خدعة */
        v.sc.S.forEach((L, i) =>
          L.forEach((g, k) => {
            if (sc >= g[0] && sc < g[0] + 250) once("s" + v.T0 + "_" + Math.round(g[0] / 60), () => sfx(api, g[2] === 1 ? (g[4] < 150 ? "reveal" : "open") : g[2] < 0.2 ? "tick" : "whoosh"));
          }),
        );
      } else if (now < v.A) {
        m = st.mine >= 0 ? "🔒 تم اختيارك… ننتظر الباقين" : "🚪 آخر فرصة… اختر!";
        once("d" + v.T0, () => sfx(api, "land"));
      } else {
        const left = Math.max(0, v.E - now);
        t = (left / 1000).toFixed(1);
        warn = left <= 2000;
        m = !v.me ? "⏳ اللاعبين يختارون…" : st.mine >= 0 ? "🔒 تم… ننتظر الباقين" : "اختر رقم الخانة المختلفة!";
        once("g" + v.T0, () => {
          sfx(api, "go");
          paint(el);
        });
        const sec = Math.ceil(left / 1000);
        if (warn && sec > 0) once("t" + v.T0 + sec, () => sfx(api, "tick"));
      }
    } else if (v.ph === "res" || v.ph === "final") {
      t = "0.0";
      open = v.R ? (now - v.R) / T_MOVE : 9;
      if (v.ph === "res") {
        m = "✨ الخانة " + (v.okc + 1) + " · " + v.why;
        once("r" + v.R, () => {
          const me = v.pl.find((p) => p.pid === api.me);
          sfx(api, me ? (me.got ? "ok" : "lose") : "reveal");
        });
      }
    }
    /* تسارع وتباطؤ */
    el.querySelectorAll(".df-door").forEach((d, i) => {
      /* النتيجة: وحدة ورا الثانية، والمختلفة آخر وحدة */
      const nth = v.okc == null ? i : i === v.okc ? 3 : i > v.okc ? i - 1 : i,
        w = Math.min(1, Math.max(0, open - nth * 0.42)),
        k = w * w * (3 - 2 * w);
      const keep = v.ph === "res" && st.dy ? st.dy[i] : 0;
      let y = Math.abs(keep) > k * 101 ? keep : -k * 101,
        x = 0;
      if (sc != null) {
        const [h, dir, j] = openAt(v.sc.S[i], sc);
        y = -h * 101 * dir;
        (st.dy = st.dy || [0, 0, 0, 0])[i] = y;
        /* رجفة قبل ما يتحرك */
        if (j) x = Math.sin(now / 11) * 1.3;
      }
      const tr = `translate(${x.toFixed(2)}%,${y.toFixed(2)}%)`;
      if (d.style.transform !== tr) d.style.transform = tr;
    });
    const tm = q("time"),
      msg = q("msg"),
      bg = q("big");
    if (tm) {
      if (tm.textContent !== t) tm.textContent = t;
      tm.parentElement.classList.toggle("warn", warn);
    }
    if (msg && msg.textContent !== m) msg.textContent = m;
    if (bg) {
      bg.hidden = !big;
      if (big && bg.textContent !== big) bg.textContent = big;
    }
  }
  function loop(el) {
    const st = el._st,
      tok = st.tok;
    const fr = () => {
      if (st.tok !== tok || !el.isConnected) return;
      requestAnimationFrame(fr);
      hud(el, st.api.now());
    };
    requestAnimationFrame(fr);
  }
  function choose(el, i) {
    const st = el._st,
      v = st.v;
    const now = st.api.now();
    if (!v || !(v.ph === "ans" || (v.ph === "show" && now >= v.O)) || !v.me || st.mine >= 0 || now > v.E) return;
    st.mine = i;
    st.api.send("pick", { i, at: Math.round(now) });
    sfx(st.api, "pick");
    paint(el);
  }
  function bind(el) {
    if (el._dfB) return;
    el._dfB = 1;
    /* بأول لمسة أو ضغطة، ما ننتظر رفع الإصبع */
    el.addEventListener("pointerdown", (e) => {
      const b = e.button ? null : e.target.closest(".df-slot");
      if (b) choose(el, +b.dataset.i);
    });
    el.addEventListener("click", (e) => {
      const b = e.target.closest(".df-slot");
      if (b) choose(el, +b.dataset.i);
    });
    const kd = (e) => {
      if (!el.isConnected) {
        document.removeEventListener("keydown", kd);
        return;
      }
      if (/^(INPUT|TEXTAREA)$/.test(e.target.tagName)) return;
      const m = /^(?:Digit|Numpad)([1-4])$/.exec(e.code);
      if (m) choose(el, +m[1] - 1);
    };
    document.addEventListener("keydown", kd);
  }
})();
