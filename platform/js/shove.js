/* البوكس والمسك (لكل الألعاب الحركية): صوت بس. بدون أسهم ولا أسماء ولا أي مؤثرات على الشاشة. */
window.TFM_SHOVE = {
  show(el, api, v, a, b, kind) {
    const me = api && api.me,
      s = (api && api.sfx) || {};
    try {
      /* هزّة خفيفة بيد الضارب والماسك أول ما توصل (المضروب له هزّته باللعبة) */
      if (me === a && navigator.vibrate) navigator.vibrate(kind === "h" ? 22 : 40);
    } catch (e) {}
    try {
      if (kind === "g") return void (me === b ? s.shoveMe : me === a ? s.shoveGot : s.shoveFar)();
      me === a || me === b ? (kind === "t" ? s.punchBig : s.jab)() : s.jabFar();
    } catch (e) {}
  },
};
