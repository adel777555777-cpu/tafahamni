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
const firstTurn=(r,K)=>N.MODE.md==="ind"?r%(K||2):(r%2===0?1:0);
/* r84: الوضع الفردي: الدور يلف على كل اللاعبين الباقين، واللي يخسر قلبينه يطلع، والنقاط حسب ترتيب الخروج */
const IPTS=[30,15,5,0];
/* r101: المبالغ بالدولار من تسعيرة الموقع */
const M$=p=>{const T=window.TFH_MONEY;const r=T?T.rate("khl"):1;const v=Math.round((+p||0)*r);return T?T.fmt(v):String(v)};
const IND=()=>N.MODE.md==="ind";
function nextT(G,t){const K=G.hearts.length;for(let k=1;k<=K;k++){const c=(t+k)%K;if(G.hearts[c]>0)return c}return t}
const tcolI=t=>"c-"+(["blue","green","red","gold"][t]||"purple");
/* ---- تنظيف الكلمات: الهمزات والتشكيل والمسافات، عشان «أسد» و«اسد» و«أَسَد» تعتبر نفس الكلمة ---- */
const nAr=s=>String(s||"").normalize("NFC").replace(/[\u064B-\u065F\u0670\u0640]/g,"").replace(/[أإآٱ]/g,"ا").replace(/ى/g,"ي").replace(/ؤ/g,"و").replace(/ئ/g,"ي").replace(/\s+/g," ").trim();
const nKey=s=>nAr(s).replace(/ة/g,"ه").replace(/^ال(?=..)/,"").replace(/ /g,"");
const nL=l=>nAr(l).replace(/ة/g,"ه");
/* يرجّع نص الخطأ أو "" إذا الكلمة سليمة */
function badWord(w,l,G){const x=nAr(w);if(!x)return"اكتب الإجابة أول";
 if(!/^[\u0621-\u064A ]+$/.test(x))return"الإجابة لازم تكون بالعربي وبدون رموز أو أرقام";
 const c=x.replace(/ /g,"");if(c.length<2)return"الإجابة قصيرة مرة";if(c.length>30)return"الإجابة طويلة مرة";
 if(new Set(c).size<2||/(.)\1\1/.test(c))return"الإجابة ما تبان كلمة حقيقية";
 const L=nL(l),f=c[0]===L||(c.startsWith("ال")&&c[2]===L&&L!=="ا"&&L!=="ل");if(!f)return`الإجابة لازم تبدأ بحرف «${l}»`;
 if((G.words||[]).includes(nKey(x)))return"هالإجابة انقالت قبل بهالمباراة، جرّب غيرها";return""}

/* ---------------------------------------------------------------- منطق اللعبة (عند الهوست) */
function snap(G,now){return JSON.stringify({out:G.out||[],ph:G.ph,turn:G.turn,hearts:G.hearts,used:G.used,sel:G.sel,left:G.paused||G.rv?G.left:Math.max(0,G.until-now),paused:G.paused,win:G.win,q:G.q,ref:G.ref,words:G.words,wl:G.wl,last:G.last})}
function push(G,ctx){G.undo.push(snap(G,ctx.now()));if(G.undo.length>UNDO)G.undo.shift()}
function startTurn(G,ctx){G.until=ctx.now()+G.T*1000;G.left=G.T*1000;G.sel=null;G.rv=false;G.lostAt=0}
function fx(G,k,d){G.fx={k,id:++G.fxn,...(d||{})}}
function newRound(G){const K=G.K||2;G.ph="q";G.q="";G.hearts=Array.from({length:K},()=>HEARTS);G.out=[];G.rk=null;G.used={};G.sel=null;G.rv=false;G.wl={};G.last=null;G.paused=false;G.win=null;G.turn=firstTurn(G.round,K);G.undo=[];G.until=0;G.left=G.T*1000;G.ref=0}
function awardInd(G,ctx,w){G.win=w;G.ph="rw";G.paused=false;G.awd++;const ord=[w,...G.out.slice().reverse()].filter((x,i,a)=>a.indexOf(x)===i);G.rk=ord;G.lastAw=[];
 ord.forEach((t,i)=>{const p=IPTS[i]||0;if(!p)return;G.score[t]+=p;G.lastAw.push([t,p]);ctx.add(t,p,`خلصها: ${teamName(t)} المركز ${n(i+1)} بالجولة ${n(G.round+1)}`,`khl:${G.round}:${G.awd}:${t}`)});
 ctx.log(`👑 ${teamName(w)} آخر واحد باقي وفاز بالجولة`,"pts");fx(G,"win",{t:w})}
