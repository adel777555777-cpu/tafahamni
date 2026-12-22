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
/* p51: مكافآت مستقلة لكل مرحلة: تصويت صح +50 لكل مصوّت، تخمين صح +100 للمتخفي، تضليل +50 لصاحب الخيار الغلط المختار */
const PAY={vote:50,guess:100,fool:50};
const DUR={role:5500,turnGap:900,vres:5500,opts:25000,guess:15000,rev:8000,next:4000};
const NRM=t=>String(t||"").toLowerCase().replace(/[\u064B-\u0652\u0670\u0640]/g,"").replace(/[أإآٱ]/g,"ا").replace(/ة/g,"ه").replace(/ى/g,"ي").replace(/\s+/g," ").trim();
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
 how:"لعبة رسم وخداع للوضع الفردي (3 أو 4 لاعبين). <b>الفئة للجميع</b>، و<b>الكلمة للجميع إلا لاعب واحد</b> برا السالفة. كل لاعب يرسم <b>تلميح</b> على لوحة وحدة بالتناوب (دورتين)، بعدين تتناقشون وتصوتون بالسر على المتخفي. إذا انكشف يقدر يفوز إذا خمّن الكلمة. كل من صوّت صح ياخذ <b>$50</b>. بعدها كل واحد يعرف الكلمة يكتب <b>خيار مضلل</b>، والمتخفي يختار الكلمة من الخيارات: إذا صابها ياخذ <b>$100</b>، وإذا اختار خيار غلط ياخذ <b>صاحب الخيار $50</b>.",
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
  const after=["vres","opts","guess"].includes(G.ph)||rv;
  if(after){v.imp=imp;v.votes=G.vote.slice();v.payV=G.payV.slice()}
  if(G.ph==="opts"){v.nOpt=G.pl.filter((_,i)=>i!==imp&&G.ow[i]!=null).length;v.nNeed=G.pl.length-1;if(me>=0&&me!==imp)v.myOpt=G.ow[me]!=null?G.ow[me]:null}
  if(G.ph==="guess"&&me===imp)v.opts=G.opts.map(o=>o.t);
  if(G.ph==="guess")v.nopts=G.opts.length;
  if(rv){v.word=G.word;v.res=G.res;v.gp=G.gp;v.pay=G.pay.slice();v.payG=G.payG.slice();v.ropts=G.opts.map(o=>({t:o.t,ok:o.ok?1:0,by:o.by}))}
  if(G.ph==="over")v.final=1;
  if(host){const c=[];
   if(G.ph==="draw")c.push({c:"skip",t:"⏭ أنهِ الدور",ghost:true});
   if(G.ph==="draw"||G.ph==="disc"||G.ph==="vote"||G.ph==="opts"||G.ph==="guess"){c.push({c:"addt",t:"⏱ زد 10 ثواني",ghost:true});c.push({c:"subt",t:"⏱ نقّص 5 ثواني",ghost:true})}
   if(G.ph==="draw")c.push({c:"todisc",t:"💬 انتقل للنقاش",ghost:true,manual:true,ask:"أكيد؟ باقي أدوار رسم ما خلصت"});
   if(G.ph==="disc")c.push({c:"tovote",t:"🗳 ابدأ التصويت",ghost:true});
   if(G.ph!=="over"&&G.ph!=="rev"&&G.ph!=="next")c.push({c:"redo",t:"🔁 أعد الجولة (كلمة جديدة)",ghost:true,manual:true,ask:"تنلغي هذي الجولة بدون مكافأة وتبدأ جولة جديدة"});
   if(G.ph!=="over")c.push({c:"cancel",t:"⛔ أنهِ اللعبة",ghost:true,manual:true,ask:"أكيد؟ الجولة الحالية تنلغي بدون مكافأة"});
   v.ctl=c;v.status=G.pl.map((pid,i)=>({pid,sd:G.sd[i],r:G.ph==="draw"&&v.cur===i?"يرسم الحين":"",x:G.ph==="vote"?(G.vote[i]!=null?"صوّت ✓":"يفكر…"):G.ph==="opts"?(i===G.imp?"ينتظر الخيارات":G.ow[i]!=null?"كتب خياره ✓":"يكتب…"):G.ph==="guess"?(i===G.imp?"يختار الكلمة…":""):"",ok:(G.ph==="vote"&&G.vote[i]!=null)||(G.ph==="opts"&&G.ow[i]!=null),now:G.ph==="draw"&&v.cur===i}))}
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
  if(a==="opt"){if(G.ph!=="opts")return"وقت كتابة الخيارات خلص";if(i===G.imp)return"";if(G.ow[i]!=null)return"أرسلت خيارك";
   const t=String(d||"").replace(/[<>]/g,"").replace(/\s+/g," ").trim().slice(0,24);if(!t)return"اكتب خيار";
   if(NRM(t)===NRM(G.word))return"هذي الكلمة نفسها! اكتب خيار يضلله";
   if(G.ow.some(x=>x!=null&&NRM(x)===NRM(t)))return"أحد كتب نفس الخيار، اكتب غيره";
   G.ow[i]=t;if(G.pl.every((_,k)=>k===G.imp||G.ow[k]!=null||!ctx.online(G.pl[k])))toGuess(G,ctx);return true}
  if(a==="guess"){if(G.ph!=="guess"||i!==G.imp)return"";if(G.gp!=null)return"";const k=+d;if(!(k>=0&&k<G.opts.length))return"";G.gp=k;finish(G,ctx);return true}
  return""},

 ctl(G,c,d,ctx){const now=ctx.now();
  if(c==="addt"&&["draw","disc","vote","opts","guess"].includes(G.ph)){G.dl+=10000;G.x++;return true}
  if(c==="subt"&&["draw","disc","vote","opts","guess"].includes(G.ph)){G.dl=Math.max(now+1000,G.dl-5000);G.x++;return true}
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
  if(G.ph==="vres"){toOpts(G,ctx);return true}
  if(G.ph==="opts"){toGuess(G,ctx);return true}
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
 Object.assign(G,{cat,word,imp,ord:shuf(G.pl.map((_,i)=>i)),step:0,sk:[],npts:0,vote:G.pl.map(()=>null),sus:-1,gp:null,opts:[],ow:G.pl.map(()=>null),res:"",pay:G.pl.map(()=>0),payV:G.pl.map(()=>0),payG:G.pl.map(()=>0),ph:"role",at:now,dl:now+DUR.role,drew:0,cx:0})}
