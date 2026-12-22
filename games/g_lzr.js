/* =====================================================================
   ساحة الليزر 🔫 — كل لاعب يختار مكانه وزاوية مسدسه بالسر خلال 10 ثواني،
   بعدين ينكشف الكل وينطلق الليزر من الجميع بنفس اللحظة. اللي يقطع الشعاع جسمه يطلع.
   الساحة تتقلص كل جولة لين يبقى فائز.

   القواعد المعتمدة (المواصفات طلبت تحديدها):
   • الشعاع مستقيم من المسدس بالزاوية المثبتة بالضبط، ويكمل لين نهاية الماب ويخترق كل خصم في طريقه،
     وما يوقفه إلا الحاجز.
   • المابات: 1 نيون بدون أي حواجز ← 2 حصن (جدران وأعمدة وصناديق) ← 3 مرايا تعكس الليزر. ماب 2 و3 يتبدل توزيعهم كل جولة.
     كل ماب يكمل (والساحة تتقلص) لين يبقى آخر ناجي، وبعدها يرجع الكل ويبدأ الماب اللي بعده.
     اللي يفوز بمابين يحسمها. وإذا تعادلوا بعد الماب الثالث، يفوز صاحب آخر ماب.
   • كرات القوة: كل جولة تطلع كرتين على الأرض، واللي يمشي عليها ياخذ قوتها هالجولة بس (وكل لاعب ياخذها لحاله):
     🔱 ليزر ثلاثي · ↔️ ليزر من الجهتين · 🪃 ليزر يرتد من حافة الساحة. لو أخذت الثانية تتبدل.
   • ما فيه تصويب آلي ولا تتبع، وما يتغير شي بعد التثبيت.
   • الإصابات تنجمع أول، والإقصاء دفعة وحدة (اللي انصاب يطلق برضو).
   • الفرق: النيران الصديقة مطفية.
   • إذا طاح الكل بنفس الجولة: تنعاد الجولة لنفس اللاعبين. وإذا تكرر 3 مرات = تعادل (الكل فايز، بدون قرعة).
   • إذا ما انصاب أحد: الساحة تتقلص وتكمل. بعد 8 جولات بدون حسم = تعادل بين الباقين.
   • تقلص الساحة: 100% ← 85% ← 72% ← 60% (حجم البداية القديم) ← 48% ← 37% ← 28%، مع تحذير بالحد الجديد قبلها. اللي برا الحدود الجديدة ينسحب لداخلها (ما يطلع)،
     واللي داخل حاجز ينزاح لأقرب مكان فاضي. الماب الجديد يبدأ بحجمه الكامل.
   • انتهى الوقت بدون «تثبيت» = يتثبت على آخر مكان وزاوية وصلت.

   الموثوقية: جهاز الهوست هو المرجع. المواقع والزوايا ما تنرسل لأحد قبل الكشف،
   والهوست يتحقق من السرعة والحدود ويرفض أي تعديل بعد التثبيت.
   ===================================================================== */