function unAward(G,ctx,why,key){(G.lastAw||[]).forEach(([t,p])=>{G.score[t]-=p;ctx.add(t,-p,why,key+":"+t)});G.lastAw=[]}
function award(G,ctx,w){G.win=w;G.ph="rw";G.paused=false;G.score[w]+=WIN;G.awd++;G.lastAw=[[w,WIN]];
 ctx.add(w,WIN,`خلصها: ${teamName(w)} فاز بالجولة ${n(G.round+1)}`,`khl:${G.round}:${G.awd}`);ctx.log(`👑 ${teamName(w)} فاز بالجولة (+${n(WIN)})`,"pts");fx(G,"win",{t:w})}
function expire(G,ctx){if(G.ph!=="play"||G.paused||G.rv)return;push(G,ctx);const t=G.turn;G.hearts[t]=Math.max(0,G.hearts[t]-1);G.sel=null;
 ctx.log(`⏰ خلص وقت ${teamName(t)} وخسر قلب`,"sys");
 if(G.hearts[t]<=0&&IND()){G.out.push(t);fx(G,"heart",{t,last:1});const alive=G.hearts.map((h,i)=>h>0?i:-1).filter(i=>i>=0);ctx.log(`💔 ${teamName(t)} خسر قلوبه وطلع`,"sys");if(alive.length<=1){awardInd(G,ctx,alive.length?alive[0]:t);return}G.turn=nextT(G,t);startTurn(G,ctx);return}
 if(G.hearts[t]<=0){fx(G,"heart",{t,last:1});award(G,ctx,1-t);return}
 fx(G,"heart",{t});G.turn=nextT(G,t);startTurn(G,ctx)}

