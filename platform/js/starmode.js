/* =====================================================================
   رحلة النجوم: اختيار «نمط اللعب» بغرفة الهوست + جسر الألعاب المصغرة.
   المسابقة الكلاسيكية ما تتغير. لإخفاء الوضع كله: ENABLED = false.
   ===================================================================== */
(function () {
  "use strict";
  const ENABLED = true;
  const N = window.NET,
    TF = window.TFM;
  const esc = (x) => (N ? N.esc(x) : x);
  if (!ENABLED || !N || !N.games.star) return;
  const KEY = "tfm-star";
  const load = () => {
    try {
      return Object.assign({ on: 0, rounds: 10, price: 20, prize: 10, every: 1, pack: "all", list: [], bots: 0 }, JSON.parse(localStorage.getItem(KEY) || "{}"));
    } catch (e) {
      return { on: 0, rounds: 10, price: 20, prize: 10, every: 1, pack: "all", list: [], bots: 0 };
    }
  };
  const C = load();
  /* سعر النجمة الأساسي صار $10,000 */
  if (C.v !== 2) (C.price = 10), (C.v = 2);
  if (![0, 1, 2].includes(C.every)) C.every = 1;
  if (!Array.isArray(C.list)) C.list = [];
  C.bots = 0;
  /* الافتراضي دايمًا كلاسيكي عند فتح الموقع من جديد */
  C.on = 0;
  const save = () => {
    try {
      localStorage.setItem(KEY, JSON.stringify(C));
    } catch (e) {}
  };
  /* إعدادات أقصر للألعاب وهي داخل الرحلة */
  const QUICK = { snb: { kills: 5, min: 3 }, arc: { rn: 2 }, fire: { rn: 2 }, tile: { rn: 2 }, bomb: { rn: 1 }, run: { rn: 2 }, mng: { rn: 3 }, brg: { rn: 3 }, shf: { rounds: 3 }, cpl: { rounds: 2 }, khl: { rounds: 3 }, quiz: { n: 3, T: 7 }, trivia: { n: 1 } };

  /* ---------------- الجسر ---------------- */
  function launch(G, id) {
    const sv = TF.sv;
    if (!sv || sv.game !== G || sv.starHold) return;
    const m = N.games[id];
    const hold = { game: G, lu: sv.lu, score: sv.score.slice(), gn: sv.gn, id };
    sv.game = null;
    sv.lu = null;
    let r = "";
    try {
      r = N.A.startGame(id, Object.assign({ id }, m.defaults ? m.defaults(N.ctx) : {}, QUICK[id] || {}));
    } catch (e) {
      console.error(e);
      r = "تعذّر تشغيل اللعبة";
    }
    if (typeof r === "string" && r) {
      restore(sv, hold);
      N.ctx.log(`رحلة النجوم: ما اشتغلت «${m.title}» (${r}) وتخطيناها`, "sys");
      N.games.star.mgDone(G, null);
      N.ctx.save();
      return;
    }
    sv.starHold = hold;
    N.ctx.save();
  }
  function restore(sv, h) {
    sv.game = h.game;
    sv.lu = h.lu;
    sv.score = h.score;
    sv.gn = h.gn;
    sv.paused = false;
  }
  function finishMg(cancel) {
    const sv = TF.sv,
      h = sv && sv.starHold;
    if (!h) return;
    let vals = null;
    if (!cancel && sv.game) {
      try {
        const m = N.games[sv.game.id];
        vals = (m.standing && m.standing(sv.game)) || sv.score.slice();
      } catch (e) {
        console.error(e);
        vals = sv.score.slice();
      }
    }
    if (sv.game) N.A.endGame();
    delete sv.starHold;
    restore(sv, h);
    N.games.star.mgDone(h.game, vals);
    N.ctx.save();
  }
  /* أثناء اللعبة المصغرة: «اعتماد/تخطي/إعادة» تخص اللعبة المصغرة بس، واللوحة محفوظة */
  const A0 = N.A.approve;
  N.A.approve = function () {
    if (TF.sv && TF.sv.starHold) return finishMg(false);
    return A0.apply(this, arguments);
  };
  const wrap = (k, fn) => {
    const f = N.CP[k];
    if (f) N.CP[k] = fn(f);
  };
  wrap("skip", (f) => function () {
    if (TF.sv && TF.sv.starHold) return finishMg(true);
    return f.apply(this, arguments);
  });
  wrap("redo", (f) => function () {
    const sv = TF.sv;
    if (sv && sv.starHold) {
      const h = sv.starHold;
      N.A.endGame();
      delete sv.starHold;
      restore(sv, h);
      launch(h.game, h.id);
      return "";
    }
    return f.apply(this, arguments);
  });
  ["start", "finish", "reset"].forEach((k) =>
    wrap(k, (f) => function () {
      if (TF.sv) delete TF.sv.starHold;
      return f.apply(this, arguments);
    }),
  );
  window.TFM_STAR = { launch, finishMg, cfg: C };
  /* نهاية اللعبة المصغرة: ستارة «انتهت اللعبة» بدل لوحة النتائج المعتادة، وتبقى لين تجهز الجزيرة */
  let cur = null,
    curT = 0;
  function curtain() {
    let R = null;
    try {
      R = (TF.role === "host" ? TF.roomPub && TF.sv && TF.roomPub() : TF.view && TF.view.room) || null;
    } catch (e) {}
    const S = document.querySelector(".nx-stage"),
      st = S && S._st;
    const on = R && (R.sm === 2 || (cur && R.gid === "star" && !(st && st.ready)));
    if (on && !cur) {
      cur = document.createElement("div");
      cur.className = "stm-cur";
      cur.innerHTML = `<div><svg viewBox="0 0 24 24"><path d="M12 1.800l3.100 6.500 7.100.9-5.200 4.900 1.300 7.100L12 17.700l-6.300 3.500L7 14.100 1.800 9.200l7.100-.9z" fill="#ffc928" stroke="#a85a00" stroke-width="1.200" stroke-linejoin="round"/></svg><b>انتهت اللعبة!</b><span>نشوف مين طلع الأول…</span></div>`;
      document.body.appendChild(cur);
      curT = Date.now();
      try {
        window.TFH_SOUND.play("whoosh");
      } catch (e) {}
    } else if (cur && (!on || Date.now() - curT > 20000)) {
      const c = cur;
      cur = null;
      c.classList.add("off");
      setTimeout(() => c.remove(), 600);
    }
  }
  ["view", "host", "cp"].forEach((k) => TF.on(k, curtain));
  setInterval(curtain, 200);

  /* ---------------- غرفة الهوست ---------------- */
  const seg = (k, L) => `<div class="stm-seg">${L.map(([v, t]) => `<button type="button" data-stm="${k}" data-v="${v}" aria-pressed="${String(C[k]) === String(v)}">${t}</button>`).join("")}</div>`;
  let ctxUI = null;
  function lobby(el, room, api) {
    ctxUI = { el, room, api };
    const go = el.querySelector("#go");
    if (!go) return;
    let top = el.querySelector("#stmode");
    if (!top) {
      top = document.createElement("div");
      top.id = "stmode";
      /* الطور أول شي، وتحته قائمة ألعاب الطور الكلاسيكي */
      const tag = el.querySelector("#mdTag"),
        at = tag && tag.parentNode.querySelector("#flt") ? el.querySelector("#flt") : tag ? tag.parentNode : el.querySelector("#flt");
      at.parentNode.insertBefore(top, at);
    }
    const n = (room.ros || []).filter((p) => typeof p.sd === "number" && p.on).length;
    const ind = room.md === "ind";
    const SIM = window.TFM_STARSIM;
    const title = (id) => (N.games[id] || {}).title || id;
    /* عدد البوتات المضافة ما يتعدى الناقص عن 4 */
    const bots = Math.min(C.bots, Math.max(0, 4 - n));
    let body = "";
    if (C.on) {
      const why = !ind ? "رحلة النجوم فردية: غيّر «نوع اللعب» إلى فردي" : n > 6 ? "رحلة النجوم حتى 6 لاعبين" : "";
      const ready = n >= 2 && n + bots >= 4;
      const pk = SIM.PACKS[C.pack] ? C.pack : "all";
      const games = pk === "mine" ? `<div class="stm-games">${SIM.MINI.map((id) => `<button type="button" data-stm="tog" data-v="${id}" aria-pressed="${C.list.includes(id)}">${esc(title(id))}</button>`).join("")}</div>` : `<div class="stm-games">${(SIM.PACKS[pk][2] || SIM.MINI).map((id) => `<span>${esc(title(id))}</span>`).join("")}</div>`;
      const label = api.pickPh ? "تأكيد رحلة النجوم ✓" : n < 2 ? "بانتظار لاعبين…" : n + bots < 4 ? `ناقص ${4 - n - bots}: أضف بوت أو انتظر` : "ابدأ الرحلة ▶";
      body = `<div class="stm-box"><div class="stm-hero"><img src="img/g_star.webp" alt=""><p>خريطة وحدة حتى 6 لاعبين: قرعة، نرد، لعبة مصغرة بعد كل جولة، ونجوم تشتريها بالفلوس.</p>
<div class="stm-np"><b>اللاعبين ${n + bots}/${Math.max(4, n)}</b><div class="stm-bots">${n + bots < 4 ? '<button type="button" class="tf-btn tf-sm" data-stm="bot" data-v="1">🤖 أضف بوت</button>' : ""}${bots ? `<button type="button" class="tf-btn tf-ghost tf-sm" data-stm="bot" data-v="-1">إزالة بوت</button><span>${"🤖".repeat(bots)}</span>` : ""}</div></div></div>
<div class="stm-opts"><div class="stm-g"><b>عدد الجولات</b>${seg("rounds", [[5, "5 (سريعة)"], [10, "10"], [15, "15"], [20, "20"]])}</div><div class="stm-g"><b>سعر النجمة</b>${seg("price", [[10, "$10,000"], [20, "$20,000"], [30, "$30,000"]])}</div><div class="stm-g"><b>جائزة اللعبة المصغرة</b>${seg("prize", [[5, "$5,000"], [10, "$10,000"], [20, "$20,000"]])}</div><div class="stm-g"><b>لعبة مصغرة</b>${seg("every", [[1, "كل جولة"], [2, "كل جولتين"], [0, "بدون"]])}</div>
<div class="stm-g full"><b>باكج الألعاب</b>${seg("pack", Object.entries(SIM.PACKS).map(([k, p]) => [k, p[0] + " " + p[1]]))}${games}</div></div>
${why ? `<em>${why}</em>` : ""}<button type="button" class="tf-btn tf-go tf-block" data-stm="go"${why || (!api.pickPh && !ready) || (pk === "mine" && !C.list.length && C.every) ? " disabled" : ""}>${label}</button></div>`;
    }
    const html = `<div class="stm-pick"><span>طور اللعب</span>${seg("on", [[0, "🏆 الطور الكلاسيكي"], [1, "⭐ رحلة النجوم"]])}</div>${body}`;
    if (top._h !== html) (top._h = html), (top.innerHTML = html);
    /* بنمط الرحلة نخفي اختيار الألعاب (ترجع لحالها لما تختار الكلاسيكي) */
    el.classList.toggle("stm-on", !!C.on);
  }
  function start() {
    const api = ctxUI && ctxUI.api;
    if (api && api.pickPh) return api.confirm();
    const r = N.CP.start(["star"], { base: 8000, wheel: false, auto: true, cards: "off" });
    if (r) return api && api.toast(r);
    const cp = TF.sv.cp;
    cp.opt = Object.assign({}, cp.opt, { star: { rounds: C.rounds, price: C.price, prize: C.prize, every: C.every, pack: C.pack, list: C.list.slice() } });
    N.ctx.save();
    if (api) api.after();
  }
  document.addEventListener("click", (e) => {
    const b = e.target.closest("[data-stm]");
    if (!b || !ctxUI) return;
    const k = b.dataset.stm;
    if (k === "go") return start();
    const v = b.dataset.v;
    if (k === "bot") {
      const room = ctxUI.room;
      const n = (room.ros || []).filter((p) => typeof p.sd === "number" && p.on).length;
      C.bots = Math.max(0, Math.min(4 - n, Math.min(C.bots, Math.max(0, 4 - n)) + +v));
    } else if (k === "tog") C.list = C.list.includes(v) ? C.list.filter((x) => x !== v) : C.list.concat(v);
    else C[k] = k === "pack" ? v : +v;
    save();
    if (TF.sv) {
      TF.sv.cfg && (TF.sv.cfg.star = C.on);
      N.ctx.save();
    }
    ctxUI.api.redraw();
  });
  window.TFM_STAR.lobby = lobby;
})();
