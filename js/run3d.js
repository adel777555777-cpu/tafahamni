/* =====================================================================
   سباق النجاة — المشهد ثلاثي الأبعاد (Three.js)
   كاميرا أمامية تتراجع قدام اللاعبين، والصخرة الوحشية وراهم. رسم وبس.
   الأداء: كل المتكرر (بلاط، حفر، جدران، صناديق، أسطوانات، غبار) بأوامر رسم مجمّعة، والدقة تنزل لحالها لو الجهاز ما لحق.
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
    let pr = Math.min(window.devicePixelRatio || 1, mob ? 1.6 : 2);
    renderer.setPixelRatio(pr);
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.18;
    renderer.shadowMap.enabled = true;
    renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    const scene = new THREE.Scene(),
      BG = 0x130b1a;
    scene.background = new THREE.Color(BG);
    scene.fog = new THREE.Fog(BG, 20, 46);
    const camera = new THREE.PerspectiveCamera(40, 1, 0.3, 90);
    scene.add(new THREE.HemisphereLight(0xdcd8ff, 0x4a2a22, 1.15));
    const sun = new THREE.DirectionalLight(0xfff0dc, 2.0);
    sun.castShadow = true;
    sun.shadow.mapSize.set(mob ? 1024 : 2048, mob ? 1024 : 2048);
    Object.assign(sun.shadow.camera, { left: -8, right: 8, top: 13, bottom: -13, near: 2, far: 34 });
    sun.shadow.bias = -0.0006;
    sun.shadow.normalBias = 0.03;
    scene.add(sun, sun.target);
    /* ضوء برتقالي من جهة الصخرة: حافة مضيئة على ظهور الشخصيات */
    const rim = new THREE.DirectionalLight(0xff7a2a, 1.5);
    scene.add(rim, rim.target);
    const uT = { value: 0 };
    const std = (color, o) => new THREE.MeshStandardMaterial(Object.assign({ color, roughness: 0.78 }, o || {}));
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
    const gold = std(0xe2a23a, { metalness: 0.55, roughness: 0.32, emissive: 0x5a2c00, emissiveIntensity: 0.5 }),
      strip = new THREE.MeshBasicMaterial({ color: 0xffb21e, toneMapped: false });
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
    /* دمج أشكال بلون لكل جزء (أمر رسم واحد) */
    const merge = (L) => {
      const pos = [], nor = [], cl = [];
      L.forEach(([g, hex, m]) => {
        const q = g.index ? g.toNonIndexed() : g.clone();
        if (m) q.applyMatrix4(m);
        pos.push(...q.attributes.position.array);
        nor.push(...q.attributes.normal.array);
        col.setHex(hex);
        for (let i = q.attributes.position.count; i--; ) cl.push(col.r, col.g, col.b);
      });
      const G = new THREE.BufferGeometry();
      G.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3));
      G.setAttribute("normal", new THREE.Float32BufferAttribute(nor, 3));
      G.setAttribute("color", new THREE.Float32BufferAttribute(cl, 3));
      return G;
    };
    const mt = (x, y, z, rx, ry, rz) => new THREE.Matrix4().compose(new THREE.Vector3(x || 0, y || 0, z || 0), new THREE.Quaternion().setFromEuler(new THREE.Euler(rx || 0, ry || 0, rz || 0)), new THREE.Vector3(1, 1, 1));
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
    /* ---- البلاط ---- */
    const tileT = (() => {
      const S = 512,
        c = document.createElement("canvas");
      c.width = c.height = S;
      const x = c.getContext("2d"),
        r = rng(19);
      const g = x.createLinearGradient(0, 0, S, S);
      g.addColorStop(0, "#5b5463");
      g.addColorStop(1, "#464050");
      x.fillStyle = g;
      x.fillRect(0, 0, S, S);
      for (let i = 0; i < 1300; i++) {
        x.fillStyle = r() < 0.55 ? "rgba(20,10,26,.12)" : "rgba(255,240,230,.07)";
        x.fillRect(r() * S, r() * S, 2 + r() * 8, 1 + r() * 5);
      }
      /* درزات وحواف مشطوفة وشقوق خفيفة */
      x.strokeStyle = "rgba(18,9,22,.85)";
      x.lineWidth = 12;
      x.strokeRect(3, 3, S - 6, S - 6);
      x.strokeStyle = "rgba(255,236,220,.16)";
      x.lineWidth = 5;
      x.strokeRect(13, 13, S - 26, S - 26);
      for (let i = 0; i < 4; i++) {
        let a = r() * S,
          b = r() * S;
        x.beginPath();
        x.moveTo(a, b);
        for (let j = 0; j < 4; j++) x.lineTo((a += (r() - 0.5) * 120), (b += (r() - 0.5) * 120));
        x.strokeStyle = "rgba(20,10,26,.4)";
        x.lineWidth = 3;
        x.stroke();
      }
      const t = new THREE.CanvasTexture(c);
      t.colorSpace = THREE.SRGBColorSpace;
      t.anisotropy = 8;
      return t;
    })();
    const sideM = std(0x3a2f40, { roughness: 0.9 }),
      Z0 = -30,
      Z1 = C.L + 34,
      TN = Math.ceil((Z1 - Z0) / C.T) * 4;
    const tiles = inst(new THREE.BoxGeometry(C.LN, 0.5, C.T), [sideM, sideM, std(0xffffff, { map: tileT, roughness: 0.7 }), sideM, sideM, sideM], TN);
    /* ---- الحفر: جدران متوهجة وحمم تتحرك ---- */
    const pitG = new THREE.BoxGeometry(C.LN - 0.03, 1.9, C.T - 0.03);
    const pits = inst(
      pitG,
      new THREE.ShaderMaterial({
        side: THREE.BackSide,
        toneMapped: false,
        uniforms: { t: uT },
        vertexShader: "varying vec3 v,w;void main(){v=position;vec4 q=instanceMatrix*vec4(position,1.);w=q.xyz;gl_Position=projectionMatrix*modelViewMatrix*q;}",
        fragmentShader: `uniform float t;varying vec3 v,w;${NOISE}void main(){if(v.y>.94)discard;vec3 c;if(v.y<-.94){vec2 p=w.xz*1.1;float a=fb(p+vec2(t*.22,-t*.15)),b=fb(p*1.8-vec2(t*.2)+a*2.4);c=mix(vec3(.93,.23,.02),vec3(1.,.74,.16),smoothstep(.42,.72,b));c=mix(c,vec3(1.,.95,.6),smoothstep(.74,.86,b));}
else{float h=(v.y+.95)/1.9;c=mix(vec3(1.,.46,.07),vec3(.5,.13,.05),pow(h,.8));c*=.86+.14*sin(t*3.+w.x*3.+w.z);}gl_FragColor=vec4(c,1.);}`,
      }),
      70,
      { nr: 1 },
    );
    const eB = [[0, -1, 1, 0], [0, 1, 1, 0], [-1, 0, 0, 1], [1, 0, 0, 1]].map(([a, b, w]) => [new THREE.BoxGeometry(w ? C.LN : 0.09, 0.05, w ? 0.09 : C.T), 0xffffff, mt(a * (C.LN / 2 - 0.045), 0.012, b * (C.T / 2 - 0.045))]);
    const edges = inst(merge(eB), new THREE.MeshBasicMaterial({ color: 0xff8a24, toneMapped: false }), 70, { nr: 1 });
    /* ---- الجدران والأعمدة ---- */
    {
      const WX = C.HW + 0.42,
        n = Math.ceil((Z1 - Z0) / 4);
      const w = inst(new THREE.BoxGeometry(0.6, 1.0, 3.96), std(0x4a3d50, { flatShading: true }), n * 2, { c: 1 }),
        cap = inst(new THREE.BoxGeometry(0.8, 0.16, 4), std(0x6b5a6c, { flatShading: true }), n * 2),
        po = inst(new THREE.BoxGeometry(1.05, 2.0, 1.05), std(0x40344a, { flatShading: true }), n, { c: 1 }),
        pc = inst(new THREE.BoxGeometry(1.25, 0.18, 1.25), gold, n),
        lt = inst(new THREE.BoxGeometry(0.66, 0.3, 0.06), strip, n, { nr: 1 }),
        low = inst(new THREE.BoxGeometry(0.62, 4, 4), std(0x241a2b), n * 2, { nr: 1 });
      for (let i = 0; i < n; i++)
        [-1, 1].forEach((s, k) => {
          const z = Z0 + i * 4 + 2,
            j = i * 2 + k;
          at(w, j, s * WX, 0.5, z);
          at(cap, j, s * WX, 1.06, z);
          at(low, j, s * WX, -2, z);
          if (i % 2 === 0) {
            const q = i + k;
            at(po, q, s * WX, 1.0, z);
            at(pc, q, s * WX, 2.05, z);
            at(lt, q, s * WX, 1.55, z + 0.54);
          }
        });
      w.count = cap.count = low.count = n * 2;
      po.count = pc.count = lt.count = n - (n % 2);
    }
    /* لهب ورايات: مجموعة صغيرة تتنقل مع الكاميرا */
    const torch = [];
    for (let i = 0; i < 10; i++) torch.push(flame((i % 2 ? 1 : -1) * (C.HW + 0.42), 2.08, 0, 1.35));
    const banT = crown(1),
      ban = [];
    for (let i = 0; i < 6; i++) {
      const s = i % 2 ? 1 : -1,
        g = new THREE.Group();
      add(new THREE.BoxGeometry(1.6, 11, 1.6), std(0x2b2034), 0, 2, 0, { p: g, ns: 1 });
      add(new THREE.PlaneGeometry(1.7, 3.0), new THREE.MeshStandardMaterial({ map: banT, roughness: 0.9, emissive: 0x4a080c }), 0, 3.6, 0.86, { p: g, ns: 1 });
      g.position.x = s * (C.HW + 3.4);
      g.rotation.y = -s * 0.35;
      scene.add(g);
      ban.push(g);
    }
    const lava = new THREE.Mesh(
      new THREE.PlaneGeometry(70, 90),
      new THREE.ShaderMaterial({
        uniforms: { t: uT },
        vertexShader: "varying vec2 v;void main(){vec4 q=modelMatrix*vec4(position,1.);v=q.xz;gl_Position=projectionMatrix*viewMatrix*q;}",
        fragmentShader: `uniform float t;varying vec2 v;${NOISE}void main(){vec2 p=v*.32;float a=fb(p+vec2(t*.05,-t*.03)),b=fb(p*1.9-vec2(t*.04)+a*2.);float k=smoothstep(.54,.8,b);vec3 c=mix(vec3(.045,.02,.05),vec3(.62,.14,.03),k);gl_FragColor=vec4(c,1.);}`,
      }),
    );
    lava.rotation.x = -Math.PI / 2;
    lava.position.y = -3.6;
    scene.add(lava);
    /* ---- العوائق ---- */
    const vc = std(0xffffff, { vertexColors: true, flatShading: true, roughness: 0.7 });
    const bx = (w, h, d, hex, x, y, z) => [new THREE.BoxGeometry(w, h, d), hex, mt(x, y, z)];
    const W0 = C.LN - 0.16,
      BH = C.BH;
    const crate = [bx(W0 - 0.1, BH - 0.14, C.BD * 2 - 0.1, 0x6d5d74, 0, BH / 2, 0), bx(W0, 0.18, C.BD * 2, 0x988699, 0, BH - 0.06, 0), bx(W0, 0.14, C.BD * 2, 0x4a3c50, 0, 0.07, 0)];
    [-1, 1].forEach((s) => crate.push(bx(0.16, BH, C.BD * 2 + 0.02, 0x857287, s * (W0 / 2 - 0.08), BH / 2, 0)));
    crate.push(bx(0.5, 0.5, 0.04, 0xffb21e, 0, BH * 0.52, C.BD), bx(0.3, 0.3, 0.05, 0x3a2f40, 0, BH * 0.52, C.BD + 0.005));
    const boxes = inst(merge(crate), vc, 40, { c: 1 });
    /* الأسطوانة: جسم وشوك وحلقات (تدور)، بمقاسين */
    const roller = (w) => {
      const L = [[new THREE.CylinderGeometry(0.3, 0.3, w - 0.36, 12), 0x5f5568, mt(0, 0, 0, 0, 0, Math.PI / 2)]];
      [-1, 1].forEach((s) => {
        L.push([new THREE.CylinderGeometry(0.4, 0.4, 0.15, 14), 0x8d7f92, mt(s * (w / 2 - 0.13), 0, 0, 0, 0, Math.PI / 2)]);
        L.push([new THREE.CylinderGeometry(0.1, 0.16, 0.16, 8), 0xe2a23a, mt(s * (w / 2 + 0.01), 0, 0, 0, 0, Math.PI / 2)]);
      });
      const n = Math.round((w - 0.5) / 0.36);
      for (let i = 0; i <= n; i++)
        for (let k = 0; k < 3; k++) {
          const a = (k / 3) * TAU + (i % 2) * (TAU / 6),
            x = -(w - 0.6) / 2 + (i / n) * (w - 0.6);
          L.push([new THREE.ConeGeometry(0.075, 0.22, 5), 0xd8ccd8, mt(x, Math.cos(a) * 0.38, Math.sin(a) * 0.38, a, 0, 0)]);
        }
      return merge(L);
    };
    const rolM = std(0xffffff, { vertexColors: true, flatShading: true, roughness: 0.45, metalness: 0.35 });
    const rol = { 1: inst(roller(C.LN - 0.1), rolM, 40, { c: 1 }), 2: inst(roller(C.LN * 2 - 0.1), rolM, 40, { c: 1 }) };
    /* منصة التسريع: أسهم تجري لقدام */
    const pads = inst(
      new THREE.PlaneGeometry(C.LN - 0.3, 1.8).rotateX(-Math.PI / 2),
      new THREE.ShaderMaterial({
        toneMapped: false,
        uniforms: { t: uT },
        vertexShader: "varying vec2 v;void main(){v=uv;gl_Position=projectionMatrix*modelViewMatrix*instanceMatrix*vec4(position,1.);}",
        fragmentShader: `uniform float t;varying vec2 v;void main(){vec2 q=abs(v-.5)*2.;float e=max(q.x,q.y);float y=(1.-v.y)+t*1.5;float k=fract((v.y+t*1.3)*2.6-abs(v.x-.5)*1.7);float a=smoothstep(.0,.06,k)*(1.-smoothstep(.46,.52,k))*step(q.x,.78);
vec3 c=mix(vec3(.24,.12,.03),vec3(1.,.78,.12),a);c=mix(c,vec3(1.,.95,.6),a*smoothstep(.3,.5,k)*.6);if(e>.9)c=vec3(.95,.6,.16);gl_FragColor=vec4(c,1.);}`,
      }),
      24,
      { nr: 1 },
    );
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
      const f = add(new THREE.PlaneGeometry(C.HW * 2, 2), new THREE.MeshStandardMaterial({ map: t, roughness: 0.6 }), 0, 0.012, C.L + 1, { ns: 1 });
      f.rotation.x = -Math.PI / 2;
      const g = new THREE.Group();
      g.position.z = C.L + 1;
      scene.add(g);
      [-1, 1].forEach((s) => {
        add(new THREE.BoxGeometry(0.5, 5, 0.5), gold, s * (C.HW + 0.42), 2.5, 0, { p: g });
        add(new THREE.BoxGeometry(0.9, 0.3, 0.9), strip, s * (C.HW + 0.42), 5.1, 0, { p: g, ns: 1 });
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
      const bm = new THREE.MeshBasicMaterial({ map: bt });
      add(new THREE.PlaneGeometry(C.HW * 2 + 0.6, 1.1), bm, 0, 4.5, 0.05, { p: g, ns: 1 });
      add(new THREE.PlaneGeometry(C.HW * 2 + 0.6, 1.1), bm, 0, 4.5, -0.05, { p: g, ns: 1 }).rotation.y = Math.PI;
    }
    /* ---- الصخرة الوحشية: قطع صخر بشقوق حمم، ووجه يبقى قدام ---- */
    const RR = 2.75,
      bold = new THREE.Group(),
      spin = new THREE.Group(),
      face = new THREE.Group();
    {
      const g = new THREE.IcosahedronGeometry(1, 3),
        p = g.attributes.position,
        r = rng(8),
        A = new THREE.Vector3(),
        cc = [],
        H = {};
      const rad = (v) => {
        const k = v.toArray().map((q) => q.toFixed(3)).join();
        return (H[k] = H[k] || RR * (0.93 + r() * 0.15));
      };
      for (let i = 0; i < p.count; i += 3) {
        const v = [0, 1, 2].map((k) => {
          A.fromBufferAttribute(p, i + k);
          return A.clone().multiplyScalar(rad(A));
        });
        const m = v[0].clone().add(v[1]).add(v[2]).divideScalar(3),
          sh = r() < 0.2 ? 0.84 : 1,
          tone = 0.7 + r() * 0.6;
        v.forEach((q, k) => {
          q.lerp(m, 1 - sh);
          p.setXYZ(i + k, q.x, q.y, q.z);
          cc.push(0.105 * tone, 0.085 * tone, 0.115 * tone);
        });
      }
      g.setAttribute("color", new THREE.Float32BufferAttribute(cc, 3));
      g.computeVertexNormals();
      const m = new THREE.Mesh(g, std(0xffffff, { vertexColors: true, flatShading: true, roughness: 0.82 }));
      m.castShadow = true;
      const core = new THREE.Mesh(new THREE.IcosahedronGeometry(RR * 0.94, 2), new THREE.MeshBasicMaterial({ color: 0xff5a12, toneMapped: false }));
      spin.add(m, core);
      const eyeM = new THREE.MeshBasicMaterial({ color: 0xffb21e, toneMapped: false, side: THREE.DoubleSide }),
        brow = std(0x0d0910, { flatShading: true });
      const shape = (P) => {
        const s = new THREE.Shape();
        P.forEach(([x, y], i) => (i ? s.lineTo(x, y) : s.moveTo(x, y)));
        return new THREE.ShapeGeometry(s);
      };
      const stick = (geo, mm, x, y, k) => {
        const e = new THREE.Mesh(geo, mm),
          z = Math.sqrt(Math.max(0, 1 - x * x - y * y));
        e.position.set(x * RR * k, y * RR * k, z * RR * k);
        e.lookAt(e.position.clone().multiplyScalar(2));
        face.add(e);
        return e;
      };
      [-1, 1].forEach((s) => {
        stick(shape([[-0.62 * s, 0.34], [0.52 * s, -0.16], [0.32 * s, -0.42], [-0.34 * s, -0.36]]), eyeM, -s * 0.36, 0.16, 1.07);
        stick(new THREE.BoxGeometry(1.35, 0.3, 0.34), brow, -s * 0.36, 0.335, 1.07).rotateZ(s * -0.42);
        stick(shape([[-0.09, 0.09], [0.09, 0.09], [0.09, -0.13], [-0.09, -0.13]]), new THREE.MeshBasicMaterial({ color: 0x3a0d02, toneMapped: false, side: THREE.DoubleSide }), -s * 0.33, 0.14, 1.09);
      });
      const T = [];
      for (let i = 0; i <= 8; i++) T.push([-1.05 + i * 0.2625, (i % 2 ? 0.2 : -0.06) + Math.pow((i - 4) / 4, 2) * -0.26]);
      for (let i = 8; i >= 0; i--) T.push([-1.05 + i * 0.2625, (i % 2 ? 0.02 : -0.3) + Math.pow((i - 4) / 4, 2) * -0.2]);
      stick(shape(T), eyeM, 0, -0.27, 1.08);
      face.rotation.x = -0.36;
      bold.add(spin, face);
      const hl = new THREE.Sprite(new THREE.SpriteMaterial({ color: 0xff5a14, transparent: true, opacity: 0.42, blending: THREE.AdditiveBlending, depthWrite: false }));
      hl.scale.setScalar(RR * 3.9);
      hl.position.z = -0.6;
      bold.add(hl);
      bold.userData = { hl, eyeM };
      scene.add(bold);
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
    bold.userData.hl.material.map = dot;
    bold.userData.hl.material.needsUpdate = true;
    /* غبار كتل (نفس أسلوب Low Poly) */
    const PN = mob ? 54 : 96,
      puffM = std(0xb3a09c, { flatShading: true, roughness: 1, emissive: 0x2a1c1c }),
      puff = inst(new THREE.IcosahedronGeometry(1, 0), puffM, PN, { nr: 1 }),
      PF = Array.from({ length: PN }, () => null);
    puff.count = PN;
    let pi = 0;
    for (let i = 0; i < PN; i++) puff.setMatrixAt(i, ZERO), puff.setColorAt(i, col.setScalar(1));
    const cloud = (x, y, z, vx, vy, vz, s, l, tone) => {
      pi = (pi + 1) % PN;
      PF[pi] = { x, y, z, vx, vy, vz, s, l, t: 0, r: Math.random() * 6 };
      puff.setColorAt(pi, col.setScalar(tone || 0.9));
      puff.instanceColor.needsUpdate = true;
    };
    function stepPuffs(dt) {
      for (let i = 0; i < PN; i++) {
        const q = PF[i];
        if (!q) continue;
        q.t += dt;
        const u = q.t / q.l;
        if (u >= 1) {
          PF[i] = null;
          puff.setMatrixAt(i, ZERO);
          continue;
        }
        q.x += q.vx * dt;
        q.y += q.vy * dt;
        q.z += q.vz * dt;
        const s = q.s * (u < 0.25 ? 0.4 + u * 2.4 : 1 - Math.pow((u - 0.25) / 0.75, 1.6));
        at(puff, i, q.x, q.y, q.z, q.r + u, q.r * 2, u, Math.max(0.001, s));
      }
      puff.instanceMatrix.needsUpdate = true;
    }
    /* ---- إشارات الخطر الجاي: أيقونة على كل حارة عند طرف الشاشة ---- */
    const icon = (k) => {
      const c = document.createElement("canvas");
      c.width = c.height = 128;
      const x = c.getContext("2d");
      const F = { jump: "#ff7a18", dodge: "#8f7f98", boost: "#ffc21a" }[k];
      x.fillStyle = "rgba(16,8,18,.82)";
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
    const CS = 1.55,
      CH = window.TFM_CHAR,
      ents = new Map();
    function ent(p) {
      let e = ents.get(p.id);
      if (e) return e;
      const c = CH.build(THREE, { col: p.col, ring: p.col, rr: 0.4, boxing: 0 });
      c.root.scale.setScalar(CS);
      scene.add(c.root);
      const mk = new THREE.Group(),
        sh = new THREE.Shape();
      sh.moveTo(-0.3, 0.24);
      sh.lineTo(0.3, 0.24);
      sh.lineTo(0, -0.2);
      const tri = (k, cl, z) => {
        const m = new THREE.Mesh(new THREE.ShapeGeometry(sh), new THREE.MeshBasicMaterial({ color: cl, toneMapped: false, depthTest: false, transparent: true, fog: false }));
        m.scale.setScalar(k);
        m.position.z = z;
        m.renderOrder = 8 + z;
        mk.add(m);
      };
      tri(1.38, 0xffffff, 0);
      tri(1, p.col, 0.01);
      mk.scale.setScalar(p.me ? 1.1 : 0.7);
      scene.add(mk);
      e = { c, mk, x: p.x, d: p.d, h: 0, dk: 0, sq: 0, py: 0 };
      ents.set(p.id, e);
      return e;
    }
    let shake = 0;
    function drawP(p, dt, t, rk) {
      const e = ent(p),
        c = e.c;
      if (p.dead) {
        const k = p.dead;
        if (!e.dk) {
          e.dk = 1;
          e.sp = 0;
          e.fz = Math.random() * 2 - 1;
          if (k < 1 && !RM) shake = Math.max(shake, p.me ? 0.5 : 0.15);
          if (p.why === "rock" && k < 1) for (let i = 0; i < 10; i++) cloud(p.x + rnd(0.7), 0.3, p.d + rnd(0.5), rnd(2.4), 1 + Math.random() * 2, 1 + Math.random() * 3, 0.4 + Math.random() * 0.3, 0.8);
        }
        e.mk.visible = c.ring.visible = c.disc.visible = false;
        if (p.why === "rock") {
          /* انفرش تحت الصخرة (كرتوني) */
          const s = Math.max(0.05, 1 - k * 9);
          c.root.visible = k < 1.6;
          c.root.position.set(p.x, 0.02, p.d);
          c.root.scale.set(CS * (1 + (1 - s) * 0.45), CS * s, CS * (1 + (1 - s) * 0.45));
          c.root.rotation.set(0, e.h, 0);
          CH.drive(THREE, c, { v: 0, air: 0, vy: 0, punch: 0, hit: 1, win: 0 }, dt);
        } else {
          const y = -0.5 * 17 * k * k;
          c.root.visible = y > -1.9;
          c.root.position.set(p.x, y, p.d + Math.min(0.5, k * 1.6));
          c.root.scale.setScalar(CS);
          c.root.rotation.set(k * 2.2, e.h, e.fz * k * 2);
          CH.drive(THREE, c, { v: 0, air: 1, vy: -6 + Math.sin(t * 22) * 5, punch: 0, hit: 0.7, win: 0 }, dt);
          if (y < -1.2 && !e.sp && k < 1.2) {
            e.sp = 1;
            for (let i = 0; i < (mob ? 22 : 44); i++) sparks.put(p.x + rnd(0.5), -1.2, p.d + 0.3 + rnd(0.4), rnd(1.6), 4 + Math.random() * 5, rnd(1.6), 0.6 + Math.random() * 0.5, 1, 0.45 + Math.random() * 0.3, 0.1, 11);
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
      const k = p.me ? 1 : 1 - Math.exp(-dt * 13);
      e.x += (p.x - e.x) * k;
      e.d += (p.d - e.d) * k + (p.me ? 0 : p.v * dt * (1 - k));
      const y = p.y || 0,
        air = y > 0.001,
        vy = air ? (y - e.py) / Math.max(dt, 1e-3) : 0;
      if (!air && e.air) {
        e.sq = 0.22;
        for (let i = 0; i < 5; i++) cloud(e.x + rnd(0.25), 0.08, e.d + rnd(0.2), rnd(1.4), 0.4, rnd(1.2), 0.15, 0.4, 1.05);
      } else if (air && !e.air) e.sq = -0.14;
      e.air = air;
      e.py = y;
      e.sq *= Math.exp(-dt * 11);
      const run = p.v > 0.6;
      /* نفض غبار ورا القدمين، وشرر ذهبي وقت التسريع */
      if (run && !air && Math.random() < dt * (p.bst ? 26 : 9)) cloud(e.x + rnd(0.2), 0.07, e.d - 0.35, rnd(0.4), 0.35, -0.8, 0.1 + Math.random() * 0.08, 0.42, 1.1);
      if (p.bst && Math.random() < 0.8) sparks.put(e.x + rnd(0.3), 0.15 + Math.random() * 1.2, e.d - 0.2, rnd(0.3), 0.2, -2.5, 0.35, 1, 0.75, 0.15, 0);
      const hit = p.ht >= 0 && p.ht < 0.7;
      if (p.ht >= 0 && p.ht < 0.25 && !e.hz) {
        e.hz = 1;
        for (let i = 0; i < 16; i++) sparks.put(e.x, 1, e.d + 0.2, rnd(3.4), 1 + Math.random() * 3.5, rnd(3), 0.35 + Math.random() * 0.25, 1, 0.9, 0.4, 9);
        wave(e.x, e.d, 0xffffff, 1.2);
        if (!RM && p.me) shake = Math.max(shake, 0.3);
      } else if (p.ht > 0.4) e.hz = 0;
      const pk = p.pn >= 0 && p.pn < 0.4 ? Math.sin(Math.min(1, p.pn / 0.4) * Math.PI) : 0;
      const tgH = run ? Math.atan2(p.vx * 0.8, Math.max(2, p.v)) : 0;
      e.h += (tgH - e.h) * (1 - Math.exp(-dt * 12));
      const tr = p.trp ? Math.sin(t * 24) * 0.1 : 0,
        wj = p.win ? Math.abs(Math.sin(t * 6)) * 0.45 : 0;
      c.root.position.set(e.x, y + wj, e.d);
      c.root.rotation.set((hit ? 0.28 * (1 - p.ht / 0.7) : 0) + (p.trp ? 0.3 : 0), e.h, tr, "YXZ");
      c.root.scale.set(CS * (1 + e.sq * 0.6), CS * (1 - e.sq), CS * (1 + e.sq * 0.6));
      CH.drive(THREE, c, { v: Math.min(3.1, p.v / CS), air, vy: vy / CS, punch: pk, hit: hit ? 1 - p.ht / 0.7 : p.trp ? 0.6 : 0, win: p.win || (p.fin && p.v < 1) ? 1 : 0, look: 0 }, dt);
      c.ring.visible = c.disc.visible = true;
      c.ring.position.y = (0.02 - y - wj) / CS + 0.014;
      c.disc.position.y = (0.02 - y - wj) / CS + 0.01;
      e.mk.visible = true;
      e.mk.position.set(e.x, y + wj + 2.28 + (p.me ? Math.sin(t * 5) * 0.06 : 0), e.d);
      e.mk.quaternion.copy(camera.quaternion);
    }
    /* ---- بناء المسار من الـseed (مرة لكل جولة) ---- */
    let sd = -1,
      OB = [],
      rowsD = [];
    function build(seed) {
      sd = seed;
      OB = seed ? SIM.course(seed) : [];
      rowsD = [...new Set(OB.map((o) => o.d))];
      const pit = new Set(OB.filter((o) => o.k === "pit").map((o) => o.d + "|" + o.l)),
        r = rng((seed % 9973) + 7);
      let n = 0,
        a = 0,
        b = 0,
        q = 0;
      for (let z = Z0; z < Z1; z += C.T)
        for (let l = 0; l < 4; l++) {
          if (pit.has(z + "|" + l)) continue;
          at(tiles, n, SIM.lx(l), -0.25, z);
          tiles.setColorAt(n++, col.setScalar(0.84 + r() * 0.3));
        }
      tiles.count = n;
      OB.forEach((o) => {
        if (o.k === "pit") at(pits, a, o.x, -0.951, o.d), at(edges, a++, o.x, 0, o.d);
        else if (o.k === "box") at(boxes, b++, o.x, 0, o.d);
        else if (o.k === "pad") at(pads, q++, o.x, 0.016, o.d);
      });
      pits.count = edges.count = a;
      boxes.count = b;
      pads.count = q;
      [tiles, pits, edges, boxes, pads].forEach((m) => (m.instanceMatrix.needsUpdate = true));
      if (tiles.instanceColor) tiles.instanceColor.needsUpdate = true;
      const R = OB.filter((o) => o.k === "rol");
      [1, 2].forEach((w) => (rol[w].count = R.filter((o) => o.w === w).length));
      PF.forEach((_, i) => ((PF[i] = null), puff.setMatrixAt(i, ZERO)));
    }
    function rollers(ts, dt) {
      const n = { 1: 0, 2: 0 };
      OB.forEach((o) => {
        if (o.k !== "rol") return;
        const x = SIM.rx(o, ts);
        at(rol[o.w], n[o.w]++, x, 0.42, o.d, -ts * 4.4);
      });
      rol[1].instanceMatrix.needsUpdate = rol[2].instanceMatrix.needsUpdate = true;
    }
    function burst(k, x, d, o) {
      if (k === "boost") {
        wave(x, d, 0xffc21a, 2);
        for (let i = 0; i < 18; i++) sparks.put(x + rnd(0.6), 0.1, d + rnd(0.6), rnd(1.5), 1.5 + Math.random() * 2.5, 1 + Math.random() * 2, 0.4, 1, 0.8, 0.2, 5);
      } else if (k === "trip" || k === "bump") {
        for (let i = 0; i < 10; i++) cloud(x + rnd(0.4), 0.3 + Math.random() * 0.5, d + 0.3, rnd(2), 0.6 + Math.random(), rnd(1), 0.22, 0.5, 1.1);
        for (let i = 0; i < 10; i++) sparks.put(x, 0.6, d + 0.3, rnd(2.6), 1 + Math.random() * 2.5, rnd(2), 0.3, 1, 0.85, 0.5, 9);
        if (!RM) shake = Math.max(shake, 0.28);
      }
    }
    /* ---- الكاميرا ---- */
    let W = 0,
      H = 0,
      TC = -1,
      fz = 0,
      fx = 0,
      kz = 0,
      AH = 8;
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
      camera.aspect = w / h;
      const tall = w / h < 1,
        el = ((tall ? 47 : 29) * Math.PI) / 180;
      AH = tall ? 8.6 : 7.2;
      camera.fov = tall ? 52 : 46;
      const top = tall ? 64 : 34,
        bot = tall ? 128 : 0,
        free = Math.max(140, h - top - bot),
        pts = [];
      /* لازم يبان: طرفي المسار قدام اللاعب بـ AH متر، والصخرة وراه */
      [-1, 1].forEach((s) => pts.push(new THREE.Vector3(s * (C.HW + (tall ? 0 : 0.7)), 0, AH)));
      pts.push(new THREE.Vector3(0, tall ? 4.4 : 4.9, -8), new THREE.Vector3(0, 0, AH));
      const q = new THREE.Vector3();
      let off = 0;
      look.set(0, 0, 0);
      camera.clearViewOffset();
      for (let d = 9; d < 60; d += 0.25) {
        base.set(0, Math.sin(el) * d, Math.cos(el) * d);
        if (base.z < AH + 1.5) continue;
        camera.position.copy(base);
        camera.lookAt(look);
        camera.updateMatrixWorld();
        camera.updateProjectionMatrix();
        let a = 9,
          b = -9,
          ok = 1;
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
      scene.fog.far = cd + 27;
    }
    const Q = { t: 0, n: 0, cost: 0 };
    let lrk = 0;
    function update(s) {
      const dt = s.dt,
        t = performance.now() / 1000;
      resize();
      uT.value = (uT.value + dt) % 1000;
      if (s.seed !== sd) build(s.seed);
      const F = s.foc || { d: 0, x: 0 };
      if (Math.abs(F.d - fz) > 14) kz = 0;
      const jump = Math.abs(F.d - fz) > 40;
      /* تتبع ناعم: سريع على اللاعب، وانتقال هادي لو تغيّر الهدف */
      kz += ((Math.abs(F.d - fz) < 0.6 ? 1 : 0) - kz) * Math.min(1, dt * 3);
      fz = jump ? F.d : fz + (F.d - fz) * (1 - Math.exp(-dt * (6 + kz * 16)));
      fx += (F.x * (TC || camera.aspect < 1 ? 0.12 : 0.22) - fx) * (1 - Math.exp(-dt * 5));
      sun.position.set(-5, 15, fz + 7);
      sun.target.position.set(0, 0, fz);
      rim.position.set(2, 5, fz - 12);
      rim.target.position.set(0, 0.5, fz);
      lava.position.z = fz - 8;
      /* المشاعل والرايات تتنقل مع المشهد */
      const b8 = Math.floor((fz + 6 - Z0) / 8);
      torch.forEach((f, i) => (f.position.z = Z0 + 2 + (b8 - (i >> 1)) * 8));
      const b16 = Math.floor((fz + 2) / 12);
      ban.forEach((g, i) => (g.position.z = (b16 - (i >> 1)) * 12));
      rollers(s.ts, dt);
      /* الصخرة */
      const z = s.show ? s.rock - 1.25 : -9,
        mvd = Math.max(0, Math.min(1, z - lrk));
      lrk = z;
      bold.position.set(0, RR - 0.1 + Math.abs(Math.sin(z * 0.9)) * 0.09 * (mvd > 0 ? 1 : 0), z);
      spin.rotation.x += mvd / RR;
      face.rotation.z = Math.sin(t * 5) * 0.045;
      face.rotation.x = -0.36 + Math.sin(t * 3.2) * 0.05;
      const gp = Math.max(0, F.d - s.rock);
      bold.userData.hl.material.opacity = 0.3 + Math.sin(t * 7) * 0.06;
      bold.userData.eyeM.color.setRGB(1, 0.62 + Math.sin(t * 9) * 0.1, 0.12);
      if (mvd > 0 && gp < 22) {
        const n = (mob ? 20 : 40) * dt;
        for (let j = 0; j < n || Math.random() < n - Math.floor(n); j++) {
          if (j > 3) break;
          const sd1 = Math.random() < 0.5 ? -1 : 1;
          cloud(sd1 * (1.6 + Math.random() * 1.5), 0.3, z + 0.6 - Math.random() * 1.6, sd1 * (0.7 + Math.random()), 0.7 + Math.random() * 1.1, 1.5, 0.45 + Math.random() * 0.6, 0.9 + Math.random() * 0.5, 0.75 + Math.random() * 0.35);
        }
        if (Math.random() < 0.6) sparks.put(rnd(1.6), 0.15, z + 1.7, rnd(2), 1.4 + Math.random() * 2.4, 3 + Math.random() * 2, 0.4 + Math.random() * 0.3, 1, 0.5, 0.1, 6);
        if (!RM) shake = Math.max(shake, 0.12 * Math.max(0, 1 - gp / 8));
      }
      const ids = new Set();
      s.P.forEach((p) => (ids.add(p.id), drawP(p, dt, t, s.rock)));
      ents.forEach((e, id) => {
        if (ids.has(id)) return;
        scene.remove(e.c.root, e.mk);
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
      sparks.step(dt);
      dust.step(dt);
      stepPuffs(dt);
      waves.forEach((w) => {
        const u = w.userData;
        u.t += dt / 0.45;
        w.visible = u.t < 1;
        if (w.visible) w.scale.setScalar(0.4 + u.t * 1.5 * u.k), (w.material.opacity = (1 - u.t) * 0.7);
      });
      shake *= Math.exp(-dt * 6);
      camera.position.set(base.x + fx + rnd(shake * 0.35), base.y + rnd(shake * 0.35), fz + base.z);
      look.set(fx, 0, fz);
      camera.lookAt(look);
      camera.updateMatrixWorld();
      renderer.render(scene, camera);
      /* جودة تلقائية: الدقة، ثم الظلال كل إطارين، ثم بدونها */
      Q.t += dt;
      Q.n++;
      if (Q.t > 1.2) {
        const fps = Q.n / Q.t;
        Q.t = Q.n = 0;
        if (fps < 46 && !document.hidden) {
          if (pr > 0.75) renderer.setPixelRatio((pr = Math.max(0.75, pr * 0.82))), renderer.setSize(W, H, false), renderer.render(scene, camera);
          else if (renderer.shadowMap.enabled && fps < 34) {
            sun.castShadow = false;
            renderer.shadowMap.enabled = false;
          }
        }
      }
    }
    return {
      update,
      burst,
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
  window.RUN3D = { create };
})();
