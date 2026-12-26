/* =====================================================================
   اللعبة الثامنة: المزايدة على قدرة الزميل («راهن عن خويك»)
   في كل فريق مراهِن ومجيب (تتبدّل الأدوار كل جولة). المراهِنان يشوفون السؤال
   بالسر على أجهزتهم ويزوّدون بالتناوب، والرقم الأعلى هو الرهان، لين واحد يقول
   «خلّه يجرّب». بعدها مجيب صاحب الرهان الأعلى يشوف الرقم المطلوب، وأول ما يبدأ
   التحدي يظهر له السؤال والوقت يمشي من الخادم. الهوست يحكم الإجابات.
   نجح ← نقاط الرهان لفريقه، فشل ← تروح للفريق الثاني (القاعدة الأصلية).
   ===================================================================== */
(function(){
"use strict";
/* r102: المبالغ بالدولار */
const M$=p=>{const T=window.TFH_MONEY;const r=T?T.rate("bet"):1;const v=Math.round(Math.abs(+p||0)*r);return T?T.fmt(v):String(v)};
const N=window.NET,X=window.TFH;if(!N||!X||!X.BQ)return;
const {esc,n,TC,teamName,sleep}=N;
const BQ=X.BQ,MAXB=20,CD=3500;
const norm=s=>String(s||"").trim().toLowerCase().replace(/[ً-ْـ]/g,"").replace(/[أإآ]/g,"ا").replace(/ة/g,"ه").replace(/ى/g,"ي").replace(/^ال/,"").replace(/\s+/g," ");
function pool(ctx,t){const all=ctx.team(t);const on=all.filter(p=>ctx.online(p.pid));return(on.length>=2?on:all).map(p=>p.pid)}
function roles(G,ctx){G.rb=[0,0];G.ra=[0,0];for(const t of [0,1]){const L=pool(ctx,t);G.rb[t]=L[G.rn%L.length]||null;G.ra[t]=L[(G.rn+1)%L.length]||null}G.one=G.rb.every((p,t)=>p===G.ra[t])?1:0}
function newQ(G){G.qi=(G.qi||0)+1;G.q=BQ[G.deck[(G.qi-1)%G.deck.length]]}
function newRound(G,ctx,keepRoles){G.ri=N.rid(6);newQ(G);if(!keepRoles)roles(G,ctx);G.bt=(G.first+G.rn)%2;G.holder=-1;G.bid=0;G.bids=[0,0];G.hist=[];G.ph="bid";G.run=null;G.al=[];G.applied=[];G.ok=null}
const cnt=G=>G.al.filter(a=>a.ok===true).length;
function finish(G,ctx,ok){if(G.ph!=="run")return;G.ph="res";G.ok=ok;const t=ok?G.holder:1-G.holder;
 if(ctx.add(t,G.bid,ok?`نجح الرهان (${G.bid})`:`فشل رهان ${teamName(G.holder)} (${G.bid})`,`bt:${G.ri}`))G.applied=[[t,G.bid]];
 ctx.log(ok?`✓ ${ctx.pname(G.ra[G.holder])} وصل ${cnt(G)} من ${G.bid}`:`✗ ${ctx.pname(G.ra[G.holder])} ذكر ${cnt(G)} من ${G.bid}`,"sys")}
function qText(G){return G.one?`${G.q}: كم تقدر تذكر في ${n(G.T)} ثانية؟`:`${G.q}: كم يقدر خويك يذكر في ${n(G.T)} ثانية؟`}
function phaseText(G){const r=`الجولة ${n(G.rn+1)} من ${n(G.N)}`;
 return{bid:`${r} · المزايدة`,go:`${r} · ${teamName(G.holder)} يجرّبون`,cd:`${r} · استعداد`,run:`${r} · التحدي`,res:`${r} · النتيجة`,over:"انتهت اللعبة"}[G.ph]||""}

N.reg({
 id:"bet",title:"المزايدة على قدرة الزميل",skin:"gx-bet",
 how:"في كل فريق <b>مراهِن</b> و<b>مجيب</b>، والأدوار تتبدّل كل جولة. المراهِنان يشوفون السؤال بالسر على أجهزتهم (مثل «ماركات سيارات: كم يقدر خويك يذكر في ٣٠ ثانية؟») ويزوّدون بالتناوب، لين واحد يقول «خلّه يجرّب». <b>المجيب ما يشوف السؤال</b>، يشوف الأرقام بس، والسؤال يظهر له أول ما يبدأ التحدي. نجح ← نقاط الرهان لفريقه، فشل ← تروح للفريق الثاني.",
 defaults:()=>({N:6,T:30,first:0}),
 setupHTML(o){const seg=(k,vals,lab,fmt)=>`<div class="nx-opts"><b>${lab}</b><div class="seg2">${vals.map(v=>`<button type="button" data-nx="opt" data-k="${k}" data-v="${v}" aria-pressed="${o[k]===v}">${fmt(v)}</button>`).join("")}</div></div>`;
  return seg("N",[2,4,6,8],"عدد الجولات",v=>`${n(v)} جولات`)+seg("T",[20,30,45,60],"وقت المجيب",v=>`${n(v)} ثانية`)+seg("first",[0,1],"مين يبدأ المزايدة؟",v=>esc(teamName(v)))},
 check(ctx){for(const t of [0,1])if(!ctx.team(t).length)return`${teamName(t)} يحتاج لاعب واحد على الأقل`;return""},
 init(ctx,o){const deck=BQ.map((_,i)=>i);for(let i=deck.length-1;i>0;i--){const j=Math.floor(Math.random()*(i+1));[deck[i],deck[j]]=[deck[j],deck[i]]}
  const G={N:[2,4,6,8].includes(+o.N)?+o.N:6,T:[20,30,45,60].includes(+o.T)?+o.T:30,first:+o.first?1:0,rn:0,deck,qi:0};newRound(G,ctx);return G},
 view(G,who,ctx){const host=who.role==="host",pl=who.role==="player";
  const H=G.holder,isB=pl&&(G.rb[0]===who.pid||G.rb[1]===who.pid),myT=pl?who.side:null;
  const base={ph:G.ph,ri:G.ri,rn:G.rn,N:G.N,T:G.T,bt:G.bt,holder:H,bid:G.bid,bids:G.bids.slice(),hist:G.hist.slice(-14).map(h=>({t:h.t,v:h.v})),phase:phaseText(G),
   rb:G.rb.map(p=>({pid:p,nm:ctx.pname(p),on:ctx.online(p)})),ra:G.ra.map(p=>({pid:p,nm:ctx.pname(p),on:ctx.online(p)})),turn:G.ph==="bid"?G.bt:H>=0&&G.ph!=="over"?H:undefined};
  base.mr=pl?(G.rb[myT]===who.pid?"b":G.ra[myT]===who.pid?"a":""):"";
  /* the question: host + the two bettors while bidding/before the start; everyone once the challenge runs */
  const open=G.ph==="run"||G.ph==="res"||G.ph==="over";
  const isA=pl&&!G.one&&(G.ra[0]===who.pid||G.ra[1]===who.pid);
  /* everyone sees the auction and the question, except the two answerers (they find out when their challenge starts) */
  if(host||open||(!isA&&(G.ph==="bid"||G.ph==="go"||G.ph==="cd")))base.q=G.q?qText(G):"";
  if(G.ph==="bid"&&pl&&G.rb[G.bt]===who.pid){base.can="bid";base.canPass=H>=0&&H!==G.bt}
  if(G.ph==="go"&&pl&&G.ra[H]===who.pid)base.can="ready";
  if(G.ph==="run"&&pl&&G.ra[H]===who.pid)base.can="ans";
  if(G.run)base.run={at:G.run.at,end:G.run.end,left:G.run.left,paused:!!G.run.left};
  if(open||G.ph==="cd")base.al=G.al.map(a=>({x:a.x,ok:a.ok,o:a.o?1:0}));
  base.cnt=cnt(G);base.one=G.one;
  /* الخصم يحكم الإجابات من جهازه */
  base.jd=G.ph==="run"&&pl&&myT!==H?1:0;
  if(G.ph==="res"){base.ok=G.ok;base.last=G.rn>=G.N-1}
  if(G.ph==="over")base.final=true;
  if(host){const st=[];for(const t of [0,1]){st.push({pid:G.rb[t],sd:t,r:"المراهِن",x:G.ph==="bid"?(G.bt===t?"دوره يزوّد":G.bids[t]?`راهن ${n(G.bids[t])}`:"ينتظر"):G.bids[t]?`آخر رهان ${n(G.bids[t])}`:"—",now:G.ph==="bid"&&G.bt===t});
    st.push({pid:G.ra[t],sd:t,r:"المجيب",x:H===t&&(G.ph==="go")?"دوره، بانتظار يبدأ":H===t&&G.ph==="run"?`يجاوب ${n(cnt(G))}/${n(G.bid)}`:H===t&&G.ph==="res"?(G.ok?"نجح ✓":"ما لحق"):"ما يدري عن السؤال",now:H===t&&(G.ph==="go"||G.ph==="run"),ok:H===t&&G.ph==="res"&&G.ok})}
   base.status=st.filter(s=>s.pid);
   base.secret=`<p>السؤال: <b>${esc(qText(G))}</b></p>`;
   base.ctl=G.ph==="bid"?[{c:"skipq",t:"🔀 سؤال ثاني",ghost:true},{c:"swap",t:"⇄ بدّل المراهِن والمجيب (بسؤال جديد)",ghost:true}]
    :G.ph==="go"?[{c:"start",t:"▶ ابدأ التحدي"}]
    :G.ph==="run"?[{c:"oral",t:"✓ +١ إجابة صحيحة"},{c:"unoral",t:"↶ تراجع عن آخر إجابة",ghost:true,off:!G.al.some(a=>a.ok===true)},{c:"stop",t:"⏹ أنهِ الوقت الآن",ghost:true}]
    :G.ph==="res"?[{c:"next",t:base.last?"🏁 اعرض النتيجة النهائية":"⏭ الجولة التالية"}]:[]}
  return base},
 act(G,who,a,d,ctx){const t=who.side;if(t!==0&&t!==1)return"المتفرج ما يقدر يلعب";const now=ctx.now();
  if(G.ph==="bid"){if(G.rb[t]!==who.pid)return G.ra[t]===who.pid?"أنت المجيب هالجولة، تابع الأرقام بس":"مو دورك";if(G.bt!==t)return"مو دورك، ينتظر رد الفريق الثاني";
   if(a==="bid"){const v=Math.floor(+d);if(!(v>=1&&v<=MAXB))return"";if(v<=G.bid)return`لازم أعلى من ${n(G.bid)}`;G.bids[t]=v;G.holder=t;G.bid=v;G.hist.push({t,v,at:now});G.bt=1-t;ctx.log(`${who.name} راهن على ${v}`,"act");return true}
   if(a==="pass"){if(G.holder<0||G.holder===t)return"لازم أحد يراهن أول";G.ph="go";ctx.log(`${who.name}: خلّه يجرّب (${G.bid})`,"act");return true}
   return""}
  if(G.ph==="go"&&a==="ready"){if(G.ra[G.holder]!==who.pid)return"مو دورك";G.ph="cd";G.run={at:now+CD};return true}
  if(G.ph==="run"&&a==="jd"){if(t===G.holder)return"الخصم هو اللي يحكم";const x=G.al[+(d&&d.i)];if(!x)return"";x.ok=!!d.ok;if(cnt(G)>=G.bid)finish(G,ctx,true);return true}
  if(G.ph==="run"&&a==="ans"){if(G.ra[G.holder]!==who.pid)return"مو دورك";const x=String(d||"").trim().slice(0,40);if(!x)return"";if(G.al.length>=80)return"";
   if(G.al.some(y=>norm(y.x)===norm(x)))return"ذكرتها قبل";G.al.push({x,ok:null});return true}
  return"مو وقت هذا الإجراء"},
 ctl(G,c,d,ctx){const now=ctx.now();
  if(G.ph==="bid"&&c==="skipq"){newQ(G);G.bt=(G.first+G.rn)%2;G.holder=-1;G.bid=0;G.bids=[0,0];G.hist=[];ctx.log("الهوست غيّر السؤال","sys");return true}
  if(G.ph==="bid"&&c==="swap"){[G.rb,G.ra]=[G.ra,G.rb];newRound(G,ctx,true);ctx.log("الهوست بدّل المراهِن والمجيب","sys");return true}
  if(G.ph==="go"&&c==="start"){G.ph="cd";G.run={at:now+CD};return true}
  if(G.ph==="run"){
   if(c==="oral"){G.al.push({x:"إجابة شفهية",ok:true,o:1});if(cnt(G)>=G.bid)finish(G,ctx,true);return true}
   if(c==="unoral"){for(let i=G.al.length-1;i>=0;i--)if(G.al[i].ok===true){if(G.al[i].o)G.al.splice(i,1);else G.al[i].ok=false;break}return true}
   if(c==="judge"&&d){const i=+d.i,x=G.al[i];if(!x)return"";x.ok=!!d.ok;if(cnt(G)>=G.bid)finish(G,ctx,true);return true}
   if(c==="stop"){finish(G,ctx,cnt(G)>=G.bid);return true}}
  if(c==="next"&&G.ph==="res"){if(G.rn>=G.N-1){G.ph="over";return true}G.rn++;newRound(G,ctx);return true}
  if(c==="redo"){(G.applied||[]).forEach(([t,p])=>ctx.add(t,-p,"إعادة الجولة: سحب مكافأتها"));newRound(G,ctx,true);ctx.log("الهوست أعاد الجولة بسؤال جديد","sys");return true}
  return""},
 onPause(G,p,ctx){const r=G.run,now=ctx.now();if(!r)return;
  if(G.ph==="run"){if(p){r.left=Math.max(0,r.end-now)}else if(r.left!=null){r.end=now+r.left;delete r.left}}
  if(G.ph==="cd"){if(p){r.left=Math.max(0,r.at-now)}else if(r.left!=null){r.at=now+r.left;delete r.left}}},
 tick(G,ctx){const now=ctx.now(),r=G.run;if(r&&r.left!=null)return false;
  if(G.ph==="cd"&&now>=r.at){G.ph="run";r.end=r.at+G.T*1000;ctx.log(`بدأ التحدي: ${ctx.pname(G.ra[G.holder])} يحتاج ${G.bid}`,"sys");return true}
  if(G.ph==="run"&&now>=r.end){/* هوست ولاعب: ما فيه حكم ثالث، فاللي ما رفضه الخصم ينحسب صح */if(window.TFM&&window.TFM.hostPlays)G.al.forEach(a=>{if(a.ok==null)a.ok=true});finish(G,ctx,cnt(G)>=G.bid);return true}
  return false},
 render(el,v,api){
  if(!v||v.ph==null){el.innerHTML='<div class="act"><p class="muted">…</p></div>';return}
  const st=el._st||(el._st={});st.v=v;st.api=api;bind(el);
  const key=v.ri+"|"+v.ph+"|"+(v.can||"")+"|"+(v.q?1:0);
  if(st.key!==key){const was=st.key;st.key=key;el.innerHTML=shell(v,api);st.h={};if(st.ri!==v.ri){st.ri=v.ri;st.lastBid=0;st.sent=null}
   if(v.ph==="cd")countdown(el,v,api);
   if(v.ph==="run"&&was&&was.split("|")[1]==="cd"){api.sfx.start?api.sfx.start():api.sfx.open&&api.sfx.open()}
   if(v.ph==="res"&&st.resFx!==v.ri){st.resFx=v.ri;if(api.now()-((v.run&&v.run.end)||0)<8000){v.ok?(api.sfx.win&&api.sfx.win(),window.confetti&&confetti()):(api.sfx.lose?api.sfx.lose():api.sfx.no&&api.sfx.no())}}
   if(v.final&&st.fin!==v.ri){st.fin=v.ri;api.sfx.win&&api.sfx.win()}}
  update(el,v,api,st)}
});

/* ---------------- rendering ---------------- */
function roleLine(v,api){const T=api.teamName;return`<div class="btx-roles">${[0,1].map(t=>`<div class="btx-tm" style="--tc:${TC[t]}"><b>${esc(T(t))}</b><span>💰 ${esc(v.rb[t].nm)}${v.rb[t].pid===api.me?" (أنت)":""}</span>${v.one?"":`<span>🎤 ${esc(v.ra[t].nm)}${v.ra[t].pid===api.me?" (أنت)":""}</span>`}</div>`).join("")}</div>`}
function qBox(v,api){
 if(v.q)return`<div class="btx-q${v.ph==="bid"||v.ph==="go"||v.ph==="cd"?" sec":""}">${v.ph==="bid"||v.ph==="go"||v.ph==="cd"?`<small>🔒 السؤال السري${api.host?" (يشوفه المراهِنان والهوست)":" (أنت والمراهِن الثاني والهوست بس)"}</small>`:""}<div class="bigq">${esc(v.q)}</div></div>`;
 const me=v.mr==="a";return`<div class="btx-q hid"><b>${me?"🙈 أنت المجيب: السؤال مخفي عنك":"🔒 السؤال سري عند المراهِنين"}</b><small>${me?"تابع الأرقام بس. السؤال يظهر لك أول ما يبدأ التحدي.":"يظهر للكل أول ما يبدأ التحدي."}</small></div>`}
function shell(v,api){const T=api.teamName,H=v.holder;
 const head=`<div class="whead"><span class="k">الجولة ${n(v.rn+1)} من ${n(v.N)}</span><div class="pot btx-pot"><b class="btx-pv">${H>=0?n(v.bid):"؟"}</b><span>${H>=0?`الرهان · ${esc(T(H))}`:"الرهان"}</span></div></div>`;
 if(v.final)return`<div class="btx"><div class="act"><h3 style="font-size:clamp(30px,6vw,52px)">انتهت اللعبة!</h3><p class="muted">الهوست يعتمد النتيجة وينتقل للعبة الجاية.</p></div></div>`;
 if(v.ph==="bid")return`<div class="btx">${head}${roleLine(v,api)}<div class="act">${qBox(v,api)}<h3 class="btx-turn"></h3>
  <div class="bsides">${[0,1].map(t=>`<div class="bside" data-s="${t}" style="--tc:${TC[t]}"><span>${esc(T(t))}</span><small>💰 ${esc(v.rb[t].nm)}</small><b>–</b><em></em></div>`).join("")}</div>
  ${v.can==="bid"?`<div class="nums btx-nums">${Array.from({length:MAXB},(_,i)=>i+1).map(x=>`<button type="button" class="nb" data-nb="${x}">${n(x)}</button>`).join("")}</div><button class="btn ghost btx-pass" type="button" data-btx="pass">خلّه يجرّب ✋</button>`:""}
  <div class="btx-hist"></div></div></div>`;
 if(v.ph==="go"||v.ph==="cd"){const me=v.can==="ready"||v.mr==="a"&&api.me===v.ra[H].pid;
  return`<div class="btx">${head}${roleLine(v,api)}<div class="act"><h3>${me?v.one?"دورك! ورّنا":"دورك! خويك راهن عليك":`${esc(v.ra[H].nm)} من ${esc(T(H))} يجرّب`}</h3>
  <div class="btx-tgt"><small>المطلوب</small><b>${n(v.bid)}</b><small>إجابات خلال ${n(v.T)} ثانية</small></div>
  ${v.ph==="cd"?`<div class="btx-cd" aria-live="assertive"></div>`:v.q&&!me?qBox(v,api):`<div class="btx-q hid"><b>${me&&v.one?"⏱ جهّز إجاباتك":me?"🎯 تعرف الرقم بس":"🔒 السؤال سري"}</b><small>${me&&v.one?"الوقت يبدأ أول ما تضغط، وخصمك يحكم إجاباتك.":me?"السؤال يظهر لك أول ما تضغط ابدأ، والوقت يبدأ مباشرة.":"يظهر للكل أول ما يبدأ التحدي."}</small></div>`}
  ${v.can==="ready"?`<button class="btn btx-go" type="button" data-btx="ready">أنا جاهز، ابدأ ${n(v.T)} ثانية ▶</button>`:v.ph==="go"?`<p class="muted">${api.host?"المجيب يبدأ من جهازه، أو ابدأ من لوحة التحكم.":"بانتظار المجيب يبدأ…"}</p>`:""}</div></div>`}
 if(v.ph==="run")return`<div class="btx">${head}<div class="act btx-run"><div class="btx-q open"><div class="bigq">${esc(v.q||"")}</div></div>
  <div class="btx-live"><div class="clock btx-clk">–</div><div class="btx-prog"><b class="btx-cn">0</b><small>من ${n(v.bid)}</small></div></div>
  <div class="ring"><i class="btx-ring"></i></div><div class="btx-bar"><i></i></div>
  ${v.can==="ans"?`<form class="btx-in"><input maxlength="40" placeholder="اكتب الإجابة واضغط إرسال (أو قلها بصوت عالي)" aria-label="إجابة" autocomplete="off" enterkeyhint="send"><button class="btn" type="submit">إرسال</button></form>`:""}
  ${api.host?`<div class="btx-hb"><button class="btn yes" type="button" data-btx="oral">✓ إجابة صحيحة +١</button><button class="btn ghost sm" type="button" data-btx="unoral">↶ تراجع</button></div>`:""}
  <div class="btx-al"></div></div></div>`;
 if(v.ph==="res")return`<div class="btx">${head}<div class="act btx-res ${v.ok?"ok":"no"}"><h3 class="btx-big">${v.ok?`نجح الرهان! +${M$(v.bid)} لـ ${esc(T(H))}`:`فشل الرهان! +${M$(v.bid)} لـ ${esc(T(1-H))}`}</h3>
  <p class="btx-sum">ذكر ${esc(v.ra[H].nm)} <b>${n(v.cnt)}</b> من <b>${n(v.bid)}</b></p><div class="btx-q open"><div class="bigq" style="font-size:clamp(20px,3.2vw,28px)">${esc(v.q||"")}</div></div><div class="btx-al"></div></div></div>`;
 return`<div class="btx"><div class="act"><p class="muted">…</p></div></div>`}
function update(el,v,api,st){const T=api.teamName,H=v.holder;
 /* pot: rising number */
 const pv=el.querySelector(".btx-pv");if(pv&&H>=0&&st.lastBid!==v.bid){const from=st.lastBid||0;st.lastBid=v.bid;if(from&&v.bid>from&&v.ph==="bid"){rise(pv,from,v.bid);api.sfx.coin?api.sfx.coin():api.sfx.pop&&api.sfx.pop(1)}else pv.textContent=n(v.bid)}
 if(v.ph==="bid"){
  const tu=el.querySelector(".btx-turn");const th=v.can==="bid"?(H<0?(v.one?"دورك تفتح المزايدة: كم تقدر تذكر؟":"دورك تفتح المزايدة: كم يقدر خويك يذكر؟"):"دورك! زوّد أو قل «خلّه يجرّب»"):v.mr==="a"?`المراهِنين يزوّدون عليك… دور ${esc(v.rb[v.bt].nm)}`:`دور ${esc(v.rb[v.bt].nm)} من ${esc(T(v.bt))} يزوّد`;if(tu._h!==th){tu._h=th;tu.innerHTML=th}
  el.querySelectorAll(".bside").forEach(b=>{const t=+b.dataset.s;b.classList.toggle("on",v.bt===t);b.classList.toggle("top",H===t);const bb=b.querySelector("b");const tx=v.bids[t]?n(v.bids[t]):"–";if(bb.textContent!==tx){bb.textContent=tx;bb.classList.remove("btx-up");void bb.offsetWidth;bb.classList.add("btx-up")}b.querySelector("em").textContent=H===t?"الرهان الأعلى":""});
  const sent=st.sent===v.hist.length+":"+v.ri;
  el.querySelectorAll(".btx-nums .nb").forEach(b=>{b.disabled=sent||+b.dataset.nb<=v.bid});
  const ps=el.querySelector(".btx-pass");if(ps)ps.disabled=sent||!v.canPass;
  const hs=el.querySelector(".btx-hist");const hh=v.hist.length?v.hist.map((h,i)=>`<span style="--tc:${TC[h.t]}"${i===v.hist.length-1?' class="last"':""}>${esc(v.rb[h.t].nm)} <b>${n(h.v)}</b></span>`).join("<i>←</i>"):'<small class="muted">ما فيه رهانات للحين</small>';if(hs._h!==hh){hs._h=hh;hs.innerHTML=hh}}
 if(v.ph==="run"||v.ph==="res"){
  const al=el.querySelector(".btx-al");const oral=(v.al||[]).filter(a=>a.o&&a.ok===true).length;const ah=(v.al||[]).map((a,i)=>a.o?"":`<span class="btx-a ${a.ok===true?"ok":a.ok===false?"no":"pend"}">${esc(a.x)}${(api.host||v.jd)&&v.ph==="run"?`<button type="button" data-j="${i}" data-ok="1" aria-label="صحيحة" title="صحيحة">✓</button><button type="button" data-j="${i}" data-ok="0" aria-label="خطأ" title="خطأ">✗</button>`:""}</span>`).join("")+(oral?`<span class="btx-a ok">🎤 إجابات شفهية × ${n(oral)}</span>`:"")||(v.ph==="run"?'<small class="muted">الإجابات تظهر هنا، والخصم أو الهوست يحكم عليها.</small>':"");
  if(al&&al._h!==ah){al._h=ah;al.innerHTML=ah}
  const cn=el.querySelector(".btx-cn");if(cn&&cn.textContent!==n(v.cnt)){const up=st.cn!=null&&v.cnt>st.cn;cn.textContent=n(v.cnt);if(up){cn.classList.remove("btx-up");void cn.offsetWidth;cn.classList.add("btx-up");api.sfx.ok&&api.sfx.ok()}}st.cn=v.cnt;
  const bar=el.querySelector(".btx-bar i");if(bar)bar.style.width=Math.min(100,v.cnt/Math.max(1,v.bid)*100)+"%"}
 if(v.ph==="run")clockLoop(el,v,api,st)}
function clockLoop(el,v,api,st){if(st.cl)return;st.cl=1;let last=-1;
 const step=()=>{if(!el.isConnected||!el._st||el._st.v.ph!=="run"){st.cl=0;return}const V=el._st.v,r=V.run||{};const tot=V.T*1000;
  const left=r.paused?r.left:Math.max(0,(r.end||0)-api.now());const s=Math.ceil(left/1000);
  const c=el.querySelector(".btx-clk");if(c){c.textContent=n(s);c.classList.toggle("low",s<=5)}const ri=el.querySelector(".btx-ring");if(ri)ri.style.width=Math.max(0,Math.min(100,left/tot*100))+"%";
  if(s!==last){if(last>0&&s<=5&&s>0&&!r.paused)api.sfx.tick&&api.sfx.tick();last=s}
  setTimeout(step,200)};step()}
async function countdown(el,v,api){const box=el.querySelector(".btx-cd");if(!box)return;const at=v.run&&v.run.at;
 for(;;){if(!box.isConnected)return;const V=el._st.v;const r=V.run||{};if(V.ph!=="cd")return;const left=r.paused?r.left:(r.at||at)-api.now();const s=Math.ceil(left/1000);
  const tx=s>0?n(s):"انطلق!";if(box.textContent!==tx){box.textContent=tx;box.classList.remove("on");void box.offsetWidth;box.classList.add("on");if(s>0)api.sfx.tick&&api.sfx.tick()}
  await sleep(120)}}
function rise(elm,from,to){const t0=performance.now(),D=520;elm.classList.remove("btx-up");void elm.offsetWidth;elm.classList.add("btx-up");
 const f=now=>{const k=Math.min(1,(now-t0)/D);elm.textContent=n(Math.round(from+(to-from)*(1-Math.pow(1-k,3))));if(k<1&&elm.isConnected)requestAnimationFrame(f)};requestAnimationFrame(f)}
function bind(el){if(el._btxB)return;el._btxB=1;
 el.addEventListener("click",e=>{const st=el._st;if(!st||!st.v)return;const v=st.v,api=st.api;
  const nb=e.target.closest(".btx-nums .nb");if(nb&&v.can==="bid"&&!nb.disabled){api.sfx.click&&api.sfx.click();api.send("bid",+nb.dataset.nb);const sk=st.sent=v.hist.length+":"+v.ri;setTimeout(()=>{if(st.sent===sk&&el.isConnected){st.sent=null;update(el,st.v,st.api,st)}},5000);el.querySelectorAll(".btx-nums .nb,.btx-pass").forEach(b=>b.disabled=true);nb.classList.add("btx-sel");return}
  const b=e.target.closest("[data-btx]");if(b){const k=b.dataset.btx;
   if(k==="pass"&&v.can==="bid"&&v.canPass){api.sfx.lockIn&&api.sfx.lockIn();api.send("pass",1);st.sent=v.hist.length+":"+v.ri;el.querySelectorAll(".btx-nums .nb,.btx-pass").forEach(x=>x.disabled=true);return}
   if(k==="ready"&&v.can==="ready"){api.sfx.start?api.sfx.start():api.sfx.click&&api.sfx.click();api.send("ready",1);b.disabled=true;return}
   if((k==="oral"||k==="unoral")&&api.host){api.ctl(k);return}}
  const j=e.target.closest("[data-j]");if(j&&(api.host||v.jd)){const q={i:+j.dataset.j,ok:j.dataset.ok==="1"};api.host?api.ctl("judge",q):api.send("jd",q);return}});
 el.addEventListener("submit",e=>{const f=e.target.closest(".btx-in");if(!f)return;e.preventDefault();const st=el._st;if(!st||st.v.can!=="ans")return;const i=f.querySelector("input");const x=i.value.trim();if(!x)return;st.api.send("ans",x);i.value="";i.focus()})}
})();
