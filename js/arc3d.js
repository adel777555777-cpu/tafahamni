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
    /* p112: أجواء الماب */
    window.TFM_SCN && window.TFM_SCN(THREE, scene, "temple", { r: 14 });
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

    /* ---------------- الفخاخ ---------------- */
    const spikM = new THREE.MeshStandardMaterial({ color: 0xc9d2dc, metalness: 0.85, roughness: 0.3, emissive: 0x20262e });
    /* كل فخ: مجسمه بوضع السكون جزء من الطريق، وإنذاره لوح أحمر على الأرض. draw(u) يحركه */
    function mkTrap(o) {
      const cx = (o.x0 + o.x1) / 2,
        w = o.x1 - o.x0,
        cd = (o.d0 + o.d1) / 2,
        ln = o.d1 - o.d0,
        G = new THREE.Group();
      root.add(G);
      const wr = o.k === "log" ? [4, 4.4, 0, o.d - 1] : o.k === "ham" || o.k === "pist" ? [4, 1.5, 0, o.d + 0.6] : [w, ln, cx, cd];
      const wm = mesh(new THREE.PlaneGeometry(wr[0] - 0.06, wr[1]), warnM.clone(), wr[2], 0.035, -wr[3], G);
      wm.rotation.x = -Math.PI / 2;
      const q = { o, G, wm, draw() {} };
      if (o.k === "pit") {
        /* بابين ينفتحون لتحت */
        const doors = [-1, 1].map((s) => {
          const p = new THREE.Group();
          p.position.set(s < 0 ? o.x0 : o.x1, 0, -cd);
          G.add(p);
          box(w / 2 - 0.03, 0.4, ln - 0.05, topM, (-s * w) / 4, -0.2, 0, p);
          box(0.08, 0.05, ln - 0.3, ironM, (-s * w) / 2 + s * 0.1, 0.012, 0, p, 0);
          return [p, s];
        });
        q.draw = (u) => doors.forEach(([p, s]) => (p.rotation.z = s * S.pitOpen(u) * 1.45));
      } else if (o.k === "rise") {
        const b = new THREE.Group();
        G.add(b);
        box(w - 0.04, 2.3, ln - 0.05, stoneM, cx, -1.15, -cd, b);
        box(w - 0.02, 0.1, ln, topM, cx, -0.04, -cd, b);
        box(w - 0.1, 0.12, 0.08, goldM, cx, -0.32, -o.d0 + 0.02, b, 0);
        q.draw = (u) => (b.position.y = S.riseH(u) + (u != null && u < 0 ? Math.abs(Math.sin(u * 60)) * 0.035 : 0));
      } else if (o.k === "slab") {
        const b = new THREE.Group();
        G.add(b);
        box(w - 0.1, 0.95, ln - 0.1, stoneM, cx, 0.475, -cd, b);
        box(w, 0.14, ln, ironM, cx, 0.95, -cd, b);
        for (let i = 0; i < 3; i++) for (let j = 0; j < 3; j++) mesh(new THREE.ConeGeometry(0.13, 0.32, 6), spikM, o.x0 + (w * (i + 0.5)) / 3, -0.1, -(o.d0 + (ln * (j + 0.5)) / 3), b, 1).rotation.x = Math.PI;
        [-1, 1].forEach((s) => box(0.07, 6, 0.07, ironM, cx + s * w * 0.36, 4, -cd, b, 0));
        q.draw = (u) => ((b.position.y = S.slabY(u) + (u != null && u >= 0.24 && u < 1.3 ? 0 : 0.12)), (b.visible = true));
      } else if (o.k === "fire") {
        /* شبك حديد تحته فرن */
        box(w - 0.04, 0.3, ln - 0.05, ironM, cx, -0.27, -cd, G);
        const em = mesh(new THREE.PlaneGeometry(w - 0.2, ln - 0.2), new THREE.MeshBasicMaterial({ color: GL(0xff6a1a, 1), toneMapped: false }), cx, -0.1, -cd, G);
        em.rotation.x = -Math.PI / 2;
        for (let i = 0; i < 7; i++) box(w - 0.06, 0.1, 0.12, ironM, cx, -0.045, -(o.d0 + (ln * (i + 0.5)) / 7), G);
        /* جدران لهب متحركة */
        const fm = new THREE.ShaderMaterial({
          uniforms: { t: { value: 0 }, k: { value: 0 } }, transparent: true, depthWrite: false, side: THREE.DoubleSide, blending: THREE.AdditiveBlending, toneMapped: false,
          vertexShader: "varying vec2 v;varying float s;void main(){v=uv;s=position.x*1.7+position.z*2.3;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}",
          fragmentShader: "uniform float t,k;varying vec2 v;varying float s;float h(vec2 p){return fract(sin(dot(p,vec2(41.3,289.1)))*43758.5);}float n(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h(i),h(i+vec2(1,0)),f.x),mix(h(i+vec2(0,1)),h(i+vec2(1,1)),f.x),f.y);}void main(){float y=v.y/max(k,.01);vec2 p=vec2(s*1.6,v.y*3.2-t*5.5);float q=n(p)*.6+n(p*2.3)*.4;float a=smoothstep(y*.85-.22,y*.85+.12,q)*(1.-smoothstep(.7,1.,y))*step(.01,k);vec3 c=mix(vec3(1.,.13,.01),vec3(1.,.72,.16),smoothstep(.15,.75,a*(1.15-y)));gl_FragColor=vec4(c*a*.6,1.);}",
        });
        const fl = new THREE.Group();
        G.add(fl);
        for (let i = 0; i < 4; i++) {
          const p = new THREE.PlaneGeometry(w - 0.15, 2.7, 1, 1);
          p.translate(cx, 1.35, -(o.d0 + 0.15 + ((ln - 0.3) * i) / 3));
          mesh(p, fm, 0, 0, 0, fl);
        }
        [o.x0 + 0.08, cx, o.x1 - 0.08].forEach((x) => {
          const p = new THREE.PlaneGeometry(ln - 0.15, 2.7, 1, 1);
          p.rotateY(Math.PI / 2);
          p.translate(x, 1.35, -cd);
          mesh(p, fm, 0, 0, 0, fl);
        });
        const L = new THREE.PointLight(0xff7a20, 0, 9, 1.5);
        L.position.set(cx, 1, -cd);
        if (!mob) G.add(L);
        q.draw = (u, dt) => {
          const on = u != null && u >= 0 && u < S.TK.fire.a,
            k = on ? 1 : u != null && u < 0 ? 0.35 + 0.3 * Math.sin(u * 40) : 0.08;
          em.material.color.copy(GL(0xff6a1a, 0.25 + k * 2.4));
          L.intensity = k * 16;
          fm.uniforms.t.value += dt;
          fm.uniforms.k.value = u == null || u < -0.3 ? 0 : u < 0 ? 0.22 : Math.min(1, 0.3 + u * 7) * cl((S.TK.fire.a + 0.25 - u) / 0.25, 0, 1);
          fl.visible = fm.uniforms.k.value > 0.01;
          if (!on) return;
          const n = (mob ? 25 : 60) * dt;
          for (let i = 0; i < n || Math.random() < n - Math.floor(n); i++) {
            if (i > 12) break;
            const x = o.x0 + 0.15 + Math.random() * (w - 0.3),
              d = o.d0 + 0.1 + Math.random() * (ln - 0.2);
            K.cloud(x, 0.05, -d, K.rnd(0.25), 3.6 + Math.random() * 2.2, K.rnd(0.25), 0.42, 0.55, { a: 0.62, b: 0.5, h: 1.7 });
            if (Math.random() < 0.4) K.spark(x, 0.2, -d, K.rnd(0.7), 3 + Math.random() * 3, K.rnd(0.7), 0.6, 1, 0.6, 0.15);
          }
        };
      } else if (o.k === "ham") {
        const h = new THREE.Group();
        h.position.set(0, 5, -(o.d + 0.6));
        G.add(h);
        const arm = new THREE.Group();
        h.add(arm);
        box(0.12, 4.2, 0.12, ironM, 0, -2.1, 0, arm, 0);
        const head = mesh(new THREE.CylinderGeometry(0.62, 0.62, 1.2, 18), woodM, 0, -4.35, 0, arm, 1);
        head.rotation.x = Math.PI / 2;
        [-0.47, 0.47].forEach((z) => mesh(new THREE.TorusGeometry(0.64, 0.08, 6, 26), ironM, 0, -4.35, z, arm));
        box(6.4, 0.3, 0.3, woodM, 0, 0.15, 0, h, 0);
        [-3.1, 3.1].forEach((x) => box(0.3, 6, 0.3, woodM, x, -2.8, 0, h, 0));
        q.draw = (u) => (arm.rotation.z = S.hamA(u) + (u != null && u < 0 ? Math.sin(u * 50) * 0.02 : 0));
      } else if (o.k === "pist") {
        const head = box(0.7, 1.1, 1.4, ironM, 3.35, 0.65, -(o.d + 0.6), G);
        box(0.12, 1.14, 1.44, goldM, -0.36, 0, 0, head, 0);
        const rod = box(1, 0.3, 0.3, woodM, 4, 0.65, -(o.d + 0.6), G, 0);
        box(1.1, 2.2, 2, stoneM, 4.4, -0.1, -(o.d + 0.6), G);
        q.draw = (u) => {
          const tip = S.tipX(u) + (u != null && u < 0 ? Math.sin(u * 60) * 0.03 : 0);
          head.position.x = tip + 0.35;
          rod.position.x = (tip + 4.7) / 2;
          rod.scale.x = Math.max(0.01, 3.3 - tip);
        };
      } else {
        const b = new THREE.Group();
        G.add(b);
        const c = mesh(new THREE.CylinderGeometry(0.42, 0.42, 3.9, 16), woodM, 0, 0, 0, b, 1);
        c.rotation.z = Math.PI / 2;
        [-1.7, 0, 1.7].forEach((x) => (mesh(new THREE.TorusGeometry(0.43, 0.05, 6, 20), ironM, x, 0, 0, b).rotation.y = Math.PI / 2));
        for (let i = 0; i < 6; i++)
          for (let j = 0; j < 6; j++) {
            const a = (j / 6) * TAU + i * 0.5,
              s = mesh(new THREE.ConeGeometry(0.07, 0.26, 5), spikM, -1.6 + i * 0.64, Math.cos(a) * 0.52, Math.sin(a) * 0.52, b);
            s.rotation.x = a;
          }
        q.draw = (u) => {
          b.visible = u != null && u < S.TK.log.a + 0.25;
          if (!b.visible) return;
          const d = S.logD(o, u),
            dr = u < 0 ? Math.pow(-u / C.W, 1.5) * 6 : 0,
            off = u > S.TK.log.a ? (u - S.TK.log.a) * 9 : 0;
          b.position.set(0, 0.5 + dr - off, -d + off * 0.4);
          b.rotation.x = (d - o.d1) * 2;
        };
      }
      return q;
    }

    /* ---------------- المسار ---------------- */
    let course = null,
      root = null,
      traps = [],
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
      traps = [];
      /* البلاطات: نقطّع المسار عند حدود الحفر ونرسم القطع الموجودة بس */
      const cuts = new Set([-6, C.L + 8]);
      for (let d = 0; d <= C.L + 6; d += 2) cuts.add(d);
      const own = course.tr.filter((o) => o.k === "pit" || o.k === "rise" || o.k === "fire");
      course.holes.concat(own).forEach((h) => cuts.add(h.d0).add(h.d1));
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
          if (course.holes.concat(own).some((h) => mx > h.x0 && mx < h.x1 && md > h.d0 && md < h.d1)) continue;
          box(x1 - x0 - 0.03, 0.45, b - a - 0.05, topM, mx, -0.225, -md, root);
        }
      }
      /* أعمدة تحت المسار */
      for (let d = 0; d < C.L + 6; d += 4) if (!course.holes.concat(own).some((h) => h.x0 < 0.1 && h.x1 > -0.1 && d > h.d0 - 1 && d < h.d1 + 1)) box(1.2, 7, 1.2, stoneM, 0, -3.95, -d, root, 0);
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
      course.tr.forEach((o) => traps.push(mkTrap(o)));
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
      shot.length = 0;
    }
    const shot = [];

    /* ---------------- الشخصيات ---------------- */
    const CH = window.TFM_CHAR,
      chars = new Map();
    function getChar(p) {
      const key = p.id + "|" + p.role + "|" + p.col;
      let c = chars.get(p.id);
      if (c && c.key === key) return c;
      if (c) scene.remove(c.c.root), scene.remove(c.mark);
      const col = p.col;
      const ch = CH.build(THREE, { pid: p.id, col, ring: col, rr: 0.34, boxing: 0 });
      ch.root.scale.setScalar(CS);
      scene.add(ch.root);
      const mark = mesh(new THREE.ConeGeometry(0.17, 0.28, 3), new THREE.MeshBasicMaterial({ color: GL(new THREE.Color(col).getHex(), 1.7), toneMapped: false }));
      mark.rotation.x = Math.PI;
      c = { key, c: ch, mark, e: {}, ry: Math.PI, v: 0 };
      chars.set(p.id, c);
      return c;
    }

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
      } else {
        /* عرضية: نضمن عرض مشهد ثابت تقريبًا مهما كان شكل الشاشة */
        const wm = asp < 0.9 ? 16 : 30,
          dist = 25;
        fov = cl((2 * Math.atan(wm / 2 / asp / dist) * 180) / Math.PI, 22, 66);
        want.p.set(dist * 0.8, asp < 0.9 ? 21 : 18.5, -(s.focus - 1.2));
        want.l.set(0, asp < 0.9 ? 0.6 : 0.5, -s.focus);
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
    const pv = V3();
    function project(x, d, y) {
      pv.set(x, y, -d).project(camera);
      return [((pv.x + 1) / 2) * W, ((1 - pv.y) / 2) * H];
    }
    function update(s) {
      const dt = s.dt,
        t = performance.now() / 1000;
      const w = canvas.clientWidth,
        h = canvas.clientHeight;
      if (!w || !h) return;
      if (w !== W || h !== H) (W = w), (H = h), K.resize(w, h);
      if (s.seed && s.seed !== built) build(s.seed);
      if (!course) return K.frame(dt);
      const fz0 = s.role === "runner" && s.me ? s.me.d : s.focus;
      traps.forEach((q) => {
        /* البعيد ما ينرسم ولا يتحرك */
        const vis = q.o.d1 > fz0 - 20 && q.o.d0 < fz0 + 48;
        q.G.visible = vis;
        if (!vis) return;
        const u = S.phase(q.o, s.T, s.ts);
        q.draw(u, dt);
        const wm = q.wm.material;
        wm.opacity = u != null && u < 0 ? 0.42 + 0.38 * Math.sin(t * 34) : u != null && u < S.TK[q.o.k].a ? 0.3 : s.role === "master" ? 0.14 : 0;
        q.wm.visible = wm.opacity > 0.01 && !(q.o.k === "pit" && S.pitOpen(u) > 0.3);
        /* لحظة الشغل: غبار ورجّة خفيفة للقريب */
        const k = s.T && s.T[q.o.i];
        if (u != null && u >= 0 && shot[q.o.i] !== k) {
          shot[q.o.i] = k;
          if (u < 0.5) {
            const n = mob ? 6 : 14;
            if (q.o.k !== "fire" && q.o.k !== "ham") for (let i = 0; i < n; i++) K.cloud(q.o.x0 + Math.random() * (q.o.x1 - q.o.x0), 0.15, -(q.o.d + Math.random() * 1.6), K.rnd(1.6), 0.5 + Math.random(), K.rnd(1.6), 0.35, 0.8, { a: 0.4 });
            if (!lowFx && Math.abs(q.o.d - fz0) < 9) K.shake(q.o.k === "slab" || q.o.k === "rise" ? 0.16 : 0.07);
          }
        }
      });
      view(s);
      const seen = new Set();
      s.P.forEach((p, i) => {
        const c = getChar(p),
          ch = c.c,
          e = c.e;
        seen.add(p.id);
        /* المتحكم مخفي: ما ينرسم لأحد */
        if (p.role === "master") return void ((ch.root.visible = false), (c.mark.visible = false));
        const sp = Math.hypot(p.vx, p.vd);
        if (p.gh != null) c.ry = p.gh;
        else if (sp > 0.6 && !(p.ht < 0.5)) {
          const face = Math.atan2(p.vx, -p.vd);
          c.ry += Math.atan2(Math.sin(face - c.ry), Math.cos(face - c.ry)) * (1 - Math.exp(-dt * 14));
        }
        c.v += (Math.min(5, sp) - c.v) * Math.min(1, dt * 12);
        ch.root.position.set(p.x, p.y, -p.d);
        ch.root.rotation.set(p.dash ? 0.35 : 0, c.ry, p.y < -0.6 ? Math.sin(t * 9) * 0.5 : 0, "YXZ");
        /* احترق أو انسحق: مشهد قصير ثم يختفي لين يرجع */
        c.dk = p.dead === "burn" || p.dead === "crush" ? (c.dk || 0) + dt : 0;
        ch.root.scale.set(CS, p.dead === "crush" ? CS * 0.18 : CS, CS);
        if (p.dead === "burn" && c.dk < 1.2 && Math.random() < dt * 40) K.cloud(p.x + K.rnd(0.2), 0.7, -p.d + K.rnd(0.2), K.rnd(0.3), 1.4, K.rnd(0.3), 0.4, 0.7, { a: 0.5, b: 0.4, h: 1.3 });
        ch.root.visible = p.y > -5 && c.dk < 1.3 && !(p.safe && p.ht > 0.6 && Math.sin(t * 30) > 0.3);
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
        if (!seen.has(id)) scene.remove(c.c.root), scene.remove(c.mark), chars.delete(id);
      });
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
