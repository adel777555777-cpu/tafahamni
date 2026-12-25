/* =====================================================================
   المسك (لكل الألعاب الحركية): تمسك خصمك لحظة قصيرة، تسحبه معك أو ترميه، وبعدها يفلت لحاله.
   عشان ما ينستغل: مدة قصيرة، تبريد طويل للماسك، وحماية للممسوك بعد ما يفلت.
   والممسوك يقاوم: يضغط بسرعة لين يمتلي عدّاده، فيفلت ويدف اللي ماسكه.
   الأفضلية للي مسك أول: يقدر يرمي على طول، والمقاومة تحتاج وقت وضغط. الهوست هو الحكم.
   على كل لاعب بالهوست: gb الماسك، gt البداية، gu النهاية، gc تبريد مسكته، gi حمايته من المسك.
   ===================================================================== */
window.TFM_GRAB = (function () {
  "use strict";
  const C = { R: 1.75, HOLD: 1700, MIN: 350, NEED: 6, /* أقل وقت قبل ما يفلت، وكم ضغطة تحتاج المقاومة */ CD: 5500, MISS: 700, IMM: 3500, GD: 900, /* حماية الممسوك وبعد ما يفلت */ TW: 400, /* أقل وقت قبل الرمية */ DI: 480, DCD: 1700, /* التفادي: مدة الحصانة والتبريد */ D: 0.85, SPD: 0.5, TH: 1.35 };
  const held = (S, now) => !!(S && S.gb && now < S.gu);
  /* مين ماسكه a الحين؟ */
  const prey = (M, a, now) => Object.keys(M).find((k) => M[k].gb === a && now < M[k].gu) || "";
  const free = (M, a, now) => {
    const p = prey(M, a, now);
    if (p) M[p].gu = Math.round(now);
    return p;
  };
  /* ---- العدالة ----
     التفادي: خطوة سريعة ما تنضرب ولا تنمسك وقتها، وتوقف اندفاع الضربة لو كنت مضروب. الهوست يحسبها.
     والضرب المتكرر على نفس الشخص يضعف، والممسوك محمي من مخاطر الساحة لين يفلت ويلحق يتحرك. */
  function dodge(M, a, now, d) {
    const S = M && M[a];
    if (!S || held(S, now) || prey(M, a, now) || now < (S.dc || 0) - 250) return 0;
    const t = d && +d.t;
    S.dg = Math.round(t === t && t ? Math.max(now - 220, Math.min(now, t)) : now);
    S.dc = now + C.DCD;
    S.kt = Math.max(S.kt || 0, now + 650);
    S.kv = Math.max(S.kv || 0, 9);
    return true;
  }
  const safe = (S, now) => !!(S && S.dg && now < S.dg + C.DI + 60);
  const dgd = (S, pid, now) => (safe(S, now) ? pid : 0);
  const guard = (S, t) => !!(S && S.gb && t >= S.gt && t < S.gu + C.GD);
  const soft = (B, now) => {
    const h = B.hk && now - B.hk[0] < 3500 ? B.hk[1] + 1 : 0;
    B.hk = [now, h];
    return [1, 0.72, 0.5][Math.min(2, h)];
  };
  /* الرمية ما تصير بنفس لحظة المسكة: الممسوك له وقت يقاوم */
  const early = (M, p, now) => !!(p && M[p] && now - M[p].gt < C.TW);
  /* 0 ما تنحسب · 1 ما مسك أحد · 2 مسك */
  function grab(M, a, b, now, l) {
    const A = M[a],
      B = M[b];
    now = Math.round(now);
    if (!A || held(A, now) || prey(M, a, now) || now < (A.gc || 0) - 250) return 0;
    if (!B || a === b || !(l <= C.R + 0.9) || held(B, now) || safe(B, now) || now < (B.gi || 0)) return (A.gc = now + C.MISS), 1;
    free(M, b, now); /* لو كان ماسك أحد يفلته */
    A.gc = now + C.CD;
    B.gb = a;
    B.gt = now;
    B.ge = B.gf = 0;
    B.gu = now + C.HOLD;
    B.gi = now + C.HOLD + C.IMM;
    return 2;
  }
  /* n عدد الضغطات من آخر رسالة (تنرسل مجمّعة عشان ما يتكدس الاتصال). ترجع 3 لو كسر المسكة: اللعبة تدف الماسك */
  function esc(M, b, now, n) {
    const B = M[b];
    if (!held(B, now) || now - (B.ge || 0) < 70) return 0;
    B.ge = now;
    B.gf = Math.min(C.NEED, (B.gf || 0) + Math.max(1, Math.min(3, n | 0)));
    if (B.gf < C.NEED || now - B.gt < C.MIN) return true;
    B.gu = Math.round(now);
    return 3;
  }
  /* عند اللاعب: حدث كسر المسكة (ct) */
  function broke(e, me, L, now, pop) {
    if (!e.ct) return;
    if (e.a === me) L && ((L.pn = now), (L.hc = now + 300)), pop("💪 فلتّ ودفّيته!", "near");
    else if (e.b === me) pop("💪 قاومك ودفّك!", "bad");
  }
  const out = (S, o, now) => (S.dg && now < S.dg + 900 && (o.dg = S.dg), S.gb && now < S.gu + C.GD + 100 && (o.gb = [S.gb, S.gt, S.gu, +((S.gf || 0) / C.NEED).toFixed(2)]), o);
  const shift = (S, g) => ["gt", "gu", "gc", "gi", "dg", "dc"].forEach((k) => S[k] && (S[k] += g));

  /* ---------------- عند اللاعب ---------------- */
  const all = (v) => (v.np ? v.ps.concat(v.np) : v.ps);
  const pidOf = (p) => p.pid || p.id;
  const gone = (p) => !p || p.d || p.dead || p.f || p.fin;
  const live = (v, p, now) => p.gb && now < p.gb[2] && !gone(p) && !gone(all(v).find((q) => pidOf(q) === p.gb[0]));
  /* حالتي: by مين ماسكني، prey مين ماسك أنا */
  function me(v, pid, now) {
    const r = { by: "", prey: "", u: 0, f: 0 };
    all(v).forEach((p) => {
      if (!live(v, p, now)) return;
      if (pidOf(p) === pid) (r.by = p.gb[0]), (r.u = p.gb[2]), (r.f = p.gb[3] || 0);
      else if (p.gb[0] === pid) (r.prey = pidOf(p)), (r.u = p.gb[2]), (r.f = p.gb[3] || 0);
    });
    return r;
  }
  /* عند اللاعب: أنا محمي الحين؟ (ممسوك أو توّني فلت) */
  const pguard = (p, now) => !!(p && p.gb && now >= p.gb[1] && now < p.gb[2] + C.GD);
  let mine = -9e9;
  /* زر التفادي: خطوة سريعة لجهة حركتك (أو لورا لو واقف)، وتلغي الدوخة واندفاع الضربة */
  function evade(st, o) {
    const L = st.loc,
      api = st.api,
      now = api.now();
    if (!L) return;
    const H = me(st.v, api.me, now);
    if (H.by) return wiggle(L, api, st.v.rd);
    if (!o.ok || H.prey || now < (L.dgc || 0)) return;
    L.dgc = now + C.DCD;
    L.dg = mine = now;
    L.pn = 0;
    let [x, z] = o.dir || [0, 0];
    const l = Math.hypot(x, z);
    if (l > 0.15) (x /= l), (z /= l);
    else (x = -Math.sin(L.h || 0)), (z = -Math.cos(L.h || 0));
    o.go(x, z);
    try {
      api.sfx.whoosh && api.sfx.whoosh();
      navigator.vibrate && navigator.vibrate(15);
    } catch (e) {}
    api.send("dg", { r: st.v.rd, t: Math.round(now) });
  }
  /* حدث: فلان تفادى */
  function dodged(e, me, L, pop) {
    if (!e.dg) return;
    if (e.dg === me) L && (L.hc = L.pc = 0), pop("💨 تفاديتها! رد عليه", "near");
    else if (e.a === me) L && ["hc", "pc"].forEach((k) => L[k] && (L[k] += 450)), pop("💨 تفاداك!", "bad");
  }
  /* الممسوك يلحق ماسكه على بعد ذراع (تسحبه أو تدفعه قدامك) */
  function drag(L, P, by, dt, z) {
    z = z || "z";
    const o = (P || []).find((q) => q.id === by);
    if (!o) return [0, 0];
    let dx = L.x - o.x,
      dz = L[z] - o[z];
    const l = Math.hypot(dx, dz) || 1,
      k = Math.min(1, dt * 16);
    dx /= l;
    dz /= l;
    const c = (w) => Math.max(-9 * dt, Math.min(9 * dt, w));
    return [c((o.x + dx * C.D - L.x) * k), c((o[z] + dz * C.D - L[z]) * k)];
  }
  /* وضعية الاثنين للرسم: gr ماسك، hd ممسوك (الباقي من الوقت 0..1)، ووجوههم لبعض */
  function pose(v, P, now, z, sg) {
    z = z || "z";
    all(v).forEach((p) => {
      if (!live(v, p, now)) return;
      const B = P.find((o) => o.id === pidOf(p)),
        A = P.find((o) => o.id === p.gb[0]);
      if (!A || !B) return;
      const h = Math.atan2(B.x - A.x, (sg || 1) * (B[z] - A[z]));
      A.gr = 1;
      A.rs = B.rs = p.gb[3] || 0; /* شدة المقاومة: تهز الاثنين */
      B.hd = Math.max(0.01, (p.gb[2] - now) / C.HOLD);
      A.gh = A.h = h;
      B.gh = B.h = h + Math.PI;
      /* نرسم الاثنين لاصقين ببعض: الممسوك على بعد ذراع بالضبط مهما تأخر الاتصال */
      const dx = B.x - A.x,
        dz = B[z] - A[z],
        l = Math.hypot(dx, dz);
      if (l > 0.05 && l < 3.2) {
        const u = Math.min(1, (now - p.gb[1]) / 160);
        (B.x += (A.x + (dx / l) * C.D - B.x) * u), (B[z] += (A[z] + (dz / l) * C.D - B[z]) * u);
      }
    });
    all(v).forEach((p) => {
      const o = P.find((q) => q.id === pidOf(p)),
        d = o && (o.me ? mine : p.dg || -9e9);
      if (o && now - d < 420) o.dg = Math.max(0, (now - d) / 1000);
    });
    near(P, z);
    stick(P, now, z);
  }
  /* ثبات الضربة: المضروب يلصق بالقبضة جزء من عُشر ثانية ثم ينقذف ويلحق مكانه الفعلي (رسم بس، الحساب ما يتغير) */
  const HS = {};
  function stick(P, now, z) {
    P.forEach((o) => {
      if (!(o.ht > -0.1 && o.ht < 0.2) || o.dead || o.fin || o.x == null || o[z] == null) return;
      let s = HS[o.id];
      if (!s || now - s.t > 400) s = HS[o.id] = { x: o.x, z: o[z], t: now };
      const dx = o.x - s.x,
        dz = o[z] - s.z;
      if (Math.hypot(dx, dz) > 3) return;
      let k = Math.max(0, Math.min(1, (o.ht - 0.055) / 0.12));
      k = k * k * (3 - 2 * k);
      o.x = s.x + dx * k;
      o[z] = s.z + dz * k;
    });
  }
  /* بُعد أقرب شخص للي يدف أو يمسك: منه نعرف كم يتقدم بجسمه */
  function near(P, z) {
    P.forEach((A) => {
      if (!((A.pn >= 0 && A.pn < 0.12) || (A.gn >= 0 && A.gn < 0.12))) return;
      let b = 2.6;
      P.forEach((B) => {
        if (B === A || B.dead || B.fin || B.x == null || B[z] == null) return;
        const l = Math.hypot(B.x - A.x, B[z] - A[z]);
        if (l < b) b = l;
      });
      A.td = b < 2.6 ? b : 0;
    });
  }
  const html = (kbd) => `<button type="button" class="fr-hit fr-grab" data-fr="grab" aria-label="امسك"><span>✊</span><b>امسك</b><kbd>${kbd || "G"}</kbd></button><button type="button" class="fr-hit fr-dodge" data-fr="dodge" aria-label="تفادى"><span>💨</span><b>تفادى</b><kbd>C</kbd></button>`;
  /* الزر: تبريد، ويضوي لما يكون فيه أحد قريب، ويتغير حسب الحالة */
  function button(el, L, H, now, near, can) {
    const dq = el.querySelector('[data-fr="dodge"]');
    if (dq && L) {
      if (!el._dgOn) {
        el._dgOn = 1;
        const kd = (e) => {
          if (!el.isConnected) return document.removeEventListener("keydown", kd);
          if (e.code !== "KeyC" || e.repeat || (e.target && /INPUT|TEXTAREA|SELECT/.test(e.target.tagName))) return;
          e.preventDefault();
          el._dg && el._dg();
        };
        document.addEventListener("keydown", kd);
        el.addEventListener("pointerdown", (e) => e.target.closest('[data-fr="dodge"]') && (e.preventDefault(), e.stopPropagation(), el._dg && el._dg()), true);
      }
      const q = Math.round(Math.max(0, Math.min(1, ((L.dgc || 0) - now) / C.DCD)) * 40),
        m = H.by ? "e" : "d";
      if (dq._q !== q) (dq._q = q), dq.style.setProperty("--cd", q * 9 + "deg"), dq.classList.toggle("wait", q > 0);
      if (dq._m !== m) (dq._m = m), (dq.querySelector("b").textContent = m === "e" ? "قاوم!" : "تفادى"), (dq.querySelector("span").textContent = m === "e" ? "💪" : "💨"), dq.classList.toggle("esc", m === "e");
    }
    const b = el.querySelector('[data-fr="grab"]'),
      h = el.querySelector('[data-fr="hit"],[data-fr="push"]');
    if (!b || !L) return;
    const w = L.gw || C.CD,
      q = H.by || H.prey ? 0 : Math.round(Math.max(0, Math.min(1, ((L.gc || 0) - now) / w)) * 40);
    if (b._q !== q) (b._q = q), b.style.setProperty("--cd", q * 9 + "deg"), b.classList.toggle("wait", q > 0);
    const m = H.by ? "e" : H.prey ? "r" : "g";
    if (b._m !== m) {
      b._m = m;
      b.querySelector("span").textContent = m === "e" ? "💪" : m === "r" ? "🖐️" : "✊";
      b.querySelector("b").textContent = m === "e" ? "قاوم!" : m === "r" ? "اتركه" : "امسك";
      b.classList.toggle("esc", m === "e");
      if (h) {
        if (!h._t) h._t = h.querySelector("b") ? h.querySelector("b").textContent : "";
        if (h._t) h.querySelector("b").textContent = m === "r" ? "ارمِه!" : h._t;
        h.classList.toggle("throw", m === "r");
      }
    }
    /* عدّاد المقاومة حول الزر: للممسوك أخضر، وللماسك إنذار إن خصمه بيفلت */
    if (m !== "g" || b._f) {
      let k = b._k || (b._k = b.appendChild(Object.assign(document.createElement("em"), { className: "gr-rs" })));
      const f = m === "g" ? 0 : Math.max(H.f || 0, m === "e" ? Math.min(0.95, ((L.wa || 0) > 0 && performance.now() - (L.wk || 0) < 1500 ? L.wa : 0) / C.NEED) : 0);
      if (b._f !== f) (b._f = f), k.style.setProperty("--f", f * 360 + "deg"), k.classList.toggle("bad", m === "r");
      k.hidden = m === "g";
    }
    const on = !!(can && !q && m === "g" && near);
    if (b._o !== on) (b._o = on), b.classList.toggle("near", on);
  }
  /* ضغطة وأنا ممسوك = محاولة إفلات */
  function wiggle(L, api, r) {
    const t = performance.now();
    if (t - (L.we || 0) < 85) return;
    L.we = t;
    L.wa = t - (L.wk || 0) > 1500 ? 1 : (L.wa || 0) + 1;
    L.wk = t;
    try {
      api.sfx.tick && api.sfx.tick();
    } catch (e) {}
    /* ضغط سريع = رسالة وحدة كل خمس ثانية بعدد الضغطات (كانت كل ضغطة رسالة، فيختنق الاتصال وينقطع اللاعب) */
    L.wn = (L.wn || 0) + 1;
    if (L.wt) return;
    const go = () => {
      L.wt = 0;
      if (!L.wn) return;
      api.send("esc", { r, n: L.wn });
      L.wn = 0;
      L.wt = setTimeout(go, 200);
    };
    go();
  }
  /* ضغطة = يمسك لين ينتهي الوقت أو تضغط مرة ثانية أو ترميه. بالماوس والكيبورد: ضغطة مطولة ثم إفلات = يتركه.
     وطول ما الزر مضغوط نعيد المحاولة (again)، فأول ما يقرب أحد ينمسك.
     release يفلت الممسوك، hit ترمي (كليك يسار وأنت ماسك باليمين). */
  function latch(ev, release, hit, again) {
    const t0 = performance.now(),
      key = ev.type === "keydown",
      right = !key && ev.button === 2;
    let done = 0,
      L = (ev.buttons || 0) & 1;
    const off = () => {
      window.removeEventListener("pointerup", up);
      window.removeEventListener("pointercancel", up);
      window.removeEventListener("pointermove", mv);
      window.removeEventListener("keyup", up);
      window.removeEventListener("blur", end);
    };
    const end = () => {
      if (done) return;
      done = 1;
      clearInterval(tm);
      off();
      if (ev.pointerType !== "touch" && performance.now() - t0 >= 700) release();
    };
    const tm = setInterval(() => (performance.now() - t0 > 6000 ? clearInterval(tm) : again && again()), 90);
    const up = (e) => {
      if (key ? e.type === "keyup" && e.code === ev.code : e.pointerId === ev.pointerId) end();
    };
    /* زر ثاني أثناء الضغط يجي كحركة مؤشر مو ضغطة جديدة */
    const mv = (e) => {
      if (!right || e.pointerId !== ev.pointerId) return;
      const l = e.buttons & 1;
      if (l && !L && hit) hit();
      L = l;
      if (!(e.buttons & 2)) end();
    };
    if (key) window.addEventListener("keyup", up);
    else window.addEventListener("pointerup", up), window.addEventListener("pointercancel", up), window.addEventListener("pointermove", mv);
    window.addEventListener("blur", end);
  }
  return { dodge, safe, dgd, guard, pguard, soft, early, evade, dodged, latch, broke, C, held, prey, free, grab, esc, out, shift, me, drag, pose, html, button, wiggle };
})();
