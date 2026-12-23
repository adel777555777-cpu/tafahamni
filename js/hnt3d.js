/* صائد المتخفّين — المشهد ثلاثي الأبعاد (Three.js r158)
   • مدينة ليلية كرتونية: ساحة مركزية بنافورة، نخيل، أكشاك، مقاعد، أحواض نباتات، صناديق، ومباني بنوافذ مضيئة.
   • الحشد: كل الشخصيات (الآلية والحقيقية) نفس المجسم بالضبط، مرسومة بـ InstancedMesh (6 أجزاء = 6 أوامر رسم بس
     مهما كان العدد). لكل شخصية هيكل: حوض ← رجلين، جذع ← راس + ذراعين، وحركات: وقوف وتنفس، مشي/جري بخطوات
     مربوطة بالمسافة (بدون انزلاق)، التفات، تلفّت، التقاط، سقوط عند الإصابة.
   • الكاميرات: «tp» خلف المتخفّي، «snp» القناص من السطح بسلاح ظاهر وسكوب بتقريب متدرج x1–x8، «ov» مشاهدة عامة. */
(function () {
  "use strict";
  const TAU = Math.PI * 2;
  const SNP_POS = [14.45, 11.7, 14.45]; /* مكان القناص فوق البرج الجنوبي الشرقي */
  function rng(s) {
    return () => {
      s |= 0;
      s = (s + 0x6d2b79f5) | 0;
      let t = Math.imul(s ^ (s >>> 15), 1 | s);
      t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
  }
  function create(THREE, canvas, opt) {
    const SIM = opt.sim;
    let mode = opt.mode || "ov";
    const mob = matchMedia("(pointer:coarse)").matches || Math.min(screen.width, screen.height) < 700;
    const renderer = new THREE.WebGLRenderer({ canvas, antialias: !mob, powerPreference: "high-performance" });
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, mob ? 1.4 : 1.75));
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.3;
    renderer.shadowMap.enabled = true;
    renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    const scene = new THREE.Scene();
    const camera = new THREE.PerspectiveCamera(58, 1, 0.1, 160);
    const V3 = (x, y, z) => new THREE.Vector3(x, y, z);

    /* ---------------- خامات مرسومة بالكود ---------------- */
    const ctex = (w, h, fn, rep) => {
      const c = document.createElement("canvas");
      c.width = w;
      c.height = h;
      fn(c.getContext("2d"), w, h);
      const t = new THREE.CanvasTexture(c);
      t.colorSpace = THREE.SRGBColorSpace;
      if (rep) {
        t.wrapS = t.wrapT = THREE.RepeatWrapping;
        t.repeat.set(rep[0], rep[1]);
      }
      t.anisotropy = 4;
      return t;
    };
    {
      /* سماء ليلية بنفسجية */
      scene.background = ctex(8, 512, (x, w, h) => {
        const g = x.createLinearGradient(0, 0, 0, h);
        g.addColorStop(0, "#120b2a");
        g.addColorStop(0.55, "#2e1b55");
        g.addColorStop(0.8, "#5a3470");
        g.addColorStop(1, "#24163f");
        x.fillStyle = g;
        x.fillRect(0, 0, w, h);
      });
      scene.fog = new THREE.Fog(0x2a1a48, 34, 80);
    }
    const R = rng(77);
    const floorTex = ctex(
      512,
      512,
      (x, w, h) => {
        x.fillStyle = "#4a4258";
        x.fillRect(0, 0, w, h);
        const n = 8,
          s = w / n;
        for (let j = 0; j < n; j++)
          for (let i = 0; i < n; i++) {
            const off = j % 2 ? s / 2 : 0;
            const l = 30 + R() * 9;
            x.fillStyle = `hsl(${260 + R() * 14},${9 + R() * 6}%,${l}%)`;
            x.fillRect(i * s + off + 3, j * s + 3, s - 6, s - 6);
            if (off && i === n - 1) x.fillRect(3, j * s + 3, off - 6, s - 6);
          }
        for (let i = 0; i < 2500; i++) {
          x.fillStyle = `rgba(${R() < 0.5 ? "20,14,30" : "220,210,240"},${(0.03 + R() * 0.05).toFixed(3)})`;
          x.fillRect(R() * w, R() * h, 2, 2);
        }
      },
      [14, 14]
    );

    /* ---------------- الإضاءة ---------------- */
    scene.add(new THREE.HemisphereLight(0xb4a4f0, 0x3a2c50, 1.05));
    const moon = new THREE.DirectionalLight(0xc8b8ff, 0.75);
    moon.position.set(-12, 22, -8);
    moon.castShadow = true;
    moon.shadow.mapSize.set(mob ? 1024 : 2048, mob ? 1024 : 2048);
    Object.assign(moon.shadow.camera, { left: -17, right: 17, top: 17, bottom: -17, near: 1, far: 60 });
    moon.shadow.bias = -0.0008;
    scene.add(moon);
    [
      [9, 9],
      [-9, 9],
      [9, -9],
      [-9, -9],
    ].forEach(([x, z]) => {
      const L = new THREE.PointLight(0xffa850, 14, 15, 1.6);
      L.position.set(x, 3.4, z);
      scene.add(L);
    });
    const fl = new THREE.PointLight(0x55d8ff, 10, 9, 1.6);
    fl.position.set(0, 1.6, 0);
    scene.add(fl);

    /* ---------------- المدينة ---------------- */
    const M = (c, o) => new THREE.MeshStandardMaterial(Object.assign({ color: c, roughness: 0.85 }, o || {}));
    const add = (geo, mat, x, y, z, o) => {
      const m = new THREE.Mesh(geo, mat);
      m.position.set(x, y, z);
      if (o) {
        if (o.ry) m.rotation.y = o.ry;
        if (o.rx) m.rotation.x = o.rx;
        if (o.rz) m.rotation.z = o.rz;
        if (o.s) m.scale.set(o.s[0], o.s[1], o.s[2]);
      }
      m.castShadow = !(o && o.ns);
      m.receiveShadow = true;
      (o && o.p ? o.p : scene).add(m);
      return m;
    };
    const ground = new THREE.Mesh(new THREE.PlaneGeometry(90, 90), M(0xffffff, { map: floorTex, roughness: 0.95 }));
    ground.rotation.x = -Math.PI / 2;
    ground.receiveShadow = true;
    scene.add(ground);
    /* حافة الساحة */
    const curbM = M(0x7a6e86);
    [
      [0, -14.3, 29, 0.35],
      [0, 14.3, 29, 0.35],
      [-14.3, 0, 0.35, 29],
      [14.3, 0, 0.35, 29],
    ].forEach(([x, z, w, d]) => add(new THREE.BoxGeometry(w, 0.12, d), curbM, x, 0.06, z, { ns: 1 }));
    /* خامة الواجهات: نوافذ مضيئة */
    const facade = (wall, seed) => {
      const r = rng(seed);
      return ctex(256, 320, (x, w, h) => {
        x.fillStyle = wall;
        x.fillRect(0, 0, w, h);
        for (let i = 0; i < 900; i++) {
          x.fillStyle = `rgba(0,0,0,${(r() * 0.06).toFixed(3)})`;
          x.fillRect(r() * w, r() * h, 3, 3);
        }
        const lit = r() < 0.7;
        const wx = 78,
          wy = 92,
          ww = 100,
          wh = 120;
        x.fillStyle = "#2a1c22";
        x.fillRect(wx - 8, wy - 8, ww + 16, wh + 16);
        const g = x.createLinearGradient(0, wy, 0, wy + wh);
        g.addColorStop(0, lit ? "#ffd27a" : "#3a2c4c");
        g.addColorStop(1, lit ? "#ff9a3a" : "#241a33");
        x.fillStyle = g;
        x.beginPath();
        x.moveTo(wx, wy + wh);
        x.lineTo(wx, wy + 30);
        x.quadraticCurveTo(wx + ww / 2, wy - 20, wx + ww, wy + 30);
        x.lineTo(wx + ww, wy + wh);
        x.fill();
        x.strokeStyle = "#2a1c22";
        x.lineWidth = 6;
        x.beginPath();
        x.moveTo(wx + ww / 2, wy);
        x.lineTo(wx + ww / 2, wy + wh);
        x.moveTo(wx, wy + 60);
        x.lineTo(wx + ww, wy + 60);
        x.stroke();
        x.fillStyle = "rgba(255,255,255,.12)";
        x.fillRect(0, h - 26, w, 10);
      });
    };
    const WALLS = ["#b98a6a", "#a98fae", "#c79a72", "#9d7f97", "#b07a5e"];
    const bTex = WALLS.map((c, i) => facade(c, 11 + i));
    const roofM = M(0x5a4352);
    const ledgeM = M(0xd8c1a8);
    const awnTex = ctex(64, 64, (x, w, h) => {
      for (let i = 0; i < 8; i++) {
        x.fillStyle = i % 2 ? "#f4ede4" : "#d8434e";
        x.fillRect((i * w) / 8, 0, w / 8, h);
      }
    });
    const awnM = M(0xffffff, { map: awnTex, side: THREE.DoubleSide });
    const lanternM = new THREE.MeshStandardMaterial({ color: 0xffc06a, emissive: 0xffa040, emissiveIntensity: 1.6 });
    const darkM = M(0x2a2030);
    const doorM = M(0x5a3424);
    function building(x0, x1, z0, z1, h, ti, face) {
      const w = x1 - x0,
        d = z1 - z0;
      const tx = bTex[ti % bTex.length].clone();
      tx.needsUpdate = true;
      tx.wrapS = tx.wrapT = THREE.RepeatWrapping;
      const along = face === "x" ? d : w;
      tx.repeat.set(Math.max(1, Math.round(along / 2.4)), Math.max(1, Math.round(h / 2.9)));
      const mat = new THREE.MeshStandardMaterial({ map: tx, roughness: 0.9 });
      const m = add(new THREE.BoxGeometry(w, h, d), [mat, mat, roofM, roofM, mat, mat], (x0 + x1) / 2, h / 2, (z0 + z1) / 2);
      add(new THREE.BoxGeometry(w + 0.3, 0.25, d + 0.3), ledgeM, (x0 + x1) / 2, h + 0.12, (z0 + z1) / 2);
      return m;
    }
    /* صفوف المباني حول الساحة */
    const rb = rng(5);
    const rows = [
      { z: [-21, -14.7], ax: "x", fz: -14.7, dir: 1 },
      { z: [14.7, 21], ax: "x", fz: 14.7, dir: -1 },
    ];
    let ti = 0;
    rows.forEach((row) => {
      let x = -14.7;
      while (x < 14.6) {
        const w = Math.min(14.7 - x, 5 + rb() * 3);
        const h = 5 + rb() * 3.5;
        building(x, x + w, row.z[0], row.z[1], h, ti++, "z");
        /* تفاصيل الواجهة: مظلة وباب وفوانيس */
        const fz = row.fz + row.dir * 0.02;
        const cx = x + w / 2;
        add(new THREE.BoxGeometry(1.2, 2.1, 0.1), doorM, cx, 1.05, fz + row.dir * 0.04, { ns: 1 });
        if (rb() < 0.6) {
          const aw = add(new THREE.PlaneGeometry(Math.min(w - 0.8, 3.6), 1.3), awnM, cx, 2.75, fz + row.dir * 0.55, { rx: (row.dir > 0 ? -1 : 1) * 1.05 + (row.dir > 0 ? Math.PI : 0), ns: 1 });
          aw.rotation.x = row.dir > 0 ? Math.PI / 2 + 0.55 : -Math.PI / 2 - 0.55;
        }
        [-1, 1].forEach((s) => add(new THREE.BoxGeometry(0.22, 0.34, 0.22), lanternM, cx + s * 1.0, 2.3, fz + row.dir * 0.2, { ns: 1 }));
        x += w;
      }
    });
    [
      { x: [-21, -14.7], fx: -14.7, dir: 1 },
      { x: [14.7, 21], fx: 14.7, dir: -1 },
    ].forEach((row) => {
      let z = -14.7;
      while (z < 14.6) {
        const w = Math.min(14.7 - z, 5 + rb() * 3);
        const h = 5 + rb() * 3.5;
        building(row.x[0], row.x[1], z, z + w, h, ti++, "x");
        const fx = row.fx + row.dir * 0.02;
        const cz = z + w / 2;
        add(new THREE.BoxGeometry(0.1, 2.1, 1.2), doorM, fx + row.dir * 0.04, 1.05, cz, { ns: 1 });
        if (rb() < 0.6) {
          const aw = add(new THREE.PlaneGeometry(1.3, Math.min(w - 0.8, 3.6)), awnM, fx + row.dir * 0.55, 2.75, cz, { ns: 1 });
          aw.rotation.y = Math.PI / 2;
          aw.rotation.x = 0;
          aw.rotation.order = "YXZ";
          aw.rotation.set(-Math.PI / 2 + (row.dir > 0 ? 0.55 : -0.55), Math.PI / 2, 0);
        }
        [-1, 1].forEach((s) => add(new THREE.BoxGeometry(0.22, 0.34, 0.22), lanternM, fx + row.dir * 0.2, 2.3, cz + s * 1.0, { ns: 1 }));
        z += w;
      }
    });
    /* الزوايا (البرج الجنوبي الشرقي للقناص أعلى) */
    building(14.7, 21, 14.7, 21, 10, 3, "z");
    building(-21, -14.7, 14.7, 21, 7.5, 1, "z");
    building(14.7, 21, -21, -14.7, 7, 0, "z");
    building(-21, -14.7, -21, -14.7, 8, 2, "z");
    /* سور سطح القناص */
    const parM = M(0x8a6a86);
    add(new THREE.BoxGeometry(6.3, 0.7, 0.3), parM, 17.85, 10.35, 14.85);
    add(new THREE.BoxGeometry(0.3, 0.7, 6.3), parM, 14.85, 10.35, 17.85);
    /* أعمدة إنارة الساحة */
    const poleM = M(0x2a2236, { metalness: 0.4, roughness: 0.5 });
    [
      [9, 9],
      [-9, 9],
      [9, -9],
      [-9, -9],
      [13.9, 0],
      [-13.9, 0],
      [0, 13.9],
      [0, -13.9],
    ].forEach(([x, z]) => {
      add(new THREE.CylinderGeometry(0.07, 0.1, 3.4, 8), poleM, x, 1.7, z);
      add(new THREE.SphereGeometry(0.24, 12, 10), lanternM, x, 3.5, z, { ns: 1 });
    });

    /* سماء ليل بنجوم وقمر (كرة كبيرة حول المدينة) */
    {
      const sky = ctex(1024, 512, (x, w, h) => {
        const g = x.createLinearGradient(0, 0, 0, h);
        g.addColorStop(0, "#0b0a2a");
        g.addColorStop(0.3, "#241a5a");
        g.addColorStop(0.43, "#6a3a8a");
        g.addColorStop(0.5, "#ff9a6a");
        g.addColorStop(0.52, "#3a2350");
        g.addColorStop(1, "#1a1030");
        x.fillStyle = g;
        x.fillRect(0, 0, w, h);
        const r = rng(9);
        for (let i = 0; i < 420; i++) {
          const y = r() * h * 0.42;
          x.fillStyle = `rgba(255,${230 + r() * 25},${220 + r() * 35},${(0.25 + r() * 0.75) * (1 - y / (h * 0.5))})`;
          const s = r() < 0.08 ? 2.4 : 1.2;
          x.fillRect(r() * w, y, s, s);
        }
        const mg = x.createRadialGradient(300, 110, 8, 300, 110, 90);
        mg.addColorStop(0, "rgba(255,244,214,.95)");
        mg.addColorStop(0.2, "rgba(255,236,190,.5)");
        mg.addColorStop(1, "rgba(255,220,170,0)");
        x.fillStyle = mg;
        x.fillRect(180, 0, 240, 230);
        x.fillStyle = "#fff6dc";
        x.beginPath();
        x.arc(300, 110, 20, 0, TAU);
        x.fill();
      });
      const dome = new THREE.Mesh(new THREE.SphereGeometry(75, 32, 20), new THREE.MeshBasicMaterial({ map: sky, side: THREE.BackSide, fog: false, depthWrite: false }));
      dome.position.y = -6;
      dome.renderOrder = -5;
      scene.add(dome);
    }
    /* نقشة فسيفساء حول النافورة، وممرات من الجهات الأربع */
    {
      const mos = ctex(1024, 1024, (x, w) => {
        const c = w / 2;
        x.clearRect(0, 0, w, w);
        x.translate(c, c);
        const ringF = (r0, r1, n, cols) => {
          for (let i = 0; i < n; i++) {
            x.fillStyle = cols[i % cols.length];
            x.beginPath();
            x.arc(0, 0, r1, (i / n) * TAU + 0.012, ((i + 1) / n) * TAU - 0.012);
            x.arc(0, 0, r0, ((i + 1) / n) * TAU - 0.012, (i / n) * TAU + 0.012, true);
            x.fill();
          }
        };
        ringF(470, 505, 72, ["#e0b25a", "#8a5a2a"]);
        ringF(405, 460, 48, ["#2b6a8a", "#3d8fb0", "#235574"]);
        ringF(380, 398, 96, ["#f0dcae", "#c79a4a"]);
        for (let i = 0; i < 16; i++) {
          x.save();
          x.rotate((i / 16) * TAU);
          x.fillStyle = i % 2 ? "#d9a441" : "#b5473f";
          x.beginPath();
          x.moveTo(0, -372);
          x.lineTo(44, -270);
          x.lineTo(0, -205);
          x.lineTo(-44, -270);
          x.fill();
          x.restore();
        }
        ringF(182, 200, 64, ["#f0dcae", "#2b6a8a"]);
        x.setTransform(1, 0, 0, 1, 0, 0);
      });
      const m = new THREE.Mesh(new THREE.CircleGeometry(5, 64), new THREE.MeshStandardMaterial({ map: mos, transparent: true, roughness: 0.7, polygonOffset: true, polygonOffsetFactor: -2 }));
      m.rotation.x = -Math.PI / 2;
      m.position.y = 0.012;
      m.receiveShadow = true;
      scene.add(m);
    }
    /* حبال إنارة ملونة من النافورة لأعمدة الساحة */
    const bulbs = [];
    {
      const COL = [0xffd27a, 0xff6f91, 0x6fd8ff, 0xa6ff8a, 0xffa24a];
      const pts = [];
      const wireM = new THREE.LineBasicMaterial({ color: 0x1a1226 });
      const from = V3(0, 6.2, 0);
      add(new THREE.CylinderGeometry(0.05, 0.05, 4.2, 6), new THREE.MeshStandardMaterial({ color: 0x3a2c22, roughness: 0.8 }), 0, 4.1, 0, { ns: 1 });
      for (let k = 0; k < 8; k++) {
        const a = (k / 8) * TAU + TAU / 16;
        const to = V3(Math.cos(a) * 15.4, 4.7, Math.sin(a) * 15.4);
        to.x = Math.max(-14.6, Math.min(14.6, to.x));
        to.z = Math.max(-14.6, Math.min(14.6, to.z));
        const line = [];
        for (let i = 0; i <= 18; i++) {
          const u = i / 18;
          const p = from.clone().lerp(to, u);
          p.y -= Math.sin(u * Math.PI) * 1.05;
          line.push(p);
          if (i > 1 && i < 18 && i % 2 === 0) pts.push([p, COL[(i / 2 + k) % COL.length]]);
        }
        scene.add(new THREE.Line(new THREE.BufferGeometry().setFromPoints(line), wireM));
      }
      const im = new THREE.InstancedMesh(new THREE.SphereGeometry(0.11, 8, 6), new THREE.MeshBasicMaterial({ color: 0xffffff, toneMapped: false }), pts.length);
      const mt = new THREE.Matrix4(),
        cc = new THREE.Color();
      pts.forEach(([p, c], i) => {
        im.setMatrixAt(i, mt.makeTranslation(p.x, p.y - 0.12, p.z));
        im.setColorAt(i, cc.set(c));
        bulbs.push(c);
      });
      scene.add(im);
      const gg = new THREE.BufferGeometry().setFromPoints(pts.map(([p]) => V3(p.x, p.y - 0.12, p.z)));
      const ca = new Float32Array(pts.length * 3);
      pts.forEach(([, c], i) => cc.set(c).toArray(ca, i * 3));
      gg.setAttribute("color", new THREE.BufferAttribute(ca, 3));
      const dotT = ctex(64, 64, (x) => {
        const g = x.createRadialGradient(32, 32, 0, 32, 32, 32);
        g.addColorStop(0, "rgba(255,255,255,.9)");
        g.addColorStop(0.35, "rgba(255,255,255,.28)");
        g.addColorStop(1, "rgba(255,255,255,0)");
        x.clearRect(0, 0, 64, 64);
        x.fillStyle = g;
        x.fillRect(0, 0, 64, 64);
      });
      scene.add(new THREE.Points(gg, new THREE.PointsMaterial({ size: 1.1, map: dotT, vertexColors: true, transparent: true, opacity: 0.55, blending: THREE.AdditiveBlending, depthWrite: false })));
      /* وهج دافي على الأرض تحت الأعمدة */
      [[9, 9], [-9, 9], [9, -9], [-9, -9], [13.9, 0], [-13.9, 0], [0, 13.9], [0, -13.9]].forEach(([x, z]) => {
        const p = new THREE.Mesh(new THREE.CircleGeometry(3.4, 32), new THREE.MeshBasicMaterial({ map: dotT, color: 0xff9a3a, transparent: true, opacity: 0.34, blending: THREE.AdditiveBlending, depthWrite: false }));
        p.rotation.x = -Math.PI / 2;
        p.position.set(x, 0.03, z);
        scene.add(p);
        const h = new THREE.Sprite(new THREE.SpriteMaterial({ map: dotT, color: 0xffb35a, transparent: true, opacity: 0.6, blending: THREE.AdditiveBlending, depthWrite: false }));
        h.position.set(x, 3.5, z);
        h.scale.setScalar(2.2);
        scene.add(h);
      });
      /* رذاذ النافورة ويراعات تطير بالساحة */
      const NW = mob ? 60 : 110,
        NF = mob ? 24 : 44;
      const wg = new THREE.BufferGeometry(),
        fg = new THREE.BufferGeometry();
      wg.setAttribute("position", new THREE.BufferAttribute(new Float32Array(NW * 3), 3));
      fg.setAttribute("position", new THREE.BufferAttribute(new Float32Array(NF * 3), 3));
      const wp = new THREE.Points(wg, new THREE.PointsMaterial({ size: 0.16, map: dotT, color: 0x9fe9ff, transparent: true, opacity: 0.85, blending: THREE.AdditiveBlending, depthWrite: false }));
      const fp = new THREE.Points(fg, new THREE.PointsMaterial({ size: 0.24, map: dotT, color: 0xffe08a, transparent: true, opacity: 0.8, blending: THREE.AdditiveBlending, depthWrite: false }));
      wp.frustumCulled = fp.frustumCulled = false;
      scene.add(wp, fp);
      const fr = rng(31),
        F = Array.from({ length: NF }, () => [fr() * 26 - 13, 0.6 + fr() * 3.4, fr() * 26 - 13, fr() * TAU]);
      scene.userData.amb = (t) => {
        const p = wg.attributes.position;
        for (let i = 0; i < NW; i++) {
          const u = (t * 0.75 + i / NW) % 1,
            a = i * 2.4,
            r = 0.15 + u * (1.1 + (i % 5) * 0.16);
          p.setXYZ(i, Math.cos(a) * r, 2.0 + u * 3.4 - u * u * 5.0, Math.sin(a) * r);
        }
        p.needsUpdate = true;
        const q = fg.attributes.position;
        F.forEach((f, i) => q.setXYZ(i, f[0] + Math.sin(t * 0.4 + f[3]) * 1.4, f[1] + Math.sin(t * 0.9 + f[3] * 2) * 0.4, f[2] + Math.cos(t * 0.33 + f[3]) * 1.4));
        q.needsUpdate = true;
        fp.material.opacity = 0.55 + Math.sin(t * 2.2) * 0.25;
      };
    }
    /* أحواض ورد تحت الواجهات */
    {
      const potM = new THREE.MeshStandardMaterial({ color: 0xb8623a, roughness: 0.85 }),
        bushM = new THREE.MeshStandardMaterial({ color: 0x3f8f4a, roughness: 1, flatShading: true });
      const FC = [0xff5f8a, 0xffd23f, 0xb58cff, 0xff8a4a].map((c) => new THREE.MeshStandardMaterial({ color: c, emissive: c, emissiveIntensity: 0.25 }));
      const r = rng(55);
      for (let k = -12; k <= 12; k += 4)
        [[k, -14.0], [k, 14.0], [-14.0, k], [14.0, k]].forEach(([x, z]) => {
          if (r() < 0.35 || Math.abs(k) < 1) return;
          add(new THREE.CylinderGeometry(0.26, 0.19, 0.36, 10), potM, x, 0.18, z, { ns: 1 });
          add(new THREE.IcosahedronGeometry(0.31, 0), bushM, x, 0.52, z, { ns: 1 });
          for (let i = 0; i < 4; i++) add(new THREE.SphereGeometry(0.07, 6, 5), FC[Math.floor(r() * 4)], x + (r() - 0.5) * 0.45, 0.62 + r() * 0.18, z + (r() - 0.5) * 0.45, { ns: 1 });
        });
    }

    /* أثاث الساحة (نفس العوائق اللي بالمحاكاة) */
    const stoneM = M(0x9a8ca8);
    const woodM = M(0x8a5a36);
    const woodD = M(0x5e3a20);
    const leafM = M(0x3f8f45, { flatShading: true });
    const hedgeM = M(0x3a7d3e, { flatShading: true });
    const waterM = new THREE.MeshStandardMaterial({ color: 0x46d0ff, emissive: 0x1aa6ff, emissiveIntensity: 0.9, roughness: 0.15, transparent: true, opacity: 0.88 });
    const glowM = (c) => new THREE.MeshBasicMaterial({ color: c, transparent: true, opacity: 0.35, blending: THREE.AdditiveBlending, depthWrite: false });
    const stallCols = [0xd8434e, 0x3f7fd8, 0xe39a2a, 0x8a4ad8];
    SIM.OBS.forEach((o, oi) => {
      if (o.k === "fountain") {
        add(new THREE.CylinderGeometry(2.5, 2.6, 0.55, 40), stoneM, 0, 0.27, 0);
        add(new THREE.CylinderGeometry(2.2, 2.2, 0.08, 40), waterM, 0, 0.52, 0, { ns: 1 });
        add(new THREE.CylinderGeometry(0.28, 0.38, 1.3, 16), stoneM, 0, 1.1, 0);
        add(new THREE.CylinderGeometry(0.95, 0.5, 0.3, 24), stoneM, 0, 1.8, 0);
        add(new THREE.CylinderGeometry(0.8, 0.8, 0.06, 24), waterM, 0, 1.93, 0, { ns: 1 });
        const jet = add(new THREE.ConeGeometry(0.35, 1.2, 16, 1, true), new THREE.MeshBasicMaterial({ color: 0x9feaff, transparent: true, opacity: 0.45, blending: THREE.AdditiveBlending, depthWrite: false }), 0, 2.5, 0, { ns: 1 });
        jet.rotation.x = Math.PI;
        const ring = add(new THREE.TorusGeometry(2.25, 0.12, 8, 48), glowM(0x4fd8ff), 0, 0.56, 0, { rx: Math.PI / 2, ns: 1 });
        ring.castShadow = false;
      } else if (o.k === "bench") {
        const long = o.w > o.h;
        const g = new THREE.Group();
        g.position.set(o.x, 0, o.y);
        g.rotation.y = long ? 0 : Math.PI / 2;
        scene.add(g);
        add(new THREE.BoxGeometry(1.6, 0.1, 0.45), woodM, 0, 0.45, 0, { p: g });
        add(new THREE.BoxGeometry(1.6, 0.4, 0.08), woodM, 0, 0.75, (o.x + o.y > 0 ? 1 : -1) * (long ? Math.sign(o.y) : Math.sign(o.x)) * 0.2, { p: g });
        [-0.65, 0.65].forEach((s) => add(new THREE.BoxGeometry(0.08, 0.45, 0.4), darkM, s, 0.22, 0, { p: g }));
      } else if (o.k === "palm") {
        add(new THREE.CylinderGeometry(0.85, 0.9, 0.5, 20), stoneM, o.x, 0.25, o.y);
        add(new THREE.CylinderGeometry(0.75, 0.75, 0.06, 20), M(0x3a2a20), o.x, 0.5, o.y, { ns: 1 });
        const tr = new THREE.Group();
        tr.position.set(o.x, 0.5, o.y);
        scene.add(tr);
        for (let i = 0; i < 7; i++) add(new THREE.CylinderGeometry(0.15 - i * 0.008, 0.17 - i * 0.008, 0.62, 8), M(0x8a6a4a), Math.sin(i * 0.25) * 0.12, 0.3 + i * 0.6, 0, { p: tr, rz: -0.04 });
        const top = new THREE.Group();
        top.position.set(0.3, 4.6, 0);
        tr.add(top);
        for (let i = 0; i < 8; i++) {
          const lf = new THREE.Mesh(new THREE.ConeGeometry(0.32, 2.4, 4), leafM);
          lf.scale.set(1, 1, 0.25);
          lf.geometry.translate(0, 1.2, 0);
          lf.rotation.set(0, (i / 8) * TAU, 1.15 + (i % 2) * 0.2);
          lf.rotation.order = "YXZ";
          lf.castShadow = true;
          top.add(lf);
        }
      } else if (o.k === "stall") {
        const g = new THREE.Group();
        g.position.set(o.x, 0, o.y);
        g.rotation.y = (o.rot || 0) * (Math.PI / 2);
        scene.add(g);
        const W = 3.3,
          D = 1.9;
        add(new THREE.BoxGeometry(W, 0.95, D * 0.7), woodM, 0, 0.47, -0.15, { p: g });
        [-1, 1].forEach((sx) => [-1, 1].forEach((sz) => add(new THREE.CylinderGeometry(0.05, 0.05, 2.4, 6), woodD, (sx * W) / 2.1, 1.2, (sz * D) / 2.1, { p: g })));
        const rf = add(new THREE.BoxGeometry(W + 0.3, 0.12, D + 0.4), new THREE.MeshStandardMaterial({ map: awnTex, color: 0xffffff }), 0, 2.45, 0, { p: g, rx: 0.12 });
        rf.castShadow = true;
        const fc = stallCols[oi % 4];
        for (let i = 0; i < 9; i++) add(new THREE.SphereGeometry(0.13, 8, 6), M([0xff7a3a, 0xffd23a, 0x8ad23a, 0xd83a3a][i % 4]), -1.2 + (i % 5) * 0.6, 1.05, -0.35 + Math.floor(i / 5) * 0.32, { p: g, ns: 1 });
        add(new THREE.BoxGeometry(0.9, 0.3, 0.06), M(fc), 0, 2.15, D / 2 + 0.05, { p: g, ns: 1 });
      } else if (o.k === "hedge") {
        add(new THREE.BoxGeometry(o.w, 0.45, o.h), woodM, o.x, 0.22, o.y);
        add(new THREE.BoxGeometry(o.w - 0.12, 0.55, o.h - 0.12), hedgeM, o.x, 0.72, o.y);
      } else if (o.k === "crate") {
        add(new THREE.BoxGeometry(o.w, 0.9, o.h), woodM, o.x, 0.45, o.y);
        add(new THREE.BoxGeometry(o.w + 0.02, 0.1, o.h + 0.02), woodD, o.x, 0.7, o.y, { ns: 1 });
        add(new THREE.BoxGeometry(o.w + 0.02, 0.1, o.h + 0.02), woodD, o.x, 0.2, o.y, { ns: 1 });
      }
    });

    /* ---------------- الشخصيات (مجسم واحد للكل) ---------------- */
    /* الشخصية الموحدة (char3d.js): الكل نفس اللون ونفس الحركة بالضبط عشان ما ينكشف اللاعب من شكله */
    const CW = window.TFM_CHAR.crowd(THREE, 0xffcf33, 1.38);
    const GEO = { torso: CW.torso, head: CW.head, armL: CW.arm(-1), armR: CW.arm(1), legL: CW.leg(-1), legR: CW.leg(1) };
    const CAPN = 48;
    const charMat = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.42, emissive: 0x2c1f06 });
    /* الأطراف: مادة مرنة + انحناء خاص لكل شخصية */
    const depM = new THREE.MeshDepthMaterial({ depthPacking: THREE.RGBADepthPacking });
    const softs = new Map();
    function limb(im, k, n) {
      const L = k.startsWith("arm") ? CW.AL : k.startsWith("leg") ? CW.LL : 0;
      if (!L) return im;
      const key = im.material.uuid + L;
      if (!softs.has(key)) softs.set(key, [window.TFM_CHAR.soft(im.material, L), window.TFM_CHAR.soft(depM, L)]);
      [im.material, im.customDepthMaterial] = softs.get(key);
      im.geometry = im.geometry.clone();
      im.userData.b = new THREE.InstancedBufferAttribute(new Float32Array(n * 2), 2).setUsage(THREE.DynamicDrawUsage);
      im.geometry.setAttribute("iB", im.userData.b);
      return im;
    }
    const parts = ["torso", "head", "armL", "armR", "legL", "legR"].map((k) => {
      const im = limb(new THREE.InstancedMesh(GEO[k], charMat, CAPN), k, CAPN);
      im.castShadow = true;
      im.receiveShadow = true;
      im.count = 0;
      im.frustumCulled = false;
      im.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
      scene.add(im);
      return im;
    });
    /* نسخة حمراء بالكامل للي ينكشف من كثر الوقوف، ومعها ظل أحمر يبان حتى لو ورا كشك أو نخلة */
    const redM = new THREE.MeshStandardMaterial({ color: 0xff1a26, emissive: 0xff0814, emissiveIntensity: 0.75, roughness: 0.6 });
    const redG = new THREE.MeshBasicMaterial({ color: 0xff2030, transparent: true, opacity: 0.6, depthFunc: THREE.GreaterDepth, depthWrite: false });
    const mkRed = (m) =>
      ["torso", "head", "armL", "armR", "legL", "legR"].map((k) => {
        const im = limb(new THREE.InstancedMesh(GEO[k], m, 4), k, 4);
        im.count = 0;
        im.frustumCulled = false;
        im.castShadow = m === redM;
        scene.add(im);
        return im;
      });
    const reds = mkRed(redM),
      redX = mkRed(redG);
    const pings = new Map();
    const bend = new Map(); /* نعومة إيقاف انحناء الآلي قرب الأغراض */
    /* هيكل وهمي لحساب مصفوفات كل جزء */
    const RIG = { root: new THREE.Object3D(), torso: new THREE.Object3D(), head: new THREE.Object3D(), armL: new THREE.Object3D(), armR: new THREE.Object3D(), legL: new THREE.Object3D(), legR: new THREE.Object3D() };
    RIG.root.add(RIG.torso, RIG.legL, RIG.legR);
    RIG.torso.add(RIG.head, RIG.armL, RIG.armR);
    RIG.head.position.set(0, CW.hy, 0);
    RIG.armL.position.set(-CW.shx, CW.shy, 0);
    RIG.armR.position.set(CW.shx, CW.shy, 0);
    RIG.legL.position.set(-CW.lx, CW.hip, 0);
    RIG.legR.position.set(CW.lx, CW.hip, 0);
    const PORD = ["torso", "head", "armL", "armR", "legL", "legR"];
    /* P = {x,z,h, ph(طور الخطوة), w(قوة المشي 0..1), run, pk(0..1), lk(تلفّت), f(سقوط 0..1), t, sd} */
    const FQ = new THREE.Quaternion(),
      FV = new THREE.Vector3();
    function pose(i, P, sets) {
      const r = RIG;
      /* السقوط: صدمة الطلقة، يطير عكس اتجاه القناص، يرتطم ويرتد شوي ثم يستقر */
      const fs = P.fs || 0,
        sm = (a, b) => {
          const u = Math.max(0, Math.min(1, (fs - a) / (b - a)));
          return u * u * (3 - 2 * u);
        };
      let fall = 0,
        hitK = 0,
        fly = 0;
      r.root.position.set(P.x, 0, P.z);
      r.root.rotation.order = "YXZ";
      r.root.rotation.set(0, P.h, 0);
      if (fs > 0) {
        const u = Math.min(1, fs / 0.46),
          bn = fs > 0.46 && fs < 0.74 ? Math.sin(((fs - 0.46) / 0.28) * Math.PI) : 0;
        fall = 0.16 * sm(0, 0.08) + 0.84 * u * u - bn * 0.1;
        hitK = sm(0, 0.07) * (1 - sm(0.12, 0.4));
        fly = sm(0.03, 0.25) * (1 - sm(0.4, 0.62));
        const l = Math.hypot(P.x - 15.5, P.z - 15.5) || 1,
          dx = (P.x - 15.5) / l,
          dz = (P.z - 15.5) / l,
          sl = 0.55 * (1 - Math.exp(-fs * 5));
        r.root.position.set(P.x + dx * sl, fall * 0.12 + Math.sin(Math.PI * u) * 0.2 + bn * 0.09, P.z + dz * sl);
        /* يلف وجهه ناحية الطلقة وهو يطيح، فيوصل الأرض على ظهره */
        const w = Math.atan2(-dx, -dz);
        r.root.rotation.y = P.h + Math.atan2(Math.sin(w - P.h), Math.cos(w - P.h)) * sm(0, 0.36);
        FQ.setFromAxisAngle(FV.set(dz, 0, -dx), 1.47 * fall);
        r.root.quaternion.premultiply(FQ);
      }
      const w = P.w || 0,
        run = P.run || 0;
      const c = P.pk ? Math.sin(Math.min(1, P.pk) * Math.PI) * (P.bk ?? 1) : 0;
      const p1 = (P.ph || 0) / (Math.PI * 2),
        S1 = Math.sin(P.ph || 0) * w;
      const idle = Math.sin(P.t * 1.9 + P.sd) * (1 - w);
      const bob = (Math.cos(p1 * Math.PI * 4) * 0.018 - 0.014) * w - c * 0.1 - 0.008 + idle * 0.004;
      const hh = CW.hip + bob;
      r.torso.position.set(0, hh, 0);
      r.torso.rotation.set(0.05 * w + 0.13 * run * w + 0.8 * c, S1 * -0.13, S1 * 0.04 + idle * 0.012);
      r.torso.scale.set(1 - idle * 0.006, 1 + idle * 0.011, 1 - idle * 0.006);
      r.head.rotation.set(0, Math.sin(P.t * 1.25 + P.sd) * 0.75 * (P.lk || 0), 0);
      const BD = [0, 0, 0, 0],
        TP = [0, 0, 0, 0];
      const st = (0.3 + 0.14 * run) * w,
        lf = (0.075 + 0.07 * run) * w;
      [[r.legL, 0, 2], [r.legR, 0.5, 3]].forEach(([g, o, q]) => {
        const a = CW.step(hh, p1 + o, st, lf);
        g.position.y = hh;
        g.rotation.set(a[0], 0, 0);
        BD[q] = -a[1];
        TP[q] = a[2];
      });
      /* الذراع تتأرجح عكس الرجل، والكوع ينثني أكثر وهي رايحة لقدام */
      [[r.armL, 1, 0, -1], [r.armR, -1, 1, 1]].forEach(([g, m, q, sd]) => {
        const v = S1 * m;
        g.rotation.set(0.05 + v * (0.5 + 0.35 * run) - 1.0 * c - 1.7 * fly - 0.15 * fall, 0, sd * (0.22 + idle * 0.02 + fall * 0.75 + fly * 0.35), "ZXY");
        BD[q] = 0.3 + (0.25 + 0.95 * run) * w + Math.max(0, -v) * 0.45 + c * 0.5 + Math.sin(p1 * Math.PI * 2 - 0.7) * m * 0.1 * w;
        TP[q] = v * -0.18;
      });
      if (fs > 0) {
        r.torso.rotation.x -= 0.4 * hitK;
        r.head.rotation.x += 0.55 * hitK - 0.35 * fly;
        r.head.rotation.y += 0.5 * sm(0.45, 0.8);
        r.legL.rotation.x -= 0.75 * fly + 0.12 * fall;
        r.legR.rotation.x -= 0.35 * fly;
        r.legL.rotation.z -= 0.16 * fall;
        r.legR.rotation.z += 0.12 * fall;
        BD[2] -= 0.9 * fly + 0.35 * fall;
        BD[3] -= 0.5 * fly;
        BD[0] += 0.5 * fly;
        BD[1] += 0.3 * fall;
      }
      if (P.dn) {
        /* الرقصة: قفزة ولفة وذراعين فوق، والكل على نفس الإيقاع */
        const b = P.t * Math.PI * 4,
          q = P.dn,
          al = Math.sin(b / 2);
        r.root.position.y += Math.abs(Math.sin(b / 2)) * 0.2 * q;
        r.root.rotation.y += Math.sin(b / 4) * 0.7 * q;
        r.torso.rotation.z += al * 0.2 * q;
        r.armL.rotation.set((-2.4 + al * 0.5) * q, 0, -0.35 * q);
        BD[0] = 0.6 + al * 0.4;
        BD[1] = 0.6 - al * 0.4;
        r.armR.rotation.set((-2.5 - al * 0.6) * q, 0, 0.35 * q);
        r.legL.rotation.x -= Math.max(0, al) * 0.7 * q;
        r.legR.rotation.x -= Math.max(0, -al) * 0.7 * q;
        BD[2] -= Math.max(0, al) * 0.9 * q;
        BD[3] -= Math.max(0, -al) * 0.9 * q;
      }
      r.root.updateMatrixWorld(true);
      for (const S of sets || [parts]) for (let k = 0; k < 6; k++) {
          S[k].setMatrixAt(i, r[PORD[k]].matrixWorld);
          if (k > 1) S[k].userData.b.setXY(i, BD[k - 2], TP[k - 2]);
        }
    }

    /* ---------------- الأغراض ---------------- */
    const goldM = new THREE.MeshStandardMaterial({ color: 0xffc23a, emissive: 0xff9a00, emissiveIntensity: 0.55, metalness: 0.7, roughness: 0.3 });
    const gemM = new THREE.MeshStandardMaterial({ color: 0x6ad8ff, emissive: 0x2a8cff, emissiveIntensity: 0.7, metalness: 0.2, roughness: 0.1, flatShading: true });
    const chestM = M(0x7a4a24);
    const haloTex = ctex(64, 64, (x, w, h) => {
      const g = x.createRadialGradient(32, 32, 0, 32, 32, 32);
      g.addColorStop(0, "rgba(255,255,255,1)");
      g.addColorStop(0.4, "rgba(255,255,255,.35)");
      g.addColorStop(1, "rgba(255,255,255,0)");
      x.fillStyle = g;
      x.fillRect(0, 0, w, h);
    });
    const items = new Map();
    function mkItem(k) {
      const g = new THREE.Group();
      let body;
      if (k === "coin") {
        body = new THREE.Mesh(new THREE.CylinderGeometry(0.3, 0.3, 0.07, 24), goldM);
        body.rotation.x = Math.PI / 2;
        const s = new THREE.Mesh(new THREE.CylinderGeometry(0.2, 0.2, 0.08, 4), new THREE.MeshStandardMaterial({ color: 0xffe08a, emissive: 0xffb000, emissiveIntensity: 0.6 }));
        s.rotation.x = Math.PI / 2;
        body.add(s);
      } else if (k === "gem") {
        body = new THREE.Mesh(new THREE.OctahedronGeometry(0.27, 0), gemM);
        body.scale.y = 1.3;
      } else {
        body = new THREE.Group();
        const b = new THREE.Mesh(new THREE.BoxGeometry(0.62, 0.36, 0.42), chestM);
        b.position.y = -0.05;
        const lid = new THREE.Mesh(new THREE.CylinderGeometry(0.21, 0.21, 0.62, 12, 1, false, 0, Math.PI), chestM);
        lid.rotation.z = Math.PI / 2;
        lid.position.y = 0.13;
        const band = new THREE.Mesh(new THREE.BoxGeometry(0.64, 0.06, 0.44), goldM);
        band.position.y = 0.1;
        const lock = new THREE.Mesh(new THREE.BoxGeometry(0.1, 0.12, 0.04), goldM);
        lock.position.set(0, 0.04, 0.22);
        body.add(b, lid, band, lock);
      }
      body.traverse((o) => o.isMesh && (o.castShadow = true));
      g.add(body);
      const halo = new THREE.Sprite(new THREE.SpriteMaterial({ map: haloTex, color: k === "gem" ? 0x5ac8ff : 0xffb53a, transparent: true, opacity: 0.55, blending: THREE.AdditiveBlending, depthWrite: false }));
      halo.scale.set(1.3, 1.3, 1);
      g.add(halo);
      g.userData = { body, k };
      scene.add(g);
      return g;
    }

    /* ---------------- القناص فوق السطح + الليزر ---------------- */
    /* قناصة كاملة: ماسورة طويلة وكاتم، سكوب بعدسات، أخمص، مخزن، وركيزة. تتجه لمحور +z */
    function mkRifle() {
      const g = new THREE.Group();
      const met = new THREE.MeshStandardMaterial({ color: 0x353945, metalness: 0.55, roughness: 0.42, emissive: 0x10131c, emissiveIntensity: 1 });
      const dark = new THREE.MeshStandardMaterial({ color: 0x15161c, metalness: 0.4, roughness: 0.5, emissive: 0x07080c, emissiveIntensity: 1 });
      const wood = new THREE.MeshStandardMaterial({ color: 0x5d6b3a, roughness: 0.8, emissive: 0x14180b, emissiveIntensity: 1 });
      const box = (w, h, d, m, x, y, z, rx) => {
        const o = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), m);
        o.position.set(x, y, z);
        if (rx) o.rotation.x = rx;
        g.add(o);
        return o;
      };
      const cyl = (r1, r2, L, m, x, y, z) => {
        const o = new THREE.Mesh(new THREE.CylinderGeometry(r1, r2, L, 18), m);
        o.rotation.x = Math.PI / 2;
        o.position.set(x, y, z);
        g.add(o);
        return o;
      };
      box(0.075, 0.1, 0.62, wood, 0, -0.01, 0.18); /* الجسم */
      box(0.06, 0.07, 0.42, wood, 0, -0.01, 0.62); /* مقدمة الخشب */
      box(0.06, 0.09, 0.3, wood, 0, -0.045, -0.26, 0.12);
      box(0.065, 0.17, 0.16, wood, 0, -0.07, -0.44); /* الأخمص */
      box(0.068, 0.175, 0.025, dark, 0, -0.07, -0.53);
      box(0.05, 0.15, 0.065, wood, 0, -0.12, -0.03, 0.35); /* المقبض */
      box(0.045, 0.13, 0.11, dark, 0, -0.11, 0.24, -0.08); /* المخزن */
      cyl(0.017, 0.02, 0.85, met, 0, 0.022, 1.12);
      cyl(0.03, 0.03, 0.2, dark, 0, 0.022, 1.6); /* الكاتم */
      box(0.03, 0.02, 0.34, met, 0, 0.055, 0.2);
      /* السكوب */
      box(0.03, 0.05, 0.035, dark, 0, 0.08, 0.1);
      box(0.03, 0.05, 0.035, dark, 0, 0.08, 0.32);
      cyl(0.026, 0.026, 0.4, dark, 0, 0.125, 0.2);
      cyl(0.046, 0.028, 0.12, dark, 0, 0.125, 0.44);
      cyl(0.036, 0.036, 0.09, dark, 0, 0.125, -0.02);
      const kn = new THREE.Mesh(new THREE.CylinderGeometry(0.018, 0.018, 0.045, 12), met);
      kn.position.set(0, 0.165, 0.21);
      g.add(kn);
      const kn2 = kn.clone();
      kn2.rotation.z = Math.PI / 2;
      kn2.position.set(-0.04, 0.125, 0.21);
      g.add(kn2);
      const lens = new THREE.Mesh(new THREE.CircleGeometry(0.04, 20), new THREE.MeshBasicMaterial({ color: 0x66c8ff }));
      lens.position.set(0, 0.125, 0.502);
      g.add(lens);
      const eye = new THREE.Mesh(new THREE.CircleGeometry(0.03, 20), new THREE.MeshStandardMaterial({ color: 0x0b1a28, metalness: 0.9, roughness: 0.15, emissive: 0x0d2536, emissiveIntensity: 1 }));
      eye.rotation.y = Math.PI;
      eye.position.set(0, 0.125, -0.067);
      const rim = new THREE.Mesh(new THREE.TorusGeometry(0.033, 0.005, 8, 24), met);
      rim.position.set(0, 0.125, -0.066);
      g.add(rim);
      g.add(eye);
      /* ذراع الترباس */
      const bolt = new THREE.Group();
      const bm = new THREE.Mesh(new THREE.CylinderGeometry(0.009, 0.009, 0.09, 8), met);
      bm.rotation.z = Math.PI / 2 - 0.5;
      bm.position.set(-0.07, 0.01, 0);
      const bk = new THREE.Mesh(new THREE.SphereGeometry(0.018, 10, 8), dark);
      bk.position.set(-0.11, -0.012, 0);
      bolt.add(bm, bk);
      bolt.position.set(0, 0.02, 0.02);
      g.add(bolt);
      g.userData.bolt = bolt;
      return g;
    }
    const snp = new THREE.Group();
    {
      const blk = M(0x1d1a26);
      const b = new THREE.Mesh(new THREE.CapsuleGeometry(0.32, 0.4, 6, 12), blk);
      b.position.y = 0.6;
      const hd = new THREE.Mesh(new THREE.SphereGeometry(0.28, 14, 10), blk);
      hd.position.y = 1.2;
      const sc = new THREE.Mesh(new THREE.TorusGeometry(0.26, 0.07, 8, 16), M(0xc8242e));
      sc.rotation.x = Math.PI / 2;
      sc.position.y = 0.96;
      const ph = new THREE.Mesh(new THREE.TorusGeometry(0.29, 0.04, 6, 16, Math.PI), M(0x111111));
      ph.position.y = 1.22;
      ph.rotation.y = Math.PI / 2;
      const gun = mkRifle();
      gun.position.set(0.12, 1.0, 0.28);
      gun.scale.setScalar(1.25);
      /* ذراعين ماسكة السلاح */
      for (const [ax, az, len, ry] of [[-0.2, 0.42, 0.62, 0.5], [0.3, 0.16, 0.4, -0.35]]) {
        const arm = new THREE.Mesh(new THREE.CapsuleGeometry(0.075, len, 4, 8), blk);
        arm.rotation.set(Math.PI / 2 - 0.1, 0, ry);
        arm.position.set(ax, 0.88, az);
        snp.add(arm);
      }
      snp.add(b, hd, sc, ph, gun);
      snp.userData.gun = gun;
      snp.traverse((o) => o.isMesh && (o.castShadow = true));
      snp.position.set(15.5, 10, 15.5);
      scene.add(snp);
    }
    const laserM = new THREE.MeshBasicMaterial({ color: 0xff2a3a, transparent: true, opacity: 0.85, blending: THREE.AdditiveBlending, depthWrite: false });
    const laser = new THREE.Mesh(new THREE.CylinderGeometry(0.025, 0.025, 1, 6, 1, true), laserM);
    laser.visible = false;
    scene.add(laser);
    const dot = new THREE.Mesh(new THREE.CircleGeometry(0.22, 16), new THREE.MeshBasicMaterial({ color: 0xff3a4a, transparent: true, opacity: 0.8, depthWrite: false }));
    dot.rotation.x = -Math.PI / 2;
    dot.visible = false;
    scene.add(dot);

    /* ---------------- الدخان ---------------- */
    const smT = ctex(128, 128, (x, w, h) => {
      for (let i = 0; i < 26; i++) {
        const a = (i / 26) * TAU,
          r = i % 3 ? 26 : 8,
          px = 64 + Math.cos(a) * r,
          py = 64 + Math.sin(a) * r;
        const g = x.createRadialGradient(px, py, 0, px, py, 36);
        g.addColorStop(0, "rgba(255,255,255,.2)");
        g.addColorStop(1, "rgba(255,255,255,0)");
        x.fillStyle = g;
        x.fillRect(0, 0, w, h);
      }
    });
    const smk = [];
    for (let i = 0; i < 22; i++) {
      const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: smT, color: i % 2 ? 0x8f89b5 : 0x6f689a, transparent: true, opacity: 0, depthWrite: false, depthTest: mode === "tp", rotation: i }));
      const a = i * 2.4,
        r = Math.sqrt(i / 22) * 4;
      s.userData = { x: Math.cos(a) * r, z: Math.sin(a) * r, y: 0.7 + (i % 4) * 0.75, w: 3.6 + (i % 3) * 0.9 };
      s.visible = false;
      s.renderOrder = 3;
      scene.add(s);
      smk.push(s);
    }
    function smokeFx(v, rts, tt, dt) {
      const q = v.ph === "run" ? SIM.fxOn(v.fx, "smoke", rts) : null;
      const k = q ? Math.min(1, (rts - q.s) / 1.6, (q.s + q.d - rts) / 2) : 0;
      smk.forEach((s, i) => {
        s.visible = k > 0.01;
        if (!s.visible) return;
        const u = s.userData;
        s.position.set(q.x + u.x * (0.4 + 0.6 * k) + Math.sin(tt * 0.5 + i) * 0.35, u.y * (0.5 + 0.5 * k), q.y + u.z * (0.4 + 0.6 * k) + Math.cos(tt * 0.4 + i) * 0.35);
        s.scale.setScalar(u.w * (0.5 + 0.5 * k));
        s.material.rotation = i + tt * 0.12 * (i % 2 ? 1 : -1);
        s.material.opacity = k * (mode === "tp" ? 0.5 : 0.95);
      });
    }
    /* ---------------- مؤثرات الطلقات ---------------- */
    const fx = [];
    const shotsSeen = new Set();
    /* شرر ودخان مكان الطلقة (جاهزين من البداية عشان ما تعلّق الشاشة أول طلقة) */
    const SPN = 26;
    const spG = new THREE.BufferGeometry();
    spG.setAttribute("position", new THREE.BufferAttribute(new Float32Array(SPN * 3), 3));
    const spM = new THREE.PointsMaterial({ color: 0xffc46a, size: 0.13, transparent: true, opacity: 0, blending: THREE.AdditiveBlending, depthWrite: false });
    const spP = new THREE.Points(spG, spM);
    spP.frustumCulled = false;
    scene.add(spP);
    const spV = Array.from({ length: SPN }, () => [0, 0, 0]);
    let spT = 9;
    function sparks(e, hit) {
      spT = 0;
      spM.color.set(hit ? 0xff5a4a : 0xffc46a);
      const p = spG.attributes.position;
      for (let i = 0; i < SPN; i++) {
        p.setXYZ(i, e.x, e.y + 0.05, e.z);
        const a = Math.random() * TAU,
          v = 1 + Math.random() * 3.4;
        spV[i] = [Math.cos(a) * v, 1.5 + Math.random() * 3.6, Math.sin(a) * v];
      }
      p.needsUpdate = true;
    }
    function stepSparks(dt) {
      if (spT > 0.8) return;
      spT += dt;
      const p = spG.attributes.position;
      for (let i = 0; i < SPN; i++) {
        const q = spV[i];
        q[1] -= 11 * dt;
        p.setXYZ(i, p.getX(i) + q[0] * dt, Math.max(0.03, p.getY(i) + q[1] * dt), p.getZ(i) + q[2] * dt);
      }
      p.needsUpdate = true;
      spM.opacity = Math.max(0, 1 - spT / 0.75);
    }
    const figs = []; /* أماكن كل الشخصيات بآخر لقطة: للطلقة الفورية */
    function shotFx(s) {
      const o = V3(s.o[0], s.o[1], s.o[2]),
        e = V3(s.e[0], s.e[1], s.e[2]);
      if (mode === "snp") o.addScaledVector(e.clone().sub(o).normalize(), 2.2).y -= 0.12; /* ما يغطي الشاشة */
      const L = o.distanceTo(e);
      const tr = new THREE.Mesh(new THREE.CylinderGeometry(0.03, 0.03, L, 6, 1, true), new THREE.MeshBasicMaterial({ color: 0xfff2b0, transparent: true, blending: THREE.AdditiveBlending, depthWrite: false }));
      tr.position.copy(o).lerp(e, 0.5);
      tr.quaternion.setFromUnitVectors(V3(0, 1, 0), e.clone().sub(o).normalize());
      scene.add(tr);
      const pf = new THREE.Mesh(new THREE.SphereGeometry(0.3, 12, 10), new THREE.MeshBasicMaterial({ color: s.k === "h" ? 0xff5a3a : 0xffffff, transparent: true, blending: THREE.AdditiveBlending, depthWrite: false }));
      pf.position.copy(e);
      scene.add(pf);
      sparks(e, !!s.k);
      fx.push({ tr, pf, t: 0 });
    }
    const deadRing = new Map();
    function ring(key, x, z, col) {
      if (deadRing.has(key)) return;
      const m = new THREE.Mesh(new THREE.RingGeometry(0.55, 0.72, 28), new THREE.MeshBasicMaterial({ color: col, transparent: true, opacity: 0.85, depthWrite: false }));
      m.rotation.x = -Math.PI / 2;
      m.position.set(x, 0.03, z);
      scene.add(m);
      deadRing.set(key, m);
    }

    /* ---------------- الكاميرات ---------------- */
    const ZMAX = 8,
      ZMIN = 2; /* السكوب من x2 إلى x8 بتدرج، وx1 = النظرة العامة */
    const S = { y0: Math.atan2(-SNP_POS[0], -SNP_POS[2]), y: 0, p: -0.62, z: 1, last: 4, zs: 1, kick: 0, sx: 0, sy: 0 };
    S.y = S.y0 + 0.17; /* البداية على ممر فاضي، مو على النخلة */
    const snpDir = (y, p) => V3(Math.sin(y) * Math.cos(p), Math.sin(p), Math.cos(y) * Math.cos(p));
    /* السلاح بيد القناص (منظور أول) */
    let vm = null;
    if (mode === "snp") {
      vm = new THREE.Group();
      const r = mkRifle();
      r.rotation.y = Math.PI;
      const skin = new THREE.MeshStandardMaterial({ color: 0x15131c, roughness: 0.75, emissive: 0x0b0a12, emissiveIntensity: 1 });
      const hand = (x, y, z) => {
        const h = new THREE.Mesh(new THREE.SphereGeometry(0.062, 14, 10), skin);
        h.scale.set(1, 0.85, 1.3);
        h.position.set(x, y, z);
        return h;
      };
      const arm = (x0, y0, z0, x1, y1, z1) => {
        const A = V3(x0, y0, z0),
          B = V3(x1, y1, z1);
        const m = new THREE.Mesh(new THREE.CapsuleGeometry(0.055, A.distanceTo(B), 5, 12), skin);
        m.position.copy(A).lerp(B, 0.5);
        m.quaternion.setFromUnitVectors(V3(0, 1, 0), B.clone().sub(A).normalize());
        return m;
      };
      vm.add(r, hand(0, -0.07, -0.6), arm(0, -0.09, -0.58, -0.42, -0.42, 0.1), hand(0.01, -0.13, 0.03), arm(0.02, -0.15, 0.06, 0.2, -0.5, 0.4));
      vm.userData.r = r;
      const mz = new THREE.Sprite(new THREE.SpriteMaterial({ map: haloTex, color: 0xffd27a, transparent: true, opacity: 0, blending: THREE.AdditiveBlending, depthWrite: false }));
      mz.position.set(0, 0.022, -1.75);
      mz.scale.setScalar(0.7);
      vm.add(mz);
      vm.userData.mz = mz;
      const vl = new THREE.PointLight(0xffe2b8, 1.1, 3, 1.6);
      vl.position.set(-0.35, 0.55, 0.25);
      vm.add(vl);
      camera.add(vm);
      scene.add(camera);
    }
    let ovA = 0.7;
    const tpCam = { x: 0, y: 6, z: 10, init: 0 };
    /* المتخفّين البعيدين: تنعيم المواقع */
    const remote = new Map();
    /* غبار الارتطام بالأرض + نجوم الإصابة */
    const thuds = new Map(),
      dust = [];
    function thud(key, s, x, z, pl) {
      let T = thuds.get(key);
      if (!T) thuds.set(key, (T = { a: s > 0.4, b: s > 0.9 }));
      if (!T.a) {
        T.a = true;
        const e = V3(x, 1.1, z);
        sparks(e, true);
      }
      if (!T.b && s > 0.44) {
        T.b = true;
        const l = Math.hypot(x - 15.5, z - 15.5) || 1,
          cx = x + ((x - 15.5) / l) * 1.2,
          cz = z + ((z - 15.5) / l) * 1.2;
        for (let k = 0; k < 12; k++) {
          const a = (k / 12) * Math.PI * 2 + Math.random() * 0.4,
            m = new THREE.Sprite(new THREE.SpriteMaterial({ map: haloTex, color: pl ? 0xe0c4b4 : 0xb8aec4, transparent: true, opacity: 0, depthWrite: false }));
          m.position.set(cx + Math.cos(a) * 0.35, 0.18, cz + Math.sin(a) * 0.35);
          m.userData = { t: 0, vx: Math.cos(a) * (1.2 + Math.random() * 0.8), vz: Math.sin(a) * (1.2 + Math.random() * 0.8), s: 0.5 + Math.random() * 0.4 };
          scene.add(m);
          dust.push(m);
        }
      }
    }
    function stepDust(dt) {
      for (let i = dust.length - 1; i >= 0; i--) {
        const m = dust[i],
          u = m.userData;
        u.t += dt;
        const k = Math.exp(-dt * 3.2);
        m.position.x += (u.vx *= k) * dt;
        m.position.z += (u.vz *= k) * dt;
        m.position.y += 0.25 * dt;
        m.scale.setScalar(u.s * (1 + u.t * 2));
        m.material.opacity = 0.4 * Math.min(1, u.t * 14) * Math.max(0, 1 - u.t / 0.95);
        if (u.t > 0.95) {
          scene.remove(m);
          m.material.dispose();
          dust.splice(i, 1);
        }
      }
    }
    const t0p = performance.now();

    function resize() {
      const w = canvas.clientWidth || 300,
        h = canvas.clientHeight || 300;
      const pr = renderer.getPixelRatio();
      if (canvas.width !== Math.round(w * pr) || canvas.height !== Math.round(h * pr)) renderer.setSize(w, h, false);
      camera.aspect = w / h;
    }

    /* لو الجهاز ما يلحق (أقل من 38 إطار) نخفف دقة الرسم تدريجيًا عشان التصويب يبقى فوري */
    const Q = { t: 0, n: 0, pr: renderer.getPixelRatio() };
    function quality(dt) {
      Q.t += dt;
      Q.n++;
      if (Q.t < 1.5) return;
      const f = Q.n / Q.t;
      Q.t = Q.n = 0;
      if (f < 38 && Q.pr > 0.7 && !document.hidden && ((gl, draw) => {
          /* البطء من كرت الشاشة فعلاً؟ المتصفح أحيانًا يحد الإطارات بنفسه وقتها ما ننزل الجودة */
          const b = new Uint8Array(4), rp = () => gl.readPixels(0, 0, 1, 1, gl.RGBA, gl.UNSIGNED_BYTE, b);
          rp();
          for (let k = 0; k < 3; k++) {
            const a = performance.now();
            draw(), rp();
            const c = performance.now() - a;
            if (c < 13) return false;
            if (c > 40) return true;
          }
          return true;
        })(renderer.getContext(), () => renderer.render(scene, camera))) {
        Q.pr = Math.max(0.7, Q.pr * 0.82);
        renderer.setPixelRatio(Q.pr);
        if (Q.pr < 1 && renderer.shadowMap.autoUpdate) {
          renderer.shadowMap.autoUpdate = false; /* الظلال تتحدث كل كم إطار */
          Q.sh = 1;
        }
      }
    }
    function update(v, c) {
      if (Q.sh && (Q.fr = (Q.fr || 0) + 1) % 3 === 0) renderer.shadowMap.needsUpdate = true;
      resize();
      const now = c.now,
        dt = c.dt;
      const tt = (performance.now() - t0p) / 1000;
      if (!v || !v.seed) {
        renderer.render(scene, camera);
        return;
      }
      const rts = (now - v.t0) / 1000;
      const ts = SIM.warp(rts, v.fx);
      const dq = v.ph === "run" ? SIM.fxOn(v.fx, "dance", rts) : null;
      const dnc = dq ? Math.min(1, (rts - dq.s) / 0.25, (dq.s + dq.d - rts) / 0.25) : 0;
      smokeFx(v, rts, tt, dt);
      scene.userData.amb(tt);
      quality(dt);
      const crowd = SIM.crowd(v.seed, v.n);
      figs.length = 0;
      let idx = 0;
      const dn = v.dn || {};
      /* الآليين */
      for (let i = 0; i < crowd.length; i++) {
        const deadAt = dn[i];
        const s = crowd[i].at(deadAt ? Math.min(ts, SIM.warp((deadAt - v.t0) / 1000, v.fx)) : ts);
        const fs = deadAt ? Math.max(0.001, (now - deadAt) / 1000) : 0;
        if (deadAt) thud("n" + i + deadAt, fs, s.x, s.y);
        /* الآلي ما ينحني قرب أي غرض: اللي ينحني عند الفلوس لاعب حقيقي */
        const nr = (v.items || []).some((q) => Math.hypot(q[2] - s.x, q[3] - s.y) < 2.6);
        let bk = bend.has(i) ? bend.get(i) : nr ? 0 : 1;
        bk += ((nr ? 0 : 1) - bk) * Math.min(1, dt * 8);
        bend.set(i, bk);
        pose(idx++, { dn: deadAt ? 0 : dnc, bk: bk * (1 - dnc), x: s.x, z: s.y, h: s.h, ph: (s.d * Math.PI * 2) / 0.62, w: s.k === "walk" ? (s.e ?? 1) * (1 - dnc) : 0, pk: s.pk, lk: s.lk, fs, t: tt, sd: i * 1.7 });
        if (!deadAt) figs.push([s.x, s.y]);
        if (deadAt) ring("n" + i, s.x, s.y, 0x9a9aaa);
      }
      /* المتخفّين */
      /* دوائر الصفير والكشّاف */
      const pk0 = new Set();
      (v.png || []).forEach((q) => {
        const u = (now - q.t) / 4500;
        if (u < 0 || u > 1) return;
        pk0.add(q.i);
        let g = pings.get(q.i);
        if (!g) {
          const col = q.k === "s" ? 0xff3b4e : 0x5ee8ff;
          g = new THREE.Group();
          const m = (ge, op) => {
            const e = new THREE.Mesh(ge, new THREE.MeshBasicMaterial({ color: col, transparent: true, opacity: op, depthWrite: false, depthTest: false, toneMapped: false }));
            e.rotation.x = -Math.PI / 2;
            e.userData.op = op;
            e.renderOrder = 3;
            g.add(e);
            return e;
          };
          m(new THREE.CircleGeometry(q.r, 56), 0.16);
          m(new THREE.RingGeometry(q.r - 0.12, q.r, 64), 0.95);
          g.userData.w = m(new THREE.RingGeometry(q.r - 0.3, q.r, 64), 0.5);
          g.position.set(q.x, 0.05, q.y);
          scene.add(g);
          pings.set(q.i, g);
        }
        const f = Math.min(1, u * 14, (1 - u) * 6);
        g.children.forEach((e) => (e.material.opacity = e.userData.op * f));
        g.userData.w.scale.setScalar((u * 4) % 1);
      });
      pings.forEach((g, i) => {
        if (!pk0.has(i)) scene.remove(g), pings.delete(i);
      });
      let nRed = 0;
      (v.hid || []).forEach((H) => {
        const [sl, x, y, h, run, pk, dead, ht, dd, red] = H;
        let P;
        if (c.loc && c.me && c.me.s === sl) {
          const L = c.loc;
          if (dead) {
            L.x = x;
            L.y = y;
          }
          L.ph = (L.ph || 0) + (Math.max(0, L.d - (L.pd || 0)) * Math.PI * 2) / (L.run ? 1.15 : 0.62);
          L.pd = L.d;
          P = { x: L.x, z: L.y, h: L.h, ph: L.ph, w: Math.min(1, L.sp / 1.2), run: L.run && L.sp > 2 ? 1 : 0, pk: L.dig ? SIM.digPk((now - L.dig.t0) / 1000, L.dig.d / 1000) : 0, lk: L.sp < 0.2 ? 0.4 : 0 };
        } else {
          let R = remote.get(sl);
          if (!R) {
            R = { buf: [], x, y, h, d: 0, sp: 0 };
            remote.set(sl, R);
          }
          if (!R.buf.length || R.buf[R.buf.length - 1].t !== ht) {
            R.buf.push({ t: ht, x, y, h });
            if (R.buf.length > 8) R.buf.shift();
          }
          /* نعرض الموقع قبل 320ms مع تنعيم (عشان الحركة تطلع سلسة مثل الآليين) */
          const rt = now - 320;
          const B = R.buf;
          let tx = B[B.length - 1].x,
            ty = B[B.length - 1].y;
          for (let k = B.length - 1; k > 0; k--) {
            if (B[k - 1].t <= rt) {
              const a = B[k - 1],
                b = B[k];
              const u = Math.max(0, Math.min(1, (rt - a.t) / Math.max(1, b.t - a.t)));
              tx = a.x + (b.x - a.x) * u;
              ty = a.y + (b.y - a.y) * u;
              break;
            }
          }
          if (dead) {
            tx = x;
            ty = y;
          }
          const k = Math.min(1, dt * 12);
          const nx = R.x + (tx - R.x) * k,
            ny = R.y + (ty - R.y) * k;
          const md = Math.hypot(nx - R.x, ny - R.y);
          R.d += md;
          R.ph = (R.ph || 0) + (md * Math.PI * 2) / (R.sp > 2.2 ? 1.15 : 0.62);
          const sp = md / Math.max(dt, 1e-3);
          R.sp += (sp - R.sp) * Math.min(1, dt * 6);
          if (md > 0.004) R.h = SIM.lerpA(R.h, Math.atan2(nx - R.x, ny - R.y), Math.min(1, dt * 8));
          else R.h = SIM.lerpA(R.h, h, Math.min(1, dt * 3));
          R.x = nx;
          R.y = ny;
          P = { x: R.x, z: R.y, h: R.h, ph: R.ph, w: Math.min(1, R.sp / 1.1), run: R.sp > 2.2 ? 1 : 0, pk: pk && dd ? SIM.digPk((now - pk) / 1000, dd / 1000) : 0, lk: R.sp < 0.2 ? 0.4 : 0 };
        }
        P.fs = dead ? Math.max(0.001, (now - dead) / 1000) : 0;
        if (dead) thud("h" + sl + dead, P.fs, P.x, P.z, 1);
        P.dn = !dead && !P.pk ? dnc * Math.max(0, 1 - P.w * 3) : 0; /* الواقف يرقص لحاله، واللي يمشي أو ياخذ غرض ما يرقص */
        P.t = tt;
        P.sd = 50 + sl * 3.1;
        if (red && !dead && now < red + 3000 && nRed < 4) pose(nRed++, P, [reds, redX]);
        else pose(idx++, P);
        if (!dead) figs.push([P.x, P.z]);
        if (dead) ring("h" + sl, P.x, P.z, 0xff3a4a);
      });
      [...reds, ...redX].forEach((p) => {
        p.count = nRed;
        p.instanceMatrix.needsUpdate = true;
        if (p.userData.b) p.userData.b.needsUpdate = true;
      });
      parts.forEach((p) => {
        p.count = idx;
        p.instanceMatrix.needsUpdate = true;
        if (p.userData.b) p.userData.b.needsUpdate = true;
      });
      /* الأغراض */
      const live = new Set();
      (v.items || []).forEach(([id, k, x, y, z]) => {
        live.add(id);
        let g = items.get(id);
        if (!g) {
          g = mkItem(k);
          g.userData.dr = z ? 1 + Math.random() * 0.8 : 0;
          items.set(id, g);
        }
        g.userData.dr = Math.max(0, g.userData.dr - dt * 0.9); /* كوينز المطر تنزل من السما */
        g.position.set(x, 0.5 + Math.sin(tt * 2 + id) * 0.07 + g.userData.dr * 9, y);
        g.userData.body.rotation.y = tt * 1.6 + id;
      });
      items.forEach((g, id) => {
        if (!live.has(id)) {
          scene.remove(g);
          items.delete(id);
        }
      });
      /* الطلقات */
      (v.shots || []).forEach((s) => {
        if (shotsSeen.has(s.id)) return;
        shotsSeen.add(s.id);
        if (mode !== "snp" && now - s.at < 3000) shotFx(s); /* طلقة القناص نفسه انعرضت عنده لحظة الضغطة */
      });
      stepSparks(dt);
      stepDust(dt);
      for (let i = fx.length - 1; i >= 0; i--) {
        const F = fx[i];
        F.t += dt;
        F.tr.material.opacity = Math.max(0, 1 - F.t / 0.35);
        F.pf.material.opacity = Math.max(0, 1 - F.t / 0.7);
        F.pf.scale.setScalar(1 + F.t * 4);
        if (F.t > 0.8) {
          scene.remove(F.tr, F.pf);
          fx.splice(i, 1);
        }
      }
      /* القناص والليزر (يشوفه المتخفّين والمشاهدين) */
      const running = v.ph === "run" && now >= v.t0;
      const A = v.aim || { y: S.y0, p: -0.5 };
      if (v.snx) snp.visible = laser.visible = dot.visible = false; /* خرج القناص */
      else if (mode !== "snp") {
        snp.visible = true;
        snp.rotation.y = SIM.lerpA(snp.rotation.y, A.y, Math.min(1, dt * 6));
        snp.userData.gun.rotation.x = -A.p * 0.9;
        const o = V3(15.2, 10.95, 15.2);
        const d = snpDir(snp.rotation.y, A.p);
        if (running && d.y < -0.02) {
          const L = -o.y / d.y;
          const e = o.clone().addScaledVector(d, L);
          laser.visible = dot.visible = true;
          laser.position.copy(o).lerp(e, 0.5);
          laser.scale.set(1, L, 1);
          laser.quaternion.setFromUnitVectors(V3(0, 1, 0), d);
          laserM.opacity = 0.55 + Math.sin(tt * 9) * 0.15;
          dot.position.set(e.x, 0.04, e.z);
        } else laser.visible = dot.visible = false;
      } else {
        snp.visible = false;
        laser.visible = dot.visible = false;
      }
      /* الكاميرا */
      const camMode = mode === "tp" && c.loc && !c.loc.dead ? "tp" : mode === "snp" ? "snp" : "ov";
      if (camMode === "tp") {
        const L = c.loc;
        /* كاميرا الكتف: تدور حول اللاعب بالماوس/الإصبع، وتقرب لو وراها جدار أو كشك */
        const pt = L.camP == null ? 0.34 : L.camP;
        const cp = Math.cos(pt);
        const fx0 = Math.sin(L.camY),
          fz0 = Math.cos(L.camY);
        const sx = -fx0 * cp,
          sz = -fz0 * cp,
          sy = Math.sin(pt);
        const k = tpCam.init ? 1 - Math.exp(-dt * 16) : 1;
        tpCam.x += (L.x - tpCam.x) * k;
        tpCam.z += (L.y - tpCam.z) * k;
        const ty = 1.62,
          lim = 14.3;
        let back = 4.6;
        if (sx > 1e-3) back = Math.min(back, (lim - tpCam.x) / sx);
        if (sx < -1e-3) back = Math.min(back, (-lim - tpCam.x) / sx);
        if (sz > 1e-3) back = Math.min(back, (lim - tpCam.z) / sz);
        if (sz < -1e-3) back = Math.min(back, (-lim - tpCam.z) / sz);
        for (let q = 0.6; q < back; q += 0.2) {
          const qx = tpCam.x + sx * q,
            qz = tpCam.z + sz * q,
            qy = ty + sy * q;
          if (qy < 3.1 && SIM.OBS.some((o) => o.k === "stall" && Math.abs(qx - o.x) < o.w / 2 + 0.35 && Math.abs(qz - o.y) < o.h / 2 + 0.35)) {
            back = q - 0.2;
            break;
          }
        }
        back = Math.max(1.1, back);
        if (!tpCam.init) {
          tpCam.b = back;
          tpCam.init = 1;
        }
        tpCam.b += (back - tpCam.b) * (back < tpCam.b ? Math.min(1, dt * 18) : Math.min(1, dt * 4));
        const rs = 0.38; /* إزاحة بسيطة لليمين */
        const ox = -fz0 * rs,
          oz = fx0 * rs;
        camera.position.set(tpCam.x + sx * tpCam.b + ox, Math.max(0.35, ty + sy * tpCam.b), tpCam.z + sz * tpCam.b + oz);
        const fv = (camera.aspect < 0.8 ? 68 : 58) + (L.run && L.sp > 2 ? 5 : 0);
        camera.fov += (fv - camera.fov) * Math.min(1, dt * 7);
        camera.lookAt(tpCam.x + ox + fx0 * cp * 3, ty - sy * 3, tpCam.z + oz + fz0 * cp * 3);
      } else if (camMode === "snp") {
        S.kick = Math.max(0, S.kick - dt * 4);
        /* x1: زاوية رؤية أفقية ~78° مهما كان شكل الشاشة (الجوال الطولي يشوف الساحة كاملة) */
        const base = Math.min(100, Math.max(50, (2 * Math.atan(Math.tan((78 * Math.PI) / 360) / camera.aspect) * 180) / Math.PI));
        S.zs += (S.z - S.zs) * (1 - Math.exp(-dt * 11));
        camera.fov = (2 * Math.atan(Math.tan((base * Math.PI) / 360) / S.zs) * 180) / Math.PI;
        camera.position.set(SNP_POS[0], SNP_POS[1], SNP_POS[2]);
        /* نَفَس خفيف جدًا وقت السكوب (الطلقة تروح لوسط العلامة بالضبط) */
        const am = S.z > 1 ? 0.0016 : 0;
        S.sx = Math.sin(tt * 0.9) * am;
        S.sy = Math.sin(tt * 1.45 + 1) * am * 0.8;
        const d = snpDir(S.y + S.sx, S.p + S.sy + S.kick * S.kick * (S.z > 1 ? 0.1 / S.z : 0.05));
        camera.lookAt(camera.position.clone().add(d));
        if (vm) {
          /* السلاح يرتفع لعين اللاعب وقت فتح السكوب ثم يختفي ورا العدسة */
          const u = Math.max(0, Math.min(1, (S.zs - 1) / 0.7));
          vm.visible = S.zs < 1.75;
          const prt = camera.aspect < 0.8;
          const sc = Math.tan((camera.fov * Math.PI) / 360) / Math.tan((50 * Math.PI) / 360);
          vm.scale.set(sc, sc, 1);
          const bx = prt ? 0.15 : 0.34,
            by = prt ? -0.3 : -0.31;
          const rel = Math.max(0, ((c.rel || 0) - now) / (c.reload || 1100));
          const br = rel > 0 ? Math.sin(Math.min(1, rel) * Math.PI) : 0;
          vm.position.set((bx + (0 - bx) * u) * sc, (by + (-0.13 - by) * u + Math.sin(tt * 1.3) * 0.004 - br * 0.03) * sc, -0.62 - (1 - u) * 0.2 + S.kick * 0.14);
          vm.rotation.set(0.03 + S.kick * 0.09, (1 - u) * 0.07, -br * 0.16);
          vm.userData.mz.material.opacity = S.kick > 0.6 ? 1 : 0;
          vm.userData.r.userData.bolt.position.z = 0.02 - br * 0.1;
        }
      } else {
        ovA += dt * 0.04;
        const r = 27;
        camera.position.set(Math.sin(ovA) * r, 19, Math.cos(ovA) * r);
        camera.fov = 52;
        camera.lookAt(0, 0, 0);
      }
      camera.updateProjectionMatrix();
      renderer.render(scene, camera);
    }

    return {
      update,
      snpAim: () => ({ y: +S.y.toFixed(3), p: +S.p.toFixed(3), z: +S.z.toFixed(1) }),
      snpLook(dx, dy) {
        const k = (0.0042 * camera.fov) / 58;
        S.y -= dx * k;
        S.p -= dy * k;
        S.y = Math.max(S.y0 - 0.95, Math.min(S.y0 + 0.95, S.y));
        S.p = Math.max(-1.3, Math.min(-0.1, S.p));
      },
      /* التقريب: رقم من 1 (نظرة عامة) إلى 8، وأقل من 2 يقفل السكوب */
      snpSet(z) {
        z = Math.min(ZMAX, z);
        S.z = z < ZMIN - 0.01 ? 1 : z;
        if (S.z > 1) S.last = S.z;
        return S.z;
      },
      snpToggle: () => (S.z = S.z > 1 ? 1 : S.last),
      snpZ: () => S.z,
      /* أثر الطلقة فورًا على شاشة القناص. يرجّع true لو جت على شخصية */
      snpLocal(s) {
        S.kick = 1;
        let t = Infinity;
        figs.forEach(([x, z]) => (t = Math.min(t, SIM.rayBody(s.o, s.d, x, z, 0))));
        const hit = isFinite(t);
        if (!hit) t = s.d[1] < -1e-3 ? -s.o[1] / s.d[1] : 60;
        shotFx({ o: s.o, e: s.o.map((q, i) => q + s.d[i] * t), k: hit ? "h" : "" });
        return hit;
      },
      snpShot() {
        const d = snpDir(S.y + S.sx, S.p + S.sy);
        return { o: SNP_POS.slice(), d: [+d.x.toFixed(5), +d.y.toFixed(5), +d.z.toFixed(5)] };
      },
      ovLook(dx) {
        ovA -= dx * 0.006;
      },
      localPick() {},
      setMode(m) {
        mode = m;
      },
      dispose() {
        renderer.dispose();
      },
    };
  }
  window.HNT3D = { create };
})();
