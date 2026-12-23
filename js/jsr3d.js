/* جسر الحمم — المشهد ثلاثي الأبعاد (Three.js r158)
   • بحيرة حمم متحركة، صخور وشلالات حمم ورايات، ومسار لكل لاعب: صخرة ← جسر 3×3 ← صخرة…
   • الاختيار يبني الجسر: المربعات الآمنة ترتفع وتتوهج، والخطرة تهتز وتنهار.
   • الناجي يمشي على الطريق (أقصر مسار) للصخرة الجاية، والمخطئ يطيح بالحمم.
   • الحسم كله من منطق اللعبة؛ الرسم بس يعرض النتيجة. */
(function () {
  "use strict";
  const TAU = Math.PI * 2;
  const SEG = 4.8,
    LANE = 4.2,
    TILE = 0.94;
  const T_REV = 1200,
    T_BLD = 1000,
    T_RES = 2000;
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
    const L = opt.logic;
    const mob = matchMedia("(pointer:coarse)").matches || Math.min(screen.width, screen.height) < 700;
    const lowFx = matchMedia("(prefers-reduced-motion: reduce)").matches;
    const renderer = new THREE.WebGLRenderer({ canvas, antialias: !mob, powerPreference: "high-performance" });
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, mob ? 1.5 : 1.75));
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.05;
    renderer.shadowMap.enabled = !mob;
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
    scene.add(new THREE.HemisphereLight(0xffc89a, 0x3a1006, 0.75));
    const key = new THREE.DirectionalLight(0xffe0b8, 1.1);
    key.position.set(-5, 12, 6);
    key.castShadow = !mob;
    key.shadow.mapSize.set(1024, 1024);
    Object.assign(key.shadow.camera, { left: -12, right: 12, top: 12, bottom: -12, near: 1, far: 40 });
    scene.add(key);
    scene.add(key.target);
    const lavaL = new THREE.PointLight(0xff6a1a, 30, 22, 1.4);
    scene.add(lavaL);

    /* الحمم */
    const lavaTex = ctex(
      256,
      256,
      (x, w, h) => {
        const g = x.createLinearGradient(0, 0, w, h);
        g.addColorStop(0, "#ff5a0a");
        g.addColorStop(0.5, "#ff9a1a");
        g.addColorStop(1, "#ff4a06");
        x.fillStyle = g;
        x.fillRect(0, 0, w, h);
        const r = rng(4);
        /* قشرة داكنة متشققة والحمم المضيئة بالشقوق */
        for (let i = 0; i < 70; i++) {
          const cx = r() * w,
            cy = r() * h,
            rr = 12 + r() * 22;
          x.fillStyle = `rgba(${40 + r() * 30},${12 + r() * 10},6,${(0.78 + r() * 0.2).toFixed(2)})`;
          x.beginPath();
          for (let k = 0; k < 7; k++) {
            const a = (k / 7) * TAU + r() * 0.4;
            const d = rr * (0.7 + r() * 0.5);
            x.lineTo(cx + Math.cos(a) * d, cy + Math.sin(a) * d);
          }
          x.closePath();
          x.fill();
        }
        for (let i = 0; i < 50; i++) {
          x.fillStyle = `rgba(255,${200 + r() * 55},${90 + r() * 80},${(0.35 + r() * 0.5).toFixed(2)})`;
          x.fillRect(r() * w, r() * h, 2 + r() * 3, 2 + r() * 3);
        }
      },
      [14, 24]
    );
    const lava = new THREE.Mesh(new THREE.PlaneGeometry(80, 140), new THREE.MeshStandardMaterial({ map: lavaTex, emissive: 0xff6a10, emissiveMap: lavaTex, emissiveIntensity: 1.0, roughness: 0.7 }));
    lava.rotation.x = -Math.PI / 2;
    lava.position.set(0, -1.2, -40);
    scene.add(lava);

    /* المحيط: صخور على الجوانب وشلالات حمم ورايات */
    const rockM = M(0x2a1e1a, { roughness: 0.95, flatShading: true });
    const rr = rng(8);
    for (let i = 0; i < 26; i++) {
      for (const sd of [-1, 1]) {
        const h = 2 + rr() * 5;
        const g = new THREE.BoxGeometry(3 + rr() * 2, h, 3 + rr() * 2);
        const P = g.attributes.position;
        for (let k = 0; k < P.count; k++) {
          P.setX(k, P.getX(k) * (1 + (rr() - 0.5) * 0.2));
          P.setZ(k, P.getZ(k) * (1 + (rr() - 0.5) * 0.2));
        }
        g.computeVertexNormals();
        const m = new THREE.Mesh(g, rockM);
        m.position.set(sd * (13 + rr() * 3), -1.2 + h / 2, 6 - i * 4.6);
        m.rotation.y = rr() * 3;
        scene.add(m);
      }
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

    /* المادة المشتركة للبلاط والصخور */
    const stoneM = M(0x3a2c28, { roughness: 0.9, flatShading: true });
    const rimM = new THREE.MeshStandardMaterial({ color: 0xff9a2a, emissive: 0xff7a10, emissiveIntensity: 1.3 });
    const ghostM = new THREE.MeshStandardMaterial({ color: 0x241a18, transparent: true, opacity: 0.55, emissive: 0xff7a10, emissiveIntensity: 0.15 });
    const ghostEdge = new THREE.LineBasicMaterial({ color: 0xffa040, transparent: true, opacity: 0.6 });
    const safeM = new THREE.MeshStandardMaterial({ color: 0xffd23a, emissive: 0xffa010, emissiveIntensity: 0.9, roughness: 0.4 });
    const darkM = M(0x2a2220, { roughness: 0.9 });
    const tileG = new THREE.BoxGeometry(TILE, 0.32, TILE);
    const edgeG = new THREE.EdgesGeometry(tileG);

    /* ---------------- المسارات ---------------- */
    const lanes = new Map(); /* pid -> lane */
    function laneX(i, n) {
      return (i - (n - 1) / 2) * LANE;
    }
    function mkStone(x, z) {
      const g = new THREE.Group();
      g.position.set(x, 0, z);
      const s = new THREE.Mesh(new THREE.BoxGeometry(3.3, 1.6, 1.7), stoneM);
      s.position.y = -0.8;
      s.castShadow = s.receiveShadow = true;
      g.add(s);
      const rim = new THREE.Mesh(new THREE.BoxGeometry(3.34, 0.06, 1.74), rimM);
      rim.position.y = -0.05;
      g.add(rim);
      scene.add(g);
      return g;
    }
    function mkBridge(x, z) {
      /* 9 بلاطات بشكل "شبح" لين ينكشف النمط */
      const g = new THREE.Group();
      g.position.set(x, 0, z);
      const tiles = [];
      for (let k = 0; k < 9; k++) {
        const r = (k / 3) | 0,
          c = k % 3;
        const t = new THREE.Group();
        t.position.set((c - 1) * 1.0, -0.17, -(2 - r) * 1.0 - 0.5 - 0.85);
        const m = new THREE.Mesh(tileG, ghostM);
        m.receiveShadow = true;
        const e = new THREE.LineSegments(edgeG, ghostEdge);
        t.add(m, e);
        g.add(t);
        tiles.push({ t, m, e, k, r, c, st: "ghost", fall: 0, vy: 0 });
      }
      scene.add(g);
      return { g, tiles, pat: null, shown: 0 };
    }
    function setPattern(B, pat) {
      B.pat = pat;
      B.tiles.forEach((T) => {
        const safe = pat[T.k] === "1";
        T.m.material = safe ? safeM : darkM;
        T.st = safe ? "safe" : "bad";
        T.e.visible = false;
      });
    }

    /* ---------------- الشخصيات ---------------- */
    function mkChar(col) {
      const c = new THREE.Color(col);
      const bodyM = M(c, { roughness: 0.45 });
      const white = M(0xffffff, { roughness: 0.4 });
      const black = M(0x0e0e14, { roughness: 0.3 });
      const root = new THREE.Group();
      const torso = new THREE.Group();
      torso.position.y = 0.45;
      root.add(torso);
      const b = new THREE.Mesh(new THREE.CapsuleGeometry(0.3, 0.75, 8, 16), bodyM);
      b.position.y = 0.55;
      torso.add(b);
      [-1, 1].forEach((s) => {
        const e = new THREE.Mesh(new THREE.CapsuleGeometry(0.045, 0.1, 4, 8), black);
        e.position.set(0.1 * s, 0.85, 0.27);
        torso.add(e);
        const hl = new THREE.Mesh(new THREE.SphereGeometry(0.018, 6, 4), white);
        hl.position.set(0.1 * s + 0.015, 0.9, 0.31);
        torso.add(hl);
      });
      const arms = [-1, 1].map((s) => {
        const sh = new THREE.Group();
        sh.position.set(0.31 * s, 0.6, 0);
        torso.add(sh);
        const a = new THREE.Mesh(new THREE.CapsuleGeometry(0.06, 0.26, 4, 8), bodyM);
        a.position.y = -0.17;
        sh.add(a);
        const hand = new THREE.Mesh(new THREE.SphereGeometry(0.11, 10, 8), white);
        hand.position.y = -0.38;
        sh.add(hand);
        return sh;
      });
      const legs = [-1, 1].map((s) => {
        const hp = new THREE.Group();
        hp.position.set(0.12 * s, 0.45, 0);
        root.add(hp);
        const l = new THREE.Mesh(new THREE.CapsuleGeometry(0.07, 0.24, 4, 8), bodyM);
        l.position.y = -0.18;
        hp.add(l);
        const f = new THREE.Mesh(new THREE.SphereGeometry(0.12, 10, 8), white);
        f.scale.set(1, 0.65, 1.45);
        f.position.set(0, -0.4, 0.05);
        hp.add(f);
        const sole = new THREE.Mesh(new THREE.BoxGeometry(0.2, 0.04, 0.3), bodyM);
        sole.position.set(0, -0.46, 0.05);
        hp.add(sole);
        return hp;
      });
      root.traverse((o) => o.isMesh && (o.castShadow = true));
      const ring = new THREE.Mesh(new THREE.RingGeometry(0.4, 0.52, 28), new THREE.MeshBasicMaterial({ color: c, transparent: true, opacity: 0.85, depthWrite: false }));
      ring.rotation.x = -Math.PI / 2;
      ring.position.y = 0.02;
      root.add(ring);
      const arrow = new THREE.Mesh(new THREE.ConeGeometry(0.14, 0.26, 4), new THREE.MeshBasicMaterial({ color: 0xffffff }));
      arrow.rotation.x = Math.PI;
      arrow.position.y = 2.1;
      root.add(arrow);
      scene.add(root);
      return { root, torso, arms, legs, ring, arrow, ph: 0 };
    }

    /* ---------------- جزيئات ---------------- */
    const embers = [];
    const emberM = new THREE.MeshBasicMaterial({ color: 0xffb040 });
    for (let i = 0; i < (lowFx || mob ? 18 : 40); i++) {
      const e = new THREE.Mesh(new THREE.SphereGeometry(0.04, 4, 3), emberM);
      e.userData = { s: Math.random() * 100 };
      scene.add(e);
      embers.push(e);
    }
    const fx = [];
    function burst(x, z) {
      const n = lowFx ? 5 : 12;
      for (let i = 0; i < n; i++) {
        const d = new THREE.Mesh(new THREE.SphereGeometry(0.08, 5, 4), new THREE.MeshBasicMaterial({ color: 0xffc040, transparent: true }));
        d.position.set(x, -1.1, z);
        const a = Math.random() * TAU;
        d.userData.v = V3(Math.cos(a) * 1.5, 3 + Math.random() * 3, Math.sin(a) * 1.5);
        scene.add(d);
        fx.push({ d, t: 0 });
      }
    }

    /* ---------------- التحديث ---------------- */
    let camZ = 6,
      shake = 0;
    const t0p = performance.now();
    function laneOf(p, i, n, c) {
      let Ln = lanes.get(p.pid);
      const x = laneX(i, n);
      if (!Ln) {
        Ln = { x, ch: mkChar(c.colOf(p.t)), stones: new Map(), bridges: new Map(), pos: V3(x, 0, 0), fallY: 0, dead: 0 };
        lanes.set(p.pid, Ln);
      }
      return Ln;
    }
    function stoneFor(Ln, k) {
      if (!Ln.stones.has(k)) Ln.stones.set(k, mkStone(Ln.x, -k * SEG));
      return Ln.stones.get(k);
    }
    function bridgeFor(Ln, k) {
      if (!Ln.bridges.has(k)) Ln.bridges.set(k, mkBridge(Ln.x, -k * SEG));
      return Ln.bridges.get(k);
    }
    function tileWorld(Ln, k, cell) {
      const r = (cell / 3) | 0,
        c = cell % 3;
      return V3(Ln.x + (c - 1) * 1.0, 0, -k * SEG - (2 - r) * 1.0 - 0.5 - 0.85);
    }
    function update(v, c) {
      const now = c.now,
        dt = c.dt;
      const tt = (performance.now() - t0p) / 1000;
      lavaTex.offset.set(tt * 0.01, -tt * 0.015);
      falls.forEach((f) => (f.material.map.offset.y = -tt * 0.8));
      const pl = v.pl || [];
      const n = Math.max(1, pl.length);
      let maxAt = 0;
      pl.forEach((p) => {
        if (!p.out) maxAt = Math.max(maxAt, p.at || 0);
      });
      const rev = (v.ph === "rev" || v.ph === "final") && v.R;
      pl.forEach((p, i) => {
        const Ln = laneOf(p, i, n, c);
        const at = p.at || 0;
        /* أثناء الكشف: الناجي كان على الصخرة at-1 ويعبر الجسر at-1 */
        const crossing = rev && !v.af && p.ok && p.out !== v.rdr && now < v.NX + 50;
        const fellNow = rev && !v.af && p.out === v.rdr;
        const k = crossing ? at - 1 : at; /* رقم الجسر الحالي */
        for (let s = Math.max(0, k - 1); s <= k + 1; s++) stoneFor(Ln, s);
        const B = !p.out || fellNow ? bridgeFor(Ln, k) : null;
        /* تنظيف القديم */
        Ln.stones.forEach((g, s) => {
          if (s < k - 2) {
            scene.remove(g);
            Ln.stones.delete(s);
          }
        });
        Ln.bridges.forEach((Bb, s) => {
          if (s < k - 2) {
            scene.remove(Bb.g);
            Ln.bridges.delete(s);
          }
        });
        /* حالة البلاطات */
        if (B) {
          if (rev && now >= v.R && v.rdr != null && p.pk != null && (crossing || fellNow || v.af)) {
            const pat = p.pk >= 0 && v.cards ? v.cards[p.pk] : "000000000";
            if (B.pat !== pat) setPattern(B, pat);
            const u = Math.max(0, Math.min(1, (now - v.B) / 350));
            B.tiles.forEach((T) => {
              if (T.st === "safe") {
                T.t.position.y = -0.6 + 0.43 * (now < v.B ? 0 : 1 - Math.pow(1 - u, 3));
              } else if (now >= v.B) {
                /* اهتزاز ثم سقوط */
                const q = (now - v.B) / 1000;
                if (q < 0.3) {
                  T.t.position.x = (T.c - 1) * 1.0 + Math.sin(q * 90) * 0.04;
                  T.t.position.y = -0.17;
                } else T.t.position.y = -0.17 - Math.pow(q - 0.3, 2) * 9;
              } else T.t.position.y = -0.17;
              /* المخطئ: بعد ما يدخل ينهار الجسر كامل */
              if (fellNow && now > v.Z + 700) T.t.position.y = Math.min(T.t.position.y, -0.17 - Math.pow((now - v.Z - 700) / 1000, 2) * 9);
            });
          } else if (!rev || (!crossing && !fellNow)) {
            if (B.pat !== null && v.ph === "sel") {
              /* جسر جديد بنفس الرقم (جولة انعادت): نرجّعه شبح */
              B.pat = null;
              B.tiles.forEach((T) => {
                T.m.material = ghostM;
                T.e.visible = true;
                T.st = "ghost";
                T.t.position.set((T.c - 1) * 1.0, -0.17, T.t.position.z);
              });
            }
            /* وميض خفيف وقت الاختيار */
            if (v.ph === "sel" && now >= v.S) ghostM.emissiveIntensity = 0.15 + 0.1 * Math.sin(tt * 6);
          }
        }
        /* موقع الشخصية */
        const ch = Ln.ch;
        const stonePos = (s) => V3(Ln.x, 0, -s * SEG);
        let pos = stonePos(k),
          y = 0,
          walk = 0,
          fall = 0,
          face = Math.PI;
        if (p.out && !fellNow) {
          /* طاح بجولة سابقة: مختفي تحت الحمم */
          pos = stonePos(k);
          y = -3;
        } else if (rev && now >= v.Z && (crossing || fellNow)) {
          const pat = p.pk >= 0 && v.cards ? [...v.cards[p.pk]].map(Number) : [0, 0, 0, 0, 0, 0, 0, 0, 0];
          const path = crossing ? L.pathCells(pat, v.cin, v.cout) || [] : null;
          const u = Math.min(1, (now - v.Z) / (T_RES - 200));
          if (crossing && path.length) {
            const pts = [stonePos(k).add(V3((v.cin - 1) * 1.0, 0, -0.5)), ...path.map((cell) => tileWorld(Ln, k, cell)), stonePos(k + 1).add(V3((v.cout - 1) * 1.0, 0, 0.4)), stonePos(k + 1)];
            const f = u * (pts.length - 1);
            const a = Math.min(pts.length - 2, Math.floor(f)),
              w = f - a;
            pos = pts[a].clone().lerp(pts[a + 1], w);
            y = Math.sin(w * Math.PI) * 0.25; /* قفزات صغيرة بين البلاطات */
            const d = pts[a + 1].clone().sub(pts[a]);
            if (d.lengthSq() > 1e-4) face = Math.atan2(d.x, d.z);
            walk = u < 1 ? 1 : 0;
          } else {
            /* المخطئ: يقفز للمدخل ثم يطيح */
            const entry = tileWorld(Ln, k, 6 + v.cin);
            const w = Math.min(1, u * 2.2);
            pos = stonePos(k).lerp(entry, w);
            const entSafe = pat[6 + v.cin] === 1;
            y = Math.sin(w * Math.PI) * 0.5;
            if (w >= 1) {
              const tf = (now - v.Z - 455) / 1000 - (entSafe ? 0.25 : 0);
              if (tf > 0) {
                y = -Math.pow(tf, 2) * 9;
                fall = 1;
              }
            }
            face = Math.PI;
          }
        } else if (rev && v.af && now >= v.Z) {
          /* الكل غلط: الكل يتلخبط بمكانه */
          y = 0;
        }
        if (v.ph === "final" && v.res && v.res.win.includes(p.pid) && (!v.NX || now > v.NX)) y = Math.abs(Math.sin(tt * 6)) * 0.4;
        /* رشّة لما يوصل الحمم */
        if (y < -1.1 && !Ln.splashed) {
          Ln.splashed = 1;
          burst(pos.x, pos.z);
          shake = lowFx ? 0 : 0.35;
        }
        if (y > -0.5) Ln.splashed = 0;
        ch.root.position.set(pos.x, y, pos.z);
        ch.root.visible = y > -2.4;
        ch.root.rotation.y = face;
        ch.ph += dt * (walk ? 12 : 0);
        const sw = Math.sin(ch.ph) * 0.7 * walk;
        ch.legs[0].rotation.x = sw;
        ch.legs[1].rotation.x = -sw;
        ch.arms[0].rotation.x = fall ? -2.6 + Math.sin(tt * 20) * 0.4 : -sw * 0.8;
        ch.arms[1].rotation.x = fall ? -2.6 + Math.cos(tt * 20) * 0.4 : sw * 0.8;
        ch.torso.scale.y = 1 + Math.sin(tt * 2.5 + i) * 0.015;
        ch.ring.visible = y > -0.05 && y < 0.05;
        ch.arrow.visible = p.pid === c.me;
        ch.arrow.position.y = 2.1 + Math.sin(tt * 4) * 0.08;
      });
      lanes.forEach((Ln, pid) => {
        if (!pl.some((p) => p.pid === pid)) {
          scene.remove(Ln.ch.root);
          Ln.stones.forEach((g) => scene.remove(g));
          Ln.bridges.forEach((B) => scene.remove(B.g));
          lanes.delete(pid);
        }
      });
      /* الكاميرا: تتبع الصخرة الحالية للناجين، وتطلع كل المسارات */
      let focusK = maxAt;
      if (rev && !v.af && now < v.NX) {
        const u = Math.max(0, Math.min(1, (now - v.Z) / T_RES));
        focusK = maxAt - 1 + u;
      }
      const w = canvas.clientWidth || 300,
        h = canvas.clientHeight || 300;
      const pr = renderer.getPixelRatio();
      if (canvas.width !== Math.round(w * pr) || canvas.height !== Math.round(h * pr)) renderer.setSize(w, h, false);
      camera.aspect = w / h;
      const halfW = (n * LANE) / 2 + 0.6;
      const vf = (camera.fov * Math.PI) / 180;
      const hf = 2 * Math.atan(Math.tan(vf / 2) * camera.aspect);
      const el = (48 * Math.PI) / 180;
      const dist = Math.max(halfW / Math.tan(hf / 2), 7.5 / Math.tan(vf / 2) * 0.62);
      const tz = -focusK * SEG - 1.9;
      camZ += (tz - camZ) * Math.min(1, dt * 3);
      shake = Math.max(0, shake - dt);
      camera.position.set((Math.random() - 0.5) * shake * 0.3, Math.sin(el) * dist, camZ + Math.cos(el) * dist);
      camera.lookAt(0, -0.3, camZ - 0.6);
      camera.updateProjectionMatrix();
      key.position.set(-5, 12, camZ + 6);
      key.target.position.set(0, 0, camZ);
      lavaL.position.set(0, 1.5, camZ - 3);
      lava.position.z = camZ - 30;
      decor.position.z = Math.round(camZ / 14) * 14;
      /* الجمر */
      embers.forEach((e) => {
        const s = e.userData.s;
        const yy = ((tt * 0.6 + s) % 4) - 1;
        e.position.set(Math.sin(s * 7.3) * 11, yy, camZ - 8 + Math.cos(s * 3.1) * 9);
        e.visible = yy < 2.5;
      });
      for (let i = fx.length - 1; i >= 0; i--) {
        const F = fx[i];
        F.t += dt;
        F.d.userData.v.y -= 12 * dt;
        F.d.position.addScaledVector(F.d.userData.v, dt);
        F.d.material.opacity = Math.max(0, 1 - F.t);
        if (F.t > 1) {
          scene.remove(F.d);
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
  window.JSR3D = { create };
})();
