/* جسر الحمم — المشهد ثلاثي الأبعاد (Three.js r158)
   طريق واحد فوق الحمم: منصة ← 3 جسور ← منصة… لين خط النهاية.
   اللي مساره لحاله يعبر، واللي تصادم يرتد ويوقف مكانه. الحسم كله من منطق اللعبة. */
(function () {
  "use strict";
  const TAU = Math.PI * 2;
  const SEG = 6.4, /* من منصة لمنصة */
    PD = 2.7, /* عمق المنصة */
    LX = 3.15, /* بُعد المسارات عن بعض */
    BW = 1.75, /* عرض الجسر */
    HEX = [0x22d3c5, 0xff8a1f, 0xc77dff];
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
    const T = opt.T;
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
    scene.fog = new THREE.Fog(0x1a0a06, 18, 46);
    const camera = new THREE.PerspectiveCamera(42, 1, 0.1, 120);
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
    Object.assign(key.shadow.camera, { left: -11, right: 11, top: 13, bottom: -11, near: 1, far: 40 });
    scene.add(key);
    scene.add(key.target);
    const lavaL = new THREE.PointLight(0xff6a1a, mob ? 0 : 16, 22, 1.5);
    scene.add(lavaL);

    const CS = 1.5,
      LVY = -1.2;
    const K = window.TFM_CINE(THREE, { renderer, scene, camera, mob, RM: lowFx, sun: key, exposure: 1.0 });
    /* الحمم: قشرة داكنة وشقوق متوهجة، أهدى بعيد عن الجسور */
    const NO = `float h(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453);}float n(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h(i),h(i+vec2(1,0)),f.x),mix(h(i+vec2(0,1)),h(i+vec2(1,1)),f.x),f.y);}float fb(vec2 p){return n(p)*.55+n(p*2.1+3.)*.3+n(p*4.3+7.)*.15;}`;
    const lava = new THREE.Mesh(
      new THREE.PlaneGeometry(120, 140),
      new THREE.ShaderMaterial({
        uniforms: { t: K.uT, uL: K.uL, cz: { value: 0 } },
        vertexShader: "varying vec3 w;void main(){vec4 q=modelMatrix*vec4(position,1.);w=q.xyz;gl_Position=projectionMatrix*viewMatrix*q;}",
        fragmentShader: `uniform float t,uL,cz;varying vec3 w;${NO}void main(){vec2 p=w.xz*.42;float a=fb(p*.9+vec2(t*.05,-t*.035)),b=fb(p*2.1-vec2(t*.04,-t*.03)+a*2.6),r=fb(p*5.+b*2.);float q=b*.8+r*.25;vec3 c=mix(mix(vec3(.13,.065,.06),vec3(.3,.19,.175),fb(p*9.)),vec3(.88,.2,.02),smoothstep(.5,.74,q));c=mix(c,vec3(1.,.6,.12),smoothstep(.72,.88,q));float d=length(vec2(w.x*.8,cz-w.z));c=mix(c,vec3(.09,.03,.03),smoothstep(12.,34.,d)*.92);gl_FragColor=vec4(uL>.5?pow(c,vec3(2.2))*1.35:c,1.);}`,
      }),
    );
    lava.rotation.x = -Math.PI / 2;
    lava.position.set(0, LVY, -40);
    scene.add(lava);

    /* المحيط: صخور على الجوانب وشلالات حمم ورايات */
    const rr = rng(8);
    {
      const n = 60,
        im = new THREE.InstancedMesh(K.orb(6, (x, y, z) => [0.72 + K.f3(x * 2 + 5, y * 2, z * 2, 4) * 0.62, 0]), K.stone("rock"), n),
        o = new THREE.Object3D();
      for (let i = 0; i < n; i++) {
        const k = 1.6 + rr() * 2.2;
        o.position.set((i % 2 ? 1 : -1) * (12.2 + rr() * 6), LVY - 0.4, 8 - (i / n) * 120);
        o.rotation.set(rr() * 0.5, rr() * TAU, rr() * 0.5);
        o.scale.set(k, k * (0.9 + rr() * 1.5), k);
        o.updateMatrix();
        im.setMatrixAt(i, o.matrix);
      }
      im.receiveShadow = true;
      im.frustumCulled = false;
      scene.add(im);
    }
    const fallTex = ctex(
      64,
      256,
      (x, w, h) => {
        const g = x.createLinearGradient(0, 0, w, 0);
        g.addColorStop(0, "rgba(255,120,20,0)");
        g.addColorStop(0.5, "rgba(255,200,60,1)");
        g.addColorStop(1, "rgba(255,120,20,0)");
        x.fillStyle = g;
        x.fillRect(0, 0, w, h);
        const r = rng(2);
        for (let i = 0; i < 40; i++) {
          x.fillStyle = `rgba(255,${200 + r() * 55},120,${(0.3 + r() * 0.5).toFixed(2)})`;
          x.fillRect(r() * w, r() * h, 3, 20 + r() * 30);
        }
      },
      [1, 2]
    );
    const falls = [];
    const banTex = ctex(64, 160, (x, w, h) => {
      x.fillStyle = "#6a1418";
      x.fillRect(0, 0, w, h);
      x.strokeStyle = "#d9a441";
      x.lineWidth = 4;
      x.strokeRect(4, -4, w - 8, h - 18);
      x.fillStyle = "#ffc94a";
      x.beginPath();
      x.moveTo(14, 80);
      x.lineTo(20, 58);
      x.lineTo(32, 72);
      x.lineTo(44, 58);
      x.lineTo(50, 80);
      x.closePath();
      x.fill();
      x.fillStyle = "#140806";
      x.beginPath();
      x.moveTo(0, h);
      x.lineTo(w / 2, h - 22);
      x.lineTo(w, h);
      x.fill();
    });
    const decor = new THREE.Group();
    scene.add(decor);
    function addDecor(z) {
      [-1, 1].forEach((sd) => {
        const f = new THREE.Mesh(new THREE.PlaneGeometry(2, 7), new THREE.MeshBasicMaterial({ map: fallTex, transparent: true, depthWrite: false }));
        f.position.set(sd * 12.5, 2.3, z);
        f.rotation.y = -sd * Math.PI / 2;
        decor.add(f);
        falls.push(f);
        const b = new THREE.Mesh(new THREE.PlaneGeometry(1.2, 3), new THREE.MeshStandardMaterial({ map: banTex, emissive: 0x401008, emissiveIntensity: 0.6, side: THREE.DoubleSide }));
        b.position.set(sd * 11.5, 4.5, z - 6);
        b.rotation.y = -sd * Math.PI / 2;
        decor.add(b);
      });
    }
    for (let i = 0; i < 6; i++) addDecor(-6 - i * 14);

    /* ---------------- خامات الطريق ---------------- */
    const stoneM = K.world(K.stone("wall", 0xe0d2ce), 0.45),
      capM = K.world(K.stone("slab", new THREE.Color(1.25, 1.2, 1.18)), 0.5),
      rimM = new THREE.MeshStandardMaterial({ color: 0xd49a3c, metalness: 0.92, roughness: 0.32, envMapIntensity: 1.6 });
    const gl = (h, k) => K.glowC(h, k);
    const numTex = (n) =>
      ctex(128, 128, (x) => {
        x.fillStyle = "#fff";
        x.font = "900 104px system-ui,sans-serif";
        x.textAlign = "center";
        x.textBaseline = "middle";
        x.fillText(String(n), 64, 70);
      });
    const laneM = HEX.map((h) => ({
      deck: K.world(K.stone("slab", new THREE.Color(h).lerp(new THREE.Color(0xffffff), 0.35)), 0.6),
      edge: new THREE.MeshBasicMaterial({ color: gl(h, 1.5), toneMapped: false }),
      num: null,
      base: new THREE.Color(h),
    }));
    laneM.forEach((m, i) => (m.num = new THREE.MeshBasicMaterial({ map: numTex(i + 1), color: gl(HEX[i], 1.6), transparent: true, depthWrite: false, toneMapped: false })));
    const GO = new THREE.Color(0x46ff8a),
      BAD = new THREE.Color(0xff2a2a);
    /* حاجز التصادم: يطلع بوجه المسار اللي اختاره أكثر من واحد */
    const gateM = new THREE.MeshBasicMaterial({ color: gl(0xff3a2a, 1.7), transparent: true, opacity: 0.85, toneMapped: false });
    const road = new THREE.Group();
    scene.add(road);
    const gates = [];
    let built = 0;
    function build(len) {
      if (built === len) return;
      built = len;
      road.clear();
      gates.length = 0;
      const W = LX * 2 + BW + 1.5;
      for (let k = 0; k <= len; k++) {
        const g = new THREE.Group();
        g.position.z = -k * SEG;
        const end = k === len,
          d = end ? PD + 1.2 : PD;
        const b = new THREE.Mesh(new THREE.BoxGeometry(W, 2, d), [stoneM, stoneM, capM, stoneM, stoneM, stoneM]);
        b.position.set(0, -1, end ? -0.6 : 0);
        b.castShadow = b.receiveShadow = true;
        const r = new THREE.Mesh(new THREE.BoxGeometry(W + 0.08, 0.1, d + 0.08), rimM);
        r.position.set(0, -0.09, b.position.z);
        g.add(b, r);
        /* فوانيس الأطراف */
        [-1, 1].forEach((s) => {
          const p = new THREE.Mesh(new THREE.BoxGeometry(0.42, 0.7, 0.42), stoneM);
          p.position.set((s * (W - 0.5)) / 2, 0.35, -d / 2 + 0.35);
          p.castShadow = true;
          const f = new THREE.Mesh(new THREE.SphereGeometry(0.17, 12, 10), new THREE.MeshBasicMaterial({ color: gl(0xffa030, 2), toneMapped: false }));
          f.position.set(p.position.x, 0.86, p.position.z);
          g.add(p, f);
        });
        if (end) {
          /* خط النهاية */
          const ch = new THREE.Mesh(
            new THREE.PlaneGeometry(W - 0.3, 1),
            new THREE.MeshStandardMaterial({
              roughness: 0.6,
              map: ctex(512, 64, (x) => {
                for (let a = 0; a < 16; a++) for (let c = 0; c < 2; c++) (x.fillStyle = (a + c) % 2 ? "#f4f0e6" : "#1b1614"), x.fillRect(a * 32, c * 32, 32, 32);
              }),
            })
          );
          ch.rotation.x = -Math.PI / 2;
          ch.position.set(0, 0.015, 0.75);
          g.add(ch);
          [-1, 1].forEach((s) => {
            const p = new THREE.Mesh(new THREE.CylinderGeometry(0.16, 0.22, 3, 12), rimM);
            p.position.set((s * (W - 0.9)) / 2, 1.5, -1.2);
            p.castShadow = true;
            g.add(p);
          });
          const bn = new THREE.Mesh(
            new THREE.PlaneGeometry(W - 1, 1.15),
            new THREE.MeshStandardMaterial({
              side: THREE.DoubleSide,
              roughness: 0.7,
              emissive: 0x5a2c06,
              map: ctex(1024, 160, (x, w, h) => {
                const q = x.createLinearGradient(0, 0, 0, h);
                q.addColorStop(0, "#ffd25a");
                q.addColorStop(1, "#e08a1a");
                x.fillStyle = q;
                x.fillRect(0, 0, w, h);
                for (let a = 0; a < 8; a++) for (let c = 0; c < 8; c++) (x.fillStyle = (a + c) % 2 ? "#fff" : "#17110d"), x.fillRect(a * 20, c * 20, 20, 20), x.fillRect(w - 160 + a * 20, c * 20, 20, 20);
                x.fillStyle = "#2a1204";
                x.font = "900 104px system-ui,Tahoma,sans-serif";
                x.textAlign = "center";
                x.textBaseline = "middle";
                x.direction = "rtl";
                x.fillText("النهاية", w / 2, h / 2 + 6);
              }),
            })
          );
          bn.position.set(0, 2.55, -1.05);
          g.add(bn);
        } else
          for (let i = 0; i < 3; i++) {
            /* الجسر: ألواح حجر بحواف مضيئة بلون المسار */
            const x = (i - 1) * LX,
              z0 = -PD / 2,
              ln = SEG - PD,
              n = 5;
            for (let q = 0; q < n; q++) {
              const s = new THREE.Mesh(new THREE.BoxGeometry(BW, 0.3, ln / n - 0.07), laneM[i].deck);
              s.position.set(x, -0.2, z0 - ((q + 0.5) * ln) / n);
              s.castShadow = s.receiveShadow = true;
              g.add(s);
            }
            [-1, 1].forEach((sd) => {
              const e = new THREE.Mesh(new THREE.BoxGeometry(0.09, 0.12, ln), laneM[i].edge);
              e.position.set(x + (sd * (BW + 0.06)) / 2, -0.02, z0 - ln / 2);
              g.add(e);
            });
            const nm = new THREE.Mesh(new THREE.PlaneGeometry(1.15, 1.15), laneM[i].num);
            nm.rotation.x = -Math.PI / 2;
            nm.position.set(x, 0.02, z0 + 0.72);
            nm.renderOrder = 2;
            g.add(nm);
            const gt = new THREE.Group();
            for (let q = 0; q < 3; q++) {
              const b2 = new THREE.Mesh(new THREE.BoxGeometry(BW + 0.1, 0.1, 0.1), gateM);
              b2.position.y = 0.3 + q * 0.36;
              gt.add(b2);
            }
            gt.position.set(x, 0, z0 - 0.12);
            gt.scale.y = 0.001;
            gt.visible = false;
            g.add(gt);
            gates.push({ g: gt, i });
          }
        road.add(g);
      }
      K.tune(road, { basic: 1 });
    }

    /* ---------------- الشخصيات ---------------- */
    const chars = new Map();
    function mk(col) {
      const c = window.TFM_CHAR.build(THREE, { col, ring: col, rr: 0.36, boxing: 0 });
      K.hero(c);
      c.root.scale.setScalar(CS);
      const ar = new THREE.Mesh(new THREE.ConeGeometry(0.13, 0.22, 4), new THREE.MeshBasicMaterial({ color: K.glowC(new THREE.Color(col).getHex(), 1.5), toneMapped: false }));
      ar.rotation.x = Math.PI;
      c.root.add(ar);
      scene.add(c.root);
      return { c, ar, e: {}, x: null, z: 0, h: Math.PI, sp: 0, sq: 0, at: 0 };
    }
    K.tune(scene, { basic: 1.4 });
    const ease = (u) => (u < 0 ? 0 : u > 1 ? 1 : u * u * (3 - 2 * u));
    let camZ = 99,
      foc = 0;
    const t0p = performance.now();
    const ray = new THREE.Raycaster(),
      pl0 = new THREE.Plane(new THREE.Vector3(0, 1, 0), 0);
    function update(v, c) {
      const now = c.now,
        dt = c.dt,
        tt = (performance.now() - t0p) / 1000;
      falls.forEach((f) => (f.material.map.offset.y = -tt * 0.8));
      build(v.len);
      const P = v.pl || [],
        n = P.length,
        u = v.R ? now - v.R : -1,
        rev = u >= 0,
        cnt = [0, 0, 0];
      if (rev) P.forEach((p) => p.pk >= 0 && cnt[p.pk]++);
      /* ألوان المسارات: أخضر = يعبر، أحمر = تصادم */
      laneM.forEach((m, i) => {
        const on = rev && u > T.REV * 0.45 && u < T.REV + T.GO && cnt[i],
          k = v.ph === "sel" && c.sel === i ? 2.3 + Math.sin(tt * 9) * 0.5 : 1.35,
          h = on ? (cnt[i] === 1 ? GO : BAD) : m.base;
        m.edge.color.lerp(gl(h.getHex(), on ? 2.4 : k), 1 - Math.exp(-dt * 14));
        m.num.color.copy(m.edge.color);
      });
      gates.forEach((G) => {
        const up = rev && cnt[G.i] > 1 && u > T.REV * 0.45 && u < T.REV + T.GO * 0.7 ? 1 : 0;
        G.k = (G.k || 0) + (up - (G.k || 0)) * (1 - Math.exp(-dt * 16));
        G.g.visible = G.k > 0.02;
        G.g.scale.y = Math.max(0.001, G.k);
      });
      const slot = (p, i, k) => {
        /* مكانه على المنصة: صف واحد، ولو العدد كبير صفين */
        const w = n > 1 ? Math.min(1.7, 7 / (n - 1)) : 0;
        return [(i - (n - 1) / 2) * w, -k * SEG + 0.55 - (k === v.len ? 1.4 : 0)];
      };
      let fz = null,
        lead = 0;
      P.forEach((p, i) => {
        let C = chars.get(p.pid);
        if (!C) chars.set(p.pid, (C = mk(c.colOf(p.t))));
        const me = p.pid === c.me;
        const k0 = rev ? p.fr : p.at,
          [sx, sz] = slot(p, i, k0),
          mates = rev ? P.filter((q) => q.pk === p.pk && q.fr === p.fr) : [],
          mi = mates.indexOf(p),
          mo = mates.length > 1 ? (mi - (mates.length - 1) / 2) * 0.95 : 0;
        const mouth = (l) => [(l - 1) * LX, -k0 * SEG - PD / 2 + 0.95];
        let x = sx,
          z = sz,
          ht = -1,
          hop = 0,
          win = 0;
        if (v.ph === "sel" && me && c.sel >= 0) [x, z] = mouth(c.sel); /* أشوف نفسي عند مساري، والباقين ما يشوفون */
        else if (rev && p.pk >= 0) {
          const [mx, mz] = mouth(p.pk),
            a = ease(u / (T.REV * 0.62));
          const fx = C.fx == null ? sx : C.fx,
            fzz = C.fz == null ? sz : C.fz;
          if (C.rk !== v.rd) (C.rk = v.rd), (C.fx = C.x == null ? sx : C.x), (C.fz = C.x == null ? sz : C.z), (C.bm = 0);
          x = fx + (mx + mo - fx) * a;
          z = fzz + (mz - fzz) * a;
          const g = (u - T.REV) / T.GO;
          if (p.ok && g > 0) {
            /* يعبر الجسر ركض ويوصل المنصة الجاية */
            const [nx, nz] = slot(p, i, p.at),
              ez = -p.fr * SEG - SEG + PD / 2 - 0.5,
              q = Math.min(1, g / 0.72);
            if (q < 0.72) (x = mx), (z = mz + (ez - mz) * (q / 0.72));
            else (x = mx + (nx - mx) * ease((q - 0.72) / 0.28)), (z = ez + (nz - ez) * ease((q - 0.72) / 0.28));
            win = g > 0.78 && p.at >= v.len ? 1 : 0;
          } else if (!p.ok) {
            /* تصادم: يضرب بالحاجز، يرتد، ويرجع مكانه */
            const h = (u - T.REV * 0.66) / 1000;
            if (h > 0) {
              const b = Math.min(1, h / 0.42);
              x = mx + mo * (1 + 0.5 * b);
              z = mz + 0.95 * (1 - Math.pow(1 - b, 2));
              hop = Math.sin(b * Math.PI) * 0.55;
              ht = h;
              if (!C.bm) {
                C.bm = 1;
                if (h < 0.4) {
                  for (let q = 0; q < (mob ? 10 : 22); q++) K.spark(mx + mo, 1.2, mz - 0.5, K.rnd(3.4), 1 + Math.random() * 3, K.rnd(2) + 1.4, 0.45, 1, 0.75, 0.3);
                  K.wave(mx + mo * 0.5, mz - 0.4, 0xffc070, 0.9, 1.1);
                  if (me) K.shake(0.25);
                }
              }
              const r = ease((h - 0.95) / 0.8);
              x += (sx - x) * r;
              z += (sz - z) * r;
            }
          }
        }
        if (v.ph === "final" && v.res && v.res.win.includes(p.pid) && (!v.R || u > T.REV + T.GO * 0.8)) win = 1;
        if (C.x == null) (C.x = x), (C.z = z);
        const f = 1 - Math.exp(-dt * (rev ? 26 : 9)),
          ox = C.x,
          oz = C.z;
        C.x += (x - C.x) * f;
        C.z += (z - C.z) * f;
        const vx = (C.x - ox) / Math.max(dt, 1e-3),
          vz = (C.z - oz) / Math.max(dt, 1e-3),
          sp = Math.hypot(vx, vz),
          hit = ht >= 0 && ht < 0.75,
          air = hop > 0.03;
        C.sp += (Math.min(6, sp) - C.sp) * Math.min(1, dt * 12);
        const tg = win ? 0 : sp > 0.7 && !hit && !(ht >= 0 && ht < 1) ? Math.atan2(vx, vz) : Math.PI,
          dh = Math.atan2(Math.sin(tg - C.h), Math.cos(tg - C.h));
        C.h += dh * (1 - Math.exp(-dt * 11));
        const wy = win ? Math.abs(Math.sin(tt * 6 + i)) * 0.45 : 0;
        const ov = K.act(C.e, { air, ju: 0.5, pn: -1, ht: hit ? ht : -1, hs: mo < 0 ? -1 : 1 });
        C.c.root.position.set(C.x, hop + wy, C.z);
        C.c.root.rotation.set(hit ? 0.35 * Math.sin((ht / 0.75) * Math.PI) : 0, C.h, 0, "YXZ");
        window.TFM_CHAR.drive(THREE, C.c, { v: air || win ? 0 : Math.min(2.6, C.sp / CS), air, vy: 0, win, hit: hit ? 0.3 : 0, ov }, dt);
        C.c.ring.visible = C.c.disc.visible = !air && !win;
        C.ar.visible = me && !win;
        C.ar.position.y = 1.38 + Math.sin(tt * 4) * 0.05;
        if (!air && sp > 2.4 && Math.random() < dt * 16) K.cloud(C.x + K.rnd(0.2), 0.1, C.z + 0.2, K.rnd(0.5), 0.35, 0.8, 0.24, 0.5, { a: 0.3 });
        lead = Math.max(lead, k0 + (rev && p.ok ? ease((u - T.REV) / (T.GO * 0.8)) : 0));
        if (me) fz = k0 + (rev && p.ok ? ease((u - T.REV) / (T.GO * 0.8)) : 0);
      });
      chars.forEach((C, id) => {
        if (!P.some((p) => p.pid === id)) scene.remove(C.c.root), chars.delete(id);
      });
      /* الكاميرا: ورا لاعبي وتشوف الجسور اللي قدامه (والهوست على المتصدر)، وبداية الجولة تمر على الطريق كامل */
      const w = canvas.clientWidth || 300,
        h = canvas.clientHeight || 300;
      K.resize(w, h);
      camera.aspect = w / h;
      const vf = (camera.fov * Math.PI) / 180,
        hf = 2 * Math.atan(Math.tan(vf / 2) * camera.aspect),
        el = ((w < h * 1.25 ? 46 : 40) * Math.PI) / 180,
        W = LX + BW / 2 + 1.1,
        dist = Math.max(W / Math.tan(hf / 2) + 2.2, 10.5);
      let k = fz == null ? lead : fz;
      if (v.ph === "intro") {
        const q = Math.max(0, Math.min(1, 1 - (v.t0 - now - 500) / (T.INTRO - 900)));
        k = v.len * (1 - ease(q));
      }
      foc += (k - foc) * (camZ === 99 ? 1 : 1 - Math.exp(-dt * 5));
      camZ = -foc * SEG - 2.5;
      camera.position.set(0, Math.sin(el) * dist, camZ + Math.cos(el) * dist);
      camera.lookAt(0, 0, camZ - 0.4);
      camera.updateProjectionMatrix();
      camera.updateMatrixWorld();
      key.position.set(-5, 12, camZ + 6);
      key.target.position.set(0, 0, camZ);
      lavaL.position.set(0, 1.5, camZ - 3);
      lava.position.z = camZ - 30;
      lava.material.uniforms.cz.value = camZ - 4;
      decor.position.z = Math.round(camZ / 14) * 14;
      if (Math.random() < dt * (mob ? 6 : 16)) K.spark(K.rnd(10), LVY + 0.1, camZ - 6 + K.rnd(9), K.rnd(0.4), 5 + Math.random() * 2, K.rnd(0.4), 1.1, 0.9, 0.36, 0.08);
      K.frame(dt);
    }
    return {
      update,
      renderer,
      scene,
      camera,
      K,
      quality: K.quality,
      /* أي مسار تحت الإصبع */
      pick(cx, cy) {
        const r = canvas.getBoundingClientRect(),
          o = new THREE.Vector3();
        ray.setFromCamera(new THREE.Vector2(((cx - r.left) / r.width) * 2 - 1, 1 - ((cy - r.top) / r.height) * 2), camera);
        if (!ray.ray.intersectPlane(pl0, o)) return -1;
        const i = Math.round(o.x / LX) + 1;
        return i >= 0 && i < 3 && Math.abs(o.x - (i - 1) * LX) < LX / 2 ? i : -1;
      },
      dispose() {
        K.dispose();
        renderer.dispose();
      },
    };
  }
  window.JSR3D = { create };
})();
