/* =====================================================================
   أرض الحمم — المشهد ثلاثي الأبعاد (Three.js)
   64 بلاطة مستقلة فوق حفرة حمم، بإطار داكن وذهبي ومشاعل. رسم وبس، بدون أي حكم.
   ===================================================================== */
(function () {
  "use strict";
  const TAU = Math.PI * 2;
  function rng(s) {
    return () => ((s = (s * 16807) % 2147483647), s / 2147483647);
  }
  const NOISE = `float h(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453);}
float n(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h(i),h(i+vec2(1,0)),f.x),mix(h(i+vec2(0,1)),h(i+vec2(1,1)),f.x),f.y);}
float fb(vec2 p){return n(p)*.55+n(p*2.1+3.)*.3+n(p*4.3+7.)*.15;}`;
  function create(THREE, canvas, SIM) {
    const C = SIM.C,
      LA = window.LaserArena3D;
    const mob = matchMedia("(pointer:coarse)").matches || Math.min(screen.width, screen.height) < 700;
    const RM = matchMedia("(prefers-reduced-motion: reduce)").matches;
    const renderer = new THREE.WebGLRenderer({ canvas, antialias: false, powerPreference: "high-performance" });
    const pr = Math.min(window.devicePixelRatio || 1, mob ? 1.5 : 1.75);
    renderer.setPixelRatio(pr);
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.12;
    renderer.shadowMap.enabled = true;
    renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    const scene = new THREE.Scene();
    scene.background = new THREE.Color(0x140710);
    scene.fog = new THREE.Fog(0x2a0d10, 26, 60);
    const camera = new THREE.PerspectiveCamera(34, 1, 0.1, 120);
    /* p112: أجواء الماب */
    window.TFM_SCN && window.TFM_SCN(THREE, scene, "lava", { r: 13 });
    scene.add(new THREE.HemisphereLight(0xc6d2ff, 0x7a3418, 0.85));
    const sun = new THREE.DirectionalLight(0xfff0dc, 2.9);
    sun.position.set(-7, 17, 7);
    sun.castShadow = true;
    sun.shadow.mapSize.set(mob ? 1024 : 2048, mob ? 1024 : 2048);
    Object.assign(sun.shadow.camera, { left: -9.5, right: 9.5, top: 9.5, bottom: -9.5, near: 4, far: 36 });
    sun.shadow.bias = -0.0006;
    sun.shadow.normalBias = 0.03;
    scene.add(sun);
    const rim = new THREE.DirectionalLight(0xff8a4a, 1.3);
    rim.position.set(4, 6, -14);
    scene.add(rim);
    const K = window.TFM_CINE(THREE, { renderer, scene, camera, mob, RM, sun, exposure: 1.0 });
    const FX = window.TFM_MAP(THREE, K, { scene, mob });
    const uT = { value: 0 },
      uHot = { value: 0.4 };
    const std = (color, o) => new THREE.MeshStandardMaterial(Object.assign({ color, roughness: 0.75 }, o || {}));
    const add = (g, m, x, y, z, o) => {
      const e = new THREE.Mesh(g, m);
      e.position.set(x, y, z);
      e.castShadow = !(o && o.ns);
      e.receiveShadow = true;
      ((o && o.p) || scene).add(e);
      return e;
    };
    const gold = std(0xc98f3c, { metalness: 0.92, roughness: 0.34, envMapIntensity: 1.5 }),
      stone = K.world(K.stone("rock", 0xd8c8c6), 0.42),
      dark = FX.glow(K.world(K.stone("wall", 0xa89a9e), 0.4), -5.2, 1.3, 1),
      strip = new THREE.MeshBasicMaterial({ color: 0xc87a10, toneMapped: false });
    /* ---- البلاطات: كل وحدة لها حركتها ---- */
    const N2 = C.N * C.N,
      TH = 0.34;
    const tileT = (() => {
      const S = 512,
        c = document.createElement("canvas");
      c.width = c.height = S;
      const x = c.getContext("2d"),
        r = rng(77);
      const g = x.createLinearGradient(0, 0, S, S);
      g.addColorStop(0, "#6d6470");
      g.addColorStop(1, "#51485a");
      x.fillStyle = g;
      x.fillRect(0, 0, S, S);
      for (let i = 0; i < 1500; i++) {
        x.fillStyle = r() < 0.5 ? "rgba(20,12,24,.13)" : "rgba(255,240,230,.07)";
        x.fillRect(r() * S, r() * S, 1 + r() * 5, 1 + r() * 4);
      }
      const rr = (m, q, w, col) => {
        x.beginPath();
        x.roundRect(m, m, S - 2 * m, S - 2 * m, q);
        x.lineWidth = w;
        x.strokeStyle = col;
        x.stroke();
      };
      rr(4, 10, 14, "rgba(15,8,16,.8)");
      rr(27, 26, 9, "#a8702a");
      rr(26, 26, 3.5, "#f0bd62");
      const t = new THREE.CanvasTexture(c);
      t.colorSpace = THREE.SRGBColorSpace;
      t.anisotropy = 8;
      return t;
    })();
    const side = K.world(K.stone("rock", 0xb8a8b0), 0.5),
      topM = std(0xd8d0d6, { map: tileT, normalMap: K.lib("slab").normalMap, roughnessMap: K.lib("slab").roughnessMap, roughness: 1, normalScale: new THREE.Vector2(0.9, 0.9), envMapIntensity: 0.8 });
    const tiles = new THREE.InstancedMesh(new THREE.BoxGeometry(C.T, TH, C.T), [side, side, topM, side, side, side], N2);
    tiles.castShadow = tiles.receiveShadow = true;
    tiles.frustumCulled = false;
    {
      const r = rng(9),
        c = new THREE.Color();
      for (let i = 0; i < N2; i++) tiles.setColorAt(i, c.setScalar(0.88 + r() * 0.24));
    }
    scene.add(tiles);
    /* طبقة الإنذار: توهج أحمر بحافة مضيئة وخط متقطع ينبض (مو لون بس) */
    const aK = new THREE.InstancedBufferAttribute(new Float32Array(N2), 1);
    const wG = new THREE.PlaneGeometry(C.T - 0.02, C.T - 0.02);
    wG.rotateX(-Math.PI / 2);
    wG.setAttribute("aK", aK);
    const wM = new THREE.ShaderMaterial({
      transparent: true,
      depthWrite: false,
      toneMapped: false,
      uniforms: { t: uT },
      vertexShader: "attribute float aK;varying vec2 v;varying float k;void main(){v=uv;k=aK;gl_Position=projectionMatrix*modelViewMatrix*instanceMatrix*vec4(position,1.);}",
      fragmentShader: `uniform float t;varying vec2 v;varying float k;void main(){if(k<=0.)discard;
vec2 q=abs(v-.5)*2.;float e=max(q.x,q.y);
float f=mix(5.,17.,k*k);float p=.5+.5*sin(t*f);p=mix(p,1.,smoothstep(.9,1.,k)*.6);
float ed=smoothstep(.86,.95,e);
float al=q.x>q.y?v.y:v.x;float ds=step(.5,fract(al*7.+t*.6))*smoothstep(.62,.65,e)*(1.-smoothstep(.71,.74,e));
vec3 c=mix(vec3(.8,.07,.06),vec3(1.,.27,.16),p*.7);c=mix(c,vec3(1.,.62,.22),ed);c=mix(c,vec3(1.,.93,.72),max(ds*.85,smoothstep(.95,.985,e)*(.5+p*.5)));
float a=mix(.72,.94,p)*smoothstep(0.,.05,k);a=max(a,ed);a=max(a,ds*.9);gl_FragColor=vec4(c,a);
}`,
    });
    const warnI = new THREE.InstancedMesh(wG, wM, N2);
    warnI.frustumCulled = false;
    warnI.renderOrder = 1;
    scene.add(warnI);
    const splF = [];
    const LVY = -2.5; /* سطح الحمم داخل الحفرة */
    /* ---- الحفرة والإطار ---- */
    {
      const S = C.H + 0.08,
        E = 0.62;
      const wall = new THREE.ShaderMaterial({
        side: THREE.BackSide,
        vertexShader: "varying vec3 v;void main(){v=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}",
        fragmentShader: `varying vec3 v;void main(){float h=clamp((v.y+3.)/6.,0.,1.);float a=abs(v.x)>abs(v.z)?v.z:v.x;float b=smoothstep(.46,.5,abs(fract(a*1.1)-.5));vec3 c=mix(vec3(.95,.27,.03),vec3(.07,.03,.045),pow(h,.42));c*=1.-b*.45;gl_FragColor=vec4(c,1.);
}`,
      });
      const bx = new THREE.Mesh(new THREE.BoxGeometry(S * 2, 6, S * 2), wall);
      bx.position.y = -3.4;
      scene.add(bx);
      [0, 1, 2, 3].forEach((i) => {
        const g = new THREE.Group();
        g.rotation.y = (i * Math.PI) / 2;
        scene.add(g);
        const L = (S + E) * 2;
        add(new THREE.BoxGeometry(L, 5, E), dark, 0, -2.42, S + E / 2, { p: g });
        add(new THREE.BoxGeometry(L, 0.16, E + 0.1), stone, 0, 0.14, S + E / 2, { p: g });
        add(new THREE.BoxGeometry(L, 0.09, 0.1), gold, 0, 0.2, S + 0.04, { p: g });
        add(new THREE.BoxGeometry(L, 0.09, 0.1), gold, 0, 0.2, S + E, { p: g });
        [-0.62, 0, 0.62].forEach((k) => add(new THREE.BoxGeometry(S * 0.5, 0.05, 0.16), strip, k * S, 0.235, S + E / 2, { p: g, ns: 1 }));
        for (let j = -3; j <= 3; j++) add(new THREE.BoxGeometry(0.14, 1.6, 0.08), gold, j * 1.95, -0.72, S + E + 0.02, { p: g, ns: 1 });
      });
    }
    /* تاج مرسوم (للعمود والرايات) */
    const crown = (bg) => {
      const c = document.createElement("canvas");
      c.width = 128;
      c.height = 192;
      const x = c.getContext("2d");
      if (bg) {
        const g = x.createLinearGradient(0, 0, 0, 192);
        g.addColorStop(0, "#a5161c");
        g.addColorStop(1, "#5a0a12");
        x.fillStyle = g;
        x.fillRect(0, 0, 128, 192);
        x.strokeStyle = "#f0b040";
        x.lineWidth = 9;
        x.strokeRect(6, -20, 116, 206);
      }
      x.translate(64, 96);
      x.fillStyle = "#ffc94a";
      x.beginPath();
      [[-40, 26], [-46, -16], [-22, 4], [0, -34], [22, 4], [46, -16], [40, 26]].forEach((p) => x.lineTo(...p));
      x.fill();
      x.fillRect(-40, 31, 80, 9);
      [[-46, -20], [0, -39], [46, -20]].forEach(([a, b]) => (x.beginPath(), x.arc(a, b, 6.5, 0, TAU), x.fill()));
      const t = new THREE.CanvasTexture(c);
      t.colorSpace = THREE.SRGBColorSpace;
      return t;
    };
    /* ---- لهب (لوحة تواجه الكاميرا بشيدر خفيف) ---- */
    const flameG = new THREE.PlaneGeometry(1, 1.7);
    flameG.translate(0, 0.72, 0);
    const flameM = FX.flame();
    const flame = (x, y, z, k, p) => {
      const f = new THREE.Mesh(flameG, flameM);
      f.position.set(x, y, z);
      f.scale.setScalar(k);
      f.renderOrder = 5;
      (p || scene).add(f);
      return f;
    };
    /* ---- الأبراج الستة بمشاعلها، والرايات ---- */
    const banT = crown(1);
    const Q0 = C.H + 0.42;
    [[-1, 1, 1], [1, 1, 1], [-1, -1, 0], [1, -1, 0], [-0.36, -1, 0], [0.36, -1, 0]].forEach(([sx, sz, near], i) => {
      const g = new THREE.Group();
      g.position.set(sx * Q0, 0, sz * Q0);
      scene.add(g);
      const h = near ? 0.55 : 1.5,
        w = i > 3 ? 0.9 : 1.3;
      add(new THREE.BoxGeometry(w, h + 4, w), dark, 0, h / 2 - 2, 0, { p: g });
      add(new THREE.BoxGeometry(w + 0.24, 0.17, w + 0.24), gold, 0, h, 0, { p: g });
      [[-1, -1], [1, -1], [-1, 1], [1, 1]].forEach(([a, b]) => add(new THREE.BoxGeometry(0.12, h + 0.8, 0.12), gold, a * (w / 2), h / 2 - 0.4, b * (w / 2), { p: g, ns: 1 }));
      if (near) add(new THREE.BoxGeometry(w * 0.62, 0.12, w * 0.62), strip, 0, h + 0.12, 0, { p: g, ns: 1 });
      else {
        add(new THREE.CylinderGeometry(w * 0.42, w * 0.28, 0.28, 18), gold, 0, h + 0.2, 0, { p: g });
        flame(0, h + 0.26, 0, w * 1.35, g);
      }
    });
    [-1, 1].forEach((s) => {
      const b = add(new THREE.PlaneGeometry(1.7, 2.9), new THREE.MeshStandardMaterial({ map: banT, side: THREE.DoubleSide, roughness: 0.9, emissive: 0x3a0508 }), s * C.H * 0.68, 1.5, -Q0 - 1.3, { ns: 1 });
      b.rotation.x = -0.16;
    });
    /* ---- الحمم وصخور حولها ---- */
    {
      const lv = new THREE.Mesh(
        new THREE.CircleGeometry(46, 48),
        FX.lava({ k: 0.85, fade: [15, 42] }),
      );
      lv.rotation.x = -Math.PI / 2;
      lv.position.y = -5.2;
      scene.add(lv);
      const lp = new THREE.Mesh(new THREE.PlaneGeometry(C.H * 2 + 0.16, C.H * 2 + 0.16), FX.lava({ k: 1.25, heat: 0.22, v: 1.6, fade: [900, 999] }));
      lp.rotation.x = -Math.PI / 2;
      lp.position.y = LVY;
      scene.add(lp);
      const r = rng(21),
        rk = new THREE.InstancedMesh(K.orb(5, (x, y, z) => [0.72 + K.f3(x * 2 + 5, y * 2, z * 2, 4) * 0.62, 0]), FX.glow(K.stone("rock", 0xb9b2b4), -5.2, 1.5, 1.1), 46),
        o = new THREE.Object3D();
      for (let i = 0; i < 46; i++) {
        const a = r() * TAU,
          d = 13 + r() * 13,
          k = 0.8 + r() * 2.2;
        o.position.set(Math.cos(a) * d, -4.9 + k * 0.25 + (Math.sin(a) < -0.2 ? r() * 2.4 : 0), Math.sin(a) * d);
        o.rotation.set(r() * 3, r() * 3, r() * 3);
        o.scale.set(k, k * (0.8 + r()), k);
        o.updateMatrix();
        rk.setMatrixAt(i, o.matrix);
      }
      scene.add(rk);
    }
    FX.volcano({ x: -16, y: -5.4, z: -12, r: 6.8, h: 8.2, seed: 3, face: 0.9 });
    FX.volcano({ x: 17, y: -5.4, z: -10.5, r: 5.6, h: 6.4, seed: 8, face: 2.2 });
    FX.volcano({ x: -14, y: -5.3, z: 3, r: 2.6, h: 2, seed: 6, n: 4, smoke: 0, sn: 60 });
    FX.volcano({ x: 13.5, y: -5.3, z: 4, r: 2.3, h: 1.7, seed: 9, n: 4, smoke: 0, sn: 60 });
    FX.pops(-5.2, 9.5, 18, 18, 1);
    const crT = crown(0);
    /* ---- جسيمات: شرر الذراع + غبار الهبوط + انفجار الاحتراق ---- */
    const sparks = { put: (x, y, z, vx, vy, vz, l, r, g, b) => K.spark(x, y, z, vx, vy + 1.4, vz, l, r, g, b), step() {} },
      dust = { put: (x, y, z, vx, vy, vz, l, r) => K.cloud(x, y + 0.04, z, vx * 0.75, vy * 0.45, vz * 0.75, 0.3, l * 1.6, { a: r < 0.4 ? 0.5 : 0.36, b: r < 0.4 ? 0.3 : 1 }), step() {} };
    const rnd = (a) => (Math.random() - 0.5) * 2 * a;
    /* موجة صدمة على الأرض */
    const wave = (x, z, col, k) => K.wave(x, z, col, k);
    /* ---- القوى ---- */
    const sign = (e, col) => {
      const c = document.createElement("canvas");
      c.width = c.height = 128;
      const x = c.getContext("2d");
      if (col) {
        const g = x.createRadialGradient(64, 50, 6, 64, 64, 62);
        g.addColorStop(0, "#fff");
        g.addColorStop(0.72, "#fff4dc");
        g.addColorStop(1, col);
        x.fillStyle = g;
        x.beginPath();
        x.arc(64, 64, 58, 0, TAU);
        x.fill();
        x.lineWidth = 11;
        x.strokeStyle = col;
        x.stroke();
      }
      x.font = (col ? 74 : 100) + "px sans-serif";
      x.textAlign = "center";
      x.textBaseline = "middle";
      x.fillStyle = "#ffd84a";
      x.fillText(e, 64, 70);
      const t = new THREE.CanvasTexture(c);
      t.colorSpace = THREE.SRGBColorSpace;
      return t;
    };
    const starT = sign("★"),
      ICOL = { sp: "#ffb800", gl: "#ff3b3b", bg: "#ff8a1e", sh: "#35c8ff", wv: "#7dffd0" },
      IK = {};
    Object.keys(ICOL).forEach((k) => (IK[k] = { map: sign(SIM.IT[k][0], ICOL[k]), col: new THREE.Color(ICOL[k]) }));
    const beamG = new THREE.CylinderGeometry(0.5, 0.62, 2.6, 24, 1, true);
    beamG.translate(0, 1.3, 0);
    const its = new Map();
    function drawItems(L, t) {
      const on = new Set();
      L.forEach((o) => {
        on.add(o.i);
        let e = its.get(o.i);
        if (!e) {
          e = new THREE.Group();
          const sp = new THREE.Sprite(new THREE.SpriteMaterial({ map: IK[o.k].map, toneMapped: false }));
          sp.scale.setScalar(o.k === "bg" ? 1.75 : 1.15);
          sp.renderOrder = 7;
          const rg = new THREE.Mesh(new THREE.RingGeometry(0.62, 0.78, 36), new THREE.MeshBasicMaterial({ color: IK[o.k].col, toneMapped: false, transparent: true, depthWrite: false }));
          rg.rotation.x = -Math.PI / 2;
          rg.position.y = 0.04;
          const bm = new THREE.Mesh(beamG, new THREE.ShaderMaterial({ transparent: true, depthWrite: false, side: THREE.DoubleSide, uniforms: { c: { value: IK[o.k].col } }, vertexShader: "varying float y;void main(){y=uv.y;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}", fragmentShader: "uniform vec3 c;varying float y;void main(){gl_FragColor=vec4(c,pow(1.-y,1.6)*.5);}" }));
          bm.renderOrder = 6;
          e.add(sp, rg, bm);
          e.userData = { sp, rg };
          e.position.set(o.x, 0, o.z);
          scene.add(e);
          its.set(o.i, e);
          wave(o.x, o.z, ICOL[o.k], 1.3);
        }
        const k = Math.min(1, o.u * 4);
        e.scale.setScalar(k);
        e.userData.sp.position.y = 0.95 + Math.sin(t * 3 + o.i) * 0.13;
        e.userData.rg.scale.setScalar(1 + Math.sin(t * 5) * 0.08);
        e.visible = o.l > 2 || Math.sin(t * 16) > -0.3; /* يومض قبل ما يختفي */
      });
      its.forEach((e, i) => {
        if (on.has(i)) return;
        scene.remove(e);
        its.delete(i);
      });
    }
    /* ---- مسدس القفاز وطلقته ---- */
    const bubM = new THREE.MeshBasicMaterial({ color: 0x6fd8ff, transparent: true, opacity: 0.3, depthWrite: false, toneMapped: false }),
      gunM = new THREE.MeshStandardMaterial({ color: 0x394050, metalness: 0.7, roughness: 0.3 }),
      redM_ = new THREE.MeshStandardMaterial({ color: 0xff2b2b, roughness: 0.35, emissive: 0x6a0000 }),
      whiteM_ = new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.5 });
    function mkGlove(k) {
      const g = new THREE.Group(),
        a = new THREE.Mesh(new THREE.SphereGeometry(0.3, 18, 14), redM_),
        th = new THREE.Mesh(new THREE.SphereGeometry(0.13, 12, 10), redM_),
        cf = new THREE.Mesh(new THREE.CylinderGeometry(0.19, 0.19, 0.16, 16), whiteM_);
      a.scale.set(1, 0.9, 1.15);
      th.position.set(0.24, -0.04, 0.06);
      cf.rotation.x = Math.PI / 2;
      cf.position.z = -0.34;
      g.add(a, th, cf);
      g.scale.setScalar(k || 1);
      return g;
    }
    function mkGun() {
      const g = new THREE.Group(),
        br = new THREE.Mesh(new THREE.CylinderGeometry(0.17, 0.2, 0.75, 16), gunM),
        gr = new THREE.Mesh(new THREE.BoxGeometry(0.13, 0.36, 0.18), gunM),
        gl = mkGlove(0.75);
      br.rotation.x = Math.PI / 2;
      br.position.z = 0.15;
      gr.position.set(0, -0.24, -0.08);
      gl.position.z = 0.72;
      g.add(br, gr, gl);
      return g;
    }
    const shots = [];
    function shot(x, z, tx, tz) {
      const g = mkGlove(1.6),
        sp = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.06, 1, 8), gunM);
      scene.add(g, sp);
      shots.push({ g, sp, x, z, tx, tz, u: 0, d: Math.max(0.12, Math.hypot(tx - x, tz - z) / 34) });
      wave(x, z, "#ff8a1e", 1);
    }
    function stepShots(dt) {
      for (let i = shots.length - 1; i >= 0; i--) {
        const s = shots[i];
        s.u += dt / s.d;
        const k = Math.min(1, s.u),
          x = s.x + (s.tx - s.x) * k,
          z = s.z + (s.tz - s.z) * k,
          len = Math.hypot(x - s.x, z - s.z),
          a = Math.atan2(s.tx - s.x, s.tz - s.z);
        s.g.position.set(x, 0.9, z);
        s.g.rotation.y = a;
        s.sp.position.set((s.x + x) / 2, 0.9, (s.z + z) / 2);
        s.sp.rotation.set(Math.PI / 2, a, 0, "YXZ");
        s.sp.scale.y = Math.max(0.01, len);
        if (s.u >= 1.5) {
          scene.remove(s.g, s.sp);
          shots.splice(i, 1);
        }
      }
    }
    /* ---- الشخصيات ---- */
    const CS = 1.42,
      CH = window.TFM_CHAR;
    const ents = new Map();
    K.tune(scene);
    function ent(p) {
      let e = ents.get(p.id);
      if (e) return e;
      const c = CH.build(THREE, { pid: p.id, col: p.col, ring: p.col, rr: 0.4, boxing: 1 });
      K.hero(c);
      c.root.scale.setScalar(CS);
      scene.add(c.root);
      /* مثلث بلون اللاعب فوق راسه (بدون أسماء) */
      const mk = new THREE.Group();
      const sh = new THREE.Shape();
      sh.moveTo(-0.3, 0.24);
      sh.lineTo(0.3, 0.24);
      sh.lineTo(0, -0.2);
      const tri = (k, col, z) => {
        const m = new THREE.Mesh(new THREE.ShapeGeometry(sh), new THREE.MeshBasicMaterial({ color: col, toneMapped: false, depthTest: false, transparent: true }));
        m.scale.setScalar(k);
        m.position.z = z;
        m.renderOrder = 8 + z;
        mk.add(m);
      };
      tri(1.38, 0xffffff, 0);
      tri(1, p.col, 0.01);
      mk.scale.setScalar(p.me ? 0.92 : 0.6);
      /* تاج المتصدر */
      const cw = new THREE.Mesh(new THREE.PlaneGeometry(0.62, 0.93), new THREE.MeshBasicMaterial({ map: crT, transparent: true, depthTest: false, toneMapped: false }));
      cw.position.set(0, 0.62, 0.02);
      cw.renderOrder = 9;
      mk.add(cw);
      /* نجوم الدوخة */
      const sr = new THREE.Group();
      for (let i = 0; i < 4; i++) {
        const q = new THREE.Sprite(new THREE.SpriteMaterial({ map: starT, depthTest: false, toneMapped: false }));
        q.scale.setScalar(0.24);
        q.position.set(Math.cos((i * TAU) / 4) * 0.36, 0, Math.sin((i * TAU) / 4) * 0.36);
        q.renderOrder = 9;
        sr.add(q);
      }
      sr.position.y = 1.28;
      c.root.add(sr);
      scene.add(mk);
      e = { c, mk, cw, sr, x: p.x, z: p.z, h: Math.atan2(-p.x, -p.z), ph: 0, sp: 0, y: 0, vy: 0, sq: 0, dk: 0 };
      ents.set(p.id, e);
      return e;
    }
    const lerpA = (a, b, k) => a + (((((b - a + Math.PI) % TAU) + TAU) % TAU) - Math.PI) * k;
    let shake = 0;
    function drawP(p, dt, t) {
      const e = ent(p),
        c = e.c;
      const falling = p.f != null && p.f >= 0;
      if (!falling && e.dk) {
        /* جولة جديدة */
        e.dk = 0;
        K.reset(c);
        e.x = p.x;
        e.z = p.z;
      }
      if (falling) {
        if (!e.dk) {
          e.dk = 1;
          if (p.h != null) e.h = p.h;
          e.mk.visible = e.sr.visible = false;
        }
        K.die(c, { kind: "lava", k: p.f, x: p.x, z: p.z, y0: 0, h: e.h, cs: CS, surf: LVY, me: p.me, pop: 4.1 }, dt);
        return;
      }
      e.mk.visible = true;
      const k = p.me ? 1 : 1 - Math.exp(-dt * (p.sm ? 32 : 12));
      const nx = e.x + (p.x - e.x) * k,
        nz = e.z + (p.z - e.z) * k;
      const v = Math.hypot(nx - e.x, nz - e.z) / Math.max(dt, 1e-3);
      e.x = nx;
      e.z = nz;
      e.sp += (Math.min(5.5, v) - e.sp) * Math.min(1, dt * 12);
      if (p.h != null) e.h = lerpA(e.h, p.h, 1 - Math.exp(-dt * 14));
      const y = p.y || 0,
        air = y > 0.001;
      if (air && !e.air) {
        e.air = 1;
        e.sqv = -4;
        for (let i = 0; i < 7; i++) {
          const a = (i / 7) * TAU;
          dust.put(e.x, 0.12, e.z, Math.cos(a) * 1.5, 0.5, Math.sin(a) * 1.5, 0.35, 0.86, 0.78, 0.68, 0);
        }
      } else if (!air && e.air) {
        e.air = 0;
        e.sqv = 6;
        for (let i = 0; i < 12; i++) {
          const a = (i / 12) * TAU + rnd(0.2);
          dust.put(e.x, 0.1, e.z, Math.cos(a) * 2.3, 0.7 + Math.random(), Math.sin(a) * 2.3, 0.45, 0.95, 0.88, 0.78, 2);
        }
        wave(e.x, e.z, 0xfff0d8, 1);
      }
      e.sqv = (e.sqv || 0) + (-240 * e.sq - 17 * (e.sqv || 0)) * Math.min(dt, 0.03);
      e.sq = Math.max(-0.2, Math.min(0.24, e.sq + e.sqv * dt));
      const vy = air ? (y - (e.py || 0)) / Math.max(dt, 1e-3) : 0; /* يتمدد وهو طالع وينضغط وهو نازل */
      e.py = y;
      e.sv = (e.sv || 0) + (Math.max(-0.07, Math.min(0.13, vy * 0.016)) - (e.sv || 0)) * Math.min(1, dt * 14);
      /* الضربة: القفاز ينطلق ويرجع */
      e.at = air ? (e.at || 0) + dt : 0;
      const ov = K.act(e, { p, air, ju: e.at / C.JT, pn: p.pn, ht: p.ht >= 0 && p.ht < 0.75 ? p.ht : -1, hs: 1 });
      c.arms.forEach((a) => a.hand.scale.setScalar((p.gl ? 1.75 : 1.08) * e.gl));
      /* مسدس القفاز فوق كتفه، والدرع فقاعة حوله */
      if (p.am > 0 && !e.gun) scene.add((e.gun = mkGun()));
      if (e.gun) {
        e.gun.visible = p.am > 0 && !p.f;
        e.gun.position.set(e.x + Math.cos(e.h) * 0.55 + Math.sin(e.h) * 0.25, y + 0.95, e.z - Math.sin(e.h) * 0.55 + Math.cos(e.h) * 0.25);
        e.gun.rotation.y = e.h;
      }
      if (p.sh && !e.bub) scene.add((e.bub = new THREE.Mesh(new THREE.SphereGeometry(1.05, 24, 16), bubM)));
      if (e.bub) {
        e.bub.visible = !!p.sh && !p.f;
        e.bub.position.set(e.x, y + 0.85, e.z);
        e.bub.scale.setScalar(1 + Math.sin(t * 7) * 0.04);
      }
      /* المضروب: وميض، يميل لورا، ونجوم */
      const hit = p.ht >= 0 && p.ht < 0.9;
      e.sr.visible = false;
      e.cw.visible = !!p.cr;
      if (p.sp && e.sp > 1 && Math.random() < 0.7) sparks.put(e.x + rnd(0.25), 0.15 + Math.random() * 0.8, e.z + rnd(0.25), rnd(0.3), 0.3, rnd(0.3), 0.35, 1, 0.8, 0.1, 0);
      const w = p.win ? Math.abs(Math.sin(t * 6)) * 0.55 : 0;
            const hu = hit ? Math.min(1, p.ht / 0.62) : 1,
        tl = hu < 1 ? Math.sin(Math.pow(hu, 0.62) * Math.PI) * (p.hm ? 1 : 0.26) : 0,
        hp = hu < 1 ? Math.sin(Math.min(1, hu / 0.75) * Math.PI) * (p.hm ? 0.6 : 0.05) : 0;
      c.ring.visible = c.disc.visible = tl < 0.7;
      c.ring.rotation.x = c.disc.rotation.x = -Math.PI / 2 + tl; /* الحلقة تبقى مسطحة على الأرض */
      if (p.gh != null) e.h = lerpA(e.h, p.gh, 1 - Math.exp(-dt * 26));
      if (tl) e.h = Math.atan2(-p.hx, -p.hz); /* وجهه لليم اللي ضربه */
      c.root.position.set(e.x + Math.sin(e.h) * e.lun, y + w + hp, e.z + Math.cos(e.h) * e.lun);
      c.root.rotation.set(-tl, p.win ? t * 3 : e.h, 0, "YXZ");
      c.root.scale.set(CS * (1 + (e.sq - e.sv) * 0.6), CS * (1 - e.sq + e.sv), CS * (1 + (e.sq - e.sv) * 0.6));
      K.contact(e, p, e.x, y, e.z, e.h, CS, dt);
      /* الجري والقفز */
      CH.drive(THREE, c, { v: e.sp / CS, air, vy: vy / CS, hit: hit ? 0.3 * Math.max(0, 1 - p.ht / 0.7) : 0, win: p.win, gl: p.gl || p.gu < 0.4, ov }, dt);
      c.ring.position.y = (0.02 - y) / CS + 0.014;
      c.disc.position.y = (0.02 - y) / CS + 0.01;
      e.mk.position.set(e.x, y + 2.12 + (p.me ? Math.sin(t * 5) * 0.07 : 0), e.z);
      e.mk.quaternion.copy(camera.quaternion);
    }
    /* ---- الكاميرا: الساحة كاملة دايمًا، والجوال العمودي من زاوية أعلى ---- */
    let W = 0,
      H = 0,
      TC = 0,
      camD = [30, 30, 30, 30],
      camE = 0.8,
      lkZ = [0, 0, 0, 0],
      zm = 0;
    const look = new THREE.Vector3();
    function resize() {
      const w = canvas.clientWidth || 300,
        h = canvas.clientHeight || 200;
      const tc = canvas.closest(".is-touch") ? 1 : 0;
      if (w === W && h === H && tc === TC) return;
      TC = tc;
      W = w;
      H = h;
      K.resize(w, h);
      camera.aspect = w / h;
      const tall = camera.aspect < 1;
      const el = ((tall ? 60 : 47) * Math.PI) / 180;
      lkZ = tall ? [1.3, 1, 0.1, -0.1] : [0.35, 0.3, 0.2, 0.2];
      /* أصغر مسافة تدخل فيها كل حدود الساحة بالشاشة */
      const xl = tc && !tall && camera.aspect < 1.75 ? 0.7 : 0.99, /* الآيباد: مكان للأزرار على الجنبين */
        q = new THREE.Vector3();
      /* مسافة الكاميرا لكل مرحلة من مراحل تصغير الساحة */
      camD = [0, 1, 2, 2.35].map((l, li) => {
        look.set(0, 0, lkZ[li]);
        const e = C.H - l * C.P + (l ? 0.5 : tall ? 0.3 : 0.62),
          pts = [];
        [[-1, -1], [1, -1], [-1, 1], [1, 1], [0, -1], [0, 1]].forEach(([a, b]) => pts.push(new THREE.Vector3(a * e, b < 0 ? 1.7 : 0.2, b * e)));
        for (let d = 8; d < 70; d += 0.3) {
          camera.position.set(0, Math.sin(el) * d, look.z + Math.cos(el) * d);
          camera.lookAt(look);
          camera.updateMatrixWorld();
          camera.updateProjectionMatrix();
          if (pts.every((p) => (q.copy(p).project(camera), Math.abs(q.x) < xl && q.y < (tall ? 0.95 : 0.84) && q.y > (tall ? -0.98 : -0.99)))) return d;
        }
        return 70;
      });
      camE = el;
      const cd = camD[0];
      scene.fog.near = cd + 4;
      scene.fog.far = cd + 36;
    }
    /* ---- حركة البلاطات من وقت الجولة بس ---- */
    const o3 = new THREE.Object3D(),
      zero = new THREE.Matrix4().makeScale(0, 0, 0),
      jr = Array.from({ length: N2 }, ((r) => () => [r() * 2 - 1, r() * 2 - 1, r()])(rng(31)));
    let lts = -9;
    const bk = new Uint8Array(N2);
    function drawTiles(s, t) {
      const P = s.plan,
        ts = s.ts;
      for (let i = 0; i < N2; i++) {
        const [x, z] = SIM.cen(i),
          E = P && SIM.evOf(P, i, ts),
          u = E ? ts - E[1] : -1,
          w = E ? (ts - E[0]) / (E[1] - E[0]) : -1,
          rs = E ? E[2] - ts : 1e9 /* باقي على رجوعها */,
          j = jr[i];
        if (rs < 0.75) {
          /* ترجع تطلع من الحمم وتستقر */
          const q = rs / 0.75;
          o3.position.set(x, -TH / 2 - 3.4 * q * q, z);
          o3.rotation.set(j[0] * q * 0.35, 0, j[1] * q * 0.35);
          o3.scale.setScalar(1);
          o3.updateMatrix();
          tiles.setMatrixAt(i, o3.matrix);
          warnI.setMatrixAt(i, zero);
          aK.array[i] = 0.5 * q;
          if (rs < 0.1 && !bk[i]) (bk[i] = 1), dust.put(x + rnd(0.7), 0.02, z + rnd(0.7), rnd(0.8), 0.5, rnd(0.8), 0.5, 0.7, 0.55, 0.48, 0);
          else if (rs > 0.2) bk[i] = 0;
          continue;
        }
        if (u > 1.05) {
          tiles.setMatrixAt(i, zero);
          warnI.setMatrixAt(i, zero);
          aK.array[i] = 0;
          continue;
        }
        let y = -TH / 2,
          rx = 0,
          rz = 0,
          dx = 0;
        if (P && u < 0 && u > -0.42 && w > 0) {
          /* رجّة قبل السقوط */
          const a = (1 + u / 0.42) * (RM ? 0.3 : 1);
          y += -0.05 * a + Math.sin(t * 70 + i) * 0.016 * a;
          rx = Math.sin(t * 61 + i * 3) * 0.018 * a;
          rz = Math.cos(t * 67 + i * 5) * 0.018 * a;
        } else if (u >= 0) {
          const q = Math.max(0, u - 0.03 * j[2]);
          y -= 0.05 + 10 * q * q;
          rx = j[0] * (0.1 + q * 1.5) * Math.min(1, q * 8);
          rz = j[1] * (0.1 + q * 1.5) * Math.min(1, q * 8);
          dx = j[0] * q * 0.3;
          if (y < LVY && y > LVY - 0.9 && !splF[i]) (splF[i] = 1), K.splash(x, LVY, z, "lava", 0.22);
          if (lts < E[1] && u < 0.5) {
            splF[i] = 0;
            for (let n = 0; n < (mob ? 2 : 4); n++) dust.put(x + rnd(0.8), 0.02, z + rnd(0.8), rnd(0.7), 0.5 + Math.random() * 0.9, rnd(0.7), 0.55, 0.62, 0.45, 0.4, 0);
            for (let n = 0; n < (mob ? 2 : 5); n++) sparks.put(x + rnd(0.8), 0, z + rnd(0.8), rnd(1), 1.5 + Math.random() * 3, rnd(1), 0.45 + Math.random() * 0.35, 1, 0.5, 0.12, 6);
            if (!RM) shake = Math.max(shake, 0.09);
          }
        }
        o3.position.set(x + dx, y, z);
        o3.rotation.set(rx, 0, rz);
        o3.scale.setScalar(1);
        o3.updateMatrix();
        tiles.setMatrixAt(i, o3.matrix);
        aK.array[i] = w > 0 ? Math.min(1, w) * 0.97 + 0.03 : 0;
        if (w > 0) {
          o3.translateY(TH / 2 + 0.012);
          o3.updateMatrix();
          warnI.setMatrixAt(i, o3.matrix);
          if (u < 0 && Math.random() < 0.01) sparks.put(x + rnd(0.75), 0.03, z + rnd(0.75), rnd(0.2), 0.8 + Math.random(), rnd(0.2), 0.6, 1, 0.5, 0.15, 0);
        } else warnI.setMatrixAt(i, zero);
      }
      lts = ts;
      tiles.instanceMatrix.needsUpdate = warnI.instanceMatrix.needsUpdate = aK.needsUpdate = true;
    }
    function update(s) {
      const dt = s.dt,
        t = performance.now() / 1000;
      resize();
      uT.value = (uT.value + dt) % 1000;
      drawTiles(s, t);
      const ids = new Set();
      s.P.forEach((p) => {
        ids.add(p.id);
        drawP(p, dt, t);
      });
      ents.forEach((e, id) => {
        if (ids.has(id)) return;
        scene.remove(e.c.root, e.mk);
        e.gun && scene.remove(e.gun);
        e.bub && scene.remove(e.bub);
        ents.delete(id);
      });
      drawItems(s.items || [], t);
      stepShots(dt);
      sparks.step(dt);
      dust.step(dt);
      if (shake) K.shake(shake * 0.7), (shake = 0);
let zt = 0;
      if (s.plan) s.plan.W.forEach((w) => w.r && (zt += Math.max(0, Math.min(1, (s.ts - w.f - 0.5) / 1.4))));
      zm = zt < zm - 0.5 ? zt : zm + (zt - zm) * Math.min(1, dt * 5);
      const z0 = Math.min(2, Math.floor(zm)),
        lz = lkZ[z0] + (lkZ[z0 + 1] - lkZ[z0]) * Math.min(1, zm - z0),
        zd = camD[z0] + (camD[z0 + 1] - camD[z0]) * Math.min(1, zm - z0);
      look.set(0, 0, lz);
      camera.position.set(0, Math.sin(camE) * zd, lz + Math.cos(camE) * zd);
      camera.lookAt(look);
      K.frame(dt);
    }
    return {
      update,
      shot,
      renderer,
      scene,
      camera,
      K,
      quality: K.quality,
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
  window.TILE3D = { create };
})();
