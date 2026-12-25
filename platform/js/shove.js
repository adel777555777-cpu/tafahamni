/* الدف والمسك (لكل الألعاب الحركية): صوت بس. بدون أسهم ولا أسماء ولا أي مؤثرات على الشاشة. */
window.TFM_SHOVE = {
  show(el, api, v, a, b) {
    const me = api && api.me;
    try {
      const s = api.sfx;
      (me === b ? s.shoveMe : me === a ? s.shoveGot : s.shoveFar)();
    } catch (e) {}
  },
};
