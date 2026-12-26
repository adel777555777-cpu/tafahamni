/* =====================================================================
   طاولة التصادم — المشهد ثلاثي الأبعاد (Three.js)
   طاولة حجر كحلي بحواف ذهبية، أربع منصات، هدف بثلاث مناطق، وخلفية مسرح داكنة. رسم وبس.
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
    const C = SIM.C;
    const mob = matchMedia("(pointer:coarse)").matches || Math.min(screen.width, screen.height) < 700;
    const RM = matchMedia("(prefers-reduced-motion: reduce)").matches;
    const renderer = new THREE.WebGLRenderer({ canvas, antialias: !mob, powerPreference: "high-performance" });
    let pr = (window.TFM_PR ? window.TFM_PR(mob) : Math.min(window.devicePixelRatio || 1, mob ? 1.7 : 2));
    renderer.setPixelRatio(pr);
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.15;
    renderer.shadowMap.enabled = true;
    renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    const scene = new THREE.Scene();
    scene.background = new THREE.Color(0x0a0710);
    scene.fog = new THREE.Fog(0x120b16, 24, 48);
    const camera = new THREE.PerspectiveCamera(32, 1, 0.1, 120);
    /* p112: أجواء الماب */
    window.TFM_SCN && window.TFM_SCN(THREE, scene, "table", { r: 11 });
    scene.add(new THREE.HemisphereLight(0xeee6ff, 0x4a2c1c, 1.25));
    const sun = new THREE.DirectionalLight(0xffe9cc, 2.0);
    sun.position.set(-4, 15, 5);
    sun.castShadow = true;
    sun.shadow.mapSize.set(mob ? 1024 : 2048, mob ? 1024 : 2048);
    Object.assign(sun.shadow.camera, { left: -8, right: 8, top: 8, bottom: -8, near: 4, far: 30 });
    sun.shadow.bias = -0.0005;
    sun.shadow.normalBias = 0.02;
    scene.add(sun);
    const uT = { value: 0 };
    const std = (color, o) => new THREE.MeshStandardMaterial(Object.assign({ color, roughness: 0.75 }, o || {}));
    const add = (g, m, x, y, z, o) => {
      const e = new THREE.Mesh(g, m);
      e.position.set(x, y, z);
      e.castShadow = !(o && o.ns);
      e.receiveShadow = true;
      ((o && o.p) || scene).add(e);
      return e;
    };
    const gold = std(0xe2a23a, { metalness: 0.6, roughness: 0.3, emissive: 0x5a2c00, emissiveIntensity: 0.55 }),
      dark = std(0x2a2230, { roughness: 0.8 }),
      strip = new THREE.MeshBasicMaterial({ color: 0xffb84a, toneMapped: false });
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
    const flameM = new THREE.ShaderMaterial({
      transparent: true,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
      uniforms: { t: uT },
      vertexShader: `varying vec2 v;varying float s;void main(){v=uv;s=modelMatrix[3].x*3.1+modelMatrix[3].z;vec4 p=modelViewMatrix*vec4(0.,0.,0.,1.);vec2 k=vec2(length(modelMatrix[0].xyz),length(modelMatrix[1].xyz));p.xy+=position.xy*k;gl_Position=projectionMatrix*p;}`,
      fragmentShader: `uniform float t;varying vec2 v;varying float s;${NOISE}void main(){vec2 p=v;float f=fb(vec2(p.x*3.+s,p.y*2.6-t*2.3+s));float x=(p.x-.5+(f-.5)*.42*p.y)*2.;float w=mix(.62,.04,pow(p.y,.8));float d=smoothstep(w,w*.25,abs(x))*smoothstep(1.,.5,p.y+f*.32)*smoothstep(0.,.08,p.y);vec3 c=mix(vec3(1.,.22,.02),vec3(1.,.82,.28),d*1.1-p.y*.45);gl_FragColor=vec4(c*d*1.5,d);}`,
    });
    const flame = (x, y, z, k, p) => {
      const f = new THREE.Mesh(flameG, flameM);
      f.position.set(x, y, z);
      f.scale.setScalar(k);
      f.renderOrder = 5;
      (p || scene).add(f);
      return f;
    };
    /* ---- سطح الطاولة ---- */
    {
      const K = mob ? 128 : 170,
        w = C.W * 2 * K,
        h = C.D * 2 * K,
        c = document.createElement("canvas");
      c.width = w;
      c.height = h;
      const x = c.getContext("2d"),
        r = rng(41);
      const g = x.createRadialGradient(w / 2, h / 2, 0, w / 2, h / 2, w * 0.6);
      g.addColorStop(0, "#3a3f5e");
      g.addColorStop(1, "#1f2138");
      x.fillStyle = g;
      x.fillRect(0, 0, w, h);
      for (let i = 0; i < 2600; i++) {
        x.fillStyle = r() < 0.5 ? "rgba(5,5,16,.14)" : "rgba(200,205,255,.06)";
        x.fillRect(r() * w, r() * h, 1 + r() * 5, 1 + r() * 3);
      }
      /* عروق الحجر */
      for (let i = 0; i < 16; i++) {
        x.beginPath();
        let a = r() * w,
          b = r() * h;
        x.moveTo(a, b);
        for (let j = 0; j < 7; j++) x.lineTo((a += (r() - 0.4) * 190), (b += (r() - 0.5) * 120));
        x.strokeStyle = "rgba(170,175,220,.07)";
        x.lineWidth = 1 + r() * 2;
        x.stroke();
      }
      x.translate(w / 2, h / 2);
      x.strokeStyle = "rgba(226,170,80,.5)";
      x.lineWidth = K * 0.018;
      x.strokeRect(-w / 2 + K * 0.42, -h / 2 + K * 0.42, w - K * 0.84, h - K * 0.84);
      const ring = (rr, a, b) => {
        const q = x.createRadialGradient(0, 0, 0, 0, 0, rr * K);
        q.addColorStop(0, a);
        q.addColorStop(1, b);
        x.beginPath();
        x.arc(0, 0, rr * K, 0, TAU);
        x.fillStyle = q;
        x.fill();
        x.lineWidth = K * 0.05;
        x.strokeStyle = "#e8b458";
        x.stroke();
      };
      ring(C.Z[2][0], "#d9d3e2", "#b9b2c6");
      ring(C.Z[1][0], "#1f8f45", "#167236");
      ring(C.Z[0][0], "#d62a30", "#b01820");
      x.textAlign = "center";
      x.textBaseline = "middle";
      /* الأرقام بأربع جهات: تنقرا من أي منصة */
      for (let i = 0; i < 4; i++) {
        x.save();
        x.rotate((i * Math.PI) / 2);
        [[0.55, "100", "#ffe2a8", 0.3], [1.27, "50", "#d8ffdf", 0.38], [2.06, "25", "#4a4258", 0.38]].forEach(([d, s, f, z]) => {
          if (d < 1 && i % 2) return;
          x.font = `900 ${z * K}px Tajawal, sans-serif`;
          x.fillStyle = f;
          x.fillText(s, 0, d * K);
        });
        x.restore();
      }
      const t = new THREE.CanvasTexture(c);
      t.colorSpace = THREE.SRGBColorSpace;
      t.anisotropy = 8;
      const f = new THREE.Mesh(new THREE.PlaneGeometry(C.W * 2, C.D * 2), new THREE.MeshStandardMaterial({ map: t, roughness: 0.42, metalness: 0.12 }));
      f.rotation.x = -Math.PI / 2;
      f.receiveShadow = true;
      scene.add(f);
    }
    /* ---- الحواف والمصدات والمنصات ---- */
    const TB = 0.34;
    [[1, 0], [-1, 0], [0, 1], [0, -1]].forEach(([a, b]) => {
      const L = (a ? C.D : C.W) * 2 + TB * 2,
        sz = (u, v, y) => new THREE.BoxGeometry(a ? v : u, y, a ? u : v),
        px = a * (C.W + TB / 2),
        pz = b * (C.D + TB / 2);
      add(sz(L, TB, 0.9), dark, px, -0.2, pz);
      add(sz(L, TB + 0.04, 0.06), gold, px, 0.27, pz);
      add(sz(L, 0.05, 0.05), gold, px - a * (TB / 2), 0.13, pz - b * (TB / 2), { ns: 1 });
      [-0.28, 0.28].forEach((k) => add(sz(L * 0.26, 0.1, 0.03), strip, px + (a ? 0 : k * L), 0.31, pz + (a ? k * L : 0), { ns: 1 }));
      add(sz(L - 0.3, 0.1, 0.12), gold, px + a * 0.16, -0.5, pz + b * 0.16, { ns: 1 });
    });
    add(new THREE.BoxGeometry(C.W * 2, 1, C.D * 2), dark, 0, -0.52, 0);
    add(new THREE.BoxGeometry(C.W * 1.5, 1.6, C.D * 1.5), std(0x1b1522), 0, -1.6, 0);
    const barH = [];
    SIM.BARS.forEach((q) => {
      const g = new THREE.Group();
      g.position.set(q[0], 0, q[1]);
      g.rotation.y = -Math.atan2(q[5], q[4]);
      scene.add(g);
      const m = gold.clone();
      add(new THREE.BoxGeometry(q[2] * 2, 0.24, q[3] * 2), m, 0, 0.12, 0, { p: g });
      add(new THREE.BoxGeometry(Math.max(0.05, q[2] * 2 - 0.12), 0.03, Math.max(0.05, q[3] * 2 - 0.12)), strip, 0, 0.25, 0, { p: g, ns: 1 });
      barH.push({ m, x: q[0], z: q[1], k: 0 });
    });
    const padR = [];
    SIM.PADS.forEach(([x, z]) => {
      const p = add(new THREE.CylinderGeometry(C.PR, C.PR + 0.05, 0.2, 40), dark, x, 0.1, z);
      p.receiveShadow = true;
      const e = add(new THREE.TorusGeometry(C.PR, 0.045, 8, 48), gold, x, 0.2, z, { ns: 1 });
      e.rotation.x = Math.PI / 2;
      const rg = add(new THREE.RingGeometry(C.PR * 0.72, C.PR * 0.86, 48), new THREE.MeshBasicMaterial({ color: 0x554a60, toneMapped: false, transparent: true }), x, 0.206, z, { ns: 1 });
      rg.rotation.x = -Math.PI / 2;
      padR.push(rg);
    });
    /* ---- المسرح: أرضية وأعمدة ورايات من الجهات الأربع (وتختفي الجهة اللي فيها الكاميرا) ---- */
    {
      const f = add(new THREE.CircleGeometry(40, 40), std(0x1c1420, { roughness: 0.6 }), 0, -2.4, 0);
      f.rotation.x = -Math.PI / 2;
    }
    const banT = crown(1),
      sides = [];
    for (let k = 0; k < 4; k++) {
      const g = new THREE.Group(),
        a = (k * Math.PI) / 2;
      g.rotation.y = a;
      scene.add(g);
      const dist = (k % 2 ? C.W : C.D) + 3.4;
      [-7.5, -3.9, 0, 3.9, 7.5].forEach((x, i) => {
        add(new THREE.BoxGeometry(0.9, 9, 0.9), std(0x261b2c), x, 2.1, -dist - 1.2, { p: g });
        add(new THREE.BoxGeometry(1.1, 0.2, 1.1), gold, x, 0.4, -dist - 1.2, { p: g, ns: 1 });
        if (i % 2) {
          add(new THREE.PlaneGeometry(1.5, 2.5), new THREE.MeshStandardMaterial({ map: banT, roughness: 0.9, emissive: 0x3a0508 }), x, 1.6, -dist - 0.7, { p: g, ns: 1 });
        } else {
          add(new THREE.CylinderGeometry(0.5, 0.36, 0.34, 16), gold, x, -0.4, -dist + 0.2, { p: g });
          add(new THREE.CylinderGeometry(0.3, 0.42, 1.8, 12), dark, x, -1.4, -dist + 0.2, { p: g });
          flame(x, -0.3, -dist + 0.2, 1.5, g);
        }
      });
      sides.push(g);
    }
    /* ---- جسيمات ---- */
    const dot = (() => {
      const c = document.createElement("canvas");
      c.width = c.height = 64;
      const x = c.getContext("2d"),
        g = x.createRadialGradient(32, 32, 0, 32, 32, 32);
      g.addColorStop(0, "#fff");
      g.addColorStop(0.4, "rgba(255,255,255,.5)");
      g.addColorStop(1, "rgba(255,255,255,0)");
      x.fillStyle = g;
      x.fillRect(0, 0, 64, 64);
      return new THREE.CanvasTexture(c);
    })();
    function pool(n, size, bl) {
      const g = new THREE.BufferGeometry(),
        P = new Float32Array(n * 3).fill(-99),
        K = new Float32Array(n * 3),
        V = Array.from({ length: n }, () => null);
      g.setAttribute("position", new THREE.BufferAttribute(P, 3));
      g.setAttribute("color", new THREE.BufferAttribute(K, 3));
      const m = new THREE.Points(g, new THREE.PointsMaterial({ map: dot, size, vertexColors: true, transparent: true, depthWrite: false, blending: bl ? THREE.AdditiveBlending : THREE.NormalBlending, opacity: bl ? 1 : 0.55 }));
      m.frustumCulled = false;
      m.renderOrder = 6;
      scene.add(m);
      let i = 0;
      return {
        put(x, y, z, vx, vy, vz, life, r, gg, b, gr) {
          i = (i + 1) % n;
          P.set([x, y, z], i * 3);
          V[i] = { vx, vy, vz, life, l: life, c: [r, gg, b], gr };
        },
        step(dt) {
          for (let q = 0; q < n; q++) {
            const v = V[q];
            if (!v) continue;
            v.l -= dt;
            if (v.l <= 0) {
              V[q] = null;
              P[q * 3 + 1] = -99;
              continue;
            }
            v.vy -= v.gr * dt;
            P[q * 3] += v.vx * dt;
            P[q * 3 + 1] = P[q * 3 + 1] + v.vy * dt;
            P[q * 3 + 2] += v.vz * dt;
            const k = bl ? v.l / v.life : 1;
            K.set([v.c[0] * k, v.c[1] * k, v.c[2] * k], q * 3);
          }
          g.attributes.position.needsUpdate = g.attributes.color.needsUpdate = true;
        },
      };
    }
    const sparks = pool(mob ? 110 : 240, 0.2, 1),
      dust = pool(mob ? 60 : 120, 0.5, 0);
    const rnd = (a) => (Math.random() - 0.5) * 2 * a;
    /* موجة صدمة على الأرض */
    const waves = Array.from({ length: 5 }, () => {
      const m = new THREE.Mesh(new THREE.RingGeometry(0.84, 1, 40), new THREE.MeshBasicMaterial({ transparent: true, opacity: 0, depthWrite: false, side: THREE.DoubleSide }));
      m.rotation.x = -Math.PI / 2;
      m.position.y = 0.05;
      m.userData.t = 9;
      scene.add(m);
      return m;
    });
    let wi = 0;
    const wave = (x, z, col, k) => {
      const w = waves[(wi = (wi + 1) % 5)];
      w.position.x = x;
      w.position.z = z;
      w.material.color.set(col);
      w.userData = { t: 0, k };
    };
    /* ---- الأقراص ---- */
    const DH = 0.17,
      topT = {};
    function discTop(col, sym) {
      const k = col + sym;
      if (topT[k]) return topT[k];
      const c = document.createElement("canvas");
      c.width = c.height = 192;
      const x = c.getContext("2d");
      const arc = (r, f) => {
        x.beginPath();
        x.arc(96, 96, r, 0, TAU);
        x.fillStyle = f;
        x.fill();
      };
      arc(96, col);
      arc(84, "#ffffff");
      arc(74, col);
      arc(50, "rgba(0,0,0,.3)");
      x.font = "900 74px sans-serif";
      x.textAlign = "center";
      x.textBaseline = "middle";
      x.fillStyle = "#fff";
      x.fillText(sym, 96, 101);
      const t = new THREE.CanvasTexture(c);
      t.colorSpace = THREE.SRGBColorSpace;
      t.anisotropy = 4;
      return (topT[k] = t);
    }
    const discG = new THREE.CylinderGeometry(C.R, C.R * 0.97, DH, 40);
    discG.translate(0, DH / 2 + 0.01, 0);
    const discs = [];
    function mkDisc(col, sym) {
      const s = std(new THREE.Color(col), { roughness: 0.35, metalness: 0.25, emissive: new THREE.Color(col), emissiveIntensity: 0.16 }),
        t = new THREE.MeshStandardMaterial({ map: discTop(col, sym), roughness: 0.4, emissive: 0xffffff, emissiveMap: discTop(col, sym), emissiveIntensity: 0.22 });
      const m = new THREE.Mesh(discG, [s, t, s]);
      m.castShadow = true;
      m.receiveShadow = true;
      m.userData = { col, sym };
      scene.add(m);
      return m;
    }
    const putDisc = (j, p) => {
      let m = discs[j];
      if (!m || m.userData.col !== p.col || m.userData.sym !== p.sym) {
        if (m) scene.remove(m);
        m = discs[j] = mkDisc(p.col, p.sym);
        m.userData.x = null;
      }
      m.visible = true;
      return m;
    };
    /* أرقام النقاط فوق الأقراص */
    const labT = {};
    const labM = (p) => {
      if (labT[p]) return labT[p];
      const c = document.createElement("canvas");
      c.width = 192;
      c.height = 96;
      const x = c.getContext("2d");
      x.font = "900 70px Tajawal, sans-serif";
      x.textAlign = "center";
      x.textBaseline = "middle";
      x.lineWidth = 14;
      x.lineJoin = "round";
      x.strokeStyle = "#120a16";
      x.fillStyle = p === 100 ? "#ff6a5e" : p === 50 ? "#6dff97" : p ? "#ffffff" : "#8b8296";
      const s = p ? "+" + p : "0";
      x.strokeText(s, 96, 50);
      x.fillText(s, 96, 50);
      const t = new THREE.CanvasTexture(c);
      t.colorSpace = THREE.SRGBColorSpace;
      return (labT[p] = new THREE.SpriteMaterial({ map: t, depthTest: false, toneMapped: false, transparent: true }));
    };
    const labs = [];
    /* ---- مسار التصويب ---- */
    const arw = window.TFM_POW.arrow(THREE, 3);
    scene.add(arw.mesh);
    function drawAim(a, t, P) {
      if (!a || !P[a.i]) return arw.set(null);
      const [x, z] = SIM.SPN[a.s],
        r = (a.a * Math.PI) / 1800,
        k = C.R + 0.06;
      arw.set({ x: x + Math.cos(r) * k, z: z + Math.sin(r) * k, y: 0.05, a: r, L: a.L, W: 0.86, p: a.p, on: a.on, col: P[a.i].col, op: a.me ? 1 : 0.8 });
    }
    /* ---- الشخصيات ---- */
    const CS = 1.35,
      CH = window.TFM_CHAR,
      crT = crown(0),
      ents = new Map();
    function ent(p) {
      let e = ents.get(p.id);
      if (e) return e;
      const c = CH.build(THREE, { pid: p.id, col: p.col, ring: p.col, rr: 0.36, boxing: 0 });
      c.root.scale.setScalar(CS);
      c.ring.visible = c.disc.visible = false;
      scene.add(c.root);
      e = { c, h: 0, lean: 0, pn: 0 };
      ents.set(p.id, e);
      return e;
    }
    const lerpA = (a, b, k) => a + (((((b - a + Math.PI) % TAU) + TAU) % TAU) - Math.PI) * k;
    function drawP(p, i, s, dt, t) {
      const e = ent(p),
        P0 = SIM.PADS[p.s],
        on = (s.aim && s.aim.i === i) || (s.P && s.P.i === i);
      /* لاعبين على نفس الزاوية: اللي عليه الدور يوقف بمكان الرمي، والثاني جنبه برا */
      e.o = e.o == null ? p.o || 0 : e.o + (((on ? 0 : p.o || 0) - e.o) * (1 - Math.exp(-dt * 7)));
      const px = P0[0] + (p.o ? Math.sign(P0[0]) * 0.42 * Math.abs(e.o) - Math.sign(P0[0]) * Math.max(0, e.o) * 1.35 : 0),
        pz = P0[1] + (p.o ? Math.sign(P0[1]) * 0.42 * Math.abs(e.o) - Math.sign(P0[1]) * Math.max(0, -e.o) * 1.35 : 0);
      let h = Math.atan2(-px, -pz),
        lean = 0,
        pn = 0,
        fw = 0;
      if (s.aim && s.aim.i === i) {
        /* تصويب: يميل قدام ويوجه يده، ومع القوة يسحب جسمه لورا */
        const a = (s.aim.a * Math.PI) / 1800;
        h = Math.atan2(Math.cos(a), Math.sin(a));
        lean = 0.1 - (s.aim.p / 100) * 0.26;
        pn = 0.34;
      } else if (s.P && s.P.i === i) {
        h = e.h;
        const u = s.P.t;
        if (u < 0) (lean = -0.22), (pn = 0.05);
        else if (u < 0.5) (lean = 0.32 * (1 - u)), (pn = 1), (fw = 0.12 * (1 - u * 2));
        else if (u < 1.1) lean = 0.08;
      } else if (s.lead) h = Math.atan2(s.lead.x - px, s.lead.z - pz); /* الباقين يتابعون القرص بعيونهم */
      e.h = lerpA(e.h, h, 1 - Math.exp(-dt * 9));
      e.lean += (lean - e.lean) * (1 - Math.exp(-dt * 16));
      e.pn += (pn - e.pn) * (1 - Math.exp(-dt * 24));
      const win = s.cnt && s.W && (s.W[p.t] || 0) > 0 && s.W[p.t] === Math.max(...Object.values(s.W)) ? 1 : 0;
      const y = win ? Math.abs(Math.sin(t * 6)) * 0.28 : 0;
      e.c.root.position.set(px + Math.sin(e.h) * fw, 0.2 + y, pz + Math.cos(e.h) * fw);
      e.c.root.rotation.set(e.lean, e.h, 0, "YXZ");
      CH.drive(THREE, e.c, { v: 0, air: 0, vy: 0, punch: e.pn, hit: 0, win, gl: 0 }, dt);
      if (p.o > 0 && !on) return;
      padR[p.s].material.color.set(p.col);
      padR[p.s].material.opacity = on ? 0.75 + Math.sin(t * 6) * 0.25 : 0.55;
      padR[p.s].scale.setScalar(on ? 1.06 + Math.sin(t * 6) * 0.05 : 1);
    }
    /* ---- الكاميرا: من جهة اللاعب نفسه، والجوال العمودي ياخذ الطاولة بالطول ---- */
    let W = 0,
      H = 0,
      VS = -1,
      TC = -1,
      shake = 0,
      offY = 0;
    const base = new THREE.Vector3(),
      look = new THREE.Vector3(),
      cl = new THREE.Vector3();
    function resize(view) {
      const w = canvas.clientWidth || 300,
        h = canvas.clientHeight || 200,
        tc = canvas.closest(".is-touch") ? 1 : 0;
      if (w === W && h === H && view === VS && tc === TC) return;
      W = w;
      H = h;
      VS = view;
      TC = tc;
      renderer.setSize(w, h, false);
      camera.aspect = w / h;
      const tall = camera.aspect < 1,
        [mx, mz] = SIM.PADS[view] || SIM.PADS[0],
        el = ((tall ? 58 : 44) * Math.PI) / 180,
        dx = tall ? Math.sign(mx) : 0,
        dz = tall ? 0 : Math.sign(mz);
      /* المساحة الحرة بين اللوحات فوق وزر الجوال تحت */
      const top = tall ? 118 : h < 480 ? 46 : 62,
        bot = tall ? 100 : tc ? 34 : 14,
        free = Math.max(120, h - top - bot),
        side = !tall && tc ? 0.8 : 0.985;
      const pts = [];
      [-1, 1].forEach((a) => [-1, 1].forEach((b) => [0, 1.75].forEach((y) => pts.push(new THREE.Vector3(a * (y ? C.PX + 0.4 : C.W + 0.4), y, b * (y ? C.PZ + 0.3 : C.D + 0.4))))));
      const q = new THREE.Vector3();
      camera.clearViewOffset();
      for (let d = 9; d < 60; d += 0.25) {
        base.set(dx * Math.cos(el) * d, Math.sin(el) * d, dz * Math.cos(el) * d);
        camera.position.copy(base);
        camera.lookAt(look);
        camera.updateMatrixWorld();
        camera.updateProjectionMatrix();
        let a = 9,
          b = -9,
          ok = 1;
        pts.forEach((p) => {
          q.copy(p).project(camera);
          if (Math.abs(q.x) > side) ok = 0;
          a = Math.min(a, q.y);
          b = Math.max(b, q.y);
        });
        if (ok && ((b - a) * h) / 2 <= free) {
          /* نزيح الصورة عشان الطاولة تتوسط المساحة الحرة */
          offY = Math.round(h / 2 - ((a + b) / 2) * (h / 2) - (top + free / 2));
          break;
        }
      }
      camera.setViewOffset(w, h, 0, offY, w, h);
      camera.updateProjectionMatrix();
      const cd = base.length();
      scene.fog.near = cd + 6;
      scene.fog.far = cd + 30;
      const k = dx > 0 ? 3 : dx < 0 ? 1 : dz > 0 ? 2 : 0;
      /* k: الجهة اللي وراها الكاميرا */
      sides.forEach((g, i) => (g.visible = i !== k));
    }
    const ray = new THREE.Raycaster(),
      plane = new THREE.Plane(new THREE.Vector3(0, 1, 0), 0),
      hitP = new THREE.Vector3();
    function pick(cx, cy) {
      const r = canvas.getBoundingClientRect();
      ray.setFromCamera(new THREE.Vector2(((cx - r.left) / r.width) * 2 - 1, 1 - ((cy - r.top) / r.height) * 2), camera);
      return ray.ray.intersectPlane(plane, hitP) ? [hitP.x, hitP.z] : null;
    }
    function hit(e) {
      const k = Math.min(1, e.s / 6);
      const n = Math.round((mob ? 8 : 18) * k) + 3;
      for (let i = 0; i < n; i++) sparks.put(e.x, 0.15, e.z, rnd(2.6 * k + 0.6), 0.8 + Math.random() * 2.4 * k, rnd(2.6 * k + 0.6), 0.25 + Math.random() * 0.3, 1, 0.8, 0.35, 8);
      if (e.k === "h") wave(e.x, e.z, 0xffe6b0, 0.4 + k * 0.7);
      if (e.k === "b") {
        const b = barH.reduce((a, q) => (Math.hypot(q.x - e.x, q.z - e.z) < Math.hypot(a.x - e.x, a.z - e.z) ? q : a));
        b.k = 1;
      }
      if (k > 0.45 && !RM) shake = Math.max(shake, k * 0.16);
    }
    const Q = { t: 0, n: 0 };
    function update(s) {
      const dt = s.dt,
        t = performance.now() / 1000;
      resize(s.view);
      uT.value = (uT.value + dt) % 1000;
      /* الأقراص */
      let n = 0;
      s.D.forEach((d) => {
        const p = s.ps[d.i],
          m = putDisc(n, p),
          u = m.userData;
        if (u.x != null) {
          const v = Math.hypot(d.x - u.x, d.z - u.z) / Math.max(dt, 1e-3);
          if (v < 30) m.rotation.y += Math.min(9, v * 1.3) * dt;
          if (v > 1.2 && v < 30 && Math.random() < 0.5) dust.put(d.x + rnd(0.15), 0.04, d.z + rnd(0.15), 0, 0.15, 0, 0.3, 0.5, 0.5, 0.65, 0);
        }
        u.x = d.x;
        u.z = d.z;
        m.position.set(d.x, 0, d.z);
        /* عد النقاط: القرص يضوي لما تنكشف نقاطه */
        const on = s.lab && s.lab[n] >= 0;
        if (on && u.on !== 1) {
          u.on = 1;
          u.lt = t;
          if (s.lab[n]) wave(d.x, d.z, s.lab[n] === 100 ? 0xff5a4a : s.lab[n] === 50 ? 0x5aff8a : 0xffffff, 1.1);
        } else if (!on) u.on = 0;
        let L = labs[n];
        if (on) {
          if (!L) (L = labs[n] = new THREE.Sprite(labM(0))), (L.renderOrder = 10), scene.add(L);
          L.material = labM(s.lab[n]);
          const k = Math.min(1, (t - u.lt) * 5);
          L.scale.set(1.5 * k, 0.75 * k, 1);
          L.position.set(d.x, 0.55 + k * 0.25, d.z);
          L.visible = true;
        } else if (L) L.visible = false;
        n++;
      });
      /* قرص اللي عليه الدور */
      if (s.aim && s.ps[s.aim.i]) {
        const m = putDisc(n, s.ps[s.aim.i]),
          [x, z] = SIM.SPN[s.aim.s];
        m.position.set(x, 0.02 + Math.abs(Math.sin(t * 3)) * 0.04, z);
        m.userData.x = null;
        n++;
      }
      for (let i = n; i < discs.length; i++) discs[i] && (discs[i].visible = false);
      for (let i = s.lab ? s.D.length : 0; i < labs.length; i++) labs[i] && (labs[i].visible = false);
      drawAim(s.aim, t, s.ps);
      const ids = new Set();
      padR.forEach((r) => (r.material.color.set(0x554a60), (r.material.opacity = 0.5)));
      s.ps.forEach((p, i) => (ids.add(p.id), drawP(p, i, s, dt, t)));
      ents.forEach((e, id) => {
        if (ids.has(id)) return;
        scene.remove(e.c.root);
        ents.delete(id);
      });
      barH.forEach((b) => {
        b.k *= Math.exp(-dt * 7);
        b.m.emissiveIntensity = 0.55 + b.k * 5;
      });
      sparks.step(dt);
      dust.step(dt);
      waves.forEach((w) => {
        const u = w.userData;
        u.t += dt / 0.45;
        w.visible = u.t < 1;
        if (w.visible) w.scale.setScalar(0.4 + u.t * 1.5 * u.k), (w.material.opacity = (1 - u.t) * 0.7);
      });
      /* الكاميرا تتبع القرص بنعومة خفيفة */
      const f = 1 - Math.exp(-dt * 2.6),
        L = s.lead;
      cl.x += ((L && !RM ? L.x * 0.09 : 0) - cl.x) * f;
      cl.z += ((L && !RM ? L.z * 0.09 : 0) - cl.z) * f;
      shake *= Math.exp(-dt * 7);
      camera.position.set(base.x + cl.x + rnd(shake * 0.4), base.y + rnd(shake * 0.4), base.z + cl.z);
      camera.lookAt(cl);
      camera.updateMatrixWorld();
      renderer.render(scene, camera);
      Q.t += dt;
      Q.n++;
      if (Q.t > 1.5) {
        const fps = Q.n / Q.t;
        Q.t = Q.n = 0;
        if (fps < 40 && !document.hidden && ((gl, draw) => {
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
          if (pr > 0.75) renderer.setPixelRatio((pr = Math.max(0.75, pr * 0.82))), renderer.setSize(W, H, false), renderer.render(scene, camera);
          else if (renderer.shadowMap.enabled && fps < 28) {
            sun.castShadow = false;
            renderer.shadowMap.enabled = false;
          }
        }
      }
    }
    return {
      update,
      pick,
      hit,
      renderer,
      scene,
      camera,
      dispose() {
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
  window.TBL3D = { create };
})();