/* مكافأة لمرة وحدة (مفتاح ثابت يمنع التكرار مع إعادة الضغط أو التحديث) */
function award(G,ctx,i,amt,k,lab){if(amt<=0)return;if(ctx.add(G.sd[i],amt,lab,`bra:${G.gid}:${G.rd}:${k}:${i}`)){G.tot[i]+=amt;G.pay[i]+=amt}}
function nextTurn(G,ctx){const now=ctx.now();G.step++;G.drew=0;
 if(G.step>=G.ord.length*2){toDisc(G,ctx);return}
 G.at=now;G.dl=now+G.dt}
function toDisc(G,ctx){G.ph="disc";G.at=ctx.now();G.dl=ctx.now()+G.ds}
function toVote(G,ctx){G.ph="vote";G.at=ctx.now();G.dl=ctx.now()+G.vt}
/* إغلاق التصويت: كل مصوّت صح ياخذ +50 لحاله (بدون أغلبية) */
function closeVote(G,ctx){if(G.ph!=="vote")return;const cnt=G.pl.map(()=>0);G.vote.forEach(j=>{if(j!=null)cnt[j]++});const mx=Math.max(...cnt);
 const top=cnt.map((c,i)=>c===mx?i:-1).filter(i=>i>=0);G.sus=mx>0&&top.length===1?top[0]:-1;
 G.vote.forEach((j,i)=>{if(i!==G.imp&&j===G.imp){G.payV[i]=PAY.vote;award(G,ctx,i,PAY.vote,"v","برا اللوحة: تصويت صحيح")}});
 G.ph="vres";G.at=ctx.now();G.dl=ctx.now()+DUR.vres}
