/* =====================================================================
   اكشط وخمّن (scr) — صورة تحت طبقة ذهبية، وكل لاعب يكشط نسخته من جواله.
   · كل ما كشطت أقل وعرفتها، كسبت أكثر: من $5,000 وتنزل لين $0 عند 80% كشط.
   · تكتب الإجابة، والتصحيح تلقائي (ما تنرسل الإجابة لأي جهاز قبل النتيجة).
   · 3 محاولات للصورة الوحدة، وما تتكرر الصورة بنفس الجلسة.
   ===================================================================== */
(function () {
  "use strict";
  const N = window.NET;
  if (!N) return;
  const { esc, TC } = N;
  const MAXR = 5000,
    CAP = 0.8,
    TRIES = 3,
    LEAD = 2500,
    RESMS = 6500,
    GW = 64; /* عرض شبكة حساب المساحة المكشوفة */
  const M$ = (v) => (window.TFH_MONEY ? window.TFH_MONEY.fmt(v) : "$" + v);
  const reward = (cov) => Math.max(0, Math.round((MAXR * (1 - Math.min(CAP, cov) / CAP)) / 50) * 50);

  /* صور الحزمة، ومعها بنك صور «سباق الوقت» الموجود بالموقع (data/race_bank.json) */
  const KIT = [
    ["k1", "قطة", ["قط", "بسه", "بس", "cat"], "الحيوانات"],
    ["k2", "قهوة", ["كوب قهوة", "فنجان قهوة", "فنجال قهوة", "اسبريسو", "coffee", "espresso"], "المشروبات"],
    ["k3", "رائد فضاء", ["رائدة فضاء", "astronaut"], "أشخاص ومهن"],
    ["k4", "صاروخ", ["rocket"], "أشياء"],
    ["k5", "كاميرا", ["مصور", "تصوير", "camera", "cameraman"], "أشياء"],
    ["k6", "عملات معدنية", ["عملات", "فلوس معدنية", "عملة", "نقود", "coins"], "أشياء"],
    ["k7", "طوب", ["جدار طوب", "طابوق", "طوبة", "brick", "bricks"], "أشياء"],
  ].map(([k, a, alt, cat]) => ({ id: k, img: `img/scr/${k}.jpg`, ans: a, alt, cat }));
  let BANK = null;
  const load = () => {
    if (BANK || load.p) return;
    load.p = fetch("data/race_bank.json", { cache: "no-cache" })
      .then((r) => r.json())
      .then(async (d) => {
        /* فئة صورها مو مرفوعة بالموقع تنشال */
        const ok = {};
        await Promise.all(
          (d.cats || []).map(async (c) => {
            const it = (d.items || []).find((x) => x.cat === c.id);
            ok[c.id] = !!it && (await fetch(it.img, { method: "HEAD", cache: "no-cache" }).then((r) => r.ok, () => false));
          }),
        );
        const cat = {};
        (d.cats || []).forEach((c) => (cat[c.id] = c.nm));
        BANK = (d.items || []).filter((x) => x.on !== false && x.img && x.ar && x.cat !== "football_clubs" && ok[x.cat]) /* الشعارات مكتوب عليها اسم النادي */.map((x) => ({ id: x.id, img: x.img, ans: x.ar, alt: [x.en].concat(x.alt || []).filter(Boolean), cat: cat[x.cat] || "" }));
      })
      .catch(() => (load.p = null));
  };
  load();
  const all = () => KIT.concat(BANK || []);

  /* ---------------- التصحيح ---------------- */
  const norm = (s) =>
    String(s || "")
      .toLowerCase()
      .replace(/[\u064B-\u065F\u0670\u0640]/g, "")
      .replace(/[أإآٱ]/g, "ا")
      .replace(/ة/g, "ه")
      .replace(/ى/g, "ي")
      .replace(/ؤ/g, "و")
      .replace(/ئ/g, "ي")
      .replace(/[^\p{L}\p{N}]+/gu, " ")
      .trim()
      .split(" ")
      .map((w) => (w.length > 3 && w.startsWith("ال") ? w.slice(2) : w))
      .join("");
  function near(a, b) {
    /* غلطة حرف وحدة بس، وللكلمات الطويلة */
    if (b.length < 6 || a[0] !== b[0] || Math.abs(a.length - b.length) > 1) return false;
    let i = 0;
    while (i < a.length && a[i] === b[i]) i++;
    if (i === a.length && i === b.length) return true;
    return a.length === b.length ? a.slice(i + 1) === b.slice(i + 1) : a.length > b.length ? a.slice(i + 1) === b.slice(i) : a.slice(i) === b.slice(i + 1);
  }
  function judge(q, text) {
    const g = norm(text);
    if (!g) return false;
    const L = [q.ans, ...q.alt].flatMap((s) => [s, ...String(s).split(/[()\/]|(?: أو )/)]).map(norm).filter((x) => x.length > 1);
    return L.some((a) => g === a || near(g, a));
  }
  window.SCR_LOGIC = { judge, norm, reward, KIT, all };

  /* ---------------- الهوست ---------------- */
  const roster = (ctx) => N.SD().flatMap((t) => ctx.team(t).map((p) => ({ pid: p.pid, t, nm: p.name })));
  const used = new Set();
  function startRound(G, now) {
    G.rd++;
    let L = all().filter((x) => !used.has(x.id));
    if (!L.length) used.clear(), (L = all());
    const q = L[Math.floor(Math.random() * L.length)];
    used.add(q.id);
    G.q = q;
    G.at = now + LEAD;
    G.until = G.at + G.T * 1000;
    G.st = {};
    G.pl.forEach((p) => (G.st[p.pid] = { cov: 0, miss: 0, got: null }));
    G.ph = "play";
  }
  function endRound(G, ctx, now) {
    G.ph = "res";
    G.R = now;
    ctx.log(`🪙 اكشط وخمّن — الصورة ${G.rd}: ${G.q.ans}`, "act");
  }
  const sides = (G) => [...new Set(G.pl.map((p) => p.t))];
  function finish(G, ctx) {
    G.ph = "final";
    const max = Math.max(0, ...sides(G).map((t) => G.tot[t] || 0));
    G.win = max ? sides(G).filter((t) => (G.tot[t] || 0) === max) : [];
  }
  const done = (G, pid) => G.st[pid].got || G.st[pid].miss >= TRIES;

  N.reg({
    id: "scr",
    title: "اكشط وخمّن",
    how: "صورة مغطاة بطبقة ذهبية: <b>اكشط بإصبعك أو الماوس</b> واكتب وش هي. كل ما عرفتها وأنت <b>كاشط أقل</b> كسبت أكثر (من $5,000). لك 3 محاولات.",
    defaults: () => ({ n: 5, T: 40 }),
    setupHTML(o) {
      load();
      const seg = (k, vals, lab, fmt) => `<div class="nx-opts"><b>${lab}</b><div class="seg2">${vals.map((v) => `<button type="button" data-nx="opt" data-k="${k}" data-v="${v}" aria-pressed="${String(o[k]) === String(v)}">${fmt(v)}</button>`).join("")}</div></div>`;
      return seg("n", [3, 5, 8], "عدد الصور", (v) => `${v} صور`) + seg("T", [30, 40, 60], "وقت كل صورة", (v) => `${v} ثانية`);
    },
    check(ctx) {
      load();
      return roster(ctx).length < 2 ? "تحتاج لاعبين اثنين على الأقل" : "";
    },
    init(ctx, o) {
      load();
      return { ph: "ready", gid: N.rid(6), rd: 0, nr: [3, 5, 8].includes(+(o && o.n)) ? +o.n : 5, T: [30, 40, 60].includes(+(o && o.T)) ? +o.T : 40, pl: [], st: {}, tot: {}, pt: {}, applied: [], win: [] };
    },
    view(G, who, ctx) {
      const v = { ph: G.ph, gid: G.gid, rd: G.rd, nr: G.nr, T: G.T, tm: N.MODE && N.MODE.md !== "ind" ? 1 : 0 };
      v.pl = (G.pl.length ? G.pl : roster(ctx)).map((p) => {
        const S = G.st[p.pid];
        return { pid: p.pid, t: p.t, nm: p.nm, on: ctx.online(p.pid), tot: G.pt[p.pid] || 0, cov: S ? Math.round(S.cov * 100) : 0, got: S && S.got ? S.got.pts : null, out: S && !S.got && S.miss >= TRIES ? 1 : 0 };
      });
      v.side = N.SD().map((t) => G.tot[t] || 0);
      if (G.q && G.ph !== "ready") {
        Object.assign(v, { img: G.q.img, cat: G.q.cat, at: G.at, until: G.until });
        if (G.ph === "res" || G.ph === "final") v.ans = G.q.ans;
      }
      if (who.role === "player" && N.isSeat(who.side) && G.st[who.pid]) {
        const S = G.st[who.pid];
        v.me = { miss: S.miss, got: S.got, cov: S.cov, left: TRIES - S.miss };
      }
      if (G.ph === "final") v.win = G.win;
      if (who.role === "host") {
        v.status = v.pl.map((p) => ({ pid: p.pid, sd: p.t, r: "", x: p.got != null ? "✅ عرفها" : p.out ? "❌ خلصت محاولاته" : G.ph === "play" ? `كشط ${p.cov}%` : "جاهز", ok: true, now: false }));
        v.ctl = G.ph === "ready" ? [{ c: "start", t: "▶ ابدأ" }] : G.ph === "play" ? [{ c: "skip", t: "⏭ اكشف الإجابة", ghost: true }] : G.ph === "final" ? [{ c: "redo", t: "🔁 إعادة اللعبة (تنسحب المكاسب)", ghost: true }] : [];
      }
      return v;
    },
    act(G, who, a, d, ctx) {
      if (!N.isSeat(who.side)) return 0;
      const S = G.st[who.pid],
        now = ctx.now();
      if (G.ph !== "play" || !S || now < G.at || done(G, who.pid)) return 0;
      const cov = Math.max(0, Math.min(CAP, +(d && d.cov) || 0));
      if (a === "cov") {
        if (cov <= S.cov + 0.005) return 0;
        S.cov = cov;
        return true;
      }
      if (a !== "guess" || !d || !norm(d.text)) return 0;
      S.cov = Math.max(S.cov, cov);
      if (judge(G.q, String(d.text).slice(0, 40))) {
        const pts = reward(S.cov);
        S.got = { pts, cov: Math.round(S.cov * 100) };
        G.pt[who.pid] = (G.pt[who.pid] || 0) + pts;
        G.tot[who.side] = (G.tot[who.side] || 0) + pts;
        if (pts && ctx.add(who.side, pts, "اكشط وخمّن", `scr:${G.gid}:${G.rd}:${who.pid}`)) G.applied.push([who.side, pts]);
      } else S.miss++;
      if (G.pl.every((p) => done(G, p.pid) || !ctx.online(p.pid))) endRound(G, ctx, now);
      return true;
    },
    ctl(G, c, d, ctx) {
      const now = ctx.now();
      if (c === "start" && G.ph === "ready") {
        const R = roster(ctx);
        if (R.length < 2) return "تحتاج لاعبين اثنين على الأقل";
        Object.assign(G, { pl: R.slice(0, 6), rd: 0, tot: {}, pt: {} });
        startRound(G, now);
        return true;
      }
      if (c === "skip" && G.ph === "play") return endRound(G, ctx, now), true;
      if (c === "redo" && G.ph === "final") {
        (G.applied || []).forEach(([t, p]) => ctx.add(t, -p, "إعادة اكشط وخمّن: سحب المكاسب"));
        Object.assign(G, { ph: "ready", gid: N.rid(6), rd: 0, pl: [], st: {}, tot: {}, pt: {}, applied: [], win: [], q: null });
        return true;
      }
      return "";
    },
    tick(G, ctx) {
      const now = ctx.now();
      if (G.ph === "play" && now >= G.until + 600) return endRound(G, ctx, now), true;
      if (G.ph === "res" && now >= G.R + RESMS) {
        if (G.rd < G.nr) startRound(G, now);
        else finish(G, ctx);
        return true;
      }
      return false;
    },
    render(el, v, api) {
      const st = el._st || (el._st = {});
      st.v = v;
      st.api = api;
      if (!v || v.ph == null) return;
      bind(el);
      if (v.ph === "ready" || v.ph === "final") {
        const h = v.ph === "ready" ? readyHTML(v) : finalHTML(v, api);
        if (st.key !== h) (st.key = h), (el.innerHTML = h);
        clearInterval(st.ti);
        return;
      }
      const key = `r|${v.gid}|${v.rd}`;
      if (st.key !== key) {
        st.key = key;
        el.innerHTML = liveHTML(v);
        setup(el);
        clearInterval(st.ti);
        st.ti = setInterval(() => (el.isConnected ? clock(el) : clearInterval(st.ti)), 200);
      }
      paint(el);
    },
  });

  /* ---------------- الواجهة ---------------- */
  const col = (t) => TC[t] || "#ffd25a";
  const chips = (v) =>
    v.pl
      .map((p) => {
        const s = p.got != null ? `✅ +<bdi dir="ltr">${M$(p.got)}</bdi>` : p.out ? "❌" : v.ph === "res" ? "—" : `${p.cov}%`;
        return `<div class="scr-p${p.got != null ? " ok" : ""}" style="--tc:${col(p.t)}"><b>${esc(p.nm)}</b><span>${s}</span></div>`;
      })
      .join("");
  const readyHTML = (v) =>
    `<div class="scr scr-ready"><h2>🪙 اكشط وخمّن</h2><ul><li>👆 اكشط الطبقة الذهبية بإصبعك أو الماوس</li><li>⌨️ اكتب وش في الصورة</li><li>💰 كل ما كشطت أقل كسبت أكثر</li><li>🎯 لك 3 محاولات لكل صورة</li></ul><div class="scr-pl">${v.pl.map((p) => `<div class="scr-p" style="--tc:${col(p.t)}"><b>${esc(p.nm)}</b></div>`).join("")}</div></div>`;
  function finalHTML(v, api) {
    const rows = v.pl.slice().sort((a, b) => b.tot - a.tot);
    const win = !v.win || !v.win.length ? "ما أحد عرف شي 😅" : v.win.length > 1 ? "تعادل 🤝" : v.tm ? `🏆 فاز ${esc(api.teamName(v.win[0]))}` : `🏆 فاز ${esc((v.pl.find((p) => p.t === v.win[0]) || {}).nm || "")}`;
    return `<div class="scr scr-final"><h2>${win}</h2><div class="scr-tab">${rows.map((p, i) => `<div style="--tc:${col(p.t)}"><i>${i + 1}</i><b>${esc(p.nm)}</b><span dir="ltr">${M$(p.tot)}</span></div>`).join("")}</div></div>`;
  }
  const liveHTML = (v) => `<div class="scr scr-live">
<div class="scr-top"><span>الصورة <b dir="ltr">${v.rd}/${v.nr}</b></span><span class="scr-cat">${esc(v.cat || "")}</span><span class="scr-tm" data-s="tm" dir="ltr"></span></div>
<div class="scr-bar"><span>مكشوف <b data-s="pct" dir="ltr">0%</b></span><span>تكسب <b data-s="rw" dir="ltr"></b></span></div>
<div class="scr-board" data-s="board"><img data-s="img" alt=""><canvas data-s="cv" aria-label="اكشط الصورة"></canvas></div>
<div class="scr-msg" data-s="msg" aria-live="polite"></div>
<form class="scr-form" data-s="form" autocomplete="off"><input data-s="in" maxlength="40" placeholder="وش في الصورة؟" enterkeyhint="send" aria-label="إجابتك"><button type="submit">عرفتها!</button></form>
<div class="scr-pl" data-s="pl"></div></div>`;
  const q = (el, k) => el.querySelector(`[data-s="${k}"]`);
  /* تجهيز طبقة الذهب على مقاس الصورة */
  function setup(el) {
    const st = el._st,
      img = q(el, "img"),
      cv = q(el, "cv"),
      board = q(el, "board");
    st.ready = false;
    st.cov = st.v.me ? st.v.me.cov || 0 : 0;
    st.sent = st.cov;
    st.miss = st.v.me ? st.v.me.miss : 0;
    st.gotSnd = !!(st.v.me && st.v.me.got);
    const make = (w, h) => {
      const W = 640,
        H = Math.round((640 * h) / w);
      board.style.aspectRatio = `${w} / ${h}`;
      board.style.setProperty("--ar", (w / h).toFixed(4));
      cv.width = W;
      cv.height = H;
      st.gh = Math.round((GW * H) / W);
      st.grid = new Uint8Array(GW * st.gh);
      st.clear = 0;
      const x = cv.getContext("2d");
      const g = x.createLinearGradient(0, 0, W, H);
      [[0, "#f3dc97"], [0.3, "#b8903f"], [0.52, "#f7e4a8"], [0.75, "#9a742f"], [1, "#d9b767"]].forEach(([p, c]) => g.addColorStop(p, c));
      x.fillStyle = g;
      x.fillRect(0, 0, W, H);
      for (let i = 0; i < 2600; i++) (x.fillStyle = i % 2 ? "#fff6cf55" : "#6b4d1833"), x.fillRect(Math.random() * W, Math.random() * H, 2.5, 2.5);
      x.fillStyle = "#4a3408cc";
      x.textAlign = "center";
      x.textBaseline = "middle";
      x.font = "800 52px Tajawal, sans-serif";
      x.fillText("اكشط هنا", W / 2, H / 2);
      st.ready = true;
      board.classList.add("ready");
    };
    img.onload = () => el.isConnected && make(img.naturalWidth || 4, img.naturalHeight || 3);
    img.onerror = () => {
      const m = q(el, "msg");
      if (m) m.textContent = "⚠️ تعذر تحميل الصورة، تأكد من النت";
    };
    img.src = st.v.img;
    let prev = null,
      down = null;
    const pt = (e) => {
      const r = cv.getBoundingClientRect();
      return [((e.clientX - r.left) / r.width) * cv.width, ((e.clientY - r.top) / r.height) * cv.height];
    };
    const open = () => {
      const v = st.v;
      return st.ready && v.ph === "play" && v.me && !v.me.got && v.me.left > 0 && st.api.now() >= v.at && st.cov < CAP;
    };
    const rub = (p) => {
      const x = cv.getContext("2d"),
        R = cv.width * 0.055,
        a = prev || p;
      x.globalCompositeOperation = "destination-out";
      x.lineWidth = R * 2;
      x.lineCap = x.lineJoin = "round";
      x.beginPath();
      x.moveTo(a[0], a[1]);
      x.lineTo(p[0] + 0.1, p[1]);
      x.stroke();
      const steps = Math.max(1, Math.ceil(Math.hypot(p[0] - a[0], p[1] - a[1]) / (R * 0.5))),
        cell = cv.width / GW;
      for (let s = 0; s <= steps; s++) {
        const cx = (a[0] + ((p[0] - a[0]) * s) / steps) / cell,
          cy = (a[1] + ((p[1] - a[1]) * s) / steps) / cell,
          rr = R / cell;
        for (let j = Math.max(0, Math.floor(cy - rr)); j <= Math.min(st.gh - 1, Math.ceil(cy + rr)); j++)
          for (let i = Math.max(0, Math.floor(cx - rr)); i <= Math.min(GW - 1, Math.ceil(cx + rr)); i++)
            if (!st.grid[j * GW + i] && (i + 0.5 - cx) ** 2 + (j + 0.5 - cy) ** 2 <= rr * rr) (st.grid[j * GW + i] = 1), st.clear++;
      }
      prev = p;
      st.cov = Math.min(CAP, Math.max(st.cov, st.clear / st.grid.length));
      meter(el);
    };
    cv.addEventListener("pointerdown", (e) => {
      if (!open()) return;
      e.preventDefault();
      down = e.pointerId;
      prev = null;
      try {
        cv.setPointerCapture(e.pointerId);
      } catch (x) {}
      rub(pt(e));
    });
    cv.addEventListener("pointermove", (e) => {
      if (down !== e.pointerId || !open()) return;
      e.preventDefault();
      rub(pt(e));
    });
    const up = (e) => {
      if (down !== e.pointerId) return;
      down = prev = null;
      report(el);
    };
    cv.addEventListener("pointerup", up);
    cv.addEventListener("pointercancel", up);
  }
  function report(el) {
    const st = el._st;
    if (st.v.me && !st.v.me.got && st.cov > st.sent + 0.02) (st.sent = st.cov), st.api.send("cov", { cov: +st.cov.toFixed(3) });
  }
  function meter(el) {
    const st = el._st,
      me = st.v.me,
      cov = me && me.got ? me.got.cov / 100 : st.cov || 0;
    q(el, "pct").textContent = Math.round(cov * 100) + "%";
    q(el, "rw").textContent = st.v.ph === "res" && !(me && me.got) ? "—" : M$(me && me.got ? me.got.pts : reward(cov));
  }
  function clock(el) {
    const st = el._st,
      v = st.v,
      tm = q(el, "tm");
    if (!tm) return;
    const now = st.api.now();
    tm.textContent = v.ph === "play" ? (now < v.at ? "استعد " + Math.ceil((v.at - now) / 1000) : Math.max(0, Math.ceil((v.until - now) / 1000))) : "0";
    tm.classList.toggle("low", v.ph === "play" && now > v.until - 8000);
  }
  function paint(el) {
    const st = el._st,
      v = st.v,
      me = v.me,
      res = v.ph === "res";
    const board = q(el, "board"),
      msg = q(el, "msg"),
      form = q(el, "form");
    board.classList.toggle("open", res || !!(me && me.got));
    form.hidden = !me || res || !!me.got || me.left <= 0;
    let m = "";
    if (res) m = `الإجابة: <b>${esc(v.ans)}</b>`;
    else if (!me) m = "👀 اللاعبين يكشطون ويخمنون…";
    else if (me.got) m = `✅ صح عليك! كسبت <b dir="ltr">${M$(me.got.pts)}</b>`;
    else if (me.left <= 0) m = "❌ خلصت محاولاتك، انتظر الإجابة";
    else if (me.miss) m = `❌ مو صح، باقي لك <b>${me.left}</b>`;
    else if (st.cov >= CAP) m = "وصلت حد الكشط، خمّن الحين";
    if (msg._h !== m) msg.innerHTML = msg._h = m;
    msg.className = "scr-msg" + (res || (me && me.got) ? " good" : me && me.miss ? " bad" : "");
    if (me) {
      if (me.miss > st.miss) (st.miss = me.miss), st.api.sfx.no();
      if (me.got && !st.gotSnd) (st.gotSnd = true), st.api.sfx.ok();
    }
    const pl = q(el, "pl"),
      h = chips(v);
    if (pl._h !== h) pl.innerHTML = pl._h = h;
    meter(el);
    clock(el);
  }
  function bind(el) {
    if (el._scrB) return;
    el._scrB = 1;
    el.addEventListener("submit", (e) => {
      if (!e.target.closest(".scr-form")) return;
      e.preventDefault();
      const st = el._st,
        inp = q(el, "in"),
        t = inp.value.trim();
      if (!t || !st.v.me || st.v.ph !== "play" || st.api.now() < st.v.at) return;
      st.sent = st.cov;
      st.api.send("guess", { text: t, cov: +st.cov.toFixed(3) });
      inp.value = "";
    });
  }
})();