(function () {
  "use strict";
  const N = window.NET;
  if (!N) return;
  const { esc, TC } = N;
  const R0 = 10; /* نصف قطر الساحة (كان 6: الشخصيات كانت كبيرة على الماب) */
  const PR = 0.55; /* نصف قطر جسم اللاعب (موحّد للكل) */
  const SPD = 3.4; /* أقصى سرعة (وحدة/ثانية) */
  const PREP = 10000,
    CD = 3000;
  const SHRINK = [1, 0.85, 0.72, 0.6, 0.48, 0.37, 0.28];
  const MAPS = ["", "ساحة النيون", "الحصن المتحرك", "متاهة المرايا"];
  const PW = {
    tri: { i: "🔱", t: "ليزر ثلاثي", c: "#ffd23f" },
    back: { i: "↔️", t: "ليزر من الجهتين", c: "#ff7ad9" },
    edge: { i: "🪃", t: "ليزر يرتد من الحافة", c: "#7dff8a" },
  };
  const PICK = 0.95; /* مسافة أخذ الكرة */
  const NMAP = 3,
    BEST = 2; /* عدد المابات اللي تحسم الفوز */
  const T_REV = 400,
    T_FIRE = 2000,
    T_END = 4600; /* من بداية الكشف */
  const MAXR = 9,
    MAXWIPE = 3,
    WIN_PTS = 100;
  const av = (k) => (k ? "img/ui/av_" + String(k).replace(/[^a-z]/g, "") + ".webp" : "img/duck.webp");
  const rint = (k) => {
    try {
      const a = new Uint32Array(1);
      crypto.getRandomValues(a);
      return a[0] % k;
    } catch (e) {
      return Math.floor(Math.random() * k);
    }
  };
  const rad = (G) => R0 * SHRINK[Math.min(SHRINK.length - 1, G.rk)];
  const team = () => N.MODE && N.MODE.md !== "ind";
  /* الحواجز: توزيع متناظر كل 120° (عادل للكل). المواقع نسبة من نصف قطر الساحة الحالي، وكل ما صغرت الساحة تقل الحواجز */
  /* كل جولة الماب يتبدل شكله: 3 توزيعات تدور بالترتيب، وكل مرة يلف كم درجة (ما تحفظ مكان وحد) */
  function coversFor(mp, R, rd) {
    if (mp < 2) return [];
    const out = [];
    rd = Math.max(1, rd | 0);
    const V = (rd - 1) % 3,
      turn = (rd - 1) * 23;
    const z = Math.max(0.85, Math.min(1.5, (R / 6) * 1.15));
    const at = (deg, rr, w, h, rot, k) => {
      const th = (deg * Math.PI) / 180;
      out.push({ x: +(Math.cos(th) * rr * R).toFixed(3), y: +(Math.sin(th) * rr * R).toFixed(3), w: +(w * z).toFixed(3), h: +(h * z).toFixed(3), r: +(th + Math.PI / 2 + (rot || 0)).toFixed(4), k });
    };
    const H = Math.PI / 2;
    [90 + turn, 210 + turn, 330 + turn].forEach((d) => {
      if (mp === 3) {
        /* الساحة صغرت: مراية وحدة لكل جهة */
        if (R < 4) return at(d, 0.55, 0.9, 0.18, V ? -0.6 : 0.6, "m");
        if (V === 0) {
          /* المروحة: مرايا مايلة بالوسط وقوس مرايا على الأطراف */
          at(d, 0.34, 1.5, 0.18, 0.75, "m");
          at(d + 60, 0.76, 1.7, 0.18, 0, "m");
          if (R > 5.5) at(d, 0.78, 0.6, 0.6, 0.78, "p");
        } else if (V === 1) {
          /* النجمة: مرايا شعاعية تقسم الساحة، وعمود بينها */
          at(d, 0.5, 1.9, 0.18, H, "m");
          at(d + 60, 0.46, 0.6, 0.6, 0.78, "p");
          if (R > 5.5) at(d + 60, 0.82, 1.4, 0.18, 0.4, "m");
        } else {
          /* المثلث: مثلث مرايا بالوسط ومرايا متقابلة برا */
          at(d, 0.27, 1.25, 0.18, 0, "m");
          at(d + 38, 0.66, 1.3, 0.18, 0.9, "m");
          if (R > 5.5) at(d - 38, 0.78, 1.3, 0.18, -0.9, "m");
        }
        return;
      }
      if (R < 4) return at(d, 0.55, 0.62, 0.62, 0.2, "c");
      if (V === 0) {
        /* الحصن: جدران حول الوسط، وبوابات برا */
        at(d, 0.3, 1.7, 0.32, 0, "w");
        at(d + 60, 0.5, 0.6, 0.6, 0.78, "p");
        if (R > 5.5) at(d + 25, 0.78, 1.3, 0.3, 0, "w"), at(d - 25, 0.78, 0.62, 0.62, 0.3, "c");
      } else if (V === 1) {
        /* المروحة: جدران طويلة شعاعية وصناديق بينها */
        at(d, 0.52, 2.1, 0.32, H + 0.35, "w");
        at(d + 60, 0.3, 0.62, 0.62, 0.4, "c");
        if (R > 5.5) at(d + 60, 0.76, 1.3, 0.3, 0.3, "w");
      } else {
        /* الأعمدة: غابة أعمدة وجدار قصير */
        at(d, 0.3, 0.56, 0.56, 0.78, "p");
        at(d + 60, 0.54, 1.3, 0.32, 0, "w");
        at(d + 12, 0.64, 0.56, 0.6, 0.78, "p");
        if (R > 5.5) at(d, 0.82, 0.62, 0.62, 0.2, "c"), at(d + 36, 0.86, 0.5, 0.5, 0.78, "p");
      }
    });
    return out;
  }
  /* إزاحة نقطة (لاعب) برا الحواجز */
  function pushOut(x, y, cov) {
    for (let it = 0; it < 3; it++)
      cov.forEach((b) => {
        const c = Math.cos(-b.r),
          s = Math.sin(-b.r);
        const dx = x - b.x,
          dy = y - b.y;
        const lx = dx * c - dy * s,
          ly = dx * s + dy * c;
        const ex = b.w / 2 + PR,
          ey = b.h / 2 + PR;
        if (Math.abs(lx) < ex && Math.abs(ly) < ey) {
          let nx = lx,
            ny = ly;
          if (ex - Math.abs(lx) < ey - Math.abs(ly)) nx = Math.sign(lx || 1) * ex;
          else ny = Math.sign(ly || 1) * ey;
          const c2 = Math.cos(b.r),
            s2 = Math.sin(b.r);
          x = b.x + nx * c2 - ny * s2;
          y = b.y + nx * s2 + ny * c2;
        }
      });
    return [x, y];
  }
  /* أول حاجز يصطدم فيه الشعاع: المسافة واتجاه السطح (للانعكاس) */
  function rayCover(ox, oy, dx, dy, cov) {
    let best = null;
    cov.forEach((b) => {
      const c = Math.cos(b.r),
        s = Math.sin(b.r);
      const px = ox - b.x,
        py = oy - b.y;
      const L = [px * c + py * s, -px * s + py * c],
        U = [dx * c + dy * s, -dx * s + dy * c],
        E = [b.w / 2, b.h / 2];
      let t0 = -Infinity,
        t1 = Infinity,
        ax = 0;
      for (let i = 0; i < 2; i++) {
        if (Math.abs(U[i]) < 1e-9) {
          if (Math.abs(L[i]) > E[i]) return;
          continue;
        }
        const a = (-E[i] - L[i]) / U[i],
          d = (E[i] - L[i]) / U[i];
        const lo = Math.min(a, d);
        if (lo > t0) {
          t0 = lo;
          ax = i;
        }
        t1 = Math.min(t1, Math.max(a, d));
      }
      if (t0 > t1 || t0 <= 0.02 || (best && t0 >= best.t)) return;
      const sg = -Math.sign(U[ax]);
      best = { t: t0, k: b.k, nx: (ax ? -s : c) * sg, ny: (ax ? c : s) * sg };
    });
    return best;
  }
  /* مسار الشعاع كامل: لين حافة الساحة أو أول حاجز، والمرايا تعكسه (حتى 4 مرات). نفس الحساب لخط التصويب وللإطلاق */
  function beamPath(x, y, a, R, cov, eb) {
    const segs = [];
    let dx = Math.cos(a),
      dy = Math.sin(a),
      len = 0,
      stop = "";
    eb = eb || 0; /* كم مرة يرتد من حافة الساحة */
    for (let n = 0; n < 6; n++) {
      const b = x * dx + y * dy,
        c = x * x + y * y - R * R;
      let l = Math.max(0, -b + Math.sqrt(Math.max(0, b * b - c)));
      const h = rayCover(x, y, dx, dy, cov || []);
      const hit = h && h.t < l ? h : null;
      if (hit) l = hit.t;
      segs.push([+x.toFixed(3), +y.toFixed(3), +Math.atan2(dy, dx).toFixed(4), +l.toFixed(3)]);
      len += l;
      if (!hit) {
        if (!eb || n === 5) break;
        eb--;
        x += dx * l;
        y += dy * l;
        const r = Math.hypot(x, y) || 1,
          nx = -x / r,
          ny = -y / r,
          q = 2 * (dx * nx + dy * ny);
        dx -= q * nx;
        dy -= q * ny;
        x += nx * 0.01;
        y += ny * 0.01;
        continue;
      }
      if (hit.k !== "m" || n === 4) {
        stop = "c";
        break;
      }
      const q = 2 * (dx * hit.nx + dy * hit.ny);
      x += dx * l + hit.nx * 0.01;
      y += dy * l + hit.ny * 0.01;
      dx -= q * hit.nx;
      dy -= q * hit.ny;
    }
    return { segs, len: +len.toFixed(3), stop };
  }
  /* كل أشعة اللاعب حسب قوته */
  function shotPaths(x, y, a, R, cov, pw) {
    const A = pw === "tri" ? [a, a - 0.24, a + 0.24] : pw === "back" ? [a, a + Math.PI] : [a];
    return A.map((q) => beamPath(x, y, q, R, cov, pw === "edge" ? 2 : 0));
  }
  function mkOrbs(G) {
    const R = rad(G),
      cov = curCov(G),
      ks = Object.keys(PW),
      out = [];
    const alive = G.pl.filter((p) => G.al[p.pid]).map((p) => G.st[p.pid]);
    for (let t = 0; t < 200 && out.length < 2; t++) {
      const th = (rint(3600) / 1800) * Math.PI,
        r = Math.sqrt(rint(1000) / 1000) * (R - 1);
      const x = Math.cos(th) * r,
        y = Math.sin(th) * r;
      const [px, py] = pushOut(x, y, cov);
      if (Math.hypot(px - x, py - y) > 0.01) continue;
      if (out.some((o) => Math.hypot(o.x - x, o.y - y) < Math.min(3, R * 0.8))) continue;
      if (t < 120 && alive.some((s) => Math.hypot(s.x - x, s.y - y) < 1.8)) continue;
      const k = ks.splice(rint(ks.length), 1)[0];
      out.push({ k, x: +x.toFixed(2), y: +y.toFixed(2) });
    }
    return out;
  }
  const orbAt = (orbs, x, y, ex) => (orbs || []).find((o) => Math.hypot(o.x - x, o.y - y) < PICK + (ex || 0));
  const curCov = (G) => coversFor(G.mp || 1, rad(G), G.rd);

  function roster(ctx) {
    return N.SD().flatMap((t) => ctx.team(t).map((p) => ({ pid: p.pid, t, nm: p.name, av: p.av || "" })));
  }
  function newGame(G) {
    G.ph = "ready";
    G.gid = N.rid(6);
    G.pl = [];
    G.al = {};
    G.st = {};
    G.mp = 1;
    G.wn = {};
    G.lv = {};
    G.rd = 0;
    G.rk = 0;
    G.wipes = 0;
    G.out = {};
    G.hist = [];
    G.snap = null;
    G.applied = [];
    G.win = null;
  }
  /* بداية جولة تحضير: الساحة الحالية، والكل داخل حدودها */
  function prep(G, ctx, first) {
    const now = ctx.now();
    const R = rad(G);
    const alive = G.pl.filter((p) => G.al[p.pid]);
    if (first) {
      /* توزيع عادل: نقاط متساوية على دائرة 65% من الساحة بترتيب عشوائي */
      const off = rint(360) * (Math.PI / 180);
      const ord = alive.map((p, i) => [p, rint(1e6)]).sort((a, b) => a[1] - b[1]);
      ord.forEach(([p], i) => {
        const th = off + (i * 2 * Math.PI) / ord.length;
        G.st[p.pid] = { x: Math.cos(th) * R * 0.65, y: Math.sin(th) * R * 0.65, a: th + Math.PI, lk: 0, at: now };
      });
    }
    G.rd++;
    const cov = curCov(G);
    if (!first) {
      alive.forEach((p) => {
        const s = G.st[p.pid];
        const lim = R - PR - 0.2;
        const d = Math.hypot(s.x, s.y);
        if (d > lim) {
          s.x *= lim / d;
          s.y *= lim / d;
        }
        [s.x, s.y] = pushOut(s.x, s.y, cov);
        s.lk = 0;
        s.at = now;
      });
    }
    if (first) alive.forEach((p) => ([G.st[p.pid].x, G.st[p.pid].y] = pushOut(G.st[p.pid].x, G.st[p.pid].y, cov)));
    alive.forEach((p) => (G.st[p.pid].pw = ""));
    G.orbs = mkOrbs(G);
    G.ph = "prep";
    G.t0 = now + CD + (first && G.mp > 1 ? 1500 : 0);
    G.until = G.t0 + PREP;
    G.snap = null;
  }
  function allLocked(G) {
    return G.pl.every((p) => !G.al[p.pid] || (G.st[p.pid] && G.st[p.pid].lk));
  }
  /* الحساب: شعاع مستقيم يخترق الكل لين حافة الساحة */
  function resolve(G, ctx) {
    if (G.ph !== "prep") return false;
    const now = ctx.now();
    const R = rad(G);
    const alive = G.pl.filter((p) => G.al[p.pid]);
    const snap = alive.map((p) => {
      const s = G.st[p.pid];
      s.lk = 1;
      return { pid: p.pid, t: p.t, nm: p.nm, av: p.av, x: +s.x.toFixed(3), y: +s.y.toFixed(3), a: +s.a.toFixed(4), pw: s.pw || "" };
    });
    const hits = [];
    const gone = new Set();
    const cov = curCov(G);
    snap.forEach((S) => {
      const PS = shotPaths(S.x, S.y, S.a, R, cov, S.pw);
      Object.assign(S, PS[0]);
      S.ex = PS.slice(1); /* أشعة القوة الزايدة */
      S.hit = [];
      /* الشعاع يخترق كل خصم في طريقه ويكمل (الزميل ما ينصاب، وشعاعك ما يأذيك لو ارتد عليك) */
      snap.forEach((T) => {
        if (T.pid === S.pid) return;
        if (team() && T.t === S.t) return;
        const touch = PS.some((P) => P.segs.some(([x, y, a, l], n) => {
          const px = T.x - x,
            py = T.y - y;
          const u = px * Math.cos(a) + py * Math.sin(a);
          if (!n && u <= 0) return false;
          const v = Math.max(0, Math.min(l, u));
          return Math.hypot(px - v * Math.cos(a), py - v * Math.sin(a)) <= PR;
        }));
        if (!touch) return;
        S.hit.push(T.pid);
        hits.push([S.pid, T.pid]);
        gone.add(T.pid);
      });
    });
    const before = alive.length;
    G.snap = { R, pl: snap, at: now + T_REV, gone: [...gone], rd: G.rd, mp: G.mp, cov };
    G.ph = "show";
    G.showAt = now + T_REV;
    gone.forEach((pid) => {
      G.al[pid] = 0;
      G.out[pid] = G.rd;
    });
    const left = G.pl.filter((p) => G.al[p.pid]);
    const teamsLeft = [...new Set(left.map((p) => p.t))];
    let verdict = "";
    if (!left.length) {
      /* طاح الكل: تنعاد الجولة لنفس اللاعبين */
      G.wipes++;
      if (G.wipes >= MAXWIPE) {
        snap.forEach((S) => (G.al[S.pid] = 1));
        verdict = "tie";
        G.win = snap.map((S) => S.pid);
      } else {
        snap.forEach((S) => {
          G.al[S.pid] = 1;
          delete G.out[S.pid];
        });
        verdict = "replay";
      }
    } else if ((team() ? teamsLeft.length : left.length) === 1) {
      verdict = "win";
      G.win = left.map((p) => p.pid);
    } else if (G.rd >= MAXR) {
      verdict = "tie";
      G.win = left.map((p) => p.pid);
    } else verdict = gone.size ? "next" : "miss";
    if (verdict !== "replay") G.wipes = verdict === "next" || verdict === "miss" ? 0 : G.wipes;
    G.snap.v = verdict;
    G.snap.left = left.length;
    G.hist.push({ rd: G.rd, gone: [...gone], v: verdict, n: before });
    ctx.log(`🔫 ساحة الليزر · الجولة ${G.rd}: ${gone.size ? "طاح " + [...gone].map((pid) => (G.pl.find((p) => p.pid === pid) || {}).nm).join("، ") : "ما انصاب أحد"}`, "sys");
    if (G.win) {
      /* نهاية ماب: نسجل الفوز، وبعدها إما ماب جديد أو نهاية اللعبة */
      const seats = [...new Set(G.win.map((pid) => G.pl.find((p) => p.pid === pid).t))];
      if (seats.length === 1) G.wn[seats[0]] = (G.wn[seats[0]] || 0) + 1;
      /* كم صمد كل لاعب بهالماب (للمركز الثاني والثالث) */
      G.lv = G.lv || {};
      G.pl.forEach((p) => (G.lv[p.t] = (G.lv[p.t] || 0) + (G.al[p.pid] ? G.rd + 1 : G.out[p.pid] || 0)));
      const all = [...new Set(G.pl.map((p) => p.t))];
      const top = Math.max(0, ...all.map((t) => G.wn[t] || 0));
      G.snap.mw = seats;
      G.snap.more = top < BEST && G.mp < NMAP ? 1 : 0;
      ctx.log(`🔫 الماب ${G.mp} (${MAPS[G.mp]}): ${seats.length === 1 ? "فاز " + N.teamName(seats[0]) : "تعادل"}`, "sys");
      if (!G.snap.more) {
        let W = all.filter((t) => (G.wn[t] || 0) === top);
        if (W.length > 1 && seats.length === 1 && W.includes(seats[0])) W = seats;
        G.ws = W;
        G.win = G.pl.filter((p) => W.includes(p.t)).map((p) => p.pid);
        W.forEach((t) => {
          if (ctx.add(t, WIN_PTS, "ساحة الليزر: الفائز", `lzr:${G.gid}:${t}`)) G.applied.push([t, WIN_PTS]);
        });
      }
    }
    return true;
  }
  function after(G, ctx) {
    const v = G.snap && G.snap.v;
    if (v === "win" || v === "tie") {
      if (!G.snap.more) {
        G.ph = "final";
        return true;
      }
      G.mp++;
      G.rd = G.rk = G.wipes = 0;
      G.win = null;
      G.out = {};
      G.pl.forEach((p) => (G.al[p.pid] = 1));
      prep(G, ctx, true);
      return true;
    }
    if (v === "next" || v === "miss") G.rk = Math.min(SHRINK.length - 1, G.rk + 1);
    prep(G, ctx, v === "replay" && false);
    return true;
  }

  N.reg({
    id: "lzr",
    title: "ساحة الليزر",
    skin: "gx-lzr",
    /* مراكز الجائزة: عدد المابات اللي فاز فيها، وبعدها اللي صمد أكثر */
    standing(G) {
      const o = {};
      G.pl.forEach((p) => (o[p.t] = (G.wn[p.t] || 0) * 1000 + ((G.lv || {})[p.t] || 0)));
      return o;
    },
    preload: () => load3d().catch(() => {}),
    how: "كل لاعب عنده <b>10 ثواني</b> يختار فيها <b>مكانه</b> و<b>زاوية مسدسه</b> (360°) بالسر، ويضغط <b>«تثبيت»</b>. ما أحد يشوف مكان الثاني. بعدين ينكشف الكل و<b>ينطلق الليزر من الجميع بنفس اللحظة</b>: الشعاع مستقيم ويمشي لين نهاية الماب و<b>يخترق كل اللي في طريقه</b>، و<b>الحواجز توقفه</b>. الساحة <b>تتقلص كل جولة</b> و<b>آخر ناجي يفوز بالماب</b>، وبعدها يرجع الكل لماب جديد: <b>ساحة النيون</b> بدون حواجز ← <b>الحصن المتحرك</b> جدرانه تتغير كل جولة ← <b>متاهة المرايا</b> تعكس الليزر. اللي يفوز بمابين يحسمها. وبكل جولة تطلع <b>كرات قوة</b> على الأرض، امشِ عليها: 🔱 ليزر ثلاثي، ↔️ ليزر من الجهتين، 🪃 ليزر يرتد من الحافة. في الفرق ما تصيب زميلك.",
    defaults: () => ({}),
    setupHTML() {
      return `<div class="nx-opts"><b>القوانين</b><span>10 ثواني للتحضير · الشعاع يخترق كل اللي في طريقه والحواجز توقفه · ${team() ? "ما تصيب زميلك · " : ""}طاح الكل = تنعاد الجولة</span></div>`;
    },
    check(ctx) {
      const R = roster(ctx);
      if (R.length < 2) return "تحتاج لاعبين اثنين على الأقل";
      if (R.length > 6) return "تنلعب حتى 6 لاعبين";
      return "";
    },
    init(ctx) {
      const G = {};
      newGame(G);
      return G;
    },
    view(G, who, ctx) {
      const host = who.role === "host";
      const v = { ph: G.ph, rd: G.rd, R: rad(G), R0, pr: PR, spd: SPD, t0: G.t0, until: G.until, team: team() ? 1 : 0, nxt: R0 * SHRINK[Math.min(SHRINK.length - 1, G.rk + 1)], mp: G.mp || 1, wn: G.wn || {}, cov: G.ph === "prep" ? curCov(G) : [], orbs: G.ph === "prep" ? G.orbs || [] : [] };
      const list = G.ph === "ready" ? roster(ctx) : G.pl;
      v.ps = list.map((p) => ({ pid: p.pid, t: p.t, nm: p.nm, av: p.av, al: G.ph === "ready" ? 1 : G.al[p.pid] ? 1 : 0, lk: G.ph === "prep" && G.al[p.pid] && G.st[p.pid] && G.st[p.pid].lk ? 1 : 0, out: G.out[p.pid] || 0, on: ctx.online(p.pid) }));
      if (who.role === "player" && N.isSeat(who.side)) {
        const s = G.st[who.pid];
        const inR = G.ph === "ready" || G.pl.some((p) => p.pid === who.pid);
        v.me = { in: inR ? 1 : 0, al: G.ph === "ready" ? 1 : G.al[who.pid] ? 1 : 0, t: who.side };
        /* مكاني أنا بس (مكان الباقين ما ينرسل قبل الكشف) */
        if (s && G.ph === "prep") Object.assign(v.me, { x: s.x, y: s.y, a: s.a, lk: s.lk ? 1 : 0, pw: s.pw || "" });
      }
      if (G.snap && (G.ph === "show" || G.ph === "final")) {
        v.snap = G.snap;
        v.showAt = G.showAt;
      }
      if (G.ph === "final") {
        v.final = true;
        v.win = G.win;
        v.ws = G.ws;
        v.prize = WIN_PTS;
      }
      if (host) {
        v.status = list.map((p) => ({ pid: p.pid, sd: p.t, r: "", x: G.ph === "prep" ? (!G.al[p.pid] ? "طاح" : G.st[p.pid] && G.st[p.pid].lk ? "ثبّت ✓" : "يتحضّر…") : G.ph === "ready" ? "جاهز" : G.al[p.pid] ? "ناجي" : "طاح", ok: !!(G.st[p.pid] && G.st[p.pid].lk), now: G.ph === "prep" && G.al[p.pid] && !(G.st[p.pid] && G.st[p.pid].lk) }));
        v.ctl = G.ph === "ready" ? [{ c: "start", t: "▶ ابدأ ساحة الليزر" }] : G.ph === "prep" ? [{ c: "force", t: "⏭ اكشف الحين (الباقين يتثبتون)", ghost: true }] : G.ph === "final" ? [{ c: "redo", t: "🔁 إعادة اللعبة (تنسحب المكافأة)", ghost: true }] : [];
      }
      return v;
    },
    act(G, who, a, d, ctx) {
      if (a !== "pos" && a !== "lock") return "";
      if (!N.isSeat(who.side)) return "المتفرج يشاهد بس";
      if (G.ph !== "prep") return "";
      const s = G.st[who.pid];
      if (!s || !G.al[who.pid]) return "طحت، تابع";
      if (s.lk) return "ثبّتت قرارك";
      const now = ctx.now();
      if (now < G.t0 - 200) return "";
      if (now > G.until + 600) return "خلص الوقت";
      const x = +(d && d.x),
        y = +(d && d.y),
        ang = +(d && d.a);
      if ([x, y, ang].every(Number.isFinite)) {
        /* السرعة: ما يتعدى أقصى مسافة من آخر مكان مقبول */
        let nx = x,
          ny = y;
        const dt = Math.max(0, Math.min(now, G.until) - Math.max(s.at, G.t0)) / 1000;
        const mx = SPD * dt + 0.4;
        const dd = Math.hypot(nx - s.x, ny - s.y);
        if (dd > mx) {
          nx = s.x + ((nx - s.x) * mx) / dd;
          ny = s.y + ((ny - s.y) * mx) / dd;
        }
        const lim = rad(G) - PR - 0.05;
        const r = Math.hypot(nx, ny);
        if (r > lim) {
          nx *= lim / r;
          ny *= lim / r;
        }
        [nx, ny] = pushOut(nx, ny, curCov(G));
        s.x = nx;
        s.y = ny;
        const ob = orbAt(G.orbs, nx, ny, 0.3); /* سماحية لتأخير النت */
        if (ob) s.pw = ob.k;
        s.a = ((ang % (2 * Math.PI)) + 2 * Math.PI) % (2 * Math.PI);
        s.at = now;
      }
      if (a === "lock") {
        s.lk = 1;
        if (allLocked(G)) resolve(G, ctx);
      }
      return true;
    },
    ctl(G, c, d, ctx) {
      if (c === "start" && G.ph === "ready") {
        const R = roster(ctx);
        if (R.length < 2) return "تحتاج لاعبين اثنين على الأقل";
        G.pl = R.slice(0, 6);
        G.al = {};
        G.pl.forEach((p) => (G.al[p.pid] = 1));
        prep(G, ctx, true);
        ctx.log("🔫 ساحة الليزر: بدأت", "sys");
        return true;
      }
      if (c === "force" && G.ph === "prep") return resolve(G, ctx);
      if (c === "redo" && G.ph === "final") {
        (G.applied || []).forEach(([t, p]) => ctx.add(t, -p, "إعادة ساحة الليزر: سحب المكافأة"));
        newGame(G);
        return true;
      }
      return "";
    },
    tick(G, ctx) {
      const now = ctx.now();
      if (G.ph === "prep" && now > G.until + 300) return resolve(G, ctx);
      if (G.ph === "show" && now > G.showAt + T_END) return after(G, ctx);
      return false;
    },
    render(el, v, api) {
      const st = el._st || (el._st = {});
      st.v = v;
      st.api = api;
      if (!v || v.ph == null) {
        el.innerHTML = '<div class="lz"><p class="lz-muted">…</p></div>';
        return;
      }
      if (!el.querySelector(".lz")) {
        el.innerHTML = shell();
        bind(el);
        init3d(el, v);
      }
      /* مكاني المحلي: يبدأ من آخر قيمة من الهوست مع كل جولة جديدة */
      const me = v.me;
      const rk = v.ph + ":" + v.mp + ":" + v.rd;
      if (st.rk !== rk) {
        st.rk = rk;
        st.loc = me && me.x != null ? { x: me.x, y: me.y, a: me.a, lk: me.lk, pw: me.pw || "" } : null;
        st.sentAt = 0;
        st.ev = {};
      } else if (st.loc && me && me.lk && !st.loc.lk) st.loc.lk = 1;
      hud(el, v, api);
      loop(el);
    },
  });

  const sfx = (api, k) => {
    try {
      api.sfx[k] && api.sfx[k]();
    } catch (e) {}
  };
  function shell() {
    return `<div class="lz">
<header class="lz-hd"><h2 class="lz-title"><span aria-hidden="true">🔫</span> ساحة الليزر</h2><div class="lz-chip" data-lz="rd"></div><div class="lz-chip lz-time" data-lz="time"></div></header>
<div class="lz-main"><aside class="lz-side lz-sr" data-lz="r0"></aside><div class="lz-stage"><canvas class="lz-cv lz-3d" aria-label="ساحة الليزر"></canvas><div class="lz-load" data-lz="load" role="status"><i></i><b>جاري تجهيز الساحة…</b></div><div class="lz-ban" data-lz="ban" aria-live="polite"></div></div><aside class="lz-side lz-sl" data-lz="r1"></aside></div>
<div class="lz-ctl" data-lz="ctl"><div class="lz-pad lz-move" data-lz="move" aria-label="عصا الحركة"><i></i><span>تحرّك</span></div><button type="button" class="lz-lock" data-lz="lock">🔒 تثبيت الموقع والتصويب</button><div class="lz-pad lz-aim" data-lz="aim" aria-label="منطقة التصويب"><i></i><span>صوّب</span></div></div>
<p class="lz-help" data-lz="help"></p>
</div>`;
  }
  const stars = (v, t) => ((v.wn || {})[t] ? `<i class="lz-star" title="مابات فاز فيها">${"★".repeat(v.wn[t])}</i>` : "");
  /* ---------------- الواجهة النصية ---------------- */
  function hud(el, v, api) {
    const st = el._st;
    const me = v.me;
    /* الأسماء على جنبين الساحة: بالفرق الأزرق يمين والأحمر يسار، وبالفردي بالتناوب (وبالجوال تحت) */
    [0, 1].forEach((sd) => {
      const ros = el.querySelector(`[data-lz="r${sd}"]`);
      const ps = v.ps.filter((p, i) => (v.team ? p.t : i % 2) === sd);
      const h =
        (v.team ? `<h4 style="color:${TC[sd]}">${esc(N.teamName(sd))}${stars(v, sd)}</h4>` : "") +
        ps
          .map((p) => {
            const tag = !p.al ? '<i class="lz-tag out">💥 طاح</i>' : v.ph === "prep" ? (p.lk ? '<i class="lz-tag ok">🔒 ثبّت</i>' : '<i class="lz-tag">يتحضّر…</i>') : '<i class="lz-tag ok">ناجي</i>';
            return `<div class="lz-pc${p.al ? "" : " out"}${p.pid === api.me ? " me" : ""}" style="--tc:${colOf(st, v, p)}"><img src="${av(p.av)}" alt=""><b>${esc(p.nm)}</b>${v.team ? "" : stars(v, p.t)}${tag}</div>`;
          })
          .join("");
      if (ros._h !== h) {
        ros._h = h;
        ros.innerHTML = h;
      }
    });
    const rdEl = el.querySelector('[data-lz="rd"]');
    const rdt = v.rd ? `الماب ${v.mp}/${NMAP} · الجولة ${v.rd} · الساحة ${Math.round((v.R / v.R0) * 100)}%` : "استعداد";
    if (rdEl.textContent !== rdt) rdEl.textContent = rdt;
    const playing = v.ph === "prep" && me && me.in && me.al;
    el.querySelector('[data-lz="ctl"]').hidden = !playing;
    el.querySelector(".lz").classList.toggle("lz-playing", !!playing);
    const help = el.querySelector('[data-lz="help"]');
    const ht = playing ? "الجوال: العصا اليسار للحركة واليمين للتصويب (أو المس الساحة) · الكمبيوتر: WASD أو الأسهم للحركة، والماوس للتصويب، والمسافة للتثبيت" : "";
    if (help.textContent !== ht) help.textContent = ht;
  }
  /* ---------------- الرسم ---------------- */
  function loop(el) {
    const st = el._st;
    if (st.raf) return;
    let last = performance.now();
    const step = (t) => {
      st.raf = 0;
      if (!el.isConnected || !st.v) return;
      const dt = Math.min(0.1, (t - last) / 1000);
      last = t;
      frame(el, st.v, st.api, dt);
      st.raf = requestAnimationFrame(step);
    };
    st.raf = requestAnimationFrame(step);
  }
  function frame(el, v, api, dt) {
    const st = el._st;
    const now = api.now();
    const me = v.me;
    const R = v.snap && v.ph !== "prep" ? v.snap.R : v.R;
    /* حركة لاعبي المحلية */
    const playing = v.ph === "prep" && me && me.in && me.al && st.loc && !st.loc.lk && now >= v.t0 && now <= v.until;
    if (playing) moveLocal(st, v, dt, R);
    /* العد */
    const tEl = el.querySelector('[data-lz="time"]');
    let tt = "";
    if (v.ph === "prep") {
      if (now < v.t0) tt = "استعد " + Math.ceil((v.t0 - now) / 1000);
      else tt = "⏱️ " + Math.max(0, Math.ceil((v.until - now) / 1000));
    }
    if (tEl.textContent !== tt) tEl.textContent = tt;
    tEl.hidden = !tt;
    /* الرسم */
    if (st.g3) draw3d(st, v, api, now, R);
    const ban = el.querySelector('[data-lz="ban"]');
    let bt = "";
    if (v.ph === "ready") bt = "استعدوا… الساحة تفتح بعد شوي";
    else if (v.ph === "prep") {
      if (!me || !me.in) bt = "👀 اللاعبين يتحضّرون بالسر…";
      else if (!me.al) bt = "💥 طحت · تابع الباقين";
      else if (st.loc && st.loc.lk) bt = `🔒 تم تثبيت قرارك · ثبّت ${v.ps.filter((p) => p.lk).length} من ${v.ps.filter((p) => p.al).length}`;
      else if (now < v.t0) bt = v.rd === 1 ? ["", "🎯 الماب 1: ساحة النيون · بدون حواجز", "🏰 الماب 2: الحصن المتحرك · الجدران توقف الليزر", "🪞 الماب 3: متاهة المرايا · الليزر يرتد منها"][v.mp] : "استعد…";
      else bt = st.loc && st.loc.pw ? `${PW[st.loc.pw].i} معاك ${PW[st.loc.pw].t}` : "تحرّك وصوّب… والتقط كرة قوة من الأرض!";
    } else if (v.snap) {
      bt = showText(v, now, st, api);
    }
    if (ban.textContent !== bt) ban.textContent = bt;
    ban.hidden = !bt;
    /* زر التثبيت */
    const lb = el.querySelector('[data-lz="lock"]');
    if (lb) {
      const dis = !playing;
      if (lb.disabled !== dis) lb.disabled = dis;
    }
    /* إرسال المكان والزاوية كل 150ms */
    if (playing && st.dirty && performance.now() - (st.sentAt || 0) > 150) {
      st.sentAt = performance.now();
      st.dirty = 0;
      api.send("pos", { x: +st.loc.x.toFixed(3), y: +st.loc.y.toFixed(3), a: +st.loc.a.toFixed(4) });
    }
  }
  function moveLocal(st, v, dt, R) {
    const k = st.keys || {};
    let mx = (st.mv ? st.mv[0] : 0) + ((k.d ? 1 : 0) - (k.a ? 1 : 0));
    let my = (st.mv ? st.mv[1] : 0) + ((k.s ? 1 : 0) - (k.w ? 1 : 0));
    const m = Math.hypot(mx, my);
    if (m > 1) {
      mx /= m;
      my /= m;
    }
    if (m > 0.02) {
      const L = st.loc;
      L.x += mx * v.spd * 0.95 * dt;
      L.y += my * v.spd * 0.95 * dt;
      const lim = R - v.pr - 0.05,
        r = Math.hypot(L.x, L.y);
      if (r > lim) {
        L.x *= lim / r;
        L.y *= lim / r;
      }
      if (v.cov && v.cov.length) [L.x, L.y] = pushOut(L.x, L.y, v.cov);
      const ob = orbAt(v.orbs, L.x, L.y);
      if (ob && L.pw !== ob.k) {
        L.pw = ob.k;
        st.sentAt = 0; /* يوصل للهوست على طول */
        sfx(st.api, "sparkle");
      }
      st.dirty = 1;
    }
  }
  /* الكشف والإطلاق: كل الأجهزة على نفس التوقيت (ساعة الهوست) */
  function showText(v, now, st, api) {
    const sn = v.snap;
    const t = now - v.showAt;
    const fireT = T_FIRE - T_REV;
    const gone = new Set(sn.gone);
    const fire = t >= fireT;
    /* صوتين بس: إطلاق الليزر، والإصابة (مرة وحدة لكل حدث) */
    const ev = st.ev || (st.ev = {});
    const key = sn.rd + ":" + v.showAt;
    if (fire && !ev[key + "f"]) {
      ev[key + "f"] = 1;
      sfx(api, "laser");
      try {
        navigator.vibrate && navigator.vibrate(60);
      } catch (e) {}
    }
    if (fire && t > fireT + 350 && gone.size && !ev[key + "h"]) {
      ev[key + "h"] = 1;
      sfx(api, "hit");
    }
    if (!fire) return t < 600 ? "👁 كشف المواقع…" : "🔫 الإطلاق خلال " + Math.max(1, Math.ceil((fireT - t) / 1000));
    if (t < fireT + 700) return "💥 إطلاق!";
    const nm = (pid) => (sn.pl.find((p) => p.pid === pid) || {}).nm || "";
    if (sn.v === "replay") return `💥 طاح الكل! تنعاد الجولة لنفس اللاعبين`;
    if (sn.v === "win" || sn.v === "tie") {
      const who = (S) => S.map((t) => N.teamName(t)).join(" و");
      if (v.ph === "final") return v.ws && v.ws.length === 1 ? `👑 الفائز باللعبة: ${who(v.ws)}` : `🤝 تعادل: ${who(v.ws || [])}`;
      if (t < fireT + 1700 && gone.size) return `طاح: ${[...gone].map(nm).join("، ")}`;
      const r = sn.v === "win" ? `🏅 فاز بالماب ${sn.mp}: ${who(sn.mw)}` : `🤝 تعادل بالماب ${sn.mp}`;
      return sn.more ? `${r} · الجاي: ${MAPS[sn.mp + 1]}` : r;
    }
    const pct = Math.round((v.nxt / v.R0) * 100);
    const warn = v.nxt < sn.R - 0.01 ? ` · ⚠️ الساحة تتقلص لـ ${pct}%` : "";
    if (sn.v === "miss") return "ما انصاب أحد!" + warn;
    return `طاح: ${[...gone].map(nm).join("، ")} · الناجون: ${sn.left}` + warn;
  }
  /* ---------------- المشهد ثلاثي الأبعاد (Three.js) — النسخة الوحيدة للعبة ---------------- */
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
    if (!window.THREE) await loadScript(THREE_URLS[0]).catch(() => loadScript(THREE_URLS[1]));
    await loadScript("js/lzr3d.js?v=" + (window.TFM_BUILD || "1"));
  }
  async function init3d(el, v) {
    const st = el._st;
    const cv3 = el.querySelector(".lz-3d");
    const ld = el.querySelector('[data-lz="load"]');
    const t = document.createElement("canvas");
    if (!(t.getContext("webgl2") || t.getContext("webgl"))) {
      ld.innerHTML = "<b>هذا الجهاز ما يدعم ساحة الليزر 3D</b><span>جرّب جهاز ثاني أو متصفح أحدث</span>";
      return;
    }
    try {
      await load3d();
      if (!el.isConnected) return;
      st.g3 = await window.LaserArena3D.create(window.THREE, cv3, { R0: (st.v && st.v.R0) || v.R0 || R0 });
      ld.hidden = true;
      st.v && hud(el, st.v, st.api);
      const stop = () => {
        if (!el.isConnected) {
          try {
            st.g3.dispose();
          } catch (e) {}
          st.g3 = null;
        } else setTimeout(stop, 2000);
      };
      setTimeout(stop, 2000);
    } catch (e) {
      console.error(e);
      /* النت ضعيف: نعيد المحاولة لحالها */
      setTimeout(() => el.isConnected && init3d(el, v), 3000);
    }
  }
  /* كل لاعب ياخذ شخصيته حسب صورته، ولو تكررت ياخذ أول شخصية فاضية (نفس الترتيب بكل الأجهزة) */
  const ORDER3 = ["pickle", "tomato", "eggplant", "potato", "blueberry", "donut"];
  function types3(st, ps) {
    const key = ps.map((p) => p.pid + p.av).join("|");
    if (st.t3k === key) return st.t3;
    const used = new Set(),
      out = {};
    ps.forEach((p) => {
      let t = st.g3.typeOf(String(p.av || "").replace(/[^a-z]/g, ""));
      if (used.has(t)) t = ORDER3.find((x) => !used.has(x)) || t;
      used.add(t);
      out[p.pid] = t;
    });
    st.t3k = key;
    st.t3 = out;
    return out;
  }
  /* لون اللاعب: بالفرق لون الفريق، وبالفردي لون شخصيته (طماطم أحمر، خيارة أخضر…) */
  const CH_COL = { pickle: "#35d45a", tomato: "#ff3b3b", eggplant: "#a855f7", potato: "#ffc21f", blueberry: "#3b8bff", donut: "#ff6fb5" };
  const colOf = (st, v, p) => (!v.team && st.g3 && CH_COL[types3(st, v.ps)[p.pid]]) || TC[p.t] || "#2fd3ff";
  function draw3d(st, v, api, now, R) {
    const g = st.g3;
    const me = v.me;
    const ty = types3(st, v.ps);
    const col = (p) => colOf(st, v, p);
    const sn = v.snap;
    const showing = sn && v.ph !== "prep" && v.ph !== "ready";
    g.setTheme(v.mp);
    g.setArena(R, showing && (sn.v === "next" || sn.v === "miss") ? v.nxt : 0);
    g.setCovers(showing ? sn.cov || [] : v.ph === "prep" ? v.cov || [] : []);
    const list = [],
      beams = [],
      aims = [];
    const addAim = (P, c, op) => P.segs.forEach(([x, y, a, l], n) => aims.push({ x, y, a, len: l, st: n ? 0 : 0.75, col: c, op }));
    if (!showing) {
      if (v.ph === "prep" && me && me.al && st.loc) list.push({ id: api.me, type: ty[api.me], col: col({ pid: api.me, t: me.t }), nm: "أنت", x: st.loc.x, y: st.loc.y, a: st.loc.a, locked: st.loc.lk, me: 1, mk: 1, pw: st.loc.pw }), shotPaths(st.loc.x, st.loc.y, st.loc.a, R, v.cov, st.loc.pw).forEach((P) => addAim(P, col({ pid: api.me, t: me.t }), 1));
    } else {
      const t = now - v.showAt;
      const fireT = T_FIRE - T_REV;
      const gone = new Set(sn.gone);
      const fire = t >= fireT;
      const W = v.ph === "final" ? v.win || [] : [];
      sn.pl.forEach((p, i) => {
        const appear = Math.min(1, Math.max(0, (t - i * 120) / 500));
        if (appear <= 0) return;
        const dead = fire && gone.has(p.pid);
        const dk = dead ? Math.min(1, Math.max(0, (t - fireT - 200) / 700)) : 0;
        list.push({ id: p.pid, type: ty[p.pid] || "blueberry", col: col(p), nm: p.pid === api.me ? "أنت" : p.nm, x: p.x, y: p.y, a: p.a, locked: !fire, op: appear, dk, fire: fire ? Math.min(1, (t - fireT) / 350) : 0, win: W.includes(p.pid) && t > fireT + 1600, me: 0, mk: p.pid === api.me ? 1 : 0, pw: p.pw });
        const PS = [p, ...(p.ex || [])];
        if (!fire && appear >= 1) PS.forEach((P) => addAim(P, col(p), 1));
        if (fire && t < fireT + 1500) {
          /* الليزر يمشي على المسار كامل بما فيه الارتداد */
          const op = t < fireT + 1100 ? 1 : Math.max(0, 1 - (t - fireT - 1100) / 400);
          PS.forEach((P) => {
            let left = P.len * Math.min(1, (t - fireT) / 260);
            P.segs.forEach(([x, y, a, l], n) => {
              if (left <= 0) return;
              beams.push({ x, y, a, len: Math.min(l, left), st: n ? 0 : 1.25, spark: left >= l && (n < P.segs.length - 1 || P.stop === "c"), col: col(p), op });
              left -= l;
            });
          });
        }
      });
    }
    g.sync(list);
    g.setOrbs(!showing && v.ph === "prep" && me && me.al ? (v.orbs || []).map((o) => ({ ...o, i: PW[o.k].i, c: PW[o.k].c, got: st.loc && st.loc.pw === o.k ? 1 : 0 })) : []);
    g.setBeams(beams);
    g.setAims(aims);
  }
  /* ---------------- التحكم ---------------- */
  function bind(el) {
    const st = el._st;
    const pad = (k, cb) => {
      const P = el.querySelector(`[data-lz="${k}"]`);
      const knob = P.querySelector("i");
      let id = null;
      const set = (e) => {
        const r = P.getBoundingClientRect();
        const cx = r.left + r.width / 2,
          cy = r.top + r.height / 2;
        let dx = (e.clientX - cx) / (r.width / 2),
          dy = (e.clientY - cy) / (r.height / 2);
        const m = Math.hypot(dx, dy);
        if (m > 1) {
          dx /= m;
          dy /= m;
        }
        knob.style.transform = `translate(${dx * 34}px,${dy * 34}px)`;
        cb(dx, dy, true);
      };
      P.addEventListener("pointerdown", (e) => {
        id = e.pointerId;
        try {
          P.setPointerCapture(id);
        } catch (_) {}
        set(e);
      });
      P.addEventListener("pointermove", (e) => {
        if (e.pointerId === id) set(e);
      });
      const up = (e) => {
        if (e.pointerId !== id) return;
        id = null;
        knob.style.transform = "";
        cb(0, 0, false);
      };
      P.addEventListener("pointerup", up);
      P.addEventListener("pointercancel", up);
    };
    pad("move", (dx, dy) => {
      st.mv = [dx, dy];
    });
    const setAim = (a) => {
      if (!st.loc || st.loc.lk) return;
      st.loc.a = (a + 2 * Math.PI) % (2 * Math.PI);
      st.dirty = 1;
    };
    pad("aim", (dx, dy, on) => {
      if (on && Math.hypot(dx, dy) > 0.2) setAim(Math.atan2(dy, dx));
    });
    /* اللمس/الماوس على الساحة = تصويب نحو النقطة */
    const aimAt = (e) => {
      if (!st.g3 || !st.loc) return;
      const q = st.g3.pick(e.clientX, e.clientY);
      if (q) setAim(Math.atan2(q.y - st.loc.y, q.x - st.loc.x));
    };
    el.querySelectorAll("canvas").forEach((cv) => {
      cv.addEventListener("pointermove", (e) => {
        if (e.pointerType === "mouse" || e.buttons) aimAt(e);
      });
      cv.addEventListener("pointerdown", aimAt);
    });
    const lockNow = () => {
      const v = st.v;
      if (!st.loc || st.loc.lk || !v || v.ph !== "prep") return;
      st.loc.lk = 1;
      st.api.send("lock", { x: +st.loc.x.toFixed(3), y: +st.loc.y.toFixed(3), a: +st.loc.a.toFixed(4) });
    };
    el.querySelector('[data-lz="lock"]').addEventListener("click", lockNow);
    const keys = (st.keys = {});
    const map = { KeyW: "w", ArrowUp: "w", KeyS: "s", ArrowDown: "s", KeyA: "a", ArrowLeft: "a", KeyD: "d", ArrowRight: "d" };
    const kd = (e) => {
      if (!el.isConnected) return document.removeEventListener("keydown", kd);
      if (e.code === "Space" && st.loc && !st.loc.lk && st.api.now() >= st.v.t0) {
        e.preventDefault();
        return lockNow();
      }
      const k = map[e.code];
      if (!k || !st.loc || st.loc.lk) return;
      if (/INPUT|TEXTAREA/.test((e.target && e.target.tagName) || "")) return;
      keys[k] = 1;
      e.preventDefault();
    };
    const ku = (e) => {
      const k = map[e.code];
      if (k) keys[k] = 0;
    };
    document.addEventListener("keydown", kd);
    document.addEventListener("keyup", ku);
  }
})();