N.reg({
 id:"khl",title:"خلصها 👑",skin:"kh-skin",
 how:"الهوست يكتب <b>سؤال</b> (مثل: اذكر تطبيق على الجوال). الفريق صاحب الدور <b>يختار حرف</b> و<b>يكتب إجابة</b> تبدأ فيه (أو يقولها بصوت). الهوست يشوف الإجابة ويقبلها أو يرفضها: إذا قبلها <b>ينطفي الحرف</b> وينتقل الدور. لكل فريق <b>قلبين</b> و<b>20 ثانية</b> بكل دور: إذا خلص وقتك تخسر قلب. اللي يخسر قلبينه يخسر الجولة والفريق الثاني ياخذ <b>جائزة الجولة</b>.",
 defaults:()=>({rounds:5,T:20}),
 setupHTML(o){const seg=(k,vals,lab,fmt)=>`<div class="nx-opts"><b>${lab}</b><div class="seg2">${vals.map(v=>`<button type="button" data-nx="opt" data-k="${k}" data-v="${v}" aria-pressed="${String(o[k])===String(v)}">${fmt(v)}</button>`).join("")}</div></div>`;
  return seg("rounds",[3,5,7,10],"عدد الجولات",v=>`${n(v)} جولات`)+seg("T",[15,20,30],"وقت كل دور",v=>`${n(v)} ثانية`)},
 check(ctx){const a=ctx.team(0).length,b=ctx.team(1).length;if(!a||!b)return"تحتاج لاعب واحد على الأقل بكل فريق";return""},
 init(ctx,o){const G={K:N.SD().length,R:[3,5,7,10].includes(+o.rounds)?+o.rounds:5,T:[15,20,30].includes(+o.T)?+o.T:20,round:0,score:N.ZZ(),awd:0,fxn:0,fx:null,tie:false,words:[]};newRound(G);return G},

 view(G,who,ctx){const host=who.role==="host",now=ctx.now();
  const v={ph:G.ph,rd:G.round+1,R:G.R,T:G.T,q:G.q,turn:G.turn,hearts:G.hearts.slice(),used:G.used,sel:G.sel,paused:G.paused,win:G.win,score:G.score.slice(),fx:G.fx,host,tie:G.tie,
   until:G.until,left:G.paused||G.rv?G.left:Math.max(0,G.until-now),side:who.side,rv:!!G.rv,wl:G.wl||{},last:G.last,
   can:G.ph==="play"&&!G.paused&&!G.rv&&(host||who.side===G.turn)};
  v.out=(G.out||[]).slice();v.rk=G.rk||null;v.ind=IND();v.teams=N.SD().map(t=>({nm:teamName(t),c:IND()?tcolI(t):tcol(teamName(t),t),pl:ctx.team(t).map((p,i)=>({nm:p.name,av:AVK.includes(p.av)?p.av:AVK[(i*2+t)%AVK.length],on:p.on,me:p.pid===who.pid}))}));
  v.phase=({q:"كتابة السؤال",play:G.paused?"إيقاف مؤقت":"اللعب",rw:"نهاية الجولة",over:"نهاية المباراة"})[G.ph]||"";
  if(host){const c=[];
   /* بالمسابقة التلقائية: إذا الهوست ما كتب سؤال خلال 25 ثانية ينتشر سؤال عشوائي (عشان اللعبة ما تعلق) */
   if(G.ph==="q")c.push({c:"qauto",d:QS[(G.round*7+G.ref*3)%QS.length],t:"🎲 انشر سؤال عشوائي"});
   if(G.ph==="play"){const s=G.sel;c.push({c:"ok",t:`✓ قبول الإجابة${s?` (${s.l}${s.w?`: ${s.w}`:""})`:""}`,off:!s||s.st==="rej",manual:true},{c:"no",t:"✕ رفض الإجابة",off:!s||s.st==="rej",manual:true},{c:G.paused?"resume":"pause",t:G.paused?"▶️ استئناف":"⏸ إيقاف مؤقت",ghost:true},{c:"addt",t:"⏱ زد 10 ثواني للدور",ghost:true,off:!!G.rv})}
   if(G.undo.length&&["play","rw"].includes(G.ph))c.push({c:"undo",t:"↶ تراجع",ghost:true});
   if(G.ph==="rw")c.push({c:"next",t:G.round>=G.R-1&&!G.tie?"🏁 النتيجة النهائية":"🔄 جولة جديدة"});
   if(G.rv)v.hold=true;
   if(G.rv&&G.sel)v.secret=`<p>📝 ${esc(G.sel.nm||teamName(G.turn))}: <b>${esc(G.sel.w)}</b> (حرف ${esc(G.sel.l)})</p>`;
   if(G.ph!=="over")c.push({c:"end",t:"🏁 إنهاء المباراة",ghost:true});
   v.ctl=c;v.status=[]}
  return v},

 act(G,who,a,d,ctx){if(who.role!=="player")return"المتفرج يشاهد بس";
  if(a==="ans")return answer(G,who,d,ctx);
  if(a!=="pick")return"";return pick(G,who.side,d,ctx,who.name)},

 ctl(G,c,d,ctx){const now=ctx.now();
  if(c==="pick"){return pick(G,G.turn,d,ctx,"الهوست")}
  if(c==="qauto")c="q";
  if(c==="q"){if(G.ph!=="q")return"السؤال منشور";const q=String(d||"").replace(/\s+/g," ").trim().slice(0,90);if(q.length<2)return"اكتب السؤال أول";
   G.q=q;G.ph="play";G.paused=false;startTurn(G,ctx);fx(G,"start");ctx.log(`❓ ${q}`,"sys");return true}
  if(c==="ok"){if(G.ph!=="play")return"";if(G.paused)return"اللعبة موقفة";if(!G.sel)return"ما فيه حرف مختار";if(G.sel.st==="rej")return"الإجابة مرفوضة، استنوا إجابة جديدة";const l=G.sel.l;if(G.used[l]!=null)return"الحرف منطفي";
   push(G,ctx);G.used[l]=G.turn;const w=G.sel.w||"";if(w){G.words=G.words||[];G.words.push(nKey(w));G.wl=G.wl||{};G.wl[l]=w}G.last=l;
   fx(G,"ok",{l,t:G.turn,w,nm:G.sel.nm||""});ctx.log(`✅ ${teamName(G.turn)}: حرف ${l}${w?` «${w}»`:""}${G.sel.nm?` (${G.sel.nm})`:""}`,"act");
   if(Object.keys(G.used).length>=LET.length){/* خلصت الحروف قبل ما يخسر أحد: سؤال جديد وحروف جديدة والقلوب تبقى */
    G.used={};G.sel=null;G.ph="q";G.q="";G.turn=nextT(G,G.turn);G.ref++;fx(G,"refill");ctx.log("خلصت الحروف كلها! سؤال جديد والقلوب باقية","sys");return true}
   G.turn=nextT(G,G.turn);startTurn(G,ctx);return true}
  if(c==="no"){if(G.ph!=="play"||!G.sel)return"";if(G.sel.st==="rej")return"";push(G,ctx);
   /* رفض: بدون نقاط، الحرف يصير أحمر، والفريق يقدر يحاول مرة ثانية (والوقت يكمل من حيث وقف) */
   const s=G.sel;fx(G,"no",{l:s.l,t:G.turn,w:s.w||"",nm:s.nm||""});ctx.log(`❌ رفض إجابة ${teamName(G.turn)}${s.w?` «${s.w}»`:""}`,"act");
   G.sel=Object.assign({},s,{st:"rej",w:""});if(G.rv){G.rv=false;G.until=now+Math.max(3000,G.left||0)}return true}
  if(c==="addt"){if(G.ph!=="play"||G.rv)return"";if(G.paused)G.left+=10000;else G.until+=10000;ctx.log("⏱ الهوست زاد 10 ثواني للدور","sys");return true}
  if(c==="pause"){if(G.ph!=="play"||G.paused)return"";if(!G.rv)G.left=Math.max(0,G.until-now);G.paused=true;return true}
  if(c==="resume"){if(G.ph!=="play"||!G.paused)return"";G.paused=false;if(!G.rv)G.until=now+G.left;return true}
  if(c==="undo"){const s=G.undo.pop();if(!s)return"ما فيه شي ترجع له";const o=JSON.parse(s);
   if(G.ph==="rw"&&o.ph!=="rw"&&G.win!=null){/* تراجع عن فوز: نرجّع النقاط */unAward(G,ctx,"خلصها: تراجع الهوست",`khl:u:${G.round}:${G.awd}`)}
   Object.assign(G,{out:o.out||[],rk:null,ph:o.ph,turn:o.turn,hearts:o.hearts,used:o.used,sel:o.sel,paused:true,left:o.left,win:o.win,q:o.q,ref:o.ref,words:o.words||[],wl:o.wl||{},last:o.last||null});G.rv=!!(o.sel&&o.sel.st==="pend");G.until=now+G.left;
   fx(G,"undo");ctx.log("↶ الهوست تراجع عن آخر إجراء (اللعبة موقفة، اضغط استئناف)","sys");return true}
  if(c==="next"){if(G.ph!=="rw")return"";if(G.rv)return"فيه إجابة تنتظر القبول أو الرفض";
   if(G.round>=G.R-1||G.tie){if(G.score.filter(x=>x===Math.max(...G.score)).length>1){G.tie=true;G.round++;newRound(G);ctx.log("تعادل! جولة فاصلة","sys");return true}G.ph="over";fx(G,"over");return true}
   G.round++;newRound(G);return true}
  if(c==="redo"){if(G.ph==="over")return"";if(G.ph==="rw"&&G.win!=null){unAward(G,ctx,"خلصها: إعادة الجولة",`khl:r:${G.round}:${G.awd}`)}newRound(G);ctx.log("الهوست أعاد الجولة","sys");return true}
  if(c==="end"){if(G.rv)return"فيه إجابة تنتظر قرارك: اقبلها أو ارفضها أول";if(G.ph==="play"&&!G.paused){G.left=Math.max(0,G.until-now)}G.ph="over";G.paused=false;fx(G,"over");return true}
  return""},

 tick(G,ctx){if(G.ph==="play"&&!G.paused&&!G.rv&&ctx.now()>=G.until){expire(G,ctx);return true}return false},

 render(el,v,api){const st=el._st||(el._st={});st.v=v;st.api=api;bind(el);
  if(!v||v.ph==null){el.innerHTML='<div class="kh"><p class="muted">…</p></div>';return}
  const key=`${v.ph}|${v.rd}|${v.host&&!api.disp}`;
  if(st.key!==key){/* نحافظ على اللي يكتبه الهوست لو انبنت الشاشة من جديد */const inp=el.querySelector("#khQ");const keep=inp?inp.value:"";
   st.key=key;el.innerHTML=shell(v,api);const ni=el.querySelector("#khQ");if(ni&&keep)ni.value=keep;st.fxSeen=st.fxSeen||0}
  patch(el,v,api,st);live(el,v,api,st)}
});