function toOpts(G,ctx){G.ph="opts";G.at=ctx.now();G.dl=ctx.now()+DUR.opts}
/* الخيارات: خيار من كل لاعب يعرف الكلمة + الكلمة الصحيحة، بدون تكرار وبترتيب عشوائي */
function toGuess(G,ctx){if(G.ph!=="opts")return;const seen=new Set([NRM(G.word)]);const L=[{t:G.word,ok:1,by:-1}];
 G.ow.forEach((t,i)=>{if(t==null||i===G.imp)return;const k=NRM(t);if(seen.has(k))return;seen.add(k);L.push({t,ok:0,by:i})});
 /* لو الخيارات قليلة (أحد ما كتب) نكمل من نفس الفئة بدون صاحب */
 const extra=shuf(BANK[G.cat].filter(w=>!seen.has(NRM(w))));while(L.length<Math.min(4,G.pl.length)&&extra.length){const w=extra.shift();seen.add(NRM(w));L.push({t:w,ok:0,by:-1})}
 G.opts=shuf(L);G.ph="guess";G.at=ctx.now();G.dl=ctx.now()+DUR.guess}
function finish(G,ctx){if(G.ph!=="guess")return;const now=ctx.now();const o=G.gp!=null?G.opts[G.gp]:null;
 if(o&&o.ok){G.res="guess";G.payG[G.imp]=PAY.guess;award(G,ctx,G.imp,PAY.guess,"g","برا اللوحة: تخمين صحيح")}
 else if(o){G.res="fooled";if(o.by>=0){G.payG[o.by]=PAY.fool;award(G,ctx,o.by,PAY.fool,"f","برا اللوحة: ضلّل المتخفي")}}
 else G.res="none";
 G.hist.push({rd:G.rd,imp:G.imp,res:G.res});G.ph="rev";G.at=now;G.dl=now+DUR.rev}

/* ---------------------------------------------------------------- العرض */
const ROLE={imp:"أنت برا السالفة 🕵️",in:"أنت داخل السالفة ✏️"};
function draw(cv,sk,extra){const c=cv.getContext("2d");const W=cv.width,H=cv.height;c.clearRect(0,0,W,H);c.fillStyle="#fff";c.fillRect(0,0,W,H);c.lineCap="round";c.lineJoin="round";
 const one=(p,w,col)=>{if(p.length<4)return;c.strokeStyle=col;c.lineWidth=w*W/800;c.beginPath();for(let i=0;i<p.length;i+=4){const x=dec2(p,i)/4095*W,y=dec2(p,i+2)/4095*H;i?c.lineTo(x,y):c.moveTo(x,y)}if(p.length===4){const x=dec2(p,0)/4095*W,y=dec2(p,2)/4095*H;c.lineTo(x+.1,y+.1)}c.stroke()};
 sk.forEach(s=>one(s[0],s[1],s[2]));if(extra)one(extra.p,extra.w,extra.c)}
