/* =====================================================================
   اللعبة الأولى: مين يفهم ذوقي؟
   اللاعب الأول يوزّع 6 بلوكات (4 بالكثير في كل خيار) على ذوقه بالسر، وزميله يتوقع التوزيع.
   كل بلوك مطابق (بالعدد في كل خيار) = 10 نقاط. الكشف سينمائي يتحكم فيه الهوست.
   ===================================================================== */
(function(){
"use strict";
const N=window.NET,X=window.TFH;if(!N||!X)return;
const {esc,n,TC,teamName,sleep}=N;
const K=6,MAX=4;
/* r99: المبالغ بالدولار من تسعيرة الموقع */
const M$=p=>{const T=window.TFH_MONEY;const r=T?T.rate("taste"):1;const v=Math.round((+p||0)*r);return T?T.fmt(v):String(v)};
const EXTRA=[["ما هي رياضتك المفضلة","كرة القدم","السباحة","كرة السلة","التنس"]];
const QS=()=>[...EXTRA,...(X.TQ||[])];
const SEQ=[[1,"q"],[1,"lead"],[1,"follow"],[1,"cmp"],[1,"pts"],[0,"q"],[0,"lead"],[0,"follow"],[0,"cmp"],[0,"pts"],[-1,"final"]];
const ST=["q","lead","follow","cmp","pts"];
const STEP_T={q:"اعرض السؤال",lead:"اعرض توزيع اللاعب الأول",follow:"اعرض توقع زميله",cmp:"قارن التوزيعين",pts:"اعرض النقاط",final:"اعرض المقارنة النهائية"};
const DUR={q:2600,lead:3600,follow:3600,cmp:6200,pts:3200,final:6000};
const shuffle=a=>{a=a.slice();for(let i=a.length-1;i>0;i--){const j=Math.floor(Math.random()*(i+1));[a[i],a[j]]=[a[j],a[i]]}return a};
const valid=d=>Array.isArray(d)&&d.length===4&&d.every(x=>Number.isInteger(x)&&x>=0&&x<=MAX)&&d.reduce((a,b)=>a+b,0)===K;
const matchOf=(a,b)=>a.map((v,i)=>Math.min(v,b[i]));

function pickPair(G,ctx,t){if(G.one){G.pair[t]=[ctx.team(1-t)[0].pid,ctx.team(t)[0].pid];return}const ps=ctx.team(t).map(p=>p.pid);let [a,b]=G.pair[t]||[];if(!ps.includes(a))a=null;if(!ps.includes(b)||b===a)b=null;
 const rest=ps.filter(x=>x!==a&&x!==b);if(!a)a=rest.shift()||null;if(!b)b=rest.shift()||null;G.pair[t]=[a,b]}
function newRound(G,ctx){G.q=G.deck[G.r%G.deck.length];G.ans={0:{a:null,b:null},1:{a:null,b:null}};G.ph="ans";G.rv={i:-1,at:0};G.tot={0:null,1:null};[0,1].forEach(t=>pickPair(G,ctx,t))}
function revStage(G,t){/* index of reached step for team t, -1 if none */if(G.ph==="ans")return -1;let s=-1;for(let i=0;i<=G.rv.i&&i<SEQ.length;i++){if(SEQ[i][0]===t)s=ST.indexOf(SEQ[i][1])}if(G.rv.i>=SEQ.length-1||G.ph!=="rev")s=4;return s}
function step(G){return G.rv.i>=0&&G.rv.i<SEQ.length?SEQ[G.rv.i]:null}
function advance(G,ctx){if(G.ph!=="rev")return"مو وقت الكشف";if(G.rv.i>=SEQ.length-1){G.ph="fin";return true}
 G.rv.i++;G.rv.at=ctx.now();const[t,s]=SEQ[G.rv.i];
 if(s==="pts"){const a=G.ans[t].a,b=G.ans[t].b,tot=matchOf(a,b).reduce((x,y)=>x+y,0);G.tot[t]=tot;
  if(ctx.add(t,tot*10,`مين يفهم ذوقي · السؤال ${n(G.r+1)}`,`ts:${G.k}:${G.r}:${t}`)){G.added[G.r]=G.added[G.r]||{};G.added[G.r][t]=tot*10}}
 if(s==="final")G.ph="rev";return true}
function teamStatus(G,ctx,t){const[a,b]=G.pair[t],A=G.ans[t];
 return[{pid:a,sd:t,r:"اللاعب الأول",x:A.a?"ثبّت ذوقه ✓":"يوزّع ذوقه…",ok:!!A.a,now:!A.a},{pid:b,sd:t,r:G.one?"يتوقع ذوق خصمه":"يتوقع ذوق زميله",x:A.b?"ثبّت توقعه ✓":A.a?"يتوقع الآن…":G.one?"ينتظر خصمه":"ينتظر زميله",ok:!!A.b,now:!!A.a&&!A.b}]}
function phaseText(G){if(G.ph==="ans")return`السؤال ${n(G.r+1)} من ${n(G.rounds)} · الإجابات`;if(G.ph==="ready")return"الكل ثبّت · جاهز للكشف";if(G.ph==="rev"){const s=step(G);return s?`الكشف · ${s[0]<0?"المقارنة النهائية":teamName(s[0])}`:"الكشف"}if(G.ph==="fin")return"انتهى كشف السؤال";return"انتهت اللعبة"}

N.reg({
 id:"taste",title:"مين يفهم ذوقي؟",skin:"gx-taste",
 how:"لكل فريق لاعبين: <b>الأول</b> يوزّع <b>6 بلوكات</b> على ذوقه بالسر (بالكثير <b>4</b> في الخيار الواحد)، و<b>الثاني</b> يتوقع توزيعه من جهازه. كل بلوك مطابق = 10 نقاط (من 60). ما ينكشف شي إلا لما يخلص الفريقين، والكشف أنت تتحكم فيه.",
 defaults:ctx=>({rounds:2,a0:"",b0:"",a1:"",b1:""}),
 setupHTML(o,ctx){const sel=(t,k,lab)=>{const ps=ctx.team(t);return`<label class="nx-sel" style="--tc:${TC[t]}"><span>${lab}</span><select data-opt="${k}${t}"><option value="">تلقائي</option>${ps.map(p=>`<option value="${esc(p.pid)}"${o[k+t]===p.pid?" selected":""}>${esc(p.name)}</option>`).join("")}</select></label>`};
  return`<div class="nx-opts"><b>عدد الجولات</b><span>جولتين، وتتبدّل الأدوار في الثانية (كل بلوك مطابق ${M$(10)}، أعلى شي ${M$(60)} للجولة و${M$(120)} للعبة)</span></div>
  <div class="nx-pairs">${[1,0].map(t=>`<div class="nx-pair" style="--tc:${TC[t]}"><b>${esc(teamName(t))}</b>${sel(t,"a","اللاعب الأول (يحط ذوقه)")}${sel(t,"b","اللاعب الثاني (يتوقع)")}</div>`).join("")}</div><p class="muted nx-small">كل سؤال تتبدّل الأدوار تلقائيًا، وإذا الفريق ٣ أو ٤ تدور الأدوار على الكل، والباقين يتابعون من شاشاتهم.</p>`},
 check(ctx,o){for(const t of [0,1]){if(!ctx.team(t).length||(ctx.team(t).length<2&&ctx.team(1-t).length>1))return`${teamName(t)} يحتاج لاعبين اثنين على الأقل`;if(o["a"+t]&&o["a"+t]===o["b"+t])return`اختار لاعبين مختلفين في ${teamName(t)}`}return""},
 init(ctx,o){const big=Math.max(ctx.team(0).length,ctx.team(1).length),one=big<2?1:0;const G={one,rounds:big>2?3:2,r:0,deck:shuffle(QS().map((_,i)=>i)),pair:{0:[o.a0||null,o.b0||null],1:[o.a1||null,o.b1||null]},added:{},auto:false};newRound(G,ctx);return G},
 view(G,who,ctx){
  const q=QS()[G.q]||["؟","","","",""];
  const base={one:G.one,phase:phaseText(G),r:G.r,rounds:G.rounds,K,ph:G.ph,
   board:[1,0].map(t=>({t,st:teamStatus(G,ctx,t).map(s=>({nm:ctx.pname(s.pid),r:s.r,x:s.x,ok:s.ok,now:s.now}))}))};
  /* reveal data: answers are sent only once their step is reached */
  if(G.ph!=="ans"&&G.ph!=="ready"){const s=step(G);base.rev={i:G.rv.i,at:G.rv.at,t:s?s[0]:-1,s:s?s[1]:"final",q:q[0],o:q.slice(1),auto:G.auto,
    teams:[0,1].map(t=>{const k=revStage(G,t),A=G.ans[t],P=G.pair[t];return{k,lead:ctx.pname(P[0]),follow:ctx.pname(P[1]),a:k>=1?A.a:null,b:k>=2?A.b:null,tot:k>=3?G.tot[t]!=null?G.tot[t]:matchOf(A.a,A.b).reduce((x,y)=>x+y,0):null}})};
   base.last=G.r>=G.rounds-1}
  if(G.ph==="over")base.final=true;
  if(who.role==="host"){
   base.status=[1,0].flatMap(t=>teamStatus(G,ctx,t));
   base.secret=`<p class="nx-q">السؤال الحالي: <b>${esc(q[0])}؟</b></p><p class="muted nx-small">الإجابات محفوظة بسرية وما تنكشف إلا وقت الكشف.</p>`;
   const all=[0,1].every(t=>G.ans[t].a&&G.ans[t].b);
   const s=step(G),nx=G.rv.i+1<SEQ.length?SEQ[G.rv.i+1]:null;
   base.ctl=G.ph==="ans"||G.ph==="ready"?[{c:"reveal",t:all?"🎬 ابدأ الكشف":"🎬 ابدأ الكشف (بانتظار التثبيت)",off:!all},...(G.one?[]:[1,0]).map(t=>({c:"swap",d:t,t:`⇄ بدّل أدوار ${teamName(t)}`,ghost:true,off:!!(G.ans[t].a||G.ans[t].b)}))]
    :G.ph==="rev"?[{c:"next",t:nx?`▶ ${STEP_T[nx[1]]}${nx[0]>=0?" · "+teamName(nx[0]):""}`:"▶ إنهاء الكشف"},{c:"auto",t:G.auto?"⏸ أوقف التشغيل التلقائي":"⏩ تشغيل تلقائي",ghost:true}]
    :G.ph==="fin"?[{c:"nextq",t:G.r>=G.rounds-1?"🏁 اعرض النتيجة النهائية":"⏭ السؤال التالي"}]:[];
   return base}
  /* players & spectators */
  if(who.role==="player"&&G.one&&(who.side===0||who.side===1)){/* 1 ضد 1: أول شي ذوقك، بعدها تتوقع ذوق خصمك */
   const t=who.side,mine=G.ans[1-t],his=G.ans[t],op=ctx.pname(G.pair[t][0]);base.myTeam=t;base.myRole=mine.a?"follow":"lead";
   if(G.ph==="ans")base.me=!mine.a?{m:"edit",q:q[0],o:q.slice(1),x:"وزّع بلوكاتك الست على ذوقك الحقيقي (4 بالكثير في كل خيار)"}:!his.a?{m:"hold",x:`${op} يحط ذوقه الآن… بعدها تتوقعه`}:his.b?{m:"wait",mine:his.b,x:"ثبّت توقعك ✓ ننتظر خصمك"}:{m:"edit",q:q[0],o:q.slice(1),x:`توقّع كيف وزّع ${op} بلوكاته`}}
  else if(who.role==="player"){const t=who.side,P=G.pair[t]||[];const role=P[0]===who.pid?"lead":P[1]===who.pid?"follow":"";base.myRole=role;base.myTeam=t;
   if(G.ph==="ans"&&role){const A=G.ans[t];
    if(role==="lead")base.me=A.a?{m:"wait",mine:A.a,x:"ثبّت ذوقك بالسر ✓ ننتظر زميلك والفريق الثاني"}:{m:"edit",q:q[0],o:q.slice(1),x:"وزّع بلوكاتك الست على ذوقك الحقيقي (4 بالكثير في كل خيار)"};
    else base.me=!A.a?{m:"hold",x:`${ctx.pname(P[0])} يحط ذوقه الآن… أول ما يثبّت يطلع لك السؤال`}:A.b?{m:"wait",mine:A.b,x:"ثبّت توقعك ✓ ننتظر الفريق الثاني"}:{m:"edit",q:q[0],o:q.slice(1),x:`توقّع كيف وزّع ${ctx.pname(P[0])} بلوكاته`}}}
  return base},
 act(G,who,a,d,ctx){
  if(a!=="lock")return"إجراء غير معروف";if(G.ph!=="ans")return"انتهى وقت الإجابة";
  const t=who.side;if(t!==0&&t!==1)return"المتفرج ما يقدر يجاوب";const P=G.pair[t],A=G.ans[t];
  if(!valid(d))return`لازم تستخدم ${n(K)} بلوكات بالضبط، وبالكثير ${n(MAX)} في الخيار الواحد`;
  if(G.one){const M=G.ans[1-t];if(!M.a){M.a=d.slice();ctx.log(`${who.name} ثبّت ذوقه`,"act")}else if(!A.a)return"انتظر خصمك يثبّت أول";else if(A.b)return"ثبّتت توقعك من قبل";else{A.b=d.slice();ctx.log(`${who.name} ثبّت توقعه`,"act")}}
  else if(P[0]===who.pid){if(A.a)return"ثبّتت إجابتك من قبل";A.a=d.slice();ctx.log(`${who.name} ثبّت ذوقه (${teamName(t)})`,"act")}
  else if(P[1]===who.pid){if(!A.a)return"انتظر زميلك يثبّت أول";if(A.b)return"ثبّتت توقعك من قبل";A.b=d.slice();ctx.log(`${who.name} ثبّت توقعه (${teamName(t)})`,"act")}
  else return"مو دورك في هذا السؤال";
  if([0,1].every(t=>G.ans[t].a&&G.ans[t].b))G.ph="ready";
  return true},
 ctl(G,c,d,ctx){
  if(c==="reveal"){if(!(G.ph==="ans"||G.ph==="ready"))return"";if(![0,1].every(t=>G.ans[t].a&&G.ans[t].b))return"لازم الفريقين يثبّتون أول";G.ph="rev";G.rv={i:-1,at:0};return advance(G,ctx)}
  if(c==="next")return advance(G,ctx);
  if(c==="auto"){G.auto=!G.auto;if(G.auto)G.rv.at=Math.min(G.rv.at,ctx.now());return true}
  if(c==="swap"){const t=+d;if(G.one)return"";if(G.ph!=="ans"||G.ans[t].a||G.ans[t].b)return"ما تقدر تبدّل بعد ما أحد ثبّت";G.pair[t]=[G.pair[t][1],G.pair[t][0]];return true}
  if(c==="nextq"){if(G.ph!=="fin")return"";if(G.r>=G.rounds-1){G.ph="over";G.auto=false;return true}G.r++;if(!G.one)[0,1].forEach(t=>{const p=G.pair[t],L=ctx.team(t).map(x=>x.pid),i=L.indexOf(p[1]);G.pair[t]=i<0||L.length<2?[p[1],p[0]]:[p[1],L[(i+1)%L.length]]});newRound(G,ctx);return true}
  if(c==="redo"){/* restart current question: undo its points */const ad=G.added[G.r]||{};[0,1].forEach(t=>{if(ad[t]){ctx.add(t,-ad[t],"إعادة السؤال");delete N.H.sv.keys[`ts:${G.k}:${G.r}:${t}`]}});delete G.added[G.r];G.auto=false;newRound(G,ctx);ctx.log("الهوست أعاد السؤال","sys");return true}
  return""},
 tick(G,ctx){/* ما تعلق اللعبة: بعد دقيقتين ونص بدون ما يكمّلون، اللي ما ثبّت ينحسب له صفر ونكشف */
  if(G.ph==="ans"){const now=ctx.now();if(!G.adl){G.adl=now+150000;return true}if(now>=G.adl){G.adl=0;[0,1].forEach(t=>{const A=G.ans[t];if(!A.a)A.a=[0,0,0,0];if(!A.b)A.b=[0,0,0,0]});ctx.log("خلص الوقت: اللي ما ثبّت انحسب له صفر","sys");G.ph="ready";return true}return false}else if(G.adl)G.adl=0;
  if(G.ph!=="rev"||!G.auto)return false;const s=step(G);const d=s?DUR[s[1]]:1500;if(ctx.now()-G.rv.at>d+900){advance(G,ctx);if(G.ph==="fin")G.auto=false;return true}return false},
 onKick(G,pid,ctx){[0,1].forEach(t=>{if(G.ph==="ans"&&G.pair[t].includes(pid)&&!G.ans[t].a)pickPair(G,ctx,t)})},

 /* ---------------------------------------------------------- rendering */
 render(el,v,api){
  if(!v||!v.ph){el.innerHTML='<div class="act"><p class="muted">…</p></div>';return}
  const st=el._st||(el._st={});
  if(v.final){const key="over";if(st.key!==key){st.key=key;el.innerHTML=finalHTML(v,api,true);burst(el,v,api)}return}
  if(v.rev){renderReveal(el,v,api,st);return}
  const me=v.me;
  const key=`${v.r}:${me?me.m:"-"}:${v.myRole||""}`;
  if(me&&me.m==="edit"){if(st.key!==key){st.key=key;st.cur=[0,0,0,0];st.locked=false;el.innerHTML=editHTML(v,api);bindEdit(el,v,api)}else if(!st.locked)paintBoard(el,v);return}
  if(st.key!==key){st.key=key;el.innerHTML=waitHTML(v,api)}else{const w=el.querySelector(".tsx-wait");if(w)w.outerHTML=waitInner(v,api)}paintBoard(el,v)}
});

/* ---------------- views ---------------- */
function boardHTML(v){return`<div class="tsx-board">${v.board.map(b=>`<div class="tsx-tm" style="--tc:${TC[b.t]}"><b>${esc(teamName(b.t))}</b>${b.st.map(s=>`<span class="${s.ok?"ok":s.now?"now":""}"><i>${esc(s.nm)}</i><small>${esc(s.x)}</small></span>`).join("")}</div>`).join("")}</div>`}
function paintBoard(el,v){const b=el.querySelector(".tsx-board");if(b)b.outerHTML=boardHTML(v)}
function headK(v,api){const t=api.role==="player"&&(v.myTeam===0||v.myTeam===1)?v.myTeam:null;return`<span class="k">السؤال ${n(v.r+1)} من ${n(v.rounds)}${t!=null?" · "+esc(api.teamName(t)):""}</span>`}
function waitInner(v,api){const me=v.me;let h;
 if(me&&me.m==="wait")h=`<div class="tsx-wait ok"><div class="tsx-lockd">🔒</div><h3>${esc(me.x)}</h3>${mini(me.mine)}</div>`;
 else if(me&&me.m==="hold")h=`<div class="tsx-wait"><div class="bob"><i></i><i></i><i></i><i></i></div><h3>${esc(me.x)}</h3><p class="muted">ما تقدر تشوف السؤال قبل دورك</p></div>`;
 else h=`<div class="tsx-wait"><div class="bob"><i></i><i></i><i></i><i></i></div><h3>${api.role==="spec"?"اللاعبين يجاوبون بالسر…":api.host?"اللاعبين يجاوبون من أجهزتهم…":"الدور على غيرك في هذا السؤال"}</h3><p class="muted">الإجابات سرية، وتنكشف كلها مع بعض بعد ما يخلص الفريقين</p></div>`;
 return h}
function mini(a){if(!a)return"";return`<div class="tsx-mini">${a.map(x=>`<span>${Array.from({length:MAX},(_,i)=>`<i class="${i<x?"f":""}"></i>`).join("")}</span>`).join("")}</div><small class="muted">توزيعك (يشوفه غيرك وقت الكشف بس)</small>`}
function waitHTML(v,api){return`<div class="act tsx">${headK(v,api)}${waitInner(v,api)}${boardHTML(v)}</div>`}
function editHTML(v,api){const me=v.me;
 return`<div class="act tsx tsx-ed">${headK(v,api)}<div class="bigq">${esc(me.q)}؟</div><h3>${esc(me.x)}</h3>
 <div class="tsx-tray">${Array.from({length:K},(_,i)=>`<i class="blk2 tb" data-tb="${i}" aria-hidden="true"></i>`).join("")}<small>اسحب البلوك على الخيار، أو اضغط على الخيار · بالكثير ${n(MAX)} في كل خيار</small></div>
 <div class="opts">${me.o.map((o,i)=>`<div class="opt2" data-o="${i}"><h4>${esc(o)}</h4><div class="stack">${Array.from({length:MAX},(_,j)=>`<i class="blk2 e" data-j="${j}"></i>`).join("")}</div><b class="tsx-n" dir="ltr">0</b><div class="pm"><button type="button" data-d="${i}" data-s="1" aria-label="زد بلوك على ${esc(o)}">+</button><button type="button" data-d="${i}" data-s="-1" aria-label="أنقص بلوك من ${esc(o)}" disabled>−</button></div></div>`).join("")}</div>
 <div class="left">باقي ${n(K)} بلوكات</div><button class="btn" type="button" data-lock disabled>🔒 ثبّت ${v.myRole==="lead"?"ذوقي":"توقعي"}</button>${boardHTML(v)}</div>`}
function bindEdit(el,v,api){el._st.api=api;el._st.edit=true;
 if(el._tsxB){edPaint(el);return}el._tsxB=1;
 const S=()=>el._st&&el._st.edit?el._st:null;
 const sum=()=>S().cur.reduce((a,b)=>a+b,0);
 const paint=()=>edPaint(el);
 const add=(i,dv,card)=>{const st=S();if(!st||st.locked)return;const api=st.api;const left=K-sum();if(dv>0&&(!left||st.cur[i]>=MAX)){api.sfx.deny&&api.sfx.deny();if(card){card.classList.remove("shk");void card.offsetWidth;card.classList.add("shk")}return}if(dv<0&&!st.cur[i])return;st.cur[i]+=dv;dv>0?api.sfx.blkUp&&api.sfx.blkUp(st.cur[i]):api.sfx.blkDn&&api.sfx.blkDn();paint();
  if(dv>0&&card){const b=card.querySelectorAll(".stack .blk2")[st.cur[i]-1];if(b){b.classList.remove("pop");void b.offsetWidth;b.classList.add("pop")}}};
 el.addEventListener("click",e=>{const st=S();if(!st||st.drag||!e.target.closest(".tsx-ed"))return;const api=st.api;const b=e.target.closest("button[data-d]");if(b){add(+b.dataset.d,+b.dataset.s,b.closest(".opt2"));return}
  if(e.target.closest("[data-lock]")){if(sum()!==K||st.locked)return;st.locked=true;paint();api.sfx.lockIn&&api.sfx.lockIn();api.send("lock",st.cur.slice());
   const ed=el.querySelector(".tsx-ed");if(ed)ed.classList.add("sent");const h=el.querySelector(".tsx-ed h3");if(h)h.textContent="🔒 نرسل إجابتك…";return}
  const fb=e.target.closest(".stack .blk2:not(.e)");if(fb){const c=fb.closest(".opt2");add(+c.dataset.o,-1,c);return}
  const card=e.target.closest(".opt2");if(card&&!e.target.closest(".pm"))add(+card.dataset.o,1,card)});
 /* drag & drop from the tray */
 el.addEventListener("pointerdown",e=>{const st=S();const tb=e.target.closest(".tsx-tray .tb:not(.used)");if(!st||!tb||st.locked)return;e.preventDefault();
  const g=document.createElement("i");g.className="blk2 tsx-ghost";document.body.appendChild(g);let over=null,moved=false;const sx=e.clientX,sy=e.clientY;
  const mv=ev=>{if(Math.abs(ev.clientX-sx)+Math.abs(ev.clientY-sy)>6)moved=true;g.style.left=ev.clientX+"px";g.style.top=ev.clientY+"px";const t=document.elementFromPoint(ev.clientX,ev.clientY);const c=t&&t.closest?t.closest(".tsx-ed .opt2"):null;if(c!==over){over&&over.classList.remove("hov");over=c;over&&over.classList.add("hov")}};
  const up=ev=>{removeEventListener("pointermove",mv);removeEventListener("pointerup",up);removeEventListener("pointercancel",up);g.remove();if(over){over.classList.remove("hov");add(+over.dataset.o,1,over)}if(moved){st.drag=true;setTimeout(()=>st.drag=false,50)}};
  mv(e);addEventListener("pointermove",mv);addEventListener("pointerup",up);addEventListener("pointercancel",up)});
 paint()}
function edPaint(el){const st=el._st;if(!st||!st.cur||!el.querySelector(".tsx-ed"))return;const sum=()=>st.cur.reduce((a,b)=>a+b,0);
 {const left=K-sum();el.querySelectorAll(".opt2").forEach((c,i)=>{c.querySelectorAll(".stack .blk2").forEach((b,j)=>b.classList.toggle("e",j>=st.cur[i]));c.querySelector(".tsx-n").textContent=n(st.cur[i]);c.querySelector('[data-s="1"]').disabled=!left||st.cur[i]>=MAX;c.classList.toggle("full",st.cur[i]>=MAX);c.querySelector('[data-s="-1"]').disabled=!st.cur[i]});
  el.querySelectorAll(".tsx-tray .tb").forEach((b,i)=>b.classList.toggle("used",i<sum()));
  el.querySelector(".left").textContent=left?`باقي ${n(left)} ${left===1?"بلوك":"بلوكات"} · مستخدم ${n(K-left)}`:"✓ وزّعت البلوكات الست كلها";
  el.querySelector("[data-lock]").disabled=!!left||st.locked};}

/* ---------------- cinematic reveal ---------------- */
function stackDuo(o,i){return`<div class="opt2" data-o="${i}"><h4>${esc(o)}</h4><div class="duo"><div><div class="stack sa">${Array.from({length:MAX},()=>`<i class="blk2 e"></i>`).join("")}</div><small class="la"></small></div><div><div class="stack sb">${Array.from({length:MAX},()=>`<i class="blk2 e"></i>`).join("")}</div><small class="lb"></small></div></div><span class="match" style="visibility:hidden"></span></div>`}
function renderReveal(el,v,api,st){const R=v.rev;
 if(R.s==="final"||v.final){const key="final:"+v.r;if(st.key!==key){st.key=key;el.innerHTML=finalHTML(v,api,false);if(api.now()-R.at<4000)burst(el,v,api)}return}
 const t=R.t,T=R.teams[t];const key=`rev:${v.r}:${t}`;
 if(st.key!==key){st.key=key;st.done=-1;
  el.innerHTML=`<div class="act tsx tsx-rev" style="--tc:${TC[t]}"><span class="k">الكشف · السؤال ${n(v.r+1)} من ${n(v.rounds)}</span><div class="tsx-team" style="--tc:${TC[t]}">${esc(api.teamName(t))}</div><div class="bigq">${esc(R.q)}؟</div><div class="cmp">${R.o.map(stackDuo).join("")}</div><div class="tsx-who"><span><i class="ka"></i>${esc(T.lead)} <small>(ذوقه الحقيقي)</small></span><span><i class="kb"></i>${esc(T.follow)} <small>(توقّعه)</small></span></div><div class="tsCnt" id="tsxCnt" style="visibility:hidden"><b dir="ltr">+${M$(0)}</b><small>المكافأة</small></div><h3 class="tsx-tot" style="visibility:hidden"></h3></div>`}
 const k=T.k;if(k<=st.done)return;const fresh=api.now()-R.at<3500;
 for(let s=st.done+1;s<=k;s++)playStep(el,v,api,s,fresh&&s===k);st.done=k}
async function playStep(el,v,api,s,anim){const R=v.rev,t=R.t,T=R.teams[t],cards=[...el.querySelectorAll(".cmp .opt2")];const box=el.querySelector(".tsx-rev");if(!box)return;
 const S=api.sfx||{};
 if(s===0){if(anim){box.classList.remove("in");void box.offsetWidth;box.classList.add("in");S.stage&&S.stage()}return}
 if(s===1||s===2){const arr=s===1?T.a:T.b;if(!arr)return;const cls=s===1?"b2":"fb";
  for(let i=0;i<cards.length;i++){const bl=[...cards[i].querySelectorAll(s===1?".sa .blk2":".sb .blk2")];cards[i].querySelector(s===1?".la":".lb").textContent=s===1?T.lead:T.follow;
   for(let j=0;j<arr[i];j++){if(anim){await sleep(230);if(!el.isConnected)return;S.blkUp&&S.blkUp(j)}bl[j].className="blk2 "+cls+(anim?" drop":"")}}
  return}
 if(s===3){const m=T.a.map((x,i)=>Math.min(x,T.b[i]));
  for(let i=0;i<cards.length;i++){const c=cards[i];if(anim){c.classList.add("act2");await sleep(420)}
   const bs=[...c.querySelectorAll(".sb .blk2")],as=[...c.querySelectorAll(".sa .blk2")];
   for(let j=0;j<T.b[i];j++){const hit=j<m[i];if(anim){await sleep(260);if(!el.isConnected)return;hit?S.coin&&S.coin():S.no&&S.no()}bs[j].className="blk2 "+(hit?"m":"miss")+(anim?" drop":"");if(hit&&as[j])as[j].classList.add("m")}
   const mt=c.querySelector(".match");mt.textContent=m[i]?`✓ ${n(m[i])} = ${n(m[i]*10)}`:T.a[i]||T.b[i]?"✗":"—";mt.style.visibility="visible";if(anim)mt.classList.add("stampIn");
   c.classList.remove("act2");c.classList.add(m[i]?"gotit":T.a[i]||T.b[i]?"nope":"zero")}
  return}
 if(s===4){const tot=T.tot||0,cnt=el.querySelector("#tsxCnt"),b=cnt.querySelector("b"),h=el.querySelector(".tsx-tot");cnt.style.visibility="visible";
  if(anim){S.roll&&S.roll(.9);for(let p=10;p<=tot*10;p+=10){await sleep(260);if(!el.isConnected)return;b.textContent="+"+M$(p);cnt.classList.remove("pop");void cnt.offsetWidth;cnt.classList.add("pop");S.coin&&S.coin()}}
  else b.textContent="+"+M$(tot*10);
  h.innerHTML=`${tot===K?"توافق كامل! ":""}طابق ${n(tot)} من ${n(K)} · <b>${M$(tot*10)} من ${M$(K*10)}</b>`;h.style.visibility="visible";if(anim){h.classList.add("sus1");tot===K?(S.win&&S.win(),window.confetti&&confetti()):tot>0?S.ok&&S.ok():S.lose&&S.lose()}}}
function finalHTML(v,api,over){const R=v.rev||{teams:[{},{}]};const tt=[0,1].map(t=>R.teams[t]&&R.teams[t].tot!=null?R.teams[t].tot*10:null);
 const w=tt[0]==null||tt[1]==null?-1:tt[0]===tt[1]?-1:tt[0]>tt[1]?0:1;
 return`<div class="act tsx tsx-fin"><span class="k">${over?"انتهت اللعبة":`نتيجة السؤال ${n(v.r+1)}`}</span><h3>${over?"النتيجة النهائية":(v.one?"مين فهم ذوق خصمه أكثر؟":"مين فهم ذوق زميله أكثر؟")}</h3><div class="tsx-vs">${[1,0].map(t=>`<div class="tsx-side${w===t?" win":""}" style="--tc:${TC[t]}"><b>${esc(api.teamName(t))}</b>${over?"":`<span class="big">${tt[t]==null?"—":M$(tt[t])}<small> من ${M$(K*10)}</small></span>`}${w===t&&!over?'<em>الأعلى 👑</em>':""}</div>`).join('<i class="vs">VS</i>')}</div>${over?'<p class="muted">الأرصدة الكاملة فوق في لوحة المتنافسين. الهوست يعتمدها وينتقل للعبة الجاية.</p>':v.last?'<p class="muted">هذا آخر سؤال</p>':'<p class="muted">الهوست بيبدأ السؤال الجاي…</p>'}</div>`}
function burst(el,v,api){const S=api.sfx||{};setTimeout(()=>{S.win&&S.win();window.confetti&&confetti()},300)}
})();
