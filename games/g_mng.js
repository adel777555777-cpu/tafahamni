/* =====================================================================
   التجمّع (mng) — ساحة دائرية؛ كل جولة تنفتح غرف أعدادها محسوبة على قد الموجودين (والباقي يصير جدار).
   الغرفة ما تنجي إلا إذا داخلها العدد بالضبط وبابها مقفول بالزر (ينضغط مرة يقفل ومرة يفتح).
   والدفع مسموح بأي مكان، حتى داخل الغرف.
   · الهوست هو الحكم: التوقيت والعدد والأبواب والشخصيات الآلية والدفع والنتائج.
   · كل لاعب يحرّك نفسه محليًا ويرسل مكانه؛ والشخصيات الآلية خطوط سير زمنية يحسبها كل جهاز بنفسه.
   ===================================================================== */
(function () {
  "use strict";
  const N = window.NET;
  if (!N) return;
  const { esc, TC } = N;
  const TAU = Math.PI * 2;
  const GR = window.TFM_GRAB;
  const C = {
    ND: 10, R: 7, D: 2.3, W: 1.45, DW: 1.0, PR: 0.34,
    SPD: 4.5, AC: 26, DC: 32,
    INTRO: 5000, SPIN: [6000, 10000], RUSH: 12000, WARN: 2000, LOCK: 900, RES: 5500,
    HR: 1.45, HCD: 900, HD: 1.5, HTD: 2.4, HT: 0.22, STUN: 250, SAFE: 950,
    MISS: 0.18, NCD: 5000,
  };
  const NUMW = { 1: "كل واحد لحاله", 2: "اثنين", 3: "ثلاثة", 4: "أربعة", 5: "خمسة" };
  const RCOL = ["#ff4d5e", "#ff8a1e", "#ffd21f", "#9ade2a", "#22c55e", "#14c9c0", "#38b6ff", "#5a74ff", "#a855f7", "#ff5fb0"];
  const NPC_COL = ["#7d7896", "#a59dbb", "#625d7c", "#c0b8d2"];
  const rnd = () => Math.random();
  const num = (v) => (v = +v) === v && Math.abs(v) < 1e14;
  const r2 = (v) => +v.toFixed(2);

  /* ---------------- هندسة الساحة (مشتركة) ---------------- */
  const ang = (i) => (i / C.ND) * TAU;
  /* n = اتجاه الباب للخارج، t = على طول الباب */
  const axes = (i) => {
    const a = ang(i);
    return [Math.sin(a), -Math.cos(a), Math.cos(a), Math.sin(a)];
  };
  const toLocal = (i, x, z) => {
    const [nx, nz, tx, tz] = axes(i);
    return [x * tx + z * tz, x * nx + z * nz];
  };
  const toWorld = (i, u, v) => {
    const [nx, nz, tx, tz] = axes(i);
    return [u * tx + v * nx, u * tz + v * nz];
  };
  function roomOf(x, z) {
    for (let i = 0; i < C.ND; i++) {
      const [u, v] = toLocal(i, x, z);
      if (v > C.R && Math.abs(u) <= C.W) return i;
    }
    return -1;
  }
  /* من (px,pz) إلى (x,z): الجدران ما تنعبر، والدخول بس من باب مفتوح */
  function collide(px, pz, x, z, open) {
    const i = roomOf(px, pz),
      P = C.PR;
    if (i >= 0) {
      let [u, v] = toLocal(i, x, z);
      u = Math.max(-(C.W - P), Math.min(C.W - P, u));
      v = Math.min(C.R + C.D - P, v);
      /* الباب المقفول ما يطلع منه أحد */
      if (v < C.R + P && (!open.includes(i) || Math.abs(u) > C.DW - P * 0.6)) v = C.R + P;
      return toWorld(i, u, v);
    }
    const r = Math.hypot(x, z),
      m = C.R - P;
    if (r <= m) return [x, z];
    for (const j of open) {
      let [u, v] = toLocal(j, x, z);
      if (v > 0 && Math.abs(u) <= C.DW) {
        u = Math.max(-(C.DW - P * 0.6), Math.min(C.DW - P * 0.6, u));
        return toWorld(j, u, Math.min(v, C.R + C.D - P));
      }
    }
    return [(x / r) * m, (z / r) * m];
  }
  /* خط زمني [t,x,z,...] */
  function posAt(s, t) {
    let i = s.length - 1;
    while (i > 0 && s[i][0] > t) i--;
    const a = s[i],
      b = s[i + 1];
    if (!b || t <= a[0]) return [a[1], a[2]];
    const k = (t - a[0]) / Math.max(1, b[0] - a[0]);
    return [a[1] + (b[1] - a[1]) * k, a[2] + (b[2] - a[2]) * k];
  }
  const SIM = { C, RCOL, ang, axes, toLocal, toWorld, roomOf, collide, posAt };

  /* ---------------- الهوست ---------------- */
  const roster = (ctx) => N.SD().flatMap((t) => ctx.team(t).map((p) => ({ pid: p.pid, t, nm: p.name, av: p.av || "" })));
  const team = () => N.MODE.md !== "ind";
  const teamNm = (t) => N.teamName(t);

  function newGame(G) {
    Object.assign(G, { ph: "ready", gid: N.rid(6), pl: [], S: {}, npc: [], rd: 0, K: 0, open: [], cap: [], shut: {}, plan: [], pts: {}, sv: {}, er: {}, ev: [], evi: 0, res: null, final: null, applied: [], t0: 0, tS: 0, tE: 0 });
  }
  const event = (G, ctx, o) => {
    G.ev.push(Object.assign({ i: ++G.evi, t: Math.round(ctx.now()) }, o));
    if (G.ev.length > 8) G.ev.shift();
  };
  const ringSpot = (i, n, off) => {
    const a = off + (i / n) * TAU,
      r = i % 2 ? 2.4 : 4;
    return [r2(Math.cos(a) * r), r2(Math.sin(a) * r)];
  };
  function startSpin(G, ctx) {
    const now = ctx.now();
    G.rd++;
    G.ph = "spin";
    G.t0 = Math.round(now);
    G.tS = G.t0 + Math.round(C.SPIN[0] + rnd() * (C.SPIN[1] - C.SPIN[0]));
    G.tE = 0;
    G.K = 0;
    G.open = [];
    G.cap = [];
    G.shut = {};
    G.res = null;
    G.ev = [];
    const n = G.pl.length + G.npc.length,
      off = rnd() * TAU,
      spots = Array.from({ length: n }, (_, i) => ringSpot(i, n, off))
        .map((p) => [p, rnd()])
        .sort((a, b) => a[1] - b[1])
        .map((p) => p[0]);
    let k = 0;
    G.pl.forEach((p) => {
      const [x, z] = spots[k++];
      G.S[p.pid] = { s: [[G.t0, x, z, 0, 0]], hc: 0, imm: 0, kt: 0, st: 0 };
    });
    G.npc.forEach((b) => {
      let [x, z] = spots[k++];
      b.p = [[G.t0, x, z]];
      let t = G.t0 + 300 + rnd() * 600;
      b.p.push([Math.round(t), x, z]);
      while (t < G.tS) {
        const a = Math.atan2(z, x) + (0.4 + rnd() * 0.9) * (rnd() < 0.8 ? 1 : -1),
          r = 1.8 + rnd() * 4,
          nx = Math.cos(a) * r,
          nz = Math.sin(a) * r;
        t += (Math.hypot(nx - x, nz - z) / (1.4 + rnd())) * 1000;
        (x = nx), (z = nz);
        b.p.push([Math.round(t), r2(x), r2(z)]);
        if (rnd() < 0.4) b.p.push([Math.round((t += 300 + rnd() * 700)), r2(x), r2(z)]);
      }
      /* يوقف مكانه لحظة توقف الدوران */
      const [ex, ez] = posAt(b.p, G.tS);
      b.p = b.p.filter((q) => q[0] < G.tS).concat([[G.tS, r2(ex), r2(ez)]]);
      Object.assign(b, { tg: -1, hv: 0, hc: 0, imm: 0, st: 0 });
    });
  }
  const pick = (L) => L[Math.floor(rnd() * L.length)];
  const openList = (G) => G.open.filter((i) => !G.shut[i]);
  const shutList = (G) => G.open.filter((i) => G.shut[i]);
  /* أعداد الأبواب من عدد الموجودين نفسه (6 أشخاص = 4+1 أو 3+2 أو 4+2+1…):
     أغلب الجولات ينقص مكان أو مكانين، وأحيانًا أبواب أكثر من الناس فيتهاوشون مين يكمّل مين */
  function compose(T, last) {
    const r = rnd(),
      tempt = r > 0.62 && r < 0.88,
      S = r <= 0.62 ? T - (T >= 6 && rnd() < 0.35 ? 2 : 1) : tempt ? T - 1 : T,
      mx = Math.min(5, S),
      ones = T <= 8 ? 1 : 2;
    let L = null;
    for (let n = 0; n < 400; n++) {
      const a = [];
      let s = S;
      while (s > 0) {
        const k = 1 + Math.floor(rnd() * Math.min(mx, s));
        a.push(k);
        s -= k;
      }
      if (tempt) a.push(1 + Math.floor(rnd() * 2));
      if (a.length < (T <= 5 ? 1 : 2) || a.length > C.ND || a.filter((k) => k === 1).length > ones + (tempt ? 1 : 0)) continue;
      const key = a.slice().sort().join();
      L = a;
      if (key !== last) break;
    }
    return L || [Math.max(1, T - 1)];
  }
  function startRush(G, ctx) {
    const total = G.pl.length + G.npc.length;
    const all = Array.from({ length: C.ND }, (_, i) => [i, rnd()]).sort((a, b) => a[1] - b[1]).map((a) => a[0]);
    G.shut = {};
    G.due = {};
    if (G.md === "one") {
      /* عدد موحد: بس الأبواب المطابقة تشتغل */
      const ks = [1, 2, 3, 4, 5].filter((k) => k !== G.lastK && k < total && (k > 1 || total <= 8));
      const K = pick(ks);
      G.lastK = G.K = K;
      let n = Math.floor(total / K) - (total % K === 0 ? 1 : 0);
      n = Math.max(1, Math.min(C.ND, n));
      G.open = all.slice(0, n).sort((a, b) => a - b);
      G.cap = Array.from({ length: C.ND }, (_, i) => (G.open.includes(i) ? K : 0));
      G.plan = G.open.slice();
    } else {
      /* لكل غرفة عددها */
      G.K = 0;
      const L = compose(total, G.lastC);
      G.lastC = L.slice().sort().join();
      G.open = all.slice(0, L.length).sort((a, b) => a - b);
      G.cap = Array(C.ND).fill(0);
      all.slice(0, L.length).forEach((i, k) => (G.cap[i] = L[k]));
      G.plan = G.open.slice();
    }
    G.ph = "rush";
    const now = ctx.now();
    G.tS = Math.round(now);
    G.tE = G.tS + C.RUSH;
    G.since = {};
    G.aiAt = 0;
    G.npc.forEach((b) => {
      const [x, z] = posAt(b.p, now);
      b.p = [[G.tS, r2(x), r2(z)]];
      b.react = G.tS + 250 + rnd() * 1300;
      b.miss = rnd() < C.MISS;
      b.spd = 3.4 + rnd() * 0.8;
      b.tg = -1;
      b.hv = 0;
    });
    event(G, ctx, { k: "an", n: G.K });
  }
  /* خط سير شخصية آلية: تطلع من غرفتها (لو داخل وحدة) ثم لباب الهدف ثم لمكانها داخله */
  function route(b, now, room, spot) {
    const [x, z] = posAt(b.p, now),
      from = roomOf(x, z),
      pts = [];
    if (from >= 0 && from !== room) pts.push(toWorld(from, 0, C.R + 0.3), toWorld(from, 0, C.R - 0.7));
    if (room >= 0) {
      if (from !== room) pts.push(toWorld(room, 0, C.R - 0.7), toWorld(room, 0, C.R + 0.3));
    }
    pts.push(spot);
    let t = now,
      a = x,
      c = z;
    b.p = [[Math.round(now), r2(x), r2(z)]];
    pts.forEach(([px, pz]) => {
      t += (Math.hypot(px - a, pz - c) / (b.spd || 3.6)) * 1000;
      (a = px), (c = pz);
      b.p.push([Math.round(t), r2(px), r2(pz)]);
    });
  }
  const slot = (room, k) => toWorld(room, [-0.75, 0.75, 0, -0.75, 0.75, 0, -0.4][k % 7], C.R + [1.65, 1.65, 1.4, 0.8, 0.8, 1.9, 1.1][k % 7]);
  const humanPos = (G, pid, t) => posAt(G.S[pid].s, t);
  /* لاعب داخل الغرفة أو على بابها = نيته فيها */
  function intent(G, now) {
    const o = {};
    G.pl.forEach((p) => {
      const [x, z] = humanPos(G, p.pid, now);
      let i = roomOf(x, z);
      if (i < 0) i = G.open.find((j) => Math.hypot(...((d) => [x - d[0], z - d[1]])(toWorld(j, 0, C.R))) < 1.3);
      if (i != null && i >= 0) o[i] = (o[i] || 0) + 1;
    });
    return o;
  }
  function think(G, ctx) {
    const now = ctx.now();
    if (now < G.aiAt || now > G.tE - 500) return false;
    G.aiAt = now + 350;
    const H = intent(G, now),
      early = now - G.tS < 3500;
    let ch = doorsNpc(G, ctx);
    const asg = {};
    G.open.forEach((i) => (asg[i] = G.npc.filter((b) => b.tg === i).sort((a, b) => a.at - b.at)));
    /* الغرفة اللي صار فيها زيادة: آخر من جا يطلع */
    G.open.forEach((i) => {
      if (G.shut[i]) return;
      let over = asg[i].length + (H[i] || 0) - G.cap[i];
      for (let k = asg[i].length - 1; k >= 0 && over > 0; k--) {
        const b = asg[i][k];
        if (b.miss || now < b.st) continue;
        b.tg = -1;
        b.react = now + 150 + rnd() * 450;
        b.hv = 0;
        asg[i].splice(k, 1);
        over--;
      }
    });
    G.npc.forEach((b) => {
      if (b.tg >= 0 || now < b.react || now < b.st) return;
      const [x, z] = posAt(b.p, now),
        here = roomOf(x, z);
      let best = -1,
        bs = -1e9;
      if (here >= 0 && G.shut[here]) return; /* محبوس لين ينفتح الباب */
      if (b.miss) best = pick(openList(G).filter((i) => G.plan.includes(i))) ?? -1;
      else
        openList(G).forEach((i) => {
          if (!G.plan.includes(i) && !H[i] && !asg[i].length) return;
          const cap = early && !H[i] ? G.cap[i] - 1 : G.cap[i],
            need = cap - (H[i] || 0) - asg[i].length;
          if (need <= 0) return;
          const d = Math.hypot(...((s) => [x - s[0], z - s[1]])(toWorld(i, 0, C.R)));
          const sc = (H[i] ? 60 : 0) + asg[i].length * 8 - d * 3 + rnd() * 6;
          if (sc > bs) (bs = sc), (best = i);
        });
      if (best >= 0) {
        b.tg = best;
        b.at = now;
        asg[best].push(b);
        route(b, now, best, slot(best, asg[best].length - 1 + (b.miss ? 3 : 0)));
        ch = true;
      } else if (!b.hv || here >= 0) {
        b.hv = 1;
        const a = rnd() * TAU,
          r = 2 + rnd() * 3;
        route(b, now, -1, [Math.cos(a) * r, Math.sin(a) * r]);
        ch = true;
      }
    });
    return ch;
  }
  /* قفل وفتح باب غرفة: اللي برا ما عاد يقصدها */
  function setDoor(G, ctx, i, shut, who) {
    const now = ctx.now();
    if (shut) G.shut[i] = Math.round(now);
    else delete G.shut[i];
    if (shut)
      G.npc.forEach((b) => {
        const [x, z] = posAt(b.p, now);
        if (b.tg !== i || roomOf(x, z) === i) return;
        b.tg = -1;
        b.react = now + 150 + rnd() * 350;
        b.p = [[Math.round(now), r2(x), r2(z)]];
        b.hv = 0;
      });
    event(G, ctx, { k: "d", a: who, n: i, s: shut ? 1 : 0 });
  }
  /* الشخصيات الآلية تقفل لما يكتمل العدد، وتفتح لو انقفلت غلط وما فيه لاعب داخل */
  function doorsNpc(G, ctx) {
    const now = ctx.now(),
      inside = {},
      human = {};
    G.pl.forEach((p) => {
      const i = roomOf(...humanPos(G, p.pid, now));
      if (i >= 0) (human[i] = 1), (inside[i] = (inside[i] || 0) + 1);
    });
    const bots = {};
    G.npc.forEach((b) => {
      const i = roomOf(...posAt(b.p, now));
      if (i >= 0) (inside[i] = (inside[i] || 0) + 1), !b.miss && now >= b.st && (bots[i] = b.id);
    });
    let ch = false;
    G.open.forEach((i) => {
      const ok = (inside[i] || 0) === G.cap[i],
        want = !G.shut[i] ? ok : !ok && !human[i];
      if (!want || !bots[i]) return (G.due[i] = 0);
      if (!G.due[i]) G.due[i] = !G.shut[i] && human[i] ? Math.min(now + 3000, G.tE - 1400) : now + 500 + rnd() * 900;
      if (now >= G.due[i]) {
        G.due[i] = 0;
        setDoor(G, ctx, i, !G.shut[i], bots[i]);
        ch = true;
      }
    });
    return ch;
  }
  function door(G, who, d, ctx) {
    const now = ctx.now();
    if (G.ph !== "rush" || !G.S[who.pid] || !d || d.r !== G.rd || now >= G.tE) return 0;
    const i = roomOf(...humanPos(G, who.pid, now));
    if (i < 0 || !G.open.includes(i)) return 0;
    G.dt = G.dt || {};
    if (now - (G.dt[i] || 0) < 600) return 0;
    G.dt[i] = now;
    setDoor(G, ctx, i, !G.shut[i], who.pid);
    return true;
  }
  /* دفعة على شخصية آلية: ترتد وتتأخر لحظة ثم تعيد التفكير */
  function knockNpc(G, b, now, dx, dz, D) {
    const [x, z] = posAt(b.p, now),
      [ex, ez] = collide(x, z, x + dx * D, z + dz * D, openList(G));
    b.p = [
      [Math.round(now), r2(x), r2(z)],
      [Math.round(now + C.HT * 1000 + 40), r2(ex), r2(ez)],
      [Math.round(now + 600), r2(ex), r2(ez)],
    ];
    b.st = now + 600;
    b.tg = -1;
    b.hv = 0;
    b.react = now + 600;
  }
  function land(G, ctx, a, b, dx, dz, npcT, th, ct) {
    const now = ctx.now(),
      D = +((th ? C.HTD : C.HD) * (npcT ? 1 : GR.soft(G.S[b], now))).toFixed(2);
    let l = Math.hypot(dx, dz);
    if (l < 0.05) (dx = 1), (dz = 0), (l = 1);
    dx /= l;
    dz /= l;
    if (npcT) knockNpc(G, npcT, now, dx, dz, D);
    else {
      const S = G.S[b];
      S.kt = now + 900;
      S.st = now + C.STUN;
      S.nop = now + 380; /* الأفضلية للي ضغط أول */
    }
    event(G, ctx, { k: "h", a, b, dx: +dx.toFixed(3), dz: +dz.toFixed(3), D, th: th ? 1 : 0, ct: ct || 0 });
  }
  /* كل اللي ينمسكون: لاعبين وشخصيات آلية */
  const bodies = (G) => G.npc.reduce((o, b) => ((o[b.id] = b), o), Object.assign({}, G.S));
  function grabIt(G, who, d, ctx) {
    const now = ctx.now(),
      A = G.S[who.pid],
      M = bodies(G);
    if (!(G.ph === "rush" || G.ph === "spin") || !A || !d || d.r !== G.rd || (G.ph === "rush" && now >= G.tE) || now < A.st) return 0;
    const bn = G.npc.find((b) => b.id === d.to),
      B = bn || (d.to !== who.pid && G.S[d.to]);
    let l = 99;
    const [ax, az] = humanPos(G, who.pid, now);
    if (B) {
      const [bx, bz] = posAt(bn ? bn.p : B.s, now),
        ra = roomOf(ax, az),
        rb = roomOf(bx, bz);
      if (!(ra !== rb && ((ra >= 0 && G.shut[ra]) || (rb >= 0 && G.shut[rb])))) l = Math.hypot(bx - ax, bz - az);
      if (l < C.HR + 0.8 && bn && !GR.held(bn, now) && now >= (bn.gi || 0)) d.at = [bx, bz];
    }
    const cut = G.ph === "rush" ? G.tE - 1600 : now + 9e5, /* آخر الوقت ما فيه مسك: يلحق غرفته */
      r = GR.grab(M, who.pid, B && now < cut - 500 ? d.to : "", now, l);
    if (!r) return 0;
    if (r === 2) B.gu = Math.min(B.gu, Math.round(cut));
    if (r === 2 && bn) {
      /* الشخصية الآلية توقف مكانها لين تفلت */
      bn.p = [[Math.round(now), r2(d.at[0]), r2(d.at[1])]];
      bn.st = bn.react = bn.gu + 150;
      bn.tg = -1;
      bn.hv = 0;
    } else if (r === 2) B.kt = now + GR.C.HOLD + 400;
    event(G, ctx, { k: "g", a: who.pid, b: r === 2 ? d.to : 0, dg: r === 2 || bn ? 0 : GR.dgd(B, d.to, now) });
    return true;
  }
  function hit(G, who, d, ctx) {
    const now = ctx.now(),
      A = G.S[who.pid];
    if (!(G.ph === "rush" || G.ph === "spin") || !A || !d || d.r !== G.rd || (G.ph === "rush" && now >= G.tE)) return 0;
    const M = bodies(G),
      pv = GR.prey(M, who.pid, now);
    if (GR.held(A, now) || GR.early(M, pv, now) || (!pv && now - A.hc < C.HCD - 250) || now < A.st || now < (A.nop || 0)) return 0;
    if (pv) d.to = pv;
    const [ax, az] = humanPos(G, who.pid, now);
    A.hc = now;
    const bn = G.npc.find((b) => b.id === d.to),
      B = bn || (d.to !== who.pid && G.S[d.to]);
    if (!B) return event(G, ctx, { k: "w", a: who.pid }), true;
    const [bx, bz] = posAt(bn ? bn.p : B.s, now);
    /* ما تعبر الجدار: يا بنفس المكان، يا من باب مفتوح */
    const ra = roomOf(ax, az),
      rb = roomOf(bx, bz),
      wall = ra !== rb && ((ra >= 0 && G.shut[ra]) || (rb >= 0 && G.shut[rb]));
    if (wall || Math.hypot(bx - ax, bz - az) > C.HR + (pv ? 1.8 : 0.8) || (!pv && (GR.safe(B, now) || now < B.imm))) return event(G, ctx, { k: "w", a: who.pid, dg: wall ? 0 : GR.dgd(B, d.to, now) }), true;
    B.imm = now + C.SAFE;
    GR.free(M, d.to, now);
    if (GR.held(B, now)) B.gu = Math.round(now);
    land(G, ctx, who.pid, d.to, bx - ax, bz - az, bn, !!pv);
    return true;
  }
  function npcPush(G, ctx) {
    const now = ctx.now();
    if (now < (G.npAt || 0) || now > G.tE - 300 || now - G.tS < 2000) return false;
    G.npAt = now + 250;
    for (const b of G.npc) {
      if (now - b.hc < C.NCD || now < b.st || rnd() > 0.09) continue;
      const [x, z] = posAt(b.p, now);
      if (roomOf(x, z) >= 0) continue;
      for (const p of G.pl) {
        const S = G.S[p.pid],
          [px, pz] = humanPos(G, p.pid, now);
        if (now < S.imm || GR.safe(S, now) || roomOf(px, pz) >= 0 || Math.hypot(px - x, pz - z) > 1.1 || !ctx.online(p.pid)) continue;
        b.hc = now;
        S.imm = now + C.SAFE;
        land(G, ctx, b.id, p.pid, px - x, pz - z, null);
        return true;
      }
    }
    return false;
  }
  function counts(G, t) {
    const c = {};
    const at = (s) => {
      const i = roomOf(...posAt(s, t));
      if (i >= 0) c[i] = (c[i] || 0) + 1;
    };
    G.pl.forEach((p) => at(G.S[p.pid].s));
    G.npc.forEach((b) => at(b.p));
    return c;
  }
  function track(G, now) {
    const c = counts(G, now);
    G.open.forEach((i) => ((c[i] || 0) === G.cap[i] && G.shut[i] ? G.since[i] || (G.since[i] = now) : (G.since[i] = 0)));
  }
  function validate(G, ctx) {
    const c = counts(G, G.tE);
    const ok = G.open.filter((i) => (c[i] || 0) === G.cap[i] && G.shut[i]);
    let first = -1;
    ok.forEach((i) => (first < 0 || (G.since[i] || G.tE) < (G.since[first] || G.tE)) && (first = i));
    const out = {},
      why = {};
    G.pl.forEach((p) => {
      const i = roomOf(...humanPos(G, p.pid, G.tE));
      const win = ok.includes(i);
      out[p.pid] = win ? 100 + (i === first ? 50 : 0) : 0;
      why[p.pid] = win ? "" : i < 0 ? "برّا الغرف" : c[i] !== G.cap[i] ? `غرفتك فيها ${c[i]} والمطلوب ${G.cap[i]}` : "ما قفلتوا الباب";
      if (win) {
        G.pts[p.t] = (G.pts[p.t] || 0) + out[p.pid];
        G.sv[p.t] = (G.sv[p.t] || 0) + 1;
        if (i === first) G.er[p.t] = (G.er[p.t] || 0) + 1;
      }
    });
    G.res = { ok, first, cnt: c, out, why };
    G.ph = "res";
    G.resAt = ctx.now() + C.RES;
    ctx.log(`🚪 التجمّع · الجولة ${G.rd}: نجا ${G.pl.filter((p) => out[p.pid]).length} من ${G.pl.length}`, "sys");
  }
  const rank = (G, t) => (G.pts[t] || 0) * 1e4 + (G.sv[t] || 0) * 100 + (G.er[t] || 0);
  function finish(G, ctx) {
    const seats = [...new Set(G.pl.map((p) => p.t))];
    const F = seats.map((t) => ({ t, p: G.pts[t] || 0, s: G.sv[t] || 0, e: G.er[t] || 0 })).sort((a, b) => rank(G, b.t) - rank(G, a.t));
    /* تعادل تام على الصدارة: جولة فاصلة (ثلاث بالكثير) */
    if (F.length > 1 && rank(G, F[0].t) === rank(G, F[1].t) && G.rd < G.rn + 3) return startSpin(G, ctx);
    G.ph = "final";
    G.final = F;
    const top = rank(G, F[0].t);
    if (top > 0)
      seats
        .filter((t) => rank(G, t) === top)
        .forEach((t) => {
          if (ctx.add(t, 100, "التجمّع: الفائز", `mng:${G.gid}:${t}`)) G.applied.push([t, 100]);
        });
    ctx.log("🚪 التجمّع: انتهت اللعبة", "sys");
  }

  N.reg({
    id: "mng",
    title: "التجمّع",
    skin: "gx-fire",
    preload: () => load3d().catch(() => {}),
    fast: {
      a: { mv: 1 },
      get: (G, pid) => {
        const S = G.S && G.S[pid];
        return S && (G.ph === "spin" || G.ph === "rush") ? { p: pid, r: G.rd, s: S.s[S.s.length - 1] } : 0;
      },
      ap(v, q) {
        const p = v.rd === q.r && v.ps.find((x) => x.pid === q.p);
        if (p && p.s && q.s[0] > p.s[0]) p.s = q.s;
      },
    },
    how: "",
    defaults: () => ({ rn: 5, bots: "no", md: "per" }),
    setupHTML(o) {
      const S = (k, L, t, d) => `<div class="nx-opts"><b>${t}</b><div class="seg2">${L.map(([v, x]) => `<button type="button" data-nx="opt" data-k="${k}" data-v="${v}" aria-pressed="${String((o && o[k]) || d) === String(v)}">${x}</button>`).join("")}</div></div>`;
      return S("md", [["per", "لكل غرفة عدد"], ["one", "عدد موحّد"]], "العدد المطلوب", "per") + S("rn", [[3, "3"], [5, "5"], [7, "7"]], "عدد الجولات", 5) + S("bots", [["no", "اللاعبين بس"], [12, "كمّل 12"], [16, "كمّل 16"], [20, "كمّل 20"]], "شخصيات آلية بالساحة", "no");
    },
    check(ctx) {
      const R = roster(ctx);
      return R.length < 4 ? "تحتاج 4 لاعبين أو أكثر" : R.length > 6 ? "تنلعب حتى 6 لاعبين" : "";
    },
    live: (G) => G.pl.reduce((o, p) => ((o[p.t] = [G.pts[p.t] || 0, String(G.pts[p.t] || 0)]), o), {}),
    standing(G) {
      const o = {};
      G.pl.forEach((p) => (o[p.t] = rank(G, p.t)));
      return o;
    },
    init(ctx, o) {
      const G = { rn: [3, 5, 7].includes(+(o || {}).rn) ? +o.rn : 5, tot: [12, 16, 20].includes(+(o || {}).bots) ? +o.bots : 0, md: (o || {}).md === "one" ? "one" : "per" };
      newGame(G);
      return G;
    },
    view(G, who, ctx) {
      const list = G.ph === "ready" ? roster(ctx) : G.pl;
      const v = { ph: G.ph, gid: G.gid, rd: G.rd, RN: G.rn, t0: G.t0, tS: G.tS, tE: G.tE, K: G.K, md: G.md, open: G.open, cap: G.cap, shut: shutList(G), team: team() ? 1 : 0, ev: G.ev };
      v.ps = list.map((p) => {
        const S = G.S[p.pid],
          o = { pid: p.pid, t: p.t, nm: p.nm, av: p.av, pts: G.pts[p.t] || 0 };
        if (S) (o.s = S.s[S.s.length - 1]), GR.out(S, o, ctx.now());
        return o;
      });
      v.np = G.npc.map((b) => GR.out(b, { id: b.id, c: b.c, p: b.p }, ctx.now()));
      if (G.ph === "res" || G.ph === "final") v.res = G.res;
      if (G.ph === "final") v.final = G.final;
      if (who.role === "host") {
        v.status = list.map((p) => ({ pid: p.pid, sd: p.t, r: "", x: G.ph === "ready" ? "جاهز" : G.res && G.ph === "res" ? (G.res.out[p.pid] ? "نجا ✓" : "برّا") : "يلعب", ok: true, now: false }));
        v.ctl = G.ph === "ready" ? [{ c: "start", t: "▶ ابدأ التجمّع" }] : G.ph === "final" ? [{ c: "redo", t: "🔁 إعادة اللعبة", ghost: true }] : [];
      }
      return v;
    },
    act(G, who, a, d, ctx) {
      if (a === "hit") return hit(G, who, d, ctx);
      if (a === "grab") return grabIt(G, who, d, ctx);
      if (a === "dg") return GR.dodge(G.S, who.pid, ctx.now(), d);
      if (a === "esc") {
        const now = ctx.now(),
          r = GR.esc(G.S, who.pid, now, d && d.n),
          b = r === 3 && G.S[who.pid].gb;
        if (b && G.S[b]) {
          const p = humanPos(G, who.pid, now),
            q = humanPos(G, b, now);
          land(G, ctx, who.pid, b, q[0] - p[0], q[1] - p[1], null, false, 1);
        }
        return r ? true : 0;
      }
      if (a === "rel") return GR.free(bodies(G), who.pid, ctx.now()) ? true : 0;
      if (a === "door") return door(G, who, d, ctx);
      if (a !== "mv") return "";
      const S = G.S[who.pid];
      if (!S || !d || d.r !== G.rd || !(G.ph === "spin" || G.ph === "rush" || G.ph === "lock")) return 0;
      const now = ctx.now(),
        max = G.ph === "spin" ? now + 150 : Math.min(now + 150, G.tE);
      (Array.isArray(d.s) ? d.s.slice(-4) : []).forEach((q) => {
        if (!Array.isArray(q) || !q.every(num)) return;
        const l = S.s[S.s.length - 1];
        let [t, x, z, vx, vz] = q.map(Number);
        if (t <= l[0] || t > max) return;
        /* ما يتعدى أقصى مسافة ممكنة، وما يعبر جدار */
        const mx = ((C.SPD * 1.15 + (t < S.kt ? C.HTD / C.HT : 0)) * (t - l[0])) / 1000 + 0.15,
          dd = Math.hypot(x - l[1], z - l[2]);
        if (dd > mx) (x = l[1] + ((x - l[1]) * mx) / dd), (z = l[2] + ((z - l[2]) * mx) / dd);
        [x, z] = collide(l[1], l[2], x, z, G.ph === "spin" ? [] : openList(G));
        const cv = (w) => r2(Math.max(-12, Math.min(12, w || 0)));
        S.s.push([Math.round(t), +x.toFixed(3), +z.toFixed(3), cv(vx), cv(vz)]);
      });
      while (S.s.length > 24) S.s.shift();
      return 2;
    },
    ctl(G, c, d, ctx) {
      if (c === "start" && G.ph === "ready") {
        const R = roster(ctx);
        if (R.length < 4) return "تحتاج 4 لاعبين أو أكثر";
        G.pl = R.slice(0, 6);
        G.npc = Array.from({ length: Math.max(0, G.tot - G.pl.length) }, (_, i) => ({ id: "n" + i, c: i % NPC_COL.length, p: [[0, 0, 0]] }));
        G.npc.forEach((b, i) => (b.p = [[0, ...ringSpot(i, G.npc.length, 0)]]));
        G.ph = "intro";
        G.tS = Math.round(ctx.now()) + C.INTRO;
        ctx.log("🚪 التجمّع: بدأت", "sys");
        return true;
      }
      if (c === "redo" && G.ph === "final") {
        (G.applied || []).forEach(([t, p]) => ctx.add(t, -p, "إعادة التجمّع: سحب المكافأة"));
        newGame(G);
        return true;
      }
      return "";
    },
    tick(G, ctx) {
      const now = ctx.now();
      /* بعد إيقاف مؤقت أو نوم الهوست: نزحزح المواعيد بقدر الفراغ */
      const gap = now - (G.lt || now);
      G.lt = now;
      if (gap > 2500 && ["intro", "spin", "rush", "lock"].includes(G.ph)) {
        const g = Math.round(gap);
        ["t0", "tS", "tE", "lockAt", "aiAt", "npAt"].forEach((k) => G[k] && (G[k] += g));
        G.pl.forEach((p) => G.S[p.pid] && (G.S[p.pid].s.forEach((q) => (q[0] += g)), GR.shift(G.S[p.pid], g)));
        G.npc.forEach((b) => {
          b.p.forEach((q) => (q[0] += g));
          ["react", "st", "at"].forEach((k) => b[k] && (b[k] += g));
          GR.shift(b, g);
        });
        return true;
      }
      if (G.ph === "intro" && now >= G.tS) return startSpin(G, ctx), true;
      if (G.ph === "spin" && now >= G.tS) return startRush(G, ctx), true;
      if (G.ph === "rush") {
        if (now >= G.tE) {
          G.ph = "lock";
          G.lockAt = G.tE + C.LOCK;
          return true;
        }
        const a = think(G, ctx),
          b = npcPush(G, ctx);
        track(G, now);
        return a || b;
      }
      if (G.ph === "lock" && now >= G.lockAt) return validate(G, ctx), true;
      if (G.ph === "res" && now >= G.resAt) {
        if (G.rd < G.rn) startSpin(G, ctx);
        else finish(G, ctx);
        return true;
      }
      return false;
    },
    render(el, v, api) {
      const st = el._st || (el._st = { keys: {}, joy: [0, 0], npc: {}, fx: {} });
      st.v = v;
      st.api = api;
      if (!v || v.ph == null) {
        el.innerHTML = '<div class="frx"><p class="fr-muted">…</p></div>';
        return;
      }
      if (v.ph === "final") {
        if (st.key !== "final") {
          st.key = "final";
          drop(st);
          el.innerHTML = finalHTML(v);
          sfx(api, "fanfare");
        }
        return;
      }
      if (st.key !== "live") {
        st.key = "live";
        el.innerHTML = shell();
        bind(el);
        init3d(el);
      }
      const rk = v.gid + ":" + v.rd;
      if (st.rk !== rk) {
        st.rk = rk;
        const me = v.ps.find((p) => p.pid === api.me);
        st.loc = me && me.s ? { x: me.s[1], z: me.s[2], vx: 0, vz: 0, h: Math.atan2(-me.s[1], -me.s[2]), q: [], sent: 0, kx: 0, kz: 0, st: 0, hc: 0, hw: 0, pn: 0 } : null;
        st.yaw = st.loc ? st.loc.h : 0;
        st.evk = 0;
        st.fx = {};
        st.mv = {};
      }
      events(el);
      hud(el);
    },
  });

  /* ---------------- الواجهة ---------------- */
  const sfx = (api, k, a) => {
    try {
      api.sfx[k] && api.sfx[k](a);
    } catch (e) {}
  };
  function say(text) {
    try {
      if (!window.speechSynthesis || (window.TFH_SOUND && window.TFH_SOUND.muted && window.TFH_SOUND.muted())) return;
      const u = new SpeechSynthesisUtterance(text);
      u.lang = "ar-SA";
      u.rate = 1;
      speechSynthesis.cancel();
      speechSynthesis.speak(u);
    } catch (e) {}
  }
  const avI = (k) => (/^[a-z]+$/.test(k || "") ? `img/ui/av_${k}.webp` : "img/ui/av_blue.webp");
  const colOf = (v, p) => TC[p.t] || "#ffd25a";
  const IC = {
    lock: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M7 10V7a5 5 0 0 1 10 0v3" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round"/><rect x="4" y="10" width="16" height="11" rx="3" fill="currentColor"/></svg>',
    open: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M7 10V7a5 5 0 0 1 9.6-2" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round"/><rect x="4" y="10" width="16" height="11" rx="3" fill="currentColor"/></svg>',
    push: '<svg viewBox="0 0 24 24" aria-hidden="true" fill="currentColor"><path d="M8.2 12V4.6a1.4 1.4 0 0 1 2.8 0V10h.6V3.400a1.400 1.400 0 0 1 2.800 0V10h.6V4.800a1.400 1.400 0 0 1 2.800 0V11h.5V7.600a1.300 1.300 0 0 1 2.600 0V15a7 7 0 0 1-7 7h-1.500c-2.200 0-3.700-.9-4.900-2.700L3.600 14.600a1.500 1.500 0 0 1 2.400-1.800z"/></svg>',
    man: '<svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="6.500" r="4"/><path d="M4.500 21v-2.500a7.500 7.500 0 0 1 15 0V21z"/></svg>',
  };
  function shell() {
    return `<div class="frx ti mg${matchMedia("(pointer:coarse)").matches ? " is-touch" : ""}">
<div class="fr-stage" data-fr="stage"><canvas class="fr-cv" aria-label="ساحة التجمّع"></canvas><div class="mg-vig" data-fr="vig"></div>
<div class="fr-top"><div class="fr-chip" data-fr="rd"></div><div class="mg-clk" data-fr="clk" hidden><svg viewBox="0 0 100 100" aria-hidden="true"><circle cx="50" cy="50" r="44"/><circle cx="50" cy="50" r="44" class="p" pathLength="100"/></svg><b></b></div><div class="mg-ph" data-fr="ph" hidden></div></div>
<div class="fr-ros" data-fr="ros"></div>
<div class="fr-cd" data-fr="cd" aria-live="polite"></div><div class="fr-msg" data-fr="msg" aria-live="polite"></div><div class="fr-pop" data-fr="pop"></div>
<canvas class="mg-map" data-fr="map" width="340" height="340" aria-label="خريطة الأبواب"></canvas><div class="mg-hurt" data-fr="hurt"></div><div class="fr-jz" data-fr="jz"></div><div class="fr-joy" data-fr="joy"><i></i></div><button type="button" class="fr-hit" data-fr="hit" aria-label="ادفع"><span>${IC.push}</span><b>ادفع</b><kbd>E</kbd></button>${GR.html()}
<div class="mg-card" data-fr="card" hidden><div class="mg-ci"><b></b><span></span></div><p></p><button type="button" class="mg-door" data-fr="door"></button></div>
<div class="fr-load" data-fr="load"><i></i><b>جاري تجهيز الساحة…</b></div></div>
<p class="fr-help">المشي: <kbd>W</kbd><kbd>A</kbd><kbd>S</kbd><kbd>D</kbd> · الالتفات: اسحب بالماوس أو <kbd>←</kbd><kbd>→</kbd> · البوكس: <kbd>E</kbd> أو كليك يمين · المسك: <kbd>G</kbd> · التفادي: <kbd>C</kbd> · الباب: <kbd>Q</kbd></p></div>`;
  }
  function pop(el, x, c) {
    const p = el.querySelector('[data-fr="pop"]');
    if (!p) return;
    p.textContent = x;
    p.className = "fr-pop";
    void p.offsetWidth;
    p.className = "fr-pop on " + (c || "");
  }
  function big(el, x, c) {
    const p = el.querySelector('[data-fr="cd"]');
    if (!p) return;
    p.textContent = x;
    p.className = "fr-cd";
    void p.offsetWidth;
    p.className = "fr-cd on " + (c || "");
    clearTimeout(p._t);
    p._t = setTimeout(() => (p.className = "fr-cd"), c ? 1300 : 800);
  }
  function hud(el) {
    const st = el._st,
      v = st.v,
      api = st.api;
    const set = (k, h) => {
      const e = el.querySelector(`[data-fr="${k}"]`);
      if (e && e._h !== h) (e._h = h), (e.innerHTML = h);
      return e;
    };
    set("rd", v.rd > v.RN ? "جولة فاصلة" : `الجولة ${v.rd || 1} / ${v.RN}`);
    const res = v.res && v.ph === "res" ? v.res : null;
    set(
      "ros",
      v.ps.map((p) => `<div class="fr-pc${res && !res.out[p.pid] ? " out" : ""}${p.pid === api.me ? " me" : ""}" style="--tc:${colOf(v, p)}"><img src="${avI(p.av)}" alt=""><span><b>${esc(p.nm)}</b><small>${v.team ? esc(teamNm(p.t, 1)) : p.pts + " نقطة"}</small></span>${res ? `<em>${res.out[p.pid] ? "✅" : "❌"}</em>` : ""}</div>`).join(""),
    );
    const me = v.ps.find((p) => p.pid === api.me);
    let m = "";
    if (v.ph === "ready") m = "استعدوا…";
    else if (v.ph === "intro") m = `<strong>التجمّع</strong><div class="mg-how"><span><i>${IC.man}</i>ادخل غرفة</span><em></em><span><i class="n">3</i>كمّلوا عددها</span><em></em><span><i>${IC.lock}</i>اقفلوا الباب</span></div>`;
    
    else if (res) {
      const ok = me && res.out[me.pid],
        L = v.ps.slice().sort((a, b) => b.pts - a.pts);
      m = `<div class="mg-rh ${me ? (ok ? "ok" : "no") : ""}"><strong>${me ? (ok ? "نجوت!" : "طلعت برّا!") : "نهاية الجولة"}</strong><small>${me ? (ok ? (ok > 100 ? "أول غرفة مكتملة · +150" : "+100 نقطة") : esc(res.why[me.pid])) : `نجا ${v.ps.filter((p) => res.out[p.pid]).length} من ${v.ps.length}`}</small></div><ul class="mg-rl">${L.map((p) => `<li class="${res.out[p.pid] ? "ok" : "no"}${p.pid === api.me ? " me" : ""}" style="--tc:${colOf(v, p)}"><img src="${avI(p.av)}" alt=""><b>${esc(p.nm)}</b><i>${res.out[p.pid] ? "+" + res.out[p.pid] : "✕"}</i><em>${p.pts}</em></li>`).join("")}</ul>`;
      if (st.rs !== v.gid + v.rd) {
        st.rs = v.gid + v.rd;
        sfx(api, me && res.out[me.pid] ? "win" : "reveal");
      }
    }
    const M = set("msg", m);
    M.hidden = !m;
    M.classList.toggle("mg-res", !!res);
    M.classList.toggle("mg-int", v.ph === "intro");
    el.querySelector(".frx").classList.toggle("playing", !!me && (v.ph === "spin" || v.ph === "rush"));
  }
  function finalHTML(v) {
    const F = v.final || [],
      w = F[0],
      avs = (t) => v.ps.filter((p) => p.t === t).map((p) => `<img src="${avI(p.av)}" alt="">`).join("");
    return `<div class="mg-fin"><div class="mg-fw" style="--tc:${w ? colOf(v, w) : "#ffd25a"}"><i>👑</i><span>${w ? avs(w.t) : ""}</span><h2>${w ? esc(teamNm(w.t)) : ""}</h2><p>ملك التجمّع</p></div><ol>${F.map((r, i) => `<li class="${i ? "" : "win"}" style="--tc:${colOf(v, r)};--i:${i}"><b class="k">${i + 1}</b><span class="a">${avs(r.t)}</span><b class="n">${esc(teamNm(r.t))}</b><span class="s"><i>${IC.lock}</i>نجا ${r.s}</span><span class="s"><i>⚡</i>أول غرفة ${r.e}</span><em>${r.p}</em></li>`).join("")}</ol></div>`;
  }

  /* ---------------- التشغيل ---------------- */
  const loadScript = (u) =>
    (loadScript.m = loadScript.m || {})[u] ||
    (loadScript.m[u] = new Promise((ok, no) => {
      const s = document.createElement("script");
      s.src = u;
      s.onload = ok;
      s.onerror = () => {
        delete loadScript.m[u];
        no(new Error(u));
      };
      document.head.appendChild(s);
    }));
  async function load3d() {
    const b = "?v=" + (window.TFM_BUILD || "1");
    if (!window.THREE) await loadScript("js/vendor/three.min.js?v=158").catch(() => loadScript("https://cdn.jsdelivr.net/npm/three@0.158.0/build/three.min.js"));
    if (!window.LaserArena3D) await loadScript("js/lzr3d.js" + b);
    if (!window.TFM_CHAR) await loadScript("js/char3d.js" + b);
    if (!window.TFM_CINE) await loadScript("js/cine3d.js" + b);
    if (!window.MNG3D) await loadScript("js/mng3d.js" + b);
  }
  function drop(st) {
    st.tok = (st.tok || 0) + 1;
    try {
      st.g3 && st.g3.dispose();
    } catch (e) {}
    st.g3 = null;
  }
  async function init3d(el) {
    const st = el._st,
      tok = (st.tok = (st.tok || 0) + 1),
      ld = el.querySelector('[data-fr="load"]');
    try {
      await load3d();
      if (st.tok !== tok || !el.isConnected) return;
      st.g3 = window.MNG3D.create(window.THREE, el.querySelector(".fr-cv"), SIM);
      ld.hidden = true;
    } catch (e) {
      console.warn("mng3d", e);
      ld.innerHTML = "<b>⚠️ جهازك ما يدعم الرسم ثلاثي الأبعاد (WebGL)</b>";
    }
    let last = performance.now();
    const step = (t) => {
      if (st.tok !== tok) return;
      if (!el.isConnected) return drop(st);
      requestAnimationFrame(step);
      const dt = Math.min(0.1, (t - last) / 1000);
      last = t;
      frame(el, dt);
    };
    requestAnimationFrame(step);
  }
  const nmOf = (v, pid) => esc((v.ps.find((p) => p.pid === pid) || {}).nm || "");
  function events(el) {
    const st = el._st,
      v = st.v,
      api = st.api,
      L = st.loc,
      now = api.now(),
      me = api.me;
    (v.ev || []).forEach((e) => {
      if (e.i <= st.evk) return;
      st.evk = e.i;
      if (now - e.t > 2000) return;
      if (e.k === "an") {
        sfx(api, "suspense");
        say(e.n === 1 ? NUMW[1] : e.n ? "تجمَّعوا، " + NUMW[e.n] : "تجمَّعوا، واقفلوا الأبواب");
        big(el, e.n === 1 ? "كل واحد لحاله!" : e.n ? `تجمّعوا ${e.n}!` : "تجمّعوا!", "go");
        return;
      }
      if (e.k === "d") {
        sfx(api, e.s ? "tileFall" : "whoosh");
        if (L && roomOf(L.x, L.z) === e.n) pop(el, e.s ? "🔒 انقفل باب غرفتك" : "🔓 انفتح باب غرفتك", e.s ? "near" : "bad");
        return;
      }
      const A = (st.fx[e.a] = st.fx[e.a] || {});
      if (e.k === "g") {
        if (e.a !== me) A.gn = now;
        if (!e.b) return;
        if (e.a === me && L) (L.gw = GR.C.CD), (L.gc = e.t + L.gw);
        TFM_SHOVE.show(el, api, v, e.a, e.b, "g");
        if (e.b === me && L) (L.kx = L.kz = 0), pop(el, `✊ ${nmOf(v, e.a)} مسكك! قاوم: اضغط بسرعة`, "bad");
        else if (e.a === me) pop(el, "✊ مسكته! ارمِه", "near");
        return;
      }
      if (e.a !== me) A.pn = now - 60;
      if (e.k !== "h") return;
      const B = (st.fx[e.b] = st.fx[e.b] || {});
      B.ht = now + 40;
      B.hm = e.th;
      B.hx = e.dx;
      B.hz = e.dz;
      GR.broke(e, me, L, now, (t, k) => pop(el, t, k));
      TFM_SHOVE.show(el, api, v, e.a, e.b, "h");
      if (e.b === me && L) {
        const h = el.querySelector('[data-fr="hurt"]');
        h.className = "mg-hurt";
        void h.offsetWidth;
        h.className = "mg-hurt on";
        L.kx = (e.dx * (e.D || C.HD)) / C.HT;
        L.kz = (e.dz * (e.D || C.HD)) / C.HT;
        L.st = now + C.STUN;
        try {
          navigator.vibrate && navigator.vibrate(60);
        } catch (_) {}
      }
    });
  }
  /* أقرب شخص حولي (اللي قدامي أولى)، وما يعبر الجدار */
  function aim(st, R) {
    const L = st.loc;
    if (!L) return null;
    const shut = st.v.shut || [],
      ra = roomOf(L.x, L.z);
    let b = null,
      bs = 9;
    (st.P || []).forEach((o) => {
      if (o.me) return;
      const rb = roomOf(o.x, o.z);
      if (ra !== rb && (shut.includes(ra) || shut.includes(rb))) return;
      const dx = o.x - L.x,
        dz = o.z - L.z,
        d = Math.hypot(dx, dz);
      if (d > (R || C.HR)) return;
      const f = (dx * Math.sin(L.h) + dz * Math.cos(L.h)) / (d || 1),
        sc = d + (1 - f) * 0.5;
      if (sc < bs) (bs = sc), (b = { id: o.id, h: Math.atan2(dx, dz) });
    });
    return b;
  }
  const canHit = (v, now) => v.ph === "spin" || (v.ph === "rush" && now < v.tE);
  function doHit(el) {
    const st = el._st,
      L = st.loc,
      v = st.v,
      now = st.api.now();
    if (!canHit(v, now) || !L) return;
    const H = GR.me(v, st.api.me, now);
    if (H.by) return GR.wiggle(L, st.api, v.rd);
    if (!H.prey && (now < L.hc || now < L.st)) return;
    const pq = H.prey && (st.P || []).find((o) => o.id === H.prey),
      T = pq ? { id: pq.id, h: Math.atan2(pq.x - L.x, pq.z - L.z) } : aim(st);
    L.pn = now;
    L.hw = C.HCD;
    L.hc = now + L.hw;
    if (T) L.h = T.h;
    st.api.send("hit", { r: v.rd, to: T ? T.id : 0, t: Math.round(now) });
  }
  /* au: إعادة محاولة والزر مضغوط (بدون صوت ولا حركة لو ما فيه أحد) */
  function doGrab(el, au) {
    const st = el._st,
      L = st.loc,
      v = st.v,
      now = st.api.now();
    if (!canHit(v, now) || !L) return;
    const H = GR.me(v, st.api.me, now);
    if (au && (H.by || H.prey)) return;
    if (H.by) return GR.wiggle(L, st.api, v.rd);
    if (H.prey) return st.api.send("rel", { r: v.rd });
    if (now < (L.gc || 0) || now < L.st) return;
    const T = aim(st, GR.C.R);
    if (au && !T) return;
    L.gn = now;
    L.gw = GR.C.MISS; /* التبريد الكامل بس لما الهوست يأكد المسكة */
    L.gc = now + L.gw;
    if (T) L.h = T.h;
    sfx(st.api, "swing");
    st.api.send("grab", { r: v.rd, to: T ? T.id : 0, t: Math.round(now) });
  }
  function doDoor(el) {
    const st = el._st,
      L = st.loc,
      v = st.v,
      now = st.api.now();
    if (v.ph !== "rush" || !L || now >= v.tE || now < (L.dc || 0)) return;
    const i = roomOf(L.x, L.z);
    if (i < 0 || !v.open.includes(i)) return;
    L.dc = now + 700;
    sfx(st.api, "count");
    /* نرسل مكاني أول عشان الهوست يشوفني داخل */
    st.api.send("mv", { r: v.rd, s: L.q });
    st.api.send("door", { r: v.rd });
  }
  function frame(el, dt) {
    GR.C.D = 0.8; /* بُعد الممسوك حسب مقاس الشخصية */
    const st = el._st,
      v = st.v,
      api = st.api,
      L = st.loc;
    const now = api.now();
    const rush = v.ph === "rush" && now < v.tE,
      move = v.ph === "spin" || rush,
      open = v.ph === "spin" || v.ph === "intro" || v.ph === "ready" ? [] : v.open.filter((i) => !v.shut.includes(i));
    /* المؤقت الدائري ولوحة المرحلة */
    const lf = (v.tE - now) / 1000,
      hot = rush && lf * 1000 < C.WARN + 1000,
      ck = el.querySelector('[data-fr="clk"]'),
      phE = el.querySelector('[data-fr="ph"]');
    ck.hidden = !rush;
    if (rush) {
      const n = String(Math.max(0, Math.ceil(lf)));
      if (ck.lastElementChild.textContent !== n) ck.lastElementChild.textContent = n;
      ck.querySelector(".p").style.strokeDashoffset = (100 - Math.max(0, lf / (C.RUSH / 1000)) * 100).toFixed(1);
      ck.classList.toggle("hot", hot);
    }
    const pt = v.ph === "spin" ? "استعدوا…" : v.ph === "lock" ? "انتهى الوقت!" : v.K && rush ? "العدد " + v.K : "";
    phE.hidden = !pt;
    if (phE.textContent !== pt) phE.textContent = pt;
    const sec = rush ? Math.ceil(lf) : 0;
    if (sec && sec <= 3 && st.sec !== sec) sfx(api, "count"), (!L || roomOf(L.x, L.z) < 0) && big(el, String(sec)); /* داخل الغرفة: العد بالساعة بس عشان ما يغطي زر الباب */
    st.sec = sec;
    if (v.ph === "spin" && now - (st.spk || 0) > 650) (st.spk = now), sfx(api, "tick");
    if (st.ph !== v.ph) {
      if (v.ph === "lock") sfx(api, "tileFall");
      st.ph = v.ph;
    }
    /* حركتي */
    if (L && move) {
      const K = st.keys;
      st.yaw += ((K.l ? 1 : 0) - (K.r ? 1 : 0)) * 2.6 * dt;
      /* المشي بالنسبة لاتجاه النظر */
      let sx = st.joy[0] + (K.d ? 1 : 0) - (K.a ? 1 : 0),
        fw = (K.w ? 1 : 0) - (K.s ? 1 : 0) - st.joy[1];
      const m = Math.hypot(sx, fw);
      if (m > 1) (sx /= m), (fw /= m);
      const sn = Math.sin(st.yaw),
        cs = Math.cos(st.yaw);
      let mx = fw * sn - sx * cs,
        mz = fw * cs + sx * sn;
      /* ممسوك: ما يمشي. ماسك لاعب: يمشي ببطء ويسحبه. ماسك شخصية آلية: يثبت مكانه */
      const H = GR.me(v, api.me, now),
        SP = C.SPD * (H.prey ? (v.ps.some((p) => p.pid === H.prey) ? GR.C.SPD : 0) : 1);
      if (now < L.st || H.by) mx = mz = 0;
      const gx = mx * SP - L.vx,
        gz = mz * SP - L.vz,
        gd = Math.hypot(gx, gz),
        acc = (m > 0.05 ? C.AC : C.DC) * dt;
      if (gd > 1e-4) {
        const q = Math.min(1, acc / gd);
        L.vx += gx * q;
        L.vz += gz * q;
      }
      const px = L.x,
        pz = L.z,
        kd = Math.exp(-dt / C.HT);
      let ax = L.vx * dt + L.kx * C.HT * (1 - kd),
        az = L.vz * dt + L.kz * C.HT * (1 - kd);
      L.kx *= kd;
      L.kz *= kd;
      /* الأجسام ما تتداخل */
      (st.P || []).forEach((o) => {
        if (o.me || o.id === H.by || o.id === H.prey) return;
        const ox = L.x - o.x,
          oz = L.z - o.z,
          d = Math.hypot(ox, oz);
        if (d < 2 * C.PR && d > 0.01) (ax += (ox / d) * (2 * C.PR - d) * Math.min(1, dt * 7)), (az += (oz / d) * (2 * C.PR - d) * Math.min(1, dt * 7));
      });
      if (H.by) ([ax, az] = GR.drag(L, st.P, H.by, dt)), (L.vx = L.vz = L.kx = L.kz = 0);
      [L.x, L.z] = collide(px, pz, px + ax, pz + az, open);
      const rvx = (L.x - px) / Math.max(dt, 1e-3),
        rvz = (L.z - pz) / Math.max(dt, 1e-3);
      if (m > 0.1 && now - L.pn > 260 && !H.by && !H.prey) L.h = Math.atan2(mx, mz);
      const pn = performance.now(),
        mvg = Math.hypot(rvx, rvz) > 0.05,
        last = v.ph === "rush" && v.tE - now < 120 && !L.fin;
      if (last || pn - L.sent > (Math.hypot(L.kx, L.kz) > 0.5 ? 45 : mvg || L.mvg ? (api.ms ? api.ms() : 100) : 250)) {
        L.sent = pn;
        L.mvg = mvg;
        L.fin = last;
        L.q.push([Math.round(now), +L.x.toFixed(3), +L.z.toFixed(3), +rvx.toFixed(2), +rvz.toFixed(2)]);
        L.q = L.q.slice(-3);
        const M = { r: v.rd, s: L.q };
        if (api.fast) api.fast("mv", M);
        if (!api.fast || last) api.send("mv", M);
      }
    }
    if (L) {
      if (!move) st.yaw += ((st.keys.l ? 1 : 0) - (st.keys.r ? 1 : 0)) * 2.6 * dt;
    }
    el._dg = () => {
      const s = el._st,
        l = s.loc,
        K = s.keys,
        sx = s.joy[0] + (K.d ? 1 : 0) - (K.a ? 1 : 0),
        fw = -s.joy[1] + (K.w ? 1 : 0) - (K.s ? 1 : 0),
        sn = Math.sin(s.yaw),
        cs = Math.cos(s.yaw);
      GR.evade(s, {
        ok: canHit(s.v, s.api.now()),
        dir: [fw * sn - sx * cs, fw * cs + sx * sn],
        go(x, z) {
          l.kx = (x * C.HD) / C.HT;
          l.kz = (z * C.HD) / C.HT;
          l.st = 0;
        },
      });
    };
    if (L) GR.button(el, L, GR.me(v, api.me, now), now, canHit(v, now) && !!aim(st, GR.C.R), canHit(v, now));
    /* زر الدفع */
    const hb = el.querySelector('[data-fr="hit"]');
    if (hb && L) {
      const k = L.hw ? Math.max(0, Math.min(1, (L.hc - now) / L.hw)) : 0,
        q = Math.round(k * 40);
      if (hb._q !== q) (hb._q = q), hb.style.setProperty("--cd", q * 9 + "deg"), hb.classList.toggle("wait", q > 0);
      const on = canHit(v, now) && !q && !!aim(st);
      if (hb._o !== on) (hb._o = on), hb.classList.toggle("near", on);
      const off = !canHit(v, now);
      if (hb._f !== off) (hb._f = off), hb.classList.toggle("off", off);
    }
    /* كل الشخصيات */
    const res = v.ph === "res" ? v.res : null;
    const extra = (id) => {
      const F = st.fx[id] || {};
      return { pn: (now - (F.pn || 0)) / 1000, gn: (now - (F.gn || 0)) / 1000, ht: (now - (F.ht || 0)) / 1000, hx: F.hx, hz: F.hz };
    };
    const verdict = (x, z) => (res ? (res.ok.includes(roomOf(x, z)) ? 1 : -1) : 0);
    const P = v.ps.map((p) => {
      const o = Object.assign({ id: p.pid, nm: p.nm, col: colOf(v, p), me: p.pid === api.me, human: 1 }, extra(p.pid));
      if (o.me && L) {
        Object.assign(o, { x: L.x, z: L.z, h: L.h, yaw: st.yaw, pn: (now - L.pn) / 1000, gn: (now - (L.gn || 0)) / 1000 });
      } else if (p.s) {
        const m = window.TFM_MV.at((st.mv = st.mv || {}), p.pid, p.s, now, { ex: 0.25 });
        [o.x, o.z] = move ? collide(p.s[1], p.s[2], m[0], m[1], open) : [p.s[1], p.s[2]];
        o.sm = 1;
        if (Math.hypot(m[2], m[3]) > 0.3) o.h = Math.atan2(m[2], m[3]);
      } else {
        const i = v.ps.indexOf(p);
        o.x = -2 + i * 1.1;
        o.z = 3;
      }
      o.v = res ? (res.out[p.pid] ? 1 : -1) : 0;
      return o;
    });
    (v.np || []).forEach((b) => {
      const tn = v.ph === "lock" || v.ph === "res" ? v.tE : now,
        [x, z] = posAt(b.p, tn),
        [x1, z1] = posAt(b.p, tn + 120);
      const o = Object.assign({ id: b.id, col: NPC_COL[b.c], x, z }, extra(b.id));
      if (Math.hypot(x1 - x, z1 - z) > 0.05 && !(o.ht >= 0 && o.ht < 0.6)) o.h = Math.atan2(x1 - x, z1 - z);
      o.v = verdict(x, z);
      P.push(o);
    });
    GR.pose(v, P, now);
    st.P = P;
    const cnt = {};
    P.forEach((o) => {
      const i = roomOf(o.x, o.z);
      if (i >= 0) cnt[i] = (cnt[i] || 0) + 1;
    });
    card(el, L, rush, cnt, hot);
    const known = v.ph === "rush" || v.ph === "lock" || v.ph === "res";
    const doors = Array.from({ length: C.ND }, (_, i) => {
      const isO = known && v.open.includes(i),
        sh = isO && v.shut.includes(i);
      return {
        num: !known ? "?" : v.cap[i] || "",
        open: rush && isO && !sh,
        shut: sh,
        st: !known ? "idle" : !isO ? "closed" : res ? (res.ok.includes(i) ? "win" : "lose") : "open",
        cnt: isO ? (res ? res.cnt[i] || 0 : cnt[i] || 0) : -1,
      };
    });
    if (st.g3) st.g3.update({ dt, now, P, doors, intro: v.ph === "intro" || v.ph === "ready", spin: v.ph === "spin", warn: rush && lf * 1000 < C.WARN });
    minimap(el, L, P, doors);
  }
  /* بطاقة الغرفة: كم داخل، كم ناقص، وزر القفل */
  function card(el, L, rush, cnt, hot) {
    const st = el._st,
      v = st.v,
      c = el.querySelector('[data-fr="card"]'),
      vg = el.querySelector('[data-fr="vig"]');
    if (!c) return;
    const i = L && rush ? roomOf(L.x, L.z) : -1,
      show = i >= 0 && v.open.includes(i),
      need = show ? v.cap[i] : 0,
      n = show ? cnt[i] || 0 : 0,
      shut = show && v.shut.includes(i),
      safe = shut && n === need;
    vg.className = "mg-vig" + (safe ? " safe" : L && hot ? " hot" : "");
    if (c.hidden === show) c.hidden = !show;
    const key = show ? [i, n, need, shut].join() : "";
    if (c._k === key) return;
    c._k = key;
    if (!show) return;
    c.style.setProperty("--rc", RCOL[i]);
    c.className = "mg-card" + (safe ? " safe" : n === need ? " full" : n > need ? " over" : "");
    c.querySelector(".mg-ci b").textContent = need;
    c.querySelector(".mg-ci span").innerHTML = Array.from({ length: Math.max(need, n) }, (_, k) => `<i class="${k < n ? "on" : ""}${k >= need ? " x" : ""}">${IC.man}</i>`).join("");
    c.querySelector("p").textContent = safe ? "أنتم بأمان ✓" : n === need ? "اكتمل العدد! اقفل الباب" : n > need ? (n - need === 1 ? "فيه واحد زايد، ادفعه!" : `فيه ${n - need} زايدين!`) : (need - n === 1 ? "ناقصكم واحد" : need - n === 2 ? "ناقصكم اثنين" : `ناقصكم ${need - n}`) + (shut ? " · افتح الباب" : "");
    const b = c.querySelector('[data-fr="door"]');
    b.innerHTML = `${shut ? IC.open : IC.lock}<span>${shut ? "افتح" : "اقفل"}</span><kbd>Q</kbd>`;
    b.classList.toggle("on", shut);
    b.classList.toggle("go", !shut && n === need);
  }
  /* خريطة: فوق = اتجاه نظرك. كل غرفة قطاع بلونها وعددها، ويتعبّى لما يدخلون */
  function minimap(el, L, P, doors) {
    const c = el.querySelector('[data-fr="map"]');
    if (!c) return;
    const on = !!L && el._st.v.ph !== "intro";
    c.hidden = !on;
    if (!on) return;
    const x = c.getContext("2d"),
      S = c.width,
      H = S / 2,
      r1 = H - 5,
      r0 = H * 0.64,
      k = (r0 - 6) / C.R,
      h = el._st.yaw,
      half = Math.PI / C.ND - 0.035;
    x.setTransform(1, 0, 0, 1, 0, 0);
    x.clearRect(0, 0, S, S);
    x.translate(H, H);
    x.fillStyle = "rgba(10,7,22,.86)";
    x.beginPath();
    x.arc(0, 0, H - 1, 0, TAU);
    x.fill();
    x.rotate(h + Math.PI);
    const mine = roomOf(L.x, L.z);
    doors.forEach((d, i) => {
      const a = ang(i) - Math.PI / 2,
        need = +d.num,
        off = d.st === "closed" || d.st === "idle",
        full = d.cnt === need && d.shut,
        arc = (p, q) => {
          x.beginPath();
          x.arc(0, 0, q, a - half, a + half);
          x.arc(0, 0, p, a + half, a - half, true);
          x.closePath();
        };
      arc(r0, r1);
      x.globalAlpha = d.st === "idle" ? 0.4 : off ? 0.1 : 0.3;
      x.fillStyle = off ? "#8d84b5" : d.st === "win" || full ? "#22c55e" : d.st === "lose" ? "#ff3044" : RCOL[i];
      x.fill();
      if (!off && d.cnt > 0) {
        /* تعبئة بقدر اللي داخل */
        arc(r0, r0 + (r1 - r0) * Math.min(1, d.cnt / need));
        x.globalAlpha = 0.95;
        x.fillStyle = d.st === "win" || full ? "#22c55e" : d.st === "lose" || d.cnt > need ? "#e5273c" : RCOL[i];
        x.fill();
      }
      x.globalAlpha = 1;
      if (i === mine) arc(r0 - 2, r1 + 2), (x.lineWidth = 5), (x.strokeStyle = "#fff"), x.stroke();
    });
    x.lineWidth = 3;
    x.strokeStyle = "#e9b45c";
    [r0 - 3, H - 2].forEach((r) => (x.beginPath(), x.arc(0, 0, r, 0, TAU), x.stroke()));
    P.forEach((o) => {
      if (o.me || roomOf(o.x, o.z) >= 0) return;
      x.fillStyle = o.col;
      x.beginPath();
      x.arc(o.x * k, o.z * k, o.human ? 10 : 5, 0, TAU);
      x.fill();
      if (o.human) (x.lineWidth = 2.5), (x.strokeStyle = "#fff"), x.stroke();
    });
    /* الأرقام معدولة دايمًا */
    x.font = "900 40px Tajawal,sans-serif";
    x.textAlign = "center";
    x.textBaseline = "middle";
    doors.forEach((d, i) => {
      if (d.st === "closed" || d.st === "idle") return;
      const a = ang(i) - Math.PI / 2,
        q = (r0 + r1) / 2;
      x.save();
      x.translate(Math.cos(a) * q, Math.sin(a) * q);
      x.rotate(-(h + Math.PI));
      x.fillStyle = "#fff";
      x.lineWidth = 8;
      x.strokeStyle = "rgba(6,4,14,.85)";
      const tx = d.st === "win" ? "✓" : d.shut && d.cnt === +d.num ? "🔒" : String(d.num);
      if (tx === "🔒") x.font = "28px sans-serif";
      else x.strokeText(tx, 0, 3);
      x.fillText(tx, 0, 3);
      x.restore();
    });
    const lr = Math.min(1, C.R / Math.max(0.01, Math.hypot(L.x, L.z)));
    x.save();
    x.translate(L.x * k * lr, L.z * k * lr);
    x.rotate(-(h + Math.PI));
    x.fillStyle = "#ffe14a";
    x.strokeStyle = "#1a1030";
    x.lineWidth = 4;
    x.beginPath();
    x.moveTo(0, -19);
    x.lineTo(13, 13);
    x.lineTo(0, 6);
    x.lineTo(-13, 13);
    x.closePath();
    x.stroke();
    x.fill();
    x.restore();
  }
  function bind(el) {
    if (el._frB) return;
    el._frB = 1;
    const st = el._st;
    const KM = { KeyW: "w", ArrowUp: "w", KeyS: "s", ArrowDown: "s", KeyA: "a", ArrowLeft: "l", KeyD: "d", ArrowRight: "r" };
    const kd = (e) => {
      if (!el.isConnected) return document.removeEventListener("keydown", kd), document.removeEventListener("keyup", ku);
      if (st.key !== "live" || (e.target && /INPUT|TEXTAREA|SELECT/.test(e.target.tagName))) return;
      if (e.code === "KeyQ" || e.code === "KeyR") {
        e.preventDefault();
        if (!e.repeat) doDoor(el);
      } else if (e.code === "KeyE" || e.code === "KeyF" || e.code === "Space") {
        e.preventDefault();
        if (!e.repeat) doHit(el);
      } else if (e.code === "KeyG") {
        e.preventDefault();
        doGrab(el, e.repeat ? 1 : 0);
      } else if (KM[e.code]) {
        e.preventDefault();
        st.keys[KM[e.code]] = 1;
      }
    };
    const ku = (e) => KM[e.code] && (st.keys[KM[e.code]] = 0);
    document.addEventListener("keydown", kd);
    document.addEventListener("keyup", ku);
    window.addEventListener("blur", () => (st.keys = {}));
    let jp = null,
      lk = null;
    const mv = (e) => {
      const dx = e.clientX - jp.x,
        dy = e.clientY - jp.y,
        d = Math.hypot(dx, dy) || 1,
        k = Math.min(1, d / jp.R);
      jp.j.querySelector("i").style.transform = `translate(${(dx / d) * k * jp.R}px,${(dy / d) * k * jp.R}px)`;
      st.joy = k < 0.18 ? [0, 0] : [(dx / d) * k, (dy / d) * k];
    };
    el.addEventListener("pointerdown", (e) => {
      if (e.target.closest('[data-fr="door"]')) {
        e.preventDefault();
        doDoor(el);
        return;
      }
      /* كليك يمين (أو زر امسك) = امسك وابقَ ماسك طول الضغط · كليك يسار سريع = دفعة */
      if (e.target.closest('[data-fr="grab"]') || (e.pointerType === "mouse" && e.button === 2 && e.target.closest(".fr-stage"))) {
        e.preventDefault();
        doGrab(el);
        GR.latch(e, () => { const v = st.v; if (el.isConnected && v && v.ps && GR.me(v, st.api.me, st.api.now()).prey) st.api.send("rel", { r: v.rd }); }, () => doHit(el), () => el.isConnected && doGrab(el, 1));
        return;
      }
      if (e.pointerType === "mouse" && e.button === 0 && e.target.closest(".fr-stage") && !e.target.closest("button") && !el.querySelector(".is-touch")) {
        const x0 = e.clientX,
          t0 = performance.now();
        window.addEventListener("pointerup", (u) => Math.abs(u.clientX - x0) < 6 && performance.now() - t0 < 260 && el.isConnected && doHit(el), { once: true });
      }
      if (e.target.closest('[data-fr="hit"]')) {
        e.preventDefault();
        doHit(el);
        return;
      }
      if (!e.target.closest(".fr-stage")) return;
      if (!e.target.closest('[data-fr="jz"],[data-fr="joy"]')) {
        /* سحب على الشاشة = التفات */
        if (lk) return;
        e.preventDefault();
        lk = { id: e.pointerId, x: e.clientX };
        try {
          e.target.setPointerCapture(e.pointerId);
        } catch (_) {}
        return;
      }
      if (jp) return;
      e.preventDefault();
      const j = el.querySelector('[data-fr="joy"]'),
        s = el.querySelector('[data-fr="stage"]').getBoundingClientRect(),
        R = j.offsetWidth / 2;
      const x = Math.max(s.left + R + 4, Math.min(s.right - R, e.clientX)),
        y = Math.max(s.top + R, Math.min(s.bottom - R - 4, e.clientY));
      j.style.left = x - s.left - R + "px";
      j.style.top = y - s.top - R + "px";
      j.style.bottom = "auto";
      jp = { id: e.pointerId, j, x, y, R };
      try {
        e.target.setPointerCapture(e.pointerId);
      } catch (_) {}
      mv(e);
    });
    el.addEventListener("pointermove", (e) => {
      if (lk && e.pointerId === lk.id) {
        const w = el.querySelector('[data-fr="stage"]').clientWidth || 360;
        st.yaw -= ((e.clientX - lk.x) / w) * 3.6;
        lk.x = e.clientX;
      } else if (jp && e.pointerId === jp.id) mv(e);
    });
    const up = (e) => {
      if (lk && e.pointerId === lk.id) lk = null;
      if (!jp || e.pointerId !== jp.id) return;
      jp.j.querySelector("i").style.transform = "";
      jp.j.style.left = jp.j.style.top = jp.j.style.bottom = "";
      jp = null;
      st.joy = [0, 0];
    };
    el.addEventListener("pointerup", up);
    el.addEventListener("pointercancel", up);
    el.addEventListener("contextmenu", (e) => e.target.closest(".fr-stage") && e.preventDefault());
  }
  window.TFM_MNG = SIM;
})();