function phTitle(v){const P=i=>v.pl[i]?v.pl[i].nm:"";
 switch(v.ph){case"role":return"توزيع الأدوار…";case"draw":if(v.wait)return`${P(v.cur)} انقطع… ننتظره يرجع`;return v.cur===v.me?"دورك! ارسم تلميح بدون حروف أو أرقام":`${P(v.cur)} يرسم الحين`;
  case"disc":return"نقاش! مين برا السالفة؟";case"vote":return"صوّت بالسر على المتخفي";
  case"vres":return"نتيجة التصويت 🗳";
  case"opts":return v.me===v.imp?"الباقين يكتبون خيارات… استعد تخمّن":"اكتب خيار يضلل المتخفي";
  case"guess":return v.me===v.imp?"وش الكلمة؟ اختر وحدة":`${P(v.imp)} يحاول يخمّن الكلمة…`;
  case"rev":return v.res==="guess"?"المتخفي عرف الكلمة! 🎯":v.res==="fooled"?"انخدع المتخفي! 😈":"خلص الوقت بدون تخمين";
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
   if(k==="hw"){S.hw=!S.hw;paint(el);return}});
  el.addEventListener("submit",e=>{const f=e.target.closest(".bra-of");if(!f)return;e.preventDefault();const i=f.querySelector("input"),t=i.value.trim();if(!t)return;el._b.api.send("opt",t);try{el._b.api.sfx.lock&&el._b.api.sfx.lock()}catch(_){}})}
 paint(el);tickUI(el);
 /* أصوات المراحل مرة وحدة لكل مرحلة */
 const pk=v.rd+v.ph+(v.ph==="draw"?v.step:"");if(st.pk!==pk){const old=st.pk;st.pk=pk;if(old){const S=api.sfx||{};try{
  if(v.ph==="role")(S.card||S.click).call(S);
  else if(v.ph==="draw"&&v.cur===v.me)(S.start||S.click).call(S);
  else if(v.ph==="draw")S.pop&&S.pop(v.step);
  else if(v.ph==="vote")(S.suspense||S.tick).call(S);
  else if(v.ph==="vres"){const ok=v.me>=0&&v.me!==v.imp&&v.votes&&v.votes[v.me]===v.imp;(ok?(S.cash||S.ok):S.reveal||S.click).call(S)}
  else if(v.ph==="opts")(S.open||S.click).call(S);
  else if(v.ph==="rev"){const won=v.me>=0&&v.payG&&v.payG[v.me]>0;(won?S.win:v.res==="guess"?S.ok:(S.betray||S.no)).call(S);if(won&&window.confetti)try{confetti()}catch(_){}}}catch(_){}}}}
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
 else if(v.ph==="vres"){const ip=v.pl[v.imp]||{};const ok=[],no=[];v.pl.forEach((p,i)=>{if(i===v.imp)return;(v.votes[i]===v.imp?ok:no).push(p)});
  ov=`<div class="bra-rev bra-vres"><div class="bra-rc"><img src="${AVS(ip.av)}" alt=""></div><b>${esc(ip.nm||"")} هو برا السالفة 🕵️</b>
  <div class="bra-vrl"><div class="ok"><h4>✓ صوّتوا صح</h4>${ok.length?ok.map(p=>`<span style="--pc:${p.c}"><img src="${AVS(p.av)}" alt="">${esc(p.nm)} <em>${G$(PAY.vote)}</em></span>`).join(""):"<small>ولا أحد</small>"}</div>
  <div class="no"><h4>✗ صوّتوا غلط</h4>${no.length?no.map(p=>`<span style="--pc:${p.c}"><img src="${AVS(p.av)}" alt="">${esc(p.nm)} <em>$0</em></span>`).join(""):"<small>ولا أحد</small>"}</div></div>
  <small>بعدها: الباقين يكتبون خيارات، و${esc(ip.nm||"")} يحاول يخمّن الكلمة</small></div>`}
 else if(v.ph==="opts"&&me>=0&&me!==v.imp){ov=v.myOpt!=null?`<div class="bra-vote"><h3>✓ أرسلت خيارك</h3><p>«${esc(v.myOpt)}»</p><p>${n(v.nOpt)} من ${n(v.nNeed)} أرسلوا خياراتهم…</p></div>`
   :`<div class="bra-vote"><h3>اكتب خيار يضلل المتخفي</h3><p class="muted">الكلمة: <b>${esc(v.word||"")}</b> · اكتب كلمة ثانية من نفس الفئة توهمه. لو اختارها تاخذ <b>${G$(PAY.fool)}</b></p><form class="bra-of" data-of="1"><input name="o" maxlength="24" autocomplete="off" placeholder="خيارك المضلل…" dir="auto"><button type="submit" class="btn">إرسال ✓</button></form><small>${n(v.nOpt)} من ${n(v.nNeed)} أرسلوا</small></div>`}
 else if(v.ph==="opts")ov=`<div class="bra-vote"><h3>${me===v.imp?"الباقين يكتبون خيارات مضللة…":"كتابة الخيارات…"}</h3><p>${n(v.nOpt)} من ${n(v.nNeed)} أرسلوا خياراتهم</p>${me===v.imp?`<small>بعدها تختار الكلمة الصحيحة: صبتها؟ تاخذ ${G$(PAY.guess)}</small>`:""}</div>`;
 else if(v.ph==="guess"&&v.opts)ov=`<div class="bra-vote"><h3>وش الكلمة الصحيحة؟</h3><p class="muted">الفئة: ${esc(v.cat)} · اختيار واحد بس</p><div class="bra-gs">${v.opts.map((w,k)=>`<button type="button" class="btn" data-b="guess" data-v="${k}">${esc(w)}</button>`).join("")}</div></div>`;
 else if(v.ph==="guess")ov=`<div class="bra-vote"><h3>${esc(v.pl[v.imp]?v.pl[v.imp].nm:"")} يختار الكلمة…</h3><p>${n(v.nopts||0)} خيارات قدامه</p></div>`;
 else if(v.ph==="rev"||v.ph==="next"){const ip=v.pl[v.imp]||{};const ch=v.gp!=null&&v.ropts?v.ropts[v.gp]:null;const owner=ch&&ch.by>=0?v.pl[ch.by]:null;
  const line=v.res==="guess"?`اختار «${esc(ch.t)}» ✓ وعرف الكلمة!`:v.res==="fooled"?`اختار «${esc(ch.t)}» ✗${owner?` · خيار ${esc(owner.nm)}`:""}`:"خلص الوقت وما اختار";
  const rows=v.pl.map((p,i)=>`<tr style="--pc:${p.c}"><th><img src="${AVS(p.av)}" alt="">${esc(p.nm)}${i===v.imp?" 🕵️":""}</th><td>${v.payV[i]?G$(v.payV[i]):"$0"}</td><td>${v.payG[i]?G$(v.payG[i]):"$0"}</td><td><b>${v.pay[i]?G$(v.pay[i]):"$0"}</b></td></tr>`).join("");
  ov=`<div class="bra-rev"><b>${esc(ip.nm||"")} كان برا السالفة</b><p>الكلمة: <strong>${esc(v.word||"")}</strong></p><p class="bra-rr">${line}</p><table class="bra-pt"><thead><tr><th>اللاعب</th><th>التصويت</th><th>التخمين</th><th>المجموع</th></tr></thead><tbody>${rows}</tbody></table>${v.ph==="next"?`<small>الجولة الجاية بعد شوي…</small>`:""}</div>`}
 else if(v.ph==="over"){ov=`<div class="bra-rev"><b>انتهت برا اللوحة!</b><div class="bra-tot">${v.pl.map(p=>`<span style="--pc:${p.c}"><img src="${AVS(p.av)}" alt="">${esc(p.nm)} <b>${M$(p.tot)}</b></span>`).join("")}</div><small class="muted">الهوست يعتمد النتيجة وينتقل للعبة الجاية</small></div>`}
 const BD=el.querySelector(".bra-board");if(BD)BD.classList.toggle("big",["vres","opts","guess","rev","next","over"].includes(v.ph));
 const O=el.querySelector(".bra-ov");if(O._h!==ov){const oi=O.querySelector(".bra-of input");const keep=oi?oi.value:"";const foc=oi&&document.activeElement===oi;O._h=ov;O.innerHTML=ov;O.hidden=!ov;const ni=O.querySelector(".bra-of input");if(ni&&keep){ni.value=keep;if(foc)ni.focus()}}
 /* الأدوات */
 let tl="";
 if(v.ph==="draw"&&v.cur===me){const w=st.w||6;tl=`<div class="bra-tl"><span class="bra-sw" style="--pc:${v.pl[me].c}"></span>${[3,6,10].map(x=>`<button type="button" class="bra-wb${w===x?" on":""}" data-b="w" data-v="${x}" aria-label="حجم ${x}"><i style="width:${x+2}px;height:${x+2}px"></i></button>`).join("")}<button type="button" class="btn ghost" data-b="undo">↶ تراجع</button><button type="button" class="btn" data-b="done">✓ إنهاء دوري</button></div>`}
 else if(v.ph==="draw")tl=`<p class="muted bra-wt">✏️ انتظر دورك… راقب الرسمات زين</p>`;
 else if(v.ph==="disc")tl=`<p class="bra-wt">💬 تناقشوا بالصوت: مين رسمته ما تمشي مع الكلمة؟</p>`;
 const T=el.querySelector(".bra-tools");if(T._h!==tl){T._h=tl;T.innerHTML=tl}}
function tickUI(el){clearInterval(el._ti);const run=()=>{const st=el._b;if(!st||!el.isConnected){clearInterval(el._ti);return}const v=st.v,api=st.api;
  const t=el.querySelector("[data-tm] b");if(t){const live=["role","draw","disc","vote","vres","opts","guess"].includes(v.ph);const s=live?Math.max(0,Math.ceil((v.dl-api.now())/1000)):0;t.textContent=live?String(s):"—";t.parentNode.classList.toggle("hot",live&&s<=3);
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
