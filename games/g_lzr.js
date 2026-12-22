/* =====================================================================
   ساحة الليزر 🔫 — كل لاعب يختار مكانه وزاوية مسدسه بالسر خلال 10 ثواني،
   بعدين ينكشف الكل وينطلق الليزر من الجميع بنفس اللحظة. اللي يقطع الشعاع جسمه يطلع.
   الساحة تتقلص كل جولة لين يبقى فائز.

   القواعد المعتمدة (المواصفات طلبت تحديدها):
   • الشعاع مستقيم من المسدس بالزاوية المثبتة بالضبط، ويصيب أول خصم في طريقه فقط،
     ويوقفه أي حاجز قبله (حسب وثيقة المابين المعتمدة).
   • تسلسل الماب: مفتوحة (جولة 1-2) ← متاريس بحواجز (3-4) ← مفتوحة مصغّرة (5+). التبديل بين الجولات فقط.
   • ما فيه تصويب آلي ولا تتبع، وما يتغير شي بعد التثبيت.
   • الإصابات تنجمع أول، والإقصاء دفعة وحدة (اللي انصاب يطلق برضو).
   • الفرق: النيران الصديقة مطفية.
   • إذا طاح الكل بنفس الجولة: تنعاد الجولة لنفس اللاعبين. وإذا تكرر 3 مرات = تعادل (الكل فايز، بدون قرعة).
   • إذا ما انصاب أحد: الساحة تتقلص وتكمل. بعد 8 جولات بدون حسم = تعادل بين الباقين.
   • تقلص الساحة: 100% ← 85% ← 70% ← 55% ← 40%، مع تحذير بالحد الجديد قبلها. اللي برا الحدود الجديدة ينسحب لداخلها (ما يطلع)،
     واللي داخل حاجز ينزاح لأقرب مكان فاضي. الحجم ما يرجع يكبر عند تبديل الماب.
   • انتهى الوقت بدون «تثبيت» = يتثبت على آخر مكان وزاوية وصلت.

   الموثوقية: جهاز الهوست هو المرجع. المواقع والزوايا ما تنرسل لأحد قبل الكشف،
   والهوست يتحقق من السرعة والحدود ويرفض أي تعديل بعد التثبيت.
   ===================================================================== */
