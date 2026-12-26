/* =====================================================================
   قطّاعات البسكويت 🍪 — فريقين 2 ضد 2 (لازم 4 لاعبين)
   كل فريق عنده لوح عجين مطبوع عليه نفس الأشكال بنفس الأماكن، والطلب ترتيب 3–5 أشكال.
   • «المختار» يختار القالب الصح، و«القصّاص» يحرّك القالب فوق الرسمة ويضغط قص. تتبدّل الأدوار كل جولة.
   • القص الصحيح: قالب الشكل المطلوب + مركزه داخل 5% من رسمته. الغلط = خطأ وتأخير 0.9 ثانية.
   • الأسرع يكمل الطلب يفوز بالجولة. لو خلص الوقت (40 ث): الأكثر قصًا، ثم الأقل أخطاء، ثم الأسبق بآخر قصة.
     تعادل تام = تنعاد الجولة. أول فريق يفوز بـ3 جولات ياخذ $300.
   • انقطاع لاعب: إيقاف مؤقت للفريقين لين 15 ثانية (مرة وحدة بالمباراة)، وبعدها زميله يقدر يسوي الدورين.
   • الهوست هو المرجع لكل قصة ونتيجة ووقت.
   ===================================================================== */
(function () {
  "use strict";
  const N = window.NET;
  if (!N) return;
  const { esc } = N;

  const PRIZE = 300,
    WINS = 3,
    MAXPLAY = 9,
    T_INTRO = 3000,
    T_ORDER = 2000,
    T_PLAY = 40000,
    T_RES = 5000,
    T_PAUSE = 15000,
    COOL = 900,
    TOL = 5, /* 5% من عرض اللوح */
    SIZE = 28;
  const KINDS = ["star", "heart", "circle", "car"];
  const KNAME = { star: "نجمة", heart: "قلب", circle: "دائرة", car: "سيارة" };
  /* 1 ضد 1: أسماء اللاعبين وألوانهم بدل الأزرق والأحمر */
  const COL = N.TC,
    TNAME = { get 0() { return esc(N.teamName(0)); }, get 1() { return esc(N.teamName(1)); } };

  function rng(s) {
    return () => {
      s |= 0;
      s = (s + 0x6d2b79f5) | 0;
      let t = Math.imul(s ^ (s >>> 15), 1 | s);
      t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
  }
  /* الطلب وأماكن الرسمات: نفسها للفريقين */
  function challenge(seed, rd) {
    const R = rng(seed),
      n = rd <= 2 ? 3 : rd <= 4 ? 4 : 5;
    const sh = (a) => {
      for (let i = a.length - 1; i > 0; i--) {
        const j = Math.floor(R() * (i + 1));
        [a[i], a[j]] = [a[j], a[i]];
      }
      return a;
    };
    const order = sh(KINDS.slice());
    while (order.length < n) {
      const k = KINDS[Math.floor(R() * 4)];
      if (k !== order[order.length - 1]) order.push(k);
    }
    order.length = n;
    const base =
      n === 3
        ? [[28, 29], [72, 29], [50, 72]]
        : n === 4
          ? [[28, 28], [72, 28], [28, 72], [72, 72]]
          : [[22, 22], [78, 22], [50, 50], [22, 78], [78, 78]];
    const pos = sh(base.map(([x, y]) => [x + +(R() * 4 - 2).toFixed(1), y + +(R() * 4 - 2).toFixed(1)]));
    const marks = sh(order.map((k, i) => ({ k, x: pos[i][0], y: pos[i][1] })));
    return { order, marks };
  }
  /* أي رسمة تنقص بهالقص؟ -1 = غلط */
  function match(ch, board, kind, x, y) {
    if (kind !== ch.order[board.done.length]) return -1;
    let best = -1,
      bd = TOL + 1e-9;
    ch.marks.forEach((m, i) => {
      const d = Math.hypot(m.x - x, m.y - y);
      if (m.k === kind && !board.done.includes(i) && d <= bd) (bd = d), (best = i);
    });
    return best;
  }
  window.COOK_LOGIC = { challenge, match, KINDS, TOL };

  const M$ = (p) => {
    const T = window.TFH_MONEY;
    const r = T ? T.rate("cook") : 1;
    const v = Math.round((+p || 0) * r);
    return T ? T.fmt(v) : "$" + v;
  };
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
  const roster = (ctx) => [0, 1].map((t) => ctx.team(t).map((p) => ({ pid: p.pid, t, nm: p.name, av: p.av || "" })));
  function checkFour(ctx) {
    const R = roster(ctx);
    if (N.SD().length > 2) return "تنلعب 1 ضد 1 أو بفريقين";
    return R.every((L) => L.length && L.length < 4 && L.some((p) => ctx.online(p.pid))) ? "" : "تحتاج لاعب متصل على الأقل بكل فريق (وبالكثير 3)";
  }
  function newGame(G) {
    G.ph = "ready";
    G.gid = N.rid(6);
    G.applied = [];
    G.res = null;
  }
  /* أدوار الجولة: تتبدّل كل جولة */
  const roles = (G, t) => {
    /* لاعب لحاله يسوي الدورين، والثلاثة يدورون */
    const L = G.teams[t],
      k = Math.max(0, G.rd - 1);
    return { pick: L[k % L.length].pid, move: L[(k + 1) % L.length].pid };
  };
  const newBoard = () => ({ tool: "", x: 50, y: 50, done: [], err: 0, last: 0, cool: 0, ev: 0, ok: 0 });
  function startRound(G, now) {
    G.rd++;
    G.played++;
    G.ch = challenge((G.seed + G.played * 7919) | 0, G.rd);
    G.B = [newBoard(), newBoard()];
    G.S = now + T_ORDER;
    G.E = G.S + T_PLAY;
    G.pause = 0;
    G.ph = "play";
    G.win = -1;
  }
  function endRound(G, ctx, now) {
    const n = G.ch.order.length;
    const key = (b) => [b.done.length, -b.err, b.done.length ? -b.last : 0];
    let w = -1;
    const full = [0, 1].filter((t) => G.B[t].done.length === n);
    if (full.length) w = full.sort((a, b) => G.B[a].last - G.B[b].last)[0];
    else {
      const a = key(G.B[0]),
        b = key(G.B[1]);
      for (let i = 0; i < 3 && w < 0; i++) if (a[i] !== b[i]) w = a[i] > b[i] ? 0 : 1;
    }
    G.win = w;
    if (w >= 0) G.wins[w]++;
    G.R = now;
    G.ph = "res";
    ctx.log(`🍪 الجولة ${G.rd}: ${w < 0 ? "تعادل، تنعاد" : "فاز " + TNAME[w]}`, "act");
    if (w < 0) G.rd--; /* تنعاد بنفس الرقم والأدوار */
  }
  function finish(G, ctx, W, why) {
    G.ph = "final";
    const share = W.length ? Math.round(PRIZE / W.length) : 0;
    W.forEach((t) => {
      if (ctx.add(t, share, "قطّاعات البسكويت: فوز", `cook:${G.gid}:${t}`)) G.applied.push([t, share]);
    });
    G.res = { why: why || (W.length === 1 ? `${TNAME[W[0]]} أمهر خبّازين! 🏆` : W.length ? "تعادل 🤝 تنقسم الجائزة" : "ما فيه فايز"), win: W, share, wins: G.wins.slice() };
    ctx.log(`🍪 قطّاعات البسكويت: ${G.res.why}`, "sys");
  }
  const leaders = (w) => (w[0] === w[1] ? (w[0] ? [0, 1] : []) : [w[0] > w[1] ? 0 : 1]);

  N.reg({
    id: "cook",
    title: "قطّاعات البسكويت",
    skin: "gx-cook",
    how: "لعبة <b>2 ضد 2</b>. واحد من الفريق <b>يختار القالب</b> والثاني <b>يحرّكه فوق رسمته ويقص</b>، بالترتيب المطلوب. القص الغلط يوقّفك لحظة. الفريق اللي يكمل الطلب أول يفوز بالجولة، وتتبدّل الأدوار كل جولة. <b>أول فريق يفوز بـ3 جولات</b> ياخذ $300.",
    defaults: () => ({}),
    setupHTML() {
      return "";
    },
    check: checkFour,
    init() {
      const G = {};
      newGame(G);
      return G;
    },
    view(G, who, ctx) {
      const v = { ph: G.ph, gid: G.gid, rd: G.rd || 0 };
      const R = G.teams || roster(ctx);
      v.teams = R.map((L) => L.map((p) => ({ pid: p.pid, nm: p.nm, av: p.av, on: ctx.online(p.pid) })));
      if (G.teams) {
        v.wins = G.wins;
        if (G.ph === "intro") v.t0 = G.t0;
        if (G.ph === "play" || G.ph === "res") {
          const mine = who.role === "player" && N.isSeat(who.side) ? who.side : -1;
          Object.assign(v, { order: G.ch.order, marks: G.ch.marks, S: G.S, E: G.E, pause: G.pause || 0, pauseLen: T_PAUSE, play: G.played });
          v.roles = [roles(G, 0), roles(G, 1)];
          /* لوح الخصم: التقدم والقطع فقط، بدون قالبه ومكانه (المشاهد والهوست يشوفون الكل) */
          v.B = G.B.map((b, t) => {
            const o = { done: b.done, err: b.err, ev: b.ev, ok: b.ok, cool: b.cool };
            if (mine < 0 || mine === t) Object.assign(o, { tool: b.tool, x: b.x, y: b.y });
            return o;
          });
          if (G.ph === "res") Object.assign(v, { win: G.win, Rt: G.R });
        }
      }
      if (who.role === "player" && N.isSeat(who.side)) v.me = { t: who.side };
      if (G.ph === "final") v.res = G.res;
      if (who.role === "host") {
        v.status = v.teams.flatMap((L, t) => L.map((p) => ({ pid: p.pid, sd: t, r: "", x: !v.roles ? "جاهز" : v.roles[t].pick === p.pid ? "🧰 يختار القالب" : "✂️ يقص", ok: true, now: false })));
        v.ctl = G.ph === "ready" ? [{ c: "start", t: "▶ ابدأ" }] : G.ph === "final" ? [{ c: "redo", t: "🔁 إعادة اللعبة (تنسحب المكاسب)", ghost: true }] : [{ c: "force", t: "⏭ أنهِ المباراة", ghost: true }];
      }
      return v;
    },
    act(G, who, a, d, ctx) {
      if (a !== "tool" && a !== "move" && a !== "cut") return "";
      const t = who.side;
      if (t !== 0 && t !== 1) return 0;
      if (G.ph !== "play" || G.pause) return 0;
      const now = ctx.now();
      if (now < G.S || now > G.E) return 0;
      const r = roles(G, t),
        other = a === "tool" ? r.move : r.pick,
        own = a === "tool" ? r.pick : r.move;
      /* لو صاحب الدور منقطع، زميله يسوي الدورين */
      if (who.pid !== own && !(who.pid === other && !ctx.online(own))) return 0;
      const b = G.B[t];
      if (a === "tool") {
        if (!KINDS.includes(d && d.k)) return 0;
        b.tool = d.k;
        return true;
      }
      const x = +(d && d.x),
        y = +(d && d.y);
      if (!(x >= 0 && x <= 100 && y >= 0 && y <= 100)) return 0;
      b.x = x;
      b.y = y;
      if (a === "move") return true;
      if (now < b.cool) return 0;
      if (!b.tool) return "خلّ زميلك يختار القالب أول";
      const i = match(G.ch, b, b.tool, x, y);
      b.ev++;
      if (i < 0) {
        b.err++;
        b.ok = 0;
        b.cool = now + COOL;
        return true;
      }
      b.done.push(i);
      b.ok = 1;
      b.last = now;
      b.cool = now + 250;
      if (b.done.length === G.ch.order.length) endRound(G, ctx, now);
      return true;
    },
    ctl(G, c, d, ctx) {
      const now = ctx.now();
      if (c === "start" && G.ph === "ready") {
        const e = checkFour(ctx);
        if (e) return e;
        Object.assign(G, { teams: roster(ctx), rd: 0, played: 0, wins: [0, 0], seed: 1 + rint(2e9), paused: 0, B: null });
        G.ph = "intro";
        G.t0 = now + T_INTRO;
        ctx.log("🍪 قطّاعات البسكويت: بدأت", "sys");
        return true;
      }
      if (c === "force" && (G.ph === "intro" || G.ph === "play" || G.ph === "res")) {
        finish(G, ctx, leaders(G.wins), "الهوست أنهى المباراة");
        return true;
      }
      if (c === "redo" && G.ph === "final") {
        (G.applied || []).forEach(([t, p]) => ctx.add(t, -p, "إعادة قطّاعات البسكويت: سحب المكاسب"));
        newGame(G);
        G.teams = null;
        ctx.log("الهوست أعاد «قطّاعات البسكويت»", "sys");
        return true;
      }
      return "";
    },
    tick(G, ctx) {
      const now = ctx.now();
      if (G.ph === "intro" && now >= G.t0) {
        startRound(G, now);
        return true;
      }
      if (G.ph === "play") {
        const gone = G.teams.flat().some((p) => !ctx.online(p.pid));
        if (G.pause) {
          if (!gone || now - G.pause >= T_PAUSE) {
            const d = now - G.pause;
            G.S += d;
            G.E += d;
            G.pause = 0;
            return true;
          }
          return false;
        }
        if (gone && !G.paused) {
          G.paused = 1;
          G.pause = now;
          ctx.log("⏸ لاعب انقطع، ننتظره", "sys");
          return true;
        }
        if (now >= G.E) {
          endRound(G, ctx, now);
          return true;
        }
        return false;
      }
      if (G.ph === "res" && now >= G.R + T_RES) {
        if (Math.max(...G.wins) >= WINS || G.played >= MAXPLAY) finish(G, ctx, leaders(G.wins));
        else startRound(G, now);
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
        if (st.key !== "ready") {
          st.key = "ready";
          st.tok = (st.tok || 0) + 1;
          el.innerHTML = readyHTML(v);
        } else {
          const r = el.querySelector(".ck-seats"),
            h = seats(v);
          if (r && r._h !== h) r.innerHTML = r._h = h;
        }
        return;
      }
      const mt = v.me ? v.me.t : -1;
      const key = "live|" + v.gid + "|" + mt;
      if (st.key !== key) {
        st.key = key;
        st.tok = (st.tok || 0) + 1;
        el.innerHTML = liveHTML(mt);
        st.ev = {};
        st.play = 0;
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

  /* ---------------- الرسم ---------------- */
  /* مسارات القوالب بمربع -50..50 */
  const PATH = (() => {
    let star = "";
    for (let i = 0; i < 10; i++) {
      const a = -Math.PI / 2 + (i * Math.PI) / 5,
        r = i % 2 ? 24 : 52;
      star += (i ? "L" : "M") + (Math.cos(a) * r).toFixed(1) + " " + (Math.sin(a) * r + 4).toFixed(1);
    }
    return {
      star: star + "Z",
      heart: "M0 44C-20 28-50 10-50-16C-50-33-38-44-25-44C-13-44-4-36 0-27C4-36 13-44 25-44C38-44 50-33 50-16C50 10 20 28 0 44Z",
      circle: "M0-47A47 47 0 1 1 0 47A47 47 0 1 1 0-47Z",
      car: "M-52 18V0Q-52-8-42-10L-30-12Q-20-34 0-34H10Q26-34 34-12L44-9Q52-7 52 2V18H37A13 13 0 0 1 11 18H-11A13 13 0 0 1-37 18Z",
    };
  })();
  const K = SIZE / 100;
  const icon = (k, col) => `<svg viewBox="-60 -60 120 120" aria-label="${KNAME[k]}"><path d="${PATH[k]}" fill="none" stroke="${col || "#ffc24a"}" stroke-width="9" stroke-linejoin="round"/></svg>`;
  const DOUGH = (() => {
    /* حافة عجين مموجة */
    let d = "M9 4";
    for (let x = 9; x < 90; x += 9) d += `q4.5 -2 9 0`;
    d += "q7 0 7 7";
    for (let y = 11; y < 88; y += 9) d += `q2 4.5 0 9`;
    d += "q0 6 -7 7";
    for (let x = 90; x > 10; x -= 9) d += `q-4.5 2 -9 0`;
    d += "q-7 0 -6 -7";
    for (let y = 92; y > 12; y -= 9) d += `q-2 -4.5 0 -9`;
    return d + "Q3 4 9 4Z";
  })();
  function boardSVG(t) {
    const u = "ck" + t;
    const r = rng(t * 7 + 3);
    let fl = "";
    for (let i = 0; i < 90; i++) fl += `<circle cx="${(2 + r() * 96).toFixed(1)}" cy="${(2 + r() * 96).toFixed(1)}" r="${(0.15 + r() * 0.5).toFixed(2)}" fill="#fff4dc" opacity="${(0.15 + r() * 0.4).toFixed(2)}"/>`;
    return `<svg class="ck-svg" data-t="${t}" viewBox="0 0 100 100"><defs>
<radialGradient id="${u}d" cx="45%" cy="38%" r="75%"><stop offset="0" stop-color="#eebd78"/><stop offset="1" stop-color="#c98d47"/></radialGradient>
<linearGradient id="${u}m" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#fff"/><stop offset=".35" stop-color="#9aa3ad"/><stop offset=".6" stop-color="#eef2f6"/><stop offset="1" stop-color="#6d747d"/></linearGradient></defs>
<path d="${DOUGH}" fill="#8a5a28" transform="translate(0 2.2)"/><path d="${DOUGH}" fill="url(#${u}d)"/>${fl}
<g data-ck="marks"></g><g data-ck="cur" style="display:none"></g><g data-ck="fx"></g></svg>`;
  }
  const at = (x, y, s) => `translate(${x} ${y}) scale(${s || K})`;
  function marksSVG(v, t) {
    const b = v.B[t];
    return v.marks
      .map((m, i) =>
        b.done.includes(i)
          ? `<g transform="${at(m.x, m.y)}"><path d="${PATH[m.k]}" fill="#3a2012" stroke="#8a5a28" stroke-width="5" stroke-linejoin="round"/><path d="${PATH[m.k]}" fill="none" stroke="#1c0d06" stroke-width="2" transform="translate(0 4) scale(.9)"/></g>`
          : `<g transform="${at(m.x, m.y)}" fill="none" stroke-linejoin="round"><path d="${PATH[m.k]}" stroke="#ffe0ab" stroke-width="4" transform="translate(2 3)" opacity=".7"/><path d="${PATH[m.k]}" stroke="#8a5523" stroke-width="4.5"/></g>`
      )
      .join("");
  }
  function cutterSVG(k, t) {
    return `<path d="${PATH[k]}" fill="${COL[t]}22" stroke="#0006" stroke-width="13" stroke-linejoin="round" transform="translate(5 8)"/><path d="${PATH[k]}" fill="none" stroke="url(#ck${t}m)" stroke-width="12" stroke-linejoin="round"/><path d="${PATH[k]}" fill="none" stroke="${COL[t]}" stroke-width="3.5" stroke-linejoin="round"/><circle r="4" fill="#fff" stroke="#000" stroke-width="2"/>`;
  }
  /* بسكوتة تطلع ودقيق، أو علامة خطأ */
  function burst(svg, ok, x, y, kind) {
    const g = svg.querySelector('[data-ck="fx"]');
    if (!g) return;
    const e = document.createElementNS("http://www.w3.org/2000/svg", "g");
    e.setAttribute("transform", at(x, y));
    let h = "";
    if (ok) {
      h = `<g class="ck-pop"><path d="${PATH[kind]}" fill="#f4c77f" stroke="#a96d2e" stroke-width="5" stroke-linejoin="round"/></g>`;
      for (let i = 0; i < 16; i++) {
        const a = (i / 16) * 6.283;
        h += `<circle class="ck-flour" r="${3 + (i % 3) * 2}" fill="#fff6e0" style="--dx:${(Math.cos(a) * 85).toFixed(0)}px;--dy:${(Math.sin(a) * 85).toFixed(0)}px"/>`;
      }
    } else h = `<g class="ck-no"><circle r="34" fill="#d8232c"/><path d="M-15-15L15 15M15-15L-15 15" stroke="#fff" stroke-width="10" stroke-linecap="round"/></g>`;
    e.innerHTML = h;
    g.appendChild(e);
    setTimeout(() => e.remove(), 900);
  }

  /* ---------------- الواجهات ---------------- */
  const seats = (v) =>
    [0, 1]
      .map((t) => `<div class="ck-team" style="--tc:${COL[t]}"><h4>${TNAME[t]}</h4>${Array.from({ length: Math.max(1, v.teams[0].length, v.teams[1].length) }, (_, i) => i).map((i) => { const p = v.teams[t][i]; return p ? `<div class="ck-seat"><img src="${av(p.av)}" alt=""><b>${esc(p.nm)}</b></div>` : `<div class="ck-seat empty"><b>ينتظر لاعب…</b></div>`; }).join("")}</div>`)
      .join("");
  function readyHTML(v) {
    return `<div class="ck ck-ready"><div class="ck-pill">تفهمني</div><h2 class="ck-title">🍪 قطّاعات البسكويت</h2>
<div class="ck-cover"><img src="img/g_cook.webp" alt=""></div>
<ul class="ck-rules"><li>👥 2 ضد 2: واحد يختار القالب، والثاني يحرّكه ويقص</li><li>📋 قصّوا الأشكال بالترتيب المطلوب، فوق رسمتها بالضبط</li><li>🔁 تتبدّل الأدوار كل جولة · 40 ثانية للجولة</li><li>🏆 أول فريق يفوز بـ3 جولات ياخذ ${M$(PRIZE)}</li></ul>
<div class="ck-seats">${seats(v)}</div><p class="ck-muted">بانتظار بداية الهوست…</p></div>`;
  }
  function liveHTML(mt) {
    const col = (t, small) => `<section class="ck-side${small ? " mini" : ""}" data-t="${t}" style="--tc:${COL[t]}"><header><b class="ck-tn">${TNAME[t]}</b><span data-ck="pl${t}"></span></header><div class="ck-board">${boardSVG(t)}</div><div class="ck-prog"><i data-ck="bar${t}"></i></div></section>`;
    return `<div class="ck ck-live${mt < 0 ? " watch" : ""}">
<div class="ck-top" dir="ltr"><div class="ck-score" style="--tc:${COL[0]}"><small>${TNAME[0]}</small><b data-ck="w0">0</b></div><div class="ck-mid"><div class="ck-time" data-ck="time">00:40</div><small data-ck="rd"></small></div><div class="ck-score" style="--tc:${COL[1]}"><small>${TNAME[1]}</small><b data-ck="w1">0</b></div></div>
<div class="ck-order" data-ck="order" dir="rtl"></div>
<div class="ck-role" data-ck="role"></div>
<div class="ck-boards" dir="ltr">${mt < 0 ? col(0) + col(1) : col(mt)}<div class="ck-big" data-ck="big" hidden></div></div>
<div class="ck-tools" data-ck="tools" dir="ltr">${KINDS.map((k, i) => `<button type="button" class="ck-tool" data-k="${k}">${icon(k)}<em>${i + 1}</em></button>`).join("")}</div>
<button type="button" class="ck-cut" data-ck="cut">✂️ قص</button>
${mt < 0 ? "" : `<div class="ck-rival" dir="ltr">${col(1 - mt, true)}</div>`}
<div class="ck-ov" data-ck="ov" hidden></div></div>`;
  }
  const set = (e, h) => {
    if (e && e._h !== h) {
      e._h = h;
      e.innerHTML = h;
      return true;
    }
    return false;
  };
  /* دوري بهالجولة: يختار / يقص / الدورين (زميلي منقطع) */
  function my(st) {
    const v = st.v;
    if (!v.me || v.ph !== "play") return { pick: 0, move: 0 };
    const t = v.me.t,
      r = v.roles[t],
      on = (pid) => (v.teams[t].find((p) => p.pid === pid) || {}).on !== false,
      id = st.api.me,
      inT = v.teams[t].some((p) => p.pid === id);
    return { t, pick: inT && (r.pick === id || !on(r.pick)) ? 1 : 0, move: inT && (r.move === id || !on(r.move)) ? 1 : 0 };
  }
  const open = (st) => {
    const v = st.v,
      n = st.api.now();
    return v.ph === "play" && !v.pause && n >= v.S && n <= v.E;
  };
  function paint(el) {
    const st = el._st,
      v = st.v,
      api = st.api;
    const q = (k) => el.querySelector(`[data-ck="${k}"]`);
    const me = my(st);
    if (v.play && st.play !== v.play) {
      st.play = v.play;
      st.cur = { x: 50, y: 50 };
      st.seen = [v.B[0].ev, v.B[1].ev];
      st.sent = 0;
    }
    [0, 1].forEach((t) => {
      set(q("w" + t), String(v.wins ? v.wins[t] : 0));
      set(q("pl" + t), v.teams[t].map((p) => `<img src="${av(p.av)}" alt=""><i class="${p.pid === api.me ? "me" : ""}${p.on === false ? " off" : ""}">${esc(p.nm)}${v.roles && v.ph === "play" ? (v.roles[t].pick === p.pid ? (v.roles[t].move === p.pid ? " 🧰✂️" : " 🧰") : v.roles[t].move === p.pid ? " ✂️" : " 👀") : ""}</i>`).join(""));
      const side = el.querySelector(`.ck-side[data-t="${t}"]`);
      if (!side) return;
      const svg = side.querySelector("svg"),
        marks = svg.querySelector('[data-ck="marks"]');
      if (!v.marks) {
        set(marks, "");
        return;
      }
      set(marks, marksSVG(v, t));
      const b = v.B[t];
      q("bar" + t).style.width = (b.done.length / v.order.length) * 100 + "%";
      if (st.seen && b.ev !== st.seen[t]) {
        st.seen[t] = b.ev;
        const i = b.done[b.done.length - 1],
          m = v.marks[i];
        if (b.ok && m) burst(svg, 1, m.x, m.y, m.k);
        else {
          const x = v.me && v.me.t === t && me.move ? st.cur.x : b.x ?? 50,
            y = v.me && v.me.t === t && me.move ? st.cur.y : b.y ?? 50;
          burst(svg, 0, x, y);
        }
        if (!v.me || v.me.t === t) sfx(api, b.ok ? "ok" : "lose");
        side.classList.remove("hit", "miss");
        void side.offsetWidth;
        side.classList.add(b.ok ? "hit" : "miss");
      }
      cursor(el, t);
    });
    /* الطلب */
    let o = "";
    if (v.order) {
      const t = v.me ? v.me.t : -1;
      o = `<span>الطلب:</span>` + v.order.map((k, i) => {
        const done = t >= 0 && i < v.B[t].done.length,
          now = t >= 0 && i === v.B[t].done.length;
        return `<i class="${done ? "done" : now ? "now" : ""}">${icon(k)}</i>`;
      }).join("");
    }
    set(q("order"), o);
    let role = "";
    if (v.ph === "play" && v.me) {
      const t = v.me.t,
        need = v.order[v.B[t].done.length];
      role = me.pick && me.move ? (v.teams[t].length < 2 ? `🧰✂️ <b>اختر القالب وقص</b>${need ? " · المطلوب " + KNAME[need] : ""}` : "🧰✂️ زميلك منقطع: اختر القالب وقص") : me.pick ? `🧰 دورك: <b>اختر القالب</b>${need ? " · المطلوب " + KNAME[need] : ""}` : me.move ? `✂️ دورك: <b>حط القالب على رسمته وقص</b>${v.B[t].tool ? "" : " · انتظر زميلك يختار"}` : "👀 تشاهد";
    } else if (v.ph === "play") role = "👀 مشاهدة";
    else if (v.ph === "intro") role = v.teams[0].length < 2 ? "🧰✂️ اختر القالب وقص بالترتيب، وأول من يخلص يفوز" : `👥 كل فريق: واحد يختار القالب والثاني يقص`;
    else if (v.ph === "res") role = v.win < 0 ? "🤝 تعادل… تنعاد الجولة" : `🏆 الجولة لـ${TNAME[v.win]}`;
    set(q("role"), role);
    el.querySelector(".ck-live")?.classList.toggle("picking", !!(me.pick && !me.move));
    const tools = q("tools");
    if (tools) {
      const b = v.B && v.me ? v.B[v.me.t] : null;
      tools.hidden = !(v.ph === "play" && me.pick);
      tools.querySelectorAll(".ck-tool").forEach((x) => {
        x.classList.toggle("on", !!b && (st.tool || b.tool) === x.dataset.k);
        x.disabled = !open(st);
      });
      if (b && st.tool === b.tool) st.tool = null;
    }
    const cut = q("cut");
    if (cut) {
      cut.hidden = !(v.ph === "play" && me.move);
      cut.disabled = !open(st);
    }
    set(q("rd"), v.rd ? `الجولة ${Math.max(1, v.ph === "res" && v.win < 0 ? v.rd + 1 : v.rd)} · أول من يفوز بـ${WINS}` : "");
    const ov = q("ov");
    if (ov) {
      let h = "";
      if (v.ph === "final" && v.res) {
        const R = v.res;
        h = `<div class="ck-card"><h3>🏁 النتيجة</h3><p class="ck-win">${esc(R.why)}</p>${[0, 1].map((t) => `<div class="ck-row${R.win.includes(t) ? " win" : ""}" style="--tc:${COL[t]}"><b>${TNAME[t]}</b><span>${v.teams[t].map((p) => esc(p.nm)).join(" و")}</span><i>${R.wins[t]} 🍪${R.win.includes(t) ? " · +" + M$(R.share) : ""}</i></div>`).join("")}</div>`;
      }
      if (set(ov, h)) {
        ov.hidden = !h;
        if (h) sfx(api, v.me && v.res.win.includes(v.me.t) ? "win" : "fanfare");
      }
    }
  }
  /* القالب فوق اللوح: قالبي يتحرك محليًا فورًا */
  function cursor(el, t) {
    const st = el._st,
      v = st.v;
    const g = el.querySelector(`.ck-side[data-t="${t}"] [data-ck="cur"]`);
    if (!g || !v.B) return;
    const me = my(st),
      b = v.B[t],
      mine = v.me && v.me.t === t;
    const tool = mine && st.tool ? st.tool : b.tool;
    const x = mine && me.move ? st.cur.x : b.x,
      y = mine && me.move ? st.cur.y : b.y;
    const show = v.ph === "play" && x != null && (tool || (mine && me.move));
    g.style.display = show ? "" : "none";
    if (!show) return;
    const k = tool || "";
    if (g._k !== k) {
      g._k = k;
      g.innerHTML = k ? cutterSVG(k, t) : `<circle r="40" fill="none" stroke="#fff" stroke-width="6" stroke-dasharray="14 12"/><circle r="4" fill="#fff"/>`;
    }
    g.setAttribute("transform", at(x, y));
  }
  function loop(el) {
    const st = el._st,
      tok = st.tok;
    const fr = () => {
      if (st.tok !== tok || !el.isConnected) return;
      requestAnimationFrame(fr);
      const v = st.v,
        api = st.api,
        now = api.now(),
        ev = st.ev;
      const q = (k) => el.querySelector(`[data-ck="${k}"]`);
      const once = (k, f) => {
        if (!ev[k]) {
          ev[k] = 1;
          f();
        }
      };
      let time = "00:40",
        big = "",
        warn = false;
      if (v.ph === "intro") {
        const s = Math.ceil((v.t0 - now) / 1000);
        big = s > 0 ? String(s) : "";
        if (s > 0) once("c" + s, () => sfx(api, "count"));
      } else if (v.ph === "play") {
        const left = Math.max(0, v.E - (v.pause || now));
        time = "00:" + String(Math.min(40, Math.ceil(left / 1000))).padStart(2, "0");
        if (v.pause) big = `⏸ ننتظر اللاعب ${Math.max(0, Math.ceil((v.pause + v.pauseLen - now) / 1000))}`;
        else if (now < v.S) big = "📋 شوف الطلب";
        else {
          once("g" + v.play, () => {
            sfx(api, "go");
            paint(el);
          });
          warn = left <= 5000;
          const s = Math.ceil(left / 1000);
          if (warn && s > 0) once("t" + v.play + ":" + s, () => sfx(api, "tick"));
        }
        sendMove(el);
      } else if (v.ph === "res") {
        time = "00:00";
        big = v.win < 0 ? "🤝 تعادل" : "🏆 " + N.teamName(v.win);
        once("r" + v.play, () => sfx(api, v.me && v.win === v.me.t ? "win" : "reveal"));
      }
      const tm = q("time"),
        bg = q("big");
      if (tm) {
        if (tm.textContent !== time) tm.textContent = time;
        tm.classList.toggle("warn", warn);
      }
      if (bg) {
        bg.hidden = !big;
        if (bg.textContent !== big) bg.textContent = big;
        bg.classList.toggle("txt", big.length > 2);
        bg.classList.toggle("res", v.ph === "res");
      }
    };
    requestAnimationFrame(fr);
  }

  /* ---------------- التحكم ---------------- */
  function sendMove(el) {
    const st = el._st;
    if (!st.dirty || !open(st) || !my(st).move) return;
    const t = performance.now();
    if (t - (st.tSend || 0) < 130) return;
    st.tSend = t;
    st.dirty = 0;
    st.api.send("move", { x: st.cur.x, y: st.cur.y });
  }
  function moveTo(el, x, y) {
    const st = el._st;
    if (!open(st) || !my(st).move) return;
    const c = (n) => +Math.max(4, Math.min(96, n)).toFixed(1);
    st.cur = { x: c(x), y: c(y) };
    st.dirty = 1;
    cursor(el, st.v.me.t);
  }
  function doCut(el) {
    const st = el._st,
      me = my(st);
    if (!open(st) || !me.move) return;
    const t = performance.now();
    if (t - (st.tCut || 0) < 350 || st.api.now() < st.v.B[me.t].cool) return;
    st.tCut = t;
    st.dirty = 0;
    st.api.send("cut", { x: st.cur.x, y: st.cur.y });
  }
  function pickTool(el, k) {
    const st = el._st;
    if (!open(st) || !my(st).pick) return;
    st.tool = k;
    st.api.send("tool", { k });
    sfx(st.api, "pick");
    paint(el);
  }
  function bind(el) {
    if (el._ckB) return;
    el._ckB = 1;
    const st = el._st;
    el.addEventListener("click", (e) => {
      const b = e.target.closest(".ck-tool");
      if (b && !b.disabled) pickTool(el, b.dataset.k);
      const c = e.target.closest(".ck-cut");
      if (c && !c.disabled) doCut(el);
    });
    const mine = (e) => {
      if (!st.v || !st.v.me) return null;
      return e.target.closest(`.ck-side[data-t="${st.v.me.t}"] .ck-svg`);
    };
    let drag = null;
    el.addEventListener("pointerdown", (e) => {
      const s = mine(e);
      if (!s || !open(st) || !my(st).move) return;
      e.preventDefault();
      const r = s.getBoundingClientRect();
      if (e.pointerType === "mouse") {
        moveTo(el, ((e.clientX - r.left) / r.width) * 100, ((e.clientY - r.top) / r.height) * 100);
        doCut(el);
        return;
      }
      /* اللمس: سحب نسبي، عشان إصبعك ما يغطي القالب */
      drag = { id: e.pointerId, x: e.clientX, y: e.clientY, w: r.width };
      try {
        s.setPointerCapture(e.pointerId);
      } catch (x) {}
    });
    el.addEventListener("pointermove", (e) => {
      if (e.pointerType === "mouse") {
        const s = mine(e);
        if (!s) return;
        const r = s.getBoundingClientRect();
        moveTo(el, ((e.clientX - r.left) / r.width) * 100, ((e.clientY - r.top) / r.height) * 100);
      } else if (drag && e.pointerId === drag.id) {
        moveTo(el, st.cur.x + ((e.clientX - drag.x) / drag.w) * 100, st.cur.y + ((e.clientY - drag.y) / drag.w) * 100);
        drag.x = e.clientX;
        drag.y = e.clientY;
      }
    });
    const up = () => (drag = null);
    el.addEventListener("pointerup", up);
    el.addEventListener("pointercancel", up);
    const kd = (e) => {
      if (!el.isConnected) {
        document.removeEventListener("keydown", kd);
        return;
      }
      if (!st.v || st.v.ph !== "play" || /^(INPUT|TEXTAREA)$/.test(e.target.tagName)) return;
      const num = /^(?:Digit|Numpad)([1-4])$/.exec(e.code);
      if (num) return pickTool(el, KINDS[+num[1] - 1]);
      const d = { ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, -1], ArrowDown: [0, 1] }[e.code];
      if (d && my(st).move) {
        e.preventDefault();
        const k = e.shiftKey ? 5 : 1.6;
        moveTo(el, st.cur.x + d[0] * k, st.cur.y + d[1] * k);
      } else if ((e.code === "Space" || e.code === "Enter") && my(st).move) {
        e.preventDefault();
        doCut(el);
      }
    };
    document.addEventListener("keydown", kd);
  }
})();
