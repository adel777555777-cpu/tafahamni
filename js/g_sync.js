/* =====================================================================
   اللعبة الرابعة: نتفق أو نختلف
   سؤال بإجابات محدودة (3–6). نوع التحدي: اتفقوا (كل الفريق نفس الإجابة) أو
   اختلفوا (كل واحد إجابة مختلفة). كل لاعب يختار ويثبّت بسرية من جهازه.
   النقاط مثل اللعبة الأصلية: نجح التحدي +10، فشل −10 (قابل للتعديل).
   ===================================================================== */
(function(){
"use strict";
/* r102: المبالغ بالدولار */
const M$=p=>{const T=window.TFH_MONEY;const r=T?T.rate("sync"):1;const v=Math.round(Math.abs(+p||0)*r);return T?T.fmt(v):String(v)};
const N=window.NET,X=window.TFH;if(!N||!X)return;
const {esc,n,TC,teamName}=N;
const BANK=[
 ["شيء ينحط على الشاهي",["نعناع","حبق","هيل","زعفران","سكر","حليب"]],
 ["لون من ألوان إشارة المرور",["أحمر","أصفر","أخضر"]],
 ["فصل من فصول السنة",["الصيف","الشتاء","الربيع","الخريف"]],
 ["يوم من أيام الويكند",["الخميس","الجمعة","السبت"]],
 ["وجبة من وجبات اليوم",["الفطور","الغداء","العشاء"]],
 ["حيوان أليف تربيه في البيت",["قطة","كلب","عصفور","سمك","أرنب","سلحفاة"]],
 ["فاكهة لونها أصفر",["موز","أناناس","ليمون","مانجو","شمام"]],
 ["مشروب ساخن",["شاي","قهوة","حليب","كاكاو","زنجبيل"]],
 ["إصبع من أصابع اليد",["الإبهام","السبابة","الوسطى","البنصر","الخنصر"]],
 ["طعم من الطعوم",["حلو","مالح","حامض","مر"]],
 ["اتجاه من الاتجاهات الأربعة",["شمال","جنوب","شرق","غرب"]],
 ["لون من ألوان علم الإمارات",["أحمر","أخضر","أبيض","أسود"]],
 ["شيء تدهنه على الخبز",["جبن","زبدة","عسل","مربى","لبنة","نوتيلا"]],
 ["أكلة سعودية مشهورة",["كبسة","جريش","مرقوق","مطازيز","قرصان","مندي"]],
 ["بهار يدخل في الكبسة",["هيل","قرفة","كمون","فلفل أسود","قرنفل","لومي"]],
 ["رقم من 1 إلى 5",["1","2","3","4","5"]],
 ["شكل هندسي بسيط",["دائرة","مربع","مثلث","مستطيل","نجمة"]],
 ["لعبة ورق مشهورة",["بلوت","هند","تريكس","سبيت"]],
 ["مدينة سعودية كبيرة",["الرياض","جدة","مكة","المدينة","الدمام"]],
 ["لون سيارة منتشر",["أبيض","أسود","فضي","رمادي","أحمر","أزرق"]],
 ["نوع من أنواع التمر",["سكري","خلاص","عجوة","مجدول","صقعي","برحي"]],
 ["عملة خليجية",["ريال","درهم","دينار"]],
 ["شهر هجري مشهور",["رمضان","شوال","ذو الحجة","محرم","شعبان"]],
 ["حرف من حروف كلمة «شاي»",["ش","ا","ي"]],
 ["وجبة سريعة",["برجر","بيتزا","شاورما","بروستد","فلافل"]],
 ["حاسة من الحواس الخمس",["البصر","السمع","الشم","التذوق","اللمس"]],
 ["وسيلة تواصل اجتماعي",["سناب","إكس","انستقرام","تيك توك","واتساب","يوتيوب"]],
 ["مكان تقعد فيه بالبيت",["المجلس","الصالة","غرفة النوم","المطبخ","الحوش"]],
 ["شيء تاخذه معك للبر",["خيمة","دلة","فحم","كشاف","شواية"]]];
const shuffle=a=>{a=a.slice();for(let i=a.length-1;i>0;i--){const j=Math.floor(Math.random()*(i+1));[a[i],a[j]]=[a[j],a[i]]}return a};
const REV=["b","r","cmp","pts"];
const REV_T={b:"اعرض إجابات الأزرق",r:"اعرض إجابات الأخضر",cmp:"قارن: اتفقوا أو اختلفوا؟",pts:"احسب المكافآت"};
const DUR={b:2600,r:2600,cmp:2600,pts:2400};
const MODE={same:"اتفقوا: لازم تختارون نفس الإجابة",diff:"اختلفوا: لازم كل واحد يختار إجابة مختلفة"};
const MODE_S={same:"اتفقوا",diff:"اختلفوا"};

function verdict(G,t){const a=G.pl[t].map(p=>G.lk[p]?G.sel[p]:null);if(a.some(x=>x==null)||a.length<2)return false;return G.mode==="same"?a.every(x=>x===a[0]):new Set(a).size===a.length}
function newQ(G,ctx){G.ph="ready";G.mode=G.modes[G.rn];G.pl=[[],[]];G.sel={};G.lk={};G.rv={i:-1,at:0};G.auto=false;G.qi=N.rid(6);G.applied=[]}
function phaseText(G){const r=`السؤال ${n(G.rn+1)} من ${n(G.qs.length)}`;return{ready:`${r} · ${MODE_S[G.mode]}`,ans:`${r} · ${MODE_S[G.mode]} · الإجابات`,rev:`${r} · الكشف`,fin:`${r} · انتهى الكشف`,over:"انتهت اللعبة"}[G.ph]||""}
function allLocked(G){return[0,1].every(t=>G.pl[t].length&&G.pl[t].every(p=>G.lk[p]))}
function advanceRev(G,ctx){if(G.ph!=="rev")return"";if(G.rv.i>=REV.length-1){G.ph="fin";return true}G.rv.i++;G.rv.at=ctx.now();
 if(REV[G.rv.i]==="pts")[1,0].forEach(t=>{const ok=verdict(G,t),p=ok?G.P:(G.pen?-G.P:0);if(p&&ctx.add(t,p,`${MODE_S[G.mode]}: ${ok?"نجحوا":"فشلوا"}`,`sy:${G.qi}:${t}`))G.applied.push([t,p])});
 return true}

N.reg({
 id:"sync",title:"نتفق أو نختلف",skin:"gx-sync",
 how:"يطلع سؤال بإجابات محدودة. في تحدي <b>اتفقوا</b> لازم كل أعضاء الفريق يختارون نفس الإجابة، وفي <b>اختلفوا</b> لازم كل واحد يختار إجابة مختلفة. كل لاعب يختار من جهازه بالسر، وما يشوف اختيار زملائه قبل الكشف. نجح التحدي +10، فشل −10.",
 defaults:()=>({n:6,P:10,pen:1,mix:"mix"}),
 setupHTML(o){const seg=(k,vals,lab,fmt)=>`<div class="nx-opts"><b>${lab}</b><div class="seg2">${vals.map(v=>`<button type="button" data-nx="opt" data-k="${k}" data-v="${v}" aria-pressed="${String(o[k])===String(v)}">${fmt(v)}</button>`).join("")}</div></div>`;
  return seg("n",[4,6,8,10],"عدد الأسئلة",v=>`${n(v)} أسئلة`)+seg("mix",["mix","same","diff"],"نوع التحدي",v=>({mix:"مخلوط (نص ونص)",same:"اتفقوا بس",diff:"اختلفوا بس"})[v])+seg("P",[10,20],"مكافأة التحدي",v=>M$(v))+seg("pen",[1,0],"إذا فشلوا",v=>v?"تنخصم المكافأة":"ما ياخذون شي")+`<p class="muted nx-small">تقدر تغيّر نوع التحدي لكل سؤال من لوحة التحكم قبل ما يبدأ.</p>`},
 check(ctx){for(const t of [0,1])if(ctx.team(t).length<2)return`${teamName(t)} يحتاج لاعبين اثنين على الأقل`;return""},
 init(ctx,o){const cnt=[4,6,8,10].includes(+o.n)?+o.n:6;const qs=shuffle(BANK).slice(0,cnt).map(([q,op])=>({q,o:op.slice()}));
  let modes;if(o.mix==="same"||o.mix==="diff")modes=qs.map(()=>o.mix);else{modes=qs.map((_,i)=>i%2?"diff":"same");modes=shuffle(modes)}
  const G={qs,modes,rn:0,P:+o.P===20?20:10,pen:+o.pen===0?0:1};newQ(G,ctx);return G},
 view(G,who,ctx){const q=G.qs[G.rn];
  const role=who.role==="host"?"host":who.role==="spec"?(who.side==="n"?"pub":who.side):who.side;
  const meT=who.role==="player"?who.side:null;const inQ=meT!=null&&G.pl[meT]&&G.pl[meT].includes(who.pid);
  const base={ph:G.ph,rn:G.rn,n:G.qs.length,mode:G.mode,phase:phaseText(G),P:G.P,pen:G.pen,role,meT,
   board:[1,0].map(t=>({t,ps:(G.ph==="ready"?ctx.team(t).map(p=>p.pid):G.pl[t]).map(p=>({pid:p,nm:ctx.pname(p),on:ctx.online(p),lk:!!G.lk[p]}))}))};
  if(G.ph!=="ready"||who.role==="host")base.q=q.q;
  if(G.ph!=="ready")base.opts=q.o;
  if(G.ph==="ans"&&inQ){base.mine=G.sel[who.pid]!=null?G.sel[who.pid]:null;base.locked=!!G.lk[who.pid];base.can=!G.lk[who.pid]}
  if(G.ph==="ans"&&meT!=null&&!inQ)base.late=true;
  if(G.ph==="rev"||G.ph==="fin"||G.ph==="over"){const i=G.ph==="rev"?G.rv.i:REV.length-1;
   const ans=t=>G.pl[t].map(p=>({pid:p,nm:ctx.pname(p),i:G.lk[p]?G.sel[p]:null}));
   base.rev={i,at:G.rv.at,ans:{1:i>=0?ans(1):null,0:i>=1?ans(0):null},vd:i>=2?{1:verdict(G,1),0:verdict(G,0)}:null,pts:i>=3};
   base.last=G.rn>=G.qs.length-1;if(G.ph==="over")base.final=true}
  if(who.role==="host"){
   base.status=[1,0].flatMap(t=>(G.ph==="ready"?ctx.team(t).map(p=>p.pid):G.pl[t]).map(p=>({pid:p,sd:t,r:"يجاوب",x:G.ph==="ans"?(G.lk[p]?"ثبّت ✓":G.sel[p]!=null?"اختار، ما ثبّت":"يختار…"):G.ph==="ready"?"جاهز":"—",ok:!!G.lk[p],now:G.ph==="ans"&&!G.lk[p]})));
   base.secret=`<p class="nx-q">السؤال: <b>${esc(q.q)}</b> · ${MODE_S[G.mode]}</p>`+(G.ph==="ans"?[1,0].map(t=>`<p style="color:${TC[t]}">${esc(teamName(t))}: ${G.pl[t].map(p=>`${esc(ctx.pname(p))} ← ${G.sel[p]!=null?`<b>${esc(q.o[G.sel[p]])}</b>${G.lk[p]?" 🔒":""}`:"—"}`).join(" · ")}</p>`).join(""):"");
   const nx=G.rv.i+1<REV.length?REV[G.rv.i+1]:null,all=G.ph==="ans"&&allLocked(G);
   base.ctl=G.ph==="ready"?[{c:"start",t:"▶ اعرض السؤال وابدأ الإجابات"},{c:"mode",t:G.mode==="same"?"⇄ غيّره إلى «اختلفوا»":"⇄ غيّره إلى «اتفقوا»",ghost:true},{c:"skip",t:"⏭ سؤال ثاني",ghost:true}]
    :G.ph==="ans"?[{c:"reveal",t:all?"🎬 ابدأ الكشف":"🎬 ابدأ الكشف (بانتظار التثبيت)",off:!all},{c:"force",t:"⏭ اكشف باللي ثبّتوا (غير المثبّت = فشل)",ghost:true}]
    :G.ph==="rev"?[{c:"next",t:nx?"▶ "+REV_T[nx]:"▶ إنهاء الكشف"},{c:"auto",t:G.auto?"⏸ أوقف التشغيل التلقائي":"⏩ تشغيل تلقائي",ghost:true}]
    :G.ph==="fin"?[{c:"nextq",t:base.last?"🏁 اعرض النتيجة النهائية":"⏭ السؤال التالي"}]:[]}
  return base},
 act(G,who,a,d,ctx){const t=who.side;if(t!==0&&t!==1)return"المتفرج ما يقدر يلعب";
  if(G.ph!=="ans")return"انتظر الهوست يبدأ السؤال";if(!G.pl[t].includes(who.pid))return"دخلت بعد ما بدأ السؤال، تلعب السؤال الجاي";
  if(G.lk[who.pid])return"ثبّتت إجابتك";
  if(a==="sel"){const i=+d;if(!(i>=0&&i<G.qs[G.rn].o.length))return"";G.sel[who.pid]=i;return true}
  if(a==="lock"){if(G.sel[who.pid]==null)return"اختر إجابة أول";G.lk[who.pid]=true;ctx.log(`${who.name} ثبّت إجابته (${teamName(t)})`,"act");return true}
  return""},
 ctl(G,c,d,ctx){const now=ctx.now();
  if(c==="start"&&G.ph==="ready"){G.pl=[0,1].map(t=>ctx.team(t).map(p=>p.pid));if(G.pl.some(x=>x.length<2))return"كل فريق يحتاج لاعبين اثنين على الأقل";
   if(G.mode==="diff"){const need=Math.max(G.pl[0].length,G.pl[1].length);if(G.qs[G.rn].o.length<need){const used=new Set(G.qs.map(x=>x.q));const pool=BANK.filter(b=>!used.has(b[0])&&b[1].length>=need);if(!pool.length){G.pl=[[],[]];return`ما فيه سؤال «اختلفوا» يكفي ${need} لاعبين، غيّره إلى «اتفقوا»`}const b=pool[Math.floor(Math.random()*pool.length)];G.qs[G.rn]={q:b[0],o:b[1].slice()};ctx.log(`تغيّر السؤال لأن «اختلفوا» تحتاج ${need} إجابات على الأقل`,"sys")}}
   G.ph="ans";return true}
  if(c==="mode"&&G.ph==="ready"){G.mode=G.mode==="same"?"diff":"same";G.modes[G.rn]=G.mode;return true}
  if(c==="skip"&&G.ph==="ready"){const used=new Set(G.qs.map(x=>x.q));const pool=BANK.filter(b=>!used.has(b[0]));if(!pool.length)return"خلصت الأسئلة";const b=pool[Math.floor(Math.random()*pool.length)];G.qs[G.rn]={q:b[0],o:b[1].slice()};return true}
  if(c==="reveal"&&G.ph==="ans"){if(!allLocked(G))return"بانتظار تثبيت الكل";G.ph="rev";G.rv={i:-1,at:now};return advanceRev(G,ctx)}
  if(c==="force"&&G.ph==="ans"){G.ph="rev";G.rv={i:-1,at:now};ctx.log("الهوست بدأ الكشف قبل اكتمال التثبيت","sys");return advanceRev(G,ctx)}
  if(c==="next")return advanceRev(G,ctx);
  if(c==="auto"){G.auto=!G.auto;return true}
  if(c==="nextq"&&G.ph==="fin"){if(G.rn>=G.qs.length-1){G.ph="over";return true}G.rn++;newQ(G,ctx);return true}
  if(c==="redo"){(G.applied||[]).forEach(([t,p])=>ctx.add(t,-p,"إعادة السؤال: سحب مكافأته"));newQ(G,ctx);ctx.log("الهوست أعاد السؤال","sys");return true}
  return""},
 tick(G,ctx){if(G.ph==="rev"&&G.auto){const s=REV[G.rv.i];if(ctx.now()-G.rv.at>(DUR[s]||2000)+800){advanceRev(G,ctx);if(G.ph==="fin")G.auto=false;return true}}return false},
 render(el,v,api){
  if(!v||v.ph==null){el.innerHTML='<div class="act"><p class="muted">…</p></div>';return}
  const st=el._st||(el._st={});bind(el);st.api=api;st.v=v;
  if(v.final){if(st.key!=="over"){st.key="over";el.innerHTML=`<div class="syx"><div class="act" style="text-align:center"><h3>انتهت اللعبة!</h3><p class="muted">النتيجة النهائية في اللوحة فوق. الهوست يعتمدها وينتقل للعبة الجاية.</p></div></div>`;api.sfx.win&&api.sfx.win()}return}
  const key=`q${v.rn}:${v.ph==="ready"?"r":v.ph==="ans"?"a":"v"}:${v.q||""}:${v.mode}`;
  if(st.key!==key){st.key=key;st.done=-1;el._syxPick=0;el.innerHTML=shell(v,api);if(v.ph==="ans")api.sfx.open&&api.sfx.open()}
  paint(el,v,api,st)}
});
function modeChip(v){return`<span class="mode ${v.mode}">${MODE[v.mode]}</span>`}
function shell(v,api){const K=`<span class="k muted">السؤال ${n(v.rn+1)} من ${n(v.n)}</span>`;
 if(v.ph==="ready")return`<div class="syx"><div class="act">${K}${modeChip(v)}${v.q?`<div class="bigq">${esc(v.q)}</div><p class="muted">السؤال ظاهر لك بس. اضغط «اعرض السؤال» عشان يطلع للكل.</p>`:`<div class="syx-wait">🤝 / 🙅</div><h3>استعدوا… السؤال جاي</h3><p class="muted">كل واحد يختار من جهازه بالسر، بدون ما تتفقون بالكلام!</p>`}<div class="syx-board"></div></div></div>`;
 if(v.ph==="ans")return`<div class="syx"><div class="act">${K}${modeChip(v)}<div class="bigq">${esc(v.q)}</div>${v.can!==undefined?`<div class="syx-opts" role="group" aria-label="الخيارات">${v.opts.map((o,i)=>`<button type="button" class="syx-o" data-i="${i}">${esc(o)}</button>`).join("")}</div><div class="syx-foot"></div>`:`<div class="syx-opts ro">${v.opts.map(o=>`<span class="syx-o">${esc(o)}</span>`).join("")}</div><p class="muted">${v.late?"دخلت بعد ما بدأ السؤال، تلعب السؤال الجاي.":"اللاعبين يختارون الحين… الإجابات مخفية لين الكشف."}</p>`}<div class="syx-board"></div></div></div>`;
 return`<div class="syx"><div class="act">${K}${modeChip(v)}<div class="bigq">${esc(v.q)}</div><div class="pairs syx-pairs">${[1,0].map(t=>`<div class="pair" data-t="${t}" style="--tc:${TC[t]};border-color:${TC[t]}"><h4 style="color:${TC[t]}">${esc(api.teamName(t))}</h4><div class="syx-anss"></div><div class="vd"></div></div>`).join("")}</div></div></div>`}
function paint(el,v,api,st){
 const bd=el.querySelector(".syx-board");if(bd){const h=`<div class="syx-tms">${v.board.map(b=>`<div class="syx-tm" style="--tc:${TC[b.t]}"><b>${esc(api.teamName(b.t))}</b>${b.ps.map(p=>`<span class="${p.lk?"ok":""}"><i class="dot ${p.on?"on":"off"}"></i>${esc(p.nm)}${v.ph==="ans"?(p.lk?" ✓":" …"):""}</span>`).join("")}</div>`).join("")}</div>`;if(bd._h!==h){bd._h=h;bd.innerHTML=h}}
 if(v.ph==="ans"&&v.can!==undefined){el.querySelectorAll(".syx-o").forEach((b,i)=>{b.setAttribute("aria-pressed",v.mine===i?"true":"false");b.disabled=!!v.locked});
  const f=el.querySelector(".syx-foot");if(f){const h=v.locked?`<p class="syx-done">ثبّت ✓ «${esc(v.opts[v.mine])}». بانتظار الباقين…</p>`:`<button class="btn" type="button" data-syx="lock">🔒 ثبّت إجابتي</button><p class="muted nx-small">زملاءك ما يشوفون اختيارك.</p>`;if(f._h!==h){f._h=h;f.innerHTML=h}const lb=f.querySelector('[data-syx="lock"]');if(lb&&lb.dataset.armed!=="1"&&!lb.dataset.sent)lb.disabled=v.mine==null&&!el._syxPick}}
 if(v.rev){const R=v.rev;if(R.i<=st.done)return;const fresh=api.now()-R.at<2500;for(let s=st.done+1;s<=R.i;s++)revStep(el,v,api,s,fresh&&s===R.i);st.done=R.i}}
function revStep(el,v,api,s,anim){const R=v.rev,S=api.sfx||{},step=REV[s];
 const fill=t=>{const box=el.querySelector(`.pair[data-t="${t}"] .syx-anss`);if(!box||!R.ans[t])return;box.innerHTML=R.ans[t].map((a,k)=>`<div class="ac${anim?" sus1":""}" style="${anim?`animation-delay:${k*.35}s`:""}"><small>${esc(a.nm)}</small><span>${a.i==null?"—":esc(v.opts[a.i])}</span></div>`).join("");if(anim)S.pop&&S.pop(t?1:3)};
 if(step==="b"){fill(1);return}if(step==="r"){fill(0);return}
 if(step==="cmp"){[1,0].forEach(t=>{const p=el.querySelector(`.pair[data-t="${t}"]`),ok=R.vd[t];if(!p)return;const vals=(R.ans[t]||[]).map(a=>a.i);
  const same=vals.length&&vals.every(x=>x!=null&&x===vals[0]),alld=vals.every(x=>x!=null)&&new Set(vals).size===vals.length;
  p.querySelectorAll(".ac").forEach((c,k)=>{const x=vals[k];const dup=vals.filter(y=>y===x).length>1;c.classList.add(x==null?"syx-miss":dup?"syx-eq":"syx-ne")});
  p.querySelector(".vd").innerHTML=`<span class="syx-sign">${same?"=":alld?"≠":"≈"}</span> ${same?"اتفقوا":alld?"اختلفوا":"ما اتفقوا ولا اختلفوا كلهم"} · <b>${ok?"نجحوا في التحدي ✓":"فشلوا ✗"}</b>`;p.classList.add(ok?"win":"lose")});
  if(anim){const any=R.vd[0]||R.vd[1];any?S.ok&&S.ok():S.no&&S.no()}return}
 if(step==="pts"){[1,0].forEach(t=>{const p=el.querySelector(`.pair[data-t="${t}"]`);if(!p||p.querySelector(".syx-pts"))return;const ok=R.vd[t],val=ok?v.P:(v.pen?-v.P:0);p.insertAdjacentHTML("beforeend",`<div class="syx-pts ${val>0?"p":val<0?"m":""}${anim?" sus1":""}" >${val>0?"+":val<0?"−":""}${M$(val)}</div>`)});if(anim){(R.vd[0]||R.vd[1])?S.coin&&S.coin():S.no&&S.no()}}}
function bind(el){if(el._syxB)return;el._syxB=1;
 el.addEventListener("click",e=>{const st=el._st;if(!st||!st.v)return;const api=st.api,v=st.v;
  const o=e.target.closest("button.syx-o");if(o&&v.can){const i=+o.dataset.i;api.sfx.click&&api.sfx.click();api.send("sel",i);el._syxPick=1;el.querySelectorAll("button.syx-o").forEach((b,j)=>b.setAttribute("aria-pressed",j===i?"true":"false"));const lb=el.querySelector('[data-syx="lock"]');if(lb)lb.disabled=false;return}
  const b=e.target.closest('[data-syx="lock"]');if(b&&v.can){if(b.dataset.armed!=="1"){b.dataset.armed="1";const t0=b.textContent;b.textContent="اضغط مرة ثانية للتأكيد ✓";b.classList.add("arm");setTimeout(()=>{if(b.isConnected&&!b.disabled){b.dataset.armed="";b.textContent=t0;b.classList.remove("arm")}},3000);return}
   api.sfx.lockIn&&api.sfx.lockIn();api.send("lock",1);b.disabled=true;b.dataset.sent="1"}})}
})();
