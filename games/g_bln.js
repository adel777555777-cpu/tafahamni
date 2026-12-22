/* =====================================================================
   بالونة الحظ 🎈 — لعبة مخاطرة جماعية
   كل لاعب ينفخ بالونته بضغطة منفاخ وحدة كل مرة. كل بالونة لها نقطة انفجار سرية
   مستقلة (يختارها جهاز الهوست عشوائيًا قبل الجولة، وما تنرسل لأي جهاز أبد).
   اللاعب يضغط «انتهيت» ويأكّد عشان يثبت حجمها. أكبر بالونة سليمة تفوز، والمنفجرة تخسر.

   القواعد المعتمدة (المواصفات طلبت تحديدها):
   • كل نفخة = زيادة وحدة بنفس المقدار للكل.
   • نقطة الانفجار: رقم عشوائي عادل بين MINP و MAXP لكل لاعب لحاله.
   • التعادل على أكبر بالونة سليمة = الكل فايز (قاعدة المنصة: بدون قرعة).
   • إذا انفجرت كل البالونات (أو ما نفخ أحد) = ما فيه فائز.
   • إذا خلص الوقت قبل «انتهيت» = الحجم يتثبت تلقائيًا (ما يخسر).
   • الفرق: كل لاعب له بالونة، والفريق اللي عنده أكبر بالونة سليمة ياخذ الفوز لمحفظة الفريق.

   الموثوقية: جهاز الهوست هو المرجع. كل نفخة لها رقم طلب فريد، والتكرار ينرفض (ما تنحسب مرتين).
   الأحجام ما تنرسل لأحد قبل الكشف، حتى الهوست يشوف الحالة بس (ينفخ/انتهى/انفجرت).
   ===================================================================== */
