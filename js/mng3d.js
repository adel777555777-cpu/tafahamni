/* =====================================================================
   التجمّع — المشهد ثلاثي الأبعاد: قاعة ملكية دائرية بأرضية رخام لامعة ومسارات ضوئية،
   وعشر غرف ملوّنة بشاشات عدد، وبوابات تنزل بقوة، وثريا وتاج معلّق. رسم وبس، بدون أي حكم.
   ===================================================================== */
(function () {
  "use strict";
  const TAU = Math.PI * 2;
  function create(THREE, canvas, SIM) {
    const C = SIM.C,
      R = C.R,
      D = C.D,
      W = C.W,
      DW = C.DW,
      ND = C.ND;
    const mob = matchMedia("(pointer:coarse)").matches || Math.min(screen.width, screen.height) < 700;
    const RM = matchMedia("(prefers-reduced-motion: reduce)").matches;
    const renderer = new THREE.WebGLRenderer({ canvas, antialias: false, powerPreference: "high-performance" });
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, mob ? 1.5 : 1.75));
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.12;
    renderer.shadowMap.enabled = true;
    renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    const scene = new THREE.Scene();
    scene.background = new THREE.Color(0x070512);
    const camera = new THREE.PerspectiveCamera(32, 1, 0.1, 140);
    scene.add(new THREE.HemisphereLight(0xc9c4ff, 0x4a2a1c, 0.85));
    const sun = new THREE.DirectionalLight(0xffe9cf, 2.3);
    sun.position.set(-5, 17, 7);
    sun.castShadow = true;
    sun.shadow.mapSize.set(mob ? 1024 : 2048, mob ? 1024 : 2048);
    Object.assign(sun.shadow.camera, { left: -10.5, right: 10.5, top: 10.5, bottom: -10.5, near: 4, far: 36 });
    sun.shadow.bias = -0.0006;
    sun.shadow.normalBias = 0.03;
    scene.add(sun);
    const warm = new THREE.PointLight(0xffb45e, 26, 15, 1.7);
    warm.position.set(0, 5, 0);
    scene.add(warm);
    const K = window.TFM_CINE(THREE, { renderer, scene, camera, mob, RM, sun, exposure: 1.02, env: [0xd9d2ff, 3.0, 0xff9a4a, 2.0, 0x5a3cff, 0.9, 0x140f24] });
    const std = (color, o) => new THREE.MeshStandardMaterial(Object.assign({ color, roughness: 0.6 }, o || {}));
    const add = (g, m, x, y, z, p) => {
      const e = new THREE.Mesh(g, m);
      e.position.set(x, y, z);
      e.receiveShadow = true;
      (p || scene).add(e);
      return e;
    };
    const tex = (w, h, draw) => {
      const c = document.createElement("canvas");
      c.width = w;
      c.height = h;
      draw(c.getContext("2d"), w, h);
      const t = new THREE.CanvasTexture(c);
      t.colorSpace = THREE.SRGBColorSpace;
      t.anisotropy = 8;
      return t;
    };
    const RC = SIM.RCOL,
      col = (h) => new THREE.Color(h),
      INK = col(0x18132c);

    /* ---- دمج القطع الثابتة: كل خامة رسمة وحدة ---- */
    const gold = std(0xd9a04a, { metalness: 0.92, roughness: 0.27, envMapIntensity: 1.25 }),
      paint = std(0xffffff, { vertexColors: true, roughness: 0.42, metalness: 0.12 }),
      lite = new THREE.MeshBasicMaterial({ color: 0xffffff, vertexColors: true, toneMapped: false });
    const MT = { gold, paint, lite };
    const V = new THREE.Vector3(),
      M4 = new THREE.Matrix4(),
      Qt = new THREE.Quaternion(),
      Eu = new THREE.Euler();
    function kit() {
      const L = { gold: [], paint: [], lite: [] };
      const put = (k, g, x, y, z, c, r, s) => {
        M4.compose(new THREE.Vector3(x, y, z), Qt.setFromEuler(Eu.set((r && r[0]) || 0, (r && r[1]) || 0, (r && r[2]) || 0)), new THREE.Vector3(...(s || [1, 1, 1])));
        const q = g.index ? g.toNonIndexed() : g.clone();
        q.applyMatrix4(M4);
        L[k].push([q, col(c == null ? 0xffffff : c)]);
      };
      const bake = (parent, shadow) =>
        Object.keys(L)
          .filter((k) => L[k].length)
          .map((k) => {
            const n = L[k].reduce((a, [g]) => a + g.attributes.position.count, 0),
              P = new Float32Array(n * 3),
              N = new Float32Array(n * 3),
              Cc = new Float32Array(n * 3);
            let o = 0;
            L[k].forEach(([g, c]) => {
              P.set(g.attributes.position.array, o * 3);
              N.set(g.attributes.normal.array, o * 3);
              for (let i = 0; i < g.attributes.position.count; i++) Cc.set([c.r, c.g, c.b], (o + i) * 3);
              o += g.attributes.position.count;
              g.dispose();
            });
            const G = new THREE.BufferGeometry();
            G.setAttribute("position", new THREE.BufferAttribute(P, 3));
            G.setAttribute("normal", new THREE.BufferAttribute(N, 3));
            G.setAttribute("color", new THREE.BufferAttribute(Cc, 3));
            const m = new THREE.Mesh(G, MT[k]);
            m.receiveShadow = true;
            m.castShadow = !!shadow && k !== "lite";
            parent.add(m);
            return m;
          });
      return { put, bake };
    }
    const Bx = (x, y, z) => new THREE.BoxGeometry(x, y, z),
      Cy = (a, b, h, n) => new THREE.CylinderGeometry(a, b, h, n || 16);
    /* لوح بقوس من فوق (واجهة باب) */
    const archShape = (w, h, r) => {
      const s = new THREE.Shape();
      s.moveTo(-w, 0);
      s.lineTo(-w, h);
      s.absellipse(0, h, w, r, Math.PI, 0, true);
      s.lineTo(w, 0);
      return s;
    };

    /* ---- الأرضية: رخام غامق هادي بلون واحد وخطوط ذهبية خفيفة (الألوان للأبواب بس) ---- */
    const FS = mob ? 1024 : 2048;
    const drawFloor = (x, S, em) => {
      const m = S / 2,
        k = m / R;
      x.fillStyle = em ? "#000" : "#1b1730";
      x.fillRect(0, 0, S, S);
      if (!em) {
        const g = x.createRadialGradient(m, m, 0, m, m, m);
        g.addColorStop(0, "#3a3158");
        g.addColorStop(0.55, "#221c3c");
        g.addColorStop(1, "#151027");
        x.fillStyle = g;
        x.fillRect(0, 0, S, S);
        /* عروق الرخام */
        for (let i = 0; i < 90; i++) {
          let a = Math.random() * S,
            b = Math.random() * S,
            t = Math.random() * TAU;
          x.strokeStyle = `rgba(${200 + Math.random() * 50 | 0},${180 + Math.random() * 40 | 0},255,${0.03 + Math.random() * 0.06})`;
          x.lineWidth = 0.6 + Math.random() * (S / 700);
          x.beginPath();
          x.moveTo(a, b);
          for (let j = 0; j < 16; j++) (t += (Math.random() - 0.5) * 0.9), (a += Math.cos(t) * S * 0.018), (b += Math.sin(t) * S * 0.018), x.lineTo(a, b);
          x.stroke();
        }
      }
      for (let i = 0; i < ND; i++) {
        const a0 = SIM.ang(i) - Math.PI / 2,
          h = Math.PI / ND;
        /* فواصل ذهبية */
        x.beginPath();
        x.moveTo(m + Math.cos(a0 + h) * 2.45 * k, m + Math.sin(a0 + h) * 2.45 * k);
        x.lineTo(m + Math.cos(a0 + h) * 6.55 * k, m + Math.sin(a0 + h) * 6.55 * k);
        x.lineWidth = 0.018 * k;
        x.strokeStyle = em ? "#1c1204" : "#5c4a34";
        x.stroke();
      }
      [[6.68, 0.1, 1], [6.5, 0.03, 0], [2.42, 0.08, 1], [2.24, 0.025, 0]].forEach(([r, w, hot]) => {
        x.beginPath();
        x.arc(m, m, r * k, 0, TAU);
        x.lineWidth = w * k;
        x.strokeStyle = em ? (hot ? "#ffb347" : "#6a4414") : hot ? "#ffcf86" : "#c89a55";
        x.stroke();
      });
    };
    const floorM = std(0xffffff, { map: tex(FS, FS, (x, S) => drawFloor(x, S, 0)), emissiveMap: tex(FS / 2, FS / 2, (x, S) => drawFloor(x, S, 1)), emissive: 0xffffff, emissiveIntensity: 0.9, roughness: 0.24, metalness: 0.28, envMapIntensity: 0.7 });
    const floor = add(new THREE.CircleGeometry(R, 96), floorM, 0, 0, 0);
    floor.rotation.x = -Math.PI / 2;
    /* الأرض برا القاعة: تنشاف إذا الكاميرا طلعت ورا الجدار */
    const out = add(
      new THREE.CircleGeometry(26, 48),
      std(0xffffff, {
        roughness: 0.8,
        map: tex(512, 512, (x) => {
          const g = x.createRadialGradient(256, 256, 60, 256, 256, 256);
          g.addColorStop(0, "#2a2150");
          g.addColorStop(0.42, "#1c1638");
          g.addColorStop(1, "#070512");
          x.fillStyle = g;
          x.fillRect(0, 0, 512, 512);
          x.strokeStyle = "rgba(201,148,74,.35)";
          x.lineWidth = 1.5;
          [96, 112, 140, 176].forEach((r) => (x.beginPath(), x.arc(256, 256, r, 0, TAU), x.stroke()));
          for (let i = 0; i < 40; i++) (x.beginPath(), x.moveTo(256 + Math.cos((i / 40) * TAU) * 96, 256 + Math.sin((i / 40) * TAU) * 96), x.lineTo(256 + Math.cos((i / 40) * TAU) * 250, 256 + Math.sin((i / 40) * TAU) * 250), x.stroke());
        }),
      }),
      0,
      -0.03,
      0,
    );
    out.rotation.x = -Math.PI / 2;
    /* قرص الوسط بالتاج: يدور وقت «الدوران» */
    const crownPath = (x, s) => {
      x.beginPath();
      [[-72, 44], [-84, -34], [-42, 4], [0, -66], [42, 4], [84, -34], [72, 44]].forEach((p) => x.lineTo(p[0] * s, p[1] * s));
      x.closePath();
      x.fill();
      [[-84, -40], [0, -74], [84, -40]].forEach((p) => (x.beginPath(), x.arc(p[0] * s, p[1] * s, 10 * s, 0, TAU), x.fill()));
      x.fillRect(-72 * s, 54 * s, 144 * s, 16 * s);
    };
    const disc = add(
      new THREE.CircleGeometry(2.1, 64),
      new THREE.MeshBasicMaterial({
        map: tex(512, 512, (x) => {
          x.translate(256, 256);
          const g = x.createRadialGradient(0, 0, 0, 0, 0, 250);
          g.addColorStop(0, "rgba(255,190,90,.34)");
          g.addColorStop(1, "rgba(255,160,60,0)");
          x.fillStyle = g;
          x.fillRect(-256, -256, 512, 512);
          x.fillStyle = "#ffcc66";
          crownPath(x, 1.3);
          x.strokeStyle = "#ffcc66";
          x.lineWidth = 9;
          x.beginPath();
          x.arc(0, 0, 196, 0, TAU);
          x.stroke();
          for (let i = 0; i < 20; i++) {
            x.save();
            x.rotate((i / 20) * TAU);
            x.fillStyle = "#e9b45c";
            x.beginPath();
            x.moveTo(214, -13);
            x.lineTo(242, 0);
            x.lineTo(214, 13);
            x.fill();
            x.restore();
          }
        }),
        transparent: true,
        depthWrite: false,
        toneMapped: false,
      }),
      0,
      0.012,
      0,
    );
    disc.rotation.x = -Math.PI / 2;

    /* ---- القاعة العليا: طوق ذهبي، نوافذ مضيئة، قبة نجوم، ثريا ---- */
    const RW = R + 0.24;
    {
      const winT = tex(2048, 256, (x, w, h) => {
        const g = x.createLinearGradient(0, 0, 0, h);
        g.addColorStop(0, "#0d0820");
        g.addColorStop(1, "#1f1640");
        x.fillStyle = g;
        x.fillRect(0, 0, w, h);
        const n = 20,
          s = w / n;
        for (let i = 0; i < n; i++) {
          const cx = (i + 0.5) * s;
          x.save();
          x.beginPath();
          x.moveTo(cx - 27, h - 26);
          x.lineTo(cx - 27, 96);
          x.arc(cx, 96, 27, Math.PI, 0);
          x.lineTo(cx + 27, h - 26);
          x.closePath();
          const q = x.createLinearGradient(0, 60, 0, h);
          q.addColorStop(0, "#ffdc9a");
          q.addColorStop(1, "#c2591c");
          x.fillStyle = q;
          x.shadowColor = "#ff9a3a";
          x.shadowBlur = 26;
          x.fill();
          x.shadowBlur = 0;
          x.lineWidth = 6;
          x.strokeStyle = "#e9b45c";
          x.stroke();
          x.lineWidth = 3;
          x.beginPath();
          x.moveTo(cx, 70);
          x.lineTo(cx, h - 26);
          x.moveTo(cx - 27, 140);
          x.lineTo(cx + 27, 140);
          x.stroke();
          x.restore();
        }
      });
      winT.wrapS = THREE.RepeatWrapping;
      const up = add(new THREE.CylinderGeometry(RW, RW, 2.3, 80, 1, true), new THREE.MeshBasicMaterial({ map: winT, side: THREE.BackSide, color: 0xb8a8b0 }), 0, 5.72, 0);
      up.receiveShadow = false;
      /* أطواق تنشاف من الداخل بس (عشان ما تغطي على الكاميرا من برا) */
      const gb = gold.clone(),
        lb = new THREE.MeshBasicMaterial({ color: 0xffb050, toneMapped: false, side: THREE.BackSide });
      gb.side = THREE.BackSide;
      [[4.56, 0.24, gb, 0.07], [6.86, 0.16, gb, 0.05], [4.38, 0.05, lb, 0.12]].forEach(([y, h, m, q]) => (add(new THREE.CylinderGeometry(RW - q, RW - q - 0.03, h, 96, 1, true), m, 0, y, 0).receiveShadow = false));
      const dome = add(
        new THREE.SphereGeometry(RW + 0.02, 48, 16, 0, TAU, 0, Math.PI / 2),
        new THREE.MeshBasicMaterial({
          side: THREE.BackSide,
          map: tex(1024, 512, (x, w, h) => {
            const g = x.createLinearGradient(0, 0, 0, h);
            g.addColorStop(0, "#241a52");
            g.addColorStop(1, "#0d0820");
            x.fillStyle = g;
            x.fillRect(0, 0, w, h);
            for (let i = 0; i < 340; i++) {
              x.fillStyle = `rgba(255,${200 + Math.random() * 55 | 0},${150 + Math.random() * 100 | 0},${0.25 + Math.random() * 0.75})`;
              const r = Math.random() * 1.7 + 0.4;
              x.fillRect(Math.random() * w, Math.random() * h, r, r);
            }
            x.strokeStyle = "rgba(233,180,92,.55)";
            x.lineWidth = 4;
            for (let i = 0; i < 20; i++) (x.beginPath(), x.moveTo((i * w) / 20, 0), x.lineTo((i * w) / 20, h), x.stroke());
          }),
        }),
        0,
        6.85,
        0,
      );
      dome.scale.y = 0.42;
      dome.receiveShadow = false;
    }
    /* الثريا والتاج المعلّق: يلفون ببطء، وأسرع وقت الدوران */
    const lamp = new THREE.Group();
    lamp.position.y = 5.9;
    scene.add(lamp);
    const crown = new THREE.Group();
    crown.position.y = 5.05;
    scene.add(crown);
    {
      const kt = kit();
      [[2.6, 0.07], [1.5, 0.055]].forEach(([r, t], j) => {
        kt.put("gold", new THREE.TorusGeometry(r, t, 8, 64), 0, j * 0.45, 0, 0, [Math.PI / 2, 0, 0]);
        const n = j ? 10 : 20;
        for (let i = 0; i < n; i++) {
          const a = (i / n) * TAU;
          kt.put("gold", Cy(0.05, 0.03, 0.16, 8), Math.cos(a) * r, j * 0.45 + 0.1, Math.sin(a) * r);
          kt.put("lite", new THREE.SphereGeometry(0.075, 10, 8), Math.cos(a) * r, j * 0.45 + 0.24, Math.sin(a) * r, 0xffd28a, null, [1, 1.5, 1]);
        }
      });
      for (let i = 0; i < 5; i++) kt.put("gold", Cy(0.018, 0.018, 2.6, 6), Math.cos((i / 5) * TAU) * 1.3, 1.25, Math.sin((i / 5) * TAU) * 1.3, 0, [Math.sin((i / 5) * TAU) * 0.5, 0, -Math.cos((i / 5) * TAU) * 0.5]);
      kt.bake(lamp);
      const c = kit();
      c.put("gold", new THREE.CylinderGeometry(0.5, 0.44, 0.24, 28, 1, true), 0, 0, 0);
      c.put("gold", new THREE.TorusGeometry(0.45, 0.045, 8, 32), 0, -0.13, 0, 0, [Math.PI / 2, 0, 0]);
      for (let i = 0; i < 8; i++) {
        const a = (i / 8) * TAU,
          t = i % 2 ? 0.3 : 0.46;
        c.put("gold", new THREE.ConeGeometry(0.15, t, 4), Math.cos(a) * 0.5, 0.1 + t / 2, Math.sin(a) * 0.5, 0, [0, -a, 0], [0.45, 1, 1]);
        c.put("lite", new THREE.SphereGeometry(0.055, 10, 8), Math.cos(a) * 0.5, 0.14 + t, Math.sin(a) * 0.5, RC[i]);
      }
      c.bake(crown);
      crown.scale.setScalar(1.25);
      gold.side = THREE.DoubleSide;
    }
    /* غبار ذهبي يلمع بالهواء */
    const dustN = mob ? 60 : 150,
      dustG = new THREE.BufferGeometry();
    dustG.setAttribute("position", new THREE.Float32BufferAttribute(Array.from({ length: dustN }, () => ((r, a) => [Math.cos(a) * r, 0.3 + Math.random() * 5, Math.sin(a) * r])(Math.sqrt(Math.random()) * (R - 0.3), Math.random() * TAU)).flat(), 3));
    const softT = tex(64, 64, (x) => {
      const g = x.createRadialGradient(32, 32, 0, 32, 32, 32);
      g.addColorStop(0, "#fff");
      g.addColorStop(0.35, "rgba(255,255,255,.45)");
      g.addColorStop(1, "rgba(255,255,255,0)");
      x.fillStyle = g;
      x.fillRect(0, 0, 64, 64);
    });
    const dust = new THREE.Points(dustG, new THREE.PointsMaterial({ map: softT, color: 0xffcf8a, size: 0.07, transparent: true, opacity: 0.75, depthWrite: false, blending: THREE.AdditiveBlending, toneMapped: false }));
    scene.add(dust);

    /* ---- الغرف العشر ---- */
    /* بقعة ضوء تطلع من الباب على الأرض */
    const spillT = tex(128, 256, (x) => {
      const im = x.createImageData(128, 256);
      for (let y = 0; y < 256; y++)
        for (let i = 0; i < 128; i++) {
          const v = y / 255,
            w = 0.3 + v * 0.2,
            u = Math.abs(i / 127 - 0.5),
            a = Math.pow(1 - v, 1.5) * (1 - Math.min(1, Math.max(0, (u - w + 0.16) / 0.16)));
          im.data.set([255, 255, 255, a * 255], (y * 128 + i) * 4);
        }
      x.putImageData(im, 0, 0);
    });
    const doors = [],
      lowG = [],
      hoods = [],
      flames = [],
      cuts = [];
    for (let i = 0; i < ND; i++) {
      const near = Math.cos(SIM.ang(i)) < -0.05,
        rc = RC[i],
        deep = col(rc).lerp(INK, 0.5),
        dark = col(rc).lerp(INK, 0.76);
      const g = new THREE.Group();
      g.rotation.y = -SIM.ang(i);
      scene.add(g);
      /* محليًا: الباب على z = -R والغرفة وراه */
      const zc = -R - D / 2,
        front = new THREE.Group(),
        back = new THREE.Group();
      const sides = new THREE.Group();
      g.add(front, back, sides);
      {
        /* الجوانب والأرضية: ثابتة */
        const kt = kit();
        [-1, 1].forEach((s) => {
          kt.put("paint", Bx(0.16, 1.25, D), s * (W + 0.08), 0.625, zc, deep);
          kt.put("gold", Bx(0.2, 0.06, D), s * (W + 0.08), 1.27, zc);
          kt.put("lite", Bx(0.02, 0.05, D - 0.3), s * (W - 0.012), 0.1, zc, rc);
          for (let q = 0; q < 3; q++) kt.put("paint", Bx(0.03, 0.72, 0.5), s * (W - 0.005), 0.66, -R - 0.42 - q * 0.72, dark);
        });
        /* قاعدة زر القفل */
        const bz = -R - D + 0.24;
        kt.put("gold", Cy(0.11, 0.19, 0.95, 14), 0, 0.475, bz);
        kt.put("gold", Cy(0.3, 0.26, 0.1, 24), 0, 0.97, bz);
        kt.bake(sides, true);
        /* الجدار الخلفي: حنية مضيئة بلون الغرفة */
        const kb = kit(),
          zb = -R - D - 0.08;
        kb.put("paint", Bx(W * 2 + 0.32, 3.6, 0.16), 0, 1.8, zb, deep);
        kb.put("gold", Bx(W * 2 + 0.36, 0.1, 0.24), 0, 3.6, zb);
        [-1, 1].forEach((s) => kb.put("gold", Bx(0.07, 3.5, 0.08), s * (W - 0.12), 1.75, zb + 0.1));
        kb.put("paint", new THREE.ExtrudeGeometry(archShape(0.74, 1.6, 0.6), { depth: 0.04, bevelEnabled: false, curveSegments: 18 }), 0, 0.35, zb + 0.07, dark);
        kb.put("lite", new THREE.TorusGeometry(0.76, 0.03, 6, 30, Math.PI), 0, 1.95, zb + 0.11, rc, null, [1, 0.8, 1]);
        [-1, 1].forEach((s) => kb.put("lite", Bx(0.06, 1.6, 0.04), s * 0.76, 1.15, zb + 0.11, rc));
        kb.bake(back, false);
      }
      const flM = std(col(rc).multiplyScalar(0.5), { roughness: 0.3, metalness: 0.15, emissive: col(rc).multiplyScalar(0.18) });
      const fl = add(new THREE.PlaneGeometry(W * 2, D), flM, 0, 0.004, zc, g);
      fl.rotation.x = -Math.PI / 2;
      let sill;
      const neon = new THREE.MeshBasicMaterial({ color: rc, toneMapped: false });
      neon.userData.raw = 1;
      {
        /* الواجهة: أكتاف وقوس ذهبي وعتبة عالية تحمل الشاشة */
        const kf = kit(),
          z = -R;
        [-1, 1].forEach((s) => {
          kf.put("paint", Bx(W - DW + 0.12, 2.5, 0.34), (s * (W + DW + 0.12)) / 2, 1.25, z - 0.03, deep);
          kf.put("gold", Cy(0.085, 0.1, 1.86, 14), s * (DW + 0.05), 0.93, z + 0.2);
          kf.put("gold", Bx(0.3, 0.12, 0.3), s * (DW + 0.05), 1.9, z + 0.2);
          kf.put("gold", Bx(0.32, 0.14, 0.32), s * (DW + 0.05), 0.07, z + 0.2);
          kf.put("paint", Bx(0.2, 1.3, 0.04), s * (W - 0.03), 1.15, z + 0.155, dark);
        });
        /* حشوة فوق القوس */
        const sp = new THREE.Shape();
        sp.moveTo(-W - 0.1, 1.9);
        sp.lineTo(-W - 0.1, 2.62);
        sp.lineTo(W + 0.1, 2.62);
        sp.lineTo(W + 0.1, 1.9);
        sp.lineTo(DW, 1.9);
        sp.absellipse(0, 1.9, DW, 0.52, 0, Math.PI, false);
        kf.put("paint", new THREE.ExtrudeGeometry(sp, { depth: 0.3, bevelEnabled: false, curveSegments: 20 }), 0, 0, z - 0.18, deep);
        kf.put("gold", new THREE.TorusGeometry(DW + 0.07, 0.07, 10, 36, Math.PI), 0, 1.94, z + 0.17, 0, null, [1, 0.55, 1]);
        kf.put("paint", Bx(W * 2 + 0.2, 1.86, 0.26), 0, 3.55, z - 0.05, col(rc).lerp(INK, 0.66));
        kf.put("gold", Bx(W * 2 + 0.24, 0.1, 0.42), 0, 2.64, z);
        kf.bake(front, true);
        [-1, 1].forEach((s) => add(Bx(0.05, 1.88, 0.05), neon, s * (DW - 0.05), 0.94, z + 0.17, front));
        const ar = add(new THREE.TorusGeometry(DW - 0.05, 0.028, 8, 36, Math.PI), neon, 0, 1.9, z + 0.17, front);
        ar.scale.y = 0.53;
        sill = add(Bx(DW * 2, 0.02, 0.1), neon, 0, 0.012, z + 0.1, g);
      }
      const plug = new THREE.Group();
      plug.visible = false;
      g.add(plug);
      {
        const kt = kit(),
          z = -R - 0.12;
        kt.put("paint", Bx(W * 2 + 0.5, 4.55, 0.3), 0, 2.27, z - 0.06, 0x1d1838);
        kt.put("paint", Bx(W * 2 - 0.3, 3.1, 0.05), 0, 2.35, z + 0.1, 0x2a2350);
        [-1, 1].forEach((s) => kt.put("gold", Bx(0.035, 3.16, 0.05), s * (W - 0.13), 2.35, z + 0.12));
        [0.78, 3.92].forEach((y) => kt.put("gold", Bx(W * 2 - 0.23, 0.035, 0.05), 0, y, z + 0.12));
        kt.put("gold", Bx(W * 2 + 0.3, 0.12, 0.36), 0, 0.06, z);
        kt.bake(plug, true);
        lowG.push([plug, near]);
      }
      const spill = add(new THREE.PlaneGeometry(2.9, 3.1), new THREE.MeshBasicMaterial({ map: spillT, color: rc, transparent: true, opacity: 0, depthWrite: false, blending: THREE.AdditiveBlending, toneMapped: false }), 0, 0.02, -R + 1.55, g);
      spill.rotation.x = -Math.PI / 2;
      spill.rotation.z = Math.PI;
      spill.material.userData.raw = 1;
      /* البوابة: تنسحب لفوق ورا العتبة، وتنزل بقوة وقت القفل */
      const gate = new THREE.Group();
      gate.position.set(0, 0, -R - 0.1);
      g.add(gate);
      {
        const kt = kit(),
          leaf = col(rc).lerp(INK, 0.28);
        kt.put("paint", new THREE.ExtrudeGeometry(archShape(DW + 0.02, 1.86, 0.5), { depth: 0.08, bevelEnabled: false, curveSegments: 20 }), 0, 0, -0.04, leaf);
        [-1, 1].forEach((s) => {
          kt.put("paint", Bx(0.62, 0.78, 0.05), s * 0.5, 0.55, 0.055, deep);
          kt.put("paint", Bx(0.62, 0.72, 0.05), s * 0.5, 1.42, 0.055, deep);
          kt.put("gold", Bx(0.05, 0.42, 0.09), s * 0.1, 1.0, 0.08);
          kt.put("paint", Bx(0.62, 0.78, 0.05), s * 0.5, 0.55, -0.055, deep);
          kt.put("paint", Bx(0.62, 0.72, 0.05), s * 0.5, 1.42, -0.055, deep);
        });
        kt.put("gold", Bx(0.035, 2.3, 0.03), 0, 1.16, 0.055);
        kt.put("gold", Bx(DW * 2, 0.08, 0.13), 0, 0.05, 0.01);
        kt.put("gold", Bx(DW * 2, 0.05, 0.16), 0, 0.99, 0);
        kt.put("gold", Bx(0.035, 2.3, 0.03), 0, 1.16, -0.055);
        kt.put("lite", new THREE.TorusGeometry(DW - 0.05, 0.02, 6, 30, Math.PI), 0, 1.86, -0.05, rc, null, [1, 0.5, 1]);
        [-0.7, -0.35, 0.35, 0.7].forEach((q) => kt.put("gold", new THREE.SphereGeometry(0.035, 8, 6), q, 0.99, 0.09));
        kt.bake(gate, true);
      }
      /* العمود الفاصل بمشعل */
      const pa = SIM.ang(i) + Math.PI / ND,
        pg = new THREE.Group();
      pg.rotation.y = -pa;
      scene.add(pg);
      {
        const kt = kit(),
          z = -R - 0.12;
        kt.put("paint", Bx(1.5, 4.55, 0.5), 0, 2.27, z - 0.32, 0x1d1838);
        kt.put("paint", Bx(0.9, 3.1, 0.05), 0, 2.35, z - 0.06, 0x2a2350);
        [-1, 1].forEach((s) => kt.put("gold", Bx(0.035, 3.16, 0.05), s * 0.47, 2.35, z - 0.04));
        [0.78, 3.92].forEach((y) => kt.put("gold", Bx(0.97, 0.035, 0.05), 0, y, z - 0.04));
        kt.put("gold", Bx(0.74, 0.3, 0.6), 0, 0.15, z + 0.14);
        kt.put("paint", Cy(0.21, 0.25, 3.7, 10), 0, 2.1, z + 0.14, 0x3a3070);
        [0.38, 3.86].forEach((y) => kt.put("gold", Cy(0.3, 0.3, 0.12, 20), 0, y, z + 0.14));
        kt.put("gold", Cy(0.4, 0.24, 0.42, 10), 0, 4.16, z + 0.14);
        /* الشعلة */
        kt.put("gold", Cy(0.15, 0.05, 0.24, 12), 0, 2.32, z + 0.5);
        kt.put("gold", Bx(0.05, 0.05, 0.34), 0, 2.24, z + 0.32);
        kt.bake(pg, true);
        const fm = new THREE.SpriteMaterial({ map: softT, color: 0xffa040, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, toneMapped: false }),
          halo = new THREE.Sprite(fm);
        fm.userData.raw = 1;
        halo.position.set(0, 2.62, z + 0.52);
        pg.add(halo);
        const core = new THREE.Mesh(new THREE.ConeGeometry(0.085, 0.36, 10), new THREE.MeshBasicMaterial({ color: 0xffd98a, toneMapped: false }));
        core.position.set(0, 2.6, z + 0.5);
        pg.add(core);
        flames.push([halo, core, i * 1.7, fm]);
      }
      cuts.push([pa, pg]);
      lowG.push([pg, Math.cos(pa) < -0.05], [back, near], [front, near]);
      /* شاشة العدد فوق الباب */
      const cv = document.createElement("canvas");
      cv.width = 384;
      cv.height = 208;
      const nt = new THREE.CanvasTexture(cv);
      nt.colorSpace = THREE.SRGBColorSpace;
      nt.anisotropy = 8;
      const sign = new THREE.Group();
      {
        const kt = kit();
        kt.put("gold", Bx(2.46, 1.38, 0.12), 0, 0, -0.08);
        kt.put("paint", Bx(2.32, 1.24, 0.14), 0, 0, -0.06, 0x07050f);
        kt.bake(sign, false);
      }
      const scr = new THREE.MeshBasicMaterial({ map: nt, toneMapped: false });
      scr.userData.raw = 1;
      const face = new THREE.Mesh(new THREE.PlaneGeometry(2.26, 1.22), scr);
      face.position.z = 0.02;
      sign.add(face);
      sign.position.set(0, 3.36, -R + 0.24);
      sign.rotation.x = 0.1;
      front.add(sign);
      /* رقم الغرفة على الأرض قدام الباب */
      const nc = document.createElement("canvas");
      nc.width = nc.height = 128;
      const nft = new THREE.CanvasTexture(nc);
      nft.colorSpace = THREE.SRGBColorSpace;
      nft.anisotropy = 8;
      const fnum = add(new THREE.PlaneGeometry(1.25, 1.25), new THREE.MeshBasicMaterial({ map: nft, transparent: true, depthWrite: false, toneMapped: false }), 0, 0.024, -R + 1.0, g);
      fnum.rotation.x = -Math.PI / 2;
      fnum.material.userData.raw = 1;
      /* زر القفل */
      const btnM = std(0xff2d2d, { roughness: 0.25, emissive: 0x8a0808 }),
        btn = add(new THREE.SphereGeometry(0.22, 24, 12, 0, TAU, 0, Math.PI / 2), btnM, 0, 1.02, -R - D + 0.24, g);
      btn.castShadow = true;
      doors.push({ flM, neon, gate, sign, cv, nt, nc, nft, fk: "", key: "", y: 0, shutT: 9, wasShut: false, st: "", near, rc, btn, btnM, spill: spill.material, front, back, sides, fl, sill, plug, fnum, off: false, a: SIM.ang(i), mine: 0, sp: 0 });
    }
    const person = (x, cx, cy, s, c, full) => {
      x.fillStyle = x.strokeStyle = c;
      x.lineWidth = 3;
      x.globalAlpha = full ? 1 : 0.26;
      x.beginPath();
      x.arc(cx, cy - s * 0.52, s * 0.26, 0, TAU);
      x.fill();
      x.beginPath();
      x.roundRect(cx - s * 0.33, cy - s * 0.18, s * 0.66, s * 0.74, [s * 0.32, s * 0.32, s * 0.08, s * 0.08]);
      x.fill();
      x.globalAlpha = 1;
    };
    /* الشاشة: العدد المطلوب كبير، وتحته أشخاص يتعبّون مع اللي داخل */
    function label(d, s, i, t) {
      const roll = s.st === "idle" && s.spin,
        key = roll ? "r" + Math.floor(t * 7 + i * 0.37) : s.num + s.st + s.cnt + s.shut;
      if (d.key === key) return;
      d.key = key;
      const x = d.cv.getContext("2d"),
        need = +s.num,
        dim = s.st === "closed" || s.st === "lose",
        win = s.st === "win",
        num = roll ? String(1 + ((Math.floor(t * 7 + i * 0.37) * 7 + i * 3) % 5)) : String(s.num);
      const g = x.createLinearGradient(0, 0, 0, 208);
      g.addColorStop(0, win ? "#0c6a32" : s.st === "lose" ? "#5a0d18" : d.rc + "");
      g.addColorStop(1, win ? "#04250f" : s.st === "lose" ? "#1a0308" : "#0a0716");
      x.fillStyle = "#0a0716";
      x.fillRect(0, 0, 384, 208);
      x.globalAlpha = dim && !win && s.st !== "lose" ? 0.18 : 0.62;
      x.fillStyle = g;
      x.fillRect(0, 0, 384, 208);
      x.globalAlpha = 1;
      x.textAlign = "center";
      x.textBaseline = "middle";
      x.fillStyle = s.st === "closed" ? "#6d6684" : roll ? "#ffe9b8" : "#fff";
      x.font = "900 " + (s.cnt >= 0 ? 138 : 158) + "px Tajawal,sans-serif";
      x.shadowColor = win ? "#4dff8f" : d.rc;
      x.shadowBlur = 24;
      x.fillText(num, 192, s.cnt >= 0 ? 76 : 112);
      x.shadowBlur = 0;
      if (s.cnt >= 0) {
        const ok = s.cnt === need,
          c = win || ok ? "#5dff9a" : s.cnt > need ? "#ff6b78" : "#ffffff",
          n = Math.max(need, Math.min(s.cnt, 7)),
          w = Math.min(50, 330 / n);
        for (let k = 0; k < n; k++) person(x, 192 + ((n - 1) / 2 - k) * w, 172, 46, k >= need ? "#ff6b78" : c, k < s.cnt);
        if (s.shut || win || s.st === "lose") {
          x.font = "56px sans-serif";
          x.fillText(win ? "✅" : s.st === "lose" ? "❌" : "🔒", 58, 74);
        }
      }
      d.nt.needsUpdate = true;
      const fk = roll || s.st === "idle" || s.st === "closed" ? "" : num + s.st;
      if (d.fk !== fk) {
        d.fk = fk;
        const y = d.nc.getContext("2d");
        y.clearRect(0, 0, 128, 128);
        if (fk) {
          y.textAlign = "center";
          y.textBaseline = "middle";
          y.font = "900 118px Tajawal,sans-serif";
          y.lineWidth = 10;
          y.strokeStyle = "rgba(6,4,14,.75)";
          y.fillStyle = win ? "#5dff9a" : s.st === "lose" ? "#ff6b78" : "#fff";
          y.strokeText(num, 64, 74);
          y.fillText(num, 64, 74);
        }
        d.nft.needsUpdate = true;
      }
      d.btnM.color.set(s.shut ? 0x22c55e : 0xff2d2d);
      d.btnM.emissive.set(s.shut ? 0x0a7a30 : 0x8a0808);
      d.btn.scale.y = s.shut ? 0.4 : 1;
      d.flM.emissive.set(win ? "#1fd968" : s.st === "lose" ? "#ff2a3a" : d.rc).multiplyScalar(s.st === "closed" ? 0.03 : 0.22);
    }

    /* ---- الشخصيات ---- */
    const CH = window.TFM_CHAR,
      ents = new Map();
    K.tune(scene);
    lite.color.setScalar(K.post ? 1.75 : 1);
    /* لوحة الاسم فوق اللاعب */
    const tag = (nm, c, me) => {
      const s = new THREE.Sprite(
        new THREE.SpriteMaterial({
          map: tex(320, 104, (x) => {
            x.font = "900 44px Tajawal,sans-serif";
            const t = me ? "أنت" : String(nm || "").slice(0, 10),
              w = Math.min(300, Math.max(90, x.measureText(t).width + 46));
            x.fillStyle = "rgba(9,6,20,.86)";
            x.strokeStyle = c;
            x.lineWidth = 6;
            x.beginPath();
            x.roundRect(160 - w / 2, 6, w, 64, 32);
            x.fill();
            x.stroke();
            x.beginPath();
            x.moveTo(144, 72);
            x.lineTo(176, 72);
            x.lineTo(160, 96);
            x.fillStyle = c;
            x.fill();
            x.fillStyle = "#fff";
            x.textAlign = "center";
            x.textBaseline = "middle";
            x.fillText(t, 160, 42, 280);
          }),
          depthTest: false,
          toneMapped: false,
        }),
      );
      s.renderOrder = 15;
      return s;
    };
    const icon = (e) => new THREE.SpriteMaterial({ map: tex(64, 64, (x) => ((x.font = "46px sans-serif"), (x.textAlign = "center"), (x.textBaseline = "middle"), x.fillText(e, 32, 36))), depthTest: false, toneMapped: false });
    const okI = icon("✅"),
      noI = icon("❌");
    function ent(p) {
      let e = ents.get(p.id);
      if (e) return e;
      const c = CH.build(THREE, { col: p.col, ring: p.col, rr: 0.36, boxing: 0 });
      if (p.human) K.hero(c);
      else c.root.traverse((o) => (o.castShadow = false));
      const s = p.human ? 1.45 : 1.22;
      c.root.scale.setScalar(s);
      if (!p.human) c.ring.material.visible = false;
      scene.add(c.root);
      const mk = p.human ? tag(p.nm, p.col, p.me) : null;
      if (mk) mk.scale.set(1.3, 0.42, 1).multiplyScalar(p.me ? 0.62 : 0.95), scene.add(mk);
      const ri = new THREE.Sprite(okI);
      ri.renderOrder = 16;
      ri.visible = false;
      scene.add(ri);
      e = { c, s, mk, ri, x: p.x, z: p.z, h: Math.atan2(-p.x, -p.z), sp: 0 };
      ents.set(p.id, e);
      return e;
    }
    const lerpA = (a, b, k) => a + (((((b - a + Math.PI) % TAU) + TAU) % TAU) - Math.PI) * k;
    function drawP(p, dt, t) {
      const e = ent(p),
        c = e.c;
      const far = Math.hypot(p.x - e.x, p.z - e.z) > 3.5;
      const k = p.me || far ? 1 : 1 - Math.exp(-dt * (p.sm ? 32 : 16));
      const nx = e.x + (p.x - e.x) * k,
        nz = e.z + (p.z - e.z) * k;
      const v = far ? 0 : Math.hypot(nx - e.x, nz - e.z) / Math.max(dt, 1e-3);
      e.x = nx;
      e.z = nz;
      e.sp += (Math.min(5, v) - e.sp) * Math.min(1, dt * 12);
      if (p.h != null) e.h = lerpA(e.h, p.h, 1 - Math.exp(-dt * 14));
      /* الدفعة: ميلان للأمام للدافع، ولورا للمدفوع */
      const hit = p.ht >= 0 && p.ht < 0.6 ? Math.sin((p.ht / 0.6) * Math.PI) : 0;
      if (p.ht >= 0 && p.ht < 0.2) {
        if (!e.hz) {
          e.hz = 1;
          K.wave(e.x, e.z, 0xffffff, 1.3);
          K.pow(e.x, 1.15, e.z, 0.7);
          if (!RM && p.me) K.shake(0.16);
        }
      } else e.hz = 0;
      if (p.gh != null) e.h = lerpA(e.h, p.gh, 1 - Math.exp(-dt * 26));
      if (hit) e.h = Math.atan2(-p.hx, -p.hz);
      const jump = p.v > 0 ? Math.abs(Math.sin(t * 6 + e.x)) * 0.35 : 0;
      c.root.position.set(e.x + Math.sin(e.h) * (e.lun || 0) * 0.8, jump + hit * 0.25, e.z + Math.cos(e.h) * (e.lun || 0) * 0.8);
      c.root.rotation.set(-hit * 0.75 + (p.v < 0 ? 0.3 : 0), e.h, 0, "YXZ");
      const ov = K.act(e, { p, air: false, ju: 0, pn: p.pn, ht: -1 });
      K.contact(e, p, e.x, 0, e.z, e.h, e.s, dt);
      CH.drive(THREE, c, { v: e.sp / e.s, ov, hit: hit * 0.3, win: p.v > 0 }, dt);
      c.arms.forEach((a) => a.hand.scale.setScalar(e.gl || 1));
      if (e.mk) e.mk.position.set(e.x, 2.45 + jump + (p.me ? Math.sin(t * 5) * 0.05 : 0), e.z), (e.mk.visible = !p.quiet);
      e.ri.visible = !!p.v && (p.human || p.v < 0);
      if (e.ri.visible) {
        e.ri.material = p.v > 0 ? okI : noI;
        e.ri.position.set(e.x, (p.human ? 3 : 2) + jump, e.z);
        e.ri.scale.setScalar(p.human ? 0.38 : 0.34);
      }
    }

    /* ---- الكاميرا: خلف اللاعب، ولقطة افتتاحية تلف القاعة، والمتفرج من فوق ---- */
    let CW = 0,
      CHh = 0,
      fp = null,
      cd = null,
      cine = 0;
    const look = new THREE.Vector3();
    function setup(mode) {
      const w = canvas.clientWidth || 300,
        h = canvas.clientHeight || 200;
      if (w === CW && h === CHh && mode === fp) return;
      CW = w;
      CHh = h;
      fp = mode;
      K.resize(w, h);
      const asp = w / h,
        tall = asp < 1;
      camera.aspect = asp;
      camera.fov = mode === "me" ? (tall ? 68 : 58) : mode === "in" ? (tall ? 74 : 52) : 40;
      camera.near = 0.3;
      camera.updateProjectionMatrix();
      const top = mode === "top";
      lowG.forEach(([g, near]) => (g.scale.y = top && near ? 0.34 : 1));
      lamp.visible = crown.visible = !top;
      if (top) {
        const el = ((tall ? 58 : 44) * Math.PI) / 180,
          q = new THREE.Vector3(),
          pts = [];
        for (let i = 0; i < 24; i++) {
          const a = (i / 24) * TAU,
            r = R + D;
          pts.push(new THREE.Vector3(Math.sin(a) * r, 0.2, -Math.cos(a) * r), new THREE.Vector3(Math.sin(a) * R, Math.cos(a) > 0 ? 4 : 1.4, -Math.cos(a) * R));
        }
        look.set(0, 0.5, -0.5);
        for (let d = 10; d < 110; d += 0.4) {
          camera.position.set(0, look.y + Math.sin(el) * d, look.z + Math.cos(el) * d);
          camera.lookAt(look);
          camera.updateMatrixWorld();
          if (pts.every((p) => (q.copy(p).project(camera), Math.abs(q.x) < 0.99 && q.y < 0.92 && q.y > -0.96))) break;
        }
      }
    }
    function aimCam(me, dt, t) {
      if (fp === "in") {
        /* الافتتاحية: لفة منخفضة حول القاعة */
        cine += dt;
        const a = 0.6 + cine * 0.42,
          r = 5.6 - Math.min(1, cine / 5) * 1.2;
        camera.position.set(Math.cos(a) * r, 2.7 - Math.min(1, cine / 5) * 0.5, Math.sin(a) * r);
        camera.lookAt(-Math.cos(a) * 4.5, 2.15, -Math.sin(a) * 4.5);
        cd = null;
        return;
      }
      if (fp === "top" || !me) return;
      const tall = camera.aspect < 1,
        fx = Math.sin(me.yaw),
        fz = Math.cos(me.yaw),
        room = SIM.roomOf(me.x, me.z);
      let back = room >= 0 ? 3.4 : tall ? 5.6 : 5.1,
        up = room >= 0 ? 5 : tall ? 3.9 : 3.05;
      if (!cd) cd = { back, up, x: me.x, z: me.z };
      const k = 1 - Math.exp(-dt * 7);
      cd.back += (back - cd.back) * k;
      cd.up += (up - cd.up) * k;
      cd.x += (me.x - cd.x) * Math.min(1, dt * 18);
      cd.z += (me.z - cd.z) * Math.min(1, dt * 18);
      cd.ly = cd.ly == null ? 1.8 : cd.ly + ((room >= 0 ? 0.6 : tall ? 1.7 : 1.4) - cd.ly) * k;
      camera.position.set(cd.x - fx * cd.back, cd.up, cd.z - fz * cd.back);
      cd.la = cd.la == null ? 2.4 : cd.la + ((room >= 0 ? 0.35 : 2.4) - cd.la) * k;
      camera.lookAt(cd.x + fx * cd.la, cd.ly, cd.z + fz * cd.la);
    }
    /* الكاميرا تعدّي الجدار بحرية: الغرف اللي بينها وبين اللاعب تنفتح، وغرفتك واجهتها تختفي */
    const off = (a, b) => Math.abs(((((a - b + Math.PI) % TAU) + TAU) % TAU) - Math.PI);
    function seeThrough(me) {
      const on = me && fp === "me",
        room = on ? SIM.roomOf(me.x, me.z) : -1,
        cr = Math.hypot(camera.position.x, camera.position.z),
        ca = Math.atan2(camera.position.x, -camera.position.z),
        outN = on && cr > R - 0.7,
        lim = cr > R + 1.5 ? 1.0 : 0.72;
      doors.forEach((d, i) => {
        const cut = outN && off(d.a, ca) < lim,
          m = cut ? 2 : i === room ? 1 : 0;
        if (d.mine === m) return;
        d.mine = m;
              });
      /* الغرفة اللي مو بهالجولة: جدار مصمت بدون باب ولا رقم */
      doors.forEach((d) => {
        d.front.visible = d.back.visible = !d.mine && !d.off;
        d.plug.visible = d.off && d.mine !== 2;
        d.sides.visible = d.fl.visible = d.btn.visible = d.fnum.visible = !d.off;
        if (d.off) d.gate.visible = d.sill.visible = false;
        else d.sill.visible = true;
      });
      doors.forEach((d) => d.mine === 2 && !(room >= 0 && doors[room] === d) && (d.gate.visible = false));
      cuts.forEach(([a, o]) => (o.visible = !(outN && off(a, ca) < lim)));
    }
    const tc = new THREE.Color(),
      gk = K.post ? 2.1 : 1;
    function update(s) {
      const dt = s.dt,
        t = performance.now() / 1000;
      const me = s.P.find((p) => p.me);
      setup(s.intro ? "in" : me ? "me" : "top");
      const spd = s.spin && !RM ? 2.6 : 0.25;
      disc.rotation.z -= dt * spd;
      lamp.rotation.y += dt * spd * 0.35;
      crown.rotation.y -= dt * (0.6 + spd * 0.7);
      crown.position.y = 5.05 + Math.sin(t * 1.3) * 0.08;
      dust.rotation.y += dt * 0.03;
      warm.color.setHex(s.warn ? (Math.sin(t * 16) > 0 ? 0xff2a2a : 0xff7a3a) : 0xffb45e);
      warm.intensity += ((s.warn ? 60 : 26) - warm.intensity) * Math.min(1, dt * 6);
      floorM.emissiveIntensity = s.spin && !RM ? 1.05 + Math.sin(t * 9) * 0.35 : 0.9;
      flames.forEach(([h, c, o, m]) => {
        const f = 1 + Math.sin(t * 11 + o) * 0.12 + Math.sin(t * 23 + o * 2) * 0.08;
        h.scale.setScalar(1.15 * f);
        c.scale.set(1, f * 1.1, 1);
        m.color.setHex(s.warn ? 0xff4030 : 0xffa040);
      });
      s.doors.forEach((q, i) => {
        const d = doors[i];
        q.spin = s.spin;
        label(d, q, i, t);
        d.off = q.st === "closed";
        /* نزول البوابة: سقطة سريعة ثم هزة وغبار */
        const [wx, wz] = SIM.toWorld(i, 0, R - 0.15);
        if (q.open) (d.y += (2.08 - d.y) * Math.min(1, dt * 8)), (d.vy = 0);
        else if (d.y > 0) {
          d.vy = (d.vy || 0) + dt * 34;
          d.y -= d.vy * dt;
          if (d.y <= 0) {
            d.y = 0;
            for (let z = 0; z < 7; z++) K.cloud(wx + (Math.random() - 0.5) * 1.6, 0.1, wz + (Math.random() - 0.5) * 0.5, -wx * 0.12, 0.35, -wz * 0.12, 0.35, 0.7, { a: 0.28, b: 1.2 });
            K.wave(wx, wz, "#ffd76a", 1.1);
            if (me && Math.hypot(me.x - wx, me.z - wz) < 3) K.shake(0.09);
          }
        }
        d.gate.position.y = d.y;
        d.gate.visible = !(d.mine && d.y > 1.9);
        /* نيون الباب: ملاحقة وقت الدوران، ونبض للغرفة المفتوحة، وأخضر/أحمر وقت النتيجة */
        const need = +q.num,
          full = q.cnt === need;
        let p = q.st === "closed" ? 0.12 : 0.85;
        if (s.spin && !RM) {
          const f = (((t * 9 - i) % ND) + ND) % ND;
          p = 0.3 + Math.max(0, 1 - f / 3.2) * 1.5;
        } else if (q.open) p = 0.95 + Math.sin(t * 4 + i) * 0.2;
        tc.set(q.st === "win" || (q.shut && full) ? "#3dff86" : q.st === "lose" ? "#ff3044" : q.shut ? "#ffffff" : d.rc);
        d.neon.color.copy(tc).multiplyScalar(p * gk);
        d.sp += ((q.open ? 0.34 : q.st === "win" ? 0.7 : q.st === "lose" ? 0.35 : q.shut && full ? 0.4 : 0.1) - d.sp) * Math.min(1, dt * 5);
        /* ضوء الأرض دافي بلون واحد؛ يصير أخضر أو أحمر وقت النتيجة بس */
        d.spill.color.set(q.st === "win" || (q.shut && full) ? "#3dff86" : q.st === "lose" ? "#ff3044" : "#ffdcae");
        d.spill.opacity = d.sp;
        if (d.st !== q.st) {
          if (q.st === "open") K.wave(wx, wz, "#ffd76a", 1.5);
          if (q.st === "win" && !RM) {
            const [rx, rz] = SIM.toWorld(i, 0, R + D / 2);
            for (let z = 0; z < (mob ? 14 : 26); z++) {
              const c = tc.set(z % 3 ? d.rc : "#ffd76a");
              K.spark(rx + (Math.random() - 0.5) * 2, 1.6, rz + (Math.random() - 0.5) * 1.4, (Math.random() - 0.5) * 3, 3 + Math.random() * 3.5, (Math.random() - 0.5) * 3, 0.9 + Math.random() * 0.6, c.r, c.g, c.b);
            }
          }
          d.st = q.st;
        }
      });
      const ids = new Set();
      s.P.forEach((p) => {
        ids.add(p.id);
        p.quiet = s.intro;
        drawP(p, dt, t);
      });
      ents.forEach((e, id) => {
        if (ids.has(id)) return;
        scene.remove(e.c.root, e.ri);
        if (e.mk) scene.remove(e.mk);
        ents.delete(id);
      });
      aimCam(me, dt, t);
      seeThrough(me);
      window.TFM_SHOVE && window.TFM_SHOVE.draw(THREE, scene, (id) => ((ents.get(id) || {}).c || {}).root);
      K.frame(dt);
    }
    return {
      update,
      renderer,
      camera,
      scene,
      K,
      dispose() {
        K.dispose();
        scene.traverse((o) => {
          o.geometry && o.geometry.dispose();
          [].concat(o.material || []).forEach((m) => (m.map && m.map.dispose(), m.emissiveMap && m.emissiveMap.dispose(), m.dispose()));
        });
        renderer.dispose();
        try {
          renderer.forceContextLoss();
        } catch (e) {}
      },
    };
  }
  window.MNG3D = { create };
})();
