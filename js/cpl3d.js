/* منصة الألوان — المشهد ثلاثي الأبعاد (Three.js r158)
   • سبع منصات سداسية بحواف مشطوفة وإطار ذهبي مضيء، كل لون بنقش مختلف (عشان صعوبة تمييز الألوان)،
     فوق أعمدة حجرية بمي أزرق متموج، جدران صخرية، شلالات، فوانيس ورايات.
   • شخصيات تفهمني الأسطوانية بنفس الحجم والهيكل للكل (يتغير اللون بس)، وحركات: وقوف، ركض مربوط
     بالسرعة الحقيقية، قفز، هبوط، سقوط بالماء مع رشّة، واحتفال الفائز. */
(function () {
  "use strict";
  const TAU = Math.PI * 2;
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
    const GEO = opt.geo;
    const { HEX, R, RI, hexAt, COLS } = GEO;
    const WATER = -2.5;
    const mob = matchMedia("(pointer:coarse)").matches || Math.min(screen.width, screen.height) < 700;
    const lowFx = matchMedia("(prefers-reduced-motion: reduce)").matches;
    const renderer = new THREE.WebGLRenderer({ canvas, antialias: false, powerPreference: "high-performance" });
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, mob ? 1.5 : 1.75));
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.1;
    renderer.shadowMap.enabled = true;
    renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    const scene = new THREE.Scene();
    scene.background = new THREE.Color(0x0a1c2e);
    scene.fog = new THREE.Fog(0x0d2740, 26, 60);
    const camera = new THREE.PerspectiveCamera(40, 1, 0.1, 120);
    const V3 = (x, y, z) => new THREE.Vector3(x, y, z);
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
      t.anisotropy = 4;
      return t;
    };
    const M = (c, o) => new THREE.MeshStandardMaterial(Object.assign({ color: c, roughness: 0.7 }, o || {}));

    /* ---------------- الإضاءة (ذهبية هادية) ---------------- */
    scene.add(new THREE.HemisphereLight(0xcfe2ff, 0x1c4a5e, 1.05));
    const sun = new THREE.DirectionalLight(0xfff0d8, 2.8);
    sun.position.set(-6, 14, 8);
    sun.castShadow = true;
    sun.shadow.mapSize.set(mob ? 1024 : 2048, mob ? 1024 : 2048);
    Object.assign(sun.shadow.camera, { left: -9, right: 9, top: 9, bottom: -9, near: 1, far: 40 });
    sun.shadow.bias = -0.0006;
    scene.add(sun);
    const warmL = new THREE.PointLight(0xffb050, 18, 26, 1.4);
    warmL.position.set(0, 6, -9);
    scene.add(warmL);

    const CS = 1.5;
    const K = window.TFM_CINE(THREE, { renderer, scene, camera, mob, RM: lowFx, sun, exposure: 1.02, puff: [0.95, 1.22, 1.45], env: [0xdfeeff, 3.4, 0x8ad8ff, 1.6, 0x1c7a9a, 1.4, 0x14202c] });
    /* ---------------- الماء ---------------- */
    const NO = `float h(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453);}float n(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h(i),h(i+vec2(1,0)),f.x),mix(h(i+vec2(0,1)),h(i+vec2(1,1)),f.x),f.y);}float fb(vec2 p){return n(p)*.55+n(p*2.1+3.)*.3+n(p*4.3+7.)*.15;}`;
    const water = new THREE.Mesh(
      new THREE.PlaneGeometry(120, 120),
      new THREE.ShaderMaterial({
        uniforms: { t: K.uT, uL: K.uL, P: { value: HEX.map((q) => new THREE.Vector4(q.x, q.z, 0, 0)) } },
        vertexShader: "varying vec3 w;void main(){vec4 q=modelMatrix*vec4(position,1.);w=q.xyz;gl_Position=projectionMatrix*viewMatrix*q;}",
        /* عمق، تموّج، لمعة شمس، شبكة ضوء، ورغوة حول الأعمدة */
        fragmentShader: `uniform float t,uL;uniform vec4 P[7];varying vec3 w;${NO}
float H(vec2 p){return fb(p*.55+vec2(t*.1,-t*.07))*.6+fb(p*1.5-vec2(t*.16,t*.1))*.3+fb(p*3.6+vec2(t*.3,0.))*.1;}
void main(){vec2 p=w.xz;float e=.06;float a=H(p),b=H(p+vec2(e,0.)),d=H(p+vec2(0.,e));vec3 N=normalize(vec3((a-b)*4.2,1.,(a-d)*4.2));vec3 V=normalize(cameraPosition-w);vec3 S=normalize(vec3(-.42,.8,-.42));
float f=pow(1.-max(dot(N,V),0.),3.);vec3 c=mix(vec3(.02,.17,.3),vec3(.05,.42,.55),smoothstep(.3,.75,a));c=mix(c,vec3(.45,.75,.9),f*.55);
float s=pow(max(dot(reflect(-S,N),V),0.),110.);c+=vec3(1.,.95,.8)*s*.4;
float ca=1.-abs(fb(p*1.1+vec2(t*.12,t*.05))*2.-1.);c+=vec3(.12,.35,.38)*pow(ca,9.)*.75;
float o=0.;for(int i=0;i<7;i++){float q=length(p-P[i].xy);o=max(o,P[i].z*smoothstep(${(R*0.95).toFixed(2)}+.75,${(R*0.62).toFixed(2)},q+(fb(p*2.6+t*.35)-.5)*1.1));}
c=mix(c,vec3(.86,.96,1.),o*smoothstep(.5,.72,fb(p*5.+t*.4))*.5);
float r=length(p);c=mix(c,vec3(.045,.13,.22),smoothstep(12.,34.,r));gl_FragColor=vec4(uL>.5?pow(max(c,0.),vec3(2.2))*1.25:c,1.);}`,
      }),
    );
    water.rotation.x = -Math.PI / 2;
    water.position.y = WATER;
    scene.add(water);

    /* ---------------- المحيط: صخور، شلالات، فوانيس، رايات ---------------- */
    const rr = rng(3);
    {
      const n = 46,
        im = new THREE.InstancedMesh(K.orb(6, (x, y, z) => [0.72 + K.f3(x * 2 + 5, y * 2, z * 2, 4) * 0.62, 0]), K.stone("rock", new THREE.Color(1.7, 1.78, 1.9)), n),
        o = new THREE.Object3D();
      for (let i = 0; i < n; i++) {
        const a = (i / n) * TAU + rr() * 0.1,
          front = Math.sin(a) > 0.1,
          d = 12.6 + rr() * 5 + (front ? 1.5 : 0),
          k = 1.5 + rr() * 1.7;
        o.position.set(Math.cos(a) * d * 1.12, WATER - (front ? 1.1 : 0.2), Math.sin(a) * d);
        o.rotation.set(rr() * 0.5, rr() * TAU, rr() * 0.5);
        o.scale.set(k, k * (front ? 0.7 : 1.1 + rr() * 1.3), k);
        o.updateMatrix();
        im.setMatrixAt(i, o.matrix);
      }
      im.castShadow = im.receiveShadow = true;
      scene.add(im);
    }
    /* فوانيس */
    const lampM = new THREE.MeshStandardMaterial({ color: 0xffd080, emissive: 0xffa030, emissiveIntensity: 5 });
    const poleM = M(0x1a1e28, { metalness: 0.5, roughness: 0.4 });
    [-150, -110, -70, -30, 30, 150].forEach((deg) => {
      const a = (deg * Math.PI) / 180;
      const x = Math.cos(a) * 10.2,
        z = Math.sin(a) * 10.2;
      const p = new THREE.Mesh(new THREE.CylinderGeometry(0.12, 0.16, 3.6, 8), poleM);
      p.position.set(x, WATER + 2.8, z);
      scene.add(p);
      const l = new THREE.Mesh(new THREE.BoxGeometry(0.42, 0.6, 0.42), lampM);
      l.position.set(x, WATER + 4.9, z);
      scene.add(l);
    });
    /* رايات حمراء بتاج */
    const banTex = ctex(64, 160, (x, w, h) => {
      x.fillStyle = "#b8222c";
      x.fillRect(0, 0, w, h);
      x.fillStyle = "#7a141c";
      x.fillRect(0, 0, w, 10);
      x.fillStyle = "#ffc94a";
      x.beginPath();
      x.moveTo(14, 78);
      x.lineTo(20, 58);
      x.lineTo(32, 72);
      x.lineTo(44, 58);
      x.lineTo(50, 78);
      x.closePath();
      x.fill();
      x.fillRect(14, 80, 36, 6);
      x.fillStyle = "#b8222c";
      x.beginPath();
      x.moveTo(0, h);
      x.lineTo(w / 2, h - 22);
      x.lineTo(w, h);
      x.fill();
    });
    [-115, -65].forEach((deg) => {
      const a = (deg * Math.PI) / 180;
      const b = new THREE.Mesh(new THREE.PlaneGeometry(1.1, 2.8), new THREE.MeshStandardMaterial({ map: banTex, side: THREE.DoubleSide, emissive: 0x401010, emissiveIntensity: 0.6 }));
      b.position.set(Math.cos(a) * 11, WATER + 6.2, Math.sin(a) * 11);
      b.lookAt(0, b.position.y, 0);
      scene.add(b);
    });
    /* شلالات */
    const fallTex = ctex(
      64,
      256,
      (x, w, h) => {
        const g = x.createLinearGradient(0, 0, w, 0);
        g.addColorStop(0, "rgba(160,220,255,0)");
        g.addColorStop(0.5, "rgba(200,240,255,.9)");
        g.addColorStop(1, "rgba(160,220,255,0)");
        x.fillStyle = g;
        x.fillRect(0, 0, w, h);
        const r = rng(5);
        for (let i = 0; i < 40; i++) {
          x.fillStyle = `rgba(255,255,255,${(0.2 + r() * 0.5).toFixed(2)})`;
          x.fillRect(r() * w, r() * h, 2, 16 + r() * 30);
        }
      },
      [1, 2]
    );
    const falls = [];
    [-140, -40].forEach((deg) => {
      const a = (deg * Math.PI) / 180;
      const f = new THREE.Mesh(new THREE.PlaneGeometry(1.4, 4.2), new THREE.MeshBasicMaterial({ map: fallTex, transparent: true, depthWrite: false }));
      f.position.set(Math.cos(a) * 10.6, WATER + 2.1, Math.sin(a) * 10.6);
      f.lookAt(0, f.position.y, 0);
      scene.add(f);
      const foam = new THREE.Mesh(new THREE.CircleGeometry(1.1, 18), new THREE.MeshBasicMaterial({ color: 0xdff4ff, transparent: true, opacity: 0.55, depthWrite: false }));
      foam.rotation.x = -Math.PI / 2;
      foam.position.set(Math.cos(a) * 10.1, WATER + 0.04, Math.sin(a) * 10.1);
      scene.add(foam);
      falls.push(f);
    });

    /* ---------------- المنصات ---------------- */
    const PAT = ["stripe", "spots", "dots", "zig", "ring", "bubbles"];
    function patTex(i) {
      const C = i === 6 ? "#7a7f8c" : COLS[i].c;
      return ctex(256, 256, (x, w, h) => {
        x.fillStyle = C;
        x.fillRect(0, 0, w, h);
        x.fillStyle = "rgba(255,255,255,.28)";
        x.strokeStyle = "rgba(255,255,255,.3)";
        const k = i === 6 ? "crown" : PAT[i];
        if (k === "stripe") {
          x.lineWidth = 16;
          for (let s = -w; s < w * 2; s += 44) {
            x.beginPath();
            x.moveTo(s, 0);
            x.lineTo(s + h, h);
            x.stroke();
          }
        } else if (k === "spots") {
          [[70, 90, 34], [170, 70, 28], [130, 170, 38], [200, 170, 22]].forEach(([a, b, r]) => {
            x.beginPath();
            x.ellipse(a, b, r, r * 0.75, 0, 0, TAU);
            x.fill();
          });
        } else if (k === "dots") {
          for (let yy = 40; yy < h; yy += 50)
            for (let xx = 30 + ((yy / 50) % 2) * 25; xx < w; xx += 50) {
              x.beginPath();
              x.ellipse(xx, yy, 14, 10, 0, 0, TAU);
              x.fill();
            }
        } else if (k === "zig") {
          x.lineWidth = 12;
          for (let yy = 30; yy < h; yy += 42) {
            x.beginPath();
            for (let xx = 0; xx <= w; xx += 32) x.lineTo(xx, yy + ((xx / 32) % 2 ? 14 : -14));
            x.stroke();
          }
        } else if (k === "ring") {
          x.beginPath();
          x.arc(w / 2, h / 2, 70, 0, TAU);
          x.fill();
        } else if (k === "bubbles") {
          [[60, 70, 30], [150, 60, 22], [200, 140, 34], [90, 170, 40], [170, 210, 18]].forEach(([a, b, r]) => {
            x.beginPath();
            x.ellipse(a, b, r, r * 0.8, 0, 0, TAU);
            x.fill();
          });
        } else {
          x.fillStyle = "rgba(0,0,0,.18)";
          x.beginPath();
          for (let s = 0; s < 6; s++) {
            const a = (s / 6) * TAU + Math.PI / 6;
            x.lineTo(w / 2 + Math.cos(a) * 112, h / 2 + Math.sin(a) * 112);
          }
          x.closePath();
          x.fill();
          x.strokeStyle = "#e8b23a";
          x.lineWidth = 6;
          x.beginPath();
          for (let s = 0; s < 6; s++) {
            const a = (s / 6) * TAU + Math.PI / 6;
            x.lineTo(w / 2 + Math.cos(a) * 100, h / 2 + Math.sin(a) * 100);
          }
          x.closePath();
          x.stroke();
          x.fillStyle = "#f0b83a";
          x.beginPath();
          x.moveTo(78, 150);
          x.lineTo(70, 96);
          x.lineTo(100, 122);
          x.lineTo(128, 86);
          x.lineTo(156, 122);
          x.lineTo(186, 96);
          x.lineTo(178, 150);
          x.closePath();
          x.fill();
          x.fillRect(80, 156, 96, 14);
        }
      });
    }
    const goldM = new THREE.MeshStandardMaterial({ color: 0xd49a3c, metalness: 0.92, roughness: 0.32, envMapIntensity: 1.6 });
    const pillarM = K.world(K.stone("wall", 0xb8c2d0), 0.4);
    const plats = HEX.map((h) => {
      const g = new THREE.Group();
      g.position.set(h.x, 0, h.z);
      scene.add(g);
      const base = h.i === 6 ? 0x6a6f7c : new THREE.Color(COLS[h.i].c).getHex();
      const sideM = M(base, { roughness: 0.5, emissive: 0x000000 });
      const tx = patTex(h.i);
      /* غطاء الأسطوانة يدوّر الخامة: نعدّلها عشان التاج يطلع معدول للكاميرا */
      tx.center.set(0.5, 0.5);
      tx.rotation = Math.PI / 2;
      const topM = new THREE.MeshPhysicalMaterial({ map: tx, roughness: 0.5, clearcoat: mob ? 0 : 0.6, clearcoatRoughness: 0.25, envMapIntensity: 0.8, normalMap: K.lib("rock").normalMap, normalScale: new THREE.Vector2(0.18, 0.18), emissive: 0x000000 });
      /* جسم المنصة (الرؤوس على محور z = سداسي مدبّب) + شطف علوي */
      const body = new THREE.Mesh(new THREE.CylinderGeometry(R * 0.97, R * 0.97, 0.42, 6), [sideM, topM, sideM]);
      body.position.y = -0.3;
      body.castShadow = body.receiveShadow = true;
      g.add(body);
      const bev = new THREE.Mesh(new THREE.CylinderGeometry(R * 0.9, R * 0.97, 0.1, 6), [sideM, topM, sideM]);
      bev.position.y = -0.04;
      bev.receiveShadow = true;
      g.add(bev);
      const rim = new THREE.Mesh(new THREE.CylinderGeometry(R * 0.995, R * 0.995, 0.12, 6), goldM);
      rim.position.y = -0.56;
      g.add(rim);
      const pil = new THREE.Mesh(new THREE.CylinderGeometry(R * 0.62, R * 0.7, 4.5, 6), pillarM);
      pil.position.y = -2.85;
      g.add(pil);
      /* هالة اللون المطلوب */
      const halo = new THREE.Mesh(new THREE.RingGeometry(R * 0.98, R * 1.25, 6, 1), new THREE.MeshBasicMaterial({ color: base, transparent: true, opacity: 0, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide }));
      halo.rotation.x = -Math.PI / 2;
      halo.rotation.z = Math.PI / 2;
      halo.position.y = 0.02;
      g.add(halo);
      return { g, sideM, topM, halo, base };
    });

    /* ---------------- القطعة المعزولة: هي اللي تعلن اللون (بدون أي كتابة) ----------------
       مثبتة بالكاميرا بأقصى يسار الشاشة، بنفس شكل قطع الأرض، وتتغير مع كل موجة */
    const callTex = PAT.map((_, i) => plats[i].topM.map);
    const callSide = M(0x6a6f7c, { roughness: 0.5 });
    const callTop = new THREE.MeshStandardMaterial({ color: 0xffffff, map: null, roughness: 0.5 });
    const callGrey = M(0x555b68, { roughness: 0.7 });
    const call = new THREE.Group(),
      callIn = new THREE.Group();
    call.add(callIn);
    {
      const body = new THREE.Mesh(new THREE.CylinderGeometry(R * 0.97, R * 0.97, 0.42, 6), [callSide, callTop, callSide]);
      body.position.y = -0.3;
      const bev = new THREE.Mesh(new THREE.CylinderGeometry(R * 0.9, R * 0.97, 0.1, 6), [callSide, callTop, callSide]);
      bev.position.y = -0.04;
      const rim = new THREE.Mesh(new THREE.CylinderGeometry(R * 0.995, R * 0.995, 0.12, 6), goldM);
      rim.position.y = -0.56;
      const pil = new THREE.Mesh(new THREE.CylinderGeometry(R * 0.62, R * 0.45, 1.1, 6), pillarM);
      pil.position.y = -1.15;
      callIn.add(body, bev, rim, pil);
    }
    scene.add(camera);
    camera.add(call);
    const topPx = 56;
    let callCol = -2,
      callAt = 0;
    function placeCall(col, tt, swap) {
      if (col !== callCol) {
        callCol = col;
        callAt = tt;
        callTop.map = col < 0 ? null : callTex[col];
        callTop.color.setHex(col < 0 ? 0x555b68 : 0xffffff);
        callTop.needsUpdate = true;
        callSide.color.setHex(col < 0 ? 0x454a56 : plats[col].base);
        callSide.emissive.setHex(col < 0 ? 0x000000 : plats[col].base);
        callSide.emissiveIntensity = 0.18;
      }
      const D = 6,
        hh = Math.tan((camera.fov * Math.PI) / 360) * D,
        hw = hh * camera.aspect,
        tall = camera.aspect < 1.05,
        /* كبيرة وواضحة: بالعرض تملا الفراغ يسار الساحة، وبالطول فوق يسار */
        r = tall ? Math.min(hw * 0.38, hh * 0.24) : Math.min(hh * 0.4, Math.max(hh * 0.24, (hw - hh * 0.98) * 0.5)),
        u = Math.min(1, (tt - callAt) / 0.35);
      call.position.set(-hw + r * 1.12, tall ? hh * (1 - (2 * topPx) / (canvas.clientHeight || 600)) - r * 0.95 : hh * 0.06, -D);
      call.rotation.x = (57 * Math.PI) / 180;
      call.scale.setScalar(r / R);
      /* قلبة سريعة لما يتغير اللون */
      callIn.rotation.y = (1 - u) * (1 - u) * Math.PI * 2;
      callIn.scale.setScalar(1 + Math.sin(u * Math.PI) * (swap ? 0.3 : 0.18));
    }

    /* ---------------- الشخصيات ---------------- */
    const chars = new Map();
    function mkChar(col) {
      /* الشخصية الموحدة لكل الألعاب الحركية */
      const c = window.TFM_CHAR.build(THREE, { col, ring: col, rr: 0.36, boxing: 0 });
      K.hero(c);
      c.root.scale.setScalar(CS);
      const arrow = new THREE.Mesh(new THREE.ConeGeometry(0.12, 0.2, 4), new THREE.MeshBasicMaterial({ color: K.glowC(new THREE.Color(col).getHex(), 1.5), toneMapped: false }));
      arrow.rotation.x = Math.PI;
      arrow.visible = false;
      c.root.add(arrow);
      scene.add(c.root);
      return { c, root: c.root, ring: c.ring, disc: c.disc, arrow, ph: 0, x: 0, z: 0, y: 0, h: 0, sp: 0, buf: [], col, fall: null, e: {} };
    }
    K.tune(scene, { basic: 1.3 });
    /* ---------------- الكاميرا (ثابتة، وتطلع كل المنصات بأي شكل شاشة) ---------------- */
    function placeCam() {
      const w = canvas.clientWidth || 300,
        h = canvas.clientHeight || 300;
      K.resize(w, h);
      camera.aspect = w / h;
      const el = (57 * Math.PI) / 180;
      const fitR = 2 * RI + R + 0.2;
      const vf = (camera.fov * Math.PI) / 180;
      const hf = 2 * Math.atan(Math.tan(vf / 2) * camera.aspect);
      const d = Math.max((fitR * Math.sin(el) + 0.9) / Math.tan(vf / 2), (fitR + 0.3) / Math.tan(hf / 2));
      camera.position.set(0, Math.sin(el) * d, Math.cos(el) * d);
      camera.lookAt(0, -0.2, 0.35);
      if (camera.aspect < 1.05) camera.setViewOffset(w, h, 0, -h * 0.012, w, h);
      else camera.view && camera.clearViewOffset();
      camera.updateProjectionMatrix();
    }

    const t0p = performance.now(),
      C0 = { k: "" };
    function update(v, c) {
      placeCam();
      const now = c.now,
        dt = c.dt;
      const tt = (performance.now() - t0p) / 1000;
      falls.forEach((f) => (f.material.map.offset.y = -tt * 1.2));
      /* المنصات */
            plats.forEach((P, i) => {
        const y = c.plat(v, i, now);
        P.g.position.y = y;
        /* رغوة حول العمود، وموجة لما تغطس أو تطلع */
        water.material.uniforms.P.value[i].z = 1;
        if (P.py != null && (P.py - (WATER + 0.3)) * (y - (WATER + 0.3)) < 0) {
          const q = HEX[i];
          K.wave(q.x, q.z, 0x7fa8b8, R * 1.15, null, WATER + 0.06);
          for (let k = 0; k < (mob ? 10 : 22); k++) {
            const a = Math.random() * TAU;
            K.spark(q.x + Math.cos(a) * R, WATER + 0.05, q.z + Math.sin(a) * R, Math.cos(a) * 1.4, 2 + Math.random() * 3, Math.sin(a) * 1.4, 0.6, 0.45, 0.65, 0.8);
            if (k % 2) K.cloud(q.x + Math.cos(a) * R, WATER + 0.2, q.z + Math.sin(a) * R, Math.cos(a) * 0.8, 0.8, Math.sin(a) * 0.8, 0.6, 0.8, { a: 0.2, b: 1.5 });
          }
        }
        P.py = y;
        /* ما فيه أي تلميح على المنصة المطلوبة: اللون يبان على القطعة المعزولة بس */
      });
      placeCall(v && v.ph === "play" && now >= v.A && now < v.U ? c.col.c : -1, tt, c.col.sw);
      if (c.col.sw && now < v.E && C0.k !== v.A + "|" + c.col.i) (C0.k = v.A + "|" + c.col.i), K.shake(0.12);
      /* الشخصيات */
      const keep = new Set();
      (v.ps || []).forEach((p) => {
        if (p.x == null) return;
        keep.add(p.pid);
        let C = chars.get(p.pid);
        if (!C) {
          C = mkChar(c.colOf ? c.colOf(p.t) : ["#3a7bff", "#ff4a4a", "#4fd84a", "#ffc93a"][p.t % 4] || "#3a7bff");
          C.x = p.x;
          C.z = p.z;
          C.h = p.h;
          chars.set(p.pid, C);
        }
        const mine = p.pid === c.me && c.loc;
        let x, z, y, h, air, inWater;
        if (mine) {
          const L = c.loc;
          x = L.x;
          z = L.z;
          y = L.y;
          h = L.h;
          air = !L.g;
          inWater = L.f;
          C.sp = L.sp;
          C.ph = (L.d * Math.PI) / 0.75;
        } else {
          /* الآخرين: تنعيم من آخر المواقع (عرض متأخر 150ms) */
          /* الهوست رجّعه للمنصة: يظهر مكانه الجديد على طول بدون ما ينسحب */
          if (C.rs !== (p.rs || 0)) (C.rs = p.rs || 0), (C.mv = {}), (C.x = p.x), (C.z = p.z);
          const m = window.TFM_MV.at((C.mv = C.mv || {}), 1, [p.ts, p.x, p.z, p.vx || 0, p.vz || 0], now, { ex: 0.2 }),
            k = 1 - Math.exp(-dt * 30),
            far = Math.hypot(m[0] - C.x, m[1] - C.z) > 5,
            nx = far ? m[0] : C.x + (m[0] - C.x) * k,
            nz = far ? m[1] : C.z + (m[1] - C.z) * k,
            g = p.g;
          const md = Math.hypot(nx - C.x, nz - C.z);
          C.sp += (md / Math.max(dt, 1e-3) - C.sp) * Math.min(1, dt * 8);
          if (md > 0.003) C.h = Math.atan2(nx - C.x, nz - C.z);
          C.ph += (md * Math.PI) / 0.75;
          x = nx;
          z = nz;
          h = C.h;
          const hi = hexAt(x, z);
          const top = hi >= 0 ? c.plat(v, hi, now) : -99;
          air = !g;
          inWater = (hi < 0 && !g) || top < WATER;
          if (inWater) y = Math.max(WATER - 1.2, (C.y || 0) - dt * 6);
          else y = air ? Math.max(top, top + 0.55) : top;
          y = C.y + (y - C.y) * Math.min(1, dt * 12);
        }
        if (p.dead && !mine) {
          y = Math.max(WATER - 1.4, (C.y || 0) - dt * 5);
          inWater = true;
        }
        /* السقوط: مشهد كامل (يلوّح، رشّة، يطفو يستنجد، ثم يغرق) */
        const down = p.dead || y < -0.55 || (inWater && y < -0.2);
        if (!down && y > -0.3 && C.fall) (C.fall = null), K.reset(C.c);
        if (down && !C.fall) C.fall = { k: 0, x, z, y0: Math.max(y, WATER + 0.1), h, old: p.dead && v.ph !== "play" && y < WATER ? 1 : 0 };
        C.x = x;
        C.z = z;
        C.y = y;
        C.arrow.visible = p.pid === c.me && !C.fall;
        C.arrow.position.y = 1.36 + Math.sin(tt * 4) * 0.05;
        if (C.fall) {
          C.fall.k += dt;
          K.die(C.c, { kind: "water", k: C.fall.k, x: C.fall.x, z: C.fall.z, y0: C.fall.y0, h: C.fall.h, cs: CS, surf: WATER, hang: 0, me: p.pid === c.me }, dt);
          return;
        }
        const win = v.ph === "rres" && v.res && v.res.win.includes(p.pid) ? 1 : 0;
        const dh = Math.atan2(Math.sin(h - (C.hh || 0)), Math.cos(h - (C.hh || 0)));
        C.hh = (C.hh || 0) + dh * (1 - Math.exp(-dt * 14));
        const vy = (y - (C.oy == null ? y : C.oy)) / Math.max(dt, 1e-3);
        C.oy = y;
        if (air && !C.air) {
          C.at = 0;
          for (let i = 0; i < 5; i++) K.cloud(x + K.rnd(0.25), y + 0.1, z + K.rnd(0.25), K.rnd(1), 0.3, K.rnd(1), 0.26, 0.55, { a: 0.35 });
        }
        if (!air && C.air) {
          C.sq = 0.2;
          for (let i = 0; i < 9; i++) {
            const a = (i / 9) * TAU;
            K.cloud(x + Math.cos(a) * 0.2, y + 0.1, z + Math.sin(a) * 0.2, Math.cos(a) * 1.7, 0.25, Math.sin(a) * 1.7, 0.3, 0.6, { a: 0.4 });
          }
        }
        C.air = air;
        C.at = (C.at || 0) + dt;
        C.sq = (C.sq || 0) * Math.exp(-dt * 11);
        const q = (c.P || []).find((o) => o.id === p.pid) || {};
        C.e.sp = C.sp;
        const hit = q.ht >= 0 && q.ht < 0.75;
        if (q.gh != null) C.hh = q.gh;
        if (hit) C.hh = Math.atan2(-q.hx, -q.hz);
        if (hit && q.ht < 0.25 && !C.hz) {
          C.hz = 1;
          K.pow(x - q.hx * 0.1, y + 1.05 * CS, z - q.hz * 0.1, 0.62);
          K.wave(x, z, 0xffffff, 1.1, null, y + 0.05);
          for (let i = 0; i < 12; i++) K.spark(x, y + 0.7, z, q.hx * 3 + K.rnd(3), 1 + Math.random() * 3, q.hz * 3 + K.rnd(3), 0.4, 1, 0.9, 0.4);
          if (mine) K.shake(0.2);
        } else if (!hit) C.hz = 0;
        const ov = K.act(C.e, { p: q, air, ju: C.at / 0.7, pn: q.pn, ht: hit ? q.ht : -1, hs: 1 });
        K.contact(C.e, q, x, y, z, C.hh, CS, dt);
        const lu = C.e.lun || 0;
        C.c.arms.forEach((a) => a.hand.scale.setScalar(C.e.gl || 1));
        C.root.position.set(x + Math.sin(C.hh) * lu, y + (win ? Math.abs(Math.sin(tt * 5.4)) * 0.45 : 0), z + Math.cos(C.hh) * lu);
        C.root.rotation.set(Math.min(0.1, C.sp * 0.018), C.hh, Math.max(-0.2, Math.min(0.2, dh * -0.25)), "YXZ");
        C.root.scale.set(CS * (1 + C.sq * 0.5), CS * (1 - C.sq), CS * (1 + C.sq * 0.5));
        window.TFM_CHAR.drive(THREE, C.c, { v: Math.min(2.6, C.sp / CS), air, vy: vy / CS, win, ov }, dt);
        C.ring.visible = C.disc.visible = !air;
      });
      chars.forEach((C, pid) => {
        if (!keep.has(pid)) {
          scene.remove(C.root);
          chars.delete(pid);
        }
      });
      window.TFM_SHOVE && window.TFM_SHOVE.draw(THREE, scene, (id) => (chars.get(id) || {}).root);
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
  window.CPL3D = { create };
})();
