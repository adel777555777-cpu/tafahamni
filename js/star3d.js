/* =====================================================================
   رحلة النجوم — عالم الخريطة ثلاثي الأبعاد (Three.js r158)
   · جزيرة متصلة بخمس مناطق (غابة، قلعة، جليد، سوق، بركان) وبحيرة وشلال وجسور.
   · المجسمات: KayKit بواسطة Kay Lousberg (رخصة CC0) داخل tex/star_kit.bin.
   · الإخراج: كاميرا لكل لحظة (رمي، مشي، تقاطع، شراء نجمة، حدث، نهاية)، والشخصية هي البطلة.
   كل الحركات محسوبة من طوابع وقت الهوست، فكل الأجهزة تشوف نفس الشي.
   ===================================================================== */
(function () {
  "use strict";
  const TAU = Math.PI * 2,
    cl = (v, a, b) => Math.max(a, Math.min(b, v)),
    sm = (a, b, x) => ((x = cl((x - a) / (b - a), 0, 1)), x * x * (3 - 2 * x)),
    mix = (a, b, k) => a + (b - a) * k,
    back = (u) => 1 + 2.7 * Math.pow(u - 1, 3) + 1.7 * Math.pow(u - 1, 2); /* وصول مع تجاوز بسيط */
  const HIT = 620; /* لحظة ضرب المكعب من بداية الرمية */
  const YK = 1.7,
    WL = -1.35,
    CS = 2.2; /* مقاس الشخصيات */
  function rng(s) {
    return () => ((s = (s + 0x6d2b79f5) | 0), (s = Math.imul(s ^ (s >>> 15), 1 | s)), (s ^= s + Math.imul(s ^ (s >>> 7), 61 | s)), ((s ^ (s >>> 14)) >>> 0) / 4294967296);
  }
  /* ---------------- حزمة المجسمات ---------------- */
  let kitP = null;
  function load() {
    if (kitP) return kitP;
    const b = "?v=" + (window.TFM_BUILD || "1");
    const img = new Promise((ok, no) => {
      const i = new Image();
      i.onload = () => ok(i);
      i.onerror = no;
      i.src = "tex/star_kit.webp" + b;
    });
    /* المنحوتات: الوحش وبائع النجوم (ألوان وتظليل على الرؤوس) */
    const cast = fetch("tex/star_cast.bin" + b)
      .then((r) => (r.ok ? r.arrayBuffer() : null))
      .then((buf) => {
        if (!buf) return {};
        const n = new DataView(buf).getUint32(0, true), H = JSON.parse(new TextDecoder().decode(new Uint8Array(buf, 4, n))), o = 4 + n, C = {};
        for (const k in H) {
          const [a, nv, ni, lo, hi, big, bi] = H[k], q = new Uint16Array(buf.slice(o + a, o + a + nv * 6)), pos = new Float32Array(nv * 3), c8 = new Uint8Array(buf, o + a + nv * 9, nv * 4), col = new Float32Array(nv * 3), em = new Float32Array(nv);
          for (let i = 0; i < nv * 3; i++) pos[i] = lo[i % 3] + (q[i] / 65535) * (hi[i % 3] - lo[i % 3]);
          for (let i = 0; i < nv; i++) {
            for (let j = 0; j < 3; j++) col[i * 3 + j] = Math.pow(c8[i * 4 + j] / 255, 2.2);
            em[i] = c8[i * 4 + 3] / 255;
          }
          C[k] = { pos, nor: new Int8Array(buf.slice(o + a + nv * 6, o + a + nv * 9)), col, em, idx: big ? new Uint32Array(buf.slice(o + bi, o + bi + ni * 4)) : new Uint16Array(buf.slice(o + bi, o + bi + ni * 2)) };
        }
        return C;
      })
      .catch(() => ({}));
    kitP = Promise.all([fetch("tex/star_kit.bin" + b).then((r) => (r.ok ? r.arrayBuffer() : Promise.reject(new Error("kit")))), img, cast])
      .then(([buf, im, C]) => {
        const n = new DataView(buf).getUint32(0, true),
          head = JSON.parse(new TextDecoder().decode(new Uint8Array(buf, 4, n))),
          o = 4 + n,
          G = {};
        for (const k in head) {
          const [a, nv, ni, lo, hi, bi] = head[k],
            q = new Uint16Array(buf.slice(o + a, o + a + nv * 6)),
            pos = new Float32Array(nv * 3);
          for (let i = 0; i < nv * 3; i++) pos[i] = lo[i % 3] + (q[i] / 65535) * Math.max(1e-6, hi[i % 3] - lo[i % 3]);
          const uq = new Uint16Array(buf.slice(o + a + nv * 6, o + a + nv * 10)),
            nq = new Int8Array(buf, o + a + nv * 10, nv * 3);
          G[k] = { pos, uv: Float32Array.from(uq, (v) => v / 65535), nor: Float32Array.from(nq, (v) => v / 127), idx: new Uint16Array(buf.slice(o + bi, o + bi + ni * 2)), lo, hi };
        }
        return { G, im, C };
      })
      .catch((e) => {
        kitP = null;
        console.warn("star kit", e);
        return { G: {}, im: null, C: {} };
      });
    return kitP;
  }

  function create(THREE, canvas, S, kit) {
    const TT = [];
    const mob = matchMedia("(pointer:coarse)").matches || Math.min(screen.width, screen.height) < 700,
      RM = matchMedia("(prefers-reduced-motion: reduce)").matches;
    const V3 = (x, y, z) => new THREE.Vector3(x, y, z);
    const NODES = S.NODES.map((n) => Object.assign({}, n, { y: n.y * YK + 0.35 })),
      L = S.L;
    const renderer = new THREE.WebGLRenderer({ canvas, antialias: false, powerPreference: "high-performance" });
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, mob ? 1.6 : 2));
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 0.62; /* للأجهزة الضعيفة (رسم مباشر بدون معالجة) */
    renderer.shadowMap.enabled = !mob;
    renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    const scene = new THREE.Scene();
    scene.fog = new THREE.Fog(0xbfe4ff, 90, 300);
    const camera = new THREE.PerspectiveCamera(36, 1, 0.4, 600);
    scene.add(new THREE.HemisphereLight(0xdcefff, 0x9a8a5a, 0.95));
    const sun = new THREE.DirectionalLight(0xffedc4, 2.75);
    sun.castShadow = !mob;
    sun.shadow.mapSize.set(2048, 2048);
    sun.shadow.bias = -0.0005;
    sun.shadow.normalBias = 0.05;
    Object.assign(sun.shadow.camera, { left: -17, right: 17, top: 17, bottom: -17, near: 1, far: 90 });
    scene.add(sun, sun.target);
    const rim = new THREE.DirectionalLight(0x9fd0ff, 0.7);
    rim.position.set(-20, 14, -24);
    scene.add(rim);
    const K = window.TFM_CINE(THREE, { renderer, scene, camera, mob, RM, sun, exposure: 0.84, bloom: 0.13, env: [0xe2f2ff, 3, 0xffe2b0, 1.6, 0x6aa8e0, 1, 0x4a6a5a] });
    const GL = K.glowC;
    const std = (o) => new THREE.MeshStandardMaterial(Object.assign({ roughness: 0.7, envMapIntensity: 0.7 }, o));
    const glow = (c, i, o) => new THREE.MeshBasicMaterial(Object.assign({ color: GL(c, i || 1.6), toneMapped: false }, o));
    const mesh = (g, m, x, y, z, p) => {
      const e = new THREE.Mesh(g, m);
      e.position.set(x || 0, y || 0, z || 0);
      e.castShadow = e.receiveShadow = !mob && !m.transparent && !m.isMeshBasicMaterial;
      (p || scene).add(e);
      return e;
    };
    const group = (x, y, z, p) => {
      const g = new THREE.Group();
      g.position.set(x || 0, y || 0, z || 0);
      (p || scene).add(g);
      return g;
    };
    const ctex = (w, h, f, o) => {
      const c = document.createElement("canvas");
      c.width = w;
      c.height = h;
      f(c.getContext("2d"), w, h);
      const t = new THREE.CanvasTexture(c);
      t.colorSpace = THREE.SRGBColorSpace;
      t.anisotropy = 8;
      TT.push(t);
      return Object.assign(t, o || {});
    };
    const NZ = `float h1(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453);}
float ns(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h1(i),h1(i+vec2(1,0)),f.x),mix(h1(i+vec2(0,1)),h1(i+vec2(1,1)),f.x),f.y);}
float fb(vec2 p){return ns(p)*.55+ns(p*2.13+3.)*.3+ns(p*4.41+7.)*.15;}
`;

    /* ---------------- الطريق: منحنى ناعم يمر بكل الخانات ---------------- */
    const EDGE = {};
    const prevOf = (i) => {
      for (let j = 0; j < NODES.length; j++) if (NODES[j].next.includes(i) && (i >= L || j < L)) return j;
      return i;
    };
    const cat = (p0, p1, p2, p3, t) => 0.5 * (2 * p1 + (p2 - p0) * t + (2 * p0 - 5 * p1 + 4 * p2 - p3) * t * t + (3 * p1 - p0 - 3 * p2 + p3) * t * t * t);
    /* نقطة على الطريق بين خانتين (f من 0 إلى 1) */
    function edge(a, b, f, out) {
      const k = a + ">" + b;
      let E = EDGE[k];
      if (!E) {
        const A = NODES[a],
          B = NODES[b],
          br = a >= L || b >= L,
          p = NODES[prevOf(a)],
          n = NODES[NODES[b].next[0]];
        E = EDGE[k] = [br && a < L ? { x: A.x * 2 - B.x, y: A.y, z: A.z * 2 - B.z } : p, A, B, br && b < L ? { x: B.x * 2 - A.x, y: B.y, z: B.z * 2 - A.z } : n];
      }
      out.x = cat(E[0].x, E[1].x, E[2].x, E[3].x, f);
      out.z = cat(E[0].z, E[1].z, E[2].z, E[3].z, f);
      out.y = mix(E[1].y, E[2].y, f * f * (3 - 2 * f));
      return out;
    }

    /* ---------------- تضاريس الجزيرة ---------------- */
    const HILL = { x: -13.5, z: -8 },
      ISLE = { x: 13.8, z: 9.6 },
      ISL2 = { x: 14, z: -10 },
      MON = { x: -0.4, z: 1.4 },
      CASTLE = { x: -44, z: -23 },
      VOLC = { x: 50, z: 4 };
    const line = [];
    for (let i = 0; i < L; i++) for (let k = 0; k < 5; k++) line.push(Object.assign(edge(i, (i + 1) % L, k / 5, {}), { t: i + k / 5 }));
    const ZC = { start: [0.22, 0.58, 0.07], forest: [0.14, 0.52, 0.06], castle: [0.27, 0.54, 0.10], ice: [0.86, 0.94, 1.0], market: [0.96, 0.78, 0.44], volcano: [0.34, 0.25, 0.30] };
    const zoneCol = (t) => {
      const i = Math.floor(t),
        f = sm(0.1, 0.9, t - i),
        a = ZC[NODES[i % L].zone],
        b = ZC[NODES[(i + 1) % L].zone];
      return [0, 1, 2].map((q) => mix(a[q], b[q], f));
    };
    const nz = (x, z, s) => K.f3(x * s + 40, z * s + 40, 3.7, 3) - 0.5;
    function near(x, z) {
      let bd = 1e9,
        b = null;
      for (const p of line) {
        const d = (p.x - x) * (p.x - x) + (p.z - z) * (p.z - z);
        if (d < bd) (bd = d), (b = p);
      }
      return [Math.sqrt(bd), b];
    }
    const inside = (x, z) => Math.pow(Math.abs(x) / S.RX, 2.66) + Math.pow(Math.abs(z) / S.RZ, 2.66) < 1;
    const blob = (x, z, c, r, soft) => 1 - sm(r - soft, r, Math.hypot(x - c.x, z - c.z) + nz(x, z, 0.35) * 2.4);
    function height(x, z) {
      const [d, p] = near(x, z),
        ins = inside(x, z),
        south = sm(5, 15, p.z),
        w = (ins ? 2.9 : mix(13.5, 3.6, south)) + nz(x, z, 0.16) * (ins ? 2.6 : mix(8, 3, south)),
        flat = sm(1.4, 3.6, d);
      const cliff = (e, s) => sm(-s, 0.35, e);
      let top = p.y - 0.06 + flat * (nz(x, z, 0.3) * 1.5 + (ins ? -0.12 : 0.15)),
        k = cliff(w - d, 0.75);
      let h = mix(-5, top, k),
        t = p.t;
      /* مدرّج سفلي يعطي الجرف طبقات */
      h = Math.max(h, mix(-5, Math.min(top - 1.2, p.y * 0.35 - 0.6), cliff(w + 1.1 + nz(x, z, 0.6) * 1.6 - d, 0.6)));
      const hill = blob(x, z, HILL, 6.6, 1.3);
      h = Math.max(h, mix(-5, 4 + nz(x, z, 0.4) * 0.7, hill), mix(-5, 1.4, blob(x, z, HILL, 8.0, 1)));
      h = Math.max(h, mix(-5, 0.6 + nz(x, z, 0.4) * 0.8, blob(x, z, ISLE, 5.6, 1)), mix(-5, 0.8 + nz(x, z, 0.4) * 0.8, blob(x, z, ISL2, 5.2, 1)), mix(-5, 0.9, blob(x, z, MON, 3.9, 0.9)));
      h = Math.max(h, mix(-5, 7 + nz(x, z, 0.2) * 0.8, blob(x, z, CASTLE, 13.5, 2)), mix(-5, 4.2, blob(x, z, CASTLE, 16, 1.6)), mix(-5, 1.8, blob(x, z, CASTLE, 18.2, 1.5)));
      h = Math.max(h, mix(-5, 0.9, blob(x, z, VOLC, 15.5, 2)));
      return [h, t, d, ins, hill];
    }
    const X0 = -66, X1 = 70, Z0 = -46, Z1 = 32, ST = mob ? 0.8 : 0.52;
    const NX = Math.round((X1 - X0) / ST) + 1, NZZ = Math.round((Z1 - Z0) / ST) + 1;
    const HM = new Float32Array(NX * NZZ);
    {
      const pos = new Float32Array(NX * NZZ * 3), col = new Float32Array(NX * NZZ * 3), idx = [];
      for (let j = 0, o = 0; j < NZZ; j++)
        for (let i = 0; i < NX; i++, o++) {
          const x = X0 + i * ST, z = Z0 + j * ST,
            [h, t, , ins, hill] = height(x, z);
          HM[o] = h;
          pos.set([x, h, z], o * 3);
          let c = zoneCol(t);
          if (ins && (hill > 0.05 || Math.hypot(x - ISLE.x, z - ISLE.z) < 7 || Math.hypot(x - MON.x, z - MON.z) < 5)) c = ZC.forest;
          if (ins && Math.hypot(x - ISL2.x, z - ISL2.z) < 6.5) c = ZC.market;
          if (Math.hypot(x - CASTLE.x, z - CASTLE.z) < 19) c = ZC.castle;
          if (Math.hypot(x - VOLC.x, z - VOLC.z) < 17) c = ZC.volcano;
          col.set(c, o * 3);
        }
      const skip = (a) => HM[a] < -4.6;
      for (let j = 0; j < NZZ - 1; j++)
        for (let i = 0; i < NX - 1; i++) {
          const a = j * NX + i, b = a + 1, c = a + NX, d = c + 1;
          if (skip(a) && skip(b) && skip(c) && skip(d)) continue;
          idx.push(a, c, b, b, c, d);
        }
      const g = new THREE.BufferGeometry();
      g.setAttribute("position", new THREE.BufferAttribute(pos, 3));
      g.setAttribute("color", new THREE.BufferAttribute(col, 3));
      g.setIndex(idx);
      g.computeVertexNormals();
      const m = std({ vertexColors: true, roughness: 0.92, envMapIntensity: 0.45 });
      m.onBeforeCompile = (s) => {
        s.vertexShader = "varying vec3 vWp,vWn;\n" + s.vertexShader.replace("#include <begin_vertex>", "#include <begin_vertex>\nvWp=position;vWn=normal;");
        s.fragmentShader =
          "varying vec3 vWp,vWn;\n" +
          NZ +
          s.fragmentShader
            .replace(
              "#include <color_fragment>",
              `#include <color_fragment>
vec3 gN=normalize(vWn);float g1=fb(vWp.xz*.55),g2=fb(vWp.xz*2.6+5.);
vec3 top=diffuseColor.rgb*(.72+g1*.42+g2*.22);top=mix(top,top*vec3(1.22,1.12,.7),smoothstep(.55,.75,g1)*.55);
float st=fb(vec2(dot(vWp.xz,vec2(.55,.42))*1.1,vWp.y*2.3)),bl=fb(vec2(vWp.x+vWp.z,vWp.y)*1.1+3.);
vec3 rk=mix(vec3(.16,.10,.13),vec3(.52,.34,.26),st*.62+bl*.42);rk*=.74+.42*smoothstep(-3.,3.,vWp.y);
rk*=1.-.45*smoothstep(.42,.5,abs(fract(vWp.y*.62+bl*.5)-.5));
float sl=smoothstep(.24,.38,1.-gN.y+(g2-.5)*.16);
vec3 sand=mix(vec3(.80,.64,.42),vec3(.62,.46,.34),g2);top=mix(sand,top,smoothstep(-.95,-.35,vWp.y+(g2-.5)*.5));
diffuseColor.rgb=mix(top,rk,sl);`,
            )
            .replace(
              "#include <normal_fragment_maps>",
              mob
                ? "#include <normal_fragment_maps>"
                : `#include <normal_fragment_maps>
{float e=.07;vec2 q=sl>.5?vec2(vWp.x+vWp.z,vWp.y*1.4)*1.7:vWp.xz*2.4;float n0=fb(q),nx=fb(q+vec2(e,0.)),ny=fb(q+vec2(0.,e));vec3 bp=vec3(n0-nx,0.,n0-ny)/e*mix(.16,.42,sl);normal=normalize(normal+(viewMatrix*vec4(bp,0.)).xyz);}`,
            );
      };
      const e = mesh(g, m);
      e.castShadow = false;
    }
    /* ارتفاع الأرض عند أي نقطة */
    const ground = (x, z) => {
      const u = cl((x - X0) / ST, 0, NX - 1.001), v = cl((z - Z0) / ST, 0, NZZ - 1.001), i = u | 0, j = v | 0, a = j * NX + i;
      return mix(mix(HM[a], HM[a + 1], u - i), mix(HM[a + NX], HM[a + NX + 1], u - i), v - j);
    };

    /* ---------------- البحر والبحيرة: عمق ورغوة حول الشط ---------------- */
    const uT = K.uT;
    {
      const d = new Uint8Array(NX * NZZ * 4);
      for (let i = 0; i < NX * NZZ; i++) d[i * 4] = cl((HM[i] + 5) / 5, 0, 1) * 255;
      const t = new THREE.DataTexture(d, NX, NZZ);
      t.magFilter = t.minFilter = THREE.LinearFilter;
      t.needsUpdate = true;
      TT.push(t);
      const m = new THREE.ShaderMaterial({
        uniforms: { hm: { value: t }, t: uT, uL: K.uL, fc: { value: new THREE.Color(0.70, 0.89, 1.0) }, cp: { value: V3() } },
        vertexShader: "varying vec3 w;void main(){w=(modelMatrix*vec4(position,1.)).xyz;gl_Position=projectionMatrix*viewMatrix*vec4(w,1.);}",
        fragmentShader: `uniform sampler2D hm;uniform float t,uL;uniform vec3 fc;varying vec3 w;${NZ}
void main(){vec2 u=(w.xz-vec2(${X0.toFixed(1)},${Z0.toFixed(1)}))/vec2(${(X1 - X0).toFixed(1)},${(Z1 - Z0).toFixed(1)});
float n=fb(w.xz*.45+vec2(t*.12,-t*.09)),n2=fb(w.xz*1.3-vec2(t*.2,t*.13));
float in1=step(0.,u.x)*step(u.x,1.)*step(0.,u.y)*step(u.y,1.);
float h=texture2D(hm,u+(n2-.5)*.006).r*5.-5.;float dp=mix(4.,clamp(${WL.toFixed(2)}-h,0.,4.),in1);
vec3 c=mix(vec3(.36,.93,.86),vec3(.05,.50,.82),smoothstep(.0,3.6,dp));c=mix(c,c*1.45+vec3(.03,.06,.08),smoothstep(.56,.72,n*.5+n2*.5));
float cv=smoothstep(.035,.0,abs(n2-.5)*(.6+n))*.55;c+=vec3(.22,.4,.46)*cv*smoothstep(4.2,.6,dp);
float f=smoothstep(.55,.12,dp+(n2-.5)*.5);float rr=smoothstep(.10,.0,abs(fract(dp*.95-t*.22+n*.5)-.5)-.02)*smoothstep(1.9,.5,dp);
c=mix(c,vec3(.93,.98,1.),max(f,rr*.55)*in1);
float gl=pow(smoothstep(.62,.86,fb(w.xz*vec2(2.6,.9)+vec2(t*.5,0.))),2.);c+=vec3(1.,.97,.88)*gl*.5*smoothstep(20.,-60.,w.z);
float ds=length(w-cameraPosition);c=mix(c,fc,smoothstep(75.,250.,ds));
gl_FragColor=vec4(uL>.5?pow(max(c,0.),vec3(2.2))*1.25:c,1.);}`,
      });
      const e = mesh(new THREE.PlaneGeometry(1000, 1000), m, 0, WL, 0);
      e.rotation.x = -Math.PI / 2;
      e.castShadow = e.receiveShadow = false;
      m.userData.raw = 1;
    }

    /* ---------------- السماء ---------------- */
    {
      const m = new THREE.ShaderMaterial({
        side: THREE.BackSide,
        depthWrite: false,
        uniforms: { t: uT, uL: K.uL },
        vertexShader: "varying vec3 d;void main(){d=position;vec4 p=projectionMatrix*viewMatrix*vec4(position+cameraPosition,1.);gl_Position=p.xyww;}",
        fragmentShader: `uniform float t,uL;varying vec3 d;${NZ}
void main(){vec3 n=normalize(d);float y=n.y;
vec3 c=mix(vec3(.80,.94,1.),vec3(.44,.78,1.),smoothstep(-.02,.16,y));c=mix(c,vec3(.16,.52,.95),smoothstep(.12,.42,y));c=mix(c,vec3(.06,.32,.80),smoothstep(.35,.9,y));
c=mix(vec3(.70,.89,1.),c,smoothstep(-.04,.015,y));
vec2 q=vec2(atan(n.x,-n.z)*2.,y*5.);float cl=fb(q*vec2(1.1,1.7)+vec2(t*.008,0.));c=mix(c,vec3(1.),smoothstep(.5,.72,cl)*smoothstep(.6,.08,y)*smoothstep(-.02,.06,y)*.85);
vec3 md=normalize(vec3(-.34,.42,-1.));float mm=dot(n,md);c+=vec3(1.,.93,.72)*pow(max(mm,0.),60.)*.4;c=mix(c,vec3(1.,.98,.86),smoothstep(.9958,.9966,mm));
gl_FragColor=vec4(uL>.5?pow(max(c,0.),vec3(2.2))*1.35:c,1.);}`,
      });
      m.userData.raw = 1;
      const e = mesh(new THREE.SphereGeometry(200, 32, 20), m);
      e.frustumCulled = false;
      e.renderOrder = -10;
      e.castShadow = e.receiveShadow = false;
    }

    /* ---------------- المجسمات: كلها تندمج بعدة قطع (أوامر رسم قليلة) ---------------- */
    const G = (kit && kit.G) || {};
    let atlas = null;
    if (kit && kit.im) {
      atlas = new THREE.Texture(kit.im);
      atlas.colorSpace = THREE.SRGBColorSpace;
      atlas.flipY = false;
      atlas.needsUpdate = true;
      TT.push(atlas);
    }
    const kitM = std({ map: atlas, roughness: 0.78, envMapIntensity: 0.6 });
    kitM.onBeforeCompile = (s) => {
      s.vertexShader = "attribute vec4 aT;attribute float aB;varying vec4 vT;varying float vB;varying vec3 vWp;\n" + s.vertexShader.replace("#include <begin_vertex>", "#include <begin_vertex>\nvT=aT;vB=aB;vWp=position;");
      s.fragmentShader = "varying vec4 vT;varying float vB;varying vec3 vWp;\n" + NZ + s.fragmentShader.replace("#include <map_fragment>", "#include <map_fragment>\nfloat lm=dot(diffuseColor.rgb,vec3(.3,.55,.15));diffuseColor.rgb=mix(diffuseColor.rgb,vT.rgb*(.55+lm*1.1),vT.a);float gr=fb(vec2(vWp.x+vWp.z*.7,vWp.y*1.6)*1.5);diffuseColor.rgb*=(.80+.36*gr)*mix(.5,1.,smoothstep(-.1,1.5,vB))*(.94+.14*smoothstep(0.,9.,vB));");
    };
    const occ = [],
      PUT = [];
    const tmpM = new THREE.Matrix4(), tmpQ = new THREE.Quaternion(), tmpE = new THREE.Euler();
    /* مكان بالنسبة لخانة: d للخارج (بعيد عن البحيرة)، t على امتداد الطريق */
    const O = (i, d, t) => {
      const a = NODES[(i + L - 1) % L], b = NODES[(i + 1) % L], n = NODES[i], l = Math.hypot(b.x - a.x, b.z - a.z), tx = (b.x - a.x) / l, tz = (b.z - a.z) / l, s = tz * n.x - tx * n.z > 0 ? 1 : -1;
      return [n.x + tz * s * d + tx * (t || 0), n.z - tx * s * d + tz * (t || 0)];
    };
    /* مكان بائع النجوم عند كل خانة: ورا الخانة بالنسبة للكاميرا */
    const shopAt = {};
    S.SPOTS.forEach((i) => {
      const n = NODES[i];
      let dx, dz;
      if (i >= L) {
        /* على الجسر: على جنب، بالناحية البعيدة عن نصب النجمة */
        const b = NODES[n.next[0]], s = (b.z - n.z) * (n.x - MON.x) - (b.x - n.x) * (n.z - MON.z) > 0 ? 1 : -1;
        (dx = (b.z - n.z) * s), (dz = -(b.x - n.x) * s);
      }
      else {
        const q = O(i, 1, 0);
        (dx = q[0] - n.x), (dz = q[1] - n.z);
        if (dz > 0.3) (dx = -dx), (dz = -dz);
      }
      const l = Math.hypot(dx, dz);
      shopAt[i] = { x: n.x + (dx / l) * 2.75, z: n.z + (dz / l) * 2.75, y: n.y };
    });
    /* كشك عند كل خانة متجر، ورا الخانة بالنسبة للكاميرا */
    const kiosks = [];
    NODES.forEach((n, i) => {
      if (n.type !== "shop") return;
      const q = O(i, 1, 0);
      let dx = q[0] - n.x, dz = q[1] - n.z;
      if (dz > 0.3) (dx = -dx), (dz = -dz);
      const l = Math.hypot(dx, dz);
      kiosks.push({ i, x: n.x + (dx / l) * 3.7, z: n.z + (dz / l) * 3.7, y: n.y });
    });
    const HOLD = Object.values(shopAt).map((k) => Object.assign({ r: 1.3 }, k)).concat(kiosks.flatMap((k) => [Object.assign({ r: 2.6 }, k), { x: NODES[k.i].x * 2 - k.x, z: NODES[k.i].z * 2 - k.z, r: 2.6 }]));
    /* o: {y, tint:[r,g,b,قوة], snow, rx, rz, sy} */
    function put(name, x, z, s, ry, o) {
      const g = G[name];
      if (!g) return;
      o = o || {};
      /* مكان بائع النجوم يبقى فاضي دايم */
      if (!o.free && o.y == null)
        for (let q = 0; q < 3; q++)
          HOLD.forEach((k) => {
            const m = k.r + Math.max(g.hi[0] - g.lo[0], g.hi[2] - g.lo[2]) * 0.4 * s, d = Math.hypot(k.x - x, k.z - z) || 1;
            if (d < m) (x += ((x - k.x) / d) * (m - d)), (z += ((z - k.z) / d) * (m - d));
          });
      if (o.y == null && ground(x, z) < -0.6) return;
      const y = o.y != null ? o.y : ground(x, z) - 0.04;
      PUT.push({ g, m: new THREE.Matrix4().compose(V3(x, y, z), new THREE.Quaternion().setFromEuler(new THREE.Euler(o.rx || 0, ry || 0, o.rz || 0)), V3(s, s * (o.sy || 1), s)), x, z, o });
      const h = (g.hi[1] - g.lo[1]) * s,
        r = Math.max(g.hi[0] - g.lo[0], g.hi[2] - g.lo[2]) * 0.42 * s;
      if (h > 2.2 && !o.free) occ.push({ x, z, r, y: y + h });
      return y;
    }
    function bake(list, parent) {
      let nv = 0, ni = 0;
      list.forEach((p) => ((nv += p.g.pos.length / 3), (ni += p.g.idx.length)));
      const pos = new Float32Array(nv * 3), nor = new Float32Array(nv * 3), uv = new Float32Array(nv * 2), at = new Float32Array(nv * 4), ab = new Float32Array(nv), idx = new Uint32Array(ni);
      let o = 0, q = 0;
      list.forEach((p) => {
        const e = p.m.elements, P = p.g.pos, N = p.g.nor, n = P.length / 3, t = p.o.tint, sn = p.o.snow || 0;
        for (let i = 0; i < n; i++) {
          const x = P[i * 3], y = P[i * 3 + 1], z = P[i * 3 + 2], a = N[i * 3], b = N[i * 3 + 1], c = N[i * 3 + 2], j = (o + i) * 3;
          pos[j] = e[0] * x + e[4] * y + e[8] * z + e[12];
          pos[j + 1] = e[1] * x + e[5] * y + e[9] * z + e[13];
          pos[j + 2] = e[2] * x + e[6] * y + e[10] * z + e[14];
          ab[o + i] = p.o.free ? 9 : y * Math.hypot(e[4], e[5], e[6]);
          let nx = e[0] * a + e[4] * b + e[8] * c, ny = e[1] * a + e[5] * b + e[9] * c, nz2 = e[2] * a + e[6] * b + e[10] * c;
          const l = Math.hypot(nx, ny, nz2) || 1;
          nor[j] = nx / l;
          nor[j + 1] = ny /= l;
          nor[j + 2] = nz2 / l;
          const w = (o + i) * 4;
          if (sn) at.set([1.25, 1.32, 1.42, sn * sm(-0.15, 0.55, ny)], w);
          else if (t) at.set(t, w);
        }
        uv.set(p.g.uv, o * 2);
        for (let i = 0; i < p.g.idx.length; i++) idx[q++] = p.g.idx[i] + o;
        o += n;
      });
      const g = new THREE.BufferGeometry();
      g.setAttribute("position", new THREE.BufferAttribute(pos, 3));
      g.setAttribute("normal", new THREE.BufferAttribute(nor, 3));
      g.setAttribute("uv", new THREE.BufferAttribute(uv, 2));
      g.setAttribute("aT", new THREE.BufferAttribute(at, 4));
      g.setAttribute("aB", new THREE.BufferAttribute(ab, 1));
      g.setIndex(new THREE.BufferAttribute(idx, 1));
      return mesh(g, kitM, 0, 0, 0, parent);
    }
    const piece = (name, s, parent, x, y, z, ry) => {
      const g = group(x, y, z, parent);
      g.rotation.y = ry || 0;
      g.scale.setScalar(s);
      if (G[name]) bake([{ g: G[name], m: new THREE.Matrix4(), o: {} }], g);
      return g;
    };
    occ.push({ x: MON.x, z: MON.z, r: 2.4, y: 9 });
    const lamps = []; /* [x,y,z,حجم] */
    const lamp = (x, y, z, s) => lamps.push([x, y, z, s || 1]);
    const R = rng(11);
    /* خط نظر كاميرا المتجر يبقى فاضي */
    const CLEAR = kiosks.flatMap((k) => {
      const n = NODES[k.i], a = Math.atan2(n.x - k.x, n.z - k.z) + 0.78, cx = mix(n.x, k.x, 0.62), cz = mix(n.z, k.z, 0.62);
      return [3, 5.5, 8, 10.5, 13, 15.5, 18].map((d) => ({ x: cx + Math.sin(a) * d, z: cz + Math.cos(a) * d, r: 2.2 }));
    });
    /* وما نحط شي طويل قدام الخانة من جهة الكاميرا */
    const free = (x, z, r) => CLEAR.every((q) => Math.hypot(q.x - x, q.z - z) > r + q.r) && NODES.every((n) => !(Math.abs(x - n.x) < r + 1.1 && z > n.z && z < n.z + 5.5)) && NODES.every((n) => Math.hypot(n.x - x, n.z - z) > r + 1.75) && HOLD.every((q) => Math.hypot(q.x - x, q.z - z) > r + q.r) && near(x, z)[0] > r * 0.6 + 1.1;
    const SNOW = { snow: 0.92 }, ASH = { tint: [0.2, 0.15, 0.2, 0.72] };
    const LANES = [];
    {
      /* مبنى كبير قدام خانة: d بعده عن الطريق، ومعه ممر مرصوف يوصل لبابه */
      const B = (n, i, d, t, k, turn, o) => {
        const [x, z] = O(i, d, t), q = NODES[i], ry = Math.atan2(q.x - x, q.z - z) + (turn || 0);
        put(n, x, z, k, ry, o);
        if (!(o && o.nl)) LANES.push([i, x, z]);
      };
      const c = CASTLE;
      /* القلعة: ضخمة على تل بثلاث مدرّجات وسور وأبراج */
      put("building_castle_red", c.x, c.z - 1, 7.4, 0.75);
      [[-8, 4.5, "building_tower_A_red", 5], [9, -4.5, "building_tower_B_red", 5.2], [7.4, 7.2, "building_tower_base_red", 4.2], [-2.4, 9.6, "building_tower_B_red", 4.2]].forEach(([x, z, n, k]) => put(n, c.x + x, c.z + z, k, 0.6));
      [[-5.6, 7.6, 0.55], [2.8, 8.9, 0.05], [8.8, 1.6, 1.25]].forEach(([x, z, a]) => put("wall_straight", c.x + x, c.z + z, 2.6, a));
      [[-4.4, 5.4], [3.6, 6], [6, 3.6], [0, 7.4]].forEach(([x, z]) => put("flag_red", c.x + x, c.z + z, 9, 0.6));
      [[1.4, 7], [5.6, 5]].forEach(([x, z]) => (lamp(c.x + x, ground(c.x + x, c.z + z) + 3.6, c.z + z, 2), put("post_lantern", c.x + x, c.z + z, 1.25, 1)));
      B("building_church_red", 13, 11, 0.5, 5.6);
      B("building_barracks_red", 10, 10.5, 0, 4.7);
      put("building_home_A_red", ...O(12, 9.5, 1.2), 5, 2.1);
      [1.9, -1.9].forEach((t) => put("banner_shield_red", ...O(9, 6, t * 1.5), 1.35, 1.35));
      /* الجليد */
      [[14, 17, 1, "mountain_C", 6.4], [15, 14, 1.5, "mountain_B", 7], [17, 18, -4, "mountain_C", 8.4], [18, 15.5, 3, "mountain_A", 7], [16, 22, 0, "mountain_B", 9.5], [19, 19, 2, "mountain_C", 8]].forEach(([i, d, t, n, k]) => put(n, ...O(i, d, t), k, i, SNOW));
      B("building_home_B_yellow", 15, 7.6, 1.9, 4.4, 0, { snow: 0.8 });
      B("building_tavern_yellow", 18, 8.6, 1.6, 4.4, 0, { snow: 0.8 });
      B("crypt", 17, 10.5, 0, 0.95, 0, { snow: 0.5 });
      [-2.1, 2.1].forEach((t) => put("skull_candle", ...O(17, 2.6, t), 1.4, t * -0.15));
      /* السوق: مباني كبيرة بصفين وساحة بضاعة */
      B("building_market_yellow", 20, 8.6, 0.6, 4.6);
      B("building_tavern_yellow", 21, 10.6, 1.4, 5.6);
      B("building_market_blue", 23, 9, -0.4, 5.2);
      B("building_home_B_yellow", 24, 10, 1.2, 5.4);
      put("building_windmill_yellow", ...O(22, 15.5, -0.6), 7.6, -0.9);
      put("building_blacksmith_blue", ...O(20, 16, 1), 5.4, -0.3);
      put("building_home_A_blue", ...O(24, 16.5, -1), 5.4, -1.3);
      [[20, 3.6, -2.4, "barrel_large_decorated", 0.62], [21, 4.4, -2, "crates_stacked", 0.8], [22, 4.6, 1.6, "box_stacked", 0.6], [22, 5.6, -1.5, "keg_decorated", 0.72], [23, 4.2, 2.6, "coin_stack_large", 1], [25, 4.6, 0.6, "crates_stacked", 0.7], [21, 5.8, -3.4, "wheelbarrow", 4.2], [22, 7, 0.6, "tent", 5.4]].forEach(([i, d, t, n, k]) => put(n, ...O(i, d, t), k, i * 1.7));
      /* الغابة */
      B("building_lumbermill_green", 7, 9, 0.2, 4.9);
      B("building_market_red", 8, 8.4, 0.8, 4.7);
      put("building_archeryrange_green", ...O(6, 10.5, -1), 4.6, 1.9);
      [[7, 4.6, 2.4], [7, 5.2, -2.6]].forEach(([i, d, t]) => put("resource_lumber", ...O(i, d, t), 3.6, 1 + t));
      put("target", ...O(6, 5, 1.6), 4.4, 1.2);
      /* البركان */
      B("tent", 28, 6, 0.6, 7, 0, { tint: [0.45, 0.12, 0.2, 0.6] });
      B("building_mine_green", 26, 8.6, 0.4, 4.2, 0, { tint: [0.3, 0.2, 0.24, 0.55] });
      [[27, 6.4, 1.4, "tree_dead_large", 1.25], [29, 5.6, 1.6, "tree_dead_large", 1], [26, 4.8, -2.4, "tree_dead_medium", 1.1]].forEach(([i, d, t, n, k]) => put(n, ...O(i, d, t), k, i, { tint: [0.2, 0.14, 0.18, 0.6] }));
      put("ribcage", ...O(27, 4, -1.6), 3, 0.4);
      put("bone_A", ...O(30, 3, 1.6), 2, 0.4);
      put("skull_candle", ...O(33, -3.2, -2), 1.3, 0.2);
      put("arch", NODES[33].x, NODES[33].z - 2.6, 1.05, 0.05, { tint: [0.32, 0.2, 0.36, 0.5], free: 1 });
      /* ساحة البداية: بوابة كبيرة وأعلام */
      const s0 = NODES[0];
      put("arch", s0.x, s0.z - 2.9, 1.5, 0);
      put("banner_patternA_yellow", s0.x - 4.6, s0.z - 3, 1.35, 0.15);
      put("banner_blue", s0.x + 4.6, s0.z - 3, 1.35, -0.15);
      [-2.5, 2.5].forEach((x) => (put("torch_lit", s0.x + x, s0.z - 2.4, 1.4, 0, { y: s0.y + 0.6 }), lamp(s0.x + x, s0.y + 1.9, s0.z - 2.4, 1.6)));
      /* التل الداخلي: قرية صغيرة فوق الشلال */
      put("building_watermill_green", HILL.x - 2.9, HILL.z - 1.2, 4, 0.5);
      put("building_home_B_yellow", HILL.x + 3, HILL.z - 2.4, 3.8, -0.3);
      put("building_well_red", HILL.x + 3.4, HILL.z + 1.6, 3, 0.5);
      put("trees_A_medium", HILL.x - 0.4, HILL.z - 4.2, 2.4, 0.4);
      /* الجزيرتين */
      put("building_home_A_blue", ISLE.x + 0.4, ISLE.z - 1.4, 4.3, 0.2);
      put("trees_B_medium", ISLE.x - 3, ISLE.z + 0.6, 2, 1);
      put("tree_single_B", ISLE.x + 3.2, ISLE.z + 1.2, 2.4, 1);
      put("chest_gold", ISLE.x - 0.6, ISLE.z + 2.8, 1.2, -0.2);
      put("building_windmill_yellow", ISL2.x + 0.2, ISL2.z - 1, 5, 0.1);
      put("tree_pine_orange_medium", ISL2.x - 2.9, ISL2.z + 0.8, 0.55, 1);
      put("barrel_large_decorated", ISL2.x + 2.6, ISL2.z + 1.8, 0.7, 1);
      for (let i = 0; i < 40; i++) {
        const x = (R() - 0.5) * 42, z = (R() - 0.5) * 28, h = ground(x, z);
        if (h < WL - 0.3 && ground(x + 1, z) < WL && ground(x - 1, z) < WL) put(i % 3 ? "waterlily_A" : "waterlily_B", x, z, 5 + R() * 4, R() * 6, { y: WL + 0.03, free: 1 });
      }
      /* عند الخانات الخاصة */
      NODES.forEach((n, i) => {
        if (n.type !== "item") return;
        const w = i >= L;
        put("chest_gold", w ? n.x : n.x - 3.2, w ? n.z - 2.5 : n.z - 0.9, 1.1, w ? 0 : 0.9, { y: n.y + (w ? 0.02 : 0) });
      });
      /* أشجار وصخور موزعة على كل اليابسة */
      const T = {
        forest: ["trees_A_large", "trees_B_large", "trees_A_medium", "trees_B_medium", "tree_single_A", "tree_single_B"],
        start: ["tree_single_B", "trees_B_medium", "tree_pine_yellow_medium", "tree_single_A"],
        castle: ["trees_B_medium", "tree_single_B", "trees_A_medium", "tree_single_A"],
        ice: ["trees_A_medium", "tree_single_A", "trees_A_large"],
        market: ["tree_pine_orange_medium", "tree_pine_yellow_medium", "tree_single_B"],
        volcano: ["tree_dead_medium", "rock_single_E"],
      };
      const done = PUT.map((p) => [p.x, p.z, Math.max(p.g.hi[0] - p.g.lo[0], p.g.hi[2] - p.g.lo[2]) * p.m.getMaxScaleOnAxis() * 0.42]);
      let made = 0;
      for (let q = 0; q < 5200 && made < (mob ? 120 : 230); q++) {
        const x = X0 + 4 + R() * (X1 - X0 - 8), z = Z0 + 3 + R() * (Z1 - Z0 - 5), h = ground(x, z);
        if (h < -0.2 || Math.abs(ground(x + 0.7, z) - h) + Math.abs(ground(x, z + 0.7) - h) > 0.7) continue;
        const [d, p] = near(x, z), zn = NODES[Math.round(p.t) % L].zone,
          front = z > 11 && !inside(x, z), small = front || d < 3.6 || R() < 0.36;
        let n = small ? ["rock_single_C", "rock_single_E", "tree_single_B", "rock_single_D", "tree_single_A", "waterplant_B"][Math.floor(R() * 6)] : T[zn][Math.floor(R() * T[zn].length)];
        const pine = /pine|dead/.test(n);
        let s = small ? (/tree/.test(n) ? 1.1 + R() * 0.5 : 2.2 + R() * 2.4) : pine ? 0.7 + R() * 0.4 : 2.3 + R() * 1.3;
        const g = G[n];
        if (!g) break;
        const r = Math.max(g.hi[0] - g.lo[0], g.hi[2] - g.lo[2]) * 0.4 * s;
        if (!free(x, z, r) || done.some((e) => Math.hypot(e[0] - x, e[1] - z) < (e[2] + r) * 0.86)) continue;
        done.push([x, z, r]);
        put(n, x, z, s, R() * TAU, zn === "ice" ? SNOW : zn === "volcano" ? ASH : {});
        made++;
      }
      /* فوانيس على طول الطريق */
      for (let i = 1; i < L; i += 2) {
        const [x, z] = O(i, NODES[i].z > 9 ? -2.7 : 2.7, 2.3);
        if (HOLD.some((q) => Math.hypot(q.x - x, q.z - z) < q.r + 0.9)) continue;
        const y = put("post_lantern", x, z, 0.92, i * 1.3 + 2, { free: 1 });
        if (y == null) continue;
        const a = i * 1.3 + 2;
        lamp(x + Math.sin(a) * 0.66, y + 2.38, z + Math.cos(a) * 0.66, 1.25);
      }
      /* غيوم تطفو حول الجزيرة */
      for (let i = 0; i < 15; i++) {
        const a = (i / 15) * TAU + R() * 0.3, r = 105 + R() * 50;
        put(i % 2 ? "cloud_big" : "cloud_small", Math.sin(a) * r, -Math.cos(a) * r, 6 + R() * 6, R() * 6, { y: 8 + R() * 26, tint: [1.9, 1.95, 2.0, 0.97], free: 1 });
      }
      const sec = {};
      PUT.forEach((p) => {
        const k = Math.hypot(p.x, p.z) > 90 ? "far" : Math.floor((Math.atan2(p.z, p.x) + Math.PI) / (TAU / 8));
        (sec[k] = sec[k] || []).push(p);
      });
      Object.entries(sec).forEach(([k, l]) => {
        const e = bake(l);
        if (k === "far") e.castShadow = e.receiveShadow = false;
      });
    }

    /* ---------------- عشب يتمايل وزهور وظل تلامس تحت المباني ---------------- */
    const GRASS = [];
    const softD = ctex(64, 64, (g) => {
      const q = g.createRadialGradient(32, 32, 6, 32, 32, 32);
      q.addColorStop(0, "rgba(255,255,255,.95)");
      q.addColorStop(0.55, "rgba(255,255,255,.6)");
      q.addColorStop(1, "rgba(255,255,255,0)");
      g.fillStyle = q;
      g.fillRect(0, 0, 64, 64);
    });
    {
      const L3 = PUT.filter((p) => !p.o.free && p.o.y == null), D = new THREE.Object3D();
      const im = new THREE.InstancedMesh(new THREE.PlaneGeometry(1, 1).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ map: softD, color: 0x0c0a1a, transparent: true, opacity: 0.55, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -4, polygonOffsetUnits: -4 }), L3.length);
      L3.forEach((p, i) => {
        const k = p.m.getMaxScaleOnAxis(), w = (p.g.hi[0] - p.g.lo[0]) * k * 1.5, d = (p.g.hi[2] - p.g.lo[2]) * k * 1.5, e = p.m.elements;
        D.position.set(p.x, ground(p.x, p.z) + 0.1, p.z);
        D.rotation.set(0, Math.atan2(e[8], e[10]), 0);
        D.scale.set(w, 1, d);
        D.updateMatrix();
        im.setMatrixAt(i, D.matrix);
      });
      im.frustumCulled = false;
      im.renderOrder = 1;
      scene.add(im);
      /* خصلة عشب: خمس ريش منحنية */
      const gp = [], gn = [], gi = [];
      for (let b = 0; b < 6; b++) {
        const a = (b / 6) * TAU + 0.4, rr = 0.09 + (b % 3) * 0.05, h = 0.3 + (b % 2) * 0.14, cx = Math.cos(a) * rr, cz = Math.sin(a) * rr, o = gp.length / 3, w = 0.045;
        gp.push(cx - Math.sin(a) * w, 0, cz + Math.cos(a) * w, cx + Math.sin(a) * w, 0, cz - Math.cos(a) * w, cx * 1.8, h * 0.62, cz * 1.8, cx * 3.1, h, cz * 3.1);
        for (let q = 0; q < 4; q++) gn.push(Math.cos(a) * 0.35, 0.94, Math.sin(a) * 0.35);
        gi.push(o, o + 1, o + 2, o + 2, o + 1, o + 3, o, o + 2, o + 3);
      }
      const gg = new THREE.BufferGeometry();
      gg.setAttribute("position", new THREE.Float32BufferAttribute(gp, 3));
      gg.setAttribute("normal", new THREE.Float32BufferAttribute(gn, 3));
      gg.setIndex(gi);
      const wind = (m) => {
        m.onBeforeCompile = (q) => {
          q.uniforms.t = uT;
          q.vertexShader = "uniform float t;varying float vG;\n" + q.vertexShader.replace("#include <begin_vertex>", "#include <begin_vertex>\nvG=position.y;vec3 ip=instanceMatrix[3].xyz;float wv=sin(t*1.9+ip.x*.55+ip.z*.4)*.5+sin(t*3.3+ip.x*1.7)*.22;transformed.x+=wv*position.y*.42;transformed.z+=wv*position.y*.2;");
          q.fragmentShader = "varying float vG;\n" + q.fragmentShader.replace("#include <color_fragment>", "#include <color_fragment>\ndiffuseColor.rgb*=.62+vG*1.5;").replace("#include <normal_fragment_begin>", "#include <normal_fragment_begin>\nnormal=normalize(vNormal);");
        };
        return m;
      };
      const N3 = mob ? 1000 : 3400, gm = new THREE.InstancedMesh(gg, wind(std({ side: THREE.DoubleSide, roughness: 0.9, envMapIntensity: 0.3 })), N3), C = new THREE.Color(), bl = PUT.filter((p) => !p.o.free && (p.g.hi[1] - p.g.lo[1]) * p.m.getMaxScaleOnAxis() > 2).map((p) => [p.x, p.z, Math.max(p.g.hi[0] - p.g.lo[0], p.g.hi[2] - p.g.lo[2]) * p.m.getMaxScaleOnAxis() * 0.4]);
      /* زهور */
      const fp = [];
      for (let i = 0; i < 5; i++) fp.push(new THREE.CircleGeometry(0.06, 6).rotateX(-Math.PI / 2 + 0.35).translate(0, 0.32, 0.075).rotateY((i / 5) * TAU));
      const st = new THREE.CylinderGeometry(0.012, 0.012, 0.32, 4).translate(0, 0.16, 0), md = new THREE.SphereGeometry(0.045, 8, 6).translate(0, 0.335, 0);
      const fpos = [], fcol = [];
      [...fp, st, md].forEach((q, k) => {
        const n = q.toNonIndexed(), P = n.attributes.position.array;
        for (let i = 0; i < P.length; i++) fpos.push(P[i]);
        for (let i = 0; i < P.length / 3; i++) k < 5 ? fcol.push(1, 1, 1) : k === 5 ? fcol.push(0.1, 0.35, 0.05) : fcol.push(1, 0.62, 0.05);
      });
      const fg = new THREE.BufferGeometry();
      fg.setAttribute("position", new THREE.Float32BufferAttribute(fpos, 3));
      fg.setAttribute("color", new THREE.Float32BufferAttribute(fcol, 3));
      fg.setAttribute("normal", new THREE.Float32BufferAttribute(fpos.map((_, i) => (i % 3 === 1 ? 1 : 0)), 3));
      const NF = mob ? 260 : 800, fm = new THREE.InstancedMesh(fg, wind(std({ vertexColors: true, side: THREE.DoubleSide, roughness: 0.7 })), NF);
      let a = 0, b = 0;
      for (let q = 0; q < 60000 && (a < N3 || b < NF); q++) {
        /* أكثف قريب من الطريق، لأنه اللي ينشاف */
        const e = line[Math.floor(R() * line.length)], u = R() * TAU, v = 1.5 + Math.pow(R(), 1.7) * 13, x = e.x + Math.cos(u) * v, z = e.z + Math.sin(u) * v, h = ground(x, z);
        if (h < -0.1 || Math.abs(ground(x + 0.4, z) - h) + Math.abs(ground(x, z + 0.4) - h) > 0.42) continue;
        const [d, p2] = near(x, z), zn = NODES[Math.round(p2.t) % L].zone;
        if (d < 1.55 || zn === "ice" || zn === "volcano" || (zn === "market" && R() < 0.8) || NODES.some((n) => Math.hypot(n.x - x, n.z - z) < 2.05) || bl.some((o) => Math.hypot(o[0] - x, o[1] - z) < o[2])) continue;
        const fl = R() < 0.14 && b < NF;
        if (!fl && a >= N3) continue;
        D.position.set(x, h - 0.02, z);
        D.rotation.set(0, R() * TAU, 0);
        D.scale.setScalar(fl ? 1 + R() * 0.7 : 0.6 + R() * 0.75);
        D.updateMatrix();
        if (fl) fm.setMatrixAt(b, D.matrix), fm.setColorAt(b++, C.setHex([0xff6a9a, 0xffffff, 0xffd84a, 0xb88aff, 0xff8a4a][Math.floor(R() * 5)]));
        else gm.setMatrixAt(a, D.matrix), gm.setColorAt(a++, C.setHSL(zn === "market" ? 0.15 : 0.25 + R() * 0.07, 0.66, 0.3 + R() * 0.13));
      }
      gm.count = a;
      fm.count = b;
      GRASS.push(gm, fm);
      [gm, fm].forEach((e) => ((e.frustumCulled = false), (e.receiveShadow = !mob), scene.add(e)));
    }
    /* طيور بعيدة ودخان فوهة البركان */
    const birds = (() => {
      const g = new THREE.BufferGeometry();
      g.setAttribute("position", new THREE.Float32BufferAttribute([0, 0, 0.3, 0, 0, -0.25, 1.1, 0, -0.1, 0, 0, 0.3, -1.1, 0, -0.1, 0, 0, -0.25], 3));
      const m = new THREE.MeshBasicMaterial({ color: 0x4a3360, side: THREE.DoubleSide });
      m.onBeforeCompile = (q) => {
        q.uniforms.t = uT;
        q.vertexShader = "uniform float t;\n" + q.vertexShader.replace("#include <begin_vertex>", "#include <begin_vertex>\ntransformed.y+=abs(position.x)*sin(t*9.+instanceMatrix[3].x*.3)*.55;");
      };
      const n = 14, im = new THREE.InstancedMesh(g, m, n), D = new THREE.Object3D();
      im.frustumCulled = false;
      scene.add(im);
      return (t) => {
        for (let i = 0; i < n; i++) {
          const f = i < 8 ? 0 : 1, a = t * (f ? 0.05 : -0.065) + f * 2.4, rr = 46 + f * 22, k = i - (f ? 10.5 : 3.5);
          D.position.set(Math.cos(a) * rr - Math.sin(a) * -Math.abs(k) * 1.5 + Math.cos(a) * k * 1.7, 24 + f * 9 + Math.sin(t * 0.6 + i) * 0.7, Math.sin(a) * rr + Math.cos(a) * -Math.abs(k) * 1.5 + Math.sin(a) * k * 1.7 - 8);
          D.rotation.y = -a + (f ? 0 : Math.PI);
          D.updateMatrix();
          im.setMatrixAt(i, D.matrix);
        }
        im.instanceMatrix.needsUpdate = true;
        if (Math.random() < 0.05) K.cloud(VOLC.x + K.rnd(1.5), 21, VOLC.z + K.rnd(1.5), 0.8 + K.rnd(0.5), 1.8, K.rnd(0.5), 6, 7, { a: 0.42, b: 0.5, h: 0.25, g: 3 });
      };
    })();

    /* ---------------- الطريق المرصوف ---------------- */
    const _a = V3(), _b = V3();
    {
      const N = L * 10, pos = [], uv = [], idx = [], W = 1.12;
      let len = 0, px = null;
      for (let i = 0; i <= N; i++) {
        const e = Math.floor(i / 10) % L, f = (i % 10) / 10;
        edge(e, (e + 1) % L, f, _a);
        edge(f > 0.95 ? (e + 1) % L : e, f > 0.95 ? (e + 2) % L : (e + 1) % L, Math.min(1, f + 0.05), _b);
        const dx = _b.x - _a.x, dz = _b.z - _a.z, l = Math.hypot(dx, dz) || 1;
        if (px) len += Math.hypot(_a.x - px[0], _a.z - px[1]);
        px = [_a.x, _a.z];
        [[-W - 0.12, -0.3], [-W, 0.07], [W, 0.07], [W + 0.12, -0.3]].forEach(([w, y], k) => {
          pos.push(_a.x + (dz / l) * w, _a.y + y, _a.z - (dx / l) * w);
          uv.push([-1.12, -1, 1, 1.12][k], len);
        });
        if (i) for (let k = 0; k < 3; k++) {
          const o = i * 4 + k, q = o - 4;
          idx.push(q, o, q + 1, q + 1, o, o + 1);
        }
      }
      const g = new THREE.BufferGeometry();
      g.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3));
      g.setAttribute("uv", new THREE.Float32BufferAttribute(uv, 2));
      g.setIndex(idx);
      g.computeVertexNormals();
      const m = std({ roughness: 0.85, side: THREE.DoubleSide });
      m.defines = { USE_UV: 1 };
      m.onBeforeCompile = (s) => {
        s.fragmentShader = NZ + s.fragmentShader.replace("#include <color_fragment>", `
vec2 p=vec2(vUv.x*2.1,vUv.y*1.5);float rw=floor(p.y);p.x+=mod(rw,2.)*.5;vec2 c=floor(p),f=fract(p);float ed=min(min(f.x,1.-f.x),min(f.y,1.-f.y)*1.2);
float st=smoothstep(.02,.1,ed+(ns(p*5.)-.5)*.05);vec3 a=mix(vec3(1.,.88,.66),vec3(.90,.74,.52),h1(c));a*=.93+.14*ns(p*4.);a=mix(vec3(.62,.46,.34),a,st);
float bd=smoothstep(.80,.84,abs(vUv.x));a=mix(a,mix(vec3(1.,.98,.92),vec3(.92,.88,.80),ns(vUv*vec2(3.,6.)))*(.6+.4*smoothstep(.02,.08,abs(fract(vUv.y*.9)-.5))),bd);diffuseColor.rgb=a;`);
      };
      const e = mesh(g, m);
      e.castShadow = false;
      /* ممرات للمباني */
      const lp = [], lu = [], li = [];
      LANES.forEach(([i, x, z]) => {
        const n = NODES[i], D = Math.hypot(x - n.x, z - n.z), N2 = Math.ceil(D / 0.5), dx = (x - n.x) / D, dz = (z - n.z) / D, o0 = lp.length / 3;
        for (let k = 0; k <= N2; k++) {
          const u = mix(0.9, D - 1.2, k / N2), bend = Math.sin((k / N2) * Math.PI) * 0.5, cx = n.x + dx * u + dz * bend, cz = n.z + dz * u - dx * bend;
          [-0.85, 0, 0.85].forEach((w, q) => {
            const px = cx + dz * w, pz = cz - dx * w;
            lp.push(px, Math.max(ground(px, pz), ground(cx, cz)) + 0.09, pz);
            lu.push([-0.97, 0, 0.97][q], u);
            if (k && q) {
              const a = o0 + k * 3 + q;
              li.push(a - 4, a - 1, a - 3, a - 3, a - 1, a);
            }
          });
        }
      });
      const g2 = new THREE.BufferGeometry();
      g2.setAttribute("position", new THREE.Float32BufferAttribute(lp, 3));
      g2.setAttribute("uv", new THREE.Float32BufferAttribute(lu, 2));
      g2.setIndex(li);
      g2.computeVertexNormals();
      mesh(g2, m).castShadow = false;
    }
    /* الجسور: ألواح ومساند وحبال */
    {
      const pl = [], posts = [], rope = [];
      S.BR.forEach((c) => {
        let last = null, dist = 0, k = 0;
        const side = [[], []];
        for (let i = 0; i < c.length - 1; i++)
          for (let q = 0; q < 60; q++) {
            edge(c[i], c[i + 1], q / 60, _a);
            if (last) dist += Math.hypot(_a.x - last[0], _a.z - last[1]);
            last = [_a.x, _a.z];
            if (dist < k * 0.4) continue;
            edge(c[i], c[i + 1], Math.min(1, q / 60 + 0.02), _b);
            const ry = Math.atan2(_b.x - _a.x, _b.z - _a.z), sx = Math.cos(ry), sz = -Math.sin(ry), hide = near(_a.x, _a.z)[0] < 1.1;
            if (!hide) pl.push([_a.x, _a.y - 0.05, _a.z, ry, 0.9 + R() * 0.2]);
            if (!hide && k % 6 === 3)
              [-1, 1].forEach((s, w) => {
                const x = _a.x + sx * s * 1.12, z = _a.z + sz * s * 1.12;
                posts.push([x, _a.y, z]);
                side[w].push(V3(x, _a.y + 0.72, z));
              });
            k++;
          }
        side.forEach((p) => {
          const P = [];
          for (let i = 0; i < p.length - 1; i++) for (let q = 0; q < 5; q++) P.push(p[i].clone().lerp(p[i + 1], q / 5).add(V3(0, -Math.sin((q / 5) * Math.PI) * 0.2, 0)));
          if (p.length > 1) P.push(p[p.length - 1]), rope.push(P);
        });
      });
      const wood = std({ color: 0xffffff, roughness: 0.8 }), D = new THREE.Object3D(), C = new THREE.Color(), rnd = rng(3);
      const rb = roundBox(2.2, 0.16, 0.34, 0.05, 2),
        im = new THREE.InstancedMesh(rb, wood, pl.length);
      pl.forEach(([x, y, z, ry, s], i) => {
        D.position.set(x, y, z);
        D.rotation.set((rnd() - 0.5) * 0.05, ry + (rnd() - 0.5) * 0.06, (rnd() - 0.5) * 0.05);
        D.scale.set(s, 1, 1);
        D.updateMatrix();
        im.setMatrixAt(i, D.matrix);
        im.setColorAt(i, C.setHSL(0.075 + rnd() * 0.02, 0.5, 0.3 + rnd() * 0.12));
      });
      const pm = new THREE.InstancedMesh(new THREE.CylinderGeometry(0.1, 0.13, 6, 8), std({ color: 0x6a4228 }), posts.length);
      const kn = new THREE.InstancedMesh(new THREE.SphereGeometry(0.15, 10, 8), std({ color: 0xffc24a, roughness: 0.35, metalness: 0.5 }), posts.length);
      posts.forEach(([x, y, z], i) => {
        D.rotation.set(0, 0, 0);
        D.scale.set(1, 1, 1);
        D.position.set(x, y - 2.2, z);
        D.updateMatrix();
        pm.setMatrixAt(i, D.matrix);
        D.position.y = y + 0.86;
        D.updateMatrix();
        kn.setMatrixAt(i, D.matrix);
      });
      [im, pm, kn].forEach((e) => ((e.castShadow = e.receiveShadow = !mob), (e.frustumCulled = false), scene.add(e)));
      const bn = NODES.slice(L), dk = new THREE.InstancedMesh(new THREE.CylinderGeometry(2.05, 1.88, 0.26, 32), std({ color: 0x9a6236, roughness: 0.75 }), bn.length * 2);
      bn.forEach((n, i) => {
        D.rotation.set(0, 0, 0);
        D.scale.set(1, 1, 1);
        D.position.set(n.x, n.y - 0.06, n.z);
        D.updateMatrix();
        dk.setMatrixAt(i * 2, D.matrix);
        /* منصة صغيرة لصندوق الهدية */
        D.position.set(n.x, n.y - 0.13, n.z - 2.4);
        D.scale.setScalar(n.type === "item" ? 0.75 : 0.0001);
        D.updateMatrix();
        dk.setMatrixAt(i * 2 + 1, D.matrix);
      });
      dk.castShadow = dk.receiveShadow = !mob;
      dk.frustumCulled = false;
      scene.add(dk);
      const rm = std({ color: 0xd8b078, roughness: 0.9 });
      rope.forEach((p) => mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(p), p.length * 2, 0.045, 5), rm));
    }
    function roundBox(w, h, d, r, n) {
      const g = new THREE.BoxGeometry(1, 1, 1, n * 2 + 1, n * 2 + 1, n * 2 + 1), P = g.attributes.position, N = g.attributes.normal, v = V3(), c = V3(), H = [w / 2 - r, h / 2 - r, d / 2 - r];
      const S1 = n * 2 + 1;
      for (let i = 0; i < P.count; i++) {
        v.fromBufferAttribute(P, i);
        const q = [v.x, v.y, v.z].map((a, k) => {
          const u = Math.round((a + 0.5) * S1);
          const s = u <= n ? -1 : 1, t = u <= n ? 1 - u / n : (u - n - 1) / n;
          return [s * H[k], s * Math.tan((t * Math.PI) / 4)];
        });
        c.set(q[0][1], q[1][1], q[2][1]).normalize();
        const x = q[0][0] + c.x * r, y = q[1][0] + c.y * r, z = q[2][0] + c.z * r, f = Math.floor(i / ((S1 + 1) * (S1 + 1)));
        P.setXYZ(i, x, y, z);
        /* الصورة ما تتمدد مع تدوير الحواف */
        g.attributes.uv.setXY(i, 0.5 + [-z / d, z / d, x / w, x / w, x / w, -x / w][f], 0.5 + (f === 2 ? -z / d : f === 3 ? z / d : y / h));
        N.setXYZ(i, c.x, c.y, c.z);
      }
      return g;
    }

    /* ---------------- الخانات: أقراص مجسمة بأيقونات مرسومة ---------------- */
    /* فاتح، أساسي، حد الأيقونة */
    const TCOL = { start: ["#ffffff", "#c9c4ff", "#ffffff"], coin: ["#3fa0ff", "#0a56f0", "#052a86"], loss: ["#ff5a4e", "#e01020", "#6a0410"], event: ["#3fe07e", "#00a84a", "#00501f"], luck: ["#ffd83a", "#ff9c00", "#8a4200"], duel: ["#ff8a3a", "#f04a00", "#701c00"], shop: ["#a884ff", "#6a2af0", "#2c0a80"], warp: ["#3ff0f0", "#00a4cc", "#004a66"], item: ["#ff7ad8", "#e01ca8", "#6a0450"], boss: ["#b02a5a", "#5a0a30", "#20000e"], thief: ["#6a5cb0", "#2c2258", "#0e0828"] },
      ISZ = { start: 1.5, coin: 1.42, loss: 1.42, event: 1.4, luck: 1.3, duel: 1.3, shop: 1.4, warp: 1.36, item: 1.34, boss: 1.32, thief: 1.36 };
    const ICON = {
      start: (g) => { for (let i = 0; i < 4; i++) for (let j = 0; j < 4; j++) if ((i + j) % 2) g.fillRect(-44 + i * 22, -44 + j * 22, 22, 22); },
      coin: (g) => (rr(g, -46, -13, 92, 26, 10), rr(g, -13, -46, 26, 92, 10)),
      loss: (g) => rr(g, -48, -14, 96, 28, 12),
      event: (g) => ((g.font = "900 118px Tajawal,Arial,sans-serif"), g.fillText("?", 0, 8)),
      luck: (g) => { for (let i = 0; i < 4; i++) { g.save(); g.rotate((i * Math.PI) / 2 + Math.PI / 4); g.beginPath(); g.moveTo(0, 0); g.bezierCurveTo(-42, -18, -34, -58, 0, -42); g.bezierCurveTo(34, -58, 42, -18, 0, 0); g.fill(); g.restore(); } g.lineWidth = 9; g.beginPath(); g.moveTo(0, 4); g.quadraticCurveTo(8, 34, 26, 52); g.stroke(); },
      duel: (g) => [-1, 1].forEach((s) => { g.save(); g.scale(s, 1); g.rotate(0.78); rr(g, -8, -58, 16, 76, 7); rr(g, -24, 16, 48, 12, 5); rr(g, -6, 26, 12, 28, 5); g.restore(); }),
      shop: (g) => { rr(g, -40, -16, 80, 62, 12); g.lineWidth = 10; g.beginPath(); g.arc(0, -18, 22, Math.PI, 0); g.stroke(); },
      warp: (g) => { g.lineWidth = 12; g.lineCap = "round"; g.beginPath(); for (let a = 0; a < 15; a += 0.2) g.lineTo(Math.cos(a) * (4 + a * 3.1), Math.sin(a) * (4 + a * 3.1)); g.stroke(); },
      item: (g) => { rr(g, -40, -10, 80, 54, 8); rr(g, -48, -32, 96, 22, 7); g.lineWidth = 9; [-1, 1].forEach((s) => { g.beginPath(); g.ellipse(s * 16, -44, 15, 10, s * 0.5, 0, TAU); g.stroke(); }); g.globalCompositeOperation = "destination-out"; g.fillRect(-6, -32, 12, 76); g.globalCompositeOperation = "source-over"; },
      boss: (g) => { g.beginPath(); g.moveTo(-40, -52); g.quadraticCurveTo(-34, -28, -22, -26); g.quadraticCurveTo(0, -36, 22, -26); g.quadraticCurveTo(34, -28, 40, -52); g.quadraticCurveTo(58, -10, 36, 22); g.quadraticCurveTo(0, 64, -36, 22); g.quadraticCurveTo(-58, -10, -40, -52); g.fill(); g.globalCompositeOperation = "destination-out"; [-1, 1].forEach((s) => { g.beginPath(); g.moveTo(s * 6, 2); g.lineTo(s * 32, -12); g.lineTo(s * 26, 10); g.fill(); }); g.beginPath(); g.moveTo(-22, 22); for (let i = 0; i <= 6; i++) g.lineTo(-22 + i * 7.3, i % 2 ? 34 : 22); g.lineTo(0, 44); g.fill(); g.globalCompositeOperation = "source-over"; },
      thief: (g) => { g.beginPath(); g.ellipse(0, -2, 54, 24, 0, 0, TAU); g.fill(); g.globalCompositeOperation = "destination-out"; [-1, 1].forEach((s) => { g.beginPath(); g.ellipse(s * 21, -2, 13, 9, s * 0.25, 0, TAU); g.fill(); }); g.globalCompositeOperation = "source-over"; },
    };
    function rr(g, x, y, w, h, r) {
      g.beginPath();
      g.roundRect ? g.roundRect(x, y, w, h, r) : g.rect(x, y, w, h);
      g.fill();
    }
    const TKEY = Object.keys(TCOL);
    {
      const Q = 384, U = Q / 256;
      const at = ctex(Q * 4, Q * 4, (g) => {
        TKEY.forEach((k, i) => {
          g.save();
          g.translate((i % 4) * Q + Q / 2, Math.floor(i / 4) * Q + Q / 2);
          g.scale(U, U);
          const [a, b] = TCOL[k], gr = g.createRadialGradient(-20, -34, 10, 0, 0, 128);
          gr.addColorStop(0, a);
          gr.addColorStop(1, b);
          g.fillStyle = gr;
          g.fillRect(-128, -128, 256, 256);
          g.lineWidth = 11;
          g.strokeStyle = "#fff";
          g.beginPath();
          g.arc(0, 0, 105, 0, TAU);
          g.stroke();
          g.restore();
          /* الأيقونة بطبقة منفصلة عشان الظل والتفريغ */
          const c = document.createElement("canvas");
          c.width = c.height = Q;
          const q = c.getContext("2d");
          q.translate(Q / 2, Q / 2);
          q.scale(ISZ[k] * U, ISZ[k] * U);
          q.fillStyle = q.strokeStyle = k === "start" ? "#3a2f9a" : "#fff";
          q.textAlign = "center";
          q.textBaseline = "middle";
          ICON[k](q);
          /* حد غامق حول الأيقونة عشان تنقرا من بعيد */
          const dk = document.createElement("canvas");
          dk.width = dk.height = Q;
          const w = dk.getContext("2d");
          w.drawImage(c, 0, 0);
          w.globalCompositeOperation = "source-in";
          w.fillStyle = k === "start" ? "#ffffff" : TCOL[k][2];
          w.fillRect(0, 0, Q, Q);
          const ox = (i % 4) * Q, oy = Math.floor(i / 4) * Q;
          for (let a = 0; a < 20; a++) g.drawImage(dk, ox + Math.cos((a / 20) * TAU) * 7 * U, oy + Math.sin((a / 20) * TAU) * 7 * U);
          g.drawImage(dk, ox, oy + 11 * U);
          g.drawImage(c, ox, oy);
        });
      });
      const topM = new THREE.MeshPhysicalMaterial({ map: at, emissiveMap: at, emissive: 0xffffff, emissiveIntensity: 0.42, roughness: 0.6, clearcoat: mob ? 0 : 0.25, clearcoatRoughness: 0.3, envMapIntensity: 0.3 });
      const prof = [[1.62, -0.2], [1.62, 0.13], [1.58, 0.2], [1.48, 0.22], [1.40, 0.2], [1.37, 0.15]].map((p) => new THREE.Vector2(...p)),
        rimG = new THREE.LatheGeometry(prof, 40),
        rimM = std({ color: 0xffc648, roughness: 0.3, metalness: 0.45, envMapIntensity: 1.2 }),
        im = new THREE.InstancedMesh(rimG, rimM, NODES.length),
        D = new THREE.Object3D(), pos = [], uv = [], nor = [], idx = [];
      NODES.forEach((n, i) => {
        D.position.set(n.x, n.y + 0.04, n.z);
        D.updateMatrix();
        im.setMatrixAt(i, D.matrix);
        const k = TKEY.indexOf(n.type), u0 = (k % 4) / 4 + 0.125, v0 = 1 - (Math.floor(k / 4) / 4 + 0.125), o = pos.length / 3;
        pos.push(n.x, n.y + 0.235, n.z);
        nor.push(0, 1, 0);
        uv.push(u0, v0);
        for (let q = 0; q <= 36; q++) {
          const a = (q / 36) * TAU, c = Math.cos(a), s = Math.sin(a);
          pos.push(n.x + c * 1.4, n.y + 0.2, n.z + s * 1.4);
          nor.push(c * 0.2, 0.98, s * 0.2);
          uv.push(u0 + c * 0.108, v0 - s * 0.108);
          if (q < 36) idx.push(o, o + q + 2, o + q + 1);
        }
      });
      im.receiveShadow = !mob;
      im.castShadow = false;
      im.frustumCulled = false;
      scene.add(im);
      const g = new THREE.BufferGeometry();
      g.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3));
      g.setAttribute("normal", new THREE.Float32BufferAttribute(nor, 3));
      g.setAttribute("uv", new THREE.Float32BufferAttribute(uv, 2));
      g.setIndex(idx);
      mesh(g, topM).castShadow = false;
    }
    const TOP = 0.24; /* سطح الخانة فوق الطريق */

    /* ---------------- أضواء الفوانيس: هالات وبقع دافية على الأرض ---------------- */
    const softT = ctex(64, 64, (g) => {
      const q = g.createRadialGradient(32, 32, 0, 32, 32, 32);
      q.addColorStop(0, "rgba(255,255,255,1)");
      q.addColorStop(0.35, "rgba(255,255,255,.45)");
      q.addColorStop(1, "rgba(255,255,255,0)");
      g.fillStyle = q;
      g.fillRect(0, 0, 64, 64);
    });
    const add = (o) => new THREE.MeshBasicMaterial(Object.assign({ map: softT, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, toneMapped: false }, o));
    {
      const n = lamps.length, D = new THREE.Object3D();
      const p = new Float32Array(n * 3);
      const pool = new THREE.InstancedMesh(new THREE.PlaneGeometry(1, 1), add({ color: 0xffb45a, opacity: 0.12 }), n);
      lamps.forEach(([x, y, z, s], i) => {
        p.set([x, y, z], i * 3);
        D.position.set(x, ground(x, z) + 0.16, z);
        D.rotation.set(-Math.PI / 2, 0, 0);
        D.scale.setScalar(4.6 * s);
        D.updateMatrix();
        pool.setMatrixAt(i, D.matrix);
      });
      pool.frustumCulled = false;
      pool.renderOrder = 2;
      scene.add(pool);
      const g = new THREE.BufferGeometry();
      g.setAttribute("position", new THREE.BufferAttribute(p, 3));
      const pt = (size, c, o) => {
        const e = new THREE.Points(g, new THREE.PointsMaterial({ map: softT, size, color: c, transparent: true, opacity: o, depthWrite: false, blending: THREE.AdditiveBlending, toneMapped: false }));
        e.frustumCulled = false;
        e.renderOrder = 5;
        scene.add(e);
      };
      pt(1.5, 0xffa84a, 0.35);
      pt(0.75, GL(0xffe0a0, 2.4), 1);
    }
    /* يراعات تطير بالجو */
    const fly = (() => {
      const n = mob ? 60 : 140, b = [], g = new THREE.BufferGeometry();
      for (let i = 0; i < n; i++) {
        const x = (R() - 0.5) * 64, z = (R() - 0.5) * 48;
        b.push([x, Math.max(WL, ground(x, z)) + 0.6 + R() * 2.6, z, R() * 9]);
      }
      g.setAttribute("position", new THREE.BufferAttribute(new Float32Array(n * 3), 3));
      const e = new THREE.Points(g, new THREE.PointsMaterial({ map: softT, size: 0.32, color: GL(0xffe88a, 2.2), transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, toneMapped: false }));
      e.frustumCulled = false;
      scene.add(e);
      return (t) => {
        const p = g.attributes.position;
        b.forEach((q, i) => p.setXYZ(i, q[0] + Math.sin(t * 0.5 + q[3]) * 1.2, q[1] + Math.sin(t * 0.8 + q[3] * 2) * 0.4, q[2] + Math.cos(t * 0.4 + q[3]) * 1.2));
        p.needsUpdate = true;
      };
    })();

    /* ---------------- البركان والحمم ---------------- */
    const flow = (frag, o) => {
      const m = new THREE.ShaderMaterial(Object.assign({ uniforms: { t: uT, uL: K.uL }, vertexShader: "varying vec2 v;varying vec3 w;void main(){v=uv;w=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}", fragmentShader: `uniform float t,uL;varying vec2 v;varying vec3 w;${NZ}\nvoid main(){vec3 c;float a=1.;${frag}gl_FragColor=vec4(uL>.5?pow(max(c,0.),vec3(2.2))*1.5:c,a);}` }, o || {}));
      m.userData.raw = 1;
      return m;
    };
    {
      const P = [];
      for (let i = 0; i <= 26; i++) {
        const u = i / 26;
        P.push(new THREE.Vector2(mix(15, 3, Math.pow(u, 0.6)), u * 21));
      }
      P.push(new THREE.Vector2(2.4, 20.6), new THREE.Vector2(2, 19));
      const g = new THREE.LatheGeometry(P, 56), q = g.attributes.position;
      for (let i = 0; i < q.count; i++) {
        const x = q.getX(i), y = q.getY(i), z = q.getZ(i), a = Math.atan2(z, x), k = 1 + (K.f3(Math.cos(a) * 2.4 + 9, y * 0.13 + 3, Math.sin(a) * 2.4 + 9, 4) - 0.5) * 0.62 * (y > 18 ? 0.4 : 1);
        q.setXYZ(i, x * k, y, z * k);
      }
      g.computeVertexNormals();
      const m = std({ color: 0x57404a, roughness: 0.95 });
      m.onBeforeCompile = (s) => {
        s.uniforms.t = uT;
        s.vertexShader = "varying vec3 vWp;\n" + s.vertexShader.replace("#include <begin_vertex>", "#include <begin_vertex>\nvWp=position;");
        s.fragmentShader = "uniform float t;varying vec3 vWp;\n" + NZ + s.fragmentShader.replace("#include <emissivemap_fragment>", `
float an=atan(vWp.z,vWp.x)*3.;float cr=fb(vec2(an+fb(vWp.xz*.5)*1.6,vWp.y*.10));float lv=smoothstep(.055,.0,abs(cr-.5))*smoothstep(2.,16.,vWp.y)+smoothstep(19.6,20.6,vWp.y);
float fl=.6+.6*fb(vec2(an*3.,vWp.y*.8+t*1.1));totalEmissiveRadiance+=mix(vec3(1.,.16,.02),vec3(1.,.66,.16),lv*fl)*lv*fl*2.1;diffuseColor.rgb*=.6+.7*fb(vec2(an*2.,vWp.y));`);
      };
      const y0 = 0.4;
      mesh(g, m, VOLC.x, y0, VOLC.z);
      [[15.5, 4], [12, 9], [8.5, 15], [5, 22]].forEach(([r, h]) => occ.push({ x: VOLC.x, z: VOLC.z, r, y: h }));
      const lava = flow("float n=fb(w.xz*1.6+t*.15),q=fb(w.xz*3.-t*.2);c=mix(vec3(.75,.08,.01),vec3(1.,.78,.25),smoothstep(.35,.75,n*.6+q*.5))*1.7;");
      const top = mesh(new THREE.CircleGeometry(2.6, 28).rotateX(-Math.PI / 2), lava, VOLC.x, y0 + 19.8, VOLC.z);
      top.castShadow = false;
      const pl = new THREE.PointLight(0xff5a1e, 160, 34, 1.8);
      pl.position.set(VOLC.x - 11, 9, VOLC.z + 2);
      scene.add(pl);
      const hz = mesh(new THREE.PlaneGeometry(1, 1), add({ color: 0xff5a1e, opacity: 0.5 }), VOLC.x, y0 + 22, VOLC.z);
      hz.scale.setScalar(24);
      hz.userData.bb = 1;
    }
    /* ---------------- الشلال ونصب النجمة على التل الداخلي ---------------- */
    {
      const y0 = ground(HILL.x + 0.6, HILL.z + 3.2);
      const P = [];
      for (let i = 0; i <= 16; i++) {
        const u = i / 16;
        P.push([u < 0.35 ? mix(1.8, 5.9, u / 0.35) : 5.9 + Math.pow((u - 0.35) / 0.65, 0.6) * 2.6, u < 0.35 ? 4.25 : 4.25 - Math.pow((u - 0.35) / 0.65, 1.7) * (4.25 - WL)]);
      }
      const pos = [], uv = [], idx = [];
      P.forEach(([d, y], i) => {
        for (let k = 0; k < 7; k++) {
          const s = (k / 6 - 0.5) * (3.2 + (i / 16) * 1.6);
          pos.push(HILL.x + 0.6 + s, y + 0.05 - Math.pow(k / 3 - 1, 2) * 0.12, HILL.z + d);
          uv.push(k / 6, i / 16);
          if (i && k) {
            const a = i * 7 + k;
            idx.push(a - 8, a - 1, a - 7, a - 7, a - 1, a);
          }
        }
      });
      const g = new THREE.BufferGeometry();
      g.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3));
      g.setAttribute("uv", new THREE.Float32BufferAttribute(uv, 2));
      g.setIndex(idx);
      const m = flow("float s=fb(vec2(v.x*9.,v.y*3.2-t*1.6)),q=fb(vec2(v.x*22.,v.y*5.-t*2.4));c=mix(vec3(.18,.62,.88),vec3(.92,.98,1.),smoothstep(.42,.72,s*.65+q*.4));c=mix(c,vec3(1.),smoothstep(.82,1.,v.y)*.7);a=smoothstep(0.,.1,v.x)*smoothstep(1.,.9,v.x)*.94;", { transparent: true, side: THREE.DoubleSide, depthWrite: false });
      mesh(g, m).renderOrder = 3;
      void y0;
    }
    /* نجمة ذهبية: مجسم مشترك */
    const starShape = new THREE.Shape();
    for (let i = 0; i < 10; i++) {
      const a = (i / 10) * TAU + Math.PI / 2, r = i % 2 ? 0.52 : 1;
      starShape[i ? "lineTo" : "moveTo"](Math.cos(a) * r, Math.sin(a) * r);
    }
    const starG = new THREE.ExtrudeGeometry(starShape, { depth: 0.16, bevelEnabled: true, bevelSize: 0.16, bevelThickness: 0.2, bevelSegments: 5, steps: 1 });
    starG.center();
    const goldM = new THREE.MeshPhysicalMaterial({ color: 0xffb81c, emissive: 0xff9a00, emissiveIntensity: 0.55, metalness: 0.35, roughness: 0.22, clearcoat: 1, clearcoatRoughness: 0.15, envMapIntensity: 1.4 });
    const raysT = ctex(256, 256, (g) => {
      g.translate(128, 128);
      for (let i = 0; i < 14; i++) {
        g.rotate(TAU / 14);
        const q = g.createLinearGradient(0, 0, 0, -126);
        q.addColorStop(0, "rgba(255,235,160,.9)");
        q.addColorStop(1, "rgba(255,220,120,0)");
        g.fillStyle = q;
        g.beginPath();
        g.moveTo(0, 0);
        g.lineTo(-13, -126);
        g.lineTo(13, -126);
        g.fill();
      }
    });
    const mkStar = (p, s) => {
      const g = group(0, 0, 0, p);
      const m = mesh(starG, goldM, 0, 0, 0, g);
      const r = new THREE.Sprite(new THREE.SpriteMaterial({ map: raysT, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, opacity: 0.55, toneMapped: false }));
      r.scale.setScalar(5);
      g.add(r);
      g.scale.setScalar(s);
      return { g, m, r };
    };
    const monument = (() => {
      const g = group(MON.x, ground(MON.x, MON.z) - 0.1, MON.z), st = std({ color: 0xe6d6c4, roughness: 0.6 });
      [[1.75, 0.35, 0.17], [1.35, 0.35, 0.5], [0.95, 0.9, 1.1]].forEach(([r, h, y]) => mesh(new THREE.CylinderGeometry(r * 0.94, r, h, 8), st, 0, y, 0, g));
      mesh(new THREE.TorusGeometry(0.95, 0.1, 10, 32).rotateX(Math.PI / 2), std({ color: 0xffc24a, metalness: 0.6, roughness: 0.3 }), 0, 1.55, 0, g);
      const s = mkStar(g, 0.95);
      s.g.position.y = 3;
      g.scale.setScalar(1.45);
      return s;
    })();

    /* ---------------- منحوتات: خامة واحدة بلمعة جلد وإضاءة حواف وتشققات متوهجة ---------------- */
    const CAST = (kit && kit.C) || {}, castG = {};
    const castM = (o) => {
      const m = std(Object.assign({ vertexColors: true, roughness: 0.5, envMapIntensity: 0.55 }, o));
      m.onBeforeCompile = (q) => {
        q.uniforms.t = uT;
        q.vertexShader = "attribute float aE;varying float vE;varying vec3 vL;\n" + q.vertexShader.replace("#include <begin_vertex>", "#include <begin_vertex>\nvE=aE;vL=position;");
        q.fragmentShader =
          "uniform float t;varying float vE;varying vec3 vL;\n" +
          NZ +
          q.fragmentShader
            .replace("#include <color_fragment>", "#include <color_fragment>\nfloat sk=ns(vL.xy*21.+vL.z*13.)*.6+ns(vL.zy*37.+vL.x*9.)*.4;diffuseColor.rgb*=.80+.40*sk;")
            .replace("#include <emissivemap_fragment>", `#include <emissivemap_fragment>
float fr=pow(1.-clamp(dot(normalize(vViewPosition),normal),0.,1.),3.);totalEmissiveRadiance+=${o.rim}*fr;
totalEmissiveRadiance+=vec3(1.,.30,.05)*vE*(2.2+1.3*sin(t*5.+vL.y*4.));`);
      };
      m.customProgramCacheKey = () => "cast" + o.rim;
      delete m.rim;
      return m;
    };
    const cast = (k, m, x, y, z, parent, flip) => {
      const c = CAST[k];
      if (!c) return group(x, y, z, parent);
      let g = castG[k];
      if (!g) {
        g = castG[k] = new THREE.BufferGeometry();
        g.setAttribute("position", new THREE.BufferAttribute(c.pos, 3));
        g.setAttribute("normal", new THREE.BufferAttribute(c.nor, 3, true));
        g.setAttribute("color", new THREE.BufferAttribute(c.col, 3));
        g.setAttribute("aE", new THREE.BufferAttribute(c.em, 1));
        g.setIndex(new THREE.BufferAttribute(c.idx, 1));
      }
      const e = mesh(g, m, x, y, z, parent);
      if (flip) e.scale.x = -1;
      return e;
    };
    const CH = window.TFM_CHAR;
    /* ---------------- أكشاك المتاجر: كشك صغير وداخله البائع ---------------- */
    const keepers = kiosks.map((K0, ki) => {
      const g = group(K0.x, K0.y - 0.05, K0.z), n = NODES[K0.i], wd = std({ color: 0x9a5c30, roughness: 0.7 }), wd2 = std({ color: 0xd89a56, roughness: 0.7 }), gold = std({ color: 0xffc24a, metalness: 0.5, roughness: 0.3 }), wh = std({ color: 0xfff4e2, roughness: 0.6 });
      g.rotation.y = Math.atan2(n.x - K0.x, n.z - K0.z);
      const C1 = [0x7a3df0, 0x1f8ae8][ki % 2];
      mesh(new THREE.CylinderGeometry(2.25, 2.4, 0.4, 40), std({ color: 0xe8d8bc, roughness: 0.8 }), 0, 0, 0, g);
      mesh(roundBox(3.3, 3.2, 0.16, 0.06, 2), wd2, 0, 1.75, -1.0, g);
      [[-1.55, -0.95], [1.55, -0.95], [-1.55, 0.95], [1.55, 0.95]].forEach(([x, z]) => mesh(new THREE.CylinderGeometry(0.1, 0.11, 3.7, 10), wd, x, 2.0, z, g));
      mesh(roundBox(3.3, 0.95, 0.5, 0.08, 3), std({ color: C1, roughness: 0.55 }), 0, 0.62, 1.0, g);
      mesh(roundBox(3.6, 0.16, 0.85, 0.07, 3), wd, 0, 1.15, 1.0, g);
      [-1.1, 0, 1.1].forEach((x) => mesh(new THREE.CylinderGeometry(0.2, 0.2, 0.06, 24).rotateX(Math.PI / 2), gold, x, 0.62, 1.27, g));
      /* مظلة مخططة */
      const st = 9, W = 3.9, pos = [], col = [], idx = [], ca = new THREE.Color(C1), cb = new THREE.Color(0xfff6e6);
      for (let k = 0; k < st; k++) {
        const x0 = -W / 2 + (k / st) * W, x1 = x0 + W / st, c = k % 2 ? cb : ca;
        const P = [[4.4, -1.1], [4.3, -0.3], [3.95, 0.7], [3.65, 1.45], [3.32, 1.52]], o = pos.length / 3;
        P.forEach(([y, z], q) => [x0, (x0 + x1) / 2, x1].forEach((x, m) => (pos.push(x, y - (q === 4 && m === 1 ? 0.16 : 0), z), col.push(c.r, c.g, c.b))));
        for (let q = 0; q < 4; q++) for (let m = 0; m < 2; m++) {
          const a = o + q * 3 + m;
          idx.push(a, a + 3, a + 1, a + 1, a + 3, a + 4);
        }
      }
      const ag = new THREE.BufferGeometry();
      ag.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3));
      ag.setAttribute("color", new THREE.Float32BufferAttribute(col, 3));
      ag.setIndex(idx);
      ag.computeVertexNormals();
      mesh(ag, std({ vertexColors: true, side: THREE.DoubleSide, roughness: 0.75 }), 0, 0, 0, g);
      /* لوحة عربة التسوق فوق المظلة */
      const sign = mesh(new THREE.CylinderGeometry(0.72, 0.72, 0.16, 36).rotateX(Math.PI / 2), gold, 0, 4.95, 0.1, g);
      const sT = ctex(128, 128, (q) => {
        q.fillStyle = "#6a2af0";
        q.fillRect(0, 0, 128, 128);
        q.translate(64, 66);
        q.scale(1.05, 1.05);
        q.fillStyle = q.strokeStyle = "#fff";
        ICON.shop(q);
      });
      mesh(new THREE.CircleGeometry(0.6, 36), new THREE.MeshBasicMaterial({ map: sT }), 0, 0, 0.09, sign);
      /* بضاعة على الطاولة: مكعب، درع، قارورة */
      mesh(roundBox(0.42, 0.42, 0.42, 0.09, 3), new THREE.MeshStandardMaterial({ color: 0xffd23a, roughness: 0.4 }), -1.25, 1.44, 1.05, g).rotation.set(0, 0.5, 0);
      mesh(new THREE.CylinderGeometry(0.3, 0.05, 0.12, 6).rotateX(Math.PI / 2), std({ color: 0x3f8cff, roughness: 0.3, metalness: 0.3 }), 1.3, 1.55, 1.05, g);
      mesh(new THREE.SphereGeometry(0.17, 16, 12), std({ color: 0xff4aa8, roughness: 0.15 }), 0.8, 1.4, 1.1, g);
      mesh(new THREE.CylinderGeometry(0.06, 0.06, 0.18, 10), wh, 0.8, 1.6, 1.1, g);
      /* البائع: شخصية بمريول وقبعة */
      const c = CH.build(THREE, { col: ["#ff8a2a", "#19c2b0"][ki % 2], rr: 0.3 });
      K.hero(c);
      c.root.scale.setScalar(1.95);
      c.root.position.set(0, 0.62, 0.15);
      g.add(c.root);
      const cap = group(0, 1.12, 0, c.up);
      mesh(new THREE.SphereGeometry(0.2, 20, 12, 0, TAU, 0, Math.PI / 2), std({ color: C1, roughness: 0.6 }), 0, -0.05, 0, cap).scale.set(1.04, 0.8, 1.04);
      mesh(new THREE.CylinderGeometry(0.17, 0.17, 0.025, 20), std({ color: C1, roughness: 0.6 }), 0, -0.04, 0.13, cap).scale.set(1, 1, 1.15);
      mesh(roundBox(0.27, 0.32, 0.03, 0.012, 2), wh, 0, 0.62, 0.178, c.up);
      const li = new THREE.PointLight(0xffe0a0, 5, 7, 1.6);
      li.position.set(0, 2.6, 1.6);
      g.add(li);
      return { i: K0.i, g, c, t: ki * 2 };
    });

    /* ---------------- بائع النجوم: شخص صغير واقف عند الخانة ورافع النجمة ---------------- */
    const merchant = (() => {
      const g = group(0, 0, 0), gold = std({ color: 0xffc24a, metalness: 0.6, roughness: 0.3 }), pur = std({ color: 0x5a2ad8, roughness: 0.55 });
      /* قاعدة صغيرة مدورة (تفيد فوق الماء عند الجسور) */
      mesh(new THREE.CylinderGeometry(1.0, 1.08, 0.36, 32), std({ color: 0xefe2c8, roughness: 0.7 }), 0, 0, 0, g);
      mesh(new THREE.TorusGeometry(1.0, 0.07, 10, 40).rotateX(Math.PI / 2), gold, 0, 0.18, 0, g);
      mesh(new THREE.CylinderGeometry(0.6, 0.45, 6, 16), std({ color: 0x8a5a38, roughness: 0.9 }), 0, -3.1, 0, g);
      const st = group(0, 0.18, 0, g);
      const c = CH.build(THREE, { col: "#8a5cff", rr: 0.3 });
      K.hero(c);
      c.root.scale.setScalar(1.55);
      st.add(c.root);
      /* قبعة ساحر عليها نجمة، ورداء */
      const hat = group(0, 1.08, -0.01, c.up);
      hat.rotation.x = -0.12;
      mesh(new THREE.CylinderGeometry(0.31, 0.33, 0.035, 32), pur, 0, 0, 0, hat);
      mesh(new THREE.CylinderGeometry(0.02, 0.2, 0.42, 24), pur, 0, 0.21, 0, hat);
      mesh(new THREE.TorusGeometry(0.193, 0.024, 8, 28).rotateX(Math.PI / 2), gold, 0, 0.035, 0, hat);
      mesh(starG, goldM, 0, 0.15, 0.17, hat).scale.setScalar(0.075);
      mesh(new THREE.SphereGeometry(0.04, 12, 8), gold, 0, 0.43, 0, hat);
      const cape = mesh(new THREE.CylinderGeometry(0.2, 0.3, 0.55, 24, 1, true, Math.PI * 0.62, Math.PI * 0.76), std({ color: 0x3a1a9a, roughness: 0.7, side: THREE.DoubleSide }), 0, 0.56, 0, c.up);
      const s = mkStar(st, 0.5);
      s.r.material.opacity = 0.28;
      const bT = ctex(4, 128, (q) => {
        const k = q.createLinearGradient(0, 0, 0, 128);
        k.addColorStop(0, "rgba(255,255,255,0)");
        k.addColorStop(1, "rgba(255,255,255,.8)");
        q.fillStyle = k;
        q.fillRect(0, 0, 4, 128);
      });
      const beam = mesh(new THREE.CylinderGeometry(0.6, 1.0, 24, 28, 1, true), new THREE.MeshBasicMaterial({ map: bT, color: 0xffe06a, transparent: true, opacity: 0.4, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide, toneMapped: false, fog: false }), 0, 14.4, 0, g);
      const li = new THREE.PointLight(0xffd070, 5, 6, 1.6);
      li.position.set(0, 2.4, 1.4);
      g.add(li);
      /* دائرة ذهبية حول خانة النجمة */
      const ring = mesh(new THREE.TorusGeometry(1.86, 0.09, 8, 56).rotateX(Math.PI / 2), glow(0xffd23a, 2));
      return { g, st, c, cape, s, beam, ring, n: -1, pop: 0 };
    })();

    /* ---------------- الوحش: عفريت بقرون وأجنحة يطلع من الدخان ---------------- */
    const boss = (() => {
      const g = group(0, -99, 0), m = castM({ rim: "vec3(.85,.22,.62)", roughness: 0.42 }), wm = castM({ rim: "vec3(.9,.25,.3)", roughness: 0.6, side: THREE.DoubleSide });
      const bd = cast("b_body", m, 0, 0, 0, g);
      const head = group(0, 2.55, 0.45, g);
      cast("b_head", m, 0, 0, 0, head);
      const jaw = group(0, 0.06, -0.05, head);
      cast("b_jaw", m, 0, -0.04, 0.05, jaw);
      const pup = new THREE.MeshBasicMaterial({ color: 0x140006 });
      const eyes = [-1, 1].map((k) => {
        const e = group(k * 0.36, 0.72, 0.72, head);
        mesh(new THREE.SphereGeometry(0.14, 20, 16), glow(0xffd020, 2), 0, 0, 0, e).scale.set(1.15, 0.8, 0.8);
        mesh(new THREE.SphereGeometry(0.05, 12, 10), pup, -k * 0.015, 0, 0.1, e).scale.set(0.5, 1.9, 0.6);
        e.rotation.z = k * 0.28;
        return e;
      });
      const arms = [-1, 1].map((k) => {
        const a = group(k * 1.12, 2.25, 0, g);
        cast("b_arm", m, 0, 0, 0, a, k < 0);
        return a;
      });
      const wings = [-1, 1].map((k) => {
        const a = group(k * 0.45, 2.3, -0.6, g);
        cast("b_wing", wm, 0, 0, 0, a, k < 0);
        return a;
      });
      /* حلقة نار تحته */
      const fire = mesh(new THREE.PlaneGeometry(7, 7).rotateX(-Math.PI / 2), add({ color: GL(0xff4a1a, 1.4), opacity: 0.8 }), 0, -0.1, 0, g);
      const li = new THREE.PointLight(0xff5a2a, 0, 16, 1.5);
      li.position.set(0, 1.2, 3);
      g.add(li);
      g.visible = false;
      return { g, bd, head, jaw, eyes, arms, wings, fire, li };
    })();

    /* ---------------- مكعب الأرقام ---------------- */
    const FONT = 'Lalezar,"Tajawal",sans-serif';
    const face = (n) =>
      ctex(256, 256, (g) => {
        const q = g.createLinearGradient(0, 0, 0, 256);
        q.addColorStop(0, "#fff7d8");
        q.addColorStop(1, "#ffd257");
        g.fillStyle = "#ff9d1c";
        g.fillRect(0, 0, 256, 256);
        g.fillStyle = q;
        g.beginPath();
        g.roundRect ? g.roundRect(24, 24, 208, 208, 38) : g.rect(24, 24, 208, 208);
        g.fill();
        g.lineWidth = 7;
        g.strokeStyle = "rgba(255,255,255,.95)";
        g.stroke();
        g.font = "400 " + (n > 9 ? 150 : 178) + "px " + FONT;
        g.textAlign = "center";
        g.textBaseline = "middle";
        g.lineJoin = "round";
        g.lineWidth = 20;
        g.strokeStyle = "#fff";
        g.strokeText(String(n), 128, 142);
        g.fillStyle = "#6a1aa8";
        g.fillText(String(n), 128, 142);
      });
    const nums = Array.from({ length: 10 }, (_, i) => face(i + 1));
    const dGeo = roundBox(1, 1, 1, 0.17, 5);
    function mkDie() {
      const g = group(0, 0, 0);
      const ms = Array.from({ length: 6 }, (_, i) => new THREE.MeshPhysicalMaterial({ map: nums[i], emissiveMap: nums[i], emissive: 0xffffff, emissiveIntensity: 0.3, roughness: 0.25, clearcoat: mob ? 0 : 1, clearcoatRoughness: 0.12 }));
      const m = new THREE.Mesh(dGeo, ms);
      m.castShadow = !mob;
      g.add(m);
      const h = new THREE.Sprite(new THREE.SpriteMaterial({ map: softT, color: GL(0xffc040, 1.2), transparent: true, opacity: 0.4, depthWrite: false, blending: THREE.AdditiveBlending, toneMapped: false }));
      h.scale.setScalar(2.6);
      g.add(h);
      g.visible = false;
      return { g, m, h, ms, tick: -9 };
    }
    /* رقم كبير ذهبي فوق الراس */
    const NT = {};
    const numTex = (s, c) =>
      NT[s + c] ||
      (NT[s + c] = ctex(768, 512, (g) => {
        g.scale(2, 2);
        g.font = "400 " + (s.length > 4 ? 120 : 210) + "px " + FONT;
        g.textAlign = "center";
        g.textBaseline = "middle";
        g.lineJoin = "round";
        /* سماكة لتحت تعطيه شكل مجسم */
        g.lineWidth = 36;
        g.strokeStyle = "#1c0838";
        for (let k = 12; k >= 0; k -= 3) g.strokeText(s, 192, 134 + k);
        g.lineWidth = 24;
        g.strokeStyle = "#6a2ad0";
        g.strokeText(s, 192, 136);
        g.lineWidth = 11;
        g.strokeStyle = "#fff";
        g.strokeText(s, 192, 134);
        const q = g.createLinearGradient(0, 50, 0, 210), C = { gold: ["#fff3a0", "#ff9a14"], red: ["#ff9a8a", "#e01830"], green: ["#c8ff9a", "#12a83a"], blue: ["#a8e4ff", "#1a6cf0"] }[c || "gold"];
        q.addColorStop(0, C[0]);
        q.addColorStop(1, C[1]);
        g.fillStyle = q;
        g.fillText(s, 192, 134);
        /* لمعة على النص الفوقي */
        g.globalCompositeOperation = "source-atop";
        g.fillStyle = "rgba(255,255,255,.28)";
        g.fillRect(0, 0, 384, 116);
      }));
    const mkNum = () => {
      const s = new THREE.Sprite(new THREE.SpriteMaterial({ transparent: true, depthWrite: false, depthTest: false, toneMapped: false, fog: false }));
      s.visible = false;
      s.renderOrder = 20;
      scene.add(s);
      return s;
    };
    const showNum = (s, txt, x, y, z, k, col) => {
      const t = numTex(String(txt), col);
      if (s.material.map !== t) (s.material.map = t), (s.material.needsUpdate = true), (s.userData.t0 = performance.now());
      const a = cl((performance.now() - (s.userData.t0 || 0)) / 260, 0, 1);
      s.visible = true;
      s.position.set(x, y, z);
      s.scale.set(2.4 * k * back(a), 1.6 * k * back(a), 1);
    };
    const bigNum = mkNum(), subNum = mkNum();
    const numRay = new THREE.Sprite(new THREE.SpriteMaterial({ map: raysT, color: 0xffe07a, transparent: true, depthWrite: false, depthTest: false, blending: THREE.AdditiveBlending, toneMapped: false, fog: false }));
    numRay.renderOrder = 19;
    numRay.visible = false;
    scene.add(numRay);

    /* ---------------- عملات ونثار ---------------- */
    const coinG = new THREE.CylinderGeometry(0.3, 0.3, 0.09, 24).rotateX(Math.PI / 2),
      CN = 46,
      coins = new THREE.InstancedMesh(coinG, new THREE.MeshPhysicalMaterial({ color: 0xffc21c, emissive: 0xff9a00, emissiveIntensity: 0.4, metalness: 0.5, roughness: 0.2, clearcoat: 0.6 }), CN),
      CP = Array.from({ length: CN }, () => null),
      cD = new THREE.Object3D();
    coins.frustumCulled = false;
    coins.castShadow = !mob;
    scene.add(coins);
    let ci = 0;
    /* k: in = تدخل للاعب، out = تطير منه، rain = مطر */
    const coin = (k, x, y, z, d) => {
      const a = Math.random() * TAU, v = 1.6 + Math.random() * 2.2;
      CP[(ci = (ci + 1) % CN)] = k === "in" ? { k, x: x + Math.cos(a) * 1.7, y: y + 0.4, z: z + Math.sin(a) * 1.7, tx: x, ty: y + 1.6, tz: z, t: -d, l: 0.62, r: a } : k === "rain" ? { k, x: x + (Math.random() - 0.5) * 9, y: y + 8 + Math.random() * 4, z: z + (Math.random() - 0.5) * 7, vx: 0, vy: -3, vz: 0, t: -d, l: 1.9, r: a, g: y } : { k, x, y: y + 1.5, z, vx: Math.cos(a) * v, vy: 5 + Math.random() * 3, vz: Math.sin(a) * v, t: -d, l: 1.5, r: a, g: y };
    };
    function stepCoins(dt) {
      for (let i = 0; i < CN; i++) {
        const q = CP[i];
        let s = 0;
        if (q) {
          q.t += dt;
          if (q.t > q.l) {
            if (q.k === "in") for (let j = 0; j < 3; j++) K.spark(q.tx, q.ty, q.tz, K.rnd(2), 1 + Math.random() * 2, K.rnd(2), 0.3, 1, 0.8, 0.3);
            CP[i] = null;
          } else if (q.t > 0) {
            const u = q.t / q.l;
            if (q.k === "in") {
              const e = sm(0.3, 1, u);
              cD.position.set(mix(q.x, q.tx, e), mix(q.y + Math.sin(Math.min(1, u * 1.6) * Math.PI * 0.62) * 2.7, q.ty, sm(0.5, 1, u)), mix(q.z, q.tz, e));
              s = u < 0.15 ? u / 0.15 : 1 - sm(0.88, 1, u) * 0.6;
            } else {
              q.vy -= 14 * dt;
              q.x += q.vx * dt;
              q.y += q.vy * dt;
              q.z += q.vz * dt;
              if (q.y < q.g + 0.3 && q.vy < 0) (q.y = q.g + 0.3), (q.vy *= -0.5);
              cD.position.set(q.x, q.y, q.z);
              s = 1 - sm(0.75, 1, u);
            }
            cD.rotation.set(0, q.r + q.t * 9, 0);
          }
        }
        cD.scale.setScalar(Math.max(0.0001, s));
        cD.updateMatrix();
        coins.setMatrixAt(i, cD.matrix);
      }
      coins.instanceMatrix.needsUpdate = true;
    }
    /* قصاصات ملونة للاحتفال */
    const FN = mob ? 70 : 150,
      conf = new THREE.InstancedMesh(new THREE.PlaneGeometry(0.16, 0.24), new THREE.MeshBasicMaterial({ side: THREE.DoubleSide, toneMapped: false }), FN),
      FP = Array.from({ length: FN }, () => null);
    {
      const C = new THREE.Color();
      for (let i = 0; i < FN; i++) conf.setColorAt(i, C.setHex([0xff4a5a, 0xffd23a, 0x3ad86a, 0x4aa2ff, 0xff8ae0, 0xffffff][i % 6]));
    }
    conf.frustumCulled = false;
    scene.add(conf);
    const party = (x, y, z, n) => {
      for (let i = 0, k = 0; i < FN && k < n; i++)
        if (!FP[i]) {
          const a = Math.random() * TAU, v = 1 + Math.random() * 3.4;
          FP[i] = { x, y, z, vx: Math.cos(a) * v, vy: 5 + Math.random() * 6, vz: Math.sin(a) * v, t: 0, l: 2.4 + Math.random(), r: Math.random() * 9 };
          k++;
        }
    };
    function stepConf(dt) {
      for (let i = 0; i < FN; i++) {
        const q = FP[i];
        let s = 0.0001;
        if (q) {
          q.t += dt;
          if (q.t > q.l) FP[i] = null;
          else {
            q.vy = Math.max(-1.7, q.vy - 11 * dt);
            q.vx *= Math.exp(-dt);
            q.vz *= Math.exp(-dt);
            q.x += q.vx * dt + Math.sin(q.t * 5 + q.r) * dt * 0.6;
            q.y += q.vy * dt;
            q.z += q.vz * dt;
            cD.position.set(q.x, q.y, q.z);
            cD.rotation.set(q.t * 6 + q.r, q.t * 4, q.r);
            s = 1 - sm(0.85, 1, q.t / q.l);
          }
        }
        cD.scale.setScalar(s);
        cD.updateMatrix();
        conf.setMatrixAt(i, cD.matrix);
      }
      conf.instanceMatrix.needsUpdate = true;
    }
    /* أسهم التقاطع */
    const arrows = [0, 1].map((i) => {
      const s = new THREE.Shape();
      [[0, 1], [0.85, 0.1], [0.36, 0.1], [0.36, -0.8], [-0.36, -0.8], [-0.36, 0.1], [-0.85, 0.1]].forEach((p, k) => s[k ? "lineTo" : "moveTo"](...p));
      const g = new THREE.ExtrudeGeometry(s, { depth: 0.14, bevelEnabled: true, bevelSize: 0.07, bevelThickness: 0.07, bevelSegments: 3 });
      g.center();
      g.rotateX(Math.PI / 2);
      g.scale(1, 1, -1);
      g.index || g.computeVertexNormals();
      const c = i ? 0x2f86ff : 0xffb81c;
      const m = mesh(g, std({ color: c, emissive: c, emissiveIntensity: 0.6, roughness: 0.3, side: THREE.DoubleSide }));
      m.visible = false;
      return m;
    });

    /* ---------------- الشخصيات ---------------- */
    const chars = new Map();
    const SIDE = [[-1.75, -0.7], [1.75, -0.7], [-0.85, -1.5], [0.85, -1.5]];
    const blobM = new THREE.MeshBasicMaterial({ map: softT, color: 0x120a20, transparent: true, opacity: 0.6, depthWrite: false });
    function getChar(p, col) {
      let c = chars.get(p.pid);
      if (c) return c;
      const ch = CH.build(THREE, { col, ring: col, rr: 0.36, knee: 1 });
      K.hero(ch);
      ch.root.scale.setScalar(CS);
      scene.add(ch.root);
      const sh = mesh(new THREE.PlaneGeometry(1.9, 1.9).rotateX(-Math.PI / 2), blobM);
      sh.renderOrder = 1;
      const n = NODES[p.n];
      c = { c: ch, sh, x: n.x, y: n.y + TOP, z: n.z, ry: 0, die: null, num: null, step: -1, spd: 0 };
      chars.set(p.pid, c);
      return c;
    }
    /* منصة التتويج */
    const podium = group(0, -99, 0);
    const POD = [[0, 1.9], [-2.45, 1.3], [2.45, 0.85], [4.9, 0.4]];
    {
      const gold = std({ color: 0xffc648, metalness: 0.5, roughness: 0.28 });
      mesh(roundBox(10.6, 0.34, 3.6, 0.15, 3), std({ color: 0x5a2ad8, roughness: 0.5 }), 1.22, -0.1, 0, podium);
      mesh(roundBox(10.9, 0.14, 3.9, 0.07, 3), gold, 1.22, -0.24, 0, podium);
      POD.forEach(([x, h], i) => {
        const c = [0xffb81c, 0xc4d0ea, 0xe08a4a, 0x8a78c8][i];
        mesh(roundBox(2.3, h + 0.2, 2.3, 0.1, 3), std({ color: c, roughness: 0.35, metalness: 0.2 }), x, h / 2 - 0.1, 0, podium);
        mesh(roundBox(2.44, 0.18, 2.44, 0.08, 3), std({ color: 0xffffff, roughness: 0.4 }), x, h - 0.06, 0, podium);
      });
    }
    /* نزلة من السماء على المنصة: e = ملي ثانية من لحظة كشف المركز. يرجع [ارتفاع إضافي، بالهوا] */
    const landing = (e) => (e < 0 ? [99, 1] : e < 420 ? [Math.pow(1 - e / 420, 2) * 9 + (1 - e / 420) * 0.5, 1] : [0, 0]);

    /* ---------------- الكاميرا ---------------- */
    let W = 0, H = 0, uy = 0, up = 0, zm = 1;
    const look = V3(0, 0, 4), pos = V3(0, 30, 50), T0 = { l: V3(), d: 30, p: 0.6, y: 0, f: 36 }, cur = { d: 46, p: 0.7, y: 0, f: 36 };
    const rotate = (dx, dy) => ((uy = cl(uy - dx, -2.4, 2.4)), (up = cl(up + dy, -0.35, 0.75)));
    const zoom = (k) => (zm = cl(zm * k, 0.6, 1.9));
    /* زاوية كاميرا نظيفة: ندور أقل لفة ما يكون فيها شي طويل يغطي اللاعب */
    const yawC = {};
    function clearYaw(n, d, pt, key) {
      const k = n + key;
      if (yawC[k] != null) return yawC[k];
      const a = NODES[n], m = key === "s" || key === "b" ? shopAt[n] : null;
      const pts = m ? [a, { x: m.x, y: a.y + 0.6, z: m.z }] : [a];
      let best = 0, bs = 1e9;
      for (const y of m ? [0, 0.25, -0.25, 0.5, -0.5, 0.8, -0.8, 1.1, -1.1, 1.4, -1.4, 1.8, -1.8, 2.2, -2.2] : [0, 0.25, -0.25, 0.5, -0.5, 0.8, -0.8, 1.1, -1.1]) {
        let bad = 0;
        for (const c of pts) for (const o of occ)
          for (let q = 0.12; q < 1; q += 0.06) {
            const e = d * q * Math.cos(pt);
            const x = c.x + Math.sin(y) * e, z = c.z + Math.cos(y) * e, h = c.y + 1.2 + d * q * Math.sin(pt);
            if (h < o.y + 0.2 && Math.hypot(x - o.x, z - o.z) < o.r + 0.9) bad++;
          }
        /* البائع جنب اللاعب بالصورة، مو وراه ولا قدامه */
        const al = m ? Math.abs((Math.sin(y) * (m.x - a.x) + Math.cos(y) * (m.z - a.z)) / (Math.hypot(m.x - a.x, m.z - a.z) || 1)) : 0;
        const s = bad * 1.2 + Math.abs(y) + Math.max(0, al - 0.55) * 7;
        if (s < bs) (bs = s), (best = y);
      }
      return (yawC[k] = best);
    }
    /* لقطة: مكان النظر، المسافة، الميل، اللفة، سرعة الانتقال */
    let rate = 3;
    const shot = (x, y, z, d, p, yw, r) => (T0.l.set(x, y, z), (T0.d = d), (T0.p = p), (T0.y = yw), (rate = r || 3));

    let fxI = null, hitN = null, starN = null, starT = -9, overT = 0, wasSub = "", lastNow = 0;
    function burst(x, y, z, c, n) {
      const q = new THREE.Color(c);
      for (let i = 0; i < n * (mob ? 0.5 : 1); i++) {
        const a = Math.random() * TAU, v = 2 + Math.random() * 5;
        K.spark(x, y, z, Math.cos(a) * v, 1 + Math.random() * 5, Math.sin(a) * v, 0.4 + Math.random() * 0.5, 0.35 + q.r * 0.65, 0.35 + q.g * 0.65, 0.25 + q.b * 0.65);
      }
    }
    /* وضعيات القفزة لضرب المكعب */
    const CROUCH = { A: [[0.5, 0.5, -0.9], [0.5, 0.5, -0.9]], L: [[-0.85, 1.55, -0.7], [-0.85, 1.55, -0.7]], T: [0.32, 0, 0], h: -0.115, K: 420, C: 26 },
      UPP = { A: [[-0.3, 0.7, -0.9], [-3.05, 0.1, -0.05, 1.35]], L: [[0.25, 0.35, 0.6], [-0.9, 1.5, 0.3]], T: [-0.12, 0, 0], K: 620, C: 30 };
    const WAVEP = (t) => ({ A: [[0.1, 0.35, -0.4], [-2.6, 0.45 + Math.sin(t * 9) * 0.35, -0.4]], K: 300, C: 20 });
    const SAD = { A: [[-0.25, 0.12, -0.15], [-0.25, 0.12, -0.15]], T: [0.42, 0, 0], h: -0.02, K: 160, C: 18 };
    const STARP = { A: [[-3.0, 0.32, -0.12, 1.15], [-3.0, 0.32, -0.12, 1.15]], T: [-0.12, 0, 0], K: 420, C: 22 };
    const THINK = { A: [[-0.55, 0.05, -2.1], [-0.15, 0.2, -0.5]], T: [0.03, 0, 0], K: 240, C: 20 };

    /* مكعب فوق راس شخصية. e = ملي ثانية من الضربة (سالب = ينتظر):
       0–900 يطير ويلف ويتباطأ ← يوقف ووجهه للكاميرا بالرقم ← 1450 يتحول لرقم ذهبي. يرجع مقدار ظهور الرقم */
    const SPIN = 900, HOLDT = 1450;
    function dieFx(die, x, y, z, e, val, t, off, two) {
      const g = die.g, x0 = x + (two ? (off ? 0.86 : -0.86) : 0);
      if (e > HOLDT + 130) return (g.visible = false), 1;
      g.visible = true;
      let ry = 0, rx = 0, rz = 0, s = 1, up = 0, hot = 0.4;
      if (e < 0) {
        /* ينتظر: يلف بهدوء والأرقام ثابتة */
        rx = Math.sin(t * 1.3 + off) * 0.35;
        ry = t * 1.5 + off * 2;
        rz = Math.sin(t * 1.1 + off) * 0.18;
        up = Math.sin(t * 2.4 + off) * 0.1;
        if (die.tick !== -1) (die.tick = -1), die.ms.forEach((m, i) => (m.map = m.emissiveMap = nums[(i * 3 + off * 5 + 1) % 10]));
      } else {
        const u = cl(e / SPIN, 0, 1), q = 1 - Math.pow(1 - u, 2.6), k = u >= 0.66 ? 99 : Math.floor(q * 13);
        rx = (1 - q) * TAU * 2.2;
        ry = (1 - q) * TAU * 3.1;
        rz = (1 - q) * 1.4;
        up = Math.sin(u * Math.PI) * 1.05;
        s = 1 + Math.exp(-e / 90) * 0.3 * Math.cos(e / 30);
        if (die.tick !== k) (die.tick = k), die.ms.forEach((m, i) => (m.map = m.emissiveMap = nums[k === 99 && i === 4 ? val - 1 : (k * 3 + i * 7 + off) % 10]));
        if (e > SPIN) {
          const p = (e - SPIN) / 320;
          s = 1.14 + Math.sin(cl(p, 0, 1) * Math.PI) * 0.34;
          hot = 0.4 + Math.exp(-(e - SPIN) / 160) * 1.3;
        }
        if (e > HOLDT) s *= 1 - sm(0, 130, e - HOLDT);
      }
      g.position.set(x0, y + up, z);
      g.rotation.set(-cur.p * 0.8, cur.y, 0, "YXZ");
      die.m.rotation.set(rx, ry, rz);
      die.m.scale.setScalar(Math.max(0.001, s));
      die.h.material.opacity = Math.min(1, hot);
      die.h.scale.setScalar(2.6 + hot);
      g.scale.setScalar(1.36);
      return 0;
    }
    /* لحظات المكعب لمرة وحدة: ضربة، وقفة، وطلوع الرقم */
    function dieMark(c, key, e, y, col) {
      const n = e < 0 ? 0 : e < SPIN ? 1 : e < HOLDT ? 2 : 3;
      if (c.dk !== key) (c.dk = key), (c.dn = 0);
      if (n <= c.dn) return;
      const late = n - c.dn > 1;
      c.dn = n;
      if (late) return;
      if (n === 1) K.shake(0.16), burst(c.x, y, c.z, 0xffe9a0, 18);
      else if (n === 2) burst(c.x, y, c.z, col, 24);
      else burst(c.x, y + 0.1, c.z, 0xffc83a, 44), K.shake(0.12);
    }

    const act_ = (v) => window.TFM_STAR_ME && v.ps[v.ti] && v.ps[v.ti].pid === window.TFM_STAR_ME;
    function update(s) {
      const { dt, now, v } = s, t = performance.now() / 1000;
      const w = canvas.clientWidth, h = canvas.clientHeight;
      if (!w || !h) return;
      if (w !== W || h !== H) (W = w), (H = h), K.resize(w, h);
      if (window.__HQ) K.quality.lv = 99;
      const k = (r) => 1 - Math.exp(-dt * r), el = now - v.at, turn = v.ph === "turn", asp = W / H;
      const tall = asp < 0.8 ? 1.32 : asp < 1.2 ? 1.12 : 1;
      const moving = turn && v.sub === "move" && v.path && v.path.length > 1;
      const sub = v.ph + v.sub + v.at;
      const fresh = wasSub !== sub;
      wasSub = sub;
      void lastNow;
      lastNow = now;

      /* مكان البائع: يختفي بدخان ويطلع بالمكان الجديد */
      const got = turn && v.sub === "got" ? v.got : null;
      const mN = got && el < 2300 ? got.from : v.star;
      if (merchant.n !== mN) {
        if (merchant.n >= 0) {
          const o = merchant.g.position;
          for (let i = 0; i < 16; i++) K.cloud(o.x + K.rnd(1.4), o.y + 0.6 + Math.random() * 2, o.z + K.rnd(1), K.rnd(1.6), 0.6 + Math.random(), K.rnd(1.6), 1.2, 0.9, { a: 0.6, b: 1.6 });
          starT = t;
        }
        merchant.n = mN;
        merchant.pop = 0;
        const q = shopAt[mN] || NODES[mN], n = NODES[mN];
        merchant.g.position.set(q.x, q.y, q.z);
        merchant.face = cl(Math.atan2(n.x - q.x, n.z - q.z), -0.7, 0.7);
        merchant.g.rotation.y = merchant.face;
        merchant.ring.position.set(n.x, n.y + 0.2, n.z);
        if (starN != null) for (let i = 0; i < 12; i++) K.cloud(q.x + K.rnd(1.4), q.y + 0.5 + Math.random() * 1.6, q.z + K.rnd(1), K.rnd(1.6), 0.6, K.rnd(1.6), 1.2, 0.9, { a: 0.6, b: 1.7 });
        starN = mN;
      }
      const showM = !["ready", "order", "over", "mgres"].includes(v.ph);
      merchant.g.visible = merchant.ring.visible = showM;
      merchant.pop = Math.min(1, merchant.pop + dt * 2);
      merchant.st.scale.setScalar(Math.max(0.01, back(merchant.pop)));
      merchant.s.m.rotation.y = Math.sin(t * 1.7) * 0.75;
      merchant.s.r.material.rotation = t * 0.3;
      merchant.s.g.position.set(0, 2.95 + Math.sin(t * 2.4) * 0.07, 0.1);
      merchant.s.g.visible = !got || el < 500 || el > 2300;
      /* رافع النجمة بيدينه، ويلوّح لما أحد يوصله */
      if (showM) CH.drive(THREE, merchant.c, { v: 0, air: 0, vy: 0, ov: turn && v.sub === "star" ? WAVEP(t) : { A: [[-2.85 + Math.sin(t * 2.4) * 0.05, 0.42, -0.35], [-2.85 + Math.sin(t * 2.4) * 0.05, 0.42, -0.35]], K: 260, C: 20 } }, dt);
      merchant.cape.rotation.x = 0.1 + Math.sin(t * 2.1) * 0.05;
      keepers.forEach((q) => {
        q.g.visible = Math.hypot(camera.position.x - q.g.position.x, camera.position.z - q.g.position.z) < 70;
        const at = turn && v.sub === "shop" && v.ps[v.ti] && v.ps[v.ti].n === q.i;
        if (q.g.visible) CH.drive(THREE, q.c, { v: 0, air: 0, vy: 0, ov: at ? WAVEP(t + q.t) : { A: [[-0.95, 0.2, -0.9], [-0.95 + Math.sin(t * 2 + q.t) * 0.08, 0.2, -0.9]], K: 240, C: 20 } }, dt);
      });
      merchant.beam.material.opacity = 0.34 + Math.sin(t * 2) * 0.06;
      merchant.ring.scale.setScalar(1 + Math.sin(t * 4) * 0.05);
      monument.m.rotation.y = t * 0.7;
      monument.g.position.y = 3 + Math.sin(t * 1.4) * 0.15;
      monument.r.material.rotation = t * 0.2;

      let active = null, actP = null;
      bigNum.visible = subNum.visible = numRay.visible = false;
      arrows.forEach((a) => (a.visible = false));
      const same = {};
      /* مشهد المنصة: بعد كل لعبة مصغرة وبنهاية الرحلة */
      const STAGE = (v.ph === "over" || (v.ph === "mgres" && v.sub === "show")) && S.REV[v.ph], HIDE = v.ph === "mgres";
      const RANK = v.ph === "over" ? v.ps.slice().sort((a, b) => b.s - a.s || b.c - a.c).map((p) => p.pid) : HIDE && v.mg && v.mg.res ? v.mg.res.map((r) => r[0]) : [];
      v.ps.forEach((p) => (same[p.n] = same[p.n] || []).push(p));
      const hitE = turn && v.sub === "dice" ? el - HIT : null;
      const fx = v.fx && turn && v.sub === "event" ? v.fx : null;

      v.ps.forEach((p, pi) => {
        const c = getChar(p, s.col[p.col]), isAct = turn && p.i === v.ti, n = NODES[p.n];
        let tx = c.x, ty = c.y, tz = c.z, spd = 0, hop = 0, face = cur.y, ov = null, air = 0, vy = 0, win = 0, hit = 0, lk = null;
        if (isAct && moving) {
          /* جري متواصل على منحنى الطريق: انطلاق ووصول ناعم، ونطة خفيفة على كل خانة */
          const N1 = v.path.length - 1, raw = cl(el / S.STEP, 0, N1), u = raw, i = Math.min(N1 - 1, Math.floor(u)), f = u - i;
          edge(v.path[i], v.path[i + 1], f, _a);
          edge(v.path[i], v.path[i + 1], Math.min(1, f + 0.05), _b);
          c.x = tx = _a.x;
          c.z = tz = _a.z;
          const run = raw < N1, dy = NODES[v.path[i + 1]].y - NODES[v.path[i]].y;
          hop = run ? Math.sin(f * Math.PI) * (0.2 + Math.abs(dy) * 0.4) : 0;
          c.y = ty = _a.y + TOP;
          spd = run ? Math.hypot(NODES[v.path[i + 1]].x - NODES[v.path[i]].x, NODES[v.path[i + 1]].z - NODES[v.path[i]].z) / (S.STEP / 1000) / CS : 0;
          if (f < 0.94 && run) c.face = Math.atan2(_b.x - _a.x, _b.z - _a.z);
          face = run ? c.face : cur.y;
          const st = Math.floor(raw);
          if (c.step !== st + v.at) {
            c.step = st + v.at;
            if (st > 0) {
              const q = NODES[v.path[st]];
              K.wave(q.x, q.z, TCOL[q.type][0], 1.5, null, q.y + 0.3);
              for (let j = 0; j < 4; j++) K.cloud(q.x + K.rnd(0.4), q.y + 0.4, q.z + K.rnd(0.4), K.rnd(1.2), 0.5, K.rnd(1.2), 0.42, 0.5, { a: 0.4, b: 1.5 });
            }
          }
          /* العد التنازلي فوق الراس */
          const rem = v.left + N1 - st;
          if (rem > 0) showNum(bigNum, rem, c.x, c.y + hop + 4.1, c.z, 1.1, "gold");
        } else {
          const g = same[p.n], alone = g.length < 2 || isAct;
          let q = [0, 0];
          if (v.ph === "order" || v.ph === "ready") q = [(pi - (v.ps.length - 1) / 2) * 2.45, 0.25];
          /* غير صاحب الدور يوقف على طرف الخانة، فما يغطي على اللي يمشي */
          else if (!isAct || !alone) q = isAct ? [0, 0] : SIDE[p.col % 4];
          tx = n.x + q[0];
          tz = n.z + q[1];
          ty = n.y + (Math.hypot(q[0], q[1]) > 1.6 ? 0.08 : TOP);
          if (STAGE) {
            /* المنصة: كل لاعب ينزل على درجته بلحظة كشفه */
            const rk = RANK.indexOf(p.pid), P = POD[rk] || POD[3], e2 = el - S.REV[v.ph][Math.max(0, rk)], [hh, inAir] = landing(e2);
            c.x = tx = podium.position.x + P[0];
            c.z = tz = podium.position.z;
            c.y = ty = podium.position.y + P[1] + 0.03;
            hop = hh;
            air = inAir;
            vy = -3;
            face = cur.y * 0.6;
            c.c.root.visible = c.sh.visible = e2 >= 0;
            if (e2 >= 420 && c.pk !== v.at) {
              c.pk = v.at;
              if (e2 < 1200) {
                for (let j = 0; j < 9; j++) K.cloud(tx + K.rnd(0.7), ty + 0.15, tz + 0.6 + K.rnd(0.5), K.rnd(2), 0.4, 0.6 + K.rnd(1), 0.6, 0.6, { a: 0.6, b: 1.6 });
                K.shake(rk ? 0.14 : 0.34);
                if (!rk) for (let j = -1; j < 2; j++) party(tx + j * 2.4, ty + 2.4, tz + 0.5, 34);
                burst(tx, ty + 1.6, tz + 0.4, s.col[p.col], rk ? 16 : 50);
                const r = v.ph === "mgres" && v.mg.res[rk];
                if (r) for (let j = 0, n = cl(r[1], 0, 14); j < n; j++) coin("in", tx, ty, tz, 0.1 + j * 0.05);
              }
            }
          }
          const d = Math.hypot(tx - c.x, tz - c.z);
          if (d > 5) {
            for (let j = 0; j < 8; j++) K.cloud(tx + K.rnd(0.5), ty + 0.5 + Math.random(), tz + K.rnd(0.5), K.rnd(1), 0.6, K.rnd(1), 0.7, 0.7, { a: 0.5, b: 1.6 });
            (c.x = tx), (c.y = ty), (c.z = tz);
          } else {
            const st = Math.min(d, dt * 4.2);
            if (d > 0.01) (c.x += ((tx - c.x) / d) * st), (c.z += ((tz - c.z) / d) * st);
            c.y += (ty - c.y) * k(12);
            spd = d > 0.08 ? 1.7 : 0;
            if (spd) face = Math.atan2(tx - c.x, tz - c.z);
          }
        }
        /* الرمية: استعداد ← قفزة ← لكمة للمكعب ← هبوط */
        const headY = 4.5;
        if (isAct && (v.sub === "roll" || v.sub === "dice")) {
          c.die = c.die || [mkDie(), mkDie()];
          const two = v.sub === "dice" ? v.dice.d.length > 1 : !!v.two, e = v.sub === "dice" ? el - HIT : -1e4;
          const J = v.sub === "dice" ? el : -1;
          if (J >= 0 && J < HIT - 260) ov = CROUCH;
          else if (J >= HIT - 260 && J < HIT + 330) {
            const u = (J - (HIT - 260)) / 590;
            hop = 4 * u * (1 - u) * 1.15;
            air = 1;
            vy = u < 0.45 ? 3 : -2;
            ov = u < 0.62 ? UPP : null;
          } else if (J >= HIT + SPIN) win = 1;
          const val = v.dice ? v.dice.d : [1, 1];
          c.die.forEach((d, i) => (i && !two ? (d.g.visible = false) : dieFx(d, c.x, c.y + headY, c.z, Math.max(-1, e) < 0 ? -1 : e, val[i] || 1, t, i, two)));
          if (v.sub === "dice") dieMark(c, v.dice.n, e, c.y + headY, 0xffffff);
          if (v.sub === "dice" && e >= HOLDT) {
            const sum = val.reduce((a, b) => a + b, 0) + v.dice.plus, parts = val.length > 1 || v.dice.plus;
            /* الرقم يطلع كبير، ثم ينزل لمكان العداد فوق الراس ويبدأ المشي */
            const q = e - HOLDT, dn = sm(620, 900, q);
            if (parts && q < 420) showNum(bigNum, val.length > 1 ? val.join("+") : val[0] + "+" + v.dice.plus, c.x, c.y + headY, c.z, 1.35, "blue");
            else {
              showNum(bigNum, sum, c.x, c.y + mix(headY + 0.1, 4.1, dn), c.z, mix(1.85, 1.15, dn), "gold");
              numRay.visible = dn < 1;
              numRay.position.copy(bigNum.position);
              numRay.scale.setScalar(5.2 * bigNum.scale.y / 2.4);
              numRay.material.rotation = t * 0.9;
              numRay.material.opacity = 0.75 * (1 - dn);
            }
          }
        } else if (v.ph === "order") {
          c.die = c.die || [mkDie(), mkDie()];
          c.die[1].g.visible = false;
          const val = v.ord[p.pid];
          if (val != null && c.ordT == null) c.ordT = t;
          if (val == null) c.ordT = null;
          const e = c.ordT == null ? -1e4 : (t - c.ordT) * 1000 - 330;
          if (c.ordT != null) dieMark(c, "o" + v.at0, e, c.y + headY, s.col[p.col]);
          if (c.ordT != null && e < 260) {
            const u = cl((e + 330) / 590, 0, 1);
            hop = 4 * u * (1 - u) * 1.15;
            air = 1;
            vy = u < 0.5 ? 3 : -2;
            ov = u < 0.62 ? UPP : null;
          }
          dieFx(c.die[0], c.x, c.y + headY, c.z, e < 0 ? -1 : e, val || 1, t, pi, 0);
          if (e >= HOLDT) {
            c.num = c.num || mkNum();
            showNum(c.num, val, c.x, c.y + headY - 0.45, c.z, 0.88, "gold");
            const best = Math.max(...Object.values(v.ord));
            if (v.sub === "sorted") val === best ? (win = 1) : null;
          }
        } else if (c.die) c.die.forEach((d) => (d.g.visible = false));
        if (c.num && v.ph !== "order") c.num.visible = false;

        if (isAct) {
          (active = c), (actP = p);
          if (v.sub === "fork" || v.sub === "shop" || v.sub === "thief") ov = THINK;
          const ks = v.sub === "shop" && keepers.find((q) => q.i === p.n);
          if (ks) (face = Math.atan2(ks.g.position.x - c.x, ks.g.position.z - c.z)), (ov = null);
          if (v.sub === "star" || 0) (face = Math.atan2(merchant.g.position.x - c.x, merchant.g.position.z - c.z)), (ov = WAVEP(t));
          if (got && el < 2600) (face = cur.y), (ov = el > 700 ? STARP : null), (hop = el > 700 && el < 1100 ? Math.sin(((el - 700) / 400) * Math.PI) * 0.7 : 0);
        } else if (fx && (fx.k === "coin" || fx.k === "luck") && fx.x === "rain") win = 1;
        if (fx && fx.pid === p.pid) {
          if (fx.k === "loss") fx.v ? (el < 700 ? (hit = 1 - el / 900) : (ov = SAD)) : null;
          else if (fx.k !== "swap") win = 1;
        } else if (fx && fx.x === "all") ov = SAD;
        if (STAGE && !air) {
          const rk = RANK.indexOf(p.pid), first = v.ph === "over" ? (v.win || []).includes(p.pid) : v.mg.res[rk] && v.mg.res[rk][2] === 1;
          if (first) (win = 1), (hop = Math.abs(Math.sin(t * 4.4)) * 0.4);
          else if (rk === 1) ov = WAVEP(t + 1);
          else if (rk === 3) ov = SAD;
        } else if (!STAGE) c.c.root.visible = c.sh.visible = !HIDE;
        c.ry += Math.atan2(Math.sin(face - c.ry), Math.cos(face - c.ry)) * k(isAct && moving ? 14 : 9);
        c.c.root.position.set(c.x, c.y + hop, c.z);
        c.c.root.rotation.y = c.ry;
        if (c.c.ring) c.c.ring.visible = c.c.disc.visible = hop < 0.3;
        c.sh.position.set(c.x, c.y + 0.03, c.z);
        c.sh.scale.setScalar(cl(1 - hop * 0.25, 0.4, 1));
        CH.drive(THREE, c.c, { v: spd, air: air || (hop > 0.32 && !moving && !win ? 1 : 0), vy, win, hit, ov, look: lk }, dt);
      });

      /* لحظات الأحداث: مرة وحدة لكل حدث */
      const fi = v.fx ? v.fx.i : 0;
      if (fxI !== fi) {
        if (fxI != null && v.fx) {
          const f = v.fx, c = chars.get(f.pid), nd = c && NODES[(v.ps.find((p) => p.pid === f.pid) || {}).n];
          if (c) {
            if (f.x === "rain") for (let i = 0; i < 40; i++) coin("rain", c.x, c.y, c.z, Math.random() * 0.9);
            else if (f.k === "coin" || f.k === "luck" || f.k === "duel") for (let i = 0, n = cl(Math.round((f.v || 3) * 1.1), 4, 16); i < n; i++) coin("in", c.x, c.y, c.z, i * 0.055);
            else if (f.k === "loss" && f.v) {
              for (let i = 0, n = cl(-f.v, 3, 12); i < n; i++) coin("out", c.x, c.y, c.z, (f.boss ? 1.5 : 0) + i * 0.03);
              K.shake(0.22);
            } else if (f.k === "gift") party(c.x, c.y + 1, c.z, 40), burst(c.x, c.y + 1.4, c.z, 0xff8ae0, 30);
            else if (f.k === "swap") v.ps.forEach((p) => burst(NODES[p.n].x, NODES[p.n].y + 1, NODES[p.n].z, 0x8ae0ff, 20));
            nd && K.wave(nd.x, nd.z, TCOL[nd.type][0], 3, null, nd.y + 0.32);
          }
        }
        fxI = fi;
      }
      /* النجمة: تطلع من الكشك، تدور، وتنزل فوق يد اللاعب */
      if (got && active) {
        const st = (update.star = update.star || mkStar(scene, 1));
        const a = cl((el - 300) / 900, 0, 1), e = sm(0, 1, a), o = merchant.g.position, cx = got.from === merchant.n ? o : shopAt[got.from] || o;
        st.g.visible = el > 300 && el < 2600;
        st.g.position.set(mix(cx.x, active.x, e), mix(cx.y + 3.1, active.y + 4.5, e) + Math.sin(a * Math.PI) * 1.6, mix(cx.z + 0.1, active.z, e));
        st.m.rotation.y = t * 4;
        st.r.material.rotation = t;
        st.g.scale.setScalar((0.5 + e * 0.45) * (1 - sm(2300, 2600, el)));
        if (el > 1150 && update.gk !== v.at) {
          update.gk = v.at;
          party(active.x, active.y + 3, active.z, 90);
          burst(active.x, active.y + 3.8, active.z, 0xffe05a, 70);
          K.wave(active.x, active.z, 0xffe08a, 4, null, active.y + 0.1);
          K.shake(0.2);
        }
      } else if (update.star) update.star.g.visible = false;
      /* الوحش */
      const bs = fx && fx.boss && active;
      boss.g.visible = !!bs;
      if (bs) {
        const u = el / 1000, r = u < 0.5 ? back(u / 0.5) : u > 2.3 ? 1 - sm(2.3, 2.75, u) : 1, roar = sm(0.4, 0.62, u) * (1 - sm(1.5, 1.85, u)), sh = roar * Math.sin(u * 46) * 0.03;
        const bx = active.x, bz = active.z - 4.2, by = active.y + 0.5;
        boss.g.position.set(bx, by - (1 - r) * 6.5, bz);
        boss.g.scale.setScalar(1.55);
        boss.bd.scale.set(1 + Math.sin(u * 5) * 0.015, 1 + Math.sin(u * 5 + 1) * 0.015, 1 + Math.sin(u * 5) * 0.02);
        boss.head.rotation.set(0.12 - roar * 0.34 + sh, sh * 1.6 + Math.sin(u * 2.2) * 0.12 * (1 - roar), sh);
        boss.jaw.rotation.x = 0.08 + roar * 0.42 + Math.abs(Math.sin(u * 9)) * 0.05;
        boss.arms.forEach((a, i) => {
          const k = i ? 1 : -1;
          a.rotation.set(-0.15 + roar * -0.25 + sh, 0, k * (Math.sin(u * 3 + i) * 0.08 + 0.1 - roar * 0.22));
        });
        boss.wings.forEach((a, i) => (a.rotation.y = (i ? 1 : -1) * (0.25 + Math.sin(u * 6.5) * 0.38)));
        boss.fire.material.opacity = 0.3 * r;
        boss.li.intensity = 22 * r;
        if (fresh) K.shake(0.45);
        if (roar > 0.5 && dt) K.shake(0.16);
        /* دخان أسود حول الجذع، وشرر من الفم */
        for (let i = 0; i < 2; i++) K.cloud(bx + K.rnd(1.9), by - 0.1 + Math.random() * 0.8, bz + 0.6 + K.rnd(1), K.rnd(1), 0.5 + Math.random(), 0.4 + K.rnd(0.6), 1.7, 1, { a: 0.5, b: 0.3, h: 0.1 });
        if (roar > 0.3) for (let i = 0; i < 3; i++) K.spark(bx + K.rnd(0.5), by + 4.1, bz + 2.4, K.rnd(2.4), K.rnd(1.6), 4 + Math.random() * 4, 0.6, 1, 0.5, 0.12);
      }
      /* أسهم الطرق */
      if (turn && v.sub === "fork" && active)
        NODES[actP.n].next.forEach((j, i) => {
          const a = arrows[i];
          if (!a) return;
          edge(actP.n, j, 0.58 + Math.sin(t * 5) * 0.05, _a);
          edge(actP.n, j, 0.72, _b);
          a.visible = true;
          a.position.set(_a.x, _a.y + 1.05, _a.z);
          a.rotation.y = Math.atan2(_b.x - _a.x, _b.z - _a.z) + Math.PI;
          a.scale.setScalar(0.95);
        });
      /* التتويج */
      if (v.ph === "over" || HIDE) {
        if (!overT) overT = t;
        podium.position.set(NODES[0].x - 1.22, NODES[0].y + 0.45, NODES[0].z + 0.5);
        if (v.ph === "over" && el > S.REV.over[0] && Math.random() < dt * 1.6) party(podium.position.x + K.rnd(5), podium.position.y + 3, podium.position.z + K.rnd(1), 22);
      } else if (overT) (overT = 0), (podium.position.y = -99);
      stepCoins(dt);
      stepConf(dt);
      fly(t);
      birds(t);

      /* ---- الإخراج ---- */
      const full = Math.max(80, 41 / (0.325 * asp));
      const fl = (n, d, p, key) => clearYaw(n, d, p, key);
      if (s.over) asp < 0.8 ? shot(2, 0, 0, 27 / (0.325 * asp), 1.12, Math.PI / 2, 3) : shot(2, 0, -5, full, 0.95, 0, 3);
      else if (v.ph === "ready") shot(0, 1, 1, full * 0.8, 0.5, Math.sin(t * 0.12) * 0.5, 2);
      else if (v.ph === "order") shot(NODES[0].x, NODES[0].y + 2.6, NODES[0].z, (asp < 1.35 ? 13.6 * Math.max(1, 1.12 / asp) : 13.6), 0.16, 0.0, 3);
      else if (v.ph === "intro" || (turn && v.sub === "got" && el > 2300)) {
        /* لقطة على مكان النجمة، وبالبداية نرجع بعدها للساحة */
        const n = NODES[v.star], back0 = v.ph === "intro" && el > 2900;
        if (back0) shot(0, 1, 9, 42 * tall, 0.6, 0, 2.2);
        else shot(mix(n.x, merchant.g.position.x, 0.6), n.y + 1.9, mix(n.z, merchant.g.position.z, 0.6), 12.5 * tall, 0.3, fl(v.star, 12, 0.3, "s"), 3.4);
      } else if (v.ph === "over" || HIDE) {
        /* المنصة فوق والبطاقات تحت، والكاميرا تقرّب لحظة كشف الأول */
        const z1 = STAGE ? sm(0, 500, el - S.REV[v.ph][0]) : 0;
        shot(podium.position.x + mix(1.22, 0.9, z1), podium.position.y + (asp < 1 ? 0.6 : 1.55), podium.position.z, mix(19.5, 18, z1) * Math.max(1, (asp < 1 ? 1.12 : 1.5) / asp), 0.13, Math.sin(t * 0.25) * 0.1, STAGE ? 2.6 : 9);
      }
      else if (turn && active) {
        const n = actP.n;
        if (moving) {
          const j = Math.min(v.path.length - 1, Math.floor(cl(el / S.STEP, 0, 99)) + 1), q = NODES[v.path[j]], d = 13 * tall;
          shot(mix(active.x, q.x, 0.4), active.y + 2.6, mix(active.z, q.z, 0.4) - 0.4, d, 0.42, fl(v.path[j], d, 0.44, "m"), 5);
        } else if (v.sub === "roll" || v.sub === "dice") {
          const d = (hitE != null && hitE > 0 ? 10.8 : 11.3) * tall;
          shot(active.x, active.y + 3.3, active.z, d * 1.16, 0.16, fl(n, 12, 0.2, "r"), 4);
        } else if (v.sub === "fork") shot(active.x, active.y + 1, active.z, 19 * tall, 0.8, fl(n, 19, 0.8, "f"), 3.5);
        else if (v.sub === "star" || v.sub === "got") shot(mix(active.x, merchant.g.position.x, 0.5), active.y + (v.sub === "star" ? 0.9 : 2.3), mix(active.z, merchant.g.position.z, 0.5), 13.5 * tall, 0.24, fl(n, 12, 0.22, "b"), 4);
        else if (v.sub === "shop" && kiosks.some((q) => q.i === n)) {
          const q = kiosks.find((o) => o.i === n), y0 = Math.atan2(NODES[n].x - q.x, NODES[n].z - q.z) + (asp > 1.1 ? 0.85 : 0.72), my = act_(v);
          const sx = my && asp > 1.1 ? -2.6 : 0;
          shot(mix(NODES[n].x, q.x, 0.62) + Math.cos(y0) * sx, q.y + (my && asp <= 1.1 ? -0.9 : 2.0), mix(NODES[n].z, q.z, 0.62) - Math.sin(y0) * sx, (my ? 12.5 : 11.5) * tall, 0.13, y0, 4);
        } else if (fx && fx.boss) shot(active.x, active.y + 3.7, active.z - 2, 17.5 * tall, 0.13, fl(n, 17, 0.13, "r"), 5);
        else if (fx && fx.x === "rain") shot(active.x, active.y + 2.6, active.z, 17 * tall, 0.4, fl(n, 17, 0.4, "e"), 3.5);
        else shot(active.x, active.y + 1.9, active.z, 10 * tall, 0.26, fl(n, 12, 0.26, "e"), 4);
      } else shot(0, 1, 1, full * 0.8, 0.62, Math.sin(t * 0.15) * 0.35, 2.4);
      const q = k(rate);
      if (update.first == null) (update.first = 1), look.copy(T0.l), Object.assign(cur, { d: T0.d * 1.25, p: T0.p, y: T0.y });
      /* انتقال بعيد؟ نقفز للّقطة بدل ما نطير فوق كل الخريطة */
      if (look.distanceTo(T0.l) > 18 && fresh && turn && v.sub === "roll") look.lerp(T0.l, 0.75);
      look.lerp(T0.l, q);
      cur.d += (T0.d * zm - cur.d) * q;
      cur.p += (cl(T0.p + up, 0.1, 1.4) - cur.p) * q;
      cur.y += (T0.y + uy - cur.y) * q;
      GRASS.forEach((e) => (e.visible = cur.d < 40));
      camera.aspect = asp;
      camera.position.set(look.x + Math.sin(cur.y) * Math.cos(cur.p) * cur.d, look.y + Math.sin(cur.p) * cur.d, look.z + Math.cos(cur.y) * Math.cos(cur.p) * cur.d);
      camera.position.y = Math.max(camera.position.y, ground(camera.position.x, camera.position.z) + 0.8, WL + 0.8);
      pos.copy(camera.position);
      camera.lookAt(look);
      camera.updateProjectionMatrix();
      scene.fog.near = Math.max(62, cur.d * 1.05);
      scene.fog.far = scene.fog.near + 190;
      /* الظل يتبع اللقطة عشان يكون حاد */
      if (sun.castShadow) {
        const r = cl(cur.d * 0.95, 13, 34), sc = sun.shadow.camera;
        if (Math.abs(sc.right - r) > 1.5) (sc.left = sc.bottom = -r), (sc.right = sc.top = r), sc.updateProjectionMatrix();
      }
      sun.target.position.set(Math.round(look.x), 0, Math.round(look.z));
      sun.position.set(sun.target.position.x + 15, 27, sun.target.position.z + 17);
      bbs.forEach((e) => e.quaternion.copy(camera.quaternion));
      K.frame(dt);
    }
    const bbs = scene.children.filter((e) => e.userData.bb);
    K.tune(scene, { basic: 1.1 });
    return {
      update,
      rotate,
      zoom,
      renderer,
      scene,
      camera,
      dispose() {
        K.dispose();
        scene.traverse((e) => e.geometry && e.geometry.dispose());
        TT.forEach((q) => q.dispose());
        renderer.dispose();
        setTimeout(() => canvas.isConnected || renderer.forceContextLoss(), 500);
      },
    };
  }
  window.STAR3D = { create, load, HIT };
})();
