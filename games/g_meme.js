/* =====================================================================
   ميمها 😂 — مين عنده أضحك رد؟
   الهوست يعرض موقف، وكل مشارك (3 أو 4) يدوّر ميم أو GIF يعبّر عن ردة فعله
   ويعتمده قبل ما يخلص الوقت. الميمز تنعرض مخلوطة وبدون أسماء (A B C D)،
   تنعرض كل وحدة كاملة لحالها، وبعدها تصطف كلها والهوست يختار من المركز الأول وينزل،
   وبعدها حفل الإعلان يبدأ من المركز الأول.
   النقاط: الأول 20 · الثاني 10 · الثالث 5 · الرابع 0، وتنجمع لفريق اللاعب.
   الربط بين الميم وصاحبه يبقى في حالة اللعبة عند جهاز الهوست فقط، وما
   يطلع لأي شاشة (ولا شاشة الهوست) إلا بعد اعتماد الترتيب.
   r145: المباراة 4 جولات: 1 و3 صورة/GIF، و2 و4 مقطع فيديو (15 ثانية أو أقل)
   من مكتبة المقاطع الجاهزة (vid/mm) أو من جوال اللاعب، مع أداة قص الإطار واختيار الـ15 ثانية.
   r146: «هوست ولاعب» (الهوست يلعب معهم): التحكيم آلي، بعد العرض الكل يقيّم كل مشاركة
   بـ✅ صح أو ❌ خطأ (بدون أسماء، وما تقيّم مشاركتك ولا مشاركة فريقك)، والأكثر «صح» هو الأول.
   الأسماء ما تنكشف إلا بحفل الإعلان بعد ما يطلع الفائز.
   ===================================================================== */
