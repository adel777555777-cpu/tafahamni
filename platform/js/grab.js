/* =====================================================================
   المسك (لكل الألعاب الحركية): تمسك خصمك لحظة قصيرة، تسحبه معك أو ترميه، وبعدها يفلت لحاله.
   عشان ما ينستغل: مدة قصيرة، تبريد طويل للماسك، وحماية للممسوك بعد ما يفلت.
   والممسوك يضغط بسرعة عشان يفلت أبدر. الهوست هو الحكم.
   على كل لاعب بالهوست: gb الماسك، gt البداية، gu النهاية، gc تبريد مسكته، gi حمايته من المسك.
   ===================================================================== */
window.TFM_GRAB = (function () {
  "use strict";
  const C = { R: 1.25, HOLD: 2400, MIN: 450, CD: 5500, MISS: 1500, IMM: 2600, ESC: 130, D: 0.78, SPD: 0.5, TH: 1.35 };
  const held = (S, now) => !!(S && S.gb && now < S.gu);
  /* مين ماسكه a الحين؟ */
  const prey = (M, a, now) => Object.keys(M).find((k) => M[k].gb === a && now < M[k].gu) || "";
  const free = (M, a, now) => {
    const p = prey(M, a, now);
    if (p) M[p].gu = Math.round(now);
    return p;
  };
  /* 0 ما تنحسب · 1 ما مسك أحد · 2 مسك */
  function grab(M, a, b, now, l) {
    const A = M[a],
      B = M[b];
    now = Math.round(now);
    if (!A || held(A, now) || prey(M, a, now) || now < (A.gc || 0) - 250) return 0;
    if (!B || a === b || !(l <= C.R + 0.9) || held(B, now) || now < (B.gi || 0)) return (A.gc = now + C.MISS), 1;
    free(M, b, now); /* لو كان ماسك أحد يفلته */
    A.gc = now + C.CD;
    B.gb = a;
    B.gt = now;
    B.gu = now + C.HOLD;
    B.gi = now + C.HOLD + C.IMM;
    return 2;
  }
  function esc(M, b, now) {
    const B = M[b];
    if (!held(B, now) || now - (B.ge || 0) < 70) return 0;
    B.ge = now;
    B.gu = Math.round(Math.max(B.gt + C.MIN, B.gu - C.ESC));
    return true;
  }
  const out = (S, o, now) => (S.gb && now < S.gu + 300 && (o.gb = [S.gb, S.gt, S.gu]), o);
  const shift = (S, g) => ["gt", "gu", "gc", "gi"].forEach((k) => S[k] && (S[k] += g));

  /* ---------------- عند اللاعب ---------------- */
  const all = (v) => (v.np ? v.ps.concat(v.np) : v.ps);
  const pidOf = (p) => p.pid || p.id;
  const gone = (p) => !p || p.d || p.dead || p.f || p.fin;
  const live = (v, p, now) => p.gb && now < p.gb[2] && !gone(p) && !gone(all(v).find((q) => pidOf(q) === p.gb[0]));
  /* حالتي: by مين ماسكني، prey مين ماسك أنا */
  function me(v, pid, now) {
    const r = { by: "", prey: "", u: 0 };
    all(v).forEach((p) => {
      if (!live(v, p, now)) return;
      if (pidOf(p) === pid) (r.by = p.gb[0]), (r.u = p.gb[2]);
      else if (p.gb[0] === pid) (r.prey = pidOf(p)), (r.u = p.gb[2]);
    });
    return r;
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
      B.hd = Math.max(0.01, (p.gb[2] - now) / C.HOLD);
      A.gh = A.h = h;
      B.gh = B.h = h + Math.PI;
    });
  }
  const html = (kbd) => `<button type="button" class="fr-hit fr-grab" data-fr="grab" aria-label="امسك"><span>✊</span><b>امسك</b><kbd>${kbd || "G"}</kbd></button>`;
  /* الزر: تبريد، ويضوي لما يكون فيه أحد قريب، ويتغير حسب الحالة */
  function button(el, L, H, now, near, can) {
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
      b.querySelector("b").textContent = m === "e" ? "افلت!" : m === "r" ? "اتركه" : "امسك";
      b.classList.toggle("esc", m === "e");
      if (h) {
        if (!h._t) h._t = h.querySelector("b") ? h.querySelector("b").textContent : "";
        if (h._t) h.querySelector("b").textContent = m === "r" ? "ارمِه!" : h._t;
        h.classList.toggle("throw", m === "r");
      }
    }
    const on = !!(can && !q && m === "g" && near);
    if (b._o !== on) (b._o = on), b.classList.toggle("near", on);
  }
  /* ضغطة وأنا ممسوك = محاولة إفلات */
  function wiggle(L, api, r) {
    const t = performance.now();
    if (t - (L.we || 0) < 85) return;
    L.we = t;
    L.wk = t;
    try {
      api.sfx.tick && api.sfx.tick();
    } catch (e) {}
    api.send("esc", { r });
  }
  /* ضغطة مطولة = يبقى ماسك لين تفلت الزر. ضغطة سريعة = مسكة قصيرة (ثانية).
     release يفلت الممسوك، hit ترمي (كليك يسار وأنت ماسك باليمين). */
  function latch(ev, release, hit) {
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
      off();
      const d = performance.now() - t0;
      if (d >= 350) release();
      else setTimeout(release, 1100 - d);
    };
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
  return { latch, C, held, prey, free, grab, esc, out, shift, me, drag, pose, html, button, wiggle };
})();