(function () {
  "use strict";
  const N = window.NET;
  if (!N) return;
  const { esc, TC } = N;
  const CD = 3200; /* عد تنازلي قبل البداية */
  const MINP = 3,
    MAXP = 26; /* نقطة الانفجار السرية بين 3 و26 نفخة */
  const VMAX = 26; /* أقصى حجم مرسوم (نفس المقياس للكل) */
  const REV = 3400; /* مدة الكشف الجماعي */
  const WIN_PTS = 100;
  const av = (k) => (k ? "img/ui/av_" + String(k).replace(/[^a-z]/g, "") + ".webp" : "img/duck.webp");
  const rint = (k) => {
    try {
      const a = new Uint32Array(1);
      crypto.getRandomValues(a);
      return a[0] % k;
    } catch (e) {
      return Math.floor(Math.random() * k);
    }
  };
  const M$ = (p) => {
    const T = window.TFH_MONEY;
    const r = T ? T.rate("bln") : 1;
    const v = Math.round((+p || 0) * r);
    return T ? T.fmt(v) : String(v);
  };
  const scaleOf = (n) => 0.34 + 0.66 * Math.min(VMAX, Math.max(0, n)) / VMAX;

  function roster(ctx) {
    return N.SD().flatMap((t) => ctx.team(t).map((p) => ({ pid: p.pid, t, nm: p.name, av: p.av || "" })));
  }
  function newRound(G) {
    G.ph = "ready";
    G.gid = N.rid(6);
    G.pl = [];
    G.st = {};
    G.th = {};
    G.t0 = 0;
    G.until = 0;
    G.res = null;
    G.revAt = 0;
    G.applied = [];
  }
  function allDone(G) {
    return G.pl.every((p) => G.st[p.pid] && G.st[p.pid].s !== "inf");
  }
  function rank(G) {
    const R = G.pl.map((p) => {
      const s = G.st[p.pid] || { n: 0, s: "stop" };
      return { pid: p.pid, t: p.t, nm: p.nm, av: p.av, n: s.n, s: s.s, auto: s.auto ? 1 : 0 };
    });
    /* السليمة أول (الأكبر فوق)، والمنفجرة بعدها */
    R.sort((a, b) => (a.s === "burst") - (b.s === "burst") || b.n - a.n);
    let r = 0,
      prev = null;
    R.forEach((x, i) => {
      if (x.s === "burst") x.rk = 0;
      else {
        if (prev === null || x.n !== prev) r = i + 1;
        x.rk = r;
        prev = x.n;
      }
    });
    const top = R.find((x) => x.s !== "burst");
    R.forEach((x) => (x.win = top && top.n > 0 && x.s !== "burst" && x.n === top.n ? 1 : 0));
    return R;
  }
  function finish(G, ctx, why) {
    if (G.ph !== "run") return false;
    G.pl.forEach((p) => {
      const s = G.st[p.pid];
      if (s && s.s === "inf") {
        s.s = "stop";
        s.auto = 1;
      }
    });
    G.res = rank(G);
    G.ph = "rev";
    G.revAt = ctx.now() + 400;
    const W = G.res.filter((x) => x.win);
    [...new Set(W.map((x) => x.t))].forEach((t) => {
      if (ctx.add(t, WIN_PTS, "بالونة الحظ: أكبر بالونة سليمة", `bln:${G.gid}:${t}`)) G.applied.push([t, WIN_PTS]);
    });
    ctx.log(`🎈 بالونة الحظ: ${why} · ${W.length ? (W.length > 1 ? "تعادل: " : "الفائز: ") + W.map((x) => x.nm).join(" و") : "ما فيه فائز"}`, "sys");
    return true;
  }

  N.reg({
    id: "bln",
    title: "بالونة الحظ",
    skin: "gx-bln",
    /* مراكز الجائزة: حجم البالونة السليمة، والمنفجرة ما لها مركز */
    standing(G) {
      const o = {};
      (G.res || []).forEach((x) => {
        if (x.s !== "burst" && x.n > 0 && (o[x.t] == null || x.n > o[x.t])) o[x.t] = x.n;
      });
      return o;
    },
    how: "كل لاعب ينفخ بالونته <b>بضغطة وحدة كل مرة</b>. كل بالونة ممكن <b>تنفجر في أي لحظة</b> ولا أحد يعرف متى. اضغط <b>«انتهيت»</b> لما تكتفي عشان تحتفظ بحجمها. <b>أكبر بالونة سليمة تفوز</b>، والمنفجرة تخسر مهما كبرت. ما أحد يشوف بالونات الباقين لين الكشف.",
    defaults: () => ({ lim: 45 }),
    setupHTML(o) {
      return `<div class="nx-opts"><b>الوقت</b><div class="seg2">${[30, 45, 60].map((v) => `<button type="button" data-nx="opt" data-k="lim" data-v="${v}" aria-pressed="${String(o.lim) === String(v)}">${v} ثانية</button>`).join("")}</div></div>`;
    },
    check(ctx) {
      return roster(ctx).length < 2 ? "تحتاج لاعبين اثنين على الأقل" : "";
    },
    init(ctx, o) {
      const G = { o: { lim: [30, 45, 60].includes(+o.lim) ? +o.lim : 45 } };
      newRound(G);
      return G;
    },
    view(G, who, ctx) {
      const host = who.role === "host";
      const now = ctx.now();
      const v = { ph: G.ph, md: N.MODE ? N.MODE.md : "", t0: G.t0, until: G.until, vmax: VMAX };
      const list = G.ph === "ready" ? roster(ctx) : G.pl;
      /* الحالة بس (بدون أحجام) */
      v.ps = list.map((p) => ({ pid: p.pid, t: p.t, nm: p.nm, av: p.av, s: G.st[p.pid] ? G.st[p.pid].s : "ready", on: ctx.online(p.pid) }));
      if (who.role === "player" && N.isSeat(who.side)) {
        const inR = G.ph === "ready" || G.pl.some((p) => p.pid === who.pid);
        const s = G.st[who.pid];
        v.me = { in: inR ? 1 : 0, n: s ? s.n : 0, s: s ? s.s : "ready", rq: s ? s.rq : "", t: who.side };
      }
      if (G.ph === "rev" || G.ph === "final") {
        v.res = G.res.map((x) => Object.assign({}, x));
        v.revAt = G.revAt;
        v.prize = WIN_PTS;
      }
      if (G.ph === "final") v.final = true;
      if (host) {
        v.status = list.map((p) => {
          const s = G.st[p.pid];
          const x = G.ph === "run" ? (!s || s.s === "inf" ? (now < G.t0 ? "استعداد" : "ينفخ…") : s.s === "burst" ? "💥 انفجرت" : "✓ انتهى") : G.ph === "ready" ? "جاهز" : "—";
          return { pid: p.pid, sd: p.t, r: "ينفخ", x, ok: !!(s && s.s !== "inf"), now: G.ph === "run" && (!s || s.s === "inf") };
        });
        v.ctl =
          G.ph === "ready"
            ? [{ c: "start", t: "▶ ابدأ النفخ" }]
            : G.ph === "run"
              ? [{ c: "force", t: "⏭ أنهِ الجولة الحين (البالونات تتثبت)", ghost: true }]
              : G.ph === "rev"
                ? [{ c: "show", t: "⏩ اكشف الحين", ghost: true }]
                : [{ c: "redo", t: "🔁 إعادة الجولة (تنسحب المكافأة)", ghost: true }];
      }
      return v;
    },
    act(G, who, a, d, ctx) {
      if (a !== "pump" && a !== "done") return "";
      if (!N.isSeat(who.side)) return "المتفرج يشاهد بس";
      if (G.ph !== "run") return G.ph === "ready" ? "انتظر البداية" : "انتهت الجولة";
      if (!G.pl.some((p) => p.pid === who.pid)) return "دخلت بعد البداية، تلعب الجولة الجاية";
      if (ctx.now() < G.t0) return "لسه ما بدأت";
      const s = G.st[who.pid];
      if (!s) return "";
      if (s.s === "burst") return "بالونتك انفجرت";
      if (s.s === "stop") return "ثبّتت بالونتك";
      if (a === "pump") {
        const id = String(d == null ? "" : d).slice(0, 40);
        /* نفس الطلب مرتين (نقر مزدوج أو إعادة إرسال) = ما ينحسب */
        if (id && id === s.rq) return true;
        s.rq = id;
        s.n++;
        if (s.n >= G.th[who.pid]) {
          s.s = "burst";
          ctx.log(`💥 بالونة ${who.name} انفجرت`, "act");
        }
      } else {
        s.s = "stop";
        ctx.log(`✓ ${who.name} ثبّت بالونته`, "act");
      }
      if (allDone(G)) finish(G, ctx, "خلص الكل");
      return true;
    },
    ctl(G, c, d, ctx) {
      const now = ctx.now();
      if (c === "start" && G.ph === "ready") {
        const R = roster(ctx);
        if (R.length < 2) return "تحتاج لاعبين اثنين على الأقل";
        G.pl = R;
        G.st = {};
        G.th = {};
        R.forEach((p) => {
          G.st[p.pid] = { n: 0, s: "inf", rq: "" };
          G.th[p.pid] = MINP + rint(MAXP - MINP + 1);
        });
        G.t0 = Math.round(now + CD);
        G.until = G.t0 + G.o.lim * 1000;
        G.ph = "run";
        ctx.log("🎈 بالونة الحظ: بدأ النفخ", "sys");
        return true;
      }
      if (c === "force" && G.ph === "run") return finish(G, ctx, "الهوست أنهى الجولة");
      if (c === "show" && G.ph === "rev") {
        G.revAt = now - REV;
        return true;
      }
      if (c === "redo" && (G.ph === "final" || G.ph === "rev")) {
        (G.applied || []).forEach(([t, p]) => ctx.add(t, -p, "إعادة بالونة الحظ: سحب المكافأة"));
        newRound(G);
        ctx.log("الهوست أعاد «بالونة الحظ»", "sys");
        return true;
      }
      return "";
    },
    tick(G, ctx) {
      const now = ctx.now();
      if (G.ph === "run" && now > G.until) return finish(G, ctx, "خلص الوقت");
      if (G.ph === "rev" && now > G.revAt + REV) {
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
        el.innerHTML = '<div class="bl"><p class="bl-muted">…</p></div>';
        return;
      }
      const me = v.me || null;
      const mode = v.ph === "rev" || v.ph === "final" ? v.ph : me && me.in ? (v.ph === "ready" ? "pready" : me.s === "inf" ? "play" : me.s === "burst" ? "burst" : "wait") : "watch";
      const key = [mode, v.t0 || 0, v.revAt || 0, api.role].join("|");
      if (st.key !== key) {
        const was = st.key ? st.key.split("|")[0] : "";
        st.key = key;
        st.conf = 0;
        el.innerHTML = mode === "rev" || mode === "final" ? resHTML(v, api) : mode === "play" || mode === "pready" ? playHTML(v, api) : waitHTML(v, api, mode);
        if (mode === "burst" && was === "play") {
          sfx(api, "boom");
          try {
            navigator.vibrate && navigator.vibrate(120);
          } catch (e) {}
        }
        if (mode === "wait" && was === "play") sfx(api, "lockIn");
        if (mode === "rev") sfx(api, "drum");
        if (mode === "final" && was === "rev") sfx(api, "fanfare");
      }
      paint(el, v, api);
      loop(el);
    },
  });

  const sfx = (api, k) => {
    try {
      api.sfx[k] && api.sfx[k]();
    } catch (e) {}
  };

  /* ---------------- الرسومات ---------------- */
  function balloonSVG(col, label) {
    return `<svg class="bl-bal" viewBox="0 0 200 260" aria-hidden="true"><defs><radialGradient id="blg${col.replace(/[^a-z0-9]/gi, "")}" cx="38%" cy="32%" r="70%"><stop offset="0" stop-color="#fff" stop-opacity=".55"/><stop offset=".18" stop-color="${col}" stop-opacity=".95"/><stop offset="1" stop-color="${col}"/></radialGradient></defs>
<path d="M100 8C48 8 14 50 14 104c0 58 46 104 80 118h12c34-14 80-60 80-118C186 50 152 8 100 8z" fill="url(#blg${col.replace(/[^a-z0-9]/gi, "")})"/>
<path d="M100 8C48 8 14 50 14 104c0 58 46 104 80 118h12c34-14 80-60 80-118C186 50 152 8 100 8z" fill="#000" opacity=".12" transform="translate(6 4)" style="mix-blend-mode:multiply"/>
<ellipse cx="66" cy="60" rx="22" ry="34" fill="#fff" opacity=".32" transform="rotate(-28 66 60)"/>
<path d="M91 222h18l-4 12h-10z" fill="${col}"/>
${label ? `<text x="100" y="118" text-anchor="middle" font-size="26" font-weight="800" fill="#fff" opacity=".42" font-family="Tajawal, sans-serif">${label}</text>` : ""}
</svg>`;
  }
  function burstSVG(col) {
    return `<svg class="bl-burst" viewBox="0 0 200 260" aria-hidden="true">
<g fill="${col}"><path d="M70 70l30-30 8 40z"/><path d="M120 60l40 10-30 26z"/><path d="M60 120l-30 24 40 6z"/><path d="M140 120l34 18-38 10z"/><path d="M96 150l8 40-24-14z"/><path d="M110 100l20 30-34 0z" opacity=".8"/></g>
<g stroke="#ffd25a" stroke-width="5" stroke-linecap="round"><path d="M100 30v-18"/><path d="M40 60l-14-12"/><path d="M160 60l14-12"/><path d="M30 130h-20"/><path d="M170 130h20"/></g>
<path d="M95 220h10l-2 10h-6z" fill="${col}"/></svg>`;
  }
  function pumpSVG() {
    return `<svg class="bl-pump" viewBox="0 0 160 150" aria-hidden="true">
<ellipse cx="80" cy="140" rx="64" ry="8" fill="#000" opacity=".35"/>
<rect x="34" y="122" width="92" height="16" rx="6" fill="#1b1430" stroke="#ffd25a" stroke-width="3"/>
<g class="bl-handle"><rect x="76" y="14" width="8" height="52" fill="#8b8b9a"/><rect x="40" y="6" width="80" height="16" rx="8" fill="#2a1d44" stroke="#ff3b4e" stroke-width="3"/><rect x="34" y="7" width="14" height="14" rx="5" fill="#ff3b4e"/><rect x="112" y="7" width="14" height="14" rx="5" fill="#ff3b4e"/></g>
<rect x="56" y="56" width="48" height="70" rx="10" fill="#14101f" stroke="#ffd25a" stroke-width="3"/>
<path d="M70 92l10-10 10 10-10 8z" fill="#ffd25a"/>
</svg>`;
  }
  const colOf = (t) => TC[t] || "#ff3b4e";

  /* ---------------- شاشة النفخ ---------------- */
  function playHTML(v, api) {
    const me = v.me;
    const col = colOf(me.t);
    return `<div class="bl bl-play">
<header class="bl-hd"><h2 class="bl-title"><img src="img/bln_title.webp" alt="بالونة الحظ"></h2><div class="bl-timer"><span>⏱️</span><b class="bl-num" data-bl="time" dir="ltr">--</b></div></header>
<div class="bl-arena">
<aside class="bl-ros"><h4>المتنافسون</h4><div data-bl="ros"></div></aside>
<div class="bl-stage">
<div class="bl-cd" data-bl="cd" aria-live="assertive"></div>
<div class="bl-balwrap" data-bl="bal" style="--s:${scaleOf(me.n)}">${balloonSVG(col, "تفهمني")}<i class="bl-str" aria-hidden="true"></i></div>
${pumpSVG()}
</div>
<aside class="bl-me"><div class="bl-mecard"><img src="${av((v.ps.find((p) => p.pid === api.me) || {}).av)}" alt=""><b>${esc((v.ps.find((p) => p.pid === api.me) || {}).nm || "")}</b></div><div class="bl-cnt"><small>عدد النفخات</small><b class="bl-num" data-bl="n">${me.n}</b></div><div class="bl-ok"><small>الحالة</small><b>بالونتك سليمة</b></div></aside>
</div>
<div class="bl-btns"><button type="button" class="bl-pumpb" data-bl="pump" disabled><b>انفخ</b><span aria-hidden="true">🎈</span></button><button type="button" class="bl-doneb" data-bl="done" disabled>انتهيت 🏁</button></div>
<p class="bl-hint" data-bl="hint">استعد…</p>
<div class="bl-conf" data-bl="conf" hidden role="dialog" aria-modal="true" aria-label="تأكيد الانتهاء"><div class="bl-confbox"><div class="bl-warn" aria-hidden="true">⚠️</div><h3>هل أنت متأكد؟</h3><p>لن تتمكن من النفخ مجددًا</p><div class="bl-confbal" style="--s:.8">${balloonSVG(col, "")}</div><div class="bl-confrow"><button type="button" class="bl-doneb" data-bl="keep">استمرار النفخ</button><button type="button" class="bl-pumpb sm" data-bl="sure"><b>انتهيت ✓</b></button></div></div></div>
</div>`;
  }
  /* ---------------- الانتظار / الانفجار / المشاهدة ---------------- */
  function waitHTML(v, api, mode) {
    const me = v.me;
    const col = me ? colOf(me.t) : "#ff3b4e";
    const head = mode === "burst" ? `<h3 class="bl-sub bl-bad">💥 انفجرت بالونتك!</h3><p class="bl-muted">للأسف خسرت هالجولة… تابع الباقين</p>` : mode === "wait" ? `<h3 class="bl-sub">⏳ انتظار باقي اللاعبين</h3><p class="bl-muted">تم تثبيت بالونتك · ما تقدر تنفخ مرة ثانية</p>` : `<h3 class="bl-sub">👀 اللاعبين ينفخون…</h3><p class="bl-muted">الأحجام تنكشف للكل بعد ما يخلصون</p>`;
    const big = mode === "burst" ? `<div class="bl-balwrap bl-dead" style="--s:.8">${burstSVG(col)}</div>` : mode === "wait" ? `<div class="bl-balwrap" style="--s:${scaleOf(me.n)}">${balloonSVG(col, "تفهمني")}</div><div class="bl-saved"><b>${esc((v.ps.find((p) => p.pid === api.me) || {}).nm || "")}</b><span>✓ انتهيت · ${me.n} نفخة</span></div>` : "";
    return `<div class="bl bl-wait">
<header class="bl-hd"><h2 class="bl-title"><img src="img/bln_title.webp" alt="بالونة الحظ"></h2></header>
${head}
<div class="bl-warena">${big ? `<div class="bl-wbal">${big}</div>` : ""}<div class="bl-stlist"><h4>حالة اللاعبين</h4><div data-bl="ros"></div></div></div>
<div class="bl-left"><span>⏱️ الوقت المتبقي</span><b class="bl-num" data-bl="time" dir="ltr">--</b></div>
<p class="bl-tip">💡 لا يمكن النفخ بعد اختيار «انتهيت»</p>
</div>`;
  }
  function rosHTML(v, api) {
    return v.ps
      .map((p) => {
        const tag = p.s === "inf" ? '<i class="bl-tag inf">🎈 ينفخ الآن</i>' : p.s === "stop" ? '<i class="bl-tag ok">✓ انتهى</i>' : p.s === "burst" ? '<i class="bl-tag bad">💥 انفجرت</i>' : '<i class="bl-tag">جاهز</i>';
        return `<div class="bl-pc${p.pid === api.me ? " me" : ""}${p.on === false ? " off" : ""}" style="--tc:${colOf(p.t)}"><img src="${av(p.av)}" alt=""><b>${esc(p.nm)}</b>${tag}</div>`;
      })
      .join("");
  }
  /* ---------------- النتائج ---------------- */
  function resHTML(v, api) {
    const final = v.ph === "final";
    const R = v.res;
    const W = R.filter((x) => x.win);
    const lab = (x) => (x.s === "burst" ? '<span class="bl-rl bad">خاسر 💥</span>' : x.win ? '<span class="bl-rl win">الفائز 👑</span>' : `<span class="bl-rl">المركز ${["", "الأول", "الثاني", "الثالث", "الرابع", "الخامس", "السادس"][x.rk] || x.rk}</span>`);
    const cols = R.map(
      (x, i) => `<div class="bl-col${x.win && final ? " win" : ""}${x.s === "burst" ? " dead" : ""}" style="--tc:${colOf(x.t)};--i:${i};--s:${x.s === "burst" ? 0.7 : scaleOf(x.n)}">
${x.win && final ? '<span class="bl-crown" aria-hidden="true">👑</span>' : ""}<img class="bl-cav" src="${av(x.av)}" alt=""><b class="bl-cnm">${esc(x.nm)}</b>
<div class="bl-cbal">${x.s === "burst" ? burstSVG(colOf(x.t)) : balloonSVG(colOf(x.t), "")}</div>
<div class="bl-cinfo">${final ? lab(x) : ""}<small>عدد النفخات</small><b class="bl-num">${final ? x.n : "?"}</b>${final && x.auto ? '<small class="bl-auto">تثبّت تلقائيًا</small>' : ""}</div></div>`,
    ).join("");
    const win = final ? (W.length ? `<div class="bl-prize"><small>${W.length > 1 ? "تعادل! مكافأة الفوز لكل فائز" : "مكافأة الفائز"}</small><b>${W.map((x) => esc(x.nm)).join(" و")}</b><span class="bl-num" dir="ltr">${M$(v.prize)}</span></div>` : `<div class="bl-prize"><b>ما فيه فائز</b><small>كل البالونات انفجرت أو ما أحد نفخ</small></div>`) : `<p class="bl-muted bl-revtxt">🥁 كشف البالونات…</p>`;
    return `<div class="bl bl-res${final ? " fin" : " rev"}">
<header class="bl-hd"><h2 class="bl-title"><img src="img/bln_title.webp" alt="بالونة الحظ"></h2><p class="bl-sub">🏆 نتائج الجولة</p></header>
<div class="bl-cols c${R.length}">${cols}</div>
${win}
</div>`;
  }

  /* ---------------- تحديث مستمر ---------------- */
  function paint(el, v, api) {
    const st = el._st;
    const ros = el.querySelector('[data-bl="ros"]');
    if (ros) {
      const h = rosHTML(v, api);
      if (ros._h !== h) {
        ros._h = h;
        ros.innerHTML = h;
      }
    }
    const me = v.me;
    if (me && v.ph === "run" && me.s === "inf") {
      const nEl = el.querySelector('[data-bl="n"]');
      if (nEl && nEl.textContent !== String(me.n)) {
        nEl.textContent = me.n;
        const b = el.querySelector('[data-bl="bal"]');
        if (b) {
          b.style.setProperty("--s", scaleOf(me.n));
          b.classList.remove("grow");
          void b.offsetWidth;
          b.classList.add("grow");
        }
      }
      /* وصل تأكيد النفخة: نفتح الزر للنفخة الجاية */
      if (st.wait && me.rq === st.wait) st.wait = "";
    }
  }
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
    const tEl = el.querySelector('[data-bl="time"]');
    if (tEl && v.ph === "run") {
      const left = Math.max(0, Math.ceil((v.until - Math.max(now, v.t0)) / 1000));
      const s = "00:" + String(left).padStart(2, "0");
      if (tEl.textContent !== s) tEl.textContent = s;
    }
    if (v.ph === "rev") {
      const k = Math.min(1, Math.max(0, (now - v.revAt) / 2600));
      el.querySelectorAll(".bl-col").forEach((c) => c.style.setProperty("--k", k.toFixed(3)));
    }
    const me = v.me;
    if (!me || !me.in) return;
    const cd = el.querySelector('[data-bl="cd"]');
    const pb = el.querySelector('[data-bl="pump"]'),
      db = el.querySelector('[data-bl="done"]'),
      hint = el.querySelector('[data-bl="hint"]');
    let pre = v.ph === "ready" || now < v.t0;
    if (cd) {
      const t = v.ph === "ready" ? "استعد…" : pre ? String(Math.max(1, Math.ceil((v.t0 - now) / 1000))) : "";
      if (cd.textContent !== t) {
        cd.textContent = t;
        if (t && /\d/.test(t)) sfx(api, "count");
        else if (!t && v.ph === "run") sfx(api, "go");
      }
      cd.classList.toggle("on", !!t);
    }
    /* لو ما وصل تأكيد النفخة خلال ثانيتين (تقطع الشبكة) نفتح الزر، والتكرار ينرفض عند الهوست */
    if (st.wait && performance.now() - st.waitAt > 2000) st.wait = "";
    const can = v.ph === "run" && !pre && me.s === "inf";
    if (pb) {
      const dis = !can || !!st.wait || !!st.conf;
      if (pb.disabled !== dis) pb.disabled = dis;
    }
    if (db) {
      const dis = !can || !!st.conf;
      if (db.disabled !== dis) db.disabled = dis;
    }
    if (hint) {
      const h = pre ? "النفخ يبدأ مع نهاية العد…" : "كل ضغطة تكبّرها… ووقّف قبل لا تنفجر!";
      if (hint.textContent !== h) hint.textContent = h;
    }
  }
  function bind(el) {
    if (el._blB) return;
    el._blB = 1;
    el.addEventListener("click", (e) => {
      const b = e.target.closest("[data-bl]");
      if (!b || b.disabled) return;
      const st = el._st,
        v = st && st.v,
        api = st && st.api;
      if (!v || !api) return;
      const k = b.dataset.bl;
      if (k === "pump") {
        if (st.wait || st.conf) return;
        st.k = (st.k || 0) + 1;
        const id = (api.me || "p") + ":" + v.t0 + ":" + st.k;
        st.wait = id;
        st.waitAt = performance.now();
        b.disabled = true;
        const root = el.querySelector(".bl-play");
        if (root) {
          root.classList.remove("pumping");
          void root.offsetWidth;
          root.classList.add("pumping");
        }
        sfx(api, "hide");
        api.send("pump", id);
      } else if (k === "done") {
        st.conf = 1;
        const c = el.querySelector('[data-bl="conf"]');
        if (c) c.hidden = false;
        sfx(api, "open");
      } else if (k === "keep") {
        st.conf = 0;
        const c = el.querySelector('[data-bl="conf"]');
        if (c) c.hidden = true;
        sfx(api, "tap");
      } else if (k === "sure") {
        const c = el.querySelector('[data-bl="conf"]');
        if (c) c.hidden = true;
        api.send("done", 1);
      }
    });
  }
})();
