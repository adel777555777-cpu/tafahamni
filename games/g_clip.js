/* =====================================================================
   اللعبة السادسة: توقع النهاية
   مقطع متزامن يوقف تلقائياً قبل النهاية → كل فريق يختار (4 خيارات) ويراهن
   10/20/30 بسرية (الهوست ما يشوف المبالغ وقت الاختيار) → كشف بالتتابع →
   يكمل المقطع عند الكل → صح = +المبلغ، غلط = −المبلغ (مثل اللعبة الأصلية).
   ===================================================================== */
(function(){
"use strict";
/* r102: المبالغ بالدولار */
const M$=p=>{const T=window.TFH_MONEY;const r=T?T.rate("clip"):1;const v=Math.round(Math.abs(+p||0)*r);return T?T.fmt(v):String(v)};
const N=window.NET,X=window.TFH;if(!N||!X)return;
const {esc,n,TC,teamName,sleep}=N;
const LET=X.LET||["أ","ب","ج","د"];
const shuffle=a=>{a=a.slice();for(let i=a.length-1;i>0;i--){const j=Math.floor(Math.random()*(i+1));[a[i],a[j]]=[a[j],a[i]]}return a};
const BETS=[10,20,30];
/* r84: خطوات الكشف لأي عدد (فرق = 2، فردي = 2 إلى 4): إجابة ثم مراهنة لكل طرف، بعدها يكمل المقطع ثم النتيجة */
const revL=k=>[...Array.from({length:k},(_,t)=>["o"+t,"b"+t]).flat(),"cont","res"];
const RV=G=>revL(G.pick.length);
const revT=k=>k==="cont"?"▶ كمّل المقطع للكل":k==="res"?"اعرض النتيجة والمكافآت":(k[0]==="o"?"اعرض إجابة ":"اعرض مراهنة ")+teamName(+k.slice(1));

const DUR={res:1800};
/* scene params that do not need the answer index to draw the part before the pause */
const PRE_NO_O=new Set([1,2,3,4]);
const DURS={},loading={};
function ensureDur(url){if(DURS[url]||loading[url]||typeof document==="undefined")return;loading[url]=1;try{const e=document.createElement("video");e.preload="metadata";e.muted=true;e.onloadedmetadata=()=>{DURS[url]=e.duration||0;N.ctx.save&&N.ctx.save()};e.onerror=()=>{DURS[url]=-1};e.src=url}catch(_){}}
function srcOf(G){return G.list[G.rn]}
function endOf(G){const s=srcOf(G);if(s.k==="cv"||s.k==="yt")return s.dur;const d=DURS[s.url];return d>0?d:Math.max((s.ps||0)+6,8)}
/* built-in clips store the pause as a fraction of the clip (≤1); uploaded ones in seconds */
function fixPause(s){if(s.ps!=null)return true;if(s.k==="cv"||s.k==="yt"){s.ps=s.pause;return true}const d=DURS[s.url];if(s.pause>1){s.ps=s.pause;return true}if(d>0){s.ps=+(s.pause*d).toFixed(2);return true}return false}
function newClip(G,ctx){const s=srcOf(G);G.ph="ready";G.play=null;G.pick=N.SD().map(()=>({o:null,b:null}));G.lk=N.SD().map(()=>false);G.rv={i:-1,at:0};G.auto=true;G.ci=N.rid(6);G.applied=[];if(s.k==="vid")ensureDur(s.url);fixPause(s)}
function phaseText(G){const r=`مقطع ${n(G.rn+1)} من ${n(G.list.length)}`;return{ready:`${r} · جاهز`,play:`${r} · يشتغل`,pick:`${r} · الاختيار والمراهنة`,rev:`${r} · الكشف`,fin:`${r} · النتيجة`,over:"انتهت اللعبة"}[G.ph]||""}
function playView(G,now){const P=G.play;if(!P)return null;return P.paused?{paused:true,t:P.t,from:P.from,to:P.to}:{at:P.at,from:P.from,to:P.to}}
/* مقطع يوتيوب ما اشتغل: قبل الكشف نبدّله ببديل، وأثناء الكشف نكمل بدون الفيديو */
function swapBroken(G,ctx,key){const s=srcOf(G);if(s.k!=="yt"||key!==s.y.id+":"+G.rn||G.ph==="fin"||G.ph==="over")return"";
 if(G.ph==="rev"){G.play={paused:true,t:endOf(G),from:s.ps,to:endOf(G),done:true};if(RV(G)[G.rv.i]==="cont"||RV(G)[G.rv.i+1]==="cont")advanceRev(G,ctx);ctx.log("المقطع ما اشتغل، كمّلنا الكشف","sys");return true}
 const nx=(G.res||[]).shift();if(nx)G.list[G.rn]=nx;else{const S=X.SCENES||[];if(!S.length)return"";const i=Math.floor(Math.random()*S.length),sc=S[i],p=sc.init();G.list[G.rn]={k:"cv",si:i,p,t:sc.t,opts:sc.opts.slice(),o:p.o,pause:sc.pause(p),dur:sc.dur(p)}}
 newClip(G,ctx);ctx.log("المقطع ما اشتغل، انحط مقطع بديل","sys");return true}
const OWN=c=>!!c&&c.kind==="file"&&/^clips\/pe\d+\.mp4$/.test(c.url||"");
const ytItem=c=>({k:"yt",y:{id:c.yid,s:c.start,e:c.start+c.end},t:c.title,opts:c.opts.slice(),o:c.o,pause:c.pause,dur:c.end,q:c.q,orient:c.orient});
function advanceRev(G,ctx){if(G.ph!=="rev")return"";if(G.rv.i>=RV(G).length-1){G.ph="fin";return true}const nx=RV(G)[G.rv.i+1];
 if(G.rv.i>=0&&RV(G)[G.rv.i]==="cont"&&G.play&&!G.play.done){/* host skipped the rest of the clip */G.play={paused:true,t:endOf(G),from:srcOf(G).ps,to:endOf(G),done:true}}
 G.rv.i++;G.rv.at=ctx.now();
 if(nx==="cont"){const s=srcOf(G);G.play={at:ctx.now()+500,from:s.ps,to:endOf(G)}}
 if(nx==="res"){const a=srcOf(G).o;N.SD().forEach(t=>{const pk=G.pick[t];if(pk.b==null||pk.o==null)return;const ok=pk.o===a,p=ok?pk.b:-pk.b;if(ctx.add(t,p,ok?"توقعوا النهاية صح":"توقع غلط",`cp:${G.ci}:${t}`))G.applied.push([t,p])})}
 return true}

N.reg({
 id:"clip",title:"توقع النهاية",skin:"gx-clip",
 how:"يشتغل مقطع عند الكل بنفس اللحظة ويوقف <b>قبل النهاية</b>. كل فريق يختار وش بيصير من <b>4 خيارات</b> ويراهن بـ<b>$10 أو $20 أو $30</b> بالسر، وما أحد يشوف اختيار الثاني ولا مبلغه. بعد الكشف يكمل المقطع: صح = تكسبون المبلغ، غلط = ينخصم.",
 defaults:()=>({n:6,src:"mix"}),
 setupHTML(o){const seg=(k,vals,lab,fmt)=>`<div class="nx-opts"><b>${lab}</b><div class="seg2">${vals.map(v=>`<button type="button" data-nx="opt" data-k="${k}" data-v="${v}" aria-pressed="${String(o[k])===String(v)}">${fmt(v)}</button>`).join("")}</div></div>`;
  return seg("n",[3,6,9],"عدد المقاطع",v=>n(v))+`<p class="muted nx-small">المقاطع اللي ترفعها أنت تشتغل في وضع «شاشة واحدة» بس، لأنها محفوظة على جهازك.</p>`},
 check(ctx){if(!(X.RCLIPS||[]).some(OWN))return"ما لقينا مقاطع";return""},
 init(ctx,o){const S=X.SCENES||[];
  /* p43: المقاطع المرفوعة والمقصوصة بس (clips/peNN.mp4)، بدون مقاطع مولّدة أو مرسومة أو يوتيوب */
  const RC=(X.RCLIPS||[]).filter(c=>OWN(c));
  const pool=RC.map(c=>({k:"vid",url:c.url,t:c.title,opts:c.opts.slice(),o:c.o,pause:c.pause,cat:c.cat||""}));
  const cnt=[3,6,9].includes(+o.n)?+o.n:6;
  /* المقاطع اللي انعرضت تتأخر حتى لو انقفل الموقع وانفتح: أول الجديدة بترتيب عشوائي، وبعدها الأقدم عرضًا */
  const kOf=x=>x.url||(x.y&&x.y.id)||("cv"+x.si);let U=[];try{U=JSON.parse(localStorage.getItem("tfm-clip-seen")||"[]")}catch(e){}if(!Array.isArray(U))U=[];
  const fresh=shuffle(pool.filter(x=>!U.includes(kOf(x)))),oldS=pool.filter(x=>U.includes(kOf(x))).sort((a,b)=>U.indexOf(kOf(a))-U.indexOf(kOf(b))),old=[];while(oldS.length)old.push(...shuffle(oldS.splice(0,12)));
  const src=[...fresh,...old];while(src.length<cnt)src.push(...shuffle(pool));
  /* تنويع: ما يجي نفس النوع (حيوانات، سيارات، مضحكة…) مرتين ورا بعض، ونوازن بين الأنواع */
  const list=[],cn={};while(list.length<cnt){const last=list.length?list[list.length-1].cat:null,win=cnt+4;let bi=0,bv=1e9;
   src.slice(0,win).forEach((x,i)=>{const v=(cn[x.cat]||0)*10+(x.cat===last?100:0);if(v<bv){bv=v;bi=i}});const x=src.splice(bi,1)[0];cn[x.cat]=(cn[x.cat]||0)+1;list.push(x)}
  {const now=list.map(kOf);try{localStorage.setItem("tfm-clip-seen",JSON.stringify([...U.filter(k=>!now.includes(k)),...now].slice(-200)))}catch(e){}}
  const L=list.map(s=>{if(s.k==="cv"){const sc=S[s.si],p=sc.init();return{k:"cv",si:s.si,p,t:sc.t,opts:sc.opts.slice(),o:p.o,pause:sc.pause(p),dur:sc.dur(p)}}return{...s}});
  const usedQ=new Set(L.map(s=>s.q).filter(Boolean));const res=shuffle(pool.filter(s=>s.k==="yt"&&!usedQ.has(s.q))).slice(0,4);
  window.TFH_AUTO&&TFH_AUTO.used("clip",L);
  const G={list:L,res,rn:0};newClip(G,ctx);return G},
 view(G,who,ctx){const s=srcOf(G),now=ctx.now();
  const role=who.role==="host"?"host":who.role==="spec"?(who.side==="n"?"pub":who.side):who.side;
  const meT=who.role==="player"?who.side:null;
  const base={ph:G.ph,rn:G.rn,n:G.list.length,phase:phaseText(G),title:s.t,qid:s.q||0,role,meT,lk:G.lk.slice(),turn:undefined};
  /* media: what every screen needs to play the clip in sync (never the answer index before the result) */
  const revealed=G.ph==="fin"||G.ph==="over"||(G.ph==="rev"&&G.rv.i>=RV(G).indexOf("cont"));
  if(s.k==="vid")base.src={k:"vid",url:s.url};else if(s.k==="yt")base.src={k:"yt",y:s.y,orient:s.orient,key:s.y.id+":"+G.rn};else{const p={...s.p};if(!revealed&&PRE_NO_O.has(s.si))delete p.o;base.src={k:"cv",si:s.si,p}}
  base.src.pause=s.ps;base.play=playView(G,now);
  if(G.ph!=="ready"&&G.ph!=="play")base.opts=s.opts;
  if(G.ph==="pick"&&N.isSeat(role)){base.mine={...G.pick[role]};if(who.role==="player"&&!G.lk[role])base.can=true}
  if(G.ph==="rev"||G.ph==="fin"||G.ph==="over"){const i=G.ph==="rev"?G.rv.i:RV(G).length-1,K=G.pick.length;
   base.rev={i,at:G.rv.at,show:Object.fromEntries(G.pick.map((pk,t)=>[t,{o:i>=2*t?pk.o:undefined,b:i>=2*t+1?pk.b:undefined}])),a:i>=2*K+1?s.o:undefined,cont:i>=2*K};base.rvn=K;
   base.last=G.rn>=G.list.length-1;if(G.ph==="over")base.final=true}
  if(who.role==="host"){
   base.status=N.SD().flatMap(t=>ctx.team(t).map(p=>({pid:p.pid,sd:t,r:"يتوقع",x:G.ph==="pick"?(G.lk[t]?"الفريق ثبّت ✓":"يختارون…"):G.ph==="play"?"يشاهد":"—",ok:G.lk[t],now:G.ph==="pick"&&!G.lk[t]})));
   base.secret=`<p>النهاية الصحيحة: <b>${LET[s.o]} · ${esc(s.opts[s.o])}</b></p><p class="muted nx-small">${G.ph==="pick"?"اختيارات الفرق ومبالغهم مخفية عنك لين الكشف.":""}</p>`;
   const nx=G.rv.i+1<RV(G).length?RV(G)[G.rv.i+1]:null,both=G.lk.every(Boolean);
   base.ctl=G.ph==="ready"?[{c:"play",t:"▶ شغّل المقطع للكل"}]
    :G.ph==="play"?[{c:"replay",t:"↺ أعد المقطع من البداية",ghost:true},{c:"stop",t:"⏸ وقّف هنا واعرض الخيارات",ghost:true}]
    :G.ph==="pick"?[{c:"reveal",t:both?"🎬 ابدأ الكشف":"🎬 ابدأ الكشف (بانتظار الفريقين)",off:!both},{c:"replay",t:"↺ أعد المقطع لين الوقفة",ghost:true}]
    :G.ph==="rev"?[{c:"next",t:nx?(nx==="cont"?revT(nx):"▶ "+revT(nx)):"▶ إنهاء"},...(nx==="cont"?[]:[{c:"auto",t:G.auto?"⏸ أوقف التشغيل التلقائي":"⏩ تشغيل تلقائي",ghost:true}])]
    :G.ph==="fin"?[{c:"nextc",t:base.last?"🏁 اعرض النتيجة النهائية":"⏭ المقطع التالي"},...(s.q&&window.TFH_AUTO&&TFH_AUTO.on?[{c:"report",t:"🚩 بلّغ عن المقطع",ghost:true}]:[])]:[]}
  return base},
 act(G,who,a,d,ctx){const t=who.side;if(!N.isSeat(t)||!G.pick[t])return"المتفرج ما يقدر يلعب";if(a==="broken")return swapBroken(G,ctx,d);if(G.ph!=="pick")return G.ph==="play"?"انتظروا لين يوقف المقطع":"";if(G.lk[t])return N.MODE.md==="ind"?"ثبّت اختيارك ✓":"فريقك ثبّت اختياره";
  const pk=G.pick[t];
  if(a==="sel"){const i=+d;if(!(i>=0&&i<srcOf(G).opts.length))return"";pk.o=i;return true}
  if(a==="bet"){const b=+d;if(!BETS.includes(b))return"";pk.b=b;return true}
  if(a==="lock"){if(pk.o==null||pk.b==null)return"اختاروا الإجابة والمبلغ أول";G.lk[t]=true;ctx.log(`${teamName(t)} ثبّتوا توقعهم (${who.name})`,"act");return true}
  return""},
 ctl(G,c,d,ctx){const now=ctx.now(),s=srcOf(G);
  if(c==="play"&&G.ph==="ready"){if(!fixPause(s))return"المقطع يحمّل… جرّب بعد ثانية";G.ph="play";G.play={at:now+(s.k==="yt"?1500:600),from:0,to:s.ps};return true}
  if(c==="replay"&&(G.ph==="play"||G.ph==="pick")){G.play={at:now+(s.k==="yt"?1500:600),from:0,to:s.ps,re:G.ph==="pick"};if(G.ph==="play")G.ph="play";return true}
  if(c==="stop"&&G.ph==="play"){const P=G.play,t=P&&!P.paused?Math.min(P.to,Math.max(0,(now-P.at)/1000)):s.ps;G.ph="pick";G.play={paused:true,t,from:0,to:t};return true}
  if(c==="reveal"&&G.ph==="pick"){if(!G.lk.every(Boolean))return N.MODE.md==="ind"?"بانتظار تثبيت كل اللاعبين":"بانتظار تثبيت الفريقين";G.ph="rev";G.play={paused:true,t:G.play&&G.play.paused?G.play.t:s.ps,from:0,to:s.ps};G.rv={i:-1,at:now};return advanceRev(G,ctx)}
  if(c==="next")return advanceRev(G,ctx);
  if(c==="broken")return swapBroken(G,ctx,d);
  if(c==="report"){window.TFH_AUTO&&s.q&&TFH_AUTO.reportMenu("clip",s.q);return true}
  if(c==="auto"){G.auto=!G.auto;return true}
  if(c==="nextc"&&G.ph==="fin"){if(G.rn>=G.list.length-1){G.ph="over";return true}G.rn++;newClip(G,ctx);return true}
  if(c==="redo"){(G.applied||[]).forEach(([t,p])=>ctx.add(t,-p,"إعادة المقطع: سحب مكافأته"));newClip(G,ctx);ctx.log("الهوست أعاد المقطع","sys");return true}
  return""},
 onPause(G,p,ctx){const P=G.play;if(!P||P.done)return;const now=ctx.now();if(p&&!P.paused){G.play={...P,paused:true,t:Math.min(P.to,Math.max(P.from,P.from+(now-P.at)/1000)),was:1}}else if(!p&&P.paused&&P.was){G.play={at:now+300-(P.t-P.from)*1000,from:P.from,to:P.to}}},
 tick(G,ctx){const now=ctx.now(),P=G.play;if(srcOf(G).ps==null&&fixPause(srcOf(G)))return true;
  /* ما تعلق اللعبة: الفريق اللي ما ثبّت خلال 45 ثانية ينقفل له اختيار عشوائي بأقل رهان */
  if(G.ph==="pick"&&!(P&&P.re&&!P.paused)){if(!G.pdl){G.pdl=now+45000;return true}if(now>=G.pdl){G.pdl=0;let ch=false;N.SD().forEach(t=>{if(G.lk[t])return;const pk=G.pick[t];if(pk.o==null)pk.o=Math.floor(Math.random()*srcOf(G).opts.length);if(pk.b==null)pk.b=Math.min(...BETS);G.lk[t]=true;ch=true;ctx.log(`خلص وقت ${teamName(t)}: انقفل اختيار عشوائي بأقل رهان`,"sys")});if(ch)return true}}
  else if(G.pdl)G.pdl=0;
  if(P&&!P.paused&&!P.done&&now>=P.at+(P.to-P.from)*1000+200){
   if(G.ph==="play"){G.ph="pick";G.play={paused:true,t:P.to,from:0,to:P.to};return true}
   if(G.ph==="pick"&&P.re){G.play={paused:true,t:P.to,from:0,to:P.to};return true}
   if(G.ph==="rev"&&RV(G)[G.rv.i]==="cont"){G.play={...P,paused:true,t:P.to,done:true};advanceRev(G,ctx);return true}}
  if(G.ph==="rev"&&G.auto){const s=RV(G)[G.rv.i];if(s!=="cont"&&RV(G)[G.rv.i+1]!=="cont"&&now-G.rv.at>(G.pick.length>4&&s!=="res"?550:(DUR[s]||900)+300)){advanceRev(G,ctx);if(G.ph==="fin")G.auto=false;return true}}
  return false},
 render(el,v,api){
  if(!v||v.ph==null){el.innerHTML='<div class="act"><p class="muted">…</p></div>';return}
  const st=el._st||(el._st={});bind(el);st.api=api;st.v=v;
  if(v.final){if(st.key!=="over"){st.key="over";stopMedia(el);el.innerHTML=`<div class="cpx"><div class="act" style="text-align:center"><h3>انتهت اللعبة!</h3><p class="muted">النتيجة النهائية في اللوحة فوق. الهوست يعتمدها وينتقل للعبة الجاية.</p></div></div>`;api.sfx.win&&api.sfx.win()}return}
  const key="c"+v.rn;
  if(st.key!==key){st.key=key;stopMedia(el);st.done=-1;st.optKey="";el._cpPick=null;
   el.innerHTML=`<div class="cpx"><div class="vf cpx-vf"><canvas width="960" height="540" hidden></canvas><video playsinline preload="auto" hidden></video><div class="lbl"><i></i>مقطع ${n(v.rn+1)} من ${n(v.n)} · ${esc(v.title)}</div><div class="cmid cpx-mid"></div><button type="button" class="mrx-snd cpx-snd" hidden>🔊 شغّل الصوت</button></div><div class="cpx-board"></div><div class="cpx-opts"></div><div class="cpx-foot"></div><div class="ledger cpx-led"></div></div>`}
  {const L=el._cpPick,m=v.mine;if(L&&(!m||((L.o==null||L.o===m.o)&&(L.b==null||L.b===m.b))))el._cpPick=null}
  media(el,v,api,st);paintMid(el,v,api);paintBoard(el,v,api);paintOpts(el,v,api,st);paintFoot(el,v,api)}
});

/* ---------------- client: synced media ---------------- */
function ytKill(el){if(el._yt){el._yt.destroy();el._yt=null}el._ytk="";const vf=el.querySelector(".cpx-vf");if(vf){vf.classList.remove("yton");const b=vf.querySelector(".cpyt");if(b)b.remove()}}
function stopMedia(el){ytKill(el);cancelAnimationFrame(el._raf);el._raf=0;clearInterval(el._vi);const vd=el.querySelector(".cpx-vf video");if(vd){try{vd.pause()}catch(_){}}}
/* مقطع يوتيوب: المشغّل ينزل أول ما يبدأ المقطع ويبقى لين نهاية الجولة، وكل الكتابات تحته */
function mediaYT(el,v,api,cv,vd){const S=v.src,vf=el.querySelector(".cpx-vf");cancelAnimationFrame(el._raf);el._raf=0;clearInterval(el._vi);
 vd.hidden=true;try{vd.pause()}catch(_){}
 if(!v.play){ytKill(el);cv.hidden=false;const c=cv.getContext("2d"),g=c.createLinearGradient(0,0,cv.width,cv.height);g.addColorStop(0,"#2a1408");g.addColorStop(1,"#120805");c.fillStyle=g;c.fillRect(0,0,cv.width,cv.height);return}
 if(!el._yt||!el._yt.isConnected||el._ytk!==S.key){ytKill(el);const b=document.createElement("div");b.className="cpyt"+(S.orient==="portrait"?" portrait":"");vf.insertBefore(b,vf.firstChild);vf.classList.add("yton");el._ytk=S.key;
  const P=el._yt=TFH_YT.mount(b,{id:S.y.id,s:S.y.s,e:S.y.e,pre:1.5});
  P.onerror=()=>{if(el._brk===S.key)return;el._brk=S.key;const cur=el._st&&el._st.v;if(window.TFH_AUTO&&cur&&cur.qid)TFH_AUTO.report("clip",cur.qid,"broken");api.host?api.ctl("broken",S.key):api.send("broken",S.key)}}
 const curT=()=>{const P=el._st&&el._st.v&&el._st.v.play;if(!P)return 0;if(P.paused)return P.t;return Math.min(P.to,Math.max(P.from,P.from+(api.now()-P.at)/1000))};
 const sync=()=>{const Pv=el._st&&el._st.v&&el._st.v.play,y=el._yt;if(!y||!y.isConnected){clearInterval(el._vi);return}
  if(!Pv){if(!y.paused)y.pause();return}
  y.limit=Pv.to;let t=curT();
  /* تمهيد قصير قبل بداية المقطع (يخفي عنوان يوتيوب) */
  const raw=Pv.paused?Pv.t:Pv.from+(api.now()-Pv.at)/1000,pre=Pv.from===0&&!Pv.paused&&raw<0&&raw>=-y.pre;
  if(pre)t=raw;
  if(Pv.paused||(api.now()<Pv.at&&!pre)){if(!y.paused)y.pause();const w=Pv.paused?t:(Pv.from===0?-y.pre:t);if(Math.abs(y.currentTime-w)>.25)y.currentTime=w;return}
  if(t>=Pv.to-.02){if(!y.paused)y.pause();if(Math.abs(y.currentTime-Pv.to)>.25)y.currentTime=Pv.to;return}
  if(Math.abs(y.currentTime-t)>.6)y.currentTime=t;
  if(y.paused){y.play().catch(()=>{if(!y.muted){y.muted=true;const sb=el.querySelector(".cpx-snd");if(sb)sb.hidden=false;y.play().catch(()=>{})}})}};
 sync();el._vi=setInterval(sync,120)}
function media(el,v,api,st){const cv=el.querySelector(".cpx-vf canvas"),vd=el.querySelector(".cpx-vf video");if(!cv||!vd)return;const S=v.src;
 if(S.k==="yt"&&window.TFH_YT){mediaYT(el,v,api,cv,vd);return}if(el._yt)ytKill(el);
 if(S.k==="vid"){cv.hidden=true;vd.hidden=false;if(vd.dataset.u!==S.url){vd.dataset.u=S.url;vd.src=S.url}}else{vd.hidden=true;cv.hidden=false}
 const curT=()=>{const P=el._st&&el._st.v&&el._st.v.play;if(!P)return 0;if(P.paused)return P.t;return Math.min(P.to,Math.max(P.from,P.from+(api.now()-P.at)/1000))};
 const draw=t=>{const sc=(X.SCENES||[])[S.si];if(!sc)return;const c=cv.getContext("2d");const cur=el._st.v.src;try{sc.draw(c,t,cur.p.o==null?{...cur.p,o:0}:cur.p)}catch(e){}};
 cancelAnimationFrame(el._raf);el._raf=0;clearInterval(el._vi);
 const P=v.play;
 if(S.k==="cv"){const loop=()=>{if(!cv.isConnected)return;draw(curT());const Pv=el._st.v.play;if(Pv&&!Pv.paused&&api.now()<Pv.at+(Pv.to-Pv.from)*1000+300)el._raf=requestAnimationFrame(loop);else el._raf=0};
  if(!P)draw(0);else loop();return}
 const sync=()=>{const Pv=el._st&&el._st.v&&el._st.v.play;if(!vd.isConnected){clearInterval(el._vi);return}
  if(!Pv){if(!vd.paused)vd.pause();if(vd.currentTime>.05&&el._st.v.ph==="ready")vd.currentTime=0;return}
  const t=curT();if(Pv.paused||api.now()<Pv.at){if(!vd.paused)vd.pause();if(Math.abs(vd.currentTime-t)>.08){try{vd.currentTime=t}catch(_){}}return}
  if(t>=Pv.to-.02){if(!vd.paused)vd.pause();if(Math.abs(vd.currentTime-Pv.to)>.1){try{vd.currentTime=Pv.to}catch(_){}}return}
  if(Math.abs(vd.currentTime-t)>.35){try{vd.currentTime=t}catch(_){}}
  if(vd.paused){const pr=vd.play();if(pr&&pr.catch)pr.catch(()=>{if(!vd.muted){vd.muted=true;const sb=el.querySelector(".cpx-snd");if(sb)sb.hidden=false;vd.play().catch(()=>{})}})}};
 sync();el._vi=setInterval(sync,120)}
function paintMid(el,v,api){const m=el.querySelector(".cpx-mid");if(!m)return;let h="";
 if(v.ph==="ready")h=api.host?`<button class="playb" type="button" data-cpx="play" aria-label="شغّل المقطع للكل"><span></span></button><b class="cpx-cap">اضغط عشان يشتغل عند الكل بنفس اللحظة</b>`:`<b class="cpx-cap">ركّزوا… المقطع بيوقف قبل النهاية</b>`;
 else if(v.ph==="pick"||(v.ph==="rev"&&!(v.rev&&v.rev.cont)))h=`<div class="pausebars"></div><div class="q">وش بيصير؟</div>`;
 if(m._h!==h){m._h=h;m.innerHTML=h}}
function paintBoard(el,v,api){const b=el.querySelector(".cpx-board");if(!b)return;let h="";
 if(v.ph==="pick")h=`<div class="syx-tms">${N.SD().map(t=>`<div class="syx-tm" style="--tc:${TC[t]}"><b>${esc(api.teamName(t))}</b><span class="${v.lk[t]?"ok":""}">${v.lk[t]?"ثبّتوا ✓":"يختارون…"}</span></div>`).join("")}</div>`;
 if(b._h!==h){b._h=h;b.innerHTML=h}}
function paintOpts(el,v,api,st){const box=el.querySelector(".cpx-opts");if(!box)return;
 if(!v.opts){if(box.firstChild){box.innerHTML="";st.optKey=""}return}
 const k=v.ph==="pick"?"pick"+(v.can?"c":v.mine?"t":""):"rev";
 if(st.optKey!==k){st.optKey=k;const click=v.ph==="pick"&&v.can;
  box.innerHTML=`<div class="copts">${v.opts.map((o,i)=>`<${click?'button type="button"':"div"} class="copt" data-o="${i}"${click?' aria-pressed="false"':""}><b>${LET[i]}</b><span>${esc(o)}</span><span class="who"></span></${click?"button":"div"}>`).join("")}</div>${v.ph==="pick"&&v.mine?`<div class="blk cpx-bet"><b>كم تراهنون؟</b><div class="bets">${BETS.map(b=>`<${click?'button type="button"':"span"} data-b="${b}" aria-pressed="false">${M$(b)}</${click?"button":"span"}>`).join("")}</div></div>`:""}`;
  if(v.ph==="pick")api.sfx.open&&api.sfx.open()}
 if(v.ph==="pick"&&v.mine){const loc=el._cpPick||{};const o=loc.o!=null?loc.o:v.mine.o,b=loc.b!=null?loc.b:v.mine.b;
  box.querySelectorAll(".copt").forEach((c,i)=>c.setAttribute("aria-pressed",o===i?"true":"false"));box.querySelectorAll("[data-b]").forEach(x=>x.setAttribute("aria-pressed",String(+x.dataset.b===b)))}
 if(v.rev){const R=v.rev;if(R.i<=st.done)return;const fresh=api.now()-R.at<2500;for(let s=st.done+1;s<=R.i;s++)revStep(el,v,api,s,fresh&&s===R.i);st.done=R.i}}
function revStep(el,v,api,s,anim){const R=v.rev,S=api.sfx||{},step=revL(v.rvn||2)[s];const cs=[...el.querySelectorAll(".cpx-opts .copt")];
 const chip=t=>{const sh=R.show[t];if(sh.o==null)return;const c=cs[sh.o];if(!c)return;const w=c.querySelector(".who");let x=w.querySelector(`[data-t="${t}"]`);if(!x){w.insertAdjacentHTML("beforeend",`<span data-t="${t}" class="cpx-chip${anim?" sus1":""}" style="background:${TC[t]}">${esc(api.teamName(t))}</span>`);x=w.querySelector(`[data-t="${t}"]`)}
  if(sh.b!=null&&!x.dataset.b){x.dataset.b=sh.b;x.insertAdjacentHTML("beforeend",` · <b>${M$(sh.b)}</b>`);if(anim){x.classList.remove("cpx-pop");void x.offsetWidth;x.classList.add("cpx-pop")}}};
 if(step&&(step[0]==="o"||step[0]==="b")){const t=+step.slice(1);chip(t);if(anim)(step[0]==="o"?S.pop&&S.pop(3):S.coin&&S.coin());return}
 if(step==="cont"){if(anim)S.start?S.start():S.open&&S.open();return}
 if(step==="res"){cs.forEach((c,i)=>{if(i===R.a)c.classList.add("ok")});const L=el.querySelector(".cpx-led");if(L&&!L.firstChild){L.innerHTML=N.SD().map(t=>{const sh=R.show[t];if(sh.o==null)return"";const ok=sh.o===R.a;return`<div class="${anim?"sus1":""}" style="border-inline-start:5px solid ${TC[t]}"><span>${esc(api.teamName(t))} ${ok?"توقعوا صح ✓":"توقعوا غلط ✗"}</span><span class="${ok?"p":"m"}">${ok?"+":"−"}${M$(sh.b)}</span></div>`}).join("")}
  if(anim){const any=N.SD().some(t=>R.show[t].o===R.a);any?(S.win&&S.win()):(S.no&&S.no())}}}
function paintFoot(el,v,api){const f=el.querySelector(".cpx-foot");if(!f)return;let h="";
 if(v.ph==="pick"&&v.can)h=`<button class="btn" type="button" data-cpx="lock">🔒 ثبّتوا التوقع والمبلغ</button><p class="muted nx-small">أي واحد من فريقك يقدر يختار ويثبّت. الفريق الثاني والهوست ما يشوفون اختياركم.</p>`;
 else if(v.ph==="pick"&&N.isSeat(v.role)&&v.lk[v.role])h=`<p class="syx-done">ثبّتوا ✓ بانتظار الفريق الثاني…</p>`;
 else if(v.ph==="pick")h=`<p class="muted">الفريقين يختارون ويراهنون بالسر…</p>`;
 else if(v.ph==="play")h=`<p class="muted">⏯ المقطع يشتغل عند الكل…</p>`;
 if(f._h!==h){f._h=h;f.innerHTML=h}
 const lb=f.querySelector('[data-cpx="lock"]');if(lb&&lb.dataset.armed!=="1"&&!lb.dataset.sent){const loc=el._cpPick||{},m=v.mine||{};lb.disabled=(loc.o!=null?loc.o:m.o)==null||(loc.b!=null?loc.b:m.b)==null}}
function bind(el){if(el._cpxB)return;el._cpxB=1;
 el.addEventListener("click",e=>{const st=el._st;if(!st||!st.v)return;const api=st.api,v=st.v;
  if(e.target.closest(".cpx-snd")){const vd=el._yt||el.querySelector(".cpx-vf video");if(vd){vd.muted=false;vd.play().catch(()=>{})}e.target.closest(".cpx-snd").hidden=true;return}
  const pb=e.target.closest('[data-cpx="play"]');if(pb&&api.host){api.ctl("play");return}
  if(!v.can)return;el._cpPick=el._cpPick||{};
  const o=e.target.closest("button.copt");if(o){const i=+o.dataset.o;el._cpPick.o=i;api.sfx.click&&api.sfx.click();api.send("sel",i);paintOpts(el,v,api,st);paintFoot(el,v,api);return}
  const b=e.target.closest("button[data-b]");if(b){const x=+b.dataset.b;el._cpPick.b=x;api.sfx.click&&api.sfx.click();api.send("bet",x);paintOpts(el,v,api,st);paintFoot(el,v,api);return}
  const lk=e.target.closest('[data-cpx="lock"]');if(lk){if(lk.dataset.armed!=="1"){lk.dataset.armed="1";const t0=lk.textContent;lk.textContent="اضغط مرة ثانية للتأكيد ✓";lk.classList.add("arm");setTimeout(()=>{if(lk.isConnected&&!lk.dataset.sent){lk.dataset.armed="";lk.textContent=t0;lk.classList.remove("arm")}},3000);return}
   api.sfx.lockIn&&api.sfx.lockIn();api.send("lock",1);lk.disabled=true;lk.dataset.sent="1"}})}
})();