(function () {
  "use strict";
  const N = window.NET;
  if (!N) return;
  const { esc, TC } = N;
  const R0 = 6; /* نصف قطر الساحة */
  const PR = 0.55; /* نصف قطر جسم اللاعب (موحّد للكل) */
  const SPD = 2.6; /* أقصى سرعة (وحدة/ثانية) */
  const PREP = 10000,
    CD = 3000;
  const SHRINK = [1, 0.85, 0.7, 0.55, 0.4];
  const MAP_B = 3,
    MAP_C = 5; /* أول جولة بالمتاريس، وأول جولة بالمفتوحة المصغّرة */
  const T_REV = 400,
    T_FIRE = 2000,
    T_END = 4600; /* من بداية الكشف */
  const MAXR = 10,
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
  const mapOf = (rd) => (rd >= MAP_C ? "C" : rd >= MAP_B ? "B" : "A");
  /* الحواجز: توزيع متناظر كل 120° (عادل للكل). المواقع نسبة من نصف قطر الساحة الحالي، والأحجام ثابتة. */
  function coversFor(map, R) {
    if (map !== "B") return [];
    const out = [];
    const at = (deg, rr, w, h, rot, k) => {
      const th = (deg * Math.PI) / 180;
      out.push({ x: +(Math.cos(th) * rr * R).toFixed(3), y: +(Math.sin(th) * rr * R).toFixed(3), w, h, r: +(th + Math.PI / 2 + (rot || 0)).toFixed(4), k });
    };
    [90, 210, 330].forEach((d) => {
      at(d, 0.36, 1.3, 0.32, 0, "w"); /* جدار قصير */
      at(d + 60, 0.4, 0.62, 0.62, 0.4, "c"); /* صندوق */
      /* حاجز زاوية L: جزء مماسي وجزء شعاعي */
      const th = ((d + 60) * Math.PI) / 180,
        rr = 0.74 * R;
      const tx = -Math.sin(th),
        ty = Math.cos(th);
      const cx = Math.cos(th) * rr,
        cy = Math.sin(th) * rr;
      out.push({ x: +(cx - tx * 0.35).toFixed(3), y: +(cy - ty * 0.35).toFixed(3), w: 1.0, h: 0.3, r: +(th + Math.PI / 2).toFixed(4), k: "w" });
      out.push({ x: +(cx - tx * 0.85 - Math.cos(th) * 0.35).toFixed(3), y: +(cy - ty * 0.85 - Math.sin(th) * 0.35).toFixed(3), w: 0.3, h: 1.0, r: +(th + Math.PI / 2).toFixed(4), k: "w" });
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
  /* أول مسافة يصطدم فيها الشعاع بحاجز (أو Infinity) */
  function rayCover(ox, oy, dx, dy, cov) {
    let best = Infinity;
    cov.forEach((b) => {
      const c = Math.cos(-b.r),
        s = Math.sin(-b.r);
      const px = ox - b.x,
        py = oy - b.y;
      const lx = px * c - py * s,
        ly = px * s + py * c;
      const ux = dx * c - dy * s,
        uy = dx * s + dy * c;
      let t0 = -Infinity,
        t1 = Infinity;
      for (const [o, u, e] of [
        [lx, ux, b.w / 2],
        [ly, uy, b.h / 2],
      ]) {
        if (Math.abs(u) < 1e-9) {
          if (Math.abs(o) > e) return;
        } else {
          let a = (-e - o) / u,
            bb = (e - o) / u;
          if (a > bb) [a, bb] = [bb, a];
          t0 = Math.max(t0, a);
          t1 = Math.min(t1, bb);
        }
      }
      if (t0 <= t1 && t0 > 0.05 && t0 < best) best = t0;
    });
    return best;
  }
  const curCov = (G) => coversFor(G.map || "A", rad(G));

  function roster(ctx) {
    return N.SD().flatMap((t) => ctx.team(t).map((p) => ({ pid: p.pid, t, nm: p.name, av: p.av || "" })));
  }
  function newGame(G) {
    G.ph = "ready";
    G.gid = N.rid(6);
    G.pl = [];
    G.al = {};
    G.st = {};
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
    G.map = mapOf(G.rd);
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
    G.ph = "prep";
    G.t0 = now + CD;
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
      return { pid: p.pid, t: p.t, nm: p.nm, av: p.av, x: +s.x.toFixed(3), y: +s.y.toFixed(3), a: +s.a.toFixed(4) };
    });
    const hits = [];
    const gone = new Set();
    const cov = curCov(G);
    snap.forEach((S) => {
      const dx = Math.cos(S.a),
        dy = Math.sin(S.a);
      /* طول الشعاع لين حافة الساحة، أو لين أول حاجز */
      const b = S.x * dx + S.y * dy,
        c = S.x * S.x + S.y * S.y - R * R;
      let len = -b + Math.sqrt(Math.max(0, b * b - c));
      const tc = rayCover(S.x, S.y, dx, dy, cov);
      S.stop = "";
      if (tc < len) {
        len = tc;
        S.stop = "c";
      }
      S.hit = [];
      /* أول خصم يقطع الشعاع جسمه (الزميل ما ينصاب والشعاع يعدّيه) */
      let first = null,
        fu = Infinity;
      snap.forEach((T) => {
        if (T.pid === S.pid) return;
        if (team() && T.t === S.t) return;
        const px = T.x - S.x,
          py = T.y - S.y;
        const u = px * dx + py * dy;
        const perp = Math.abs(px * dy - py * dx);
        if (perp > PR) return;
        const uin = u - Math.sqrt(PR * PR - perp * perp); /* نقطة دخول الشعاع للجسم */
        if (u <= 0 || uin > len) return;
        if (uin < fu) {
          fu = uin;
          first = T;
        }
      });
      if (first) {
        len = Math.max(0.2, fu + PR * 0.4);
        S.stop = "p";
        S.hit.push(first.pid);
        hits.push([S.pid, first.pid]);
        gone.add(first.pid);
      }
      S.len = +len.toFixed(3);
    });
    const before = alive.length;
    G.snap = { R, pl: snap, at: now + T_REV, gone: [...gone], rd: G.rd, map: G.map, cov };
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
      const seats = [...new Set(G.win.map((pid) => G.pl.find((p) => p.pid === pid).t))];
      seats.forEach((t) => {
        if (ctx.add(t, WIN_PTS, "ساحة الليزر: آخر ناجي", `lzr:${G.gid}:${t}`)) G.applied.push([t, WIN_PTS]);
      });
    }
    return true;
  }
  function after(G, ctx) {
    const v = G.snap && G.snap.v;
    if (v === "win" || v === "tie") {
      G.ph = "final";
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
    how: "كل لاعب عنده <b>10 ثواني</b> يختار فيها <b>مكانه</b> و<b>زاوية مسدسه</b> (360°) بالسر، ويضغط <b>«تثبيت»</b>. ما أحد يشوف مكان الثاني. بعدين ينكشف الكل و<b>ينطلق الليزر من الجميع بنفس اللحظة</b>: الشعاع مستقيم ويصيب <b>أول واحد في طريقه</b>، و<b>الحواجز توقفه</b>. الماب يتغير: مفتوحة ← <b>متاريس</b> ← مفتوحة مصغّرة، والساحة <b>تتقلص كل جولة</b>، و<b>آخر ناجي يفوز</b>. في الفرق ما تصيب زميلك.",
    defaults: () => ({}),
    setupHTML() {
      return `<div class="nx-opts"><b>القوانين</b><span>10 ثواني للتحضير · الشعاع يصيب أول واحد والحواجز توقفه · ${team() ? "ما تصيب زميلك · " : ""}طاح الكل = تنعاد الجولة</span></div>`;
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
      const v = { ph: G.ph, rd: G.rd, R: rad(G), R0, pr: PR, spd: SPD, t0: G.t0, until: G.until, team: team() ? 1 : 0, nxt: R0 * SHRINK[Math.min(SHRINK.length - 1, G.rk + 1)], map: G.map || "A", nmap: mapOf((G.rd || 0) + 1), cov: G.ph === "prep" ? curCov(G) : [] };
      const list = G.ph === "ready" ? roster(ctx) : G.pl;
      v.ps = list.map((p) => ({ pid: p.pid, t: p.t, nm: p.nm, av: p.av, al: G.ph === "ready" ? 1 : G.al[p.pid] ? 1 : 0, lk: G.ph === "prep" && G.al[p.pid] && G.st[p.pid] && G.st[p.pid].lk ? 1 : 0, out: G.out[p.pid] || 0, on: ctx.online(p.pid) }));
      if (who.role === "player" && N.isSeat(who.side)) {
        const s = G.st[who.pid];
        const inR = G.ph === "ready" || G.pl.some((p) => p.pid === who.pid);
        v.me = { in: inR ? 1 : 0, al: G.ph === "ready" ? 1 : G.al[who.pid] ? 1 : 0, t: who.side };
        /* مكاني أنا بس (مكان الباقين ما ينرسل قبل الكشف) */
        if (s && G.ph === "prep") Object.assign(v.me, { x: s.x, y: s.y, a: s.a, lk: s.lk ? 1 : 0 });
      }
      if (G.snap && (G.ph === "show" || G.ph === "final")) {
        v.snap = G.snap;
        v.showAt = G.showAt;
      }
      if (G.ph === "final") {
        v.final = true;
        v.win = G.win;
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
        st.cv = el.querySelector("canvas");
        init3d(el, v);
      }
      /* مكاني المحلي: يبدأ من آخر قيمة من الهوست مع كل جولة جديدة */
      const me = v.me;
      const rk = v.ph + ":" + v.rd;
      if (st.rk !== rk) {
        const was = st.rk ? st.rk.split(":")[0] : "";
        st.rk = rk;
        st.loc = me && me.x != null ? { x: me.x, y: me.y, a: me.a, lk: me.lk } : null;
        st.sentAt = 0;
        st.ev = {};
        if (v.ph === "final" && was !== "final") sfx(api, "fanfare");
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
<div class="lz-main"><aside class="lz-side" data-lz="ros"></aside><div class="lz-stage"><canvas class="lz-cv" width="900" height="640" aria-label="ساحة الليزر"></canvas><canvas class="lz-cv lz-3d" hidden aria-label="ساحة الليزر ثلاثية الأبعاد"></canvas><div class="lz-ban" data-lz="ban" aria-live="polite"></div></div></div>
<div class="lz-ctl" data-lz="ctl"><div class="lz-pad lz-move" data-lz="move" aria-label="عصا الحركة"><i></i><span>تحرّك</span></div><button type="button" class="lz-lock" data-lz="lock">🔒 تثبيت الموقع والتصويب</button><div class="lz-pad lz-aim" data-lz="aim" aria-label="منطقة التصويب"><i></i><span>صوّب</span></div></div>
<p class="lz-help" data-lz="help"></p>
</div>`;
  }
  /* ---------------- الواجهة النصية ---------------- */
  function hud(el, v, api) {
    const st = el._st;
    const me = v.me;
    const ros = el.querySelector('[data-lz="ros"]');
    const h =
      `<h4>${v.team ? "الفرق" : "حالة اللاعبين"}</h4>` +
      v.ps
        .map((p) => {
          const tag = !p.al ? '<i class="lz-tag out">💥 طاح</i>' : v.ph === "prep" ? (p.lk ? '<i class="lz-tag ok">🔒 ثبّت</i>' : '<i class="lz-tag">يتحضّر…</i>') : '<i class="lz-tag ok">ناجي</i>';
          return `<div class="lz-pc${p.al ? "" : " out"}${p.pid === api.me ? " me" : ""}" style="--tc:${TC[p.t] || "#2fd3ff"}"><img src="${av(p.av)}" alt=""><b>${esc(p.nm)}</b>${tag}</div>`;
        })
        .join("");
    if (ros._h !== h) {
      ros._h = h;
      ros.innerHTML = h;
    }
    const rdEl = el.querySelector('[data-lz="rd"]');
    const rdt = v.rd ? `الجولة ${v.rd} · الساحة ${Math.round((v.R / v.R0) * 100)}%` : "استعداد";
    if (rdEl.textContent !== rdt) rdEl.textContent = rdt;
    const playing = v.ph === "prep" && me && me.in && me.al;
    el.querySelector('[data-lz="ctl"]').hidden = !playing;
    el.querySelector(".lz").classList.toggle("lz-playing", !!playing);
    const help = el.querySelector('[data-lz="help"]');
    const ht = playing ? "الجوال: العصا اليسار للحركة واليمين للتصويب (أو المس الساحة) · الكمبيوتر: WASD أو الأسهم للحركة والماوس للتصويب" : "";
    if (help.textContent !== ht) help.textContent = ht;
  }
  /* ---------------- الرسم (منظور مائل من فوق) ---------------- */
  const IMGS = {};
  const img = (src) => {
    if (!IMGS[src]) {
      const i = new Image();
      i.src = src;
      IMGS[src] = i;
    }
    return IMGS[src];
  };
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
  function fit(cv) {
    const r = cv.getBoundingClientRect();
    const dpr = Math.min(2, window.devicePixelRatio || 1);
    const w = Math.max(200, Math.round(r.width * dpr)),
      h = Math.max(200, Math.round(r.height * dpr));
    if (cv.width !== w || cv.height !== h) {
      cv.width = w;
      cv.height = h;
    }
    return { w, h, dpr };
  }
  const TILT = 0.58;
  function proj(S, x, y) {
    return [S.cx + x * S.k, S.cy + y * S.k * TILT];
  }
  function frame(el, v, api, dt) {
    const st = el._st;
    const cv = st.cv;
    if (!cv) return;
    const { w, h } = fit(cv);
    const c = cv.getContext("2d");
    const now = api.now();
    const me = v.me;
    const R = v.snap && v.ph !== "prep" ? v.snap.R : v.R;
    const S = { cx: w / 2, cy: h / 2 + h * 0.04, k: Math.min(w / (2 * v.R0 * 1.08), h / (2 * v.R0 * TILT * 1.25)) };
    st.S = S;
    /* حركة لاعبي المحلية */
    const playing = v.ph === "prep" && me && me.in && me.al && st.loc && !st.loc.lk && now >= v.t0 && now <= v.until;
    if (playing) moveLocal(st, v, dt, R);
    /* أصوات العد */
    const tEl = el.querySelector('[data-lz="time"]');
    let tt = "";
    if (v.ph === "prep") {
      if (now < v.t0) tt = "استعد " + Math.ceil((v.t0 - now) / 1000);
      else tt = "⏱️ " + Math.max(0, Math.ceil((v.until - now) / 1000));
      const k = now < v.t0 ? "c" + Math.ceil((v.t0 - now) / 1000) : "t" + Math.ceil((v.until - now) / 1000);
      if (st.tk !== k) {
        st.tk = k;
        const left = Math.ceil((v.until - now) / 1000);
        if (now < v.t0) sfx(api, "count");
        else if (left <= 3 && left > 0) sfx(api, "tick");
        else if (left === 10) sfx(api, "go");
      }
    }
    if (tEl.textContent !== tt) tEl.textContent = tt;
    tEl.hidden = !tt;
    /* الرسم */
    const g3 = st.g3;
    if (g3) {
      draw3d(st, v, api, now, R);
    } else {
      c.clearRect(0, 0, w, h);
      drawFloor(c, S, R, v, now);
    }
    const ban = el.querySelector('[data-lz="ban"]');
    let bt = "";
    if (v.ph === "ready") bt = "استعدوا… الساحة تفتح بعد شوي";
    else if (v.ph === "prep") {
      if (!me || !me.in) bt = "👀 اللاعبين يتحضّرون بالسر…";
      else if (!me.al) bt = "💥 طحت · تابع الباقين";
      else if (st.loc && st.loc.lk) bt = `🔒 تم تثبيت قرارك · ثبّت ${v.ps.filter((p) => p.lk).length} من ${v.ps.filter((p) => p.al).length}`;
      else if (now < v.t0) bt = v.rd === MAP_B ? "🧱 ساحة المتاريس! الحواجز توقف الليزر وتمنع المرور" : v.rd === MAP_C ? "✨ انشالت الحواجز · رجعنا للساحة المفتوحة" : "استعد…";
      else bt = "تحرّك وصوّب… وثبّت قبل لا يخلص الوقت";
      if (!g3 && me && me.al && st.loc) drawPlayer(c, S, { x: st.loc.x, y: st.loc.y, a: st.loc.a, t: me.t, av: (v.ps.find((p) => p.pid === api.me) || {}).av, nm: "أنت" }, { aim: !st.loc.lk, lk: st.loc.lk, R });
    } else if (v.snap) {
      bt = showFrame(g3 ? null : c, S, v, now, st, api);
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
      if (!st.aimHold) {
        /* لو ما يصوّب يدوي، المسدس يبقى على زاويته */
      }
      st.dirty = 1;
      if (performance.now() - (st.stepAt || 0) > 380) {
        st.stepAt = performance.now();
        sfx(st.api, "tap");
      }
    }
  }
  function drawFloor(c, S, R, v, now) {
    const [cx, cy] = [S.cx, S.cy];
    /* القاعدة */
    c.save();
    c.fillStyle = "#1a0f36";
    c.beginPath();
    c.ellipse(cx, cy + S.k * 0.9, S.k * v.R0 * 1.04, S.k * v.R0 * TILT * 1.04, 0, 0, Math.PI * 2);
    c.fill();
    /* الأرضية كاملة (باهتة) والساحة الحالية (مضيئة) */
    c.fillStyle = "#2a1b52";
    c.beginPath();
    c.ellipse(cx, cy, S.k * v.R0, S.k * v.R0 * TILT, 0, 0, Math.PI * 2);
    c.fill();
    const g = c.createRadialGradient(cx, cy, 0, cx, cy, S.k * R);
    g.addColorStop(0, "#4b3a8a");
    g.addColorStop(1, "#33246b");
    c.fillStyle = g;
    c.beginPath();
    c.ellipse(cx, cy, S.k * R, S.k * R * TILT, 0, 0, Math.PI * 2);
    c.fill();
    /* بلاط */
    c.save();
    c.beginPath();
    c.ellipse(cx, cy, S.k * R, S.k * R * TILT, 0, 0, Math.PI * 2);
    c.clip();
    c.strokeStyle = "#ffffff14";
    c.lineWidth = 1;
    const step = 1;
    for (let x = -v.R0; x <= v.R0; x += step) {
      c.beginPath();
      const [a1, b1] = proj(S, x, -v.R0),
        [a2, b2] = proj(S, x, v.R0);
      c.moveTo(a1, b1);
      c.lineTo(a2, b2);
      c.stroke();
    }
    for (let y = -v.R0; y <= v.R0; y += step) {
      c.beginPath();
      const [a1, b1] = proj(S, -v.R0, y),
        [a2, b2] = proj(S, v.R0, y);
      c.moveTo(a1, b1);
      c.lineTo(a2, b2);
      c.stroke();
    }
    c.restore();
    /* الحد الذهبي */
    c.lineWidth = Math.max(2, S.k * 0.16);
    c.strokeStyle = "#ffd25a";
    c.shadowColor = "#ffb300";
    c.shadowBlur = 14;
    c.beginPath();
    c.ellipse(cx, cy, S.k * R, S.k * R * TILT, 0, 0, Math.PI * 2);
    c.stroke();
    c.shadowBlur = 0;
    /* الحواجز (الرسم المسطح الاحتياطي) */
    const cov = v.ph === "prep" ? v.cov || [] : v.snap ? v.snap.cov || [] : [];
    cov.forEach((b) => {
      const c2 = Math.cos(b.r),
        s2 = Math.sin(b.r);
      const pts = [[-1, -1], [1, -1], [1, 1], [-1, 1]].map(([u, w]) => proj(S, b.x + (u * b.w) / 2 * c2 - (w * b.h) / 2 * s2, b.y + (u * b.w) / 2 * s2 + (w * b.h) / 2 * c2));
      c.fillStyle = b.k === "c" ? "#8a5a36" : "#6c6878";
      c.strokeStyle = "#ffa83a";
      c.lineWidth = 2;
      c.beginPath();
      pts.forEach(([a1, b1], i) => (i ? c.lineTo(a1, b1) : c.moveTo(a1, b1)));
      c.closePath();
      c.fill();
      c.stroke();
    });
    /* حدود الجولة الجاية (تحذير) */
    if ((v.ph === "show" && v.snap && (v.snap.v === "next" || v.snap.v === "miss")) && v.nxt < R - 0.01) {
      c.setLineDash([10, 8]);
      c.strokeStyle = "#ff4d5e";
      c.lineWidth = 3;
      c.beginPath();
      c.ellipse(cx, cy, S.k * v.nxt, S.k * v.nxt * TILT, 0, 0, Math.PI * 2);
      c.stroke();
      c.setLineDash([]);
    }
    c.restore();
  }
  function drawPlayer(c, S, p, o) {
    const [x, y] = proj(S, p.x, p.y);
    const col = TC[p.t] || "#2fd3ff";
    const rr = S.k * PR;
    c.save();
    if (o.dead) c.globalAlpha = Math.max(0.25, 1 - (o.dk || 0));
    /* ظل وحلقة */
    c.fillStyle = "#00000066";
    c.beginPath();
    c.ellipse(x, y + 2, rr * 1.15, rr * 1.15 * TILT, 0, 0, Math.PI * 2);
    c.fill();
    c.strokeStyle = col;
    c.lineWidth = Math.max(2, rr * 0.22);
    if (o.lk) {
      c.shadowColor = col;
      c.shadowBlur = 12;
    }
    c.beginPath();
    c.ellipse(x, y, rr * 1.05, rr * 1.05 * TILT, 0, 0, Math.PI * 2);
    c.stroke();
    c.shadowBlur = 0;
    /* خط التصويب (لي أنا بس قبل الكشف) */
    const ex = Math.cos(p.a),
      ey = Math.sin(p.a);
    if (o.aim) {
      const L = 2.6;
      const [ax, ay] = proj(S, p.x + ex * PR, p.y + ey * PR),
        [bx, by] = proj(S, p.x + ex * (PR + L), p.y + ey * (PR + L));
      c.setLineDash([6, 6]);
      c.strokeStyle = "#ffffffaa";
      c.lineWidth = 2;
      c.beginPath();
      c.moveTo(ax, ay);
      c.lineTo(bx, by);
      c.stroke();
      c.setLineDash([]);
    }
    /* المسدس */
    const [gx, gy] = proj(S, p.x + ex * PR * 1.25, p.y + ey * PR * 1.25);
    const ang = Math.atan2(ey * TILT, ex);
    c.save();
    c.translate(gx, gy - rr * 0.5);
    c.rotate(ang);
    c.fillStyle = "#2b2f45";
    c.strokeStyle = col;
    c.lineWidth = 2;
    c.beginPath();
    c.roundRect ? c.roundRect(-rr * 0.35, -rr * 0.22, rr * 1.1, rr * 0.44, rr * 0.12) : c.rect(-rr * 0.35, -rr * 0.22, rr * 1.1, rr * 0.44);
    c.fill();
    c.stroke();
    c.fillStyle = "#7ff6ff";
    c.fillRect(rr * 0.7, -rr * 0.1, rr * 0.18, rr * 0.2);
    c.restore();
    /* الشخصية */
    const im = img(av(p.av));
    const sz = rr * 2.7;
    const bob = o.dead ? 0 : Math.sin(performance.now() / 380 + p.x) * rr * 0.06;
    c.save();
    if (o.dead) {
      c.translate(x, y - sz * 0.45);
      c.rotate((o.dk || 0) * 1.3);
      c.translate(-x, -(y - sz * 0.45));
      c.filter = "grayscale(1)";
    }
    c.beginPath();
    c.arc(x, y - sz * 0.5 + bob, sz * 0.5, 0, Math.PI * 2);
    c.fillStyle = "#14102a";
    c.fill();
    c.lineWidth = 3;
    c.strokeStyle = col;
    c.stroke();
    if (im.complete && im.naturalWidth) {
      c.save();
      c.beginPath();
      c.arc(x, y - sz * 0.5 + bob, sz * 0.47, 0, Math.PI * 2);
      c.clip();
      c.drawImage(im, x - sz * 0.47, y - sz * 0.97 + bob, sz * 0.94, sz * 0.94);
      c.restore();
    }
    c.restore();
    /* الاسم */
    c.font = `800 ${Math.max(11, Math.round(rr * 0.62))}px Tajawal, sans-serif`;
    c.textAlign = "center";
    c.fillStyle = "#000a";
    const tw = c.measureText(p.nm).width + 12;
    c.fillRect(x - tw / 2, y - sz * 1.18 - 14, tw, 18);
    c.fillStyle = "#fff";
    c.fillText(p.nm, x, y - sz * 1.18);
    if (o.dead && o.dk > 0.2) {
      c.font = `${Math.round(sz * 0.6)}px sans-serif`;
      c.fillText("💥", x, y - sz * 0.3);
    }
    c.restore();
  }
  /* الكشف والإطلاق: كل الأجهزة على نفس التوقيت (ساعة الهوست) */
  function showFrame(c, S, v, now, st, api) {
    const sn = v.snap;
    const t = now - v.showAt;
    const fireT = T_FIRE - T_REV;
    const gone = new Set(sn.gone);
    /* الأشعة */
    const fire = t >= fireT;
    if (c && fire && t < fireT + 1500) {
      const k = Math.min(1, (t - fireT) / 220);
      sn.pl.forEach((p) => {
        const col = TC[p.t] || "#ff3b4e";
        const [ax, ay] = proj(S, p.x + Math.cos(p.a) * PR * 1.5, p.y + Math.sin(p.a) * PR * 1.5);
        const L = p.len * k;
        const [bx, by] = proj(S, p.x + Math.cos(p.a) * L, p.y + Math.sin(p.a) * L);
        c.save();
        c.globalAlpha = t < fireT + 1100 ? 1 : Math.max(0, 1 - (t - fireT - 1100) / 400);
        c.strokeStyle = col;
        c.shadowColor = col;
        c.shadowBlur = 18;
        c.lineWidth = Math.max(3, S.k * 0.16);
        c.beginPath();
        c.moveTo(ax, ay - S.k * PR * 0.6);
        c.lineTo(bx, by - S.k * PR * 0.6);
        c.stroke();
        c.strokeStyle = "#fff";
        c.lineWidth = Math.max(1, S.k * 0.05);
        c.stroke();
        c.restore();
      });
    }
    /* اللاعبين: يظهرون تدريجيًا */
    sn.pl.forEach((p, i) => {
      const appear = Math.min(1, Math.max(0, (t - i * 120) / 500));
      if (appear <= 0 || !c) return;
      const dead = fire && gone.has(p.pid);
      const dk = dead ? Math.min(1, (t - fireT - 200) / 900) : 0;
      c.save();
      c.globalAlpha = appear;
      drawPlayer(c, S, Object.assign({}, p), { dead, dk: Math.max(0, dk), aim: t > 500 && !fire, lk: 1 });
      c.restore();
    });
    /* أصوات عامة (مرة وحدة لكل حدث) */
    const ev = st.ev || (st.ev = {});
    const key = sn.rd + ":" + v.showAt;
    if (t >= 0 && !ev[key + "r"]) {
      ev[key + "r"] = 1;
      sfx(api, "reveal");
    }
    if (fire && !ev[key + "f"]) {
      ev[key + "f"] = 1;
      sfx(api, "boom");
      try {
        navigator.vibrate && navigator.vibrate(60);
      } catch (e) {}
    }
    if (fire && t > fireT + 350 && gone.size && !ev[key + "h"]) {
      ev[key + "h"] = 1;
      sfx(api, "hit");
      if (v.me && gone.has(api.me)) sfx(api, "lose");
    }
    if (!fire) return t < 600 ? "👁 كشف المواقع…" : "🔫 الإطلاق خلال " + Math.max(1, Math.ceil((fireT - t) / 1000));
    if (t < fireT + 700) return "💥 إطلاق!";
    const nm = (pid) => (sn.pl.find((p) => p.pid === pid) || {}).nm || "";
    if (sn.v === "replay") return `💥 طاح الكل! تنعاد الجولة لنفس اللاعبين`;
    if (sn.v === "win" || sn.v === "tie") {
      const W = v.win || [];
      if (v.ph === "final") return sn.v === "tie" ? `🤝 تعادل: ${W.map(nm).join(" و")}` : `👑 الفائز: ${v.team ? N.teamName((sn.pl.find((p) => p.pid === W[0]) || {}).t) : W.map(nm).join(" و")}`;
      return gone.size ? `طاح: ${[...gone].map(nm).join("، ")}` : "";
    }
    const pct = Math.round((v.nxt / v.R0) * 100);
    const warn = v.nxt < sn.R - 0.01 ? ` · ⚠️ الساحة تتقلص لـ ${pct}%` : "";
    const mp = v.nmap !== sn.map ? (v.nmap === "B" ? " · 🧱 الجولة الجاية بالمتاريس" : " · الجولة الجاية بدون حواجز") : "";
    if (t > fireT + 1800 && (warn || mp) && !ev[key + "w"]) {
      ev[key + "w"] = 1;
      sfx(api, "count");
    }
    if (sn.v === "miss") return "ما انصاب أحد!" + warn + mp;
    return `طاح: ${[...gone].map(nm).join("، ")} · الناجون: ${sn.left}` + warn + mp;
  }
  /* ---------------- المشهد ثلاثي الأبعاد (Three.js) — والرسم المسطح احتياط لو ما اشتغل ---------------- */
  const THREE_URL = "https://cdn.jsdelivr.net/npm/three@0.158.0/build/three.min.js";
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
  async function init3d(el, v) {
    const st = el._st;
    const cv3 = el.querySelector(".lz-3d");
    try {
      await loadScript(THREE_URL);
      await loadScript("js/lzr3d.js?v=" + (window.TFM_BUILD || "1"));
      if (!window.THREE || !window.LaserArena3D || !el.isConnected) return;
      const t = document.createElement("canvas");
      if (!(t.getContext("webgl2") || t.getContext("webgl"))) return;
      cv3.hidden = false;
      st.g3 = await window.LaserArena3D.create(window.THREE, cv3, { R0: (st.v && st.v.R0) || v.R0 || 6 });
      st.cv.hidden = true;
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
      cv3.hidden = true;
      st.cv.hidden = false;
      st.g3 = null;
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
  function draw3d(st, v, api, now, R) {
    const g = st.g3;
    const me = v.me;
    const ty = types3(st, v.ps);
    const col = (t) => TC[t] || "#2fd3ff";
    const sn = v.snap;
    const showing = sn && v.ph !== "prep" && v.ph !== "ready";
    g.setArena(R, showing && (sn.v === "next" || sn.v === "miss") ? v.nxt : 0);
    g.setCovers(showing ? sn.cov || [] : v.ph === "prep" ? v.cov || [] : []);
    const list = [],
      beams = [];
    if (!showing) {
      if (v.ph === "prep" && me && me.al && st.loc) list.push({ id: api.me, type: ty[api.me], col: col(me.t), nm: "أنت", x: st.loc.x, y: st.loc.y, a: st.loc.a, locked: st.loc.lk, aimL: !st.loc.lk, me: 1, mk: 1 });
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
        list.push({ id: p.pid, type: ty[p.pid] || "blueberry", col: col(p.t), nm: p.pid === api.me ? "أنت" : p.nm, x: p.x, y: p.y, a: p.a, locked: !fire, op: appear, dk, fire: fire ? Math.min(1, (t - fireT) / 350) : 0, win: W.includes(p.pid) && t > fireT + 1600, me: 0, mk: p.pid === api.me ? 1 : 0 });
        if (fire && t < fireT + 1500) beams.push({ spark: p.stop === "c", x: p.x, y: p.y, a: p.a, len: p.len, col: col(p.t), k: Math.min(1, (t - fireT) / 220), op: t < fireT + 1100 ? 1 : Math.max(0, 1 - (t - fireT - 1100) / 400) });
      });
    }
    g.sync(list);
    g.setBeams(beams);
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
      const old = st.loc.a;
      st.loc.a = (a + 2 * Math.PI) % (2 * Math.PI);
      st.dirty = 1;
      if (Math.abs(old - st.loc.a) > 0.25 && performance.now() - (st.rotAt || 0) > 220) {
        st.rotAt = performance.now();
        sfx(st.api, "click");
      }
    };
    pad("aim", (dx, dy, on) => {
      if (on && Math.hypot(dx, dy) > 0.2) setAim(Math.atan2(dy, dx));
    });
    /* اللمس/الماوس على الساحة = تصويب نحو النقطة */
    const cv = el.querySelector("canvas");
    const aimAt = (e) => {
      if (st.g3) {
        if (!st.loc) return;
        const q = st.g3.pick(e.clientX, e.clientY);
        if (q) setAim(Math.atan2(q.y - st.loc.y, q.x - st.loc.x));
        return;
      }
      const S = st.S;
      if (!S || !st.loc) return;
      const r = cv.getBoundingClientRect();
      const sx = ((e.clientX - r.left) / r.width) * cv.width,
        sy = ((e.clientY - r.top) / r.height) * cv.height;
      const wx = (sx - S.cx) / S.k,
        wy = (sy - S.cy) / (S.k * TILT);
      setAim(Math.atan2(wy - st.loc.y, wx - st.loc.x));
    };
    el.querySelectorAll("canvas").forEach((cv) => {
      cv.addEventListener("pointermove", (e) => {
        if (e.pointerType === "mouse" || e.buttons) aimAt(e);
      });
      cv.addEventListener("pointerdown", aimAt);
    });
    el.querySelector('[data-lz="lock"]').addEventListener("click", () => {
      const v = st.v;
      if (!st.loc || st.loc.lk || !v || v.ph !== "prep") return;
      st.loc.lk = 1;
      sfx(st.api, "lockIn");
      st.api.send("lock", { x: +st.loc.x.toFixed(3), y: +st.loc.y.toFixed(3), a: +st.loc.a.toFixed(4) });
    });
    const keys = (st.keys = {});
    const map = { KeyW: "w", ArrowUp: "w", KeyS: "s", ArrowDown: "s", KeyA: "a", ArrowLeft: "a", KeyD: "d", ArrowRight: "d" };
    const kd = (e) => {
      if (!el.isConnected) return document.removeEventListener("keydown", kd);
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
