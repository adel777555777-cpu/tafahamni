/* =====================================================================
   جسر الحمم 🌋 — اللعبة تقترح 4 طرق، والكل يصوّت بالسر
   الماب بالعرض: البداية يسار والنهاية يمين. لكل لاعب طريقه الخاص (3 مسارات × 21 خطوة).
   كل دور اللعبة تقترح 4 طرق جاهزة، نفسها للكل (طولي، عرضي وطولي…) وكل طريق تقدّم خطوة أو خطوتين أو 3.
   الكل يختار بالسر: اللي اختار طريق لحاله ينبني قدامه ويمشي عليه،
   واللي تشابه اختيارهم يطيح الطريق عليهم ويوقفون مكانهم. أول واصل يفوز.

   العدالة (جهاز الهوست هو المرجع): نفس القطع للكل، وما ينكشف وش اختار أحد لين القفل الجماعي.
   القطعة اللي بتطلعك برا مساراتك تنقلب للجهة الثانية، فكل الخيارات تنفع للكل دايمًا.
   ===================================================================== */
(function () {
  "use strict";
  const N = window.NET;
  if (!N) return;
  const { esc, TC } = N;

  const PRIZE = 300,
    LEN = 21;
  /* مهل الدور: الاختيار، ثم الكشف ونزول الأرضية والمشي */
  const TM = { INTRO: 4200, SEL0: 11000, SEL: 8000, EARLY: 900, GRACE: 300, VER: 1000, DROP: 1500, STAG: 130, FALL: 430, WALK: 2250, CELL: 270, END: 4300 },
    MAXR = 40;
  /* القطع: [عمود, انحراف عن مسارك] بالترتيب اللي تمشي عليه، وآخر رقم كم خطوة تقدّمك */
  const SH = [
    [[1, 0], [2, 0], [3, 0]],
    [[1, 0], [2, 0], [2, 1], [3, 1]],
    [[1, 0], [1, 1], [2, 1], [3, 1]],
    [[1, 0], [2, 0], [3, 0], [3, 1]],
    [[1, 0], [2, 0]],
    [[1, 0], [1, 1], [2, 1]],
    [[1, 0], [2, 0], [2, 1]],
    [[1, 0], [1, 1], [2, 1], [2, 0]],
    [[1, 0]],
    [[1, 0], [1, 1]],
  ];
  const adv = (i) => Math.max(...SH[i].map((q) => q[0]));
  /* مكان القطعة على طريق اللاعب */
  function place(c, r, o) {
    let d = o[1];
    if (SH[o[0]].some((q) => r + q[1] * d < 0 || r + q[1] * d > 2)) d = -d;
    return SH[o[0]].map((q) => [c + q[0], r + q[1] * d]).filter((q) => q[0] <= LEN);
  }
  const rint = (n) => crypto.getRandomValues(new Uint32Array(1))[0] % n;
  function options() {
    const M = [[3, 3, 2, 1], [3, 2, 2, 1], [3, 3, 2, 2]][rint(3)],
      used = [];
    const L = M.map((a) => {
      const P = SH.map((_, i) => i).filter((i) => adv(i) === a && !used.includes(i)),
        i = P[rint(P.length)];
      used.push(i);
      return [i, rint(2) ? 1 : -1];
    });
    for (let i = 3; i > 0; i--) {
      const j = rint(i + 1);
      [L[i], L[j]] = [L[j], L[i]];
    }
    return L;
  }
  function judge(picks) {
    const c = [0, 0, 0, 0],
      ok = {};
    Object.values(picks).forEach((i) => i >= 0 && c[i]++);
    Object.keys(picks).forEach((p) => (ok[p] = picks[p] >= 0 && c[picks[p]] === 1 ? 1 : 0));
    return ok;
  }
  window.JSR_LOGIC = { SH, adv, place, options, judge, TM, LEN };

  const M$ = (p) => {
    const T = window.TFH_MONEY;
    const v = Math.round((+p || 0) * (T ? T.rate("jsr") : 1));
    return T ? T.fmt(v) : "$" + v;
  };
  const av = (k) => (k ? "img/ui/av_" + String(k).replace(/[^a-z]/g, "") + ".webp" : "img/ui/av_blue.webp");
  const colOf = (t) => TC[t] || "#ffd25a";
  const team = () => N.MODE && N.MODE.md !== "ind";
  const roster = (ctx) => N.SD().flatMap((t) => ctx.team(t).map((p) => ({ pid: p.pid, t, nm: p.name, av: p.av || "" })));
  function newGame(G) {
    Object.assign(G, { ph: "ready", gid: N.rid(6), applied: [], res: null, pl: null, S: {}, pick: {}, rd: 0, R: 0 });
  }
  function startTurn(G, now) {
    G.rd++;
    G.T = now;
    G.E = now + (G.rd === 1 ? TM.SEL0 : TM.SEL);
    G.R = 0;
    G.pick = {};
    G.opt = options();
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
      rows: G.pl.map((p) => ({ pid: p.pid, t: p.t, nm: p.nm, av: p.av, at: G.S[p.pid].c, win: W.some((w) => w.pid === p.pid) ? 1 : 0 })).sort((a, b) => b.win - a.win || b.at - a.at),
    };
    ctx.log(`🌋 جسر الحمم: ${why}`, "sys");
  }

  N.reg({
    id: "jsr",
    title: "جسر الحمم",
    skin: "gx-jsr",
    preload: () => load3d().catch(() => {}),
    how: "كل دور اللعبة تقترح <b>4 طرق</b>. صوّت لواحد بالسر: لو <b>ما أحد اختاره غيرك</b> ينبني قدامك وتمشي عليه، ولو تشابه اختياركم <b>يطيح الطريق</b>. أول واصل للنهاية يفوز.",
    defaults: () => ({}),
    setupHTML: () => "",
    check(ctx) {
      const n = roster(ctx).length;
      return n < 2 ? "تحتاج لاعبين اثنين على الأقل" : n > 6 ? "تنلعب حتى 6 لاعبين" : "";
    },
    live(G) {
      /* وقت الكشف نعرض أماكنهم قبل المشي عشان ما ينحرق الكشف */
      const o = {};
      (G.pl || []).forEach((p) => {
        const S = G.S[p.pid];
        o[p.t] = Math.max(o[p.t] || 0, G.ph === "rev" ? S.f[0] : S.c);
      });
      Object.keys(o).forEach((t) => (o[t] = [o[t], String(o[t])]));
      return o;
    },
    standing(G) {
      const o = {};
      (G.pl || []).forEach((p) => (o[p.t] = Math.max(o[p.t] || 0, G.S[p.pid].c * 10)));
      return o;
    },
    init() {
      const G = {};
      newGame(G);
      return G;
    },
    view(G, who, ctx) {
      const v = { ph: G.ph, gid: G.gid, rd: G.rd || 0, len: LEN, team: team() ? 1 : 0, t0: G.t0 || 0, T: G.T || 0, E: G.E || 0, R: G.R || 0, opt: G.opt || null };
      v.pl = (G.pl || roster(ctx)).map((p) => {
        const o = { pid: p.pid, t: p.t, nm: p.nm, av: p.av, on: ctx.online(p.pid), c: 0, r: 1, rt: "" },
          S = G.S[p.pid];
        if (S) Object.assign(o, { c: S.c, r: S.r, rt: S.rt }); /* rt: كل أرضية طريقه */
        if (G.ph === "sel") o.ch = G.pick[p.pid] != null ? 1 : 0; /* اختار أو لا، بدون وش اختار */
        if (G.R && S) Object.assign(o, { pk: S.pk, ok: S.ok, f: S.f, nw: S.nw }); /* مكانه قبل الدور، والقطعة الجديدة */
        return o;
      });
      if (who.role === "player" && N.isSeat(who.side)) {
        v.me = { t: who.side };
        if (G.ph === "sel") v.me.pk = G.pick[who.pid] == null ? -1 : G.pick[who.pid];
      }
      if (G.ph === "final") v.res = G.res;
      if (who.role === "host") {
        v.status = v.pl.map((p) => ({ pid: p.pid, sd: p.t, r: "", x: !G.pl ? "جاهز" : G.ph === "sel" ? (p.ch ? "✅ اختار" : "🤔 يفكر") : `${p.c} من ${LEN}`, ok: true, now: G.ph === "sel" && !p.ch }));
        v.ctl = G.ph === "ready" ? [{ c: "start", t: "▶ ابدأ" }] : G.ph === "final" ? [{ c: "redo", t: "🔁 إعادة اللعبة (تنسحب المكاسب)", ghost: true }] : [{ c: "force", t: "⏭ أنهِ اللعبة (الأبعد يفوز)", ghost: true }];
      }
      return v;
    },
    act(G, who, a, d, ctx) {
      if (a !== "pick" || !N.isSeat(who.side) || G.ph !== "sel") return 0;
      const now = ctx.now(),
        i = +(d && d.i);
      if (!G.pl.some((p) => p.pid === who.pid) || !d || d.r !== G.rd || ![0, 1, 2, 3].includes(i)) return 0;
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
        G.S = {};
        G.pl.forEach((p) => (G.S[p.pid] = { c: 0, r: 1, rt: "", f: [0, 1], nw: "", pk: -1, ok: 0 }));
        G.R = 0;
        G.opt = null;
        G.rd = 0;
        G.ph = "intro";
        G.t0 = now + TM.INTRO;
        ctx.log("🌋 جسر الحمم: بدأت", "sys");
        return true;
      }
      if (c === "force" && /sel|rev|intro/.test(G.ph)) {
        const m = Math.max(...G.pl.map((p) => G.S[p.pid].c));
        finish(G, ctx, G.pl.filter((p) => G.S[p.pid].c === m), "الهوست أنهى اللعبة، والأبعد يفوز");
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
        const ok = judge(P);
        G.pl.forEach((p) => {
          const S = G.S[p.pid];
          S.pk = P[p.pid];
          S.ok = ok[p.pid];
          S.f = [S.c, S.r];
          S.nw = "";
          if (S.pk < 0) return;
          const L = place(S.c, S.r, G.opt[S.pk]);
          S.nw = L.map((q) => q[0].toString(36) + q[1]).join("");
          if (S.ok) (S.rt += S.nw), ([S.c, S.r] = L[L.length - 1]);
        });
        G.R = now;
        G.ph = "rev";
        const go = G.pl.filter((p) => ok[p.pid]).map((p) => p.nm);
        ctx.log(go.length ? `🧱 تقدم: ${go.join("، ")}` : "💥 الكل تكرر! ما تقدم أحد", "act");
        ctx.later && ctx.later(TM.END + 10);
        return true;
      }
      if (G.ph === "rev" && now >= G.R + TM.END) {
        const W = G.pl.filter((p) => G.S[p.pid].c >= LEN),
          m = Math.max(...G.pl.map((p) => G.S[p.pid].c));
        if (W.length) finish(G, ctx, W, `${W.map((p) => p.nm).join(" و")} ${W.length > 1 ? "وصلوا بنفس الدور" : "وصل خط النهاية أول"}! 🏆`);
        else if (G.rd >= MAXR) finish(G, ctx, G.pl.filter((p) => G.S[p.pid].c === m), "انتهت الأدوار، والأبعد يفوز 🏆");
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
  /* رسمة القطعة: بلوكات مجسمة، والدائرة مكانك. تنعرض مثل ما بتنزل على طريقك فعلاً */
  function pieceSVG(o, r) {
    const L = place(0, r, o),
      W = 26,
      H = 18,
      D = 7;
    const b = (c, y, k) => {
      const x = c * W + 3,
        z = y * H + 3;
      return `<g class="${k}"><path class="s" d="M${x} ${z + H - 2}h${W - 2}v${D}h-${W - 2}z"/><rect class="t" x="${x}" y="${z}" width="${W - 2}" height="${H - 2}" rx="2.5"/><path class="h" d="M${x + 3} ${z + 3.5}h${W - 8}"/></g>`;
    };
    let g = "";
    for (let y = 0; y < 3; y++) {
      for (let c = 1; c < 4; c++) if (!L.some((q) => q[0] === c && q[1] === y)) g += `<rect class="e" x="${c * W + 4}" y="${y * H + 4}" width="${W - 4}" height="${H - 4}" rx="2.5"/>`;
      if (y === r) g += b(0, y, "m") + `<circle class="p" cx="${W / 2 + 2}" cy="${y * H + 9}" r="5"/>`;
      L.filter((q) => q[1] === y).forEach((q) => (g += b(q[0], y, "f")));
    }
    return `<svg viewBox="0 0 110 66" aria-hidden="true">${g}</svg>`;
  }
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
    const walked = v.R && now >= v.R + TM.WALK + 700,
      at = (p) => (v.R && !walked && p.f ? p.f[0] : p.c);
    setH(q("trk"), `<s></s>${v.pl.map((p, i) => `<u style="left:calc(${((at(p) / v.len) * 100).toFixed(1)}% + ${v.pl.slice(0, i).filter((x) => at(x) === at(p)).length * 13}px)">${face(p)}</u>`).join("")}<b>🏁</b>`);
    /* الطرق المقترحة: نفس الشكل عند الكل */
    const cur = st.selRd === v.rd && st.sel != null ? st.sel : play && v.me.pk != null ? v.me.pk : -1;
    let h = "";
    if (v.ph === "intro" || !v.opt) h = `<div class="js-info">اللعبة تقترح 4 طرق… صوّت للي تتوقع <b>ما أحد يختاره غيرك</b></div>`;
    else {
      const open = v.ph === "sel" && now <= v.E + 50,
        rev = v.R && v.ph !== "sel";
      h = `<div class="jp-h">${rev ? "نتيجة التصويت" : `اللعبة تقترح 4 طرق · ${play ? "صوّت لواحد" : "اللاعبين يصوّتون"}`}</div><div class="jp-r${v.ph === "sel" && now < v.T + 700 ? " in" : ""}" dir="ltr">${v.opt
        .map((o, i) => {
          const L = rev ? v.pl.filter((p) => p.pk === i) : [],
            n = adv(o[0]),
            cls = rev ? (L.length === 1 ? " good" : L.length ? " bad" : " none") : "";
          return `<button type="button" class="jp-b${cur === i || (rev && me && me.pk === i) ? " on" : ""}${cls}" data-js="pk" data-i="${i}" ${open && play ? "" : "disabled"} aria-label="طريق ${i + 1}، تقدمك ${n}"><kbd>${i + 1}</kbd>${pieceSVG(o, 1)}<b dir="ltr">+${n}</b>${rev ? `<i>${L.map(face).join("")}</i>` : ""}</button>`;
        })
        .join("")}</div><div class="js-bar">${
        rev
          ? me && me.pk != null
            ? me.ok
              ? `<span class="js-ok">✅ اختيارك غير الكل! تتقدم ${me.c - me.f[0]}</span>`
              : `<span class="js-bad">${me.pk < 0 ? "⌛ ما اخترت" : "💥 تشابه الاختيار! طاح الطريق"}</span>`
            : "<span></span>"
          : play
            ? cur >= 0
              ? '<span class="js-ok">صوّتت · تقدر تغيّر</span>'
              : "<span>اختيارك سري لين يخلص الوقت</span>"
            : "<span>👀 التصويت سري…</span>"
      }<span class="jl-ch">${v.ph === "sel" ? v.pl.map((p) => `<u class="${p.ch ? "y" : ""}">${face(p)}</u>`).join("") : ""}</span></div>`;
    }
    setH(q("panel"), h);
    /* النتيجة */
    const ov = q("ov");
    if (ov && v.ph === "final" && v.res && !ov._h) {
      setTimeout(() => {
        if (!ov.isConnected || ov._h) return;
        const X = v.res;
        setH(ov, `<div class="js-card2"><h3>🏁 النتيجة</h3><p class="js-win">${esc(X.why)}</p><table class="js-tab"><tbody>${X.rows.map((r) => `<tr class="${r.pid === api.me ? "me" : ""}${r.win ? " win" : ""}"><td><img src="${av(r.av)}" alt=""> ${esc(r.nm)}</td><td>${r.win ? `🏆 +${M$(X.amt)}` : `${r.at} من ${v.len} خطوة`}</td></tr>`).join("")}</tbody></table></div>`);
        ov.hidden = false;
        sfx(api, X.win.includes(api.me) ? "win" : "fanfare");
      }, st.ev.r ? 1500 : 0);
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
      if (u < TM.VER) m = "كشف التصويت…";
      once(k, "reveal");
      if (u >= TM.VER && v.pl.some((p) => p.pk >= 0 && !p.ok)) once(k + "x", "thud");
      if (u >= TM.DROP + TM.FALL && v.pl.some((p) => p.ok)) once(k + "g", "land");
      if (u >= TM.WALK + 710 && once(k + "e")) {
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
      const gl = t.getContext("webgl2") || t.getContext("webgl");
      gl && gl.getExtension("WEBGL_lose_context")?.loseContext();
      if (!gl) throw new Error("webgl");
      st.g3 = window.JSR3D.create(window.THREE, el.querySelector(".js-cv"), { G: window.JSR_LOGIC });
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
    });
    const kd = (e) => {
      if (!el.isConnected) return document.removeEventListener("keydown", kd);
      const v = st.v;
      if (!v || v.ph !== "sel" || !v.me || /input|textarea|select/i.test((e.target && e.target.tagName) || "")) return;
      const m = /^(?:Digit|Numpad)([1234])$/.exec(e.code);
      if (m) return choose(+m[1] - 1);
      const d = { ArrowRight: 1, KeyD: 1, ArrowLeft: -1, KeyA: -1 }[e.code];
      if (!d) return;
      e.preventDefault();
      const c = st.selRd === v.rd && st.sel != null ? st.sel : d > 0 ? -1 : 4;
      choose(Math.max(0, Math.min(3, c + d)));
    };
    document.addEventListener("keydown", kd);
  }
})();
