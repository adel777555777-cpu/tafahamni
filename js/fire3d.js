/* =====================================================================
   حلقة النار — المشهد ثلاثي الأبعاد (Three.js)
   ساحة حجر فاتح بحلقات ذهبية، عمود دوّار بذراع نار، مشاعل ورايات وحمم حولها.
   الشخصيات من ساحة الليزر (بدون مسدس). ما فيه أي حكم هنا: رسم وبس.
   ===================================================================== */
(function () {
  "use strict";
  const TAU = Math.PI * 2;
  function rng(s) {
    return () => ((s = (s * 16807) % 2147483647), s / 2147483647);
  }
  const NOISE = `float h(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453);}
float n(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h(i),h(i+vec2(1,0)),f.x),mix(h(i+vec2(0,1)),h(i+vec2(1,1)),f.x),f.y);}
float fb(vec2 p){return n(p)*.55+n(p*2.1+3.)*.3+n(p*4.3+7.)*.15;}`;
  function create(THREE, canvas, SIM) {
    const C = SIM.C,
      LA = window.LaserArena3D;
    const mob = matchMedia("(pointer:coarse)").matches || Math.min(screen.width, screen.height) < 700;
    const RM = matchMedia("(prefers-reduced-motion: reduce)").matches;
    const renderer = new THREE.WebGLRenderer({ canvas, antialias: false, powerPreference: "high-performance" });
    const pr = Math.min(window.devicePixelRatio || 1, mob ? 1.5 : 1.75);
    renderer.setPixelRatio(pr);
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.12;
    renderer.shadowMap.enabled = true;
    renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    const scene = new THREE.Scene();
    scene.background = new THREE.Color(0x140710);
    scene.fog = new THREE.Fog(0x2a0d10, 26, 60);
    const camera = new THREE.PerspectiveCamera(34, 1, 0.1, 120);
    /* p112: أجواء الماب */
    window.TFM_SCN && window.TFM_SCN(THREE, scene, "lava", { r: 13 });
    scene.add(new THREE.HemisphereLight(0xc6d2ff, 0x7a3418, 0.85));
    const sun = new THREE.DirectionalLight(0xfff0dc, 2.9);
    sun.position.set(-7, 17, 7);
    sun.castShadow = true;
    sun.shadow.mapSize.set(mob ? 1024 : 2048, mob ? 1024 : 2048);
    Object.assign(sun.shadow.camera, { left: -10.5, right: 10.5, top: 10.5, bottom: -10.5, near: 4, far: 36 });
    sun.shadow.bias = -0.0006;
    sun.shadow.normalBias = 0.03;
    scene.add(sun);
    const rim = new THREE.DirectionalLight(0xff8a4a, 1.3);
    rim.position.set(4, 6, -14);
    scene.add(rim);
    const K = window.TFM_CINE(THREE, { renderer, scene, camera, mob, RM, sun, exposure: 1.0 });
    const uT = { value: 0 },
      uHot = { value: 0.4 };
    const std = (color, o) => new THREE.MeshStandardMaterial(Object.assign({ color, roughness: 0.75 }, o || {}));
    const add = (g, m, x, y, z, o) => {
      const e = new THREE.Mesh(g, m);
      e.position.set(x, y, z);
      e.castShadow = !(o && o.ns);
      e.receiveShadow = true;
      ((o && o.p) || scene).add(e);
      return e;
    };
    const gold = std(0xc98f3c, { metalness: 0.92, roughness: 0.34, envMapIntensity: 1.5 }),
      stone = K.world(K.stone("rock", 0xd8c8c6), 0.42),
      dark = K.world(K.stone("wall", 0xa89a9e), 0.4),
      strip = new THREE.MeshBasicMaterial({ color: 0xffb21e, toneMapped: false });
    /* ---- الأرضية: بلاط حجري فاتح بخطوط حلقية ذهبية ---- */
    {
      const S = mob ? 1024 : 2048,
        c = document.createElement("canvas");
      c.width = c.height = S;
      const x = c.getContext("2d"),
        q = S / 2,
        k = q / C.R,
        r = rng(77);
      x.fillStyle = "#b8a08a";
      x.fillRect(0, 0, S, S);
      x.translate(q, q);
      const RG = [0.7, 1.7, 2.75, 3.85, 5, 6.1, 7.1, 8.1, 9];
      for (let i = 0; i < RG.length - 1; i++) {
        const n = [10, 16, 22, 30, 38, 46, 54, 60][i],
          of = r() * TAU;
        for (let j = 0; j < n; j++) {
          const a0 = of + (j / n) * TAU,
            a1 = of + ((j + 1) / n) * TAU,
            g0 = 0.022 / RG[i],
            v = r();
          x.beginPath();
          x.arc(0, 0, (RG[i + 1] - 0.022) * k, a0 + g0 * 0.7, a1 - g0 * 0.7);
          x.arc(0, 0, (RG[i] + 0.022) * k, a1 - g0, a0 + g0, true);
          x.closePath();
          x.fillStyle = `hsl(${27 + v * 8},${24 + v * 8}%,${73 + v * 9}%)`;
          x.fill();
          if (v > 0.86) {
            x.fillStyle = "rgba(120,80,50,.1)";
            x.fill();
          }
        }
      }
      for (let i = 0; i < 2600; i++) {
        const a = r() * TAU,
          d = Math.sqrt(r()) * q;
        x.fillStyle = r() < 0.5 ? "rgba(90,60,40,.13)" : "rgba(255,248,235,.18)";
        x.fillRect(Math.cos(a) * d, Math.sin(a) * d, 1 + r() * 4, 1 + r() * 3);
      }
      [[C.RI - 0.35, 5], [5.5, 4], [C.RO + 0.15, 6]].forEach(([d, w]) => {
        [[w * 2.4, "rgba(120,70,10,.35)"], [w, "#d9952a"], [w * 0.35, "#ffe08a"]].forEach(([lw, col]) => {
          x.beginPath();
          x.arc(0, 0, d * k, 0, TAU);
          x.lineWidth = (lw * S) / 1024;
          x.strokeStyle = col;
          x.stroke();
        });
      });
      /* المنطقة الحامية قرب العمود */
      const g = x.createRadialGradient(0, 0, 0.8 * k, 0, 0, (C.RI - 0.35) * k);
      g.addColorStop(0, "rgba(255,90,10,.75)");
      g.addColorStop(0.6, "rgba(200,60,10,.42)");
      g.addColorStop(1, "rgba(150,50,10,.3)");
      x.fillStyle = g;
      x.beginPath();
      x.arc(0, 0, (C.RI - 0.35) * k, 0, TAU);
      x.fill();
      const e = x.createRadialGradient(0, 0, 7 * k, 0, 0, 9 * k);
      e.addColorStop(0, "rgba(70,30,20,0)");
      e.addColorStop(1, "rgba(70,30,20,.4)");
      x.fillStyle = e;
      x.fillRect(-q, -q, S, S);
      const t = new THREE.CanvasTexture(c);
      t.colorSpace = THREE.SRGBColorSpace;
      t.anisotropy = 8;
      const f = new THREE.Mesh(new THREE.CircleGeometry(C.R, 96), (() => { const n = K.lib("rock").normalMap.clone(), q = K.lib("rock").roughnessMap.clone(); n.repeat.set(5, 5); q.repeat.set(5, 5); return new THREE.MeshStandardMaterial({ map: t, color: 0xb9aba0, normalMap: n, roughnessMap: q, roughness: 0.95, normalScale: new THREE.Vector2(0.55, 0.55), envMapIntensity: 0.6 }); })());
      f.rotation.x = -Math.PI / 2;
      f.receiveShadow = true;
      scene.add(f);
    }
    /* ---- السور: حجارة داكنة وشريط مضيء ---- */
    {
      const nB = 48,
        im = new THREE.InstancedMesh(new THREE.BoxGeometry(1.2, 0.75, 0.72), stone, nB),
        cap = new THREE.InstancedMesh(new THREE.BoxGeometry(1.26, 0.2, 0.86), stone, nB),
        sk = new THREE.InstancedMesh(new THREE.BoxGeometry(1.24, 3.4, 0.6), dark, nB),
        gl = new THREE.InstancedMesh(new THREE.BoxGeometry(0.72, 0.09, 0.05), strip, nB);
      const o = new THREE.Object3D(),
        r = rng(5),
        c = new THREE.Color();
      for (let i = 0; i < nB; i++) {
        const a = (i / nB) * TAU;
        const put = (m, d, y) => {
          o.position.set(Math.cos(a) * d, y, Math.sin(a) * d);
          o.rotation.set(0, -a + Math.PI / 2, 0);
          o.updateMatrix();
          m.setMatrixAt(i, o.matrix);
        };
        put(im, C.R + 0.38, 0.36);
        put(cap, C.R + 0.4, 0.82);
        put(sk, C.R + 0.42, -1.7);
        put(gl, C.R - 0.01, 0.22);
        im.setColorAt(i, c.setScalar(0.8 + r() * 0.4));
      }
      im.castShadow = cap.castShadow = true;
      im.receiveShadow = cap.receiveShadow = true;
      scene.add(im, cap, sk, gl);
      const rg = new THREE.Mesh(new THREE.TorusGeometry(C.R + 0.05, 0.07, 6, 96), gold);
      rg.rotation.x = Math.PI / 2;
      rg.position.y = 0.05;
      scene.add(rg);
    }
    /* تاج مرسوم (للعمود والرايات) */
    const crown = (bg) => {
      const c = document.createElement("canvas");
      c.width = 128;
      c.height = 192;
      const x = c.getContext("2d");
      if (bg) {
        const g = x.createLinearGradient(0, 0, 0, 192);
        g.addColorStop(0, "#a5161c");
        g.addColorStop(1, "#5a0a12");
        x.fillStyle = g;
        x.fillRect(0, 0, 128, 192);
        x.strokeStyle = "#f0b040";
        x.lineWidth = 9;
        x.strokeRect(6, -20, 116, 206);
      }
      x.translate(64, 96);
      x.fillStyle = "#ffc94a";
      x.beginPath();
      [[-40, 26], [-46, -16], [-22, 4], [0, -34], [22, 4], [46, -16], [40, 26]].forEach((p) => x.lineTo(...p));
      x.fill();
      x.fillRect(-40, 31, 80, 9);
      [[-46, -20], [0, -39], [46, -20]].forEach(([a, b]) => (x.beginPath(), x.arc(a, b, 6.5, 0, TAU), x.fill()));
      const t = new THREE.CanvasTexture(c);
      t.colorSpace = THREE.SRGBColorSpace;
      return t;
    };
    /* ---- لهب (لوحة تواجه الكاميرا بشيدر خفيف) ---- */
    const flameG = new THREE.PlaneGeometry(1, 1.7);
    flameG.translate(0, 0.72, 0);
    const flameM = new THREE.ShaderMaterial({
      transparent: true,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
      uniforms: { t: uT },
      vertexShader: `varying vec2 v;varying float s;void main(){v=uv;s=modelMatrix[3].x*3.1+modelMatrix[3].z;vec4 p=modelViewMatrix*vec4(0.,0.,0.,1.);vec2 k=vec2(length(modelMatrix[0].xyz),length(modelMatrix[1].xyz));p.xy+=position.xy*k;gl_Position=projectionMatrix*p;}`,
      fragmentShader: `uniform float t;varying vec2 v;varying float s;${NOISE}void main(){vec2 p=v;float f=fb(vec2(p.x*3.+s,p.y*2.6-t*2.3+s));float x=(p.x-.5+(f-.5)*.42*p.y)*2.;float w=mix(.62,.04,pow(p.y,.8));float d=smoothstep(w,w*.25,abs(x))*smoothstep(1.,.5,p.y+f*.32)*smoothstep(0.,.08,p.y);vec3 c=mix(vec3(1.,.22,.02),vec3(1.,.82,.28),d*1.1-p.y*.45);gl_FragColor=vec4(c*d*1.5,d);}`,
    });
    const flame = (x, y, z, k, p) => {
      const f = new THREE.Mesh(flameG, flameM);
      f.position.set(x, y, z);
      f.scale.setScalar(k);
      f.renderOrder = 5;
      (p || scene).add(f);
      return f;
    };
    /* ---- الأبراج الستة بمشاعلها، والرايات ---- */
    const banT = crown(1);
    [45, 90, 135, 193, 247, 293, 347].forEach((dg) => {
      const a = (dg * Math.PI) / 180,
        g = new THREE.Group();
      g.position.set(Math.cos(a) * (C.R + 0.55), 0, Math.sin(a) * (C.R + 0.55));
      g.rotation.y = -a + Math.PI / 2;
      scene.add(g);
      const near = Math.sin(a) > 0.3; /* القريبة من الكاميرا أقصر عشان ما تغطي اللاعبين */
      const h = near ? 1.0 : 1.75;
      add(new THREE.BoxGeometry(1.35, h + 3, 1.35), dark, 0, h / 2 - 1.5, 0, { p: g });
      add(new THREE.BoxGeometry(1.62, 0.2, 1.62), gold, 0, h, 0, { p: g });
      add(new THREE.BoxGeometry(1.4, 0.16, 1.4), stone, 0, h + 0.12, 0, { p: g });
      [[-1, -1], [1, -1], [-1, 1], [1, 1]].forEach(([i, j]) => add(new THREE.BoxGeometry(0.13, h + 0.2, 0.13), gold, i * 0.67, h / 2 - 0.1, j * 0.67, { p: g, ns: 1 }));
      if (!near) add(new THREE.CylinderGeometry(0.56, 0.36, 0.3, 18), gold, 0, h + 0.32, 0, { p: g });
      if (!near) flame(0, h + 0.4, 0, 1.9, g);
      else {
        const b = add(new THREE.PlaneGeometry(1.0, 1.7), new THREE.MeshStandardMaterial({ map: banT, roughness: 0.9, emissive: 0x3a0508 }), 0, -0.1, 0.69, { p: g, ns: 1 });
        b.receiveShadow = false;
      }
      if (!near) {
        const b = add(new THREE.PlaneGeometry(1.5, 2.6), new THREE.MeshStandardMaterial({ map: banT, side: THREE.DoubleSide, roughness: 0.9, emissive: 0x3a0508 }), 0, 0, 0, { ns: 1 });
        const a2 = a + (dg === 193 || dg === 247 ? 1 : -1) * (dg === 193 || dg === 347 ? 0.42 : -0.3);
        b.position.set(Math.cos(a2) * (C.R + 2.4), 1.5, Math.sin(a2) * (C.R + 2.4));
        b.lookAt(0, 3, 0);
        b.visible = dg === 193 || dg === 347;
      }
    });
    /* ---- الحمم وصخور حولها ---- */
    {
      const lv = new THREE.Mesh(
        new THREE.CircleGeometry(46, 48),
        new THREE.ShaderMaterial({
          uniforms: { t: uT },
          vertexShader: "varying vec2 v;void main(){v=position.xy;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}",
          fragmentShader: `uniform float t;varying vec2 v;${NOISE}void main(){vec2 p=v*.34;float a=fb(p+vec2(t*.05,-t*.03)),b=fb(p*1.9-vec2(t*.04)+a*2.);float k=smoothstep(.56,.78,b);float q=fb(p*7.);vec3 c=mix(mix(vec3(.12,.06,.065),vec3(.27,.17,.165),q),vec3(.86,.2,.02),k);c+=vec3(.8,.4,.08)*smoothstep(.72,.9,b);float f=smoothstep(44.,13.,length(v));gl_FragColor=vec4(mix(vec3(.05,.014,.02),c,f),1.);}`,
        }),
      );
      lv.rotation.x = -Math.PI / 2;
      lv.position.y = -3.3;
      scene.add(lv);
      const r = rng(21),
        rk = new THREE.InstancedMesh(K.orb(5, (x, y, z) => [0.72 + K.f3(x * 2 + 5, y * 2, z * 2, 4) * 0.62, 0]), K.stone("rock", 0xffffff), 46),
        o = new THREE.Object3D();
      for (let i = 0; i < 46; i++) {
        const a = r() * TAU,
          d = 13 + r() * 13,
          k = 0.8 + r() * 2.2;
        o.position.set(Math.cos(a) * d, -3.2 + k * 0.25 + (Math.sin(a) < -0.2 ? r() * 2.4 : 0), Math.sin(a) * d);
        o.rotation.set(r() * 3, r() * 3, r() * 3);
        o.scale.set(k, k * (0.8 + r()), k);
        o.updateMatrix();
        rk.setMatrixAt(i, o.matrix);
      }
      scene.add(rk);
    }
    /* ---- العمود ---- */
    add(new THREE.CylinderGeometry(1.35, 1.5, 0.16, 40), stone, 0, 0.08, 0);
    const base = add(new THREE.TorusGeometry(1.3, 0.07, 8, 48), gold, 0, 0.18, 0, { ns: 1 });
    base.rotation.x = Math.PI / 2;
    const hub = new THREE.Group();
    scene.add(hub);
    const hotM = new THREE.MeshBasicMaterial({ color: 0xff9a1e, toneMapped: false });
    add(new THREE.CylinderGeometry(0.72, 0.8, 1.7, 28), dark, 0, 1.0, 0, { p: hub });
    [[0.3, 0.86], [1.78, 0.84]].forEach(([y, d]) => add(new THREE.CylinderGeometry(d, d, 0.2, 32), gold, 0, y, 0, { p: hub }));
    add(new THREE.CylinderGeometry(0.75, 0.75, 0.08, 32), hotM, 0, 1.62, 0, { p: hub, ns: 1 });
    add(new THREE.CylinderGeometry(0.55, 0.62, 0.2, 28), gold, 0, 1.96, 0, { p: hub });
    add(new THREE.CylinderGeometry(0.42, 0.42, 0.06, 24), hotM, 0, 2.07, 0, { p: hub, ns: 1 });
    for (let i = 0; i < 6; i++) {
      const a = (i / 6) * TAU + TAU / 12;
      add(new THREE.BoxGeometry(0.1, 1.4, 0.1), gold, Math.cos(a) * 0.76, 1.03, Math.sin(a) * 0.76, { p: hub, ns: 1 });
    }
    const crT = crown(0);
    [1, -1].forEach((s) => {
      const c = new THREE.Mesh(new THREE.PlaneGeometry(0.62, 0.93), new THREE.MeshBasicMaterial({ map: crT, transparent: true }));
      c.position.set(0, 1.1, 0.8 * s);
      if (s < 0) c.rotation.y = Math.PI;
      hub.add(c);
    });
    const topF = flame(0, 2.0, 0, 0.9);
    /* ---- ذراع النار ---- */
    const barM = new THREE.ShaderMaterial({
      uniforms: { t: uT, hot: uHot, k: { value: 1 }, b: { value: 0 } },
      vertexShader: "varying vec2 v;varying vec3 nn;void main(){v=uv;nn=normalize(normalMatrix*normal);gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}",
      fragmentShader: `uniform float t,hot,k,b;varying vec2 v;varying vec3 nn;${NOISE}void main(){vec2 p=vec2(v.x*5.,v.y*16.-t*(2.2+hot*3.));float a=fb(p),q=fb(p*vec2(1.3,1.9)+a*2.4+t*.5);vec3 c=mix(mix(vec3(.82,.07,.01),vec3(.02,.12,.85),b),mix(vec3(1.,.42,.04),vec3(.08,.55,1.),b),smoothstep(.25,.55,q));c=mix(c,mix(vec3(1.,.9,.38),vec3(.75,.97,1.),b),smoothstep(.55,.78,q));c=mix(vec3(.07,.045,.04)+c*.12,c,k);c*=.75+.55*pow(max(nn.z,0.),1.5);gl_FragColor=vec4(c*(1.15+hot*.35),1.);}`,
    });
    const haloM = new THREE.ShaderMaterial({
      transparent: true,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
      uniforms: { t: uT, hot: uHot, k: { value: 1 }, b: { value: 0 } },
      vertexShader: "varying vec2 v;varying vec3 nn;void main(){v=uv;nn=normalize(normalMatrix*normal);gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}",
      fragmentShader: `uniform float t,hot,k,b;varying vec2 v;varying vec3 nn;${NOISE}void main(){float f=fb(vec2(v.x*7.,v.y*13.-t*4.));float e=pow(max(nn.z,0.),2.2);float a=e*(.18+f*.42)*(.75+hot*.5)*smoothstep(0.,.04,v.y)*smoothstep(1.,.96,v.y);a*=k;gl_FragColor=vec4(mix(vec3(1.,.36,.05),vec3(.12,.5,1.),b)*a*(1.+b*.8),a);}`,
    });
    const glT = (() => {
      const c = document.createElement("canvas");
      c.width = 256;
      c.height = 64;
      const x = c.getContext("2d");
      for (let i = 0; i < 64; i++) {
        const a = Math.pow(1 - Math.abs(i - 31.5) / 32, 2);
        const g = x.createLinearGradient(0, 0, 256, 0);
        g.addColorStop(0, `rgba(255,110,20,${a * 0.9})`);
        g.addColorStop(0.9, `rgba(255,110,20,${a * 0.75})`);
        g.addColorStop(1, "rgba(255,110,20,0)");
        x.fillStyle = g;
        x.fillRect(0, i, 256, 1);
      }
      return new THREE.CanvasTexture(c);
    })();
    const armsG = [0, 1].map(() => {
      const g = new THREE.Group(),
        inn = new THREE.Group(),
        lf = new THREE.Group(); /* الجزء اللي يطلع وينزل */
      g.add(inn);
      inn.add(lf);
      scene.add(g);
      const L = C.BL - 0.7;
      const cyl = (rr, m, sh) => {
        const ge = new THREE.CylinderGeometry(rr, rr, L, 18, 1, true);
        ge.rotateZ(-Math.PI / 2);
        ge.translate(0.7 + L / 2, 0, 0);
        const e = new THREE.Mesh(ge, m);
        e.position.y = C.BY;
        e.castShadow = !!sh;
        lf.add(e);
        return e;
      };
      const hmk = { value: 1 },
        hmb = { value: 0 };
      const bm = barM.clone();
      bm.uniforms = { t: uT, hot: uHot, k: hmk, b: hmb };
      cyl(C.BR + 0.03, bm, 1);
      const hm = haloM.clone();
      hm.uniforms.t = uT;
      hm.uniforms.hot = uHot;
      hm.uniforms.k = hmk;
      hm.uniforms.b = hmb;
      cyl(C.BR + 0.24, hm).renderOrder = 4;
      const cp = (x, w, rr, m) => {
        const e = new THREE.Mesh(new THREE.CylinderGeometry(rr, rr, w, 20), m);
        e.rotation.z = Math.PI / 2;
        e.position.set(x, C.BY, 0);
        e.castShadow = true;
        lf.add(e);
      };
      cp(0.92, 0.32, 0.3, gold);
      cp(1.12, 0.1, 0.33, dark);
      cp(C.BL - 0.18, 0.34, 0.3, dark);
      cp(C.BL - 0.36, 0.09, 0.33, gold);
      cp(C.BL - 0.02, 0.09, 0.33, gold);
      /* وهج النار على الأرض */
      const gl = new THREE.Mesh(new THREE.PlaneGeometry(C.BL - 0.6, 2.5), new THREE.MeshBasicMaterial({ map: glT, transparent: true, opacity: 0.62, depthWrite: false, blending: THREE.AdditiveBlending }));
      gl.rotation.x = -Math.PI / 2;
      gl.position.set((C.BL + 0.7) / 2, 0.03, 0);
      gl.renderOrder = 2;
      inn.add(gl);
      return { g, inn, gl, lf, hm };
    });
    const hotL = [0, 1].map(() => {
      const l = new THREE.PointLight(0xff6a1e, 0, 7, 1.6);
      if (!mob) scene.add(l);
      return l;
    });
    /* أسهم اتجاه الدوران على الأرض */
    const arT = (() => {
      const c = document.createElement("canvas");
      c.width = c.height = 512;
      const x = c.getContext("2d");
      x.translate(256, 256);
      x.strokeStyle = x.fillStyle = "#ff7a12";
      
      [0, 1].forEach((q) => {
        x.save();
        x.rotate(q * Math.PI);
        x.lineWidth = 9;
        x.beginPath();
        x.arc(0, 0, 222, 0.2, 0.95);
        x.stroke();
        x.rotate(1.0);
        x.beginPath();
        x.moveTo(222 - 24, -6);
        x.lineTo(222 + 24, -6);
        x.lineTo(222, 34);
        x.fill();
        x.restore();
      });
      return new THREE.CanvasTexture(c);
    })();
    const arr = new THREE.Mesh(new THREE.CircleGeometry(4.1, 48), new THREE.MeshBasicMaterial({ map: arT, transparent: true, toneMapped: false, opacity: 0.85, depthWrite: false }));
    arr.rotation.x = -Math.PI / 2;
    arr.position.y = 0.025;
    const arrG = new THREE.Group();
    arrG.add(arr);
    scene.add(arrG);
    /* ---- جسيمات: شرر الذراع + غبار الهبوط + انفجار الاحتراق ---- */
    const sparks = { put: (x, y, z, vx, vy, vz, l, r, g, b) => K.spark(x, y, z, vx, vy + 1.4, vz, l, r, g, b), step() {} },
      dust = { put: (x, y, z, vx, vy, vz, l, r) => K.cloud(x, y + 0.04, z, vx * 0.75, vy * 0.45, vz * 0.75, 0.3, l * 1.6, { a: r < 0.4 ? 0.5 : 0.36, b: r < 0.4 ? 0.3 : 1 }), step() {} };
    const rnd = (a) => (Math.random() - 0.5) * 2 * a;
    /* موجة صدمة على الأرض */
    const wave = (x, z, col, k) => K.wave(x, z, col, k);
    /* ---- القوى ---- */
    const sign = (e, col) => {
      const c = document.createElement("canvas");
      c.width = c.height = 128;
      const x = c.getContext("2d");
      if (col) {
        const g = x.createRadialGradient(64, 50, 6, 64, 64, 62);
        g.addColorStop(0, "#fff");
        g.addColorStop(0.72, "#fff4dc");
        g.addColorStop(1, col);
        x.fillStyle = g;
        x.beginPath();
        x.arc(64, 64, 58, 0, TAU);
        x.fill();
        x.lineWidth = 11;
        x.strokeStyle = col;
        x.stroke();
      }
      x.font = (col ? 74 : 100) + "px sans-serif";
      x.textAlign = "center";
      x.textBaseline = "middle";
      x.fillStyle = "#ffd84a";
      x.fillText(e, 64, 70);
      const t = new THREE.CanvasTexture(c);
      t.colorSpace = THREE.SRGBColorSpace;
      return t;
    };
    const starT = sign("★"),
      ICOL = { sh: "#2f8cff", sp: "#ffb800", gl: "#ff3b3b" },
      IK = {};
    Object.keys(ICOL).forEach((k) => (IK[k] = { map: sign(SIM.IT[k][0], ICOL[k]), col: new THREE.Color(ICOL[k]) }));
    const beamG = new THREE.CylinderGeometry(0.5, 0.62, 2.6, 24, 1, true);
    beamG.translate(0, 1.3, 0);
    const its = new Map();
    function drawItems(L, t) {
      const on = new Set();
      L.forEach((o) => {
        on.add(o.i);
        let e = its.get(o.i);
        if (!e) {
          e = new THREE.Group();
          const sp = new THREE.Sprite(new THREE.SpriteMaterial({ map: IK[o.k].map, toneMapped: false }));
          sp.scale.setScalar(1.15);
          sp.renderOrder = 7;
          const rg = new THREE.Mesh(new THREE.RingGeometry(0.62, 0.78, 36), new THREE.MeshBasicMaterial({ color: IK[o.k].col, toneMapped: false, transparent: true, depthWrite: false }));
          rg.rotation.x = -Math.PI / 2;
          rg.position.y = 0.04;
          const bm = new THREE.Mesh(beamG, new THREE.ShaderMaterial({ transparent: true, depthWrite: false, side: THREE.DoubleSide, uniforms: { c: { value: IK[o.k].col } }, vertexShader: "varying float y;void main(){y=uv.y;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}", fragmentShader: "uniform vec3 c;varying float y;void main(){gl_FragColor=vec4(c,pow(1.-y,1.6)*.5);}" }));
          bm.renderOrder = 6;
          e.add(sp, rg, bm);
          e.userData = { sp, rg };
          e.position.set(o.x, 0, o.z);
          scene.add(e);
          its.set(o.i, e);
          wave(o.x, o.z, ICOL[o.k], 1.3);
        }
        const k = Math.min(1, o.u * 4);
        e.scale.setScalar(k);
        e.userData.sp.position.y = 0.95 + Math.sin(t * 3 + o.i) * 0.13;
        e.userData.rg.scale.setScalar(1 + Math.sin(t * 5) * 0.08);
        e.visible = o.l > 2 || Math.sin(t * 16) > -0.3; /* يومض قبل ما يختفي */
      });
      its.forEach((e, i) => {
        if (on.has(i)) return;
        scene.remove(e);
        its.delete(i);
      });
    }
    /* ---- الشخصيات ---- */
    const CS = 1.8,
      CH = window.TFM_CHAR;
    const ents = new Map();
    K.tune(scene);
    function ent(p) {
      let e = ents.get(p.id);
      if (e) return e;
      const c = CH.build(THREE, { pid: p.id, col: p.col, ring: p.col, rr: 0.4, boxing: 1 });
      K.hero(c);
      c.root.scale.setScalar(CS);
      scene.add(c.root);
      /* مثلث بلون اللاعب فوق راسه (بدون أسماء) */
      const mk = new THREE.Group();
      const sh = new THREE.Shape();
      sh.moveTo(-0.3, 0.24);
      sh.lineTo(0.3, 0.24);
      sh.lineTo(0, -0.2);
      const tri = (k, col, z) => {
        const m = new THREE.Mesh(new THREE.ShapeGeometry(sh), new THREE.MeshBasicMaterial({ color: col, toneMapped: false, depthTest: false, transparent: true }));
        m.scale.setScalar(k);
        m.position.z = z;
        m.renderOrder = 8 + z;
        mk.add(m);
      };
      tri(1.38, 0xffffff, 0);
      tri(1, p.col, 0.01);
      mk.scale.setScalar(p.me ? 0.92 : 0.6);
      /* تاج المتصدر */
      const cw = new THREE.Mesh(new THREE.PlaneGeometry(0.62, 0.93), new THREE.MeshBasicMaterial({ map: crT, transparent: true, depthTest: false, toneMapped: false }));
      cw.position.set(0, 0.62, 0.02);
      cw.renderOrder = 9;
      mk.add(cw);
      /* فقاعة الدرع */
      const bb = new THREE.Mesh(new THREE.SphereGeometry(0.72, 24, 18), new THREE.ShaderMaterial({ transparent: true, depthWrite: false, blending: THREE.NormalBlending, uniforms: { t: uT, k: { value: 1 } }, vertexShader: "varying vec3 nn;void main(){nn=normalize(normalMatrix*normal);gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}", fragmentShader: "uniform float t,k;varying vec3 nn;void main(){float f=pow(1.-abs(nn.z),1.6);gl_FragColor=vec4(mix(vec3(.1,.5,1.),vec3(.75,.95,1.),f),(f*.85+.12+.05*sin(t*6.))*k);}" }));
      bb.position.y = 0.6;
      bb.renderOrder = 7;
      c.root.add(bb);
      /* نجوم الدوخة */
      const sr = new THREE.Group();
      for (let i = 0; i < 4; i++) {
        const q = new THREE.Sprite(new THREE.SpriteMaterial({ map: starT, depthTest: false, toneMapped: false }));
        q.scale.setScalar(0.24);
        q.position.set(Math.cos((i * TAU) / 4) * 0.36, 0, Math.sin((i * TAU) / 4) * 0.36);
        q.renderOrder = 9;
        sr.add(q);
      }
      sr.position.y = 1.28;
      c.root.add(sr);
      scene.add(mk);
      e = { c, mk, cw, bb, sr, x: p.x, z: p.z, h: Math.atan2(-p.x, -p.z), ph: 0, sp: 0, y: 0, vy: 0, sq: 0, dk: 0 };
      ents.set(p.id, e);
      return e;
    }
    const lerpA = (a, b, k) => a + (((((b - a + Math.PI) % TAU) + TAU) % TAU) - Math.PI) * k;
    let shake = 0,
      punch = 0,
      warnK = 0;
    function drawP(p, dt, t) {
      const e = ent(p),
        c = e.c;
      if (!p.dead && e.dk) {
        /* جولة جديدة */
        e.dk = 0;
        e.mk.visible = true;
        K.reset(c);
        e.x = p.x;
        e.z = p.z;
      }
      if (p.dead) {
        if (!e.dk) (e.dk = 1), (e.mk.visible = e.bb.visible = e.sr.visible = false);
        /* يطير مع اتجاه الذراع */
        K.die(c, { kind: "burn", k: p.k, x: p.x, z: p.z, h: e.h, cs: CS, dx: -Math.sin(p.a), dz: Math.cos(p.a), me: p.me }, dt);
        return;
      }
      const k = p.me ? 1 : 1 - Math.exp(-dt * (p.sm ? 32 : 12));
      const nx = e.x + (p.x - e.x) * k,
        nz = e.z + (p.z - e.z) * k;
      const v = Math.hypot(nx - e.x, nz - e.z) / Math.max(dt, 1e-3);
      e.x = nx;
      e.z = nz;
      e.sp += (Math.min(6.5, v) - e.sp) * Math.min(1, dt * 12);
      if (p.h != null) e.h = lerpA(e.h, p.h, 1 - Math.exp(-dt * 14));
      const y = p.y || 0,
        air = y > 0.001;
      if (air && !e.air) {
        e.air = 1;
        e.sqv = -4;
        for (let i = 0; i < 7; i++) {
          const a = (i / 7) * TAU;
          dust.put(e.x, 0.12, e.z, Math.cos(a) * 1.5, 0.5, Math.sin(a) * 1.5, 0.35, 0.86, 0.78, 0.68, 0);
        }
      } else if (!air && e.air) {
        e.air = 0;
        e.sqv = 6;
        for (let i = 0; i < 12; i++) {
          const a = (i / 12) * TAU + rnd(0.2);
          dust.put(e.x, 0.1, e.z, Math.cos(a) * 2.3, 0.7 + Math.random(), Math.sin(a) * 2.3, 0.45, 0.95, 0.88, 0.78, 2);
        }
        wave(e.x, e.z, 0xfff0d8, 1);
      }
      e.sqv = (e.sqv || 0) + (-240 * e.sq - 17 * (e.sqv || 0)) * Math.min(dt, 0.03);
      e.sq = Math.max(-0.2, Math.min(0.24, e.sq + e.sqv * dt));
      const vy = air ? (y - (e.py || 0)) / Math.max(dt, 1e-3) : 0; /* يتمدد وهو طالع وينضغط وهو نازل */
      e.py = y;
      e.sv = (e.sv || 0) + (Math.max(-0.07, Math.min(0.13, vy * 0.016)) - (e.sv || 0)) * Math.min(1, dt * 14);
      /* الضربة: القفاز ينطلق ويرجع */
      e.at = air ? (e.at || 0) + dt : 0;
      const ov = K.act(e, { p, air, ju: e.at / C.JT, pn: p.pn, ht: p.ht >= 0 && p.ht < 0.75 ? p.ht : -1, hs: 1 });
      c.arms.forEach((a) => a.hand.scale.setScalar((p.gl ? 1.5 : 1.08) * e.gl));
      /* المضروب: وميض، يميل لورا، ونجوم */
      const hit = p.ht >= 0 && p.ht < 0.9;
      e.sr.visible = false;
      e.bb.visible = !!p.sh || p.sv < 0.5;
      e.bb.material.uniforms.k.value = p.sv < 0.5 ? 1 - p.sv * 2 : 1;
      e.bb.scale.setScalar(p.sv < 0.5 ? 1 + p.sv * 2 : 1);
      e.cw.visible = !!p.cr;
      if (p.sp && e.sp > 1 && Math.random() < 0.7) sparks.put(e.x + rnd(0.25), 0.15 + Math.random() * 0.8, e.z + rnd(0.25), rnd(0.3), 0.3, rnd(0.3), 0.35, 1, 0.8, 0.1, 0);
      /* غبار خفيف ورا اللي يركض */
      if (!air && e.sp > 3.9 && Math.random() < dt * 16) K.cloud(e.x - Math.sin(e.h) * 0.3 + rnd(0.15), 0.1, e.z - Math.cos(e.h) * 0.3 + rnd(0.15), rnd(0.3), 0.45, rnd(0.3), 0.26, 0.5, { a: 0.32 });
      const w = p.win ? Math.abs(Math.sin(t * 6)) * 0.55 : 0;
            const hu = hit ? Math.min(1, p.ht / 0.62) : 1,
        tl = hu < 1 ? Math.sin(Math.pow(hu, 0.62) * Math.PI) * (p.hm ? 1 : 0.4) : 0,
        hp = hu < 1 ? Math.sin(Math.min(1, hu / 0.75) * Math.PI) * (p.hm ? 0.6 : 0.16) : 0;
      c.ring.visible = c.disc.visible = tl < 0.7;
      c.ring.rotation.x = c.disc.rotation.x = -Math.PI / 2 + tl; /* الحلقة تبقى مسطحة على الأرض */
      if (p.gh != null) e.h = lerpA(e.h, p.gh, 1 - Math.exp(-dt * 26));
      if (tl) e.h = Math.atan2(-p.hx, -p.hz); /* وجهه لليم اللي ضربه */
      c.root.position.set(e.x + Math.sin(e.h) * e.lun, y + w + hp, e.z + Math.cos(e.h) * e.lun);
      c.root.rotation.set(-tl, p.win ? t * 3 : e.h, 0, "YXZ");
      c.root.scale.set(CS * (1 + (e.sq - e.sv) * 0.6), CS * (1 - e.sq + e.sv), CS * (1 + (e.sq - e.sv) * 0.6));
      K.contact(e, p, e.x, y, e.z, e.h, CS, dt);
      /* الجري والقفز */
      CH.drive(THREE, c, { v: e.sp / CS, air, vy: vy / CS, hit: hit ? 0.3 * Math.max(0, 1 - p.ht / 0.7) : 0, win: p.win, gl: p.gl || p.gu < 0.4, ov }, dt);
      c.ring.position.y = (0.02 - y) / CS + 0.014;
      c.disc.position.y = (0.02 - y) / CS + 0.01;
      e.mk.position.set(e.x, y + 2.62 + (p.me ? Math.sin(t * 5) * 0.07 : 0), e.z);
      e.mk.quaternion.copy(camera.quaternion);
    }
    /* ---- الكاميرا: الساحة كاملة دايمًا، والجوال العمودي من زاوية أعلى ---- */
    let W = 0,
      H = 0;
    const cam0 = new THREE.Vector3(),
      look = new THREE.Vector3();
    function resize() {
      const w = canvas.clientWidth || 300,
        h = canvas.clientHeight || 200;
      if (w === W && h === H) return;
      W = w;
      H = h;
      K.resize(w, h);
      camera.aspect = w / h;
      const tall = camera.aspect < 1;
      const el = ((tall ? 56 : 38) * Math.PI) / 180;
      look.set(0, 0, tall ? 1.5 : 0.75);
      /* أصغر مسافة تدخل فيها كل حدود الساحة بالشاشة */
      const pts = [];
      for (let i = 0; i < 24; i++) {
        const a = (i / 24) * TAU,
          d = C.R + (tall ? 0.35 : 0.6);
        pts.push(new THREE.Vector3(Math.cos(a) * d, Math.sin(a) < 0 ? 1.6 : 0.6, Math.sin(a) * d));
      }
      const q = new THREE.Vector3();
      for (let d = 14; d < 70; d += 0.4) {
        camera.position.set(0, Math.sin(el) * d, look.z + Math.cos(el) * d);
        camera.lookAt(look);
        camera.updateMatrixWorld();
        camera.updateProjectionMatrix();
        if (pts.every((p) => (q.copy(p).project(camera), Math.abs(q.x) < 0.99 && q.y < (tall ? 0.95 : 0.93) && q.y > (tall ? -0.98 : -0.99)))) break;
      }
      cam0.copy(camera.position);
      const cd = cam0.length();
      scene.fog.near = cd + 4;
      scene.fog.far = cd + 36;
    }
    let ang = 0;
    function update(s) {
      const dt = s.dt,
        t = performance.now() / 1000;
      resize();
      uT.value = (uT.value + dt * (0.8 + s.f.w / 130)) % 1000;
      warnK += ((s.warn ? 1 : 0) - warnK) * Math.min(1, dt * 18);
      uHot.value = Math.min(1, s.f.w / C.WEND) * 0.8 + warnK * 0.9;
      ang = s.f.a;
      hub.rotation.y = -ang;
      const wb = warnK * (RM ? 0.3 : 1);
      hub.position.set(rnd(0.05) * wb, 0, rnd(0.05) * wb);
      hotM.color.setRGB(1, 0.55 + warnK * 0.4, 0.1 + warnK * 0.6).multiplyScalar(K.post ? 2.2 : 1);
      topF.scale.setScalar(0.7 + uHot.value * 0.7 + warnK * 0.8);
      armsG.forEach((A, i) => {
        const q = s.arms[i];
        A.g.visible = !!q;
        hotL[i].intensity = q ? 6 + uHot.value * 8 : 0;
        if (!q) return;
        A.g.rotation.y = -(ang + q[0]);
        A.inn.scale.x = q[1] / C.BL;
        /* الترنّح: يطلع وينزل بميلان وتموّج، أزرق وهو فوق، ومنطفي وقت الحركة */
        const H = (s.lift && s.lift[i]) || { h: C.BY, on: 1, hi: 0, warn: 0 },
          hv = (H.h - (A.lh == null ? H.h : A.lh)) / Math.max(dt, 1e-3);
        A.lh = H.h;
        A.k = (A.k == null ? 1 : A.k) + ((H.on ? 1 : 0.12) - (A.k == null ? 1 : A.k)) * Math.min(1, dt * 18);
        A.b = (A.b || 0) + (H.hi - (A.b || 0)) * Math.min(1, dt * 12);
        A.tl = (A.tl || 0) + (Math.max(-0.16, Math.min(0.16, hv * 0.018)) - (A.tl || 0)) * Math.min(1, dt * 10);
        A.lf.position.y = H.h - C.BY + (H.warn ? Math.sin(t * 46) * 0.045 : 0);
        A.lf.rotation.z = RM ? 0 : A.tl;
        A.hm.uniforms.k.value = A.k;
        A.hm.uniforms.b.value = A.b;
        A.gl.material.color.setRGB(1 - A.b * 0.75, 1 - A.b * 0.45, 1 + A.b);
        A.gl.material.opacity = (0.26 + uHot.value * 0.2) * A.k;
        hotL[i].color.setRGB(1 - A.b * 0.8, 0.42, 0.12 + A.b * 0.9);
        hotL[i].intensity *= A.k;
        const a = ang + q[0];
        hotL[i].position.set(Math.cos(a) * 5 * (q[1] / C.BL), 1.1, Math.sin(a) * 5 * (q[1] / C.BL));
        hotL[i].position.y = H.h + 0.6;
        /* شرر ورا الذراع */
        const n = (mob ? 14 : 34) * dt * (0.5 + uHot.value);
        for (let j = 0; j < n || Math.random() < n - Math.floor(n); j++) {
          if (j > 3) break;
          const d = 1.2 + Math.random() * (q[1] - 1.2);
          sparks.put(Math.cos(a) * d, H.h + 0.1, Math.sin(a) * d, Math.sin(a) * 1.4 + rnd(0.5), 1.2 + Math.random() * 1.8, -Math.cos(a) * 1.4 + rnd(0.5), 0.35 + Math.random() * 0.5, 1, 0.5 + Math.random() * 0.4, 0.12, 2);
        }
      });
      arrG.rotation.y = -t * 0.5;
      arr.material.opacity = 0.75 + Math.sin(t * 4) * 0.2;
      const ids = new Set();
      s.P.forEach((p) => {
        ids.add(p.id);
        drawP(p, dt, t);
      });
      ents.forEach((e, id) => {
        if (ids.has(id)) return;
        scene.remove(e.c.root, e.mk);
        ents.delete(id);
      });
      drawItems(s.items || [], t);
      sparks.step(dt);
      dust.step(dt);
      if (shake) K.shake(shake * 0.7), (shake = 0);
      camera.position.copy(cam0);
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
  window.FIRE3D = { create };
})();
