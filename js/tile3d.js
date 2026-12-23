/* =====================================================================
   المربعات المتساقطة — المشهد ثلاثي الأبعاد (Three.js)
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
    const renderer = new THREE.WebGLRenderer({ canvas, antialias: !mob, powerPreference: "high-performance" });
    let pr = Math.min(window.devicePixelRatio || 1, mob ? 1.6 : 2);
    renderer.setPixelRatio(pr);
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.12;
    renderer.shadowMap.enabled = true;
    renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    const scene = new THREE.Scene();
    scene.background = new THREE.Color(0x140710);
    scene.fog = new THREE.Fog(0x2a0d10, 26, 60);
    const camera = new THREE.PerspectiveCamera(34, 1, 0.1, 120);
    scene.add(new THREE.HemisphereLight(0xfff0e2, 0x6a3020, 1.35));
    const sun = new THREE.DirectionalLight(0xffe9cc, 1.9);
    sun.position.set(-7, 17, 7);
    sun.castShadow = true;
    sun.shadow.mapSize.set(mob ? 1024 : 2048, mob ? 1024 : 2048);
    Object.assign(sun.shadow.camera, { left: -9.5, right: 9.5, top: 9.5, bottom: -9.5, near: 4, far: 36 });
    sun.shadow.bias = -0.0006;
    sun.shadow.normalBias = 0.03;
    scene.add(sun);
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
    const gold = std(0xe2a23a, { metalness: 0.55, roughness: 0.32, emissive: 0x5a2c00, emissiveIntensity: 0.5 }),
      stone = std(0x43353b, { roughness: 0.9, flatShading: true }),
      dark = std(0x2f2529, { roughness: 0.85 }),
      strip = new THREE.MeshBasicMaterial({ color: 0xffb21e, toneMapped: false });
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
    const side = std(0x3d333f, { roughness: 0.85 }),
      topM = std(0xffffff, { map: tileT, roughness: 0.62, metalness: 0.08 });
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
        new THREE.ShaderMaterial({
          uniforms: { t: uT },
          vertexShader: "varying vec2 v;void main(){v=position.xy;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}",
          fragmentShader: `uniform float t;varying vec2 v;${NOISE}void main(){vec2 p=v*.34;float a=fb(p+vec2(t*.05,-t*.03)),b=fb(p*1.9-vec2(t*.04)+a*2.);float k=smoothstep(.56,.78,b);vec3 c=mix(vec3(.055,.018,.024),vec3(.78,.17,.02),k);c+=vec3(.8,.4,.08)*smoothstep(.72,.9,b);float f=smoothstep(44.,13.,length(v));gl_FragColor=vec4(mix(vec3(.05,.014,.02),c,f),1.);}`,
        }),
      );
      lv.rotation.x = -Math.PI / 2;
      lv.position.y = -5.2;
      scene.add(lv);
      const r = rng(21),
        rk = new THREE.InstancedMesh(new THREE.DodecahedronGeometry(1, 0), std(0x3a2a30, { flatShading: true, roughness: 1 }), 46),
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
    const crT = crown(0);
    /* ---- جسيمات: شرر الذراع + غبار الهبوط + انفجار الاحتراق ---- */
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
      ICOL = { sp: "#ffb800", gl: "#ff3b3b" },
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
          sp.scale.setScalar(1.15);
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
    /* ---- الشخصيات ---- */
    const CS = 1.42,
      CH = window.TFM_CHAR;
    const ents = new Map();
    function ent(p) {
      let e = ents.get(p.id);
      if (e) return e;
      const c = CH.build(THREE, { col: p.col, ring: p.col, rr: 0.4, boxing: 1 });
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
      mk.scale.setScalar(p.me ? 1.25 : 0.85);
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
        c.root.visible = true;
        c.root.rotation.set(0, 0, 0);
        e.x = p.x;
        e.z = p.z;
      }
      if (falling) {
        const k = p.f;
        if (!e.dk) {
          e.dk = 1;
          e.fv = [rnd(1), rnd(1)];
          if (p.h != null) e.h = p.h;
          if (k < 1.2 && !RM) shake = Math.max(shake, p.me ? 0.4 : 0.12);
        }
        const y = -0.5 * C.G * k * k;
        e.x += (p.x - e.x) * Math.min(1, dt * 10);
        e.z += (p.z - e.z) * Math.min(1, dt * 10);
        c.root.visible = y > -4.9;
        e.mk.visible = e.sr.visible = c.ring.visible = c.disc.visible = false;
        c.root.position.set(e.x, y, e.z);
        c.root.scale.setScalar(CS);
        c.root.rotation.set(e.fv[0] * k * 3.2, e.h, e.fv[1] * k * 3.2, "YXZ");
        CH.drive(THREE, c, { v: 0, air: 1, vy: -6 + Math.sin(t * 22) * 5, punch: 0, hit: 0.7, win: 0, gl: 0 }, dt);
        /* غرق بالحمم */
        if (y <= -4.7 && !e.sp2 && k < 1.6) {
          e.sp2 = 1;
          for (let i = 0; i < (mob ? 24 : 46); i++) sparks.put(e.x + rnd(0.4), -4.6, e.z + rnd(0.4), rnd(2), 6 + Math.random() * 7, rnd(2), 0.7 + Math.random() * 0.6, 1, 0.45 + Math.random() * 0.3, 0.1, 11);
        }
        return;
      }
      e.sp2 = 0;
      e.mk.visible = true;
      const k = p.me ? 1 : 1 - Math.exp(-dt * 12);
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
        e.sq = -0.16;
        for (let i = 0; i < 7; i++) {
          const a = (i / 7) * TAU;
          dust.put(e.x, 0.12, e.z, Math.cos(a) * 1.5, 0.5, Math.sin(a) * 1.5, 0.35, 0.86, 0.78, 0.68, 0);
        }
      } else if (!air && e.air) {
        e.air = 0;
        e.sq = 0.24;
        for (let i = 0; i < 12; i++) {
          const a = (i / 12) * TAU + rnd(0.2);
          dust.put(e.x, 0.1, e.z, Math.cos(a) * 2.3, 0.7 + Math.random(), Math.sin(a) * 2.3, 0.45, 0.95, 0.88, 0.78, 2);
        }
        wave(e.x, e.z, 0xfff0d8, 1);
      }
      e.sq *= Math.exp(-dt * 11);
      const vy = air ? (y - (e.py || 0)) / Math.max(dt, 1e-3) : 0; /* يتمدد وهو طالع وينضغط وهو نازل */
      e.py = y;
      e.sv = (e.sv || 0) + (Math.max(-0.07, Math.min(0.13, vy * 0.016)) - (e.sv || 0)) * Math.min(1, dt * 14);
      /* الضربة: القفاز ينطلق ويرجع */
      const pk = p.pn >= 0 && p.pn < 0.34 ? Math.sin(Math.min(1, p.pn / 0.34) * Math.PI) : 0;
      /* المضروب: وميض، يميل لورا، ونجوم */
      const hit = p.ht >= 0 && p.ht < 0.9;
      if (p.ht >= 0 && p.ht < 0.3 && !e.hz) {
        e.hz = 1;
        for (let i = 0; i < (p.hm ? 26 : 14); i++) sparks.put(e.x, 0.9, e.z, p.hx * 3 + rnd(3.4), 1 + Math.random() * 3.5, p.hz * 3 + rnd(3.4), 0.4 + Math.random() * 0.3, 1, 0.9, 0.35, 9);
        wave(e.x, e.z, 0xffffff, p.hm ? 2 : 1.2);
        if (!RM) shake = Math.max(shake, p.me ? 0.3 : p.hm ? 0.2 : 0.08);
      } else if (p.ht > 0.4) e.hz = 0;
      if (hit && p.ht < 0.45 && Math.random() < 0.6) dust.put(e.x + rnd(0.2), 0.1, e.z + rnd(0.2), rnd(0.5), 0.6, rnd(0.5), 0.4, 0.9, 0.82, 0.72, 0);
      e.sr.visible = hit;
      e.sr.rotation.y = t * 7;
      e.cw.visible = !!p.cr;
      if (p.sp && e.sp > 1 && Math.random() < 0.7) sparks.put(e.x + rnd(0.25), 0.15 + Math.random() * 0.8, e.z + rnd(0.25), rnd(0.3), 0.3, rnd(0.3), 0.35, 1, 0.8, 0.1, 0);
      const w = p.win ? Math.abs(Math.sin(t * 6)) * 0.55 : 0;
      c.root.position.set(e.x, y + w, e.z);
      const tl = hit && p.ht < 0.5 ? Math.sin((p.ht / 0.5) * Math.PI) * 0.3 : 0;
      c.ring.visible = c.disc.visible = tl < 0.1;
      if (tl) e.h = Math.atan2(-p.hx, -p.hz); /* وجهه لليم اللي ضربه */
      c.root.rotation.set(-tl, p.win ? t * 3 : e.h, 0, "YXZ");
      c.root.scale.set(CS * (1 + (e.sq - e.sv) * 0.6), CS * (1 - e.sq + e.sv), CS * (1 + (e.sq - e.sv) * 0.6));
      /* الجري والقفز */
      CH.drive(THREE, c, { v: e.sp / CS, air, vy: vy / CS, punch: pk, hit: hit ? Math.max(0, 1 - p.ht / 0.7) : 0, win: p.win, gl: p.gl || p.gu < 0.4 }, dt);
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
      renderer.setSize(w, h, false);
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
    const Q = { t: 0, n: 0 };
    /* ---- حركة البلاطات من وقت الجولة بس ---- */
    const o3 = new THREE.Object3D(),
      zero = new THREE.Matrix4().makeScale(0, 0, 0),
      jr = Array.from({ length: N2 }, ((r) => () => [r() * 2 - 1, r() * 2 - 1, r()])(rng(31)));
    let lts = -9;
    function drawTiles(s, t) {
      const P = s.plan,
        ts = s.ts;
      for (let i = 0; i < N2; i++) {
        const [x, z] = SIM.cen(i),
          u = P ? ts - P.fa[i] : -1,
          w = P ? (ts - P.wa[i]) / (P.fa[i] - P.wa[i]) : -1,
          j = jr[i];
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
          if (lts < P.fa[i] && u < 0.5) {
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
        ents.delete(id);
      });
      drawItems(s.items || [], t);
      sparks.step(dt);
      dust.step(dt);
      waves.forEach((w) => {
        const u = w.userData;
        u.t += dt / 0.45;
        w.visible = u.t < 1;
        if (w.visible) w.scale.setScalar(0.4 + u.t * 1.5 * u.k), (w.material.opacity = (1 - u.t) * 0.7);
      });
      shake *= Math.exp(-dt * 6);
let zt = 0;
      if (s.plan) s.plan.W.forEach((w) => w.r && (zt += Math.max(0, Math.min(1, (s.ts - w.f - 0.5) / 1.4))));
      zm = zt < zm - 0.5 ? zt : zm + (zt - zm) * Math.min(1, dt * 5);
      const z0 = Math.min(2, Math.floor(zm)),
        lz = lkZ[z0] + (lkZ[z0 + 1] - lkZ[z0]) * Math.min(1, zm - z0),
        zd = camD[z0] + (camD[z0 + 1] - camD[z0]) * Math.min(1, zm - z0);
      look.set(0, 0, lz);
      camera.position.set(0, Math.sin(camE) * zd, lz + Math.cos(camE) * zd);
      camera.lookAt(look);
      camera.position.x += rnd(shake * 0.4);
      camera.position.y += rnd(shake * 0.4);
      renderer.render(scene, camera);
      /* الجهاز ما يلحق: نخفف الدقة ثم الظلال */
      Q.t += dt;
      Q.n++;
      if (Q.t > 1.5) {
        const fps = Q.n / Q.t;
        Q.t = Q.n = 0;
        if (fps < 40 && !document.hidden) {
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
  window.TILE3D = { create };
})();
