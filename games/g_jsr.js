/* =====================================================================
   جسر الحمم 🌋 — 3 مسارات… اختر الطريق اللي ما يختاره غيرك
   الكل على طريق واحد فوق الحمم، وقدامهم كل دور 3 جسور. كل لاعب يختار جسر بالسر:
   • اللي اختار جسر لحاله يعبر للمنصة الجاية.
   • اللي اختار نفس جسر غيره يتصادمون ويوقفون مكانهم (الكل مع الكل، حتى زملاء الفريق).
   أول واحد يوصل خط النهاية يفوز. لو وصل أكثر من واحد بنفس الدور يتقاسمون الجائزة.

   العدالة (جهاز الهوست هو المرجع):
   • ما ينكشف وش اختار أي لاعب لين القفل الجماعي، ويبان بس إنه اختار.
   • الاختيار يتغير لين القفل. لو اختار الكل بدري نقفل بعد لحظة قصيرة.
   • بعد 24 دور بدون واصل: الأبعد يفوز.
   ===================================================================== */
(function () {
  "use strict";
  const N = window.NET;
  if (!N) return;
  const { esc, TC } = N;

  const PRIZE = 300,
    NL = 3;
  /* مهل الدور: الاختيار، كشف الاختيارات، ثم العبور */
  const TM = { INTRO: 3600, SEL0: 8000, SEL: 6000, EARLY: 900, GRACE: 300, REV: 1500, GO: 2300 },
    MAXR = 24;
  /* الطريق أقصر لما يزيد العدد (التصادم يكثر) */
  const LEN = (n) => (n <= 2 ? 6 : n === 3 ? 5 : n === 4 ? 4 : 3);
  const LCOL = ["#22d3c5", "#ff8a1f", "#c77dff"],
    LNM = ["اليسار", "الوسط", "اليمين"];

  /* الحكم: من اختار مسار لحاله */
  function judge(picks) {
    const c = [0, 0, 0];
    Object.values(picks).forEach((i) => i >= 0 && c[i]++);
    const ok = {};
    Object.keys(picks).forEach((p) => (ok[p] = picks[p] >= 0 && c[picks[p]] === 1 ? 1 : 0));
    return { ok, c };
  }
  window.JSR_LOGIC = { judge, LEN, TM, NL };

  const M$ = (p) => {
    const T = window.TFH_MONEY;
    const v = Math.round((+p || 0) * (T ? T.rate("jsr") : 1));
    return T ? T.fmt(v) : "$" + v;
  };
  const av = (k) => (k ? "img/ui/av_" + String(k).replace(/[^a-z]/g, "") + ".webp" : "img/duck.webp");
  const colOf = (t) => TC[t] || "#ffd25a";
  const team = () => N.MODE && N.MODE.md !== "ind";
  const roster = (ctx) => N.SD().flatMap((t) => ctx.team(t).map((p) => ({ pid: p.pid, t, nm: p.name, av: p.av || "" })));
  function newGame(G) {
    Object.assign(G, { ph: "ready", gid: N.rid(6), applied: [], res: null, pl: null, at: {}, pick: {}, rd: 0 });
  }
  function startTurn(G, now) {
    G.rd++;
    G.S = now;
    G.E = now + (G.rd === 1 ? TM.SEL0 : TM.SEL);
    G.R = 0;
    G.pick = {};
    G.ph = "sel";
  }
  function finish(G, ctx, W, why) {
    G.ph = "final";
    const sides = [...new Set(W.map((p) => p.t))];
    const L = team() ? sides : W.map((p) => p.t);
    L.forEach((t, i) => {
      const amt = Math.round(PRIZE / L.length);
      if (ctx.add(t, amt, "جسر الحمم: فوز", `jsr:${G.gid}:${team() ? t : W[i].pid}`)) G.applied.push([t, amt]);
    });
    G.res = {
      why,
      win: W.map((p) => p.pid),
      amt: Math.round(PRIZE / Math.max(1, L.length)),
      rows: G.pl.map((p) => ({ pid: p.pid, t: p.t, nm: p.nm, av: p.av, at: G.at[p.pid], win: W.some((w) => w.pid === p.pid) ? 1 : 0 })).sort((a, b) => b.win - a.win || b.at - a.at),
    };
    ctx.log(`🌋 جسر الحمم: ${why}`, "sys");
  }

  N.reg({
    id: "jsr",
    title: "جسر الحمم",
    skin: "gx-jsr",
    preload: () => load3d().catch(() => {}),
    how: "كل دور قدامكم <b>3 جسور</b>. اختر جسر بالسر: لو <b>ما أحد اختاره غيرك</b> تعبر، ولو اختاره أحد معك <b>توقفون مكانكم</b>. أول واصل لخط النهاية يفوز.",
    defaults: () => ({}),
    setupHTML: () => "",
    check(ctx) {
      const n = roster(ctx).length;
      return n < 2 ? "تحتاج لاعبين اثنين على الأقل" : n > 6 ? "تنلعب حتى 6 لاعبين" : "";
    },
    live(G) {
      /* وقت الكشف نعرض أماكنهم قبل العبور عشان ما ينحرق الكشف */
      const A = (G.ph === "rev" && G.lf) || G.at,
        o = {};
      (G.pl || []).forEach((p) => (o[p.t] = Math.max(o[p.t] || 0, A[p.pid] || 0)));
      Object.keys(o).forEach((t) => (o[t] = [o[t], String(o[t])]));
      return o;
    },
    standing(G) {
      const o = {};
      (G.pl || []).forEach((p) => (o[p.t] = Math.max(o[p.t] || 0, (G.at[p.pid] || 0) * 10)));
      return o;
    },
    init() {
      const G = {};
      newGame(G);
      return G;
    },
    view(G, who, ctx) {
      const v = { ph: G.ph, gid: G.gid, rd: G.rd || 0, len: G.len || LEN(roster(ctx).length), team: team() ? 1 : 0, t0: G.t0 || 0, S: G.S || 0, E: G.E || 0, R: G.R || 0 };
      v.pl = (G.pl || roster(ctx)).map((p) => {
        const o = { pid: p.pid, t: p.t, nm: p.nm, av: p.av, on: ctx.online(p.pid), at: G.at[p.pid] || 0 };
        if (G.ph === "sel") o.ch = G.pick[p.pid] != null ? 1 : 0; /* اختار أو لا، بدون وش اختار */
        if (G.R) (o.pk = G.lp[p.pid]), (o.ok = G.lo[p.pid]), (o.fr = G.lf[p.pid]); /* fr: منصته قبل هالدور */
        return o;
      });
      if (who.role === "player" && N.isSeat(who.side)) {
        v.me = { t: who.side };
        if (G.ph === "sel") v.me.pk = G.pick[who.pid] == null ? -1 : G.pick[who.pid];
      }
      if (G.ph === "final") v.res = G.res;
      if (who.role === "host") {
        v.status = v.pl.map((p) => ({ pid: p.pid, sd: p.t, r: "", x: !G.pl ? "جاهز" : G.ph === "sel" ? (p.ch ? "✅ اختار" : "🤔 يفكر") : `${p.at} من ${G.len}`, ok: true, now: G.ph === "sel" && !p.ch }));
        v.ctl = G.ph === "ready" ? [{ c: "start", t: "▶ ابدأ" }] : G.ph === "final" ? [{ c: "redo", t: "🔁 إعادة اللعبة (تنسحب المكاسب)", ghost: true }] : [{ c: "force", t: "⏭ أنهِ اللعبة (الأبعد يفوز)", ghost: true }];
      }
      return v;
    },
    act(G, who, a, d, ctx) {
      if (a !== "pick" || !N.isSeat(who.side) || G.ph !== "sel") return 0;
      const now = ctx.now(),
        i = +(d && d.i);
      if (!G.pl.some((p) => p.pid === who.pid) || !d || d.r !== G.rd || !(i === 0 || i === 1 || i === 2)) return 0;
      if (now > G.E + TM.GRACE) return "انتهى الوقت";
      G.pick[who.pid] = i;
      /* الكل اختار: نقفل بعد لحظة (تكفي للتغيير) */
      if (G.pl.every((p) => G.pick[p.pid] != null || ctx.online(p.pid) === false)) {
        G.E = Math.min(G.E, now + TM.EARLY);
        ctx.later && ctx.later(G.E + TM.GRACE - now + 10);
      }
      return true;
    },
    ctl(G, c, d, ctx) {
      const now = ctx.now();
      if (c === "start" && G.ph === "ready") {
        const L = roster(ctx);
        if (L.length < 2) return "تحتاج لاعبين اثنين على الأقل";
        G.pl = L.slice(0, 6);
        G.len = LEN(G.pl.length);
        G.at = {};
        G.pl.forEach((p) => (G.at[p.pid] = 0));
        G.rd = 0;
        G.ph = "intro";
        G.t0 = now + TM.INTRO;
        ctx.log("🌋 جسر الحمم: بدأت", "sys");
        return true;
      }
      if (c === "force" && /sel|rev|intro/.test(G.ph)) {
        const m = Math.max(...G.pl.map((p) => G.at[p.pid]));
        finish(G, ctx, G.pl.filter((p) => G.at[p.pid] === m), "الهوست أنهى اللعبة، والأبعد يفوز");
        return true;
      }
      if (c === "redo" && G.ph === "final") {
        (G.applied || []).forEach(([t, p]) => ctx.add(t, -p, "إعادة جسر الحمم: سحب المكاسب"));
        newGame(G);
        return true;
      }
      return "";
    },
    tick(G, ctx) {
      const now = ctx.now();
      if (G.ph === "intro" && now >= G.t0) return startTurn(G, now), ctx.later && ctx.later(G.E + TM.GRACE - now + 10), true;
      if (G.ph === "sel" && now >= G.E + TM.GRACE) {
        const P = {};
        G.pl.forEach((p) => (P[p.pid] = G.pick[p.pid] == null ? -1 : G.pick[p.pid]));
        const { ok } = judge(P);
        G.lp = P;
        G.lo = ok;
        G.lf = Object.assign({}, G.at);
        G.pl.forEach((p) => ok[p.pid] && G.at[p.pid]++);
        G.R = now;
        G.ph = "rev";
        const go = G.pl.filter((p) => ok[p.pid]).map((p) => p.nm);
        ctx.log(go.length ? `🏃 عبر: ${go.join("، ")}` : "💥 تصادم! ما عبر أحد", "act");
        ctx.later && ctx.later(TM.REV + TM.GO + 10);
        return true;
      }
      if (G.ph === "rev" && now >= G.R + TM.REV + TM.GO) {
        const W = G.pl.filter((p) => G.at[p.pid] >= G.len),
          m = Math.max(...G.pl.map((p) => G.at[p.pid]));
        if (W.length) finish(G, ctx, W, `${W.map((p) => p.nm).join(" و")} ${W.length > 1 ? "وصلوا بنفس الدور" : "وصل خط النهاية أول"}! 🏆`);
        else if (G.rd >= MAXR) finish(G, ctx, G.pl.filter((p) => G.at[p.pid] === m), "انتهت الأدوار، والأبعد يفوز 🏆");
        else startTurn(G, now), ctx.later && ctx.later(G.E + TM.GRACE - now + 10);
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
        if (st.key !== "ready") (st.key = "ready"), teardown(st), (el.innerHTML = readyHTML(v));
        return;
      }
      const key = "live|" + v.gid;
      if (st.key !== key) {
        st.key = key;
        teardown(st);
        el.innerHTML = liveHTML();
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
  function readyHTML(v) {
    return `<div class="js js-ready"><div class="js-cover"><img src="img/g_jsr.webp" alt="جسر الحمم"></div>
<div class="js-ros">${v.pl.map((p) => `<div class="js-pc" style="--tc:${colOf(p.t)}"><img src="${av(p.av)}" alt=""><b>${esc(p.nm)}</b></div>`).join("")}</div>
<p class="js-muted">بانتظار بداية الهوست…</p></div>`;
  }
  function liveHTML() {
    return `<div class="js js-live">
<div class="js-stage"><canvas class="js-cv" aria-label="جسر الحمم"></canvas>
 <div class="js-top"><div class="js-chip"><small>الدور</small><b data-js="rd" dir="ltr">1</b></div><div class="js-trk" data-js="trk" dir="ltr"></div><div class="js-chip"><small>الوقت</small><b data-js="time" dir="ltr">--</b></div></div>
 <div class="js-msg" data-js="msg"></div>
 <div class="js-big" data-js="big" hidden></div>
 <div class="js-load" data-js="load">⏳ جاري تجهيز الجسر…</div>
</div>
<div class="js-panel jl" data-js="panel"></div>
<div class="js-ov" data-js="ov" hidden></div></div>`;
  }
  const face = (p) => `<img src="${av(p.av)}" alt="${esc(p.nm)}" title="${esc(p.nm)}" style="--tc:${colOf(p.t)}">`;
  const setH = (e, h) => e && e._h !== h && ((e._h = h), (e.innerHTML = h));
  function paint(el) {
    const st = el._st,
      v = st.v,
      api = st.api,
      q = (k) => el.querySelector(`[data-js="${k}"]`),
      now = api.now();
    const me = v.pl.find((p) => p.pid === api.me),
      play = !!(me && v.me);
    if (q("rd")) q("rd").textContent = Math.max(1, v.rd);
    /* شريط الطريق: كل لاعب وين وصل */
    const crossed = v.R && now >= v.R + TM.REV + TM.GO * 0.75;
    setH(
      q("trk"),
      Array.from({ length: v.len + 1 }, (_, k) => `<span class="${k === v.len ? "end" : ""}">${k === v.len ? "🏁" : ""}${v.pl.filter((p) => (v.R && !crossed ? p.fr : p.at) === k).map(face).join("")}</span>`).join("")
    );
    /* أزرار المسارات */
    const cur = st.selRd === v.rd && st.sel != null ? st.sel : play && v.me.pk != null ? v.me.pk : -1;
    let h = "";
    if (v.ph === "intro") h = `<div class="js-info">اختر الجسر اللي تتوقع <b>ما أحد يختاره غيرك</b></div>`;
    else {
      const open = v.ph === "sel" && now <= v.E + 50,
        rev = v.R && v.ph !== "sel";
      h = `<div class="jl-r" dir="ltr">${[0, 1, 2]
        .map((i) => {
          const L = rev ? v.pl.filter((p) => p.pk === i) : [],
            cls = rev ? (L.length === 1 ? " good" : L.length ? " bad" : " none") : "";
          return `<button type="button" class="jl-b${cur === i || (rev && me && me.pk === i) ? " on" : ""}${cls}" style="--lc:${LCOL[i]}" data-js="pk" data-i="${i}" ${open && play ? "" : "disabled"} aria-label="مسار ${LNM[i]}"><b>${i + 1}</b><i>${rev ? (L.length ? L.map(face).join("") : "—") : LNM[i]}</i></button>`;
        })
        .join("")}</div><div class="js-bar">${
        rev
          ? me && me.pk != null
            ? me.ok
              ? '<span class="js-ok">✅ لحالك! تعبر</span>'
              : `<span class="js-bad">${me.pk < 0 ? "⌛ ما اخترت، توقف مكانك" : "💥 نفس المسار! توقف مكانك"}</span>`
            : "<span></span>"
          : play
            ? cur >= 0
              ? '<span class="js-ok">اخترت · تقدر تغيّر</span>'
              : "<span>اختر مسارك بالسر</span>"
            : "<span>👀 يختارون بالسر…</span>"
      }<span class="jl-ch">${v.ph === "sel" ? v.pl.map((p) => `<u class="${p.ch ? "y" : ""}">${face(p)}</u>`).join("") : ""}</span></div>`;
    }
    setH(q("panel"), h);
    /* النتيجة */
    const ov = q("ov");
    if (ov && v.ph === "final" && v.res && !ov._h) {
      setTimeout(() => {
        if (!ov.isConnected || ov._h) return;
        const X = v.res;
        setH(ov, `<div class="js-card2"><h3>🏁 النتيجة</h3><p class="js-win">${esc(X.why)}</p><table class="js-tab"><tbody>${X.rows.map((r) => `<tr class="${r.pid === api.me ? "me" : ""}${r.win ? " win" : ""}"><td><img src="${av(r.av)}" alt=""> ${esc(r.nm)}</td><td>${r.win ? `🏆 +${M$(X.amt)}` : `${r.at} من ${v.len}`}</td></tr>`).join("")}</tbody></table></div>`);
        ov.hidden = false;
        sfx(api, X.win.includes(api.me) ? "win" : "fanfare");
      }, st.ev.r ? 1900 : 0);
    }
  }
  function hud(el, now) {
    const st = el._st,
      v = st.v,
      api = st.api,
      ev = st.ev,
      q = (k) => el.querySelector(`[data-js="${k}"]`);
    let t = "--",
      m = "",
      b = "",
      warn = false;
    const once = (k, s) => !ev[k] && ((ev[k] = 1), s && sfx(api, s), true);
    if (v.ph === "intro") {
      const s = Math.ceil((v.t0 - now) / 1000);
      b = s > 0 && s <= 3 ? String(s) : "";
      if (b) once("c" + s, "count");
    } else if (v.ph === "sel") {
      const l = Math.max(0, v.E - now);
      t = (l / 1000).toFixed(1);
      warn = l <= 1800;
      once("s" + v.rd, "go");
      if (warn && l > 0) once("t" + v.rd + Math.ceil(l / 600), "tick");
      if (!l && once("l" + v.rd)) paint(el);
    } else if (v.R) {
      ev.r = 1;
      const u = now - v.R,
        k = "r" + v.rd;
      t = "0.0";
      if (u < TM.REV) m = "كشف المسارات…";
      once(k, "reveal");
      if (u >= TM.REV * 0.62 && v.pl.some((p) => p.pk >= 0 && !p.ok)) once(k + "x", "thud");
      if (u >= TM.REV && v.pl.some((p) => p.ok)) once(k + "g", "swing");
      if (u >= TM.REV + TM.GO * 0.75 && once(k + "e")) {
        paint(el);
        const me = v.pl.find((p) => p.pid === api.me);
        me && me.ok && sfx(api, "ok");
      }
    }
    const tm = q("time"),
      msg = q("msg"),
      big = q("big");
    if (tm && tm.textContent !== t) tm.textContent = t;
    tm && tm.parentElement.classList.toggle("warn", warn);
    if (msg && msg._m !== m) (msg._m = m), (msg.textContent = m), (msg.hidden = !m);
    if (big && big._b !== b) (big._b = b), (big.textContent = b), (big.hidden = !b);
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
  async function load3d() {
    const b = "?v=" + (window.TFM_BUILD || "1");
    if (!window.THREE) await loadScript(THREE_URLS[0]).catch(() => loadScript(THREE_URLS[1]));
    if (!window.TFM_CHAR) await loadScript("js/char3d.js" + b);
    if (!window.TFM_CINE) await loadScript("js/cine3d.js" + b);
    if (!window.JSR3D) await loadScript("js/jsr3d.js" + b);
  }
  async function init3d(el) {
    const st = el._st;
    const tok = st.tok;
    const ld = el.querySelector('[data-js="load"]');
    try {
      await load3d();
      if (st.tok !== tok || !el.isConnected) return;
      const t = document.createElement("canvas");
      if (!(t.getContext("webgl2") || t.getContext("webgl"))) throw new Error("webgl");
      st.g3 = window.JSR3D.create(window.THREE, el.querySelector(".js-cv"), { T: TM, NL });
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
        st.g3.update(st.v, { now, dt, me: st.api.me, colOf, sel: st.selRd === st.v.rd ? st.sel : st.v.me && st.v.me.pk });
      };
      requestAnimationFrame(fr);
    } catch (e) {
      if (ld) ld.textContent = "⚠️ جهازك ما يدعم الرسم ثلاثي الأبعاد — تقدر تلعب بالأزرار تحت";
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
    const choose = (i) => {
      const v = st.v;
      if (!v || v.ph !== "sel" || !v.me || st.api.now() > v.E) return;
      if (st.selRd === v.rd && st.sel === i) return;
      st.sel = i;
      st.selRd = v.rd;
      st.api.send("pick", { i, r: v.rd });
      sfx(st.api, "pick");
      paint(el);
    };
    el.addEventListener("click", (e) => {
      const b = e.target.closest('[data-js="pk"]');
      if (b && !b.disabled) return choose(+b.dataset.i);
      /* الضغط على الجسر نفسه بالمشهد */
      if (e.target.classList.contains("js-cv") && st.g3) {
        const i = st.g3.pick(e.clientX, e.clientY);
        i >= 0 && choose(i);
      }
    });
    const kd = (e) => {
      if (!el.isConnected) return document.removeEventListener("keydown", kd);
      const v = st.v;
      if (!v || v.ph !== "sel" || !v.me || /input|textarea|select/i.test((e.target && e.target.tagName) || "")) return;
      const m = /^(?:Digit|Numpad)([123])$/.exec(e.code);
      if (m) return choose(+m[1] - 1);
      const d = { ArrowRight: 1, KeyD: 1, ArrowLeft: -1, KeyA: -1 }[e.code];
      if (!d) return;
      e.preventDefault();
      const c = st.selRd === v.rd && st.sel != null ? st.sel : 1 - d;
      choose(Math.max(0, Math.min(2, c + d)));
    };
    document.addEventListener("keydown", kd);
  }
})();
