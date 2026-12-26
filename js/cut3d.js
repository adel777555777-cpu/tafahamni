/* القطع المثالي — المشهد ثلاثي الأبعاد (Three.js r158)
   • طاولة حجر سوداء بحواف ذهبية متوهجة، رايات وفوانيس، وستيك مشوي مبني من نفس المضلع اللي ينحسب.
   • أنت بالجهة القريبة والخصوم قبالك، وكل واحد بيده سكين طويل.
   • خطك أنت بس يبان وقت الاختيار. بالكشف: خطوط الكل، نزلة السكين، انفصال النصفين، والخط المثالي.
   • الحسم كله من منطق اللعبة؛ الرسم بس يعرض. */
(function () {
  "use strict";
  const TAU = Math.PI * 2;
  const TH = 0.42; /* سماكة الستيك */
  const cl = (v, a, b) => Math.max(a, Math.min(b, v));
  function rng(s) {
    return () => ((s = (s * 16807) % 2147483647), s / 2147483647);
  }
  function create(THREE, canvas, opt) {
    const L = opt.logic;
    const mob = matchMedia("(pointer:coarse)").matches || Math.min(screen.width, screen.height) < 700;
    const RM = matchMedia("(prefers-reduced-motion: reduce)").matches;
    const renderer = new THREE.WebGLRenderer({ canvas, antialias: false, powerPreference: "high-performance" });
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, mob ? 1.6 : 1.75));
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.shadowMap.enabled = true;
    renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    const scene = new THREE.Scene();
    scene.background = new THREE.Color(0x0c0807);
    scene.fog = new THREE.Fog(0x0c0807, 16, 34);
    const camera = new THREE.PerspectiveCamera(36, 1, 0.1, 80);
    /* p112: أجواء الماب */
    window.TFM_SCN && window.TFM_SCN(THREE, scene, "table", { r: 8 });
    const V3 = (x, y, z) => new THREE.Vector3(x, y, z);

    scene.add(new THREE.HemisphereLight(0xd8dcff, 0x3a1c0c, 0.85));
    const key = new THREE.DirectionalLight(0xfff0de, 2.6);
    key.position.set(-4, 9, 4);
    key.castShadow = true;
    key.shadow.mapSize.set(mob ? 1024 : 2048, mob ? 1024 : 2048);
    key.shadow.bias = -0.0005;
    key.shadow.normalBias = 0.03;
    Object.assign(key.shadow.camera, { left: -6, right: 6, top: 6, bottom: -6, near: 1, far: 30 });
    scene.add(key);
    const warm = new THREE.PointLight(0xff8a30, mob ? 8 : 12, 14, 1.6);
    warm.position.set(0, 2.4, -3.6);
    scene.add(warm);

    const K = window.TFM_CINE(THREE, { renderer, scene, camera, mob, RM, sun: key, exposure: 1.0 });
    const FX = window.TFM_MAP(THREE, K, { scene, mob });
    const ctex = (w, h, fn) => {
      const c = document.createElement("canvas");
      c.width = w;
      c.height = h;
      fn(c.getContext("2d"), w, h);
      const t = new THREE.CanvasTexture(c);
      t.colorSpace = THREE.SRGBColorSpace;
      t.anisotropy = 4;
      return t;
    };
    const glow = (hex, k) => new THREE.MeshBasicMaterial({ color: K.glowC(hex, k || 1.4), toneMapped: false });
    const mesh = (g, m, x, y, z, sh) => {
      const e = new THREE.Mesh(g, m);
      e.position.set(x || 0, y || 0, z || 0);
      if (sh) e.castShadow = e.receiveShadow = true;
      scene.add(e);
      return e;
    };

    /* ---------------- الأرضية والطاولة ---------------- */
    const floor = mesh(new THREE.PlaneGeometry(40, 40), K.world(K.stone("slab", new THREE.Color(0.62, 0.46, 0.38)), 0.45), 0, -1.1, 0);
    floor.rotation.x = -Math.PI / 2;
    floor.receiveShadow = true;
    const oct = (w, d, c, h, bev) => {
      const s = new THREE.Shape();
      const P = [[-w + c, -d], [w - c, -d], [w, -d + c], [w, d - c], [w - c, d], [-w + c, d], [-w, d - c], [-w, -d + c]];
      P.forEach((p, i) => (i ? s.lineTo(p[0], p[1]) : s.moveTo(p[0], p[1])));
      const g = new THREE.ExtrudeGeometry(s, { depth: h, bevelEnabled: bev > 0, bevelSize: bev, bevelThickness: bev, bevelSegments: 2 });
      g.rotateX(Math.PI / 2); /* السطح العلوي عند y=0 والعمق لتحت */
      g.translate(0, -bev, 0);
      return { g, P };
    };
    /* لوح خشب جوز: يفصل الستيك والشخصيات عن الأرضية */
    const slabTex = ctex(1024, 768, (x, w, h) => {
      const r = rng(5), N = 9;
      for (let i = 0; i < N; i++) {
        const l = 27 + r() * 9;
        x.fillStyle = `hsl(${25 + r() * 7},${36 + r() * 10}%,${l}%)`;
        x.fillRect(0, (i * h) / N, w, h / N);
        x.save();
        x.beginPath();
        x.rect(0, (i * h) / N, w, h / N);
        x.clip();
        const kx = r() * w, ky = ((i + 0.5) * h) / N;
        for (let k = 0; k < 34; k++) {
          const y = (i * h) / N + (k / 34) * (h / N), a = 3 + r() * 5, q = r() * 6;
          x.strokeStyle = r() < 0.6 ? `rgba(38,16,6,${0.12 + r() * 0.3})` : `rgba(230,170,110,${0.06 + r() * 0.14})`;
          x.lineWidth = 0.8 + r() * 2;
          x.beginPath();
          for (let u = 0; u <= 32; u++) {
            const px = (u / 32) * w, d = Math.exp(-Math.pow((px - kx) / 60, 2)) * 13 * Math.sign(y - ky);
            u ? x.lineTo(px, y + Math.sin(u * 0.4 + q) * a * 0.5 + d) : x.moveTo(px, y);
          }
          x.stroke();
        }
        x.restore();
        x.fillStyle = "rgba(14,6,3,.85)";
        x.fillRect(0, (i * h) / N - 1.5, w, 3);
      }
    });
    slabTex.wrapS = slabTex.wrapT = THREE.RepeatWrapping;
    slabTex.repeat.set(0.16, 0.2);
    slabTex.offset.set(0.5, 0.5);
    const T = oct(3.55, 2.6, 0.45, 0.42, 0.06);
    mesh(T.g, new THREE.MeshStandardMaterial({ map: slabTex, roughness: 0.48, envMapIntensity: 0.8 }), 0, 0, 0, true);
    const edge = (y, k) => {
      const pts = T.P.map((p) => V3(p[0] * k, y, p[1] * k));
      const path = new THREE.CurvePath();
      pts.forEach((p, i) => path.add(new THREE.LineCurve3(p, pts[(i + 1) % pts.length])));
      mesh(new THREE.TubeGeometry(path, 240, 0.028, 6, true), glow(0xffa030, 1.6));
    };
    edge(-0.02, 1.012);
    edge(-0.52, 1.012);

    /* رايات وفوانيس بالخلف */
    const banTex = ctex(96, 240, (x, w, h) => {
      x.fillStyle = "#4a0f10";
      x.beginPath();
      x.moveTo(0, 0);
      x.lineTo(w, 0);
      x.lineTo(w, h - 36);
      x.lineTo(w / 2, h);
      x.lineTo(0, h - 36);
      x.fill();
      x.strokeStyle = "#e0a23c";
      x.lineWidth = 7;
      x.stroke();
      x.fillStyle = "#ffc24a";
      x.beginPath();
      [[20, 130], [26, 92], [38, 112], [48, 82], [58, 112], [70, 92], [76, 130]].forEach((p, i) => (i ? x.lineTo(...p) : x.moveTo(...p)));
      x.fill();
    });
    [-1, 1].forEach((s) => {
      mesh(new THREE.PlaneGeometry(0.9, 2.3), new THREE.MeshBasicMaterial({ map: banTex, transparent: true }), s * 3.7, 0.9, -4.6);
      const col = new THREE.MeshStandardMaterial({ color: 0x2a1c14, roughness: 0.4, metalness: 0.7 });
      mesh(new THREE.CylinderGeometry(0.42, 0.5, 0.35, 16), col, s * 4.5, -0.9, -2.6, true);
      mesh(new THREE.CylinderGeometry(0.52, 0.3, 0.34, 20), new THREE.MeshStandardMaterial({ color: 0xc98f3c, metalness: 0.9, roughness: 0.35 }), s * 4.5, -0.58, -2.6, true);
      const fl = mesh(new THREE.PlaneGeometry(1, 1.7).translate(0, 0.72, 0), FX.flame(), s * 4.5, -0.45, -2.6);
      fl.scale.setScalar(1.25);
      fl.renderOrder = 5;
    });
    /* إكليل الجبل والملح */
    const herb = new THREE.MeshStandardMaterial({ color: 0x55713a, roughness: 0.8 });
    const rr = rng(12);
    [[-2.9, -1.5, 0.7], [2.9, -1.45, -0.7], [-2.85, 1.35, -0.5]].forEach(([x, z, a]) => {
      const g = new THREE.Group();
      g.position.set(x, 0.05, z);
      g.rotation.y = a;
      const stem = new THREE.Mesh(new THREE.CylinderGeometry(0.014, 0.02, 0.9, 5), herb);
      stem.rotation.z = Math.PI / 2;
      g.add(stem);
      for (let i = 0; i < 22; i++) {
        const n = new THREE.Mesh(new THREE.CapsuleGeometry(0.014, 0.16, 2, 5), herb);
        const t = -0.42 + (i / 22) * 0.84,
          sd = i % 2 ? 1 : -1;
        n.position.set(t + 0.05, rr() * 0.03, sd * 0.07);
        n.rotation.set(Math.PI / 2, 0, -sd * (0.7 + rr() * 0.3), "ZXY");
        g.add(n);
      }
      scene.add(g);
    });
    const salt = new THREE.MeshStandardMaterial({ color: 0xf2ece4, roughness: 0.3 });
    for (let i = 0; i < 46; i++) mesh(new THREE.OctahedronGeometry(0.015 + rr() * 0.03), salt, 2.85 + (rr() - 0.5) * 0.7, 0.02, 1.4 + (rr() - 0.5) * 0.5).rotation.set(rr() * 3, rr() * 3, 0);

    /* ---------------- الستيك ---------------- */
    const grillTex = ctex(512, 512, (x, w, h) => {
      const g = x.createRadialGradient(w / 2, h / 2, 40, w / 2, h / 2, w * 0.62);
      g.addColorStop(0, "#b5452a");
      g.addColorStop(0.7, "#9a3320");
      g.addColorStop(1, "#6e2014");
      x.fillStyle = g;
      x.fillRect(0, 0, w, h);
      const r = rng(31);
      for (let i = 0; i < 2600; i++) {
        const k = r();
        x.fillStyle = k < 0.45 ? "rgba(70,16,8,.35)" : k < 0.85 ? "rgba(225,110,70,.28)" : "rgba(255,205,170,.22)";
        x.beginPath();
        x.ellipse(r() * w, r() * h, 2 + r() * 9, 1 + r() * 4, r() * 3, 0, TAU);
        x.fill();
      }
      /* خطوط الشواية بشكل متقاطع */
      x.lineCap = "round";
      [0.72, -0.72].forEach((a) => {
        x.save();
        x.translate(w / 2, h / 2);
        x.rotate(a);
        for (let i = -7; i <= 7; i++) {
          x.strokeStyle = "rgba(34,8,4,.82)";
          x.lineWidth = 11;
          x.beginPath();
          x.moveTo(-w, i * 58 + 8);
          x.lineTo(w, i * 58 + 8);
          x.stroke();
          x.strokeStyle = "rgba(255,150,90,.28)";
          x.lineWidth = 3;
          x.beginPath();
          x.moveTo(-w, i * 58 + 17);
          x.lineTo(w, i * 58 + 17);
          x.stroke();
        }
        x.restore();
      });
    });
    const sideTex = ctex(256, 64, (x, w, h) => {
      const g = x.createLinearGradient(0, 0, 0, h);
      g.addColorStop(0, "#5a180c");
      g.addColorStop(0.5, "#a2442a");
      g.addColorStop(1, "#4a130a");
      x.fillStyle = g;
      x.fillRect(0, 0, w, h);
      const r = rng(77);
      for (let i = 0; i < 500; i++) {
        x.fillStyle = r() < 0.5 ? "rgba(40,8,4,.4)" : "rgba(240,160,120,.25)";
        x.fillRect(r() * w, r() * h, 2 + r() * 5, 2 + r() * 4);
      }
    });
    sideTex.wrapS = sideTex.wrapT = THREE.RepeatWrapping;
    /* إحداثيات الخامة = إحداثيات الطاولة */
    grillTex.repeat.set(0.23, 0.23);
    grillTex.offset.set(0.5, 0.5);
    sideTex.repeat.set(0.7, 1 / TH);
    const topM = new THREE.MeshPhysicalMaterial({ map: grillTex, roughness: 0.42, clearcoat: 0.55, clearcoatRoughness: 0.35 }),
      sideM = new THREE.MeshStandardMaterial({ map: sideTex, roughness: 0.5 }),
      cutM = new THREE.MeshStandardMaterial({ color: 0xd4685a, roughness: 0.55, emissive: 0x3a0c08 });
    function steakMesh(P) {
      const s = new THREE.Shape();
      P.forEach((p, i) => (i ? s.lineTo(p[0], -p[1]) : s.moveTo(p[0], -p[1])));
      const g = new THREE.ExtrudeGeometry(s, { depth: TH - 0.1, bevelEnabled: true, bevelThickness: 0.05, bevelSize: 0.045, bevelOffset: -0.045, bevelSegments: 3, curveSegments: 1 });
      g.rotateX(-Math.PI / 2);
      g.translate(0, 0.06, 0);
      /* الأغطية: العلوي خامة شواء، والجوانب خامة اللحم */
      const m = new THREE.Mesh(g, [topM, sideM]);
      m.castShadow = m.receiveShadow = true;
      return m;
    }
    const steak = new THREE.Group();
    scene.add(steak);
    let shapeKey = "",
      halves = null;
    function clearSteak() {
      for (let i = steak.children.length - 1; i >= 0; i--) {
        const c = steak.children[i];
        steak.remove(c);
        c.traverse((o) => o.geometry && o.geometry.dispose());
      }
      halves = null;
    }
    function buildWhole(P) {
      clearSteak();
      steak.add(steakMesh(P));
    }
    /* وجه القطع: شرائح على طول الخط داخل الستيك (P ملفوف عكس الزاوية) */
    function faces(P, x, a) {
      P = L.rot(P, a);
      const zs = [];
      P.forEach((p, i) => {
        const q = P[(i + 1) % P.length];
        if (p[0] <= x !== q[0] <= x) zs.push(p[1] + ((q[1] - p[1]) * (x - p[0])) / (q[0] - p[0]));
      });
      zs.sort((a, b) => a - b);
      const out = [];
      for (let i = 0; i + 1 < zs.length; i += 2) out.push([zs[i] + 0.03, zs[i + 1] - 0.03]);
      return out;
    }
    /* نقطة على خط القطع: s على طول الخط، o بُعد عنه */
    const on = (x, a, s, o) => [Math.cos(a) * (x + (o || 0)) - Math.sin(a) * s, Math.sin(a) * (x + (o || 0)) + Math.cos(a) * s];
    function buildSplit(P, x, a) {
      clearSteak();
      const f = faces(P, x, a);
      halves = [1, -1].map((side) => {
        const h = new THREE.Group();
        h.add(steakMesh(L.halfA(P, x, a, side)));
        f.forEach(([p, q]) => {
          const m = new THREE.Mesh(new THREE.PlaneGeometry(Math.max(0.01, q - p), TH - 0.08), cutM);
          const c = on(x, a, (p + q) / 2, side * 0.004);
          m.rotation.y = Math.atan2(Math.cos(a) * side, Math.sin(a) * side);
          m.position.set(c[0], TH / 2, c[1]);
          h.add(m);
        });
        steak.add(h);
        return { side: -side, h, n: [Math.cos(a), Math.sin(a)] };
      });
    }

    /* ---------------- خطوط القطع ---------------- */
    function mkLine(col, k, grab) {
      const g = new THREE.Group(),
        m = glow(col, k || 1.5);
      m.transparent = true;
      for (let z = -1.68; z < 1.7; z += 0.24) {
        const d = new THREE.Mesh(new THREE.BoxGeometry(0.045, 0.02, 0.15), m);
        d.position.z = z;
        g.add(d);
      }
      [-1, 1].forEach((s) => {
        const a = new THREE.Mesh(new THREE.ConeGeometry(0.11, 0.24, 4), m);
        a.rotation.x = (s * Math.PI) / 2;
        a.position.z = s * 1.82;
        g.add(a);
        /* مقبض اللف: دائرة تمسكها من الطرف */
        if (grab) {
          const r = new THREE.Mesh(new THREE.TorusGeometry(0.2, 0.03, 8, 28), m);
          r.rotation.x = Math.PI / 2;
          r.position.z = s * 1.86;
          g.add(r);
        }
      });
      g.position.y = TH + 0.09;
      g.visible = false;
      g.userData.m = m;
      scene.add(g);
      return g;
    }
    /* يحط الخط بمكانه وزاويته، ويمده على قد الاتجاه */
    const lay = (g, x, a, y) => {
      g.position.set(Math.cos(a) * x, y, Math.sin(a) * x);
      g.rotation.y = -a;
      g.scale.set(1, 1, L.ext(a) / 1.86);
    };
    const myLine = mkLine(0xffd23a, 1.5, 1),
      bestLine = mkLine(0xffe27a, 2.1);
    const lines = new Map();

    /* ---------------- السكاكين ---------------- */
    const steel = new THREE.MeshStandardMaterial({ color: 0xdfe6ee, metalness: 0.95, roughness: 0.18, envMapIntensity: 1.8 }),
      grip = new THREE.MeshStandardMaterial({ color: 0x3a2212, roughness: 0.6 }),
      brass = new THREE.MeshStandardMaterial({ color: 0xd9a441, metalness: 0.9, roughness: 0.3 });
    function mkBlade(len) {
      /* نصل طويل على محور X */
      const s = new THREE.Shape();
      s.moveTo(0, -0.085);
      s.lineTo(len * 0.8, -0.085);
      s.quadraticCurveTo(len * 0.96, -0.06, len, 0.075);
      s.lineTo(0, 0.075);
      const g = new THREE.Group();
      const b = new THREE.Mesh(new THREE.ExtrudeGeometry(s, { depth: 0.016, bevelEnabled: true, bevelSize: 0.006, bevelThickness: 0.006, bevelSegments: 1 }), steel);
      b.position.z = -0.008;
      const h = new THREE.Mesh(new THREE.CapsuleGeometry(0.052, 0.34, 4, 8), grip);
      h.rotation.z = Math.PI / 2;
      h.position.x = -0.24;
      const gd = new THREE.Mesh(new THREE.BoxGeometry(0.05, 0.2, 0.075), brass);
      g.add(b, h, gd);
      b.castShadow = true;
      return g;
    }
    /* أثر النصل وقت الضربة: لمعة بيضا على طول القطع */
    const slash = new THREE.Mesh(new THREE.PlaneGeometry(1, 1), new THREE.MeshBasicMaterial({ color: K.glowC(0xffffff, 2.2), transparent: true, opacity: 0, depthWrite: false, side: THREE.DoubleSide, toneMapped: false }));
    slash.visible = false;
    scene.add(slash);

    /* ---------------- الشخصيات ---------------- */
    const chars = new Map();
    function mkChar(col, pid) {
      const c = window.TFM_CHAR.build(THREE, { pid, col, ring: col, rr: 0.36 });
      K.hero(c);
      /* سيف طويل بيدينه: النصل على محور z لقدام، واليدين على المقبض */
      const knife = new THREE.Group(),
        bl = mkBlade(2.15);
      bl.rotation.y = -Math.PI / 2;
      knife.add(bl);
      c.up.add(knife);
      c.gun = knife;
      c.grip = [V3(0, 0, 0), V3(0, 0, 0)];
      const base = mesh(new THREE.CylinderGeometry(0.46, 0.52, 0.14, 24), new THREE.MeshStandardMaterial({ color: 0x241a14, metalness: 0.6, roughness: 0.4 }), 0, 0.07, 0, true);
      scene.add(c.root);
      return { c, col, knife, base, f: null, k: POSE.rest.slice(), kv: [0, 0, 0, 0, 0], x: 0, z: 0 };
    }
    /* وضعيات السيف بيد الشخصية: [y المقبض، z المقبض، ميلان النصل (0 أفقي لقدام، 1.57 فوق، 2.4 ورا)، لفته يمين، x المقبض] */
    const POSE = {
      rest: [0.6, 0.27, 1.12, -0.28, -0.05] /* حارس: النصل فوق قدامه */,
      aim: [0.66, 0.34, 0.1, 0, 0] /* فوق الستيك على خط القطع */,
      ready: [0.72, 0.3, 0.62, 0, 0],
      up: [1.16, 0.1, 2.35, 0, 0] /* رفعة كاملة فوق الراس */,
      down: [0.34, 0.44, -0.13, 0, 0] /* ضربة لتحت */,
      draw: [0.36, 0.2, -0.1, 0, 0] /* يسحب النصل لعنده */,
      win: [1.22, 0.16, 1.5, 0.25, -0.06],
      sad: [0.36, 0.26, -0.75, 0.3, -0.05],
    };
    const HV = V3();
    function hold(C, to, K1, D1, dt) {
      for (let i = 0; i < 5; i++)
        for (let n = Math.max(1, Math.ceil(dt / 0.012)), h = dt / n; n--; ) (C.kv[i] += (K1 * (to[i] - C.k[i]) - D1 * C.kv[i]) * h), (C.k[i] += C.kv[i] * h);
      const [y, z, r, w, x] = C.k;
      C.knife.position.set(x, y, z);
      C.knife.rotation.set(-r, w, 0, "YXZ");
      C.knife.updateMatrix();
      /* اليد اليمين تحت الواقي، واليسار بآخر المقبض */
      C.c.grip[1].copy(HV.set(0, 0, -0.13).applyMatrix4(C.knife.matrix));
      C.c.grip[0].copy(HV.set(0, 0, -0.31).applyMatrix4(C.knife.matrix));
    }
    function dropChar(C) {
      scene.remove(C.c.root);
      scene.remove(C.base);
    }

    K.tune(scene, { basic: 1.4 });

    let done = "",
      popped = "",
      steam = 0;
    const t0 = performance.now();
    function update(v, c) {
      const now = c.now,
        dt = c.dt,
        tt = (performance.now() - t0) / 1000;
      const rev = (v.ph === "rev" || v.ph === "final") && v.rows && v.R;
      const me = c.me;
      /* مين واقف على الطاولة: لاعبين الجولة (أنت بالجهة القريبة) */
      let act = v.pl.filter((p) => p.pl);
      if (!act.length) act = v.pl.slice(0, 2);
      const near = act.find((p) => p.pid === me) || act[act.length - 1];
      const far = act.filter((p) => p !== near);
      const seats = new Map([[near.pid, { p: near, z: 2.08, home: 0, face: Math.PI }]]);
      far.forEach((p, i) => seats.set(p.pid, { p, z: -2.08, home: (i - (far.length - 1) / 2) * (far.length > 4 ? 1.02 : 1.3), face: 0 }));
      chars.forEach((C, id) => {
        if (!seats.has(id) || C.col !== c.colOf(seats.get(id).p.t)) {
          dropChar(C);
          chars.delete(id);
        }
      });

      /* الستيك */
      const sk = v.poly ? v.gid + ":" + v.rd + ":" + v.poly[0][0] : "";
      /* القطعة تنقطع على خطك أنت، أو على خط الأدق لو تتفرج */
      let row = null;
      if (rev) row = v.rows.find((r) => r.pid === me && r.x != null) || [...v.rows].filter((r) => r.x != null).sort((a, b) => a.err - b.err)[0];
      const split = rev && row && now >= v.D + 130;
      const want = sk + (split ? ":s" + row.x.toFixed(4) + "_" + row.a : "");
      if (want !== shapeKey) {
        shapeKey = want;
        if (!v.poly) clearSteak();
        else if (split) buildSplit(v.poly, row.x, row.a);
        else buildWhole(v.poly);
      }
      /* دخول القطعة */
      if (v.ph === "sel") {
        const u = cl((now - (v.S - 1200)) / 500, 0, 1);
        steak.position.y = RM ? 0 : Math.pow(1 - u, 2) * 1.6;
      } else steak.position.y = 0;
      if (halves) {
        /* النصين يتباعدون على اتجاه القطع ويميلون شوي، فوجه القطع يبان */
        const u = cl((now - v.D - 170) / 620, 0, 1),
          e1 = 1 - Math.pow(1 - u, 3),
          gap = 0.3 * e1;
        halves.forEach((h) => {
          h.h.position.set(h.n[0] * h.side * gap, Math.sin(Math.min(1, u * 1.6) * Math.PI) * 0.07, h.n[1] * h.side * gap);
          h.h.rotation.set(h.n[1] * h.side * 0.05 * e1, 0, -h.n[0] * h.side * 0.05 * e1);
        });
      }

      /* خطي أنا وقت الاختيار */
      const mineU = v.ph === "sel" ? c.u : null;
      myLine.visible = v.ph === "sel" && mineU != null;
      if (myLine.visible) {
        lay(myLine, mineU * L.TRACK, c.a, TH + 0.09);
        myLine.userData.m.opacity = 0.75 + 0.25 * Math.sin(tt * 7);
      }
      /* خطوط الكشف */
      const seen = new Set();
      if (rev && now >= v.R) {
        v.rows.forEach((r, i) => {
          if (r.x == null) return;
          seen.add(r.pid);
          let l = lines.get(r.pid);
          const col = c.colOf(r.t);
          if (!l || l.userData.col !== col) {
            if (l) scene.remove(l);
            l = mkLine(col, 1.35);
            l.userData.col = col;
            lines.set(r.pid, l);
          }
          const u = cl((now - v.R) / 450, 0, 1);
          l.visible = true;
          lay(l, r.x, r.a, TH + 0.09 + i * 0.012 + (1 - u) * 0.6);
          if (r === row && now >= v.D + 130) l.visible = false;
          l.userData.m.opacity = u * (now >= v.Z && r !== row ? 0.85 : 1);
        });
      }
      lines.forEach((l, id) => {
        if (!seen.has(id)) l.visible = false;
      });
      bestLine.visible = !!rev && !!row && now >= v.Z + 1100;
      if (bestLine.visible) {
        lay(bestLine, row.b, row.a, TH + 0.16);
        bestLine.userData.m.opacity = 0.7 + 0.3 * Math.sin(tt * 8);
      }
      /* لمعة الضربة */
      const sl = rev && row ? (now - v.D - 40) / 300 : -1;
      slash.visible = sl > 0 && sl < 1;
      if (slash.visible) {
        const p = on(row.x, row.a, 0);
        slash.position.set(p[0], TH * 0.5 + 0.35, p[1]);
        slash.rotation.y = Math.PI / 2 - row.a;
        slash.scale.set(L.ext(row.a) * 2 * Math.min(1, sl * 3), 1.1 * (1 - sl), 1);
        slash.material.opacity = 0.55 * (1 - sl);
      }
      const pk = rev && row ? v.R + ":" + row.pid : "";
      if (rev && row && now >= v.D + 130 && popped !== pk) {
        popped = pk;
        if (now < v.D + 900) {
          if (!RM) K.shake(0.16);
          const good = row.err < 1;
          const P0 = (s) => on(row.x, row.a, s);
          faces(v.poly, row.x, row.a).forEach(([a, b]) => {
            for (let i = 0; i < 26; i++) {
              const q = P0(a + Math.random() * (b - a));
              K.spark(q[0], TH, q[1], K.rnd(2), 1.5 + Math.random() * (good ? 3.5 : 1.8), K.rnd(0.8), 0.4 + Math.random() * 0.5, 1, good ? 0.75 : 0.45, good ? 0.15 : 0.1);
            }
            for (let i = 0; i < 5; i++) ((q) => K.cloud(q[0] + K.rnd(0.2), TH + 0.1, q[1], K.rnd(0.3), 0.5, K.rnd(0.3), 0.3, 1.1, { a: 0.3 }))(P0(a + Math.random() * (b - a)));
          });
        }
      }
      /* بخار خفيف */
      steam += dt;
      if (v.poly && steam > (mob ? 0.55 : 0.3)) {
        steam = 0;
        const p = v.poly[(Math.random() * v.poly.length) | 0];
        K.cloud(p[0] * 0.6, TH + 0.05, p[1] * 0.6, K.rnd(0.08), 0.32, K.rnd(0.08), 0.26, 1.8, { a: 0.13 });
      }

      /* الشخصيات */
      seats.forEach((S, id) => {
        let C = chars.get(id);
        if (!C) {
          C = mkChar(c.colOf(S.p.t), S.p.pid);
          chars.set(id, C);
        }
        const r = rev ? v.rows.find((q) => q.pid === id) : null,
          mineNow = id === me && v.ph === "sel" && mineU != null;
        /* يوقف عند طرف خط القطع: يدور حول الستيك على حسب الزاوية. زاوية الوقفة f على بيضاوي حول القطعة */
        const RX = 2.78,
          RZ = 2.1,
          home = Math.atan2(S.home / RX, S.z / RZ);
        const at = (x, a) => {
          const E = L.ends(x, a),
            fs = E.map((q) => Math.atan2(q[0] / RX, q[1] / RZ)),
            ref = C.f == null ? home : C.f,
            df = fs.map((q) => Math.abs(Math.atan2(Math.sin(q - ref), Math.cos(q - ref))));
          return fs[df[0] <= df[1] + 0.05 ? 0 : 1];
        };
        let tf = home,
          face = null;
        /* القطع المشترك: كل واحد يوقف عند طرفه */
        const ek = v.ph === "sel" && c.ends ? c.ends.ids.indexOf(id) : -1;
        if (ek >= 0) {
          const q = L.endPt(c.ends.T[ek]);
          tf = Math.atan2(q[0] / RX, q[1] / RZ);
        } else if (mineNow) (tf = at(mineU * L.TRACK, c.a)), (face = c.a);
        else if (r && r.x != null && now >= v.R) (tf = at(r.x, r.a)), (face = r.a);
        else if (v.ph === "sel" && S.p.pl && !S.p.ch) tf = home + Math.sin(tt * 1.1 + S.home * 3 + S.z) * 0.13; /* تذبذب شكلي ما يكشف شي */
        if (C.f == null) C.f = tf;
        const df = Math.atan2(Math.sin(tf - C.f), Math.cos(tf - C.f)),
          mv = cl(df * Math.min(1, dt * 9), -dt * 3.4, dt * 3.4);
        C.f += mv;
        const crowdOff = r && id !== (row && row.pid) && now >= v.D - 700 ? 0.34 : 0; /* الباقين يوخرون عن طريق السيف */
        const X = Math.sin(C.f) * (RX + crowdOff),
          Z = Math.cos(C.f) * (RZ + crowdOff);
        C.sp = (C.sp || 0) + (Math.min(2.2, Math.abs(mv / Math.max(dt, 1e-3)) * 2.3) - (C.sp || 0)) * Math.min(1, dt * 10);
        /* وجهه على خط القطع بالضبط، وإلا لنص الستيك */
        let fy = Math.atan2(-X, -Z);
        if (face != null) {
          const d0 = Math.atan2(-Math.sin(face), Math.cos(face)),
            o = Math.atan2(Math.sin(d0 - fy), Math.cos(d0 - fy));
          fy = Math.abs(o) < Math.PI / 2 ? d0 : d0 + Math.PI;
        }
        C.ry = C.ry == null ? fy : C.ry + Math.atan2(Math.sin(fy - C.ry), Math.cos(fy - C.ry)) * Math.min(1, dt * 12);
        const won = rev && now >= v.Z + 900 && r && r.win ? 1 : 0;
        const lost = rev && now >= v.Z + 900 && r && !r.win;
        const jump = won ? Math.abs(Math.sin(tt * 6)) * 0.22 : 0;
        /* السيف: حراسة ← تصويب على الخط ← رفعة ← ضربة ← سحبة النصل ← رجوع */
        let to = POSE.rest,
          K1 = 120,
          D1 = 18,
          lean = 0,
          stp = 0;
        const k = now - v.D;
        if (mineNow) to = c.done ? POSE.ready : POSE.aim;
        else if (r && r.x != null && rev) {
          if (k < -620) to = POSE.ready;
          else if (k < 0) (to = POSE.up), (K1 = 170), (D1 = 21), (lean = -0.16);
          else if (k < 210) (to = POSE.down), (K1 = 1500), (D1 = 62), (lean = 0.42), (stp = 0.3);
          else if (k < 620) (to = POSE.draw), (K1 = 260), (D1 = 30), (lean = 0.3), (stp = 0.22);
          else if (won) to = POSE.win;
          else if (lost) to = POSE.sad;
          else to = POSE.rest;
        } else if (rev) to = POSE.sad;
        hold(C, to, K1, D1, dt);
        if (to === POSE.aim) C.knife.position.y += Math.sin(tt * 2.4) * 0.012;
        C.st = (C.st || 0) + (stp - (C.st || 0)) * Math.min(1, dt * 16);
        C.c.root.position.set(X + Math.sin(C.ry) * C.st, 0.14 + jump, Z + Math.cos(C.ry) * C.st);
        C.c.root.rotation.set(0, C.ry, 0, "YXZ");
        C.c.root.scale.setScalar(0.95);
        C.base.position.set(X, 0.07, Z);
        const wide = k > -620 && k < 700 && r && r.x != null && rev;
        window.TFM_CHAR.drive(THREE, C.c, { v: C.sp, aim: 1, look: 0, win: 0, ov: { T: [lean + (lost ? 0.22 : 0), 0, 0], L: wide ? [[-0.62, 0.7, -0.08], [0.45, 0.3, -0.5]] : null, h: lean > 0 ? -0.05 : 0, K: 400 } }, dt);
      });

      /* الكاميرا: شبه علوية، تضم الطاولة والشخصيتين */
      const w = canvas.clientWidth || 300,
        h = canvas.clientHeight || 300;
      K.resize(w, h);
      camera.aspect = w / h;
      const vf = (camera.fov * Math.PI) / 180,
        hf = 2 * Math.atan(Math.tan(vf / 2) * camera.aspect);
      const tall = camera.aspect < 1.1;
      const el = ((tall ? 62 : 54) * Math.PI) / 180;
      const dist = Math.max((tall ? 2.55 : 3.0) / Math.tan(hf / 2) + (tall ? 0.5 : 1.2), (tall ? 3.0 : 2.62) / Math.tan(vf / 2));
      camera.position.set(0, Math.sin(el) * dist, Math.cos(el) * dist + 0.15);
      camera.lookAt(0, 0.1, 0.12);
      camera.updateProjectionMatrix();
      scene.fog.near = dist + 4;
      scene.fog.far = dist + 20;
      K.frame(dt);
    }
    const ray = new THREE.Raycaster(),
      v2 = new THREE.Vector2(),
      pv = V3();
    return {
      update,
      /* الشاشة ← الطاولة (مستوى سطح الستيك) والعكس */
      pick(px, py) {
        v2.set((px / (canvas.clientWidth || 1)) * 2 - 1, 1 - (py / (canvas.clientHeight || 1)) * 2);
        ray.setFromCamera(v2, camera);
        const o = ray.ray.origin,
          d = ray.ray.direction,
          t = (TH - o.y) / d.y;
        return t > 0 ? [o.x + d.x * t, o.z + d.z * t] : null;
      },
      project(x, z) {
        pv.set(x, TH + 0.15, z).project(camera);
        return [((pv.x + 1) / 2) * canvas.clientWidth, ((1 - pv.y) / 2) * canvas.clientHeight];
      },
      renderer,
      scene,
      camera,
      K,
      dispose() {
        clearSteak();
        K.dispose();
        renderer.dispose();
        /* نحرر كرت الشاشة (الآيفون له حد لعدد المشاهد المفتوحة) */
        setTimeout(() => canvas.isConnected || renderer.forceContextLoss(), 500);
      },
    };
  }
  window.CUT3D = { create };
})();
