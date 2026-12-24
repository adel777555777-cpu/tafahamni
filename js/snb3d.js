/* معركة القناصين — ساحة سوق ليلية ثلاثية الأبعاد (Three.js r158) + كاميرا الشخص الثالث + أنيميشن السلاح.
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
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, mob ? 1.5 : 1.75));
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.15;
    renderer.shadowMap.enabled = true;
    renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    const scene = new THREE.Scene();
    scene.background = new THREE.Color(0x1d1238);
    scene.fog = new THREE.Fog(0x2a1840, 34, 80);
    const camera = new THREE.PerspectiveCamera(60, 1, 0.1, 160);
    const V3 = (x, y, z) => new THREE.Vector3(x, y, z);
    scene.add(new THREE.HemisphereLight(0xb9a8ff, 0x6a3a22, 1.25));
    const sun = new THREE.DirectionalLight(0xffd9b0, 1.9);
    sun.position.set(10, 24, 8);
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

    /* ---------------- الأرض ---------------- */
    const paveT = ctex(256, 256, (c) => {
      const R = rng(3);
      c.fillStyle = "#3b2c4a";
      c.fillRect(0, 0, 256, 256);
      for (let y = 0; y < 8; y++)
        for (let x = -1; x < 8; x++) {
          const l = 30 + R() * 14;
          c.fillStyle = `hsl(${265 + R() * 25},18%,${l}%)`;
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
    const houseM = [winT("#a8765e", 11), winT("#8d6a86", 23)].map((t) => std({ map: t, emissive: 0xffffff, emissiveMap: t, emissiveIntensity: 0.22 }));
    const roofM = std({ color: 0x5a3a44 }),
      trimM = std({ color: 0xd9a06a }),
      woodM = std({ color: 0x8a5630, roughness: 0.75 }),
      stoneM = std({ color: 0xb59fa6 }),
      wallM = std({ color: 0x9c7b74 }),
      ironM = std({ color: 0x2f2b38, metalness: 0.6, roughness: 0.45 }),
      lampM = new THREE.MeshBasicMaterial({ color: GL(0xffb43c, 2), toneMapped: false }),
      waterM = new THREE.MeshBasicMaterial({ color: GL(0x49c8ff, 1.5), transparent: true, opacity: 0.8, toneMapped: false }),
      leafM = std({ color: 0x2f8f4a, roughness: 0.7, side: THREE.DoubleSide }),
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
        spray = new THREE.Points(g, new THREE.PointsMaterial({ color: GL(0x8fe0ff, 1.8), size: 0.09, toneMapped: false }));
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

    /* ---------------- الشخصيات والسلاح ---------------- */
    const CH = window.TFM_CHAR,
      chars = new Map();
    function rifle(c, col) {
      const g = c.gun;
      while (g.children.length) g.remove(g.children[0]);
      const dk = std({ color: 0x23242e, roughness: 0.4, metalness: 0.45 }),
        ac = new THREE.MeshBasicMaterial({ color: col, toneMapped: false });
      box(0.075, 0.1, 0.34, dk, 0, 0, 0.02, g);
      box(0.06, 0.13, 0.2, woodM, 0, -0.035, -0.22, g);
      const br = cyl(0.022, 0.022, 0.46, dk, 0, 0.015, 0.4, g, 8);
      br.rotation.x = Math.PI / 2;
      const sc = cyl(0.038, 0.038, 0.22, dk, 0, 0.11, 0.04, g, 10);
      sc.rotation.x = Math.PI / 2;
      box(0.02, 0.05, 0.02, dk, 0, 0.07, 0.04, g, 0);
      cyl(0.04, 0.04, 0.012, ac, 0, 0.11, 0.155, g, 10).rotation.x = Math.PI / 2;
      box(0.045, 0.11, 0.05, dk, 0, -0.085, -0.04, g).rotation.x = 0.3;
      const mag = box(0.045, 0.1, 0.07, ac, 0, -0.085, 0.1, g, 0);
      const flash = mesh(new THREE.SphereGeometry(0.09, 8, 6), new THREE.MeshBasicMaterial({ color: GL(0xffd070, 3), toneMapped: false }), 0, 0.015, 0.68, g);
      flash.visible = false;
      return { mag, flash };
    }
    function getChar(p) {
      let c = chars.get(p.id);
      if (c && c.col === p.col) return c;
      if (c) scene.remove(c.c.root);
      const ch = CH.build(THREE, { col: p.col, ring: p.col, rr: 0.36, gun: true });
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
      c.ry += Math.atan2(Math.sin(face - c.ry), Math.cos(face - c.ry)) * k(16);
      const back = -Math.sin(p.yaw) * p.vx - Math.cos(p.yaw) * p.vz < -0.6;
      ch.root.position.set(p.x, p.y, p.z);
      ch.root.rotation.set(0, c.ry, 0);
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
      G.position.set(CH.GUN[0] - c.low * 0.05, CH.GUN[1] - 0.06 * (1 - c.up) + 0.05 * c.up + breathe + bob - c.low * 0.07, CH.GUN[2] - c.rec * 0.1 - p.wall * 0.13 - 0.03 * c.up);
      let rx = -p.pit * (0.4 + 0.6 * c.up) + 0.28 * (1 - c.up) - c.rec * 0.35 + p.wall * 0.75 + c.low * 0.55 - 0.3 * c.cr,
        ry = c.low * 0.9,
        rz = 0;
      if (rl) {
        const u = (t * 1.25) % 1;
        rx = 0.35;
        rz = 0.7 * Math.sin(Math.min(1, u * 1.4) * Math.PI);
        c.gun.mag.position.y = -0.085 - Math.sin(u * Math.PI) * 0.22;
      } else c.gun.mag.position.y = -0.085;
      G.rotation.set(rx, ry, rz);
      if (c.up > 0.5) ov = Object.assign(ov || {}, { T: [(ov && ov.T ? ov.T[0] : 0) - p.pit * 0.3, -0.18, 0] });
      c.gun.flash.visible = p.fire < 0.07;
      CH.drive(THREE, ch, { v: p.air ? 0 : Math.min(3, sp / CS), air: !!p.air, vy: p.air ? 1 : 0, aim: !p.win, back, look: 0, win: p.win ? 1 : 0, hit: 0, ov }, dt);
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
      q.life = 0.16;
      for (let i = 0; i < (mob ? 4 : 8); i++) K.spark(b.x, b.y, b.z, K.rnd(2), Math.random() * 2, K.rnd(2), 0.35, 1, 0.65, 0.25);
    }

    /* ---------------- الكاميرا ---------------- */
    let W = 0,
      H = 0,
      aimK = 0,
      crK = 0,
      spin = 0;
    const fwd = V3(0, 0, -1),
      tmp = V3();
    function view(s) {
      const me = s.me,
        dt = s.dt;
      let fov;
      if (me) {
        const sc = s.aim === 2;
        aimK += ((s.aim ? 1 : 0) - aimK) * (1 - Math.exp(-dt * 14));
        crK += ((me.cr ? 1 : 0) - crK) * (1 - Math.exp(-dt * 12));
        const head = [me.x, me.y + 1.38 - crK * 0.38, me.z];
        const f = S.dirOf(me.yaw, me.pit),
          r = [Math.cos(me.yaw), 0, -Math.sin(me.yaw)];
        const back = sc ? 0 : 3.0 - 1.35 * aimK,
          side = sc ? 0 : 0.72 + 0.08 * aimK,
          up = sc ? 0 : 0.3 + 0.05 * aimK;
        const narrow = W / H < 0.9 ? 0.7 : 1;
        const want = [head[0] - f[0] * back + r[0] * side * narrow, head[1] - f[1] * back + up, head[2] - f[2] * back + r[2] * side * narrow];
        const d = [want[0] - head[0], want[1] - head[1], want[2] - head[2]],
          len = Math.hypot(...d);
        let k = 1;
        if (len > 0.01) {
          const hit = S.rayWorld(head, d.map((v) => v / len), len + 0.25);
          k = Math.min(1, Math.max(0.1, hit - 0.25) / len);
        }
        camera.position.set(head[0] + d[0] * k, Math.max(0.2, head[1] + d[1] * k), head[2] + d[2] * k);
        if (sc) camera.position.set(head[0] + f[0] * 0.5, head[1] + f[1] * 0.5 - 0.12, head[2] + f[2] * 0.5);
        fwd.set(f[0], f[1], f[2]);
        camera.lookAt(tmp.copy(camera.position).add(fwd));
        fov = sc ? 20 : 62 - 22 * aimK;
      } else {
        /* المتفرج والهوست: دوران هادي حول الساحة */
        spin += dt * 0.08;
        camera.position.set(Math.sin(spin) * 24, 19, Math.cos(spin) * 24);
        camera.lookAt(0, 0, 0);
        camera.getWorldDirection(fwd);
        fov = 50;
      }
      const asp = W / H;
      if (asp < 0.9 && s.aim !== 2) fov = Math.min(80, fov * 1.18);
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
        if (p.me) c.c.root.visible = c.c.root.visible && s.aim !== 2;
      });
      chars.forEach((c, id) => {
        if (!seen.has(id)) scene.remove(c.c.root), chars.delete(id);
      });
      meds.forEach((g, i) => {
        g.visible = !(s.med || [])[i];
        g.rotation.y = t;
        g.position.y = 0.45 + Math.sin(t * 2 + i) * 0.06;
      });
      tr.forEach((q) => {
        q.life -= dt;
        q.m.visible = q.life > 0;
        q.m.material.opacity = Math.max(0, q.life / 0.16);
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