function pick(G,side,d,ctx,who){if(G.ph!=="play")return"استنوا السؤال";if(G.paused)return"اللعبة موقفة شوي ⏸";if(G.rv)return"الهوست يراجع إجابتكم… لحظات";
 if(side!==G.turn)return`مو دوركم! الدور على ${teamName(G.turn)}`;const l=d&&d.l;if(!LET.includes(l))return"";
 if(G.used[l]!=null)return"هذا الحرف منطفي";if(G.sel&&G.sel.l===l&&G.sel.st!=="rej")return true;G.sel={l,t:G.turn,st:"sel"};return true}
/* اللاعب يكتب إجابته: تتأكد هنا عند الهوست (الحرف، العربي، الطول، التكرار) وبعدها تنتظر قرار الهوست */
function answer(G,who,d,ctx){if(G.ph!=="play")return"استنوا السؤال";if(G.paused)return"اللعبة موقفة شوي ⏸";if(G.rv)return"إجابتكم وصلت، الهوست يراجعها";
 if(who.side!==G.turn)return`مو دوركم! الدور على ${teamName(G.turn)}`;const l=d&&d.l;if(!LET.includes(l))return"اختاروا حرف أول";if(G.used[l]!=null)return"هذا الحرف منطفي";
 const w=String(d&&d.w||"").replace(/\s+/g," ").trim().slice(0,40);const bad=badWord(w,l,G);if(bad)return bad;
 let av="";try{const p=ctx.team(who.side).find(p=>p.pid===who.pid);av=p&&p.av||""}catch(_){}
 G.sel={l,t:G.turn,st:"pend",w:nAr(w)===w?w:w,nm:who.name||"",av,pid:who.pid};G.left=Math.max(0,G.until-ctx.now());G.rv=true;fx(G,"ans",{l,t:G.turn});
 ctx.log(`📝 ${who.name||teamName(G.turn)}: «${w}» (حرف ${l}) تنتظر الهوست`,"act");return true}

