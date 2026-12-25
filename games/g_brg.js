/* =====================================================================
   جسر الحظ 🌉 — 6 جسور و6 جزر، والاختيار بالسر
   منصة دائرية بالنص، كل جسر يوصل لجزيرة فيها كوينز. كل لاعب يضغط على الجسر نفسه بالسر ويمشي له على طول:
   كل جولة تتبدل الكوينز، وفيه جزيرة ذهبية ×2 وجزيرة غامضة (؟) ما ينعرف وش فيها إلا بعد الكشف.
   • اللي اختار جسر لحاله يعبر بأمان وياخذ كوينز الجزيرة.
   • اللي تشابه اختيارهم (اثنين أو أكثر) ينهار فيهم الجسر ويطيحون.
   بعد آخر جولة: أكثر كوينز يفوز (بالفرق: مجموع كوينز الفريق).
   الهوست هو المرجع: يقفل الاختيارات، ويقرر مين يطيح، وما ينكشف شي قبل القفل.
   ===================================================================== */
(function () {
  "use strict";
  const N = window.NET;
  if (!N) return;
  const { esc, TC } = N;

  const PRIZE = 300,
    VALS = [1, 2, 7, 3, 2, 5], /* قيمة كل جزيرة (السادسة مؤقتة، وكلها تتغير من الإعدادات) */
    PICKS = [1, 2, 3, 5, 7, 10];
  /* INTRO ثم SEL (10 ثواني) ثم الكشف: التفاتة، مشي، وانهيار إن تشابهوا */
  const TM = { INTRO: 4000, SEL: 10000, EARLY: 1100, GRACE: 300, TURN: 600, WALK: 2400, ARRIVE: 3100, FALL0: 1700, FALL: 3800, SHOW: 2600 };
  const endAt = (boom) => (boom ? TM.FALL0 + TM.FALL : TM.ARRIVE) + TM.SHOW;

  /* مين يعبر ومين يطيح: {pid: رقم الجسر 0..5 أو -1} */
  function judge(picks) {
    const c = [0, 0, 0, 0, 0, 0],
      st = {},
      boom = [];
    Object.values(picks).forEach((i) => i >= 0 && c[i]++);
    Object.keys(picks).forEach((p) => (st[p] = picks[p] < 0 ? "none" : c[picks[p]] > 1 ? "fall" : "safe"));
    c.forEach((n, i) => n > 1 && boom.push(i));
    return { st, boom };
  }
  window.BRG_LOGIC = { judge, TM, VALS, endAt };

  const M$ = (p) => {
    const T = window.TFH_MONEY;
    const v = Math.round((+p || 0) * (T ? T.rate("brg") : 1));
    return T ? T.fmt(v) : "$" + v;
  };
  const av = (k) => (k ? "img/ui/av_" + String(k).replace(/[^a-z]/g, "") + ".webp" : "img/ui/av_blue.webp");
  const colOf = (t) => TC[t] || "#ffd25a";
  /* ألوان الأجسام ثابتة طول اللعبة */
  const BODY = ["#1769ff", "#31c54a", "#ffc928", "#f04444", "#9b59ff", "#22d3c5"];
  const paintB = (v) => v.pl && window.TFM_PAL.fill(v.pl.map((p) => p.pid)).forEach((c, k) => (BODY[v.pl[k].i == null ? k : v.pl[k].i] = c));
  const team = () => N.MODE && N.MODE.md !== "ind";
  const roster = (ctx) => N.SD().flatMap((t) => ctx.team(t).map((p) => ({ pid: p.pid, t, nm: p.name, av: p.av || "" })));

  function newGame(G) {
    Object.assign(G, { ph: "ready", gid: N.rid(6), applied: [], res: null, pl: null, S: {}, pick: {}, rd: 0, R: 0, boom: [], paid: 0 });
  }
  const rint = (n) => crypto.getRandomValues(new Uint32Array(1))[0] % n;
  /* كوينز الجولة: خلط، وذهبية ×2 (آخر جولة ثنتين)، ومن الجولة الثانية جزيرة غامضة */
  function deal(G) {
    const V = G.val.slice(),
      last = G.rd >= G.rn;
    G.jk = [];
    G.my = -1;
    if (G.mx) {
      for (let i = 5; i; i--) {
        const j = rint(i + 1);
        [V[i], V[j]] = [V[j], V[i]];
      }
      while (G.jk.length < (last ? 2 : 1)) {
        const i = rint(6);
        if (!G.jk.includes(i)) G.jk.push(i), (V[i] *= 2);
      }
      if (G.rd > 1)
        do G.my = rint(6);
        while (G.jk.includes(G.my));
      if (G.my >= 0) V[G.my] = 1 + rint(12);
    }
    G.cur = V;
  }
  function startRound(G, ctx, now) {
    G.rd++;
    deal(G);
    G.T = now;
    G.E = now + TM.SEL;
    G.R = 0;
    G.pick = {};
    G.boom = [];
    G.paid = 0;
    G.pl.forEach((p) => Object.assign(G.S[p.pid], { pk: -1, st: "", got: 0 }));
    G.ph = "sel";
    ctx.later && ctx.later(TM.SEL + TM.GRACE + 10);
  }
  function pay(G) {
    if (G.paid) return;
    G.paid = 1;
    G.pl.forEach((p) => {
      const S = G.S[p.pid];
      if (S.st === "safe") (S.got = G.cur[S.pk]), (S.coins += S.got);
    });
  }
  const sideCoins = (G) => {
    const o = {};
    (G.pl || []).forEach((p) => (o[p.t] = (o[p.t] || 0) + G.S[p.pid].coins));
    return o;
  };
  function finish(G, ctx, why) {
    G.ph = "final";
    const C = sideCoins(G),
      max = Math.max(0, ...Object.values(C)),
      sides = max > 0 ? Object.keys(C).filter((t) => C[t] === max).map(Number) : [],
      amt = sides.length ? Math.round(PRIZE / sides.length) : 0;
    sides.forEach((t) => {
      if (ctx.add(t, amt, "جسر الحظ: فوز", `brg:${G.gid}:${t}`)) G.applied.push([t, amt]);
    });
    const W = G.pl.filter((p) => sides.includes(p.t));
    const txt = !sides.length ? "ما أحد جمع كوينز" : sides.length > 1 ? "تعادل 🤝 تنقسم الجائزة" : `🏆 أكثر كوينز: ${W.map((p) => p.nm).join(" و")}`;
    G.res = {
      why: why ? `${why} · ${txt}` : txt,
      win: W.map((p) => p.pid),
      amt,
      rows: G.pl.map((p, i) => ({ pid: p.pid, t: p.t, i, nm: p.nm, av: p.av, coins: G.S[p.pid].coins, side: C[p.t], win: sides.includes(p.t) ? 1 : 0 })).sort((a, b) => b.win - a.win || b.side - a.side || b.coins - a.coins),
    };
    ctx.log(`🌉 جسر الحظ: ${G.res.why}`, "sys");
  }

  N.reg({
    id: "brg",
    title: "جسر الحظ",
    skin: "gx-brg",
    preload: () => load3d().catch(() => {}),
    how: "ستة جسور توصل لست جزر فيها كوينز. <b>اضغط على الجسر اللي تبيه بالسر</b> وتمشي له على طول. كل جولة تتبدل الكوينز، وفيه جزيرة ذهبية ×2 وجزيرة غامضة. لو ما أحد اختاره غيرك تعبر وتاخذ الكوينز، ولو اختاره اثنين أو أكثر <b>ينهار الجسر ويطيحون</b>. أكثر كوينز بعد آخر جولة يفوز بـ$300.",
    defaults: () => ({ rn: 5, mx: 1, v1: 1, v2: 2, v3: 7, v4: 3, v5: 2, v6: 5 }),
    setupHTML(o) {
      const S = (k, L, t, d) => `<div class="nx-opts"><b>${t}</b><div class="seg2">${L.map(([v, x]) => `<button type="button" data-nx="opt" data-k="${k}" data-v="${v}" aria-pressed="${String((o && o[k]) || d) === String(v)}">${x}</button>`).join("")}</div></div>`;
      return (
        S("rn", [[3, "3"], [5, "5"], [7, "7"]], "عدد الجولات", 5) +
        S("mx", [[1, "تتبدل كل جولة + ×2 وغامضة"], [2, "ثابتة"]], "الكوينز", 1) +
        VALS.map((d, i) => S("v" + (i + 1), PICKS.map((v) => [v, String(v)]), `كوينز الجزيرة ${i + 1}`, d)).join("")
      );
    },
    check(ctx) {
      const n = roster(ctx).length;
      return n < 2 ? "تحتاج لاعبين اثنين على الأقل" : n > 6 ? "تنلعب حتى 6 لاعبين" : "";
    },
    live(G) {
      const o = sideCoins(G);
      Object.keys(o).forEach((t) => (o[t] = [o[t], `${o[t]} 🪙`]));
      return o;
    },
    standing(G) {
      const o = sideCoins(G);
      Object.keys(o).forEach((t) => (o[t] *= 10));
      return o;
    },
    init(ctx, o) {
      o = o || {};
      const G = {
        rn: [3, 5, 7].includes(+o.rn) ? +o.rn : 5,
        mx: +o.mx === 2 ? 0 : 1,
        val: VALS.map((d, i) => (PICKS.includes(+o["v" + (i + 1)]) ? +o["v" + (i + 1)] : d)),
      };
      newGame(G);
      return G;
    },
    view(G, who, ctx) {
      const v = { ph: G.ph, gid: G.gid, rd: G.rd || 0, rn: G.rn, val: (G.cur && G.ph !== "intro" ? G.cur : G.val).slice(), jk: (G.ph !== "intro" && G.jk) || [], my: G.ph !== "intro" && G.my != null ? G.my : -1, mx: G.mx, team: team() ? 1 : 0, t0: G.t0 || 0, T: G.T || 0, E: G.E || 0, R: G.R || 0 };
      if (G.R) v.boom = G.boom;
      else if (v.my >= 0) v.val[v.my] = -1; /* الغامضة ما ينرسل رقمها قبل الكشف */
      v.pl = (G.pl || roster(ctx)).map((p, i) => {
        const o = { pid: p.pid, t: p.t, i, nm: p.nm, av: p.av, on: ctx.online(p.pid), coins: 0 },
          S = G.S[p.pid];
        if (S) o.coins = S.coins;
        if (G.ph === "sel") o.ch = G.pick[p.pid] != null ? 1 : 0; /* اختار أو لا، بدون وش اختار */
        if (G.R && S) Object.assign(o, { pk: S.pk, st: S.st, got: S.got });
        return o;
      });
      if (who.role === "player" && N.isSeat(who.side)) {
        v.me = { t: who.side };
        if (G.ph === "sel") v.me.pk = G.pick[who.pid] == null ? -1 : G.pick[who.pid];
      }
      if (G.ph === "final") v.res = G.res;
      if (who.role === "host") {
        v.status = v.pl.map((p) => ({ pid: p.pid, sd: p.t, r: "", x: !G.pl ? "جاهز" : G.ph === "sel" ? (p.ch ? "✅ اختار" : "🤔 يفكر") : `${p.coins} 🪙`, ok: true, now: G.ph === "sel" && !p.ch }));
        v.ctl = G.ph === "ready" ? [{ c: "start", t: "▶ ابدأ" }] : G.ph === "final" ? [{ c: "redo", t: "🔁 إعادة اللعبة (تنسحب المكاسب)", ghost: true }] : [{ c: "force", t: "⏭ أنهِ اللعبة (أكثر كوينز يفوز)", ghost: true }];
      }
      return v;
    },
    act(G, who, a, d, ctx) {
      if (a !== "pick" || !N.isSeat(who.side) || G.ph !== "sel") return 0;
      const now = ctx.now(),
        i = +(d && d.i);
      if (!G.pl.some((p) => p.pid === who.pid) || !d || d.r !== G.rd || ![0, 1, 2, 3, 4, 5].includes(i)) return 0;
      if (now > G.E + TM.GRACE) return "انتهى الوقت";
      if (G.pick[who.pid] != null) return 0; /* ضغطت؟ خلاص مشيت، ما فيه رجعة */
      G.pick[who.pid] = i;
      /* الكل اختار: نقفل بعد لحظة */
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
        G.S = {};
        G.pl.forEach((p) => (G.S[p.pid] = { coins: 0, pk: -1, st: "", got: 0 }));
        G.rd = 0;
        G.R = 0;
        G.ph = "intro";
        G.t0 = now + TM.INTRO;
        ctx.later && ctx.later(TM.INTRO + 10);
        ctx.log("🌉 جسر الحظ: بدأت", "sys");
        return true;
      }
      if (c === "force" && /sel|rev|intro/.test(G.ph)) {
        if (G.ph === "rev") pay(G);
        finish(G, ctx, "الهوست أنهى اللعبة");
        return true;
      }
      if (c === "redo" && G.ph === "final") {
        (G.applied || []).forEach(([t, p]) => ctx.add(t, -p, "إعادة جسر الحظ: سحب المكاسب"));
        newGame(G);
        return true;
      }
      return "";
    },
    tick(G, ctx) {
      const now = ctx.now();
      if (G.ph === "intro" && now >= G.t0) return startRound(G, ctx, now), true;
      if (G.ph === "sel" && now >= G.E + TM.GRACE) {
        const P = {};
        G.pl.forEach((p) => (P[p.pid] = G.pick[p.pid] == null ? -1 : G.pick[p.pid]));
        const J = judge(P);
        G.pl.forEach((p) => Object.assign(G.S[p.pid], { pk: P[p.pid], st: J.st[p.pid] }));
        G.boom = J.boom;
        G.R = now;
        G.ph = "rev";
        const fell = G.pl.filter((p) => J.st[p.pid] === "fall").map((p) => p.nm);
        ctx.log(fell.length ? `💥 انهار الجسر على: ${fell.join("، ")}` : "✅ ما انهار ولا جسر", "act");
        ctx.later && ctx.later(TM.ARRIVE + 10);
        ctx.later && ctx.later(endAt(J.boom.length) + 10);
        return true;
      }
      if (G.ph === "rev") {
        if (!G.paid && now >= G.R + TM.ARRIVE) return pay(G), true;
        if (now >= G.R + endAt(G.boom.length)) {
          pay(G);
          if (G.rd >= G.rn) finish(G, ctx);
          else startRound(G, ctx, now);
          return true;
        }
      }
      return false;
    },
    render(el, v, api) {
      v && v.ph != null && paintB(v);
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
        st.sel = null;
        init3d(el);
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
    return `<div class="br br-ready"><div class="br-cover"><img src="img/cv_brg.webp" alt="جسر الحظ"></div>
<ul class="br-rules"><li>👆 اضغط على الجسر نفسه، وشخصيتك تمشي له على طول (بالسر)</li><li>✨ كل جولة تتبدل الكوينز: جزيرة ذهبية ×2 وجزيرة غامضة ؟</li><li>🪙 لحالك على الجسر؟ تعبر وتاخذ كوينز الجزيرة</li><li>💥 تشابه الاختيار؟ ينهار الجسر ويطيحون</li><li>🏆 ${v.rn} جولات · أكثر كوينز يفوز بـ${M$(PRIZE)}</li></ul>
<div class="br-vals">${v.val.map((n, i) => `<span>🪙 ${n}</span>`).join("")}</div>
<div class="br-ros">${v.pl.map((p) => `<div class="br-p" style="--tc:${colOf(p.t)};--bc:${BODY[p.i]}"><img src="${av(p.av)}" alt=""><b>${esc(p.nm)}</b></div>`).join("")}</div>
<p class="br-muted">بانتظار بداية الهوست…</p></div>`;
  }
  function liveHTML() {
    return `<div class="br br-live">
<div class="br-head"><div class="br-chip"><small>الجولة</small><b data-br="rd" dir="ltr">1</b></div><div class="br-title"><small>تفهمني</small><b>👑 جسر الحظ 👑</b></div><div class="br-chip"><small>قيمة اللعبة</small><b data-br="pz">${M$(PRIZE)}</b></div></div>
<div class="br-stage"><canvas class="br-cv" aria-label="ساحة جسر الحظ"></canvas>
 <div class="br-msg" data-br="msg" hidden></div>
 <div class="br-big" data-br="big" hidden></div>
 <div class="br-res" data-br="res" hidden></div>
 <div class="br-load" data-br="load">⏳ جاري تجهيز الجسور…</div>
</div>
<div class="br-panel" data-br="panel"></div>
<div class="br-ros" data-br="ros"></div>
<div class="br-ov" data-br="ov" hidden></div></div>`;
  }
  const setH = (e, h) => e && e._h !== h && ((e._h = h), (e.innerHTML = h));
  const bdot = (p) => `<i class="br-dot" style="background:${BODY[p.i]}"></i>`;
  function paint(el) {
    const st = el._st,
      v = st.v,
      api = st.api,
      q = (k) => el.querySelector(`[data-br="${k}"]`),
      now = api.now();
    const me = v.pl.find((p) => p.pid === api.me),
      play = !!(me && v.me);
    if (q("rd")) q("rd").textContent = `${Math.max(1, v.rd)} / ${v.rn}`;
    const sel = v.ph === "sel",
      cur = !sel ? (me && v.R ? me.pk : -1) : st.selRd === v.rd && st.sel != null ? st.sel : play && v.me.pk != null ? v.me.pk : -1,
      open = sel && play && now <= v.E + 50;
    const head =
      v.ph === "intro" ? "استعدوا… كل جزيرة وكوينزها" : sel ? (play ? (v.rd === v.rn ? "🔥 آخر جولة: جزيرتين ذهبية ×2! اضغط جسرك" : "👆 اضغط على الجسر اللي تبيه") : "اللاعبين يختارون بالسر…") : v.ph === "final" ? "انتهت اللعبة" : "انكشف الاختيار!";
    st.cur = cur;
    st.open = open && cur < 0;
    /* الأزرار بس لو الجهاز ما يدعم الرسم */
    const nums = st.no3d ? `<div class="br-nums" dir="ltr">${v.val.map((n, i) => `<button type="button" data-br="pk" data-i="${i}" class="${cur === i ? "on" : ""}${v.R && !sel && v.boom && v.boom.includes(i) ? " boom" : ""}" ${st.open ? "" : "disabled"} aria-label="جسر ${i + 1}"><b>${i + 1}</b><small>🪙${n < 0 ? "؟" : n}</small></button>`).join("")}</div>` : "";
    setH(q("panel"), `<div class="br-ph">${sel && play && cur >= 0 ? "🤫 مشيت لجسرك… ننتظر الباقين" : head}</div>${nums}<div class="br-time"><span data-br="time" dir="ltr"></span><s><i data-br="bar"></i></s></div>`);
    el.querySelector(".br-stage").classList.toggle("pick", !!st.open);
    /* اللاعبين ورصيدهم */
    const chip = (p) =>
      `<div class="br-p${p.pid === api.me ? " me" : ""}${p.on === false ? " off" : ""}" style="--tc:${colOf(p.t)};--bc:${BODY[p.i]}"><img src="${av(p.av)}" alt=""><b>${esc(p.nm)}</b><em>🪙 ${p.coins}</em>${sel ? `<u>${p.ch ? "✅" : "🤔"}</u>` : ""}</div>`;
    let ros = "";
    if (v.team) {
      const T = [...new Set(v.pl.map((p) => p.t))];
      ros = T.map((t) => {
        const L = v.pl.filter((p) => p.t === t);
        return `<div class="br-team" style="--tc:${colOf(t)}"><h4>${esc(api.teamName(t))} · 🪙 ${L.reduce((a, p) => a + p.coins, 0)}</h4>${L.map(chip).join("")}</div>`;
      }).join("");
    } else ros = v.pl.map(chip).join("");
    setH(q("ros"), ros);
    q("ros").classList.toggle("teams", !!v.team);
    const ov = q("ov");
    if (ov && v.ph === "final" && v.res) {
      const X = v.res;
      setH(
        ov,
        `<div class="br-card"><h3>🏁 النتيجة</h3><p class="br-win">${esc(X.why)}</p><table><tbody>${X.rows
          .map((r) => `<tr class="${r.pid === api.me ? "me" : ""}${r.win ? " win" : ""}"><td>${bdot(r)}<img src="${av(r.av)}" alt=""> ${esc(r.nm)}</td><td>🪙 ${r.coins}</td><td dir="ltr">${r.win ? "🏆 +" + M$(X.amt) : ""}</td></tr>`)
          .join("")}</tbody></table></div>`
      );
      if (ov.hidden) (ov.hidden = false), sfx(api, X.win.includes(api.me) ? "win" : "fanfare");
    }
  }
  /* العداد والرسائل والأصوات (كل إطار) */
  function hud(el, now) {
    const st = el._st,
      v = st.v,
      api = st.api,
      ev = st.ev,
      q = (k) => el.querySelector(`[data-br="${k}"]`);
    let t = "",
      frac = 0,
      m = "",
      b = "",
      res = "",
      warn = false;
    const once = (k, s) => !ev[k] && ((ev[k] = 1), s && sfx(api, s), true);
    if (v.ph === "intro") {
      const s = Math.ceil((v.t0 - now) / 1000);
      b = s > 0 && s <= 3 ? String(s) : "";
      if (b) once("c" + s, "count");
      m = "لحالك على الجسر = كوينز · مشترك = سقوط";
    } else if (v.ph === "sel") {
      const l = Math.max(0, v.E - now);
      t = "⏳ 00:" + String(Math.ceil(l / 1000)).padStart(2, "0");
      frac = l / TM.SEL;
      warn = l <= 3000;
      once("s" + v.rd, "go");
      if (warn && l > 0) once("t" + v.rd + "-" + Math.ceil(l / 1000), "tick");
      if (!l && once("l" + v.rd, "lock")) paint(el);
    } else if (v.ph === "rev") {
      const u = now - v.R,
        k = "r" + v.rd,
        boom = (v.boom || []).length;
      if (u < TM.TURN) m = "🔓 كشف الاختيارات…";
      once(k, "reveal");
      if (u > TM.TURN && u < (boom ? TM.FALL0 : TM.ARRIVE)) once(k + "w" + Math.floor(u / 330), v.pl.some((p) => p.pk >= 0) ? "tap" : "");
      if (boom) {
        const f = u - TM.FALL0;
        if (f >= 0) once(k + "a", "creak"), f < 900 && (m = "⚠️ أكثر من واحد على نفس الجسر!");
        if (f >= 650) once(k + "b", "tileFall");
        if (f >= 1150) once(k + "c", "thud");
        if (f >= 1600) once(k + "d", "fallOut");
      }
      if (u >= TM.ARRIVE && v.pl.some((p) => p.st === "safe")) once(k + "g", "coin");
      if (u >= (boom ? TM.FALL0 + TM.FALL : TM.ARRIVE + 300)) {
        res = v.pl
          .map((p) => `<div class="${p.st}${p.pid === api.me ? " me" : ""}">${bdot(p)}<b>${esc(p.nm)}</b><span>${p.st === "safe" ? "وصل بأمان +" + p.got + " 🪙" : p.st === "fall" ? "💥 طاح" : "⌛ ما اختار"}</span></div>`)
          .join("");
        const me = v.pl.find((p) => p.pid === api.me);
        if (me && once(k + "me")) sfx(api, me.st === "safe" ? "cash" : "no");
      }
    }
    const tm = q("time"),
      bar = q("bar"),
      msg = q("msg"),
      big = q("big"),
      rs = q("res");
    if (tm && tm.textContent !== t) tm.textContent = t;
    if (tm) tm.parentElement.classList.toggle("warn", warn);
    if (bar) bar.style.transform = `scaleX(${Math.max(0, Math.min(1, frac))})`;
    if (msg && msg._m !== m) (msg._m = m), (msg.textContent = m), (msg.hidden = !m);
    if (big && big._b !== b) (big._b = b), (big.textContent = b), (big.hidden = !b);
    if (rs) setH(rs, res), (rs.hidden = !res);
  }
  function choose(el, i) {
    const st = el._st,
      v = st.v;
    if (v.ph !== "sel" || !st.open || !(i >= 0 && i < 6)) return;
    st.sel = i;
    st.selRd = v.rd;
    st.open = 0;
    sfx(st.api, "lockIn");
    st.api.send("pick", { i, r: v.rd });
    paint(el);
  }
  function bind(el) {
    if (el._brb) return;
    el._brb = 1;
    const at = (e) => {
      const st = el._st,
        cv = e.target.closest && e.target.closest(".br-cv");
      if (!cv || !st.g3 || !st.open) return -1;
      const r = cv.getBoundingClientRect();
      return st.g3.pick(e.clientX - r.left, e.clientY - r.top);
    };
    let dn = null;
    el.addEventListener("pointermove", (e) => {
      const i = at(e);
      el._st.hov = i;
      if (e.pointerType === "mouse") el.querySelector(".br-cv") && (el.querySelector(".br-cv").style.cursor = i >= 0 ? "pointer" : "");
    });
    el.addEventListener("pointerdown", (e) => {
      dn = { i: at(e), x: e.clientX, y: e.clientY };
      el._st.hov = dn.i;
    });
    el.addEventListener("pointerup", (e) => {
      if (dn && dn.i >= 0 && at(e) === dn.i && Math.hypot(e.clientX - dn.x, e.clientY - dn.y) < 30) choose(el, dn.i);
      dn = null;
      if (e.pointerType !== "mouse") el._st.hov = -1;
    });
    el.addEventListener("click", (e) => {
      const b = e.target.closest('[data-br="pk"]');
      if (!b || !el.contains(b)) return;
      if (!b.disabled) choose(el, +b.dataset.i);
    });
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
    const V = "?v=" + (window.TFM_BUILD || "1");
    if (!window.THREE) await loadScript(THREE_URLS[0]).catch(() => loadScript(THREE_URLS[1]));
    if (!window.TFM_CHAR) await loadScript("js/char3d.js" + V);
    if (!window.TFM_CINE) await loadScript("js/cine3d.js" + V);
    if (!window.BRG3D) await loadScript("js/brg3d.js" + V);
  }
  async function init3d(el) {
    const st = el._st,
      tok = st.tok,
      ld = el.querySelector('[data-br="load"]');
    try {
      const t = document.createElement("canvas");
      const gl = t.getContext("webgl2") || t.getContext("webgl");
      gl && gl.getExtension("WEBGL_lose_context")?.loseContext();
      if (!gl) throw new Error("webgl");
      await load3d();
      if (st.tok !== tok || !el.isConnected) return;
      st.g3 = window.BRG3D.create(window.THREE, el.querySelector(".br-cv"), { TM, body: BODY });
    } catch (e) {
      console.warn("brg3d", e);
      st.no3d = 1;
      if (st.v) paint(el);
    }
    if (ld) ld.hidden = true; /* بدون ثلاثي الأبعاد: الأزرار والنتائج تكفي للعب */
  }
  /* العداد يشتغل حتى لو المشهد ما اشتغل */
  function loop(el) {
    const st = el._st,
      tok = st.tok;
    let last = performance.now();
    const fr = () => {
      if (st.tok !== tok || !el.isConnected) {
        if (!el.isConnected) teardown(st);
        return;
      }
      requestAnimationFrame(fr);
      const pn = performance.now(),
        dt = Math.min(0.1, (pn - last) / 1000);
      last = pn;
      const now = st.api.now();
      hud(el, now);
      if (st.g3) st.g3.update(st.v, { now, dt, me: st.api.me, open: st.open, hov: st.open ? st.hov : -1, pick: st.v.ph === "sel" || st.v.ph === "rev" ? st.cur : -1 });
    };
    requestAnimationFrame(fr);
  }
})();
