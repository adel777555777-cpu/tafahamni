/* =====================================================================
   سباق الوقت (على أجهزة اللاعبين)
   كل فريق له ساعة. تطلع صورة للكل، والفريق اللي عليه الدور يكتب اسمها من جواله.
   إذا صابوا ينتقل الدور للفريق الثاني وتوقف ساعتهم. اللي تخلص ساعته أول يخسر.
   ===================================================================== */
(function(){
"use strict";
/* r101: المبالغ بالدولار */
const M$=p=>{const T=window.TFH_MONEY;const r=T?T.rate("race"):1;const v=Math.round((+p||0)*r);return T?T.fmt(v):String(v)};
const N=window.NET,X=window.TFH;if(!N||!X)return;
const {esc,n,TC,teamName}=N;
const shuffle=a=>{a=a.slice();for(let i=a.length-1;i>0;i--){const j=Math.floor(Math.random()*(i+1));[a[i],a[j]]=[a[j],a[i]]}return a};
const nz=x=>String(x||"").trim().toLowerCase().replace(/[ً-ْـ]/g,"").replace(/[أإآٱ]/g,"ا").replace(/ة/g,"ه").replace(/ى/g,"ي").replace(/[^\p{L}\p{N} ]/gu," ").split(/\s+/).filter(Boolean).map(w=>w.replace(/^ال(?=..)/,"")).join(" ");
function lev(a,b){if(a===b)return 0;const m=a.length,k=b.length;if(!m||!k)return m||k;let p=[...Array(k+1).keys()];for(let i=1;i<=m;i++){const c=[i];for(let j=1;j<=k;j++)c[j]=Math.min(p[j]+1,c[j-1]+1,p[j-1]+(a[i-1]===b[j-1]?0:1));p=c}return p[k]}
function match(g,a){g=nz(g);if(!g)return false;return String(a||"").split(/[\/،,|]/).map(nz).filter(Boolean).some(x=>x===g||(x.length>=5&&lev(x,g)<=1)||(x.length>=4&&g.length>=4&&(x.includes(g)&&g.length>=x.length*.7||g.includes(x))))}
const cats=()=>{try{return X.allCats?X.allCats():[]}catch(e){return[]}};
/* images from the content packs are sent as a tiny reference; every device loads the real picture itself */
const ph=(c,k)=>"data:image/svg+xml;charset=utf-8,"+encodeURIComponent('<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 4 3"><!--tfhp:'+c+':'+k+':--></svg>');
function deckOf(sel){const cs=cats().filter(c=>sel.includes(c.id));const d=[];cs.forEach(c=>c.items.forEach(it=>{const desc=Object.getOwnPropertyDescriptor(it,"src");const src=it.k?ph(c.id,it.k):(desc&&!desc.get?it.src:"")||"";d.push({nm:it.nm||"",src,svg:it.svg||"",emo:it.emo||"",cat:c.nm,ask:c.ask||"وش اسمها؟"})}));return shuffle(d)}
/* category choice: the pool is every category that has named pictures; "rnd" mixes them all */
const RND={id:"rnd",nm:"عشوائية 🎲"},MIX={id:"rbmix",nm:"منوعات 🎲"};
const bankCats=()=>pool().filter(c=>c.bank);
function pool(){return cats().filter(c=>c.items.filter(it=>String(it.nm||"").trim()).length>=8)}
/* تحميل الصورة الجاية مسبقًا عشان ما يضيع وقت الفريق */const PRE=new Set();function preload(u){if(!u||PRE.has(u)||!/^img\//.test(u))return;PRE.add(u);const i=new Image();i.src=u}
function catImg(id){if(id==="rnd"||id==="rbmix")return"";const c=cats().find(c=>c.id===id);return c&&c.img||""}
function catNm(id){if(id==="rnd")return RND.nm;if(id==="rbmix")return MIX.nm;const c=cats().find(c=>c.id===id);return c?c.nm:id}
function opts(G){const BK=bankCats();if(BK.length>=3)return[...BK.map(c=>c.id),"rbmix"];const ex=G.lastCat;const P=shuffle(pool().map(c=>c.id).filter(id=>id!==ex));const o=P.slice(0,5);if(ex!=="rnd")o.push("rnd");else if(P[5])o.push(P[5]);return o}
function deckFor(G,id){const ids=id==="rnd"?pool().map(c=>c.id):id==="rbmix"?bankCats().map(c=>c.id):[id];const U=new Set(G.used||[]);let d=deckOf(ids).filter(it=>it.nm&&!U.has(it.cat+"|"+it.nm));if(d.length<4){const nms=new Set(deckOf(ids).map(it=>it.cat+"|"));G.used=(G.used||[]).filter(k=>!nms.has(k.slice(0,k.indexOf("|")+1)));d=deckOf(ids).filter(it=>it.nm)}return d}
function mark(G){const it=G.deck[G.i];if(it){G.used=G.used||[];const k=it.cat+"|"+it.nm;if(!G.used.includes(k))G.used.push(k)}}
function nextPic(G){G.i++;if(G.i>=G.deck.length){const d=G.cat?deckFor(G,G.cat):[];G.deck=d.length?d:shuffle(G.deck);G.i=0}G.gs=[];mark(G)}
/* وضع «هوست ولاعب»: ما فيه حكم، فاللاعب يصحح لنفسه بزر أخضر، والسكب يكلفه 5 ثواني */
const SKIP_MS=5000,selfOn=()=>!!(window.TFM&&window.TFM.hostPlays);
const PICK_MS=15000,REV_MS=2600,CD_MS=3000,ANS_MS=2300;
function cap(G,ctx,t){const L=ctx.team(sd(G,t))||[];const on=L.filter(p=>p.on!==false);return(on[0]||L[0]||{}).pid||null}
function startPick(G,ctx){const now=ctx.now();const by=G.R%2?1-G.cp0:G.cp0;G.pk={by,cap:cap(G,ctx,by),opts:opts(G),dl:now+PICK_MS};G.ph="pick";G.hz=0;G.sh=0;G.gs=[];G.ans=null}
function choose(G,ctx,id,how){if(G.ph!=="pick"||!G.pk||!G.pk.opts.includes(id))return false;const now=ctx.now();G.cat=id;G.lastCat=id;G.deck=deckFor(G,id);G.i=0;mark(G);G.turn=G.pk.by;
 G.rv={id,nm:catNm(id),by:G.pk.by,how,at:now,go:now+REV_MS+CD_MS};G.pk=null;G.ph="reveal";ctx.log(`سباق الوقت · الجولة ${n((G.R|0)+1)}: ${teamName(sd(G,G.rv.by))} اختار «${G.rv.nm}»${how==="auto"?" (تلقائي)":how==="host"?" (الهوست)":""}`,"sys");return true}
N.reg({
 id:"race",title:"سباق الوقت",
 how:"كل فريق له <b>ساعة</b>. تطلع صورة للفريقين، والفريق اللي عليه الدور يقول اسمها بصوت عالي بأسرع وقت. إذا صابوا تنتقل الصورة الجاية للفريق الثاني وتوقف ساعتهم. تقدرون تتخطون الصورة لو صعبة، بس الساعة تمشي. <b>اللي تخلص ساعته أول يخسر الجولة.</b> اللعبة <b>3 جولات كاملة</b>، وكل جولة للفائز فيها <b>50</b> نقطة (أعلى شي 150). <b>قبل كل جولة يختار قائد فريق فئة الصور</b> من 6 فئات (عنده 15 ثانية، وإذا خلص الوقت تنختار عشوائي)، والفرق تتناوب على الاختيار، وأول فريق يختار بالقرعة. ما تتكرر نفس الفئة جولتين ورا بعض، وما تتكرر الصور. بعد الاختيار تنعرض الفئة للكل وعد تنازلي 3 ثواني، ووقت الاختيار ما ينحسب من وقتكم. <b>الهوست يتحكم بكل شيء</b>: يبدأ الوقت، ولما تقولون الاسم صح يضغط «صح» ويروح الدور للفريق الثاني، ويقدر يتخطى الصورة أو يوقف الوقت أي لحظة. <b>بوضع «هوست ولاعب»</b> ما فيه حكم: اللي عليه الدور عنده زر أخضر «صح» يضغطه بعد ما يقول الاسم فينتقل الدور، وزر «سكب» يبدّل الصورة بس يكلفه 5 ثواني. بعد كل صورة تطلع إجابتها للكل.",
 defaults:()=>({T:30,sel:((X.RC&&X.RC.sel)||["flags"]).slice()}),
 setupHTML(o){const cs=cats();return`<div class="nx-opts"><b>وقت كل فريق</b><div class="seg2">${[20,30,45,60].map(v=>`<button type="button" data-nx="opt" data-k="T" data-v="${v}" aria-pressed="${String(o.T)===String(v)}">${n(v)} ثانية</button>`).join("")}</div></div><p class="muted nx-small">الفئات: ${esc(cs.filter(c=>(o.sel||[]).includes(c.id)).map(c=>c.nm).join("، ")||"—")} (تتغير من صفحة سباق الوقت القديمة)</p>`},
 check(ctx,o){const sel=(o&&o.sel)||((X.RC&&X.RC.sel)||["flags"]);if(!deckOf(sel).length)return"اختر فئة فيها صور";if(IND())return N.SD().filter(t=>ctx.team(t).length).length>=2?"":"تحتاج لاعبين اثنين على الأقل";for(const t of [0,1])if(!ctx.team(t).length)return`${teamName(t)} يحتاج لاعب واحد على الأقل`;return""},
 init(ctx,o){const T=([20,30,45,60].includes(+o.T)?+o.T:30)*1000;const sel=(o.sel&&o.sel.length?o.sel:((X.RC&&X.RC.sel)||["flags"]));
  const t0=Math.random()<.5?0:1;let lg=null;if(IND()){const K=N.SD().length,pairs=(PAIRS[K]||PAIRS[2]).filter(p=>p.every(t=>ctx.team(t).length));lg={pairs,i:0,res:[],pts:N.ZZ(),w:N.ZZ()}}return{lg,mp:lg?lg.pairs[0].slice():null,deck:deckOf(sel),i:0,T,t:[T,T],turn:t0,st0:t0,cp0:t0,R:0,rw:[],ph:"ready",last:0,gs:[],ok:[0,0],used:[],gid:N.rid(6)}},
 view(G,who,ctx){const host=who.role==="host",self=selfOn();const now=ctx.now();const t=G.t.slice();if(G.ph==="play"&&!G.hz&&!G.ans)t[G.turn]=Math.max(0,t[G.turn]-(now-G.last));
  const it=G.deck[G.i]||{};const v={self,mp:G.mp||null,lg:G.lg||null,nR:G.lg?G.lg.pairs.length:3,wp:G.lg?IWIN:50,ph:G.ph,hz:!!G.hz,turn:G.turn,t,T:G.T,at:now,ok:G.ok.slice(),gs:G.gs.slice(-4),R:G.R|0,rw:(G.rw||[]).slice()};
  if(G.ph==="pick"&&G.pk){const P=G.pk;v.pk={by:P.by,cap:P.cap?ctx.pname(P.cap):"",dl:P.dl,me:who.role==="player"&&who.pid===P.cap,mine:who.role==="player"&&who.side===sd(G,P.by),opts:P.opts.map(id=>({id,nm:catNm(id),img:catImg(id)}))}}
  else{const P0=G.R%2?1-G.cp0:G.cp0;v.nextBy=P0}
  if(G.rv&&(G.ph==="reveal"||G.ph==="play"))v.rv={nm:G.rv.nm,by:G.rv.by,how:G.rv.how,at:G.rv.at,go:G.rv.go};
  if(G.ph!=="ready"&&G.ph!=="rend"&&G.ph!=="pick"&&G.ph!=="reveal")v.pic={src:it.src,svg:it.svg,emo:it.emo,cat:it.cat,ask:it.ask,k:G.i,nm:G.sh?String(it.nm||"").split("/")[0]:"",nx:(G.deck[G.i+1]||{}).src||""};
  if(G.ph==="play"&&G.ans)v.ans={nm:G.ans.nm,ok:G.ans.ok,s:G.ans.s};
  if(G.ph==="over"){v.final=true;v.w=G.w}
  v.can=false;v.mine=who.role==="player"&&who.side===sd(G,G.turn);
  if(host){const nn=String(it.nm||"").split("/");v.secret=`<p>الاسم: <b>${esc(nn[0]||"(الهوست يحكم)")}</b>${nn.length>1?`<br><small class="muted">مقبول كذلك: ${esc(nn.slice(1).join("، "))}</small>`:""}</p>`;
   v.ctl=G.ph==="rend"?[{c:"nextr",t:G.lg?`▶ المواجهة ${n(G.lg.i+1)} من ${n(G.lg.pairs.length)}: ${teamName((G.nmp||G.mp)[0])} ضد ${teamName((G.nmp||G.mp)[1])}`:`▶ الجولة ${n((G.R|0)+2)} من 3: اختيار الفئة`,manual:!self}]:G.ph==="ready"?[{c:"start",t:"▶ ابدأ: اختيار الفئة",manual:!self},{c:"swap",t:`⇄ خلّ ${teamName(sd(G,1-G.cp0))} يختار أول`,ghost:true}]:G.ph==="pick"?[{c:"auto",t:"🎲 اختيار عشوائي الحين",ghost:true}]:G.ph==="play"?[{c:"right",t:G.lg?"✓ صح، الدور للثاني":"✓ صح، الدور للفريق الثاني",manual:true},{c:"skip",t:"⏭ تخطّي الصورة",ghost:true},{c:"hold",t:G.hz?"▶ كمّل الوقت":"⏸ إيقاف مؤقت",ghost:true},{c:"show",t:G.sh?"🙈 خبّ الإجابة":"👁 اعرض الإجابة للكل",ghost:true}]:[];
   v.status=G.ph==="pick"&&G.pk?ctx.team(sd(G,G.pk.by)).map(p=>({pid:p.pid,sd:sd(G,G.pk.by),r:p.pid===G.pk.cap?"القائد":"",x:p.pid===G.pk.cap?"يختار الفئة…":"",now:p.pid===G.pk.cap})):ctx.team(sd(G,G.turn)).map(p=>({pid:p.pid,sd:sd(G,G.turn),r:"دورهم",x:G.ph==="play"?"يجاوب…":"",now:G.ph==="play"}))}
  return v},
 act(G,who,a,d,ctx){if(a==="pick"){if(G.ph!=="pick"||!G.pk)return"وقت الاختيار خلص";if(who.side!==sd(G,G.pk.by))return G.lg?"بانتظار اختيار المنافس":"بانتظار اختيار الفريق الآخر";if(who.pid!==G.pk.cap)return"قائد فريقك هو اللي يختار";return choose(G,ctx,String(d||""),"cap")||"اختيار غير صالح"}
  if(selfOn()&&(a==="ok"||a==="skip")){if(G.ph!=="play"||G.hz||G.ans)return 0;if(who.side!==sd(G,G.turn))return"مو دورك";
   /* ضغطة على صورة راحت، أو بنفس لحظة انتقال الدور = ما تنحسب */
   const now=ctx.now();if(!d||+d.k!==G.i||now-(G.shown||0)<400)return 0;
   const it=G.deck[G.i]||{};G.t[G.turn]-=now-G.last;G.last=now;if(G.t[G.turn]<=0)return true;
   if(a==="ok")right(G,ctx);else{G.t[G.turn]=Math.max(0,G.t[G.turn]-SKIP_MS);ctx.log(`${teamName(sd(G,G.turn))} سكب الصورة (−5 ثواني)`,"act");if(G.t[G.turn]>0)reveal(G,ctx,0)}
   G.shown=now;return true}
  return"قولوا الاسم بصوت عالي، والهوست يحكم";if(G.ph!=="play")return"انتظر الهوست يبدأ الوقت";if(G.hz)return"الوقت متوقف ⏸";if(who.side!==sd(G,G.turn))return G.lg?"مو دورك":"مو دور فريقك";
  if(G.ans)return 0;
  if(a==="skip"){reveal(G,ctx,0);return true}
  if(a==="ans"){const x=String(d||"").trim().slice(0,50);if(!x)return"";const it=G.deck[G.i];const ok=it&&it.nm&&match(x,it.nm);G.gs.push({nm:who.name,x,ok:!!ok});if(ok)right(G,ctx);return true}
  return""},
 ctl(G,c,d,ctx){if(c==="nextr"&&G.ph==="rend"){G.R=(G.R|0)+1;G.t=[G.T,G.T];if(G.lg){G.rw=[];G.ok=[0,0];if(G.nmp){G.mp=G.nmp;G.nmp=null}}startPick(G,ctx);return true}
  if(c==="swap"&&G.ph==="ready"&&!G.lg){G.cp0=1-G.cp0;G.st0=G.cp0;G.turn=G.cp0;return true}
  if(c==="start"&&G.ph==="ready"){startPick(G,ctx);return true}
  if(c==="pick"&&G.ph==="pick")return choose(G,ctx,String((d&&d.id)||""),"host")||"";
  if(c==="auto"&&G.ph==="pick"&&G.pk){const o=G.pk.opts;return choose(G,ctx,o[Math.floor(Math.random()*o.length)],"auto")}if(c==="show"&&G.ph==="play"){G.sh=G.sh?0:1;return true}
  if(G.ans&&(c==="hold"||c==="right"||c==="skip"))return true;
  if(c==="hold"&&G.ph==="play"){if(G.hz){G.hz=0;G.last=ctx.now()}else{G.t[G.turn]-=ctx.now()-G.last;G.hz=1}return true}
  if(c==="right"&&G.ph==="play"){right(G,ctx);return true}if(c==="skip"&&G.ph==="play"){reveal(G,ctx,0);return true}return""},
 tick(G,ctx){if(G.ph==="pick"&&G.pk&&ctx.now()>=G.pk.dl){const o=G.pk.opts;return choose(G,ctx,o[Math.floor(Math.random()*o.length)],"auto")}
  if(G.ph==="reveal"&&G.rv&&ctx.now()>=G.rv.go){G.ph="play";G.last=G.rv.go;G.shown=G.rv.go;G.prev=null;G.hz=0;return true}
  if(G.ph==="play"&&G.ans){if(ctx.now()<G.ans.until)return false;advance(G,ctx);return true}
  if(G.ph!=="play"||G.hz)return false;const now=ctx.now();G.t[G.turn]-=now-G.last;G.last=now;
  if(G.t[G.turn]<=0&&G.lg){G.t[G.turn]=0;const w=1-G.turn,L=G.lg,ws=sd(G,w),ls=sd(G,G.turn);G.rw=[];G.rw[G.R|0]=w;L.res[L.i]=ws;L.pts[ws]+=IWIN;L.w[ws]++;
   ctx.add(ws,IWIN,`سباق الوقت · المواجهة ${n(L.i+1)}`,`rc:${G.gid}:m${L.i}`);ctx.log(`سباق الوقت · ${teamName(ws)} فاز على ${teamName(ls)}`,"sys");
   if(L.i<L.pairs.length-1){L.i++;G.lw=w;G.ph="rend";G.nmp=L.pairs[L.i].slice();G.pmp=G.mp.slice()}else{G.ph="over";G.w=-1}return true}
  if(G.t[G.turn]<=0){G.t[G.turn]=0;const w=1-G.turn,R=G.R|0;G.rw=G.rw||[];G.rw[R]=w;
   /* نظام النقاط المعتمد: 3 جولات كاملة، 50 لفائز كل جولة، تنحسب كل جولة مرة وحدة */
   ctx.add(w,50,`سباق الوقت · الجولة ${n(R+1)}`,`rc:${G.gid}:${R}`);ctx.log(`سباق الوقت · الجولة ${n(R+1)}: خلص وقت ${teamName(G.turn)}، فاز ${teamName(w)}`,"sys");
   if(R<2){G.ph="rend";G.lw=w}else{const c=[0,1].map(t=>G.rw.filter(x=>x===t).length);G.ph="over";G.w=c[0]===c[1]?-1:c[0]>c[1]?0:1}return true}
  return false},
 render(el,v,api){try{if(v&&v.pic){preload(v.pic.nx)}if(v&&v.pk)v.pk.opts.forEach(o=>preload(o.img))}catch(e){}MP=v&&v.mp||null;if(MP){const tn=api.teamName;api=Object.assign({},api,{teamName:t=>tn(MP[t]),teamName0:tn})}const st=el._st||(el._st={});st.v=v;st.api=api;bindR(el);
  if(api.role!=="host"){rcn(el,v,api,st);return}
  if(!v||v.ph==null){el.innerHTML='<div class="act"><p class="muted">…</p></div>';return}
  const T=api.teamName;const clk=t=>`<div class="clock2${v.turn===t&&v.ph==="play"?" on":""}" data-c="${t}" style="--tc:${TCx(t)}"><div class="nm" style="color:${TCx(t)}">${esc(T(t))}</div><div class="tm" dir="ltr">0</div><div class="bar2"><i></i></div><div class="st">${v.final?(v.w===t?"فاز 🏆":"خلص الوقت"):v.turn===t?(v.ph==="play"?(v.hz?"⏸ متوقف":"الوقت يمشي"):"دوركم"):"بانتظار دوركم"}</div></div>`;
  let pic,sel="";const p=v.pic||{};
  const rws=[0,1].map(t=>(v.rw||[]).filter(x=>x===t).length);
  if(v.ph==="rend"){const w=(v.rw||[])[v.R];pic=`<div class="cover"><span class="muted">انتهت الجولة ${n(v.R+1)} من ${n(v.nR||3)}</span><b style="color:${TCx(w)}">فاز ${esc(T(w))} بالجولة · +${n(v.wp||50)}</b><span class="muted">الجولة الجاية يبدأها الهوست</span></div>`}
  else if(v.ph==="ready")pic=`<div class="cover"><b>${esc(T(v.nextBy))} يختار الفئة أول</b><span class="muted">الفرق تتناوب على اختيار الفئة كل جولة. الهوست يبدأ.</span></div>`;
  else if(v.ph==="pick"&&v.pk){const P=v.pk;const bt=v.role==="host"||P.me;
   sel=`<div class="rc-pk"><span class="muted">الجولة ${n((v.R|0)+1)} من ${n(v.nR||3)} · اختيار الفئة</span><b style="color:${TCx(P.by)}">${P.me?"🎯 أنت القائد! اختر فئة الجولة":P.mine?`القائد ${esc(P.cap)} يختار الفئة…`:v.role==="host"?`${esc(T(P.by))} يختار الفئة`:"بانتظار اختيار الفريق الآخر"}</b>
   ${bt||P.mine||v.role==="pub"||v.role==="host"?`<div class="rc-opts">${P.opts.map(o=>`<button type="button" class="rc-op${o.img?" im":""}" data-rcpk="${esc(o.id)}"${bt?"":" disabled"}>${o.img?`<img src="${esc(o.img)}" alt="" loading="lazy">`:""}<span>${esc(o.nm)}</span></button>`).join("")}</div>`:""}
   <div class="rc-pt"><i></i></div><span class="rc-ps muted" dir="ltr"></span>${v.role==="host"?'<span class="muted">تقدر تختار بدالهم، ولو خلص الوقت تنختار فئة عشوائية.</span>':""}</div>`}
  else if(v.ph==="reveal"&&v.rv){sel=`<div class="rc-rv"><span class="muted">${esc(T(v.rv.by))} ${v.rv.how==="auto"?"(اختيار تلقائي)":"اختار"}</span><b class="rc-cn">${esc(v.rv.nm)}</b><span class="rc-cd" dir="ltr"></span><span class="muted">يبدأ ${esc(T(v.turn))}</span></div>`}
  else if(v.final)pic=v.lg?`<div class="cover"><b>انتهى الدوري 🏁</b></div>`:`<div class="cover"><span class="muted">خلص وقت ${esc(T(1-v.w))}</span><b>الفائز: ${esc(T(v.w))}</b></div>`;
  else pic=`<div class="ask">${esc(p.cat||"")} · ${esc(p.ask||"")}</div>${p.svg?`<svg viewBox="0 0 300 200" role="img">${p.svg}</svg>`:p.emo?`<span class="emo">${esc(p.emo)}</span>`:`<img src="${esc(p.src)}" alt="صورة السؤال">`}${ansH(v)}${v.hz?`<div class="cover"><b>⏸ إيقاف مؤقت</b></div>`:""}`;
  const extra=v.ph==="play"?`${p.nm?`<div class="answer show">${esc(p.nm)}</div>`:""}<p class="rcx-who" style="color:${TCx(v.turn)}">${v.mine?"🎯 دوركم! قولوا الاسم بصوت عالي":"يجاوب الحين: "+esc(T(v.turn))}</p>
   ${v.gs.length?`<ul class="trx-gs">${v.gs.map(g=>`<li class="${g.ok?"ok":"no"}"><b>${esc(g.nm)}:</b> ${esc(g.x)} ${g.ok?"✓":"✗"}</li>`).join("")}</ul>`:""}
   ${v.can?`<form class="trx-f" data-rc="1"><input name="a" maxlength="50" autocomplete="off" placeholder="اكتب الاسم…" dir="auto"><button class="btn" type="submit">✓</button></form>`:""}`:"";
  const rstrip=`<div class="rc-rnd"><span>الجولة <b>${n(Math.min(3,(v.R|0)+1))}</b> من ${n(v.nR||3)}</span>${[0,1].map(t=>`<span style="color:${TCx(t)}">${esc(T(t))}: <b>${n(rws[t])}</b> ${rws[t]===1?"جولة":"جولات"} · <b dir="ltr">${n(rws[t]*(v.wp||50))}</b></span>`).join("")}</div>`;
  const h=`<div class="rcx2 rc-old">${v.lg?lgHTML(v,api):rstrip}${sel?`<div class="rc-sel">${sel}</div>`:`<div class="duel">${clk(0)}<div class="pic">${pic}</div>${clk(1)}</div>`}${extra}</div>`;
  const key=JSON.stringify([v.ph,v.hz,v.ans,v.turn,p.k,p.nm,v.gs,v.mine,v.final,v.R,v.rw,v.pk&&v.pk.opts,v.pk&&v.pk.cap,v.rv&&v.rv.nm,v.nextBy]);
  if(st.key!==key){const keep=el.querySelector(".trx-f input");const kv=keep&&keep.value;st.key=key;el.innerHTML=h;const ni=el.querySelector(".trx-f input");if(ni&&kv&&st.lastPic===p.k)ni.value=kv;st.lastPic=p.k}
  st.base={t:v.t.slice(),local:api.now()};clearInterval(st.ti);
  const paint=()=>{if(!el.isConnected){clearInterval(st.ti);return}const b=st.base,dt=api.now()-b.local;[0,1].forEach(t=>{const c=el.querySelector(`.clock2[data-c="${t}"]`);if(!c)return;let ms=b.t[t];if(v.ph==="play"&&!v.hz&&!v.ans&&t===v.turn)ms=Math.max(0,ms-dt);const s=ms/1000;c.querySelector(".tm").textContent=s>=10?String(Math.ceil(s)):s.toFixed(1);c.querySelector(".bar2 i").style.width=Math.max(0,ms/v.T*100)+"%";c.classList.toggle("low",ms<=5000)})};
  const pp=()=>{if(v.ph==="pick"&&v.pk){const r=Math.max(0,v.pk.dl-api.now());const b=el.querySelector(".rc-pt i");if(b)b.style.width=(r/150)+"%";const s=el.querySelector(".rc-ps");if(s)s.textContent=Math.ceil(r/1000)+"s"}
   if(v.ph==="reveal"&&v.rv){const r=v.rv.go-api.now();const c=el.querySelector(".rc-cd");if(c){const lab=r>CD_MS?"":r>2000?"3":r>1000?"2":r>0?"1":"انطلق!";if(c.textContent!==lab){c.textContent=lab;c.classList.remove("pop");void c.offsetWidth;c.classList.add("pop");try{const f=api.sfx&&(lab==="انطلق!"?api.sfx.start:lab?api.sfx.tick:null);f&&f()}catch(e){}}}}};
  paint();pp();if((v.ph==="play"&&!v.hz)||v.ph==="pick"||v.ph==="reveal")st.ti=setInterval(()=>{paint();pp()},100)}
});
/* ---------- واجهة اللاعبين (تصميم سباق الوقت) ---------- */
const AVK=k=>/^[a-z]+$/.test(k||"")?`img/ui/av_${k}.webp`:"img/ui/av_blue.webp";
const TL=["#3dff8a","#3ed8ff"];
/* r84: الوضع الفردي = دوري: كل مواجهة واحد ضد واحد (جولة وحدة، الفايز 30). داخل المواجهة الطرفين «خانة 0 و1» وتنربط بلاعبين حقيقيين */
const IND=()=>N.MODE.md==="ind",IWIN=30;
const PAIRS={2:[[0,1]],3:[[0,1],[0,2],[1,2]],4:[[0,1],[2,3],[0,2],[1,3],[0,3],[1,2]],
 /* 5 و6: كل لاعب مواجهتين بس عشان ما تطول */
 5:[[0,1],[2,3],[4,0],[1,2],[3,4]],6:[[0,1],[2,3],[4,5],[0,2],[1,4],[3,5]]};
const sd=(G,i)=>G&&G.mp?G.mp[i]:i;
let MP=null;const TCx=t=>TC[MP?MP[t]:t]||"#ffd23f",TLx=t=>MP?(TC[MP[t]]||"#ffd23f"):TL[t];
function lgHTML(v,api){const L=v.lg;if(!L)return"";const S=L.pts.map((p,i)=>i).sort((a,b)=>L.pts[b]-L.pts[a]||a-b);const nm=i=>esc(api.teamName0?api.teamName0(i):api.teamName(i));
 return`<div class="rcl"><b class="rcl-h">جدول الدوري</b><ol class="rcl-tb">${S.map(i=>`<li style="--tc:${TC[i]}"><span>${nm(i)}</span><em>${n(L.w[i]||0)} فوز</em><b>${M$(L.pts[i])}</b></li>`).join("")}</ol>
 <div class="rcl-ms">${L.pairs.map((p,k)=>{const r=L.res[k];return`<span class="${k===L.i&&!v.final?"cur":r?"done":""}"><i style="color:${TC[p[0]]}">${nm(p[0])}</i> ضد <i style="color:${TC[p[1]]}">${nm(p[1])}</i>${r!=null?` · ✓ ${nm(r)}`:k===L.i&&!v.final?" · الحين":""}</span>`}).join("")}</div></div>`}
function rcRoom(){try{return(N.C&&N.C.view&&N.C.view.room)||{}}catch(e){return{}}}
function mmss(ms){const s=Math.max(0,Math.ceil(ms/1000));return String(Math.floor(s/60)).padStart(2,"0")+":"+String(s%60).padStart(2,"0")}
function gaugeSVG(t){let seg="";for(let i=0;i<10;i++){const a0=Math.PI*(1-i/10)-.035,a1=Math.PI*(1-(i+1)/10)+.035,R=78,r=56,P=(a,rr)=>`${(100+Math.cos(a)*rr).toFixed(2)} ${(100-Math.sin(a)*rr).toFixed(2)}`;
  seg+=`<path class="sg" d="M${P(a0,R)} A${R} ${R} 0 0 1 ${P(a1,R)} L${P(a1,r)} A${r} ${r} 0 0 0 ${P(a0,r)}Z"/>`}
 return`<svg class="rcn-gs" viewBox="0 0 200 116" aria-hidden="true"><path class="rim" d="M14 100 A86 86 0 0 1 186 100"/><path class="ed e" d="M14 100 A86 86 0 0 1 26 57"/><path class="ed f" d="M174 57 A86 86 0 0 1 186 100"/>${seg}
 <g class="fuel" transform="translate(91 54)"><rect x="0" y="0" width="12" height="18" rx="2"/><rect class="w" x="2.5" y="3" width="7" height="5" rx="1"/><path d="M12 5 h3 a2 2 0 0 1 2 2 v8 a1.6 1.6 0 0 0 3.2 0 v-9 l-3 -3" fill="none" stroke-width="2"/><rect x="-1.5" y="17" width="15" height="3" rx="1"/></g>
 <text class="lb" x="18" y="114">E</text><text class="lb" x="182" y="114" text-anchor="end">F</text>
 <g class="nd"><path d="M100 100 L97 96 L100 26 L103 96Z"/></g><circle class="hub" cx="100" cy="100" r="8"/><circle class="hub2" cx="100" cy="100" r="3.5"/></svg>`}
const PLAY='<svg viewBox="0 0 24 24"><path d="M8 5.5v13l11-6.5z"/></svg>',PAUSE='<svg viewBox="0 0 24 24"><rect x="6.5" y="5.5" width="4" height="13" rx="1"/><rect x="13.5" y="5.5" width="4" height="13" rx="1"/></svg>';
function rcn(el,v,api,st){clearInterval(st.ti);
 if(!v||v.ph==null){el.innerHTML='<div class="act"><p class="muted">…</p></div>';st.key=null;return}
 const T=api.teamName,room=rcRoom(),ros=room.ros||[],me=api.me;const p=v.pic||{};const ok=v.ok||[0,0];
 const team=t=>ros.filter(x=>x.sd===(MP?MP[t]:t));
 const cur=t=>{const L=team(t);return L.length?L[(ok[t]|0)%L.length]:null};
 const rws=[0,1].map(t=>(v.rw||[]).filter(x=>x===t).length);
 const run=t=>v.ph==="play"&&!v.hz&&!v.ans&&v.turn===t;
 const catNm=v.ph==="pick"?"اختيار الفئة":v.final?"انتهى السباق 🏁":v.ph==="rend"?`نهاية الجولة ${n((v.R|0)+1)}`:v.rv?v.rv.nm:p.cat?p.cat:"تجهيز السباق";
 const pill=(x,t)=>x?`<div class="rcn-pill${x.pid===me?" me":""}${x.on===false?" off":""}"><b>${esc(x.nm||"")}</b>${x.pid===me?'<em>أنت</em>':""}<span class="sep"></span><img src="${AVK(x.av)}" alt=""></div>`:`<div class="rcn-pill emp"><b>${esc(T(t))}</b></div>`;
 const waits=t=>{const c=cur(t);const L=team(t).filter(x=>!c||x.pid!==c.pid);return L.map(x=>`<div class="rcn-wt${x.pid===me?" me":""}${x.on===false?" off":""}"><i class="lb">بانتظار الدور</i><img src="${AVK(x.av)}" alt=""><b class="nm">${esc(x.nm||"")}${x.pid===me?" (أنت)":""}</b></div>`).join("")};
 const picH=()=>`${p.ask?`<span class="rcn-ask">${esc(p.ask)}</span>`:""}<div class="rcn-pic">${ansH(v)}${p.svg?`<svg viewBox="0 0 300 200" role="img">${p.svg}</svg>`:p.emo?`<span class="emo">${esc(p.emo)}</span>`:`<img src="${esc(p.src)}" alt="صورة السؤال">`}</div>${p.nm?`<div class="rcn-ans">${esc(p.nm)}</div>`:""}${v.hz?`<div class="rcn-hz">${PAUSE}<b>إيقاف مؤقت</b></div>`:""}`;
 const cardH=t=>{if(v.final&&v.lg)return`<div class="rcn-msg"><span class="big">🏁</span><b>انتهى الدوري</b></div>`;if(v.final)return`<div class="rcn-msg"><span class="big">${v.w===t?"🏆":v.w===-1?"🤝":"⌛"}</span><b>${v.w===t?"فاز بالسباق":v.w===-1?"تعادل":"خلص الوقت"}</b></div>`;
  if(v.ph==="play"&&v.turn===t)return picH();
  if(v.ph==="play")return`<div class="rcn-msg"><span class="ic">${PAUSE}</span><b>بانتظار الدور</b><span class="sub">عرفوا <b dir="ltr">${n(ok[t]|0)}</b> ${(ok[t]|0)===1?"صورة":"صور"}</span></div>`;
  return`<div class="rcn-msg dim"><span class="ic">${PLAY}</span><b>${v.ph==="rend"&&(v.rw||[])[v.R]===t?"فاز بالجولة":"جاهز"}</b></div>`};
 let ov="";
 if(v.ph==="pick"&&v.pk){const P=v.pk,bt=P.me;ov=`<div class="rcn-ov"><span class="rcn-ovk">الجولة ${n((v.R|0)+1)} من ${n(v.nR||3)} · اختيار الفئة</span><b style="color:${TLx(P.by)}">${P.me?"🎯 أنت القائد! اختر فئة الجولة":P.mine?`القائد ${esc(P.cap)} يختار الفئة…`:`${esc(T(P.by))} يختار الفئة…`}</b>
  <div class="rcn-opts">${P.opts.map(o=>`<button type="button" class="rcn-op${o.img?" im":""}" data-rcpk="${esc(o.id)}"${bt?"":" disabled"}>${o.img?`<img src="${esc(o.img)}" alt="" loading="lazy">`:""}<span>${esc(o.nm)}</span></button>`).join("")}</div><div class="rcn-pt"><i></i></div><span class="rcn-ps" dir="ltr"></span></div>`}
 else if(v.ph==="reveal"&&v.rv)ov=`<div class="rcn-ov rv"><span class="rcn-ovk">${esc(T(v.rv.by))} ${v.rv.how==="auto"?"(اختيار تلقائي)":"اختار"}</span><b class="rcn-cn">${esc(v.rv.nm)}</b><span class="rcn-cd" dir="ltr"></span><span class="rcn-ovk">يبدأ <b style="color:${TLx(v.turn)}">${esc(T(v.turn))}</b></span></div>`;
 else if(v.ph==="ready")ov=`<div class="rcn-ov"><span class="rcn-ovk">السباق على وشك يبدأ</span><b style="color:${TLx(v.nextBy)}">${esc(T(v.nextBy))} يختار الفئة أول</b><span class="rcn-ovk">${v.self?"لحظات ونبدأ":"الفرق تتناوب على اختيار الفئة كل جولة · الهوست يبدأ"}</span></div>`;
 else if(v.ph==="rend"){const w=(v.rw||[])[v.R];ov=`<div class="rcn-ov"><span class="rcn-ovk">انتهت الجولة ${n(v.R+1)} من ${n(v.nR||3)}</span><b style="color:${TLx(w)}">فاز ${esc(T(w))} بالجولة · <span dir="ltr">+${n(v.wp||50)}</span></b><span class="rcn-ovk">${v.self?(v.lg?"المواجهة الجاية بعد لحظات":"الجولة الجاية بعد لحظات"):"الجولة الجاية يبدأها الهوست"}</span></div>`}
 else if(v.final)ov=`<div class="rcn-ov fin"><span class="rcn-ovk">انتهى السباق</span><b style="color:${v.w>=0?TLx(v.w):"#ffd23f"}">${v.lg?"انتهى الدوري":v.w>=0?`الفائز: ${esc(T(v.w))} 🏆`:"تعادل!"}</b></div>`;
 if(v.lg&&(v.ph==="rend"||v.final||v.ph==="ready"))ov+=lgHTML(v,api);
 /* أزرار اللاعب: تطلع بس عند اللي عليه الدور */
 const btns=v.self&&v.ph==="play"&&!v.hz&&!v.ans?(v.mine&&!api.view?`<div class="rcn-bt"><button type="button" class="ok" data-rcself="ok"><b>✓ صح</b><small>قلتها صح؟ مرّر الدور</small></button><button type="button" class="sk" data-rcself="skip"><b>سكب</b><small dir="rtl">−5 ثواني</small></button></div>`:""):"";
 /* مين دوره: شريط كبير فوق، من أول ما تبدأ */
 const tt=v.ph==="play"?v.turn:v.ph==="reveal"&&v.rv?v.rv.by:v.ph==="pick"&&v.pk?v.pk.by:v.ph==="ready"?v.nextBy:-1;
 const tc=tt>=0?cur(tt):null,mine=tc&&team(tt).some(x=>x.pid===me);
 const turnH=tt<0?"":`<div class="rcn-turn${mine?" me":""}" style="--tl:${TLx(tt)}">${tc?`<img src="${AVK(tc.av)}" alt="">`:""}<span><small>${v.ph==="pick"?"يختار الفئة":v.ph==="play"?"الدور الحين عند":"يبدأ بالدور"}</small><b>${tc?esc(v.ph==="play"&&tc.pid===me?"أنت":tc.nm):""} <i>${tc&&tc.nm===T(tt)&&!(v.ph==="play"&&tc.pid===me)?"":esc(T(tt))}</i></b></span></div>`;
 const foot=v.ph==="play"?btns+`<p class="rcn-who" style="--tc:${TLx(v.turn)}">${v.hz?"⏸ الوقت متوقف":v.mine?(v.self?"🎯 دورك! قل الاسم بصوت عالي":"🎯 دوركم! قولوا الاسم بصوت عالي"):"يجاوب الحين: <b>"+esc(T(v.turn))+"</b>"}</p>${v.gs.length?`<ul class="rcn-gl">${v.gs.map(g=>`<li class="${g.ok?"ok":"no"}"><b>${esc(g.nm)}:</b> ${esc(g.x)} ${g.ok?"✓":"✗"}</li>`).join("")}</ul>`:""}`:"";
 const rd=`<div class="rcn-rd">${[1,0].map(t=>`<span class="dots t${t}" style="--tc:${TLx(t)}">${[0,1,2].map(i=>`<i${i<rws[t]?' class="on"':""}></i>`).join("")}</span>`).join(`<b>الجولة ${n(Math.min(3,(v.R|0)+1))} من ${n(v.nR||3)}</b>`)}</div>`;
 const sec=t=>{const c=cur(t);return`<section class="rcn-tm t${t}${run(t)?" run":""}${v.ph==="play"&&v.turn===t?" on":""}" style="--tc:${TCx(t)};--tl:${TLx(t)}">
  <div class="rcn-gauge" data-c="${t}"><span class="rcn-gn">${esc(T(t))}</span>${gaugeSVG(t)}<div class="rcn-tb"><span class="pp">${run(t)?PLAY:PAUSE}</span><b class="tm" dir="ltr">00:00</b></div></div>
  <div class="rcn-card"><i class="burst" aria-hidden="true"></i><div class="rcn-in">${cardH(t)}</div></div>
  ${pill(c,t)}<div class="rcn-wl">${waits(t)}</div></section>`};
 const h=`<div class="rcn ph-${v.ph}${ov?" has-ov":""}${v.self?" self":""}"><div class="rcn-hd"><img class="rcn-logo" src="img/th/logo_race.webp" alt="سباق الوقت"><div class="rcn-ban"><i class="wg l"></i><div class="rcn-bf"><b>${v.ph==="play"||v.ph==="reveal"?`الفئة: ${esc(catNm)}`:esc(catNm)}</b></div><i class="wg r"></i></div>${v.self&&v.ph==="play"?`<div class="rcn-pv"></div>`:rd}</div>
 ${turnH}<div class="rcn-g">${sec(0)}${sec(1)}${ov}</div>${foot}</div>`;
 const key=JSON.stringify([v.mine,v.self,v.ans,h.length,v.ph,v.hz,v.turn,p.k,p.nm,v.gs,v.final,v.R,v.rw,v.pk&&v.pk.opts,v.rv&&v.rv.nm,ros.map(x=>[x.pid,x.nm,x.sd,x.av,x.on]),ok]);
 if(st.key!==key){st.key=key;el.innerHTML=h}
 st.base={t:v.t.slice(),local:api.now()};
 const paint=()=>{if(!el.isConnected){clearInterval(st.ti);return}const b=st.base,dt=api.now()-b.local;[0,1].forEach(t=>{const g=el.querySelector(`.rcn-gauge[data-c="${t}"]`);if(!g)return;let ms=b.t[t];if(run(t))ms=Math.max(0,ms-dt);const f=Math.max(0,Math.min(1,ms/v.T));
  g.querySelector(".tm").textContent=mmss(ms);const lit=ms>0?Math.ceil(f*10-1e-6):0;g.querySelectorAll(".sg").forEach((s,i)=>s.classList.toggle("on",i<lit));g.querySelector(".nd").style.transform=`rotate(${(-90+180*f).toFixed(1)}deg)`;g.classList.toggle("low",ms<=5000&&ms>0);g.classList.toggle("out",ms<=0)})};
 const pp=()=>{if(v.ph==="pick"&&v.pk){const r=Math.max(0,v.pk.dl-api.now());const b=el.querySelector(".rcn-pt i");if(b)b.style.width=(r/150)+"%";const s=el.querySelector(".rcn-ps");if(s)s.textContent=Math.ceil(r/1000)+"s"}
  if(v.ph==="reveal"&&v.rv){const r=v.rv.go-api.now();const c=el.querySelector(".rcn-cd");if(c){const lab=r>CD_MS?"":r>2000?"3":r>1000?"2":r>0?"1":"انطلق!";if(c.textContent!==lab){c.textContent=lab;c.classList.remove("pop");void c.offsetWidth;c.classList.add("pop");try{const f=api.sfx&&(lab==="انطلق!"?api.sfx.start:lab?api.sfx.tick:null);f&&f()}catch(e){}}}}};
 paint();pp();if(run(v.turn)||v.ph==="pick"||v.ph==="reveal")st.ti=setInterval(()=>{paint();pp()},100)}
function reveal(G,ctx,ok){const now=ctx.now();if(G.hz)G.hz=0;else{G.t[G.turn]-=now-G.last}G.last=now;const it=G.deck[G.i]||{};
 G.ans={nm:String(it.nm||"").split("/")[0],ok,s:G.turn,until:now+ANS_MS};ctx.later&&ctx.later(ANS_MS+20)}
function advance(G,ctx){const a=G.ans;G.ans=null;if(a.ok){G.ok[G.turn]++;G.turn=1-G.turn}G.last=G.shown=ctx.now();nextPic(G)}
const ansH=v=>v&&v.ans?`<div class="rc-ans ${v.ans.ok?"ok":"no"}"><small>${v.ans.ok?"✓ الإجابة":"⏭ انسكبت"}</small><b>${esc(v.ans.nm||"—")}</b></div>`:"";
function right(G,ctx){ctx.log(`${teamName(sd(G,G.turn))} عرف الصورة ✓`,"act");reveal(G,ctx,1)}
function selfHit(el,a){const st=el._st,v=st&&st.v;if(!v||!v.self||!v.mine||v.ph!=="play"||v.hz||!v.pic||st.api.view)return false;
 const k=v.turn+":"+v.pic.k+":"+v.R;if(st.sentK===k&&Date.now()-st.sentT<1200)return true;st.sentK=k;st.sentT=Date.now();
 try{const f=st.api.sfx[a==="ok"?"ok":"whoosh"];f&&f()}catch(x){}
 el.querySelectorAll("[data-rcself]").forEach(b=>b.disabled=true);setTimeout(()=>el.querySelectorAll("[data-rcself]").forEach(b=>b.disabled=false),1200);
 st.api.send(a,{k:v.pic.k});return true}
function bindR(el){if(el._rcB)return;el._rcB=1;
 const kd=e=>{if(!el.isConnected){document.removeEventListener("keydown",kd);return}if(e.repeat||/^(INPUT|TEXTAREA|BUTTON)$/.test(e.target.tagName))return;const a=e.code==="Space"||e.code==="Enter"?"ok":e.code==="KeyS"?"skip":"";if(a&&selfHit(el,a))e.preventDefault()};
 document.addEventListener("keydown",kd);
 el.addEventListener("submit",e=>{const f=e.target.closest('[data-rc]');if(!f)return;e.preventDefault();const st=el._st;if(!st||!st.v||!st.v.can)return;const i=f.querySelector("input");const x=i.value.trim();if(!x)return;i.value="";st.api.send("ans",x)});
 el.addEventListener("click",e=>{const pk=e.target.closest("[data-rcpk]");if(pk){const st=el._st;if(!st||!st.v||!st.v.pk)return;pk.disabled=true;try{st.api.sfx.click&&st.api.sfx.click()}catch(x){}if(st.v.role==="host")st.api.ctl("pick",{id:pk.dataset.rcpk});else st.api.send("pick",pk.dataset.rcpk);return}
  const sb=e.target.closest("[data-rcself]");if(sb){selfHit(el,sb.dataset.rcself);return}
  if(!e.target.closest("[data-rcskip]"))return;const st=el._st;if(!st||!st.v||!st.v.can)return;st.api.sfx.click&&st.api.sfx.click();st.api.send("skip",1)})}
const RCSS=`.rc-opts:has(.im),.rcn-opts:has(.im){display:grid!important;grid-template-columns:repeat(4,minmax(0,1fr));gap:10px;max-width:760px;width:100%}@media(max-width:640px){.rc-opts:has(.im),.rcn-opts:has(.im){grid-template-columns:repeat(2,minmax(0,1fr))}}
.rc-opts .rc-op.im,.rcn-opts .rcn-op.im{display:flex;flex-direction:column;align-items:stretch;gap:6px;padding:6px!important;border-radius:16px;overflow:hidden;transition:transform .15s,box-shadow .15s}.rc-op.im img,.rcn-op.im img{width:100%;aspect-ratio:4/3;object-fit:cover;border-radius:10px;background:#fff}.rc-op.im span,.rcn-op.im span{font-weight:900}.rc-op.im:not(:disabled):hover,.rcn-op.im:not(:disabled):hover{transform:translateY(-3px) scale(1.03);box-shadow:0 0 0 3px #ffd23f,0 0 20px #ffd23f88}
.rc-sel{background:#0a0826;border:4px solid #ffc21a;box-shadow:5px 5px 0 #000;margin-top:10px;color:#fff}.rc-pk b{font-size:clamp(20px,4.6vw,30px);font-weight:900}.rc-sel .muted{color:#cfd4ff}
.rc-pk,.rc-rv{display:flex!important;min-height:300px;flex-direction:column;align-items:center;justify-content:center;gap:10px;padding:14px;text-align:center}
.rc-opts{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:8px;width:100%;max-width:560px}
.rc-op{font:900 clamp(15px,3.4vw,20px) Tajawal,sans-serif;padding:12px 6px;background:#261d6e;color:#fff;border:3px solid #ffc21a;box-shadow:3px 3px 0 #000;cursor:pointer;min-height:56px;touch-action:manipulation}
.rc-op:disabled{opacity:.75;cursor:default;border-color:#5a52a0}.rc-op:not(:disabled):active{transform:translate(2px,2px);box-shadow:1px 1px 0 #000}
.rc-pt{width:100%;max-width:560px;height:10px;background:#0a0826;border:2px solid #000;overflow:hidden}.rc-pt i{display:block;height:100%;width:100%;background:linear-gradient(90deg,#ff4d4d,#ffc21a);transition:width .1s linear}
.rc-cn{font-family:Lalezar,Tajawal,sans-serif;font-weight:400;font-size:clamp(34px,8vw,64px);color:#ffc21a;text-shadow:4px 4px 0 #000;animation:rcPop .6s}
.rc-cd{font-family:"Px",Lalezar,Tajawal,sans-serif;font-size:clamp(48px,12vw,96px);line-height:1;color:#fff;text-shadow:4px 4px 0 #000;min-height:1em}.rc-cd.pop{animation:rcPop .5s}
@media(max-width:560px){.rc-opts{grid-template-columns:repeat(2,minmax(0,1fr))}}
@keyframes rcPop{0%{transform:scale(.5);opacity:0}60%{transform:scale(1.12);opacity:1}100%{transform:scale(1)}}`;
if(!document.getElementById("rcCss")){const s=document.createElement("style");s.id="rcCss";s.textContent=RCSS;document.head.appendChild(s)}
})();
