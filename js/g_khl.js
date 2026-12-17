/* =====================================================================
   خلصها 👑 — فريقين يتناوبون على لوحة 28 حرف عربي.
   الهوست يكتب سؤال (مثل: اذكر تطبيق على الجوال)، والفريق صاحب الدور يختار حرف
   ويقول إجابة تبدأ فيه. الهوست يقبل (ينطفي الحرف وينتقل الدور) أو يرفض (يحاول مرة ثانية).
   لكل فريق قلبين و20 ثانية بكل دور: خلص الوقت = يخسر قلب وينتقل الدور.
   اللي يخسر قلبينه يخسر الجولة، والفريق الثاني ياخذ 30 نقطة.
   كل شي (المؤقت والقلوب والنقاط والدور) محسوب عند جهاز الهوست فقط.
   ===================================================================== */
(function(){
"use strict";
const N=window.NET,X=window.TFH;if(!N||!X)return;
const {esc,n,TC,teamName}=N;
const LET="أبتثجحخدذرزسشصضطظعغفقكلمنهوي".split("");
const WIN=30,HEARTS=2,UNDO=12;
const AVK=["tomato","pickle","potato","donut","fish","crab","olive","eggplant"];
const QS=["اذكر تطبيق على الجوال","اذكر شي يؤكل","اذكر اسم دولة","اذكر اسم حيوان","اذكر شي موجود في البيت","اذكر اسم مدينة سعودية","اذكر ماركة سيارة","اذكر اسم لاعب كورة","اذكر مهنة","اذكر شي تلقاه في المطبخ","اذكر اسم فاكهة أو خضار","اذكر شي تلبسه","اذكر اسم مسلسل أو فيلم","اذكر شي تشوفه في البحر","اذكر اسم ولد","اذكر اسم بنت","اذكر لعبة فيديو","اذكر اسم نادي رياضي","اذكر شي تشتريه من البقالة","اذكر شي له عجلات"];
/* الفريق 1 (الأزرق) يبدأ أول جولة، وبعدها تتناوب */
/* لون لوحة كل فريق من اسمه (الأحمر/الأخضر/الأزرق…)، والافتراضي: الأول أحمر والثاني أزرق مثل التصميم */
const COLS=[["أحمر","red"],["أخضر","green"],["أزرق","blue"],["أصفر","gold"],["ذهبي","gold"],["بنفسجي","purple"],["برتقالي","orange"],["وردي","pink"]];
const tcol=(nm,t)=>{const f=COLS.find(([w])=>String(nm).includes(w));return"c-"+(f?f[1]:t?"blue":"red")};
const firstTurn=r=>r%2===0?1:0;

/* ---------------------------------------------------------------- منطق اللعبة (عند الهوست) */
function snap(G,now){return JSON.stringify({ph:G.ph,turn:G.turn,hearts:G.hearts,used:G.used,sel:G.sel,left:G.paused?G.left:Math.max(0,G.until-now),paused:G.paused,win:G.win,q:G.q,ref:G.ref})}
function push(G,ctx){G.undo.push(snap(G,ctx.now()));if(G.undo.length>UNDO)G.undo.shift()}
function startTurn(G,ctx){G.until=ctx.now()+G.T*1000;G.left=G.T*1000;G.sel=null;G.lostAt=0}
function fx(G,k,d){G.fx={k,id:++G.fxn,...(d||{})}}
function newRound(G){G.ph="q";G.q="";G.hearts=[HEARTS,HEARTS];G.used={};G.sel=null;G.paused=false;G.win=null;G.turn=firstTurn(G.round);G.undo=[];G.until=0;G.left=G.T*1000;G.ref=0}
function award(G,ctx,w){G.win=w;G.ph="rw";G.paused=false;G.score[w]+=WIN;G.awd++;
 ctx.add(w,WIN,`خلصها: ${teamName(w)} فاز بالجولة ${n(G.round+1)}`,`khl:${G.round}:${G.awd}`);ctx.log(`👑 ${teamName(w)} فاز بالجولة (+${n(WIN)})`,"pts");fx(G,"win",{t:w})}
function expire(G,ctx){if(G.ph!=="play"||G.paused)return;push(G,ctx);const t=G.turn;G.hearts[t]=Math.max(0,G.hearts[t]-1);G.sel=null;
 ctx.log(`⏰ خلص وقت ${teamName(t)} وخسر قلب`,"sys");
 if(G.hearts[t]<=0){fx(G,"heart",{t,last:1});award(G,ctx,1-t);return}
 fx(G,"heart",{t});G.turn=1-t;startTurn(G,ctx)}

N.reg({
 id:"khl",title:"خلصها 👑",skin:"kh-skin",
 how:"الهوست يكتب <b>سؤال</b> (مثل: اذكر تطبيق على الجوال). الفريق صاحب الدور <b>يختار حرف</b> ويقول إجابة تبدأ فيه. إذا قبلها الهوست <b>ينطفي الحرف</b> وينتقل الدور. لكل فريق <b>قلبين</b> و<b>20 ثانية</b> بكل دور: إذا خلص وقتك تخسر قلب. اللي يخسر قلبينه يخسر الجولة والفريق الثاني ياخذ <b>30 نقطة</b>.",
 defaults:()=>({rounds:5,T:20}),
 setupHTML(o){const seg=(k,vals,lab,fmt)=>`<div class="nx-opts"><b>${lab}</b><div class="seg2">${vals.map(v=>`<button type="button" data-nx="opt" data-k="${k}" data-v="${v}" aria-pressed="${String(o[k])===String(v)}">${fmt(v)}</button>`).join("")}</div></div>`;
  return seg("rounds",[3,5,7,10],"عدد الجولات",v=>`${n(v)} جولات`)+seg("T",[15,20,30],"وقت كل دور",v=>`${n(v)} ثانية`)},
 check(ctx){const a=ctx.team(0).length,b=ctx.team(1).length;if(!a||!b)return"تحتاج لاعب واحد على الأقل بكل فريق";return""},
 init(ctx,o){const G={R:[3,5,7,10].includes(+o.rounds)?+o.rounds:5,T:[15,20,30].includes(+o.T)?+o.T:20,round:0,score:[0,0],awd:0,fxn:0,fx:null,tie:false};newRound(G);return G},

 view(G,who,ctx){const host=who.role==="host",now=ctx.now();
  const v={ph:G.ph,rd:G.round+1,R:G.R,T:G.T,q:G.q,turn:G.turn,hearts:G.hearts.slice(),used:G.used,sel:G.sel,paused:G.paused,win:G.win,score:G.score.slice(),fx:G.fx,host,tie:G.tie,
   until:G.until,left:G.paused?G.left:Math.max(0,G.until-now),side:who.side,can:G.ph==="play"&&!G.paused&&(host||who.side===G.turn)};
  v.teams=[0,1].map(t=>({nm:teamName(t),c:tcol(teamName(t),t),pl:ctx.team(t).map((p,i)=>({nm:p.name,av:AVK.includes(p.av)?p.av:AVK[(i*2+t)%AVK.length],on:p.on,me:p.pid===who.pid}))}));
  v.phase=({q:"كتابة السؤال",play:G.paused?"إيقاف مؤقت":"اللعب",rw:"نهاية الجولة",over:"نهاية المباراة"})[G.ph]||"";
  if(host){const c=[];
   /* بالمسابقة التلقائية: إذا الهوست ما كتب سؤال خلال 25 ثانية ينتشر سؤال عشوائي (عشان اللعبة ما تعلق) */
   if(G.ph==="q")c.push({c:"qauto",d:QS[(G.round*7+G.ref*3)%QS.length],t:"🎲 انشر سؤال عشوائي"});
   if(G.ph==="play"){c.push({c:"ok",t:`✅ قبول (${G.sel?G.sel.l:"اختاروا حرف"})`,off:!G.sel,manual:true},{c:"no",t:"❌ رفض",off:!G.sel,manual:true},{c:G.paused?"resume":"pause",t:G.paused?"▶️ استئناف":"⏸ إيقاف مؤقت",ghost:true})}
   if(G.undo.length&&["play","rw"].includes(G.ph))c.push({c:"undo",t:"↶ تراجع",ghost:true});
   if(G.ph==="rw")c.push({c:"next",t:G.round>=G.R-1&&!G.tie?"🏁 النتيجة النهائية":"🔄 جولة جديدة"});
   if(G.ph!=="over")c.push({c:"end",t:"🏁 إنهاء المباراة",ghost:true});
   v.ctl=c;v.status=[]}
  return v},

 act(G,who,a,d,ctx){if(who.role!=="player")return"المتفرج يشاهد بس";
  if(a!=="pick")return"";return pick(G,who.side,d,ctx,who.name)},

 ctl(G,c,d,ctx){const now=ctx.now();
  if(c==="pick"){return pick(G,G.turn,d,ctx,"الهوست")}
  if(c==="qauto")c="q";
  if(c==="q"){if(G.ph!=="q")return"السؤال منشور";const q=String(d||"").replace(/\s+/g," ").trim().slice(0,90);if(q.length<2)return"اكتب السؤال أول";
   G.q=q;G.ph="play";G.paused=false;startTurn(G,ctx);fx(G,"start");ctx.log(`❓ ${q}`,"sys");return true}
  if(c==="ok"){if(G.ph!=="play")return"";if(G.paused)return"اللعبة موقفة";if(!G.sel)return"ما فيه حرف مختار";const l=G.sel.l;if(G.used[l]!=null)return"الحرف منطفي";
   push(G,ctx);G.used[l]=G.turn;fx(G,"ok",{l,t:G.turn});ctx.log(`✅ ${teamName(G.turn)}: حرف ${l}`,"act");
   if(Object.keys(G.used).length>=LET.length){/* خلصت الحروف قبل ما يخسر أحد: سؤال جديد وحروف جديدة والقلوب تبقى */
    G.used={};G.sel=null;G.ph="q";G.q="";G.turn=1-G.turn;G.ref++;fx(G,"refill");ctx.log("خلصت الحروف كلها! سؤال جديد والقلوب باقية","sys");return true}
   G.turn=1-G.turn;startTurn(G,ctx);return true}
  if(c==="no"){if(G.ph!=="play"||!G.sel)return"";push(G,ctx);fx(G,"no",{l:G.sel.l,t:G.turn});ctx.log(`❌ رفض إجابة ${teamName(G.turn)}`,"act");return true}
  if(c==="pause"){if(G.ph!=="play"||G.paused)return"";G.left=Math.max(0,G.until-now);G.paused=true;return true}
  if(c==="resume"){if(G.ph!=="play"||!G.paused)return"";G.paused=false;G.until=now+G.left;return true}
  if(c==="undo"){const s=G.undo.pop();if(!s)return"ما فيه شي ترجع له";const o=JSON.parse(s);
   if(G.ph==="rw"&&o.ph!=="rw"&&G.win!=null){/* تراجع عن فوز: نرجّع النقاط */G.score[G.win]-=WIN;ctx.add(G.win,-WIN,"خلصها: تراجع الهوست",`khl:u:${G.round}:${G.awd}`)}
   Object.assign(G,{ph:o.ph,turn:o.turn,hearts:o.hearts,used:o.used,sel:o.sel,paused:true,left:o.left,win:o.win,q:o.q,ref:o.ref});G.until=now+G.left;
   fx(G,"undo");ctx.log("↶ الهوست تراجع عن آخر إجراء (اللعبة موقفة، اضغط استئناف)","sys");return true}
  if(c==="next"){if(G.ph!=="rw")return"";
   if(G.round>=G.R-1||G.tie){if(G.score[0]===G.score[1]){G.tie=true;G.round++;newRound(G);ctx.log("تعادل! جولة فاصلة","sys");return true}G.ph="over";fx(G,"over");return true}
   G.round++;newRound(G);return true}
  if(c==="redo"){if(G.ph==="over")return"";if(G.ph==="rw"&&G.win!=null){G.score[G.win]-=WIN;ctx.add(G.win,-WIN,"خلصها: إعادة الجولة",`khl:r:${G.round}:${G.awd}`)}newRound(G);ctx.log("الهوست أعاد الجولة","sys");return true}
  if(c==="end"){if(G.ph==="play"&&!G.paused){G.left=Math.max(0,G.until-now)}G.ph="over";G.paused=false;fx(G,"over");return true}
  return""},

 tick(G,ctx){if(G.ph==="play"&&!G.paused&&ctx.now()>=G.until){expire(G,ctx);return true}return false},

 render(el,v,api){const st=el._st||(el._st={});st.v=v;st.api=api;bind(el);
  if(!v||v.ph==null){el.innerHTML='<div class="kh"><p class="muted">…</p></div>';return}
  const key=`${v.ph}|${v.rd}|${v.host&&!api.disp}`;
  if(st.key!==key){/* نحافظ على اللي يكتبه الهوست لو انبنت الشاشة من جديد */const inp=el.querySelector("#khQ");const keep=inp?inp.value:"";
   st.key=key;el.innerHTML=shell(v,api);const ni=el.querySelector("#khQ");if(ni&&keep)ni.value=keep;st.fxSeen=st.fxSeen||0}
  patch(el,v,api,st);live(el,v,api,st)}
});

function pick(G,side,d,ctx,who){if(G.ph!=="play")return"استنوا السؤال";if(G.paused)return"اللعبة موقفة شوي ⏸";
 if(side!==G.turn)return`مو دوركم! الدور على ${teamName(G.turn)}`;const l=d&&d.l;if(!LET.includes(l))return"";
 if(G.used[l]!=null)return"هذا الحرف منطفي";if(G.sel&&G.sel.l===l)return true;G.sel={l,t:G.turn};return true}

/* ---------------------------------------------------------------- العرض */
const snd=()=>{try{return localStorage.getItem("tfh-kh-snd")!=="0"}catch(_){return true}};
function sfx(api,k){if(!snd())return;const s=api.sfx||{};const f=s[k]||s.click;try{f&&f.call(s)}catch(_){}}
const hearts=(h,cls)=>`<span class="kh-hs ${cls||""}" aria-label="${n(h)} من ${n(HEARTS)} قلوب">${Array.from({length:HEARTS},(_,i)=>`<i class="${i<h?"on":"off"}">${i<h?"❤️":"🖤"}</i>`).join("")}</span>`;
function panel(v,t){const T=v.teams[t];const max=4;const pl=T.pl.slice(0,max);
 return`<section class="kh-tm t${t} ${T.c}${v.ph==="play"&&v.turn===t?" now":""}" aria-label="${esc(T.nm)}">
  <h3>${esc(T.nm)}</h3>${hearts(v.hearts[t],"h"+t)}<b class="kh-sc" dir="ltr">${n(v.score[t])}</b>
  <ul>${pl.map(p=>`<li class="${p.me?"me":""}${p.on?"":" off"}"><img src="img/ui/av_${esc(p.av)}.webp" alt="" draggable="false"><span>${esc(p.nm)}</span></li>`).join("")}${T.pl.length>max?`<li class="more"><span>+${n(T.pl.length-max)}</span></li>`:""}</ul></section>`}
function ring(){return`<div class="kh-tm-r" aria-live="off"><svg viewBox="0 0 44 44" aria-hidden="true"><circle cx="22" cy="22" r="19" class="bg"/><circle cx="22" cy="22" r="19" class="fg" pathLength="100"/></svg><b>0</b></div>`}
function shell(v,api){const hostUI=v.host&&!api.disp;
 return`<div class="kh kh-ph-${v.ph}${hostUI?" hc":""}">
 <i class="kh-curt l"></i><i class="kh-curt r"></i><i class="kh-ch l"></i><i class="kh-ch r"></i>
 <button type="button" class="kh-snd" data-kh="snd" aria-label="الصوت">${snd()?"🔊":"🔇"}</button>
 <div class="kh-top">${panel(v,0)}<div class="kh-mid"><img class="kh-logo" src="img/kh_logo.webp" alt="خلصها" draggable="false"><div class="kh-rd"></div>${ring()}<div class="kh-turn"></div></div>${panel(v,1)}</div>
 <div class="kh-q"><p></p></div>
 <div class="kh-board" role="group" aria-label="لوحة الحروف">${LET.map(l=>`<button type="button" class="kh-l" data-kh="pick" data-l="${l}"><span>${l}</span></button>`).join("")}</div>
 ${hostUI?`<div class="kh-host">
  <form class="kh-qf" hidden><label for="khQ">اكتب السؤال أو التصنيف</label><div class="kh-row"><input id="khQ" maxlength="90" autocomplete="off" placeholder="مثال: اذكر تطبيق على الجوال" enterkeyhint="send"><button type="submit" class="kh-gold">📣 انشر السؤال</button></div>
   <div class="kh-sugg">${QS.slice(0,8).map(q=>`<button type="button" data-kh="sugg" data-q="${esc(q)}">${esc(q)}</button>`).join("")}</div></form>
  <div class="kh-ctl"></div></div>`:""}
 <div class="kh-ov" hidden></div>
 </div>`}
function patch(el,v,api,st){const R=el.querySelector(".kh");if(!R)return;const hostUI=v.host&&!api.disp;
 R.classList.toggle("paused",!!v.paused);R.dataset.turn=v.turn;
 /* الفرق */
 [0,1].forEach(t=>{const p=R.querySelector(".kh-tm.t"+t);if(!p)return;p.classList.toggle("now",v.ph==="play"&&v.turn===t);
  const hs=p.querySelector(".kh-hs");const nh=hearts(v.hearts[t],"h"+t);if(hs.outerHTML!==nh)hs.outerHTML=nh;p.querySelector(".kh-sc").textContent=n(v.score[t]);
  const ul=p.querySelector("ul");const nu=panel(v,t).match(/<ul>[\s\S]*<\/ul>/)[0];if(ul.outerHTML!==nu)ul.outerHTML=nu});
 R.querySelector(".kh-rd").textContent=v.tie?"جولة فاصلة":`الجولة ${n(v.rd)} من ${n(v.R)}`;
 const turn=R.querySelector(".kh-turn");turn.className="kh-turn "+(v.ph==="rw"&&v.win!=null?v.teams[v.win].c:v.ph==="play"?v.teams[v.turn].c:"");
 turn.textContent=v.ph==="q"?(v.host?"اكتب السؤال وانشره":"الهوست يكتب السؤال…"):v.ph==="play"?(v.paused?"⏸ إيقاف مؤقت":`دور ${v.teams[v.turn].nm}`):v.ph==="rw"?`👑 ${v.teams[v.win].nm} فاز بالجولة`:"نهاية المباراة";
 const q=R.querySelector(".kh-q p");q.textContent=v.q?(v.q.endsWith("؟")||v.q.endsWith("?")?v.q:v.q+"؟"):(v.ph==="q"?"…":"");R.querySelector(".kh-q").classList.toggle("wait",!v.q);
 /* الحروف */
 R.querySelectorAll(".kh-l").forEach(b=>{const l=b.dataset.l,u=v.used[l];const sel=v.sel&&v.sel.l===l;
  b.classList.toggle("used",u!=null);b.classList.toggle("sel",!!sel);["c-red","c-green","c-blue","c-gold","c-purple","c-orange","c-pink"].forEach(c=>b.classList.toggle(c,!!sel&&v.teams[v.sel.t].c===c));
  b.disabled=u!=null||!v.can;b.setAttribute("aria-pressed",sel?"true":"false");b.setAttribute("aria-label",`حرف ${l}${u!=null?" (منطفي)":sel?" (مختار)":""}`)});
 R.querySelector(".kh-board").classList.toggle("mine",v.can);
 /* تحكم الهوست */
 if(hostUI){const f=R.querySelector(".kh-qf");f.hidden=v.ph!=="q";if(v.ph==="q"&&!f.dataset.shown){f.dataset.shown=1;const i=f.querySelector("input");try{i.focus({preventScroll:true})}catch(_){}}if(v.ph!=="q")delete f.dataset.shown;
  const c=R.querySelector(".kh-ctl");const H=ctlHTML(v);if(c._h!==H){c._h=H;c.innerHTML=H}}
 /* المؤثرات (مرة وحدة لكل حدث) */
 if(v.fx&&v.fx.id!==st.fxSeen){const first=st.fxSeen===0&&!st.booted;st.fxSeen=v.fx.id;if(!first)playFx(el,v,api)}st.booted=1;
 overlay(el,v,api)}
function ctlHTML(v){const s=v.sel;const P=v.ph==="play";const b=(k,t,cls,off)=>`<button type="button" class="${cls}" data-kh="ctl" data-c="${k}"${off?" disabled":""}>${t}</button>`;
 let h="";
 if(P)h+=`<p class="kh-st">${s?`الحرف المختار: <b class="${v.teams[s.t].c}">${esc(s.l)}</b>`:"ما اختاروا حرف للحين"} · ${esc(v.teams[v.turn].nm)} · <b class="kh-left">0</b> ثانية</p><div class="kh-row">${b("ok","✅ قبول الإجابة","kh-gold ok",!s||v.paused)}${b("no","❌ رفض","kh-gold no",!s||v.paused)}</div>`;
 h+=`<div class="kh-row sm">${P?b(v.paused?"resume":"pause",v.paused?"▶️ استئناف":"⏸ إيقاف مؤقت","kh-ghost"):""}${["play","rw"].includes(v.ph)?b("undo","↶ تراجع","kh-ghost"):""}${v.ph==="rw"?b("next",v.rd>=v.R&&!v.tie?"🏁 النتيجة النهائية":"🔄 جولة جديدة","kh-gold"):""}${v.ph!=="over"?b("end","🏁 إنهاء المباراة","kh-ghost"):""}</div>`;
 return h}
function overlay(el,v,api){const o=el.querySelector(".kh-ov");if(!o)return;const hostUI=v.host&&!api.disp;
 let h="";
 if(v.ph==="rw"&&v.win!=null)h=`<div class="kh-win ${v.teams[v.win].c}"><div class="kh-crown">👑</div><h2>${esc(v.teams[v.win].nm)}</h2><p>فاز بالجولة ${n(v.rd)}</p><b class="kh-plus" dir="ltr">+${n(WIN)}</b><div class="kh-tot">${[0,1].map(t=>`<span class="${v.teams[t].c}">${esc(v.teams[t].nm)} <b dir="ltr">${n(v.score[t])}</b></span>`).join("")}</div>${hostUI?`<button type="button" class="kh-gold" data-kh="ctl" data-c="next">${v.rd>=v.R&&!v.tie?"🏁 النتيجة النهائية":"🔄 جولة جديدة"}</button><button type="button" class="kh-ghost" data-kh="ctl" data-c="undo">↶ تراجع (الفوز ما يُحتسب)</button>`:`<small>الهوست بيبدأ الجولة الجاية…</small>`}</div>`;
 if(v.ph==="over"){const w=v.score[0]===v.score[1]?-1:v.score[0]>v.score[1]?0:1;
  h=`<div class="kh-win kh-final ${w>=0?v.teams[w].c:""}"><div class="kh-crown">🏆</div><h2>${w<0?"تعادل!":esc(v.teams[w].nm)}</h2><p>${w<0?"النتيجة متعادلة":"بطل المباراة 👑"}</p><div class="kh-tot big">${[0,1].map(t=>`<span class="${v.teams[t].c}">${esc(v.teams[t].nm)} <b dir="ltr">${n(v.score[t])}</b></span>`).join("")}</div></div>`}
 if(o._h!==h){o._h=h;o.innerHTML=h;o.hidden=!h;if(h)burst(o.querySelector(".kh-crown"),v.ph==="over"?90:60)}}
function playFx(el,v,api){const f=v.fx;const R=el.querySelector(".kh");if(!f||!R)return;
 const pop=(cls,html,ms)=>{const d=document.createElement("div");d.className="kh-pop "+cls;d.innerHTML=html;R.appendChild(d);setTimeout(()=>d.remove(),ms||1800)};
 if(f.k==="start"){sfx(api,"start");R.querySelectorAll(".kh-l").forEach((b,i)=>{b.style.setProperty("--d",(i*22)+"ms");b.classList.remove("wake");void b.offsetWidth;b.classList.add("wake")})}
 if(f.k==="ok"){sfx(api,"ok");const b=R.querySelector(`.kh-l[data-l="${f.l}"]`);if(b){b.classList.remove("off-a");void b.offsetWidth;b.classList.add("off-a")}}
 if(f.k==="no"){sfx(api,"no");const b=R.querySelector(`.kh-l[data-l="${f.l}"]`);if(b){b.classList.remove("shake");void b.offsetWidth;b.classList.add("shake")}}
 if(f.k==="heart"){sfx(api,"heart");pop("heart "+v.teams[f.t].c,`<b>💔</b><span>${esc(v.teams[f.t].nm)} خسر قلب!</span><small>${f.last?"آخر قلب… انتهت الجولة":"خلص الوقت ⏰ وانتقل الدور"}</small>`,2200);
  const p=R.querySelector(".kh-tm.t"+f.t);if(p){p.classList.remove("hit");void p.offsetWidth;p.classList.add("hit")}}
 if(f.k==="win"){sfx(api,"win")}
 if(f.k==="refill"){sfx(api,"sparkle");pop("info","<b>🔤</b><span>خلصت الحروف كلها!</span><small>سؤال جديد والقلوب باقية</small>",2400)}
 if(f.k==="undo"){sfx(api,"click");pop("info","<b>↶</b><span>تراجع الهوست</span>",1400)}
 if(f.k==="over"){sfx(api,"win")}}
function live(el,v,api,st){clearInterval(st.ti);
 const tick=()=>{if(!el.isConnected){clearInterval(st.ti);return}const r=el.querySelector(".kh-tm-r");if(!r)return;
  const T=v.T*1000;const left=v.ph==="play"?(v.paused?v.left:Math.max(0,v.until-api.now())):v.ph==="q"?T:0;const s=Math.ceil(left/1000);
  r.querySelector("b").textContent=n(s);r.querySelector(".fg").style.strokeDashoffset=String(100-left/T*100);
  const hot=v.ph==="play"&&!v.paused&&s<=5;r.classList.toggle("hot",hot);const kl=el.querySelector(".kh-left");if(kl)kl.textContent=n(s);
  if(hot&&s>0&&st.lastS!==s){st.lastS=s;sfx(api,"tick")}};
 tick();st.ti=setInterval(tick,200)}
function burst(node,c){try{if(!node||!window.TFH_FX)return;const r=node.getBoundingClientRect();TFH_FX.burst(r.left+r.width/2,r.top+r.height/2,c)}catch(_){}}

/* ---------------------------------------------------------------- الأحداث */
function bind(el){if(el._khB)return;el._khB=1;
 el.addEventListener("click",e=>{const b=e.target.closest("[data-kh]");const st=el._st;if(!b||!st||!st.v)return;const api=st.api,v=st.v,k=b.dataset.kh;
  if(k==="snd"){try{localStorage.setItem("tfh-kh-snd",snd()?"0":"1")}catch(_){}b.textContent=snd()?"🔊":"🔇";return}
  if(k==="pick"){if(b.disabled)return;sfx(api,"click");if(api.host)api.ctl("pick",{l:b.dataset.l});else api.send("pick",{l:b.dataset.l});return}
  if(k==="sugg"){const i=el.querySelector("#khQ");if(i){i.value=b.dataset.q;i.focus()}return}
  if(k==="ctl"){if(!api.host)return;api.ctl(b.dataset.c);return}});
 el.addEventListener("submit",e=>{const st=el._st;if(!st||!e.target.classList.contains("kh-qf"))return;e.preventDefault();const i=e.target.querySelector("input");const q=i.value.trim();if(!q){i.focus();return}st.api.ctl("q",q);i.value=""});
 /* لوحة المفاتيح للهوست: Enter قبول · Backspace رفض · مسافة إيقاف */
 const kd=e=>{if(!el.isConnected){document.removeEventListener("keydown",kd);return}const st=el._st;if(!st||!st.v||!st.api.host||st.api.disp)return;if(e.target.closest&&e.target.closest("input,textarea"))return;
  const v=st.v;if(v.ph!=="play")return;if(e.key==="Enter"&&v.sel){e.preventDefault();st.api.ctl("ok")}else if(e.key==="Backspace"&&v.sel){e.preventDefault();st.api.ctl("no")}else if(e.key===" "){e.preventDefault();st.api.ctl(v.paused?"resume":"pause")}};document.addEventListener("keydown",kd)}
})();
