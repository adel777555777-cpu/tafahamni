/* =====================================================================
   وضوح الدف والمسك (لكل الألعاب الحركية):
   سهم متحرك من اللي دف إلى المدفوع بلون الدافع، واسم كل واحد فوق راسه،
   وسطر «فلان دفّ فلان»، وصوت مختلف: لك إذا دفيت، وغيره إذا اندفيت.
   ===================================================================== */
window.TFM_SHOVE = (function () {
  "use strict";
  const DUR = 1300;
  let LIST = [],
    seq = 0;
  const esc = (x) => String(x == null ? "" : x).replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" })[c]);
  const info = (v, id) => {
    const p = ((v && v.ps) || []).find((q) => (q.pid || q.id) === id);
    const TC = (window.NET && window.NET.TC) || {};
    return { nm: p ? p.nm : "", col: (p && TC[p.t]) || "#e8e8f0" };
  };
  /* kind: h دفعة · t رمية · g مسكة */
  function show(el, api, v, a, b, kind) {
    const A = info(v, a),
      B = info(v, b),
      me = api && api.me;
    LIST.push({ k: ++seq, a, b, t: performance.now(), A, B, g: kind === "g" });
    if (LIST.length > 8) LIST.shift();
    try {
      const s = api.sfx;
      (me === b ? s.shoveMe : me === a ? s.shoveGot : s.shoveFar)();
    } catch (e) {}
    const host = el.querySelector(".cp-stage,.fr-stage,.mg-stage,[data-fr=stage]") || el;
    let box = host.querySelector(":scope > .shv");
    if (!box) {
      box = document.createElement("div");
      box.className = "shv";
      box.setAttribute("aria-live", "polite");
      host.appendChild(box);
    }
    const verb = kind === "g" ? "✊ مسك" : kind === "t" ? "🚀 رمى" : "👊 دفّ";
    const chip = (x, id) => `<b style="--c:${x.col}">${id === me ? "أنت" : esc(x.nm || "الشخصية")}</b>`;
    const row = document.createElement("div");
    row.className = me === b ? "bad" : me === a ? "good" : "";
    /* لك: «فلان دفّك» أو «دفّيت فلان»، ولغيرك: «فلان دفّ فلان» */
    const mine = kind === "g" ? ["✊ مسكك", "✊ مسكت"] : kind === "t" ? ["🚀 رماك", "🚀 رميت"] : ["👊 دفّك", "👊 دفّيت"];
    row.innerHTML = me === b ? `${chip(A, a)}<span>${mine[0]}</span>` : me === a ? `<span>${mine[1]}</span>${chip(B, b)}` : `${chip(A, a)}<span>${verb}</span>${chip(B, b)}`;
    box.appendChild(row);
    while (box.children.length > 2) box.firstChild.remove();
    setTimeout(() => row.remove(), 1700);
  }
  /* ---- داخل المشهد ثلاثي الأبعاد ---- */
  const SC = new WeakMap();
  function label(THREE, text, col) {
    const c = document.createElement("canvas");
    c.width = 384;
    c.height = 96;
    const g = c.getContext("2d");
    g.font = "900 52px Tajawal, sans-serif";
    const w = Math.min(372, g.measureText(text).width + 44);
    g.fillStyle = "rgba(12,8,24,.92)";
    g.strokeStyle = col;
    g.lineWidth = 8;
    g.beginPath();
    g.roundRect ? g.roundRect((384 - w) / 2, 8, w, 80, 34) : g.rect((384 - w) / 2, 8, w, 80);
    g.fill();
    g.stroke();
    g.fillStyle = "#fff";
    g.textAlign = "center";
    g.textBaseline = "middle";
    g.direction = "rtl";
    g.fillText(text, 192, 52, 350);
    const t = new THREE.CanvasTexture(c);
    t.colorSpace = THREE.SRGBColorSpace;
    const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: t, depthTest: false, depthWrite: false, transparent: true, toneMapped: false }));
    s.renderOrder = 1000;
    return s;
  }
  function make(THREE, scene, e) {
    const grp = new THREE.Group();
    const geo = new THREE.ConeGeometry(0.16, 0.34, 10);
    const mat = new THREE.MeshBasicMaterial({ color: new THREE.Color(e.A.col), depthTest: false, depthWrite: false, transparent: true, toneMapped: false });
    const edge = new THREE.MeshBasicMaterial({ color: 0xffffff, depthTest: false, depthWrite: false, transparent: true, toneMapped: false, side: THREE.BackSide });
    const cones = [];
    for (let i = 0; i < 5; i++) {
      const m = new THREE.Mesh(geo, mat);
      const o = new THREE.Mesh(geo, edge);
      o.scale.setScalar(1.25);
      o.renderOrder = 998;
      m.add(o);
      m.renderOrder = 999;
      cones.push(m);
      grp.add(m);
    }
    const la = label(THREE, (e.g ? "✊ " : "👊 ") + (e.A.nm || ""), e.A.col),
      lb = label(THREE, "💫 " + (e.B.nm || "الشخصية"), e.B.col);
    grp.add(la, lb);
    scene.add(grp);
    return { grp, cones, la, lb, geo, mat, edge };
  }
  function drop(scene, o) {
    scene.remove(o.grp);
    o.geo.dispose();
    o.mat.dispose();
    o.edge.dispose();
    [o.la, o.lb].forEach((s) => (s.material.map.dispose(), s.material.dispose()));
  }
  /* get(id) يرجع مجسم اللاعب (Object3D مباشر بالمشهد) */
  function draw(THREE, scene, get) {
    let M = SC.get(scene);
    if (!M) SC.set(scene, (M = new Map()));
    const now = performance.now();
    LIST = LIST.filter((e) => now - e.t < DUR);
    M.forEach((o, k) => {
      if (!LIST.some((e) => e.k === k)) drop(scene, o), M.delete(k);
    });
    LIST.forEach((e) => {
      const a = get(e.a),
        b = get(e.b);
      if (!a || !b) return;
      let o = M.get(e.k);
      if (!o) M.set(e.k, (o = make(THREE, scene, e)));
      const age = now - e.t,
        s = Math.max(0.5, a.scale.x || 1),
        P = a.position,
        Q = b.position,
        h = 1.15 * s,
        len = Math.hypot(Q.x - P.x, Q.z - P.z),
        arc = 0.35 * s + len * 0.18,
        fade = age > DUR - 300 ? (DUR - age) / 300 : 1;
      const at = (u, out) => out.set(P.x + (Q.x - P.x) * u, P.y + (Q.y - P.y) * u + h + Math.sin(Math.PI * u) * arc, P.z + (Q.z - P.z) * u);
      const p0 = P.clone(),
        p1 = P.clone(),
        up = P.clone().set(0, 1, 0);
      o.cones.forEach((c, i) => {
        const u = 0.08 + (((i + age / 260) % 5) / 5) * 0.84;
        at(u, c.position);
        at(Math.max(0, u - 0.03), p0);
        at(Math.min(1, u + 0.03), p1);
        c.quaternion.setFromUnitVectors(up, p1.sub(p0).normalize());
        c.scale.setScalar(s * (0.75 + u * 0.6));
      });
      o.mat.opacity = o.edge.opacity = fade;
      const pop = age < 160 ? 0.6 + (age / 160) * 0.4 : 1;
      o.la.position.set(P.x, P.y + 2.05 * s, P.z);
      o.lb.position.set(Q.x, Q.y + 2.05 * s + (len < 1.6 ? 0.45 * s : 0), Q.z);
      [o.la, o.lb].forEach((x) => (x.scale.set(1.9 * s * pop, 0.475 * s * pop, 1), (x.material.opacity = fade)));
    });
  }
  return { show, draw };
})();
