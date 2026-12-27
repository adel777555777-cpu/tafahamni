/* =====================================================================
   تفهمني — الواجهة الجديدة (App)
   الرحلة كاملة بنفس الأسلوب لكل الألعاب:
   شاشة البداية ← إنشاء غرفة / دخول بالكود
   (هوست) إعدادات الغرفة: النوع والعدد ← الكود ← غرفة اللعبة: اللاعبين + قائمة الألعاب + إعدادات الجولة ← بدء
   (لاعب) الكود ← الشخصية والاسم ← غرفة الانتظار
   ← اجمعوا الأموال ← [اللعبة القادمة ← عجلة المضاعف ← الشرح و«فهمت» ← المشاركين ← عد تنازلي ← اللعبة ← الأرصدة] × الجولات
   ← التتويج
   الألعاب نفسها ترسم داخل .nx-stage بنفس عقدها السابق (render(el, view, api)) بدون أي تعديل.
   ===================================================================== */
(function () {
  "use strict";
  const TF = window.TFM,
    NET = window.NET;
  if (!TF || !NET) {
    document.body.innerHTML = '<p style="padding:30px;text-align:center">ما قدرنا نحمّل المنصة. حدّث الصفحة.</p>';
    return;
  }
  const esc = TF.esc;
  const $ = (s, r) => (r || document).querySelector(s);
  const $$ = (s, r) => [...(r || document).querySelectorAll(s)];
  const LS = {
    get(k, d) {
      try {
        const v = localStorage.getItem(k);
        return v == null ? d : JSON.parse(v);
      } catch (e) {
        return d;
      }
    },
    set(k, v) {
      try {
        localStorage.setItem(k, JSON.stringify(v));
      } catch (e) {}
    },
    del(k) {
      try {
        localStorage.removeItem(k);
      } catch (e) {}
    },
  };
  const SND = () => window.TFH_SOUND;
  const play = (k) => {
    try {
      SND() && SND().play(k);
    } catch (e) {}
  };
  const money = (v) => (window.TFH_MONEY ? TFH_MONEY.fmt(v) : "$" + v);
  const plus = (v) => (window.TFH_MONEY ? TFH_MONEY.gain(v) : "+" + v);
  const now = () => Date.now();
  const hnow = () => (TF.role === "player" ? TF.hostNow() : now());
  const GD = () => window.TFH_GUIDE || { GAMES: {}, GSHORT: {}, GTIME: {}, COVER: {} };

  /* ---------------- characters ---------------- */
  const AVS = window.TFM_PAL.keys.map((k) => window.TFM_PAL.get(k));
  const avSrc = (k) => window.TFM_PAL.src(k);

  /* ---------------- games catalog ---------------- */
  const ORDER = ["run", "tbl", "tile", "bomb", "fire", "quiz", "pasha", "khl", "stop", "bln", "lzr", "hnt", "shf", "cpl", "brg", "jsr", "cut", "diff", "scr", "cook", "mng", "ltr", "trivia", "race", "memo", "clip", "meme", "words", "bet", "sync", "taste", "glass", "pen", "thief", "eng", "ball", "tob", "mdq", "bra", "arc", "snb"];
  /* رحلة النجوم طور لعب كامل، مو لعبة من القائمة */
  const MODE_G = "star";
  const isTrip = (cp) => !!cp && cp.list && cp.list.length === 1 && cp.list[0] === MODE_G;
  const gids = () => ORDER.filter((id) => NET.games[id]).concat(Object.keys(NET.games).filter((id) => !ORDER.includes(id))).filter((id) => id !== MODE_G);
  const gTitle = (id) => {
    const m = NET.games[id];
    return String((m && m.title) || (GD().GAMES[id] || {}).t || id).replace(/\s*[\u{1F300}-\u{1FAFF}\u2600-\u27BF]+\s*$/u, "");
  };
  const gDesc = (id) => (GD().GAMES[id] || {}).d || "";
  /* ?v= برقم الإصدار عشان أي صورة لعبة تتحدث تطلع جديدة عند الكل (بدون الكاش القديم) */
  const gCover = (id) => (GD().COVER[id] || "img/logo.webp") + "?v=" + (window.TFM_BUILD || "1");
  const gShort = (id) => GD().GSHORT[id] || null;
  /* نقاط الشرح: أيقونة + كلمتين */
  const stepsHTML = (s) => `<ul class="tf-g3">${s.s.map((x) => { const i = x.indexOf(" "); return `<li><i>${x.slice(0, i)}</i><span>${esc(x.slice(i + 1))}</span></li>`; }).join("")}</ul>`;
  const touchDev = () => matchMedia("(pointer:coarse)").matches || innerWidth < 700;
  const keysHTML = (s) => (s && s.k ? `<div class="tf-gkeys">${(touchDev() ? s.k.mb : s.k.pc).map(([k, t]) => `<span><kbd>${esc(k)}</kbd>${esc(t)}</span>`).join("")}</div>` : "");
  const forTeams = (id) => {
    const G = window.TFH_GPC;
    return !(G && G.T[id] && G.T[id].solo);
  };
  const forInd = (id) => {
    const G = window.TFH_GPC;
    return !!(G && G.IND[id] && G.IND[id].on);
  };
  function gStatus(id, counts, md) {
    const G = window.TFH_GPC;
    if (!G) return { st: "ok" };
    if (md === "ind") return G.evalInd(id, counts.filter((x) => x > 0).length);
    return G.evaluate(id, counts[0] | 0, counts[1] | 0);
  }
  function gNeed(id, md) {
    const G = window.TFH_GPC;
    if (!G) return "";
    if (md === "ind") {
      const c = G.IND[id];
      return c && c.on ? `${(c.c || [2, 3, 4]).join(" أو ")} لاعبين` : "للفرق بس";
    }
    const c = G.T[id];
    if (!c) return "لاعب أو أكثر بكل فريق";
    if (c.solo) return "للفردي بس";
    if (c.exact) return `${c.sizes[0]} ضد ${c.sizes[0]}`;
    if (!c.eq) return "أي عدد";
    return c.sizes.map((k) => `${k} ضد ${k}`).join(" أو ");
  }

  /* ---------------- clean start: keys of the old site never bring the old interface back ---------------- */
  (function purgeOld() {
    if (LS.get("tfm-clean", 0) >= 1) return;
    try {
      const kill = [/^tfh-sv-/, /^tfh-cid-/, /^tfh-seq-/, /^tfh-hk-/, /^tfh-ck-/, /^tfh-legacy-/, /^tfh-vr-/];
      const keys = ["tfh-join", "tfh-run", "ahbdha-pk", "ahbdha-hosting", "ahbdha-room", "tfh-hub-own", "tfh-disp", "tfh-persp", "tfh-mode", "ahbdha", "ahbdha-nick", "ahbdha-side", "tfh-ros", "tfh-av", "tfh-mul", "tfh-mulp", "tfh-drn", "ahbdha-mus", "tfh-nmreset-73", "ahbdha-wp", "ahbdha-tp", "ahbdha-qz", "ahbdha-mp", "ahbdha-gb", "ahbdha-bp", "ahbdha-cp", "ahbdha-cpsrc"];
      for (let i = localStorage.length - 1; i >= 0; i--) {
        const k = localStorage.key(i);
        if (keys.includes(k) || kill.some((r) => r.test(k))) localStorage.removeItem(k);
      }
    } catch (e) {}
    LS.set("tfm-clean", 1);
  })();

  /* ---------------- UI state ---------------- */
  const U = {
    scr: "start",
    code: "",
    nm: LS.get("tfm-name", ""),
    av: LS.get("tfm-av", ""),
    cfg: LS.get("tfm-cfg", { md: "team", n: 4, cap: [3, 3] }),
    sel: LS.get("tfm-sel", []),
    set: LS.get("tfm-set", { base: 8000, rounds: 0, wheel: true, auto: true }),
    filter: "all",
    panel: false,
    watch: "host",
    profiled: false,
    key: "",
    root: null,
    joinAt: 0,
  };
  const MAIN = () => $("#tfMain");
  const TOP = () => $("#tfTop");

  /* ---------------- helpers ---------------- */
  function toast(t) {
    if (!t) return;
    const box = $("#tfToasts");
    const d = document.createElement("div");
    d.className = "tf-toast";
    d.setAttribute("role", "status");
    d.textContent = t;
    box.appendChild(d);
    while (box.children.length > 3) box.firstChild.remove();
    setTimeout(() => d.classList.add("tf-out"), 2800);
    setTimeout(() => d.remove(), 3300);
  }
  TF.on("toast", toast);
  function modal(html, cls) {
    const m = document.createElement("div");
    m.className = "tf-modal " + (cls || "");
    m.setAttribute("role", "dialog");
    m.setAttribute("aria-modal", "true");
    m.innerHTML = `<div class="tf-frame">${html}</div>`;
    m.addEventListener("click", (e) => {
      if (e.target === m || e.target.closest("[data-close]")) closeModal(m);
    });
    document.body.appendChild(m);
    play("open");
    setTimeout(() => {
      const f = m.querySelector("input,button");
      f && f.focus({ preventScroll: true });
    }, 40);
    return m;
  }
  function closeModal(m) {
    if (!m || !m.isConnected) return;
    m.remove();
    play("close");
  }
  function ask(msg, yes, opt) {
    opt = opt || {};
    const m = modal(`<div class="tf-mhead"><h3>${esc(opt.title || "متأكد؟")}</h3></div><p class="tf-sub" style="margin-bottom:18px">${esc(msg)}</p><div class="tf-row"><button class="tf-btn ${opt.danger ? "tf-danger" : ""} tf-grow" data-k="y">${esc(opt.yes || "نعم")}</button><button class="tf-btn tf-ghost tf-grow" data-k="n">${esc(opt.no || "لا")}</button></div>`);
    m.addEventListener("click", (e) => {
      const b = e.target.closest("[data-k]");
      if (!b) return;
      closeModal(m);
      if (b.dataset.k === "y") yes();
    });
  }
  addEventListener("keydown", (e) => {
    if (e.key !== "Escape") return;
    const ms = $$(".tf-modal");
    if (ms.length) closeModal(ms[ms.length - 1]);
    else if (U.panel) {
      U.panel = false;
      render();
    }
  });
  function setHTML(el, html) {
    if (!el) return;
    if (el._h !== html) {
      el._h = html;
      el.innerHTML = html;
    }
  }
  function qrSVG(t) {
    try {
      qrcode.stringToBytes = qrcode.stringToBytesFuncs["UTF-8"];
      const q = qrcode(0, "M");
      q.addData(t, "Byte");
      q.make();
      return q.createSvgTag({ cellSize: 6, margin: 2, scalable: true });
    } catch (e) {
      return "";
    }
  }
  function joinLink(code) {
    let b = location.href.split("#")[0].split("?")[0];
    try {
      const r = document.referrer || "";
      if (window.top !== window && /^https:\/\/claude\.ai\//.test(r)) b = r.split("#")[0];
    } catch (e) {}
    return b + "#j" + code;
  }
  const seatColor = (t) => TF.TC[t] || "#f5bd3c";
  const rosterOf = (room) => (room && room.ros) || [];

  /* ---------------- top nav ---------------- */
  function drawTop() {
    const role = TF.role;
    const page = role ? "" : U.scr === "games" ? "games" : "home";
    let mid = "";
    if (role === "host" && TF.sv) {
      mid = TF.hostPlays && !U.hpReady && !(TF.sv && TF.sv.cp && TF.sv.cp.on) ? `<span class="tf-pill">🎮 هوست ولاعب</span>` : `<span class="tf-pill"><i class="tf-dot ${TF.connected() ? "" : "tf-wait"}"></i>غرفة <b class="tf-num">${esc(TF.code)}</b></span>`;
    } else if (role === "player") {
      const v = TF.view;
      const ok = v && now() - (NET.C.hostAt || 0) < 12000;
      if (v && v.me) {
        const sd = v.me.sd;
        mid = `<span class="tf-pill"><i class="tf-dot ${ok ? "" : "tf-off"}"></i>${esc(v.me.nm)} · <span style="color:${sd === "s" ? "#b2b0bf" : seatColor(sd)}">${esc(sd === "s" ? "متفرج" : v.room.teams[sd] || "")}</span></span>`;
      } else if (TF.code) mid = `<span class="tf-pill"><i class="tf-dot tf-wait"></i>غرفة <b class="tf-num">${esc(TF.code)}</b></span>`;
    }
    const nav = `<nav class="tf-nav" aria-label="القائمة"><button type="button" data-nav="home"${page === "home" ? ' aria-current="page"' : ""}>الرئيسية</button><button type="button" data-nav="games"${page === "games" ? ' aria-current="page"' : ""}>شرح الألعاب</button><button type="button" data-nav="set">الإعدادات</button></nav>`;
    TOP().classList.toggle("tf-plain", !role);
    const sw =
      TF.realRole === "host" && TF.sv
        ? TF.hostPlays
          ? `<button class="tf-icon tf-selfsw" type="button" data-nav="selfsw" aria-label="${TF.uiMode === "player" ? "شاشة الهوست" : "شاشتي كلاعب"}">${TF.uiMode === "player" ? "🎛<span>الهوست</span>" : "🎮<span>شاشتي</span>"}</button>`
          : U.hpOffer
            ? `<button class="tf-icon tf-selfsw" type="button" data-nav="selfon" aria-label="العب معهم">🎮<span>العب معهم</span></button>`
            : ""
        : "";
    setHTML(TOP(), `${nav}<div class="tf-top-mid">${mid}</div><div class="tf-top-end">${sw}${myCardOn() ? `<button class="tf-icon tf-mycard" type="button" data-mycard aria-label="كرتي السري" title="كرتي السري">🎴<span>كرتي السري</span></button>` : ""}${role ? `<button class="tf-icon" type="button" data-nav="leave" aria-label="${role === "host" ? "إغلاق الغرفة" : "الخروج من الغرفة"}" title="${role === "host" ? "إغلاق الغرفة" : "الخروج"}">⏻</button>` : ""}<button class="tf-icon" type="button" data-nav="fx" aria-label="الصوت" aria-pressed="${SND() && SND().fxOn() ? "true" : "false"}" title="المؤثرات">🔊</button><button class="tf-icon" type="button" data-nav="mus" aria-label="الموسيقى" aria-pressed="${SND() && SND().musOn() ? "true" : "false"}" title="الموسيقى">🎵</button></div>`);
  }
  document.addEventListener("click", (e) => {
    const b = e.target.closest("#tfTop [data-nav]");
    if (!b) return;
    const a = b.dataset.nav,
      S = SND();
    play("tap");
    if (a === "home") {
      if (TF.role) return leaveAsk();
      go("start");
    }
    if (a === "games") {
      if (TF.role) return gamesModal();
      go("games");
    }
    if (a === "set") settingsApp();
    if (a === "fx" && S) {
      S.setFx(!S.fxOn());
      drawTop();
    }
    if (a === "mus") settingsApp();
    if (a === "leave") leaveAsk();
    if (a === "selfsw") {
      TF.uiAs(TF.uiMode === "player" ? "host" : "player");
      render();
    }
    if (a === "selfon" && TF.realRole === "host") {
      U.hp = true;
      selfStart(TF.code, false);
    }
  });
  function settingsApp() {
    const S = SND();
    const m = modal(`<div class="tf-mhead"><h3>🎵 الصوت والموسيقى</h3><button class="tf-icon" data-close aria-label="إغلاق">✕</button></div>
<button class="tf-switch" data-s="fx" aria-pressed="${S && S.fxOn()}"><span>🔊 المؤثرات الصوتية</span><i></i></button>
<button class="tf-switch" data-s="mus" aria-pressed="${S && S.musOn()}"><span>🎵 موسيقى الألعاب</span><i></i></button>
<label class="tf-mvol"><span>صوت الموسيقى</span><input type="range" min="0" max="100" step="5" value="${S ? S.vol() : 60}" data-mvol aria-label="صوت الموسيقى"></label>`);
    m.addEventListener("input", (e) => e.target.matches("[data-mvol]") && S && S.setVol(e.target.value));
    m.addEventListener("click", (e) => {
      const b = e.target.closest("[data-s]");
      if (!b || !S) return;
      if (b.dataset.s === "fx") S.setFx(!S.fxOn());
      else S.setMus(!S.musOn());
      b.setAttribute("aria-pressed", String(b.dataset.s === "fx" ? S.fxOn() : S.musOn()));
      play("tap");
      drawTop();
    });
  }
  function leaveAsk() {
    if (TF.realRole === "host") ask("تقفل الغرفة؟ اللاعبين بيطلعون منها والمسابقة تنتهي.", hostClose, { title: "إغلاق الغرفة", yes: "اقفل الغرفة", danger: true });
    else if (TF.role === "player") ask("تطلع من الغرفة؟ تقدر ترجع بنفس الكود واسمك وتكمل برصيدك.", playerLeave, { title: "الخروج", yes: "اطلع" });
  }

  /* ============================================================ ROUTER */
  let rq = 0;
  function render() {
    if (rq) return;
    rq = requestAnimationFrame(() => {
      rq = 0;
      try {
        render0();
      } catch (e) {
        console.error(e);
      }
    });
  }
  function screenKey() {
    /* هوست ولاعب: ننتظر اتصال اللاعب قبل ما نعرض أي شاشة، عشان ما تنقلب الشاشة فجأة */
    if (U.selfPending && TF.realRole === "host") return "connecting";
    if (TF.role === "host") {
      const sv = TF.sv;
      if (!sv) return "connecting";
      const cp = sv.cp || {};
      return cp.on ? "h-" + cp.st : "h-lobby";
    }
    if (TF.role === "player") {
      const v = TF.view;
      if (!U.profiled) {
        if (TF.ann) return "p-profile";
        return now() - U.joinAt > 15000 ? "p-lost" : "p-probe";
      }
      if (!v || !v.room) return now() - U.joinAt > 25000 ? "p-lost" : "connecting";
      const cp = v.room.cp || {};
      return !cp.on || cp.st === "lobby" ? "p-lobby" : "p-" + cp.st;
    }
    return U.scr;
  }
  const SCR = {};
  const TG = window.TFM_TAGS;
  const pick = (k) => SCR[k] || SCR[k.replace(/^[hp]-/, "x-")];
  function render0() {
    drawTop();
    const k = screenKey();
    const main = MAIN();
    if (!U.root || !main.contains(U.root)) U.key = "";
    if (k !== U.key) {
      const old = pick(U.key || "-");
      if (old && old.leave) old.leave();
      U.key = k;
      main.innerHTML = "";
      U.root = document.createElement("div");
      U.root.className = "tf-screen";
      main.appendChild(U.root);
      document.documentElement.dataset.scr = k;
      const s = pick(k);
      if (s) s.mount(U.root, k);
      window.scrollTo({ top: 0 });
      stageTheme();
    }
    const s = pick(k);
    if (s && s.update) s.update(U.root, k);
    hostPanelSync();
    lostSync();
    try {
      cardsSync();
    } catch (e) {
      console.error(e);
    }
  }
  function go(scr) {
    U.scr = scr;
    if (scr === "games") history.replaceState(null, "", "#games");
    else if (!TF.role) history.replaceState(null, "", location.pathname + location.search);
    render();
  }
  /* the games' skins expect these marks on <html> while a game is on screen */
  function stageTheme(gid, who) {
    const r = document.documentElement;
    const on = !!gid;
    r.classList.toggle("th-on", on);
    r.classList.toggle("th-h", on && who === "h");
    r.classList.toggle("th-p", on && who === "p");
    if (on) r.dataset.th = gid;
    else delete r.dataset.th;
  }
  /* live countdowns: [data-until] time bars, [data-ring] rings, [data-count] numbers */
  setInterval(() => {
    const t = hnow();
    $$("[data-until]").forEach((i) => {
      const u = +i.dataset.until,
        f = +i.dataset.from || u - 8000;
      i.style.transform = `scaleX(${Math.max(0, Math.min(1, (u - t) / Math.max(1, u - f))).toFixed(3)})`;
    });
    $$("[data-ring]").forEach((r) => {
      const u = +r.dataset.ring,
        f = +r.dataset.from || u - 5000;
      const left = Math.max(0, Math.ceil((u - t) / 1000));
      r.style.setProperty("--p", Math.max(0, Math.min(1, (u - t) / Math.max(1, u - f))).toFixed(3));
      const s = String(left);
      if (r.textContent !== s) {
        r.textContent = s;
        if (left > 0 && left <= 5) play("tick");
      }
    });
    $$("[data-count]").forEach((c) => {
      const left = Math.max(1, Math.ceil((+c.dataset.count - t) / 1000));
      if (c.textContent !== String(left)) {
        c.textContent = String(left);
        play("count");
      }
    });
  }, 200);

  /* ============================================================ START + CHOOSE */
  SCR.start = {
    mount(el) {
      /* p107: صورة طولية للشاشات الطولية (الجوال) وعريضة للبي سي، والزر المرسوم بالصورة هو زر البدء */
      el.innerHTML = `<section class="tf-start"><img id="stArt" alt="تفهمني"><button type="button" id="go" class="tf-start-go" aria-label="اضغط للبدء"></button></section>`;
      const mq = matchMedia("(max-aspect-ratio: 4/5)");
      const fit = () => {
        const im = $("#stArt", el);
        if (im) im.src = mq.matches ? "img/ui/st_art_m2.webp" : "img/ui/st_art_d2.webp";
      };
      fit();
      el._mq = mq;
      el._mq.addEventListener("change", fit);
      $("#go", el).addEventListener("click", () => {
        play("start");
        go("choose");
      });
    },
  };
  SCR.choose = {
    mount(el) {
      el.innerHTML = `<img class="tf-logo" src="img/logo.webp" alt="تفهمني" style="margin-bottom:18px">
<div class="tf-choose tf-choose2">
 <form class="tf-frame tf-joinbox" id="jf" autocomplete="off"><h3>الدخول إلى غرفة</h3><p class="tf-muted" style="margin:4px 0 8px">كود الغرفة</p>
  <div class="tf-codebox">${[0, 1, 2, 3].map((i) => `<input inputmode="numeric" pattern="[0-9]*" maxlength="1" aria-label="رقم ${i + 1} من الكود" data-i="${i}">`).join("")}</div>
  <p class="tf-err" id="jErr"></p><button class="tf-btn tf-block" type="submit">ادخل الغرفة ⇠</button></form>
 <div class="tf-or"><span>أو</span></div>
 <div class="tf-tix">
  <div class="tf-ticketwrap"><button class="tf-ticket" type="button" id="mk"><span class="tf-tt"><b>إنشاء غرفة</b><small>الهوست</small></span><span class="tf-duck" style="background-image:url('img/duck.webp')"></span></button></div>
  <div class="tf-ticketwrap tf-blue"><button class="tf-ticket tf-ticket-b" type="button" id="mkp"><span class="tf-tt"><b>إنشاء غرفة<br>هوست ولاعب</b><small>الهوست يشارك كلاعب</small></span><span class="tf-duck tf-crowd" aria-hidden="true"><svg viewBox="0 0 64 64"><path d="M22 14l5 5 5-8 5 8 5-5-2 10H24z" fill="#ffcf3a"/><circle cx="32" cy="32" r="7" fill="#cfe6ff"/><path d="M19 52c0-9 6-14 13-14s13 5 13 14z" fill="#cfe6ff"/><circle cx="16" cy="36" r="5.5" fill="#9fcaff"/><path d="M5 54c0-7 5-11 11-11 3 0 6 1 8 3-3 3-5 6-5 8z" fill="#9fcaff"/><circle cx="48" cy="36" r="5.5" fill="#9fcaff"/><path d="M59 54c0-7-5-11-11-11-3 0-6 1-8 3 3 3 5 6 5 8z" fill="#9fcaff"/></svg></span></button></div>
 </div>
</div>
<div class="tf-center" style="margin-top:18px"><button class="tf-link" type="button" id="bk">رجوع ↩</button></div>`;
      const ins = $$(".tf-codebox input", el);
      const val = () => ins.map((i) => i.value).join("");
      const pre = String(U.code || "").slice(0, 4);
      ins.forEach((i, k) => (i.value = pre[k] || ""));
      ins.forEach((i, k) => {
        i.addEventListener("input", () => {
          let v = i.value.replace(/[٠-٩]/g, (d) => "٠١٢٣٤٥٦٧٨٩".indexOf(d)).replace(/\D/g, "");
          if (v.length > 1) {
            v.split("")
              .slice(0, 4 - k)
              .forEach((c, j) => (ins[k + j].value = c));
            ins[Math.min(3, k + v.length - 1)].focus();
          } else {
            i.value = v;
            if (v && k < 3) ins[k + 1].focus();
          }
          play("key");
        });
        i.addEventListener("keydown", (e) => {
          if (e.key === "Backspace" && !i.value && k > 0) ins[k - 1].focus();
        });
      });
      $("#jf", el).addEventListener("submit", (e) => {
        e.preventDefault();
        const c = val();
        if (!/^\d{4}$/.test(c)) {
          $("#jErr", el).textContent = "الكود 4 أرقام";
          play("no");
          return;
        }
        play("ok");
        playerProbe(c);
      });
      $("#mk", el).addEventListener("click", () => {
        play("pick");
        U.hp = false;
        go("host-setup");
      });
      $("#mkp", el).addEventListener("click", () => {
        play("pick");
        U.hp = true;
        go("host-setup");
      });
      $("#bk", el).addEventListener("click", () => go("start"));
      if (U.code) setTimeout(() => ins[3].focus(), 60);
    },
  };

  /* أوضاع المنافسة الثلاثة (من platform/js/modes.js): الهوست يختار وحدة والنظام يعرض الألعاب المناسبة لها بس */
  /* رسمة الوضع: شخصيات بعدد اللاعبين (فرق: أزرق ضد أحمر) */
  function modeArt(m) {
    const c = m.cfg || {}, im = (k) => `<img src="img/ui/ch_${k}.webp" alt="" loading="lazy">`;
    if (c.md === "team") { const a = (c.cap && c.cap[0]) || 2, b = (c.cap && c.cap[1]) || 2; return `<span class="tf-mart n${a + b}" aria-hidden="true">${Array(a).fill("blue").map(im).join("")}<i class="vs">VS</i>${Array(b).fill("red").map(im).join("")}</span>`; }
    const n = Math.max(2, Math.min(6, c.n || 2)), cols = ["red", "blue", "green", "yellow", "cyan", "pink"].slice(0, n);
    return `<span class="tf-mart n${n}" aria-hidden="true">${n === 2 ? im("red") + '<i class="vs">VS</i>' + im("blue") : cols.map(im).join("")}</span>`;
  }
  function modeCards(c) {
    const cur = TFM_MODES.of(c);
    return `<div class="tf-modes">${TFM_MODES.list()
      .map((m) => `<button type="button" class="tf-mode" data-k="pre" data-v="${m.k}" aria-pressed="${!!cur && cur.k === m.k}"><span class="tf-mic">${m.ic}</span><b>${esc(m.t)}</b><small>${esc(m.s)}</small><em class="tf-num">${m.g.length} لعبة</em></button>`)
      .join("")}</div>`;
  }
  function customHTML(c, nums) {
    return `<div class="tf-custom"><div class="tf-opts"><button type="button" class="tf-opt" data-k="md" data-v="ind" aria-pressed="${c.md === "ind"}">👤 فردي</button><button type="button" class="tf-opt" data-k="md" data-v="team" aria-pressed="${c.md === "team"}">👥 فرق</button></div>
${
  c.md === "ind"
    ? `<div class="tf-cnt" style="--tc:#f5bd3c"><b>عدد اللاعبين (فردي)</b>${nums("n", [2, 3, 4, 5, 6], c.n)}</div><div class="tf-note">👤 كل لاعب لحسابه · برصيد مستقل</div>`
    : `<div class="tf-cnts">${[0, 1].map((t) => `<div class="tf-cnt" style="--tc:${TF.PAL.team[t]}"><b>${t ? "الفريق الأحمر" : "الفريق الأزرق"}</b>${nums("cap", [1, 2, 3], c.cap[t], ` data-t="${t}"`)}</div>`).join("")}</div><div class="tf-note">👥 رصيد مشترك لكل فريق · بحد أقصى 3 لاعبين لكل فريق</div>`
}<p class="tf-muted" style="font-size:14px;margin:10px 0 0">في الأوضاع الأخرى تظهر كل الألعاب، والنظام يقفل اللي ما تناسب العدد.</p></div>`;
  }
  /* ============================================================ HOST: room settings (type + players) → code */
  SCR["host-setup"] = {
    mount(el) {
      el.innerHTML = `<div class="tf-narrow" style="max-width:620px"><img class="tf-logo" src="img/logo.webp" alt="تفهمني" style="width:min(240px,60%);margin-bottom:10px"><div class="tf-frame" id="hs"></div></div>`;
      el.addEventListener("click", (e) => {
        const b = e.target.closest("[data-k]");
        if (!b) return;
        const k = b.dataset.k,
          c = U.cfg;
        if (k === "pre") Object.assign(c, JSON.parse(JSON.stringify(TFM_MODES.MODES[b.dataset.v].cfg))), (U.custom = false);
        if (k === "custom") {
          U.custom = !U.custom;
          if (U.custom) c.pre = "";
        }
        if (k === "md") (c.md = b.dataset.v), (c.pre = "");
        if (k === "n") (c.n = +b.dataset.v), (c.pre = "");
        if (k === "cap") (c.cap[+b.dataset.t] = +b.dataset.v), (c.pre = "");
        if (k === "go") {
          play("success");
          LS.set("tfm-cfg", c);
          return hostCreate(c);
        }
        if (k === "back") return go("choose");
        play("tap");
        this.update(el);
      });
    },
    update(el) {
      const c = U.cfg;
      c.cap = c.cap || [3, 3];
      const nums = (k, list, cur, extra) => `<div class="tf-nums">${list.map((v) => `<button type="button" data-k="${k}" data-v="${v}"${extra || ""} aria-pressed="${cur === v}">${v}</button>`).join("")}</div>`;
      setHTML(
        $("#hs", el),
        `<h1 class="tf-title">نوع المنافسة</h1>
${U.hp ? `<p class="tf-sub tf-center tf-hpnote">🎮 هوست ولاعب: تدير الغرفة وتلعب معهم من نفس جوالك</p>` : ""}
${modeCards(c)}
<div class="tf-center" style="margin-top:12px"><button class="tf-link" type="button" data-k="custom" aria-expanded="${!!U.custom}">${U.custom ? "▲ إخفاء الأوضاع الأخرى" : "▼ أوضاع أخرى (4 لاعبين فردي · فرق حتى 3 ضد 3)"}</button></div>
${U.custom ? customHTML(c, nums) : ""}
<button class="tf-btn tf-xl tf-block" type="button" data-k="go" style="margin-top:20px">متابعة ▶</button>
<div class="tf-center" style="margin-top:14px"><button class="tf-link" type="button" data-k="back">رجوع ↩</button></div>`,
      );
    },
  };
  /* «هوست ولاعب»: جهاز الهوست يدخل غرفته كلاعب (اتصال ثاني مستقل)، ويتنقل بين شاشته كلاعب ولوحة الهوست */
  async function selfStart(code, restore) {
    const sv = LS.get("tfm-self", null);
    const saved = restore && sv && sv.code === code && sv.nm && window.TFM_PAL.get(sv.av);
    U.code = code;
    U.joinAt = now();
    U.profiled = !!saved;
    if (saved) {
      U.nm = sv.nm;
      U.av = sv.av;
    }
    TF.uiAs(saved ? "host" : "player");
    U.selfPending = true;
    render();
    let ok = false;
    try {
      ok = await TF.selfJoin(saved ? { nm: sv.nm, av: sv.av } : { nm: "", av: "" });
    } finally {
      U.selfPending = false;
    }
    if (!ok) {
      TF.uiAs("host");
      toast("ما قدرنا ندخلك كلاعب، جرّب زر «العب معهم» من فوق");
    } else if (saved) TF.profile({ nm: sv.nm, av: sv.av, sd: "a" });
    render();
  }
  function selfStop() {
    LS.del("tfm-self");
    const h = LS.get("tfm-host", null);
    if (h) LS.set("tfm-host", { ...h, hp: 0 });
    U.profiled = false;
    U.hpOffer = true;
    TF.selfLeave().then(render);
    TF.uiAs("host");
    render();
  }
  async function hostCreate(cfg) {
    const code = String(1000 + (crypto.getRandomValues(new Uint16Array(1))[0] % 9000));
    LS.set("tfm-host", { code, at: now(), hp: U.hp ? 1 : 0 });
    U.hpReady = false;
    render();
    const ok = await TF.host(code, cfg);
    if (!ok) {
      toast("ما قدرنا ننشئ الغرفة. تأكد من الإنترنت وجرّب مرة ثانية");
      LS.del("tfm-host");
      go("choose");
      return;
    }
    if (U.hp) await selfStart(code, false);
    render();
  }
  function hostClose() {
    LS.del("tfm-host");
    LS.del("tfm-self");
    TF.leave();
    go("start");
  }

  /* ============================================================ PLAYER: check the code → character + name */
  async function playerProbe(code) {
    U.code = code;
    U.joinAt = now();
    U.profiled = false;
    render();
    const ok = await TF.join(code, { nm: "", sd: "a", av: "" });
    if (!ok) {
      toast("ما قدرنا نتصل بالإنترنت، جرّب مرة ثانية");
      TF.leave();
      go("choose");
    }
    render();
  }
  async function playerRejoin(j) {
    U.code = j.code;
    U.nm = j.nm;
    U.av = j.av || "";
    U.joinAt = now();
    U.profiled = true;
    render();
    const ok = await TF.join(j.code, { nm: j.nm, sd: j.sd === undefined ? "a" : j.sd, av: j.av || "" });
    if (!ok) toast("ما قدرنا نتصل بالإنترنت");
    render();
  }
  function playerLeave() {
    if (TF.hostPlays) return selfStop();
    LS.del("tfm-join");
    U.profiled = false;
    TF.leave();
    go("start");
  }
  TF.on("ann", render);
  TF.on("kicked", () => {
    U.profiled = false;
    toast("الهوست أخرجك من الغرفة");
    go("start");
  });
  SCR["p-probe"] = {
    mount(el) {
      el.innerHTML = `<div class="tf-narrow"><div class="tf-frame tf-center"><div class="tf-spinner"></div><h2 class="tf-h2">نتأكد من الكود ${esc(U.code)}…</h2><p class="tf-sub">لحظات</p><button class="tf-link" type="button" id="x">إلغاء</button></div></div>`;
      $("#x", el).onclick = () => playerLeave();
    },
  };
  SCR.connecting = {
    mount(el) {
      el.innerHTML = `<div class="tf-narrow"><div class="tf-frame tf-center"><div class="tf-spinner"></div><h2 class="tf-h2">${TF.role === "host" ? "نجهّز غرفتك…" : "ندخلك الغرفة…"}</h2><p class="tf-sub">لحظات</p><button class="tf-link" type="button" id="x">إلغاء</button></div></div>`;
      $("#x", el).onclick = () => (TF.role === "host" ? hostClose() : playerLeave());
    },
  };
  SCR["p-lost"] = {
    mount(el) {
      el.innerHTML = `<div class="tf-narrow"><div class="tf-frame tf-center"><div style="font-size:54px">🔎</div><h2 class="tf-h2">الكود ${esc(TF.code || U.code)} غير صحيح</h2><p class="tf-sub">ما فيه غرفة مفتوحة بهالكود. تأكد منه من الهوست.</p><div class="tf-row" style="justify-content:center"><button class="tf-btn" data-k="retry">حاول مرة ثانية</button><button class="tf-btn tf-ghost" data-k="code">غيّر الكود</button></div></div></div>`;
      el.addEventListener("click", (e) => {
        const b = e.target.closest("[data-k]");
        if (!b) return;
        const code = TF.code || U.code;
        if (b.dataset.k === "retry") {
          const j = LS.get("tfm-join", null);
          if (j && j.code === code && U.profiled) playerRejoin(j);
          else playerProbe(code);
        } else {
          LS.del("tfm-join");
          U.profiled = false;
          TF.leave();
          U.code = "";
          go("choose");
        }
      });
    },
  };
  SCR["p-profile"] = {
    mount(el) {
      el.innerHTML = `<div class="tf-narrow" style="max-width:640px"><form class="tf-frame" id="pf" autocomplete="off"><h1 class="tf-title">اختر شخصيتك</h1><p class="tf-sub tf-center" id="sub"></p><div class="tf-avs" id="avs"></div>
<div class="tf-ribbon"><span>اسمك</span></div><input class="tf-input" id="nmI" maxlength="16" placeholder="اكتب اسمك" value="${esc(U.nm)}" aria-label="اسمك">
<p class="tf-err" id="err"></p><button class="tf-btn tf-xl tf-block" type="submit">تأكيد ✓</button>
<div class="tf-center" style="margin-top:12px"><button class="tf-link" type="button" id="bk">${TF.hostPlays ? "ما أبي ألعب، أدير بس" : "غيّر الكود"}</button></div></form></div>`;
      el.addEventListener("click", (e) => {
        const a = e.target.closest("[data-av]");
        if (a && !a.disabled) {
          U.av = a.dataset.av;
          play("pick");
          this.update(el);
        }
        if (e.target.closest("#bk")) playerLeave();
      });
      $("#pf", el).addEventListener("submit", (e) => {
        e.preventDefault();
        const nm = $("#nmI", el).value.replace(/\s+/g, " ").trim();
        const err = $("#err", el);
        if (!U.av) {
          err.textContent = "اختر شخصيتك أول";
          play("no");
          return;
        }
        if (nm.length < 2 || !/\p{L}/u.test(nm)) {
          err.textContent = "اكتب اسم من حرفين على الأقل";
          play("no");
          return;
        }
        U.nm = nm;
        LS.set("tfm-name", nm);
        LS.set("tfm-av", U.av);
        if (TF.hostPlays) LS.set("tfm-self", { code: TF.code, nm, av: U.av });
        else LS.set("tfm-join", { code: TF.code, nm, sd: "a", av: U.av, at: now() });
        U.profiled = true;
        U.joinAt = now();
        TF.profile({ nm, av: U.av, sd: "a" });
        play("success");
        /* هوست ولاعب: بعد تسجيلك كلاعب ترجع لشاشة الهوست تختار الألعاب، والمسابقة تنقلك لشاشتك لحالها */
        if (TF.hostPlays && !((TF.sv && TF.sv.cp) || {}).on) {
          TF.uiAs("host");
          toast("✓ انضفت كلاعب. اختر الألعاب واضغط «تأكيد الألعاب»");
        }
        render();
      });
    },
    update(el) {
      const A = TF.ann || {};
      const taken = {};
      /* شخصية لاعب راجع بنفس اسمه تبقى له */
      (A.avs || []).forEach(([k, n]) => {
        if (n !== U.nm) taken[k] = n;
      });
      if (U.av && (taken[U.av] || !window.TFM_PAL.get(U.av))) U.av = ""; /* محجوزة، أو من الشخصيات القديمة */
      $("#sub", el).textContent = `غرفة ${TF.code} · ${A.md === "ind" ? "لعب فردي" : "لعب فرق"}`;
      setHTML($("#avs", el), AVS.map((a) => `<button type="button" class="tf-av" data-av="${a.k}" style="--ac:${a.ui}" aria-pressed="${U.av === a.k}"${taken[a.k] ? " disabled" : ""} aria-label="${esc(a.n)}${taken[a.k] ? " (مع " + esc(taken[a.k]) + ")" : ""}"><i style="background-image:url('${a.src}')"></i><span>${esc(taken[a.k] || a.n)}</span></button>`).join(""));
    },
  };
  /* keep the saved join fresh (a refresh or a dropped connection brings the player straight back) */
  TF.on("view", (v) => {
    if (v && v.me && U.profiled && !TF.hostPlays) {
      const j = LS.get("tfm-join", null) || {};
      if (j.code !== TF.code || j.sd !== v.me.sd || now() - (j.at || 0) > 15000) LS.set("tfm-join", { code: TF.code, nm: v.me.nm, sd: v.me.sd, av: U.av || "", at: now() });
    }
    render();
  });

  /* ============================================================ ROOM: shared pieces */
  function roomData() {
    if (TF.role === "host") {
      const room = TF.roomPub();
      return room ? { room, cp: room.cp || {}, me: null, host: true } : null;
    }
    const v = TF.view;
    if (!v || !v.room) return null;
    return { room: v.room, cp: v.room.cp || {}, me: v.me, host: false, v };
  }
  const seats = (room) => (room.md === "ind" ? Array.from({ length: room.n }, (_, i) => i) : [0, 1]);
  const seatName = (room, t) => room.teams[t] || "";
  const seatAvs = (room, t) =>
    rosterOf(room)
      .filter((p) => p.sd === t)
      .map((p) => p.av || "");
  function capOf(room, t) {
    const c = room.cfg;
    if (room.md === "ind") return 1;
    return c && c.cap ? c.cap[t] : 3;
  }
  function needN(room) {
    const c = room.cfg || {};
    return room.md === "ind" ? c.n || 4 : (c.cap || [3, 3]).reduce((a, b) => a + b, 0);
  }
  function roomHead(room, title, host) {
    const pl = rosterOf(room).filter((p) => typeof p.sd === "number");
    const on = pl.filter((p) => p.on).length;
    return `<div class="tf-roomhead"><button type="button" class="tf-codebadge" data-qr aria-label="كود الغرفة ${esc(room.code)} — باركود ورابط"><span><small>كود الغرفة</small><b class="tf-num">${esc(room.code)}</b></span><span aria-hidden="true">📋</span></button><div class="tf-roomtitle">${esc(title)}</div><div class="tf-meta"><span class="tf-pill">نوع اللعب: <span style="color:#ffe38a">${(() => { const M = TFM_MODES.of(room.cfg); return M ? M.ic + " " + esc(M.sh) : room.md === "ind" ? "فردي" : "فرق"; })()}</span></span><span class="tf-pill">${host ? "عدد اللاعبين" : "المتصلين"}: <b class="tf-num">${on}/${needN(room)}</b></span></div></div>`;
  }
  /* players: separate colored cards (individual) or two team panels (teams) */
  function playersHTML(room, opt) {
    opt = opt || {};
    const ros = rosterOf(room);
    const ops = (p) => (opt.admin ? `<span class="tf-ops">${room.md === "ind" ? "" : `<button type="button" class="tf-mini" data-mv="${esc(p.pid)}" data-to="${p.sd === 0 ? 1 : 0}" title="انقله للفريق الثاني" aria-label="انقل ${esc(p.nm)} للفريق الثاني">⇄</button>`}<button type="button" class="tf-mini" data-mv="${esc(p.pid)}" data-to="s" title="خلّه متفرج" aria-label="خلّ ${esc(p.nm)} متفرج">👀</button><button type="button" class="tf-mini" data-kick="${esc(p.pid)}" title="طرد" aria-label="اطرد ${esc(p.nm)}">✕</button></span>` : "");
    let html;
    if (room.md === "ind") {
      const n = (room.cfg && room.cfg.n) || 4;
      html = `<div class="tf-seats tf-n${n}">${Array.from({ length: n }, (_, t) => {
        const p = ros.find((x) => x.sd === t);
        if (!p) return `<div class="tf-seat tf-empty" style="--tc:${TF.PAL.ind[t]}"><span style="font-size:34px">👤</span>انتظار لاعب…</div>`;
        return `<div class="tf-seat${opt.me === p.pid ? " tf-me" : ""}" style="--tc:${TF.PAL.ind[t]}">${ops(p)}<img src="${avSrc(p.av)}" alt=""><b>${esc(p.nm)}</b><i class="tf-dot ${p.on ? "" : "tf-off"}" title="${p.on ? "متصل" : "غير متصل"}"></i></div>`;
      }).join("")}</div>`;
    } else {
      const panel = (t) => {
        const ps = ros.filter((p) => p.sd === t),
          cap = capOf(room, t);
        const nm = opt.admin ? `<input class="tf-tname" data-tn="${t}" value="${esc(room.teams[t])}" maxlength="24" aria-label="اسم الفريق">` : esc(room.teams[t]);
        const rows = ps.map((p) => `<li class="tf-pl${p.on ? "" : " tf-off"}${opt.me === p.pid ? " tf-me" : ""}"><img src="${avSrc(p.av)}" alt=""><span class="tf-nm">${esc(p.nm)}</span>${ops(p)}<i class="tf-dot ${p.on ? "" : "tf-off"}" title="${p.on ? "متصل" : "غير متصل"}"></i></li>`);
        for (let i = ps.length; i < cap; i++) rows.push('<li class="tf-pl tf-empty">👤 انتظار لاعب…</li>');
        return `<div class="tf-tpanel" style="--tc:${seatColor(t)}"><h4>${nm}<small class="tf-num">${ps.length}/${cap}</small></h4><ul class="tf-plist">${rows.join("")}</ul></div>`;
      };
      html = `<div class="tf-vs">${panel(0)}<i>VS</i>${panel(1)}</div>`;
    }
    const sp = ros.filter((p) => p.sd === "s");
    if (sp.length) html += `<p class="tf-specs">👀 يتفرجون: ${sp.map((p) => (opt.admin ? `<button type="button" class="tf-link" style="padding:2px 10px" data-mv="${esc(p.pid)}" data-to="${room.md === "ind" ? 0 : "a"}" title="دخّله يلعب">${esc(p.nm)} ⤴</button>` : esc(p.nm))).join(" ")}</p>`;
    return html;
  }
  function qrModal() {
    const code = TF.code,
      url = joinLink(code);
    const m = modal(`<div class="tf-mhead"><h3>ادخلوا الغرفة <span class="tf-num">${esc(code)}</span></h3><button class="tf-icon" data-close aria-label="إغلاق">✕</button></div>
<div class="tf-qr">${qrSVG(url)}</div><p class="tf-sub tf-center">صوّروا الباركود بالجوال، أو افتحوا الرابط، أو اكتبوا الكود من «الدخول إلى غرفة»</p>
<input class="tf-input tf-num" readonly value="${esc(url)}" aria-label="رابط الدخول" style="font-size:15px">
<div class="tf-row" style="margin-top:12px"><button class="tf-btn tf-grow" data-cp>نسخ الرابط</button>${navigator.share ? '<button class="tf-btn tf-ghost" data-sh>مشاركة</button>' : ""}</div>`);
    m.addEventListener("click", (e) => {
      if (e.target.closest("[data-cp]")) copyText(url, "نسخنا الرابط ✓");
      if (e.target.closest("[data-sh]")) navigator.share({ title: "تفهمني", text: "ادخل غرفتنا في تفهمني بالكود " + code, url }).catch(() => {});
    });
  }
  function copyText(t, ok) {
    try {
      navigator.clipboard.writeText(t).then(
        () => (toast(ok), play("ok")),
        () => toast(t),
      );
    } catch (e) {
      toast(t);
    }
  }

  /* ============================================================ HOST: game room (lobby) */
  function counts(room) {
    const c = [0, 0, 0, 0, 0, 0];
    rosterOf(room).forEach((p) => {
      if (typeof p.sd === "number" && p.on && !p.mn) c[p.sd]++;
    });
    return room.md === "ind" ? c : [c[0], c[1]];
  }
  const saveSel = () => LS.set("tfm-sel", U.sel);
  function roundList() {
    const n = Math.max(U.sel.length, U.set.rounds | 0 || U.sel.length);
    const out = [];
    for (let i = 0; i < n && U.sel.length; i++) out.push(U.sel[i % U.sel.length]);
    return out;
  }
  SCR["h-lobby"] = {
    mount(el) {
      el.innerHTML = `<div class="tf-frame"><div id="head"></div><div id="pls"></div>
<div class="tf-row tf-lobbyrow" style="margin:20px 0 12px"><div class="tf-ribbon tf-grow" style="margin:0"><span>🎮 قائمة الألعاب</span></div><span class="tf-mdtag" id="mdTag"></span></div><div class="tg-bar" id="flt"></div>
<div class="tf-hpw" id="hpw" hidden></div><div class="tf-tiles" id="gg"></div><p class="tf-hint" id="hint"></p><div id="cdm"></div>
<div class="tf-bottom"><button class="tf-btn tf-ghost tf-sm" type="button" data-k="set">⚙ إعدادات الجولة</button><button class="tf-btn tf-go tf-xl" type="button" id="go">بدء الجولة ▶</button><button class="tf-btn tf-ghost tf-sm" type="button" data-k="how">ⓘ شرح اللعبة</button></div></div>`;
      el.addEventListener("click", (e) => this.click(e, el));
      el.addEventListener("change", (e) => {
        const i = e.target.closest("[data-tn]");
        if (!i) return;
        const names = (TF.sv.teams || []).slice();
        names[+i.dataset.tn] = i.value.trim();
        TF.CP.setTeams(names);
      });
    },
    click(e, el) {
      const t = e.target;
      if (t.closest("[data-qr]")) return qrModal();
      const f = t.closest("[data-f]");
      if (f) {
        const [w, k] = f.dataset.f.split(":");
        if (w === "s") U.fs = U.fs === k ? "" : k;
        else U.ft = U.ft === k ? "" : k;
        play("tap");
        return this.update(el);
      }
      const mv = t.closest("[data-mv]");
      if (mv) {
        const to = mv.dataset.to;
        const r = TF.A.move(mv.dataset.mv, to === "s" ? "s" : to === "a" ? NET.autoTeam(-1, mv.dataset.mv) : +to);
        if (typeof r === "string") toast(r);
        play("tap");
        return;
      }
      const kk = t.closest("[data-kick]");
      if (kk) {
        const p = TF.sv.players[kk.dataset.kick];
        if (p) ask(`تطرد ${p.name} من الغرفة؟`, () => TF.A.kick(kk.dataset.kick), { yes: "اطرده", danger: true });
        return;
      }
      const g = t.closest("[data-g]");
      if (g) {
        const id = g.dataset.g;
        const i = U.sel.indexOf(id);
        if (i >= 0) U.sel.splice(i, 1);
        else U.sel.push(id);
        saveSel();
        play(i >= 0 ? "blkDn" : "pick");
        return this.update(el);
      }
      const k = t.closest("[data-k]");
      if (k && k.dataset.k === "set") return roundSettings();
      if (k && k.dataset.k === "how") return gamesModal(U.sel[U.sel.length - 1]);
      if (t.closest("[data-hp=edit]")) {
        hpSet(false);
        play("tap");
        return this.update(el);
      }
      if (t.closest("[data-hp=now]")) return hpStart();
      if (t.closest("#go")) return TF.hostPlays ? confirmPicks() : startComp();
    },
    update(el) {
      const sv = TF.sv;
      if (!sv) return;
      const room = TF.roomPub();
      setHTML($("#head", el), roomHead(room, "غرفة اللعبة", true));
      const act = document.activeElement;
      if (!(act && act.matches && act.matches(".tf-tname"))) setHTML($("#pls", el), playersHTML(room, { admin: true }));
      const MD = TFM_MODES.of(room.cfg);
      $("#mdTag", el).innerHTML = MD ? `${MD.ic} ${esc(MD.t)} · <span class="tf-num">${MD.g.length}</span> لعبة مناسبة` : "";
      const cn = counts(room);
      U.sel = U.sel.filter((id) => NET.games[id] && TFM_MODES.has(MD, id) && (room.md === "ind" ? forInd(id) : forTeams(id)));
      const list = MD ? TFM_MODES.games(MD).filter((id) => NET.games[id]) : gids();
      /* التصفية: كم لاعب، ونوع اللعبة */
      const cnt = (w, k) => list.filter((id) => (w ? TG.grp(id, room.cfg) : TG.of(id)[0]) === k && (w ? !U.ft || TG.of(id)[0] === U.ft : !U.fs || TG.grp(id, room.cfg) === U.fs)).length,
        ordS = TG.order(room.cfg);
      if (U.fs && !list.some((id) => TG.grp(id, room.cfg) === U.fs)) U.fs = "";
      if (U.ft && !list.some((id) => TG.of(id)[0] === U.ft)) U.ft = "";
      setHTML(
        $("#flt", el),
        `<div class="tg-row"${ordS.length < 2 ? " hidden" : ""}>${ordS.filter((k) => list.some((id) => TG.grp(id, room.cfg) === k)).map((k) => `<button type="button" class="tg-f" data-f="s:${k}" aria-pressed="${U.fs === k}">${TG.S[k].ic} ${TG.S[k].n} <em class="tf-num">${cnt(1, k)}</em></button>`).join("")}</div><div class="tg-row">${Object.keys(TG.T).filter((k) => list.some((id) => TG.of(id)[0] === k)).map((k) => `<button type="button" class="tg-f tg-ft" style="--g:${TG.T[k].c}" data-f="t:${k}" aria-pressed="${U.ft === k}"><i>${TG.svg(k)}</i>${TG.T[k].n} <em class="tf-num">${cnt(0, k)}</em></button>`).join("")}</div>`,
      );
      const waitN = MD && rosterOf(room).filter((p) => typeof p.sd === "number" && p.on).length < MD.need;
      const tile = (id) => {
            const fits = room.md === "ind" ? forInd(id) : forTeams(id);
            /* قبل ما يكتمل العدد: اللعبة تنعرض مفتوحة إذا بتشتغل لما يكتملون (بدل ما تطلع كلها مقفلة) */
            const st = fits && waitN ? { st: "ok" } : fits ? gStatus(id, cn, room.md) : { st: "lock", why: room.md === "ind" ? "للفرق بس" : "للفردي بس" };
            const i = U.sel.indexOf(id);
            const badge = st.st === "draw" ? '<span class="tf-st tf-draw">قرعة</span>' : st.st === "lock" ? `<span class="tf-st tf-lock" title="${esc(st.why || "")}">${fits ? "تحتاج لاعبين" : "غير متاحة"}</span>` : "";
            return `<button type="button" class="tf-tile${st.st === "lock" ? " tf-locked" : ""}" data-g="${esc(id)}" aria-pressed="${i >= 0}"${fits ? "" : " disabled"} title="${esc(gDesc(id))}"><span class="tf-cv" style="background-image:url('${esc(gCover(id))}')"></span>${i >= 0 ? `<span class="tf-no tf-num">${i + 1}</span>` : ""}${badge}<span class="tf-t">${esc(gTitle(id))}</span>${TG.badge(id, "tg-s")}<span class="tf-tval">🏆 <span class="tf-num" dir="ltr">${money(gVal(id))}</span></span></button>`;
          };
      const vis = list.filter((id) => (!U.fs || TG.grp(id, room.cfg) === U.fs) && (!U.ft || TG.of(id)[0] === U.ft));
      setHTML(
        $("#gg", el),
        ordS
          .map((k) => {
            const L = vis.filter((id) => TG.grp(id, room.cfg) === k);
            return L.length ? `<h3 class="tg-sec"><span>${TG.S[k].ic} ${TG.S[k].n}</span><small>${TG.S[k].h}</small></h3>` + L.map(tile).join("") : "";
          })
          .join("") || '<p class="tf-muted" style="grid-column:1/-1">ما فيه ألعاب بهالتصنيف</p>',
      );
      const pl = rosterOf(room).filter((p) => typeof p.sd === "number" && p.on);
      const rounds = roundList().length;
      const warn = U.sel[0] === "mdq" ? " · ⚠️ «مداقش» خلّها ثاني لعبة" : "";
      setHTML($("#hint", el), U.sel.length ? `${rounds} ${rounds > 2 ? "جولات" : "جولة"} · ${money(U.set.base)} لكل لعبة${warn}` : "اختر الألعاب بالترتيب");
      $("#go", el).disabled = !U.sel.length || pl.length < 2;
      /* هوست ولاعب: أول شي يختار الألعاب، بعدها يطلع الكود وينتظر اللاعبين، وهو اللي يضغط ابدأ */
      const hp = TF.hostPlays;
      const pickPh = hp && !U.hpReady,
        waitPh = hp && U.hpReady;
      $("#head", el).hidden = pickPh;
      $("#pls", el).hidden = pickPh;
      $(".tf-lobbyrow", el).hidden = waitPh;
      $("#flt", el).hidden = waitPh;
      $("#gg", el).hidden = waitPh;
      $("#hint", el).hidden = waitPh;
      /* الكروت قدام الهوست على طول (والهوست اللاعب يغيرها لين يضغط ابدأ) */
      const cr = $("#cdm", el);
      setHTML(cr, cdRow());
      cr.hidden = !U.sel.length;
      $(".tf-bottom", el).hidden = waitPh;
      if (pickPh) {
        $("#go", el).disabled = !U.sel.length;
        $("#go", el).textContent = "تأكيد الألعاب ✓";
      } else if (!hp) $("#go", el).textContent = "بدء الجولة ▶";
      const w = $("#hpw", el);
      w.hidden = !hp;
      if (pickPh) setHTML(w, `<h2 class="tf-hpw-t">🎮 اختر الألعاب أول</h2>`);
      else if (waitPh) {
        const need = hpNeed(room),
          have = pl.length;
        setHTML(
          w,
          `<h2 class="tf-hpw-t">${have >= 2 ? "✅ جاهزين! ابدأ وقت ما تبي" : "⏳ بانتظار اللاعبين"}</h2><p class="tf-hpw-n"><b class="tf-num">${have}</b> <span>${have === 1 ? "لاعب" : "لاعبين"} بالغرفة</span></p><p class="tf-hpw-s">${have < 2 ? "شارك الكود. ما تبدأ المسابقة إلا إذا ضغطت أنت" : have < need ? `هالنوع يناسبه ${need} لاعبين أو أكثر، وتقدر تبدأ بالموجودين` : "تقدر تنتظر زيادة، ما تبدأ إلا إذا ضغطت أنت"}</p><button class="tf-btn tf-go tf-xl tf-hpgo" type="button" data-hp="now"${have < 2 ? " disabled" : ""}>▶ ابدأ اللعب</button><ol class="tf-hpw-g">${roundList().map((id, i) => `<li><em class="tf-num">${i + 1}</em>${esc(gTitle(id))}</li>`).join("")}</ol><div class="tf-row tf-center"><button class="tf-btn tf-ghost" type="button" data-hp="edit">✏️ تعديل الألعاب</button></div>`,
        );
      }
      /* نمط اللعب (رحلة النجوم): إضافة مستقلة، ما تغيّر شي إذا النمط كلاسيكي */
      if (window.TFM_STAR) TFM_STAR.lobby(el, room, { pickPh, waitPh, toast, confirm: () => (hpSet(true), play("lock"), render()), after: () => (play("fanfare"), hp && TF.uiAs("player"), render()), redraw: () => this.update(el) });
    },
  };
  /* ===== هوست ولاعب: البدء بيد الهوست ===== */
  function hpNeed(room) {
    const MD = TFM_MODES.of(room.cfg);
    return Math.max(2, (MD && MD.need) || 2);
  }
  function hpSet(on) {
    U.hpReady = !!on;
    try {
      drawTop();
    } catch (e) {}
    const h = LS.get("tfm-host", null);
    if (h) LS.set("tfm-host", { ...h, hpr: on ? 1 : 0 });
  }
  function hpStart() {
    if (!TF.sv || (TF.sv.cp && TF.sv.cp.on)) return;
    startComp(() => TF.uiAs("player"));
  }
  /* تنبيه بسيط للهوست إذا دخل لاعب جديد، والبدء دايمًا بيده */
  setInterval(() => {
    if (!TF.hostPlays || !U.hpReady || !TF.sv || (TF.sv.cp && TF.sv.cp.on)) return void (U.hpHv = 0);
    const have = rosterOf(TF.roomPub()).filter((p) => typeof p.sd === "number" && p.on).length;
    if (U.hpHv && have > U.hpHv) play("pick");
    U.hpHv = have;
  }, 1000);
  /* هوست ولاعب: تأكيد نهائي لاختيار الألعاب قبل ما تبدأ المسابقة */
  function confirmPicks() {
    const list = roundList();
    if (!list.length) return;
    const m = modal(`<div class="tf-mhead"><h3>✅ تأكيد نهائي</h3><button class="tf-icon" data-close aria-label="إغلاق">✕</button></div>
<p class="tf-sub tf-center" style="margin-bottom:12px">راجع الألعاب. بعد التأكيد يطلع لك كود الغرفة، وتنتظر اللاعبين، وأنت اللي تضغط «ابدأ».</p>
<ol class="tf-order tf-cfmlist">${list.map((id, i) => `<li><em class="tf-num">${i + 1}</em><img src="${esc(gCover(id))}" alt=""><span>${esc(gTitle(id))}</span></li>`).join("")}</ol>${cdRow()}
<div class="tf-row" style="margin-top:16px"><button class="tf-btn tf-go tf-grow" type="button" data-k="y">تأكيد نهائي ▶</button><button class="tf-btn tf-ghost" type="button" data-k="n">رجوع للتعديل</button></div>`);
    m.addEventListener("click", (e) => {
      const b = e.target.closest("[data-k]");
      if (!b) return;
      closeModal(m);
      if (b.dataset.k !== "y") return;
      hpSet(true);
      play("lock");
      toast("✓ هذا كود الغرفة: شاركه، وابدأ وقت ما تبي");
      render();
    });
  }
  function startComp(after, force) {
    const room = TF.roomPub(),
      cn = counts(room);
    const list = roundList();
    const lock = [...new Set(list.filter((id) => gStatus(id, cn, room.md).st === "lock"))];
    const goNow = () => {
      const r = TF.CP.start(list, { base: U.set.base, vals: U.set.vals || {}, wheel: U.set.wheel, auto: TF.hostPlays ? true : U.set.auto, cards: cdMode() });
      if (r) {
        toast(r);
        play("no");
        return;
      }
      play("fanfare");
      if (typeof after === "function") after();
      render();
    };
    if (lock.length && !force) ask(`${lock.map(gTitle).join("، ")} ما تناسب عدد اللاعبين الحالي. إذا ما اكتمل العدد وقت دورها تقدر تتخطاها. نبدأ؟`, goNow, { title: "تنبيه", yes: "ابدأ" });
    else goNow();
  }
  /* الكروت السرية: بدون / مرة وحدة / كل جولتين / كل 3 (يتحكم فيها الهوست أو الهوست اللاعب) */
  const cdMode = () => {
    const c = U.set.cards;
    return c === false || c === "off" ? "off" : [0, 2, 3].includes(c) ? c : 2;
  };
  function cdRow() {
    const m = cdMode(),
      few = roundList().length < 4;
    return `<div class="tf-cdm"><b>🎴 الكروت السرية</b><div class="tf-cdms">${[["off", "بدون كروت"], [0, "مرة وحدة"], [2, "كل جولتين"], [3, "كل 3 جولات"]].map(([v, t]) => `<button type="button" data-cdm="${v}" aria-pressed="${String(m) === String(v)}">${t}</button>`).join("")}</div>${few && m !== "off" ? "<small>تحتاج 4 جولات أو أكثر عشان تشتغل</small>" : ""}</div>`;
  }
  document.addEventListener("click", (e) => {
    const b = e.target.closest("[data-cdm]");
    if (!b) return;
    U.set.cards = b.dataset.cdm === "off" ? "off" : +b.dataset.cdm;
    LS.set("tfm-set", U.set);
    play("tap");
    document.querySelectorAll(".tf-cdm").forEach((x) => (x.outerHTML = cdRow()));
  });
  /* «إعدادات الجولة»: قيمة اللعبة، عدد الجولات، الترتيب، العجلة، الانتقال التلقائي، إعدادات كل لعبة */
  function roundSettings() {
    const m = modal(`<div class="tf-mhead"><h3>⚙ إعدادات الجولة</h3><button class="tf-icon" data-close aria-label="إغلاق">✕</button></div><div id="rs"></div><button class="tf-btn tf-block" data-close style="margin-top:16px">تم</button>`, "tf-wide");
    const draw = () => {
      const rl = roundList();
      $("#rs", m).innerHTML = `<label class="tf-field">💰 قيمة اللعبة الأساسية (مجموع جوائز الفوز قبل المضاعف، وتتوزع على المراكز)<input class="tf-input tf-num" id="base" inputmode="numeric" value="${U.set.base}"></label>
<div class="tf-field">🔁 عدد الجولات<div class="tf-nums"><button type="button" data-r="-1" aria-label="أقل">−</button><button type="button" disabled class="tf-num" style="width:70px">${rl.length}</button><button type="button" data-r="1" aria-label="أكثر">+</button></div></div>
<button class="tf-switch" data-s="wheel" aria-pressed="${!!U.set.wheel}"><span>🎡 عجلة مضاعفة المكافأة قبل كل جولة (×1 · ×1.5 · ×2 · ×3)</span><i></i></button>
<button class="tf-switch" data-s="auto" aria-pressed="${!!U.set.auto}"><span>⏭ الانتقال التلقائي للجولة التالية</span><i></i></button>
${cdRow()}
<div class="tf-ribbon"><span>ترتيب الألعاب</span></div>
${U.sel.length ? `<ol class="tf-order">${U.sel.map((id, i) => `<li><em class="tf-num">${i + 1}</em><img src="${esc(gCover(id))}" alt=""><span>${esc(gTitle(id))}</span><button class="tf-mini" data-up="${i}" aria-label="لفوق">▲</button><button class="tf-mini" data-dn="${i}" aria-label="لتحت">▼</button><button class="tf-mini" data-cfg="${esc(id)}" aria-label="إعدادات ${esc(gTitle(id))}">⚙</button><button class="tf-mini" data-rm="${i}" aria-label="شيل">✕</button></li>`).join("")}</ol>${rl.length > U.sel.length ? `<p class="tf-muted" style="font-size:14px">الجولات أكثر من الألعاب المختارة، فالألعاب تتكرر بنفس الترتيب.</p>` : ""}` : '<p class="tf-muted">ما اخترت ألعاب للحين</p>'}
<div class="tf-ribbon"><span>نوع المنافسة</span></div><button class="tf-btn tf-ghost tf-block" data-room>تغيير نوع المنافسة</button>`;
    };
    draw();
    m.addEventListener("change", (e) => {
      if (e.target.id === "base") {
        U.set.base = Math.max(0, Math.min(1e7, Math.round(+String(e.target.value).replace(/[^\d]/g, "")) || 0));
        LS.set("tfm-set", U.set);
        draw();
      }
    });
    m.addEventListener("click", (e) => {
      const t = e.target;
      const r = t.closest("[data-r]");
      if (r) {
        const cur = roundList().length;
        U.set.rounds = Math.max(U.sel.length, Math.min(30, cur + +r.dataset.r));
      }
      const s = t.closest("[data-s]");
      if (s) U.set[s.dataset.s] = !U.set[s.dataset.s];
      const up = t.closest("[data-up]"),
        dn = t.closest("[data-dn]"),
        rm = t.closest("[data-rm]");
      if (up && +up.dataset.up > 0) {
        const i = +up.dataset.up;
        [U.sel[i - 1], U.sel[i]] = [U.sel[i], U.sel[i - 1]];
      }
      if (dn && +dn.dataset.dn < U.sel.length - 1) {
        const i = +dn.dataset.dn;
        [U.sel[i + 1], U.sel[i]] = [U.sel[i], U.sel[i + 1]];
      }
      if (rm) U.sel.splice(+rm.dataset.rm, 1);
      const cfg = t.closest("[data-cfg]");
      if (cfg) return gameSettings(cfg.dataset.cfg);
      if (t.closest("[data-room]")) {
        closeModal(m);
        return roomConfig();
      }
      if (r || s || up || dn || rm) {
        saveSel();
        LS.set("tfm-set", U.set);
        play("tap");
        draw();
        render();
      }
    });
  }
  function roomConfig() {
    const c = JSON.parse(JSON.stringify(TF.sv.cfg || U.cfg));
    const m = modal(`<div class="tf-mhead"><h3>إعدادات الغرفة</h3><button class="tf-icon" data-close aria-label="إغلاق">✕</button></div><div id="rc"></div><button class="tf-btn tf-block" data-save style="margin-top:16px">حفظ</button>`);
    const draw = () => {
      const nums = (k, list, cur, extra) => `<div class="tf-nums">${list.map((v) => `<button type="button" data-k="${k}" data-v="${v}"${extra || ""} aria-pressed="${cur === v}">${v}</button>`).join("")}</div>`;
      $("#rc", m).innerHTML = `${modeCards(c)}<div class="tf-center" style="margin-top:10px"><button class="tf-link" type="button" data-k="custom">${U.custom ? "▲ إخفاء الأوضاع الأخرى" : "▼ أوضاع أخرى"}</button></div>${U.custom ? customHTML(c, nums) : ""}<p class="tf-muted" style="font-size:14px;margin:12px 0 0">تغيير الوضع ينقل اللاعبين تلقائيًا، وقائمة الألعاب تتحدث حسب الوضع.</p>`;
    };
    draw();
    m.addEventListener("click", (e) => {
      const b = e.target.closest("[data-k]");
      if (b) {
        const k = b.dataset.k;
        if (k === "pre") Object.assign(c, JSON.parse(JSON.stringify(TFM_MODES.MODES[b.dataset.v].cfg))), (U.custom = false);
        if (k === "custom") (U.custom = !U.custom), U.custom && (c.pre = "");
        if (k === "md") (c.md = b.dataset.v), (c.pre = "");
        if (k === "n") (c.n = +b.dataset.v), (c.pre = "");
        if (k === "cap") (c.cap[+b.dataset.t] = +b.dataset.v), (c.pre = "");
        play("tap");
        draw();
      }
      if (e.target.closest("[data-save]")) {
        const r = TF.CP.config(c);
        if (r) toast(r);
        U.cfg = c;
        LS.set("tfm-cfg", c);
        closeModal(m);
        render();
      }
    });
  }
  /* a game's own options (the game's setupHTML) + race picture categories */
  function gameSettings(id) {
    const m0 = NET.games[id];
    if (!m0) return;
    const ctx = NET.ctx;
    const saved = LS.get("tfm-opts", {});
    const opt = Object.assign({ id }, m0.defaults ? m0.defaults(ctx) : {}, saved[id] || {}, ((TF.sv.cp || {}).opt || {})[id] || {});
    const m = modal(`<div class="tf-mhead"><h3>⚙ ${esc(gTitle(id))}</h3><button class="tf-icon" data-close aria-label="إغلاق">✕</button></div><div class="tf-gopts" id="gopt"></div><button class="tf-btn tf-block" data-save style="margin-top:14px">حفظ</button>`, "tf-wide");
    const box = $("#gopt", m);
    const draw = () => {
      let h = "";
      try {
        h = m0.setupHTML ? m0.setupHTML(opt, ctx) : "";
      } catch (e) {
        console.error(e);
      }
      h = h.replace(/\s*\(تتغير من صفحة سباق الوقت القديمة\)/g, "");
      if (id === "race" && window.TFH && TFH.allCats) {
        const cats = TFH.allCats().filter((c) => (c.items || []).length);
        const sel = opt.sel || [];
        h += `<div class="nx-opts"><b>فئات الصور</b><div class="tf-cats">${cats.map((c) => `<button type="button" class="tf-cat" data-cat="${esc(c.id)}" aria-pressed="${sel.includes(c.id)}">${c.img || (c.items[0] && c.items[0].src) ? `<img src="${esc(c.img || c.items[0].src)}" alt="">` : ""}<span>${esc(c.nm)} <small class="tf-num">${c.items.length}</small></span></button>`).join("")}</div></div>`;
      }
      const vv = gVal(id);
      box.innerHTML = `<div class="tf-valbox"><b>🏆 قيمة مكافأة هذه اللعبة</b><div class="tf-valrow"><button type="button" class="tf-icon" data-val="-1000" aria-label="أقل">−</button><input type="number" min="0" step="500" inputmode="numeric" id="gval" value="${vv}" aria-label="قيمة المكافأة بالدولار"><button type="button" class="tf-icon" data-val="1000" aria-label="أكثر">+</button></div><small class="tf-muted">الفائز ياخذها (مضروبة في مضاعف العجلة). القيمة العامة: <span class="tf-num" dir="ltr">${money(+U.set.base || 8000)}</span></small></div>` + (h.trim() ? h : '<p class="tf-muted">هذي اللعبة ما لها إعدادات ثانية، تشتغل مباشرة.</p>');
      $$("[data-nx='opt']", box).forEach((b) => {
        let v = b.dataset.v;
        try {
          v = JSON.parse(v);
        } catch (e) {}
        if (!b.hasAttribute("aria-pressed")) b.setAttribute("aria-pressed", String(JSON.stringify(opt[b.dataset.k]) === JSON.stringify(v)));
      });
    };
    draw();
    m.addEventListener("click", (e) => {
      const b = e.target.closest("[data-nx='opt']");
      if (b) {
        let v = b.dataset.v;
        try {
          v = JSON.parse(v);
        } catch (x) {}
        opt[b.dataset.k] = v;
        play("tap");
        return draw();
      }
      const vb = e.target.closest("[data-val]");
      if (vb) {
        const inp = $("#gval", m);
        inp.value = Math.max(0, (+inp.value || 0) + +vb.dataset.val);
        play("tap");
        return;
      }
      const c = e.target.closest("[data-cat]");
      if (c) {
        const s = new Set(opt.sel || []);
        s.has(c.dataset.cat) ? s.delete(c.dataset.cat) : s.add(c.dataset.cat);
        opt.sel = [...s];
        play("tap");
        return draw();
      }
      if (e.target.closest("[data-save]")) {
        if (id === "race" && !(opt.sel || []).length) return toast("اختر فئة وحدة على الأقل");
        const gv = Math.max(0, Math.round(+$("#gval", m).value || 0));
        U.set.vals = Object.assign({}, U.set.vals || {});
        if (gv > 0 && gv !== (+U.set.base || 8000)) U.set.vals[id] = gv;
        else delete U.set.vals[id];
        LS.set("tfm-set", U.set);
        const o = Object.assign({}, opt);
        delete o.id;
        TF.CP.setOpt(id, o);
        const s2 = LS.get("tfm-opts", {});
        s2[id] = o;
        LS.set("tfm-opts", s2);
        if (id === "race" && window.TFH && TFH.RC) TFH.RC.sel = (o.sel || []).slice();
        play("ok");
        toast("انحفظت إعدادات " + gTitle(id));
        closeModal(m);
        render();
      }
    });
    m.addEventListener("change", (e) => {
      const s = e.target.closest("select[data-opt],input[data-opt]");
      if (!s) return;
      let v = s.type === "checkbox" ? s.checked : s.value;
      try {
        v = JSON.parse(v);
      } catch (x) {}
      opt[s.dataset.opt] = v;
      draw();
    });
  }

  /* ============================================================ PLAYER: waiting room */
  SCR["p-lobby"] = {
    mount(el) {
      el.innerHTML = `<div class="tf-frame"><div id="head"></div><div id="pls"></div><div class="tf-center" style="margin-top:18px"><div class="tf-spinner" style="width:44px;height:44px;border-width:5px;margin-bottom:8px"></div><h2 class="tf-h2">الهوست يجهّز المسابقة</h2><div class="tf-row" style="justify-content:center;margin-top:14px" id="acts"></div></div></div>`;
      el.addEventListener("click", (e) => {
        if (e.target.closest("[data-qr]")) return copyText(TF.code, "نسخنا الكود ✓");
        const b = e.target.closest("[data-k]");
        if (!b) return;
        if (b.dataset.k === "swap") {
          const v = TF.view;
          TF.profile({ sd: v.me.sd === 0 ? 1 : 0 });
          play("tap");
        }
        if (b.dataset.k === "play") {
          TF.profile({ sd: 0 });
          play("tap");
        }
      });
    },
    update(el) {
      const v = TF.view;
      if (!v) return;
      const room = v.room,
        me = v.me;
      setHTML($("#head", el), roomHead(room, "غرفة الانتظار", false));
      setHTML($("#pls", el), playersHTML(room, { me: me.pid }));
      let acts = "";
      if (room.md !== "ind" && me.sd !== "s") {
        const other = me.sd === 0 ? 1 : 0;
        const full = rosterOf(room).filter((p) => p.sd === other).length >= capOf(room, other);
        if (!full) acts = `<button class="tf-btn tf-ghost tf-sm" data-k="swap">انتقل إلى ${esc(room.teams[other])}</button>`;
      }
      if (me.sd === "s") acts = `<span class="tf-pill">👀 أنت متفرج${room.md === "ind" ? "" : " (الفريقين مكتملين)"}</span><button class="tf-btn tf-ghost tf-sm" data-k="play">ادخل تلعب</button>`;
      setHTML($("#acts", el), acts);
    },
  };

  /* ============================================================ SCENES (same for host and players) */
  function pcards(room, cp, list) {
    const rank = {};
    (cp.rank || []).forEach((x) => (rank[x.t] = x.r));
    const lead = (cp.rank || [])[0];
    return list
      .map((t) => {
        const avs = seatAvs(room, t);
        const leader = lead && lead.t === t && lead.v > 0 && !(cp.rank[1] && cp.rank[1].v === lead.v);
        return `<div class="tf-pcard${leader ? " tf-lead" : ""}" style="--tc:${seatColor(t)}"><span class="tf-rk tf-num">${rank[t] || ""}</span><div class="tf-avrow${avs.length > 2 ? " tf-many" : ""}">${(avs.length ? avs : [""]).map((a) => `<img src="${avSrc(a)}" alt="">`).join("")}</div><b>${esc(seatName(room, t))}</b><span class="tf-cash">🪙 <span class="tf-num">${money((cp.tot || [])[t] || 0)}</span></span></div>`;
      })
      .join("");
  }
  /* بطاقات جانبية للعبة القادمة: صور اللاعبين + رصيد واضح */
  function nside(room, cp, list) {
    const lead = (cp.rank || [])[0];
    return list
      .map((t) => {
        const avs = seatAvs(room, t);
        const leader = lead && lead.t === t && lead.v > 0 && !(cp.rank[1] && cp.rank[1].v === lead.v);
        return `<div class="tf-ncard${leader ? " tf-lead" : ""}" style="--tc:${seatColor(t)}">${leader ? '<span class="tf-ncrown" aria-hidden="true">👑</span>' : ""}<b class="tf-nname">${esc(seatName(room, t))}</b><div class="tf-navs${avs.length > 1 ? " tf-multi" : ""}">${(avs.length ? avs : [""]).map((a) => `<img src="${avSrc(a)}" alt="">`).join("")}</div><div class="tf-nbal"><small>الرصيد</small><span class="tf-num">${money((cp.tot || [])[t] || 0)}</span></div></div>`;
      })
      .join("");
  }
  /* قيمة مكافأة الفوز لكل لعبة (خاصة باللعبة أو العامة من إعدادات الجولة) */
  const gVal = (id) => {
    const v = +((U.set.vals || {})[id] || 0);
    return v > 0 ? v : +U.set.base || 8000;
  };
  const roundPill = (cp) => `<div class="tf-round"><span>الجولة <span class="tf-num">${cp.i + 1} / ${cp.list.length}</span></span><span class="tf-dots">${cp.list.map((_, i) => `<i class="${i < cp.i ? "tf-done" : i === cp.i ? "tf-now" : ""}"></i>`).join("")}</span></div>`;
  function hostBar(D, btns) {
    return D.host ? `<div class="tf-hostbar">${btns}</div>` : "";
  }
  /* «اجمعوا الأموال» */
  SCR["x-money"] = {
    mount(el) {
      el.innerHTML = `<section class="tf-scene"><div class="tf-scene-in" id="sc"></div></section>`;
      el.addEventListener("click", (e) => {
        if (e.target.closest("[data-now]")) TF.CP.now();
      });
      play("fanfare");
    },
    update(el) {
      const D = roomData();
      if (!D) return;
      const { room, cp } = D;
      if (isTrip(cp)) {
        const o = cp.so || {},
          k = (v) => money((v || 10) * 1000);
        return setHTML(
          $("#sc", el),
          `<img class="tf-tripcv" src="${esc(gCover(MODE_G))}" alt=""><div class="tf-kicker">⭐ طور اللعب</div><h1 class="tf-big">رحلة النجوم</h1><p class="tf-goal">خريطة وحدة من البداية للنهاية، وصاحب أكثر نجوم يفوز.</p>
<div class="tf-facts"><div><b class="tf-num">${o.rounds || 10}</b><span>جولات على الخريطة</span></div><div><b class="tf-num">${k(o.price)}</b><span>سعر النجمة</span></div>${o.every === 0 ? "" : `<div><b class="tf-num">${k(o.prize)}</b><span>جائزة اللعبة المصغرة</span></div>`}</div>
<p class="tf-muted" style="margin:0">الرحلة تبدأ خلال</p><div class="tf-ring tf-num" data-ring="${cp.until}" data-from="${cp.t0}">5</div>${hostBar(D, '<button class="tf-btn tf-sm" data-now>ابدأ الآن ⏭</button>')}`,
        );
      }
      setHTML(
        $("#sc", el),
        `<img class="tf-logo" src="img/logo.webp" alt="" style="width:min(220px,50%)"><div class="tf-coins">💰</div><h1 class="tf-big">اجمعوا الأموال!</h1><p class="tf-goal">الهدف: تجمعون أكبر رصيد مالي افتراضي. ${room.md === "ind" ? "كل لاعب لحسابه." : "كل فريق برصيد مشترك."}</p>
<div class="tf-facts"><div><b class="tf-num">${money(0)}</b><span>رصيد البداية للجميع</span></div><div><b class="tf-num">${cp.list.length}</b><span>${cp.list.length > 2 ? "جولات" : "جولة"}</span></div><div><b class="tf-num">${money(cp.base)}</b><span>قيمة اللعبة الأساسية</span></div></div>
<p class="tf-muted" style="margin:0">المسابقة تبدأ خلال</p><div class="tf-ring tf-num" data-ring="${cp.until}" data-from="${cp.t0}">5</div>${hostBar(D, '<button class="tf-btn tf-sm" data-now>ابدأ الآن ⏭</button>')}`,
      );
    },
  };
  /* «اللعبة القادمة» */
  SCR["x-next"] = {
    mount(el) {
      el.innerHTML = `<section class="tf-scene tf-nxscene"><div class="tf-scene-in" id="sc"></div></section>`;
      el.addEventListener("click", (e) => {
        if (e.target.closest("[data-now]")) TF.CP.now();
      });
      play("whoosh");
    },
    update(el) {
      const D = roomData();
      if (!D) return;
      const { room, cp } = D;
      const id = cp.list[cp.i];
      const tot = cp.tot || [];
      const key = id + cp.t0 + "|" + tot.join(",");
      if (el._k === key) return;
      el._k = key;
      const S = seats(room);
      /* الترتيب حسب الرصيد الحالي (المتعادلين بنفس المركز) */
      const ord = S.slice().sort((x, y) => (tot[y] || 0) - (tot[x] || 0) || x - y);
      const rk = {};
      ord.forEach((t, i) => (rk[t] = i && (tot[t] || 0) === (tot[ord[i - 1]] || 0) ? rk[ord[i - 1]] : i + 1));
      const lead = ord.length > 1 && (tot[ord[0]] || 0) > (tot[ord[1]] || 0) ? ord[0] : -1;
      const avImgs = (t) => {
        const avs = seatAvs(room, t);
        return (avs.length ? avs : [""]).map((a) => `<img src="${avSrc(a)}" alt="">`).join("");
      };
      const g = gShort(id),
        n = cp.list.length,
        dots = cp.list.map((_, i) => `<i class="${i < cp.i ? "tf-done" : i === cp.i ? "tf-now" : ""}"></i>`).join("");
      setHTML(
        $("#sc", el),
        `<div class="ng" style="--g:${TG.type(id).c}">
<div class="ng-cv"><div class="ng-img" style="background-image:url('${esc(gCover(id))}')"></div><i class="ng-shine" aria-hidden="true"></i></div>
<div class="ng-b"><div class="ng-k">${isTrip(cp) ? "<b>⭐ طور اللعب</b>" : `<b>اللعبة القادمة</b><span>الجولة <em class="tf-num">${cp.i + 1}</em> من <em class="tf-num">${n}</em></span>`}</div>
<h1>${esc(gTitle(id))}</h1>
${isTrip(cp) ? "" : `<div class="tg-line">${TG.badge(id, "tg-l")}${TG.size(id, "tgz-l")}</div>`}
${g ? `<p class="ng-goal">🎯 ${esc(g.g)}</p>` : `<p class="ng-goal">${esc(gDesc(id))}</p>`}
<p class="ng-val">🏆 ${isTrip(cp) ? "جائزة بطل الرحلة" : "الجائزة"} <b class="tf-num" dir="ltr">${money(cp.base)}</b></p>${fxChips(room, cp)}
${isTrip(cp) ? "" : `<div class="ng-dots">${dots}</div>`}</div>
<div class="ng-ps">${ord.map((t, i) => `<div class="ng-p${t === lead ? " on" : ""}" style="--tc:${seatColor(t)};--d:${(0.45 + i * 0.09).toFixed(2)}s"><em class="tf-num">${rk[t]}</em><span class="ng-av">${avImgs(t)}</span><b>${esc(seatName(room, t))}<span class="tf-cdics">${seatCdIcons(room, cp, t)}</span></b><strong class="tf-num" dir="ltr">${money(tot[t] || 0)}</strong></div>`).join("")}</div>
</div>${hostBar(D, '<button class="tf-btn tf-sm" data-now>التالي ⏭</button>')}`,
      );
    },
  };
  /* عجلة مضاعفة المكافأة: كل الأجهزة تشوف نفس النتيجة (تحددها جهة الهوست). تنعرض فوق الشرح بنفس الشاشة */
  const SPIN = 4300;
  function wheelMount(el, W, base) {
    const key = W.t0 + "|" + W.k;
    if (el._k === key) return;
    el._k = key;
    el.innerHTML = `<div class="tf-reelwrap"><i class="tf-reel-ptr" aria-hidden="true"></i><div class="tf-reel" id="reel" aria-hidden="true"><div class="tf-reel-strip" id="strip"></div><div class="tf-reel-win"></div></div></div><div id="out" class="tf-wout" aria-live="polite"></div>`;
    const opts = W.opts || [1, 1.5, 2, 3];
    const k = W.k | 0;
    const REP = 14;
    const cells = [];
    for (let r = 0; r < REP; r++) opts.forEach((v) => cells.push(v));
    const strip = $("#strip", el);
    const reel = $("#reel", el);
    /* 3 خانات ظاهرة والوسطى هي النتيجة */
    const w = reel.clientWidth / 3;
    strip.innerHTML = cells.map((v, i) => `<span data-c="${i}" style="width:${w}px">×${v}</span>`).join("");
    const C = reel.clientWidth / 2;
    const target = (REP - 3) * opts.length + k;
    const to = C - (target * w + w / 2);
    const from = C - (1 * w + w / 2);
    const left = Math.max(0, SPIN - Math.max(0, hnow() - W.t0));
    strip.style.transition = "none";
    strip.style.transform = `translateX(${left ? from : to}px)`;
    const out = $("#out", el);
    out.innerHTML = '<span class="tf-wwait">🎡 قرعة مضاعفة المكافأة…</span>';
    const showRes = () => {
      const mult = opts[k];
      const hit = strip.querySelector(`[data-c="${target}"]`);
      hit && hit.classList.add("tf-hit");
      out.innerHTML = `<div class="tf-reward"><span>${seats((roomData() || {}).room).length > 2 ? "مجموع الجوائز:" : "مكافأة الفوز:"}</span> <span dir="ltr" class="tf-num">${money(base)} × ${mult} = <b>${money(Math.round(base * mult))}</b></span></div>`;
      play(mult >= 2 ? "win" : "reveal");
      render();
    };
    if (left) {
      play("drum");
      requestAnimationFrame(() =>
        requestAnimationFrame(() => {
          strip.style.transition = `transform ${left}ms cubic-bezier(0.12, 0.75, 0.12, 1)`;
          strip.style.transform = `translateX(${to}px)`;
        }),
      );
      setTimeout(() => el.isConnected && el._k === key && showRes(), left + 120);
    } else showRes();
  }
  /* أسماء اللاعبين على الجنبين (الأزرق يمين والأحمر يسار، والفردي بالتناوب). بالجوال ينزلون تحت */
  function sidePlayers(room, ps, sd) {
    const ind = room.md === "ind";
    const L = ps.slice().sort((x, y) => x.sd - y.sd).filter((p, i) => (ind ? i % 2 : p.sd) === sd);
    return `<aside class="tf-gside tf-gs${sd}"${ind ? "" : ` style="--tc:${seatColor(sd)}"`}>${ind ? "" : `<h4>${esc(seatName(room, sd))}</h4>`}${L.map((p) => `<div class="tf-gsp${p.r ? " tf-r" : ""}" style="--tc:${seatColor(p.sd)}"><img src="${avSrc(p.av)}" alt=""><b>${esc(p.nm)}</b><i>${p.r ? "✓ جاهز" : "يقرأ…"}</i></div>`).join("")}</aside>`;
  }
  /* شرح اللعبة + «فهمت» + الجاهزية ← المشاركين ← عد تنازلي */
  SCR["x-intro"] = {
    mount(el) {
      el.innerHTML = `<section class="tf-scene tf-introscene"><div class="tf-scene-in"><div id="wh" class="tf-wheeltop" hidden></div><div id="sc"></div></div></section>`;
      el.addEventListener("click", (e) => {
        const b = e.target.closest("[data-i]");
        if (!b) return;
        const a = b.dataset.i;
        if (a === "got") {
          TF.send("got", {});
          play("ready");
          b.disabled = true;
          b.textContent = "✓ جاهز";
          el._got = 1;
        }
        if (a === "now") {
          const r = TF.CP.now();
          if (r) toast(r);
        }
        if (a === "skip") ask(isTrip((roomData() || {}).cp) ? "تلغي رحلة النجوم؟" : "تتخطى هاللعبة وتروح للجولة اللي بعدها؟", () => {
        const r = TF.CP.skip();
        if (typeof r === "string" && r) toast(r);
      }, { yes: "تخطّ" });
      });
    },
    update(el) {
      const D = roomData();
      if (!D || !D.cp.intro) return;
      const { room, cp } = D,
        I = cp.intro,
        id = I.gid;
      const wh = $("#wh", el);
      const W = I.ph === "guide" ? I.wh : null;
      const spinning = !!W && hnow() < W.t0 + SPIN;
      if (wh.hidden !== !W) wh.hidden = !W;
      if (W) wheelMount(wh, W, cp.base);
      /* ملفات اللعبة تنحمّل وقت الشرح عشان تفتح جاهزة */
      if (el._pre !== id) {
        el._pre = id;
        const gm = NET.games[id];
        gm && gm.preload && gm.preload();
      }
      const trip = isTrip(cp);
      const kick = trip ? '<div class="tf-kicker">⭐ طور اللعب</div>' : `<div class="tf-kicker">🎬 الجولة <span class="tf-num">${cp.i + 1} / ${cp.list.length}</span> · المضاعف <span class="tf-num">${spinning ? "؟" : "×" + (cp.mult || 1)}</span></div>`;
      let body = "",
        hb = "";
      if (I.ph === "guide") {
        const s = gShort(id);
        const mine = !D.host && (I.ps || []).find((p) => p.pid === D.me.pid);
        const ps = I.ps || [];
        const pot = cp.base * (spinning ? 1 : cp.mult || 1);
        const P = TFM_MODES.shares(seats(room).length);
        const prize = seats(room).length < 3 ? `<span class="tf-pz1">🏆 <em class="tf-num">${money(Math.round(pot))}</em></span>` : P.map((p, i) => (p ? `<span class="tf-pz${i + 1}">${["🥇", "🥈", "🥉"][i] || ""} <em class="tf-num">${money(Math.round(pot * p))}</em></span>` : "")).join("");
        const who = ps.filter((p) => p.pid).map((p) => `<span class="tf-g-p${p.r ? " tf-r" : ""}" style="--tc:${seatColor(p.sd)}" title="${esc(p.nm)}"><img src="${avSrc(p.av)}" alt=""><b>${esc(p.nm)}</b><i>${p.r ? "✓" : "…"}</i></span>`).join("");
        body = `<div class="tf-g2"><div class="tf-g2-cv" style="background-image:url('${esc(gCover(id))}')"></div><div class="tf-g2-b">
${trip ? '<small class="tf-g2-k">⭐ طور اللعب</small>' : W ? "" : `<small class="tf-g2-k">الجولة <span class="tf-num">${cp.i + 1}/${cp.list.length}</span> · <span class="tf-num">×${spinning ? "؟" : cp.mult || 1}</span></small>`}<h1>${esc(gTitle(id))}</h1>${trip ? "" : `<div class="tg-line">${TG.badge(id)}${TG.size(id)}</div>`}${s ? `<p class="tf-g2-g">${esc(s.g)}</p>${stepsHTML(s)}${keysHTML(s)}<p class="tf-g2-p">🏅 ${esc(s.p)}</p>` : `<p class="tf-g2-g">${esc(gDesc(id))}</p>`}
<div class="tf-g2-z">${prize}</div>${fxChips(room, cp)}
<div class="tf-g2-w">${who}</div>
<div class="tf-g2-a">${mine ? (mine.r ? '<button class="tf-btn tf-go tf-xl tf-got" disabled>✓ جاهز</button>' : '<button class="tf-btn tf-go tf-xl tf-got" data-i="got">جاهز</button>') : ""}<div class="tf-timebar"><i data-until="${I.until}" data-from="${I.t0}"></i></div></div></div></div>`;
        hb = `<button class="tf-btn tf-sm" data-i="now">ابدأ الحين ⏭</button><button class="tf-btn tf-ghost tf-sm" data-i="skip">${trip ? "إلغاء الرحلة" : "تخطّي اللعبة"}</button>`;
      } else if (I.ph === "draw") {
        const ind = room.md === "ind";
        const cols = (I.cols || []).map((c) => `<div class="tf-col" style="--tc:${seatColor(c.t)}"><h4>${esc(seatName(room, c.t))}</h4>${c.ps.map((p) => `<div class="tf-p${I.shown ? (p.in ? " tf-in" : " tf-out") : ""}"><img src="${avSrc(p.av)}" alt="">${esc(p.nm)}${I.shown && p.in ? " ⭐" : ""}</div>`).join("")}</div>`).join("");
        body = `${kick}<h1 class="tf-gtitle">${I.vt ? "🎲 قسمة الفريقين" : ind ? "قرعة المواجهة" : "اختيار ممثلي الفرق"}</h1><p class="tf-goal">${I.vt ? (I.shown ? "هذا فريقك لهاللعبة بس، ونتيجته تروح لرصيدك أنت" : "مين بيكون معك؟") : I.shown ? `أصحاب الإطار الذهبي بيلعبون${I.lab ? " · " + esc(I.lab) : ""}، والباقين يتابعون ويشجعون` : "مين بيلعب هالمرة؟"}</p><div class="tf-draw${ind ? " tf-ind" : ""}${I.shown ? "" : " tf-spin"}">${cols}</div><div class="tf-timebar"><i data-until="${I.until}" data-from="${I.t0}"></i></div>`;
        if (I.shown && el._drawn !== I.t0) {
          el._drawn = I.t0;
          play("reveal");
        }
        hb = '<button class="tf-btn tf-sm" data-i="now">ابدأ ⏭</button>';
      } else if (I.ph === "go") {
        body = `${kick}<div class="go-bg" style="background-image:url('${esc(gCover(id))}')"></div>${TG.badge(id, "tg-l")}<h1 class="tf-gtitle go-t">${esc(gTitle(id))}</h1><div class="tf-count tf-num" data-count="${I.until}">${Math.max(1, Math.ceil((I.until - hnow()) / 1000))}</div>${gShort(id) ? `<p class="go-g">🎯 ${esc(gShort(id).g)}</p>` : ""}`;
      } else {
        body = `${kick}<div class="tf-coverframe" style="width:min(460px,100%)"><div style="background-image:url('${esc(gCover(id))}')"></div></div><h1 class="tf-gtitle" style="margin-top:14px">${esc(gTitle(id))}</h1><p class="tf-err" style="font-size:19px">⏳ ${esc(I.msg || "")}</p>`;
        hb = I.ph === "wait" ? '<button class="tf-btn tf-sm" data-i="now">حاول تبدأ الآن</button><button class="tf-btn tf-ghost tf-sm" data-i="skip">تخطّي اللعبة</button>' : "";
      }
      const key = I.ph + "|" + id + "|" + I.t0;
      if (el._k !== key) {
        el._k = key;
        if (I.ph === "guide") play("open");
        if (I.ph === "go") play("start");
      }
      setHTML($("#sc", el), body + hostBar(D, hb));
    },
  };

  /* ============================================================ الكروت السرية (واجهة) */
  const CDS = () => window.TFM_CARDS;
  const cardImg = (c, cls) => {
    const C = CDS() && CDS().get(c);
    return C ? `<img class="tf-cdimg ${cls || ""}" src="${C.img}?v=${window.TFM_BUILD || 1}" alt="${esc(C.n)}" draggable="false">` : "";
  };
  /* الجوكر: شبكة كل الكروت يختار منها وحدة */
  const jokGrid = (sel, at) => `<div class="tf-jk">${CDS()
    .ids.filter((c) => c !== CDS().JOKER)
    .map((c) => `<button type="button" class="tf-jkc${sel === c ? " tf-on" : ""}" ${at}="${c}" aria-label="${esc(CDS().get(c).n)}: ${esc(CDS().get(c).d)}">${cardImg(c)}</button>`)
    .join("")}</div>`;
  const kindPill = (c) => {
    const C = CDS().get(c),
      K = CDS().kind(c);
    return `<span class="tf-cdk tf-cdk-${C.v || C.k}">${K[1]} ${K[0]}</span>`;
  };
  const pidAv = (room, pid) => ((room.ros || []).find((p) => p.pid === pid) || {}).av || "";
  const seatAv = (room, t) => seatAvs(room, t)[0] || "";
  /* رمز حالة الكرت بجانب اسم اللاعب (بدون كشف نوعه) */
  function cdIcon(cd, pid) {
    const x = cd && (cd.st || []).find((p) => p.pid === pid);
    if (!x || !x.ok) return "";
    const s = x.u ? "used" : cd.exp ? "exp" : "ok";
    const t = { ok: "عنده كرت سري", used: "استخدم كرته", exp: "انتهت صلاحية كرته" }[s];
    return `<img class="tf-cdmini tf-cdmini-${s}" src="img/cards/back.webp" alt="${t}" title="${t}" draggable="false">`;
  }
  function seatCdIcons(room, cp, t) {
    const cd = cp && cp.cd;
    if (!cd) return "";
    return (room.ros || [])
      .filter((p) => p.sd === t)
      .map((p) => cdIcon(cd, p.pid))
      .join("");
  }
  /* نافذة تكبير الكرت: معاينة فقط (الضغط ما يعني اختيار) */
  function cardZoom(c, opt) {
    opt = opt || {};
    const C = CDS().get(c);
    const m = modal(`<div class="tf-mhead"><h3>تفاصيل الكرت</h3><button class="tf-icon" data-close aria-label="إغلاق">✕</button></div>
<div class="tf-cdzoom">${cardImg(c, "tf-cdbig")}<div class="tf-cdinfo"><div>${kindPill(c)}</div><p class="tf-cdd">${esc(C.d)}</p><div class="tf-cdfacts"><span>☝️ يُستخدم مرة وحدة</span><span>⌛ صالح لين قبل آخر جولة</span></div>
${opt.pick ? `<button class="tf-btn tf-xl tf-block" data-zk="pick">✓ اختيار هذا الكرت</button>` : ""}<button class="tf-btn tf-ghost tf-block" data-close>إغلاق</button></div></div>`, "tf-cdmodal tf-wide");
    m.addEventListener("click", (e) => {
      if (e.target.closest('[data-zk="pick"]')) {
        closeModal(m);
        opt.pick && opt.pick();
      }
    });
  }
  function cdProgress(cd, list) {
    const st = cd.st || [];
    const ok = st.filter((p) => p.ok).length;
    return `<div class="tf-cdpanel"><h4>👥 التقدم العام</h4><ul class="tf-cdplist">${st
      .map((p) => `<li style="--tc:${seatColor(p.sd)}"><img src="${avSrc(p.av)}" alt=""><b>${esc(p.nm)}</b><i class="tf-cdic ${p.ok ? "tf-cdic-ok" : "tf-cdic-wait"}" aria-hidden="true">?</i><span class="${p.ok ? "tf-ok" : "tf-muted"}">${p.ok ? "✓ تم الاختيار" : "يختار الآن…"}</span></li>`)
      .join("")}</ul><div class="tf-cdbar"><i style="width:${st.length ? Math.round((ok / st.length) * 100) : 0}%"></i></div><p class="tf-cdcount">تم الاختيار <span class="tf-num" dir="ltr">${ok} / ${st.length}</span></p>${list || ""}</div>`;
  }
  const cdRules = `<div class="tf-cdpanel tf-cdrules"><h4>ℹ️ معلومات مهمة</h4><ul><li>🃏 يطلع لك كرتين وتختار واحد منهم</li><li>👑 الكروت القوية نادرة، وأندرها الجوكر: تختار أي كرت وتستخدمه</li><li>🔒 الاختيار نهائي وما يتغير</li><li>🙈 كرتك يبقى سري لين تستخدمه</li><li>⏱️ تستخدمه في مهلة 20 ثانية بعد نتائج كل لعبة</li><li>⌛ تستخدمه لين قبل آخر جولة</li><li>🔄 الهوست يحدد متى تتوزع كروت جديدة: مرة وحدة، كل جولتين، أو كل 3 جولات</li></ul></div>`;
  /* شريط الألعاب الجاية (في شاشة اختيار الكرت) */
  function upGames(D) {
    const cp = D.cp,
      from = Math.max(cp.i + 1, (cp.cd && cp.cd.re) || 0);
    return `<div class="tf-ug"><b>🎮 الألعاب الجاية:</b><div>${cp.list
      .slice(from)
      .map((g, k) => `<span class="${k ? "" : "now"}"><i style="background-image:url('${esc(gCover(g))}')"></i><em><small>${k ? `الجولة <b class="tf-num">${from + k + 1}</b>` : "القادمة"}</small>${esc(gTitle(g))}</em></span>`)
      .join("")}</div></div>`;
  }
  /* شاشة اختيار الكرت (قبل أول جولة) */
  SCR["x-cards"] = {
    mount(el) {
      el.innerHTML = `<section class="tf-scene tf-cdscene"><div class="tf-scene-in" id="sc"></div></section>`;
      el._sel = 0;
      el.addEventListener("click", (e) => {
        /* الضغط على الكرت = اختيار مؤقت (يلغي اللي قبله)، والتأكيد من الزر اللي تحته */
        const z = e.target.closest("[data-cdo]");
        if (z && !el._busy) {
          const c = +z.dataset.cdo;
          el._sel = el._sel === c ? 0 : c;
          play(el._sel ? "pick" : "tap");
          SCR["x-cards"].update(el);
          return;
        }
        if (e.target.closest("[data-cdx]") && !el._busy) {
          el._sel = 0;
          play("tap");
          SCR["x-cards"].update(el);
          return;
        }
        if (e.target.closest("[data-cdok]") && el._sel && !el._busy) {
          el._busy = 1;
          TF.send("cpick", { c: el._sel });
          play("lock");
          SCR["x-cards"].update(el);
          setTimeout(() => {
            el._busy = 0;
            el.isConnected && SCR["x-cards"].update(el);
          }, 6000);
        }
        if (e.target.closest("[data-now]")) ask("اللي ما اختار ياخذ كرت عشوائي من كرتيه، وتبدأ الجولة.", () => TF.CP.now(), { title: "ابدأ الآن", yes: "ابدأ" });
      });
      play("shuffle");
    },
    update(el) {
      const D = roomData();
      if (!D) return;
      const cd = D.cp.cd || {};
      const mine = !D.host && D.me && D.me.cd;
      let body;
      if (mine && !mine.pick) {
        if (mine.opts.indexOf(el._sel) < 0) el._sel = 0;
        const cards = mine.opts
          .map((c) => {
            const on = el._sel === c;
            return `<div class="tf-cdslot${on ? " tf-on" : ""}"><button type="button" class="tf-cdc tf-cdc2${on ? " tf-on" : ""}" data-cdo="${c}" aria-pressed="${on}" aria-label="${esc(CDS().get(c).n)}: ${esc(CDS().get(c).d)}"${el._busy ? " disabled" : ""}>${on ? '<span class="tf-cdtk" aria-hidden="true">✓</span>' : ""}${cardImg(c)}</button>${on ? `<button type="button" class="tf-btn tf-cdconf" data-cdok${el._busy ? " disabled" : ""}>${el._busy ? "⏳ جاري الحفظ…" : "✓ تأكيد الاختيار"}</button>` : ""}</div>`;
          })
          .join("");
        body = `<div class="tf-cdhead"><div class="tf-kicker">${cd.re ? "🔄 توزيع جديد" : "🎴 الكروت السرية"}</div><h1 class="tf-cdh1">اختر كرتك السري</h1><p class="tf-goal">${cd.re && D.cp.until ? `⏳ <b class="tf-num" data-ring="${D.cp.until}">30</b> · ` : ""}${mine.old ? "كرتك القديم موجود معها. " : ""}طلع لك كرتين، اختر واحد: اضغط عليه وبعدين أكّد من الزر اللي تحته.</p></div>
${upGames(D)}
<div class="tf-cdlay"><aside class="tf-cdside">${cdProgress(cd)}</aside><div class="tf-cdrow tf-cdrow2" id="cdrow">${cards}</div><aside class="tf-cdside tf-cdside2">${cdRules}</aside></div>
<div class="tf-cdfoot">${el._sel ? `<button type="button" class="tf-btn tf-ghost tf-cdcancel" data-cdx${el._busy ? " disabled" : ""}>إلغاء الاختيار</button>` : '<p class="tf-muted">👆 اضغط على كرت لاختياره</p>'}</div>`;
      } else if (mine && mine.pick) {
        body = `<div class="tf-cddone"><div class="tf-cdtick" aria-hidden="true">✓</div><h1 class="tf-cdh1">تم اختيار كرتك!</h1>${cardImg(mine.pick, "tf-cdmid")}<p class="tf-goal">انحفظ كرتك السري. تقدر تستخدمه في الوقت المناسب لين قبل آخر جولة من زر «كرتي السري» فوق.</p></div>${cdProgress(cd)}`;
      } else {
        body = `<div class="tf-cdhead"><div class="tf-kicker">🎴 الكروت السرية</div><h1 class="tf-cdh1">انتظار اللاعبين</h1><p class="tf-goal">كل لاعب وصله كرتين ويختار واحد. الكروت القوية نادرة، وأنواعها سرية.</p></div><div class="tf-cdwait">${cdProgress(cd, hostBar(D, '<button class="tf-btn tf-block" data-now>ابدأ الآن ⏭</button>'))}${cdRules}</div>`;
      }
      const row = $("#cdrow", el),
        sx = row ? row.scrollLeft : null;
      setHTML($("#sc", el), body);
      const r2 = $("#cdrow", el);
      if (r2 && sx != null) r2.scrollLeft = sx;
    },
  };
  /* زر «كرتي السري» + نافذة الدفاع + كشف الكرت للجميع + تنبيه آخر فرصة */
  const CDU = { seen: -1, ovK: 0, defK: 0, defM: null };
  /* بيانات اللاعب: هوست ولاعب ياخذها من اتصاله كلاعب حتى لو هو على شاشة الهوست */
  function meData() {
    if (TF.hostPlays && TF.view && TF.view.room && TF.view.me) return { room: TF.view.room, cp: TF.view.room.cp || {}, me: TF.view.me, host: false, v: TF.view };
    return roomData();
  }
  function myCardOn() {
    const D = TF.role === "player" || TF.hostPlays ? meData() : null;
    return !!(D && D.cp.on && D.cp.cd && D.me && D.me.cd && D.me.cd.pick);
  }
  function cardsSync() {
    const D = TF.role ? meData() : null;
    const cp = D && D.cp;
    const cd = cp && cp.on ? cp.cd : null;
    const k = U.key || "";
    let ban = $("#tfCdBan");
    const lastChance = !!(cd && !cd.exp && cd.win && cp.i === cd.last - 1 && /^[hp]-result$/.test(k));
    if (lastChance && !ban) {
      ban = document.createElement("div");
      ban.id = "tfCdBan";
      ban.className = "tf-cdban";
      ban.setAttribute("role", "status");
      ban.innerHTML = "⌛ <b>تنبيه مهم!</b> هذي آخر فرصة تستخدمون فيها الكروت، بعدها تنتهي صلاحيتها";
      document.body.appendChild(ban);
    }
    if (ban && !lastChance) ban.remove();
    const mine = D && !D.host && D.me && D.me.cd;
    const def = mine && mine.def;
    if (def && CDU.defK !== def.k) {
      CDU.defK = def.k;
      defModal(D, def);
    }
    if (!def && CDU.defM) {
      closeModal(CDU.defM);
      CDU.defM = null;
    }
    if (D) fxBar(D, cp, k);
    else {
      const b = $("#tfFxBar");
      b && b.remove();
    }
    const ev = cd && cd.ev;
    if (CDU.seen < 0) CDU.seen = ev && hnow() - ev.at > 8000 ? ev.k : 0;
    if (ev && (ev.k > CDU.seen || (ev.k === CDU.ovK && ev.st !== CDU.ovSt && $("#tfCdOv")))) {
      CDU.seen = ev.k;
      showReveal(D, ev);
    }
    if (!cd) {
      const o = $("#tfCdOv");
      o && o.remove();
    }
  }
  /* بعد ما يخلص عرض الكرت للجميع نبلغ الطرفين (ما يعتمد على وصول تحديث جديد) */
  setInterval(() => {
    if (!TF.role || $("#tfCdOv")) return;
    const D = meData();
    const nt = D && !D.host && D.me && D.me.cd && D.me.cd.note;
    if (!nt || CDU.note === nt.k) return;
    CDU.note = nt.k;
    let seen = 0;
    try {
      const id = TF.code + nt.t + nt.k;
      seen = sessionStorage.getItem("tfm-steal") === id;
      sessionStorage.setItem("tfm-steal", id);
    } catch (e) {}
    if (!seen) stealNote(D, nt);
  }, 700);
  /* رمز الأثر اللي يطير على المستهدف */
  const CDFX = { 2: "😈", 3: "🧊", 4: "👑", 5: "🔄", 6: "⚖️", 7: "💸", 8: "🏆", 10: "🎁", 11: "⚡", 12: "🦹", 13: "🃏", 14: "☂️", 15: "🧾", 16: "🙃", 17: "🌟", 18: "🤝", 19: "🎰", 20: "🔒", 21: "🚀", 22: "🧭" };
  /* فلوس تطير من اللي خسر للي كسب */
  function coinsFly(o, d) {
    const at = (t) => {
      const e = o.querySelector(`[data-ck="${t}"] img`);
      if (!e) return null;
      const r = e.getBoundingClientRect();
      return [r.left + r.width / 2, r.top + r.height / 2];
    };
    const L = [],
      W = [];
    d.forEach((v, t) => (v < 0 ? L : v > 0 ? W : []).push(t));
    const mid = [innerWidth / 2, innerHeight * 0.45];
    const PR = [];
    if (L.length && W.length) L.forEach((a) => W.forEach((b) => PR.push([at(a), at(b)])));
    else if (W.length) W.forEach((b) => PR.push([mid, at(b)]));
    else L.forEach((a) => at(a) && PR.push([at(a), [at(a)[0], innerHeight + 60]]));
    const per = Math.max(3, Math.round(16 / Math.max(1, PR.length)));
    PR.forEach(([a, b]) => {
      if (!a || !b) return;
      for (let i = 0; i < per; i++) {
        const c = document.createElement("img");
        c.src = "img/toy_coin.webp";
        c.className = "ck-coin";
        c.alt = "";
        o.appendChild(c);
        const jx = (Math.random() - 0.5) * 90,
          up = -60 - Math.random() * 130;
        const T = (x, y, k, q) => `translate(${x}px,${y}px) translate(-50%,-50%) scale(${k}) rotate(${q}deg)`;
        const an = c.animate(
          [
            { transform: T(a[0], a[1], 0.3, 0), opacity: 0 },
            { transform: T(a[0] + jx * 0.5, a[1] + up * 0.5, 1, 160), opacity: 1, offset: 0.2 },
            { transform: T((a[0] + b[0]) / 2 + jx, (a[1] + b[1]) / 2 + up, 1.15, 420), opacity: 1, offset: 0.6 },
            { transform: T(b[0], b[1], 0.5, 720), opacity: 0.9 },
          ],
          { duration: 950 + Math.random() * 450, delay: i * 75, easing: "cubic-bezier(.4,.1,.5,1)", fill: "both" },
        );
        an.onfinish = () => c.remove();
      }
    });
  }
  /* عرض الكرت للجميع: مين رماه، وش نوعه، على مين، وإيش صار بالضبط */
  function showReveal(D, ev) {
    let o = $("#tfCdOv");
    if (!o) {
      o = document.createElement("div");
      o.id = "tfCdOv";
      o.setAttribute("role", "alert");
      o.addEventListener("click", (e) => {
        if (e.target.closest("[data-czoom]")) return o._ev && o._ev.c && cardZoom(o._ev.c);
        if (e.target.closest("[data-ovx]")) o.remove();
      });
      document.body.appendChild(o);
    }
    const fresh = CDU.ovK !== ev.k;
    CDU.ovK = ev.k;
    CDU.ovSt = ev.st;
    o._ev = ev;
    const room = D.room,
      cp = D.cp || {};
    const C = CDS().get(ev.c),
      K = CDS().kind(ev.c);
    const d = ev.d || [],
      res = ev.res || {};
    const tg = (ev.tg || []).filter((t) => t !== ev.by);
    const ann = ev.st === "ann",
      wait = ev.st === "wait",
      done = !ann && !wait;
    const uAv = ev.bp ? pidAv(room, ev.bp) : seatAv(room, ev.by),
      uNm = ev.bn || seatName(room, ev.by);
    const all = tg.length > 1 && tg.length === seats(room).length - 1;
    const onTx = !tg.length ? "" : all ? ' على <b class="ck-all">الجميع</b>' : " على " + tg.map((t) => `<b style="--tc:${seatColor(t)}">${esc(seatName(room, t))}</b>`).join(" و");
    const endAt = done ? ev.at + 6500 : ev.until || ev.at + 5000;
    const cut = done && !ev.b;
    const fx = CDFX[ev.c] || "✨";
    const who = (t, cls, av, nm) => {
      const q = res[t];
      const mk = done && !cut ? (q === "blk" ? "🛡️" : q === "ref" ? "↩️" : cls === "ck-t" ? fx : "") : "";
      return `<div class="ck-p ${cls}${mk ? " ck-hit" : ""}${q ? " ck-safe" : ""}" data-ck="${t}" style="--tc:${seatColor(t)}"><span class="ck-av"><img src="${avSrc(av)}" alt="">${mk ? `<i aria-hidden="true">${mk}</i>` : ""}</span><b>${esc(nm)}</b>${
        done && ev.b
          ? `<span class="ck-m tf-num" dir="ltr" data-from="${ev.b[t] || 0}" data-to="${ev.a[t] || 0}">${money(ev.b[t] || 0)}</span>${d[t] ? `<em class="${d[t] > 0 ? "up" : "dn"} tf-num" dir="ltr">${plus(d[t])}</em>` : ""}`
          : `<span class="ck-m tf-num" dir="ltr">${money((cp.tot || [])[t] || 0)}</span>`
      }</div>`;
    };
    /* اللي تغيّر رصيده وهو مو مستهدف (مثل الضريبة اللي تتوزع) يظهر بعد */
    const T = done ? tg.concat(seats(room).filter((t) => t !== ev.by && !tg.includes(t) && d[t])) : tg;
    const msg = esc(ev.msg || "")
      .split("\n")
      .map((x) => `<p>${x}</p>`)
      .join("");
    const left = Math.max(0, Math.ceil((endAt - hnow()) / 1000));
    const v = C ? C.v : "luck";
    o.className = `tf-ck ck-${v} ck-${done ? (cut ? "cut" : "done") : ev.st}${T.length ? "" : " ck-solo"}${T.length > 2 ? " ck-many" : ""}`;
    o.innerHTML = `<div class="ck-rays" aria-hidden="true"></div>
<header class="ck-h"><span class="ck-k">${K[1]} كرت ${K[0]}</span><h2><b style="--tc:${seatColor(ev.by)}">${esc(uNm)}</b> استخدم ${ev.j ? '<span class="ck-j">👑 الجوكر</span> كـ' : ""}«${esc(C ? C.n : "")}»${onTx}</h2></header>
<div class="ck-s">${who(ev.by, "ck-u", uAv, uNm)}
<button type="button" class="ck-c" data-czoom aria-label="تكبير الكرت ${esc(C ? C.n : "")}"><span class="ck-ci">${cardImg(ev.c)}<img class="ck-bk" src="img/cards/back.webp" alt=""></span></button>
${T.length ? `<div class="ck-ts">${T.map((t) => who(t, tg.includes(t) ? "ck-t" : "ck-o", seatAv(room, t), seatName(room, t))).join("")}</div>` : ""}
${!done && tg.length ? `<div class="ck-bolt" aria-hidden="true">${fx}</div>` : ""}</div>
<div class="ck-r">${done ? `<h3>${cut ? "الكرت ما اشتغل" : "إيش صار؟"}</h3>${msg}` : `<h3>${wait ? "🛡️ عنده كرت دفاع… بيستخدمه؟" : "وش يسوي هالكرت؟"}</h3><p>${esc(C ? C.d : "")}</p>`}</div>
<footer class="ck-f">${done ? `<button class="tf-btn tf-xl" data-ovx>متابعة ⏵ <span class="tf-num" data-ovt>${left}</span></button>` : `<div class="ck-bar"><i style="animation-duration:${Math.max(200, endAt - hnow())}ms"></i></div>`}</footer>`;
    if (fresh) {
      const rs = Object.values(res);
      if (ann) {
        play("whoosh");
        setTimeout(() => play("card"), 500);
        setTimeout(() => play("boom"), 1050);
      } else if (wait) play("suspense");
      else {
        play(cut ? "no" : rs.includes("blk") ? "lock" : rs.includes("ref") ? "whoosh" : d.some((x) => x) ? "cash" : "reveal");
        if (d.some((x) => x)) coinsFly(o, d);
        setTimeout(() => countUp($$("[data-to]", o)), 500);
        if (v === "bst" && !cut) setTimeout(() => window.confetti && confetti({ n: 70 }), 200);
      }
    }
    clearInterval(o._t);
    o._t = setInterval(() => {
      const l = endAt - hnow();
      const sp = o.querySelector("[data-ovt]");
      if (sp) sp.textContent = Math.max(0, Math.ceil(l / 1000));
      if (!o.isConnected) return clearInterval(o._t);
      if (done && l <= 0) {
        clearInterval(o._t);
        if (CDU.ovK === ev.k) o.remove();
      }
    }, 250);
  }
  /* تأثيرات الكروت الشغالة على لعبة (شرائح) */
  function fxChips(room, cp) {
    const F = (cp.cd && cp.cd.fx) || [];
    if (!F.length) return "";
    return `<div class="tf-fxs"><b>🎴 كروت شغالة على هاللعبة:</b>${F.map((f) => `<span class="tf-fx tf-fx-${(CDS().get(f.c) || {}).v}"${f.t >= 0 ? ` style="--tc:${seatColor(f.t)}"` : ""}>${CDFX[f.c] || "🎴"} ${f.t >= 0 ? `<b>${esc(f.nm || seatName(room, f.t))}</b> ` : ""}${esc(f.x)}</span>`).join("")}</div>`;
  }
  /* p120: الكروت الشغالة تبان وقت اللعب: تنعرض أول اللعبة وبعدين تصير زر صغير */
  function fxBar(D, cp, k) {
    let b = $("#tfFxBar");
    const F = cp && cp.on && cp.cd && /-play$/.test(k) ? cp.cd.fx || [] : [];
    if (!F.length) return void (b && b.remove());
    if (!b) {
      b = document.createElement("div");
      b.id = "tfFxBar";
      b.addEventListener("click", () => {
        b.classList.toggle("open");
        clearTimeout(b._t);
        if (b.classList.contains("open")) b._t = setTimeout(() => b.classList.remove("open"), 5000);
      });
      document.body.appendChild(b);
    }
    const sig = cp.i + JSON.stringify(F);
    if (b._s === sig) return;
    b._s = sig;
    b.innerHTML = `<button type="button" class="fxb-k" aria-label="الكروت الشغالة">🎴 ${F.length}</button><div class="fxb-l">${F.map((f) => `<span>${CDFX[f.c] || "🎴"} ${f.t >= 0 ? `<b>${esc(f.nm || seatName(D.room, f.t))}</b> ` : ""}${esc(f.x)}</span>`).join("")}</div>`;
    b.classList.add("open");
    clearTimeout(b._t);
    b._t = setTimeout(() => b.classList.remove("open"), 5000);
  }
  /* p120: سحب الكرت: إشعار واضح للساحب وللي انسحب منه */
  function stealNote(D, nt) {
    const C = CDS().get(nt.c);
    if (!C) return;
    const got = nt.t === "got";
    const how = !got
      ? "ما عاد معك كرت الحين. يجيك كرت جديد مع التوزيع الجاي."
      : C.k === "def"
        ? "كرت دفاعي: ما تحتاج تضغط شي، لما أحد يهجم عليك بنسألك."
        : nt.late
          ? "للأسف ما بقى وقت لاستخدامه: انتهت مهلات الكروت."
          : "تستخدمه بعد نتيجة اللعبة الجاية: يطلع لك سؤال «تستخدم كرتك؟».";
    const m = modal(`<div class="tf-mhead"><h3>${got ? "🃏 سحبت كرت!" : "🃏 انسحب كرتك!"}</h3><button class="tf-icon" data-close aria-label="إغلاق">✕</button></div>
<div class="tf-steal">${cardImg(nt.c, "tf-cdbig")}<p class="tf-steal-t">${got ? `أخذت «<b>${esc(C.n)}</b>»${nt.who ? ` من ${esc(nt.who)}` : ""} وصار كرتك` : `${esc(nt.who || "لاعب")} أخذ كرتك «<b>${esc(C.n)}</b>»`}</p>${got ? `<p class="tf-steal-d">${esc(C.d)}</p>` : ""}<p class="tf-steal-h">${how}</p><button type="button" class="tf-btn tf-go" data-close>تمام</button></div>`, "tf-cdmodal tf-stealm");
    play(got ? "reveal" : "no");
    setTimeout(() => m.isConnected && closeModal(m), 20000);
  }
  /* الكروت اللي أثرها على اللعبة الجاية نفسها */
  const CDNEXT = [2, 3, 8, 11, 14, 16, 17, 18, 19];
  /* بطاقة «اللعبة القادمة»: تظهر وقت الكروت عشان اللاعب يعرف وش يستخدم */
  function nextGameHTML(D) {
    const { room, cp } = D,
      i = cp.i + 1,
      id = cp.list[i];
    if (!id) return "";
    const s = gShort(id);
    const base = +((cp.vals || [])[i] || cp.base);
    const M = meData(),
      mine = M && M.me && M.me.cd,
      C = mine && mine.pick && !mine.used && !mine.rsv && !(cp.cd && cp.cd.exp) && CDS().get(mine.pick);
    const tip = C && C.k !== "def" ? `<p class="tf-ngt">🎴 كرتك «${esc(C.n)}» ${C.id === CDS().JOKER ? "تختار فيه قوة أي كرت" : CDNEXT.includes(C.id) ? "أثره على هاللعبة بالذات" : "أثره على الأرصدة على طول"}</p>` : "";
    return `<section class="rb-ng" style="--g:${TG.type(id).c}"><div class="rb-ngc" style="background-image:url('${esc(gCover(id))}')"></div><div class="rb-ngx"><small>اللعبة القادمة · <b class="tf-num">${i + 1}</b> من <b class="tf-num">${cp.list.length}</b></small><h2>${esc(gTitle(id))}</h2><div class="tg-line">${TG.badge(id, "tg-s")}${TG.size(id)}</div>${s ? `<p>${esc(s.g)}</p>` : ""}${tip}</div><b class="rb-ngv tf-num" dir="ltr">${money(base)}</b>${fxChips(room, cp)}</section>`;
  }
  /* سجل الكروت: كل كرت انستخدم ومين استخدمه وإيش سوى */
  function cdHistHTML(D) {
    const { room, cp } = D,
      H = ((cp.cd && cp.cd.hist) || []).slice().reverse().slice(0, 6);
    if (!H.length) return "";
    return `<section class="tf-ch"><h4>📜 سجل الكروت: مين استخدم إيش</h4><ul>${H.map((h) => {
      const C = CDS().get(h.c);
      const all = h.tg.length > 1 && h.tg.length === seats(room).length - 1;
      return `<li class="${h.i === cp.i ? "now" : ""}" style="--tc:${seatColor(h.by)}">${cardImg(h.c)}<div><p><img src="${avSrc(h.bp ? pidAv(room, h.bp) : seatAv(room, h.by))}" alt=""><b>${esc(h.bn)}</b> استخدم ${h.j ? "👑 الجوكر كـ" : ""}<b class="g">«${esc(C.n)}»</b>${h.tg.length ? ` على ${all ? "الجميع" : h.tg.map((t) => esc(seatName(room, t))).join(" و")}` : ""} <i class="tf-chk tf-fx-${C.v}">${CDS().kind(h.c).slice().reverse().join(" ")}</i><small>الجولة <span class="tf-num">${h.i + 1}</span></small></p><span>${esc(h.msg).split("\n").join("<br>")}</span></div></li>`;
    }).join("")}</ul></section>`;
  }
  /* «كرتي السري» */
  function myCardModal() {
    const D = meData();
    if (!D || !D.me || !D.me.cd || !D.me.cd.pick) return;
    const mine = D.me.cd,
      cd = D.cp.cd || {},
      c = mine.pick,
      jok = c === CDS().JOKER,
      room = D.room;
    let C = CDS().get(c);
    const nx = D.cp.list[D.cp.i + 1];
    const nxl = nx && !mine.used && !cd.exp && C.k !== "def" ? `<p class="tf-ngl"><i style="background-image:url('${esc(gCover(nx))}')"></i><span>🎮 اللعبة القادمة<b>${esc(gTitle(nx))}</b><small>${jok ? "تختار قوة أي كرت" : CDNEXT.includes(c) ? "كرتك يأثر عليها بالذات" : "كرتك يأثر على الأرصدة على طول"}</small></span></p>` : "";
    const live = !mine.used && !mine.lock && !mine.rsv && !cd.exp && cd.win && C.k !== "def";
    const st = mine.gone ? ["used", "🃏 انسحب كرتك", "لاعب استخدم «سحب كرت» وأخذ كرتك"] : mine.rsv ? ["used", "✓ تم استخدام الكرت", "ينعرض وينفذ بعد نهاية المهلة"] : mine.used ? ["used", "✓ مستخدم", "استخدمت كرتك"] : mine.lock ? ["used", "🔒 مقفول", "أحد استخدم عليك «قفل الكروت». ينفتح بعد المهلة الجاية"] : cd.exp ? ["exp", "⌛ منتهي", "انتهت صلاحية الكروت"] : C.k === "def" ? ["ok", "🛡️ جاهز للدفاع", "يتفعل لما أحد يهجم عليك بواحد من هالكروت: " + (CDS().BLOCKS[c] || []).map((x) => "«" + CDS().get(x).n + "»").join("، ")] : live ? ["ok", "● جاهز للاستخدام", "مهلة الكروت شغالة الحين! أثره على اللعبة الجاية"] : ["wait", "⏳ ينتظر وقته", "تقدر تستخدمه في مهلة الكروت (20 ثانية) بعد نتائج كل لعبة"];
    const left = !mine.used && !cd.exp ? `<p class="tf-cdleft">⌛ صالح لمدة <b class="tf-num">${mine.left}</b> ${mine.left === 1 ? "جولة" : "جولات"} أخرى</p>` : "";
    const m = modal(`<div class="tf-mhead"><h3>🎴 كرتي السري</h3><button class="tf-icon" data-close aria-label="إغلاق">✕</button></div>
<div class="tf-cdzoom">${cardImg(c, "tf-cdbig")}<div class="tf-cdinfo"><div>${kindPill(c)}</div><p class="tf-cdd">${esc(C.d)}</p><div class="tf-cdstate tf-cds-${st[0]}"><b>الحالة: ${st[1]}</b><small>${st[2]}</small></div>${left}${nxl}<div id="cdact">${live ? `<button class="tf-btn tf-xl tf-block" data-ua="go">⚡ استخدم الآن</button>` : ""}</div><button class="tf-btn tf-ghost tf-block" data-close>إغلاق</button></div></div>`, "tf-cdmodal tf-wide");
    const confirm = (t) => {
      const tgt = t >= 0 ? ` على ${seatName(room, t)}` : room.md !== "ind" && C.tg ? ` على ${seatName(room, 1 - D.me.sd)}` : "";
      ask(`تستخدم «${C.n}»${tgt}؟ الكرت يُستخدم مرة وحدة وينكشف للجميع.`, () => {
        TF.send("cuse", { t, as: jok ? C.id : 0 });
        play("card");
        closeModal(m);
      }, { title: "تأكيد الاستخدام", yes: "⚡ استخدم" });
    };
    m.addEventListener("click", (e) => {
      const b = e.target.closest("[data-ua],[data-cdt],[data-cdj]");
      if (!b) return;
      if (b.dataset.ua === "go") TF.send("copen", { on: 1 });
      if (b.dataset.ua === "go" && jok) {
        $("#cdact", m).innerHTML = `<p class="tf-cdst">اختر الكرت اللي تبي قوته:</p>${jokGrid(0, "data-cdj")}`;
        return play("tap");
      }
      if (b.dataset.cdj) C = CDS().get(+b.dataset.cdj);
      if (b.dataset.ua === "go" || b.dataset.cdj) {
        if (C.tg && room.md === "ind") {
          $("#cdact", m).innerHTML = `<p class="tf-cdst">اختر اللي تستهدفه:</p><div class="tf-cdtg">${seats(room)
            .filter((t) => t !== D.me.sd)
            .map((t) => `<button class="tf-btn tf-ghost" data-cdt="${t}" style="--tc:${seatColor(t)}"><img src="${avSrc(seatAv(room, t))}" alt="">${esc(seatName(room, t))}<small class="tf-num">${money((D.cp.tot || [])[t] || 0)}</small></button>`)
            .join("")}</div>`;
          play("tap");
        } else confirm(-1);
        return;
      }
      if (b.dataset.cdt != null) confirm(+b.dataset.cdt);
    });
  }
  document.addEventListener("click", (e) => {
    if (e.target.closest("#tfTop [data-mycard]")) myCardModal();
  });
  /* نافذة الهجوم: الإغلاق = تجاهل */
  function defModal(D, def) {
    if (CDU.defM) closeModal(CDU.defM);
    const A = CDS().get(def.c),
      jok = def.mine === CDS().JOKER,
      M = CDS().get(jok ? 9 : def.mine);
    const room = D.room;
    const ev = D.cp && D.cp.cd && D.cp.cd.ev;
    const tgs = ev && ev.c === def.c && ev.st === "wait" ? (ev.tg || []).filter((t) => t !== ev.by) : [];
    const fx = def.amt != null ? `<b class="${def.amt < 0 ? "tf-minus" : "tf-plus"} tf-num tf-cdfxa">${plus(def.amt)}</b>` : "";
    const shield = jok || def.mine === 9;
    const yes = shield ? "🛡️ احمِ نفسي" : "↩️ رد الهجوم";
    const tgList = tgs.length
      ? `<section class="tf-cdkpanel tf-cdktg"><h4>🎯 ${tgs.length > 1 ? "المستهدفون" : "المستهدف"}</h4><ul>${tgs.map((t) => `<li style="--tc:${seatColor(t)}"><img src="${avSrc(seatAv(room, t))}" alt=""><b>${esc(seatName(room, t))}</b></li>`).join("")}</ul></section>`
      : "";
    const q = (k) => `<div class="tf-cdkq ${k}"><img class="tf-cdkmine" src="${M.img}?v=${window.TFM_BUILD || 1}" alt=""><div><b>${shield ? "🛡️" : "↩️"} تستخدم كرت «<span>${esc(jok ? "الجوكر" : M.n)}</span>»؟</b><small>${esc(jok ? "يصير حماية أو رد هجوم، مثل ما تبي" : M.d)}</small></div></div>`;
    const m = modal(`<div class="tf-cdk">
<header class="tf-cdkhd"><h3>⚠️ عليك هجوم!</h3></header>
<div class="tf-cdkmain">
<section class="tf-cdkpanel tf-cdkby"><h4>المهاجم</h4><img src="${avSrc(pidAv(room, def.bp))}" alt=""><b>${esc(def.bn || def.by)}</b></section>
<i class="tf-cdkarr" aria-hidden="true">»</i>
<button type="button" class="tf-cdkcard" data-czoom aria-label="تكبير الكرت ${esc(A.n)}">${cardImg(def.c)}</button>
<div class="tf-cdkside">${tgList}
<section class="tf-cdkpanel tf-cdkfx"><h4>نتيجة الكرت «${esc(A.n)}» عليك</h4>${fx ? `<div class="tf-cdkamt">${fx}</div>` : ""}${def.fx ? `<p>${esc(def.fx)}</p>` : ""}</section>${q("tf-cdkq2")}</div>
</div>
<p class="tf-cdkline"><img src="${avSrc(pidAv(room, def.bp))}" alt=""><span><b>${esc(def.bn || def.by)}</b> استخدم «${esc(A.n)}» عليك</span>${fx ? `<span class="tf-cdkmamt">${fx}</span>` : ""}</p>
${q("tf-cdkq1")}
<footer class="tf-cdkft${jok && CDS().canDef(1, def.c) ? " three" : ""}">
<div class="tf-cdktime" style="--p:1"><span class="tf-cdktl">⏱️ الوقت المتبقي للقرار</span><b class="tf-num" dir="ltr" data-dleft>00:15</b><i class="tf-cdkbar"><i></i></i></div>
<button class="tf-btn tf-ghost tf-cdkno" data-dy="0">لا، خله</button>
${jok && CDS().canDef(1, def.c) ? '<button class="tf-btn tf-go tf-cdkyes tf-cdkref" data-dy="2">↩️ رد الهجوم</button>' : ""}<button class="tf-btn tf-go tf-cdkyes" data-dy="1">${yes}</button>
</footer></div>`, "tf-cdmodal tf-cddefm");
    CDU.defM = m;
    play("suspense");
    let sent = false;
    const answer = (yes, as) => {
      if (sent) return;
      sent = true;
      TF.send("cdef", { k: def.k, yes, as: as || 0 });
    };
    m.addEventListener("click", (e) => {
      if (e.target.closest("[data-czoom]")) return cardZoom(def.c);
      const b = e.target.closest("[data-dy]");
      if (b) {
        answer(b.dataset.dy !== "0", b.dataset.dy === "2" ? 1 : 9);
        play(b.dataset.dy !== "0" ? "lock" : "tap");
        closeModal(m);
        CDU.defM = null;
      } else if (e.target === m) answer(false);
    });
    const T = setInterval(() => {
      const left = def.until - hnow();
      const r = m.querySelector(".tf-cdktime");
      if (r) {
        r.style.setProperty("--p", Math.max(0, Math.min(1, left / CDS().DEF_MS)));
        r.querySelector("[data-dleft]").textContent = "00:" + String(Math.max(0, Math.ceil(left / 1000))).padStart(2, "0");
      }
      if (!m.isConnected) {
        clearInterval(T);
        answer(false);
        if (CDU.defM === m) CDU.defM = null;
      } else if (left <= -300) {
        clearInterval(T);
        closeModal(m);
        if (CDU.defM === m) CDU.defM = null;
      }
    }, 200);
  }

  /* ============================================================ THE GAME */
  function stageEl(wrap, key, skin) {
    let st = wrap.querySelector(":scope>.nx-stage");
    /* مفتاح المنصة باسم خاص (_tfStage): بعض الألعاب تستخدم el._k لنفسها، والتصادم كان يعيد بناء شاشة اللعبة ويضيّع حالتها */
    if (!st || st._tfStage !== key) {
      const f = document.createElement("div");
      f.className = "nx-stage " + (skin || "");
      f._tfStage = key;
      if (st) st.replaceWith(f);
      else wrap.appendChild(f);
      st = f;
    }
    return st;
  }
  function roomBar(room, cp, gid) {
    const S = seats(room),
      lv = (room.gid && room.lv) || [];
    /* الترتيب داخل اللعبة الحالية (مو مجموع المسابقة) */
    const V = (t) => (lv[t] ? +lv[t][0] || 0 : 0);
    const O = S.slice().sort((a, b) => V(b) - V(a) || a - b),
      top = Math.max(0, ...S.map(V));
    const rk = (t) => 1 + S.filter((q) => V(q) > V(t)).length;
    return `<div class="tf-roombar"><div class="tf-gname">${gid ? `<img src="${esc(gCover(gid))}" alt="">` : ""}<span><b>${esc(gid ? gTitle(gid) : "المسابقة")}</b><small>${isTrip(cp) ? (gid === MODE_G || !gid ? "⭐ طور اللعب" : "🎮 لعبة مصغرة · ⭐ رحلة النجوم") : `${gid ? TG.badge(gid, "tg-i") : ""}الجولة <span class="tf-num">${cp.i + 1}/${cp.list.length}</span>`}</small></span>${isTrip(cp) ? "" : `<span class="tf-multchip" title="مضاعف المكافأة وجائزة الفوز"><b class="tf-num">×${cp.mult || 1}</b><em class="tf-num" dir="ltr">${money(Math.round(cp.base * (cp.mult || 1)))}</em></span>`}</div><div class="tf-board tf-live">${O.map((t) => {
      const a = seatAvs(room, t)[0];
      return `<div class="tf-sc${top && V(t) === top ? " tf-1st" : ""}" data-sc="${t}" style="--tc:${seatColor(t)}">${top ? `<i class="tf-lrk tf-num">${rk(t)}</i>` : ""}<img src="${avSrc(a)}" alt=""><span class="tf-n">${esc(seatName(room, t))}</span><span class="tf-v tf-num" dir="auto">${esc(String(lv[t] ? lv[t][1] : 0))}</span></div>`;
    }).join("")}</div></div>`;
  }
  const lastTot = {};
  function bumpScores(el, room) {
    ((room.gid && room.lv) || []).forEach(([v], t) => {
      if (lastTot[t] !== undefined && lastTot[t] !== v) {
        const s = el.querySelector(`[data-sc="${t}"]`);
        if (s) {
          s.classList.remove("tf-bump");
          void s.offsetWidth;
          s.classList.add("tf-bump");
        }
      }
      lastTot[t] = v;
    });
  }
  SCR["h-play"] = {
    mount(el) {
      el.innerHTML = `<div id="bar"></div><div class="tf-stagewrap gk-h" id="sw"></div>`;
    },
    update(el) {
      const sv = TF.sv;
      if (!sv || !sv.game) return setHTML($("#sw", el), '<div class="tf-frame tf-center"><div class="tf-spinner"></div><p>نجهّز اللعبة…</p></div>');
      const room = TF.roomPub(),
        cp = room.cp,
        g = sv.game,
        m = NET.games[g.id];
      setHTML($("#bar", el), roomBar(room, cp, g.id));
      bumpScores(el, room);
      stageTheme(g.id, "h");
      let as = String(U.watch || "host");
      const asP = as.slice(0, 2) === "p:" ? sv.players[as.slice(2)] : null;
      if (as.slice(0, 2) === "p:" && !asP) as = U.watch = "host";
      const who = as === "host" ? (TF.disp() ? { role: "spec", side: "n" } : { role: "host" }) : as === "n" ? { role: "spec", side: "n" } : /^\d$/.test(as) ? { role: "spec", side: +as } : TF.whoOf(asP.pid);
      const hv = TF.gameView({ role: "host" }) || {};
      const gv = who.role === "host" ? hv : TF.gameView(who) || {};
      const sw = $("#sw", el);
      pausedMark(sw, sv.paused, "⏸<br>اللعب متوقف مؤقتًا");
      const st = stageEl(sw, g._k + "|" + as + "|" + (who.role === "host" ? "h" : "v"), m.skin);
      try {
        m.render(st, gv, as === "host" ? TF.hostApi(who) : TF.viewApi(who, asP));
      } catch (e) {
        console.error(e);
        st.textContent = "صار خطأ في عرض اللعبة";
      }
    },
    leave() {
      stageTheme();
    },
  };
  /* كل شي بصفحة وحدة: لو المحتوى أطول من الشاشة نصغّره شوي بدل النزول.
     ألعاب الرسم واللمس المباشر على اللوحة مستثناة (عشان ما تختلف نقطة اللمس) */
  const NOFIT = new Set(["star", "snb", "arc", "brg", "mng", "glass", "bra", "eng", "pen", "ball", "run", "tbl", "tile", "bomb", "fire", "lzr", "hnt", "bln", "stop"]);
  function fitOne(e, lo) {
    const r = e.getBoundingClientRect(),
      z = e._z || 1,
      top = r.top + scrollY,
      av = innerHeight - top - 12;
    if (av < 200 || r.height < 60) return;
    let nz = z;
    if (r.height > av + 2) nz = Math.max(lo, z * Math.max(0.8, av / r.height) - 0.005);
    else if (z < 1 && r.height < av * 0.88) nz = Math.min(1, z * 1.05);
    if (Math.abs(nz - z) < 0.004) return;
    e._z = nz;
    const on = nz <= 0.995;
    e.style.zoom = on ? nz.toFixed(3) : "";
    /* نثبّت العرض الأصلي عشان يصغر الكل بنفس النسبة وما تتمدد المربعات */
    if (e.classList.contains("nx-stage")) {
      const cs = getComputedStyle(e.parentElement),
        w = e.parentElement.clientWidth - parseFloat(cs.paddingLeft) - parseFloat(cs.paddingRight);
      e.style.width = on ? w + "px" : "";
      e.style.marginInline = on ? "auto" : "";
    }
  }
  /* p114: البي سي — ساحة اللعب على كامل الشاشة، والقائمة والنقاط فوقها */
  const PCQ = matchMedia("(min-width:900px) and (pointer:fine)"),
    FULL = ".fr-stage,.hn-stage,.cp-stage,.stj-stage,.lz-stage,.js-stage,.pc-stage,.br-stage,.bx2-stage";
  function pcFull() {
    const R = document.documentElement,
      st = $("#sw>.nx-stage"),
      on = PCQ.matches && /-play$/.test(R.dataset.scr || "") && !!(st && st.querySelector(FULL));
    if (on === R.classList.contains("pcfs")) return on;
    R.classList.toggle("pcfs", on);
    R.classList.remove("pcfs-menu");
    let b = $("#pcMenu");
    if (on && !b) {
      b = document.createElement("button");
      b.id = "pcMenu";
      b.type = "button";
      b.innerHTML = "☰ القائمة";
      b.onclick = () => {
        b.innerHTML = R.classList.toggle("pcfs-menu") ? "✕ إغلاق" : "☰ القائمة";
        b.blur();
      };
      document.body.appendChild(b);
    }
    if (b) b.innerHTML = "☰ القائمة";
    if (on && st) (st.style.zoom = st.style.width = st.style.marginInline = ""), (st._z = 1);
    dispatchEvent(new Event("resize"));
    return on;
  }
  setInterval(pcFull, 250);
  setInterval(() => {
    if (document.hidden) return;
    if (pcFull()) return;
    const wide = innerWidth >= 900;
    const st = $("#sw>.nx-stage"),
      gid = TF.view && TF.view.room ? TF.view.room.gid : TF.sv && TF.sv.game ? TF.sv.game.id : "";
    if (st && wide && gid && !NOFIT.has(gid) && !(document.activeElement && /INPUT|TEXTAREA/.test(document.activeElement.tagName))) fitOne(st, 0.55);
    const sc = $(".tf-introscene .tf-scene-in") || (wide && $(".tf-scene .tf-final"));
    if (sc) fitOne(sc, 0.74);
  }, 180);
  function pausedMark(sw, on, txt) {
    let pz = sw.querySelector(".tf-paused");
    if (on && !pz) {
      pz = document.createElement("div");
      pz.className = "tf-paused";
      pz.innerHTML = txt;
      sw.appendChild(pz);
    } else if (!on && pz) pz.remove();
  }
  SCR["p-play"] = {
    mount(el) {
      el.innerHTML = `<div id="bar"></div><div id="ps"></div><div id="bn"></div><div class="tf-stagewrap gk-p" id="sw"></div>`;
      el.addEventListener("click", (e) => {
        const b = e.target.closest("[data-persp]");
        if (!b) return;
        TF.persp(b.dataset.persp === "n" ? "n" : +b.dataset.persp);
        play("tap");
        render();
      });
    },
    update(el) {
      const v = TF.view;
      if (!v) return;
      const room = v.room,
        me = v.me,
        cp = room.cp || {};
      const spec = me.sd === "s";
      setHTML($("#bar", el), roomBar(room, cp, room.gid));
      bumpScores(el, room);
      const m = room.gid ? NET.games[room.gid] : null;
      const sw = $("#sw", el);
      if (!m) return setHTML(sw, '<div class="tf-frame tf-center"><div class="tf-spinner"></div><p>اللعبة تبدأ…</p></div>');
      stageTheme(room.gid, "p");
      const persp = TF.persp();
      setHTML($("#ps", el), spec ? `<div class="tf-persp"><span>تشاهد:</span>${[["n", "العرض العام", "#f5bd3c"], ...TF.SD().map((t) => [t, room.teams[t], seatColor(t)])].map(([k, t, c]) => `<button type="button" data-persp="${k}" style="--bc:${c}" aria-pressed="${String(persp) === String(k)}">${esc(t)}</button>`).join("")}</div>` : "");
      setHTML($("#bn", el), me.bn ? '<div class="tf-bench">🎲 القرعة ما اختارتك بهاللعبة · تابع وشجّع، ودورك بيجي</div>' : "");
      pausedMark(sw, room.paused, "⏸<br>الهوست أوقف اللعب مؤقتًا");
      const st = stageEl(sw, room.gid + "|" + room.gk + "|" + (spec ? "s" + persp : "p"), m.skin);
      try {
        m.render(st, (spec ? (v.gv || {})[String(persp)] : v.g) || {}, TF.clientApi(room, me, spec));
      } catch (e) {
        console.error(e);
        st.textContent = "صار خطأ في عرض اللعبة";
      }
    },
    leave() {
      stageTheme();
    },
  };

  /* ============================================================ RESULT of a round */
  /* p48: حالة مهلة الكروت للكل (العد التنازلي) */
  function cdStatus(cp) {
    const cd = cp && cp.cd;
    if (!cd || !cd.on) return "";
    if (cd.ph === "win") return `<div class="tf-cdwin"><b>🎴 مهلة الكروت السرية</b><div class="tf-ring tf-num" data-ring="${cd.wEnd}" data-from="${cd.wEnd - 20000}">20</div><span>اللي عنده كرت يقرر الحين. الكروت المؤكدة تنعرض بعد المهلة وحدة وحدة.</span></div>`;
    if (cd.ph === "run") return `<div class="tf-cdwin tf-cdrun"><b>🎴 جاري عرض الكروت وتنفيذها…</b><span>الجولة الجاية تبدأ بعد ما تنحسم كل المواجهات</span></div>`;
    return "";
  }
  /* سؤال صاحب الكرت فقط (ما يكشف كرته لأحد) */
  function cdAskHTML() {
    const D = meData();
    const cd = D && D.cp && D.cp.cd,
      mine = D && D.me && D.me.cd;
    if (!cd || cd.ph !== "win" || !mine || !mine.pick) return "";
    const C = CDS().get(mine.pick);
    if (!C || mine.used) return "";
    if (C.k === "def") return `<div class="tf-cdask tf-cdask-no">🛡️ كرتك «${esc(C.n)}» دفاعي: ما تضغط شي، لما أحد يهجم عليك بنسألك</div>`;
    if (mine.lock) return `<div class="tf-cdask tf-cdask-no">🔒 كرتك مقفول بكرت «قفل الكروت»</div>`;
    if (mine.rsv) return `<div class="tf-cdask tf-cdask-ok">${cardImg(mine.pick, "tf-cdask-img")}<span>✓ كرتك محجوز وبينعرض للجميع بعد المهلة</span></div>`;
    if (mine.no) return `<div class="tf-cdask tf-cdask-no">احتفظت بكرتك للجولة الجاية</div>`;
    if (U.cdOpen && U.cdOpen === cd.wEnd) {
      const room = D.room,
        jok = mine.pick === CDS().JOKER;
      if (jok && !U.cdJ) return `<div class="tf-cdask tf-cdask-open"><p class="tf-cdask-q">👑 الجوكر: اختر الكرت اللي تبي قوته</p>${jokGrid(0, 'data-ca="j" data-j')}<div class="tf-cdask-row"><button type="button" class="tf-btn tf-ghost" data-ca="back">رجوع</button></div></div>`;
      if (jok) return cdAskOpen(D, CDS().get(U.cdJ), U.cdJ);
      return cdAskOpen(D, C, mine.pick);
    }
    return `<div class="tf-cdask"><span>🎴 تستخدم «${esc(C.n)}»${D.cp.list[D.cp.i + 1] ? ` قبل «${esc(gTitle(D.cp.list[D.cp.i + 1]))}»` : ""}؟</span><button type="button" class="tf-btn tf-cdask-y" data-ca="use">استخدام</button><button type="button" class="tf-btn tf-ghost" data-ca="no">لا</button></div>`;
  }
  function cdAskOpen(D, C, cid) {
      const room = D.room;
      const needT = C.tg && room.md === "ind";
      /* خصم واحد بس: نختاره تلقائي (كان زر التأكيد يبقى مطفي ويحسبونه خربان) */
      if (needT && U.cdT == null) {
        const o = seats(room).filter((t) => t !== D.me.sd);
        if (o.length === 1) U.cdT = o[0];
      }
      const tgs = needT
        ? `<div class="tf-cdask-tg">${seats(room)
            .filter((t) => t !== D.me.sd)
            .map((t) => `<button type="button" class="tf-cdask-tb${U.cdT === t ? " tf-on" : ""}" data-ca="t" data-t="${t}" style="--tc:${seatColor(t)}"><img src="${avSrc(seatAv(room, t))}" alt="">${esc(seatName(room, t))}</button>`)
            .join("")}</div>`
        : "";
      return `<div class="tf-cdask tf-cdask-open"><div class="tf-cdask-card">${cardImg(cid, "tf-cdask-img")}<div><b>${esc(C.n)}</b><small>${esc(C.d)}</small></div></div>${needT ? '<p class="tf-cdask-q">' + (U.cdT == null ? "👇 اختر اللي تستهدفه عشان يشتغل زر التأكيد:" : "المستهدف:") + '</p>' : ""}${tgs}<div class="tf-cdask-row"><button type="button" class="tf-btn tf-cdask-y" data-ca="ok"${needT && U.cdT == null ? " disabled" : ""}>✓ تأكيد</button><button type="button" class="tf-btn tf-ghost" data-ca="back">رجوع</button></div></div>`;
  }
  /* نبضات آخر 3 ثواني من مهلة الكروت + تنبيه بدايتها */
  setInterval(() => {
    const D = TF.role ? meData() : null;
    const cd = D && D.cp && D.cp.on && D.cp.cd;
    if (!cd || cd.ph !== "win") return;
    if (U.cdWinAt !== cd.wEnd) {
      U.cdWinAt = cd.wEnd;
      play("open");
    }
    const left = Math.ceil((cd.wEnd - hnow()) / 1000);
    if (left >= 1 && left <= 3 && U.cdPulse !== cd.wEnd + ":" + left) {
      U.cdPulse = cd.wEnd + ":" + left;
      play("tick");
    }
  }, 250);
  /* p43: شريط «وقت الكروت» في شاشة النتائج */
  function cdWinBanner(D) {
    D = meData() || D;
    const mine = D.me && D.me.cd,
      C = mine && mine.pick && CDS().get(mine.pick);
    const can = C && !mine.used && C.k !== "def";
    return `<div class="tf-cdwin"><b>🎴 وقت الكروت السرية</b><span>${can ? "تقدر تستخدم كرتك الحين، وأثره على اللعبة الجاية" : "اللي عنده كرت يقدر يستخدمه الحين"}</span>${can ? `<button type="button" class="tf-btn tf-cdwinb" data-r="card">⚡ استخدم كرتي</button>` : ""}</div>`;
  }
  /* p108: إعلان بالتدريج: الأخير أول، وبعدين اللي قبله، لين المركز الأول. يرجع توقيت كل مركز بالثواني */
  const POD_MS = 9000; /* نفس القيمة في engine.js */
  const RK = ["", "الأول", "الثاني", "الثالث", "الرابع", "الخامس", "السادس", "السابع", "الثامن"];
  function revealPlan(ranks, o) {
    const g = [...new Set(ranks)].sort((a, b) => b - a),
      step = Math.min(o.step, o.span / Math.max(1, g.length)),
      at = {};
    g.forEach((r, i) => (at[r] = o.from + i * step));
    const top = g[g.length - 1];
    at[top] += o.hold;
    return { at, g, win: at[top], step, hold: o.hold, from: o.from };
  }
  /* المذيع: «المركز الرابع…» قبل كل اسم */
  function announcer(P, off) {
    return `<div class="rv-an" aria-hidden="true">${P.g
      .map((r, i) => {
        const last = i === P.g.length - 1,
          a = i ? P.at[P.g[i - 1]] + 0.35 : 0,
          b = P.at[r] + 0.3;
        return `<span class="${last ? "top" : ""}" style="animation-delay:${(a - off).toFixed(2)}s;animation-duration:${Math.max(0.4, b - a).toFixed(2)}s">${last && i ? "والمركز الأول…" : `المركز ${RK[r] || r}…`}</span>`;
      })
      .join("")}</div>`;
  }
  function revealSounds(el, key, P, off) {
    const at = (s, n) => s > off && setTimeout(() => el.isConnected && el[key.f] === key.v && play(n), (s - off) * 1000);
    P.g.slice(0, -1).forEach((r) => at(P.at[r], "pick"));
    /* طبل قبل المركز الأول */
    for (let t = P.win - P.hold - 0.1; t < P.win - 0.12; t += 0.16) at(t, "tick");
    at(P.win, "fanfare");
  }
  const dl = (s) => s.toFixed(2) + "s";
  /* منصة نتيجة اللعبة: كل لاعب بمركزه وكم كسب من هاللعبة بس */
  function podiumHTML(room, cp, R, S, off) {
    const pl = R.pl || [],
      worst = Math.max(0, ...S.map((t) => pl[t] || 0));
    const L = S.map((t) => ({ t, r: pl[t] || worst + 1, z: !pl[t] })).sort((a, b) => a.r - b.r || (R.gain[b.t] || 0) - (R.gain[a.t] || 0) || a.t - b.t);
    const W = L.filter((x) => x.r === 1).map((x) => esc(seatName(room, x.t)));
    /* الترتيب على الشاشة: الثاني، الأول، الثالث، والباقين بعدهم */
    const top = L.slice(0, 3),
      ord = top.length > 2 ? [top[1], top[0], top[2]] : top.length > 1 ? [top[0], top[1]] : top;
    const nm = ["", "المركز الأول", "المركز الثاني", "المركز الثالث", "المركز الرابع", "المركز الخامس", "المركز السادس"];
    const amt = (t) => `<b class="pd-m tf-num${R.gain[t] < 0 ? " neg" : R.gain[t] ? "" : " z"}" dir="ltr">${R.gain[t] ? plus(R.gain[t]) : "$0"}</b>`;
    /* وجه الشخصية بإطار دائري فوق المنصة */
    const full = (x) => {
      const a = seatAvs(room, x.t).filter((k) => window.TFM_PAL.get(k));
      return `<span class="pd-ch${a.length > 1 ? " two" : ""}">${(a.length ? a : ["blue"]).map((k) => `<img src="${avSrc(k)}" alt="">`).join("")}</span>`;
    };
    const pics = (t) => {
      const a = seatAvs(room, t);
      return `<span class="pd-av${a.length > 1 ? " two" : ""}">${(a.length ? a : [""]).map((k) => `<img src="${avSrc(k)}" alt="">`).join("")}</span>`;
    };
    const P = revealPlan(L.map((x) => x.r), { from: 0.6, step: 1.3, span: 5.2, hold: 0.9 });
    const d = (x) => `--d:${dl(P.at[x.r] - off)}`;
    const card = (x) => `<div class="pd-p r${Math.min(3, x.r)}" style="--tc:${seatColor(x.t)};${d(x)}">${x.r === 1 ? '<span class="pd-cr" aria-hidden="true">👑</span>' : ""}${full(x)}<div class="pd-b"><span class="pd-rk"><b class="tf-num">${x.r}</b> ${nm[x.r] || ""}</span><b class="pd-n">${esc(seatName(room, x.t))}</b>${amt(x.t)}</div></div>`;
    return `<div class="pd rv" style="--n:${top.length};--w:${dl(P.win - off)}"><i class="rv-bg" aria-hidden="true"></i><header><small>${esc(gTitle(R.gid))} · الجولة <b class="tf-num">${cp.i + 1}</b> من <b class="tf-num">${cp.list.length}</b>${R.mult > 1 ? ` · <b class="tf-num">×${R.mult}</b>` : ""}</small><div class="rv-t"><h1>🏆 ${W.length > 2 ? "تعادل!" : W.length > 1 ? `تعادل: ${W.join(" و")}` : `${W[0]} فاز!`}</h1>${announcer(P, off)}</div></header>
<div class="pd-l">${ord.map(card).join("")}</div>${L.length > 3 ? `<div class="pd-r">${L.slice(3).map((x) => `<div style="--tc:${seatColor(x.t)};${d(x)}"><b class="pd-k tf-num">${x.r}</b>${pics(x.t)}<b class="pd-n">${esc(seatName(room, x.t))}</b>${amt(x.t)}</div>`).join("")}</div>` : ""}${(R.cn || []).length ? `<p class="tf-cdnotes">🎴 ${R.cn.map(esc).join(" · ")}</p>` : ""}</div>`;
  }
  SCR["x-result"] = {
    mount(el) {
      el.innerHTML = `<section class="tf-scene"><div class="tf-scene-in" id="sc"></div></section>`;
      el.addEventListener("click", (e) => {
        const b = e.target.closest("[data-r]");
        if (!b) return;
        if (b.dataset.r === "next") {
          const r = TF.CP.next();
          if (typeof r === "string" && r) toast(r);
        }
        if (b.dataset.r === "card") myCardModal();
        play("tap");
      });
      /* p48: سؤال «تستخدم كرتك؟» الصغير تحت اسم اللاعب */
      el.addEventListener("click", (e) => {
        const b = e.target.closest("[data-ca]");
        if (!b) return;
        const D = meData(),
          cd = D && D.cp && D.cp.cd;
        const k = b.dataset.ca;
        if (k === "use") {
          U.cdOpen = cd ? cd.wEnd : 0;
          U.cdT = null;
          U.cdJ = 0;
          TF.send("copen", { on: 1 });
          play("card");
        } else if (k === "no") {
          TF.send("cno", {});
          play("tap");
        } else if (k === "back") {
          if (U.cdJ) (U.cdJ = 0), (U.cdT = null);
          else (U.cdOpen = 0), TF.send("copen", { on: 0 });
          play("tap");
        } else if (k === "j") {
          U.cdJ = +b.dataset.j;
          U.cdT = null;
          play("pick");
        } else if (k === "t") {
          U.cdT = +b.dataset.t;
          play("pick");
        } else if (k === "ok") {
          const mine = D && D.me && D.me.cd,
            jok = mine && mine.pick === CDS().JOKER,
            C = mine && CDS().get(jok ? U.cdJ : mine.pick);
          if (!C) return;
          const needT = C.tg && D.room.md === "ind";
          if (needT && U.cdT == null) return toast("اختر اللي تستهدفه");
          TF.send("cuse", { t: needT ? U.cdT : -1, as: jok ? U.cdJ : 0 });
          U.cdOpen = 0;
          play("lock");
        }
        SCR["x-result"].update(el);
        /* خيارات الكرت تحت الشاشة بالجوال: ننزل لها على طول */
        const q = $("[data-cdask]", el);
        if (q && (k === "use" || k === "j" || k === "ok")) q.scrollIntoView({ block: "center", behavior: "smooth" });
      });
    },
    update(el) {
      const D = roomData();
      if (!D || !D.cp.result) return;
      const { room, cp } = D,
        R = cp.result;
      const S = seats(room);
      const nextId = cp.list[cp.i + 1];
      /* 1) منصة هاللعبة: المراكز وجائزة اللعبة بس. 2) بعدها الترتيب العام */
      const pk = R.gid + "|" + cp.t0,
        left = cp.t0 + POD_MS - hnow();
      if (left > 250 && !R.x && (R.pl || []).some((x) => x)) {
        if (el._pod !== pk) {
          el._pod = pk;
          /* لو وصل متأخر أو حدّث الصفحة: نكمل من نفس اللحظة */
          const off = Math.max(0, (POD_MS - left) / 1000),
            pl = R.pl || [];
          setHTML($("#sc", el), podiumHTML(room, cp, R, S, off));
          revealSounds(el, { f: "_pod", v: pk }, revealPlan(S.map((t) => pl[t] || Math.max(0, ...S.map((q) => pl[q] || 0)) + 1), { from: 0.6, step: 1.3, span: 5.2, hold: 0.9 }), off);
          setTimeout(() => el.isConnected && SCR["x-result"].update(el), left + 30);
        }
        return;
      }
      const live = cp.tot && cp.tot.length ? cp.tot : R.after;
      const k = R.gid + "|" + cp.t0 + "|" + S.map((t) => live[t] || 0).join(",");
      const cdBusy = cp.cd && (cp.cd.ph === "win" || cp.cd.ph === "run");
      const auto = cp.auto && cp.until && !cdBusy;
      const cdw = cdStatus(cp);
      const extra = () => {
        setHTML($("#nxg", el), nextGameHTML(D));
        setHTML($("#chist", el), cdHistHTML(D));
      };
      const foot = `<div>${cdw}<div data-cdask>${cdAskHTML()}</div>${cdBusy ? "" : nextId ? (auto ? `<div class="tf-nextin"><div class="tf-ring tf-num" data-ring="${cp.until}" data-from="${cp.t0}">9</div>اللعبة التالية خلال</div>` : ``) : auto ? `<div class="tf-nextin"><div class="tf-ring tf-num" data-ring="${cp.until}" data-from="${cp.t0}">9</div>التتويج خلال</div>` : ""}</div>${hostBar(D, `<button class="tf-btn tf-sm" data-r="next">${nextId ? "الجولة التالية ⏭" : "التتويج 🏆"}</button>`)}`;
      if (el._k === k) {
        setHTML($("#foot", el), foot);
        extra();
        return;
      }
      const first = el._k0 !== R.gid + "|" + cp.t0;
      const shown = first ? R.before : el._shown || R.after;
      el._k = k;
      el._k0 = R.gid + "|" + cp.t0;
      el._shown = S.reduce((o, t) => ((o[t] = live[t] || 0), o), {});
      const meSd = (() => {
        const M = meData();
        return M && M.me && typeof M.me.sd === "number" ? M.me.sd : -9;
      })();
      const val = (o, t) => +((o || {})[t] || 0);
      const sortBy = (o) => S.slice().sort((a, b) => val(o, b) - val(o, a) || a - b);
      if (!first) {
        /* كرت سري غيّر الأرصدة: نفس اللوحة، والمراكز تتبدل بالحركة */
        S.forEach((t) => {
          const b = $(`[data-rt="${t}"] [data-to]`, el);
          if (b) (b.dataset.from = shown[t] || 0), (b.dataset.to = val(live, t));
        });
        countUp($$("[data-to]", el));
        setTimeout(() => el.isConnected && el._k === k && boardMove(el, sortBy(live), live, S), 900);
        setHTML($("#foot", el), foot);
        extra();
        return;
      }
      const win = (R.win || []).length || R.x ? R.win || [] : S.filter((t) => (R.pl || [])[t] === 1),
        winTxt = R.x ? "انتهت الجولة بدون مكافأة" : win.length ? `${win.map((t) => esc(seatName(room, t))).join(" و")} ${win.length > 1 ? "فازوا" : "فاز"} بالجولة` : "ما فيه فائز بالجولة";
      const old = sortBy(R.before),
        flat = S.every((t) => !val(R.before, t)),
        md = (t) => (R.x || !R.bonus[t] ? "" : S.length > 2 ? ["", "🥇", "🥈", "🥉"][(R.pl || [])[t]] || "🏅" : "🏆");
      const note = (R.cn || []).length ? `<p class="tf-cdnotes">🎴 ${R.cn.map(esc).join(" · ")}</p>` : "";
      setHTML(
        $("#sc", el),
        `<div class="rb" style="--n:${S.length}"><header class="rb-h"><img src="${esc(gCover(R.gid))}" alt=""><div><small>نتيجة الجولة <b class="tf-num">${cp.i + 1}</b> من <b class="tf-num">${cp.list.length}</b> · ${esc(gTitle(R.gid))}${R.mult > 1 ? ` · <b class="tf-num">×${R.mult}</b>` : ""}</small><h1>${R.x ? winTxt : "📊 الترتيب العام"}</h1>${R.x ? "" : `<p class="rb-w">${winTxt}</p>`}</div></header>
<div class="rb-l" id="rbl">${old
          .map((t, i) => {
            const av = seatAvs(room, t);
            return `<div class="rb-r${t === meSd ? " me" : ""}" data-rt="${t}" style="--tc:${seatColor(t)};--i:${i}"><div class="rb-c"><span class="rb-k"><b class="tf-num">${flat ? "–" : 1 + S.filter((q) => val(R.before, q) > val(R.before, t)).length}</b></span><span class="rb-av">${(av.length ? av : [""]).map((a) => `<img src="${avSrc(a)}" alt="">`).join("")}</span><span class="rb-n"><b>${esc(seatName(room, t))}</b><span class="tf-cdics">${seatCdIcons(room, cp, t)}</span><em class="rb-mv"></em></span><span class="rb-g${R.gain[t] ? "" : " z"}">${md(t)} <b class="tf-num" dir="ltr">${R.gain[t] ? (R.gain[t] > 0 ? "+" : "") + money(R.gain[t]) : "+0"}</b></span><span class="rb-m tf-num" dir="ltr" data-from="${shown[t] || 0}" data-to="${val(live, t)}">${money(shown[t] || 0)}</span></div></div>`;
          })
          .join("")}<div class="rb-crown" aria-hidden="true">👑</div><div class="rb-flash" id="rbf" aria-live="polite"></div></div>
${note}${window.TFM_HYPE_UI ? TFM_HYPE_UI.notes(R, room) : ""}<div class="rb-f"><div id="nxg"></div><div id="foot"></div></div><div id="chist"></div></div>`,
      );
      el._ord = flat ? [] : old;
      el._lead = !flat && old.length > 1 && val(R.before, old[0]) > val(R.before, old[1]) ? old[0] : -1;
      const cr = $(".rb-crown", el);
      cr.classList.toggle("on", el._lead >= 0);
      extra();
      setHTML($("#foot", el), foot);
      play("cash");
      setTimeout(() => el.isConnected && countUp($$(".rb [data-to]", el)), 700);
      setTimeout(() => el.isConnected && el._k0 === R.gid + "|" + cp.t0 && boardMove(el, sortBy(el._shown), el._shown, S), 2350);
    },
  };
  /* تبديل المراكز: الصاعد يرتفع فوق الباقين ويعدّيهم لمركزه الجديد، والتاج ينتقل لراعي الصدارة */
  function boardMove(el, ord, tot, S) {
    const v = (t) => +(tot[t] || 0),
      was = el._ord && el._ord.length ? el._ord : null,
      room = (roomData() || {}).room,
      lead = ord.length > 1 && v(ord[0]) > v(ord[1]) ? ord[0] : -1;
    let moved = false;
    ord.forEach((t, i) => {
      const e = $(`[data-rt="${t}"]`, el);
      if (!e) return;
      const o = was ? was.indexOf(t) : +getComputedStyle(e).getPropertyValue("--i"),
        rk = 1 + S.filter((q) => v(q) > v(t)).length,
        num = $(".rb-k b", e),
        up = i < o,
        dn = i > o;
      e.classList.remove("rup", "rdn");
      if (up || dn) {
        moved = true;
        void e.offsetWidth;
        e.classList.add(up ? "rup" : "rdn");
        const mv = $(".rb-mv", e);
        mv.textContent = !was ? "" : up ? `▲ صعد للمركز ${rk}` : `▼ نزل للمركز ${rk}`;
        mv.className = "rb-mv " + (!was ? "" : up ? "u" : "d");
        setTimeout(() => e.classList.remove("rup", "rdn"), 1750);
      }
      e.style.setProperty("--i", i);
      setTimeout(() => {
        if (num.textContent !== String(rk)) (num.textContent = rk), num.parentElement.classList.add("flip");
        setTimeout(() => num.parentElement.classList.remove("flip"), 700);
        e.classList.toggle("r1", rk === 1 && v(t) > 0);
      }, 720);
    });
    if (moved) play("whoosh");
    const cr = $(".rb-crown", el),
      f = $("#rbf", el);
    if (lead >= 0 && lead !== el._lead) {
      cr.classList.remove("on");
      setTimeout(() => {
        if (!el.isConnected) return;
        cr.classList.add("on");
        const e = $(`[data-rt="${lead}"]`, el);
        e && e.classList.add("rhero");
        setTimeout(() => e && e.classList.remove("rhero"), 2200);
        if (was && room) {
          f.innerHTML = `<b style="--tc:${seatColor(lead)}">${esc(seatName(room, lead))} خطف الصدارة!</b>`;
          f.classList.remove("on");
          void f.offsetWidth;
          f.classList.add("on");
        }
        play("fanfare");
      }, 1250);
    } else cr.classList.toggle("on", lead >= 0);
    el._ord = ord;
    el._lead = lead;
  }
  function countUp(els) {
    const t0 = performance.now(),
      DUR = 1500;
    const step = (t) => {
      const k = Math.min(1, (t - t0) / DUR),
        e = 1 - Math.pow(1 - k, 3);
      els.forEach((b) => {
        const a = +b.dataset.from,
          z = +b.dataset.to;
        b.textContent = money(Math.round(a + (z - a) * e));
      });
      if (k < 1) requestAnimationFrame(step);
    };
    requestAnimationFrame(step);
  }

  /* «ل» + اسم الفريق: «الفريق الأزرق» ← «للفريق الأزرق» */
  const lil = (nm) => (/^ال/.test(nm) ? "لل" + nm.slice(2) : "ل" + nm);
  /* إكليل الغار (SVG ذهبي) حول رقم المركز وجنب عنوان التتويج */
  function laurel(half) {
    /* فرع يسار: قوس حول (50,50) نصف قطره 38، الأوراق على الجهتين مائلة للخارج */
    const branch = (m) => {
      let o = "";
      for (let i = 0; i < 8; i++) {
        const deg = 248 - i * 16,
          a = (deg * Math.PI) / 180;
        const x = 50 + 38 * Math.cos(a),
          y = 50 - 38 * Math.sin(a);
        const dir = (Math.atan2(Math.cos(a), Math.sin(a)) * 180) / Math.PI; /* اتجاه الصعود على الفرع */
        [-40, 40].forEach((off) => {
          const t = dir + off,
            r = (t * Math.PI) / 180,
            cx = x + 8 * Math.cos(r),
            cy = y + 8 * Math.sin(r);
          const X = m ? 100 - cx : cx,
            R = m ? 180 - t : t;
          o += `<ellipse cx="${X.toFixed(1)}" cy="${cy.toFixed(1)}" rx="8.5" ry="3.6" transform="rotate(${R.toFixed(1)} ${X.toFixed(1)} ${cy.toFixed(1)})"/>`;
        });
      }
      const p = "M36 86 A38 38 0 0 1 22 22";
      return o + `<path d="${p}" transform="${m ? "translate(100 0) scale(-1 1)" : ""}" fill="none" stroke="url(#tflg)" stroke-width="2.2"/>`;
    };
    const g = '<defs><linearGradient id="tflg" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#fff0a8"/><stop offset=".5" stop-color="#f2b52a"/><stop offset="1" stop-color="#a86a0c"/></linearGradient></defs>';
    if (half) return `<svg viewBox="0 0 50 100" class="tf-laurel">${g}<g fill="url(#tflg)">${branch(0)}</g></svg>`;
    return `<svg viewBox="0 0 100 100" class="tf-laurel">${g}<g fill="url(#tflg)">${branch(0)}${branch(1)}</g></svg>`;
  }
  /* ============================================================ FINAL: crowning */
  SCR["x-final"] = {
    mount(el) {
      el.innerHTML = `<section class="tf-scene"><div class="tf-scene-in" id="sc"></div></section>`;
      el.addEventListener("click", (e) => {
        const b = e.target.closest("[data-f]");
        if (!b) return;
        const a = b.dataset.f;
        if (a === "again") {
          const cp = TF.sv.cp;
          const list = cp.list.slice();
          TF.CP.reset();
          const r = TF.CP.start(list, { base: cp.base, vals: Object.fromEntries(list.map((id, k) => [id, (cp.vals || [])[k]])), wheel: cp.wheel, auto: cp.auto });
          if (r) toast(r);
          play("fanfare");
        }
        if (a === "room") {
          TF.CP.reset();
          play("tap");
        }
        if (a === "home") leaveAsk();
      });
    },
    update(el) {
      const D = roomData();
      if (!D) return;
      const { room, cp } = D;
      const rank = cp.rank || [];
      const k = JSON.stringify(rank) + cp.res.length;
      if (el._k === k) return;
      el._k = k;
      const P = revealPlan(rank.map((x) => x.r), { from: 0.8, step: 1.6, span: 7.5, hold: 1.3 });
      const d = (x) => `--d:${dl(P.at[x.r])}`;
      const pod = (x) => {
        if (!x) return "";
        const avs = seatAvs(room, x.t);
        const r = Math.min(4, x.r);
        return `<div class="tf-pod2 tf-r${r}" style="--tc:${seatColor(x.t)};${d(x)}">${r === 1 ? '<span class="tf-crown" aria-hidden="true">👑</span>' : ""}<div class="tf-glass"><span class="tf-tname">${esc(seatName(room, x.t))}</span><div class="tf-pavs">${(avs.length ? avs : [""]).map((a) => `<img src="${avSrc(a)}" alt="">`).join("")}</div><div class="tf-rk">${laurel()}<b class="tf-num">${x.r}</b></div></div><div class="tf-amt tf-num"><span>${money(x.v)}</span></div><div class="tf-ped" aria-hidden="true"></div></div>`;
      };
      const order = rank.length > 4 ? [rank[1], rank[0], rank[2]] : rank.length >= 3 ? [rank[1], rank[0], rank[2], rank[3]] : [rank[1], rank[0]];
      /* فوق 4 لاعبين: المنصة لأول ثلاثة، والباقين تحتها */
      const rest = rank.length > 4 ? `<div class="tf-rest">${rank.slice(3).map((x) => `<div style="--tc:${seatColor(x.t)};${d(x)}"><b class="tf-num">${x.r}</b><img src="${avSrc(seatAvs(room, x.t)[0])}" alt=""><span>${esc(seatName(room, x.t))}</span><em class="tf-num" dir="ltr">${money(x.v)}</em></div>`).join("")}</div>` : "";
      const w = rank[0];
      const tie = rank.length > 1 && rank[1].v === rank[0].v;
      const S = seats(room);
      const hist = cp.res.length
        ? `<div class="tf-hist2"><h3>📊 ملخص المسابقة</h3><div class="tf-hscroll"><table><thead><tr><th>الجولة</th>${S.map((t) => `<th style="--tc:${seatColor(t)}">${esc(seatName(room, t))}</th>`).join("")}</tr></thead><tbody>${cp.res.map((r, i) => `<tr><td>${i + 1}. ${esc(gTitle(r.id))} <small class="tf-num">×${r.mult || 1}</small></td>${S.map((t) => `<td class="tf-num${((r.gain || [])[t] || 0) > 0 ? " tf-gainx" : ""}">${plus((r.gain || [])[t] || 0)}</td>`).join("")}</tr>`).join("")}${cp.res.length > 1 ? `<tr class="tf-tot"><td>الرصيد النهائي</td>${S.map((t) => `<td class="tf-num">${money((cp.tot || [])[t] || 0)}</td>`).join("")}</tr>` : ""}</tbody></table></div></div>`
        : "";
      const who = w ? (tie ? "تعادل على القمة!" : room.md === "ind" ? `مبروك ${esc(seatName(room, w.t))}!` : `مبروك ${esc(lil(seatName(room, w.t)))}!`) : "انتهت المسابقة";
      setHTML(
        $("#sc", el),
        `<div class="tf-final rv" style="--w:${dl(P.win || 0)}"><i class="rv-bg" aria-hidden="true"></i><i class="tf-spot tf-spl" aria-hidden="true"></i><i class="tf-spot tf-spr" aria-hidden="true"></i><img class="tf-flogo" src="img/logo.webp" alt=""><div class="tf-kicker">🏆 النتائج النهائية</div><div class="rv-t"><h1 class="tf-ftitle"><span class="tf-hl" aria-hidden="true">${laurel(1)}</span><span>${who}</span><span class="tf-hl tf-hr" aria-hidden="true">${laurel(1)}</span></h1>${rank.length ? announcer(P, 0) : ""}</div>
<div class="tf-fcols"><div class="tf-floor"><div class="tf-pods tf-n${order.filter(Boolean).length}">${order.map(pod).join("")}</div>${rest}</div><div class="tf-fside">${window.TFM_HYPE_UI ? TFM_HYPE_UI.titles(room, cp) : ""}${hist}</div></div>
<div class="tf-hostbar">${D.host ? '<button class="tf-btn tf-go" data-f="again">🔁 إعادة اللعب</button><button class="tf-btn tf-ghost" data-f="room">غرفة اللعبة</button><button class="tf-btn tf-ghost" data-f="home">العودة للرئيسية</button>' : '<p class="tf-muted" style="width:100%">بانتظار الهوست…</p><button class="tf-btn tf-ghost" data-f="home">العودة للرئيسية</button>'}</div></div>`,
      );
      el._rv = k;
      if (rank.length) revealSounds(el, { f: "_rv", v: k }, P, 0);
    },
  };

  /* ============================================================ HOST CONTROL PANEL (small, opens/closes, never blocks the game) */
  function hostPanelSync() {
    let fab = $("#tfFab"),
      pn = $("#tfPanel"),
      scr = $("#tfScrim");
    const on = TF.realRole === "host" && TF.sv && TF.sv.cp && TF.sv.cp.on;
    if (!on) {
      fab && fab.remove();
      pn && pn.remove();
      scr && scr.remove();
      U.panel = false;
      return;
    }
    if (!fab) {
      fab = document.createElement("button");
      fab.id = "tfFab";
      fab.type = "button";
      fab.className = "tf-btn tf-fab tf-sm";
      fab.innerHTML = '<span class="tf-fi" aria-hidden="true">📊</span><span class="tf-fl">لوحة التحكم</span>';
      fab.setAttribute("aria-label", "لوحة التحكم");
      fab.setAttribute("aria-controls", "tfPanel");
      fab.onclick = () => {
        U.panel = !U.panel;
        play(U.panel ? "open" : "close");
        render();
      };
      document.body.appendChild(fab);
    }
    fab.setAttribute("aria-expanded", String(U.panel));
    if (!pn) {
      pn = document.createElement("aside");
      pn.id = "tfPanel";
      pn.className = "tf-panel";
      pn.setAttribute("aria-label", "لوحة تحكم الهوست");
      pn.addEventListener("click", panelClick);
      pn.addEventListener("submit", (e) => e.preventDefault());
      document.body.appendChild(pn);
    }
    pn.classList.toggle("tf-open", U.panel);
    pn.inert = !U.panel;
    if (U.panel && !scr) {
      scr = document.createElement("div");
      scr.id = "tfScrim";
      scr.className = "tf-scrim";
      scr.onclick = () => {
        U.panel = false;
        render();
      };
      document.body.appendChild(scr);
    } else if (!U.panel && scr) scr.remove();
    if (U.panel) drawPanel(pn);
  }
  function drawPanel(el) {
    if (el.contains(document.activeElement) && document.activeElement.matches("input")) return;
    const sv = TF.sv,
      cp = sv.cp;
    const playing = cp.st === "play" && sv.game;
    const hv = playing ? (TF.disp() ? Object.assign({}, TF.gameView({ role: "host" }) || {}, { secret: "" }) : TF.gameView({ role: "host" }) || {}) : {};
    const ctl = (hv.ctl || []).map((b) => `<button type="button" class="tf-btn${b.ghost ? " tf-ghost" : ""} tf-sm" data-ctl="${esc(b.c)}"${b.d != null ? ` data-d='${esc(JSON.stringify(b.d))}'` : ""}${b.ask ? ` data-ask="${esc(b.ask)}"` : ""}${b.off ? " disabled" : ""}>${b.t}</button>`).join("");
    const stl = (hv.status || []).map((s) => `<li style="--tc:${s.sd === "s" ? "#6c6a7c" : seatColor(s.sd)}"><i class="tf-dot ${TF.pOnline(s.pid) ? "" : "tf-off"}"></i><b>${esc(NET.ctx.pname(s.pid))}</b><span class="tf-muted" style="font-size:12.5px">${esc(s.r || "")}</span><em class="${s.ok ? "tf-ok" : s.now ? "tf-now" : ""}">${esc(s.x || "")}</em></li>`).join("");
    const S = TF.SD();
    const as = String(U.watch || "host");
    const wb = (k, t, c) => `<button type="button" data-watch="${esc(k)}" style="--bc:${c}" aria-pressed="${as === k}">${t}</button>`;
    const watch = `${wb("host", "🎛 الهوست", "#f5bd3c")}${wb("n", "📺 العرض العام", "#b58cff")}${S.map((t) => wb(String(t), esc(TF.teamName(t)), seatColor(t))).join("")}${Object.values(sv.players)
      .filter((p) => typeof p.side === "number" && !p.manual)
      .map((p) => wb("p:" + p.pid, esc(p.name), seatColor(p.side)))
      .join("")}`;
    const adj = S.map((t) => `<div class="tf-r" style="--tc:${seatColor(t)}"><b>${esc(TF.teamName(t))} <span class="tf-num tf-muted">${esc(String(sv.score[t] || 0))}</span></b>${[10, 5, -5, -10].map((d) => `<button type="button" data-pts="${t}" data-v="${d}">${d > 0 ? "+" : "−"}${Math.abs(d)}</button>`).join("")}</div>`).join("");
    const lg = sv.log
      .slice(-30)
      .reverse()
      .map((l) => `<li><time class="tf-num">${new Date(l.t).toLocaleTimeString("en-GB", { hour: "2-digit", minute: "2-digit" })}</time>${esc(l.x)}</li>`)
      .join("");
    const html = `<div class="tf-row" style="margin-bottom:10px"><b class="tf-grow" style="font:400 22px/1 var(--tf-disp);color:#ffe38a">🎛 لوحة التحكم</b><button class="tf-icon" type="button" data-p="close" aria-label="إغلاق اللوحة" style="width:34px;height:34px">✕</button></div>
<div class="tf-ctlgrid">
${playing ? `<button class="tf-btn tf-ghost" data-p="pause">${sv.paused ? "▶ استئناف" : "⏸ إيقاف مؤقت"}</button>` : `<button class="tf-btn tf-ghost" data-p="pause" disabled>⏸ إيقاف مؤقت</button>`}
<button class="tf-btn tf-ghost" data-p="skip">⏭ تخطي الجولة</button>
<button class="tf-btn tf-ghost" data-p="redo"${playing ? "" : " disabled"}>↺ إعادة اللعبة</button>
<button class="tf-btn tf-ghost" data-p="next">⏩ الجولة التالية</button>
</div>
<button class="tf-switch" data-p="auto" aria-pressed="${cp.auto !== false}"><span>الانتقال التلقائي</span><i></i></button>
<button class="tf-btn tf-danger tf-block tf-sm" data-p="end" style="margin-top:10px">إنهاء الجلسة والنتائج النهائية</button>
${playing && !TF.hostPlays ? `<h4>أزرار اللعبة</h4><div class="tf-ctl">${ctl || '<p class="tf-muted" style="margin:0;font-size:14px">اللعبة تمشي لحالها، ما فيه إجراء مطلوب الآن</p>'}</div>${hv.phase ? `<p class="tf-muted" style="font-size:13px;margin:6px 0 0">المرحلة: ${esc(hv.phase)}</p>` : ""}
${stl ? `<h4>اللاعبين</h4><ul class="tf-status">${stl}</ul>` : ""}
${hv.secret && !TF.hostPlays ? `<h4>🔒 للهوست فقط</h4><div class="tf-secret">${hv.secret}</div>` : ""}
${TF.hostPlays ? `<p class="tf-muted" style="font-size:13.5px">🎮 أنت هوست ولاعب: الإجابات مخفية عنك، واللعبة تمشي وتتحقق تلقائيًا.</p>` : `<button class="tf-switch" data-p="disp" aria-pressed="${!TF.disp()}"><span>👁 إظهار الأسرار على شاشتي</span><i></i></button>`}
<h4>نقاط اللعبة الحالية</h4><div class="tf-adj">${adj}<button class="tf-btn tf-ghost tf-sm" data-p="time">⏱ +10 ثواني لكل المؤقتات</button></div>
<h4>تشاهد كـ</h4><div class="tf-persp">${watch}</div>` : ""}
<details style="margin-top:12px"><summary class="tf-muted" style="cursor:pointer;font-weight:800">سجل الأحداث</summary><ul class="tf-log">${lg}</ul></details>`;
    setHTML(el, html);
  }
  function panelClick(e) {
    const t = e.target;
    const w = t.closest("[data-watch]");
    if (w) {
      U.watch = w.dataset.watch;
      play("tap");
      return render();
    }
    const c = t.closest("[data-ctl]");
    if (c) {
      let d = null;
      try {
        d = c.dataset.d ? JSON.parse(c.dataset.d) : null;
      } catch (x) {}
      const doit = () => {
        const r = TF.A.ctl(c.dataset.ctl, d);
        if (typeof r === "string" && r) toast(r);
        play("tap");
      };
      if (c.dataset.ask) ask(c.dataset.ask, doit);
      else doit();
      return;
    }
    const pt = t.closest("[data-pts]");
    if (pt) {
      TF.A.pts(+pt.dataset.pts, +pt.dataset.v);
      play(+pt.dataset.v > 0 ? "coin" : "blkDn");
      return;
    }
    const p = t.closest("[data-p]");
    if (!p) return;
    const a = p.dataset.p,
      cp = TF.sv.cp;
    play("tap");
    if (a === "close") U.panel = false;
    if (a === "pause") TF.A.pause(!TF.sv.paused);
    if (a === "time") TF.addTime();
    if (a === "disp") TF.disp(!TF.disp());
    if (a === "auto") TF.CP.auto(!(cp.auto !== false));
    if (a === "skip") ask("تتخطى الجولة الحالية بدون مكافأة؟", () => {
        const r = TF.CP.skip();
        if (typeof r === "string" && r) toast(r);
      }, { yes: "تخطّ" });
    if (a === "redo")
      ask("تعيد اللعبة من أولها؟ المكافأة ما تنحسب إلا مرة وحدة.", () => {
        const r = TF.CP.redo();
        if (r) toast(r);
      });
    if (a === "next") {
      if (cp.st === "play") ask("تعتمد نتيجة اللعبة الحالية وتنتقل للجولة التالية؟", () => TF.CP.next(), { yes: "انتقل" });
      else TF.CP.next();
    }
    if (a === "end")
      ask("تنهي الجلسة الحين وتروح للنتائج النهائية؟", () => {
        U.panel = false;
        TF.CP.finish();
      }, { title: "إنهاء الجلسة", yes: "النتائج النهائية" });
    render();
  }

  /* ============================================================ catalog (شرح الألعاب) */
  function gameCard(id) {
    return `<button type="button" class="tf-gcard" data-g="${esc(id)}"><span class="tf-cv" style="background-image:url('${esc(gCover(id))}')"></span><span class="tf-bd"><span class="tf-t">${esc(gTitle(id))}</span><span class="tg-line">${TG.badge(id, "tg-s")}${TG.size(id)}</span></span></button>`;
  }
  /* الطور ينعرض لحاله فوق قائمة الألعاب */
  const modeCard = () =>
    NET.games[MODE_G]
      ? `<h2 class="tf-gsec">⭐ أطوار اللعب</h2><button type="button" class="tf-tripcard" data-g="${MODE_G}"><span class="tf-cv" style="background-image:url('${esc(gCover(MODE_G))}')"></span><span class="tf-bd"><b>${esc(gTitle(MODE_G))}</b><span>طور كامل على خريطة وحدة: نرد ونجوم وألعاب مصغرة. يختاره الهوست من «طور اللعب» بالغرفة.</span></span></button><h2 class="tf-gsec">🎮 الألعاب</h2>`
      : "";
  function howModal(id) {
    const s = gShort(id),
      m = NET.games[id] || {};
    modal(
      `<div class="tf-mhead"><h3>${esc(gTitle(id))} ${id === MODE_G ? '<small class="tf-triptag">⭐ طور لعب</small>' : TG.badge(id, "tg-s") + TG.size(id)}</h3><button class="tf-icon" data-close aria-label="إغلاق">✕</button></div>
<div class="tf-hm"><div class="tf-g2-cv" style="background-image:url('${esc(gCover(id))}')"></div><div>${s ? `<p class="tf-g2-g">${esc(s.g)}</p>${stepsHTML(s)}${keysHTML(s)}<p class="tf-g2-p">🏅 ${esc(s.p)}</p>` : `<p class="tf-g2-g">${esc(gDesc(id))}</p>`}
<div class="tf-hm-m"${id === MODE_G ? " hidden" : ""}>${TFM_MODES.list().map((M) => `<span class="${TFM_MODES.kind(M, id) ? "" : "tf-off"}">${M.ic} ${esc(M.sh)}</span>`).join("")}</div></div></div>`,
      "tf-wide",
    );
  }
  function gamesModal(id) {
    if (id && NET.games[id]) return howModal(id);
    const m = modal(`<div class="tf-mhead"><h3>شرح الألعاب</h3><button class="tf-icon" data-close aria-label="إغلاق">✕</button></div>${modeCard()}<div class="tf-ggrid">${gids().map(gameCard).join("")}</div>`, "tf-wide");
    m.addEventListener("click", (e) => {
      const c = e.target.closest("[data-g]");
      if (c) howModal(c.dataset.g);
    });
  }
  SCR.games = {
    mount(el) {
      el.innerHTML = `<h1 class="tf-title">شرح الألعاب</h1>${modeCard()}<div class="tf-ggrid">${gids().map(gameCard).join("")}</div>`;
      el.addEventListener("click", (e) => {
        const c = e.target.closest("[data-g]");
        if (c) howModal(c.dataset.g);
      });
    },
  };

  /* ============================================================ connection lost (players) */
  function lostSync() {
    let o = $("#tfLost");
    const lost = TF.role === "player" && U.profiled && TF.view && now() - (NET.C.hostAt || 0) > 20000; /* p125: كان 12 ثانية، وأي تأخير بسيط بالخادم العام يطلّع «انقطع الاتصال» */
    if (lost && !o) {
      o = document.createElement("div");
      o.id = "tfLost";
      o.className = "tf-lost";
      o.setAttribute("role", "alertdialog");
      o.innerHTML = `<div class="tf-frame" style="max-width:460px"><div class="tf-spinner"></div><h2 class="tf-h2">انقطع الاتصال</h2><p class="tf-sub">نحاول نرجعك تلقائيًا… اسمك وشخصيتك ولونك ورصيدك محفوظين، وبترجع لنفس المرحلة.</p><button class="tf-link" type="button">اطلع من الغرفة</button></div>`;
      o.querySelector("button").onclick = () => {
        o.remove();
        playerLeave();
      };
      document.body.appendChild(o);
    } else if (!lost && o) o.remove();
  }

  /* ============================================================ engine events → UI */
  TF.on("host", render);
  /* هوست ولاعب: بداية المسابقة تنقلك لشاشة اللاعب، ونهايتها ترجعك لشاشة الهوست */
  TF.on("cp", () => {
    const on = !!((TF.sv && TF.sv.cp) || {}).on;
    if (TF.hostPlays && U.profiled && U.cpOn !== undefined && on !== U.cpOn) {
      TF.uiAs(on ? "player" : "host");
      if (!on) hpSet(false);
    }
    U.cpOn = on;
    render();
  });
  TF.on("roster", render);
  TF.on("status", render);
  TF.on("join", () => play("join"));
  setInterval(() => {
    if (TF.role) render();
  }, 1000);
  document.addEventListener("visibilitychange", () => {
    if (document.visibilityState === "visible") render();
  });

  /* ============================================================ boot */
  function boot() {
    const jm = location.hash.match(/^#j(\d{4})$/);
    const hostRun = LS.get("tfm-host", null);
    const join = LS.get("tfm-join", null);
    const fresh = (x) => x && /^\d{4}$/.test(x.code) && now() - (x.at || 0) < 6 * 3600e3;
    if (jm) {
      history.replaceState(null, "", location.pathname + location.search);
      if (fresh(join) && join.code === jm[1] && join.nm) return playerRejoin(join);
      return playerProbe(jm[1]);
    }
    if (fresh(hostRun)) {
      /* الهوست حدّث الصفحة: نفس الغرفة ونفس اللاعبين ونفس المسابقة */
      TF.host(hostRun.code).then((ok) => {
        if (!ok) {
          toast("ما قدرنا نرجع الغرفة");
          LS.del("tfm-host");
          go("start");
        } else if (hostRun.hp) {
          U.hpReady = !!hostRun.hpr;
          selfStart(hostRun.code, true);
        }
        render();
      });
      LS.set("tfm-host", { code: hostRun.code, at: now(), hp: hostRun.hp ? 1 : 0 });
      return render();
    }
    if (fresh(join) && join.nm) return playerRejoin(join);
    if (location.hash === "#games") U.scr = "games";
    render();
  }
  addEventListener("hashchange", () => {
    const jm = location.hash.match(/^#j(\d{4})$/);
    if (jm && !TF.role) {
      history.replaceState(null, "", location.pathname + location.search);
      playerProbe(jm[1]);
    } else if (location.hash === "#games" && !TF.role) go("games");
  });
  setInterval(() => {
    if (TF.realRole === "host" && TF.code) LS.set("tfm-host", { code: TF.code, at: now(), hp: TF.hostPlays ? 1 : 0, hpr: U.hpReady ? 1 : 0 });
  }, 20000);
  /* حماية من الخروج بالغلط: السحب من طرف الشاشة، وزر الرجوع بالجوال أو الماوس، وإيماءات المتصفح بالكليك اليمين
     كانت تطلّع اللاعب من الموقع كامل وهو يدف ويمسك. الحين يبقى مكانه، والخروج من الزر اللي فوق. */
  const guard = () => {
    try {
      if (TF.role && !(history.state && history.state.tfmIn)) history.pushState({ tfmIn: 1 }, "", location.href);
    } catch (e) {}
  };
  document.addEventListener("pointerup", guard, true);
  document.addEventListener("keyup", guard, true);
  addEventListener("popstate", () => {
    if (!TF.role) return;
    guard();
    toast("أنت داخل الغرفة. للخروج اضغط زر الخروج فوق");
  });
  addEventListener("beforeunload", (e) => {
    if (!TF.role || !NET.inGame()) return;
    e.preventDefault();
    e.returnValue = "";
  });
  window.TFM_UI = { render, go, U };
  boot();
})();
