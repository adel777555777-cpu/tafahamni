/* =====================================================================
   ثقة أم خيانة — مواجهة بين لاعبين اثنين، والباقين يتفرجون.
   كل لاعب يلف عجلة الأموال مرة وحدة، والمبلغين ينجمعون في خزنة مشتركة.
   يتفاوضون بالكلام، وبعدين كل واحد يختار بالسر: ثقة أو خيانة.
   ثقة + ثقة = الخزنة بالنص · خائن واحد = ياخذ الخزنة كاملة · خيانة + خيانة = تضيع.
   كل شي يتقرر عند الهوست (العجلة والقرارات)، والقرارات ما تطلع لأي جهاز قبل الكشف.
   ===================================================================== */
(function(){
"use strict";
const N=window.NET,X=window.TFH;if(!N||!X)return;
const {esc,n,TC,teamName}=N;
const ID="tob";
/* قيم العجلة (بالدولار) وأوزانها. كل القيم من مضاعفات 10 عشان نص الخزنة يطلع رقم صحيح */
const PRE={s:{t:"صغيرة",v:[10,20,30,50,100,250]},m:{t:"متوسطة",v:[10,20,50,100,200,500]},l:{t:"كبيرة",v:[20,50,100,200,400,1000]}};
const WTS=[25,25,20,15,10,5];
const SEGC=["#1f6bff","#18b45b","#7b3fe4","#e0a100","#e2365b","#ffb300"];
const DUR={enter:2600,spin:6000,collect:3200,rev:4600};
const DRAWT=8200;const SPIN_WAIT=12000,NEGS=[20,30,45],DECT=15000;
const M$=v=>{const T=window.TFH_MONEY;return T?T.fmt(v):"$"+Math.round(+v||0)};
const G$=v=>{const T=window.TFH_MONEY;return T?T.gain(v):(v>0?"+":"")+M$(v)};
const AVS=k=>/^[a-z]+$/.test(k||"")?`img/ui/av_${k}.webp`:"img/ui/av_potato.webp";
const rnd=()=>{try{const a=new Uint32Array(1);crypto.getRandomValues(a);return a[0]/4294967296}catch(e){return Math.random()}};
function pickW(w){const tot=w.reduce((a,b)=>a+b,0);let r=rnd()*tot;for(let i=0;i<w.length;i++){if((r-=w[i])<0)return i}return w.length-1}
function seatPlayers(ctx){const out=[];N.SD().forEach(t=>ctx.team(t).forEach(p=>{if(!p.manual)out.push(Object.assign({},p,{side:t}))}));return out}
function avOf(ctx,pid){let a="";N.SD().forEach(t=>ctx.team(t).forEach(p=>{if(p.pid===pid)a=p.av||""}));return a}
function ev(G,x){G.ev.push(x);if(G.ev.length>14)G.ev.shift()}
function bal(){try{const f=window.TFH_BAL;const b=f&&f();return Array.isArray(b)?b:null}catch(e){return null}}

N.reg({
 id:ID,title:"ثقة أم خيانة",skin:"tob-skin",
 how:"مواجهة بين <b>لاعبين اثنين</b> والباقين يتفرجون. كل لاعب يلف <b>عجلة الأموال</b> مرة وحدة، والمبلغين ينجمعون في <b>خزنة مشتركة</b>. تتفاوضون بالكلام، وبعدين كل واحد يختار <b>بالسر</b>: 🤝 ثقة أو 🗡️ خيانة.<br>ثقة + ثقة = الخزنة بينكم بالنص · خائن واحد = ياخذ الخزنة كاملة · خيانة + خيانة = تضيع على الاثنين.",
 defaults:()=>({wv:"m",neg:20}),
 setupHTML(o,ctx){const ind=N.MODE.md==="ind";const ps=ind?seatPlayers(ctx):[];
  const sel=(k,lab)=>`<label class="nx-sel"><span>${lab}</span><select data-opt="${k}"><option value="">عشوائي</option>${ps.map(p=>`<option value="${esc(p.pid)}"${o[k]===p.pid?" selected":""}>${esc(p.name)}</option>`).join("")}</select></label>`;
  return`<div class="nx-opts"><b>قيم العجلة</b><div class="seg2">${Object.entries(PRE).map(([k,p])=>`<button type="button" data-nx="opt" data-k="wv" data-v="${k}" aria-pressed="${(o.wv||"m")===k}">${p.t} (حتى ${M$(p.v[5])})</button>`).join("")}</div></div>
  <div class="nx-opts"><b>وقت التفاوض</b><div class="seg2">${NEGS.map(s=>`<button type="button" data-nx="opt" data-k="neg" data-v="${s}" aria-pressed="${String(o.neg||20)===String(s)}">${n(s)} ثانية</button>`).join("")}</div></div>
  ${ind?`<div class="nx-pairs"><div class="nx-pair">${sel("a","المتنافس الأول")}${sel("b","المتنافس الثاني")}</div></div><p class="muted nx-small">اللي ما تختاره يتفرج. «عشوائي» يختار من الموجودين.</p>`:`<p class="muted nx-small">يلعب لاعب واحد من كل فريق (بالقرعة إذا الفريق أكثر من لاعب)، والمبلغ يروح لرصيد فريقه.</p>`}`},
 check(ctx){const ps=seatPlayers(ctx).filter(p=>ctx.online(p.pid));if(N.MODE.md==="ind"){if(ps.length<2)return"تحتاج لاعبين اثنين داخلين على الأقل";return""}
  for(const t of [0,1])if(!ctx.team(t).length)return`${teamName(t)} يحتاج لاعب واحد على الأقل`;return""},
 init(ctx,o){const ind=N.MODE.md==="ind";let pl;
  if(ind){const ps=seatPlayers(ctx);const on=ps.filter(p=>ctx.online(p.pid));const pool=(on.length>=2?on:ps).slice();
   let a=pool.find(p=>p.pid===o.a),b=pool.find(p=>p.pid===o.b&&p.pid!==(a&&a.pid));
   const rest=pool.filter(p=>p!==a&&p!==b);for(let i=rest.length-1;i>0;i--){const j=Math.floor(rnd()*(i+1));[rest[i],rest[j]]=[rest[j],rest[i]]}
   if(!a)a=rest.shift();if(!b)b=rest.shift();pl=[a,b];
   /* r131: 4 لاعبين أو أكثر: مواجهات ورا بعض، كل مواجهة لحالها والباقين يتفرجون */
   if(!o.a&&!o.b&&rest.length>=2)var Q=[];while(Q&&rest.length>=2)Q.push(rest.splice(0,2))    /* نظام الأوضاع: 3 لاعبين = دوري كامل بالقرعة، كل لاعب يواجه الاثنين الباقين (مواجهتين لكل واحد) */
    if(!o.a&&!o.b&&rest.length===1&&pool.length===3){var Q=[[rest[0],a],[b,rest[0]]]}}
  else pl=[0,1].map(t=>{const p=ctx.team(t)[0];return p?Object.assign({},p,{side:t}):null});
  pl=pl.filter(Boolean);
  const vals=(PRE[o.wv]||PRE.m).v.slice();const B=bal();
  const G={gid:N.rid(6),pl:pl.map(p=>p.pid),sd:pl.map(p=>p.side),av:pl.map(p=>p.av||avOf(ctx,p.pid)),
   vals,wts:WTS.slice(),negS:NEGS.includes(+o.neg)?+o.neg:20,ph:"enter",at:ctx.now(),dl:ctx.now()+DUR.enter,
   first:rnd()<.5?0:1,turn:0,sp:[null,null],pot:0,dec:[null,null],out:null,pay:[0,0],b0:pl.map(p=>B?Math.round(B[p.side]||0):null),ev:[],lt:ctx.now(),x:0,mi:0,mn:1};
  if(typeof Q!=="undefined"&&Q&&Q.length){G.q=Q.map(pr=>pr.map(p=>({pid:p.pid,sd:p.side,av:p.av||avOf(ctx,p.pid)})));G.mn=1+G.q.length}
  /* r116: بالوضع الفردي مع أكثر من لاعبين: شاشة قرعة تكشف المتنافسين */
  if(ind){const ps=seatPlayers(ctx);const pool=ps.filter(p=>ctx.online(p.pid));if(pool.length>2&&!o.a&&!o.b){G.all=pool.map(p=>({pid:p.pid,av:p.av||avOf(ctx,p.pid),sd:p.side}));G.dl=ctx.now()+DRAWT}}
  ev(G,"بدأت المواجهة: "+pl.map(p=>ctx.pname(p.pid)).join(" ضد "));return G},

 view(G,who,ctx){const host=who.role==="host";const me=G.pl.indexOf(who.pid);const now=ctx.now();
  const rv=G.ph==="over"||G.ph==="mdone"||(G.ph==="rev"&&now>=G.rvAt);
  const v={nxt:G.ph==="mdone"?1:0,ph:G.ph==="mdone"?"over":G.ph,mt:G.mn>1?`المواجهة ${n(G.mi+1)} من ${n(G.mn)}`:"",dl:G.dl,at:G.at,turn:G.turn,first:G.first,negS:G.negS,vals:G.vals,wts:G.wts,pot:G.pot,me,
   pl:G.pl.map((pid,i)=>({pid,nm:ctx.pname(pid),av:G.av[i]||"",sd:G.sd[i],on:ctx.online(pid)?1:0,lock:G.dec[i]?1:0,b0:G.b0[i]})),
   sp:G.sp.map(s=>s?{i:s.i,v:s.v,at:s.at}:null),rvAt:G.rvAt||0,ev:G.ev.slice(-8),x:G.x};
  if(G.all&&G.ph==="enter"){const e=now-G.at;v.all=G.all.map(p=>({nm:ctx.pname(p.pid),av:p.av,sd:p.sd,in:e>=3500&&G.pl.includes(p.pid)?1:0}))}
  /* القرار الخاص بالجهاز نفسه بس، وما يطلع لأحد ثاني قبل الكشف (ولا للهوست) */
  if(me>=0&&G.dec[me])v.mine=G.dec[me];
  if(rv&&G.out){v.out=G.out;v.dec=G.dec.slice();v.pay=G.pay.slice()}
  if(G.ph==="over"){v.final=1;v.cx=G.cx||0}
  if(host){v.status=G.pl.map((pid,i)=>({pid,sd:G.sd[i],r:i===0?"المتنافس الأول":"المتنافس الثاني",x:G.ph==="spin"&&G.turn===i?"يلف العجلة…":G.ph==="dec"?(G.dec[i]?"ثبّت قراره ✓":"يفكر…"):"",ok:G.ph==="dec"&&!!G.dec[i],now:(G.ph==="spin"&&G.turn===i)||(G.ph==="dec"&&!G.dec[i])}));
   const c=[];
   if(G.ph==="spin")c.push({c:"autospin",t:"🎡 لف العجلة عنه",ghost:true});
   if(G.ph==="neg"||G.ph==="dec"||G.ph==="spin")c.push({c:"addt",t:"⏱ زد 10 ثواني",ghost:true});
   if(G.ph==="neg")c.push({c:"endneg",t:"⏭ أنهِ التفاوض الحين",ghost:true,manual:true});
   if(G.ph!=="over"&&G.ph!=="rev")c.push({c:"cancel",t:"⛔ ألغِ المواجهة (بدون مكافأة)",ghost:true,manual:true,ask:"أكيد تبي تلغي المواجهة؟ ما أحد بياخذ شي"});
   v.ctl=c}
  /* الوقت مفتوح بس وقت ما نتنظر ضغطة لاعب؟ لا: كل المراحل لها مؤقت، فما نوقف حارس التعليق */
  return v},

 act(G,who,a,d,ctx){const i=G.pl.indexOf(who.pid);if(i<0)return"أنت تتفرج على هذي المواجهة";
  if(a==="spin"){if(G.ph!=="spin")return"مو وقت العجلة";if(G.turn!==i)return"مو دورك، انتظر";if(G.sp[i])return"";doSpin(G,i,ctx);return true}
  if(a==="dec"){if(G.ph!=="dec")return"القرار يفتح بعد التفاوض";if(G.dec[i])return"قرارك انسجل خلاص";if(d!=="t"&&d!=="b")return"";G.dec[i]=d;
   ev(G,`${ctx.pname(who.pid)} ثبّت قراره`);if(G.dec[0]&&G.dec[1])startReveal(G,ctx);return true}
  return""},

 ctl(G,c,d,ctx){
  if(c==="addt"&&(G.ph==="neg"||G.ph==="dec"||G.ph==="spin")){G.dl+=10000;G.x++;ev(G,"الهوست زاد 10 ثواني");return true}
  if(c==="endneg"&&G.ph==="neg"){toDec(G,ctx);return true}
  if(c==="autospin"&&G.ph==="spin"){if(!G.sp[G.turn])doSpin(G,G.turn,ctx);return true}
  if(c==="cancel"&&G.ph!=="over"&&G.ph!=="rev"&&G.ph!=="mdone"){G.cx=1;G.out="cx";endMatch(G,ctx);ev(G,"الهوست ألغى المواجهة، بدون مكافأة");return true}
  return""},

 tick(G,ctx){const now=ctx.now();
  /* بعد الإيقاف المؤقت: نزحزح المواعيد بقدر وقت الإيقاف عشان ما ينسرق وقت أحد */
  const gap=now-(G.lt||now);G.lt=now;if(gap>1500&&G.ph!=="over"){G.dl+=gap;if(G.rvAt)G.rvAt+=gap;if(G.sp[G.turn]&&G.ph==="spinning")G.sp[G.turn].at+=gap}
  if(G.ph==="enter"&&G.all&&!G.drv&&now-G.at>=3500){G.drv=1;return true}
  if(G.ph==="enter"&&now>=G.dl){G.ph="spin";G.turn=G.first;G.dl=now+SPIN_WAIT;G.at=now;return true}
  if(G.ph==="spin"&&now>=G.dl){if(!G.sp[G.turn]){doSpin(G,G.turn,ctx);ev(G,`انلفّت العجلة تلقائيًا عن ${ctx.pname(G.pl[G.turn])}`)}return true}
  if(G.ph==="spinning"&&now>=G.dl){const k=G.turn===G.first?1-G.first:-1;
   if(k>=0&&!G.sp[k]){G.ph="spin";G.turn=k;G.dl=now+SPIN_WAIT;G.at=now;return true}
   G.pot=(G.sp[0]?G.sp[0].v:0)+(G.sp[1]?G.sp[1].v:0);G.ph="collect";G.at=now;G.dl=now+DUR.collect;ev(G,`الخزنة جاهزة: ${M$(G.pot)}`);return true}
  if(G.ph==="collect"&&now>=G.dl){G.ph="neg";G.at=now;G.dl=now+G.negS*1000;return true}
  if(G.ph==="neg"&&now>=G.dl){toDec(G,ctx);return true}
  if(G.ph==="dec"&&now>=G.dl){if(G.dec[0]&&G.dec[1]){startReveal(G,ctx);return true}
   G.cx=1;G.out="cx";endMatch(G,ctx);ev(G,"لم تكتمل القرارات: انلغت المواجهة بدون مكافأة");return true}
  if(G.ph==="rev"&&now>=G.rvAt+2600){endMatch(G,ctx);return true}
  if(G.ph==="mdone"&&now>=G.dl){nextMatch(G,ctx);return true}
  return false},

 render(el,v,api){renderTob(el,v,api)}
});

function doSpin(G,i,ctx){const k=pickW(G.wts);G.sp[i]={i:k,v:G.vals[k],at:ctx.now()};G.ph="spinning";G.dl=ctx.now()+DUR.spin;G.at=ctx.now();ev(G,`${ctx.pname(G.pl[i])} لف العجلة: ${M$(G.vals[k])}`)}
function endMatch(G,ctx){const now=ctx.now();if(G.q&&G.q.length){G.ph="mdone";G.at=now;G.dl=now+6000;return}G.ph="over";G.at=now}
function nextMatch(G,ctx){const pr=G.q.shift(),now=ctx.now(),B=bal();G.mi++;G.pl=pr.map(p=>p.pid);G.sd=pr.map(p=>p.sd);G.av=pr.map(p=>p.av);G.b0=pr.map(p=>B?Math.round(B[p.sd]||0):null);
 Object.assign(G,{ph:"enter",at:now,dl:now+(G.all?DRAWT:DUR.enter),first:rnd()<.5?0:1,turn:0,sp:[null,null],pot:0,dec:[null,null],out:null,pay:[0,0],rvAt:0,cx:0,drv:0,x:0});
 ev(G,`المواجهة ${n(G.mi+1)}: `+G.pl.map(pid=>ctx.pname(pid)).join(" ضد "))}
function toDec(G,ctx){G.ph="dec";G.at=ctx.now();G.dl=ctx.now()+DECT;ev(G,"انتهى التفاوض… الحين القرار بيدكم")}
function startReveal(G,ctx){const[a,b]=G.dec,P=G.pot;let pay=[0,0],out;
 if(a==="t"&&b==="t"){out="tt";pay=[Math.floor(P/2),P-Math.floor(P/2)]}
 else if(a==="b"&&b==="t"){out="bt";pay=[P,0]}
 else if(a==="t"&&b==="b"){out="tb";pay=[0,P]}
 else{out="bb";pay=[0,0]}
 G.out=out;G.pay=pay;G.ph="rev";G.at=ctx.now();G.rvAt=ctx.now()+3400;
 /* التسوية مرة وحدة بمفتاح ثابت (لو انعاد الطلب ما تنحسب مرتين) */
 pay.forEach((p,i)=>{if(p>0)ctx.add(G.sd[i],p,"ثقة أم خيانة",`tob:${G.gid}:${G.mi||0}:${i}`)});
 ev(G,"لحظة الحسم…")}

/* ---------------------------------------------------------------- rendering */
/* r116: قرعة المواجهة بالوضع الفردي (نفس شكل القرعة الموحدة) */
function drawOv(el,v){const av=p=>`<img src="${AVS(p.av)}" alt="">`;const key=v.all.map(p=>p.nm+p.in).join("|");if(el._dk===key&&el.querySelector(".udr"))return;el._dk=key;
 const ch=v.all.filter(p=>p.in);
 const C=p=>TC[p.sd]||"#ffd23f",rest=v.all.filter(p=>!p.in);
 const SH=`<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M3 7h3.5c2 0 3 .8 4.2 2.6l2.6 4.8C14.5 16.2 15.5 17 17.5 17H21M3 17h3.5c1.4 0 2.3-.4 3.1-1.3M14.4 8.3c.8-.9 1.7-1.3 3.1-1.3H21M18 4l3 3-3 3M18 14l3 3-3 3" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"/></svg>`;
 const slot=(p,i)=>p?`<div class="tdr-s" data-i="${i}" style="--tc:${C(p)}"><span class="tdr-q" aria-hidden="true">?</span><span class="udr-av">${av(p)}</span><b>${esc(p.nm)}</b></div>`:`<div class="tdr-s" data-i="${i}"><span class="tdr-q" aria-hidden="true">?</span></div>`;
 el.innerHTML=`<div class="udr tob-udr tdr" data-ph="in"><div class="tdr-h"><span class="tdr-ic">${SH}</span><h3 class="udr-t">قرعة المواجهات</h3></div><span class="udr-st">ثقة أم خيانة · ${v.mt?esc(v.mt):"تحديد المواجهة بشكل عشوائي"}</span>
  <div class="tdr-g"><div class="tdr-p"><h4>قائمة اللاعبين</h4><div class="tdr-l">${v.all.map(p=>`<div class="udr-c tdr-li${p.in?" w":""}" style="--tc:${C(p)}"><span class="udr-av">${av(p)}</span><b>${esc(p.nm)}</b></div>`).join("")}</div></div>
  <div class="tdr-mid"><div class="udr-glb"><div class="udr-gl">${v.all.map((p,k)=>`<span class="udr-b${p.in?" w":""}" style="--tc:${C(p)};--x:${18+((k*37)%64)}%;--y:${22+((k*53)%52)}%;--d:${(k*.13)%1}s;--r:${(k*47)%360}deg">${av(p)}</span>`).join("")}</div><i class="udr-ch" aria-hidden="true"></i></div><span class="tdr-sh">${SH}</span></div>
  <div class="tdr-p tdr-r"><h4>نتيجة القرعة</h4><div class="tdr-m">${slot(ch[0],0)}<span class="tdr-vs">VS</span>${slot(ch[1],1)}</div>${rest.length?`<p class="tdr-w">يتفرجون هالمرة: ${rest.map(p=>esc(p.nm)).join("، ")}</p>`:""}</div></div></div>`}
function wheelSVG(v){const tot=v.wts.reduce((a,b)=>a+b,0);let a0=0;const R=100,parts=[];
 v.wts.forEach((w,k)=>{const a1=a0+w/tot*360;const p=(a)=>[R+R*Math.sin(a*Math.PI/180),R-R*Math.cos(a*Math.PI/180)];const[x0,y0]=p(a0),[x1,y1]=p(a1);const lg=a1-a0>180?1:0;const mid=(a0+a1)/2;const[tx,ty]=[R+60*Math.sin(mid*Math.PI/180),R-60*Math.cos(mid*Math.PI/180)];
  parts.push(`<path d="M${R},${R} L${x0.toFixed(2)},${y0.toFixed(2)} A${R},${R} 0 ${lg} 1 ${x1.toFixed(2)},${y1.toFixed(2)} Z" fill="${SEGC[k%SEGC.length]}" stroke="#ffd23f" stroke-width="1.6"/><text x="${tx.toFixed(1)}" y="${ty.toFixed(1)}" transform="rotate(${(mid>180?mid+90:mid-90).toFixed(1)} ${tx.toFixed(1)} ${ty.toFixed(1)})" text-anchor="middle" dominant-baseline="middle" class="tobw-t">$${v.vals[k]>=1000?(v.vals[k]/1000)+"K":v.vals[k]}</text>`);a0=a1});
 return`<svg viewBox="0 0 200 200" class="tobw-svg" aria-hidden="true">${parts.join("")}<circle cx="100" cy="100" r="15" fill="#1b1030" stroke="#ffd23f" stroke-width="3"/><text x="100" y="101" text-anchor="middle" dominant-baseline="middle" class="tobw-c">$</text></svg>`}
function segMid(v,k){const tot=v.wts.reduce((a,b)=>a+b,0);let a=0;for(let i=0;i<k;i++)a+=v.wts[i]/tot*360;return a+v.wts[k]/tot*180}
/* تصميم معتمد: صورة الخزنة بالفلوس، والمبلغ على لوحتها (المنطق نفسه) */
function vault(v,open){return`<div class="tob-vault tob2-vault${open?" open":""}"><img src="img/tob_vault.webp" alt=""><span class="tob2-amt">${v.pot>0?M$(v.pot):"?"}</span><span class="tob-coins" aria-hidden="true">${"<i></i>".repeat(7)}</span><small class="tob2-lbl">الخزنة</small></div>`}
const DT={t:["ثقة","🤝"],b:["خيانة","🗡️"]};
function podium(v,i,api){const p=v.pl[i];if(!p)return"";const col=i===0?"#2f7bff":"#ff3b52";const sp=v.sp[i];const rv=!!v.out&&v.out!=="cx";
 let badge="";
 if(rv&&v.dec){const d=v.dec[i];badge=`<span class="tob-dec ${d==="t"?"t":"b"}">${DT[d][1]} ${DT[d][0]}</span>`}
 else if(v.ph==="rev")badge=`<span class="tob-dec q">?</span>`;
 else if(v.ph==="dec")badge=`<span class="tob-dec ${p.lock?"lk":"wt"}">${p.lock?"تم الاختيار ✓":"يفكر…"}</span>`;
 const pay=rv&&v.pay?`<b class="tob-pay ${v.pay[i]>0?"tup":"zero"}">${v.pay[i]>0?G$(v.pay[i]):M$(0)}</b>`:"";
 return`<div class="tob-pod${i===v.me?" me":""}${rv&&v.dec?(v.dec[i]==="t"?" dt":" db"):""}${rv&&v.pay&&v.pay[i]>0?" win":""}" style="--pc:${col}">
  <div class="tob-av"><img src="${AVS(p.av)}" alt=""><i class="dot ${p.on?"on":"off"}"></i></div>
  <b class="tob-nm">${esc(p.nm)}${i===v.me?" <small>(أنت)</small>":""}</b>
  <span class="tob-sp">${sp&&(v.ph!=="spinning"||v.turn!==i)?`🎡 ${M$(sp.v)}`:v.ph==="spin"&&v.turn===i?"دوره يلف…":"&nbsp;"}</span>
  ${badge}${pay}${decPanel(v,i)}</div>`}
/* لوحة أزرار ثقة/خيانة تحت كل لاعب: تشتغل لصاحبها وقت القرار، وغير كذا تبين الاختيار بعد الكشف (أو اختيارك أنت) */
function decPanel(v,i){const act=v.ph==="dec"&&i===v.me&&v.me>=0&&!v.mine;const rv=!!v.out&&v.out!=="cx"&&v.dec;const ch=rv?v.dec[i]:(i===v.me?v.mine:null);
 const b=k=>`<button type="button" class="tob2-b ${k}${ch===k?" on":""}${ch&&ch!==k?" off":""}"${act?` data-pick="${k}"`:" disabled tabindex=\"-1\""}>${DT[k][0]}</button>`;
 return`<div class="tob-base tob2-base${act?" act":""}">${b("t")}${b("b")}</div>`}
function headline(v,api){const me=v.me,P=i=>v.pl[i]?v.pl[i].nm:"";
 switch(v.ph){
  case"enter":return["تثق فيه ولا تخونه؟","المواجهة تبدأ…"];
  case"spin":return v.turn===me?["دورك! لف العجلة","اضغط الزر وشوف كم يطلع لك"]:[`${P(v.turn)} يدير العجلة`,"انتظر دوره…"];
  case"spinning":return[`${P(v.turn)} يلف العجلة…`,"شوف كم بيطلع!"];
  case"collect":return["الخزنة جاهزة",`${v.sp.filter(Boolean).map(s=>M$(s.v)).join(" + ")} = ${M$(v.pot)}`];
  case"neg":return["اتفقوا قبل ينتهي الوقت!","هذا المبلغ بينكم… وش قراركم؟ (الوعود بالكلام، والقرار سري)"];
  case"dec":return me>=0?(v.mine?["تم تسجيل قرارك","ننتظر منافسك…"]:["الحين القرار بيدك","اختر بالسر: ثقة أو خيانة"]):["لحظة القرار","المتنافسين يختارون بالسر…"];
  case"rev":return v.out?resLine(v):["لحظة الحسم…",""];
  case"over":{const r=v.cx?["لم تكتمل المواجهة","انلغت بدون مكافأة لأي طرف"]:resLine(v);return v.nxt?[r[0],(r[1]?r[1]+" · ":"")+"المواجهة الجاية بعد شوي ⏳"]:r}
 }return["",""]}
function resLine(v){const P=i=>v.pl[i]?v.pl[i].nm:"";
 if(v.out==="tt")return["الثقة فازت! 🤝",`الخزنة انقسمت: ${M$(v.pay[0])} لكل واحد`];
 if(v.out==="bt")return[`خيانة! ${P(0)} أخذ الخزنة 🗡️`,`${M$(v.pot)} راحت له كاملة`];
 if(v.out==="tb")return[`خيانة! ${P(1)} أخذ الخزنة 🗡️`,`${M$(v.pot)} راحت له كاملة`];
 if(v.out==="bb")return["خنتوا بعض… راحت عليكم!","الخزنة انقفلت وما أحد أخذ شي"];
 return["",""]}
function renderTob(el,v,api){const st=el._st||(el._st={});st.v=v;st.api=api;bind(el);
 if(v&&v.all){drawOv(el,v);tickUI(el);return}
 if(!v||!v.ph){el.innerHTML='<div class="act"><p class="muted">…</p></div>';return}
 const[h1,h2]=headline(v,api);const rvNow=v.ph==="rev"&&!v.out;
 const showWheel=v.ph==="spin"||v.ph==="spinning";
 const tm=["spin","neg","dec"].includes(v.ph);
 let panel="";
 if(v.ph==="spin"&&v.turn===v.me)panel=`<button type="button" class="tob-spinb" data-tob="spin">🎡 لف العجلة</button>`;
 else if(v.ph==="dec"&&v.me>=0&&!v.mine)panel=`<div class="tob-mine tob2-hint">اختر بالسر من الأزرار تحت شخصيتك 👇</div>`;
 else if(v.ph==="dec"&&v.mine)panel=`<div class="tob-mine">قرارك: <b>${DT[v.mine][1]} ${DT[v.mine][0]}</b> · ما يقدر أحد يشوفه قبل الكشف</div>`;
 else if(v.ph==="neg")panel=`<div class="tob-rules"><span><b>🤝+🤝</b> بالنص</span><span><b>🗡️+🤝</b> الخائن ياخذ الكل</span><span><b>🗡️+🗡️</b> تضيع</span></div>`;
 const res=(v.out&&v.out!=="cx"&&v.pay)?`<div class="tob-res">${v.pl.map((p,i)=>`<div class="tob-rr${v.pay[i]>0?" tup":""}"><img src="${AVS(p.av)}" alt=""><b>${esc(p.nm)}</b><span>${DT[v.dec[i]][1]} ${DT[v.dec[i]][0]}</span><span>🎡 ${v.sp[i]?M$(v.sp[i].v):"—"}</span><em>${v.pay[i]>0?G$(v.pay[i]):M$(0)}</em>${p.b0!=null?`<small>${M$(p.b0)} ← ${M$(p.b0+v.pay[i])}</small>`:""}</div>`).join("")}</div>`:"";
 const key=JSON.stringify([v.ph,v.turn,v.me,v.mine,v.out,v.pot,v.pl.map(p=>[p.on,p.lock]),v.sp,v.ev.length,v.x,v.cx,st.ask||""]);
 if(el._k!==key){el._k=key;
  el.innerHTML=`<div class="tob tob2 ph-${v.ph}${v.me>=0?" is-pl":" is-sp"}">
  <div class="tob-hd"><div class="tob-logo"><span class="tob-lg"><i aria-hidden="true">🤝</i><b>ثقة أم خيانة</b><i aria-hidden="true">🗡️</i></span></div>${tm?`<div class="tob-tm" data-tm><b>--</b></div>`:""}</div>
  <div class="tob-h"><h3>${esc(h1)}</h3>${h2?`<p>${esc(h2)}</p>`:""}</div>
  <div class="tob-stage${rvNow?" pulse":""}">${podium(v,0,api)}<div class="tob-mid">${showWheel?`<div class="tobw"><i class="tobw-pin" aria-hidden="true"></i><div class="tobw-rot">${wheelSVG(v)}</div></div>`:vault(v,v.out==="tt"||v.out==="bt"||v.out==="tb")}${v.ph==="rev"&&!v.out?`<div class="tob-cd" data-cd></div>`:""}</div>${podium(v,1,api)}</div>
  <div class="tob-panel">${panel}</div>${res}
  <div class="tob2-log" aria-live="polite">${v.ev.length?esc(v.ev[v.ev.length-1]):"&nbsp;"}</div>
  ${st.ask?`<div class="tob-ask" role="dialog" aria-modal="true"><div><h4>متأكد من قرارك؟</h4><p>اخترت <b>${DT[st.ask][1]} ${DT[st.ask][0]}</b>. القرار نهائي وما تقدر تغيّره بعد التأكيد.</p><div class="tob-ask-b"><button type="button" class="btn" data-ok>✓ تأكيد</button><button type="button" class="btn ghost" data-no>تراجع</button></div></div></div>`:""}
  </div>`;
  /* دوران العجلة: النتيجة جاهزة من الهوست، والحركة بس توصلها */
  if(v.ph==="spinning"&&v.sp[v.turn]){const s=v.sp[v.turn],rot=el.querySelector(".tobw-rot");const el0=api.now()-s.at,dur=Math.max(0,5200-el0);const tgt=360*6+(360-segMid(v,s.i));
   if(rot){if(dur<=0)rot.style.transform=`rotate(${tgt}deg)`;else{rot.style.transform="rotate(0deg)";requestAnimationFrame(()=>requestAnimationFrame(()=>{rot.style.transition=`transform ${dur}ms cubic-bezier(.13,.72,.18,1)`;rot.style.transform=`rotate(${tgt}deg)`}))}}
   if(st.spk!==s.at){st.spk=s.at;try{api.sfx.wheel?api.sfx.wheel(dur/1000):api.sfx.roll&&api.sfx.roll(1)}catch(e){}setTimeout(()=>{try{api.sfx.coin&&api.sfx.coin()}catch(e){}},Math.max(0,dur))}}
  if(v.ph==="dec"&&st.dek!==v.dl){st.dek=v.dl;try{api.sfx.suspense&&api.sfx.suspense()}catch(e){}}
  if(v.out&&v.out!=="cx"&&st.rk!==v.out+v.rvAt){st.rk=v.out+v.rvAt;try{const S=api.sfx;(v.out==="tt"?(S.trust||S.win):v.out==="bb"?S.lose:(S.betray||S.ok))?.call(S)}catch(e){}if(v.out==="tt"&&window.confetti)try{confetti()}catch(e){}}
 }
 tickUI(el)}
function tickUI(el){clearInterval(el._ti);const run=()=>{const st=el._st;if(!st||!el.isConnected){clearInterval(el._ti);return}const v=st.v,api=st.api;
  const U=el.querySelector(".udr");if(U){const e=api.now()-v.at;const ph=e<600?"in":e<3600?"mix":e<5600?"rev":"res";if(U.dataset.ph!==ph){const old=U.dataset.ph;U.dataset.ph=ph;try{const S=api.sfx||{};if(old&&ph==="mix")S.roll&&S.roll(3);if(ph==="res"){S.bump&&S.bump();S.sparkle&&S.sparkle()}}catch(_){}}
   const k=e>=4600?2:e>=3600?1:0;if(U._k!==k){U._k=k;const w=[...U.querySelectorAll(".udr-c.w")];w.forEach((c,i)=>c.classList.toggle("on",i<k));U.querySelectorAll(".udr-b.w").forEach((b,i)=>b.classList.toggle("out",i<k));U.querySelectorAll(".tdr-s").forEach((b,i)=>b.classList.toggle("on",i<k));U.classList.toggle("done",k>0);if(k)try{api.sfx.coin&&api.sfx.coin()}catch(_){}}}
  const t=el.querySelector("[data-tm] b");if(t){const s=Math.max(0,Math.ceil((v.dl-api.now())/1000));t.textContent=String(s);t.parentNode.classList.toggle("hot",s<=5)}
  const cd=el.querySelector("[data-cd]");if(cd){const s=Math.ceil((v.rvAt-api.now())/1000);cd.textContent=s>0?String(Math.min(3,s)):"!"}};run();el._ti=setInterval(run,250)}
function bind(el){if(el._tobB)return;el._tobB=1;
 el.addEventListener("click",e=>{const st=el._st;if(!st||!st.v)return;const v=st.v,api=st.api;
  if(e.target.closest("[data-tob=spin]")){const b=e.target.closest("button");b.disabled=true;api.send("spin",1);return}
  const p=e.target.closest("[data-pick]");if(p&&v.ph==="dec"&&!v.mine){st.ask=p.dataset.pick;el._k="";renderTob(el,v,api);return}
  if(e.target.closest("[data-no]")){st.ask="";el._k="";renderTob(el,v,api);return}
  if(e.target.closest("[data-ok]")){const d=st.ask;st.ask="";if(d&&v.ph==="dec"&&!v.mine)api.send("dec",d);el._k="";renderTob(el,v,api);return}})}
})();
