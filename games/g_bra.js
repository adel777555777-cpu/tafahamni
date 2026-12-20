/* =====================================================================
   برا اللوحة — لعبة رسم وخداع للوضع الفردي (3 أو 4 لاعبين).
   الفئة للجميع، والكلمة للجميع إلا لاعب واحد «برا السالفة».
   الكل يرسم تلميحات على لوحة وحدة بالتناوب (دورتين لكل لاعب)، بعدين نقاش،
   بعدين تصويت سري على المتخفي. إذا انكشف يحاول يخمّن الكلمة من 4 خيارات.
   كل شي يتقرر عند الهوست، والكلمة ما تطلع لجهاز المتخفي أبدًا.
   ===================================================================== */
(function(){
"use strict";
const N=window.NET,X=window.TFH;if(!N||!X)return;
const {esc,n,TC}=N;
const ID="bra";
const BANK={
 "حيوانات":["أسد","فيل","زرافة","جمل","قطة","أرنب","تمساح","بطريق","حصان","سلحفاة","قرد","دب","نسر","سمكة قرش","ثعبان","بقرة"],
 "أطعمة":["بيتزا","برجر","كبسة","موز","آيس كريم","بطيخ","شاورما","كعكة","فشار","بيض","تمر","عنب","سمبوسة","حليب","خبز","شوربة"],
 "أدوات":["مقص","مطرقة","مفتاح","ساعة","نظارة","مظلة","مصباح","سلم","فرشاة أسنان","مكنسة","قلم","كرسي","مروحة","ميزان","حبل","جوال"],
 "أماكن":["مستشفى","مدرسة","مطار","شاطئ","مسجد","مطعم","سينما","حديقة","ملعب","مكتبة","صحراء","جبل","سوق","فندق","حمام سباحة","مخبز"],
 "مهن":["طبيب","طيار","طباخ","معلم","إطفائي","شرطي","نجار","رسام","مصور","حلاق","مزارع","خياط","صياد","ميكانيكي","مهندس","رائد فضاء"],
 "رياضة":["كرة قدم","سباحة","تنس","ملاكمة","سلة","بولينج","تزلج","جري","غوص","رماية","ركوب خيل","دراجة","شطرنج","قولف","كاراتيه","تسلق"]
};
const CATS=Object.keys(BANK);
const PAY={vote:100,escape:300,guess:200};
const DUR={role:5500,turnGap:900,rev:6500,next:4000};
const COLS=["#2f7bff","#22c55e","#ff3b52","#ffc21a"];
const M$=v=>{const T=window.TFH_MONEY;return T?T.fmt(v):"$"+Math.round(+v||0)};
const G$=v=>{const T=window.TFH_MONEY;return T?T.gain(v):(v>0?"+":"")+M$(v)};
const AVS=k=>/^[a-z]+$/.test(k||"")?`img/ui/av_${k}.webp`:"img/ui/av_potato.webp";
const rnd=()=>{try{const a=new Uint32Array(1);crypto.getRandomValues(a);return a[0]/4294967296}catch(e){return Math.random()}};
const shuf=a=>{a=a.slice();for(let i=a.length-1;i>0;i--){const j=Math.floor(rnd()*(i+1));[a[i],a[j]]=[a[j],a[i]]}return a};
function seatPlayers(ctx){const out=[];N.SD().forEach(t=>ctx.team(t).forEach(p=>{if(!p.manual)out.push(Object.assign({},p,{side:t}))}));return out}
/* ترميز النقاط: كل إحداثي 0..4095 بحرفين (base64) */
const B64="ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789-_";
const enc=v=>{v=Math.max(0,Math.min(4095,Math.round(v)));return B64[v>>6]+B64[v&63]};
const dec2=(s,i)=>(B64.indexOf(s[i])<<6)|B64.indexOf(s[i+1]);
const MAXPTS=6000,MAXSTR=400;

N.reg({
 id:ID,title:"برا اللوحة",skin:"bra-skin",
 how:"لعبة رسم وخداع للوضع الفردي (3 أو 4 لاعبين). <b>الفئة للجميع</b>، و<b>الكلمة للجميع إلا لاعب واحد</b> برا السالفة. كل لاعب يرسم <b>تلميح</b> على لوحة وحدة بالتناوب (دورتين)، بعدين تتناقشون وتصوتون بالسر على المتخفي. إذا انكشف يقدر يفوز إذا خمّن الكلمة. المتخفي إذا أفلت <b>$300</b>، وإذا انكشف وخمّن <b>$200</b>، وكل من صوّت صح <b>$100</b> إذا فشل تخمينه.",
 defaults:()=>({r:3,dt:10,ds:30,vt:15}),
 setupHTML(o){const seg=(k,vals,lab,f)=>`<div class="nx-opts"><b>${lab}</b><div class="seg2">${vals.map(v=>`<button type="button" data-nx="opt" data-k="${k}" data-v="${v}" aria-pressed="${String(o[k])===String(v)}">${f(v)}</button>`).join("")}</div></div>`;
  return seg("r",[2,3,4],"عدد الجولات",v=>n(v)+" جولات")+seg("dt",[10,15,20],"وقت كل دور رسم",v=>n(v)+" ثانية")+seg("ds",[30,45,60],"وقت النقاش",v=>n(v)+" ثانية")+seg("vt",[15,20],"وقت التصويت",v=>n(v)+" ثانية")
   +`<p class="muted nx-small">الكلمة ما تطلع على الشاشة العامة. المتخفي يتغير كل جولة.</p>`},
 check(ctx){if(N.MODE.md!=="ind"&&[0,1].some(t=>ctx.team(t).filter(p=>!p.manual&&ctx.online(p.pid)).length<1))return"برا اللوحة بالفرق تحتاج لاعبين من كل فريق";const ps=seatPlayers(ctx).filter(p=>ctx.online(p.pid));if(ps.length<3)return"تحتاج 3 لاعبين داخلين على الأقل";if(ps.length>4)return"تنلعب بـ3 أو 4 لاعبين بس";return""},
 strict:true,
 init(ctx,o){const ps=seatPlayers(ctx);const on=ps.filter(p=>ctx.online(p.pid));const pl=(on.length>=3?on:ps).slice(0,4);
  const G={gid:N.rid(6),pl:pl.map(p=>p.pid),sd:pl.map(p=>p.side),av:pl.map(p=>p.av||""),
   R:[2,3,4].includes(+o.r)?+o.r:3,dt:([10,15,20].includes(+o.dt)?+o.dt:10)*1000,ds:([30,45,60].includes(+o.ds)?+o.ds:30)*1000,vt:([15,20].includes(+o.vt)?+o.vt:15)*1000,
   rd:-1,used:[],lastImp:-1,tot:pl.map(()=>0),hist:[],lt:ctx.now(),x:0};
  newRound(G,ctx);return G},

 view(G,who,ctx){const host=who.role==="host";const me=G.pl.indexOf(who.pid);const now=ctx.now();const imp=G.imp;
  const rv=G.ph==="rev"||G.ph==="next"||G.ph==="over";
  const v={ph:G.ph,rd:G.rd,R:G.R,dl:G.dl,at:G.at,cat:G.cat,turn:G.turn,step:G.step,steps:G.ord.length*2,me,x:G.x,
   pl:G.pl.map((pid,i)=>({pid,nm:ctx.pname(pid),av:G.av[i],c:(N.MODE.md==="ind"&&TC[G.sd[i]])||COLS[i%4],on:ctx.online(pid)?1:0,vt:G.ph==="vote"?(G.vote[i]!=null?1:0):0,tot:G.tot[i]})),
   cur:G.ph==="draw"?G.ord[G.step%G.ord.length]:-1,wait:G.ph==="draw"&&G.offAt?1:0,sk:G.sk.map(s=>[s.p,s.w,(N.MODE.md==="ind"&&TC[G.sd[s.d]])||COLS[s.d%4]]),sn:G.sk.length,
   nv:G.vote.filter(x=>x!=null).length};
  /* السر: الكلمة لكل لاعب ما عدا المتخفي، والهوست يشوفها بس إذا ضغط العين */
  if(me>=0){v.role=me===imp?"imp":"in";if(me!==imp)v.word=G.word;if(G.vote[me]!=null)v.myv=G.vote[me]}
  else if(host)v.hw=G.word;
  if(G.ph==="guess"){v.sus=G.sus;if(me===imp)v.opts=G.opts}
  if(rv){v.imp=imp;v.word=G.word;v.sus=G.sus;v.res=G.res;v.votes=G.vote.slice();v.gp=G.gp;v.pay=G.pay.slice()}
  if(G.ph==="over")v.final=1;
  if(host){const c=[];
   if(G.ph==="draw")c.push({c:"skip",t:"⏭ أنهِ الدور",ghost:true});
   if(G.ph==="draw"||G.ph==="disc"||G.ph==="vote"||G.ph==="guess"){c.push({c:"addt",t:"⏱ زد 10 ثواني",ghost:true});c.push({c:"subt",t:"⏱ نقّص 5 ثواني",ghost:true})}
   if(G.ph==="draw")c.push({c:"todisc",t:"💬 انتقل للنقاش",ghost:true,manual:true,ask:"أكيد؟ باقي أدوار رسم ما خلصت"});
   if(G.ph==="disc")c.push({c:"tovote",t:"🗳 ابدأ التصويت",ghost:true});
   if(G.ph!=="over"&&G.ph!=="rev"&&G.ph!=="next")c.push({c:"redo",t:"🔁 أعد الجولة (كلمة جديدة)",ghost:true,manual:true,ask:"تنلغي هذي الجولة بدون مكافأة وتبدأ جولة جديدة"});
   if(G.ph!=="over")c.push({c:"cancel",t:"⛔ أنهِ اللعبة",ghost:true,manual:true,ask:"أكيد؟ الجولة الحالية تنلغي بدون مكافأة"});
   v.ctl=c;v.status=G.pl.map((pid,i)=>({pid,sd:G.sd[i],r:G.ph==="draw"&&v.cur===i?"يرسم الحين":"",x:G.ph==="vote"?(G.vote[i]!=null?"صوّت ✓":"يفكر…"):"",ok:G.ph==="vote"&&G.vote[i]!=null,now:G.ph==="draw"&&v.cur===i}))}
  return v},

 act(G,who,a,d,ctx){const i=G.pl.indexOf(who.pid);if(i<0)return"أنت تتفرج";const now=ctx.now();
  if(a==="st"||a==="undo"||a==="done"){if(G.ph!=="draw")return"";if(G.ord[G.step%G.ord.length]!==i)return"مو دورك";
   if(a==="st"){if(!d||typeof d.p!=="string"||typeof d.s!=="string")return"";const p=d.p.replace(/[^A-Za-z0-9_-]/g,"");if(p.length%4)return"";
    let s=G.sk.find(x=>x.id===d.s&&x.o===i);
    if(!s){if(G.sk.length>=MAXSTR)return"اللوحة امتلت";s={id:String(d.s).slice(0,12),o:i,t:G.step,p:"",w:[3,6,10].includes(+d.w)?+d.w:6,d:i};G.sk.push(s)}
    if(s.t!==G.step)return"";if(G.npts+p.length/4>MAXPTS)return"اللوحة امتلت";s.p+=p;G.npts+=p.length/4;G.drew=1;return true}
   if(a==="undo"){for(let k=G.sk.length-1;k>=0;k--){const s=G.sk[k];if(s.o===i&&s.t===G.step){G.npts-=s.p.length/4;G.sk.splice(k,1);return true}}return""}
   if(a==="done"){nextTurn(G,ctx);return true}}
  if(a==="vote"){if(G.ph!=="vote")return"التصويت مو مفتوح";const j=+d;if(!(j>=0&&j<G.pl.length))return"";if(j===i)return"ما تقدر تصوت لنفسك";G.vote[i]=j;
   if(G.vote.every(x=>x!=null))closeVote(G,ctx);return true}
  if(a==="guess"){if(G.ph!=="guess"||i!==G.imp)return"";if(G.gp!=null)return"";const k=+d;if(!(k>=0&&k<4))return"";G.gp=k;finish(G,ctx);return true}
  return""},

 ctl(G,c,d,ctx){const now=ctx.now();
  if(c==="addt"&&["draw","disc","vote","guess"].includes(G.ph)){G.dl+=10000;G.x++;return true}
  if(c==="subt"&&["draw","disc","vote","guess"].includes(G.ph)){G.dl=Math.max(now+1000,G.dl-5000);G.x++;return true}
  if(c==="skip"&&G.ph==="draw"){nextTurn(G,ctx);return true}
  if(c==="todisc"&&G.ph==="draw"){toDisc(G,ctx);return true}
  if(c==="tovote"&&G.ph==="disc"){toVote(G,ctx);return true}
  if(c==="redo"&&!["over","rev","next"].includes(G.ph)){G.rd--;newRound(G,ctx,1);return true}
  if(c==="cancel"&&G.ph!=="over"){G.ph="over";G.at=now;G.cx=1;return true}
  return""},

 tick(G,ctx){const now=ctx.now();const gap=now-(G.lt||now);G.lt=now;if(gap>1500)G.dl+=gap;
  /* r115: إذا انقطع اللي عليه الدور نوقف وقته لحد 20 ثانية ننتظر رجعته */
  if(G.ph==="draw"){const cur=G.ord[G.step%G.ord.length];if(!ctx.online(G.pl[cur])){if(!G.offAt)G.offAt=now;if(now-G.offAt<20000){G.dl=Math.max(G.dl,now+1000);if(now-(G.lp||0)>1000){G.lp=now;return true}return false}}else if(G.offAt){G.offAt=0;return true}}
  if(now<G.dl)return false;
  if(G.ph==="role"){G.ph="draw";G.step=0;G.at=now;G.dl=now+G.dt;return true}
  if(G.ph==="draw"){nextTurn(G,ctx);return true}
  if(G.ph==="disc"){toVote(G,ctx);return true}
  if(G.ph==="vote"){closeVote(G,ctx);return true}
  if(G.ph==="guess"){finish(G,ctx);return true}
  if(G.ph==="rev"){if(G.rd+1>=G.R){G.ph="over";G.at=now;G.dl=now+999999}else{G.ph="next";G.at=now;G.dl=now+DUR.next}return true}
  if(G.ph==="next"){newRound(G,ctx);return true}
  return false},

 render(el,v,api){renderBra(el,v,api)}
});

function newRound(G,ctx,redo){const now=ctx.now();G.rd++;
 const cat=CATS[Math.floor(rnd()*CATS.length)];const pool=BANK[cat].filter(w=>!G.used.includes(w));const word=(pool.length?pool:BANK[cat])[Math.floor(rnd()*(pool.length||BANK[cat].length))];G.used.push(word);
 let cand=G.pl.map((_,i)=>i).filter(i=>i!==G.lastImp);if(!cand.length)cand=G.pl.map((_,i)=>i);
 const imp=cand[Math.floor(rnd()*cand.length)];G.lastImp=imp;
 Object.assign(G,{cat,word,imp,ord:shuf(G.pl.map((_,i)=>i)),step:0,sk:[],npts:0,vote:G.pl.map(()=>null),sus:-1,gp:null,opts:null,res:"",pay:G.pl.map(()=>0),ph:"role",at:now,dl:now+DUR.role,drew:0,cx:0});
 const others=shuf(BANK[cat].filter(w=>w!==word)).slice(0,3);G.opts=shuf([word,...others]);G.okI=G.opts.indexOf(word)}
function nextTurn(G,ctx){const now=ctx.now();G.step++;G.drew=0;
 if(G.step>=G.ord.length*2){toDisc(G,ctx);return}
 G.at=now;G.dl=now+G.dt}
function toDisc(G,ctx){G.ph="disc";G.at=ctx.now();G.dl=ctx.now()+G.ds}
function toVote(G,ctx){G.ph="vote";G.at=ctx.now();G.dl=ctx.now()+G.vt}
function closeVote(G,ctx){const cnt=G.pl.map(()=>0);G.vote.forEach(j=>{if(j!=null)cnt[j]++});const mx=Math.max(...cnt);
 const top=cnt.map((c,i)=>c===mx?i:-1).filter(i=>i>=0);G.sus=mx>0&&top.length===1?top[0]:-1;
 if(G.sus===G.imp){G.ph="guess";G.at=ctx.now();G.dl=ctx.now()+10000;return}
 finish(G,ctx)}
function finish(G,ctx){const now=ctx.now();const pay=G.pl.map(()=>0);
 if(G.sus!==G.imp){G.res=G.sus<0?"tie":"escape";pay[G.imp]=PAY.escape}
 else if(G.gp!=null&&G.gp===G.okI){G.res="guess";pay[G.imp]=PAY.guess}
 else{G.res="caught";G.vote.forEach((j,i)=>{if(j===G.imp&&i!==G.imp)pay[i]=PAY.vote})}
 G.pay=pay;pay.forEach((p,i)=>{if(p>0){G.tot[i]+=p;ctx.add(G.sd[i],p,"برا اللوحة",`bra:${G.gid}:${G.rd}:${i}`)}});
 G.hist.push({rd:G.rd,imp:G.imp,res:G.res});G.ph="rev";G.at=now;G.dl=now+DUR.rev}

/* ---------------------------------------------------------------- العرض */
const ROLE={imp:"أنت برا السالفة 🕵️",in:"أنت داخل السالفة ✏️"};
function draw(cv,sk,extra){const c=cv.getContext("2d");const W=cv.width,H=cv.height;c.clearRect(0,0,W,H);c.fillStyle="#fff";c.fillRect(0,0,W,H);c.lineCap="round";c.lineJoin="round";
 const one=(p,w,col)=>{if(p.length<4)return;c.strokeStyle=col;c.lineWidth=w*W/800;c.beginPath();for(let i=0;i<p.length;i+=4){const x=dec2(p,i)/4095*W,y=dec2(p,i+2)/4095*H;i?c.lineTo(x,y):c.moveTo(x,y)}if(p.length===4){const x=dec2(p,0)/4095*W,y=dec2(p,2)/4095*H;c.lineTo(x+.1,y+.1)}c.stroke()};
 sk.forEach(s=>one(s[0],s[1],s[2]));if(extra)one(extra.p,extra.w,extra.c)}
function phTitle(v){const P=i=>v.pl[i]?v.pl[i].nm:"";
 switch(v.ph){case"role":return"توزيع الأدوار…";case"draw":if(v.wait)return`${P(v.cur)} انقطع… ننتظره يرجع`;return v.cur===v.me?"دورك! ارسم تلميح بدون حروف أو أرقام":`${P(v.cur)} يرسم الحين`;
  case"disc":return"نقاش! مين برا السالفة؟";case"vote":return"صوّت بالسر على المتخفي";
  case"guess":return v.me===v.imp||v.opts?"انكشفت! خمّن الكلمة":`${P(v.sus)} انكشف… يحاول يخمّن الكلمة`;
  case"rev":return v.res==="escape"||v.res==="tie"?"نجح في التمويه! 🕵️":v.res==="guess"?"انكشف بس خمّن الكلمة! 🎯":"انمسك المتخفي! 🎉";
  case"next":return"الجولة الجاية…";case"over":return"انتهت اللعبة!";default:return""}}
function renderBra(el,v,api){const st=el._b||(el._b={});st.v=v;st.api=api;
 const key=v.rd+":"+(v.final?"f":"");
 if(st.key!==key||!el.querySelector(".bra")){st.key=key;st.loc=null;st.undoN=0;
  el.innerHTML=`<div class="bra">
   <div class="bra-hd"><div class="bra-logo"><b>برا اللوحة</b><small>الجولة ${n(v.rd+1)} من ${n(v.R)}</small></div><span class="bra-tm" data-tm>⏱ <b>--</b></span></div>
   <div class="bra-pls"></div>
   <div class="bra-info"></div>
   <div class="bra-main"><div class="bra-board"><canvas width="800" height="560" aria-label="لوحة الرسم"></canvas><div class="bra-ov" hidden></div></div><div class="bra-side"></div></div>
   <div class="bra-tools"></div>
  </div>`;
  const cv=el.querySelector("canvas");st.cv=cv;bindDraw(el,cv);
  el.addEventListener("click",e=>{const S=el._b,A=S.api,V=S.v;const b=e.target.closest("[data-b]");if(!b)return;const k=b.dataset.b;
   if(k==="eye"){S.hide=!S.hide;paint(el);return}
   if(k==="w"){S.w=+b.dataset.v;paint(el);return}
   if(k==="undo"){A.send("undo");return}
   if(k==="done"){A.send("done");return}
   if(k==="vote"){S.pick=+b.dataset.v;paint(el);return}
   if(k==="cvote"){if(S.pick!=null)A.send("vote",S.pick);return}
   if(k==="guess"){A.send("guess",+b.dataset.v);try{A.sfx.lock&&A.sfx.lock()}catch(_){}return}
   if(k==="hw"){S.hw=!S.hw;paint(el);return}})}
 paint(el);tickUI(el);
 /* أصوات المراحل مرة وحدة لكل مرحلة */
 const pk=v.rd+v.ph+(v.ph==="draw"?v.step:"");if(st.pk!==pk){const old=st.pk;st.pk=pk;if(old){const S=api.sfx||{};try{
  if(v.ph==="role")(S.card||S.click).call(S);
  else if(v.ph==="draw"&&v.cur===v.me)(S.start||S.click).call(S);
  else if(v.ph==="draw")S.pop&&S.pop(v.step);
  else if(v.ph==="vote")(S.suspense||S.tick).call(S);
  else if(v.ph==="rev"){const won=v.me>=0&&v.pay&&v.pay[v.me]>0;(won?S.win:v.res==="caught"?S.ok:(S.betray||S.no)).call(S);if(won&&window.confetti)try{confetti()}catch(_){}}}catch(_){}}}}
function paint(el){const st=el._b,v=st.v,api=st.api;const me=v.me;
 /* اللاعبين */
 const ph=v.pl.map((p,i)=>`<div class="bra-p${v.cur===i?" now":""}${i===me?" me":""}${v.ph==="rev"&&v.imp===i?" imp":""}${!p.on?" off":""}" style="--pc:${p.c}"><img src="${AVS(p.av)}" alt=""><b>${esc(p.nm)}${i===me?" <small>(أنت)</small>":""}</b>${v.ph==="vote"?`<span class="bra-vk">${p.vt?"✓":"…"}</span>`:""}${v.pay&&v.pay[i]>0?`<em class="bra-pay">${G$(v.pay[i])}</em>`:""}</div>`).join("");
 const P=el.querySelector(".bra-pls");if(P._h!==ph){P._h=ph;P.innerHTML=ph}
 /* الفئة والكلمة */
 let info=`<span class="bra-cat">الفئة: <b>${esc(v.cat)}</b></span>`;
 if(me>=0&&v.ph!=="rev"&&v.ph!=="next"&&v.ph!=="over"){info+=v.role==="imp"?`<span class="bra-w imp">🕵️ أنت برا السالفة</span>`:`<span class="bra-w">${st.hide?"••••":`الكلمة: <b>${esc(v.word||"")}</b>`}</span><button type="button" class="bra-eye" data-b="eye" aria-label="إخفاء الكلمة">${st.hide?"👁":"🙈"}</button>`}
 else if(v.hw&&v.ph!=="rev"&&v.ph!=="over"&&v.ph!=="next")info+=`<button type="button" class="bra-eye" data-b="hw">${st.hw?`الكلمة: <b>${esc(v.hw)}</b> 🙈`:"👁 شوف الكلمة (لك بس)"}</button>`;
 info+=`<span class="bra-ph">${esc(phTitle(v))}</span>`;
 if(v.ph==="draw")info+=`<span class="bra-step">دور ${n(v.step+1)} من ${n(v.steps)}</span>`;
 const I=el.querySelector(".bra-info");if(I._h!==info){I._h=info;I.innerHTML=info}
 /* اللوحة */
 const loc=st.loc&&st.loc.id?st.loc:null;
 draw(st.cv,v.sk,loc?{p:loc.all,w:loc.w,c:v.pl[me]?v.pl[me].c:"#000"}:null);
 st.cv.classList.toggle("on",v.ph==="draw"&&v.cur===me);
 /* اللوحة الجانبية / الطبقة */
 let ov="";
 if(v.ph==="role"&&me>=0)ov=`<div class="bra-card ${v.role}"><div class="bra-cf"><b>${ROLE[v.role]}</b><small>الفئة: ${esc(v.cat)}</small>${v.role==="in"?`<strong>${esc(v.word||"")}</strong>`:`<p>ارسم شي يمشي مع الفئة وحاول تندمج!</p>`}</div></div>`;
 else if(v.ph==="role")ov=`<div class="bra-card"><div class="bra-cf"><b>توزيع الأدوار…</b><small>الفئة: ${esc(v.cat)}</small></div></div>`;
 else if(v.ph==="vote"&&me>=0){const pk=st.pick!=null?st.pick:v.myv;ov=`<div class="bra-vote"><h3>مين برا السالفة؟</h3><div class="bra-vg">${v.pl.map((p,i)=>i===me?"":`<button type="button" class="bra-vc${pk===i?" sel":""}${v.myv===i?" lk":""}" data-b="vote" data-v="${i}" style="--pc:${p.c}"><img src="${AVS(p.av)}" alt=""><b>${esc(p.nm)}</b></button>`).join("")}</div><button type="button" class="btn bra-cv" data-b="cvote"${pk==null?" disabled":""}>${v.myv!=null&&v.myv===pk?"✓ صوتك مثبّت":"🔒 ثبّت صوتي"}</button><small class="muted">تقدر تغيّر قبل ما يخلص الوقت</small></div>`}
 else if(v.ph==="vote")ov=`<div class="bra-vote"><h3>التصويت شغال…</h3><p>${n(v.nv)} من ${n(v.pl.length)} صوّتوا</p></div>`;
 else if(v.ph==="guess"&&v.opts)ov=`<div class="bra-vote"><h3>انكشفت! وش الكلمة؟</h3><div class="bra-gs">${v.opts.map((w,k)=>`<button type="button" class="btn" data-b="guess" data-v="${k}">${esc(w)}</button>`).join("")}</div></div>`;
 else if(v.ph==="guess")ov=`<div class="bra-vote"><h3>${esc(v.pl[v.sus]?v.pl[v.sus].nm:"")} انكشف!</h3><p>يحاول يخمّن الكلمة…</p></div>`;
 else if(v.ph==="rev"||v.ph==="next"){const ip=v.pl[v.imp]||{};ov=`<div class="bra-rev"><div class="bra-rc"><img src="${AVS(ip.av)}" alt=""></div><b>${esc(ip.nm||"")} كان برا السالفة</b><p>الكلمة: <strong>${esc(v.word||"")}</strong></p><p class="bra-rr">${v.res==="tie"?"تعادلت الأصوات… ونجح في التمويه":v.res==="escape"?"اتهمتوا شخص بريء… ونجح في التمويه":v.res==="guess"?"انكشف بس خمّن الكلمة صح!":"انمسك وما عرف الكلمة!"}</p>${v.ph==="next"?`<small>الجولة الجاية بعد شوي…</small>`:""}</div>`}
 else if(v.ph==="over"){ov=`<div class="bra-rev"><b>انتهت برا اللوحة!</b><div class="bra-tot">${v.pl.map(p=>`<span style="--pc:${p.c}"><img src="${AVS(p.av)}" alt="">${esc(p.nm)} <b>${M$(p.tot)}</b></span>`).join("")}</div><small class="muted">الهوست يعتمد النتيجة وينتقل للعبة الجاية</small></div>`}
 const O=el.querySelector(".bra-ov");if(O._h!==ov){O._h=ov;O.innerHTML=ov;O.hidden=!ov}
 /* الأدوات */
 let tl="";
 if(v.ph==="draw"&&v.cur===me){const w=st.w||6;tl=`<div class="bra-tl"><span class="bra-sw" style="--pc:${v.pl[me].c}"></span>${[3,6,10].map(x=>`<button type="button" class="bra-wb${w===x?" on":""}" data-b="w" data-v="${x}" aria-label="حجم ${x}"><i style="width:${x+2}px;height:${x+2}px"></i></button>`).join("")}<button type="button" class="btn ghost" data-b="undo">↶ تراجع</button><button type="button" class="btn" data-b="done">✓ إنهاء دوري</button></div>`}
 else if(v.ph==="draw")tl=`<p class="muted bra-wt">✏️ انتظر دورك… راقب الرسمات زين</p>`;
 else if(v.ph==="disc")tl=`<p class="bra-wt">💬 تناقشوا بالصوت: مين رسمته ما تمشي مع الكلمة؟</p>`;
 const T=el.querySelector(".bra-tools");if(T._h!==tl){T._h=tl;T.innerHTML=tl}}
function tickUI(el){clearInterval(el._ti);const run=()=>{const st=el._b;if(!st||!el.isConnected){clearInterval(el._ti);return}const v=st.v,api=st.api;
  const t=el.querySelector("[data-tm] b");if(t){const live=["role","draw","disc","vote","guess"].includes(v.ph);const s=live?Math.max(0,Math.ceil((v.dl-api.now())/1000)):0;t.textContent=live?String(s):"—";t.parentNode.classList.toggle("hot",live&&s<=3);
   if(live&&s<=3&&s>0&&st.tk!==v.ph+v.step+s){st.tk=v.ph+v.step+s;try{api.sfx.tick&&api.sfx.tick()}catch(_){}}}};run();el._ti=setInterval(run,250)}
/* الرسم المحلي: نرسم فورًا ونرسل النقاط على دفعات */
function bindDraw(el,cv){let down=false;
 const pos=e=>{const r=cv.getBoundingClientRect();return[(e.clientX-r.left)/r.width*4095,(e.clientY-r.top)/r.height*4095]};
 const can=()=>{const st=el._b,v=st&&st.v;return v&&v.ph==="draw"&&v.cur===v.me&&v.me>=0};
 const flush=()=>{const st=el._b,L=st.loc;if(!L)return;const p=L.all.slice(L.sent);if(p.length){L.sent=L.all.length;st.api.send("st",{s:L.id,p,w:L.w})}};
 cv.addEventListener("pointerdown",e=>{if(!can())return;e.preventDefault();down=true;try{cv.setPointerCapture(e.pointerId)}catch(_){}const st=el._b;const[x,y]=pos(e);st.loc={id:N.rid(6),all:enc(x)+enc(y),sent:0,w:st.w||6,lx:x,ly:y};paint(el);clearInterval(st.fl);st.fl=setInterval(flush,180)});
 cv.addEventListener("pointermove",e=>{if(!down)return;if(!can()){down=false;return}const st=el._b,L=st.loc;if(!L)return;const[x,y]=pos(e);if(Math.hypot(x-L.lx,y-L.ly)<18)return;L.lx=x;L.ly=y;L.all+=enc(x)+enc(y);
  const c=cv.getContext("2d");const W=cv.width,H=cv.height;const pts=L.all;const k=pts.length-8;if(k>=0){c.strokeStyle=st.v.pl[st.v.me].c;c.lineWidth=L.w*W/800;c.lineCap="round";c.beginPath();c.moveTo(dec2(pts,k)/4095*W,dec2(pts,k+2)/4095*H);c.lineTo(x/4095*W,y/4095*H);c.stroke()}});
 const up=()=>{if(!down)return;down=false;const st=el._b;flush();clearInterval(st.fl);setTimeout(()=>{if(st.loc&&st.loc.sent>=st.loc.all.length)st.loc=null},400)};
 cv.addEventListener("pointerup",up);cv.addEventListener("pointercancel",up);cv.addEventListener("pointerleave",up)}
})();
