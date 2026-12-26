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
  const HIP = 0.375, ANK = 0.125, SHY = 0.7, SHX = 0.177, UP = 0.178, LO = 0.166, GUN = [0, 0.6, 0.33];
  /* الساق بركبة والذراع بكوع لكل الألعاب. الساق الأطول ترفع الجسم، فنصغّر الهيكل شوي عشان يبقى الطول ومنطقة الإصابة مثل ما هي */
  const LGK = 0.205, HK = 0.522, FIT = 0.92;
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
  /* لمعة ناعمة على الأطراف وظل خفيف من تحت: تعطي المجسم حجم حقيقي بدل اللون المسطح */
  /* p114: الشخصية تنفصل عن الماب: حافة نور أوضح (باردة للون الأسود والغامق) وتشبع أعلى شوي من الأرضية */
  const RIM = "{vec3 rU=(viewMatrix*vec4(0.,1.,0.,0.)).xyz;float rD=dot(normal,rU),rM=pow(1.-clamp(dot(normal,normalize(vViewPosition)),0.,1.),2.2);diffuseColor.rgb*=mix(.62,1.08,smoothstep(-.95,.35,rD));float rL=dot(diffuseColor.rgb,vec3(.3,.6,.1)),rK=1.-smoothstep(.012,.11,rL);diffuseColor.rgb=max(mix(vec3(rL),diffuseColor.rgb,1.12),0.);vec3 rC=mix(mix(diffuseColor.rgb,vec3(1.),.36),vec3(.52,.66,.95),rK);totalEmissiveRadiance+=rC*rM*(.3+.62*smoothstep(-.4,.9,rD))*(1.+rK*.45)+vec3(.012,.015,.022)*rK;}";
  /* قماش اللبس (تيشيرت وجينز): خامة وحدة بألوان على النقاط، والخياطة والجيوب والشعار مرسومة حسابياً (بدون صور).
     cuv: x حول الجسم، y النوع: <0 جلد، 2.. رجل الجينز، 4.. تيشيرت، 6.. ورك الجينز، 8.. حواف */
  const CLOTH = {
    v: "attribute vec2 cuv;varying vec2 vCu;\n",
    v2: "#include <project_vertex>\nvCu=cuv;",
    f: `varying vec2 vCu;
float ln(float d,float w){float f=fwidth(d);return (1.-smoothstep(w,w+f*1.2,abs(d)))*clamp(w*3./max(f,1e-5),0.,1.);}
vec3 cloth(vec3 c){
 vec3 th=mix(c*2.4+.06,vec3(1.,.72,.3),.55);
 if(vCu.y<0.)return c;
 if(vCu.y<3.5){float v=vCu.y-2.,x=vCu.x,s=min(abs(fract(x+.5)-.5),abs(x-.5))*.33;
  float fr=max(0.,sin(x*6.28318));c*=1.+.34*fr*exp(-pow((v-.3)/.2,2.))+.2*fr*exp(-pow((v-.62)/.1,2.));
  c*=1.-.35*ln(s,.0012);c=mix(c,th,(ln(s-.0052,.0011))*step(.32,fract(v*46.))*step(v,.9));return c;}
 if(vCu.y<5.5){float a=(vCu.x>.5?vCu.x-1.:vCu.x)*1.2,y=(vCu.y-4.)*.31;
  c=mix(c,c*.72,ln(y-.022,.0014));
  vec2 p=vec2(a-.062,y-.2)/.034;float b=step(abs(p.x),1.)*step(-.75,p.y)*step(p.y,mix(.05,.85,abs(fract(p.x*1.)-.5)*2.)*step(.0,1.));
  float w=fwidth(p.x);c=mix(c,vec3(.95,.92,.86),b*clamp(1.6-w*1.4,0.,1.));return c;}
 if(vCu.y<7.5){float a=(vCu.x>.5?vCu.x-1.:vCu.x)*1.2,y=(vCu.y-6.)*.2,q=abs(a),st=step(.35,fract((a+y)*95.));
  c=mix(c,th,ln(a-.014,.0016)*step(.07,y)*st);c*=1.-.4*ln(a,.0014)*step(.05,y);
  float fp=y-(.165-(q-.07)*1.05);c*=1.-.35*ln(fp,.0014)*step(.07,q)*step(q,.17);c=mix(c,th,ln(fp+.008,.0014)*step(.07,q)*step(q,.17)*st);
  float bq=abs(q-.43),bx=max(bq-.062,max(y-.158,.062+bq*.35-y));c=mix(c,th,ln(bx,.0016)*st);c*=1.+.12*step(bx,0.);return c;}
 return c;}
`,
    f2: "#include <color_fragment>\ndiffuseColor.rgb=cloth(diffuseColor.rgb);",
    r: "#include <roughnessmap_fragment>\nroughnessFactor=vCu.y<0.?.42:vCu.y>7.5?.6:.86;",
  };
  function weave(s) {
    s.vertexShader = CLOTH.v + s.vertexShader.replace("#include <project_vertex>", CLOTH.v2);
    s.fragmentShader = CLOTH.f + s.fragmentShader.replace("#include <color_fragment>", CLOTH.f2).replace("#include <roughnessmap_fragment>", CLOTH.r);
  }
  function skin(m) {
    m.onBeforeCompile = (s) => {
      m.userData.cloth && weave(s);
      s.fragmentShader = s.fragmentShader.replace("#include <emissivemap_fragment>", "#include <emissivemap_fragment>\n" + RIM);
    };
    m.customProgramCacheKey = () => "tfmSkin" + (m.userData.cloth ? "C" : "");
    return m;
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
    /* لبس الجذع: تيشيرت (بطية تحت وياقة) وورك الجينز وحزام وإبزيم. [المجسم، رقم اللون، نوع القماش] */
    const rad = (y) => (y < 0.4965 ? Math.sqrt(Math.max(0, 1 - Math.pow(1 - (y - B0) / (Rb * 0.95), 2))) * Rb : y < 0.66 ? Rb + ((y - 0.4965) / 0.1635) * (R * 0.955 - Rb) : y < 0.86 ? R * (0.955 + ((y - 0.66) / 0.2) * 0.045) : R);
    const lathe = (L, col, kind, y0, y1) => {
      const q = new THREE.LatheGeometry(L.map(([r, y]) => new THREE.Vector2(r, y)), 36);
      q.applyMatrix4(mt(0, 0, 0, 1, 1, 0.92));
      const n = q.attributes.position.count, u = q.attributes.uv.array, P = q.attributes.position.array, cu = [];
      for (let i = 0; i < n; i++) cu.push(u[i * 2], kind + Math.max(0, Math.min(1, (P[i * 3 + 1] - y0) / (y1 - y0))));
      return { g: q, col, cu };
    };
    const plain = (q, m, col) => {
      q = q.clone();
      m && q.applyMatrix4(m);
      return { g: q, col, cu: Array.from({ length: q.attributes.position.count }, () => [0, 9]).flat() };
    };
    const arcL = (n, f) => Array.from({ length: n }, (_, i) => f(i / (n - 1)));
    const tee = lathe([[rad(0.5) + 0.003, 0.502], [rad(0.5) + 0.018, 0.496], [rad(0.5) + 0.023, 0.503], ...arcL(9, (u) => [rad(0.52 + u * 0.275) + 0.021 - 0.009 * Math.min(1, u * 1.4), 0.52 + u * 0.275]), [rad(0.8) + 0.004, 0.803]], 0, 4, 0.496, 0.806);
    const hipG = lathe([...arcL(9, (u) => ((u = B0 - 0.008 + u * 0.155), [Math.max(0.0005, rad(Math.max(B0, u)) + (u < B0 ? 0 : 0.0085)), u])), [rad(0.5) + 0.0085, 0.5], [rad(0.5) + 0.0085, 0.515]], 1, 6, B0, B0 + 0.2);
    const wear = [
      tee, hipG,
      plain(new THREE.TorusGeometry(R + 0.0035, 0.0105, 10, 36), mt(0, 0.803, 0, 1, 0.92, 1, Math.PI / 2), 2),
      lathe([[rad(0.485) + 0.008, 0.474], [rad(0.485) + 0.0155, 0.476], [rad(0.485) + 0.0165, 0.497], [rad(0.485) + 0.008, 0.499]], 3, 8, 0, 1),
      plain(new THREE.BoxGeometry(0.052, 0.034, 0.012), mt(0, 0.4865, 0.1725), 4),
    ];
    /* العيون ملزوقة على الجسم. مركزها محور الجسم عشان تلف يمين ويسار */
    const EY = 0.9, EZ = 0.171;
    const eye = merge(THREE, [-1, 1].map((s) => [cap(0.03, 0.078, 5, 14), mt(0.064 * s, EY, EZ, 1, 1, 0.42, 0, 0.36 * s)]));
    const glint = merge(THREE, [-1, 1].flatMap((s) => [[sph(0.0165, 12, 10), mt(0.064 * s + 0.005, EY + 0.036, EZ + 0.0125, 1, 1.35, 0.4, 0, 0.36 * s)], [sph(0.0075, 10, 8), mt(0.064 * s - 0.008, EY - 0.036, EZ + 0.0135, 1, 1, 0.4, 0, 0.36 * s)]]));
    /* القفاز: كف ممتلي وأربع أصابع بمفصلين وإبهام وحافة. نفس المجسم له وضعية مقفولة (قبضة) ونتدرج بينهم.
       الأصابع لتحت (-Y) والإبهام لقدام، والكف لجهة الجسم (s اليد: -1 أو 1) */
    const hand = (s, k) => {
      const L = [[sph(0.06, 18, 14), mt(0.004 * s, -0.05, -0.001, 0.72, 1, 1.02)], [sph(0.04, 14, 10), mt(-0.012 * s, -0.045, 0.034, 0.8, 1.15, 0.95)]];
      const J = (x, y, z, rx, rz) => new THREE.Matrix4().compose(new THREE.Vector3(x, y, z), new THREE.Quaternion().setFromEuler(new THREE.Euler(rx, 0, rz, "ZXY")), new THREE.Vector3(1, 1, 1));
      [[0.036, 0.16, 0.92], [0.012, 0.04, 1], [-0.013, -0.05, 0.97], [-0.036, -0.17, 0.82]].forEach(([z, sp, l]) => {
        const c1 = -s * (0.16 + k * 1.25), c2 = -s * (0.28 + k * 1.35), a = J(0, -0.086, z, -sp * (1 - k * 0.8), c1), r = 0.0168;
        L.push([cap(r, 0.026 * l, 4, 10), a.clone().multiply(mt(0, -0.015 * l, 0))]);
        L.push([cap(r * 0.93, 0.022 * l, 4, 10), a.clone().multiply(J(0, -0.031 * l, 0, 0, c2 * 0.62)).multiply(mt(0, -0.013 * l, 0))]);
      });
      const th = J(-0.008 * s, -0.03, 0.044, -0.85 + k * 0.5, -s * (0.25 + k * 0.75));
      L.push([cap(0.0185, 0.03, 4, 10), th.clone().multiply(mt(0, -0.018, 0))]);
      L.push([cap(0.017, 0.018, 4, 10), th.clone().multiply(J(0, -0.04, 0, 0, -s * (0.15 + k * 0.7))).multiply(mt(0, -0.01, 0))]);
      L.push([new THREE.TorusGeometry(0.0405, 0.0165, 10, 22), mt(0, 0.004, 0, 1, 1, 1, Math.PI / 2)]);
      L.push([new THREE.CylinderGeometry(0.036, 0.045, 0.03, 18, 1, true), mt(0, -0.012, 0)]);
      return merge(THREE, L);
    };
    const gloves = [-1, 1].map((s) => {
      const a = hand(s, 0.12), b = hand(s, 1);
      a.morphAttributes.position = [b.attributes.position];
      a.morphAttributes.normal = [b.attributes.normal];
      return a;
    });
    const glove = hand(1, 0.25);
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
    const knee = new THREE.SphereGeometry(0.0505, 16, 12);
    knee.userData.cu = Array.from({ length: knee.attributes.position.count }, () => [0.25, 2.5]).flat();
    return (geo = { knee, wear, body, eye, glint, glove, gloves, shoeC, shoeW, boxing, bcuff, mt, merge });
  }
  /* ---------- الأطراف المرنة: أنبوب واحد ينحني بنعومة عند المفصل (مو قطعتين صلبة) ---------- */
  const SEG = 14;
  /* صفوف الأنبوب: [الموضع، سماكة القماش، رقم اللون، النوع]. صفين بنفس الموضع = حافة حادة (نهاية الكم والثنية) */
  const ROWS = {
    arm: [[0, 0.0125, 0, 4.5], [0.09, 0.0125, 0, 4.5], [0.18, 0.012, 0, 4.5], [0.26, 0.0125, 0, 4.5], [0.33, 0.0135, 0, 4.5], [0.33, 0.0145, 2, 9], [0.375, 0.015, 2, 9], [0.38, 0, 5, -1], [0.42, 0, 5, -1], [0.46, 0, 5, -1], [0.5, 0, 5, -1], [0.54, 0, 5, -1], [0.58, 0, 5, -1], [0.62, 0, 5, -1], [0.67, 0, 5, -1], [0.78, 0, 5, -1], [0.89, 0, 5, -1], [1, 0, 5, -1]],
    leg: [0, 0.1, 0.2, 0.28, 0.34, 0.39, 0.43, 0.465, 0.5, 0.535, 0.57, 0.61, 0.66, 0.72, 0.8, 0.86].map((u) => [u, u > 0.6 ? 0.002 + (u - 0.6) * 0.02 : 0.002, 1, 2 + u]).concat([[0.86, 0.0135, 6, 9], [0.93, 0.0145, 6, 9], [0.935, 0.004, 6, 9], [1, 0.004, 6, 9]]),
  };
  const JN = (u) => ((u = Math.max(0, Math.min(1, (u - 0.14) / 0.72))), u * u * (3 - 2 * u)); /* توزيع الانحناء حول المفصل */
  function tube(THREE, r0, r1, kind, pal) {
    const W = ROWS[kind], NR = W.length, g = new THREE.BufferGeometry(), n = (NR + 4) * (SEG + 1), idx = [], col = [], cu = [];
    g.setAttribute("position", new THREE.BufferAttribute(new Float32Array(n * 3), 3).setUsage(THREE.DynamicDrawUsage));
    g.setAttribute("normal", new THREE.BufferAttribute(new Float32Array(n * 3), 3).setUsage(THREE.DynamicDrawUsage));
    for (let i = 0; i < NR + 4; i++) {
      const w = W[Math.max(0, Math.min(NR - 1, i - 2))], c = pal[w[2]];
      for (let k = 0; k <= SEG; k++) col.push(c.r, c.g, c.b), cu.push(k / SEG, w[3]);
    }
    g.setAttribute("color", new THREE.Float32BufferAttribute(col, 3));
    g.setAttribute("cuv", new THREE.Float32BufferAttribute(cu, 2));
    for (let i = 0; i < NR + 3; i++)
      for (let k = 0; k < SEG; k++) {
        const a = i * (SEG + 1) + k, b = a + SEG + 1;
        idx.push(a, a + 1, b, b, a + 1, b + 1);
      }
    g.setIndex(idx);
    g.userData = { r0, r1, b: 9, l: 0, W, mid: W.findIndex((w) => w[0] === 0.5) };
    return g;
  }
  /* يرسم الأنبوب نازل لتحت بطول len وانحناء b (موجب = لقدام) ويرجع مكان وزاوية طرفه */
  const END = { y: 0, z: 0 };
  /* ركبة بمفصل واضح: الفخذ والساق مستقيمين والثني بالنص */
  const jk = (u) => ((u = Math.max(0, Math.min(1, (u - 0.33) / 0.34))), u * u * (3 - 2 * u));
  const jb = (c) => (c >= 1 ? 0 : 2 * Math.acos(Math.max(0, c))); /* انحناء المفصل الواضح حسب المسافة */
  function setTube(g, len, b) {
    const U = g.userData, W = U.W, NR = W.length, t0 = W[0][1], t1 = W[NR - 1][1], jn = U.j ? jk : JN, P = g.attributes.position.array, N = g.attributes.normal.array;
    const same = Math.abs(U.b - b) < 0.002 && Math.abs(U.l - len) < 0.0005;
    let y = 0, z = 0, o = 0;
    const ring = (y, z, a, rr, ny) => {
      const ca = Math.cos(a), sa = Math.sin(a), cn = Math.sqrt(1 - ny * ny);
      for (let k = 0; k <= SEG; k++) {
        const q = (k / SEG) * TAU, x = Math.cos(q), w = Math.sin(q);
        P[o] = x * rr;
        P[o + 1] = y + w * rr * sa;
        P[o + 2] = z + w * rr * ca;
        N[o] = x * cn;
        N[o + 1] = w * cn * sa - ny * ca;
        N[o + 2] = w * cn * ca + ny * sa;
        o += 3;
      }
    };
    if (!same) {
      ring(U.r0 + t0, 0, 0, 0.001, -1);
      ring((U.r0 + t0) * 0.7, 0, 0, (U.r0 + t0) * 0.72, -0.7);
    }
    for (let i = 0; i < NR; i++) {
      const u = W[i][0], a = b * jn(u);
      if (!same) ring(y, z, a, U.r0 + (U.r1 - U.r0) * u + W[i][1], 0);
      if (i === U.mid) (U.my = y), (U.mz = z);
      const du = i < NR - 1 ? W[i + 1][0] - u : 0;
      if (du > 0)
        for (let k = 0; k < 3; k++) {
          const h = b * jn(u + ((k + 0.5) / 3) * du), d = (len * du) / 3;
          y -= Math.cos(h) * d;
          z += Math.sin(h) * d;
        }
    }
    if (!same) {
      const c = Math.cos(b), q = Math.sin(b);
const e1 = U.r1 + t1;
      ring(y - c * e1 * 0.7, z + q * e1 * 0.7, b, e1 * 0.72, 0.7);
      ring(y - c * e1, z + q * e1, b, 0.001, 1);
      g.attributes.position.needsUpdate = g.attributes.normal.needsUpdate = true;
      U.b = b;
      U.l = len;
    }
    END.y = y;
    END.z = z;
    return END;
  }
  /* الجسم نفسه ينحني شوي (قصور ذاتي): ax قدام/ورا، az يمين/يسار */
  function flex(c, ax, az) {
    const g = c.body.geometry;
    if (Math.abs(g.userData.x - ax) < 0.003 && Math.abs(g.userData.z - az) < 0.003) return;
    g.userData.x = ax;
    g.userData.z = az;
    for (const B of c.bend) {
      const P = B.g.attributes.position.array, N = B.g.attributes.normal.array, p = B.p, n = B.n;
      for (let i = 0; i < P.length; i += 3) {
        const u = Math.max(0, (p[i + 1] - 0.335) / 0.865), q = u * u, a = ax * q, b = az * q;
        P[i] = p[i] - b * 0.42 * u;
        P[i + 1] = p[i + 1] - (a * p[i + 2] - b * p[i]) - (a * a + b * b) * 0.12;
        P[i + 2] = p[i + 2] + a * 0.42 * u;
        N[i] = n[i] - b * n[i + 1];
        N[i + 1] = n[i + 1] - a * n[i + 2] + b * n[i];
        N[i + 2] = n[i + 2] + a * n[i + 1];
      }
      B.g.attributes.position.needsUpdate = B.g.attributes.normal.needsUpdate = true;
    }
    const q = 0.427;
    c.fx.position.set(-az * q * 0.27, 0.9 + 0, ax * q * 0.27);
    c.fx.rotation.set(ax * q, 0, az * q);
  }
  /* ألوان اللبس من لون الشخصية: تيشيرت أغمق بدرجة، جينز بنفس اللون، وحواف فاتحة */
  function outfit(THREE, col) {
    const h = {}, C3 = (H, S, L) => new THREE.Color().setHSL(H, S, L, THREE.SRGBColorSpace);
    col.getHSL(h, THREE.SRGBColorSpace);
    if (h.s < 0.08 && (h.l > 0.75 || h.l < 0.2)) {
      /* أبيض وأسود: لبس بنفس اللون بدرجات واضحة */
      const w = h.l > 0.75, G = (L) => C3(0.6, w ? 0.03 : 0.04, L);
      return w ? [G(0.8), G(0.62), G(0.3), C3(0.07, 0.35, 0.11), C3(0.12, 0.75, 0.6), col.clone(), G(0.8)] : [G(0.2), G(0.27), G(0.9), C3(0.07, 0.35, 0.11), C3(0.12, 0.75, 0.6), col.clone(), G(0.5)];
    }
    const s = h.s < 0.08 ? 0 : 1, y = h.h > 0.1 && h.h < 0.19 ? 1 : 0;
    return [
      C3(h.h - y * 0.018, Math.min(0.95, h.s * 0.95) * s, Math.max(0.16, Math.min(0.42, h.l * (y ? 0.72 : 0.66)))),
      C3(h.h - y * 0.022, (y ? 0.72 : 0.62) * s, y ? 0.33 : 0.31),
      C3(h.h, 0.55 * s, 0.93),
      C3(0.07, 0.35, 0.11),
      C3(0.12, 0.75, 0.6),
      col.clone(),
      C3(h.h - y * 0.02, 0.5 * s, y ? 0.56 : 0.55),
    ];
  }
  function dress(THREE, L, pal) {
    const g = merge(THREE, L.map((w) => [w.g])), col = [], cu = [];
    L.forEach((w) => {
      const c = pal[w.col];
      for (let i = 0; i < w.g.attributes.position.count; i++) col.push(c.r, c.g, c.b);
      cu.push(...w.cu);
    });
    g.setAttribute("color", new THREE.Float32BufferAttribute(col, 3));
    g.setAttribute("cuv", new THREE.Float32BufferAttribute(cu, 2));
    return g;
  }
  function blobT(THREE) {
    if (blobT.t) return blobT.t;
    const c = document.createElement("canvas");
    c.width = c.height = 64;
    const x = c.getContext("2d"), g = x.createRadialGradient(32, 32, 2, 32, 32, 31);
    g.addColorStop(0, "rgba(255,255,255,.95)");
    g.addColorStop(0.35, "rgba(255,255,255,.55)");
    g.addColorStop(1, "rgba(255,255,255,0)");
    x.fillStyle = g;
    x.fillRect(0, 0, 64, 64);
    return (blobT.t = new THREE.CanvasTexture(c));
  }
  /* دقة الرسم لكل الألعاب: أعلى من الشاشة شوي عشان الحواف تطلع ناعمة. مراقب الجودة ينزّلها لو الجهاز ما لحق، ونتذكرها لباقي اليوم */
  const Q0 = "tfmQ";
  const qlv = () => {
    try {
      const q = JSON.parse(localStorage.getItem(Q0) || "0");
      return q && Date.now() - q.t < 864e5 ? q.v : 0;
    } catch (e) {
      return 0;
    }
  };
  window.TFM_PR = (mob) => {
    const d = window.devicePixelRatio || 1,
      hi = mob ? Math.min(2, d) : Math.min(2, d * 1.3),
      m = qlv();
    return m ? Math.min(hi, m) : hi;
  };
  window.TFM_PRSET = (pr) => {
    try {
      localStorage.setItem(Q0, JSON.stringify({ v: Math.max(1, pr), t: Date.now() }));
    } catch (e) {}
  };
  function build(THREE, o) {
    o = o || {};
    const S = shapes(THREE);
    /* لون الجسم = لون شخصية صاحبها (بالفرق الحلقة بس بلون الفريق) */
    const P0 = window.TFM_PAL, c0 = o.col == null ? PAL.blue : P0 ? P0.body(o.col, o.pid) : o.col;
    const col = new THREE.Color(tone(c0)), hl = {};
    col.getHSL(hl, THREE.SRGBColorSpace);
    const dark = hl.l < 0.16; /* الشخصية السوداء: عيونها بيضاء عشان تبان */
    const M = {
      body: new THREE.MeshStandardMaterial({ color: col, roughness: 0.38, metalness: 0, emissive: col.clone().multiplyScalar(0.2) }),
      white: new THREE.MeshStandardMaterial({ color: 0xf6f0ea, roughness: 0.5, emissive: 0x18140f }),
      black: new THREE.MeshStandardMaterial({ color: dark ? 0xf2f4f8 : 0x060608, roughness: 0.18 }),
      glint: new THREE.MeshBasicMaterial({ color: dark ? 0x101014 : 0xffffff }),
    };
    M.cloth = new THREE.MeshStandardMaterial({ color: 0xffffff, vertexColors: true, roughness: 0.85, metalness: 0, emissive: 0x0a0a0c });
    M.cloth.userData.cloth = 1;
    const pal = outfit(THREE, col);
    skin(M.cloth);
    skin(M.body);
    skin(M.white);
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
    /* p112: سجل الشخصيات عشان غبار الخطوات والهبوط (js/scenery.js) */
    {
      let L = window.TFM_CHARS || (window.TFM_CHARS = []);
      if (L.length > 120) L = window.TFM_CHARS = L.filter((x) => x.parent);
      L.push(root);
    }
    const hips = G(rig, 0, HIP, 0);
    /* knee: ساقين أطول بركبة مفصلية (LG طول الفخذ والساق) */
    const fit = o.knee == null ? FIT : 1;
    o = Object.assign({}, o, { knee: 1 });
    rig.scale.setScalar(fit);
    const LG = LGK;
    const legs = [-1, 1].map((s) => {
      const hip = G(hips, 0.092 * s, 0, 0);
      const tb = tube(THREE, 0.057, 0.043, "leg", pal);
      tb.userData.j = o.knee ? 1 : 0;
      mesh(tb, M.cloth, hip).frustumCulled = false;
      const foot = G(hip, 0, -LG * 2, 0);
      let kn = null;
      if (o.knee) (kn = mesh(dress(THREE, [{ g: S.knee, col: 1, cu: S.knee.userData.cu }], pal), M.cloth, hip));
      foot.rotation.order = "XYZ";
      foot.rotation.y = 0.16 * s;
      mesh(S.shoeC, M.body, foot);
      mesh(S.shoeW, M.white, foot);
      return { hip, tb, foot, kn, s, a: [0, 0, 0], v: [0, 0, 0] };
    });
    /* الجذع يلف ويميل من الحوض */
    const torso = G(rig, 0, HIP, 0), up = G(torso, 0, -HIP, 0);
    const bg = S.body.clone();
    bg.userData = { x: 0, z: 0 };
    const bodyM = mesh(bg, M.body, up);
    bodyM.frustumCulled = false;
    const wg = dress(THREE, S.wear, pal), wearM = mesh(wg, M.cloth, up);
    wearM.frustumCulled = false;
    const bend = [{ g: bg, p: S.body.attributes.position.array, n: S.body.attributes.normal.array }, { g: wg, p: wg.attributes.position.array.slice(), n: wg.attributes.normal.array.slice() }];
    const fx = G(up, 0, 0.9, 0), face = G(fx, 0, -0.9, 0);
    mesh(S.eye, M.black, face);
    mesh(S.glint, M.glint, face);
    const arms = [-1, 1].map((s) => {
      const sh = G(up, SHX * s, SHY, 0);
      const tb = tube(THREE, 0.047, 0.036, "arm", pal);
      tb.userData.j = 1;
      mesh(tb, M.cloth, sh).frustumCulled = false;
      const el = mesh(new THREE.SphereGeometry(0.0402, 14, 10), M.body, sh);
      const hand = G(sh, 0, -UP - LO, 0);
      const gl = mesh(S.gloves[s < 0 ? 0 : 1], M.white, hand);
      return { sh, tb, hand, gl, el, s, x: 0.05, z: 0.3 * s, e: -0.25, k: 1, vx: 0, vz: 0, ve: 0 };
    });
    const c = { knee: 1, dark, fit, LG, H: HK, root, rig, hips, torso, up, face, fx, body: bodyM, bend, legs, arms, mats: M, a: { ph: 0, am: 0, run: 0, air: 0, sq: 0, blink: 2 + Math.random() * 3, id: Math.random() * 9 }, size: 1.2 };
    /* القفاز الأحمر الكبير (قوة) */
    if (o.boxing) {
      const r = (M.box = new THREE.MeshStandardMaterial({ color: 0xe8222c, roughness: 0.3, emissive: 0x4a0206 }));
      /* قفازين كبار: الدف باليدين */
      c.boxing = arms.map((a) => {
        const b = G(a.hand, 0, 0, 0);
        mesh(S.boxing, r, b);
        mesh(S.bcuff, M.white, b);
        b.visible = false;
        return b;
      });
    }
    if (o.gun) addGun(THREE, c, o.ring || col.getHex());
    /* ظل تلامس ناعم تحت القدمين: يثبّت الشخصية على الأرض */
    c.blob = new THREE.Mesh(new THREE.PlaneGeometry(1.2, 1.2), new THREE.MeshBasicMaterial({ map: blobT(THREE), color: 0x000000, transparent: true, opacity: 0.62, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2 }));
    c.blob.rotation.x = -Math.PI / 2;
    c.blob.position.y = 0.007;
    root.add(c.blob);
    if (o.ring != null) {
      const rr = o.rr || 0.4;
      c.ring = new THREE.Mesh(new THREE.TorusGeometry(rr, 0.03, 8, 40), new THREE.MeshBasicMaterial({ color: o.ring }));
      c.disc = new THREE.Mesh(new THREE.CircleGeometry(rr, 32), new THREE.MeshBasicMaterial({ color: o.ring, transparent: true, opacity: 0.18, depthWrite: false }));
      c.ring.rotation.x = c.disc.rotation.x = -Math.PI / 2;
      c.ring.position.y = 0.014;
      c.disc.position.y = 0.01;
      /* p121: الدائرة الملونة تحت الشخصية انشالت بطلب صاحب الموقع (الكائنات تبقى بدون ما تنضاف للمشهد) */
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
    /* p114: مدفع ليزر: جسم ومقبض وحارس زناد ومسكة أمامية وماسورة بحلقات مضيئة وأخمص */
    const lt = new THREE.MeshStandardMaterial({ color: 0xd9dde8, roughness: 0.3, metalness: 0.55 });
    const box = (w, h, d, m, x, y, z, rx) => add(new THREE.BoxGeometry(w, h, d), m, x, y, z, rx),
      tube = (r0, r1, l, m, x, y, z) => add(new THREE.CylinderGeometry(r0, r1, l, 16), m, x, y, z, Math.PI / 2);
    box(0.075, 0.085, 0.2, dk, 0, 0.012, 0);
    box(0.082, 0.03, 0.17, lt, 0, 0.066, 0.005);
    box(0.079, 0.016, 0.15, gw, 0, 0.012, 0.012);
    box(0.045, 0.11, 0.055, dk, 0, -0.068, -0.055, 0.32);
    add(new THREE.TorusGeometry(0.028, 0.006, 6, 14, Math.PI), dk, 0, -0.034, -0.005).rotation.set(0, Math.PI / 2, Math.PI);
    box(0.04, 0.075, 0.045, dk, 0, -0.058, 0.1, -0.12);
    box(0.05, 0.055, 0.1, dk, 0, 0.005, -0.135);
    box(0.056, 0.095, 0.022, lt, 0, -0.012, -0.19);
    tube(0.03, 0.036, 0.15, dk, 0, 0.018, 0.17);
    [0.13, 0.175, 0.22].forEach((z) => add(new THREE.TorusGeometry(0.036, 0.008, 8, 20), gw, 0, 0.018, z));
    tube(0.044, 0.034, 0.05, lt, 0, 0.018, 0.255);
    tube(0.022, 0.022, 0.012, gw, 0, 0.018, 0.283);
    box(0.012, 0.03, 0.012, dk, 0, 0.095, 0.07);
    box(0.03, 0.03, 0.012, dk, 0, 0.095, -0.07);
    add(new THREE.SphereGeometry(0.008, 8, 6), gw, 0, 0.114, 0.07);
    g.scale.setScalar(1.18);
    c.gun = g;
    c.muzzle = new THREE.Object3D();
    c.muzzle.position.set(0, 0.018, 0.29);
    g.add(c.muzzle);
    c.flash = new THREE.Mesh(new THREE.SphereGeometry(0.11, 10, 8), new THREE.MeshBasicMaterial({ color: col, transparent: true, opacity: 0 }));
    c.flash.position.set(0, 0.018, 0.3);
    g.add(c.flash);
  }
  /* مشية بركبة: كعب يلمس أول ← قدم ثابتة ← دفعة بأطراف الأصابع ← رفعة ركبة */
  const S3 = (a, b, x) => ((x = Math.max(0, Math.min(1, (x - a) / (b - a)))), x * x * (3 - 2 * x));
  function gait(h, p, st, stride, lift, LG, am, run) {
    run = run || 0; /* p117: الحشد ما يمرره، وبدونه تطلع الأرجل NaN وتختفي */
    p -= Math.floor(p);
    const FT = 0.1, off = (0.72 + 0.28 * run) * am, hl = 0.42 * am * (1 - 0.6 * run);
    let z, y, toe;
    if (p < st) {
      const u = p / st;
      z = stride * (0.5 - u);
      toe = -hl * (1 - S3(0, 0.22, u)) + off * S3(0.55, 1, u);
      y = Math.max(0, Math.sin(toe)) * FT + 0.02 * am * (1 - S3(0, 0.22, u));
    } else {
      const u = (p - st) / (1 - st);
      /* القدم تتأخر ورا أول الرفعة، ثم تنطلق لقدام وتتعدى شوي قبل ما تنزل (بدون فرملة على الأرض) */
      z = stride * (S3(0.03, 0.9, u) * 1.07 - 0.07 * S3(0.82, 1, u) - 0.5);
      toe = off * (1 - S3(0, 0.5, u)) + 0.3 * run * am * Math.sin(Math.PI * Math.min(1, u * 1.5)) - hl * S3(0.55, 1, u);
      y = Math.sin(off) * FT * (1 - S3(0, 0.6, u)) + lift * Math.pow(Math.sin(Math.PI * Math.pow(u, 0.8 - 0.14 * run)), 1.2) + 0.02 * am * u;
    }
    const dn = Math.max(0.05, h - ANK - y), D = Math.hypot(z, dn), q = D / (2 * LG);
    const kn = Math.max(0.07, q >= 1 ? 0 : 2 * Math.acos(q)), th = Math.atan2(z, dn) + kn / 2;
    return [-th, kn, th - kn + toe];
  }
  /* نابض مخمّد: يوصل للهدف مع تجاوز بسيط (هذي الليونة) */
  function spring(p, v, k, to, K, C, dt) {
    for (let n = Math.max(1, Math.ceil(dt / 0.012)), h = dt / n; n--; ) {
      v[k] += (K * (to - p[k]) - C * v[k]) * h;
      p[k] += v[k] * h;
    }
  }
  /* ممهّد الأهداف: يحوّل تغيّر الوضعية المفاجئ لمنحنى (تسارع ثم وصول)، فالنابض ما يستلم قفزة بفريم واحد */
  const ease = (o, k, to, r, dt) => (o[k] = o[k] == null ? to : o[k] + (to - o[k]) * (1 - Math.exp(-dt * r)));
  let V = null;
  /* s.ov (اختياري): وضعيات مخصصة فوق الحركة الأساسية: {L:[[ورك،ركبة،كاحل]×2]، A:[[x،z،كوع،طول]×2]، T:[ميل،لفة،جنب]، h، K صلابة، C تخميد} */
  /* s: {v سرعة بوحدة الشخصية/ث، back، turn، air، vy، punch 0..1، hit 0..1، win، aim، carry، yaw (لف الجذع عن الساقين)، look} */
  function drive(THREE, c, s, dt) {
    const a = c.a;
    V = V || { d: new THREE.Vector3(), n: new THREE.Vector3(0, -1, 0), q: new THREE.Quaternion(), q2: new THREE.Quaternion(), q3: new THREE.Quaternion(), e: new THREE.Euler(), x: new THREE.Vector3(1, 0, 0), y: new THREE.Vector3(0, 1, 0) };
    a.t = (a.t || 0) + dt;
    const t = a.t + a.id, K = (r) => 1 - Math.exp(-dt * r);
    const v = (s.v || 0) / (c.fit || 1);
    a.am += ((s.air ? 0 : Math.max(Math.min(1, v / 0.35), s.turn ? 0.4 : 0)) - a.am) * K(16);
    a.run += (Math.max(0, Math.min(1, (v - 0.9) / 0.9)) - a.run) * K(15);
    /* الركض: ارتكاز أقصر وخطوة أوسع وفترة طيران */
    /* spr: السبرنت (أسرع من الركض العادي): ميلان أكثر وخطوة أوسع وذراع أقوى */
    a.spr = (a.spr || 0) + (Math.max(0, Math.min(1, (v - 2.9) / 0.9)) - (a.spr || 0)) * K(7);
    const kj = c.knee, st = 0.58 - 0.21 * a.run - 0.04 * a.spr, stride = 0.27 + 0.17 * Math.min(1, v / 2.3) + 0.05 * a.spr, lift = 0.05 + 0.17 * a.run + 0.05 * a.spr; /* خطوات أسرع وأقصر: الركض حي مو كأنه بطيء */
    a.ph += ((dt * st * Math.max(v, s.turn ? 0.35 : 0)) / stride) * (s.back ? -1 : 1);
    const ph = a.ph, am = a.am;
    /* هبوط: ثني ركب وارتداد خفيف */
    /* الهبوط: دفعة على نابض، فالجسم ينزل ويرجع بنعومة بدل ما ينط لتحت بفريم */
    /* p108: قوة الهبوط حسب سرعة النزول، ومطّة خفيفة لحظة الانطلاق */
    if (a.air && !s.air) a.sv = (a.sv || 0) + Math.min(34, 15 + (a.fall || 0) * 2.8);
    else if (!a.air && s.air && (s.vy || 0) > 1) a.sv = (a.sv || 0) - 15;
    a.fall = s.air ? Math.max(a.fall || 0, -(s.vy || 0)) : 0;
    a.air = s.air;
    a.sv = a.sv || 0;
    for (let n = Math.max(1, Math.ceil(dt / 0.012)), q = dt / n; n--; ) (a.sv += (-150 * a.sq - 17 * a.sv) * q), (a.sq += a.sv * q);
    ease(a, "vy", s.air ? s.vy || 0 : 0, 20, dt);
    const cel = s.win ? 1 : 0;
    const br = Math.sin(t * 2.3) * (1 - am);
    const bob = (Math.cos(ph * TAU * 2) * (0.01 + 0.012 * a.run) - 0.012) * am - a.sq * 0.05 - 0.006;
    const ov = s.ov || null,
      R1 = 2 * c.LG * 0.993,
      /* الحوض ينزل بقدر ما تفتح الرجلين، ويرتفع وقت الطيران بالركض */
      /* المشي: الحوض يرتفع فوق الرجل الثابتة وينزل بين الخطوتين (رجل شبه مستقيمة). الركض: العكس، ينضغط ثم يطير */
      vz = Math.cos((ph * 2 - st) * TAU),
      h0 = ANK + Math.sqrt(R1 * R1 - Math.pow(stride * 0.5 * am, 2) * (0.5 + 0.1 * a.run)) - 0.004 - a.sq * 0.09 + vz * am * (0.026 * (1 - a.run) - (0.036 + 0.008 * a.spr) * a.run) + (ov && ov.h ? ov.h : 0);
    let h = h0;
    /* وضعية الهوا تتدرج مع سرعة القفزة: طلوع ← قمة ← نزول، بدون نقلة مفاجئة */
    const up = S3(-1.3, 1.3, a.vy), mix = (x, y) => x + (y - x) * up, apex = 1 - Math.abs(up * 2 - 1);
    /* وضعية أرجل مخصصة: الحوض ينزل لين تلمس القدم الأرض */
    if (c.fit !== 1) {
      const gd = ov && ov.L && !s.air ? 1 : 0;
      a.gd = (a.gd || 0) + (gd - (a.gd || 0)) * K(gd ? 18 : 10);
      if (a.gd > 0.01) {
        const low = Math.max(...c.legs.map((L) => c.LG * (Math.cos(L.a[0]) + Math.cos(L.a[0] + Math.max(0, L.a[1])))));
        h += (ANK + low + Math.max(0, (ov && ov.h) || 0) - h) * a.gd;
      }
    }
    /* الحوض نفسه ما ينط: الفرق بين الحالات يذوب بسرعة */
    h = ease(a, "hy", h, 38, dt);
    c.hips.position.y = h;
    if (c.blob) (c.blob.material.opacity = ease(a, "bl", s.air ? 0 : 0.62, 18, dt)), (c.blob.visible = c.blob.material.opacity > 0.03 && Math.abs(c.root.rotation.x) < 0.3);
    if (kj) c.hips.rotation.set(0, Math.sin(ph * TAU + 0.5) * (0.2 + 0.08 * a.run) * am, Math.cos(ph * TAU) * (0.085 - 0.03 * a.run) * am), (c.hips.position.x = Math.sin((ph - st / 2 + 0.25) * TAU) * -0.02 * am * (1 - 0.4 * a.run));
    c.legs.forEach((L, i) => {
      let r;
      /* بالهوا: ركبة مضمومة وركبة ممدودة وقت الطلوع، وتتمدد للأرض وقت النزول */
      if (s.air) {
        r = i ? [mix(-0.75, -1.05), mix(1.0, 1.5), mix(-0.1, 0.35)] : [mix(-0.2, 0.3), mix(0.55, 0.95), mix(0.15, 0.5)];
        r[0] -= 0.18 * apex;
        r[1] += 0.28 * apex;
      }
      else r = gait(h, ph + i * 0.5, st, stride * am, lift * am, c.LG, am, a.run);
      if (ov && ov.L && ov.L[i]) r = ov.L[i];
      /* المشي يتبع الخطوة بالضبط، وأي وضعية ثانية بنابض. وعند الانتقال نحتفظ بالفرق ونذوّبه، فما فيه أي نقزة */
      const soft = s.air || (ov && ov.L && ov.L[i]);
      L.o = L.o || [0, 0, 0];
      L.w = L.w || [0, 0, 0];
      L.q = L.q || r.slice();
      L.g = L.g || r.slice();
      for (let k = 0; k < 3; k++) {
        const p0 = L.a[k];
        if (soft) {
          if (!L.s) L.q[k] = p0;
          ease(L.q, k, r[k], ov && ov.K > 2000 ? 60 : 30, dt);
          spring(L.a, L.v, k, L.q[k], 520, 40, dt);
        } else {
          if (L.s) (L.o[k] = p0 - r[k]), (L.w[k] = L.v[k]);
          spring(L.o, L.w, k, 0, 230, 29, dt);
          L.a[k] = r[k] + L.o[k];
          L.v[k] = Math.max(-25, Math.min(25, (L.a[k] - p0) / Math.max(dt, 1e-3)));
        }
      }
      L.s = soft ? 1 : 0;
      const kn = Math.max(0, L.a[1]);
      L.hip.rotation.x = L.a[0];
      const E = setTube(L.tb, c.LG * 2, -kn);
      if (L.kn) L.kn.position.set(0, L.tb.userData.my, L.tb.userData.mz);
      L.foot.position.set(0, E.y, E.z);
      L.foot.rotation.x = kn + L.a[2];
    });
    /* الجذع */
    const T = c.torso, pk = ease(a, "pk", s.punch || 0, 34, dt), ht = ease(a, "ht", s.hit || 0, 26, dt);
    T.position.y = h;
    /* وزن الجسم ينتقل للرجل الثابتة */
    T.position.x = Math.sin((ph - st / 2 + 0.25) * TAU) * -0.026 * am * (1 - 0.4 * a.run) + Math.sin(t * 0.8) * 0.006 * (1 - am);
    const kT = ov && ov.K > 2000 ? 70 : 22,
      lean = ease(a, "ln", (s.air ? (s.vy > 0 ? 0.14 : -0.04) : (0.035 + 0.19 * a.run + 0.13 * a.spr) * am * (s.back ? -1 : 1)) + (ov && ov.T ? ov.T[0] : 0), kT, dt),
      tY = ease(a, "tY", ov && ov.T ? ov.T[1] : 0, kT, dt),
      tZ = ease(a, "tZ", ov && ov.T ? ov.T[2] : 0, kT, dt);
    a.B = a.B || { p: [0, 0, 0, 1], v: [0, 0, 0, 0], yaw: null, w: 0, sp: 0 };
    const Q = a.B;
    /* الميلان داخل اللفة، والجسم يتأخر عن الانطلاق والوقوف */
    c.root.getWorldQuaternion(V.q);
    const yw = Math.atan2(2 * (V.q.w * V.q.y + V.q.x * V.q.z), 1 - 2 * (V.q.y * V.q.y + V.q.x * V.q.x)) + (s.yaw || 0);
    let dy = Q.yaw == null ? 0 : ((yw - Q.yaw + Math.PI * 3) % TAU) - Math.PI;
    Q.yaw = yw;
    Q.w += (Math.max(-7, Math.min(7, dy / Math.max(dt, 1e-3))) - Q.w) * K(10);
    const acc = Math.max(-9, Math.min(9, (v - Q.sp) / Math.max(dt, 1e-3)));
    Q.sp = v;
    Q.ac = (Q.ac || 0) + (acc - (Q.ac || 0)) * K(12);
    spring(Q.p, Q.v, 0, lean + pk * 0.2 - ht * 0.42, 210, 22, dt);
    if (ov || Q.oy) spring((Q.op = Q.op || [0, 0]), (Q.ov = Q.ov || [0, 0]), 0, tY, ov && ov.K > 2000 ? 1300 : 420, ov && ov.K > 2000 ? 56 : 27, dt), spring(Q.op, Q.ov, 1, tZ, 260, 24, dt), (Q.oy = Math.abs(Q.op[0]) + Math.abs(Q.op[1]) > 0.002 || !!ov);
    spring(Q.p, Q.v, 1, -Q.ac * 0.05 + a.vy * -0.05 - pk * 0.14 - ht * 0.3 + a.sq * 0.12 + Math.sin((ph * 2 - st) * TAU) * (0.025 + 0.055 * a.run) * am, 120, 9, dt);
    spring(Q.p, Q.v, 2, Q.w * -0.045 * Math.min(1, v), 120, 10, dt);
    const sway = Math.sin(ph * TAU + 0.35) * am;
    T.rotation.set(Q.p[0], (s.yaw || 0) + (s.aim ? 0 : sway * -(0.2 + 0.2 * a.run)) + pk * 0.6 + (Q.oy ? Q.op[0] : 0), (Q.oy ? Q.op[1] : 0) + Math.sin((ph - st / 2 + 0.25) * TAU) * 0.055 * am + Q.p[2] * 0.85 + Math.sin(t * 0.9) * 0.018 * (1 - am) + Math.sin(t * 7) * 0.07 * ease(a, "ce", cel, 9, dt));
    flex(c, Math.max(-0.5, Math.min(0.5, Q.p[1])), Math.max(-0.4, Math.min(0.4, Q.p[2] - sway * 0.05)));
    const sy = 1 + br * 0.012 - a.sq * 0.05 - vz * 0.022 * a.run * am + Math.max(-0.04, Math.min(0.055, a.vy * 0.014));
    T.scale.set(2 - sy > 1 ? 1 + (1 - sy) * 0.5 : 1 - (sy - 1) * 0.5, sy, 1 + (1 - sy) * 0.5);
    /* النظرة والرمش */
    a.blink -= dt;
    if (a.blink < -0.13) a.blink = 1.8 + Math.random() * 3.4;
    const bl = a.blink < 0 ? 0.12 : ht > 0.1 ? 0.45 : 1;
    c.face.scale.y += (bl - c.face.scale.y) * K(40);
    c.face.position.y = -0.9 * c.face.scale.y;
    const lk = s.look == null ? Math.sin(t * 0.7) * Math.sin(t * 0.31) * 0.5 * (1 - am) * (s.aim ? 0 : 1) : s.look;
    a.lk = (a.lk || 0) + (lk - (a.lk || 0)) * K(7);
    /* الوجه ثابت لقدام مهما لف الجذع مع الخطوة */
    c.face.rotation.y = a.lk + (s.aim ? 0 : sway * (0.14 + 0.15 * a.run));
    /* الذراعين */
    c.arms.forEach((A, i) => {
      const w = Math.sin(ph * TAU + (i ? Math.PI : 0) + Math.PI - 0.25);
      if (s.aim && c.gun && !cel) {
        /* اليدين على السلاح: الكوع لبرا وتحت، والمعصم والأصابع تلتف على المسكة */
        /* c.grip: مكان كل يد على السلاح (بندقية طويلة)، وإلا مقبض الزناد والمسكة الأمامية */
        const trig = A.s < 0;
        const gp = c.grip && c.grip[trig ? 1 : 0];
        if (gp) V.d.set(gp.x - A.s * SHX, gp.y - SHY, gp.z);
        else {
          V.d.set(trig ? -0.012 : 0.028, trig ? -0.062 : -0.05, trig ? -0.06 : 0.095).multiplyScalar(c.gun.scale.x).applyQuaternion(c.gun.quaternion).add(c.gun.position);
          V.d.x -= A.s * SHX;
          V.d.y -= SHY;
        }
        const l = V.d.length() - 0.04, len = Math.max(UP + LO, l * 1.04), b = Math.min(2.2, jb(l / len));
        V.d.normalize();
        V.q.setFromUnitVectors(V.n, V.d);
        A.sh.quaternion.setFromAxisAngle(V.d, A.s * (trig ? 0.75 : 0.55)).multiply(V.q).multiply(V.q2.setFromAxisAngle(V.x, b / 2));
        const E = setTube(A.tb, len, b);
        A.el.position.set(0, A.tb.userData.my, A.tb.userData.mz);
        A.hand.position.set(0, E.y, E.z);
        /* اتجاه الكف بالنسبة للصدر (مو للذراع): أصابع الزناد قدام، واليد الأمامية مقلوبة تحت السلاح */
        V.e.set(c.gun.rotation.x + (trig ? -1.25 : -1.45), A.s * (trig ? 0.25 : 0.7), A.s * (trig ? -0.15 : -0.55), "YXZ");
        A.hand.quaternion.copy(A.sh.quaternion).invert().multiply(V.q3.setFromEuler(V.e));
        A.hand.scale.setScalar(1);
        if (A.gl.morphTargetInfluences) A.gl.morphTargetInfluences[0] = A.f = trig ? 1 : 0.72;
        /* نصفّر ذاكرة النابض عشان الذراع ما تقفز لما ينزل السلاح */
        A.p = [A.sh.rotation.x, A.sh.rotation.z, -b];
        A.v = [0, 0, 0];
        return;
      }
      /* الذراع بندول: تروح لقدام والكوع ينثني، وترجع لورا والكوع ينفتح بالمشي ويبقى مثني بالركض، واليد تدخل لجوا قدام */
      const fw = Math.max(0, -w), bk = Math.max(0, w);
      let x = 0.05 + (w * (0.52 + 0.58 * a.run + 0.22 * a.spr) + 0.1 * a.run) * am + br * 0.02, z = 0.21 + br * 0.03 + (0.07 * bk - 0.17 * fw) * (0.4 + 0.6 * a.run) * am, e = -0.26 - (0.16 + 1.15 * a.run + 0.15 * a.spr) * am - fw * (0.5 + 0.15 * a.run) * am + bk * 0.22 * a.run * am - br * 0.03, k = 1, S1 = 210 + 330 * a.run * am, D1 = 17 + 12 * a.run * am;
      if (s.air) (x = i ? mix(-0.9, -2.0) : mix(-0.65, -1.5)), (z = mix(0.95, 0.42) + 0.12 * apex), (e = mix(-0.45, -0.75)), (S1 = 260);
      if (a.sq > 0.25 && !s.air) (x = 0.35), (z = 0.55), (e = -0.7);
      if (ht > 0.02) (x = i ? -1.0 : -0.6), (z = 1.0), (e = -0.8);
      if (cel) (x = -2.85 + Math.sin(t * 7 + i * 1.4) * 0.2), (z = 0.5), (e = -0.5 - Math.sin(t * 7 + i) * 0.3);
      if (s.carry) (x = -1.15), (z = 0.05), (e = -0.35);
      if (pk > 0 && i) (x = -1.5), (z = -0.1), (e = -0.05 - (1 - pk) * 1.5), (k = 1 + pk * 0.55), (S1 = 1400), (D1 = 60);
      else if (pk > 0) (x = 0.45), (e = -1.7);
      else if (s.gl) (x = -0.8), (e = -1.5), (z = 0.3);
      if (ov && ov.A && ov.A[i]) (x = ov.A[i][0]), (z = ov.A[i][1]), (e = ov.A[i][2]), (k = ov.A[i][3] || 1), (S1 = ov.K || 320), (D1 = ov.C || 22);
      /* قبضة الكف: مرتخية بالوقوف، شبه مقفولة بالركض، ومفتوحة بالدف والهوا */
      const fst = ov && ov.F != null ? ov.F : pk > 0.05 ? 1 : cel ? 0 : s.air ? 0.05 : 0.22 + 0.62 * a.run * am + 0.12 * am;
      if (A.gl.morphTargetInfluences) A.gl.morphTargetInfluences[0] = ease(A, "f", fst, 14, dt);
      A.p = A.p || [A.x, A.z, A.e];
      A.t = A.t || [x, z, e];
      const kA = Math.max(15, Math.min(130, S1 / 11));
      (x = ease(A.t, 0, x, kA, dt)), (z = ease(A.t, 1, z, kA, dt)), (e = ease(A.t, 2, e, kA, dt));
      A.v = A.v || [0, 0, 0];
      spring(A.p, A.v, 0, x, S1, D1, dt);
      /* الذراع المرفوعة تنفتح لبرا، مو تدخل بالراس */
      spring(A.p, A.v, 1, z * A.s * Math.max(-1, Math.min(1, Math.cos(x) * 3)), S1 * 0.8, D1, dt);
      /* الساعد يتأخر عن العضد (متابعة الحركة) */
      spring(A.p, A.v, 2, e - Math.max(-1, Math.min(1, A.v[0] * 0.03)), S1 * 0.7, D1 * 0.75, dt);
      [A.x, A.z, A.e] = A.p;
      A.k += (k - A.k) * K(Math.min(45, kA));
      const al = (UP + LO) * (A.k > 1 ? 1 + (A.k - 1) * 0.55 : A.k),
        E = setTube(A.tb, al, Math.max(0, Math.min(2.4, -A.e)));
      A.el.position.set(0, A.tb.userData.my, A.tb.userData.mz);
      
      A.hand.position.set(0, E.y, E.z);
      A.hand.rotation.z = -A.s * ease(A, "r", (ov && ov.R) || 0, 30, dt);
      A.hand.rotation.x = Math.min(0.2, A.e) - Math.max(-0.5, Math.min(0.5, A.v[2] * 0.035)) + (A.w = (A.w || 0) + (((ov && ov.W) || 0) - (A.w || 0)) * K(26));
      /* لفّة المعصم: ov.Y = 1 الكف مواجه لقدام (دفة) */
      A.hand.rotation.y = -A.s * 1.35 * ease(A, "y", (ov && ov.Y) || 0, 40, dt) - A.v[1] * 0.012;
      A.sh.rotation.set(A.x, 0, A.z, "ZXY");
      if (ov && ov.N === i && ov.NK > 0.01) A.sh.quaternion.premultiply(V.q3.setFromAxisAngle(V.y, -(T.rotation.y - (s.yaw || 0)) * ov.NK));
      /* G: القبضة تكبر لحظة الضربة عشان تنقرا من بعيد */
      A.hand.scale.setScalar((1 + (A.k - 1) * 0.6) * (1 + ease(A, "g", (ov && ov.G && ov.G[i]) || 0, 45, dt)));
    });
    /* لمعة خاطفة على جسم المضروب نفسه */
    if (c.hu && ((ov && ov.fl) || a.fl)) c.hu.w.value = a.fl = (ov && ov.fl) || 0;
    if (c.boxing) {
      c.boxing.forEach((b, i) => ((b.visible = !!s.gl), (c.arms[i].gl.visible = !s.gl)));
    }
  }
  /* نسخة الحشد (InstancedMesh): نفس الأجزاء بألوان رؤوس، بمقاس K، على هيكل ستة أجزاء */
  function crowd(THREE, col, K) {
    K *= FIT;
    const S = shapes(THREE), mt = S.mt;
    /* tip: القفاز/الحذاء جزء صلب بطرف الأنبوب المرن */
    const paint = (L) => {
      const pos = [], nor = [], cl = [], tp = [], c = new THREE.Color();
      L.forEach(([g, hex, m, tip]) => {
        const q = g.index ? g.toNonIndexed() : g.clone();
        if (m) q.applyMatrix4(m);
        const P = q.attributes.position.array, Q = q.attributes.normal.array;
        c.setHex(hex);
        for (let i = 0; i < P.length; i++) pos.push(P[i]), nor.push(Q[i]);
        for (let i = 0; i < P.length / 3; i++) cl.push(c.r, c.g, c.b), tp.push(tip || 0);
      });
      const G = new THREE.BufferGeometry();
      G.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3));
      G.setAttribute("normal", new THREE.Float32BufferAttribute(nor, 3));
      G.setAttribute("color", new THREE.Float32BufferAttribute(cl, 3));
      G.setAttribute("aTip", new THREE.Float32BufferAttribute(tp, 1));
      return G;
    };
    const W = 0xf6f0ea, B = 0x060608, at = (y) => mt(0, -y * K, 0, K, K, K), hd = 0.9;
    const hose = (r, l) => {
      const g = new THREE.CapsuleGeometry(r, l, 4, 10, 1), b = new THREE.CylinderGeometry(r * 0.86, r, l, 12, 16, true);
      return [[b, col, mt(0, -l / 2, 0)], [new THREE.SphereGeometry(r, 12, 6, 0, TAU, 0, Math.PI / 2), col, null]];
    };
    const AL = (UP + LO) * K, LL = LGK * 2 * K, pal = outfit(THREE, new THREE.Color(col)).map((c) => c.getHex());
    const slv = new THREE.CylinderGeometry(0.0475 * K, 0.0535 * K, AL * 0.38, 12, 5, true),
      cuff = new THREE.CylinderGeometry(0.0535 * K, 0.0535 * K, AL * 0.045, 12, 1, true);
    return {
      hip: HK * K, shy: (SHY - HIP) * K, shx: SHX * K, lx: 0.092 * K, hy: (hd - HIP) * K, AL, LL, K,
      torso: paint([[S.body, col, at(HIP)], ...S.wear.map((w) => [w.g, pal[w.col], at(HIP)])]),
      head: paint([[S.eye, B, at(hd)], [S.glint, 0xffffff, at(hd)]]),
      arm: () => paint([...hose(0.04 * K, AL), [new THREE.SphereGeometry(0.0475 * K, 12, 6, 0, TAU, 0, Math.PI / 2), pal[0], null], [slv, pal[0], mt(0, -AL * 0.19, 0)], [cuff, pal[2], mt(0, -AL * 0.36, 0)], [S.glove, W, mt(0, 0, 0, K, K, K), 1]]),
      leg: (s) => paint([...hose(0.052 * K, LL).map((q) => [q[0], pal[1], q[2]]), [S.shoeC, col, mt(0, 0, 0, K, K, K, 0, 0.16 * s), 1], [S.shoeW, W, mt(0, 0, 0, K, K, K, 0, 0.16 * s), 1]]),
      /* خطوة الحشد: نفس حساب الخطوة، والقدم ثابتة على الأرض */
      step: (h, p, stride, lift) => gait(h / K, p, 0.56, stride / K, lift / K, LGK, Math.min(1, stride / 0.28)),
    };
  }
  /* انحناء الأطراف داخل كرت الشاشة (للحشد): iB = [الانحناء، ميلان الطرف] لكل نسخة */
  function soft(mat, L) {
    const m = mat.clone();
    m.onBeforeCompile = (sh) => {
      sh.uniforms.uL = { value: L };
      const fn = `attribute vec2 iB;attribute float aTip;uniform float uL;
vec2 rx(vec2 p,float a){float c=cos(a),s=sin(a);return vec2(p.x*c-p.y*s,p.x*s+p.y*c);}
void hose(inout vec3 p,inout vec3 n){float k=abs(iB.x)<.001?.001:iB.x;if(aTip>.5){p.yz=rx(rx(p.yz,iB.y),-k);n.yz=rx(rx(n.yz,iB.y),-k);p.y-=(1.+cos(k))*uL*.5;p.z+=sin(k)*uL*.5;}
else{float u=clamp(-p.y/uL,0.,1.),a=k*smoothstep(.43,.57,u),e=p.y+u*uL,w=max(u-.5,0.)*uL;vec2 o=rx(vec2(e,p.z),-a);p.y=o.x-min(u,.5)*uL-cos(k)*w;p.z=o.y+sin(k)*w;n.yz=rx(n.yz,-a);}}
`;
      sh.vertexShader = fn + sh.vertexShader;
      if (mat.isMeshStandardMaterial) sh.vertexShader = sh.vertexShader.replace("#include <beginnormal_vertex>", "#include <beginnormal_vertex>\nvec3 hp=position;hose(hp,objectNormal);").replace("#include <begin_vertex>", "vec3 transformed=hp;");
      else sh.vertexShader = sh.vertexShader.replace("#include <begin_vertex>", "vec3 transformed=position;vec3 hn=vec3(0.,1.,0.);hose(transformed,hn);");
    };
    m.customProgramCacheKey = () => "hose";
    return m;
  }
  /* ---------- الدف باليدين والمسك: وضعيات ومؤثرات واحدة لكل الألعاب ---------- */
  function combat(THREE, O) {
    const { scene, camera, mob, uL, wave, cloud, spark, rnd } = O;
    const cl = (v, a, b) => Math.max(a, Math.min(b, v)),
      sm = (a, b, v) => ((v = cl((v - a) / (b - a), 0, 1)), v * v * (3 - 2 * v)),
      key = (K, u) => {
        let i = 0;
        while (i < K.length - 2 && K[i + 1][0] <= u) i++;
        const a = K[i], b = K[i + 1], k = sm(a[0], b[0], u);
        return a[1].map((v, j) => v + (b[1][j] - v) * k);
      };
    /* الدفة باليدين: يجمع يديه عند صدره وينزل ← يدخل بجسمه ويمد كفوفه ← يكمل الدفة ← يرجع طبيعي.
       [رفع، فتح، كوع، طول] ثم [ميل، معصم، نزول الحوض] */
    const PB = [[0, [0.02, 0.24, -0.7, 1]], [0.1, [0.42, 0.16, -2.35, 0.96]], [0.165, [-1.86, -0.04, 0, 1.24]], [0.36, [-1.94, -0.03, 0, 1.3]], [0.54, [-1.25, 0.12, -0.6, 1.08]], [0.78, [-0.05, 0.25, -0.5, 1]]],
      PW = [[0, [0, 0, 0]], [0.1, [-0.24, -0.75, -0.075]], [0.18, [0.38, -1.15, -0.05]], [0.36, [0.5, -1.2, -0.06]], [0.54, [0.16, -0.5, -0.03]], [0.78, [0, 0, 0]]],
/* البوكس: يلف بجسمه كله ويسحب قبضته ورا ← تنفجر لقدام وهو داخل بخطوة ← تثبت لحظة على الخصم ← ترجع للحراسة.
         اليمين مستقيمة، واليسار خطّافية من الجنب */
      XB = [[0, [-0.7, 0.25, -1.9, 1]], [0.085, [0.95, 0.5, -1.95, 0.95]], [0.15, [-1.6, -0.02, 0, 1.55]], [0.29, [-1.64, -0.02, 0, 1.5]], [0.42, [-0.95, 0.15, -1.85, 1.02]], [0.62, [-0.1, 0.24, -0.6, 1]]],
      XH = [[0, [-0.7, 0.3, -1.9, 1]], [0.085, [-0.35, 1.45, -1.3, 1]], [0.15, [-1.6, 0.1, -0.3, 1.5]], [0.29, [-1.62, -0.3, -0.45, 1.45]], [0.42, [-1.0, -0.05, -1.8, 1.02]], [0.62, [-0.1, 0.24, -0.6, 1]]],
      XG = [[0, [-0.5, 0.2, -1.4, 1]], [0.085, [-1.35, 0.1, -1.0, 1.05]], [0.15, [-0.75, 0.12, -2.3, 1]], [0.36, [-0.85, 0.08, -2.25, 1]], [0.62, [-0.1, 0.24, -0.6, 1]]],
      /* [ميل، لفّة الجذع، نزول الحوض] */
      XT = [[0, [0, 0, 0]], [0.085, [-0.16, -0.95, -0.07]], [0.15, [0.42, 0.95, -0.075]], [0.29, [0.46, 1.05, -0.08]], [0.44, [0.12, 0.15, -0.03]], [0.62, [0, 0, 0]]],
      /* الرمية: يرفعه ورا راسه ← يقذفه لقدام بكل جسمه */
      TB = [[0, [-1.75, 0.05, -0.5, 1.1]], [0.1, [-2.75, 0.12, -0.9, 1.05]], [0.18, [-1.45, 0.02, 0, 1.45]], [0.34, [-1.1, 0.02, 0, 1.4]], [0.54, [-0.7, 0.2, -0.6, 1.08]], [0.78, [-0.05, 0.25, -0.5, 1]]],
      TW = [[0, [-0.1, -0.35, -0.04]], [0.1, [-0.48, -0.3, -0.03]], [0.18, [0.62, -1.0, -0.09]], [0.34, [0.72, -1.1, -0.1]], [0.54, [0.2, -0.5, -0.04]], [0.78, [0, 0, 0]]],
      PL = [[0, [-0.2, 0.35, -0.1, 0.1, 0.3, -0.2]], [0.11, [-0.5, 0.95, -0.4, 0.28, 0.75, -0.5]], [0.2, [-0.85, 0.78, 0.05, 0.66, 0.16, -0.55]], [0.38, [-0.82, 0.86, -0.02, 0.72, 0.1, -0.6]], [0.6, [-0.25, 0.4, -0.12, 0.2, 0.3, -0.25]]],
      /* مدة اليد للمسك: يفتح ذراعيه ← يقفل كفوفه على الكتوف ← رجوع */
      GA = [[0, [-0.4, 0.5, -0.8, 1]], [0.09, [-1.25, 1.15, -0.3, 1.25]], [0.17, [-1.5, -0.2, -0.15, 1.4]], [0.36, [-1.35, -0.12, -0.7, 1.15]], [0.56, [-0.15, 0.26, -0.5, 1]]];
    const HOT = { t: -9 }; /* آخر ضربة مني: عشان الكاميرا تنخض إذا وصلت */
    const REACH = 0.62; /* من مركز الجسم لين صدر الخصم والذراع ممدودة (بمقاس الشخصية) */
    /* دف ومسك وممسوك: ينركب فوق أي وضعية. p: {pn, gn, gr, hd, td بُعد الخصم}، tw لفة الجذع لجهة الخصم */
    function touch(e, ov, p, o) {
      const t = performance.now() / 1000, tw = (o && o.tw) || 0, air = o && o.air, base = (ov && ov.T) || [0, 0, 0], cs = e.cs || 1.4;
      const pn = p.pn >= 0 && p.pn < 0.78 ? p.pn : -1, gn = p.gn >= 0 && p.gn < 0.56 ? p.gn : -1;
      /* نثبّت بُعد الخصم وقت الضغطة، فالجسم يتقدم بالضبط لين توصل الكفوف له */
      const on = pn >= 0 || gn >= 0;
      if (on && p.td > 0 && (e.td == null || Math.min(pn < 0 ? 9 : pn, gn < 0 ? 9 : gn) < 0.1)) e.td = p.td;
      if (!on) e.td = null;
      /* كل ضغطة باليد الثانية: يمين ثم يسار. ولو كان ماسك أحد تصير رمية باليدين */
      if (pn >= 0 && !(e.pn >= 0 && pn >= e.pn - 0.05)) (e.sd = e.sd === 0 ? 1 : 0), (e.thr = t - (e.grT || -9) < 0.5 ? 1 : 0);
      if (p.gr) e.grT = t;
      const box = pn >= 0 && !e.thr && !p.gl,
        need = cl((e.td == null ? 1.05 * cs : e.td) - (box ? 0.76 : REACH) * cs, 0.05, 0.95);
      e.pn = pn;
      e.lun = 0;
      e.gl = 1;
      /* لحظة الرمية (الضربة بالطريق): يبقى مرفوع فوق لين ينقذف */
      const pend = !p.hd && p.ht < 0.02 && p.ht > -0.2 && t - (e.hdOn || -9) < 0.4;
      if (p.hd || pend) {
        if (!pend) e.hdOn = t;
        /* ممسوك: مرفوع عن الأرض، يرفس برجوله ويضرب على يدين اللي ماسكه. كل ما قاوم زاد الرفس */
        const rs = p.rs || 0, w = t * (13 + 9 * rs), s1 = Math.sin(w), s2 = Math.sin(w * 0.73 + 1), m = 0.75 + 0.45 * rs,
          up = sm(0, 0.16, t - (e.hdT == null || t - e.hdL > 0.4 ? (e.hdT = t) : e.hdT));
        e.hdL = t;
        ov = ov || {};
        ov.A = [[-1.3 + s1 * 0.4 * m, 0.1, -1.0 - s2 * 0.4 * m, 1], [-1.3 - s1 * 0.4 * m, 0.1, -1.0 + s2 * 0.4 * m, 1]];
        if (!air) ov.L = [[-0.55 + s1 * 0.75 * m, 0.95 - s1 * 0.6 * m, 0.35], [-0.55 - s1 * 0.75 * m, 0.95 + s1 * 0.6 * m, 0.35]];
        ov.T = [-0.16 + s2 * 0.1 * m, s1 * 0.34 * m, s2 * 0.2 * m];
        ov.h = (pend ? 0.42 : 0.2) * up + 0.025 * s2 * up;
        ov.W = -0.5;
        ov.F = 0.9;
        ov.K = 420;
        ov.C = 26;
        return ov;
      }
      /* التفادي: ينزل بجسمه ويلف كتفه وينزلق خطوة، ثم يرجع واقف */
      if (p.dg >= 0 && p.dg < 0.42 && pn < 0) {
        const f = sm(0, 0.07, p.dg) * sm(0.42, 0.22, p.dg), s = e.dgs || (e.dgs = Math.random() < 0.5 ? -1 : 1);
        ov = ov || {};
        ov.A = [[0.5 * f, 0.3 + 0.75 * f, -1.7 * f - 0.3, 1], [0.85 * f, 0.3 + 0.45 * f, -1.5 * f - 0.3, 1]];
        if (!air) ov.L = [[-1.15 * f, 1.75 * f, -0.5 * f], [0.62 * f, 1.15 * f, -0.95 * f]];
        ov.T = [0.6 * f, 0.85 * s * f, 0.42 * s * f];
        ov.F = 0.8;
        ov.K = 1300;
        ov.C = 60;
        return ov;
      }
      e.dgs = 0;
      if (box) {
        if (pn >= 0.62) return (e.pn = -1), ov;
        const i = e.sd, m = i ? -1 : 1, q = key(XT, pn), mv = !air && !(e.sp > 2.4) && pn > 0.02 && pn < 0.5;
        ov = ov || {};
        ov.A = [];
        ov.A[i] = key(i ? XB : XH, pn);
        ov.G = [0, 0];
        ov.G[i] = 0.75 * sm(0.07, 0.15, pn) * sm(0.46, 0.3, pn);
        ov.A[1 - i] = key(XG, pn);
        ov.T = [base[0] + q[0], base[1] + tw * sm(0, 0.1, pn) * sm(0.6, 0.4, pn) + q[1] * m, base[2] - 0.14 * m * sm(0.1, 0.16, pn) * sm(0.45, 0.28, pn)];
        /* اليد الضاربة تبقى على خط الخصم مهما لف الكتف */
        ov.N = i;
        ov.NK = sm(0.09, 0.15, pn) * sm(0.42, 0.28, pn);
        ov.F = 1;
        ov.Y = 0.75 * sm(0.09, 0.17, pn) * sm(0.45, 0.28, pn);
        ov.h = (ov.h || 0) + q[2];
        if (mv) {
          const f = sm(0, 0.12, pn) * sm(0.52, 0.36, pn), fr = [-0.85 * f, 0.95 * f, -0.1 * f], bk = [0.68 * f, 0.3 * f, -0.72 * f];
          ov.L = i ? [fr, bk] : [bk, fr];
        }
        ov.K = pn < 0.28 ? 3000 : 460;
        ov.C = pn < 0.28 ? 90 : 34;
        e.lun = sm(0.075, 0.15, pn) * sm(0.6, 0.32, pn) * need - sm(0, 0.08, pn) * sm(0.14, 0.09, pn) * 0.12 * cs;
        if (p.me) HOT.t = t;
        return ov;
      }
      if (pn >= 0) {
        const TH = e.thr && !p.gl, a = key(TH ? TB : PB, pn), q = key(TH ? TW : PW, pn), l = key(PL, pn);
        ov = ov || {};
        /* الكف اليمين يسبق اليسار بلحظة: حركة بشرية مو نسخة مراية */
        ov.A = [key(TH ? TB : PB, Math.max(0, pn - 0.018)), a];
        ov.W = q[1];
        ov.F = 0;
        ov.Y = sm(0.04, 0.14, pn) * sm(0.72, 0.5, pn);
        ov.T = [base[0] + q[0], base[1] + tw * sm(0, 0.12, pn) * sm(0.76, 0.5, pn) + 0.1 * sm(0.1, 0.2, pn) * sm(0.6, 0.38, pn), base[2]];
        if (!air && !(e.sp > 2.4) && pn > 0.02 && pn < 0.6) ov.L = [l.slice(0, 3), l.slice(3)];
        ov.h = (ov.h || 0) + q[2];
        ov.K = pn < 0.36 ? 3000 : 420;
        ov.C = pn < 0.36 ? 92 : 32;
        if (p.me) HOT.t = t;
        e.lun = sm(0.09, 0.19, pn) * sm(0.78, 0.46, pn) * need - sm(0, 0.09, pn) * sm(0.17, 0.1, pn) * 0.1 * cs;
        return ov;
      }
      /* p108: فك المسك: الماسك يفتح كفوفه ويدفع يدينه لبرا، والممسوك ينفض نفسه ويتوازن */
      if (!p.gr && gn < 0 && pn < 0) {
        const r1 = e.grOn == null ? 1 : (t - e.grOn) / 0.34,
          r2 = e.hdOn == null ? 1 : (t - e.hdOn) / 0.42;
        if (r1 > 0 && r1 < 1) {
          const f = Math.sin(Math.PI * r1);
          ov = ov || {};
          ov.A = [[-1.25 + 0.85 * r1, 0.1 + 0.55 * f, -0.35, 1.1 - 0.1 * r1], [-1.25 + 0.85 * r1, 0.1 + 0.55 * f, -0.35, 1.1 - 0.1 * r1]];
          ov.T = [base[0] - 0.1 * f, base[1], base[2]];
          ov.F = 0;
          ov.Y = 0.6 * f;
          ov.K = 420;
          ov.C = 30;
          return ov;
        }
        if (r2 > 0 && r2 < 1) {
          const f = 1 - r2, w = Math.sin(r2 * 15) * f;
          ov = ov || {};
          ov.A = [[-0.35 - w * 0.5, 0.35 + 0.65 * f, -0.6, 1], [-0.35 + w * 0.5, 0.35 + 0.65 * f, -0.6, 1]];
          ov.T = [base[0] - 0.12 * f, base[1] + w * 0.22, base[2] + w * 0.12];
          ov.K = 360;
          ov.C = 24;
          return ov;
        }
      }
      if (p.gr) {
        e.grOn = t;
        /* ماسك: يرفع خصمه بيدينه الثنتين عن الأرض، راجع بظهره وركبه مثنية من الثقل، ويهتز كل ما قاوم */
        const rs = p.rs || 0, w = Math.sin(t * (7 + 11 * rs)) * (0.05 + 0.13 * rs), w2 = Math.sin(t * (9.7 + 12 * rs)) * (0.04 + 0.11 * rs),
          up = sm(0, 0.16, t - (e.grS == null || t - e.grL > 0.4 ? (e.grS = t) : e.grS));
        e.grL = t;
        if (p.me && O.zoom) O.zoom(0.13);
        ov = ov || {};
        ov.A = [[-1.3 - 0.42 * up + w, -0.06, -0.48 + w2, 1.26], [-1.3 - 0.42 * up - w2, -0.06, -0.48 - w, 1.26]];
        ov.T = [0.24 - 0.42 * up + w * 0.7, tw + w2 * 1.2, base[2] + w * 0.6];
        if (!air && !(e.sp > 0.7)) ov.L = [[-0.62 + w * 0.3, 0.85, -0.22], [0.12 + w2 * 0.3, 0.75, -0.7]];
        else ov.h = (ov.h || 0) - 0.045;
        ov.W = -0.35;
        ov.F = 1;
        ov.R = 0.75; /* الكفوف تقفل لجوا على الخصم */
        ov.G = [0.3, 0.3];
        ov.K = 760;
        ov.C = 42;
        return ov;
      }
      if (gn >= 0) {
        const a = key(GA, gn), f = sm(0, 0.16, gn) * sm(0.54, 0.3, gn);
        ov = ov || {};
        ov.A = [a, a];
        ov.W = -0.35 * f;
        ov.F = 0.6 * sm(0.12, 0.22, gn);
        ov.R = 0.75 * sm(0.14, 0.24, gn) * f;
        ov.T = [base[0] + 0.5 * f, base[1] + tw * f, base[2]];
        ov.G = [0.3 * f, 0.3 * f];
        if (!air && !(e.sp > 2.4)) ov.L = [[-0.75 * f, 0.85 * f, -0.1 * f], [0.55 * f, 0.3 * f, -0.6 * f]];
        ov.h = (ov.h || 0) - 0.05 * f;
        ov.K = 1200;
        ov.C = 58;
        e.lun = Math.min(need, 0.55) * f;
      }
      return ov;
    }
    /* تلقي الضربة (نفسها لكل الألعاب): ينضغط لحظة ← راسه وصدره يرتدون ورجوله تنقلع ← يترنح ويوازن.
       o: {ht ثواني، hs جهة، big رمية أو قوة، air، me} */
    function hurt(e, ov, o) {
      const k = o.ht, big = o.big, m = big ? 1 : 0.85, hs = o.hs || 1;
      if (!(e.hl != null && k >= e.hl - 0.05 && e.hl < 0.8)) {
        /* لحظة الوصول: الكاميرا تنخض للضارب والمضروب بس */
        const mine = performance.now() / 1000 - HOT.t < 0.45;
        if (k < 0.2 && O.shake) O.shake(o.me ? (big ? 0.42 : 0.3) : mine ? (big ? 0.3 : 0.2) : 0.04);
        if (k < 0.2 && O.zoom && (o.me || mine)) O.zoom(big ? 0.3 : 0.2);
        e.sd2 = e.sd2 ? 0 : 1;
      }
      e.hl = k;
      const sn = sm(0.03, 0.1, k), bk = sn * Math.exp(-Math.max(0, k - 0.1) * 5), st = sm(0.1, 0.24, k) * sm(0.75, 0.5, k), w = k * 21, s1 = Math.sin(w), s2 = Math.cos(w * 0.8), sq = sm(0, 0.03, k) * sm(0.1, 0.04, k), d = hs * (e.sd2 ? 1 : -1);
      ov = ov || {};
      ov.T = [0.3 * sq - 0.95 * bk * m + s2 * 0.13 * st, -0.95 * d * bk * m + s1 * 0.16 * st, -0.32 * d * bk * m + s1 * 0.2 * st];
      if (!o.air || big) {
        /* اليدين تتأخر لقدام مع الصدمة، ثم تدور يوازن فيها */
        ov.A = [[-1.45 * bk - 0.6 * st + s1 * 1.0 * st, 0.35 + 0.75 * bk + 0.85 * st, -0.35 - 0.35 * st, 1.1], [-1.25 * bk - 0.6 * st - s1 * 1.0 * st, 0.35 + 0.85 * bk + 0.85 * st, -0.35 - 0.35 * st, 1.1]];
        ov.L = [[-0.95 * bk * m + 0.5 * s1 * st, 0.55 * bk + (0.45 + 0.35 * s2) * st, 0.45 * bk - 0.3 * st], [-0.45 * bk * m - 0.5 * s1 * st, 0.8 * bk + (0.45 - 0.35 * s2) * st, 0.3 * bk - 0.3 * st]];
      }
      ov.h = o.air ? 0 : sm(0.03, 0.14, k) * sm(0.36, 0.2, k) * 0.13 * m;
      ov.F = 0.1;
      ov.fl = 0.08 * sm(0.09, 0.02, k);
      ov.K = k < 0.16 ? 1500 : 480;
      ov.C = k < 0.16 ? 62 : 26;
      return ov;
    }
    /* بدون أي مؤثرات للدف والمسك: بس حلقة وقت المسكة فوق الممسوك */
    const gripM = [0, 1, 2].map(() => {
      const m = new THREE.Mesh(
        new THREE.PlaneGeometry(1, 1),
        new THREE.ShaderMaterial({
          transparent: true,
          depthTest: false,
          depthWrite: false,
          uniforms: { k: { value: 1 }, uL },
          vertexShader: "varying vec2 v;void main(){v=uv*2.-1.;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}",
          fragmentShader: `uniform float k,uL;varying vec2 v;void main(){float r=length(v),b=smoothstep(.56,.61,r)*smoothstep(.98,.93,r);float g=fract(atan(v.x,v.y)/6.28318+1.);float on=step(g,k)*smoothstep(.62,.67,r)*smoothstep(.92,.87,r);vec3 c=mix(vec3(.05,.03,.07),mix(vec3(1.,.25,.16),vec3(1.,.84,.25),k),on);float a=b*mix(.72,1.,on);if(a<.01)discard;gl_FragColor=vec4(uL>.5?pow(max(c,0.),vec3(2.2))*1.5:c,a);}`,
        }),
      );
      m.material.userData.raw = 1;
      m.renderOrder = 14;
      m.visible = false;
      scene.add(m);
      return m;
    });
    let gripN = 0;
    function contact(e, p, x, y, z, h, cs, dt) {
      e.cs = cs;
      if (p.me && O.focus) O.focus(x, y + 0.7 * cs, z);
      if (!p.hd) return;
      const m = gripM[gripN++];
      if (m) {
        m.visible = true;
        m.material.uniforms.k.value = cl(p.hd, 0, 1);
        m.position.set(x, y + 1.62 * cs, z);
        m.quaternion.copy(camera.quaternion);
        m.scale.setScalar(p.me ? 0.62 : 0.5);
      }
    }
    const end = () => {
      gripM.forEach((m) => (m.visible = false));
      gripN = 0;
    };
    return { touch, hurt, contact, end };
  }
  window.TFM_CHAR = { weave, skin, RIM, combat, build, drive, crowd, soft, tone, PAL, HIP, GUN, size: 1.2 };
})();
