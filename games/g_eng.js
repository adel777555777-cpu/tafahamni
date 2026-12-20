/* =====================================================================
   لعبة: المهندسون 🏗️
   تحدي هندسي سريع (5 مهمات إدراك ودقة، مستوحاة من أسلوب الاختبارات القصيرة):
   - قرعة مرئية متزامنة تختار لاعب واحد من كل فريق (عشوائية من جهاز الهوست).
   - اللاعبين المختارين يلعبون في نفس اللحظة نفس التحدي بنفس الشروط، كل واحد بنسخته.
   - بقية كل فريق يشاهدون شاشة لاعبهم مباشرة (حالة اللعب تنتقل من الهوست)،
     وما يشوفون شاشة الفريق الثاني. التحكم للاعب المختار بس، ويتحقق منه الهوست.
   - النقاط تنحسب في جهاز الهوست، والفائز يتحدد بعد ما يخلص الاثنين.
   ===================================================================== */
(function(){
"use strict";
const N=window.NET,X=window.TFH;if(!N||!X)return;
const {esc,n,TC,teamName}=N;
const W=400,H=300,FLASH=3500,GAP=1800;
const EV=[
 {k:"ang",ic:"📐",t:"الزاوية",lim:25000},
 {k:"cnt",ic:"🔩",t:"عدّ البراغي",lim:22000},
 {k:"cut",ic:"🪚",t:"قصّ اللوح",lim:28000},
 {k:"ctr",ic:"🧭",t:"مركز الدائرة",lim:25000},
 {k:"len",ic:"📏",t:"نفس الطول",lim:25000}];
const MAXP=200*EV.length;
const rnd=(a,b)=>a+Math.random()*(b-a),ri=(a,b)=>Math.floor(rnd(a,b+1)),r1=x=>Math.round(x*10)/10,cl=(x,a,b)=>Math.max(a,Math.min(b,x));
const cr=k=>{const a=new Uint32Array(1);crypto.getRandomValues(a);return a[0]%k};

/* ---------------------------------------------------------- geometry */
const CX0=50,CX1=350,SEG=60;
function edgeAt(arr,x){const s=cl((x-CX0)/SEG,0,arr.length-1);const i=Math.min(arr.length-2,Math.floor(s));return arr[i]+(arr[i+1]-arr[i])*(s-i)}
function areaTo(c,x){x=cl(x,CX0,CX1);let a=0;for(let u=CX0;u<x;u+=.5){const w=Math.min(.5,x-u),m=u+w/2;a+=(edgeAt(c.bot,m)-edgeAt(c.top,m))*w}return a}
function genCut(){for(let k=0;k<200;k++){const c={top:Array.from({length:6},()=>ri(38,135)),bot:Array.from({length:6},()=>ri(165,262))};c.total=areaTo(c,CX1);let lo=CX0,hi=CX1;for(let i=0;i<40;i++){const m=(lo+hi)/2;if(areaTo(c,m)<c.total/2)lo=m;else hi=m}c.xh=r1(lo);if(Math.abs(c.xh-200)>=20)return c}return null}
function genCtr(){for(let k=0;k<500;k++){const r=ri(70,112),cx=ri(90,310),cy=ri(80,220),span=ri(130,190),a0=rnd(0,360),pts=[];let ok=true;
  for(let i=0;i<=24;i++){const a=(a0+span*i/24)*Math.PI/180,x=cx+r*Math.cos(a),y=cy-r*Math.sin(a);if(x<12||x>W-12||y<12||y>H-12){ok=false;break}pts.push([r1(x),r1(y)])}
  if(ok)return{cx,cy,r,pts}}return null}
function genCnt(){const want=ri(11,22);for(let k=0;k<40;k++){const pts=[];let tries=0;while(pts.length<want&&tries<4000){tries++;const x=ri(28,W-28),y=ri(28,H-28);if(pts.every(([a,b])=>(a-x)**2+(b-y)**2>=34*34))pts.push([x,y])}if(pts.length===want)return{N:want,pts}}return null}
function genAng(){let T;do T=ri(15,165);while(T>=86&&T<=94);return{T}}
function gen(){return{ang:genAng(),cnt:genCnt(),cut:genCut(),ctr:genCtr(),len:{L:ri(90,230)}}}
/* the value a player can send for each task, clamped to what the board allows */
function norm(k,v){
 if(k==="ctr"){if(!Array.isArray(v)||v.length!==2)return null;const x=+v[0],y=+v[1];if(!isFinite(x)||!isFinite(y))return null;return[r1(cl(x,0,W)),r1(cl(y,0,H))]}
 const x=+v;if(v==null||v===""||!isFinite(x))return null;
 if(k==="ang")return r1(cl(x,0,180));if(k==="cnt")return Math.round(cl(x,0,99));if(k==="cut")return r1(cl(x,CX0,CX1));if(k==="len")return r1(cl(x,0,268));return null}
function score(G,k,v){const c=G.ch[k];if(v==null)return{sc:0,txt:"خلص الوقت بدون إجابة"};let e,sc,txt;
 if(k==="ang"){e=Math.abs(v-c.T);sc=200*Math.max(0,1-e/20);txt=`رسم ${n(Math.round(v))} درجة · المطلوب ${n(c.T)}`}
 else if(k==="cnt"){e=Math.abs(v-c.N);sc=Math.max(0,200-40*e);txt=`قال ${n(v)} · العدد الصح ${n(c.N)}`}
 else if(k==="cut"){const f=areaTo(c,v)/c.total;e=Math.abs(f-.5)*100;sc=200*Math.max(0,1-e/10);const a=Math.round(f*100);txt=`القسمة ${n(a)}٪ و${n(100-a)}٪`}
 else if(k==="ctr"){const d=Math.hypot(v[0]-c.cx,v[1]-c.cy)/c.r;e=d*100;sc=200*Math.max(0,1-d/.3);txt=`بعيد عن المركز ${n(Math.round(e))}٪ من نصف القطر`}
 else{e=Math.abs(v-c.L)/c.L*100;sc=200*Math.max(0,1-e/15);txt=`الطول ${n(Math.round(v/c.L*100))}٪ من المطلوب`}
 return{sc:Math.round(sc),txt}}

/* ---------------------------------------------------------- server state */
function newRound(G){G.ph="lobby";G.rid=N.rid(6);G.pick=[null,null];G.draw=null;G.t=null;G.ch=null;G.p=null;G.res=null;G.applied=null;G.abort=null;G.pz=0}
function submit(G,t,v,ctx){const P=G.p[t];if(!P||P.done)return;const e=EV[P.ev];const r=score(G,e.k,v);P.res.push({k:e.k,v,sc:r.sc,txt:r.txt});P.ev++;P.cur=null;P.fl=0;
 if(P.ev>=EV.length){P.done=true;ctx.log(`${ctx.pname(G.pick[t])} خلص تحدي المهندسون (${teamName(t)})`,"act")}else{P.evAt=ctx.now()+GAP;P.dl=P.evAt+EV[P.ev].lim}}
function finish(G,ctx){const tot=G.p.map(P=>P.res.reduce((a,r)=>a+r.sc,0));const w=tot[0]===tot[1]?-1:tot[0]>tot[1]?0:1;
 G.res={tot,w,sides:[0,1].map(t=>({nm:ctx.pname(G.pick[t]),res:G.p[t].res.map(r=>({k:r.k,sc:r.sc,txt:r.txt}))}))};
 /* نظام النقاط المعتمد: الجولات تحدد الفائز فقط، ونقاط البطولة (30) تنحسب مرة وحدة في النهاية */
 G.hist.push({rid:G.rid,rn:G.rn,nm:G.res.sides.map(s=>s.nm),tot,w});[0,1].forEach(t=>G.used[t].push(G.pick[t]));G.ph="res"}
function finalEng(G,ctx){const wins=[0,1].map(t=>G.hist.filter(h=>h.w===t).length),sum=[0,1].map(t=>G.hist.reduce((a,h)=>a+(+h.tot[t]||0),0));
 const w=wins[0]!==wins[1]?(wins[0]>wins[1]?0:1):sum[0]!==sum[1]?(sum[0]>sum[1]?0:1):-1;G.fw={w,wins,sum};
 if(w>=0&&ctx.add(w,30,`فاز بالمهندسون (${n(wins[w])} مقابل ${n(wins[1-w])} جولات)`,`eng:${G.fk}:fin`))G.finA=[w,30]}
function halt(G,t,why,ctx){G.ph="halt";G.abort={t,why};ctx.log(`توقفت جولة المهندسون: ${why}`,"sys")}
function shiftAll(G,d){if(G.draw)G.draw.at+=d;if(G.t)for(const k in G.t)G.t[k]+=d;if(G.p)G.p.forEach(P=>{if(P&&!P.done){P.evAt+=d;P.dl+=d;if(P.offAt)P.offAt+=d}})}
function sideB(G,t,ctx){const P=G.p&&G.p[t];if(!P)return null;
 const b={t,pid:G.pick[t],nm:ctx.pname(G.pick[t]),ev:P.ev,evAt:P.evAt,dl:P.dl,done:P.done,off:!!P.offAt,offAt:P.offAt||0,cur:P.cur,res:P.res.map(r=>({k:r.k,sc:r.sc})),tot:P.res.reduce((a,r)=>a+r.sc,0)};
 if(!P.done){const k=EV[P.ev].k,c=G.ch[k];b.ch=k==="ang"?{T:c.T}:k==="cnt"?(P.fl?{}:{pts:c.pts}):k==="cut"?{top:c.top,bot:c.bot}:k==="ctr"?{pts:c.pts}:{L:c.L}}
 return b}
function phaseText(G){const r=`الجولة ${n(G.rn+1)} من ${n(G.R)}`;return{lobby:`${r} · القرعة`,intro:`${r} · القرعة والاستعداد`,play:`${r} · التحدي شغّال`,res:`${r} · النتيجة`,halt:`${r} · متوقفة`,over:"انتهت اللعبة"}[G.ph]||r}

N.reg({
 id:"eng",title:"المهندسون",skin:"gx-eng",
 how:"تحدي هندسي سريع من 5 مهمات (زاوية، عدّ براغي، قصّ لوح، مركز دائرة، نفس الطول). <b>القرعة</b> تختار لاعب واحد من كل فريق قدام الكل، والاثنين يلعبون <b>في نفس اللحظة</b> نفس التحدي. بقية كل فريق يشاهدون شاشة لاعبهم مباشرة. الأعلى نقاط (من 1000) يفوز بالجولة، والفريق اللي يفوز بأكثر الجولات ياخذ <b>30</b> نقطة (الخاسر صفر).",
 defaults:()=>({n:3}),
 setupHTML(o){const seg=(k,vals,lab,fmt)=>`<div class="nx-opts"><b>${lab}</b><div class="seg2">${vals.map(v=>`<button type="button" data-nx="opt" data-k="${k}" data-v="${v}" aria-pressed="${String(o[k])===String(v)}">${fmt(v)}</button>`).join("")}</div></div>`;
  return seg("n",[1,3,5],"عدد الجولات",v=>v===1?"جولة وحدة":`${n(v)} جولات`)+`<p class="muted nx-small">الفريق اللي يفوز بأكثر الجولات ياخذ <b>30</b> نقطة، والخاسر صفر.</p>`+`<p class="muted nx-small">كل جولة فيها قرعة جديدة، واللي لعب ما يتكرر لين يلعب كل أعضاء فريقه.</p>`},
 check(ctx){for(const t of [0,1])if(!ctx.team(t).some(p=>p.on))return`${teamName(t)} يحتاج لاعب واحد متصل على الأقل`;return""},
 init(ctx,o){const G={R:[1,3,5].includes(+o.n)?+o.n:3,P:30,fk:N.rid(6),rn:0,hist:[],used:[[],[]]};newRound(G);return G},
 view(G,who,ctx){
  const host=who.role==="host",pub=who.role==="spec"&&who.side==="n";
  const t=who.role==="player"||(who.role==="spec"&&!pub)?who.side:null;
  const v={ph:G.ph,rn:G.rn,R:G.R,P:G.P,rid:G.rid,role:host?"host":pub?"pub":who.role,phase:phaseText(G),hist:G.hist};
  if(t===0||t===1)v.me={t,ctrl:who.role==="player"&&G.pick[t]===who.pid,spec:who.role==="spec"};
  if(G.ph==="lobby"||host)v.ros=[0,1].map(s=>ctx.team(s).map(p=>({pid:p.pid,nm:p.name,on:p.on})));
  if(G.pick[0])v.pk=G.pick.map(p=>({pid:p,nm:ctx.pname(p)}));
  if(G.ph==="intro"){v.draw=G.draw;v.tm=G.t}
  if(G.ph==="play"){if(host)v.bs=[0,1].map(s=>sideB(G,s,ctx));else if(t===0||t===1){v.b=sideB(G,t,ctx);v.oth={done:!!G.p[1-t].done}}else v.prog=[0,1].map(s=>({ev:G.p[s].ev,done:G.p[s].done,off:!!G.p[s].offAt}))}
  if(G.ph==="res"||G.ph==="over")v.res=G.res;
  if(G.ph==="halt")v.abort=G.abort;
  if(host){
   v.status=G.pick[0]?[0,1].map(s=>{const P=G.p&&G.p[s];return{pid:G.pick[s],sd:s,r:"🎮 المتحكم",x:G.ph==="play"&&P?(P.done?`خلص · ${n(P.res.reduce((a,r)=>a+r.sc,0))}`:P.offAt?"منقطع ⏸ (وقته موقوف)":`المهمة ${n(P.ev+1)} من ${n(EV.length)}`):G.ph==="res"?n(G.res.tot[s]):"—",ok:!!(P&&P.done),now:G.ph==="play"&&!!P&&!P.done}}):[];
   if(G.ch&&(G.ph==="play"||G.ph==="intro"))v.secret=`<p>الزاوية المطلوبة <b>${n(G.ch.ang.T)}°</b> · عدد البراغي <b>${n(G.ch.cnt.N)}</b> · نقاط الفوز بالجولة <b>${n(G.P)}</b></p>`;
   const last=G.rn>=G.R-1;
   v.ctl=G.ph==="lobby"?[{c:"draw",t:"🎲 ابدأ القرعة"}]:G.ph==="res"?[{c:"next",t:last?"🏁 اعرض النتيجة النهائية":"⏭ الجولة التالية (قرعة جديدة)"}]:G.ph==="halt"?[{c:"redo",t:"↺ أعد الجولة بقرعة جديدة"}]:[]}
  return v},
 act(G,who,a,d,ctx){const t=who.side;if(t!==0&&t!==1)return"المتفرج يشاهد بس";
  if(G.ph!=="play")return false;
  if(G.pick[t]!==who.pid)return`اللي يتحكم بشاشة فريقك هو ${ctx.pname(G.pick[t])}، أنت تشاهد بس 👀`;
  const P=G.p[t];if(P.done)return"خلصت التحدي ✓ بانتظار الفريق الثاني";
  if(!d||d.e!==P.ev)return false;
  const e=EV[P.ev],now=ctx.now();
  if(!P.offAt&&now>P.dl+400)return false;if(now<P.evAt-150)return false;
  if(e.k==="cnt"&&now<P.evAt+FLASH-150)return false;
  const v=norm(e.k,d.v);if(v==null)return false;
  if(a==="mv"){P.cur=v;return true}
  if(a==="ok"){P.cur=v;submit(G,t,v,ctx);if(G.p.every(x=>x.done))finish(G,ctx);return true}
  return false},
 ctl(G,c,d,ctx){const now=ctx.now();
  if(c==="draw"&&G.ph==="lobby"){
   const el=[0,1].map(s=>ctx.team(s).filter(p=>p.on));
   for(const s of [0,1])if(!el[s].length)return`${teamName(s)} ما فيه أحد متصل`;
   const names=el.map(l=>l.map(p=>({pid:p.pid,nm:p.name})));
   const idx=[0,1].map(s=>{const l=names[s];let cand=l.map((p,i)=>i).filter(i=>!G.used[s].includes(l[i].pid));if(!cand.length){G.used[s]=[];cand=l.map((p,i)=>i)}return cand[cr(cand.length)]});
   const S=[0,1].map(s=>{const L=names[s].length;return(L===1?1:Math.max(2,Math.ceil(16/L)))*L+idx[s]});
   const at=now+900,D=[4200,5400];
   G.draw={at,d:D,names,idx,S};G.pick=[0,1].map(s=>names[s][idx[s]].pid);G.ch=gen();
   G.t={dEnd:at+D[1]+1300};G.t.vsEnd=G.t.dEnd+3200;G.t.t0=G.t.vsEnd+3300;G.ph="intro";
   ctx.log(`قرعة المهندسون: ${names[0][idx[0]].nm} ضد ${names[1][idx[1]].nm}`,"sys");return true}
  if(c==="next"&&G.ph==="res"){if(G.rn>=G.R-1){G.ph="over";finalEng(G,ctx);return true}G.rn++;newRound(G);return true}
  if(c==="redo"){if(G.finA){ctx.add(G.finA[0],-G.finA[1],"إعادة الجولة: سحب نقاط الفوز");delete N.H.sv.keys[`eng:${G.fk}:fin`];G.finA=null;G.fw=null}if(G.applied||G.hist.some(h=>h.rid===G.rid)){if(G.applied)ctx.add(G.applied[0],-G.applied[1],"إعادة الجولة: سحب نقاطها");G.hist=G.hist.filter(h=>h.rid!==G.rid);G.used.forEach((u,t)=>{const i=u.lastIndexOf(G.pick[t]);if(i>=0)u.splice(i,1)})}
   if(G.ph==="over")G.rn=G.R-1;newRound(G);ctx.log("الهوست أعاد جولة المهندسون","sys");return true}
  return false},
 tick(G,ctx){const now=ctx.now();
  if(G.ph==="intro"||G.ph==="play"){for(const t of [0,1]){const pid=G.pick[t];if(ctx.pside(pid)!==t){halt(G,t,`${ctx.pname(pid)} طلع من ${teamName(t)}`,ctx);return true}}}
  if(G.ph==="intro"&&now>=G.t.t0){const t0=G.t.t0;G.p=[0,1].map(()=>({ev:0,evAt:t0,dl:t0+EV[0].lim,cur:null,res:[],done:false,offAt:0,fl:0}));G.ph="play";return true}
  if(G.ph!=="play")return false;let ch=false;
  for(const t of [0,1]){const P=G.p[t];if(P.done)continue;const pid=G.pick[t];
   if(!ctx.online(pid)){if(!P.offAt){P.offAt=now;ctx.log(`${ctx.pname(pid)} انقطع، وقته موقوف لين يرجع`,"sys");ch=true}
    else if(now-P.offAt>120000){halt(G,t,`${ctx.pname(pid)} انقطع أكثر من دقيقتين، والجولة ما تنحسب`,ctx);return true}continue}
   if(P.offAt){const d=now-P.offAt;P.dl+=d;P.evAt+=d;P.offAt=0;ctx.log(`${ctx.pname(pid)} رجع ويكمل`,"sys");ch=true}
   if(EV[P.ev].k==="cnt"&&!P.fl&&now>=P.evAt+FLASH){P.fl=1;ch=true}
   if(now>P.dl){submit(G,t,P.cur,ctx);ch=true}}
  if(G.p.every(P=>P.done)){finish(G,ctx);return true}
  return ch},
 onPause(G,v,ctx){const now=ctx.now();if(v){G.pz=now;return}if(!G.pz)return;const d=now-G.pz;G.pz=0;if(G.ph==="intro"||G.ph==="play")shiftAll(G,d)},
 onKick(G,pid,ctx){if((G.ph==="intro"||G.ph==="play")&&G.pick.includes(pid))halt(G,G.pick.indexOf(pid),"اللاعب المختار انطرد من الغرفة",ctx)},
 render
});

/* ============================================================ drawing */
const INK="#0a0826";
function mascot(s){return`<svg class="eg-masc" viewBox="0 0 120 120" width="${s}" height="${s}" aria-hidden="true"><ellipse cx="60" cy="114" rx="36" ry="5" fill="#0005"/><path d="M24 118q3-31 36-31t36 31z" fill="#3b8bff" stroke="${INK}" stroke-width="4"/><path d="M46 92v26M74 92v26" stroke="${INK}" stroke-width="3"/><path d="M50 88l10 11 10-11" fill="#ffd23f" stroke="${INK}" stroke-width="3" stroke-linejoin="round"/><circle cx="60" cy="63" r="27" fill="#ffcf9e" stroke="${INK}" stroke-width="4"/><circle cx="34" cy="66" r="5" fill="#ffcf9e" stroke="${INK}" stroke-width="3"/><circle cx="86" cy="66" r="5" fill="#ffcf9e" stroke="${INK}" stroke-width="3"/><g transform="translate(92 44) rotate(28)"><rect x="-3.5" y="0" width="7" height="34" fill="#ffb347" stroke="${INK}" stroke-width="2.5"/><path d="M-3.5 34l3.5 9 3.5-9z" fill="#ffe0b8" stroke="${INK}" stroke-width="2"/><rect x="-3.5" y="-6" width="7" height="6" fill="#ff8cc0" stroke="${INK}" stroke-width="2"/></g><path d="M30 52q2-30 30-30t30 30z" fill="#ffd23f" stroke="${INK}" stroke-width="4" stroke-linejoin="round"/><rect x="54" y="22" width="12" height="28" rx="4" fill="#ffe98a" stroke="${INK}" stroke-width="3"/><rect x="22" y="48" width="76" height="10" rx="5" fill="#ffc21a" stroke="${INK}" stroke-width="4"/><circle cx="49" cy="68" r="7.5" fill="#fff" stroke="${INK}" stroke-width="3"/><circle cx="71" cy="68" r="7.5" fill="#fff" stroke="${INK}" stroke-width="3"/><path d="M56.5 68h7" stroke="${INK}" stroke-width="3"/><circle cx="50" cy="69" r="2.8" fill="${INK}"/><circle cx="72" cy="69" r="2.8" fill="${INK}"/><path d="M50 80q10 8 20 0" fill="none" stroke="${INK}" stroke-width="3.5" stroke-linecap="round"/><circle cx="41" cy="78" r="4" fill="#ff8c8c" opacity=".55"/><circle cx="79" cy="78" r="4" fill="#ff8c8c" opacity=".55"/></svg>`}
function rulerG(len,h,col,step){let t="";for(let i=step;i<len;i+=step)t+=`<line x1="${i}" y1="0" x2="${i}" y2="${i%(step*5)?h*.35:h*.65}"/>`;return`<rect width="${len}" height="${h}" fill="${col}" stroke="${INK}" stroke-width="2.5"/><g stroke="${INK}" stroke-width="1.3">${t}</g>`}
const TOOLS=`<svg class="eg-tools" viewBox="0 0 250 44" aria-hidden="true"><g transform="translate(4 12)">${rulerG(92,18,"#ffd23f",6)}</g><g transform="translate(106 30) rotate(-14)"><rect width="62" height="11" fill="#ffb347" stroke="${INK}" stroke-width="2.5"/><path d="M62 0l14 5.5-14 5.5z" fill="#ffe0b8" stroke="${INK}" stroke-width="2.2"/><path d="M72 4l4 1.5-4 1.5z" fill="${INK}"/><rect x="-9" width="9" height="11" fill="#ff8cc0" stroke="${INK}" stroke-width="2.2"/></g><g transform="translate(188 6)"><path d="M0 34h34L0 0z" fill="#3ee0ffcc" stroke="${INK}" stroke-width="2.5" stroke-linejoin="round"/><path d="M7 27h12L7 15z" fill="#0f3d7a" stroke="${INK}" stroke-width="2"/></g><g transform="translate(232 4)"><circle r="4" cy="3" fill="#cfe8ff" stroke="${INK}" stroke-width="2"/><path d="M-1 6l-9 30M1 6l9 30" stroke="${INK}" stroke-width="4" stroke-linecap="round"/><path d="M-1 6l-9 30M1 6l9 30" stroke="#cfe8ff" stroke-width="2" stroke-linecap="round"/></g></svg>`;
const CASE=`<svg class="eg-case" viewBox="0 0 160 110" aria-hidden="true"><g transform="translate(30 6) rotate(-10)"><rect width="9" height="60" fill="#ffb347" stroke="${INK}" stroke-width="2.5"/><path d="M0 0l4.5-10 4.5 10z" fill="#ffe0b8" stroke="${INK}" stroke-width="2"/></g><g transform="translate(58 0)">${'<rect width="16" height="66" fill="#ffd23f" stroke="'+INK+'" stroke-width="2.5"/>'}<g stroke="${INK}" stroke-width="1.3"><path d="M0 10h6M0 20h9M0 30h6M0 40h9M0 50h6"/></g></g><g transform="translate(92 4) rotate(12)"><path d="M0 0l-10 56M3 0l10 56" stroke="${INK}" stroke-width="5" stroke-linecap="round"/><path d="M0 0l-10 56M3 0l10 56" stroke="#cfe8ff" stroke-width="2.5" stroke-linecap="round"/><circle cx="1.5" r="5" fill="#cfe8ff" stroke="${INK}" stroke-width="2"/></g><g transform="translate(112 18)"><path d="M0 40h32L0 0z" fill="#3ee0ffcc" stroke="${INK}" stroke-width="2.5" stroke-linejoin="round"/></g><rect x="10" y="50" width="140" height="52" rx="12" fill="#ff5a8a" stroke="${INK}" stroke-width="4"/><path d="M14 62h132" stroke="${INK}" stroke-width="3"/><rect x="66" y="56" width="28" height="12" rx="4" fill="#ffd23f" stroke="${INK}" stroke-width="2.5"/><path d="M28 84h104" stroke="#fff6" stroke-width="3" stroke-dasharray="6 6"/></svg>`;
const SHAPES=`<svg class="eg-shp" viewBox="0 0 220 70" aria-hidden="true" fill="none" stroke="#cfe8ff" stroke-width="2.2"><circle cx="34" cy="35" r="24" stroke-dasharray="5 4"/><path d="M34 35h24"/><path d="M80 58l28-46 28 46z"/><rect x="150" y="12" width="46" height="46"/><path d="M150 58l46-46" stroke-dasharray="4 4"/><path d="M200 66h-56" stroke="#ffd23f"/></svg>`;
const CUTX=Array.from({length:6},(_,i)=>CX0+SEG*i);
function fixedSVG(k,c){
 if(k==="ang")return`<g transform="translate(200 250)">${rulerG(150,12,"#ffd23f",10)}</g><circle cx="200" cy="250" r="7" fill="#fff" stroke="${INK}" stroke-width="3"/>`;
 if(k==="cut"){const pts=CUTX.map((x,i)=>`${x},${c.top[i]}`).concat(CUTX.map((x,i)=>`${x},${c.bot[i]}`).reverse()).join(" ");
  const grain=[.25,.5,.75].map(f=>`<polyline points="${CUTX.map((x,i)=>`${x},${r1(c.top[i]+(c.bot[i]-c.top[i])*f)}`).join(" ")}" fill="none" stroke="#a8692f" stroke-width="2" opacity=".55"/>`).join("");
  return`<polygon points="${pts}" fill="#dba468" stroke="${INK}" stroke-width="3.5" stroke-linejoin="round"/>${grain}`}
 if(k==="ctr")return`<path d="M${c.pts.map(p=>p.join(" ")).join("L")}" fill="none" stroke="#cfe8ff" stroke-width="4.5" stroke-linecap="round"/>`;
 if(k==="len")return`<g transform="translate(20 22)"><rect width="${c.L}" height="14" fill="#9fc0e0" stroke="${INK}" stroke-width="2.5"/><path d="M0 7h${c.L}" stroke="#0f3d7a" stroke-width="2"/></g><rect x="338" y="288" width="44" height="8" fill="#cfe8ff" stroke="${INK}" stroke-width="2"/>`;
 return""}
const hint=(x,y,t)=>`<text x="${x}" y="${y}" class="eg-hint" text-anchor="middle">${t}</text>`;
function dynSVG(k,c,v,flash){
 if(k==="ang"){if(v==null)return hint(270,190,"اسحب المسطرة ✋");const a=v*Math.PI/180,ex=r1(200+44*Math.cos(a)),ey=r1(250-44*Math.sin(a));
  return`<path d="M244 250A44 44 0 0 0 ${ex} ${ey}" fill="none" stroke="#ffd23f" stroke-width="3" stroke-dasharray="5 4"/><g transform="translate(200 250) rotate(${-v})"><rect x="0" y="-12" width="150" height="12" fill="#ffb347" stroke="${INK}" stroke-width="2.5"/><path d="M150 -12l16 6-16 6z" fill="#ffe0b8" stroke="${INK}" stroke-width="2"/><circle cx="150" cy="-6" r="11" class="eg-hdl"/></g><circle cx="200" cy="250" r="7" fill="#fff" stroke="${INK}" stroke-width="3"/>`}
 if(k==="cnt"){if(flash&&c.pts)return c.pts.map(([x,y])=>`<g transform="translate(${x} ${y})"><polygon points="-9,-5 0,-10 9,-5 9,5 0,10 -9,5" fill="#c9d6e3" stroke="${INK}" stroke-width="2.4"/><circle r="3.4" fill="${INK}"/></g>`).join("");
  return`<text x="200" y="185" text-anchor="middle" class="eg-num">${v==null?"؟":n(v)}</text>${hint(200,240,"كم برغي شفت؟")}`}
 if(k==="cut"){if(v==null)return hint(200,290,"اسحب المنشار يمين ويسار ↔");const x=v,tp=r1(edgeAt(c.top,x)),bt=r1(edgeAt(c.bot,x));
  const L=[];CUTX.forEach((X0,i)=>{if(X0<x)L.push(`${X0},${c.top[i]}`)});L.push(`${x},${tp}`,`${x},${bt}`);for(let i=CUTX.length-1;i>=0;i--)if(CUTX[i]<x)L.push(`${CUTX[i]},${c.bot[i]}`);
  return`<polygon points="${L.join(" ")}" fill="#ffd23f" opacity=".35"/><line x1="${x}" y1="14" x2="${x}" y2="290" stroke="#ff4d4d" stroke-width="3.5" stroke-dasharray="9 6"/><g transform="translate(${x} 14)"><rect x="-13" y="-10" width="26" height="14" rx="3" fill="#cfe8ff" stroke="${INK}" stroke-width="2.4"/><path d="M-10 4l3 5 3-5 3 5 3-5 3 5 3-5" fill="none" stroke="${INK}" stroke-width="1.8"/></g>`}
 if(k==="ctr"){if(v==null)return hint(200,290,"اضغط وين تتوقع مركز الدائرة");const[x,y]=v;
  return`<g transform="translate(${x} ${y})"><path d="M-16 0h32M0 -16v32" stroke="#ff4d4d" stroke-width="3"/><circle r="6" fill="none" stroke="#ffd23f" stroke-width="3"/><path d="M0 0l12-38M0 -2l20-34" stroke="${INK}" stroke-width="4" stroke-linecap="round"/><path d="M0 0l12-38" stroke="#cfe8ff" stroke-width="2" stroke-linecap="round"/><circle cx="16" cy="-40" r="5" fill="#cfe8ff" stroke="${INK}" stroke-width="2"/></g>`}
 if(k==="len"){if(v==null)return hint(300,250,"اسحب العمود لفوق ↑");const y=r1(288-v);
  return`<rect x="353" y="${y}" width="14" height="${r1(v)}" fill="#ffd23f" stroke="${INK}" stroke-width="2.5"/><path d="M360 ${y}V288" stroke="#b88a00" stroke-width="2"/><circle cx="360" cy="${y}" r="11" class="eg-hdl"/>`}
 return""}
function ptVal(k,svg,e){const pt=svg.createSVGPoint();pt.x=e.clientX;pt.y=e.clientY;const m=svg.getScreenCTM();if(!m)return null;const p=pt.matrixTransform(m.inverse());
 if(k==="ang"){let a=Math.atan2(250-p.y,p.x-200)*180/Math.PI;if(a<0)a=p.x>=200?0:180;return Math.round(cl(a,0,180)*2)/2}
 if(k==="cut")return r1(cl(p.x,CX0,CX1));
 if(k==="ctr")return[r1(cl(p.x,0,W)),r1(cl(p.y,0,H))];
 if(k==="len")return r1(cl(288-p.y,0,268));
 return null}

/* ============================================================ render */
const sfx=(api,k)=>{try{const s=api&&api.sfx;s&&s[k]&&s[k]()}catch(e){}};
const TASK={ang:c=>`ارسم زاوية <b class="eg-tg" dir="ltr">${n(c.T)}°</b> بالمسطرة البرتقالية`,cnt:()=>"البراغي تطلع <b>3 ثواني ونص</b> بس… عدّها!",cut:()=>"قصّ اللوح <b>نصين متساويين</b> بالمساحة",ctr:()=>"حط رجل البرجل في <b>مركز</b> القوس",len:()=>"خلّ العمود الأصفر <b>بنفس طول</b> المسطرة الزرقاء"};
function head(v){return`<div class="eg-hd">${mascot(56)}<h3>المهندسون</h3>${TOOLS}<span class="eg-rn">${v.ph==="over"?"انتهت اللعبة":`الجولة ${n(v.rn+1)} من ${n(v.R)}`}</span></div>`}
function render(el,v,api){
 if(!v||v.ph==null){el.innerHTML='<div class="eg"><p class="muted">…</p></div>';return}
 if(v.err){el.innerHTML='<div class="eg"><p class="muted">صار خطأ في عرض اللعبة</p></div>';return}
 const st=el._eg||(el._eg={});st.v=v;st.api=api;bindEl(el);
 const host=v.role==="host";
 let B=null,persona=null;
 if(v.ph==="play"){
  if(host){const ros=v.ros||[[],[]];if(!st.hsel||!ros.some(l=>l.some(p=>p.pid===st.hsel)))st.hsel=v.pk[0].pid;
   const s=ros[0].some(p=>p.pid===st.hsel)?0:1;B=v.bs[s];const p=ros[s].find(x=>x.pid===st.hsel);persona={nm:p?p.nm:"—",ctrl:st.hsel===v.pk[s].pid,t:s}}
  else if(v.b){B=v.b;persona={nm:v.me&&v.me.ctrl?"":"",ctrl:!!(v.me&&v.me.ctrl),t:v.b.t,self:true}}}
 st.B=B;st.persona=persona;st.ctrl=!host&&v.role==="player"&&!!(v.me&&v.me.ctrl);
 const key=v.ph==="play"?`P:${v.rid}:${host?st.hsel:""}:${B?B.t:"pub"}`:v.ph==="intro"?`I:${v.rid}`:`${v.ph}:${v.rid}`;
 if(st.key!==key){st.key=key;st.e=-2;st.lv=null;st.sent=false;st.done=null;st.stage="";st.ri=[-2,-2];st.land=[0,0];st.cd="";
  el.innerHTML=`<div class="eg">${head(v)}${host&&v.ph==="play"?'<div class="eg-hbar"></div>':""}<div class="eg-body"></div></div>`;
  const body=el.querySelector(".eg-body");
  if(v.ph==="lobby")body.innerHTML=lobbyHTML(v,api);
  else if(v.ph==="intro")body.innerHTML=introHTML(v,api);
  else if(v.ph==="play")body.innerHTML=B?playShell(v,api,B):pubHTML(v,api);
  else if(v.ph==="res"||v.ph==="over")body.innerHTML=resHTML(v,api);
  else if(v.ph==="halt")body.innerHTML=`<div class="eg-card eg-bpbg eg-c"><div class="eg-ban">⏸ الجولة متوقفة</div><p>${esc((v.abort||{}).why||"")}</p><p class="muted">النتيجة الناقصة ما تنحسب. الهوست يعيد الجولة بقرعة جديدة.</p></div>`;
  if(v.ph==="res"){const w=v.res&&v.res.w;if(w===-1)sfx(api,"ok");else sfx(api,"win")}
  if(v.ph==="lobby")sfx(api,"open")}
 if(host&&v.ph==="play")hostBar(el,v,api);
 if(v.ph==="play"){if(B)paintPlay(el,st,v,api,B);else{const pb=el.querySelector(".eg-pub");if(pb){const h=pubInner(v,api);if(pb._h!==h){pb._h=h;pb.innerHTML=h}}}}
 if(v.ph==="lobby"){const r=el.querySelector(".eg-lros");if(r){const h=rosHTML(v,api);if(r._h!==h){r._h=h;r.innerHTML=h}}}
 if(!st.raf)st.raf=requestAnimationFrame(()=>frame(el))}
function rosHTML(v,api){return(v.ros||[[],[]]).map((l,t)=>`<div class="eg-tl" style="--tc:${TC[t]}"><b>${esc(api.teamName(t))}</b>${l.map(p=>`<span class="${p.on?"":"eg-off"}">${esc(p.nm)}</span>`).join("")||'<span class="eg-off">—</span>'}</div>`).join("")}
function lobbyHTML(v,api){return`<div class="eg-card eg-bpbg eg-lob"><div class="eg-art">${mascot(130)}${CASE}</div><div class="eg-txt"><h4>🏗️ تحدي هندسي سريع</h4><p>القرعة تختار <b>لاعب واحد</b> من كل فريق قدام الكل. الاثنين يلعبون <b>في نفس اللحظة</b> نفس المهمات، وكل فريق يشاهد شاشة لاعبه مباشرة.</p><ol class="eg-evs">${EV.map(e=>`<li><i>${e.ic}</i>${e.t}</li>`).join("")}</ol><p class="muted">كل مهمة عليها 200 نقطة (المجموع 1000). الأدق ياخذ أكثر.</p></div>${SHAPES}</div><div class="eg-lros">${rosHTML(v,api)}</div><p class="eg-wait">⏳ بانتظار الهوست يبدأ القرعة…</p>`}
function introHTML(v,api){const D=v.draw;const me=v.me,pk=v.pk||[];
 const meLine=me&&(me.t===0||me.t===1)?(me.ctrl?`🎮 أنت اللي بتلعب عن ${esc(api.teamName(me.t))}! جهّز نفسك`:`👀 بتشاهد شاشة <b>${esc(pk[me.t].nm)}</b> مباشرة`):"";
 return`<div class="eg-pd"><div class="eg-ban">🎲 القرعة</div><div class="eg-reels">${[0,1].map(t=>`<div class="eg-reel" data-t="${t}" style="--tc:${TC[t]}"><h4>${esc(api.teamName(t))}</h4><ul>${D.names[t].map((x,i)=>`<li data-i="${i}">${esc(x.nm)}</li>`).join("")}</ul><div class="eg-won"></div></div>`).join("")}</div></div>
 <div class="eg-pv" hidden><div class="eg-card eg-bpbg eg-vs"><div class="eg-t">🏗️ المتنافسان في تحدي المهندسون</div><div class="eg-m"><b style="color:${TC[0]}">🟢 ${esc(pk[0].nm)}</b><span class="eg-x">VS</span><b style="color:${TC[1]}">${esc(pk[1].nm)} 🔵</b></div>${meLine?`<p class="eg-me">${meLine}</p>`:""}</div></div>
 <div class="eg-pc" hidden><div class="eg-card eg-bpbg eg-c"><p class="eg-t">${meLine||"استعدوا…"}</p><div class="eg-cd"></div></div></div>`}
function pubHTML(v,api){return`<div class="eg-pub"></div><p class="muted eg-c">شاشات اللاعبين تظهر لأعضاء فريقهم بس. هنا تتابعون التقدّم.</p>`}
function pubInner(v,api){const pk=v.pk||[];return`<div class="eg-res">${[0,1].map(t=>{const p=(v.prog||[])[t]||{};return`<div class="eg-rc" style="--tc:${TC[t]}"><h4>${esc(api.teamName(t))}</h4><div class="eg-pn">🎮 ${esc((pk[t]||{}).nm||"")}</div><div class="eg-prg">${EV.map((e,i)=>`<i class="${p.done||i<p.ev?"eg-ok":i===p.ev?"eg-on":""}">${e.ic}</i>`).join("")}</div><p>${p.done?"✓ خلص":p.off?"⏸ منقطع (وقته موقوف)":`المهمة ${n((p.ev||0)+1)} من ${n(EV.length)}`}</p></div>`}).join("")}</div>`}
function hostBar(el,v,api){const bar=el.querySelector(".eg-hbar");if(!bar)return;const pk=v.pk.map(p=>p.pid);
 const h=`<small>🖥️ شاشة مين تبي تشوف؟</small>${(v.ros||[[],[]]).map((l,t)=>l.map(p=>`<button type="button" data-hp="${p.pid}" style="--tc:${TC[t]}" aria-pressed="${p.pid===el._eg.hsel}">${pk.includes(p.pid)?"🎮 ":""}${esc(p.nm)}</button>`).join("")).join("")}`;
 if(bar._h!==h){bar._h=h;bar.innerHTML=h}}
function playShell(v,api,B){const st=null;return`<div class="eg-pl" style="--tc:${TC[B.t]}"><div class="eg-who"></div><div class="eg-chips"></div><div class="eg-task"></div><div class="eg-tm"><i></i></div><div class="eg-bpw"><svg class="eg-bp" viewBox="0 0 ${W} ${H}"><g class="eg-fix"></g><g class="eg-dyn"></g></svg><div class="eg-ovl" hidden></div></div><div class="eg-foot"></div></div>`}
function paintPlay(el,st,v,api,B){
 const pk=v.pk||[],P=st.persona,ctrl=st.ctrl,tn=api.teamName(B.t);
 const who=el.querySelector(".eg-who");
 const whoH=`<span class="eg-scr">${v.role==="host"?`🖥️ شاشة ${esc(P.nm)}`:`شاشة ${esc(tn)}`}</span>${P.ctrl?`<span class="eg-rl">${v.role==="host"?`🎮 ${esc(B.nm)} يتحكم`:"🎮 أنت المتحكم"}</span>`:`<span class="eg-rl eg-w">👀 ${v.role==="host"?`${esc(P.nm)} يشاهد`:"تشاهد"} ${esc(B.nm)} مباشرة</span>`}<span class="eg-sum" dir="ltr">${n(B.tot)} / ${n(MAXP)}</span>`;
 if(who._h!==whoH){who._h=whoH;who.innerHTML=whoH}
 const chips=el.querySelector(".eg-chips");const chH=EV.map((e,i)=>{const r=B.res[i];return`<span class="eg-chip${r?" eg-ok":i===B.ev&&!B.done?" eg-on":""}"><i>${e.ic}</i>${e.t}${r?` <em dir="ltr">+${n(r.sc)}</em>`:""}</span>`}).join("");
 if(chips._h!==chH){if(chips._h&&B.res.length>(st.nres||0))sfx(api,B.res[B.res.length-1].sc>=150?"coin":"pop");chips._h=chH;chips.innerHTML=chH}st.nres=B.res.length;
 const svg=el.querySelector("svg.eg-bp"),task=el.querySelector(".eg-task"),foot=el.querySelector(".eg-foot"),ovl=el.querySelector(".eg-ovl");
 if(B.done){if(st.done!==true){st.done=true;st.e=-1;svg.querySelector(".eg-fix").innerHTML="";svg.querySelector(".eg-dyn").innerHTML="";svg.classList.remove("eg-ctl");task.innerHTML=`<b>✓ خلص ${esc(B.nm)}!</b><span>المجموع ${n(B.tot)} من ${n(MAXP)}</span>`;el.querySelector(".eg-tm").hidden=true}
  const oth=v.role==="host"?null:v.oth;const ot=v.role==="host"?(v.bs[1-B.t]||{}).done:oth&&oth.done;
  const msg=`<div><div class="eg-big">✓ ${n(B.tot)}</div><p>${ot?"الاثنين خلصوا… النتيجة جاية":`بانتظار ${esc(api.teamName(1-B.t))} يخلص…`}</p></div>`;if(ovl._h!==msg){ovl._h=msg;ovl.innerHTML=msg}ovl.hidden=false;foot.innerHTML="";return}
 st.done=false;el.querySelector(".eg-tm").hidden=false;
 const e=EV[B.ev];
 if(st.e!==B.ev){st.e=B.ev;st.lv=null;st.sent=false;st.fl=null;st.k=e.k;st.ch=B.ch;
  svg.dataset.k=e.k;svg.querySelector(".eg-fix").innerHTML=fixedSVG(e.k,B.ch);svg.classList.toggle("eg-ctl",ctrl&&e.k!=="cnt");
  task.innerHTML=`<i class="eg-ic">${e.ic}</i><div><b>${e.t}</b><span>${TASK[e.k](B.ch)}</span></div><span class="eg-step">${n(B.ev+1)} من ${n(EV.length)}</span>`;
  foot.innerHTML=ctrl?`${e.k==="cnt"?`<div class="eg-pad">${[1,2,3,4,5,6,7,8,9,0].map(d=>`<button type="button" data-pad="${d}">${d}</button>`).join("")}<button type="button" data-pad="x" class="eg-w2">⌫ امسح</button></div>`:""}<button type="button" class="btn eg-okb" data-eg="ok" disabled>✓ ثبّت</button>`:`<p class="muted">${v.role==="host"?"الهوست يشاهد بس، وما يقدر يتحكم.":`اللي يتحكم ${esc(B.nm)}. أنت تشاهد شاشته مباشرة.`}</p>`;
  if(B.ev>0)sfx(api,"open")}
 if(st.ch!==B.ch&&B.ch&&B.ch.pts&&!st.ch.pts)st.ch=B.ch; /* keep the first copy of the flashed bolts */
 if(ctrl&&st.lv==null&&B.cur!=null&&!st.drag)st.lv=B.cur;
 ovl.hidden=!B.off;if(B.off){const m=`<div><div class="eg-big">⏸</div><p>${esc(B.nm)} انقطع اتصاله. وقته موقوف لين يرجع.</p></div>`;if(ovl._h!==m){ovl._h=m;ovl.innerHTML=m}}
 drawDyn(el,st,api)}
function curVal(st){const B=st.B;if(!B)return null;return st.ctrl?(st.lv!=null?st.lv:B.cur):B.cur}
function drawDyn(el,st,api){const svg=el.querySelector("svg.eg-bp");if(!svg||!st.B||st.B.done)return;const B=st.B,k=st.k;
 const flash=k==="cnt"&&!!(st.ch&&st.ch.pts)&&api.now()<B.evAt+FLASH;st.fl=flash;
 const h=dynSVG(k,st.ch,curVal(st),flash);const d=svg.querySelector(".eg-dyn");if(d._h!==h){d._h=h;d.innerHTML=h}
 const ok=el.querySelector('[data-eg="ok"]');if(ok)ok.disabled=st.sent||st.lv==null||flash||B.off;
 el.querySelectorAll("[data-pad]").forEach(b=>b.disabled=st.sent||flash||B.off)}
function resHTML(v,api){const R=v.res;if(!R)return`<div class="eg-card eg-c"><p>…</p></div>`;
 const ban=R.w===-1?"🤝 تعادل! نفس النتيجة بالضبط":`🏆 الفائز في التحدي هو ${esc(api.teamName(R.w))}!`;
 const cards=`<div class="eg-res">${[0,1].map(t=>`<div class="eg-rc${R.w===t?" eg-win":""}" style="--tc:${TC[t]}"><h4>${esc(api.teamName(t))}</h4><div class="eg-pn">🎮 ${esc(R.sides[t].nm)}</div><div class="eg-tot">${n(R.tot[t])}<small> / ${n(MAXP)}</small></div><ul>${R.sides[t].res.map(r=>{const e=EV.find(x=>x.k===r.k);return`<li><span>${e.ic} ${e.t}</span><small>${esc(r.txt)}</small><b dir="ltr">+${n(r.sc)}</b></li>`}).join("")}</ul>${R.w===t?`<span class="eg-crown">🏆 +${n(v.P)}</span>`:""}</div>`).join("")}</div>`;
 const hist=v.hist&&v.hist.length>1||v.ph==="over"?`<div class="eg-card eg-hist"><h4>الجولات</h4>${v.hist.map(h=>`<p>الجولة ${n(h.rn+1)}: <b style="color:${TC[0]}">${esc(h.nm[0])} ${n(h.tot[0])}</b> · <b style="color:${TC[1]}">${n(h.tot[1])} ${esc(h.nm[1])}</b> ← ${h.w===-1?"تعادل":esc(api.teamName(h.w))}</p>`).join("")}</div>`:"";
 return`${v.ph==="over"?`<div class="eg-ban">🏁 انتهت اللعبة! النتيجة النهائية في اللوحة فوق</div>`:""}<div class="eg-ban${R.w===-1?" eg-tie":""}">${ban}</div>${cards}${hist}${v.ph==="res"?`<p class="eg-wait">${v.role==="host"?"اضغط «الجولة التالية» من لوحة التحكم":"⏳ الهوست بينتقل للجولة الجاية…"}</p>`:""}`}

/* ---------------------------------------------------------- animation loop */
function frame(el){const st=el._eg;if(!st)return;if(!el.isConnected){st.raf=0;return}st.raf=requestAnimationFrame(()=>frame(el));
 const v=st.v,api=st.api;if(!v||!api)return;const now=api.now();
 if(v.ph==="intro"&&v.draw)introFrame(el,st,v,api,now);
 else if(v.ph==="play"&&st.B&&!st.B.done){const B=st.B,tm=el.querySelector(".eg-tm");
  if(tm){const i=tm.firstElementChild;const f=B.off?Math.max(0,(B.dl-(B.offAt||now))):Math.max(0,B.dl-now);const fr=cl(f/Math.max(1,B.dl-B.evAt),0,1);i.style.transform=`scaleX(${fr.toFixed(4)})`;tm.classList.toggle("eg-off",!!B.off);tm.classList.toggle("eg-low",fr<.25)}
  if(st.k==="cnt"){const fl=!!(st.ch&&st.ch.pts)&&now<B.evAt+FLASH;if(fl!==st.fl)drawDyn(el,st,api)}}}
function introFrame(el,st,v,api,now){const D=v.draw,T=v.tm;
 const sg=now<T.dEnd?"d":now<T.vsEnd?"v":"c";
 if(st.stage!==sg){st.stage=sg;el.querySelector(".eg-pd").hidden=sg!=="d";el.querySelector(".eg-pv").hidden=sg!=="v";el.querySelector(".eg-pc").hidden=sg!=="c";if(sg==="v")sfx(api,"stage")}
 if(sg==="d"){let tick=false;[0,1].forEach(t=>{const L=D.names[t].length;let i=-1,landed=false;
   if(now>=D.at){const p=Math.min(1,(now-D.at)/D.d[t]);const e=1-Math.pow(1-p,3);landed=p>=1;i=(landed?D.S[t]:Math.floor(e*D.S[t]))%L}
   if(st.ri[t]!==i||landed&&!st.land[t]){st.ri[t]=i;const box=el.querySelector(`.eg-reel[data-t="${t}"]`);if(!box)return;
    box.querySelectorAll("li").forEach((li,j)=>{li.classList.toggle("eg-on",j===i&&!landed);li.classList.toggle("eg-win",j===i&&landed)});
    if(landed&&!st.land[t]){st.land[t]=1;box.querySelector(".eg-won").textContent=`🎯 ${D.names[t][D.idx[t]].nm}`;sfx(api,"coin")}else if(!landed&&i>=0)tick=true}});
  if(tick)sfx(api,"tick")}
 if(sg==="c"){const r=T.t0-now;const lab=r>2300?"3":r>1300?"2":r>300?"1":"يلا!";if(st.cd!==lab){st.cd=lab;const c=el.querySelector(".eg-cd");if(c){c.textContent=lab;c.style.animation="none";void c.offsetWidth;c.style.animation=""}sfx(api,lab==="يلا!"?"start":"tick")}}}

/* ---------------------------------------------------------- input (controller only) */
function bindEl(el){if(el._egB)return;el._egB=1;
 const can=()=>{const st=el._eg;if(!st||!st.ctrl||!st.B||st.B.done||st.B.off||st.sent)return false;if(st.k==="cnt")return false;return st.api.now()<=st.B.dl+300};
 const sendMv=(force)=>{const st=el._eg;const t=Date.now();if(!force&&t-(st.lastS||0)<140){clearTimeout(st.mvT);st.mvT=setTimeout(()=>sendMv(true),150);return}st.lastS=t;clearTimeout(st.mvT);if(st.lv!=null)st.api.send("mv",{e:st.e,v:st.lv})};
 const move=e=>{const st=el._eg;const svg=el.querySelector("svg.eg-bp");if(!svg)return;const val=ptVal(st.k,svg,e);if(val==null)return;st.lv=val;drawDyn(el,st,st.api);sendMv(false)};
 el.addEventListener("pointerdown",e=>{const svg=e.target.closest("svg.eg-bp.eg-ctl");if(!svg||!can())return;e.preventDefault();el._eg.drag=true;try{svg.setPointerCapture(e.pointerId)}catch(x){}move(e)});
 el.addEventListener("pointermove",e=>{const st=el._eg;if(st&&st.drag&&can())move(e)});
 const up=()=>{const st=el._eg;if(st&&st.drag){st.drag=false;sendMv(true)}};
 el.addEventListener("pointerup",up);el.addEventListener("pointercancel",up);
 el.addEventListener("click",e=>{const st=el._eg;if(!st)return;
  const hp=e.target.closest("[data-hp]");if(hp&&st.v&&st.v.role==="host"){st.hsel=hp.dataset.hp;sfx(st.api,"click");render(el,st.v,st.api);return}
  const pd=e.target.closest("[data-pad]");if(pd&&st.ctrl&&st.k==="cnt"&&!st.sent&&!st.fl&&st.B&&!st.B.done){const d=pd.dataset.pad;const s=st.lv==null?"":String(st.lv);
   const ns=d==="x"?s.slice(0,-1):(s+d).replace(/^0(?=\d)/,"").slice(-2);st.lv=ns===""?null:+ns;sfx(st.api,"click");drawDyn(el,st,st.api);if(st.lv!=null)st.api.send("mv",{e:st.e,v:st.lv});return}
  const ok=e.target.closest('[data-eg="ok"]');if(ok&&st.ctrl&&!st.sent&&st.lv!=null&&st.B&&!st.B.done){st.sent=true;ok.disabled=true;sfx(st.api,"lock");st.api.send("ok",{e:st.e,v:st.lv});drawDyn(el,st,st.api)}})}

/* ============================================================ style */
const CSS=`
#eng [data-nx="legacy"]{display:none!important}
.eg{display:grid;gap:12px;color:#fff;font-family:Tajawal,system-ui,sans-serif}
.eg-hd{display:flex;align-items:center;gap:10px 14px;flex-wrap:wrap;background:#0a0826;border:3px solid #3ee0ff;box-shadow:4px 4px 0 #000;padding:6px 12px}
.eg-hd h3{margin:0;font-family:Lalezar,Tajawal,sans-serif;font-size:clamp(26px,4.4vw,38px);color:#ffd23f;text-shadow:3px 3px 0 #000;line-height:1.1}
.eg-hd .eg-rn{margin-inline-start:auto;font-weight:800;background:#261d6e;border:2px solid #000;padding:4px 10px;box-shadow:2px 2px 0 #000}
.eg-masc{flex:none;display:block}.eg-tools{height:34px;width:auto;flex:none}
@media(max-width:520px){.eg-tools{display:none}}
.eg-bpbg{background-color:#0f3d7a;background-image:linear-gradient(#ffffff2a 2px,transparent 2px),linear-gradient(90deg,#ffffff2a 2px,transparent 2px),linear-gradient(#ffffff12 1px,transparent 1px),linear-gradient(90deg,#ffffff12 1px,transparent 1px);background-size:100px 100px,100px 100px,20px 20px,20px 20px}
.eg-card{border:3px solid #cfe8ff;box-shadow:5px 5px 0 #000;padding:16px;position:relative}
.eg-c{text-align:center}
.eg-lob{display:grid;grid-template-columns:auto 1fr;gap:16px;align-items:center}
.eg-lob .eg-art{display:flex;align-items:flex-end;gap:4px}.eg-case{width:120px;height:auto}
.eg-lob h4{margin:0 0 6px;font-family:Lalezar,Tajawal;font-size:26px;color:#ffd23f;text-shadow:2px 2px 0 #000}
.eg-lob p{margin:6px 0;line-height:1.7}
.eg-evs{display:flex;flex-wrap:wrap;gap:6px;list-style:none;padding:0;margin:8px 0}
.eg-evs li{background:#0a0826cc;border:2px solid #cfe8ff;padding:4px 10px;font-weight:800}.eg-evs i{font-style:normal;margin-inline-end:4px}
.eg-shp{position:absolute;inset-inline-end:10px;bottom:8px;width:150px;opacity:.5;pointer-events:none}
@media(max-width:640px){.eg-lob{grid-template-columns:1fr}.eg-lob .eg-art{justify-content:center}.eg-shp{display:none}}
.eg-lros{display:grid;grid-template-columns:1fr 1fr;gap:10px}
.eg-tl{display:flex;flex-wrap:wrap;gap:6px;align-items:center;border:3px solid var(--tc);background:#0a0826;padding:8px;box-shadow:3px 3px 0 #000}
.eg-tl b{color:var(--tc);font-family:Lalezar,Tajawal;font-size:20px;width:100%}
.eg-tl span{background:#ffffff12;border:2px solid #ffffff2a;padding:3px 9px;font-weight:700}.eg-tl span.eg-off{opacity:.45}
.eg-wait{text-align:center;font-weight:800;color:#cfe8ff;margin:0}
.eg-ban{text-align:center;font-family:Lalezar,Tajawal;font-size:clamp(26px,5vw,42px);color:#ffd23f;text-shadow:3px 3px 0 #000;padding:4px 8px;animation:egPop .5s}
.eg-reels{display:grid;grid-template-columns:1fr 1fr;gap:12px}
.eg-reel{border:3px solid var(--tc);background:#0a0826e6;padding:10px;box-shadow:5px 5px 0 #000}
.eg-reel h4{margin:0 0 8px;color:var(--tc);font-family:Lalezar,Tajawal;font-size:24px;text-align:center}
.eg-reel ul{list-style:none;margin:0;padding:0;display:grid;gap:6px}
.eg-reel li{padding:9px 10px;border:2px solid #ffffff26;background:#ffffff0c;font-weight:800;font-size:18px;text-align:center;transition:background .06s,transform .06s}
.eg-reel li.eg-on{background:var(--tc);border-color:#fff;transform:scale(1.04)}
.eg-reel li.eg-win{background:var(--tc);border-color:#ffd23f;box-shadow:0 0 0 3px #ffd23f,0 0 26px var(--tc);transform:scale(1.06);animation:egPop .5s}
.eg-won{min-height:32px;text-align:center;margin-top:8px;font-weight:800;font-size:20px;color:#ffd23f}
.eg-vs{text-align:center;padding:26px 12px}
.eg-vs .eg-t{font-family:Lalezar,Tajawal;font-size:clamp(20px,3.4vw,28px);color:#cfe8ff;text-shadow:2px 2px 0 #000}
.eg-vs .eg-m{display:flex;justify-content:center;align-items:center;gap:14px;flex-wrap:wrap;margin-top:14px;font-family:Lalezar,Tajawal;font-size:clamp(30px,6vw,58px);animation:egPop .6s}
.eg-vs .eg-m b{padding:6px 18px;border:4px solid currentColor;background:#0a0826;box-shadow:5px 5px 0 #000;font-weight:400}
.eg-vs .eg-x{color:#ffd23f;text-shadow:3px 3px 0 #000}
.eg-me{font-weight:800;font-size:18px;margin:16px 0 0;color:#fff}
.eg-pc .eg-t{font-weight:800;font-size:18px;margin:0}
.eg-cd{font-family:Lalezar,Tajawal;font-size:clamp(90px,20vw,170px);line-height:1.1;color:#ffd23f;text-shadow:6px 6px 0 #000;animation:egPop .8s}
.eg-pl{display:grid;gap:10px}
.eg-who{display:flex;flex-wrap:wrap;gap:8px;align-items:center}
.eg-who .eg-scr{font-weight:800;border:3px solid var(--tc);background:#0a0826;padding:4px 10px;box-shadow:3px 3px 0 #000}
.eg-who .eg-rl{font-weight:800;padding:4px 10px;background:#ffd23f;color:#0a0826;border:2px solid #000}
.eg-who .eg-rl.eg-w{background:#261d6e;color:#cfe8ff}
.eg-sum{margin-inline-start:auto;font-family:Lalezar,Tajawal;font-size:22px;color:#ffd23f;text-shadow:2px 2px 0 #000}
.eg-chips{display:flex;gap:6px;flex-wrap:wrap}
.eg-chip{flex:none;display:flex;align-items:center;gap:4px;padding:3px 8px;border:2px solid #ffffff2e;background:#0a0826;font-weight:800;font-size:13px;opacity:.6}
.eg-chip i{font-style:normal}.eg-chip.eg-on{opacity:1;border-color:#ffd23f;box-shadow:0 0 0 2px #ffd23f55}.eg-chip.eg-ok{opacity:1;border-color:#5fe07a}.eg-chip em{font-style:normal;color:#5fe07a}
.eg-task{display:flex;gap:12px;align-items:center;background:#0a0826;border:3px solid #ffd23f;padding:8px 12px;box-shadow:3px 3px 0 #000}
.eg-task .eg-ic{font-style:normal;font-size:30px}.eg-task div{display:grid}
.eg-task b{font-family:Lalezar,Tajawal;font-size:clamp(20px,3.4vw,26px);color:#ffd23f;font-weight:400}
.eg-task span{color:#e8f3ff;font-weight:700}.eg-task span b{font-family:inherit;font-size:inherit;color:#fff;font-weight:900}.eg-task .eg-tg{color:#ffd23f;font-size:1.25em}
.eg-step{margin-inline-start:auto;font-weight:800;color:#cfe8ff;white-space:nowrap}
.eg-tm{height:12px;background:#0a0826;border:2px solid #cfe8ff;overflow:hidden}
.eg-tm i{display:block;height:100%;background:linear-gradient(90deg,#5fe07a,#ffd23f 60%,#ff8c3a);transform-origin:right center}
.eg-tm.eg-low i{background:#ff4d4d}.eg-tm.eg-off i{background:#8892a6}
.eg-bpw{position:relative;border:4px solid #cfe8ff;box-shadow:6px 6px 0 #000;width:min(100%,calc(62vh * 4 / 3));margin:0 auto}
.eg-bp{display:block;width:100%;height:auto;aspect-ratio:4/3;touch-action:none;user-select:none;-webkit-user-select:none;background-color:#0f3d7a;background-image:linear-gradient(#ffffff2e 2px,transparent 2px),linear-gradient(90deg,#ffffff2e 2px,transparent 2px),linear-gradient(#ffffff14 1px,transparent 1px),linear-gradient(90deg,#ffffff14 1px,transparent 1px);background-size:25% 33.333%,25% 33.333%,5% 6.6667%,5% 6.6667%}
.eg-bp.eg-ctl{cursor:crosshair}
.eg-bp .eg-hint{font:800 17px Tajawal,sans-serif;fill:#cfe8ff;opacity:.85}
.eg-bp .eg-num{font:400 120px Lalezar,Tajawal,sans-serif;fill:#ffd23f;stroke:#000;stroke-width:3;paint-order:stroke}
.eg-bp .eg-hdl{fill:#ffffff40;stroke:#fff;stroke-width:2.5}
.eg-ovl{position:absolute;inset:0;display:grid;place-items:center;background:#0a0826c4;font-weight:800;text-align:center;font-size:19px;padding:12px}
.eg-ovl[hidden]{display:none}
.eg-big{font-family:Lalezar,Tajawal;font-size:clamp(44px,9vw,78px);color:#ffd23f;text-shadow:4px 4px 0 #000;direction:ltr}
.eg-foot{display:grid;gap:10px;justify-items:center}.eg-foot p{margin:0;text-align:center}
.eg-okb{min-width:min(320px,100%);font-size:20px}
.eg-pad{display:grid;grid-template-columns:repeat(5,1fr);gap:6px;width:min(420px,100%)}
.eg-pad button{font:800 22px Tajawal,sans-serif;padding:10px 0;background:#261d6e;color:#fff;border:3px solid #000;box-shadow:3px 3px 0 #000;cursor:pointer}
.eg-pad button.eg-w2{grid-column:span 5;font-size:17px}.eg-pad button:disabled{opacity:.45;cursor:default}
.eg-res{display:grid;grid-template-columns:1fr 1fr;gap:12px}
.eg-rc{border:4px solid var(--tc);background:#0a0826;padding:12px;box-shadow:5px 5px 0 #000;position:relative}
.eg-rc.eg-win{box-shadow:0 0 0 4px #ffd23f,0 0 34px var(--tc),5px 5px 0 #000}
.eg-rc h4{margin:0;color:var(--tc);font-family:Lalezar,Tajawal;font-size:26px;font-weight:400}
.eg-rc .eg-pn{color:#cfe8ff;font-weight:800}
.eg-rc .eg-tot{font-family:Lalezar,Tajawal;font-size:clamp(44px,8vw,70px);line-height:1.1;text-shadow:3px 3px 0 #000;direction:ltr;text-align:end}.eg-rc .eg-tot small{font-size:.35em;color:#cfe8ff}
.eg-rc ul{list-style:none;padding:0;margin:6px 0 0;display:grid;gap:2px}
.eg-rc li{display:grid;grid-template-columns:auto 1fr auto;gap:8px;align-items:center;font-size:14px;border-bottom:1px dashed #ffffff26;padding:4px 0}
.eg-rc li small{color:#cfe8ff;opacity:.85}.eg-rc li b{color:#5fe07a}
.eg-crown{position:absolute;top:-16px;inset-inline-start:12px;background:#ffd23f;color:#0a0826;font-weight:900;padding:3px 10px;border:3px solid #000;animation:egPop .6s}
.eg-prg{display:flex;gap:6px;margin:10px 0}.eg-prg i{font-style:normal;font-size:24px;opacity:.35;filter:grayscale(1)}.eg-prg i.eg-on{opacity:1;filter:none;transform:scale(1.2)}.eg-prg i.eg-ok{opacity:1;filter:none}
.eg-hist h4{margin:0 0 6px;color:#ffd23f;font-family:Lalezar,Tajawal;font-size:22px;font-weight:400}.eg-hist p{margin:4px 0}
.eg-hbar{display:flex;flex-wrap:wrap;gap:6px;align-items:center;background:#0a0826;border:3px solid #3ee0ff;padding:8px;box-shadow:3px 3px 0 #000}
.eg-hbar small{color:#cfe8ff;font-weight:800;margin-inline-end:4px}
.eg-hbar button{border:3px solid var(--tc);background:#0a0826;color:#fff;font:800 15px Tajawal,sans-serif;padding:5px 11px;cursor:pointer;box-shadow:2px 2px 0 #000}
.eg-hbar button[aria-pressed="true"]{background:var(--tc);box-shadow:0 0 0 3px #ffd23f}
@keyframes egPop{0%{transform:scale(.6);opacity:0}60%{transform:scale(1.08);opacity:1}100%{transform:scale(1)}}
@media(max-width:560px){.eg-res,.eg-reels,.eg-lros{grid-template-columns:1fr}.eg-sum{margin-inline-start:0}}
`;
if(!document.getElementById("egCss")){const s=document.createElement("style");s.id="egCss";s.textContent=CSS;document.head.appendChild(s)}
N.engTest={EV,gen,score,areaTo,norm,FLASH,MAXP};
})();
