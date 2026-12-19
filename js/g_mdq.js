/* =====================================================================
   مداقش — لعبة أوراق فردية (2 إلى 8 لاعبين).
   الكل يدخل برسوم ثابتة من رصيده، وكل واحد ياخذ 5 أوراق.
   كل لاعب له فرصة مزايدة وحدة: يزايد أعلى من اللي قبله أو ينسحب.
   أعلى مزايد = «المراهن»: يفاوض الباقين بمبلغ من مزايدته عشان ينزلون ورقهم،
   أو يداقشونه. بالنهاية مواجهة وحدة للمراهن وكل المداقشين، وأقوى ورق ياخذ.
   القوة: رباعية > فل هاوس > ثلاثية > دبل ثنائي > ثنائية > مختلف (بدون تسلسل أو نوع).
   كل شي يتقرر عند الهوست: الخلط والأوراق والمبالغ، والورق ما يطلع لأحد ثاني قبل الكشف.
   ===================================================================== */
(function(){
"use strict";
const N=window.NET,X=window.TFH;if(!N||!X)return;
const {esc,n,TC,teamName}=N;
const ID="mdq";
const FEES=[30,50,100],DEF={fee:50,step:10,cap:100};
const T_BID=25000,T_REPLY=20000,T_NEG=[60,90,120],T_SHOW=8200;
const M$=v=>{const T=window.TFH_MONEY;return T?T.fmt(v):"$"+Math.round(+v||0)};
const G$=v=>{const T=window.TFH_MONEY;return T?T.gain(v):(v>0?"+":"")+M$(v)};
const AVS=k=>/^[a-z]+$/.test(k||"")?`img/ui/av_${k}.webp`:"img/ui/av_potato.webp";
const SU={h:["♥",1],d:["♦",1],s:["♠",0],c:["♣",0]};
const RK={14:"A",13:"K",12:"Q",11:"J",10:"10"};const rkT=r=>RK[r]||String(r);
const FACE={14:"tomato",13:"eggplant",12:"donut",11:"pickle"};
const CAT=["مختلف","ثنائية","دبل ثنائي","ثلاثية","فل هاوس","رباعية"];
const ST={wait:["ينتظر","#8a8fa8"],bid:["يزايد","#ffd23f"],in:["دخل","#2fd6c8"],fold:["انسحب","#6b6f86"],bet:["المراهن","#ffd23f"],offer:["عرض","#3b8bff"],counter:["تفاوض","#ff9a3c"],hold:["تعليق","#a46bff"],deal:["اتفاق 🤝","#22d36b"],dag:["داقش 🔥","#ff3b52"],win:["فائز 👑","#ffd23f"],lose:["خسر","#6b6f86"]};
const rnd32=k=>{try{const a=new Uint32Array(k);crypto.getRandomValues(a);return a}catch(e){return Array.from({length:k},()=>Math.floor(Math.random()*4294967296))}};
function deck(){const d=[];for(const s of "hdsc")for(let r=2;r<=14;r++)d.push(r+s);const R=rnd32(d.length);for(let i=d.length-1;i>0;i--){const j=R[i]%(i+1);[d[i],d[j]]=[d[j],d[i]]}return d}
const rv=c=>parseInt(c,10),sv=c=>c.slice(-1);
/* تقييم اليد: [الفئة، ثم قيم المجموعات من الأكبر عددًا ثم الأعلى قيمة] */
function evalHand(h){const cnt={};h.forEach(c=>{const r=rv(c);cnt[r]=(cnt[r]||0)+1});const g=Object.entries(cnt).map(([r,k])=>[+r,k]).sort((a,b)=>b[1]-a[1]||b[0]-a[0]);
 const ks=g.map(x=>x[1]);let cat=0;if(ks[0]===4)cat=5;else if(ks[0]===3&&ks[1]===2)cat=4;else if(ks[0]===3)cat=3;else if(ks[0]===2&&ks[1]===2)cat=2;else if(ks[0]===2)cat=1;
 return{cat,key:[cat,...g.map(x=>x[0])],groups:g.filter(x=>x[1]>1).map(x=>x[0])}}
function cmpKey(a,b){for(let i=0;i<Math.max(a.length,b.length);i++){const d=(a[i]||0)-(b[i]||0);if(d)return d}return 0}
/* لون الإضاءة لكل ورقة حسب مجموعتها */
function glow(h){const e=evalHand(h);const cls={};const g=e.groups;
 h.forEach(c=>{const r=rv(c);const k=g.indexOf(r);if(k<0)return;
  cls[c]=e.cat===1?"gc":e.cat===2?(k===0?"gp":"gk"):e.cat===3?"go":e.cat===4?(k===0?"gg":"ge"):e.cat===5?"gr":""});return{e,cls}}
function seatPlayers(ctx){const out=[];N.SD().forEach(t=>ctx.team(t).forEach(p=>{if(!p.manual)out.push(Object.assign({},p,{side:t}))}));return out}
function bal(){try{const f=window.TFH_BAL;const b=f&&f();return Array.isArray(b)?b:null}catch(e){return null}}
function ev(G,x){G.ev.push(x);if(G.ev.length>16)G.ev.shift()}
/* المتاح للاعب = رصيد جهته (فريقه أو مقعده) ناقص اللي دفعته جهته في هذي اللعبة */
function avail(G,i){const sd=G.sd[i];const b=G.B?G.B[sd]:null;if(b==null)return 1e9;let used=0;G.pl.forEach((_,k)=>{if(G.sd[k]===sd)used+=(G.fee[k]||0)+(G.bid[k]||0)});return Math.max(0,Math.round(b-used))}

N.reg({
 id:ID,title:"مداقش",skin:"mdq-skin",
 how:"لعبة أوراق فردية من 2 إلى 8 لاعبين. الكل يدخل برسوم من رصيده وياخذ <b>5 أوراق</b>. كل لاعب له <b>فرصة مزايدة وحدة</b>: زايد أعلى من اللي قبلك أو انسحب. أعلى مزايد يصير <b>المراهن</b> ويفاوض الباقين بمبلغ من مزايدته عشان ينزلون ورقهم، أو يقولون له <b>«داقش!»</b>. بالنهاية مواجهة وحدة، وأقوى ورق ياخذ الطاولة. تنبيه: الاتفاقات تنلغي إذا خسر المراهن.<br>القوة: رباعية &gt; فل هاوس &gt; ثلاثية &gt; دبل ثنائي &gt; ثنائية &gt; مختلف.",
 defaults:()=>({fee:DEF.fee,neg:90}),
 setupHTML(o){return`<div class="nx-opts"><b>رسوم الدخول</b><div class="seg2">${FEES.map(f=>`<button type="button" data-nx="opt" data-k="fee" data-v="${f}" aria-pressed="${String(o.fee||DEF.fee)===String(f)}">${M$(f)}</button>`).join("")}</div><span>الزيادة ${M$(stepOf(o.fee))} · سقف المزايدة الإضافية ${M$(capOf(o.fee))} لكل لاعب</span></div>
  <div class="nx-opts"><b>وقت التفاوض</b><div class="seg2">${T_NEG.map(s=>`<button type="button" data-nx="opt" data-k="neg" data-v="${s}" aria-pressed="${String(o.neg||90)===String(s)}">${n(s)} ثانية</button>`).join("")}</div></div>
  <p class="muted nx-small">يلعب كل اللاعبين الداخلين (حتى 8). في نظام الفرق كل لاعب يلعب لحاله والمبلغ يروح لرصيد فريقه. الرسوم تنخصم من الرصيد العام، فالأفضل تكون «مداقش» بعد كم لعبة، واللي رصيده أقل من الرسوم يدخل باللي عنده.</p>`},
 strict:true,
 check(ctx,o){const ps=seatPlayers(ctx).filter(p=>ctx.online(p.pid));if(ps.length<2)return"تحتاج لاعبين اثنين داخلين على الأقل";
  /* ما فيه رصيد سالب: لازم لاعبين اثنين على الأقل عندهم (هم أو فريقهم) رصيد يغطي الرسوم */
  const B=bal();if(B){const ok=ps.filter(p=>(B[p.side]||0)>0).length;if(ok<2)return`ما عند اللاعبين رصيد للدخول، خلّ «مداقش» بعد كم لعبة`}
  return""},
 init(ctx,o){let ps=seatPlayers(ctx);const on=ps.filter(p=>ctx.online(p.pid));if(on.length>=2)ps=on;ps=ps.slice(0,8);
  const fee=FEES.includes(+o.fee)?+o.fee:DEF.fee;const B=bal();
  const G={gid:N.rid(6),pl:ps.map(p=>p.pid),sd:ps.map(p=>p.side),av:ps.map(p=>p.av||""),B:B?B.slice():null,b0:ps.map(p=>B?Math.round(B[p.side]||0):null),
   cfg:{fee,step:stepOf(fee),cap:capOf(fee),neg:T_NEG.includes(+o.neg)?+o.neg:90},
   ph:"enter",at:ctx.now(),dl:ctx.now()+2600,fee:ps.map(()=>0),bid:ps.map(()=>0),st:ps.map(()=>"wait"),h:[],pot:0,
   ord:[],oi:0,top:0,bet:-1,R:{},ndl:0,show:null,pay:ps.map(()=>0),ev:[],lt:ctx.now(),x:0};
  ev(G,`بدأت مداقش · ${n(ps.length)} لاعبين`);return G},

 view(G,who,ctx){const host=who.role==="host";const me=G.pl.indexOf(who.pid);const now=ctx.now();
  const shown=G.show?new Set(G.show.who):new Set();const done=G.ph==="over"||(G.ph==="show"&&now>=G.show.at+5200);
  const v={ph:G.ph,dl:G.dl,ndl:G.ndl,pot:G.pot,top:G.top,bet:G.bet,me,cfg:G.cfg,x:G.x,
   cur:G.ph==="bid"?G.ord[G.oi]:-1,
   pl:G.pl.map((pid,i)=>({pid,nm:ctx.pname(pid),av:G.av[i],sd:G.sd[i],on:ctx.online(pid)?1:0,st:G.st[i],bid:G.bid[i],fee:G.fee[i],b0:G.b0[i],
    /* صافي مداقش للكل: الرسوم والمزايدة معلنة، والمستحق يطلع بعد الحسم بس */
    net:(done?G.pay[i]:0)-G.fee[i]-G.bid[i]})),ev:G.ev.slice(-8)};
  if(G.ph==="bid"&&G.ord[G.oi]===me&&me>=0)v.lim=bidLim(G,me);
  if(me>=0&&G.h[me]){v.hand=G.h[me];const e=evalHand(G.h[me]);v.cat=e.cat}
  if(G.ph==="neg"||G.ph==="show"||G.ph==="over"){
   const B=G.bet;v.budget=B>=0?G.bid[B]:0;
   if(me===B){v.R=G.R;const s=sums(G);v.agreed=s.a;v.resv=s.r;v.left=v.budget-s.a-s.r}
   else if(me>=0&&G.R[me])v.R={[me]:G.R[me]};}
  if(G.show){v.show={at:G.show.at,who:G.show.who,hands:G.show.who.map(i=>G.h[i]),cats:G.show.who.map(i=>evalHand(G.h[i]).cat),win:G.show.win,why:G.show.why,bw:G.show.bw};
   if(done)v.pay=G.pay.slice()}
  if(G.ph==="over"){v.final=1;v.cx=G.cx||0}
  if(host){const c=[];
   if(G.ph==="bid"||G.ph==="neg")c.push({c:"addt",t:"⏱ زد 15 ثانية",ghost:true});
   if(G.ph==="bid")c.push({c:"fold",t:"⏭ انسحاب عن صاحب الدور",ghost:true,manual:true});
   if(G.ph==="neg")c.push({c:"endneg",t:"⏭ أنهِ المفاوضات والمواجهة الحين",ghost:true,manual:true});
   if(G.ph==="show")c.push({c:"skipshow",t:"⏩ تخطَّ مشهد الكشف",ghost:true,manual:true});
   if(G.ph!=="over"&&G.ph!=="show")c.push({c:"cancel",t:"⛔ ألغِ اللعبة وارجع المبالغ",ghost:true,manual:true,ask:"أكيد؟ بتنلغي اللعبة وترجع الرسوم والمزايدات لأصحابها"});
   v.ctl=c;
   v.status=G.pl.map((pid,i)=>({pid,sd:G.sd[i],r:i===G.bet?"المراهن":"",x:ST[G.st[i]]?ST[G.st[i]][0]:"",now:G.ph==="bid"&&G.ord[G.oi]===i,ok:G.st[i]==="deal"}))}
  return v},

 act(G,who,a,d,ctx){const i=G.pl.indexOf(who.pid);if(i<0)return"أنت تتفرج على هذي اللعبة";const now=ctx.now();
  if(a==="bid"||a==="fold"){if(G.ph!=="bid")return"مو وقت المزايدة";if(G.ord[G.oi]!==i)return"مو دورك";
   if(a==="fold"){doFold(G,i,ctx);nextBid(G,ctx);return true}
   const amt=Math.round(+d||0);const lim=bidLim(G,i);if(lim.max<lim.min)return"رصيدك ما يكفي للمزايدة";if(amt<lim.min)return`أقل مزايدة ${M$(lim.min)}`;if(amt>lim.max)return`أعلى مزايدة لك ${M$(lim.max)}`;if(amt%G.cfg.step)return"";
   G.bid[i]=amt;G.top=amt;G.pot+=amt;G.st[i]="in";ctx.add(G.sd[i],-amt,"مداقش · مزايدة",`mdq:${G.gid}:b${i}`);ev(G,`${ctx.pname(who.pid)} زايد ${M$(amt)}`);nextBid(G,ctx);return true}
  if(G.ph!=="neg")return"";
  const B=G.bet;
  if(i===B){/* المراهن */const j=+(d&&d.j);if(!(j>=0&&j<G.pl.length)||j===B)return"";const r=G.R[j]||(G.R[j]={st:"none",amt:0,ask:0,by:"",dl:0});
   if(!["in"].includes(G.st[j])&&!["offer","counter","hold"].includes(G.st[j]))return"هذا اللاعب خلص قراره";
   if(a==="offer"){const amt=Math.round(+(d.a)||0);const s=sums(G,j);const left=G.bid[B]-s.a-s.r;if(amt<=0)return"حدد مبلغ";if(amt>left)return`المتبقي من ميزانيتك ${M$(left)}`;
    r.st="offer";r.amt=amt;r.by="b";r.dl=now+T_REPLY;G.st[j]="offer";ev(G,`${ctx.pname(G.pl[B])} يفاوض ${ctx.pname(G.pl[j])}`);try{ctx.toast(G.pl[j],`${ctx.pname(G.pl[B])} يفاوضك! يعطيك ${M$(amt)} وتنزل ورقك`)}catch(e){}return true}
   if(a==="take"){if(r.st!=="counter")return"";const s=sums(G,j);const left=G.bid[B]-s.a-s.r;if(r.ask>left)return`المتبقي من ميزانيتك ${M$(left)}`;r.st="deal";r.amt=r.ask;G.st[j]="deal";ev(G,`اتفاق بين ${ctx.pname(G.pl[B])} و${ctx.pname(G.pl[j])} 🤝`);endIfDone(G,ctx);return true}
   if(a==="hold"){if(!["offer","counter"].includes(r.st))return"";r.st="hold";G.st[j]="hold";r.dl=0;ev(G,`${ctx.pname(G.pl[B])}: «برجع لك بعدين» لـ${ctx.pname(G.pl[j])}`);return true}
   if(a==="dag"){r.st="dag";G.st[j]="dag";ev(G,`${ctx.pname(G.pl[B])} اختار يداقش ${ctx.pname(G.pl[j])} 🔥`);endIfDone(G,ctx);return true}
   return""}
  /* لاعب داخل (مو المراهن) */
  const r=G.R[i]||(G.R[i]={st:"none",amt:0,ask:0,by:"",dl:0});if(!["in","offer","counter","hold"].includes(G.st[i]))return"قرارك ثابت";
  if(a==="accept"){if(r.st!=="offer")return"ما فيه عرض قائم";r.st="deal";G.st[i]="deal";ev(G,`${ctx.pname(who.pid)} وافق ونزّل ورقه 🤝`);endIfDone(G,ctx);return true}
  if(a==="counter"){if(!["offer","hold"].includes(r.st))return"انتظر عرض المراهن";const amt=Math.round(+d||0);if(amt<=r.amt)return"اطلب مبلغ أعلى من العرض";if(amt>G.bid[B])return`أعلى شي ${M$(G.bid[B])}`;
   r.st="counter";r.ask=amt;r.by="p";r.dl=now+T_REPLY;G.st[i]="counter";ev(G,`${ctx.pname(who.pid)} يقول: أبي أكثر`);try{ctx.toast(G.pl[B],`${ctx.pname(who.pid)} يقول أبي ${M$(amt)} وأنزل ورقي`)}catch(e){}return true}
  if(a==="dag"){r.st="dag";G.st[i]="dag";ev(G,`${ctx.pname(who.pid)} اختار داقش! 🔥`);endIfDone(G,ctx);return true}
  return""},

 ctl(G,c,d,ctx){const now=ctx.now();
  if(c==="addt"&&(G.ph==="bid"||G.ph==="neg")){if(G.ph==="bid")G.dl+=15000;else G.ndl+=15000;G.x++;ev(G,"الهوست زاد 15 ثانية");return true}
  if(c==="fold"&&G.ph==="bid"){const i=G.ord[G.oi];if(i!=null){doFold(G,i,ctx);nextBid(G,ctx)}return true}
  if(c==="endneg"&&G.ph==="neg"){finishNeg(G,ctx);return true}
  if(c==="skipshow"&&G.ph==="show"){G.show.at=now-6000;G.ph="over";G.at=now;return true}
  if(c==="cancel"&&G.ph!=="over"&&G.ph!=="show"){G.pl.forEach((_,i)=>{const back=(G.fee[i]||0)+(G.bid[i]||0);if(back>0)ctx.add(G.sd[i],back,"مداقش · استرداد",`mdq:${G.gid}:rf${i}`);G.fee[i]=0;G.bid[i]=0});G.pot=0;G.ph="over";G.cx=1;G.at=now;ev(G,"الهوست ألغى اللعبة ورجعت المبالغ");return true}
  return""},

 tick(G,ctx){const now=ctx.now();const gap=now-(G.lt||now);G.lt=now;
  if(gap>1500){G.dl+=gap;if(G.ndl)G.ndl+=gap;Object.values(G.R).forEach(r=>{if(r.dl)r.dl+=gap});if(G.show)G.show.at+=gap}
  if(G.ph==="enter"&&now>=G.dl){/* الرسوم */G.pl.forEach((_,i)=>{const f=Math.min(G.cfg.fee,avail(G,i));G.fee[i]=f;G.pot+=f;if(f>0)ctx.add(G.sd[i],-f,"مداقش · رسوم الدخول",`mdq:${G.gid}:f${i}`)});
   G.pl.forEach((pid,i)=>{if(!G.fee[i]&&G.B){G.st[i]="fold";ev(G,`${ctx.pname(pid)} ما عنده رصيد للدخول، يتفرج هالمرة`)}});
   const D=deck();G.h=G.pl.map((_,i)=>D.slice(i*5,i*5+5));G.ph="deal";G.at=now;G.dl=now+3200;ev(G,`الكل دخل بـ${M$(G.cfg.fee)}! جاري خلط الأوراق…`);return true}
  if(G.ph==="deal"&&now>=G.dl){const R=rnd32(1)[0]%G.pl.length;G.ord=G.pl.map((_,k)=>(R+k)%G.pl.length).filter(i=>G.st[i]!=="fold");if(!G.ord.length){G.ph="over";G.cx=1;G.at=now;return true}G.oi=0;G.ph="bid";G.at=now;G.dl=now+T_BID;G.st[G.ord[0]]="bid";ev(G,`البداية عند ${ctx.pname(G.pl[G.ord[0]])}!`);return true}
  if(G.ph==="bid"&&now>=G.dl){const i=G.ord[G.oi];doFold(G,i,ctx,1);nextBid(G,ctx);return true}
  if(G.ph==="neg"){let ch=false;Object.entries(G.R).forEach(([j,r])=>{if((r.st==="offer"||r.st==="counter")&&r.dl&&now>=r.dl){r.st="hold";r.dl=0;G.st[j]="hold";ch=true}});
   if(now>=G.ndl){finishNeg(G,ctx);return true}return ch}
  if(G.ph==="show"&&now>=G.show.at+T_SHOW){G.ph="over";G.at=now;return true}
  return false},

 render(el,v,api){renderMdq(el,v,api)}
});
function stepOf(f){return Math.max(5,Math.round((+f||DEF.fee)/5/5)*5)}
function capOf(f){return Math.round((+f||DEF.fee)*2)}
function bidLim(G,i){const min=Math.max(G.cfg.step,G.top+G.cfg.step);const max=Math.min(G.cfg.cap,Math.floor(avail(G,i)/G.cfg.step)*G.cfg.step);return{min,max}}
function sums(G,skip){let a=0,r=0;Object.entries(G.R).forEach(([j,x])=>{if(+j===skip)return;if(x.st==="deal")a+=x.amt;else if(x.st==="offer")r+=x.amt});return{a,r}}
function doFold(G,i,ctx,auto){if(i==null)return;G.st[i]="fold";ev(G,`${ctx.pname(G.pl[i])} انسحب${auto?" (انتهى وقته)":""}`)}
function nextBid(G,ctx){const now=ctx.now();G.oi++;
 if(G.oi<G.ord.length){const i=G.ord[G.oi];G.st[i]="bid";G.dl=now+T_BID;G.at=now;return}
 /* انتهت المزايدة */
 const ins=G.pl.map((_,i)=>i).filter(i=>G.st[i]==="in");
 if(!ins.length){/* الكل انسحب: مواجهة بين الكل والطاولة لأقوى ورق */ev(G,"الكل انسحب! الطاولة لأقوى ورق بين اللي دخلوا");startShow(G,ctx,G.pl.map((_,i)=>i).filter(i=>G.fee[i]>0||!G.B),-1);return}
 let B=ins[0];ins.forEach(i=>{if(G.bid[i]>G.bid[B])B=i});G.bet=B;G.st[B]="bet";ev(G,`${ctx.pname(G.pl[B])} صار المراهن بمزايدة ${M$(G.bid[B])}`);
 const opp=ins.filter(i=>i!==B);
 if(!opp.length){/* بقي المراهن لحاله: يفوز مباشرة */startShow(G,ctx,[B],B,1);return}
 G.ph="neg";G.at=now;G.ndl=now+G.cfg.neg*1000;G.R={}}
function endIfDone(G,ctx){const open=G.pl.some((_,i)=>["in","offer","counter","hold"].includes(G.st[i]));if(!open)finishNeg(G,ctx)}
function finishNeg(G,ctx){/* اللي ما اتفق يتحول للمداقشة */G.pl.forEach((_,i)=>{if(["in","offer","counter","hold"].includes(G.st[i])){G.st[i]="dag";(G.R[i]||(G.R[i]={})).st="dag"}});
 const dag=G.pl.map((_,i)=>i).filter(i=>G.st[i]==="dag");ev(G,dag.length?`انتهت المفاوضات: ${n(dag.length)} مداقش`:"انتهت المفاوضات بدون مداقشة");
 startShow(G,ctx,[G.bet,...dag],G.bet,!dag.length)}
function startShow(G,ctx,who,B,direct){const now=ctx.now();
 /* أقوى يد */let best=null,win=[];who.forEach(i=>{const k=evalHand(G.h[i]).key;const c=best?cmpKey(k,best):1;if(c>0){best=k;win=[i]}else if(c===0)win.push(i)});
 const pay=G.pl.map(()=>0);let why="";const P=G.pot;
 if(direct&&B>=0){/* ما فيه مداقش: المراهن يفوز وتنصرف الاتفاقات */win=[B];let a=0;Object.entries(G.R).forEach(([j,r])=>{if(r.st==="deal"){pay[j]+=r.amt;a+=r.amt}});pay[B]+=P-a;why=who.length>1?"ما أحد داقش":"بقي المراهن لحاله"}
 else if(B>=0&&win.length===1&&win[0]===B){let a=0;Object.entries(G.R).forEach(([j,r])=>{if(r.st==="deal"){pay[j]+=r.amt;a+=r.amt}});pay[B]+=P-a;why="المراهن فاز وانصرفت الاتفاقات"}
 else{/* فاز مداقش (أو تعادل): الاتفاقات تنلغي والطاولة للأقوى، والتعادل بالتساوي */const k=win.length||1;win.forEach((i,z)=>{pay[i]+=Math.floor(P/k)+(z<P%k?1:0)});why=win.length>1?"تعادل: الطاولة انقسمت بالتساوي":B>=0?"المراهن خسر وانلغت الاتفاقات":"أقوى ورق أخذ الطاولة"}
 if(win.length>=1&&B>=0&&win.length===1&&win[0]!==B)why=`${CAT[evalHand(G.h[win[0]]).cat]} أقوى من ${CAT[evalHand(G.h[B]).cat]} · انلغت الاتفاقات`;
 G.pay=pay;pay.forEach((p,i)=>{if(p>0)ctx.add(G.sd[i],p,"مداقش · المستحق",`mdq:${G.gid}:p${i}`)});
 G.pl.forEach((_,i)=>{if(win.includes(i))G.st[i]="win";else if(who.includes(i))G.st[i]="lose"});
 G.show={at:now+(direct?0:1200),who:direct?who.slice(0,1):who,win,why,bw:B};G.ph="show";G.at=now;ev(G,direct?`${ctx.pname(G.pl[win[0]])} فاز مباشرة`:"داقــــش! المواجهة بدأت")}

/* ---------------------------------------------------------------- rendering */
function cardHTML(c,cls,big){if(!c)return`<i class="mdc back${big?" big":""}"></i>`;const r=rv(c),s=SU[sv(c)];const f=FACE[r];
 return`<i class="mdc${s[1]?" red":""}${cls?" "+cls:""}${big?" big":""}" data-c="${c}"><b class="mdc-r">${rkT(r)}<em>${s[0]}</em></b>${f?`<img src="img/ui/av_${f}.webp" alt="" class="mdc-f"><span class="mdc-cr" aria-hidden="true">${r===12?"👑":r===11?"🗡️":"👑"}</span>`:`<span class="mdc-pip">${s[0]}</span>`}<b class="mdc-r2">${rkT(r)}<em>${s[0]}</em></b></i>`}
function seatHTML(v,p,i,api){const s=ST[p.st]||ST.wait;const cur=v.cur===i;const R=v.R&&v.R[i];
 return`<div class="mdq-seat st-${p.st}${cur?" cur":""}${i===v.me?" me":""}" data-j="${i}" style="--sc:${s[1]}">
  <div class="mdq-av"><img src="${AVS(p.av)}" alt=""><i class="dot ${p.on?"on":"off"}"></i>${i===v.bet?`<span class="mdq-bb" title="المراهن">🎯</span>`:""}</div>
  <b class="mdq-nm">${esc(p.nm)}${i===v.me?" <small>(أنت)</small>":""}</b>
  <span class="mdq-st">${esc(s[0])}${p.bid?` · ${M$(p.bid)}`:""}</span>
  <span class="mdq-net ${p.net>0?"mup":p.net<0?"mdn":""}">صافي ${p.net>0?G$(p.net):M$(p.net)}</span>
  ${R&&v.me===v.bet&&i!==v.bet?`<span class="mdq-rr">${R.st==="offer"?`عرضك ${M$(R.amt)}`:R.st==="counter"?`يطلب ${M$(R.ask)}`:R.st==="deal"?`متفقين ${M$(R.amt)}`:R.st==="hold"?"معلّق":""}</span>`:""}
  <span class="mdq-fan" aria-hidden="true">${p.st==="fold"||p.st==="deal"?'<i class="mdc back sm out"></i>':'<i class="mdc back sm"></i>'.repeat(5)}</span></div>`}
function panelHTML(v,api,st){const me=v.me;if(me<0)return`<div class="mdq-pn spec">👀 تتفرج على الطاولة</div>`;
 if(v.ph==="enter"||v.ph==="deal")return`<div class="mdq-pn"><h4>${v.ph==="enter"?`الكل دخل بـ${M$(v.cfg.fee)}!`:"شوف ورقك زين!"}</h4></div>`;
 if(v.ph==="bid"){if(v.cur!==me){const c=v.pl[v.cur];return`<div class="mdq-pn"><h4>الدور عند ${esc(c?c.nm:"")}</h4><p>آخر مزايدة ${M$(v.top)}</p></div>`}
  const step=v.cfg.step,min=v.lim?v.lim.min:Math.max(step,v.top+step);const mx=v.lim?v.lim.max:v.cfg.cap;const val=Math.max(min,Math.min(st.amt||min,mx));st.amt=val;
  const can=mx>=min;
  return`<div class="mdq-pn turn"><h4><i class="wv"></i>دورك<i class="wv"></i></h4><p>آخر مزايدة ${M$(v.top)} · رسوم دخولك ${M$(v.pl[me].fee)}</p>
   <div class="mdq-step"><button type="button" data-amt="-1" aria-label="أنقص"${!can||val<=min?" disabled":""}>−</button><b>${M$(val)}</b><button type="button" data-amt="1" aria-label="زد"${!can||val>=mx?" disabled":""}>+</button></div>
   ${can?"":`<small class="mdq-why">رصيدك ما يكفي لأقل مزايدة (${M$(min)})</small>`}
   <div class="mdq-act"><button type="button" class="mdq-b gold" data-do="bid"${can?"":" disabled"}>زايد</button><button type="button" class="mdq-b blue" data-do="fold">انسحب</button></div></div>`}
 if(v.ph==="neg"){if(me===v.bet){const sel=st.j!=null&&v.pl[st.j]&&st.j!==me?st.j:null;const R=sel!=null?(v.R[sel]||{st:"none"}):null;
   let box=`<p class="mdq-hint">اضغط على أي لاعب على الطاولة عشان تفاوضه</p>`;
   if(sel!=null){const p=v.pl[sel];const open=["in","offer","counter","hold"].includes(p.st);const left=v.left+(R.st==="offer"?R.amt:0);const val=Math.max(v.cfg.step,Math.min(st.oa||Math.min(left,v.cfg.step*2),left));st.oa=val;
    box=`<div class="mdq-of"><b>${esc(p.nm)}</b> <small>دخل بـ${M$(p.fee+p.bid)}</small>
    ${R.st==="counter"?`<p class="mdq-ask">${esc(p.nm)} يقول: أبي <b>${M$(R.ask)}</b> وأنزل ورقي</p><div class="mdq-act"><button type="button" class="mdq-b green" data-ng="take">تم لك ${M$(R.ask)}</button></div>`:""}
    ${open?`<div class="mdq-step sm"><button type="button" data-oa="-1"${val<=v.cfg.step?" disabled":""}>−</button><b>${M$(val)}</b><button type="button" data-oa="1"${val>=left?" disabled":""}>+</button></div>
    <div class="mdq-act"><button type="button" class="mdq-b gold" data-ng="offer"${left<=0?" disabled":""}>${R.st==="offer"||R.st==="counter"?"أغير عرضي":"أرسل العرض"}</button><button type="button" class="mdq-b blue" data-ng="hold"${R.st==="offer"||R.st==="counter"?"":" disabled"}>برجع لك بعدين</button><button type="button" class="mdq-b red" data-ng="dag">داقش</button></div>`:`<p>قراره ثابت: ${esc((ST[p.st]||ST.wait)[0])}</p>`}</div>`}
   return`<div class="mdq-pn neg"><div class="mdq-bud"><span>الميزانية <b>${M$(v.budget)}</b></span><span>اتفاقات <b>${M$(v.agreed)}</b></span><span>عروض <b>${M$(v.resv)}</b></span><span>المتبقي <b>${M$(v.left)}</b></span></div>${box}</div>`}
  const p=v.pl[me];const R=v.R&&v.R[me];const B=v.pl[v.bet];
  if(!["in","offer","counter","hold"].includes(p.st))return`<div class="mdq-pn"><h4>${p.st==="deal"?`تم الاتفاق 🤝 بانتظار نتيجة المراهن`:p.st==="dag"?"اخترت داقش! 🔥 استعد للمواجهة":p.st==="fold"?"انسحبت… تابع للنهاية":""}</h4>${p.st==="deal"&&R?`<p>الاتفاق ${M$(R.amt)} ينصرف لك إذا فاز ${esc(B.nm)}، وينلغي إذا خسر</p>`:""}</div>`;
  if(R&&R.st==="offer"){const val=Math.max(R.amt+v.cfg.step,Math.min(st.ca||R.amt+v.cfg.step,v.budget));st.ca=val;
   return`<div class="mdq-pn turn"><h4>${esc(B.nm)} يفاوضك!</h4><p class="mdq-ask">أعطيك <b>${M$(R.amt)}</b> وتنزل ورقك، وش قلت؟</p>
    <div class="mdq-act"><button type="button" class="mdq-b green" data-ng="accept">موافق بنزل ورقي</button><button type="button" class="mdq-b red" data-ng="dag">داقش</button></div>
    <div class="mdq-step sm"><button type="button" data-ca="-1"${val<=R.amt+v.cfg.step?" disabled":""}>−</button><b>${M$(val)}</b><button type="button" data-ca="1"${val>=v.budget?" disabled":""}>+</button></div><div class="mdq-act"><button type="button" class="mdq-b gold" data-ng="counter"${R.amt>=v.budget?" disabled":""}>لا، أبي أكثر</button></div></div>`}
  return`<div class="mdq-pn"><h4>${R&&R.st==="counter"?"طلبك وصل للمراهن… ننتظر رده":R&&R.st==="hold"?`${esc(B.nm)} قال: برجع لك بعدين`:`${esc(B.nm)} المراهن يفاوض…`}</h4><p>تقدر تداقشه الحين إذا واثق من ورقك</p><div class="mdq-act"><button type="button" class="mdq-b red" data-ng="dag">داقش 🔥</button></div></div>`}
 return""}
function showHTML(v,api){const S=v.show;if(!S)return"";
 return`<div class="mdq-show n${S.who.length}"><h3 class="mdq-dg">${S.who.length>1?"داقــــش!":"فوز مباشر"}</h3><div class="mdq-sh">${S.who.map((i,z)=>{const p=v.pl[i];const w=S.win.includes(i);const g=glow(S.hands[z]);
  return`<div class="mdq-shp${w?" win":""}" data-i="${i}"><div class="mdq-shh"><img src="${AVS(p.av)}" alt=""><b>${esc(p.nm)}</b>${i===S.bw?'<span class="mdq-bb">🎯 المراهن</span>':""}</div><div class="mdq-cards">${S.hands[z].map((c,k)=>`<span class="mfl" style="--d:${k<4?k*550:3300}ms">${cardHTML(c,g.cls[c])}</span>`).join("")}</div><em class="mdq-cat">${CAT[S.cats[z]]}</em>${v.pay?`<strong class="mdq-pay">${v.pay[i]>0?G$(v.pay[i]):M$(0)}</strong>`:""}</div>`}).join(`<i class="mdq-vs">VS</i>`)}</div><p class="mdq-why" data-why>${esc(S.why)}</p></div>`}
function resHTML(v){if(!v.pay)return"";return`<div class="mdq-res"><h4>${v.cx?"انلغت اللعبة":"انتهت مداقش!"}</h4><table><thead><tr><th>اللاعب</th><th>الدخول</th><th>المزايدة</th><th>المستحق</th><th>الصافي</th>${v.pl.some(p=>p.b0!=null)?"<th>الرصيد</th>":""}</tr></thead><tbody>${v.pl.map((p,i)=>{const net=v.pay[i]-p.fee-p.bid;return`<tr class="${net>0?"mup":net<0?"mdn":""}"><td><img src="${AVS(p.av)}" alt=""> ${esc(p.nm)}</td><td>${M$(p.fee)}</td><td>${M$(p.bid)}</td><td>${M$(v.pay[i])}</td><td><b>${net>0?G$(net):M$(net)}</b></td>${p.b0!=null?`<td>${M$(p.b0)} ← ${M$(Math.max(0,p.b0+net))}</td>`:""}</tr>`}).join("")}</tbody></table></div>`}
function renderMdq(el,v,api){const st=el._st||(el._st={});st.v=v;st.api=api;bind(el);
 if(!v||!v.ph){el.innerHTML='<div class="act"><p class="muted">…</p></div>';return}
 const me=v.me;if(st.ph!==v.ph){st.ph=v.ph;st.dq="";st.amt=0}
 const tm=v.ph==="bid"?v.dl:v.ph==="neg"?v.ndl:0;
 const g=v.hand?glow(v.hand):null;const showing=v.ph==="show";
 const hand=v.hand?`<div class="mdq-hand${["fold","deal"].includes(v.pl[me].st)?" out":""}">${v.hand.slice().sort((a,b)=>{const ea=g.e.groups.indexOf(rv(a)),eb=g.e.groups.indexOf(rv(b));return (ea<0?9:ea)-(eb<0?9:eb)||rv(b)-rv(a)}).map(c=>`<button type="button" class="mdq-cb" data-zoom="${c}" aria-label="كبّر الورقة">${cardHTML(c,g.cls[c])}</button>`).join("")}</div><div class="mdq-cat-me">قوة ورقك: <b>${CAT[v.cat]}</b></div>`:"";
 const key=JSON.stringify([v.ph,v.cur,v.top,v.pot,v.bet,v.pl.map(p=>[p.st,p.on,p.bid,p.net]),v.R,v.left,v.hand,!!v.show,v.pay,v.ev.length,v.x,st.amt,st.j,st.oa,st.ca,st.zoom,v.cx]);
 if(el._k!==key){el._k=key;
  /* حدود المزايدة للاعب صاحب الدور: نحسبها من الرصيد المتاح اللي يطلع بالحقل */
  el.innerHTML=`<div class="mdq ph-${v.ph}${me>=0?" is-pl":" is-sp"}">
  <div class="mdq-hd"><div class="mdq-logo"><b>مداقش</b><small>التوزيعة 1</small></div><div class="mdq-meta">${tm?`<span class="mdq-tm" data-tm>⏱ <b>--</b></span>`:""}<span class="mdq-pot">🪙 المجموع: <b>${M$(v.pot)}</b></span></div></div>
  <div class="mdq-table"><div class="mdq-seats" style="--n:${v.pl.length-(me>=0?1:0)}">${(()=>{let k=0;return v.pl.map((p,i)=>i===me?"":seatHTML(v,p,i,api).replace('style="--sc:',`style="--k:${k++};--sc:`)).join("")})()}</div>
   <div class="mdq-center"><i class="mdq-chips" aria-hidden="true"></i><span>التوزيعة 1</span><b class="mdq-cp">${M$(v.pot)}</b>${v.bet>=0?`<span class="mdq-tag">🎯 ${esc(v.pl[v.bet].nm)} المراهن${v.ph==="neg"&&me!==v.bet&&v.R&&v.R[me]&&v.R[me].st==="offer"?" · يفاوضك":""}</span>`:v.ph==="bid"&&v.pl[v.cur]?`<span class="mdq-tag">الدور: ${esc(v.pl[v.cur].nm)} · آخر مزايدة ${M$(v.top)}</span>`:""}</div>
   ${showing?showHTML(v,api):""}</div>
  ${me>=0?`<div class="mdq-mine">${seatHTML(v,v.pl[me],me,api)}${hand}</div>`:""}
  <div class="mdq-dock">${v.ph==="over"?resHTML(v):panelHTML(v,api,st)}</div>
  <ul class="mdq-ev" aria-label="الأحداث">${v.ev.slice().reverse().map(x=>`<li>${esc(x)}</li>`).join("")}</ul>
  ${st.zoom&&v.hand&&v.hand.includes(st.zoom)?`<div class="mdq-zoom" data-unzoom>${cardHTML(st.zoom,g.cls[st.zoom],1)}</div>`:""}
  </div>`;
  if(v.ph==="show"&&st.shk!==v.show.at){st.shk=v.show.at;try{api.sfx.roll&&api.sfx.roll(1)}catch(e){}setTimeout(()=>{try{(v.show.win.includes(me)?api.sfx.win:api.sfx.ok)?.call(api.sfx)}catch(e){}if(v.show.win.includes(me)&&window.confetti)try{confetti()}catch(e){}},5200)}
  if(v.ph==="deal"&&st.dk!==v.dl){st.dk=v.dl;try{(api.sfx.shuffle||api.sfx.coin).call(api.sfx)}catch(e){}}
  {const nd=v.pl.filter(p=>p.st==="dag").length;if(st.ndg!=null&&nd>st.ndg&&v.ph!=="show"&&v.ph!=="over")try{api.sfx.dagash&&api.sfx.dagash()}catch(e){}st.ndg=nd}
 }
 tickUI(el)}
function tickUI(el){clearInterval(el._ti);const run=()=>{const st=el._st;if(!st||!el.isConnected){clearInterval(el._ti);return}const v=st.v,api=st.api;
  const t=el.querySelector("[data-tm] b");if(t){const end=v.ph==="bid"?v.dl:v.ndl;const s=Math.max(0,Math.ceil((end-api.now())/1000));const mm=Math.floor(s/60),ss=s%60;t.textContent=`${mm}:${String(ss).padStart(2,"0")}`;t.parentNode.classList.toggle("hot",s<=5)}
  if((v.ph==="show"||v.ph==="over")&&v.show){const sh=el.querySelector(".mdq-show");if(sh){const e0=v.ph==="over"?99999:api.now()-v.show.at;sh.classList.toggle("go",e0>-200);sh.classList.toggle("lit",e0>4000);sh.classList.toggle("done",e0>5000);let nf=0;sh.querySelectorAll(".mfl").forEach(f=>{const on=e0>=parseInt(f.style.getPropertyValue("--d"));if(on&&!f.classList.contains("on")&&e0<6000)nf++;f.classList.toggle("on",on)});if(nf)try{api.sfx.card&&api.sfx.card()}catch(e){}}}};run();el._ti=setInterval(run,200)}
function bind(el){if(el._mdqB)return;el._mdqB=1;
 el.addEventListener("click",e=>{const st=el._st;if(!st||!st.v)return;const v=st.v,api=st.api,step=v.cfg.step;const rr=()=>{el._k="";renderMdq(el,v,api)};
  const z=e.target.closest("[data-zoom]");if(z){st.zoom=z.dataset.zoom;rr();return}
  if(e.target.closest("[data-unzoom]")){st.zoom="";rr();return}
  const a=e.target.closest("[data-amt]");if(a){st.amt=(st.amt||0)+step*(+a.dataset.amt);rr();return}
  const oa=e.target.closest("[data-oa]");if(oa){st.oa=(st.oa||0)+step*(+oa.dataset.oa);rr();return}
  const ca=e.target.closest("[data-ca]");if(ca){st.ca=(st.ca||0)+step*(+ca.dataset.ca);rr();return}
  const d=e.target.closest("[data-do]");if(d){const b=d;b.disabled=true;if(d.dataset.do==="bid")api.send("bid",st.amt);else api.send("fold",1);return}
  const ng=e.target.closest("[data-ng]");if(ng){const k=ng.dataset.ng;if(k==="dag"&&st.dq!==String(st.j)){st.dq=String(st.j);ng.textContent="متأكد؟ اضغط مرة ثانية 🔥";ng.classList.add("sure");return}st.dq="";
   if(v.me===v.bet){if(st.j==null)return;api.send(k,{j:st.j,a:st.oa})}else api.send(k,k==="counter"?st.ca:1);return}
  const seat=e.target.closest(".mdq-seat[data-j]");if(seat&&v.ph==="neg"&&v.me===v.bet){const j=+seat.dataset.j;if(j!==v.me){st.j=j;st.oa=0;rr()}}})}
})();
