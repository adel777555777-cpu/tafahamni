/* =====================================================================
   وقفها صح! — لعبة تقدير الوقت
   يطلع وقت هدف موحّد (مثل 00:15.000). يبدأ عدّاد الكل من الصفر بنفس لحظة الهوست،
   الأرقام تبان أول 3 ثواني ثم تختفي والعدّاد يكمل بالخلفية. كل لاعب يوقف مرة وحدة.
   الفائز = أقل فرق مطلق بين وقته والهدف (التبكير والتأخير سواء).

   الموثوقية:
   • جهاز الهوست هو المرجع: وقت الهدف، لحظة البداية (t0)، التسجيل، الترتيب، وترتيب الكشف.
   • البداية بموعد مستقبلي قصير (عد تنازلي 3 ثواني) يوصل للكل، وكل جهاز يحسب وقته من ساعة الهوست
     المعايرة (api.now) مو من setInterval.
   • الإيقاف: الجهاز يرسل الوقت اللي قاسه بساعة الهوست المعايرة، والهوست يقبله فقط إذا كان منطقي
     مقارنة بلحظة الاستلام عنده (ما يتعدى لحظة الاستلام، وما يتأخر عنها أكثر من 2.5 ثانية)، وإلا
     يعتمد وقت الاستلام. كل لاعب يتسجل له إيقاف واحد بس (التكرار يترفض).
   • أوقات الإيقاف ما تنرسل لأي جهاز (ولا للهوست) قبل الكشف.
   • التحديث أو الانقطاع ما يعيد المؤقت: t0 ثابت بالحالة. اللي ما وقف لين المهلة = «لم يُنهِ».
   • المكافأة: صاحب أقل فرق ينحسب له 100 نقطة داخلية مرة وحدة (مفتاح منع تكرار)، والمنصة تحولها
     بتسعيرتها المعتادة وتعطي مكافأة الفوز. التعادل التام = فائزين بدون قرعة (قاعدة المنصة).
   ===================================================================== */
