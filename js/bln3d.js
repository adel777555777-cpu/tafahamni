/* بالونة الحظ — مشهد ثلاثي الأبعاد: بالونة لاتكس لامعة، منفاخ حقيقي، وانفجار بقطع مطاط */
(function () {
  "use strict";
  const TAU = Math.PI * 2;
  function create(THREE, canvas, list, opt) {
    opt = opt || {};
    const mob = matchMedia("(pointer:coarse)").matches || Math.min(screen.width, screen.height) < 700;
    const R = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: true, powerPreference: "high-performance" });
    R.setPixelRatio((window.TFM_PR ? window.TFM_PR(mob) : Math.min(devicePixelRatio || 1, mob ? 1.7 : 2)));
    R.toneMapping = THREE.ACESFilmicToneMapping;
    R.toneMappingExposure = 1.15;
    R.shadowMap.enabled = true;
    R.shadowMap.type = THREE.PCFSoftShadowMap;
    const S = new THREE.Scene(), cam = new THREE.PerspectiveCamera(30, 1, 0.1, 60);
    /* p112: أجواء الماب */
    window.TFM_SCN && window.TFM_SCN(THREE, S, "party", { r: 3.6 });
    /* إضاءة استديو: صناديق ضوء تنعكس على اللاتكس */
    (() => {
      const c = document.createElement("canvas");
      c.width = 512;
      c.height = 256;
      const x = c.getContext("2d"), g = x.createLinearGradient(0, 0, 0, 256);
      g.addColorStop(0, "#5a4a9a");
      g.addColorStop(0.45, "#4a3a86");
      g.addColorStop(1, "#33266a");
      x.fillStyle = g;
      x.fillRect(0, 0, 512, 256);
      const box = (a, b, w, h, col) => {
        x.fillStyle = col;
        x.filter = "blur(5px)";
        x.fillRect(a, b, w, h);
        x.filter = "none";
      };
      box(70, 40, 60, 92, "#fff");
      box(300, 56, 34, 70, "#ffe2b0");
      box(420, 30, 44, 60, "#cfe4ff");
      box(180, 12, 90, 16, "#fff");
      const t = new THREE.CanvasTexture(c);
      t.mapping = THREE.EquirectangularReflectionMapping;
      t.colorSpace = THREE.SRGBColorSpace;
      const pm = new THREE.PMREMGenerator(R);
      S.environment = pm.fromEquirectangular(t).texture;
      pm.dispose();
    })();
    S.add(new THREE.HemisphereLight(0xffffff, 0x3a2470, 0.7));
    const key = new THREE.DirectionalLight(0xfff3df, 2.1);
    key.position.set(-3, 7, 5);
    key.castShadow = true;
    key.shadow.mapSize.set(1024, 1024);
    Object.assign(key.shadow.camera, { left: -6, right: 6, top: 6, bottom: -3, near: 1, far: 20 });
    key.shadow.radius = 5;
    S.add(key);
    const std = (color, o) => new THREE.MeshStandardMaterial(Object.assign({ color, roughness: 0.35, metalness: 0 }, o));
    /* مسرح */
    const W = Math.max(1, list.length) * 1.75;
    const fl = new THREE.Mesh(new THREE.CylinderGeometry(list.length > 1 ? W * 0.62 : 1.9, list.length > 1 ? W * 0.66 : 2.05, 0.2, 72), std(0x2b1a5a, { roughness: 0.28, metalness: 0.25 }));
    fl.position.y = -0.1;
    fl.scale.z = list.length > 1 ? 0.36 : 1;
    fl.receiveShadow = true;
    const rim = new THREE.Mesh(new THREE.TorusGeometry(list.length > 1 ? W * 0.62 : 1.9, 0.035, 10, 96), new THREE.MeshStandardMaterial({ color: 0xffc94a, metalness: 0.9, roughness: 0.22, emissive: 0x6a3c00, emissiveIntensity: 0.5 }));
    rim.rotation.x = Math.PI / 2;
    rim.scale.y = fl.scale.z;
    S.add(fl, rim);
    /* شكل البالونة: دمعة حقيقية (الأصل عند العقدة) */
    const pts = [];
    for (let i = 0; i <= 40; i++) {
      const a = (i / 40) * Math.PI, y = 0.62 - 0.62 * Math.cos(a);
      const neck = Math.pow(Math.min(1, y / 0.5), 0.62);
      pts.push(new THREE.Vector2(Math.max(0.0008, Math.sin(a) * 0.5 * (0.52 + 0.48 * neck)), y));
    }
    const balG = new THREE.LatheGeometry(pts, 56);
    const knotG = new THREE.LatheGeometry([[0.004, 0.02], [0.03, 0], [0.045, -0.035], [0.07, -0.075], [0.055, -0.08], [0.012, -0.055]].map((p) => new THREE.Vector2(...p)), 22);
    /* منفاخ معدني مع مقبض ينزل */
    const gold = std(0xffc040, { metalness: 0.85, roughness: 0.25 }), steel = std(0xcfd4e6, { metalness: 0.9, roughness: 0.2 }), dark = std(0x1a1430, { roughness: 0.4 }), red = std(0xe8303c, { roughness: 0.3 });
    let pump = null;
    if (opt.pump) {
      pump = new THREE.Group();
      const add = (g, m, x, y, z, p) => {
        const e = new THREE.Mesh(g, m);
        e.position.set(x, y, z);
        e.castShadow = e.receiveShadow = true;
        (p || pump).add(e);
        return e;
      };
      add(new THREE.CylinderGeometry(0.42, 0.48, 0.09, 40), dark, 0, 0.045, 0);
      add(new THREE.CylinderGeometry(0.17, 0.19, 0.72, 36), red, 0, 0.45, 0);
      [0.12, 0.78].forEach((y) => add(new THREE.CylinderGeometry(0.205, 0.205, 0.07, 36), gold, 0, y, 0));
      const h = new THREE.Group();
      pump.add(h);
      add(new THREE.CylinderGeometry(0.032, 0.032, 0.62, 16), steel, 0, 1.02, 0, h);
      const bar = add(new THREE.CapsuleGeometry(0.055, 0.42, 6, 16), dark, 0, 1.35, 0, h);
      bar.rotation.z = Math.PI / 2;
      [-1, 1].forEach((s) => {
        const e = add(new THREE.CapsuleGeometry(0.066, 0.1, 6, 16), red, 0.2 * s, 1.35, 0, h);
        e.rotation.z = Math.PI / 2;
      });
      pump.userData.h = h;
      pump.position.set(-0.95, 0, 0.35);
      S.add(pump);
      /* خرطوم من المنفاخ للبالونة */
      const cv = new THREE.CatmullRomCurve3([[-0.76, 0.16, 0.35], [-0.5, 0.05, 0.55], [-0.15, 0.05, 0.4], [0.2, 0.1, 0.1], [0.3, 0.42, 0]].map((p) => new THREE.Vector3(...p)));
      add(new THREE.TubeGeometry(cv, 40, 0.038, 12), dark, 0, 0, 0, S);
      add(new THREE.CylinderGeometry(0.06, 0.09, 0.14, 24), gold, 0.3, 0.46, 0, S);
      add(new THREE.CylinderGeometry(0.2, 0.26, 0.4, 30), dark, 0.3, 0.2, 0, S);
    }
    const col = (c) => new THREE.Color(c).convertSRGBToLinear().convertLinearToSRGB();
    const B = list.map((q, i) => {
      const g = new THREE.Group();
      const m = new THREE.MeshPhysicalMaterial({ color: col(q.col), roughness: 0.16, clearcoat: 1, clearcoatRoughness: 0.06, transparent: true, opacity: 0.97, envMapIntensity: 1.35, sheen: 0.4, sheenColor: col(q.col) });
      const b = new THREE.Mesh(balG, m);
      b.castShadow = true;
      const k = new THREE.Mesh(knotG, m);
      g.add(b, k);
      const x = opt.pump ? 0.3 : (i - (list.length - 1) / 2) * -1.75;
      g.position.set(x, opt.pump ? 0.56 : 0.75, 0);
      S.add(g);
      let st = null;
      if (!opt.pump) {
        st = new THREE.Mesh(new THREE.CylinderGeometry(0.008, 0.008, 0.68, 6), std(0xffffff));
        st.position.set(x, 0.34, 0);
        S.add(st);
      }
      return { q, g, b, m, k, st, x, s: 0.2, v: 0, n: 0, tilt: 0, vt: 0, dead: 0, base: col(q.col) };
    });
    const size = (n) => 0.42 + 1.32 * Math.pow(Math.min(1, n / (opt.max || 30)), 0.62) * (opt.pump ? 1 : 0.86);
    /* قطع المطاط والقصاصات */
    const bits = [];
    const bitG = (() => {
      const g = new THREE.SphereGeometry(0.5, 7, 5, 0, 1.1, 0.7, 0.9);
      g.center();
      return g;
    })();
    function burst(e, big) {
      const n = mob ? 22 : 36, r = e.s * 0.5;
      for (let i = 0; i < n; i++) {
        const conf = i % 3 === 0, m = new THREE.Mesh(conf ? new THREE.PlaneGeometry(0.07, 0.12) : bitG, conf ? new THREE.MeshBasicMaterial({ color: [0xffd84a, 0xffffff, 0x6ad8ff, 0xff6bb5][i % 4], side: THREE.DoubleSide }) : new THREE.MeshStandardMaterial({ color: e.base, roughness: 0.3, side: THREE.DoubleSide }));
        const a = Math.random() * TAU, u = Math.random() * 2 - 1, q = Math.sqrt(1 - u * u);
        m.position.set(e.g.position.x + Math.cos(a) * q * r, e.g.position.y + e.s * 0.62 + u * r, Math.sin(a) * q * r);
        if (!conf) m.scale.setScalar(0.16 + Math.random() * 0.3);
        const p = 3 + Math.random() * 5;
        m.userData = { v: [Math.cos(a) * q * p, u * p + 2.5, Math.sin(a) * q * p], w: [Math.random() * 14 - 7, Math.random() * 14 - 7], l: 1.6 + Math.random() * 0.8, d: conf ? 2.6 : 1.1 };
        S.add(m);
        bits.push(m);
      }
      const f = new THREE.Mesh(new THREE.RingGeometry(0.86, 1, 48), new THREE.MeshBasicMaterial({ color: 0xffffff, transparent: true, side: THREE.DoubleSide, depthWrite: false }));
      f.position.set(e.g.position.x, e.g.position.y + e.s * 0.62, 0.2);
      f.userData = { ring: 1, l: 0.35, s: e.s };
      S.add(f);
      bits.push(f);
      shake = 0.5;
    }
    let shake = 0, T = 0, pk = 9, w0 = 0, h0 = 0, dead = 0, last = performance.now(), raf = 0;
    function step(dt) {
      T += dt;
      const w = canvas.clientWidth || 300, h = canvas.clientHeight || 200;
      if (w !== w0 || h !== h0) {
        w0 = w;
        h0 = h;
        R.setSize(w, h, false);
        cam.aspect = w / h;
        cam.updateProjectionMatrix();
      }
      const span = opt.pump ? 3.1 : Math.max(3.4, W + 0.5), hgt = opt.pump ? 3.5 : 3;
      const d = Math.max(hgt / 2 / Math.tan((15 * Math.PI) / 180), span / 2 / Math.tan((15 * Math.PI) / 180) / cam.aspect) + 0.9;
      shake *= Math.exp(-dt * 7);
      cam.position.set((Math.random() - 0.5) * shake * 0.3, hgt * 0.62 + (Math.random() - 0.5) * shake * 0.3, d);
      cam.lookAt(0, hgt * 0.44, 0);
      if (pump) {
        pk += dt;
        const y = pk < 0.09 ? pk / 0.09 : pk < 0.34 ? 1 - (pk - 0.09) / 0.25 : 0;
        pump.userData.h.position.y = -0.4 * y;
      }
      B.forEach((e, i) => {
        if (e.dead) {
          e.g.visible = false;
          return;
        }
        e.g.visible = true;
        /* نابض: يكبر ويرتج مثل المطاط */
        const to = size(e.n);
        for (let k = 0; k < 3; k++) {
          e.v += (260 * (to - e.s) - 13 * e.v) * (dt / 3);
          e.s += e.v * (dt / 3);
        }
        const st = Math.max(0, Math.min(1, (e.n - (opt.safe || 16)) / 10));
        const tr = st * 0.012 * Math.sin(T * 60), wob = Math.max(-0.12, Math.min(0.12, e.v * 0.035));
        e.g.scale.set(e.s * (1 - wob + tr), e.s * (1 + wob), e.s * (1 - wob - tr));
        e.vt += (-34 * e.tilt - 2.6 * e.vt + Math.sin(T * 1.3 + i * 2) * 0.5) * dt;
        e.tilt += e.vt * dt;
        e.g.rotation.z = e.tilt * 0.5;
        e.g.rotation.x = Math.sin(T * 1.1 + i) * 0.03;
        /* كل ما كبرت: المطاط يرق ويشف ويفتح لونه */
        const th = Math.min(1, e.n / (opt.max || 30));
        e.m.color.copy(e.base).lerp(WHT, th * 0.22);
        e.m.opacity = 0.98 - th * 0.24;
        e.m.emissive.setRGB(1, 0.12, 0.05);
        e.m.emissiveIntensity = st * (0.12 + 0.12 * Math.sin(T * 9));
      });
      for (let i = bits.length - 1; i >= 0; i--) {
        const m = bits[i], u = m.userData;
        u.l -= dt;
        if (u.l <= 0) {
          S.remove(m);
          bits.splice(i, 1);
          continue;
        }
        if (u.ring) {
          m.scale.setScalar(u.s * (0.5 + (0.35 - u.l) * 7));
          m.material.opacity = u.l / 0.35;
          continue;
        }
        const f = Math.exp(-dt * u.d);
        u.v[0] *= f;
        u.v[2] *= f;
        u.v[1] = u.v[1] * f - 9 * dt * (u.d > 2 ? 0.45 : 1);
        m.position.x += u.v[0] * dt;
        m.position.y = Math.max(0.02, m.position.y + u.v[1] * dt);
        m.position.z += u.v[2] * dt;
        m.rotation.x += u.w[0] * dt;
        m.rotation.y += u.w[1] * dt;
      }
      R.render(S, cam);
    }
    const WHT = new THREE.Color(1, 1, 1);
    const loop = (t) => {
      if (dead) return;
      if (!canvas.isConnected) return api.dispose();
      raf = requestAnimationFrame(loop);
      const dt = Math.min(0.05, (t - last) / 1000);
      last = t;
      dt > 0 && step(dt);
    };
    const api = {
      set(i, n, kick) {
        const e = B[i];
        if (!e || e.dead) return;
        if (n > e.n || kick) (e.vt += (Math.random() - 0.5) * 1.6), (e.v += 1.1);
        e.n = n;
      },
      pump: () => (pk = 0),
      pop(i) {
        const e = B[i];
        if (!e || e.dead) return;
        e.dead = 1;
        burst(e);
      },
      gone(i) {
        B[i] && (B[i].dead = 1);
        if (B[i] && B[i].st) B[i].st.scale.y = 0.4;
      },
      step,
      w: () => w0 + "x" + h0,
      x: (i) => {
        const v = new THREE.Vector3(B[i].x, 0, 0).project(cam);
        return (v.x * 0.5 + 0.5) * 100;
      },
      dispose() {
        if (dead) return;
        dead = 1;
        cancelAnimationFrame(raf);
        R.dispose();
        try {
          R.forceContextLoss();
        } catch (e) {}
      },
    };
    raf = requestAnimationFrame(loop);
    return api;
  }
  window.BLN3D = { create };
})();
