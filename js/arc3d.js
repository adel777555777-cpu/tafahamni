/* تحدي الرامي — المشهد ثلاثي الأبعاد (Three.js r158)
   مسار حجري ضيق معلّق فوق وادي حمم، منصة الرامي على يمينه، وكاميرتين: خلف العدّاء، وعرضية للرامي.
   الحسم كله من منطق اللعبة؛ هنا الرسم بس. العالم: x = يمين العدّاء، y = فوق، z = −d. */
(function () {
  "use strict";
  const TAU = Math.PI * 2,
    CS = 1.15;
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
    renderer.toneMappingExposure = 1.12;
    renderer.shadowMap.enabled = true;
    renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    const scene = new THREE.Scene();
    scene.background = new THREE.Color(0x140a12);
    scene.fog = new THREE.Fog(0x1c0c10, 45, 105);
    const camera = new THREE.PerspectiveCamera(45, 1, 0.5, 190);
    const V3 = (x, y, z) => new THREE.Vector3(x, y, z);
    scene.add(new THREE.HemisphereLight(0xc4c8ff, 0x8a3416, 1.15));
    const sun = new THREE.DirectionalLight(0xffe2c0, 2.3);
    sun.castShadow = true;
    sun.shadow.mapSize.set(mob ? 1024 : 2048, mob ? 1024 : 2048);
    sun.shadow.bias = -0.0006;
    sun.shadow.normalBias = 0.03;
    Object.assign(sun.shadow.camera, { left: -16, right: 16, top: 18, bottom: -18, near: 1, far: 60 });
    scene.add(sun, sun.target);
    const K = window.TFM_CINE(THREE, { renderer, scene, camera, mob, RM: lowFx, sun, exposure: 1.02 });
    const GL = K.glowC;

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
    const stoneM = K.world(K.stone("wall", 0xb6a7a4), 0.42),
      topM = K.world(K.stone("slab", new THREE.Color(0.95, 0.82, 0.7)), 0.5),
      rockM = K.stone("rock", new THREE.Color(0.85, 0.66, 0.66)),
      goldM = new THREE.MeshStandardMaterial({ color: 0xffc65a, metalness: 0.8, roughness: 0.32, envMapIntensity: 2, emissive: 0x6a3c08, emissiveIntensity: 0.6 });
    const woodTex = ctex(128, 128, (c, w, h) => {
      const R = rng(5);
      c.fillStyle = "#9a5b2c";
      c.fillRect(0, 0, w, h);
      for (let i = 0; i < 60; i++) {
        c.strokeStyle = R() < 0.5 ? "rgba(60,28,8,.45)" : "rgba(255,196,128,.2)";
        c.lineWidth = 0.6 + R() * 2;
        const y = R() * h;
        c.beginPath();
        c.moveTo(0, y);
        c.bezierCurveTo(w * 0.3, y + R() * 6 - 3, w * 0.7, y + R() * 6 - 3, w, y);
        c.stroke();
      }
      c.strokeStyle = "#4a2a10";
      c.lineWidth = 14;
      c.strokeRect(0, 0, w, h);
      c.lineWidth = 9;
      c.beginPath();
      c.moveTo(8, 8);
      c.lineTo(w - 8, h - 8);
      c.stroke();
    });
    const woodM = new THREE.MeshStandardMaterial({ map: woodTex, roughness: 0.75, emissive: 0x2a0f02, emissiveIntensity: 0.6 }),
      ironM = new THREE.MeshStandardMaterial({ color: 0x4a4550, metalness: 0.7, roughness: 0.45 }),
      lampM = new THREE.MeshBasicMaterial({ color: GL(0xffb43c, 2.1), toneMapped: false }),
      warnM = new THREE.MeshBasicMaterial({ color: 0xff2a1a, toneMapped: false, transparent: true, opacity: 0, depthWrite: false });
    const mesh = (g, m, x, y, z, parent, sh) => {
      const e = new THREE.Mesh(g, m);
      e.position.set(x || 0, y || 0, z || 0);
      if (sh) e.castShadow = e.receiveShadow = true;
      (parent || scene).add(e);
      return e;
    };
    const box = (w, h, d, m, x, y, z, parent, sh) => mesh(new THREE.BoxGeometry(w, h, d), m, x, y, z, parent, sh !== 0);

    /* ---------------- الحمم والوادي ---------------- */
    const NO = `float h(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453);}float n(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h(i),h(i+vec2(1,0)),f.x),mix(h(i+vec2(0,1)),h(i+vec2(1,1)),f.x),f.y);}float fb(vec2 p){return n(p)*.55+n(p*2.1+3.)*.3+n(p*4.3+7.)*.15;}`;
    const lava = mesh(
      new THREE.PlaneGeometry(140, 220),
      new THREE.ShaderMaterial({
        uniforms: { t: K.uT, uL: K.uL },
        vertexShader: "varying vec3 w;void main(){vec4 q=modelMatrix*vec4(position,1.);w=q.xyz;gl_Position=projectionMatrix*viewMatrix*q;}",
        fragmentShader: `uniform float t,uL;varying vec3 w;${NO}void main(){vec2 p=w.xz*.36;float a=fb(p*.9+vec2(t*.05,-t*.035)),b=fb(p*2.1-vec2(t*.04,-t*.03)+a*2.6),r=fb(p*5.+b*2.);float q=b*.8+r*.25;vec3 c=mix(mix(vec3(.13,.06,.06),vec3(.3,.17,.16),fb(p*9.)),vec3(.82,.18,.02),smoothstep(.55,.8,q));c=mix(c,vec3(1.,.62,.12),smoothstep(.72,.88,q));c=mix(c,vec3(.1,.04,.05),smoothstep(14.,40.,abs(w.x))*.9);gl_FragColor=vec4(uL>.5?pow(c,vec3(2.2))*1.3:c,1.);}`,
      }),
      0,
      -7,
      -40,
    );
    lava.rotation.x = -Math.PI / 2;
    {
      /* جرف بعيد على يسار المسار (خلف المشهد من جهة الرامي) */
      const rr = rng(17),
        O = new THREE.Object3D(),
        n = mob ? 40 : 70,
        im = new THREE.InstancedMesh(K.orb(4, (x, y, z) => [0.72 + K.f3(x * 2 + 5, y * 2, z * 2, 4) * 0.62, 0]), rockM, n);
      for (let i = 0; i < n; i++) {
        const u = i / n;
        O.position.set(-22 - rr() * 9 - (i % 3) * 3, -6 + (i % 3) * 3.4 + rr() * 2, 14 - u * 118 + rr() * 3);
        O.rotation.set(rr() * 0.5, rr() * TAU, rr() * 0.5);
        const k = 2.6 + rr() * 2.6;
        O.scale.set(k, k * 1.35, k);
        O.updateMatrix();
        im.setMatrixAt(i, O.matrix);
      }
      im.frustumCulled = false;
      scene.add(im);
    }

    /* فوانيس */
    const lantern = (x, y, z, parent) => {
      box(0.28, 0.3, 0.28, ironM, x, y + 0.15, z, parent, 0);
      box(0.2, 0.22, 0.2, lampM, x, y + 0.42, z, parent, 0);
      box(0.3, 0.06, 0.3, ironM, x, y + 0.57, z, parent, 0);
    };
    /* رايات */
    const bannerT = ctex(128, 256, (c) => {
      c.fillStyle = "#8c1420";
      c.beginPath();
      c.moveTo(0, 0);
      c.lineTo(128, 0);
      c.lineTo(128, 256);
      c.lineTo(64, 215);
      c.lineTo(0, 256);
      c.fill();
      c.fillStyle = "#ffcb4d";
      c.beginPath();
      [[24, 130], [16, 60], [44, 90], [64, 46], [84, 90], [112, 60], [104, 130]].forEach((p, i) => (i ? c.lineTo(p[0], p[1]) : c.moveTo(p[0], p[1])));
      c.fill();
      c.fillRect(24, 140, 80, 12);
    });
    const banM = new THREE.MeshBasicMaterial({ map: bannerT, transparent: true, side: THREE.DoubleSide });
    for (let d = 6; d < C.L; d += 19) {
      box(0.16, 4.6, 0.16, woodM, -8.6, -0.4, -d, null, 0);
      const b = mesh(new THREE.PlaneGeometry(1.2, 2.3), banM, -8.5, 0.6, -d);
      b.rotation.y = Math.PI / 2;
      box(1.6, 7, 1.6, stoneM, -8.9, -5, -d, null, 0);
    }

    /* ---------------- منصة الرامي ---------------- */
    box(1.4, 0.5, C.L + 34, topM, C.AX + 0.1, C.AY - 1.45, -C.L / 2, null, 0);
    for (let d = -12; d < C.L + 16; d += 9) {
      box(1.5, 9, 1.5, stoneM, C.AX + 0.6, C.AY - 6.2, -d, null, 0);
      lantern(C.AX - 0.4, C.AY - 1.2, -d - 4.5);
    }

    /* ---------------- المسار ---------------- */
    let course = null,
      root = null,
      hams = [],
      pists = [],
      built = -1;
    function build(seed) {
      if (root) {
        scene.remove(root);
        root.traverse((m) => m.geometry && m.geometry.dispose());
      }
      built = seed;
      course = S.course(seed);
      root = new THREE.Group();
      scene.add(root);
      hams = [];
      pists = [];
      /* البلاطات: نقطّع المسار عند حدود الحفر ونرسم القطع الموجودة بس */
      const cuts = new Set([-6, C.L + 8]);
      for (let d = 0; d <= C.L + 6; d += 2) cuts.add(d);
      course.holes.forEach((h) => cuts.add(h.d0).add(h.d1));
      const D = [...cuts].sort((a, b) => a - b),
        XS = [-2, -0.75, 0, 0.75, 2];
      for (let i = 0; i < D.length - 1; i++) {
        const a = D[i],
          b = D[i + 1],
          md = (a + b) / 2;
        if (b - a < 0.05) continue;
        for (let j = 0; j < 4; j++) {
          const x0 = XS[j],
            x1 = XS[j + 1],
            mx = (x0 + x1) / 2;
          if (course.holes.some((h) => mx > h.x0 && mx < h.x1 && md > h.d0 && md < h.d1)) continue;
          box(x1 - x0 - 0.03, 0.45, b - a - 0.05, topM, mx, -0.225, -md, root);
        }
      }
      /* أعمدة تحت المسار */
      for (let d = 0; d < C.L + 6; d += 4) if (!course.holes.some((h) => h.x0 < 0 && h.x1 > 0 && d > h.d0 - 1 && d < h.d1 + 1)) box(1.2, 7, 1.2, stoneM, 0, -3.95, -d, root, 0);
      /* حواف الحفر تنبّه */
      const edgeM = new THREE.MeshBasicMaterial({ color: GL(0xff8a2a, 1.6), toneMapped: false });
      course.holes.forEach((h) => {
        const x0 = Math.max(-2, h.x0),
          x1 = Math.min(2, h.x1);
        [h.d0 - 0.06, h.d1 + 0.06].forEach((d) => box(x1 - x0, 0.03, 0.08, edgeM, (x0 + x1) / 2, 0.02, -d, root, 0));
      });
      course.boxes.forEach((b) => {
        if (b.k === "step") {
          box(b.x1 - b.x0, b.h, b.d1 - b.d0, stoneM, 0, b.h / 2, -(b.d0 + b.d1) / 2, root);
          box(b.x1 - b.x0, 0.07, 0.14, goldM, 0, b.h, -b.d0, root, 0);
          return;
        }
        const w = b.x1 - b.x0,
          len = b.d1 - b.d0,
          n = Math.max(1, Math.round(len / 1.2));
        for (let i = 0; i < n; i++) box(w - 0.04, b.h, len / n - 0.05, woodM, (b.x0 + b.x1) / 2, b.h / 2, -(b.d0 + (i + 0.5) * (len / n)), root);
        lantern((b.x0 + b.x1) / 2 + 0.3, b.h, -(b.d0 + 0.4), root);
      });
      course.ham.forEach((o) => {
        const g = new THREE.Group();
        g.position.set(0, 5, -o.d);
        root.add(g);
        const arm = new THREE.Group();
        g.add(arm);
        box(0.12, 4.2, 0.12, ironM, 0, -2.1, 0, arm, 0);
        const head = mesh(new THREE.CylinderGeometry(0.55, 0.55, 1.15, 16), woodM, 0, -4.35, 0, arm, 1);
        head.rotation.x = Math.PI / 2;
        [-0.45, 0.45].forEach((z) => mesh(new THREE.TorusGeometry(0.57, 0.07, 6, 24), ironM, 0, -4.35, z, arm));
        box(6.4, 0.3, 0.3, woodM, 0, 0.15, 0, g, 0);
        box(0.3, 6, 0.3, woodM, -3.1, -2.8, 0, g, 0);
        box(0.3, 6, 0.3, woodM, 3.1, -2.8, 0, g, 0);
        const w = mesh(new THREE.PlaneGeometry(4, 1.3), warnM.clone(), 0, 0.03, -o.d, root);
        w.rotation.x = -Math.PI / 2;
        w.material.opacity = 0.16;
        hams.push({ o, arm });
      });
      course.pist.forEach((o) => {
        const head = box(0.7, 1.1, 1.4, ironM, 3.35, 0.65, -o.d, root);
        box(0.12, 1.14, 1.44, goldM, -0.36, 0, 0, head, 0);
        const rod = box(1, 0.3, 0.3, woodM, 4, 0.65, -o.d, root, 0);
        box(1.1, 2.2, 2, stoneM, 4.4, -0.1, -o.d, root);
        const w = mesh(new THREE.PlaneGeometry(4, 1.4), warnM.clone(), 0, 0.035, -o.d, root);
        w.rotation.x = -Math.PI / 2;
        pists.push({ o, head, rod, w });
      });
      /* النهاية */
      const gate = new THREE.Group();
      gate.position.set(0, 0, -C.L);
      root.add(gate);
      [-2.35, 2.35].forEach((x) => {
        box(0.6, 3.6, 0.6, stoneM, x, 1.8, 0, gate);
        lantern(x, 3.6, 0, gate);
      });
      box(5.4, 0.45, 0.5, goldM, 0, 3.4, 0, gate);
      const check = ctex(128, 32, (c) => {
        for (let i = 0; i < 16; i++) for (let j = 0; j < 4; j++) (c.fillStyle = (i + j) % 2 ? "#111" : "#fff"), c.fillRect(i * 8, j * 8, 8, 8);
      });
      const line = mesh(new THREE.PlaneGeometry(4, 0.9), new THREE.MeshBasicMaterial({ map: check }), 0, 0.02, 0, gate);
      line.rotation.x = -Math.PI / 2;
      mesh(new THREE.PlaneGeometry(3.6, 0.6), new THREE.MeshBasicMaterial({ map: check, side: THREE.DoubleSide }), 0, 2.85, 0, gate);
      K.tune(root, { basic: 1.3 });
    }

    /* ---------------- الشخصيات ---------------- */
    const CH = window.TFM_CHAR,
      chars = new Map();
    /* رمح: عصا طويلة، سن حديد عريض، وشرّابة حمرا */
    const spM = new THREE.MeshStandardMaterial({ color: 0xc9d2dc, metalness: 0.85, roughness: 0.28, emissive: 0x2a3038 }),
      tasM = new THREE.MeshStandardMaterial({ color: 0xd8202c, roughness: 0.8, emissive: 0x3a0508 });
    const arrowG = () => {
      const g = new THREE.Group();
      const shaft = mesh(new THREE.CylinderGeometry(0.032, 0.026, 2.1, 8), woodM, 0, 0, 0, g);
      shaft.rotation.x = Math.PI / 2;
      const tip = mesh(new THREE.ConeGeometry(0.095, 0.46, 4), spM, 0, 0, 1.26, g);
      tip.rotation.x = Math.PI / 2;
      tip.scale.z = 0.42;
      const neck = mesh(new THREE.CylinderGeometry(0.05, 0.045, 0.14, 8), goldM, 0, 0, 1.0, g);
      neck.rotation.x = Math.PI / 2;
      const tas = mesh(new THREE.ConeGeometry(0.085, 0.24, 8, 1, true), tasM, 0, 0, 0.86, g);
      tas.rotation.x = Math.PI / 2;
      const butt = mesh(new THREE.ConeGeometry(0.035, 0.16, 6), spM, 0, 0, -1.12, g);
      butt.rotation.x = -Math.PI / 2;
      return g;
    };
    function archerKit(c) {
      const up = c.up;
      const hood = mesh(new THREE.SphereGeometry(0.235, 18, 12, 0, TAU, 0, Math.PI * 0.55), new THREE.MeshStandardMaterial({ color: 0x1c1a45, roughness: 0.8, side: THREE.DoubleSide }), 0, 0.99, -0.03, up);
      hood.rotation.x = -0.45;
      const cape = mesh(new THREE.ConeGeometry(0.33, 0.66, 14, 1, true), hood.material, 0, 0.55, -0.07, up);
      cape.scale.z = 0.7;
      const a = arrowG();
      a.scale.setScalar(1.1);
      scene.add(a);
      return { a };
    }
    function getChar(p) {
      const key = p.id + "|" + p.role + "|" + p.col;
      let c = chars.get(p.id);
      if (c && c.key === key) return c;
      if (c) scene.remove(c.c.root), scene.remove(c.mark), c.bow && scene.remove(c.bow.a);
      const col = p.role === "archer" ? "#3b4cc0" : p.col;
      const ch = CH.build(THREE, { col, ring: p.role === "archer" ? "#ffd24a" : col, rr: 0.34, boxing: 0 });
      ch.root.scale.setScalar(CS * (p.role === "archer" ? 1.35 : 1));
      scene.add(ch.root);
      const mark = mesh(new THREE.ConeGeometry(0.17, 0.28, 3), new THREE.MeshBasicMaterial({ color: GL(new THREE.Color(col).getHex(), 1.7), toneMapped: false }));
      mark.rotation.x = Math.PI;
      c = { key, c: ch, mark, e: {}, ry: Math.PI, v: 0 };
      if (p.role === "archer") c.bow = archerKit(ch);
      chars.set(p.id, c);
      return c;
    }

    /* ---------------- السهام والمؤشر ---------------- */
    const flying = [];
    const trail = new THREE.MeshBasicMaterial({ color: GL(0xffc24a, 1.5), transparent: true, opacity: 0.55, depthWrite: false, toneMapped: false });
    const getArrow = (i) => {
      while (flying.length <= i) {
        const g = arrowG();
        const t = mesh(new THREE.CylinderGeometry(0.02, 0.05, 2.2, 5, 1, true), trail, 0, 0, -1.6, g);
        t.rotation.x = Math.PI / 2;
        g.userData.trail = t;
        scene.add(g);
        flying.push(g);
      }
      return flying[i];
    };
    /* ---------------- الكاميرا ---------------- */
    const cam = { p: V3(0, 5, 8), l: V3(0, 0, -6), fov: 50, set: 0 };
    let W = 0,
      H = 0,
      lastRole = "";
    const want = { p: V3(), l: V3() };
    function view(s) {
      const asp = W / H,
        me = s.me;
      let fov;
      if (s.role === "runner" && me) {
        const x = cl(me.x, -2.5, 2.5),
          y = Math.max(0, me.y);
        const port = asp < 0.9;
        want.p.set(x * 0.65, y * 0.7 + (port ? 4.6 : 3.3), -(me.d - (port ? 6.4 : 5.6)));
        want.l.set(x * 0.8, y * 0.5 + 0.3, -(me.d + (port ? 5 : 5.5)));
        fov = port ? 62 : 52;
      } else if (s.w) {
        /* الرامي: كاميرا خلف كتفه تمشي وتلف معه، والتصويب وسط الشاشة. التقريب يدخلها جنب عينه */
        const y = s.w.yaw, q = s.w.pit, cp = Math.cos(q), z = (cam.z = (cam.z || 0) + ((s.zoom ? 1 : 0) - (cam.z || 0)) * (1 - Math.exp(-s.dt * 14))),
          fx = -Math.cos(y) * cp, fy = Math.sin(q), fz = -Math.sin(y) * cp, /* النظرة */
          rx = Math.sin(y), rz = -Math.cos(y), /* يمينه */
          bk = 3.3 - 2.6 * z, sd = 1 - 0.6 * z,
          ex = C.AX, ey = C.AY - 1.2 + 1.95 - 0.1 * z, ez = -s.w.d;
        want.p.set(ex - fx * bk + rx * sd, ey - fy * bk * 0.7 + 0.18, ez - fz * bk + rz * sd);
        want.l.set(want.p.x + fx * 20, want.p.y + fy * 20, want.p.z + fz * 20);
        fov = (asp < 0.9 ? 68 : 56) - (asp < 0.9 ? 38 : 32) * z;
        cam.set = 0; /* بدون تأخير: الحركة تطابق يده */
      } else {
        /* عرضية: نضمن عرض مشهد ثابت تقريبًا مهما كان شكل الشاشة */
        const wm = (asp < 0.9 ? 19 : 30) * (s.zoom ? 0.68 : 1),
          dist = 25;
        fov = cl((2 * Math.atan(wm / 2 / asp / dist) * 180) / Math.PI, 22, 66);
        want.p.set(dist, asp < 0.9 ? 12.5 : 10.5, -(s.focus - 1.2));
        want.l.set(0, asp < 0.9 ? 1.6 : 1.1, -s.focus);
      }
      const k = cam.set && s.role === lastRole ? 1 - Math.exp(-s.dt * (s.role === "runner" ? 10 : 7)) : 1;
      cam.set = 1;
      lastRole = s.role;
      cam.p.lerp(want.p, k);
      cam.l.lerp(want.l, k);
      cam.fov += (fov - cam.fov) * k;
      camera.position.copy(cam.p);
      camera.lookAt(cam.l);
      camera.fov = cam.fov;
      camera.aspect = asp;
      camera.updateProjectionMatrix();
      camera.updateMatrixWorld();
    }
    const ray = new THREE.Raycaster(),
      v2 = new THREE.Vector2();
    /* نقطة التصويب على المستوى x=0 (منتصف المسار) */
    function pick(px, py) {
      if (!W) return null;
      v2.set((px / W) * 2 - 1, -(py / H) * 2 + 1);
      ray.setFromCamera(v2, camera);
      const o = ray.ray.origin,
        d = ray.ray.direction;
      if (Math.abs(d.x) < 1e-4) return null;
      const t = -o.x / d.x;
      return t > 0 ? [-(o.z + d.z * t), o.y + d.y * t] : null;
    }
    const pv = V3();
    function project(d, y) {
      pv.set(0, y, -d).project(camera);
      return [((pv.x + 1) / 2) * W, ((1 - pv.y) / 2) * H];
    }
    const O3 = new THREE.Object3D();
    const look = (g, A, u) => {
      const p = A.pos(u),
        q = A.pos(u + 0.02);
      g.position.set(p[0], p[1], -p[2]);
      g.lookAt(q[0], q[1], -q[2]);
    };
    function update(s) {
      const dt = s.dt,
        t = performance.now() / 1000;
      const w = canvas.clientWidth,
        h = canvas.clientHeight;
      if (!w || !h) return;
      if (w !== W || h !== H) (W = w), (H = h), K.resize(w, h);
      if (s.seed && s.seed !== built) build(s.seed);
      if (!course) return K.frame(dt);
      hams.forEach((q) => {
        const x = S.hamX(q.o, s.ts);
        q.arm.rotation.z = Math.asin(cl(x / 4.35, -0.95, 0.95));
      });
      pists.forEach((q) => {
        const tip = S.tipX(q.o, s.ts);
        q.head.position.x = tip + 0.35;
        const a = tip + 0.7,
          b = 4;
        q.rod.position.x = (a + b) / 2;
        q.rod.scale.x = Math.max(0.01, b - a);
        q.w.material.opacity = S.pistWarn(q.o, s.ts) ? 0.3 + 0.3 * Math.sin(t * 22) : S.pistU(q.o, s.ts) > 0 ? 0.45 : 0.08;
      });
      view(s);
      const seen = new Set();
      s.P.forEach((p, i) => {
        const c = getChar(p),
          ch = c.c,
          e = c.e;
        seen.add(p.id);
        if (p.role === "archer") {
          const ad = s.ad,
            td = s.va[1],
            ty = s.va[2];
          ch.root.position.set(C.AX, C.AY - 1.2, -ad);
          ch.root.rotation.y = Math.atan2(-C.AX, -(td - ad));
          /* يمشي على طول المنصة والجذع باقي لجهة الهدف */
          const pull = s.va[3] || 0, v = e.ad == null ? 0 : (ad - e.ad) / Math.max(dt, 1e-3);
          e.ad = ad;
          c.v += (cl(v, -9, 9) - c.v) * Math.min(1, dt * 10);
          const sp = Math.abs(c.v), face = ch.root.rotation.y, mvA = c.v > 0 ? Math.PI : 0;
          let tw = sp > 0.6 ? Math.atan2(Math.sin(mvA - face), Math.cos(mvA - face)) * 0.72 : 0;
          e.tw = (e.tw || 0) + (tw - (e.tw || 0)) * (1 - Math.exp(-dt * 10));
          ch.root.rotation.y = face + e.tw;
          /* الذراع: تجهيز ← سحب لورا مع القوة ← رمية تكمل لقدام */
          const th = s.thr == null ? 9 : s.thr, f = th < 0.5 ? 1 - Math.max(0, (th - 0.22) / 0.28) : 0,
            m = (a, b, k) => a.map((x, i) => x + (b[i] - x) * k),
            rdy = m([-2.05, 0.62, -2.05, 1.05], [-2.55, 0.9, -1.95, 1.12], pull),
            ov = { A: [m(rdy, [-1.75, 0.02, -0.05, 1.25], f), m([-0.7, 0.35, -0.9, 1], [-1.6, 0.12, -0.12, 1.1], Math.max(pull, 0.25) * (1 - f))], T: [0.05 - pull * 0.16 + f * 0.36, -0.12 - pull * 0.42 + f * 0.6, 0], K: f ? 1500 : 420, C: f ? 60 : 32 };
          CH.drive(THREE, ch, { v: Math.min(2.6, sp / (CS * 1.35)), air: false, vy: 0, win: 0, hit: 0, yaw: -e.tw, aim: 0, look: 0, ov }, dt);
          /* الرمح بيده، ويختفي بعد الرمية لين يجهز اللي بعده */
          const sg = c.bow.a;
          ch.root.updateMatrixWorld(true);
          ch.arms[0].hand.getWorldPosition(sg.position);
          const A0 = S.arrow({ ad, td, ty, c: pull }), p1 = A0.pos(0.12), p0 = A0.pos(0);
          sg.lookAt(sg.position.x + p1[0] - p0[0], sg.position.y + p1[1] - p0[1], sg.position.z - (p1[2] - p0[2]));
          sg.visible = th > 0.95 && !(s.w && cam.z > 0.4);
          ch.root.visible = !(s.w && cam.z > 0.4); /* بالتقريب ما يغطي جسمه الشاشة */
          sg.scale.setScalar(1.1 * Math.min(1, Math.max(0.01, (th - 0.95) / 0.2)));
          if (ch.disc) ch.disc.visible = false;
          c.mark.visible = false;
          return;
        }
        const sp = Math.hypot(p.vx, p.vd);
        if (p.gh != null) c.ry = p.gh;
        else if (sp > 0.6 && !(p.ht < 0.5)) {
          const face = Math.atan2(p.vx, -p.vd);
          c.ry += Math.atan2(Math.sin(face - c.ry), Math.cos(face - c.ry)) * (1 - Math.exp(-dt * 14));
        }
        c.v += (Math.min(5, sp) - c.v) * Math.min(1, dt * 12);
        ch.root.position.set(p.x, p.y, -p.d);
        ch.root.rotation.set(p.dash ? 0.35 : 0, c.ry, p.y < -0.6 ? Math.sin(t * 9) * 0.5 : 0, "YXZ");
        ch.root.visible = p.y > -5 && !(p.safe && p.ht > 0.6 && Math.sin(t * 30) > 0.3);
        const flail = Math.sin(t * 17 + i),
          fall = p.y < -0.6,
          ov = fall
            ? { A: [[-2.4 + flail * 0.9, 0.7, -0.4, 1.05], [-2.4 - flail * 0.9, 0.7, -0.4, 1.05]], L: [[-0.9 + flail * 0.5, 1.0, 0.3], [-0.2 - flail * 0.5, 0.8, 0.4]], T: [0.2, 0, 0] }
            : K.act(e, { p, air: !!p.air, ju: p.air ? 0.45 : 0, pn: p.pn < 0.76 ? p.pn : -1, ht: p.ht < 0.75 ? p.ht : -1, hs: p.hs });
        CH.drive(THREE, ch, { v: p.air ? 0 : Math.min(2.6, c.v / CS), air: !!p.air, vy: fall ? -3 : 0, win: p.fin && sp < 0.3 ? 1 : 0, hit: 0, ov }, dt);
        if (!fall) {
          const lu = e.lun || 0;
          ch.root.position.x += Math.sin(c.ry) * lu;
          ch.root.position.z += Math.cos(c.ry) * lu;
          ch.arms.forEach((a) => a.hand.scale.setScalar(e.gl || 1));
          K.contact(e, p, p.x, p.y, -p.d, c.ry, CS, dt);
        }
        if (ch.ring) ch.ring.visible = ch.disc.visible = !p.air && p.y > -0.1;
        c.mark.visible = ch.root.visible && p.y > -1;
        const far = s.role !== "runner";
        c.mark.scale.setScalar(far ? 1.7 : p.me ? 1.05 : 0.85);
        c.mark.position.set(p.x, p.y + (far ? 2.25 : 1.85) + Math.sin(t * 4 + i) * 0.05, -p.d);
      });
      chars.forEach((c, id) => {
        if (!seen.has(id)) scene.remove(c.c.root), scene.remove(c.mark), c.bow && scene.remove(c.bow.a), chars.delete(id);
      });
      /* السهام الطايرة (نفس المسار على كل الأجهزة) */
      let n = 0;
      (s.ars || []).forEach((a) => {
        const u = (s.now - a.t) / 1000;
        if (u < 0 || (a.hit && u >= a.end) || u > a.end + 1.1) return;
        const g = getArrow(n++),
          A = a.A || (a.A = S.arrow(a));
        g.visible = true;
        g.userData.trail.visible = u < a.end;
        look(g, A, Math.min(u, a.end));
        if (u >= a.end && !a.puf) (a.puf = 1), K.spark && burst("hit", g.position.x, -g.position.z, g.position.y);
      });
      for (let i = n; i < flying.length; i++) flying[i].visible = false;
      const fz = s.role === "runner" && s.me ? s.me.d + 6 : s.focus;
      sun.position.set(8, 18, -(fz - 7));
      sun.target.position.set(0, 0, -fz);
      K.frame(dt);
    }
    function burst(kind, x, d, y) {
      for (let i = 0; i < (mob ? 5 : 10); i++) K.spark(x, (y || 0) + 0.1, -d, K.rnd(2), kind === "hit" ? 1 + Math.random() * 2.5 : Math.random(), K.rnd(2), 0.45, 1, 0.6, 0.2);
    }
    K.tune(scene, { basic: 1.3 });
    return {
      update,
      pick,
      project,
      burst,
      renderer,
      scene,
      camera,
      K,
      quality: K.quality,
      dispose() {
        K.dispose();
        renderer.dispose();
        /* نحرر كرت الشاشة (الآيفون له حد لعدد المشاهد المفتوحة) */
        setTimeout(() => canvas.isConnected || renderer.forceContextLoss(), 500);
      },
    };
  }
  window.ARC3D = { create };
})();
