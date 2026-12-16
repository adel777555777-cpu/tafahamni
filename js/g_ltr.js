/* =====================================================================
   لعبة: تحدي الحروف 🔤
   فريقين (2 أو 3 لاعبين لكل فريق، بنفس العدد). 3 جولات، كل جولة لها 3 أو 4 حروف عشوائية
   تظهر للكل بنفس اللحظة. كل لاعب يكتب من جهازه كلمات فيها حرف واحد على الأقل من الحروف.
   بعد الوقت: الهوست يقبل ويرفض، والنظام يحسب آليًا: كل حرف مستهدف مختلف في الكلمة = 5
   (الجولة الثالثة 10). الكلمات المقبولة تنعرض تدريجيًا بدون نقاط، والنقاط ما تظهر للاعبين
   إلا في النتائج النهائية (وتنضاف للوحة الغرفة وقتها بس، لأن اللوحة ظاهرة للاعبين).
   النقاط تنحسب دائمًا من حالة الكلمات (ما تتراكم)، فما تنحسب كلمة مرتين أبد.
   ===================================================================== */
(function(){
"use strict";
const N=window.NET,X=window.TFH;if(!N||!X)return;
const {esc,n,TC,teamName}=N;
const RN=["الجولة الأولى","الجولة الثانية","الجولة الثالثة والأخيرة"];
const DURS=[20,30,45,60,90];
const COMMON="لمنرتبسعكقفدحجش",RARE="صطخزغضثذظ";
const cr=k=>{const a=new Uint32Array(1);crypto.getRandomValues(a);return a[0]%k};
/* نظام النقاط المعتمد: كل حرف صحيح = 5 (الجولة الثالثة ×2 = 10)، بدون سقف وبدون تحويل */
const mult=r=>r===2?10:5;
/* how a word is compared (the text the player typed is kept as is) */
function norm(s){return String(s||"").replace(/[ً-ٰٟۖ-ۭـ]/g,"").replace(/[أإآٱ]/g,"ا").replace(/ى/g,"ي").replace(/ؤ/g,"و").replace(/ئ/g,"ي").replace(/\s+/g,"")}
const AR=/^[ء-غف-ي]{2,20}$/;
const hits=(x,L)=>{const w=norm(x);return L.filter(c=>w.includes(c))};
const SETS={4:[["س","ل","م","ر"],["ك","ت","ب","ن"],["ح","ب","ر","د"],["ع","ل","م","ن"],["ف","ر","ح","س"],["ق","ل","ب","ت"],["ش","م","س","ر"],["ج","م","ل","ب"],["د","ر","س","ن"],["ب","ح","ر","ك"],["ن","ج","م","ل"],["ص","د","ق","ر"]],
 5:[["س","ل","م","ر","ن"],["ك","ت","ب","ع","ل"],["ح","م","د","ر","س"],["ف","ر","ح","ق","ل"],["ش","ج","ر","ب","ن"],["م","ع","ل","ق","د"],["ب","ي","ت","ر","ك"],["ن","و","ر","س","ل"],["ق","م","ر","ح","ب"],["ص","ب","ر","ج","م"]]};
function pickSet(G,k){G.usedSets=G.usedSets||[];const pool=SETS[k].map((x,i)=>i).filter(i=>!G.usedSets.includes(k+":"+i));const i=pool.length?pool[cr(pool.length)]:cr(SETS[k].length);G.usedSets.push(k+":"+i);return SETS[k][i].slice()}
function genL(k){const out=[];let rare=0;while(out.length<k){const useR=rare<1&&cr(5)===0;const pool=useR?RARE:COMMON;const c=pool[cr(pool.length)];if(out.includes(c))continue;if(useR)rare++;out.push(c)}return out}
/* scoring, always derived from the words' states: accepted, not a repeat of an earlier non-rejected word of the same team in the same round */
function calc(G,r,t){const R=G.rounds[r];if(!R)return[];const m=mult(r),seen=new Set();
 return R.words.filter(w=>w.t===t).map(w=>{const h=hits(w.x,R.L);let dup=seen.has(w.nx);if(w.st!==-1&&!dup)seen.add(w.nx);const pot=Math.max(1,h.length)*m;return{w,h,pot,dup,pts:w.st===1&&!dup?pot:0}})}
const tot=(G,r,t)=>calc(G,r,t).reduce((a,c)=>a+c.pts,0);
const pending=(G,upto)=>{let k=0;for(let r=0;r<=upto;r++){const R=G.rounds[r];if(R)k+=R.words.filter(w=>w.st===0).length}return k};
function accList(G,r,t,withPts){return calc(G,r,t).filter(c=>c.pts>0||(c.w.st===1&&!c.dup)).map(c=>withPts?{x:c.w.x,nm:c.w.nm,h:c.h,pts:c.pts}:{x:c.w.x,nm:c.w.nm})}
/* final reveal timeline (shared by server and screens) */
function finLay(F){let rows=0;F.rounds.forEach(R=>{rows+=1+Math.max(1,R.teams[0].length,R.teams[1].length)});const wEnd=F.at+rows*F.step;return{rows,wEnd,tabAt:wEnd+900,winAt:wEnd+900+3200}}
function effNow(G,now){return G.hz||now}
function hold(G,now){if(!G.hz)G.hz=now}
function resume(G,now){if(!G.hz)return;const d=now-G.hz;G.hz=0;G.hzE=0;const R=G.rounds[G.r];
 if(G.ph==="intro"&&R){R.t0+=d;R.dl+=d}else if(G.ph==="play"&&R)R.dl+=d;else if(G.ph==="show"&&G.sh)G.sh.at+=d;else if(G.ph==="final"&&G.fin)G.fin.at+=d}
function newRound(G){G.ph="ready";G.hz=0;G.hzE=0;G.sh=null;G.rounds[G.r]=null}

N.reg({
 id:"ltr",title:"تحدي الحروف",skin:"gx-ltr",
 how:"3 جولات. كل جولة تطلع <b>4 أو 5 حروف عربية</b> للكل بنفس اللحظة، وكل لاعب يكتب من جواله أي كلمات يبيها. بعد الوقت <b>الهوست يقبل أو يرفض</b> كل كلمة. النقاط: كل حرف صحيح من الحروف المطلوبة في الكلمة = <b>5</b> (حرفين = 10…)، بدون سقف، والهوست يقدر يضيف نقاط زيادة، و<b>الجولة الثالثة ×2</b>. النقاط تبقى مخفية عن اللاعبين لين النتائج النهائية.",
 defaults:()=>({dur:30,k:"r"}),
 setupHTML(o){const seg=(k,vals,lab,fmt)=>`<div class="nx-opts"><b>${lab}</b><div class="seg2">${vals.map(v=>`<button type="button" data-nx="opt" data-k="${k}" data-v='${JSON.stringify(v)}' aria-pressed="${String(o[k])===String(v)}">${fmt(v)}</button>`).join("")}</div></div>`;
  return seg("dur",DURS,"مدة الجولة",v=>`${n(v)} ثانية`)+seg("k",["r",4,5],"عدد الحروف",v=>v==="r"?"4 أو 5 حروف":`${n(v)} حروف`)+`<p class="muted nx-small">تقدر تغيّر المدة قبل كل جولة من لوحة التحكم.</p>`},
 check(ctx){const c=[0,1].map(t=>ctx.team(t).filter(p=>p.on).length);
  for(const t of[0,1])if(c[t]<2||c[t]>3)return`${teamName(t)} لازم يكون فيه لاعبين أو ثلاثة متصلين (الحين ${n(c[t])})`;
  if(c[0]!==c[1])return`عدد اللاعبين لازم يكون متساوي: ${teamName(0)} ${n(c[0])} و${teamName(1)} ${n(c[1])}`;return""},
 init(ctx,o){const G={gid:N.rid(6),dur:DURS.includes(+o.dur)?+o.dur:30,k:o.k===4||o.k===5?o.k:"r",r:0,rounds:[null,null,null],wid:0,applied:null,fin:null};newRound(G);return G},

 view(G,who,ctx){
  const host=who.role==="host",pub=who.role==="spec"&&who.side==="n",me=who.role==="player"?who.pid:null;
  const t=who.role==="player"||(who.role==="spec"&&!pub)?who.side:null;
  const R=G.rounds[G.r],ph=G.ph;
  const v={ph,r:G.r,gid:G.gid,role:host?"host":pub?"pub":who.role,side:t,hz:G.hz||0,dur:G.dur,phase:`${RN[G.r]}${ph==="final"?" · النتائج النهائية":""}`};
  if(R&&ph!=="ready"){v.t0=R.t0;v.dl=R.dl;if(host||ph!=="intro")v.L=R.L}
  if(ph==="play"||ph==="review"||ph==="done3"){
   if(me&&R)v.my=R.words.filter(w=>w.pid===me).map(w=>({id:w.id,x:w.x}));
   if(who.role==="spec"&&!pub&&R&&ph==="play")v.team=R.words.filter(w=>w.t===t).map(w=>({x:w.x,nm:w.nm}))}
  if(host&&R&&ph==="play")v.live=[0,1].map(s=>R.words.filter(w=>w.t===s).map(w=>({x:w.x,nm:w.nm})));
  if(host&&(ph==="review"||ph==="done3")){v.hr=[];for(let r=0;r<=G.r;r++){const RR=G.rounds[r];if(!RR)continue;v.hr.push({r,L:RR.L,m:mult(r),cols:[0,1].map(s=>calc(G,r,s).map(c=>({id:c.w.id,x:c.w.x,nm:c.w.nm,h:c.h,pot:c.pot,dup:c.dup,st:c.w.st,pts:c.pts}))),tot:[tot(G,r,0),tot(G,r,1)]})}v.pend=pending(G,G.r)}
  if(ph==="show"&&G.sh)v.sh=G.sh;
  if(ph==="final"&&G.fin)v.fin=G.fin;
  if(host){
   const cnt=pid=>R?R.words.filter(w=>w.pid===pid).length:0;
   v.status=(ph==="play"||ph==="review"||ph==="done3")?[0,1].flatMap(s=>ctx.team(s).map(p=>({pid:p.pid,sd:s,r:"✍️",x:`${n(cnt(p.pid))} كلمة`,now:ph==="play"}))):[];
   if(!(ph==="final")){const rows=[0,1,2].filter(r=>G.rounds[r]).map(r=>`<p>${RN[r]}: <b style="color:${TC[0]}">${n(tot(G,r,0))}</b> · <b style="color:${TC[1]}">${n(tot(G,r,1))}</b>${r===2?" (×2)":""}</p>`).join("");
    v.secret=(rows||"<p>ما فيه نقاط للحين</p>")+`<p class="muted">النقاط مخفية عن اللاعبين، وتنضاف للوحة الغرفة في النتائج النهائية.</p>`}
   const hb=G.hz?{c:"hold",t:"▶ كمّل"}:{c:"hold",t:"⏸ إيقاف مؤقت"};
   if(ph==="ready")v.ctl=[{c:"go",t:`▶ ابدأ ${RN[G.r]}${G.r===2?" (×2)":""}`},...DURS.map(d=>({c:"dur",t:`${n(d)} ث`,d:{v:d},ghost:true,off:G.dur===d}))];
   else if(ph==="intro"||ph==="play")v.ctl=[hb,{c:"end",t:"⏹ أنهِ الجولة الحين",ghost:true}];
   else if(ph==="review"){const pd=pending(G,G.r);v.ctl=[{c:"ok",t:pd?`✓ اعتمد نتائج الجولة (باقي ${n(pd)} كلمة)`:`✓ اعتمد نتائج ${RN[G.r]}`,off:pd>0}]}
   else if(ph==="show"){const done=G.sh&&G.sh.done;v.ctl=[hb,{c:"skip",t:"⏩ اعرض الكل",ghost:true,off:!!done},{c:"next",t:`⏭ ابدأ ${RN[G.r+1]||""}`,off:!done},{c:"back",t:"↩ ارجع للمراجعة",ghost:true}]}
   else if(ph==="done3"){const pd=pending(G,2);v.ctl=[{c:"fin",t:"🏆 اعرض النتائج النهائية",off:pd>0},{c:"back",t:"↩ ارجع للمراجعة",ghost:true}]}
   else if(ph==="final"){v.ctl=[hb,{c:"skip",t:"⏩ اعرض النتيجة الحين",ghost:true}]}}
  return v},

 act(G,who,a,d,ctx){
  if(who.role!=="player"||(who.side!==0&&who.side!==1))return"المتفرج يشاهد بس";
  const R=G.rounds[G.r],now=ctx.now();
  if(a==="w"){
   if(G.ph!=="play"||!R)return G.ph==="review"?"خلص الوقت ⏱":false;
   if(G.hz)return"الجولة متوقفة مؤقتًا ⏸";
   if(now>R.dl+400)return"خلص الوقت ⏱";
   const x=String((d&&d.x)||"").replace(/\s+/g," ").trim().slice(0,30),nx=norm(x);
   if(!nx)return"اكتب كلمة";
   const mine=R.words.filter(w=>w.pid===who.pid);
   if(mine.some(w=>w.nx===nx))return"كتبت هذي الكلمة قبل";
   if(mine.length>=80)return"وصلت الحد (80 كلمة)";
   R.words.push({id:++G.wid,pid:who.pid,nm:ctx.pname(who.pid),t:who.side,x,nx,at:now,st:0});return true}
  if(a==="del"){
   if(G.ph!=="play"||!R||G.hz||now>R.dl+400)return false;
   const i=R.words.findIndex(w=>w.id===(d&&d.id));if(i<0)return false;
   if(R.words[i].pid!==who.pid)return"ما تقدر تحذف كلمة غيرك";
   R.words.splice(i,1);return true}
  return false},

 ctl(G,c,d,ctx){const now=ctx.now(),R=G.rounds[G.r];
  if(c==="dur"&&G.ph==="ready"){const v=+(d&&d.v);if(!DURS.includes(v))return false;G.dur=v;return true}
  if(c==="go"&&G.ph==="ready"){const k=G.k==="r"?4+cr(2):(G.k===5?5:4);const t0=now+3600;
   G.rounds[G.r]={L:pickSet(G,k),t0,dl:t0+G.dur*1000,dur:G.dur,words:[]};G.ph="intro";G.hz=0;ctx.log(`${RN[G.r]}: الحروف ${G.rounds[G.r].L.join(" ")}`,"sys");return true}
  if(c==="hold"&&["intro","play","show","final"].includes(G.ph)){if(G.hz)resume(G,now);else hold(G,now);return true}
  if(c==="end"&&(G.ph==="play"||G.ph==="intro")&&R){if(G.hz)resume(G,now);R.dl=Math.min(R.dl,now);if(R.t0>now)R.t0=now;G.ph="review";ctx.log(`الهوست أنهى ${RN[G.r]}`,"sys");return true}
  if((c==="st"||c==="bulk")&&(G.ph==="review"||G.ph==="done3")){const r=+(d&&d.r),s=+(d&&d.s);if(!(r>=0&&r<=G.r)||![1,-1,0].includes(s))return false;const RR=G.rounds[r];if(!RR)return false;
   if(c==="st"){const w=RR.words.find(w=>w.id===(d&&d.id));if(!w)return false;w.st=s;return true}
   const t=+(d&&d.t);RR.words.forEach(w=>{if(w.t===t&&w.st===0)w.st=s});return true}
  if(c==="ok"&&G.ph==="review"){if(pending(G,G.r))return"فيه كلمات ما راجعتها";
   if(G.r<2){const teams=[0,1].map(t=>accList(G,G.r,t,false));G.sh={at:now+1300,step:1400,n:Math.max(teams[0].length,teams[1].length),L:R.L,teams,done:0};G.hz=0;G.ph="show"}
   else G.ph="done3";
   ctx.log(`الهوست اعتمد نتائج ${RN[G.r]}`,"sys");return true}
  if(c==="back"&&(G.ph==="show"||G.ph==="done3")){G.ph="review";G.sh=null;G.hz=0;return true}
  if(c==="skip"&&G.ph==="show"&&G.sh){if(G.hz)resume(G,now);G.sh.at=now-G.sh.n*G.sh.step;G.sh.done=1;return true}
  if(c==="skip"&&G.ph==="final"&&G.fin){if(G.hz)resume(G,now);const L=finLay(G.fin);G.fin.at-=L.winAt-now;applyFinal(G,ctx);return true}
  if(c==="next"&&G.ph==="show"){if(!G.sh||!G.sh.done)return"خلّ العرض يخلص أول";G.r++;newRound(G);return true}
  if(c==="fin"&&G.ph==="done3"){if(pending(G,2))return"فيه كلمات ما راجعتها";
   const rounds=[0,1,2].map(r=>({L:G.rounds[r]?G.rounds[r].L:[],m:mult(r),teams:[0,1].map(t=>accList(G,r,t,true)),tot:[tot(G,r,0),tot(G,r,1)]}));
   const T=[0,1].map(t=>rounds.reduce((a,R)=>a+R.tot[t],0));
   G.fin={at:now+1200,step:850,rounds,tot:T,w:T[0]===T[1]?-1:T[0]>T[1]?0:1};G.hz=0;G.ph="final";ctx.log("بدأ عرض النتائج النهائية لتحدي الحروف","sys");return true}
  if(c==="redo"){if(G.ph==="ready"||G.ph==="intro"||G.ph==="play"){newRound(G);ctx.log(`الهوست أعاد ${RN[G.r]} من جديد`,"sys");return true}
   return"إعادة الجولة متاحة قبل ما يخلص وقتها بس. للتعديل استخدم المراجعة"}
  return false},

 tick(G,ctx){const now=ctx.now(),R=G.rounds[G.r];if(G.hz)return false;
  if(G.ph==="intro"&&R&&now>=R.t0){G.ph="play";return true}
  if(G.ph==="play"&&R&&now>=R.dl){G.ph="review";ctx.log(`خلص وقت ${RN[G.r]}: ${n(R.words.length)} كلمة`,"sys");return true}
  if(G.ph==="show"&&G.sh&&!G.sh.done&&now>=G.sh.at+Math.max(0,G.sh.n-1)*G.sh.step+600){G.sh.done=1;return true}
  if(G.ph==="final"&&G.fin&&!G.applied&&now>=finLay(G.fin).winAt){applyFinal(G,ctx);return true}
  return false},
 onPause(G,v,ctx){const now=ctx.now();if(v){if(!G.hz&&["intro","play","show","final"].includes(G.ph)){hold(G,now);G.hzE=1}}else if(G.hzE)resume(G,now)},
 render
});
function applyFinal(G,ctx){if(G.applied)return;G.applied=1;const T=G.fin.tot;
 [0,1].forEach(t=>ctx.add(t,T[t],`تحدي الحروف (${RN.map((x,r)=>n(G.fin.rounds[r].tot[t])).join(" + ")})`,`ltr:${G.gid}:${t}`))}

/* ============================================================ screens */
const X2='<bdi dir="ltr">×2</bdi>';
const sfx=(api,k)=>{try{const s=api&&api.sfx;s&&s[k]&&s[k]()}catch(e){}};
const tiles=L=>`<div class="lt-L">${(L||[]).map(c=>`<b>${esc(c)}</b>`).join("")}</div>`;
const chips=h=>`<span class="lt-hc">${(h||[]).map(c=>`<i>${esc(c)}</i>`).join("")}</span>`;
function head(v){return`<div class="lt-hd"><h3>تحدي الحروف <span aria-hidden="true">🔤</span></h3><span class="lt-rn">${RN[v.r]}</span>${v.r===2?'<span class="lt-x2">${X2} نقاط مضاعفة</span>':""}</div>`}
function x2Ban(v){return v.r===2?`<div class="lt-x2b">🔥 الجولة الثالثة والأخيرة: كل حرف بـ<b>10</b> نقاط بدل 5</div>`:""}
function render(el,v,api){
 if(!v||v.ph==null){el.innerHTML='<div class="lt"><p class="muted">…</p></div>';return}
 if(v.err){el.innerHTML='<div class="lt"><p class="muted">صار خطأ في عرض اللعبة</p></div>';return}
 const st=el._lt||(el._lt={pend:[]});st.v=v;st.api=api;bind(el);
 const key=`${v.gid}|${v.ph}|${v.r}|${v.role}|${v.side}`;
 if(st.key!==key){const was=st.key;st.key=key;st._x={};st.nShow=-1;st.cd="";st.fstage="";
  el.innerHTML=`<div class="lt">${head(v)}<div class="lt-body">${body(v,api,st)}</div></div>`;
  if(was){if(v.ph==="review"&&v.role!=="host")sfx(api,"lock");if(v.ph==="show"||v.ph==="final")sfx(api,"stage");if(v.ph==="ready")sfx(api,"open")}}
 update(el,st,v,api);
 if(!st.raf)st.raf=requestAnimationFrame(()=>frame(el))}
function body(v,api,st){const host=v.role==="host";
 if(v.ph==="ready")return`<div class="lt-card lt-c">${x2Ban(v)}<div class="lt-big">${RN[v.r]}</div><div class="lt-L lt-q"><b>؟</b><b>؟</b><b>؟</b></div><p>${host?"اضغط «ابدأ» من لوحة التحكم. الحروف تطلع للكل بنفس اللحظة.":"⏳ استعدوا… الحروف بتطلع للكل بنفس اللحظة"}</p><p class="muted">المدة: ${n(v.dur)} ثانية · اكتب أي كلمة، والهوست يقبلها أو يرفضها</p></div>`;
 if(v.ph==="intro")return`<div class="lt-card lt-c">${x2Ban(v)}<div class="lt-cd"></div><p class="muted">جهّزوا أصابعكم ✍️</p></div>`;
 if(v.ph==="play"){const top=`${x2Ban(v)}${tiles(v.L)}<div class="lt-tm"><span class="s"></span><i><u></u></i></div>`;
  if(v.role==="player")return`${top}<form class="lt-in" autocomplete="off"><input class="lt-inp" maxlength="24" placeholder="اكتب كلمة واضغط إرسال" aria-label="كلمة جديدة" enterkeyhint="send"><button type="submit" class="btn">إرسال</button></form><p class="lt-hint">اكتب أي كلمة تخطر ببالك، والأفضل فيها حروف من: <b>${(v.L||[]).join(" · ")}</b>. الهوست يقرر.</p><div class="lt-my"></div>`;
  if(host)return`${top}<div class="lt-cols lt-live"></div>`;
  if(v.side===0||v.side===1)return`${top}<div class="lt-cols lt-one"></div>`;
  return`${top}<p class="lt-c lt-wait">✍️ الفرق تكتب كلماتها الحين…</p>`}
 if(v.ph==="review"||v.ph==="done3"){
  if(host)return`<div class="lt-rv"></div>`;
  const msg=v.ph==="done3"?"🏁 خلصت الجولة الأخيرة! النتائج النهائية جاية…":"⏱ خلص الوقت! الهوست يراجع الكلمات…";
  return`${v.L?tiles(v.L):""}<div class="lt-card lt-c"><div class="lt-big2">${msg}</div><p class="muted">النقاط تبقى مخفية لين النتائج النهائية</p></div>${v.role==="player"?'<div class="lt-my"></div>':""}`}
 if(v.ph==="show"&&v.sh)return`<p class="lt-c lt-sub">الكلمات المقبولة في ${RN[v.r]}</p>${tiles(v.sh.L)}<div class="lt-cols lt-show">${[0,1].map(t=>`<div class="lt-col" style="--tc:${TC[t]}"><h4>${esc(api.teamName(t))}</h4><ol></ol></div>`).join("")}</div><p class="lt-c lt-end" hidden></p>`;
 if(v.ph==="final"&&v.fin)return`<div class="lt-ban">🏆 النتائج النهائية</div><div class="lt-cols lt-fin">${[0,1].map(t=>`<div class="lt-col" style="--tc:${TC[t]}"><h4>${esc(api.teamName(t))}</h4><ol></ol></div>`).join("")}</div><div class="lt-tab" hidden></div><div class="lt-win" hidden></div>`;
 return""}
function myList(v,st){const my=v.my||[];const have=new Set(my.map(w=>norm(w.x)));st.pend=st.pend.filter(p=>!have.has(p.nx)&&Date.now()-p.at<8000);
 const can=v.ph==="play";
 return`<h4>كلماتك <small>(${n(my.length)})</small></h4><ul>${my.slice().reverse().map(w=>`<li><span>${esc(w.x)}</span>${can?`<button type="button" data-del="${w.id}" aria-label="احذف ${esc(w.x)}">✕</button>`:""}</li>`).join("")}${st.pend.map(p=>`<li class="pd"><span>${esc(p.x)}</span><small>يرسل…</small></li>`).join("")}</ul>${!my.length&&!st.pend.length?'<p class="muted">ما كتبت شي للحين</p>':""}`}
function put(el,sel,h){const e=el.querySelector(sel);if(e&&e._h!==h){e._h=h;e.innerHTML=h}return e}
function update(el,st,v,api){const host=v.role==="host";
 if(v.ph==="play"||v.ph==="review"||v.ph==="done3"){if(v.role==="player")put(el,".lt-my",myList(v,st))}
 if(v.ph==="play"&&host)put(el,".lt-live",[0,1].map(t=>`<div class="lt-col" style="--tc:${TC[t]}"><h4>${esc(api.teamName(t))} <small>(${n(v.live[t].length)})</small></h4><ol>${v.live[t].map(w=>`<li><b>${esc(w.x)}</b><small>${esc(w.nm)}</small></li>`).join("")}</ol></div>`).join(""));
 if(v.ph==="play"&&!host&&v.team)put(el,".lt-one",`<div class="lt-col" style="--tc:${TC[v.side]}"><h4>كلمات ${esc(api.teamName(v.side))} <small>(${n(v.team.length)})</small></h4><ol>${v.team.map(w=>`<li><b>${esc(w.x)}</b><small>${esc(w.nm)}</small></li>`).join("")}</ol></div>`);
 if((v.ph==="review"||v.ph==="done3")&&host)put(el,".lt-rv",reviewHTML(v,api,st))}
function reviewHTML(v,api,st){const hr=v.hr||[];if(!hr.length)return"";if(st.tab==null||!hr.some(x=>x.r===st.tab))st.tab=v.r;const R=hr.find(x=>x.r===st.tab);
 const tabs=hr.length>1?`<div class="lt-tabs">${hr.map(x=>`<button type="button" data-tab="${x.r}" aria-pressed="${x.r===st.tab}">${RN[x.r]}${x.cols.some(c=>c.some(w=>w.st===0))?" •":""}</button>`).join("")}</div>`:"";
 const stTxt=w=>w.st===1?(w.dup?'<em class="ok dp">مقبولة · مكررة</em>':'<em class="ok">مقبولة</em>'):w.st===-1?'<em class="no">مرفوضة</em>':'<em class="pe">بانتظارك</em>';
 const col=t=>{const L=R.cols[t];return`<div class="lt-col lt-rc" style="--tc:${TC[t]}"><h4>${esc(api.teamName(t))} <small>(${n(L.length)} كلمة)</small><span class="lt-sum" dir="ltr">${n(R.tot[t])}</span></h4>
  <div class="lt-bulk"><button type="button" data-bulk="1" data-t="${t}">✓ اقبل الباقي</button><button type="button" data-bulk="-1" data-t="${t}">✕ ارفض الباقي</button></div>
  <ul>${L.map(w=>`<li class="s${w.st}${w.dup?" dup":""}"><div class="w"><b>${esc(w.x)}</b><small>${esc(w.nm)}</small></div><div class="m">${chips(w.h)}<span class="p" dir="ltr">${w.dup?"0":n(w.pot)}</span>${w.dup?'<span class="dt">مكررة</span>':""}${stTxt(w)}</div><div class="b"><button type="button" class="y" data-st="1" data-id="${w.id}" aria-pressed="${w.st===1}" aria-label="اقبل ${esc(w.x)}">✓</button><button type="button" class="n" data-st="-1" data-id="${w.id}" aria-pressed="${w.st===-1}" aria-label="ارفض ${esc(w.x)}">✕</button></div></li>`).join("")||'<li class="muted">ما كتبوا ولا كلمة</li>'}</ul></div>`};
 return`${tabs}<div class="lt-rvh">${tiles(R.L)}<span>كل حرف = <b>${n(R.m)}</b> نقطة${R.r===2?" ("+X2+")":""}</span></div><div class="lt-cols">${col(0)}${col(1)}</div><p class="muted lt-c">${v.ph==="done3"?"راجعت الجولة الأخيرة. تقدر تعدّل أي قرار قبل «اعرض النتائج النهائية».":"قرارك يتغير بأي وقت قبل النتائج النهائية. الكلمة المكررة في نفس الفريق تنحسب مرة وحدة."} النقاط اللي هنا تشوفها أنت بس.</p>`}

/* ------------------------------------------------ timing loop (shared clock) */
function frame(el){const st=el._lt;if(!st)return;if(!el.isConnected){st.raf=0;return}st.raf=requestAnimationFrame(()=>frame(el));
 const v=st.v,api=st.api;if(!v||!api)return;const now=v.hz||api.now();
 if(v.ph==="intro"&&v.t0){const r=v.t0-now;const lab=r>2400?"3":r>1400?"2":r>400?"1":"يلا!";if(st.cd!==lab){st.cd=lab;const c=el.querySelector(".lt-cd");if(c){c.textContent=lab;c.style.animation="none";void c.offsetWidth;c.style.animation=""}sfx(api,lab==="يلا!"?"start":"tick")}}
 if(v.ph==="play"&&v.dl){const tm=el.querySelector(".lt-tm");if(tm){const rem=Math.max(0,v.dl-now),tot=Math.max(1,v.dl-v.t0);const s=Math.ceil(rem/1000);const sp=tm.querySelector(".s");const tx=v.hz?`⏸ ${n(s)}`:n(s);if(sp.textContent!==tx){sp.textContent=tx;if(!v.hz&&s<=5&&s>0)sfx(api,"tick")}
   tm.querySelector("u").style.transform=`scaleX(${(rem/tot).toFixed(4)})`;tm.classList.toggle("low",s<=5);tm.classList.toggle("hz",!!v.hz)}
  const inp=el.querySelector(".lt-inp");if(inp){const open=!v.hz&&now>=v.t0&&now<v.dl;if(inp.disabled===open){inp.disabled=!open;const b=el.querySelector(".lt-in button");if(b)b.disabled=!open;inp.placeholder=open?"اكتب كلمة واضغط إرسال":v.hz?"الجولة متوقفة مؤقتًا":"خلص الوقت"}}}
 if(v.ph==="show"&&v.sh){const S=v.sh;const k=Math.max(0,Math.min(S.n,Math.floor((now-S.at)/S.step)+1));if(k!==st.nShow){const grew=k>st.nShow&&st.nShow>=0;st.nShow=k;
   el.querySelectorAll(".lt-show .lt-col").forEach((c,t)=>{c.querySelector("ol").innerHTML=S.teams[t].slice(0,k).map((w,i)=>`<li class="${i===k-1?"nw":""}"><b>${esc(w.x)}</b><small>${esc(w.nm)}</small></li>`).join("")});
   if(grew)sfx(api,"pop");const e=el.querySelector(".lt-end");if(e){const done=k>=S.n;e.hidden=!done;e.textContent=!S.n?"ما فيه كلمات مقبولة في هذي الجولة":v.r<2?"⏳ بانتظار الهوست يبدأ الجولة الجاية":""}}}
 if(v.ph==="final"&&v.fin)finFrame(el,st,v,api,now)}
function finRows(F){const rows=[];F.rounds.forEach((R,r)=>{rows.push({hd:r});const k=Math.max(1,R.teams[0].length,R.teams[1].length);for(let i=0;i<k;i++)rows.push({r,i})});return rows}
function finFrame(el,st,v,api,now){const F=v.fin,L=finLay(F),rows=finRows(F);const k=Math.max(0,Math.min(rows.length,Math.floor((now-F.at)/F.step)+1));
 if(k!==st.nShow){const grew=k>st.nShow&&st.nShow>=0;st.nShow=k;
  el.querySelectorAll(".lt-fin .lt-col").forEach((c,t)=>{c.querySelector("ol").innerHTML=rows.slice(0,k).map(x=>{if(x.hd!=null){const R=F.rounds[x.hd];return`<li class="hd${x.hd===2?" x2":""}">${RN[x.hd]}${x.hd===2?" · "+X2:""} ${tiles(R.L)}</li>`}
    const w=F.rounds[x.r].teams[t][x.i];if(!w)return x.i===0&&!F.rounds[x.r].teams[t].length?'<li class="em">ما فيه كلمات مقبولة</li>':'<li class="em"></li>';
    return`<li class="${x.r===2?"x2":""}"><b>${esc(w.x)}</b><small>${esc(w.nm)}</small>${chips(w.h)}<span class="p" dir="ltr">+${n(w.pts)}</span></li>`}).join("")});
  if(grew)sfx(api,"pop")}
 const stg=now>=L.winAt?"w":now>=L.tabAt?"t":"";if(stg!==st.fstage){st.fstage=stg;const tb=el.querySelector(".lt-tab"),wn=el.querySelector(".lt-win");
  if(stg){tb.hidden=false;tb.innerHTML=`<table><thead><tr><th>الجولة</th>${[0,1].map(t=>`<th style="color:${TC[t]}">${esc(api.teamName(t))}</th>`).join("")}</tr></thead><tbody>${F.rounds.map((R,r)=>`<tr class="${r===2?"x2":""}"><td>${RN[r]}${r===2?" ("+X2+")":""}</td><td dir="ltr">${n(R.tot[0])}</td><td dir="ltr">${n(R.tot[1])}</td></tr>`).join("")}<tr class="sum"><td>الإجمالي</td><td dir="ltr">${n(F.tot[0])}</td><td dir="ltr">${n(F.tot[1])}</td></tr></tbody></table>`;sfx(api,"coin");tb.scrollIntoView&&tb.scrollIntoView({block:"nearest",behavior:"smooth"})}
  if(stg==="w"){wn.hidden=false;wn.innerHTML=F.w===-1?`<div class="lt-wb tie">🤝 تعادل! ${n(F.tot[0])} مقابل ${n(F.tot[1])}</div>`:`<div class="lt-wb" style="--tc:${TC[F.w]}">🏆 الفائز ${esc(api.teamName(F.w))}!<small>${n(F.tot[F.w])} مقابل ${n(F.tot[1-F.w])}</small></div><div class="lt-conf" aria-hidden="true">${Array.from({length:26},(_,i)=>`<i style="--x:${(i*37)%100}%;--d:${(i%7)*.18}s;--c:${["#ffd23f","#ff4d4d","#3b8bff","#5fe07a","#ff8cc0"][i%5]}"></i>`).join("")}</div>`;sfx(api,F.w===-1?"ok":"win");wn.scrollIntoView&&wn.scrollIntoView({block:"nearest",behavior:"smooth"})}}}

/* ------------------------------------------------ input */
function bind(el){if(el._ltB)return;el._ltB=1;
 el.addEventListener("submit",e=>{const f=e.target.closest(".lt-in");if(!f)return;e.preventDefault();const st=el._lt,v=st.v,api=st.api;const i=f.querySelector("input");const x=i.value.replace(/\s+/g," ").trim();if(!x)return;
  const nx=norm(x);if(!nx)return;
  if((v.my||[]).some(w=>norm(w.x)===nx)||st.pend.some(p=>p.nx===nx)){api.flash&&api.flash("كتبتها قبل");return}
  api.send("w",{x});st.pend.push({x,nx,at:Date.now()});i.value="";i.focus();sfx(api,"pop");update(el,st,v,api)});
 el.addEventListener("click",e=>{const st=el._lt;if(!st)return;const v=st.v,api=st.api;
  const dl=e.target.closest("[data-del]");if(dl&&v.role==="player"){api.send("del",{id:+dl.dataset.del});dl.disabled=true;return}
  if(v.role!=="host")return;
  const tb=e.target.closest("[data-tab]");if(tb){st.tab=+tb.dataset.tab;update(el,st,v,api);return}
  const s=e.target.closest("[data-st]");if(s){const cur=s.getAttribute("aria-pressed")==="true";api.ctl("st",{r:st.tab,id:+s.dataset.id,s:cur?0:+s.dataset.st});sfx(api,"click");return}
  const b=e.target.closest("[data-bulk]");if(b){api.ctl("bulk",{r:st.tab,t:+b.dataset.t,s:+b.dataset.bulk});sfx(api,"click")}})}

/* ------------------------------------------------ style */
const CSS=`
#ltr [data-nx="legacy"]{display:none!important}
.lt{display:grid;gap:12px;color:#fff;font-family:Tajawal,system-ui,sans-serif}
.lt-hd{display:flex;align-items:center;gap:8px 12px;flex-wrap:wrap;background:#0a0826;border:3px solid #ff8c3a;box-shadow:4px 4px 0 #000;padding:8px 12px}
.lt-hd h3{margin:0;font-family:Lalezar,Tajawal,sans-serif;font-weight:400;font-size:clamp(26px,4.4vw,36px);color:#ffd23f;text-shadow:3px 3px 0 #000}
.lt-rn{margin-inline-start:auto;font-weight:800;background:#261d6e;border:2px solid #000;padding:4px 10px;box-shadow:2px 2px 0 #000}
.lt-x2{font-weight:900;background:#ff3d86;color:#fff;border:2px solid #000;padding:4px 10px;box-shadow:2px 2px 0 #000;animation:ltPulse 1.2s infinite}
.lt-x2b{background:linear-gradient(90deg,#ff3d86,#ff8c3a);border:3px solid #000;box-shadow:4px 4px 0 #000;padding:8px 12px;font-weight:900;font-size:18px;text-align:center}.lt-x2b b{font-size:1.3em}
.lt-card{background:#15103f;border:3px solid #ff8c3a;box-shadow:5px 5px 0 #000;padding:18px;display:grid;gap:10px}
.lt-c{text-align:center}.lt-card p{margin:0}
.lt-big{font-family:Lalezar,Tajawal;font-size:clamp(34px,7vw,60px);color:#ffd23f;text-shadow:4px 4px 0 #000;line-height:1.1}
.lt-big2{font-family:Lalezar,Tajawal;font-size:clamp(24px,4.6vw,36px);color:#ffd23f;text-shadow:3px 3px 0 #000}
.lt-cd{font-family:Lalezar,Tajawal;font-size:clamp(90px,22vw,170px);line-height:1.1;color:#ffd23f;text-shadow:6px 6px 0 #000;animation:ltPop .8s}
.lt-L{display:flex;justify-content:center;gap:clamp(8px,2vw,16px);flex-wrap:wrap}
.lt-L b{display:grid;place-items:center;width:clamp(58px,15vw,96px);aspect-ratio:1;font-family:"Tajawal","Noto Kufi Arabic",Lalezar,sans-serif;font-weight:900!important;font-weight:400;font-size:clamp(40px,9vw,64px);color:#0a0826;background:linear-gradient(#fff6c8,#ffd23f);border:4px solid #000;box-shadow:5px 5px 0 #000;animation:ltPop .5s backwards}
.lt-L b:nth-child(2){animation-delay:.08s}.lt-L b:nth-child(3){animation-delay:.16s}.lt-L b:nth-child(4){animation-delay:.24s}
.lt-L b:nth-child(5){animation-delay:.32s}
.lt-L:not(.lt-q) b:nth-child(odd){transform:translateY(-6px) rotate(-3deg)}.lt-L:not(.lt-q) b:nth-child(even){transform:translateY(6px) rotate(3deg)}
.lt-L{direction:rtl}
.lt-L.lt-q b{background:#261d6e;color:#b9b3ff}
.lt-tm{display:flex;align-items:center;gap:10px}
.lt-tm .s{font-family:Lalezar,Tajawal;font-size:34px;min-width:2.4em;text-align:center;color:#ffd23f;text-shadow:3px 3px 0 #000}
.lt-tm i{flex:1;height:16px;background:#0a0826;border:3px solid #000;overflow:hidden}.lt-tm u{display:block;height:100%;background:linear-gradient(90deg,#5fe07a,#ffd23f 60%,#ff8c3a);transform-origin:right center;text-decoration:none}
.lt-tm.low .s{color:#ff4d4d;animation:ltPulse .5s infinite}.lt-tm.low u{background:#ff4d4d}.lt-tm.hz u{background:#8892a6}
.lt-in{display:flex;gap:8px}.lt-in input{flex:1;min-width:0;font:800 22px Tajawal,sans-serif;padding:12px 14px;background:#0a0826;color:#fff;border:3px solid #ffd23f;box-shadow:3px 3px 0 #000}
.lt-in input:disabled{opacity:.5;border-color:#555}.lt-in .btn{font-size:20px;padding-inline:22px}
.lt-hint{margin:0;color:#cfd4ff;font-weight:700;text-align:center}.lt-hint b{color:#ffd23f;font-size:1.15em}
.lt-my{background:#0a0826;border:3px solid #3b3480;padding:10px 12px}.lt-my h4{margin:0 0 8px;color:#ffd23f}
.lt-my ul{list-style:none;margin:0;padding:0;display:flex;flex-wrap:wrap;gap:6px}
.lt-my li{display:flex;align-items:center;gap:6px;background:#261d6e;border:2px solid #000;padding:5px 10px;font-weight:800;font-size:18px;animation:ltPop .3s}
.lt-my li.pd{opacity:.55}.lt-my li small{font-size:12px;color:#b9b3ff}
.lt-my li button{background:none;border:0;color:#ff8c8c;font:900 15px Tajawal;cursor:pointer;padding:0 2px}
.lt-cols{display:grid;grid-template-columns:1fr 1fr;gap:10px;align-items:start}
.lt-col{background:#0a0826;border:3px solid var(--tc);box-shadow:4px 4px 0 #000;padding:10px;min-width:0}
.lt-col h4{margin:0 0 8px;color:var(--tc);font-family:Lalezar,Tajawal;font-weight:400;font-size:clamp(20px,3.4vw,26px);display:flex;align-items:center;gap:6px;flex-wrap:wrap}.lt-col h4 small{color:#cfd4ff;font-family:Tajawal;font-size:13px;font-weight:700}
.lt-col ol{list-style:none;margin:0;padding:0;display:grid;gap:6px}
.lt-col ol li{display:flex;flex-wrap:wrap;align-items:baseline;gap:4px 8px;background:#ffffff0d;border:2px solid #ffffff1f;padding:6px 10px}
.lt-col ol li b{font-size:clamp(17px,3vw,22px);font-weight:900}.lt-col ol li small{color:#cfd4ff;font-weight:700}
.lt-col ol li.nw{animation:ltIn .45s}
.lt-one{grid-template-columns:1fr}
.lt-wait,.lt-sub,.lt-end{font-weight:800;color:#cfd4ff;margin:0}
.lt-hc{display:inline-flex;gap:3px}.lt-hc i{font-style:normal;font-weight:900;background:#ffd23f;color:#0a0826;border:2px solid #000;padding:0 6px;line-height:1.5}
.lt-rv{display:grid;gap:10px}
.lt-tabs{display:flex;gap:6px;flex-wrap:wrap}.lt-tabs button{font:800 15px Tajawal;padding:6px 12px;background:#0a0826;color:#fff;border:3px solid #3b3480;cursor:pointer}.lt-tabs button[aria-pressed="true"]{border-color:#ffd23f;background:#261d6e}
.lt-rvh{display:flex;align-items:center;gap:12px;justify-content:center;flex-wrap:wrap;font-weight:800}.lt-rvh .lt-L b{width:54px;font-size:34px}
.lt-sum{margin-inline-start:auto;font-family:Lalezar,Tajawal;color:#ffd23f;font-size:24px}
.lt-bulk{display:flex;gap:6px;margin-bottom:8px}.lt-bulk button{flex:1;font:800 13px Tajawal;padding:5px;background:#261d6e;color:#fff;border:2px solid #000;cursor:pointer}
.lt-rc ul{list-style:none;margin:0;padding:0;display:grid;gap:6px}
.lt-rc li{display:grid;grid-template-columns:1fr auto;gap:4px 8px;align-items:center;background:#ffffff0d;border:2px solid #ffffff22;border-inline-start:6px solid #8892a6;padding:6px 8px}
.lt-rc li.s1{border-inline-start-color:#5fe07a;background:#5fe07a14}.lt-rc li.s-1{border-inline-start-color:#ff4d4d;opacity:.6}.lt-rc li.dup{background:#ffb34714}
.lt-rc .w{display:flex;align-items:baseline;gap:8px;flex-wrap:wrap;min-width:0}.lt-rc .w b{font-size:20px;font-weight:900}.lt-rc .w small{color:#cfd4ff;font-weight:700}
.lt-rc .m{grid-column:1;display:flex;align-items:center;gap:6px;flex-wrap:wrap;font-size:13px}
.lt-rc .m .p{font-weight:900;color:#ffd23f;font-size:15px}.lt-rc .m em{font-style:normal;font-weight:800;padding:0 6px;border:2px solid currentColor}
.lt-rc .m em.ok{color:#5fe07a}.lt-rc .m em.no{color:#ff8c8c}.lt-rc .m em.pe{color:#b9b3ff}.lt-rc .m .dt{color:#ffb347;font-weight:900}
.lt-rc .b{grid-column:2;grid-row:1/3;display:flex;gap:4px}
.lt-rc .b button{width:42px;height:42px;font:900 20px Tajawal;border:3px solid #000;cursor:pointer;background:#261d6e;color:#fff;box-shadow:2px 2px 0 #000}
.lt-rc .b .y[aria-pressed="true"]{background:#5fe07a;color:#0a0826}.lt-rc .b .n[aria-pressed="true"]{background:#ff4d4d}
.lt-ban{text-align:center;font-family:Lalezar,Tajawal;font-size:clamp(30px,6vw,48px);color:#ffd23f;text-shadow:3px 3px 0 #000}
.lt-fin li.hd{justify-content:center;background:#261d6e;border-color:#3b3480;font-weight:900;color:#ffd23f}.lt-fin li.hd .lt-L{display:inline-flex;gap:4px}.lt-fin li.hd .lt-L b{width:30px;font-size:20px;border-width:2px;box-shadow:none;animation:none}
.lt-fin li.hd.x2{background:#ff3d86;color:#fff}
.lt-fin li.x2{border-color:#ff3d86;background:#ff3d8620}
.lt-fin li .p{margin-inline-start:auto;font-weight:900;color:#5fe07a}.lt-fin li.x2 .p{color:#ffd23f}
.lt-fin li.em{min-height:12px;background:none;border-color:transparent}
.lt-tab table{width:100%;border-collapse:collapse;background:#0a0826;border:3px solid #ffd23f;box-shadow:5px 5px 0 #000;font-size:18px;animation:ltPop .5s}
.lt-tab th,.lt-tab td{padding:8px 10px;border-bottom:2px solid #ffffff1f;text-align:center;font-weight:800}.lt-tab th{font-family:Lalezar,Tajawal;font-weight:400;font-size:22px}
.lt-tab tr.x2 td{color:#ff8cc0}.lt-tab tr.sum td{font-family:Lalezar,Tajawal;font-weight:400;font-size:28px;color:#ffd23f}
.lt-win{position:relative;overflow:hidden}
.lt-wb{text-align:center;font-family:Lalezar,Tajawal;font-size:clamp(34px,8vw,64px);color:#fff;background:var(--tc,#261d6e);border:4px solid #000;box-shadow:0 0 0 4px #ffd23f,6px 6px 0 #000;padding:14px;text-shadow:3px 3px 0 #000;animation:ltPop .7s;display:grid}
.lt-wb small{font-family:Tajawal;font-weight:900;font-size:.4em}.lt-wb.tie{background:#261d6e}
.lt-conf i{position:absolute;top:-10px;left:var(--x);width:9px;height:14px;background:var(--c);animation:ltFall 2.6s var(--d) infinite linear}
@keyframes ltFall{to{transform:translateY(260px) rotate(540deg);opacity:0}}
@keyframes ltPop{0%{transform:scale(.6);opacity:0}60%{transform:scale(1.08);opacity:1}100%{transform:scale(1)}}
@keyframes ltIn{from{transform:translateY(-8px);opacity:0}to{transform:none;opacity:1}}
@keyframes ltPulse{50%{opacity:.6}}
@media(max-width:560px){.lt-col{padding:7px}.lt-rc .w b{font-size:17px}.lt-rc .b button{width:36px;height:36px}.lt-in input{font-size:19px}}
`;
if(!document.getElementById("ltCss")){const s=document.createElement("style");s.id="ltCss";s.textContent=CSS;document.head.appendChild(s)}
N.ltrTest={norm,hits,calc,tot,finLay,genL,mult};
})();
