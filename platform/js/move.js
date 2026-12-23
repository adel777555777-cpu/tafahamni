/* =====================================================================
   حركة اللاعبين الباقين بسلاسة (لكل الألعاب الحركية)
   نعرض اللاعب الثاني متأخر جزء بسيط من الثانية بين مكانين معروفين، بدل ما نخمّن ويوقف فجأة.
   التأخير يتعدل لحاله حسب سرعة الاتصال: خط مباشر ≈ 80ms، وخط أبطأ يزيد شوي عشان ما يصير تقطيع.
   العيّنة: [الوقت, x, z, سرعة x, سرعة z]
   ===================================================================== */
window.TFM_MV = (function () {
  const MIN = 55,
    MAX = 900;
  let G = 130; /* آخر تأخير عرفناه من هالاتصال: كل لاعب وجولة جديدة تبدأ منه */
  function track(M, id, s, now) {
    let T = M[id];
    if (!T) T = M[id] = { b: [], need: [], D: 0, tg: 130, at: 0, rt: 0 };
    const l = T.b[T.b.length - 1];
    if (!l || s[0] > l[0]) {
      /* انتقال فوري (جولة جديدة): نبدأ من جديد */
      if (l && (Math.hypot(s[1] - l[1], s[2] - l[2]) > 6 || s[0] - l[0] > 4000)) (T.b.length = 0), (T.rt = 0);
      else if (l && s[0] - l[0] < 330) {
        T.need.push(now - l[0]);
        T.n = (T.n || 0) + 1;
        if (T.need.length > 24) T.need.shift();
        /* ثاني أكبر تأخير حديث: يغطي التذبذب بدون ما تخرّبه رسالة وحدة شاذة */
        const q = T.need.slice().sort((a, b) => b - a);
        T.tg = Math.max(MIN, Math.min(MAX, (q[1] || q[0]) + 12));
        if (T.n > 6) G = T.tg;
        /* أول عيّنات: نعتمد التأخير فورًا بدل ما نتدرج فيه */
        if (T.n < 5) T.D = Math.max(T.D, T.tg);
      }
      /* كان واقف (ما يرسل وهو واقف) ثم مشى: نثبّت إنه بقى مكانه لين قبل العيّنة بلحظة، عشان ما ينط أول خطوة */
      const p = T.b[T.b.length - 1];
      if (p && s[0] - p[0] >= 330) T.b.push([s[0] - Math.min(110, (s[0] - p[0]) / 2), p[1], p[2], 0, 0]);
      if (l && !T.n) T.D = Math.max(T.D, Math.min(MAX, now - s[0] + 110));
      T.b.push(s.slice());
      if (T.b.length > 14) T.b.shift();
    } else if (l && s[0] < l[0] - 4000) (T.b = [s.slice()]), (T.rt = 0);
    return T;
  }
  /* يرجع [x, z, vx, vz, التأخير] */
  function at(M, id, s, now, o) {
    const T = track(M, id, s, now),
      dt = Math.max(0, Math.min(100, now - (T.at || now)));
    if (!T.at) T.D = Math.max((o && o.min) || 0, G);
    T.at = now;
    T.D += Math.max(-dt * 0.06, Math.min(dt * 0.22, Math.max((o && o.min) || 0, T.tg) - T.D));
    const t = (T.rt = Math.max(T.rt, now - T.D)),
      B = T.b;
    let i = B.length - 1;
    while (i > 0 && B[i][0] > t) i--;
    const a = B[i],
      b = B[i + 1];
    if (!b) {
      /* تأخرت الرسالة: نكمّل بنفس السرعة ونهدّي تدريجيًا */
      const u = Math.max(0, t - a[0]) / 1000,
        lim = (o && o.ex) || 0.28,
        k = u < lim ? u - (u * u) / (2 * lim) : lim / 2,
        w = Math.max(0, 1 - u / lim);
      return [a[1] + a[3] * k, a[2] + a[4] * k, a[3] * w, a[4] * w, T.D];
    }
    if (t <= a[0]) return [a[1], a[2], a[3], a[4], T.D];
    const h = (b[0] - a[0]) / 1000,
      u = (t - a[0]) / (b[0] - a[0]),
      ax = (b[1] - a[1]) / h,
      az = (b[2] - a[2]) / h;
    if (h > 0.3 || (o && o.lin)) return [a[1] + (b[1] - a[1]) * u, a[2] + (b[2] - a[2]) * u, ax, az, T.D];
    /* منحنى ناعم يمر على المكانين بنفس سرعتهم */
    const lm = 2.4 * Math.hypot(ax, az) + 0.4,
      cv = (x, z) => {
        const l = Math.hypot(x, z);
        return l > lm ? [(x * lm) / l, (z * lm) / l] : [x, z];
      },
      [ux, uz] = cv(a[3], a[4]),
      [wx, wz] = cv(b[3], b[4]),
      u2 = u * u,
      u3 = u2 * u,
      h0 = 2 * u3 - 3 * u2 + 1,
      h1 = (u3 - 2 * u2 + u) * h,
      h2 = 3 * u2 - 2 * u3,
      h3 = (u3 - u2) * h;
    return [h0 * a[1] + h1 * ux + h2 * b[1] + h3 * wx, h0 * a[2] + h1 * uz + h2 * b[2] + h3 * wz, ux + (wx - ux) * u, uz + (wz - uz) * u, T.D];
  }
  return { at, track };
})();
