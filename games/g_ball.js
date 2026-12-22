/* =====================================================================
   لعبة: تحدي الكرات ⚪
   2 ضد 2. كل لاعب له كرة على ساحة حجرية واسعة (نفس ساحة الليزر). كل دور: كل لاعب حي يختار بالسر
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
const R=8,BR=0.45,AIM_MS=15000,TH=0.85,FPS=30,Q=200,WIN=50;
const VMIN=0.5,VMAX=8.2;
const RAD=Math.PI/180;
/* إعدادات الساحة والفيزياء في مكان واحد (تقلص الساحة، الفتحات، الارتداد) */
const CFG={
 area:[1,.85,.70,.50,.35,.20], /* المساحة الباقية: البداية ثم بعد كل مرحلة تقلص */
 sh0:300,shd:1600,             /* ms من الانطلاق: متى يبدأ التقلص وكم يطول (حركة سلسة) */
 hOpen:600,                    /* ms من الانطلاق: متى تنفتح الفتحة الجديدة اللي انحذّر منها */
 hr:[0.8,1.2],                 /* نصف قطر الفتحات */
 hArea:0.14,                   /* أقصى مساحة للفتحات من الساحة (عشان تبقى مسارات) */
 bn:3,br:0.55,bk:4.8,          /* المصدّات: كم وحدة، نصف قطرها، وأقل سرعة ترد فيها الكرة */
 pn:2,pr:0.85,pk:3.4,          /* بلاط التسريع: كم واحد، نصف قطره، وكم يزيد السرعة */
 eb:0.6                        /* الارتداد بين الكرات (أقل = ما ترتد بزيادة) */
};
const rOf=i=>R*Math.sqrt(CFG.area[Math.max(0,Math.min(CFG.area.length-1,i))]);
const stIdx=(G,k)=>G.sh?Math.floor(Math.max(0,k)/G.sh):0;
const ease=u=>{u=Math.max(0,Math.min(1,u));return u*u*(3-2*u)};
/* the floor radius t ms after the launch, and what (if anything) is missing under a point */
const curR=(A,t)=>A.rc+(A.rn-A.rc)*ease((t-CFG.sh0)/CFG.shd);
function gap(A,x,z,t){const rr=curR(A,t);if(Math.hypot(x,z)>rr)return{o:1,rr};for(const H of A.hs||[]){if(H.k0===A.k&&t<CFG.hOpen)continue;if(Math.hypot(x-H.x,z-H.z)<H.r-0.04)return{h:H}}return null}
/* after a ball has dropped: keep it clear of the arena's side, or inside the hole it fell in (so it never sinks into the wall) */
function keepOut(f,x,z){if(!f)return null;if(f.o){const h=Math.hypot(x,z),m=f.rr+BR*0.98;if(h<m&&h>1e-6)return[x/h*m,z/h*m];return null}
 const H=f.h,dx=x-H.x,dz=z-H.z,d=Math.hypot(dx,dz),m=Math.max(0,H.r-BR*0.92);if(d>m){if(d<1e-6)return[H.x,H.z];return[H.x+dx/d*m,H.z+dz/d*m]}return null}
const RAP_URL="https://cdn.jsdelivr.net/npm/@dimforge/rapier3d-compat@0.14.0/rapier.es.js";
const THREE_URL="js/vendor/three.min.js?v=158",THREE_CDN="https://cdn.jsdelivr.net/npm/three@0.158.0/build/three.min.js";
/* start: all four 4.6 m from the centre; the blues are the reds turned half a circle (nobody starts better placed) */
const SA=[-47.5,7.5,132.5,187.5];
const SP=SA.map(d=>[+(4.6*Math.cos(d*RAD)).toFixed(3),+(4.6*Math.sin(d*RAD)).toFixed(3)]);
const tOf=(i,G)=>G&&G.ind&&G.pl&&G.pl[i]?G.pl[i].t:(i<2?0:1);
/* r84: الوضع الفردي: كل لاعب كرة بلونه، والأماكن موزعة بالتساوي حول الساحة. النقاط حسب ترتيب الطيحة: 50 · 25 · 10 · 0 */
const IND=()=>N.MODE.md==="ind",IPB=[50,25,10,0];
const SPA={2:[45,null,225,null],3:[90,210,330,null],4:[45,135,225,315]};
const spOf=K=>(SPA[K]||SPA[4]).map((d,i)=>d==null?SP[i]:[+(4.6*Math.cos(d*RAD)).toFixed(3),+(4.6*Math.sin(d*RAD)).toFixed(3)]);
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
const RP={ld:0.25,ad:0.05,roll:1.6,fb:0.4,fg:0.9,eb:CFG.eb,eg:0.05};
const GB=0x00020003,GN=0x00020002,GG=0x00010002;
function rapEngine(RAP,B,O,Ar){const w=new RAP.World({x:0,y:-9.81,z:0});w.timestep=1/120;let T=0;const fl=[],cl=[];
 const g=w.createRigidBody(RAP.RigidBodyDesc.fixed().setTranslation(0,-TH/2,0));
 w.createCollider(RAP.ColliderDesc.cylinder(TH/2,R).setFriction(RP.fg).setRestitution(RP.eg).setCollisionGroups(GG),g);
 const bd=B.map((b,i)=>{if(b[2])return null;
  const rb=w.createRigidBody(RAP.RigidBodyDesc.dynamic().setTranslation(b[0],BR,b[1]).setLinearDamping(RP.ld).setAngularDamping(RP.ad).setCcdEnabled(true));
  cl[i]=w.createCollider(RAP.ColliderDesc.ball(BR).setDensity(1).setFriction(RP.fb).setRestitution(RP.eb).setCollisionGroups(GB),rb);
  const o=O[i];if(o){const v=spd(o.p),[dx,dz]=dirOf(o.a),vx=dx*v,vz=dz*v;rb.setLinvel({x:vx,y:0,z:vz},true);rb.setAngvel({x:vz/BR,y:0,z:-vx/BR},true)}
  return rb});
 return{dt:1/120,pos:i=>{const t=bd[i].translation();return[t.x,t.y,t.z]},vel:i=>{const v=bd[i].linvel();return[v.x,v.y,v.z]},
  step:()=>{T+=1000/120;
   /* the floor under each ball: gone past the (shrinking) edge or over an open hole, and once a ball has dropped it never stands again */
   bd.forEach((rb,i)=>{if(!rb)return;const t=rb.translation();if(!fl[i]){const f=gap(Ar,t.x,t.z,T);if(f){if(cl[i].collisionGroups()!==GN)cl[i].setCollisionGroups(GN);if(t.y<BR-0.03)fl[i]=f}else if(cl[i].collisionGroups()!==GB)cl[i].setCollisionGroups(GB)}
    else if(t.y>-TH-0.3){const k=keepOut(fl[i],t.x,t.z);if(k)rb.setTranslation({x:k[0],y:t.y,z:k[1]},true)}});
   for(const rb of bd){if(!rb)continue;const t=rb.translation();if(t.y>BR+0.012||gap(Ar,t.x,t.z,T))continue;const v=rb.linvel(),s=Math.hypot(v.x,v.z);if(s<1e-6)continue;const k=Math.max(0,s-RP.roll/120)/s;const vx=v.x*k,vz=v.z*k;rb.setLinvel({x:vx,y:v.y,z:vz},true);rb.setAngvel({x:vz/BR,y:rb.angvel().y,z:-vx/BR},true)}
   w.step()},t:()=>T,remove:i=>{w.removeRigidBody(bd[i]);bd[i]=null},setv:(i,x,z)=>{const v=bd[i].linvel();bd[i].setLinvel({x,y:v.y,z},true);bd[i].setAngvel({x:z/BR,y:0,z:-x/BR},true)},setp:(i,x,z)=>bd[i].setTranslation({x,y:bd[i].translation().y,z},true),halt:i=>{bd[i].setLinvel({x:0,y:0,z:0},true);bd[i].setAngvel({x:0,y:0,z:0},true)},free:()=>w.free()}}
/* built-in engine (used only if Rapier cannot load): spheres, gravity, rolling resistance, impulses, the same floor rules */
const BP={roll:1.6,drag:0.25,eb:CFG.eb};
function basicEngine(B,O,Ar){const dt=1/240;let T=0;const bs=B.map(b=>b[2]?null:{x:b[0],y:BR,z:b[1],vx:0,vy:0,vz:0,fl:null});
 O.forEach((o,i)=>{if(!o||!bs[i])return;const v=spd(o.p),[dx,dz]=dirOf(o.a);bs[i].vx=dx*v;bs[i].vz=dz*v});
 function step(){T+=dt*1000;
  for(const b of bs){if(!b)continue;const f=b.fl?b.fl:gap(Ar,b.x,b.z,T);if(f&&!b.fl&&b.y<BR-0.03)b.fl=f;
   if(!f&&b.y<=BR+0.003){const s=Math.hypot(b.vx,b.vz);if(s>0){const dc=(BP.roll+BP.drag*s)*dt;if(s<=dc){b.vx=0;b.vz=0}else{const k=(s-dc)/s;b.vx*=k;b.vz*=k}}if(b.vy<0)b.vy=0}
   else b.vy-=9.81*dt;
   b.x+=b.vx*dt;b.y+=b.vy*dt;b.z+=b.vz*dt;
   if(b.fl&&b.y>-TH-0.3){const k=keepOut(b.fl,b.x,b.z);if(k){b.x=k[0];b.z=k[1]}}}
  for(let i=0;i<4;i++)for(let j=i+1;j<4;j++){const a=bs[i],c=bs[j];if(!a||!c)continue;
   const dx=a.x-c.x,dy=a.y-c.y,dz=a.z-c.z,d=Math.hypot(dx,dy,dz);if(d>=2*BR||d<1e-9)continue;
   const nx=dx/d,ny=dy/d,nz=dz/d,pen=(2*BR-d)/2;a.x+=nx*pen;a.y+=ny*pen;a.z+=nz*pen;c.x-=nx*pen;c.y-=ny*pen;c.z-=nz*pen;
   const vr=(a.vx-c.vx)*nx+(a.vy-c.vy)*ny+(a.vz-c.vz)*nz;if(vr<0){const J=-(1+BP.eb)*vr/2;a.vx+=J*nx;a.vy+=J*ny;a.vz+=J*nz;c.vx-=J*nx;c.vy-=J*ny;c.vz-=J*nz}}
  for(const b of bs){if(!b||b.fl)continue;if(!gap(Ar,b.x,b.z,T)&&b.y<BR&&b.y>BR-0.03){b.y=BR;if(b.vy<0)b.vy=0}}}
 return{dt,t:()=>T,pos:i=>[bs[i].x,bs[i].y,bs[i].z],vel:i=>[bs[i].vx,bs[i].vy,bs[i].vz],step,remove:i=>{bs[i]=null},setv:(i,x,z)=>{bs[i].vx=x;bs[i].vz=z},setp:(i,x,z)=>{bs[i].x=x;bs[i].z=z},halt:i=>{const b=bs[i];b.vx=b.vy=b.vz=0},free(){}}}
