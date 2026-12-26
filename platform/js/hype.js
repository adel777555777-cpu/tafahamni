/* =====================================================================
   تفهمني — واجهة الحماس فوق كل الألعاب
   تفاعلات ورمي · توقع الفائز · فلوس تطير · سلسلة · فرصة ذهبية ·
   نبض آخر الثواني · نداءات خاصة بكل لعبة · ألقاب نهاية المسابقة
   ما تلمس كود الألعاب: تقرأ الحالة اللي توصل لكل جهاز وتعرض فوقها.
   ===================================================================== */
(function () {
  "use strict";
  const TF = window.TFM,
    HR = window.TFM_HYPE;
  if (!TF || !HR) return;
  const esc = NET.esc,
    $ = (s, r) => (r || document).querySelector(s);
  const fx = (k) => {
    try {
      TFH_SOUND.play(k);
    } catch (e) {}
  };
  const money = (v) => TFH_MONEY.fmt(v),
    plus = (v) => TFH_MONEY.gain(v);
  const RM = matchMedia("(prefers-reduced-motion: reduce)").matches;
  const S = { seen: -1, rx: new Set(), q: [], qT: 0, prev: null, gid: "", beat: 0, tray: 0, last: 0 };

  /* ---------- الطبقة ---------- */
  let L = null;
  function layer() {
    if (L && L.isConnected) return L;
    L = document.createElement("div");
    L.id = "hyL";
    L.setAttribute("aria-hidden", "true");
    L.innerHTML = '<div class="hy-dan"></div><div class="hy-gold"></div><div class="hy-call"></div>';
    document.body.appendChild(L);
    return L;
  }
  function anim(html, cls, x, y, frames, o) {
    const d = document.createElement("div");
    d.className = cls;
    d.innerHTML = html;
    d.style.left = x + "px";
    d.style.top = y + "px";
    layer().appendChild(d);
    const a = d.animate(frames, Object.assign({ duration: 1600, easing: "ease-out", fill: "both" }, o));
    a.onfinish = () => d.remove();
    return d;
  }
  const chip = (t) => $(`.tf-board [data-sc="${t}"]`) || $(`[data-hyt="${t}"]`);
  const at = (t) => {
    const e = chip(t);
    if (!e) return [innerWidth / 2, innerHeight * 0.35];
    const r = e.getBoundingClientRect();
    return [r.left + r.width / 2, Math.max(30, r.top + r.height / 2)];
  };
  /* ---------- نداء كبير بالوسط (طابور عشان ما تتراكب) ---------- */
  function call(x, col, snd, big) {
    if (S.q.length > 2) return;
    S.q.push([x, col, snd, big]);
    pump();
  }
  function pump() {
    if (S.qT || !S.q.length) return;
    const [x, col, snd, big] = S.q.shift();
    const e = $(".hy-call", layer());
    e.innerHTML = `<b>${x}</b>`;
    e.style.setProperty("--hc", col || "#ffd23f");
    e.className = "hy-call";
    void e.offsetWidth;
    e.className = "hy-call on" + (big ? " big" : "");
    snd && fx(snd);
    S.qT = setTimeout(() => {
      S.qT = 0;
      pump();
    }, big ? 2100 : 1500);
  }

  /* ---------- أحداث النقاط ---------- */
  const COMBO = ["", "", "ورا بعض!", "ما يوقف!", "مشتعل!", "أسطورة!"];
  function onEv(e, C) {
    if (e.e === "gold") return call("⭐ الفرصة الذهبية!<small>أول من يكسب ياخذ " + money(HR.M.gold) + " زيادة</small>", "#ffc531", "fanfare", 1);
    if (e.e !== "pt") return;
    fx("coin");
    e.g.forEach((g, i) => {
      const [x, y] = at(g.t),
        c = TF.TC[g.t] || "#ffd23f";
      const el = chip(g.t);
      if (el && !RM) el.animate([{ transform: "scale(1)" }, { transform: "scale(1.16)" }, { transform: "scale(1)" }], { duration: 420 });
      anim(`<b dir="ltr">${plus(g.a + g.x)}</b>`, "hy-pt" + (e.gold ? " gold" : ""), x, y, [{ transform: "translate(-50%,0) scale(.4)", opacity: 0 }, { transform: "translate(-50%,14px) scale(1.25)", opacity: 1, offset: 0.18 }, { transform: "translate(-50%,26px) scale(1)", opacity: 1, offset: 0.75 }, { transform: "translate(-50%,46px) scale(.9)", opacity: 0 }], { duration: 2000, delay: i * 90 });
      if (!RM)
        for (let k = 0; k < 9; k++) {
          const a = Math.random() * 6.28,
            r = 40 + Math.random() * 50;
          anim("", "hy-dot", x, y, [{ transform: "translate(-50%,-50%) scale(1)", opacity: 1 }, { transform: `translate(${Math.cos(a) * r}px,${Math.sin(a) * r}px) scale(.2)`, opacity: 0 }], { duration: 650 }).style.background = k % 2 ? c : "#fff";
        }
    });
    if (e.gold) call(`⭐ ${e.g.map((g) => esc(nm(C, g.t))).join(" و")} خطف الذهبية!`, "#ffc531", "win", 1);
    else {
      const top = e.g.filter((g) => g.c >= 2).sort((a, b) => b.c - a.c)[0];
      if (top) call(`🔥 ${esc(nm(C, top.t))} ×${top.c} ${COMBO[Math.min(5, top.c)]}`, TF.TC[top.t], top.c > 2 ? "success" : "ok");
    }
  }
  /* ---------- تفاعلات اللاعبين ---------- */
  function onRx(r) {
    if (r.t >= 0) {
      const [x, y] = at(r.t),
        sx = Math.random() < 0.5 ? -40 : innerWidth + 40,
        sy = innerHeight * 0.8;
      fx("whoosh");
      anim(r.e, "hy-th", 0, 0, [{ transform: `translate(${sx}px,${sy}px) scale(1.2) rotate(0)` }, { transform: `translate(${(sx + x) / 2}px,${Math.min(sy, y) - 90}px) scale(1.9) rotate(340deg)`, offset: 0.55 }, { transform: `translate(${x - 24}px,${y - 24}px) scale(1) rotate(700deg)` }], { duration: 760, easing: "linear" });
      setTimeout(() => {
        fx(r.e === "🌹" ? "sparkle" : "pop");
        anim(r.e === "🍅" ? "💥" : r.e === "🌹" ? "💖" : "💫", "hy-em", x, y, [{ transform: "translate(-50%,-50%) scale(.3)", opacity: 1 }, { transform: "translate(-50%,-50%) scale(2.2)", opacity: 1, offset: 0.4 }, { transform: "translate(-50%,-50%) scale(2.4)", opacity: 0 }], { duration: 800 });
        const el = chip(r.t);
        el && !RM && el.animate([0, -9, 8, -6, 4, 0].map((d) => ({ transform: `translateX(${d}px) rotate(${d / 3}deg)` })), { duration: 420 });
      }, 740);
      return;
    }
    const x = innerWidth * (0.12 + Math.random() * 0.76),
      w = (Math.random() - 0.5) * 90;
    fx("pop");
    anim(`${r.e}<small style="--hc:${TF.TC[r.sd] || "#888"}">${esc(r.nm)}</small>`, "hy-em", x, innerHeight - 40, [{ transform: "translate(-50%,0) scale(.3)", opacity: 0 }, { transform: `translate(calc(-50% + ${w * 0.4}px),-22vh) scale(1.25)`, opacity: 1, offset: 0.25 }, { transform: `translate(calc(-50% + ${w}px),-62vh) scale(1)`, opacity: 0 }], { duration: 2600 });
  }

  /* ---------- شريط التفاعلات ---------- */
  function bar(C) {
    const root = $("#tfMain>.tf-screen");
    let b = $("#hyBar");
    /* شريط الإيموجي انحذف بطلب صاحب الموقع: يبقى توقع الفائز قبل اللعبة بس */
    const on = C.me && C.cp.on && root && (C.cp.st === "next" || C.cp.st === "intro");
    if (!on) return b && b.remove();
    if (!b || b.parentNode !== root) {
      b && b.remove();
      b = document.createElement("div");
      b.id = "hyBar";
      b.className = "hy-bar";
      b.addEventListener("click", (e) => {
        const k = e.target.closest("[data-hy]");
        if (!k) return;
        const [a, v, t] = k.dataset.hy.split(":");
        if (a === "e" || a === "h") {
          if (Date.now() - S.last < 620) return;
          S.last = Date.now();
          TF.send("emo", a === "e" ? { e: +v } : { e: +v, t: +t });
          k.animate([{ transform: "scale(1)" }, { transform: "scale(1.45)" }, { transform: "scale(1)" }], { duration: 260 });
          if (a === "h") S.tray = 0;
        } else if (a === "t") S.tray = S.tray === +v + 1 ? 0 : +v + 1;
        else if (a === "p") {
          TF.send("pred", { t: +v });
          fx("lockIn");
        }
        b._h = "";
        draw(b, S.C);
      });
    }
    /* قبل اللعبة التوقع يطلع فوق عشان يبان، ووقت اللعب التفاعلات تحت */
    const top = C.cp.st === "next" || C.cp.st === "intro";
    if (top ? root.firstElementChild !== b : root.lastElementChild !== b) top ? root.prepend(b) : root.append(b);
    draw(b, C);
  }
  function draw(b, C) {
    if (!C) return;
    const seats = C.room.teams.map((_, t) => t),
      me = C.me.sd;
    let h = "";
    /* توقع الفائز: قبل كل لعبة */
    if (!C.cp.vt && (C.cp.st === "next" || C.cp.st === "intro") && typeof me === "number") {
      const o = seats.filter((t) => seats.length < 3 || t !== me);
      h += `<div class="hy-pr"><b>🔮 توقّع مين يفوز؟ <small>صح = ${money(HR.M.pred)}</small></b><div>${o.map((t) => `<button type="button" data-hy="p:${t}" aria-pressed="${C.me.pr === t}" style="--hc:${TF.TC[t]}">${esc(C.room.teams[t])}${C.me.pr === t ? " ✓" : ""}</button>`).join("")}</div></div>`;
    }
    if (b._h !== h) {
      b._h = h;
      b.innerHTML = h;
    }
  }

  /* ---------- الوقت الباقي بكل لعبة (لنبض آخر 5 ثواني). «وقفها صح» مستثناة عشان ما تكشف الوقت ---------- */
  const DL = {
    quiz: (v) => v.ph === "q" && v.until,
    pasha: (v) => v.ph === "q" && v.until,
    khl: (v) => v.ph === "play" && !v.paused && !v.rv && v.until,
    race: (v) => v.ph === "play" && !v.hz && v.at + v.t[v.turn],
    bet: (v) => v.ph === "run" && v.run && !v.run.paused && v.run.end,
    thief: (v) => v.ph === "memo" && v.tm && v.tm.end,
    meme: (v) => (v.ph === "sub" && !v.pz ? v.until : 0),
    ltr: (v) => v.ph === "play" && !v.hz && v.dl,
    bra: (v) => ["draw", "vote", "guess"].includes(v.ph) && v.dl,
    tob: (v) => v.ph === "dec" && v.dl,
    mdq: (v) => ["bid", "neg"].includes(v.ph) && v.dl,
    ball: (v) => v.ph === "aim" && !v.hz && v.adl,
    lzr: (v) => v.ph === "prep" && v.until,
    bln: (v) => v.ph === "run" && v.until,
    hnt: (v) => v.ph === "run" && v.until,
    glass: (v) => (v.ph === "plant" || (v.ph === "walk" && !v.fall)) && v.until,
    shf: (v) => ["mem", "reb"].includes(v.ph) && v.until,
  };
  /* رقم الجولة وعددها (لنداء «الأخيرة») */
  const RND = {
    quiz: (v) => [v.qi + 1, v.n, "السؤال الأخير"], pasha: (v) => [v.qi + 1, v.n, "السؤال الأخير"], trivia: (v) => [v.k + 1, v.n, "السؤال الأخير"],
    words: (v) => [v.wi + 1, v.N, "الكلمة الأخيرة"], bet: (v) => [v.rn + 1, v.N, "الرهان الأخير"], sync: (v) => [v.rn + 1, v.n, "السؤال الأخير"],
    taste: (v) => [v.r + 1, v.rounds, "السؤال الأخير"], clip: (v) => [v.rn + 1, v.n, "المقطع الأخير"], memo: (v) => [v.rn + 1, v.n, "المقطع الأخير"],
    eng: (v) => [v.rn + 1, v.R, "الجولة الأخيرة"], meme: (v) => [v.rd, v.R, "الجولة الأخيرة"], khl: (v) => [v.rd, v.R, "الجولة الأخيرة"],
    ltr: (v) => [v.r + 1, 3, "الجولة الأخيرة"], race: (v) => [v.R + 1, v.nR, "الجولة الأخيرة"], ball: (v) => [v.ri + 1, v.RN, "الجولة الأخيرة"],
    glass: (v) => [v.r + 1, v.nr, "العبور الأخير"], bra: (v) => [v.rd, v.R, "الجولة الأخيرة"],
    run: (v) => [v.rd + 1, v.RN, "الجولة الأخيرة"],
    tbl: (v) => [v.r + 1, v.RN, "الجولة الأخيرة"],
    tile: (v) => [v.rd + 1, v.RN, "الجولة الأخيرة"],
    bomb: (v) => [v.rd + 1, v.RN, "الجولة الأخيرة"],
    fire: (v) => [v.rd + 1, v.RN, "الجولة الأخيرة"],
  };
  const nm = (C, t) => C.room.teams[t] || "";
  const became = (v, p, k, x) => v[k] === x && p[k] !== x;
  /* لحظات خاصة بكل لعبة: v الحين، p قبل */
  const MO = {
    quiz(v, p) {
      if (!became(v, p, "ph", "rv")) return;
      const b = v.board || [],
        ok = b.filter((x) => x.ok).length;
      if (v.fast && v.fast.ms < 2500) return ["⚡ " + esc(v.fast.nm) + " بسرعة البرق!", "#37f0ff", "sparkle"];
      if (b.length > 1 && ok === b.length) return ["👏 الكل جاوبها!", "#35ed83", "success"];
      if (b.length > 1 && !ok) return ["😅 محد عرفها!", "#ff5468", "lose"];
    },
    pasha(v, p) {
      if (!became(v, p, "ph", "rv")) return;
      const f = (v.res || []).find((r) => r.rk === 1 && r.ok);
      return f ? [`👑 ${esc(f.nm)} الباشا! ${(f.ms / 1000).toFixed(1)} ث`, "#ffd23f", "success"] : ["😬 ولا باشا فيكم!", "#ff5468", "lose"];
    },
    trivia(v, p) {
      if (v.done && !p.done) return v.won >= 90 ? ["🧠 عبقري! بدون تلميحات تقريبًا", "#35ed83", "success"] : v.won ? null : ["🏳️ ضاع السؤال!", "#ff5468", "lose"];
      if (v.tries === 1 && p.tries !== 1 && !v.done && v.ph === "play") return ["😰 آخر محاولة!", "#ff8a4a", "suspense"];
    },
    words(v, p) {
      if (became(v, p, "ph", "res") && v.won) return (v.hints || []).length <= 2 ? ["🎯 قراءة أفكار!", "#b58cff", "success"] : ["✅ جابوها!", "#35ed83", "ok"];
    },
    bet(v, p) {
      if (became(v, p, "ph", "res")) return v.ok ? ["💪 قدها وقدود!", "#35ed83", "success"] : ["💔 طاح الرهان!", "#ff5468", "lose"];
      if (v.ph === "bid" && v.bid >= 10 && v.bid !== p.bid) return ["😳 رهان مجنون: " + v.bid + "!", "#ffd23f", "suspense"];
      if (v.ph === "run" && v.cnt === v.bid - 1 && p.cnt !== v.cnt) return ["🔥 باقي وحدة بس!", "#ff8a4a", "suspense"];
    },
    sync(v, p) {
      const r = v.rev,
        q = p.rev;
      if (r && r.vd && !(q && q.vd)) return r.vd[0] && r.vd[1] ? ["🧠 عقل واحد!", "#35ed83", "success"] : !r.vd[0] && !r.vd[1] ? ["🤦 ولا فريق ضبطها!", "#ff5468", "lose"] : null;
    },
    taste(v, p) {
      const f = (x, i) => x.rev && x.rev.teams && x.rev.teams[i] && x.rev.teams[i].tot;
      for (const i of [0, 1])
        if (f(v, i) != null && f(p, i) == null) return f(v, i) >= v.K ? ["💞 توافق كامل!", "#ff7ad9", "success"] : f(v, i) === 0 ? ["🙈 ما تعرفون بعض!", "#ff5468", "lose"] : null;
    },
    pen(v, p) {
      const a = (v.kicks || []).filter((k) => k.g).length;
      const last = v.last;
      if (became(v, p, "ph", "res") && last) {
        const K = (v.kicks || []).filter((k) => k.t === last.t).slice(-3);
        return last.g ? (K.length === 3 && K.every((k) => k.g) ? ["🎩 هاتريك!", "#ffd23f", "success"] : null) : ["🧤 حارس خرافي!", "#3d9bff", "success"];
      }
      if (v.ph === "sh" && p.ph !== "sh" && (v.kicks || []).length === v.N * 2 && a >= 0) return ["😱 ضربات الحسم!", "#ff5468", "suspense"];
    },
    thief(v, p) {
      if (became(v, p, "ph", "steal")) return ["🥷 الحرامية دخلوا…", "#b58cff", "suspense"];
      if (became(v, p, "ph", "acc")) return ["🔎 وش اللي ناقص؟", "#37f0ff", "open"];
    },
    clip(v, p) {
      if (v.play && v.ph === "pick" && p.ph === "play") return ["⏸️ وقف! وش بيصير؟", "#ffd23f", "suspense"];
      const a = v.rev && v.rev.a;
      if (a !== undefined && !(p.rev && p.rev.a !== undefined)) {
        const sh = Object.values(v.rev.show || {}),
          ok = sh.filter((x) => x.o === a);
        if (ok.length === 1) return ["🔮 واحد بس توقعها!", "#b58cff", "success"];
        if (sh.length && !ok.length) return ["🤯 محد توقعها!", "#ff5468", "lose"];
      }
    },
    memo(v, p) {
      const a = v.rev && v.rev.a;
      if (a !== undefined && !(p.rev && p.rev.a !== undefined)) {
        const k = Object.values(v.rev.pick || {});
        return k.every((x) => x === a) ? ["🎮 كلكم قيمرز!", "#35ed83", "success"] : k.every((x) => x !== a) ? ["👴 محد لعبها!", "#ff5468", "lose"] : null;
      }
    },
    eng(v, p) {
      if (became(v, p, "ph", "res") && v.res && v.res.tot) {
        const [a, b] = v.res.tot;
        return Math.abs(a - b) <= 5 ? ["📏 فرق شعرة!", "#ffd23f", "suspense"] : ["📐 شغل مهندسين!", "#35ed83", "ok"];
      }
    },
    glass(v, p) {
      const a = (v.steps || []).length,
        b = (p.steps || []).length;
      if (a <= b || v.r !== p.r) return;
      const s = v.steps[a - 1];
      if (s.m) return ["💥 بووووم!", "#ff5468", "boom"];
      if (s.r === v.GR - 2) return ["😨 باقي صف واحد!", "#ff8a4a", "suspense"];
    },
    race(v, p) {
      const a = (v.ok || []).reduce((x, y) => x + y, 0),
        b = (p.ok || []).reduce((x, y) => x + y, 0);
      if (a === b + 1 && v.R === p.R) {
        const t = Date.now(),
          d = t - (S.rcAt || 0);
        S.rcAt = t;
        if (d < 2600) return ["⚡ سريعين!", "#37f0ff", "sparkle"];
      }
      if (became(v, p, "ph", "rend")) return ["⏰ خلص الوقت!", "#ff5468", "lose"];
    },
    khl(v, p) {
      const h = v.hearts || [],
        q = p.hearts || [];
      if (v.rd !== p.rd) return;
      for (let i = 0; i < h.length; i++) if (h[i] < q[i]) return h[i] ? ["💔 راح قلب!", "#ff5468", "lose"] : ["☠️ طلع من الجولة!", "#ff5468", "boom"];
      if (Object.keys(v.used || {}).length >= 15 && Object.keys(p.used || {}).length < 15) return ["🔥 الحروف قربت تخلص!", "#ff8a4a", "suspense"];
    },
    meme(v, p) {
      if (became(v, p, "ph", "vote") || became(v, p, "ph", "show")) return ["🍿 وقت الضحك!", "#ffd23f", "open"];
      if (v.ph === "sub" && v.got !== p.got && v.np > 1 && v.got === v.np - 1) return ["⏳ باقي واحد يفكر…", "#b58cff", "tick"];
    },
    bra(v, p) {
      if (became(v, p, "ph", "vote")) return ["🗳️ مين المتخفي؟", "#b58cff", "suspense"];
      if (v.res && !p.res) return v.res === "guess" ? ["🎭 كشف الكلمة!", "#ff5468", "boom"] : v.res === "fooled" ? ["🪤 وقع بالفخ!", "#35ed83", "success"] : ["🕵️ طاح المتخفي!", "#35ed83", "success"];
    },
    tob(v, p) {
      if (became(v, p, "ph", "dec")) return ["🤝 ولا 🗡️ ؟", "#ffd23f", "suspense"];
      if (became(v, p, "ph", "rdone") && v.lied) {
        const i = v.lied.indexOf(1);
        if (i >= 0) return [`🤥 ${esc(v.pl[i].nm)} كذّاب!`, "#ff5468", "boom"];
        if (v.out === "tt" && v.h.length === 3 && v.h.every((x) => x === "tt")) return ["💎 ثقة كاملة من أولها لآخرها!", "#35ed83", "win"];
        if (v.out === "bb") return ["💥 طارت الخزنة!", "#ff5468", "boom"];
      }
      if (became(v, p, "ph", "neg") && v.r === 2) return ["🏁 القرار الأخير! الخزنة ×2", "#ffd23f", "suspense"];
      if (v.sp && p.sp && v.sp.filter(Boolean).length > p.sp.filter(Boolean).length) return ["🎡 العجلة تدور!", "#37f0ff", "roll"];
    },
    mdq(v, p) {
      if (v.top > (p.top || 0) && p.ph === "bid") return ["💰 المزايدة وصلت " + money(v.top), "#ffd23f", "cash"];
      if (became(v, p, "ph", "show")) return ["🃏 اكشفوا الورق!", "#ff5468", "suspense"];
    },
    ltr(v, p) {
      const g = (x) => (x.my || []).filter((w) => (w.pts || 0) > 0);
      const a = g(v),
        b = g(p);
      if (v.r === p.r && a.length > b.length) {
        const w = a.find((q) => !b.some((z) => z.id === q.id)) || a[a.length - 1];
        if (w.pts >= 30) return [`🌟 كلمة ثقيلة! +${w.pts}`, "#ffc531", "success"];
        if (a.length % 5 === 0) return [`🔥 ${a.length} كلمات!`, "#ff8a4a", "ok"];
      }
    },
    stop(v, p) {
      const a = (v.ps || []).filter((x) => x.ok).length,
        b = (p.ps || []).filter((x) => x.ok).length;
      if (v.ph === "run" && a > b && v.ps.length - a === 1) return ["👀 باقي واحد ما وقّف!", "#ff8a4a", "suspense"];
      if (v.ph === "final" && p.ph !== "final") {
        const w = (v.res || []).find((x) => x.rk === 1);
        if (w && w.d <= 150) return ["🎯 دقة خرافية!", "#35ed83", "success"];
      }
    },
    bln(v, p) {
      const B = (x) => (x.ps || []).filter((q) => q.s === "burst").length;
      if (v.ph === "run" && B(v) > B(p)) return ["💥 بالونة انفجرت!", "#ff5468", ""];
      if (v.me && p.me && v.me.s === "inf" && v.me.n > p.me.n) {
        if (v.me.n === 10) return ["😬 بدت تكبر…", "#ffd23f", "suspense"];
        if (v.me.n === 15) return ["😱 وقّف يا مجنون!", "#ff5468", "suspense"];
      }
    },
  };
  /* ---------- الدورة ---------- */
  function ctxOf() {
    if (TF.role === "player" && TF.view && TF.view.room) {
      const v = TF.view;
      return { room: v.room, cp: v.room.cp || {}, me: v.me, g: v.me.sd === "s" ? (v.gv || {}).n : v.g, now: TF.hostNow() };
    }
    if (TF.role === "host" && TF.sv && TF.sv.cp && TF.sv.cp.on) {
      const room = TF.roomPub();
      return { room, cp: room.cp, me: TF.hostPlays && TF.view ? TF.view.me : null, g: room.gid ? TF.gameView({ role: "spec", side: "n" }) : null, now: Date.now() };
    }
    return null;
  }
  /* نبلغ الموسيقى وش قاعد يصير: أي لعبة، أي مرحلة، وكم باقي */
  function score(C, v, left) {
    const S0 = window.TFH_SOUND;
    if (!S0 || !S0.scene) return;
    if (!C) return S0.scene(null);
    const cp = C.cp,
      gid = cp.st === "play" ? C.room.gid : cp.st === "intro" ? (cp.list || [])[cp.i] : cp.st === "final" ? "champ" : "";
    if (!gid) return S0.scene(null);
    let last = 0;
    try {
      const R = v && RND[gid] && RND[gid](v);
      last = R && R[1] > 1 && R[0] === R[1];
    } catch (e) {}
    S0.scene({ id: gid, ph: v ? String(v.ph || "play") : "", left, last, paused: C.room.paused, now: C.now });
  }
  let lastNow = 0;
  function tick() {
    const C = (S.C = ctxOf());
    const dan = L && $(".hy-dan", L);
    if (!C || !C.cp.on) {
      score(null);
      $("#hyBar") && $("#hyBar").remove();
      if (L) L.classList.remove("gold"), dan.classList.remove("on");
      S.prev = null;
      S.seen = -1;
      return;
    }
    layer();
    const hy = C.cp.hy || {};
    /* أحداث */
    const ev = hy.ev || [];
    if (S.hs !== C.room.code) {
      S.hs = C.room.code;
      S.seen = -1;
      S.rx.clear();
    }
    if (S.seen < 0) S.seen = ev.length ? ev[ev.length - 1].k : 0;
    if (ev.length && ev[ev.length - 1].k < S.seen - 50) S.seen = 0;
    ev.filter((e) => e.k > S.seen).forEach((e) => {
      S.seen = e.k;
      if (C.now - e.at < 5000) onEv(e, C);
    });
    (hy.rx || []).forEach((r) => {
      const k = r.at + ":" + r.k;
      if (S.rx.has(k)) return;
      S.rx.add(k);
      if (C.now - r.at < 4500) onRx(r);
    });
    if (S.rx.size > 200) S.rx = new Set([...S.rx].slice(-60));
    layer().classList.toggle("gold", !!hy.gold && C.cp.st === "play");
    document.querySelectorAll(".tf-board [data-sc]").forEach((e) => {
      const c = (hy.cb || [])[+e.dataset.sc] || 0,
        v = c >= 2 ? "🔥" + c : "";
      if ((e.dataset.cb || "") !== v) v ? (e.dataset.cb = v) : delete e.dataset.cb;
    });
    bar(C);
    /* خلفية كل لعبة من غلافها (مموّهة) بدل السواد */
    {
      const root = $("#tfMain>.tf-screen"),
        im = C.cp.st === "play" && $(".tf-roombar .tf-gname img");
      if (root && root._cv !== (im ? im.src : "")) {
        root._cv = im ? im.src : "";
        root.classList.toggle("hy-play", !!im);
        im && root.style.setProperty("--cv", `url("${im.src}")`);
      }
    }
    /* اللعبة */
    const v = C.cp.st === "play" && C.g && !C.g.err ? C.g : null,
      gid = C.room.gid;
    let left = 99;
    if (v) {
      if (S.gk !== C.room.gk) {
        S.gk = C.room.gk;
        S.prev = null;
        S.rn = 0;
      }
      try {
        const d = DL[gid] && !C.room.paused && DL[gid](v);
        if (d) left = (d - C.now) / 1000;
        const R = RND[gid] && RND[gid](v);
        if (R && R[1] > 1 && R[0] === R[1] && S.rn && S.rn < R[0]) call("🏁 " + R[2] + "!", "#ffd23f", "suspense", 1);
        if (R) S.rn = R[0];
        if (S.prev && MO[gid]) {
          const m = MO[gid](v, S.prev);
          m && call(m[0], m[1], m[2]);
        }
      } catch (e) {
        console.warn("hype " + gid, e);
      }
      S.prev = v;
    } else S.prev = null;
    score(C, v, left);
    const hot = left > 0 && left <= 5;
    $(".hy-dan", L).classList.toggle("on", hot);
    if (hot && S.beat !== Math.ceil(left)) {
      S.beat = Math.ceil(left);
      fx("beat");
    }
    if (!hot) S.beat = 0;
  }
  setInterval(() => {
    if (document.hidden && TF.role !== "host") return;
    const t = Date.now();
    if (t - lastNow < 180) return;
    lastNow = t;
    try {
      tick();
    } catch (e) {
      console.warn("hype", e);
    }
  }, 220);

  /* ---------- قطع تستخدمها شاشات المنصة ---------- */
  window.TFM_HYPE_UI = {
    /* إنجاز اللعبة (بشاشة الشرح) */
    ach: (id) => {
      const a = HR.ACH[id];
      return a ? `<div class="hy-ach">🎖️ <b>إنجاز اللعبة:</b> ${esc(a[0])} <em>${plus(HR.M.ach)}</em></div>` : "";
    },
    /* مكافآت الحماس (بشاشة النتيجة) */
    notes: (R, room) => {
      const L = R.hy || [];
      if (!L.length) return "";
      const by = {};
      L.forEach((o) => (by[o.t] = by[o.t] || []).push(o));
      return `<div class="hy-nt"><b>🎉 مكافآت الحماس</b>${Object.keys(by)
        .map((t) => [t, by[t], by[t].reduce((a, o) => a + o.a, 0)])
        .sort((a, b) => b[2] - a[2])
        .map(([t, a, sum]) => `<article style="--hc:${TF.TC[t]}"><strong>${esc(room.teams[t])} <em>${plus(sum)}</em></strong>${a.map((o) => `<small>${o.i} ${esc(o.x)} <em>${plus(o.a)}</em></small>`).join("")}</article>`)
        .join("")}</div>`;
    },
    /* ألقاب نهاية المسابقة */
    titles: (room, cp) => {
      const st = (cp.hy && cp.hy.st) || {};
      const top = (a, min) => {
        if (!a) return null;
        const m = Math.max(...a);
        const w = a.map((v, t) => (v === m ? t : -1)).filter((t) => t >= 0);
        return m >= (min || 1) && w.length === 1 ? [w[0], m] : null;
      };
      const mx = [];
      (cp.res || []).forEach((r) => (r.gain || []).forEach((g, t) => (mx[t] = Math.max(mx[t] || 0, g || 0))));
      const O = [
        ["👑", "ملك الجولات", top(st.win), (v) => `${v} انتصارات`],
        ["💰", "أكبر ضربة", top(mx), (v) => `${money(v)} بجولة وحدة`],
        ["🔥", "المشتعل", top(st.combo, 2), (v) => `${v} مرات ورا بعض`],
        ["⭐", "صياد الذهبيات", top(st.gold), (v) => `خطف ${v}`],
        ["🔮", "العرّاف", top(st.pred), (v) => `${v} توقعات صح`],
        ["🎖️", "صاحب الإنجازات", top(st.ach), (v) => `${v} إنجازات`],
      ].filter((o) => o[2]);
      return O.length ? `<div class="hy-tt"><h3>🏅 ألقاب الجلسة</h3><div>${O.map((o, i) => `<article style="--hc:${TF.TC[o[2][0]]};--i:${i}"><i>${o[0]}</i><b>${o[1]}</b><strong>${esc(room.teams[o[2][0]])}</strong><small>${o[3](o[2][1])}</small></article>`).join("")}</div></div>` : "";
    },
  };
})();
