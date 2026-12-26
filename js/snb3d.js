/* معركة القناصين — ساحة سوق وقت الغروب ثلاثية الأبعاد (Three.js r158) + كاميرا الشخص الثالث + أنيميشن السلاح.
   الحسم كله من منطق اللعبة؛ هنا الرسم والحركة بس. */
(function () {
  "use strict";
  const TAU = Math.PI * 2,
    CS = 1.13;
  const cl = (v, a, b) => Math.max(a, Math.min(b, v));
  function rng(s) {
    return () => ((s = (s + 0x6d2b79f5) | 0), (s = Math.imul(s ^ (s >>> 15), 1 | s)), (s ^= s + Math.imul(s ^ (s >>> 7), 61 | s)), ((s ^ (s >>> 14)) >>> 0) / 4294967296);
  }
  function create(THREE, canvas, S) {
    const C = S.C;
    const mob = matchMedia("(pointer:coarse)").matches || Math.min(screen.width, screen.height) < 700;
    const lowFx = matchMedia("(prefers-reduced-motion: reduce)").matches;
    const renderer = new THREE.WebGLRenderer({ canvas, antialias: false, powerPreference: "high-performance" });
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, mob ? 2 : 1.75));
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.12;
    renderer.shadowMap.enabled = true;
    renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    const scene = new THREE.Scene();
    scene.background = new THREE.Color(0xf0a878);
    scene.fog = new THREE.Fog(0xe8a888, 40, 130);
    const camera = new THREE.PerspectiveCamera(60, 1, 0.1, 160);
    /* p112: أجواء الماب */
    window.TFM_SCN && window.TFM_SCN(THREE, scene, "desert", { r: 28, bunting: { s: 0.3, lines: [[[-9, 5.4, -7], [9, 5.4, -7]], [[-9, 5.6, 1], [9, 5.6, 1]], [[-9, 5.4, 9], [9, 5.4, 9]]] } });
    const V3 = (x, y, z) => new THREE.Vector3(x, y, z);
    scene.add(new THREE.HemisphereLight(0xe6e2ff, 0x9a6f58, 1.35));
    const sun = new THREE.DirectionalLight(0xffcf96, 2.7);
    sun.position.set(17, 20, 9);
    sun.castShadow = true;
    sun.shadow.mapSize.set(mob ? 1024 : 2048, mob ? 1024 : 2048);
    sun.shadow.bias = -0.0006;
    sun.shadow.normalBias = 0.03;
    Object.assign(sun.shadow.camera, { left: -23, right: 23, top: 23, bottom: -23, near: 1, far: 70 });
    scene.add(sun);
    const K = window.TFM_CINE(THREE, { renderer, scene, camera, mob, RM: lowFx, sun, exposure: 1.05 });
    const GL = K.glowC;
    const ctex = (w, h, fn, rep) => {
      const c = document.createElement("canvas");
      c.width = w;
      c.height = h;
      fn(c.getContext("2d"), w, h);
      const t = new THREE.CanvasTexture(c);
      t.colorSpace = THREE.SRGBColorSpace;
      t.anisotropy = 4;
      if (rep) (t.wrapS = t.wrapT = THREE.RepeatWrapping), t.repeat.set(rep[0], rep[1]);
      return t;
    };
    const std = (o) => new THREE.MeshStandardMaterial(Object.assign({ roughness: 0.85 }, o));
    const mesh = (g, m, x, y, z, parent, sh) => {
      const e = new THREE.Mesh(g, m);
      e.position.set(x || 0, y || 0, z || 0);
      if (sh) e.castShadow = e.receiveShadow = true;
      (parent || scene).add(e);
      return e;
    };
    const box = (w, h, d, m, x, y, z, parent, sh) => mesh(new THREE.BoxGeometry(w, h, d), m, x, y, z, parent, sh !== 0);
    const cyl = (r0, r1, h, m, x, y, z, parent, n) => mesh(new THREE.CylinderGeometry(r0, r1, h, n || 14), m, x, y, z, parent, 1);

    /* ---------------- السماء: غروب وغيوم ---------------- */
    {
      const sky = mesh(
        new THREE.SphereGeometry(120, 32, 16),
        new THREE.MeshBasicMaterial({
          side: THREE.BackSide,
          fog: false,
          depthWrite: false,
          map: ctex(1024, 512, (c) => {
            const g = c.createLinearGradient(0, 0, 0, 270);
            [[0, "#1f4aa8"], [0.4, "#4f74c4"], [0.7, "#c98a9c"], [0.9, "#f09a5c"], [1, "#ffbe70"]].forEach((q) => g.addColorStop(q[0], q[1]));
            c.fillStyle = g;
            c.fillRect(0, 0, 1024, 512);
            const R = rng(5);
            for (let i = 0; i < 26; i++) {
              const x = R() * 1024,
                y = 90 + R() * 130,
                w = 50 + R() * 90;
              for (let k = 0; k < 9; k++) {
                const px = x + (R() - 0.5) * w * 1.7,
                  r = 7 + R() * 15,
                  q = c.createRadialGradient(px, y, 0, px, y, r);
                q.addColorStop(0, "rgba(255,238,226,.5)");
                q.addColorStop(1, "rgba(255,210,190,0)");
                c.fillStyle = q;
                c.save();
                c.translate(0, y * 0.62);
                c.scale(1, 0.38);
                c.fillRect(px - r, y - r, r * 2, r * 2);
                c.restore();
              }
            }
          }),
        }),
        0, 0, 0,
      );
      sky.renderOrder = -10;
    }
    /* ---------------- الأرض ---------------- */
    const paveT = ctex(256, 256, (c) => {
      const R = rng(3);
      c.fillStyle = "#6d5546";
      c.fillRect(0, 0, 256, 256);
      for (let y = 0; y < 8; y++)
        for (let x = -1; x < 8; x++) {
          const l = 47 + R() * 10;
          c.fillStyle = `hsl(${26 + R() * 12},30%,${l}%)`;
          c.fillRect(x * 32 + (y % 2) * 16 + 2, y * 32 + 2, 28, 28);
        }
    }, [10, 10]);
    const ground = mesh(new THREE.PlaneGeometry(C.H * 2 + 2, C.H * 2 + 2), std({ map: paveT, roughness: 0.7 }), 0, 0, 0);
    ground.rotation.x = -Math.PI / 2;
    ground.receiveShadow = true;

    /* ---------------- خامات ---------------- */
    const winT = (base, seed) =>
      ctex(256, 256, (c) => {
        const R = rng(seed);
        c.fillStyle = base;
        c.fillRect(0, 0, 256, 256);
        for (let i = 0; i < 500; i++) (c.fillStyle = `rgba(0,0,0,${R() * 0.08})`), c.fillRect(R() * 256, R() * 256, 6 + R() * 14, 4);
        [40, 160].forEach((x) =>
          [36, 150].forEach((y) => {
            c.fillStyle = "#3a1f18";
            c.fillRect(x - 6, y - 8, 68, 80);
            const on = R() < 0.75;
            c.fillStyle = on ? "#ffc25a" : "#2a2440";
            c.beginPath();
            c.moveTo(x, y + 66);
            c.lineTo(x, y + 20);
            c.arc(x + 28, y + 20, 28, Math.PI, 0);
            c.lineTo(x + 56, y + 66);
            c.fill();
            c.strokeStyle = "#5a3020";
            c.lineWidth = 5;
            c.beginPath();
            c.moveTo(x + 28, y - 4);
            c.lineTo(x + 28, y + 66);
            c.moveTo(x, y + 34);
            c.lineTo(x + 56, y + 34);
            c.stroke();
          }),
        );
      });
    const houseM = [winT("#e0ac7c", 11), winT("#d9907a", 23)].map((t) => std({ map: t, emissive: 0xffffff, emissiveMap: t, emissiveIntensity: 0.1 }));
    const roofM = std({ color: 0x9a4f3e }),
      trimM = std({ color: 0xf2dcb8 }),
      woodM = std({ color: 0xa0683a, roughness: 0.75 }),
      stoneM = std({ color: 0xd8cabb }),
      wallM = std({ color: 0xd2a886 }),
      ironM = std({ color: 0x2f2b38, metalness: 0.6, roughness: 0.45 }),
      lampM = new THREE.MeshBasicMaterial({ color: GL(0xffb43c, 2), toneMapped: false }),
      waterM = new THREE.MeshBasicMaterial({ color: GL(0x49c8ff, 1.5), transparent: true, opacity: 0.8, toneMapped: false }),
      leafM = std({ color: 0x3fae58, roughness: 0.7, side: THREE.DoubleSide }),
      stripeT = ctex(128, 64, (c) => {
        for (let i = 0; i < 8; i++) (c.fillStyle = i % 2 ? "#f4e6d8" : "#c23a44"), c.fillRect(i * 16, 0, 16, 64);
      }),
      awnM = std({ map: stripeT, side: THREE.DoubleSide }),
      crateT = ctex(128, 128, (c) => {
        c.fillStyle = "#9a5b2c";
        c.fillRect(0, 0, 128, 128);
        c.strokeStyle = "#4a2a10";
        c.lineWidth = 14;
        c.strokeRect(0, 0, 128, 128);
        c.lineWidth = 9;
        c.beginPath();
        c.moveTo(8, 8);
        c.lineTo(120, 120);
        c.stroke();
      }),
      crateM = std({ map: crateT });
    const lantern = (x, y, z) => {
      box(0.24, 0.26, 0.24, lampM, x, y + 0.16, z, null, 0);
      box(0.32, 0.06, 0.32, ironM, x, y + 0.32, z, null, 0);
    };
    let spray = null;
    const dotT = ctex(32, 32, (c) => {
      const g = c.createRadialGradient(16, 16, 0, 16, 16, 16);
      g.addColorStop(0, "#fff");
      g.addColorStop(1, "rgba(255,255,255,0)");
      c.fillStyle = g;
      c.fillRect(0, 0, 32, 32);
    });
    const fruit = [0xffa62b, 0xe8432f, 0x8fd13f].map((c) => std({ color: c, roughness: 0.5 }));
    S.B.forEach((b, n) => {
      const w = b.x1 - b.x0,
        d = b.z1 - b.z0,
        x = (b.x0 + b.x1) / 2,
        z = (b.z0 + b.z1) / 2,
        h = b.h;
      if (b.k.startsWith("house")) {
        const m = houseM[+b.k[5]];
        box(w, h, d, [m, m, roofM, roofM, m, m], x, h / 2, z);
        box(w + 0.16, 0.22, d + 0.16, trimM, x, h + 0.02, z);
        [[b.x0, b.z0], [b.x1, b.z0], [b.x0, b.z1], [b.x1, b.z1]].forEach(([px, pz]) => lantern(px, 2.2, pz));
      } else if (b.k === "stall") {
        box(w, h, d, woodM, x, h / 2, z);
        box(w + 0.1, 0.08, d + 0.1, trimM, x, h, z);
        const R = rng(n);
        for (let i = 0; i < 12; i++) mesh(new THREE.SphereGeometry(0.14, 8, 6), fruit[(R() * 3) | 0], x + (R() - 0.5) * (w - 0.4), h + 0.16, z + (R() - 0.5) * (d - 0.4));
        [[b.x0, b.z0], [b.x1, b.z0], [b.x0, b.z1], [b.x1, b.z1]].forEach(([px, pz]) => box(0.1, 2.4, 0.1, woodM, px, 1.2, pz));
        const a = box(w + 0.5, 0.07, d + 0.7, awnM, x, 2.45, z);
        a.rotation.x = w > d ? 0.12 : 0;
        a.rotation.z = w > d ? 0 : 0.12;
        lantern(x, 1.95, z);
      } else if (b.k === "crate") box(w, h, d, crateM, x, h / 2, z);
      else if (b.k === "wall") {
        box(w, h, d, wallM, x, h / 2, z);
        box(w + 0.1, 0.12, d + 0.1, trimM, x, h, z);
      } else if (b.k === "fountain") {
        cyl(2.45, 2.6, h, stoneM, 0, h / 2, 0, null, 8).rotation.y = Math.PI / 8;
        const water = mesh(new THREE.CircleGeometry(2.1, 32), waterM, 0, h + 0.01, 0);
        water.rotation.x = -Math.PI / 2;
      } else if (b.k === "spout") {
        cyl(0.22, 0.38, h - 0.6, stoneM, 0, (h - 0.6) / 2, 0);
        cyl(0.9, 0.4, 0.25, stoneM, 0, 1.75, 0);
        const g = new THREE.BufferGeometry(),
          p = new Float32Array(90 * 3);
        g.setAttribute("position", new THREE.BufferAttribute(p, 3));
        spray = new THREE.Points(g, new THREE.PointsMaterial({ color: GL(0x8fe0ff, 1.8), size: 0.07, map: dotT, transparent: true, depthWrite: false, toneMapped: false }));
        spray.frustumCulled = false;
        scene.add(spray);
      } else if (b.k === "palm") {
        cyl(0.16, 0.3, h, woodM, x, h / 2, z, null, 8);
        for (let i = 0; i < 8; i++) {
          const leaf = mesh(new THREE.ConeGeometry(0.34, 2.6, 4), leafM, x, h, z, null, 1);
          leaf.scale.z = 0.12;
          leaf.position.x += Math.cos((i / 8) * TAU) * 1.05;
          leaf.position.z += Math.sin((i / 8) * TAU) * 1.05;
          leaf.rotation.set(0, -(i / 8) * TAU, -1.95, "YXZ");
        }
        cyl(0.55, 0.7, 0.35, stoneM, x, 0.17, z);
      }
    });
    /* مباني السوق حول الساحة */
    {
      const R = rng(9);
      for (let side = 0; side < 4; side++)
        for (let u = -C.H; u < C.H; ) {
          const w = 4 + R() * 3,
            h = 4 + R() * 3.5,
            g = new THREE.Group();
          g.rotation.y = (side * Math.PI) / 2;
          scene.add(g);
          const m = houseM[(R() * 2) | 0];
          box(w - 0.1, h, 3, [m, m, roofM, roofM, m, m], u + w / 2, h / 2, -C.H - 2, g, 0);
          box(w + 0.05, 0.25, 3.2, trimM, u + w / 2, h, -C.H - 2, g, 0);
          if (R() < 0.55) {
            const a = box(w - 1, 0.07, 1.3, awnM, u + w / 2, 2.5, -C.H + 0.05, g, 0);
            a.rotation.x = 0.3;
          }
          box(0.24, 0.26, 0.24, lampM, u + 0.2, 2.9, -C.H - 0.35, g, 0);
          u += w;
        }
    }
    /* صناديق الإسعاف */
    const meds = S.MEDS.map(([x, z]) => {
      const g = new THREE.Group();
      g.position.set(x, 0.45, z);
      scene.add(g);
      box(0.6, 0.42, 0.6, std({ color: 0xf4f0ea }), 0, 0, 0, g);
      const red = new THREE.MeshBasicMaterial({ color: GL(0xff2a3a, 1.6), toneMapped: false });
      box(0.36, 0.02, 0.1, red, 0, 0.22, 0, g, 0);
      box(0.1, 0.02, 0.36, red, 0, 0.22, 0, g, 0);
      const ring = mesh(new THREE.TorusGeometry(0.6, 0.035, 8, 32), new THREE.MeshBasicMaterial({ color: GL(0x3dffa0, 1.5), toneMapped: false }), 0, -0.42, 0, g);
      ring.rotation.x = Math.PI / 2;
      return g;
    });

    /* صناديق الذخيرة: صندوق أخضر عليه طلقات نحاسية وعمود ضوء ينشاف من بعيد */
    const amoB = std({ color: 0x4c6b3a, roughness: 0.6 }),
      amoD = std({ color: 0x2e4224, roughness: 0.6 }),
      brass = std({ color: 0xe0a03a, metalness: 0.75, roughness: 0.3, emissive: 0x5a3a08 }),
      beamT = ctex(8, 64, (c) => {
        const g = c.createLinearGradient(0, 0, 0, 64);
        g.addColorStop(0, "rgba(255,255,255,0)");
        g.addColorStop(1, "rgba(255,255,255,.75)");
        c.fillStyle = g;
        c.fillRect(0, 0, 8, 64);
      });
    const amos = S.AMMO.map(([x, z]) => {
      const g = new THREE.Group(),
        b = new THREE.Group();
      g.position.set(x, 0, z);
      scene.add(g);
      g.add(b);
      box(0.72, 0.34, 0.44, amoB, 0, 0, 0, b);
      box(0.76, 0.07, 0.48, amoD, 0, 0.17, 0, b);
      [-0.27, 0.27].forEach((q) => box(0.06, 0.36, 0.47, amoD, q, 0, 0, b));
      for (let i = 0; i < 5; i++) {
        cyl(0.035, 0.035, 0.2, brass, -0.2 + i * 0.1, 0.3, 0, b, 8);
        mesh(new THREE.ConeGeometry(0.035, 0.09, 8), brass, -0.2 + i * 0.1, 0.445, 0, b);
      }
      const ring = mesh(new THREE.TorusGeometry(0.72, 0.04, 8, 36), new THREE.MeshBasicMaterial({ color: GL(0xffc23a, 1.4), toneMapped: false }), 0, 0.04, 0, g);
      ring.rotation.x = Math.PI / 2;
      const beam = mesh(new THREE.CylinderGeometry(0.42, 0.62, 2.6, 20, 1, true), new THREE.MeshBasicMaterial({ map: beamT, color: 0xffb52e, transparent: true, opacity: 0.3, depthWrite: false, side: THREE.DoubleSide, toneMapped: false }), 0, 1.32, 0, g);
      beam.userData.fx = 1;
      return { g, b };
    });
    /* سجاد وفخار وحبال أنوار: تعطي السوق حياة بدون ما تسد الرؤية */
    {
      const rug = (a, b) =>
        std({
          map: ctex(128, 192, (c) => {
            c.fillStyle = a;
            c.fillRect(0, 0, 128, 192);
            c.strokeStyle = b;
            c.lineWidth = 7;
            c.strokeRect(10, 10, 108, 172);
            c.lineWidth = 3;
            c.strokeRect(22, 22, 84, 148);
            c.fillStyle = b;
            for (let i = 0; i < 3; i++) (c.save(), c.translate(64, 52 + i * 44), c.rotate(Math.PI / 4), c.fillRect(-13, -13, 26, 26), c.restore());
          }),
          roughness: 1,
        });
      [[-4.2, -9, 0.2, "#a8323a", "#f0c878"], [4.4, 9.2, -0.15, "#2f6f86", "#f3dcae"], [-9, 4.6, 1.4, "#c06a28", "#fbe6bc"], [9.2, -4.4, 1.7, "#7a3a6a", "#f0c878"]].forEach(([x, z, r, a, b], i) => {
        const m = mesh(new THREE.PlaneGeometry(1.9, 2.8), rug(a, b), x, 0.012 + i * 0.001, z);
        m.rotation.set(-Math.PI / 2, 0, r);
        m.receiveShadow = true;
      });
      const wire = new THREE.LineBasicMaterial({ color: 0x3a2a30 }),
        bulbs = [];
      [[-10, -10, 10, -10], [10, -10, 10, 10], [10, 10, -10, 10], [-10, 10, -10, -10]].forEach(([x0, z0, x1, z1]) => {
        const p = [];
        for (let i = 0; i <= 24; i++) {
          const u = i / 24,
            q = V3(x0 + (x1 - x0) * u, 4.7 - Math.sin(u * Math.PI) * 1.1, z0 + (z1 - z0) * u);
          p.push(q);
          if (i > 2 && i < 22 && i % 2) bulbs.push(q);
        }
        scene.add(new THREE.Line(new THREE.BufferGeometry().setFromPoints(p), wire));
      });
      const im = new THREE.InstancedMesh(new THREE.SphereGeometry(0.09, 8, 6), lampM, bulbs.length),
        M = new THREE.Matrix4();
      bulbs.forEach((q, i) => im.setMatrixAt(i, M.makeTranslation(q.x, q.y - 0.1, q.z)));
      scene.add(im);
    }

    /* ---------------- الشخصيات والسلاح ---------------- */
    const CH = window.TFM_CHAR,
      chars = new Map();
    const RS = 1.12;
    function rifle(c, col) {
      const g = c.gun;
      while (g.children.length) g.remove(g.children[0]);
      const dk = std({ color: 0x23242e, roughness: 0.4, metalness: 0.45 }),
        ac = new THREE.MeshBasicMaterial({ color: col, toneMapped: false });
      const wd = std({ color: 0x9a5a2a, roughness: 0.55 }),
        gl = new THREE.MeshBasicMaterial({ color: GL(0x7fd8ff, 1.3), toneMapped: false });
      const rod = (r0, r1, l, m, x, y, z, n) => ((m = cyl(r0, r1, l, m, x, y, z, g, n || 12)).rotation.x = Math.PI / 2, m);
      /* أخمص خشب، جسم، ماسورة طويلة بكاتم ارتداد، سكوب كبير، ومسند */
      box(0.055, 0.13, 0.16, wd, 0, -0.05, -0.36, g);
      box(0.05, 0.08, 0.2, wd, 0, -0.025, -0.22, g);
      box(0.058, 0.14, 0.025, dk, 0, -0.05, -0.45, g);
      box(0.07, 0.085, 0.3, dk, 0, 0, 0, g);
      box(0.06, 0.055, 0.3, wd, 0, -0.018, 0.27, g);
      rod(0.017, 0.021, 0.62, dk, 0, 0.018, 0.55);
      rod(0.032, 0.032, 0.1, dk, 0, 0.018, 0.86);
      rod(0.036, 0.036, 0.24, dk, 0, 0.115, 0.02);
      rod(0.056, 0.038, 0.1, dk, 0, 0.115, 0.18);
      rod(0.046, 0.038, 0.07, dk, 0, 0.115, -0.13);
      rod(0.05, 0.05, 0.008, gl, 0, 0.115, 0.232);
      rod(0.04, 0.04, 0.008, ac, 0, 0.115, -0.167);
      cyl(0.02, 0.02, 0.05, dk, 0, 0.16, 0.03, g, 8);
      [-0.05, 0.09].forEach((q) => box(0.03, 0.05, 0.03, dk, 0, 0.07, q, g, 0));
      [-1, 1].forEach((q) => (box(0.014, 0.014, 0.24, dk, q * 0.03, -0.045, 0.45, g, 0).rotation.y = q * 0.05));
      box(0.045, 0.11, 0.05, dk, 0, -0.085, -0.09, g).rotation.x = 0.35;
      const bolt = new THREE.Group();
      bolt.position.set(0, 0.02, -0.03);
      g.add(bolt);
      box(0.06, 0.018, 0.018, dk, -0.06, 0, 0, bolt, 0);
      mesh(new THREE.SphereGeometry(0.022, 8, 6), ac, -0.095, 0, 0, bolt);
      const mag = box(0.045, 0.1, 0.09, ac, 0, -0.085, 0.06, g, 0);
      const flash = mesh(new THREE.SphereGeometry(0.11, 8, 6), new THREE.MeshBasicMaterial({ color: GL(0xffd070, 3), toneMapped: false }), 0, 0.018, 0.98, g);
      g.scale.setScalar(RS);
      flash.visible = false;
      return { mag, flash, bolt };
    }
    function getChar(p) {
      let c = chars.get(p.id);
      if (c && c.col === p.col) return c;
      if (c) scene.remove(c.c.root);
      const ch = CH.build(THREE, { pid: p.id, col: p.col, ring: p.col, rr: 0.36, gun: true });
      K.hero && K.hero(ch);
      ch.grip = [new THREE.Vector3(), new THREE.Vector3()];
      ch.root.scale.setScalar(CS);
      scene.add(ch.root);
      c = { col: p.col, c: ch, e: {}, gun: rifle(ch, new THREE.Color(p.col).getHex()), ry: 0, cr: 0, low: 0, up: 0, rec: 0, air: 0, sq: 0 };
      chars.set(p.id, c);
      return c;
    }
    /* كل حالات السلاح والحركة: استعداد، مشي، ركض، ركض سريع، تصويب، إطلاق وارتداد، تلقيم، انحناء، قفز، انضراب، إقصاء، فوز */
    function animate(c, p, dt, t) {
      const ch = c.c,
        sp = Math.hypot(p.vx, p.vz),
        k = (r) => 1 - Math.exp(-dt * r);
      c.cr += ((p.cr ? 1 : 0) - c.cr) * k(14);
      c.low += ((p.sprint && sp > 3 ? 1 : 0) - c.low) * k(10);
      c.up += ((p.aim || p.fire < 0.5 ? 1 : 0) - c.up) * k(14);
      if (c.air && !p.air) c.sq = 1;
      c.air = p.air;
      c.sq *= Math.exp(-dt * 8);
      /* الجسم يواجه اتجاه الكاميرا، إلا بالركض السريع يواجه اتجاه الحركة */
      const face = p.sprint && sp > 1 ? Math.atan2(p.vx, p.vz) : p.yaw + Math.PI;
      /* المشي على الجنب: الساقين مع الحركة والصدر مع التصويب */
      const sd = p.sprint || sp < 0.6 ? 0 : cl((Math.cos(p.yaw) * p.vx - Math.sin(p.yaw) * p.vz) / 4.6, -1, 1) * (-Math.sin(p.yaw) * p.vx - Math.cos(p.yaw) * p.vz < -0.6 ? 1 : -1) * 0.6;
      c.tw = (c.tw || 0) + (-sd - (c.tw || 0)) * k(10);
      c.ry += Math.atan2(Math.sin(face - c.ry), Math.cos(face - c.ry)) * k(16);
      const back = -Math.sin(p.yaw) * p.vx - Math.cos(p.yaw) * p.vz < -0.6;
      ch.root.position.set(p.x, p.y, p.z);
      ch.root.rotation.set(0, c.ry - c.tw, 0);
      if (p.dead) {
        const u = Math.min(1, p.dead / 0.45);
        ch.root.rotation.set(-u * 1.5, c.ry, 0, "YXZ");
        ch.root.position.y = p.y + Math.sin(u * Math.PI) * 0.25;
        ch.root.visible = p.dead < 2.2;
        CH.drive(THREE, ch, { v: 0, air: false, vy: 0, win: 0, hit: 1, ov: { A: [[-0.5, 1.35, -0.35, 1.05], [-0.35, 1.5, -0.3, 1.05]] } }, dt);
        ch.gun.visible = false;
        ch.ring.visible = ch.disc.visible = false;
        return;
      }
      ch.root.visible = !(p.prot && Math.sin(t * 22) > 0.55);
      ch.gun.visible = !p.win;
      const rl = !!p.reload;
      let ov = null;
      if (c.cr > 0.05) {
        const w = Math.sin(t * 9) * Math.min(1, sp / 2) * 0.35;
        ov = { h: -0.16 * c.cr, L: c.cr > 0.4 ? [[-1.25 + w, 1.7, -0.4], [-0.35 - w, 1.75, -0.2]] : null, T: [0.3 * c.cr, 0, 0] };
      } else if (c.sq > 0.2 && !p.air) ov = { h: -0.09 * c.sq, T: [0.18 * c.sq, 0, 0] };
      else if (p.sprint) ov = { T: [0.16, 0, 0] };
      if (p.hit < 0.4) {
        const q = 1 - p.hit / 0.4;
        ov = ov || {};
        ov.T = [-0.35 * q, 0.3 * q * Math.sin(t * 30), 0];
      }
      /* الارتداد والتعافي */
      c.rec = p.fire < 0.06 ? 1 : c.rec * Math.exp(-dt * 7);
      const G = ch.gun,
        breathe = Math.sin(t * 2.2) * 0.012,
        bob = Math.sin(t * 11) * Math.min(1, sp / 4) * 0.015;
      /* وضع السلاح: منخفض ← للكتف ← للجنب بالركض */
      /* مرفوعة على الجنب اليمين (تنشاف من ورا) ← على الكتف وقت التصويب ← مايلة بالركض */
      const rs = 1 - c.up;
      G.position.set(-0.17 - 0.07 * rs, CH.GUN[1] - 0.02 * rs + 0.07 * c.up + breathe + bob - c.low * 0.05, CH.GUN[2] - 0.07 - c.rec * 0.12 - p.wall * 0.1 - 0.04 * c.up);
      let rx = -p.pit * (0.3 + 0.7 * c.up) - 0.62 * rs - c.rec * 0.32 - p.wall * 0.5 - c.low * 0.25 - 0.3 * c.cr,
        ry = 0.34 * rs + c.low * 0.35,
        rz = 0;
      /* الترباس: يد تسحبه بعد كل طلقة */
      const bt = p.fire > 0.45 && p.fire < 1.15 ? Math.sin(((p.fire - 0.45) / 0.7) * Math.PI) : 0;
      c.gun.bolt.position.z = -0.03 - bt * 0.13;
      c.gun.bolt.rotation.z = -bt * 0.7;
      rz += bt * 0.22;
      rx -= bt * 0.08;
      if (rl) {
        const u = (t * 1.25) % 1;
        rx = 0.35;
        rz = 0.7 * Math.sin(Math.min(1, u * 1.4) * Math.PI);
        c.gun.mag.position.y = -0.085 - Math.sin(u * Math.PI) * 0.22;
      } else c.gun.mag.position.y = -0.085;
      G.rotation.set(rx, ry, rz);
      ch.grip[0].set(0, -0.03, 0.25).multiplyScalar(RS).applyEuler(G.rotation).add(G.position);
      ch.grip[1].set(0.02, bt ? 0.05 : -0.08, bt ? -0.03 - bt * 0.13 : -0.07).multiplyScalar(RS).applyEuler(G.rotation).add(G.position);
      if (c.up > 0.5) ov = Object.assign(ov || {}, { T: [(ov && ov.T ? ov.T[0] : 0) - p.pit * 0.3, 0.12, 0] });
      c.gun.flash.visible = p.fire < 0.07;
      CH.drive(THREE, ch, { v: p.air ? 0 : Math.min(3, sp / CS), air: !!p.air, vy: p.air ? 1 : 0, aim: !p.win, back, look: 0, yaw: c.tw, win: p.win ? 1 : 0, hit: 0, ov }, dt);
      ch.ring.visible = ch.disc.visible = !p.air;
    }

    /* ---------------- خطوط الطلقات ---------------- */
    const tr = [];
    const trG = new THREE.CylinderGeometry(0.018, 0.018, 1, 5, 1, true);
    function tracer(o, e) {
      let q = tr.find((x) => x.life <= 0);
      if (!q) {
        if (tr.length > 14) q = tr[0];
        else {
          q = { m: mesh(trG, new THREE.MeshBasicMaterial({ color: GL(0xffd27a, 2), transparent: true, depthWrite: false, toneMapped: false })), life: 0 };
          tr.push(q);
        }
      }
      const a = V3(o[0], o[1] - 0.1, o[2]),
        b = V3(e[0], e[1], e[2]),
        d = b.clone().sub(a),
        len = d.length();
      q.m.position.copy(a).addScaledVector(d, 0.5);
      q.m.quaternion.setFromUnitVectors(V3(0, 1, 0), d.normalize());
      q.m.scale.set(1, len, 1);
      q.life = 0.22;
      /* دخان وشرر من فوهة السلاح */
      K.cloud(a.x + d.x * 0.9, a.y + d.y * 0.9, a.z + d.z * 0.9, d.x * 1.2, 0.4, d.z * 1.2, 0.3, 0.6, { a: 0.3, b: 0.9 });
      for (let i = 0; i < (mob ? 4 : 8); i++) K.spark(b.x, b.y, b.z, K.rnd(2), Math.random() * 2, K.rnd(2), 0.35, 1, 0.65, 0.25);
    }

    /* ---------------- الكاميرا ---------------- */
    let W = 0,
      H = 0,
      aimK = 0,
      crK = 0,
      fovK = 62,
      camY = null,
      off = null,
      bobT = 0,
      spin = 0;
    const fwd = V3(0, 0, -1),
      tmp = V3();
    const t0 = () => performance.now() / 1000;
    function view(s) {
      const me = s.me,
        dt = s.dt;
      let fov;
      if (me) {
        const sc = s.aim === 2,
          K1 = (r) => 1 - Math.exp(-dt * r),
          tall = W / H < 0.9,
          sp = Math.hypot(me.vx, me.vz);
        aimK += ((s.aim ? 1 : 0) - aimK) * K1(16);
        crK += ((me.cr ? 1 : 0) - crK) * K1(12);
        /* الارتفاع ناعم: الدرج والهبوط ما يهزون الصورة */
        camY = camY == null || Math.abs(me.y - camY) > 2.5 ? me.y : camY + (me.y - camY) * K1(me.air ? 30 : 13);
        bobT += dt * (me.air ? 0 : sp) * 1.7;
        const head = [me.x, camY + 1.42 - crK * 0.36, me.z];
        let yaw = me.yaw,
          pit = me.pit;
        if (sc) {
          /* نفَس القناص: تمايل خفيف، أقل وأنت منحني */
          const q = (0.0016 + Math.min(1, sp / 3) * 0.003) * (1 - 0.6 * crK);
          yaw += Math.sin(t0() * 0.9) * q;
          pit += Math.sin(t0() * 1.7) * q * 0.8;
        }
        const f = S.dirOf(yaw, pit),
          r = [Math.cos(yaw), 0, -Math.sin(yaw)];
        if (sc) {
          off = null;
          camera.position.set(head[0] + f[0] * 0.4, head[1] + f[1] * 0.4 - 0.2, head[2] + f[2] * 0.4);
        } else {
          /* الشخص الثالث: ورا الكتف، ولو فيه جدار نجرب الكتف الثاني أو من فوق بدل ما نلصق بالشخصية */
          const back = (tall ? 4.1 : 3.7) - 1.5 * aimK,
            side = tall ? 0.5 : 0.8,
            test = (sd, up, bk) => {
              const d = [-f[0] * bk + r[0] * sd, -f[1] * bk + up, -f[2] * bk + r[2] * sd],
                l = Math.hypot(...d),
                hit = Math.min(l, Math.max(0.05, S.rayWorld(head, d.map((v) => v / l), l + 0.3) - 0.3));
              return { d: d.map((v) => (v * hit) / l), l: hit };
            };
          let b = null;
          for (const [sd, up, bk] of [[side, 0.42, back], [-side, 0.42, back], [side * 0.5, 1.2, back * 0.8], [0, 2.3, back * 0.55]]) {
            const q = test(sd, up, bk);
            if (!b || q.l > b.l + 0.5) b = q;
            if (b.l > 2.1) break;
          }
          /* ملزوق بجدار؟ الكاميرا تدخل جوّا الجدار (ما ينرسم من الداخل) ويبقى منظور ثالث */
          let thru = 0;
          if (b.l < 1.9) {
            const d = [-f[0] * back + r[0] * side * 0.7, -f[1] * back + 0.5, -f[2] * back + r[2] * side * 0.7],
              n = Math.hypot(...d),
              u = d.map((v) => v / n);
            let l = b.l,
              seen = 0;
            for (let q = 0.1; q <= 2.4; q += 0.08) {
              const x = head[0] + u[0] * q,
                y = head[1] + u[1] * q,
                z = head[2] + u[2] * q,
                ins = Math.abs(x) > C.H + 0.55 || Math.abs(z) > C.H + 0.55 || S.B.some((w) => x > w.x0 + 0.12 && x < w.x1 - 0.12 && z > w.z0 + 0.12 && z < w.z1 - 0.12 && y < w.h - 0.1);
              if (ins) (seen = 1), (l = q);
              else if (seen) break;
            }
            if (l > b.l + 0.15) (b = { d: u.map((v) => v * l), l }), (thru = 1);
          }
          if (!off) off = { v: b.d.slice() };
          off.v = off.v.map((v, i) => v + (b.d[i] - v) * K1(14));
          const l = Math.hypot(...off.v) || 1,
            k = thru ? 1 : Math.min(1, Math.max(0.1, S.rayWorld(head, off.v.map((v) => v / l), l + 0.2) - 0.2) / l);
          off.near = l * k < 0.75;
          camera.position.set(head[0] + off.v[0] * k, Math.max(0.25, head[1] + off.v[1] * k + (lowFx ? 0 : Math.sin(bobT * 2) * 0.018 * Math.min(1, sp / 5))), head[2] + off.v[2] * k);
        }
        fwd.set(f[0], f[1], f[2]);
        camera.lookAt(tmp.copy(camera.position).add(fwd));
        fovK += ((me.sprint && sp > 5 ? 69 : 62) - 16 * aimK - fovK) * K1(9);
        fov = sc ? (s.zoom ? 12 : 24) : fovK;
      } else {
        /* المتفرج والهوست: دوران هادي حول الساحة */
        spin += dt * 0.08;
        camera.position.set(Math.sin(spin) * 24, 19, Math.cos(spin) * 24);
        camera.lookAt(0, 0, 0);
        camera.getWorldDirection(fwd);
        fov = 50;
        off = null;
        camY = null;
      }
      const asp = W / H;
      if (asp < 0.9 && s.aim !== 2) fov = Math.min(82, fov * 1.2);
      camera.fov = fov;
      camera.aspect = asp;
      camera.updateProjectionMatrix();
      camera.updateMatrixWorld();
    }
    /* وين تأشر وسط الشاشة: جدار أو لاعب */
    let last = [];
    function aimPoint(meId) {
      camera.getWorldDirection(tmp);
      const o = camera.position.toArray(),
        d = tmp.toArray(),
        me = last.find((p) => p.id === meId);
      /* نبدأ من بعد الشخصية عشان ما يعلق الهدف بحاجز خلفها */
      const skip = me ? Math.max(0, (me.x - o[0]) * d[0] + (me.z - o[2]) * d[2]) : 0;
      const o2 = o.map((v, i) => v + d[i] * skip);
      let t = S.rayWorld(o2, d, 60),
        who = null;
      last.forEach((p) => {
        if (p.id === meId || p.dead) return;
        const h = S.rayMan(o2, d, [p.x, p.y, p.z, p.cr]);
        if (h && h.t < t) (t = h.t), (who = p.id);
      });
      return { p: o2.map((v, i) => v + d[i] * t), who };
    }
    /* أقرب خصم ظاهر حول النقطة: [فرق اللف، فرق الميل] */
    function assist(meId, max) {
      const o = camera.position;
      let b = null,
        bd = max;
      last.forEach((p) => {
        if (p.id === meId || p.dead || p.prot) return;
        const dx = p.x - o.x,
          dy = p.y + (p.cr ? 0.55 : 0.85) - o.y,
          dz = p.z - o.z,
          h = Math.hypot(dx, dz),
          l = Math.hypot(h, dy);
        if (l > 40 || l < 2) return;
        camera.getWorldDirection(tmp);
        const y0 = Math.atan2(-tmp.x, -tmp.z),
          ya = Math.atan2(Math.sin(Math.atan2(-dx, -dz) - y0), Math.cos(Math.atan2(-dx, -dz) - y0)),
          pa = Math.atan2(dy, h) - Math.asin(cl(tmp.y, -1, 1)),
          a = Math.hypot(ya, pa);
        if (a > bd || S.rayWorld([o.x, o.y, o.z], [dx / l, dy / l, dz / l], l) < l - 0.4) return;
        bd = a;
        b = [ya, pa];
      });
      return b;
    }
    /* مكان نقطة على الشاشة بالمئة، ومثبتة على الأطراف لو برا */
    function project(x, y, z) {
      tmp.set(x, y, z).project(camera);
      let px = tmp.x,
        py = tmp.y;
      if (tmp.z > 1) (px = -px), (py = -1);
      const m = Math.max(Math.abs(px) / 0.86, Math.abs(py) / 0.7);
      if (m > 1) (px /= m), (py /= m);
      return [((px + 1) / 2) * 100, ((1 - py) / 2) * 100];
    }
    const target = (v, me) => aimPoint(me).p;
    const onEnemy = (v, me) => !!aimPoint(me).who;

    function update(s) {
      const dt = s.dt,
        t = performance.now() / 1000;
      const w = canvas.clientWidth,
        h = canvas.clientHeight;
      if (!w || !h) return;
      if (w !== W || h !== H) (W = w), (H = h), K.resize(w, h);
      last = s.P;
      const seen = new Set();
      s.P.forEach((p) => {
        const c = getChar(p);
        seen.add(p.id);
        /* السلاح ينخفض لو الجدار قريب قدامه */
        const d = S.dirOf(p.yaw, 0),
          near = S.rayWorld([p.x, p.y + (p.cr ? 0.55 : 0.85), p.z], d, 1.2);
        c.wall = (c.wall || 0) + ((near < 0.85 ? 1 : 0) - (c.wall || 0)) * (1 - Math.exp(-dt * 10));
        p.wall = c.wall;
        animate(c, p, dt, t);
        if (p.me) c.c.root.visible = c.c.root.visible && s.aim !== 2 && !(off && off.near);
      });
      chars.forEach((c, id) => {
        if (!seen.has(id)) scene.remove(c.c.root), chars.delete(id);
      });
      meds.forEach((g, i) => {
        g.visible = !(s.med || [])[i];
        g.rotation.y = t;
        g.position.y = 0.45 + Math.sin(t * 2 + i) * 0.06;
      });
      amos.forEach((a, i) => {
        a.g.visible = !(s.amo || [])[i];
        a.b.rotation.y = t * 0.9;
        a.b.position.y = 0.42 + Math.sin(t * 2.2 + i) * 0.07;
      });
      tr.forEach((q) => {
        q.life -= dt;
        q.m.visible = q.life > 0;
        q.m.material.opacity = Math.max(0, q.life / 0.22);
      });
      if (spray) {
        const a = spray.geometry.attributes.position.array;
        for (let i = 0; i < 90; i++) {
          const u = (t * 0.9 + i / 90) % 1,
            an = i * 2.4,
            r = u * 1.5;
          a[i * 3] = Math.cos(an) * r;
          a[i * 3 + 1] = 2 + u * 2.4 - u * u * 3.4;
          a[i * 3 + 2] = Math.sin(an) * r;
        }
        spray.geometry.attributes.position.needsUpdate = true;
      }
      view(s);
      K.frame(dt);
    }
    K.tune(scene, { basic: 1.2 });
    return {
      update,
      tracer,
      target,
      onEnemy,
      assist,
      project,
      renderer,
      scene,
      camera,
      K,
      quality: K.quality,
      dispose() {
        K.dispose();
        renderer.dispose();
        setTimeout(() => canvas.isConnected || renderer.forceContextLoss(), 500);
      },
    };
  }
  window.SNB3D = { create };
})();
