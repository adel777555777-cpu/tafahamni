/* =====================================================================
   اللعبة الثالثة: خمّن لعبة البلايستيشن
   مقطع متزامن للجميع → موافقة لاعب من كل فريق → 3 خيارات (كل لاعب بسرية)
   → تثبيت → كشف بالتتابع يتحكم فيه الهوست (الإجابة الصحيحة في خطوة مستقلة).
   ===================================================================== */
(function(){
"use strict";
/* r101: المبالغ بالدولار */
const M$=p=>{const T=window.TFH_MONEY;const r=T?T.rate("memo"):1;const v=Math.round((+p||0)*r);return T?T.fmt(v):String(v)};
const N=window.NET,X=window.TFH;if(!N||!X)return;
const {esc,n,TC,teamName,sleep}=N;
const Q=()=>X.MRQ||[];
const shuffle=a=>{a=a.slice();for(let i=a.length-1;i>0;i--){const j=Math.floor(Math.random()*(i+1));[a[i],a[j]]=[a[j],a[i]]}return a};
const REV=["b","r","ans","marks","pts"];
const REV_T={b:"اعرض اختيار لاعب الأزرق",r:"اعرض اختيار لاعب الأخضر",ans:"اكشف الإجابة الصحيحة",marks:"اعرض صح وغلط",pts:"احسب النقاط"};
const RT=["b","r"];const TOF={b:1,r:0};
/* r116: الوضع الفردي: كل لاعب مقعد لحاله (2 إلى 4) */
const SS=G=>G.S||[0,1],OO=G=>G.O||[1,0],RV=G=>G.REV||REV;
const revT=(k)=>REV_T[k]||(/^p\d$/.test(k)?`اعرض اختيار ${teamName(+k.slice(1))}`:k);
const DUR={p0:1800,p1:1800,p2:1800,p3:1800,b:1800,r:1800,ans:2600,marks:2200,pts:2600};
const DURS={};const loading={};
function ensureDur(v){if(/^a\d/.test(v))return;if(DURS[v]||loading[v]||typeof document==="undefined")return;loading[v]=1;try{const e=document.createElement("video");e.preload="metadata";e.muted=true;e.onloadedmetadata=()=>{DURS[v]=e.duration||0;N.ctx.save&&N.ctx.save()};e.onerror=()=>{DURS[v]=-1};e.src=`vid/${v}.mp4`}catch(_){}}
function clipLen(G){const d=G.dur||DURS[G.qs[G.rn].v];return d>0?d:0}

function part(G,ctx,t){const team=ctx.team(t);if(!team.length)return null;const cur=G.part[t];if(cur&&team.some(p=>p.pid===cur))return cur;return team[(G.rot[t]||0)%team.length].pid}
function newQ(G,ctx){const S0=SS(G),K=Math.max(...S0)+1;G.ph="ready";G.vid=null;G.appr=Array(K).fill(false);G.sel=Array(K).fill(null);G.lk=Array(K).fill(false);G.rv={i:-1,at:0};G.auto=false;G.qi=N.rid(6);G.applied=[];G.dur=0;
 G.part=Array(K).fill(null);S0.forEach(t=>{G.part[t]=part(G,ctx,t)});const q=G.qs[G.rn];if(q.y)G.dur=q.y.e-q.y.s;else ensureDur(q.v)}
const mapQ=q=>{const ord=window.TFH_MR&&TFH_MR.ord?TFH_MR.ord(q.v):shuffle([0,1,2]);return{v:q.v,p:q.p,y:q.y,q:q.q,o:ord.map(i=>q.o[i]),a:ord.indexOf(q.a)}};
/* مقطع يوتيوب ما اشتغل: سؤال بديل من الاحتياط، وإذا ما فيه نتجاوزه */
function swapBroken(G,ctx,v){const q=G.qs[G.rn];if(v!==q.v||G.ph==="rev"||G.ph==="fin"||G.ph==="over")return"";
 (G.applied||[]).forEach(([t,p])=>ctx.add(t,-p,"مقطع معطّل: سحب مكافأته"));
 const keep=G.part.slice(),nx=(G.res||[]).shift();
 if(nx){G.qs[G.rn]=nx;newQ(G,ctx);G.part=keep;ctx.log("المقطع ما اشتغل، انحط مقطع بديل","sys");return true}
 ctx.log("المقطع ما اشتغل، تجاوزناه","sys");
 if(G.rn>=G.qs.length-1){G.ph="over";return true}G.rn++;G.rot=G.rot.map(x=>x+1);newQ(G,ctx);return true}
function phaseText(G){const r=`المقطع ${n(G.rn+1)} من ${n(G.qs.length)}`;return{ready:`${r} · جاهز للتشغيل`,play:`${r} · يشتغل الحين`,ok:`${r} · بانتظار موافقة اللاعبين`,pick:`${r} · الاختيار`,rev:`${r} · الكشف`,fin:`${r} · انتهى الكشف`,over:"انتهت اللعبة"}[G.ph]||""}
function vidView(G,now){if(!G.vid)return null;const q=G.qs[G.rn],v=q.v,y=q.y;return G.vid.paused?{v,y,paused:true,off:G.vid.off,len:clipLen(G)}:{v,y,at:G.vid.at,len:clipLen(G)}}
function advanceRev(G,ctx){if(G.ph!=="rev")return"";if(G.rv.i>=RV(G).length-1){G.ph="fin";return true}G.rv.i++;G.rv.at=ctx.now();
 if(RV(G)[G.rv.i]==="pts"){const q=G.qs[G.rn];OO(G).forEach(t=>{if(G.sel[t]===q.a&&ctx.add(t,G.pts,`عرف «${q.o[q.a].t}» (${ctx.pname(G.part[t])})`,`mr:${G.qi}:${t}`))G.applied.push([t,G.pts])})}
 return true}

N.reg({
 id:"memo",title:"خمّن لعبة البلايستيشن",skin:"gx-memo",
 how:"يشتغل مقطع من لعبة <b>بلايستيشن</b> (من الجيل الأول للخامس) عند الكل بنفس اللحظة. بعد ما يخلص، لاعب من كل فريق يضغط <b>موافق</b>، وبعدها تطلع 3 أشرطة. كل لاعب يختار ويثبّت من جهازه بدون ما يشوف اختيار الثاني. الهوست يكشف الاختيارات ثم الإجابة الصحيحة. <b>5 أسئلة</b>، وكل إجابة صح = <b>10</b> نقاط لفريقها (أعلى شي 50)، والخطأ صفر.",
 defaults:()=>({n:5,pts:10,d:"mix"}),
 setupHTML(o){const seg=(k,vals,lab,fmt)=>`<div class="nx-opts"><b>${lab}</b><div class="seg2">${vals.map(v=>`<button type="button" data-nx="opt" data-k="${k}" data-v="${v}" aria-pressed="${o[k]===v}">${fmt(v)}</button>`).join("")}</div></div>`;
  return`<div class="nx-opts"><b>عدد الأسئلة</b><span>5 مقاطع، كل إجابة صح ${M$(10)} (أعلى شي ${M$(50)} للفريق)</span></div>`+seg("d",["mix","easy","medium","hard"],"المستوى",v=>({mix:"مختلط",easy:"سهل",medium:"متوسط",hard:"صعب"})[v])+`<p class="muted nx-small">كل مقطع يلعبه لاعب من كل فريق، ويتبدّلون بالدور. تقدر تغيّر اللاعب من لوحة التحكم.</p>`},
 check(ctx){if(N.MODE.md==="ind"){if(N.SD().filter(t=>ctx.team(t).length).length<2)return"تحتاج لاعبين اثنين على الأقل"}else for(const t of [0,1])if(!ctx.team(t).length)return`${teamName(t)} يحتاج لاعب واحد على الأقل`;if(!Q().length)return"ما لقينا المقاطع";return""},
 init(ctx,o){const cnt=5,A=window.TFH_AUTO,pool=A?A.filterMr(Q(),o.d,cnt):Q();
  const pick=window.TFH_MR?window.TFH_MR.pick:(a,k)=>shuffle(a).slice(0,k);
  const qs=(A?A.pickMr(Q(),o.d,cnt,pick):pick(Q(),cnt)).map(mapQ);
  const used=new Set(qs.map(q=>q.v));const res=shuffle(pool.filter(q=>q.y&&!used.has(q.v))).slice(0,4).map(mapQ);
  A&&A.used("mr",qs);
  const ind=N.MODE.md==="ind",S=ind?N.SD().filter(t=>ctx.team(t).length):[0,1],O=ind?S.slice():[1,0];
  const G={qs,res,rn:0,pts:10,rot:Array(Math.max(...S)+1).fill(0),part:[],S,O,REV:[...O.map(t=>"p"+t),"ans","marks","pts"]};newQ(G,ctx);return G},
 view(G,who,ctx){
  const q=G.qs[G.rn],now=ctx.now();
  const role=who.role==="host"?"host":who.role==="spec"?(who.side==="n"?"pub":who.side):who.side;
  const meT=who.role==="player"?who.side:null,isPart=meT!=null&&G.part[meT]===who.pid;
  const base={ph:G.ph,rn:G.rn,n:G.qs.length,plat:q.p,qid:q.q||0,phase:phaseText(G),pts:G.pts,role,isPart,meT,
   parts:SS(G).map(t=>({t,pid:G.part[t],nm:G.part[t]?ctx.pname(G.part[t]):"—",on:G.part[t]?ctx.online(G.part[t]):false})),
   appr:G.appr.slice(),lk:G.lk.slice(),revs:RV(G),ord:OO(G)};
  if(G.ph==="ready"||G.ph==="play"||G.ph==="ok"||(G.ph==="pick"&&G.vid&&G.vid.re))base.vid=vidView(G,now)||{v:q.v,y:q.y,idle:true};
  if(G.ph==="ok"&&isPart&&!G.appr[meT])base.canOk=true;
  if(G.ph==="pick"||G.ph==="rev"||G.ph==="fin"||G.ph==="over")base.opts=q.o.map(o=>o.img?{t:o.t,img:o.img}:{t:o.t,gen:o.gen});
  if(G.ph==="pick"){const t=SS(G).includes(role)?role:null;if(t!=null)base.mySel=G.sel[t];if(isPart&&!G.lk[meT])base.can=true}
  if(G.ph==="rev"||G.ph==="fin"||G.ph==="over"){const i=G.ph==="rev"?G.rv.i:RV(G).length-1;const K=OO(G).length;
   base.rev={i,at:G.rv.at,auto:G.auto,pick:Object.fromEntries(OO(G).map((t,k)=>[t,i>=k?G.sel[t]:undefined])),a:i>=K?q.a:undefined,marks:i>=K+1,pts:i>=K+2};
   base.last=G.rn>=G.qs.length-1;if(G.ph==="over")base.final=true}
  if(who.role==="host"){
   base.status=OO(G).map(t=>({pid:G.part[t]||"",sd:t,r:"يجاوب",x:G.ph==="ok"?(G.appr[t]?"وافق ✓":"ما وافق بعد…"):G.ph==="pick"?(G.lk[t]?"ثبّت ✓":G.sel[t]!=null?"اختار، ما ثبّت":"يختار…"):G.ph==="play"?"يشاهد":G.ph==="ready"?"جاهز":"—",ok:G.ph==="ok"?G.appr[t]:G.ph==="pick"?G.lk[t]:G.ph==="rev"||G.ph==="fin",now:(G.ph==="ok"&&!G.appr[t])||(G.ph==="pick"&&!G.lk[t])}));
   base.secret=`<p>الإجابة الصحيحة: <b>${esc(q.o[q.a].t)}</b> (${"ABC"[q.a]})</p>`+OO(G).map(t=>`<p style="color:${TC[t]}">${esc(teamName(t))}: ${G.sel[t]!=null?`<b>${esc(q.o[G.sel[t]].t)}</b>${G.lk[t]?" 🔒":" (ما ثبّت)"}`:"ما اختار"}</p>`).join("");
   const nx=G.rv.i+1<RV(G).length?RV(G)[G.rv.i+1]:null;const both=SS(G).every(t=>G.lk[t]);
   const sw=OO(G).filter(t=>ctx.team(t).length>1&&!G.lk[t]).map(t=>({c:"swap",d:t,t:`⇄ غيّر لاعب ${teamName(t)}`,ghost:true}));
   base.ctl=G.ph==="ready"?[{c:"play",t:"▶ شغّل المقطع للكل"},...sw]
    :G.ph==="play"?[{c:"replay",t:"↺ أعد المقطع من البداية",ghost:true},{c:"endvid",t:"⏭ أنهِ المقطع (انتقل للموافقة)",ghost:true}]
    :G.ph==="ok"?[{c:"replay",t:"↺ أعد المقطع",ghost:true},...sw]
    :G.ph==="pick"?[{c:"reveal",t:both?"🎬 ابدأ الكشف":"🎬 ابدأ الكشف (بانتظار التثبيت)",off:!both},{c:"replay",t:"↺ أعد المقطع للكل",ghost:true},...sw]
    :G.ph==="rev"?[{c:"next",t:nx?"▶ "+revT(nx):"▶ إنهاء الكشف"},{c:"auto",t:G.auto?"⏸ أوقف التشغيل التلقائي":"⏩ تشغيل تلقائي",ghost:true}]
    :G.ph==="fin"?[{c:"nextq",t:base.last?"🏁 اعرض النتيجة النهائية":"⏭ المقطع التالي"},...(q.q&&window.TFH_AUTO&&TFH_AUTO.on?[{c:"report",t:"🚩 بلّغ عن المقطع",ghost:true}]:[])]:[]}
  return base},
 act(G,who,a,d,ctx){const t=who.side;if(!SS(G).includes(t))return"المتفرج ما يقدر يلعب";
  if(a==="broken")return swapBroken(G,ctx,d);
  if(G.part[t]!==who.pid)return"مو دورك هالمقطع: يجاوب "+ctx.pname(G.part[t]);
  if(a==="ok"){if(G.ph!=="ok")return G.ph==="play"?"انتظر لين يخلص المقطع":"";if(G.appr[t])return"";G.appr[t]=true;ctx.log(`${who.name} وافق (${teamName(t)})`,"act");if(SS(G).every(x=>G.appr[x])){G.ph="pick";G.vid=null}return true}
  if(a==="sel"){if(G.ph!=="pick")return"";if(G.lk[t])return"ثبّتت إجابتك";const i=+d;if(!(i>=0&&i<3))return"";G.sel[t]=i;return true}
  if(a==="lock"){if(G.ph!=="pick")return"";if(G.lk[t])return"ثبّتت من قبل";if(G.sel[t]==null)return"اختر شريط أول";G.lk[t]=true;ctx.log(`${who.name} ثبّت إجابته (${teamName(t)})`,"act");return true}
  return"مو وقت هذا الإجراء"},
 ctl(G,c,d,ctx){const now=ctx.now(),q=G.qs[G.rn];
  if(c==="play"&&G.ph==="ready"){G.ph="play";G.vid={at:now+(q.y?1800:600)};if(!q.y)ensureDur(q.v);return true}
  if(c==="broken")return swapBroken(G,ctx,d);
  if(c==="report"){window.TFH_AUTO&&q.q&&TFH_AUTO.reportMenu("mr",q.q);return true}
  if(c==="replay"&&(G.ph==="play"||G.ph==="ok"||G.ph==="pick")){G.vid={at:now+(q.y?1800:600),re:G.ph==="pick"};if(G.ph!=="pick"){G.ph="play";G.appr=G.appr.map(()=>false)}return true}
  if(c==="endvid"&&G.ph==="play"){G.ph="ok";G.vid={paused:true,off:clipLen(G)*1000};ctx.log("الهوست أنهى المقطع","sys");return true}
  if(c==="swap"){const t=+d;if(!SS(G).includes(t)||G.lk[t]||G.ph==="rev"||G.ph==="fin")return"";const team=ctx.team(t);if(team.length<2)return`${teamName(t)} فيه لاعب واحد بس`;const i=team.findIndex(p=>p.pid===G.part[t]);G.part[t]=team[(i+1)%team.length].pid;G.rot[t]=(i+1)%team.length;G.appr[t]=false;G.sel[t]=null;return true}
  if(c==="reveal"&&G.ph==="pick"){if(!SS(G).every(t=>G.lk[t]))return"لازم كل اللاعبين يثبّتون أول";G.ph="rev";G.vid=null;G.rv={i:-1,at:now};return advanceRev(G,ctx)}
  if(c==="next")return advanceRev(G,ctx);
  if(c==="auto"){G.auto=!G.auto;return true}
  if(c==="nextq"&&G.ph==="fin"){if(G.rn>=G.qs.length-1){G.ph="over";return true}G.rn++;G.rot=G.rot.map(x=>x+1);newQ(G,ctx);return true}
  if(c==="redo"){(G.applied||[]).forEach(([t,p])=>ctx.add(t,-p,"إعادة المقطع: سحب مكافأته"));const keep=G.part.slice();newQ(G,ctx);G.part=keep;ctx.log("الهوست أعاد المقطع","sys");return true}
  return""},
 onPause(G,p,ctx){if(!G.vid)return;const now=ctx.now();if(p&&!G.vid.paused){G.vid={...G.vid,paused:true,off:Math.max(0,now-G.vid.at)}}else if(!p&&G.vid.paused&&G.ph==="play"){G.vid={...G.vid,paused:false,at:now-G.vid.off+300}}},
 tick(G,ctx){const now=ctx.now();let ch=false;const q=G.qs[G.rn];
  /* ما تعلق اللعبة: الموافقة بعد المقطع 20 ثانية، والاختيار 40 ثانية، وبعدها تكمل تلقائيًا (اللي ما اختار ما ياخذ نقاط) */
  if(G.ph==="ok"||G.ph==="pick"){const k=G.ph;if(G.wdk!==k){G.wdk=k;G.wdl=now+(k==="ok"?20000:40000);ch=true}
   else if(now>=G.wdl){G.wdk="";if(k==="ok"){G.appr=G.appr.map(()=>true);G.ph="pick";G.vid=null;ctx.log("بدأ الاختيار تلقائيًا","sys")}else{G.lk=G.lk.map(()=>true);ctx.log("خلص وقت الاختيار: انقفلت الإجابات","sys")}return true}}
  else if(G.wdk)G.wdk="";
  if(!G.dur&&DURS[q.v]>0){G.dur=DURS[q.v];ch=true}
  if(G.ph==="play"&&G.vid&&!G.vid.paused){const L=clipLen(G);if((L&&now>=G.vid.at+L*1000+250)||(!L&&DURS[q.v]===-1&&now>G.vid.at+60000)){G.ph="ok";G.vid={paused:true,off:L*1000};return true}}
  if(G.ph==="pick"&&G.vid&&G.vid.re){const L=clipLen(G);if(L&&now>G.vid.at+L*1000+500){G.vid=null;return true}}
  for(const t of SS(G)){if(G.ph!=="rev"&&G.ph!=="fin"&&G.ph!=="over"&&!G.part[t]){const p=part(G,ctx,t);if(p){G.part[t]=p;ch=true}}}
  if(G.ph==="rev"&&G.auto){const s=RV(G)[G.rv.i];if(now-G.rv.at>(DUR[s]||2000)+800){advanceRev(G,ctx);if(G.ph==="fin")G.auto=false;return true}}
  return ch},
 render(el,v,api){
  if(!v||v.ph==null){el.innerHTML='<div class="act"><p class="muted">…</p></div>';return}
  const st=el._st||(el._st={});bind(el);st.api=api;st.v=v;
  if(v.final){if(st.key!=="over"){st.key="over";stopVid(el);el.innerHTML=`<div class="mrx"><div class="act" style="text-align:center"><h3>انتهت اللعبة!</h3><p class="muted">النتيجة النهائية في اللوحة فوق. الهوست يعتمدها وينتقل للعبة الجاية.</p></div></div>`;api.sfx.win&&api.sfx.win()}return}
  const key="q"+v.rn;
  if(st.key!==key){st.key=key;stopVid(el);st.done=-1;st.cardsKey="";el._mrxPick=0;
   el.innerHTML=`<div class="mrx"><div class="mrhd"><span class="k">مقطع ${n(v.rn+1)} من ${n(v.n)}</span><span class="k">${window.TFH_MR?window.TFH_MR.pl(v.plat):v.plat}</span></div><div class="mrx-tvbox"></div><div class="mrx-board"></div><div class="mrx-cards"></div><div class="mrx-foot"></div></div>`}
  paintTV(el,v,api,st);paintBoard(el,v,api);paintCards(el,v,api,st);paintFoot(el,v,api)}
});

/* ---------------- client rendering ---------------- */
function ytKill(el){if(el._yt){el._yt.destroy();el._yt=null}}
function stopVid(el){const vd=el.querySelector(".mrx-tvbox video");if(vd){try{vd.pause()}catch(_){}}clearInterval(el._vi);ytKill(el)}
/* مقطع يوتيوب: المشغّل يظهر بس وقت التشغيل، وما فيه أي شي فوقه */
function paintYT(el,v,api,st,box){const V=v.vid;
 let tv=box.querySelector(".mrtv");
 if(!tv||tv.dataset.v!==V.v||!tv.classList.contains("ytm")){stopVid(el);box.innerHTML=`<div class="mrtv ytm" data-v="${esc(V.v)}"><div class="ytph"></div><div class="mrov mrx-ov" hidden></div><button type="button" class="mrx-snd" hidden>🔊 شغّل الصوت</button></div>`;tv=box.querySelector(".mrtv")}
 const live=!V.idle&&!V.paused,ov=tv.querySelector(".mrx-ov");
 if(live&&(!el._yt||!el._yt.isConnected)){const b=document.createElement("div");b.className="ytbox";tv.insertBefore(b,tv.firstChild);
  const P=el._yt=TFH_YT.mount(b,{id:V.y.id,s:V.y.s,e:V.y.e,pre:2.5});
  P.onerror=()=>{if(el._brk===V.v)return;el._brk=V.v;const cur=el._st&&el._st.v;if(window.TFH_AUTO&&cur&&cur.qid)TFH_AUTO.report("mr",cur.qid,"broken");api.host?api.ctl("broken",V.v):api.send("broken",V.v)}}
 if(!live){ytKill(el);const b=tv.querySelector(".ytbox");if(b)b.remove()}
 const sync=()=>{const cur=el._st&&el._st.v&&el._st.v.vid,vd=el._yt;if(!cur||!vd||!vd.isConnected){clearInterval(el._vi);return}
  if(cur.idle||cur.paused){if(!vd.paused)vd.pause();return}
  /* قبل البداية بشوي يشتغل التمهيد عشان عنوان يوتيوب يختفي قبل المقطع */
  const tgt=(api.now()-cur.at)/1000;if(tgt<-vd.pre){if(!vd.paused)vd.pause();return}
  if(tgt>=vd.duration){if(!vd.paused)vd.pause();return}
  if(Math.abs(vd.currentTime-tgt)>.8){vd.currentTime=tgt}
  if(vd.paused){vd.play().catch(()=>{if(!vd.muted){vd.muted=true;const s=tv.querySelector(".mrx-snd");if(s)s.hidden=false;vd.play().catch(()=>{})}})}};
 clearInterval(el._vi);if(live){sync();el._vi=setInterval(sync,700)}
 let oh="";if(v.ph==="ready")oh=api.host?`<button class="mrplay" type="button" data-mrx="play" aria-label="شغّل المقطع للكل"></button><h3>جاهزين؟</h3><p>اضغط عشان يشتغل المقطع عند الكل بنفس اللحظة</p>`:`<div class="mrx-eye">🎮</div><h3>ركّزوا… مين يتذكر هاللعبة؟</h3><p>الهوست بيشغّل المقطع عند الكل بنفس اللحظة</p>`;
 else if(v.ph==="ok")oh=`<h3>انتهى المقطع!</h3><p>${v.canOk?"اضغط موافق تحت عشان تطلع الخيارات":v.isPart?"بانتظار اللاعب الثاني…":"بانتظار موافقة اللاعبين"}</p>`;
 if(live)oh="";ov.hidden=!oh;if(ov._h!==oh){ov._h=oh;ov.innerHTML=oh}
 tv.classList.toggle("mrx-small",v.ph==="pick")}
function paintTV(el,v,api,st){const box=el.querySelector(".mrx-tvbox");if(!box)return;
 if(!v.vid){if(box.firstChild){stopVid(el);box.innerHTML=""}return}
 if(v.vid.y&&window.TFH_YT){paintYT(el,v,api,st,box);return}
 if(el._yt)stopVid(el);
 let tv=box.querySelector(".mrtv");
 if(!tv||tv.dataset.v!==v.vid.v||tv.classList.contains("ytm")){box.innerHTML=`<div class="mrtv" data-v="${esc(v.vid.v)}"><video playsinline preload="auto" src="vid/${esc(v.vid.v)}.mp4"></video><span class="mrrec">PLAY</span><div class="mrbar"><i></i></div><div class="mrov mrx-ov" hidden></div><button type="button" class="mrx-snd" hidden>🔊 شغّل الصوت</button></div>`;tv=box.querySelector(".mrtv");
  const vd=tv.querySelector("video");vd.ontimeupdate=()=>{const b=tv.querySelector(".mrbar i");if(b&&vd.duration)b.style.width=(vd.currentTime/vd.duration*100)+"%"}}
 const vd=tv.querySelector("video"),ov=tv.querySelector(".mrx-ov"),V=v.vid;
 const sync=()=>{const cur=el._st&&el._st.v&&el._st.v.vid;if(!cur||!vd.isConnected){clearInterval(el._vi);return}
  if(cur.idle){vd.pause();return}
  if(cur.paused){if(!vd.paused)vd.pause();const tgt=cur.off/1000;if(vd.duration&&Math.abs(vd.currentTime-Math.min(tgt,vd.duration-.05))>.4)vd.currentTime=Math.max(0,Math.min(tgt,vd.duration-.05));return}
  const tgt=(api.now()-cur.at)/1000;if(tgt<0){if(!vd.paused)vd.pause();if(vd.currentTime>.1)vd.currentTime=0;return}
  if(vd.duration&&tgt>=vd.duration){if(!vd.paused)vd.pause();return}
  if(Math.abs(vd.currentTime-tgt)>.6){try{vd.currentTime=tgt}catch(_){}}
  if(vd.paused){const p=vd.play();if(p&&p.catch)p.catch(()=>{if(!vd.muted){vd.muted=true;const s=tv.querySelector(".mrx-snd");if(s)s.hidden=false;vd.play().catch(()=>{})}})}};
 clearInterval(el._vi);sync();if(!V.paused&&!V.idle)el._vi=setInterval(sync,700);
 /* overlay per phase */
 let oh="";if(v.ph==="ready")oh=api.host?`<button class="mrplay" type="button" data-mrx="play" aria-label="شغّل المقطع للكل"></button><h3>جاهزين؟</h3><p>اضغط عشان يشتغل المقطع عند الكل بنفس اللحظة</p>`:`<div class="mrx-eye">🎮</div><h3>ركّزوا… مين يتذكر هاللعبة؟</h3><p>الهوست بيشغّل المقطع عند الكل بنفس اللحظة</p>`;
 else if(v.ph==="ok")oh=`<h3>انتهى المقطع!</h3><p>${v.canOk?"اضغط موافق تحت عشان تطلع الخيارات":v.isPart?"بانتظار اللاعب الثاني…":"بانتظار موافقة اللاعبين"}</p>`;
 ov.hidden=!oh;if(ov._h!==oh){ov._h=oh;ov.innerHTML=oh}
 tv.classList.toggle("mrx-small",v.ph==="pick")}
function chip(p,v,extra){return`<div class="mrx-p${extra||""}" style="--tc:${TC[p.t]}"><i class="dot ${p.on?"on":"off"}"></i><b>${esc(p.nm)}</b><small>${esc(teamNameOf(v,p.t))}</small></div>`}
function teamNameOf(v,t){return(window.NET.C&&window.NET.C.view&&window.NET.C.view.room&&window.NET.C.view.room.teams[t])||teamName(t)}
function paintBoard(el,v,api){const b=el.querySelector(".mrx-board");if(!b)return;let h="";
 const ps=(v.ord||[1,0]).map(t=>v.parts.find(p=>p.t===t)).filter(Boolean);
 if(v.ph==="ready"||v.ph==="play")h=`<div class="mrx-vs">${ps.map(p=>chip(p,v)).join('<span class="mrx-x">VS</span>')}</div>${v.ph==="play"?'<p class="muted mrx-note">⏯ المقطع يشتغل عند الكل. ما أحد يقدر يتجاوزه.</p>':""}`;
 else if(v.ph==="ok"||v.ph==="pick"){const flag=v.ph==="ok"?v.appr:v.lk,lab=v.ph==="ok"?["وافق ✓","ينتظر…"]:["ثبّت 🔒","يختار…"];
  h=`<div class="mrx-vs">${ps.map(p=>chip(p,v,flag[p.t]?" ok":"").replace("</small>",`</small><em>${flag[p.t]?lab[0]:lab[1]}</em>`)).join('<span class="mrx-x">VS</span>')}</div>`}
 else if(v.ph==="rev"||v.ph==="fin")h=`<div class="mrx-vs">${ps.map(p=>chip(p,v)).join('<span class="mrx-x">VS</span>')}</div>`;
 if(b._h!==h){b._h=h;b.innerHTML=h}}
function card(o,i){return(X.mrCard?X.mrCard(o,i):`<div class="mrc" data-i="${i}"><span class="ttl">${esc(o.t)}</span></div>`)}
function paintCards(el,v,api,st){const box=el.querySelector(".mrx-cards");if(!box)return;
 if(!v.opts){if(box.firstChild)box.innerHTML="";st.cardsKey="";return}
 const k=v.ph==="pick"?"pick":"rev";
 if(st.cardsKey!==k){st.cardsKey=k;box.innerHTML=`<div class="mrcards${k==="rev"?" mrrev":""}${v.can?" pick":""}">${v.opts.map(card).join("")}</div>`;
  box.querySelectorAll(".mrc").forEach(c=>{c.setAttribute("tabindex",v.can?"0":"-1");if(v.can)c.setAttribute("role","button")});
  if(k==="pick"){api.sfx.open&&api.sfx.open()}}
 const cs=[...box.querySelectorAll(".mrc")],wrap=box.querySelector(".mrcards");
 if(k==="pick"){wrap.classList.toggle("pick",!!v.can);cs.forEach((c,i)=>{const s=v.mySel===i;c.classList.toggle("sel",s&&!v.lk[v.meT]);c.classList.toggle("mine",s);c.classList.toggle("dim",v.mySel!=null&&!s);c.setAttribute("aria-pressed",s?"true":"false")});return}
 /* reveal (sequenced) */
 const R=v.rev;if(R.i<=st.done)return;const fresh=api.now()-R.at<2500;
 for(let s=st.done+1;s<=R.i;s++)revStep(el,v,api,s,fresh&&s===R.i);st.done=R.i}
function revStep(el,v,api,s,anim){const R=v.rev,S=api.sfx||{},cs=[...el.querySelectorAll(".mrx-cards .mrc")];if(!cs.length)return;
 const name=t=>esc((v.parts.find(p=>p.t===t)||{}).nm||"");
 const tag=(t,i)=>{const c=cs[i];if(!c)return;let w=c.querySelector(".mrx-tags");if(!w){w=document.createElement("div");w.className="mrx-tags";c.appendChild(w)}w.insertAdjacentHTML("beforeend",`<span class="mrx-tag${anim?" sus1":""}" data-t="${t}" style="--tc:${TC[t]}">${name(t)}</span>`)};
 const st=(v.revs||REV)[s];
 if(st==="b"||st==="r"||/^p\d$/.test(st)){const t=st[0]==="p"?+st.slice(1):TOF[st],i=R.pick[t];if(i!=null){tag(t,i);if(anim){S.pop&&S.pop(t?1:3);cs[i].classList.remove("mrx-bump");void cs[i].offsetWidth;cs[i].classList.add("mrx-bump")}}return}
 if(st==="ans"){cs.forEach((c,i)=>{if(i===R.a)c.classList.add("ok");else c.classList.add("no")});if(anim){S.roll&&S.roll(.5);setTimeout(()=>S.ok&&S.ok(),450)}return}
 const OR=v.ord||[1,0];
 if(st==="marks"){OR.forEach(t=>{const i=R.pick[t];const ok=i===R.a;const tg=el.querySelector(`.mrx-tag[data-t="${t}"]`);if(tg){tg.classList.add(ok?"good":"bad");tg.insertAdjacentHTML("beforeend",ok?" ✓":" ✗")}if(!ok&&cs[i])cs[i].classList.replace("no","bad")});
  if(anim){const any=OR.some(t=>R.pick[t]===R.a);any?S.coin&&S.coin():S.no&&S.no()}return}
 if(st==="pts"){const c=cs[R.a];const wins=OR.filter(t=>R.pick[t]===R.a);if(c&&wins.length&&!c.querySelector(".pl1"))c.insertAdjacentHTML("beforeend",`<span class="pl1">+${n(v.pts)}</span>`);
  if(anim){if(wins.length){S.win&&S.win();const w=el.querySelector(".mrx");if(w){w.classList.remove("mrflash");void w.offsetWidth;w.classList.add("mrflash")}}else{S.lose?S.lose():S.no&&S.no()}}}}
function paintFoot(el,v,api){const f=el.querySelector(".mrx-foot");if(!f)return;let h="";
 if(v.ph==="ok"&&v.canOk)h=`<button class="btn mrx-big" type="button" data-mrx="ok">✓ موافق، اعرض الخيارات</button>`;
 else if(v.ph==="ok"&&v.isPart)h=`<p class="muted">وافقت ✓ بانتظار ${esc((v.parts.find(p=>p.t!==v.meT)||{}).nm||"")}…</p>`;
 else if(v.ph==="pick"&&v.can)h=`<p class="muted">اختر الشريط اللي تتوقعه، وثبّت. ما أحد يشوف اختيارك قبل الكشف.</p><button class="btn mrx-big" type="button" data-mrx="lock">🔒 ثبّت اختياري</button>`;
 else if(v.ph==="pick"&&v.isPart)h=`<p class="mrx-done">ثبّت ✓ بانتظار الكشف</p>`;
 else if(v.ph==="pick"&&(v.role===0||v.role===1))h=`<p class="muted">لاعبكم <b>${esc((v.parts.find(p=>p.t===v.role)||{}).nm||"")}</b> ${v.lk[v.role]?"ثبّت ✓":"يختار الحين…"}</p>`;
 else if(v.ph==="pick")h=`<p class="muted">اللاعبين يختارون… الاختيارات تنكشف بعد التثبيت</p>`;
 else if(v.ph==="rev"&&v.rev.i<0)h=`<p class="muted">الكشف على وشك يبدأ…</p>`;
 if(f._h!==h){f._h=h;f.innerHTML=h}const lb=f.querySelector('[data-mrx="lock"]');if(lb&&lb.dataset.armed!=="1"&&!lb.dataset.sent)lb.disabled=v.mySel==null&&!el._mrxPick}
function bind(el){if(el._mrxB)return;el._mrxB=1;
 const pick=c=>{const st=el._st;if(!st||!st.v||!st.v.can)return;const i=+c.dataset.i;st.api.sfx.click&&st.api.sfx.click();st.api.send("sel",i);el._mrxPick=1;
  el.querySelectorAll(".mrx-cards .mrc").forEach((x,j)=>{x.classList.toggle("sel",j===i);x.classList.toggle("dim",j!==i)});const b=el.querySelector('[data-mrx="lock"]');if(b)b.disabled=false};
 el.addEventListener("click",e=>{const st=el._st;if(!st)return;const api=st.api;
  const c=e.target.closest(".mrx-cards .mrcards.pick .mrc");if(c){pick(c);return}
  const b=e.target.closest("[data-mrx]");if(!b)return;const k=b.dataset.mrx;
  if(k==="play"&&api.host){api.ctl("play");return}
  if(k==="ok"){api.sfx.lockIn&&api.sfx.lockIn();api.send("ok",1);b.disabled=true;return}
  if(k==="lock"){if(b.dataset.armed!=="1"){b.dataset.armed="1";const o=b.textContent;b.textContent="اضغط مرة ثانية للتأكيد ✓";b.classList.add("arm");setTimeout(()=>{if(b.isConnected&&!b.disabled){b.dataset.armed="";b.textContent=o;b.classList.remove("arm")}},3000);return}
   api.sfx.lockIn&&api.sfx.lockIn();api.send("lock",1);b.disabled=true;b.dataset.sent="1";return}});
 el.addEventListener("keydown",e=>{const c=e.target.closest&&e.target.closest(".mrx-cards .mrcards.pick .mrc");if(c&&(e.key==="Enter"||e.key===" ")){e.preventDefault();pick(c)}});
 el.addEventListener("click",e=>{const s=e.target.closest(".mrx-snd");if(!s)return;const vd=el._yt||el.querySelector(".mrx-tvbox video");if(vd){vd.muted=false;vd.play().catch(()=>{})}s.hidden=true})}
})();
