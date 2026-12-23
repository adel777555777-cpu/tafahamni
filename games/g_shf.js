/* =====================================================================
   رتّبها صح 🧸 — لعبة ذاكرة الرف
   الكل يشوف رف (صفّين × 5 خانات) فيه 10 أغراض، 10 ثواني للحفظ، بعدها تنزل ستارة
   وينشال 4 أغراض. ترتفع الستارة وكل لاعب يرجّع الأغراض لخاناتها الأصلية من ذاكرته (20 ثانية).
   كل غرض بمكانه الصحيح = نقطة. 5 جولات والأعلى مجموعًا يفوز.

   العدالة والخصوصية (حسب الوثيقة المعتمدة):
   • نفس الترتيب ونفس الأغراض المحذوفة للكل، ونفس الوقت من ساعة الهوست (هو المرجع).
   • أثناء الإجابة ما ينرسل للأجهزة مكان الأغراض المحذوفة أبدًا؛ الحل يوصل بس بمرحلة الكشف.
   • التقييم عند الهوست: answer[item] == originalSlot[item]. السرعة ما تدخل بالنقاط.
   • الإجابة تنقفل بالتأكيد أو بانتهاء الوقت، وما تنعدّل بعدها. إعادة الاتصال ترجّع إجابتك
     بنفس الوقت الأصلي (بدون تمديد).
   • في الفرق: كل جولة يلعب ممثل واحد من كل فريق (بالتناوب) ونقاطه لفريقه.
   ===================================================================== */
