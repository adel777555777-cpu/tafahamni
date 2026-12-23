/* =====================================================================
   سهم القوة الموحّد: ضغطة مطوّلة ترفع القوة وتنزلها بالتردد، والترك يرمي.
   القوة تبان على السهم نفسه: يمتلي ويغمق كل ما زادت، ويفتح كل ما نقصت، ويتموّج وقت الشحن.
   تستخدمه: طاولة التصادم، تحدي الكرات (وأي لعبة جديدة فيها رمية).
   ===================================================================== */
(function () {
  "use strict";
  const UP = 1300, /* ms من الصفر للقمة، ونفسها للنزول */
    TAP = 140; /* أقصر من كذا = لمسة بالغلط، ما ترمي */
  const level = (ms) => {
    const k = (Math.max(0, ms) / UP) % 2;
    return Math.max(5, Math.round((k <= 1 ? k : 2 - k) * 100));
  };
  function arrow(T, order) {
    const geo = new T.PlaneGeometry(1, 1);
    geo.translate(0.5, 0, 0);
    const mat = new T.ShaderMaterial({
      transparent: true,
      depthWrite: false,
      depthTest: false,
      toneMapped: false,
      fog: false,
      side: T.DoubleSide,
      uniforms: { t: { value: 0 }, p: { value: 0 }, on: { value: 0 }, op: { value: 1 }, S: { value: new T.Vector2(3, 0.7) }, c: { value: new T.Color() } },
      vertexShader: "varying vec2 v;void main(){v=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}",
      fragmentShader: `uniform float t,p,on,op;uniform vec2 S;uniform vec3 c;varying vec2 v;
void main(){float X=v.x*S.x,W=S.y,Y=(v.y-.5)*W*1.3;
Y+=on*(.2+p)*W*.045*sin(X*9.-t*(16.+p*16.))*smoothstep(0.,W,X);
float H=W*.95,hx=S.x-H,d=X<hx?abs(Y)-W*.3:max(hx-X,(abs(Y)-(S.x-X)/H*W*.5)*.88);
d=max(d,-X+.0);float fw=fwidth(d)+.001,a=1.-smoothstep(-fw,fw*.5,d);if(a<=0.)discard;
float u=v.x;
vec3 li=mix(vec3(1.),c,.38),dk=pow(c,vec3(1.7))*mix(1.,.62,p);
float f=1.-smoothstep(p-.012,p+.012,u);
vec3 b=mix(li,mix(mix(li,c,.75),dk,smoothstep(.05,.95,p)),f);
float r=.5+.5*sin(X*8.-t*(9.+p*12.));b*=1.-f*(.1+on*.24)*r;b+=f*on*.16*(1.-r)*c;
float tk=0.;for(int i=1;i<4;i++)tk=max(tk,1.-smoothstep(.012,.03,abs(X-S.x*float(i)*.25)));
b=mix(b,vec3(.08,.05,.1),tk*.45*step(abs(Y),W*.3));
b=mix(b,vec3(1.),(1.-smoothstep(.02,.05,abs(X-S.x*p)))*step(.02,p)*.95);
b=mix(b,vec3(1.),smoothstep(-W*.085,-W*.05,d));
gl_FragColor=vec4(b,a*op*mix(.8,1.,f));}`,
    });
    const m = new T.Mesh(geo, mat);
    m.rotation.order = "YXZ";
    m.frustumCulled = false;
    m.renderOrder = order || 5;
    m.visible = false;
    const U = mat.uniforms;
    return {
      mesh: m,
      /* o: {x,y,z,a (راديان: 0 = يمين، والموجب مع عقارب الساعة من فوق), L, W, p 0-100, on, col, op} */
      set(o) {
        if (!o) return void (m.visible = false);
        m.visible = true;
        m.position.set(o.x, o.y || 0.05, o.z);
        m.rotation.set(-Math.PI / 2, -o.a, 0);
        m.scale.set(o.L, o.W * 1.3, 1);
        U.S.value.set(o.L, o.W);
        U.t.value = (performance.now() / 1000) % 1000;
        U.p.value = o.p / 100;
        U.on.value = o.on ? 1 : 0;
        U.op.value = o.op == null ? 1 : o.op;
        U.c.value.set(o.col).convertLinearToSRGB();
      },
    };
  }
  /* نغمة الشحن: تعلى وتنزل مع السهم */
  function hum(st, api, p) {
    const k = Math.round(p / 8);
    if (st._hk === k) return;
    st._hk = k;
    try {
      api.sfx.chg && api.sfx.chg(p / 100);
    } catch (e) {}
  }
  /* هل اللمسة على السهم نفسه؟ (مسافة نقطة عن قطعة) */
  function near(px, pz, x, z, a, L, r) {
    const dx = Math.cos(a),
      dz = Math.sin(a),
      k = Math.max(-r, Math.min(L, (px - x) * dx + (pz - z) * dz));
    return Math.hypot(px - x - dx * k, pz - z - dz * k) < r;
  }
  window.TFM_POW = { UP, TAP, level, arrow, hum, near };
})();
