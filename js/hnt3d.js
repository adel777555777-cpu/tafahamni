/* صائد المتخفّين — المشهد ثلاثي الأبعاد (Three.js r158)
   • مدينة ليلية كرتونية: ساحة مركزية بنافورة، نخيل، أكشاك، مقاعد، أحواض نباتات، صناديق، ومباني بنوافذ مضيئة.
   • الحشد: كل الشخصيات (الآلية والحقيقية) نفس المجسم بالضبط، مرسومة بـ InstancedMesh (6 أجزاء = 6 أوامر رسم بس
     مهما كان العدد). لكل شخصية هيكل: حوض ← رجلين، جذع ← راس + ذراعين، وحركات: وقوف وتنفس، مشي/جري بخطوات
     مربوطة بالمسافة (بدون انزلاق)، التفات، تلفّت، التقاط، سقوط عند الإصابة.
   • الكاميرات: «tp» خلف المتخفّي، «snp» القناص من السطح مع منظار x1/x2/x4، «ov» مشاهدة عامة. */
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
    renderer.toneMappingExposure = 1.15;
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
    scene.add(new THREE.HemisphereLight(0xa592e6, 0x2c2040, 0.85));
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
    function merged(parts) {
      const pos = [],
        nor = [],
        col = [];
      const c = new THREE.Color();
      parts.forEach(([geo, hex, mtx]) => {
        let g = geo.index ? geo.toNonIndexed() : geo.clone();
        if (mtx) g.applyMatrix4(mtx);
        const P = g.attributes.position.array,
          Nn = g.attributes.normal.array;
        c.setHex(hex);
        for (let i = 0; i < P.length; i++) {
          pos.push(P[i]);
          nor.push(Nn[i]);
        }
        for (let i = 0; i < P.length / 3; i++) col.push(c.r, c.g, c.b);
      });
      const out = new THREE.BufferGeometry();
      out.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3));
      out.setAttribute("normal", new THREE.Float32BufferAttribute(nor, 3));
      out.setAttribute("color", new THREE.Float32BufferAttribute(col, 3));
      return out;
    }
    const mt = (x, y, z, sx, sy, sz, rx, ry, rz) => {
      const m = new THREE.Matrix4();
      m.compose(V3(x, y, z), new THREE.Quaternion().setFromEuler(new THREE.Euler(rx || 0, ry || 0, rz || 0)), V3(sx || 1, sy || 1, sz || 1));
      return m;
    };
    const HOOD = 0x2d2c3a,
      HOOD2 = 0x24232f,
      PANT = 0x1c1b24,
      SKIN = 0xf0bf98,
      CAP = 0xf2efe8,
      SHOE = 0xf4f4f4,
      SOLE = 0x3a3a44,
      EYE = 0x1a1420;
    const capTop = new THREE.SphereGeometry(0.3, 18, 10, 0, TAU, 0, Math.PI / 2);
    const GEO = {
      torso: merged([
        [new THREE.CapsuleGeometry(0.3, 0.2, 6, 16), HOOD, mt(0, 0.33, 0, 1, 1, 0.9)],
        [new THREE.SphereGeometry(0.21, 12, 8), HOOD, mt(0, 0.58, -0.16, 1.35, 0.75, 0.9)],
        [new THREE.BoxGeometry(0.36, 0.13, 0.06), HOOD2, mt(0, 0.2, 0.26)],
        [new THREE.CylinderGeometry(0.008, 0.008, 0.16, 4), CAP, mt(-0.06, 0.58, 0.26)],
        [new THREE.CylinderGeometry(0.008, 0.008, 0.16, 4), CAP, mt(0.06, 0.58, 0.26)],
        [new THREE.CylinderGeometry(0.28, 0.27, 0.16, 16), PANT, mt(0, 0.04, 0)],
      ]),
      head: merged([
        [new THREE.SphereGeometry(0.28, 20, 14), SKIN, mt(0, 0.22, 0)],
        [new THREE.SphereGeometry(0.07, 8, 6), SKIN, mt(-0.27, 0.2, 0)],
        [new THREE.SphereGeometry(0.07, 8, 6), SKIN, mt(0.27, 0.2, 0)],
        [new THREE.SphereGeometry(0.035, 8, 6), EYE, mt(-0.09, 0.24, 0.25)],
        [new THREE.SphereGeometry(0.035, 8, 6), EYE, mt(0.09, 0.24, 0.25)],
        [new THREE.SphereGeometry(0.045, 8, 6), 0xe0a07a, mt(0, 0.17, 0.28)],
        [capTop, CAP, mt(0, 0.25, 0, 1.02, 0.95, 1.02)],
        [new THREE.BoxGeometry(0.36, 0.035, 0.26), CAP, mt(0, 0.27, 0.3, 1, 1, 1, 0.12)],
        [new THREE.CylinderGeometry(0.3, 0.3, 0.05, 18), CAP, mt(0, 0.26, 0, 1.02, 1, 1.02)],
      ]),
      arm: merged([
        [new THREE.CapsuleGeometry(0.085, 0.24, 4, 10), HOOD, mt(0, -0.19, 0)],
        [new THREE.SphereGeometry(0.085, 10, 8), SKIN, mt(0, -0.4, 0)],
      ]),
      leg: merged([
        [new THREE.CapsuleGeometry(0.1, 0.22, 4, 10), PANT, mt(0, -0.2, 0)],
        [new THREE.SphereGeometry(0.12, 12, 8), SHOE, mt(0, -0.44, 0.05, 1, 0.6, 1.5)],
        [new THREE.BoxGeometry(0.2, 0.04, 0.34), SOLE, mt(0, -0.49, 0.05)],
      ]),
    };
    const CAPN = 48;
    const charMat = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.7 });
    const parts = ["torso", "head", "armL", "armR", "legL", "legR"].map((k) => {
      const im = new THREE.InstancedMesh(GEO[k.replace(/[LR]$/, "")], charMat, CAPN);
      im.castShadow = true;
      im.receiveShadow = true;
      im.count = 0;
      im.frustumCulled = false;
      im.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
      scene.add(im);
      return im;
    });
    /* هيكل وهمي لحساب مصفوفات كل جزء */
    const RIG = { root: new THREE.Object3D(), torso: new THREE.Object3D(), head: new THREE.Object3D(), armL: new THREE.Object3D(), armR: new THREE.Object3D(), legL: new THREE.Object3D(), legR: new THREE.Object3D() };
    RIG.root.add(RIG.torso, RIG.legL, RIG.legR);
    RIG.torso.add(RIG.head, RIG.armL, RIG.armR);
    RIG.head.position.set(0, 0.62, 0);
    RIG.armL.position.set(-0.33, 0.47, 0);
    RIG.armR.position.set(0.33, 0.47, 0);
    RIG.legL.position.set(-0.13, 0.5, 0);
    RIG.legR.position.set(0.13, 0.5, 0);
    const PORD = ["torso", "head", "armL", "armR", "legL", "legR"];
    /* P = {x,z,h, ph(طور الخطوة), w(قوة المشي 0..1), run, pk(0..1), lk(تلفّت), f(سقوط 0..1), t, sd} */
    function pose(i, P) {
      const r = RIG;
      const fall = P.f || 0;
      r.root.position.set(P.x, 0, P.z);
      r.root.rotation.set(0, P.h, 0);
      r.root.rotation.order = "YXZ";
      r.root.rotation.x = -1.45 * fall;
      r.root.position.y = fall * 0.12;
      const w = P.w || 0,
        run = P.run || 0;
      const A = (0.55 + 0.3 * run) * w;
      const sw = Math.sin(P.ph || 0) * A;
      const c = P.pk ? Math.sin(Math.min(1, P.pk) * Math.PI) : 0;
      const bob = Math.abs(Math.cos(P.ph || 0)) * 0.045 * w - c * 0.14;
      r.torso.position.set(0, 0.5 + bob, 0);
      r.torso.rotation.set(0.07 * w + 0.16 * run * w + 0.75 * c, 0, Math.sin(P.ph || 0) * 0.04 * w);
      const br = 1 + Math.sin(P.t * 2.1 + P.sd) * 0.012 * (1 - w);
      r.torso.scale.set(1, br, 1);
      r.head.rotation.set(-0.05 * w + 0.35 * c, Math.sin(P.t * 1.25 + P.sd) * 0.75 * (P.lk || 0), 0);
      r.legL.rotation.set(sw - 0.35 * c, 0, 0);
      r.legR.rotation.set(-sw + 0.25 * c, 0, 0);
      r.armL.rotation.set(-sw * 0.85 - 1.1 * c - (fall ? 1.2 * fall : 0), 0, -0.1 - fall * 0.6);
      r.armR.rotation.set(sw * 0.85 - 1.1 * c - (fall ? 1.2 * fall : 0), 0, 0.1 + fall * 0.6);
      r.root.updateMatrixWorld(true);
      for (let k = 0; k < 6; k++) parts[k].setMatrixAt(i, r[PORD[k]].matrixWorld);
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
      const gun = new THREE.Group();
      gun.position.set(0.15, 0.95, 0.2);
      const gb = new THREE.Mesh(new THREE.BoxGeometry(0.1, 0.12, 0.8), M(0x2a2a30, { metalness: 0.5 }));
      gb.position.z = 0.3;
      const br = new THREE.Mesh(new THREE.CylinderGeometry(0.025, 0.025, 0.8, 8), M(0x2a2a30, { metalness: 0.5 }));
      br.rotation.x = Math.PI / 2;
      br.position.z = 1.0;
      const scp = new THREE.Mesh(new THREE.CylinderGeometry(0.045, 0.045, 0.35, 10), M(0x111111));
      scp.rotation.x = Math.PI / 2;
      scp.position.set(0, 0.11, 0.3);
      gun.add(gb, br, scp);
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

    /* ---------------- مؤثرات الطلقات ---------------- */
    const fx = [];
    const shotsSeen = new Set();
    function shotFx(s) {
      const o = V3(s.o[0], s.o[1], s.o[2]),
        e = V3(s.e[0], s.e[1], s.e[2]);
      const L = o.distanceTo(e);
      const tr = new THREE.Mesh(new THREE.CylinderGeometry(0.03, 0.03, L, 6, 1, true), new THREE.MeshBasicMaterial({ color: 0xfff2b0, transparent: true, blending: THREE.AdditiveBlending, depthWrite: false }));
      tr.position.copy(o).lerp(e, 0.5);
      tr.quaternion.setFromUnitVectors(V3(0, 1, 0), e.clone().sub(o).normalize());
      scene.add(tr);
      const pf = new THREE.Mesh(new THREE.SphereGeometry(0.3, 12, 10), new THREE.MeshBasicMaterial({ color: s.k === "h" ? 0xff5a3a : 0xffffff, transparent: true, blending: THREE.AdditiveBlending, depthWrite: false }));
      pf.position.copy(e);
      scene.add(pf);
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
    const ZO = [1, 2, 4];
    const S = { y0: Math.atan2(-SNP_POS[0], -SNP_POS[2]), y: 0, p: -0.5, zi: 0, kick: 0 };
    S.y = S.y0;
    const snpDir = (y, p) => V3(Math.sin(y) * Math.cos(p), Math.sin(p), Math.cos(y) * Math.cos(p));
    let ovA = 0.7;
    const tpCam = { x: 0, y: 6, z: 10, init: 0 };
    /* المتخفّين البعيدين: تنعيم المواقع */
    const remote = new Map();
    const t0p = performance.now();

    function resize() {
      const w = canvas.clientWidth || 300,
        h = canvas.clientHeight || 300;
      const pr = renderer.getPixelRatio();
      if (canvas.width !== Math.round(w * pr) || canvas.height !== Math.round(h * pr)) renderer.setSize(w, h, false);
      camera.aspect = w / h;
    }

    function update(v, c) {
      resize();
      const now = c.now,
        dt = c.dt;
      const tt = (performance.now() - t0p) / 1000;
      if (!v || !v.seed) {
        renderer.render(scene, camera);
        return;
      }
      const ts = (now - v.t0) / 1000;
      const crowd = SIM.crowd(v.seed, v.n);
      let idx = 0;
      const dn = v.dn || {};
      /* الآليين */
      for (let i = 0; i < crowd.length; i++) {
        const deadAt = dn[i];
        const s = crowd[i].at(deadAt ? Math.min(ts, (deadAt - v.t0) / 1000) : ts);
        const f = deadAt ? Math.min(1, Math.max(0, (now - deadAt) / 500)) : 0;
        pose(idx++, { x: s.x, z: s.y, h: s.h, ph: (s.d * Math.PI) / 0.6, w: s.k === "walk" ? s.e ?? 1 : 0, pk: s.pk, lk: s.lk, f: f * f * (3 - 2 * f), t: tt, sd: i * 1.7 });
        if (deadAt) ring("n" + i, s.x, s.y, 0x9a9aaa);
      }
      /* المتخفّين */
      (v.hid || []).forEach((H) => {
        const [sl, x, y, h, run, pk, dead, ht] = H;
        let P;
        if (c.loc && c.me && c.me.s === sl) {
          const L = c.loc;
          if (dead) {
            L.x = x;
            L.y = y;
          }
          L.ph = (L.d * Math.PI) / 0.6;
          P = { x: L.x, z: L.y, h: L.h, ph: L.ph, w: Math.min(1, L.sp / 1.2), run: L.run && L.sp > 2 ? 1 : 0, pk: L.pk && now - L.pk < 1100 ? (now - L.pk) / 1100 : 0, lk: L.sp < 0.2 ? 0.4 : 0 };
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
          const sp = md / Math.max(dt, 1e-3);
          R.sp += (sp - R.sp) * Math.min(1, dt * 6);
          if (md > 0.004) R.h = SIM.lerpA(R.h, Math.atan2(nx - R.x, ny - R.y), Math.min(1, dt * 8));
          else R.h = SIM.lerpA(R.h, h, Math.min(1, dt * 3));
          R.x = nx;
          R.y = ny;
          P = { x: R.x, z: R.y, h: R.h, ph: (R.d * Math.PI) / 0.6, w: Math.min(1, R.sp / 1.1), run: R.sp > 2.2 ? 1 : 0, pk: pk && now - pk < 1100 ? (now - pk) / 1100 : 0, lk: R.sp < 0.2 ? 0.4 : 0 };
        }
        const f = dead ? Math.min(1, Math.max(0, (now - dead) / 500)) : 0;
        P.f = f * f * (3 - 2 * f);
        P.t = tt;
        P.sd = 50 + sl * 3.1;
        pose(idx++, P);
        if (dead) ring("h" + sl, P.x, P.z, 0xff3a4a);
      });
      parts.forEach((p) => {
        p.count = idx;
        p.instanceMatrix.needsUpdate = true;
      });
      /* الأغراض */
      const live = new Set();
      (v.items || []).forEach(([id, k, x, y]) => {
        if (c.gone[id]) return;
        live.add(id);
        let g = items.get(id);
        if (!g) {
          g = mkItem(k);
          items.set(id, g);
        }
        g.position.set(x, 0.5 + Math.sin(tt * 2 + id) * 0.07, y);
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
        if (now - s.at < 3000) shotFx(s);
        if (mode === "snp") S.kick = 1;
      });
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
      if (mode !== "snp") {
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
        /* الكاميرا خلف اللاعب، وتقرب (وترتفع) لو وراه جدار عشان ما تدخل المباني */
        const sx = -Math.sin(L.camY),
          sz = -Math.cos(L.camY);
        let back = 4.4;
        const lim = 14.3;
        if (sx > 1e-3) back = Math.min(back, (lim - L.x) / sx);
        if (sx < -1e-3) back = Math.min(back, (-lim - L.x) / sx);
        if (sz > 1e-3) back = Math.min(back, (lim - L.y) / sz);
        if (sz < -1e-3) back = Math.min(back, (-lim - L.y) / sz);
        back = Math.max(1.2, back);
        const up = 2.7 + (4.4 - back) * 0.55;
        const cx = L.x + sx * back,
          cz = L.y + sz * back;
        if (!tpCam.init) {
          Object.assign(tpCam, { x: cx, y: up, z: cz, init: 1 });
        }
        const k = Math.min(1, dt * 6);
        tpCam.x += (cx - tpCam.x) * k;
        tpCam.z += (cz - tpCam.z) * k;
        tpCam.y += (up - tpCam.y) * k;
        camera.position.set(tpCam.x, tpCam.y, tpCam.z);
        camera.fov = 60;
        camera.lookAt(L.x + Math.sin(L.camY) * 2.2, 1.0, L.y + Math.cos(L.camY) * 2.2);
      } else if (camMode === "snp") {
        S.kick = Math.max(0, S.kick - dt * 4);
        /* x1: زاوية رؤية أفقية ~78° مهما كان شكل الشاشة (الجوال الطولي يشوف الساحة كاملة) */
        const base = Math.min(100, Math.max(50, (2 * Math.atan(Math.tan((78 * Math.PI) / 360) / camera.aspect) * 180) / Math.PI));
        const fov = base / ZO[S.zi];
        camera.fov += (fov - camera.fov) * Math.min(1, dt * 10);
        camera.position.set(SNP_POS[0], SNP_POS[1], SNP_POS[2]);
        const d = snpDir(S.y, S.p + S.kick * 0.04);
        camera.lookAt(camera.position.clone().add(d));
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
      snpAim: () => ({ y: +S.y.toFixed(3), p: +S.p.toFixed(3), z: ZO[S.zi] }),
      snpLook(dx, dy) {
        const k = (0.0042 * camera.fov) / 58;
        S.y -= dx * k;
        S.p -= dy * k;
        S.y = Math.max(S.y0 - 0.95, Math.min(S.y0 + 0.95, S.y));
        S.p = Math.max(-1.3, Math.min(-0.1, S.p));
      },
      snpZoom(dir) {
        if (dir) S.zi = Math.max(0, Math.min(ZO.length - 1, S.zi + dir));
        else S.zi = (S.zi + 1) % ZO.length;
        return ZO[S.zi];
      },
      snpShot() {
        const d = snpDir(S.y, S.p);
        return { o: SNP_POS.slice(), d: [+d.x.toFixed(4), +d.y.toFixed(4), +d.z.toFixed(4)] };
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
