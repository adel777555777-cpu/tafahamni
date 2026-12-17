/* =====================================================================
   اللعبة السابعة: ركلات الجزاء
   كل ركلة: مسدد من فريق وحارس من الفريق الثاني، وكل واحد يختار من جهازه.
   المسدد يختار ويثبّت أول (يشوف اختياره هو وفريقه والهوست، والحارس لا)،
   بعدها الحارس يختار ويثبّت. الأنيميشن ما يبدأ إلا بعد ما الخادم يعتمد الاختيارين،
   ويبدأ عند الكل بنفس اللحظة. الأهداف تنحسب من الخادم مرة وحدة لكل ركلة.
   ===================================================================== */
(function(){
"use strict";
const N=window.NET,X=window.TFH;if(!N||!X||!X.pen)return;
const {esc,n,TC,teamName,sleep}=N;
const P=X.pen;
const ZK=P.ZN.map(z=>z[0]),ZL=Object.fromEntries(P.ZN.map(z=>[z[0],z[1]])),ZXY=Object.fromEntries(P.ZN.map(z=>[z[0],[z[2],z[3]]]));
const LEAD=900,RES=5800,CHOOSE_MS=20000; /* the shot starts LEAD ms after both locks (same moment on every device); the server rules RES ms later */

function goalsOf(G){return[0,1].map(t=>G.kicks.filter(k=>k.t===t&&k.g).length)}
function countOf(G){return[0,1].map(t=>G.kicks.filter(k=>k.t===t).length)}
function isOver(G){const g=goalsOf(G),c=countOf(G),M=G.N;
 if(c[0]<=M&&c[1]<=M&&!(c[0]===M&&c[1]===M)){const r=[M-c[0],M-c[1]];return g[0]>g[1]+r[1]||g[1]>g[0]+r[0]}
 return c[0]===c[1]&&g[0]!==g[1]}
function pool(ctx,t){const all=ctx.team(t);const on=all.filter(p=>ctx.online(p.pid));return(on.length?on:all).map(p=>p.pid)}
/* rotate: with 2 players a side, everyone shoots once and keeps once every 4 kicks */
function pickRoles(G,ctx,only){const taken=G.kicks.filter(k=>k.t===G.sh).length;
 const S=pool(ctx,G.sh),K=pool(ctx,1-G.sh);
 if(only!=="k")G.spid=S.length?S[taken%S.length]:null;
 if(only!=="s")G.kpid=K.length?K[(taken+1)%K.length]:null}
function newKick(G,ctx){G.ri=N.rid(6);G.cdl=0;G.sz=null;G.kz=null;G.shot=null;G.applied=[];G.ph="sh";pickRoles(G,ctx)}
function kickNo(G){return G.kicks.length+(G.ph==="res"||G.ph==="over"?0:1)}
function phaseText(G){const k=`الركلة ${n(kickNo(G))}`;
 return{sh:`${k} · ${teamName(G.sh)} يسدّدون`,kp:`${k} · حارس ${teamName(1-G.sh)} يختار`,anim:`${k} · التسديدة!`,res:`${k} · النتيجة`,over:"انتهت الركلات"}[G.ph]||""}

N.reg({
 id:"pen",title:"ركلات الجزاء",skin:"gx-pen",
 how:"مسدد من فريق وحارس من الفريق الثاني، وكل واحد من جهازه. <b>المسدد يختار وين يسدّد ويثبّت أول</b> (الحارس ما يشوف اختياره)، بعدها <b>الحارس يختار وين يرتمي ويثبّت</b>. إذا نفس الاتجاه يصدّها، غير كذا هدف. الأدوار تتبادل بعد كل ركلة، والأفضل ٢ ضد ٢.",
 defaults:()=>({first:0,N:5}),
 setupHTML(o){const seg=(k,vals,lab,fmt)=>`<div class="nx-opts"><b>${lab}</b><div class="seg2">${vals.map(v=>`<button type="button" data-nx="opt" data-k="${k}" data-v="${v}" aria-pressed="${o[k]===v}">${fmt(v)}</button>`).join("")}</div></div>`;
  return seg("first",[0,1],"مين يسدّد أول؟",v=>esc(teamName(v)))+seg("N",[3,5],"عدد الركلات لكل فريق (وبعدها ركلات ترجيحية إذا تعادلوا)",v=>n(v))+`<p class="muted nx-small">الفريق الفائز بالنتيجة النهائية ياخذ <b>50</b> نقطة، والخاسر صفر.</p>`},
 check(ctx){for(const t of [0,1])if(!ctx.team(t).length)return`${teamName(t)} يحتاج لاعب واحد على الأقل`;return""},
 init(ctx,o){const f=+o.first?1:0;const G={N:+o.N===3?3:5,pp:0,fk:N.rid(6),sh:f,kicks:[]};newKick(G,ctx);return G},
 view(G,who,ctx){const host=who.role==="host",sd=who.side,kp=1-G.sh;
  const base={ph:G.ph,ri:G.ri,N:G.N,pp:G.pp,sh:G.sh,kp,spid:G.spid,kpid:G.kpid,snm:ctx.pname(G.spid),knm:ctx.pname(G.kpid),slk:!!G.sz,klk:!!G.kz,
   kicks:G.kicks.map(k=>({t:k.t,g:k.g})),goals:goalsOf(G),phase:phaseText(G),turn:G.ph==="over"?undefined:G.sh};
  /* the shot: shooter's side (players + that perspective) + host; never the keeper's side or the public screen before the kick */
  if(G.sz&&(host||sd===G.sh))base.sz=G.sz;
  if(G.kz&&(host||sd===kp))base.kz=G.kz;
  if(G.shot&&(G.ph==="anim"||G.ph==="res"))base.shot={sz:G.sz,kz:G.kz,at:G.shot.at,j:G.shot.j};
  if(G.ph==="res"||G.ph==="over"){const l=G.kicks[G.kicks.length-1];if(l)base.last={t:l.t,g:l.g}}
  if(G.ph==="res")base.willEnd=isOver(G);
  if(who.role==="player"){if(G.ph==="sh"&&who.pid===G.spid&&!G.sz)base.can="s";if(G.ph==="kp"&&who.pid===G.kpid&&!G.kz)base.can="k"}
  if(G.ph==="over"){const g=goalsOf(G);base.final=true;base.win=g[0]===g[1]?-1:g[0]>g[1]?0:1}
  if(host){
   base.status=[{pid:G.spid,sd:G.sh,r:"المسدد ⚽",x:G.sz?"ثبّت ✓":G.ph==="sh"?"يختار…":"—",ok:!!G.sz,now:G.ph==="sh"},{pid:G.kpid,sd:kp,r:"الحارس 🧤",x:G.kz?"ثبّت ✓":G.ph==="kp"?"يختار…":G.ph==="sh"?"ينتظر المسدد":"—",ok:!!G.kz,now:G.ph==="kp"}].filter(s=>s.pid);
   base.secret=`<p>اتجاه التسديدة: <b>${G.sz?esc(ZL[G.sz]):"لم يثبّت"}</b><br>اتجاه الحارس: <b>${G.kz?esc(ZL[G.kz]):"لم يثبّت"}</b></p>`;
   const many=t=>ctx.team(t).length>1;
   base.ctl=G.ph==="sh"?[{c:"swap",d:"s",t:"⇄ خلّ لاعب ثاني يسدّد",ghost:true,off:!many(G.sh)},{c:"swap",d:"k",t:"⇄ خلّ لاعب ثاني يحرس",ghost:true,off:!many(kp)}]
    :G.ph==="kp"?[{c:"swap",d:"k",t:"⇄ خلّ لاعب ثاني يحرس",ghost:true,off:!many(kp)}]
    :G.ph==="res"?[{c:"next",t:isOver(G)?"🏁 اعرض النتيجة النهائية":"⏭ الركلة التالية"}]:[]}
  return base},
 act(G,who,a,d,ctx){const t=who.side;if(t!==0&&t!==1)return"المتفرج ما يقدر يلعب";
  if(a!=="lock")return"";const z=String(d||"");if(!ZK.includes(z))return"اختر اتجاه";
  if(G.ph==="sh"){if(who.pid!==G.spid)return who.pid===G.kpid?"انتظر لين المسدد يثبّت":"مو دورك";if(G.sz)return"ثبّت اختيارك";
   G.sz=z;G.ph="kp";G.cdl=0;ctx.log(`${who.name} ثبّت تسديدته`,"act");return true}
  if(G.ph==="kp"){if(who.pid!==G.kpid)return who.pid===G.spid?"ثبّتت تسديدتك ✓":"مو دورك";if(G.kz)return"ثبّت اختيارك";
   G.kz=z;G.ph="anim";const r=()=>Math.round((Math.random()*2-1)*100)/100;G.shot={at:ctx.now()+LEAD,j:[r(),r(),r()]};ctx.log(`${who.name} ثبّت اتجاه الارتماء: التسديدة انطلقت`,"act");return true}
  return"مو وقت هذا الإجراء"},
 ctl(G,c,d,ctx){
  if(c==="swap"&&(G.ph==="sh"||G.ph==="kp")){const k=d==="k";if(!k&&(G.ph!=="sh"||G.sz))return"المسدد ثبّت خلاص";if(k&&G.kz)return"الحارس ثبّت خلاص";
   const t=k?1-G.sh:G.sh,L=pool(ctx,t);if(L.length<2)return"ما فيه لاعب ثاني";const cur=k?G.kpid:G.spid,nx=L[(L.indexOf(cur)+1)%L.length];
   if(k)G.kpid=nx;else G.spid=nx;ctx.log(`الهوست خلّى ${ctx.pname(nx)} ${k?"يحرس":"يسدّد"}`,"sys");return true}
  if(c==="next"&&G.ph==="res"){if(isOver(G)){G.ph="over";const g=goalsOf(G);{const w=g[0]===g[1]?-1:g[0]>g[1]?0:1;if(w>=0&&ctx.add(w,50,`فاز بركلات الترجيح (${n(g[w])} – ${n(g[1-w])})`,`pn:${G.fk}:fin`))G.finA=[w,50]}ctx.log(`انتهت الركلات: ${teamName(0)} ${g[0]} · ${g[1]} ${teamName(1)}`,"sys");return true}
   G.sh=1-G.sh;newKick(G,ctx);return true}
  if(c==="redo"){const was=G.ph;if(G.finA){ctx.add(G.finA[0],-G.finA[1],"إعادة: سحب نقاط الفوز");delete N.H.sv.keys[`pn:${G.fk}:fin`];G.finA=null}if((was==="res"||was==="over")&&G.kicks.length){const l=G.kicks.pop();(G.applied||[]).forEach(([t,p])=>ctx.add(t,-p,"إعادة الركلة: سحب الهدف"));G.sh=l.t;const sp=l.sp,kp=l.kp;newKick(G,ctx);if(sp)G.spid=sp;if(kp)G.kpid=kp}
   else{const sp=G.spid,kp=G.kpid;newKick(G,ctx);G.spid=sp;G.kpid=kp}
   ctx.log("الهوست أعاد الركلة","sys");return true}
  return""},
 onKick(G,pid,ctx){if(G.ph==="sh"&&pid===G.spid)pickRoles(G,ctx,"s");if((G.ph==="sh"||G.ph==="kp")&&pid===G.kpid)pickRoles(G,ctx,"k")},
 tick(G,ctx){const now=ctx.now();
  /* ما تعلق اللعبة: المسدد أو الحارس ما اختار خلال 20 ثانية = اتجاه عشوائي */
  if(G.ph==="sh"||G.ph==="kp"){if(!G.cdl){G.cdl=now+CHOOSE_MS;return true}
   if(now>=G.cdl){const z=ZK[Math.floor(Math.random()*ZK.length)];G.cdl=0;
    if(G.ph==="sh"){G.sz=z;G.ph="kp";ctx.log(`خلص وقت ${ctx.pname(G.spid)}: تسديدة عشوائية`,"sys")}
    else{G.kz=z;G.ph="anim";const r=()=>Math.round((Math.random()*2-1)*100)/100;G.shot={at:now+LEAD,j:[r(),r(),r()]};ctx.log(`خلص وقت ${ctx.pname(G.kpid)}: ارتماء عشوائي`,"sys")}return true}}
  if(G.ph==="anim"&&G.shot&&now>=G.shot.at+RES){const goal=G.sz!==G.kz;G.kicks.push({t:G.sh,g:goal,sz:G.sz,kz:G.kz,sp:G.spid,kp:G.kpid});G.ph="res";
   /* نظام النقاط المعتمد: الأهداف تحدد الفائز فقط، والفائز بالنتيجة النهائية ياخذ 50 */
   G.applied=[];
   ctx.log(goal?`⚽ هدف لـ ${teamName(G.sh)} (${ctx.pname(G.spid)})`:`🧤 ${ctx.pname(G.kpid)} صدّها لـ ${teamName(1-G.sh)}`,"sys");return true}
  /* a role holder who left the team before locking is replaced */
  if(G.ph==="sh"&&!G.sz&&!ctx.team(G.sh).some(p=>p.pid===G.spid)){pickRoles(G,ctx,"s");return true}
  if((G.ph==="sh"||G.ph==="kp")&&!G.kz&&!ctx.team(1-G.sh).some(p=>p.pid===G.kpid)){pickRoles(G,ctx,"k");return true}
  return false},
 render(el,v,api){
  if(!v||v.ph==null){el.innerHTML='<div class="act"><p class="muted">…</p></div>';return}
  const st=el._st||(el._st={});st.v=v;st.api=api;
  if(!st.built)build(el,st);bind(el);
  const pitch=el.querySelector(".pitch");
  ensure3D(el,st,pitch);
  kicksBar(el,v,api);
  if(st.ri!==v.ri){st.ri=v.ri;st.sel=null;st.played=null;st.k3=null;st.playing=false;reset2D(el,v);cineL(el,false);el.querySelector(".flash").innerHTML=""}
  if(P.P3.ok&&P.P3.host===pitch&&st.k3!==v.ri&&!st.playing){st.k3=v.ri;teams3D(v);P.pickView3D()}
  const me=api.role==="player"?(api.me===v.spid?"s":api.me===v.kpid?"k":""):"";
  msgOf(el,v,api,me);
  zones(el,v,api,st);
  foot(el,v,api,st);
  shot(el,v,api,st);
  if(v.final&&st.fin!==v.ri){st.fin=v.ri;const w=v.win;cineL(el,true,w<0?"تعادل":"الفائز","g",w<0?"":api.teamName(w));api.sfx.win&&api.sfx.win()}}
});

/* ---------------- view building ---------------- */
function build(el,st){st.built=1;const lg=document.getElementById("pnPitch");
 const bg=lg&&lg.querySelector("svg.bg")?lg.querySelector("svg.bg").outerHTML.replace(/id="(\w+)"/g,'id="$1Nx"').replace(/url\(#(\w+)\)/g,"url(#$1Nx)"):"";
 const ball=lg&&lg.querySelector(".ball")?lg.querySelector(".ball").innerHTML:"⚽";
 el.innerHTML=`<div class="pnx"><div class="kicks pnx-k"></div><div class="pnx-roles"></div><div class="act" style="padding:14px"><h3 class="pnx-msg"></h3>
  <div class="pitch">${bg}<div class="keeper"></div><div class="ball">${ball}</div><div class="zones"></div><div class="flash"></div><div class="pnx-wait" hidden></div><div class="cine"><div class="big3"></div></div><div class="ld" hidden>جاري تجهيز الملعب…</div></div>
  <div class="pnx-foot"><button class="btn pnx-lock" type="button" data-pnx="lock" hidden disabled>✓ ثبّت</button><p class="muted pnx-hint"></p></div></div></div>`}
function ensure3D(el,st,pitch){const P3=P.P3;
 if(P3.ok){if(P3.host!==pitch){P.attach3D(pitch);st.k3=null}return}
 if(P3.tried||!window.requestAnimationFrame)return;P3.tried=true;const ld=pitch.querySelector(".ld");if(ld)ld.hidden=false;
 P.load3D(ok=>{const l2=el.querySelector(".ld");if(l2)l2.hidden=true;const pt=el.querySelector(".pitch");if(!pt||!pt.isConnected)return;
  if(ok&&P.initPen3D(pt)){pt.classList.add("is3d");P3.teams=null;st.k3=null;if(st.v)render0(el)}})}
function render0(el){const st=el._st;if(!st||!st.v)return;const m=N.games.pen;try{m.render(el,st.v,st.api)}catch(e){console.error(e)}}
function teams3D(v){const k=v.sh+"-"+v.kp;if(P.P3.teams!==k){P.setTeams3D(TC[v.sh],TC[v.kp]);P.P3.teams=k}}
function kicksBar(el,v,api){const box=el.querySelector(".pnx-k");const c=[0,1].map(t=>v.kicks.filter(k=>k.t===t));const max=Math.max(v.N,c[0].length,c[1].length);
 const h=[0,1].map(t=>`<div class="krow${!v.final&&v.sh===t?" on":""}" style="--tc:${TC[t]}"><b>${esc(api.teamName(t))}</b>${Array.from({length:max},(_,i)=>{const k=c[t][i];return`<span class="kd${k?k.g?" y":" x":""}">${k?k.g?"✓":"✗":n(i+1)}</span>`}).join("")}<span class="g2">${n(v.goals[t])}</span></div>`).join("");
 if(box._h!==h){box._h=h;box.innerHTML=h}
 const r=el.querySelector(".pnx-roles");const rh=v.final?"":`<span class="pnx-chip" style="--tc:${TC[v.sh]}">⚽ المسدد: <b>${esc(v.snm||"—")}</b>${v.spid===api.me?" (أنت)":""}</span><span class="pnx-vs">ضد</span><span class="pnx-chip" style="--tc:${TC[v.kp]}">🧤 الحارس: <b>${esc(v.knm||"—")}</b>${v.kpid===api.me?" (أنت)":""}</span>`;
 if(r._h!==rh){r._h=rh;r.innerHTML=rh}}
function msgOf(el,v,api,me){const T=api.teamName,M=el.querySelector(".pnx-msg");let m="",w="";
 if(v.ph==="sh"){m=me==="s"?"أنت المسدد! اختر وين تسدّد وثبّت":me==="k"?"أنت الحارس 🧤 انتظر لين المسدد يثبّت…":`${esc(v.snm)} من ${esc(T(v.sh))} يختار وين يسدّد…`;
  if(me!=="s"&&!v.sz)w=me==="k"?`<b>🧤 استعد</b><small>المسدد يختار الحين. بعد ما يثبّت تختار وين ترتمي.</small>`:`<b>⚽ ${esc(v.snm)} يختار…</b><small>${api.role==="spec"&&api.side==="n"?"اختيار المسدد يظهر لمنظور فريقه فقط":""}</small>`}
 else if(v.ph==="kp"){m=me==="k"?"دورك! اختر وين ترتمي وثبّت":me==="s"?"ثبّتت ✓ الحارس يختار الحين…":`حارس ${esc(T(v.kp))} ${esc(v.knm)} يختار وين يرتمي…`;
  if(me!=="k"&&!v.kz&&!v.sz)w=`<b>🧤 ${esc(v.knm)} يختار…</b><small>المسدد ثبّت ✓</small>`}
 else if(v.ph==="anim")m=`${esc(v.snm)} يسدّد… لحظة الحسم`;
 else if(v.ph==="res"&&v.last)m=v.last.g?`⚽ هدف لـ ${esc(T(v.last.t))}!`:`🧤 الحارس ${esc(v.knm)} صدّها لـ ${esc(T(1-v.last.t))}!`;
 else if(v.final)m=v.win<0?`تعادل (${n(v.goals[0])} – ${n(v.goals[1])})`:`الفائز: ${esc(T(v.win))} (${n(v.goals[0])} – ${n(v.goals[1])})`;
 if(M._h!==m){M._h=m;M.innerHTML=m}
 const W=el.querySelector(".pnx-wait");if(W._h!==w){W._h=w;W.innerHTML=w;W.hidden=!w}}
function zones(el,v,api,st){const Z=el.querySelector(".zones");let h="";
 const pos=k=>`left:${ZXY[k][0]}%;top:${ZXY[k][1]}%`;
 if(v.can){h=P.ZN.map(([k,l])=>`<button type="button" class="zone${st.sel===k?" on":""}" data-z="${k}" style="${pos(k)}" aria-pressed="${st.sel===k}"${st.sent===v.ri+v.ph?" disabled":""}>${esc(l)}</button>`).join("")}
 else if(v.ph==="sh"||v.ph==="kp"){
  if(v.sz)h+=`<div class="zone pnx-mk s" data-z="${v.sz}" style="${pos(v.sz)};--tc:${TC[v.sh]}">⚽<small>${esc(ZL[v.sz])}</small></div>`;
  if(v.kz&&v.kz!==v.sz)h+=`<div class="zone pnx-mk k" data-z="${v.kz}" style="${pos(v.kz)};--tc:${TC[v.kp]}">🧤<small>${esc(ZL[v.kz])}</small></div>`;
  else if(v.kz)h=`<div class="zone pnx-mk s k" data-z="${v.kz}" style="${pos(v.kz)};--tc:${TC[v.kp]}">⚽🧤<small>${esc(ZL[v.kz])}</small></div>`}
 if(Z._h!==h){Z._h=h;Z.innerHTML=h;if(P.P3.ok&&P.P3.host===el.querySelector(".pitch"))P.placeZones()}}
function foot(el,v,api,st){const b=el.querySelector(".pnx-lock"),hint=el.querySelector(".pnx-hint");const k=v.ri+v.ph;
 if(b._k!==k){b._k=k;b.dataset.armed="";b.dataset.sent="";b.classList.remove("arm");b.textContent=v.can==="k"?"🧤 ثبّت اتجاه الارتماء":"⚽ ثبّت التسديدة"}
 b.hidden=!v.can;if(!b.dataset.sent)b.disabled=!st.sel;
 const ht=v.can?(st.sel?`اخترت: ${ZL[st.sel]}. بعد التثبيت ما تقدر تغيّر.`:"اضغط على اتجاه من الخمسة"):api.host&&(v.ph==="sh"||v.ph==="kp")?"تشوف اختيار المسدد والحارس. الاختيار من أجهزة اللاعبين فقط.":"";
 if(hint.textContent!==ht)hint.textContent=ht}

/* ---------------- the shot: same start time on every device ---------------- */
function shot(el,v,api,st){if(!v.shot){return}
 if(st.played===v.ri)return;st.played=v.ri;const s=v.shot,goal=s.sz!==s.kz,wait=s.at-api.now();
 if(wait<-2500){/* joined/refreshed after the kick: show the outcome without replaying */finalFrame(el,v,api,goal);return}
 const pitch=el.querySelector(".pitch"),ri=v.ri;st.playing=true;
 setTimeout(()=>{if(!el.isConnected||el._st.ri!==ri){st.playing=false;return}
  if(P.P3.ok&&P.P3.host===pitch){teams3D(v);if(P.P3.mode!=="pick")P.pickView3D();
   P.play3D(s.sz,s.kz,goal,()=>impact(el,v,api,goal),()=>{st.playing=false});
   const z=P.ZP[s.sz];if(z&&P.P3.tgt){P.P3.tgt.set(z[0]+s.j[0]*.12,z[1]+s.j[1]*.07,0);P.P3.curve=s.j[2]*.4}}
  else play2D(el,v,api,goal,st)},Math.max(0,wait))}
function impact(el,v,api,goal){cineL(el,true,goal?"هدف!":"صدّها!",goal?"g":"s",goal?`${api.teamName(v.sh)} يسجّل`:`حارس ${api.teamName(v.kp)} يتألق`);
 if(!(P.P3.ok)){goal?(api.sfx.win&&api.sfx.win()):(api.sfx.no&&api.sfx.no())}}
function finalFrame(el,v,api,goal){reset2D(el,v);const s=v.shot;pose2D(el,s.sz,s.kz,false);cineL(el,true,goal?"هدف!":"صدّها!",goal?"g":"s","");
 el.querySelector(".flash").innerHTML=goal?'<b class="g">هدف!</b>':'<b class="s">صدّها!</b>'}
async function play2D(el,v,api,goal,st){const ri=v.ri,S=api.sfx||{};cineL(el,true);
 /* the 3D shot lands ~5.3 s after the start: keep the same rhythm without WebGL */
 for(let i=0;i<6;i++){if(!el.isConnected||el._st.ri!==ri){st.playing=false;return}S.heart&&S.heart();await sleep(760)}
 if(!el.isConnected||el._st.ri!==ri){st.playing=false;return}
 S.hit&&S.hit();pose2D(el,v.shot.sz,v.shot.kz,true);await sleep(650);
 el.querySelector(".flash").innerHTML=goal?'<b class="g">هدف!</b>':'<b class="s">صدّها!</b>';impact(el,v,api,goal);if(goal&&window.confetti)confetti();st.playing=false}
function reset2D(el,v){const k=el.querySelector(".keeper"),b=el.querySelector(".ball");if(!k||!b)return;k.innerHTML=P.KEEP(TC[v.kp]);
 k.style.transition=b.style.transition="none";k.style.transform="";b.style.left="50%";b.style.top="93%";b.style.width="6.5%";void k.offsetWidth;k.style.transition=b.style.transition=""}
function pose2D(el,sz,kz,anim){const k=el.querySelector(".keeper"),b=el.querySelector(".ball"),S=P.ZN.find(z=>z[0]===sz),K=P.ZN.find(z=>z[0]===kz);if(!S||!K)return;
 const dx=(K[2]-50)/21*100*.68,dy=(K[3]-58)*(.5625/.2625),rot=K[2]>50?62:K[2]<50?-62:0;
 if(!anim){k.style.transition=b.style.transition="none"}
 requestAnimationFrame(()=>{k.style.transform=`translate(${dx}%,${dy}%) rotate(${rot}deg)`;b.style.left=S[2]+"%";b.style.top=S[3]+"%";b.style.width="4.2%"})}
function cineL(el,on,txt,cls,sub){const c=el.querySelector(".cine");if(!c)return;c.classList.toggle("on",!!on);const b=c.querySelector(".big3");
 if(txt){b.className="big3 "+(cls||"");b.innerHTML="<b></b><small></small>";b.firstChild.textContent=txt;b.lastChild.textContent=sub||""}else if(!on){b.className="big3";b.innerHTML=""}}

function bind(el){if(el._pnxB)return;el._pnxB=1;
 el.addEventListener("click",e=>{const st=el._st;if(!st||!st.v)return;const v=st.v,api=st.api;
  const z=e.target.closest("button.zone[data-z]");if(z&&v.can&&st.sent!==v.ri+v.ph){st.sel=z.dataset.z;api.sfx.click&&api.sfx.click();el.querySelectorAll("button.zone").forEach(b=>{const on=b===z;b.classList.toggle("on",on);b.setAttribute("aria-pressed",on)});el.querySelector(".zones")._h=null;foot(el,v,api,st);return}
  const lk=e.target.closest('[data-pnx="lock"]');if(lk&&v.can&&st.sel&&!lk.dataset.sent){
   if(lk.dataset.armed!=="1"){lk.dataset.armed="1";const t0=lk.textContent;lk.textContent="اضغط مرة ثانية للتأكيد ✓";lk.classList.add("arm");setTimeout(()=>{if(lk.isConnected&&!lk.dataset.sent&&lk.dataset.armed==="1"){lk.dataset.armed="";lk.textContent=t0;lk.classList.remove("arm")}},3000);return}
   api.sfx.lockIn&&api.sfx.lockIn();api.send("lock",st.sel);lk.disabled=true;lk.dataset.sent="1";st.sent=v.ri+v.ph;el.querySelectorAll("button.zone").forEach(b=>b.disabled=true)}})}
})();
