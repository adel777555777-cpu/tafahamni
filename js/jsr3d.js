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
    Object.assign(key.shadow.camera, { left: -12, right: 12, top: 12, bottom: -12, near: 1, far: 40 });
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
        o.position.set((i % 2 ? 1 : -1) * (13.5 + rr() * 6), LVY - 0.4, 8 - (i / n) * 120);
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

    /* المادة المشتركة للبلاط والصخور */
    const stoneM = K.world(K.stone("wall", 0xe0d2ce), 0.45),
      capM = K.world(K.stone("slab"), 0.5);
    const rimM = new THREE.MeshStandardMaterial({ color: 0xd49a3c, metalness: 0.92, roughness: 0.32, envMapIntensity: 1.6 });
    const ghostM = K.world(K.stone("slab", 0x9a8a88, { transparent: true, opacity: 0.6, emissive: 0xff7a10, emissiveIntensity: 0.15 }), 0.5);
    const ghostEdge = new THREE.LineBasicMaterial({ color: 0xffa040, transparent: true, opacity: 0.6 });
    const safeM = new THREE.MeshStandardMaterial({ color: 0xffd23a, emissive: 0xffa010, emissiveIntensity: 0.75, roughness: 0.3, metalness: 0.3, envMapIntensity: 1.2 });
    const darkM = K.world(K.stone("rock", 0x8a7a78), 0.6);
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
      const s = new THREE.Mesh(new THREE.BoxGeometry(3.3, 1.6, 1.7), [stoneM, stoneM, capM, stoneM, stoneM, stoneM]);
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
        m.castShadow = true;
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
    /* ---------------- جزيئات ---------------- */
    K.tune(scene, { basic: 1.4 });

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
                y = -0.01;
                fall = tf;
              }
            }
            face = Math.PI;
          }
        } else if (rev && v.af && now >= v.Z) {
          /* الكل غلط: الكل يتلخبط بمكانه */
          y = 0;
        }
        if (v.ph === "final" && v.res && v.res.win.includes(p.pid) && (!v.NX || now > v.NX)) y = Math.abs(Math.sin(tt * 6)) * 0.4;
        const gone = p.out && !fellNow;
        ch.arrow.visible = p.pid === c.me && !fall && !gone;
        ch.arrow.position.y = 1.36 + Math.sin(tt * 4) * 0.05;
        if (gone) {
          /* بدأت الجولة اللي بعدها وهو لسا يغرق: نكمّل مشهد سقوطه لين يخلص */
          const D = Ln.df;
          if (!D || !K.die(ch.c, { kind: "lava", k: (now - D.t) / 1000, x: D.x, z: D.z, y0: 0, h: D.h, cs: CS, surf: LVY, hang: 0.22, pop: 2.6 }, dt)) (ch.root.visible = false), (Ln.df = null);
          return;
        }
        if (fall) {
          /* يحاول يتوازن، يطيح بالحمم، يستنجد ويغرق */
          Ln.fell = 1;
          Ln.df = { t: now - fall * 1000, x: pos.x, z: pos.z, h: face };
          if (ch.ring) ch.ring.visible = ch.disc.visible = false;
          K.die(ch.c, { kind: "lava", k: fall, x: pos.x, z: pos.z, y0: 0, h: face, cs: CS, surf: LVY, me: p.pid === c.me, hang: 0.22, pop: 2.6 }, dt);
          return;
        }
        if (Ln.fell) (Ln.fell = 0), (Ln.df = null), K.reset(ch.c);
        const won = v.ph === "final" && v.res && v.res.win.includes(p.pid) && (!v.NX || now > v.NX) ? 1 : 0;
        const air = y > 0.03 && !won,
          sp = Math.hypot(pos.x - (ch.ox == null ? pos.x : ch.ox), pos.z - (ch.oz == null ? pos.z : ch.oz)) / Math.max(dt, 1e-3);
        ch.ox = pos.x;
        ch.oz = pos.z;
        ch.sp += (Math.min(6, sp) - ch.sp) * Math.min(1, dt * 10);
        const tf = v.ph === "sel" || !walk ? Math.PI : face,
          dh = Math.atan2(Math.sin(tf - (ch.hh == null ? tf : ch.hh)), Math.cos(tf - (ch.hh == null ? tf : ch.hh)));
        ch.hh = (ch.hh == null ? tf : ch.hh) + dh * (1 - Math.exp(-dt * 12));
        ch.at = air ? (ch.at || 0) + dt : 0;
        if (!air && ch.air) {
          ch.sq = 0.16;
          for (let q = 0; q < 6; q++) K.cloud(pos.x + K.rnd(0.2), 0.1, pos.z + K.rnd(0.2), K.rnd(1.6), 0.25, K.rnd(1.6), 0.26, 0.5, { a: 0.35 });
        }
        ch.air = air;
        ch.sq = (ch.sq || 0) * Math.exp(-dt * 11);
        const jy = air ? y * 1.7 : y,
          vy = (jy - (ch.oy || 0)) / Math.max(dt, 1e-3);
        ch.oy = jy;
        const ov = K.act(ch.e, { air, ju: ch.at / 0.34, pn: -1, ht: -1 });
        ch.root.visible = true;
        ch.root.position.set(pos.x, jy, pos.z);
        ch.root.rotation.set(0, won ? 0 : ch.hh, Math.max(-0.2, Math.min(0.2, dh * -0.25)), "YXZ");
        ch.root.scale.set(CS * (1 + ch.sq * 0.5), CS * (1 - ch.sq), CS * (1 + ch.sq * 0.5));
        window.TFM_CHAR.drive(THREE, ch.c, { v: air ? 0 : Math.min(2.5, ch.sp / CS), air, vy: vy / CS, win: won, ov }, dt);
        ch.ring.visible = ch.disc.visible = !air && !won;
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
        /* لو فيه أحد طايح: الكاميرا تنتظر سقوطه قبل ما تتقدم */
        const lag = pl.some((p) => p.out === v.rdr) ? 1100 : 0,
          u = Math.max(0, Math.min(1, (now - v.Z - lag) / (T_RES - lag)));
        focusK = maxAt - 1 + u;
      }
      const w = canvas.clientWidth || 300,
        h = canvas.clientHeight || 300;
      K.resize(w, h);
      camera.aspect = w / h;
      const halfW = (n * LANE) / 2 + 0.6;
      const vf = (camera.fov * Math.PI) / 180;
      const hf = 2 * Math.atan(Math.tan(vf / 2) * camera.aspect);
      const el = (48 * Math.PI) / 180;
      const dist = Math.max(halfW / Math.tan(hf / 2), 7.5 / Math.tan(vf / 2) * 0.62);
      const tz = -focusK * SEG - 1.9;
      camZ += (tz - camZ) * Math.min(1, dt * 3);
      camera.position.set(0, Math.sin(el) * dist, camZ + Math.cos(el) * dist);
      camera.lookAt(0, -0.3, camZ - 0.6);
      camera.updateProjectionMatrix();
      key.position.set(-5, 12, camZ + 6);
      key.target.position.set(0, 0, camZ);
      lavaL.position.set(0, 1.5, camZ - 3);
      lava.position.z = camZ - 30;
      lava.material.uniforms.cz.value = camZ - 4;
      decor.position.z = Math.round(camZ / 14) * 14;
      /* الجمر */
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
      dispose() {
        K.dispose();
        renderer.dispose();
      },
    };
  }
  window.JSR3D = { create };
})();
