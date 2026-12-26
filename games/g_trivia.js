/* =====================================================================
   لوحة الأسئلة (على أجهزة اللاعبين) — بالتصميم القديم
   فئة مكشوفة + 10 تلميحات مخفية. الفريق اللي عليه الدور يقشط/يفتح أي تلميح من جواله،
   والهوست يقدر يفك أي تلميح بعد. كل تلميح ينفتح يخصم 10 من الـ100.
   اللاعب يكتب الإجابة وتوصل للهوست، والهوست يحكم: صح أو غلط. 3 محاولات.
   ===================================================================== */
(function(){
"use strict";
const N=window.NET,X=window.TFH;if(!N||!X)return;
const {esc,n,TC,teamName}=N;
const HP=()=>X.HP||[];
/* r97: المبالغ بالدولار من تسعيرة الموقع (نفس الحساب البنكي) */
const M$=p=>{const T=window.TFH_MONEY;const r=T?T.rate("trivia"):1;const v=Math.round((+p||0)*r);return T?T.fmt(v):String(v)};
const shuffle=a=>{a=a.slice();for(let i=a.length-1;i>0;i--){const j=Math.floor(Math.random()*(i+1));[a[i],a[j]]=[a[j],a[i]]}return a};
const QT=100000; /* وقت كل سؤال: 100 ثانية ظاهرة للكل */
function newQ(G){G.qdl=0;const k=G.qi,K=G.K||2;G.q={own:(G.first+k)%K,stl:0,p:G.qs[k],team:(G.first+k)%K,open:[],tries:3,gs:[],pend:null,done:false,won:0};
 /* اختيار الفئة: اللاعب/الفريق اللي عليه الدور يختار من 6 فئات (لو ما اختار خلال 25 ثانية تنختار عشوائي) */
 const opts=catOpts(G);if(opts.length>1){G.opts=opts;G.ph="pick";G.pdl=0}else{G.opts=null;G.ph="ready"}}
/* الفئات اللي باقي فيها أسئلة ما انسألت: 6 عشوائية من كل الفئات بالتساوي */
function catOpts(G){const used=new Set(G.qs.slice(0,G.qi));const cnt={};HP().forEach((p,i)=>{if(!used.has(i)&&p&&p.c)cnt[p.c]=(cnt[p.c]||0)+1});
 return shuffle(Object.keys(cnt)).slice(0,6)}
function pickCat(G,ctx,c,by){if(G.ph!=="pick"||!G.opts||!G.opts.includes(c))return"";const used=new Set(G.qs.slice(0,G.qi));
 const pool=[...HP().keys()].filter(i=>!used.has(i)&&HP()[i].c===c);if(!pool.length)return"خلصت أسئلة هالفئة";
 G.qs[G.qi]=pool[Math.floor(Math.random()*pool.length)];G.q.p=G.qs[G.qi];G.ph="ready";G.opts=null;G.pdl=0;ctx.log(`${by} اختار فئة: ${c}`,"act");return true}
/* p43: تصحيح تلقائي متساهل: كلمة وحدة من الإجابة تكفي، والأخطاء الإملائية البسيطة تنقبل */
const AR_N=t=>String(t||"").toLowerCase().replace(/[\u064B-\u0652\u0670\u0640]/g,"").replace(/[أإآٱ]/g,"ا").replace(/ة/g,"ه").replace(/ى/g,"ي").replace(/ؤ/g,"و").replace(/ئ/g,"ي").replace(/[^\u0621-\u064Aa-z0-9\s]/g," ").replace(/\s+/g," ").trim();
const AR_T=w=>{w=w.replace(/^و(?=ال)/,"");if(w.length>3&&w.startsWith("ال"))w=w.slice(2);return w};
const AR_STOP=new Set(["كره","برج","رجل","سلطنه","دوله","مدينه","شركه","لعبه","نادي","جزيره","عظيم","في","من","the","of","بحر","بحري","بحريه","جبل","قصر","نافوره","ملك"]);
function lev(a,b){if(a===b)return 0;const m=a.length,n2=b.length;if(Math.abs(m-n2)>2)return 9;let p=Array.from({length:n2+1},(_,j)=>j);for(let i=1;i<=m;i++){const c=[i];for(let j=1;j<=n2;j++)c[j]=Math.min(p[j]+1,c[j-1]+1,p[j-1]+(a[i-1]===b[j-1]?0:1));p=c}return p[n2]}
const near=(a,b)=>{const L=Math.min(a.length,b.length);if(L<2)return a===b;const d=lev(a,b);return d===0||(L>=4&&d<=1)||(L>=7&&d<=2)};
function flash(html,k){let o=document.getElementById("trxFlash");if(!o){o=document.createElement("div");o.id="trxFlash";o.setAttribute("role","status");document.body.appendChild(o)}
 o.className="trx-flash "+k;o.innerHTML=html;void o.offsetWidth;o.classList.add("on");clearTimeout(o._t);o._t=setTimeout(()=>o.classList.remove("on"),2600)}
function isRight(guess,ans){const G=AR_N(guess),A=AR_N(ans);if(!G||!A)return false;
 const g=G.split(" ").map(AR_T).filter(Boolean),a=A.split(" ").map(AR_T).filter(Boolean);
 const gj=g.join(""),aj=a.join("");if(near(gj,aj))return true;
 if(gj.length>=3&&aj.length>=3&&/[a-z\u0621-\u064A]/.test(gj)&&(aj.includes(gj)||gj.includes(aj)))return true;
 const L=w=>/[a-z\u0621-\u064A]/.test(w);const ak=a.filter(w=>w.length>=2&&L(w)&&!AR_STOP.has(w));
 return ak.some(x=>g.some(y=>y.length>=2&&L(y)&&!AR_STOP.has(y)&&near(x,y)))}
function wrongAns(G,ctx){const q=G.q;q.tries--;if(q.tries<=0){const K=G.K||2;
  if(N.MODE.md==="ind"&&K>=2&&!q.stl&&potOf(q)>0){q.stl=1;q.team=(q.own+1)%K;q.tries=1;if(G.qdl)G.qdl=Math.max(G.qdl,ctx.now()+30000);ctx.log(`السؤال انتقل لـ ${teamName(q.team)} بمحاولة وحدة`,"sys");return true}
  settle(G,ctx,false)}return true}
const potOf=q=>Math.max(0,100-q.open.length*10);
function openHint(G,ctx,i,by){const q=G.q,p=HP()[q.p];if(!p||!(i>=0&&i<p.h.length)||q.done)return"";if(q.open.includes(i))return true;q.open.push(i);q.fresh=i;ctx.log(`${by} فتح التلميح ${n(i+1)} (−10)`,"act");return true}

N.reg({
 id:"trivia",title:"لوحة الأسئلة",
 how:"الفريق اللي عليه الدور <b>يختار فئة السؤال</b> من 6 فئات، وبعدها كل سؤال له <b>فئة</b> مكشوفة و<b>10 تلميحات مخفية</b>. الفريق اللي عليه الدور يقشط أي تلميح من جواله، وكل تلميح ينفتح يخصم <b>10 نقاط</b> من الـ100 (والهوست يقدر يفك تلميح بعد). بعدها يكتبون الإجابة و<b>تتصحح تلقائيًا فورًا</b> (كلمة وحدة من الإجابة تكفي). عندهم <b>100 ثانية</b> و<b>3 محاولات</b>، وإذا صابوا ياخذون النقاط اللي باقية.",
 defaults:()=>({n:2}),
 setupHTML(o){return`<div class="nx-opts"><b>عدد الأسئلة</b><span>${N.MODE.md==="ind"?(N.SD().length>4?"سؤال لكل لاعب":"سؤالين لكل لاعب"):"سؤالين لكل فريق"}، كل سؤال 100 نقطة ويخصم 10 مع كل تلميح · وقت السؤال 100 ثانية</span></div>`},
 check(ctx){if(!HP().length)return"ما لقينا أسئلة";if(N.MODE.md==="ind")return N.SD().filter(t=>ctx.team(t).length).length>=2?"":"تحتاج لاعبين اثنين على الأقل";for(const t of N.SD())if(!ctx.team(t).length)return`${teamName(t)} يحتاج لاعب واحد على الأقل`;return""},
 init(ctx,o){const per=N.SD().length>4?1:2;let idx=shuffle([...HP().keys()]);while(idx.length<per*Math.max(2,N.SD().length))idx=idx.concat(shuffle([...HP().keys()]));
  const K=N.SD().length;while(idx.length<per*K)idx=idx.concat(shuffle([...HP().keys()]));const G={K,qs:idx.slice(0,per*K),qi:0,first:Math.floor(Math.random()*K),sc:N.ZZ(),gid:N.rid(6)};newQ(G);return G},
 view(G,who,ctx){const q=G.q,p=HP()[q.p]||{c:"",h:[],a:""};const host=who.role==="host";
  const meT=who.role==="player"?who.side:null,play=G.ph==="play"&&!q.done;
  const v={stl:!!q.stl,own:q.own,ph:G.ph,k:G.qi,n:G.qs.length,team:q.team,cat:G.ph==="pick"?"":p.c,pot:potOf(q),tries:q.tries,sc:G.sc.slice(),meT,host,
   canOpen:play&&(host||meT===q.team),canAns:play&&meT===q.team&&!q.pend,
   hints:p.h.map((h,i)=>({i,o:q.open.includes(i)||q.done,x:(q.open.includes(i)||q.done)?h:""})),fresh:q.fresh,
   cats:G.ph==="pick"?(G.opts||[]):null,canPick:G.ph==="pick"&&meT===q.team,pdl:G.pdl||0,qdl:play&&G.qdl||0,to:!!q.to,
   gs:q.gs.slice(-6),pend:q.pend?{nm:q.pend.nm,x:q.pend.x}:null,done:q.done,won:q.won,last:G.qi>=G.qs.length-1};
  if((q.done||host)&&G.ph!=="pick")v.ans=p.a;
  if(host){v.status=ctx.team(q.team).map(pl=>({pid:pl.pid,sd:q.team,r:"يلعب",x:q.pend?"ينتظر حكمك":G.ph==="play"?"يجاوب…":"",now:G.ph==="play"}));
   v.secret=`<p>الإجابة: <b>${esc(p.a)}</b></p>${q.pend?`<p>إجابة ${esc(q.pend.nm)}: <b>«${esc(q.pend.x)}»</b></p>`:""}`;
   if(G.ph==="pick")v.secret=`<p>${esc(teamName(q.team))} يختار الفئة…</p>`;
   v.ctl=G.ph==="pick"?[{c:"rcat",t:"🎲 اختر فئة عشوائية",manual:true}]:G.ph==="ready"?[{c:"start",t:"▶ اعرض اللوحة وابدأ"},{c:"skip",t:"⏭ سؤال ثاني",ghost:true}]
    :G.ph==="play"?(q.pend?[{c:"ok",t:`✓ صح: «${q.pend.x}»`,manual:true},{c:"no",t:"✕ غلط",manual:true}]:[])
      .concat([{c:"give",t:"🏳 اكشف الإجابة (بدون نقاط)",ghost:true}])
    :G.ph==="res"?[{c:"next",t:v.last?"🏁 اعرض النتيجة النهائية":"⏭ السؤال التالي"}]:[]}
  if(G.ph==="over")v.final=true;
  return v},
 act(G,who,a,d,ctx){const q=G.q;if(a==="cat"){if(who.side!==q.team)return"الاختيار للي عليه الدور";if(G.ph!=="pick")return"";return pickCat(G,ctx,String(d||""),who.name)}if(who.side!==q.team)return N.MODE.md==="ind"?"مو دورك، تابع اللوحة":"مو دور فريقك، تابع اللوحة";if(G.ph!=="play"||q.done)return"انتظر السؤال";
  if(a==="open")return openHint(G,ctx,+d,who.name);
  if(a==="ans"){const txt=String(d||"").trim().slice(0,60);if(!txt)return"اكتب الإجابة";const p=HP()[q.p]||{};const ok=isRight(txt,p.a);
   q.pend=null;q.gs.push({nm:who.name,x:txt,ok});ctx.log(`${who.name} جاوب: «${txt}» ${ok?"✓":"✗"}`,"act");
   if(ok){settle(G,ctx,true);return true}return wrongAns(G,ctx)}
  return""},
 ctl(G,c,d,ctx){const q=G.q;
  if(c==="rcat"&&G.ph==="pick"&&G.opts){return pickCat(G,ctx,G.opts[Math.floor(Math.random()*G.opts.length)],"القرعة")}
  if(c==="start"&&G.ph==="ready"){G.ph="play";return true}
  if(c==="skip"&&G.ph==="ready"){const used=new Set(G.qs);const pool=[...HP().keys()].filter(i=>!used.has(i));if(!pool.length)return"خلصت الأسئلة";G.qs[G.qi]=pool[Math.floor(Math.random()*pool.length)];newQ(G);return true}
  if(c==="hint"&&G.ph==="play")return openHint(G,ctx,+d,"الهوست");
  if(c==="ok"&&G.ph==="play"&&q.pend){q.gs.push({nm:q.pend.nm,x:q.pend.x,ok:true});q.pend=null;settle(G,ctx,true);return true}
  if(c==="no"&&G.ph==="play"&&q.pend){q.gs.push({nm:q.pend.nm,x:q.pend.x,ok:false});q.pend=null;return wrongAns(G,ctx)}
  if(c==="give"&&G.ph==="play"){q.pend=null;settle(G,ctx,false);return true}
  if(c==="next"&&G.ph==="res"){if(G.qi>=G.qs.length-1){G.ph="over";return true}G.qi++;newQ(G);return true}
  return""},
 tick(G,ctx){/* ما تعلق اللعبة: الفريق ما جاوب خلال 100 ثانية = تنكشف الإجابة بدون نقاط */
  if(G.ph==="pick"&&G.opts){const now=ctx.now();if(!G.pdl){G.pdl=now+25000;return true}if(now>=G.pdl){pickCat(G,ctx,G.opts[Math.floor(Math.random()*G.opts.length)],"انتهى الوقت · القرعة");return true}return false}
  const q=G.q;if(G.ph!=="play"||!q||q.done||q.pend){if(G.qdl)G.qdl=0;return false}
  const now=ctx.now();if(!G.qdl){G.qdl=now+QT;return true}
  if(now>=G.qdl){G.qdl=0;q.to=1;ctx.log("خلص وقت السؤال: انكشفت الإجابة بدون نقاط","sys");settle(G,ctx,false);return true}return false},
 render(el,v,api){
  if(!v||v.ph==null){el.innerHTML='<div class="act"><p class="muted">…</p></div>';return}
  const st=el._st||(el._st={});st.v=v;st.api=api;bindT(el);
  /* r97: العنوان ونتيجة الفرق موجودة فوق في إطار اللعبة، فهنا نخلي النتيجة بس للنهاية */
  const sc=`<div class="trx-sc sm">${N.SD().map(t=>`<div style="--tc:${TC[t]}"><span>${esc(api.teamName(t))}</span><b dir="ltr">${M$(v.sc[t])}</b></div>`).join("")}</div>`;
  if(v.final){const w=(a=>{const mx=Math.max(...a),t=a.map((x,i)=>x===mx?i:-1).filter(i=>i>=0);return t.length===1?t[0]:-1})(v.sc);const h=`<div class="hz trx-old trx2">${sc}<div class="verdict"><h3>${w<0?"تعادل!":"🏆 فاز "+esc(api.teamName(w))}</h3></div></div>`;if(el._h!==h){el._h=h;el.innerHTML=h}return}
  const T=api.teamName(v.team),mine=v.meT===v.team;
  if(v.ph==="pick"){const ic=c=>({"أكلة":"🍔","دولة":"🌍","جهاز":"📱","شركة سيارات":"🚗","لاعب كرة قدم":"⚽","لعبة بلايستيشن":"🎮","دولة عربية":"🕌","مدينة سعودية":"🏙️","حيوان":"🦁","أكلة شعبية":"🍲","حلويات":"🍰","فاكهة":"🍎","مشروب":"🥤","رياضة":"🏅","معلم سياحي":"🗽","مهنة":"👷","الفضاء":"🚀","جسم الإنسان":"🫀","أداة":"🔧","مدينة عالمية":"🌆","طائر":"🦜","كائن بحري":"🐙","حشرة":"🐝","أكلة عالمية":"🍕","خضار":"🥕","وسيلة مواصلات":"🚆","عالِم":"🔬","اختراع":"💡","ظاهرة طبيعية":"🌈","نبتة":"🌴","أدوات المطبخ":"🍳","ملابس":"👕","معلم سعودي":"🕌"})[c]||"🌐";
   const ttl=v.canPick?(N.MODE.md==="ind"?"🎯 دورك! اختر فئة السؤال":"🎯 دوركم! اختاروا فئة السؤال"):`${esc(T)} ${N.MODE.md==="ind"?"يختار":"يختارون"} الفئة…`;
   const h=`<div class="hz trx-old trx2"><div class="hhead trx-pickh" style="--tc:${TC[v.team]}"><div><div class="k">السؤال ${n(v.k+1)} من ${n(v.n)}</div><div class="cat">${ttl}</div><div class="who">${v.canPick?"اضغط على الفئة اللي تبيها":"لو ما اختاروا خلال 25 ثانية تنختار عشوائي"}</div></div></div><div class="trx-cats">${(v.cats||[]).map(c=>`<button type="button" class="trx-cat" data-cat="${esc(c)}"${v.canPick?"":" disabled"}><i aria-hidden="true">${ic(c)}</i><b>${esc(c)}</b></button>`).join("")}</div></div>`;
   if(el._h!==h){el._h=h;st.key="";el.innerHTML=h}return}
  const who=v.ph==="ready"?"استعدوا… اللوحة جاية":v.done?"":v.stl&&!v.done?(mine?"🎯 السؤال وصلك! محاولة وحدة على النقاط الباقية":`السؤال انتقل لـ ${esc(T)} بمحاولة وحدة`):mine?(N.MODE.md==="ind"?"🎯 دورك! اقشط أي تلميح واكتب الإجابة":"🎯 دوركم! اقشطوا أي تلميح واكتبوا الإجابة"):v.host?`يلعب الحين: ${esc(T)} · تقدر تفك أي تلميح بالضغط عليه`:`يلعب الآن: ${esc(T)}`;
  const head=`<div class="hhead" style="--tc:${TC[v.team]}"><div><div class="k">السؤال ${n(v.k+1)} من ${n(v.n)} · الفئة</div><div class="cat"><i aria-hidden="true">🌐</i>${esc(v.cat)}</div><div class="who">${who}</div></div><div class="pot"><i class="trx2-star" aria-hidden="true">★</i><b dir="ltr">${M$(v.pot)}</b><span>الجائزة</span></div></div>`;
  const hint=v.canOpen?`<p class="scr-hint">${v.host?"اضغط أي مربع عشان تفك التلميح للمتسابقين":"اقشط أي مربع بإصبعك أو اضغطه"}، وكل تلميح ينفتح يخصم ${M$(10)} من الجائزة</p>`:"";
  const tiles=`<div class="tiles">${v.hints.map(h=>h.o?`<div class="tl o${h.i===v.fresh&&!v.done?" new":""}"><i>${n(h.i+1)}</i><span>${esc(h.x)}</span></div>`
   :v.canOpen?`<div class="tl sc" data-t="${h.i}" tabindex="0" role="button" aria-label="افتح التلميح ${n(h.i+1)} (−10)"><canvas></canvas></div>`
   :`<div class="tl sc lock" data-t="${h.i}" title="التلميحات يفتحها الفريق اللي عليه الدور"><canvas></canvas></div>`).join("")}</div>`;
  const tries=`<div class="tries"><span>المحاولات</span>${[0,1,2].map(i=>`<i class="${i<v.tries?"":"x"}"></i>`).join("")}</div>`;
  const gs=v.gs.length?`<ul class="trx-gs">${v.gs.map(g=>`<li class="${g.ok?"ok":"no"}"><b>${esc(g.nm)}:</b> ${esc(g.x)} ${g.ok?"✓":"✗"}</li>`).join("")}</ul>`:"";
  const pend=v.pend&&!v.done?`<div class="trx-pend">⏳ ${v.host?"إجابة":"إجابة"} ${esc(v.pend.nm)}: <b>«${esc(v.pend.x)}»</b> ${v.host?"— احكم عليها من الأزرار":"· بانتظار حكم الهوست"}</div>`:"";
  const form=v.canAns?`<form class="trx-f" data-ans="1"><input name="a" maxlength="60" autocomplete="off" placeholder="${N.MODE.md==="ind"?"اكتب إجابتك…":"اكتب إجابة فريقك…"}" dir="auto"><button class="btn" type="submit">أرسل الإجابة ✓</button></form>`:"";
  const res=v.done?`<div class="verdict"><h3>${v.won?`صح! +${M$(v.won)} لـ ${esc(T)}`:v.to?"⏱ خلص الوقت":"خلصت المحاولات"}</h3><div class="ans">الإجابة: <b>${esc(v.ans||"")}</b></div></div>`:"";
  const key=JSON.stringify([v.ph,v.k,v.hints.map(h=>h.o),v.tries,v.gs,v.pend,v.done,v.canOpen,v.canAns,v.sc]);
  if(st.key===key)return;const keepTxt=el.querySelector(".trx-f input")?.value||"";const hadFocus=document.activeElement&&el.contains(document.activeElement)&&document.activeElement.name==="a";
  /* p49: نتيجة الإجابة تطلع فورًا فوق الشاشة للكل (صح + النقاط، أو غلط + المحاولات الباقية) */
  const fresh=(st.gn||0)<v.gs.length&&st.qk===v.k;
  if(st.done!==v.done&&v.done){const f=v.won?api.sfx.ok:api.sfx.no;f&&f.call(api.sfx);flash(v.won?`✓ صح! +${M$(v.won)} لـ ${esc(T)}`:`${v.to?"⏱ خلص الوقت":"✗ خلصت المحاولات"} · الإجابة: ${esc(v.ans||"")}`,v.won?"ok":"no")}
  else if(!v.done&&fresh&&!v.gs[v.gs.length-1].ok){try{api.sfx.no&&api.sfx.no()}catch(_){}const g=v.gs[v.gs.length-1];flash(`✗ غلط: «${esc(g.x)}» · باقي ${n(v.tries)} ${v.tries===1?"محاولة":"محاولات"}`,"no")}
  st.done=v.done;st.gn=v.gs.length;st.qk=v.k;
  st.key=key;el._h="";el.innerHTML=`<div class="hz trx-old trx2">${head}${v.ph==="play"&&!v.done?'<div class="trx-tm" role="timer"><span aria-hidden="true">⏱</span><b dir="ltr">100</b><i><u></u></i></div>':""}${sc}${res}${pend}${form}${gs}${hint}${tiles}${tries}</div>`;
  el.querySelectorAll(".tl.sc").forEach(scInit);clk(el);
  const inp=el.querySelector(".trx-f input");if(inp){inp.value=keepTxt;if(hadFocus){inp.focus();try{inp.setSelectionRange(inp.value.length,inp.value.length)}catch(e){}}}}
});
function settle(G,ctx,ok){const q=G.q;q.done=true;G.ph="res";if(ok){q.won=potOf(q);G.sc[q.team]+=q.won;ctx.add(q.team,q.won,"لوحة الأسئلة",`tr:${G.gid}:${G.qi}`)}else q.won=0;
 ctx.log(ok?`لوحة الأسئلة: ${teamName(q.team)} جاوبوا صح +${n(q.won)}`:`لوحة الأسئلة: ما انحلّ السؤال`,"sys")}
/* القشط: نفس شكل اللوحة القديمة */
function scInit(el){const cv=el.querySelector("canvas");if(!cv)return;const W=Math.max(40,Math.round(el.clientWidth/2)||60),H=Math.max(40,Math.round(el.clientHeight/2)||56);cv.width=W;cv.height=H;const x=cv.getContext("2d"),i=+el.dataset.t;
 /* r97: بطاقة قشط فضية (نفس روح التصميم الجديد): خطوط فضية + علامة استفهام + رقم التلميح */
 const g=x.createLinearGradient(0,0,W,H);g.addColorStop(0,"#e9e6ff");g.addColorStop(.5,"#b9b4dc");g.addColorStop(1,"#d8d4f2");x.fillStyle=g;x.fillRect(0,0,W,H);
 x.fillStyle="#ffffff40";for(let k=-H;k<W;k+=6){for(let y=0;y<H;y++)if((y+k)%3)x.fillRect(k+y,y,1,1)}
 x.fillStyle="#8a84b844";for(let k=0;k<W*H/40;k++)x.fillRect((k*37)%W,(k*53)%H,1,1);
 x.direction="ltr";x.textAlign="center";x.textBaseline="middle";const f=Math.max(10,Math.round(Math.min(W/2.4,H/1.5)));x.font="900 "+f+"px Tajawal, sans-serif";x.fillStyle="#ffffffaa";x.fillText("?",W/2+1,H/2+2);x.fillStyle="#5b3fc4";x.fillText("?",W/2,H/2+1);
 x.fillStyle="#2a1a6e";x.beginPath();x.moveTo(W,0);x.lineTo(W-Math.max(8,W*.22),0);x.lineTo(W,Math.max(8,H*.38));x.closePath();x.fill();
 x.font="700 "+Math.max(6,Math.round(f*.32))+"px Tajawal, sans-serif";x.fillStyle="#fff";x.textAlign="right";x.textBaseline="top";x.fillText(String(i+1),W-2,1);
 x.globalCompositeOperation="destination-out";el._sc={x,W,H,cnt:0,sent:false}}
function scPos(el,e){const r=el.getBoundingClientRect(),s=el._sc;return[(e.clientX-r.left)/r.width*s.W,(e.clientY-r.top)/r.height*s.H]}
function scDot(el,px,py){const s=el._sc,r=Math.max(2,Math.round(s.W/9));s.x.fillRect(Math.round(px-r),Math.round(py-r),r*2,r*2);s.cnt++}
/* عداد السؤال: يعدّ عند الكل، ويحمر آخر 15 ثانية */
function clk(el){const b=el.querySelector(".trx-tm"),st=el._st;if(!b||!st||!st.v)return;const d=st.v.qdl,l=d?Math.max(0,Math.min(QT,d-st.api.now())):QT,s=Math.ceil(l/1000);
 b.lastElementChild.firstChild.style.transform=`scaleX(${l/QT})`;if(b._s===s)return;b._s=s;b.children[1].textContent=s;b.classList.toggle("low",s<=15);if(st.cs!==s&&s<=5&&s>0){try{st.api.sfx.tick&&st.api.sfx.tick()}catch(_){}}st.cs=s}
function bindT(el){if(el._trB)return;el._trB=1;const iv=setInterval(()=>{if(!el.isConnected){clearInterval(iv);el._trB=0;return}clk(el)},200);
 const send=(t)=>{const s=t._sc;if(!s||s.sent)return;s.sent=true;const st=el._st;t.classList.add("gone","wait");setTimeout(()=>{if(t.isConnected&&t.classList.contains("wait")){t.classList.remove("gone","wait");s.sent=false;try{scInit(t)}catch(_){}}},4000);try{st.api.sfx.pop&&st.api.sfx.pop()}catch(e){}
  if(st.v.host)st.api.ctl("hint",+t.dataset.t);else st.api.send("open",+t.dataset.t)};
 el.addEventListener("pointerdown",e=>{const t=e.target.closest(".tl.sc:not(.lock)");if(!t||!t._sc)return;e.preventDefault();try{t.setPointerCapture(e.pointerId)}catch(_){}t._down=true;t._moved=0;scDot(t,...scPos(t,e))});
 el.addEventListener("pointermove",e=>{const t=e.target.closest(".tl.sc:not(.lock)");if(!t||!t._down||!t._sc)return;t._moved++;scDot(t,...scPos(t,e));if(t._sc.cnt>14)send(t)});
 el.addEventListener("pointerup",e=>{const t=e.target.closest(".tl.sc:not(.lock)");if(!t||!t._down)return;t._down=false;send(t)});
 el.addEventListener("keydown",e=>{const t=e.target.closest(".tl.sc:not(.lock)");if(t&&(e.key==="Enter"||e.key===" ")){e.preventDefault();send(t)}});
 el.addEventListener("click",e=>{const b=e.target.closest(".trx-cat");if(!b||b.disabled)return;const st=el._st;el.querySelectorAll(".trx-cat").forEach(x=>x.disabled=true);b.classList.add("on");try{st.api.sfx.pick&&st.api.sfx.pick()}catch(_){}st.api.send("cat",b.dataset.cat)});
 el.addEventListener("submit",e=>{const f=e.target.closest(".trx-f");if(!f)return;e.preventDefault();const st=el._st;const i=f.querySelector("input"),txt=i.value.trim();if(!txt)return;i.value="";st.api.send("ans",txt)})}
})();
