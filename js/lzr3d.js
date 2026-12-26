/* ساحة الليزر — مشهد ثلاثي الأبعاد حقيقي (Three.js r158)
   • ساحة ترابية دائرية فوق جبل: سطح ترابي بتشققات، حافة صخور ثلاثية الأبعاد، جرف صخري، جبال وسحب وغروب.
   • 6 شخصيات تفهمني مبنية بأجسام ثلاثية الأبعاد (مو صور): خيار، طماطم، باذنجان، بطاطس، توت أزرق، دونات.
     لكل شخصية هيكل (حوض ← ساقين ← قدمين/أحذية، جذع ← كتفين ← ذراعين ← يدين ← مسدس ← فوهة)،
     وحركات: وقوف وتنفس، مشي بخطوات فعلية، طبقة تصويب علوية مستقلة عن اتجاه المشي، تثبيت، إطلاق، إصابة، سقوط، احتفال.
   • الإحداثيات المنطقية (x,y) = (x,z) بالمشهد. الشعاع يطلع من الفوهة على نفس خط الحساب. */
(function () {
  "use strict";
  const TAU = Math.PI * 2;
  const CS = 2.05; /* حجم عرض الشخصيات (منطقة الإصابة ثابتة بالمنطق) */
  function rng(s) {
    return () => {
      s |= 0;
      s = (s + 0x6d2b79f5) | 0;
      let t = Math.imul(s ^ (s >>> 15), 1 | s);
      t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
  }
  /* ---------------- خامات مرسومة بالكود ---------------- */
  function dirtTex(THREE) {
    const S = 1024,
      c = document.createElement("canvas");
    c.width = c.height = S;
    const x = c.getContext("2d");
    const g = x.createRadialGradient(S / 2, S / 2, 0, S / 2, S / 2, S / 2);
    g.addColorStop(0, "#d08a58");
    g.addColorStop(0.75, "#c27a49");
    g.addColorStop(1, "#9c5a34");
    x.fillStyle = g;
    x.fillRect(0, 0, S, S);
    const r = rng(7);
    for (let i = 0; i < 9000; i++) {
      x.fillStyle = `rgba(${r() < 0.5 ? "90,50,25" : "240,190,140"},${(0.04 + r() * 0.08).toFixed(3)})`;
      x.fillRect(r() * S, r() * S, 1 + r() * 3, 1 + r() * 3);
    }
    /* تشققات */
    x.strokeStyle = "rgba(95,52,28,.55)";
    x.lineCap = "round";
    for (let k = 0; k < 26; k++) {
      let px = r() * S,
        py = r() * S,
        a = r() * TAU;
      x.lineWidth = 1 + r() * 1.6;
      x.beginPath();
      x.moveTo(px, py);
      const n = 6 + ((r() * 10) | 0);
      for (let i = 0; i < n; i++) {
        a += (r() - 0.5) * 1.1;
        px += Math.cos(a) * (10 + r() * 26);
        py += Math.sin(a) * (10 + r() * 26);
        x.lineTo(px, py);
      }
      x.stroke();
    }
    const t = new THREE.CanvasTexture(c);
    t.colorSpace = THREE.SRGBColorSpace;
    t.anisotropy = 4;
    return t;
  }
  /* أرضية كل ماب: 1 شبكة نيون · 2 حصن معدني بخطوط تحذير · 3 بلاط زجاجي بنفسجي */
  function floorTex(THREE, k) {
    const S = 1024,
      c = document.createElement("canvas");
    c.width = c.height = S;
    const x = c.getContext("2d"),
      C = S / 2,
      r = rng(50 + k);
    const P = [null, ["#1c2f5e", "#0c1636", "#3fe6ff", "#8a5cff"], ["#5a4636", "#2c2220", "#ff9d2e", "#ffd76a"], ["#46296e", "#1e1038", "#ff62dc", "#9b7bff"]][k];
    const g = x.createRadialGradient(C, C, 20, C, C, C);
    g.addColorStop(0, P[0]);
    g.addColorStop(1, P[1]);
    x.fillStyle = g;
    x.fillRect(0, 0, S, S);
    const glow = (w, col, a, f) => {
      [[w * 3.2, a * 0.22], [w * 1.7, a * 0.4], [w, a]].forEach(([lw, al]) => {
        x.lineWidth = lw;
        x.globalAlpha = al;
        x.strokeStyle = col;
        x.beginPath();
        f();
        x.stroke();
      });
      x.globalAlpha = 1;
    };
    const ring = (q) => (x.moveTo(C + q * C, C), x.arc(C, C, q * C, 0, TAU));
    if (k === 1) {
      /* خلايا سداسية تلمع عشوائي */
      const h = 34;
      for (let j = -1; j < 22; j++)
        for (let i = -1; i < 20; i++) {
          const cx = i * h * 1.732 + (j % 2 ? h * 0.866 : 0),
            cy = j * h * 1.5;
          x.beginPath();
          for (let q = 0; q < 6; q++) x.lineTo(cx + Math.cos((q * TAU) / 6 + TAU / 12) * (h - 2), cy + Math.sin((q * TAU) / 6 + TAU / 12) * (h - 2));
          x.closePath();
          const v = r();
          x.fillStyle = v < 0.07 ? "rgba(63,230,255,.34)" : v < 0.13 ? "rgba(138,92,255,.34)" : `rgba(255,255,255,${(v * 0.05).toFixed(3)})`;
          x.fill();
          x.strokeStyle = "rgba(90,190,255,.2)";
          x.lineWidth = 2;
          x.stroke();
        }
      glow(6, P[2], 0.95, () => ring(0.34));
      glow(5, P[3], 0.95, () => ring(0.66));
      glow(7, P[2], 0.95, () => ring(0.93));
      for (let i = 0; i < 6; i++) glow(4, i % 2 ? P[3] : P[2], 0.75, () => {
        const a = (i / 6) * TAU;
        x.moveTo(C + Math.cos(a) * C * 0.34, C + Math.sin(a) * C * 0.34);
        x.lineTo(C + Math.cos(a) * C * 0.93, C + Math.sin(a) * C * 0.93);
      });
    } else if (k === 2) {
      /* ألواح معدن قطاعية ومسامير وخطوط تحذير على الأطراف */
      const RG = [0.12, 0.3, 0.5, 0.7, 0.88];
      for (let q = 0; q < RG.length - 1; q++) {
        const nn = 8 + q * 6;
        for (let i = 0; i < nn; i++) {
          const a0 = (i / nn) * TAU,
            a1 = ((i + 1) / nn) * TAU;
          x.beginPath();
          x.arc(C, C, RG[q + 1] * C - 3, a0 + 0.012, a1 - 0.012);
          x.arc(C, C, RG[q] * C + 3, a1 - 0.012, a0 + 0.012, true);
          x.closePath();
          const l = 26 + r() * 9;
          x.fillStyle = `hsl(${24 + r() * 10},${22 + r() * 8}%,${l}%)`;
          x.fill();
          x.strokeStyle = "rgba(0,0,0,.45)";
          x.lineWidth = 3;
          x.stroke();
          [a0 + 0.05, a1 - 0.05].forEach((a) => {
            const rr = (RG[q + 1] - 0.03) * C;
            x.fillStyle = "rgba(255,220,170,.5)";
            x.beginPath();
            x.arc(C + Math.cos(a) * rr, C + Math.sin(a) * rr, 4, 0, TAU);
            x.fill();
          });
        }
      }
      for (let i = 0; i < 72; i++) {
        x.beginPath();
        x.arc(C, C, C * 0.985, (i / 72) * TAU, ((i + 0.5) / 72) * TAU);
        x.arc(C, C, C * 0.9, ((i + 0.72) / 72) * TAU, ((i + 0.22) / 72) * TAU, true);
        x.closePath();
        x.fillStyle = "rgba(255,176,40,.85)";
        x.fill();
      }
      glow(6, P[2], 0.95, () => ring(0.12));
      glow(5, P[2], 0.8, () => ring(0.5));
    } else {
      /* مثلثات زجاجية */
      const s = 74,
        hh = s * 0.866;
      for (let j = -1; j < S / hh + 1; j++)
        for (let i = -2; i < (S / s) * 2 + 2; i++) {
          const up = (i + j) % 2 === 0,
            px = (i * s) / 2,
            py = j * hh;
          x.beginPath();
          x.moveTo(px, py + (up ? hh : 0));
          x.lineTo(px + s, py + (up ? hh : 0));
          x.lineTo(px + s / 2, py + (up ? 0 : hh));
          x.closePath();
          const v = r();
          x.fillStyle = v < 0.1 ? "rgba(255,98,220,.3)" : v < 0.2 ? "rgba(155,123,255,.32)" : `rgba(255,235,255,${(v * 0.1).toFixed(3)})`;
          x.fill();
          x.strokeStyle = "rgba(255,190,255,.16)";
          x.lineWidth = 2;
          x.stroke();
        }
      glow(7, P[2], 0.95, () => ring(0.93));
      glow(5, P[3], 0.95, () => ring(0.58));
      [0, 1].forEach((q) => glow(5, q ? P[3] : P[2], 0.9, () => {
        for (let i = 0; i < 4; i++) {
          const a = (i / 3) * TAU + q * (TAU / 6);
          x[i ? "lineTo" : "moveTo"](C + Math.cos(a) * C * 0.58, C + Math.sin(a) * C * 0.58);
        }
      }));
    }
    const t = new THREE.CanvasTexture(c);
    t.colorSpace = THREE.SRGBColorSpace;
    t.anisotropy = 4;
    return t;
  }
  function stoneTex(THREE) {
    const S = 1024,
      c = document.createElement("canvas");
    c.width = c.height = S;
    const x = c.getContext("2d");
    const C = S / 2;
    x.fillStyle = "#8a8493";
    x.fillRect(0, 0, S, S);
    const r = rng(17);
    /* بلاط قطاعي: حلقات وكل حلقة مقسومة */
    const rings = [0, 0.1, 0.2, 0.31, 0.42, 0.53, 0.64, 0.76, 0.88, 1.0];
    for (let i = 0; i < rings.length - 1; i++) {
      const r0 = rings[i] * C,
        r1 = rings[i + 1] * C;
      const n = i === 0 ? 1 : 6 + i * 4;
      for (let j = 0; j < n; j++) {
        const a0 = (j / n) * TAU,
          a1 = ((j + 1) / n) * TAU;
        const l = 52 + (r() - 0.5) * 7;
        x.fillStyle = `hsl(265,6%,${l}%)`;
        x.beginPath();
        x.arc(C, C, r1, a0, a1);
        x.arc(C, C, r0, a1, a0, true);
        x.closePath();
        x.fill();
      }
      x.strokeStyle = "rgba(55,48,66,.55)";
      x.lineWidth = 3;
      x.beginPath();
      x.arc(C, C, r1, 0, TAU);
      x.stroke();
      for (let j = 0; j < (i === 0 ? 0 : 6 + i * 4); j++) {
        const a = (j / (6 + i * 4)) * TAU;
        x.beginPath();
        x.moveTo(C + Math.cos(a) * r0, C + Math.sin(a) * r0);
        x.lineTo(C + Math.cos(a) * r1, C + Math.sin(a) * r1);
        x.stroke();
      }
    }
    for (let i = 0; i < 7000; i++) {
      x.fillStyle = `rgba(${r() < 0.5 ? "40,36,50" : "230,225,240"},${(0.03 + r() * 0.06).toFixed(3)})`;
      x.fillRect(r() * S, r() * S, 1 + r() * 3, 1 + r() * 3);
    }
    /* شعار الهدف بالوسط */
    x.strokeStyle = "rgba(232,200,150,.85)";
    x.fillStyle = "rgba(232,200,150,.85)";
    x.lineWidth = 9;
    x.beginPath();
    x.arc(C, C, C * 0.13, 0, TAU);
    x.stroke();
    x.lineWidth = 7;
    x.beginPath();
    x.arc(C, C, C * 0.075, 0, TAU);
    x.stroke();
    x.beginPath();
    x.arc(C, C, C * 0.025, 0, TAU);
    x.fill();
    x.lineWidth = 7;
    [[0, -1], [0, 1], [-1, 0], [1, 0]].forEach(([u, w]) => {
      x.beginPath();
      x.moveTo(C + u * C * 0.1, C + w * C * 0.1);
      x.lineTo(C + u * C * 0.17, C + w * C * 0.17);
      x.stroke();
    });
    const t = new THREE.CanvasTexture(c);
    t.colorSpace = THREE.SRGBColorSpace;
    t.anisotropy = 4;
    return t;
  }
  function skyTex(THREE) {
    const c = document.createElement("canvas");
    c.width = 8;
    c.height = 512;
    const x = c.getContext("2d");
    const g = x.createLinearGradient(0, 0, 0, 512);
    g.addColorStop(0, "#1a1238");
    g.addColorStop(0.5, "#3b2670");
    g.addColorStop(0.75, "#5a3c92");
    g.addColorStop(1, "#2b1d55");
    x.fillStyle = g;
    x.fillRect(0, 0, 8, 512);
    const t = new THREE.CanvasTexture(c);
    t.colorSpace = THREE.SRGBColorSpace;
    return t;
  }
  function labelTex(THREE, text, col) {
    const c = document.createElement("canvas");
    c.width = 256;
    c.height = 64;
    const x = c.getContext("2d");
    x.font = "800 34px Tajawal, sans-serif";
    const w = Math.min(244, x.measureText(text).width + 34);
    x.fillStyle = "rgba(10,6,24,.82)";
    x.strokeStyle = col;
    x.lineWidth = 4;
    const rx = (256 - w) / 2;
    x.beginPath();
    x.roundRect ? x.roundRect(rx, 8, w, 48, 22) : x.rect(rx, 8, w, 48);
    x.fill();
    x.stroke();
    x.fillStyle = "#fff";
    x.textAlign = "center";
    x.textBaseline = "middle";
    x.direction = "rtl";
    x.fillText(text, 128, 34);
    const t = new THREE.CanvasTexture(c);
    t.colorSpace = THREE.SRGBColorSpace;
    return t;
  }

  /* ---------------- الشخصيات: الشخصية الموحدة من char3d.js ---------------- */
  const GH = 0.612 * CS; /* ارتفاع المسدس والليزر */

  /* ---------------- المشهد ---------------- */
  async function create(THREE, canvas, opt) {
    opt = opt || {};
    const mob = matchMedia("(pointer:coarse)").matches || Math.min(screen.width, screen.height) < 700;
    const renderer = new THREE.WebGLRenderer({ canvas, antialias: false, alpha: false, powerPreference: "high-performance" });
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, mob ? 1.5 : 2));
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.1;
    renderer.shadowMap.enabled = true;
    renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    const scene = new THREE.Scene();
    scene.background = new THREE.Color(0x14161d); /* خلفية سادة: الليزر هو اللون الوحيد */
    scene.fog = new THREE.Fog(0x3a2468, 52, 130);
    const camera = new THREE.PerspectiveCamera(38, 1, 0.1, 200);
    /* p112: أجواء الماب */
    /* (أجواء الفضاء القديمة انشالت: كل خريطة لها محيطها) */
    const hemi = new THREE.HemisphereLight(0xe2eaff, 0x3a3e4a, 0.95);
    scene.add(hemi);
    const sun = new THREE.DirectionalLight(0xfff4e6, 2.3);
    sun.position.set(-11, 20, -8);
    sun.castShadow = true;
    sun.shadow.mapSize.set(mob ? 1024 : 2048, mob ? 1024 : 2048);
    const sc = sun.shadow.camera;
    sc.left = sc.bottom = -(opt.R0 || 6) - 3;
    sc.right = sc.top = (opt.R0 || 6) + 3;
    sc.near = 1;
    sc.far = 60;
    scene.add(sun);
    const RMO = matchMedia("(prefers-reduced-motion: reduce)").matches;
    const K = window.TFM_CINE ? window.TFM_CINE(THREE, { renderer, scene, camera, mob, RM: RMO, sun, exposure: 1.02, bloom: 0.26, puff: [0.85, 1, 1.2], env: [0xdfe8ff, 3.2, 0x7f9cff, 1.8, 0x39415a, 1.2, 0x15171f] }) : null;
    const R0 = opt.R0 || 6;
    /* الأرضية: بلاط حجري دائري + شعار الهدف بالوسط (مثل المرجع المعتمد) */
    const top = new THREE.Mesh(new THREE.CircleGeometry(R0 + 0.3, 96), new THREE.MeshStandardMaterial({ map: stoneTex(THREE), roughness: 0.92 }));
    top.rotation.x = -Math.PI / 2;
    top.receiveShadow = true;
    scene.add(top);
    const rockM = new THREE.MeshStandardMaterial({ color: 0x8e8496, roughness: 0.95, flatShading: true });
    const cliff = new THREE.Mesh(new THREE.CylinderGeometry(R0 + 0.95, R0 * 0.6, 4.5, 30, 4), rockM);
    cliff.position.y = -2.27;
    {
      const p = cliff.geometry.attributes.position,
        r = rng(21);
      for (let i = 0; i < p.count; i++) {
        if (p.getY(i) < 2.2) {
          const k = 1 + (r() - 0.5) * 0.16;
          p.setX(i, p.getX(i) * k);
          p.setZ(i, p.getZ(i) * k);
        }
      }
      cliff.geometry.computeVertexNormals();
    }
    cliff.visible = false;
    /* p117: ثلاث خرائط بطابع مختلف: ملعب ليلي · قلعة الصحراء · وادي الثلج */
    const R0W = R0 + 0.55;
    const std = (c, o) => new THREE.MeshStandardMaterial(Object.assign({ color: c, roughness: 0.85 }, o || {}));
    const wallM = std(0xffffff, { roughness: 0.7 }),
      capM = new THREE.MeshBasicMaterial({ color: 0xffffff }),
      lampM = new THREE.MeshBasicMaterial({ color: 0xffb640 });
    /* سور ناعم بلونين متبادلين */
    const NR = Math.round(R0 * 5.6),
      wg = new THREE.BoxGeometry(((TAU * R0W) / NR) * 0.9, 0.5, 0.42),
      wallI = new THREE.InstancedMesh(wg, wallM, NR),
      dm = new THREE.Object3D(),
      cc = new THREE.Color();
    for (let i = 0; i < NR; i++) {
      const a = (i / NR) * TAU;
      dm.position.set(Math.cos(a) * R0W, 0.17, Math.sin(a) * R0W);
      dm.rotation.set(0, -a + Math.PI / 2, 0);
      dm.updateMatrix();
      wallI.setMatrixAt(i, dm.matrix);
    }
    wallI.castShadow = wallI.receiveShadow = true;
    wallI.frustumCulled = false;
    scene.add(wallI);
    const rimLine = new THREE.Mesh(new THREE.TorusGeometry(R0W, 0.05, 6, 128), capM);
    rimLine.rotation.x = -Math.PI / 2;
    rimLine.position.y = 0.45;
    scene.add(rimLine);
    const groundM = std(0xffffff, { roughness: 1 });
    const ground = new THREE.Mesh(new THREE.CircleGeometry(70, 48), groundM);
    ground.rotation.x = -Math.PI / 2;
    ground.position.y = -0.62;
    ground.receiveShadow = true;
    scene.add(ground);
    const skirt = new THREE.Mesh(new THREE.CylinderGeometry(R0W + 0.25, R0W + 0.7, 0.75, 72, 1, true), std(0x333a55));
    skirt.position.y = -0.38;
    scene.add(skirt);
    const decor = [null, new THREE.Group(), new THREE.Group(), new THREE.Group()];
    decor.forEach((g) => g && ((g.visible = false), scene.add(g)));
    const ring = (n, r0, r1, seed, fn) => {
      const r = rng(seed);
      for (let i = 0; i < n; i++) {
        const a = ((i + r() * 0.7) / n) * TAU,
          d = r0 + r() * (r1 - r0);
        fn(Math.cos(a) * d, Math.sin(a) * d, r, a, i);
      }
    };
    const put = (g, geo, m, x, y, z) => {
      const o = new THREE.Mesh(geo, m);
      o.position.set(x, y, z);
      o.castShadow = true;
      g.add(o);
      return o;
    };
    /* 1: ملعب — مدرجات وجمهور وكشافات */
    const fans = [];
    let fanB, fanH;
    {
      const g = decor[1];
      [0, 1, 2].forEach((t) => {
        const r = R0 + 1.7 + t * 1.05,
          st = new THREE.Mesh(new THREE.TorusGeometry(r, 0.5, 4, 96), std([0x2b3b8f, 0x8f2b4e, 0x2b3b8f][t]));
        st.rotation.x = Math.PI / 2;
        st.scale.z = 0.7 + t * 0.45;
        st.position.y = -0.55;
        g.add(st);
        const n = Math.round(r * (mob ? 4.2 : 6));
        for (let i = 0; i < n; i++) fans.push({ a: (i / n) * TAU + t * 0.07, r, y: -0.05 + t * 0.34, ph: (i * 2.39) % TAU });
      });
      fanB = new THREE.InstancedMesh(new THREE.CylinderGeometry(0.17, 0.25, 0.46, 8), std(0xffffff), fans.length);
      fanH = new THREE.InstancedMesh(new THREE.SphereGeometry(0.2, 10, 8), std(0xffffff), fans.length);
      const PAL = [0xff5b6e, 0x4f86ff, 0xffd23f, 0x3ddc84, 0xc77dff, 0xff9f43, 0xffffff],
        SK = [0xf1c27d, 0xe0ac69, 0xc68642, 0xffdbac];
      fans.forEach((f, i) => {
        fanB.setColorAt(i, cc.set(PAL[(i * 5) % PAL.length]));
        fanH.setColorAt(i, cc.set(SK[(i * 7) % SK.length]));
      });
      fanB.frustumCulled = fanH.frustumCulled = false;
      g.add(fanB, fanH);
      const pm = std(0x9aa6c4),
        lm = new THREE.MeshBasicMaterial({ color: 0xfff6c8 });
      [0.16, 0.34, 0.66, 0.84].forEach((k) => {
        const a = -Math.PI * k,
          x = Math.cos(a) * (R0 + 5.2),
          z = Math.sin(a) * (R0 + 5.2);
        put(g, new THREE.CylinderGeometry(0.14, 0.2, 5, 8), pm, x, 1.8, z);
        put(g, new THREE.BoxGeometry(1.5, 0.8, 0.25), lm, x, 4.6, z).lookAt(0, 0, 0);
      });
    }
    const poseFans = (t, cheer) => {
      fans.forEach((f, i) => {
        const j = Math.max(0, Math.sin(t * (4 + cheer * 7) + f.ph)) * (0.05 + cheer * 0.45);
        dm.rotation.set(0, 0, 0);
        dm.position.set(Math.cos(f.a) * f.r, f.y + 0.25 + j, Math.sin(f.a) * f.r);
        dm.updateMatrix();
        fanB.setMatrixAt(i, dm.matrix);
        dm.position.y += 0.4;
        dm.updateMatrix();
        fanH.setMatrixAt(i, dm.matrix);
      });
      fanB.instanceMatrix.needsUpdate = fanH.instanceMatrix.needsUpdate = true;
    };
    poseFans(0, 0);
    /* 2: الصحراء — نخيل وأبراج قلعة وصخور */
    {
      const g = decor[2],
        trunk = std(0x8a5a2b),
        leaf = std(0x2f9e48, { flatShading: true }),
        stone = std(0xd9a860, { flatShading: true }),
        dark = std(0x8a4f2a),
        flag = std(0xd0342c, { side: THREE.DoubleSide });
      const palm = (x, z, h) => {
        put(g, new THREE.CylinderGeometry(0.12, 0.22, h, 7), trunk, x, h / 2 - 0.6, z);
        for (let k = 0; k < 6; k++) {
          const b = (k / 6) * TAU,
            l = put(g, new THREE.ConeGeometry(0.28, 1.7, 4), leaf, x + Math.cos(b) * 0.7, h - 0.55, z + Math.sin(b) * 0.7);
          l.scale.z = 0.3;
          l.rotation.set(0, -b, -Math.PI / 2 - 0.3);
        }
        put(g, new THREE.SphereGeometry(0.2, 8, 6), dark, x, h - 0.65, z);
      };
      ring(16, R0 + 2.2, R0 + 4, 7, (x, z, r) => palm(x, z, 2 + r() * 1.2));
      for (let k = 0; k < 6; k++) {
        const a = (k / 6) * TAU + 0.52,
          x = Math.cos(a) * (R0 + 1.5),
          z = Math.sin(a) * (R0 + 1.5),
          h = z > 3 ? 0.9 : 1.9;
        put(g, new THREE.CylinderGeometry(0.75, 0.9, h, 10), stone, x, h / 2 - 0.6, z);
        for (let m = 0; m < 6; m++) put(g, new THREE.BoxGeometry(0.28, 0.3, 0.28), stone, x + Math.cos((m / 6) * TAU) * 0.62, h - 0.45, z + Math.sin((m / 6) * TAU) * 0.62);
        put(g, new THREE.CylinderGeometry(0.04, 0.04, 1.2, 5), dark, x, h, z);
        put(g, new THREE.PlaneGeometry(0.7, 0.42), flag, x + 0.36, h + 0.35, z);
      }
      ring(28, R0 + 4, R0 + 13, 17, (x, z, r) => {
        const o = put(g, new THREE.DodecahedronGeometry(0.4 + r() * 1.1, 0), stone, x, -0.45, z);
        o.scale.y = 0.5 + r() * 0.5;
        o.rotation.y = r() * 6;
      });
    }
    /* 3: الثلج — صنوبر مغطى وكريستالات مضيئة */
    {
      const g = decor[3],
        pine = std(0x1f6f6a, { flatShading: true }),
        snow = std(0xf2f8ff),
        trunk = std(0x5a3b2b),
        ice = std(0x9fefff, { emissive: 0x2fbfe8, emissiveIntensity: 0.7, roughness: 0.15, flatShading: true }),
        ice2 = std(0xd9b8ff, { emissive: 0x8a4fe0, emissiveIntensity: 0.7, roughness: 0.15, flatShading: true });
      ring(30, R0 + 2.4, R0 + 9, 29, (x, z, r) => {
        const k = 0.7 + r() * 0.6;
        put(g, new THREE.CylinderGeometry(0.12, 0.16, 0.5, 6), trunk, x, -0.4, z);
        for (let m = 0; m < 3; m++) {
          put(g, new THREE.ConeGeometry((0.85 - m * 0.2) * k, 0.9 * k, 7), pine, x, -0.05 + m * 0.5 * k, z);
          put(g, new THREE.ConeGeometry((0.42 - m * 0.09) * k, 0.36 * k, 7), snow, x, 0.3 + m * 0.5 * k, z);
        }
      });
      ring(12, R0 + 1.3, R0 + 2, 31, (x, z, r, a, i) => {
        for (let m = 0; m < 3; m++) {
          const h = (m ? 0.5 : 1.1) * (0.8 + r() * 0.5),
            o = put(g, new THREE.OctahedronGeometry(0.3, 0), i % 2 ? ice2 : ice, x + (m - 1) * 0.3, h * 0.45 - 0.55, z + (r() - 0.5) * 0.4);
          o.scale.set(m ? 0.7 : 1, h * 2.2, m ? 0.7 : 1);
          o.rotation.z = (m - 1) * -0.35;
        }
      });
    }
    /* حدود الساحة الحالية + الجاية + تعتيم خارج الحدود */
    const bound = new THREE.Mesh(new THREE.TorusGeometry(1, 0.06, 8, 96), new THREE.MeshBasicMaterial({ color: 0x8ff6ff }));
    const boundG = new THREE.Mesh(new THREE.TorusGeometry(1, 0.2, 6, 96), new THREE.MeshBasicMaterial({ color: 0x2fd8ff, transparent: true, opacity: 0.35, blending: THREE.AdditiveBlending, depthWrite: false }));
    boundG.rotation.x = -Math.PI / 2;
    boundG.position.y = 0.04;
    scene.add(boundG);
    bound.rotation.x = -Math.PI / 2;
    bound.position.y = 0.04;
    scene.add(bound);
    const nextB = new THREE.Mesh(new THREE.TorusGeometry(1, 0.045, 6, 96), new THREE.MeshBasicMaterial({ color: 0xff4d5e, transparent: true, opacity: 0.9 }));
    nextB.rotation.x = -Math.PI / 2;
    nextB.position.y = 0.05;
    nextB.visible = false;
    scene.add(nextB);
    const dim = new THREE.Mesh(new THREE.RingGeometry(1, R0 + 0.2, 96), new THREE.MeshBasicMaterial({ color: 0x120820, transparent: true, opacity: 0.55, depthWrite: false }));
    dim.rotation.x = -Math.PI / 2;
    dim.position.y = 0.03;
    scene.add(dim);
    /* حالة */
    const ents = new Map();
    const beams = [];
    const WHITE = new THREE.Color(0xffffff);
    let camYaw = 0,
      camYawT = 0,
      curR = R0,
      targetR = R0,
      shakeT = 0;
    const clock = { t: performance.now() };
    function setArena(R, nxt) {
      targetR = R;
      if (nxt && nxt < R - 0.01) {
        nextB.visible = true;
        if (nextB.userData.r !== nxt) {
          nextB.userData.r = nxt;
          nextB.geometry.dispose();
          nextB.geometry = new THREE.TorusGeometry(nxt, 0.09, 6, 96);
        }
      } else nextB.visible = false;
    }
    /* الحواجز: جدران حجرية بشريط مضيء، وصناديق خشب. تطلع من الأرض وتنزل مع تبديل الماب */
    const covM = new THREE.MeshStandardMaterial({ color: 0x6b7282, roughness: 0.7, metalness: 0.05, flatShading: true });
    const covEdge = new THREE.MeshStandardMaterial({ color: 0x8b92a3, roughness: 0.8 });
    const covGlow = new THREE.MeshBasicMaterial({ color: 0xffa83a });
    const crateM = new THREE.MeshStandardMaterial({ color: 0x8a5a36, roughness: 0.9 });
    const crateD = new THREE.MeshStandardMaterial({ color: 0x5e3a20, roughness: 0.9 });
    const CH = 1.9;
    const mirM = new THREE.MeshStandardMaterial({ color: 0xe9eef8, metalness: 0.7, roughness: 0.1, emissive: 0x8d97ab, emissiveIntensity: 0.35 });
    const mirE = new THREE.MeshBasicMaterial({ color: 0xff7fe6 });
    let covKey = "",
      covGs = [],
      oldCov = [];
    function mkCover(b) {
      const g = new THREE.Group();
      g.position.set(b.x, 0, b.y);
      g.rotation.y = -b.r;
      if (b.k === "m") {
        /* مراية: لوح لامع بإطار مضيء */
        const m = new THREE.Mesh(new THREE.BoxGeometry(b.w, CH, b.h), mirM);
        m.position.y = CH / 2;
        g.add(m);
        [CH, 0.05].forEach((y) => {
          const e = new THREE.Mesh(new THREE.BoxGeometry(b.w + 0.12, 0.1, b.h + 0.1), mirE);
          e.position.y = y;
          g.add(e);
        });
        [1, -1].forEach((s) => {
          const e = new THREE.Mesh(new THREE.BoxGeometry(0.1, CH, b.h + 0.1), mirE);
          e.position.set((b.w / 2 + 0.02) * s, CH / 2, 0);
          g.add(e);
        });
      } else if (b.k === "p") {
        /* عمود طاقة سداسي بحلقات مضيئة */
        const m = new THREE.Mesh(new THREE.CylinderGeometry(b.w * 0.62, b.w * 0.7, CH, 6), covM);
        m.position.y = CH / 2;
        g.add(m);
        [0.3, 0.62, 0.94].forEach((q) => {
          const e = new THREE.Mesh(new THREE.CylinderGeometry(b.w * 0.69, b.w * 0.69, 0.09, 6), covGlow);
          e.position.y = CH * q;
          g.add(e);
        });
      } else if (b.k === "c") {
        const m = new THREE.Mesh(new THREE.BoxGeometry(b.w, CH * 0.62, b.h), crateM);
        m.position.y = (CH * 0.62) / 2;
        g.add(m);
        [1, -1].forEach((sx) => {
          [1, -1].forEach((sz) => {
            const bar = new THREE.Mesh(new THREE.BoxGeometry(b.w * 1.3, 0.06, 0.03), crateD);
            bar.rotation.z = 0.78 * sx;
            bar.position.set(0, (CH * 0.62) / 2, (b.h / 2 + 0.01) * sz);
            g.add(bar);
          });
        });
      } else {
        const m = new THREE.Mesh(new THREE.BoxGeometry(b.w, CH, b.h), covM);
        m.position.y = CH / 2;
        g.add(m);
        const cap = new THREE.Mesh(new THREE.BoxGeometry(b.w + 0.06, 0.1, b.h + 0.06), covEdge);
        cap.position.y = CH;
        g.add(cap);
        const lw = Math.max(b.w, b.h) * 0.55;
        [1, -1].forEach((sd) => {
          const strip = new THREE.Mesh(new THREE.BoxGeometry(b.w > b.h ? lw : 0.03, 0.07, b.w > b.h ? 0.03 : lw), covGlow);
          if (b.w > b.h) strip.position.set(0, CH * 0.55, (b.h / 2 + 0.01) * sd);
          else strip.position.set((b.w / 2 + 0.01) * sd, CH * 0.55, 0);
          g.add(strip);
        });
      }
      g.traverse((o) => {
        if (o.isMesh) {
          o.castShadow = true;
          o.receiveShadow = true;
        }
      });
      g.scale.y = 0.01;
      g.userData.up = 0;
      scene.add(g);
      return g;
    }
    function setCovers(list) {
      const k = JSON.stringify(list || []);
      if (k === covKey) return;
      covKey = k;
      oldCov = oldCov.concat(covGs);
      covGs = (list || []).map(mkCover);
    }
    function animCovers(dt) {
      covGs.forEach((g) => {
        g.userData.up = Math.min(1, g.userData.up + dt * 1.6);
        const u = g.userData.up;
        g.scale.y = Math.max(0.01, u < 1 ? 1 - Math.pow(1 - u, 3) : 1);
      });
      oldCov = oldCov.filter((g) => {
        g.scale.y -= dt * 1.8;
        if (g.scale.y <= 0.02) {
          scene.remove(g);
          return false;
        }
        return true;
      });
    }
    function resize() {
      const w = canvas.clientWidth || 300,
        h = canvas.clientHeight || 300;
      if (K) K.resize(w, h);
      else if (canvas.width !== Math.round(w * renderer.getPixelRatio()) || canvas.height !== Math.round(h * renderer.getPixelRatio())) renderer.setSize(w, h, false);
      camera.aspect = w / h;
      camera.updateProjectionMatrix();
    }
    /* تركيز الكاميرا على لحظة الإصابة */
    const fo = { x: 0, y: 0, k: 0, to: null };
    const setFocus = (p) => (fo.to = RMO ? null : p);
    function focusStep(dt) {
      const T = fo.to;
      if (T && fo.k < 0.02) (fo.x = T[0]), (fo.y = T[1]);
      if (T) (fo.x += (T[0] - fo.x) * Math.min(1, dt * 6)), (fo.y += (T[1] - fo.y) * Math.min(1, dt * 6));
      fo.k += ((T ? 1 : 0) - fo.k) * (1 - Math.exp(-dt * (T ? 7 : 3.2)));
    }
    /* حلقات الرادار */
    const pings = [];
    function setPings(arr) {
      while (pings.length < arr.length) {
        const g = new THREE.Group(),
          o = { transparent: true, depthWrite: false, toneMapped: false, side: THREE.DoubleSide },
          ring = new THREE.Mesh(new THREE.RingGeometry(0.86, 1, 40), new THREE.MeshBasicMaterial(o)),
          dot = new THREE.Mesh(new THREE.CapsuleGeometry(0.36, 0.8, 6, 14), new THREE.MeshBasicMaterial(Object.assign({}, o, { side: THREE.FrontSide })));
        ring.rotation.x = -Math.PI / 2;
        ring.position.y = 0.08;
        dot.position.y = 0.8;
        g.add(ring, dot);
        scene.add(g);
        pings.push({ g, ring, dot });
      }
      pings.forEach((p, i) => {
        const B = arr[i];
        p.g.visible = !!B;
        if (!B) return;
        p.g.position.set(B.x, 0, B.y);
        p.ring.scale.setScalar(0.7 + ((B.k * 3) % 1) * 1.5);
        p.ring.material.color.set(B.col);
        p.dot.material.color.set(B.col);
        p.ring.material.opacity = (1 - ((B.k * 3) % 1)) * (1 - B.k * 0.5);
        p.dot.material.opacity = 0.75 * (1 - B.k) * (0.75 + 0.25 * Math.sin(B.k * 40));
      });
    }
    function placeCam() {
      const el = (56 * Math.PI) / 180;
      const fitR = Math.max(curR, 2.8) + 0.55;
      const vf = (camera.fov * Math.PI) / 180;
      const hf = 2 * Math.atan(Math.tan(vf / 2) * camera.aspect);
      /* الساحة كاملة داخل الشاشة: الحافة القريبة، والبعيدة مع طول الشخصية، والجنبين */
      const s = fitR * 0.17,
        tv = Math.tan(vf / 2),
        rw = fitR + 0.35;
      const d = Math.max(((rw - s) * Math.sin(el)) / tv + (rw - s) * Math.cos(el), ((rw + s) * Math.sin(el) + 1.2) / tv - (rw + s) * Math.cos(el), rw / Math.tan(hf / 2) + fitR * 0.14);
      const yaw = camYaw;
      camera.position.set(Math.sin(yaw) * (Math.cos(el) * d + s), Math.sin(el) * d, Math.cos(yaw) * (Math.cos(el) * d + s));
      if (shakeT > 0) camera.position.x += (Math.random() - 0.5) * shakeT * 0.25;
      const lx = Math.sin(yaw) * s,
        lz = Math.cos(yaw) * s,
        z = fo.k * 0.62, /* نقرب للنص تقريبًا بنفس زاوية النظر */
        px = camera.position.x - lx,
        py = camera.position.y,
        pz = camera.position.z - lz,
        q = 1 - fo.k * 0.42,
        cx = lx + (fo.x - lx) * z,
        cz = lz + (fo.y - lz) * z;
      camera.position.set(cx + px * q, py * q, cz + pz * q);
      camera.lookAt(cx, 0, cz);
    }
    const yawOf = (a) => Math.atan2(Math.cos(a), Math.sin(a));
    const lerpAng = (a, b, k) => {
      let d = ((b - a + Math.PI) % TAU + TAU) % TAU - Math.PI;
      return a + d * k;
    };
    function getEnt(d) {
      let e = ents.get(d.id);
      if (!e || e.type !== d.col) {
        if (e) scene.remove(e.c.root);
        const c = window.TFM_CHAR.build(THREE, { pid: d.id, col: d.col, ring: d.col, rr: 0.47, gun: 1 });
        if (K) K.hero(c);
        scene.add(c.root);
        /* بدون أسماء فوق الرؤوس (الأسماء بلوحة اللاعبين). سهم صغير فوق شخصيتي أنا بس */
        const lab = new THREE.Mesh(new THREE.ConeGeometry(0.11, 0.2, 4), new THREE.MeshBasicMaterial({ color: 0xffffff, transparent: true }));
        lab.rotation.x = Math.PI;
        lab.position.y = 1.42;
        lab.visible = false;
        c.root.add(lab);
        e = { c, type: d.col, x: d.x, y: d.y, legYaw: yawOf(d.a), aim: yawOf(d.a), phase: 0, spd: 0, lab, dead: 0, seen: 1 };
        ents.set(d.id, e);
      }
      return e;
    }
    /* ---------- كرات القوة ---------- */
    const icons = {};
    function icon(ch) {
      if (icons[ch]) return icons[ch];
      const cv = document.createElement("canvas");
      cv.width = cv.height = 128;
      const x = cv.getContext("2d");
      x.font = "84px sans-serif";
      x.textAlign = "center";
      x.textBaseline = "middle";
      x.fillStyle = "#fff";
      x.fillText(ch, 64, 70);
      return (icons[ch] = new THREE.CanvasTexture(cv));
    }
    const orbs = new Map();
    function setOrbs(list) {
      const keep = new Set();
      list.forEach((o) => {
        const id = o.k + o.x + "," + o.y;
        keep.add(id);
        let g = orbs.get(id);
        if (!g) {
          g = new THREE.Group();
          const c = new THREE.Color(o.c);
          const ball = new THREE.Mesh(new THREE.SphereGeometry(0.62, 24, 16), new THREE.MeshStandardMaterial({ color: c, emissive: c, emissiveIntensity: 0.55, transparent: true, opacity: 0.72, roughness: 0.15, depthWrite: false }));
          const ring = new THREE.Mesh(new THREE.TorusGeometry(0.72, 0.055, 8, 40), new THREE.MeshBasicMaterial({ color: c, toneMapped: false }));
          ring.rotation.x = Math.PI / 2;
          ring.position.y = 0.06;
          const ic = new THREE.Sprite(new THREE.SpriteMaterial({ map: icon(o.i), transparent: true, depthTest: false, toneMapped: false }));
          ic.scale.setScalar(1.25);
          ic.renderOrder = 5;
          const beam = new THREE.Mesh(new THREE.CylinderGeometry(0.5, 0.62, 3, 24, 1, true), new THREE.MeshBasicMaterial({ color: c, transparent: true, opacity: 0.13, side: THREE.DoubleSide, blending: THREE.AdditiveBlending, depthWrite: false }));
          beam.position.y = 1.5;
          g.add(ball, ring, ic, beam);
          g.userData = { ball, ring, ic, beam };
          g.position.set(o.x, 0, o.y);
          scene.add(g);
          orbs.set(id, g);
        }
        g.userData.got = o.got;
      });
      orbs.forEach((g, id) => {
        if (keep.has(id)) return;
        scene.remove(g);
        orbs.delete(id);
      });
    }
    /* list: [{id,type,col,nm,x,y,a,alive,locked,dk,win,fire,me}] */
    function sync(list) {
      const keep = new Set(list.map((d) => d.id));
      ents.forEach((e, id) => {
        if (!keep.has(id)) {
          scene.remove(e.c.root);
          ents.delete(id);
        }
      });
      list.forEach((d) => {
        const e = getEnt(d);
        e.d = d;
      });
    }
    let lastB = [];
    function setBeams(arr) {
      if (arr.length) lastB = arr;
      /* arr: [{x,y,a,len,col,k}] k=0..1 التقدم، op=الشفافية */
      while (beams.length < arr.length) {
        const g = new THREE.Group();
        const core = new THREE.Mesh(new THREE.CylinderGeometry(0.045, 0.045, 1, 8, 1, true), new THREE.MeshBasicMaterial({ color: 0xffffff, transparent: true, toneMapped: false }));
        const glow = new THREE.Mesh(new THREE.CylinderGeometry(0.12, 0.12, 1, 10, 1, true), new THREE.MeshBasicMaterial({ color: 0xff0000, transparent: true, opacity: 0.5, depthWrite: false, toneMapped: false }));
        g.add(core);
        g.add(glow);
        scene.add(g);
        const spark = new THREE.Mesh(new THREE.SphereGeometry(0.22, 10, 8), new THREE.MeshBasicMaterial({ color: 0xffffff, transparent: true, blending: THREE.AdditiveBlending, depthWrite: false }));
        scene.add(spark);
        beams.push({ g, core, glow, spark });
      }
      beams.forEach((b, i) => {
        const B = arr[i];
        b.g.visible = !!B;
        b.spark.visible = !!(B && B.spark);
        if (!B) return;
        const st = B.st; /* من الفوهة، أو من المراية بعد الارتداد */
        const L = Math.max(0.01, B.len - st);
        const dx = Math.cos(B.a),
          dz = Math.sin(B.a);
        b.g.position.set(B.x + dx * (st + L / 2), GH, B.y + dz * (st + L / 2));
        b.g.rotation.set(0, 0, 0);
        b.g.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), new THREE.Vector3(dx, 0, dz));
        b.core.scale.set(1, L, 1);
        b.glow.scale.set(1, L, 1);
        b.glow.material.color.set(B.col).multiplyScalar(K && K.post ? 1.6 : 1);
        b.core.material.color.set(B.col).lerp(WHITE, 0.35).multiplyScalar(K && K.post ? 4 : 1);
        b.core.material.opacity = B.op;
        b.glow.material.opacity = 0.6 * B.op;
        if (b.spark.visible) {
          b.spark.position.set(B.x + dx * B.len, GH, B.y + dz * B.len);
          b.spark.material.color.set(B.col);
          b.spark.material.opacity = B.op;
          b.spark.scale.setScalar(0.7 + Math.random() * 0.6);
        }
      });
    }
    /* خط التصويب بلون اللاعب: رفيع، ويمشي على المسار كامل (مع الارتداد من المرايا) */
    const aimT = (() => {
      const cv = document.createElement("canvas");
      cv.width = 64;
      cv.height = 4;
      const x = cv.getContext("2d");
      const im = x.createImageData(64, 4);
      for (let i = 0; i < 256; i++) {
        const u = Math.abs((i % 64) - 31.5) / 32;
        im.data[i * 4] = im.data[i * 4 + 1] = im.data[i * 4 + 2] = 255;
        im.data[i * 4 + 3] = Math.round(255 * Math.min(1, 1.5 * Math.pow(1 - u, 1.4)));
      }
      x.putImageData(im, 0, 0);
      return new THREE.CanvasTexture(cv);
    })();
    const aims = [];
    function setAims(arr) {
      while (aims.length < arr.length) {
        const o = { map: aimT, transparent: true, depthWrite: false, toneMapped: false, fog: false, side: THREE.DoubleSide };
        const g = new THREE.Group();
        const ms = [
          [0.4, new THREE.MeshBasicMaterial(Object.assign({ opacity: 0.4, blending: THREE.AdditiveBlending }, o)), 0.075],
          [0.14, new THREE.MeshBasicMaterial(o), 0.09],
        ].map(([w, m, y]) => {
          const p = new THREE.Mesh(new THREE.PlaneGeometry(w, 1), m);
          p.rotation.x = Math.PI / 2;
          p.position.y = y;
          g.add(p);
          return p;
        });
        scene.add(g);
        aims.push({ g, ms });
      }
      aims.forEach((b, i) => {
        const B = arr[i];
        b.g.visible = !!B && B.len > B.st;
        if (!b.g.visible) return;
        const L = B.len - B.st;
        b.g.position.set(B.x, 0, B.y);
        b.g.rotation.y = yawOf(B.a);
        b.ms.forEach((m) => {
          m.scale.y = L;
          m.position.z = B.st + L / 2;
          m.material.color.set(B.col);
        });
      });
    }
    /* أرضية كل خريطة (مرسومة بالكود) */
    const floors = [];
    function mapTex(k) {
      const S = 1024,
        C = 512,
        c = document.createElement("canvas");
      c.width = c.height = S;
      const x = c.getContext("2d"),
        r = rng(50 + k);
      const circ = (q, w, col) => {
        x.strokeStyle = col;
        x.lineWidth = w;
        x.beginPath();
        x.arc(C, C, q, 0, TAU);
        x.stroke();
      };
      if (k === 1) {
        /* عشب مقصوص بحلقات، خطوط بيضاء، وزوايا ملونة */
        for (let i = 8; i > 0; i--) {
          x.fillStyle = i % 2 ? "#2f7d45" : "#276c3b";
          x.beginPath();
          x.arc(C, C, i * 64, 0, TAU);
          x.fill();
        }
        for (let i = 0; i < 9000; i++) {
          x.fillStyle = r() < 0.5 ? "rgba(190,255,170,.10)" : "rgba(0,30,10,.14)";
          x.fillRect(r() * S, r() * S, 2, 5);
        }
        [["rgba(70,130,255,.42)", 0.75], ["rgba(255,80,100,.42)", 1.75]].forEach(([col, q]) => {
          x.strokeStyle = col;
          x.lineWidth = 46;
          x.beginPath();
          x.arc(C, C, 468, q * Math.PI - 0.7, q * Math.PI + 0.7);
          x.stroke();
        });
        circ(488, 9, "rgba(255,255,255,.75)");
        circ(300, 7, "rgba(255,255,255,.45)");
        circ(108, 8, "rgba(255,255,255,.7)");
        x.fillStyle = "rgba(255,255,255,.45)";
        x.fillRect(24, C - 4, S - 48, 8);
        x.fillStyle = "#ffd23f";
        x.beginPath();
        for (let i = 0; i < 10; i++) {
          const a = (i / 10) * TAU - Math.PI / 2,
            d = i % 2 ? 26 : 66;
          x.lineTo(C + Math.cos(a) * d, C + Math.sin(a) * d);
        }
        x.fill();
      } else if (k === 2) {
        /* بلاط حجر رملي وزخرفة بالوسط */
        x.fillStyle = "#7d5530";
        x.fillRect(0, 0, S, S);
        const T = ["#b98a52", "#a97a45", "#c2955c", "#b0814a"];
        for (let j = 0; j < 12; j++)
          for (let i = -1; i < 12; i++) {
            const px = i * 92 + (j % 2) * 46,
              py = j * 86;
            x.fillStyle = T[(r() * 4) | 0];
            x.fillRect(px + 3, py + 3, 86, 80);
            x.fillStyle = "rgba(255,240,200,.14)";
            x.fillRect(px + 3, py + 3, 86, 6);
          }
        for (let i = 0; i < 2600; i++) {
          x.fillStyle = r() < 0.5 ? "rgba(70,40,15,.22)" : "rgba(255,225,170,.16)";
          x.fillRect(r() * S, r() * S, 3, 3);
        }
        x.fillStyle = "#7c2430";
        x.beginPath();
        x.arc(C, C, 150, 0, TAU);
        x.fill();
        circ(150, 14, "#e9b949");
        circ(112, 6, "#e9b949");
        circ(486, 26, "rgba(124,36,48,.85)");
        circ(486, 5, "#e9b949");
        [96, 62].forEach((d, n) => {
          x.fillStyle = n ? "#1f6f6a" : "#e9b949";
          x.beginPath();
          for (let i = 0; i < 16; i++) {
            const a = (i / 16) * TAU,
              q = i % 2 ? d * 0.6 : d;
            x.lineTo(C + Math.cos(a) * q, C + Math.sin(a) * q);
          }
          x.fill();
        });
      } else {
        /* جليد عميق بشقوق وندفة ثلج */
        const g = x.createRadialGradient(C, C, 40, C, C, 512);
        g.addColorStop(0, "#3f7fb5");
        g.addColorStop(1, "#1d3f73");
        x.fillStyle = g;
        x.fillRect(0, 0, S, S);
        for (let i = 0; i < 70; i++) {
          let px = r() * S,
            py = r() * S;
          x.strokeStyle = "rgba(200,240,255," + (0.07 + r() * 0.16) + ")";
          x.lineWidth = 1 + r() * 2;
          x.beginPath();
          x.moveTo(px, py);
          for (let q = 0; q < 4; q++) x.lineTo((px += (r() - 0.5) * 120), (py += (r() - 0.5) * 120));
          x.stroke();
        }
        circ(486, 30, "rgba(230,248,255,.75)");
        circ(322, 5, "rgba(190,235,255,.35)");
        circ(170, 7, "rgba(190,235,255,.45)");
        x.strokeStyle = "rgba(225,248,255,.55)";
        x.lineWidth = 9;
        x.lineCap = "round";
        for (let i = 0; i < 6; i++) {
          const a = (i / 6) * TAU,
            P = (d, o) => [C + Math.cos(a + o) * d, C + Math.sin(a + o) * d];
          x.beginPath();
          x.moveTo(C, C);
          x.lineTo(...P(150, 0));
          x.moveTo(...P(75, 0));
          x.lineTo(...P(112, 0.28));
          x.moveTo(...P(75, 0));
          x.lineTo(...P(112, -0.28));
          x.stroke();
        }
      }
      const t = new THREE.CanvasTexture(c);
      t.colorSpace = THREE.SRGBColorSpace;
      t.anisotropy = 8;
      return t;
    }
    /* [سور أ, سور ب, خط السور, أرض برا, قاعدة, ضباب/سماء, غبار, حدود, توهج] */
    const THEME = [
      null,
      [0x3d5be0, 0xe8ecff, 0xffd23f, 0x1b2450, 0x2a3570, 0x141a3c, 0xfff3b0, 0x8ff6ff, 0x2fd8ff],
      [0xd9a860, 0x9c6a3a, 0xffcf6b, 0xc98f52, 0x8a5a34, 0x7a4a52, 0xffd9a0, 0xfff0b0, 0xffb640],
      [0xbfe9ff, 0x5aa8e0, 0xaef4ff, 0xc9dcf2, 0x6f9ac8, 0x1c2a58, 0xffffff, 0xd9fbff, 0x7fe0ff],
    ];
    const gems = [];
    for (let i = 0; i < 9; i++) {
      const g = new THREE.Mesh(new THREE.OctahedronGeometry(0.55 + (i % 3) * 0.22, 0), new THREE.MeshStandardMaterial({ color: 0x8ff6ff, emissive: 0x2fd8ff, emissiveIntensity: 0.9, roughness: 0.2, flatShading: true }));
      const a = (i / 9) * TAU + 0.2;
      g.scale.y = 1.7;
      g.userData = { a, r: R0 + 2.6 + (i % 2) * 1.3 };
      scene.add(g);
      gems.push(g);
    }
    const NM = mob ? 50 : 110,
      moG = new THREE.BufferGeometry(),
      moS = Array.from({ length: NM }, (_, i) => [((i * 137.5) / 360) * TAU, Math.sqrt((i + 0.5) / NM) * (R0 + 2), (i * 0.618) % 1]);
    moG.setAttribute("position", new THREE.BufferAttribute(new Float32Array(NM * 3), 3));
    const mo = new THREE.Points(moG, new THREE.PointsMaterial({ color: 0xffffff, size: 0.075, transparent: true, opacity: 0.6, blending: THREE.AdditiveBlending, depthWrite: false }));
    mo.frustumCulled = false;
    scene.add(mo);
    function ambient(t) {
      gems.forEach((g, i) => {
        const u = g.userData,
          a = u.a + t * 0.05;
        g.position.set(Math.cos(a) * u.r, 0.4 + Math.sin(t * 0.9 + i * 1.7) * 0.5, Math.sin(a) * u.r);
        g.rotation.y = t * 0.7 + i;
      });
      const p = moG.attributes.position;
      moS.forEach(([a, r, o], i) => {
        const u = (t * 0.07 + o) % 1;
        p.setXYZ(i, Math.cos(a + t * 0.03) * r, (themeK === 3 ? 1 - u : u) * 5, Math.sin(a + t * 0.03) * r);
      });
      p.needsUpdate = true;
      cheer *= 0.975;
      if (themeK === 1) poseFans(t, cheer);
      boundG.material.opacity = 0.3 + Math.sin(t * 3) * 0.12;
    }
    let themeK = 0,
      cheer = 0,
      cheerAt = 0;
    function setTheme(k) {
      if (k === themeK || !THEME[k]) return;
      themeK = k;
      if (!floors[k]) floors[k] = mapTex(k);
      const T = THEME[k];
      top.material.map = floors[k];
      top.material.color.set(0xffffff);
      top.material.emissive.set(0xffffff);
      top.material.emissiveMap = floors[k];
      top.material.emissiveIntensity = 0.16;
      top.material.roughness = k === 3 ? 0.45 : 0.85;
      top.material.needsUpdate = true;
      for (let i = 0; i < NR; i++) wallI.setColorAt(i, cc.set(T[i % 2]));
      wallI.instanceColor.needsUpdate = true;
      capM.color.set(T[2]);
      lampM.color.set(T[2]);
      groundM.color.set(T[3]);
      skirt.material.color.set(T[4]);
      scene.background = new THREE.Color(T[5]);
      scene.fog.color.set(T[5]);
      mo.material.color.set(T[6]);
      mo.material.size = k === 3 ? 0.13 : 0.085;
      decor.forEach((g, i) => g && (g.visible = i === k));
      gems.forEach((g) => (g.visible = false));
      covGlow.color.set(T[8]);
      /* لون الجدران على طابع الخريطة (K يغمّق الخامة، فنعوّض) */
      covM.color.set([0, 0x6b7282, 0xe2b06a, 0x8fc4e8][k]);
      bound.material.color.set(T[7]);
      boundG.material.color.set(T[8]);
    }
    const dustG = new THREE.SphereGeometry(0.13, 8, 6),
      dust = Array.from({ length: 28 }, () => {
        const m = new THREE.Mesh(dustG, new THREE.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0, depthWrite: false }));
        m.visible = false;
        scene.add(m);
        return m;
      });
    let dn = 0;
    function puff(x, z) {
      const m = dust[(dn = (dn + 1) % dust.length)];
      m.position.set(x + (Math.random() - 0.5) * 0.25, 0.12, z + (Math.random() - 0.5) * 0.25);
      m.userData.t = 0;
      m.visible = true;
      m.material.color.set(themeK === 2 ? 0xe8c48a : themeK === 3 ? 0xffffff : 0xcfe8b0);
    }
    function animate(dt) {
      dust.forEach((m) => {
        if (!m.visible) return;
        const u = (m.userData.t += dt * 2.2);
        if (u >= 1) return (m.visible = false);
        m.scale.setScalar(0.6 + u * 1.8);
        m.position.y = 0.12 + u * 0.35;
        m.material.opacity = 0.55 * (1 - u);
      });
      curR += (targetR - curR) * Math.min(1, dt * 3);
      if (Math.abs(curR - (dim.userData.r || 0)) > 0.01) {
        dim.userData.r = curR;
        bound.geometry.dispose();
        bound.geometry = new THREE.TorusGeometry(curR, 0.09, 8, 96);
        boundG.geometry.dispose();
        boundG.geometry = new THREE.TorusGeometry(curR, 0.2, 6, 96);
        dim.geometry.dispose();
        dim.geometry = new THREE.RingGeometry(curR, R0 + 0.2, 96);
      }
      camYaw = lerpAng(camYaw, camYawT, Math.min(1, dt * 4));
      shakeT = Math.max(0, shakeT - dt * 2.5);
      animCovers(dt);
      focusStep(dt);
      const t = performance.now() / 1000;
      ambient(t);
      orbs.forEach((g) => {
        const u = g.userData;
        const y = 0.95 + Math.sin(t * 3 + g.position.x) * 0.1;
        u.ball.position.y = u.ic.position.y = y;
        u.ring.scale.setScalar(1 + Math.sin(t * 4) * 0.06);
        /* اللي أخذتها تبهت بس تبقى (تقدر ترجع لها) */
        u.ball.visible = u.ic.visible = !u.got;
        u.beam.material.opacity = u.got ? 0.04 : 0.13;
      });
      ents.forEach((e) => {
        const d = e.d;
        if (!d) return;
        const c = e.c;
        /* الحركة: محلي مباشر، وغيره يتنعّم */
        const k = d.me ? 1 : Math.min(1, dt * 10);
        const nx = e.x + (d.x - e.x) * k,
          ny = e.y + (d.y - e.y) * k;
        const vx = (nx - e.x) / Math.max(dt, 1e-3),
          vy = (ny - e.y) / Math.max(dt, 1e-3);
        e.x = nx;
        e.y = ny;
        const sp = Math.hypot(vx, vy);
        e.spd += (Math.min(5.5, sp) - e.spd) * Math.min(1, dt * 10);
        c.root.position.set(e.x, 0, e.y);
        if (d.dk > 0 && d.dk < 0.15) cheer = 1;
        /* غبار الجري */
        if (e.spd > 1.6 && !d.dk && (e.dustAt || 0) < performance.now()) {
          e.dustAt = performance.now() + 85;
          puff(e.x - (vx / sp) * 0.3, e.y - (vy / sp) * 0.3);
        }
        /* اتجاه الرجلين: مع المشي (يقبل المشي للخلف بدون ما يلف الجسم كامل) */
        const aimY = yawOf(d.a);
        e.aim = lerpAng(e.aim, aimY, Math.min(1, dt * 14));
        if (e.spd > 0.25) {
          let mv = Math.atan2(vx, vy);
          let diff = ((mv - e.aim + Math.PI) % TAU + TAU) % TAU - Math.PI;
          e.back = Math.abs(diff) > Math.PI * (e.back ? 0.45 : 0.55); /* مشي للخلف: الخطوات تنعكس */
          if (e.back) mv += Math.PI;
          e.turn = 0;
          e.legYaw = lerpAng(e.legYaw, mv, Math.min(1, dt * 8));
        } else {
          /* واقف: الرجلين تلحق الجذع تدريجيًا */
          let diff = ((e.aim - e.legYaw + Math.PI) % TAU + TAU) % TAU - Math.PI;
          e.turn = Math.abs(diff) > 0.6 ? 1 : 0;
          if (e.turn) e.legYaw = lerpAng(e.legYaw, e.aim, Math.min(1, dt * 5));
        }
        c.hips.rotation.y = e.legYaw;
        /* الإطلاق: ارتداد المسدس */
        const f = d.fire || 0;
        c.gun.position.z = window.TFM_CHAR.GUN[2] - (f > 0 && f < 0.3 ? (0.3 - f) * 0.35 : 0);
        c.gun.rotation.x = f > 0 && f < 0.3 ? -(0.3 - f) * 1.2 : 0; /* رفسة السلاح */
        c.gun.visible = !d.win;
        window.TFM_CHAR.drive(THREE, c, { v: e.spd / CS, back: e.back, turn: e.turn, yaw: e.aim, aim: 1, win: d.win ? 1 : 0, hit: d.dk ? 1 : 0 }, dt);
        /* التثبيت: الحلقة تتوهج */
        const lk = d.locked ? 0.5 + 0.5 * Math.sin(t * 6) : 0;
        c.ring.scale.setScalar(1 + lk * 0.08);
        c.disc.material.opacity = 0.18 + lk * 0.25;
        /* الإطلاق: وميض وارتداد */
        c.flash.material.opacity = f > 0 && f < 1 ? 1 - f : 0;
        c.flash.scale.setScalar(1 + (f > 0 && f < 1 ? (1 - f) * 0.8 : 0));
        /* الإقصاء: وميض وتجمّد، يرتخي ويطيح، ثم يذوب ضوء بلون الليزر اللي ضربه */
        const dk = d.dk || 0;
        if (d.ds > 0 && K) {
          if (!e.kd) {
            let b = null,
              bd = 1.1;
            lastB.forEach((q) => {
              const ux = Math.cos(q.a),
                uz = Math.sin(q.a),
                s = (d.x - q.x) * ux + (d.y - q.y) * uz,
                o = Math.abs((d.x - q.x) * uz - (d.y - q.y) * ux);
              if (s > 0.3 && o < bd && q.col !== d.col) (bd = o), (b = q);
            });
            e.kd = { dx: b ? Math.cos(b.a) : 0, dz: b ? Math.sin(b.a) : 0, col: b ? b.col : "#9fdcff" };
            K.shake(0.35);
          }
          if (c.gun) c.gun.visible = d.ds < 0.5;
          c.flash.material.opacity = 0;
          e.lab.visible = false;
          if (e.pwS) e.pwS.visible = false;
          c.hips.rotation.y = 0;
          K.die(c, { kind: "laser", k: d.ds, x: e.x, z: e.y, h: e.aim, cs: CS, dx: e.kd.dx, dz: e.kd.dz, col: e.kd.col }, dt);
          return;
        }
        if (e.kd) (e.kd = null), K && K.reset(c);
        c.root.rotation.x = -dk * 1.45;
        c.root.position.y = dk > 0.6 ? -(dk - 0.6) * 0.4 : dk * 0.15;
        e.lab.visible = !!d.mk && dk < 0.3;
        e.lab.position.y = 1.42 + Math.sin(t * 4) * 0.05;
        /* علامة القوة فوق الراس، */
        if (d.pw && e.pwk !== d.pw) {
          e.pwk = d.pw;
          if (!e.pwS) {
            e.pwS = new THREE.Sprite(new THREE.SpriteMaterial({ transparent: true, depthTest: false, toneMapped: false }));
            e.pwS.renderOrder = 5;
            e.pwS.scale.setScalar(0.62);
            c.root.add(e.pwS);
          }
          e.pwS.material.map = icon({ tri: "🔱", back: "↔️", edge: "🪃", sh: "🛡️", gst: "👻" }[d.pw]);
          e.pwS.material.needsUpdate = true;
        }
        if (e.pwS) {
          e.pwS.visible = !!d.pw && dk < 0.3;
          e.pwS.position.y = d.mk ? 1.9 : 1.55;
        }
        c.ring.visible = c.disc.visible = dk < 0.5 && !d.dj;
        /* الدرع: فقاعة حوله، وتنفجر لو صدت الليزر */
        if (d.sh || d.sv) {
          if (!e.sh) {
            e.sh = new THREE.Mesh(new THREE.SphereGeometry(0.62, 24, 16), new THREE.MeshBasicMaterial({ color: 0x5ab8ff, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, toneMapped: false }));
            e.sh.position.y = 0.62;
            c.root.add(e.sh);
          }
          e.sk = d.sv ? Math.min(1, (e.sk || 0) + dt * 2.6) : 0;
          e.sh.visible = e.sk < 1;
          e.sh.scale.setScalar(1 + e.sk * 1.3);
          e.sh.material.opacity = d.sv ? 0.75 * (1 - e.sk) : 0.2 + 0.05 * Math.sin(t * 5);
          if (d.sv && !e.svx && K) {
            e.svx = 1;
            K.shake(0.12);
            for (let i = 0; i < 16; i++) K.spark(e.x, 1.2, e.y, K.rnd(5), 1 + Math.random() * 3, K.rnd(5), 0.5, 0.45, 0.8, 1);
          }
        } else if (e.sh) (e.sh.visible = false), (e.svx = 0);
        /* قفزة التفادي: يميل ويرتفع ويترك غبار */
        if (d.dj > 0) {
          c.root.position.y = d.dj * 0.55;
          if (K && Math.random() < dt * 50) K.cloud(e.x + K.rnd(0.2), 0.15, e.y + K.rnd(0.2), K.rnd(0.4), 0.5, K.rnd(0.4), 0.32, 0.5, { a: 0.35 });
        }
        if (dk > 0 && !e.hitFx) {
          e.hitFx = 1;
          shakeT = 0.6;
          Object.values(c.mats).forEach((m) => m.emissive && m.emissive.set(0xffffff));
          setTimeout(() => Object.values(c.mats).forEach((m) => m.emissive && m.emissive.copy(m.userData.em)), 140);
        }
        if (!dk) e.hitFx = 0;
        /* الفوز: قفزة احتفال */
        if (d.win) {
          c.root.position.y = Math.abs(Math.sin(t * 5)) * 0.35;
        }
        const op = d.op == null ? 1 : d.op;
        c.root.visible = op > 0.02;
        c.root.scale.setScalar(CS * (0.6 + 0.4 * op) * (d.gh ? 0.82 : 1));
      });
    }
    let raf = 0;
    function loop() {
      raf = requestAnimationFrame(loop);
      const now = performance.now();
      const dt = Math.min(0.1, (now - clock.t) / 1000);
      clock.t = now;
      resize();
      animate(dt);
      placeCam();
      K ? K.frame(dt) : renderer.render(scene, camera);
    }
    if (K) K.tune(scene, { basic: 1.6 });
    loop();
    const ray = new THREE.Raycaster(),
      plane = new THREE.Plane(new THREE.Vector3(0, 1, 0), 0),
      hit = new THREE.Vector3();
    return {
      THREE,
      renderer,
      camera,
      setArena,
      sync,
      setBeams,
      setAims,
      setTheme,
      setCovers,
      setOrbs,
      setPings,
      setFocus,
      shake: () => (shakeT = 1),
      rotate: (dir) => (camYawT += (dir * Math.PI) / 2),
      /* نقطة على الأرض (مستوى خط التصويب) تحت إصبع/ماوس اللاعب */
      pick(cx, cy) {
        const r = canvas.getBoundingClientRect();
        ray.setFromCamera(new THREE.Vector2(((cx - r.left) / r.width) * 2 - 1, -(((cy - r.top) / r.height) * 2 - 1)), camera);
        return ray.ray.intersectPlane(plane, hit) ? { x: hit.x, y: hit.z } : null;
      },
      /* اتجاه «فوق» الشاشة بالعالم (عشان عصا الحركة تمشي مع الكاميرا) */
      camYaw: () => camYaw,
      K,
      quality: K ? K.quality : { lv: 0 },
      scene,
      dispose() {
        cancelAnimationFrame(raf);
        K && K.dispose();
        renderer.dispose();
        /* نحرر كرت الشاشة (الآيفون له حد لعدد المشاهد المفتوحة) */
        setTimeout(() => canvas.isConnected || renderer.forceContextLoss(), 500);
      },
    };
  }
  window.LaserArena3D = { floorTex, create, stoneTex, skyTex };
})();
