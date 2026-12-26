/* =====================================================================
   بالونة الحظ 🎈 — لعبة مخاطرة جماعية
   العدالة: كل البالونات بنفس التحمّل بالضبط. أول 16 نفخة أمان للكل، وبعدها فيه
   نقطة انفجار سرية وحدة مشتركة للجميع (يختارها الهوست وما تنرسل لأي جهاز).
   اللاعب يضغط «انتهيت» ويأكّد عشان يثبت حجمها. أكبر بالونة سليمة تفوز، والمنفجرة تخسر.

   القواعد المعتمدة (المواصفات طلبت تحديدها):
   • كل نفخة = زيادة وحدة بنفس المقدار للكل.
   • نقطة الانفجار: رقم واحد لكل اللاعبين بين SAFE+1 و MAXP.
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
  const SAFE = 16, /* كل بالونة تتحمل 16 نفخة أكيد */
    MAXP = 30; /* وبعدها تنفجر بنفس الرقم عند الكل (17 إلى 30) */
  const VMAX = 30; /* أقصى حجم مرسوم (نفس المقياس للكل) */
  const REV = 3400; /* مدة الكشف الجماعي */
  const WIN_PTS = 100;
  const av = (k) => (k ? "img/ui/av_" + String(k).replace(/[^a-z]/g, "") + ".webp" : "img/ui/av_blue.webp");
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
    /* الأعداد سر وقت اللعب (عشان ما تنكشف نقطة الانفجار)، نعرض الحالة بس */
    live(G) {
      const o = {},
        end = G.ph === "rev" || G.ph === "final";
      (G.pl || []).forEach((p) => {
        const s = G.st[p.pid] || {};
        const x = s.s === "burst" ? [0, "💥"] : end ? [G.ph === "final" ? s.n || 0 : 0, G.ph === "final" ? "🎈 " + (s.n || 0) : "؟"] : s.s === "stop" ? [0, "✓"] : [0, "🎈"];
        if (!o[p.t] || x[0] > o[p.t][0]) o[p.t] = x;
      });
      return o;
    },
    preload: () => load3d().catch(() => {}),
    /* مراكز الجائزة: حجم البالونة السليمة، والمنفجرة ما لها مركز */
    standing(G) {
      const o = {};
      (G.res || []).forEach((x) => {
        if (x.s !== "burst" && x.n > 0 && (o[x.t] == null || x.n > o[x.t])) o[x.t] = x.n;
      });
      return o;
    },
    how: "",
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
      const v = { ph: G.ph, md: N.MODE ? N.MODE.md : "", t0: G.t0, until: G.until, vmax: VMAX, safe: SAFE };
      const list = G.ph === "ready" ? roster(ctx) : G.pl;
      /* الحالة بس (بدون أحجام) */
      v.ps = list.map((p) => ({ pid: p.pid, t: p.t, nm: p.nm, av: p.av, s: G.st[p.pid] ? (G.ph === "run" && G.st[p.pid].s === "burst" && p.pid !== who.pid ? "stop" : G.st[p.pid].s) : "ready", on: ctx.online(p.pid) }));
      /* وقت اللعب: يعرفون إن فيه بالونة انفقعت بس بدون اسم صاحبها */
      v.pops = G.ph === "run" ? G.pl.filter((p) => G.st[p.pid] && G.st[p.pid].s === "burst").length : 0;
      if (who.role === "player" && N.isSeat(who.side)) {
        const inR = G.ph === "ready" || G.pl.some((p) => p.pid === who.pid);
        const s = G.st[who.pid];
        v.me = { in: inR ? 1 : 0, n: s ? s.n : 0, s: s ? s.s : "ready", rq: s ? s.rq : "", t: who.side };
      }
      if (G.ph === "rev" || G.ph === "final") {
        v.res = G.res.map((x) => Object.assign({}, x));
        v.revAt = G.revAt;
        v.prize = WIN_PTS;
        v.th = G.pl.length ? G.th[G.pl[0].pid] : 0;
      }
      if (G.ph === "final") v.final = true;
      if (host) {
        v.status = list.map((p) => {
          const s = G.st[p.pid];
          const x = G.ph === "run" ? (!s || s.s === "inf" ? (now < G.t0 ? "استعداد" : "ينفخ…") : "✓ انتهى") : G.ph === "ready" ? "جاهز" : "—";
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
          ctx.log("💥 فيه بالونة انفقعت!", "act");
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
        const lim = SAFE + 1 + rint(MAXP - SAFE);
        R.forEach((p) => {
          G.st[p.pid] = { n: 0, s: "inf", rq: "" };
          G.th[p.pid] = lim;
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
      /* بالونة انفقعت (مو حقتك): إعلان بدون اسم */
    const pops = v.ph === "run" ? v.pops || 0 : 0;
    if (pops > (st.pops || 0) && st.seen === v.t0 && !(v.me && v.me.s === "burst" && st.mode === "play")) {
      sfx(api, "popBal");
      const t = document.createElement("div");
      t.className = "bl-popped";
      t.textContent = "💥 فيه بالونة انفقعت!";
      el.appendChild(t);
      setTimeout(() => t.remove(), 2400);
    }
    st.pops = pops;
    st.seen = v.t0;
    const me = v.me || null;
      const mode = v.ph === "rev" || v.ph === "final" ? v.ph : me && me.in ? (v.ph === "ready" ? "pready" : me.s === "inf" ? "play" : me.s === "burst" ? "burst" : "wait") : "watch";
      const scr = mode === "rev" || mode === "final" ? "res" : mode === "watch" ? "watch" : "me";
      const key = [scr, v.t0 || 0, api.role].join("|");
      if (st.key !== key) {
        st.key = key;
        st.arm = 0;
        drop(st);
        el.innerHTML = scr === "res" ? resHTML(v, api) : playHTML(v, api, scr);
        st.shown = null;
        init3d(el, scr);
        if (scr === "res") sfx(api, "drum");
      }
      const was = st.mode;
      st.mode = mode;
      const root = el.firstElementChild;
      if (root) root.dataset.m = mode;
      if (scr === "me" && was !== mode) {
        if (mode === "burst" && was === "play") {
          sfx(api, "popBal");
          st.g3 && st.g3.pop(0);
          try {
            navigator.vibrate && navigator.vibrate(140);
          } catch (e) {}
        } else if (mode === "burst") st.g3 && st.g3.gone(0);
        if (mode === "wait" && was === "play") sfx(api, "lockIn");
      }
      if (mode === "final" && was === "rev") sfx(api, "fanfare");
      paint(el, v, api);
      loop(el);
    },
  });

  const sfx = (api, k) => {
    try {
      api.sfx[k] && api.sfx[k]();
    } catch (e) {}
  };

  const colOf = (t) => TC[t] || "#ff3b4e";
  /* ---------------- 3D ---------------- */
  const scr3 = {};
  const loadScript = (u) =>
    scr3[u] ||
    (scr3[u] = new Promise((ok, no) => {
      const e = document.createElement("script");
      e.src = u;
      e.onload = ok;
      e.onerror = () => {
        delete scr3[u];
        no(new Error(u));
      };
      document.head.appendChild(e);
    }));
  async function load3d() {
    if (!window.THREE) await loadScript("js/vendor/three.min.js?v=158").catch(() => loadScript("https://cdn.jsdelivr.net/npm/three@0.158.0/build/three.min.js"));
    if (!window.BLN3D) await loadScript("js/bln3d.js?v=" + (window.TFM_BUILD || "1"));
  }
  function drop(st) {
    st.tok = (st.tok || 0) + 1;
    st.g3 && st.g3.dispose();
    st.g3 = null;
  }
  async function init3d(el, scr) {
    const st = el._st,
      tok = st.tok;
    try {
      await load3d();
      if (st.tok !== tok || !el.isConnected) return;
      const v = st.v,
        me = v.me;
      const L = scr === "res" ? v.res.map((x) => ({ col: colOf(x.t) })) : [{ col: colOf(me ? me.t : 1) }];
      st.g3 = window.BLN3D.create(window.THREE, el.querySelector(".bl-cv"), L, { pump: scr !== "res", max: VMAX, safe: SAFE });
      if (scr === "me" && me) {
        st.g3.set(0, me.n);
        st.shown = me.n;
        if (me.s === "burst") st.g3.gone(0);
      }
    } catch (e) {
      console.warn("bln3d", e);
      el.querySelector(".bl-cv") && el.querySelector(".bl-cv").classList.add("off");
    }
  }

  /* ---------------- الشاشات ---------------- */
  function playHTML(v, api, scr) {
    const pips = Array.from({ length: VMAX }, (_, i) => `<i class="${i < SAFE ? "s" : "d"}"></i>`).join("");
    return `<div class="bl bx2">
<div class="bx2-stage"><canvas class="bl-cv" aria-label="البالونة"></canvas>
<div class="bx2-time"><b class="bl-num" data-bl="time" dir="ltr">--</b></div>
<div class="bl-cd" data-bl="cd" aria-live="assertive"></div>
${scr === "me" ? `<div class="bx2-n"><b class="bl-num" data-bl="n">0</b><small>نفخة</small></div><div class="bx2-st" data-bl="st"></div>` : '<div class="bx2-st on">👀 ينفخون…</div>'}
</div>
${scr === "me" ? `<div class="bx2-g" data-bl="g" dir="ltr" aria-hidden="true">${pips}</div>
<div class="bx2-btns"><button type="button" class="bx2-p" data-bl="pump" disabled><b>انفخ</b><kbd>Space</kbd></button><button type="button" class="bx2-d" data-bl="done" disabled><b data-bl="dl">ثبّت ✓</b><kbd>Enter</kbd></button></div>` : ""}
</div>`;
  }
  function rosHTML(v, api) {
    return v.ps.map((p) => `<span class="${p.pid === api.me ? "me" : ""} ${p.s}" style="--tc:${colOf(p.t)}"><img src="${av(p.av)}" alt=""><b>${esc(p.nm)}</b><i>${p.s === "inf" ? "🎈" : p.s === "stop" ? "✓" : p.s === "burst" ? "💥" : ""}</i></span>`).join("");
  }
  function resHTML(v, api) {
    return `<div class="bl bx2 bx2-res"><div class="bx2-stage"><canvas class="bl-cv" aria-label="النتائج"></canvas><div class="bx2-win" data-bl="win"></div>
<div class="bx2-cols" style="--n:${v.res.length}">${v.res.map((x) => `<div class="bx2-c" style="--tc:${colOf(x.t)}"><b class="bl-num" data-c="n">؟</b><span><img src="${av(x.av)}" alt="">${esc(x.nm)}</span></div>`).join("")}</div></div></div>`;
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
    if (me && st.mode !== "rev" && st.mode !== "final") {
      if (st.wait && me.rq === st.wait) st.wait = "";
      const n = me.n;
      if (st.shown !== n) {
        st.shown = n;
        st.g3 && me.s !== "burst" && st.g3.set(0, n);
        if (n > SAFE && me.s === "inf") sfx(api, "creak");
      }
      const nEl = el.querySelector('[data-bl="n"]');
      if (nEl && nEl.textContent !== String(n)) {
        nEl.textContent = n;
        nEl.animate && nEl.animate([{ transform: "scale(1.5)" }, { transform: "scale(1)" }], { duration: 260, easing: "cubic-bezier(.2,1.6,.4,1)" });
      }
      const g = el.querySelector('[data-bl="g"]');
      if (g && g._n !== n) {
        g._n = n;
        [...g.children].forEach((c, i) => c.classList.toggle("on", i < n));
      }
      const s = el.querySelector('[data-bl="st"]');
      if (s) {
        const [c, t] = me.s === "burst" ? ["bad", "💥 انفجرت!"] : me.s === "stop" ? ["ok", `✓ ثبّت على ${n}`] : n >= SAFE ? ["hot", n > SAFE + 5 ? "🔥 خطر كبير!" : "⚠️ ممكن تنفجر!"] : n ? ["ok", "أمان"] : ["", ""];
        if (s._t !== t) (s._t = t), (s.textContent = t), (s.className = "bx2-st" + (t ? " on " : " ") + c);
      }
    }
    if (st.mode === "final" && st.fin !== v.t0) {
      st.fin = v.t0;
      const W = v.res.filter((x) => x.win);
      const w = el.querySelector('[data-bl="win"]');
      if (w) w.innerHTML = W.length ? `👑 ${W.map((x) => esc(x.nm)).join(" و")}<small>حد الانفجار كان ${v.th}</small>` : `الكل انفجر!<small>الحد كان ${v.th}</small>`;
      if (w) w.classList.add("on");
      el.querySelectorAll(".bx2-c").forEach((c, i) => c.classList.toggle("win", !!v.res[i].win));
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
    if (tEl) {
      const left = v.ph === "run" ? Math.max(0, Math.ceil((v.until - Math.max(now, v.t0)) / 1000)) : 0;
      const s = v.ph === "run" ? String(left) : "";
      if (tEl.textContent !== s) (tEl.textContent = s), tEl.parentElement.classList.toggle("hot", left <= 8);
      tEl.parentElement.hidden = !s;
    }
    /* الكشف: البالونات تنتفخ مع بعض للأرقام، والمنفجرة تفرقع */
    if (v.res && (v.ph === "rev" || v.ph === "final")) {
      const k = v.ph === "final" ? 1 : Math.max(0, Math.min(1, (now - v.revAt) / 2600));
      const mx = Math.max(1, ...v.res.map((x) => x.n)),
        cur = Math.floor(k * mx + 0.001);
      const C = el.querySelectorAll(".bx2-c");
      if (st.g3 && st.gx !== st.g3.w()) {
        st.gx = st.g3.w();
        C.forEach((c, i) => (c.style.left = st.g3.x(i) + "%"));
      }
      v.res.forEach((x, i) => {
        const n = Math.min(x.n, cur),
          key = "c" + i;
        if (st.g3 && (st[key] !== n || st.gk !== st.g3)) st.g3.set(i, n);
        const done = cur >= x.n && k > 0;
        const t = done ? (x.s === "burst" ? "💥" : String(x.n)) : k > 0 ? String(n) : "؟";
        const b = C[i] && C[i].firstElementChild;
        if (b && b.textContent !== t) b.textContent = t;
        if (done && x.s === "burst" && st.g3 && st["p" + i] !== st.g3) {
          st["p" + i] = st.g3;
          if (k < 1) st.g3.pop(i), sfx(api, "popBal");
          else st.g3.gone(i);
        }
        st[key] = n;
      });
      st.gk = st.g3;
      return;
    }
    const me = v.me;
    if (!me || !me.in) return;
    const cd = el.querySelector('[data-bl="cd"]');
    const pb = el.querySelector('[data-bl="pump"]'),
      db = el.querySelector('[data-bl="done"]');
    const pre = v.ph === "ready" || now < v.t0;
    if (cd) {
      const t = v.ph === "ready" ? "استعد" : pre ? String(Math.max(1, Math.ceil((v.t0 - now) / 1000))) : "";
      if (cd.textContent !== t) {
        cd.textContent = t;
        if (t && /\d/.test(t)) sfx(api, "count");
        else if (!t && v.ph === "run") sfx(api, "go");
      }
      cd.classList.toggle("on", !!t);
    }
    if (st.wait && performance.now() - st.waitAt > 2000) st.wait = "";
    const can = v.ph === "run" && !pre && me.s === "inf";
    st.can = can;
    if (!can) st.q = 0;
    else if (st.q && !st.wait) (st.q--, st.pump && st.pump());
    if (pb && pb.disabled !== !can) pb.disabled = !can;
    if (db) {
      const dis = !can || !me.n;
      if (db.disabled !== dis) db.disabled = dis;
      if (st.arm && performance.now() - st.arm > 2200) st.arm = 0;
      const t = st.arm ? "أكيد؟" : "ثبّت ✓",
        l = el.querySelector('[data-bl="dl"]');
      if (l && l.textContent !== t) (l.textContent = t), db.classList.toggle("arm", !!st.arm);
    }
  }
  function bind(el) {
    if (el._blB) return;
    el._blB = 1;
    const st = el._st;
    const doPump = () => {
      const v = st.v,
        api = st.api;
      if (!st.can || !v.me) return;
      st.arm = 0;
      /* الضغطات السريعة تنحفظ وتنرسل بالترتيب، ما تضيع */
      if (st.wait) {
        st.q = Math.min(4, (st.q || 0) + 1);
        return;
      }
      st.k = (st.k || 0) + 1;
      const id = (api.me || "p") + ":" + v.t0 + ":" + st.k;
      st.wait = id;
      st.waitAt = performance.now();
      if (st.g3) st.g3.pump();
      try {
        api.sfx.pump && api.sfx.pump(Math.min(20, v.me.n));
      } catch (e) {}
      api.send("pump", id);
    };
    st.pump = doPump;
    const doDone = () => {
      if (!st.can || !st.v.me || !st.v.me.n) return;
      if (!st.arm) {
        st.arm = performance.now();
        return sfx(st.api, "tap");
      }
      st.arm = st.q = 0;
      st.api.send("done", 1);
    };
    el.addEventListener("pointerdown", (e) => {
      const b = e.target.closest('[data-bl="pump"]');
      if (b && !b.disabled) (e.preventDefault(), doPump());
    });
    el.addEventListener("click", (e) => {
      const b = e.target.closest('[data-bl="done"]');
      if (b && !b.disabled) doDone();
    });
    const kd = (e) => {
      if (!el.isConnected) return document.removeEventListener("keydown", kd);
      if (/INPUT|TEXTAREA/.test((e.target && e.target.tagName) || "")) return;
      if (e.code === "Space") {
        e.preventDefault();
        if (!e.repeat) doPump();
      } else if (e.code === "Enter") {
        e.preventDefault();
        if (!e.repeat) doDone();
      }
    };
    document.addEventListener("keydown", kd);
  }
})();
