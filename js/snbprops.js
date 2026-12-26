/* معركة القناصين — أشياء السوق تتفاعل: فخار ينكسر، صناديق تهتز ويطير منها خشب، فواكه تنفجر،
   فوانيس تتأرجح وتنطفي، جدران تتقشر ويبقى أثر الطلقة، نخل يهتز، وحمام يطير من الصوت.
   كلها رسم بس: ما توقف طلقة ولا لاعب، فالحسم ما يتغير. */
(function () {
  "use strict";
  const TAU = Math.PI * 2;
  window.SNB_PROPS = function (THREE, K, W) {
    const { scene, mob, S, rng } = W,
      V = (x, y, z) => new THREE.Vector3(x, y, z),
      O = new THREE.Object3D(),
      rnd = (a) => (Math.random() - 0.5) * 2 * a,
      hide = new THREE.Matrix4().makeScale(0, 0, 0);
    let now = 0;
    const inst = (g, m, n, sh) => {
      const e = new THREE.InstancedMesh(g, m, n);
      e.castShadow = e.receiveShadow = sh !== 0;
      e.frustumCulled = false;
      for (let i = 0; i < n; i++) e.setMatrixAt(i, hide);
      scene.add(e);
      return e;
    };
    /* ---- قطع تتطاير ---- */
    const DN = mob ? 50 : 110,
      db = inst(new THREE.TetrahedronGeometry(1, 0), new THREE.MeshStandardMaterial({ roughness: 0.85 }), DN),
      D = Array.from({ length: DN }, () => null),
      col = new THREE.Color();
    for (let i = 0; i < DN; i++) db.setColorAt(i, col);
    let di = 0;
    function chip(p, v, c, s, l) {
      di = (di + 1) % DN;
      D[di] = { p: p.clone(), v, s, l, t: 0, r: V(rnd(3), rnd(3), rnd(3)), w: V(rnd(12), rnd(12), rnd(12)), st: Array.isArray(s) ? s : [s, s * 0.6, s] };
      db.setColorAt(di, col.set(c));
      db.instanceColor.needsUpdate = true;
    }
    const burst = (p, n, cs, s, sp, nr) => {
      for (let i = 0; i < (mob ? n * 0.6 : n); i++) chip(p, V(rnd(sp) + (nr ? nr.x * sp : 0), 1 + Math.random() * sp + (nr ? nr.y * sp * 0.5 : 0), rnd(sp) + (nr ? nr.z * sp : 0)), cs[(Math.random() * cs.length) | 0], typeof s === "number" ? s * (0.5 + Math.random()) : s, 1.6 + Math.random());
    };
    /* ---- أثر الطلقة ---- */
    const HN = mob ? 20 : 44,
      hT = W.ctex(64, 64, (c) => {
        const g = c.createRadialGradient(32, 32, 2, 32, 32, 30);
        g.addColorStop(0, "rgba(14,9,8,1)");
        g.addColorStop(0.22, "rgba(24,16,13,.95)");
        g.addColorStop(0.3, "rgba(200,178,150,.5)");
        g.addColorStop(0.5, "rgba(190,165,135,.14)");
        g.addColorStop(1, "rgba(225,200,170,0)");
        c.fillStyle = g;
        c.fillRect(0, 0, 64, 64);
        c.strokeStyle = "rgba(30,20,16,.6)";
        for (let i = 0; i < 7; i++) {
          const a = i * 0.93;
          c.beginPath();
          c.moveTo(32 + Math.cos(a) * 8, 32 + Math.sin(a) * 8);
          c.lineTo(32 + Math.cos(a + 0.2) * (15 + (i % 3) * 5), 32 + Math.sin(a + 0.2) * (15 + (i % 3) * 5));
          c.stroke();
        }
      }),
      holes = inst(new THREE.PlaneGeometry(0.42, 0.42), new THREE.MeshBasicMaterial({ map: hT, transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -3 }), HN, 0);
    let hi = 0;
    const hole = (p, n) => {
      O.position.copy(p).addScaledVector(n, 0.012);
      O.lookAt(V(p.x + n.x, p.y + n.y, p.z + n.z));
      O.rotateZ(Math.random() * TAU);
      O.scale.setScalar(0.8 + Math.random() * 0.5);
      O.updateMatrix();
      holes.setMatrixAt((hi = (hi + 1) % HN), O.matrix);
      holes.instanceMatrix.needsUpdate = true;
      O.scale.setScalar(1);
    };
    /* ---- الفخار ---- */
    const potG = new THREE.LatheGeometry([[0.001, 0], [0.13, 0], [0.24, 0.14], [0.27, 0.29], [0.2, 0.45], [0.11, 0.53], [0.115, 0.57], [0.16, 0.62], [0.135, 0.62], [0.09, 0.55], [0.09, 0.5]].map(([x, y]) => new THREE.Vector2(x, y)), 18),
      potT = W.ctex(128, 128, (c) => {
        c.fillStyle = "#fff";
        c.fillRect(0, 0, 128, 128);
        for (let i = 0; i < 90; i++) (c.fillStyle = `rgba(60,20,5,${Math.random() * 0.16})`), c.fillRect(0, Math.random() * 128, 128, 1 + Math.random() * 2);
        c.strokeStyle = "#3b1c12";
        c.lineWidth = 3;
        [52, 74].forEach((y) => (c.beginPath(), c.moveTo(0, y), c.lineTo(128, y), c.stroke()));
        c.fillStyle = "#f6e3bd";
        for (let i = 0; i < 8; i++) (c.beginPath(), c.moveTo(i * 16, 72), c.lineTo(i * 16 + 8, 55), c.lineTo(i * 16 + 16, 72), c.fill());
      }),
      PC = [0xb5552f, 0xc97a45, 0x8a3e28, 0x3f7f86, 0xd9a868],
      R = rng(71),
      pots = [];
    const pot = (x, y, z, s) => pots.push({ x, y, z, s: s || 1, c: PC[(R() * PC.length) | 0], off: 0, w: 0, r: R() * TAU });
    S.B.forEach((b) => {
      const X = (b.x0 + b.x1) / 2, Z = (b.z0 + b.z1) / 2;
      if (b.k.startsWith("house")) {
        /* مجموعة عند باب كل بيت من جهة النافورة */
        const sx = X < 0 ? b.x1 + 0.34 : b.x0 - 0.34, sz = Z < 0 ? b.z1 + 0.34 : b.z0 - 0.34;
        pot(sx, 0, Z + 1.3, 1.15);
        pot(sx + 0.04, 0, Z + 0.68, 0.8);
        pot(X - 1.4, 0, sz, 1);
        pot(X - 0.82, 0, sz, 0.72);
      } else if (b.k === "wall") {
        const lx = b.x1 - b.x0 > b.z1 - b.z0;
        [-0.36, 0.1, 0.38].forEach((u, i) => b.h < 1.5 && pot(X + (lx ? u * (b.x1 - b.x0) : 0), b.h + 0.06, Z + (lx ? 0 : u * (b.z1 - b.z0)), 0.8 + (i % 2) * 0.2));
      } else if (b.k === "stall") {
        const lx = b.x1 - b.x0 > b.z1 - b.z0;
        [-1, 1].forEach((s) => pot(X + (lx ? s * 2.5 : 0), 0, Z + (lx ? 0 : s * 2.5), 1.05));
      }
    });
    const potI = inst(potG, new THREE.MeshStandardMaterial({ map: potT, roughness: 0.55, side: THREE.DoubleSide }), pots.length);
    pots.forEach((q, i) => potI.setColorAt(i, col.set(q.c)));
    const drawPot = (q, i, k) => {
      O.position.set(q.x, q.y, q.z);
      O.rotation.set(Math.sin(now * 17) * q.w * 0.3, q.r, Math.cos(now * 15) * q.w * 0.3);
      O.scale.setScalar(q.s * k);
      O.updateMatrix();
      potI.setMatrixAt(i, O.matrix);
      potI.instanceMatrix.needsUpdate = true;
      O.scale.setScalar(1);
    };
    pots.forEach((q, i) => drawPot(q, i, 1));
    const smash = (i, dx, dz) => {
      const q = pots[i], p = V(q.x, q.y + 0.28 * q.s, q.z);
      q.off = now + 14;
      potI.setMatrixAt(i, hide);
      potI.instanceMatrix.needsUpdate = true;
      burst(p, 13, [q.c, q.c, 0xe8c89a], 0.11 * q.s, 2, V(dx * 0.7, 0.4, dz * 0.7));
      for (let k = 0; k < 4; k++) K.cloud(p.x + rnd(0.15), p.y, p.z + rnd(0.15), rnd(0.6), 0.4, rnd(0.6), 0.35, 0.8, { a: 0.4 });
    };
    /* ---- الفوانيس ---- */
    const lamps = W.lamps;
    /* ---- الحمام ---- */
    const bG = new THREE.SphereGeometry(0.1, 10, 8).scale(0.8, 0.8, 1.5), hG = new THREE.SphereGeometry(0.052, 8, 6).translate(0, 0.12, 0.14), wG = new THREE.BufferGeometry();
    wG.setAttribute("position", new THREE.Float32BufferAttribute([0, 0, 0.11, 0.3, 0, 0.03, 0, 0, -0.1, 0.3, 0, 0.03, 0.26, 0, -0.11, 0, 0, -0.1], 3));
    wG.computeVertexNormals();
    const BN = mob ? 7 : 13,
      bM = new THREE.MeshStandardMaterial({ roughness: 0.6 }),
      bB = inst(bG, bM, BN),
      bH = inst(hG, new THREE.MeshStandardMaterial({ color: 0x4d6a72, roughness: 0.4 }), BN),
      bW = inst(wG, new THREE.MeshStandardMaterial({ color: 0xa9b2c2, roughness: 0.7, side: THREE.DoubleSide }), BN * 2);
    const spots = [[2.9, 3.4], [-3.3, 2.7], [-2.6, -3.5], [7.4, 1.2], [-7.6, -2.4]];
    const birds = Array.from({ length: BN }, (_, i) => {
      const s = spots[i % spots.length];
      bB.setColorAt(i, col.set([0xc9d0dc, 0x8f9bb0, 0xf2f0ec][i % 3]));
      return { hx: s[0] + (R() - 0.5) * 1.6, hz: s[1] + (R() - 0.5) * 1.6, a: R() * TAU, t: -1, ph: R() * 9, dir: 0 };
    });
    const M2 = new THREE.Matrix4(), M3 = new THREE.Matrix4();
    function scare(x, z, r) {
      birds.forEach((b) => {
        if (b.t < 0 && Math.hypot(b.hx - x, b.hz - z) < r) (b.t = -Math.random() * 0.25 + 0.001), (b.t = Math.max(0, b.t)), (b.dir = Math.atan2(b.hx - x, b.hz - z) + rnd(0.7));
      });
    }
    function flock(dt) {
      birds.forEach((b, i) => {
        let x = b.hx, y = 0.13, z = b.hz, a = b.a, wing = 1.45, tilt = 0;
        if (b.t >= 0) {
          b.t += dt;
          const T = 11, u = b.t;
          if (u > T) (b.t = -1), (b.a = Math.random() * TAU);
          else {
            /* يطلع بسرعة، يلف فوق السوق، ثم يرجع مكانه */
            const k = Math.min(1, u / 2.4), bk = Math.max(0, Math.min(1, (u - T + 3) / 3)), e = k * k * (3 - 2 * k) * (1 - bk * bk * (3 - 2 * bk));
            const th = b.dir + u * 0.55;
            x = b.hx + Math.sin(th) * 9 * e;
            z = b.hz + Math.cos(th) * 9 * e;
            y = 0.13 + 6.5 * e + Math.sin(u * 2 + b.ph) * 0.3 * e;
            a = u < 0.05 ? b.dir : Math.atan2(x - b.px, z - b.pz);
            wing = Math.sin(u * 26 + b.ph) * 0.95;
            tilt = u < 1.5 ? -0.5 : 0;
          }
        } else {
          /* تنقير ومشي خفيف */
          const q = Math.sin(now * 1.3 + b.ph);
          b.hx += q > 0.7 ? Math.sin(b.a) * dt * 0.25 : 0;
          b.hz += q > 0.7 ? Math.cos(b.a) * dt * 0.25 : 0;
          if (q > 0.995) b.a += rnd(0.5);
          tilt = q < -0.55 ? 0.55 + Math.sin(now * 13 + b.ph) * 0.25 : 0;
        }
        b.px = x;
        b.pz = z;
        O.position.set(x, y, z);
        O.rotation.set(tilt, a, 0, "YXZ");
        O.updateMatrix();
        bB.setMatrixAt(i, O.matrix);
        bH.setMatrixAt(i, O.matrix);
        for (let s = 0; s < 2; s++) {
          M2.makeRotationZ((s ? -1 : 1) * wing);
          if (s) M2.multiply(M3.makeScale(-1, 1, 1));
          M2.setPosition((s ? -1 : 1) * 0.06, 0.05, 0);
          bW.setMatrixAt(i * 2 + s, M3.multiplyMatrices(O.matrix, M2));
        }
      });
      O.rotation.set(0, 0, 0, "XYZ");
      bB.instanceMatrix.needsUpdate = bH.instanceMatrix.needsUpdate = bW.instanceMatrix.needsUpdate = true;
    }
    /* ---- الاصطدام ---- */
    const near = (o, d, L, x, y, z, r) => {
      const u = (x - o.x) * d.x + (y - o.y) * d.y + (z - o.z) * d.z;
      return u > 0 && u < L && Math.hypot(o.x + d.x * u - x, o.y + d.y * u - y, o.z + d.z * u - z) < r;
    };
    function shot(o3, e3) {
      const o = V(...o3), e = V(...e3), d = e.clone().sub(o), L = d.length();
      if (L < 0.01) return;
      d.multiplyScalar(1 / L);
      scare(o.x, o.z, 13);
      scare(e.x, e.z, 7);
      pots.forEach((q, i) => {
        if (q.off) return;
        if (near(o, d, L + 0.25, q.x, q.y + 0.3 * q.s, q.z, 0.3 * q.s)) smash(i, d.x, d.z);
        else if (Math.hypot(q.x - e.x, q.y + 0.3 - e.y, q.z - e.z) < 1.1) q.w = 1;
      });
      lamps.forEach((l) => {
        const q = l.p;
        if (near(o, d, L + 0.2, q.x, q.y, q.z, 0.26)) {
          l.off = now + 12;
          l.v += 9;
          for (let i = 0; i < 12; i++) K.spark(q.x, q.y, q.z, rnd(2.4), Math.random() * 2, rnd(2.4), 0.5, 1, 0.7, 0.25);
          burst(q, 6, [0xffd98a, 0x2f2b38], 0.05, 1.6);
        } else if (Math.hypot(q.x - e.x, q.y - e.y, q.z - e.z) < 1.6) l.v += 3;
      });
      /* وش انضرب؟ */
      const n = V(-d.x, 0, -d.z);
      let b = null, bd = 0.09;
      S.B.forEach((q) => {
        const dx = Math.max(q.x0 - e.x, e.x - q.x1, 0), dy = Math.max(e.y - q.h, 0), dz = Math.max(q.z0 - e.z, e.z - q.z1, 0), k = Math.hypot(dx, dy, dz);
        if (k < bd) (bd = k), (b = q);
      });
      const ground = e.y < 0.06, edge = !b && !ground && (Math.abs(e.x) > S.C.H - 0.2 || Math.abs(e.z) > S.C.H - 0.2);
      if (!b && !ground && !edge) return;
      if (ground) n.set(0, 1, 0);
      else if (edge) Math.abs(e.x) > Math.abs(e.z) ? n.set(-Math.sign(e.x), 0, 0) : n.set(0, 0, -Math.sign(e.z));
      else {
        const f = [[Math.abs(e.x - b.x0), -1, 0, 0], [Math.abs(e.x - b.x1), 1, 0, 0], [Math.abs(e.z - b.z0), 0, 0, -1], [Math.abs(e.z - b.z1), 0, 0, 1], [Math.abs(e.y - b.h), 0, 1, 0]].sort((x, y) => x[0] - y[0])[0];
        n.set(f[1], f[2], f[3]);
      }
      const k = b ? b.k : "ground", P = W.parts.get(b);
      const puff = (c) => {
        for (let i = 0; i < 4; i++) K.cloud(e.x, e.y, e.z, n.x * 1.6 + rnd(0.5), n.y * 1.2 + 0.4, n.z * 1.6 + rnd(0.5), 0.3, 0.9, { a: 0.5, b: c || 1.1 });
      };
      if (k === "crate") {
        hole(e, n);
        burst(e, 9, [0xb5793f, 0x7a4a22, 0xd7a062], [0.09, 0.02, 0.025], 2.2, n);
        puff(0.9);
        if (P) (P.k = 1), (P.d = d.clone());
      } else if (k === "stall") {
        const f = P && P.fruit.filter((x) => x.m.visible).sort((x, y) => x.m.position.distanceTo(e) - y.m.position.distanceTo(e))[0];
        if (f && f.m.position.distanceTo(e) < 1.1) {
          f.m.visible = false;
          f.off = now + 10;
          const c = f.m.material.color.getHex();
          burst(f.m.position, 10, [c, c, 0xfff0b0], 0.05, 1.9);
        }
        burst(e, 5, [0xa0683a, 0x6b3f1e], [0.07, 0.02, 0.02], 1.8, n);
        hole(e, n);
        if (P) P.k = 1;
      } else if (k === "fountain" || k === "spout") {
        if (n.y > 0.5 && k === "fountain") {
          for (let i = 0; i < 18; i++) K.spark(e.x, e.y + 0.05, e.z, rnd(1.1), 2 + Math.random() * 2.4, rnd(1.1), 0.6, 0.55, 0.85, 1);
          W.ripple(e.x, e.z);
        } else hole(e, n), burst(e, 6, [0xd8cabb, 0xa59a8e], 0.05, 1.8, n), puff();
      } else if (k === "palm") {
        if (P) P.k = 1;
        burst(e, 6, [0x8a6238, 0x5f4022], [0.06, 0.02, 0.02], 1.6, n);
        burst(V(P ? P.x : e.x, 4.7, P ? P.z : e.z), 6, [0x7a3a12, 0x4f8f3a], 0.06, 1.1);
      } else {
        hole(e, n);
        burst(e, ground ? 5 : 8, ground ? [0x9b8a78, 0x7b6c5e] : [0xe6cfa8, 0xc79a6a, 0xf4e6cc], 0.055, 2, n);
        puff();
      }
    }
    function step(dt, t, P) {
      now = t;
      for (let i = 0; i < DN; i++) {
        const q = D[i];
        if (!q) continue;
        q.t += dt;
        if (q.t > q.l) {
          D[i] = null;
          db.setMatrixAt(i, hide);
          continue;
        }
        q.v.y -= 11 * dt;
        q.p.addScaledVector(q.v, dt);
        if (q.p.y < 0.03 && q.v.y < 0) (q.p.y = 0.03), (q.v.y *= -0.32), (q.v.x *= 0.55), (q.v.z *= 0.55), q.w.multiplyScalar(0.4);
        q.r.addScaledVector(q.w, dt);
        O.position.copy(q.p);
        O.rotation.set(q.r.x, q.r.y, q.r.z);
        const k = Math.min(1, (q.l - q.t) * 4);
        O.scale.set(q.st[0] * k, q.st[1] * k, q.st[2] * k);
        O.updateMatrix();
        db.setMatrixAt(i, O.matrix);
      }
      O.scale.setScalar(1);
      db.instanceMatrix.needsUpdate = true;
      pots.forEach((q, i) => {
        if (q.off) {
          /* يرجع الفخار بعد فترة لو ما فيه أحد قربه */
          if (t > q.off && !P.some((p) => Math.hypot(p.x - q.x, p.z - q.z) < 1.2)) (q.off = 0), (q.w = 0), (q.g = 0);
          return;
        }
        if (q.g != null && q.g < 1) return (q.g = Math.min(1, q.g + dt * 4)), drawPot(q, i, q.g);
        const h = P.find((p) => !p.dead && Math.abs(p.y - q.y) < 0.7 && Math.hypot(p.x - q.x, p.z - q.z) < 0.33 + 0.2 * q.s);
        if (h) return smash(i, h.vx * 0.25, h.vz * 0.25);
        if (q.w > 0.01) (q.w *= Math.exp(-dt * 3)), drawPot(q, i, 1);
      });
      lamps.forEach((l, i) => {
        l.v += (-l.a * 34 - l.v * 1.5) * dt + Math.sin(t * 1.1 + i) * dt * 0.5;
        l.a += l.v * dt;
        l.a = Math.max(-0.9, Math.min(0.9, l.a));
        l.g.rotation.z = l.a;
        if (l.off && t > l.off) l.off = 0;
        l.m.visible = !l.off || (l.off - t < 0.5 && Math.sin(t * 40) > 0);
      });
      W.parts.forEach((q) => {
        if (q.k > 0.002) q.k *= Math.exp(-dt * 4.5);
        q.up && q.up(t, q.k || 0, dt);
        q.fruit && q.fruit.forEach((f) => f.off && t > f.off && ((f.off = 0), (f.m.visible = true)));
      });
      P.forEach((p) => Math.hypot(p.vx, p.vz) > 0.5 && scare(p.x, p.z, 2.3));
      flock(dt);
    }
    return { shot, step, pots, birds, lamps };
  };
})();