(function () {
  "use strict";
  const N = window.NET;
  if (!N) return;
  const { esc, TC } = N;
  const VIS = 3000; /* مدة ظهور الأرقام */
  const CD = 3200; /* العد التنازلي قبل البداية */
  const STEP = 1500; /* كشف بطاقة كل 1.5 ثانية */
  const WIN_PTS = 100;
  const TARGETS = [8000, 10000, 12000, 12500, 15000, 17500, 20000];
  const av = (k) => (k ? "img/ui/av_" + String(k).replace(/[^a-z]/g, "") + ".webp" : "img/ui/av_blue.webp");
  const pad = (v, k) => String(v).padStart(k, "0");
  const fmt = (ms) => {
    ms = Math.max(0, Math.round(ms));
    const m = Math.floor(ms / 60000),
      s = Math.floor((ms % 60000) / 1000),
      x = ms % 1000;
    return `${pad(m, 2)}:${pad(s, 2)}.${pad(x, 3)}`;
  };
  const sec = (ms) => (Math.round(ms) / 1000).toFixed(3);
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
    a = a.slice();
    for (let i = a.length - 1; i > 0; i--) {
      const j = rint(i + 1);
      [a[i], a[j]] = [a[j], a[i]];
    }
    return a;
  };

  function roster(ctx) {
    return N.SD().flatMap((t) => ctx.team(t).map((p) => ({ pid: p.pid, t, nm: p.name, av: p.av || "" })));
  }
  function pickTarget(o) {
    const v = +o.tg;
    if (TARGETS.includes(v)) return v;
    return TARGETS[rint(TARGETS.length)];
  }
  function newRound(G, ctx) {
    G.ph = "ready";
    G.gid = N.rid(6);
    G.tg = pickTarget(G.o);
    G.t0 = 0;
    G.until = 0;
    G.pl = [];
    G.st = {};
    G.res = null;
    G.ord = null;
    G.revAt = 0;
    G.applied = [];
  }
  /* الترتيب: أقل فرق أولًا، اللي ما أنهى آخر شي. التعادل التام يشارك المركز */
  function rank(G) {
    const R = G.pl.map((p) => {
      const s = G.st[p.pid];
      const ms = s ? s.ms : null;
      return { pid: p.pid, t: p.t, nm: p.nm, av: p.av, ms, d: ms == null ? null : Math.abs(ms - G.tg) };
    });
    R.sort((a, b) => (a.d == null) - (b.d == null) || (a.d || 0) - (b.d || 0));
    let r = 0,
      prev = null;
    R.forEach((x, i) => {
      if (x.d == null) x.rk = 0;
      else {
        if (prev === null || x.d !== prev) r = i + 1;
        x.rk = r;
        prev = x.d;
      }
    });
    return R;
  }
  function finish(G, ctx, why) {
    if (G.ph !== "run") return false;
    G.res = rank(G);
    G.ord = shuffle(G.res.map((x) => x.pid));
    G.ph = "rev";
    G.revAt = ctx.now() + 900;
    const W = G.res.filter((x) => x.rk === 1);
    const seats = [...new Set(W.map((x) => x.t))];
    seats.forEach((t) => {
      if (ctx.add(t, WIN_PTS, "وقفها صح! الأقرب للهدف", `stop:${G.gid}:${t}`)) G.applied.push([t, WIN_PTS]);
    });
    ctx.log(`⏱️ وقفها صح: ${why || "وقف الكل"} · ${W.length ? (W.length > 1 ? "تعادل: " : "الأقرب: ") + W.map((x) => x.nm).join(" و") : "ما أحد أنهى"}`, "sys");
    return true;
  }

  N.reg({
    id: "stop",
    title: "وقفها صح!",
    skin: "gx-stop",
    /* مراكز الجائزة: الأقرب للوقت أول، واللي ما وقف ما له مركز */
    standing(G) {
      const o = {};
      (G.res || []).forEach((x) => {
        if (x.d != null && (o[x.t] == null || -x.d > o[x.t])) o[x.t] = -x.d;
      });
      return o;
    },
    how: "يطلع <b>وقت مطلوب</b> للكل (مثل 00:15.000). يبدأ مؤقت كل لاعب من الصفر <b>بنفس اللحظة</b>، والأرقام تبان <b>أول 3 ثواني بس</b> ثم تختفي والمؤقت يكمل بالخلفية. اضغط <b>«إيقاف المؤقت»</b> مرة وحدة لما تحس إنك وصلت للوقت المطلوب. ما أحد يشوف أوقات الباقين لين يوقف الكل. <b>الأقرب للوقت المطلوب يفوز</b>، والتبكير مثل التأخير.",
    defaults: () => ({ tg: 0, lim: 10 }),
    setupHTML(o) {
      const seg = (k, vals, lab, f) =>
        `<div class="nx-opts"><b>${lab}</b><div class="seg2">${vals.map((v) => `<button type="button" data-nx="opt" data-k="${k}" data-v="${v}" aria-pressed="${String(o[k]) === String(v)}">${f(v)}</button>`).join("")}</div></div>`;
      return seg("tg", [0, 10000, 12500, 15000, 20000], "الوقت المطلوب", (v) => (v ? fmt(v) : "عشوائي")) + seg("lim", [6, 10, 20], "مهلة بعد الهدف (للي ما وقف)", (v) => `${v} ثواني`);
    },
    check(ctx) {
      const n = roster(ctx).length;
      if (n < 2) return "تحتاج لاعبين اثنين على الأقل";
      return "";
    },
    init(ctx, o) {
      const G = { o: { tg: +o.tg || 0, lim: [6, 10, 20].includes(+o.lim) ? +o.lim : 10 } };
      newRound(G, ctx);
      return G;
    },
    view(G, who, ctx) {
      const host = who.role === "host";
      const now = ctx.now();
      const v = { ph: G.ph, md: N.MODE ? N.MODE.md : "", vis: VIS, step: STEP };
      const list = G.ph === "ready" ? roster(ctx) : G.pl;
      v.ps = list.map((p) => ({ pid: p.pid, t: p.t, nm: p.nm, av: p.av, ok: !!G.st[p.pid], on: ctx.online(p.pid) }));
      if (G.ph !== "ready") {
        v.tg = G.tg;
        v.t0 = G.t0;
        v.until = G.until;
      }
      if (who.role === "player" && N.isSeat(who.side)) {
        const inR = G.ph === "ready" || G.pl.some((p) => p.pid === who.pid);
        v.me = { in: inR ? 1 : 0, done: G.st[who.pid] ? 1 : 0 };
      }
      if (G.ph === "rev" || G.ph === "final") {
        v.res = G.res.map((x) => ({ pid: x.pid, t: x.t, nm: x.nm, av: x.av, ms: x.ms, d: x.d, rk: x.rk }));
        v.ord = G.ord.slice();
        v.revAt = G.revAt;
        v.tie = G.res.filter((x) => x.rk === 1).length > 1 ? 1 : 0;
      }
      if (G.ph === "final") v.final = true;
      if (host) {
        v.status = (G.ph === "ready" ? roster(ctx) : G.pl).map((p) => ({ pid: p.pid, sd: p.t, r: "يوقف", x: G.ph === "run" ? (G.st[p.pid] ? "وقف ✓" : now < G.t0 ? "استعداد" : "المؤقت شغال…") : G.ph === "ready" ? "جاهز" : "—", ok: !!G.st[p.pid], now: G.ph === "run" && !G.st[p.pid] }));
        v.ctl =
          G.ph === "ready"
            ? [{ c: "start", t: "▶ ابدأ العد التنازلي" }]
            : G.ph === "run"
              ? [{ c: "force", t: "⏭ أنهِ الجولة الحين (اللي ما وقف = لم يُنهِ)", ghost: true }]
              : G.ph === "rev"
                ? [{ c: "show", t: "⏩ اكشف الكل الحين", ghost: true }]
                : [{ c: "redo", t: "🔁 إعادة اللعبة (تنسحب المكافأة وتبدأ جولة جديدة)", ghost: true }];
      }
      return v;
    },
    act(G, who, a, d, ctx) {
      if (a !== "stop") return "";
      if (!N.isSeat(who.side)) return "المتفرج يشاهد بس";
      if (G.ph !== "run") return G.ph === "ready" ? "انتظر البداية" : "انتهت الجولة";
      if (!G.pl.some((p) => p.pid === who.pid)) return "دخلت بعد البداية، تلعب الجولة الجاية";
      if (G.st[who.pid]) return "تم تسجيل إيقافك";
      const el = ctx.now() - G.t0;
      if (el < 0) return "لسه ما بدأ المؤقت";
      let ms = Math.round(+d);
      /* الوقت المقاس عند اللاعب مقبول إذا ما تعدى لحظة الاستلام وما تأخر عنها أكثر من 2.5 ثانية */
      const ok = Number.isFinite(ms) && ms >= 0 && ms <= el + 150 && ms >= el - 2500;
      if (!ok) ms = Math.round(el);
      G.st[who.pid] = { ms, at: el, c: ok ? 1 : 0 };
      if (G.pl.every((p) => G.st[p.pid])) finish(G, ctx, "وقف الكل");
      return true;
    },
    ctl(G, c, d, ctx) {
      const now = ctx.now();
      if (c === "start" && G.ph === "ready") {
        const R = roster(ctx);
        if (R.length < 2) return "تحتاج لاعبين اثنين على الأقل";
        G.pl = R;
        G.t0 = Math.round(now + CD);
        G.until = G.t0 + G.tg + G.o.lim * 1000;
        G.ph = "run";
        ctx.log(`⏱️ وقفها صح: الوقت المطلوب ${fmt(G.tg)}`, "sys");
        return true;
      }
      if (c === "force" && G.ph === "run") return finish(G, ctx, "الهوست أنهى الجولة");
      if (c === "show" && G.ph === "rev") {
        G.revAt = now - STEP * (G.ord.length + 2);
        return true;
      }
      if (c === "redo" && (G.ph === "final" || G.ph === "rev")) {
        (G.applied || []).forEach(([t, p]) => ctx.add(t, -p, "إعادة وقفها صح: سحب المكافأة"));
        newRound(G, ctx);
        ctx.log("الهوست أعاد «وقفها صح!»", "sys");
        return true;
      }
      return "";
    },
    tick(G, ctx) {
      const now = ctx.now();
      if (G.ph === "run" && now > G.until) return finish(G, ctx, "خلصت المهلة");
      if (G.ph === "rev" && now > G.revAt + STEP * G.ord.length + 2600) {
        G.ph = "final";
        return true;
      }
      return false;
    },
    render(el, v, api) {
      const st = el._st || (el._st = {});
      st.v = v;
      st.api = api;
      bind(el);
      if (!v || v.ph == null) {
        el.innerHTML = '<div class="stx"><p class="stx-muted">…</p></div>';
        return;
      }
      const me = v.me || null;
      const key = [v.ph, v.t0 || 0, v.tg || 0, v.revAt || 0, me ? me.in + "" + me.done : "x", api.role].join("|");
      if (st.key !== key) {
        const was = st.key ? st.key.split("|")[0] : "";
        st.key = key;
        st.sent = me && me.done ? 1 : 0;
        el.innerHTML = v.ph === "ready" || v.ph === "run" ? playHTML(v, api) : resHTML(v, api);
        if (v.ph === "rev" && was !== "rev") st.seen = -1;
        if (v.ph === "final" && was === "rev") api.sfx.fanfare && api.sfx.fanfare();
      }
      paintRoster(el, v);
      loop(el);
    },
  });

  /* ---------------- واجهة اللعب ---------------- */
  function playHTML(v, api) {
    const me = v.me;
    const player = !!(me && me.in);
    const n = (v.ps || []).length;
    const btn = player ? `<button type="button" class="stx-stop" data-stx="stop" disabled><span class="stx-sq" aria-hidden="true"></span><b>إيقاف المؤقت</b></button>` : `<p class="stx-watchnote">👀 تشاهد: كل لاعب يوقف من جهازه</p>`;
    return `<div class="stx stx-play stx-v2${player ? " stx-pl" : " stx-watch"}" data-n="${n}">
<i class="stx-spot stx-spotL" aria-hidden="true"></i><i class="stx-spot stx-spotR" aria-hidden="true"></i>
<header class="stx-hd"><img class="stx-logo" src="img/logo.webp" alt="تفهمني"><h2 class="stx-title"><span class="stx-ic" aria-hidden="true">⏱️</span>وقفها صح!</h2></header>
<div class="stx-arena">
<div class="stx-tgt"><span>🎯 الوقت المطلوب</span><b class="stx-num" dir="ltr">${v.tg ? fmt(v.tg) : "--:--.---"}</b></div>
<div class="stx-roster" aria-label="اللاعبين"></div>
<div class="stx-mid">
<div class="stx-led" aria-live="off"><span class="stx-digits" dir="ltr">00:00.000</span><span class="stx-cd" aria-live="assertive"></span></div>
<p class="stx-hint" aria-live="polite"></p>
<div class="stx-btnwrap"><i class="stx-ring" aria-hidden="true"></i>${btn}</div>
</div>
</div>
</div>`;
  }
  function paintRoster(el, v) {
    const box = el.querySelector(".stx-roster");
    if (!box) return;
    const run = v.ph === "run";
    const ps = v.ps || [];
    const root = el.querySelector(".stx-play");
    if (root && root.dataset.n !== String(ps.length)) root.dataset.n = ps.length;
    const meId = el._st && el._st.api && el._st.api.me;
    const h =
      ps
        .map((p, i) => {
          const tag = run ? (p.ok ? '<i class="stx-st ok">✓ وقف</i>' : '<i class="stx-st">⏱️ <span>—</span></i>') : p.on === false ? '<i class="stx-st off">منقطع</i>' : '<i class="stx-st">جاهز</i>';
          return `<div class="stx-pc${p.ok ? " ok" : ""}${p.on === false ? " off" : ""}${p.pid === meId ? " me" : ""}" style="--tc:${TC[p.t] || "#2fd3ff"};--i:${i}"><img src="${av(p.av)}" alt=""><b>${esc(p.nm)}${p.pid === meId ? " <small>(أنت)</small>" : ""}</b>${tag}</div>`;
        })
        .join("") + (ps.length === 2 ? '<span class="stx-vs" aria-hidden="true">VS</span>' : "");
    if (box._h !== h) {
      box._h = h;
      box.innerHTML = h;
    }
  }

  /* ---------------- واجهة النتائج ---------------- */
  function card(x, i, final, tg) {
    const dnf = x.ms == null;
    const medal = final && x.rk ? `<span class="stx-rk r${Math.min(4, x.rk)}">${x.rk}</span>` : "";
    return `<article class="stx-card${final && x.rk === 1 ? " win" : ""}${dnf ? " dnf" : ""}" data-pid="${esc(x.pid)}" style="--tc:${TC[x.t] || "#2fd3ff"};--i:${i}">
${medal}${final && x.rk === 1 ? '<span class="stx-crown" aria-hidden="true">👑</span>' : ""}
<div class="stx-who"><img src="${av(x.av)}" alt=""><b>${esc(x.nm)}</b></div>
<div class="stx-vals"><div class="stx-v"><small>⏱️ الوقت المسجل</small><b class="stx-num" dir="ltr">${dnf ? "لم يُنهِ" : fmt(x.ms)}</b></div>
<div class="stx-v stx-dv"><small>🎯 الفرق عن الهدف</small><b class="stx-num${x.rk === 1 ? " best" : ""}" dir="ltr">${dnf ? "—" : sec(x.d) + " ث"}</b></div></div>
<div class="stx-cover" aria-hidden="true"><span>?</span></div>
</article>`;
  }
  function resHTML(v, api) {
    const final = v.ph === "final";
    const by = {};
    v.res.forEach((x) => (by[x.pid] = x));
    const list = final ? v.res : v.ord.map((p) => by[p]);
    const W = v.res.filter((x) => x.rk === 1);
    const n = list.length;
    const win = W.length
      ? `<div class="stx-winbox"><span class="stx-wcrown" aria-hidden="true">👑</span><div class="stx-wav">${W.map((x) => `<img src="${av(x.av)}" alt="">`).join("")}</div><b>${v.tie ? "تعادل! " : ""}${W.map((x) => esc(x.nm)).join(" و")}</b><small>${v.tie ? "نفس الفرق بالضبط، الكل فايز" : "الأقرب للوقت المطلوب"}</small></div>`
      : `<div class="stx-winbox"><b>ما أحد أنهى</b></div>`;
    return `<div class="stx stx-res${final ? " stx-final" : " stx-rev"}" data-n="${n}">
<header class="stx-hd"><h2 class="stx-title"><span class="stx-ic" aria-hidden="true">⏱️</span>وقفها صح!</h2><p class="stx-sub">${final ? (v.tie ? "🏆 تعادل على المركز الأول!" : "🏆 الترتيب النهائي") : "🎬 كشف النتائج…"}</p></header>
<div class="stx-rbody">
<aside class="stx-side"><div class="stx-tgt"><span>🎯 الوقت المطلوب</span><b class="stx-num" dir="ltr">${fmt(v.tg)}</b></div>${final ? win : `<p class="stx-muted stx-revhint">البطاقات تنكشف وحدة وحدة…</p>`}</aside>
<div class="stx-grid c${n}">${list.map((x, i) => card(x, i, final, v.tg)).join("")}</div>
</div></div>`;
  }

  /* ---------------- الحلقة الزمنية (بدون اعتماد على setInterval لحساب الوقت) ---------------- */
  function loop(el) {
    const st = el._st;
    if (st.raf) return;
    const step = () => {
      st.raf = 0;
      if (!el.isConnected || !st.v) return;
      frame(el, st.v, st.api);
      st.raf = requestAnimationFrame(step);
    };
    st.raf = requestAnimationFrame(step);
  }
  function frame(el, v, api) {
    const st = el._st;
    const now = api.now();
    if (v.ph === "ready") {
      const h = el.querySelector(".stx-hint");
      if (h && !h._s) {
        h._s = 1;
        h.textContent = "استعدوا… الوقت المطلوب يطلع للكل مع بداية العد";
      }
      return;
    }
    if (v.ph === "run") {
      const el0 = now - v.t0;
      const dg = el.querySelector(".stx-digits"),
        cd = el.querySelector(".stx-cd"),
        hint = el.querySelector(".stx-hint"),
        b = el.querySelector('[data-stx="stop"]');
      const led = el.querySelector(".stx-led");
      let txt, cdt, ht, mode;
      if (el0 < 0) {
        const k = Math.ceil(-el0 / 1000);
        cdt = k > 3 ? "3" : String(k);
        txt = "00:00.000";
        ht = "استعد… المؤقت يبدأ من الصفر";
        mode = "cd";
        if (st.lastCd !== cdt) {
          st.lastCd = cdt;
          api.sfx.count && api.sfx.count();
        }
      } else if (el0 < v.vis) {
        cdt = "";
        txt = fmt(el0);
        ht = "الأرقام تختفي بعد 3 ثواني… والمؤقت يكمل";
        mode = "show";
        if (st.lastCd !== "go") {
          st.lastCd = "go";
          api.sfx.go && api.sfx.go();
        }
      } else {
        cdt = "";
        txt = "--:--.---";
        ht = "⏳ الوقت مخفي والمؤقت شغّال… وقّف لما تحس إنك وصلت";
        mode = "hid";
        if (st.lastCd !== "hid") {
          st.lastCd = "hid";
          api.sfx.hide && api.sfx.hide();
        }
      }
      const me = v.me;
      /* إذا ما وصل تأكيد التسجيل خلال 3 ثواني (انقطاع)، يرجع الزر عشان يقدر يعيد (التكرار ينرفض عند الهوست) */
      if (st.sent && me && !me.done && st.sentAt && performance.now() - st.sentAt > 3000) st.sent = 0;
      const done = !!(me && (me.done || st.sent));
      if (done) ht = "✓ تم تسجيل إيقافك · ننتظر باقي اللاعبين… النتائج تطلع لما يوقف الكل";
      else if (me && !me.in) ht = "دخلت بعد البداية: تابع، وتلعب الجولة الجاية";
      if (dg && dg.textContent !== txt) dg.textContent = txt;
      if (cd && cd.textContent !== cdt) cd.textContent = cdt;
      if (hint && hint.textContent !== ht) hint.textContent = ht;
      if (led && led.dataset.m !== mode) led.dataset.m = mode;
      if (b) {
        const can = mode !== "cd" && !done;
        if (b.disabled === can) b.disabled = !can;
        const lab = done ? "✓ تم تسجيل إيقافك" : mode === "cd" ? "استعد…" : "إيقاف المؤقت";
        const bl = b.querySelector("b");
        if (bl && bl.textContent !== lab) bl.textContent = lab;
        b.classList.toggle("done", done);
      }
      return;
    }
    if (v.ph === "rev") {
      const k = Math.floor((now - v.revAt) / v.step);
      const cards = el.querySelectorAll(".stx-card");
      cards.forEach((c, i) => {
        const on = i <= k;
        if (on && !c.classList.contains("shown")) {
          c.classList.add("shown");
          if (i > (st.seen == null ? -1 : st.seen)) {
            st.seen = i;
            api.sfx.pop && api.sfx.pop();
          }
        }
      });
    }
  }
  function bind(el) {
    if (el._stxB) return;
    el._stxB = 1;
    el.addEventListener("click", (e) => {
      const b = e.target.closest('[data-stx="stop"]');
      if (!b || b.disabled) return;
      const st = el._st;
      if (!st || !st.v || st.v.ph !== "run" || st.sent) return;
      const ms = Math.round(st.api.now() - st.v.t0);
      if (ms < 0) return;
      st.sent = 1;
      st.sentAt = performance.now();
      b.disabled = true;
      st.api.sfx.lockIn && st.api.sfx.lockIn();
      st.api.send("stop", ms);
    });
  }
})();
