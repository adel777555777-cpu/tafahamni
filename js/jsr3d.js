/* جسر الحمم — المشهد ثلاثي الأبعاد (Three.js r158)
   الماب بالعرض: منصة البداية يسار، بوابة النهاية يمين، ولكل لاعب طريق من 3 مسارات فوق الحمم.
   القطعة تطلع كهولوجرام قدام صاحبها: لحاله؟ تنزل بلوكاتها وتثبت ويمشي عليها. تكررت؟ تتكسر وتطيح بالحمم.
   الحسم كله من منطق اللعبة؛ هنا الرسم بس. */
(function () {
  "use strict";
  const TAU = Math.PI * 2;
  const CX = 1.55, /* طول الخطوة */
    CZ = 0.92, /* عرض المسار */
    BH = 0.42, /* سماكة البلوكة */
    GAP = 0.72; /* بين طريق وطريق */
  function rng(s) {
    return () => {
      s |= 0;
      s = (s + 0x6d2b79f5) | 0;
      let t = Math.imul(s ^ (s >>> 15), 1 | s);
      t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
  }
  function create(THREE, canvas, opt) {
    const { TM: T, LEN, SH } = opt.G;
    const mob = matchMedia("(pointer:coarse)").matches || Math.min(screen.width, screen.height) < 700;
    const lowFx = matchMedia("(prefers-reduced-motion: reduce)").matches;
    const renderer = new THREE.WebGLRenderer({ canvas, antialias: false, powerPreference: "high-performance" });
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, mob ? 1.5 : 1.75));
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.05;
    renderer.shadowMap.enabled = true;
    renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    const scene = new THREE.Scene();
    scene.background = new THREE.Color(0x140806);
    scene.fog = new THREE.Fog(0x1a0a06, 46, 95);
    const camera = new THREE.PerspectiveCamera(27, 1, 1, 160);
    /* p112: أجواء الماب */
    window.TFM_SCN && window.TFM_SCN(THREE, scene, "lava", { r: 16 });
    const V3 = (x, y, z) => new THREE.Vector3(x, y, z);
    const M = (c, o) => new THREE.MeshStandardMaterial(Object.assign({ color: c, roughness: 0.8 }, o || {}));
    const ctex = (w, h, fn, rep) => {
      const c = document.createElement("canvas");
      c.width = w;
      c.height = h;
      fn(c.getContext("2d"), w, h);
      const t = new THREE.CanvasTexture(c);
      t.colorSpace = THREE.SRGBColorSpace;
      if (rep) {
        t.wrapS = t.wrapT = THREE.RepeatWrapping;
        t.repeat.set(rep[0], rep[1]);
      }
      return t;
    };

    /* الإضاءة */
    scene.add(new THREE.HemisphereLight(0xc2ccff, 0x7a2c12, 0.95));
    const key = new THREE.DirectionalLight(0xfff0de, 2.9);
    key.position.set(-5, 12, 6);
    key.castShadow = true;
    key.shadow.mapSize.set(mob ? 1024 : 2048, mob ? 1024 : 2048);
    key.shadow.bias = -0.0005;
    key.shadow.normalBias = 0.03;
    Object.assign(key.shadow.camera, { left: -17, right: 17, top: 13, bottom: -13, near: 1, far: 60 });
    scene.add(key);
    scene.add(key.target);
    const lavaL = new THREE.PointLight(0xff6a1a, mob ? 0 : 40, 40, 1.3);
    scene.add(lavaL);

    const CS = 1.72,
      LVY = -1.2;
    const K = window.TFM_CINE(THREE, { renderer, scene, camera, mob, RM: lowFx, sun: key, exposure: 1.0 });
    /* الحمم: قشرة داكنة وشقوق متوهجة، أهدى بعيد عن الجسور */
    const NO = `float h(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453);}float n(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h(i),h(i+vec2(1,0)),f.x),mix(h(i+vec2(0,1)),h(i+vec2(1,1)),f.x),f.y);}float fb(vec2 p){return n(p)*.55+n(p*2.1+3.)*.3+n(p*4.3+7.)*.15;}`;
    const lava = new THREE.Mesh(
      new THREE.PlaneGeometry(120, 140),
      new THREE.ShaderMaterial({
        uniforms: { t: K.uT, uL: K.uL, cz: { value: 0 } },
        vertexShader: "varying vec3 w;void main(){vec4 q=modelMatrix*vec4(position,1.);w=q.xyz;gl_Position=projectionMatrix*viewMatrix*q;}",
        fragmentShader: `uniform float t,uL,cz;varying vec3 w;${NO}void main(){vec2 p=w.xz*.42;float a=fb(p*.9+vec2(t*.05,-t*.035)),b=fb(p*2.1-vec2(t*.04,-t*.03)+a*2.6),r=fb(p*5.+b*2.);float q=b*.8+r*.25;vec3 c=mix(mix(vec3(.13,.065,.06),vec3(.3,.19,.175),fb(p*9.)),vec3(.8,.17,.02),smoothstep(.56,.8,q));c=mix(c,vec3(1.,.6,.12),smoothstep(.72,.88,q));float d=length(vec2(w.x*.8,cz-w.z));c=mix(c,vec3(.09,.03,.03),smoothstep(12.,34.,d)*.92);gl_FragColor=vec4(uL>.5?pow(c,vec3(2.2))*1.35:c,1.);}`,
      }),
    );
    lava.rotation.x = -Math.PI / 2;
    lava.position.set(0, LVY, 0);
    scene.add(lava);

    lava.material.uniforms.cz.value = 2;
    const rr = rng(8),
      XW = LEN * CX, /* طول الطريق */
      X = (c) => (c - LEN / 2) * CX,
      GL = K.glowC;

    /* ---------------- الخامات ---------------- */
    const stoneM = K.world(K.stone("wall", 0xe0d2ce), 0.45),
      capM = K.world(K.stone("slab", new THREE.Color(1.3, 1.24, 1.2)), 0.42),
      rockM = K.stone("rock", new THREE.Color(1.25, 1.12, 1.08)),
      goldM = new THREE.MeshStandardMaterial({ color: 0xffc65a, metalness: 0.8, roughness: 0.32, envMapIntensity: 2, emissive: 0x6a3c08, emissiveIntensity: 0.55 }),
      darkM = new THREE.MeshStandardMaterial({ color: 0x2a2226, metalness: 0.7, roughness: 0.45, envMapIntensity: 1.3 });
    const bev = (w, h, d, b) => {
      const s = new THREE.Shape(),
        x = w / 2 - b,
        z = d / 2 - b,
        q = 0.07;
      s.moveTo(-x + q, -z);
      s.lineTo(x - q, -z);
      s.quadraticCurveTo(x, -z, x, -z + q);
      s.lineTo(x, z - q);
      s.quadraticCurveTo(x, z, x - q, z);
      s.lineTo(-x + q, z);
      s.quadraticCurveTo(-x, z, -x, z - q);
      s.lineTo(-x, -z + q);
      s.quadraticCurveTo(-x, -z, -x + q, -z);
      const g = new THREE.ExtrudeGeometry(s, { depth: h - b * 2, bevelEnabled: true, bevelSize: b, bevelThickness: b, bevelSegments: 2, curveSegments: 3 });
      g.rotateX(-Math.PI / 2);
      g.translate(0, -h + b, 0);
      g.computeVertexNormals();
      return g;
    };
    const voidG = bev(CX - 0.1, 0.14, CZ - 0.1, 0.03),
      voidM = new THREE.MeshStandardMaterial({ color: 0x3a2f38, metalness: 0.55, roughness: 0.34, envMapIntensity: 1.5 });
    const slabG = bev(CX - 0.07, BH, CZ - 0.07, 0.05),
      /* إطار مضيء محفور بوجه البلوكة */
      inlG = (() => {
        const s = new THREE.Shape(),
          p = new THREE.Path(),
          x = CX / 2 - 0.17,
          z = CZ / 2 - 0.15,
          w = 0.085;
        s.moveTo(-x, -z), s.lineTo(x, -z), s.lineTo(x, z), s.lineTo(-x, z), s.closePath();
        p.moveTo(-x + w, -z + w), p.lineTo(-x + w, z - w), p.lineTo(x - w, z - w), p.lineTo(x - w, -z + w), p.closePath();
        s.holes.push(p);
        const g = new THREE.ShapeGeometry(s);
        g.rotateX(-Math.PI / 2);
        return g;
      })();

    /* ---------------- المحيط ---------------- */
    {
      const n = mob ? 46 : 74,
        im = new THREE.InstancedMesh(K.orb(6, (x, y, z) => [0.72 + K.f3(x * 2 + 5, y * 2, z * 2, 4) * 0.62, 0]), rockM, n),
        o = new THREE.Object3D();
      for (let i = 0; i < n; i++) {
        /* جدار صخري بالخلف، وصخور على الأطراف وقدام */
        const back = i < n * 0.55,
          k = back ? 2.2 + rr() * 2.6 : 1 + rr() * 1.9;
        if (back) o.position.set((i / (n * 0.55) - 0.5) * 78 + rr() * 2, LVY + rr() * 1.4, -13.5 - rr() * 9);
        else {
          const sd = i % 2 ? 1 : -1;
          o.position.set(sd * (XW / 2 + 8.5 + rr() * 11), LVY - 0.5, -9 + rr() * 22);
        }
        o.rotation.set(rr() * 0.5, rr() * TAU, rr() * 0.5);
        o.scale.set(k * 1.15, k * (back ? 1.1 + rr() * 0.9 : 0.8 + rr() * 0.5), k);
        o.updateMatrix();
        im.setMatrixAt(i, o.matrix);
      }
      im.receiveShadow = im.castShadow = true;
      im.frustumCulled = false;
      scene.add(im);
    }
    /* شلالات حمم بين الصخور */
    const fallM = new THREE.ShaderMaterial({
      transparent: true,
      depthWrite: false,
      uniforms: { t: K.uT, uL: K.uL },
      vertexShader: "varying vec2 v;void main(){v=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}",
      fragmentShader: `uniform float t,uL;varying vec2 v;${NO}void main(){float a=fb(vec2(v.x*5.,v.y*3.+t*1.3)),b=fb(vec2(v.x*11.+a*2.,v.y*5.+t*2.1));float e=smoothstep(0.,.28,v.x)*smoothstep(1.,.72,v.x);vec3 c=mix(vec3(.75,.1,.01),vec3(1.,.55,.1),smoothstep(.35,.6,a));c=mix(c,vec3(1.,.9,.5),smoothstep(.55,.78,b));gl_FragColor=vec4(uL>.5?pow(c,vec3(2.2))*2.4:c,e*(.75+.25*b));}`,
    });
    [-19, -6.5, 9, 21].forEach((x, i) => {
      const m = new THREE.Mesh(new THREE.PlaneGeometry(2.2 + (i % 2) * 0.9, 9), fallM);
      m.position.set(x, 2.9, -12.6 - (i % 2));
      scene.add(m);
    });
    /* لهب المشاعل */
    const flM = new THREE.ShaderMaterial({
        transparent: true,
        depthWrite: false,
        blending: THREE.AdditiveBlending,
        uniforms: { t: K.uT, uL: K.uL },
        vertexShader: "varying vec2 v;varying float s;void main(){v=uv;s=modelMatrix[3].x*3.+modelMatrix[3].z;vec4 p=modelViewMatrix*vec4(0.,0.,0.,1.);p.xy+=position.xy;gl_Position=projectionMatrix*p;}",
        fragmentShader: `uniform float t,uL;varying vec2 v;varying float s;${NO}void main(){vec2 p=v*2.-1.;float n=fb(vec2(p.x*2.2+s,p.y*1.7-t*2.6+s));p.x+=(n-.5)*.7*(v.y+.1);float w=mix(.62,.02,pow(v.y,.8));float f=smoothstep(w,w*.25,abs(p.x))*smoothstep(0.,.12,v.y)*smoothstep(1.,.45,v.y+(n-.5)*.5);vec3 c=mix(vec3(1.,.22,.02),vec3(1.,.82,.35),f*smoothstep(.85,.1,v.y));gl_FragColor=vec4((uL>.5?pow(c,vec3(2.2))*3.2:c)*f,f);}`,
      }),
      flG = new THREE.PlaneGeometry(1.15, 1.8);
    flG.translate(0, 0.76, 0);
    function torch(g, x, y, z) {
      const p = new THREE.Mesh(new THREE.CylinderGeometry(0.26, 0.34, 0.95, 8), stoneM),
        b = new THREE.Mesh(new THREE.CylinderGeometry(0.4, 0.22, 0.3, 12), goldM),
        f = new THREE.Mesh(flG, flM);
      p.position.set(x, y + 0.47, z);
      b.position.set(x, y + 1.08, z);
      f.position.set(x, y + 1.12, z);
      f.renderOrder = 5;
      p.castShadow = b.castShadow = true;
      g.add(p, b, f);
    }

    const O = new THREE.Object3D(),
      cells = (s) => {
        const L = [];
        for (let i = 0; i < (s || "").length; i += 2) L.push([parseInt(s[i], 36), +s[i + 1]]);
        return L;
      },
      ease = (u) => (u <= 0 ? 0 : u >= 1 ? 1 : u * u * (3 - 2 * u)),
      GO = new THREE.Color(0x5dff9a),
      BAD = new THREE.Color(0xff3024);
    const put = (im, i, x, y, z, rx, rz, s) => {
      O.position.set(x, y, z);
      O.rotation.set(rx || 0, 0, rz || 0);
      O.scale.setScalar(s == null ? 1 : s);
      O.updateMatrix();
      im.setMatrixAt(i, O.matrix);
    };
    /* ---------------- المنصات وبوابة النهاية ---------------- */
    const stage = new THREE.Group();
    scene.add(stage);
    let nR = 0;
    const roadZ = (i, n) => ((n - 1) / 2 - i) * (CZ * 3 + GAP); /* 0 = الأقرب للكاميرا */
    const block = (w, h, d, x, y, z) => {
      const m = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), [stoneM, stoneM, capM, stoneM, stoneM, stoneM]);
      m.position.set(x, y - h / 2, z);
      m.castShadow = m.receiveShadow = true;
      stage.add(m);
      return m;
    };
    const trim = (w, d, x, y, z) => {
      const m = new THREE.Mesh(new THREE.BoxGeometry(w, 0.1, d), goldM);
      m.position.set(x, y, z);
      m.castShadow = true;
      stage.add(m);
    };
    const flagT = ctex(256, 128, (x, w, h) => {
      for (let a = 0; a < 8; a++) for (let c = 0; c < 4; c++) (x.fillStyle = (a + c) % 2 ? "#f6f1e6" : "#17120f"), x.fillRect((a * w) / 8, (c * h) / 4, w / 8, h / 4);
    });
    const roads = [];
    function build(P, me) {
      const key = P.map((p) => p.pid).join() + me;
      if (build.k === key) return;
      build.k = key;
      stage.clear();
      roads.length = 0;
      nR = P.length;
      const D = nR * (CZ * 3 + GAP) + 0.9;
      /* البداية (يسار) */
      const sx = X(0) - CX * 0.5;
      block(4.2, 3, D, sx + CX - 2.1, 0, 0);
      trim(0.12, D + 0.1, sx + CX, -0.03, 0);
      block(1, 1.2, D + 0.2, sx + CX - 4.5, 0.75, 0);
      trim(1.12, D + 0.32, sx + CX - 4.5, 0.75, 0);
      torch(stage, sx + CX - 4.4, 0.75, -D / 2 + 0.5);
      torch(stage, sx + CX - 4.4, 0.75, D / 2 - 0.5);
      /* النهاية (يمين) */
      const ex = X(LEN) - CX / 2;
      block(5, 3, D, ex + 2.5, 0, 0);
      trim(0.12, D + 0.1, ex, -0.03, 0);
      const ck = new THREE.Mesh(new THREE.PlaneGeometry(1.2, D - 0.2), new THREE.MeshStandardMaterial({ map: flagT.clone(), roughness: 0.55 }));
      ck.material.map.wrapS = ck.material.map.wrapT = THREE.RepeatWrapping;
      ck.material.map.repeat.set(0.25, D / 4.8);
      ck.rotation.x = -Math.PI / 2;
      ck.position.set(ex + 0.72, 0.012, 0);
      ck.receiveShadow = true;
      stage.add(ck);
      /* البوابة: عمودين وقوس ذهبي وراية شطرنج */
      [-1, 1].forEach((s) => {
        const z = s * (D / 2 - 0.45);
        const c = new THREE.Mesh(new THREE.BoxGeometry(0.8, 3.4, 0.8), stoneM);
        c.position.set(ex + 2.2, 1.7, z);
        c.castShadow = true;
        stage.add(c);
        [0.1, 3.35].forEach((y) => {
          const t = new THREE.Mesh(new THREE.BoxGeometry(1, 0.22, 1), goldM);
          t.position.set(ex + 2.2, y, z);
          t.castShadow = true;
          stage.add(t);
        });
        torch(stage, ex + 4.3, 0, z);
      });
      const bm = new THREE.Mesh(new THREE.BoxGeometry(0.42, 0.5, D - 0.6), darkM);
      bm.position.set(ex + 2.2, 3.55, 0);
      bm.castShadow = true;
      stage.add(bm);
      const fl = new THREE.Mesh(new THREE.PlaneGeometry(D - 1.4, 0.85), new THREE.MeshStandardMaterial({ map: flagT.clone(), side: THREE.DoubleSide, roughness: 0.8 }));
      fl.material.map.wrapS = THREE.RepeatWrapping;
      fl.material.map.repeat.set(D / 5, 1);
      fl.rotation.y = -Math.PI / 2;
      fl.position.set(ex + 1.98, 2.88, 0);
      stage.add(fl);
      /* الطرق: عارضتين حجر بحافة ذهبية، وبينهم 3 مسارات مفتوحة على الحمم */
      const ord = P.slice().sort((a, b) => (b.pid === me) - (a.pid === me));
      ord.forEach((p, i) => {
        const z = roadZ(i, nR),
          col = new THREE.Color(build.col(p.t)),
          hex = col.getHex(),
          L = XW - CX;
        [-1, 1].forEach((s) => {
          const zz = z + s * (CZ * 1.5 + 0.13);
          const b = new THREE.Mesh(new THREE.BoxGeometry(L, 0.42, 0.22), stoneM);
          b.position.set(0, -0.32, zz);
          b.castShadow = b.receiveShadow = true;
          const e = new THREE.Mesh(new THREE.BoxGeometry(L, 0.06, 0.1), new THREE.MeshBasicMaterial({ color: GL(hex, 1.25), toneMapped: false }));
          e.position.set(0, -0.1, zz);
          stage.add(b, e);
          /* دعامات تنزل بالحمم كل 3 خطوات */
          for (let c = 2; c < LEN; c += 3) {
            const q = new THREE.Mesh(new THREE.CylinderGeometry(0.13, 0.2, 1.4, 7), stoneM);
            q.position.set(X(c), -1.05, zz);
            stage.add(q);
          }
        });
        /* الخانات الفاضية: ألواح بركانية غامقة تبان بينها الحمم، وعلامة ذهبية كل 5 خطوات */
        const pn = new THREE.InstancedMesh(voidG, voidM, (LEN - 1) * 3);
        for (let c = 1, k = 0; c < LEN; c++)
          for (let r = 0; r < 3; r++, k++) {
            put(pn, k, X(c), -0.3, z + (r - 1) * CZ);
            pn.setColorAt(k, new THREE.Color(0xffffff).lerp(col, 0.35).multiplyScalar(c % 5 === 0 ? 1.9 : 1));
          }
        pn.receiveShadow = true;
        pn.frustumCulled = false;
        stage.add(pn);
        for (let c = 5; c < LEN; c += 5)
          [-1, 1].forEach((s) => {
            const m = new THREE.Mesh(new THREE.OctahedronGeometry(0.16), goldM);
            m.position.set(X(c) + CX / 2, 0, z + s * (CZ * 1.5 + 0.13));
            m.castShadow = true;
            stage.add(m);
          });
        /* بلوكات الطريق */
        const mk = (g, m, n) => {
          const q = new THREE.InstancedMesh(g, m, n);
          q.frustumCulled = false;
          q.count = 0;
          stage.add(q);
          return q;
        };
        const slab = mk(slabG, K.world(K.stone("rock", new THREE.Color(3.1, 2.85, 2.6)), 0.8), 80),
          inl = mk(inlG, new THREE.MeshBasicMaterial({ color: GL(hex, 1.5), toneMapped: false }), 80);
        slab.castShadow = slab.receiveShadow = true;
        /* الهولوجرام */
        const hM = new THREE.MeshBasicMaterial({ color: GL(hex, 1), transparent: true, opacity: 0.4, depthWrite: false, toneMapped: false }),
          hE = new THREE.MeshBasicMaterial({ color: GL(hex, 2), transparent: true, opacity: 0.95, depthWrite: false, toneMapped: false }),
          holo = mk(slabG, hM, 6),
          hol2 = mk(inlG, hE, 6);
        holo.renderOrder = 3;
        hol2.renderOrder = 4;
        roads.push({ pid: p.pid, z, col, hex, slab, inl, holo, hol2, hM, hE, done: "" });
      });
      K.tune(stage, { basic: 1 });
    }

    /* ---------------- الشخصيات ---------------- */
    const chars = new Map();
    function mkC(col, pid) {
      const c = window.TFM_CHAR.build(THREE, { pid, col, ring: col, rr: 0.36, boxing: 0 });
      K.hero(c);
      c.root.scale.setScalar(CS);
      const ar = new THREE.Mesh(new THREE.ConeGeometry(0.15, 0.25, 4), new THREE.MeshBasicMaterial({ color: GL(new THREE.Color(col).getHex(), 1.6), toneMapped: false }));
      ar.rotation.x = Math.PI;
      c.root.add(ar);
      scene.add(c.root);
      return { c, ar, e: {}, x: null, z: 0, h: Math.PI / 2, sp: 0, at: 0, air: 0 };
    }
    K.tune(scene, { basic: 1.4 });
    let camX = null,
      zoomK = 0;
    function update(v, c) {
      const now = c.now,
        dt = c.dt,
        t = K.uT.value,
        P = v.pl || [];
      build.col = c.colOf;
      build(P, c.me);
      const rev = v.R && v.ph !== "sel",
        u = rev ? now - v.R : -1;
      let fx = null,
        lead = 0;
      roads.forEach((Q, qi) => {
        const p = P.find((q) => q.pid === Q.pid);
        if (!p) return;
        const me = p.pid === c.me,
          cz = (r) => Q.z + (r - 1) * CZ,
          all = cells(p.rt),
          nw = rev ? cells(p.nw) : [],
          old = rev && p.ok ? all.length - nw.length : all.length;
        /* الأرضية: القديمة ثابتة، والجديدة تنزل من فوق وحدة وحدة */
        let n = 0;
        for (let i = 0; i < old; i++) {
          const [cc, r] = all[i];
          if (cc >= LEN) continue;
          const y = Math.sin(t * 1.3 + cc * 0.7 + r) * 0.012;
          put(Q.slab, n, X(cc), y, cz(r));
          put(Q.inl, n++, X(cc), y + 0.012, cz(r));
        }
        if (rev && p.ok)
          nw.forEach(([cc, r], i) => {
            const q = (u - T.DROP - i * T.STAG) / T.FALL;
            if (q <= 0 || cc >= LEN) return;
            const y = q < 1 ? 3.4 * (1 - q * q) : Math.abs(Math.sin((q - 1) * 5.2)) * 0.16 * Math.exp(-(q - 1) * 3.2);
            put(Q.slab, n, X(cc), y, cz(r), q < 1 ? (1 - q) * 0.5 : 0, q < 1 ? (1 - q) * -0.35 : 0);
            put(Q.inl, n, X(cc), y + 0.012, cz(r), q < 1 ? (1 - q) * 0.5 : 0, q < 1 ? (1 - q) * -0.35 : 0);
            n++;
            const k = v.rd + ":" + i;
            if (q >= 1 && !(Q.hit || (Q.hit = {}))[k]) {
              Q.hit[k] = 1;
              if (q < 1.8) {
                for (let a = 0; a < (mob ? 5 : 10); a++) {
                  const g = (a / 10) * TAU;
                  K.cloud(X(cc) + Math.cos(g) * 0.5, 0.05, cz(r) + Math.sin(g) * 0.35, Math.cos(g) * 2, 0.5, Math.sin(g) * 1.6, 0.35, 0.6, { a: 0.45 });
                }
                for (let a = 0; a < (mob ? 6 : 14); a++) K.spark(X(cc) + K.rnd(0.6), 0.05, cz(r) + K.rnd(0.4), K.rnd(2.4), 1.5 + Math.random() * 2.6, K.rnd(2), 0.45, 1, 0.7, 0.25);
                K.wave(X(cc), cz(r), Q.hex, 1, null, 0.06);
                K.shake(me ? 0.12 : 0.05);
              }
            }
          });
        Q.slab.count = Q.inl.count = n;
        Q.slab.instanceMatrix.needsUpdate = Q.inl.instanceMatrix.needsUpdate = true;
        Q.inl.material.color.copy(GL(Q.hex, 1.25 + (rev && p.ok && u > T.DROP ? 1.6 * Math.max(0, 1 - (u - T.DROP) / 2400) : 0)));

        /* الهولوجرام: وقت الاختيار أشوف قطعتي أنا بس، ووقت الكشف قطع الكل */
        let H = null,
          hy = 0.05,
          hc = Q.col,
          al = 0.34 + Math.sin(t * 5) * 0.08,
          brk = -1;
        if (v.ph === "sel" && me && c.sel >= 0 && v.opt) H = opt.G.place(p.c, p.r, v.opt[c.sel]);
        else if (rev && p.pk >= 0 && u < T.DROP + 900) {
          H = nw;
          const a = ease(u / 420);
          hy = 0.05 + 0.5 * a + Math.sin(t * 3 + qi) * 0.05;
          al = 0.42 * a;
          if (u > T.VER) {
            hc = p.ok ? GO : BAD;
            al = 0.6;
            if (p.ok) {
              const q = (u - T.DROP) / 260;
              al *= 1 - Math.max(0, Math.min(1, q));
            } else brk = (u - T.VER - 260) / 1000;
          }
        }
        const m = H && al > 0.01 ? H.length : 0;
        for (let i = 0; i < m; i++) {
          const [cc, r] = H[i];
          let x = X(cc),
            y = hy,
            z = cz(r),
            rx = 0,
            rz = 0,
            s = 1;
          if (!p.ok && rev && u > T.VER && brk < 0) x += Math.sin(u * 0.09 + i) * 0.07;
          if (brk > 0) {
            /* تتكسر وتطيح بالحمم */
            const w = i * 1.7 + qi;
            x += Math.sin(w * 3) * brk * 1.3;
            z += Math.cos(w * 5) * brk * 0.8;
            y += 2.2 * brk - 7.5 * brk * brk;
            rx = brk * (3 + (i % 3));
            rz = brk * (2.4 - (i % 2) * 4);
            s = Math.max(0.3, 1 - brk * 0.5);
            const k = "b" + v.rd + ":" + i;
            if (y < -0.2) {
              if (!(Q.hit || (Q.hit = {}))[k]) (Q.hit[k] = 1), u < T.VER + 1900 && K.splash(x, -0.15, z, "lava", 0.3);
              s = 0.001;
            }
          }
          put(Q.holo, i, x, y, z, rx, rz, s);
          put(Q.hol2, i, x, y + (brk > 0 ? 0 : 0.014), z, rx, rz, s);
        }
        Q.holo.count = Q.hol2.count = m;
        Q.holo.instanceMatrix.needsUpdate = Q.hol2.instanceMatrix.needsUpdate = true;
        Q.hM.opacity = al;
        Q.hE.opacity = Math.min(1, al * 2.2);
        Q.hM.color.copy(GL(hc.getHex(), 0.9));
        Q.hE.color.copy(GL(hc.getHex(), 2.2));

        /* الشخصية */
        let C = chars.get(p.pid);
        if (!C) chars.set(p.pid, (C = mkC(c.colOf(p.t), p.pid)));
        const f0 = rev && p.f ? p.f : [p.c, p.r];
        let x = X(f0[0]) - (f0[0] ? 0 : 0.25),
          z = cz(f0[1]),
          hop = 0,
          win = 0,
          sad = -1;
        const goal = LEN;
        const fin = (k) => [X(goal) + 1.5 * k, cz(1)];
        if (rev && p.ok && nw.length) {
          const w = (u - T.WALK) / T.CELL;
          if (w > 0) {
            const L = [[f0[0], f0[1]], ...nw],
              i = Math.min(L.length - 2, Math.floor(w)),
              q = Math.min(1, w - i),
              a = L[i],
              b = L[i + 1],
              ax = X(a[0]) - (a[0] ? 0 : 0.25);
            x = ax + (X(b[0]) - ax) * q;
            z = cz(a[1]) + (cz(b[1]) - cz(a[1])) * q;
            hop = q < 1 ? Math.sin(q * Math.PI) * 0.34 : 0;
            if (p.c >= LEN && w >= L.length - 1) {
              const k = ease((w - L.length + 1) / 1.6);
              x += 1.5 * k;
              win = k > 0.9 ? 1 : 0;
            }
          }
        } else if (p.c >= LEN) (x = X(LEN) + 1.5), (win = 1);
        if (rev && !p.ok && u > T.VER + 150 && u < T.VER + 1150) sad = (u - T.VER - 150) / 1000;
        if (v.ph === "final" && v.res && v.res.win.includes(p.pid) && (!v.R || u > T.WALK + 1500)) win = 1;
        if (C.x == null || Math.abs(C.x - x) > 7) (C.x = x), (C.z = z);
        const k = 1 - Math.exp(-dt * 24),
          ox = C.x,
          oz = C.z;
        C.x += (x - C.x) * k;
        C.z += (z - C.z) * k;
        const vx = (C.x - ox) / Math.max(dt, 1e-3),
          vz = (C.z - oz) / Math.max(dt, 1e-3),
          sp = Math.hypot(vx, vz),
          air = hop > 0.04;
        C.sp += (Math.min(6, sp) - C.sp) * Math.min(1, dt * 12);
        C.at = air ? C.at + dt : 0;
        if (C.air && !air) for (let a = 0; a < 5; a++) K.cloud(C.x + K.rnd(0.2), 0.08, C.z + K.rnd(0.2), K.rnd(1.4), 0.3, K.rnd(1.2), 0.24, 0.45, { a: 0.35 });
        C.air = air;
        /* واقف: يلف شوي للكاميرا عشان يبان وجهه */
        const tg = win ? 0 : sp > 0.6 ? Math.atan2(vx, vz) : Math.PI / 2 - 0.75,
          dh = Math.atan2(Math.sin(tg - C.h), Math.cos(tg - C.h));
        C.h += dh * (1 - Math.exp(-dt * 12));
        const wy = win ? Math.abs(Math.sin(t * 6 + qi)) * 0.5 : 0,
          ov = K.act(C.e, { air, ju: Math.min(1, C.at / (T.CELL / 1000)), pn: -1, ht: sad >= 0 && sad < 0.75 ? sad : -1, hs: qi % 2 ? 1 : -1 });
        C.c.root.position.set(C.x, hop + wy, C.z);
        C.c.root.rotation.set(0, C.h, 0, "YXZ");
        window.TFM_CHAR.drive(THREE, C.c, { v: air || win ? 0 : Math.min(2.6, C.sp / CS), air, vy: 0, win, hit: sad >= 0 ? 0.3 * (1 - sad) : 0, ov }, dt);
        C.c.ring.visible = C.c.disc.visible = !air && !win;
        C.ar.visible = me && !win;
        C.ar.position.y = 1.4 + Math.sin(t * 4) * 0.05;
        lead = Math.max(lead, C.x);
        if (me) fx = C.x;
      });
      chars.forEach((C, id) => {
        if (!P.some((p) => p.pid === id)) scene.remove(C.c.root), chars.delete(id);
      });

      /* الكاميرا: الماب كامل بالعرض لو الشاشة تكفي، وإلا (الجوال) تقرب وتمشي معاي */
      const w = canvas.clientWidth || 300,
        h = canvas.clientHeight || 300;
      K.resize(w, h);
      camera.aspect = w / h;
      const el = ((w < h * 1.5 ? 47 : 41) * Math.PI) / 180,
        tv = Math.tan((camera.fov * Math.PI) / 360),
        D = nR * (CZ * 3 + GAP) + 1.6,
        full = XW + 7.4,
        dH = (D * Math.sin(el) + 1.9) / 2 / tv + (D / 2) * Math.cos(el) * 0.8,
        dW = full / 2 / (tv * camera.aspect) + (D / 2) * Math.cos(el) * 0.6,
        dist = Math.max(dH, Math.min(dW, dH * (camera.aspect < 1.5 ? 1.12 : 1.6))),
        half = dist * tv * camera.aspect,
        lim = Math.max(0, full / 2 - half);
      let gx = fx == null ? lead : fx;
      if (v.ph === "intro") gx = XW * (0.5 - ease(1 - (v.t0 - now - 700) / (T.INTRO - 1100)));
      gx = Math.max(-lim, Math.min(lim, gx + half * 0.28));
      camX = camX == null ? gx : camX + (gx - camX) * (1 - Math.exp(-dt * 4));
      camera.position.set(camX, Math.sin(el) * dist, Math.cos(el) * dist + 0.1);
      camera.lookAt(camX, 0.5, 0);
      camera.updateProjectionMatrix();
      camera.updateMatrixWorld();
      key.position.set(camX * 0.4 - 9, 19, 9);
      key.target.position.set(camX * 0.4, 0, 0);
      lavaL.position.set(camX, 2.6, -12.5);
      if (Math.random() < dt * (mob ? 8 : 22)) K.spark(camX + K.rnd(half), LVY + 0.1, K.rnd(D * 0.8), K.rnd(0.4), 5 + Math.random() * 2, K.rnd(0.4), 1.2, 0.9, 0.36, 0.08);
      K.frame(dt);
    }
    return {
      update,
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
  window.JSR3D = { create };
})();
