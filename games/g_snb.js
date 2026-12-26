/* =====================================================================
   معركة القناصين (snb) — كل لاعب لنفسه، 2 إلى 4، منظور الشخص الثالث.
   · الكمبيوتر: WASD + ماوس، كليك يمين = سكوب، كليك يسار = طلقة، العجلة تقرّب أكثر، Shift ركض، C انحناء، مسافة قفز، R تلقيم.
   · الجوال: عصا يسار، سحب يمين، أزرار قابلة للتحريك والتكبير والشفافية، وجيروسكوب اختياري.
   · كل لاعب يحاكي حركته بنفسه، والهوست هو الحكم: الإطلاق، الذخيرة، التلقيم، الجدران، الإصابة.
   المحاور: x, z على الأرض، y ارتفاع. yaw=0 يعني ناظر لـ −z.
   ===================================================================== */
(function () {
  "use strict";
  const N = window.NET;
  if (!N) return;
  const { esc, TC } = N;
  const C = {
    H: 20, PR: 0.34, /* نصف طول الساحة، نصف عرض اللاعب */
    WALK: 4.6, SPRINT: 6.8, CROUCH: 2.2, AIM: 2.4, ACC: 34, JV: 6, G: 17,
    HT: 1.38, HC: 0.98, EYE: 1.14, EYEC: 0.76, /* طول ومستوى العين: واقف / منحني */
    SLIDE: 9.4, SLIDET: 750, SLIDECD: 1100,
    MAG: 5, RS: 5, MAXR: 15, PACK: 5, AMCD: 14000, RATE: 1500, RELOAD: 2400, SCOPE: 130, BODY: 100, /* أي إصابة = إقصاء */ HEAD: 100, HP: 100,
    INTRO: 4500, RESP: 3000, PROT: 2000, MED: 50, MEDCD: 15000, END: 5000,
  };
  const WIN_PTS = 300;
  const cl = (v, a, b) => Math.max(a, Math.min(b, v));
  /* ---------------- الساحة: [x0,x1,z0,z1,h,نوع] ---------------- */
  const B = [];
  const add = (cx, cz, w, d, h, k) => B.push({ x0: cx - w / 2, x1: cx + w / 2, z0: cz - d / 2, z1: cz + d / 2, h, k });
  add(0, 0, 4.4, 4.4, 0.8, "fountain");
  add(0, 0, 0.9, 0.9, 2.6, "spout");
  [[-10, -10], [10, -10], [-10, 10], [10, 10]].forEach(([x, z], i) => add(x, z, 4.4, 4.4, 3.4, "house" + (i % 2)));
  [[0, -11], [0, 11]].forEach(([x, z]) => add(x, z, 4.2, 1.3, 1.05, "stall"));
  [[-11, 0], [11, 0]].forEach(([x, z]) => add(x, z, 1.3, 4.2, 1.05, "stall"));
  [[-5.5, -5.5], [5.5, 5.5]].forEach(([x, z]) => (add(x, z, 1.2, 1.2, 1, "crate"), add(x + 1.25, z, 1.2, 1.2, 1, "crate"), add(x, z, 1.1, 1.1, 1.9, "crate")));
  [[5.5, -5.5], [-5.5, 5.5]].forEach(([x, z]) => add(x, z, 3.4, 0.7, 1.1, "wall"));
  [[-15.5, -4], [15.5, 4], [-4, 15.5], [4, -15.5]].forEach(([x, z], i) => add(x, z, i < 2 ? 0.8 : 4, i < 2 ? 4 : 0.8, 2.2, "wall"));
  [[-16, 13], [16, -13], [13, 16], [-13, -16]].forEach(([x, z]) => add(x, z, 1.3, 1.3, 1, "crate"));
  [[-6, -15], [6, 15], [-15, 6], [15, -6]].forEach(([x, z]) => add(x, z, 0.6, 0.6, 5, "palm"));
  const SPAWN = [[-16, -14.5], [16, 14.5], [16, -15.5], [-16, 15.5], [0, -16.5], [0, 16.5], [-16.5, 0], [16.5, 0]];
  const MEDS = []; /* الطلقة الوحدة تقصي، فما عاد فيه علاج */
  /* ذخيرة على الأرض: تمشي فوقها وتاخذها */
  const AMMO = [[0, -6.5], [0, 6.5], [-14, -9], [14, 9], [9, -14.5], [-9, 14.5]];
  /* ---------------- الهندسة المشتركة ---------------- */
  /* أعلى سطح تحت القدم */
  function floorAt(x, z, y) {
    let g = 0;
    for (const b of B) if (b.h <= y + 0.12 && x > b.x0 - 0.15 && x < b.x1 + 0.15 && z > b.z0 - 0.15 && z < b.z1 + 0.15) g = Math.max(g, b.h);
    return g;
  }
  function collide(P) {
    const R = C.PR,
      lim = C.H - R;
    for (const b of B) {
      if (P.y >= b.h - 0.12 || P.x <= b.x0 - R || P.x >= b.x1 + R || P.z <= b.z0 - R || P.z >= b.z1 + R) continue;
      const q = [P.x - (b.x0 - R), b.x1 + R - P.x, P.z - (b.z0 - R), b.z1 + R - P.z],
        m = Math.min(...q);
      if (m === q[0]) P.x = b.x0 - R;
      else if (m === q[1]) P.x = b.x1 + R;
      else if (m === q[2]) P.z = b.z0 - R;
      else P.z = b.z1 + R;
    }
    P.x = cl(P.x, -lim, lim);
    P.z = cl(P.z, -lim, lim);
  }
  /* أول مسافة يصطدم فيها الشعاع بصندوق أو أرض أو حدود الساحة */
  function rayWorld(o, d, max) {
    let best = max;
    const slab = (x0, x1, y0, y1, z0, z1) => {
      let a = 0,
        b = best;
      const lo = [x0, y0, z0],
        hi = [x1, y1, z1];
      for (let i = 0; i < 3; i++) {
        if (Math.abs(d[i]) < 1e-8) {
          if (o[i] < lo[i] || o[i] > hi[i]) return;
          continue;
        }
        let t0 = (lo[i] - o[i]) / d[i],
          t1 = (hi[i] - o[i]) / d[i];
        if (t0 > t1) [t0, t1] = [t1, t0];
        a = Math.max(a, t0);
        b = Math.min(b, t1);
        if (a > b) return;
      }
      best = a;
    };
    for (const b of B) slab(b.x0, b.x1, 0, b.h, b.z0, b.z1);
    if (d[1] < -1e-6) best = Math.min(best, Math.max(0, -o[1] / d[1]));
    for (const i of [0, 2]) if (Math.abs(d[i]) > 1e-6) best = Math.min(best, Math.max(0, ((d[i] > 0 ? C.H + 0.5 : -C.H - 0.5) - o[i]) / d[i]));
    return best;
  }
  /* إصابة لاعب: رأس (كرة) وجسم (أسطوانة). p=[x,y,z,منحني] */
  function rayMan(o, d, p) {
    const H = p[3] ? C.HC : C.HT,
      sph = (cy, r) => {
        const ox = o[0] - p[0],
          oy = o[1] - cy,
          oz = o[2] - p[2],
          b = ox * d[0] + oy * d[1] + oz * d[2],
          c = ox * ox + oy * oy + oz * oz - r * r,
          q = b * b - c;
        return q < 0 ? Infinity : Math.max(0, -b - Math.sqrt(q));
      };
    const head = sph(p[1] + H - 0.2, 0.23);
    let body = Infinity;
    for (let y = 0.25; y <= H - 0.45; y += 0.22) body = Math.min(body, sph(p[1] + y, 0.34));
    body = Math.min(body, sph(p[1] + H - 0.5, 0.33));
    return head <= body + 0.08 && head < Infinity ? { t: head, head: true } : body < Infinity ? { t: body, head: false } : null;
  }
  const dirOf = (yaw, pit) => [-Math.sin(yaw) * Math.cos(pit), Math.sin(pit), -Math.cos(yaw) * Math.cos(pit)];
  const fresh = (i) => {
    const [x, z] = SPAWN[i % SPAWN.length];
    return { x, z, y: 0, vx: 0, vz: 0, vy: 0, gr: 1 };
  };
  /* خطوة حركة. fx يمين، fz لقدام (بالنسبة للكاميرا) */
  /* mode 4 = زحلقة: السرعة والاتجاه ثابتين من لحظة البداية (P.sdx, P.sdz, P.sv) */
  function step(P, fx, fz, yaw, mode, jump, dt) {
    const l = Math.hypot(fx, fz);
    if (l > 1) (fx /= l), (fz /= l);
    const spd = mode === 2 ? C.SPRINT : mode === 1 ? C.CROUCH : mode === 3 ? C.AIM : C.WALK,
      s = Math.sin(yaw),
      c = Math.cos(yaw),
      tx = mode === 4 ? P.sdx * P.sv : (fx * c - fz * s) * spd,
      tz = mode === 4 ? P.sdz * P.sv : (-fx * s - fz * c) * spd,
      ac = C.ACC * (mode === 4 ? 2.5 : P.gr ? 1 : 0.4) * dt;
    P.vx += cl(tx - P.vx, -ac, ac);
    P.vz += cl(tz - P.vz, -ac, ac);
    P.x += P.vx * dt;
    P.z += P.vz * dt;
    collide(P);
    if (jump && P.gr) (P.vy = C.JV), (P.gr = 0);
    P.vy -= C.G * dt;
    const y = P.y + P.vy * dt,
      g = floorAt(P.x, P.z, P.y);
    if (y <= g) (P.y = g), (P.vy = 0), (P.gr = 1);
    else (P.y = y), (P.gr = 0);
  }
  const SIM = { C, B, SPAWN, MEDS, AMMO, floorAt, collide, rayWorld, rayMan, dirOf, step, fresh };

  /* ---------------- الهوست ---------------- */
  const isT = () => N.MODE.md === "team";
  /* بالفرق: مجموع إقصاءات الفريق، والهدف يكبر مع عدد الأعضاء */
  const teamK = (G, t) => G.pl.reduce((a, p) => a + (p.t === t ? G.S[p.pid].k : 0), 0);
  const roster = (ctx) => N.SD().flatMap((t) => ctx.team(t).map((p) => ({ pid: p.pid, t, nm: p.name, av: p.av || "" })));
  const num = (v) => typeof v === "number" && v === v && Math.abs(v) < 1e14;
  const nums = (a, n) => Array.isArray(a) && a.length === n && a.every(num);
  function newGame(G) {
    Object.assign(G, { applied: [], ph: "ready", gid: N.rid(6), pl: [], S: {}, ev: [], evi: 0, med: MEDS.map(() => 0), amo: AMMO.map(() => 0), final: null, win: null });
  }
  const event = (G, ctx, o) => {
    G.ev.push(Object.assign({ i: ++G.evi, t: Math.round(ctx.now()) }, o));
    if (G.ev.length > 10) G.ev.shift();
  };
  function start(G, ctx) {
    const now = ctx.now();
    G.t0 = now + C.INTRO;
    G.until = G.t0 + G.min * 60000;
    G.ph = "run";
    G.S = {};
    G.goal = G.kills;
    if (isT()) {
      const c = [0, 1].map((t) => G.pl.filter((p) => p.t === t));
      G.goal = G.kills + 4 * (Math.max(c[0].length, c[1].length) - 1);
      G.pl = [0, 1, 2].flatMap((i) => [c[0][i], c[1][i]]).filter(Boolean);
    }
    G.pl.forEach((p, i) => {
      const [x, z] = SPAWN[i];
      G.S[p.pid] = { i, s: [[G.t0, x, z, 0, 0, 0]], yaw: Math.atan2(x, z), pit: 0, fl: 0, hp: C.HP, k: 0, d: 0, am: C.MAG, rs: C.RS, rl: 0, cd: 0, dead: 0, sp: i, spn: 0, prot: G.t0 + C.PROT };
    });
  }
  function posAt(s, t) {
    let i = s.length - 1;
    while (i > 0 && s[i][0] > t) i--;
    const a = s[i],
      b = s[i + 1];
    if (!b || t <= a[0]) return [a[1], a[5], a[2]];
    const k = (t - a[0]) / (b[0] - a[0]);
    return [a[1] + (b[1] - a[1]) * k, a[5] + (b[5] - a[5]) * k, a[2] + (b[2] - a[2]) * k];
  }
  /* مكان الرجعة: أبعد نقطة عن الباقين */
  function safeSpawn(G, pid) {
    const others = G.pl.filter((p) => p.pid !== pid && !G.S[p.pid].dead).map((p) => G.S[p.pid].s[G.S[p.pid].s.length - 1]);
    let best = 0,
      bd = -1;
    SPAWN.forEach(([x, z], i) => {
      const m = Math.min(99, ...others.map((o) => Math.hypot(o[1] - x, o[2] - z)));
      if (m > bd) (bd = m), (best = i);
    });
    return best;
  }
  function finish(G, ctx) {
    G.ph = "over";
    G.overAt = ctx.now() + C.END;
    const L = G.pl.map((p) => ({ p, S: G.S[p.pid] })).sort((a, b) => b.S.k - a.S.k || a.S.d - b.S.d);
    if (isT()) {
      const k = [0, 1].map((t) => teamK(G, t));
      G.win = G.pl.filter((p) => k[p.t] === Math.max(...k)).map((p) => p.pid);
      ctx.log(`🎯 معركة القناصين: ${k[0] === k[1] ? "تعادل" : `فاز ${N.teamName(k[0] > k[1] ? 0 : 1)}`} (${k.join(" - ")})`, "sys");
      return;
    }
    G.win = L.filter((q) => q.S.k === L[0].S.k && q.S.d === L[0].S.d).map((q) => q.p.pid);
    ctx.log(`🎯 معركة القناصين: ${G.win.length > 1 ? "تعادل" : `فاز ${L[0].p.nm}`} (${L[0].S.k} إقصاء)`, "sys");
  }
  /* التلقيم ياخذ من الذخيرة اللي معك */
  const fill = (S) => {
    const n = Math.min(C.MAG - S.am, S.rs);
    S.am += n;
    S.rs -= n;
    S.rl = 0;
  };
  /* المشي فوق الذخيرة أو الإسعاف = تاخذها */
  function loot(G, pid, ctx) {
    const S = G.S[pid],
      now = ctx.now(),
      me = S.s[S.s.length - 1],
      near = (q) => Math.hypot(me[1] - q[0], me[2] - q[1]) < 1.25 && me[5] < 1;
    let ch = false;
    if (S.dead || now < G.t0) return ch;
    AMMO.forEach((q, i) => {
      if (G.amo[i] || S.rs >= C.MAXR || !near(q)) return;
      S.rs = Math.min(C.MAXR, S.rs + C.PACK);
      if (!S.am && !S.rl) S.rl = now + C.RELOAD;
      G.amo[i] = now + C.AMCD;
      event(G, ctx, { k: "am", a: pid });
      ch = true;
    });
    MEDS.forEach((q, i) => {
      if (G.med[i] || S.hp >= C.HP || !near(q)) return;
      S.hp = Math.min(C.HP, S.hp + C.MED);
      G.med[i] = now + C.MEDCD;
      event(G, ctx, { k: "md", a: pid });
      ch = true;
    });
    return ch;
  }
  function advance(G, ctx) {
    if (G.ph !== "run") return false;
    const now = ctx.now();
    if (now < G.t0) return false;
    let ch = false;
    G.pl.forEach((p) => {
      const S = G.S[p.pid];
      if (S.rl && now >= S.rl) fill(S), (ch = true);
      if (S.dead && now >= S.dead) {
        S.dead = 0;
        S.hp = C.HP;
        S.am = C.MAG;
        S.rs = C.RS;
        S.rl = 0;
        S.sp = safeSpawn(G, p.pid);
        S.spn++;
        const [x, z] = SPAWN[S.sp];
        S.s = [[Math.round(now), x, z, 0, 0, 0]];
        S.prot = now + C.PROT;
        ch = true;
      }
    });
    [G.med, G.amo].forEach((M) => M.forEach((t, i) => t && now >= t && ((M[i] = 0), (ch = true))));
    if (now >= G.until || (isT() ? [0, 1].some((t) => teamK(G, t) >= G.goal) : G.pl.some((p) => G.S[p.pid].k >= G.kills))) return finish(G, ctx), true;
    return ch;
  }
  function thaw(G, now) {
    const gap = now - (G.lt || now);
    G.lt = now;
    if (gap < 2500 || G.ph !== "run") return false;
    G.t0 += gap;
    G.until += gap;
    G.med = G.med.map((t) => t && t + gap);
    G.amo = G.amo.map((t) => t && t + gap);
    Object.values(G.S).forEach((S) => {
      S.s.forEach((q) => (q[0] += gap));
      ["rl", "cd", "dead", "prot"].forEach((k) => S[k] && (S[k] += gap));
    });
    return true;
  }
  function move(G, who, d, ctx) {
    const S = G.S[who.pid],
      now = ctx.now();
    if (!S || !d || S.dead || d.n !== S.spn) return 0;
    (Array.isArray(d.s) ? d.s.slice(-3) : []).forEach((q) => {
      if (!nums(q, 6)) return;
      const l = S.s[S.s.length - 1];
      let [t, x, z, vx, vz, y] = q;
      if (t <= l[0] || t > now + 250) return;
      /* ما يتعدى أقصى سرعة */
      const mx = C.SLIDE * 1.15 * ((t - l[0]) / 1000) + 0.6,
        dd = Math.hypot(x - l[1], z - l[2]);
      if (dd > mx) (x = l[1] + ((x - l[1]) * mx) / dd), (z = l[2] + ((z - l[2]) * mx) / dd);
      S.s.push([Math.round(t), +cl(x, -C.H, C.H).toFixed(2), +cl(z, -C.H, C.H).toFixed(2), +cl(vx, -11, 11).toFixed(2), +cl(vz, -11, 11).toFixed(2), +cl(y, 0, 5).toFixed(2)]);
    });
    while (S.s.length > 30) S.s.shift();
    if (num(d.yaw)) S.yaw = +d.yaw.toFixed(3);
    if (num(d.pit)) S.pit = +cl(d.pit, -1.2, 1.2).toFixed(3);
    S.fl = d.fl | 0;
    const got = loot(G, who.pid, ctx);
    return advance(G, ctx) || got ? true : 2;
  }
  function shoot(G, who, d, ctx) {
    const S = G.S[who.pid],
      now = ctx.now();
    if (G.ph !== "run" || now < G.t0 || !S || S.dead || !d || d.n !== S.spn) return 0;
    if (S.rl && now >= S.rl) fill(S);
    if (S.rl || S.am <= 0 || now - S.cd < C.RATE - 350) return 0;
    if (!nums(d.o, 3) || !nums(d.d, 3)) return 0;
    const len = Math.hypot(...d.d);
    if (!len) return 0;
    const dir = d.d.map((v) => v / len),
      me = S.s[S.s.length - 1];
    if (Math.hypot(d.o[0] - me[1], d.o[2] - me[2]) > 2.5 || d.o[1] < 0 || d.o[1] > 5) return 0;
    S.cd = now;
    S.am--;
    S.prot = 0;
    if (S.am <= 0 && S.rs > 0) S.rl = now + C.RELOAD;
    /* تعويض التأخير: نقارن بأماكن اللاعبين مثل ما كان يشوفها الرامي */
    const seen = cl(num(d.t) ? d.t : now, now - 900, now) - cl(+d.lag || 0, 0, 600);
    const wall = rayWorld(d.o, dir, 60);
    let best = null;
    G.pl.forEach((p) => {
      const Q = G.S[p.pid];
      if (p.pid === who.pid || Q.dead || now < Q.prot || (isT() && p.t === who.side)) return;
      const q = posAt(Q.s, seen),
        h = rayMan(d.o, dir, [q[0], q[1], q[2], Q.fl & 1]);
      if (h && h.t < wall && (!best || h.t < best.t)) best = Object.assign(h, { pid: p.pid, Q, p });
    });
    const end = d.o.map((v, i) => +(v + dir[i] * (best ? best.t : wall)).toFixed(2)),
      ev = { k: "s", a: who.pid, o: d.o.map((v) => +v.toFixed(2)), e: end };
    if (best) {
      const dmg = best.head ? C.HEAD : C.BODY;
      best.Q.hp = Math.max(0, best.Q.hp - dmg);
      Object.assign(ev, { b: best.pid, hs: best.head ? 1 : 0 });
      if (!best.Q.hp) {
        ev.kl = 1;
        best.Q.dead = now + C.RESP;
        best.Q.d++;
        S.k++;
        ctx.log(`🎯 ${G.pl.find((p) => p.pid === who.pid).nm} أقصى ${best.p.nm}${best.head ? " (رأس)" : ""}`, "act");
      }
    }
    event(G, ctx, ev);
    advance(G, ctx);
    return true;
  }
  function reload(G, who, d, ctx) {
    const S = G.S[who.pid];
    if (G.ph !== "run" || !S || S.dead || S.rl || S.am >= C.MAG || S.rs <= 0) return 0;
    S.rl = ctx.now() + C.RELOAD;
    return true;
  }
  N.reg({
    id: "snb",
    title: "معركة القناصين",
    skin: "gx-fire",
    preload: () => load3d().catch(() => {}),
    fast: {
      a: { mv: 1 },
      get: (G, pid) => {
        const S = G.S && G.S[pid];
        return G.ph === "run" && S && !S.dead ? { p: pid, n: S.spn, s: S.s[S.s.length - 1], yaw: S.yaw, pit: S.pit, fl: S.fl } : 0;
      },
      ap(v, q) {
        const p = v.ph === "run" && v.ps.find((x) => x.pid === q.p);
        if (p && p.s && p.spn === q.n && !p.dead && q.s[0] >= p.s[0]) (p.s = q.s), (p.yaw = q.yaw), (p.pit = q.pit), (p.fl = q.fl);
      },
    },
    how: "كل لاعب لنفسه (وبالفرق إقصاءات الزملاء تنجمع، وطلقتك ما تصيب زميلك). <b>كليك يمين يفتح السكوب ويسار يطلق</b>، وبعد كل طلقة لازم تسحب الترباس. <b>طلقة وحدة تقصي الخصم</b> وين ما صابته. ذخيرتك محدودة: امشِ فوق صناديق الطلقات تاخذها. أول واحد يوصل لعدد الإقصاءات، أو الأكثر لما يخلص الوقت.",
    defaults: () => ({ kills: 8, min: 4 }),
    setupHTML(o) {
      const S = (k, L, t, d) => `<div class="nx-opts"><b>${t}</b><div class="seg2">${L.map(([v, x]) => `<button type="button" data-nx="opt" data-k="${k}" data-v="${v}" aria-pressed="${String((o && o[k]) || d) === String(v)}">${x}</button>`).join("")}</div></div>`;
      return S("kills", [[5, "5"], [8, "8"], [12, "12"]], "عدد الإقصاءات للفوز", 8) + S("min", [[3, "3 دقايق"], [4, "4 دقايق"], [6, "6 دقايق"]], "أقصى وقت", 4);
    },
    check(ctx) {
      const n = roster(ctx).length;
      return n < 2 ? "تحتاج لاعبين اثنين على الأقل" : n > 6 ? "تنلعب حتى 6 لاعبين" : "";
    },
    live: (G) => G.pl.reduce((o, p) => ((o[p.t] = [((o[p.t] || [0])[0] || 0) + ((G.S[p.pid] || {}).k || 0), ""]), (o[p.t][1] = `${o[p.t][0]} 🎯`), o), {}),
    standing(G) {
      const o = {};
      G.pl.forEach((p) => {
        const S = G.S[p.pid] || {};
        o[p.t] = (o[p.t] || 0) + (S.k || 0) * 1000 - (S.d || 0);
      });
      return o;
    },
    init(ctx, o) {
      o = o || {};
      const G = { kills: [5, 8, 12].includes(+o.kills) ? +o.kills : 8, min: [3, 4, 6].includes(+o.min) ? +o.min : 4 };
      newGame(G);
      return G;
    },
    view(G, who, ctx) {
      const list = G.ph === "ready" ? roster(ctx) : G.pl;
      const v = { ph: G.ph, gid: G.gid, t0: G.t0 || 0, until: G.until || 0, kills: G.goal || G.kills, tm: isT() ? 1 : 0, ev: G.ev, med: G.med.map((t) => (t ? 1 : 0)), amo: G.amo.map((t) => (t ? 1 : 0)) };
      v.ps = list.map((p) => {
        const S = G.S[p.pid],
          o = { pid: p.pid, t: p.t, nm: p.nm, av: p.av };
        if (S) Object.assign(o, { i: S.i, s: S.s[S.s.length - 1], yaw: S.yaw, pit: S.pit, fl: S.fl, hp: S.hp, k: S.k, d: S.d, am: S.am, rs: S.rs, rl: S.rl, dead: S.dead, sp: S.sp, spn: S.spn, prot: S.prot });
        return o;
      });
      if (G.ph === "final" || G.ph === "over") v.win = G.win;
      if (G.ph === "final") v.final = G.final;
      if (who.role === "host") {
        v.status = list.map((p) => {
          const S = G.S[p.pid];
          return { pid: p.pid, sd: p.t, r: "", x: S ? `🎯 ${S.k}` : "جاهز", ok: true, now: false };
        });
        v.ctl = G.ph === "ready" ? [{ c: "start", t: "▶ ابدأ المعركة" }] : G.ph === "run" ? [{ c: "end", t: "⏹ إنهاء المعركة", ghost: true }] : G.ph === "final" ? [{ c: "redo", t: "🔁 إعادة اللعبة", ghost: true }] : [];
      }
      return v;
    },
    act(G, who, a, d, ctx) {
      if (thaw(G, ctx.now())) return true;
      if (a === "shot") return shoot(G, who, d, ctx);
      if (a === "rld") return reload(G, who, d, ctx);
      if (a !== "mv" || G.ph !== "run") return 0;
      return move(G, who, d, ctx);
    },
    ctl(G, c, d, ctx) {
      if (c === "start" && G.ph === "ready") {
        const R = roster(ctx);
        if (R.length < 2 || R.length > 6) return "تنلعب من 2 إلى 6 لاعبين";
        G.pl = R;
        start(G, ctx);
        ctx.log("🎯 معركة القناصين: بدأت", "sys");
        return true;
      }
      if (c === "end" && G.ph === "run") return finish(G, ctx), true;
      if (c === "redo" && G.ph === "final") {
        (G.applied || []).forEach(([t, p]) => ctx.add(t, -p, "إعادة معركة القناصين: سحب المكافأة"));
        newGame(G);
        return true;
      }
      return "";
    },
    tick(G, ctx) {
      const now = ctx.now();
      if (thaw(G, now)) return true;
      if (G.ph === "run") return advance(G, ctx);
      if (G.ph === "over" && now >= G.overAt) {
        G.ph = "final";
        G.final = G.pl.map((p) => ({ pid: p.pid, t: p.t, nm: p.nm, av: p.av, k: G.S[p.pid].k, d: G.S[p.pid].d })).sort((a, b) => b.k - a.k || a.d - b.d);
        const seats = [...new Set(G.pl.filter((p) => G.win.includes(p.pid)).map((p) => p.t))];
        seats.forEach((t) => {
          if (ctx.add(t, Math.round(WIN_PTS / seats.length), "معركة القناصين: المركز الأول", `snb:${G.gid}:${t}`)) G.applied.push([t, Math.round(WIN_PTS / seats.length)]);
        });
        return true;
      }
      return false;
    },
    render(el, v, api) {
      v && v.ph != null && paint(v);
      const st = el._st || (el._st = { keys: {}, joy: [0, 0], fx: {} });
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
        st.gid = "";
        el.innerHTML = shell();
        bind(el);
        layout(el);
        init3d(el);
      }
      if (v.ph === "run" && st.gid !== v.gid + v.t0) newMatch(el);
      if (v.ph !== "ready") events(el);
      hud(el);
    },
  });

  /* ---------------- الإعدادات (لكل جهاز) ---------------- */
  const DEF = { sens: 1, ssens: 0.45, inv: 0, smooth: 0, aimT: 0, crT: 1, assist: 1, hold: 1, gyro: 0, gsens: 1, lfire: 0, slot: 0, huds: [{}, {}, {}] };
  const CFG = (() => {
    try {
      return Object.assign({}, DEF, JSON.parse(localStorage.getItem("tfm-snb2") || "{}"));
    } catch (e) {
      return Object.assign({}, DEF);
    }
  })();
  if (!Array.isArray(CFG.huds)) CFG.huds = [{}, {}, {}];
  const save = () => {
    try {
      localStorage.setItem("tfm-snb2", JSON.stringify(CFG));
    } catch (e) {}
  };
  /* ---------------- الواجهة ---------------- */
  const sfx = (api, k) => {
    try {
      api.sfx[k] && api.sfx[k]();
    } catch (e) {}
  };
  const buzz = (n) => {
    try {
      navigator.vibrate && navigator.vibrate(n);
    } catch (e) {}
  };
  const avI = (k) => (/^[a-z]+$/.test(k || "") ? `img/ui/av_${k}.webp` : "img/ui/av_blue.webp");
  const COL = ["#2f86ff", "#31c54a", "#f04444", "#ffc928"];
  const paint = (v) => v.tm ? v.ps.forEach((p, k) => (COL[p.i == null ? k : p.i] = TC[p.t])) : window.TFM_PAL.fill(v.ps.map((p) => p.pid)).forEach((c, k) => (COL[v.ps[k].i == null ? k : v.ps[k].i] = c));
  const isTouch = () => matchMedia("(pointer:coarse)").matches;
  const svg = (p) => `<svg viewBox="0 0 24 24" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round">${p}</svg>`;
  const BUL = '<path d="M9 21V10c0-4 1.500-6.500 3-8 1.500 1.500 3 4 3 8v11z" fill="currentColor" stroke="none"/><path d="M8 21h8"/>';
  const FIRE = svg(BUL),
    SCP = svg('<circle cx="12" cy="12" r="7.500"/><path d="M12 1.500v6M12 16.500v6M1.500 12h6M16.500 12h6"/><circle cx="12" cy="12" r=".8" fill="currentColor"/>');
  const BTNS = [["fire", FIRE, "إطلاق"], ["fire2", FIRE, "إطلاق"], ["aim", SCP, "سكوب"], ["jump", svg('<path d="M5 13l7-7 7 7M12 6v14"/>'), "قفز"], ["crouch", svg('<path d="M5 11l7 7 7-7M12 18V4"/>'), "انحناء"], ["slide", svg('<path d="M3 19h18M7 15l5-4 5 1M12 11l-2-5M10 6h.01"/>'), "زحلقة"], ["reload", svg('<path d="M20 11a8 8 0 1 0-2.300 6.500M20 4v7h-7"/>'), "تلقيم"]];
  /* عدسة السكوب */
  const LENS = `<svg viewBox="0 0 100 100" preserveAspectRatio="xMidYMid meet" aria-hidden="true"><defs><radialGradient id="snL"><stop offset="0.86" stop-color="#000" stop-opacity="0"/><stop offset="1" stop-color="#000" stop-opacity=".28"/></radialGradient></defs><circle cx="50" cy="50" r="47" fill="url(#snL)"/><circle cx="50" cy="50" r="47" fill="none" stroke="#2b2733" stroke-width="1.600"/><g stroke="#0a0610" stroke-width=".32"><path d="M50 3v42M50 55v42M3 50h42M55 50h42"/><path stroke-width="1.300" d="M50 3v20M50 77v20M3 50h20M77 50h20"/>${[29, 34, 39, 61, 66, 71].map((k) => `<path d="M${k} 48.700v2.600M48.700 ${k}h2.600"/>`).join("")}</g><path stroke="#ff2a2a" stroke-width=".45" d="M50 46.500v7M46.500 50h7"/><circle cx="50" cy="50" r=".7" fill="#ff2a2a"/></svg>`;
  function shell() {
    return `<div class="frx rn snb${isTouch() ? " is-touch" : ""}">
<div class="fr-stage" data-fr="stage"><canvas class="fr-cv" aria-label="معركة القناصين"></canvas>
<div class="sn-scope" data-fr="scope"><i class="sn-blur"></i>${LENS}<em data-fr="zm"></em></div><div class="sn-x" data-fr="x"><i></i><i></i><i></i><i></i><b></b></div>
<div class="sn-hurt" data-fr="hurt"></div>
<div class="fr-top"><div class="fr-chip" data-fr="score"></div><div class="sn-feed" data-fr="feed"></div><div class="fr-chip" data-fr="tm"></div></div>
<div class="sn-tip" data-fr="tip" hidden></div><div class="sn-rot">📱 لف جوالك بالعرض، الرؤية أوسع</div>
<div class="fr-cd" data-fr="cd" aria-live="polite"></div><div class="fr-msg" data-fr="msg" aria-live="polite"></div><div class="fr-pop" data-fr="pop"></div>
<div class="sn-hp" data-fr="hp" hidden><i></i><b></b></div><div class="sn-am" data-fr="am"></div>
<div class="fr-jz" data-fr="jz"></div><div class="fr-joy" data-fr="joy"><i></i></div>
${BTNS.map(([k, ic, t]) => `<button type="button" class="sn-b sn-${k}" data-b="${k}" aria-label="${t}"><span>${ic}</span><small>${t}</small></button>`).join("")}
<button type="button" class="sn-gear" data-b="gear" aria-label="إعدادات التحكم">⚙️</button>
<div class="sn-set" data-fr="set" hidden></div>
<div class="sn-lock" data-fr="lock" hidden>🖱️ اضغط على الساحة لتفعيل الماوس</div>
<div class="fr-load" data-fr="load"><i></i><b>جاري تجهيز الساحة…</b></div></div>
<p class="fr-help">الحركة <kbd>WASD</kbd> · سكوب <kbd>كليك يمين</kbd> · إطلاق <kbd>كليك يسار</kbd> · تقريب أكثر <kbd>عجلة</kbd> · ركض <kbd>Shift</kbd> · انحناء <kbd>C</kbd> · زحلقة <kbd>V</kbd> أو <kbd>C</kbd> وأنت تركض · قفز <kbd>مسافة</kbd> · تلقيم <kbd>R</kbd> · الذخيرة: امشِ فوقها</p></div>`;
  }
  /* تطبيق مكان وحجم وشفافية الأزرار المحفوظة */
  function layout(el) {
    const L = CFG.huds[CFG.slot] || {};
    el.querySelector(".snb").classList.toggle("lfire", !!CFG.lfire);
    el.querySelectorAll(".sn-b,.fr-joy").forEach((b) => {
      const k = b.dataset.b || "joy",
        q = L[k];
      b.style.cssText = q ? `left:${q[0]}%;top:${q[1]}%;right:auto;bottom:auto;` : "";
      if (L.scale) b.style.scale = L.scale;
      if (L.alpha) b.style.opacity = L.alpha;
    });
  }
  function setPanel(el) {
    const st = el._st,
      p = el.querySelector('[data-fr="set"]'),
      L = CFG.huds[CFG.slot];
    const rg = (k, t, min, max, stp, val) => `<label>${t}<input type="range" data-s="${k}" min="${min}" max="${max}" step="${stp}" value="${val}"></label>`;
    const sw = (k, t) => `<button type="button" data-sw="${k}" aria-pressed="${!!CFG[k]}">${t}: ${CFG[k] ? "نعم" : "لا"}</button>`;
    p.innerHTML = `<h4>إعدادات التحكم</h4>${rg("sens", "حساسية الكاميرا", 0.3, 2.5, 0.05, CFG.sens)}${rg("ssens", "حساسية السكوب", 0.1, 1.2, 0.05, CFG.ssens)}
<div>${sw("inv", "عكس المحور الرأسي")}${isTouch() ? "" : sw("aimT", "السكوب بضغطة بدل التعليق") + sw("smooth", "تنعيم الماوس")}${sw("crT", "الانحناء بضغطة")}</div>
${
  isTouch()
    ? `<div>${sw("hold", "علّق على الإطلاق = سكوب، وارفع = طلقة")}${sw("assist", "مساعدة تصويب")}${sw("gyro", "جيروسكوب")}${sw("lfire", "زر إطلاق يسار")}</div>${rg("gsens", "حساسية الجيروسكوب", 0.3, 2.5, 0.05, CFG.gsens)}
<div class="sn-slots">التخطيط: ${[0, 1, 2].map((i) => `<button type="button" data-slot="${i}" aria-pressed="${CFG.slot === i}">${i + 1}</button>`).join("")}</div>${rg("scale", "حجم الأزرار", 0.7, 1.4, 0.05, L.scale || 1)}${rg("alpha", "شفافية الأزرار", 0.3, 1, 0.05, L.alpha || 1)}
<div><button type="button" data-do="edit">✋ حرّك الأزرار</button><button type="button" data-do="reset">↩︎ الوضع الأصلي</button></div>`
    : ""
}<button type="button" data-do="close" class="sn-ok">تم</button>`;
    p.hidden = false;
    st.menu = 1;
    st.keys = {};
  }
  function newMatch(el) {
    const st = el._st,
      v = st.v,
      me = v.ps.find((p) => p.pid === st.api.me);
    st.gid = v.gid + v.t0;
    st.evk = 0;
    st.cdn = null;
    st.mv = {};
    st.fx = {};
    st.loc = null;
    st.watch = !me || me.i == null;
    if (!st.watch) spawn(st, me);
    el.querySelector(".snb").classList.toggle("watch", st.watch);
  }
  function spawn(st, me) {
    const s = me.s;
    st.loc = { x: s[1], z: s[2], y: s[5], vx: 0, vz: 0, vy: 0, gr: 1, spn: me.spn, yaw: Math.atan2(s[1], s[2]), pit: -0.05, cr: 0, aim: 0, zoom: 0, aimAt: 0, sprint: 0, am: me.am, rs: me.rs, cd: 0, rlT: me.rl || 0, fireT: -9, sent: 0, q: [] };
  }
  function pop(el, x, c) {
    const p = el.querySelector('[data-fr="pop"]');
    if (!p) return;
    p.textContent = x;
    p.className = "fr-pop";
    void p.offsetWidth;
    p.className = "fr-pop on " + (c || "");
  }
  const set = (el, k, h) => {
    const e = el.querySelector(`[data-fr="${k}"]`);
    if (e && e._h !== h) (e._h = h), (e.innerHTML = h);
    return e;
  };
  function hud(el) {
    const st = el._st,
      v = st.v,
      api = st.api;
    let m = "";
    if (v.ph === "ready") m = "استعدوا…";
    else if (v.ph === "over") {
      const W = v.ps.filter((p) => (v.win || []).includes(p.pid));
      m = `<strong>${v.tm ? (W.length === v.ps.length ? "🤝 تعادل!" : `👑 فاز ${esc(N.teamName(W[0] ? W[0].t : 0))}!`) : W.length > 1 ? "🤝 تعادل!" : `👑 ${esc(W[0] ? W[0].nm : "")} أفضل قناص!`}</strong><ol>${v.ps.slice().sort((a, b) => b.k - a.k || a.d - b.d).map((p, i) => `<li style="--tc:${COL[p.i]}"><i>${i + 1}</i><b>${esc(p.nm)}</b><span>🎯 ${p.k}</span><em>💀 ${p.d}</em></li>`).join("")}</ol>`;
      if (st.over !== st.gid) (st.over = st.gid), sfx(api, (v.win || []).includes(api.me) ? "win" : "reveal");
      if (document.pointerLockElement) document.exitPointerLock();
    }
    set(el, "msg", m).hidden = !m;
  }
  function finalHTML(v) {
    const F = v.final || [];
    return `<div class="frx fr-final"><h2>معركة <b>القناصين</b></h2><h3>${v.tm ? ((v.win || []).length === F.length ? "🤝 تعادل" : "👑 " + esc(N.teamName((F.find((r) => (v.win || []).includes(r.pid)) || F[0] || { t: 0 }).t))) : `👑 ${esc(F[0] ? F[0].nm : "")}`}</h3><table><thead><tr><th>#</th><th>اللاعب</th><th>إقصاءات</th><th>مرات طاح</th></tr></thead><tbody>${F.map((r, i) => `<tr class="${(v.win || []).includes(r.pid) ? "win" : ""}" style="--tc:${TC[r.t]}"><td>${i + 1}</td><td><img src="${avI(r.av)}" alt=""> ${esc(r.nm)}</td><td>${r.k}</td><td>${r.d}</td></tr>`).join("")}</tbody></table></div>`;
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
    if (!window.TFM_CHAR) await loadScript("js/char3d.js" + b);
    if (!window.TFM_CINE) await loadScript("js/cine3d.js" + b);
    if (!window.SNB3D) await loadScript("js/snb3d.js" + b);
  }
  function drop(st) {
    st.tok = (st.tok || 0) + 1;
    try {
      st.g3 && st.g3.dispose();
    } catch (e) {}
    st.g3 = null;
    try {
      document.pointerLockElement && document.exitPointerLock();
    } catch (e) {}
  }
  async function init3d(el) {
    const st = el._st,
      tok = (st.tok = (st.tok || 0) + 1),
      ld = el.querySelector('[data-fr="load"]');
    try {
      await load3d();
      if (st.tok !== tok || !el.isConnected) return;
      st.g3 = window.SNB3D.create(window.THREE, el.querySelector(".fr-cv"), SIM);
      ld.hidden = true;
    } catch (e) {
      console.warn("snb3d", e);
      ld.innerHTML = "<b>⚠️ جهازك ما يدعم الرسم ثلاثي الأبعاد (WebGL)</b>";
    }
    let last = performance.now();
    const loop = (t) => {
      if (st.tok !== tok) return;
      if (!el.isConnected) return drop(st);
      requestAnimationFrame(loop);
      const dt = Math.min(0.1, Math.max(0.001, (t - last) / 1000));
      last = t;
      try {
        frame(el, dt);
      } catch (e) {
        console.error(e);
      }
    };
    requestAnimationFrame(loop);
  }
  function events(el) {
    const st = el._st,
      v = st.v,
      api = st.api,
      now = api.now(),
      me = api.me,
      nm = (id) => esc((v.ps.find((p) => p.pid === id) || {}).nm || "");
    (v.ev || []).forEach((e) => {
      if (e.i <= (st.evk || 0)) return;
      st.evk = e.i;
      if (now - e.t > 2000) return;
      if (e.k === "am" || e.k === "md") {
        if (e.a === me) sfx(api, e.k === "am" ? "bolt" : "sparkle"), buzz(40), pop(el, e.k === "am" ? `+${C.PACK} طلقات` : "✚ تعالجت", "near");
        return;
      }
      if (e.a !== me) {
        st.g3 && st.g3.tracer(e.o, e.e);
        (st.fx[e.a] = st.fx[e.a] || {}).fire = now;
        /* قريبة: طلقة كاملة، بعيدة: صدى */
        sfx(api, st.loc && Math.hypot(e.o[0] - st.loc.x, e.o[2] - st.loc.z) < 11 ? "sniper" : "sniperFar");
      }
      if (!e.b) return;
      (st.fx[e.b] = st.fx[e.b] || {}).hit = now;
      if (e.a === me) {
        st.mark = now;
        sfx(api, "hitmark");
        pop(el, e.kl ? `💀 أقصيت ${nm(e.b)}${e.hs ? " · رأس!" : ""}` : `🎯 أصبت ${nm(e.b)}`, "near");
      } else if (e.b === me) {
        sfx(api, "punch");
        buzz(e.kl ? 200 : 90);
        const h = el.querySelector('[data-fr="hurt"]');
        h.className = "sn-hurt";
        void h.offsetWidth;
        h.className = "sn-hurt on";
        if (e.kl) pop(el, `💀 ${nm(e.a)} أقصاك`, "bad");
      }
      if (e.kl) {
        st.feed = (st.feed || []).concat([[now, `${nm(e.a)} ${e.hs ? "🎯" : "🔫"} ${nm(e.b)}`]]).slice(-3);
      }
    });
  }
  const live = (st) => st.v && st.v.ph === "run" && st.loc && !st.menu && st.api.now() >= st.v.t0;
  const meDead = (st) => {
    const me = st.v.ps.find((p) => p.pid === st.api.me);
    return !me || !!me.dead;
  };
  function input(st) {
    const K = st.keys;
    return [cl(st.joy[0] + (K.r ? 1 : 0) - (K.l ? 1 : 0), -1, 1), cl(st.joy[1] + (K.u ? 1 : 0) - (K.d ? 1 : 0), -1, 1)];
  }
  function look(st, dx, dy, k) {
    const L = st.loc;
    if (!L || st.menu) return;
    let s = 0.0026 * CFG.sens * (k || 1);
    if (L.aim) s *= CFG.ssens * (L.zoom ? 0.55 : 1);
    if (st.near && isTouch() && CFG.assist) s *= 0.55;
    L.yaw -= dx * s;
    L.pit = cl(L.pit - dy * s * (CFG.inv ? -1 : 1), -1.1, 1.0);
  }
  function fire(el) {
    const st = el._st,
      L = st.loc,
      api = st.api,
      now = api.now();
    if (!live(st) || meDead(st)) return;
    if (L.sprint) {
      /* الإطلاق يوقف الركض، والطلقة بعد ما يرفع السلاح */
      L.sprint = 0;
      st.sprintLock = now + 220;
      st.fq = now + 225;
      return;
    }
    /* سحب الترباس: ما فيه طلقتين ورا بعض */
    if (now < (st.sprintLock || 0) || now - L.cd < C.RATE) return;
    if (L.rlT > now) return;
    if (L.am <= 0) {
      if (L.rs > 0) return doReload(el);
      sfx(api, "dry");
      return pop(el, "خلصت طلقاتك! خذ ذخيرة من الأرض", "bad");
    }
    L.cd = now;
    L.am--;
    L.fireT = now;
    const low = L.cr || L.slT > now;
    const eye = [L.x, L.y + (low ? C.EYEC : C.EYE), L.z];
    /* الهدف: وين تأشر الكاميرا، والطلقة من الشخصية (فالحاجز يحميها) */
    const T = st.g3 ? st.g3.target(st.v, api.me) : eye.map((v, i) => v + dirOf(L.yaw, L.pit)[i] * 40);
    const d = [T[0] - eye[0], T[1] - eye[1], T[2] - eye[2]],
      len = Math.hypot(...d) || 1;
    const moving = Math.hypot(L.vx, L.vz) > 0.5,
      sp = L.aim ? (moving ? 0.006 : 0.0008) : (moving ? 0.07 : 0.035) * (L.cr ? 0.7 : 1) * (L.gr ? 1 : 2);
    const dir = d.map((v) => +(v / len + (Math.random() - 0.5) * sp * 2).toFixed(4));
    /* ارتداد يرجع تدريجيًا */
    st.rec = (st.rec || 0) + (L.aim ? 0.05 : 0.075);
    sfx(api, "sniper");
    buzz(45);
    /* الترباس بعد الطلقة */
    if (L.am > 0) setTimeout(() => el.isConnected && st.loc === L && sfx(api, "bolt"), 520);
    const wall = rayWorld(eye, dir, 60);
    st.g3 && st.g3.tracer(eye, eye.map((v, i) => v + dir[i] * wall), 1);
    api.send("shot", { n: L.spn, t: Math.round(now), lag: Math.round(st.lag || 100), o: eye.map((v) => +v.toFixed(2)), d: dir });
    if (L.am <= 0 && L.rs > 0) L.rlT = now + C.RELOAD;
  }
  function doReload(el) {
    const st = el._st,
      L = st.loc,
      now = st.api.now();
    if (!live(st) || meDead(st) || L.rlT > now || L.am >= C.MAG || L.rs <= 0) return;
    L.rlT = now + C.RELOAD;
    sfx(st.api, "bolt");
    st.api.send("rld", { n: L.spn });
  }
  function setScope(st, on) {
    const L = st.loc;
    if (!L || !!L.aim === !!on) return;
    L.aim = on ? 1 : 0;
    L.zoom = 0;
    if (on) (L.aimAt = st.api.now()), (L.sprint = 0), sfx(st.api, "click");
  }
  /* الزحلقة (مثل كود): دفعة سريعة وأنت منخفض، تقدر تطلق خلالها، والقفز يقطعها */
  function slide(st) {
    const L = st.loc,
      now = st.api.now();
    if (!L || !live(st) || meDead(st) || !L.gr || now < (L.slCd || 0)) return false;
    const [fx, fz] = input(st),
      s = Math.sin(L.yaw),
      c = Math.cos(L.yaw);
    let dx = fx * c - fz * s,
      dz = -fx * s - fz * c,
      l = Math.hypot(dx, dz);
    if (l < 0.2) (dx = -s), (dz = -c), (l = 1); /* واقف؟ تتزحلق لقدام */
    L.sdx = dx / l;
    L.sdz = dz / l;
    L.slT = now + C.SLIDET;
    L.slCd = now + C.SLIDET + C.SLIDECD;
    L.sprint = 0;
    L.cr = 0;
    return true;
  }
  function press(el, k, down) {
    const st = el._st,
      L = st.loc;
    if (k === "gear") return down && setPanel(el);
    if (!L || !st.v || st.v.ph !== "run" || st.menu) return;
    if (k === "fire" || k === "fire2") {
      /* قنص: طلقة وحدة لكل ضغطة. باللمس: تعليق الزر يفتح السكوب والرفع يطلق */
      if (!isTouch() || !CFG.hold || L.aim) down && fire(el);
      else if (down) st.fd = { t: st.api.now(), sc: 0 };
      if (!down && st.fd) {
        const sc = st.fd.sc;
        st.fd = null;
        fire(el);
        if (sc) st.unsc = st.api.now() + 420;
      }
    } else if (k === "aim") {
      st.unsc = 0;
      setScope(st, CFG.aimT || isTouch() ? (down ? !L.aim : L.aim) : down);
    } else if (down && k === "zoom") setScope(st, !L.aim);
    else if (down && k === "jump") (st.jump = st.api.now()), (L.cr = 0), (L.slT = 0);
    else if (down && k === "slide") slide(st);
    else if (k === "crouch") {
      if (down && L.sp && slide(st)) return;
      if (L.slT > st.api.now()) return;
      if (CFG.crT) down && (L.cr ^= 1);
      else L.cr = down ? 1 : 0;
      if (L.cr) L.sprint = 0;
    } else if (down && k === "sprint") (L.sprint ^= 1), L.sprint && ((L.cr = 0), (L.aim = L.zoom = 0));
    else if (down && k === "reload") doReload(el);
  }
  function frame(el, dt) {
    const st = el._st,
      v = st.v,
      api = st.api,
      now = api.now(),
      run = v.ph === "run",
      ts = run ? (now - v.t0) / 1000 : 0;
    if (v.ph === "ready" || !st.gid) {
      st.g3 && st.g3.update({ dt, P: [], me: null, med: [0, 0] });
      return;
    }
    let ct = "";
    if (run && ts < 0.9) ct = ts < 0 ? String(Math.ceil(-ts)) : "قتال!";
    if (st.cdn !== ct) {
      st.cdn = ct;
      const cd = el.querySelector('[data-fr="cd"]');
      cd.textContent = ct;
      cd.className = "fr-cd" + (ct ? " on" : "") + (ct.length > 1 ? " go" : "");
      if (/^\d$/.test(ct)) sfx(api, "count");
      else if (ct) sfx(api, "go");
    }
    const mine = v.ps.find((p) => p.pid === api.me),
      L = st.loc;
    let crouching = 0;
    if (L && mine) {
      if (mine.spn !== L.spn) {
        const yaw0 = Math.atan2(mine.s[1], mine.s[2]);
        spawn(st, mine);
        st.loc.yaw = yaw0;
      }
      const P = st.loc;
      /* الذخيرة من الهوست، مع توقعنا المحلي */
      if (now - P.cd > 900 && now > (P.syn || 0)) {
        P.am = mine.am;
        P.rs = mine.rs;
        P.rlT = mine.rl || (P.rlT > now && mine.am < C.MAG && mine.rs > 0 ? P.rlT : 0);
      }
      if (P.rlT && now >= P.rlT) {
        const n = Math.min(C.MAG - P.am, P.rs);
        P.rlT = 0;
        P.am += n;
        P.rs -= n;
        P.syn = now + 500; /* نعطي الهوست لحظة يأكد */
      }
      if (mine.dead) (P.aim = 0), (st.fd = null), (st.fq = 0);
      if (st.fq && now >= st.fq) (st.fq = 0), fire(el);
      if (st.fd && !st.fd.sc && now - st.fd.t > 170) (st.fd.sc = 1), setScope(st, 1);
      if (st.unsc && now >= st.unsc) (st.unsc = 0), setScope(st, 0);
      /* مساعدة اللمس: سحبة خفيفة للخصم الظاهر القريب من النقطة */
      if (st.g3 && isTouch() && CFG.assist && !mine.dead) {
        const A = st.g3.assist(api.me, P.aim ? 0.07 : 0.1);
        if (A) {
          const q = Math.min(1, dt * (P.aim ? 2.6 : 1.6));
          P.yaw += A[0] * q;
          P.pit += A[1] * q;
        }
      }
      /* الارتداد يرفع النظر ويرجع تدريجيًا */
      st.rec = (st.rec || 0) * Math.exp(-dt * 6);
      if (run && ts >= 0 && !mine.dead) {
        let [fx, fz] = input(st);
        const full = st.joy[1] > 0.95 && Math.hypot(...st.joy) > 0.98 && st.runJ;
        let sliding = P.slT > now;
        const sprint = !sliding && (P.sprint || st.keys.shift || full) && fz > 0.3 && !P.aim && !st.fd && !P.cr && now >= (st.sprintLock || 0);
        if (P.sprint && !st.keys.shift && Math.hypot(fx, fz) < 0.2) P.sprint = 0;
        P.sp = sprint;
        const jump = st.jump && now - st.jump < 150;
        if (jump && P.gr) (P.slT = 0), (sliding = false);
        if (sliding) P.sv = C.CROUCH + (C.SLIDE - C.CROUCH) * Math.min(1, ((P.slT - now) / C.SLIDET) * 1.25);
        const mode = sliding ? 4 : sprint ? 2 : P.cr ? 1 : P.aim ? 3 : 0;
        if (jump && P.gr) st.jump = 0;
        const wasAir = !P.gr,
          wasG = P.gr;
        const n = Math.max(1, Math.ceil(dt / (1 / 90)));
        for (let i = 0; i < n; i++) step(P, fx, fz, P.yaw, mode, jump && i === 0, dt / n);
        if (wasG && jump) sfx(api, "jumpUp");
        if (wasAir && P.gr) sfx(api, "land");
        const pn = performance.now();
        if (pn - P.sent > (api.ms ? api.ms() : 100)) {
          P.sent = pn;
          P.q.push([Math.round(now), +P.x.toFixed(2), +P.z.toFixed(2), +P.vx.toFixed(2), +P.vz.toFixed(2), +P.y.toFixed(2)]);
          P.q = P.q.slice(-2);
          const M = { n: P.spn, s: P.q, yaw: +P.yaw.toFixed(3), pit: +P.pit.toFixed(3), fl: (P.cr || sliding ? 1 : 0) | (sliding ? 32 : 0) | (P.aim ? 2 : 0) | (sprint ? 4 : 0) | (P.rlT > now ? 8 : 0) | (P.gr ? 0 : 16) };
          if (api.fast) api.fast("mv", M);
          else api.send("mv", M);
        }
      }
      crouching = P.cr || P.slT > now;
    }
    /* اللاعبين */
    let lagS = 0,
      lagN = 0;
    const P = v.ps
      .filter((p) => p.i != null)
      .map((p) => {
        const F = st.fx[p.pid] || (st.fx[p.pid] = {}),
          me = p.pid === api.me && !!st.loc,
          o = { id: p.pid, me, col: COL[p.i], nm: p.nm, hp: p.hp, dead: p.dead ? Math.max(0.01, (C.RESP - (p.dead - now)) / 1000) : 0, prot: now < p.prot, fire: (now - (F.fire || 0)) / 1000, hit: (now - (F.hit || 0)) / 1000, win: v.ph === "over" && (v.win || []).includes(p.pid) };
        if (me) {
          const Q = st.loc;
          Object.assign(o, { x: Q.x, y: Q.y, z: Q.z, vx: Q.vx, vz: Q.vz, yaw: Q.yaw, pit: Q.pit + (st.rec || 0), cr: Q.cr || Q.slT > now, slide: Q.slT > now, aim: Q.aim, sprint: Q.sp, reload: Q.rlT > now, air: !Q.gr, fire: (now - Q.fireT) / 1000 });
        } else {
          const m = TFM_MV.at(st.mv, p.pid, p.s, now, { ex: 0.25 });
          lagS += m[4];
          lagN++;
          F.y = F.y == null || Math.abs(F.y - p.s[5]) > 2 ? p.s[5] : F.y + (p.s[5] - F.y) * Math.min(1, dt * 16);
          F.yaw = F.yaw == null ? p.yaw : F.yaw + Math.atan2(Math.sin(p.yaw - F.yaw), Math.cos(p.yaw - F.yaw)) * Math.min(1, dt * 14);
          Object.assign(o, { x: m[0], y: F.y, z: m[1], vx: m[2], vz: m[3], yaw: F.yaw, pit: p.pit, cr: p.fl & 1, slide: p.fl & 32, aim: p.fl & 2, sprint: p.fl & 4, reload: p.fl & 8, air: p.fl & 16 });
        }
        return o;
      });
    if (lagN) st.lag = (st.lag || 100) + (lagS / lagN - (st.lag || 100)) * Math.min(1, dt * 3);
    const me = P.find((p) => p.me);
    st.g3 &&
      st.g3.update({
        dt,
        now,
        P,
        me,
        med: v.med || [0, 0],
        amo: v.amo || [],
        zoom: st.loc && st.loc.zoom,
        aim: me && !me.dead && st.loc.aim ? (now - st.loc.aimAt > C.SCOPE ? 2 : 1) : 0,
        cr: crouching,
      });
    /* الواجهة */
    const F = el.querySelector(".snb");
    const scope = !!(me && !me.dead && st.loc.aim && now - st.loc.aimAt > C.SCOPE);
    if (scope) set(el, "zm", st.loc.zoom ? "×6" : "×3");
    F.classList.toggle("scoped", scope);
    F.classList.toggle("aim", !!(me && st.loc.aim));
    F.classList.toggle("dead", !!(mine && mine.dead));
    F.classList.toggle("playing", run && !!st.loc);
    st.near = 0;
    if (st.g3 && me && !me.dead) st.near = st.g3.onEnemy(v, api.me);
    const X = el.querySelector('[data-fr="x"]');
    X.classList.toggle("on", !!st.near);
    X.classList.toggle("mk", now - (st.mark || 0) < 220);
    X.style.setProperty("--g", (me && !st.loc.aim ? 9 + Math.hypot(me.vx, me.vz) * 2 : 3) + (st.rec || 0) * 90 + "px");
    /* الترباس: النقطة تبهت لين تجهز الطلقة، والزر عليه عدّاد */
    const cdl = me ? Math.max(0, Math.min(1, 1 - (now - st.loc.cd) / C.RATE)) : 0;
    X.classList.toggle("wait", cdl > 0);
    const fb = el.querySelector(".sn-fire"),
      q9 = Math.round(cdl * 40) * 9;
    if (fb._q !== q9) (fb._q = q9), fb.style.setProperty("--cd", q9 + "deg");
    el.querySelector(".sn-aim").classList.toggle("on", !!(me && st.loc.aim));
    el.querySelector(".sn-crouch").classList.toggle("on", !!(me && st.loc.cr));
    el.querySelector(".sn-slide").classList.toggle("on", !!(me && st.loc.slT > now));
    /* الذخيرة قليلة؟ سهم على أقرب صندوق */
    const tip = el.querySelector('[data-fr="tip"]');
    let tp = null;
    if (me && !me.dead && run && st.g3 && !scope && st.loc.rs <= 0 && st.loc.am <= 2) {
      let bd = 99;
      AMMO.forEach(([x, z], i) => {
        const d = Math.hypot(me.x - x, me.z - z);
        if (!(v.amo || [])[i] && d < bd) (bd = d), (tp = [x, z, d]);
      });
    }
    if (tip.hidden !== !tp) tip.hidden = !tp;
    if (tp) {
      const p = st.g3.project(tp[0], 0.9, tp[1]);
      tip.style.left = p[0] + "%";
      tip.style.top = p[1] + "%";
      set(el, "tip", `${FIRE}<b>${Math.round(tp[2])}م</b>`);
    }
    if (mine && L) {
      const hp = el.querySelector('[data-fr="hp"]');
      if (hp._h !== mine.hp) (hp._h = mine.hp), (hp.firstChild.style.width = mine.hp + "%"), (hp.lastChild.textContent = "❤ " + mine.hp), hp.classList.toggle("low", mine.hp <= 40);
      const rl = st.loc.rlT > now;
      const A = set(el, "am", rl ? `<b>تلقيم…</b><i style="--p:${Math.round((1 - (st.loc.rlT - now) / C.RELOAD) * 20) * 5}%"></i>` : `<span>${Array.from({ length: C.MAG }, (_, i) => `<u class="${i < st.loc.am ? "on" : ""}"></u>`).join("")}</span><b>${st.loc.am}</b><small>/ ${st.loc.rs}</small>`);
      A.classList.toggle("low", st.loc.am + st.loc.rs <= 2);
      if (mine.dead) set(el, "msg", `<strong>💀 طحت</strong><small>ترجع بعد ${Math.max(1, Math.ceil((mine.dead - now) / 1000))}</small>`).hidden = false;
      else if (run) set(el, "msg", "").hidden = true;
    }
    if (run && now - (st.hudT || 0) > 200) {
      st.hudT = now;
      const left = Math.max(0, Math.ceil((v.until - Math.max(now, v.t0)) / 1000));
      set(el, "tm", `⏱ ${Math.floor(left / 60)}:${String(left % 60).padStart(2, "0")}`);
      set(el, "score", v.tm ? [0, 1].map((t) => `<span style="--tc:${TC[t]}" class="${v.ps.some((p) => p.pid === api.me && p.t === t) ? "me" : ""}">${esc(N.teamName(t))} <b>${v.ps.reduce((a, p) => a + (p.t === t ? p.k || 0 : 0), 0)}</b></span>`).join("") + `<small>/${v.kills}</small>` : v.ps.slice().sort((a, b) => b.k - a.k).map((p) => `<span style="--tc:${COL[p.i]}" class="${p.pid === api.me ? "me" : ""}">${esc(p.nm)} <b>${p.k}</b></span>`).join("") + `<small>/${v.kills}</small>`);
      set(el, "feed", (st.feed || []).filter((f) => now - f[0] < 4500).map((f) => `<div>${f[1]}</div>`).join(""));
      const lock = el.querySelector('[data-fr="lock"]');
      lock.hidden = isTouch() || !L || st.menu || !!document.pointerLockElement || st.noLock;
    }
  }
  function bind(el) {
    if (el._snB) return;
    el._snB = 1;
    const st = el._st;
    const KM = { KeyA: "l", ArrowLeft: "l", KeyD: "r", ArrowRight: "r", KeyW: "u", ArrowUp: "u", KeyS: "d", ArrowDown: "d", ShiftLeft: "shift", ShiftRight: "shift" };
    const BK = { KeyC: "crouch", ControlLeft: "crouch", ControlRight: "crouch", KeyR: "reload", KeyQ: "zoom", KeyV: "slide" };
    const off = () => {
      document.removeEventListener("keydown", kd);
      document.removeEventListener("keyup", ku);
      document.removeEventListener("mousemove", mm);
      window.removeEventListener("mouseup", mu);
      window.removeEventListener("beforeunload", bu);
      window.removeEventListener("devicemotion", gy);
    };
    const on = () => st.key === "live" && st.v && st.v.ph === "run";
    const kd = (e) => {
      if (!el.isConnected) return off();
      if (!on() || (e.target && /INPUT|TEXTAREA|SELECT/.test(e.target.tagName))) return;
      if (KM[e.code]) e.preventDefault(), (st.keys[KM[e.code]] = 1);
      else if (e.code === "Space") e.preventDefault(), !e.repeat && press(el, "jump", 1);
      else if (BK[e.code]) e.preventDefault(), !e.repeat && press(el, BK[e.code], 1);
    };
    const ku = (e) => {
      if (KM[e.code]) st.keys[KM[e.code]] = 0;
      else if (BK[e.code] === "crouch" && !CFG.crT) press(el, "crouch", 0);
    };
    /* Ctrl+W يقفل التبويب: نطلب تأكيد وأنت وسط المعركة */
    const bu = (e) => {
      if (el.isConnected && on() && !isTouch()) (e.preventDefault(), (e.returnValue = ""));
    };
    const locked = () => document.pointerLockElement && el.contains(document.pointerLockElement);
    let sm = [0, 0];
    const mm = (e) => {
      if (!el.isConnected) return off();
      if (!locked() || Math.abs(e.movementX) > 400 || Math.abs(e.movementY) > 400) return;
      let dx = e.movementX,
        dy = e.movementY;
      if (CFG.smooth) (sm = [sm[0] * 0.5 + dx * 0.5, sm[1] * 0.5 + dy * 0.5]), ([dx, dy] = sm);
      look(st, dx, dy, 0.8);
    };
    const mu = (e) => {
      if (e.button === 2 && !CFG.aimT) press(el, "aim", 0);
    };
    const gy = (e) => {
      if (!el.isConnected) return off();
      if (!CFG.gyro || !on() || !st.loc) return;
      const r = e.rotationRate;
      if (!r) return;
      const ang = (screen.orientation && screen.orientation.angle) || window.orientation || 0,
        dt = Math.min(0.05, (e.interval > 1 ? e.interval / 1000 : e.interval) || 0.016);
      /* بالطول: beta ميل، gamma لفة · بالعرض يتبدلون */
      let yaw = r.gamma || 0,
        pit = r.beta || 0;
      if (ang === 90) (yaw = -(r.beta || 0)), (pit = r.gamma || 0);
      else if (ang === -90 || ang === 270) (yaw = r.beta || 0), (pit = -(r.gamma || 0));
      const k = (Math.PI / 180) * dt * CFG.gsens * (st.loc.aim ? CFG.ssens : 1);
      st.loc.yaw += yaw * k;
      st.loc.pit = cl(st.loc.pit + pit * k, -1.1, 1.0);
    };
    document.addEventListener("keydown", kd);
    document.addEventListener("keyup", ku);
    document.addEventListener("mousemove", mm);
    window.addEventListener("mouseup", mu);
    window.addEventListener("beforeunload", bu);
    window.addEventListener("devicemotion", gy);
    window.addEventListener("blur", () => (st.keys = {}));
    /* اللمس: كل إصبع له دور، فتقدر تمشي وتلف وتطلق بنفس الوقت */
    let jp = null;
    const fingers = new Map();
    const joy = (e) => {
      let dx = (e.clientX - jp.x) / jp.R,
        dy = (e.clientY - jp.y) / jp.R;
      const m = Math.hypot(dx, dy);
      st.runJ = -dy > Math.abs(dx) * 1.2 && m > 1.35;
      if (m > 1) (dx /= m), (dy /= m);
      jp.j.querySelector("i").style.transform = `translate(${dx * jp.R * 0.7}px,${dy * jp.R * 0.7}px)`;
      jp.j.classList.toggle("run", !!st.runJ);
      st.joy = m < 0.15 ? [0, 0] : [dx, -dy];
    };
    el.addEventListener("pointerdown", (e) => {
      const stg = e.target.closest(".fr-stage");
      if (!stg) return;
      if (e.target.closest(".sn-set,.fr-load")) return;
      const b = e.target.closest("[data-b]"),
        ed = el.querySelector(".snb").classList.contains("edit");
      if (ed) {
        const t = e.target.closest(".sn-b,.fr-joy");
        if (t) e.preventDefault(), fingers.set(e.pointerId, { drag: t });
        return;
      }
      /* الماوس بحدث mousedown: يوصل كليك يسار واليمين معلّق (سكوب + طلقة) */
      if (e.pointerType === "mouse") {
        if (st.noLock && e.button === 0) fingers.set(e.pointerId, { x: e.clientX, y: e.clientY });
        return;
      }
      e.preventDefault();
      if (b) {
        const k = b.dataset.b;
        press(el, k, 1);
        b.classList.add("down");
        /* السحب من زر الإطلاق يلف الكاميرا بعد */
        fingers.set(e.pointerId, { k, el: b, x: e.clientX, y: e.clientY });
      } else if (e.target.closest('[data-fr="jz"],[data-fr="joy"]') && !jp) {
        const j = el.querySelector('[data-fr="joy"]'),
          s = stg.getBoundingClientRect(),
          R = j.offsetWidth / 2,
          x = Math.max(s.left + R + 4, Math.min(s.right - R, e.clientX)),
          y = Math.max(s.top + R, Math.min(s.bottom - R - 4, e.clientY));
        const custom = (CFG.huds[CFG.slot] || {}).joy;
        if (!custom) (j.style.left = x - s.left - R + "px"), (j.style.top = y - s.top - R + "px"), (j.style.bottom = "auto");
        const r = j.getBoundingClientRect();
        jp = { id: e.pointerId, j, x: custom ? r.left + R : x, y: custom ? r.top + R : y, R, custom };
        joy(e);
      } else fingers.set(e.pointerId, { x: e.clientX, y: e.clientY });
      try {
        stg.setPointerCapture(e.pointerId);
      } catch (x) {}
    });
    /* متصفح بدون لمس فيه إصبع؟ نتجاهل الماوس الوهمي بعد اللمس */
    let tch = 0;
    el.addEventListener("touchstart", () => (tch = Date.now()), { passive: true });
    el.addEventListener("mousedown", (e) => {
      if (Date.now() - tch < 900 || !e.target.closest(".fr-stage") || e.target.closest(".sn-set,.fr-load") || el.querySelector(".snb").classList.contains("edit")) return;
      const b = e.target.closest("[data-b]");
      if (b && b.dataset.b === "gear") return e.preventDefault(), setPanel(el);
      if (!on() || st.menu) return;
      e.preventDefault();
      if (!locked() && !st.noLock) {
        const cv = el.querySelector(".fr-cv");
        try {
          const p = cv.requestPointerLock();
          p && p.catch && p.catch(() => (st.noLock = 1));
        } catch (x) {
          st.noLock = 1;
        }
        if (!cv.requestPointerLock) st.noLock = 1;
        if (!st.noLock) return;
      }
      if (e.button === 2) press(el, "aim", 1);
      else if (e.button === 0) press(el, "fire", 1);
    });
    el.addEventListener("pointermove", (e) => {
      if (jp && e.pointerId === jp.id) return joy(e);
      const f = fingers.get(e.pointerId);
      if (!f) return;
      if (f.drag) {
        const s = el.querySelector('[data-fr="stage"]').getBoundingClientRect(),
          x = cl(((e.clientX - s.left - f.drag.offsetWidth / 2) / s.width) * 100, 0, 100 - (f.drag.offsetWidth / s.width) * 100),
          y = cl(((e.clientY - s.top - f.drag.offsetHeight / 2) / s.height) * 100, 0, 100 - (f.drag.offsetHeight / s.height) * 100);
        const L = CFG.huds[CFG.slot];
        L[f.drag.dataset.b || "joy"] = [+x.toFixed(1), +y.toFixed(1)];
        Object.assign(f.drag.style, { left: x + "%", top: y + "%", right: "auto", bottom: "auto" });
        return save();
      }
      if (f.x == null) return;
      look(st, e.clientX - f.x, e.clientY - f.y, e.pointerType === "mouse" ? 1 : 1.75 + Math.min(1.3, Math.hypot(e.clientX - f.x, e.clientY - f.y) * 0.05));
      f.x = e.clientX;
      f.y = e.clientY;
    });
    const up = (e) => {
      const f = fingers.get(e.pointerId);
      if (f) {
        if (f.k && !(f.k === "aim" && isTouch()) && !(f.k === "crouch" && CFG.crT)) e.type === "pointercancel" && f.k[0] === "f" ? (st.fd = null) : press(el, f.k, 0);
        f.el && f.el.classList.remove("down");
        fingers.delete(e.pointerId);
      }
      if (jp && e.pointerId === jp.id) {
        jp.j.querySelector("i").style.transform = "";
        jp.j.classList.remove("run");
        if (!jp.custom) jp.j.style.left = jp.j.style.top = jp.j.style.bottom = "";
        jp = null;
        st.joy = [0, 0];
        st.runJ = 0;
      }
    };
    el.addEventListener("pointerup", up);
    el.addEventListener("pointercancel", up);
    el.addEventListener("contextmenu", (e) => e.target.closest(".fr-stage") && e.preventDefault());
    el.addEventListener(
      "wheel",
      (e) => {
        if (!on() || !st.loc || !e.target.closest(".fr-stage") || e.target.closest(".sn-set")) return;
        e.preventDefault();
        if (st.loc.aim) st.loc.zoom = e.deltaY < 0 ? 1 : 0; /* ×3 / ×6 */
      },
      { passive: false },
    );
    el.addEventListener("input", (e) => {
      const k = e.target.dataset && e.target.dataset.s;
      if (!k) return;
      if (k === "scale" || k === "alpha") (CFG.huds[CFG.slot][k] = +e.target.value), layout(el);
      else CFG[k] = +e.target.value;
      save();
    });
    el.addEventListener("click", (e) => {
      const t = e.target.closest("[data-sw],[data-slot],[data-do]");
      if (!t) return;
      const F = el.querySelector(".snb"),
        p = el.querySelector('[data-fr="set"]');
      if (t.dataset.sw) {
        const k = t.dataset.sw;
        CFG[k] = CFG[k] ? 0 : 1;
        /* آيفون يطلب إذن الحساس من ضغطة */
        if (k === "gyro" && CFG.gyro && window.DeviceMotionEvent && DeviceMotionEvent.requestPermission)
          DeviceMotionEvent.requestPermission()
            .then((r) => r !== "granted" && ((CFG.gyro = 0), save(), setPanel(el)))
            .catch(() => ((CFG.gyro = 0), save()));
        save();
        layout(el);
        setPanel(el);
      } else if (t.dataset.slot) (CFG.slot = +t.dataset.slot), save(), layout(el), setPanel(el);
      else if (t.dataset.do === "reset") (CFG.huds[CFG.slot] = {}), save(), layout(el), setPanel(el);
      else if (t.dataset.do === "edit") {
        F.classList.add("edit");
        p.innerHTML = `<b>اسحب الأزرار لمكانها</b><button type="button" data-do="done" class="sn-ok">تم</button>`;
      } else {
        F.classList.remove("edit");
        p.hidden = true;
        st.menu = 0;
      }
    });
  }
  window.TFM_SNB = SIM;
})();
