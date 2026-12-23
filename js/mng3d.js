/* =====================================================================
   التجمّع — المشهد ثلاثي الأبعاد: ساحة دائرية كحلية بخطوط ذهبية وتاج في الوسط،
   وعشر غرف بأبواب مضيئة وأرقام واضحة. رسم وبس، بدون أي حكم.
   ===================================================================== */
(function () {
  "use strict";
  const TAU = Math.PI * 2;
  function create(THREE, canvas, SIM) {
    const C = SIM.C,
      R = C.R,
      D = C.D,
      W = C.W,
      DW = C.DW;
    const mob = matchMedia("(pointer:coarse)").matches || Math.min(screen.width, screen.height) < 700;
    const RM = matchMedia("(prefers-reduced-motion: reduce)").matches;
    const renderer = new THREE.WebGLRenderer({ canvas, antialias: false, powerPreference: "high-performance" });
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, mob ? 1.5 : 1.75));
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.1;
    renderer.shadowMap.enabled = true;
    renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    const scene = new THREE.Scene();
    scene.background = new THREE.Color(0x0b0a14);
    const camera = new THREE.PerspectiveCamera(32, 1, 0.1, 140);
    scene.add(new THREE.HemisphereLight(0xcfd6ff, 0x5a3418, 0.95));
    const sun = new THREE.DirectionalLight(0xfff0dc, 2.4);
    sun.position.set(-6, 16, 8);
    sun.castShadow = true;
    sun.shadow.mapSize.set(mob ? 1024 : 2048, mob ? 1024 : 2048);
    Object.assign(sun.shadow.camera, { left: -11, right: 11, top: 11, bottom: -11, near: 4, far: 36 });
    sun.shadow.bias = -0.0006;
    sun.shadow.normalBias = 0.03;
    scene.add(sun);
    const K = window.TFM_CINE(THREE, { renderer, scene, camera, mob, RM, sun, exposure: 1.0 });
    const std = (color, o) => new THREE.MeshStandardMaterial(Object.assign({ color, roughness: 0.6 }, o || {}));
    const glow = (color) => new THREE.MeshBasicMaterial({ color, toneMapped: false });
    const add = (g, m, x, y, z, p) => {
      const e = new THREE.Mesh(g, m);
      e.position.set(x, y, z);
      e.receiveShadow = true;
      (p || scene).add(e);
      return e;
    };
    const tex = (w, h, draw) => {
      const c = document.createElement("canvas");
      c.width = w;
      c.height = h;
      draw(c.getContext("2d"), w, h);
      const t = new THREE.CanvasTexture(c);
      t.colorSpace = THREE.SRGBColorSpace;
      t.anisotropy = 8;
      return t;
    };
    const gold = std(0xc98f3c, { metalness: 0.9, roughness: 0.34 }),
      wallM = std(0x262338, { roughness: 0.8 }),
      lamp = glow(0xffa928);

    /* ---- الأرضية ---- */
    const floorT = tex(1024, 1024, (x, S) => {
      const m = S / 2,
        k = m / R;
      x.fillStyle = "#232231";
      x.fillRect(0, 0, S, S);
      x.strokeStyle = "rgba(0,0,0,.45)";
      x.lineWidth = 3;
      for (let r = 1; r < R; r += 1.2) {
        x.beginPath();
        x.arc(m, m, r * k, 0, TAU);
        x.stroke();
        const n = Math.round(r * 4) + 4;
        for (let i = 0; i < n; i++) {
          const a = (i / n) * TAU + r;
          x.beginPath();
          x.moveTo(m + Math.cos(a) * r * k, m + Math.sin(a) * r * k);
          x.lineTo(m + Math.cos(a) * (r + 1.2) * k, m + Math.sin(a) * (r + 1.2) * k);
          x.stroke();
        }
      }
      [[R - 0.45, 12], [2.3, 9]].forEach(([r, w]) => {
        x.beginPath();
        x.arc(m, m, r * k, 0, TAU);
        x.lineWidth = w;
        x.strokeStyle = "#e9a93a";
        x.shadowColor = "#ff9d1e";
        x.shadowBlur = 22;
        x.stroke();
        x.shadowBlur = 0;
      });
    });
    const floor = add(new THREE.CircleGeometry(R, 72), std(0xffffff, { map: floorT, roughness: 0.42, metalness: 0.15 }), 0, 0, 0);
    floor.rotation.x = -Math.PI / 2;
    /* قرص الوسط بالتاج: يدور وقت «الدوران» */
    const crownT = tex(256, 256, (x) => {
      x.translate(128, 128);
      x.fillStyle = "#ffc94a";
      x.beginPath();
      [[-72, 44], [-82, -30], [-40, 8], [0, -60], [40, 8], [82, -30], [72, 44]].forEach((p) => x.lineTo(...p));
      x.fill();
      x.fillRect(-72, 54, 144, 16);
      x.strokeStyle = "#ffc94a";
      x.lineWidth = 7;
      x.setLineDash([26, 18]);
      x.beginPath();
      x.arc(0, 0, 119, 0, TAU);
      x.stroke();
    });
    const disc = add(new THREE.CircleGeometry(2, 48), new THREE.MeshBasicMaterial({ map: crownT, transparent: true, depthWrite: false, toneMapped: false }), 0, 0.012, 0);
    disc.rotation.x = -Math.PI / 2;
    const outer = add(new THREE.RingGeometry(R, R + D + 2.5, 72), std(0x100e1a, { roughness: 0.9 }), 0, -0.02, 0);
    outer.rotation.x = -Math.PI / 2;

    const fpOnly = [],
      farOnly = [];
    /* ---- جدار الساحة الخلفي العالي ورايات التاج (زي المرجع) ---- */
    {
      const rr = R + D + 0.55;
      const drum = add(new THREE.CylinderGeometry(rr, rr, 5, 72, 1, true, Math.PI - 2, 4), std(0x17142a, { side: THREE.BackSide, roughness: 0.9 }), 0, 2.5, 0);
      const full = add(new THREE.CylinderGeometry(rr + 0.02, rr + 0.02, 6.5, 72, 1, true), std(0x17142a, { side: THREE.BackSide, roughness: 0.9 }), 0, 3.25, 0),
        fullT = add(new THREE.TorusGeometry(rr - 0.05, 0.07, 6, 120), gold, 0, 4.2, 0);
      fullT.rotation.x = Math.PI / 2;
      fpOnly.push(full, fullT);
      farOnly.push(drum);
      drum.receiveShadow = false;
      [[4.2, gold, 0.07], [0.9, gold, 0.05]].forEach(([y, m, th]) => {
        const t = add(new THREE.TorusGeometry(rr - 0.04, th, 6, 90, 4), m, 0, y, 0);
        t.rotation.x = Math.PI / 2;
        t.rotation.z = -Math.PI / 2 - 2;
      });
      const flag = tex(128, 256, (x) => {
        x.fillStyle = "#8c121c";
        x.beginPath();
        [[0, 0], [128, 0], [128, 210], [64, 256], [0, 210]].forEach((p) => x.lineTo(...p));
        x.fill();
        x.lineWidth = 10;
        x.strokeStyle = "#f0b040";
        x.stroke();
        x.fillStyle = "#ffc94a";
        x.beginPath();
        [[26, 128], [20, 76], [46, 96], [64, 56], [82, 96], [108, 76], [102, 128]].forEach((p) => x.lineTo(...p));
        x.fill();
        x.fillRect(26, 134, 76, 10);
      });
      const fm = new THREE.MeshBasicMaterial({ map: flag, transparent: true, side: THREE.DoubleSide });
      [2.2, 2.83, Math.PI, -2.83, -2.2].forEach((a) => {
        const f = add(new THREE.PlaneGeometry(0.9, 1.8), fm, Math.sin(a) * (rr - 0.12), 3.05, -Math.cos(a) * (rr - 0.12));
        f.rotation.y = -a;
        fpOnly.push(f);
      });
      [-1.25, -0.63, 0, 0.63, 1.25].forEach((a) => {
        const f = add(new THREE.PlaneGeometry(0.9, 1.8), fm, Math.sin(a) * (rr - 0.12), 3.05, -Math.cos(a) * (rr - 0.12));
        f.rotation.y = -a;
      });
    }

    /* ---- الغرف العشر ---- */
    const RC = SIM.RCOL;
    const doors = [],
      lowG = [];
    const seg = (2 * Math.PI * R) / C.ND;
    for (let i = 0; i < C.ND; i++) {
      const g = new THREE.Group();
      g.rotation.y = -SIM.ang(i);
      scene.add(g);
      /* محليًا: الباب على z = -R والغرفة وراه. النص البعيد عن الكاميرا جداره عالي، والقريب منخفض عشان ما يغطي */
      const far = true,
        near = Math.cos(SIM.ang(i)) < -0.05,
        BH = far ? 3.2 : 0.7,
        PH = far ? 2.35 : 1.15,
        GH = far ? 2.2 : 0.85;
      const rc = new THREE.Color(RC[i]),
        flM = std(rc.clone().multiplyScalar(0.55), { roughness: 0.5, emissive: rc.clone().multiplyScalar(0.18) }),
        roomM = std(rc.clone().lerp(new THREE.Color(0x17142a), 0.55), { roughness: 0.75, emissive: rc.clone().multiplyScalar(0.06) });
      const fl = add(new THREE.PlaneGeometry(W * 2, D), flM, 0, 0.004, -R - D / 2, g);
      fl.rotation.x = -Math.PI / 2;
      [-1, 1].forEach((s) => add(new THREE.BoxGeometry(0.14, 0.75, D), roomM, s * (W + 0.07), 0.375, -R - D / 2, g));
      const back = add(new THREE.BoxGeometry(W * 2 + 0.28, BH, 0.16), roomM, 0, BH / 2, -R - D - 0.08, g),
        backT = add(new THREE.BoxGeometry(W * 2 + 0.3, 0.09, 0.2), gold, 0, BH, -R - D - 0.08, g);
      const lineM = glow(rc),
        front = [];
      /* واجهة الباب: عمودين قصيرين، وإطار مضيء */
      [-1, 1].forEach((s) => {
        const f1 = add(new THREE.BoxGeometry(W - DW, far ? 1.1 : 0.55, 0.22), roomM, (s * (W + DW)) / 2, far ? 0.55 : 0.275, -R, g);
        const f2 = add(new THREE.BoxGeometry(0.14, PH, 0.18), gold, s * DW, PH / 2, -R, g);
        f2.castShadow = far;
        front.push(f1, f2, add(new THREE.BoxGeometry(0.08, PH - 0.05, 0.08), lineM, s * (DW - 0.09), PH / 2, -R + 0.09, g));
      });
      const arch = add(new THREE.TorusGeometry(DW, 0.085, 10, 32, Math.PI), lineM, 0, PH, -R, g);
      arch.scale.y = far ? 0.62 : 0.4;
      front.push(arch);
      if (far) {
        const a2 = add(new THREE.TorusGeometry(DW + 0.17, 0.07, 8, 32, Math.PI), gold, 0, PH, -R, g);
        a2.scale.y = 0.66;
        front.push(a2);
      }
      add(new THREE.BoxGeometry(DW * 2, 0.03, 0.12), lineM, 0, 0.02, -R, g);
      /* البوابة: تنزل بالأرض وتطلع وقت القفل */
      const gate = new THREE.Group();
      gate.position.set(0, 0, -R);
      g.add(gate);
      const panel = std(rc.clone().multiplyScalar(0.55), { roughness: 0.45, metalness: 0.2, emissive: rc.clone().multiplyScalar(0.1), transparent: true });
      [-1, 1].forEach((s) => {
        add(new THREE.BoxGeometry(DW - 0.09, GH, 0.1), panel, (s * (DW - 0.05)) / 2, GH / 2, 0, gate).castShadow = true;
        add(new THREE.BoxGeometry(0.07, GH * 0.28, 0.14), gold, s * 0.12, GH * 0.52, 0, gate);
        if (far) add(new THREE.BoxGeometry(DW * 0.6, GH * 0.32, 0.12), panel, (s * DW) / 2, GH * 0.72, 0.02, gate);
      });
      add(new THREE.BoxGeometry(DW * 2 - 0.1, 0.09, 0.13), gold, 0, GH, 0, gate);
      /* الفاصل بين الغرف: عمود بمصباح */
      const pa = SIM.ang(i) + Math.PI / C.ND,
        pr = R + 0.45,
        px = Math.sin(pa) * pr,
        pz = -Math.cos(pa) * pr;
      const pg = new THREE.Group();
      scene.add(pg);
      lowG.push([g, near], [pg, Math.cos(pa) < -0.05]);
      const pf = true,
        ph = pf ? 3 : 1.05,
        wl = add(new THREE.BoxGeometry(seg - W * 2 - 0.35, pf ? 2.4 : 0.6, 0.5), wallM, px, pf ? 1.2 : 0.3, pz, pg);
      wl.rotation.y = -pa;
      add(new THREE.CylinderGeometry(0.19, 0.25, ph, 14), gold, px, ph / 2, pz, pg).castShadow = pf;
      add(new THREE.CylinderGeometry(0.3, 0.3, 0.2, 14), lamp, px, 0.14, pz, pg);
      add(new THREE.BoxGeometry(0.34, 0.2, 0.34), lamp, px, ph + 0.1, pz, pg).rotation.y = -pa;
      /* الشاشة فوق الباب */
      const cv = document.createElement("canvas");
      cv.width = 256;
      cv.height = 176;
      const nt = new THREE.CanvasTexture(cv);
      nt.colorSpace = THREE.SRGBColorSpace;
      nt.anisotropy = 8;
      const sp = new THREE.Group(),
        scr = new THREE.MeshBasicMaterial({ map: nt, toneMapped: false, transparent: true });
      const plate = new THREE.Mesh(new THREE.PlaneGeometry(1.95, 1.34), scr);
      const frame = new THREE.Mesh(new THREE.BoxGeometry(2.08, 1.46, 0.1), std(0x0c0a14, { metalness: 0.5, roughness: 0.4, transparent: true }));
      frame.position.z = -0.06;
      sp.add(frame, plate);
      const [sx, sz] = SIM.toWorld(i, 0, R - 0.02);
      sp.position.set(sx, 3.75, sz);
      sp.rotation.y = -SIM.ang(i);
      scene.add(sp);
      /* زر القفل على عمود بآخر الغرفة */
      const bz = -R - D + 0.22;
      add(new THREE.CylinderGeometry(0.1, 0.15, 0.95, 12), gold, 0, 0.475, bz, g);
      add(new THREE.CylinderGeometry(0.27, 0.27, 0.08, 20), wallM, 0, 0.98, bz, g);
      const btnM = std(0xff2d2d, { roughness: 0.3, emissive: 0x7a0808 }),
        btn = add(new THREE.SphereGeometry(0.21, 20, 10, 0, TAU, 0, Math.PI / 2), btnM, 0, 1.02, bz, g);
      doors.push({ flM, lineM, gate, sp, cv, nt, key: "", y: 0, GH, near, rc: RC[i], btn, btnM, fade: [panel, scr, frame.material], hide: front.concat(back, backT), mine: false });
    }
    function label(d, s) {
      const key = s.num + s.st + s.cnt + s.shut;
      if (d.key === key) return;
      d.key = key;
      const x = d.cv.getContext("2d"),
        need = +s.num,
        dim = s.st === "closed" || s.st === "lose";
      x.clearRect(0, 0, 256, 176);
      x.fillStyle = s.st === "win" ? "#0f5a2a" : "#0d0a16";
      x.fillRect(0, 0, 256, 176);
      x.lineWidth = 14;
      x.strokeStyle = d.rc;
      x.strokeRect(7, 7, 242, 162);
      x.textAlign = "center";
      x.textBaseline = "middle";
      x.fillStyle = dim ? "#7d7590" : "#fff";
      x.font = "900 104px Lalezar,Tajawal,sans-serif";
      x.fillText(String(s.num), s.cnt >= 0 ? 76 : 128, 92);
      if (s.cnt >= 0) {
        x.fillStyle = s.cnt === need ? "#3bea6a" : s.cnt > need ? "#ff5560" : "#cfc8e8";
        x.font = "900 46px Tajawal,sans-serif";
        x.fillText(`${s.cnt}/${need}`, 180, 74);
        x.font = "900 34px Tajawal,sans-serif";
        x.fillText(s.shut ? "🔒 مقفلة" : "مفتوحة", 180, 126);
      }
      d.nt.needsUpdate = true;
      d.btnM.color.set(s.shut ? 0x22c55e : 0xff2d2d);
      d.btnM.emissive.set(s.shut ? 0x0a5a24 : 0x7a0808);
      d.btn.scale.y = s.shut ? 0.45 : 1;
      d.lineM.color.set(dim ? "#5a5468" : d.rc);
      d.flM.emissive.set(d.rc).multiplyScalar(dim ? 0.03 : 0.2);
    }

    /* ---- الشخصيات ---- */
    const CH = window.TFM_CHAR,
      ents = new Map();
    K.tune(scene);
    const mark = (col) => {
      const t = tex(64, 64, (x) => {
        x.beginPath();
        x.moveTo(8, 14);
        x.lineTo(56, 14);
        x.lineTo(32, 54);
        x.closePath();
        x.fillStyle = col;
        x.fill();
        x.lineWidth = 6;
        x.strokeStyle = "#fff";
        x.stroke();
      });
      const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: t, depthTest: false, toneMapped: false }));
      s.renderOrder = 15;
      return s;
    };
    const icon = (e) => {
      const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: tex(64, 64, (x) => ((x.font = "46px sans-serif"), (x.textAlign = "center"), (x.textBaseline = "middle"), x.fillText(e, 32, 36))), depthTest: false, toneMapped: false }));
      s.renderOrder = 16;
      s.scale.setScalar(0.6);
      return s;
    };
    const okI = icon("✅"),
      noI = icon("❌");
    function ent(p) {
      let e = ents.get(p.id);
      if (e) return e;
      const c = CH.build(THREE, { col: p.col, ring: p.col, rr: 0.36, boxing: 0 });
      if (p.human) K.hero(c);
      else c.root.traverse((o) => (o.castShadow = false));
      const s = p.human ? 1.45 : 1.25;
      c.root.scale.setScalar(s);
      if (!p.human) c.ring.material.visible = false;
      scene.add(c.root);
      const mk = p.human ? mark(p.col) : null;
      if (mk) mk.scale.setScalar(p.me ? 0.4 : 0.48), scene.add(mk);
      const ri = new THREE.Sprite(okI.material);
      ri.scale.setScalar(0.6);
      ri.renderOrder = 16;
      ri.visible = false;
      scene.add(ri);
      e = { c, s, mk, ri, x: p.x, z: p.z, h: Math.atan2(-p.x, -p.z), sp: 0 };
      ents.set(p.id, e);
      return e;
    }
    const lerpA = (a, b, k) => a + (((((b - a + Math.PI) % TAU) + TAU) % TAU) - Math.PI) * k;
    function drawP(p, dt, t) {
      const e = ent(p),
        c = e.c;
      const far = Math.hypot(p.x - e.x, p.z - e.z) > 3.5;
      const k = p.me || far ? 1 : 1 - Math.exp(-dt * (p.sm ? 32 : 16));
      const nx = e.x + (p.x - e.x) * k,
        nz = e.z + (p.z - e.z) * k;
      const v = far ? 0 : Math.hypot(nx - e.x, nz - e.z) / Math.max(dt, 1e-3);
      e.x = nx;
      e.z = nz;
      e.sp += (Math.min(5, v) - e.sp) * Math.min(1, dt * 12);
      if (p.h != null) e.h = lerpA(e.h, p.h, 1 - Math.exp(-dt * 14));
      /* الدفعة: ميلان للأمام للدافع، ولورا للمدفوع */
      const push = p.pn >= 0 && p.pn < 0.35 ? Math.sin((p.pn / 0.35) * Math.PI) : 0,
        hit = p.ht >= 0 && p.ht < 0.6 ? Math.sin((p.ht / 0.6) * Math.PI) : 0;
      if (p.ht >= 0 && p.ht < 0.2) {
        if (!e.hz) {
          e.hz = 1;
          K.wave(e.x, e.z, 0xffffff, 1.3);
          if (!RM && p.me) K.shake(0.16);
        }
      } else e.hz = 0;
      if (push && !e.pz) {
        e.pz = 1;
        K.wave(e.x + Math.sin(e.h) * 0.6, e.z + Math.cos(e.h) * 0.6, 0xbfe4ff, 0.8);
      } else if (!push) e.pz = 0;
      if (hit) e.h = Math.atan2(-p.hx, -p.hz);
      const jump = p.v > 0 ? Math.abs(Math.sin(t * 6 + e.x)) * 0.35 : 0;
      c.root.position.set(e.x + Math.sin(e.h) * push * 0.22, jump + hit * 0.25, e.z + Math.cos(e.h) * push * 0.22);
      c.root.rotation.set(push * 0.4 - hit * 0.75 + (p.v < 0 ? 0.3 : 0), e.h, 0, "YXZ");
      CH.drive(THREE, c, { v: e.sp / e.s, punch: push, hit: hit * 0.3, win: p.v > 0 }, dt);
      if (push) c.arms.forEach((a) => a.hand.scale.setScalar(1 + push * 0.5));
      else c.arms.forEach((a) => a.hand.scale.setScalar(1));
      if (e.mk) e.mk.position.set(e.x, 2.5 + (p.me ? Math.sin(t * 5) * 0.08 : 0), e.z);
      e.ri.visible = !!p.v && (p.human || p.v < 0);
      if (e.ri.visible) {
        e.ri.material = (p.v > 0 ? okI : noI).material;
        e.ri.position.set(e.x, p.human ? 3.1 : 2, e.z);
        e.ri.scale.setScalar(p.human ? 0.7 : 0.45);
      }
    }

    /* ---- الكاميرا: منظور ثالث خلف اللاعب، والمتفرج يشوف الساحة كاملة من فوق ---- */
    let CW = 0,
      CHh = 0,
      fp = null,
      cd = null;
    const look = new THREE.Vector3();
    function setup(me) {
      const w = canvas.clientWidth || 300,
        h = canvas.clientHeight || 200;
      if (w === CW && h === CHh && !!me === fp) return;
      CW = w;
      CHh = h;
      fp = !!me;
      K.resize(w, h);
      const asp = w / h,
        tall = asp < 1;
      camera.aspect = asp;
      camera.fov = fp ? (tall ? 66 : 50) : 40;
      camera.near = 0.3;
      camera.updateProjectionMatrix();
      fpOnly.forEach((o) => (o.visible = fp));
      farOnly.forEach((o) => (o.visible = !fp));
      lowG.forEach(([g, near]) => (g.scale.y = !fp && near ? 0.35 : 1));
      doors.forEach((o) => {
        o.sp.position.y = !fp && o.near ? 2 : 3.75;
        o.sp.scale.setScalar(fp ? 1 : 1.15);
      });
      if (!fp) {
        const el = ((tall ? 56 : 40) * Math.PI) / 180,
          q = new THREE.Vector3(),
          pts = [];
        for (let i = 0; i < 24; i++) {
          const a = (i / 24) * TAU,
            r = R + D;
          pts.push(new THREE.Vector3(Math.sin(a) * r, 0.2, -Math.cos(a) * r), new THREE.Vector3(Math.sin(a) * R, Math.cos(a) > 0 ? 3.8 : 2.2, -Math.cos(a) * R));
        }
        look.set(0, 0.5, -0.5);
        for (let d = 10; d < 110; d += 0.4) {
          camera.position.set(0, look.y + Math.sin(el) * d, look.z + Math.cos(el) * d);
          camera.lookAt(look);
          camera.updateMatrixWorld();
          if (pts.every((p) => (q.copy(p).project(camera), Math.abs(q.x) < 0.99 && q.y < 0.92 && q.y > -0.96))) break;
        }
      }
    }
    function aimCam(me, dt) {
      if (!me) {
        /* المتفرج: شاشات النص القريب تلف وجهها للكاميرا */
        doors.forEach((o) => o.near && o.sp.quaternion.copy(camera.quaternion));
        return;
      }
      const tall = camera.aspect < 1,
        fx = Math.sin(me.yaw),
        fz = Math.cos(me.yaw),
        room = SIM.roomOf(me.x, me.z);
      let back = room >= 0 ? 3.6 : tall ? 5.8 : 4.8,
        up = room >= 0 ? 4.9 : tall ? 4.1 : 3.2;
      /* لا تطلع الكاميرا ورا الجدار: تقرب وترتفع */
      if (room < 0) {
        const want = back;
        while (back > 0.6 && Math.hypot(me.x - fx * back, me.z - fz * back) > R - 0.4) back -= 0.2;
        up += (want - back) * 0.45;
      }
      if (!cd) cd = { back, up, x: me.x, z: me.z, yaw: me.yaw };
      const k = 1 - Math.exp(-dt * 7);
      cd.back += (back - cd.back) * k;
      cd.up += (up - cd.up) * k;
      cd.x += (me.x - cd.x) * Math.min(1, dt * 18);
      cd.z += (me.z - cd.z) * Math.min(1, dt * 18);
      camera.position.set(cd.x - fx * cd.back, cd.up, cd.z - fz * cd.back);
      camera.lookAt(cd.x + fx * 2.2, room >= 0 ? 0.6 : tall ? 1.25 : 1.4, cd.z + fz * 2.2);
    }
    /* وأنت داخل غرفة: واجهتها تشف عشان ما تغطي عليك */
    function seeThrough(me) {
      const room = me ? SIM.roomOf(me.x, me.z) : -1;
      doors.forEach((d, i) => {
        const on = i === room;
        if (d.mine === on) return;
        d.mine = on;
        d.fade.forEach((m) => (m.opacity = on ? 0.45 : 1));
        d.sp.visible = !on;
        d.hide.forEach((o) => (o.visible = !on));
      });
    }
    function update(s) {
      const dt = s.dt,
        t = performance.now() / 1000;
      const me = s.P.find((p) => p.me);
      setup(me);
      if (s.spin && !RM) disc.rotation.z -= dt * 2.4;
      lamp.color.setHex(s.warn && Math.sin(t * 18) > 0 ? 0xff2a2a : 0xffa928);
      s.doors.forEach((q, i) => {
        const d = doors[i];
        label(d, q);
        d.y += ((q.open ? -d.GH - 0.12 : 0) - d.y) * Math.min(1, dt * (q.open ? 9 : 14));
        d.gate.position.y = d.y;
        d.gate.visible = d.y > -d.GH - 0.05;
      });
      const ids = new Set();
      s.P.forEach((p) => {
        ids.add(p.id);
        drawP(p, dt, t);
      });
      ents.forEach((e, id) => {
        if (ids.has(id)) return;
        scene.remove(e.c.root, e.ri);
        if (e.mk) scene.remove(e.mk);
        ents.delete(id);
      });
      aimCam(me, dt);
      seeThrough(me);
      K.frame(dt);
    }
    return {
      update,
      renderer,
      camera,
      dispose() {
        K.dispose();
        scene.traverse((o) => {
          o.geometry && o.geometry.dispose();
          [].concat(o.material || []).forEach((m) => (m.map && m.map.dispose(), m.dispose()));
        });
        renderer.dispose();
        try {
          renderer.forceContextLoss();
        } catch (e) {}
      },
    };
  }
  window.MNG3D = { create };
})();
