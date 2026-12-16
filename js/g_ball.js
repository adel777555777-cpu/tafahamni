/* =====================================================================
   لعبة: تحدي الكرات ⚪
   2 ضد 2. كل لاعب له كرة على ساحة ترابية دائرية مرتفعة. كل دور: كل لاعب حي يختار بالسر
   اتجاه وقوة دفع كرته ويأكّد مرة وحدة، وما تتحرك أي كرة لين تكتمل أوامر كل الأحياء.
   بعدها جهاز الهوست (المرجع الوحيد) يحسب الحركة بمحرك فيزياء فعلي (Rapier، وإذا ما اشتغل
   فمحرك داخلي)، ويرسل مسار الكرات للكل فيشوفونه بنفس التوقيت. اللي تطيح كرته برا الساحة يخرج.
   يفوز الفريق اللي يطيّح كرتين الخصم، وإذا طاحت آخر كرتين متنافستين بنفس الدور = تعادل.
   ===================================================================== */
(function(){
"use strict";
const N=window.NET,X=window.TFH;if(!N||!X)return;
const {esc,n,TC,teamName}=N;
/* نظام النقاط المعتمد: آخر كرة باقية تكسب لفريقها 50 عن الجولة، والهوست يحدد جولتين أو ثلاث */
const R=5,BR=0.38,TH=0.85,FPS=30,Q=200,WIN=50;
const VMIN=0.5,VMAX=5.8;
const RAD=Math.PI/180;
const RAP_URL="https://cdn.jsdelivr.net/npm/@dimforge/rapier3d-compat@0.14.0/rapier.es.js";
const THREE_URL="https://cdn.jsdelivr.net/npm/three@0.158.0/build/three.min.js";
/* start: all four 2.9 m from the centre; the blues are the reds turned half a circle (nobody starts better placed) */
const SA=[-47.5,7.5,132.5,187.5];
const SP=SA.map(d=>[+(2.9*Math.cos(d*RAD)).toFixed(3),+(2.9*Math.sin(d*RAD)).toFixed(3)]);
const tOf=i=>i<2?0:1;
const spd=p=>VMIN+(VMAX-VMIN)*Math.max(5,Math.min(100,p))/100;
/* a = tenths of a degree on screen: 0 = right, 900 = away from the camera (up the screen) */
const dirOf=a=>{const r=a/1800*Math.PI;return[Math.cos(r),-Math.sin(r)]};

/* ------------------------------------------------ path encoding (host → screens) */
const AL="ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789-_",AX={};for(let i=0;i<64;i++)AX[AL[i]]=i;
function enc(fr,mask){let s="";const pv=new Array(12).fill(0);
 for(const f of fr)for(let i=0;i<4;i++){if(!mask[i])continue;for(let c=0;c<3;c++){const q=Math.round(Math.max(-60,Math.min(60,f[i][c]))*Q),k=i*3+c;const d=q-pv[k];pv[k]=q;let z=d<0?-2*d-1:2*d;do{let x=z%32;z=Math.floor(z/32);if(z)x+=32;s+=AL[x]}while(z)}}
 return s}
function dec(s,mask,nf){const o=new Float32Array(nf*12),pv=new Array(12).fill(0);let p=0;
 for(let f=0;f<nf;f++)for(let i=0;i<4;i++){if(!mask[i])continue;for(let c=0;c<3;c++){let z=0,m=1,x;do{x=AX[s[p++]];if(x==null)throw new Error("path");z+=(x&31)*m;m*=32}while(x&32);const d=z%2?-(z+1)/2:z/2;const k=i*3+c;pv[k]+=d;o[f*12+k]=pv[k]/Q}}
 return o}

/* ------------------------------------------------ physics (host only) */
let RAPP=null,RAPfail=0;
function rapier(){if(RAPP)return RAPP;if(RAPfail&&Date.now()-RAPfail<30000)return Promise.reject(new Error("rapier"));
 RAPP=import(RAP_URL).then(async m=>{const r=m.default&&m.default.init?m.default:m;await r.init();return r});
 RAPP.catch(()=>{RAPP=null;RAPfail=Date.now()});return RAPP}
/* Rapier: a fixed cylinder (the arena) and four dynamic balls of equal size and mass */
const RP={ld:0.25,ad:0.05,roll:1.6,fb:0.4,fg:0.9,eb:0.88,eg:0.05};
function rapEngine(RAP,B,O){const w=new RAP.World({x:0,y:-9.81,z:0});w.timestep=1/120;
 const g=w.createRigidBody(RAP.RigidBodyDesc.fixed().setTranslation(0,-TH/2,0));
 w.createCollider(RAP.ColliderDesc.cylinder(TH/2,R).setFriction(RP.fg).setRestitution(RP.eg),g);
 const bd=B.map((b,i)=>{if(b[2])return null;
  const rb=w.createRigidBody(RAP.RigidBodyDesc.dynamic().setTranslation(b[0],BR,b[1]).setLinearDamping(RP.ld).setAngularDamping(RP.ad).setCcdEnabled(true));
  w.createCollider(RAP.ColliderDesc.ball(BR).setDensity(1).setFriction(RP.fb).setRestitution(RP.eb),rb);
  const o=O[i];if(o){const v=spd(o.p),[dx,dz]=dirOf(o.a),vx=dx*v,vz=dz*v;rb.setLinvel({x:vx,y:0,z:vz},true);rb.setAngvel({x:vz/BR,y:0,z:-vx/BR},true)}
  return rb});
 return{dt:1/120,pos:i=>{const t=bd[i].translation();return[t.x,t.y,t.z]},vel:i=>{const v=bd[i].linvel();return[v.x,v.y,v.z]},
  step:()=>{/* rolling resistance on the dirt (Rapier has none): slow the ball and keep it rolling, not sliding */
   for(const rb of bd){if(!rb)continue;const t=rb.translation();if(t.y>BR+0.012||Math.hypot(t.x,t.z)>R)continue;const v=rb.linvel(),s=Math.hypot(v.x,v.z);if(s<1e-6)continue;const k=Math.max(0,s-RP.roll/120)/s;const vx=v.x*k,vz=v.z*k;rb.setLinvel({x:vx,y:v.y,z:vz},true);rb.setAngvel({x:vz/BR,y:rb.angvel().y,z:-vx/BR},true)}
   w.step()},remove:i=>{w.removeRigidBody(bd[i]);bd[i]=null},halt:i=>{bd[i].setLinvel({x:0,y:0,z:0},true);bd[i].setAngvel({x:0,y:0,z:0},true)},free:()=>w.free()}}
/* built-in engine (used only if Rapier cannot load): spheres, gravity, rolling resistance, elastic impulses, the arena's rim */
const BP={roll:1.6,drag:0.25,eb:0.88};
function basicEngine(B,O){const dt=1/240;const bs=B.map(b=>b[2]?null:{x:b[0],y:BR,z:b[1],vx:0,vy:0,vz:0});
 O.forEach((o,i)=>{if(!o||!bs[i])return;const v=spd(o.p),[dx,dz]=dirOf(o.a);bs[i].vx=dx*v;bs[i].vz=dz*v});
 const sup=b=>b.y<=BR+0.003&&b.y>BR*0.5&&Math.hypot(b.x,b.z)<=R;
 function step(){
  for(const b of bs){if(!b)continue;
   if(sup(b)){const s=Math.hypot(b.vx,b.vz);if(s>0){const dc=(BP.roll+BP.drag*s)*dt;if(s<=dc){b.vx=0;b.vz=0}else{const k=(s-dc)/s;b.vx*=k;b.vz*=k}}if(b.vy<0)b.vy=0}
   else b.vy-=9.81*dt;
   b.x+=b.vx*dt;b.y+=b.vy*dt;b.z+=b.vz*dt}
  for(let i=0;i<4;i++)for(let j=i+1;j<4;j++){const a=bs[i],c=bs[j];if(!a||!c)continue;
   const dx=a.x-c.x,dy=a.y-c.y,dz=a.z-c.z,d=Math.hypot(dx,dy,dz);if(d>=2*BR||d<1e-9)continue;
   const nx=dx/d,ny=dy/d,nz=dz/d,pen=(2*BR-d)/2;a.x+=nx*pen;a.y+=ny*pen;a.z+=nz*pen;c.x-=nx*pen;c.y-=ny*pen;c.z-=nz*pen;
   const vr=(a.vx-c.vx)*nx+(a.vy-c.vy)*ny+(a.vz-c.vz)*nz;if(vr<0){const J=-(1+BP.eb)*vr/2;a.vx+=J*nx;a.vy+=J*ny;a.vz+=J*nz;c.vx-=J*nx;c.vy-=J*ny;c.vz-=J*nz}}
  for(const b of bs){if(!b)continue;const h=Math.hypot(b.x,b.z);
   if(h<=R&&b.y<BR&&b.y>-BR*0.6){b.y=BR;if(b.vy<0)b.vy=0}
   if(h>1e-6){const qx=b.x/h*R,qz=b.z/h*R,nx=b.x-qx,ny=b.y,nz=b.z-qz,d=Math.hypot(nx,ny,nz);/* the rim edge */
    if(d<BR&&d>1e-6&&!(h<=R&&b.y>=BR-1e-4)){const k=(BR-d)/d;b.x+=nx*k;b.y+=ny*k;b.z+=nz*k;const ux=nx/d,uy=ny/d,uz=nz/d,vn=b.vx*ux+b.vy*uy+b.vz*uz;if(vn<0){b.vx-=1.2*vn*ux;b.vy-=1.2*vn*uy;b.vz-=1.2*vn*uz}}
    if(b.y<0&&b.y>-TH&&h>R&&h<R+BR){const k=(R+BR)/h;b.x*=k;b.z*=k;const vr=(b.vx*b.x+b.vz*b.z)/(R+BR);if(vr<0){b.vx-=1.2*vr*b.x/(R+BR);b.vz-=1.2*vr*b.z/(R+BR)}}}}}
 return{dt,pos:i=>[bs[i].x,bs[i].y,bs[i].z],vel:i=>[bs[i].vx,bs[i].vy,bs[i].vz],step,remove:i=>{bs[i]=null},halt:i=>{const b=bs[i];b.vx=b.vy=b.vz=0},free(){}}}
/* runs either engine to rest, records the path at 30 fps, collisions and falls */
function drive(E,B){const dt=E.dt,per=Math.round(1/(FPS*dt));const S=B.map(b=>({on:!b[2],out:0,gone:!!b[2],fz:null}));
 const live=i=>S[i].on&&!S[i].gone;const fr=[],ev=[],touch=new Set();
 const snap=()=>fr.push([0,1,2,3].map(i=>!S[i].on?[0,0,0]:S[i].gone?S[i].fz:E.pos(i)));
 snap();let pv=[0,1,2,3].map(i=>live(i)?E.vel(i):[0,0,0]),still=0,step=0;const MAX=Math.round(16/dt);
 for(step=1;step<=MAX;step++){E.step();const ms=Math.round(step*dt*1000);
  for(let i=0;i<4;i++)for(let j=i+1;j<4;j++){if(!live(i)||!live(j))continue;const p=E.pos(i),q=E.pos(j),d=Math.hypot(p[0]-q[0],p[1]-q[1],p[2]-q[2]),k=i*4+j;
   if(d<=2*BR+0.02){if(!touch.has(k)){touch.add(k);const rv=Math.hypot(pv[i][0]-pv[j][0],pv[i][1]-pv[j][1],pv[i][2]-pv[j][2]);if(rv>0.3)ev.push({t:ms,k:"h",i,j,s:+rv.toFixed(2),x:+((p[0]+q[0])/2).toFixed(2),z:+((p[2]+q[2])/2).toFixed(2)})}}
   else if(d>2*BR+0.06)touch.delete(k)}
  let moving=false;
  for(let i=0;i<4;i++){if(!live(i))continue;const p=E.pos(i);
   if(!S[i].out&&p[1]<-BR*1.2){S[i].out=1;ev.push({t:ms,k:"f",i,x:+p[0].toFixed(2),z:+p[2].toFixed(2)})}
   if(S[i].out){if(p[1]<-7){S[i].gone=1;S[i].fz=p;E.remove(i)}else moving=true;continue}
   const v=E.vel(i),s=Math.hypot(v[0],v[1],v[2]);if(s>0.045||p[1]<BR-0.02||Math.hypot(p[0],p[2])>R)moving=true;else if(s>0)E.halt(i)}
  pv=[0,1,2,3].map(i=>live(i)?E.vel(i):[0,0,0]);
  if(step%per===0)snap();
  if(!moving){if(++still>=10)break}else still=0}
 if(step%per!==0)snap();
 const end=B.map((b,i)=>{if(b[2])return[b[0],b[1],1];if(S[i].out)return[b[0],b[1],1];const p=E.pos(i);return[Math.round(p[0]*Q)/Q,Math.round(p[2]*Q)/Q,0]});
 const mask=B.map(b=>b[2]?0:1);
 return{nf:fr.length,fr:enc(fr,mask),m:mask,ev,end}}
function simulate(B,O,RAP){if(RAP){const E=rapEngine(RAP,B,O);try{return{...drive(E,B),eng:"rapier"}}finally{E.free()}}return{...drive(basicEngine(B,O),B),eng:"basic"}}

/* ------------------------------------------------ game state (host = the server) */
const alive=(G,t)=>[0,1,2,3].filter(i=>!G.b[i].out&&(t==null||tOf(i)===t));
function fresh(G,now){G.gid=N.rid(6);G.k=1;G.ph="intro";G.t0=now+3500;G.b=SP.map(([x,z])=>({x,z,out:0,ok:0}));G.ord=[null,null,null,null];G.mv=null;G.res=null;G.hz=0;G.hzE=0;G.kq=[];G.applied=0;G.ctok="";G.eng=""}
function hold(G,now){if(!G.hz)G.hz=now}
function resume(G,now,ctx){if(!G.hz)return;const d=now-G.hz;G.hz=0;G.hzE=0;if(G.ph==="intro")G.t0+=d;else if(G.ph==="move"&&G.mv)G.mv.at+=d;else if(G.ph==="aim")maybeRun(G,ctx)}
function maybeRun(G,ctx){if(G.ph!=="aim"||G.hz)return false;const al=alive(G);if(al.length&&al.every(i=>G.ord[i])&&!G.rdy){G.rdy=1;ctx.log(`تحدي الكرات · الدور ${n(G.k)}: الكل ثبّت أمره، بانتظار الهوست يحرّك الكرات`,"sys")}return false}
function startCalc(G,ctx){G.ph="calc";G.calcAt=ctx.now();const tok=G.ctok=N.rid(6);const O=G.ord.map((o,i)=>o&&!G.b[i].out?{a:o.a,p:o.p}:null);const B=G.b.map(b=>[b.x,b.z,b.out?1:0]);
 const done=r=>{if(G.ctok!==tok||G.ph!=="calc")return;const now=ctx.now();
  G.mv={k:G.k,at:now+1600,nf:r.nf,dur:Math.round((r.nf-1)*1000/FPS),fr:r.fr,m:r.m,ev:r.ev,ord:O,end:r.end,eng:r.eng};G.eng=r.eng;G.ph="move";
  ctx.log(`تحدي الكرات · الدور ${n(G.k)}: اكتملت الأوامر وانطلقت الكرات`,"sys");ctx.save()};
 const basic=()=>{try{done(simulate(B,O,null))}catch(e){console.error(e)}};
 if(BALL.engine==="basic")return basic();
 let fin=false;const to=setTimeout(()=>{if(!fin){fin=true;basic()}},7000);
 rapier().then(RAP=>{if(fin)return;fin=true;clearTimeout(to);let r;try{r=simulate(B,O,RAP)}catch(e){console.warn("rapier",e);return basic()}done(r)},()=>{if(fin)return;fin=true;clearTimeout(to);basic()})}
function finishMove(G,ctx){const M=G.mv;if(!M)return;const falls=[];
 M.end.forEach((e,i)=>{const b=G.b[i];if(b.out)return;b.x=e[0];b.z=e[1];if(e[2]){b.out=1;b.ok=G.k;falls.push(i)}});
 (G.kq||[]).forEach(i=>{if(!G.b[i].out){G.b[i].out=1;G.b[i].ok=G.k}});G.kq=[];
 falls.forEach(i=>ctx.log(`💥 كرة ${G.pl[i].nm} (${teamName(tOf(i))}) طاحت برا الساحة`,"sys"));
 G.mv=null;if(checkWin(G,ctx))return;G.k++;G.ord=[null,null,null,null];G.rdy=0;G.ph="aim"}
function checkWin(G,ctx){const al=alive(G);if(al.length>1)return false;
 endMatch(G,ctx,al.length?tOf(al[0]):-1,al.length?`آخر كرة باقية: ${G.pl[al[0]].nm}`:"");return true}
function endMatch(G,ctx,w,why){G.ph="end";G.mv=null;G.hz=0;const ri=G.ri|0,RN=G.RN||1;G.rw=G.rw||[];G.rw[ri]=w;G.res={w,at:ctx.now(),why,left:[alive(G,0).length,alive(G,1).length],ri,RN,more:ri<RN-1,rw:G.rw.slice()};
 if(w>=0&&!G.applied){G.applied=1;ctx.add(w,WIN,`تحدي الكرات · الجولة ${n(ri+1)}`+(why?` (${why})`:""),`ball:${G.mk||G.gid}:${ri}`)}
 ctx.log(w<0?"تحدي الكرات: تعادل":`تحدي الكرات: فاز ${teamName(w)}`,"sys")}
const BALL={engine:"auto"};

N.reg({
 id:"ball",title:"تحدي الكرات",skin:"gx-ball",
 how:`2 ضد 2، ولكل لاعب كرة على ساحة ترابية مرتفعة. كل دور كل لاعب يختار <b>بالسر</b> من جواله اتجاه دفع كرته وقوته ويأكّد مرة وحدة، وما تتحرك أي كرة لين يأكّد الكل. بعد ما يثبّت الكل، الهوست يضغط «حرّك كل الكرات» فتنطلق الكرات كلها بنفس اللحظة وتتصادم بفيزياء حقيقية. اللي تطيح كرته برا الساحة يخرج، واللعب يكمل دور بعد دور لين تبقى <b>كرة وحدة</b>، وفريقها يفوز بالجولة ويآخذ ${n(WIN)} نقطة. الهوست يحدد <b>جولتين أو ثلاث</b>، وكل الجولات تنلعب.`,
 defaults:()=>({rn:2}),
 setupHTML(o){return`<div class="nx-opts"><b>عدد الجولات</b><div class="seg2">${[2,3].map(v=>`<button type="button" data-nx="opt" data-k="rn" data-v="${v}" aria-pressed="${String(o.rn||2)===String(v)}">${v===2?"جولتين (100)":"3 جولات (150)"}</button>`).join("")}</div></div>`},
 strict:true,
 check(ctx){const c=[0,1].map(t=>Math.min(2,ctx.team(t).filter(p=>p.on).length));if(!c[0]||!c[1])return"تحدي الكرات يحتاج لاعب متصل على الأقل في كل فريق";
  if(c[0]!==c[1])return`العدد غير متكافئ: ${teamName(0)} ${n(c[0])} ضد ${teamName(1)} ${n(c[1])}. تحدي الكرات يحتاج نفس العدد (1 ضد 1 أو 2 ضد 2)`;return""},
 init(ctx,o){const pl=[];const k=Math.min(2,...[0,1].map(t=>ctx.team(t).filter(p=>p.on).length));[0,1].forEach(t=>ctx.team(t).filter(p=>p.on).slice(0,k).forEach(p=>pl.push({pid:p.pid,nm:p.name,t})));
  const G={pl,RN:+(o&&o.rn)===3?3:2,ri:0,rw:[],mk:N.rid(6)};fresh(G,ctx.now());if(BALL.engine!=="basic")rapier().catch(()=>{});return G},

 view(G,who,ctx){const host=who.role==="host";const me=who.role==="player"?G.pl.findIndex(p=>p.pid===who.pid):-1;
  const v={gid:G.gid,ph:G.ph,k:G.k,hz:G.hz||0,t0:G.t0,me,role:host?"host":who.role==="spec"?(who.side==="n"?"pub":"spec"):"player",side:who.side,
   pl:G.pl.map((p,i)=>({nm:p.nm,t:p.t,on:ctx.online(p.pid),ok:!!G.ord[i],out:G.b[i].out?1:0})),b:G.b.map(b=>[b.x,b.z,b.out?1:0]),
   phase:`الجولة ${n((G.ri|0)+1)} من ${n(G.RN||1)} · `+(G.ph==="end"?"انتهت الجولة":`الدور ${n(G.k)}`),ri:G.ri|0,RN:G.RN||1};
  if(me>=0&&G.ord[me]&&(G.ph==="aim"||G.ph==="calc"))v.mine={a:G.ord[me].a,p:G.ord[me].p};
  if(G.ph==="move"&&G.mv){const{end,...mv}=G.mv;v.mv=mv}
  if(G.ph==="end")v.res=G.res;
  if(host){
   v.status=G.pl.map((p,i)=>({pid:p.pid,sd:p.t,r:p.t?"🔵":"🔴",x:G.b[i].out?"خرج 💥":G.ord[i]?"أكّد ✓":G.ph==="aim"?"يختار…":"",ok:!!G.ord[i],now:G.ph==="aim"&&!G.ord[i]&&!G.b[i].out}));
   const hb=G.hz?{c:"hold",t:"▶ كمّل"}:{c:"hold",t:"⏸ إيقاف مؤقت"};
   const pend=G.ph==="aim"?alive(G).filter(i=>!G.ord[i]):[];
   if(G.ph==="intro")v.ctl=[hb];
   else if(G.ph==="aim"){const waitOn=pend.filter(i=>ctx.online(G.pl[i].pid));v.ctl=[{c:"run",t:waitOn.length?`🚀 حرّك كل الكرات (بانتظار ${n(waitOn.length)})`:pend.length?"🚀 حرّك كل الكرات (المنقطع ما يدفع)":"🚀 حرّك كل الكرات الحين",off:waitOn.length>0},hb];v.ctl.push({c:"stop",t:"⏹ أنهِ المباراة",ghost:true})}
   else if(G.ph==="move")v.ctl=[hb];
   else if(G.ph==="end")v.ctl=(G.ri|0)<(G.RN||1)-1?[{c:"again",t:`▶ ابدأ الجولة ${n((G.ri|0)+2)} من ${n(G.RN)}`}]:[];
   else v.ctl=[];
   v.secret=`<p>الأوامر سرية حتى عنك، وتنكشف للكل لحظة انطلاق الكرات.</p>${G.eng?`<p class="muted">محرك الفيزياء: ${G.eng==="rapier"?"Rapier":"المحرك الداخلي"}</p>`:""}`}
  return v},

 act(G,who,a,d,ctx){
  if(who.role!=="player")return"المتفرج يشاهد بس";
  const i=G.pl.findIndex(p=>p.pid===who.pid);if(i<0)return"ما عندك كرة في هذي المباراة";
  if(a!=="go")return false;
  if(who.side!==G.pl[i].t)return"انتقلت لفريق ثاني، فما تقدر تحرك هذي الكرة";
  if(G.b[i].out)return"كرتك طاحت، تابع فريقك";
  if(G.ph!=="aim")return G.ph==="intro"?"لحظة… الدور ما بدأ":"انتظر الدور الجاي";
  if(G.hz)return"اللعب متوقف مؤقتًا ⏸";
  if(!d||+d.k!==G.k)return"هذا الدور خلص";
  if(G.ord[i])return"أكّدت أمرك قبل، وما يتغير";
  const an=Math.round(+d.a),p=Math.round(+d.p);if(!(an>=0&&an<3600)||!(p>=5&&p<=100))return"أمر غير صالح";
  G.ord[i]={a:an,p,at:ctx.now()};maybeRun(G,ctx);return true},

 ctl(G,c,d,ctx){const now=ctx.now();
  if(c==="hold"&&["intro","aim","move"].includes(G.ph)){if(G.hz)resume(G,now,ctx);else hold(G,now);return true}
  if(c==="run"&&G.ph==="aim"){const pend=alive(G).filter(i=>!G.ord[i]);if(pend.some(i=>ctx.online(G.pl[i].pid)))return"فيه لاعب متصل ما أكّد أمره للحين";if(G.hz)resume(G,now,ctx);
   pend.forEach(i=>ctx.log(`${G.pl[i].nm} منقطع، وكرته ما تندفع هالدور`,"sys"));startCalc(G,ctx);return true}
  if(c==="stop"&&(G.ph==="aim"||G.ph==="intro")){const a=[alive(G,0).length,alive(G,1).length];endMatch(G,ctx,a[0]===a[1]?-1:a[0]>a[1]?0:1,"أنهاها الهوست");return true}
  if(c==="again"&&G.ph==="end"&&(G.ri|0)<(G.RN||1)-1){G.ri=(G.ri|0)+1;fresh(G,now);return true}
  if(c==="redo"){if(G.ph==="aim"){G.ord=[null,null,null,null];ctx.log("الهوست أعاد اختيار الأوامر لهالدور","sys");return true}return"إعادة الدور متاحة وقت اختيار الأوامر بس"}
  return false},

 tick(G,ctx){const now=ctx.now();
  if(G.ph==="calc"&&now-(G.calcAt||0)>12000){startCalc(G,ctx);return true}
  if(G.hz)return false;
  if(G.ph==="intro"&&now>=G.t0){G.ph="aim";return true}
  if(G.ph==="move"&&G.mv&&now>=G.mv.at+G.mv.dur+900){finishMove(G,ctx);return true}
  return false},
 onPause(G,v,ctx){const now=ctx.now();if(v){if(!G.hz&&["intro","aim","move"].includes(G.ph)){hold(G,now);G.hzE=1}}else if(G.hzE)resume(G,now,ctx)},
 onKick(G,pid,ctx){const i=G.pl.findIndex(p=>p.pid===pid);if(i<0||G.ph==="end"||G.b[i].out)return;
  ctx.log(`${G.pl[i].nm} طلع من الغرفة، وكرته خرجت من المنافسة`,"sys");
  if(G.ph==="calc"||G.ph==="move"){(G.kq=G.kq||[]).push(i);return}
  G.b[i].out=1;G.b[i].ok=G.k;G.ord[i]=null;if(!checkWin(G,ctx))maybeRun(G,ctx)},
 render
});

/* ============================================================ screens */
const sfx=(api,k,a)=>{try{const s=api&&api.sfx;s&&s[k]&&s[k](a)}catch(e){}};
const scr={};function loadScript(u){return scr[u]||(scr[u]=new Promise((res,rej)=>{const s=document.createElement("script");s.src=u;s.async=true;s.onload=res;s.onerror=()=>{delete scr[u];s.remove();rej(new Error(u))};document.head.appendChild(s)}))}
const norm=a=>((a%360)+360)%360;
function render(el,v,api){
 if(!v||v.ph==null){el.innerHTML='<div class="ob"><p class="muted">…</p></div>';return}
 if(v.err){el.innerHTML='<div class="ob"><p class="muted">صار خطأ في عرض اللعبة</p></div>';return}
 const st=el._ob||(el._ob={rot:[],lp:[],flash:null});st.v=v;st.api=api;
 const key=`${v.gid}|${v.role}|${v.me}|${v.side}`;
 if(st.key!==key){if(st.A&&st.gid!==v.gid){/* same screen, new match: keep the scene */}
  if(!st.A||st.mk!==`${v.role}|${v.me}|${v.side}`){gone(st);el.innerHTML=shell(v);st.mk=`${v.role}|${v.me}|${v.side}`;bind(el);boot(el,st)}
  st.key=key;st.gid=v.gid;st.rot=[];st.lp=[];st.evK="";st.ctlK="";st.endK=""}
 update(el,st,v,api);st.dirty=true;
 if(!st.raf)st.raf=requestAnimationFrame(()=>frame(el))}
function gone(st){if(st.A){try{st.A.dispose();st.A.renderer.forceContextLoss()}catch(e){}}st.A=null;st.arrows=null;if(st.ro)st.ro.disconnect();st.ro=null}
function shell(v){return`<div class="ob"><div class="ob-hd"><h3>تحدي الكرات</h3><span class="ob-k"></span></div><div class="ob-pls"></div>
 <div class="ob-view"><canvas aria-label="الساحة والكرات"></canvas><div class="ob-lbls"></div><div class="ob-msg"></div><div class="ob-ld">جاري تحميل الساحة…</div></div>
 <div class="ob-ctl"></div></div>`}
/* --- 3D scene (Three.js + the arena module), loaded only when this game opens --- */
async function boot(el,st){const cv=el.querySelector(".ob-view canvas");
 try{await loadScript(THREE_URL);await loadScript("js/ball3d.js");if(!window.THREE||!window.BallArena)throw new Error("libs");
  const A=await BallArena.create(THREE,cv,{base:"tex/ball_",fx:0.9,fy:0.86,layout:SP});if(el._ob!==st||!cv.isConnected){A.dispose();return}
  st.A=A;st.arrows=[0,1,2,3].map(i=>mkArrow(A,tOf(i)));st.ro=new ResizeObserver(()=>{A.resize();st.dirty=true});st.ro.observe(cv);
  const ld=el.querySelector(".ob-ld");if(ld)ld.remove();st.dirty=true}
 catch(e){console.warn("ball 3d",e);st.flat=true;const ld=el.querySelector(".ob-ld");if(ld)ld.remove();st.dirty=true}}
function mkArrow(A,t){const T=A.THREE,g=new T.Group();const col=t?0x5f86ff:0xff5a5a;
 const m=new T.MeshBasicMaterial({color:col,transparent:true,opacity:0.92,depthWrite:false});
 const sh=new T.Mesh(new T.BoxGeometry(1,0.05,0.13),m);sh.position.x=0.5;const hd=new T.Mesh(new T.ConeGeometry(0.2,0.38,24),m);hd.rotation.z=-Math.PI/2;
 const pv=new T.Group();pv.add(sh,hd);g.add(pv);g.visible=false;g.renderOrder=5;A.scene.add(g);g.userData={sh,hd,m};return g}
function setArrow(st,i,pos,a,p,op){const g=st.arrows&&st.arrows[i];if(!g)return;if(!pos||op<=0){g.visible=false;return}
 const L=0.45+2.9*(p/100);const u=g.userData;g.visible=true;g.position.set(pos[0],0.06,pos[2]);g.rotation.y=a*RAD;
 u.sh.scale.x=L;u.sh.position.x=BR+0.08+L/2;u.hd.position.x=BR+0.08+L+0.17;u.m.opacity=op}

/* --- live positions: from the host's path while moving, otherwise from the state --- */
function decoded(st,M){const k=M.k+"|"+M.at+"|"+M.nf;if(st.dk!==k){st.dk=k;try{st.dd=dec(M.fr,M.m,M.nf)}catch(e){st.dd=null}}return st.dd}
function positions(st,v,now){
 if(v.ph==="move"&&v.mv){const M=v.mv,D=decoded(st,M);if(D){const t=now-M.at,f=Math.max(0,t)*FPS/1000,i0=Math.min(M.nf-1,Math.floor(f)),i1=Math.min(M.nf-1,i0+1),u=Math.min(1,f-i0);
  return[0,1,2,3].map(i=>{if(!M.m[i])return null;const o0=i0*12+i*3,o1=i1*12+i*3;const p=[0,1,2].map(c=>D[o0+c]+(D[o1+c]-D[o0+c])*u);
   const fe=M.ev.find(e=>e.k==="f"&&e.i===i);if(p[1]<-6||(fe&&t>fe.t+1800))return null;return p})}}
 return v.b.map(b=>b[2]?null:[b[0],BR,b[1]])}

/* --- per-frame loop --- */
function frame(el){const st=el._ob;if(!st)return;if(!el.isConnected){st.raf=0;gone(st);return}st.raf=requestAnimationFrame(()=>frame(el));
 const v=st.v,api=st.api;if(!v||!api)return;if(el.offsetParent===null)return;const now=v.hz||api.now();
 const P=positions(st,v,now);
 /* intro countdown */
 let msg="";if(v.ph==="intro"){const r=v.t0-now;const lab=r>2400?"3":r>1400?"2":r>400?"1":"يلا!";msg=`<b class="cd">${lab}</b><small>الدور ${n(v.k)}</small>`;if(st.cd!==lab){st.cd=lab;sfx(api,lab==="يلا!"?"start":"tick")}}
 else st.cd="";
 if(v.ph==="calc")msg='<b class="sm">⚙️ اكتملت الأوامر… نحسب الحركة</b>';
 if(v.ph==="move"&&v.mv){const t=now-v.mv.at;if(t<0)msg=`<b class="sm">✅ اكتملت الأوامر</b><small>تنكشف الآن… الانطلاق بعد ${n(Math.ceil(-t/1000))}</small>`;else if(t<700)msg='<b>انطلق!</b>';
  /* sounds and flashes follow the host's events, in time */
  const ek=v.mv.k+"|"+v.mv.at;if(st.evK!==ek){st.evK=ek;st.evI=0;while(st.evI<v.mv.ev.length&&v.mv.ev[st.evI].t<t-250)st.evI++;st.launched=t>200}
  if(!st.launched&&t>=0){st.launched=true;sfx(api,"roll",Math.min(2.4,v.mv.dur/1000))}
  while(st.evI<v.mv.ev.length&&v.mv.ev[st.evI].t<=t){const e=v.mv.ev[st.evI++];if(e.k==="h"){sfx(api,e.s>=4?"hit":"lock")}else if(e.k==="f"){sfx(api,"no");const p=v.pl[e.i];st.flash={x:`💥 كرة ${esc(p.nm)} طاحت برا الساحة`,c:TC[p.t],until:Date.now()+2200}}}}
 if(st.flash&&Date.now()<st.flash.until&&!msg)msg=`<b class="sm fl" style="--tc:${st.flash.c}">${st.flash.x}</b>`;
 if(v.ph==="end"&&v.res)msg=endMsg(st,v,api);
 if(v.hz&&v.ph!=="end")msg='<b class="sm">⏸ متوقف مؤقتًا</b>';
 const mb=el.querySelector(".ob-msg");if(mb&&mb._h!==msg){mb._h=msg;mb.innerHTML=msg}
 /* aim preview (only the owner's screen ever draws it) */
 const aiming=canAim(st,v);const cvx=el.querySelector(".ob-view canvas");if(cvx){const ta=aiming?"none":"pan-y";if(cvx.style.touchAction!==ta)cvx.style.touchAction=ta}
 if(st.sent&&!st.sent.re&&Date.now()-st.sent.at>5100){st.sent.re=1;update(el,st,v,api)}
 /* scene */
 if(st.A){const A=st.A;let ch=st.dirty;
  P.forEach((p,i)=>{const b=A.balls[i];if(!p){if(b.visible){b.visible=false;ch=true}return}
   const y=p[1]+(Math.hypot(p[0],p[2])<R*0.97&&p[1]>BR-0.05?A.heightAt(p[0],p[2]):0);
   const lp=st.lp[i];if(lp){const dx=p[0]-lp[0],dz=p[2]-lp[2],d=Math.hypot(dx,dz);if(d>1e-4&&d<2){const q=new A.THREE.Quaternion().setFromAxisAngle(new A.THREE.Vector3(dz/d,0,-dx/d),d/BR);b.quaternion.premultiply(q);ch=true}}
   st.lp[i]=p;if(!b.visible||b.position.x!==p[0]||b.position.y!==y||b.position.z!==p[2]){b.visible=true;b.position.set(p[0],y,p[2]);ch=true}});
  const ak=arrowState(st,v,now,P,aiming);if(ak!==st.ak){st.ak=ak;ch=true}
  if(ch){A.render();labels(el,st,v,P);st.dirty=false}}
 else if(st.flat){flat(el,st,v,P,now,aiming)}}
function arrowState(st,v,now,P,aiming){let k="";
 for(let i=0;i<4;i++){let a=0,p=0,op=0;
  if(v.ph==="move"&&v.mv){const t=now-v.mv.at,o=v.mv.ord[i];if(o&&t<350){a=o.a/10;p=o.p;op=t<0?0.85:0.85*(1-t/350)}}
  else if(i===v.me&&v.role==="player"&&P[i]){if(aiming){a=st.aim.a;p=st.aim.p;op=0.95}else if(v.mine&&(v.ph==="aim"||v.ph==="calc")){a=v.mine.a/10;p=v.mine.p;op=0.45}}
  setArrow(st,i,P[i],a,p,op);k+=`${i}:${a.toFixed(1)},${p},${op.toFixed(2)};`}
 return k}
function labels(el,st,v,P){const box=el.querySelector(".ob-lbls");if(!box||!st.A)return;const A=st.A,cv=A.renderer.domElement,w=cv.clientWidth,h=cv.clientHeight;const T=A.THREE,V=new T.Vector3();
 if(box.children.length!==4)box.innerHTML=v.pl.map((p,i)=>`<span style="--tc:${TC[p.t]}"></span>`).join("");
 v.pl.forEach((p,i)=>{const s=box.children[i];const q=P[i];if(!q){s.hidden=true;return}
  V.set(q[0],q[1]+BR+0.18,q[2]).project(A.camera);s.hidden=false;const txt=i===v.me&&v.role==="player"?"أنت":p.nm;if(s.textContent!==txt)s.textContent=txt;
  s.style.left=((V.x+1)/2*w).toFixed(1)+"px";s.style.top=((1-V.y)/2*h).toFixed(1)+"px"})}
function canAim(st,v){if(v.role!=="player"||v.me<0||v.ph!=="aim"||v.hz)return false;const p=v.pl[v.me];if(!p||p.out||p.ok)return false;
 if(st.sent&&st.sent.k===v.k&&st.sent.g===v.gid&&Date.now()-st.sent.at<5000)return false;
 if(!st.aim||st.aim.g!==v.gid){const b=v.b[v.me];st.aim={g:v.gid,a:norm(Math.atan2(b[1],-b[0])/RAD),p:50}}return true}
function endMsg(st,v,api){const r=v.res;const k=v.gid+"|"+r.at;if(st.endK!==k){st.endK=k;sfx(api,r.w<0?"ok":"win")}
 if(r.w<0)return`<div class="ob-win tie"><b>🤝 تعادل!</b><small>${r.why?esc(r.why):"طاحت آخر كرتين متنافستين بنفس الدور"}</small></div>`;
 const ns=v.pl.filter(p=>p.t===r.w).map(p=>esc(p.nm)).join(" و");
 return`<div class="ob-win" style="--tc:${TC[r.w]}"><b>🏆 فاز ${esc(api.teamName(r.w))}!</b><small>${ns}${r.left?` · الكرات الباقية: ${n(r.left[r.w])}`:""}</small></div><div class="ob-conf" aria-hidden="true">${Array.from({length:28},(_,i)=>`<i style="--x:${(i*37)%100}%;--d:${(i%7)*.2}s;--c:${["#ffd23f","#ff4d4d","#3b8bff","#ffffff","#ff8cc0"][i%5]}"></i>`).join("")}</div>`}
/* 2D fallback if the device cannot draw 3D: same state, seen from above */
function flat(el,st,v,P,now,aiming){const cv=el.querySelector(".ob-view canvas");if(!cv)return;const w=cv.clientWidth,h=cv.clientHeight,dp=Math.min(2,window.devicePixelRatio||1);if(cv.width!==Math.round(w*dp)){cv.width=Math.round(w*dp);cv.height=Math.round(h*dp)}
 const x=cv.getContext("2d");x.setTransform(dp,0,0,dp,0,0);x.fillStyle="#000";x.fillRect(0,0,w,h);const s=Math.min(w,h)/(2*R+1.6),cx=w/2,cy=h/2;st.fs={s,cx,cy};
 x.fillStyle="#8a6f52";x.beginPath();x.arc(cx,cy,R*s,0,7);x.fill();x.strokeStyle="rgba(236,232,222,.8)";x.lineWidth=2;[0.835,0.345].forEach(k=>{x.beginPath();x.arc(cx,cy,R*k*s,0,7);x.stroke()});
 P.forEach((p,i)=>{if(!p)return;const sc=p[1]<0?Math.max(0.2,1+p[1]/6):1;x.fillStyle=tOf(i)?"#1f45f0":"#e01414";x.beginPath();x.arc(cx+p[0]*s,cy+p[2]*s,BR*s*sc,0,7);x.fill()});
 if(aiming&&P[v.me]){const p=P[v.me],[dx,dz]=dirOf(st.aim.a*10),L=(BR+0.45+2.9*st.aim.p/100)*s;x.strokeStyle=tOf(v.me)?"#8fb0ff":"#ff9a9a";x.lineWidth=4;x.beginPath();x.moveTo(cx+p[0]*s,cy+p[2]*s);x.lineTo(cx+p[0]*s+dx*L,cy+p[2]*s+dz*L);x.stroke()}}

/* --- panels outside the 3D view --- */
function put(el,sel,h){const e=el.querySelector(sel);if(e&&e._h!==h){e._h=h;e.innerHTML=h}return e}
function update(el,st,v,api){
 const al=[0,1].map(t=>v.pl.filter(p=>p.t===t&&!p.out).length);
 put(el,".ob-k",`<b>${v.ph==="end"?"انتهت المباراة":`الدور ${n(v.k)}`}</b><span style="color:${TC[0]}">● ${n(al[0])}</span><span style="color:${TC[1]}">● ${n(al[1])}</span>`);
 put(el,".ob-pls",v.pl.map((p,i)=>{const s=p.out?"خرج 💥":v.ph==="aim"?(p.ok?"أكّد ✓":"يختار…"):v.ph==="intro"?"جاهز":"";return`<span class="ob-pc${p.out?" out":""}${i===v.me?" me":""}" style="--tc:${TC[p.t]}"><i></i><b>${esc(p.nm)}${i===v.me&&v.role==="player"?" (أنت)":""}</b>${s?`<em class="${p.ok?"ok":""}">${s}</em>`:""}${p.on?"":'<small>📴</small>'}</span>`}).join(""));
 /* controls */
 const me=v.me>=0&&v.role==="player"?v.pl[v.me]:null;let ck,html;
 const pend=v.pl.filter(p=>!p.out&&!p.ok).map(p=>esc(p.nm));
 if(me&&canAim(st,v)){ck=`aim|${v.gid}|${v.k}`;html=aimHTML(v)}
 else if(me&&me.out&&v.ph!=="end"){ck="out";html=`<p class="ob-note">💥 كرتك طاحت وخرجت من المنافسة. تابع فريقك!</p>`}
 else if(me&&v.ph==="aim"){ck=`wait|${pend.join()}|${me.ok}`;html=`<p class="ob-note ok">${me.ok?"✓ ثبّتنا أمرك، وما يتغير لين الدور الجاي.":"⏳ نرسل أمرك…"}${pend.length?`<br><small>بانتظار: ${pend.join(" · ")}</small>`:me.ok?"<br><small>🚀 الكل ثبّت… بانتظار الهوست يحرّك كل الكرات مع بعض</small>":""}</p>`}
 else if(v.ph==="aim"){ck=`watch|${pend.join()}`;html=`<p class="ob-note">🎯 اللاعبين يختارون أوامرهم بالسر${pend.length?`<br><small>بانتظار: ${pend.join(" · ")}</small>`:""}</p>`}
 else if(v.ph==="intro"){ck="intro";html=`<p class="ob-note">استعدوا… كل لاعب يتحكم بكرته من جهازه</p>`}
 else if(v.ph==="calc"||v.ph==="move"){ck="move";html=`<p class="ob-note">⚡ الكرات تتحرك… انتظروا لين تستقر</p>`}
 else{ck="end";html=""}
 if(st.ctlK!==ck){st.ctlK=ck;const c=el.querySelector(".ob-ctl");c.innerHTML=html;if(ck.startsWith("aim"))syncAim(el,st)}
 if(me&&me.ok&&st.sent&&st.sent.k===v.k)st.sent=null}
function aimHTML(v){return`<div class="ob-aim"><div class="ob-joy" tabindex="0" role="slider" aria-label="اتجاه الدفع" aria-valuemin="0" aria-valuemax="359"><svg viewBox="-50 -50 100 100" aria-hidden="true"><circle r="46" class="o"/><circle r="30" class="i"/>${[0,45,90,135,180,225,270,315].map(d=>`<line x1="${(40*Math.cos(d*RAD)).toFixed(1)}" y1="${(-40*Math.sin(d*RAD)).toFixed(1)}" x2="${(46*Math.cos(d*RAD)).toFixed(1)}" y2="${(-46*Math.sin(d*RAD)).toFixed(1)}"/>`).join("")}<line class="ln" x1="0" y1="0" x2="0" y2="0"/><circle class="kb" r="9"/></svg></div>
 <div class="ob-sd"><div class="ob-ang"><button type="button" data-rot="5" aria-label="لف عكس عقارب الساعة ٥ درجات">↺</button><b dir="ltr"></b><button type="button" data-rot="-5" aria-label="لف مع عقارب الساعة ٥ درجات">↻</button></div>
 <label class="ob-pw"><span>قوة الدفع <b dir="ltr"></b> <i></i></span><input type="range" min="5" max="100" step="1" aria-label="قوة الدفع"></label><div class="ob-pwl"><span>منخفضة</span><span>متوسطة</span><span>مرتفعة</span></div>
 <button type="button" class="btn ob-go">✓ أكّد الأمر</button></div></div><p class="ob-tip">حدّد الاتجاه بالسحب على الساحة أو على الدائرة، والقوة من الشريط. السهم يطلع لك بس، والأمر ما يتغير بعد التأكيد.</p>`}
function syncAim(el,st){const A=st.aim;if(!A)return;const j=el.querySelector(".ob-joy");if(!j)return;const r=A.a*RAD,x=(38*Math.cos(r)).toFixed(1),y=(-38*Math.sin(r)).toFixed(1);
 const kb=j.querySelector(".kb"),ln=j.querySelector(".ln");kb.setAttribute("cx",x);kb.setAttribute("cy",y);ln.setAttribute("x2",x);ln.setAttribute("y2",y);j.setAttribute("aria-valuenow",Math.round(A.a));
 el.querySelector(".ob-ang b").textContent=`${Math.round(A.a)}°`;const rg=el.querySelector(".ob-pw input");if(+rg.value!==A.p)rg.value=A.p;
 el.querySelector(".ob-pw b").textContent=`${A.p}%`;el.querySelector(".ob-pw i").textContent=A.p<40?"منخفضة":A.p<75?"متوسطة":"مرتفعة";st.dirty=true}
function setA(el,st,a){if(!st.aim)return;st.aim.a=norm(Math.round(a*10)/10);syncAim(el,st)}
function bind(el){if(el._obB)return;el._obB=1;
 const aimFrom=(e,src)=>{const st=el._ob;if(!st||!canAim(st,st.v))return false;
  if(src==="joy"){const j=el.querySelector(".ob-joy").getBoundingClientRect();const dx=e.clientX-(j.left+j.width/2),dy=e.clientY-(j.top+j.height/2);if(Math.hypot(dx,dy)<6)return true;setA(el,st,Math.atan2(-dy,dx)/RAD);return true}
  const cv=el.querySelector(".ob-view canvas"),rc=cv.getBoundingClientRect(),me=st.v.me,P=positions(st,st.v,st.api.now())[me];if(!P)return false;
  if(st.A){const T=st.A.THREE,ray=new T.Raycaster();ray.setFromCamera(new T.Vector2((e.clientX-rc.left)/rc.width*2-1,-((e.clientY-rc.top)/rc.height*2-1)),st.A.camera);const hit=new T.Vector3();if(!ray.ray.intersectPlane(new T.Plane(new T.Vector3(0,1,0),0),hit))return false;
   const dx=hit.x-P[0],dz=hit.z-P[2];if(Math.hypot(dx,dz)<0.15)return true;setA(el,st,Math.atan2(-dz,dx)/RAD);return true}
  if(st.fs){const dx=(e.clientX-rc.left)-(st.fs.cx+P[0]*st.fs.s),dy=(e.clientY-rc.top)-(st.fs.cy+P[2]*st.fs.s);setA(el,st,Math.atan2(-dy,dx)/RAD);return true}return false};
 let drag=null;
 el.addEventListener("pointerdown",e=>{const j=e.target.closest(".ob-joy"),c=e.target.closest(".ob-view canvas");if(!j&&!c)return;const src=j?"joy":"cv";const st=el._ob;if(!st||!canAim(st,st.v))return;
  e.preventDefault();drag=src;try{e.target.setPointerCapture(e.pointerId)}catch(x){}aimFrom(e,src)});
 el.addEventListener("pointermove",e=>{if(drag)aimFrom(e,drag)});
 const up=()=>{drag=null};el.addEventListener("pointerup",up);el.addEventListener("pointercancel",up);
 el.addEventListener("keydown",e=>{const j=e.target.closest(".ob-joy");if(!j)return;const st=el._ob;if(!st||!st.aim)return;const s=e.shiftKey?1:5;
  if(e.key==="ArrowLeft"||e.key==="ArrowUp"){setA(el,st,st.aim.a+s);e.preventDefault()}else if(e.key==="ArrowRight"||e.key==="ArrowDown"){setA(el,st,st.aim.a-s);e.preventDefault()}});
 el.addEventListener("input",e=>{const r=e.target.closest(".ob-pw input");if(!r)return;const st=el._ob;if(!st||!st.aim)return;st.aim.p=Math.max(5,Math.min(100,Math.round(+r.value)));syncAim(el,st)});
 el.addEventListener("click",e=>{const st=el._ob;if(!st)return;const v=st.v,api=st.api;
  const rb=e.target.closest("[data-rot]");if(rb&&st.aim){setA(el,st,st.aim.a+(+rb.dataset.rot));sfx(api,"click");return}
  const go=e.target.closest(".ob-go");if(go&&canAim(st,v)){api.send("go",{k:v.k,a:Math.round(norm(st.aim.a)*10)%3600,p:st.aim.p});st.sent={k:v.k,g:v.gid,at:Date.now()};sfx(api,"lockIn");update(el,st,v,api);st.dirty=true}});
 const cv=el.querySelector(".ob-view canvas");if(cv)cv.style.touchAction="pan-y"}

/* ------------------------------------------------ style */
const CSS=`
#ball [data-nx="legacy"]{display:none!important}
.ob{display:grid;gap:10px;color:#fff;font-family:Tajawal,system-ui,sans-serif}
.ob-hd{display:flex;align-items:center;gap:8px 12px;flex-wrap:wrap;background:#0a0826;border:3px solid #c8925a;box-shadow:4px 4px 0 #000;padding:8px 12px}
.ob-hd h3{margin:0;font-family:Lalezar,Tajawal,sans-serif;font-weight:400;font-size:clamp(26px,4.4vw,36px);color:#ffd23f;text-shadow:3px 3px 0 #000}
.ob-k{margin-inline-start:auto;display:flex;gap:10px;align-items:center;font-weight:900}.ob-k b{background:#261d6e;border:2px solid #000;padding:3px 10px;box-shadow:2px 2px 0 #000}
.ob-pls{display:flex;flex-wrap:wrap;gap:6px}
.ob-pc{display:flex;align-items:center;gap:6px;background:#0a0826;border:2px solid var(--tc);padding:4px 10px;font-weight:800;min-width:0}
.ob-pc i{width:14px;height:14px;border-radius:50%;background:radial-gradient(circle at 35% 30%,#fff8,var(--tc) 45%,#000 120%);flex:none}
.ob-pc b{overflow:hidden;text-overflow:ellipsis;white-space:nowrap}.ob-pc em{font-style:normal;font-size:13px;color:#cfd4ff}.ob-pc em.ok{color:#7cf06a}.ob-pc.me{box-shadow:0 0 0 2px #ffd23f}.ob-pc.out{opacity:.5}.ob-pc.out b{text-decoration:line-through}
.ob-view{position:relative;width:100%;aspect-ratio:16/10;max-height:66vh;min-height:240px;background:#000;border:3px solid #000;box-shadow:4px 4px 0 #000;overflow:hidden;user-select:none;-webkit-user-select:none}
.ob-view canvas{position:absolute;inset:0;width:100%;height:100%;display:block}
.ob-ld{position:absolute;inset:0;display:grid;place-items:center;color:#cbbfae;font-weight:800}
.ob-lbls{position:absolute;inset:0;pointer-events:none}
.ob-lbls span{position:absolute;transform:translate(-50%,-100%);font:800 12px Tajawal,sans-serif;padding:0 7px;line-height:1.6;border-radius:9px;background:#000a;color:#fff;border:1.5px solid var(--tc);white-space:nowrap}
.ob-msg{position:absolute;inset:0;display:grid;place-content:center;justify-items:center;gap:4px;pointer-events:none;text-align:center;padding:10px}
.ob-msg b{font-family:Lalezar,Tajawal,sans-serif;font-weight:400;font-size:clamp(40px,9vw,84px);line-height:1.1;color:#fff;text-shadow:0 4px 14px #000,0 0 2px #000}
.ob-msg b.sm{font-size:clamp(20px,3.6vw,30px);background:#000b;padding:4px 14px;border-radius:12px}
.ob-msg b.fl{border:2px solid var(--tc)}.ob-msg b.cd{animation:obPop .8s}
.ob-msg small{font-weight:800;color:#e9e2d6;background:#000b;padding:2px 10px;border-radius:8px}
.ob-win{display:grid;gap:4px;background:var(--tc,#261d6e);border:4px solid #000;box-shadow:0 0 0 4px #ffd23f,6px 6px 0 #000;padding:12px 22px;animation:obPop .7s}
.ob-win b{font-size:clamp(34px,7vw,62px)!important}.ob-win small{font-size:16px;color:#fff!important}.ob-win.tie{background:#261d6e}
.ob-conf{position:absolute;inset:0;overflow:hidden}.ob-conf i{position:absolute;top:-12px;left:var(--x);width:9px;height:14px;background:var(--c);animation:obFall 2.8s var(--d) infinite linear}
.ob-ctl:empty{display:none}
.ob-note{margin:0;text-align:center;font-weight:800;background:#15103f;border:3px solid #3b3480;padding:12px}.ob-note.ok{border-color:#5fe07a}.ob-note small{color:#cfd4ff}
.ob-aim{display:flex;gap:14px;align-items:center;justify-content:center;flex-wrap:wrap;background:#15103f;border:3px solid #c8925a;box-shadow:4px 4px 0 #000;padding:12px}
.ob-joy{width:clamp(130px,34vw,160px);aspect-ratio:1;touch-action:none;cursor:crosshair;border-radius:50%;outline-offset:4px}
.ob-joy svg{width:100%;height:100%;display:block}.ob-joy .o{fill:#0a0826;stroke:#c8925a;stroke-width:3}.ob-joy .i{fill:none;stroke:#ffffff22;stroke-width:1.5}.ob-joy line{stroke:#ffffff55;stroke-width:2}
.ob-joy .ln{stroke:#ffd23f;stroke-width:4;stroke-linecap:round}.ob-joy .kb{fill:#ffd23f;stroke:#000;stroke-width:2}
.ob-joy:focus-visible{outline:3px solid #ffd23f}
.ob-sd{display:grid;gap:8px;min-width:min(260px,100%);flex:1;max-width:360px}
.ob-ang{display:flex;align-items:center;justify-content:center;gap:10px}.ob-ang b{font-family:Lalezar,Tajawal;font-weight:400;font-size:28px;min-width:3.2em;text-align:center;color:#ffd23f}
.ob-ang button{width:44px;height:44px;font:900 22px Tajawal;background:#261d6e;color:#fff;border:3px solid #000;box-shadow:2px 2px 0 #000;cursor:pointer}
.ob-pw{display:grid;gap:4px;font-weight:800}.ob-pw b{color:#ffd23f;font-size:18px}.ob-pw i{font-style:normal;color:#cfd4ff;font-size:14px}
.ob-pw input{width:100%;height:32px;accent-color:#ffd23f;cursor:pointer}
.ob-pwl{display:flex;justify-content:space-between;font-size:13px;color:#b9b3ff;font-weight:700;margin-top:-6px}
.ob-go{font-size:20px;padding:10px 18px}
.ob-tip{margin:0;text-align:center;color:#b9b3ff;font-size:14px;font-weight:700}
@keyframes obPop{0%{transform:scale(.6);opacity:0}60%{transform:scale(1.08);opacity:1}100%{transform:scale(1)}}
@keyframes obFall{to{transform:translateY(520px) rotate(540deg);opacity:0}}
@media(max-width:640px){.ob-view{aspect-ratio:1/0.92}.ob-pc{font-size:14px}}
@media(prefers-reduced-motion:reduce){.ob-msg b.cd,.ob-win{animation:none}.ob-conf{display:none}}
`;
if(!document.getElementById("obCss")){const s=document.createElement("style");s.id="obCss";s.textContent=CSS;document.head.appendChild(s)}
N.ballTest={SP,R,BR,TH,enc,dec,drive,basicEngine,rapEngine,rapier,simulate,spd,dirOf,RP,BP,BALL,positions};
})();
