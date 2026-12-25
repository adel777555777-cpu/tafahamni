/* البوكس والمسك (لكل الألعاب الحركية): صوت بس. بدون أسهم ولا أسماء ولا أي مؤثرات على الشاشة. */
window.TFM_SHOVE = {
  show(el, api, v, a, b, kind) {
    const me = api && api.me,
      s = (api && api.sfx) || {};
    try {
      if (kind === "g") return void (me === b ? s.shoveMe : me === a ? s.shoveGot : s.shoveFar)();
      me === a || me === b ? (kind === "t" ? s.punchBig : s.jab)() : s.jabFar();
    } catch (e) {}
  },
};
