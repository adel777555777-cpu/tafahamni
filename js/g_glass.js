/* =====================================================================
   اللعبة الخامسة: زراعة الألغام
   أرضية 3 × 9 (9 خطوط عرضية، كل خط 3 مربعات زجاج = 27 مربع).
   فريق يزرع (كل لاعب لغمين، لغم واحد بس في كل خط) من جهازه بسرية،
   والفريق الثاني يعبر من أجهزتهم، والكل يشاهد الحركة. اللغم ما ينكشف إلا إذا انداس.
   ===================================================================== */
(function(){
"use strict";
const N=window.NET,X=window.TFH;if(!N||!X)return;
const {esc,n,TC,teamName,sleep}=N;
/* المسار المعتمد: 3 بالعرض × 8 بالطول و4 ألغام */
const GR=8,GC=3,SUS=2600,MINES=4;
const GTC=["#4fe88a","#6aa8ff"];
/* r84: الوضع الفردي: كل لاعب يعبر مرة وحدة، والباقين يزرعون له الألغام (4 ألغام تتوزع عليهم) */
const IND=()=>N.MODE.md==="ind";
const gc=t=>IND()?(TC[t]||"#ffd23f"):(GTC[t]||"#ffd23f");
const pSides=R=>Array.isArray(R.p)?R.p:[R.p];
const isP=(R,t)=>pSides(R).includes(t);

/* عدد الألغام = لغمين × عدد لاعبي الفريق الأكبر، عشان لو 2 ضد 1 ياخذ الواحد 4 ألغام مثل الفريق الثاني */
function needOf(G){const out={};const P=G.planters.length;if(!P)return out;let total=MINES;const base=Math.floor(total/P);let extra=total-base*P;G.planters.forEach(p=>{out[p]=base+(extra>0?1:0);if(extra>0)extra--});return out}
const PLANT_MS=60000,STEP_MS=25000;
function autoPlant(G){const need=needOf(G);const rowsUsed=new Set(Object.keys(G.mines).map(k=>Math.floor(k/GC)));
 G.planters.forEach(pid=>{let have=minesOf(G,pid).length;const free=[...Array(GR).keys()].filter(r=>!rowsUsed.has(r));
  while(have<(need[pid]||0)&&free.length){const r=free.splice(Math.floor(Math.random()*free.length),1)[0];rowsUsed.add(r);G.mines[r*GC+Math.floor(Math.random()*GC)]=pid;have++}G.mlk[pid]=true})}
function minesOf(G,pid){return Object.keys(G.mines).filter(k=>G.mines[k]===pid).map(Number)}
function newRound(G,ctx){const R=G.rounds[G.r];G.ph="plant";G.mines={};G.mlk={};G.planters=pSides(R).flatMap(t=>ctx.team(t).map(p=>p.pid));G.maxN=Math.max(ctx.team(0).length,ctx.team(1).length);G.walkers=[];G.steps=[];G.pend=null;G.pos=-1;G.col=1;G.dead=null;G.rvAll=false;G.ri=N.rid(6);G.applied=[];G.pdl=0;G.wdl=0}
function chooser(G){if(!G.walkers.length)return null;return G.walkers[(G.steps.length+(G.turnOff||0))%G.walkers.length]}
function phaseText(G){const R=G.rounds[G.r];if(!R)return"";const r=`الجولة ${n(G.r+1)} من ${n(G.rounds.length)}`;
 return{plant:`${r} · ${Array.isArray(R.p)?"الباقين":teamName(R.p)} يزرعون الألغام`,walk:`${r} · ${teamName(R.w)} ${IND()?"يعبر":"يعبرون"}`,end:`${r} · انتهى العبور`,over:"انتهت اللعبة"}[G.ph]||""}
function finishRound(G,ctx,dist){const R=G.rounds[G.r];G.ph="end";G.dist[R.w]=dist;/* نظام النقاط المعتمد: آخر بلوكة آمنة × 10 (غير تراكمي)، وخط النهاية 100 */
 const p=dist>=GR?100:Math.min(8,Math.max(0,dist))*10;if(p&&ctx.add(R.w,p,dist>=GR?"وصلوا خط النهاية":`عبروا ${dist} من ${GR}`,`gb:${G.ri}`))G.applied.push([R.w,p]);ctx.log(`${teamName(R.w)}: المسافة ${dist}/${GR}`,"sys")}

N.reg({
 id:"glass",title:"زراعة الألغام",skin:"gx-glass",
 how:"مسار من <b>8 خطوط × 3 بلوكات</b>. فريق يزرع <b>4 ألغام</b> بالسر من أجهزتهم (تتوزع على لاعبيه)، ولغم واحد بس في كل خط. الفريق الثاني يعبر خط خط من أجهزتهم، والكل يشوف الحركة. إذا داسوا لغم ينفجر ويوقفون. النقاط حسب آخر بلوكة آمنة: الأولى 10، الثانية 20… الثامنة 80، و<b>خط النهاية 100</b> (مو تراكمية)، وبعدها تتبدل الأدوار.",
 defaults:()=>({first:0,pp:1}),
 setupHTML(o){const seg=(k,vals,lab,fmt)=>`<div class="nx-opts"><b>${lab}</b><div class="seg2">${vals.map(v=>`<button type="button" data-nx="opt" data-k="${k}" data-v="${v}" aria-pressed="${o[k]===v}">${fmt(v)}</button>`).join("")}</div></div>`;
  return IND()?`<div class="nx-opts"><b>طريقة اللعب</b><span>كل لاعب يعبر مرة وحدة، والباقين يزرعون له 4 ألغام</span></div>`:seg("first",[0,1],"مين يعبر أول؟",v=>esc(teamName(v)))},
 check(ctx){if(IND())return N.SD().filter(t=>ctx.team(t).length).length>=2?"":"تحتاج لاعبين اثنين على الأقل";for(const t of [0,1])if(!ctx.team(t).length)return`${teamName(t)} يحتاج لاعب واحد على الأقل`;return""},
 init(ctx,o){const f=+o.first?1:0;const S=N.SD(),K=S.length,f2=Math.floor(Math.random()*K);const G={rounds:IND()?S.map(i=>{const w=(f2+i)%K;return{w,p:S.filter(x=>x!==w)}}).filter(R=>ctx.team(R.w).length):[{w:f,p:1-f},{w:1-f,p:f}],r:0,dist:S.map(()=>null),pp:+o.pp===10?10:1,turnOff:0};newRound(G,ctx);return G},
 view(G,who,ctx){const R=G.rounds[G.r]||{},now=ctx.now();
  const role=who.role==="host"?"host":who.role==="spec"?(who.side==="n"?"pub":isP(R,who.side)?"pl":"wk"):isP(R,who.side)?"pl":"wk";
  const isPl=who.role==="player"&&G.planters.includes(who.pid),isWk=who.role==="player"&&who.side===R.w;
  const base={pnm:Array.isArray(R.p)?"الباقين":"",ph:G.ph,r:G.r,nr:G.rounds.length,w:R.w,p:Array.isArray(R.p)?"all":R.p,role,phase:phaseText(G),dist:G.dist.slice(),pp:G.pp,turn:G.ph==="plant"?(Array.isArray(R.p)?undefined:R.p):G.ph==="walk"?R.w:undefined,GR,
   steps:G.steps.map(s=>({r:s.r,c:s.c,m:s.m,pid:s.pid,nm:ctx.pname(s.pid),at:s.at})),pos:G.pos,col:G.col,dead:G.dead,
   pend:G.pend?{r:G.pend.r,c:G.pend.c,nm:ctx.pname(G.pend.pid),at:G.pend.at}:null};
  const need=needOf(G);
  if(G.ph==="plant"){base.pst=G.planters.map(p=>({pid:p,nm:ctx.pname(p),need:need[p]||0,have:minesOf(G,p).length,lk:!!G.mlk[p],on:ctx.online(p)}))}
  /* mines: planters' side + host only; walkers/public only see the ones that were stepped on (in steps) */
  if(role==="pl"||role==="host")base.mines=Object.keys(G.mines).map(k=>({k:+k,pid:G.mines[k],nm:ctx.pname(G.mines[k])}));
  else if(G.rvAll&&(G.ph==="end"||G.ph==="over"))base.mines=Object.keys(G.mines).map(k=>({k:+k}));
  if(isPl&&G.ph==="plant"){base.me={need:need[who.pid]||0,lk:!!G.mlk[who.pid]};base.can=!G.mlk[who.pid]}
  if(G.ph==="walk"){const ch=chooser(G);base.ch={pid:ch,nm:ctx.pname(ch)};if(isWk&&ch===who.pid&&!G.pend)base.can=true}
  base.rvAll=G.rvAll;base.last=G.r>=G.rounds.length-1;if(G.ph==="over")base.final=true;
  if(who.role==="host"){
   base.status=G.ph==="plant"?G.planters.map(p=>({pid:p,sd:ctx.pside(p),r:"يزرع",x:G.mlk[p]?"خلّص ✓":`${n(minesOf(G,p).length)} من ${n(need[p]||0)}`,ok:!!G.mlk[p],now:!G.mlk[p]}))
    :ctx.team(R.w).map(p=>({pid:p.pid,sd:R.w,r:"يعبر",x:G.ph==="walk"?(chooser(G)===p.pid?(G.pend?"داس… ⏳":"دوره يختار"):"ينتظر"):"—",now:G.ph==="walk"&&chooser(G)===p.pid}));
   const tot=Object.keys(G.mines).length;base.secret=`<p>الألغام المزروعة: <b>${n(tot)}</b> ${tot?`(الخطوط: ${Object.keys(G.mines).map(k=>n(Math.floor(k/GC)+1)).sort((a,b)=>a-b).join("، ")})`:""}</p>`;
   const allLk=G.planters.length&&G.planters.every(p=>G.mlk[p]);
   base.ctl=G.ph==="plant"?[{c:"walk",t:allLk?"▶ انتقل لمرحلة العبور":"▶ انتقل للعبور (بانتظار الزراعة)",off:!allLk},{c:"forcewalk",t:"⏭ ابدأ العبور بالألغام الحالية",ghost:true,off:!tot}]
    :G.ph==="walk"?[{c:"pass",t:"⇄ خلّ لاعب ثاني يختار",ghost:true,off:G.walkers.length<2||!!G.pend}]
    :G.ph==="end"?[...(G.rvAll?[]:[{c:"revall",t:"🔍 اكشف كل الألغام للكل",ghost:true}]),{c:"nextr",t:base.last?"🏁 اعرض النتيجة النهائية":(IND()?"⏭ الجولة التالية: اللي بعده يعبر":"⏭ الجولة الثانية: تبديل الأدوار")}]:[]}
  return base},
 act(G,who,a,d,ctx){const R=G.rounds[G.r],t=who.side;if(!N.isSeat(t))return"المتفرج ما يقدر يلعب";
  if(G.ph==="plant"){if(!G.planters.includes(who.pid))return t===R.w?"أنتم تعبرون هالجولة":"دخلت بعد بداية الزراعة";if(G.mlk[who.pid])return"ثبّتت ألغامك";
   const need=needOf(G)[who.pid]||0;
   if(a==="mine"){const k=+d;if(!(k>=0&&k<GR*GC))return"";const row=Math.floor(k/GC);
    if(G.mines[k]!=null){if(G.mines[k]!==who.pid)return"هذا لغم زميلك";delete G.mines[k];return true}
    if(Object.keys(G.mines).some(x=>Math.floor(x/GC)===row))return"فيه لغم في هذا الخط، لغم واحد بس لكل خط";
    if(minesOf(G,who.pid).length>=need)return`عندك ${n(need)} ألغام بس، شيل واحد أول`;
    G.mines[k]=who.pid;return true}
   if(a==="lock"){if(minesOf(G,who.pid).length<need)return`حط ${n(need)} ألغام أول`;G.mlk[who.pid]=true;ctx.log(`${who.name} زرع ألغامه`,"act");return true}
   return""}
  if(G.ph==="walk"){if(t!==R.w)return"مو دوركم تعبرون";if(chooser(G)!==who.pid)return"مو دورك، يختار "+ctx.pname(chooser(G));if(G.pend)return"";
   if(a==="step"){const k=+d;if(!(k>=0&&k<GR*GC))return"";const row=Math.floor(k/GC);if(row!==G.pos+1)return"اختر من الخط اللي بعدك";G.pend={r:row,c:k%GC,pid:who.pid,at:ctx.now()};return true}
   return""}
  return"مو وقت هذا الإجراء"},
 ctl(G,c,d,ctx){const R=G.rounds[G.r];
  if((c==="walk"||c==="forcewalk")&&G.ph==="plant"){const tot=Object.keys(G.mines).length;if(!tot)return"ما فيه ألغام مزروعة";if(c==="walk"&&!G.planters.every(p=>G.mlk[p]))return"بانتظار كل الزرّاعين يثبّتون";
   G.ph="walk";G.walkers=ctx.team(R.w).map(p=>p.pid);G.turnOff=0;G.wdl=0;ctx.log(`بدأ العبور: ${tot} ألغام`,"sys");return true}
  if(c==="pass"&&G.ph==="walk"&&!G.pend&&G.walkers.length>1){G.turnOff=(G.turnOff||0)+1;return true}
  if(c==="revall"&&G.ph==="end"){G.rvAll=true;return true}
  if(c==="nextr"&&G.ph==="end"){if(G.r>=G.rounds.length-1){G.ph="over";return true}G.r++;newRound(G,ctx);return true}
  if(c==="redo"){(G.applied||[]).forEach(([t,p])=>ctx.add(t,-p,"إعادة الجولة: سحب نقاطها"));G.dist[R.w]=null;newRound(G,ctx);ctx.log("الهوست أعاد الجولة","sys");return true}
  return""},
 tick(G,ctx){const now=ctx.now();
  if(G.ph==="plant"){const cur=pSides(G.rounds[G.r]).flatMap(t=>ctx.team(t).map(p=>p.pid));const add=cur.filter(p=>!G.planters.includes(p));if(add.length){G.planters.push(...add);return true}
   /* ما تعلق اللعبة: بعد دقيقة الألغام الناقصة تنزرع عشوائيًا ويبدأ العبور */
   if(!G.pdl){G.pdl=now+PLANT_MS;return true}
   if(now>=G.pdl){autoPlant(G);const R=G.rounds[G.r];G.ph="walk";G.walkers=ctx.team(R.w).map(p=>p.pid);G.turnOff=0;G.wdl=0;ctx.log(`خلص وقت الزراعة: كمّلنا الألغام الناقصة عشوائيًا وبدأ العبور (${n(Object.keys(G.mines).length)} ألغام)`,"sys");return true}}
  /* اللي عليه الدور ما اختار خلال 25 ثانية: خطوة عشوائية عشان اللعبة تكمل */
  if(G.ph==="walk"&&!G.pend){if(!G.wdl){G.wdl=now+STEP_MS;return true}if(now>=G.wdl){const pid=chooser(G);G.wdl=0;if(pid&&G.pos<GR-1){G.pend={r:G.pos+1,c:Math.floor(Math.random()*GC),pid,at:now,auto:1};ctx.log(`خلص وقت ${ctx.pname(pid)}: خطوة عشوائية`,"sys");return true}}}
  if(G.ph==="walk"&&G.pend&&now>=G.pend.at+SUS){const s=G.pend,k=s.r*GC+s.c,m=G.mines[k]!=null;G.pend=null;G.wdl=0;G.steps.push({r:s.r,c:s.c,m,pid:s.pid,at:now});
   if(m){G.dead={r:s.r,c:s.c};finishRound(G,ctx,G.pos+1)}else{G.pos=s.r;G.col=s.c;if(s.r===GR-1)finishRound(G,ctx,GR)}return true}
  return false},
 render(el,v,api){
  if(!v||v.ph==null){el.innerHTML='<div class="act"><p class="muted">…</p></div>';return}
  const st=el._st||(el._st={});bind(el);st.api=api;st.v=v;
  if(v.final){if(st.key!=="over"){st.key="over";const d=v.dist;el.innerHTML=`<div class="gbx"><div class="panel" style="margin:0 auto"><h2>انتهت اللعبة!</h2><div class="gsum">${N.SD().map(t=>`<div style="--tc:${gc(t)}">${esc(api.teamName(t))}<b dir="ltr">${d[t]==null?"–":n(d[t])+"/"+n(GR)}</b></div>`).join("")}</div><p class="muted">الهوست يعتمد النتيجة وينتقل للعبة الجاية.</p></div></div>`;api.sfx.win&&api.sfx.win()}return}
  if(v.ph==="plant"){renderPlant(el,v,api,st);return}
  renderWalk(el,v,api,st)}
});

/* ---------------- plant ---------------- */
function board2D(v,api,click){const M=new Map((v.mines||[]).map(m=>[m.k,m]));const rowsTaken=new Set([...M.keys()].map(k=>Math.floor(k/GC)));const me=api.me;
 const rows=[];for(let r=GR-1;r>=0;r--){const cells=[];for(let c=0;c<GC;c++){const k=r*GC+c,m=M.get(k);let cls="gt",inner="";
   if(m){cls+=" mine"+(m.pid===me?" own":" mate");inner=`💣${m.pid!==me&&m.nm?`<small>${esc(m.nm)}</small>`:""}`}
   else if(rowsTaken.has(r))cls+=" blk";
   const can=click&&(m?m.pid===me:!rowsTaken.has(r));
   cells.push(can?`<button type="button" class="${cls}" data-gk="${k}" aria-label="الخط ${n(r+1)} المربع ${n(c+1)}${m?" (فيه لغمك)":""}">${inner}</button>`:`<div class="${cls}">${inner}</div>`)}
  rows.push(`<div class="gbr"><b>${n(r+1)}</b>${cells.join("")}</div>`)}
 return`<div class="gbw"><div class="gbd"><div class="gfin">FINISH</div>${rows.join("")}<div class="gstart">نقطة البداية</div></div></div>`}
function renderPlant(el,v,api,st){const key=`p${v.r}:${v.role}:${!!v.me}`;
 const planterView=v.role==="pl"||v.role==="host";
 if(st.key!==key){st.key=key;st.bh="";
  el.innerHTML=planterView?`<div class="gbx"><div class="gbh"><span class="gtag" style="--tc:${gc(v.p)}">${esc((v.pnm||api.teamName(v.p)))} يزرعون</span><span class="mn gbx-mn"></span></div><p class="muted gbx-hint" style="margin:0"></p><div class="gbx-board"></div><div class="gbx-foot"></div><div class="gbx-pst"></div></div>`
   :`<div class="gbx"><div class="gcov" style="--tc:${gc(v.p)}"><span class="muted">الجولة ${n(v.r+1)} من ${n(v.nr)}</span><h3>🙈 ${esc((v.pnm||api.teamName(v.p)))} يزرعون الألغام بالسر</h3><p>${v.role==="wk"?`استعدوا يا ${esc(api.teamName(v.w))}! بعد شوي تعبرون الجسر خط خط.`:`الألغام مخفية في هذا العرض.`}</p><div class="gbx-pst"></div></div></div>`}
 if(planterView){const h=board2D(v,api,!!v.can);const b=el.querySelector(".gbx-board");if(b&&st.bh!==h){st.bh=h;b.innerHTML=h}
  const mn=el.querySelector(".gbx-mn");if(mn){const me=v.me;mn.innerHTML=me?Array.from({length:me.need},(_,i)=>`<i class="${i<(v.mines||[]).filter(m=>m.pid===api.me).length?"on":""}">💣</i>`).join(""):`💣 × ${n((v.mines||[]).length)}`}
  const hint=el.querySelector(".gbx-hint");if(hint)hint.textContent=v.me?(v.me.lk?"ثبّتت ألغامك ✓ بانتظار زملائك…":`اضغط على المربع عشان تزرع لغم (${n(v.me.need)}). لغم واحد بس في كل خط، والخطوط المظللة فيها لغم.`):api.host?"تشوف كل الألغام وأصحابها. الزراعة من أجهزة اللاعبين فقط.":"زملاؤك يزرعون.";
  const f=el.querySelector(".gbx-foot");if(f){const have=(v.mines||[]).filter(m=>m.pid===api.me).length;const h2=v.me&&!v.me.lk?`<button class="btn" type="button" data-gbx="lock">✓ تم، ثبّت ألغامي</button>`:"";if(f._h!==h2){f._h=h2;f.innerHTML=h2}const lb=f.querySelector("button");if(lb&&!lb.dataset.sent)lb.disabled=have<(v.me?v.me.need:0)}}
 const ps=el.querySelector(".gbx-pst");if(ps&&v.pst){const h=`<div class="syx-tms"><div class="syx-tm" style="--tc:${gc(v.p)}"><b>الزرّاعين</b>${v.pst.map(p=>`<span class="${p.lk?"ok":""}"><i class="dot ${p.on?"on":"off"}"></i>${esc(p.nm)} ${p.lk?"✓":"…"}</span>`).join("")}</div></div>`;if(ps._h!==h){ps._h=h;ps.innerHTML=h}}}

/* ---------------- walk (3D, public movement) ---------------- */
function renderWalk(el,v,api,st){const key=`w${v.r}`;
 if(st.key!==key){st.key=key;st.ns=-1;st.pend=null;st.lastPos=undefined;
  const rows=[];for(let r=GR-1;r>=0;r--)rows.push(`<div class="gbr"><b>${n(r+1)}</b>${[0,1,2].map(c=>`<button type="button" class="gt" data-gs="${r*GC+c}" aria-label="الخط ${n(r+1)} المربع ${n(c+1)}" disabled></button>`).join("")}</div>`);
  el.innerHTML=`<div class="gbx gbig"><div class="gbh"><span class="gtag" style="--tc:${gc(v.w)}">${esc(api.teamName(v.w))} ${IND()?"يعبر":"يعبرون"}</span><span>المسافة: <b dir="ltr" class="gbx-dist">0/${n(GR)}</b></span><span class="gbx-who"></span></div>
  <div class="gcam"><div class="gsky"></div><div class="gbd3"><div class="gfin">FINISH 🏁</div>${rows.join("")}<div class="gstart">نقطة البداية</div></div><div class="gfx"></div><div class="gflash"></div><div class="vig"></div><div class="gmsg"></div></div><div class="gbx-end"></div></div>`;
  st.first=true}
 const S=api.sfx||{},R=v.steps;
 /* newly resolved steps → animate if fresh */
 const prev=st.ns;st.ns=R.length;const fresh=prev>=0&&R.length>prev&&api.now()-R[R.length-1].at<3000;
 update(el,v,api,st);
 if(fresh&&!st.first){const s=R[R.length-1];const tile=el.querySelector(`[data-gs="${s.r*GC+s.c}"]`);
  if(s.m){S.boom&&S.boom();fx(el,tile,"boom");const fl=el.querySelector(".gflash");fl.classList.remove("on");void fl.offsetWidth;fl.classList.add("on");const cm=el.querySelector(".gcam");cm.classList.remove("bigshake");void cm.offsetWidth;cm.classList.add("bigshake");msg(el,"💥 بووم!","bad",2200)}
  else{S.glass?S.glass():S.ok&&S.ok();fx(el,tile,"safe");msg(el,s.r===GR-1?"🏁 وصلوا!":"✓ سليم!","good",900);if(s.r===GR-1){S.win&&S.win();window.confetti&&confetti()}}}
 st.first=false;
 /* pending step → shared suspense on every screen */
 const pk=v.pend?`${v.pend.r}:${v.pend.c}:${v.pend.at}`:null;
 if(pk&&st.pend!==pk){st.pend=pk;const left=v.pend.at+SUS-api.now();if(left>400){const cam=el.querySelector(".gcam");cam&&cam.classList.add("tense");msg(el,"…","",left);(async()=>{const beats=Math.max(1,Math.floor(left/650));for(let i=0;i<beats;i++){if(st.pend!==pk||!el.isConnected)break;S.heart&&S.heart();await sleep(i===beats-1?300:620)}if(st.pend===pk){S.roll&&S.roll(.5)}})()}}
 if(!pk&&st.pend){st.pend=null;const cam=el.querySelector(".gcam");cam&&cam.classList.remove("tense")}
 /* end */
 const e=el.querySelector(".gbx-end");if(e){const h=v.ph==="end"?`<p class="gbx-res">${v.dead?`💥 انفجر لغم في الخط ${n(v.dead.r+1)}! المسافة: ${n(v.pos+1)}/${n(GR)}`:`🏁 ${esc(api.teamName(v.w))} وصلوا خط النهاية!`}</p><p class="muted">${v.rvAll?"انكشفت كل الألغام.":"باقي الألغام ما تنكشف إلا إذا قرر الهوست."}</p>`:"";if(e._h!==h){e._h=h;e.innerHTML=h}}}
function update(el,v,api,st){const M=new Set((v.mines||[]).map(m=>m.k));const mineOwn=new Map((v.mines||[]).map(m=>[m.k,m.nm]));const showM=v.role==="pl"||v.role==="host"||v.rvAll;
 const SS=new Map(v.steps.map(s=>[s.r,s]));
 el.querySelectorAll(".gbd3 .gt").forEach(t=>{const k=+t.dataset.gs,r=Math.floor(k/GC),c=k%GC,s=SS.get(r);let cls="gt",inner="";
  if(s&&s.c===c){cls+=s.m?" boom":" safe";inner=s.m?"💥":""}
  else if(v.pend&&v.pend.r===r&&v.pend.c===c){cls+=" wait"}
  else if(showM&&M.has(k)&&(v.ph==="end"||v.role!=="wk")){cls+=" mine"+(v.ph==="walk"?" gbx-ghost":"");inner="💣"}
  else if(v.ph==="walk"&&!v.pend&&r===v.pos+1)cls+=" nx";
  else if(r<=v.pos||(s&&s.c!==c))cls+=" dead";
  if(t.className!==cls)t.className=cls;t.innerHTML=inner;
  t.disabled=!(v.can&&r===v.pos+1)});
 el.querySelectorAll(".gbd3 .gtok").forEach(x=>x.remove());
 const hop=st.lastPos!==undefined&&st.lastPos!==v.pos;st.lastPos=v.pos;const tok=`<span class="gtok big${hop?" hop":""}" style="--tc:${gc(v.w)}">▲</span>`;
 if(v.pos<0){const s=el.querySelector(".gbd3 .gstart");if(s)s.insertAdjacentHTML("afterbegin",tok)}else{const cur=el.querySelector(`.gbd3 [data-gs="${v.pos*GC+v.col}"]`);if(cur)cur.insertAdjacentHTML("beforeend",tok)}
 const dd=el.querySelector(".gbx-dist");if(dd)dd.textContent=`${n(Math.max(0,v.pos+1))}/${n(GR)}`;
 const who=el.querySelector(".gbx-who");if(who){const h=v.ph!=="walk"?"":v.pend?`<b>${esc(v.pend.nm)}</b> داس على مربع… ⏳`:v.can?`<b class="gbx-you">دورك! اختر مربع من الخط ${n(v.pos+2)}</b>`:`دور <b>${esc(v.ch.nm)}</b> يختار`;if(who._h!==h){who._h=h;who.innerHTML=h}}
 cam(el,v.pend?v.pend.c:(v.pos<0?1:v.col),v.pend?v.pos+.55:v.pos,v.ph==="end"?"far":v.pend?"lean":"near")}
function cam(el,c,rowPos,mode){const bd=el.querySelector(".gbd3");if(!bd)return;const far=mode==="far";const rows=bd.querySelectorAll(".gbr"),st=bd.querySelector(".gstart");if(!rows.length||!st)return;
 const pitch=rows.length>1?Math.abs(rows[GR-2].offsetTop-rows[GR-1].offsetTop)||110:110;const base=st.offsetHeight+26;const d=rowPos<0?0:base+rowPos*pitch+pitch/2;
 const g=rows[0].querySelector(".gt");const colW=g?g.offsetWidth+12:200;const cy=far?0:Math.max(0,d-(mode==="lean"?20:40));const cx=far?0:(c-1)*colW*.9;
 bd.style.setProperty("--cy",cy+"px");bd.style.setProperty("--cx",cx+"px");bd.style.setProperty("--rx",far?"50deg":mode==="lean"?"68deg":"66deg");bd.style.setProperty("--cz",far?"-560px":mode==="lean"?"330px":"220px")}
function msg(el,txt,kind,ms){const m=el.querySelector(".gmsg");if(!m)return;m.textContent=txt;m.className="gmsg on"+(kind?" "+kind:"");clearTimeout(m._t);m._t=setTimeout(()=>{if(m.textContent===txt)m.className="gmsg"},ms||1200)}
function fx(el,tile,kind){const camEl=el.querySelector(".gcam"),box=el.querySelector(".gfx");if(!camEl||!box||!tile)return;const cr=camEl.getBoundingClientRect(),tr=tile.getBoundingClientRect(),x=tr.left+tr.width/2-cr.left,y=tr.top+tr.height/2-cr.top;const add=h=>box.insertAdjacentHTML("beforeend",h);const R=(a,b)=>a+Math.random()*(b-a);
 if(kind==="boom"){const C=["#fff","#ffd23f","#ff9a1a","#ff5a1a","#ff3d3d","#ffe27a"];for(let i=0;i<60;i++){const a=R(0,6.283),d=R(60,320);add(`<i style="--x:${x}px;--y:${y}px;--s:${R(5,14)}px;--c:${C[i%6]};--dx:${Math.cos(a)*d}px;--dy:${Math.sin(a)*d*.8-R(0,120)}px;--r:${R(-400,400)}deg;--d:${R(.6,1.4)}s"></i>`)}
  for(let i=0;i<20;i++){const a=R(0,6.283),d=R(80,300);add(`<i class="sh" style="--x:${x}px;--y:${y}px;--s:${R(10,22)}px;--c:#bff8ff;--dx:${Math.cos(a)*d}px;--dy:${Math.sin(a)*d*.6+R(80,260)}px;--r:${R(-720,720)}deg;--d:${R(1,1.8)}s"></i>`)}
  for(let i=0;i<10;i++)add(`<i class="sm" style="--x:${x+R(-40,40)}px;--y:${y+R(-30,20)}px;--s:${R(40,80)}px;--dx:${R(-80,80)}px;--dy:${R(-160,-60)}px;--d:${R(1.6,2.6)}s"></i>`);
  add(`<em style="--x:${x}px;--y:${y}px"></em><b style="--x:${x}px;--y:${y}px;--c:#ffd23f"></b>`)}
 else{for(let i=0;i<20;i++){const a=R(0,6.283),d=R(30,140);add(`<i style="--x:${x}px;--y:${y}px;--s:${R(3,7)}px;--c:${i%3?"#bff8ff":"#7cf06a"};--dx:${Math.cos(a)*d}px;--dy:${Math.sin(a)*d*.6-R(20,90)}px;--r:${R(-180,180)}deg;--d:${R(.5,.9)}s"></i>`)}add(`<b style="--x:${x}px;--y:${y}px;--c:#7cf06a"></b>`)}
 setTimeout(()=>{box.innerHTML=""},2800)}
function bind(el){if(el._gbxB)return;el._gbxB=1;
 el.addEventListener("click",e=>{const st=el._st;if(!st||!st.v)return;const api=st.api,v=st.v;
  const pm=e.target.closest("button[data-gk]");if(pm&&v.can&&v.ph==="plant"){api.sfx.click&&api.sfx.click();api.send("mine",+pm.dataset.gk);pm.classList.add("wait");return}
  const ps=e.target.closest("button[data-gs]");if(ps&&v.can&&v.ph==="walk"){api.sfx.lockIn&&api.sfx.lockIn();api.send("step",+ps.dataset.gs);el.querySelectorAll(".gbd3 .gt").forEach(b=>b.disabled=true);ps.classList.remove("nx");ps.classList.add("wait");return}
  const lk=e.target.closest('[data-gbx="lock"]');if(lk&&v.can){if(lk.dataset.armed!=="1"){lk.dataset.armed="1";const t0=lk.textContent;lk.textContent="اضغط مرة ثانية للتأكيد ✓";lk.classList.add("arm");setTimeout(()=>{if(lk.isConnected&&!lk.dataset.sent){lk.dataset.armed="";lk.textContent=t0;lk.classList.remove("arm")}},3000);return}
   api.sfx.ok&&api.sfx.ok();api.send("lock",1);lk.disabled=true;lk.dataset.sent="1"}})}
})();