/* runs either engine to rest, records the path at 30 fps, collisions and falls */
function drive(E,B,Ar){const BPS=(Ar&&Ar.bp)||[],PDS=(Ar&&Ar.pd)||[],bh=[0,0,0,0],onP=new Set();const dt=E.dt,per=Math.round(1/(FPS*dt));const S=B.map(b=>({on:!b[2],out:0,gone:!!b[2],fz:null}));
 const live=i=>S[i].on&&!S[i].gone;const fr=[],ev=[],touch=new Set();
 const snap=()=>fr.push([0,1,2,3].map(i=>!S[i].on?[0,0,0]:S[i].gone?S[i].fz:E.pos(i)));
 snap();let pv=[0,1,2,3].map(i=>live(i)?E.vel(i):[0,0,0]),still=0,step=0;const MAX=Math.round(16/dt);
 for(step=1;step<=MAX;step++){E.step();const ms=Math.round(step*dt*1000);
  /* المصدّات ترد الكرة بقوة، وبلاط التسريع يدفعها باتجاه حركتها (نفس القانون للمحركين) */
  if(BPS.length||PDS.length)for(let i=0;i<4;i++){if(!live(i)||S[i].out)continue;const p=E.pos(i);if(p[1]<BR-0.1)continue;let v=null;
   BPS.forEach((b,j)=>{const dx=p[0]-b.x,dz=p[2]-b.z,d=Math.hypot(dx,dz)||1e-6,m=BR+b.r;if(d>m)return;const nx=dx/d,nz=dz/d;v=v||E.vel(i);const vn=v[0]*nx+v[2]*nz;E.setp(i,b.x+nx*(m+.005),b.z+nz*(m+.005));if(vn>=0)return;
    const out=Math.min(9,Math.max(-vn*1.1,CFG.bk*Math.pow(.78,bh[i]++)));v=[v[0]-vn*nx+out*nx,v[1],v[2]-vn*nz+out*nz];E.setv(i,v[0],v[2]);ev.push({t:ms,k:"b",i,j,s:+out.toFixed(2),x:+(b.x+nx*b.r).toFixed(2),z:+(b.z+nz*b.r).toFixed(2)})});
   PDS.forEach((b,j)=>{const k=i*8+j;if(Math.hypot(p[0]-b.x,p[2]-b.z)>b.r){onP.delete(k);return}if(onP.has(k))return;v=v||E.vel(i);const s=Math.hypot(v[0],v[2]);if(s<.35)return;onP.add(k);const q=Math.min(10,s+CFG.pk)/s;v=[v[0]*q,v[1],v[2]*q];E.setv(i,v[0],v[2]);ev.push({t:ms,k:"p",i,j,x:b.x,z:b.z})})}
  for(let i=0;i<4;i++)for(let j=i+1;j<4;j++){if(!live(i)||!live(j))continue;const p=E.pos(i),q=E.pos(j),d=Math.hypot(p[0]-q[0],p[1]-q[1],p[2]-q[2]),k=i*4+j;
   if(d<=2*BR+0.02){if(!touch.has(k)){touch.add(k);const rv=Math.hypot(pv[i][0]-pv[j][0],pv[i][1]-pv[j][1],pv[i][2]-pv[j][2]);if(rv>0.3)ev.push({t:ms,k:"h",i,j,s:+rv.toFixed(2),x:+((p[0]+q[0])/2).toFixed(2),z:+((p[2]+q[2])/2).toFixed(2)})}}
   else if(d>2*BR+0.06)touch.delete(k)}
  let moving=false;
  for(let i=0;i<4;i++){if(!live(i))continue;const p=E.pos(i);
   if(!S[i].out&&p[1]<-BR*1.2){S[i].out=1;ev.push({t:ms,k:"f",i,x:+p[0].toFixed(2),z:+p[2].toFixed(2)})}
   if(S[i].out){if(p[1]<-7){S[i].gone=1;S[i].fz=p;E.remove(i)}else moving=true;continue}
   const v=E.vel(i),s=Math.hypot(v[0],v[1],v[2]);if(s>0.045||p[1]<BR-0.02)moving=true;else if(s>0)E.halt(i)}
  pv=[0,1,2,3].map(i=>live(i)?E.vel(i):[0,0,0]);
  if(step%per===0)snap();
  if(!moving&&E.t()>=CFG.sh0+CFG.shd+250){if(++still>=10)break}else still=0}
 if(step%per!==0)snap();
 const end=B.map((b,i)=>{if(b[2])return[b[0],b[1],1];if(S[i].out)return[b[0],b[1],1];const p=E.pos(i);return[Math.round(p[0]*Q)/Q,Math.round(p[2]*Q)/Q,0]});
 const mask=B.map(b=>b[2]?0:1);
 return{nf:fr.length,fr:enc(fr,mask),m:mask,ev,end}}
function simulate(B,O,RAP,Ar){Ar=Ar||{rc:R,rn:R,hs:[],k:1};if(RAP){const E=rapEngine(RAP,B,O,Ar);try{return{...drive(E,B,Ar),eng:"rapier"}}finally{E.free()}}return{...drive(basicEngine(B,O,Ar),B,Ar),eng:"basic"}}

/* ------------------------------------------------ game state (host = the server) */
const alive=(G,t)=>[0,1,2,3].filter(i=>!G.b[i].out&&(t==null||tOf(i,G)===t));
function fresh(G,now){G.gid=N.rid(6);G.k=1;G.ph="intro";G.t0=now+3500;G.b=(G.sp||SP).map(([x,z],i)=>({x,z,out:G.pl[i]&&!G.pl[i].gh?0:1,ok:0}));G.fo=[];G.ord=[null,null,null,null];G.mv=null;G.res=null;G.hz=0;G.hzE=0;G.kq=[];G.applied=0;G.ctok="";G.eng="";G.hs=[];G.hT={};prepTurn(G)}
/* before each turn: how far the floor shrinks with this move, and the holes (2 at the start, 3–4 in the middle, 1–2 at the end) */
function prepTurn(G){const k=G.k;G.rc=+rOf(stIdx(G,k-1)).toFixed(3);G.rn=+rOf(stIdx(G,k)).toFixed(3);
 let hs=(G.hs||[]).filter(h=>Math.hypot(h.x,h.z)+h.r<=G.rn-0.15);if(!G.ho){G.hs=[];addFx(G);return}
 const ph=k<=2?"a":k<=4?"m":"e";G.hT=G.hT||{};if(!G.hT[ph])G.hT[ph]=ph==="a"?2:ph==="m"?3+(Math.random()<.5?1:0):1+(Math.random()<.5?1:0);const tgt=G.hT[ph];
 while(hs.length>tgt)hs.splice(Math.floor(Math.random()*hs.length),1);
 const bs=G.b.filter(b=>!b.out);let tries=0;
 while(hs.length<tgt&&tries<600){tries++;const r=CFG.hr[0]+Math.random()*(CFG.hr[1]-CFG.hr[0]),lim=G.rn-r-0.45;if(lim<0.4)break;
  const a=Math.random()*Math.PI*2,d=Math.sqrt(Math.random())*lim,x=Math.cos(a)*d,z=Math.sin(a)*d;
  if(bs.some(b=>Math.hypot(b.x-x,b.z-z)<r+BR+0.6))continue;if(SP.some(([sx,sz])=>k===1&&Math.hypot(sx-x,sz-z)<r+BR+0.6))continue;
  if(hs.some(h=>Math.hypot(h.x-x,h.z-z)<h.r+r+1.0))continue;if(hs.reduce((s,h)=>s+h.r*h.r,0)+r*r>CFG.hArea*G.rn*G.rn)continue;
  hs.push({x:+x.toFixed(2),z:+z.toFixed(2),r:+r.toFixed(2),k0:k})}
 G.hs=hs;addFx(G)}
