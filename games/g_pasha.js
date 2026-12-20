/* =====================================================================
   مين الباشا فيكم؟ — يمين أو يسار (معرفة تقنية + سرعة)
   سؤال تقني وتحته خيارين بالصور: يسار ويمين. كل مشارك يختار من جهازه
   ويقدر يغيّر قبل «تأكيد الإجابة». بعد ما يأكد الكل أو يخلص الوقت يتنقل
   إطار مضيء بين الخيارين ويتباطأ لين يوقف على الإجابة الصحيحة.
   النقاط حسب ترتيب السرعة بين أصحاب الإجابات الصحيحة: 10/7/5/3/2/1.
   ===================================================================== */
(function(){
"use strict";
const N=window.NET,X=window.TFH;if(!N||!X)return;
const {esc,n,TC,teamName}=N;
const shuffle=a=>{a=a.slice();for(let i=a.length-1;i>0;i--){const j=Math.floor(Math.random()*(i+1));[a[i],a[j]]=[a[j],a[i]]}return a};
const I=k=>`img/tech/${k}.webp`;
const PTS=[10,7,5,3,2,1];
/* r98: المبالغ بالدولار من تسعيرة الموقع (نفس الحساب البنكي) */
const M$=p=>{const T=window.TFH_MONEY;const r=T?T.rate("pasha"):1;const v=Math.round((+p||0)*r);return T?T.fmt(v):String(v)};
const SPIN=4300,RVMS=9000;
/* q: السؤال · L/R: الخيار اليسار واليمين · a: 0=اليسار 1=اليمين · d: المستوى · ex: الشرح */
const BANK=[
 {id:"b1",q:"أي آيفون يدعم منفذ USB-C؟",L:["iPhone 14",I("cfbf2055_0")],R:["iPhone 15",I("cfbf2055_1")],a:1,d:"سهل",ex:"آيفون 15 أول آيفون بمنفذ USB-C، وآيفون 14 كان بمنفذ Lightning."},
 {id:"b2",q:"أي معالج يقدّم أداء أعلى في الألعاب بشكل عام؟",L:["Intel Core i7-13700K",I("90acb782_0")],R:["Ryzen 7 7700X",I("90acb782_1")],a:0,d:"صعب",ex:"الفرق بينهم بسيط، لكن بمتوسط اختبارات الألعاب الـ13700K أعلى بشوي (16 نواة مقابل 8)."},
 {id:"b3",q:"أي كرت عنده ذاكرة رسومية (VRAM) أكبر؟",L:["RX 7800 XT",I("da8308f3_0")],R:["RTX 4070",I("da8308f3_1")],a:0,d:"متوسط",ex:"RX 7800 XT فيه 16GB، وRTX 4070 فيه 12GB."},
 {id:"b4",q:"وش هي دقة 4K؟",L:["3840 × 2160",I("978944fd_0")],R:["2560 × 1440",I("978944fd_1")],a:0,d:"سهل",ex:"4K = 3840×2160، أما 2560×1440 فهي QHD (تنعرف بـ2K)."},
 {id:"b5",q:"لو تبي معدل إطارات (FPS) أعلى بأداء أسهل، أي دقة أنسب؟",L:["1080p",I("f9147b3a_0")],R:["1440p",I("f9147b3a_1")],a:0,d:"متوسط",ex:"كل ما قلّت الدقة قلّ الحمل على كرت الشاشة، فيرتفع الـFPS."},
 {id:"b6",q:"أي كرت يدعم توليد الإطارات DLSS 3 (Frame Generation)؟",L:["RTX 3080",I("74109ca7_0")],R:["RTX 4060",I("74109ca7_1")],a:1,d:"متوسط",ex:"توليد الإطارات في DLSS 3 خاص بسلسلة RTX 40 وأحدث، وRTX 3080 ما يدعمه."},
 {id:"b7",q:"أي معالج آيفون أداؤه أعلى؟",L:["A17 Pro",I("61d8e94f_0")],R:["A18 Pro",I("61d8e94f_1")],a:1,d:"سهل",ex:"A18 Pro (آيفون 16 برو) أحدث وأقوى من A17 Pro (آيفون 15 برو)."},
 {id:"b8",q:"أي آيفون فيه معالج أقوى؟",L:["iPhone 15",I("7fdada51_0")],R:["iPhone 15 Pro",I("7fdada51_1")],a:1,d:"متوسط",ex:"آيفون 15 برو فيه A17 Pro، وآيفون 15 العادي فيه A16 Bionic."},
 {id:"b9",q:"أي معالج عنده عدد أنوية أكبر؟",L:["Ryzen 7 7800X3D",I("18385e65_0")],R:["Ryzen 9 7950X3D",I("18385e65_1")],a:1,d:"سهل",ex:"7950X3D فيه 16 نواة، و7800X3D فيه 8 أنوية."},
 {id:"b10",q:"أي كرت عنده ذاكرة أكبر؟",L:["RTX 4070",I("ab8e49a7_0")],R:["RTX 4090",I("ab8e49a7_1")],a:1,d:"سهل",ex:"RTX 4090 فيه 24GB، وRTX 4070 فيه 12GB."},
 {id:"b11",q:"أي كرت شاشة يستهلك طاقة أعلى (TDP)؟",L:["RTX 4090",I("977e0cdd_0")],R:["RTX 4080",I("977e0cdd_1")],a:0,d:"متوسط",ex:"RTX 4090 حوالي 450 واط، وRTX 4080 حوالي 320 واط."},
 {id:"b12",q:"أي معالج أفضل في تعدد المهام (Multi-threading)؟",L:["Ryzen 7 5700X",I("e354def5_0")],R:["Core i5-12400F",I("e354def5_1")],a:0,d:"متوسط",ex:"Ryzen 7 5700X فيه 8 أنوية و16 مسار، وi5-12400F فيه 6 أنوية و12 مسار."},
 {id:"b13",q:"أي معالج أحدث؟",L:["A15 Bionic",I("177f53e2_0")],R:["A16 Bionic",I("177f53e2_1")],a:1,d:"سهل",ex:"A16 Bionic نزل بعد A15 Bionic بسنة."},
 {id:"b14",q:"أي آيفون فيه معالج A18؟",L:["iPhone 15",I("f6f50896_0")],R:["iPhone 16",I("f6f50896_1")],a:1,d:"سهل",ex:"آيفون 16 فيه A18، وآيفون 15 فيه A16 Bionic."},
 {id:"b15",q:"أي آيفون فيه معالج A17 Pro؟",L:["iPhone 14 Pro",I("51ce3f62_0")],R:["iPhone 15 Pro",I("51ce3f62_1")],a:1,d:"سهل",ex:"A17 Pro نزل مع آيفون 15 برو، وآيفون 14 برو فيه A16 Bionic."},
 {id:"b16",q:"أي كرت أحدث؟",L:["RTX 3080",I("a229ab6d_0")],R:["RTX 4070",I("a229ab6d_1")],a:1,d:"سهل",ex:"RTX 4070 من سلسلة 40 (2023)، وRTX 3080 من سلسلة 30 (2020)."},
 {id:"b17",q:"أي معالج أحدث؟",L:["A17 Pro",I("57b9dc90_0")],R:["A18 Pro",I("57b9dc90_1")],a:1,d:"سهل",ex:"A18 Pro نزل 2024 مع آيفون 16 برو، وA17 Pro نزل 2023."},
 {id:"b18",q:"أي آيفون فيه معالج A16 Bionic؟",L:["iPhone 13",I("27ac2649_0")],R:["iPhone 14 Pro",I("27ac2649_1")],a:1,d:"متوسط",ex:"آيفون 14 برو فيه A16 Bionic، وآيفون 13 فيه A15 Bionic."},
 {id:"b19",q:"أي آيفون نزل أول؟",L:["iPhone 13",I("1d26eb85_0")],R:["iPhone 15",I("1d26eb85_1")],a:0,d:"سهل",ex:"آيفون 13 نزل 2021، وآيفون 15 نزل 2023."},
 {id:"b20",q:"أي شاشة تدعم تقنية G-Sync من NVIDIA؟",L:["MSI Optix MAG274QRF-QD",I("f2ccd753_0")],R:["ASUS TUF VG27AQ1A",I("f2ccd753_1")],a:0,d:"متوسط",ex:"شاشة MSI هذي تدعم G-Sync (متوافقة)، وشاشة ASUS هذي مكتوب عليها AMD FreeSync Premium."},
 {id:"b21",q:"أي منفذ ينقل البيانات بسرعة أعلى؟",L:["USB 2.0",I("d88d5085_0")],R:["USB 3.2 (Type-C)",I("d88d5085_1")],a:1,d:"سهل",ex:"USB 2.0 سرعته 480 ميقابت، وUSB 3.2 يوصل لـ10 أو 20 قيقابت."},
 {id:"b22",q:"أي منفذ هو المعتاد لتوصيل البلايستيشن بالتلفزيون؟",L:["HDMI",I("b1f98adf_0")],R:["DisplayPort",I("b1f98adf_1")],a:0,d:"سهل",ex:"البلايستيشن والتلفزيونات تستخدم HDMI. الـDisplayPort أشهر في شاشات الكمبيوتر."},
 {id:"b23",q:"أي تقنية ذاكرة أسرع؟",L:["DDR4",I("5e2a0c06_0")],R:["DDR5",I("5e2a0c06_1")],a:1,d:"سهل",ex:"DDR5 أحدث وسرعاتها أعلى بكثير من DDR4."},
 {id:"b24",q:"أي كرت عنده ذاكرة أكبر؟",L:["RTX 4070",I("20212e0b_0")],R:["RTX 4080",I("20212e0b_1")],a:1,d:"سهل",ex:"RTX 4080 فيه 16GB، وRTX 4070 فيه 12GB."},
 {id:"b25",q:"أي شاشة أنسب للألعاب التنافسية السريعة؟",L:["27\" 4K / 60Hz / IPS",I("735f3511_0")],R:["24\" 1080p / 144Hz / TN",I("735f3511_1")],a:1,d:"متوسط",ex:"في الألعاب التنافسية التردد العالي (144Hz) وسرعة الاستجابة أهم من الدقة."},
 {id:"b26",q:"أي كرت عنده ذاكرة أكبر؟",L:["RTX 3060 12GB",I("755d9e92_0")],R:["RTX 4060",I("755d9e92_1")],a:0,d:"صعب",ex:"مع إن 4060 أحدث، ذاكرتها 8GB بس، وRTX 3060 فيها 12GB."},
 {id:"b27",q:"أي كرت يعطي أداء أعلى في الألعاب بدقة 1440p؟",L:["RTX 4060",I("d01587dd_0")],R:["RTX 4070",I("d01587dd_1")],a:1,d:"سهل",ex:"RTX 4070 أقوى بفرق واضح، خاصة في الدقات العالية."},
 {id:"b28",q:"أي دقة أنسب لشاشة حجمها 27 بوصة؟",L:["1080p",I("de096672_0")],R:["1440p",I("de096672_1")],a:1,d:"متوسط",ex:"على 27 بوصة دقة 1080p تبان فيها البكسلات، و1440p أوضح بكثير."},
 {id:"b29",q:"أي دقة أعلى؟",L:["1920 × 1080 (Full HD)",I("74ac201c_0")],R:["1280 × 720 (HD)",I("74ac201c_1")],a:0,d:"سهل",ex:"Full HD (1080p) أعلى من HD (720p)."}
];
const LS="tfh-pasha-q",SEEN="tfh-pasha-seen";
const getCustom=()=>{try{const a=JSON.parse(localStorage.getItem(LS)||"[]");return Array.isArray(a)?a:[]}catch(e){return[]}};
const setCustom=a=>{try{localStorage.setItem(LS,JSON.stringify(a));return true}catch(e){alert("ما قدرنا نحفظ: المساحة امتلأت. جرّب صور أصغر.");return false}};
/* أسئلة متوسطة وصعبة إضافية (نفس صور المنتجات). السهل مستبعد من اللعبة. */
const BANK2=[
 {id:"m1",q:"أي كرت أقوى في الألعاب؟",L:["RX 7800 XT",I("da8308f3_0")],R:["RTX 4060",I("d01587dd_0")],a:0,d:"متوسط",ex:"RX 7800 XT من الفئة الأعلى، وأداؤه في الألعاب أعلى بفارق واضح من RTX 4060."},
 {id:"m2",q:"أي كرت يدعم توليد الإطارات DLSS 3؟",L:["RTX 3080",I("a229ab6d_0")],R:["RTX 4070",I("d01587dd_1")],a:1,d:"متوسط",ex:"توليد الإطارات في DLSS 3 خاص بكروت RTX 40، والـ RTX 3080 ما يدعمه."},
 {id:"m3",q:"أي آيفون فيه زر الإجراء (Action Button)؟",L:["iPhone 15",I("1d26eb85_1")],R:["iPhone 15 Pro",I("51ce3f62_1")],a:1,d:"متوسط",ex:"في سلسلة 15 زر الإجراء موجود في نسخ Pro بس، والآيفون 15 العادي بقي فيه زر الصامت."},
 {id:"m4",q:"أي آيفون فيه معالج A16 Bionic؟",L:["iPhone 15",I("1d26eb85_1")],R:["iPhone 13",I("1d26eb85_0")],a:0,d:"متوسط",ex:"آيفون 15 العادي جا بمعالج A16 Bionic، وآيفون 13 بمعالج A15."},
 {id:"m5",q:"أي معالج يشتغل مع ذاكرة DDR5 فقط؟",L:["Ryzen 7 7700X",I("90acb782_1")],R:["Ryzen 7 5700X",I("e354def5_0")],a:0,d:"متوسط",ex:"Ryzen 7000 على منصة AM5 تدعم DDR5 بس، وRyzen 5000 على AM4 تدعم DDR4."},
 {id:"m6",q:"أي دقة يسمونها QHD أو 2K؟",L:["2560 × 1440",I("978944fd_1")],R:["3840 × 2160",I("978944fd_0")],a:0,d:"متوسط",ex:"2560×1440 هي QHD (تُسمى تجاريًا 2K)، و3840×2160 هي 4K."},
 {id:"m7",q:"أي كرت توصي الشركة له بمزود طاقة أكبر؟",L:["RTX 4080",I("20212e0b_1")],R:["RTX 4070",I("d01587dd_1")],a:0,d:"متوسط",ex:"NVIDIA توصي بمزود 750 واط للـ RTX 4080 و650 واط للـ RTX 4070."},
 {id:"m8",q:"أي ذاكرة تشتغل مع لوحات AM5؟",L:["DDR4",I("5e2a0c06_0")],R:["DDR5",I("5e2a0c06_1")],a:1,d:"متوسط",ex:"منصة AM5 تدعم DDR5 فقط."},
 {id:"m9",q:"أي آيفون نزل بمنفذ Lightning؟",L:["iPhone 14 Pro",I("27ac2649_1")],R:["iPhone 16",I("f6f50896_1")],a:0,d:"متوسط",ex:"آيفون 14 Pro بمنفذ Lightning، والتحول لـ USB-C بدأ من سلسلة 15."},
 {id:"m10",q:"أي منفذ يقدر ينقل الصورة والبيانات والشحن بكيبل واحد؟",L:["HDMI",I("b1f98adf_0")],R:["USB 3.2 (Type-C)",I("d88d5085_1")],a:1,d:"متوسط",ex:"منفذ Type-C يقدر يجمع الصورة والبيانات والشحن (إذا الجهاز يدعم ذلك)، وHDMI للصورة والصوت بس."},
 {id:"h1",q:"أي كرت أقوى في الأداء الخام بالألعاب؟",L:["RTX 3080",I("a229ab6d_0")],R:["RTX 4060",I("d01587dd_0")],a:0,d:"صعب",ex:"رغم إن RTX 4060 أحدث، الـ RTX 3080 أقوى منه بوضوح في الأداء الخام."},
 {id:"h2",q:"أي آيفون فيه معالج مصنوع بدقة 3 نانومتر؟",L:["iPhone 15",I("1d26eb85_1")],R:["iPhone 15 Pro",I("51ce3f62_1")],a:1,d:"صعب",ex:"آيفون 15 Pro بمعالج A17 Pro بدقة 3 نانومتر، والآيفون 15 بمعالج A16 بدقة 4 نانومتر."},
 {id:"h3",q:"أي معالج ما فيه كرت شاشة مدمج؟",L:["Core i5-12400F",I("e354def5_1")],R:["Ryzen 7 7700X",I("90acb782_1")],a:0,d:"صعب",ex:"حرف F في معالجات إنتل يعني بدون رسومات مدمجة، وRyzen 7000 فيها رسومات مدمجة بسيطة."},
 {id:"h4",q:"أي معالج عدد أنويته أكثر؟",L:["Intel Core i7-13700K",I("90acb782_0")],R:["Ryzen 7 7700X",I("90acb782_1")],a:0,d:"صعب",ex:"i7-13700K فيه 16 نواة (8 أداء + 8 كفاءة)، وRyzen 7 7700X فيه 8 أنوية."},
 {id:"h5",q:"أي معالج ما يدعم ذاكرة DDR5؟",L:["Ryzen 7 5700X",I("e354def5_0")],R:["Core i5-12400F",I("e354def5_1")],a:0,d:"صعب",ex:"Ryzen 7 5700X على منصة AM4 ويدعم DDR4 بس، والـ i5-12400F يدعم DDR4 وDDR5."},
 {id:"h6",q:"أي آيفون شاشته تدعم 120Hz (ProMotion)؟",L:["iPhone 15",I("1d26eb85_1")],R:["iPhone 14 Pro",I("27ac2649_1")],a:1,d:"صعب",ex:"آيفون 14 Pro فيه ProMotion بتردد 120Hz، والآيفون 15 العادي شاشته 60Hz."},
 {id:"h7",q:"أي كرت يدعم DisplayPort 2.1؟",L:["RX 7800 XT",I("da8308f3_0")],R:["RTX 4090",I("977e0cdd_0")],a:0,d:"صعب",ex:"كروت AMD RX 7000 تدعم DisplayPort 2.1، وكروت RTX 40 تدعم DisplayPort 1.4a."},
 {id:"h8",q:"أي معالج مصنوع بدقة 3 نانومتر؟",L:["A16 Bionic",I("177f53e2_1")],R:["A17 Pro",I("57b9dc90_0")],a:1,d:"صعب",ex:"A17 Pro أول معالج من آبل بدقة 3 نانومتر، وA16 بدقة 4 نانومتر."}
];
/* تصحيح تصنيف أسئلة كانت مصنفة سهلة وهي فعليًا متوسطة */
const RECL={b9:"متوسط",b24:"متوسط"};
const MH=q=>q.d==="متوسط"||q.d==="صعب";
const bank=()=>BANK.concat(BANK2,getCustom()).map(q=>RECL[q.id]?Object.assign({},q,{d:RECL[q.id]}):q).filter(MH);
function pickQs(all,cnt){let seen=[];try{seen=JSON.parse(localStorage.getItem(SEEN)||"[]")}catch(e){}
 const fresh=shuffle(all.filter(q=>!seen.includes(q.id))),old=shuffle(all.filter(q=>seen.includes(q.id)));const out=fresh.concat(old).slice(0,cnt);
 seen=seen.filter(id=>!out.some(q=>q.id===id)).concat(out.map(q=>q.id));if(seen.length>=all.length)seen=out.map(q=>q.id);try{localStorage.setItem(SEEN,JSON.stringify(seen))}catch(e){}return shuffle(out)}

function teamPl(ctx,t){return ctx.team(t).slice().sort((a,b)=>(b.on?1:0)-(a.on?1:0))}
function size(ctx){return Math.min(...N.SD().map(t=>ctx.team(t).length))}
function autoParts(G,ctx){const k=size(ctx);const keep={};N.SD().forEach(t=>{const pl=teamPl(ctx,t);const mine=pl.filter(p=>G.parts[p.pid]).slice(0,k);for(const p of pl){if(mine.length>=k)break;if(!mine.includes(p))mine.push(p)}mine.forEach(p=>keep[p.pid]=true)});G.parts=keep}
function partList(G,ctx){return N.SD().flatMap(t=>ctx.team(t).filter(p=>G.parts[p.pid]).map(p=>({pid:p.pid,t,nm:p.name,on:p.on})))}
function counts(G,ctx){return N.SD().map(t=>ctx.team(t).filter(p=>G.parts[p.pid]).length)}

function newQ(G,ctx){const raw=G.qs[G.qi];const sw=Math.random()<.5;const o=sw?[raw.R,raw.L]:[raw.L,raw.R];
 G.cur={q:raw.q,o:o.map(x=>({n:x[0],img:x[1]})),a:sw?1-raw.a:raw.a,d:raw.d||"",ex:raw.ex||""};
 const T=+G.Tfix||+raw.T||15;G.T=T;G.ans={};G.res=null;G.ph="q";G.at=ctx.now()+900;G.until=G.at+T*1000}
function startSpin(G,ctx){if(G.ph!=="q")return;G.ph="spin";G.spinAt=ctx.now()+350;
 const c=G.cur,ps=partList(G,ctx);const ok=ps.filter(p=>G.ans[p.pid]&&G.ans[p.pid].s===c.a).sort((x,y)=>G.ans[x.pid].ms-G.ans[y.pid].ms);
 const rank={};ok.forEach((p,i)=>rank[p.pid]=i);
 G.res=ps.map(p=>{const a=G.ans[p.pid];const r=rank[p.pid];return{pid:p.pid,nm:p.nm,t:p.t,s:a?a.s:null,ms:a?a.ms:null,ok:!!a&&a.s===c.a,rk:r==null?null:r+1,pts:r==null?0:5}})
  .sort((x,y)=>(y.ok-x.ok)||((x.ms==null)-(y.ms==null))||((x.ms||0)-(y.ms||0)));G.applied=false}
function applyPts(G,ctx){if(G.applied||!G.res)return;G.applied=true;for(const r of G.res){if(r.pts>0){G.tot[r.t]+=r.pts;G.pp[r.pid]=(G.pp[r.pid]||0)+r.pts;ctx.add(r.t,r.pts,`مين الباشا: ${r.nm} (${r.rk===1?"الأسرع":"المركز "+r.rk})`,`psh:${G.gid}:${G.qi}:${r.pid}`)}}}

N.reg({
 id:"pasha",title:"مين الباشا فيكم؟",
 how:"يطلع <b>سؤال تقني</b> وتحته خيارين بالصور: <b>يسار</b> و<b>يمين</b>. كل مشارك يختار من جهازه، ويقدر يغيّر رأيه قبل ما يضغط <b>«تأكيد الإجابة»</b>. بعدها يتحرك إطار مضيء بين الخيارين ويوقف على الصح. <b>10 أسئلة</b> بدون أسئلة سهلة: <b>نصها متوسطة ونصها صعبة</b>، وما تتكرر، ومكان الإجابة الصحيحة (يمين أو يسار) عشوائي. يشارك الكل: كل إجابة صحيحة = <b>5</b> نقاط والخطأ صفر (أعلى شي 50 للاعب)، ونقاط كل لاعب تنجمع لفريقه. الترتيب بالسرعة للعرض بس. لازم يكون عدد لاعبي الفريقين متقارب.",
 defaults:()=>({n:10,T:0,lv:"all"}),
 setupHTML(o){const seg=(k,vals,lab,fmt)=>`<div class="nx-opts"><b>${lab}</b><div class="seg2">${vals.map(v=>`<button type="button" data-nx="opt" data-k="${k}" data-v="${v}" aria-pressed="${String(o[k])===String(v)}">${fmt(v)}</button>`).join("")}</div></div>`;
  const cu=getCustom().length;
  return`<div class="nx-opts"><b>عدد الأسئلة</b><span>10 أسئلة، كل إجابة صحيحة 5 نقاط</span></div>`+seg("T",[0,10,15,20],"وقت كل سؤال",v=>v?`${n(v)} ثانية`:"حسب السؤال")+seg("lv",["all","متوسط","صعب"],"المستوى",v=>v==="all"?"متوسط + صعب":v)
   +`<div class="nx-opts"><b>الأسئلة</b><div class="seg2"><button type="button" class="psh-edbtn" data-psh="ed">✏️ إدارة الأسئلة${cu?` (${n(cu)} مضافة)`:""}</button></div></div>`},
 check(ctx){for(const t of N.SD())if(!ctx.team(t).length)return`${teamName(t)} يحتاج لاعب واحد على الأقل`;if(!bank().length)return"ما فيه أسئلة";return""},
 init(ctx,o){const cnt=10;const lv=["متوسط","صعب"].includes(o.lv)?o.lv:"all";
  let all=bank(),qs;if(lv!=="all"){const f=all.filter(q=>q.d===lv);qs=pickQs(f.length>=cnt?f:all,cnt)}
  else{/* 50% متوسط و50% صعب، بدون أسئلة سهلة أبدًا، وبدون تكرار داخل المباراة */const nh=Math.round(cnt/2);const hq=pickQs(all.filter(q=>q.d==="صعب"),nh),mq=pickQs(all.filter(q=>q.d==="متوسط"&&!hq.includes(q)),cnt-hq.length);qs=hq.concat(mq);if(qs.length<cnt)qs=qs.concat(pickQs(all.filter(q=>!qs.includes(q)),cnt-qs.length));qs=shuffle(qs)}
  /* موقع الإجابة الصحيحة عشوائي (يمين/يسار) */qs=qs.map(q=>Math.random()<.5?Object.assign({},q,{L:q.R,R:q.L,a:1-q.a}):q);
  const G={qs,qi:0,Tfix:[10,15,20].includes(+o.T)?+o.T:0,tot:N.ZZ(),pp:{},gid:N.rid(6),ph:"ready",parts:{}};autoParts(G,ctx);return G},
 view(G,who,ctx){const host=who.role==="host";if(G.ph==="ready")autoParts(G,ctx);
  const v={ph:G.ph,qi:G.qi,n:G.qs.length,tot:G.tot.slice()};
  const isPart=who.role==="player"&&!!G.parts[who.pid];v.isPart=isPart;
  if(G.ph==="ready"){const k=size(ctx),cn=counts(G,ctx);v.k=k;v.parts=partList(G,ctx).map(p=>({nm:p.nm,t:p.t}));
   if(host){const big=N.MODE.md==="ind"||ctx.team(0).length===ctx.team(1).length?-1:ctx.team(0).length>ctx.team(1).length?0:1;
    v.ctl=[{c:"start",t:"▶ ابدأ الأسئلة",off:new Set(cn).size>1||!k}];
    if(big>=0)ctx.team(big).forEach(p=>v.ctl.push({c:"tog",d:p.pid,t:(G.parts[p.pid]?"✅ ":"⬜ ")+p.name,ghost:true}));
    v.secret=big>=0?`<p>${esc(teamName(big))} أكثر عدد: اختر ${n(k)} منهم يشاركون (${n(cn[big])} من ${n(k)}).</p>`:`<p>يشارك ${n(k)} من كل فريق.</p>`}
   return v}
  if(G.ph==="over"){v.final=true;v.top=Object.entries(G.pp).sort((a,b)=>b[1]-a[1]).slice(0,6).map(([pid,p])=>({nm:ctx.pname(pid),t:ctx.pside(pid),p}));return v}
  const c=G.cur;v.q=c.q;v.o=c.o;v.d=c.d;v.at=G.at;v.until=G.until;v.T=G.T;
  const ps=partList(G,ctx);const AV={};N.SD().forEach(t=>ctx.team(t).forEach(p=>{AV[p.pid]=p.av||""}));const mx=Math.max(0,...ps.map(p=>G.pp[p.pid]||0));
  v.board=ps.map(p=>({nm:p.nm,t:p.t,c:!!G.ans[p.pid],av:/^[a-z]+$/.test(AV[p.pid]||"")?AV[p.pid]:"",p:G.pp[p.pid]||0,top:mx>0&&(G.pp[p.pid]||0)===mx}));
  if(isPart){const a=G.ans[who.pid];v.can=G.ph==="q"&&!a;v.mine=a?a.s:null}
  if(G.ph==="spin"||G.ph==="rv"){v.a=c.a;v.spinAt=G.spinAt;v.SPIN=SPIN}
  if(G.ph==="rv"){v.res=G.res.map(r=>({nm:r.nm,t:r.t,s:r.s,ms:r.ms,ok:r.ok,rk:r.rk,pts:r.pts}));v.ex=c.ex}
  if(host){v.secret=`<p>الإجابة: <b>${c.a?"اليمين":"اليسار"} · ${esc(c.o[c.a].n)}</b></p>`;
   v.status=ps.map(p=>({pid:p.pid,sd:p.t,r:"مشارك",x:G.ans[p.pid]?"أكّد ✓":G.ph==="q"?"يفكر…":"",ok:!!G.ans[p.pid],now:G.ph==="q"&&!G.ans[p.pid]}));
   v.ctl=G.ph==="q"?[{c:"close",t:"⏭ أنهِ الوقت واكشف",ghost:true}]:[]}
  return v},
 act(G,who,a,d,ctx){if(a!=="ans")return"";if(!G.parts[who.pid])return"أنت متفرج بهالجولة";if(G.ph!=="q")return"انتظر السؤال الجاي";if(G.ans[who.pid])return"أكّدت خلاص";
  const now=ctx.now();if(now<G.at)return"لحظة…";if(now>G.until+800)return"خلص الوقت";const s=+d;if(s!==0&&s!==1)return"";
  G.ans[who.pid]={s,ms:Math.max(0,now-G.at)};const ps=partList(G,ctx).filter(p=>p.on);if(ps.length&&ps.every(p=>G.ans[p.pid]))startSpin(G,ctx);return true},
 ctl(G,c,d,ctx){
  if(c==="tog"&&G.ph==="ready"){const pid=String(d);const t=ctx.pside(pid);if(t!==0&&t!==1)return"";const k=size(ctx);const cn=counts(G,ctx);
   if(G.parts[pid])delete G.parts[pid];else{if(cn[t]>=k){const drop=ctx.team(t).find(p=>G.parts[p.pid]&&p.pid!==pid);if(drop)delete G.parts[drop.pid]}G.parts[pid]=true}return true}
  if(c==="start"&&G.ph==="ready"){autoParts(G,ctx);const cn=counts(G,ctx);if(new Set(cn).size>1||!cn[0])return"لازم نفس العدد من الفريقين";newQ(G,ctx);return true}
  if(c==="close"&&G.ph==="q"){startSpin(G,ctx);return true}return""},
 tick(G,ctx){const now=ctx.now();
  if(G.ph==="q"&&now>G.until+400){startSpin(G,ctx);return true}
  if(G.ph==="spin"&&now>G.spinAt+SPIN+300){applyPts(G,ctx);G.ph="rv";G.rvAt=now;return true}
  if(G.ph==="rv"&&now-G.rvAt>RVMS){if(G.qi>=G.qs.length-1){G.ph="over";return true}G.qi++;newQ(G,ctx);return true}
  return false},
 render(el,v,api){const st=el._st||(el._st={});st.v=v;st.api=api;bind(el);
  if(!v||v.ph==null){el.innerHTML='<div class="act"><p class="muted">…</p></div>';return}
  const sc=`<div class="psx-sc">${N.SD().map(t=>`<div style="--tc:${TC[t]}"><span>${esc(api.teamName(t))}</span><b dir="ltr">${M$(v.tot[t])}</b></div>`).join("")}</div>`;
  const logo=`<div class="psx-logo"><i>⚡</i>مين الباشا فيكم؟<i>⚡</i></div>`;
  let key,h;
  if(v.ph==="ready"){key="r"+JSON.stringify(v.parts)+v.isPart;
   h=`<div class="psx">${logo}${sc}<div class="psx-wait"><div class="psx-vsart"><span>يسار</span><b>VS</b><span>يمين</span></div><h3>استعدوا… أول سؤال جاي</h3>
    <p>${v.isPart?"أنت من المشاركين ✅ اختر بسرعة وأكّد إجابتك":"تقدر تتفرج وتشوف مين الأسرع"}</p>
    ${v.parts&&v.parts.length?`<div class="psx-parts">${v.parts.map(p=>`<span style="--tc:${TC[p.t]}">${esc(p.nm)}</span>`).join("")}</div>`:""}</div></div>`}
  else if(v.final){key="f";const w=(a=>{const mx=Math.max(...a),t=a.map((v,i)=>v===mx?i:-1).filter(i=>i>=0);return t.length===1?t[0]:-1})(v.tot);
   h=`<div class="psx">${logo}${sc}<div class="psx-wait"><h3>${w<0?"تعادل!":"👑 الباشا: "+esc(api.teamName(w))}</h3>${v.top&&v.top.length?`<ol class="psx-top">${v.top.map(x=>`<li style="--tc:${TC[x.t]||"#fff"}"><b>${esc(x.nm)}</b><span dir="ltr">${M$(x.p)}</span></li>`).join("")}</ol>`:""}</div></div>`}
  else{const sp=v.ph==="spin"||v.ph==="rv";
   key=`q${v.qi}|${v.ph}|${v.can}|${v.mine}|${v.isPart}`;
   const card=(o,i)=>`<button type="button" class="psx-c" data-s="${i}" ${v.can?"":"tabindex=\"-1\""}><span class="psx-im"><img src="${esc(o.img)}" alt="" draggable="false"></span><span class="psx-nm" dir="ltr">${esc(o.n)}</span><span class="psx-sd">${i?"اليمين ▶":"◀ اليسار"}</span></button>`;
   h=`<div class="psx psx2">${sc}<div class="psx-top2"><span class="k">السؤال ${n(v.qi+1)} من ${n(v.n)}</span>${v.d?`<span class="k lv-${esc(v.d)}">${esc(v.d)}</span>`:""}<span class="psx-tm" dir="ltr"></span></div>
    <div class="psx-bar"><i></i></div><div class="psx-q">${esc(v.q)}</div>
    <div class="psx-st${v.can?" can":""}${v.mine!=null?" locked":""}${sp?" sp":""}" dir="ltr">${card(v.o[0],0)}<div class="psx-vs"><b>VS</b></div>${card(v.o[1],1)}</div>
    <div class="psx-foot">${v.can?`<button type="button" class="btn psx-ok" disabled>اختر يمين أو يسار</button>`:v.isPart&&v.mine!=null&&!sp?`<p class="psx-msg">أكّدت ✓ «${v.mine?"اليمين":"اليسار"}» · بانتظار الباقين…</p>`:!v.isPart&&!sp?`<p class="psx-msg muted">أنت متفرج بهالسؤال 👀</p>`:v.ph==="spin"?`<p class="psx-msg">🔍 نكشف الإجابة…</p>`:""}</div>
    <div class="psx-res"></div><div class="psx-bwrap"><h4><i aria-hidden="true">👥</i>المشاركون في اللعبة</h4><div class="psx-board"></div></div></div>`}
  if(st.key!==key){st.key=key;el.innerHTML=h;st.sel=null;st.spk=null;if(v.mine!=null)mark(el,v.mine,true)}
  const bd=el.querySelector(".psx-board");if(bd&&v.board&&v.ph==="q"){const bh=v.board.map(p=>`<span style="--tc:${TC[p.t]}" class="psx-pp${p.c?" c":""}${p.top?" top":""}">${p.top?`<i class="psx-cr" aria-hidden="true">👑</i>`:""}${p.av?`<img src="img/ui/av_${esc(p.av)}.webp" alt="">`:`<em>${esc((p.nm||"?").slice(0,1))}</em>`}<b>${esc(p.nm)}</b><small>${p.c?"أكّد ✓":"يفكر…"}</small></span>`).join("");if(bd._h!==bh){bd._h=bh;bd.innerHTML=bh}}else if(bd&&bd._h){bd._h="";bd.innerHTML=""}
  const rs=el.querySelector(".psx-res");if(rs){const rh=v.ph==="rv"?resHTML(v):"";if(rs._h!==rh){rs._h=rh;rs.innerHTML=rh}}
  clearInterval(st.ti);if(v.ph==="q"){const tick=()=>{const tm=el.querySelector(".psx-tm"),bar=el.querySelector(".psx-bar i");if(!tm){clearInterval(st.ti);return}const left=Math.max(0,v.until-api.now());const s=Math.ceil(left/1000);tm.textContent=s+"s";tm.classList.toggle("hot",s<=5);if(bar)bar.style.width=Math.max(0,Math.min(100,left/(v.T*1000)*100))+"%"};tick();st.ti=setInterval(tick,200)}
  if(v.ph==="spin"||v.ph==="rv")spin(el,v,api);else st.spk=null}
});

function resHTML(v){const rows=(v.res||[]).map(r=>`<tr style="--tc:${TC[r.t]}" class="${r.ok?"ok":r.s==null?"na":"no"}"><td><b>${esc(r.nm)}</b></td><td>${r.s==null?"ما جاوب":r.s?"اليمين":"اليسار"}</td><td dir="ltr">${r.ms==null?"—":(r.ms/1000).toFixed(2)+"s"}</td><td>${r.rk?(r.rk===1?"⚡ الأول":"#"+n(r.rk)):r.s==null?"—":"✗"}</td><td class="p" dir="ltr">${r.pts?"+"+M$(r.pts):M$(0)}</td></tr>`).join("");
 return `<div class="psx-ex">💡 ${esc(v.ex||"")}</div><table class="psx-tb"><thead><tr><th>اللاعب</th><th>اختياره</th><th>السرعة</th><th>الترتيب</th><th>المكافأة</th></tr></thead><tbody>${rows}</tbody></table>`}

/* الإطار المتنقل: يبدأ سريع ويتباطأ ويوقف دايم على الإجابة الصحيحة */
function hops(total){const d=[];let t=0,x=55;while(t+x<total-200){d.push(t+=x);x*=1.17}return d}
function spin(el,v,api){const st=el._st;const k=v.qi+":"+v.spinAt;const cs=el.querySelectorAll(".psx-c");if(cs.length<2)return;
 if(st.spk===k&&st.spDone){return}
 if(st.spk!==k){st.spk=k;st.spDone=false;st.hops=hops(v.SPIN);st.lastH=-1;cancelAnimationFrame(st.raf);clearTimeout(st.rto)}
 const H=st.hops,K=H.length,start=(v.a+K)%2,box=el.querySelector(".psx-st");
 const step=()=>{if(!el.isConnected||st.spk!==k)return;const e=api.now()-v.spinAt;let h=0;while(h<K&&H[h]<=e)h++;
  if(e<0){st.raf=requestAnimationFrame(step);st.rto=setTimeout(step,60);return}
  const cur=(start+h)%2;if(h!==st.lastH){st.lastH=h;cs.forEach((c,i)=>c.classList.toggle("hl",i===cur));if(h>0&&h<K)(api.sfx.tick||api.sfx.click||(()=>{})).call(api.sfx)}
  if(h>=K&&e>=v.SPIN-150){st.spDone=true;cs.forEach((c,i)=>{c.classList.remove("hl");c.classList.add(i===v.a?"win":"lose")});box&&box.classList.add("done");
   const s=api.sfx;if(v.mine!=null)(v.mine===v.a?(s.ok||s.win):(s.no||s.deny||(()=>{}))).call(s);else (s.win||s.ok||(()=>{})).call(s);return}
  cancelAnimationFrame(st.raf);clearTimeout(st.rto);st.raf=requestAnimationFrame(step);st.rto=setTimeout(step,50)};
 if(v.ph==="rv"){st.spDone=true;cs.forEach((c,i)=>{c.classList.remove("hl");c.classList.add(i===v.a?"win":"lose")});box&&box.classList.add("done");return}
 step()}
function mark(el,s,lock){const box=el.querySelector(".psx-st");if(!box)return;box.querySelectorAll(".psx-c").forEach(c=>c.classList.toggle("sel",+c.dataset.s===s));box.classList.toggle("has",s!=null);if(lock)box.classList.add("locked")}
function bind(el){if(el._pshB)return;el._pshB=1;
 el.addEventListener("click",e=>{const st=el._st;if(!st||!st.v)return;const v=st.v;
  const c=e.target.closest(".psx-c");if(c&&v.can){st.sel=+c.dataset.s;mark(el,st.sel);const ok=el.querySelector(".psx-ok");if(ok){ok.disabled=false;ok.textContent=`✔ تأكيد الإجابة: ${st.sel?"اليمين":"اليسار"}`}(st.api.sfx.click||(()=>{})).call(st.api.sfx);return}
  const ok=e.target.closest(".psx-ok");if(ok&&v.can&&st.sel!=null){ok.disabled=true;ok.textContent="تم التأكيد ✓";mark(el,st.sel,true);(st.api.sfx.lockIn||st.api.sfx.click||(()=>{})).call(st.api.sfx);st.api.send("ans",st.sel)}})}

/* ===== لوحة إدارة الأسئلة (للهوست) ===== */
function shrink(file){return new Promise((res,rej)=>{const r=new FileReader();r.onload=()=>{const im=new Image();im.onload=()=>{const m=360,s=Math.min(1,m/Math.max(im.width,im.height));const c=document.createElement("canvas");c.width=Math.round(im.width*s);c.height=Math.round(im.height*s);c.getContext("2d").drawImage(im,0,0,c.width,c.height);res(c.toDataURL("image/jpeg",.8))};im.onerror=rej;im.src=r.result};r.onerror=rej;r.readAsDataURL(file)})}
function editor(){if(document.getElementById("pshEd"))return;const w=document.createElement("div");w.id="pshEd";w.className="psh-ed";document.body.append(w);let edit=null;
 const draw=()=>{const L=getCustom();const q=edit||{q:"",L:["",""],R:["",""],a:1,d:"متوسط",T:15,ex:""};
  w.innerHTML=`<div class="psh-box" dir="rtl"><div class="psh-hd"><b>✏️ إدارة أسئلة «مين الباشا فيكم؟»</b><button type="button" data-x="close" class="btn ghost sm">✕ إغلاق</button></div>
  <div class="psh-form"><label>نص السؤال<input data-f="q" value="${esc(q.q)}" placeholder="مثال: أي كرت أحدث؟"></label>
   <div class="psh-two" dir="ltr">${[["L","الخيار اليسار"],["R","الخيار اليمين"]].map(([k,lab])=>`<div class="psh-opt" dir="rtl"><b>${lab}</b><label>الاسم<input data-f="${k}n" value="${esc(q[k][0])}"></label><label class="psh-pic">${q[k][1]?`<img src="${esc(q[k][1])}">`:"<span>📷 اختر صورة</span>"}<input type="file" accept="image/*" data-f="${k}i" hidden></label></div>`).join("")}</div>
   <div class="psh-row"><label>الإجابة الصحيحة<select data-f="a"><option value="0"${q.a===0?" selected":""}>اليسار</option><option value="1"${q.a===1?" selected":""}>اليمين</option></select></label>
    <label>المستوى<select data-f="d">${["سهل","متوسط","صعب"].map(x=>`<option${q.d===x?" selected":""}>${x}</option>`).join("")}</select></label>
    <label>مدة الإجابة (ثانية)<input type="number" min="5" max="60" data-f="T" value="${+q.T||15}"></label></div>
   <label>شرح مختصر يطلع بعد الكشف<input data-f="ex" value="${esc(q.ex)}"></label>
   <div class="psh-row"><button type="button" class="btn" data-x="save">${edit&&edit.id?"💾 حفظ التعديل":"➕ أضف السؤال"}</button>${edit?`<button type="button" class="btn ghost" data-x="new">سؤال جديد</button>`:""}</div></div>
  <h4>أسئلتك المضافة (${n(L.length)})</h4><ul class="psh-list">${L.map((x,i)=>`<li><span>${esc(x.q)}</span><small>${esc(x.L[0])} ◀▶ ${esc(x.R[0])} · الصح: ${x.a?"اليمين":"اليسار"}</small><button type="button" class="btn ghost sm" data-x="ed" data-i="${i}">تعديل</button><button type="button" class="btn ghost sm" data-x="del" data-i="${i}">حذف</button></li>`).join("")||`<li class="muted">ما أضفت أسئلة للحين. فيه ${n(BANK.length)} سؤال جاهز باللعبة.</li>`}</ul></div>`;
  edit=edit||q};
 const read=()=>{const f=k=>w.querySelector(`[data-f="${k}"]`);edit.q=f("q").value.trim();edit.L=[f("Ln").value.trim(),edit.L[1]];edit.R=[f("Rn").value.trim(),edit.R[1]];edit.a=+f("a").value;edit.d=f("d").value;edit.T=Math.max(5,Math.min(60,+f("T").value||15));edit.ex=f("ex").value.trim()};
 w.addEventListener("change",async e=>{const t=e.target;if(t.type==="file"&&t.files[0]){read();const k=t.dataset.f[0];try{const d=await shrink(t.files[0]);edit[k]=[edit[k][0],d];draw()}catch(_){alert("ما قدرنا نقرأ الصورة")}}});
 w.addEventListener("click",e=>{const b=e.target.closest("[data-x]");if(e.target===w||(b&&b.dataset.x==="close")){w.remove();return}if(!b)return;const x=b.dataset.x,L=getCustom();
  if(x==="save"){read();if(!edit.q||!edit.L[0]||!edit.R[0]){alert("اكتب السؤال واسم الخيارين");return}if(!edit.L[1]||!edit.R[1]){alert("أضف صورة لكل خيار");return}
   if(edit.id){const i=L.findIndex(y=>y.id===edit.id);if(i>=0)L[i]=edit;else L.push(edit)}else{edit.id="c"+Date.now().toString(36);L.push(edit)}if(setCustom(L)){edit=null;draw()}return}
  if(x==="new"){edit=null;draw();return}
  if(x==="ed"){edit=JSON.parse(JSON.stringify(L[+b.dataset.i]));draw();return}
  if(x==="del"){if(confirm("تحذف هالسؤال؟")){L.splice(+b.dataset.i,1);setCustom(L);draw()}}});
 draw()}
document.addEventListener("click",e=>{if(e.target.closest('[data-psh="ed"]')){e.preventDefault();editor()}});
X.PASHA={BANK,editor};
})();
