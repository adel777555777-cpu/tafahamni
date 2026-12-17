/* =====================================================================
   سباق الوقت (على أجهزة اللاعبين)
   كل فريق له ساعة. تطلع صورة للكل، والفريق اللي عليه الدور يكتب اسمها من جواله.
   إذا صابوا ينتقل الدور للفريق الثاني وتوقف ساعتهم. اللي تخلص ساعته أول يخسر.
   ===================================================================== */
(function(){
"use strict";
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
const RND={id:"rnd",nm:"عشوائية 🎲"};
function pool(){return cats().filter(c=>c.items.filter(it=>String(it.nm||"").trim()).length>=8)}
function catNm(id){if(id==="rnd")return RND.nm;const c=cats().find(c=>c.id===id);return c?c.nm:id}
function opts(G){const ex=G.lastCat;const P=shuffle(pool().map(c=>c.id).filter(id=>id!==ex));const o=P.slice(0,5);if(ex!=="rnd")o.push("rnd");else if(P[5])o.push(P[5]);return o}
function deckFor(G,id){const ids=id==="rnd"?pool().map(c=>c.id):[id];const U=new Set(G.used||[]);let d=deckOf(ids).filter(it=>it.nm&&!U.has(it.cat+"|"+it.nm));if(d.length<4){const nms=new Set(deckOf(ids).map(it=>it.cat+"|"));G.used=(G.used||[]).filter(k=>!nms.has(k.slice(0,k.indexOf("|")+1)));d=deckOf(ids).filter(it=>it.nm)}return d}
function mark(G){const it=G.deck[G.i];if(it){G.used=G.used||[];const k=it.cat+"|"+it.nm;if(!G.used.includes(k))G.used.push(k)}}
function nextPic(G){G.i++;if(G.i>=G.deck.length){const d=G.cat?deckFor(G,G.cat):[];G.deck=d.length?d:shuffle(G.deck);G.i=0}G.gs=[];mark(G)}
const PICK_MS=15000,REV_MS=2600,CD_MS=3000;
function cap(G,ctx,t){const L=ctx.team(t)||[];const on=L.filter(p=>p.on!==false);return(on[0]||L[0]||{}).pid||null}
function startPick(G,ctx){const now=ctx.now();const by=G.R%2?1-G.cp0:G.cp0;G.pk={by,cap:cap(G,ctx,by),opts:opts(G),dl:now+PICK_MS};G.ph="pick";G.hz=0;G.sh=0;G.gs=[]}
function choose(G,ctx,id,how){if(G.ph!=="pick"||!G.pk||!G.pk.opts.includes(id))return false;const now=ctx.now();G.cat=id;G.lastCat=id;G.deck=deckFor(G,id);G.i=0;mark(G);G.turn=G.pk.by;
 G.rv={id,nm:catNm(id),by:G.pk.by,how,at:now,go:now+REV_MS+CD_MS};G.pk=null;G.ph="reveal";ctx.log(`سباق الوقت · الجولة ${n((G.R|0)+1)}: ${teamName(G.rv.by)} اختار «${G.rv.nm}»${how==="auto"?" (تلقائي)":how==="host"?" (الهوست)":""}`,"sys");return true}
N.reg({
 id:"race",title:"سباق الوقت",
 how:"كل فريق له <b>ساعة</b>. تطلع صورة للفريقين، والفريق اللي عليه الدور يقول اسمها بصوت عالي بأسرع وقت. إذا صابوا تنتقل الصورة الجاية للفريق الثاني وتوقف ساعتهم. تقدرون تتخطون الصورة لو صعبة، بس الساعة تمشي. <b>اللي تخلص ساعته أول يخسر الجولة.</b> اللعبة <b>3 جولات كاملة</b>، وكل جولة للفائز فيها <b>50</b> نقطة (أعلى شي 150). <b>قبل كل جولة يختار قائد فريق فئة الصور</b> من 6 فئات (عنده 15 ثانية، وإذا خلص الوقت تنختار عشوائي)، والفرق تتناوب على الاختيار، وأول فريق يختار بالقرعة. ما تتكرر نفس الفئة جولتين ورا بعض، وما تتكرر الصور. بعد الاختيار تنعرض الفئة للكل وعد تنازلي 3 ثواني، ووقت الاختيار ما ينحسب من وقتكم. <b>الهوست يتحكم بكل شيء</b>: يبدأ الوقت، ولما تقولون الاسم صح يضغط «صح» ويروح الدور للفريق الثاني، ويقدر يتخطى الصورة أو يوقف الوقت أي لحظة.",
 defaults:()=>({T:30,sel:((X.RC&&X.RC.sel)||["flags"]).slice()}),
 setupHTML(o){const cs=cats();return`<div class="nx-opts"><b>وقت كل فريق</b><div class="seg2">${[20,30,45,60].map(v=>`<button type="button" data-nx="opt" data-k="T" data-v="${v}" aria-pressed="${String(o.T)===String(v)}">${n(v)} ثانية</button>`).join("")}</div></div><p class="muted nx-small">الفئات: ${esc(cs.filter(c=>(o.sel||[]).includes(c.id)).map(c=>c.nm).join("، ")||"—")} (تتغير من صفحة سباق الوقت القديمة)</p>`},
 check(ctx,o){const sel=(o&&o.sel)||((X.RC&&X.RC.sel)||["flags"]);if(!deckOf(sel).length)return"اختر فئة فيها صور";for(const t of [0,1])if(!ctx.team(t).length)return`${teamName(t)} يحتاج لاعب واحد على الأقل`;return""},
 init(ctx,o){const T=([20,30,45,60].includes(+o.T)?+o.T:30)*1000;const sel=(o.sel&&o.sel.length?o.sel:((X.RC&&X.RC.sel)||["flags"]));
  const t0=Math.random()<.5?0:1;return{deck:deckOf(sel),i:0,T,t:[T,T],turn:t0,st0:t0,cp0:t0,R:0,rw:[],ph:"ready",last:0,gs:[],ok:[0,0],used:[],gid:N.rid(6)}},
 view(G,who,ctx){const host=who.role==="host";const now=ctx.now();const t=G.t.slice();if(G.ph==="play"&&!G.hz)t[G.turn]=Math.max(0,t[G.turn]-(now-G.last));
  const it=G.deck[G.i]||{};const v={ph:G.ph,hz:!!G.hz,turn:G.turn,t,T:G.T,at:now,ok:G.ok.slice(),gs:G.gs.slice(-4),R:G.R|0,rw:(G.rw||[]).slice()};
  if(G.ph==="pick"&&G.pk){const P=G.pk;v.pk={by:P.by,cap:P.cap?ctx.pname(P.cap):"",dl:P.dl,me:who.role==="player"&&who.pid===P.cap,mine:who.role==="player"&&who.side===P.by,opts:P.opts.map(id=>({id,nm:catNm(id)}))}}
  else{const P0=G.R%2?1-G.cp0:G.cp0;v.nextBy=P0}
  if(G.rv&&(G.ph==="reveal"||G.ph==="play"))v.rv={nm:G.rv.nm,by:G.rv.by,how:G.rv.how,at:G.rv.at,go:G.rv.go};
  if(G.ph!=="ready"&&G.ph!=="rend"&&G.ph!=="pick"&&G.ph!=="reveal")v.pic={src:it.src,svg:it.svg,emo:it.emo,cat:it.cat,ask:it.ask,k:G.i,nm:G.sh?it.nm:""};
  if(G.ph==="over"){v.final=true;v.w=G.w}
  v.can=false;v.mine=who.role==="player"&&who.side===G.turn;
  if(host){v.secret=`<p>الاسم: <b>${esc(it.nm||"(الهوست يحكم)")}</b></p>`;
   v.ctl=G.ph==="rend"?[{c:"nextr",t:`▶ الجولة ${n((G.R|0)+2)} من 3: اختيار الفئة`,manual:true}]:G.ph==="ready"?[{c:"start",t:"▶ ابدأ: اختيار الفئة",manual:true},{c:"swap",t:`⇄ خلّ ${teamName(1-G.cp0)} يختار أول`,ghost:true}]:G.ph==="pick"?[{c:"auto",t:"🎲 اختيار عشوائي الحين",ghost:true}]:G.ph==="play"?[{c:"right",t:"✓ صح، الدور للفريق الثاني",manual:true},{c:"skip",t:"⏭ تخطّي الصورة",ghost:true},{c:"hold",t:G.hz?"▶ كمّل الوقت":"⏸ إيقاف مؤقت",ghost:true},{c:"show",t:G.sh?"🙈 خبّ الإجابة":"👁 اعرض الإجابة للكل",ghost:true}]:[];
   v.status=G.ph==="pick"&&G.pk?ctx.team(G.pk.by).map(p=>({pid:p.pid,sd:G.pk.by,r:p.pid===G.pk.cap?"القائد":"",x:p.pid===G.pk.cap?"يختار الفئة…":"",now:p.pid===G.pk.cap})):ctx.team(G.turn).map(p=>({pid:p.pid,sd:G.turn,r:"دورهم",x:G.ph==="play"?"يجاوب…":"",now:G.ph==="play"}))}
  return v},
 act(G,who,a,d,ctx){if(a==="pick"){if(G.ph!=="pick"||!G.pk)return"وقت الاختيار خلص";if(who.side!==G.pk.by)return"بانتظار اختيار الفريق الآخر";if(who.pid!==G.pk.cap)return"قائد فريقك هو اللي يختار";return choose(G,ctx,String(d||""),"cap")||"اختيار غير صالح"}
  return"قولوا الاسم بصوت عالي، والهوست يحكم";if(G.ph!=="play")return"انتظر الهوست يبدأ الوقت";if(G.hz)return"الوقت متوقف ⏸";if(who.side!==G.turn)return"مو دور فريقك";
  if(a==="skip"){nextPic(G);return true}
  if(a==="ans"){const x=String(d||"").trim().slice(0,50);if(!x)return"";const it=G.deck[G.i];const ok=it&&it.nm&&match(x,it.nm);G.gs.push({nm:who.name,x,ok:!!ok});if(ok)right(G,ctx);return true}
  return""},
 ctl(G,c,d,ctx){if(c==="nextr"&&G.ph==="rend"){G.R=(G.R|0)+1;G.t=[G.T,G.T];startPick(G,ctx);return true}
  if(c==="swap"&&G.ph==="ready"){G.cp0=1-G.cp0;G.st0=G.cp0;G.turn=G.cp0;return true}
  if(c==="start"&&G.ph==="ready"){startPick(G,ctx);return true}
  if(c==="pick"&&G.ph==="pick")return choose(G,ctx,String((d&&d.id)||""),"host")||"";
  if(c==="auto"&&G.ph==="pick"&&G.pk){const o=G.pk.opts;return choose(G,ctx,o[Math.floor(Math.random()*o.length)],"auto")}if(c==="show"&&G.ph==="play"){G.sh=G.sh?0:1;return true}
  if(c==="hold"&&G.ph==="play"){if(G.hz){G.hz=0;G.last=ctx.now()}else{G.t[G.turn]-=ctx.now()-G.last;G.hz=1}return true}
  if(c==="right"&&G.ph==="play"){right(G,ctx);return true}if(c==="skip"&&G.ph==="play"){nextPic(G);return true}return""},
 tick(G,ctx){if(G.ph==="pick"&&G.pk&&ctx.now()>=G.pk.dl){const o=G.pk.opts;return choose(G,ctx,o[Math.floor(Math.random()*o.length)],"auto")}
  if(G.ph==="reveal"&&G.rv&&ctx.now()>=G.rv.go){G.ph="play";G.last=G.rv.go;G.hz=0;return true}
  if(G.ph!=="play"||G.hz)return false;const now=ctx.now();G.t[G.turn]-=now-G.last;G.last=now;
  if(G.t[G.turn]<=0){G.t[G.turn]=0;const w=1-G.turn,R=G.R|0;G.rw=G.rw||[];G.rw[R]=w;
   /* نظام النقاط المعتمد: 3 جولات كاملة، 50 لفائز كل جولة، تنحسب كل جولة مرة وحدة */
   ctx.add(w,50,`سباق الوقت · الجولة ${n(R+1)}`,`rc:${G.gid}:${R}`);ctx.log(`سباق الوقت · الجولة ${n(R+1)}: خلص وقت ${teamName(G.turn)}، فاز ${teamName(w)}`,"sys");
   if(R<2){G.ph="rend";G.lw=w}else{const c=[0,1].map(t=>G.rw.filter(x=>x===t).length);G.ph="over";G.w=c[0]===c[1]?-1:c[0]>c[1]?0:1}return true}
  return false},
 render(el,v,api){const st=el._st||(el._st={});st.v=v;st.api=api;bindR(el);
  if(!v||v.ph==null){el.innerHTML='<div class="act"><p class="muted">…</p></div>';return}
  const T=api.teamName;const clk=t=>`<div class="clock2${v.turn===t&&v.ph==="play"?" on":""}" data-c="${t}" style="--tc:${TC[t]}"><div class="nm" style="color:${TC[t]}">${esc(T(t))}</div><div class="tm" dir="ltr">0</div><div class="bar2"><i></i></div><div class="st">${v.final?(v.w===t?"فاز 🏆":"خلص الوقت"):v.turn===t?(v.ph==="play"?(v.hz?"⏸ متوقف":"الوقت يمشي"):"دوركم"):"بانتظار دوركم"}</div></div>`;
  let pic,sel="";const p=v.pic||{};
  const rws=[0,1].map(t=>(v.rw||[]).filter(x=>x===t).length);
  if(v.ph==="rend"){const w=(v.rw||[])[v.R];pic=`<div class="cover"><span class="muted">انتهت الجولة ${n(v.R+1)} من 3</span><b style="color:${TC[w]}">فاز ${esc(T(w))} بالجولة · +50</b><span class="muted">الجولة الجاية يبدأها الهوست</span></div>`}
  else if(v.ph==="ready")pic=`<div class="cover"><b>${esc(T(v.nextBy))} يختار الفئة أول</b><span class="muted">الفرق تتناوب على اختيار الفئة كل جولة. الهوست يبدأ.</span></div>`;
  else if(v.ph==="pick"&&v.pk){const P=v.pk;const bt=v.role==="host"||P.me;
   sel=`<div class="rc-pk"><span class="muted">الجولة ${n((v.R|0)+1)} من 3 · اختيار الفئة</span><b style="color:${TC[P.by]}">${P.me?"🎯 أنت القائد! اختر فئة الجولة":P.mine?`القائد ${esc(P.cap)} يختار الفئة…`:v.role==="host"?`${esc(T(P.by))} يختار الفئة`:"بانتظار اختيار الفريق الآخر"}</b>
   ${bt||P.mine||v.role==="pub"||v.role==="host"?`<div class="rc-opts">${P.opts.map(o=>`<button type="button" class="rc-op" data-rcpk="${esc(o.id)}"${bt?"":" disabled"}>${esc(o.nm)}</button>`).join("")}</div>`:""}
   <div class="rc-pt"><i></i></div><span class="rc-ps muted" dir="ltr"></span>${v.role==="host"?'<span class="muted">تقدر تختار بدالهم، ولو خلص الوقت تنختار فئة عشوائية.</span>':""}</div>`}
  else if(v.ph==="reveal"&&v.rv){sel=`<div class="rc-rv"><span class="muted">${esc(T(v.rv.by))} ${v.rv.how==="auto"?"(اختيار تلقائي)":"اختار"}</span><b class="rc-cn">${esc(v.rv.nm)}</b><span class="rc-cd" dir="ltr"></span><span class="muted">يبدأ ${esc(T(v.turn))}</span></div>`}
  else if(v.final)pic=`<div class="cover"><span class="muted">خلص وقت ${esc(T(1-v.w))}</span><b>الفائز: ${esc(T(v.w))}</b></div>`;
  else pic=`<div class="ask">${esc(p.cat||"")} · ${esc(p.ask||"")}</div>${p.svg?`<svg viewBox="0 0 300 200" role="img">${p.svg}</svg>`:p.emo?`<span class="emo">${esc(p.emo)}</span>`:`<img src="${esc(p.src)}" alt="صورة السؤال">`}${v.hz?`<div class="cover"><b>⏸ إيقاف مؤقت</b></div>`:""}`;
  const extra=v.ph==="play"?`${p.nm?`<div class="answer show">${esc(p.nm)}</div>`:""}<p class="rcx-who" style="color:${TC[v.turn]}">${v.mine?"🎯 دوركم! قولوا الاسم بصوت عالي":"يجاوب الحين: "+esc(T(v.turn))}</p>
   ${v.gs.length?`<ul class="trx-gs">${v.gs.map(g=>`<li class="${g.ok?"ok":"no"}"><b>${esc(g.nm)}:</b> ${esc(g.x)} ${g.ok?"✓":"✗"}</li>`).join("")}</ul>`:""}
   ${v.can?`<form class="trx-f" data-rc="1"><input name="a" maxlength="50" autocomplete="off" placeholder="اكتب الاسم…" dir="auto"><button class="btn" type="submit">✓</button></form>`:""}`:"";
  const rstrip=`<div class="rc-rnd"><span>الجولة <b>${n(Math.min(3,(v.R|0)+1))}</b> من 3</span>${[0,1].map(t=>`<span style="color:${TC[t]}">${esc(T(t))}: <b>${n(rws[t])}</b> ${rws[t]===1?"جولة":"جولات"} · <b dir="ltr">${n(rws[t]*50)}</b></span>`).join("")}</div>`;
  const h=`<div class="rcx2 rc-old">${rstrip}${sel?`<div class="rc-sel">${sel}</div>`:`<div class="duel">${clk(0)}<div class="pic">${pic}</div>${clk(1)}</div>`}${extra}</div>`;
  const key=JSON.stringify([v.ph,v.hz,v.turn,p.k,p.nm,v.gs,v.mine,v.final,v.R,v.rw,v.pk&&v.pk.opts,v.pk&&v.pk.cap,v.rv&&v.rv.nm,v.nextBy]);
  if(st.key!==key){const keep=el.querySelector(".trx-f input");const kv=keep&&keep.value;st.key=key;el.innerHTML=h;const ni=el.querySelector(".trx-f input");if(ni&&kv&&st.lastPic===p.k)ni.value=kv;st.lastPic=p.k}
  st.base={t:v.t.slice(),local:api.now()};clearInterval(st.ti);
  const paint=()=>{if(!el.isConnected){clearInterval(st.ti);return}const b=st.base,dt=api.now()-b.local;[0,1].forEach(t=>{const c=el.querySelector(`.clock2[data-c="${t}"]`);if(!c)return;let ms=b.t[t];if(v.ph==="play"&&!v.hz&&t===v.turn)ms=Math.max(0,ms-dt);const s=ms/1000;c.querySelector(".tm").textContent=s>=10?String(Math.ceil(s)):s.toFixed(1);c.querySelector(".bar2 i").style.width=Math.max(0,ms/v.T*100)+"%";c.classList.toggle("low",ms<=5000)})};
  const pp=()=>{if(v.ph==="pick"&&v.pk){const r=Math.max(0,v.pk.dl-api.now());const b=el.querySelector(".rc-pt i");if(b)b.style.width=(r/150)+"%";const s=el.querySelector(".rc-ps");if(s)s.textContent=Math.ceil(r/1000)+"s"}
   if(v.ph==="reveal"&&v.rv){const r=v.rv.go-api.now();const c=el.querySelector(".rc-cd");if(c){const lab=r>CD_MS?"":r>2000?"3":r>1000?"2":r>0?"1":"انطلق!";if(c.textContent!==lab){c.textContent=lab;c.classList.remove("pop");void c.offsetWidth;c.classList.add("pop");try{const f=api.sfx&&(lab==="انطلق!"?api.sfx.start:lab?api.sfx.tick:null);f&&f()}catch(e){}}}}};
  paint();pp();if((v.ph==="play"&&!v.hz)||v.ph==="pick"||v.ph==="reveal")st.ti=setInterval(()=>{paint();pp()},100)}
});
function right(G,ctx){if(G.hz){G.hz=0}G.ok[G.turn]++;ctx.log(`${teamName(G.turn)} عرفوا الصورة ✓`,"act");G.turn=1-G.turn;G.last=ctx.now();nextPic(G)}
function bindR(el){if(el._rcB)return;el._rcB=1;
 el.addEventListener("submit",e=>{const f=e.target.closest('[data-rc]');if(!f)return;e.preventDefault();const st=el._st;if(!st||!st.v||!st.v.can)return;const i=f.querySelector("input");const x=i.value.trim();if(!x)return;i.value="";st.api.send("ans",x)});
 el.addEventListener("click",e=>{const pk=e.target.closest("[data-rcpk]");if(pk){const st=el._st;if(!st||!st.v||!st.v.pk)return;pk.disabled=true;try{st.api.sfx.click&&st.api.sfx.click()}catch(x){}if(st.v.role==="host")st.api.ctl("pick",{id:pk.dataset.rcpk});else st.api.send("pick",pk.dataset.rcpk);return}
  if(!e.target.closest("[data-rcskip]"))return;const st=el._st;if(!st||!st.v||!st.v.can)return;st.api.sfx.click&&st.api.sfx.click();st.api.send("skip",1)})}
const RCSS=`.rc-sel{background:#0a0826;border:4px solid #ffc21a;box-shadow:5px 5px 0 #000;margin-top:10px;color:#fff}.rc-pk b{font-size:clamp(20px,4.6vw,30px);font-weight:900}.rc-sel .muted{color:#cfd4ff}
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
