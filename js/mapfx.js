/* =====================================================================
   تفهمني — طقم رسم المابات: حمم بقشرة تتشقق وتجري، لهب حقيقي، براكين تثور،
   صخور يلمع عليها نور الحمم من تحت، وسماء بركانية.
   const F = TFM_MAP(THREE, K, { mob, scene })   (بعد TFM_CINE)
   كل الألوان هنا بالمدى الضوئي العالي؛ لو الجهاز ضعيف تتحول تلقائياً للرسم العادي.
   ===================================================================== */
(function () {
  "use strict";
  const TAU = Math.PI * 2,
    cl = (v, a, b) => Math.max(a, Math.min(b, v)),
    sm = (a, b, x) => ((x = cl((x - a) / (b - a), 0, 1)), x * x * (3 - 2 * x));
  const hash = (x, y, s) => {
    let h = (Math.imul(x, 374761393) + Math.imul(y, 668265263) + Math.imul(s, 1442695041)) | 0;
    h = Math.imul(h ^ (h >>> 13), 1274126177);
    return ((h ^ (h >>> 16)) >>> 0) / 4294967296;
  };
  /* بيانات الخامتين تنحسب مرة وحدة بالصفحة وتنشارك بين كل الألعاب */
  const BK = {};
  function bake(S) {
    if (BK[S]) return BK[S];
    const val = (x, y, p, s) => {
      x *= p;
      y *= p;
      const i = Math.floor(x), j = Math.floor(y);
      let u = x - i, v = y - j;
      u = u * u * (3 - 2 * u);
      v = v * v * (3 - 2 * v);
      const g = (a, b) => hash(((a % p) + p) % p, ((b % p) + p) % p, s);
      const a = g(i, j), b = g(i + 1, j), c = g(i, j + 1), d = g(i + 1, j + 1);
      return a + (b - a) * u + (c - a + (a - b - c + d) * u) * v;
    };
    const fb = (x, y, p, o, s) => {
      let a = 0.5, r = 0, n = 0;
      for (let i = 0; i < o; i++) (r += a * val(x, y, p, s + i)), (n += a), (a *= 0.5), (p *= 2);
      return r / n;
    };
    /* المسافة لحافة أقرب خلية (شقوق القشرة) ورقم الخلية */
    const cell = (x, y, p, s) => {
      x *= p;
      y *= p;
      const i = Math.floor(x), j = Math.floor(y);
      let d1 = 9, d2 = 9, id = 0;
      for (let b = -1; b < 2; b++)
        for (let a = -1; a < 2; a++) {
          const q = (((i + a) % p) + p) % p, w = (((j + b) % p) + p) % p;
          const dx = i + a + 0.15 + hash(q, w, s) * 0.7 - x, dy = j + b + 0.15 + hash(q, w, s + 5) * 0.7 - y, d = Math.sqrt(dx * dx + dy * dy);
          if (d < d1) (d2 = d1), (d1 = d), (id = hash(q, w, s + 9));
          else if (d < d2) d2 = d;
        }
      return [d2 - d1, id];
    };
    const H = new Float32Array(S * S), A = new Uint8Array(S * S * 4), B = new Uint8Array(S * S * 4);
    for (let y = 0; y < S; y++)
      for (let x = 0; x < S; x++) {
        const u = x / S, v = y / S, k = y * S + x, i = k * 4;
        const wx = fb(u, v, 6, 3, 11) - 0.5, wy = fb(u, v, 6, 3, 31) - 0.5;
        const c = cell(u + wx * 0.09, v + wy * 0.09, 5, 3), e = cell(u + wx * 0.07, v + wy * 0.07, 14, 7), f = fb(u, v, 16, 4, 51);
        /* حبال القشرة المتموجة (زي الحمم الحقيقية) */
        const rope = 0.5 + 0.5 * Math.sin((fb(u, v, 4, 3, 71) * 22 + c[1] * 9) * TAU * 0.55);
        H[k] = sm(0, 0.16, c[0]) * (0.42 + c[1] * 0.2 + f * 0.34 + rope * 0.12) + sm(0, 0.12, e[0]) * 0.1;
        A[i] = cl(H[k], 0, 1) * 255;
        A[i + 1] = cl(Math.max(1 - c[0] / 0.2, (1 - e[0] / 0.13) * 0.5), 0, 1) * 255;
        B[i] = fb(u, v, 4, 5, 101) * 255;
        B[i + 1] = fb(u, v, 6, 5, 131) * 255;
        B[i + 2] = fb(u, v, 3, 3, 161) * 255;
        B[i + 3] = 255;
      }
    const g = (x, y) => H[((y + S) % S) * S + ((x + S) % S)];
    for (let y = 0; y < S; y++)
      for (let x = 0; x < S; x++) {
        const i = (y * S + x) * 4, q = S * 0.018, dx = (g(x - 1, y) - g(x + 1, y)) * q, dy = (g(x, y - 1) - g(x, y + 1)) * q, l = 1 / Math.hypot(dx, dy, 1);
        A[i + 2] = (dx * l * 0.5 + 0.5) * 255;
        A[i + 3] = (dy * l * 0.5 + 0.5) * 255;
      }
    return (BK[S] = { A, B });
  }

  /* الإخراج: خطي مع التوهج، أو صورة عادية للأجهزة الضعيفة */
  const OUT = "vec4 fin(vec3 c,float a){c=max(c,0.);if(uL>.5)return vec4(c,a);c*=.8;c=clamp((c*(2.51*c+.03))/(c*(2.43*c+.59)+.14),0.,1.);return vec4(pow(c,vec3(1./2.2)),a);}\n";
  const LAVA = `uniform sampler2D lvT,nzT;
vec4 lvS(vec2 p,float t){vec2 f=(texture2D(nzT,p*.055).rg-.5)*1.5+vec2(.16,-.1);float a=fract(t*.05),b=fract(t*.05+.5);
vec4 q=texture2D(lvT,p*.15-f*a*.5),r=texture2D(lvT,p*.15+.37-f*b*.5);return mix(q,r,abs(a-.5)*2.);}
vec3 lvE(float T){vec3 c=vec3(.75,.045,.003)*smoothstep(0.,.4,T);c=mix(c,vec3(1.9,.34,.022),smoothstep(.3,.62,T));return mix(c,vec3(3.1,1.35,.3),smoothstep(.66,1.,T));}
/* heat: كم الحمم مكشوفة. ترجع لون خطي */
vec3 lavaC(vec2 p,float t,float heat){vec4 s=lvS(p,t);float m=texture2D(nzT,p*.038+vec2(t*.0021,-t*.0016)).b,m2=texture2D(nzT,p*.11-vec2(t*.006,t*.004)).r;
float h=smoothstep(.36,.72,m*.7+m2*.35)*.8+heat;
float T=pow(s.g,mix(3.4,1.,clamp(h,0.,1.)))*(.55+h*.6);T=max(T,smoothstep(.42,1.02,h*1.05+(.5-s.r)*.75+(m2-.5)*.4));T*=.9+.1*sin(t*1.3+m2*30.);
vec3 n=normalize(vec3((s.b-.5)*2.4,1.,(s.a-.5)*2.4));float d=max(dot(n,normalize(vec3(-.45,.75,.35))),0.);
vec3 k=vec3(.019,.0155,.0175)*(.3+s.r*1.2)*(.35+d*1.5)+vec3(.10,.017,.004)*h*(1.-s.r*.6);
return k+lvE(clamp(T,0.,1.))*(.75+.25*s.r);}
`;

  window.TFM_MAP = function (THREE, K, o) {
    o = o || {};
    const mob = o.mob, scene = o.scene, uT = K.uT, uL = K.uL;
    const S = mob ? 256 : 512, D = bake(S);
    const tx = (d, an) => {
      const t = new THREE.DataTexture(d, S, S);
      t.wrapS = t.wrapT = THREE.RepeatWrapping;
      t.magFilter = THREE.LinearFilter;
      t.minFilter = THREE.LinearMipmapLinearFilter;
      t.generateMipmaps = true;
      t.anisotropy = an;
      t.needsUpdate = true;
      return t;
    };
    const lvT = { value: tx(D.A, mob ? 4 : 8) }, nzT = { value: tx(D.B, 1) };
    const U = (x) => Object.assign({ t: uT, uL, lvT, nzT }, x || {});
    const WV = "varying vec3 w;void main(){vec4 q=modelMatrix*vec4(position,1.);w=q.xyz;gl_Position=projectionMatrix*viewMatrix*q;}";
    const raw = (m) => ((m.userData.raw = 1), m);

    /* ---------- سطح الحمم ---------- */
    /* q: k مقياس، heat حرارة، fade [قريب، بعيد]، far لون البعيد (خطي)، cz مركز يتحرك مع الكاميرا، sx ضغط المحور */
    function lava(q) {
      q = q || {};
      const f = q.fade || [16, 46], c = q.far || [0.012, 0.004, 0.006];
      return raw(
        new THREE.ShaderMaterial({
          uniforms: U({ cz: { value: q.cz || 0 }, cx: { value: q.cx || 0 }, ht: { value: q.heat || 0 } }),
          vertexShader: WV,
          fragmentShader: `uniform float t,uL,cz,cx,ht;varying vec3 w;${LAVA}${OUT}void main(){float d=length(vec2((w.x-cx)*${(q.sx || 1).toFixed(2)},w.z-cz));vec3 c=lavaC(w.xz*${(q.k || 1).toFixed(3)},t*${(q.v || 1).toFixed(2)},ht)*${(q.g || 1).toFixed(2)};gl_FragColor=fin(mix(c,vec3(${c.join(",")}),smoothstep(${f[0].toFixed(1)},${f[1].toFixed(1)},d)*.94),1.);}`,
        }),
      );
    }

    /* ---------- اللهب: لوحة تواجه الكاميرا، ألسنة تنفصل من فوق وقلب أبيض ---------- */
    let flM = null;
    function flame() {
      return (
        flM ||
        (flM = raw(
          new THREE.ShaderMaterial({
            transparent: true,
            depthWrite: false,
            blending: THREE.CustomBlending,
            blendSrc: THREE.OneFactor,
            blendDst: THREE.OneMinusSrcAlphaFactor,
            uniforms: U(),
            vertexShader: `varying vec2 v;varying float s;void main(){v=uv;s=fract(modelMatrix[3].x*.31+modelMatrix[3].z*.17+7.3);vec4 p=modelViewMatrix*vec4(0.,0.,0.,1.);vec2 k=vec2(length(modelMatrix[0].xyz),length(modelMatrix[1].xyz));vec2 q=position.xy;q.x*=1.5;q.y*=1.12;p.xy+=q*k;gl_Position=projectionMatrix*p;}`,
            fragmentShader: `uniform float t,uL;uniform sampler2D nzT;varying vec2 v;varying float s;${OUT}
void main(){float y=v.y,x=(v.x-.5)*3.;float tt=t+s*17.;
float a=texture2D(nzT,vec2(x*.13+s,y*.24-tt*.46)).r-.5,b=texture2D(nzT,vec2(x*.3-s*3.,y*.5-tt*.92)).g-.5,g=texture2D(nzT,vec2(s,tt*.21)).b-.5;
float X=x+(a*2.9+b*1.5)*smoothstep(.0,.7,y)+g*1.6*y*y;
float W=.92*pow(max(1.-y,0.),.62)*(.42+.58*smoothstep(-.02,.2,y))*(1.+g*.5);
float f=1.-abs(X)/max(W,.02);f-=(.5-b*2.9-a*1.5)*smoothstep(.14,1.,y)*1.2;f*=smoothstep(0.,.05,y);
float body=smoothstep(.0,.2,f),mid=smoothstep(.14,.55,f),core=smoothstep(.5,1.05,f)*smoothstep(.75,.12,y);
vec3 c=vec3(1.5,.13,.008)*body;c=mix(c,vec3(2.7,.62,.05),mid);c=mix(c,vec3(3.6,2.1,.62),core);
c*=.55+.45*smoothstep(0.,.16,y);
float r=length(vec2(x*.8,(y-.3)*1.7));float ha=max(0.,1.-r);c+=vec3(.55,.12,.015)*ha*ha*(.55+g*.6);
gl_FragColor=fin(c,1.);gl_FragColor.a=uL>.5?body*.55:max(body*.6,0.);if(uL<.5)gl_FragColor.rgb*=smoothstep(.0,.12,body+ha*ha*.4);}`,
          }),
        ))
      );
    }

    /* ---------- جدار نار (للفخاخ): t الوقت، k الارتفاع 0..1 ---------- */
    const wallFire = () =>
      raw(new THREE.ShaderMaterial({
        transparent: true, depthWrite: false, side: THREE.DoubleSide, blending: THREE.AdditiveBlending,
        uniforms: { t: { value: 0 }, k: { value: 0 }, uL, nzT },
        vertexShader: "varying vec2 v;varying float s;void main(){v=uv;s=position.x*.9+position.z*1.3;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}",
        fragmentShader: `uniform float t,k,uL;uniform sampler2D nzT;varying vec2 v;varying float s;${OUT}void main(){if(k<.01)discard;float y=v.y/k;
float w=texture2D(nzT,vec2(s*.1,v.y*.2-t*.35)).b-.5;float a=texture2D(nzT,vec2(s*.19+w*.16,v.y*.34-t*.75)).r,b=texture2D(nzT,vec2(s*.47-w*.1,v.y*.72-t*1.35)).g;
float f=a*.75+b*.45-y*.62-.06;float q=smoothstep(.0,.1,f)*smoothstep(1.02,.75,y);vec3 c=mix(vec3(1.1,.075,.005),vec3(2.2,.5,.04),smoothstep(.08,.3,f));c=mix(c,vec3(3.,1.7,.5),smoothstep(.3,.62,f));
gl_FragColor=fin(c*q*.62,1.);gl_FragColor.rgb*=smoothstep(0.,.02,q);}`,
      }));

    /* ---------- صخور ينعكس عليها نور الحمم من تحت ---------- */
    let ng = 0;
    function glow(m, y, h, k) {
      const old = m.onBeforeCompile, key = m.customProgramCacheKey ? m.customProgramCacheKey() : "", id = ++ng;
      m.onBeforeCompile = (s, r) => {
        old && old.call(m, s, r);
        s.vertexShader = "varying float gwY;varying vec3 gwP;\n" + s.vertexShader.replace("#include <project_vertex>", `#include <project_vertex>
{vec4 gq=vec4(transformed,1.);
#ifdef USE_INSTANCING
gq=instanceMatrix*gq;
#endif
gq=modelMatrix*gq;gwP=gq.xyz;gwY=gq.y;}`);
        Object.assign(s.uniforms, { gwT: uT, gwN: nzT });
        s.fragmentShader = "uniform float gwT;uniform sampler2D gwN;varying float gwY;varying vec3 gwP;\n" + s.fragmentShader.replace("#include <emissivemap_fragment>", `#include <emissivemap_fragment>
{float gy=max(gwY-(${y.toFixed(2)}),0.),gu=dot(normal,(viewMatrix*vec4(0.,1.,0.,0.)).xyz);
float gf=.72+.56*texture2D(gwN,gwP.xz*.05+vec2(gwT*.03,gwT*.021)).r;
totalEmissiveRadiance+=(diffuseColor.rgb*2.2+.02)*vec3(1.,.2,.03)*exp(-gy/${h.toFixed(2)})*(1.05-gu*.75)*gf*${(k || 1).toFixed(2)};
totalEmissiveRadiance+=vec3(1.1,.12,.01)*exp(-gy/${(h * 0.1).toFixed(4)})*gf*gf*${(0.75 * (k || 1)).toFixed(2)};}`);
      };
      m.customProgramCacheKey = () => key + "gw" + id;
      return m;
    }

    /* ---------- رذاذ حمم يطير من نقطة (كله على كرت الشاشة) ---------- */
    function spray(x, y, z, n, up, sp, size) {
      n = mob ? Math.ceil(n * 0.5) : n;
      const a = new Float32Array(n * 3), b = new Float32Array(n * 2), g = new THREE.BufferGeometry();
      for (let i = 0; i < n; i++) {
        const q = hash(i, 3, 5) * TAU, r = Math.sqrt(hash(i, 7, 5));
        a.set([Math.cos(q) * r * sp, up * (0.55 + hash(i, 9, 5) * 0.5), Math.sin(q) * r * sp], i * 3);
        b.set([hash(i, 1, 5), hash(i, 2, 5)], i * 2);
      }
      g.setAttribute("position", new THREE.BufferAttribute(a, 3));
      g.setAttribute("aS", new THREE.BufferAttribute(b, 2));
      const h = { value: 500 };
      const m = new THREE.Points(g, raw(new THREE.ShaderMaterial({
        transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, uniforms: U({ h }),
        /* الثوران يجي دفعات: قوي ثم يهدى */
        vertexShader: `attribute vec2 aS;uniform float t,h;varying float k;void main(){float G=${(up * 0.95).toFixed(2)},L=2.*${up.toFixed(2)}/G,u=fract(t/L*.8+aS.x),q=u*L;float c=floor(t/L*.8+aS.x);float pw=.45+.55*pow(.5+.5*sin(c*2.1+aS.x*5.),2.);vec3 p=position*pw*q;p.y-=.5*G*q*q;vec4 e=modelViewMatrix*vec4(p,1.);gl_Position=projectionMatrix*e;k=1.-u;gl_PointSize=clamp(${size.toFixed(3)}*(.5+aS.y)*h*projectionMatrix[1][1]*.5/max(.1,-e.z),1.,40.);}`,
        fragmentShader: `uniform float uL;varying float k;${OUT}void main(){float d=length(gl_PointCoord-.5)*2.;if(d>1.)discard;gl_FragColor=fin(mix(vec3(1.3,.1,.01),vec3(3.4,1.5,.3),k*k)*(1.-d*d)*smoothstep(0.,.2,k),1.);}`,
      })));
      m.position.set(x, y, z);
      m.frustumCulled = false;
      m.raycast = () => {};
      m.renderOrder = 5;
      m.onBeforeRender = (r) => {
        const rt = r.getRenderTarget();
        h.value = rt ? rt.height : r.domElement.height;
      };
      return m;
    }

    /* ---------- عمود دخان يطلع من الفوهة ---------- */
    function plume(x, y, z, w, h) {
      const g = new THREE.PlaneGeometry(1, 1);
      g.translate(0, 0.5, 0);
      const m = new THREE.Mesh(g, raw(new THREE.ShaderMaterial({
        transparent: true, depthWrite: false, uniforms: U(),
        vertexShader: `varying vec2 v;void main(){v=uv;vec4 p=modelViewMatrix*vec4(0.,0.,0.,1.);vec3 u=normalize((viewMatrix*vec4(0.,1.,0.,0.)).xyz);vec3 r=normalize(cross(u,vec3(0.,0.,1.))+vec3(1e-4,0.,0.));p.xyz+=r*position.x*${w.toFixed(2)}+u*position.y*${h.toFixed(2)};gl_Position=projectionMatrix*p;}`,
        fragmentShader: `uniform float t,uL;uniform sampler2D nzT;varying vec2 v;${OUT}void main(){float y=v.y,x=(v.x-.5)*2.;float a=texture2D(nzT,vec2(x*.22,y*.35-t*.035)).r,b=texture2D(nzT,vec2(x*.5+.3,y*.8-t*.07)).g;
x+=y*y*.35+(a-.5)*.5*y;float W=mix(.13,.62,pow(y,.7));float d=1.-abs(x)/W;float k=smoothstep(0.,.75,d+(a-.5)*1.5+(b-.5)*.9)*smoothstep(1.,.5,y)*smoothstep(0.,.03,y);
vec3 c=mix(vec3(.030,.022,.026),vec3(.13,.09,.09),b*b*1.5*smoothstep(-.5,.6,-x/W+a-.3));c+=vec3(1.5,.24,.025)*exp(-y*6.5)*(.25+b);gl_FragColor=fin(c,k*.86);}`,
      })));
      m.position.set(x, y, z);
      m.frustumCulled = false;
      m.raycast = () => {};
      m.renderOrder = 4;
      return m;
    }

    /* ---------- بركان كامل: مخروط بأخاديد، أنهار حمم نازلة، فوهة، ثوران ودخان ---------- */
    /* q: x,y,z, r نصف القطر، h الارتفاع، c لون الصخر، seed، smoke, spray, face اتجاه أكثر الأنهار (زاوية) */
    function volcano(q) {
      const { x, y, z, r, h } = q, sd = q.seed || 1, grp = new THREE.Group(), cr = q.cr || 0.17;
      grp.position.set(x, y, z);
      (q.p || scene).add(grp);
      const nS = q.n || 5, fa = q.face == null ? Math.PI / 2 : q.face, st = [];
      for (let i = 0; i < nS; i++) st.push(fa + (i - (nS - 1) / 2) * 0.72 + (hash(i, sd, 3) - 0.5) * 0.4);
      const NA = mob ? 72 : 128, NY = mob ? 26 : 44, pos = [], idx = [], uv = [];
      const N3 = K.f3;
      for (let j = 0; j <= NY + 4; j++)
        for (let i = 0; i <= NA; i++) {
          const a = ((i % NA) / NA) * TAU, ca = Math.cos(a), sa = Math.sin(a), u = Math.min(1, j / NY);
          let R = r * (cr + (1 - cr) * Math.pow(1 - u, 1.75)), Y = u * h;
          if (j > NY) (R = r * cr * (1 - (j - NY) * 0.13)), (Y = h * (1 - (j - NY) * 0.045));
          const rd = Math.abs(N3(ca * 3.4 + 9 + sd, u * 1.1 + 3, sa * 3.4 + 9, 3) - 0.5) * 2, bl = N3(ca * 7 + 5, u * 6 + sd, sa * 7 + 5, 3) - 0.5;
          let k = 1 + (rd * 0.55 - 0.13) * (1 - u * 0.75) + bl * 0.16;
          /* الأنهار محفورة بالجبل */
          st.forEach((s, n) => {
            const w = s + Math.sin(u * 7 + n * 2) * 0.07 * (1 - u * 0.5), d = Math.atan2(Math.sin(a - w), Math.cos(a - w)) * R;
            k -= Math.exp((-d * d) / (r * r * 0.0036)) * 0.09;
          });
          uv.push((i / NA) * 7, u * 2.6);
          pos.push(ca * R * k, Y + (j >= NY - 1 && j <= NY + 1 ? (N3(ca * 4 + 3, sd, sa * 4 + 3, 2) - 0.45) * h * 0.11 : bl * h * 0.05), sa * R * k);
        }
      for (let j = 0; j < NY + 4; j++)
        for (let i = 0; i < NA; i++) {
          const a = j * (NA + 1) + i, b = a + NA + 1;
          idx.push(a, b, a + 1, b, b + 1, a + 1);
        }
      const g = new THREE.BufferGeometry();
      g.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3));
      g.setAttribute("uv", new THREE.Float32BufferAttribute(uv, 2));
      g.setIndex(idx);
      g.computeVertexNormals();
      const m = K.stone("rock", new THREE.Color(q.c || 0xffffff).multiplyScalar(q.ck || 0.72), { envMapIntensity: 0.4 }), old = m.onBeforeCompile;
      m.onBeforeCompile = (s, rr) => {
        old && old.call(m, s, rr);
        Object.assign(s.uniforms, { vT: uT, lvT, nzT });
        s.vertexShader = "varying vec3 vlP;\n" + s.vertexShader.replace("#include <begin_vertex>", "#include <begin_vertex>\nvlP=position;");
        s.fragmentShader = "uniform float vT;varying vec3 vlP;\n" + LAVA + s.fragmentShader.replace("#include <emissivemap_fragment>", `#include <emissivemap_fragment>
{float u=clamp(vlP.y/${h.toFixed(2)},0.,1.),an=atan(vlP.z,vlP.x),rd=length(vlP.xz),T=0.;
vec2 ns=texture2D(nzT,vec2(an*.7,u*1.3)).rg-.5;
${st.map((s, n) => `{float w=${s.toFixed(3)}+sin(u*7.+${(n * 2).toFixed(1)})*.07*(1.-u*.5)+ns.x*.12;float d=an-w;d=abs(atan(sin(d),cos(d)))*rd/${r.toFixed(2)};float W=${(0.03 + hash(n, sd, 8) * 0.026).toFixed(3)}*(1.+ns.y*1.2)*(1.25-u*.5);T=max(T,smoothstep(W,W*.25,d)*smoothstep(${(hash(n, sd, 4) * 0.42).toFixed(2)},${(hash(n, sd, 4) * 0.42 + 0.12).toFixed(2)},u+ns.x*.1));}`).join("\n")}
float fl=texture2D(nzT,vec2(an*3.,u*2.6+vT*.05)).r,cr=texture2D(lvT,vec2(an*1.9,u*2.2+vT*.03)).g;
T*=.62+fl*.62;T=max(T-cr*.12,0.);T=max(T,smoothstep(.965,1.02,u+ns.y*.06)*.9*step(rd,${(r * cr * 1.15).toFixed(2)}));
/* شقوق دقيقة متوهجة قرب الفوهة */
float fc=texture2D(lvT,vec2(an*1.3,u*2.)).g;T=max(T,pow(fc,3.)*smoothstep(.55,1.,u)*.5);
totalEmissiveRadiance+=lvE(clamp(T,0.,1.))*${(q.g || 1).toFixed(2)}+vec3(.35,.045,.004)*(smoothstep(.72,1.05,u)*.6+exp(-u*9.)*.5)*diffuseColor.r*3.;
diffuseColor.rgb*=1.-T*.7;}`);
      };
      const id = ++ng;
      m.customProgramCacheKey = () => "volc" + id;
      m.side = THREE.DoubleSide;
      const cone = new THREE.Mesh(g, m);
      cone.receiveShadow = true;
      grp.add(cone);
      const pool = new THREE.Mesh(new THREE.CircleGeometry(r * cr * 0.95, 28).rotateX(-Math.PI / 2), lava({ k: 9 / r, heat: 0.75, fade: [900, 999], v: 3 }));
      pool.position.y = h * 0.9;
      grp.add(pool);
      if (q.smoke !== 0) grp.add(plume(0, h * 0.92, 0, r * (q.sw || 1.9), h * (q.sh || 2.1)));
      if (q.spray !== 0) grp.add(spray(0, h * 0.95, 0, q.sn || 90, h * 0.62, r * 0.17, r * 0.035));
      return grp;
    }

    /* ---------- فقاعات تنفجر على سطح الحمم ---------- */
    function pops(y, r0, r1, n, k) {
      n = mob ? Math.ceil(n * 0.5) : n;
      const P = 9, a = new Float32Array(n * P * 3), b = new Float32Array(n * P * 4), g = new THREE.BufferGeometry();
      for (let i = 0; i < n; i++)
        for (let j = 0; j < P; j++) {
          const e = i * P + j, q = hash(i, 21, 2) * TAU, d = r0 + Math.sqrt(hash(i, 23, 2)) * (r1 - r0), c = (j / P) * TAU + hash(j, i, 4);
          a.set([Math.cos(q) * d, y, Math.sin(q) * d], e * 3);
          b.set([Math.cos(c) * (0.35 + hash(j, i, 6) * 0.6), Math.sin(c) * (0.35 + hash(j, i, 8) * 0.6), 0.6 + hash(j, i, 9) * 0.5, hash(i, 31, 2) * 6], e * 4);
        }
      g.setAttribute("position", new THREE.BufferAttribute(a, 3));
      g.setAttribute("aS", new THREE.BufferAttribute(b, 4));
      const h = { value: 500 };
      const m = new THREE.Points(g, raw(new THREE.ShaderMaterial({
        transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, uniforms: U({ h }),
        vertexShader: `attribute vec4 aS;uniform float t,h;varying float k;void main(){float q=mod(t+aS.w*2.3,5.+aS.w)*1.;vec3 p=position;p.xz+=aS.xy*q*${(1.3 * k).toFixed(2)};p.y+=(aS.z*3.6*q-4.6*q*q)*${k.toFixed(2)};k=q<.9?1.-q/.9:0.;vec4 e=modelViewMatrix*vec4(p,1.);gl_Position=k>0.?projectionMatrix*e:vec4(2.,2.,2.,1.);gl_PointSize=clamp(${(0.17 * k).toFixed(3)}*(.4+aS.z)*h*projectionMatrix[1][1]*.5/max(.1,-e.z),1.,40.);}`,
        fragmentShader: `uniform float uL;varying float k;${OUT}void main(){float d=length(gl_PointCoord-.5)*2.;if(d>1.)discard;gl_FragColor=fin(mix(vec3(1.4,.12,.01),vec3(3.2,1.2,.2),k)*(1.-d*d),1.);}`,
      })));
      m.frustumCulled = false;
      m.raycast = () => {};
      m.renderOrder = 3;
      m.onBeforeRender = (r) => {
        const rt = r.getRenderTarget();
        h.value = rt ? rt.height : r.domElement.height;
      };
      scene.add(m);
      return m;
    }

    /* ---------- سماء بركانية: سحب دخان ينورها وهج من تحت ---------- */
    function sky() {
      const m = new THREE.Mesh(new THREE.SphereGeometry(1, 32, 20), raw(new THREE.ShaderMaterial({
        side: THREE.BackSide, depthWrite: false, uniforms: U(),
        vertexShader: "varying vec3 d;void main(){d=position;vec4 p=projectionMatrix*viewMatrix*vec4(position*90.+cameraPosition,1.);gl_Position=p.xyww;}",
        fragmentShader: `uniform float t,uL;uniform sampler2D nzT;varying vec3 d;${OUT}void main(){vec3 n=normalize(d);float y=n.y;vec2 q=n.xz/(abs(y)+.28);float a=texture2D(nzT,q*.16+vec2(t*.0022,0.)).r,b=texture2D(nzT,q*.43-vec2(t*.004,t*.001)).g;float c=smoothstep(.36,.72,a*.7+b*.34);
vec3 k=mix(vec3(.016,.012,.026),vec3(.006,.006,.016),smoothstep(0.,.6,y));k=mix(k,mix(vec3(.10,.026,.016),vec3(.020,.013,.022),smoothstep(0.,.4,y)),c*.9);k+=vec3(.16,.026,.006)*exp(-abs(y)*9.)*(.5+b*.7);gl_FragColor=fin(k,1.);}`,
      })));
      m.frustumCulled = false;
      m.raycast = () => {};
      m.renderOrder = -100;
      scene.background = null;
      scene.add(m);
      return m;
    }
    return { lava, flame, wallFire, glow, volcano, spray, plume, pops, sky, LAVA, OUT, U, nzT, lvT, raw };
  };
})();