(function () {
  "use strict";
  const N = window.NET;
  if (!N) return;
  const { esc, TC } = N;

  const ROWS = 2,
    COLS = 5,
    SLOTS = ROWS * COLS,
    REM = 4;
  const PT = 100; /* قيمة النقطة الوحدة بالدولار */
  const T_HIDE = 1300,
    T_CUR = 650,
    T_REV_STEP = 700,
    T_REV_TAIL = 2600,
    T_RES = 6000,
    GRACE = 400;
  /* الأغراض (صور مقصوصة من التصميم المعتمد) */
  const ITEMS = [
    ["banana", "موز"],
    ["car", "سيارة"],
    ["crown", "تاج"],
    ["clock", "منبّه"],
    ["ball", "كورة"],
    ["robot", "روبوت"],
    ["book", "كتاب"],
    ["plant", "نبتة"],
    ["hammer", "مطرقة"],
    ["bear", "دبدوب"],
  ];
  const IMG = (i) => `img/shf/${ITEMS[i][0]}.webp`;
  const NM = (i) => ITEMS[i][1];
  const M$ = (p) => {
    const T = window.TFH_MONEY;
    const r = T ? T.rate("shf") : 1;
    const v = Math.round((+p || 0) * r);
    return T ? T.fmt(v) : "$" + v;
  };
  const av = (k) => (k ? "img/ui/av_" + String(k).replace(/[^a-z]/g, "") + ".webp" : "img/duck.webp");
  const colOf = (t) => TC[t] || "#ffd25a";
  const rint = (k) => {
    try {
      const a = new Uint32Array(1);
      crypto.getRandomValues(a);
      return a[0] % k;
    } catch (e) {
      return Math.floor(Math.random() * k);
    }
  };
  const shuffle = (A) => {
    for (let i = A.length - 1; i > 0; i--) {
      const j = rint(i + 1);
      [A[i], A[j]] = [A[j], A[i]];
    }
    return A;
  };
  const team = () => N.MODE && N.MODE.md !== "ind";

  function roster(ctx) {
    return N.SD().flatMap((t) => ctx.team(t).map((p) => ({ pid: p.pid, t, nm: p.name, av: p.av || "" })));
  }
  function newGame(G) {
    G.ph = "ready";
    G.gid = N.rid(6);
    G.rd = 0;
    G.tot = {};
    G.ptot = {};
    G.applied = [];
    G.res = null;
    G.final = null;
  }
  /* اللاعبين بهالجولة: الكل بالفردي، وممثل واحد من كل فريق بالتناوب */
  function players(G, ctx) {
    const R = roster(ctx);
    if (!team()) return R;
    const out = [];
    N.SD().forEach((t) => {
      const M = R.filter((p) => p.t === t);
      if (!M.length) return;
      const on = M.filter((p) => ctx.online(p.pid) !== false);
      const L = on.length ? on : M;
      out.push(L[G.rd % L.length]);
    });
    return out;
  }
  function startRound(G, ctx) {
    const now = ctx.now();
    G.pl = players(G, ctx);
    G.slot = shuffle([...Array(ITEMS.length).keys()]).slice(0, SLOTS); /* slot -> item */
    G.rem = shuffle([...Array(SLOTS).keys()]).slice(0, REM).sort((a, b) => a - b);
    G.tray = shuffle(G.rem.map((s) => G.slot[s]));
    G.ans = {};
    G.pl.forEach((p) => (G.ans[p.pid] = { p: {}, rv: 0, lk: 0 }));
    G.ph = "mem";
    G.t0 = now;
    G.until = now + G.o.mem * 1000;
    G.res = null;
    ctx.log(`🧸 رتّبها صح: الجولة ${G.rd + 1}`, "sys");
  }
  function score(G, ctx) {
    const rows = G.pl.map((p) => {
      const A = G.ans[p.pid] || { p: {} };
      let ok = 0;
      const det = G.rem.map((s) => {
        const it = G.slot[s];
        const put = +A.p[it];
        const good = A.p[it] != null && put === s;
        if (good) ok++;
        /* وش حط اللاعب بهالخانة؟ */
        const at = Object.keys(A.p).find((k) => +A.p[k] === s);
        return { s, it, at: at == null ? -1 : +at, g: good ? 1 : 0 };
      });
      G.tot[p.t] = (G.tot[p.t] || 0) + ok;
      G.ptot[p.pid] = (G.ptot[p.pid] || 0) + ok;
      if (ok && ctx.add(p.t, ok * PT, "رتّبها صح: مواضع صحيحة", `shf:${G.gid}:${G.rd}:${p.pid}`)) G.applied.push([p.t, ok * PT]);
      return { pid: p.pid, t: p.t, nm: p.nm, av: p.av, ok, lk: A.lk ? 1 : 0, det };
    });
    G.res = { rd: G.rd, rows, slot: G.slot.slice(), rem: G.rem.slice() };
  }

  N.reg({
    id: "shf",
    title: "رتّبها صح",
    skin: "gx-shf",
    how: "رف فيه <b>10 أغراض</b>، معك <b>10 ثواني تحفظ</b> مكان كل غرض. بعدها تنزل الستارة و<b>ينشال 4 أغراض</b>. لما ترتفع رجّعها لخاناتها الأصلية من ذاكرتك خلال <b>20 ثانية</b> (اسحبها أو المس الغرض ثم الخانة). كل غرض بمكانه الصحيح = <b>نقطة</b> ($100). <b>5 جولات</b> والأعلى مجموعًا يفوز. السرعة ما تفرق، المهم الصح.",
    defaults: () => ({ rounds: 5, mem: 10, ans: 20 }),
    setupHTML(o) {
      const seg = (k, vals, f) => `<div class="seg2">${vals.map((v) => `<button type="button" data-nx="opt" data-k="${k}" data-v="${v}" aria-pressed="${String(o[k]) === String(v)}">${f(v)}</button>`).join("")}</div>`;
      return `<div class="nx-opts"><b>عدد الجولات</b>${seg("rounds", [3, 5], (v) => v + " جولات")}<b>وقت الحفظ</b>${seg("mem", [7, 10, 14], (v) => v + " ثواني")}<b>وقت الإجابة</b>${seg("ans", [15, 20, 30], (v) => v + " ثانية")}</div>`;
    },
    check(ctx) {
      return roster(ctx).length < 2 ? "تحتاج لاعبين اثنين على الأقل" : "";
    },
    init(ctx, o) {
      const pick = (v, A, d) => (A.includes(+v) ? +v : d);
      const G = { o: { rounds: pick(o.rounds, [3, 5], 5), mem: pick(o.mem, [7, 10, 14], 10), ans: pick(o.ans, [15, 20, 30], 20) } };
      newGame(G);
      return G;
    },
    view(G, who, ctx) {
      const now = ctx.now();
      const v = { ph: G.ph, gid: G.gid, rd: G.rd, nr: G.o.rounds, t0: G.t0, until: G.until, memS: G.o.mem, ansS: G.o.ans, team: team() ? 1 : 0 };
      const live = G.ph !== "ready" && G.ph !== "final";
      const R = roster(ctx);
      if (live) {
        /* الرف: بالحفظ كامل، وبالإخفاء والإجابة بدون الأغراض المحذوفة (الحل ما ينرسل) */
        /* (أثناء نزول الستارة يبقى الرف مثل ما شافوه، والإزالة تصير تحت الستارة) */
        if (G.ph === "mem" || G.ph === "hide") v.slots = G.slot.slice();
        else if (G.ph === "reb") {
          v.slots = G.slot.map((it, s) => (G.rem.includes(s) ? -1 : it));
          v.tray = G.tray.slice();
        } else v.slots = G.slot.slice();
        v.pl = G.pl.map((p) => {
          const A = G.ans[p.pid] || {};
          const st = ctx.online(p.pid) === false ? "off" : G.ph === "mem" || G.ph === "hide" ? "mem" : G.ph === "reb" ? (A.lk ? "lock" : "ans") : "lock";
          return { pid: p.pid, t: p.t, nm: p.nm, av: p.av, st };
        });
        if (G.ph === "rev" || G.ph === "res") {
          v.res = G.res;
          v.revAt = G.revAt;
        }
      }
      v.ps = (G.ph === "ready" ? R : R).map((p) => ({ pid: p.pid, t: p.t, nm: p.nm, av: p.av, on: ctx.online(p.pid) }));
      v.tot = G.tot;
      v.ptot = G.ptot;
      if (who.role === "player" && N.isSeat(who.side)) {
        const A = live && G.ans ? G.ans[who.pid] : null;
        v.me = { t: who.side, play: A ? 1 : 0 };
        if (A && G.ph === "reb") Object.assign(v.me, { p: A.p, rv: A.rv, lk: A.lk });
      }
      if (G.ph === "final") v.final = G.final;
      if (who.role === "host") {
        const L = live ? v.pl : R;
        v.status = L.map((p) => ({ pid: p.pid, sd: p.t, r: "", x: !live ? "جاهز" : { mem: "👀 يحفظ", ans: "✍️ يجاوب", lock: "✅ سلّم", off: "📴 انقطع" }[p.st] || "", ok: true, now: false }));
        v.ctl =
          G.ph === "ready"
            ? [{ c: "start", t: "▶ ابدأ" }]
            : G.ph === "final"
              ? [{ c: "redo", t: "🔁 إعادة اللعبة (تنسحب المكاسب)", ghost: true }]
              : G.ph === "res"
                ? [{ c: "next", t: "⏩ الجولة الجاية الحين", ghost: true }]
                : [];
      }
      return v;
    },
    act(G, who, a, d, ctx) {
      if (a !== "set" && a !== "lock") return "";
      if (!N.isSeat(who.side)) return "المتفرج يشاهد بس";
      const now = ctx.now();
      const A = G.ans && G.ans[who.pid];
      if (!A) return "مو دورك هالجولة";
      if (G.ph !== "reb" || now > G.until + GRACE) return "انتهى وقت الإجابة";
      if (A.lk) return "إجابتك مقفلة";
      d = d || {};
      if (d.p) {
        const rv = +d.rv || 0;
        if (rv && rv <= A.rv) return 0; /* تحديث قديم وصل متأخر */
        const P = {},
          used = new Set();
        for (const k of Object.keys(d.p)) {
          const it = +k,
            s = +d.p[k];
          if (!G.tray.includes(it)) return "غرض غير صحيح";
          if (!G.rem.includes(s)) return "خانة غير صحيحة";
          if (used.has(s)) return "خانة مكررة";
          used.add(s);
          P[it] = s;
        }
        A.p = P;
        A.rv = rv || A.rv + 1;
      }
      if (a === "lock") {
        A.lk = now;
        if (G.pl.every((p) => G.ans[p.pid].lk)) G.until = Math.min(G.until, now + 500);
      }
      return true;
    },
    ctl(G, c, d, ctx) {
      if (c === "start" && G.ph === "ready") {
        if (roster(ctx).length < 2) return "تحتاج لاعبين اثنين على الأقل";
        G.rd = 0;
        G.tot = {};
        G.ptot = {};
        startRound(G, ctx);
        return true;
      }
      if (c === "next" && G.ph === "res") {
        G.until = ctx.now();
        return true;
      }
      if (c === "redo" && G.ph === "final") {
        (G.applied || []).forEach(([t, p]) => ctx.add(t, -p, "إعادة رتّبها صح: سحب المكاسب"));
        newGame(G);
        ctx.log("الهوست أعاد «رتّبها صح»", "sys");
        return true;
      }
      return "";
    },
    tick(G, ctx) {
      const now = ctx.now();
      if (G.ph === "mem" && now >= G.until) {
        G.ph = "hide";
        G.until = now + T_HIDE;
        return true;
      }
      if (G.ph === "hide" && now >= G.until) {
        G.ph = "reb";
        G.t0 = now;
        G.until = now + T_CUR + G.o.ans * 1000;
        return true;
      }
      if (G.ph === "reb" && now >= G.until + GRACE) {
        G.pl.forEach((p) => {
          if (!G.ans[p.pid].lk) G.ans[p.pid].lk = now;
        });
        score(G, ctx);
        G.ph = "rev";
        G.revAt = now;
        G.until = now + 600 + REM * T_REV_STEP + T_REV_TAIL;
        return true;
      }
      if (G.ph === "rev" && now >= G.until) {
        G.ph = "res";
        G.until = now + T_RES;
        return true;
      }
      if (G.ph === "res" && now >= G.until) {
        G.rd++;
        if (G.rd >= G.o.rounds) {
          G.ph = "final";
          const sides = N.SD().filter((t) => roster(ctx).some((p) => p.t === t));
          G.final = sides
            .map((t) => ({ t, pts: G.tot[t] || 0, ms: roster(ctx).filter((p) => p.t === t).map((p) => ({ nm: p.nm, av: p.av, pts: G.ptot[p.pid] || 0 })) }))
            .sort((a, b) => b.pts - a.pts);
          ctx.log("🧸 رتّبها صح: انتهت اللعبة", "sys");
        } else startRound(G, ctx);
        return true;
      }
      return false;
    },
    render(el, v, api) {
      const st = el._st || (el._st = {});
      const prev = st.v;
      st.v = v;
      st.api = api;
      bind(el);
      if (!v || v.ph == null) return;
      if (v.ph === "ready") {
        if (st.key !== "ready") {
          st.key = "ready";
          el.innerHTML = readyHTML(v);
        }
        return;
      }
      if (v.ph === "final") {
        if (st.key !== "final") {
          st.key = "final";
          el.innerHTML = finalHTML(v, api);
          sfx(api, "fanfare");
        }
        return;
      }
      const key = "live|" + v.gid + "|" + v.rd;
      if (st.key !== key) {
        st.key = key;
        el.innerHTML = liveHTML(v);
        st.p = {};
        st.sel = null;
        st.rv = 0;
        st.cfm = 0;
        st.lk = 0;
        st.ph = "";
        st.revShown = 0;
      }
      /* استرجاع إجابتي المعتمدة (بعد إعادة اتصال) */
      if (v.me && v.me.p && (v.me.rv || 0) > (st.rv || 0)) {
        st.p = Object.assign({}, v.me.p);
        st.rv = v.me.rv;
      }
      if (v.me && v.me.lk) st.lk = 1;
      if (st.ph !== v.ph) {
        const was = st.ph;
        st.ph = v.ph;
        onPhase(el, v, was);
      }
      paint(el);
      loop(el);
    },
  });

  const sfx = (api, k) => {
    try {
      api.sfx[k] && api.sfx[k]();
    } catch (e) {}
  };

  /* ---------------- الشاشات ---------------- */
  function head(v) {
    return `<header class="sf-hd"><div class="sf-chip sf-rd" aria-label="الجولة"><span aria-hidden="true">⚑</span> <small class="sf-rdl">الجولة</small> <b data-sf="rd" dir="ltr">${Math.min((v.rd || 0) + 1, v.nr || 5)} / ${v.nr || 5}</b></div>
<h2 class="sf-title"><span>رتّبها صح</span><i aria-hidden="true">📦</i></h2>
<div class="sf-chip sf-tm"><span aria-hidden="true">⏱</span> <b data-sf="time" dir="ltr">--:--</b></div></header>`;
  }
  function readyHTML(v) {
    return `<div class="sf sf-ready">${head(v)}
<div class="sf-cover"><img src="img/g_shf.webp" alt=""></div>
<ul class="sf-rules"><li>👀 احفظ مكان الـ10 أغراض (${v.memS} ثواني)</li><li>🎭 تنزل الستارة وينشال 4 أغراض</li><li>🧩 رجّعها لخاناتها خلال ${v.ansS} ثانية</li><li>⭐ كل غرض صح = نقطة (${M$(PT)})</li></ul>
${v.team ? `<p class="sf-muted">بالفرق: كل جولة يلعب لاعب واحد من كل فريق بالتناوب</p>` : ""}
<div class="sf-ros">${v.ps.map((p) => `<div class="sf-pc" style="--tc:${colOf(p.t)}"><img src="${av(p.av)}" alt=""><b>${esc(p.nm)}</b></div>`).join("")}</div>
<p class="sf-muted">بانتظار بداية الهوست…</p></div>`;
  }
  function liveHTML(v) {
    const cells = [...Array(SLOTS).keys()].map((s) => `<button type="button" class="sf-cell" data-sl="${s}" aria-label="خانة ${s + 1}"><span class="sf-it"></span></button>`).join("");
    return `<div class="sf sf-live">${head(v)}
<div class="sf-stage">
 <i class="sf-ban l" aria-hidden="true"></i><i class="sf-ban r" aria-hidden="true"></i>
 <div class="sf-who" data-sf="who"></div>
 <div class="sf-shelfw"><div class="sf-shelf" data-sf="shelf">${cells}</div>
  <div class="sf-cur" data-sf="cur" aria-hidden="true"><i class="sf-rod"></i><i class="sf-crown">👑</i></div>
  <div class="sf-big" data-sf="big" hidden></div></div>
 <div class="sf-tray" data-sf="tray" aria-label="الأغراض المحذوفة"></div>
 <div class="sf-bar" data-sf="bar"></div>
</div>
<div class="sf-ov" data-sf="ov" hidden></div>
<div class="sf-ros" data-sf="ros"></div></div>`;
  }
  function finalHTML(v, api) {
    const F = v.final || [];
    const top = F.length ? F[0].pts : 0;
    return `<div class="sf sf-final">${head(v)}<h3 class="sf-sub">🏆 النتائج النهائية</h3>
<div class="sf-flist">${F.map((r, i) => `<div class="sf-frow${r.pts === top && top > 0 ? " win" : ""}" style="--tc:${colOf(r.t)}"><b class="sf-rank">${r.pts === top && top > 0 ? "👑" : i + 1}</b><div class="sf-fms">${r.ms.map((m) => `<span><img src="${av(m.av)}" alt=""> ${esc(m.nm)}${v.team ? ` <small>(${m.pts})</small>` : ""}</span>`).join("")}</div><b class="sf-pts">${r.pts} <small>نقطة</small></b></div>`).join("")}</div>
<p class="sf-muted">${F.length > 1 && F[0].pts === F[1].pts ? "تعادل بالنقاط 🤝 · " : ""}كل نقطة = ${M$(PT)} وانضافت للأرصدة</p></div>`;
  }

  /* ---------------- منطق الواجهة ---------------- */
  const isPlayer = (v) => !!(v.me && v.me.play);
  function onPhase(el, v, was) {
    const st = el._st,
      api = st.api;
    const cur = el.querySelector('[data-sf="cur"]');
    if (v.ph === "mem") {
      cur.classList.remove("down");
      sfx(api, "reveal");
    } else if (v.ph === "hide") {
      cur.classList.add("down");
      sfx(api, "close");
      st.sel = null;
    } else if (v.ph === "reb") {
      cur.classList.add("down");
      /* اللاعب يشوف الستارة ترتفع، والمشاهد/الهوست تبقى الستارة نازلة لين الكشف */
      if (isPlayer(v)) {
        requestAnimationFrame(() => requestAnimationFrame(() => cur.classList.remove("down")));
        sfx(api, "open");
      }
    } else if (v.ph === "rev") {
      cur.classList.remove("down");
      st.sel = null;
      sfx(api, "drum");
    } else if (v.ph === "res") sfx(api, "success");
  }
  function itemHTML(it, extra) {
    return `<img src="${IMG(it)}" alt="${NM(it)}" draggable="false">${extra || ""}`;
  }
  function paint(el) {
    const st = el._st,
      v = st.v,
      api = st.api;
    const q = (k) => el.querySelector(`[data-sf="${k}"]`);
    const rd = q("rd");
    if (rd) rd.textContent = `${v.rd + 1} / ${v.nr}`;
    const play = isPlayer(v);
    const canEdit = play && v.ph === "reb" && !st.lk && api.now() >= v.t0 + T_CUR;
    el.querySelector(".sf").classList.toggle("can", !!canEdit);
    /* اسم الدور */
    const who = q("who");
    if (who) {
      const t = v.me ? v.me.t : null;
      const h = play ? `<span style="--tc:${colOf(t)}">${v.ph === "mem" ? "👀 احفظ الترتيب!" : v.ph === "reb" ? (st.lk ? "✅ تم التسليم" : "🧩 رجّع الأغراض") : v.ph === "hide" ? "🎭 الستارة…" : "⭐ الكشف"}</span>` : `<span>${v.ph === "mem" ? "👀 اللاعبين يحفظون" : v.ph === "reb" || v.ph === "hide" ? "🎭 اللاعبين يجاوبون… الحل مخفي" : "⭐ الكشف"}</span>`;
      if (who._h !== h) {
        who._h = h;
        who.innerHTML = h;
      }
    }
    /* الرف */
    const cells = el.querySelectorAll(".sf-cell");
    const R = v.res;
    const revK = v.ph === "rev" || v.ph === "res" ? Math.floor((api.now() - (v.revAt || 0) - 600) / T_REV_STEP) : -1;
    const myRow = R && v.me ? R.rows.find((r) => r.pid === api.me) : null;
    cells.forEach((c, s) => {
      let it = v.slots ? v.slots[s] : -1;
      let cls = "",
        extra = "";
      const removed = it === -1;
      if (v.ph === "reb" && removed) {
        cls = "empty";
        if (play) {
          const k = Object.keys(st.p).find((x) => st.p[x] === s);
          if (k != null) {
            it = +k;
            cls = "placed" + (st.sel === it ? " sel" : "");
          }
        }
      }
      if ((v.ph === "rev" || v.ph === "res") && R && R.rem.includes(s)) {
        const idx = R.rem.indexOf(s);
        const shown = v.ph === "res" || idx <= revK;
        if (myRow) {
          const D = myRow.det[idx];
          if (!shown) {
            it = D.at;
            cls = "pend";
          } else if (D.g) {
            cls = "ok";
            extra = '<i class="sf-star">⭐</i>';
          } else {
            cls = "bad";
            extra = D.at >= 0 ? `<i class="sf-mine"><img src="${IMG(D.at)}" alt=""></i>` : "";
          }
        } else cls = shown ? "gold" : "pend";
        if (shown) it = R.slot[s];
        else if (!myRow) it = -1;
      }
      const key = it + "|" + cls + "|" + extra;
      if (c._k !== key) {
        c._k = key;
        c.className = "sf-cell " + cls;
        c.querySelector(".sf-it").innerHTML = it >= 0 ? itemHTML(it, extra) : extra;
        c.dataset.it = it >= 0 ? it : "";
        if (cls.startsWith("ok")) sfx(api, "sparkle");
        else if (cls === "bad") sfx(api, "no");
      }
    });
    /* المخزن تحت الرف */
    const tray = q("tray");
    if (tray) {
      let h = "";
      if (v.ph === "reb" && play && v.tray) {
        h = v.tray
          .map((it) => {
            const placed = st.p[it] != null;
            return `<button type="button" class="sf-ti${placed ? " used" : ""}${st.sel === it ? " sel" : ""}" data-it="${it}" aria-label="${NM(it)}" ${placed ? "tabindex='-1'" : ""}>${placed ? "" : itemHTML(it)}</button>`;
          })
          .join("");
      } else if (v.ph === "reb" && !play) h = `<p class="sf-muted">الأغراض المحذوفة عند اللاعبين… ما نكشفها لين يخلصون</p>`;
      else if (v.ph === "mem") h = `<p class="sf-muted">ركّز على مكان كل غرض… بعد شوي بتنشال 4 أغراض</p>`;
      if (tray._h !== h) {
        tray._h = h;
        tray.innerHTML = h;
      }
    }
    /* شريط التأكيد */
    const bar = q("bar");
    if (bar) {
      let h = "";
      if (v.ph === "reb" && play) {
        const n = Object.keys(st.p).length;
        h = st.lk ? `<div class="sf-done">✅ تم التسليم — بانتظار الباقين</div>` : `<div class="sf-cnt">عبّأت <b>${n} / ${REM}</b></div><button type="button" class="sf-ok${st.cfm ? " warn" : ""}" data-sf="ok">${st.cfm ? `باقي ${REM - n} فاضية… أكّد؟` : "تأكيد ✓"}</button>`;
      } else if ((v.ph === "rev" || v.ph === "res") && myRow) h = `<div class="sf-cnt">أصبت <b>${v.ph === "res" ? myRow.ok : Math.min(myRow.det.slice(0, Math.max(0, revK + 1)).filter((d) => d.g).length, REM)} / ${REM}</b></div>`;
      if (bar._h !== h) {
        bar._h = h;
        bar.innerHTML = h;
      }
    }
    /* لوحة نتيجة الجولة */
    const ov = q("ov");
    if (ov) {
      let h = "";
      if (v.ph === "res" && R) {
        const rows = R.rows
          .slice()
          .sort((a, b) => b.ok - a.ok)
          .map((r) => `<tr class="${r.pid === api.me ? "me" : ""}" style="--tc:${colOf(r.t)}"><td><img src="${av(r.av)}" alt=""> ${esc(r.nm)}</td><td>${"⭐".repeat(r.ok) || "—"}</td><td><b>${r.ok}</b></td><td>${(v.tot || {})[r.t] || 0}</td></tr>`)
          .join("");
        h = `<div class="sf-card"><h3>نتيجة الجولة ${R.rd + 1}</h3><table class="sf-tab"><thead><tr><th>اللاعب</th><th></th><th>الجولة</th><th>المجموع</th></tr></thead><tbody>${rows}</tbody></table><p class="sf-muted">${v.rd + 1 < v.nr ? "الجولة الجاية بعد شوي…" : "النتائج النهائية جاية…"}</p></div>`;
      }
      if (ov._h !== h) {
        ov._h = h;
        ov.innerHTML = h;
        ov.hidden = !h;
      }
    }
    /* حالة المشاركين (بدون أي معلومة عن إجاباتهم) */
    const ros = q("ros");
    if (ros && v.pl) {
      const lab = { mem: "👀 يحفظ", ans: "✍️ يجاوب", lock: "✅ سلّم", off: "📴 انقطع" };
      const h = v.pl.map((p) => `<div class="sf-pc st-${p.st}${p.pid === api.me ? " me" : ""}" style="--tc:${colOf(p.t)}"><img src="${av(p.av)}" alt=""><b>${esc(p.nm)}</b><i>${v.ph === "rev" || v.ph === "res" ? `${(v.tot || {})[p.t] || 0} ن` : lab[p.st] || ""}</i></div>`).join("");
      if (ros._h !== h) {
        ros._h = h;
        ros.innerHTML = h;
      }
    }
  }
  /* المؤقت والعد التنازلي */
  function loop(el) {
    const st = el._st;
    if (st.raf) return;
    let lastS = -1;
    const fr = () => {
      if (!el.isConnected) {
        st.raf = 0;
        return;
      }
      st.raf = requestAnimationFrame(fr);
      const v = st.v,
        api = st.api;
      if (!v || !st.key || !st.key.startsWith("live")) return;
      const now = api.now();
      const tm = el.querySelector('[data-sf="time"]');
      let left = 0;
      if (v.ph === "mem") left = v.until - now;
      else if (v.ph === "hide") left = v.ansS * 1000;
      else if (v.ph === "reb") left = Math.min(v.ansS * 1000, v.until - now);
      const s = Math.max(0, Math.ceil(left / 1000));
      const txt = "00:" + String(s).padStart(2, "0");
      if (tm && tm.textContent !== txt) tm.textContent = txt;
      if (tm) tm.parentElement.classList.toggle("warn", (v.ph === "mem" || v.ph === "reb") && s <= 3 && s > 0);
      const big = el.querySelector('[data-sf="big"]');
      if (big) {
        const show = v.ph === "mem" && s <= 3 && s > 0;
        big.hidden = !show;
        if (show && big.textContent !== String(s)) big.textContent = String(s);
      }
      if ((v.ph === "mem" || v.ph === "reb") && s !== lastS) {
        if (s <= 3 && s > 0) sfx(api, "tick");
        lastS = s;
      }
      /* الكشف المتدرج + السماح بالتعديل بعد صعود الستارة */
      if (v.ph === "rev" || (v.ph === "reb" && now < v.t0 + T_CUR + 200)) paint(el);
    };
    st.raf = requestAnimationFrame(fr);
  }

  /* ---------------- التحكم (لمس، سحب، ماوس، كيبورد) ---------------- */
  function bind(el) {
    if (el._sfB) return;
    el._sfB = 1;
    const st = el._st;
    const can = () => {
      const v = st.v;
      return v && isPlayer(v) && v.ph === "reb" && !st.lk && st.api.now() >= v.t0 + T_CUR;
    };
    let sendT = 0;
    const push = () => {
      st.rv = (st.rv || 0) + 1;
      st.cfm = 0;
      clearTimeout(sendT);
      sendT = setTimeout(() => st.api.send("set", { p: st.p, rv: st.rv }), 90);
    };
    /* حط الغرض it بالخانة s (أو رجّعه للمخزن لو s = null) — بدون فقدان أي غرض */
    const place = (it, s) => {
      if (it == null) return;
      const from = st.p[it];
      if (s == null) {
        if (from == null) return;
        delete st.p[it];
      } else {
        if (!(st.v.slots && st.v.slots[s] === -1)) return;
        const other = Object.keys(st.p).find((k) => st.p[k] === s);
        if (other != null && +other !== it) {
          if (from != null) st.p[other] = from;
          else delete st.p[other];
        }
        st.p[it] = s;
      }
      st.sel = null;
      sfx(st.api, "drop");
      push();
      paint(el);
      const c = s != null ? el.querySelector(`.sf-cell[data-sl="${s}"]`) : null;
      if (c) {
        c.classList.remove("snap");
        void c.offsetWidth;
        c.classList.add("snap");
      }
    };
    const select = (it) => {
      st.sel = st.sel === it ? null : it;
      if (st.sel != null) sfx(st.api, "pick");
      paint(el);
    };
    const tapCell = (s) => {
      const k = Object.keys(st.p).find((x) => st.p[x] === s);
      if (st.sel != null) place(st.sel, s);
      else if (k != null) select(+k);
    };
    el.addEventListener("click", (e) => {
      if (st.dragged) {
        st.dragged = 0;
        return;
      }
      const ok = e.target.closest('[data-sf="ok"]');
      if (ok) {
        if (!can()) return;
        const n = Object.keys(st.p).length;
        if (n < REM && !st.cfm) {
          st.cfm = 1;
          paint(el);
          return;
        }
        st.lk = 1;
        clearTimeout(sendT);
        st.api.send("lock", { p: st.p, rv: (st.rv = (st.rv || 0) + 1) });
        sfx(st.api, "lock");
        paint(el);
        return;
      }
      if (!can()) return;
      const ti = e.target.closest(".sf-ti");
      if (ti && !ti.classList.contains("used")) return select(+ti.dataset.it);
      const cell = e.target.closest(".sf-cell");
      if (cell && (cell.classList.contains("empty") || cell.classList.contains("placed"))) return tapCell(+cell.dataset.sl);
      if (e.target.closest('[data-sf="tray"]') && st.sel != null && st.p[st.sel] != null) return place(st.sel, null);
    });
    el.addEventListener("keydown", (e) => {
      if (e.key === "Escape" && st.sel != null) {
        st.sel = null;
        paint(el);
      }
    });
    /* السحب والإفلات */
    let dg = null;
    el.addEventListener("pointerdown", (e) => {
      if (!can()) return;
      const src = e.target.closest(".sf-ti:not(.used), .sf-cell.placed");
      if (!src) return;
      const it = +(src.dataset.it || "");
      if (!isFinite(it) || src.dataset.it === "") return;
      dg = { it, x: e.clientX, y: e.clientY, id: e.pointerId, on: 0, src };
    });
    el.addEventListener("pointermove", (e) => {
      if (!dg || e.pointerId !== dg.id) return;
      if (!dg.on && Math.hypot(e.clientX - dg.x, e.clientY - dg.y) > 8) {
        dg.on = 1;
        const g = document.createElement("div");
        g.className = "sf-ghost";
        g.innerHTML = `<img src="${IMG(dg.it)}" alt="">`;
        document.body.appendChild(g);
        dg.g = g;
        dg.src.classList.add("lift");
        st.sel = dg.it;
        sfx(st.api, "pick");
        try {
          dg.src.setPointerCapture(e.pointerId);
        } catch (x) {}
      }
      if (dg.on) {
        e.preventDefault();
        dg.g.style.transform = `translate(${e.clientX}px,${e.clientY}px)`;
        const t = document.elementFromPoint(e.clientX, e.clientY);
        el.querySelectorAll(".sf-cell.hov").forEach((c) => c.classList.remove("hov"));
        const c = t && t.closest(".sf-cell.empty, .sf-cell.placed");
        if (c) c.classList.add("hov");
      }
    });
    const end = (e) => {
      if (!dg || e.pointerId !== dg.id) return;
      const d = dg;
      dg = null;
      if (!d.on) return;
      st.dragged = 1;
      setTimeout(() => (st.dragged = 0), 60);
      d.g.remove();
      d.src.classList.remove("lift");
      el.querySelectorAll(".sf-cell.hov").forEach((c) => c.classList.remove("hov"));
      const t = document.elementFromPoint(e.clientX, e.clientY);
      const c = t && t.closest(".sf-cell");
      if (c && can() && (c.classList.contains("empty") || c.classList.contains("placed"))) place(d.it, +c.dataset.sl);
      else if (t && t.closest('[data-sf="tray"]')) place(d.it, null);
      else {
        st.sel = null;
        paint(el);
      }
    };
    el.addEventListener("pointerup", end);
    el.addEventListener("pointercancel", end);
  }
})();
