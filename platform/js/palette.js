/* =====================================================================
   ألوان الشخصيات (مشترك لكل الموقع والألعاب): ثمان شخصيات بنفس الشكل ولون مختلف.
   ui: لون الواجهة (إطار، اسم، حلقة) · body: لون جسم الشخصية نفسه.
   الفردي: خانة اللاعب تاخذ لون شخصيته، فكل شي يخصه بنفس اللون.
   الفرق: الإطار والحلقة بلون الفريق، وجسم الشخصية بلون صاحبها.
   ===================================================================== */
(function () {
  "use strict";
  const L = [
    ["red", "الأحمر", "#ff4d5e", 0xf04444],
    ["blue", "الأزرق", "#3b8bff", 0x1769ff],
    ["green", "الأخضر", "#22d36b", 0x31c54a],
    ["yellow", "الأصفر", "#f5c518", 0xffc928],
    ["cyan", "السماوي", "#35e4ea", 0x1fcfe0],
    ["pink", "الوردي", "#ff7ac8", 0xff6fc0],
    ["white", "الأبيض", "#dfe5f2", 0xf1f1f1],
    ["black", "الأسود", "#8088a0", 0x1c1c1e],
  ];
  const BY = {},
    HEX = {},
    OWN = {}; /* pid → مفتاح الشخصية */
  L.forEach(([k, n, ui, body]) => (HEX[ui] = body, (BY[k] = { k, n, ui, body, src: "img/ui/av_" + k + ".webp", full: "img/ui/ch_" + k + ".webp", win: "img/ui/ch_" + k + "_win.webp" })));
  /* ترتيب الألوان للي ما عنده شخصية (بوت أو لاعب يدوي) */
  const ORD = ["blue", "green", "red", "yellow", "pink", "cyan", "white", "black"];
  window.TFM_PAL = {
    keys: L.map((x) => x[0]),
    get: (k) => BY[k] || null,
    src: (k) => (BY[k] || BY.blue).src,
    own: (pid) => OWN[pid] || "",
    ui: (pid, d) => (BY[OWN[pid]] ? BY[OWN[pid]].ui : d),
    /* لون الجسم: من صاحبه أول، وإلا من لون الواجهة */
    body: (hex, pid) => (BY[OWN[pid]] ? BY[OWN[pid]].body : HEX[hex] != null ? HEX[hex] : hex),
    /* ألوان مختلفة لقائمة: كل لاعب بلونه، والباقين من الألوان الفاضية */
    fill(pids) {
      const used = new Set(pids.map((p) => OWN[p]).filter(Boolean)),
        free = ORD.filter((k) => !used.has(k));
      return pids.map((p) => BY[OWN[p] || free.shift() || "blue"].ui);
    },
    /* القائمة تتحدث مع كل تغيير بالغرفة. ترجع ألوان الخانات للفردي */
    sync(ros, n) {
      (ros || []).forEach((p) => p.pid && (BY[p.av] ? (OWN[p.pid] = p.av) : delete OWN[p.pid]));
      const seat = Array.from({ length: 6 }, (_, t) => {
        const p = (ros || []).find((q) => q.sd === t);
        return p && BY[p.av] ? p.av : "";
      });
      const used = new Set(seat.filter(Boolean)),
        free = ORD.filter((k) => !used.has(k));
      return seat.map((k) => BY[k || free.shift() || "blue"].ui);
    },
  };
})();
