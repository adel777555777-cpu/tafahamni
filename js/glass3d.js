/* =====================================================================
   زراعة الألغام — المشهد ثلاثي الأبعاد (Three.js)
   جسر زجاج معلّق فوق هاوية ضباب: كاميرا من فوق وقت الزراعة وكشف الألغام،
   وتنزل ورا اللاعب وقت العبور. رسم وبس، بدون أي حكم.
   (خط الرسم والخامات والشخصيات نفس «سباق النجاة»)
   ===================================================================== */
(function () {
  "use strict";
  const TAU = Math.PI * 2,
    cl = (v, a, b) => Math.max(a, Math.min(b, v)),
    sm = (a, b, x) => ((x = cl((x - a) / (b - a), 0, 1)), x * x * (3 - 2 * x)),
    mix = (a, b, k) => a + (b - a) * k;
  function rng(s) {
    return () => ((s = (s * 16807) % 2147483647), s / 2147483647);
  }
  const NOISE = `float h(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453);}
float n(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h(i),h(i+vec2(1,0)),f.x),mix(h(i+vec2(0,1)),h(i+vec2(1,1)),f.x),f.y);}
float fb(vec2 p){return n(p)*.55+n(p*2.1+3.)*.3+n(p*4.3+7.)*.15;}`;

  /* ضجيج متصل الأطراف (للخامات)، وضجيج ثلاثي الأبعاد (للصخور) */
  const P2 = (() => {
    const r = rng(91),
      p = Array.from({ length: 256 }, (_, i) => i);
    for (let i = 255; i; i--) {
      const j = Math.floor(r() * (i + 1));
      [p[i], p[j]] = [p[j], p[i]];
    }
    const o = new Uint8Array(512);
    for (let i = 0; i < 512; i++) o[i] = p[i & 255];
    return o;
  })();
  const F5 = (x) => x * x * x * (x * (x * 6 - 15) + 10);
  function n2(x, y, per, sd) {
    const xi = Math.floor(x), yi = Math.floor(y), u = F5(x - xi), v = F5(y - yi);
    const g = (a, b) => P2[(P2[(((a % per) + per) % per) + sd] + (((b % per) + per) % per)) & 511] / 255;
    return mix(mix(g(xi, yi), g(xi + 1, yi), u), mix(g(xi, yi + 1), g(xi + 1, yi + 1), u), v);
  }
  function f2(x, y, per, oct, sd) {
    let a = 0.5, s = 0, n = 0;
    for (let i = 0; i < oct; i++) (s += a * n2(x * per, y * per, per, (sd + i * 17) & 127)), (n += a), (a *= 0.52), (per *= 2);
    return s / n;
  }
  function n3(x, y, z) {
    const X = Math.floor(x), Y = Math.floor(y), Z = Math.floor(z), u = F5(x - X), v = F5(y - Y), w = F5(z - Z);
    const g = (a, b, c) => P2[P2[P2[(X + a) & 255] + ((Y + b) & 255)] + ((Z + c) & 255)] / 255;
    return mix(mix(mix(g(0, 0, 0), g(1, 0, 0), u), mix(g(0, 1, 0), g(1, 1, 0), u), v), mix(mix(g(0, 0, 1), g(1, 0, 1), u), mix(g(0, 1, 1), g(1, 1, 1), u), v), w);
  }
  const f3 = (x, y, z, o) => {
    let a = 0.5, s = 0, n = 0;
    for (let i = 0; i < o; i++) (s += a * n3(x, y, z)), (n += a), (a *= 0.5), (x = x * 2.03 + 7), (y = y * 2.03 + 3), (z = z * 2.03 + 11);
    return s / n;
  };
  function create(THREE, canvas, SIM) {
    const C = SIM.C;
    const mob = matchMedia("(pointer:coarse)").matches || Math.min(screen.width, screen.height) < 700;
    const RM = matchMedia("(prefers-reduced-motion: reduce)").matches;
    const renderer = new THREE.WebGLRenderer({ canvas, antialias: false, powerPreference: "high-performance" });
    let pr = window.TFM_PR ? window.TFM_PR(mob) : Math.min(window.devicePixelRatio || 1, mob ? 1.5 : 1.75),
      post = renderer.capabilities.isWebGL2 && renderer.extensions.has("EXT_color_buffer_float") ? 1 : 0;
    renderer.setPixelRatio(pr);
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.15;
    renderer.shadowMap.enabled = true;
    renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    renderer.info.autoReset = false;
    const scene = new THREE.Scene(),
      BG = new THREE.Color(0x070b18);
    scene.background = BG;
    scene.fog = new THREE.Fog(0x0c1a2e, 26, 70);
    const camera = new THREE.PerspectiveCamera(40, 1, 0.3, 90);
    /* p112: أجواء الماب */
    window.TFM_SCN && window.TFM_SCN(THREE, scene, "storm", { r: 14 });
    scene.add(new THREE.HemisphereLight(0xa9c6ff, 0x16323e, 1.15));
    const sun = new THREE.DirectionalLight(0xdfeaff, 2.7);
    sun.castShadow = true;
    sun.shadow.mapSize.set(mob ? 1024 : 2048, mob ? 1024 : 2048);
    Object.assign(sun.shadow.camera, { left: -9, right: 9, top: 15, bottom: -15, near: 2, far: 44 });
    sun.shadow.bias = -0.0005;
    sun.shadow.normalBias = 0.035;
    sun.shadow.radius = 3;
    scene.add(sun, sun.target);
    const rim = new THREE.DirectionalLight(0x4fb8ff, 1.6);
    scene.add(rim, rim.target);
    /* أضواء حقيقية للمشاعل والصخرة (كمبيوتر بس) */
    const pl = [];
    if (!mob)
      [0xff9a44, 0xff9a44, 0xffa040].forEach((c, i) => {
        const l = new THREE.PointLight(c, 0, i < 2 ? 9 : 13, 1.7);
        scene.add(l);
        pl.push(l);
      });
    /* انعكاسات: غرفة صغيرة، حمم من تحت وضوء بارد من فوق */
    {
      const pm = new THREE.PMREMGenerator(renderer),
        es = new THREE.Scene(),
        q = (c, k, w, h, x, y, z) => {
          const m = new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshBasicMaterial({ color: new THREE.Color(c).multiplyScalar(k), side: THREE.DoubleSide }));
          m.position.set(x, y, z);
          m.lookAt(0, 0, 0);
          es.add(m);
        };
      es.add(new THREE.Mesh(new THREE.BoxGeometry(40, 40, 40), new THREE.MeshBasicMaterial({ color: 0x17121c, side: THREE.BackSide })));
      q(0xcfd8ff, 3.2, 14, 9, -4, 16, 9);
      q(0xffe0b8, 4.5, 5, 5, -9, 9, 13);
      q(0x1f7a94, 1.5, 30, 9, 0, -13, 0);
      q(0x6fd0ff, 2.6, 16, 9, 0, 5, 17);
      q(0xff9a4a, 2.4, 3, 8, 16, 2, 4);
      q(0xff9a4a, 2.4, 3, 8, -16, 2, 4);
      scene.environment = pm.fromScene(es, 0.03).texture;
      pm.dispose();
    }
    const uT = { value: 0 },
      uL = { value: post };
    /* مخرج الألوان المضيئة: خطي وأقوى وقت المعالجة، وعادي بدونها */
    const OUT = (g) => `gl_FragColor=vec4(uL>.5?pow(max(c,0.),vec3(2.2))*${g.toFixed(2)}:c,a);`;
    const glowC = (hex, k) => {
      const c = new THREE.Color(hex);
      return post ? c.multiplyScalar(k) : c;
    };
    const std = (color, o) => new THREE.MeshStandardMaterial(Object.assign({ color, roughness: 0.8, envMapIntensity: 0.6 }, o || {}));
    const add = (g, m, x, y, z, o) => {
      const e = new THREE.Mesh(g, m);
      e.position.set(x, y, z);
      e.castShadow = !(o && o.ns);
      e.receiveShadow = true;
      ((o && o.p) || scene).add(e);
      return e;
    };
    const inst = (g, m, n, o) => {
      const e = new THREE.InstancedMesh(g, m, n);
      e.frustumCulled = false;
      e.castShadow = !!(o && o.c);
      e.receiveShadow = !(o && o.nr);
      e.count = 0;
      scene.add(e);
      return e;
    };
    const O3 = new THREE.Object3D(),
      ZERO = new THREE.Matrix4().makeScale(0, 0, 0),
      col = new THREE.Color();
    const at = (m, i, x, y, z, rx, ry, rz, sx, sy, sz) => {
      O3.position.set(x, y, z);
      O3.rotation.set(rx || 0, ry || 0, rz || 0);
      O3.scale.set(sx || 1, sy || sx || 1, sz || sx || 1);
      O3.updateMatrix();
      m.setMatrixAt(i, O3.matrix);
    };
    const merge = (L) => {
      const pos = [], nor = [], uv = [], cc = [];
      L.forEach(([g, hex, m]) => {
        const q = g.index ? g.toNonIndexed() : g.clone();
        if (m) q.applyMatrix4(m);
        for (const v of q.attributes.position.array) pos.push(v);
        for (const v of q.attributes.normal.array) nor.push(v);
        for (const v of q.attributes.uv.array) uv.push(v);
        col.setHex(hex);
        for (let i = q.attributes.position.count; i--; ) cc.push(col.r, col.g, col.b);
      });
      const G = new THREE.BufferGeometry();
      G.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3));
      G.setAttribute("normal", new THREE.Float32BufferAttribute(nor, 3));
      G.setAttribute("uv", new THREE.Float32BufferAttribute(uv, 2));
      G.setAttribute("color", new THREE.Float32BufferAttribute(cc, 3));
      return G;
    };
    const mt = (x, y, z, rx, ry, rz, s) => new THREE.Matrix4().compose(new THREE.Vector3(x || 0, y || 0, z || 0), new THREE.Quaternion().setFromEuler(new THREE.Euler(rx || 0, ry || 0, rz || 0)), new THREE.Vector3(s || 1, s || 1, s || 1));
    /* صندوق بحواف مشطوفة: الضوء يمسك أطرافه */
    const bevel = (w, h, d, b) => {
      const s = new THREE.Shape(),
        x = w / 2 - b,
        y = h / 2 - b;
      s.moveTo(-x, -y);
      s.lineTo(x, -y);
      s.lineTo(x, y);
      s.lineTo(-x, y);
      const g = new THREE.ExtrudeGeometry(s, { depth: d - 2 * b, bevelEnabled: true, bevelThickness: b, bevelSize: b, bevelSegments: 2, steps: 1, curveSegments: 1 });
      g.translate(0, 0, -(d - 2 * b) / 2);
      /* إحداثيات خامة بالمتر حسب اتجاه الوجه */
      const P = g.attributes.position, N = g.attributes.normal, U = g.attributes.uv;
      for (let i = 0; i < P.count; i++) {
        const a = Math.abs(N.getX(i)), c = Math.abs(N.getY(i)), e = Math.abs(N.getZ(i));
        if (c >= a && c >= e) U.setXY(i, P.getX(i) / 2, P.getZ(i) / 2);
        else if (a > e) U.setXY(i, P.getZ(i) / 2, P.getY(i) / 2);
        else U.setXY(i, P.getX(i) / 2, P.getY(i) / 2);
      }
      return g;
    };
    /* خامة كاملة من دالة ارتفاع ودالة لون */
    function maps(S, H, K, str, rgh) {
      const h = new Float32Array(S * S),
        A = new Uint8Array(S * S * 4),
        N = new Uint8Array(S * S * 4),
        R = new Uint8Array(S * S * 4);
      for (let y = 0; y < S; y++) for (let x = 0; x < S; x++) h[y * S + x] = H(x / S, y / S);
      const g = (x, y) => h[((y + S) % S) * S + ((x + S) % S)];
      for (let y = 0; y < S; y++)
        for (let x = 0; x < S; x++) {
          const i = (y * S + x) * 4, v = h[y * S + x];
          const dx = (g(x - 1, y) - g(x + 1, y)) * str * S * 0.004, dy = (g(x, y - 1) - g(x, y + 1)) * str * S * 0.004, l = 1 / Math.hypot(dx, dy, 1);
          N[i] = (dx * l * 0.5 + 0.5) * 255;
          N[i + 1] = (dy * l * 0.5 + 0.5) * 255;
          N[i + 2] = (l * 0.5 + 0.5) * 255;
          N[i + 3] = 255;
          const c = K(x / S, y / S, v);
          /* تظليل تجاويف خفيف داخل اللون */
          const ao = cl(1 + (v - (g(x - 5, y) + g(x + 5, y) + g(x, y - 5) + g(x, y + 5)) / 4) * 2.2, 0.5, 1.18);
          A[i] = cl(c[0] * ao, 0, 255);
          A[i + 1] = cl(c[1] * ao, 0, 255);
          A[i + 2] = cl(c[2] * ao, 0, 255);
          A[i + 3] = 255;
          R[i] = R[i + 2] = 0;
          R[i + 1] = cl(rgh(v, x / S, y / S), 0, 1) * 255;
          R[i + 3] = 255;
        }
      const mk = (d, cs) => {
        const q = new THREE.DataTexture(d, S, S);
        q.wrapS = q.wrapT = THREE.RepeatWrapping;
        q.magFilter = THREE.LinearFilter;
        q.minFilter = THREE.LinearMipmapLinearFilter;
        q.generateMipmaps = true;
        q.anisotropy = mob ? 4 : 8;
        if (cs) q.colorSpace = THREE.SRGBColorSpace;
        q.needsUpdate = true;
        return q;
      };
      return { map: mk(A, 1), normalMap: mk(N), roughnessMap: mk(R) };
    }
    const TS = mob ? 256 : 512;
    /* بلاطة الأرض: حجر منحوت بحواف متآكلة وشقوق */
    const crack = (x, y, sd) => {
      const w = f2(x, y, 4, 3, sd) - 0.5,
        a = Math.abs(f2(x + w * 0.1, y - w * 0.1, 3, 4, sd + 9) - 0.5);
      return sm(0.018, 0.0, a) * sm(0.42, 0.6, f2(x, y, 2, 2, sd + 40));
    };
    const slabH = (x, y) => {
      const e = Math.min(x, 1 - x, y, 1 - y) + (f2(x, y, 8, 3, 5) - 0.5) * 0.035,
        chip = sm(0.62, 0.8, f2(x, y, 5, 3, 60)) * 0.1;
      return sm(0.004, 0.05, e) * (0.72 + f2(x, y, 4, 5, 20) * 0.26 + f2(x, y, 40, 2, 70) * 0.05 - chip) - crack(x, y, 30) * 0.24;
    };
    const slab = maps(
      TS,
      slabH,
      (x, y, h) => {
        const k = f2(x, y, 3, 4, 11), d = f2(x, y, 24, 3, 33), w = sm(0.5, 0.75, f2(x, y, 4, 3, 80));
        const b = 50 + k * 58 + d * 22 + (h - 0.8) * 60;
        return [b * (1.0 + w * 0.07), b * (0.98 + w * 0.02), b * (1.05 - w * 0.12)];
      },
      5.2,
      (v, x, y) => 0.93 - f2(x, y, 6, 3, 90) * 0.42 * sm(0.6, 0.9, v),
    );
    /* حجر الجدران: قوالب متراكبة */
    const brickH = (x, y) => {
      const r = Math.floor(y * 4), u = (x * 2 + (r % 2) * 0.5) % 1, v = (y * 4) % 1;
      const e = Math.min(u * 0.5, (1 - u) * 0.5, v * 0.25, (1 - v) * 0.25) + (f2(x, y, 10, 3, 7) - 0.5) * 0.028;
      return sm(0.002, 0.032, e) * (0.7 + f2(x, y, 5, 5, 44) * 0.32 + P2[r * 7 + Math.floor(x * 2 + (r % 2) * 0.5) * 3] / 2550);
    };
    const wall = maps(TS, brickH, (x, y, h) => {
      const b = 46 + f2(x, y, 4, 4, 22) * 60 + f2(x, y, 30, 2, 50) * 20 + (h - 0.8) * 46;
      return [b * 1.04, b * 0.95, b * 0.97];
    }, 6, (v) => 0.96 - sm(0.7, 1, v) * 0.18);
    /* صخر خام */
    const rockT = maps(TS, (x, y) => f2(x, y, 3, 6, 3) * 0.7 + Math.abs(f2(x, y, 5, 5, 66) - 0.5) * 0.8, (x, y, h) => {
      const b = 34 + h * 74 + f2(x, y, 20, 3, 28) * 24;
      return [b * 1.02, b * 0.95, b * 0.98];
    }, 7, (v) => 0.98 - v * 0.25);
    const bronze = std(0xb9772f, { metalness: 0.92, roughness: 0.36, envMapIntensity: 1.5, normalMap: rockT.normalMap, normalScale: new THREE.Vector2(0.25, 0.25) }),
      ember = new THREE.MeshBasicMaterial({ color: glowC(0xffa640, 3.2), toneMapped: false }),
      wallM = std(0xffffff, { ...wall, normalScale: new THREE.Vector2(1.1, 1.1) }),
      rockM = std(0xffffff, { ...rockT, normalScale: new THREE.Vector2(1.4, 1.4) });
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

    /* ---- لهب ---- */
    const flameG = new THREE.PlaneGeometry(1, 1.9);
    flameG.translate(0, 0.8, 0);
    const flameM = new THREE.ShaderMaterial({
      transparent: true,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
      uniforms: { t: uT, uL },
      vertexShader: `varying vec2 v;varying float s;void main(){v=uv;s=modelMatrix[3].x*3.1+modelMatrix[3].z*1.7;vec4 p=modelViewMatrix*vec4(0.,0.,0.,1.);vec2 k=vec2(length(modelMatrix[0].xyz),length(modelMatrix[1].xyz));p.xy+=position.xy*k;gl_Position=projectionMatrix*p;}`,
      fragmentShader: `uniform float t,uL;varying vec2 v;varying float s;${NOISE}void main(){vec2 p=v;float f=fb(vec2(p.x*3.2+s,p.y*2.3-t*2.6+s)),g=fb(vec2(p.x*7.-s,p.y*5.-t*4.4));float x=(p.x-.5+(f-.5)*.5*p.y)*2.;float w=mix(.6,.02,pow(p.y,.72))*(.72+g*.5);float d=smoothstep(w,w*.15,abs(x))*smoothstep(0.,.08,p.y)*smoothstep(1.,.5,p.y+(1.-g)*.32);vec3 c=mix(vec3(.95,.22,.03),vec3(1.,.72,.2),smoothstep(.15,.7,d));c=mix(c,vec3(1.,.95,.72),smoothstep(.72,1.,d)*(1.-p.y));float a=1.;c*=d;${OUT(3.4)}}`,
    });
    const flame = (x, y, z, k, p) => {
      const f = new THREE.Mesh(flameG, flameM);
      f.position.set(x, y, z);
      f.scale.setScalar(k);
      f.renderOrder = 5;
      (p || scene).add(f);
      return f;
    };
    /* ---- السماء: ليل بنجوم وقمر ---- */
    {
      const m = new THREE.Mesh(
        new THREE.SphereGeometry(80, 32, 20),
        new THREE.ShaderMaterial({
          side: THREE.BackSide,
          depthWrite: false,
          fog: false,
          uniforms: { t: uT, uL },
          vertexShader: "varying vec3 v;void main(){v=normalize(position);gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}",
          fragmentShader: `uniform float t,uL;varying vec3 v;${NOISE}void main(){float h=v.y;vec3 c=mix(vec3(.10,.24,.36),vec3(.025,.045,.13),smoothstep(-.1,.6,h));float n=fb(v.xz/(abs(h)+.35)*2.2+t*.012);c+=vec3(.05,.12,.17)*smoothstep(.45,.85,n)*smoothstep(-.05,.3,h);vec3 M=normalize(vec3(-.42,.38,1.));float d=distance(v,M);c+=vec3(.95,.97,1.)*smoothstep(.09,.082,d)*(.75+.25*fb(v.xy*22.));c+=vec3(.3,.5,.75)*exp(-d*5.)*.7;vec2 g=floor(v.xy*150.);float s=fract(sin(dot(g,vec2(12.9,78.2)))*43758.5);c+=step(.9965,s)*(.4+.4*sin(t*2.+s*90.))*smoothstep(.02,.25,h);float a=1.;${OUT(1.1)}}`,
        }),
      );
      m.onBeforeRender = () => {};
      scene.add(m);
      scene.userData.sky = m;
    }
    /* ---- الهاوية: طبقتين ضباب متحركة ---- */
    const mist = [-9, -14].map((y, i) => {
      const m = new THREE.Mesh(
        new THREE.PlaneGeometry(150, 150),
        new THREE.ShaderMaterial({
          transparent: !i,
          depthWrite: !!i,
          uniforms: { t: uT, uL },
          vertexShader: "varying vec3 w;void main(){vec4 q=modelMatrix*vec4(position,1.);w=q.xyz;gl_Position=projectionMatrix*viewMatrix*q;}",
          fragmentShader: `uniform float t,uL;varying vec3 w;${NOISE}void main(){vec2 p=w.xz*.085;float n=fb(p+vec2(t*.03,${i ? "-t*.02" : "t*.015"})+fb(p*1.7-t*.02)*1.3);float r=length(w.xz-vec2(0.,12.));vec3 c=mix(vec3(.02,.06,.11),vec3(.2,.5,.62),smoothstep(.3,.85,n));c=mix(c,vec3(.10,.24,.36),smoothstep(24.,58.,r));float a=${i ? "1." : "smoothstep(.38,.85,n)*.6*smoothstep(64.,30.,r)"};${OUT(1.0)}}`,
        }),
      );
      m.rotation.x = -Math.PI / 2;
      m.position.set(0, y, 12);
      m.renderOrder = i ? 0 : 1;
      scene.add(m);
      return m;
    });
    /* كرة مكررة الرؤوس مدموجة (نعومة صحيحة) مع إزاحة */
    function orb(det, disp) {
      const src = new THREE.IcosahedronGeometry(1, det).attributes.position,
        H = new Map(), pos = [], idx = [], uv = [], ex = [], A = new THREE.Vector3();
      for (let i = 0; i < src.count; i++) {
        A.fromBufferAttribute(src, i);
        const k = Math.round(A.x * 4e4) + "," + Math.round(A.y * 4e4) + "," + Math.round(A.z * 4e4);
        let q = H.get(k);
        if (q == null) {
          H.set(k, (q = pos.length / 3));
          const [d, e] = disp(A.x, A.y, A.z);
          pos.push(A.x * d, A.y * d, A.z * d);
          uv.push(Math.abs(Math.atan2(A.x, A.z)) / TAU * 6, Math.asin(cl(A.y, -1, 1)) * 2.2);
          ex.push(e);
        }
        idx.push(q);
      }
      const g = new THREE.BufferGeometry();
      g.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3));
      g.setAttribute("uv", new THREE.Float32BufferAttribute(uv, 2));
      g.setAttribute("aH", new THREE.Float32BufferAttribute(ex, 1));
      g.setIndex(idx);
      g.computeVertexNormals();
      return g;
    }
    const G = SIM.G,
      N = G.GR * G.GC,
      END = G.END,
      LEN = END + 7;
    /* أعمدة صخر طالعة من الضباب */
    {
      const r = rng(17),
        n = mob ? 34 : 60;
      const sp = inst(orb(5, (x, y, z) => [0.72 + f3(x * 2 + 5, y * 2, z * 2, 4) * 0.62, 0]), rockM, n, { nr: 1 });
      for (let i = 0; i < n; i++) {
        const s = i % 2 ? 1 : -1,
          k = 1.6 + r() * 2.8;
        at(sp, i, s * (13.5 + r() * 26), -13 + r() * 4, -12 + ((i + r()) / n) * 58, r() * 0.3, r() * 6, r() * 0.3, k, k * (1.5 + r() * 2.2), k);
      }
      sp.count = n;
    }
    /* ---- المنصتين: البداية والنهاية ---- */
    const slabM = std(0xffffff, { ...slab, normalScale: new THREE.Vector2(1.15, 1.15), envMapIntensity: 0.75 });
    const goldM = std(0xd49a3c, { metalness: 0.95, roughness: 0.3, envMapIntensity: 1.6 }),
      steelM = std(0x59616e, { metalness: 0.9, roughness: 0.38, envMapIntensity: 1.3, normalMap: rockT.normalMap, normalScale: new THREE.Vector2(0.18, 0.18) });
    const PW = 9.4;
    [[-3.1, 6.2], [END + 3.4, 6.8]].forEach(([z, l], i) => {
      add(bevel(PW, 0.7, l, 0.08), slabM, 0, -0.35, z);
      add(bevel(PW + 0.3, 0.22, l + 0.3, 0.06), goldM, 0, -0.78, z);
      add(bevel(PW - 0.8, 3.4, l - 0.8, 0.2), wallM, 0, -2.5, z);
      add(orb(12, (x, y, zz) => [(0.75 + f3(x * 2 + 3 + i * 9, y * 2, zz * 2, 4) * 0.55) * (y < 0 ? 1 : 0.8), 0]), rockM, 0, -7.2, z).scale.set(4.8, 5.4, 3.7);
      /* خط مضيء عند الحافة المواجهة للجسر */
      add(new THREE.BoxGeometry(PW - 0.6, 0.05, 0.1), new THREE.MeshBasicMaterial({ color: glowC(i ? 0x4dff9a : 0xffc05a, 2.4), toneMapped: false }), 0, 0.02, i ? z - l / 2 + 0.22 : z + l / 2 - 0.22, { ns: 1 });
      [-1, 1].forEach((s) => {
        const x = s * (PW / 2 - 0.55);
        [z - l / 2 + 0.6, z + l / 2 - 0.6].forEach((q) => {
          add(bevel(0.8, 1.7, 0.8, 0.06), wallM, x, 0.85, q);
          add(bevel(1, 0.14, 1, 0.04), goldM, x, 1.74, q);
          add(new THREE.CylinderGeometry(0.4, 0.22, 0.28, 20), bronze, x, 1.94, q);
          flame(x, 2.02, q, 1.05);
        });
      });
    });
    /* ---- سكتين الجسر: عوارض فولاذ وحبال تعليق ولمبات ---- */
    const RX = G.PX + G.HW + 0.42,
      bulbs = [];
    {
      const n = Math.round(END / 1.55);
      [-1, 1].forEach((s) => {
        add(bevel(0.26, 0.34, END + 0.3, 0.05), steelM, s * RX, -0.1, END / 2);
        add(bevel(0.12, 0.07, END + 0.3, 0.02), goldM, s * RX, 0.1, END / 2);
        [-1, 1].forEach((q) => add(new THREE.CylinderGeometry(0.035, 0.035, END + 0.4, 6).rotateX(Math.PI / 2), steelM, s * (G.PX / 2 + q * 0.09), -0.16, END / 2, { ns: 1 }));
      });
      const post2 = inst(bevel(0.12, 0.95, 0.12, 0.02), steelM, n * 2, { c: 1 }),
        bl = inst(new THREE.SphereGeometry(0.085, 12, 9), new THREE.MeshBasicMaterial({ color: glowC(0xffd9a0, 2.2), toneMapped: false }), n * 2, { nr: 1 }),
        rail = inst(new THREE.CylinderGeometry(0.03, 0.03, 1, 6).rotateX(Math.PI / 2), goldM, n * 4, { nr: 1 });
      let q = 0,
        g = 0;
      for (let i = 0; i < n; i++)
        [-1, 1].forEach((s) => {
          const z = ((i + 0.5) / n) * END;
          at(post2, q, s * RX, 0.5, z);
          at(bl, q++, s * RX, 1.05, z);
          [0.42, 0.86].forEach((y) => at(rail, g++, s * RX, y, z, 0, 0, 0, 1, 1, END / n));
        });
      post2.count = bl.count = q;
      rail.count = g;
      /* عوارض تحت كل صف */
      const cb = inst(bevel(RX * 2, 0.16, 0.16, 0.03), steelM, G.GR * 2, { c: 1 });
      let h = 0;
      for (let r = 0; r < G.GR; r++) [-1, 1].forEach((e) => at(cb, h++, 0, -0.22, G.dz(r) + e * (G.HW + 0.06)));
      cb.count = h;
      /* أبراج التعليق والكوابل */
      [0.22, 0.78].forEach((u) => {
        const z = u * END;
        [-1, 1].forEach((s) => {
          const x = s * (RX + 1.15);
          add(bevel(0.62, 20, 0.62, 0.06), steelM, x, -4.6, z);
          add(bevel(0.84, 0.2, 0.84, 0.05), goldM, x, 5.4, z);
          add(bevel(1.3, 0.3, 0.4, 0.05), steelM, x - s * 0.6, -0.35, z);
          flame(x, 5.5, z, 0.9);
          for (let e = -3; e <= 3; e++) {
            if (!e) continue;
            const a = new THREE.Vector3(x, 5.1, z),
              c = new THREE.Vector3(s * RX, 0.05, z + e * 1.95),
              L = a.distanceTo(c),
              m = new THREE.Mesh(new THREE.CylinderGeometry(0.022, 0.022, L, 5), steelM);
            m.position.copy(a).lerp(c, 0.5);
            m.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), a.sub(c).normalize());
            scene.add(m);
          }
        });
      });
    }
    /* بوابة النهاية ورايتها */
    {
      const g = new THREE.Group(),
        c = document.createElement("canvas");
      c.width = 1024;
      c.height = 200;
      const x = c.getContext("2d"),
        gr = x.createLinearGradient(0, 0, 0, 200);
      gr.addColorStop(0, "#1c8f55");
      gr.addColorStop(1, "#0b4a2c");
      x.fillStyle = gr;
      x.fillRect(0, 0, 1024, 200);
      for (let i = 0; i < 52; i++) for (let j = 0; j < 2; j++) (x.fillStyle = (i + j) % 2 ? "#f5f1e6" : "#0c1512"), x.fillRect(i * 20, j * 14, 20, 14), x.fillRect(i * 20, 172 + j * 14, 20, 14);
      x.fillStyle = "#ffe9a8";
      x.textAlign = "center";
      x.textBaseline = "middle";
      x.font = "900 104px Lalezar, Tajawal, Arial";
      x.fillText("النهاية", 512, 104);
      const tx = new THREE.CanvasTexture(c);
      tx.colorSpace = THREE.SRGBColorSpace;
      tx.anisotropy = 8;
      [-1, 1].forEach((s) => {
        add(new THREE.CylinderGeometry(0.2, 0.26, 4.2, 18), steelM, s * 3.6, 2.1, 0, { p: g });
        add(new THREE.SphereGeometry(0.3, 18, 12), goldM, s * 3.6, 4.35, 0, { p: g });
      });
      const b = add(new THREE.PlaneGeometry(6.9, 1.35), std(0xffffff, { map: tx, roughness: 0.7, side: THREE.DoubleSide, emissive: 0xffffff, emissiveMap: tx, emissiveIntensity: 0.3 }), 0, 3.6, 0, { p: g });
      b.rotation.y = Math.PI;
      g.position.set(0, 0, END + 1.1);
      scene.add(g);
    }
    /* ---- ألواح الزجاج ---- */
    const frost = maps(256, (x, y) => f2(x, y, 5, 4, 8) * 0.5 + crack(x, y, 44) * 0.2, () => [255, 255, 255], 1.1, (v) => 0.05 + v * 0.16);
    const PG = bevel(G.HW * 2 - 0.1, 0.12, G.HW * 2 - 0.1, 0.035),
      LG = (() => {
        const w = G.HW * 2,
          k = [];
        [[0, -1, w, 0.07], [0, 1, w, 0.07], [-1, 0, 0.07, w], [1, 0, 0.07, w]].forEach(([a, d, x, z]) => k.push([new THREE.BoxGeometry(x, 0.07, z), 0xffffff, mt(a * (G.HW - 0.02), 0.012, d * (G.HW - 0.02))]));
        const g = merge(k);
        g.deleteAttribute("color");
        return g;
      })();
    const fr = inst(
        merge([[0, -1, 1, 0], [0, 1, 1, 0], [-1, 0, 0, 1], [1, 0, 0, 1]].map(([a, d, x]) => [bevel(x ? G.HW * 2 + 0.22 : 0.13, 0.2, x ? 0.13 : G.HW * 2 + 0.22, 0.03), 0xffffff, mt(a * (G.HW + 0.05), -0.09, d * (G.HW + 0.05))])),
        steelM,
        N,
        { c: 1 },
      ),
      PN3 = [];
    for (let k = 0; k < N; k++) {
      const x = G.cx(k % G.GC),
        z = G.dz(Math.floor(k / G.GC));
      at(fr, k, x, 0, z);
      const m = new THREE.Mesh(PG, new THREE.MeshPhysicalMaterial({ color: 0x5fb4cc, roughness: 0.16, roughnessMap: frost.roughnessMap, normalMap: frost.normalMap, normalScale: new THREE.Vector2(0.25, 0.25), metalness: 0, transparent: true, opacity: 0.3, envMapIntensity: 1.5, clearcoat: mob ? 0 : 1, clearcoatRoughness: 0.04, emissive: 0x000000 }));
      m.position.set(x, -0.06, z);
      m.receiveShadow = true;
      m.renderOrder = 2;
      const l = new THREE.Mesh(LG, new THREE.MeshBasicMaterial({ color: 0x224455, toneMapped: false }));
      l.position.set(x, 0, z);
      scene.add(m, l);
      PN3.push({ m, l, x, z, s: 0, e: new THREE.Color(0), c: new THREE.Color(0x2a5a70), y: 0, vy: 0, w: 0 });
    }
    fr.count = N;
    /* ألوان الحالات: [وهج الزجاج، قوته، لون الإطار، قوته] */
    const ST = {
      0: [0x0a3a4a, 0.12, 0x49b7d8, 0.5],
      1: [0x1c6c8a, 0.22, 0xbdf3ff, 1.7],
      2: [0xffa21a, 0.75, 0xffc04a, 2.8],
      3: [0x16d46a, 0.42, 0x4dff9a, 2.2],
      5: [0xff2a12, 0.4, 0xff5a3a, 1.8],
      6: [0x0a2028, 0.1, 0x2b4a58, 0.3],
    };
    const TC1 = new THREE.Color();
    /* ---- الألغام (تنرسم بس للي مسموح له يشوفها) ---- */
    const minesG = Array.from({ length: 6 }, () => {
      const g = new THREE.Group(),
        dark = std(0x23262d, { metalness: 0.85, roughness: 0.42, envMapIntensity: 1.5 });
      const b = add(new THREE.SphereGeometry(0.42, 26, 18), dark, 0, 0, 0, { p: g });
      b.scale.y = 0.72;
      add(new THREE.TorusGeometry(0.42, 0.05, 8, 30), goldM, 0, 0, 0, { p: g }).rotation.x = Math.PI / 2;
      for (let i = 0; i < 8; i++) {
        const a = (i / 8) * TAU,
          s = add(new THREE.ConeGeometry(0.075, 0.2, 10), steelM, Math.cos(a) * 0.43, 0.07, Math.sin(a) * 0.43, { p: g });
        s.rotation.set(0, -a, -Math.PI / 2);
      }
      const l = add(new THREE.SphereGeometry(0.13, 14, 10), new THREE.MeshBasicMaterial({ color: 0xff2a1a, toneMapped: false }), 0, 0.3, 0, { p: g, ns: 1 });
      g.userData.l = l;
      g.visible = false;
      scene.add(g);
      return g;
    });
    /* ---- شظايا الزجاج ---- */
    const SHN = mob ? 60 : 130,
      SH = Array.from({ length: SHN }, () => null),
      shG = (() => {
        const s = new THREE.Shape();
        s.moveTo(-0.2, -0.13);
        s.lineTo(0.22, -0.07);
        s.lineTo(0.02, 0.22);
        return new THREE.ExtrudeGeometry(s, { depth: 0.05, bevelEnabled: false });
      })(),
      shM = inst(shG, new THREE.MeshPhysicalMaterial({ color: 0xbfeeff, roughness: 0.08, transparent: true, opacity: 0.62, envMapIntensity: 2.6, side: THREE.DoubleSide }), SHN, { nr: 1 });
    shM.count = SHN;
    for (let i = 0; i < SHN; i++) shM.setMatrixAt(i, ZERO);
    let shi = 0;
    function shards(k, pow) {
      const p = PN3[k];
      for (let i = 0; i < (mob ? 30 : 64); i++) {
        const x = rnd(G.HW),
          z = rnd(G.HW),
          a = 1 + pow * 3 * Math.random();
        SH[(shi = (shi + 1) % SHN)] = { x: p.x + x, y: 0, z: p.z + z, vx: x * a * 1.6 + rnd(1), vy: pow * (2 + Math.random() * 7), vz: z * a * 1.6 + rnd(1), r: [rnd(3), rnd(3), rnd(3)], w: [rnd(9), rnd(9), rnd(9)], s: 0.5 + Math.random() * 1.3, t: 0 };
      }
    }
    function stepShards(dt) {
      for (let i = 0; i < SHN; i++) {
        const q = SH[i];
        if (!q) continue;
        q.t += dt;
        q.vy -= 15 * dt;
        q.x += q.vx * dt;
        q.y += q.vy * dt;
        q.z += q.vz * dt;
        if (q.y < -13) {
          SH[i] = null;
          shM.setMatrixAt(i, ZERO);
          continue;
        }
        at(shM, i, q.x, q.y, q.z, q.r[0] + q.w[0] * q.t, q.r[1] + q.w[1] * q.t, q.r[2] + q.w[2] * q.t, q.s);
      }
      shM.instanceMatrix.needsUpdate = true;
    }
    /* ---- دخان وغبار ناعم: لوحات تواجه الكاميرا بأمر رسم واحد ---- */
    const smokeT = (() => {
      const S = 128, d = new Uint8Array(S * S * 4);
      for (let y = 0; y < S; y++)
        for (let x = 0; x < S; x++) {
          const u = x / S, v = y / S, r = Math.hypot(u - 0.5, v - 0.5) * 2, n = f2(u, v, 4, 5, 12), i = (y * S + x) * 4;
          d[i] = d[i + 1] = d[i + 2] = 150 + (n - 0.5) * 210 + (v - 0.5) * 60;
          d[i + 3] = 255 * cl(sm(1, 0.25, r + (n - 0.5) * 0.85), 0, 1) * (0.5 + n * 0.6);
        }
      const q = new THREE.DataTexture(d, S, S);
      q.magFilter = THREE.LinearFilter;
      q.minFilter = THREE.LinearMipmapLinearFilter;
      q.generateMipmaps = true;
      q.needsUpdate = true;
      return q;
    })();
    const PN = mob ? 80 : 170,
      pfG = new THREE.InstancedBufferGeometry(),
      pA = new Float32Array(PN * 4),
      pB = new Float32Array(PN * 4),
      PF = Array.from({ length: PN }, () => null);
    {
      const q = new THREE.PlaneGeometry(1, 1);
      pfG.index = q.index;
      pfG.setAttribute("position", q.attributes.position);
      pfG.setAttribute("uv", q.attributes.uv);
      pfG.setAttribute("aA", new THREE.InstancedBufferAttribute(pA, 4).setUsage(THREE.DynamicDrawUsage));
      pfG.setAttribute("aB", new THREE.InstancedBufferAttribute(pB, 4).setUsage(THREE.DynamicDrawUsage));
      pfG.instanceCount = PN;
      const m = new THREE.Mesh(
        pfG,
        new THREE.ShaderMaterial({
          transparent: true,
          depthWrite: false,
          uniforms: { m: { value: smokeT }, uL },
          vertexShader: "attribute vec4 aA,aB;varying vec2 v;varying vec3 k;varying float h;void main(){v=uv;k=aB.yzw;vec4 p=viewMatrix*vec4(aA.xyz,1.);float c=cos(aB.x),s=sin(aB.x);p.xy+=mat2(c,s,-s,c)*position.xy*aA.w;h=aA.y;gl_Position=projectionMatrix*p;if(k.x<=0.)gl_Position=vec4(2.,2.,2.,1.);}",
          fragmentShader: `uniform sampler2D m;uniform float uL;varying vec2 v;varying vec3 k;varying float h;void main(){vec4 q=texture2D(m,v);float a=q.a*k.x;if(a<.004)discard;vec3 c=mix(vec3(.34,.27,.25),vec3(.74,.62,.56),q.r)*k.y;c+=vec3(1.,.36,.08)*k.z*q.r;${OUT(1.0)}}`,
        }),
      );
      m.frustumCulled = false;
      m.renderOrder = 6;
      scene.add(m);
    }
    let pi = 0;
    const cloud = (x, y, z, vx, vy, vz, s, l, o) => {
      pi = (pi + 1) % PN;
      PF[pi] = { x, y, z, vx, vy, vz, s, l, t: 0, r: Math.random() * TAU, w: (Math.random() - 0.5) * 1.4, a: (o && o.a) || 0.5, b: (o && o.b) || 1, h: (o && o.h) || 0, g: (o && o.g) || 2.2 };
    };
    function stepPuffs(dt) {
      for (let i = 0; i < PN; i++) {
        const q = PF[i], j = i * 4;
        if (!q || (q.t += dt) >= q.l) {
          PF[i] = null;
          pB[j + 1] = 0;
          continue;
        }
        const u = q.t / q.l, d = Math.exp(-dt * 1.7);
        q.x += q.vx * dt;
        q.y += q.vy * dt;
        q.z += q.vz * dt;
        q.vx *= d;
        q.vz *= d;
        q.r += q.w * dt;
        pA[j] = q.x;
        pA[j + 1] = q.y;
        pA[j + 2] = q.z;
        pA[j + 3] = q.s * (1 + (q.g - 1) * (1 - Math.pow(1 - u, 2)));
        pB[j] = q.r;
        pB[j + 1] = q.a * sm(0, 0.12, u) * Math.pow(1 - u, 1.5);
        pB[j + 2] = q.b;
        pB[j + 3] = q.h * (1 - u);
      }
      pfG.attributes.aA.needsUpdate = pfG.attributes.aB.needsUpdate = true;
    }
    /* شرر: خطوط قصيرة تتبع سرعتها */
    const SN = mob ? 90 : 220,
      sk = Array.from({ length: SN }, () => null),
      skG = new THREE.BufferGeometry(),
      skP = new Float32Array(SN * 6).fill(-99),
      skC = new Float32Array(SN * 6);
    skG.setAttribute("position", new THREE.BufferAttribute(skP, 3).setUsage(THREE.DynamicDrawUsage));
    skG.setAttribute("color", new THREE.BufferAttribute(skC, 3).setUsage(THREE.DynamicDrawUsage));
    const skM = new THREE.LineSegments(skG, new THREE.LineBasicMaterial({ vertexColors: true, transparent: true, blending: THREE.AdditiveBlending, depthWrite: false, toneMapped: false }));
    skM.frustumCulled = false;
    skM.renderOrder = 7;
    scene.add(skM);
    let si = 0;
    const spark = (x, y, z, vx, vy, vz, l, r, g, b) => ((si = (si + 1) % SN), (sk[si] = { x, y, z, vx, vy, vz, l, t: l, c: [r, g, b] }));
    function stepSparks(dt) {
      const K = post ? 3.4 : 1;
      for (let i = 0; i < SN; i++) {
        const q = sk[i], j = i * 6;
        if (!q || (q.t -= dt) <= 0) {
          sk[i] = null;
          skP[j + 1] = skP[j + 4] = -99;
          continue;
        }
        q.vy -= 9 * dt;
        q.x += q.vx * dt;
        q.y += q.vy * dt;
        q.z += q.vz * dt;
        const k = (q.t / q.l) * K, L = 0.035;
        skP[j] = q.x;
        skP[j + 1] = q.y;
        skP[j + 2] = q.z;
        skP[j + 3] = q.x - q.vx * L;
        skP[j + 4] = q.y - q.vy * L;
        skP[j + 5] = q.z - q.vz * L;
        for (let c = 0; c < 3; c++) (skC[j + c] = q.c[c] * k), (skC[j + 3 + c] = q.c[c] * k * 0.15);
      }
      skG.attributes.position.needsUpdate = skG.attributes.color.needsUpdate = true;
    }
    const rnd = (a) => (Math.random() - 0.5) * 2 * a;
    /* موجات صدمة ناعمة */
    const wT = (() => {
      const c = document.createElement("canvas");
      c.width = c.height = 128;
      const x = c.getContext("2d"), g = x.createRadialGradient(64, 64, 30, 64, 64, 64);
      g.addColorStop(0, "rgba(255,255,255,0)");
      g.addColorStop(0.72, "rgba(255,255,255,.55)");
      g.addColorStop(0.84, "rgba(255,255,255,1)");
      g.addColorStop(1, "rgba(255,255,255,0)");
      x.fillStyle = g;
      x.fillRect(0, 0, 128, 128);
      return new THREE.CanvasTexture(c);
    })();
    const waves = Array.from({ length: 6 }, () => {
      const m = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), new THREE.MeshBasicMaterial({ map: wT, transparent: true, opacity: 0, depthWrite: false, blending: THREE.AdditiveBlending, toneMapped: false }));
      m.userData = { t: 9 };
      m.renderOrder = 6;
      scene.add(m);
      return m;
    });
    let wi = 0;
    /* y < 0 = على الأرض، وغيرها تواجه الكاميرا (ضربة) */
    const wave = (x, z, hex, k, y) => {
      const w = waves[(wi = (wi + 1) % 6)];
      w.position.set(x, y == null ? 0.05 : y, z);
      w.material.color.copy(glowC(hex, 1.8));
      w.userData = { t: 0, k, f: y != null };
      if (y == null) w.rotation.set(-Math.PI / 2, 0, 0);
    };
    /* ---- الشخصيات ---- */
    const CS = 1.8,
      JK = 1.3, /* القفزة تنرسم أعلى شوي عشان تبان */
      CH = window.TFM_CHAR,
      ents = new Map();
    /* قوس الضربة: شريط ضوئي يتبع القفاز */
    const SWN = 9;
    function swoosh(c) {
      const g = new THREE.BufferGeometry();
      g.setAttribute("position", new THREE.BufferAttribute(new Float32Array(SWN * 6), 3));
      g.setAttribute("a", new THREE.BufferAttribute(new Float32Array(Array.from({ length: SWN * 2 }, (_, i) => 1 - (i >> 1) / (SWN - 1))), 1));
      const ix = [];
      for (let i = 0; i < SWN - 1; i++) ix.push(i * 2, i * 2 + 1, i * 2 + 2, i * 2 + 2, i * 2 + 1, i * 2 + 3);
      g.setIndex(ix);
      const m = new THREE.Mesh(g, new THREE.ShaderMaterial({ transparent: true, depthWrite: false, side: THREE.DoubleSide, blending: THREE.AdditiveBlending, uniforms: { k: { value: 0 }, uL, cc: { value: new THREE.Color(c).convertLinearToSRGB().lerp(new THREE.Color(1, 1, 1), 0.55) } }, vertexShader: "attribute float a;varying float v;void main(){v=a;gl_Position=projectionMatrix*viewMatrix*vec4(position,1.);}", fragmentShader: `uniform float k,uL;uniform vec3 cc;varying float v;void main(){vec3 c=cc*v*v*k;float a=1.;${OUT(1.8)}}` }));
      m.frustumCulled = false;
      m.visible = false;
      m.renderOrder = 7;
      scene.add(m);
      return { m, L: [] };
    }
    function ent(p) {
      let e = ents.get(p.id);
      if (e) return e;
      const c = CH.build(THREE, { pid: p.id, col: p.col, ring: p.col, rr: 0.34, boxing: 0 });
      /* لمعة طلاء خفيفة وانعكاسات بدل اللون المسطح */
      const bm = CH.skin(new THREE.MeshPhysicalMaterial({ color: c.mats.body.color.clone().multiplyScalar(0.92), roughness: 0.46, clearcoat: mob ? 0 : 0.55, clearcoatRoughness: 0.35, envMapIntensity: 0.7, emissive: c.mats.body.color.clone().multiplyScalar(0.07) })),
        wm = CH.skin(new THREE.MeshStandardMaterial({ color: 0xe9e1d8, roughness: 0.62, envMapIntensity: 0.9 })),
        km = new THREE.MeshStandardMaterial({ color: 0x050507, roughness: 0.08, envMapIntensity: 1.6 });
      c.root.traverse((o) => {
        if (!o.isMesh) return;
        if (o.material === c.mats.body) o.material = bm;
        else if (o.material === c.mats.white) o.material = wm;
        else if (o.material === c.mats.black) o.material = km;
        if (o !== c.ring && o !== c.disc) o.receiveShadow = true;
      });
      c.ring.material = new THREE.MeshBasicMaterial({ color: glowC(p.col, 1.5), transparent: true, opacity: 0.85, toneMapped: false });
      c.root.scale.setScalar(CS);
      scene.add(c.root);
      /* علامة صغيرة فوقي أنا بس */
      const mk = new THREE.Mesh(new THREE.ConeGeometry(0.17, 0.26, 4), new THREE.MeshBasicMaterial({ color: glowC(p.col, 1.6), toneMapped: false }));
      mk.rotation.x = Math.PI;
      scene.add(mk);
      e = { c, mk, sw: swoosh(p.col), x: p.x, d: p.d, vx: 0, h: p.h || 0, dk: 0, sq: 0, sqv: 0, py: 0, lead: 1, bank: 0, st: 0, hs: 1 };
      ents.set(p.id, e);
      return e;
    }
    /* مزج وضعيات بمفاتيح زمنية */
    const key = (K, u) => {
      let i = 0;
      while (i < K.length - 2 && K[i + 1][0] <= u) i++;
      const a = K[i], b = K[i + 1], k = sm(a[0], b[0], u);
      return a[1].map((v, j) => mix(v, b[1][j], k));
    };
    /* القفزة: دفعة ممدودة ← ضم الركب بالقمة ← مد الرجلين للهبوط. كل صف [ورك، ركبة، كاحل] */
    const JL = [[0, [-1.45, 1.15, 0.1]], [0.3, [-1.7, 1.55, 0.1]], [0.58, [-1.35, 0.75, -0.25]], [1, [-0.55, 0.18, -0.3]]],
      JT2 = [[0, [0.75, 0.12, 0.85]], [0.22, [0.5, 1.2, 0.8]], [0.5, [-0.45, 1.95, 0.45]], [0.78, [-0.55, 1.2, 0]], [1, [0.1, 0.45, 0.1]]],
      /* الذراعين: [رفع، فتح، كوع، طول] */
      JA = [[0, [-0.5, 2.3, -0.15, 1.2]], [0.3, [-0.35, 2.05, -0.2, 1.25]], [0.6, [-0.2, 1.6, -0.2, 1.2]], [1, [-0.1, 1.15, -0.4, 1.05]]],
      JT = [[0, [0.3, 0, 0]], [0.35, [0.22, 0, 0]], [0.65, [-0.02, 0, 0]], [1, [0.16, 0, 0]]];
    /* الضربة (ثواني): سحب ← انطلاق ← ثبات ← رجوع */
    const PA = [[0, [0.3, 0.35, -1.4, 1]], [0.06, [1.3, 0.6, -2.0, 0.95]], [0.11, [-1.6, 0.02, -0.02, 2.1]], [0.3, [-1.55, 0.02, -0.02, 1.95]], [0.5, [-0.3, 0.3, -1.3, 1]]],
      PT = [[0, [0, 0, 0]], [0.06, [-0.12, -1.0, 0]], [0.11, [0.32, 0.5, 0]], [0.3, [0.28, 0.42, 0]], [0.5, [0, 0, 0]]];
    const HV = new THREE.Vector3();
    let shake = 0,
      kick = 0;
    function drawP(p, dt, t) {
      const e = ent(p),
        c = e.c;
      if (p.dead) {
        const k = p.dead;
        if (!e.dk) {
          e.dk = 1;
          e.sp = 0;
          e.fz = Math.random() * 2 - 1;
          if (k < 1 && !RM) shake = Math.max(shake, p.me ? 0.5 : 0.12);
          if (p.why === "boom" && k < 1) for (let i = 0; i < 12; i++) cloud(p.x + rnd(0.7), 0.3, p.d + rnd(0.5), rnd(3), 0.7 + Math.random() * 1.4, 1 + Math.random() * 3, 0.9, 1.1, { a: 0.6 });
        }
        e.mk.visible = c.ring.visible = c.disc.visible = e.sw.m.visible = false;
        /* اللغم يطيّره لفوق ثم ينزل بالهاوية، والباقي يفقد توازنه ويغوص */
        const bm = p.why === "boom",
          y = bm ? 7.5 * k - 7.5 * k * k : -0.5 * 15 * k * k,
          w = t * 17;
        c.root.visible = y > -26;
        c.root.position.set(p.x + e.fz * k * (bm ? 1.1 : 0.2), y, p.d + (bm ? -k * 1.3 : Math.sin(e.h) * 0 + Math.min(0.5, k * 1.6) * Math.cos(e.h)));
        c.root.scale.setScalar(CS);
        c.root.rotation.set(k * (bm ? -5.2 : 1.5), e.h, e.fz * k * (bm ? 3 : 1.6));
        CH.drive(THREE, c, { v: 0, air: 1, vy: -3, ov: { A: [[-2.4 + Math.sin(w) * 0.9, 0.7, -0.4, 1.05], [-2.4 + Math.cos(w * 1.1) * 0.9, 0.7, -0.4, 1.05]], L: [[-0.9 + Math.sin(w * 0.8) * 0.5, 1.0, 0.3], [-0.2 - Math.sin(w * 0.8) * 0.5, 0.8, 0.4]], T: [0.2, 0, 0] } }, dt);
        return;
      }
      if (e.dk) {
        e.dk = 0;
        c.root.visible = true;
        e.d = p.d;
        e.x = p.x;
      }
      if (Math.abs(p.d - e.d) > 4 || Math.abs(p.x - e.x) > 4) (e.d = p.d), (e.x = p.x);
      /* نعومة: مكاني مباشر، والباقين يلحقون هدفهم بدون نقز */
      const k = p.me ? 1 : 1 - Math.exp(-dt * (p.sm ? 26 : 11));
      if (!p.me) (e.d += p.v * dt), (e.x += p.vx * dt);
      const ox = e.x;
      e.x += (p.x - e.x) * k;
      e.d += (p.d - e.d) * k;
      const vx = p.me ? p.vx : mix(p.vx, (e.x - ox) / Math.max(dt, 1e-3), 0);
      e.vx += (vx - e.vx) * (1 - Math.exp(-dt * 12));
      const y = (p.y || 0) * JK,
        air = y > 0.001,
        vy = air ? (y - e.py) / Math.max(dt, 1e-3) : 0,
        spd = Math.hypot(p.v, p.vx || 0),
        run = spd > 0.6,
        ju = cl(p.ju == null ? 0 : p.ju, 0, 1);
      if (!air && e.air) {
        /* هبوط: ضغطة لينة وحلقة غبار */
        e.sqv = 5.2;
        for (let i = 0; i < 9; i++) {
          const a = (i / 9) * TAU + rnd(0.2);
          cloud(e.x + Math.cos(a) * 0.2, 0.12, e.d + Math.sin(a) * 0.2, Math.cos(a) * 2.1, 0.25, Math.sin(a) * 1.7 + 1.4, 0.34, 0.6, { a: 0.42 });
        }
        if (p.me && !RM) shake = Math.max(shake, 0.07);
      } else if (air && !e.air) {
        e.sqv = -4.4;
        e.lead = -e.lead;
        for (let i = 0; i < 6; i++) cloud(e.x + rnd(0.25), 0.1, e.d - 0.1, rnd(1.3), 0.35, -0.6 + rnd(0.5), 0.3, 0.55, { a: 0.4 });
      }
      e.air = air;
      e.py = y;
      /* نابض الضغط والتمدد */
      e.sqv += (-240 * e.sq - 17 * e.sqv) * dt;
      e.sq = cl(e.sq + e.sqv * dt, -0.2, 0.24);
      if (run && !air && Math.random() < dt * (p.bst ? 34 : 13)) cloud(e.x + rnd(0.2), 0.09, e.d - 0.3, rnd(0.5), 0.3 + Math.random() * 0.3, 1.2, 0.2 + Math.random() * 0.12, 0.55, { a: 0.32 });
      if (p.bst)
        for (let i = 0; i < 2; i++) if (Math.random() < 0.7) spark(e.x + rnd(0.45), 0.2 + Math.random() * 1.7, e.d - 0.2 + rnd(0.3), rnd(0.2), 0.1, -7 - Math.random() * 4, 0.28, 1, 0.68, 0.16);
      /* الضربة */
      const pn = p.pn >= 0 && p.pn < 0.55 ? p.pn : -1,
        ds = p.ps == null ? 1 : p.ps,
        sd = ds < 0 ? 0 : 1, /* الذراع القريبة من الخصم */
        tw = cl(p.pa == null ? 0 : p.pa, -1.25, 1.25);
      let ov = null;
      const A = [null, null];
      if (air) {
        const L = [null, null],
          ld = e.lead > 0 ? 1 : 0;
        L[ld] = key(JL, ju);
        L[1 - ld] = key(JT2, ju);
        const a = key(JA, ju),
          fl = Math.sin(ju * 9 + e.d) * 0.1;
        A[0] = [a[0] + fl, a[1], a[2], a[3]];
        A[1] = [a[0] * 0.92 - fl, a[1], a[2], a[3]];
        const T = key(JT, ju);
        ov = { L, A, T: [T[0], 0, 0], K: 420, C: 27 };
      }
      /* المضروب والتعثر */
      const hit = p.ht >= 0 && p.ht < 0.75;
      if (p.ht >= 0 && p.ht < 0.25 && !e.hz) {
        e.hz = 1;
        e.hs = p.hs || 1;
        for (let i = 0; i < (mob ? 14 : 26); i++) spark(e.x - e.hs * 0.25, 1.45, e.d + 0.25, e.hs * (1 + Math.random() * 5) + rnd(2), rnd(3) + 1.5, rnd(3) + 1, 0.25 + Math.random() * 0.25, 1, 0.86, 0.5);
        wave(e.x - e.hs * 0.2, e.d + 0.5, 0xfff0d0, 0.62, 1.45);
        for (let i = 0; i < 4; i++) cloud(e.x, 1.3, e.d + 0.2, e.hs * 1.6 + rnd(1), rnd(0.6), rnd(0.6), 0.4, 0.45, { a: 0.35, b: 1.3 });
        if (!RM) shake = Math.max(shake, p.me ? 0.34 : 0.1);
      } else if (p.ht > 0.5) e.hz = 0;
      if (hit) {
        const u = p.ht / 0.75,
          q = Math.exp(-u * 3.4),
          w = Math.sin(u * 15) * q;
        ov = ov || {};
        ov.T = [0.22 * q + w * 0.12, e.hs * -0.95 * q, e.hs * -0.62 * q + w * 0.14];
        if (!air) ov.A = [[-1.15 + w * 0.8, 1.35 * q + 0.3, -0.5, 1.05], [-0.9 - w * 0.8, 1.45 * q + 0.3, -0.45, 1.05]];
        ov.h = -0.05 * q;
        ov.K = 460;
        ov.C = 24;
      } else if (p.trp) {
        const w = t * 15;
        ov = ov || {};
        ov.T = [0.62 + Math.sin(w * 0.7) * 0.12, Math.sin(w * 0.5) * 0.2, Math.sin(w * 0.6) * 0.16];
        if (!air) ov.A = [[-1.5 + Math.sin(w) * 1.1, 0.85, -0.35, 1.05], [-1.5 - Math.sin(w) * 1.1, 0.85, -0.35, 1.05]];
        ov.h = -0.055;
        ov.K = 420;
        ov.C = 22;
      }
      if (pn >= 0) {
        const a = key(PA, pn),
          T = key(PT, pn),
          B = (ov && ov.A) || A;
        ov = ov || {};
        const N2 = [B[0], B[1]];
        N2[sd] = a;
        N2[1 - sd] = B[1 - sd] || [0.35, 0.4, -1.7, 1];
        ov.A = N2;
        /* الجذع يلف لجهة الخصم وقت الانطلاق */
        const f = sm(0.03, 0.1, pn) * sm(0.55, 0.32, pn);
        const bt = ov.T || [0, 0, 0];
        ov.T = [bt[0] + T[0], bt[1] + T[1] * (sd ? 1 : -1) * 0.7 + tw * f, bt[2] - (sd ? 1 : -1) * 0.12 * f];
        ov.h = (ov.h || 0) - 0.03 * f;
        ov.K = 2600;
        ov.C = 84;
      }
      const dh = Math.atan2(Math.sin((p.h || 0) - e.h), Math.cos((p.h || 0) - e.h));
      e.h += dh * (1 - Math.exp(-dt * 13));
      e.bank += (cl(dh * -0.22, -0.2, 0.2) - e.bank) * (1 - Math.exp(-dt * 9));
      const wj = p.win ? Math.abs(Math.sin(t * 5.4)) * 0.5 : 0,
        lun = pn >= 0 ? sm(0.05, 0.12, pn) * sm(0.52, 0.3, pn) * 0.26 : 0,
        hx = hit ? e.hs * Math.sin(Math.min(1, p.ht / 0.5) * Math.PI) * 0.2 : 0;
      c.root.position.set(e.x + hx + (pn >= 0 ? Math.sin(tw) * lun : 0), y + wj, e.d + lun * Math.cos(tw));
      c.root.rotation.set((p.bst ? 0.13 : 0.035) * (run ? 1 : 0), e.h, e.bank, "YXZ");
      c.root.scale.set(CS * (1 + e.sq * 0.55), CS * (1 - e.sq), CS * (1 + e.sq * 0.55));
      CH.drive(THREE, c, { v: Math.min(2.55, spd / CS), air, vy: vy / CS, hit: hit ? 0.35 * (1 - p.ht / 0.75) : 0, win: p.win ? 1 : 0, look: pn >= 0 ? tw * 0.4 : hit ? e.hs * 0.5 : (p.lk || 0), ov }, dt);
      const fade = 1 - cl(y / 2.2, 0, 0.6);
      c.ring.visible = !!p.me;
      c.disc.visible = true;
      c.disc.material.opacity = 0.2 * fade;
      c.ring.position.y = (0.03 - y - wj) / CS;
      c.disc.position.y = (0.025 - y - wj) / CS;
      c.ring.scale.setScalar(fade);
      c.disc.scale.setScalar(fade);
      e.mk.visible = !!p.me;
      if (p.me) {
        e.mk.position.set(e.x, y + wj + CS * 1.2 + 0.42 + Math.sin(t * 4) * 0.06, e.d);
        e.mk.rotation.y = t * 1.8;
      }
      c.arms.forEach((a, i) => a.hand.scale.setScalar(1.12 + (pn >= 0 && i === sd ? 0.85 * sm(0.02, 0.1, pn) * sm(0.5, 0.32, pn) : 0)));
      /* شريط القفاز */
      const S = e.sw;
      if (pn >= 0.05 && pn < 0.36) {
        c.root.updateMatrixWorld(true);
        c.arms[sd].hand.localToWorld(HV.set(0, -0.06, 0));
        S.L.unshift([HV.x, HV.y, HV.z]);
        S.L.length = Math.min(S.L.length, SWN);
        const P = S.m.geometry.attributes.position.array;
        for (let i = 0; i < SWN; i++) {
          const q = S.L[Math.min(i, S.L.length - 1)], h = 0.15 * (1 - i / SWN);
          P.set([q[0], q[1] + h, q[2], q[0], q[1] - h, q[2]], i * 6);
        }
        S.m.geometry.attributes.position.needsUpdate = true;
        S.m.material.uniforms.k.value = sm(0.4, 0.2, pn);
        S.m.visible = S.L.length > 1;
      } else if (S.m.visible || S.L.length) (S.m.visible = false), (S.L.length = 0);
    }
    /* ---- الصورة النهائية: توهج + تدريج لوني + تظليل أطراف ---- */
    let RTm = null, RTa = null, RTb = null, RTc = null, RTd = null, bloomOn = 1;
    const qs = new THREE.Scene(),
      qc = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1),
      qm = new THREE.Mesh(new THREE.BufferGeometry().setAttribute("position", new THREE.Float32BufferAttribute([-1, -1, 0, 3, -1, 0, -1, 3, 0], 3)));
    qm.frustumCulled = false;
    qs.add(qm);
    const VS = "varying vec2 v;void main(){v=position.xy*.5+.5;gl_Position=vec4(position.xy,0.,1.);}",
      fx = (u, f) => new THREE.ShaderMaterial({ depthTest: false, depthWrite: false, toneMapped: false, uniforms: u, vertexShader: VS, fragmentShader: "varying vec2 v;" + f });
    const mB = fx({ s: { value: null }, p: { value: new THREE.Vector2() } }, "uniform sampler2D s;uniform vec2 p;void main(){vec3 c=vec3(0.);for(int i=0;i<4;i++){vec2 o=vec2(i<2?-1.:1.,(i==0||i==2)?-1.:1.);c+=min(texture2D(s,v+o*p).rgb,vec3(14.));}c*=.25;float l=max(c.r,max(c.g,c.b));gl_FragColor=vec4(c*smoothstep(.95,1.9,l),1.);}"),
      mG = fx({ s: { value: null }, p: { value: new THREE.Vector2() } }, "uniform sampler2D s;uniform vec2 p;void main(){vec3 c=texture2D(s,v).rgb*.227;c+=(texture2D(s,v+p*1.385).rgb+texture2D(s,v-p*1.385).rgb)*.316;c+=(texture2D(s,v+p*3.231).rgb+texture2D(s,v-p*3.231).rgb)*.0703;gl_FragColor=vec4(c,1.);}"),
      mC = fx(
        { s: { value: null }, b1: { value: null }, b2: { value: null }, k: { value: 0 }, bo: { value: 1 }, near: { value: 0 }, t: uT },
        `uniform sampler2D s,b1,b2;uniform float k,bo,near,t;
vec3 aces(vec3 x){return clamp((x*(2.51*x+.03))/(x*(2.43*x+.59)+.14),0.,1.);}
void main(){vec2 d=v-.5;float r=dot(d,d);vec3 c=texture2D(s,v).rgb;
if(k>.01){float w=smoothstep(.03,.4,r)*k*.016;for(int i=1;i<5;i++)c+=texture2D(s,v-d*w*float(i)).rgb;c*=.2;}
if(bo>.5)c+=texture2D(b1,v).rgb*.2+texture2D(b2,v).rgb*.2;
c*=1.0;c=mix(vec3(dot(c,vec3(.2126,.7152,.0722))),c,1.09);
float pk=max(c.r,max(c.g,c.b))+1e-4;vec3 hp=c/pk*aces(vec3(pk)).r;c=mix(aces(c),hp,.6);c=mix(c,c*c*(3.-2.*c),.22);
c*=mix(vec3(1.),vec3(1.03,.985,.95),smoothstep(.2,.9,c.r));
c*=1.-smoothstep(.16,.62,r)*.5;c=mix(c,c*vec3(1.2,.55,.45),near*smoothstep(.1,.5,r)*.6);
c=mix(c*12.92,1.055*pow(max(c,0.),vec3(1./2.4))-.055,step(.0031308,c));
c+=(fract(sin(dot(v*vec2(1913.,977.)+t,vec2(12.9898,78.233)))*43758.5453)-.5)*.012;gl_FragColor=vec4(c,1.);}`,
      );
    function targets() {
      [RTm, RTa, RTb, RTc, RTd].forEach((q) => q && q.dispose());
      const w = Math.max(2, Math.floor(W * pr)), h = Math.max(2, Math.floor(H * pr)),
        mk = (x, y, o) => new THREE.WebGLRenderTarget(Math.max(2, x | 0), Math.max(2, y | 0), Object.assign({ type: THREE.HalfFloatType, depthBuffer: false }, o));
      RTm = mk(w, h, { depthBuffer: true, samples: mob ? 2 : 4 });
      RTa = mk(w / 4, h / 4);
      RTb = mk(w / 4, h / 4);
      RTc = mk(w / 10, h / 10);
      RTd = mk(w / 10, h / 10);
    }
    const pass = (m, to) => {
      qm.material = m;
      renderer.setRenderTarget(to);
      renderer.render(qs, qc);
    };
    function draw(near) {
      renderer.info.reset();
      if (!post) return renderer.render(scene, camera);
      renderer.setRenderTarget(RTm);
      renderer.render(scene, camera);
      renderer.shadowMap.autoUpdate = false;
      if (bloomOn) {
        mB.uniforms.s.value = RTm.texture;
        mB.uniforms.p.value.set(1 / RTm.width, 1 / RTm.height);
        pass(mB, RTa);
        const bl = (src, tmp, n) => {
          for (let i = 0; i < n; i++) {
            mG.uniforms.s.value = src.texture;
            mG.uniforms.p.value.set((1 + i) / src.width, 0);
            pass(mG, tmp);
            mG.uniforms.s.value = tmp.texture;
            mG.uniforms.p.value.set(0, (1 + i) / src.height);
            pass(mG, src);
          }
        };
        bl(RTa, RTb, 1);
        mG.uniforms.s.value = RTa.texture;
        mG.uniforms.p.value.set(1 / RTa.width, 0);
        pass(mG, RTc);
        bl(RTc, RTd, 2);
      }
      const u = mC.uniforms;
      u.s.value = RTm.texture;
      u.b1.value = RTa.texture;
      u.b2.value = RTc.texture;
      u.bo.value = bloomOn;
      u.k.value = RM || mob ? 0 : kick;
      u.near.value = near;
      pass(mC, null);
      renderer.shadowMap.autoUpdate = true;
    }
    /* ---- الأحداث ---- */
    const bang = new THREE.PointLight(0xff8a3a, 0, 22, 1.6);
    scene.add(bang);
    function burst(k, i, o) {
      const p = PN3[i];
      if (k === "boom" && p) {
        shards(i, 1);
        bang.position.set(p.x, 1.2, p.z);
        bang.intensity = 420;
        wave(p.x, p.z, 0xffb45a, 4.6);
        wave(p.x, p.z, 0xfff2d8, 3.2, 1);
        for (let j = 0; j < (mob ? 40 : 90); j++) {
          const a = Math.random() * TAU,
            v = 3 + Math.random() * 9;
          spark(p.x, 0.2, p.z, Math.cos(a) * v, 2 + Math.random() * 10, Math.sin(a) * v, 0.5 + Math.random() * 0.8, 1, 0.55 + Math.random() * 0.3, 0.14);
        }
        for (let j = 0; j < (mob ? 14 : 30); j++) cloud(p.x + rnd(0.7), 0.3 + Math.random(), p.z + rnd(0.7), rnd(3.4), 1.2 + Math.random() * 3.4, rnd(3.4), 1 + Math.random(), 1.4 + Math.random() * 1.2, { a: 0.7, b: 0.45, h: j < 12 ? 1.7 : 0.25, g: 2.6 });
        if (!RM) shake = Math.max(shake, 1.15);
      } else if (k === "safe" && p) {
        p.vy -= 0.5;
        wave(p.x, p.z, 0x5dffa6, 2.1);
        for (let j = 0; j < 18; j++) spark(p.x + rnd(1), 0.1, p.z + rnd(1), rnd(0.7), 2 + Math.random() * 2.6, rnd(0.7), 0.5, 0.35, 1, 0.6);
      } else if (k === "land" && p) p.vy -= 1.5;
      else if (k === "win") {
        for (let j = 0; j < 80; j++) {
          const s = j % 2 ? 1 : -1;
          spark(s * 3.6, 4.3, END + 1.1, rnd(3) - s, 3 + Math.random() * 5, rnd(3), 0.9 + Math.random() * 0.6, 1, 0.8, 0.35);
        }
        wave(o.x, o.d, 0xffd970, 3);
      }
    }
    /* ---- الكاميرا: من فوق (زراعة/كشف) أو ورا اللاعب (عبور) ---- */
    let W = 0, H = 0, TC = -1, fz = 0, fxx = 0, lift = 0, roll = 0, mk0 = -1, topD = 30;
    const cp = new THREE.Vector3(), cq = new THREE.Quaternion(), tp = new THREE.Vector3(), tq = new THREE.Quaternion(), M4 = new THREE.Matrix4(), UP = new THREE.Vector3(), LK = new THREE.Vector3();
    const MID = END / 2;
    const topPose = (d) => {
      const wide = W > H;
      /* بالعرض: الجسر أفقي (البداية يسار). بالطول: البداية تحت */
      tp.set(wide ? -d * 0.16 : 0, d, wide ? MID : MID - d * 0.12);
      LK.set(0, 0, MID);
      UP.set(wide ? 1 : 0, 0, wide ? 0 : 1);
    };
    function resize() {
      const w = canvas.clientWidth || 300,
        h = canvas.clientHeight || 200,
        tc = canvas.closest(".is-touch") ? 1 : 0;
      if (w === W && h === H && tc === TC) return;
      W = w;
      H = h;
      TC = tc;
      renderer.setSize(w, h, false);
      if (post) targets();
      camera.aspect = w / h;
      camera.far = 170;
      camera.fov = w / h < 1 ? 58 : 50;
      camera.updateProjectionMatrix();
      const q = new THREE.Vector3(),
        wide = w > h,
        px = wide ? RX + 0.9 : RX + 0.3;
      for (topD = 12; topD < 60; topD += 0.3) {
        topPose(topD);
        camera.position.copy(tp);
        camera.up.copy(UP);
        camera.lookAt(LK);
        camera.updateMatrixWorld();
        let ok = 1;
        [[-px, -1], [px, -1], [-px, END + 1], [px, END + 1]].forEach(([x, z]) => {
          q.set(x, 0, z).project(camera);
          if (Math.abs(q.x) > 0.97 || q.y > (wide ? 0.72 : 0.8) || q.y < (wide ? -0.7 : -0.72)) ok = 0;
        });
        if (ok) break;
      }
      mk0 = -1;
    }
    /* مستويات الجودة: نبدأ من الأعلى وننزل خطوة خطوة لو ما لحق، ونرجع نطلع لو صار فيه مجال */
    const Q = { t: 0, n: 0, lv: 0, ok: 0 };
    const LV = mob
      ? [() => 0, () => setPr(1.2), () => setPr(1), () => (bloomOn = 0), () => setPr(0.8), () => shadows(0), flat, () => setPr(0.6)]
      : [() => 0, () => setPr(Math.min(pr, 1.35)), () => pl.forEach((l) => scene.remove(l)), () => setPr(1), () => (bloomOn = 0), () => setPr(0.8), () => shadows(0), flat, () => setPr(0.6)];
    function setPr(v) {
      if (v >= pr) return;
      pr = v;
      window.TFM_PRSET && window.TFM_PRSET(pr);
      renderer.setPixelRatio(pr);
      renderer.setSize(W, H, false);
      if (post) targets();
    }
    /* آخر حل: رسم مباشر بدون معالجة صورة */
    function flat() {
      post = 0;
      uL.value = 0;
      renderer.setRenderTarget(null);
      renderer.shadowMap.autoUpdate = true;
    }
    function shadows(v) {
      sun.castShadow = !!v;
      renderer.shadowMap.enabled = !!v;
    }
    /* البطء من كرت الشاشة فعلاً؟ (المتصفح أحيانًا يحد السرعة بنفسه، وقتها ما ننزل الجودة) */
    const px = new Uint8Array(4);
    function heavy() {
      const gl = renderer.getContext();
      gl.readPixels(0, 0, 1, 1, gl.RGBA, gl.UNSIGNED_BYTE, px);
      /* نعيد القياس لو طلع بطيء: مرة سريعة وحدة تكفي إنه قادر */
      for (let k = 0; k < 3; k++) {
        const a = performance.now();
        draw(0);
        gl.readPixels(0, 0, 1, 1, gl.RGBA, gl.UNSIGNED_BYTE, px);
        const c = performance.now() - a;
        if (c < 13) return false;
        if (c > 40) return true;
      }
      return true;
    }
    let warm = 0,
      blend = 1;
    const ray = new THREE.Raycaster(),
      PL = new THREE.Plane(new THREE.Vector3(0, 1, 0), 0),
      HT = new THREE.Vector3();
    /* أي لوح تحت الإصبع؟ */
    function pick(x, y) {
      const r = canvas.getBoundingClientRect();
      ray.setFromCamera({ x: ((x - r.left) / r.width) * 2 - 1, y: 1 - ((y - r.top) / r.height) * 2 }, camera);
      if (!ray.ray.intersectPlane(PL, HT)) return -1;
      let b = -1;
      PN3.forEach((p, k) => Math.abs(HT.x - p.x) < G.HW + 0.2 && Math.abs(HT.z - p.z) < G.HW + 0.35 && (b = k));
      return b;
    }
    function update(s) {
      const dt = s.dt,
        t = performance.now() / 1000;
      resize();
      uT.value = (uT.value + dt) % 1000;
      const F = s.foc || { d: 0, x: 0 },
        top = s.mode !== "run";
      fz += (F.d - fz) * (Math.abs(F.d - fz) > 9 ? 1 : 1 - Math.exp(-dt * 6));
      fxx += (F.x * 0.62 - fxx) * (1 - Math.exp(-dt * 5));
      lift += ((F.y || 0) * 0.2 - lift) * (1 - Math.exp(-dt * 7));
      const sz = top ? MID : fz + 3;
      sun.position.set(-7, 17, sz - 5);
      sun.target.position.set(0, 0, sz);
      rim.position.set(3, 6, sz + 16);
      rim.target.position.set(0, 0.8, sz);
      if (pl.length) {
        const fl = (i) => 15 + Math.sin(t * 11 + i * 2) * 2 + Math.sin(t * 23 + i) * 1.5,
          e = fz > END / 2;
        pl[0].position.set(-(PW / 2 - 0.9), 2.7, e ? END + 1 : -0.6);
        pl[1].position.set(PW / 2 - 0.9, 2.7, e ? END + 1 : -0.6);
        pl[0].intensity = fl(0);
        pl[1].intensity = fl(1);
        pl[2].position.set(0, 3.4, END + 3);
        pl[2].intensity = 12;
      }
      bang.intensity *= Math.exp(-dt * 7);
      if (bang.intensity < 0.05) bang.intensity = 0;
      /* الألواح: لون الحالة، واهتزاز نابض عند الهبوط */
      PN3.forEach((p, k) => {
        const s0 = s.pan[k] || 0,
          v = s0 !== 4;
        if (s0 !== p.s) (p.s = s0), (p.m.visible = p.l.visible = v);
        if (!v) return;
        const q = ST[s0] || ST[0],
          pu = s0 === 1 ? 0.7 + 0.3 * Math.sin(t * 4) : s0 === 2 ? 0.65 + 0.35 * Math.sin(t * 26) : 1,
          e = 1 - Math.exp(-dt * 10);
        p.e.lerp(TC1.setHex(q[0]).multiplyScalar(q[1] * pu), e);
        p.m.material.emissive.copy(p.e);
        p.c.lerp(TC1.copy(glowC(q[2], q[3])).multiplyScalar(pu * (post ? 1 : Math.min(1, 0.45 + q[3] * 0.25))), e);
        p.l.material.color.copy(p.c);
        p.vy += (-260 * p.y - 13 * p.vy) * dt;
        p.y += p.vy * dt;
        const j = s0 === 2 && !RM ? rnd(0.012) : 0;
        p.m.position.y = -0.06 + p.y + j;
        p.l.position.y = p.y + j;
      });
      minesG.forEach((g, i) => {
        const o = (s.mines || [])[i];
        g.visible = !!o && s.pan[o.k] !== 4;
        if (!g.visible) return;
        const p = PN3[o.k],
          n = top ? 1 : 0;
        g.position.set(p.x, top ? 0.62 : -0.5, p.z);
        g.userData.u = g.userData.k === o.k ? Math.min(1, (g.userData.u || 0) + dt * 4) : 0;
        g.userData.k = o.k;
        const u = g.userData.u;
        g.scale.setScalar((n ? 2.3 : 1) * (u < 1 ? 1 + Math.sin(u * Math.PI) * 0.35 - (1 - u) * 0.6 : 1));
        g.rotation.y = t * 0.6 + i;
        g.userData.l.material.color.copy(glowC(o.own ? 0xff3420 : 0xff8a2a, Math.sin(t * 6 + i) > 0 ? 3 : 0.6));
      });
      /* يراعات تطفو بالهوا */
      if (Math.random() < dt * (mob ? 4 : 10)) spark(rnd(9), rnd(3), sz + rnd(12), rnd(0.3), 4.6 + Math.random(), rnd(0.3), 1.1, 0.5, 0.85, 1);
      const ids = new Set();
      s.P.forEach((p) => (ids.add(p.id), drawP(p, dt, t)));
      ents.forEach((e, id) => {
        if (ids.has(id)) return;
        scene.remove(e.c.root, e.mk, e.sw.m);
        ents.delete(id);
      });
      if (ents.size && !warm) {
        warm = 1;
        renderer.setRenderTarget(post ? RTm : null);
        renderer.compile(scene, camera);
        renderer.setRenderTarget(null);
      }
      stepPuffs(dt);
      stepSparks(dt);
      stepShards(dt);
      waves.forEach((w) => {
        const u = w.userData;
        u.t += dt / (u.f ? 0.26 : 0.55);
        w.visible = u.t < 1;
        if (!w.visible) return;
        if (u.f) w.quaternion.copy(camera.quaternion);
        w.scale.setScalar((0.25 + (1 - Math.pow(1 - u.t, 2)) * 1.2) * u.k);
        w.material.opacity = Math.pow(1 - u.t, 1.6);
      });
      shake *= Math.exp(-dt * 5);
      /* موضع الكاميرا الهدف ثم انتقال سينمائي بين الوضعين */
      if (top) topPose(topD);
      else {
        const tall = W < H;
        tp.set(fxx, (tall ? 6.6 : 4.7) + lift, fz - (tall ? 7.4 : 6.6));
        LK.set(fxx * 0.8, 0.5 + lift * 0.6, fz + (tall ? 3.6 : 4.4));
        UP.set(0, 1, 0);
      }
      M4.lookAt(tp, LK, UP);
      tq.setFromRotationMatrix(M4);
      const md = top ? 1 : 0;
      if (mk0 < 0) (blend = 1), cp.copy(tp), cq.copy(tq);
      else if (mk0 !== md) blend = 0;
      mk0 = md;
      blend = Math.min(1, blend + dt / (RM ? 0.01 : 1.7));
      const k = blend >= 1 ? 1 : 1 - Math.exp(-dt * (1.6 + blend * blend * 16));
      cp.lerp(tp, k);
      cq.slerp(tq, k);
      const sx = (n3(t * 19, 1, 0) - 0.5) * shake,
        sy = (n3(t * 19, 9, 5) - 0.5) * shake;
      camera.position.set(cp.x + sx, cp.y + sy, cp.z);
      camera.quaternion.copy(cq);
      scene.userData.sky.position.copy(camera.position);
      if (scene.fog) (scene.fog.near = 26 + camera.position.y * 0.9), (scene.fog.far = 70 + camera.position.y);
      camera.updateMatrixWorld();
      draw(s.near || 0);
      /* نقيس بالوقت الفعلي: البطيء شوي ينزل درجة، والبطيء جدًا ينزل عدة درجات مرة وحدة */
      const nw = performance.now();
      if (!Q.at || nw - Q.pv > 3000) (Q.at = nw), (Q.n = 0);
      Q.pv = nw;
      Q.n++;
      const el = (nw - Q.at) / 1000;
      if (el > 1.2 && Q.n > 2) {
        const fps = (Q.n - 1) / el;
        Q.at = nw;
        Q.n = 1;
        if (fps >= 50 || document.hidden) Q.ok = 0;
        else if (Q.lv < LV.length - 1 && ++Q.ok > (fps < 38 ? 0 : 1) && heavy()) {
          Q.ok = 0;
          for (let k = fps < 8 ? 9 : fps < 16 ? 4 : fps < 26 ? 2 : 1; k-- && Q.lv < LV.length - 1; ) LV[++Q.lv]();
          draw(s.near || 0);
        }
      }
    }
    return {
      update,
      burst,
      renderer,
      scene,
      camera,
      pick,
      redraw: () => draw(0),
      quality: Q,
      dispose() {
        [RTm, RTa, RTb, RTc, RTd].forEach((q) => q && q.dispose());
        scene.environment && scene.environment.dispose();
        scene.traverse((o) => {
          o.geometry && o.geometry.dispose();
          [].concat(o.material || []).forEach((m) => (Object.values(m).forEach((v) => v && v.isTexture && v.dispose()), m.dispose()));
        });
        renderer.dispose();
        try {
          renderer.forceContextLoss();
        } catch (e) {}
      },
    };
  }
  window.GLASS3D = { create };
})();
