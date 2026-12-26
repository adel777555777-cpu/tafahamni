/* =====================================================================
   تبادل القنبلة — المشهد ثلاثي الأبعاد (Three.js). رسم وبس، بدون أي حكم.
   كل العناصر تنبني من SIM.MAP (بيانات الماب في games/g_bomb.js).
   ===================================================================== */
(function () {
  "use strict";
  const TAU = Math.PI * 2;
  function rng(s) {
    return () => ((s = (s * 16807) % 2147483647), s / 2147483647);
  }
  function create(THREE, canvas, SIM) {
    const C = SIM.C;
    const mob = matchMedia("(pointer:coarse)").matches || Math.min(screen.width, screen.height) < 700;
    const RM = matchMedia("(prefers-reduced-motion: reduce)").matches;
    const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, powerPreference: "high-performance" });
    /* دقة عالية: الماب ثابت وملصوق ببعضه فيتحمّلها */
    const dpr = window.devicePixelRatio || 1,
      PR = Math.min(2, mob ? dpr : dpr * 1.3);
    renderer.setPixelRatio(PR);
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 0.94;
    renderer.shadowMap.enabled = true;
    renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    const scene = new THREE.Scene();
    scene.background = new THREE.Color(0x0b0913);
    scene.fog = new THREE.Fog(0x0b0913, 40, 90);
    const camera = new THREE.PerspectiveCamera(32, 1, 0.1, 140);
    /* p112: أجواء الماب */
    window.TFM_SCN && window.TFM_SCN(THREE, scene, "night", { r: 20 });
    scene.add(new THREE.HemisphereLight(0xa8a2d0, 0x5a3420, 0.8));
    const sun = new THREE.DirectionalLight(0xffc890, 2.1);
    sun.position.set(-8, 18, 9);
    sun.castShadow = true;
    sun.shadow.mapSize.set(2048, 2048);
    Object.assign(sun.shadow.camera, { left: -14, right: 14, top: 11, bottom: -11, near: 4, far: 44 });
    sun.shadow.bias = -0.0006;
    sun.shadow.normalBias = 0.03;
    scene.add(sun, sun.target);
    const K = window.TFM_CINE(THREE, { renderer, scene, camera, mob, RM, sun, exposure: 0.86, pr: 0, minPr: Math.min(dpr, 1.4) });
    const std = (color, o) => new THREE.MeshStandardMaterial(Object.assign({ color, roughness: 0.75 }, o || {}));
    const add = (g, m, x, y, z, o) => {
      const e = new THREE.Mesh(g, m);
      e.position.set(x, y, z);
      e.castShadow = !(o && o.ns);
      e.receiveShadow = true;
      ((o && o.p) || scene).add(e);
      return e;
    };
    const boxG = (w, h, d) => new THREE.BoxGeometry(w, h, d);
    /* =============== خامات مرسومة (حجر، خشب، ورق) =============== */
    const R = rng(77);
    const canv = (w, h) => {
      const c = document.createElement("canvas");
      c.width = w;
      c.height = h;
      return c;
    };
    const ctex = (c, rep, lin) => {
      const t = new THREE.CanvasTexture(c);
      if (!lin) t.colorSpace = THREE.SRGBColorSpace;
      t.anisotropy = 16;
      if (rep) t.wrapS = t.wrapT = THREE.RepeatWrapping;
      return t;
    };
    const tex = (S, paint) => {
      const c = canv(S, S);
      paint(c.getContext("2d"), S);
      return ctex(c);
    };
    /* خريطة النتوء من خريطة الارتفاع */
    const normalOf = (h, k) => {
      const S = h.width,
        s = h.getContext("2d").getImageData(0, 0, S, S).data,
        c = canv(S, S),
        x = c.getContext("2d"),
        o = x.createImageData(S, S),
        H = (i, j) => s[(((j + S) % S) * S + ((i + S) % S)) * 4] / 255;
      for (let j = 0; j < S; j++)
        for (let i = 0; i < S; i++) {
          const dx = (H(i - 1, j) - H(i + 1, j)) * k,
            dy = (H(i, j + 1) - H(i, j - 1)) * k,
            l = Math.hypot(dx, dy, 1),
            p = (j * S + i) * 4;
          o.data[p] = (dx / l) * 127 + 128;
          o.data[p + 1] = (dy / l) * 127 + 128;
          o.data[p + 2] = (1 / l) * 127 + 128;
          o.data[p + 3] = 255;
        }
      x.putImageData(o, 0, 0);
      return ctex(c, 1, 1);
    };
    /* أحجار مصفوفة: صفوف، وعدد الأحجار بالصف، واللون */
    const bricks = (rows, cols, rgb, gap, off) => {
      const S = 512,
        c = canv(S, S),
        h = canv(S, S),
        x = c.getContext("2d"),
        y = h.getContext("2d"),
        r = rng(rows * 31 + cols);
      x.fillStyle = `rgb(${rgb.map((v) => v * 0.42).join()})`;
      x.fillRect(0, 0, S, S);
      y.fillStyle = "#111";
      y.fillRect(0, 0, S, S);
      const rh = S / rows,
        bw = S / cols;
      for (let j = 0; j < rows; j++)
        for (let i = -1; i < cols; i++) {
          const bx = i * bw + (off && j % 2 ? bw / 2 : 0) + gap,
            by = j * rh + gap,
            w = bw - gap * 2,
            hh = rh - gap * 2,
            f = 0.86 + r() * 0.28,
            seed = r() * 1e6;
          /* نرسمها مرتين عند الحافة عشان الخامة تتكرر بدون خط */
          [0, S].forEach((dx) => {
            const q = rng(seed | 1);
            const path = (g, m) => {
              g.beginPath();
              g.roundRect(bx + dx + m, by + m, w - m * 2, hh - m * 2, 12);
              g.fill();
            };
            x.fillStyle = `rgb(${rgb.map((v) => Math.min(255, v * f)).join()})`;
            path(x, 0);
            y.fillStyle = "#999";
            path(y, 0);
            y.fillStyle = "#d8d8d8";
            path(y, 7);
            x.fillStyle = "rgba(255,238,212,.2)";
            x.fillRect(bx + dx + 8, by + 2, w - 16, 5);
            x.fillStyle = "rgba(20,8,4,.3)";
            x.fillRect(bx + dx + 8, by + hh - 8, w - 16, 7);
            for (let n = 0; n < 130; n++) {
              x.fillStyle = q() < 0.55 ? "rgba(45,24,14,.16)" : "rgba(255,236,205,.11)";
              x.fillRect(bx + dx + q() * w, by + q() * hh, 2 + q() * 7, 2 + q() * 4);
            }
            if (q() < 0.4) {
              let px = bx + dx + q() * w,
                py = by;
              [x, y].forEach((g) => ((g.strokeStyle = g === x ? "rgba(40,18,8,.45)" : "#444"), (g.lineWidth = 2.5)));
              const pts = [[px, py]];
              for (let n = 0; n < 4; n++) pts.push([(px += (q() - 0.5) * 30), (py += hh * 0.13)]);
              [x, y].forEach((g) => (g.beginPath(), pts.forEach((p, n) => (n ? g.lineTo(...p) : g.moveTo(...p))), g.stroke()));
            }
          });
        }
      return { map: ctex(c, 1), normalMap: normalOf(h, 2.6) };
    };
    const rock = (t, k, o) => K.world(new THREE.MeshStandardMaterial(Object.assign({ map: t.map, normalMap: t.normalMap, normalScale: new THREE.Vector2(1.1, 1.1), roughness: 0.93, envMapIntensity: 0.45 }, o || {})), k);
    const brickT = bricks(4, 2, [168, 118, 82], 5, 1),
      capT = bricks(2, 2, [204, 164, 120], 5, 1),
      floorT = bricks(4, 4, [104, 107, 118], 3, 0),
      deckT = bricks(4, 3, [186, 142, 98], 4, 1);
    const stone = rock(capT, 0.55),
      stone2 = rock(brickT, 0.62),
      dark = rock(brickT, 0.62, { color: 0xa89090 }),
      deck = rock(deckT, 0.5);
    const gold = std(0xd29a3e, { metalness: 0.9, roughness: 0.32, envMapIntensity: 1.5 }),
      lamp = new THREE.MeshBasicMaterial({ color: 0xffc766, toneMapped: false }),
      amber = new THREE.MeshBasicMaterial({ color: 0xd9771c, toneMapped: false });
    /* كل الثوابت بمجموعة وحدة، ونلصقها ببعض بالأخير عشان تخف على الجوال */
    const ST = new THREE.Group();
    scene.add(ST);
    const put = (g, m, x, y, z, o) => add(g, m, x, y, z, Object.assign({ p: ST }, o || {}));
    const flat = (e) => ((e.rotation.x = -Math.PI / 2), e);
    /* ---- الأرض ---- */
    flat(put(new THREE.PlaneGeometry(C.X * 2, C.Z * 2), rock(floorT, 0.22), 0, 0, 0, { ns: 1 }));
    /* ---- التوهج ---- */
    const radial = (stops) =>
      tex(128, (x) => {
        const g = x.createRadialGradient(64, 64, 2, 64, 64, 64);
        stops.forEach((s) => g.addColorStop(...s));
        x.fillStyle = g;
        x.fillRect(0, 0, 128, 128);
      });
    const addMat = (map, op) => {
      const m = new THREE.MeshBasicMaterial({ map, transparent: true, opacity: op, depthWrite: false, blending: THREE.AdditiveBlending });
      m.userData.raw = 1;
      return m;
    };
    const glowT = radial([[0, "rgba(255,190,90,.8)"], [0.4, "rgba(255,140,40,.22)"], [1, "rgba(255,120,20,0)"]]);
    const glowM = new THREE.SpriteMaterial({ map: glowT, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending });
    glowM.userData.raw = 1;
    const poolM = addMat(glowT, 0.3);
    /* بقعة ضوء على الأرض أو السطح */
    const pool = (x, z, r, y) => flat(put(new THREE.PlaneGeometry(r * 2, r * 2), poolM, x, y || 0.015, z, { ns: 1 }));
    const lantern = (x, y, z, k) => {
      const g = new THREE.Group();
      g.position.set(x, y, z);
      g.scale.setScalar(k || 1);
      ST.add(g);
      add(boxG(0.36, 0.09, 0.36), gold, 0, 0.045, 0, { p: g });
      add(boxG(0.24, 0.3, 0.24), lamp, 0, 0.24, 0, { p: g, ns: 1 });
      [[-1, -1], [1, -1], [-1, 1], [1, 1]].forEach(([a, b]) => add(boxG(0.045, 0.34, 0.045), gold, a * 0.135, 0.24, b * 0.135, { p: g, ns: 1 }));
      add(new THREE.ConeGeometry(0.27, 0.18, 4), gold, 0, 0.49, 0, { p: g }).rotation.y = Math.PI / 4;
      add(new THREE.SphereGeometry(0.045, 8, 6), gold, 0, 0.6, 0, { p: g });
      const sp = new THREE.Sprite(glowM);
      sp.position.set(x, y + 0.26 * (k || 1), z);
      sp.scale.setScalar(1.7 * (k || 1));
      scene.add(sp);
    };
    /* ---- تاج ورايات ---- */
    const crownPath = (x, cx, cy, k) => {
      x.save();
      x.translate(cx, cy);
      x.scale(k, k);
      x.beginPath();
      [[-44, 24], [-50, -22], [-24, 2], [0, -38], [24, 2], [50, -22], [44, 24]].forEach((p) => x.lineTo(...p));
      x.fill();
      x.fillRect(-44, 30, 88, 11);
      [[-50, -26], [0, -44], [50, -26]].forEach(([a, b]) => (x.beginPath(), x.arc(a, b, 8, 0, TAU), x.fill()));
      x.restore();
    };
    const plaqueM = new THREE.MeshBasicMaterial({
      toneMapped: false,
      map: tex(128, (x) => {
        x.fillStyle = "#c98c35";
        x.fillRect(0, 0, 128, 128);
        const g = x.createRadialGradient(64, 66, 6, 64, 64, 70);
        g.addColorStop(0, "#b85c12");
        g.addColorStop(1, "#4a1c08");
        x.fillStyle = g;
        x.fillRect(9, 9, 110, 110);
        x.shadowColor = "#ffb030";
        x.shadowBlur = 14;
        x.fillStyle = "#ffd766";
        crownPath(x, 64, 68, 0.82);
      }),
    });
    const plaque = (x, y, z, s, ry) => {
      const p = put(new THREE.PlaneGeometry(s, s), plaqueM, x, y, z, { ns: 1 });
      p.rotation.y = ry || 0;
    };
    const cloth = (color, edge, pointed) => {
      const c = canv(128, pointed ? 192 : 128),
        x = c.getContext("2d"),
        H = c.height;
      const shape = (m) => {
        x.beginPath();
        x.moveTo(m, m);
        x.lineTo(128 - m, m);
        x.lineTo(128 - m, H - m - (pointed ? 40 : 0));
        if (pointed) x.lineTo(64, H - m);
        x.lineTo(m, H - m - (pointed ? 40 : 0));
        x.closePath();
      };
      x.fillStyle = edge;
      shape(0);
      x.fill();
      x.fillStyle = color;
      shape(9);
      x.fill();
      x.fillStyle = "#ffc648";
      crownPath(x, 64, pointed ? 74 : 68, 0.82);
      const m = std(0xffffff, { map: ctex(c), alphaTest: 0.5, roughness: 0.85, side: THREE.DoubleSide, emissive: 0x1c0806 });
      return m;
    };
    const redM = cloth("#a5261c", "#e0a53c", 0),
      blueM = cloth("#20305e", "#c9933a", 1);
    const banner = (x, y, z, red, ry) => {
      const p = put(new THREE.PlaneGeometry(red ? 0.95 : 0.85, red ? 0.95 : 1.25), red ? redM : blueM, x, y, z, { ns: 1 });
      p.rotation.y = ry || 0;
      const rod = put(boxG(1.05, 0.06, 0.08), gold, x, y + (red ? 0.52 : 0.67), z, { ns: 1 });
      rod.rotation.y = ry || 0;
    };
    /* ---- السور ---- */
    const wallRun = (w, d, x, z, h) => {
      put(boxG(w, h, d), stone2, x, h / 2, z);
      put(boxG(w + 0.14, 0.18, d + 0.14), stone, x, h + 0.09, z);
    };
    wallRun(C.X * 2 + 1.4, 0.7, 0, -C.Z - 0.35, 1.55);
    wallRun(C.X * 2 + 1.4, 0.7, 0, C.Z + 0.35, 0.4);
    wallRun(0.7, C.Z * 2, -C.X - 0.35, 0, 1.15);
    wallRun(0.7, C.Z * 2, C.X + 0.35, 0, 1.15);
    const post = (x, z, h, s) => {
      put(boxG(s, h, s), stone2, x, h / 2, z);
      put(boxG(s + 0.2, 0.18, s + 0.2), stone, x, h + 0.09, z);
      lantern(x, h + 0.18, z, 1.15);
    };
    [-1, -0.6, -0.2, 0.2, 0.6, 1].forEach((k) => (post(k * (C.X + 0.35), -C.Z - 0.35, 2.0, 0.95), post(k * (C.X + 0.35), C.Z + 0.35, 0.75, 0.95)));
    [-0.45, 0, 0.45].forEach((k) => [-1, 1].forEach((s) => post(s * (C.X + 0.35), k * C.Z, 1.5, 0.95)));
    [-0.88, -0.72, -0.48, -0.32, 0.32, 0.48, 0.72, 0.88].forEach((k) => (banner(k * C.X, 0.88, -C.Z + 0.03, 1), pool(k * C.X, -C.Z + 0.5, 1.2)));
    [-0.8, -0.4, 0.4, 0.8].forEach((k) => banner(k * C.X, 0.83, -C.Z + 0.04, 0));
    plaque(0, 0.9, -C.Z + 0.03, 0.8);
    [-1, 1].forEach((s) => [-10.6, -8.2, -3.8, -1.9, 1.9, 3.8, 8.2, 10.6].forEach((z, i) => (banner(s * (C.X - 0.03), 0.68, z, i % 2, -s * (Math.PI / 2)), pool(s * (C.X - 0.4), z, 1))));
    [-1, 1].forEach((a) => [-1, 1].forEach((b) => (pool(a * (C.X - 0.5), b * (C.Z - 0.5), 2.2), pool(a * C.X * 0.46, b * (C.Z - 0.4), 1.8))));
    /* ---- برّا الساحة: صخور ونخل ---- */
    flat(put(new THREE.PlaneGeometry(130, 100), std(0x0f0d18, { roughness: 1 }), 0, -1.2, 0, { ns: 1 }));
    const rockM = std(0x3a2a2e, { roughness: 1, flatShading: true });
    for (let i = 0; i < 150; i++) {
      const a = (i / 150) * TAU + R() * 0.05,
        c = Math.cos(a),
        s = Math.sin(a),
        k = 1 / Math.max(Math.abs(c) / (C.X + 1.8), Math.abs(s) / (C.Z + 1.7)),
        sz = 0.7 + R() * 1.1,
        e = put(new THREE.DodecahedronGeometry(sz, 0), rockM, c * k + (R() - 0.5), -0.8 + R() * 0.7, s * k + (R() - 0.5), { ns: 1 });
      e.rotation.set(R() * 3, R() * 3, R() * 3);
      e.scale.y = s > 0.3 ? 0.6 : 0.8 + R() * 0.6;
    }
    /* سعفة نخل: شريط مقوّس بأوراق مشرشرة */
    const frondT = (() => {
      const c = canv(256, 96),
        x = c.getContext("2d");
      x.lineCap = "round";
      for (let i = 0; i < 26; i++) {
        const px = 6 + i * 9.4,
          l = 44 * Math.sin((Math.PI * (i + 3)) / 32);
        [-1, 1].forEach((s) => {
          x.strokeStyle = i % 2 ? "#2f7a30" : "#4a9c3c";
          x.lineWidth = 7;
          x.beginPath();
          x.moveTo(px, 48);
          x.quadraticCurveTo(px + 12, 48 + s * l * 0.6, px + 24, 48 + s * l);
          x.stroke();
        });
      }
      x.strokeStyle = "#8fb04a";
      x.lineWidth = 4;
      x.beginPath();
      x.moveTo(0, 48);
      x.lineTo(250, 48);
      x.stroke();
      return ctex(c);
    })();
    const frondM = std(0xffffff, { map: frondT, alphaTest: 0.4, side: THREE.DoubleSide, roughness: 0.8, emissive: 0x0a1a08 });
    const frondG = new THREE.PlaneGeometry(2.5, 0.95, 10, 1);
    {
      const p = frondG.attributes.position;
      for (let i = 0; i < p.count; i++) {
        const u = (p.getX(i) + 1.25) / 2.5;
        p.setXYZ(i, u * 2.5, u * 0.9 - u * u * 1.7, p.getY(i));
      }
      frondG.computeVertexNormals();
    }
    const trunk = std(0x6d4a2c, { roughness: 1 });
    const palm = (x, z, k) => {
      const g = new THREE.Group();
      g.position.set(x, -0.4, z);
      g.scale.setScalar(k);
      ST.add(g);
      for (let i = 0; i < 7; i++) add(new THREE.CylinderGeometry(0.17, 0.23, 0.55, 8), trunk, Math.sin(i * 0.4) * 0.08, 0.27 + i * 0.5, 0, { p: g });
      for (let i = 0; i < 9; i++) add(frondG, frondM, 0, 3.6, 0, { p: g }).rotation.y = (i / 9) * TAU + R() * 0.3;
    };
    [-1, 1].forEach((a) => (palm(a * (C.X + 2.0), -C.Z - 0.2, 1.1), palm(a * C.X * 0.4, -C.Z - 1.9, 1), palm(a * (C.X + 2.7), -6.5, 0.85), palm(a * (C.X + 2.4), 0.6, 0.8), palm(a * (C.X + 2.2), 7.4, 0.75)));
    /* ---- عناصر الماب ---- */
    const woodT = tex(256, (x) => {
      const plank = (px, py, w, h, c) => {
        x.fillStyle = c;
        x.fillRect(px, py, w, h);
        for (let i = 0; i < 14; i++) (x.fillStyle = "rgba(60,30,8,.22)"), x.fillRect(px + R() * w * 0.7, py + R() * h, 8 + R() * 40, 1.5);
        x.strokeStyle = "rgba(40,18,4,.7)";
        x.lineWidth = 3;
        x.strokeRect(px, py, w, h);
      };
      for (let i = 0; i < 4; i++) plank(0, i * 64, 256, 64, i % 2 ? "#b0713a" : "#9c6230");
      x.save();
      x.translate(128, 128);
      [Math.PI / 4, -Math.PI / 4].forEach((a) => (x.save(), x.rotate(a), plank(-150, -16, 300, 32, "#c4854a"), x.restore()));
      x.restore();
      plank(0, 0, 256, 34, "#c98a4c");
      plank(0, 222, 256, 34, "#b57a40");
      plank(0, 34, 34, 188, "#bd8046");
      plank(222, 34, 34, 188, "#bd8046");
      x.fillStyle = "#3a2410";
      [[17, 17], [239, 17], [17, 239], [239, 239]].forEach(([a, b]) => (x.beginPath(), x.arc(a, b, 7, 0, TAU), x.fill()));
    });
    const wood = std(0xffffff, { map: woodT, roughness: 0.75 });
    const leafT = tex(256, (x) => {
      x.fillStyle = "#1f4a1e";
      x.fillRect(0, 0, 256, 256);
      for (let i = 0; i < 700; i++) {
        x.fillStyle = ["#2e6e26", "#3f8a30", "#55a23a", "#24561f"][(R() * 4) | 0];
        x.beginPath();
        x.ellipse(R() * 256, R() * 256, 11, 6, R() * 3, 0, TAU);
        x.fill();
      }
    });
    const leafM = std(0xffffff, { map: leafT, roughness: 0.85, emissive: 0x071406 });
    const leafG = new THREE.IcosahedronGeometry(0.15, 0);
    const hedge = (w, h, d, x, y, z) => {
      put(boxG(w, h, d), leafM, x, y + h / 2, z);
      for (let i = 0; i < w * 34; i++) {
        const top = R() < 0.65;
        const e = put(leafG, leafM, x + (R() - 0.5) * (w - 0.08), top ? y + h - 0.02 : y + R() * h, top ? z + (R() - 0.5) * d : z + (d / 2) * (R() < 0.8 ? 1 : -1));
        e.rotation.set(R() * 3, R() * 3, R() * 3);
        e.scale.setScalar(0.5 + R() * 0.55);
      }
    };
    /* قوس بإطار حجري، مضيء أو مظلم */
    const archShape = new THREE.Shape();
    archShape.moveTo(-0.55, 0);
    archShape.lineTo(-0.55, 0.62);
    archShape.absarc(0, 0.62, 0.55, Math.PI, 0, true);
    archShape.lineTo(0.55, 0);
    const archG = new THREE.ShapeGeometry(archShape, 24),
      holeM = new THREE.MeshStandardMaterial({ color: 0x120b10, roughness: 1 });
    const hotT = tex(64, (x) => {
      const g = x.createRadialGradient(32, 56, 2, 32, 40, 46);
      g.addColorStop(0, "#fff0a8");
      g.addColorStop(0.45, "#ff9e22");
      g.addColorStop(1, "#6a2404");
      x.fillStyle = g;
      x.fillRect(0, 0, 64, 64);
    });
    hotT.repeat.set(1 / 1.1, 1 / 1.17);
    hotT.offset.set(0.5, 0);
    const hotM = new THREE.MeshBasicMaterial({ map: hotT, toneMapped: false });
    const arch = (x, z, lit) => {
      put(archG, lit ? hotM : holeM, x, 0.01, z + 0.012, { ns: 1 });
      for (let i = 0; i <= 8; i++) {
        const a = (i / 8) * Math.PI;
        put(boxG(0.19, 0.24, 0.14), stone, x + Math.cos(a) * 0.66, 0.62 + Math.sin(a) * 0.66, z + 0.05).rotation.z = a - Math.PI / 2;
      }
      [-1, 1].forEach((s) => [0.14, 0.45].forEach((yy) => put(boxG(0.22, 0.28, 0.14), stone, x + s * 0.66, yy, z + 0.05)));
      if (lit) pool(x, z + 0.55, 1.5);
    };
    /* سطح مرتفع: جسم حجري، بلاط، وحافة من حجر بارز */
    const platform = (o) => {
      const w = o.x1 - o.x0,
        d = o.z1 - o.z0,
        x = (o.x0 + o.x1) / 2,
        z = (o.z0 + o.z1) / 2;
      put(boxG(w - 0.08, o.h - 0.16, d - 0.08), stone2, x, (o.h - 0.16) / 2, z);
      put(boxG(w - 0.02, 0.16, d - 0.02), deck, x, o.h - 0.08, z);
      [o.z0 + 0.07, o.z1 - 0.07].forEach((zz) => put(boxG(w, 0.1, 0.18), stone, x, o.h - 0.04, zz));
      pool(x, o.z1 + 0.5, Math.min(1.8, w * 0.5));
    };
    SIM.MAP.forEach((o) => {
      if (o.r) {
        const base = o.base || 0,
          h = o.h - base,
          side = o.r * 1.65,
          fz = o.z + side / 2;
        put(boxG(side + 0.45, 0.22, side + 0.45), stone, o.x, base + 0.11, o.z);
        put(boxG(side, h - 0.2, side), stone2, o.x, base + h / 2, o.z);
        put(boxG(side + 0.3, 0.22, side + 0.3), stone, o.x, o.h - 0.11, o.z);
        [-1, 1].forEach((a) => put(boxG(0.14, h - 0.4, 0.14), stone, o.x + a * (side / 2 - 0.04), base + h / 2, fz - 0.04));
        lantern(o.x, o.h, o.z, o.z > 3 ? 1.25 : 1.65);
        plaque(o.x, base + h * 0.55, fz + 0.016, Math.min(side * 0.6, h * 0.5));
        if (!base) pool(o.x, fz + 0.5, 1.6);
        return;
      }
      const w = o.x1 - o.x0,
        d = o.z1 - o.z0,
        x = (o.x0 + o.x1) / 2,
        z = (o.z0 + o.z1) / 2;
      if (o.k === "stair") {
        const n = 8,
          dir = Math.sign(o.hi - o.lo);
        for (let i = 0; i < n; i++) {
          const sd = d / n,
            cz = o.lo + dir * sd * (i + 0.5),
            h = (C.H * (i + 1)) / n,
            nose = cz - dir * (sd / 2);
          put(boxG(w - 0.2, h - 0.08, sd), stone2, x, (h - 0.08) / 2, cz);
          put(boxG(w - 0.14, 0.09, sd + 0.05), deck, x, h - 0.045, cz);
          put(boxG(w - 0.34, 0.03, 0.035), amber, x, h - 0.1, nose - dir * 0.035, { ns: 1 });
        }
        /* جدار الدرج المائل من الجنبين */
        const side = new THREE.Shape();
        side.moveTo(-d / 2, 0);
        side.lineTo(d / 2, 0);
        side.lineTo(d / 2, C.H + 0.22);
        side.lineTo(-d / 2, 0.22);
        const sg = new THREE.ExtrudeGeometry(side, { depth: 0.16, bevelEnabled: false });
        [o.x0, o.x1 - 0.16].forEach((px) => (put(sg, stone, dir < 0 ? px : px + 0.16, 0, z).rotation.y = dir < 0 ? Math.PI / 2 : -Math.PI / 2));
        pool(x, o.z1 + 0.3, 1.3);
      } else if (o.k === "deck") {
        platform(o);
        if (!o.na) arch(x - Math.sign(x) * 0.6, o.z1 - 0.03, 1);
        [o.x0 + 0.28, o.x1 - 0.28].forEach((px) => (put(boxG(0.5, 0.42, 0.5), stone2, px, o.h + 0.2, o.z0 + 0.28), lantern(px, o.h + 0.41, o.z0 + 0.28, 0.85)));
      } else if (o.k === "bridge") {
        platform(o);
        /* طرف الكسر: حجارة بارزة ومكسرة */
        const gx = Math.abs(o.x0) < Math.abs(o.x1) ? o.x0 : o.x1;
        for (let i = 0; i < 16; i++) {
          const s = 0.12 + R() * 0.22;
          put(new THREE.DodecahedronGeometry(s * 0.7, 0), stone2, gx + (R() - 0.5) * 0.12, C.H - 0.2 - R() * (i < 10 ? 0.45 : 1.4), o.z0 + 0.1 + R() * (d - 0.2)).rotation.set(R() * 3, R() * 3, R() * 3);
        }
      } else if (o.k === "core") {
        platform(o);
        [-1.3, 1.3].forEach((px) => arch(px, o.z1 - 0.03, 0));
        [o.x0 + 0.1, o.x1 - 0.1].forEach((px) => put(boxG(0.05, 0.05, d - 0.3), amber, px, o.h + 0.03, z, { ns: 1 }));
        plaque(0, o.h * 0.56, o.z1 + 0.012, 0.95);
      } else if (o.k === "wall" || o.k === "low") {
        put(boxG(w, o.h - 0.14, d), stone2, x, (o.h - 0.14) / 2, z);
        put(boxG(w + 0.08, 0.16, d + 0.08), stone, x, o.h - 0.08, z);
      } else if (o.k === "crate") {
        put(boxG(w, o.h, d), wood, x, o.h / 2, z);
        pool(x, z, 0.9);
      } else if (o.k === "plant") {
        put(boxG(w, 0.36, d), wood, x, 0.18, z);
        put(boxG(w + 0.06, 0.07, d + 0.06), dark, x, 0.37, z);
        hedge(w - 0.14, o.h - 0.34, d - 0.14, x, 0.38, z);
      }
    });
    plaque(0, 0.36, 3.92, 0.62);
    /* حطام بالفتحتين (زينة مسطحة، ما يعيق) */
    [-2.9, 2.9].forEach((cx) => {
      for (let i = 0; i < 24; i++) {
        const s = 0.07 + R() * 0.2,
          e = put(new THREE.DodecahedronGeometry(s, 0), stone2, cx + (R() - 0.5) * 1.3, s * 0.25, -0.5 + (R() - 0.5) * 2);
        e.rotation.set(R() * 3, R() * 3, R() * 3);
        e.scale.y = 0.5;
      }
    });
    /* لصق القطع اللي لها نفس الخامة */
    {
      ST.updateMatrixWorld(true);
      const G = new Map();
      ST.traverse((m) => {
        if (!m.isMesh) return;
        const k = m.material.uuid + (m.castShadow ? "s" : "");
        if (!G.has(k)) G.set(k, { m: m.material, s: m.castShadow, L: [] });
        const g = m.geometry.index ? m.geometry.toNonIndexed() : m.geometry.clone();
        G.get(k).L.push(g.applyMatrix4(m.matrixWorld));
      });
      scene.remove(ST);
      ST.traverse((m) => m.geometry && m.geometry.dispose());
      G.forEach(({ m, s, L }) => {
        const g = new THREE.BufferGeometry();
        ["position", "normal", "uv"].forEach((a) => {
          const n = L[0].attributes[a].itemSize,
            out = new Float32Array(L.reduce((t, q) => t + q.attributes.position.count * n, 0));
          let p = 0;
          L.forEach((q) => (out.set(q.attributes[a].array, p), (p += q.attributes[a].array.length)));
          g.setAttribute(a, new THREE.BufferAttribute(out, n));
        });
        L.forEach((q) => q.dispose());
        const e = new THREE.Mesh(g, m);
        e.castShadow = s;
        e.receiveShadow = true;
        scene.add(e);
      });
    }
    /* ---- القنبلة ---- */
    /* ديناميت TNT: خمس أصابع مربوطة بشريط، ساعة عدّاد، وفتيل يشرر */
    const bomb = new THREE.Group(),
      tnt = new THREE.Group();
    bomb.add(tnt);
    const cnv = (w, h) => {
      const c = document.createElement("canvas");
      c.width = w;
      c.height = h;
      const t = new THREE.CanvasTexture(c);
      t.colorSpace = THREE.SRGBColorSpace;
      t.anisotropy = 4;
      return { g: c.getContext("2d"), t };
    };
    const wrap = cnv(128, 256);
    (function (g) {
      const gr = g.createLinearGradient(0, 0, 128, 0);
      [[0, "#b3141c"], [0.3, "#f03a33"], [0.55, "#d6222a"], [1, "#a30f18"]].forEach((q) => gr.addColorStop(...q));
      g.fillStyle = gr;
      g.fillRect(0, 0, 128, 256);
      g.fillStyle = "#f6e2b0";
      g.fillRect(0, 84, 128, 88);
      g.fillStyle = "#7a0c12";
      g.font = "900 46px Arial,sans-serif";
      g.textAlign = "center";
      g.textBaseline = "middle";
      g.fillText("TNT", 32, 129);
      g.fillText("TNT", 96, 129);
    })(wrap.g);
    const red = std(0xffffff, { map: wrap.t, roughness: 0.5 }),
      cap = std(0xc9a46a, { roughness: 0.8 }),
      tape = std(0x17151a, { roughness: 0.6 });
    const SR = 0.095;
    [[-0.19, 0.02], [0, 0.07], [0.19, 0.02], [-0.095, -0.1], [0.095, -0.1]].forEach(([x, z]) => {
      add(new THREE.CylinderGeometry(SR, SR, 0.72, 16), red, x, 0, z, { p: tnt }).rotation.y = -x * 2;
      add(new THREE.CylinderGeometry(SR * 0.72, SR * 0.72, 0.03, 12), cap, x, 0.372, z, { p: tnt, ns: 1 });
    });
    [-0.23, 0.23].forEach((y) => add(new THREE.CylinderGeometry(1, 1, 0.085, 24, 1, true), tape, 0, y, -0.01, { p: tnt, ns: 1 }).scale.set(0.3, 1, 0.19));
    /* ساعة العدّاد على الواجهة وسلكين */
    add(new THREE.BoxGeometry(0.44, 0.27, 0.09), tape, 0, 0, 0.19, { p: tnt });
    const lcd = cnv(128, 72),
      lcdM = new THREE.MeshBasicMaterial({ map: lcd.t, toneMapped: false });
    add(new THREE.PlaneGeometry(0.39, 0.22), lcdM, 0, 0, 0.237, { p: tnt, ns: 1 });
    [[0x2f7df6, -0.1], [0xffd21f, 0.1]].forEach(([col, x]) =>
      add(new THREE.TubeGeometry(new THREE.QuadraticBezierCurve3(new THREE.Vector3(x, 0.13, 0.2), new THREE.Vector3(x * 2.4, 0.42, 0.16), new THREE.Vector3(x * 0.5, 0.39, 0.03)), 12, 0.013, 6), std(col), 0, 0, 0, { p: tnt, ns: 1 }),
    );
    add(new THREE.TubeGeometry(new THREE.CubicBezierCurve3(new THREE.Vector3(0, 0.37, 0.05), new THREE.Vector3(0, 0.55, 0.05), new THREE.Vector3(0.14, 0.48, 0.05), new THREE.Vector3(0.2, 0.6, 0.05)), 16, 0.018, 6), std(0xd8c08a), 0, 0, 0, { p: tnt, ns: 1 });
    const spark = add(new THREE.SphereGeometry(0.065, 8, 6), new THREE.MeshBasicMaterial({ color: 0xfff2b0, toneMapped: false }), 0.2, 0.61, 0.05, { p: tnt, ns: 1 });
    /* رقم كبير فوق الديناميت ينقرا من بعيد */
    const tag = cnv(128, 128),
      tagS = new THREE.Sprite(new THREE.SpriteMaterial({ map: tag.t, depthTest: false, transparent: true, toneMapped: false }));
    tagS.renderOrder = 12;
    tagS.position.y = 1.0;
    bomb.add(tagS);
    let shown = -1;
    function count(left) {
      const n = Math.max(0, Math.ceil(left)),
        hot = n <= 5;
      if (n === shown) return;
      shown = n;
      let g = lcd.g;
      g.fillStyle = hot ? "#3a0004" : "#04140a";
      g.fillRect(0, 0, 128, 72);
      g.fillStyle = hot ? "#ff4436" : "#4dff8a";
      g.font = "900 52px monospace";
      g.textAlign = "center";
      g.textBaseline = "middle";
      g.fillText("0:" + String(n).padStart(2, "0"), 64, 39);
      lcd.t.needsUpdate = true;
      g = tag.g;
      g.clearRect(0, 0, 128, 128);
      g.beginPath();
      g.arc(64, 64, 54, 0, TAU);
      g.fillStyle = hot ? "#e11d2a" : "#1b1020";
      g.fill();
      g.lineWidth = 9;
      g.strokeStyle = hot ? "#ffe25a" : "#ffb23a";
      g.stroke();
      g.fillStyle = "#fff";
      g.font = "900 " + (n > 9 ? 62 : 76) + "px Arial,sans-serif";
      g.textAlign = "center";
      g.textBaseline = "middle";
      g.fillText(n, 64, 68);
      tag.t.needsUpdate = true;
    }
    count(0);
    /* شظايا الانفجار وأثر الحرق على الأرض */
    const bits = [];
    for (let i = 0; i < 18; i++) {
      const m = i < 6 ? new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.08, 0.4, 8), red) : new THREE.Mesh(new THREE.DodecahedronGeometry(0.07 + Math.random() * 0.08), tape);
      m.visible = false;
      m.userData.v = new THREE.Vector3();
      scene.add(m);
      bits.push(m);
    }
    const sc = cnv(128, 128);
    (function (g) {
      const gr = g.createRadialGradient(64, 64, 6, 64, 64, 62);
      gr.addColorStop(0, "rgba(10,6,4,.92)");
      gr.addColorStop(0.55, "rgba(20,10,6,.65)");
      gr.addColorStop(1, "rgba(20,10,6,0)");
      g.fillStyle = gr;
      g.fillRect(0, 0, 128, 128);
    })(sc.g);
    const scorch = new THREE.Mesh(new THREE.PlaneGeometry(3.6, 3.6), new THREE.MeshBasicMaterial({ map: sc.t, transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -3 }));
    scorch.rotation.x = -Math.PI / 2;
    scorch.visible = false;
    scene.add(scorch);
    let scT = 0,
      bitT = 0;
    function debris(dt) {
      if (bitT > 0) {
        bitT -= dt;
        bits.forEach((m) => {
          const v = m.userData.v;
          v.y -= 14 * dt;
          m.position.addScaledVector(v, dt);
          if (m.position.y < m.userData.g + 0.09) (m.position.y = m.userData.g + 0.09), (v.y *= -0.38), (v.x *= 0.65), (v.z *= 0.65);
          m.rotation.x += v.z * dt * 3;
          m.rotation.z -= v.x * dt * 3;
          m.scale.setScalar(Math.min(1, bitT * 2));
          m.visible = bitT > 0;
        });
      }
      if (scT > 0) {
        scT -= dt;
        scorch.material.opacity = Math.min(1, scT / 2);
        scorch.visible = scT > 0;
      }
    }
    /* يد الحامل: الديناميت ينمسك فيها */
    const hand = new THREE.Vector3();
    const inHand = (e) => (e.c.arms[1].hand.getWorldPosition(hand), (hand.y += 0.3), hand);
    bomb.visible = false;
    scene.add(bomb);
    const halo = new THREE.Mesh(new THREE.RingGeometry(0.55, 0.82, 40), new THREE.MeshBasicMaterial({ color: 0xff3a1e, transparent: true, opacity: 0.9, depthWrite: false, toneMapped: false }));
    halo.rotation.x = -Math.PI / 2;
    halo.visible = false;
    scene.add(halo);
    const flash = new THREE.PointLight(0xffa040, 0, 9, 2);
    scene.add(flash);
    const ball = new THREE.Mesh(new THREE.SphereGeometry(1, 20, 14), new THREE.MeshBasicMaterial({ color: 0xff9a2a, transparent: true, opacity: 0, depthWrite: false, toneMapped: false }));
    scene.add(ball);
    /* ---- الشخصيات ---- */
    const CS = 2.4,
      CH = window.TFM_CHAR;
    const ents = new Map();
    K.tune(scene);
    function ent(p) {
      let e = ents.get(p.id);
      if (e) return e;
      const c = CH.build(THREE, { pid: p.id, col: p.col, ring: p.col, rr: 0.4 });
      K.hero(c);
      c.root.scale.setScalar(CS);
      scene.add(c.root);
      const mk = new THREE.Group();
      const sh = new THREE.Shape();
      sh.moveTo(-0.26, 0.2);
      sh.lineTo(0.26, 0.2);
      sh.lineTo(0, -0.17);
      [[1.4, 0xffffff, 0], [1, p.col, 0.01]].forEach(([k, col, z]) => {
        const m = new THREE.Mesh(new THREE.ShapeGeometry(sh), new THREE.MeshBasicMaterial({ color: col, toneMapped: false, depthTest: false, transparent: true }));
        m.scale.setScalar(k);
        m.position.z = z;
        m.renderOrder = 8 + z;
        mk.add(m);
      });
      scene.add(mk);
      e = { c, mk, x: p.x, z: p.z, h: Math.atan2(-p.x, -p.z), sp: 0, dk: 0, air: 0, at: 0 };
      ents.set(p.id, e);
      return e;
    }
    const lerpA = (a, b, k) => a + (((((b - a + Math.PI) % TAU) + TAU) % TAU) - Math.PI) * k;
    function drawP(p, dt, t) {
      const e = ent(p),
        c = e.c;
      if (p.dead) {
        /* انفجرت بيده: يطير ويلف ثم يختفي */
        if (!e.dk) (e.dk = 0.001), (e.mk.visible = false), (e.y0 = c.root.position.y);
        if (c.ring) c.ring.visible = c.disc.visible = false;
        e.dk += dt;
        const k = e.dk / 1.1;
        c.root.visible = k < 1;
        if (k < 1) {
          c.root.position.set(e.x, e.y0 + 6 * k - 5 * k * k, e.z - k * 1.5);
          c.root.rotation.set(k * 9, e.h, k * 5);
          c.root.scale.setScalar(CS * (1 - k * 0.7));
        }
        return;
      }
      if (e.dk) {
        e.dk = 0;
        c.root.visible = true;
        if (c.ring) c.ring.visible = c.disc.visible = true;
        K.reset(c);
        e.x = p.x;
        e.z = p.z;
      }
      e.mk.visible = true;
      const k = p.me ? 1 : 1 - Math.exp(-dt * 30);
      const nx = e.x + (p.x - e.x) * k,
        nz = e.z + (p.z - e.z) * k;
      const v = Math.hypot(nx - e.x, nz - e.z) / Math.max(dt, 1e-3);
      e.x = nx;
      e.z = nz;
      e.sp += (Math.min(5.5, v) - e.sp) * Math.min(1, dt * 12);
      if (p.h != null) e.h = lerpA(e.h, p.h, 1 - Math.exp(-dt * 14));
      const y = p.y || 0,
        air = !!p.air;
      if (air !== !!e.air) {
        for (let i = 0; i < 8; i++) {
          const a = (i / 8) * TAU;
          K.cloud(e.x, y + 0.1, e.z, Math.cos(a) * 1.4, 0.35, Math.sin(a) * 1.4, 0.25, 0.6, { a: 0.35, b: 0.8 });
        }
        e.air = air;
      }
      e.at = air ? e.at + dt : 0;
      const ov = K.act(e, { p, air, ju: Math.min(1, e.at / ((2 * C.JV) / C.G)), pn: -1, ht: -1, hs: 1 });
      const w = p.win ? Math.abs(Math.sin(t * 6)) * 0.5 : 0;
      c.root.position.set(e.x, y + w, e.z);
      c.root.rotation.set(0, p.win ? t * 3 : e.h, 0, "YXZ");
      c.root.scale.setScalar(CS);
      K.contact(e, p, e.x, y, e.z, e.h, CS, dt);
      let pose = ov;
      if (p.hold && !p.win && !(ov && ov.A)) {
        const j = Math.sin(t * 9) * 0.05 * (e.sp > 0.5 ? 1 : 0.3);
        pose = Object.assign({}, ov, { A: [null, [-1.75 + j, 0.95, -0.7, 1.08]] });
      }
      CH.drive(THREE, c, { v: e.sp / CS, air, vy: (p.vy || 0) / CS, hit: 0, win: p.win, ov: pose }, dt);
      const gl = c.arms[1].gl;
      if (p.hold && gl.morphTargetInfluences) gl.morphTargetInfluences[0] = 1;
      c.ring.position.y = 0.014;
      e.mk.position.set(e.x, y + (p.hold ? 4.75 : 3.6) + (p.me ? Math.sin(t * 5) * 0.07 : 0), e.z);
      e.mk.scale.setScalar(p.me ? 1 : 0.65);
      e.mk.quaternion.copy(camera.quaternion);
    }
    /* ---- تمرير وانفجار ---- */
    let fly = null,
      exp = null,
      shake = 0;
    const pass = (a, b) => {
      const A = ents.get(a);
      if (A) fly = { a, b, t: 0 };
    };
    const boom = (x, y, z, calm) => {
      exp = { t: 0, calm };
      ball.position.set(x, y + 0.9, z);
      flash.position.set(x, y + 2.3, z);
      const n = calm || RM ? 14 : mob ? 34 : 60;
      for (let i = 0; i < n; i++) {
        const a = Math.random() * TAU,
          s = 2 + Math.random() * 5;
        K.spark(x, y + 0.9, z, Math.cos(a) * s, 1 + Math.random() * 5, Math.sin(a) * s, 0.5 + Math.random() * 0.6, 1, 0.55 + Math.random() * 0.35, 0.1);
      }
      for (let i = 0; i < (calm ? 6 : 16); i++) {
        const a = (i / 16) * TAU;
        K.cloud(x, y + 0.5, z, Math.cos(a) * 2.2, 0.6 + Math.random(), Math.sin(a) * 2.2, 0.6, 1.3, { a: 0.55, b: 0.35 });
      }
      K.wave(x, z, 0xffa030, 2.2);
      K.wave(x, z, 0xfff0c0, 3.6);
      scorch.position.set(x, y + 0.04, z);
      scT = 8;
      bitT = calm || RM ? 0 : 1.8;
      bits.forEach((m, i) => {
        const a = (i / bits.length) * TAU + Math.random(),
          v = 2 + Math.random() * 4;
        m.userData.g = y;
        m.userData.v.set(Math.cos(a) * v, 3 + Math.random() * 5, Math.sin(a) * v);
        m.position.set(x, y + 1.2, z);
        m.visible = bitT > 0;
      });
      if (!calm && !RM) shake = 0.22;
    };
    /* ---- الكاميرا: تلحقك بهدوء ضمن حدود الماب، بنفس القرب القديم ---- */
    let W = 0,
      H = 0,
      TC = 0,
      dist = 30,
      follow = 0,
      zm = 1,
      lim = [0, 0, 0],
      seen = 0;
    const look = new THREE.Vector3(0, 0, 0.3),
      tmp = new THREE.Vector3(),
      el = (52 * Math.PI) / 180;
    const place = (lx, lz, d) => {
      camera.position.set(lx, Math.sin(el) * d, lz + Math.cos(el) * d);
      camera.lookAt(lx, 0, lz);
    };
    /* الظل يلحق الكاميرا بخطوات بقدر بكسل الظل عشان ما يرجف */
    const sR = new THREE.Vector3(),
      sU = new THREE.Vector3(),
      sD = sun.position.clone().normalize(),
      sP = new THREE.Vector3();
    sR.crossVectors(new THREE.Vector3(0, 1, 0), sD).normalize();
    sU.crossVectors(sD, sR);
    const aimSun = () => {
      const a = 28 / 2048,
        b = 22 / 2048,
        q = (v, s) => Math.round(v / s) * s;
      sP.copy(sR).multiplyScalar(q(look.dot(sR), a)).addScaledVector(sU, q(look.dot(sU), b)).addScaledVector(sD, look.dot(sD));
      sun.target.position.copy(sP);
      sun.position.copy(sP).addScaledVector(sD, 21.7);
    };
    function resize() {
      const w = canvas.clientWidth || 300,
        h = canvas.clientHeight || 200,
        tc = canvas.closest(".is-touch") ? 1 : 0;
      if (w === W && h === H && tc === TC) return;
      TC = tc;
      W = w;
      H = h;
      K.resize(w, h);
      camera.aspect = w / h;
      camera.updateProjectionMatrix();
      follow = camera.aspect < 1.25 ? 1 : 0;
      /* بالطول نعرض حوالي 11 متر، وبالعرض حوالي 20 */
      const hx = follow ? 5.5 : 9.6,
        hz = follow ? 3.3 : 6.1;
      for (dist = 10; dist < 90; dist += 0.4) {
        place(0, 0, dist);
        camera.updateMatrixWorld();
        if ([[-1, -1], [1, -1], [-1, 1], [1, 1]].every(([a, b]) => (tmp.set(a * hx, b < 0 ? 1.4 : 0, b * hz).project(camera), Math.abs(tmp.x) < 0.99 && tmp.y < 0.86 && tmp.y > -0.99))) break;
      }
      /* وش يبان من الأرض؟ عشان ما نتعدى أطراف الماب */
      const gnd = (nx, ny) => {
        tmp.set(nx, ny, 0.5).unproject(camera).sub(camera.position);
        const k = -camera.position.y / tmp.y;
        return [camera.position.x + tmp.x * k, camera.position.z + tmp.z * k];
      };
      lim = [Math.max(0, C.X + 1.3 - gnd(1, 0)[0]), Math.min(0, -(C.Z + 1.6) - gnd(0, 0.8)[1]), Math.max(0, C.Z + (tc ? (follow ? 5 : 3) : 1) - gnd(0, -1)[1])];
      seen = 0;
      scene.fog.near = dist + 14;
      scene.fog.far = dist + 55;
    }
    let beat = 0;
    function update(s) {
      const dt = s.dt,
        t = performance.now() / 1000;
      resize();
      const ids = new Set();
      s.P.forEach((p) => {
        ids.add(p.id);
        drawP(p, dt, t);
      });
      ents.forEach((e, id) => {
        if (ids.has(id)) return;
        scene.remove(e.c.root, e.mk);
        ents.delete(id);
      });
      /* القنبلة فوق حاملها */
      const h = s.P.find((p) => p.hold && !p.dead),
        e = h && ents.get(h.id);
      bomb.visible = halo.visible = !!e;
      if (e) {
        const y = h.y || 0,
          hot = s.left <= 5;
        beat += dt * (hot ? 5 + (5 - s.left) * 3 : 2);
        const pu = Math.sin(beat * Math.PI) ** 2;
        const H = inHand(e);
        let bx = H.x,
          by = H.y,
          bz = H.z;
        if (fly && fly.b === h.id) {
          fly.t += dt / 0.22;
          const A = ents.get(fly.a);
          if (A && fly.t < 1) {
            const q = inHand(A);
            (bx = q.x + (bx - q.x) * fly.t), (by = q.y + (by - q.y) * fly.t + Math.sin(fly.t * Math.PI) * 0.9), (bz = q.z + (bz - q.z) * fly.t);
          } else fly = null;
        }
        const jit = hot ? 0.025 + (5 - s.left) * 0.006 : 0;
        bomb.position.set(bx + (Math.random() - 0.5) * jit, by, bz + (Math.random() - 0.5) * jit);
        bomb.scale.setScalar(1.05 * (1 + pu * (hot ? 0.18 : 0.05)));
        /* الساعة دايمًا مواجهة للكاميرا، وتتمايل شوي مع الحركة */
        tnt.rotation.set(-0.5, Math.sin(t * 2.2) * 0.22, Math.sin(t * 3.1) * 0.08);
        red.emissive.setRGB(hot ? pu * 0.45 : 0, 0, 0);
        count(s.left);
        tagS.scale.setScalar(0.6 + pu * (hot ? 0.22 : 0.05));
        spark.scale.setScalar(0.7 + Math.random() * 0.9);
        halo.position.set(e.x, y + 0.05, e.z);
        halo.scale.setScalar(1 + pu * 0.18);
        halo.material.color.setHex(hot ? 0xff2a10 : 0xff7a1e);
        if (Math.random() < 0.7) K.spark(bx + 0.2, by + 0.6, bz, (Math.random() - 0.5) * 1.5, Math.random() * 1.6, (Math.random() - 0.5) * 1.5, 0.3, 1, 0.75, 0.2);
      }
      debris(dt);
      if (exp) {
        exp.t += dt;
        const k = exp.t / 0.5;
        ball.visible = k < 1;
        ball.scale.setScalar(0.3 + Math.sqrt(Math.min(1, k)) * 2);
        ball.material.opacity = Math.max(0, 1 - k) * (exp.calm ? 0.35 : 0.75);
        flash.intensity = Math.max(0, 1 - k) * (exp.calm ? 8 : 40);
        if (k >= 1) exp = null;
      } else ball.visible = false;
      /* الكاميرا */
      const me = s.P.find((p) => p.me && !p.dead) || h;
      const kf = 1 - Math.exp(-dt * 4);
      const lx = me ? Math.max(-lim[0], Math.min(lim[0], me.x)) : 0,
        lz = me ? Math.max(lim[1], Math.min(lim[2], me.z)) : 0;
      if (!seen) look.set(lx, 0, lz), (seen = 1);
      look.x += (lx - look.x) * kf;
      look.z += (lz - look.z) * kf;
      aimSun();
      zm += ((s.zoom && !s.calm ? 0.96 : 1) - zm) * Math.min(1, dt * 8);
      place(look.x, look.z, dist * zm);
      if (shake) K.shake(shake), (shake = 0);
      K.frame(dt);
    }
    /* مكان نقطة على الشاشة (-1..1) */
    const screenOf = (x, y, z) => {
      tmp.set(x, y, z).project(camera);
      return [tmp.x, tmp.y];
    };
    return {
      update,
      pass,
      boom,
      screen: screenOf,
      renderer,
      scene,
      camera,
      K,
      dispose() {
        K.dispose();
        scene.traverse((o) => {
          o.geometry && o.geometry.dispose();
          [].concat(o.material || []).forEach((m) => (m.map && m.map.dispose(), m.dispose()));
        });
        renderer.dispose();
        try {
          renderer.forceContextLoss();
        } catch (e) {}
      },
    };
  }
  window.BOMB3D = { create };
})();
