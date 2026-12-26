/* =====================================================================
   تفهمني — أجواء المابات (p112)
   سطر واحد لكل لعبة: TFM_SCN(THREE, scene, "الطابع", { r, y, ... })
   يضيف حسب الطابع: سماء وغيوم ونجوم وشهب، شرر حمم، يراعات، غبار مضيء،
   أشعة نور، طيور، بالونات وأعلام زينة، وجبال بعيدة. ويزيد حدة خامات الأرض.
   كل عنصر يحرّك نفسه وقت الرسم، وأمر رسم واحد تقريباً لكل عنصر (خفيف على الجوال).
   ===================================================================== */
(function () {
  "use strict";
  const TAU = Math.PI * 2;
  const mm = (q) => typeof matchMedia === "function" && matchMedia(q).matches;

  window.TFM_SCN = function (THREE, scene, theme, o) {
    try {
      return build(THREE, scene, theme, o || {});
    } catch (e) {
      /* الزينة ما توقف اللعبة أبداً */
      console.warn("scenery", e);
      return null;
    }
  };

  function build(THREE, scene, theme, o) {
    const mob = mm("(pointer: coarse)"),
      calm = mm("(prefers-reduced-motion: reduce)"),
      R = o.r || 12,
      Y = o.y || 0,
      root = new THREE.Group(),
      T = { value: 0 },
      t0 = performance.now();
    root.name = "tfm-scenery";
    scene.add(root);
    const now = () => ((performance.now() - t0) / 1000) % 3600;
    let seed = 7;
    const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647,
      between = (a, b) => a + rnd() * (b - a);
    /* ما تدخل في نقرات اللعبة ولا تنقص من الرؤية */
    const add = (m, order) => {
      m.frustumCulled = false;
      m.raycast = () => {};
      if (order != null) m.renderOrder = order;
      root.add(m);
      return m;
    };
    const tick = (m, fn) => {
      m.onBeforeRender = (renderer) => {
        const t = now();
        T.value = t;
        fn && fn(t, renderer);
      };
      return m;
    };
    const FRAG_END = "\n#include <tonemapping_fragment>\n#include <colorspace_fragment>\n";

    /* ---------- جزيئات مضيئة: شرر / يراعات / غبار / لمعات ماء ---------- */
    function motes(p) {
      const n = Math.round(p.n * (mob ? 0.55 : 1)) * (calm ? 0.5 : 1),
        N = Math.max(8, n | 0),
        pos = new Float32Array(N * 3),
        sd = new Float32Array(N * 4);
      for (let i = 0; i < N; i++) {
        let x, z, d;
        do {
          x = between(-1, 1);
          z = between(-1, 1);
          d = Math.hypot(x, z);
        } while (d > 1 || d < (p.hole || 0));
        pos.set([x * p.r, between(p.y0, p.y1), z * p.r], i * 3);
        sd.set([rnd(), rnd(), rnd(), rnd()], i * 4);
      }
      const g = new THREE.BufferGeometry();
      g.setAttribute("position", new THREE.BufferAttribute(pos, 3));
      g.setAttribute("aS", new THREE.BufferAttribute(sd, 4));
      const U = {
        uT: T,
        uH: { value: 400 },
        uC: { value: new THREE.Color(p.c) },
        uC2: { value: new THREE.Color(p.c2 || p.c) },
        uSize: { value: p.size },
        uSpan: { value: new THREE.Vector2(p.y0, p.y1 - p.y0) },
        uRise: { value: p.rise || 0 },
        uSway: { value: p.sway || 0.3 },
        uBlink: { value: p.blink || 0 },
        uA: { value: p.a == null ? 1 : p.a },
      };
      const m = new THREE.Points(
        g,
        new THREE.ShaderMaterial({
          uniforms: U,
          transparent: true,
          depthWrite: false,
          blending: THREE.AdditiveBlending,
          vertexShader: `attribute vec4 aS;uniform float uT,uH,uSize,uRise,uSway,uBlink;uniform vec2 uSpan;varying float vA,vK;
void main(){vec3 p=position;float t=uT*(.6+aS.x*.8);
p.y=uSpan.x+mod(p.y-uSpan.x+uRise*t,uSpan.y);
p.x+=sin(t*.7+aS.y*6.28)*uSway+sin(t*1.9+aS.z*9.)*uSway*.3;p.z+=cos(t*.6+aS.z*6.28)*uSway;
float k=(p.y-uSpan.x)/uSpan.y;
vA=(uRise!=0.?smoothstep(0.,.12,k)*(1.-smoothstep(.65,1.,k)):1.)*mix(1.,pow(.5+.5*sin(uT*(1.3+aS.w*2.2)+aS.y*30.),3.),uBlink);
vK=aS.w;vec4 mv=modelViewMatrix*vec4(p,1.);gl_Position=projectionMatrix*mv;
gl_PointSize=clamp(uSize*(.5+aS.z)*uH*projectionMatrix[1][1]*.5/max(.1,-mv.z),1.,64.);}`,
          fragmentShader: `uniform vec3 uC,uC2;uniform float uA;varying float vA,vK;
void main(){float d=length(gl_PointCoord-.5)*2.;if(d>1.)discard;float a=(exp(-d*d*5.)+.35*(1.-d))*vA*uA;
gl_FragColor=vec4(mix(uC,uC2,vK)*1.25,a);${FRAG_END}}`,
        }),
      );
      tick(m, (t, renderer) => {
        /* المضمار الطويل: الجزيئات تمشي مع الكاميرا */
        if (o.follow) root.position.z = o.follow.position.z - R * 0.6;
        const rt = renderer.getRenderTarget();
        U.uH.value = rt ? rt.height : renderer.domElement.height;
      });
      return add(m, 8);
    }

    /* ---------- قبة السماء: تدرّج وغيوم تتحرك وشمس أو قمر ونجوم ---------- */
    function sky(p) {
      const U = {
        uT: T,
        top: { value: new THREE.Color(p.top) },
        mid: { value: new THREE.Color(p.mid) },
        low: { value: new THREE.Color(p.low) },
        cl: { value: new THREE.Color(p.cloud || 0xffffff) },
        cov: { value: p.cov || 0 },
        star: { value: p.stars || 0 },
        sunC: { value: new THREE.Color(p.sun || 0x000000) },
        sunD: { value: new THREE.Vector3(...(p.sunDir || [0.4, 0.35, -0.85])).normalize() },
      };
      const m = new THREE.Mesh(
        new THREE.SphereGeometry(1, 32, 20),
        new THREE.ShaderMaterial({
          uniforms: U,
          side: THREE.BackSide,
          depthWrite: false,
          vertexShader: "varying vec3 d;void main(){d=position;vec4 p=projectionMatrix*viewMatrix*vec4(position*100.+cameraPosition,1.);gl_Position=p.xyww;}",
          fragmentShader: `uniform float uT,cov,star;uniform vec3 top,mid,low,cl,sunC,sunD;varying vec3 d;
float h(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453);}
float n(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h(i),h(i+vec2(1,0)),f.x),mix(h(i+vec2(0,1)),h(i+vec2(1,1)),f.x),f.y);}
float fb(vec2 p){return n(p)*.55+n(p*2.3+3.)*.3+n(p*5.1+7.)*.15;}
void main(){vec3 v=normalize(d);float y=v.y;
vec3 c=y>0.?mix(mid,top,pow(clamp(y*1.6,0.,1.),.7)):mix(mid,low,clamp(-y*3.,0.,1.));
float s=max(dot(v,sunD),0.);c+=sunC*(pow(s,600.)*3.+pow(s,30.)*.45+pow(s,4.)*.12);
if(star>0.){vec2 q=vec2(atan(v.x,v.z)*60.,y*90.);vec2 i=floor(q),f=fract(q)-.5;float r=h(i);
if(r>.955)c+=vec3(.9,.93,1.)*smoothstep(.22,0.,length(f-(vec2(h(i+7.),h(i+13.))-.5)*.5))*(.55+.45*sin(uT*(1.+r*3.)+r*40.))*star;
float neb=fb(vec2(atan(v.x,v.z)*2.2,y*4.)+4.);c+=mix(vec3(.16,.05,.32),vec3(.02,.14,.3),n(q*.03))*smoothstep(.45,.85,neb)*.7*star;}
if(cov>0.){vec2 q=v.xz/(abs(y)+.22)*1.6+vec2(uT*.012,uT*.004);float k=smoothstep(1.-cov,1.15-cov*.5,fb(q)+fb(q*3.)*.25);
c=mix(c,cl*(.85+.25*s),k*smoothstep(-.02,.12,y)*.9);}
gl_FragColor=vec4(c,1.);${FRAG_END}}`,
        }),
      );
      scene.background = null;
      return add(tick(m), -100);
    }

    /* ---------- شهاب كل كم ثانية ---------- */
    function meteor() {
      if (calm) return;
      const g = new THREE.BufferGeometry();
      g.setAttribute("position", new THREE.BufferAttribute(new Float32Array(6), 3));
      g.setAttribute("color", new THREE.BufferAttribute(new Float32Array([1.6, 1.7, 2, 0, 0, 0]), 3));
      const m = new THREE.Line(g, new THREE.LineBasicMaterial({ vertexColors: true, transparent: true, blending: THREE.AdditiveBlending, depthWrite: false, fog: false }));
      tick(m, (t) => {
        const c = Math.floor(t / 5.5),
          u = (t - c * 5.5) / 0.9,
          a = g.attributes.position;
        seed = 31 + c * 977;
        rnd();
        const x = between(-R * 2.5, R * 1.5),
          y = Y + between(R * 0.2, R * 0.9),
          z = -R * between(1.6, 2.6),
          L = u < 1 ? u : -99,
          P = (k) => [x + k * R * 1.4, y - k * R * 0.6, z];
        a.array.set([...P(L), ...P(L - 0.16)]);
        a.needsUpdate = true;
      });
      add(m, 2);
    }

    /* ---------- طيور تحوم ---------- */
    function birds(p) {
      if (calm) return;
      const wg = new THREE.BufferGeometry();
      wg.setAttribute("position", new THREE.Float32BufferAttribute([0, 0, -0.18, 1, 0, 0.1, 0, 0, 0.16], 3));
      const mat = new THREE.MeshBasicMaterial({ color: p.c || 0x2a2230, side: THREE.DoubleSide, fog: false });
      const n = p.n || 7;
      for (let i = 0; i < n; i++) {
        const b = new THREE.Group(),
          a = new THREE.Mesh(wg, mat),
          c = new THREE.Mesh(wg, mat),
          rr = p.r * between(0.65, 1.1),
          h = p.y + between(-0.6, 0.9),
          ph = rnd() * TAU,
          sp = between(0.09, 0.15) * (i % 3 ? 1 : -1),
          sz = p.s * between(0.7, 1.15);
        c.scale.x = -1;
        a.raycast = c.raycast = () => {};
        a.frustumCulled = c.frustumCulled = false;
        b.add(a, c);
        b.scale.setScalar(sz);
        tick(a, (t) => {
          const th = ph + t * sp,
            fl = Math.sin(t * 7 + ph * 3) * 0.55 * (0.35 + 0.65 * Math.max(0, Math.sin(t * 0.8 + ph)));
          b.position.set(Math.cos(th) * rr, h + Math.sin(t * 0.7 + ph) * 0.3, Math.sin(th) * rr);
          b.rotation.y = -th + (sp > 0 ? Math.PI : 0);
          a.rotation.z = fl;
          c.rotation.z = -fl;
        });
        root.add(b);
      }
    }

    /* ---------- بالونات ملوّنة تتمايل حول الساحة ---------- */
    function balloons(p) {
      const n = p.n || 10,
        col = [0xff4d6d, 0xffc43d, 0x3ddc97, 0x3aa0ff, 0xb56bff, 0xff8a3d],
        sg = new THREE.SphereGeometry(1, 18, 14),
        lg = new THREE.BufferGeometry().setFromPoints([new THREE.Vector3(0, -1.2, 0), new THREE.Vector3(0.12, -2.2, 0), new THREE.Vector3(-0.05, -3.2, 0)]),
        lm = new THREE.LineBasicMaterial({ color: 0xbfb6d8, transparent: true, opacity: 0.6 });
      for (let i = 0; i < n; i++) {
        const b = new THREE.Group(),
          c = col[i % col.length],
          s = new THREE.Mesh(sg, new THREE.MeshStandardMaterial({ color: c, roughness: 0.22, metalness: 0.15, emissive: c, emissiveIntensity: 0.22 })),
          a = (i / n) * TAU + rnd() * 0.4,
          rr = p.r * between(0.92, 1.12),
          h = p.y + between(-0.5, 1.2),
          ph = rnd() * TAU;
        s.scale.set(1, 1.22, 1);
        s.raycast = () => {};
        b.add(s, new THREE.Line(lg, lm));
        b.scale.setScalar(p.s * between(0.8, 1.15));
        b.position.set(Math.cos(a) * rr, h, Math.sin(a) * rr * (p.zk || 0.8));
        tick(s, (t) => {
          b.position.y = h + Math.sin(t * 0.9 + ph) * p.s * 0.6;
          b.rotation.z = Math.sin(t * 0.7 + ph) * 0.1;
        });
        root.add(b);
      }
    }

    /* ---------- حبال أعلام ولمبات زينة ---------- */
    function bunting(p) {
      const col = [0xff4d6d, 0xffc43d, 0x3ddc97, 0x3aa0ff, 0xffffff],
        pos = [],
        clr = [],
        bulbs = [],
        C = new THREE.Color(),
        line = [];
      p.lines.forEach(([a, b]) => {
        const A = new THREE.Vector3(...a),
          B = new THREE.Vector3(...b),
          L = A.distanceTo(B),
          n = Math.max(6, Math.round(L / (p.s * 2.2))),
          dir = B.clone().sub(A).normalize(),
          at = (u) => A.clone().lerp(B, u).add(new THREE.Vector3(0, -Math.sin(Math.PI * u) * L * 0.07, 0));
        for (let i = 0; i < n; i++) {
          const u = (i + 0.5) / n,
            q = at(u);
          line.push(at(i / n), at((i + 1) / n));
          if (i % 2) bulbs.push(q.x, q.y - p.s * 0.25, q.z);
          else {
            const l = q.clone().addScaledVector(dir, -p.s * 0.6),
              r = q.clone().addScaledVector(dir, p.s * 0.6);
            pos.push(l.x, l.y, l.z, r.x, r.y, r.z, q.x, q.y - p.s * 1.5, q.z);
            C.set(col[(i / 2) % col.length]);
            for (let k = 0; k < 3; k++) clr.push(C.r, C.g, C.b);
          }
        }
      });
      const g = new THREE.BufferGeometry();
      g.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3));
      g.setAttribute("color", new THREE.Float32BufferAttribute(clr, 3));
      add(new THREE.Mesh(g, new THREE.MeshBasicMaterial({ vertexColors: true, side: THREE.DoubleSide })));
      add(new THREE.LineSegments(new THREE.BufferGeometry().setFromPoints(line), new THREE.LineBasicMaterial({ color: 0x3a2a30 })));
      const bg = new THREE.BufferGeometry();
      bg.setAttribute("position", new THREE.Float32BufferAttribute(bulbs, 3));
      const dot = document.createElement("canvas");
      dot.width = dot.height = 64;
      const x = dot.getContext("2d"),
        gr = x.createRadialGradient(32, 32, 2, 32, 32, 31);
      gr.addColorStop(0, "#fff");
      gr.addColorStop(0.25, "#ffe9a8");
      gr.addColorStop(1, "rgba(255,170,40,0)");
      x.fillStyle = gr;
      x.fillRect(0, 0, 64, 64);
      const bm = new THREE.PointsMaterial({ map: new THREE.CanvasTexture(dot), size: p.s * 2.4, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending });
      add(tick(new THREE.Points(bg, bm), (t) => (bm.opacity = 0.85 + Math.sin(t * 3) * 0.15)), 3);
    }

    /* ---------- أشعة نور مايلة من فوق ---------- */
    function shafts(p) {
      const g = new THREE.CylinderGeometry(0.35, 1.7, 1, 24, 1, true);
      (p.at || []).forEach(([x, z, lean, c], i) => {
        const U = { uT: T, uC: { value: new THREE.Color(c) }, uA: { value: p.a || 0.16 } };
        const m = new THREE.Mesh(
          g,
          new THREE.ShaderMaterial({
            uniforms: U,
            transparent: true,
            depthWrite: false,
            side: THREE.DoubleSide,
            blending: THREE.AdditiveBlending,
            vertexShader: "varying vec2 v;varying float f;void main(){v=uv;vec3 n=normalize(normalMatrix*normal);vec4 mv=modelViewMatrix*vec4(position,1.);f=abs(dot(n,normalize(-mv.xyz)));gl_Position=projectionMatrix*mv;}",
            fragmentShader: `uniform float uT,uA;uniform vec3 uC;varying vec2 v;varying float f;void main(){float a=uA*pow(f,2.)*v.y*smoothstep(0.,.35,v.y)*(.8+.2*sin(uT*.8+v.x*25.+${i.toFixed(1)}));gl_FragColor=vec4(uC,a);${FRAG_END}}`,
          }),
        );
        m.scale.set(p.w, p.h, p.w);
        m.position.set(x, Y + p.h / 2, z);
        m.rotation.z = lean;
        add(tick(m), 7);
      });
    }

    /* ---------- جبال بعيدة على طبقتين ---------- */
    function mountains(p) {
      p.layers.forEach(([rad, h, c], li) => {
        const N = 160,
          pos = [],
          idx = [];
        for (let i = 0; i <= N; i++) {
          const a = (i / N) * TAU,
            k = i % N,
            peak = h * (0.55 + 0.25 * Math.sin((k / N) * TAU * 7 + li * 2) + 0.2 * Math.sin((k / N) * TAU * 17 + li) + 0.08 * Math.sin((k / N) * TAU * 43));
          pos.push(Math.cos(a) * rad, Y - 2, Math.sin(a) * rad, Math.cos(a) * rad, Y + peak, Math.sin(a) * rad);
          if (i < N) idx.push(i * 2, i * 2 + 1, i * 2 + 2, i * 2 + 1, i * 2 + 3, i * 2 + 2);
        }
        const g = new THREE.BufferGeometry();
        g.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3));
        g.setIndex(idx);
        add(new THREE.Mesh(g, new THREE.MeshBasicMaterial({ color: c, side: THREE.DoubleSide, fog: false })), -50 + li);
      });
    }

    /* ---------- غبار تحت أقدام الشخصيات: خطوات أثناء الجري ونفخة عند الهبوط ---------- */
    function footDust(color, glow) {
      if (calm) return;
      const N = mob ? 90 : 160,
        P = new Float32Array(N * 3),
        A = new Float32Array(N * 2),
        V = new Float32Array(N * 3),
        age = new Float32Array(N).fill(9),
        life = new Float32Array(N).fill(1),
        base = new Float32Array(N);
      const g = new THREE.BufferGeometry();
      g.setAttribute("position", new THREE.BufferAttribute(P, 3).setUsage(THREE.DynamicDrawUsage));
      g.setAttribute("aA", new THREE.BufferAttribute(A, 2).setUsage(THREE.DynamicDrawUsage));
      const U = { uH: { value: 400 }, uC: { value: new THREE.Color(color) } };
      const m = new THREE.Points(
        g,
        new THREE.ShaderMaterial({
          uniforms: U,
          transparent: true,
          depthWrite: false,
          blending: glow ? THREE.AdditiveBlending : THREE.NormalBlending,
          vertexShader: "attribute vec2 aA;uniform float uH;varying float vA;void main(){vA=aA.y;vec4 mv=modelViewMatrix*vec4(position,1.);gl_Position=projectionMatrix*mv;gl_PointSize=clamp(aA.x*uH*projectionMatrix[1][1]*.5/max(.1,-mv.z),0.,90.);}",
          fragmentShader: `uniform vec3 uC;varying float vA;void main(){float d=length(gl_PointCoord-.5)*2.;if(d>1.||vA<=0.)discard;gl_FragColor=vec4(uC,vA*(1.-d*d));${FRAG_END}}`,
        }),
      );
      let n = 0,
        last = 0;
      const seen = new WeakMap(),
        w = new THREE.Vector3(),
        sc = new THREE.Vector3();
      const puff = (x, y, z, vx, vz, s, l) => {
        n = (n + 1) % N;
        P.set([x, y, z], n * 3);
        V.set([vx, s * 0.9, vz], n * 3);
        age[n] = 0;
        life[n] = l;
        base[n] = s;
      };
      const inScene = (x) => {
        for (; x; x = x.parent) {
          if (!x.visible) return false;
          if (x === scene) return true;
        }
        return false;
      };
      tick(m, (t, renderer) => {
        const rt = renderer.getRenderTarget();
        U.uH.value = rt ? rt.height : renderer.domElement.height;
        const dt = Math.min(0.05, t - last);
        if (dt <= 0) return;
        last = t;
        for (const c of window.TFM_CHARS || []) {
          if (!inScene(c)) continue;
          c.getWorldPosition(w);
          const s = c.getWorldScale(sc).y;
          let q = seen.get(c);
          if (!q) {
            seen.set(c, (q = { x: w.x, y: w.y, z: w.z, d: 0, fall: 0, side: 1 }));
            continue;
          }
          const dx = w.x - q.x,
            dz = w.z - q.z,
            vy = (w.y - q.y) / dt,
            sp = Math.hypot(dx, dz) / dt;
          /* هبوط: كان نازل بسرعة ووقف */
          if (vy < -0.3 * s) q.fall = Math.max(q.fall, -vy);
          else if (q.fall > 1.6 * s && vy < 2 * s)
            for (let i = 0; i < 12; i++) {
              const a = (i / 12) * TAU;
              puff(w.x + Math.cos(a) * 0.2 * s, w.y + 0.14 * s, w.z + Math.sin(a) * 0.2 * s, Math.cos(a) * 1.3 * s, Math.sin(a) * 1.3 * s, 0.32 * s, 0.65);
            }
          if (vy > -0.3 * s) q.fall = 0;
          /* خطوات: نفخة كل مسافة خطوة (ونتجاهل النقلات المفاجئة) */
          if (sp > 0.9 * s && sp < 14 * s && Math.abs(vy) < 0.8 * s) {
            q.d += Math.hypot(dx, dz);
            if (q.d > 0.52 * s) {
              q.d = 0;
              q.side = -q.side;
              const l = Math.hypot(dx, dz) || 1,
                ox = (-dz / l) * 0.13 * s * q.side,
                oz = (dx / l) * 0.13 * s * q.side;
              for (let i = 0; i < 2; i++) puff(w.x + ox + between(-0.06, 0.06) * s, w.y + 0.14 * s, w.z + oz + between(-0.06, 0.06) * s, (-dx / l) * 0.35 * s + between(-0.2, 0.2) * s, (-dz / l) * 0.35 * s + between(-0.2, 0.2) * s, 0.17 * s, 0.5);
            }
          }
          q.x = w.x;
          q.y = w.y;
          q.z = w.z;
        }
        for (let i = 0; i < N; i++) {
          if ((age[i] += dt) >= life[i]) {
            A[i * 2 + 1] = 0;
            continue;
          }
          const u = age[i] / life[i],
            k = Math.exp(-dt * 3);
          for (let j = 0; j < 3; j++) (P[i * 3 + j] += V[i * 3 + j] * dt), (V[i * 3 + j] *= k);
          A[i * 2] = base[i] * (1 + u * 1.8);
          A[i * 2 + 1] = (glow ? 0.7 : 0.55) * (1 - u) * (1 - u);
        }
        g.attributes.position.needsUpdate = g.attributes.aA.needsUpdate = true;
      });
      add(m, 9);
    }

    /* ---------- الطوابع ---------- */
    const embers = (k) => {
      motes({ n: 220 * (k || 1), r: R * 1.5, y0: Y - 2.5, y1: Y + R * 0.75, size: R * 0.016, c: 0xff5a12, c2: 0xffc04a, rise: R * 0.11, sway: R * 0.035 });
      motes({ n: 40, r: R * 1.2, y0: Y - 1, y1: Y + R * 0.5, size: R * 0.028, c: 0xff3a08, c2: 0xff7a1e, rise: R * 0.05, sway: R * 0.05, a: 0.35 });
    };
    const fireflies = (n, c) => motes({ n: n || 70, r: R * 1.15, y0: Y + 0.4, y1: Y + R * 0.3, size: R * 0.022, c: c || 0xffd36a, c2: 0xc8ff8a, sway: R * 0.06, blink: 0.85 });
    const dust = (c, n) => motes({ n: n || 110, r: R, y0: Y + 0.2, y1: Y + R * 0.6, size: R * 0.009, c: c, sway: R * 0.05, rise: R * 0.008, a: 0.55 });
    const space = () => {
      motes({ n: 90, r: R * 1.6, y0: Y - 3, y1: Y + R * 0.7, size: R * 0.01, c: 0x7fd8ff, c2: 0xd39bff, sway: R * 0.05, rise: R * 0.02, hole: 0.55, blink: 0.4 });
    };

    const TH = {
      lava: () => embers(1),
      temple: () => {
        embers(0.45);
        fireflies(40, 0xffb050);
      },
      night: () => {
        sky({ top: 0x05061a, mid: 0x1c1440, low: 0x0b0913, stars: 1, sun: 0x8fa8ff, sunDir: [-0.5, 0.45, -0.75] });
        fireflies(80);
        meteor();
      },
      bazaar: () => {
        fireflies(120, 0xffc25a);
        sky({ top: 0x0a0c2c, mid: 0x3a2260, low: 0x1a1030, stars: 0.8, sun: 0x9ab0ff, sunDir: [-0.4, 0.4, -0.8] });
        meteor();
        birds({ n: 4, r: R * 0.8, y: Y + R * 0.55, s: R * 0.022, c: 0x120c22 });
      },
      space: () => {
        sky({ top: 0x03040f, mid: 0x120a30, low: 0x04040c, stars: 1 });
        space();
        meteor();
      },
      arena: () => {
        sky({ top: 0x0a0c1e, mid: 0x1a1438, low: 0x10121a, stars: 0.6 });
        space();
        dust(0x9ec8ff, 70);
      },
      party: () => {
        dust(0xffd9ff, 90);
        fireflies(40, 0xff9ad5);
        balloons({ n: mob ? 8 : 12, r: R * 1.05, y: Y + R * 0.16, s: R * 0.04, zk: 0.85 });
      },
      desert: () => {
        mountains({
          layers: [
            [R * 3.3, R * 0.95, 0x9a6a9c],
            [R * 2.8, R * 0.62, 0x744a78],
          ],
        });
        birds({ n: 11, r: R * 0.6, y: Y + R * 0.36, s: R * 0.034, c: 0x3a2440 });
        motes({ n: 130, r: R, y0: Y + 0.3, y1: Y + 7, size: 0.09, c: 0xffdfae, sway: 2.2, a: 0.45 });
      },
      water: () => {
        motes({ n: 120, r: R * 1.35, y0: Y - 0.15, y1: Y + 0.15, size: R * 0.007, c: 0xbff6ff, c2: 0xffffff, sway: 0.2, blink: 1, hole: 0.15 });
        dust(0xa8e8ff, 60);
        birds({ n: 6, r: R * 0.9, y: Y + R * 0.34, s: R * 0.03, c: 0xf4fbff });
      },
      storm: () => {
        sky({ top: 0x040a1c, mid: 0x15365c, low: 0x08182c, stars: 0.9, cloud: 0x46688c, cov: 0.55, sun: 0xbfd8ff, sunDir: [0.35, 0.5, -0.8] });
        motes({ n: 90, r: R * 1.4, y0: Y - 3, y1: Y + R * 0.4, size: R * 0.05, c: 0x5a86b8, sway: R * 0.08, a: 0.14, rise: R * 0.01 });
        fireflies(30, 0x9fd8ff);
        meteor();
      },
      table: () => {
        dust(0xffd98a, 130);
        shafts({
          w: R * 0.22,
          h: R * 1.1,
          a: 0.11,
          at: [
            [-R * 0.55, -R * 0.35, -0.28, 0xffe2a8],
            [R * 0.55, -R * 0.35, 0.28, 0xffc8a0],
          ],
        });
      },
      garden: () => {
        birds({ n: 8, r: R * 0.55, y: Y + R * 0.18, s: R * 0.008, c: 0xffffff });
        motes({ n: 160, r: R * 0.7, y0: Y + 0.5, y1: Y + R * 0.14, size: R * 0.004, c: 0xfff2a8, c2: 0xffb8e0, sway: R * 0.02, blink: 0.6 });
        balloons({ n: mob ? 6 : 10, r: R * 0.62, y: Y + R * 0.12, s: R * 0.013, zk: 1 });
      },
    };
    (TH[theme] || TH.arena)();
    const FD = { lava: [0xb89a8c], temple: [0xb89a8c], night: [0xd9bfa0], bazaar: [0xc8b0a0], desert: [0xf4d9b0], party: [0xffd6f0, 1], space: [0x8fd8ff, 1], arena: [0x9fdcff, 1], water: [0xe8fbff], storm: [0xbfe4ff, 1], table: [0xe8d2b0], garden: [0xe8dcb8] }[theme];
    if (FD) footDust(FD[0], FD[1]);
    if (o.bunting) bunting(o.bunting);

    /* خامات الأرض والجدران أوضح من الزوايا المايلة */
    setTimeout(() => {
      scene.traverse((m) => {
        [].concat(m.material || []).forEach((mt) => {
          ["map", "normalMap", "roughnessMap"].forEach((k) => {
            const t = mt && mt[k];
            if (t && t.image && !t.isRenderTargetTexture && t.anisotropy < 8) (t.anisotropy = 8), (t.needsUpdate = true);
          });
        });
      });
    }, 1200);
    return root;
  }
})();
