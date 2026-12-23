/* =====================================================================
   سباق النجاة — المشهد ثلاثي الأبعاد (Three.js)
   كاميرا أمامية تتراجع قدام اللاعبين، والصخرة الوحشية وراهم. رسم وبس، بدون أي حكم.
   · الخامات تتولد هنا (لون + تضاريس + خشونة) بدون ملفات تحميل.
   · الصورة تنرسم بمدى ضوئي عالي، ثم توهج ناعم وتدريج سينمائي (وعلى الأجهزة الضعيفة تنطفي لحالها).
   · المتكرر كله بأوامر رسم مجمّعة، ومستويات جودة تلقائية تحافظ على السلاسة.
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
    let pr = Math.min(window.devicePixelRatio || 1, mob ? 1.5 : 1.75),
      post = renderer.capabilities.isWebGL2 && renderer.extensions.has("EXT_color_buffer_float") ? 1 : 0;
    renderer.setPixelRatio(pr);
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.15;
    renderer.shadowMap.enabled = true;
    renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    renderer.info.autoReset = false;
    const scene = new THREE.Scene(),
      BG = new THREE.Color(0x140a12);
    scene.background = BG;
    scene.fog = new THREE.Fog(0x24100f, 18, 48);
    const camera = new THREE.PerspectiveCamera(40, 1, 0.3, 90);
    scene.add(new THREE.HemisphereLight(0xb4c4ff, 0x5a3426, 1.0));
    const sun = new THREE.DirectionalLight(0xfff0de, 2.9);
    sun.castShadow = true;
    sun.shadow.mapSize.set(mob ? 1024 : 2048, mob ? 1024 : 2048);
    Object.assign(sun.shadow.camera, { left: -7.5, right: 7.5, top: 11, bottom: -11, near: 2, far: 34 });
    sun.shadow.bias = -0.0005;
    sun.shadow.normalBias = 0.035;
    sun.shadow.radius = 3;
    scene.add(sun, sun.target);
    const rim = new THREE.DirectionalLight(0xff8a4a, 1.5);
    scene.add(rim, rim.target);
    /* أضواء حقيقية للمشاعل والصخرة (كمبيوتر بس) */
    const pl = [];
    if (!mob)
      [0xff8a34, 0xff8a34, 0xff4a12].forEach((c, i) => {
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
      q(0xff5a14, 1.3, 30, 9, 0, -13, 0);
      q(0xff7a30, 1.7, 14, 8, 0, 3, -17);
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
    /* ---- الأرض ---- */
    const Z0 = -30,
      Z1 = C.L + 34,
      TN = Math.ceil((Z1 - Z0) / C.T) * 4,
      sideM = std(0x6a5a60, { map: rockT.map, normalMap: rockT.normalMap, roughness: 0.95 }),
      topM = std(0xffffff, { ...slab, normalScale: new THREE.Vector2(1.15, 1.15), envMapIntensity: 0.75 });
    const tiles = inst(new THREE.BoxGeometry(C.LN, 0.5, C.T), [sideM, sideM, topM, sideM, sideM, sideM], TN);
    /* ---- الحفر ---- */
    const LAVA = `vec3 lava(vec2 p,float t){float a=fb(p*.9+vec2(t*.13,-t*.09)),b=fb(p*2.1-vec2(t*.1,-t*.07)+a*2.6),r=fb(p*5.+b*2.);float k=smoothstep(.44,.72,b*.8+r*.25);vec3 c=mix(vec3(.10,.018,.01),vec3(.93,.2,.02),k);c=mix(c,vec3(1.,.62,.12),smoothstep(.7,.86,b*.8+r*.25));return mix(c,vec3(1.,.93,.6),smoothstep(.8,.93,b*.8+r*.25));}`;
    const pits = inst(
      new THREE.BoxGeometry(C.LN - 0.03, 1.7, C.T - 0.03),
      new THREE.ShaderMaterial({
        side: THREE.BackSide,
        toneMapped: false,
        uniforms: { t: uT, uL },
        vertexShader: "varying vec3 v,w;void main(){v=position;vec4 q=instanceMatrix*vec4(position,1.);w=q.xyz;gl_Position=projectionMatrix*modelViewMatrix*q;}",
        fragmentShader: `uniform float t,uL;varying vec3 v,w;${NOISE}${LAVA}void main(){if(v.y>.84)discard;vec3 c;float a=1.;if(v.y<-.84)c=lava(w.xz*1.5,t);
else{float h=(v.y+.85)/1.7;vec2 q=vec2(abs(v.x)>abs(v.z)*.99?w.z:w.x,w.y);float n=fb(q*vec2(3.,3.5)),m=fb(q*9.);float fl=.8+.2*sin(t*2.3+w.x*2.+w.z);c=vec3(.2,.13,.12)*(n*.9+m*.5);c+=mix(vec3(1.,.36,.05),vec3(.55,.11,.02),pow(h,.6))*(.35+n*.8)*(1.08-h*.72)*fl;}${OUT(2.3)}}`,
      }),
      70,
      { nr: 1 },
    );
    /* حافة الحفرة: حجر محروق متوهج (مو خط مرسوم) */
    const edges = inst(
      new THREE.PlaneGeometry(C.LN + 0.5, C.T + 0.5).rotateX(-Math.PI / 2),
      new THREE.ShaderMaterial({
        transparent: true,
        depthWrite: false,
        blending: THREE.AdditiveBlending,
        uniforms: { t: uT, uL },
        vertexShader: "varying vec3 v,w;void main(){v=position;vec4 q=instanceMatrix*vec4(position,1.);w=q.xyz;gl_Position=projectionMatrix*modelViewMatrix*q;}",
        fragmentShader: `uniform float t,uL;varying vec3 v,w;${NOISE}void main(){vec2 q=abs(v.xz)-vec2(${(C.LN / 2).toFixed(2)},${(C.T / 2).toFixed(2)});float d=max(q.x,q.y);if(d<-.01)discard;float n=fb(w.xz*5.),k=exp(-max(d,0.)*(9.+n*12.))*(.75+n*.6)*(.88+.12*sin(t*3.+w.x));float a=1.;vec3 c=vec3(1.,.42,.08)*k;${OUT(2.2)}}`,
      }),
      70,
      { nr: 1 },
    );
    edges.renderOrder = 1;
    /* ---- الجدران والأبراج ---- */
    {
      const WX = C.HW + 0.42,
        n = Math.ceil((Z1 - Z0) / 4),
        r = rng(3);
      const w = inst(bevel(0.62, 1.02, 3.98, 0.05), wallM, n * 2, { c: 1 }),
        cap = inst(bevel(0.86, 0.17, 1.96, 0.045), rockM, n * 4),
        po = inst(bevel(1.08, 2.1, 1.08, 0.07), wallM, n, { c: 1 }),
        pc = inst(bevel(1.3, 0.16, 1.3, 0.05), rockM, n),
        bowl = inst(new THREE.CylinderGeometry(0.46, 0.27, 0.3, 20), bronze, n),
        band = inst(bevel(1.14, 0.1, 1.14, 0.03), bronze, n),
        low = inst(bevel(0.7, 4, 4, 0.05), rockM, n * 2, { nr: 1 });
      for (let i = 0; i < n; i++)
        [-1, 1].forEach((s, k) => {
          const z = Z0 + i * 4 + 2,
            j = i * 2 + k;
          at(w, j, s * WX, 0.5, z);
          [-1, 1].forEach((e, f) => at(cap, j * 2 + f, s * WX + (r() - 0.5) * 0.05, 1.07 + r() * 0.02, z + e, 0, (r() - 0.5) * 0.05, (r() - 0.5) * 0.03));
          at(low, j, s * WX, -2.05, z);
          if (i % 2 === 0) {
            const q = i + k;
            at(po, q, s * WX, 1.02, z);
            at(pc, q, s * WX, 2.12, z);
            at(band, q, s * WX, 1.62, z);
            at(bowl, q, s * WX, 2.34, z);
          }
        });
      w.count = low.count = n * 2;
      cap.count = n * 4;
      po.count = pc.count = bowl.count = band.count = n - (n % 2);
    }
    const torch = [];
    for (let i = 0; i < 10; i++) torch.push(flame((i % 2 ? 1 : -1) * (C.HW + 0.42), 2.42, 0, 1.25));
    /* أعمدة حجر ورايات قماش تتموج */
    const banT = crown(1),
      ban = [];
    const cloth = new THREE.PlaneGeometry(1.7, 3.2, 8, 14),
      clothM = std(0xffffff, { map: banT, roughness: 0.92, side: THREE.DoubleSide, envMapIntensity: 0.3 });
    clothM.onBeforeCompile = (s) => {
      s.uniforms.t = uT;
      s.vertexShader = "uniform float t;\n" + s.vertexShader.replace("#include <begin_vertex>", "vec3 transformed=position;float ku=(1.6-position.y)/3.2;transformed.z+=sin(position.x*2.2+position.y*1.7+t*2.1)*.13*ku+sin(position.y*3.1-t*2.9)*.05*ku;");
    };
    for (let i = 0; i < 6; i++) {
      const s = i % 2 ? 1 : -1,
        g = new THREE.Group();
      add(new THREE.CylinderGeometry(0.85, 1.05, 12, 14, 6), rockM, 0, 1.6, 0, { p: g, ns: 1 });
      add(new THREE.TorusGeometry(0.95, 0.12, 8, 24), bronze, 0, 5.6, 0, { p: g, ns: 1 }).rotation.x = Math.PI / 2;
      add(new THREE.CylinderGeometry(0.05, 0.05, 2.1, 8), bronze, 0, 5.45, 1.05, { p: g, ns: 1 }).rotation.z = Math.PI / 2;
      add(cloth, clothM, 0, 3.8, 1.05, { p: g, ns: 1 });
      g.position.x = s * (C.HW + 3.6);
      g.rotation.y = -s * 0.35;
      scene.add(g);
      ban.push(g);
    }
    /* نهر الحمم على الجنبين وصخور طالعة منه */
    const lavaM = new THREE.Mesh(
      new THREE.PlaneGeometry(80, 96),
      new THREE.ShaderMaterial({
        uniforms: { t: uT, uL, cz: { value: 0 } },
        vertexShader: "varying vec3 w;void main(){vec4 q=modelMatrix*vec4(position,1.);w=q.xyz;gl_Position=projectionMatrix*viewMatrix*q;}",
        fragmentShader: `uniform float t,uL,cz;varying vec3 w;${NOISE}${LAVA}void main(){vec3 c=lava(w.xz*.33,t*.55);float d=length(vec2(w.x,(cz-w.z)*.8));c*=vec3(.8,.62,.66);c=mix(c,vec3(.13,.055,.065),smoothstep(7.,26.,d)*.96);float a=1.;${OUT(1.0)}}`,
      }),
    );
    lavaM.rotation.x = -Math.PI / 2;
    lavaM.position.y = -3.5;
    scene.add(lavaM);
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
          uv.push(Math.abs(Math.atan2(A.x, A.z)) / TAU * 4, Math.asin(cl(A.y, -1, 1)) * 0.75);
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
    {
      const r = rng(17),
        n = mob ? 60 : 110;
      const sp = inst(orb(5, (x, y, z) => [0.72 + f3(x * 2 + 5, y * 2, z * 2, 4) * 0.62, 0]), rockM, n, { nr: 1 });
      for (let i = 0; i < n; i++) {
        const s = i % 2 ? 1 : -1,
          k = 0.6 + r() * 1.15;
        at(sp, i, s * (C.HW + 3.6 + r() * 15), -3.6 + r() * 0.8, Z0 + ((i + r()) / n) * (Z1 - Z0), r() * 0.5, r() * 6, r() * 0.5, k, k * (0.9 + r() * 1.3), k);
      }
      sp.count = n;
    }
    /* ---- العوائق ---- */
    const vM = std(0xffffff, { vertexColors: true, map: rockT.map, normalMap: rockT.normalMap, roughness: 0.85, normalScale: new THREE.Vector2(0.9, 0.9) }),
      vS = std(0xffffff, { vertexColors: true, roughness: 0.36, metalness: 0.9, envMapIntensity: 1.6, normalMap: rockT.normalMap, normalScale: new THREE.Vector2(0.35, 0.35) });
    const W0 = C.LN - 0.14,
      BH = C.BH,
      BZ = C.BD * 2;
    /* الصندوق: كتلة حجر بأطواق معدن ومسامير */
    const cr = [[bevel(W0 - 0.06, BH - 0.02, BZ - 0.06, 0.06), 0xd8c8c4, mt(0, BH / 2, 0)]],
      cm = [];
    [-1, 1].forEach((s) => {
      cm.push([bevel(0.17, BH + 0.02, BZ + 0.02, 0.02), 0x8d8790, mt(s * (W0 / 2 - 0.26), BH / 2, 0)]);
      [0.2, 0.5, 0.8].forEach((k) => cm.push([new THREE.SphereGeometry(0.045, 8, 6), 0xd8a050, mt(s * (W0 / 2 - 0.26), BH * k, BZ / 2 + 0.02)]));
    });
    cm.push([bevel(W0 + 0.02, 0.12, BZ + 0.03, 0.02), 0x8d8790, mt(0, BH - 0.1, 0)], [bevel(W0 + 0.02, 0.12, BZ + 0.03, 0.02), 0x8d8790, mt(0, 0.1, 0)]);
    const boxes = inst(merge(cr), vM, 40, { c: 1 }),
      boxesM = inst(merge(cm), vS, 40, { c: 1 });
    const roller = (w) => {
      const L = [[new THREE.CylinderGeometry(0.29, 0.29, w - 0.36, 24), 0x77727c, mt(0, 0, 0, 0, 0, Math.PI / 2)]];
      [-1, 1].forEach((s) => {
        L.push([new THREE.CylinderGeometry(0.41, 0.41, 0.13, 28), 0xb08040, mt(s * (w / 2 - 0.13), 0, 0, 0, 0, Math.PI / 2)]);
        L.push([new THREE.CylinderGeometry(0.33, 0.33, 0.08, 28), 0x55505a, mt(s * (w / 2 - 0.23), 0, 0, 0, 0, Math.PI / 2)]);
        L.push([new THREE.CylinderGeometry(0.09, 0.15, 0.18, 14), 0xc89048, mt(s * (w / 2 + 0.01), 0, 0, 0, 0, Math.PI / 2)]);
      });
      const n = Math.round((w - 0.5) / 0.3);
      for (let i = 0; i <= n; i++)
        for (let k = 0; k < 4; k++) {
          const a = (k / 4) * TAU + (i % 2) * (TAU / 8),
            x = -(w - 0.62) / 2 + (i / n) * (w - 0.62);
          L.push([new THREE.ConeGeometry(0.058, 0.26, 10), 0xeae4ea, mt(x, Math.cos(a) * 0.39, Math.sin(a) * 0.39, a)]);
          L.push([new THREE.CylinderGeometry(0.075, 0.085, 0.05, 10), 0x9a7038, mt(x, Math.cos(a) * 0.29, Math.sin(a) * 0.29, a)]);
        }
      return merge(L);
    };
    const rol = { 1: inst(roller(C.LN - 0.1), vS, 40, { c: 1 }), 2: inst(roller(C.LN * 2 - 0.1), vS, 40, { c: 1 }) };
    /* منصة التسريع: إطار معدن وطاقة تجري لقدام */
    const pads = inst(
        new THREE.PlaneGeometry(C.LN - 0.42, 1.68).rotateX(-Math.PI / 2),
        new THREE.ShaderMaterial({
          toneMapped: false,
          uniforms: { t: uT, uL },
          vertexShader: "varying vec2 v;void main(){v=uv;gl_Position=projectionMatrix*modelViewMatrix*instanceMatrix*vec4(position,1.);}",
          fragmentShader: `uniform float t,uL;varying vec2 v;${NOISE}void main(){float k=fract((v.y+t*1.25)*2.4-abs(v.x-.5)*1.7);float n=fb(vec2(v.x*7.,v.y*7.+t*3.));float q=smoothstep(0.,.12,k)*(1.-smoothstep(.34,.56,k))*smoothstep(.5,.4,abs(v.x-.5));vec3 c=vec3(.1,.055,.03)*(.6+n);c+=vec3(1.,.64,.1)*q*(.65+n*.7);c+=vec3(1.,.9,.55)*smoothstep(.75,1.,q*(n+.35))*.6;float a=1.;${OUT(1.25)}}`,
        }),
        24,
        { nr: 1 },
      ),
      padF = inst(merge([[-1, 0, 0.11, 1.9], [1, 0, 0.11, 1.9], [0, -1, C.LN - 0.3, 0.11], [0, 1, C.LN - 0.3, 0.11]].map(([a, d, w, l]) => [bevel(w, 0.08, l, 0.02), 0xc48a40, mt((a * (C.LN - 0.32)) / 2, 0.03, d * 0.9)])), vS, 24);
    /* ---- خط النهاية ---- */
    {
      const c = document.createElement("canvas");
      c.width = 256;
      c.height = 64;
      const x = c.getContext("2d");
      for (let i = 0; i < 16; i++) for (let j = 0; j < 4; j++) (x.fillStyle = (i + j) % 2 ? "#15101a" : "#f4eef2"), x.fillRect(i * 16, j * 16, 16, 16);
      const t = new THREE.CanvasTexture(c);
      t.colorSpace = THREE.SRGBColorSpace;
      t.magFilter = THREE.NearestFilter;
      const f = add(new THREE.PlaneGeometry(C.HW * 2, 2), std(0xffffff, { map: t, roughness: 0.45, normalMap: slab.normalMap, normalScale: new THREE.Vector2(0.5, 0.5) }), 0, 0.012, C.L + 1, { ns: 1 });
      f.rotation.x = -Math.PI / 2;
      const g = new THREE.Group();
      g.position.z = C.L + 1;
      scene.add(g);
      [-1, 1].forEach((s) => {
        add(new THREE.BoxGeometry(0.5, 5, 0.5), bronze, s * (C.HW + 0.42), 2.5, 0, { p: g });
        add(new THREE.BoxGeometry(0.9, 0.3, 0.9), ember, s * (C.HW + 0.42), 5.1, 0, { p: g, ns: 1 });
      });
      const b = document.createElement("canvas");
      b.width = 1024;
      b.height = 128;
      const y = b.getContext("2d");
      y.fillStyle = "#8a1218";
      y.fillRect(0, 0, 1024, 128);
      for (let i = 0; i < 64; i++) for (let j = 0; j < 2; j++) (y.fillStyle = (i + j) % 2 ? "#15101a" : "#f4eef2"), y.fillRect(i * 16, j * 16, 16, 16), y.fillRect(i * 16, 96 + j * 16, 16, 16);
      y.font = "900 62px Tajawal, sans-serif";
      y.textAlign = "center";
      y.textBaseline = "middle";
      y.fillStyle = "#ffd23c";
      y.fillText("النهاية", 512, 66);
      const bt = new THREE.CanvasTexture(b);
      bt.colorSpace = THREE.SRGBColorSpace;
      const bm = std(0xffffff, { map: bt, roughness: 0.8, emissive: 0xffffff, emissiveMap: bt, emissiveIntensity: 0.35 });
      add(new THREE.PlaneGeometry(C.HW * 2 + 0.6, 1.1), bm, 0, 4.5, 0.05, { p: g, ns: 1 });
      add(new THREE.PlaneGeometry(C.HW * 2 + 0.6, 1.1), bm, 0, 4.5, -0.05, { p: g, ns: 1 }).rotation.y = Math.PI;
    }

    /* ---- الصخرة الوحشية: بازلت متشقق من جواه حمم ---- */
    const RR = 2.75,
      bold = new THREE.Group(),
      spin = new THREE.Group(),
      face = new THREE.Group();
    const uHot = { value: 1 };
    {
      /* خلايا فورونوي على الكرة: حدودها هي الشقوق */
      const r = rng(23),
        S = Array.from({ length: 30 }, () => {
          const z = r() * 2 - 1, a = r() * TAU, q = Math.sqrt(1 - z * z);
          return [q * Math.cos(a), q * Math.sin(a), z, r()];
        });
      const g = orb(mob ? 26 : 42, (x, y, z) => {
        const wx = x + (f3(x * 3 + 9, y * 3, z * 3, 3) - 0.5) * 0.42, wy = y + (f3(x * 3, y * 3 + 7, z * 3, 3) - 0.5) * 0.42, wz = z + (f3(x * 3, y * 3, z * 3 + 5, 3) - 0.5) * 0.42;
        let a = 9, b = 9, h = 0;
        for (const s of S) {
          const d = Math.hypot(wx - s[0], wy - s[1], wz - s[2]);
          if (d < a) (b = a), (a = d), (h = s[3]);
          else if (d < b) b = d;
        }
        const c = sm(0.05, 0.0, b - a) * sm(0.42, 0.66, f3(x * 1.7 + 2, y * 1.7, z * 1.7, 2) + 0.06);
        return [0.93 + h * 0.055 + (f3(x * 4, y * 4, z * 4, 5) - 0.5) * 0.15 + (Math.abs(f3(x * 7 + 3, y * 7, z * 7, 3) - 0.5) - 0.12) * 0.09 - c * 0.075, c];
      });
      const M = std(0xb4aeb8, { map: rockT.map, normalMap: rockT.normalMap, roughness: 0.9, normalScale: new THREE.Vector2(1.7, 1.7), envMapIntensity: 0.5 });
      M.onBeforeCompile = (s) => {
        s.uniforms.t = uT;
        s.uniforms.uHot = uHot;
        s.uniforms.uL = uL;
        s.vertexShader = "attribute float aH;varying float vH;varying vec3 vO;\n" + s.vertexShader.replace("#include <begin_vertex>", "#include <begin_vertex>\nvH=aH;vO=position;");
        s.fragmentShader = `uniform float t,uHot,uL;varying float vH;varying vec3 vO;${NOISE}\n` + s.fragmentShader.replace("#include <emissivemap_fragment>", "float hn=fb(vO.xy*4.+vO.z*3.+t*.4);float hk=pow(clamp(vH,0.,1.),1.6)*(.55+hn*.9)*uHot;totalEmissiveRadiance+=mix(vec3(1.,.12,.01),vec3(1.,.55,.12),smoothstep(.35,.95,hk))*hk*mix(1.,2.6,uL);diffuseColor.rgb*=1.-vH*.75;");
      };
      const m = new THREE.Mesh(g, M);
      m.scale.setScalar(RR);
      m.castShadow = true;
      m.receiveShadow = true;
      spin.add(m);
      /* الوجه: عيون غايرة متوهجة، حواجب صخر، وفم أنياب */
      const eyeM = new THREE.ShaderMaterial({
        transparent: true,
        depthWrite: false,
        side: THREE.DoubleSide,
        uniforms: { t: uT, uL },
        vertexShader: "varying vec2 v;void main(){v=position.xy;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}",
        fragmentShader: `uniform float t,uL;varying vec2 v;${NOISE}void main(){float n=fb(v*3.4+vec2(0.,-t*1.2));float d=length(v*vec2(1.05,1.9)-vec2(0.,-.08));vec3 c=mix(vec3(1.,.9,.55),vec3(1.,.38,.04),smoothstep(.05,.62,d+n*.16));float sl=smoothstep(.1,.055,abs(v.x+(n-.5)*.03))*smoothstep(.36,.18,abs(v.y+.06));c=mix(c,vec3(.16,.02,.0),sl);float a=1.;${OUT(2.2)}}`,
      });
      const shp = (P) => {
        const s = new THREE.Shape();
        s.moveTo(P[0][0], P[0][1]);
        for (let i = 1; i < P.length; i++) s.quadraticCurveTo(P[i][2], P[i][3], P[i][0], P[i][1]);
        return new THREE.ShapeGeometry(s, 14);
      };
      const stick = (geo, mm, x, y, k, o) => {
        const e = new THREE.Mesh(geo, mm),
          z = Math.sqrt(Math.max(0, 1 - x * x - y * y));
        e.position.set(x * RR * k, y * RR * k, z * RR * k);
        e.lookAt(e.position.clone().multiplyScalar(2));
        if (o) e.castShadow = true;
        face.add(e);
        return e;
      };
      const hole = new THREE.MeshBasicMaterial({ color: 0x050203, transparent: true, opacity: 0.9, side: THREE.DoubleSide, depthWrite: false });
      const lump = orb(7, (x, y, z) => [0.8 + f3(x * 2.4 + 4, y * 2.4, z * 2.4, 4) * 0.45, 0]),
        BM = M.clone();
      BM.onBeforeCompile = () => {};
      [-1, 1].forEach((s) => {
        const E = (k) => shp([[-0.6 * k * s, 0.3 * k], [0.56 * k * s, -0.2 * k, 0.02 * s, 0.2 * k], [0.3 * k * s, -0.44 * k, 0.56 * k * s, -0.38 * k], [-0.6 * k * s, 0.3 * k, -0.42 * k * s, -0.4 * k]]);
        stick(E(1.25), hole, -s * 0.36, 0.15, 1.045).renderOrder = 1;
        stick(E(0.78), eyeM, -s * 0.36, 0.14, 1.065).renderOrder = 2;
        const b1 = stick(lump, BM, -s * 0.37, 0.36, 1.0, 1);
        b1.scale.set(1.0, 0.34, 0.6);
        b1.rotateZ(s * -0.36);
      });
      /* الفم */
      const up = [], dn = [];
      for (let i = 0; i <= 26; i++) {
        const u = i / 26, x = -1.12 + u * 2.24, a = 1 - Math.pow(Math.abs(u - 0.5) * 2, 2);
        up.push([x, a * 0.34 - 0.2]);
        dn.push([x, a * -0.16 - 0.2]);
      }
      const ms = new THREE.Shape();
      up.concat(dn.reverse()).forEach(([x, y], i) => (i ? ms.lineTo(x, y) : ms.moveTo(x, y)));
      const mg = new THREE.ShapeGeometry(ms);
      stick(mg, hole, 0, -0.27, 1.05).scale.set(1.1, 1.18, 1);
      const mo = stick(mg, eyeM.clone(), 0, -0.27, 1.06);
      mo.material.uniforms = { t: uT, uL };
      mo.material.fragmentShader = `uniform float t,uL;varying vec2 v;${NOISE}void main(){float n=fb(v*vec2(3.,5.)+vec2(0.,-t*1.6));vec3 c=mix(vec3(.12,.012,.0),vec3(.85,.26,.03),smoothstep(.42,.8,n)*smoothstep(.35,-.35,v.y+.1));float a=1.;${OUT(1.6)}}`;
      mo.renderOrder = 1;
      for (let i = 0; i < 7; i++) {
        const x = -0.84 + i * 0.28, a = 1 - Math.pow(x / 1.12, 2);
        const T = (y, f, l) => {
          const e = new THREE.Mesh(new THREE.ConeGeometry(0.105, l, 7), BM);
          e.position.set(x + (f > 0 ? 0.13 : 0), y, 0.05);
          e.rotation.z = f > 0 ? Math.PI : 0;
          mo.add(e);
        };
        T(a * 0.34 - 0.2 - 0.08, 1, 0.3 + (i % 2) * 0.1);
        if (i < 6) T(a * -0.16 - 0.2 + 0.05, -1, 0.24 + ((i + 1) % 2) * 0.09);
      }
      face.rotation.x = -0.3;
      bold.add(spin, face);
      scene.add(bold);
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
    /* ---- إشارات الخطر الجاي: أيقونة على كل حارة عند طرف الشاشة ---- */
    const icon = (k) => {
      const c = document.createElement("canvas");
      c.width = c.height = 128;
      const x = c.getContext("2d");
      const F = { jump: "#ff7a18", dodge: "#8f7f98", boost: "#ffc21a" }[k];
      x.fillStyle = "rgba(12,6,10,.66)";
      x.beginPath();
      x.roundRect(8, 8, 112, 112, 30);
      x.fill();
      x.lineWidth = 9;
      x.strokeStyle = F;
      x.stroke();
      x.fillStyle = k === "dodge" ? "#fff" : F;
      x.strokeStyle = "#fff";
      x.lineCap = "round";
      x.lineWidth = 15;
      if (k === "jump") {
        x.beginPath();
        [[64, 26], [98, 64], [78, 64], [78, 100], [50, 100], [50, 64], [30, 64]].forEach((p) => x.lineTo(...p));
        x.fill();
      } else if (k === "dodge") {
        x.beginPath();
        x.moveTo(42, 42);
        x.lineTo(86, 86);
        x.moveTo(86, 42);
        x.lineTo(42, 86);
        x.stroke();
      } else {
        x.beginPath();
        [[72, 20], [36, 72], [60, 72], [54, 108], [92, 54], [68, 54]].forEach((p) => x.lineTo(...p));
        x.fill();
      }
      const t = new THREE.CanvasTexture(c);
      t.colorSpace = THREE.SRGBColorSpace;
      return new THREE.SpriteMaterial({ map: t, depthTest: false, depthWrite: false, toneMapped: false, transparent: true, fog: false });
    };
    const IM = { jump: icon("jump"), dodge: icon("dodge"), boost: icon("boost") };
    const hints = Array.from({ length: 4 }, () => {
      const s = new THREE.Sprite(IM.jump);
      s.renderOrder = 12;
      s.visible = false;
      scene.add(s);
      return s;
    });

    /* ---- الشخصيات ---- */
    const CS = 1.8,
      JK = 1.18, /* القفزة تنرسم أعلى شوي عشان تبان */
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
      const c = CH.build(THREE, { col: p.col, ring: p.col, rr: 0.34, boxing: 0 });
      /* لمعة طلاء خفيفة وانعكاسات بدل اللون المسطح */
      const bm = new THREE.MeshPhysicalMaterial({ color: c.mats.body.color.clone().multiplyScalar(0.92), roughness: 0.46, clearcoat: mob ? 0 : 0.55, clearcoatRoughness: 0.35, envMapIntensity: 0.7, emissive: c.mats.body.color.clone().multiplyScalar(0.07) }),
        wm = new THREE.MeshStandardMaterial({ color: 0xe9e1d8, roughness: 0.62, envMapIntensity: 0.9 }),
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
      e = { c, mk, sw: swoosh(p.col), x: p.x, d: p.d, vx: 0, h: 0, dk: 0, sq: 0, sqv: 0, py: 0, lead: 1, bank: 0, st: 0, hs: 1 };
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
    const PA = [[0, [0.3, 0.35, -1.4, 1]], [0.09, [1.7, 0.75, -2.1, 0.9]], [0.15, [-1.6, 0.02, 0, 2.75]], [0.42, [-1.55, 0.02, -0.02, 2.55]], [0.7, [-0.3, 0.3, -1.3, 1]]],
      PT = [[0, [0, 0, 0]], [0.09, [-0.28, -1.35, 0]], [0.15, [0.5, 0.75, 0]], [0.42, [0.44, 0.62, 0]], [0.7, [0, 0, 0]]];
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
          if (p.why === "rock" && k < 1) for (let i = 0; i < 12; i++) cloud(p.x + rnd(0.7), 0.3, p.d + rnd(0.5), rnd(3), 0.7 + Math.random() * 1.4, 1 + Math.random() * 3, 0.9, 1.1, { a: 0.6 });
        }
        e.mk.visible = c.ring.visible = c.disc.visible = e.sw.m.visible = false;
        if (p.why === "rock") {
          const s = Math.max(0.05, 1 - k * 9);
          c.root.visible = k < 1.4;
          c.root.position.set(p.x, 0.02, p.d);
          c.root.scale.set(CS * (1 + (1 - s) * 0.4), CS * s, CS * (1 + (1 - s) * 0.4));
          c.root.rotation.set(0, e.h, 0);
          CH.drive(THREE, c, { v: 0, air: 0, vy: 0, hit: 1 }, dt);
        } else {
          /* يفقد توازنه، يدينه تلوّح، ويغوص */
          const y = -0.5 * 15 * k * k;
          c.root.visible = y > -2.4;
          c.root.position.set(p.x, y, p.d + Math.min(0.55, k * 1.7));
          c.root.scale.setScalar(CS);
          c.root.rotation.set(k * 1.5, e.h, e.fz * k * 1.6);
          const w = t * 17;
          CH.drive(THREE, c, { v: 0, air: 1, vy: -3, ov: { A: [[-2.4 + Math.sin(w) * 0.9, 0.7, -0.4, 1.05], [-2.4 + Math.cos(w * 1.1) * 0.9, 0.7, -0.4, 1.05]], L: [[-0.9 + Math.sin(w * 0.8) * 0.5, 1.0, 0.3], [-0.2 - Math.sin(w * 0.8) * 0.5, 0.8, 0.4]], T: [0.2, 0, 0] } }, dt);
          if (y < -1 && !e.sp && k < 1.2) {
            e.sp = 1;
            for (let i = 0; i < (mob ? 22 : 46); i++) spark(p.x + rnd(0.5), -1.1, p.d + 0.3 + rnd(0.4), rnd(2), 4 + Math.random() * 5, rnd(2), 0.6 + Math.random() * 0.6, 1, 0.42 + Math.random() * 0.3, 0.08);
            for (let i = 0; i < 6; i++) cloud(p.x + rnd(0.4), -0.5, p.d + 0.3, rnd(0.6), 1.6 + Math.random(), 0, 0.9, 1.1, { a: 0.5, b: 0.5, h: 0.9 });
          }
        }
        return;
      }
      if (e.dk) {
        e.dk = 0;
        c.root.visible = true;
        e.d = p.d;
        e.x = p.x;
      }
      if (p.d < e.d - 5) (e.d = p.d), (e.x = p.x);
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
        run = p.v > 0.6,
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
      const pn = p.pn >= 0 && p.pn < 0.76 ? p.pn : -1,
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
        const f = sm(0.05, 0.14, pn) * sm(0.74, 0.44, pn);
        const bt = ov.T || [0, 0, 0];
        ov.T = [bt[0] + T[0], bt[1] + T[1] * (sd ? 1 : -1) * 0.7 + tw * f, bt[2] - (sd ? 1 : -1) * 0.12 * f];
        ov.h = (ov.h || 0) - 0.03 * f;
        ov.K = 2600;
        ov.C = 84;
      }
      const tgH = run ? Math.atan2(e.vx * 0.75, Math.max(2, p.v)) : 0;
      e.h += (tgH - e.h) * (1 - Math.exp(-dt * 11));
      e.bank += (cl(e.vx * -0.052, -0.24, 0.24) - e.bank) * (1 - Math.exp(-dt * 9));
      const wj = p.win ? Math.abs(Math.sin(t * 5.4)) * 0.5 : 0,
        lun = pn >= 0 ? sm(0.08, 0.16, pn) * sm(0.72, 0.42, pn) * 0.45 : 0,
        hx = hit ? e.hs * Math.sin(Math.min(1, p.ht / 0.55) * Math.PI) * 0.5 : 0;
      c.root.position.set(e.x + hx + (pn >= 0 ? Math.sin(tw) * lun : 0), y + wj, e.d + lun * Math.cos(tw));
      c.root.rotation.set((p.bst ? 0.13 : 0.035) * (run ? 1 : 0), e.h, e.bank, "YXZ");
      c.root.scale.set(CS * (1 + e.sq * 0.55), CS * (1 - e.sq), CS * (1 + e.sq * 0.55));
      CH.drive(THREE, c, { v: Math.min(p.bst ? 3.1 : 2.55, p.v / CS), air, vy: vy / CS, hit: hit ? 0.35 * (1 - p.ht / 0.75) : 0, win: p.win || (p.fin && p.v < 1) ? 1 : 0, look: pn >= 0 ? tw * 0.4 : hit ? e.hs * 0.5 : cl(e.vx * 0.09, -0.35, 0.35), ov }, dt);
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
    /* ---- بناء المسار ---- */
    let sd = -1,
      OB = [],
      rowsD = [];
    function build(seed) {
      sd = seed;
      OB = seed ? SIM.course(seed) : [];
      rowsD = [...new Set(OB.map((o) => o.d))];
      const pit = new Set(OB.filter((o) => o.k === "pit").map((o) => o.d + "|" + o.l)),
        r = rng((seed % 9973) + 7);
      let n = 0, a = 0, b = 0, q = 0;
      for (let z = Z0; z < Z1; z += C.T)
        for (let l = 0; l < 4; l++) {
          if (pit.has(z + "|" + l)) continue;
          /* كل بلاطة ملفوفة ومايلة شعرة: ما يبان التكرار */
          at(tiles, n, SIM.lx(l), -0.25 - r() * 0.022, z, (r() - 0.5) * 0.007, (Math.floor(r() * 4) * Math.PI) / 2, (r() - 0.5) * 0.007);
          tiles.setColorAt(n++, col.setScalar(0.82 + r() * 0.36));
        }
      tiles.count = n;
      OB.forEach((o) => {
        if (o.k === "pit") at(pits, a, o.x, -0.86, o.d), at(edges, a++, o.x, 0.012, o.d);
        else if (o.k === "box") at(boxes, b, o.x, 0, o.d, 0, (r() - 0.5) * 0.06), boxesM.setMatrixAt(b++, O3.matrix);
        else if (o.k === "pad") at(pads, q, o.x, 0.05, o.d), at(padF, q++, o.x, 0, o.d);
      });
      pits.count = edges.count = a;
      boxes.count = boxesM.count = b;
      pads.count = padF.count = q;
      [tiles, pits, edges, boxes, boxesM, pads, padF].forEach((m) => (m.instanceMatrix.needsUpdate = true));
      if (tiles.instanceColor) tiles.instanceColor.needsUpdate = true;
      const R = OB.filter((o) => o.k === "rol");
      [1, 2].forEach((w) => (rol[w].count = R.filter((o) => o.w === w).length));
      PF.fill(null);
    }
    function rollers(ts) {
      const n = { 1: 0, 2: 0 };
      OB.forEach((o) => o.k === "rol" && at(rol[o.w], n[o.w]++, SIM.rx(o, ts), 0.42, o.d, -ts * 4.4));
      rol[1].instanceMatrix.needsUpdate = rol[2].instanceMatrix.needsUpdate = true;
    }
    function burst(k, x, d) {
      if (k === "boost") {
        wave(x, d, 0xffb52a, 2.2);
        kick = 1;
        for (let i = 0; i < 26; i++) spark(x + rnd(0.7), 0.1, d + rnd(0.6), rnd(1.8), 1.5 + Math.random() * 3.5, 1 + Math.random() * 3, 0.45, 1, 0.72, 0.18);
      } else if (k === "trip" || k === "bump") {
        for (let i = 0; i < 9; i++) cloud(x + rnd(0.4), 0.3 + Math.random() * 0.6, d + 0.3, rnd(2.2), 0.4 + Math.random() * 0.8, rnd(1) + 1, 0.5, 0.75, { a: 0.5 });
        for (let i = 0; i < 16; i++) spark(x + rnd(0.3), 0.55, d + 0.3, rnd(3.4), 1 + Math.random() * 3.4, rnd(2.4), 0.32, 1, 0.8, 0.45);
        if (!RM) shake = Math.max(shake, 0.3);
      }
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
    /* ---- الكاميرا ---- */
    let W = 0, H = 0, TC = -1, fz = 0, fxx = 0, kz = 0, AH = 8, lift = 0, roll = 0;
    const base = new THREE.Vector3(),
      look = new THREE.Vector3();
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
      camera.zoom = 1;
      const tall = w / h < 1,
        el = ((tall ? 45 : 27) * Math.PI) / 180;
      AH = tall ? 8.2 : 6.9;
      camera.fov = tall ? 52 : 44;
      const top = tall ? 60 : 30,
        bot = tall ? 122 : 0,
        free = Math.max(140, h - top - bot),
        pts = [];
      [-1, 1].forEach((s) => pts.push(new THREE.Vector3(s * (C.HW + (tall ? -0.1 : 0.5)), 0, AH)));
      pts.push(new THREE.Vector3(0, tall ? 4 : 4.1, -7.5), new THREE.Vector3(0, 0, AH));
      const q = new THREE.Vector3();
      let off = 0;
      look.set(0, 0, 0);
      camera.clearViewOffset();
      for (let d = 8; d < 60; d += 0.2) {
        base.set(0, Math.sin(el) * d, Math.cos(el) * d);
        if (base.z < AH + 1.4) continue;
        camera.position.copy(base);
        camera.lookAt(look);
        camera.updateMatrixWorld();
        camera.updateProjectionMatrix();
        let a = 9, b = -9, ok = 1;
        pts.forEach((p) => {
          q.copy(p).project(camera);
          if (Math.abs(q.x) > 0.985) ok = 0;
          a = Math.min(a, q.y);
          b = Math.max(b, q.y);
        });
        if (ok && ((b - a) * h) / 2 <= free) {
          off = Math.round(h / 2 - ((a + b) / 2) * (h / 2) - (top + free / 2));
          break;
        }
      }
      camera.setViewOffset(w, h, 0, off, w, h);
      camera.updateProjectionMatrix();
      const cd = base.length();
      scene.fog.near = cd + 5;
      scene.fog.far = cd + 30;
    }
    /* مستويات الجودة: نبدأ من الأعلى وننزل خطوة خطوة لو ما لحق، ونرجع نطلع لو صار فيه مجال */
    const Q = { t: 0, n: 0, lv: 0, ok: 0 };
    const LV = mob
      ? [() => 0, () => setPr(1.2), () => setPr(1), () => (bloomOn = 0), () => setPr(0.8), () => shadows(0), flat, () => setPr(0.6)]
      : [() => 0, () => setPr(Math.min(pr, 1.35)), () => pl.forEach((l) => scene.remove(l)), () => setPr(1), () => (bloomOn = 0), () => setPr(0.8), () => shadows(0), flat, () => setPr(0.6)];
    function setPr(v) {
      if (v >= pr) return;
      pr = v;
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
    let lrk = 0,
      warm = 0;
    function update(s) {
      const dt = s.dt,
        t = performance.now() / 1000;
      resize();
      uT.value = (uT.value + dt) % 1000;
      if (s.seed !== sd) build(s.seed);
      const F = s.foc || { d: 0, x: 0 };
      const jump = Math.abs(F.d - fz) > 40;
      kz += ((Math.abs(F.d - fz) < 0.8 ? 1 : 0) - kz) * Math.min(1, dt * 3);
      /* الكاميرا تلحق اللاعب بنعومة وتتقدم معه (بدون رجّة) */
      fz = jump ? F.d : fz + (F.v || 0) * dt * kz;
      fz += (F.d - fz) * (1 - Math.exp(-dt * (5 + kz * 3)));
      const tallV = camera.aspect < 1;
      fxx += (F.x * (tallV ? 0.14 : 0.26) - fxx) * (1 - Math.exp(-dt * 4));
      lift += ((F.y || 0) * 0.16 - lift) * (1 - Math.exp(-dt * 7));
      roll += (cl((F.vx || 0) * (RM ? 0 : 0.0035), -0.016, 0.016) - roll) * (1 - Math.exp(-dt * 5));
      kick += ((F.bst ? 1 : 0) - kick) * (1 - Math.exp(-dt * (F.bst ? 9 : 3)));
      sun.position.set(-5.5, 13, fz + 8);
      sun.target.position.set(0, 0, fz);
      rim.position.set(2.5, 4.2, fz - 12);
      rim.target.position.set(0, 0.8, fz);
      lavaM.position.z = fz - 8;
      lavaM.material.uniforms.cz.value = fz;
      const b8 = Math.floor((fz + 6 - Z0) / 8);
      torch.forEach((f, i) => (f.position.z = Z0 + 2 + (b8 - (i >> 1)) * 8));
      const b16 = Math.floor((fz + 2) / 12);
      ban.forEach((g, i) => (g.position.z = (b16 - (i >> 1)) * 12));
      rollers(s.ts);
      /* الصخرة */
      const z = s.show ? s.rock - 1.25 : -9,
        mvd = cl(z - lrk, 0, 1);
      lrk = z;
      bold.position.set(Math.sin(z * 0.55) * 0.12, RR - 0.12 + Math.abs(Math.sin(z * 0.85)) * 0.1 * (mvd > 0 ? 1 : 0), z);
      spin.rotation.x += mvd / RR;
      spin.rotation.z = Math.sin(z * 0.2) * 0.25;
      face.rotation.set(-0.3 + Math.sin(t * 3.2) * 0.045, cl((F.x || 0) * 0.045, -0.2, 0.2), Math.sin(t * 5) * 0.035);
      const gp = Math.max(0, F.d - s.rock);
      uHot.value = 0.7 + Math.sin(t * 5.5) * 0.18 + sm(9, 2, gp) * 0.5;
      if (pl.length) {
        const fl = (i) => 15 + Math.sin(t * 11 + i * 2) * 2 + Math.sin(t * 23 + i) * 2;
        const zt = Z0 + 2 + Math.round((fz + 1 - Z0 - 2) / 8) * 8;
        pl[0].position.set(-(C.HW - 0.1), 2.9, zt);
        pl[1].position.set(C.HW - 0.1, 2.9, zt);
        pl[0].intensity = fl(0);
        pl[1].intensity = fl(1);
        pl[2].position.set(0, 1.5, z + RR + 0.7);
        pl[2].intensity = 13 + Math.sin(t * 7) * 2;
      }
      if (mvd > 0 && gp < 24) {
        const n = (mob ? 26 : 52) * dt;
        for (let j = 0; j < n || Math.random() < n - Math.floor(n); j++) {
          if (j > 4) break;
          const q = Math.random() < 0.5 ? -1 : 1,
            u = Math.random();
          cloud(q * (0.9 + u * 2.3), 0.2 + Math.random() * 0.5, z + 1.6 - u * 2.4, q * (0.9 + Math.random() * 1.5), 0.5 + Math.random() * 1.1, 2.2 + Math.random() * 1.6, 1.1 + Math.random() * 0.9, 1.3 + Math.random() * 0.8, { a: 0.42, b: 0.72 + Math.random() * 0.3, h: 0.25 + Math.random() * 0.35 });
        }
        if (Math.random() < 0.75) spark(rnd(2), 0.12, z + 1.8, rnd(3), 1.4 + Math.random() * 3.4, 3.5 + Math.random() * 3, 0.45 + Math.random() * 0.35, 1, 0.46, 0.1);
        if (!RM) shake = Math.max(shake, 0.1 * sm(8, 1, gp));
      }
      /* جمر يطفو بالهوا */
      if (Math.random() < dt * (mob ? 6 : 14)) spark(rnd(8), -0.5 + Math.random() * 2, fz + rnd(8), rnd(0.4), 5 + Math.random() * 2, rnd(0.4), 1.1, 0.9, 0.34, 0.08);
      const ids = new Set();
      s.P.forEach((p) => (ids.add(p.id), drawP(p, dt, t)));
      ents.forEach((e, id) => {
        if (ids.has(id)) return;
        scene.remove(e.c.root, e.mk, e.sw.m);
        ents.delete(id);
      });
      /* إشارات الصف اللي لسه برا الشاشة */
      const nr = s.live && F.me && !F.fin ? rowsD.find((d) => d - F.d > 0.4) : null, /* بس لو ما فيه صف قدامه ظاهر */
        hv = nr != null && nr - F.d > AH - 0.7 && nr - F.d < AH + 6.5;
      hints.forEach((h, l) => {
        const o = hv && (OB.find((q) => q.d === nr && q.l === l) || OB.find((q) => q.d === nr && q.k === "rol" && !q.a && Math.abs(q.x - SIM.lx(l)) < q.w) || OB.find((q) => q.d === nr && q.a));
        h.visible = !!o;
        if (!o) return;
        h.material = IM[o.k === "box" ? "dodge" : o.k === "pad" ? "boost" : "jump"];
        const u = Math.max(0, Math.min(1, 1 - (nr - F.d - AH) / 6.5));
        h.position.set(SIM.lx(l) * 0.96, 0.35, fz + AH - 0.55);
        h.scale.setScalar(0.62 + u * 0.36 + (u > 0.6 ? Math.sin(t * 16) * 0.05 : 0));
      });

      /* نجهز كل المؤثرات من البداية عشان ما تعلّق أول ضربة أو قفزة */
      if (ents.size && !warm) {
        warm = 1;
        renderer.setRenderTarget(post ? RTm : null);
        renderer.compile(scene, camera);
        renderer.setRenderTarget(null);
      }
      stepPuffs(dt);
      stepSparks(dt);
      waves.forEach((w) => {
        const u = w.userData;
        u.t += dt / (u.f ? 0.26 : 0.5);
        w.visible = u.t < 1;
        if (!w.visible) return;
        if (u.f) w.quaternion.copy(camera.quaternion);
        w.scale.setScalar((0.25 + (1 - Math.pow(1 - u.t, 2)) * 1.2) * u.k);
        w.material.opacity = Math.pow(1 - u.t, 1.6);
      });
      shake *= Math.exp(-dt * 6.5);
      /* رجّة ناعمة (ضجيج متصل مو عشوائي) */
      const sx = (n3(t * 19, 1, 0) - 0.5) * shake,
        sy = (n3(t * 19, 9, 5) - 0.5) * shake;
      camera.position.set(base.x + fxx + sx, base.y + lift + sy, fz + base.z);
      look.set(fxx + sx * 0.4, lift * 0.8, fz);
      camera.up.set(Math.sin(roll), Math.cos(roll), 0);
      camera.lookAt(look);
      const zm = 1 - kick * (RM ? 0 : 0.055);
      if (Math.abs(camera.zoom - zm) > 0.0005) (camera.zoom = zm), camera.updateProjectionMatrix();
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
  window.RUN3D = { create };
})();