/* ---------------------------------------------------------------- العرض */
const snd=()=>{try{return localStorage.getItem("tfh-kh-snd")!=="0"}catch(_){return true}};
function sfx(api,k){if(!snd())return;const s=api.sfx||{};const f=s[k]||s.click;try{f&&f.call(s)}catch(_){}}
const hearts=(h,cls)=>`<span class="kh-hs ${cls||""}" aria-label="${n(h)} من ${n(HEARTS)} قلوب">${Array.from({length:HEARTS},(_,i)=>`<i class="${i<h?"on":"off"}">${i<h?"❤️":"🖤"}</i>`).join("")}</span>`;
const lead=(v,t)=>{const m=Math.max(...v.score);return m>0&&v.score[t]===m&&v.score.filter(x=>x===m).length===1};
function panel(v,t){const T=v.teams[t];const max=4;const pl=T.pl.slice(0,max);
 return`<section class="kh-tm t${t} ${T.c}${v.ph==="play"&&v.turn===t?" now":""}${v.ind&&v.hearts[t]<=0?" out":""}" aria-label="${esc(T.nm)}">
  <i class="kh-lead" aria-hidden="true"${lead(v,t)?"":" hidden"}>👑</i><h3>${esc(T.nm)}</h3>${hearts(v.hearts[t],"h"+t)}<b class="kh-sc">${M$(v.score[t])}</b>
  <ul>${pl.map(p=>`<li class="${p.me?"me":""}${p.on?"":" off"}"><img src="img/ui/av_${esc(p.av)}.webp" alt="" draggable="false"><span>${esc(p.nm)}</span></li>`).join("")}${T.pl.length>max?`<li class="more"><span>+${n(T.pl.length-max)}</span></li>`:""}</ul></section>`}
