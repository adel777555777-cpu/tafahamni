/* =====================================================================
   شخصية تفهمني الموحدة — مجسم واحد + هيكل واحد + حركات واحدة لكل ألعاب الحركة
   كبسولة نحيفة، عيون سوداء بيضاوية، قفازات بيضاء، وحذاء أبيض بلون الشخصية.
   · الوحدة: الطول 1.2 والقدمين عند y=0 والوجه لجهة +Z. كل لعبة تكبّرها بمقاسها (S).
   · اللون خامة بس: ما يغير المقاس ولا السرعة ولا منطقة الإصابة. القفازات والعيون ما تتلون أبدًا.
   · الحركات محسوبة (بدون ملفات): وقوف، مشي، ركض، قفز، هبوط، ضرب، تصويب، انضراب، احتفال.
   ===================================================================== */
(function () {
  "use strict";
  const TAU = Math.PI * 2;
  /* الهيكل: ارتفاع الحوض، طول كل جزء بالساق، الكاحل، الكتف، أجزاء الذراع */
  const HIP = 0.375, LEG = 0.128, ANK = 0.125, SHY = 0.7, SHX = 0.185, UP = 0.135, LO = 0.125, GUN = [0, 0.6, 0.33];
  const PAL = { blue: 0x1769ff, green: 0x31c54a, red: 0xf04444, yellow: 0xffc928 };
  const HUE = { blue: 218, green: 130, red: 356, yellow: 45 };
  /* لون الجسم: أقرب لون بالبالتة للون اللاعب/الفريق (ودرجات الزميل الفاتحة ترجع للون الفريق نفسه) */
  function tone(hex) {
    const n = typeof hex === "number" ? hex : parseInt(String(hex).replace("#", ""), 16) || 0;
    const r = (n >> 16) / 255, g = ((n >> 8) & 255) / 255, b = (n & 255) / 255;
    const mx = Math.max(r, g, b), d = mx - Math.min(r, g, b);
    if (d < 0.08) return n;
    const h = ((mx === r ? (g - b) / d : mx === g ? 2 + (b - r) / d : 4 + (r - g) / d) * 60 + 360) % 360;
    for (const k in HUE) {
      const q = Math.abs(((h - HUE[k] + 540) % 360) - 180);
      if (q <= (k === "yellow" ? 14 : 26)) return PAL[k];
    }
    return n;
  }
  let geo = null;
  /* دمج أجزاء بمجسم واحد (أقل أوامر رسم) */
  function merge(THREE, L) {
    const pos = [], nor = [], idx = [];
    L.forEach(([g, m]) => {
      const q = g.clone(), o = pos.length / 3;
      if (m) q.applyMatrix4(m);
      pos.push(...q.attributes.position.array);
      nor.push(...q.attributes.normal.array);
      const I = q.index ? q.index.array : [...Array(q.attributes.position.count).keys()];
      for (const i of I) idx.push(i + o);
    });
    const G = new THREE.BufferGeometry();
    G.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3));
    G.setAttribute("normal", new THREE.Float32BufferAttribute(nor, 3));
    G.setIndex(idx);
    return G;
  }
  function shapes(THREE) {
    if (geo) return geo;
    const mt = (x, y, z, sx, sy, sz, rx, ry, rz) => new THREE.Matrix4().compose(new THREE.Vector3(x, y, z), new THREE.Quaternion().setFromEuler(new THREE.Euler(rx || 0, ry || 0, rz || 0)), new THREE.Vector3(sx || 1, sy || 1, sz || 1));
    const cap = (r, l, a, b) => new THREE.CapsuleGeometry(r, l, a || 5, b || 12);
    const sph = (r, a, b) => new THREE.SphereGeometry(r, a || 16, b || 12);
    /* الجسم: كبسولة ناعمة أضيق شوي من تحت. الارتفاعات من الأرض */
    const pts = [];
    const B0 = 0.335, B1 = 1.2, R = 0.192, Rb = 0.17;
    for (let i = 0; i <= 12; i++) {
      const a = (i / 12) * (Math.PI / 2);
      pts.push(new THREE.Vector2(Math.max(0.0005, Math.sin(a) * Rb), B0 + Rb * 0.95 * (1 - Math.cos(a))));
    }
    pts.push(new THREE.Vector2(R * 0.955, 0.66), new THREE.Vector2(R, 0.86));
    for (let i = 0; i <= 14; i++) {
      const a = (i / 14) * (Math.PI / 2);
      pts.push(new THREE.Vector2(Math.max(0.0005, Math.cos(a) * R), B1 - R * 1.04 * (1 - Math.sin(a))));
    }
    const body = new THREE.LatheGeometry(pts, 30);
    body.applyMatrix4(mt(0, 0, 0, 1, 1, 0.92));
    /* العيون ملزوقة على الجسم. مركزها محور الجسم عشان تلف يمين ويسار */
    const EY = 0.9, EZ = 0.171;
    const eye = merge(THREE, [-1, 1].map((s) => [cap(0.03, 0.078, 5, 14), mt(0.064 * s, EY, EZ, 1, 1, 0.42, 0, 0.36 * s)]));
    const glint = merge(THREE, [-1, 1].map((s) => [sph(0.0155, 10, 8), mt(0.064 * s + 0.004, EY + 0.038, EZ + 0.0125, 1, 1.3, 0.4, 0, 0.36 * s)]));
    /* القفاز: كف وإبهام وأصابع وحافة. الأصابع لتحت (-Y) والإبهام لقدام */
    const glove = merge(THREE, [
      [sph(0.062), mt(0, -0.052, 0, 0.82, 1.02, 0.98)],
      [cap(0.024, 0.045), mt(0.004, -0.092, 0.03, 1, 1, 1, 0.12)],
      [cap(0.0255, 0.05), mt(0.006, -0.099, 0, 1, 1, 1)],
      [cap(0.0235, 0.042), mt(0.004, -0.092, -0.031, 1, 1, 1, -0.12)],
      [cap(0.0215, 0.032), mt(0, -0.052, 0.063, 1, 1, 1, -0.62)],
      [new THREE.TorusGeometry(0.041, 0.0185, 9, 20), mt(0, 0.004, 0, 1, 1, 1, Math.PI / 2)],
    ]);
    /* الحذاء: الكاحل عند الأصل، والأرض عند -ANK */
    const g = -ANK;
    const half = (r) => new THREE.SphereGeometry(r, 20, 12, 0, TAU, 0, Math.PI / 2);
    const shoeC = merge(THREE, [[half(0.082), mt(0, g + 0.034, 0.004, 0.88, 1.12, 1.08)], [half(0.07), mt(0, g + 0.034, 0.05, 0.98, 0.98, 1.1)]]);
    const shoeW = merge(THREE, [
      [half(0.074), mt(0, g + 0.033, 0.085, 1.02, 0.9, 1.04)],
      [new THREE.CylinderGeometry(0.081, 0.085, 0.036, 24), mt(0, g + 0.018, 0.042, 0.98, 1, 1.52)],
      [new THREE.TorusGeometry(0.047, 0.0205, 9, 20), mt(0, g + 0.128, -0.006, 1, 1, 1.05, Math.PI / 2 + 0.1)],
      [cap(0.009, 0.05, 3, 8), mt(0, g + 0.106, 0.05, 1, 1, 1, 0, 0, Math.PI / 2)],
    ]);
    const boxing = merge(THREE, [[sph(0.1, 18, 14), mt(0, -0.085, 0, 0.95, 1.18, 1)], [sph(0.045, 12, 10), mt(0, -0.06, 0.088)]]);
    const bcuff = merge(THREE, [[new THREE.CylinderGeometry(0.062, 0.07, 0.07, 18), mt(0, 0.012, 0)]]);
    const limb = (r, l) => {
      const q = cap(r, l, 5, 12);
      q.translate(0, -l / 2, 0);
      return q;
    };
    return (geo = { body, eye, glint, glove, shoeC, shoeW, boxing, bcuff, up: limb(0.034, UP), lo: limb(0.0325, LO), th: limb(0.037, LEG), sh: limb(0.034, LEG), mt, merge });
  }
  function build(THREE, o) {
    o = o || {};
    const S = shapes(THREE);
    const col = new THREE.Color(tone(o.col == null ? PAL.blue : o.col));
    const M = {
      body: new THREE.MeshStandardMaterial({ color: col, roughness: 0.38, metalness: 0, emissive: col.clone().multiplyScalar(0.2) }),
      white: new THREE.MeshStandardMaterial({ color: 0xf6f0ea, roughness: 0.5, emissive: 0x18140f }),
      black: new THREE.MeshStandardMaterial({ color: 0x060608, roughness: 0.18 }),
      glint: new THREE.MeshBasicMaterial({ color: 0xffffff }),
    };
    Object.values(M).forEach((m) => m.emissive && (m.userData.em = m.emissive.clone()));
    const mesh = (g, m, p) => {
      const e = new THREE.Mesh(g, m);
      e.castShadow = m !== M.glint;
      p.add(e);
      return e;
    };
    const G = (p, x, y, z) => {
      const g = new THREE.Group();
      g.position.set(x, y, z);
      p.add(g);
      return g;
    };
    const root = new THREE.Group(), rig = G(root, 0, 0, 0);
    const hips = G(rig, 0, HIP, 0);
    const legs = [-1, 1].map((s) => {
      const hip = G(hips, 0.092 * s, 0, 0);
      mesh(S.th, M.body, hip);
      const knee = G(hip, 0, -LEG, 0);
      mesh(S.sh, M.body, knee);
      const foot = G(knee, 0, -LEG, 0);
      foot.rotation.y = 0.16 * s;
      mesh(S.shoeC, M.body, foot);
      mesh(S.shoeW, M.white, foot);
      return { hip, knee, foot, s };
    });
    /* الجذع يلف ويميل من الحوض */
    const torso = G(rig, 0, HIP, 0), up = G(torso, 0, -HIP, 0);
    const bodyM = mesh(S.body, M.body, up);
    const face = G(up, 0, 0, 0);
    mesh(S.eye, M.black, face);
    mesh(S.glint, M.glint, face);
    const arms = [-1, 1].map((s) => {
      const sh = G(up, SHX * s, SHY, 0);
      mesh(S.up, M.body, sh);
      const el = G(sh, 0, -UP, 0);
      mesh(S.lo, M.body, el);
      const hand = G(el, 0, -LO - 0.012, 0);
      const gl = mesh(S.glove, M.white, hand);
      return { sh, el, hand, gl, s, x: 0.05, z: 0.3 * s, e: -0.25, k: 1 };
    });
    const c = { root, rig, hips, torso, up, face, body: bodyM, legs, arms, mats: M, a: { ph: 0, am: 0, run: 0, air: 0, sq: 0, blink: 2 + Math.random() * 3, id: Math.random() * 9 }, size: 1.2 };
    /* القفاز الأحمر الكبير (قوة) */
    if (o.boxing) {
      const r = (M.box = new THREE.MeshStandardMaterial({ color: 0xe8222c, roughness: 0.3, emissive: 0x4a0206 }));
      const b = G(arms[1].hand, 0, 0, 0);
      mesh(S.boxing, r, b);
      mesh(S.bcuff, M.white, b);
      b.visible = false;
      c.boxing = b;
    }
    if (o.gun) addGun(THREE, c, o.ring || col.getHex());
    if (o.ring != null) {
      const rr = o.rr || 0.4;
      c.ring = new THREE.Mesh(new THREE.TorusGeometry(rr, 0.03, 8, 40), new THREE.MeshBasicMaterial({ color: o.ring }));
      c.disc = new THREE.Mesh(new THREE.CircleGeometry(rr, 32), new THREE.MeshBasicMaterial({ color: o.ring, transparent: true, opacity: 0.18, depthWrite: false }));
      c.ring.rotation.x = c.disc.rotation.x = -Math.PI / 2;
      c.ring.position.y = 0.014;
      c.disc.position.y = 0.01;
      root.add(c.ring, c.disc);
    }
    return c;
  }
  function addGun(THREE, c, col) {
    const g = new THREE.Group();
    g.position.set(...GUN);
    c.up.add(g);
    const dk = new THREE.MeshStandardMaterial({ color: 0x23242e, roughness: 0.4, metalness: 0.35 }),
      gw = new THREE.MeshBasicMaterial({ color: col, toneMapped: false });
    const add = (ge, m, x, y, z, rx) => {
      const e = new THREE.Mesh(ge, m);
      e.position.set(x, y, z);
      e.rotation.x = rx || 0;
      e.castShadow = m === dk;
      g.add(e);
      return e;
    };
    add(new THREE.BoxGeometry(0.085, 0.095, 0.2), dk, 0, 0.01, 0);
    add(new THREE.BoxGeometry(0.05, 0.1, 0.05), dk, 0, -0.065, -0.04, 0.3);
    add(new THREE.CylinderGeometry(0.03, 0.036, 0.16, 12), dk, 0, 0.012, 0.17, Math.PI / 2);
    add(new THREE.CylinderGeometry(0.035, 0.035, 0.04, 12), gw, 0, 0.012, 0.25, Math.PI / 2);
    add(new THREE.TorusGeometry(0.05, 0.01, 6, 16), gw, 0, 0.012, 0.055);
    c.gun = g;
    c.muzzle = new THREE.Object3D();
    c.muzzle.position.z = 0.28;
    g.add(c.muzzle);
    c.flash = new THREE.Mesh(new THREE.SphereGeometry(0.11, 10, 8), new THREE.MeshBasicMaterial({ color: col, transparent: true, opacity: 0 }));
    c.flash.position.z = 0.29;
    g.add(c.flash);
  }
  /* خطوة فعلية: القدم ثابتة على الأرض وقت الارتكاز وترتفع وقت النقلة، والركبة تنثني حسب مكانها */
  function leg(L, h, p, st, stride, lift) {
    p -= Math.floor(p);
    let z, y = 0, toe = 0;
    if (p < st) z = stride * (0.5 - p / st);
    else {
      const u = (p - st) / (1 - st), e = u * u * (3 - 2 * u);
      z = stride * (e - 0.5);
      y = lift * Math.sin(Math.PI * u);
      toe = Math.sin(TAU * u) * 0.5 * Math.min(1, lift * 12);
    }
    const dn = Math.max(0.03, h - ANK - y), D = Math.min(LEG * 2 - 0.001, Math.hypot(z, dn));
    const th = Math.atan2(z, dn) + Math.acos(Math.min(1, D / (2 * LEG)));
    const kn = Math.PI - Math.acos(Math.max(-1, Math.min(1, 1 - (D * D) / (2 * LEG * LEG))));
    return [-th, kn, th - kn + toe];
  }
  let V = null;
  /* s: {v سرعة بوحدة الشخصية/ث، back، turn، air، vy، punch 0..1، hit 0..1، win، aim، carry، yaw (لف الجذع عن الساقين)، look} */
  function drive(THREE, c, s, dt) {
    const a = c.a;
    V = V || { d: new THREE.Vector3(), n: new THREE.Vector3(0, -1, 0), q: new THREE.Quaternion() };
    a.t = (a.t || 0) + dt;
    const t = a.t + a.id, K = (r) => 1 - Math.exp(-dt * r);
    const v = s.v || 0;
    a.am += ((s.air ? 0 : Math.max(Math.min(1, v / 0.35), s.turn ? 0.4 : 0)) - a.am) * K(16);
    a.run += (Math.max(0, Math.min(1, (v - 0.9) / 0.9)) - a.run) * K(10);
    /* الركض: ارتكاز أقصر وخطوة أوسع وفترة طيران */
    const st = 0.56 - 0.2 * a.run, stride = 0.2 + 0.17 * Math.min(1, v / 1.7), lift = 0.055 + 0.05 * a.run;
    a.ph += ((dt * st * Math.max(v, s.turn ? 0.35 : 0)) / stride) * (s.back ? -1 : 1);
    const ph = a.ph, am = a.am;
    /* هبوط: ثني ركب وارتداد خفيف */
    if (a.air && !s.air) a.sq = 1;
    a.air = s.air;
    a.sq *= Math.exp(-dt * 9);
    const cel = s.win ? 1 : 0;
    const br = Math.sin(t * 2.3) * (1 - am);
    const bob = (Math.cos(ph * TAU * 2) * (0.01 + 0.012 * a.run) - 0.012) * am - a.sq * 0.05 - 0.006;
    const h = HIP + bob;
    c.hips.position.y = h;
    c.legs.forEach((L, i) => {
      let r;
      if (s.air) r = i ? [-0.95, 1.45, 0.05] : [-0.25, 1.05, 0.35];
      else r = leg(L, h, ph + i * 0.5, st, stride * am, lift * am);
      const k = s.air || (a.lb = (a.lb || 0) * Math.exp(-dt * 6)) > 0.05 ? K(20) : 1;
      if (s.air) a.lb = 1;
      L.hip.rotation.x += (r[0] - L.hip.rotation.x) * k;
      L.knee.rotation.x += (r[1] - L.knee.rotation.x) * k;
      L.foot.rotation.x += (r[2] - L.foot.rotation.x) * k;
    });
    /* الجذع */
    const T = c.torso, pk = s.punch || 0, ht = s.hit || 0;
    T.position.y = h;
    const lean = s.air ? (s.vy > 0 ? 0.14 : -0.04) : (0.05 + 0.13 * a.run) * am * (s.back ? -1 : 1);
    a.lx = (a.lx || 0) + (lean + pk * 0.22 - ht * 0.3 - a.lx || 0) * K(14);
    if (a.lx !== a.lx) a.lx = 0;
    const sway = Math.sin(ph * TAU) * am;
    T.rotation.set(a.lx, (s.yaw || 0) + sway * -0.1 * (s.aim ? 0 : 1) + pk * 0.55, sway * 0.045 + Math.sin(t * 1.15) * 0.02 * (1 - am) + (cel ? Math.sin(t * 9) * 0.1 : 0));
    const sy = 1 + br * 0.012 - a.sq * 0.05 + (s.air ? Math.max(-0.04, Math.min(0.055, (s.vy || 0) * 0.014)) : 0);
    T.scale.set(2 - sy > 1 ? 1 + (1 - sy) * 0.5 : 1 - (sy - 1) * 0.5, sy, 1 + (1 - sy) * 0.5);
    /* النظرة والرمش */
    a.blink -= dt;
    if (a.blink < -0.13) a.blink = 1.8 + Math.random() * 3.4;
    const bl = a.blink < 0 ? 0.12 : ht > 0.1 ? 0.45 : 1;
    c.face.scale.y += (bl - c.face.scale.y) * K(40);
    c.face.position.y = 0.9 * (1 - c.face.scale.y);
    const lk = s.look == null ? Math.sin(t * 0.7) * Math.sin(t * 0.31) * 0.5 * (1 - am) * (s.aim ? 0 : 1) : s.look;
    c.face.rotation.y += (lk - c.face.rotation.y) * K(7);
    /* الذراعين */
    c.arms.forEach((A, i) => {
      const w = Math.sin(ph * TAU + (i ? Math.PI : 0) + Math.PI);
      if (s.aim && c.gun && !cel) {
        /* اليدين على المسدس: الذراع تتجه لنقطة المسك */
        V.d.set(GUN[0] + A.s * 0.052 - A.s * SHX, GUN[1] - 0.05 - SHY, c.gun.position.z - 0.03 + (i ? -0.03 : 0.06));
        const l = V.d.length();
        A.sh.quaternion.setFromUnitVectors(V.n, V.d.divideScalar(l));
        A.sh.scale.y = Math.max(0.8, l / (UP + LO + 0.06));
        A.el.rotation.x = 0;
        A.x = A.sh.rotation.x;
        return;
      }
      let x = 0.04 + w * (0.55 + 0.45 * a.run) * am, z = 0.3 + br * 0.03, e = -0.28 - (0.35 + 0.85 * a.run) * am, k = 1, r = 16;
      if (s.air) (x = i ? -0.5 : -0.2), (z = s.vy > 0 ? 1.25 : 2.0 + Math.sin(t * 22) * 0.14), (e = -0.35), (r = 20);
      if (ht > 0.02) (x = -0.5), (z = 1.7), (e = -0.3);
      if (cel) (x = Math.sin(t * 9 + i) * 0.2), (z = 2.65 + Math.sin(t * 9 + i * 2) * 0.2), (e = -0.15);
      if (s.carry) (x = -1.15), (z = 0.05), (e = -0.35);
      if (pk > 0 && i) (x = -1.45), (z = -0.12), (e = -0.02 - (1 - pk) * 1.2), (k = 1 + pk * 0.75), (r = 60);
      else if (pk > 0) (x = 0.35), (e = -1.3);
      else if (s.gl && i) (x = -0.75), (e = -1.25), (z = 0.35);
      A.x += (x - A.x) * K(r);
      A.z += (z * A.s - A.z) * K(r);
      A.e += (e - A.e) * K(r);
      A.k += (k - A.k) * K(r);
      A.sh.rotation.set(A.x, 0, A.z, "ZXY");
      A.sh.scale.y = A.k;
      A.el.rotation.x = A.e;
      A.hand.scale.set(1 + (A.k - 1) * 0.5, 1 / A.k + (A.k - 1) * 0.5, 1 + (A.k - 1) * 0.5);
    });
    if (c.boxing) {
      c.boxing.visible = !!s.gl;
      c.arms[1].gl.visible = !s.gl;
    }
  }
  /* نسخة الحشد (InstancedMesh): نفس الأجزاء بألوان رؤوس، بمقاس K، على هيكل ستة أجزاء */
  function crowd(THREE, col, K) {
    const S = shapes(THREE), mt = S.mt;
    const paint = (L) => {
      const pos = [], nor = [], cl = [], c = new THREE.Color();
      L.forEach(([g, hex, m]) => {
        const q = g.index ? g.toNonIndexed() : g.clone();
        if (m) q.applyMatrix4(m);
        pos.push(...q.attributes.position.array);
        nor.push(...q.attributes.normal.array);
        c.setHex(hex);
        for (let i = 0; i < q.attributes.position.count; i++) cl.push(c.r, c.g, c.b);
      });
      const G = new THREE.BufferGeometry();
      G.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3));
      G.setAttribute("normal", new THREE.Float32BufferAttribute(nor, 3));
      G.setAttribute("color", new THREE.Float32BufferAttribute(cl, 3));
      return G;
    };
    const W = 0xf6f0ea, B = 0x060608, at = (y) => mt(0, -y * K, 0, K, K, K), AN = HIP - 2 * LEG;
    const hd = 0.9;
    return {
      hip: HIP * K, shy: (SHY - HIP) * K, shx: SHX * K, lx: 0.092 * K, hy: (hd - HIP) * K,
      torso: paint([[S.body, col, at(HIP)]]),
      head: paint([[S.eye, B, at(hd)], [S.glint, 0xffffff, at(hd)]]),
      arm: (s) => paint([[S.up, col, mt(0, 0, 0, K, K, K)], [S.lo, col, mt(0, -UP * K, 0, K, K, K, -0.22)], [S.glove, W, mt(0, (-UP - LO - 0.008) * K, 0.03 * K, K, K, K, -0.22)]]),
      leg: (s) => paint([[S.th, col, mt(0, 0, 0, K, K, K)], [S.sh, col, mt(0, -LEG * K, 0, K, K, K)], [S.shoeC, col, mt(0, (-HIP + ANK) * K, 0, K, K, K, 0, 0.16 * s)], [S.shoeW, W, mt(0, (-HIP + ANK) * K, 0, K, K, K, 0, 0.16 * s)]]),
    };
  }
  window.TFM_CHAR = { build, drive, crowd, tone, PAL, HIP, GUN, size: 1.2 };
})();
