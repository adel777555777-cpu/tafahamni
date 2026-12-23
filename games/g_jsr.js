/* =====================================================================
   جسر الحمم 🌋 — اختر النمط الصحيح واصنع طريق النجاة
   كل لاعب واقف على صخرة فوق بحيرة حمم، وقدامه جسر 3×3. كل جولة تظهر 3 أنماط،
   واحد بس منها يوصّل «المدخل» (تحت) بـ«المخرج» (فوق) بمربعات متلاصقة أفقيًا أو عموديًا
   (القطري ما يحسب). اختر الصحيح قبل ما يخلص الوقت: الصح يبني لك الطريق وتعبر،
   والغلط (أو بدون اختيار) يطيح فيك بالحمم. آخر ناجي يفوز. المهلة تقصر كل جولة (6 → 3 ثواني).

   العدالة (جهاز الهوست هو المرجع):
   • نفس الأنماط لكل اللاعبين بنفس الجولة (ترتيب البطاقات يختلف لكل لاعب عشان ما ينقل من شاشة غيره).
   • كل جولة تنفحص آليًا: نمط واحد بالضبط صحيح، وعدد المربعات الصفراء متقارب عشان ما يبان من شكله.
   • الحل الصحيح ما ينرسل لأي جهاز قبل القفل الجماعي، واختيارات الآخرين ما تنكشف قبله.
   • الاختيار يتغير لين القفل، ويقبل الهوست آخر اختيار وصل قبل نهاية الوقت + سماح معلن صغير (350ms).
   • إذا غلط الكل بنفس الجولة: ما ينقصى أحد وتنعاد. بعد 12 جولة لو باقي أكثر من واحد: جولات فاصلة
     بأقل مهلة، وبعد 3 فاصلة بدون حسم = تعادل وتنقسم الجائزة.
   ===================================================================== */