function ring(){return`<div class="kh-tm-r" aria-live="off"><svg viewBox="0 0 44 44" aria-hidden="true"><circle cx="22" cy="22" r="19" class="bg"/><circle cx="22" cy="22" r="19" class="fg" pathLength="100"/></svg><b>0</b></div>`}
function shell(v,api){const hostUI=v.host&&!api.disp;
 return`<div class="kh kh-ph-${v.ph}${hostUI?" hc":""}">
 <i class="kh-curt l"></i><i class="kh-curt r"></i><i class="kh-ch l"></i><i class="kh-ch r"></i>
 <button type="button" class="kh-snd" data-kh="snd" aria-label="الصوت">${snd()?"🔊":"🔇"}</button>
 <div class="kh-top${v.ind?" ind n"+v.teams.length:""}">${v.ind?`<div class="kh-side">${v.teams.map((_,t)=>t%2===0?panel(v,t):"").join("")}</div>`:panel(v,0)}<div class="kh-mid"><img class="kh-logo" src="img/kh_logo.webp" alt="خلصها" draggable="false"><div class="kh-rd"></div>${ring()}<div class="kh-turn"></div></div>${v.ind?`<div class="kh-side">${v.teams.map((_,t)=>t%2===1?panel(v,t):"").join("")}</div>`:panel(v,1)}</div>
 <div class="kh-q"><p></p></div>
 <div class="kh-ans" aria-live="polite"></div>
 ${!hostUI?`<form class="kh-af" hidden autocomplete="off"><label for="khA">اكتب إجابتكم</label><div class="kh-row"><input id="khA" maxlength="30" placeholder="إجابة تبدأ بالحرف المختار" enterkeyhint="send" lang="ar" dir="rtl"><button type="submit" class="kh-gold">إرسال ✓</button></div><small class="kh-aerr" role="alert"></small></form>`:""}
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
 N.SD().forEach(t=>{const p=R.querySelector(".kh-tm.t"+t);if(!p)return;p.classList.toggle("now",v.ph==="play"&&v.turn===t);p.classList.toggle("out",!!v.ind&&v.hearts[t]<=0);p.classList.toggle("lead",lead(v,t));const cr=p.querySelector(".kh-lead");if(cr)cr.hidden=!lead(v,t);
  const hs=p.querySelector(".kh-hs");const nh=hearts(v.hearts[t],"h"+t);if(hs.outerHTML!==nh)hs.outerHTML=nh;p.querySelector(".kh-sc").textContent=M$(v.score[t]);
  const ul=p.querySelector("ul");const nu=panel(v,t).match(/<ul>[\s\S]*<\/ul>/)[0];if(ul.outerHTML!==nu)ul.outerHTML=nu});
 R.querySelector(".kh-rd").textContent=v.tie?"جولة فاصلة":`الجولة ${n(v.rd)} من ${n(v.R)}`;
 const turn=R.querySelector(".kh-turn");turn.className="kh-turn "+(v.ph==="rw"&&v.win!=null?v.teams[v.win].c:v.ph==="play"?v.teams[v.turn].c:"");
 turn.textContent=v.ph==="q"?(v.host?"اكتب السؤال وانشره":"الهوست يكتب السؤال…"):v.ph==="play"?(v.paused?"⏸ إيقاف مؤقت":`دور ${v.teams[v.turn].nm}`):v.ph==="rw"?`👑 ${v.teams[v.win].nm} فاز بالجولة`:"نهاية المباراة";
 const q=R.querySelector(".kh-q p");q.textContent=v.q?(v.q.endsWith("؟")||v.q.endsWith("?")?v.q:v.q+"؟"):(v.ph==="q"?"…":"");R.querySelector(".kh-q").classList.toggle("wait",!v.q);
 /* الحروف */
 /* حالات الحرف: متاح · مختار (ذهبي) · بانتظار الهوست (برتقالي) · مرفوض (أحمر) · مقبول الحين (أخضر) · مستخدم (رمادي) */
 R.querySelectorAll(".kh-l").forEach(b=>{const l=b.dataset.l,u=v.used[l];const s=v.sel&&v.sel.l===l?v.sel.st||"sel":"";
  const st=u!=null?(l===v.last?"ok":"used"):s==="pend"?"pend":s==="rej"?"rej":s?"sel":"";
  ["used","ok","sel","pend","rej"].forEach(c=>b.classList.toggle(c,st===c));
  b.disabled=u!=null||!v.can;b.setAttribute("aria-pressed",st==="sel"?"true":"false");
  const w=v.wl&&v.wl[l];b.title=w?`${l}: ${w}`:"";
  b.setAttribute("aria-label",`حرف ${l}${({used:" (مستخدم)",ok:" (مقبول)",sel:" (مختار)",pend:" (بانتظار الهوست)",rej:" (مرفوض)"})[st]||""}${w?" "+w:""}`)});
 /* سطر الإجابة الكبير */
 {const a=R.querySelector(".kh-ans");const s=v.sel;let h="";
  if(v.ph==="play"&&s&&s.st==="pend")h=`<span class="pend">⏳ <b>${esc(s.w)}</b> <small>${esc(s.nm||"")} · حرف ${esc(s.l)} · بانتظار قرار الهوست</small></span>`;
  else if(v.ph==="play"&&s&&s.st==="rej")h=`<span class="rej">✕ تم رفض الإجابة من قبل الهوست <small>${v.side===v.turn?"جرّبوا إجابة ثانية بسرعة":"يحاولون مرة ثانية"}</small></span>`;
  else if(v.last&&v.wl&&v.wl[v.last])h=`<span class="ok">✓ <b>${esc(v.wl[v.last])}</b> <small>آخر إجابة مقبولة · حرف ${esc(v.last)}</small></span>`;
  if(a._h!==h){a._h=h;a.innerHTML=h}}
 /* نموذج الإجابة للفريق صاحب الدور */
 {const f=R.querySelector(".kh-af");if(f){const s=v.sel;const show=v.ph==="play"&&v.can&&!!s&&s.st!=="pend";f.hidden=!show;
  if(show){const lb=f.querySelector("label");const tx=s.st==="rej"?`مرفوضة ✕ اكتبوا إجابة ثانية تبدأ بـ «${s.l}»`:`اكتبوا إجابة تبدأ بـ «${s.l}»`;if(lb.textContent!==tx)lb.textContent=tx;
   if(f.dataset.l!==s.l+s.st){f.dataset.l=s.l+s.st;const i=f.querySelector("input");if(s.st!=="rej")i.value="";f.querySelector(".kh-aerr").textContent="";try{i.focus({preventScroll:true})}catch(_){}}}}}
 R.querySelector(".kh-board").classList.toggle("mine",v.can);
 /* تحكم الهوست */
 if(hostUI){const f=R.querySelector(".kh-qf");f.hidden=v.ph!=="q";if(v.ph==="q"&&!f.dataset.shown){f.dataset.shown=1;const i=f.querySelector("input");try{i.focus({preventScroll:true})}catch(_){}}if(v.ph!=="q")delete f.dataset.shown;
  const c=R.querySelector(".kh-ctl");const H=ctlHTML(v);if(c._h!==H){c._h=H;c.innerHTML=H}
  /* وصلت إجابة جديدة: نجيب بطاقة المراجعة قدام الهوست */
  const rk=v.sel&&v.sel.st==="pend"?v.sel.l+v.sel.w:"";if(rk&&st.rk!==rk){st.rk=rk;const cd=c.querySelector(".kh-rv");if(cd)try{cd.scrollIntoView({block:"nearest",behavior:"smooth"})}catch(_){}}if(!rk)st.rk=""}
 /* المؤثرات (مرة وحدة لكل حدث) */
 if(v.fx&&v.fx.id!==st.fxSeen){const first=st.fxSeen===0&&!st.booted;st.fxSeen=v.fx.id;if(!first)playFx(el,v,api)}st.booted=1;
 overlay(el,v,api)}
function ctlHTML(v){const s=v.sel;const P=v.ph==="play";const b=(k,t,cls,off)=>`<button type="button" class="${cls}" data-kh="ctl" data-c="${k}"${off?" disabled":""}>${t}</button>`;
 let h="";
 if(P){h+=`<p class="kh-st">${esc(v.teams[v.turn].nm)} · ${v.rv?"⏸ الوقت واقف لين تقرر":`<b class="kh-left">0</b> ثانية`}</p>`;
  /* بطاقة المراجعة: اللاعب وصورته والإجابة والحرف */
  if(s&&s.st!=="rej"){const av=AVK.includes(s.av)?s.av:"";h+=`<div class="kh-rv ${s.st==="pend"?"pend":""}"><div class="kh-rv-p">${av?`<img src="img/ui/av_${av}.webp" alt="">`:`<i>🎤</i>`}<b>${esc(s.nm||v.teams[s.t].nm)}</b><small class="${v.teams[s.t].c}">${esc(v.teams[s.t].nm)}</small></div>
   <div class="kh-rv-w"><span class="kh-rv-l">${esc(s.l)}</span><b>${s.w?esc(s.w):"إجابة شفهية 🎤"}</b></div>
   <div class="kh-row">${b("ok","قبول الإجابة ✓","kh-acc",v.paused)}${b("no","رفض الإجابة ✕","kh-rej",v.paused)}</div></div>`}
  else h+=`<p class="kh-wait">${s&&s.st==="rej"?"✕ رفضت الإجابة، ينتظرون محاولة ثانية…":"ينتظرون الفريق يختار حرف ويكتب إجابته…"}</p>`}
 h+=`<div class="kh-row sm">${P?b(v.paused?"resume":"pause",v.paused?"▶️ استئناف":"⏸ إيقاف مؤقت","kh-ghost")+b("addt","⏱ +10 ثواني","kh-ghost"):""}${["play","rw"].includes(v.ph)?b("undo","↶ تراجع","kh-ghost"):""}${v.ph==="rw"?b("next",v.rd>=v.R&&!v.tie?"🏁 النتيجة النهائية":"🔄 جولة جديدة","kh-gold"):""}${v.ph!=="over"?b("end","🏁 إنهاء المباراة","kh-ghost"):""}</div>`;
 return h}
function overlay(el,v,api){const o=el.querySelector(".kh-ov");if(!o)return;const hostUI=v.host&&!api.disp;
 let h="";
 if(v.ph==="rw"&&v.win!=null)h=`<div class="kh-win ${v.teams[v.win].c}"><div class="kh-crown">👑</div><h2>${esc(v.teams[v.win].nm)}</h2><p>فاز بالجولة ${n(v.rd)}</p>${v.ind&&v.rk?`<ol class="kh-rk">${v.rk.map((t,i)=>`<li class="${v.teams[t].c}"><em>${n(i+1)}</em><span>${esc(v.teams[t].nm)}</span><b>+${M$(IPTS[i]||0)}</b></li>`).join("")}</ol>`:`<b class="kh-plus">+${M$(WIN)}</b>`}<div class="kh-tot">${N.SD().map(t=>`<span class="${v.teams[t].c}">${esc(v.teams[t].nm)} <b>${M$(v.score[t])}</b></span>`).join("")}</div>${hostUI?`<button type="button" class="kh-gold" data-kh="ctl" data-c="next">${v.rd>=v.R&&!v.tie?"🏁 النتيجة النهائية":"🔄 جولة جديدة"}</button><button type="button" class="kh-ghost" data-kh="ctl" data-c="undo">↶ تراجع (الفوز ما يُحتسب)</button>`:`<small>الهوست بيبدأ الجولة الجاية…</small>`}</div>`;
 if(v.ph==="over"){const w=(a=>{const mx=Math.max(...a),t=a.map((x,i)=>x===mx?i:-1).filter(i=>i>=0);return t.length===1?t[0]:-1})(v.score);
  h=`<div class="kh-win kh-final ${w>=0?v.teams[w].c:""}"><div class="kh-crown">🏆</div><h2>${w<0?"تعادل!":esc(v.teams[w].nm)}</h2><p>${w<0?"النتيجة متعادلة":"بطل المباراة 👑"}</p><div class="kh-tot big">${N.SD().map(t=>`<span class="${v.teams[t].c}">${esc(v.teams[t].nm)} <b>${M$(v.score[t])}</b></span>`).join("")}</div></div>`}
 if(o._h!==h){o._h=h;o.innerHTML=h;o.hidden=!h;if(h)burst(o.querySelector(".kh-crown"),v.ph==="over"?90:60)}}
function playFx(el,v,api){const f=v.fx;const R=el.querySelector(".kh");if(!f||!R)return;
 const pop=(cls,html,ms)=>{const d=document.createElement("div");d.className="kh-pop "+cls;d.innerHTML=html;R.appendChild(d);setTimeout(()=>d.remove(),ms||1800)};
 if(f.k==="start"){sfx(api,"start");R.querySelectorAll(".kh-l").forEach((b,i)=>{b.style.setProperty("--d",(i*22)+"ms");b.classList.remove("wake");void b.offsetWidth;b.classList.add("wake")})}
 if(f.k==="ok"){sfx(api,"ok");const b=R.querySelector(`.kh-l[data-l="${f.l}"]`);if(b){b.classList.remove("off-a");void b.offsetWidth;b.classList.add("off-a")}}
 if(f.k==="no"){sfx(api,"no");const b=R.querySelector(`.kh-l[data-l="${f.l}"]`);if(b){b.classList.remove("shake");void b.offsetWidth;b.classList.add("shake")}
  if(!v.host||api.disp)pop("rejp","<b>✕</b><span>تم رفض الإجابة من قبل الهوست</span>"+(f.w?`<small>«${esc(f.w)}»</small>`:""),2000)}
 if(f.k==="ans"){sfx(api,"click")}
 if(f.k==="heart"){sfx(api,"heart");pop("heart "+v.teams[f.t].c,`<b>💔</b><span>${esc(v.teams[f.t].nm)} خسر قلب!</span><small>${f.last?"آخر قلب… انتهت الجولة":"خلص الوقت ⏰ وانتقل الدور"}</small>`,2200);
  const p=R.querySelector(".kh-tm.t"+f.t);if(p){p.classList.remove("hit");void p.offsetWidth;p.classList.add("hit")}}
 if(f.k==="win"){sfx(api,"win")}
 if(f.k==="refill"){sfx(api,"sparkle");pop("info","<b>🔤</b><span>خلصت الحروف كلها!</span><small>سؤال جديد والقلوب باقية</small>",2400)}
 if(f.k==="undo"){sfx(api,"click");pop("info","<b>↶</b><span>تراجع الهوست</span>",1400)}
 if(f.k==="over"){sfx(api,"win")}}
function live(el,v,api,st){clearInterval(st.ti);
 const tick=()=>{if(!el.isConnected){clearInterval(st.ti);return}const r=el.querySelector(".kh-tm-r");if(!r)return;
  const T=v.T*1000;const left=v.ph==="play"?(v.paused||v.rv?v.left:Math.max(0,v.until-api.now())):v.ph==="q"?T:0;const s=Math.ceil(left/1000);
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
 el.addEventListener("submit",e=>{const st=el._st;if(st&&e.target.classList.contains("kh-af")){e.preventDefault();const v=st.v,i=e.target.querySelector("input"),er=e.target.querySelector(".kh-aerr");const w=i.value.trim();
   if(!v.sel){er.textContent="اختاروا حرف أول";return}const bad=badWord(w,v.sel.l,{words:[]});if(bad){er.textContent=bad;i.focus();return}
   er.textContent="";const sb=e.target.querySelector("button");sb.disabled=true;setTimeout(()=>{sb.disabled=false},1500);sfx(st.api,"click");st.api.send("ans",{l:v.sel.l,w});return}
  if(!st||!e.target.classList.contains("kh-qf"))return;e.preventDefault();const i=e.target.querySelector("input");const q=i.value.trim();if(!q){i.focus();return}st.api.ctl("q",q);i.value=""});
 /* لوحة المفاتيح للهوست: Enter قبول · Backspace رفض · مسافة إيقاف */
 const kd=e=>{if(!el.isConnected){document.removeEventListener("keydown",kd);return}const st=el._st;if(!st||!st.v||!st.api.host||st.api.disp)return;if(e.target.closest&&e.target.closest("input,textarea"))return;
  const v=st.v;if(v.ph!=="play")return;if(e.key==="Enter"&&v.sel){e.preventDefault();st.api.ctl("ok")}else if(e.key==="Backspace"&&v.sel){e.preventDefault();st.api.ctl("no")}else if(e.key===" "){e.preventDefault();st.api.ctl(v.paused?"resume":"pause")}};document.addEventListener("keydown",kd)}
})();
