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
    const renderer = new THREE.WebGLRenderer({ canvas, antialias: !mob, powerPreference: "high-performance" });
    let pr = Math.min(window.devicePixelRatio || 1, mob ? 1.6 : 2);
    renderer.setPixelRatio(pr);
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.12;
    renderer.shadowMap.enabled = true;
    renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    const scene = new THREE.Scene();
    scene.background = new THREE.Color(0x140710);
    scene.fog = new THREE.Fog(0x2a0d10, 26, 60);
    const camera = new THREE.PerspectiveCamera(34, 1, 0.1, 120);
    scene.add(new THREE.HemisphereLight(0xfff0e2, 0x6a3020, 1.35));
    const sun = new THREE.DirectionalLight(0xffe9cc, 1.9);
    sun.position.set(-7, 17, 7);
    sun.castShadow = true;
    sun.shadow.mapSize.set(mob ? 1024 : 2048, mob ? 1024 : 2048);
    Object.assign(sun.shadow.camera, { left: -10.5, right: 10.5, top: 10.5, bottom: -10.5, near: 4, far: 36 });
    sun.shadow.bias = -0.0006;
    sun.shadow.normalBias = 0.03;
    scene.add(sun);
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
    const gold = std(0xe2a23a, { metalness: 0.55, roughness: 0.32, emissive: 0x5a2c00, emissiveIntensity: 0.5 }),
      stone = std(0x43353b, { roughness: 0.9, flatShading: true }),
      dark = std(0x2f2529, { roughness: 0.85 }),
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
      const f = new THREE.Mesh(new THREE.CircleGeometry(C.R, 96), new THREE.MeshStandardMaterial({ map: t, roughness: 0.82 }));
      f.rotation.x = -Math.PI / 2;
      f.receiveShadow = true;
      scene.add(f);
    }
    /* ---- السور: حجارة داكنة وشريط مضيء ---- */
    {
      const nB = 48,
        im = new THREE.InstancedMesh(new THREE.BoxGeometry(1.2, 0.75, 0.72), stone, nB),
        cap = new THREE.InstancedMesh(new THREE.BoxGeometry(1.26, 0.2, 0.86), std(0x57444a, { flatShading: true, roughness: 0.85 }), nB),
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
          fragmentShader: `uniform float t;varying vec2 v;${NOISE}void main(){vec2 p=v*.34;float a=fb(p+vec2(t*.05,-t*.03)),b=fb(p*1.9-vec2(t*.04)+a*2.);float k=smoothstep(.56,.78,b);vec3 c=mix(vec3(.055,.018,.024),vec3(.78,.17,.02),k);c+=vec3(.8,.4,.08)*smoothstep(.72,.9,b);float f=smoothstep(44.,13.,length(v));gl_FragColor=vec4(mix(vec3(.05,.014,.02),c,f),1.);}`,
        }),
      );
      lv.rotation.x = -Math.PI / 2;
      lv.position.y = -3.3;
      scene.add(lv);
      const r = rng(21),
        rk = new THREE.InstancedMesh(new THREE.DodecahedronGeometry(1, 0), std(0x3a2a30, { flatShading: true, roughness: 1 }), 46),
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
      uniforms: { t: uT, hot: uHot },
      vertexShader: "varying vec2 v;varying vec3 nn;void main(){v=uv;nn=normalize(normalMatrix*normal);gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}",
      fragmentShader: `uniform float t,hot;varying vec2 v;varying vec3 nn;${NOISE}void main(){vec2 p=vec2(v.x*5.,v.y*16.-t*(2.2+hot*3.));float a=fb(p),b=fb(p*vec2(1.3,1.9)+a*2.4+t*.5);vec3 c=mix(vec3(.82,.07,.01),vec3(1.,.42,.04),smoothstep(.25,.55,b));c=mix(c,vec3(1.,.9,.38),smoothstep(.55,.78,b));c*=.75+.55*pow(max(nn.z,0.),1.5);gl_FragColor=vec4(c*(1.15+hot*.35),1.);}`,
    });
    const haloM = new THREE.ShaderMaterial({
      transparent: true,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
      uniforms: { t: uT, hot: uHot },
      vertexShader: "varying vec2 v;varying vec3 nn;void main(){v=uv;nn=normalize(normalMatrix*normal);gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}",
      fragmentShader: `uniform float t,hot;varying vec2 v;varying vec3 nn;${NOISE}void main(){float f=fb(vec2(v.x*7.,v.y*13.-t*4.));float e=pow(max(nn.z,0.),2.2);float a=e*(.18+f*.42)*(.75+hot*.5)*smoothstep(0.,.04,v.y)*smoothstep(1.,.96,v.y);gl_FragColor=vec4(vec3(1.,.36,.05)*a,a);}`,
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
        inn = new THREE.Group();
      g.add(inn);
      scene.add(g);
      const L = C.BL - 0.7;
      const cyl = (rr, m, sh) => {
        const ge = new THREE.CylinderGeometry(rr, rr, L, 18, 1, true);
        ge.rotateZ(-Math.PI / 2);
        ge.translate(0.7 + L / 2, 0, 0);
        const e = new THREE.Mesh(ge, m);
        e.position.y = C.BY;
        e.castShadow = !!sh;
        inn.add(e);
        return e;
      };
      cyl(C.BR + 0.03, barM, 1);
      cyl(C.BR + 0.24, haloM).renderOrder = 4;
      const cp = (x, w, rr, m) => {
        const e = new THREE.Mesh(new THREE.CylinderGeometry(rr, rr, w, 20), m);
        e.rotation.z = Math.PI / 2;
        e.position.set(x, C.BY, 0);
        e.castShadow = true;
        inn.add(e);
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
      return { g, inn, gl };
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
    const dot = (() => {
      const c = document.createElement("canvas");
      c.width = c.height = 64;
      const x = c.getContext("2d"),
        g = x.createRadialGradient(32, 32, 0, 32, 32, 32);
      g.addColorStop(0, "#fff");
      g.addColorStop(0.4, "rgba(255,255,255,.5)");
      g.addColorStop(1, "rgba(255,255,255,0)");
      x.fillStyle = g;
      x.fillRect(0, 0, 64, 64);
      return new THREE.CanvasTexture(c);
    })();
    function pool(n, size, bl) {
      const g = new THREE.BufferGeometry(),
        P = new Float32Array(n * 3).fill(-99),
        K = new Float32Array(n * 3),
        V = Array.from({ length: n }, () => null);
      g.setAttribute("position", new THREE.BufferAttribute(P, 3));
      g.setAttribute("color", new THREE.BufferAttribute(K, 3));
      const m = new THREE.Points(g, new THREE.PointsMaterial({ map: dot, size, vertexColors: true, transparent: true, depthWrite: false, blending: bl ? THREE.AdditiveBlending : THREE.NormalBlending, opacity: bl ? 1 : 0.55 }));
      m.frustumCulled = false;
      m.renderOrder = 6;
      scene.add(m);
      let i = 0;
      return {
        put(x, y, z, vx, vy, vz, life, r, gg, b, gr) {
          i = (i + 1) % n;
          P.set([x, y, z], i * 3);
          V[i] = { vx, vy, vz, life, l: life, c: [r, gg, b], gr };
        },
        step(dt) {
          for (let q = 0; q < n; q++) {
            const v = V[q];
            if (!v) continue;
            v.l -= dt;
            if (v.l <= 0) {
              V[q] = null;
              P[q * 3 + 1] = -99;
              continue;
            }
            v.vy -= v.gr * dt;
            P[q * 3] += v.vx * dt;
            P[q * 3 + 1] = Math.max(0.05, P[q * 3 + 1] + v.vy * dt);
            P[q * 3 + 2] += v.vz * dt;
            const k = bl ? v.l / v.life : 1;
            K.set([v.c[0] * k, v.c[1] * k, v.c[2] * k], q * 3);
          }
          g.attributes.position.needsUpdate = g.attributes.color.needsUpdate = true;
        },
      };
    }
    const sparks = pool(mob ? 110 : 240, 0.2, 1),
      dust = pool(mob ? 60 : 120, 0.5, 0);
    const rnd = (a) => (Math.random() - 0.5) * 2 * a;
    /* موجة صدمة على الأرض */
    const waves = Array.from({ length: 5 }, () => {
      const m = new THREE.Mesh(new THREE.RingGeometry(0.84, 1, 40), new THREE.MeshBasicMaterial({ transparent: true, opacity: 0, depthWrite: false, side: THREE.DoubleSide }));
      m.rotation.x = -Math.PI / 2;
      m.position.y = 0.05;
      m.userData.t = 9;
      scene.add(m);
      return m;
    });
    let wi = 0;
    const wave = (x, z, col, k) => {
      const w = waves[(wi = (wi + 1) % 5)];
      w.position.x = x;
      w.position.z = z;
      w.material.color.set(col);
      w.userData = { t: 0, k };
    };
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
    const CS = 1.32,
      { HIP, TOR, STANCE } = LA.RIG;
    const ents = new Map();
    function ent(p) {
      let e = ents.get(p.id);
      if (e) return e;
      const c = LA.buildChar(THREE, LA.AV2T[p.av] || "blueberry", p.col);
      c.gun.visible = false;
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
      mk.scale.setScalar(p.me ? 1.25 : 0.85);
      /* تاج المتصدر */
      const cw = new THREE.Mesh(new THREE.PlaneGeometry(0.62, 0.93), new THREE.MeshBasicMaterial({ map: crT, transparent: true, depthTest: false, toneMapped: false }));
      cw.position.set(0, 0.62, 0.02);
      cw.renderOrder = 9;
      mk.add(cw);
      /* القفاز: يطلع مع الضربة، ويبقى كبير لو معه القفاز الكبير */
      const gv = new THREE.Group();
      const gm = std(p.gl ? 0xff2a2a : 0xe0262e, { roughness: 0.35, emissive: 0x4a0000 });
      const g1 = new THREE.Mesh(new THREE.SphereGeometry(0.2, 18, 14), gm);
      g1.scale.set(1, 0.92, 1.2);
      const g2 = new THREE.Mesh(new THREE.SphereGeometry(0.09, 12, 10), gm);
      g2.position.set(0.17, 0.05, -0.02);
      const g3 = new THREE.Mesh(new THREE.CylinderGeometry(0.13, 0.15, 0.13, 16), std(0xffffff));
      g3.rotation.x = Math.PI / 2;
      g3.position.z = -0.25;
      gv.add(g1, g2, g3);
      gv.traverse((o) => (o.castShadow = true));
      c.root.add(gv);
      /* فقاعة الدرع */
      const bb = new THREE.Mesh(new THREE.SphereGeometry(0.82, 24, 18), new THREE.ShaderMaterial({ transparent: true, depthWrite: false, blending: THREE.NormalBlending, uniforms: { t: uT, k: { value: 1 } }, vertexShader: "varying vec3 nn;void main(){nn=normalize(normalMatrix*normal);gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}", fragmentShader: "uniform float t,k;varying vec3 nn;void main(){float f=pow(1.-abs(nn.z),1.6);gl_FragColor=vec4(mix(vec3(.1,.5,1.),vec3(.75,.95,1.),f),(f*.85+.12+.05*sin(t*6.))*k);}" }));
      bb.position.y = 0.72;
      bb.renderOrder = 7;
      c.root.add(bb);
      /* نجوم الدوخة */
      const sr = new THREE.Group();
      for (let i = 0; i < 4; i++) {
        const q = new THREE.Sprite(new THREE.SpriteMaterial({ map: starT, depthTest: false, toneMapped: false }));
        q.scale.setScalar(0.3);
        q.position.set(Math.cos((i * TAU) / 4) * 0.5, 0, Math.sin((i * TAU) / 4) * 0.5);
        q.renderOrder = 9;
        sr.add(q);
      }
      sr.position.y = 1.5;
      c.root.add(sr);
      scene.add(mk);
      e = { c, mk, cw, gv, bb, sr, x: p.x, z: p.z, h: Math.atan2(-p.x, -p.z), ph: 0, sp: 0, y: 0, vy: 0, sq: 0, dk: 0 };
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
        c.root.visible = e.mk.visible = true;
        c.root.rotation.set(0, 0, 0);
        c.root.scale.setScalar(CS);
        Object.values(c.mats).forEach((m) => m._c && m.color.copy(m._c));
        e.x = p.x;
        e.z = p.z;
      }
      if (p.dead) {
        const k = p.k;
        if (!e.dk) {
          e.dk = 1;
          e.kx = -Math.sin(p.a);
          e.kz = Math.cos(p.a); /* يطير مع اتجاه الذراع */
          if (k < 1.5) {
            for (let i = 0; i < (mob ? 22 : 44); i++) sparks.put(p.x + rnd(0.3), 0.4 + Math.random() * 0.8, p.z + rnd(0.3), e.kx * 3 + rnd(3), 2 + Math.random() * 5, e.kz * 3 + rnd(3), 0.5 + Math.random() * 0.6, 1, 0.45 + Math.random() * 0.4, 0.1, 11);
            for (let i = 0; i < 12; i++) dust.put(p.x + rnd(0.4), 0.3, p.z + rnd(0.4), rnd(1.2), 1 + Math.random() * 1.4, rnd(1.2), 0.9, 0.25, 0.2, 0.2, -0.4);
            wave(p.x, p.z, 0xff7a1e, 2.4);
            if (!RM) shake = p.me ? 0.5 : 0.25;
          }
          Object.values(c.mats).forEach((m) => {
            if (!m.color) return;
            m._c = m._c || m.color.clone();
            m.color.multiplyScalar(0.28);
          });
        }
        const u = Math.min(1, k / 0.75);
        const x = p.x + e.kx * u * 2.1,
          z = p.z + e.kz * u * 2.1;
        c.root.position.set(x, Math.sin(u * Math.PI) * 1.5 + (u >= 1 ? 0.12 : 0), z);
        c.root.rotation.set(-1.45 * u, Math.atan2(-e.kx, -e.kz), 0, "YXZ");
        const f = Math.max(0, Math.min(1, (k - 1.5) / 0.6));
        c.root.scale.setScalar(CS * (1 - f));
        c.root.visible = f < 1;
        e.mk.visible = e.gv.visible = e.bb.visible = e.sr.visible = false;
        if (k > 0.7 && k < 1.6 && Math.random() < 0.3) dust.put(x + rnd(0.3), 0.3, z + rnd(0.3), rnd(0.2), 1, rnd(0.2), 0.8, 0.2, 0.17, 0.17, -0.3);
        return;
      }
      const k = p.me ? 1 : 1 - Math.exp(-dt * 12);
      const nx = e.x + (p.x - e.x) * k,
        nz = e.z + (p.z - e.z) * k;
      const v = Math.hypot(nx - e.x, nz - e.z) / Math.max(dt, 1e-3);
      e.x = nx;
      e.z = nz;
      e.sp += (Math.min(4, v) - e.sp) * Math.min(1, dt * 12);
      if (p.h != null) e.h = lerpA(e.h, p.h, 1 - Math.exp(-dt * 14));
      const y = p.y || 0,
        air = y > 0.001;
      if (air && !e.air) {
        e.air = 1;
        e.sq = -0.16;
        for (let i = 0; i < 7; i++) {
          const a = (i / 7) * TAU;
          dust.put(e.x, 0.12, e.z, Math.cos(a) * 1.5, 0.5, Math.sin(a) * 1.5, 0.35, 0.86, 0.78, 0.68, 0);
        }
      } else if (!air && e.air) {
        e.air = 0;
        e.sq = 0.24;
        for (let i = 0; i < 12; i++) {
          const a = (i / 12) * TAU + rnd(0.2);
          dust.put(e.x, 0.1, e.z, Math.cos(a) * 2.3, 0.7 + Math.random(), Math.sin(a) * 2.3, 0.45, 0.95, 0.88, 0.78, 2);
        }
        wave(e.x, e.z, 0xfff0d8, 1);
      }
      e.sq *= Math.exp(-dt * 11);
      const vy = air ? (y - (e.py || 0)) / Math.max(dt, 1e-3) : 0; /* يتمدد وهو طالع وينضغط وهو نازل */
      e.py = y;
      e.sv = (e.sv || 0) + (Math.max(-0.07, Math.min(0.13, vy * 0.016)) - (e.sv || 0)) * Math.min(1, dt * 14);
      /* الضربة: القفاز ينطلق ويرجع */
      const pk = p.pn >= 0 && p.pn < 0.34 ? Math.sin(Math.min(1, p.pn / 0.34) * Math.PI) : 0,
        big = p.gl || p.gu < 0.4;
      e.gv.visible = pk > 0 || !!p.gl;
      e.gv.position.set(0.16 * (1 - pk), 0.78, 0.42 + pk * 0.75);
      e.gv.scale.setScalar(big ? 1.9 : 1.25);
      /* المضروب: وميض، يميل لورا، ونجوم */
      const hit = p.ht >= 0 && p.ht < 0.9;
      if (p.ht >= 0 && p.ht < 0.3 && !e.hz) {
        e.hz = 1;
        for (let i = 0; i < (p.hm ? 26 : 14); i++) sparks.put(e.x, 0.9, e.z, p.hx * 3 + rnd(3.4), 1 + Math.random() * 3.5, p.hz * 3 + rnd(3.4), 0.4 + Math.random() * 0.3, 1, 0.9, 0.35, 9);
        wave(e.x, e.z, 0xffffff, p.hm ? 2 : 1.2);
        if (!RM) shake = Math.max(shake, p.me ? 0.3 : p.hm ? 0.2 : 0.08);
      } else if (p.ht > 0.4) e.hz = 0;
      if (hit && p.ht < 0.45 && Math.random() < 0.6) dust.put(e.x + rnd(0.2), 0.1, e.z + rnd(0.2), rnd(0.5), 0.6, rnd(0.5), 0.4, 0.9, 0.82, 0.72, 0);
      e.sr.visible = hit;
      e.sr.rotation.y = t * 7;
      e.bb.visible = !!p.sh || p.sv < 0.5;
      e.bb.material.uniforms.k.value = p.sv < 0.5 ? 1 - p.sv * 2 : 1;
      e.bb.scale.setScalar(p.sv < 0.5 ? 1 + p.sv * 2 : 1);
      e.cw.visible = !!p.cr;
      if (p.sp && e.sp > 1 && Math.random() < 0.7) sparks.put(e.x + rnd(0.25), 0.15 + Math.random() * 0.8, e.z + rnd(0.25), rnd(0.3), 0.3, rnd(0.3), 0.35, 1, 0.8, 0.1, 0);
      const w = p.win ? Math.abs(Math.sin(t * 6)) * 0.55 : 0;
      c.root.position.set(e.x, y + w, e.z);
      const tl = hit && p.ht < 0.5 ? Math.sin((p.ht / 0.5) * Math.PI) * 0.55 : 0;
      c.ring.visible = c.disc.visible = tl < 0.1;
      if (tl) e.h = Math.atan2(-p.hx, -p.hz); /* وجهه لليم اللي ضربه */
      c.root.rotation.set(-tl, p.win ? t * 3 : e.h, 0, "YXZ");
      c.root.scale.set(CS * (1 + (e.sq - e.sv) * 0.6), CS * (1 - e.sq + e.sv), CS * (1 + (e.sq - e.sv) * 0.6));
      /* الجري والقفز */
      const vl = e.sp / CS,
        am = air ? 0 : Math.min(1, vl / 0.6),
        stride = 0.22 + 0.34 * Math.min(1, vl / 2.4);
      e.ph += (dt * STANCE * vl) / stride;
      const bob = (Math.cos(e.ph * Math.PI * 4) * 0.03 - 0.03) * am;
      c.hips.position.y = HIP + bob;
      c.legs.forEach((g, i) => {
        if (air) {
          g.hip.rotation.x = i ? -1.15 : -0.75;
          g.knee.rotation.x = i ? 1.75 : 1.35;
          g.foot.rotation.x = 0.2;
        } else {
          g.h = HIP + bob;
          LA.poseLeg(g, e.ph + i * 0.5, stride * am, 0.17 * am);
        }
      });
      c.torso.position.y = TOR + bob + Math.sin(t * 2.4 + e.x) * 0.012;
      c.torso.rotation.x = air ? 0.1 : 0.16 * am;
      c.torso.rotation.z = Math.sin(e.ph * TAU) * 0.06 * am;
      c.arms.forEach((a, i) => (a.rotation.x = air || p.win ? -1.5 : 0.5 + Math.sin(e.ph * TAU + i * Math.PI) * 0.8 * am));
      if (pk) c.arms.forEach((a) => (a.rotation.x = -1.5 * pk));
      c.ring.position.y = (0.02 - y) / CS + 0.02;
      c.disc.position.y = (0.02 - y) / CS + 0.015;
      e.mk.position.set(e.x, y + 2.28 + (p.me ? Math.sin(t * 5) * 0.07 : 0), e.z);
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
      renderer.setSize(w, h, false);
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
    const Q = { t: 0, n: 0 };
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
      hotM.color.setRGB(1, 0.55 + warnK * 0.4, 0.1 + warnK * 0.6);
      topF.scale.setScalar(0.7 + uHot.value * 0.7 + warnK * 0.8);
      armsG.forEach((A, i) => {
        const q = s.arms[i];
        A.g.visible = !!q;
        hotL[i].intensity = q ? 6 + uHot.value * 8 : 0;
        if (!q) return;
        A.g.rotation.y = -(ang + q[0]);
        A.inn.scale.x = q[1] / C.BL;
        A.gl.material.opacity = 0.26 + uHot.value * 0.2;
        const a = ang + q[0];
        hotL[i].position.set(Math.cos(a) * 5 * (q[1] / C.BL), 1.1, Math.sin(a) * 5 * (q[1] / C.BL));
        /* شرر ورا الذراع */
        const n = (mob ? 14 : 34) * dt * (0.5 + uHot.value);
        for (let j = 0; j < n || Math.random() < n - Math.floor(n); j++) {
          if (j > 3) break;
          const d = 1.2 + Math.random() * (q[1] - 1.2);
          sparks.put(Math.cos(a) * d, C.BY + 0.1, Math.sin(a) * d, Math.sin(a) * 1.4 + rnd(0.5), 1.2 + Math.random() * 1.8, -Math.cos(a) * 1.4 + rnd(0.5), 0.35 + Math.random() * 0.5, 1, 0.5 + Math.random() * 0.4, 0.12, 2);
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
      waves.forEach((w) => {
        const u = w.userData;
        u.t += dt / 0.45;
        w.visible = u.t < 1;
        if (w.visible) w.scale.setScalar(0.4 + u.t * 1.5 * u.k), (w.material.opacity = (1 - u.t) * 0.7);
      });
      shake *= Math.exp(-dt * 6);
      camera.position.set(cam0.x + rnd(shake * 0.4), cam0.y + rnd(shake * 0.4), cam0.z);
      renderer.render(scene, camera);
      /* الجهاز ما يلحق: نخفف الدقة ثم الظلال */
      Q.t += dt;
      Q.n++;
      if (Q.t > 1.5) {
        const fps = Q.n / Q.t;
        Q.t = Q.n = 0;
        if (fps < 40 && !document.hidden) {
          if (pr > 0.75) renderer.setPixelRatio((pr = Math.max(0.75, pr * 0.82))), renderer.setSize(W, H, false);
          else if (renderer.shadowMap.enabled && fps < 28) {
            sun.castShadow = false;
            renderer.shadowMap.enabled = false;
          }
        }
      }
    }
    return {
      update,
      renderer,
      scene,
      camera,
      dispose() {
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
