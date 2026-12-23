/* ساحة الليزر — مشهد ثلاثي الأبعاد حقيقي (Three.js r158)
   • ساحة ترابية دائرية فوق جبل: سطح ترابي بتشققات، حافة صخور ثلاثية الأبعاد، جرف صخري، جبال وسحب وغروب.
   • 6 شخصيات تفهمني مبنية بأجسام ثلاثية الأبعاد (مو صور): خيار، طماطم، باذنجان، بطاطس، توت أزرق، دونات.
     لكل شخصية هيكل (حوض ← ساقين ← قدمين/أحذية، جذع ← كتفين ← ذراعين ← يدين ← مسدس ← فوهة)،
     وحركات: وقوف وتنفس، مشي بخطوات فعلية، طبقة تصويب علوية مستقلة عن اتجاه المشي، تثبيت، إطلاق، إصابة، سقوط، احتفال.
   • الإحداثيات المنطقية (x,y) = (x,z) بالمشهد. الشعاع يطلع من الفوهة على نفس خط الحساب. */
(function () {
  "use strict";
  const TAU = Math.PI * 2;
  const CS = 1.5; /* حجم عرض الشخصيات (منطقة الإصابة ثابتة بالمنطق) */
  function rng(s) {
    return () => {
      s |= 0;
      s = (s + 0x6d2b79f5) | 0;
      let t = Math.imul(s ^ (s >>> 15), 1 | s);
      t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
  }
  /* ---------------- خامات مرسومة بالكود ---------------- */
  function dirtTex(THREE) {
    const S = 1024,
      c = document.createElement("canvas");
    c.width = c.height = S;
    const x = c.getContext("2d");
    const g = x.createRadialGradient(S / 2, S / 2, 0, S / 2, S / 2, S / 2);
    g.addColorStop(0, "#d08a58");
    g.addColorStop(0.75, "#c27a49");
    g.addColorStop(1, "#9c5a34");
    x.fillStyle = g;
    x.fillRect(0, 0, S, S);
    const r = rng(7);
    for (let i = 0; i < 9000; i++) {
      x.fillStyle = `rgba(${r() < 0.5 ? "90,50,25" : "240,190,140"},${(0.04 + r() * 0.08).toFixed(3)})`;
      x.fillRect(r() * S, r() * S, 1 + r() * 3, 1 + r() * 3);
    }
    /* تشققات */
    x.strokeStyle = "rgba(95,52,28,.55)";
    x.lineCap = "round";
    for (let k = 0; k < 26; k++) {
      let px = r() * S,
        py = r() * S,
        a = r() * TAU;
      x.lineWidth = 1 + r() * 1.6;
      x.beginPath();
      x.moveTo(px, py);
      const n = 6 + ((r() * 10) | 0);
      for (let i = 0; i < n; i++) {
        a += (r() - 0.5) * 1.1;
        px += Math.cos(a) * (10 + r() * 26);
        py += Math.sin(a) * (10 + r() * 26);
        x.lineTo(px, py);
      }
      x.stroke();
    }
    const t = new THREE.CanvasTexture(c);
    t.colorSpace = THREE.SRGBColorSpace;
    t.anisotropy = 4;
    return t;
  }
  /* أرضية كل ماب: 1 شبكة نيون · 2 حصن معدني بخطوط تحذير · 3 بلاط زجاجي بنفسجي */
  function floorTex(THREE, k) {
    const S = 1024,
      c = document.createElement("canvas");
    c.width = c.height = S;
    const x = c.getContext("2d"),
      C = S / 2,
      r = rng(50 + k);
    const P = [null, ["#1c2f5e", "#0c1636", "#3fe6ff", "#8a5cff"], ["#5a4636", "#2c2220", "#ff9d2e", "#ffd76a"], ["#46296e", "#1e1038", "#ff62dc", "#9b7bff"]][k];
    const g = x.createRadialGradient(C, C, 20, C, C, C);
    g.addColorStop(0, P[0]);
    g.addColorStop(1, P[1]);
    x.fillStyle = g;
    x.fillRect(0, 0, S, S);
    const glow = (w, col, a, f) => {
      [[w * 3.2, a * 0.22], [w * 1.7, a * 0.4], [w, a]].forEach(([lw, al]) => {
        x.lineWidth = lw;
        x.globalAlpha = al;
        x.strokeStyle = col;
        x.beginPath();
        f();
        x.stroke();
      });
      x.globalAlpha = 1;
    };
    const ring = (q) => (x.moveTo(C + q * C, C), x.arc(C, C, q * C, 0, TAU));
    if (k === 1) {
      /* خلايا سداسية تلمع عشوائي */
      const h = 34;
      for (let j = -1; j < 22; j++)
        for (let i = -1; i < 20; i++) {
          const cx = i * h * 1.732 + (j % 2 ? h * 0.866 : 0),
            cy = j * h * 1.5;
          x.beginPath();
          for (let q = 0; q < 6; q++) x.lineTo(cx + Math.cos((q * TAU) / 6 + TAU / 12) * (h - 2), cy + Math.sin((q * TAU) / 6 + TAU / 12) * (h - 2));
          x.closePath();
          const v = r();
          x.fillStyle = v < 0.07 ? "rgba(63,230,255,.34)" : v < 0.13 ? "rgba(138,92,255,.34)" : `rgba(255,255,255,${(v * 0.05).toFixed(3)})`;
          x.fill();
          x.strokeStyle = "rgba(90,190,255,.2)";
          x.lineWidth = 2;
          x.stroke();
        }
      glow(6, P[2], 0.95, () => ring(0.34));
      glow(5, P[3], 0.95, () => ring(0.66));
      glow(7, P[2], 0.95, () => ring(0.93));
      for (let i = 0; i < 6; i++) glow(4, i % 2 ? P[3] : P[2], 0.75, () => {
        const a = (i / 6) * TAU;
        x.moveTo(C + Math.cos(a) * C * 0.34, C + Math.sin(a) * C * 0.34);
        x.lineTo(C + Math.cos(a) * C * 0.93, C + Math.sin(a) * C * 0.93);
      });
    } else if (k === 2) {
      /* ألواح معدن قطاعية ومسامير وخطوط تحذير على الأطراف */
      const RG = [0.12, 0.3, 0.5, 0.7, 0.88];
      for (let q = 0; q < RG.length - 1; q++) {
        const nn = 8 + q * 6;
        for (let i = 0; i < nn; i++) {
          const a0 = (i / nn) * TAU,
            a1 = ((i + 1) / nn) * TAU;
          x.beginPath();
          x.arc(C, C, RG[q + 1] * C - 3, a0 + 0.012, a1 - 0.012);
          x.arc(C, C, RG[q] * C + 3, a1 - 0.012, a0 + 0.012, true);
          x.closePath();
          const l = 26 + r() * 9;
          x.fillStyle = `hsl(${24 + r() * 10},${22 + r() * 8}%,${l}%)`;
          x.fill();
          x.strokeStyle = "rgba(0,0,0,.45)";
          x.lineWidth = 3;
          x.stroke();
          [a0 + 0.05, a1 - 0.05].forEach((a) => {
            const rr = (RG[q + 1] - 0.03) * C;
            x.fillStyle = "rgba(255,220,170,.5)";
            x.beginPath();
            x.arc(C + Math.cos(a) * rr, C + Math.sin(a) * rr, 4, 0, TAU);
            x.fill();
          });
        }
      }
      for (let i = 0; i < 72; i++) {
        x.beginPath();
        x.arc(C, C, C * 0.985, (i / 72) * TAU, ((i + 0.5) / 72) * TAU);
        x.arc(C, C, C * 0.9, ((i + 0.72) / 72) * TAU, ((i + 0.22) / 72) * TAU, true);
        x.closePath();
        x.fillStyle = "rgba(255,176,40,.85)";
        x.fill();
      }
      glow(6, P[2], 0.95, () => ring(0.12));
      glow(5, P[2], 0.8, () => ring(0.5));
    } else {
      /* مثلثات زجاجية */
      const s = 74,
        hh = s * 0.866;
      for (let j = -1; j < S / hh + 1; j++)
        for (let i = -2; i < (S / s) * 2 + 2; i++) {
          const up = (i + j) % 2 === 0,
            px = (i * s) / 2,
            py = j * hh;
          x.beginPath();
          x.moveTo(px, py + (up ? hh : 0));
          x.lineTo(px + s, py + (up ? hh : 0));
          x.lineTo(px + s / 2, py + (up ? 0 : hh));
          x.closePath();
          const v = r();
          x.fillStyle = v < 0.1 ? "rgba(255,98,220,.3)" : v < 0.2 ? "rgba(155,123,255,.32)" : `rgba(255,235,255,${(v * 0.1).toFixed(3)})`;
          x.fill();
          x.strokeStyle = "rgba(255,190,255,.16)";
          x.lineWidth = 2;
          x.stroke();
        }
      glow(7, P[2], 0.95, () => ring(0.93));
      glow(5, P[3], 0.95, () => ring(0.58));
      [0, 1].forEach((q) => glow(5, q ? P[3] : P[2], 0.9, () => {
        for (let i = 0; i < 4; i++) {
          const a = (i / 3) * TAU + q * (TAU / 6);
          x[i ? "lineTo" : "moveTo"](C + Math.cos(a) * C * 0.58, C + Math.sin(a) * C * 0.58);
        }
      }));
    }
    const t = new THREE.CanvasTexture(c);
    t.colorSpace = THREE.SRGBColorSpace;
    t.anisotropy = 4;
    return t;
  }
  function stoneTex(THREE) {
    const S = 1024,
      c = document.createElement("canvas");
    c.width = c.height = S;
    const x = c.getContext("2d");
    const C = S / 2;
    x.fillStyle = "#8a8493";
    x.fillRect(0, 0, S, S);
    const r = rng(17);
    /* بلاط قطاعي: حلقات وكل حلقة مقسومة */
    const rings = [0, 0.1, 0.2, 0.31, 0.42, 0.53, 0.64, 0.76, 0.88, 1.0];
    for (let i = 0; i < rings.length - 1; i++) {
      const r0 = rings[i] * C,
        r1 = rings[i + 1] * C;
      const n = i === 0 ? 1 : 6 + i * 4;
      for (let j = 0; j < n; j++) {
        const a0 = (j / n) * TAU,
          a1 = ((j + 1) / n) * TAU;
        const l = 52 + (r() - 0.5) * 7;
        x.fillStyle = `hsl(265,6%,${l}%)`;
        x.beginPath();
        x.arc(C, C, r1, a0, a1);
        x.arc(C, C, r0, a1, a0, true);
        x.closePath();
        x.fill();
      }
      x.strokeStyle = "rgba(55,48,66,.55)";
      x.lineWidth = 3;
      x.beginPath();
      x.arc(C, C, r1, 0, TAU);
      x.stroke();
      for (let j = 0; j < (i === 0 ? 0 : 6 + i * 4); j++) {
        const a = (j / (6 + i * 4)) * TAU;
        x.beginPath();
        x.moveTo(C + Math.cos(a) * r0, C + Math.sin(a) * r0);
        x.lineTo(C + Math.cos(a) * r1, C + Math.sin(a) * r1);
        x.stroke();
      }
    }
    for (let i = 0; i < 7000; i++) {
      x.fillStyle = `rgba(${r() < 0.5 ? "40,36,50" : "230,225,240"},${(0.03 + r() * 0.06).toFixed(3)})`;
      x.fillRect(r() * S, r() * S, 1 + r() * 3, 1 + r() * 3);
    }
    /* شعار الهدف بالوسط */
    x.strokeStyle = "rgba(232,200,150,.85)";
    x.fillStyle = "rgba(232,200,150,.85)";
    x.lineWidth = 9;
    x.beginPath();
    x.arc(C, C, C * 0.13, 0, TAU);
    x.stroke();
    x.lineWidth = 7;
    x.beginPath();
    x.arc(C, C, C * 0.075, 0, TAU);
    x.stroke();
    x.beginPath();
    x.arc(C, C, C * 0.025, 0, TAU);
    x.fill();
    x.lineWidth = 7;
    [[0, -1], [0, 1], [-1, 0], [1, 0]].forEach(([u, w]) => {
      x.beginPath();
      x.moveTo(C + u * C * 0.1, C + w * C * 0.1);
      x.lineTo(C + u * C * 0.17, C + w * C * 0.17);
      x.stroke();
    });
    const t = new THREE.CanvasTexture(c);
    t.colorSpace = THREE.SRGBColorSpace;
    t.anisotropy = 4;
    return t;
  }
  function skyTex(THREE) {
    const c = document.createElement("canvas");
    c.width = 8;
    c.height = 512;
    const x = c.getContext("2d");
    const g = x.createLinearGradient(0, 0, 0, 512);
    g.addColorStop(0, "#1a1238");
    g.addColorStop(0.5, "#3b2670");
    g.addColorStop(0.75, "#5a3c92");
    g.addColorStop(1, "#2b1d55");
    x.fillStyle = g;
    x.fillRect(0, 0, 8, 512);
    const t = new THREE.CanvasTexture(c);
    t.colorSpace = THREE.SRGBColorSpace;
    return t;
  }
  function labelTex(THREE, text, col) {
    const c = document.createElement("canvas");
    c.width = 256;
    c.height = 64;
    const x = c.getContext("2d");
    x.font = "800 34px Tajawal, sans-serif";
    const w = Math.min(244, x.measureText(text).width + 34);
    x.fillStyle = "rgba(10,6,24,.82)";
    x.strokeStyle = col;
    x.lineWidth = 4;
    const rx = (256 - w) / 2;
    x.beginPath();
    x.roundRect ? x.roundRect(rx, 8, w, 48, 22) : x.rect(rx, 8, w, 48);
    x.fill();
    x.stroke();
    x.fillStyle = "#fff";
    x.textAlign = "center";
    x.textBaseline = "middle";
    x.direction = "rtl";
    x.fillText(text, 128, 34);
    const t = new THREE.CanvasTexture(c);
    t.colorSpace = THREE.SRGBColorSpace;
    return t;
  }

  /* ---------------- الشخصيات ---------------- */
  const TYPES = {
    pickle: { body: 0x7cc63a, cloth: 0x2a2d35, shoe: 0xf2efe6, sole: 0x7a4b2a, gun: 0x3ee6ff },
    tomato: { body: 0xe8322c, cloth: 0x1f1f26, shoe: 0xffffff, sole: 0xe03a3a, gun: 0xff4d8a },
    eggplant: { body: 0x7b3fc4, cloth: 0x5a2c98, shoe: 0xffffff, sole: 0x7b3fc4, gun: 0xff5be8 },
    potato: { body: 0xe9b43c, cloth: 0x8a5a2a, shoe: 0xf2efe6, sole: 0x7a4b2a, gun: 0xffd23a },
    blueberry: { body: 0x2f53d8, cloth: 0x2a3a7a, shoe: 0xffffff, sole: 0x3a6ad8, gun: 0x4fd8ff },
    donut: { body: 0xf47bb4, cloth: 0xd84a8a, shoe: 0xffffff, sole: 0xe04a9a, gun: 0xff7be0 },
  };
  const AV2T = { pickle: "pickle", tomato: "tomato", eggplant: "eggplant", potato: "potato", donut: "donut", olive: "blueberry", fish: "blueberry", crab: "tomato" };
  function mat(THREE, color, o) {
    return new THREE.MeshStandardMaterial(Object.assign({ color, roughness: 0.55, metalness: 0.05 }, o || {}));
  }
  /* الساقين: طول كل جزء، ارتفاع الحوض، وارتفاع الكاحل عن الأرض */
  const LEG = 0.31,
    HIP = 0.67,
    ANK = 0.09,
    TOR = HIP - 0.2; /* الجسم نازل على الحوض عشان ما يصير فراغ بينه وبين الرجول */
  const GH = (TOR + 0.55) * CS; /* ارتفاع المسدس والليزر */
  /* خطوة فعلية: القدم ثابتة على الأرض وقت الارتكاز، وترتفع وقت النقلة، والركبة تنثني حسب مكان القدم */
  const STANCE = 0.5;
  function poseLeg(L, p, stride, lift) {
    p -= Math.floor(p);
    let z,
      y = 0,
      toe = 0;
    if (p < STANCE) z = stride * (0.5 - p / STANCE);
    else {
      const u = (p - STANCE) / (1 - STANCE),
        e = u * u * (3 - 2 * u);
      z = stride * (e - 0.5);
      y = lift * Math.sin(Math.PI * u);
      toe = Math.sin(Math.PI * 2 * u) * 0.45 * Math.min(1, lift * 7);
    }
    const dn = L.h - ANK - y;
    const D = Math.min(LEG * 2 - 0.002, Math.hypot(z, dn));
    const th = Math.atan2(z, dn) + Math.acos(Math.min(1, D / (2 * LEG)));
    const kn = Math.PI - Math.acos(Math.max(-1, Math.min(1, 1 - (D * D) / (2 * LEG * LEG))));
    L.hip.rotation.x = -th;
    L.knee.rotation.x = kn;
    L.foot.rotation.x = th - kn + toe;
  }
  function buildChar(THREE, type, ringCol) {
    const P = TYPES[type] || TYPES.blueberry;
    const M = { body: mat(THREE, P.body, { roughness: 0.45 }), cloth: mat(THREE, P.cloth), shoe: mat(THREE, P.shoe), sole: mat(THREE, P.sole), white: mat(THREE, 0xffffff, { roughness: 0.3 }), black: mat(THREE, 0x15151c, { roughness: 0.3 }), dark: mat(THREE, 0x2b2f45, { metalness: 0.4, roughness: 0.4 }), glow: new THREE.MeshBasicMaterial({ color: P.gun }), green: mat(THREE, 0x3f9a2c), skin: mat(THREE, P.body, { roughness: 0.45 }) };
    const root = new THREE.Group();
    /* ---- الساقين (تتحرك فعليًا مع المشي) ---- */
    const hips = new THREE.Group();
    hips.position.y = HIP;
    root.add(hips);
    const pelvis = new THREE.Mesh(new THREE.SphereGeometry(0.27, 18, 12), M.cloth);
    pelvis.scale.set(1.05, 0.62, 0.9);
    pelvis.position.y = 0.04;
    hips.add(pelvis);
    const legs = [];
    [-1, 1].forEach((s) => {
      const hip = new THREE.Group();
      hip.position.set(0.17 * s, 0, 0);
      hips.add(hip);
      const up = new THREE.Mesh(new THREE.CapsuleGeometry(0.085, LEG - 0.05, 4, 10), M.cloth);
      up.position.y = -LEG / 2;
      hip.add(up);
      const knee = new THREE.Group();
      knee.position.y = -LEG;
      hip.add(knee);
      const lo = new THREE.Mesh(new THREE.CapsuleGeometry(0.07, LEG - 0.05, 4, 10), M.skin);
      lo.position.y = -LEG / 2;
      knee.add(lo);
      const foot = new THREE.Group();
      foot.position.y = -LEG;
      knee.add(foot);
      const shoe = new THREE.Mesh(new THREE.SphereGeometry(0.115, 14, 10), M.shoe);
      shoe.scale.set(1, 0.7, 1.6);
      shoe.position.set(0, -0.005, 0.06);
      foot.add(shoe);
      const sole = new THREE.Mesh(new THREE.CylinderGeometry(0.11, 0.115, 0.035, 14), M.sole);
      sole.scale.set(1, 1, 1.6);
      sole.position.set(0, -0.07, 0.06);
      foot.add(sole);
      legs.push({ hip, knee, foot, s });
    });
    /* ---- الجذع (يلف مع التصويب) ---- */
    const torso = new THREE.Group();
    torso.position.y = TOR;
    root.add(torso);
    const bodyG = new THREE.Group();
    torso.add(bodyG);
    let bodyR = 0.42,
      faceY = 0.62,
      faceZ = 0.4;
    if (type === "pickle") {
      const b = new THREE.Mesh(new THREE.CapsuleGeometry(0.34, 0.62, 8, 16), M.body);
      b.position.y = 0.62;
      bodyG.add(b);
      const r = rng(3);
      for (let i = 0; i < 26; i++) {
        const a = r() * TAU,
          y = 0.25 + r() * 0.85;
        const bump = new THREE.Mesh(new THREE.SphereGeometry(0.035, 6, 5), mat(THREE, 0x6aa82e));
        bump.position.set(Math.cos(a) * 0.33, y, Math.sin(a) * 0.33);
        bodyG.add(bump);
      }
      const jacket = new THREE.Mesh(new THREE.CylinderGeometry(0.37, 0.36, 0.34, 18, 1, true), M.cloth);
      jacket.position.y = 0.3;
      bodyG.add(jacket);
      const stem = new THREE.Mesh(new THREE.CylinderGeometry(0.04, 0.06, 0.16, 8), M.green);
      stem.position.y = 1.18;
      stem.rotation.z = 0.3;
      bodyG.add(stem);
      /* نظارة شمسية */
      const gl = new THREE.Group();
      [-1, 1].forEach((s) => {
        const l = new THREE.Mesh(new THREE.BoxGeometry(0.2, 0.12, 0.04), M.black);
        l.position.set(0.11 * s, 0, 0);
        gl.add(l);
      });
      const br = new THREE.Mesh(new THREE.BoxGeometry(0.5, 0.03, 0.03), M.black);
      gl.add(br);
      gl.position.set(0, 0.8, 0.33);
      bodyG.add(gl);
      bodyR = 0.34;
      faceY = 0.8;
      faceZ = 0.33;
    } else if (type === "tomato") {
      const b = new THREE.Mesh(new THREE.SphereGeometry(0.46, 24, 18), M.body);
      b.scale.set(1.05, 0.92, 1);
      b.position.y = 0.6;
      bodyG.add(b);
      const sh = new THREE.Mesh(new THREE.CylinderGeometry(0.4, 0.42, 0.22, 18, 1, true), M.cloth);
      sh.position.y = 0.3;
      bodyG.add(sh);
      for (let i = 0; i < 5; i++) {
        const lf = new THREE.Mesh(new THREE.ConeGeometry(0.06, 0.26, 6), M.green);
        const a = (i / 5) * TAU;
        lf.position.set(Math.cos(a) * 0.1, 1.02, Math.sin(a) * 0.1);
        lf.rotation.set(Math.sin(a) * 1.2, 0, -Math.cos(a) * 1.2);
        bodyG.add(lf);
      }
      const st = new THREE.Mesh(new THREE.CylinderGeometry(0.03, 0.04, 0.14, 6), M.green);
      st.position.y = 1.1;
      bodyG.add(st);
      bodyR = 0.46;
      faceY = 0.64;
      faceZ = 0.44;
    } else if (type === "eggplant") {
      const pts = [];
      for (let i = 0; i <= 16; i++) {
        const t = i / 16;
        const r = 0.05 + Math.sin(t * Math.PI) * (0.25 + 0.17 * (1 - t));
        pts.push(new THREE.Vector2(r, t * 1.0));
      }
      const b = new THREE.Mesh(new THREE.LatheGeometry(pts, 24), M.body);
      b.position.y = 0.16;
      bodyG.add(b);
      const cap = new THREE.Mesh(new THREE.SphereGeometry(0.2, 12, 8, 0, TAU, 0, Math.PI / 2), M.green);
      cap.position.y = 1.08;
      cap.scale.set(1.3, 0.6, 1.3);
      bodyG.add(cap);
      const st = new THREE.Mesh(new THREE.CylinderGeometry(0.035, 0.05, 0.2, 8), M.green);
      st.position.set(0.03, 1.22, 0);
      st.rotation.z = -0.4;
      bodyG.add(st);
      const hood = new THREE.Mesh(new THREE.CylinderGeometry(0.38, 0.36, 0.3, 18, 1, true), M.cloth);
      hood.position.y = 0.32;
      bodyG.add(hood);
      bodyR = 0.37;
      faceY = 0.74;
      faceZ = 0.33;
    } else if (type === "potato") {
      const b = new THREE.Mesh(new THREE.SphereGeometry(0.44, 22, 16), M.body);
      b.scale.set(1, 1.18, 0.92);
      b.position.y = 0.66;
      bodyG.add(b);
      const r = rng(9);
      for (let i = 0; i < 10; i++) {
        const sp = new THREE.Mesh(new THREE.SphereGeometry(0.03, 6, 5), mat(THREE, 0xb07f2a));
        const a = r() * TAU,
          y = 0.35 + r() * 0.65;
        sp.position.set(Math.cos(a) * 0.42, y, Math.sin(a) * 0.38);
        bodyG.add(sp);
      }
      const sh = new THREE.Mesh(new THREE.CylinderGeometry(0.42, 0.41, 0.2, 18, 1, true), M.cloth);
      sh.position.y = 0.3;
      bodyG.add(sh);
      bodyR = 0.42;
      faceY = 0.74;
      faceZ = 0.4;
    } else if (type === "blueberry") {
      const b = new THREE.Mesh(new THREE.SphereGeometry(0.45, 24, 18), M.body);
      b.position.y = 0.62;
      bodyG.add(b);
      const cap = new THREE.Mesh(new THREE.SphereGeometry(0.4, 18, 10, 0, TAU, 0, Math.PI / 2), mat(THREE, 0xe8dcc0));
      cap.position.y = 0.88;
      cap.rotation.x = -0.15;
      bodyG.add(cap);
      const brim = new THREE.Mesh(new THREE.CylinderGeometry(0.22, 0.24, 0.03, 16), mat(THREE, 0x2a3a7a));
      brim.position.set(0, 0.9, -0.36);
      brim.rotation.x = 0.2;
      bodyG.add(brim);
      const hp = new THREE.Mesh(new THREE.TorusGeometry(0.47, 0.035, 8, 24, Math.PI), M.dark);
      hp.position.y = 0.66;
      hp.rotation.y = Math.PI / 2;
      bodyG.add(hp);
      [-1, 1].forEach((s) => {
        const e = new THREE.Mesh(new THREE.CylinderGeometry(0.1, 0.1, 0.07, 14), M.dark);
        e.rotation.z = Math.PI / 2;
        e.position.set(0.46 * s, 0.66, 0);
        bodyG.add(e);
      });
      const sh = new THREE.Mesh(new THREE.CylinderGeometry(0.4, 0.4, 0.2, 18, 1, true), M.cloth);
      sh.position.y = 0.3;
      bodyG.add(sh);
      bodyR = 0.45;
      faceY = 0.6;
      faceZ = 0.43;
    } else {
      /* دونات: حلقة واقفة بوجه من الأمام */
      const b = new THREE.Mesh(new THREE.TorusGeometry(0.33, 0.2, 16, 32), M.body);
      b.position.y = 0.68;
      bodyG.add(b);
      const icing = new THREE.Mesh(new THREE.TorusGeometry(0.33, 0.205, 16, 32, TAU), mat(THREE, 0xff9ccc, { roughness: 0.35 }));
      icing.position.set(0, 0.68, 0.02);
      icing.scale.set(1, 1, 0.55);
      bodyG.add(icing);
      const r = rng(5);
      const cols = [0xffffff, 0xffe066, 0x66d9ff, 0x9cff6b, 0xff6b6b];
      for (let i = 0; i < 40; i++) {
        const a = r() * TAU,
          rr = 0.33 + (r() - 0.5) * 0.3;
        const sp = new THREE.Mesh(new THREE.CapsuleGeometry(0.012, 0.04, 2, 4), mat(THREE, cols[i % 5]));
        sp.position.set(Math.cos(a) * rr, 0.68 + Math.sin(a) * rr, 0.15);
        sp.rotation.z = r() * TAU;
        bodyG.add(sp);
      }
      const sh = new THREE.Mesh(new THREE.CylinderGeometry(0.22, 0.24, 0.24, 14), M.cloth);
      sh.position.y = 0.32;
      bodyG.add(sh);
      bodyR = 0.5;
      faceY = 0.6;
      faceZ = 0.22;
    }
    /* ---- الوجه (عيون وحواجب وفم ثلاثية الأبعاد) ---- */
    const face = new THREE.Group();
    face.position.set(0, faceY, faceZ);
    bodyG.add(face);
    if (type !== "pickle") {
      [-1, 1].forEach((s) => {
        const e = new THREE.Mesh(new THREE.SphereGeometry(0.085, 14, 10), M.white);
        e.scale.set(1, 1.15, 0.6);
        e.position.set(0.11 * s, 0.03, 0);
        face.add(e);
        const p = new THREE.Mesh(new THREE.SphereGeometry(0.04, 10, 8), M.black);
        p.position.set(0.11 * s, 0.02, 0.045);
        face.add(p);
        const br = new THREE.Mesh(new THREE.BoxGeometry(0.12, 0.025, 0.02), M.black);
        br.position.set(0.11 * s, 0.14, 0.03);
        br.rotation.z = (type === "tomato" || type === "potato" ? -0.45 : type === "eggplant" ? -0.25 : 0.2) * s;
        face.add(br);
      });
    }
    const mouth = new THREE.Mesh(new THREE.TorusGeometry(0.08, 0.018, 6, 14, Math.PI), type === "tomato" || type === "potato" ? M.black : M.white);
    mouth.rotation.z = type === "tomato" || type === "potato" ? 0 : Math.PI;
    mouth.position.set(0, type === "pickle" ? -0.14 : -0.12, 0.03);
    face.add(mouth);
    /* ---- الذراعين والمسدس (ماسك بيدينه من قدام) ---- */
    const armY = 0.55;
    const arms = [];
    [-1, 1].forEach((s) => {
      const sh = new THREE.Group();
      sh.position.set((bodyR + 0.02) * s, armY, 0.05);
      torso.add(sh);
      const a = new THREE.Mesh(new THREE.CapsuleGeometry(0.06, 0.22, 4, 8), type === "pickle" ? M.cloth : M.skin);
      a.rotation.x = Math.PI / 2;
      a.rotation.y = -0.5 * s;
      a.position.set(-0.07 * s, 0, 0.15);
      sh.add(a);
      const h = new THREE.Mesh(new THREE.SphereGeometry(0.075, 10, 8), M.skin);
      h.position.set(-0.17 * s, 0, 0.3);
      sh.add(h);
      arms.push(sh);
    });
    const gun = new THREE.Group();
    gun.position.set(0, armY, 0.42);
    torso.add(gun);
    const gb = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.14, 0.3), M.dark);
    gun.add(gb);
    const grip = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.14, 0.08), M.dark);
    grip.position.set(0, -0.1, -0.06);
    grip.rotation.x = 0.3;
    gun.add(grip);
    const barrel = new THREE.Mesh(new THREE.CylinderGeometry(0.045, 0.055, 0.22, 10), M.dark);
    barrel.rotation.x = Math.PI / 2;
    barrel.position.z = 0.24;
    gun.add(barrel);
    const tip = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.05, 0.06, 10), M.glow);
    tip.rotation.x = Math.PI / 2;
    tip.position.z = 0.36;
    gun.add(tip);
    const coil = new THREE.Mesh(new THREE.TorusGeometry(0.075, 0.015, 6, 14), M.glow);
    coil.position.z = 0.08;
    gun.add(coil);
    const muzzle = new THREE.Object3D();
    muzzle.position.z = 0.4;
    gun.add(muzzle);
    const flash = new THREE.Mesh(new THREE.SphereGeometry(0.16, 10, 8), new THREE.MeshBasicMaterial({ color: ringCol, transparent: true, opacity: 0 }));
    flash.position.z = 0.42;
    gun.add(flash);
    /* ---- الحلقة الأرضية بلون اللاعب ---- */
    const ring = new THREE.Mesh(new THREE.TorusGeometry(0.6, 0.05, 8, 40), new THREE.MeshBasicMaterial({ color: ringCol }));
    ring.rotation.x = -Math.PI / 2;
    ring.position.y = 0.02;
    root.add(ring);
    const disc = new THREE.Mesh(new THREE.CircleGeometry(0.6, 32), new THREE.MeshBasicMaterial({ color: ringCol, transparent: true, opacity: 0.18 }));
    disc.rotation.x = -Math.PI / 2;
    disc.position.y = 0.015;
    root.add(disc);
    /* مؤشر اتجاه محلي (للاعب نفسه فقط قبل التثبيت) */
    /* نقطة ضوء عند فوهة المسدس */
    const aimDot = new THREE.Mesh(new THREE.SphereGeometry(0.1, 10, 8), new THREE.MeshBasicMaterial({ color: ringCol, toneMapped: false }));
    aimDot.position.z = 0.42;
    gun.add(aimDot);
    root.traverse((o) => {
      if (o.isMesh && o !== ring && o !== disc && o !== flash && o !== aimDot) {
        o.castShadow = true;
      }
    });
    return { root, hips, torso, legs, arms, gun, muzzle, flash, ring, disc, mats: M, type, gunCol: P.gun };
  }

  /* ---------------- المشهد ---------------- */
  async function create(THREE, canvas, opt) {
    opt = opt || {};
    const mob = matchMedia("(pointer:coarse)").matches || Math.min(screen.width, screen.height) < 700;
    const renderer = new THREE.WebGLRenderer({ canvas, antialias: !mob, alpha: false, powerPreference: "high-performance" });
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, mob ? 1.5 : 2));
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.1;
    renderer.shadowMap.enabled = true;
    renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    const scene = new THREE.Scene();
    scene.background = skyTex(THREE);
    scene.fog = new THREE.Fog(0x3a2468, 52, 130);
    const camera = new THREE.PerspectiveCamera(38, 1, 0.1, 200);
    const hemi = new THREE.HemisphereLight(0xeee6ff, 0x4a3a6a, 1.0);
    scene.add(hemi);
    const sun = new THREE.DirectionalLight(0xfff0dc, 1.5);
    sun.position.set(-11, 20, -8);
    sun.castShadow = true;
    sun.shadow.mapSize.set(mob ? 1024 : 2048, mob ? 1024 : 2048);
    const sc = sun.shadow.camera;
    sc.left = sc.bottom = -(opt.R0 || 6) - 3;
    sc.right = sc.top = (opt.R0 || 6) + 3;
    sc.near = 1;
    sc.far = 60;
    scene.add(sun);
    const R0 = opt.R0 || 6;
    /* الأرضية: بلاط حجري دائري + شعار الهدف بالوسط (مثل المرجع المعتمد) */
    const top = new THREE.Mesh(new THREE.CircleGeometry(R0 + 0.3, 96), new THREE.MeshStandardMaterial({ map: stoneTex(THREE), roughness: 0.92 }));
    top.rotation.x = -Math.PI / 2;
    top.receiveShadow = true;
    scene.add(top);
    const rockM = new THREE.MeshStandardMaterial({ color: 0x8e8496, roughness: 0.95, flatShading: true });
    const cliff = new THREE.Mesh(new THREE.CylinderGeometry(R0 + 0.95, R0 * 0.6, 4.5, 30, 4), rockM);
    cliff.position.y = -2.27;
    {
      const p = cliff.geometry.attributes.position,
        r = rng(21);
      for (let i = 0; i < p.count; i++) {
        if (p.getY(i) < 2.2) {
          const k = 1 + (r() - 0.5) * 0.16;
          p.setX(i, p.getX(i) * k);
          p.setZ(i, p.getZ(i) * k);
        }
      }
      cliff.geometry.computeVertexNormals();
    }
    scene.add(cliff);
    /* سور حجري منخفض + أعشاب + مصابيح كهرمانية */
    const wallM = new THREE.MeshStandardMaterial({ color: 0xb2a7a2, roughness: 0.9, flatShading: true });
    const grassM = new THREE.MeshStandardMaterial({ color: 0x5f9a45, roughness: 1, flatShading: true });
    const lampM = new THREE.MeshBasicMaterial({ color: 0xffb640 });
    const lampG = new THREE.MeshBasicMaterial({ color: 0xff9a2a, transparent: true, opacity: 0.35, blending: THREE.AdditiveBlending, depthWrite: false });
    const rimR = rng(13);
    const NR = Math.round((R0 * 4) / 3) * 5,
      RR = R0 + 0.62;
    for (let i = 0; i < NR; i++) {
      const a = (i / NR) * TAU;
      const lamp = i % 5 === 0;
      const w = (TAU * RR) / NR;
      const h = 0.62 + rimR() * 0.14;
      const g = new THREE.BoxGeometry(w * 0.94, h, 0.75);
      const p = g.attributes.position;
      for (let k = 0; k < p.count; k++) {
        p.setX(k, p.getX(k) * (1 + (rimR() - 0.5) * 0.1));
        if (p.getY(k) > 0) p.setY(k, p.getY(k) + (rimR() - 0.5) * 0.08);
      }
      g.computeVertexNormals();
      const m = new THREE.Mesh(g, wallM);
      m.position.set(Math.cos(a) * RR, h / 2 - 0.08, Math.sin(a) * RR);
      m.rotation.y = -a + Math.PI / 2;
      m.castShadow = true;
      m.receiveShadow = true;
      scene.add(m);
      if (lamp) {
        const L = new THREE.Mesh(new THREE.BoxGeometry(w * 0.55, 0.12, 0.3), lampM);
        L.position.set(Math.cos(a) * RR, h - 0.05, Math.sin(a) * RR);
        L.rotation.y = m.rotation.y;
        scene.add(L);
        const Lg = new THREE.Mesh(new THREE.SphereGeometry(0.42, 10, 8), lampG);
        Lg.scale.y = 0.5;
        Lg.position.copy(L.position);
        scene.add(Lg);
      } else if (rimR() < 0.45) {
        for (let k = 0; k < 3; k++) {
          const t = new THREE.Mesh(new THREE.ConeGeometry(0.07, 0.22, 4), grassM);
          const aa = a + (rimR() - 0.5) * 0.08,
            rr = RR + (rimR() - 0.5) * 0.4;
          t.position.set(Math.cos(aa) * rr, h + 0.02, Math.sin(aa) * rr);
          t.rotation.z = (rimR() - 0.5) * 0.6;
          scene.add(t);
        }
      }
    }
    /* رايتين بنفسجية بالخلف */
    const flagTex = (() => {
      const c = document.createElement("canvas");
      c.width = 128;
      c.height = 192;
      const x = c.getContext("2d");
      x.fillStyle = "#7a2f86";
      x.fillRect(0, 0, 128, 192);
      x.fillStyle = "#5c1f68";
      x.fillRect(0, 0, 128, 14);
      x.strokeStyle = "#ffb640";
      x.lineWidth = 7;
      x.beginPath();
      x.arc(64, 92, 34, 0, TAU);
      x.stroke();
      x.beginPath();
      x.arc(64, 92, 12, 0, TAU);
      x.fillStyle = "#ffb640";
      x.fill();
      [[64, 46, 64, 70], [64, 114, 64, 138], [18, 92, 42, 92], [86, 92, 110, 92]].forEach(([a1, b1, a2, b2]) => {
        x.beginPath();
        x.moveTo(a1, b1);
        x.lineTo(a2, b2);
        x.stroke();
      });
      x.fillStyle = "#7a2f86";
      x.beginPath();
      x.moveTo(0, 192);
      x.lineTo(64, 160);
      x.lineTo(128, 192);
      x.fill();
      const t = new THREE.CanvasTexture(c);
      t.colorSpace = THREE.SRGBColorSpace;
      return t;
    })();
    [-0.68, -0.32].forEach((k) => {
      const a = k * Math.PI;
      const g = new THREE.Group();
      g.position.set(Math.cos(a) * (RR + 0.1), 0.5, Math.sin(a) * (RR + 0.1));
      const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.05, 2.6, 6), new THREE.MeshStandardMaterial({ color: 0x5a3a24 }));
      pole.position.y = 1.3;
      g.add(pole);
      const bar = new THREE.Mesh(new THREE.CylinderGeometry(0.04, 0.04, 1.1, 6), pole.material);
      bar.rotation.z = Math.PI / 2;
      bar.position.y = 2.5;
      g.add(bar);
      const fl = new THREE.Mesh(new THREE.PlaneGeometry(0.95, 1.4), new THREE.MeshStandardMaterial({ map: flagTex, side: THREE.DoubleSide, roughness: 0.9 }));
      fl.position.y = 1.78;
      g.add(fl);
      g.lookAt(0, 0.5, 0);
      scene.add(g);
    });
    /* سحب لافندر تحت الساحة */
    const clM = new THREE.MeshStandardMaterial({ color: 0xc9b8ee, roughness: 1 });
    const cr = rng(41);
    for (let i = 0; i < 40; i++) {
      const a = cr() * TAU,
        d = R0 + 3 + cr() * 22;
      const c = new THREE.Mesh(new THREE.SphereGeometry(1.4 + cr() * 2.4, 10, 8), clM);
      c.scale.y = 0.42;
      c.position.set(Math.cos(a) * d, -3.2 - cr() * 4, Math.sin(a) * d);
      scene.add(c);
    }
    /* حدود الساحة الحالية + الجاية + تعتيم خارج الحدود */
    const bound = new THREE.Mesh(new THREE.TorusGeometry(1, 0.06, 8, 96), new THREE.MeshBasicMaterial({ color: 0x8ff6ff }));
    const boundG = new THREE.Mesh(new THREE.TorusGeometry(1, 0.2, 6, 96), new THREE.MeshBasicMaterial({ color: 0x2fd8ff, transparent: true, opacity: 0.35, blending: THREE.AdditiveBlending, depthWrite: false }));
    boundG.rotation.x = -Math.PI / 2;
    boundG.position.y = 0.04;
    scene.add(boundG);
    bound.rotation.x = -Math.PI / 2;
    bound.position.y = 0.04;
    scene.add(bound);
    const nextB = new THREE.Mesh(new THREE.TorusGeometry(1, 0.045, 6, 96), new THREE.MeshBasicMaterial({ color: 0xff4d5e, transparent: true, opacity: 0.9 }));
    nextB.rotation.x = -Math.PI / 2;
    nextB.position.y = 0.05;
    nextB.visible = false;
    scene.add(nextB);
    const dim = new THREE.Mesh(new THREE.RingGeometry(1, R0 + 0.2, 96), new THREE.MeshBasicMaterial({ color: 0x120820, transparent: true, opacity: 0.55, depthWrite: false }));
    dim.rotation.x = -Math.PI / 2;
    dim.position.y = 0.03;
    scene.add(dim);
    /* حالة */
    const ents = new Map();
    const beams = [];
    const WHITE = new THREE.Color(0xffffff);
    let camYaw = 0,
      camYawT = 0,
      curR = R0,
      targetR = R0,
      shakeT = 0;
    const clock = { t: performance.now() };
    function setArena(R, nxt) {
      targetR = R;
      if (nxt && nxt < R - 0.01) {
        nextB.visible = true;
        if (nextB.userData.r !== nxt) {
          nextB.userData.r = nxt;
          nextB.geometry.dispose();
          nextB.geometry = new THREE.TorusGeometry(nxt, 0.09, 6, 96);
        }
      } else nextB.visible = false;
    }
    /* الحواجز: جدران حجرية بشريط مضيء، وصناديق خشب. تطلع من الأرض وتنزل مع تبديل الماب */
    const covM = new THREE.MeshStandardMaterial({ color: 0x565f82, roughness: 0.45, metalness: 0.35, flatShading: true });
    const covEdge = new THREE.MeshStandardMaterial({ color: 0x8d8898, roughness: 0.8 });
    const covGlow = new THREE.MeshBasicMaterial({ color: 0xffa83a });
    const crateM = new THREE.MeshStandardMaterial({ color: 0x8a5a36, roughness: 0.9 });
    const crateD = new THREE.MeshStandardMaterial({ color: 0x5e3a20, roughness: 0.9 });
    const CH = 1.9;
    const mirM = new THREE.MeshStandardMaterial({ color: 0xbfeaff, metalness: 0.55, roughness: 0.12, emissive: 0x3aa0e0, emissiveIntensity: 0.45 });
    const mirE = new THREE.MeshBasicMaterial({ color: 0xff7fe6 });
    let covKey = "",
      covGs = [],
      oldCov = [];
    function mkCover(b) {
      const g = new THREE.Group();
      g.position.set(b.x, 0, b.y);
      g.rotation.y = -b.r;
      if (b.k === "m") {
        /* مراية: لوح لامع بإطار مضيء */
        const m = new THREE.Mesh(new THREE.BoxGeometry(b.w, CH, b.h), mirM);
        m.position.y = CH / 2;
        g.add(m);
        [CH, 0.05].forEach((y) => {
          const e = new THREE.Mesh(new THREE.BoxGeometry(b.w + 0.12, 0.1, b.h + 0.1), mirE);
          e.position.y = y;
          g.add(e);
        });
        [1, -1].forEach((s) => {
          const e = new THREE.Mesh(new THREE.BoxGeometry(0.1, CH, b.h + 0.1), mirE);
          e.position.set((b.w / 2 + 0.02) * s, CH / 2, 0);
          g.add(e);
        });
      } else if (b.k === "p") {
        /* عمود طاقة سداسي بحلقات مضيئة */
        const m = new THREE.Mesh(new THREE.CylinderGeometry(b.w * 0.62, b.w * 0.7, CH, 6), covM);
        m.position.y = CH / 2;
        g.add(m);
        [0.3, 0.62, 0.94].forEach((q) => {
          const e = new THREE.Mesh(new THREE.CylinderGeometry(b.w * 0.69, b.w * 0.69, 0.09, 6), covGlow);
          e.position.y = CH * q;
          g.add(e);
        });
      } else if (b.k === "c") {
        const m = new THREE.Mesh(new THREE.BoxGeometry(b.w, CH * 0.62, b.h), crateM);
        m.position.y = (CH * 0.62) / 2;
        g.add(m);
        [1, -1].forEach((sx) => {
          [1, -1].forEach((sz) => {
            const bar = new THREE.Mesh(new THREE.BoxGeometry(b.w * 1.3, 0.06, 0.03), crateD);
            bar.rotation.z = 0.78 * sx;
            bar.position.set(0, (CH * 0.62) / 2, (b.h / 2 + 0.01) * sz);
            g.add(bar);
          });
        });
      } else {
        const m = new THREE.Mesh(new THREE.BoxGeometry(b.w, CH, b.h), covM);
        m.position.y = CH / 2;
        g.add(m);
        const cap = new THREE.Mesh(new THREE.BoxGeometry(b.w + 0.06, 0.1, b.h + 0.06), covEdge);
        cap.position.y = CH;
        g.add(cap);
        const lw = Math.max(b.w, b.h) * 0.55;
        [1, -1].forEach((sd) => {
          const strip = new THREE.Mesh(new THREE.BoxGeometry(b.w > b.h ? lw : 0.03, 0.07, b.w > b.h ? 0.03 : lw), covGlow);
          if (b.w > b.h) strip.position.set(0, CH * 0.55, (b.h / 2 + 0.01) * sd);
          else strip.position.set((b.w / 2 + 0.01) * sd, CH * 0.55, 0);
          g.add(strip);
        });
      }
      g.traverse((o) => {
        if (o.isMesh) {
          o.castShadow = true;
          o.receiveShadow = true;
        }
      });
      g.scale.y = 0.01;
      g.userData.up = 0;
      scene.add(g);
      return g;
    }
    function setCovers(list) {
      const k = JSON.stringify(list || []);
      if (k === covKey) return;
      covKey = k;
      oldCov = oldCov.concat(covGs);
      covGs = (list || []).map(mkCover);
    }
    function animCovers(dt) {
      covGs.forEach((g) => {
        g.userData.up = Math.min(1, g.userData.up + dt * 1.6);
        const u = g.userData.up;
        g.scale.y = Math.max(0.01, u < 1 ? 1 - Math.pow(1 - u, 3) : 1);
      });
      oldCov = oldCov.filter((g) => {
        g.scale.y -= dt * 1.8;
        if (g.scale.y <= 0.02) {
          scene.remove(g);
          return false;
        }
        return true;
      });
    }
    function resize() {
      const w = canvas.clientWidth || 300,
        h = canvas.clientHeight || 300;
      if (canvas.width !== Math.round(w * renderer.getPixelRatio()) || canvas.height !== Math.round(h * renderer.getPixelRatio())) renderer.setSize(w, h, false);
      camera.aspect = w / h;
      camera.updateProjectionMatrix();
    }
    function placeCam() {
      const el = (56 * Math.PI) / 180;
      const fitR = Math.max(curR, 2.8) + 0.55;
      const vf = (camera.fov * Math.PI) / 180;
      const hf = 2 * Math.atan(Math.tan(vf / 2) * camera.aspect);
      /* الساحة كاملة داخل الشاشة: الحافة القريبة، والبعيدة مع طول الشخصية، والجنبين */
      const s = fitR * 0.17,
        tv = Math.tan(vf / 2),
        rw = fitR + 0.35;
      const d = Math.max(((rw - s) * Math.sin(el)) / tv + (rw - s) * Math.cos(el), ((rw + s) * Math.sin(el) + 1.2) / tv - (rw + s) * Math.cos(el), rw / Math.tan(hf / 2) + fitR * 0.14);
      const yaw = camYaw;
      camera.position.set(Math.sin(yaw) * (Math.cos(el) * d + s), Math.sin(el) * d, Math.cos(yaw) * (Math.cos(el) * d + s));
      if (shakeT > 0) camera.position.x += (Math.random() - 0.5) * shakeT * 0.25;
      camera.lookAt(Math.sin(yaw) * s, 0, Math.cos(yaw) * s);
    }
    const yawOf = (a) => Math.atan2(Math.cos(a), Math.sin(a));
    const lerpAng = (a, b, k) => {
      let d = ((b - a + Math.PI) % TAU + TAU) % TAU - Math.PI;
      return a + d * k;
    };
    function getEnt(d) {
      let e = ents.get(d.id);
      if (!e || e.type !== d.type) {
        if (e) scene.remove(e.c.root);
        const c = buildChar(THREE, d.type, d.col);
        scene.add(c.root);
        /* بدون أسماء فوق الرؤوس (الأسماء بلوحة اللاعبين). سهم صغير فوق شخصيتي أنا بس */
        const lab = new THREE.Mesh(new THREE.ConeGeometry(0.11, 0.2, 4), new THREE.MeshBasicMaterial({ color: 0xffffff, transparent: true }));
        lab.rotation.x = Math.PI;
        lab.position.y = 1.9;
        lab.visible = false;
        c.root.add(lab);
        e = { c, type: d.type, x: d.x, y: d.y, legYaw: yawOf(d.a), aim: yawOf(d.a), phase: 0, spd: 0, lab, dead: 0, seen: 1 };
        ents.set(d.id, e);
      }
      return e;
    }
    /* ---------- كرات القوة ---------- */
    const icons = {};
    function icon(ch) {
      if (icons[ch]) return icons[ch];
      const cv = document.createElement("canvas");
      cv.width = cv.height = 128;
      const x = cv.getContext("2d");
      x.font = "84px sans-serif";
      x.textAlign = "center";
      x.textBaseline = "middle";
      x.fillStyle = "#fff";
      x.fillText(ch, 64, 70);
      return (icons[ch] = new THREE.CanvasTexture(cv));
    }
    const orbs = new Map();
    function setOrbs(list) {
      const keep = new Set();
      list.forEach((o) => {
        const id = o.k + o.x + "," + o.y;
        keep.add(id);
        let g = orbs.get(id);
        if (!g) {
          g = new THREE.Group();
          const c = new THREE.Color(o.c);
          const ball = new THREE.Mesh(new THREE.SphereGeometry(0.62, 24, 16), new THREE.MeshStandardMaterial({ color: c, emissive: c, emissiveIntensity: 0.55, transparent: true, opacity: 0.72, roughness: 0.15, depthWrite: false }));
          const ring = new THREE.Mesh(new THREE.TorusGeometry(0.72, 0.055, 8, 40), new THREE.MeshBasicMaterial({ color: c, toneMapped: false }));
          ring.rotation.x = Math.PI / 2;
          ring.position.y = 0.06;
          const ic = new THREE.Sprite(new THREE.SpriteMaterial({ map: icon(o.i), transparent: true, depthTest: false, toneMapped: false }));
          ic.scale.setScalar(1.25);
          ic.renderOrder = 5;
          const beam = new THREE.Mesh(new THREE.CylinderGeometry(0.5, 0.62, 3, 24, 1, true), new THREE.MeshBasicMaterial({ color: c, transparent: true, opacity: 0.13, side: THREE.DoubleSide, blending: THREE.AdditiveBlending, depthWrite: false }));
          beam.position.y = 1.5;
          g.add(ball, ring, ic, beam);
          g.userData = { ball, ring, ic, beam };
          g.position.set(o.x, 0, o.y);
          scene.add(g);
          orbs.set(id, g);
        }
        g.userData.got = o.got;
      });
      orbs.forEach((g, id) => {
        if (keep.has(id)) return;
        scene.remove(g);
        orbs.delete(id);
      });
    }
    /* list: [{id,type,col,nm,x,y,a,alive,locked,dk,win,fire,me}] */
    function sync(list) {
      const keep = new Set(list.map((d) => d.id));
      ents.forEach((e, id) => {
        if (!keep.has(id)) {
          scene.remove(e.c.root);
          ents.delete(id);
        }
      });
      list.forEach((d) => {
        const e = getEnt(d);
        e.d = d;
      });
    }
    function setBeams(arr) {
      /* arr: [{x,y,a,len,col,k}] k=0..1 التقدم، op=الشفافية */
      while (beams.length < arr.length) {
        const g = new THREE.Group();
        const core = new THREE.Mesh(new THREE.CylinderGeometry(0.035, 0.035, 1, 8, 1, true), new THREE.MeshBasicMaterial({ color: 0xffffff, transparent: true, toneMapped: false }));
        const glow = new THREE.Mesh(new THREE.CylinderGeometry(0.075, 0.075, 1, 10, 1, true), new THREE.MeshBasicMaterial({ color: 0xff0000, transparent: true, opacity: 0.5, depthWrite: false, toneMapped: false }));
        g.add(core);
        g.add(glow);
        scene.add(g);
        const spark = new THREE.Mesh(new THREE.SphereGeometry(0.22, 10, 8), new THREE.MeshBasicMaterial({ color: 0xffffff, transparent: true, blending: THREE.AdditiveBlending, depthWrite: false }));
        scene.add(spark);
        beams.push({ g, core, glow, spark });
      }
      beams.forEach((b, i) => {
        const B = arr[i];
        b.g.visible = !!B;
        b.spark.visible = !!(B && B.spark);
        if (!B) return;
        const st = B.st; /* من الفوهة، أو من المراية بعد الارتداد */
        const L = Math.max(0.01, B.len - st);
        const dx = Math.cos(B.a),
          dz = Math.sin(B.a);
        b.g.position.set(B.x + dx * (st + L / 2), GH, B.y + dz * (st + L / 2));
        b.g.rotation.set(0, 0, 0);
        b.g.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), new THREE.Vector3(dx, 0, dz));
        b.core.scale.set(1, L, 1);
        b.glow.scale.set(1, L, 1);
        b.glow.material.color.set(B.col);
        b.core.material.color.set(B.col).lerp(WHITE, 0.35);
        b.core.material.opacity = B.op;
        b.glow.material.opacity = 0.6 * B.op;
        if (b.spark.visible) {
          b.spark.position.set(B.x + dx * B.len, GH, B.y + dz * B.len);
          b.spark.material.color.set(B.col);
          b.spark.material.opacity = B.op;
          b.spark.scale.setScalar(0.7 + Math.random() * 0.6);
        }
      });
    }
    /* خط التصويب بلون اللاعب: رفيع، ويمشي على المسار كامل (مع الارتداد من المرايا) */
    const aimT = (() => {
      const cv = document.createElement("canvas");
      cv.width = 64;
      cv.height = 4;
      const x = cv.getContext("2d");
      const im = x.createImageData(64, 4);
      for (let i = 0; i < 256; i++) {
        const u = Math.abs((i % 64) - 31.5) / 32;
        im.data[i * 4] = im.data[i * 4 + 1] = im.data[i * 4 + 2] = 255;
        im.data[i * 4 + 3] = Math.round(255 * Math.min(1, 1.5 * Math.pow(1 - u, 1.4)));
      }
      x.putImageData(im, 0, 0);
      return new THREE.CanvasTexture(cv);
    })();
    const aims = [];
    function setAims(arr) {
      while (aims.length < arr.length) {
        const o = { map: aimT, transparent: true, depthWrite: false, toneMapped: false, fog: false, side: THREE.DoubleSide };
        const g = new THREE.Group();
        const ms = [
          [0.4, new THREE.MeshBasicMaterial(Object.assign({ opacity: 0.4, blending: THREE.AdditiveBlending }, o)), 0.075],
          [0.14, new THREE.MeshBasicMaterial(o), 0.09],
        ].map(([w, m, y]) => {
          const p = new THREE.Mesh(new THREE.PlaneGeometry(w, 1), m);
          p.rotation.x = Math.PI / 2;
          p.position.y = y;
          g.add(p);
          return p;
        });
        scene.add(g);
        aims.push({ g, ms });
      }
      aims.forEach((b, i) => {
        const B = arr[i];
        b.g.visible = !!B && B.len > B.st;
        if (!b.g.visible) return;
        const L = B.len - B.st;
        b.g.position.set(B.x, 0, B.y);
        b.g.rotation.y = yawOf(B.a);
        b.ms.forEach((m) => {
          m.scale.y = L;
          m.position.z = B.st + L / 2;
          m.material.color.set(B.col);
        });
      });
    }
    /* كل ماب له طابعه: السادة أزرق، المتاريس برتقالي، المرايا وردي */
    const THEME = [null, [0xffffff, 0x8ff6ff, 0x2fd8ff], [0xffe0bd, 0xffd28a, 0xff9a2a], [0xd0c4ff, 0xffb3f2, 0xff4fd8]];
    THEME[1].push(0x5a6aa8, 0x8fa8ff, 0x1c2a6a);
    THEME[2].push(0xa07a5c, 0xe8b48a, 0x5a2c22);
    THEME[3].push(0x8a68b8, 0xe0a8f4, 0x4a1c66);
    const floors = [];
    /* بلورات تطفو حول الساحة وغبار ضوئي يطلع */
    const gems = [];
    for (let i = 0; i < 9; i++) {
      const g = new THREE.Mesh(new THREE.OctahedronGeometry(0.55 + (i % 3) * 0.22, 0), new THREE.MeshStandardMaterial({ color: 0x8ff6ff, emissive: 0x2fd8ff, emissiveIntensity: 0.9, roughness: 0.2, flatShading: true }));
      const a = (i / 9) * TAU + 0.2;
      g.scale.y = 1.7;
      g.userData = { a, r: R0 + 2.6 + (i % 2) * 1.3 };
      scene.add(g);
      gems.push(g);
    }
    const NM = mob ? 50 : 110,
      moG = new THREE.BufferGeometry(),
      moS = Array.from({ length: NM }, (_, i) => [((i * 137.5) / 360) * TAU, Math.sqrt((i + 0.5) / NM) * (R0 + 2), (i * 0.618) % 1]);
    moG.setAttribute("position", new THREE.BufferAttribute(new Float32Array(NM * 3), 3));
    const mo = new THREE.Points(moG, new THREE.PointsMaterial({ color: 0xffffff, size: 0.075, transparent: true, opacity: 0.6, blending: THREE.AdditiveBlending, depthWrite: false }));
    mo.frustumCulled = false;
    scene.add(mo);
    function ambient(t) {
      gems.forEach((g, i) => {
        const u = g.userData,
          a = u.a + t * 0.05;
        g.position.set(Math.cos(a) * u.r, 0.4 + Math.sin(t * 0.9 + i * 1.7) * 0.5, Math.sin(a) * u.r);
        g.rotation.y = t * 0.7 + i;
      });
      const p = moG.attributes.position;
      moS.forEach(([a, r, o], i) => {
        const u = (t * 0.07 + o) % 1;
        p.setXYZ(i, Math.cos(a + t * 0.03) * r, u * 5, Math.sin(a + t * 0.03) * r);
      });
      p.needsUpdate = true;
      boundG.material.opacity = 0.3 + Math.sin(t * 3) * 0.12;
    }
    let themeK = 0;
    function setTheme(k) {
      if (k === themeK || !THEME[k]) return;
      themeK = k;
      if (!floors[k]) floors[k] = floorTex(THREE, k);
      top.material.map = floors[k];
      top.material.color.set(0xffffff);
      top.material.emissive.set(0xffffff);
      top.material.emissiveMap = floors[k]; /* الخطوط تنوّر من نفسها */
      top.material.emissiveIntensity = 0.42;
      top.material.roughness = 0.45;
      top.material.needsUpdate = true;
      const T = THEME[k];
      wallM.color.set(T[3]);
      lampM.color.set(T[1]);
      lampG.color.set(T[2]);
      clM.color.set(T[4]);
      scene.fog.color.set(T[5]);
      gems.forEach((g) => (g.material.color.set(T[1]), g.material.emissive.set(T[2])));
      covGlow.color.set(T[2]);
      bound.material.color.set(THEME[k][1]);
      boundG.material.color.set(THEME[k][2]);
    }
    function animate(dt) {
      curR += (targetR - curR) * Math.min(1, dt * 3);
      if (Math.abs(curR - (dim.userData.r || 0)) > 0.01) {
        dim.userData.r = curR;
        bound.geometry.dispose();
        bound.geometry = new THREE.TorusGeometry(curR, 0.09, 8, 96);
        boundG.geometry.dispose();
        boundG.geometry = new THREE.TorusGeometry(curR, 0.2, 6, 96);
        dim.geometry.dispose();
        dim.geometry = new THREE.RingGeometry(curR, R0 + 0.2, 96);
      }
      camYaw = lerpAng(camYaw, camYawT, Math.min(1, dt * 4));
      shakeT = Math.max(0, shakeT - dt * 2.5);
      animCovers(dt);
      const t = performance.now() / 1000;
      ambient(t);
      orbs.forEach((g) => {
        const u = g.userData;
        const y = 0.95 + Math.sin(t * 3 + g.position.x) * 0.1;
        u.ball.position.y = u.ic.position.y = y;
        u.ring.scale.setScalar(1 + Math.sin(t * 4) * 0.06);
        /* اللي أخذتها تبهت بس تبقى (تقدر ترجع لها) */
        u.ball.visible = u.ic.visible = !u.got;
        u.beam.material.opacity = u.got ? 0.04 : 0.13;
      });
      ents.forEach((e) => {
        const d = e.d;
        if (!d) return;
        const c = e.c;
        /* الحركة: محلي مباشر، وغيره يتنعّم */
        const k = d.me ? 1 : Math.min(1, dt * 10);
        const nx = e.x + (d.x - e.x) * k,
          ny = e.y + (d.y - e.y) * k;
        const vx = (nx - e.x) / Math.max(dt, 1e-3),
          vy = (ny - e.y) / Math.max(dt, 1e-3);
        e.x = nx;
        e.y = ny;
        const sp = Math.hypot(vx, vy);
        e.spd += (Math.min(4, sp) - e.spd) * Math.min(1, dt * 10);
        c.root.position.set(e.x, 0, e.y);
        /* اتجاه الرجلين: مع المشي (يقبل المشي للخلف بدون ما يلف الجسم كامل) */
        const aimY = yawOf(d.a);
        e.aim = lerpAng(e.aim, aimY, Math.min(1, dt * 14));
        if (e.spd > 0.25) {
          let mv = Math.atan2(vx, vy);
          let diff = ((mv - e.aim + Math.PI) % TAU + TAU) % TAU - Math.PI;
          e.back = Math.abs(diff) > Math.PI * (e.back ? 0.45 : 0.55); /* مشي للخلف: الخطوات تنعكس */
          if (e.back) mv += Math.PI;
          e.turn = 0;
          e.legYaw = lerpAng(e.legYaw, mv, Math.min(1, dt * 8));
        } else {
          /* واقف: الرجلين تلحق الجذع تدريجيًا */
          let diff = ((e.aim - e.legYaw + Math.PI) % TAU + TAU) % TAU - Math.PI;
          e.turn = Math.abs(diff) > 0.6 ? 1 : 0;
          if (e.turn) e.legYaw = lerpAng(e.legYaw, e.aim, Math.min(1, dt * 5));
        }
        c.hips.rotation.y = e.legYaw;
        c.torso.rotation.y = e.aim;
        /* دورة المشي: سرعة الخطوة محسوبة من سرعة الحركة عشان القدم ما تتزحلق */
        const vl = e.spd / CS;
        const walk = Math.min(1, vl / 0.5);
        const stride = 0.2 + 0.26 * Math.min(1, vl / 1.6);
        e.phase += (dt * STANCE * Math.max(vl, e.turn ? 0.5 : 0) * (e.back ? -1 : 1)) / stride;
        const amt = Math.max(walk, e.turn ? 0.35 : 0);
        const bob = (Math.cos(e.phase * Math.PI * 4) * 0.018 - 0.02) * amt;
        c.hips.position.y = HIP + bob;
        c.legs.forEach((L, i) => {
          L.h = HIP + bob;
          poseLeg(L, e.phase + i * 0.5, stride * amt, 0.13 * amt);
        });
        const breathe = Math.sin(t * 2.2 + e.x) * 0.015;
        c.torso.position.y = TOR + bob;
        c.torso.scale.y = 1 + breathe;
        c.torso.rotation.z = Math.sin(e.phase * Math.PI * 2) * 0.05 * walk;
        /* التثبيت: الحلقة تتوهج */
        const lk = d.locked ? 0.5 + 0.5 * Math.sin(t * 6) : 0;
        c.ring.scale.setScalar(1 + lk * 0.08);
        c.disc.material.opacity = 0.18 + lk * 0.25;
        /* الإطلاق: وميض وارتداد */
        const f = d.fire || 0;
        c.flash.material.opacity = f > 0 && f < 1 ? 1 - f : 0;
        c.flash.scale.setScalar(1 + (f > 0 && f < 1 ? (1 - f) * 0.8 : 0));
        c.gun.position.z = 0.42 - (f > 0 && f < 0.3 ? (0.3 - f) * 0.4 : 0);
        /* الإقصاء: يطيح على ظهره ويختفي تدريجيًا */
        const dk = d.dk || 0;
        c.root.rotation.x = -dk * 1.45;
        c.root.position.y = dk > 0.6 ? -(dk - 0.6) * 0.4 : dk * 0.15;
        e.lab.visible = !!d.mk && dk < 0.3;
        e.lab.position.y = 1.9 + Math.sin(t * 4) * 0.05;
        /* علامة القوة فوق الراس، */
        if (d.pw && e.pwk !== d.pw) {
          e.pwk = d.pw;
          if (!e.pwS) {
            e.pwS = new THREE.Sprite(new THREE.SpriteMaterial({ transparent: true, depthTest: false, toneMapped: false }));
            e.pwS.renderOrder = 5;
            e.pwS.scale.setScalar(0.62);
            c.root.add(e.pwS);
          }
          e.pwS.material.map = icon({ tri: "🔱", back: "↔️", edge: "🪃" }[d.pw]);
          e.pwS.material.needsUpdate = true;
        }
        if (e.pwS) {
          e.pwS.visible = !!d.pw && dk < 0.3;
          e.pwS.position.y = d.mk ? 2.45 : 2.05;
        }
        c.ring.visible = c.disc.visible = dk < 0.5;
        if (dk > 0 && !e.hitFx) {
          e.hitFx = 1;
          shakeT = 0.6;
          Object.values(c.mats).forEach((m) => m.emissive && m.emissive.set(0xffffff));
          setTimeout(() => Object.values(c.mats).forEach((m) => m.emissive && m.emissive.set(0x000000)), 140);
        }
        if (!dk) e.hitFx = 0;
        /* الفوز: قفزة احتفال */
        if (d.win) {
          c.root.position.y = Math.abs(Math.sin(t * 5)) * 0.35;
          c.arms.forEach((a, i) => (a.rotation.x = -1.2 + Math.sin(t * 5 + i) * 0.3));
        } else c.arms.forEach((a) => (a.rotation.x = 0));
        const op = d.op == null ? 1 : d.op;
        c.root.visible = op > 0.02;
        c.root.scale.setScalar(CS * (0.6 + 0.4 * op));
      });
    }
    let raf = 0;
    function loop() {
      raf = requestAnimationFrame(loop);
      const now = performance.now();
      const dt = Math.min(0.1, (now - clock.t) / 1000);
      clock.t = now;
      resize();
      animate(dt);
      placeCam();
      renderer.render(scene, camera);
    }
    loop();
    const ray = new THREE.Raycaster(),
      plane = new THREE.Plane(new THREE.Vector3(0, 1, 0), 0),
      hit = new THREE.Vector3();
    return {
      THREE,
      renderer,
      camera,
      setArena,
      sync,
      setBeams,
      setAims,
      setTheme,
      setCovers,
      setOrbs,
      shake: () => (shakeT = 1),
      rotate: (dir) => (camYawT += (dir * Math.PI) / 2),
      /* نقطة على الأرض (مستوى خط التصويب) تحت إصبع/ماوس اللاعب */
      pick(cx, cy) {
        const r = canvas.getBoundingClientRect();
        ray.setFromCamera(new THREE.Vector2(((cx - r.left) / r.width) * 2 - 1, -(((cy - r.top) / r.height) * 2 - 1)), camera);
        return ray.ray.intersectPlane(plane, hit) ? { x: hit.x, y: hit.z } : null;
      },
      /* اتجاه «فوق» الشاشة بالعالم (عشان عصا الحركة تمشي مع الكاميرا) */
      camYaw: () => camYaw,
      typeOf: (av) => AV2T[av] || "blueberry",
      dispose() {
        cancelAnimationFrame(raf);
        renderer.dispose();
      },
    };
  }
  window.LaserArena3D = { floorTex, create, stoneTex, skyTex, buildChar, poseLeg, AV2T, RIG: { HIP, TOR, STANCE } };
})();
