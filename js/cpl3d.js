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
    const renderer = new THREE.WebGLRenderer({ canvas, antialias: !mob, powerPreference: "high-performance" });
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, mob ? 1.5 : 1.75));
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.1;
    renderer.shadowMap.enabled = true;
    renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    const scene = new THREE.Scene();
    scene.background = new THREE.Color(0x07101e);
    scene.fog = new THREE.Fog(0x07101e, 22, 48);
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
    scene.add(new THREE.HemisphereLight(0x9ab8ff, 0x1a2030, 0.9));
    const sun = new THREE.DirectionalLight(0xffe2b0, 1.5);
    sun.position.set(-6, 14, 8);
    sun.castShadow = true;
    sun.shadow.mapSize.set(mob ? 1024 : 2048, mob ? 1024 : 2048);
    Object.assign(sun.shadow.camera, { left: -9, right: 9, top: 9, bottom: -9, near: 1, far: 40 });
    sun.shadow.bias = -0.0006;
    scene.add(sun);
    const warmL = new THREE.PointLight(0xffb050, 18, 26, 1.4);
    warmL.position.set(0, 6, -9);
    scene.add(warmL);

    /* ---------------- الماء ---------------- */
    const rip = ctex(
      256,
      256,
      (x, w, h) => {
        x.fillStyle = "#0b3a6a";
        x.fillRect(0, 0, w, h);
        const r = rng(9);
        for (let i = 0; i < 70; i++) {
          x.strokeStyle = `rgba(${120 + r() * 80},${190 + r() * 50},255,${(0.12 + r() * 0.25).toFixed(2)})`;
          x.lineWidth = 1 + r() * 2.5;
          const cx = r() * w,
            cy = r() * h,
            rr = 8 + r() * 26;
          x.beginPath();
          x.ellipse(cx, cy, rr, rr * 0.35, 0, 0, Math.PI);
          x.stroke();
        }
      },
      [9, 9]
    );
    const water = new THREE.Mesh(new THREE.PlaneGeometry(70, 70), new THREE.MeshStandardMaterial({ map: rip, color: 0x6aa8ff, roughness: 0.18, metalness: 0.25, emissive: 0x06224a, emissiveIntensity: 0.8 }));
    water.rotation.x = -Math.PI / 2;
    water.position.y = WATER;
    water.receiveShadow = true;
    scene.add(water);
    const rip2 = rip.clone();
    rip2.needsUpdate = true;
    rip2.repeat.set(6, 6);
    const water2 = new THREE.Mesh(new THREE.PlaneGeometry(70, 70), new THREE.MeshBasicMaterial({ map: rip2, transparent: true, opacity: 0.25, blending: THREE.AdditiveBlending, depthWrite: false }));
    water2.rotation.x = -Math.PI / 2;
    water2.position.y = WATER + 0.02;
    scene.add(water2);

    /* ---------------- المحيط: صخور، شلالات، فوانيس، رايات ---------------- */
    const rockM = M(0x2a3242, { roughness: 0.95, flatShading: true });
    const trimM = new THREE.MeshStandardMaterial({ color: 0xffb040, emissive: 0xff9020, emissiveIntensity: 1.4 });
    const rr = rng(3);
    for (let i = 0; i < 22; i++) {
      const a = (i / 22) * TAU;
      const d = 11.5 + rr() * 1.5;
      const front = Math.sin(a) > 0.2; /* الصخور القريبة من الكاميرا أقصر عشان ما تغطي */
      const h = front ? 0.8 + rr() * 0.8 : 2.5 + rr() * 3 + (Math.sin(a) < 0 ? 1.5 : 0);
      const g = new THREE.BoxGeometry(3 + rr() * 1.5, h, 2.2 + rr());
      const P = g.attributes.position;
      for (let k = 0; k < P.count; k++) {
        P.setX(k, P.getX(k) * (1 + (rr() - 0.5) * 0.15));
        P.setZ(k, P.getZ(k) * (1 + (rr() - 0.5) * 0.15));
      }
      g.computeVertexNormals();
      const m = new THREE.Mesh(g, rockM);
      m.position.set(Math.cos(a) * d, WATER + h / 2 - 0.3, Math.sin(a) * d);
      m.rotation.y = -a + rr() * 0.3;
      m.receiveShadow = true;
      scene.add(m);
      if (i % 2 === 0) {
        const t = new THREE.Mesh(new THREE.BoxGeometry(2.6, 0.08, 0.08), trimM);
        t.position.set(Math.cos(a) * (d - 1.2), WATER + h - 0.25, Math.sin(a) * (d - 1.2));
        t.rotation.y = -a + Math.PI / 2;
        scene.add(t);
      }
    }
    /* فوانيس */
    const lampM = new THREE.MeshStandardMaterial({ color: 0xffd080, emissive: 0xffa030, emissiveIntensity: 2 });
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
    const goldM = new THREE.MeshStandardMaterial({ color: 0xffc040, emissive: 0xff9a10, emissiveIntensity: 1.1, metalness: 0.4, roughness: 0.35 });
    const pillarM = M(0x252b38, { roughness: 0.9, flatShading: true });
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
      const topM = new THREE.MeshStandardMaterial({ map: tx, roughness: 0.45, emissive: 0x000000 });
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

    /* ---------------- الشخصيات ---------------- */
    const chars = new Map();
    function mkChar(col) {
      const c = new THREE.Color(col);
      const bodyM = M(c, { roughness: 0.45 });
      const dark = M(c.clone().multiplyScalar(0.7), { roughness: 0.5 });
      const white = M(0xffffff, { roughness: 0.3 });
      const black = M(0x10121a, { roughness: 0.3 });
      const root = new THREE.Group();
      const hips = new THREE.Group();
      hips.position.y = 0.45;
      root.add(hips);
      const torso = new THREE.Group();
      torso.position.y = 0.45;
      root.add(torso);
      const b = new THREE.Mesh(new THREE.CapsuleGeometry(0.3, 0.42, 6, 14), bodyM);
      b.position.y = 0.38;
      torso.add(b);
      const head = new THREE.Group();
      head.position.y = 0.92;
      torso.add(head);
      const hd = new THREE.Mesh(new THREE.SphereGeometry(0.32, 18, 14), bodyM);
      head.add(hd);
      /* عيون غاضبة */
      [-1, 1].forEach((s) => {
        const e = new THREE.Mesh(new THREE.SphereGeometry(0.085, 12, 8), white);
        e.scale.set(1, 1.15, 0.5);
        e.position.set(0.11 * s, 0.03, 0.28);
        head.add(e);
        const p = new THREE.Mesh(new THREE.SphereGeometry(0.04, 8, 6), black);
        p.position.set(0.1 * s, 0.02, 0.32);
        head.add(p);
        const br = new THREE.Mesh(new THREE.BoxGeometry(0.15, 0.035, 0.03), black);
        br.position.set(0.11 * s, 0.13, 0.3);
        br.rotation.z = -0.45 * s;
        head.add(br);
      });
      const arms = [-1, 1].map((s) => {
        const sh = new THREE.Group();
        sh.position.set(0.33 * s, 0.6, 0);
        torso.add(sh);
        const a = new THREE.Mesh(new THREE.CapsuleGeometry(0.085, 0.3, 4, 8), bodyM);
        a.position.y = -0.2;
        sh.add(a);
        const hand = new THREE.Mesh(new THREE.SphereGeometry(0.1, 10, 8), bodyM);
        hand.position.y = -0.43;
        sh.add(hand);
        return sh;
      });
      const legs = [-1, 1].map((s) => {
        const hp = new THREE.Group();
        hp.position.set(0.13 * s, 0, 0);
        hips.add(hp);
        const l = new THREE.Mesh(new THREE.CapsuleGeometry(0.1, 0.24, 4, 8), dark);
        l.position.y = -0.2;
        hp.add(l);
        const f = new THREE.Mesh(new THREE.SphereGeometry(0.12, 10, 8), dark);
        f.scale.set(1, 0.6, 1.35);
        f.position.set(0, -0.42, 0.04);
        hp.add(f);
        return hp;
      });
      root.traverse((o) => o.isMesh && (o.castShadow = true));
      /* حلقة باللون تحت اللاعب + سهم فوق شخصيتي */
      const ring = new THREE.Mesh(new THREE.RingGeometry(0.42, 0.56, 28), new THREE.MeshBasicMaterial({ color: c, transparent: true, opacity: 0.9, depthWrite: false }));
      ring.rotation.x = -Math.PI / 2;
      ring.position.y = 0.03;
      root.add(ring);
      const arrow = new THREE.Mesh(new THREE.ConeGeometry(0.14, 0.26, 4), new THREE.MeshBasicMaterial({ color: 0xffffff }));
      arrow.rotation.x = Math.PI;
      arrow.position.y = 2.0;
      arrow.visible = false;
      root.add(arrow);
      scene.add(root);
      return { root, torso, hips, head, arms, legs, ring, arrow, ph: 0, x: 0, z: 0, y: 0, h: 0, sp: 0, buf: [], wasW: 0, col };
    }
    /* رشّة ماء */
    const fx = [];
    const dropM = new THREE.MeshBasicMaterial({ color: 0xcdeeff, transparent: true });
    function splash(x, z) {
      const ring = new THREE.Mesh(new THREE.RingGeometry(0.3, 0.45, 24), new THREE.MeshBasicMaterial({ color: 0xe8f8ff, transparent: true, depthWrite: false }));
      ring.rotation.x = -Math.PI / 2;
      ring.position.set(x, WATER + 0.05, z);
      scene.add(ring);
      const drops = [];
      const n = lowFx ? 4 : 10;
      for (let i = 0; i < n; i++) {
        const d = new THREE.Mesh(new THREE.SphereGeometry(0.08, 6, 5), dropM.clone());
        d.position.set(x, WATER + 0.1, z);
        const a = Math.random() * TAU;
        d.userData.v = V3(Math.cos(a) * (1 + Math.random() * 1.5), 3 + Math.random() * 2.5, Math.sin(a) * (1 + Math.random() * 1.5));
        scene.add(d);
        drops.push(d);
      }
      fx.push({ ring, drops, t: 0 });
    }

    /* ---------------- الكاميرا (ثابتة، وتطلع كل المنصات بأي شكل شاشة) ---------------- */
    function placeCam() {
      const w = canvas.clientWidth || 300,
        h = canvas.clientHeight || 300;
      const pr = renderer.getPixelRatio();
      if (canvas.width !== Math.round(w * pr) || canvas.height !== Math.round(h * pr)) renderer.setSize(w, h, false);
      camera.aspect = w / h;
      const el = (57 * Math.PI) / 180;
      const fitR = 2 * RI + R + 0.2;
      const vf = (camera.fov * Math.PI) / 180;
      const hf = 2 * Math.atan(Math.tan(vf / 2) * camera.aspect);
      const d = Math.max((fitR * Math.sin(el) + 0.9) / Math.tan(vf / 2), (fitR + 0.3) / Math.tan(hf / 2));
      camera.position.set(0, Math.sin(el) * d, Math.cos(el) * d);
      camera.lookAt(0, -0.2, 0.35);
      camera.updateProjectionMatrix();
    }

    const t0p = performance.now();
    function update(v, c) {
      placeCam();
      const now = c.now,
        dt = c.dt;
      const tt = (performance.now() - t0p) / 1000;
      rip.offset.set(tt * 0.012, tt * 0.02);
      rip2.offset.set(-tt * 0.018, tt * 0.01);
      falls.forEach((f) => (f.material.map.offset.y = -tt * 1.2));
      /* المنصات */
      const inWin = v && v.ph === "play" && now >= v.A && now < v.E;
      const warn = inWin && v.E - now <= 700;
      plats.forEach((P, i) => {
        const y = c.plat(v, i, now);
        P.g.position.y = y;
        const safe = v && v.col === i && i !== 6;
        let em = 0,
          emc = 0x000000;
        if (inWin && safe) {
          em = 0.35 + 0.25 * Math.sin(tt * 10);
          emc = P.base;
        } else if (warn && !safe) {
          em = Math.sin(tt * 28) > 0 ? 0.55 : 0;
          emc = 0xff2020;
        }
        P.sideM.emissive.setHex(emc);
        P.sideM.emissiveIntensity = em;
        P.topM.emissive.setHex(emc);
        P.topM.emissiveIntensity = em * 0.5;
        P.halo.material.opacity = inWin && safe ? 0.55 + 0.35 * Math.sin(tt * 8) : 0;
        /* غير المطلوبة تبهت شوي وقت المهلة */
        P.topM.color.setScalar(inWin && !safe ? 0.72 : 1);
      });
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
          if (!C.buf.length || C.buf[C.buf.length - 1].t !== p.ts) {
            C.buf.push({ t: p.ts, x: p.x, z: p.z, g: p.g });
            if (C.buf.length > 8) C.buf.shift();
          }
          const rt = now - 150;
          const B = C.buf;
          let tx = B[B.length - 1].x,
            tz = B[B.length - 1].z,
            g = B[B.length - 1].g;
          for (let k = B.length - 1; k > 0; k--) {
            if (B[k - 1].t <= rt) {
              const a = B[k - 1],
                b = B[k];
              const u = Math.max(0, Math.min(1, (rt - a.t) / Math.max(1, b.t - a.t)));
              tx = a.x + (b.x - a.x) * u;
              tz = a.z + (b.z - a.z) * u;
              g = u < 0.5 ? a.g : b.g;
              break;
            }
          }
          const k = Math.min(1, dt * 14);
          const nx = C.x + (tx - C.x) * k,
            nz = C.z + (tz - C.z) * k;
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
        /* رشّة لما يوصل الماء */
        if (y < WATER + 0.1 && !C.splashed) {
          C.splashed = 1;
          splash(x, z);
        }
        if (y > WATER + 0.6) C.splashed = 0;
        C.x = x;
        C.z = z;
        C.y = y;
        C.root.position.set(x, y, z);
        C.root.rotation.y = h;
        C.root.visible = y > WATER - 1.3;
        /* الحركات */
        const w = Math.min(1, C.sp / 4);
        const sw = Math.sin(C.ph) * 0.8 * w;
        const win = v.ph === "rres" && v.res && v.res.win.includes(p.pid);
        C.legs[0].rotation.x = air ? -0.6 : sw;
        C.legs[1].rotation.x = air ? 0.3 : -sw;
        const flail = inWater || (y < -0.3 && air);
        C.arms[0].rotation.set(flail ? -2.6 + Math.sin(tt * 18) * 0.5 : air ? -2.2 : win ? -2.6 + Math.sin(tt * 8) * 0.3 : -sw * 0.9, 0, -0.15 - (air ? 0.4 : 0));
        C.arms[1].rotation.set(flail ? -2.6 + Math.cos(tt * 18) * 0.5 : air ? -2.2 : win ? -2.6 + Math.cos(tt * 8) * 0.3 : sw * 0.9, 0, 0.15 + (air ? 0.4 : 0));
        C.torso.position.y = 0.45 + Math.abs(Math.cos(C.ph)) * 0.06 * w + (win ? Math.abs(Math.sin(tt * 6)) * 0.35 : 0);
        C.torso.rotation.x = 0.18 * w;
        C.torso.scale.y = 1 + Math.sin(tt * 2.4 + x) * 0.015 * (1 - w);
        C.ring.visible = !air && !inWater;
        C.arrow.visible = p.pid === c.me;
        C.arrow.position.y = 2.0 + Math.sin(tt * 4) * 0.08;
      });
      chars.forEach((C, pid) => {
        if (!keep.has(pid)) {
          scene.remove(C.root);
          chars.delete(pid);
        }
      });
      /* المؤثرات */
      for (let i = fx.length - 1; i >= 0; i--) {
        const F = fx[i];
        F.t += dt;
        F.ring.scale.setScalar(1 + F.t * 5);
        F.ring.material.opacity = Math.max(0, 1 - F.t / 0.8);
        F.drops.forEach((d) => {
          d.userData.v.y -= 14 * dt;
          d.position.addScaledVector(d.userData.v, dt);
          d.material.opacity = Math.max(0, 1 - F.t / 0.9);
        });
        if (F.t > 1) {
          scene.remove(F.ring);
          F.drops.forEach((d) => scene.remove(d));
          fx.splice(i, 1);
        }
      }
      renderer.render(scene, camera);
    }
    return {
      update,
      dispose() {
        renderer.dispose();
      },
    };
  }
  window.CPL3D = { create };
})();