/* المصدّات وبلاط التسريع: أماكن جديدة كل دور، بعيدة عن الكرات والفتحات، وداخل الأرض اللي بتبقى */
function addFx(G){G.bp=[];G.pd=[];if(G.fx===0)return;const bs=G.b.filter(b=>!b.out),all=[...(G.hs||[])];const sm=G.rn<R*.72;
 const put=(L,cnt,r)=>{for(let q=0,t=0;q<cnt&&t<400;t++){const lim=G.rn-r-0.7;if(lim<.6)return;const a=Math.random()*Math.PI*2,d=Math.sqrt(Math.random())*lim,x=Math.cos(a)*d,z=Math.sin(a)*d;
  if(bs.some(b=>Math.hypot(b.x-x,b.z-z)<r+BR+.7)||all.some(h=>Math.hypot(h.x-x,h.z-z)<h.r+r+1.05))continue;const o={x:+x.toFixed(2),z:+z.toFixed(2),r};L.push(o);all.push(o);q++}};
 put(G.bp,sm?CFG.bn-1:CFG.bn,CFG.br);put(G.pd,sm?1:CFG.pn,CFG.pr)}
const arOf=G=>({bp:(G.bp||[]).map(h=>({...h})),pd:(G.pd||[]).map(h=>({...h})),rc:G.rc,rn:G.rn,hs:(G.hs||[]).map(h=>({...h})),k:G.k});
function hold(G,now){if(!G.hz)G.hz=now}
function resume(G,now,ctx){if(!G.hz)return;const d=now-G.hz;G.hz=0;G.hzE=0;if(G.ph==="intro")G.t0+=d;else if(G.ph==="move"&&G.mv)G.mv.at+=d;else if(G.ph==="aim"){if(G.adl)G.adl+=d;maybeRun(G,ctx)}}
function maybeRun(G,ctx){if(G.ph!=="aim"||G.hz)return false;const al=alive(G);if(al.length&&al.every(i=>G.ord[i])){startCalc(G,ctx);return true}return false}
/* خلص الوقت (أو الهوست كشف): اللي ما ثبّت تنطلق كرته على آخر تصويب له */
function useDrafts(G,ctx){alive(G).forEach(i=>{const D=G.dr&&G.dr[i];if(!G.ord[i]&&D&&D.k===G.k)G.ord[i]={a:D.a,p:D.p,at:ctx.now()}})}
function startCalc(G,ctx){G.ph="calc";G.calcAt=ctx.now();const tok=G.ctok=N.rid(6);const O=G.ord.map((o,i)=>o&&!G.b[i].out?{a:o.a,p:o.p}:null);const B=G.b.map(b=>[b.x,b.z,b.out?1:0]);const Ar=arOf(G);
 const done=r=>{if(G.ctok!==tok||G.ph!=="calc")return;const now=ctx.now();
  G.mv={k:G.k,at:now+1600,nf:r.nf,dur:Math.round((r.nf-1)*1000/FPS),fr:r.fr,m:r.m,ev:r.ev,ord:O,end:r.end,eng:r.eng,ar:Ar};G.eng=r.eng;G.ph="move";
  ctx.log(`تحدي الكرات · الدور ${n(G.k)}: اكتملت الأوامر وانطلقت الكرات`,"sys");ctx.save()};
 const basic=()=>{try{done(simulate(B,O,null,Ar))}catch(e){console.error(e)}};
 if(BALL.engine==="basic")return basic();
 let fin=false;const to=setTimeout(()=>{if(!fin){fin=true;basic()}},7000);
 rapier().then(RAP=>{if(fin)return;fin=true;clearTimeout(to);let r;try{r=simulate(B,O,RAP,Ar)}catch(e){console.warn("rapier",e);return basic()}done(r)},()=>{if(fin)return;fin=true;clearTimeout(to);basic()})}
function finishMove(G,ctx){const M=G.mv;if(!M)return;const falls=[];
 M.end.forEach((e,i)=>{const b=G.b[i];if(b.out)return;b.x=e[0];b.z=e[1];if(e[2]){b.out=1;b.ok=G.k;falls.push(i)}});
 (G.kq||[]).forEach(i=>{if(!G.b[i].out){G.b[i].out=1;G.b[i].ok=G.k}});G.kq=[];
 falls.forEach(i=>{G.fo=G.fo||[];G.fo.push({i,k:G.k});ctx.log(`💥 كرة ${G.pl[i].nm} (${teamName(tOf(i,G))}) طاحت`,"sys")});
 G.mv=null;if(checkWin(G,ctx))return;G.k++;prepTurn(G);G.ord=[null,null,null,null];G.rdy=0;G.ph="aim"}
function endInd(G,ctx,why){const al=alive(G);G.ph="end";G.mv=null;G.hz=0;const ri=G.ri|0,RN=G.RN||1;
 /* الترتيب: الباقية أول، وبعدها اللي طاحت آخر… واللي يطيحون بنفس الدور ياخذون نفس المركز */
 const groups=[];if(al.length)groups.push(al);const fo=(G.fo||[]).slice();const ks=[...new Set(fo.map(f=>f.k))].sort((a,b)=>b-a);ks.forEach(k=>groups.push(fo.filter(f=>f.k===k).map(f=>f.i)));
 const rk=[];let pos=0;groups.forEach(g=>{g.forEach(i=>{if(G.pl[i]&&!G.pl[i].gh)rk.push([G.pl[i].t,IPB[pos]||0,pos+1])});pos+=g.length});
 const w=groups[0]&&groups[0].length===1?G.pl[groups[0][0]].t:-1;G.rw=G.rw||[];G.rw[ri]=w;
 G.res={w,at:ctx.now(),why,left:[0,1,2,3].map(t=>alive(G,t).length),ri,RN,more:ri<RN-1,rw:G.rw.slice(),rk};
 if(!G.applied){G.applied=1;rk.forEach(([t,p])=>{if(p)ctx.add(t,p,`تحدي الكرات · الجولة ${n(ri+1)}`,`ball:${G.mk||G.gid}:${ri}:${t}`)})}
 ctx.log(w<0?"تحدي الكرات: تعادل على المركز الأول":`تحدي الكرات: فاز ${teamName(w)}`,"sys")}
function checkWin(G,ctx){const al=alive(G);if(al.length>1)return false;
 if(G.ind){endInd(G,ctx,al.length?`آخر كرة باقية: ${G.pl[al[0]].nm}`:"");return true}
 endMatch(G,ctx,al.length?tOf(al[0],G):-1,al.length?`آخر كرة باقية: ${G.pl[al[0]].nm}`:"");return true}
function endMatch(G,ctx,w,why){G.ph="end";G.mv=null;G.hz=0;const ri=G.ri|0,RN=G.RN||1;G.rw=G.rw||[];G.rw[ri]=w;G.res={w,at:ctx.now(),why,left:[alive(G,0).length,alive(G,1).length],ri,RN,more:ri<RN-1,rw:G.rw.slice()};
 if(w>=0&&!G.applied){G.applied=1;ctx.add(w,WIN,`تحدي الكرات · الجولة ${n(ri+1)}`+(why?` (${why})`:""),`ball:${G.mk||G.gid}:${ri}`)}
 ctx.log(w<0?"تحدي الكرات: تعادل":`تحدي الكرات: فاز ${teamName(w)}`,"sys")}
const BALL={engine:"auto"};

