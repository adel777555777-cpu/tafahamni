/* رحلة النجوم — خريطة ثلاثية الأبعاد (Three.js r158): جزر ومناطق، خانات، بائع النجوم، نرد، شخصيات تمشي خانة خانة. */
(function () {
  "use strict";
  const TAU = Math.PI * 2;
  const cl = (v, a, b) => Math.max(a, Math.min(b, v));
  function rng(s) {
    return () => ((s = (s + 0x6d2b79f5) | 0), (s = Math.imul(s ^ (s >>> 15), 1 | s)), (s ^= s + Math.imul(s ^ (s >>> 7), 61 | s)), ((s ^ (s >>> 14)) >>> 0) / 4294967296);
  }
  function create(THREE, canvas, S) {
    const NODES = S.NODES;
    const mob = matchMedia("(pointer:coarse)").matches || Math.min(screen.width, screen.height) < 700;
    const renderer = new THREE.WebGLRenderer({ canvas, antialias: false, powerPreference: "high-performance" });
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, mob ? 1.5 : 1.75));
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.15;
    renderer.shadowMap.enabled = !mob;
    renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    const scene = new THREE.Scene();
    scene.background = new THREE.Color(0x120c2c);
    scene.fog = new THREE.Fog(0x1a1038, 55, 130);
    const camera = new THREE.PerspectiveCamera(42, 1, 0.5, 260);
    const V3 = (x, y, z) => new THREE.Vector3(x, y, z);
    scene.add(new THREE.HemisphereLight(0xc4b4ff, 0x4a2a30, 1.35));
    const sun = new THREE.DirectionalLight(0xffdcb0, 1.8);
    sun.position.set(14, 30, 12);
    sun.castShadow = !mob;
    sun.shadow.mapSize.set(2048, 2048);
    sun.shadow.bias = -0.0006;
    Object.assign(sun.shadow.camera, { left: -26, right: 26, top: 26, bottom: -26, near: 1, far: 80 });
    scene.add(sun);
    const K = window.TFM_CINE(THREE, { renderer, scene, camera, mob, RM: matchMedia("(prefers-reduced-motion: reduce)").matches, sun, exposure: 1.05 });
    const GL = K.glowC;
    const std = (o) => new THREE.MeshStandardMaterial(Object.assign({ roughness: 0.85, flatShading: true }, o));
    const glow = (c, i) => new THREE.MeshBasicMaterial({ color: GL(c, i || 1.6), toneMapped: false });
    const M = {};
    const mat = (c) => M[c] || (M[c] = std({ color: c }));
    const mesh = (g, m, x, y, z, parent) => {
      const e = new THREE.Mesh(g, m);
      e.position.set(x || 0, y || 0, z || 0);
      e.castShadow = e.receiveShadow = !mob;
      (parent || scene).add(e);
      return e;
    };
    const GEO = {
      box: new THREE.BoxGeometry(1, 1, 1),
      cyl: new THREE.CylinderGeometry(1, 1, 1, 12),
      cone: new THREE.ConeGeometry(1, 1, 7),
      rock: new THREE.DodecahedronGeometry(1, 0),
      oct: new THREE.OctahedronGeometry(1, 0),
      ball: new THREE.SphereGeometry(1, 12, 10),
    };
    const put = (g, m, x, y, z, sx, sy, sz, parent) => {
      const e = mesh(GEO[g], m, x, y, z, parent);
      e.scale.set(sx, sy == null ? sx : sy, sz == null ? sx : sz);
      return e;
    };
    const ZC = { start: 0x8d80b8, forest: 0x3f7a4a, castle: 0x8b7a86, ice: 0x8fc4e8, market: 0xb0774a, volcano: 0x3a2630, bridge: 0x7a5232 };

    /* ---------------- الأرض: عمود صخري تحت كل خانة + جسور ---------------- */
    const R = rng(7);
    NODES.forEach((n, i) => {
      if (n.zone === "bridge") {
        put("box", mat(0x7a5232), n.x, n.y - 0.3, n.z, 1.9, 0.25, 1.9);
        put("cyl", mat(0x4a3526), n.x, (n.y - 4) / 2, n.z, 0.22, n.y + 3.6, 0.22);
        return;
      }
      const h = n.y + 4;
      put("cyl", mat(ZC[n.zone]), n.x, n.y - 0.45, n.z, 2.1, 0.45, 2.1).rotation.y = R() * TAU;
      put("cyl", mat(0x3b2c44), n.x, n.y - 0.7 - h / 2, n.z, 1.55 + R() * 0.3, h, 1.55 + R() * 0.3).rotation.y = R() * TAU;
    });
    /* ألواح تربط الخانات (تبين الطريق، وتعمل درج مع الارتفاع) */
    NODES.forEach((a) =>
      a.next.forEach((j) => {
        const b = NODES[j],
          br = a.zone === "bridge" || b.zone === "bridge";
        for (let k = 1; k <= 3; k++) {
          const u = k / 4;
          const e = put("box", br ? mat(0x9a6a3c) : mat(0xe6c27a), a.x + (b.x - a.x) * u, a.y + (b.y - a.y) * u - 0.12, a.z + (b.z - a.z) * u, br ? 1.1 : 0.7, 0.14, 0.34);
          e.rotation.y = Math.atan2(b.x - a.x, b.z - a.z);
        }
      }),
    );
    /* الخانات */
    const icon = (ch, bg) => {
      const c = document.createElement("canvas");
      c.width = c.height = 128;
      const g = c.getContext("2d");
      g.fillStyle = bg;
      g.beginPath();
      g.arc(64, 64, 62, 0, TAU);
      g.fill();
      g.lineWidth = 8;
      g.strokeStyle = "#fff8";
      g.beginPath();
      g.arc(64, 64, 55, 0, TAU);
      g.stroke();
      g.font = "64px sans-serif";
      g.textAlign = "center";
      g.textBaseline = "middle";
      g.fillText(ch, 64, 70);
      const t = new THREE.CanvasTexture(c);
      t.colorSpace = THREE.SRGBColorSpace;
      t.anisotropy = 4;
      return t;
    };
    const tileM = {};
    for (const [k, [ic, , c]] of Object.entries(S.TINFO)) tileM[k] = new THREE.MeshBasicMaterial({ map: icon(ic, c), toneMapped: false, color: 0xdddddd });
    const disc = new THREE.CircleGeometry(1.05, 24);
    NODES.forEach((n) => {
      const d = mesh(disc, tileM[n.type], n.x, n.y + 0.02, n.z);
      d.rotation.x = -Math.PI / 2;
      d.castShadow = false;
    });

    /* ---------------- ديكور المناطق (خارج الطريق) ---------------- */
    const lampM = glow(0xffb43c, 2),
      crystalM = std({ color: 0xbfe9ff, emissive: 0x3a8ac8, emissiveIntensity: 0.7 }),
      lavaM = glow(0xff5a1e, 1.4);
    const out = (n, d) => {
      const l = Math.hypot(n.x, n.z) || 1;
      return [n.x + (n.x / l) * d, n.z + (n.z / l) * d];
    };
    const tree = (x, y, z, s) => {
      put("cyl", mat(0x5a3a22), x, y + 0.5 * s, z, 0.16 * s, s, 0.16 * s);
      put("cone", mat(0x2f8f4a), x, y + 1.4 * s, z, 0.8 * s, 1.4 * s);
      put("cone", mat(0x3aa85a), x, y + 2.1 * s, z, 0.55 * s, 1.1 * s);
    };
    NODES.forEach((n, i) => {
      if (n.zone === "bridge") return;
      const [x, z] = out(n, 2.6 + R()),
        y = n.y - 0.6;
      put("rock", mat(0x3b2c44), x, y - 1.6, z, 1.5, 2.2, 1.5);
      put("cyl", mat(ZC[n.zone]), x, y - 0.15, z, 1.35, 0.3, 1.35);
      if (n.zone === "forest") tree(x, y, z, 0.9 + R() * 0.5);
      else if (n.zone === "castle") {
        const h = 1.6 + R() * 1.6;
        put("cyl", mat(0xb8a6a0), x, y + h / 2, z, 0.7, h, 0.7);
        put("cone", mat(0x8a2f4a), x, y + h + 0.55, z, 0.9, 1.1);
        put("box", lampM, x, y + h * 0.6, z + 0.71, 0.22, 0.34, 0.04);
      } else if (n.zone === "ice") {
        for (let k = 0; k < 3; k++) put("oct", crystalM, x + (R() - 0.5) * 1.2, y + 0.5 + R() * 0.4, z + (R() - 0.5) * 1.2, 0.35, 0.8 + R() * 0.7, 0.35);
      } else if (n.zone === "volcano") {
        put("cone", mat(0x2a1a22), x, y + 0.9, z, 1.1, 1.8);
        put("ball", lavaM, x, y + 1.75, z, 0.22);
        put("rock", mat(0x40252a), x + 0.9, y + 0.2, z, 0.4);
      } else if (n.zone === "market") {
        put("box", mat(0x8a5630), x, y + 0.4, z, 1.5, 0.8, 1);
        put("cone", mat(i % 2 ? 0xc23a44 : 0x2f6fc8), x, y + 2.1, z, 1.25, 0.8).rotation.y = Math.PI / 4;
        put("cyl", mat(0x5a3a22), x - 0.7, y + 0.95, z, 0.07, 1.9, 0.07);
        put("cyl", mat(0x5a3a22), x + 0.7, y + 0.95, z, 0.07, 1.9, 0.07);
      } else {
        put("cyl", mat(0x5a3a22), x, y + 0.7, z, 0.1, 1.4, 0.1);
        put("box", lampM, x, y + 1.55, z, 0.34, 0.4, 0.34);
      }
    });
    /* القلعة في الوسط الخلفي */
    {
      const g = new THREE.Group();
      g.position.set(-5.5, 0.4, -5.5);
      scene.add(g);
      put("cyl", mat(0x4a3a58), 0, -2, 0, 4.2, 4, 4.2, g);
      put("box", mat(0xa8949c), 0, 1.3, 0, 4.2, 2.6, 2.6, g);
      put("box", mat(0x2a1a20), 0, 0.8, 1.32, 1.1, 1.6, 0.06, g);
      put("box", lampM, -1.3, 1.6, 1.32, 0.35, 0.55, 0.05, g);
      put("box", lampM, 1.3, 1.6, 1.32, 0.35, 0.55, 0.05, g);
      [[-2.3, -1.3], [2.3, -1.3], [-2.3, 1.3], [2.3, 1.3]].forEach(([x, z]) => {
        put("cyl", mat(0xc2aeb0), x, 2, z, 0.65, 4, 0.65, g);
        put("cone", mat(0x8a2f4a), x, 4.7, z, 0.9, 1.5, 0.9, g);
      });
    }
    /* شلال ونهر حمم بعيد */
    const water = glow(0x49b8ff, 1.2);
    water.transparent = true;
    water.opacity = 0.75;
    put("box", water, 7, -0.6, -6, 1.4, 5.2, 0.2);
    const sea = mesh(new THREE.PlaneGeometry(220, 220), std({ color: 0x17123a, roughness: 0.35, metalness: 0.2 }), 0, -5, 0);
    sea.rotation.x = -Math.PI / 2;
    const lava = mesh(new THREE.CircleGeometry(5.5, 24), glow(0xff4a12, 0.8), 11, -4.9, 8);
    lava.rotation.x = -Math.PI / 2;
    /* نجوم السما */
    {
      const g = new THREE.BufferGeometry(),
        p = new Float32Array(300 * 3);
      for (let i = 0; i < 300; i++) {
        const a = R() * TAU,
          r = 60 + R() * 60;
        p.set([Math.cos(a) * r, 4 + R() * 45, Math.sin(a) * r], i * 3);
      }
      g.setAttribute("position", new THREE.BufferAttribute(p, 3));
      scene.add(new THREE.Points(g, new THREE.PointsMaterial({ color: GL(0xfff0c0, 1.6), size: 0.45, toneMapped: false, fog: false })));
    }

    /* ---------------- بائع النجوم ---------------- */
    const starShape = new THREE.Shape();
    for (let i = 0; i < 10; i++) {
      const a = (i / 10) * TAU + Math.PI / 2,
        r = i % 2 ? 0.42 : 1;
      starShape[i ? "lineTo" : "moveTo"](Math.cos(a) * r, Math.sin(a) * r);
    }
    const starG = new THREE.ExtrudeGeometry(starShape, { depth: 0.3, bevelEnabled: true, bevelSize: 0.08, bevelThickness: 0.08, bevelSegments: 1 });
    starG.center();
    const merchant = new THREE.Group();
    scene.add(merchant);
    const star = mesh(starG, glow(0xffd23a, 1.8), 0, 3.6, 0, merchant);
    {
      const g = new THREE.Group();
      g.position.set(1.45, 0, -0.5);
      merchant.add(g);
      put("cone", mat(0x3a2352), 0, 0.62, 0, 0.52, 1.25, 0.52, g);
      put("ball", mat(0x2a1840), 0, 1.38, 0, 0.34, 0.34, 0.34, g);
      put("cone", mat(0x3a2352), 0, 1.72, -0.04, 0.34, 0.5, 0.34, g);
      const eye = glow(0xffd23a, 2.5);
      put("ball", eye, -0.11, 1.4, 0.31, 0.055, 0.075, 0.03, g);
      put("ball", eye, 0.11, 1.4, 0.31, 0.055, 0.075, 0.03, g);
      put("box", mat(0x8a5630), 0, 0.3, 0.6, 1.1, 0.6, 0.45, g);
      put("cyl", mat(0xd9a441), -0.72, 1.15, -0.2, 0.06, 2.3, 0.06, g);
      put("cyl", mat(0xd9a441), 0.72, 1.15, -0.2, 0.06, 2.3, 0.06, g);
      put("cone", mat(0xc22f48), 0, 2.55, -0.1, 1.15, 0.65, 1.15, g).rotation.y = Math.PI / 4;
    }
    const ring = mesh(new THREE.TorusGeometry(1.2, 0.06, 8, 40), glow(0xffd23a, 1.8), 0, 0.1, 0, merchant);
    ring.rotation.x = Math.PI / 2;

    /* ---------------- النرد ---------------- */
    const face = (n) => {
      const c = document.createElement("canvas");
      c.width = c.height = 128;
      const g = c.getContext("2d");
      g.fillStyle = "#fff6e0";
      g.fillRect(0, 0, 128, 128);
      g.strokeStyle = "#e0a030";
      g.lineWidth = 10;
      g.strokeRect(5, 5, 118, 118);
      g.fillStyle = "#4a1f70";
      const P = { 1: [4], 2: [0, 8], 3: [0, 4, 8], 4: [0, 2, 6, 8], 5: [0, 2, 4, 6, 8], 6: [0, 2, 3, 5, 6, 8] }[n];
      P.forEach((i) => {
        g.beginPath();
        g.arc(32 + (i % 3) * 32, 32 + Math.floor(i / 3) * 32, 12, 0, TAU);
        g.fill();
      });
      const t = new THREE.CanvasTexture(c);
      t.colorSpace = THREE.SRGBColorSpace;
      return t;
    };
    /* ترتيب الأوجه: +x −x +y −y +z −z */
    const ORD = [3, 4, 1, 6, 2, 5];
    const faces = ORD.map((n) => new THREE.MeshStandardMaterial({ map: face(n), emissive: 0x332200, roughness: 0.4 }));
    const dGeo = new THREE.BoxGeometry(1, 1, 1);
    /* دوران يخلي الوجه المطلوب فوق */
    const UP = { 1: [0, 0, 0], 6: [Math.PI, 0, 0], 2: [-Math.PI / 2, 0, 0], 5: [Math.PI / 2, 0, 0], 3: [0, 0, Math.PI / 2], 4: [0, 0, -Math.PI / 2] };
    const dice = [0, 1].map(() => {
      const d = mesh(dGeo, faces, 0, 0, 0);
      d.visible = false;
      return d;
    });

    /* ---------------- الشخصيات ---------------- */
    const CH = window.TFM_CHAR,
      chars = new Map();
    const SIDE = [[0, 0], [-0.55, 0.35], [0.55, 0.35], [0, -0.55]];
    function getChar(p, col) {
      let c = chars.get(p.pid);
      if (c) return c;
      const ch = CH.build(THREE, { col, ring: col, rr: 0.42 });
      ch.root.scale.setScalar(1.4);
      scene.add(ch.root);
      c = { c: ch, x: NODES[p.n].x, y: NODES[p.n].y, z: NODES[p.n].z, ry: 0 };
      chars.set(p.pid, c);
      return c;
    }

    /* ---------------- الكاميرا ---------------- */
    let W = 0,
      H = 0,
      yaw = 0,
      pit = 0.82,
      zm = 1;
    const look = V3(0, 0, 0),
      lookT = V3(0, 0, 0);
    let dist = 44;
    const rotate = (dx, dy) => {
      yaw = cl(yaw - dx, -1.6, 1.6);
      pit = cl(pit + dy, 0.45, 1.35);
    };
    const zoom = (k) => (zm = cl(zm * k, 0.55, 1.6));

    function update(s) {
      const { dt, now, v } = s,
        t = performance.now() / 1000;
      const w = canvas.clientWidth,
        h = canvas.clientHeight;
      if (!w || !h) return;
      if (w !== W || h !== H) (W = w), (H = h), K.resize(w, h);
      const k = (r) => 1 - Math.exp(-dt * r);
      const moving = v.ph === "turn" && v.sub === "move" && v.path && v.path.length > 1;
      let active = null;
      v.ps.forEach((p) => {
        const c = getChar(p, s.col[p.i]),
          isAct = v.ph === "turn" && p.i === v.ti;
        let tx,
          ty,
          tz,
          spd = 0,
          hop = 0;
        if (isAct && moving) {
          /* خطوة خطوة على المسار، مع قفزة صغيرة بين الخانات */
          const u = cl((now - v.at) / S.STEP, 0, v.path.length - 1),
            i = Math.min(v.path.length - 2, Math.floor(u)),
            f = u - i,
            a = NODES[v.path[i]],
            b = NODES[v.path[i + 1]];
          tx = a.x + (b.x - a.x) * f;
          ty = a.y + (b.y - a.y) * f;
          tz = a.z + (b.z - a.z) * f;
          hop = u < v.path.length - 1 ? Math.abs(Math.sin(f * Math.PI)) * 0.22 : 0;
          spd = u < v.path.length - 1 ? 3 : 0;
          c.x = tx;
          c.y = ty;
          c.z = tz;
          c.face = Math.atan2(b.x - a.x, b.z - a.z);
        } else {
          const n = NODES[p.n];
          const same = v.ps.filter((q) => q.n === p.n),
            off = same.length > 1 && !isAct ? SIDE[same.indexOf(p) % 4] : [0, 0],
            shift = same.length > 1 && !isAct ? 1 : 0;
          tx = n.x + off[0] + (shift && !off[0] && !off[1] ? -0.6 : 0);
          ty = n.y;
          tz = n.z + off[1];
          const d = Math.hypot(tx - c.x, tz - c.z);
          if (d > 6) (c.x = tx), (c.y = ty), (c.z = tz);
          else {
            c.x += (tx - c.x) * k(8);
            c.y += (ty - c.y) * k(8);
            c.z += (tz - c.z) * k(8);
            spd = d > 0.15 ? 2 : 0;
          }
          c.face = 0 + yaw;
        }
        c.ry += Math.atan2(Math.sin(c.face - c.ry), Math.cos(c.face - c.ry)) * k(12);
        c.c.root.position.set(c.x, c.y + hop, c.z);
        c.c.root.rotation.y = c.ry;
        const happy = (v.fx && v.fx.pid === p.pid && v.sub === "event" && v.fx.k !== "loss") || (v.ph === "over" && (v.win || []).includes(p.pid));
        const sad = v.fx && v.fx.pid === p.pid && v.sub === "event" && v.fx.k === "loss";
        CH.drive(THREE, c.c, { v: spd, air: hop > 0.12, vy: 1, win: happy ? 1 : 0, hit: sad ? 1 : 0 }, dt);
        if (isAct) active = c;
      });
      const sn = NODES[v.star];
      if (merchant.userData.n !== v.star) (merchant.userData.n = v.star), merchant.position.set(sn.x, sn.y, sn.z);
      merchant.visible = v.ph !== "ready";
      star.rotation.y = t * 1.6;
      star.position.y = 3.6 + Math.sin(t * 2.5) * 0.2;
      star.scale.setScalar(0.62);
      ring.scale.setScalar(1 + Math.sin(t * 4) * 0.06);
      /* النرد فوق راس اللاعب */
      const show = v.ph === "turn" && v.dice && v.sub === "dice" && active;
      dice.forEach((d, i) => {
        d.visible = !!show && i < v.dice.d.length;
        if (!d.visible) return;
        const two = v.dice.d.length > 1,
          el = Math.max(0, now - v.at),
          land = S.DICE - 500,
          f = cl(el / land, 0, 1),
          spin = (1 - f) * (1 - f) * 14;
        d.position.set(active.x + (two ? (i ? 0.7 : -0.7) : 0), active.y + 2.7 + Math.abs(Math.sin(f * Math.PI * 3)) * (1 - f) * 1.4, active.z);
        const u = UP[v.dice.d[i]];
        d.rotation.set(u[0] + spin * 1.3, u[1] + (s.rolling ? spin : 0) + (i ? 0.4 : -0.3), u[2] + spin * 0.8);
        d.scale.setScalar(0.85);
      });
      /* الكاميرا: تتابع اللاعب النشط، أو لقطة عامة */
      const follow = !s.over && active && v.ph === "turn";
      const asp = W / H,
        fit = asp < 1 ? 1 / Math.max(0.55, asp) : 1;
      if (follow) lookT.set(active.x * 0.92, active.y + 0.6, active.z * 0.92);
      else if (!s.over && v.ph === "intro") lookT.set(NODES[0].x, 1, NODES[0].z * 0.5);
      else lookT.set(0, 0, 0.5);
      look.lerp(lookT, k(3.2));
      /* اللقطة العامة لازم تشيل عرض الخريطة كله على شاشة الجوال */
      const want = (follow ? 13 * Math.sqrt(fit) : Math.max(44, 23 / (0.384 * asp))) * zm;
      dist += (want - dist) * k(3);
      camera.aspect = asp;
      camera.position.set(look.x + Math.sin(yaw) * Math.cos(pit) * dist, look.y + Math.sin(pit) * dist, look.z + Math.cos(yaw) * Math.cos(pit) * dist);
      camera.lookAt(look);
      camera.updateProjectionMatrix();
      scene.fog.near = dist + 12;
      scene.fog.far = dist + 90;
      K.frame(dt);
    }
    K.tune(scene, { basic: 1.1 });
    return {
      update,
      rotate,
      zoom,
      renderer,
      scene,
      camera,
      dispose() {
        K.dispose();
        renderer.dispose();
        setTimeout(() => canvas.isConnected || renderer.forceContextLoss(), 500);
      },
    };
  }
  window.STAR3D = { create };
})();