(function(){
"use strict";
const N=window.NET,X=window.TFH;if(!N||!X)return;
const {esc,n,TC,teamName}=N;
const SIT=window.TFH_MEME_SIT||{f:[],a:[],s:[]};
const CATS={mix:"عشوائية",f:"مضحكة 😂",a:"محرجة 🫣",s:"مخيفة 😱"};
const PTS=[20,10,5,0,0,0],MED=["🥇","🥈","🥉","😂","😅","🙈"],PLN=["المركز الأول","المركز الثاني","المركز الثالث","المركز الرابع","المركز الخامس","المركز السادس"],FRAME=["gold","silver","bronze","fun","fun","fun"];
const LAB="ABCDEF";
const SOLO=4500;/* عرض كل مشاركة لحالها (تلقائي) قبل ما تصطف كلها */
const CD=3600,SHOW=1150,GATHER=1700,DRUM=3200,STEP=[5200,4200,4200,3800,2800,2800],POD=7000;
const QUIPS=["معوض خير يا بطل!","الجاية لك إن شاء الله.","الميم يحتاج شرح شوي.","شكلك تدور الميم من الحين للجولة الجاية.","المهم المشاركة!"];
const shuffle=a=>{a=a.slice();for(let i=a.length-1;i>0;i--){const j=Math.floor(Math.random()*(i+1));[a[i],a[j]]=[a[j],a[i]]}return a};
const rid=()=>Math.random().toString(36).slice(2,9);
const TIMES=[30,60,90,120,0];/* 0 = وقت مفتوح ∞ */
const tName=s=>s?`${n(s)} ثانية`:"∞ مفتوح";
/* روابط خارجية بس (https) وما تروح لعناوين داخلية أو خاصة */
const privHost=h=>/^(localhost|0\.0\.0\.0|127\.|10\.|192\.168\.|169\.254\.|172\.(1[6-9]|2\d|3[01])\.|\[|.*\.local$|.*\.internal$)/i.test(h);
/* r148: إضافات على الميم (نص · مربع أبيض · فقاعة حوار) تنرسل مع المشاركة وتنرسم فوقها عند الكل:
   ov1:<JSON مشفّر>|<المشاركة نفسها> — كل إضافة [النوع، x، y، w، h، حجم الخط، النص] والمواقع نسبة من الإطار */
const OVP="ov1:",OVK=["t","b","s"];
function cleanOv(a){if(!Array.isArray(a)||a.length>8)return null;const out=[];for(const o of a){if(!Array.isArray(o)||!OVK.includes(o[0]))return null;const[k,x,y,w,h,f]=o.slice(0,6).map((v,i)=>i?+v:v);const tx=String(o[6]==null?"":o[6]);
  if(![x,y,w,h,f].every(Number.isFinite)||x<-.01||y<-.01||w<.03||h<.03||x+w>1.01||y+h>1.01||f<2||f>22||tx.length>90)return null;out.push([k,x,y,w,h,f,tx])}return out}
function splitOv(u){if(typeof u!=="string"||u.slice(0,4)!==OVP)return{b:u,ov:[]};const i=u.indexOf("|");if(i<0)return{b:"",ov:null};let ov=null;try{ov=cleanOv(JSON.parse(decodeURIComponent(u.slice(4,i))))}catch(_){}return{b:u.slice(i+1),ov}}
const baseU=u=>splitOv(u).b;
const r3=x=>Math.round(x*1000)/1000;
function withOv(u,ov){const a=(ov||[]).filter(o=>o.k==="b"||String(o.tx||"").trim()).map(o=>[o.k,r3(o.x),r3(o.y),r3(o.w),r3(o.h),Math.round(o.f*10)/10,String(o.tx||"").slice(0,90)]);return a.length?OVP+encodeURIComponent(JSON.stringify(a))+"|"+u:u}
const okUrl=u=>{if(typeof u!=="string")return false;if(u.slice(0,4)===OVP){if(u.length>4000)return false;const S=splitOv(u);return !!S.ov&&S.ov.length>0&&!!S.b&&S.b.slice(0,4)!==OVP&&okUrl(S.b)}if(/^tfhb:[a-f0-9]{16,40}$/.test(u))return true;if(isMv(u))return !!parseMv(u);if(u.length>1500||!/^https:\/\/[^\s"'<>\\]+$/i.test(u))return false;try{const x=new URL(u);return !privHost(x.hostname)&&!x.username&&!x.password}catch(_){return false}};
/* r145: مشاركة المقطع: mv:<المصدر>|بداية|نهاية|x|y|w|h (الإطار نسبة من الصورة 0..1)
   المصدر: L<رقم> من مكتبة المقاطع، أو tfhb:<رمز> لمقطع مرفوع من جوال اللاعب ومقصوص عنده */
const VIDS=window.TFH_MEME_VIDS||[];const VMAX=15;const VRE=/^mv:(L\d{1,4}|tfhb:[a-f0-9]{16,40})((?:\|\d{1,3}(?:\.\d{1,3})?){6})$/;
const isMv=u=>{u=baseU(u);return typeof u==="string"&&u.slice(0,3)==="mv:"};
function parseMv(u){const m=VRE.exec(baseU(u)||"");if(!m)return null;const a=m[2].slice(1).split("|").map(Number);const o={src:m[1],s:a[0],e:a[1],x:a[2],y:a[3],w:a[4],h:a[5]};
 if(!(o.e>o.s&&o.e-o.s<=VMAX+.6&&o.w>.02&&o.h>.02&&o.x>=0&&o.y>=0&&o.x+o.w<=1.001&&o.y+o.h<=1.001))return null;
 if(o.src[0]==="L"){const i=+o.src.slice(1);if(!(i>=1&&i<=VIDS.length))return null;o.lib=i}return o}
const f3=x=>String(Math.round(Math.max(0,x)*1000)/1000);
const mkMv=(src,s,e,b)=>`mv:${src}|${f3(s)}|${f3(e)}|${f3(b.x)}|${f3(b.y)}|${f3(b.w)}|${f3(b.h)}`;
const vidId=i=>"v"+String(i).padStart(3,"0");
const libVidU=i=>`vid/mm/${vidId(i)}.mp4`;
const blobH=u=>{u=baseU(u);if(typeof u!=="string")return"";if(u.slice(0,5)==="tfhb:")return u.slice(5);if(isMv(u)){const o=parseMv(u);return o&&o.src.slice(0,5)==="tfhb:"?o.src.slice(5):""}return""};
const isVidRd=r=>r%2===1;/* الجولة الثانية والرابعة: مقاطع */
/* مدة العرض المنفرد: الصورة 4.5 ثانية، والمقطع طوله كامل + ثانية ونص */
const soloMs=u=>{if(!isMv(u))return SOLO;const o=parseMv(u);return Math.min(17000,Math.round(((o?o.e-o.s:8)+1.5)*1000))};
const soloEnd=(G,i)=>(G.order||[]).slice(0,i+1).reduce((a,o)=>a+(o.d||SOLO),0);
const autoMode=()=>!!(window.TFM&&window.TFM.hostPlays);
const VOTE_IMG=35000,VOTE_VID=50000;
const sitText=s=>"ردة فعلك لما "+s;
/* r94: المشاركات تنعرض بأرقام (المشاركة 1، 2…) بدل الحروف، والترتيب نفسه مخلوط */
const numOf=l=>LAB.indexOf(l)+1;
/* r94: المبالغ بالدولار من تسعيرة الموقع (نفس الحساب البنكي) */
const M$=p=>{const T=window.TFH_MONEY;const r=T?T.rate("meme"):1;const v=Math.round((+p||0)*r);return T?T.fmt(v):String(v)};

/* ---------------------------------------------------------------- منطق اللعبة (عند الهوست) */
function online(ctx){return N.SD().flatMap(t=>ctx.team(t).filter(p=>p.on&&!p.manual).map(p=>({pid:p.pid,nm:p.name,t})))}
function pickParts(ctx,np){const a=N.SD().map(t=>ctx.team(t).filter(p=>p.on&&!p.manual));const K=a.length,out=[];
 for(let i=0;out.length<np&&a.some(x=>x.length);i++){const t=i%K;const p=a[t].shift()||(a.find(x=>x.length)||[]).shift();if(p)out.push(p.pid)}return out}
function sideOf(ctx,pid){const s=ctx.pside(pid);return N.isSeat(s)?s:null}
function pickSit(G){const keys=G.cat==="mix"?["f","a","s"]:[G.cat];
 const pool=keys.flatMap(k=>(SIT[k]||[]).map((t,i)=>({id:k+i,t:sitText(t),k}))).filter(s=>!G.used.includes(s.id)&&(!G.sit||s.id!==G.sit.id));
 const all=pool.length?pool:keys.flatMap(k=>(SIT[k]||[]).map((t,i)=>({id:k+i,t:sitText(t),k})));
 return all[Math.floor(Math.random()*all.length)]||{id:"x",t:"ردة فعلك لما تكتشف إن الموقف خلص 😅",k:"f"}}
function newRound(G){G.ph="setup";G.sa=0;G.fdl=0;G.pz=0;G.si=0;G.sit=pickSit(G);G.subs={};G.order=null;G.rank=[];G.res=null;G.votes={};G.tally=null;G.vu=0;G.vdone=0;G.at=0;G.until=0;G.lit=[]}
function finishSub(G,ctx){if(G.ph!=="sub")return;const now=ctx.now();
 const subs=G.parts.filter(pid=>G.subs[pid]).map(pid=>({pid,u:G.subs[pid].u}));
 G.order=shuffle(subs).map((s,i)=>({l:LAB[i],u:s.u,pid:s.pid,d:soloMs(s.u)}));
 G.missing=G.parts.filter(pid=>!G.subs[pid]);
 if(G.order.length<2){G.ph="few";ctx.log(`وصل ${n(G.order.length)} ميم بس`,"sys");return}
 /* نعطي الأجهزة وقت توصلها الصور (الـGIF الكبير ياخذ ثواني) قبل ما يبدأ العرض */let est=0;try{const tot=G.order.reduce((t,o)=>t+(blobH(o.u)&&N.blobLen?N.blobLen(blobH(o.u)):0),0);est=Math.min(12000,Math.round(tot/4800)*22)}catch(_){}
 if(G.auto){G.ph="show";G.showAt=now+700+est;G.si=0;G.man=0;toJudge(G,ctx,now+700+est)}else{G.ph="show";G.showAt=now+700+est;G.si=0;G.man=0}ctx.log(`انقفلت الردود: ${n(G.order.length)} من ${n(G.parts.length)}`,"sys");
 /* الصور المرفوعة من الأجهزة تتوزع الحين بس (وقت العرض) */try{N.blobPublish&&N.blobPublish(G.order.map(o=>blobH(o.u)).filter(Boolean))}catch(_){}}
function lockResults(G,ctx){const k=G.order.length;
 const res=G.rank.slice(0,k).map((l,r)=>{const o=G.order.find(x=>x.l===l);return{l,u:o.u,pid:o.pid,nm:ctx.pname(o.pid),t:sideOf(ctx,o.pid),r,pts:PTS[r],lk:G.tally&&G.tally[l]?G.tally[l][0]:null,dl:G.tally&&G.tally[l]?G.tally[l][1]:null}});
 for(const x of res){G.tot[x.pid]=(G.tot[x.pid]||0)+x.pts;if(x.pts&&x.t!=null)ctx.add(x.t,x.pts,`ميمها: ${x.nm} ${PLN[x.r]}`,`meme:${G.round}:${x.pid}`)}
 for(const pid of G.missing||[])G.tot[pid]=G.tot[pid]||0;
 G.res=res;G.prevOrder=standings(G,ctx,true).map(s=>s.pid);G.ph="rev";G.revAt=ctx.now()+500;G.quip=Math.floor(Math.random()*QUIPS.length);
 G.hist.push({rd:G.round,sit:G.sit.t,res:res.map(x=>({pid:x.pid,r:x.r,pts:x.pts}))});
 ctx.log(`الترتيب: ${res.map(x=>`${MED[x.r]} ${x.nm}`).join(" · ")}`,"pts")}
/* r147: التقييم الآلي بالتدريج: كل مشاركة تنعرض لحالها (حتى مشاركتك)، والكل يصوّت عليها وقت عرضها،
   وبعد آخر مشاركة يطلع التقرير النهائي */
const VOTE_EXTRA=9000;
const voteMs=o=>(o.d||SOLO)+VOTE_EXTRA;
function toJudge(G,ctx,t0){if(G.auto){G.ph="vote";G.votes={};G.vdone=0;G.vi=0;G.vs=t0||ctx.now();G.vT=voteMs(G.order[0]);G.vu=G.vs+G.vT;ctx.log("بدأ التقييم: كل مشاركة تنعرض لحالها والكل يصوّت ✅ صح أو ❌ خطأ","sys")}else{G.ph="rank";G.rank=[]}}
function voteNext(G,ctx){const k=G.order.length;if(G.vi>=k-1){finishVote(G,ctx);return}G.vi++;G.vdone=0;G.vs=ctx.now();G.vT=voteMs(G.order[G.vi]);G.vu=G.vs+G.vT}
/* المقيّمين: كل اللاعبين المتصلين (المشاركين وغيرهم) */
function voters(G,ctx){return online(ctx).map(p=>p.pid)}
/* مشاركات ما يقدر اللاعب يقيّمها: مشاركته ومشاركات فريقه */
function ownL(G,ctx,pid){const sd=sideOf(ctx,pid);return(G.order||[]).filter(o=>o.pid===pid||(sd!=null&&sideOf(ctx,o.pid)===sd)).map(o=>o.l)}
function voteDone(G,ctx,pid){const own=ownL(G,ctx,pid),m=(G.votes||{})[pid]||{};const o=(G.order||[])[G.vi|0];return !o||own.includes(o.l)||!!m[o.l]}
function finishVote(G,ctx){if(G.ph!=="vote")return;const T={};(G.order||[]).forEach(o=>T[o.l]=[0,0]);
 Object.values(G.votes||{}).forEach(m=>Object.entries(m).forEach(([l,x])=>{if(T[l])T[l][x>0?0:1]++}));
 const rnd={};(G.order||[]).forEach(o=>rnd[o.l]=Math.random());
 G.tally=T;G.rank=(G.order||[]).map(o=>o.l).sort((a,b)=>T[b][0]-T[a][0]||T[a][1]-T[b][1]||rnd[a]-rnd[b]);
 ctx.log(`انتهى التقييم: ${G.rank.map(l=>`${numOf(l)}: ✅${n(T[l][0])} ❌${n(T[l][1])}`).join(" · ")}`,"sys");lockResults(G,ctx)}
function revLen(G){return DRUM+STEP.slice(0,G.res.length).reduce((a,b)=>a+b,0)+POD}
/* الترتيب التراكمي (before=true: قبل نقاط الجولة الحالية) */
function standings(G,ctx,before){const last=before&&G.res?Object.fromEntries(G.res.map(x=>[x.pid,x.pts])):{};
 const ids=[...new Set([...Object.keys(G.tot),...G.parts])];
 return ids.map(pid=>({pid,nm:ctx.pname(pid),t:sideOf(ctx,pid),p:(G.tot[pid]||0)-(last[pid]||0)})).sort((a,b)=>b.p-a.p||a.nm.localeCompare(b.nm))}

N.reg({
 id:"meme",title:"ميمها 😂",skin:"mm-skin",
 how:"المباراة <b>4 جولات</b>: الجولة الأولى والثالثة ترد على الموقف بـ<b>صورة أو GIF</b>، والثانية والرابعة ترد بـ<b>مقطع فيديو 15 ثانية أو أقل</b> (من مكتبة المقاطع أو من جوالك، وتحدد شكل الإطار والجزء اللي تبيه). الهوست يعرض <b>موقف</b> للكل، وكل مشارك يعتمد ردّه قبل ما يخلص الوقت. بعدها تنعرض الميمز <b>مخلوطة وبدون أسماء</b> (A B C D)، والهوست <b>لحاله</b> يرتبها من الأضحك للأقل بدون ما يعرف مين أرسل أي ميم. وإذا الهوست يلعب معكم («هوست ولاعب») التحكيم يصير <b>آلي</b>: الكل يقيّم كل مشاركة بـ✅ صح أو ❌ خطأ، والأكثر «صح» هو الفائز. وبعد الاعتماد يبدأ حفل إعلان النتائج. النقاط: 🥇 <b>20</b> · 🥈 <b>10</b> · 🥉 <b>5</b> · الرابع 0، وتنجمع لفريق كل لاعب. الهوست ما يشارك بالميمز.",
 defaults:()=>({np:4,rounds:4,T:60,cat:"mix"}),
 setupHTML(o){const seg=(k,vals,lab,fmt)=>`<div class="nx-opts"><b>${lab}</b><div class="seg2">${vals.map(v=>`<button type="button" data-nx="opt" data-k="${k}" data-v="${v}" aria-pressed="${String(o[k])===String(v)}">${fmt(v)}</button>`).join("")}</div></div>`;
  return`<div class="nx-opts"><b>الجولات</b><p class="muted">4 جولات: 🖼️ صورة · 🎬 مقطع · 🖼️ صورة · 🎬 مقطع</p></div>`+seg("T",TIMES,"وقت اختيار الميم",tName)+seg("cat",Object.keys(CATS),"نوع المواقف",v=>CATS[v])},
 check(ctx){const on=online(ctx).length;if(on<2)return`تحتاج لاعبين متصلين على الأقل (متصل الحين ${n(on)})`;return""},
 init(ctx,o){const np=Math.min(6,Math.max(2,online(ctx).length));const G={np,R:4,T:TIMES.includes(+o.T)?+o.T:60,cat:CATS[o.cat]?o.cat:"mix",
   parts:pickParts(ctx,np),auto:autoMode(),round:0,tot:{},used:[],hist:[],subs:{},sit:null};newRound(G);return G},

 view(G,who,ctx){const host=who.role==="host",now=ctx.now();const part=who.role==="player"&&G.parts.includes(who.pid);
  const vid=isVidRd(G.round);const v={vid,ph:G.ph,rd:G.round+1,R:G.R,T:G.T&&vid?G.T+30:G.T,np:G.parts.length,part,host,at:G.at,until:G.until,pz:G.pz||0,si:G.si||0};
  v.phase=({setup:"تجهيز الموقف",sub:now<G.at?"العد التنازلي":"اختيار الميمز",few:"ردود قليلة",show:"عرض المرشحين",rank:"تحكيم الهوست",vote:"تقييم اللاعبين",rev:"إعلان النتائج",board:"النقاط التراكمية",over:"نهاية المباراة"})[G.ph]||"";
  if(G.ph!=="setup"||host)v.sit=G.sit&&G.sit.t;
  v.auto=!!G.auto;v.parts=G.parts.map(pid=>({nm:ctx.pname(pid),t:sideOf(ctx,pid),on:ctx.online(pid),me:pid===who.pid}));
  /* قائمة اللاعبين بحالاتهم (بدون ما ينكشف أي ميم) */
  {const AV={};N.SD().forEach(t=>ctx.team(t).forEach(p=>{AV[p.pid]=p.av||""}));
   v.pl=G.parts.map(pid=>({nm:ctx.pname(pid),t:sideOf(ctx,pid),av:AV[pid]||"",me:pid===who.pid,st:!ctx.online(pid)?"off":G.ph==="sub"?(G.subs[pid]?"sent":"pick"):["show","rank","rev","board","over","few"].includes(G.ph)?(G.subs[pid]?"sent":"wait"):"wait"}))}
  if(G.ph==="setup"){v.cat=G.cat;v.board=standings(G,ctx).map(s=>({nm:s.nm,t:s.t,p:s.p,me:s.pid===who.pid}));
   if(host){const all=online(ctx);v.cands=[...G.parts.map(pid=>({pid,nm:ctx.pname(pid),t:sideOf(ctx,pid),on:true})),...all.filter(p=>!G.parts.includes(p.pid))].map(p=>({pid:p.pid,nm:p.nm,t:p.t,in:G.parts.includes(p.pid)}))}}
  if(G.ph==="sub"){const got=G.parts.filter(pid=>G.subs[pid]).length;v.got=got;v.lit=G.lit.slice(0,got);
   if(part){v.mine=G.subs[who.pid]?G.subs[who.pid].u:"";v.can=!v.mine&&(!G.until||!!G.pz||now<=G.until+1000)}
   if(!G.until)v.hold=true}
  if(G.ph==="vote"){v.list=(G.order||[]).map(o=>({l:o.l,u:o.u}));v.got=v.list.length;v.vu=G.vu;v.vT=G.vT;v.vi=G.vi|0;v.vs=G.vs;const vs=voters(G,ctx);v.vt=vs.length;v.vn=vs.filter(pid=>voteDone(G,ctx,pid)).length;
   v.voter=who.role==="player"&&vs.includes(who.pid);if(v.voter){v.own=ownL(G,ctx,who.pid);v.myv=Object.assign({},(G.votes||{})[who.pid]||{})}}
  if(["few","show","rank"].includes(G.ph)){v.list=(G.order||[]).map(o=>({l:o.l,u:o.u}));v.showAt=G.showAt;v.got=v.list.length;
   if(G.ph==="rank"&&host)v.rank=G.rank.slice()}
  if(["rev","board","over"].includes(G.ph)&&G.res){v.res=G.res.map(x=>({l:x.l,u:x.u,nm:x.nm,t:x.t,r:x.r,pts:x.pts,lk:x.lk,dl:x.dl,me:x.pid===who.pid}));v.revAt=G.revAt;v.quip=QUIPS[G.quip||0];
   v.missing=(G.missing||[]).map(pid=>({nm:ctx.pname(pid),t:sideOf(ctx,pid)}));
   const prev=G.prevOrder||[];v.board=standings(G,ctx).map((s,i)=>{const pi=prev.indexOf(s.pid);const g=G.res.find(x=>x.pid===s.pid);return{nm:s.nm,t:s.t,p:s.p,d:g?g.pts:0,mv:(pi<0||G.round<1)?0:pi-i,me:s.pid===who.pid}})}
  if(G.ph==="over")v.final=true;
  if(host){const c=[];
   if(G.ph==="setup"){/* manual: الطيار الآلي ما يبدأ الجولة، الهوست ياخذ وقته يحدد الموقف ويبدأ بنفسه */c.push({c:"go",t:"▶️ اعتماد وبدء الجولة",off:G.parts.length<2,manual:true},{c:"change",t:"🔄 تغيير الموقف",ghost:true},{c:"random",t:"🎲 موقف عشوائي",ghost:true});TIMES.forEach(s=>c.push({c:"time",d:s,t:`${G.T===s?"⏱️ ":""}${tName(s)}`,ghost:G.T!==s}))}
   if(G.ph==="sub"&&G.until)c.push(G.pz?{c:"resume",t:"▶️ استئناف الوقت",manual:true}:{c:"pause",t:"⏸ إيقاف الوقت مؤقتاً",ghost:true},{c:"addt",d:15,t:"⏱ +15 ثانية",ghost:true},{c:"addt",d:-15,t:"⏱ −15 ثانية",ghost:true});
   if(G.ph==="sub"){const got=G.parts.filter(pid=>G.subs[pid]).length;c.push(G.until?{c:"end",t:"⏹ أنهِ الوقت الحين",ghost:true}:{c:"end",t:`⏹ إنهاء الاختيار (${n(got)} من ${n(G.parts.length)})`,manual:true,ask:`تنهي مرحلة الاختيار الحين؟ وصل ${n(got)} من ${n(G.parts.length)} ميمز.`})}
   if(G.ph==="few")c.push(G.order.length>=2?{c:"rank",t:"⚖️ رتّب الموجود"}:{c:"redo",t:"↺ أعد الجولة بدون نقاط"},{c:"redo",t:"↺ أعد الجولة",ghost:true});
   if(G.ph==="show"){const k=(G.order||[]).length,si=G.si||0;c.push({c:"sprev",t:"⏮ المشاركة السابقة",ghost:true,off:si<=0},{c:"snext",t:si<k-1?`⏭ المشاركة ${n(si+2)} من ${n(k)}`:"⏭ آخر مشاركة",off:si>=k-1,manual:true},{c:"skipshow",t:"🖼 عرض الكل للمقارنة",ghost:si<k-1,manual:true});
    for(let i=0;i<k;i++)if(i!==si)c.push({c:"sgo",d:i,t:`↺ أعد عرض المشاركة ${n(i+1)}`,ghost:true})}
   if(G.ph==="rank")c.push({c:"sback",t:"⏮ رجوع للعرض المنفرد",ghost:true},{c:"redo",t:"↺ إلغاء الجولة وإعادتها (بدون مكافآت)",ghost:true,ask:"تلغي الجولة وتعيدها من البداية؟ ما تنحسب أي مكافأة."});
   if(G.ph==="rank"){const k=G.order.length,r=G.rank.findIndex((x,i)=>i<k&&!x);const nx=r<0&&G.rank.filter(Boolean).length<k?G.rank.filter(Boolean).length:r;
    if(nx>=0&&nx<k)G.order.filter(o=>!G.rank.includes(o.l)).forEach(o=>c.push({c:"place",d:{l:o.l,r:nx},t:`${MED[nx]} ← المشاركة ${numOf(o.l)}`,ghost:true}));
    c.push({c:"lock",t:"🏆 اعتماد الترتيب وإعلان النتائج",off:G.rank.filter(Boolean).length<k,manual:true},{c:"clear",t:"↺ صفّر الترتيب",ghost:true})}
   if(G.ph==="vote")c.push({c:"endvote",t:"⏭ المشاركة التالية",ghost:true});
   if(G.ph==="rev")c.push({c:"skiprev",t:"⏭ تخطَّ الاحتفال",ghost:true});
   if(G.ph==="board")c.push({c:"next",t:G.round>=G.R-1?"🏁 بطل المباراة":"⏭ الجولة التالية"});
   v.ctl=c;
   v.status=G.parts.map(pid=>({pid,sd:sideOf(ctx,pid),r:"",x:G.ph==="sub"?(G.subs[pid]?"اعتمد ✓":"يدوّر…"):"",ok:G.ph==="sub"&&!!G.subs[pid],now:G.ph==="sub"&&!G.subs[pid]}))}
  return v},

 act(G,who,a,d,ctx){if(who.role!=="player")return"المتفرج يشاهد بس";
  if(a==="vote"){if(G.ph!=="vote")return"التقييم خلص";const l=d&&d.l,x=d&&+d.x;const cur=(G.order||[])[G.vi|0];if(!cur||cur.l!==l)return"انتقلنا للمشاركة اللي بعدها";
   if(!voters(G,ctx).includes(who.pid))return"";if(ownL(G,ctx,who.pid).includes(l))return"ما تقدر تقيّم مشاركتك 😄";if(x!==1&&x!==-1&&x!==0)return"";
   const m=G.votes[who.pid]=G.votes[who.pid]||{};if(x)m[l]=x;else delete m[l];return true}
  if(a!=="lock")return"";if(G.ph!=="sub")return"مو وقت إرسال الميمز";
  if(!G.parts.includes(who.pid))return"أنت متفرج بهالجولة 👀";if(G.subs[who.pid])return"اعتمدت ميمك من قبل ✓";
  const now=ctx.now();if(now<G.at-200)return"لحظة… الوقت ما بدأ";if(G.until&&!G.pz&&now>G.until+1500)return"خلص الوقت ⏰";
  const u=d&&d.u;if(!okUrl(u))return"رابط الميم غير صالح";if(isVidRd(G.round)!==isMv(u))return isVidRd(G.round)?"هالجولة جولة مقاطع 🎬: اختر مقطع":"هالجولة جولة صور: اختر صورة أو GIF";if(blobH(u)&&!(N.blobHas&&N.blobHas(blobH(u))))return"الصورة ما وصلت كاملة، جرّب مرة ثانية";
  G.subs[who.pid]={u,id:rid()};ctx.log(`${who.name} اعتمد ميمه`,"act");
  if(G.parts.every(pid=>G.subs[pid]))finishSub(G,ctx);return true},

 ctl(G,c,d,ctx){const now=ctx.now();
  if(G.ph==="setup"){
   if(c==="change"||c==="random"){if(c==="random"){const k=["f","a","s"][Math.floor(Math.random()*3)];const cat=G.cat;G.cat=k;G.sit=pickSit(G);G.cat=cat}else G.sit=pickSit(G);return true}
   if(c==="custom"){const t=String(d||"").replace(/\s+/g," ").trim().slice(0,200);if(t.length<5)return"اكتب الموقف (5 أحرف على الأقل)";G.sit={id:"c"+rid(),t,k:"c"};return true}
   if(c==="time"&&TIMES.includes(+d)){G.T=+d;return true}
   if(c==="cat"&&CATS[d]){G.cat=d;G.sit=pickSit(G);return true}
   if(c==="tog"){const pid=String(d);if(G.parts.includes(pid)){if(G.parts.length<=2)return"لازم مشاركين اثنين على الأقل";G.parts=G.parts.filter(x=>x!==pid);return true}
    if(G.parts.length>=6)return"الحد 6 مشاركين";if(!online(ctx).some(p=>p.pid===pid))return"اللاعب غير متصل";G.parts.push(pid);return true}
   if(c==="go"){if(G.parts.length<2)return"تحتاج مشاركين اثنين على الأقل";if(G.sit.id[0]!=="c")G.used.push(G.sit.id);G.subs={};G.ph="sub";G.at=now+CD;G.until=G.T?G.at+(G.T+(isVidRd(G.round)?30:0))*1000:0;G.lit=shuffle([...Array(G.parts.length).keys()]);ctx.log(`الجولة ${n(G.round+1)}: ${G.sit.t}`,"sys");return true}}
  if(c==="end"&&G.ph==="sub"){G.pz=0;finishSub(G,ctx);return true}
  /* r94: التحكم بالوقت (يتوقف عند الكل لأن العداد محسوب من حالة الهوست) */
  if(G.ph==="sub"&&G.until&&now>=G.at){
   if(c==="pause"&&!G.pz){G.pz=Math.max(1000,G.until-now);ctx.log("الهوست أوقف الوقت","sys");return true}
   if(c==="resume"&&G.pz){G.until=now+G.pz;G.pz=0;ctx.log("الهوست استأنف الوقت","sys");return true}
   if(c==="addt"){const dd=Math.max(-60,Math.min(60,+d||0))*1000;if(G.pz)G.pz=Math.max(5000,G.pz+dd);else G.until=Math.max(now+5000,G.until+dd);return true}}
  /* r94: العرض المنفرد يتحكم فيه الهوست (manual: الطيار الآلي ما يضغطها)، والكل يشوف نفس المشاركة بنفس اللحظة */
  if(G.ph==="show"){const k=(G.order||[]).length;
   if(c==="snext"){G.man=1;G.si=Math.min(k-1,(G.si||0)+1);return true}
   if(c==="sprev"){G.man=1;G.si=Math.max(0,(G.si||0)-1);return true}
   if(c==="sgo"&&+d>=0&&+d<k){G.man=1;G.si=+d;return true}}
  if(c==="sback"&&G.ph==="rank"){G.ph="show";G.si=0;G.man=1;return true}
  if(c==="redo"){if(["rev","board","over"].includes(G.ph))return"النتائج انعتمدت، ما تقدر تعيد الجولة";const keep=G.sit;newRound(G);G.sit=keep;ctx.log("الهوست أعاد الجولة","sys");return true}
  if(c==="rank"&&G.ph==="few"&&G.order.length>=2){toJudge(G,ctx);return true}
  if(c==="skipshow"&&G.ph==="show"){toJudge(G,ctx);return true}
  if(c==="endvote"&&G.ph==="vote"){voteNext(G,ctx);return true}
  if(G.ph==="rank"){const k=G.order.length;
   if(c==="place"&&d&&LAB.includes(d.l)&&G.order.some(o=>o.l===d.l)){const r=+d.r;if(!(r>=0&&r<k))return"";G.rank=G.rank.map(x=>x===d.l?null:x);while(G.rank.length<k)G.rank.push(null);G.rank[r]=d.l;return true}
   if(c==="unplace"){G.rank=G.rank.map(x=>x===d?null:x);return true}
   if(c==="clear"){G.rank=[];return true}
   if(c==="lock"){if(G.rank.filter(Boolean).length<k||new Set(G.rank.filter(Boolean)).size<k)return"كمّل ترتيب كل المراكز أول";lockResults(G,ctx);return true}}
  if(c==="skiprev"&&G.ph==="rev"){G.ph="board";return true}
  if(c==="next"&&G.ph==="board"){if(G.round>=G.R-1){G.ph="over";return true}G.round++;newRound(G);return true}
  return""},

 tick(G,ctx){const now=ctx.now();
  /* هوست ولاعب: الجولة تبدأ لحالها بموقف عشوائي (الهوست لاعب وما يشوف الموقف قبل الكل) */
  if(G.auto&&G.ph==="setup"){if(!G.sa){G.sa=now+6000;return true}if(now>=G.sa){G.sa=0;if(!G.T)G.T=90;return this.ctl(G,"go",null,ctx)===true}return false}
  if(G.ph==="sub"&&G.until&&!G.pz&&now>G.until+1200){finishSub(G,ctx);return true}
  if(G.ph==="rev"&&now>G.revAt+revLen(G)){G.ph="board";return true}
  /* العرض: كل مشاركة تنعرض كاملة لحالها بترتيب عشوائي وبدون اسم، وبعد آخر وحدة تصطف كلها للتحكيم */
  if(G.ph==="show"&&!G.man&&G.order){const k=G.order.length;const el=now-G.showAt;let si=0;while(si<k-1&&el>=soloEnd(G,si))si++;
   if(el>=soloEnd(G,k-1)){toJudge(G,ctx);return true}if(si!==G.si){G.si=si;return true}}
  /* التقييم الآلي: يخلص بالوقت أو لما يقيّم الكل */
  if(G.ph==="vote"){if(now>=G.vu||(G.vdone&&now>=G.vdone)){voteNext(G,ctx);return true}
   const vs=voters(G,ctx);const all=vs.length&&vs.every(pid=>voteDone(G,ctx,pid));if(all&&!G.vdone){G.vdone=Math.max(now+1500,G.vs+((G.order[G.vi|0]||{}).d||SOLO));return true}if(!all&&G.vdone){G.vdone=0;return true}}
  /* ما وصل ميمين: إذا الهوست ما قرر خلال 25 ثانية تنتقل اللعبة للجولة الجاية بدون نقاط (عشان ما تعلق) */
  if(G.ph==="few"&&(G.order||[]).length<2){if(!G.fdl){G.fdl=now+25000;return true}if(now>=G.fdl){G.fdl=0;ctx.log("ما وصلت ميمز كفاية: الجولة انلغت بدون نقاط","sys");if(G.round>=G.R-1){G.ph="over";return true}G.round++;newRound(G);return true}}
  return false},

 render(el,v,api){const st=el._st||(el._st={});st.v=v;st.api=api;bind(el);if(v&&(v.list||v.res)){const pk=v.rd+v.ph;if(st.pl!==pk){st.pl=pk;preloadAll(v)}}
  if(!v||v.ph==null){el.innerHTML='<div class="mm"><p class="muted">…</p></div>';return}
  const key=keyOf(v,api);
  if(st.key!==key){st.key=key;clearInterval(st.ti);cancelAnimationFrame(st.raf);el.innerHTML=`<div class="mm mm-${v.ph}${isTeal(v)?" mm-teal":""}">${deco(v)}${body(v,api,st)}</div>`;after(el,v,api,st)}
  live(el,v,api,st);patchPL(el,v);patchVote(el,v)}
});

/* ---------------------------------------------------------------- العرض */
const snd=()=>{try{return localStorage.getItem("tfh-meme-snd")!=="0"}catch(_){return true}};
function sfx(api,k){if(!snd())return;const s=api.sfx||{};const f=s[k]||s.click;try{f&&f.call(s)}catch(_){}}
function deco(v){if(isTeal(v))return`<i class="mm-side l"></i><i class="mm-side r"></i><i class="mm-floor"></i>`;return`<i class="mm-light l1"></i><i class="mm-light l2"></i><i class="mm-light l3"></i><i class="mm-curt r"></i><i class="mm-curt l"></i>`}
/* شاشات المشارك وقت اختيار الميم لها ستايل نيون سماوي (نفس واجهة الموقع) */
const isTeal=v=>v&&v.ph==="sub"&&v.part&&!v.host;
const AR=s=>String(s).replace(/\d/g,d=>"٠١٢٣٤٥٦٧٨٩"[d]);
const medImg=(r,cls)=>r<4?`<img class="mm-mi ${cls||""}" src="img/mm_m${r+1}.webp" alt="${PLN[r]}" draggable="false">`:`<span class="mm-mi num">${n(r+1)}</span>`;
const laurel=`<img class="mm-lau" src="img/mm_laurel.webp" alt="" draggable="false">`;
function rdPill(v){return`<div class="mm-rdp">${laurel}<b>الجولة <span class="d">${n(v.rd)}</span> من <span class="d w">${n(v.R)}</span></b>${laurel}</div>`}
function sndBtn(){return`<button type="button" class="mm-snd" data-mm="snd" aria-label="الصوت">${snd()?"🔊":"🔇"}</button>`}
function dots(v){return`<span class="mm-dots">${Array.from({length:v.R},(_,i)=>`<i class="${i<v.rd-1?"d":i===v.rd-1?"c":""}"></i>`).join("")}</span>`}
function logo(v,pill){return`<div class="mm-hd"><img class="mm-logo" src="img/meme_logo.webp" alt="ميمها" draggable="false"><div class="mm-rd">${pill?rdPill(v):`<b>الجولة ${n(v.rd)} من ${n(v.R)}</b>${dots(v)}`}</div>${sndBtn()}</div>`}
/* هيدر شاشة الانتظار (سطر واحد): الشعار · العداد · الجولة · الموقف · الوقت · الصوت */
function waitBar(v){return`<div class="mm-wbar"><img class="mm-logo" src="img/meme_logo.webp" alt="ميمها" draggable="false"><p class="mm-cnt"><i></i>وصلنا <b class="mm-got">${n(v.got||0)}</b> من <span class="d">${n(v.np)}</span> ميمز<i></i></p><div class="mm-wrd">${rdPill(v)}${dots(v)}</div><div class="mm-sitp">${rdKind(v)}<p>${esc(v.sit||"")}</p></div>${timer()}${sndBtn()}</div>`}
/* هيدر المشارك (نيون) */
function tealHd(v,tm){return`<div class="mm-thd"><span class="mm-pl1 rd">الجولة ${AR(v.rd)} من ${AR(v.R)}</span><img class="mm-marq" src="img/mm_marq.webp" alt="ميمها 😂" draggable="false"><span class="mm-pl1 mm-tp"${tm?"":" hidden"}><b>${AR(v.T)}</b> ثانية</span><button type="button" class="mm-snd t" data-mm="snd" aria-label="الصوت">${snd()?"🔊":"🔇"}</button></div><div class="mm-tsit">${rdKind(v)}<p>${esc(v.sit||"")}</p></div>`}
const rdKind=v=>`<span class="mm-kind${v.vid?" v":""}">${v.vid?"🎬 جولة مقطع: رد بمقطع فيديو 15 ثانية أو أقل":"🖼️ جولة صورة: رد بصورة أو GIF"}</span>`;
/* قائمة اللاعبين: الصورة والاسم والحالة، وتنطوي على الجوال */
const PST={pick:["🟡","جاري الاختيار"],sent:["🟢","تم الإرسال"],off:["🔴","غير متصل"],wait:["⚪","انتظار"]};
const AVS=new Set(["tomato","pickle","potato","donut","fish","crab","olive","eggplant"]);
function plItems(v){return(v.auto?"":`<li class="host"><i class="av">👑</i><b>الهوست</b><em class="st">👑 يدير الجولة</em></li>`)+(v.pl||[]).map(p=>`<li class="s-${p.st}${p.me?" me":""}" style="--tc:${TC[p.t]||"#b9b3ff"}">${AVS.has(p.av)?`<img class="av" src="img/ui/av_${p.av}.webp" alt="">`:`<i class="av">${esc((p.nm||"?").slice(0,1))}</i>`}<b>${esc(p.nm)}${p.me?" (أنت)":""}</b><em class="st">${PST[p.st][0]} ${PST[p.st][1]}</em></li>`).join("")}
function plSum(v){const pl=v.pl||[];return`👥 اللاعبين: ${AR(pl.filter(p=>p.st==="sent").length)} من ${AR(pl.length)} أرسلوا`}
function plist(v){const open=!(window.matchMedia&&matchMedia("(max-width:860px)").matches);return`<details class="mm-plist"${open?" open":""}><summary>${plSum(v)}</summary><ul>${plItems(v)}</ul></details>`}
function patchPL(el,v){const d=el.querySelector(".mm-plist");if(!d)return;const s=d.querySelector("summary"),u=d.querySelector("ul");const a=plSum(v),b=plItems(v);if(s.textContent!==a)s.textContent=a;if(u._h!==b){u._h=b;u.innerHTML=b}}
function timer(){return`<div class="mm-tm" aria-live="off"><svg viewBox="0 0 44 44" aria-hidden="true"><circle cx="22" cy="22" r="19" class="bg"/><circle cx="22" cy="22" r="19" class="fg" pathLength="100"/></svg><b>0</b><small>ثانية</small></div>`}
function sitCard(t,cls){return`<div class="mm-sit ${cls||""}"><p>${esc(t||"")}</p></div>`}
const PX="data:image/gif;base64,R0lGODlhAQABAIAAAAAAAP///yH5BAEAAAAALAAAAAABAAEAAAIBRAA7";
const srcOf=u=>{const h=blobH(u);if(!h)return u;const s=N.blobURL&&N.blobURL(h);if(!s&&N.blobWant)N.blobWant(h);return s||PX};
/* r145: عرض المقطع: الإطار بنفس نسبة الجزء المقصوص، والمقطع يتكرر بين البداية والنهاية */
function vidHTML(o,opt){opt=opt||{};const ar=o.ar||(o.lib&&VIDS[o.lib-1]?(VIDS[o.lib-1][0]*o.w)/(VIDS[o.lib-1][1]*o.h):16/9);
 const st=`width:${100/o.w}%;height:${100/o.h}%;left:${-100*o.x/o.w}%;top:${-100*o.y/o.h}%`;
 return`<div class="mm-vbox"><div class="mm-vc" style="--ar:${ar.toFixed(4)}" data-w="${o.w}" data-h="${o.h}"><video src="${esc(o.url)}"${o.h0?` data-tfhb="${o.h0}"`:""} data-s="${o.s}" data-e="${o.e}" style="${st}" muted playsinline autoplay loop preload="auto"${opt.snd?' data-snd="1"':""} disablepictureinpicture></video>${ovLayer(opt.ov)}${opt.snd?'<button type="button" class="mm-vsnd off" data-mm="vsnd" aria-label="تشغيل أو كتم الصوت">🔇 الصوت مكتوم</button>':""}</div></div>`}
/* طبقة الإضافات (للعرض فقط) */
function ovHTML(o,i,ed){return`<div class="mm-ov k-${o.k}" data-i="${i}" style="left:${o.x*100}%;top:${o.y*100}%;width:${o.w*100}%;height:${o.h*100}%;--fs:${o.f}"><span>${esc(o.tx||"")}</span>${ed?'<i class="rs" aria-hidden="true"></i>':""}</div>`}
const ovArr=a=>(a||[]).map(([k,x,y,w,h,f,tx])=>({k,x,y,w,h,f,tx}));
function ovLayer(a,ed){const L=Array.isArray(a)&&a.length&&Array.isArray(a[0])?ovArr(a):(a||[]);return L.length||ed?`<div class="mm-ovl${ed?" ed":""}">${L.map((o,i)=>ovHTML(o,i,ed)).join("")}</div>`:""}
function mvTag(u,opt){const o=parseMv(u);if(!o)return`<div class="mm-ph bad"><span>⚠️</span></div>`;const h=o.src.slice(0,5)==="tfhb:"?o.src.slice(5):"";
 o.url=o.lib?libVidU(o.lib):(h?(N.blobURL&&N.blobURL(h))||"":"");if(h&&!o.url&&N.blobWant)N.blobWant(h);o.h0=h;return vidHTML(o,opt)}
const imgTag=(u,alt,opt)=>{const S=splitOv(u);if(S.ov&&S.ov.length){if(isMv(S.b))return mvTag(S.b,Object.assign({},opt,{ov:S.ov}));const h=blobH(S.b);
  return`<div class="mm-vbox"><div class="mm-vc mm-ic" style="--ar:1.3333" data-w="1" data-h="1"><img class="mm-ovimg${h&&!(N.blobURL&&N.blobURL(h))?" mm-wait":""}" src="${esc(srcOf(S.b))}"${h?` data-tfhb="${h}"`:""} alt="${esc(alt||"ميم")}" referrerpolicy="no-referrer" draggable="false">${ovLayer(S.ov)}</div></div>`}
 u=S.b;if(isMv(u))return mvTag(u,opt);const h=blobH(u);return`<img src="${esc(srcOf(u))}"${h?` data-tfhb="${h}" class="${N.blobURL&&N.blobURL(h)?"":"mm-wait"}"`:""} alt="${esc(alt||"ميم")}" loading="eager" decoding="async" referrerpolicy="no-referrer" draggable="false" onerror="this.closest('.mm-m')&&this.closest('.mm-m').classList.add('bad')">`};
/* صورة مرفوعة من جهاز وصلت: نحدّث كل مكان ينتظرها */
addEventListener("tfh-blob",e=>{const h=e.detail;const s=N.blobURL&&N.blobURL(h);if(!s)return;document.querySelectorAll(`img[data-tfhb="${h}"]`).forEach(i=>{i.src=s;i.classList.remove("mm-wait")});document.querySelectorAll(`video[data-tfhb="${h}"]`).forEach(v=>{if(!v.getAttribute("src")){v.src=s;try{v.play()}catch(_){}}})});
function keyOf(v,api){const pre=api.now()<v.at;
 if(v.ph==="setup")return`s|${v.rd}|${v.sit}|${v.cat}|${JSON.stringify(v.cands||v.parts)}|${v.T}|${JSON.stringify(v.board)}`;
 if(v.ph==="sub")return`u|${v.rd}|${pre}|${v.part}|${v.mine?1:0}|${v.can}`;
 if(v.ph==="show"||v.ph==="few")return`w|${v.ph}|${v.rd}|${v.got}|${v.si||0}`;
 if(v.ph==="rank")return`k|${v.rd}|${v.host?JSON.stringify(v.rank):""}`;
 if(v.ph==="vote")return`t|${v.rd}|${v.voter?1:0}|${v.vi}`;
 if(v.ph==="rev")return`v|${v.rd}`;
 return`${v.ph}|${v.rd}|${JSON.stringify(v.board)}`}
function body(v,api,st){
 if(v.ph==="setup")return setupBody(v,api);
 if(v.ph==="sub"){const pre=api.now()<v.at;
  if(isTeal(v)){if(pre)return`${tealHd(v)}<div class="mm-cd"><b class="mm-cdn">3</b></div>`;
   if(v.can)return pickBody(v,api,st);
   const pv=st.pick&&(st.pick.obj||st.pick.u)||v.mine;if(v.vid&&v.mine){const vp=st.vpick;return`${tealHd(v,true)}${plist(v)}<section class="mm-pan mm-donep"><h3 class="mm-th">تم إرسال المقطع بنجاح ✅</h3><div class="mm-tfr sel">${vp&&vp.url?vidHTML(Object.assign({},vp.box,{url:vp.url,s:vp.s,e:vp.s+vp.len,ar:vpAr(vp)}),{ov:st.ov}):imgTag(v.mine)}</div><p>خلنا نشوف وش جابوا منافسينك...</p></section>`}
   return`${tealHd(v,true)}${plist(v)}<section class="mm-pan mm-donep">${v.mine?`<h3 class="mm-th">تم إرسال الميم بنجاح ✅</h3>${pv?`<div class="mm-tfr sel">${pv===v.mine?imgTag(pv,"ميمك"):`<img src="${esc(pv)}" alt="ميمك" referrerpolicy="no-referrer">`}<span class="mm-tick">✓</span></div>`:""}<p>خلنا نشوف وش جابوا منافسينك...</p>`:`<h3 class="mm-th">خلص الوقت ⏰</h3><p>ما لحقت تعتمد ميم بهالجولة</p>`}</section>`}
  if(pre)return`${logo(v)}${sitCard(v.sit,"drop")}<div class="mm-cd"><b class="mm-cdn">3</b></div>`;
  return`${waitBar(v)}${plist(v)}${v.host&&!api.disp&&!v.T?`<div class="mm-row"><button type="button" class="mm-gold" data-mm="endask">⏹ إنهاء الاختيار</button></div>`:""}<div class="mm-closed n${v.np}">${Array.from({length:v.np},(_,i)=>`<div class="mm-q" data-i="${i}" role="img" aria-label="ميم ${i+1}"><span class="mm-ok">✓</span></div>`).join("")}</div>`}
 if(v.ph==="few")return`${logo(v)}${sitCard(v.sit,"sm")}<div class="mm-done"><h3>${v.got?`وصل ${n(v.got)} ميم بس 😅`:"ما وصل ولا ميم 😅"}</h3><p>${v.host?"تقدر ترتب الموجود أو تعيد الجولة بدون نقاط.":"الهوست بيقرر: نرتب الموجود أو نعيد الجولة."}</p></div>${v.host?`<div class="mm-row"><button type="button" class="mm-gold" data-mm="ctl" data-c="${v.got>=2?"rank":"redo"}">${v.got>=2?"⚖️ رتّب الموجود":"↺ أعد الجولة"}</button>${v.got>=2?`<button type="button" class="mm-ghost" data-mm="ctl" data-c="redo">↺ أعد الجولة بدون نقاط</button>`:""}</div>`:""}`;
 if(v.ph==="show"){const k=v.list.length,si=Math.min(k-1,v.si||0),m=v.list[si];return`${logo(v)}${sitCard(v.sit,"sm")}<div class="mm-solo" style="--i:${si}"><span class="mm-solo-k">المشاركة ${n(si+1)} من ${n(k)}</span><div class="mm-solo-fr">${imgTag(m.u,"المشاركة "+n(si+1),{snd:1})}<em class="mm-bad">ما قدرنا نحمّل الميم</em></div><div class="mm-solo-dots">${v.list.map((_,i)=>`<i class="${i===si?"on":i<si?"d":""}"></i>`).join("")}</div>${v.host&&!api.disp?`<div class="mm-row"><button type="button" class="mm-ghost" data-mm="ctl" data-c="sprev"${si<=0?" disabled":""}>⏮ السابقة</button>${si<k-1?`<button type="button" class="mm-gold" data-mm="ctl" data-c="snext">التالية ⏭</button>`:`<button type="button" class="mm-gold" data-mm="ctl" data-c="skipshow">🖼 عرض الكل للمقارنة</button>`}</div>`:`<p class="mm-judge">كل مشاركة تنعرض لحالها… ركّزوا 👀</p>`}</div>`}
 if(v.ph==="rank")return v.host&&!api.disp?rankBody(v):`${logo(v)}${sitCard(v.sit,"sm")}${grid(v.list,"judge")}<p class="mm-judge">الحكم يحتار بين إبداعاتكم... 👀</p>`;
 if(v.ph==="vote")return voteBody(v,api);
 if(v.ph==="rev")return`<div class="mm-rev"></div>`;
 return boardBody(v,api)}

/* ---- التقييم الآلي (هوست ولاعب): ✅ صح / ❌ خطأ لكل مشاركة بدون أسماء ---- */
function voteBody(v,api){const own=v.own||[],k=v.list.length,i=v.vi|0,m=v.list[i];const mine=own.includes(m.l);
 return`${logo(v,true)}${sitCard(v.sit,"sm")}<div class="mm-vhd"><span class="mm-solo-k">المشاركة ${n(i+1)} من ${n(k)}</span>${timer()}</div>
 <div class="mm-solo mm-vsolo"><div class="mm-solo-fr">${imgTag(m.u,"المشاركة "+n(i+1),{snd:1})}<em class="mm-bad">ما قدرنا نحمّل الميم</em></div>
  <div class="mm-solo-dots">${v.list.map((_,j)=>`<i class="${j===i?"on":j<i?"d":""}"></i>`).join("")}</div>
  ${v.voter?(mine?`<div class="mm-vbtn own">✋ هذي مشاركتك${own.length>1?" أو مشاركة فريقك":""}: انتظر تصويت الباقين</div>`:`<div class="mm-vbtn big"><button type="button" class="lk" data-mm="vote" data-l="${m.l}" data-x="1" aria-pressed="false">✅ صح</button><button type="button" class="dl" data-mm="vote" data-l="${m.l}" data-x="-1" aria-pressed="false">❌ خطأ</button></div>`):""}
 </div><p class="mm-priv">🔒 بدون أسماء: أصحاب المشاركات ينكشفون في التقرير النهائي · <b class="mm-vprog">${n(v.vn||0)} من ${n(v.vt||0)}</b> صوّتوا</p>`}
function patchVote(el,v){if(v.ph!=="vote")return;const my=v.myv||{};
 el.querySelectorAll('.mm-vbtn button[data-mm="vote"]').forEach(b=>{const on=my[b.dataset.l]===+b.dataset.x;b.setAttribute("aria-pressed",String(on))});
 const p=el.querySelector(".mm-vprog");if(p)p.textContent=`${n(v.vn||0)} من ${n(v.vt||0)}`;
 }
function grid(list,mode){return`<div class="mm-grid n${list.length} ${mode}">${list.map((m,i)=>`<figure class="mm-m" data-l="${m.l}" style="--i:${i}"><span class="mm-lab">${numOf(m.l)}</span><div class="mm-fr">${imgTag(m.u,"المشاركة "+numOf(m.l))}<em class="mm-bad">ما قدرنا نحمّل الميم</em></div><button type="button" class="mm-zoom" data-mm="zoom" data-u="${esc(m.u)}" aria-label="كبّر المشاركة ${numOf(m.l)}">⤢</button></figure>`).join("")}</div>`}

/* ---- شاشة الهوست: تجهيز الموقف ---- */
function setupBody(v,api){
 if(!v.host||api.disp)return`${logo(v)}<div class="mm-wait mm-w2"><i class="mm-cur l" aria-hidden="true"></i><i class="mm-cur r" aria-hidden="true"></i><h3>${v.auto?"الجولة الجاية تبدأ بعد لحظات…":"الهوست يجهّز الموقف…"}</h3><span class="mm-dots" aria-hidden="true"><i></i><i></i><i></i></span>${rdKind(v)}<p class="mm-nx">${v.vid?"بعد الموقف، كل مشارك يختار مقطع مناسب 🎬":"بعد الموقف، كل مشارك يرفع ميم مناسب"}</p><p>${v.parts.some(p=>p.me)?"أنت من المشاركين بهالجولة ✅":"تقدر تتفرج وتضحك معنا 👀"}</p>
  <div class="mm-pl">${v.parts.map(p=>`<span style="--tc:${TC[p.t]||"#b9b3ff"}" class="${p.me?"me":""}">${esc(p.nm)}</span>`).join("")}</div></div>${miniBoard(v)}`;
 return`${logo(v)}<div class="mm-setup">
  ${rdKind(v)}<p class="mm-priv">🔒 يطلع لك أنت بس، اللاعبين ما يشوفونه لين تبدأ الجولة</p>${sitCard(v.sit)}
  <div class="mm-tools"><button type="button" class="mm-ghost" data-mm="ctl" data-c="change">🔄 تغيير الموقف</button><button type="button" class="mm-ghost" data-mm="ctl" data-c="random">🎲 موقف عشوائي</button><button type="button" class="mm-ghost" data-mm="custom">✏️ كتابة موقف خاص</button></div>
  <form class="mm-cus" hidden><label for="mmCus">اكتب الموقف اللي تبي اللاعبين يردون عليه...</label><textarea id="mmCus" maxlength="200" rows="2" placeholder="ردة فعلك لما…"></textarea><div class="mm-row"><small class="mm-left">200</small><button type="submit" class="mm-gold sm">اعتماد الموقف</button></div></form>
  <div class="mm-opt"><b>نوع المواقف</b><div class="mm-seg">${Object.entries(CATS).map(([k,t])=>`<button type="button" data-mm="ctl" data-c="cat" data-d="${k}" aria-pressed="${v.cat===k}">${t}</button>`).join("")}</div></div>
  <div class="mm-opt"><b>⏱️ وقت اختيار الميم</b><div class="mm-seg big">${TIMES.map(s=>`<button type="button" data-mm="ctl" data-c="time" data-d="${s}" aria-pressed="${v.T===s}">${tName(s)}</button>`).join("")}</div></div>
  <div class="mm-opt"><b>المشاركين (2 إلى 6)</b><div class="mm-seg">${(v.cands||[]).map(p=>`<button type="button" data-mm="ctl" data-c="tog" data-d="${esc(p.pid)}" aria-pressed="${p.in}" style="--tc:${TC[p.t]||"#b9b3ff"}">${p.in?"✅":"⬜"} ${esc(p.nm)}</button>`).join("")}</div></div>
  <button type="button" class="mm-gold xl" data-mm="ctl" data-c="go"${v.parts.length<2?" disabled":""}>▶️ اعتماد وبدء الجولة</button></div>${miniBoard(v)}`}
function miniBoard(v){if(!v.board||!v.board.some(b=>b.p))return"";return`<ol class="mm-mini">${v.board.map(b=>`<li style="--tc:${TC[b.t]||"#b9b3ff"}" class="${b.me?"me":""}"><b>${esc(b.nm)}</b><span dir="ltr">${n(b.p)}</span></li>`).join("")}</ol>`}

/* ---- شاشة اللاعب: إضافة الميم ---- */
const LIB=[
 ["🇸🇦 ميمز سعودية وخليجية",[["🇸🇦","ميمز سعودية","g","ميمز سعودية"],["😂","رياكشنات سعودية","g","رياكشن سعودي ميمز"],["🎬","طاش ما طاش","g","طاش ما طاش ميمز"],["🤣","شباب البومب","g","شباب البومب ميمز"],["📺","مسلسلات خليجية","g","مسلسلات خليجية ميمز"],["🐪","رياكشنات خليجية","g","رياكشنات خليجية"],["⚽","ميمز كروية سعودية","g","ميمز كورة سعودية"],["🎞️","سعودي متحرك","t","saudi"]]],
 ["🌍 ميمز عربية",[["🌍","ميمز عربية","g","ميمز عربية"],["🇪🇬","ميمز مصرية","g","ميمز مصرية"],["🇰🇼","رياكشنات كويتية","g","رياكشنات كويتية"],["🇸🇾","رياكشنات سورية","g","رياكشنات سورية"],["🇮🇶","ميمز عراقية","g","ميمز عراقية"],["🎭","مسرحيات عربية","g","مسرحيات عربية ميمز"],["🎥","أفلام عربية","g","أفلام عربية ميمز"],["🎞️","عربي متحرك","t","arabic"]]],
 ["🌐 ميمز أجنبية",[["🌐","ميمز أجنبية","g","funny memes"],["🐸","ميمز مشهورة","i","reaction"],["🎬","رياكشنات أفلام","y","movie reaction"],["🐱","ميمز قطط","y","cat reaction"],["🐶","ميمز حيوانات","y","funny animals"],["🤡","ميمز مضحكة","t","funny"],["🎌","رياكشنات أنمي","t","anime reaction"],["⚽","ميمز كرة القدم","y","football reaction"],["🎮","ميمز الألعاب","y","gaming reaction"],["📌","ميمز Pinterest","p","reaction memes"]]],
 ["😭 حسب المشاعر",[["😂","ضحك","t","laughing"],["😭","بكاء","t","crying"],["😱","خوف","t","scared"],["😳","إحراج","t","embarrassed"],["😡","عصبية","t","angry"],["🤨","استغراب","t","confused"],["💀","صدمة","t","shocked"],["😎","فخامة","t","cool"],["🤦","ندم","t","facepalm"],["🥳","فرحة","t","celebrate"],["😒","تطنيش","t","ignore"],["👀","ترقب","t","waiting"]]]];
const SRC={
 y:["GIPHY","#00e6a8",q=>`https://giphy.com/search/${encodeURIComponent(q.trim().replace(/\s+/g,"-"))}`],
 t:["Tenor","#2e9bff",q=>`https://tenor.com/search/${encodeURIComponent(q.trim().replace(/\s+/g,"-"))}-gifs`],
 p:["Pinterest","#e60023",q=>`https://www.pinterest.com/search/pins/?q=${encodeURIComponent(q)}`],
 g:["Google","#4285f4",q=>`https://www.google.com/search?tbm=isch&q=${encodeURIComponent(q)}`],
 i:["Imgflip","#f1c40f",q=>`https://imgflip.com/memesearch?q=${encodeURIComponent(q)}`]};
const CFG=()=>window.TFH_AUTO_CFG||{};
const canUpload=()=>{const c=CFG();return !!(c.url&&c.key&&/^https:\/\//.test(c.url))};
const inSearch=()=>{const c=CFG();return c.tenorKey?"t":c.giphyKey?"y":""};
const CATB=[["سعودي",0],["عربي",1],["أجنبي",2]];
function libHTML(idx){return idx.map(i=>{const[h,items]=LIB[i];return`<h4>${h}</h4><div class="mm-chips">${items.map(([ic,nm,s,q])=>`<button type="button" class="mm-chip" data-mm="open" data-s="${s}" data-q="${esc(q)}"><i>${ic}</i><span>${esc(nm)}</span></button>`).join("")}</div>`}).join("")}
function pickBody(v,api,st){if(v.vid)return vPickBody(v,api,st);const p=st.pick||(st.pick={u:"",file:null,obj:""});const es=inSearch();
 return`${tealHd(v,true)}${plist(v)}
 <div class="mm-pick">
  <section class="mm-pan mm-find" aria-label="دوّر لك ميم">
   <h3 class="mm-th">دوّر لك ميم هنا</h3>
   <div class="mm-srcs">${Object.entries(SRC).map(([k,s])=>`<button type="button" class="mm-src s-${k}" data-mm="open" data-s="${k}"><i>${s[0][0]}</i><span>${s[0]}</span></button>`).join("")}</div>
   <form class="mm-sr"><input type="search" enterkeyhint="search" placeholder="ابحث عن ميم" aria-label="ابحث عن ميم"><button type="submit" aria-label="بحث">🔍</button></form>
   ${es?`<div class="mm-res" aria-live="polite"></div>`:""}
   <div class="mm-b3">${CATB.map(([l,i])=>`<button type="button" class="mm-nb" data-mm="lib" data-i="${i}" aria-expanded="false">${l}</button>`).join("")}</div>
   <button type="button" class="mm-nb wide mm-galb" data-mm="gal">🖼️ صور ميمز جاهزة <small>(${n(MEME_N)} صورة)</small></button>
   <button type="button" class="mm-nb wide" data-mm="lib" data-i="all" aria-expanded="false">مكتبة الميمز الجاهزة</button>
   <div class="mm-libp" hidden></div>
   <div class="mm-b3"><label class="mm-nb">📁 رفع من الجهاز<input type="file" accept="image/png,image/jpeg,image/webp,image/gif,image/heic,image/heif,.heic,.heif" hidden></label><button type="button" class="mm-nb" data-mm="url">🔗 إضافة من رابط</button><button type="button" class="mm-nb" data-mm="paste">📋 لصق صورة</button></div>
   <form class="mm-url" hidden><input type="url" inputmode="url" placeholder="https://…/meme.gif" aria-label="رابط الميم"><button type="submit" class="mm-nb">إضافة</button></form>
   ${es?"":`<p class="mm-tip">البحث يفتح بصفحة جديدة: اضغط مطولاً على الصورة واختر <b>«نسخ الصورة»</b> أو <b>«نسخ رابط الصورة»</b>، وارجع هنا وتنلصق مباشرة.</p>`}
  </section>
  <section class="mm-pan mm-prev" aria-label="معاينة الميم">
   <h3 class="mm-th">ميمك</h3>
   <button type="button" class="mm-gold mm-bp" data-mm="paste" hidden>📋 رجعت؟ اضغط هنا وينلصق الميم اللي نسخته</button>
   <div class="mm-tfr mm-drop" tabindex="0" aria-label="اسحب الميم هنا أو الصق الصورة"><div class="mm-ph"><span>🖼️</span><b>اختر ميم: ارفعه من جهازك، أو الصق رابطه، أو اسحبه هنا</b></div></div><div class="mm-prog" hidden><i></i><span>جاري الرفع 0%</span></div>
   <div class="mm-ovp" hidden></div>
   <div class="mm-b2 mm-pact" hidden><button type="button" class="mm-nb" data-mm="change">تغيير الصورة</button><button type="button" class="mm-nb" data-mm="del">حذف الصورة</button></div>
   <p class="mm-err" role="alert"></p>
  </section>
 </div>
 <button type="button" class="mm-gold xl mm-lock" data-mm="lock" disabled>✓ تأكيد الاختيار</button>`}

/* ---- شاشة الهوست: التحكيم ---- */
function rankBody(v){const k=v.list.length,R=v.rank||[];const done=R.filter(Boolean).length>=k;let nx=-1;for(let i=0;i<k;i++)if(!R[i]){nx=i;break}
 return`${logo(v,true)}<h2 class="mm-ttl">${done?"✅ اكتمل الترتيب":`اختر ${PLN[nx]} ${MED[nx]} <small>(اضغط على المشاركة)</small>`}</h2><p class="mm-priv">🔒 ما تعرف مين أرسل أي ميم، والترتيب ما يطلع لأحد قبل الاعتماد · ${esc(v.sit||"")}</p>
 <div class="mm-grid n${k} rank">${v.list.map(m=>{const r=R.indexOf(m.l);return`<figure class="mm-m${r>=0?" placed p"+r:" mm-pickme"}" data-l="${m.l}" data-mm="${r>=0?"":"pickpl"}"><span class="mm-lab">${numOf(m.l)}</span>${r>=0?`<span class="mm-medal">${medImg(r)}</span>`:""}<div class="mm-fr">${imgTag(m.u,"المشاركة "+numOf(m.l))}<em class="mm-bad">ما قدرنا نحمّل الميم</em></div><button type="button" class="mm-zoom" data-mm="zoom" data-u="${esc(m.u)}" aria-label="كبّر المشاركة ${numOf(m.l)}">⤢</button>
  <div class="mm-places">${Array.from({length:k},(_,i)=>`<button type="button" data-mm="place" data-l="${m.l}" data-r="${i}" aria-pressed="${R[i]===m.l}" aria-label="${PLN[i]}"${R[i]&&R[i]!==m.l?' class="tk"':""}>${i<3?`<img src="img/mm_m${i+1}.webp" alt="" draggable="false">`:`<b>${n(4)}</b>`}</button>`).join("")}</div></figure>`}).join("")}</div>
 <div class="mm-row"><button type="button" class="mm-gold xl" data-mm="ask"${done?"":" disabled"}>🏆 اعتماد الترتيب وإعلان النتائج</button>${R.some(Boolean)?`<button type="button" class="mm-ghost" data-mm="ctl" data-c="clear">↺ صفّر</button>`:""}</div>`}

/* ---- النقاط التراكمية / نهاية المباراة ---- */
function boardBody(v,api){const B=v.board||[];const champ=v.final&&B[0];const arr=!v.final&&B.some(b=>b.mv);
 return`${logo(v)}${v.final?`<div class="mm-champ"><div class="mm-crown">👑</div><h2>بطل المباراة</h2><b>${esc(champ?champ.nm:"")}</b><span dir="ltr">${M$(champ?champ.p:0)}</span></div>`:`<h2 class="mm-bt">${laurel}<span>${v.rd>1?"الترتيب":"الأرباح"} بعد الجولة <i class="d">${n(v.rd)}</i></span>${laurel}</h2>`}
 <ol class="mm-board ${arr?"ar":"r1"}">${B.map((b,i)=>`<li style="--i:${i}" class="${i===0?"top ":""}${b.me?"me":""}">${medImg(i,"pos")}<b class="nm">${esc(b.nm)}</b>${arr?`<span class="mv">${b.mv>0?'<span class="mm-up" aria-label="تقدّم">▲</span>':b.mv<0?'<span class="mm-dn" aria-label="تراجع">▼</span>':""}</span>`:""}${v.final?"":`<em dir="ltr">${b.d||arr?"+"+M$(b.d):M$(0)}</em>`}<span class="p" dir="ltr">${M$(b.p)}</span></li>`).join("")}</ol>
 ${v.host&&!api.disp&&!v.final?`<div class="mm-row"><button type="button" class="mm-gold xl" data-mm="ctl" data-c="next">${v.rd>=v.R?"🏁 بطل المباراة":"الجولة التالية ⏭"}</button></div>`:""}${v.final?`<p class="mm-msg">المكافآت انضافت لحساباتكم البنكية ✓</p>`:""}`}

/* ---------------------------------------------------------------- بعد البناء + التحديث الحي */
function after(el,v,api,st){
 if(v.ph==="sub"&&st.ovrd!==v.rd){st.ovrd=v.rd;st.ov=[]}
 if(v.ph==="sub"&&api.now()<v.at)sfx(api,"open");
 if(v.ph==="sub"&&v.part&&v.can&&v.vid){if(st.vrd!==v.rd){st.vrd=v.rd;if(st.vpick&&st.vpick.obj)URL.revokeObjectURL(st.vpick.obj);st.vpick=null}vRestore(el,st);return}
 if(v.ph==="sub"&&v.part&&v.can){const p=st.pick||(st.pick={});if(!p.u&&!p.file){const L=loadPick(st);if(L){setPick(el,st,L);return}}restorePick(el,st)}
 
 if(v.ph==="show")sfx(api,"stage");
 if(v.ph==="board"&&!v.final)sfx(api,"coin");
 if(v.final){sfx(api,"win");burstAt(el.querySelector(".mm-champ"),60)}}
function live(el,v,api,st){clearInterval(st.ti);
 const tick=()=>{if(!el.isConnected){clearInterval(st.ti);return}const now=api.now();
  if(v.ph==="sub"){
   if(now<v.at){const c=el.querySelector(".mm-cdn");if(c){const s=Math.ceil((v.at-now-600)/1000);const t=s>=1?String(s):"ميمها!";if(c.textContent!==t){c.textContent=t;c.classList.remove("pop");void c.offsetWidth;c.classList.add("pop");sfx(api,s>=1?"tick":"start")}}return}
   /* خلص العد التنازلي: نبني شاشة الاختيار فوراً بدون انتظار تحديث من الهوست */
   if(st.key!==keyOf(v,api)){render0(el);return}
   if(!v.until){/* وقت مفتوح: بدل العداد نعرض كم وصل */const tx=`${n(v.got||0)} من ${n(v.np)}`;el.querySelectorAll(".mm-tm b,.mm-tp b").forEach(b=>{if(b.textContent!==tx)b.textContent=tx});el.querySelectorAll(".mm-tm small").forEach(x=>x.textContent="∞ وقت مفتوح");el.querySelectorAll(".mm-tm,.mm-tp").forEach(x=>x.classList.add("inf"));const gg=el.querySelector(".mm-got");if(gg)gg.textContent=n(v.got||0);return}
   /* r94: الوقت موقوف من الهوست: العداد يثبت عند الكل */
   el.querySelectorAll(".mm-tm,.mm-tp").forEach(x=>x.classList.toggle("paused",!!v.pz));
   const left=v.pz?v.pz:Math.max(0,v.until-now),s=Math.ceil(left/1000);const tm=el.querySelector(".mm-tm");
   if(tm){tm.querySelector("b").textContent=s;tm.querySelector(".fg").style.strokeDashoffset=String(100-left/(v.T*1000)*100);tm.classList.toggle("hot",s<=10)}
   const tp=el.querySelector(".mm-tp");if(tp){tp.querySelector("b").textContent=AR(s);tp.classList.toggle("hot",s<=10)}
   if(tm){const sm=tm.querySelector("small");if(sm)sm.textContent=v.pz?"⏸ موقوف":"ثانية"}
   if(!v.pz&&(tm||tp)&&s<=10&&s>0&&st.lastS!==s){st.lastS=s;sfx(api,"tick")}
   const g=el.querySelector(".mm-got");if(g)g.textContent=n(v.got||0);
   el.querySelectorAll(".mm-q").forEach(q=>q.classList.toggle("on",(v.lit||[]).includes(+q.dataset.i)))}
  if(v.ph==="show"){el.querySelectorAll(".mm-grid.show .mm-m").forEach((f,i)=>{const on=now>=v.showAt+i*SHOW;if(on&&!f.classList.contains("in")){f.classList.add("in");sfx(api,"open")}});
   const all=now>=v.showAt+v.list.length*SHOW;const gr=el.querySelector(".mm-grid.show");if(gr)gr.classList.toggle("all",all)}
  if(v.ph==="vote"){const tm=el.querySelector(".mm-tm");if(tm){const T=Math.max(1,v.vT||(v.vu-v.vs)||30000);const left=Math.max(0,(v.vu||now)-now),s=Math.ceil(left/1000);tm.querySelector("b").textContent=s;tm.querySelector(".fg").style.strokeDashoffset=String(100-left/T*100);tm.classList.toggle("hot",s<=10)}}
  if(v.ph==="rev")revTick(el,v,api,st)};
 tick();st.ti=setInterval(tick,v.ph==="rev"?90:200)}
function render0(el){/* إعادة بناء فورية بعد العد التنازلي */const st=el._st;if(!st||!st.v)return;const v=st.v,api=st.api;st.key=keyOf(v,api);el.innerHTML=`<div class="mm mm-${v.ph}${isTeal(v)?" mm-teal":""}">${deco(v)}${body(v,api,st)}</div>`;after(el,v,api,st);live(el,v,api,st)}

/* ---- حفل الإعلان (نفس التوقيت على كل الأجهزة من revAt) ---- */
function revTick(el,v,api,st){const R=el.querySelector(".mm-rev");if(!R)return;const t=api.now()-v.revAt;const k=v.res.length;
 let step=-1,acc=DRUM;if(t>=DRUM){step=0;for(let i=0;i<k;i++){if(t<acc+STEP[i]){step=i;break}acc+=STEP[i];step=i+1}}
 const sk=t<0?"pre":step<0?"drum":step<k?"p"+step:"pod";
 if(st.rs!==sk){st.rs=sk;
  if(sk==="pre"||sk==="drum"){R.innerHTML=`${sitCard(v.sit,"sm")}<h2 class="mm-drum">والـفـائـز هـو... 🥁</h2>${grid(v.res.slice().sort((a,b)=>a.l.localeCompare(b.l)),"drum")}`}
  else if(sk==="pod"){const by=r=>v.res.find(x=>x.r===r);const P=[1,0,2].map(by).filter(Boolean);const four=by(3);
   R.innerHTML=`<h2 class="mm-nom">🏆 منصة التتويج</h2><div class="mm-pod">${P.map(x=>`<div class="mm-pd p${x.r}"><div class="mm-m in ${FRAME[x.r]}"><div class="mm-fr">${imgTag(x.u)}</div></div><b>${esc(x.nm)}</b><span dir="ltr">+${M$(x.pts)}</span><div class="mm-step">${medImg(x.r)}</div></div>`).join("")}</div>${four?`<div class="mm-four"><div class="mm-m in fun"><div class="mm-fr">${imgTag(four.u)}</div></div><b>😂 ${esc(four.nm)}</b><span dir="ltr">+${M$(0)}</span></div>`:""}${missHTML(v)}`;
   sfx(api,"win");burstAt(R.querySelector(".p0"),50)}
  else{/* الإعلان يبدأ من المركز الأول وينزل */const r=step,x=v.res.find(y=>y.r===r);const prev=v.res.filter(y=>y.r<r).sort((a,b)=>a.r-b.r);
   R.innerHTML=`<div class="mm-rail">${prev.map(p=>`<div class="mm-m in sm ${FRAME[p.r]}"><span class="mm-medal">${medImg(p.r)}</span><div class="mm-fr">${imgTag(p.u)}</div><small>${esc(p.nm)}</small></div>`).join("")}</div>
    <div class="mm-win r${r}"><h2>${r<3?medImg(r,"h"):""} ${PLN[r]}</h2>${r===0?'<div class="mm-crown">👑</div>':""}<div class="mm-m in hero ${FRAME[r]}"><div class="mm-fr">${imgTag(x.u,"",{snd:1})}</div></div><b class="mm-nm">${esc(x.nm)}</b>${x.lk!=null?`<span class="mm-lks">✅ ${n(x.lk)} صح · ❌ ${n(x.dl)} خطأ</span>`:""}<span class="mm-pts" dir="ltr">+<b>${M$(0)}</b></span>${r===3?`<p class="mm-quip">${esc(v.quip)}</p>`:""}</div>`;
   sfx(api,r===0?"win":r===3?"lose":"coin");if(r<3)burstAt(R.querySelector(".mm-win .hero"),r===0?70:36);
   const ptsEl=R.querySelector(".mm-pts b");const t0=performance.now();const go=()=>{if(!ptsEl.isConnected)return;const f=Math.min(1,(performance.now()-t0-900)/900);ptsEl.textContent=M$(Math.max(0,x.pts*Math.max(0,f)));if(f<1)requestAnimationFrame(go)};requestAnimationFrame(go)}}
 if(sk==="drum"){/* الإضاءة تتنقل بين الميمز بدون كشف */const fs=R.querySelectorAll(".mm-m");if(fs.length){const i=Math.floor(t/260)%fs.length;const j=(i*7+Math.floor(t/520))%fs.length;fs.forEach((f,q)=>f.classList.toggle("spot",q===j));if(st.lt!==j){st.lt=j;sfx(api,"tick")}}}}
function missHTML(v){return v.missing&&v.missing.length?`<p class="mm-miss">ما شارك بهالجولة: ${v.missing.map(m=>esc(m.nm)).join("، ")} (صفر)</p>`:""}
function burstAt(node,c){try{if(!node||!window.TFH_FX)return;const r=node.getBoundingClientRect();TFH_FX.burst(r.left+r.width/2,r.top+r.height/3,c)}catch(_){}}

/* ---------------------------------------------------------------- اختيار الميم */
function pkKey(st){const v=st.v||{};return"tfh-meme-pick|"+(v.rd||0)+"|"+(v.sit||"").length}
function setPick(el,st,src){const bp=el.querySelector(".mm-bp");if(bp&&(src.u||src.file))bp.hidden=true;const p=st.pick;if(p.obj){URL.revokeObjectURL(p.obj);p.obj=""}
 p.u=src.u||"";p.file=src.file||null;p.sent="";if(p.file){p.obj=URL.createObjectURL(p.file);
  if(p.file.type==="image/gif"&&p.file.size>ROOM_GIF&&!canUpload()){const er=el.querySelector(".mm-err");setTimeout(()=>{if(er)er.textContent="الـGIF كبير على الإرسال داخل الغرفة: بينرسل صورة ثابتة. للـGIF المتحرك الكبير استخدم «إضافة من رابط»."},50)}}
 /* نحفظ الاختيار عشان ما يضيع لو تحدثت الصفحة أو انقطع الاتصال شوي */
 try{const k=pkKey(st);if(p.u)sessionStorage.setItem(k,JSON.stringify({u:p.u}));else if(p.file&&p.file.size<1.5e6){const r=new FileReader();r.onload=()=>{try{sessionStorage.setItem(k,JSON.stringify({d:r.result,n:p.file.name,t:p.file.type}))}catch(_){}};r.readAsDataURL(p.file)}else sessionStorage.removeItem(k)}catch(_){}
 restorePick(el,st)}
function loadPick(st){try{const j=JSON.parse(sessionStorage.getItem(pkKey(st))||"null");if(!j)return null;if(j.u)return{u:j.u};if(j.d){const b=atob(j.d.split(",")[1]),u8=new Uint8Array(b.length);for(let i=0;i<b.length;i++)u8[i]=b.charCodeAt(i);return{file:new File([u8],j.n||"meme",{type:j.t||"image/png"})}}}catch(_){}return null}
function restorePick(el,st){const p=st.pick||{};const fr=el.querySelector(".mm-prev .mm-tfr");if(!fr)return;const show=p.obj||p.u;const lock=el.querySelector(".mm-lock"),err=el.querySelector(".mm-err");
 el.querySelector(".mm-pact").hidden=!show;if(err)err.textContent="";
 {const op=el.querySelector(".mm-ovp");if(op&&!show)op.hidden=true}
 if(!show){fr.innerHTML='<div class="mm-ph"><span>🖼️</span><b>اختر ميم: ارفعه من جهازك، أو الصق رابطه، أو اسحبه هنا</b></div>';fr.classList.remove("has","sel");lock.disabled=true;return}
 fr.innerHTML=`<img alt="معاينة الميم" referrerpolicy="no-referrer" draggable="false"><span class="mm-tick" aria-label="الميم المختار">✓</span>`;const im=fr.firstChild;lock.disabled=true;fr.classList.add("has");fr.classList.remove("sel");
 el.querySelectorAll(".mm-hit").forEach(x=>x.classList.toggle("sel",!!p.u&&x.dataset.u===p.u));
 im.onload=()=>{lock.disabled=false;fr.classList.add("sel");const ar=im.naturalWidth/im.naturalHeight||1.333;
  fr.innerHTML=`<div class="mm-vbox"><div class="mm-vc mm-ic mm-oed" style="--ar:${ar.toFixed(4)}" data-w="1" data-h="1"><img class="mm-ovimg" src="${esc(show)}" alt="معاينة الميم" referrerpolicy="no-referrer" draggable="false">${ovLayer(st.ov||[],1)}</div></div><span class="mm-tick" aria-label="الميم المختار">✓</span>`;ovBind(el,st);ovPanel(el,st)};im.onerror=()=>{fr.innerHTML='<div class="mm-ph bad"><span>⚠️</span><b>ما قدرنا نعرض هذي الصورة</b></div>';if(err)err.textContent="الرابط مو لصورة مباشرة. افتح الصورة وانسخ «رابط الصورة» نفسه.";lock.disabled=true};
 im.src=show}
/* تحويل روابط الصفحات المعروفة لروابط الصورة نفسها */
const normUrl=async(u,el)=>{try{return await normUrl0(u)}catch(x){const e=(el||document).querySelector(".mm-err");if(e)e.textContent=x.message;return""}};
async function normUrl0(u){u=String(u||"").trim();if(!/^https?:\/\//i.test(u))return"";u=u.replace(/^http:/i,"https:");
 let m=u.match(/giphy\.com\/(?:gifs|stickers)\/(?:[^/?#]*-)?([A-Za-z0-9]{6,})(?:[/?#]|$)/);if(m)return`https://media.giphy.com/media/${m[1]}/giphy.gif`;
 m=u.match(/media\d*\.giphy\.com\/media\/(?:v1\.[^/]+\/)?([A-Za-z0-9]{6,})\//);if(m)return`https://media.giphy.com/media/${m[1]}/giphy.gif`;
 m=u.match(/tenor\.com\/(?:[a-z-]+\/)?view\/[^?#]*-(\d{6,})/);if(m&&CFG().tenorKey){try{const r=await fetch(`https://tenor.googleapis.com/v2/posts?ids=${m[1]}&key=${encodeURIComponent(CFG().tenorKey)}&client_key=tafahamni&media_filter=gif`);const j=await r.json();const g=j.results&&j.results[0]&&j.results[0].media_formats&&j.results[0].media_formats.gif;if(g&&g.url)return g.url}catch(_){}}
 if(m&&!CFG().tenorKey)throw new Error("رابط صفحة Tenor: افتح الـGIF، اضغط عليه مطولًا واختر «نسخ رابط الصورة» ثم الصقه هنا");
 m=u.match(/imgflip\.com\/(?:i|gif)\/([A-Za-z0-9]{4,})/);if(m&&!/i\.imgflip\.com/.test(u))return`https://i.imgflip.com/${m[1]}.${/\/gif\//.test(u)?"gif":"jpg"}`;
 if(!okUrl(u))throw new Error("الرابط غير صالح أو يشير لعنوان داخلي");return u}
/* رفع صورة من الجهاز: الصور الثابتة ترجع ترسم (تنمسح البيانات الوصفية)، والـGIF يبقى متحرك، والاسم عشوائي */
async function prepFile(file,room){if(!file||!/^image\//.test(file.type)&&!/\.(heic|heif)$/i.test(file.name||""))throw new Error("الملف مو صورة (المدعوم: PNG وJPG وWebP وGIF وHEIC)");
 if(file.size>10*1024*1024)throw new Error("الصورة أكبر من 10 ميجا");
 if(file.type==="image/gif"&&(!room||file.size<=ROOM_GIF))return{blob:file,ext:"gif",type:"image/gif"};
 const heic=/heic|heif/i.test(file.type)||/\.(heic|heif)$/i.test(file.name||"");
 const url=URL.createObjectURL(file);try{const im=await new Promise((res,rej)=>{const i=new Image();i.onload=()=>res(i);i.onerror=()=>rej(new Error(heic?"صور HEIC ما تنفتح بهالمتصفح: صوّرها لقطة شاشة أو حوّلها JPG":"ما قدرنا نقرأ الصورة (جرّب JPG أو PNG)"));i.src=url});
  if(room){/* داخل الغرفة: نصغّرها بنفس نسبة الطول للعرض (بدون تشويه) لين تصير خفيفة */let m=720,q=.8;for(let k=0;k<7;k++){const s=Math.min(1,m/Math.max(im.naturalWidth,im.naturalHeight));const c=document.createElement("canvas");c.width=Math.max(1,Math.round(im.naturalWidth*s));c.height=Math.max(1,Math.round(im.naturalHeight*s));c.getContext("2d").drawImage(im,0,0,c.width,c.height);
    let b=await new Promise(r=>c.toBlob(r,"image/webp",q));if(!b||b.type!=="image/webp")b=await new Promise(r=>c.toBlob(r,"image/jpeg",q));if(b.size<=ROOM_IMG||k===6)return{blob:b,ext:b.type==="image/webp"?"webp":"jpg",type:b.type,still:file.type==="image/gif"};q=Math.max(.45,q-.1);m=Math.round(m*.85)}}
  const m=1280,s=Math.min(1,m/Math.max(im.naturalWidth,im.naturalHeight));const c=document.createElement("canvas");c.width=Math.max(1,Math.round(im.naturalWidth*s));c.height=Math.max(1,Math.round(im.naturalHeight*s));c.getContext("2d").drawImage(im,0,0,c.width,c.height);
  const webp=await new Promise(r=>c.toBlob(r,"image/webp",.86));if(webp&&webp.type==="image/webp")return{blob:webp,ext:"webp",type:"image/webp"};
  const jpg=await new Promise(r=>c.toBlob(r,"image/jpeg",.86));return{blob:jpg,ext:"jpg",type:"image/jpeg"}}finally{URL.revokeObjectURL(url)}}
async function upload(file,onP){const c=CFG();if(!canUpload())throw new Error("الرفع غير متاح");const f=await prepFile(file);
 const d=new Date(),day=`${d.getUTCFullYear()}-${String(d.getUTCMonth()+1).padStart(2,"0")}-${String(d.getUTCDate()).padStart(2,"0")}`;
 const name=`${day}/${crypto.getRandomValues(new Uint32Array(4)).join("").slice(0,24)}.${f.ext}`;const base=c.url.replace(/\/+$/,"");
 const h={"Content-Type":f.type,"x-upsert":"false","apikey":c.key,"cache-control":"3600"};if(/^eyJ/.test(c.key))h.Authorization="Bearer "+c.key;
 await new Promise((res,rej)=>{const x=new XMLHttpRequest();x.open("POST",`${base}/storage/v1/object/memes/${name}`);for(const k in h)x.setRequestHeader(k,h[k]);x.upload.onprogress=e=>{if(e.lengthComputable&&onP)onP(e.loaded/e.total)};x.onload=()=>x.status>=200&&x.status<300?res():rej(new Error("فشل رفع الصورة، جرّب مرة ثانية"));x.onerror=()=>rej(new Error("فشل رفع الصورة، تأكد من الإنترنت"));x.send(f.blob)});
 return`${base}/storage/v1/object/public/memes/${name}`}
/* الرفع داخل الغرفة (بدون أي خدمة خارجية): GIF لحد 450 كيلو يبقى متحرك، والأكبر ينرسل صورة ثابتة */
const ROOM_GIF=1350*1024,ROOM_IMG=110*1024;
async function roomUpload(file,onP){if(!N.blobUpload)throw new Error("الرفع غير متاح");const f=await prepFile(file,true);const u8=new Uint8Array(await f.blob.arrayBuffer());
 const h=await N.blobUpload(u8,f.type,onP);return"tfhb:"+h}
async function doSearch(el,st,q){const box=el.querySelector(".mm-res");const s=inSearch();if(!box||!s)return;box.innerHTML='<p class="muted">يدوّر…</p>';
 try{let items=[];if(s==="t"){const r=await fetch(`https://tenor.googleapis.com/v2/search?q=${encodeURIComponent(q)}&key=${encodeURIComponent(CFG().tenorKey)}&client_key=tafahamni&limit=24&media_filter=gif,tinygif&contentfilter=medium&locale=ar_SA`);const j=await r.json();items=(j.results||[]).map(x=>({th:x.media_formats.tinygif&&x.media_formats.tinygif.url,u:x.media_formats.gif&&x.media_formats.gif.url})).filter(x=>x.th&&x.u)}
  else{const r=await fetch(`https://api.giphy.com/v1/gifs/search?api_key=${encodeURIComponent(CFG().giphyKey)}&q=${encodeURIComponent(q)}&limit=24&rating=pg-13&lang=ar`);const j=await r.json();items=(j.data||[]).map(x=>({th:x.images.fixed_width_small&&x.images.fixed_width_small.url,u:x.images.downsized&&x.images.downsized.url||x.images.original.url})).filter(x=>x.th&&x.u)}
  box.innerHTML=items.length?items.map(x=>`<button type="button" class="mm-hit" data-mm="hit" data-u="${esc(x.u)}"><img src="${esc(x.th)}" alt="" loading="lazy" referrerpolicy="no-referrer"></button>`).join(""):'<p class="muted">ما لقينا شي، جرّب كلمة ثانية</p>'}
 catch(_){box.innerHTML='<p class="muted">البحث ما اشتغل، جرّب المواقع فوق</p>'}}
/* ---------------------------------------------------------------- r145: جولات المقاطع */
/* تشغيل المقاطع: كل مقطع يتكرر بين بدايته ونهايته، والإطار ياخذ نسبة الجزء المقصوص */
(function(){if(window._mmVidH)return;window._mmVidH=1;
 const isV=t=>t&&t.tagName==="VIDEO"&&t.dataset&&t.dataset.s!=null;
 document.addEventListener("timeupdate",e=>{const v=e.target;if(!isV(v))return;const s=+v.dataset.s||0,en=+v.dataset.e||0;if((en&&v.currentTime>=en-.05)||v.currentTime<s-.4){try{v.currentTime=s}catch(_){}}},true);
 document.addEventListener("loadedmetadata",e=>{const v=e.target;if(!isV(v))return;const s=+v.dataset.s||0;if(s>0){try{v.currentTime=s}catch(_){}}
  const vc=v.closest(".mm-vc");if(vc&&v.videoWidth&&v.videoHeight)vc.style.setProperty("--ar",String((v.videoWidth*(+vc.dataset.w||1))/(v.videoHeight*(+vc.dataset.h||1))));
  if(v.dataset.snd&&snd()&&vSndOn())vUnmute(v);else{const p=v.play();p&&p.catch(()=>{})}},true);
 document.addEventListener("volumechange",e=>{const v=e.target;if(!isV(v))return;const b=v.parentNode&&v.parentNode.querySelector(".mm-vsnd");if(b){b.textContent=v.muted?"🔇 الصوت مكتوم":"🔊 الصوت شغال";b.classList.toggle("off",v.muted)}},true)})();
document.addEventListener("load",e=>{const i=e.target;if(!(i&&i.tagName==="IMG"&&i.classList.contains("mm-ovimg")&&i.naturalWidth))return;const c=i.closest(".mm-vc");if(c)c.style.setProperty("--ar",String(i.naturalWidth/i.naturalHeight))},true);
/* r149: صوت المقاطع اختياري: زر 🔊/🔇 على كل مقطع، والاختيار ينحفظ لكل المقاطع الجاية */
const vSndOn=()=>{try{return localStorage.getItem("tfh-meme-vsnd")!=="0"}catch(_){return true}};
const vSndSet=on=>{try{localStorage.setItem("tfh-meme-vsnd",on?"1":"0")}catch(_){}};
function vUnmute(v){document.querySelectorAll("video[data-s]").forEach(o=>{if(o!==v)o.muted=true});v.muted=false;const p=v.play();if(p)p.catch(()=>{v.muted=true;const q=v.play();q&&q.catch(()=>{})})}
const SHAPES=[["full","🎞️ كامل",0],["sq","⬛ مربع",1],["tall","📱 طولي",9/16],["wide","🖥️ عرضي",16/9],["p45","🖼️ 4:5",4/5],["free","✋ حر",0]];
const vpAr=vp=>(vp.W*vp.box.w)/(vp.H*vp.box.h);
const fmtS=x=>(Math.round(x*10)/10).toFixed(1);
function vPickBody(v,api,st){
 return`${tealHd(v,true)}${plist(v)}
 <div class="mm-pick mm-vpick">
  <section class="mm-pan mm-find" aria-label="اختر مقطع">
   <h3 class="mm-th">🎬 اختر مقطع يعبّر عن ردة فعلك</h3>
   <button type="button" class="mm-nb wide mm-galb mm-vbig" data-mm="vgal">🎞️ مكتبة المقاطع الجاهزة <small>(${n(VIDS.length)} مقطع)</small></button>
   <label class="mm-nb wide mm-vbig mm-vup">📱 رفع مقطع من جوالك (الاستوديو)<input type="file" class="mm-vfile" accept="video/*" hidden></label>
   <ol class="mm-vsteps"><li>اختر المقطع من المكتبة أو من جوالك</li><li>اختر شكل الإطار واسحبه على الجزء اللي تبيه</li><li>حدد الجزء (${n(VMAX)} ثانية أو أقل) وأكّد</li></ol>
  </section>
  <section class="mm-pan mm-prev mm-ved" aria-label="تعديل المقطع">
   <h3 class="mm-th">مقطعك</h3>
   <div class="mm-vstage"></div>
   <div class="mm-vtools" hidden>
    <div class="mm-vsh"><b>شكل الإطار</b><div class="mm-seg">${SHAPES.map(([k,t])=>`<button type="button" data-mm="vshape" data-k="${k}" aria-pressed="false">${t}</button>`).join("")}</div></div>
    <div class="mm-vtr"></div>
   </div>
   <div class="mm-ovp" hidden></div>
   <div class="mm-b2 mm-pact" hidden><button type="button" class="mm-nb" data-mm="vprev">👁 معاينة النتيجة</button><button type="button" class="mm-nb" data-mm="vdel">حذف المقطع</button></div>
   <div class="mm-prog" hidden><i></i><span></span></div>
   <p class="mm-err" role="alert"></p>
  </section>
 </div>
 <button type="button" class="mm-gold xl mm-lock" data-mm="vlock" disabled>✓ تأكيد المقطع</button>`}
function vShape(vp,k){vp.shape=k;const sh=SHAPES.find(x=>x[0]===k);if(k==="full"){vp.box={x:0,y:0,w:1,h:1};return}if(!sh||!sh[2])return;
 const rn=sh[2]*vp.H/vp.W;let w,h;if(rn<=1){h=1;w=rn}else{w=1;h=1/rn}const cx=vp.box?vp.box.x+vp.box.w/2:.5,cy=vp.box?vp.box.y+vp.box.h/2:.5;
 vp.box={w,h,x:Math.min(1-w,Math.max(0,cx-w/2)),y:Math.min(1-h,Math.max(0,cy-h/2))}}
function vRestore(el,st){const vp=st.vpick;const sg=el.querySelector(".mm-vstage");if(!sg)return;const tools=el.querySelector(".mm-vtools"),pact=el.querySelector(".mm-pact"),lock=el.querySelector(".mm-lock"),err=el.querySelector(".mm-err");if(err)err.textContent="";
 const pk=el.querySelector(".mm-vpick");if(pk)pk.classList.toggle("empty",!vp);
 {const op=el.querySelector(".mm-ovp");if(op&&!vp)op.hidden=true}
 if(!vp){sg.innerHTML='<div class="mm-ph"><span>🎬</span><b>اختر مقطع من المكتبة أو من جوالك</b></div>';tools.hidden=true;pact.hidden=true;lock.disabled=true;return}
 sg.innerHTML=`<div class="mm-vwrap" style="--ar:${(vp.W/vp.H).toFixed(4)}"><video src="${esc(vp.url)}" data-s="${vp.s}" data-e="${vp.s+vp.len}" muted playsinline autoplay loop preload="auto" disablepictureinpicture></video><div class="mm-crop">${ovLayer(st.ov||[],1)}<i data-c="nw"></i><i data-c="ne"></i><i data-c="sw"></i><i data-c="se"></i></div><button type="button" class="mm-vsnd off" data-mm="vsnd" aria-label="تشغيل أو كتم الصوت">🔇 الصوت مكتوم</button></div>`;
 tools.hidden=false;pact.hidden=false;lock.disabled=false;{const sv=sg.querySelector("video");if(sv&&snd())sv.dataset.snd="1"}
 el.querySelectorAll('[data-mm="vshape"]').forEach(b=>b.setAttribute("aria-pressed",String(b.dataset.k===vp.shape)));
 const mx=Math.min(VMAX,vp.dur);
 el.querySelector(".mm-vtr").innerHTML=`${vp.dur>VMAX+.05?`<p class="mm-vnote">المقطع ${n(Math.round(vp.dur))} ثانية: اختر بدايته ونهايته (${n(VMAX)} ثانية أو أقل)</p>`:`<p class="mm-vnote">حرّك البداية والنهاية لو تبي جزء منه</p>`}
  <label><b>⏮ بداية المقطع</b><input type="range" dir="ltr" data-k="s" min="0" max="${Math.max(0,vp.dur-.5).toFixed(1)}" step="0.1" value="${vp.s}"></label>
  <label><b>⏭ نهاية المقطع</b><input type="range" dir="ltr" data-k="e" min="0.5" max="${vp.dur.toFixed(1)}" step="0.1" value="${(vp.s+vp.len).toFixed(1)}"></label>
  <p class="mm-vlab" dir="ltr"></p>`;
 vLab(el,vp);vBox(el,vp);vDrag(el,st);ovBind(el,st);ovPanel(el,st)}
function vLab(el,vp){const l=el.querySelector(".mm-vlab");if(l)l.textContent=`${fmtS(vp.s)}s → ${fmtS(vp.s+vp.len)}s  ·  ⏱ ${fmtS(vp.len)}s / ${VMAX}s`}
function vBox(el,vp){const c=el.querySelector(".mm-crop");if(!c)return;const b=vp.box;c.style.left=b.x*100+"%";c.style.top=b.y*100+"%";c.style.width=b.w*100+"%";c.style.height=b.h*100+"%";c.classList.toggle("full",vp.shape==="full")}
function vTrim(el,st,inp){const vp=st.vpick;if(!vp)return;const val=+inp.value;let a=vp.s,b=vp.s+vp.len;
 if(inp.dataset.k==="s"){a=Math.max(0,Math.min(val,vp.dur-.5));if(b<a+.5)b=a+.5;if(b-a>VMAX)b=a+VMAX}
 else{b=Math.max(.5,Math.min(val,vp.dur));if(a>b-.5)a=b-.5;if(b-a>VMAX)a=b-VMAX}
 a=Math.max(0,a);vp.s=Math.round(a*10)/10;vp.len=Math.round((Math.min(vp.dur,b)-vp.s)*10)/10;vp.sent="";
 const si=el.querySelector('.mm-vtr input[data-k="s"]'),ei=el.querySelector('.mm-vtr input[data-k="e"]');if(si&&inp!==si)si.value=vp.s;if(ei&&inp!==ei)ei.value=vp.s+vp.len;
 const v=el.querySelector(".mm-vwrap video");if(v){v.dataset.s=vp.s;v.dataset.e=vp.s+vp.len;try{v.currentTime=inp.dataset.k==="s"?vp.s:Math.max(vp.s,vp.s+vp.len-1.5)}catch(_){}}vLab(el,vp)}
/* سحب الإطار وتكبيره بالزوايا (يحافظ على الشكل المختار) */
function vDrag(el,st){const w=el.querySelector(".mm-vwrap");if(!w)return;
 w.addEventListener("pointerdown",e=>{const vp=st.vpick;if(!vp)return;if(e.target.closest(".mm-ov"))return;const c=e.target.closest(".mm-crop,.mm-crop i");if(!c)return;e.preventDefault();
  if(vp.shape==="full"){vp.shape="free";el.querySelectorAll('[data-mm="vshape"]').forEach(b=>b.setAttribute("aria-pressed",String(b.dataset.k==="free")));}
  const R=w.getBoundingClientRect(),b0=Object.assign({},vp.box),cn=e.target.dataset&&e.target.dataset.c,p0=[(e.clientX-R.left)/R.width,(e.clientY-R.top)/R.height];
  const sh=SHAPES.find(x=>x[0]===vp.shape),rn=sh&&sh[2]?sh[2]*vp.H/vp.W:0,MIN=.1;
  try{w.setPointerCapture(e.pointerId)}catch(_){}
  const mv=ev=>{const px=Math.min(1,Math.max(0,(ev.clientX-R.left)/R.width)),py=Math.min(1,Math.max(0,(ev.clientY-R.top)/R.height));const b=vp.box;
   if(!cn){b.x=Math.min(1-b.w,Math.max(0,b0.x+px-p0[0]));b.y=Math.min(1-b.h,Math.max(0,b0.y+py-p0[1]))}
   else{const sx=cn[1]==="e"?1:-1,sy=cn[0]==="s"?1:-1;const ax=sx>0?b0.x:b0.x+b0.w,ay=sy>0?b0.y:b0.y+b0.h;const mW=sx>0?1-ax:ax,mH=sy>0?1-ay:ay;let nw,nh;
    if(rn){nw=Math.max(sx*(px-ax),sy*(py-ay)*rn);nw=Math.min(nw,mW,mH*rn);nw=Math.max(nw,Math.min(MIN,mW,mH*rn));nh=nw/rn}
    else{nw=Math.min(mW,Math.max(MIN,sx*(px-ax)));nh=Math.min(mH,Math.max(MIN,sy*(py-ay)))}
    b.w=nw;b.h=nh;b.x=sx>0?ax:ax-nw;b.y=sy>0?ay:ay-nh}
   vp.sent="";vBox(el,vp)};
  const up=()=>{w.removeEventListener("pointermove",mv);w.removeEventListener("pointerup",up);w.removeEventListener("pointercancel",up)};
  w.addEventListener("pointermove",mv);w.addEventListener("pointerup",up);w.addEventListener("pointercancel",up)})}
function vNew(st,o){const old=st.vpick;if(old&&old.obj&&old.obj!==o.obj)URL.revokeObjectURL(old.obj);
 const vp=Object.assign({s:0,shape:"full",box:{x:0,y:0,w:1,h:1},sent:""},o);vp.len=Math.min(VMAX,vp.dur);st.vpick=vp;return vp}
function vSetLib(el,st,i){const m=VIDS[i-1];if(!m)return;vNew(st,{kind:"lib",lib:i,url:libVidU(i),W:m[0],H:m[1],dur:m[2]});vRestore(el,st);const pv=el.querySelector(".mm-ved");pv&&pv.scrollIntoView({behavior:"smooth",block:"start"})}
async function vSetFile(el,st,f){const err=el.querySelector(".mm-err");if(err)err.textContent="";
 if(!/^video\//.test(f.type)&&!/\.(mp4|mov|m4v|webm|3gp)$/i.test(f.name||"")){if(err)err.textContent="الملف مو مقطع فيديو";return}
 if(f.size>600*1024*1024){if(err)err.textContent="المقطع كبير جداً (أكثر من 600 ميجا)";return}
 const obj=URL.createObjectURL(f);const v=document.createElement("video");v.muted=true;v.playsInline=true;v.preload="metadata";
 try{await new Promise((res,rej)=>{v.onloadedmetadata=res;v.onerror=()=>rej(new Error("صيغة المقطع ما تشتغل بهالمتصفح: جرّب مقطع ثاني أو من المكتبة"));setTimeout(()=>rej(new Error("ما قدرنا نقرأ المقطع")),15000);v.src=obj});
  let d=v.duration;if(!isFinite(d)||!(d>0)){d=VMAX}if(!v.videoWidth){throw new Error("المقطع ما فيه صورة")}
  vNew(st,{kind:"file",file:f,obj,url:obj,W:v.videoWidth,H:v.videoHeight,dur:Math.round(d*10)/10});vRestore(el,st)}
 catch(x){URL.revokeObjectURL(obj);if(err)err.textContent=x.message}}
function vGallery(el,st,api){if(document.querySelector(".mm-galov"))return;const o=document.createElement("div");o.className="mm-zoomov mm-galov";o.setAttribute("role","dialog");o.setAttribute("aria-label","مكتبة المقاطع");
 const cur=st.vpick&&st.vpick.lib;let h="";for(let i=1;i<=VIDS.length;i++)h+=`<button type="button" class="mm-gi mm-vgi${i===cur?" sel":""}" data-v="${i}" aria-label="مقطع ${i}"><img src="vid/mm/th/${vidId(i)}.webp" alt="" loading="lazy" decoding="async" draggable="false"><em dir="ltr">${n(Math.round(VIDS[i-1][2]))}s</em><span>▶</span></button>`;
 o.innerHTML=`<div class="mm-galc"><div class="mm-galh"><h3>🎞️ مكتبة المقاطع</h3><button type="button" class="mm-ghost mm-galx" aria-label="إغلاق">✕</button></div><p class="mm-galt">اضغط على المقطع وتشوفه، وبعدها حدد الإطار والجزء اللي تبيه.</p><div class="mm-galg">${h}</div></div>`;
 const close=()=>{o.remove();document.removeEventListener("keydown",k_)};const k_=e=>{if(e.key==="Escape")close()};document.addEventListener("keydown",k_);
 o.addEventListener("click",e=>{if(e.target===o||e.target.closest(".mm-galx")){close();return}const b=e.target.closest("[data-v]");if(!b)return;if(!(st.v&&st.v.can)){close();return}sfx(api,"click");close();vSetLib(el,st,+b.dataset.v)});
 document.body.appendChild(o);const s0=o.querySelector(".mm-vgi.sel");s0&&s0.scrollIntoView({block:"center"})}
function vPreview(st){const vp=st.vpick;if(!vp)return;const o=document.createElement("div");o.className="mm-zoomov";o.setAttribute("role","dialog");o.setAttribute("aria-label","معاينة المقطع");
 o.innerHTML=`<p class="mm-galt">كذا بيشوفه الكل 👀</p><div class="mm-fr">${vidHTML(Object.assign({},vp.box,{url:vp.url,s:vp.s,e:vp.s+vp.len,ar:vpAr(vp)}),{snd:1,ov:st.ov})}</div><button type="button" class="mm-ghost">رجوع للتعديل</button>`;
 o.onclick=e=>{if(e.target.closest(".mm-vsnd"))return;o.remove()};document.body.appendChild(o)}
/* مقطع من الجوال: نقصّه عند اللاعب (الإطار + الـ15 ثانية) ونصغّره لين يصير خفيف، وبعدها ينرسل داخل الغرفة */
const REC_MT=["video/mp4;codecs=avc1.42E01E,mp4a.40.2","video/mp4;codecs=avc1","video/mp4","video/webm;codecs=vp8,opus","video/webm;codecs=vp9,opus","video/webm"];
const REC_MAX=1.32e6;
async function recordClip(vp,side,budget,onP){
 const mt=window.MediaRecorder&&REC_MT.find(t=>{try{return MediaRecorder.isTypeSupported(t)}catch(_){return false}});
 if(!mt)throw new Error("متصفحك ما يقدر يجهّز المقاطع: اختر مقطع من المكتبة");
 const v=document.createElement("video");v.playsInline=true;v.preload="auto";v.src=vp.obj;v.setAttribute("style","position:fixed;left:0;top:0;width:2px;height:2px;opacity:0;pointer-events:none");document.body.appendChild(v);
 let AC=null;try{
  await new Promise((r,j)=>{if(v.readyState>=1)return r();v.onloadedmetadata=r;v.onerror=()=>j(new Error("ما قدرنا نقرأ المقطع"))});
  const W=v.videoWidth,H=v.videoHeight,b=vp.box;const sx=b.x*W,sy=b.y*H,cw=b.w*W,ch=b.h*H;const sc=Math.min(1,side/Math.max(cw,ch));
  const c=document.createElement("canvas");c.width=Math.max(2,Math.round(cw*sc/2)*2);c.height=Math.max(2,Math.round(ch*sc/2)*2);const g=c.getContext("2d");
  const stream=c.captureStream(24);
  try{const A=window.AudioContext||window.webkitAudioContext;AC=new A();const sN=AC.createMediaElementSource(v);const dN=AC.createMediaStreamDestination();sN.connect(dN);dN.stream.getAudioTracks().forEach(t=>stream.addTrack(t));await AC.resume()}catch(_){v.muted=true}
  const len=vp.len,vb=Math.max(140000,Math.min(1000000,Math.floor(budget*8/len)-56000));
  const rec=new MediaRecorder(stream,{mimeType:mt,videoBitsPerSecond:vb,audioBitsPerSecond:48000});const parts=[];rec.ondataavailable=e=>{if(e.data&&e.data.size)parts.push(e.data)};
  if(vp.s>0){await new Promise(r=>{v.onseeked=r;v.currentTime=vp.s;setTimeout(r,3000)})}
  g.drawImage(v,sx,sy,cw,ch,0,0,c.width,c.height);
  await v.play();rec.start(500);const t0=v.currentTime;
  await new Promise(res=>{let done=false;const fin=()=>{if(done)return;done=true;res()};const tm=setTimeout(fin,len*1000+9000);
   const step=()=>{if(done)return;g.drawImage(v,sx,sy,cw,ch,0,0,c.width,c.height);const el=v.currentTime-t0;if(onP)onP(Math.min(1,el/len));if(el>=len-.03||v.ended){clearTimeout(tm);fin();return}
    if(v.requestVideoFrameCallback)v.requestVideoFrameCallback(step);else requestAnimationFrame(step)};step()});
  v.pause();await new Promise(r=>{rec.onstop=r;rec.stop()});stream.getTracks().forEach(t=>t.stop());
  return new Blob(parts,{type:mt.split(";")[0]})}
 finally{try{v.remove();v.removeAttribute("src");v.load()}catch(_){}try{AC&&AC.close()}catch(_){}}}
async function vSubmit(el,st,api,b){const vp=st.vpick;if(!vp||b.disabled)return;const err=el.querySelector(".mm-err");if(err)err.textContent="";
 const pg=el.querySelector(".mm-prog");const prog=(f,t)=>{if(!pg)return;pg.hidden=false;pg.querySelector("i").style.width=Math.round(f*100)+"%";pg.querySelector("span").textContent=`${t} ${n(Math.round(f*100))}%`};
 b.disabled=true;
 try{let u="";
  if(vp.kind==="lib")u=mkMv("L"+vp.lib,vp.s,vp.s+vp.len,vp.box);
  else{u=vp.sent;if(!u){if(!N.blobUpload)throw new Error("الرفع غير متاح");b.textContent="🎬 يجهّز المقطع…";
    let bl=await recordClip(vp,480,REC_MAX,f=>prog(f,"🎬 يجهّز المقطع"));
    if(bl.size>REC_MAX){bl=await recordClip(vp,320,REC_MAX*.55,f=>prog(f,"🎬 نصغّر المقطع"))}
    if(bl.size>REC_MAX*1.05)throw new Error("المقطع ثقيل على الإرسال: قصّر الطول أو صغّر الإطار وجرّب مرة ثانية");
    b.textContent="⏫ يرسل المقطع…";const h=await N.blobUpload(new Uint8Array(await bl.arrayBuffer()),bl.type,f=>prog(f,"⏫ يرسل المقطع"));
    u=mkMv("tfhb:"+h,0,Math.min(VMAX,vp.len),{x:0,y:0,w:1,h:1});vp.sent=u}}
  u=withOv(u,st.ov);if(!okUrl(u))throw new Error("المقطع غير صالح");b.textContent="⏳ يرسل…";sfx(api,"lockIn");api.send("lock",{u});
  setTimeout(()=>{if(b.isConnected){b.disabled=false;b.textContent="✓ تأكيد المقطع";if(pg)pg.hidden=true}},8000)}
 catch(x){b.disabled=false;b.textContent="✓ تأكيد المقطع";if(pg)pg.hidden=true;if(err)err.textContent=x.message||"صار خطأ"}}
function vClick(el,st,api,k,b,e){
 if(k==="vsnd"){const v=b.parentNode.querySelector("video");if(v){if(v.muted){vSndSet(1);vUnmute(v)}else{vSndSet(0);v.muted=true}}return true}
 if(k==="vgal"){sfx(api,"click");vGallery(el,st,api);return true}
 if(k==="vshape"){const vp=st.vpick;if(!vp)return true;sfx(api,"click");vShape(vp,b.dataset.k);vp.sent="";el.querySelectorAll('[data-mm="vshape"]').forEach(x=>x.setAttribute("aria-pressed",String(x.dataset.k===vp.shape)));vBox(el,vp);return true}
 if(k==="vprev"){vPreview(st);return true}
 if(k==="vdel"){const vp=st.vpick;if(vp&&vp.obj)URL.revokeObjectURL(vp.obj);st.vpick=null;vRestore(el,st);return true}
 if(k==="vlock"){vSubmit(el,st,api,b);return true}
 if(k==="vote"){const my=(st.v&&st.v.myv)||{};const x=+b.dataset.x;const nx=my[b.dataset.l]===x?0:x;sfx(api,"click");
  /* نحدّث الزر فوراً، والهوست يعتمد */const box=b.parentNode;box.querySelectorAll("button").forEach(q=>q.setAttribute("aria-pressed",String(nx!==0&&+q.dataset.x===nx)));api.send("vote",{l:b.dataset.l,x:nx});return true}
 return false}

/* ---- r148: محرر الإضافات (نص · مربع أبيض · فقاعة حوار) للصورة والمقطع ---- */
const OVDEF={t:{x:.08,y:.04,w:.84,h:.2,f:8,tx:""},b:{x:.3,y:.4,w:.4,h:.18,f:6,tx:""},s:{x:.06,y:.06,w:.56,h:.26,f:6,tx:""}};
const OVNM={t:"✏️ نص",b:"⬜ مربع أبيض",s:"💬 فقاعة حوار"};
function ovPanel(el,st){const P=el.querySelector(".mm-ovp");if(!P)return;const ov=st.ov||(st.ov=[]);P.hidden=false;
 P.innerHTML=`<b class="mm-ovh">✍️ إضافات على الميم <small>(اختياري)</small></b><div class="mm-ovadd">${Object.keys(OVNM).map(k=>`<button type="button" class="mm-nb" data-mm="ovadd" data-k="${k}"${ov.length>=8?" disabled":""}>${OVNM[k]}</button>`).join("")}</div>
 ${ov.length?`<ol class="mm-ovlist">${ov.map((o,i)=>`<li><em>${OVNM[o.k]}</em><input type="text" data-ovi="${i}" maxlength="90" value="${esc(o.tx||"")}" placeholder="${o.k==="b"?"اختياري: اكتب كلام داخل المربع":"اكتب الكلام هنا…"}"><span class="mm-ovbt"><button type="button" data-mm="ovfs" data-i="${i}" data-d="-1" aria-label="تصغير الخط">A−</button><button type="button" data-mm="ovfs" data-i="${i}" data-d="1" aria-label="تكبير الخط">A+</button><button type="button" data-mm="ovdel" data-i="${i}" aria-label="حذف">🗑</button></span></li>`).join("")}</ol><p class="mm-tip">اسحب الإضافة على الميم لتحريكها، واسحب الزاوية الصفراء لتغيير حجمها.</p>`:""}`}
function ovSync(el,st){el.querySelectorAll(".mm-ovl.ed").forEach(L=>{L.innerHTML=(st.ov||[]).map((o,i)=>ovHTML(o,i,1)).join("")})}
function ovClick(el,st,api,k,b){const ov=st.ov||(st.ov=[]);sfx(api,"click");
 if(k==="ovadd"&&ov.length<8){const d=OVDEF[b.dataset.k];const n0=ov.length*.04;const o=Object.assign({k:b.dataset.k},d);o.y=Math.min(1-o.h,o.y+n0);ov.push(o);ovSync(el,st);ovPanel(el,st);const ins=el.querySelectorAll(".mm-ovp [data-ovi]");const last=ins[ins.length-1];if(last&&o.k!=="b")last.focus()}
 if(k==="ovfs"){const o=ov[+b.dataset.i];if(o){o.f=Math.max(2,Math.min(22,o.f+(+b.dataset.d)*1));ovSync(el,st)}}
 if(k==="ovdel"){ov.splice(+b.dataset.i,1);ovSync(el,st);ovPanel(el,st)}
 if(st.vpick)st.vpick.sent=st.vpick.sent||""}
function ovBind(el,st){el.querySelectorAll(".mm-ovl.ed").forEach(L=>{if(L._b)return;L._b=1;
 L.addEventListener("pointerdown",e=>{const d=e.target.closest(".mm-ov");if(!d)return;e.preventDefault();e.stopPropagation();const o=(st.ov||[])[+d.dataset.i];if(!o)return;
  const R=L.getBoundingClientRect(),rs=!!e.target.closest(".rs"),o0=Object.assign({},o),p0=[e.clientX,e.clientY];try{L.setPointerCapture(e.pointerId)}catch(_){}
  const mv=ev=>{const dx=(ev.clientX-p0[0])/R.width,dy=(ev.clientY-p0[1])/R.height;
   if(rs){o.w=Math.max(.06,Math.min(1-o.x,o0.w+dx));o.h=Math.max(.06,Math.min(1-o.y,o0.h+dy))}else{o.x=Math.max(0,Math.min(1-o.w,o0.x+dx));o.y=Math.max(0,Math.min(1-o.h,o0.y+dy))}
   d.style.left=o.x*100+"%";d.style.top=o.y*100+"%";d.style.width=o.w*100+"%";d.style.height=o.h*100+"%"};
  const up=()=>{L.removeEventListener("pointermove",mv);L.removeEventListener("pointerup",up);L.removeEventListener("pointercancel",up)};
  L.addEventListener("pointermove",mv);L.addEventListener("pointerup",up);L.addEventListener("pointercancel",up)})})}
function preloadAll(v){/* الميمز تتحمّل قبل العرض عشان الإعلان ما يتأخر */try{(v.list||v.res||[]).forEach(m=>{if(isMv(m.u))return;const s=srcOf(baseU(m.u));if(s===PX)return;const i=new Image();i.referrerPolicy="no-referrer";i.src=s})}catch(_){}}

/* ---------------------------------------------------------------- الأحداث */
/* معرض صور الميمز الجاهزة: كل الصور محفوظة مع الموقع، والضغط على الصورة يختارها كميم اللاعب */
const MEME_N=302;
const galId=i=>"m"+String(i).padStart(3,"0");
const galU=i=>new URL(`img/memes/${galId(i)}.webp`,location.href).href;
function gallery(el,st,api){if(document.querySelector(".mm-galov"))return;const o=document.createElement("div");o.className="mm-zoomov mm-galov";o.setAttribute("role","dialog");o.setAttribute("aria-label","صور ميمز جاهزة");
 const cur=(st.pick&&st.pick.u)||"";
 let h="";for(let i=1;i<=MEME_N;i++){const u=galU(i);h+=`<button type="button" class="mm-gi${u===cur?" sel":""}" data-g="${i}" aria-label="ميم ${i}"><img src="img/memes/th/${galId(i)}.webp" alt="" loading="lazy" decoding="async" draggable="false"></button>`}
 o.innerHTML=`<div class="mm-galc"><div class="mm-galh"><h3>🖼️ صور ميمز جاهزة</h3><button type="button" class="mm-ghost mm-galx" aria-label="إغلاق">✕</button></div><p class="mm-galt">اضغط على الصورة وتصير ميمك، وبعدها أكّد الإرسال.</p><div class="mm-galg">${h}</div></div>`;
 const close=()=>{o.remove();document.removeEventListener("keydown",esc_)};const esc_=e=>{if(e.key==="Escape")close()};document.addEventListener("keydown",esc_);
 o.addEventListener("click",e=>{if(e.target===o||e.target.closest(".mm-galx")){close();return}const b=e.target.closest("[data-g]");if(!b)return;
  if(!(st.v&&st.v.can)){close();return}
  sfx(api,"click");setPick(el,st,{u:galU(+b.dataset.g)});close();
  const pv=el.querySelector(".mm-prev");pv&&pv.scrollIntoView({behavior:"smooth",block:"start"})});
 document.body.appendChild(o);const s0=o.querySelector(".mm-gi.sel");s0&&s0.scrollIntoView({block:"center"})}
function zoom(u){const o=document.createElement("div");o.className="mm-zoomov";o.setAttribute("role","dialog");o.setAttribute("aria-label","الميم مكبّر");o.innerHTML=`<div class="mm-fr">${imgTag(u,"",{snd:1})}</div><button type="button" class="mm-ghost">رجوع للشبكة</button>`;o.onclick=e=>{if(e.target.closest(".mm-vsnd"))return;o.remove()};document.body.appendChild(o)}
function confirmLock(api){const o=document.createElement("div");o.className="mm-zoomov mm-ask";o.setAttribute("role","dialog");
 o.innerHTML=`<div class="mm-askc"><h3>متأكد من ترتيب المراكز؟</h3><p>بعد الاعتماد راح تنكشف أسماء اللاعبين وما تقدر تغيّر الترتيب.</p><div class="mm-row"><button type="button" class="mm-ghost" data-a="0">تعديل الترتيب</button><button type="button" class="mm-gold" data-a="1">اعتماد وإعلان النتائج</button></div></div>`;
 o.onclick=e=>{const b=e.target.closest("[data-a]");if(!b&&e.target!==o)return;o.remove();if(b&&b.dataset.a==="1")api.ctl("lock")};document.body.appendChild(o)}
function bind(el){if(el._mmB)return;el._mmB=1;
 const S=()=>el._st,A=()=>el._st.api;
 el.addEventListener("click",async e=>{
  const b=e.target.closest("[data-mm]");if(!b||!S()||!S().v)return;const st=S(),api=A(),v=st.v,k=b.dataset.mm;
  if(k.slice(0,1)==="v"&&vClick(el,st,api,k,b,e))return;
  if(k.slice(0,2)==="ov"){ovClick(el,st,api,k,b);return}
  if(k==="snd"){try{localStorage.setItem("tfh-meme-snd",snd()?"0":"1")}catch(_){}b.textContent=snd()?"🔊":"🔇";return}
  if(k==="zoom"){zoom(b.dataset.u);return}
  if(k==="ctl"){if(!api.host)return;let d=b.dataset.d;if(b.dataset.c==="time")d=+d;sfx(api,"click");api.ctl(b.dataset.c,d);return}
  if(k==="custom"){const f=el.querySelector(".mm-cus");f.hidden=!f.hidden;if(!f.hidden)f.querySelector("textarea").focus();return}
  if(k==="place"){sfx(api,"click");api.ctl("place",{l:b.dataset.l,r:+b.dataset.r});return}
  if(k==="pickpl"){if(e.target.closest(".mm-zoom,.mm-places"))return;const R=v.rank||[],kk=(v.list||[]).length;let nx=-1;for(let i=0;i<kk;i++)if(!R[i]){nx=i;break}if(nx<0)return;sfx(api,"click");api.ctl("place",{l:b.dataset.l,r:nx});return}
  if(k==="unplace"){api.ctl("unplace",b.dataset.l);return}
  if(k==="ask"){confirmLock(api);return}
  if(k==="open"){st.opened=1;const s=SRC[b.dataset.s]||SRC.g;const q=b.dataset.q||(el.querySelector(".mm-sr input")||{}).value||"reaction meme";window.open(s[2](q),"_blank","noopener");return}
  if(k==="gal"){sfx(api,"click");gallery(el,st,api);return}
  if(k==="hit"){sfx(api,"click");setPick(el,st,{u:b.dataset.u});/* الجوال: نرجعه لمعاينة ميمه وزر التأكيد */if(matchMedia("(max-width:860px)").matches){const pv=el.querySelector(".mm-prev");pv&&pv.scrollIntoView({behavior:"smooth",block:"start"})}return}
  if(k==="lib"){const pn=el.querySelector(".mm-libp");const open=b.getAttribute("aria-expanded")==="true";el.querySelectorAll('[data-mm="lib"]').forEach(x=>x.setAttribute("aria-expanded","false"));
   if(open){pn.hidden=true;return}b.setAttribute("aria-expanded","true");pn.innerHTML=libHTML(b.dataset.i==="all"?[0,1,2,3]:[+b.dataset.i]);pn.hidden=false;return}
  if(k==="url"){const f=el.querySelector(".mm-url");f.hidden=!f.hidden;if(!f.hidden)f.querySelector("input").focus();return}
  if(k==="paste"){if(!(navigator.clipboard&&navigator.clipboard.read)){el.querySelector(".mm-err").textContent="الصق الصورة بـ Ctrl+V أو اضغط مطولاً واختر لصق";return}try{const items=await navigator.clipboard.read();for(const it of items){const ty=it.types.find(t=>t.startsWith("image/"));if(ty){const bl=await it.getType(ty);setPick(el,st,{file:new File([bl],"p."+ty.split("/")[1],{type:ty})});return}
     if(it.types.includes("text/plain")){const tx=await (await it.getType("text/plain")).text();const u=await normUrl(tx);if(u){setPick(el,st,{u});return}}}
    el.querySelector(".mm-err").textContent="ما لقينا صورة بالحافظة"}catch(_){el.querySelector(".mm-err").textContent="المتصفح ما سمح بقراءة الحافظة: الصق بـ Ctrl+V أو من زر «لصق رابط»"}return}
  if(k==="change"){const inp=el.querySelector(".mm-find input[type=file]");if(inp)inp.click();else el.querySelector(".mm-sr input").focus();return}
  if(k==="del"){setPick(el,st,{});return}
  if(k==="lock"){const p=st.pick;if(!p||(!p.u&&!p.file)||b.disabled)return;b.disabled=true;const err=el.querySelector(".mm-err");
   const pg=el.querySelector(".mm-prog");const prog=f=>{if(!pg)return;pg.hidden=false;pg.querySelector("i").style.width=Math.round(f*100)+"%";pg.querySelector("span").textContent=`جاري الرفع ${n(Math.round(f*100))}%`};
   try{let u=p.u;if(p.file){b.textContent="⏫ يرفع الصورة…";prog(0);u=p.sent||(canUpload()?await upload(p.file,prog):await roomUpload(p.file,prog));p.sent=u;p.u=u}if(!okUrl(u))throw new Error("رابط الميم غير صالح");b.textContent="⏳ يرسل…";sfx(api,"lockIn");u=withOv(u,st.ov);if(!okUrl(u))throw new Error("الإضافات فيها مشكلة، احذف وحدة وجرّب");api.send("lock",{u});
    setTimeout(()=>{if(b.isConnected){b.disabled=false;b.textContent="✓ تأكيد الاختيار";if(pg)pg.hidden=true}},8000)}
   catch(x){b.disabled=false;b.textContent="✓ تأكيد الاختيار";if(pg)pg.hidden=true;if(err)err.textContent=x.message||"صار خطأ"}return}
  if(k==="endask"){if(!api.host)return;const got=v.got||0;const o=document.createElement("div");o.className="mm-zoomov mm-ask";o.setAttribute("role","dialog");
   o.innerHTML=`<div class="mm-askc"><h3>تنهي مرحلة الاختيار الحين؟</h3><p>وصل ${n(got)} من ${n(v.np)} ميمز. اللي ما أرسل ما ياخذ نقاط بهالجولة.</p><div class="mm-row"><button type="button" class="mm-ghost" data-a="0">انتظر شوي</button><button type="button" class="mm-gold" data-a="1">إنهاء الاختيار</button></div></div>`;
   o.onclick=ev=>{const x=ev.target.closest("[data-a]");if(!x&&ev.target!==o)return;o.remove();if(x&&x.dataset.a==="1")api.ctl("end")};document.body.appendChild(o);return}});
 el.addEventListener("submit",async e=>{const st=S();if(!st)return;e.preventDefault();const f=e.target;
  if(f.classList.contains("mm-cus")){const t=f.querySelector("textarea").value;st.api.ctl("custom",t);return}
  if(f.classList.contains("mm-sr")){const q=f.querySelector("input").value.trim()||"reaction";if(inSearch())doSearch(el,st,q);else window.open(SRC.g[2](q+" ميم"),"_blank","noopener");return}
  if(f.classList.contains("mm-url")){const raw=f.querySelector("input").value;if(!/^https?:\/\//i.test(raw.trim())){el.querySelector(".mm-err").textContent="الرابط غير صالح: الصق رابط يبدأ بـ https";return}const u=await normUrl(raw,el);if(!u)return;el.querySelector(".mm-err").textContent="";setPick(el,st,{u});f.hidden=true}});
 el.addEventListener("input",e=>{if(e.target.matches(".mm-ovp [data-ovi]")){const st=S();const o=st&&st.ov&&st.ov[+e.target.dataset.ovi];if(o){o.tx=e.target.value.slice(0,90);ovSync(el,st)}return}if(e.target.matches(".mm-vtr input")){const st=S();st&&vTrim(el,st,e.target);return}if(e.target.id==="mmCus"){const l=el.querySelector(".mm-left");if(l)l.textContent=n(200-e.target.value.length)}});
 el.addEventListener("change",e=>{const st=S();if(e.target.matches(".mm-vfile")&&e.target.files[0]){vSetFile(el,st,e.target.files[0]);e.target.value="";return}if(e.target.matches(".mm-find input[type=file]")&&e.target.files[0]){setPick(el,st,{file:e.target.files[0]});e.target.value=""}});
 el.addEventListener("dragover",e=>{if(e.target.closest(".mm-vstage"))e.preventDefault();if(e.target.closest(".mm-drop")){e.preventDefault();e.target.closest(".mm-drop").classList.add("ov")}});
 el.addEventListener("dragleave",e=>{const d=e.target.closest(".mm-drop");if(d)d.classList.remove("ov")});
 el.addEventListener("drop",async e=>{const st=S();const vd=e.target.closest(".mm-vstage");if(vd&&st){e.preventDefault();const f=e.dataTransfer.files&&e.dataTransfer.files[0];if(f&&/^video\//.test(f.type))vSetFile(el,st,f);return}const d=e.target.closest(".mm-drop");if(!d||!st)return;e.preventDefault();d.classList.remove("ov");
  const f=e.dataTransfer.files&&e.dataTransfer.files[0];if(f){setPick(el,st,{file:f});return}
  const u=await normUrl(e.dataTransfer.getData("text/uri-list")||e.dataTransfer.getData("text/plain"));if(u)setPick(el,st,{u})});
 const pz=async e=>{if(!el.isConnected){document.removeEventListener("paste",pz);return}const st=S();if(!st||!st.v||!st.v.can||st.v.vid||e.target.closest&&e.target.closest("input,textarea"))return;
  const it=[...(e.clipboardData&&e.clipboardData.items||[])];const im=it.find(x=>x.type.startsWith("image/"));
  if(im){setPick(el,st,{file:im.getAsFile()});return}const tx=e.clipboardData.getData("text");const u=await normUrl(tx);if(u)setPick(el,st,{u})};document.addEventListener("paste",pz);
 /* رجع اللاعب من موقع الميمز: نطلع له زر لصق كبير، ولو المتصفح سامح بقراءة الحافظة ينلصق لحاله */
 const back=async()=>{if(!el.isConnected){document.removeEventListener("visibilitychange",back);removeEventListener("focus",back);return}
  const st=S();if(!st||!st.v||!st.v.can||st.v.vid||document.visibilityState!=="visible"||!st.opened)return;const p=st.pick||{};if(p.u||p.file)return;
  const bp=el.querySelector(".mm-bp");if(bp){bp.hidden=false;bp.classList.remove("pulse");void bp.offsetWidth;bp.classList.add("pulse")}
  try{const pr=navigator.permissions&&await navigator.permissions.query({name:"clipboard-read"});if(pr&&pr.state==="granted"&&navigator.clipboard&&navigator.clipboard.read){const items=await navigator.clipboard.read();for(const it of items){const ty=it.types.find(t=>t.startsWith("image/"));if(ty){const bl=await it.getType(ty);setPick(el,st,{file:new File([bl],"p."+ty.split("/")[1],{type:ty})});return}if(it.types.includes("text/plain")){const tx=await (await it.getType("text/plain")).text();const u=await normUrl(tx);if(u){setPick(el,st,{u});return}}}}}catch(_){}};
 document.addEventListener("visibilitychange",back);addEventListener("focus",back)}
})();
