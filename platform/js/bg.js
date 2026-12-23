/* مؤقتات ما ينومها المتصفح: لو تبويب الهوست بالخلفية، المتصفح يبطّئ setInterval لمرة بالدقيقة
   فتعلق اللعبة بنهاية الوقت. هنا المؤقت يشتغل من Worker ويبقى دقيق. */
(function () {
  "use strict";
  const g = window,
    M = new Map();
  let w = null,
    id = 1e9;
  try {
    w = new Worker(URL.createObjectURL(new Blob(["const T={};onmessage=e=>{const[a,i,m]=e.data;if(a==='c'){clearTimeout(T[i]);clearInterval(T[i]);delete T[i]}else T[i]=a==='i'?setInterval(()=>postMessage(i),m):setTimeout(()=>{delete T[i];postMessage(i)},m)}"], { type: "text/javascript" })));
    w.onmessage = (e) => {
      const t = M.get(e.data);
      if (!t) return;
      if (t.o) M.delete(e.data);
      t.f();
    };
    w.onerror = () => (w = null);
  } catch (e) {
    w = null;
  }
  const mk = (o) => (f, m) => {
    if (!w || (o && !(m > 4))) return o ? g.setTimeout(f, m) : g.setInterval(f, m);
    const i = ++id;
    M.set(i, { f, o });
    w.postMessage([o ? "t" : "i", i, m]);
    return i;
  };
  const clr = (n) => (i) => {
    if (i > 1e9) {
      if (M.delete(i) && w) w.postMessage(["c", i]);
    } else if (i) g[n](i);
  };
  g.TFM_BG = { setTimeout: mk(1), setInterval: mk(0), clearTimeout: clr("clearTimeout"), clearInterval: clr("clearInterval") };
})();
