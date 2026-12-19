/* =====================================================================
   اللعبة الثانية: إيش اللي انسرق؟
   الحرّاس يحفظون الطاولة، الحرامية يسرقون من أجهزتهم بالسر، الحرّاس يتهمون،
   والكشف بالتتابع يتحكم فيه الهوست. قواعد الاتهام والخصم نفسها بدون تغيير:
   - غرض مسروق ما انكشف: نقاطه للحرامية
   - غرض مسروق انكشف: نقاطه للحرّاس
   - اتهام غلط: ينخصم من الحرّاس وتروح نقاطه للحرامية
   ===================================================================== */
(function(){
"use strict";
const N=window.NET,X=window.TFH;if(!N||!X)return;
const {esc,n,TC,teamName,sleep}=N;
const TOYS=()=>X.TOYS||[];
/* r101: المبالغ بالدولار من تسعيرة الموقع */
const M$=p=>{const T=window.TFH_MONEY;const r=T?T.rate("thief"):1;const v=Math.round((+p||0)*r);return T?T.fmt(Math.abs(v)):String(Math.abs(v))};
const PTS={L:50,M:25,S:7},SZN={L:"كبير",M:"وسط",S:"صغير"},RAD={L:9.5,M:6,S:3.6};

/* مستويات الصعوبة: أنواع، إجمالي القطع، مدة الحفظ، إعادة توزيع بعد السرقة، وتصغير القطع لتتسع الطاولة */
/* r78b: أغراض أقل وأكبر (زوم). كبيرة 6-7 (3 أنواع، كل نوع مكرر 2-3)، وسط 5 (كل واحد مختلف)، صغيرة 3-4 (نوعين مكررة).
   L/M/S = [عدد الأنواع، عدد القطع] */
const LVL=[{L:[3,6],M:[5,5],S:[2,3],sec:12,re:0,sc:1.18},{L:[3,7],M:[5,5],S:[2,3],sec:11,re:0,sc:1.12},{L:[3,7],M:[5,5],S:[2,4],sec:10,re:1,sc:1.08},{L:[3,7],M:[5,5],S:[2,4],sec:9,re:1,sc:1.04}];
const TT=G=>(G&&G.ext)||TOYS();
const memoT=G=>G.T||LVL[(G.lv||1)-1].sec;
const shuffle=a=>{a=a.slice();for(let i=a.length-1;i>0;i--){const j=Math.floor(Math.random()*(i+1));[a[i],a[j]]=[a[j],a[i]]}return a};
const REV=["orig","stolen","left","acc","hit","pts"];
const REV_T={orig:"اعرض الطاولة الأصلية",stolen:"اكشف الأغراض المسروقة",left:"اعرض الطاولة بعد السرقة",acc:"اعرض اتهامات الحرّاس",hit:"اعرض الصح والغلط",pts:"احسب المكافآت"};
const DUR={orig:2600,stolen:3200,left:2600,acc:3000,hit:3400,pts:4200};

function layout(ids,G){const T=TT(G),sc=LVL[((G&&G.lv)||1)-1].sc,pos={},placed=[];const order=ids.slice().sort((a,b)=>"LMS".indexOf(T[a][2])-"LMS".indexOf(T[b][2]));
 for(const i of order){const r=RAD[T[i][2]]*sc;let best=null,bd=-Infinity;for(let k=0;k<80;k++){const y=14+Math.random()*80,inset=9*(1-y/100)+r*1.05,x=inset+4+Math.random()*(100-2*inset-10);let md=1e9;for(const q of placed){const dx=(q.x-x)*1.9,dy=(q.y-y);md=Math.min(md,Math.hypot(dx,dy)-(q.r+r)*1.9)}if(md>0){best={x,y};break}if(md>bd){bd=md;best={x,y}}}
  pos[i]={x:+best.x.toFixed(1),y:+best.y.toFixed(1),r:Math.round((Math.random()-.5)*50),s:sc};placed.push({...best,r})}return pos}
/* نظام تكرار العناصر: كل نوع له 2 إلى 5 نسخ متطابقة موزعة على الطاولة */
function newRound(G){const B=TOYS();G.thief=(G.first+G.rn)%2;
 G.lv=G.lvSet>0?G.lvSet:Math.min(4,1+Math.floor(G.rn/2));const L=LVL[G.lv-1];
 const pick=(z,k)=>shuffle(B.map((t,i)=>i).filter(i=>B[i][2]===z)).slice(0,k);
 const types=[],cnt=[];
 for(const z of "LMS"){const [nt,ni]=L[z],ks=pick(z,nt);ks.forEach((k,j)=>{types.push(k);cnt.push(Math.floor(ni/nt)+(j<ni%nt?1:0))})}
 const ext=B.slice(),items=[];G.kind={};
 types.forEach((k,j)=>{for(let c=0;c<cnt[j];c++){let id=k;if(c>0){ext.push(B[k]);id=ext.length-1}items.push(id);G.kind[id]=k}});
 G.ext=ext;G.items=shuffle(items);G.pos=layout(G.items,G);G.sel=[];G.stolen=null;G.acc=[];G.accL=null;G.pool=null;G.led=null;G.ph="memo0";G.rv={i:-1,at:0};G.tm=null;G.ri=N.rid(6);G.applied=[];G.pos2=null}
function toSteal(G){G.ph="steal";G.tm=null;G.pos2=JSON.parse(JSON.stringify(G.pos))}
function clampPos(x,y){y=Math.max(12,Math.min(96,+y||50));const inset=9*(1-y/100)+2;x=Math.max(inset+2,Math.min(100-inset-2,+x||50));return{x:+x.toFixed(1),y:+y.toFixed(1)}}
function score(G,ctx){const T=TT(G),th=G.thief,gd=1-th,led=[];
 G.stolen.forEach(i=>{const t=T[i],p=PTS[t[2]];if(G.accL.includes(i))led.push({t:gd,p,x:`${teamName(gd)} كشفوا ${t[1]}`,i});else led.push({t:th,p,x:`${teamName(th)} هربوا بـ${t[1]}`,i})});
 G.accL.filter(i=>!G.stolen.includes(i)).forEach(i=>{const t=T[i],p=PTS[t[2]];led.push({t:gd,p:-p,x:`${teamName(gd)} اتهموا غلط بـ${t[1]}`,i});led.push({t:th,p,x:`${teamName(th)} ياخذون قيمة الاتهام الغلط`,i})});
 return led}
function timeLeft(G,now){if(!G.tm)return 0;return G.tm.paused?G.tm.left:Math.max(0,G.tm.end-now)}
function phaseText(G){const th=teamName(G.thief),gd=teamName(1-G.thief),r=`الجولة ${n(G.rn+1)} من ${n(G.rounds*2)}`;
 return{memo0:`${r} · حرّاس ${gd} يستعدون للحفظ`,memo:`${r} · الحفظ`,steal:`${r} · حرامية ${th} يسرقون`,acc:`${r} · حرّاس ${gd} يتهمون`,rev:`${r} · الكشف`,fin:`${r} · انتهى الكشف`,over:"انتهت اللعبة"}[G.ph]||""}
function advanceRev(G,ctx){if(G.ph!=="rev")return"";if(G.rv.i>=REV.length-1){G.ph="fin";return true}G.rv.i++;G.rv.at=ctx.now();
 if(REV[G.rv.i]==="pts"){G.led=score(G,ctx);G.applied=G.applied||[];
  G.led.forEach((l,j)=>{if(ctx.add(l.t,l.p,l.x,`th:${G.ri}:${j}`))G.applied.push([l.t,l.p])})}
 return true}

N.reg({
 id:"thief",title:"إيش اللي انسرق؟",skin:"gx-thief",
 how:"فريق <b>الحرّاس</b> يحفظ الطاولة، وفريق <b>الحرامية</b> ما يشوفها. الأغراض الكبيرة والصغيرة مكررة (نسختين أو ثلاث من كل نوع)، والحرامية يسرقون من أجهزتهم <b>نسخة وحدة بالكثير من كل نوع</b> (لين غرضين أو ولا شي)، فيبقى من المسروق نسخة على الطاولة. بعدين الحرّاس يتهمون من خيارات <b>كلها موجودة على الطاولة</b>، فلازم يتذكرون العدد مو بس الشكل. الكبير 50 · الوسط 25 · الصغير 7. المسروق اللي ما انكشف للحرامية، واللي انكشف للحرّاس، والاتهام الغلط ينخصم من الحرّاس ويروح للحرامية.",
 defaults:()=>({T:0,lv:0,rounds:1,first:0,mx:2}),
 setupHTML(o){const seg=(k,vals,lab,fmt)=>`<div class="nx-opts"><b>${lab}</b><div class="seg2">${vals.map(v=>`<button type="button" data-nx="opt" data-k="${k}" data-v="${v}" aria-pressed="${o[k]===v}">${fmt(v)}</button>`).join("")}</div></div>`;
  return seg("lv",[0,1,2,3,4],"مستوى الصعوبة",v=>v?`المستوى ${n(v)}`:"يزيد تدريجيًا")+seg("T",[0,10,15,20,30,45],"وقت الحفظ للحرّاس",v=>v?`${n(v)} ثانية`:"حسب المستوى")+seg("rounds",[1,2,3],"عدد مرات السرقة لكل فريق",v=>n(v))+seg("mx",[2,3,4],"أقصى عدد للسرقة والاتهام",v=>n(v))+seg("first",[0,1],"مين يسرق أول؟",v=>esc(teamName(v)))},
 check(ctx){for(const t of [0,1])if(!ctx.team(t).length)return`${teamName(t)} يحتاج لاعب واحد على الأقل`;if(!TOYS().length)return"ما لقينا الأغراض";return""},
 init(ctx,o){const G={T:[10,15,20,30,45].includes(+o.T)?+o.T:0,lvSet:[1,2,3,4].includes(+o.lv)?+o.lv:0,rounds:Math.max(1,Math.min(3,+o.rounds||1)),first:+o.first?1:0,mx:[2,3,4].includes(+o.mx)?+o.mx:2,rn:0,auto:false};newRound(G);return G},
 view(G,who,ctx){
  const T=TT(G),th=G.thief,gd=1-th,now=ctx.now();
  const base={mx:G.mx,phase:phaseText(G),ph:G.ph,rn:G.rn,rounds:G.rounds,thief:th,guard:gd,turn:G.ph==="steal"?th:G.ph==="memo"||G.ph==="acc"?gd:undefined};
  const items=G.items.map(i=>({i,e:T[i][0],nm:T[i][1],z:T[i][2],p:G.pos[i]}));
  const moved=ex=>items.filter(x=>!ex.includes(x.i)).map(x=>({...x,p:(G.pos2&&G.pos2[x.i])||x.p}));
  const after=()=>moved(G.stolen);
  if(G.ph==="memo"&&G.tm)base.tm=G.tm.paused?{paused:true,left:G.tm.left}:{end:G.tm.end};
  /* reveal (public) */
  if(G.ph==="rev"||G.ph==="fin"||G.ph==="over"){const s=G.ph==="rev"?G.rv.i:REV.length-1;base.rev={i:s,at:G.rv.at,s:REV[s],items:items.map(x=>({...x,p2:(G.pos2&&G.pos2[x.i])||x.p})),pool:s>=3?G.accL.filter(i=>!G.items.includes(i)).map(i=>({i,e:T[i][0],nm:T[i][1],z:T[i][2]})):[],stolen:s>=1?G.stolen:null,cmp:s>=1&&G.kind?Object.fromEntries(G.stolen.map(i=>{const k=G.kind[i],b=G.items.filter(x=>G.kind[x]===k).length;return[i,[b,b-1]]})):null,acc:s>=3?G.accL:null,led:s>=5?G.led:null,auto:G.auto};base.last=G.rn>=G.rounds*2-1;if(G.ph==="over")base.final=true}
  const role=who.role==="host"?"host":who.role==="spec"?(who.side==="n"?"pub":who.side===th?"th":"gd"):who.side===th?"th":"gd";
  base.role=role;
  if(G.ph==="memo0"){if(role==="host")base.table=items;base.screen=role==="gd"?"ready":role==="th"?"eyes":role==="host"?"memo":"wait"}
  else if(G.ph==="memo"){if(role==="gd"||role==="host")base.table=items;base.screen=role==="gd"?"memo":role==="host"?"memo":role==="th"?"eyes":"wait"}
  else if(G.ph==="steal"){if(role==="th"||role==="host"){base.table=moved(G.sel);base.sel=G.sel.slice();base.bag=items.filter(x=>G.sel.includes(x.i))}base.screen=role==="th"?"steal":role==="host"?"steal":"waitSteal";if(role==="th"&&who.role==="player")base.can=true}
  else if(G.ph==="acc"){base.table=after();base.pool=G.pool.map(i=>({i,e:T[i][0],nm:T[i][1],z:T[i][2]}));
   if(role==="gd"||role==="host")base.acc=G.acc.slice();if(role==="th"||role==="host")base.mine=G.stolen.slice();
   base.screen=role==="gd"?"acc":role==="host"?"acc":"waitAcc";if(role==="gd"&&who.role==="player")base.can=true}
  if(who.role==="host"){
   base.status=[...ctx.team(th).map(p=>({pid:p.pid,sd:th,r:"حرامي",x:G.ph==="steal"?"يسرق…":G.stolen?"سرق ✓":G.ph==="memo"||G.ph==="memo0"?"مغمض عيونه":"—",ok:!!G.stolen,now:G.ph==="steal"})),
    ...ctx.team(gd).map(p=>({pid:p.pid,sd:gd,r:"حارس",x:G.ph==="memo"?"يحفظ الطاولة…":G.ph==="acc"?"يتهم…":G.accL?"اتهم ✓":G.ph==="steal"?"ما يطالع":"—",ok:!!G.accL,now:G.ph==="memo"||G.ph==="acc"}))];
   const sec=[];if(G.ph==="steal"&&G.sel.length)sec.push(`الحرامية محددين: <b>${G.sel.map(i=>esc(T[i][1])).join("، ")}</b>`);
   if(G.stolen)sec.push(`المسروق: <b>${G.stolen.length?G.stolen.map(i=>`${esc(T[i][1])} (${n(PTS[T[i][2]])})`).join("، "):"ولا شي"}</b>`);
   if(G.ph==="acc"&&G.acc.length)sec.push(`الحرّاس محددين: <b>${G.acc.map(i=>esc(T[i][1])).join("، ")}</b>`);
   if(G.accL)sec.push(`الاتهام: <b>${G.accL.length?G.accL.map(i=>esc(T[i][1])).join("، "):"ما اتهموا أحد"}</b>`);
   base.secret=sec.length?sec.map(s=>`<p>${s}</p>`).join(""):"";
   const nx=G.rv.i+1<REV.length?REV[G.rv.i+1]:null;
   base.ctl=G.ph==="memo0"?[{c:"memo",t:`▶ ابدأ الحفظ (${n(memoT(G))} ثانية · المستوى ${n(G.lv||1)})`}]
    :G.ph==="memo"?[{c:"plus",t:"+10 ثواني",ghost:true},{c:"endmemo",t:"⏭ أنهِ الحفظ وابدأ السرقة"}]
    :G.ph==="steal"?[{c:"forcesteal",t:"⏭ أنهِ السرقة باختيارهم الحالي",ghost:true}]
    :G.ph==="acc"?[{c:"forceacc",t:"⏭ أنهِ الاتهام باختيارهم الحالي",ghost:true}]
    :G.ph==="rev"?[{c:"next",t:nx?"▶ "+REV_T[nx]:"▶ إنهاء الكشف"},{c:"auto",t:G.auto?"⏸ أوقف التشغيل التلقائي":"⏩ تشغيل تلقائي",ghost:true}]
    :G.ph==="fin"?[{c:"nextr",t:base.last?"🏁 اعرض النتيجة النهائية":"⏭ الجولة التالية (تتبادل الأدوار)"}]:[]}
  return base},
 act(G,who,a,d,ctx){
  const t=who.side,T=TT(G);if(t!==0&&t!==1)return"المتفرج ما يقدر يلعب";
  if(G.ph==="steal"){if(t!==G.thief)return"مو دوركم: الحرامية بس يسرقون";
   if(a==="sel"){const i=+d;if(!G.items.includes(i))return"";if(G.sel.includes(i))G.sel=G.sel.filter(x=>x!==i);else{if(G.sel.length>=G.mx)return`تقدرون تسرقون ${n(G.mx)} أغراض بالكثير`;if(G.kind&&G.sel.some(x=>G.kind[x]===G.kind[i]))return"تقدرون تسرقون نسخة وحدة بس من كل نوع";G.sel.push(i)}return true}
   if(a==="mv"){const i=+(d&&d.i);if(!G.items.includes(i)||G.sel.includes(i))return"";const p=clampPos(d.x,d.y);G.pos2[i]={x:p.x,y:p.y,r:G.pos[i].r,s:G.pos[i].s};return true}
   if(a==="lock"){finishSteal(G,ctx);ctx.log(`${who.name} ثبّت السرقة (${n(G.stolen.length)} ${G.stolen.length===1?"غرض":"أغراض"})`,"act");return true}}
  if(G.ph==="acc"){if(t===G.thief)return"مو دوركم: الحرّاس بس يتهمون";
   if(a==="sel"){const i=+d;if(!G.pool.includes(i))return"";if(G.acc.includes(i))G.acc=G.acc.filter(x=>x!==i);else{if(G.acc.length>=G.mx)return`تقدرون تتهمون ${n(G.mx)} أغراض بالكثير`;G.acc.push(i)}return true}
   if(a==="lock"){G.accL=G.acc.slice();ctx.log(`${who.name} ثبّت الاتهام (${n(G.accL.length)})`,"act");G.ph="rev";G.rv={i:-1,at:0};return true}}
  return"مو وقت هذا الإجراء"},
 ctl(G,c,d,ctx){const now=ctx.now();
  if(c==="memo"&&G.ph==="memo0"){G.ph="memo";G.tm={end:now+memoT(G)*1000};return true}
  if(c==="plus"&&G.ph==="memo"&&G.tm){if(G.tm.paused)G.tm.left+=10000;else G.tm.end+=10000;return true}
  if(c==="endmemo"&&G.ph==="memo"){toSteal(G);return true}
  if(c==="forcesteal"&&G.ph==="steal"){finishSteal(G,ctx);ctx.log("الهوست أنهى السرقة","sys");return true}
  if(c==="forceacc"&&G.ph==="acc"){G.accL=G.acc.slice();G.ph="rev";G.rv={i:-1,at:0};ctx.log("الهوست أنهى الاتهام","sys");return true}
  if(c==="next")return advanceRev(G,ctx);
  if(c==="auto"){G.auto=!G.auto;return true}
  if(c==="nextr"&&G.ph==="fin"){if(G.rn>=G.rounds*2-1){G.ph="over";return true}G.rn++;newRound(G);return true}
  if(c==="redo"){(G.applied||[]).forEach(([t,p])=>ctx.add(t,-p,"إعادة الجولة: سحب مكافآتها"));newRound(G);ctx.log("الهوست أعاد الجولة","sys");return true}
  return""},
 onPause(G,p,ctx){if(!G.tm)return;const now=ctx.now();if(p&&!G.tm.paused){G.tm.left=Math.max(0,G.tm.end-now);G.tm.paused=true}else if(!p&&G.tm.paused){G.tm.end=now+G.tm.left;G.tm.paused=false}},
 tick(G,ctx){const now=ctx.now();
  if(G.ph==="memo"&&G.tm&&!G.tm.paused&&now>=G.tm.end){toSteal(G);ctx.log("خلص وقت الحفظ","sys");return true}
  if(G.ph==="rev"&&G.auto){const s=REV[G.rv.i];if(now-G.rv.at>(DUR[s]||2000)+700){advanceRev(G,ctx);if(G.ph==="fin")G.auto=false;return true}}
  return false},
 render(el,v,api){
  if(!v||!v.ph){el.innerHTML='<div class="act"><p class="muted">…</p></div>';return}
  const st=el._st||(el._st={});bind(el);st.api=api;st.v=v;
  if(v.rev){renderRev(el,v,api,st);return}
  const key=[v.rn,v.ph,v.screen].join(":");
  if(st.key!==key){st.key=key;el.innerHTML=shell(v,api);}
  paint(el,v,api)}
});
/* بعد السرقة: كل خيارات الاتهام موجودة على الطاولة (المسروق باقي منه نسخة على الأقل)،
   فما ينفع الاستبعاد بالنظر. الخيارات الغلط من أنواع ما تغيّر عددها. */
function finishSteal(G,ctx){G.stolen=G.sel.slice();G.sel=[];
 const left=G.items.filter(i=>!G.stolen.includes(i)),stK=new Set(G.stolen.map(i=>G.kind[i])),byK={};
 left.forEach(i=>{const k=G.kind[i];if(!stK.has(k))(byK[k]=byK[k]||[]).push(i)});
 const reps=shuffle(Object.values(byK).map(a=>a[Math.floor(Math.random()*a.length)])),nOpt=Math.min(6,Math.max(4,G.stolen.length+3));
 G.pool=shuffle([...G.stolen,...reps.slice(0,nOpt-G.stolen.length)]);
 /* تحقق قبل العرض: كل خيار نوعه موجود بعد السرقة */
 const leftK=new Set(left.map(i=>G.kind[i]));if(!G.pool.every(i=>leftK.has(G.kind[i])))G.pool=shuffle([...G.stolen.filter(i=>leftK.has(G.kind[i])),...reps.slice(0,3)]);
 /* إخفاء فراغ مكان المسروق: إزاحة خفيفة بالمستويين 1-2، وإعادة توزيع كاملة بالمستويين 3-4 */
 const L=LVL[(G.lv||1)-1];if(L.re){const np=layout(left,G);left.forEach(i=>{G.pos2[i]=np[i]})}
 else left.forEach(i=>{const p=G.pos2[i]||G.pos[i],c=clampPos(p.x+(Math.random()-.5)*7,p.y+(Math.random()-.5)*5);G.pos2[i]={...p,...c}});
 G.acc=[];G.ph="acc"}

/* ---------------- rendering ---------------- */
function tableHTML(items,o={}){const sorted=items.slice().sort((a,b)=>a.p.y-b.p.y);
 return`<div class="stage3"><div class="table">${'<div class="tt"></div><div class="edge"></div>'}${sorted.map((x,z)=>{const cls=["toy2",x.z];if(o.click)cls.push("pick","drag");if(o.sel&&o.sel.includes(x.i))cls.push("sel");if(o.ghost&&o.ghost.includes(x.i))cls.push("ghost");if(o.hot&&o.hot.includes(x.i))cls.push("hot");
  const d=(.78+.22*x.p.y/100)*(x.p.s||1);return`<span class="${cls.join(" ")}" data-t="${x.i}" ${o.click?`role="button" tabindex="0" aria-pressed="${!!(o.sel&&o.sel.includes(x.i))}"`:'role="img"'} aria-label="${esc(x.nm)}" style="left:${x.p.x}%;top:${x.p.y}%;transform:rotate(${x.p.r}deg) scale(${d});z-index:${z+1}">${x.e}${o.tags===false?"":`<b class="tag ${x.z}" style="transform:rotate(${-x.p.r+8}deg)">${n(PTS[x.z])}</b>`}</span>`}).join("")}${o.marks?sorted.filter(x=>o.marks[x.i]).map(x=>`<i class="thx-mk ${o.marks[x.i]} ${x.z}" style="left:${x.p.x}%;top:${x.p.y}%"></i>`).join(""):""}</div></div>`}
function hud(t,extra){return`<div class="roomhud"><b>${t}</b>${extra||'<div class="sizes"><span>كبير 50</span><span>وسط 25</span><span>صغير 7</span></div>'}</div>`}
function eyes(v,api,txt,sub){return`<div class="room thx-cover"><div class="thx-eyes" aria-hidden="true">🙈</div><h3>${txt}</h3><p class="muted">${sub||""}</p></div>`}
function head(v,api){const me=api.role==="player"?(api.side===v.thief?`أنتم <b style="color:${TC[v.thief]}">الحرامية</b> 🦹`:`أنتم <b style="color:${TC[v.guard]}">الحرّاس</b> 👮`):`الحرامية: <b style="color:${TC[v.thief]}">${esc(api.teamName(v.thief))}</b> · الحرّاس: <b style="color:${TC[v.guard]}">${esc(api.teamName(v.guard))}</b>`;
 return`<div class="thx-head"><span class="k">الجولة ${n(v.rn+1)} من ${n(v.rounds*2)}</span><span class="thx-role">${me}</span></div>`}
function shell(v,api){const sc=v.screen,gN=esc(api.teamName(v.guard)),tN=esc(api.teamName(v.thief));let body="";
 if(sc==="ready")body=`<div class="room thx-cover"><div class="thx-eyes">👀</div><h3>استعدوا يا حرّاس ${gN}!</h3><p class="muted">أول ما يبدأ الهوست، بتطلع لكم الطاولة. احفظوا كل غرض ومكانه.</p></div>`;
 else if(sc==="eyes")body=eyes(v,api,`غمّضوا عيونكم يا حرامية ${tN}`,"الحرّاس يحفظون الطاولة الحين. ما تقدرون تشوفونها.");
 else if(sc==="wait")body=eyes(v,api,"الحرّاس يحفظون الطاولة…","الطاولة مخفية في هذا العرض");
 else if(sc==="memo")body=`<div class="room">${hud(api.role==="host"?(v.ph==="memo0"?"الطاولة الأصلية (تشوفها أنت بس)":"الحرّاس يحفظون الطاولة"):"احفظوا الطاولة!",'<span class="timer2 thx-clock"></span>')}<div class="thx-tbl"></div>${api.role==="player"&&v.ph==="memo"?'<div class="thx-blink" aria-hidden="true"><i class="up"></i><i class="dn"></i></div>':""}</div>`;
 else if(sc==="steal")body=`<div class="room">${hud(api.role==="player"?"اسرقوا بهدوء…":"الحرامية يسرقون")}<div class="thx-tbl"></div></div><div class="act"><p class="muted" style="margin:0">${v.can?`اضغطوا على الغرض عشان تسرقونه (لين ${n(v.mx)})، واسحبوا الأغراض عشان تغطّون مكانه. اضغطوا على غرض في الشنطة عشان ترجعونه. أي واحد في فريقكم يقدر يسرق ويثبّت.`:"اختيارات الحرامية تظهر هنا للهوست فقط"}</p><div class="bag thx-bag"></div>${v.can?`<button class="btn" type="button" data-thx="lock"></button>`:""}</div>`;
 else if(sc==="waitSteal")body=eyes(v,api,api.role==="player"?`لا تطالعون يا حرّاس ${gN}!`:"الحرامية يسرقون الحين…",`حرامية ${tN} يختارون من أجهزتهم بالسر`);
 else if(sc==="acc")body=`<div class="room">${hud(api.role==="player"?"وش انسرق؟":"الحرّاس يتهمون")}<div class="thx-tbl"></div></div><div class="act"><h3>${v.can?`اتهموا لين ${n(v.mx)} أغراض`:"الحرّاس يختارون اتهاماتهم"}</h3><div class="agrid thx-pool"></div>${v.can?`<div class="row"><button class="btn" type="button" data-thx="lock"></button></div>`:""}</div>`;
 else if(sc==="waitAcc")body=`<div class="room">${hud("الطاولة بعد السرقة")}<div class="thx-tbl"></div></div><div class="act"><h3>حرّاس ${gN} يتهمون الحين…</h3>${v.mine?`<p class="muted">سرقتوا: <b class="thx-mine"></b></p>`:""}</div>`;
 return`<div class="thx">${head(v,api)}${body}</div>`}
/* رمش الحرّاس: العين تغمض وتفتح كل ثانيتين تقريبًا، فما يقدرون يحدّقون بالطاولة طول الوقت */
function blink(el,on){const b=el.querySelector(".thx-blink");if(!on||!b){clearTimeout(el._bk);el._bk=0;return}if(el._bk)return;
 const loop=()=>{if(!b.isConnected){el._bk=0;return}const shut=320+Math.random()*260;b.classList.add("shut");setTimeout(()=>{if(b.isConnected)b.classList.remove("shut")},shut);el._bk=setTimeout(loop,shut+1500+Math.random()*1600)};
 el._bk=setTimeout(loop,1400+Math.random()*900)}
function paint(el,v,api){const sc=v.screen;const tb=el.querySelector(".thx-tbl");blink(el,sc==="memo"&&api.role==="player"&&v.ph==="memo");
 if(tb&&el._drag)el._miss=1;else if(tb){const o=sc==="steal"?{click:!!v.can,sel:v.sel||[]}:sc==="acc"?{hot:[]}:{};const h=tableHTML(v.table||[],o);if(tb._h!==h){tb._h=h;tb.innerHTML=h}}
 const ck=el.querySelector(".thx-clock");clearInterval(el._ti);if(ck&&v.tm){if(v.tm.paused){ck.textContent=`⏸ ${n(Math.ceil(v.tm.left/1000))}`}else{let last=-1;const upd=()=>{if(!ck.isConnected){clearInterval(el._ti);return}const s=Math.max(0,Math.ceil((v.tm.end-api.now())/1000));ck.textContent=n(s);ck.classList.toggle("low",s<=5);if(s!==last&&s<=5&&s>0&&api.sfx.tick)api.sfx.tick();last=s};upd();el._ti=setInterval(upd,250)}}
 const bag=el.querySelector(".thx-bag");if(bag){const s=v.bag||[];
  bag.innerHTML=`<b>الشنطة 👜</b>${s.length?s.map(x=>v.can?`<button type="button" data-sel="${x.i}" aria-label="رجّع ${esc(x.nm)}"><i>${x.e}</i>${esc(x.nm)} · ${n(PTS[x.z])}<small>↩ رجّعه</small></button>`:`<span class="thx-it"><i>${x.e}</i>${esc(x.nm)} · ${n(PTS[x.z])}</span>`).join(""):'<span class="muted">فاضية</span>'}`}
 const pool=el.querySelector(".thx-pool");if(pool){pool.innerHTML=(v.pool||[]).map(x=>`<button type="button" class="ag" data-sel="${x.i}" aria-pressed="${(v.acc||[]).includes(x.i)}"${v.can?"":" disabled"}><i>${x.e}</i>${esc(x.nm)}<small>${SZN[x.z]} · ${n(PTS[x.z])}</small></button>`).join("")}
 const lk=el.querySelector('[data-thx="lock"]');if(lk){const k=sc==="steal"?(v.sel||[]).length:(v.acc||[]).length;lk.textContent=sc==="steal"?(k?`🔒 ثبّتوا السرقة (${n(k)})`:"🔒 اطلعوا بدون ما تسرقون"):(k?`🔒 ثبّتوا الاتهام (${n(k)})`:"🔒 ما سرقوا شي")}
 const mine=el.querySelector(".thx-mine");if(mine&&v.mine){const P=new Map((v.pool||[]).map(x=>[x.i,x]));mine.textContent=v.mine.length?v.mine.map(i=>(P.get(i)||{}).nm||"").join("، "):"ولا شي"}}
function bind(el){if(el._thxB)return;el._thxB=1;let D=null;
 const live=()=>{const st=el._st;return st&&st.v&&st.v.can?st:null};
 const pick=(st,i,b)=>{const api=st.api;api.sfx.click&&api.sfx.click();api.send("sel",i);if(b){b.classList.add("thx-gone")}};
 el.addEventListener("click",e=>{const st=live();if(!st)return;const api=st.api;
  const b=e.target.closest("button[data-sel]");if(b){const i=+b.dataset.sel;api.sfx.click&&api.sfx.click();api.send("sel",i);if(b.hasAttribute("aria-pressed"))b.setAttribute("aria-pressed",b.getAttribute("aria-pressed")!=="true");else b.classList.add("thx-gone");return}
  if(e.target.closest('[data-thx="lock"]')){if(!confirmLike(el))return;api.sfx.lockIn&&api.sfx.lockIn();api.send("lock",1);e.target.closest("button").disabled=true}});
 el.addEventListener("keydown",e=>{const t=e.target.closest&&e.target.closest(".toy2.pick");if(t&&(e.key==="Enter"||e.key===" ")){e.preventDefault();const st=live();if(st)pick(st,+t.dataset.t,t)}});
 el.addEventListener("pointerdown",e=>{const t=e.target.closest(".toy2.drag");const st=live();if(!t||!st||st.v.screen!=="steal")return;const tb=t.closest(".table").getBoundingClientRect();D={t,i:+t.dataset.t,sx:e.clientX,sy:e.clientY,tb,moved:false,r:parseFloat((t.style.transform.match(/rotate\((-?[\d.]+)deg/)||[0,0])[1])};try{t.setPointerCapture(e.pointerId)}catch(_){}e.preventDefault()});
 el.addEventListener("pointermove",e=>{if(!D)return;const dx=e.clientX-D.sx,dy=e.clientY-D.sy;if(!D.moved&&Math.hypot(dx,dy)<7)return;if(!D.moved){D.moved=true;el._drag=1;D.t.classList.add("lift")}
  const x=(e.clientX-D.tb.left)/D.tb.width*100,y=(e.clientY-D.tb.top)/D.tb.height*100;const p=clampLocal(x,y);D.p=p;D.t.style.left=p.x+"%";D.t.style.top=p.y+"%";D.t.style.transform=`rotate(${D.r}deg) scale(${.78+.22*p.y/100})`});
 const up=()=>{if(!D)return;const d=D;D=null;const was=el._drag;el._drag=0;const st=live();if(!st)return;if(!d.moved){pick(st,d.i,d.t);return}d.t.classList.remove("lift");if(d.p){st.api.send("mv",{i:d.i,x:d.p.x,y:d.p.y});st.api.sfx.pop&&st.api.sfx.pop(1)}if(was&&el._miss){el._miss=0;const tb=el.querySelector(".thx-tbl");if(tb)tb._h=""}};
 el.addEventListener("pointerup",up);el.addEventListener("pointercancel",up)}
function clampLocal(x,y){y=Math.max(12,Math.min(96,y));const inset=9*(1-y/100)+2;x=Math.max(inset+2,Math.min(100-inset-2,x));return{x:+x.toFixed(1),y:+y.toFixed(1)}}
function confirmLike(el){const b=el.querySelector('[data-thx="lock"]');if(!b)return true;if(b.dataset.armed==="1")return true;b.dataset.armed="1";const o=b.textContent;b.textContent="اضغط مرة ثانية للتأكيد ✓";b.classList.add("arm");setTimeout(()=>{if(b.isConnected&&!b.disabled){b.dataset.armed="";b.textContent=o;b.classList.remove("arm")}},3000);return false}
/* ---------------- cinematic reveal ---------------- */
function renderRev(el,v,api,st){const R=v.rev;
 if(v.final){if(st.key!=="over"){st.key="over";el.innerHTML=`<div class="thx"><div class="act thx-end"><h3>انتهت اللعبة!</h3><p class="muted">الأرصدة في لوحة المتنافسين. الهوست يعتمدها وينتقل للعبة الجاية.</p></div></div>`;api.sfx.win&&api.sfx.win();window.confetti&&confetti()}return}
 const key=`rev:${v.rn}`;
 if(st.key!==key){st.key=key;st.done=-1;el.innerHTML=`<div class="thx thx-rev">${head(v,api)}<div class="room">${hud("الكشف",'<span class="thx-step"></span>')}<div class="thx-tbl"></div></div><div class="act"><div class="thx-strip"><div class="thx-s1"></div><div class="thx-s3"></div></div><div class="ledger thx-led"></div><h3 class="thx-sum"></h3></div></div>`}
 if(R.i<0){const sp=el.querySelector(".thx-step");if(sp)sp.textContent="جاهز";const tb=el.querySelector(".thx-tbl");if(tb&&!tb.firstChild)tb.innerHTML=`<div class="room thx-cover"><div class="thx-eyes">🎬</div><h3>الاتهام ثبت! الكشف على وشك يبدأ…</h3></div>`;return}
 if(R.i<=st.done)return;const fresh=api.now()-R.at<3000;
 for(let s=st.done+1;s<=R.i;s++)revStep(el,v,api,s,fresh&&s===R.i);st.done=R.i}
async function revStep(el,v,api,s,anim){const R=v.rev,S=api.sfx||{},st=el._st;const tb=el.querySelector(".thx-tbl"),step=el.querySelector(".thx-step");if(!tb)return;
 const stale=()=>!el.isConnected||st.done>s||st.key!==`rev:${v.rn}`;
 const lab=["الطاولة الأصلية","المسروقات","بعد السرقة","الاتهامات","الصح والغلط","المكافآت"][s];step.textContent=lab;
 const stolen=R.stolen||[],acc=R.acc||[],marks={},it=i=>itemOf(R,i),I2=R.items.map(x=>({...x,p:x.p2||x.p}));
 const chip=(i,cls)=>{const x=it(i),c=R.cmp&&R.cmp[i];return`<span class="thx-it ${cls}" data-i="${i}"><i>${x.e}</i>${esc(x.nm)} · ${n(PTS[x.z]||0)}${c&&cls.indexOf("st")===0?` <small class="thx-cmp">كان ${n(c[0])} · صار ${n(c[1])}</small>`:""}</span>`};
 if(s===0){tb.innerHTML=tableHTML(R.items);if(anim){tb.classList.remove("in");void tb.offsetWidth;tb.classList.add("in");S.open&&S.open()}return}
 if(s===1){tb.innerHTML=tableHTML(R.items,{hot:stolen});if(anim){S.roll&&S.roll(.8);await sleep(900);if(stale())return}
  el.querySelector(".thx-s1").innerHTML=stolen.length?`<b>انسرق:</b>${stolen.map(i=>chip(i,"st"+(anim?" sus1":""))).join("")}`:`<b class="thx-none${anim?" sus1":""}">ما سرقوا ولا شي! 😇</b>`;
  if(anim)stolen.length?S.hit&&S.hit():S.ok&&S.ok();return}
 if(s===2){if(anim){tb.querySelectorAll(".toy2.hot").forEach(e=>e.classList.add("lift2"));await sleep(700);if(stale())return}tb.innerHTML=tableHTML(I2,{ghost:stolen});if(anim)S.close&&S.close();return}
 if(s===3){acc.forEach(i=>marks[i]="tg");tb.innerHTML=tableHTML(I2,{ghost:stolen,marks});
  el.querySelector(".thx-s3").innerHTML=`<div class="thx-acc${anim?" sus1":""}"><b>الحرّاس اتهموا:</b>${acc.length?acc.map(i=>chip(i,"ac")).join(""):'<span class="muted">ولا شي</span>'}</div>`;if(anim)S.pop&&S.pop(2);return}
 if(s===4){acc.forEach(i=>marks[i]=stolen.includes(i)?"ok":"bad");stolen.filter(i=>!acc.includes(i)).forEach(i=>marks[i]="esc");tb.innerHTML=tableHTML(I2,{ghost:stolen,marks});
  el.querySelectorAll(".thx-s3 .thx-it").forEach(e=>{if(e.classList.contains("ok")||e.classList.contains("bad"))return;const ok=stolen.includes(+e.dataset.i);e.classList.add(ok?"ok":"bad");e.insertAdjacentHTML("beforeend",ok?" ✓":" ✗")});
  const esc2=stolen.filter(i=>!acc.includes(i));if(esc2.length)el.querySelector(".thx-s3").insertAdjacentHTML("beforeend",`<div class="thx-acc"><b>هربوا فيها:</b>${esc2.map(i=>chip(i,"st")).join("")}</div>`);
  if(anim){const good=acc.filter(i=>stolen.includes(i)).length;good?S.ok&&S.ok():acc.length?S.no&&S.no():S.pop&&S.pop()}return}
 if(s===5){const led=R.led||[],L=el.querySelector(".thx-led"),sum=el.querySelector(".thx-sum");L.innerHTML="";sum.innerHTML="";
  for(const l of led){if(anim){await sleep(520);if(!el.isConnected||st.key!==`rev:${v.rn}`)return}L.insertAdjacentHTML("beforeend",`<div class="${anim?"sus1":""}" style="border-inline-start:5px solid ${TC[l.t]}"><span>${esc(l.x)}</span><span class="${l.p>0?"p":"m"}">${l.p>0?"+":"−"}${M$(l.p)}</span></div>`);if(anim)l.p>0?S.coin&&S.coin():S.no&&S.no()}
  if(!led.length)L.innerHTML=`<div><span>ما أحد كسب شي هالجولة</span><span>${M$(0)}</span></div>`;
  const tot=[0,1].map(t=>led.filter(l=>l.t===t).reduce((a,b)=>a+b.p,0));sum.innerHTML=[1,0].map(t=>`<span style="color:${TC[t]}">${esc(api.teamName(t))} <b>${tot[t]>=0?"+":"−"}${M$(tot[t])}</b></span>`).join(" · ");if(anim&&led.length)S.win&&S.win()}}
function itemOf(R,i){return R.items.find(y=>y.i===i)||(R.pool||[]).find(y=>y.i===i)||{e:"❔",nm:"غرض",z:"S"}}
})();
