/* =====================================================================
   تفهمني — المبالغ والاحتفالات
   - TFH_MONEY: عرض المبالغ بالدولار (نفس الواجهة اللي تستخدمها الألعاب)
   - confetti() و TFH_FX.burst(): احتفال خفيف بلون الهوية الجديدة
   ===================================================================== */
(function () {
  "use strict";
  const R = () => window.TFH_RATES || null;
  /* المبلغ معزول باتجاه LTR عشان ما ينقلب وسط النص العربي */
  const fmt = (v) => {
    v = Math.round(+v || 0);
    return "\u2066" + (v < 0 ? "−$" : "$") + Math.abs(v).toLocaleString("en-US") + "\u2069";
  };
  /* الزيادة بشكل «‎+500 $» (العلامة أول، والدولار بعد الرقم) */
  const gain = (v) => {
    v = Math.round(+v || 0);
    return "\u2066" + (v > 0 ? "+" : v < 0 ? "−" : "") + Math.abs(v).toLocaleString("en-US") + " $\u2069";
  };
  window.TFH_MONEY = {
    fmt,
    gain,
    prize: (id) => (R() ? R().prizeOf(id) : 150),
    rate: (id) => (R() ? R().rateOf(id) : 1),
    label: (id, m) => (R() ? R().label(id, m) : ""),
  };

  const RM = matchMedia("(prefers-reduced-motion: reduce)").matches;
  const COL = ["#ffc53d", "#ff4d5e", "#3b8bff", "#7cf0c5", "#ffffff", "#b58cff"];
  /* ---------- confetti ---------- */
  let cv = null,
    cx = null,
    parts = [],
    raf = 0;
  function frame() {
    if (!cx) return;
    cx.clearRect(0, 0, cv.width, cv.height);
    const g = 0.12 * devicePixelRatio;
    parts = parts.filter((p) => p.y < cv.height + 40 && p.life-- > 0);
    for (const p of parts) {
      p.vx *= 0.992;
      p.vy = p.vy * 0.992 + g;
      p.x += p.vx;
      p.y += p.vy;
      p.r += p.vr;
      cx.save();
      cx.translate(p.x, p.y);
      cx.rotate(p.r);
      cx.fillStyle = p.c;
      const w = p.s,
        h = p.s * (0.45 + 0.55 * Math.abs(Math.sin(p.r * 2)));
      if (p.round) {
        cx.beginPath();
        cx.arc(0, 0, w / 2, 0, Math.PI * 2);
        cx.fill();
      } else cx.fillRect(-w / 2, -h / 2, w, h);
      cx.restore();
    }
    if (parts.length) raf = requestAnimationFrame(frame);
    else {
      raf = 0;
      cv.remove();
      cv = cx = null;
    }
  }
  function ensure() {
    if (cv) return;
    cv = document.createElement("canvas");
    cv.className = "tf-confetti";
    cv.setAttribute("aria-hidden", "true");
    cv.width = innerWidth * devicePixelRatio;
    cv.height = innerHeight * devicePixelRatio;
    document.body.appendChild(cv);
    cx = cv.getContext("2d");
  }
  function confetti(o) {
    if (RM) return;
    o = o || {};
    ensure();
    const W = cv.width,
      H = cv.height,
      k = devicePixelRatio;
    const n = o.n || 140;
    for (let i = 0; i < n; i++) {
      const left = i % 2 === 0;
      parts.push({
        x: o.x != null ? o.x * k : left ? -10 : W + 10,
        y: o.y != null ? o.y * k : H * (0.55 + Math.random() * 0.2),
        vx: o.x != null ? (Math.random() - 0.5) * 14 * k : (left ? 1 : -1) * (6 + Math.random() * 9) * k,
        vy: (-8 - Math.random() * 10) * k,
        r: Math.random() * 6,
        vr: (Math.random() - 0.5) * 0.3,
        s: (6 + Math.random() * 7) * k,
        c: COL[i % COL.length],
        round: Math.random() < 0.25,
        life: 420,
      });
    }
    if (!raf) raf = requestAnimationFrame(frame);
  }
  /* الاحتفالات (القصاصات النازلة) ملغية بطلب صاحب الموقع: الدالة موجودة عشان الألعاب ما تتعطل، بس ما تعرض شي */
  window.confetti = () => {};
  void confetti;
  /* ---------- small burst at a point (x, y in CSS px) ---------- */
  function burst(x, y, c) {
    if (RM) return;
    const n = typeof c === "number" ? c : 22;
    const col = typeof c === "string" ? [c, "#ffffff", "#ffc53d"] : COL;
    for (let i = 0; i < n; i++) {
      const d = document.createElement("i");
      d.className = "tf-spark";
      const a = Math.random() * Math.PI * 2,
        r = 50 + Math.random() * 110;
      d.style.cssText = `left:${x}px;top:${y}px;background:${col[i % col.length]};--dx:${(Math.cos(a) * r).toFixed(1)}px;--dy:${(Math.sin(a) * r - 30).toFixed(1)}px`;
      document.body.appendChild(d);
      setTimeout(() => d.remove(), 900);
    }
  }
  window.TFH_FX = { burst: () => {} };
  void burst;
})();
