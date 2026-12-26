/* =====================================================================
   تصنيف الألعاب — المرجع الوحيد (غيّر هنا فقط، وكل الشاشات تمشي عليه)
   • T: نوع اللعبة (حركية، أسئلة…) وله شعار ولون يطلع فوق كل لعبة
   • S: كم لاعب يناسبها
   • G: كل لعبة ← [النوع، العدد]
   ===================================================================== */
(function () {
  "use strict";
  const T = {
    move: { n: "حركية", c: "#ff7a2f", d: "مشي وقفز وسرعة حركة", i: '<circle cx="15" cy="4.3" r="2.3" fill="currentColor" stroke="none"/><path d="M6.2 9.6l4.3-2.2 3.4 1.9-2.6 4.6 3.4 2.6-1 4.9M11.2 14.1l-2 3.2-4.6.5M14 9.6l1.9 2.6 3.3-.6"/>' },
    aim: { n: "دقة وتصويب", c: "#ff4d6d", d: "تصويب وتوقيت مضبوط", i: '<circle cx="12" cy="12" r="7.3"/><circle cx="12" cy="12" r="2.2" fill="currentColor" stroke="none"/><path d="M12 2v4.4M12 17.6V22M2 12h4.4M17.6 12H22"/>' },
    quiz: { n: "أسئلة وأجوبة", c: "#3d9bff", d: "معلومات وسرعة بديهة", i: '<path d="M4 4.5h16v11.6h-8.2L7.4 20v-3.9H4z"/><path d="M9.9 8.4a2.2 2.2 0 1 1 3.1 2c-.7.4-1 .8-1 1.5"/><circle cx="12" cy="13.9" r=".6" fill="currentColor"/>' },
    brain: { n: "تركيز وملاحظة", c: "#a970ff", d: "ذاكرة وعين سريعة", i: '<path d="M1.8 12S5.6 5.4 12 5.4 22.2 12 22.2 12 18.4 18.6 12 18.6 1.8 12 1.8 12z"/><circle cx="12" cy="12" r="3.3"/><circle cx="12" cy="12" r="1" fill="currentColor"/>' },
    bluff: { n: "خداع وتوقّع", c: "#e84fd0", d: "تقرأ خصمك وتخدعه", i: '<path d="M3 6.2c3 1.2 6 1.2 9 0 3 1.2 6 1.2 9 0 .4 6.6-2.4 12.4-9 13.6C5.4 18.600 2.600 12.800 3 6.200z"/><path d="M6.800 10.800c1-.9 2.300-.9 3.300 0M13.900 10.800c1-.9 2.300-.9 3.300 0M8.900 15.200c2 1.200 4.200 1.200 6.200 0"/>' },
    duo: { n: "تفاهم الزملاء", c: "#21c98b", d: "كل ما فهمت خويك فزتوا", i: '<circle cx="8.200" cy="8" r="3"/><circle cx="16.400" cy="8.800" r="2.400"/><path d="M2.400 19c.3-3.800 2.500-5.900 5.800-5.900s5.500 2.100 5.800 5.900zM15.600 13.600c3.300-.3 5.500 1.600 6 5.400h-4.200"/>' },
    fun: { n: "إبداع وضحك", c: "#ffc21f", d: "رسم وميمز وضحك", i: '<circle cx="12" cy="12" r="9"/><path d="M7 13.400h10c-.4 3-2.300 4.700-5 4.700s-4.600-1.700-5-4.700z"/><path d="M7.600 9.600c.5-1 1.700-1 2.200 0M14.200 9.600c.5-1 1.700-1 2.200 0"/>' },
  };
  const S = {
    p4: { n: "4 وفوق", h: "تحتاج جمعة: 4 لاعبين وفوق", ic: "👥" },
    duel: { n: "1 ضد 1", h: "مواجهة لاعب ضد لاعب", ic: "⚔️" },
    duo: { n: "2 ضد 2", h: "فريقين، كل فريق اثنين", ic: "🤝" },
    draw: { n: "قرعة", h: "قرعة مواجهات: 1 ضد 1 ثم 1 ضد 1", ic: "🎲" },
    six: { n: "حتى 6", h: "كل لاعب لحاله · من 4 إلى 6 لاعبين", ic: "🎉" },
  };
  const G = {
    run: ["move", "p4"], arc: ["aim", "p4"], snb: ["aim", "p4"], mng: ["move", "p4"], tile: ["move", "p4"], bomb: ["move", "p4"], fire: ["move", "p4"], cpl: ["move", "p4"], hnt: ["move", "p4"],
    lzr: ["aim", "p4"], tbl: ["aim", "p4"], stop: ["aim", "p4"],
    jsr: ["bluff", "p4"], brg: ["bluff", "p4"], bln: ["bluff", "p4"], mdq: ["bluff", "p4"],
    bra: ["fun", "p4"], meme: ["fun", "p4"],
    glass: ["bluff", "duel"], pen: ["aim", "duel"], ball: ["aim", "duel"], cut: ["aim", "duel"],
    khl: ["quiz", "duel"], ltr: ["quiz", "duel"], pasha: ["quiz", "duel"], quiz: ["quiz", "duel"],
    diff: ["brain", "duel"], scr: ["brain", "duel"], shf: ["brain", "duel"], thief: ["brain", "duel"], eng: ["brain", "duel"],
    words: ["duo", "duo"], bet: ["duo", "duo"], sync: ["duo", "duo"], taste: ["duo", "duo"], cook: ["duo", "duo"],
    trivia: ["quiz", "duo"], memo: ["quiz", "duo"], clip: ["quiz", "duo"],
    race: ["quiz", "draw"], tob: ["bluff", "draw"],
  };
  const of = (id) => G[id] || ["fun", "duel"];
  const type = (id) => T[of(id)[0]];
  const svg = (k) => `<svg viewBox="0 0 24 24" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">${T[k].i}</svg>`;
  /* الشعار: دائرة بلون النوع + اسمه. cls: tg-s صغير، tg-l كبير، tg-i بدون اسم */
  const badge = (id, cls) => `<span class="tg ${cls || ""}" style="--g:${type(id).c}" title="${type(id).n}: ${type(id).d}"><i>${svg(of(id)[0])}</i><b>${type(id).n}</b></span>`;
  /* قسم العدد: الوضع المختار يعرض ألعابه كلها بقسم واحد (كلها تنلعب بعددكم) */
  const modeOf = (cfg) => (window.TFM_MODES && cfg ? TFM_MODES.of(cfg) : null);
  const setNow = (M) => (S.now = { n: M.sh, h: `كل هالألعاب تنلعب بعددكم (${M.t})`, ic: M.ic });
  const grp = (id, cfg) => {
    const M = modeOf(cfg);
    return M ? (setNow(M), "now") : of(id)[1];
  };
  const size = (id, cls) => {
    let M = null;
    try {
      const c = window.NET && ((NET.H.sv && NET.H.sv.cfg) || (NET.C.view && NET.C.view.room && NET.C.view.room.cfg));
      M = modeOf(c);
    } catch (e) {}
    if (M && TFM_MODES.kind(M, id)) return `<span class="tgz tgz-${M.need > 3 && M.cfg.md === "ind" ? "six" : M.k === "1v1" ? "duel" : "duo"} ${cls || ""}">${M.ic} ${M.sh}</span>`;
    const k = of(id)[1];
    return `<span class="tgz tgz-${k} ${cls || ""}">${S[k].ic} ${S[k].n}</span>`;
  };
  /* ترتيب الأقسام: الأنسب لعدد الغرفة أول */
  const order = (cfg) => {
    const M = modeOf(cfg);
    if (M) return setNow(M), ["now"];
    return (cfg && cfg.md) !== "ind" ? ["duo", "p4", "draw", "duel"] : ["duel", "draw", "p4", "duo"];
  };
  window.TFM_TAGS = { T, S, G, of, type, svg, badge, size, order, grp };
})();