(function () {
  "use strict";
  const N = window.NET;
  if (!N) return;
  const { esc, TC } = N;

  const PRIZE = 300;
  const T_INTRO = 3000,
    T_PREV = 2000,
    SEL0 = 6000,
    SELMIN = 3000,
    SELSTEP = 400,
    T_LOCK = 500,
    GRACE = 350,
    T_REV = 1200,
    T_BLD = 1000,
    T_RES = 2000,
    MAXR = 12,
    RRES = 6000;

  /* ---------------- الأنماط ---------------- */
  const idx = (r, c) => r * 3 + c;
  function hasPath(p, cin, cout) {
    /* p: مصفوفة 9 (1 = آمن). المدخل = الصف السفلي (2) عمود cin، المخرج = الصف العلوي (0) عمود cout */
    const s = idx(2, cin),
      e = idx(0, cout);
    if (!p[s] || !p[e]) return false;
    const seen = new Set([s]),
      q = [s];
    while (q.length) {
      const k = q.shift();
      if (k === e) return true;
      const r = (k / 3) | 0,
        c = k % 3;
      [[r - 1, c], [r + 1, c], [r, c - 1], [r, c + 1]].forEach(([rr, cc]) => {
        if (rr < 0 || rr > 2 || cc < 0 || cc > 2) return;
        const j = idx(rr, cc);
        if (p[j] && !seen.has(j)) {
          seen.add(j);
          q.push(j);
        }
      });
    }
    return false;
  }
  function pathCells(p, cin, cout) {
    /* أقصر طريق (للحركة) */
    const s = idx(2, cin),
      e = idx(0, cout);
    const prev = { [s]: -1 },
      q = [s];
    while (q.length) {
      const k = q.shift();
      if (k === e) break;
      const r = (k / 3) | 0,
        c = k % 3;
      [[r - 1, c], [r, c - 1], [r, c + 1], [r + 1, c]].forEach(([rr, cc]) => {
        if (rr < 0 || rr > 2 || cc < 0 || cc > 2) return;
        const j = idx(rr, cc);
        if (p[j] && prev[j] == null) {
          prev[j] = k;
          q.push(j);
        }
      });
    }
    if (prev[e] == null) return null;
    const out = [];
    for (let k = e; k !== -1; k = prev[k]) out.unshift(k);
    return out;
  }
  function rnd(R, n) {
    return Math.floor(R() * n);
  }
  function genRound(R) {
    for (let tries = 0; tries < 400; tries++) {
      const cin = rnd(R, 3),
        cout = rnd(R, 3);
      /* طريق عشوائي بدون تكرار من المدخل للمخرج */
      let path = null;
      for (let t = 0; t < 60 && !path; t++) {
        const P = [idx(2, cin)];
        const used = new Set(P);
        while (P[P.length - 1] !== idx(0, cout) && P.length < 9) {
          const k = P[P.length - 1],
            r = (k / 3) | 0,
            c = k % 3;
          const nb = [[r - 1, c], [r, c - 1], [r, c + 1], [r + 1, c]].filter(([rr, cc]) => rr >= 0 && rr <= 2 && cc >= 0 && cc <= 2 && !used.has(idx(rr, cc)));
          if (!nb.length) break;
          /* نميل للصعود عشان الطرق ما تطول زيادة */
          const up = nb.filter(([rr]) => rr < r);
          const pick = R() < 0.55 && up.length ? up[rnd(R, up.length)] : nb[rnd(R, nb.length)];
          const j = idx(pick[0], pick[1]);
          used.add(j);
          P.push(j);
        }
        if (P[P.length - 1] === idx(0, cout)) path = P;
      }
      if (!path) continue;
      const good = Array(9).fill(0);
      path.forEach((k) => (good[k] = 1));
      /* مربعات زيادة (طرق مسدودة) عشان ما يبان الصح من شكله */
      const extra = rnd(R, 3);
      for (let i = 0; i < extra; i++) {
        const k = rnd(R, 9);
        good[k] = 1;
      }
      const n = good.reduce((a, b) => a + b, 0);
      if (n < 4 || n > 7) continue;
      /* نمطين غلط قريبين منه (مربع وحد ينشال من الطريق، وأحيانًا ينضاف مربع قطري) */
      const bads = [];
      for (let t = 0; t < 80 && bads.length < 2; t++) {
        const b = good.slice();
        const pk = path[1 + rnd(R, Math.max(1, path.length - 2))] ?? path[rnd(R, path.length)];
        b[pk] = 0;
        if (R() < 0.7) {
          const empties = b.map((v, i) => (v ? -1 : i)).filter((i) => i >= 0 && i !== pk);
          if (empties.length) b[empties[rnd(R, empties.length)]] = 1;
        }
        const nb = b.reduce((a, x) => a + x, 0);
        if (Math.abs(nb - n) > 1) continue;
        if (hasPath(b, cin, cout)) continue;
        const key = b.join("");
        if (key === good.join("") || bads.some((x) => x.join("") === key)) continue;
        bads.push(b);
      }
      if (bads.length < 2) continue;
      /* تحقق نهائي: واحد صحيح بالضبط */
      const cards = [good, bads[0], bads[1]];
      if (cards.filter((c) => hasPath(c, cin, cout)).length !== 1) continue;
      /* ترتيب عشوائي للبطاقات (ids ثابتة) */
      const order = [0, 1, 2];
      for (let i = 2; i > 0; i--) {
        const j = rnd(R, i + 1);
        [order[i], order[j]] = [order[j], order[i]];
      }
      const C = order.map((o) => cards[o].join(""));
      return { cin, cout, cards: C, ok: order.indexOf(0) };
    }
    /* احتياط (ما يوصل له عمليًا) */
    return { cin: 1, cout: 1, cards: ["010010010", "010000010", "001010010"], ok: 0 };
  }
  function rng(s) {
    return () => {
      s |= 0;
      s = (s + 0x6d2b79f5) | 0;
      let t = Math.imul(s ^ (s >>> 15), 1 | s);
      t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
  }
  const hash = (s) => {
    let h = 2166136261;
    for (let i = 0; i < s.length; i++) h = Math.imul(h ^ s.charCodeAt(i), 16777619);
    return h >>> 0;
  };
  window.JSR_LOGIC = { hasPath, pathCells, genRound };

  const M$ = (p) => {
    const T = window.TFH_MONEY;
    const r = T ? T.rate("jsr") : 1;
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
  function newGame(G) {
    G.ph = "ready";
    G.gid = N.rid(6);
    G.applied = [];
    G.res = null;
  }
  function startRound(G, now) {
    G.rd++;
    const R = rng(G.seed + G.rd * 7919 + (G.redo || 0) * 104729);
    G.q = genRound(R);
    G.W = Math.max(SELMIN, SEL0 - SELSTEP * (G.rd - 1));
    G.P = now; /* معاينة */
    G.S = G.P + T_PREV; /* بداية الاختيار */
    G.E = G.S + G.W; /* نهاية الاختيار */
    G.L = G.E + T_LOCK;
    G.R = 0;
    G.pick = {};
    G.ph = "sel";
  }
  function finish(G, ctx, W, why) {
    G.ph = "final";
    const sides = [...new Set(W.map((p) => p.t))];
    if (team() && sides.length === 1) {
      if (ctx.add(sides[0], PRIZE, "جسر الحمم: فوز", `jsr:${G.gid}:t`)) G.applied.push([sides[0], PRIZE]);
    } else
      W.forEach((p) => {
        const amt = Math.round(PRIZE / W.length);
        if (ctx.add(p.t, amt, "جسر الحمم: فوز", `jsr:${G.gid}:${p.pid}`)) G.applied.push([p.t, amt]);
      });
    G.res = {
      why,
      win: W.map((p) => p.pid),
      rows: G.pl
        .map((p) => ({ pid: p.pid, t: p.t, nm: p.nm, av: p.av, out: G.out[p.pid] || 0, win: W.some((w) => w.pid === p.pid) ? 1 : 0 }))
        .sort((a, b) => b.win - a.win || (b.out || 99) - (a.out || 99)),
    };
    ctx.log(`🌋 جسر الحمم: ${why}`, "sys");
  }

  N.reg({
    id: "jsr",
    title: "جسر الحمم",
    skin: "gx-jsr",
    how: "كل جولة تظهر <b>3 أنماط 3×3</b>. واحد بس منها يوصّل <b>المدخل ▲ (تحت)</b> بـ<b>المخرج ▲ (فوق)</b> بمربعات صفراء <b>متلاصقة جنب أو فوق بعض</b> (القطري ما يوصّل). اختر الصحيح قبل ما يخلص الوقت: الصح يبني طريقك وتعبر، والغلط أو بدون اختيار = تطيح بالحمم. المهلة تقصر كل جولة. <b>آخر ناجي يفوز</b> بـ$300. إذا غلط الكل بنفس الجولة تنعاد بدون إقصاء.",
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
      const now = ctx.now();
      const v = { ph: G.ph, gid: G.gid, rd: G.rd || 0, nr: MAXR, team: team() ? 1 : 0 };
      const live = G.ph === "intro" || G.ph === "sel" || G.ph === "rev" || G.ph === "final";
      const R0 = roster(ctx);
      v.pl = (G.pl || R0).map((p) => {
        const o = { pid: p.pid, t: p.t, nm: p.nm, av: p.av, on: ctx.online(p.pid) };
        if (G.pl) {
          o.out = G.out[p.pid] || 0;
          o.at = G.at[p.pid] || 0; /* عدد الجسور اللي عبرها */
          if (G.ph === "sel") o.ch = G.pick[p.pid] != null ? 1 : 0; /* اختار أو لا (بدون وش اختار) */
          if (G.ph === "rev" || G.ph === "final") {
            o.pk = G.lastPick ? G.lastPick[p.pid] ?? -1 : -1;
            o.ok = G.lastOk ? G.lastOk[p.pid] || 0 : 0;
          }
        }
        return o;
      });
      if (live && G.q) {
        Object.assign(v, { cin: G.q.cin, cout: G.q.cout, cards: G.q.cards, P: G.P, S: G.S, E: G.E, W: G.W, t0: G.t0, redo: G.allFail || 0, tb: G.rd > MAXR ? 1 : 0 });
        if (G.ph === "rev" || G.ph === "final") Object.assign(v, { okc: G.q.ok, R: G.R, B: G.R + T_REV, Z: G.R + T_REV + T_BLD, NX: G.R + T_REV + T_BLD + T_RES, af: G.allFail || 0, rdr: G.revRd });
      }
      if (G.ph === "intro") v.t0 = G.t0;
      if (who.role === "player" && N.isSeat(who.side)) {
        v.me = { t: who.side };
        if (G.pl && G.ph === "sel") {
          const mine = G.pick[who.pid];
          v.me.pk = mine == null ? -1 : mine;
          /* ترتيب عرض البطاقات خاص بكل لاعب */
          const h = hash(who.pid + ":" + G.gid + ":" + G.rd);
          const perms = [[0, 1, 2], [0, 2, 1], [1, 0, 2], [1, 2, 0], [2, 0, 1], [2, 1, 0]];
          v.me.ord = perms[h % 6];
        }
      }
      if (G.ph === "final") v.res = G.res;
      if (who.role === "host") {
        v.status = v.pl.map((p) => ({ pid: p.pid, sd: p.t, r: "", x: !G.pl ? "جاهز" : p.out ? "🔥 طاح" : G.ph === "sel" ? (p.ch ? "✅ اختار" : "🤔 يفكر") : "🟢 صامد", ok: true, now: false }));
        v.ctl = G.ph === "ready" ? [{ c: "start", t: "▶ ابدأ" }] : G.ph === "final" ? [{ c: "redo", t: "🔁 إعادة اللعبة (تنسحب المكاسب)", ghost: true }] : [{ c: "force", t: "⏭ أنهِ اللعبة (تعادل)", ghost: true }];
      }
      return v;
    },
    act(G, who, a, d, ctx) {
      if (a !== "pick") return "";
      if (!N.isSeat(who.side)) return 0;
      if (G.ph !== "sel") return 0;
      const now = ctx.now();
      if (!G.pl.some((p) => p.pid === who.pid) || G.out[who.pid]) return 0;
      if (now < G.S - 100) return "انتظر… لسا ما بدأ الاختيار";
      if (now > G.E + GRACE) return "انتهى الوقت";
      const i = +(d && d.i);
      if (!(i === 0 || i === 1 || i === 2 || i === -1)) return 0;
      const seq = +(d && d.s) || 0;
      if (seq && seq <= (G.seq[who.pid] || 0)) return 0;
      G.seq[who.pid] = seq || (G.seq[who.pid] || 0) + 1;
      if (i === -1) delete G.pick[who.pid];
      else G.pick[who.pid] = i;
      return true;
    },
    ctl(G, c, d, ctx) {
      const now = ctx.now();
      if (c === "start" && G.ph === "ready") {
        const R = roster(ctx);
        if (R.length < 2) return "تحتاج لاعبين اثنين على الأقل";
        G.pl = R.slice(0, 4);
        G.out = {};
        G.at = {};
        G.seq = {};
        G.rd = 0;
        G.redo = 0;
        G.seed = 1 + rint(2e9);
        G.ph = "intro";
        G.t0 = now + T_INTRO;
        G.q = null;
        ctx.log("🌋 جسر الحمم: بدأت", "sys");
        return true;
      }
      if (c === "force" && (G.ph === "sel" || G.ph === "rev" || G.ph === "intro")) {
        finish(
          G,
          ctx,
          G.pl.filter((p) => !G.out[p.pid]),
          "الهوست أنهى اللعبة"
        );
        return true;
      }
      if (c === "redo" && G.ph === "final") {
        (G.applied || []).forEach(([t, p]) => ctx.add(t, -p, "إعادة جسر الحمم: سحب المكاسب"));
        newGame(G);
        ctx.log("الهوست أعاد «جسر الحمم»", "sys");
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
      if (G.ph === "sel" && now >= G.E + GRACE) {
        /* القفل الجماعي والتقييم */
        const alive = G.pl.filter((p) => !G.out[p.pid]);
        const ok = {},
          pk = {};
        alive.forEach((p) => {
          pk[p.pid] = G.pick[p.pid] ?? -1;
          ok[p.pid] = pk[p.pid] === G.q.ok ? 1 : 0;
        });
        G.lastPick = pk;
        G.lastOk = ok;
        const fails = alive.filter((p) => !ok[p.pid]);
        G.allFail = fails.length === alive.length ? 1 : 0;
        if (!G.allFail) {
          fails.forEach((p) => (G.out[p.pid] = G.rd));
          alive.filter((p) => ok[p.pid]).forEach((p) => (G.at[p.pid] = (G.at[p.pid] || 0) + 1));
          G.redo = 0;
        } else G.redo = (G.redo || 0) + 1;
        G.R = now;
        G.revRd = G.rd;
        G.ph = "rev";
        if (fails.length) ctx.log(`🔥 ${G.allFail ? "الكل غلط! الجولة تنعاد" : "طاح: " + fails.map((p) => p.nm).join("، ")}`, "act");
        return true;
      }
      if (G.ph === "rev" && now >= G.R + T_REV + T_BLD + T_RES) {
        const left = G.pl.filter((p) => !G.out[p.pid]);
        const sides = new Set(left.map((p) => p.t));
        if (left.length <= 1 || (team() && sides.size === 1)) {
          finish(G, ctx, left, left.length ? `${left.map((p) => p.nm).join(" و")} ${left.length > 1 ? "فريق الناجين" : "آخر ناجي"}! 🏆` : "ما نجا أحد");
          return true;
        }
        if (G.rd >= MAXR + 3 || (G.redo || 0) >= 4) {
          finish(G, ctx, left, "تعادل بين الناجين 🤝");
          return true;
        }
        if (G.allFail) G.rd--; /* الجولة تنعاد بنفس الرقم (أنماط جديدة) */
        startRound(G, now + 300);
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
      const key = "live|" + v.gid;
      if (st.key !== key) {
        st.key = key;
        teardown(st);
        el.innerHTML = liveHTML(v);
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

  /* ---------------- الواجهات ---------------- */
  const LOGO = `<i class="js-logo" aria-hidden="true"><b></b><b class="y"></b><b class="y"></b><b></b></i>`;
  function readyHTML(v) {
    return `<div class="js js-ready"><div class="js-pill">تفهمني</div><h2 class="js-title">${LOGO}<span>جسر الحمم</span>${LOGO}</h2>
<div class="js-cover"><img src="img/g_jsr.webp" alt=""></div>
<ul class="js-rules"><li>🧩 تظهر 3 أنماط… واحد بس يوصّل المدخل ▲ بالمخرج ▲</li><li>↔️↕️ المربعات لازم تكون متلاصقة جنب أو فوق بعض (القطري ما يوصّل)</li><li>⏱ المهلة تبدأ 6 ثواني وتقصر كل جولة</li><li>🔥 الغلط أو بدون اختيار = تطيح · آخر ناجي يفوز ${M$(PRIZE)}</li></ul>
<div class="js-ros">${v.pl.map((p) => `<div class="js-pc" style="--tc:${colOf(p.t)}"><img src="${av(p.av)}" alt=""><b>${esc(p.nm)}</b></div>`).join("")}</div>
<p class="js-muted">بانتظار بداية الهوست…</p></div>`;
  }
  function liveHTML(v) {
    return `<div class="js js-live">
<div class="js-stage"><canvas class="js-cv" aria-label="جسر الحمم"></canvas>
 <div class="js-top"><div class="js-chip"><small>الجولة</small><b data-js="rd" dir="ltr">1</b></div><div class="js-title sm">${LOGO}<span>جسر الحمم</span></div><div class="js-chip"><small>الوقت</small><b data-js="time" dir="ltr">--</b></div></div>
 <div class="js-msg" data-js="msg"></div>
 <div class="js-big" data-js="big" hidden></div>
 <div class="js-load" data-js="load">⏳ جاري تجهيز الجسر…</div>
</div>
<div class="js-panel" data-js="panel"></div>
<div class="js-ros" data-js="ros"></div>
<div class="js-ov" data-js="ov" hidden></div></div>`;
  }
  /* بطاقة نمط 3×3 مع سهم المدخل والمخرج */
  function cardHTML(pat, cin, cout, opt) {
    const cells = [...pat].map((x, i) => `<i class="${x === "1" ? "y" : ""}${opt && opt.path && opt.path.includes(i) ? " pth" : ""}"></i>`).join("");
    const arr = (c, cls) => `<span class="js-ar ${cls}" style="--c:${c}">▲</span>`;
    return `<div class="js-g">${arr(cout, "out")}<div class="js-grid">${cells}</div>${arr(cin, "in")}</div>`;
  }
  function paint(el) {
    const st = el._st,
      v = st.v,
      api = st.api;
    const q = (k) => el.querySelector(`[data-js="${k}"]`);
    const now = api.now();
    const me = v.pl.find((p) => p.pid === api.me);
    const playing = !!(me && v.me && !me.out);
    const rd = q("rd");
    if (rd) rd.textContent = v.tb ? "فاصلة" : `${Math.max(1, Math.min(v.rd, v.nr))} / ${v.nr}`;
    /* البطاقات */
    const panel = q("panel");
    if (panel) {
      let h = "";
      if (v.ph === "intro") h = `<div class="js-info">🧩 اختر النمط اللي يوصّل <b>المدخل ▲ تحت</b> بـ<b>المخرج ▲ فوق</b> بمربعات متلاصقة (بدون قطري)</div>`;
      else if (v.ph === "sel" && v.cards) {
        if (playing) {
          const ord = (v.me && v.me.ord) || [0, 1, 2];
          const sel = st.sel != null && st.selRd === v.rd ? st.sel : v.me.pk;
          const open = now >= v.S;
          h = `<div class="js-cards${open ? "" : " wait"}">${ord.map((i, n) => `<button type="button" class="js-card${sel === i ? " on" : ""}${st.foc === n ? " foc" : ""}" data-js="pk" data-i="${i}" ${open ? "" : "disabled"} aria-label="النمط ${n + 1}">${cardHTML(v.cards[i], v.cin, v.cout)}<em>${n + 1}</em></button>`).join("")}</div>
<div class="js-bar">${open ? (sel >= 0 ? `<span class="js-ok">✅ اخترت — تقدر تغيّر لين يخلص الوقت</span>` : `<span>اضغط على النمط الصحيح</span>`) : `<span>👀 ركّز… الاختيار يبدأ بعد شوي</span>`}</div>`;
        } else h = `<div class="js-cards view">${[0, 1, 2].map((i) => `<div class="js-card">${cardHTML(v.cards[i], v.cin, v.cout)}</div>`).join("")}</div><div class="js-bar"><span>${me && me.out ? "🔥 طحت… تابع الباقين" : "👀 اللاعبين يختارون…"}</span></div>`;
      } else if (v.ph === "rev" && v.cards) {
        const okP = window.JSR_LOGIC.pathCells([...v.cards[v.okc]].map(Number), v.cin, v.cout) || [];
        const mine = me ? me.pk : -1;
        h = `<div class="js-cards rev">${[0, 1, 2].map((i) => `<div class="js-card${i === v.okc ? " good" : " bad"}${mine === i ? " mine" : ""}">${cardHTML(v.cards[i], v.cin, v.cout, i === v.okc ? { path: okP } : null)}${i === v.okc ? "<em>✓</em>" : "<em>✗</em>"}</div>`).join("")}</div>
<div class="js-bar">${v.af ? "<span>🌋 الكل غلط! الجولة تنعاد بدون إقصاء</span>" : me && me.out === v.rdr ? `<span class="js-bad">🔥 ${me.pk < 0 ? "ما اخترت" : "النمط غلط"}… طحت</span>` : me && v.me && !me.out ? `<span class="js-ok">✅ صح! تعبر الجسر</span>` : "<span>الكشف…</span>"}</div>`;
      }
      const key = h + "|" + v.ph;
      if (panel._h !== key) {
        panel._h = key;
        panel.innerHTML = h;
      }
    }
    /* حالة اللاعبين */
    const ros = q("ros");
    if (ros) {
      const h = v.pl
        .map((p) => {
          const tag = p.out ? "🔥 طاح" : v.ph === "sel" ? (p.ch ? "✅" : "🤔") : v.ph === "rev" ? (p.ok ? "✅ صح" : v.af ? "❌" : "") : `🧱 ${p.at || 0}`;
          return `<div class="js-pc${p.pid === api.me ? " me" : ""}${p.out ? " dead" : ""}${p.on === false ? " off" : ""}" style="--tc:${colOf(p.t)}"><img src="${av(p.av)}" alt=""><b>${esc(p.nm)}</b><i>${tag}</i></div>`;
        })
        .join("");
      if (ros._h !== h) {
        ros._h = h;
        ros.innerHTML = h;
      }
    }
    /* النتيجة النهائية */
    const ov = q("ov");
    if (ov) {
      let h = "";
      if (v.ph === "final" && v.res && now >= (v.NX || 0) - T_RES + 1200) {
        const R = v.res;
        h = `<div class="js-card2"><h3>🏁 النتيجة</h3><p class="js-win">${esc(R.why)}</p><table class="js-tab"><tbody>${R.rows.map((r) => `<tr class="${r.pid === api.me ? "me" : ""}${r.win ? " win" : ""}" style="--tc:${colOf(r.t)}"><td><img src="${av(r.av)}" alt=""> ${esc(r.nm)}</td><td>${r.win ? `🏆 +${M$(v.team ? PRIZE : Math.round(PRIZE / R.win.length))}` : `🔥 طاح بالجولة ${r.out}`}</td></tr>`).join("")}</tbody></table></div>`;
      }
      if (ov._h !== h) {
        ov._h = h;
        ov.innerHTML = h;
        ov.hidden = !h;
        if (h) sfx(api, R_WIN(v, api) ? "win" : "fanfare");
      }
    }
  }
  const R_WIN = (v, api) => v.res && v.res.win.includes(api.me);
  function hud(el, now) {
    const st = el._st,
      v = st.v,
      api = st.api;
    const q = (k) => el.querySelector(`[data-js="${k}"]`);
    const ev = st.ev;
    const tm = q("time"),
      msg = q("msg"),
      big = q("big");
    let t = "--",
      m = "",
      b = "",
      warn = false;
    if (v.ph === "intro") {
      const s = Math.ceil((v.t0 - now) / 1000);
      b = s > 0 ? String(s) : "";
      m = "استعد… أول جولة جاية";
      if (s > 0 && s <= 3 && !ev["c" + s]) {
        ev["c" + s] = 1;
        sfx(api, "count");
      }
    } else if (v.ph === "sel") {
      if (now < v.S) {
        m = v.redo ? "🌋 الكل غلط… جولة جديدة بدون إقصاء" : v.tb ? "⚔️ جولة فاصلة!" : "👀 شوف الأنماط…";
        t = (v.W / 1000).toFixed(1);
      } else {
        const left = Math.max(0, v.E - now);
        t = (left / 1000).toFixed(1);
        warn = left <= 1500;
        m = "اختر النمط الصحيح!";
        const k = "s" + v.rd + ":" + v.S;
        if (!ev[k]) {
          ev[k] = 1;
          sfx(api, "go");
        }
        const sec = Math.ceil(left / 1000);
        if (warn && sec > 0 && !ev[k + sec]) {
          ev[k + sec] = 1;
          sfx(api, "tick");
        }
      }
    } else if (v.ph === "rev" || v.ph === "final") {
      t = "0.0";
      if (v.R && now < v.B) m = "🔒 كشف الاختيارات…";
      else if (v.R && now < v.Z) m = "🧱 بناء الطرق…";
      else if (v.R && now < v.NX) m = v.af ? "🌋 الكل غلط!" : "🏃 العبور…";
      const k = "r" + v.R;
      if (v.R && now >= v.R && !ev[k]) {
        ev[k] = 1;
        sfx(api, "reveal");
      }
      if (v.R && now >= v.B && !ev[k + "b"]) {
        ev[k + "b"] = 1;
        sfx(api, "land");
      }
      if (v.R && now >= v.Z + 500 && !ev[k + "z"]) {
        ev[k + "z"] = 1;
        const me = v.pl.find((p) => p.pid === api.me);
        if (me && me.out === v.rdr && !v.af) sfx(api, "lose");
        else if (me && !me.out) sfx(api, "ok");
      }
    }
    if (tm && tm.textContent !== t) tm.textContent = t;
    if (tm) tm.parentElement.classList.toggle("warn", warn);
    if (msg && msg.textContent !== m) {
      msg.textContent = m;
      msg.hidden = !m;
    }
    if (big) {
      big.hidden = !b;
      if (b && big.textContent !== b) big.textContent = b;
    }
    /* لوحة البطاقات تتحدث لما يفتح الاختيار */
    if (v.ph === "sel" && now >= v.S && !ev["o" + v.S]) {
      ev["o" + v.S] = 1;
      paint(el);
    }
    if (v.ph === "final" && v.NX && now >= v.NX - T_RES + 1200 && !ev.fin) {
      ev.fin = 1;
      paint(el);
    }
  }

  /* ---------------- المشهد ---------------- */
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
    const ld = el.querySelector('[data-js="load"]');
    try {
      if (!window.THREE) await loadScript(THREE_URLS[0]).catch(() => loadScript(THREE_URLS[1]));
      if (!window.TFM_CHAR) await loadScript("js/char3d.js?v=" + (window.TFM_BUILD || "1"));
      if (!window.TFM_CINE) await loadScript("js/cine3d.js?v=" + (window.TFM_BUILD || "1"));
      await loadScript("js/jsr3d.js?v=" + (window.TFM_BUILD || "1"));
      if (st.tok !== tok || !el.isConnected) return;
      const t = document.createElement("canvas");
      if (!(t.getContext("webgl2") || t.getContext("webgl"))) throw new Error("webgl");
      st.g3 = window.JSR3D.create(window.THREE, el.querySelector(".js-cv"), { logic: window.JSR_LOGIC });
      if (ld) ld.hidden = true;
      let last = performance.now();
      const fr = () => {
        if (st.tok !== tok || !el.isConnected || !st.g3) {
          if (!el.isConnected) teardown(st);
          return;
        }
        requestAnimationFrame(fr);
        const pn = performance.now();
        const dt = Math.min(0.1, (pn - last) / 1000);
        last = pn;
        const now = st.api.now();
        hud(el, now);
        st.g3.update(st.v, { now, dt, me: st.api.me, colOf });
      };
      requestAnimationFrame(fr);
    } catch (e) {
      if (ld) ld.textContent = "⚠️ جهازك ما يدعم الرسم ثلاثي الأبعاد — تقدر تلعب بالبطاقات تحت";
      /* اللعب ممكن بدون المشهد: نحدّث الواجهة بمؤقت */
      const tick = () => {
        if (st.tok !== tok || !el.isConnected) return;
        hud(el, st.api.now());
        setTimeout(tick, 100);
      };
      tick();
    }
  }

  /* ---------------- التحكم ---------------- */
  function bind(el) {
    if (el._jsB) return;
    el._jsB = 1;
    const st = el._st;
    let seq = 0;
    const choose = (i) => {
      const v = st.v;
      if (!v || v.ph !== "sel" || st.api.now() < v.S || !v.me) return;
      const cur = st.sel != null && st.selRd === v.rd ? st.sel : v.me.pk;
      if (cur === i) return;
      st.sel = i;
      st.selRd = v.rd;
      seq = Math.max(seq + 1, Date.now() % 1e9);
      st.api.send("pick", { i, s: seq });
      sfx(st.api, "pick");
      paint(el);
    };
    el.addEventListener("click", (e) => {
      const b = e.target.closest('[data-js="pk"]');
      if (b && !b.disabled) choose(+b.dataset.i);
    });
    const kd = (e) => {
      if (!el.isConnected) {
        document.removeEventListener("keydown", kd);
        return;
      }
      const v = st.v;
      if (!v || v.ph !== "sel" || !v.me || !v.me.ord) return;
      if (/input|textarea|select/i.test((e.target && e.target.tagName) || "")) return;
      const ord = v.me.ord;
      if (["ArrowRight", "KeyD", "ArrowLeft", "KeyA"].includes(e.code)) {
        e.preventDefault();
        /* الواجهة RTL: اليمين = البطاقة الأولى */
        const dir = e.code === "ArrowRight" || e.code === "KeyD" ? -1 : 1;
        st.foc = (((st.foc ?? -1) + dir + 3) % 3 + 3) % 3;
        paint(el);
      } else if (["Digit1", "Digit2", "Digit3", "Numpad1", "Numpad2", "Numpad3"].includes(e.code)) {
        st.foc = +e.code.slice(-1) - 1;
        choose(ord[st.foc]);
      } else if ((e.code === "Enter" || e.code === "Space") && st.foc != null) {
        e.preventDefault();
        choose(ord[st.foc]);
      } else if (e.code === "Escape") {
        st.foc = null;
        paint(el);
      }
    };
    document.addEventListener("keydown", kd);
  }
})();
