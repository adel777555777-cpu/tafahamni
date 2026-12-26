/* جسر الحظ — المشهد ثلاثي الأبعاد (Three.js r158)
   منصة دائرية بالنص، ستة جسور خشب بحبال، وست جزر عليها كوينز بعدد قيمتها، وتحتها وادي حمم.
   الانهيار: إنذار ← ألواح تنحني ← تتفكك من النص ← الحبال تنقطع ← الشخصيات تطيح.
   الحسم كله من منطق اللعبة؛ هنا الرسم بس، وكل الأجهزة تحسب نفس الحركة من وقت الكشف. */
(function () {
  "use strict";
  const TAU = Math.PI * 2;
  const R0 = 3.5, /* المنصة */
    R1 = 8.4, /* نهاية الجسر */
    RI = 10.15, /* مركز الجزيرة */
    IR = 1.95,
    BW = 1.5, /* عرض الجسر */
    NP = 13, /* ألواح كل جسر */
    NS = 8, /* قطع كل حبل */
    CS = 1.55; /* حجم الشخصية */
  function rng(s) {
    return () => {
      s |= 0;
      s = (s + 0x6d2b79f5) | 0;
      let t = Math.imul(s ^ (s >>> 15), 1 | s);
      t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
  }
  const cl = (v, a, b) => Math.max(a, Math.min(b, v)),
    ease = (u) => (u <= 0 ? 0 : u >= 1 ? 1 : u * u * (3 - 2 * u));

  function create(THREE, canvas, opt) {
    const T = opt.TM;
    const mob = matchMedia("(pointer:coarse)").matches || Math.min(screen.width, screen.height) < 700;
    const lowFx = matchMedia("(prefers-reduced-motion: reduce)").matches;
    const renderer = new THREE.WebGLRenderer({ canvas, antialias: false, powerPreference: "high-performance" });
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, mob ? 1.5 : 1.75));
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.08;
    renderer.shadowMap.enabled = true;
    renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    const scene = new THREE.Scene();
    scene.background = new THREE.Color(0x0e0608);
    scene.fog = new THREE.Fog(0x14080a, 48, 100);
    const camera = new THREE.PerspectiveCamera(30, 1, 1, 160);
    /* p112: أجواء الماب */
    window.TFM_SCN && window.TFM_SCN(THREE, scene, "lava", { r: 16 });
    const V3 = (x, y, z) => new THREE.Vector3(x, y, z);
    const ctex = (w, h, fn) => {
      const c = document.createElement("canvas");
      c.width = w;
      c.height = h;
      fn(c.getContext("2d"), w, h);
      const t = new THREE.CanvasTexture(c);
      t.colorSpace = THREE.SRGBColorSpace;
      t.anisotropy = 4;
      return t;
    };
    scene.add(new THREE.HemisphereLight(0xc8ccff, 0x8a3416, 1.0));
    const key = new THREE.DirectionalLight(0xffedd6, 2.6);
    key.position.set(-7, 18, 8);
    key.castShadow = true;
    key.shadow.mapSize.set(mob ? 1024 : 2048, mob ? 1024 : 2048);
    key.shadow.bias = -0.0005;
    key.shadow.normalBias = 0.03;
    Object.assign(key.shadow.camera, { left: -14, right: 14, top: 14, bottom: -14, near: 1, far: 50 });
    scene.add(key);
    const K = window.TFM_CINE(THREE, { renderer, scene, camera, mob, RM: lowFx, sun: key, exposure: 1.0 });
    const GL = K.glowC;

    /* ---------------- الوادي والحمم ---------------- */
    const NO = `float h(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453);}float n(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h(i),h(i+vec2(1,0)),f.x),mix(h(i+vec2(0,1)),h(i+vec2(1,1)),f.x),f.y);}float fb(vec2 p){return n(p)*.55+n(p*2.1+3.)*.3+n(p*4.3+7.)*.15;}`;
    const LAVA_FS = `uniform float t,uL,cz;varying vec3 w;${NO}void main(){vec2 p=w.xz*.42;float a=fb(p*.9+vec2(t*.05,-t*.035)),b=fb(p*2.1-vec2(t*.04,-t*.03)+a*2.6),r=fb(p*5.+b*2.);float q=b*.8+r*.25;vec3 c=mix(mix(vec3(.13,.065,.06),vec3(.3,.19,.175),fb(p*9.)),vec3(.8,.17,.02),smoothstep(.56,.8,q));c=mix(c,vec3(1.,.6,.12),smoothstep(.72,.88,q));float d=length(vec2(w.x*.8,cz-w.z));c=mix(c,vec3(.09,.03,.03),smoothstep(12.,34.,d)*.92);gl_FragColor=vec4(uL>.5?pow(c,vec3(2.2))*1.35:c,1.);}`;
    const lava = new THREE.Mesh(
      new THREE.PlaneGeometry(120, 120),
      new THREE.ShaderMaterial({
        uniforms: { t: K.uT, uL: K.uL, cz: { value: 0 } },
        vertexShader: "varying vec3 w;void main(){vec4 q=modelMatrix*vec4(position,1.);w=q.xyz;gl_Position=projectionMatrix*viewMatrix*q;}",
        fragmentShader: LAVA_FS,
      }),
    );
    lava.rotation.x = -Math.PI / 2;
    lava.position.y = -8;
    scene.add(lava);

    const rr = rng(21),
      O = new THREE.Object3D();
    const rockM = K.stone("rock", new THREE.Color(0.9, 0.74, 0.72)),
      stoneM = K.world(K.stone("wall", 0xb9aeb6), 0.42),
      topM = K.world(K.stone("slab", new THREE.Color(0.82, 0.78, 0.84)), 0.36),
      goldM = new THREE.MeshStandardMaterial({ color: 0xffc65a, metalness: 0.8, roughness: 0.32, envMapIntensity: 2, emissive: 0x6a3c08, emissiveIntensity: 0.6 });
    const mesh = (g, m, x, y, z, sh) => {
      const e = new THREE.Mesh(g, m);
      e.position.set(x || 0, y || 0, z || 0);
      if (sh) e.castShadow = e.receiveShadow = true;
      scene.add(e);
      return e;
    };
    /* جدران الوادي */
    {
      const n = mob ? 34 : 56,
        im = new THREE.InstancedMesh(K.orb(5, (x, y, z) => [0.72 + K.f3(x * 2 + 5, y * 2, z * 2, 4) * 0.62, 0]), rockM, n);
      for (let i = 0; i < n; i++) {
        const a = (i / n) * TAU,
          d = 26 + rr() * 8,
          k = 2.2 + rr() * 2.2;
        O.position.set(Math.sin(a) * d, -7 + rr() * 2.5, -Math.cos(a) * d);
        O.rotation.set(rr() * 0.5, rr() * TAU, rr() * 0.5);
        O.scale.set(k, k * (Math.cos(a) > 0 ? 1.5 : 0.8), k);
        O.updateMatrix();
        im.setMatrixAt(i, O.matrix);
      }
      im.frustumCulled = false;
      scene.add(im);
    }
    /* عمود صخري تحت كل منصة */
    const pillar = (x, z, r) => {
      mesh(new THREE.CylinderGeometry(r * 0.98, r * 0.62, 8, 12, 3), rockM, x, -4.55, z);
      mesh(new THREE.CylinderGeometry(r, r * 0.98, 0.55, 28), stoneM, x, -0.28, z, 1);
      const top = mesh(new THREE.CircleGeometry(r * 0.9, 32), topM, x, 0.012, z);
      top.rotation.x = -Math.PI / 2;
      top.receiveShadow = true;
      const ring = mesh(new THREE.TorusGeometry(r * 0.93, 0.055, 6, 48), goldM, x, 0.03, z);
      ring.rotation.x = Math.PI / 2;
    };
    pillar(0, 0, R0);
    /* التاج المضيء بنص المنصة */
    {
      const tex = ctex(256, 256, (c) => {
        c.translate(128, 132);
        c.shadowColor = "#ffb020";
        c.shadowBlur = 22;
        c.fillStyle = "#ffcb4d";
        c.beginPath();
        [[-72, 40], [-84, -40], [-38, -4], [0, -62], [38, -4], [84, -40], [72, 40]].forEach((p, i) => (i ? c.lineTo(p[0], p[1]) : c.moveTo(p[0], p[1])));
        c.closePath();
        c.fill();
        c.fillRect(-72, 50, 144, 16);
      });
      const m = mesh(new THREE.PlaneGeometry(2.7, 2.7), new THREE.MeshBasicMaterial({ map: tex, transparent: true, depthWrite: false, toneMapped: false }), 0, 0.03, 0);
      m.rotation.x = -Math.PI / 2;
    }

    /* ---------------- الفوانيس ---------------- */
    const lampM = new THREE.MeshBasicMaterial({ color: GL(0xffb43c, 2.1), toneMapped: false }),
      lamps = [];
    const lamp = (x, z, h) => lamps.push([x, z, h || 0.62]);

    /* ---------------- الجسور ---------------- */
    const woodTex = ctex(256, 64, (c, w, h) => {
      c.fillStyle = "#9a5b2c";
      c.fillRect(0, 0, w, h);
      const R = rng(5);
      for (let i = 0; i < 70; i++) {
        c.strokeStyle = R() < 0.5 ? "rgba(60,28,8,.45)" : "rgba(255,196,128,.2)";
        c.lineWidth = 0.6 + R() * 2;
        const y = R() * h;
        c.beginPath();
        c.moveTo(0, y);
        c.bezierCurveTo(w * 0.3, y + R() * 6 - 3, w * 0.7, y + R() * 6 - 3, w, y);
        c.stroke();
      }
      c.fillStyle = "#3a2410";
      [10, w - 14].forEach((x) => [14, h - 18].forEach((y) => c.fillRect(x, y, 5, 5)));
    });
    const woodM = new THREE.MeshStandardMaterial({ map: woodTex, roughness: 0.75, emissive: 0x2a0f02, emissiveIntensity: 0.6 }),
      beamM = new THREE.MeshStandardMaterial({ map: woodTex, color: 0x8a6a55, roughness: 0.85 }),
      ropeM = new THREE.MeshStandardMaterial({ color: 0xd6a25c, roughness: 0.9, emissive: 0x3a1e06 });
    const PL = (R1 - R0) / NP;
    const inst = (g, m, n, sh) => {
      const im = new THREE.InstancedMesh(g, m, n);
      im.frustumCulled = false;
      if (sh) im.castShadow = im.receiveShadow = true;
      scene.add(im);
      return im;
    };
    const planks = inst(new THREE.BoxGeometry(BW, 0.13, PL * 0.86), woodM, 6 * NP, 1),
      beams = inst(new THREE.BoxGeometry(0.14, 0.14, PL * 1.02), beamM, 6 * NP * 2),
      rails = inst(new THREE.CylinderGeometry(0.045, 0.045, 1, 6), ropeM, 6 * 2 * NS, 1),
      ties = inst(new THREE.CylinderGeometry(0.028, 0.028, 1, 5), ropeM, 6 * 2 * (NS - 1));
    const posts = inst(new THREE.CylinderGeometry(0.11, 0.13, 1.05, 8), beamM, 6 * 4, 1),
      caps = inst(new THREE.SphereGeometry(0.14, 10, 8), goldM, 6 * 4);

    let angles = null; /* بالطول: جسر 1 فوق · بالعرض: جسر 1 يمين فوق */
    const dirOf = (b) => {
      const a = angles[b];
      return { x: Math.sin(a), z: -Math.cos(a), px: Math.cos(a), pz: Math.sin(a), a };
    };
    /* مكان على الجسر: s من 0 (المنصة) إلى 1 (الجزيرة)، w يمين/يسار */
    const at = (b, s, w, y) => {
      const d = dirOf(b),
        r = R0 + (R1 - R0) * s;
      return V3(d.x * r + d.px * w, y || 0, d.z * r + d.pz * w);
    };
    const sag = (s) => -Math.sin(Math.PI * cl(s, 0, 1)) * 0.2;
    const up = V3(0, 1, 0),
      va = V3(0, 0, 0);
    const link = (im, i, a, b) => {
      va.subVectors(b, a);
      const len = va.length();
      O.position.copy(a).addScaledVector(va, 0.5);
      O.quaternion.setFromUnitVectors(up, va.normalize());
      O.scale.set(1, Math.max(0.001, len), 1);
      O.updateMatrix();
      im.setMatrixAt(i, O.matrix);
    };
    const jit = Array.from({ length: 6 * NP }, () => [rr() - 0.5, rr() - 0.5, rr() - 0.5]);
    /* τ: ثواني من بداية الانهيار (أقل من صفر = سليم) */
    function drawBridge(b, tau, t) {
      const d = dirOf(b),
        bend = tau < 0.25 ? 0 : ease((tau - 0.25) / 0.45);
      for (let i = 0; i < NP; i++) {
        const s = (i + 0.5) / NP,
          k = b * NP + i,
          J = jit[k],
          drop = 0.65 + Math.abs(s - 0.5) * 1.1,
          f = tau - drop;
        let y = sag(s) - bend * Math.sin(Math.PI * s) * 0.55 - 0.02,
          rx = bend * J[0] * 0.16,
          rz = bend * J[1] * 0.2,
          sc = 1,
          dx = 0;
        if (tau >= 0 && tau < 0.25) y += Math.sin(t * 60 + i) * 0.015;
        if (f > 0) {
          y -= 7.5 * f * f;
          rx += f * (2 + J[0] * 5);
          rz += f * J[1] * 6;
          dx = J[2] * f * 1.1;
          if (y < -7.6) sc = 0.001;
        }
        const p = at(b, s, dx, y);
        O.position.copy(p);
        O.rotation.set(rx, Math.PI - d.a, rz, "YXZ");
        O.scale.set(sc, sc, sc);
        O.updateMatrix();
        planks.setMatrixAt(k, O.matrix);
        [-1, 1].forEach((sd, j) => {
          const g = tau - drop - 0.22;
          O.position.copy(at(b, s, sd * (BW / 2 - 0.14) + (g > 0 ? sd * g * 0.5 : 0), y - 0.13 - (g > 0 ? 6 * g * g - 7.5 * Math.max(0, f) ** 2 : 0)));
          O.updateMatrix();
          beams.setMatrixAt(k * 2 + j, O.matrix);
        });
      }
      /* الحبال: تترهل ثم تنقطع من النص وتتدلى من الطرفين */
      const L = R1 - R0,
        cut = tau < 1.1 ? 0 : ease((tau - 1.1) / 0.7) * 1.48;
      const rope = (sd, s, h) => {
        let y = sag(s) - bend * Math.sin(Math.PI * s) * 0.55 + h,
          sx = s;
        if (cut > 0) {
          const end = s <= 0.5 ? 0 : 1,
            dist = Math.abs(s - end) * L;
          sx = end + ((s <= 0.5 ? 1 : -1) * dist * Math.cos(cut)) / L;
          y = h - dist * Math.sin(cut);
        }
        return at(b, sx, sd * (BW / 2 + 0.04), y);
      };
      [-1, 1].forEach((sd, j) => {
        const base = b * 2 * NS + j * NS;
        for (let i = 0; i < NS; i++) {
          const a = i / NS,
            z = (i + 1) / NS,
            gap = cut > 0 && i === NS / 2 - 1;
          link(rails, base + i, rope(sd, a, 0.62), rope(sd, gap ? a + 0.001 : z, 0.62));
          if (i < NS - 1) link(ties, b * 2 * (NS - 1) + j * (NS - 1) + i, rope(sd, z, 0.62), cut > 0 ? rope(sd, z, 0.34) : rope(sd, z, 0));
        }
      });
    }
    const dirty = () => [planks, beams, rails, ties].forEach((m) => (m.instanceMatrix.needsUpdate = true));

    /* ---------------- لوحات الأرقام (درع أسود بإطار ذهبي) ---------------- */
    const shield = (n, jk) =>
      ctex(128, 160, (c) => {
        const path = () => {
          c.beginPath();
          c.moveTo(12, 30);
          c.lineTo(116, 30);
          c.lineTo(116, 104);
          c.quadraticCurveTo(110, 134, 64, 154);
          c.quadraticCurveTo(18, 134, 12, 104);
          c.closePath();
        };
        path();
        c.fillStyle = jk ? "#8a4a00" : n === "؟" ? "#33125e" : "#130c0a";
        c.fill();
        c.lineWidth = 9;
        c.strokeStyle = jk ? "#fff0a0" : n === "؟" ? "#c58bff" : "#f2b63c";
        c.stroke();
        c.fillStyle = "#ffc94a";
        c.beginPath();
        [[36, 30], [32, 6], [50, 18], [64, 2], [78, 18], [96, 6], [92, 30]].forEach((p, i) => (i ? c.lineTo(p[0], p[1]) : c.moveTo(p[0], p[1])));
        c.fill();
        c.font = "900 84px Tajawal, Arial";
        c.textAlign = "center";
        c.textBaseline = "middle";
        c.shadowColor = "#ffb020";
        c.shadowBlur = 16;
        c.fillStyle = "#ffe9a8";
        c.fillText(n, 64, 92);
      });
    const labels = [0, 1, 2, 3, 4, 5].map((i) => {
      const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: shield(""), transparent: true, depthTest: false, toneMapped: false }));
      s.renderOrder = 20;
      scene.add(s);
      return s;
    });

    /* اللوحة تعرض كوينز الجزيرة (مو رقم الجسر)، والذهبية والغامضة بلون مختلف */
    const tagT = {};
    const tag = (n, jk) => tagT[n + "|" + (jk ? 1 : 0)] || (tagT[n + "|" + (jk ? 1 : 0)] = shield(n < 0 ? "؟" : String(n), jk));
    let tagK = "";
    function tags(v) {
      const k = v.val.join() + "|" + (v.jk || []).join();
      if (k === tagK) return;
      tagK = k;
      labels.forEach((s, b) => ((s.material.map = tag(v.val[b], (v.jk || []).includes(b))), (s.material.needsUpdate = true)));
    }
    /* إضاءة فوق كل جسر: تنبض وقت الاختيار، وتقوى تحت إصبعك، وتخضر على اختيارك */
    const glowB = [0, 1, 2, 3, 4, 5].map(() => {
      const m = new THREE.Mesh(new THREE.PlaneGeometry(BW + 0.5, R1 - R0 + 0.2), new THREE.MeshBasicMaterial({ color: 0xffd24a, transparent: true, opacity: 0, depthWrite: false, blending: THREE.AdditiveBlending, toneMapped: false }));
      m.renderOrder = 4;
      scene.add(m);
      return m;
    });
    const halo = [0, 1, 2, 3, 4, 5].map(() => {
      const m = new THREE.Mesh(new THREE.RingGeometry(IR * 0.92, IR * 1.12, 44), new THREE.MeshBasicMaterial({ color: GL(0xffd24a, 1.7), transparent: true, opacity: 0, depthWrite: false, toneMapped: false }));
      m.rotation.x = -Math.PI / 2;
      m.position.y = 0.06;
      scene.add(m);
      return m;
    });

    /* ---------------- الجزر والكوينز ---------------- */
    const coinTex = ctex(128, 128, (c) => {
      c.fillStyle = "#ffc22e";
      c.fillRect(0, 0, 128, 128);
      c.strokeStyle = "#b97700";
      c.lineWidth = 10;
      c.beginPath();
      c.arc(64, 64, 48, 0, TAU);
      c.stroke();
      c.fillStyle = "#fff0b0";
      c.font = "900 62px Arial";
      c.textAlign = "center";
      c.textBaseline = "middle";
      c.fillText("★", 64, 68);
    });
    const coinSide = new THREE.MeshStandardMaterial({ color: 0xffb81f, metalness: 0.7, roughness: 0.3, emissive: 0x8a5200, emissiveIntensity: 0.7 }),
      coinFace = new THREE.MeshStandardMaterial({ map: coinTex, metalness: 0.35, roughness: 0.35, emissive: 0xffffff, emissiveMap: coinTex, emissiveIntensity: 0.38 }),
      coinG = new THREE.CylinderGeometry(0.36, 0.36, 0.13, 20),
      coins = inst(coinG, [coinSide, coinFace, coinFace], 130, 1);
    const isles = [0, 1, 2, 3, 4, 5].map(() => new THREE.Group());
    isles.forEach((g, b) => {
      scene.add(g);
      const add = (geo, m, y, sh) => {
        const e = new THREE.Mesh(geo, m);
        e.position.y = y;
        if (sh) e.castShadow = e.receiveShadow = true;
        g.add(e);
        return e;
      };
      add(new THREE.CylinderGeometry(IR * 0.98, IR * 0.6, 8, 11, 3), rockM, -4.55);
      add(new THREE.CylinderGeometry(IR, IR * 0.98, 0.55, 24), stoneM, -0.28, 1);
      const top = add(new THREE.CircleGeometry(IR * 0.86, 28), topM, 0.012);
      top.rotation.x = -Math.PI / 2;
      top.receiveShadow = true;
      add(new THREE.TorusGeometry(IR * 0.9, 0.055, 6, 40), goldM, 0.03).rotation.x = Math.PI / 2;
    });
    /* مواقع الكوينز: عددها = قيمة الجزيرة بالضبط، صف تحت وصف فوق عشان تنعد */
    const SPOT = [[0, 0], [0.76, 0], [-0.76, 0], [0.38, 0.66], [-0.38, 0.66], [0.38, -0.66], [-0.38, -0.66]];
    const coinPos = (n, i) => {
      const L = n <= 1 ? [[0, 0]] : n === 2 ? [[-0.42, 0], [0.42, 0]] : n === 3 ? [[0, -0.42], [-0.42, 0.3], [0.42, 0.3]] : SPOT;
      if (i < Math.min(n, L.length)) return [L[i][0], 0.09, L[i][1]];
      const k = i - L.length,
        p = SPOT[k % 7];
      return [p[0] * (0.55 + ((k / 7) | 0) * 0.2), 0.23 + ((k / 7) | 0) * 0.14, p[1] * (0.55 + ((k / 7) | 0) * 0.2)];
    };
    let val = null;
    function drawCoins(v, t, u) {
      let n = 0;
      for (let b = 0; b < 6; b++) {
        const c = isles[b].position,
          got = v.R && u > T.ARRIVE && (v.pl || []).some((p) => p.st === "safe" && p.pk === b),
          k = got ? (u - T.ARRIVE) / 900 : 0;
        for (let i = 0; i < v.val[b] && n < 130; i++) {
          const [x, y, z] = coinPos(v.val[b], i),
            q = cl(k * 1.4 - i * 0.04, 0, 1),
            hop = Math.sin(q * Math.PI) * 2.2;
          O.position.set(c.x + x, y + hop, c.z + z);
          O.rotation.set(q * TAU, t * 0.4 + i, 0);
          O.scale.setScalar(1);
          O.updateMatrix();
          coins.setMatrixAt(n++, O.matrix);
        }
      }
      coins.count = n;
      coins.instanceMatrix.needsUpdate = true;
    }
    /* "+7" فوق الواصل */
    const plusT = {};
    const plus = (n) =>
      plusT[n] ||
      (plusT[n] = ctex(128, 64, (c) => {
        c.font = "900 46px Tajawal, Arial";
        c.textAlign = "center";
        c.textBaseline = "middle";
        c.lineWidth = 8;
        c.strokeStyle = "#1a0e04";
        c.strokeText("+" + n, 64, 34);
        c.fillStyle = "#ffd34d";
        c.fillText("+" + n, 64, 34);
      }));

    function layout(portrait) {
      angles = [0, 1, 2, 3, 4, 5].map((i) => ((i * 60 + (portrait ? 0 : 30)) * Math.PI) / 180);
      lamps.length = 0;
      let np = 0;
      for (let b = 0; b < 6; b++) {
        const d = dirOf(b);
        isles[b].position.set(d.x * RI, 0, d.z * RI);
        [[0, -1], [0, 1], [1, -1], [1, 1]].forEach(([s, sd]) => {
          const p = at(b, s, sd * (BW / 2 + 0.1), 0.45);
          O.position.copy(p);
          O.quaternion.identity();
          O.scale.set(1, 1, 1);
          O.updateMatrix();
          posts.setMatrixAt(np, O.matrix);
          O.position.y = 1.03;
          O.updateMatrix();
          caps.setMatrixAt(np++, O.matrix);
        });
        [-1, 1].forEach((sd) => lamp(d.x * (RI + IR * 0.55) + d.px * sd * IR * 0.72, d.z * (RI + IR * 0.55) + d.pz * sd * IR * 0.72));
        /* اللوحة على يسار مدخل الجسر عشان ما تغطي طريق المشي */
        const lp = at(b, 0.3, -(BW / 2 + 0.62), 1.45);
        labels[b].position.copy(lp);
        glowB[b].position.copy(at(b, 0.5, 0, 0.12));
        glowB[b].rotation.set(-Math.PI / 2, 0, -d.a, "YXZ");
        halo[b].position.set(d.x * RI, 0.06, d.z * RI);
        drawBridge(b, -1, 0);
      }
      posts.instanceMatrix.needsUpdate = caps.instanceMatrix.needsUpdate = true;
      dirty();
      lampIM.forEach((m, k) => {
        lamps.forEach(([x, z, h], i) => {
          O.quaternion.identity();
          O.scale.set(1, 1, 1);
          O.position.set(x, k ? h + 0.42 : h * 0.5, z);
          O.updateMatrix();
          m.setMatrixAt(i, O.matrix);
        });
        m.instanceMatrix.needsUpdate = true;
      });
    }
    const lampIM = [inst(new THREE.CylinderGeometry(0.09, 0.14, 0.62, 8), goldM, 12), inst(new THREE.BoxGeometry(0.24, 0.3, 0.24), lampM, 12)];

    /* ---------------- الشخصيات ---------------- */
    const chars = new Map();
    function mkC(i) {
      const col = opt.body[i % opt.body.length];
      const c = window.TFM_CHAR.build(THREE, { col, ring: col, rr: 0.34, boxing: 0 });
      K.hero(c);
      c.root.scale.setScalar(CS);
      const ar = new THREE.Mesh(new THREE.ConeGeometry(0.15, 0.25, 4), new THREE.MeshBasicMaterial({ color: GL(new THREE.Color(col).getHex(), 1.6), toneMapped: false }));
      ar.rotation.x = Math.PI;
      c.root.add(ar);
      const pl = new THREE.Sprite(new THREE.SpriteMaterial({ transparent: true, depthTest: false, toneMapped: false }));
      pl.renderOrder = 22;
      pl.scale.set(1.9, 0.95, 1);
      pl.visible = false;
      scene.add(c.root);
      scene.add(pl);
      return { c, ar, pl, e: {}, x: null, z: 0, h: 0, sp: 0 };
    }
    /* مكان الوقوف على المنصة */
    const home = (i, n) => {
      const a = (i / n) * TAU + Math.PI / n;
      return V3(Math.sin(a) * 1.55, 0, Math.cos(a) * 1.55);
    };
    layout(true);
    K.tune(scene, { basic: 1.3 });

    let portrait = true,
      size = "",
      dist = 40,
      zoom = 0,
      zb = null,
      shook = "";
    const el = (54 * Math.PI) / 180;
    const look = V3(0, 0, 0),
      tgt = V3(0, 0, 0);
    /* أقل بُعد يخلي الجزر الست كلها داخل الشاشة */
    function fit() {
      const pts = [];
      for (let b = 0; b < 6; b++) {
        const d = dirOf(b);
        for (const [dx, dz, y] of [[1, 0, 0], [-1, 0, 0], [0, 1, -0.6], [0, -1, 0.8]]) pts.push(V3(d.x * RI + dx * IR, y, d.z * RI + dz * IR));
      }
      let lo = 10,
        hi = 120;
      for (let k = 0; k < 24; k++) {
        const m = (lo + hi) / 2;
        camera.position.set(0, Math.sin(el) * m, Math.cos(el) * m);
        camera.lookAt(0, -0.5, 0);
        camera.updateMatrixWorld();
        const ok = pts.every((p) => {
          const q = p.clone().project(camera);
          return Math.abs(q.x) < 0.99 && Math.abs(q.y) < 0.97;
        });
        ok ? (hi = m) : (lo = m);
      }
      dist = hi;
    }

    function update(v, c) {
      const t = K.uT.value,
        dt = c.dt,
        now = c.now,
        P = v.pl || [],
        rev = v.R && v.ph === "rev",
        u = v.R ? now - v.R : -1,
        boom = rev ? v.boom || [] : [];
      const w = canvas.clientWidth || 300,
        h = canvas.clientHeight || 300;
      if (size !== w + "x" + h) {
        size = w + "x" + h;
        const pr = w < h * 1.15;
        if (pr !== portrait) (portrait = pr), layout(pr);
        K.resize(w, h);
        camera.aspect = w / h;
        camera.updateProjectionMatrix();
        fit();
      }
      const tau = (u - T.FALL0) / 1000;
      tags(v);
      for (let b = 0; b < 6; b++) {
        const mine = c.pick === b,
          jk = (v.jk || []).includes(b),
          to = mine ? 0.42 : c.open ? (c.hov === b ? 0.5 : 0.12 + 0.07 * Math.sin(t * 4 + b)) : 0,
          m = glowB[b].material;
        m.opacity += (to * (rev ? Math.max(0, 1 - u / 500) : 1) - m.opacity) * Math.min(1, dt * 12);
        m.color.setHex(mine ? 0x3cff8a : 0xffc23a);
        halo[b].material.opacity = jk && v.ph !== "intro" ? 0.55 + 0.4 * Math.sin(t * 5) : 0;
        halo[b].scale.setScalar(1 + 0.03 * Math.sin(t * 5));
        if (jk && v.ph === "sel" && Math.random() < dt * (mob ? 4 : 9)) K.spark(halo[b].position.x + K.rnd(1.6), 0.1, halo[b].position.z + K.rnd(1.6), 0, 1.6 + Math.random() * 1.6, 0, 0.9, 1, 0.8, 0.25);
      }
      let moved = false;
      for (let b = 0; b < 6; b++) {
        const bad = boom.includes(b),
          tb = bad ? tau : -1;
        if ((bad && tau > -0.1) || labels[b]._bad) drawBridge(b, tb, t), (moved = true);
        labels[b]._bad = bad && tau > -0.1;
        const red = bad && tau > -0.1 && tau < 1.6 && Math.sin(t * 22) > 0;
        labels[b].material.color.setHex(red ? 0xff3a2a : 0xffffff);
        const k = 1.75 + (bad && tau > 0 && tau < 0.6 ? Math.sin(tau * 16) * 0.2 : 0);
        labels[b].scale.set(k, k * 1.25, 1);
      }
      if (moved) dirty();
      if (boom.length && tau > 0.6 && shook !== v.rd + "") {
        shook = v.rd + "";
        K.shake(0.22);
        boom.forEach((b) => {
          const p = at(b, 0.5, 0, 0);
          for (let i = 0; i < (mob ? 14 : 30); i++) K.cloud(p.x + K.rnd(0.8), K.rnd(0.3), p.z + K.rnd(0.8), K.rnd(2.4), 0.4 + Math.random(), K.rnd(2.4), 0.45, 0.9, { a: 0.45 });
          for (let i = 0; i < (mob ? 16 : 36); i++) K.spark(p.x + K.rnd(0.9), 0, p.z + K.rnd(0.9), K.rnd(3), 1 + Math.random() * 3, K.rnd(3), 0.7, 1, 0.6, 0.2);
        });
      }
      drawCoins(v, t, u);

      const n = Math.max(1, P.length);
      P.forEach((p, i) => {
        let C = chars.get(p.pid);
        if (!C) chars.set(p.pid, (C = mkC(p.i)));
        const me = p.pid === c.me,
          H = home(i, n);
        let pos = H.clone(),
          face = Math.atan2(0 - H.x, 4 - H.z),
          win = 0,
          air = false,
          fall = -1,
          wob = 0,
          hide = false,
          tilt = 0,
          got = 0;
        /* ضغطت الجسر؟ شخصيتك تمشي له على طول وتوقف أوله تنتظر الكشف (تشوفها أنت بس) */
        if (C.rd !== v.rd) (C.rd = v.rd), (C.pre = 0);
        if (me && v.ph === "sel" && c.pick >= 0) {
          const b = c.pick,
            d = dirOf(b),
            a = at(b, 0, 0),
            L1 = H.distanceTo(a),
            L2 = (R1 - R0) * 0.3;
          C.pre = Math.min(L1 + L2, (C.pre || 0) + dt * 4.4);
          if (C.pre <= L1) pos.lerpVectors(H, a, C.pre / L1), (face = Math.atan2(a.x - H.x, a.z - H.z));
          else {
            const s = (C.pre - L1) / (R1 - R0);
            pos = at(b, s, 0, sag(s) + 0.05);
            face = Math.atan2(d.x, d.z);
          }
        }
        if (rev && p.pk >= 0) {
          const b = p.pk,
            d = dirOf(b),
            same = P.filter((q) => q.pk === b),
            j = same.findIndex((q) => q.pid === p.pid),
            out = Math.atan2(d.x, d.z);
          face = Math.atan2(d.x * R0 - H.x, d.z * R0 - H.z);
          if (p.st === "safe") {
            const q = ease((u - T.TURN) / T.WALK);
            /* من مكانه ← مدخل الجسر ← عليه ← الجزيرة */
            const a = at(b, 0, 0),
              z = at(b, 1, 0),
              end = V3(d.x * (RI + 0.95), 0, d.z * (RI + 0.95)),
              L1 = H.distanceTo(a),
              L2 = a.distanceTo(z),
              L3 = z.distanceTo(end),
              pre = me ? C.pre || 0 : 0,
              m = pre + q * (L1 + L2 + L3 - pre);
            if (m <= L1) pos.lerpVectors(H, a, m / L1);
            else if (m <= L1 + L2) {
              const s = (m - L1) / L2;
              pos = at(b, s, 0, sag(s) + 0.05);
              face = out;
            } else pos.lerpVectors(z, end, (m - L1 - L2) / L3), (face = out);
            if (u > T.ARRIVE - 100) (win = 1), (face = Math.atan2(-d.x, -d.z)), (got = (u - T.ARRIVE) / 1000);
          } else {
            const lane = same.length > 1 ? ((j % 2) - 0.5) * 0.66 : 0,
              stop = 0.62 - Math.floor(j / 2) * 0.2 - (j % 2) * 0.05,
              q = ease((u - T.TURN) / (T.FALL0 - T.TURN)),
              a = at(b, 0, lane),
              L1 = H.distanceTo(a),
              L2 = (R1 - R0) * stop,
              pre = me ? Math.min(C.pre || 0, L1 + L2) : 0,
              m = pre + q * (L1 + L2 - pre);
            if (m <= L1) pos.lerpVectors(H, a, m / L1);
            else {
              const s = (m - L1) / (R1 - R0);
              pos = at(b, s, lane, sag(s) + 0.05);
              face = out;
            }
            if (tau > 0) {
              wob = cl(tau / 0.3, 0, 1);
              const bend = ease((tau - 0.25) / 0.45);
              pos.y -= bend * Math.sin(Math.PI * stop) * 0.55;
              const f = tau - (1.1 + j * 0.12);
              if (f > 0) {
                fall = f;
                pos.y -= 5.2 * f * f;
                pos.x += d.px * lane * f * 1.2;
                pos.z += d.pz * lane * f * 1.2;
                tilt = f * (1.5 + j * 0.4);
                air = true;
                if (pos.y < -7.4) {
                  hide = true;
                  if (C.sp !== v.rd) (C.sp = v.rd), K.splash(pos.x, -7.8, pos.z, "lava", 0.9);
                }
              }
            }
          }
        }
        if (v.ph === "final" && v.res) (win = v.res.win.includes(p.pid) ? 1 : 0), (face = 0);
        if (C.x == null || rev) (C.x = pos.x), (C.z = pos.z);
        const k = 1 - Math.exp(-dt * 10),
          ox = C.ox == null ? pos.x : C.ox,
          oz = C.oz == null ? pos.z : C.oz,
          spd = Math.hypot(pos.x - ox, pos.z - oz) / Math.max(dt, 1e-3);
        C.ox = pos.x;
        C.oz = pos.z;
        C.h += Math.atan2(Math.sin(face - C.h), Math.cos(face - C.h)) * k;
        C.v = (C.v || 0) + (Math.min(6, spd) - (C.v || 0)) * Math.min(1, dt * 12);
        const hop = win ? Math.abs(Math.sin(t * 6 + i)) * 0.45 : 0;
        C.c.root.visible = !hide;
        C.c.root.position.set(pos.x, pos.y + hop, pos.z);
        C.c.root.rotation.set(-tilt * 0.6, C.h, tilt * (i % 2 ? 0.5 : -0.5), "YXZ");
        const flail = Math.sin(t * 16 + i * 2),
          ov =
            fall >= 0
              ? { A: [[-2.4 + flail * 0.9, 0.7, -0.4, 1.05], [-2.4 - flail * 0.9, 0.7, -0.4, 1.05]], L: [[-0.9 + flail * 0.5, 1.0, 0.3], [-0.2 - flail * 0.5, 0.8, 0.4]], T: [0.2, 0, 0] }
              : wob > 0
                ? { A: [[-0.6 + flail * 0.5, 1.2, -0.2, 0.3], [-0.6 - flail * 0.5, 1.2, -0.2, 0.3]], T: [0.1 * flail, 0, 0] }
                : K.act(C.e, { air: false, ju: 0, pn: -1, ht: -1, hs: 1 });
        window.TFM_CHAR.drive(THREE, C.c, { v: air || win || wob > 0 ? 0 : Math.min(2.6, C.v / CS), air, vy: fall >= 0 ? -3 : 0, win, hit: 0, ov }, dt);
        C.c.ring.visible = C.c.disc.visible = !air && !win && wob === 0;
        C.ar.visible = me && !win && fall < 0;
        C.ar.position.y = 1.4 + Math.sin(t * 4) * 0.05;
        C.pl.visible = got > 0 && p.st === "safe";
        if (C.pl.visible) {
          if (C.pn !== v.val[p.pk]) (C.pn = v.val[p.pk]), (C.pl.material.map = plus(C.pn)), (C.pl.material.needsUpdate = true);
          C.pl.position.set(pos.x, 2.6 + Math.min(1, got) * 0.9, pos.z);
        }
      });
      chars.forEach((C, id) => {
        if (!P.some((p) => p.pid === id)) scene.remove(C.c.root), scene.remove(C.pl), chars.delete(id);
      });

      /* الكاميرا: الساحة كاملة، وتقرب جزئيًا من الجسر المنهار */
      const want = boom.length && tau > 0 && tau < 2.6 ? 1 : 0;
      zoom += (want - zoom) * (1 - Math.exp(-dt * (want ? 3.2 : 2.4)));
      if (boom.length) {
        tgt.set(0, 0, 0);
        boom.forEach((b) => tgt.add(at(b, 0.55, 0, -0.8)));
        zb = (zb || V3(0, 0, 0)).copy(tgt.multiplyScalar(1 / boom.length));
      }
      look.set(0, -0.5, 0);
      if (zb) look.lerp(zb, zoom * 0.75);
      const D = dist * (1 - zoom * (boom.length > 1 ? 0.14 : 0.36));
      camera.position.set(look.x, look.y + Math.sin(el) * D, look.z + Math.cos(el) * D);
      camera.lookAt(look);
      camera.updateMatrixWorld();
      if (Math.random() < dt * (mob ? 7 : 18)) K.spark(K.rnd(14), -7.8, K.rnd(14), K.rnd(0.4), 3 + Math.random() * 3, K.rnd(0.4), 1.8, 1, 0.45, 0.1);
      K.frame(dt);
    }
    const ray = new THREE.Raycaster(),
      v2 = new THREE.Vector2();
    return {
      update,
      /* أي جسر (أو جزيرته) تحت نقطة الشاشة؟ −1 = ولا واحد */
      pick(px, py) {
        v2.set((px / (canvas.clientWidth || 1)) * 2 - 1, 1 - (py / (canvas.clientHeight || 1)) * 2);
        ray.setFromCamera(v2, camera);
        const o = ray.ray.origin,
          d = ray.ray.direction,
          k = -o.y / d.y,
          x = o.x + d.x * k,
          z = o.z + d.z * k,
          r = Math.hypot(x, z);
        if (!(k > 0) || r < R0 * 0.72 || r > RI + IR + 0.9) return -1;
        let best = -1,
          bs = 0.86;
        for (let b = 0; b < 6; b++) {
          const q = dirOf(b),
            s = (x * q.x + z * q.z) / r;
          if (s > bs) (bs = s), (best = b);
        }
        return best;
      },
      where: (b, s) => {
        const p = at(b, s == null ? 0.5 : s, 0, 0).project(camera);
        return [((p.x + 1) / 2) * canvas.clientWidth, ((1 - p.y) / 2) * canvas.clientHeight];
      },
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
  window.BRG3D = { create };
})();