N.reg({
 id:"ball",title:"تحدي الكرات",skin:"gx-ball",
 how:`كل لاعب له كرة على <b>ساحة واسعة</b> مثل ساحة الليزر. كل دور عندك <b>15 ثانية</b>: صوّب بخط بلونك، وحدد <b>قوة الدفع</b>، واضغط <b>«تثبيت»</b>، وكله بالسر. أول ما يثبّت الكل (أو يخلص الوقت) تنطلق الكرات كلها <b>بنفس اللحظة</b> وتتصادم بفيزياء حقيقية. <b>المصدّات</b> ترد الكرة بقوة، و<b>بلاط التسريع ⚡</b> يزيد سرعتها. اللي تطيح كرته برا الساحة أو في فتحة يخرج، و<b>الساحة تتقلص كل دور</b> لين تبقى <b>كرة وحدة</b>، وصاحبها يكسب ${n(WIN)} نقطة لفريقه.`,
 defaults:()=>({rn:2,sh:1,ho:1,fx:1}),
 setupHTML(o){const seg=(k,vals,lab,fmt,def)=>`<div class="nx-opts"><b>${lab}</b><div class="seg2">${vals.map(v=>`<button type="button" data-nx="opt" data-k="${k}" data-v="${v}" aria-pressed="${String(o[k]==null?def:o[k])===String(v)}">${fmt(v)}</button>`).join("")}</div></div>`;
  return seg("rn",[2,3],"عدد الجولات",v=>v===2?"جولتين (100)":"3 جولات (150)",2)+seg("sh",[1,2,0],"تقلص الساحة",v=>v===1?"كل دور":v===2?"كل دورين":"بدون تقلص",1)+seg("ho",[1,0],"فتحات الأرض",v=>v?"مع فتحات":"بدون فتحات",1)+seg("fx",[1,0],"المصدّات والتسريع",v=>v?"شغالة":"بدون",1)},
 strict:true,preload:()=>load3d().catch(()=>{}),
 check(ctx){if(IND())return N.SD().filter(t=>ctx.team(t).some(p=>p.on)).length>=2?"":"تحدي الكرات يحتاج لاعبين اثنين متصلين على الأقل";const c=[0,1].map(t=>Math.min(2,ctx.team(t).filter(p=>p.on).length));if(!c[0]||!c[1])return"تحدي الكرات يحتاج لاعب متصل على الأقل في كل فريق";
  if(c[0]!==c[1])return`العدد غير متكافئ: ${teamName(0)} ${n(c[0])} ضد ${teamName(1)} ${n(c[1])}. تحدي الكرات يحتاج نفس العدد (1 ضد 1 أو 2 ضد 2)`;return""},
 init(ctx,o){if(IND()){const S=N.SD().filter(t=>ctx.team(t).some(p=>p.on)),K=S.length,slots=K===2?[0,2]:K===3?[0,1,2]:[0,1,2,3];
   const pl=[0,1,2,3].map(()=>({pid:"",nm:"",t:9,gh:1}));S.forEach((t,j)=>{const p=ctx.team(t).find(p=>p.on);pl[slots[j]]={pid:p.pid,nm:p.name,t}});
   const G={ind:1,sp:spOf(K),pl,RN:+(o&&o.rn)===3?3:2,ri:0,rw:[],mk:N.rid(6),sh:o&&[0,1,2].includes(+o.sh)?+o.sh:1,ho:o&&+o.ho===0?0:1,fx:o&&+o.fx===0?0:1};fresh(G,ctx.now());if(BALL.engine!=="basic")rapier().catch(()=>{});return G}
  const pl=[];const k=Math.min(2,...[0,1].map(t=>ctx.team(t).filter(p=>p.on).length));[0,1].forEach(t=>ctx.team(t).filter(p=>p.on).slice(0,k).forEach(p=>pl.push({pid:p.pid,nm:p.name,t})));
  /* 1 ضد 1: كرة لكل فريق في مكانها المعتاد، والمكانين الباقيين فاضيين */
  if(k===1&&pl.length===2)pl.splice(1,0,{pid:"",nm:"",t:0,gh:1}),pl.push({pid:"",nm:"",t:1,gh:1});
  const G={pl,RN:+(o&&o.rn)===3?3:2,ri:0,rw:[],mk:N.rid(6),sh:o&&[0,1,2].includes(+o.sh)?+o.sh:1,ho:o&&+o.ho===0?0:1,fx:o&&+o.fx===0?0:1};fresh(G,ctx.now());if(BALL.engine!=="basic")rapier().catch(()=>{});return G},

 view(G,who,ctx){const host=who.role==="host";const me=who.role==="player"?G.pl.findIndex(p=>p.pid===who.pid):-1;
  const v={gid:G.gid,ph:G.ph,k:G.k,hz:G.hz||0,t0:G.t0,me,adl:G.ph==="aim"?G.adl||0:0,role:host?"host":who.role==="spec"?(who.side==="n"?"pub":"spec"):"player",side:who.side,
   pl:G.pl.map((p,i)=>({nm:p.nm,t:p.t,on:p.gh?false:ctx.online(p.pid),ok:!!G.ord[i],out:G.b[i].out?1:0,gh:p.gh?1:0})),b:G.b.map(b=>[b.x,b.z,b.out?1:0]),
   phase:`الجولة ${n((G.ri|0)+1)} من ${n(G.RN||1)} · `+(G.ph==="end"?"انتهت الجولة":`الدور ${n(G.k)}`),ind:G.ind?1:0,ri:G.ri|0,RN:G.RN||1,ar:G.ph==="move"&&G.mv&&G.mv.ar?G.mv.ar:arOf(G)};
  if(me>=0&&G.ord[me]&&(G.ph==="aim"||G.ph==="calc"))v.mine={a:G.ord[me].a,p:G.ord[me].p};
  if(G.ph==="move"&&G.mv){const{end,...mv}=G.mv;v.mv=mv}
  if(G.ph==="end")v.res=G.res;
  if(host){
   v.status=G.pl.map((p,i)=>({pid:p.pid,sd:p.t,r:G.ind?"":p.t?"🔴":"🔵",x:G.b[i].out?"خرج 💥":G.ord[i]?"ثبّت ✓":G.ph==="aim"?"يختار…":"",ok:!!G.ord[i],now:G.ph==="aim"&&!G.ord[i]&&!G.b[i].out})).filter((x,i)=>!G.pl[i].gh);
   const hb=G.hz?{c:"hold",t:"▶ كمّل"}:{c:"hold",t:"⏸ إيقاف مؤقت"};
   const pend=G.ph==="aim"?alive(G).filter(i=>!G.ord[i]):[];
   if(G.ph==="intro")v.ctl=[hb];
   else if(G.ph==="aim"){v.ctl=[{c:"run",t:"⏭ أطلق الكرات الحين",ghost:true},hb];v.ctl.push({c:"stop",t:"⏹ أنهِ المباراة",ghost:true})}
   else if(G.ph==="move")v.ctl=[hb];
   else if(G.ph==="end")v.ctl=(G.ri|0)<(G.RN||1)-1?[{c:"again",t:`▶ ابدأ الجولة ${n((G.ri|0)+2)} من ${n(G.RN)}`}]:[];
   else v.ctl=[];
   v.secret=`<p>الأوامر سرية حتى عنك، وتنكشف للكل لحظة انطلاق الكرات.</p>${G.eng?`<p class="muted">محرك الفيزياء: ${G.eng==="rapier"?"Rapier":"المحرك الداخلي"}</p>`:""}`}
  return v},

 act(G,who,a,d,ctx){
  if(who.role!=="player")return"المتفرج يشاهد بس";
  const i=G.pl.findIndex(p=>p.pid===who.pid);if(i<0)return"ما عندك كرة في هذي المباراة";
  if(a!=="go"&&a!=="dr")return false;
  if(who.side!==G.pl[i].t)return"انتقلت لفريق ثاني، فما تقدر تحرك هذي الكرة";
  if(G.b[i].out)return a==="dr"?"":"كرتك طاحت، تابع فريقك";
  if(a==="dr"){const an=Math.round(+(d&&d.a)),p=Math.round(+(d&&d.p));if(G.ph==="aim"&&!G.ord[i]&&d&&+d.k===G.k&&an>=0&&an<3600&&p>=5&&p<=100)(G.dr=G.dr||{})[i]={k:G.k,a:an,p};return""}
  if(G.ph!=="aim")return G.ph==="intro"?"لحظة… الدور ما بدأ":"انتظر الدور الجاي";
  if(G.hz)return"اللعب متوقف مؤقتًا ⏸";
  if(!d||+d.k!==G.k)return"هذا الدور خلص";
  if(G.ord[i])return"أكّدت أمرك قبل، وما يتغير";
  const an=Math.round(+d.a),p=Math.round(+d.p);if(!(an>=0&&an<3600)||!(p>=5&&p<=100))return"أمر غير صالح";
  G.ord[i]={a:an,p,at:ctx.now()};maybeRun(G,ctx);return true},

 ctl(G,c,d,ctx){const now=ctx.now();
  if(c==="hold"&&["intro","aim","move"].includes(G.ph)){if(G.hz)resume(G,now,ctx);else hold(G,now);return true}
  if(c==="run"&&G.ph==="aim"){const pend=alive(G).filter(i=>!G.ord[i]);if(G.hz)resume(G,now,ctx);
   useDrafts(G,ctx);startCalc(G,ctx);return true}
  if(c==="stop"&&(G.ph==="aim"||G.ph==="intro")&&G.ind){endInd(G,ctx,"أنهاها الهوست");return true}
   if(c==="stop"&&(G.ph==="aim"||G.ph==="intro")){const a=[alive(G,0).length,alive(G,1).length];endMatch(G,ctx,a[0]===a[1]?-1:a[0]>a[1]?0:1,"أنهاها الهوست");return true}
  if(c==="again"&&G.ph==="end"&&(G.ri|0)<(G.RN||1)-1){G.ri=(G.ri|0)+1;fresh(G,now);return true}
  if(c==="redo"){if(G.ph==="aim"){G.ord=[null,null,null,null];ctx.log("الهوست أعاد اختيار الأوامر لهالدور","sys");return true}return"إعادة الدور متاحة وقت اختيار الأوامر بس"}
  return false},

 tick(G,ctx){const now=ctx.now();
  if(G.ph==="calc"&&now-(G.calcAt||0)>12000){startCalc(G,ctx);return true}
  if(G.hz)return false;
  if(G.ph==="intro"&&now>=G.t0){G.ph="aim";G.adl=0;return true}
   /* ما تعلق اللعبة: 15 ثانية لكل دور، وبعدها تنطلق كل الكرات على آخر تصويب */
   if(G.ph==="aim"){if(!G.adl){G.adl=now+AIM_MS;return true}if(now>=G.adl+400){G.adl=0;useDrafts(G,ctx);startCalc(G,ctx);return true}}else if(G.adl)G.adl=0;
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
function shell(v){return`<div class="ob"><div class="ob-hd"><h3>تحدي الكرات</h3><span class="ob-k"></span><span class="ob-tm" hidden></span></div>
 <div class="ob-main"><div class="ob-side ob-s0"></div><div class="ob-view"><canvas aria-label="الساحة والكرات"></canvas><div class="ob-lbls"></div><div class="ob-msg"></div><div class="ob-warn" aria-live="polite"></div><div class="ob-call"></div><div class="ob-ld">جاري تجهيز الساحة…</div></div><div class="ob-side ob-s1"></div></div>
 <div class="ob-ctl"></div></div>`}
/* --- 3D scene (Three.js + the arena module), loaded only when this game opens --- */
const VQ=()=>"?v="+(window.TFM_BUILD||"1");
async function load3d(){if(!window.THREE)await loadScript(THREE_URL).catch(()=>loadScript(THREE_CDN));await loadScript("js/lzr3d.js"+VQ());await loadScript("js/ball3d.js"+VQ());if(!window.THREE||!window.BallArena)throw new Error("libs")}
async function boot(el,st){const cv=el.querySelector(".ob-view canvas");
 try{await load3d();
  const A=await BallArena.create(THREE,cv,{fx:0.93,fy:0.93,layout:SP});if(el._ob!==st||!cv.isConnected){A.dispose();return}
  st.A=A;st.colK="";st.arrows=[0,1,2,3].map(i=>mkArrow(A,tOf(i)));st.ro=new ResizeObserver(()=>{A.resize();st.dirty=true});st.ro.observe(cv);
  const ld=el.querySelector(".ob-ld");if(ld)ld.remove();if(st.v)recolor(st,st.v);st.dirty=true}
 catch(e){console.warn("ball 3d",e);st.flat=true;const ld=el.querySelector(".ob-ld");if(ld)ld.remove();st.dirty=true}}
/* نفس تصويب الليزر: خط رفيع بلون اللاعب لين نهاية الساحة، وعليه سهم يبيّن قوة الدفع */
function mkArrow(A,t){const T=A.THREE,g=new T.Group();
 const o={color:TC[t]||"#ffffff",transparent:true,depthWrite:false,toneMapped:false,fog:false,side:T.DoubleSide};
 const m=new T.MeshBasicMaterial({...o,opacity:.95}),gl=new T.MeshBasicMaterial({...o,opacity:.22}),lm=new T.MeshBasicMaterial({...o,opacity:.8});
 const pl=(w,mt,y)=>{const e=new T.Mesh(new T.PlaneGeometry(1,w),mt);e.rotation.x=-Math.PI/2;e.position.y=y;g.add(e);return e};
 const ln=pl(.07,lm,.06),lg=pl(.26,gl,.05),sh=pl(.2,m,.08);
 const s=new T.Shape();s.moveTo(0,.32);s.lineTo(.55,0);s.lineTo(0,-.32);s.closePath();const hd=new T.Mesh(new T.ShapeGeometry(s),m);hd.rotation.x=-Math.PI/2;hd.position.y=.08;g.add(hd);
 g.visible=false;g.renderOrder=5;A.scene.add(g);g.userData={ln,lg,sh,hd,ms:[m,gl,lm]};return g}
function setArrow(st,i,pos,a,p,op,rr){const g=st.arrows&&st.arrows[i];if(!g)return;if(!pos||op<=0){g.visible=false;return}
 const u=g.userData,[dx,dz]=dirOf(a*10),bb=pos[0]*dx+pos[2]*dz,c=pos[0]*pos[0]+pos[2]*pos[2]-rr*rr,E=Math.max(.6,-bb+Math.sqrt(Math.max(0,bb*bb-c)));
 const s0=BR+.1,L=.5+3.4*(p/100),fl=Math.max(.05,E-s0);g.visible=true;g.position.set(pos[0],0,pos[2]);g.rotation.y=a*RAD;
 [u.ln,u.lg].forEach(e=>{e.scale.x=fl;e.position.x=s0+fl/2});u.sh.scale.x=L;u.sh.position.x=s0+L/2;u.hd.position.x=s0+L;u.ms[0].opacity=.95*op;u.ms[1].opacity=.22*op;u.ms[2].opacity=.8*op}

/* نداءات الحماس: تطلع فوق الساحة مع الضربات */
function call(el,x,c){const b=el.querySelector(".ob-call");if(!b)return;b.innerHTML=x;b.style.setProperty("--tc",c||"#ffd23f");b.classList.remove("on");void b.offsetWidth;b.classList.add("on")}
/* مين طيّح الكرة: آخر كرة لمستها قبل الطيحة */
function killer(M,e){let w=-1;M.ev.forEach(q=>{if(q.k==="h"&&q.t<=e.t&&q.t>e.t-4500&&(q.i===e.i||q.j===e.i))w=q.i===e.i?q.j:q.i});return w}
/* --- live positions: from the host's path while moving, otherwise from the state --- */
function decoded(st,M){const k=M.k+"|"+M.at+"|"+M.nf;if(st.dk!==k){st.dk=k;try{st.dd=dec(M.fr,M.m,M.nf)}catch(e){st.dd=null}}return st.dd}
function positions(st,v,now){
 if(v.ph==="move"&&v.mv){const M=v.mv,D=decoded(st,M);if(D){const t=now-M.at,f=Math.max(0,t)*FPS/1000,i0=Math.min(M.nf-1,Math.floor(f)),i1=Math.min(M.nf-1,i0+1),u=Math.min(1,f-i0);
  return[0,1,2,3].map(i=>{if(!M.m[i])return null;const o0=i0*12+i*3,o1=i1*12+i*3;const p=[0,1,2].map(c=>D[o0+c]+(D[o1+c]-D[o0+c])*u);
   const fe=M.ev.find(e=>e.k==="f"&&e.i===i);if(p[1]<-6||(fe&&t>fe.t+1800))return null;return p})}}
 return v.b.map(b=>b[2]?null:[b[0],BR,b[1]])}

/* --- the floor as every screen should draw it right now (same rule the host's physics used) --- */
function arenaView(v,now){const A=v.ar;if(!A)return{r:R,red:null,holes:[],pulse:.45,wp:.8};const q=(Math.sin(now/170)+1)/2,qs=Math.round(q*8)/8;let r=A.rc,red=null,holes;
 if(v.ph==="move"&&v.mv){const t=now-v.mv.at;r=t<0?A.rc:curR(A,t);if(A.rn<A.rc-0.01&&r>A.rn+0.02)red=[A.rn,r];holes=(A.hs||[]).map(h=>({...h,open:h.k0<A.k||t>=CFG.hOpen}))}
 else if(v.ph==="end"){r=A.rn;holes=(A.hs||[]).filter(h=>h.k0<=A.k).map(h=>({...h,open:true}))}
 else{if(A.rn<A.rc-0.01)red=[A.rn,A.rc];holes=(A.hs||[]).map(h=>({...h,open:h.k0<A.k}))}
 return{r,red,holes,pulse:.22+.4*qs,wp:.4+.55*qs}}
const aliveN=v=>v.pl.filter(p=>!p.out).length;
/* --- per-frame loop --- */
function frame(el){const st=el._ob;if(!st)return;if(!el.isConnected){st.raf=0;gone(st);return}st.raf=requestAnimationFrame(()=>frame(el));
 const v=st.v,api=st.api;if(!v||!api)return;if(el.offsetParent===null)return;const now=v.hz||api.now();
 const P=positions(st,v,now);
 /* intro countdown */
 let msg="";if(v.ph==="intro"){const r=v.t0-now;const lab=r>2400?"3":r>1400?"2":r>400?"1":"يلا!";msg=`<b class="cd">${lab}</b><small>الدور ${n(v.k)}</small>`;if(st.cd!==lab)st.cd=lab}
 else st.cd="";
 if(v.ph==="calc")msg='<b class="sm">⚙️ اكتملت الأوامر… نحسب الحركة</b>';
 if(v.ph==="move"&&v.mv){const t=now-v.mv.at;if(t<0)msg=`<b class="sm">✅ اكتملت الأوامر</b><small>تنكشف الآن… الانطلاق بعد ${n(Math.ceil(-t/1000))}</small>`;else if(t<700)msg='<b>انطلق!</b>';
  /* sounds and flashes follow the host's events, in time */
  const ek=v.mv.k+"|"+v.mv.at;if(st.evK!==ek){st.evK=ek;st.evI=0;while(st.evI<v.mv.ev.length&&v.mv.ev[st.evI].t<t-250)st.evI++;st.launched=t>200}
  if(!st.launched&&t>=0){st.launched=true}
  while(st.evI<v.mv.ev.length&&v.mv.ev[st.evI].t<=t){const e=v.mv.ev[st.evI++];const A=st.A&&st.A.boom?st.A:null,cl=TC[(v.pl[e.i]||{}).t];
   if(e.k==="h"){sfx(api,"clack",e.s);if(e.s>=3.2)shake(el);A&&A.boom(e.x,e.z,"#ffffff",Math.min(1.6,.4+e.s/6));if(e.s>=7)call(el,"💥 ضربة صاروخية!");else if(e.s>=5)call(el,"🔥 ضربة قوية!")}
   else if(e.k==="b"){sfx(api,"bumper");A&&(A.boom(e.x,e.z,"#ffd23f",.9),A.kick(e.j))}
   else if(e.k==="p"){sfx(api,"boost");A&&A.boom(e.x,e.z,"#37f0ff",.8);call(el,`⚡ ${esc(v.pl[e.i].nm)} تسارع!`,"#37f0ff")}
   else if(e.k==="f"){sfx(api,"drop");shake(el);A&&A.boom(e.x,e.z,cl,2);const p=v.pl[e.i],w=killer(v.mv,e),fs=v.mv.ev.filter(q=>q.k==="f"&&q.t<=e.t&&q.t>e.t-1600).length;
    const x=w>=0?`☠️ ${esc(v.pl[w].nm)} طيّح ${esc(p.nm)}!`:`🕳️ ${esc(p.nm)} طاح لحاله!`;call(el,(fs>1?"🔥 دبل! ":"")+x,w>=0?TC[v.pl[w].t]:cl)}}}
 /* a new turn: warn about the floor, and mark the last duel */
 if(v.ph==="aim"){const tk=v.gid+"|"+v.k;if(st.tk!==tk){st.tk=tk;const A=v.ar||{};const w=(A.rn<A.rc-0.01)||(A.hs||[]).some(h=>h.k0===A.k);if(aliveN(v)===2)st.f2=Date.now()+2600}}
 if(st.f2&&Date.now()<st.f2&&!msg)msg='<b class="sm f2">⚔️ المواجهة الأخيرة!</b>';
 {const vw=el.querySelector(".ob-view");if(vw){const f2=aliveN(v)===2&&v.ph!=="end";if(vw.classList.contains("fin2")!==f2)vw.classList.toggle("fin2",f2)}}
 if(st.flash&&Date.now()<st.flash.until&&!msg)msg=`<b class="sm fl" style="--tc:${st.flash.c}">${st.flash.x}</b>`;
 if(v.ph==="end"&&v.res)msg=endMsg(st,v,api);
 if(v.hz&&v.ph!=="end")msg='<b class="sm">⏸ متوقف مؤقتًا</b>';
 const mb=el.querySelector(".ob-msg");if(mb&&mb._h!==msg){mb._h=msg;mb.innerHTML=msg}
 {const tm=el.querySelector(".ob-tm");if(tm){const l=v.ph==="aim"&&v.adl?Math.max(0,Math.ceil((v.adl-now)/1000)):-1,x=l>=0?"⏱️ "+n(l):"";if(tm.textContent!==x){tm.textContent=x;tm.hidden=!x;tm.classList.toggle("low",l>=0&&l<=3)}}}
 if(st.aim&&canAim(st,v)&&!v.hz){const dk=v.k+"|"+st.aim.a+"|"+st.aim.p;if(st.drK!==dk&&Date.now()-(st.drT||0)>250){st.drK=dk;st.drT=Date.now();api.send("dr",{k:v.k,a:Math.round(norm(st.aim.a)*10)%3600,p:st.aim.p})}}
 /* aim preview (only the owner's screen ever draws it) */
 const aiming=canAim(st,v);const cvx=el.querySelector(".ob-view canvas");if(cvx){const ta=aiming?"none":"pan-y";if(cvx.style.touchAction!==ta)cvx.style.touchAction=ta}
 if(st.sent&&!st.sent.re&&Date.now()-st.sent.at>5100){st.sent.re=1;update(el,st,v,api)}
 /* scene */
 const AV=arenaView(v,now);
 if(st.A){const A=st.A;let ch=st.dirty;if(A.setTheme)A.setTheme(1+(v.ri|0)%3);AV.bp=(v.ar&&v.ar.bp)||[];AV.pd=(v.ar&&v.ar.pd)||[];if(A.tick&&A.tick(P,v.ph==="move"))ch=true;if(A.setArena&&A.setArena(AV))ch=true;
  P.forEach((p,i)=>{const b=A.balls[i];if(!p){if(b.visible){b.visible=false;ch=true}return}
   const y=p[1]+(Math.hypot(p[0],p[2])<AV.r*0.97&&p[1]>BR-0.05?A.heightAt(p[0],p[2]):0);
   const lp=st.lp[i];if(lp){const dx=p[0]-lp[0],dz=p[2]-lp[2],d=Math.hypot(dx,dz);if(d>1e-4&&d<2){const q=new A.THREE.Quaternion().setFromAxisAngle(new A.THREE.Vector3(dz/d,0,-dx/d),d/BR);b.quaternion.premultiply(q);ch=true}}
   st.lp[i]=p;if(!b.visible||b.position.x!==p[0]||b.position.y!==y||b.position.z!==p[2]){b.visible=true;b.position.set(p[0],y,p[2]);ch=true}});
  if(A.setMarker){const mp=v.role==="player"&&v.me>=0&&P[v.me]&&P[v.me][1]>BR-0.05&&v.ph!=="end"?P[v.me]:null;if(A.setMarker(mp))ch=true}
  const ak=arrowState(st,v,now,P,aiming);if(ak!==st.ak){st.ak=ak;ch=true}
  if(ch){A.render();labels(el,st,v,P);st.dirty=false}}
 else if(st.flat){flat(el,st,v,P,now,aiming,AV)}}
function shake(el){const vw=el.querySelector(".ob-view");if(!vw)return;vw.classList.remove("shk");void vw.offsetWidth;vw.classList.add("shk");clearTimeout(vw._sk);vw._sk=setTimeout(()=>vw.classList.remove("shk"),420)}
function arrowState(st,v,now,P,aiming){let k="";
 for(let i=0;i<4;i++){let a=0,p=0,op=0;
  if(v.ph==="move"&&v.mv){const t=now-v.mv.at,o=v.mv.ord[i];if(o&&t<350){a=o.a/10;p=o.p;op=t<0?0.85:0.85*(1-t/350)}}
  else if(i===v.me&&v.role==="player"&&P[i]){if(aiming){a=st.aim.a;p=st.aim.p;op=0.95}else if(v.mine&&(v.ph==="aim"||v.ph==="calc")){a=v.mine.a/10;p=v.mine.p;op=0.45}}
  setArrow(st,i,P[i],a,p,op,(v.ar&&v.ar.rc)||R);k+=`${i}:${a.toFixed(1)},${p},${op.toFixed(2)};`}
 return k}
function labels(el,st,v,P){const box=el.querySelector(".ob-lbls");if(!box||!st.A)return;const A=st.A,cv=A.renderer.domElement,w=cv.clientWidth,h=cv.clientHeight;const T=A.THREE,V=new T.Vector3();
 if(box.children.length!==4)box.innerHTML=v.pl.map((p,i)=>`<span style="--tc:${TC[p.t]}"></span>`).join("");
 v.pl.forEach((p,i)=>{const s=box.children[i];const q=P[i];if(!q){s.hidden=true;return}
  V.set(q[0],q[1]+BR+0.18,q[2]).project(A.camera);s.hidden=false;const txt=i===v.me&&v.role==="player"?"أنت":p.nm;if(s.textContent!==txt)s.textContent=txt;
  s.style.left=((V.x+1)/2*w).toFixed(1)+"px";s.style.top=((1-V.y)/2*h).toFixed(1)+"px"})}
function canAim(st,v){if(v.role!=="player"||v.me<0||v.ph!=="aim"||v.hz)return false;const p=v.pl[v.me];if(!p||p.out||p.ok)return false;
 if(st.sent&&st.sent.k===v.k&&st.sent.g===v.gid&&Date.now()-st.sent.at<5000)return false;
 if(!st.aim||st.aim.g!==v.gid){const b=v.b[v.me];st.aim={g:v.gid,a:norm(Math.atan2(b[1],-b[0])/RAD),p:50}}if(st.aim.k!==v.k){st.aim.k=v.k;st.fix=0}return true}
function endMsg(st,v,api){const r=v.res;const k=v.gid+"|"+r.at;if(st.endK!==k){st.endK=k;sfx(api,r.w<0?"ok":"win")}
 if(v.ind&&r.rk){return`<div class="ob-win"${r.w>=0?` style="--tc:${TC[r.w]}"`:""}><b>${r.w>=0?`فاز ${esc(api.teamName(r.w))}!`:"تعادل على المركز الأول"}</b><small>${r.why?esc(r.why):""}</small><ol class="ob-rk">${r.rk.map(([t,p,pos])=>`<li style="--tc:${TC[t]}"><em>${n(pos)}</em><span>${esc(api.teamName(t))}</span><b dir="ltr">+${n(p)}</b></li>`).join("")}</ol></div>`}
 if(r.w<0)return`<div class="ob-win tie"><b>🤝 تعادل!</b><small>${r.why?esc(r.why):"طاحت آخر كرتين متنافستين بنفس الدور"}</small></div>`;
 const ns=v.pl.filter(p=>p.t===r.w&&!p.gh).map(p=>esc(p.nm)).join(" و");
 return`<div class="ob-win" style="--tc:${TC[r.w]}"><b>🏆 فاز ${esc(api.teamName(r.w))}!</b><small>${ns}${r.left?` · الكرات الباقية: ${n(r.left[r.w])}`:""}</small></div>`}
/* 2D fallback if the device cannot draw 3D: same state, seen from above */
function flat(el,st,v,P,now,aiming,AV){const cv=el.querySelector(".ob-view canvas");if(!cv)return;const w=cv.clientWidth,h=cv.clientHeight,dp=Math.min(2,window.devicePixelRatio||1);if(cv.width!==Math.round(w*dp)){cv.width=Math.round(w*dp);cv.height=Math.round(h*dp)}
 const x=cv.getContext("2d");x.setTransform(dp,0,0,dp,0,0);x.fillStyle="#000";x.fillRect(0,0,w,h);const s=Math.min(w,h)/(2*R+1.6),cx=w/2,cy=h/2;st.fs={s,cx,cy};
 const ar=AV.r;x.fillStyle="#8a6f52";x.beginPath();x.arc(cx,cy,ar*s,0,7);x.fill();x.strokeStyle="rgba(236,232,222,.8)";x.lineWidth=2;[0.835,0.345].forEach(k=>{x.beginPath();x.arc(cx,cy,ar*k*s,0,7);x.stroke()});
 if(AV.red){x.fillStyle=`rgba(255,42,42,${AV.pulse})`;x.beginPath();x.arc(cx,cy,AV.red[1]*s,0,7);x.arc(cx,cy,AV.red[0]*s,0,7,true);x.fill()}
 AV.holes.forEach(h=>{x.beginPath();x.arc(cx+h.x*s,cy+h.z*s,h.r*s,0,7);if(h.open){x.fillStyle="#050302";x.fill();x.strokeStyle="#ffb020";x.lineWidth=3;x.stroke()}else{x.fillStyle=`rgba(255,225,74,${AV.wp*0.2})`;x.fill();x.strokeStyle=`rgba(255,225,74,${AV.wp})`;x.lineWidth=3;x.setLineDash([6,5]);x.stroke();x.setLineDash([])}});
 ((v.ar&&v.ar.pd)||[]).forEach(h=>{x.beginPath();x.arc(cx+h.x*s,cy+h.z*s,h.r*s,0,7);x.fillStyle="rgba(55,240,255,.35)";x.fill()});((v.ar&&v.ar.bp)||[]).forEach(h=>{x.beginPath();x.arc(cx+h.x*s,cy+h.z*s,h.r*s,0,7);x.fillStyle="#ff4fa0";x.fill();x.strokeStyle="#ffe14a";x.lineWidth=4;x.stroke()});
 P.forEach((p,i)=>{if(!p)return;const sc=p[1]<0?Math.max(0.2,1+p[1]/6):1;x.fillStyle=v.ind?(TC[v.pl[i].t]||"#777"):TC[tOf(i)];x.beginPath();x.arc(cx+p[0]*s,cy+p[2]*s,BR*s*sc,0,7);x.fill()});
 if(aiming&&P[v.me]){const p=P[v.me],[dx,dz]=dirOf(st.aim.a*10),L=(BR+0.45+2.9*st.aim.p/100)*s;x.strokeStyle=TC[v.pl[v.me].t];x.lineWidth=4;x.beginPath();x.moveTo(cx+p[0]*s,cy+p[2]*s);x.lineTo(cx+p[0]*s+dx*L,cy+p[2]*s+dz*L);x.stroke()}}

/* --- panels outside the 3D view --- */
function put(el,sel,h){const e=el.querySelector(sel);if(e&&e._h!==h){e._h=h;e.innerHTML=h}return e}
/* r84: ألوان الكرات والأسهم حسب لون كل لاعب في الوضع الفردي */
function recolor(st,v){if(!st.A)return;const key=v.pl.map(p=>p.t).join(",")+"|"+TC.join(",");if(st.colK===key)return;st.colK=key;const T=st.A.THREE;
 v.pl.forEach((p,i)=>{const c=TC[p.t]||"#777777";const b=st.A.balls&&st.A.balls[i];if(b){b.material=st.A.ballMat?st.A.ballMat(c):new T.MeshStandardMaterial({color:c,roughness:0.42,metalness:0,envMapIntensity:0.7});st.A.setBallColor&&st.A.setBallColor(i,c)}
  const ar=st.arrows&&st.arrows[i];if(ar)ar.userData.ms.forEach(m=>m.color.set(c))});st.dirty=true}
function update(el,st,v,api){try{recolor(st,v)}catch(e){}
 if(v.ind){const live=v.pl.filter(p=>!p.gh);put(el,".ob-k",`<b>${v.ph==="end"?"انتهت الجولة":`الدور ${n(v.k)}`}</b><span class="ob-left">الباقين: <b>${n(live.filter(p=>!p.out).length)}</b></span>${live.map(p=>`<span style="color:${TC[p.t]}">${p.out?"○":"●"}</span>`).join("")}`)}else{
 const al=[0,1].map(t=>v.pl.filter(p=>p.t===t&&!p.out).length);
 put(el,".ob-k",`<b>${v.ph==="end"?"انتهت المباراة":`الدور ${n(v.k)}`}</b><span class="ob-left">الباقين: <b>${n(al[0]+al[1])}</b></span><span style="color:${TC[0]}">● ${n(al[0])}</span><span style="color:${TC[1]}">● ${n(al[1])}</span>`)}
 {const A=v.ar||{};const W=[];if(v.ph==="aim"||v.ph==="intro"||v.ph==="calc"){if(A.rn<A.rc-0.01)W.push(["r",`🟥 الأحمر بيختفي`]);const nh=(A.hs||[]).filter(h=>h.k0===A.k).length;if(nh)W.push(["y",`🟡 الأصفر بينفتح`]);if((A.hs||[]).some(h=>h.k0<A.k))W.push(["b","⚫ فتحة"]);if((A.bp||[]).length)W.push(["m","🌀 مصدّة ترد الكرة"]);if((A.pd||[]).length)W.push(["c","⚡ تسريع"])}
  put(el,".ob-warn",W.map(x=>`<p class="${x[0]}">${x[1]}</p>`).join(""))}
 const live=v.pl.map((p,i)=>i).filter(i=>!v.pl[i].gh).sort((x,y)=>v.pl[x].t-v.pl[y].t);
 [0,1].forEach(sd=>put(el,".ob-s"+sd,(v.ind?"":`<h4 style="color:${TC[sd]}">${esc(teamName(sd))}</h4>`)+live.filter((i,k)=>(v.ind?k%2:v.pl[i].t)===sd).map(i=>{const p=v.pl[i];const s=p.out?"خرج 💥":v.ph==="aim"?(p.ok?"🔒 ثبّت":"يصوّب…"):"";return`<span class="ob-pc${p.out?" out":""}${i===v.me?" me":""}" style="--tc:${TC[p.t]}"><i></i><b>${esc(p.nm)}</b>${s?`<em class="${p.ok?"ok":""}">${s}</em>`:""}${p.on?"":'<small>📴</small>'}</span>`}).join("")));
 /* controls */
 const me=v.me>=0&&v.role==="player"?v.pl[v.me]:null;let ck,html;
 const pend=v.pl.filter(p=>!p.out&&!p.ok).map(p=>esc(p.nm));
 if(me&&canAim(st,v)){ck=`aim|${v.gid}|${v.k}`;html=aimHTML(v)}
 else if(me&&me.out&&v.ph!=="end"){ck="out";html=`<p class="ob-note">💥 كرتك طاحت وخرجت من المنافسة. تابع الباقين!</p>`}
 else if(me&&v.ph==="aim"){ck=`wait|${pend.join()}|${me.ok}`;html=`<p class="ob-note ok">${me.ok?"🔒 ثبّتنا دفعتك.":"⏳ نرسل أمرك…"}${pend.length?`<br><small>بانتظار: ${pend.join(" · ")}</small>`:""}</p>`}
 else if(v.ph==="aim"){ck=`watch|${pend.join()}`;html=`<p class="ob-note">🎯 اللاعبين يختارون أوامرهم بالسر${pend.length?`<br><small>بانتظار: ${pend.join(" · ")}</small>`:""}</p>`}
 else if(v.ph==="intro"){ck="intro";html=`<p class="ob-note">استعدوا… كل لاعب يتحكم بكرته من جهازه</p>`}
 else if(v.ph==="calc"||v.ph==="move"){ck="move";html=`<p class="ob-note">⚡ الكرات تتحرك… انتظروا لين تستقر</p>`}
 else{ck="end";html=""}
 if(st.ctlK!==ck){st.ctlK=ck;const c=el.querySelector(".ob-ctl");c.innerHTML=html;if(ck.startsWith("aim"))syncAim(el,st)}
 if(me&&me.ok&&st.sent&&st.sent.k===v.k)st.sent=null}
function aimHTML(v){return`<div class="ob-aim"><div class="ob-joy" tabindex="0" role="slider" aria-label="اتجاه الدفع" aria-valuemin="0" aria-valuemax="359"><svg viewBox="-50 -50 100 100" aria-hidden="true"><circle r="46" class="o"/><circle r="30" class="i"/><line class="ln" x1="0" y1="0" x2="0" y2="0"/><circle class="kb" r="13"/></svg><span>صوّب</span></div>
 <div class="ob-sd"><label class="ob-pw"><span>قوة الدفع <b dir="ltr"></b> <i></i></span><input type="range" min="5" max="100" step="1" aria-label="قوة الدفع"></label>
 <button type="button" class="ob-go">🔒 تثبيت الدفعة</button></div></div><p class="ob-tip"><span class="pc">الماوس للتصويب، والضغطة تثبّت الاتجاه عشان تعدل القوة</span><span class="mb">صوّب من الدائرة أو بالسحب على الساحة، والقوة من الشريط</span></p>`}
function syncAim(el,st){const A=st.aim;if(!A)return;const j=el.querySelector(".ob-joy");if(!j)return;const r=A.a*RAD,x=(38*Math.cos(r)).toFixed(1),y=(-38*Math.sin(r)).toFixed(1);
 const kb=j.querySelector(".kb"),ln=j.querySelector(".ln");kb.setAttribute("cx",x);kb.setAttribute("cy",y);ln.setAttribute("x2",x);ln.setAttribute("y2",y);j.setAttribute("aria-valuenow",Math.round(A.a));
 const rg=el.querySelector(".ob-pw input");if(+rg.value!==A.p)rg.value=A.p;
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
  if(!j&&e.pointerType==="mouse"){st.fix=st.fix?0:1;if(st.fix)aimFrom(e,"cv");return}
  e.preventDefault();drag=src;try{e.target.setPointerCapture(e.pointerId)}catch(x){}aimFrom(e,src)});
 el.addEventListener("pointermove",e=>{if(drag)return void aimFrom(e,drag);
  /* الماوس يصوّب لحاله مثل الليزر، والضغطة تثبّت الاتجاه (وضغطة ثانية تفكه) */
  if(e.pointerType==="mouse"&&e.target.closest(".ob-view canvas")&&el._ob&&!el._ob.fix)aimFrom(e,"cv")});
 const up=()=>{drag=null};el.addEventListener("pointerup",up);el.addEventListener("pointercancel",up);
 el.addEventListener("keydown",e=>{const j=e.target.closest(".ob-joy");if(!j)return;const st=el._ob;if(!st||!st.aim)return;const s=e.shiftKey?1:5;
  if(e.key==="ArrowLeft"||e.key==="ArrowUp"){setA(el,st,st.aim.a+s);e.preventDefault()}else if(e.key==="ArrowRight"||e.key==="ArrowDown"){setA(el,st,st.aim.a-s);e.preventDefault()}});
 el.addEventListener("input",e=>{const r=e.target.closest(".ob-pw input");if(!r)return;const st=el._ob;if(!st||!st.aim)return;st.aim.p=Math.max(5,Math.min(100,Math.round(+r.value)));syncAim(el,st)});
 el.addEventListener("click",e=>{const st=el._ob;if(!st)return;const v=st.v,api=st.api;
  const rb=e.target.closest("[data-rot]");if(rb&&st.aim){st.fix=1;setA(el,st,st.aim.a+(+rb.dataset.rot));sfx(api,"click");return}
  const go=e.target.closest(".ob-go");if(go&&canAim(st,v)){st.fix=0;api.send("go",{k:v.k,a:Math.round(norm(st.aim.a)*10)%3600,p:st.aim.p});st.sent={k:v.k,g:v.gid,at:Date.now()};update(el,st,v,api);st.dirty=true}});
 const cv=el.querySelector(".ob-view canvas");if(cv)cv.style.touchAction="pan-y"}

/* ------------------------------------------------ style */
const CSS=`
#ball [data-nx="legacy"]{display:none!important}
.ob{display:grid;gap:10px;color:#fff;font-family:Tajawal,system-ui,sans-serif}
.ob-hd{display:flex;align-items:center;gap:8px 12px;flex-wrap:wrap;justify-content:center;padding:0 4px}
.ob-hd h3{margin:0;font-family:Lalezar,Tajawal,sans-serif;font-weight:400;font-size:clamp(26px,4.4vw,36px);color:#ffd23f;text-shadow:3px 3px 0 #000}
.ob-k{display:flex;gap:10px;align-items:center;font-weight:900}.ob-k b{background:#1b0f36;border:2px solid #8b6bd6;border-radius:99px;padding:3px 12px;font-size:14px}
.ob-main{display:grid;grid-template-columns:190px minmax(0,1fr) 190px;gap:10px;align-items:start}
.ob-side{display:grid;gap:6px;background:#1a0e35cc;border:2px solid #6d3bd1;border-radius:16px;padding:8px}.ob-side:empty{visibility:hidden}.ob-side h4{margin:0;text-align:center;font-size:15px}
.ob-pc{display:flex;align-items:center;gap:6px;background:#0d0720;border:2px solid var(--tc);border-radius:12px;padding:5px 8px;font-weight:800;min-width:0;font-size:14px}
.ob-pc i{width:22px;height:22px;border-radius:50%;background:radial-gradient(circle at 35% 30%,#fff8,var(--tc) 45%,#000 130%);flex:none}
.ob-pc b{flex:1;text-align:start;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}.ob-pc em{font-style:normal;font-size:11px;padding:2px 6px;border-radius:99px;background:#ffffff18;white-space:nowrap}.ob-pc em.ok{background:#14532d;color:#9ff5bf}.ob-pc.me{box-shadow:0 0 0 2px #ffffff55}.ob-pc.out{opacity:.5;filter:grayscale(.7)}
.ob-tm{padding:3px 14px;border-radius:99px;border:2px solid #ffd25a;color:#ffd25a;font-weight:900;font-size:18px;font-variant-numeric:tabular-nums}.ob-tm[hidden]{display:none}.ob-tm.low{background:#7f1d1d;color:#fff;border-color:#ff4d5e}
.ob-view{position:relative;width:100%;aspect-ratio:16/10;max-height:66vh;min-height:240px;background:#2a1555;border-radius:16px;overflow:hidden;user-select:none;-webkit-user-select:none}
.ob-view canvas{position:absolute;inset:0;width:100%;height:100%;display:block}
.ob-ld{position:absolute;inset:0;display:grid;place-items:center;color:#fff;font-weight:800;font-size:18px;background:radial-gradient(80% 70% at 50% 45%,#2a1555,#0b0619)}
.ob-lbls{position:absolute;inset:0;pointer-events:none}
.ob-lbls span{position:absolute;transform:translate(-50%,-100%);font:800 12px Tajawal,sans-serif;padding:0 7px;line-height:1.6;border-radius:9px;background:#000a;color:#fff;border:1.5px solid var(--tc);white-space:nowrap}
.ob-msg{position:absolute;inset:0;display:grid;place-content:center;justify-items:center;gap:4px;pointer-events:none;text-align:center;padding:10px}
.ob-msg:has(b.sm){place-content:start center}
.ob-msg b{font-family:Lalezar,Tajawal,sans-serif;font-weight:400;font-size:clamp(40px,9vw,84px);line-height:1.1;color:#fff;text-shadow:0 4px 14px #000,0 0 2px #000}
.ob-msg b.sm{font-size:clamp(20px,3.6vw,30px);background:#000b;padding:4px 14px;border-radius:12px}
.ob-msg b.fl{border:2px solid var(--tc)}.ob-msg b.cd{animation:obPop .8s}
.ob-msg small{font-weight:800;color:#e9e2d6;background:#000b;padding:2px 10px;border-radius:8px}
.ob-win{display:grid;gap:4px;background:var(--tc,#261d6e);border:4px solid #000;box-shadow:0 0 0 4px #ffd23f,6px 6px 0 #000;padding:12px 22px;animation:obPop .7s}
.ob-win b{font-size:clamp(34px,7vw,62px)!important}.ob-win small{font-size:16px;color:#fff!important}.ob-win.tie{background:#261d6e}
.ob-ctl:empty{display:none}
.ob-warn{position:absolute;bottom:8px;left:0;right:0;display:flex;gap:6px;justify-content:center;flex-wrap:wrap;pointer-events:none}.ob-warn p{margin:0;background:#000b;border:1.5px solid #ff4d4d;border-radius:99px;padding:2px 10px;font-weight:800;font-size:12.5px;color:#ffd9d9}.ob-warn p.y{border-color:#ffe14a;color:#fff6c8}.ob-warn p.b{border-color:#8b6bd6;color:#cfd4ff}
.ob-left{font-weight:800;color:#cfd4ff}.ob-left b{color:#fff;padding:1px 9px}
.ob-view.shk{animation:obShk .4s}
.ob-view.fin2{box-shadow:0 0 0 3px #ff4d4d,0 0 24px #ff4d4d99}
.ob-msg b.f2{color:#ffd23f;border:2px solid #ff4d4d;animation:obPop .6s}
@keyframes obShk{20%{transform:translate(-5px,2px)}40%{transform:translate(4px,-3px)}60%{transform:translate(-3px,1px)}80%{transform:translate(2px,-1px)}}
.ob-note{margin:0;text-align:center;font-weight:800;background:#1a0e35cc;border:2px solid #6d3bd1;border-radius:14px;padding:10px}.ob-note.ok{border-color:#2fd37a}.ob-note small{color:#cfd4ff}
.ob-aim{display:flex;gap:14px;align-items:center;justify-content:center;max-width:640px;margin-inline:auto}
.ob-joy{position:relative;width:118px;flex:none;aspect-ratio:1;touch-action:none;cursor:crosshair;border-radius:50%;outline-offset:4px}.ob-joy span{position:absolute;bottom:-18px;left:0;right:0;text-align:center;font-size:12px;color:#d8ccff}
.ob-joy svg{width:100%;height:100%;display:block}.ob-joy .o{fill:#1a0f36;stroke:#ff4d5e;stroke-width:3}.ob-joy .i{fill:none;stroke:#ffffff22;stroke-width:1.5}
.ob-joy .ln{stroke:#ff8a8a;stroke-width:4;stroke-linecap:round}.ob-joy .kb{fill:#f0394d;stroke:#7a0d18;stroke-width:2}
.ob-joy:focus-visible{outline:3px solid #ffd25a}
.ob-sd{display:grid;gap:8px;flex:1;min-width:0}
.ob-pw{display:grid;gap:2px;font-weight:800}.ob-pw b{color:#ffd23f;font-size:18px}.ob-pw i{font-style:normal;color:#cfd4ff;font-size:14px}
.ob-pw input{width:100%;height:30px;accent-color:#ffd23f;cursor:pointer}
.ob-go{min-height:54px;border-radius:999px;border:3px solid #fff3b0;background:linear-gradient(180deg,#ffe066,#f4a90c);color:#3a1d00;font-family:inherit;font-weight:900;font-size:clamp(17px,4vw,21px);box-shadow:0 5px 0 #a35f00;cursor:pointer}
.ob-tip{margin:14px 0 0;text-align:center;color:#cfc3f2;font-size:12.5px;font-weight:700}.ob-tip .pc{display:none}
@media (min-width:701px) and (pointer:fine){.ob-joy{display:none}.ob-tip{margin-top:8px}.ob-tip .pc{display:inline}.ob-tip .mb{display:none}.ob-sd{grid-template-columns:1fr 1fr;align-items:center;gap:18px}}
@keyframes obPop{0%{transform:scale(.6);opacity:0}60%{transform:scale(1.08);opacity:1}100%{transform:scale(1)}}
@media(max-width:700px){.ob{gap:6px}.ob-hd h3{display:none}.ob-main{display:contents}.ob-view{aspect-ratio:1/.92;order:1}.ob-hd{order:0}.ob-ctl{order:2}.ob-side{order:3;padding:5px;gap:4px;border-radius:12px}.ob-side h4{font-size:13px}.ob{grid-template-columns:1fr 1fr}.ob-hd,.ob-view,.ob-ctl{grid-column:1/-1}.ob-pc{font-size:13px;padding:3px 6px}.ob-pc i{width:18px;height:18px}}
@media(prefers-reduced-motion:reduce){.ob-msg b.cd,.ob-win{animation:none}}
`;
if(!document.getElementById("obCss")){const s=document.createElement("style");s.id="obCss";s.textContent=CSS;document.head.appendChild(s)}
N.ballTest={SP,R,BR,TH,enc,dec,drive,basicEngine,rapEngine,rapier,simulate,spd,dirOf,RP,BP,BALL,positions,CFG,rOf,curR,gap,prepTurn,arOf};
})();
