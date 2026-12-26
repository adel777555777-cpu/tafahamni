/* =====================================================================
   تفهمني — طقم الإخراج السينمائي المشترك للألعاب ثلاثية الأبعاد
   يعطي كل لعبة نفس جودة «سباق النجاة»:
   · صورة بمدى ضوئي عالي + توهج ناعم + تدريج لوني، وانعكاسات بيئة على كل الخامات.
   · خامات حجر وصخر جاهزة، دخان وشرر وموجات ورشّات.
   · خامة شخصيات أرقى، ومشاهد إقصاء كاملة: حمم، ماء، نار، ليزر.
   · مراقب جودة: ينزّل الجودة بس إذا كرت الشاشة فعلاً ما يلحق.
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
  function make(THREE, O) {
    const { renderer, scene, camera, mob, RM, sun } = O;
    const zf = new THREE.Vector3();
    let W = 0, H = 0, kick = 0, zk = 0, zs = 0, shake = 0,
      pr = O.pr === 0 || !window.TFM_PR ? renderer.getPixelRatio() : window.TFM_PR(mob),
      post = O.post !== 0 && renderer.capabilities.isWebGL2 && renderer.extensions.has("EXT_color_buffer_float") ? 1 : 0;
    renderer.info.autoReset = false;
    const uT = { value: 0 }, uL = { value: post };
    const OUT = (g) => `gl_FragColor=vec4(uL>.5?pow(max(c,0.),vec3(2.2))*${g.toFixed(2)}:c,a);`;
    const glowC = (hex, k) => {
      const c = new THREE.Color(hex);
      return post ? c.multiplyScalar(k) : c;
    };
    /* انعكاسات البيئة: [لون فوق، قوة، لون الخلف، قوة، لون تحت، قوة، لون الجدران] */
    {
      const E = O.env || [0xcfd8ff, 3.2, 0xff7a30, 1.7, 0xff5a14, 1.3, 0x17121c],
        pm = new THREE.PMREMGenerator(renderer),
        es = new THREE.Scene(),
        q = (c, k, w, h, x, y, z) => {
          const m = new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshBasicMaterial({ color: new THREE.Color(c).multiplyScalar(k), side: THREE.DoubleSide }));
          m.position.set(x, y, z);
          m.lookAt(0, 0, 0);
          es.add(m);
        };
      es.add(new THREE.Mesh(new THREE.BoxGeometry(40, 40, 40), new THREE.MeshBasicMaterial({ color: E[6], side: THREE.BackSide })));
      q(E[0], E[1], 14, 9, -4, 16, 9);
      q(0xffe0b8, 4.2, 5, 5, -9, 9, 13);
      q(E[4], E[5], 30, 9, 0, -13, 0);
      q(E[2], E[3], 14, 8, 0, 3, -17);
      q(0xffb070, 1.8, 3, 8, 16, 2, 4);
      q(0xffb070, 1.8, 3, 8, -16, 2, 4);
      scene.environment = pm.fromScene(es, 0.03).texture;
      pm.dispose();
    }
    const LIB = {};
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
        q.anisotropy = mob ? 8 : 16;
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
    LIB.slab = () => maps(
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
    LIB.wall = () => maps(TS, brickH, (x, y, h) => {
      const b = 46 + f2(x, y, 4, 4, 22) * 60 + f2(x, y, 30, 2, 50) * 20 + (h - 0.8) * 46;
      return [b * 1.04, b * 0.95, b * 0.97];
    }, 6, (v) => 0.96 - sm(0.7, 1, v) * 0.18);
    /* صخر خام */
    LIB.rock = () => maps(TS, (x, y) => f2(x, y, 3, 6, 3) * 0.7 + Math.abs(f2(x, y, 5, 5, 66) - 0.5) * 0.8, (x, y, h) => {
      const b = 34 + h * 74 + f2(x, y, 20, 3, 28) * 24;
      return [b * 1.02, b * 0.95, b * 0.98];
    }, 7, (v) => 0.98 - v * 0.25);
    const libC = {},
      lib = (k) => libC[k] || (libC[k] = LIB[k]());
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
          uniforms: { m: { value: smokeT }, uL, pt: { value: new THREE.Vector3(...((O || {}).puff || [1, 1, 1])) } },
          vertexShader: "attribute vec4 aA,aB;varying vec2 v;varying vec3 k;varying float h;void main(){v=uv;k=aB.yzw;vec4 p=viewMatrix*vec4(aA.xyz,1.);float c=cos(aB.x),s=sin(aB.x);p.xy+=mat2(c,s,-s,c)*position.xy*aA.w;h=aA.y;gl_Position=projectionMatrix*p;if(k.x<=0.)gl_Position=vec4(2.,2.,2.,1.);}",
          fragmentShader: `uniform sampler2D m;uniform vec3 pt;uniform float uL;varying vec2 v;varying vec3 k;varying float h;void main(){vec4 q=texture2D(m,v);float a=q.a*k.x;if(a<.004)discard;vec3 c=mix(vec3(.34,.27,.25),vec3(.74,.62,.56),q.r)*k.y*pt;c+=vec3(1.,.36,.08)*k.z*q.r;${OUT(1.0)}}`,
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
    /* نجمة الارتطام: تبان لحظة وصول القبضة عشان يعرف الكل مين ضرب مين */
    const powT = (() => {
      const c = document.createElement("canvas");
      c.width = c.height = 128;
      const x = c.getContext("2d");
      [[62, 34, "#ff7a1a"], [50, 27, "#ffd83a"], [32, 17, "#ffffff"]].forEach(([a, b, k]) => {
        x.fillStyle = k;
        x.beginPath();
        for (let i = 0; i < 20; i++) {
          const r = i % 2 ? b : a * (i % 4 ? 0.82 : 1), t = (i / 20) * TAU;
          x.lineTo(64 + Math.cos(t) * r, 64 + Math.sin(t) * r);
        }
        x.fill();
      });
      const t = new THREE.CanvasTexture(c);
      t.colorSpace = THREE.SRGBColorSpace;
      return t;
    })();
    const pows = Array.from({ length: 4 }, () => {
      const m = new THREE.Sprite(new THREE.SpriteMaterial({ map: powT, transparent: true, opacity: 0, depthWrite: false, depthTest: false, toneMapped: false }));
      m.userData = { t: 9, k: 1 };
      m.visible = false;
      m.renderOrder = 9;
      scene.add(m);
      return m;
    });
    let pwi = 0;
    const pow = (x, y, z, k) => {
      const m = pows[(pwi = (pwi + 1) % 4)];
      m.position.set(x, y, z);
      m.userData = { t: 0, k: k || 1 };
      m.material.rotation = Math.random() * TAU;
    };
    /* y < 0 = على الأرض، وغيرها تواجه الكاميرا (ضربة) */
    const wave = (x, z, hex, k, y, gy) => {
      const w = waves[(wi = (wi + 1) % 6)];
      w.position.set(x, gy != null ? gy : y == null ? 0.05 : y, z);
      w.material.color.copy(glowC(hex, 1.8));
      w.userData = { t: 0, k, f: y != null };
      if (y == null) w.rotation.set(-Math.PI / 2, 0, 0);
    };
    /* رشّة سائل: تاج قطرات + عمود + دخان. kind: lava | water */
    function splash(x, y, z, kind, k) {
      k = k || 1;
      const L = kind !== "water",
        n = Math.round((mob ? 26 : 60) * k);
      for (let i = 0; i < n; i++) {
        const a = Math.random() * TAU,
          v = 0.8 + Math.random() * 2.6,
          up = (3 + Math.random() * 5.5) * (0.75 + 0.25 * k);
        L ? spark(x + Math.cos(a) * 0.25, y + 0.05, z + Math.sin(a) * 0.25, Math.cos(a) * v, up, Math.sin(a) * v, 0.55 + Math.random() * 0.6, 1, 0.4 + Math.random() * 0.35, 0.08) : spark(x + Math.cos(a) * 0.25, y + 0.05, z + Math.sin(a) * 0.25, Math.cos(a) * v, up, Math.sin(a) * v, 0.5 + Math.random() * 0.5, 0.42, 0.62, 0.8);
      }
      for (let i = 0; i < 10 * k; i++) {
        const a = Math.random() * TAU;
        cloud(x + Math.cos(a) * 0.3, y + 0.15, z + Math.sin(a) * 0.3, Math.cos(a) * 1.4, 1 + Math.random() * 2.2, Math.sin(a) * 1.4, 0.7 + Math.random() * 0.4, 0.9 + Math.random() * 0.5, L ? { a: 0.55, b: 0.4, h: 1.5 } : { a: 0.5, b: 1.7 });
      }
      wave(x, z, L ? 0xff8a2a : 0xbfeaff, 1.7 * k);
      waves[wi].position.y = y + 0.06;
      wave(x, z, L ? 0xffd08a : 0xffffff, 1.05 * k);
      waves[wi].position.y = y + 0.08;
      if (!RM) shake = Math.max(shake, 0.16 * k);
    }
    /* ---- خامة الشخصيات: لمعة وانعكاس، وتفحّم وذوبان لمشاهد الإقصاء ---- */
    function hero(c) {
      const u = { d: { value: 0 }, c: { value: new THREE.Color(0xff8a2a) }, b: { value: 0 }, w: { value: 0 } };
      const fx = (m) => {
        m.onBeforeCompile = (s) => {
          m.userData.cloth && window.TFM_CHAR.weave(s);
          Object.assign(s.uniforms, { uD: u.d, uDC: u.c, uB: u.b, uW: u.w, uGl: uL });
          s.vertexShader = "varying vec3 vDp;\n" + s.vertexShader.replace("#include <project_vertex>", "#include <project_vertex>\nvDp=transformed;");
          s.fragmentShader =
            `uniform float uD,uB,uW,uGl;uniform vec3 uDC;varying vec3 vDp;${NOISE}\n` +
            s.fragmentShader.replace(
              "#include <emissivemap_fragment>",
              `if(uB<=0.)${window.TFM_CHAR.RIM}if(uB>0.||uD>0.){float dn=fb(vDp.xy*9.+vDp.z*7.);float cr=smoothstep(.52,.7,fb(vDp.yz*13.+vDp.x*9.));diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.035,.028,.026),uB*.94);totalEmissiveRadiance+=vec3(1.,.32,.05)*cr*uB*(1.-uD)*mix(.7,2.6,uGl);if(uD>0.){float q=dn-uD*1.05;if(q<0.)discard;totalEmissiveRadiance+=uDC*smoothstep(.09,0.,q)*mix(1.2,6.,uGl);}}totalEmissiveRadiance+=vec3(1.,.95,.88)*uW*mix(.8,2.2,uGl);\n#include <emissivemap_fragment>`,
            );
        };
        m.customProgramCacheKey = () => "tfmHero" + (m.userData.cloth ? "C" : "");
        return m;
      };
      const B = c.mats.body.color;
      const map = new Map([
        [c.mats.body, fx(new THREE.MeshPhysicalMaterial({ color: B.clone().multiplyScalar(0.94), roughness: 0.44, clearcoat: mob ? 0 : 0.6, clearcoatRoughness: 0.28, envMapIntensity: 0.8, emissive: B.clone().multiplyScalar(0.07) }))],
        [c.mats.cloth, fx(Object.assign(new THREE.MeshStandardMaterial({ color: 0xffffff, vertexColors: true, roughness: 0.85, envMapIntensity: 0.55 }), { userData: { cloth: 1 } }))],
        [c.mats.white, fx(new THREE.MeshStandardMaterial({ color: 0xeae3da, roughness: 0.6, envMapIntensity: 0.85 }))],
        [c.mats.black, fx(new THREE.MeshStandardMaterial({ color: c.dark ? 0xe9ecf2 : 0x050507, roughness: 0.08, envMapIntensity: 1.6 }))],
      ]);
      c.root.traverse((o) => {
        if (!o.isMesh || !map.has(o.material)) return;
        o.material = map.get(o.material);
        o.receiveShadow = true;
      });
      Object.keys(c.mats).forEach((k) => {
        const m = map.get(c.mats[k]);
        if (!m) return;
        m.userData.em = m.emissive.clone();
        c.mats[k] = m;
      });
      if (c.ring && c.ring.material && c.ring.material.color) (c.ring.material = c.ring.material.clone()), (c.ring.material.toneMapped = false), c.ring.material.color.copy(glowC(c.ring.material.color.getHex(), 1.35));
      c.hu = u;
      return c;
    }
    function reset(c) {
      if (!c.hu) return;
      c.hu.d.value = c.hu.b.value = c.hu.w.value = 0;
      c.root.rotation.set(0, 0, 0);
      c.root.visible = true;
      c.dD = null;
    }
    /* وضعيات */
    const FLAIL = (w, a) => ({ A: [[-2.5 + Math.sin(w) * 0.9, 0.75, -0.4, 1.08], [-2.5 + Math.cos(w * 1.1) * 0.9, 0.75, -0.4, 1.08]], L: [[-0.9 + Math.sin(w * 0.8) * 0.6, 1.0, 0.3], [-0.2 - Math.sin(w * 0.8) * 0.6, 0.8, 0.4]], T: [a || 0.15, 0, 0], K: 420, C: 22 });
    const LIMP = { A: [[-0.5, 1.35, -0.35, 1.05], [-0.35, 1.5, -0.3, 1.05]], L: [[-0.35, 0.55, 0.3], [0.1, 0.25, 0.3]], T: [-0.1, 0, 0], K: 200, C: 16 };
    /* خامة تتبع إحداثيات العالم: كل الصناديق تاخذ نفس مقاس الحجر بدون تمدد */
    function world(m, k) {
      const old = m.onBeforeCompile;
      m.onBeforeCompile = (s, r) => {
        old && old.call(m, s, r);
        s.vertexShader = s.vertexShader.replace(
          "#include <uv_vertex>",
          `#include <uv_vertex>
#ifdef USE_INSTANCING
mat4 wM=modelMatrix*instanceMatrix;
#else
mat4 wM=modelMatrix;
#endif
vec3 wN=abs(normalize(mat3(wM)*normal)),wP=(wM*vec4(position,1.)).xyz;vec2 wU=(wN.y>.6?wP.xz:wN.x>wN.z?wP.zy:wP.xy)*${(k || 0.5).toFixed(3)};
#ifdef USE_MAP
vMapUv=wU;
#endif
#ifdef USE_NORMALMAP
vNormalMapUv=wU;
#endif
#ifdef USE_ROUGHNESSMAP
vRoughnessMapUv=wU;
#endif`,
        );
      };
      m.customProgramCacheKey = () => "tfmW" + k;
      return m;
    }
    /* حجر جاهز: kind = rock | wall | slab */
    const stone = (kind, color, o) => new THREE.MeshStandardMaterial(Object.assign({ color: color == null ? 0xffffff : color, envMapIntensity: 0.6, roughness: 1, normalScale: new THREE.Vector2(1.2, 1.2) }, lib(kind), o || {}));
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
    /* الدف والمسك (مشترك مع كل المحركات، بملف الشخصية) */
    const CB = window.TFM_CHAR && window.TFM_CHAR.combat ? window.TFM_CHAR.combat(THREE, { scene, camera, mob, uL, wave, cloud, spark, rnd, shake: (v) => !RM && (shake = Math.max(shake, v)), zoom: (v) => !RM && (zk = Math.max(zk, v)), focus: (x, y, z) => zf.set(x, y, z) }) : null,
      touch = (e, ov, p, o) => (CB ? CB.touch(e, ov, p, o) : ov),
      contact = (...a) => CB && CB.contact(...a);
    /* وضعية الجسم فوق الحركة الأساسية. o: {air, ju 0..1, pn ثواني الضربة أو -1, ht ثواني من تلقي ضربة أو -1, hs جهة، tw زاوية الخصم، run} */
    function act(e, o) {
      let ov = null;
      const A = [null, null];
      if (o.air) {
        if (!e.wasA) (e.wasA = 1), (e.lead = -(e.lead || 1));
        const L = [null, null], ld = e.lead > 0 ? 1 : 0, ju = cl(o.ju, 0, 1), a = key(JA, ju), fl = Math.sin(ju * 9) * 0.1, T = key(JT, ju);
        L[ld] = key(JL, ju);
        L[1 - ld] = key(JT2, ju);
        A[0] = [a[0] + fl, a[1], a[2], a[3]];
        A[1] = [a[0] * 0.92 - fl, a[1], a[2], a[3]];
        ov = { L, A, T: [T[0], 0, 0], K: 420, C: 27 };
      } else e.wasA = 0;
      if (o.ht >= 0 && o.ht < 0.75) {
        ov = CB ? CB.hurt(e, ov, { ht: o.ht, hs: o.hs, big: !!(o.p && o.p.hm), air: o.air, me: o.p && o.p.me }) : ov;
      }
      ov = touch(e, ov, o.p || o, o);
      return ov;
    }
    /* ---- مشهد الإقصاء ----
       d: {kind, k (ثواني من الإقصاء), x, z, y0, h, cs, surf (سطح الحمم/الماء), dx, dz (اتجاه القذف), col, me, still}
       يرجّع true لين يخلص المشهد. كله محسوب من k، فالأجهزة كلها تشوف نفس الشي */
    function die(c, d, dt) {
      const CH = window.TFM_CHAR,
        k = d.k < 0.55 ? d.k * 0.38 : d.k < 1.25 ? 0.209 + (d.k - 0.55) * 1.487 : d.k, /* لقطة بطيئة أول الإقصاء ثم يلحق وقته */
        t = performance.now() / 1000, cs = d.cs, root = c.root, u = c.hu;
      let S = c.dD;
      const fresh = k < 1.2;
      if (!S) {
        S = c.dD = { sp: 0, r: Math.random() * 2 - 1, r2: Math.random() * 2 - 1, h: d.h || 0 };
        if (c.ring) c.ring.visible = false;
        if (c.disc) c.disc.visible = false;
        if (fresh && !RM) shake = Math.max(shake, d.me ? 0.34 : 0.12);
        if (d.k < 0.4 && d.me && !RM) zf.set(d.x, 0.8, d.z), (zk = Math.max(zk, 0.55));
        if (d.kind === "burn" && fresh) {
          splash(d.x, 0.5, d.z, "lava", 0.8);
          wave(d.x, d.z, 0xff7a1e, 2.6);
        }
        if (d.kind === "laser" && fresh) {
          u.c.value.set(d.col || 0x7fd8ff);
          const q = new THREE.Color(d.col || 0x7fd8ff);
          for (let i = 0; i < (mob ? 26 : 54); i++) spark(d.x + rnd(0.2), (0.5 + Math.random() * 0.7) * cs, d.z + rnd(0.2), (d.dx || 0) * 4 + rnd(4), 1 + Math.random() * 4.5, (d.dz || 0) * 4 + rnd(4), 0.3 + Math.random() * 0.45, 0.4 + q.r * 0.6, 0.4 + q.g * 0.6, 0.4 + q.b * 0.6);
          wave(d.x, d.z, d.col || 0x7fd8ff, 1.7);
          wave(d.x, d.z, 0xffffff, 0.9, 0.8 * cs);
        }
      }
      root.scale.setScalar(cs);
      root.visible = true;
      if (d.kind === "lava" || d.kind === "water") {
        const lava = d.kind === "lava", hang = d.hang == null ? 0.16 : d.hang, g = 17,
          Y0 = d.y0 || 0, f = Math.max(0, k - hang), y = Y0 - 0.5 * g * f * f, tS = hang + Math.sqrt((2 * Math.max(0.05, Y0 - d.surf)) / g);
        let q = k - tS;
        if (q < 0) {
          /* لحظة تعلّق بالهوا، ثم طيحة مع تلويح ولفّة */
          root.position.set(d.x + (d.dx || 0) * k, y, d.z + (d.dz || 0) * k);
          root.rotation.set(f * 1.1 + Math.sin(k * 30) * 0.05 * (f ? 0 : 1), S.h, S.r * f * 1.7, "YXZ");
          CH.drive(THREE, c, { v: 0, air: 1, vy: -3, ov: FLAIL(t * 18, 0.2) }, dt);
          return true;
        }
        if (!S.sp) {
          S.sp = 1;
          S.rx = f * 1.1;
          S.rz = S.r * f * 1.7;
          if (q < 0.6) splash(d.x + (d.dx || 0) * tS, d.surf, d.z + (d.dz || 0) * tS, d.kind, 1);
        }
        /* الحمم تلسعه: ينط فوق مستوى الأرض محروق ويتشقلب، ثم يرجع يغرق */
        if (d.pop) {
          const pg = 15, v0 = Math.sqrt(2 * pg * d.pop), PT = 0.1 + (2 * v0) / pg, qp = Math.max(0, q - 0.1);
          if (q < PT) {
            const x = d.x + (d.dx || 0) * tS, z = d.z + (d.dz || 0) * tS, up = v0 * qp - 0.5 * pg * qp * qp, uu = qp / (PT - 0.1), sp = uu * uu * (3 - 2 * uu);
            root.position.set(x, d.surf - 0.35 * cs + up, z);
            root.rotation.set((S.rx || 0) * (1 - sp) + sp * TAU, S.h + sp * 1.2, (S.rz || 0) * (1 - Math.min(1, uu * 3)), "YXZ");
            CH.drive(THREE, c, { v: 0, air: 1, vy: v0 - pg * qp, ov: FLAIL(t * 30, 0.35) }, dt);
            u.b.value = sm(0.05, 0.5, q);
            u.w.value = Math.max(0, 1 - q * 6) * 0.8;
            u.c.value.set(0xff7a1e);
            if (Math.random() < dt * (mob ? 30 : 55)) {
              cloud(x + rnd(0.2), root.position.y + 0.5, z + rnd(0.2), rnd(0.3), 0.3, rnd(0.3), 0.5, 1, { a: 0.55, b: 0.3, h: 1.5 * (1 - uu * 0.7) });
              spark(x + rnd(0.2), root.position.y + 0.4, z + rnd(0.2), rnd(1), rnd(1), rnd(1), 0.5, 1, 0.5, 0.1);
            }
            return true;
          }
          if (S.sp === 1) {
            S.sp = 1.5;
            if (q < PT + 0.5) splash(d.x + (d.dx || 0) * tS, d.surf, d.z + (d.dz || 0) * tS, d.kind, 0.7);
          }
          q -= PT;
          S.rx = S.rz = 0;
        }
        /* يغطس، يطلع نصه يستنجد، ثم يغرق ببطء */
        const sinkT = lava ? 2.0 : 1.7,
          bob = -1.15 * Math.exp(-q * 5) * Math.cos(q * 7) - 0.62,
          sink = q > 0.55 ? Math.pow((q - 0.55) / (sinkT - 0.55), 1.7) * 1.5 : 0,
          yy = d.surf + (bob - sink) * cs * 0.8,
          e = Math.min(1, q * 4);
        root.position.set(d.x + (d.dx || 0) * tS, yy, d.z + (d.dz || 0) * tS);
        root.rotation.set((S.rx || 0) * (1 - e) + Math.sin(q * 6) * 0.1, S.h + Math.sin(q * 3) * 0.3, (S.rz || 0) * (1 - e) + Math.sin(q * 5 + 1) * 0.13, "YXZ");
        CH.drive(THREE, c, { v: 0, air: 1, vy: 0, ov: { A: [[-2.9 + Math.sin(q * 11) * 0.35, 0.45, -0.3, 1.15], [-2.7 - Math.sin(q * 11) * 0.45, 0.5, -0.35, 1.15]], L: [[-0.3, 0.4, 0.2], [0.2, 0.4, 0.2]], T: [-0.1, 0, Math.sin(q * 8) * 0.12], K: 360, C: 22 } }, dt);
        if (lava) u.b.value = d.pop ? 1 : sm(0.1, 1.2, q);
        const x = root.position.x, z = root.position.z;
        if (q < sinkT && Math.random() < dt * (mob ? 14 : 26)) {
          if (lava) {
            cloud(x + rnd(0.35), d.surf + 0.2, z + rnd(0.35), rnd(0.3), 1.3 + Math.random() * 1.2, rnd(0.3), 0.5, 1.1, { a: 0.45, b: 0.35, h: 1.2 * (1 - q / sinkT) });
            spark(x + rnd(0.4), d.surf + 0.1, z + rnd(0.4), rnd(0.9), 1.5 + Math.random() * 2.6, rnd(0.9), 0.5, 1, 0.5, 0.1);
          } else {
            spark(x + rnd(0.4), d.surf + 0.05, z + rnd(0.4), rnd(1.2), 1 + Math.random() * 2, rnd(1.2), 0.35, 0.5, 0.7, 0.85);
            if (Math.random() < 0.35) wave(x, z, 0xbfeaff, 0.8), (waves[wi].position.y = d.surf + 0.05);
          }
        }
        if (q > sinkT) {
          if (S.sp < 2) {
            S.sp = 2;
            if (q < sinkT + 0.5) splash(x, d.surf, z, d.kind, 0.35);
          }
          root.visible = false;
          return false;
        }
        return true;
      }
      if (d.kind === "burn") {
        /* تقذفه النار: يطير بلفّة، يرتد، يتفحّم، ثم يذوب جمر */
        const T1 = 0.72, u1 = Math.min(1, k / T1), Dm = 2.5, bn = k > T1 && k < T1 + 0.34 ? Math.sin(((k - T1) / 0.34) * Math.PI) * 0.32 : 0,
          sl = u1 + (k > T1 ? (1 - Math.exp(-(k - T1) * 5)) * 0.22 : 0), x = d.x + (d.dx || 0) * Dm * sl, z = d.z + (d.dz || 0) * Dm * sl;
        root.position.set(x, 4 * u1 * (1 - u1) * 1.9 + bn + (u1 >= 1 ? 0.3 : 0.3 * u1), z);
        root.rotation.set(-u1 * (Math.PI * 2 + 1.5) + (k > T1 ? 0 : 0), Math.atan2(-(d.dx || 0), -(d.dz || 1)), S.r * 0.5 * u1, "YXZ");
        CH.drive(THREE, c, { v: 0, air: 1, vy: -2, ov: u1 < 1 ? FLAIL(t * 20, 0.1) : LIMP }, dt);
        u.b.value = sm(0, 0.5, k);
        u.w.value = Math.max(0, 1 - k * 9);
        u.c.value.set(0xff7a1e);
        const ds = sm(1.25, 2.35, k);
        u.d.value = ds * 0.98;
        if (k < T1 && Math.random() < 0.8) cloud(x, root.position.y + 0.6, z, rnd(0.3), 0.6, rnd(0.3), 0.45, 0.8, { a: 0.5, b: 0.3, h: 1.6 });
        if (S.sp === 0 && k >= T1) {
          S.sp = 1;
          if (k < T1 + 0.4) {
            for (let i = 0; i < 14; i++) cloud(x + rnd(0.5), 0.15, z + rnd(0.5), rnd(2.2), 0.4 + Math.random() * 0.5, rnd(2.2), 0.45, 0.8, { a: 0.4 });
            if (!RM) shake = Math.max(shake, 0.12);
          }
        }
        if (k > T1 && k < 2.3 && Math.random() < dt * 40) {
          const h = Math.random() < 0.5;
          h ? cloud(x + rnd(0.6), 0.4, z + rnd(0.6), rnd(0.2), 0.9 + Math.random(), rnd(0.2), 0.35, 1.2, { a: 0.35, b: 0.28, h: 0.35 }) : spark(x + rnd(0.6), 0.3, z + rnd(0.6), rnd(0.5), 4 + Math.random() * 1.5, rnd(0.5), 0.7, 1, 0.45, 0.1);
        }
        if (k > 2.4) return (root.visible = false);
        return true;
      }
      if (d.kind === "laser") {
        /* الليزر: وميض وتجمّد، يرتخي ويطيح لورا، ثم يذوب ضوء بلون اللي ضربه */
        const fz = Math.min(1, k / 0.13), a = sm(0.13, 0.62, k), bn = k > 0.62 && k < 0.84 ? Math.sin(((k - 0.62) / 0.22) * Math.PI) * 0.1 : 0;
        root.position.set(d.x + (d.dx || 0) * 0.55 * a * cs + (k < 0.13 ? rnd(0.04) : 0), (0.2 * a + bn) * cs * 0.9, d.z + (d.dz || 0) * 0.55 * a * cs);
        root.rotation.set(-1.5 * a * a, d.dx || d.dz ? Math.atan2(-(d.dx || 0), -(d.dz || 0)) : S.h, S.r * 0.22 * a, "YXZ");
        CH.drive(THREE, c, { v: 0, air: 0.001, vy: 0, ov: k < 0.13 ? { A: [[-1.3, 1.5, -0.2, 1.1], [-1.3, 1.5, -0.2, 1.1]], L: [[-0.2, 0.2, 0], [0.2, 0.2, 0]], T: [-0.35, 0, 0], K: 900, C: 40 } : LIMP }, dt);
        u.w.value = Math.max(0, 1 - Math.max(0, k - 0.05) * 7);
        const ds = sm(0.85, 1.75, k);
        u.d.value = ds * 0.98;
        if (ds > 0.02 && ds < 0.95 && Math.random() < dt * (mob ? 30 : 70)) {
          const q = u.c.value;
          spark(root.position.x + rnd(0.6), 0.25 * cs + Math.random() * 0.3, root.position.z + rnd(0.7), rnd(0.3), 4.4 + Math.random() * 1.6, rnd(0.3), 0.75, 0.35 + q.r * 0.65, 0.35 + q.g * 0.65, 0.35 + q.b * 0.65);
        }
        if (k > 1.85) return (root.visible = false);
        return true;
      }
      return false;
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
        { s: { value: null }, b1: { value: null }, b2: { value: null }, k: { value: 0 }, bo: { value: 1 }, near: { value: 0 }, px: { value: new THREE.Vector2(0.001, 0.001) }, t: uT, ex: { value: O.exposure || 1 } },
        `uniform sampler2D s,b1,b2;uniform float k,bo,near,t,ex;uniform vec2 px;
vec3 aces(vec3 x){return clamp((x*(2.51*x+.03))/(x*(2.43*x+.59)+.14),0.,1.);}
void main(){vec2 d=v-.5;float r=dot(d,d);vec3 c=texture2D(s,v).rgb;
/* حدّة خفيفة: تبرز تفاصيل الخامات بدون هالات (محدودة بألوان الجيران) */
{vec3 a=texture2D(s,v+vec2(px.x,0.)).rgb,b=texture2D(s,v-vec2(px.x,0.)).rgb,e=texture2D(s,v+vec2(0.,px.y)).rgb,f=texture2D(s,v-vec2(0.,px.y)).rgb;
vec3 lo=min(c,min(min(a,b),min(e,f))),hi=max(c,max(max(a,b),max(e,f)));c=clamp(c+(c-(a+b+e+f)*.25)*.55,lo*.96,hi*1.04);}
if(k>.01){float w=smoothstep(.03,.4,r)*k*.016;for(int i=1;i<5;i++)c+=texture2D(s,v-d*w*float(i)).rgb;c*=.2;}
if(bo>.5)c+=texture2D(b1,v).rgb*${(O.bloom||.25).toFixed(2)}+texture2D(b2,v).rgb*${(O.bloom||.25).toFixed(2)};
c*=ex;c=mix(vec3(dot(c,vec3(.2126,.7152,.0722))),c,1.15);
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
      u.px.value.set(1 / RTm.width, 1 / RTm.height);
      pass(mC, null);
      renderer.shadowMap.autoUpdate = true;
    }
    /* مستويات الجودة: نبدأ من الأعلى وننزل خطوة خطوة لو ما لحق، ونرجع نطلع لو صار فيه مجال */
    const Q = { t: 0, n: 0, lv: 0, ok: 0 };
    const LV = mob
      ? [() => 0, () => setPr(1.5), () => setPr(1.2), () => setPr(1), () => (bloomOn = 0), () => setPr(0.8), () => shadows(0), flat, () => setPr(0.6)]
      : [() => 0, () => setPr(1.6), () => setPr(1.3), () => setPr(1), () => (bloomOn = 0), () => setPr(0.8), () => shadows(0), flat, () => setPr(0.6)];
    function setPr(v) {
      v = Math.max(v, O.minPr || 0); /* ساحة خفيفة تقدر تحدد أقل دقة ترضى فيها */
      if (v >= pr) return;
      pr = v;
      !O.minPr && window.TFM_PRSET && window.TFM_PRSET(pr);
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
      if (sun) sun.castShadow = !!v;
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
    /* الخامات المرسومة يدويًا (Shader خام) تتحول للمدى الضوئي العالي، والألوان المضيئة تتوهج */
    function tune(root, o) {
      o = o || {};
      const seen = tune.s || (tune.s = new Set());
      (root || scene).traverse((m) => {
        [].concat(m.material || []).forEach((q) => {
          if (seen.has(q) || q.userData.raw) return;
          seen.add(q);
          if (q.isShaderMaterial && !/colorspace_fragment|uL>/.test(q.fragmentShader)) {
            const i = q.fragmentShader.lastIndexOf("}");
            q.uniforms.uGL = uL;
            q.fragmentShader = "uniform float uGL;\n" + q.fragmentShader.slice(0, i) + `;if(uGL>.5)gl_FragColor.rgb=pow(max(gl_FragColor.rgb,0.),vec3(2.2))*${((q.userData.glow || o.shader || 1.4) + 0).toFixed(2)};}`;
            q.needsUpdate = true;
          } else if (q.isMeshBasicMaterial && q.toneMapped === false && !q.map && post && q.color) q.color.multiplyScalar(q.userData.glow || o.basic || 1.7);
        });
      });
    }
    let warm = 0;
    return {
      THREE, uT, uL, world, stone, act, touch, contact, lib, maps, orb, crack, f2, f3, n3, sm, glowC, cloud, spark, wave, pow, splash, hero, reset, die, tune, rnd,
      get post() { return post; },
      quality: Q,
      shake: (v) => (shake = Math.max(shake, RM ? 0 : v)),
      kick: (v) => (kick = v),
      resize(w, h) {
        if (w === W && h === H) return false;
        W = w;
        H = h;
        renderer.setPixelRatio(pr);
        renderer.setSize(w, h, false);
        if (post) targets();
        return true;
      },
      /* تتنادى كل إطار بدل renderer.render */
      frame(dt, near) {
        uT.value = (uT.value + dt) % 1000;
        if (!W) this.resize(renderer.domElement.clientWidth || 300, renderer.domElement.clientHeight || 200);
        if (!warm) {
          warm = 1;
          renderer.setRenderTarget(post ? RTm : null);
          renderer.compile(scene, camera);
          renderer.setRenderTarget(null);
        }
        stepPuffs(dt);
        stepSparks(dt);
        waves.forEach((w) => {
          const u = w.userData;
          u.t += dt / (u.f ? 0.26 : 0.55);
          w.visible = u.t < 1;
          if (!w.visible) return;
          if (u.f) w.quaternion.copy(camera.quaternion);
          w.scale.setScalar((0.25 + (1 - Math.pow(1 - u.t, 2)) * 1.2) * u.k);
          w.material.opacity = Math.pow(1 - u.t, 1.6);
        });
        pows.forEach((m) => {
          const q = m.userData;
          q.t += dt;
          const w = q.t / 0.42;
          m.visible = w < 1;
          if (!m.visible) return;
          m.scale.setScalar(q.k * 0.72 * (w < 0.22 ? 0.4 + (w / 0.22) * 1.9 : 2.3 - (w - 0.22) * 0.7));
          m.material.opacity = Math.min(1, (1 - w) * 2.4);
        });
        shake *= Math.exp(-dt * 6);
        const t = performance.now() / 1000, px = camera.position.x, py = camera.position.y;
        if (shake > 0.002) {
          camera.position.x += (n3(t * 19, 1, 0) - 0.5) * shake;
          camera.position.y += (n3(t * 19, 9, 5) - 0.5) * shake;
          camera.updateMatrixWorld();
        }
        /* قربة خاطفة مع ضربتك أو مسكتك: الكاميرا تدخل شوي وترجع */
        zk *= Math.exp(-dt * 5);
        zs += (zk - zs) * (1 - Math.exp(-dt * 26));
        const zi = zs > 0.002;
        if (zi) {
          /* التقريب حول لاعبي نفسه، فما يتحرك من مكانه بالشاشة */
          const v = zf.clone().project(camera), m = camera.projectionMatrix.elements, z = 1 + zs, fx = cl(v.x, -1, 1) * (1 - z), fy = cl(v.y, -1, 1) * (1 - z);
          for (let i = 0; i < 16; i += 4) (m[i] = m[i] * z + fx * m[i + 3]), (m[i + 1] = m[i + 1] * z + fy * m[i + 3]);
          camera.projectionMatrixInverse.copy(camera.projectionMatrix).invert();
        }
        draw(near || 0);
        if (zi) camera.updateProjectionMatrix();
        camera.position.x = px;
        camera.position.y = py;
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
            draw(near || 0);
          }
        }
        CB && CB.end();
      },
      redraw: () => draw(0),
      dispose() {
        [RTm, RTa, RTb, RTc, RTd].forEach((q) => q && q.dispose());
        scene.environment && scene.environment.dispose();
        Object.values(libC).forEach((q) => Object.values(q).forEach((x) => x.dispose()));
      },
    };
  }
  window.TFM_CINE = make;
})();
