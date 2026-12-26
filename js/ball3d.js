/* تحدي الكرات — مشهد الساحة ثلاثي الأبعاد (Three.js r158)
   نفس أرضية «ساحة الليزر»: بلاط حجري، حد مضيء، صخرة وسحاب، ونفس زاوية الكاميرا.
   بدون سور على الأطراف لأن الكرات تطيح منها. */
(function(){
"use strict";
const R=8,TH=0.85,BR=0.45;
function rng(s){return()=>{s|=0;s=s+0x6D2B79F5|0;let t=Math.imul(s^s>>>15,1|s);t=t+Math.imul(t^t>>>7,61|t)^t;return((t^t>>>14)>>>0)/4294967296}}
const heightAt=()=>0;

/* ------------ scene ------------ */
async function create(THREE,canvas,opt){opt=opt||{};
 const mob=opt.mobile!=null?opt.mobile:matchMedia("(pointer:coarse)").matches||Math.min(screen.width,screen.height)<700;
 const base=opt.base||"tex/";
 const renderer=new THREE.WebGLRenderer({canvas,antialias:true,alpha:false,powerPreference:"high-performance"});
 renderer.setPixelRatio((window.TFM_PR ? window.TFM_PR(mob) : Math.min(window.devicePixelRatio||1,mob?1.6:2)));
 renderer.setClearColor(0x000000,1);renderer.toneMapping=THREE.ACESFilmicToneMapping;renderer.toneMappingExposure=1.1;
 renderer.shadowMap.enabled=true;renderer.shadowMap.type=THREE.PCFSoftShadowMap;
 const L3=window.LaserArena3D;const scene=new THREE.Scene();scene.background=L3.skyTex(THREE);
 const camera=new THREE.PerspectiveCamera(38,1,0.5,200);
 /* p112: أجواء الماب */
 window.TFM_SCN && window.TFM_SCN(THREE, scene, "space", { r: 11 });

 /* reflections: a dim room with one soft overhead panel (gives the balls their highlight) */
 const pm=new THREE.PMREMGenerator(renderer);const es=new THREE.Scene();
 es.add(new THREE.Mesh(new THREE.BoxGeometry(30,30,30),new THREE.MeshBasicMaterial({color:0x0c0a08,side:THREE.BackSide})));
 const pan=new THREE.Mesh(new THREE.PlaneGeometry(10,10),new THREE.MeshBasicMaterial({color:0xffffff}));pan.position.set(2,14,-2);pan.rotation.x=Math.PI/2;es.add(pan);
 const pan2=new THREE.Mesh(new THREE.PlaneGeometry(14,4),new THREE.MeshBasicMaterial({color:0x6a5a48}));pan2.position.set(0,3,14.5);pan2.rotation.y=Math.PI;es.add(pan2);
 const envT=pm.fromScene(es,0.04).texture;scene.environment=envT;pm.dispose();

 /* arena: the laser arena's floor, with a glowing edge and the rock under it */
 const arena=new THREE.Group();scene.add(arena);
 const top=new THREE.Mesh(new THREE.CylinderGeometry(R,R,0.02,128),new THREE.MeshStandardMaterial({color:0xffffff,emissive:0xffffff,emissiveIntensity:.45,roughness:0.5,envMapIntensity:0}));
 top.position.y=-0.01;top.receiveShadow=true;arena.add(top);
 const rockM=new THREE.MeshStandardMaterial({color:0x8e8496,roughness:0.95,flatShading:true,envMapIntensity:0});
 const cliff=new THREE.Mesh(new THREE.CylinderGeometry(R*0.995,R*0.62,4.2,34,4),rockM);cliff.position.y=-2.13;
 {const p=cliff.geometry.attributes.position,r=rng(21);for(let i=0;i<p.count;i++)if(p.getY(i)<2){const k=1+(r()-.5)*.14;p.setX(i,p.getX(i)*k);p.setZ(i,p.getZ(i)*k)}cliff.geometry.computeVertexNormals()}
 cliff.receiveShadow=true;arena.add(cliff);const edgeM=[];
 const ringM=(c,o)=>new THREE.MeshBasicMaterial({color:c,transparent:true,opacity:o,depthWrite:false});
 [[0.09,0x8ff6ff,1],[0.2,0x2fd8ff,.35]].forEach(([w,c,o])=>{const b=new THREE.Mesh(new THREE.TorusGeometry(R-0.06,w,8,128),ringM(c,o));edgeM.push(b.material);b.rotation.x=-Math.PI/2;b.position.y=0.03;arena.add(b)});
 const cM=new THREE.MeshStandardMaterial({color:0xc9b8ee,roughness:1,envMapIntensity:0});{const r=rng(41);
  for(let i=0;i<40;i++){const a=r()*Math.PI*2,d=R+4+r()*22;const c=new THREE.Mesh(new THREE.SphereGeometry(1.4+r()*2.4,10,8),cM);c.scale.y=.42;c.position.set(Math.cos(a)*d,-4-r()*4,Math.sin(a)*d);scene.add(c)}}

 /* balls: 2 blue, 2 green (r82: نفس لون الفريق) */
 const ballGeo=new THREE.SphereGeometry(BR,mob?40:64,mob?28:48);
 const mats=[new THREE.MeshStandardMaterial({color:0x16b85a,roughness:0.42,metalness:0,envMapIntensity:0.7}),new THREE.MeshStandardMaterial({color:0x1f45f0,roughness:0.42,metalness:0,envMapIntensity:0.7})];
 const balls=(opt.layout&&opt.layout.length>4?opt.layout.map((_,i)=>i%2):[0,0,1,1]).map(t=>{const b=new THREE.Mesh(ballGeo,mats[t]);b.castShadow=true;b.receiveShadow=true;b.userData.t=t;scene.add(b);return b});
 const place=(i,x,z,y)=>{balls[i].position.set(x,(y==null?heightAt(x,z):y)+BR,z)};
 /* the reference layout: reds back-right, blues front-left */
 (opt.layout||[[1.45,-2.75],[2.85,-0.35],[-2.75,-1.25],[-1.45,0.85]]).forEach(([x,z],i)=>place(i,x,z));

 /* كرات لامعة عليها نجمة وحزام أبيض (يبان دورانها) */
 const bTex={};
 function ballMat(c){c=String(c);if(!bTex[c]){const cv=document.createElement("canvas");cv.width=512;cv.height=256;const x=cv.getContext("2d");x.fillStyle=c;x.fillRect(0,0,512,256);
   x.fillStyle="rgba(255,255,255,.94)";x.fillRect(0,112,512,32);x.fillStyle="rgba(0,0,0,.35)";x.fillRect(0,107,512,5);x.fillRect(0,144,512,5);
   [64,192,320,448].forEach((X,q)=>{const Y=q%2?204:52;x.fillStyle="#fff";x.beginPath();for(let i=0;i<10;i++){const r=i%2?11:26,a=i*Math.PI/5;x.lineTo(X+Math.sin(a)*r,Y-Math.cos(a)*r)}x.fill()});
   const t=new THREE.CanvasTexture(cv);t.colorSpace=THREE.SRGBColorSpace;bTex[c]=t}
  return new THREE.MeshStandardMaterial({map:bTex[c],roughness:.16,metalness:.05,envMapIntensity:1.5,emissive:new THREE.Color(c),emissiveIntensity:.14})}

 /* light: overhead key from the back right, soft fill */
 scene.add(new THREE.HemisphereLight(0xeee6ff,0x4a3a6a,1.0));
 const key=new THREE.DirectionalLight(0xfff0dc,1.5);key.position.set(-10,18,-7);scene.add(key);
 key.castShadow=true;key.shadow.mapSize.set(mob?1024:2048,mob?1024:2048);const sc=key.shadow.camera;sc.left=sc.bottom=-R-1.5;sc.right=sc.top=R+1.5;sc.near=1;sc.far=50;key.shadow.bias=-0.0004;key.shadow.normalBias=0.02;

 /* fixed camera: high and tilted, the whole arena and its thickness in view */
 const EL=56*Math.PI/180,tgt=new THREE.Vector3(0,-0.2,R*0.15);
 const rim=[];for(let i=0;i<48;i++){const a=i/48*Math.PI*2,re=R*1.03;rim.push(new THREE.Vector3(Math.cos(a)*re,0.1,Math.sin(a)*re),new THREE.Vector3(Math.cos(a)*re,0.5,Math.sin(a)*re))}
 function fit(w,h){camera.aspect=w/h;const land=w/h>1.15;const fx=opt.fx||(land?0.62:0.93),fy=opt.fy||(land?0.92:0.88);
  let lo=5,hi=200;const v=new THREE.Vector3();
  const fs=FX.fs;for(let k=0;k<30;k++){const d=(lo+hi)/2;camera.position.set(tgt.x,tgt.y+Math.sin(EL)*d,tgt.z+Math.cos(EL)*d);camera.lookAt(tgt);camera.updateProjectionMatrix();camera.updateMatrixWorld();
   let ok=true;for(const p of rim){v.set(p.x*fs,p.y,p.z*fs).project(camera);if(Math.abs(v.x)>fx||Math.abs(v.y)>fy){ok=false;break}}if(ok)hi=d;else lo=d}
  const d=hi;camera.position.set(tgt.x,tgt.y+Math.sin(EL)*d,tgt.z+Math.cos(EL)*d);camera.lookAt(tgt);camera.updateProjectionMatrix()}
 function resize(){const w=canvas.clientWidth||300,h=canvas.clientHeight||200;renderer.setSize(w,h,false);fit(w,h);render()}
 /* the shrinking floor, the red zone that is about to go, and the holes (open: black with a bright rim; coming: a pulsing yellow ring) */
 const FX={s:1,fs:1,rk:"",hk:"",red:null,hs:[]};
 const redMat=new THREE.MeshBasicMaterial({color:0xff2a2a,transparent:true,opacity:.45,depthWrite:false,side:THREE.DoubleSide});
 const holeMat=new THREE.MeshBasicMaterial({color:0x0a0518,depthWrite:true});
 const rimMat=new THREE.MeshBasicMaterial({color:0xffb020,transparent:true,opacity:.95,depthWrite:false,side:THREE.DoubleSide});
 const warnMat=new THREE.MeshBasicMaterial({color:0xffe14a,transparent:true,opacity:.8,depthWrite:false,side:THREE.DoubleSide});
 const warnFill=new THREE.MeshBasicMaterial({color:0xffe14a,transparent:true,opacity:.16,depthWrite:false,side:THREE.DoubleSide});
 const flat=(m,y,o)=>{m.rotation.x=-Math.PI/2;m.position.y=y;m.renderOrder=o||3;return m};
 const marker=flat(new THREE.Mesh(new THREE.RingGeometry(BR+0.07,BR+0.17,48),new THREE.MeshBasicMaterial({color:0xffd23f,transparent:true,opacity:.9,depthWrite:false,side:THREE.DoubleSide})),0.04,4);marker.visible=false;scene.add(marker);
 function setArena(o){let ch=false;const s=Math.max(0.2,o.r/R);
  if(Math.abs(s-FX.s)>2e-4){FX.s=s;arena.scale.set(s,1,s);const fs=Math.max(0.6,s);if(Math.abs(fs-FX.fs)>0.004){FX.fs=fs;fit(canvas.clientWidth||300,canvas.clientHeight||200)}ch=true}
  const rk=o.red?o.red[0].toFixed(3)+"|"+o.red[1].toFixed(3):"";
  if(rk!==FX.rk){FX.rk=rk;if(FX.red){scene.remove(FX.red);FX.red.geometry.dispose();FX.red=null}
   if(o.red&&o.red[1]-o.red[0]>0.03){FX.red=flat(new THREE.Mesh(new THREE.RingGeometry(Math.max(0.01,o.red[0]),o.red[1]-0.03,128,1),redMat),0.05);scene.add(FX.red)}ch=true}
  if(FX.red){const op=+(o.pulse==null?0.45:o.pulse).toFixed(2);if(redMat.opacity!==op){redMat.opacity=op;ch=true}}
  const hk=(o.holes||[]).map(h=>`${h.x},${h.z},${h.r},${h.open?1:0}`).join(";");
  if(hk!==FX.hk){FX.hk=hk;FX.hs.forEach(g=>{scene.remove(g);g.traverse(m=>m.geometry&&m.geometry.dispose())});FX.hs=(o.holes||[]).map(h=>{const g=new THREE.Group();g.position.set(h.x,0,h.z);
    if(h.open){g.add(flat(new THREE.Mesh(new THREE.CircleGeometry(h.r,48),holeMat),0.052,2));g.add(flat(new THREE.Mesh(new THREE.RingGeometry(h.r,h.r+0.07,48),rimMat),0.058))}
    else{g.add(flat(new THREE.Mesh(new THREE.CircleGeometry(h.r,48),warnFill),0.052));g.add(flat(new THREE.Mesh(new THREE.RingGeometry(h.r-0.05,h.r+0.04,48),warnMat),0.058))}
    scene.add(g);return g});ch=true}
  if(FX.hs.length){const op=+(o.wp==null?0.8:o.wp).toFixed(2);if(warnMat.opacity!==op){warnMat.opacity=op;warnFill.opacity=op*0.2;ch=true}}
  return ch}
 function setMarker(p){if(!p){if(marker.visible){marker.visible=false;return true}return false}const y=heightAtS(p[0],p[2])+0.04;if(!marker.visible||marker.position.x!==p[0]||marker.position.z!==p[2]){marker.visible=true;marker.position.set(p[0],y,p[2]);return true}return false}
 const heightAtS=(x,z)=>heightAt(x/FX.s,z/FX.s);

 /* ===== الجماليات والحماس ===== */
 const TAU=Math.PI*2;
 const dot=(()=>{const c=document.createElement("canvas");c.width=c.height=64;const x=c.getContext("2d"),g=x.createRadialGradient(32,32,0,32,32,32);g.addColorStop(0,"rgba(255,255,255,1)");g.addColorStop(.3,"rgba(255,255,255,.5)");g.addColorStop(1,"rgba(255,255,255,0)");x.fillStyle=g;x.fillRect(0,0,64,64);return new THREE.CanvasTexture(c)})();
 const add={transparent:true,blending:THREE.AdditiveBlending,depthWrite:false};
 /* طابع كل جولة: نيون أزرق، ذهبي، بنفسجي */
 const TH3=[null,[0x8ff6ff,0x2fd8ff,0x8fa8ff,0x4c5a94],[0xffd28a,0xff9a2a,0xe8b48a,0x8a5f44],[0xffb3f2,0xff4fd8,0xe0a8f4,0x70508f]],FT=[];let thk=0;
 function setTheme(k){if(k===thk||!TH3[k])return;thk=k;if(!FT[k])FT[k]=L3.floorTex(THREE,k);top.material.forEach?0:(top.material.map=top.material.emissiveMap=FT[k],top.material.needsUpdate=true);const T=TH3[k];edgeM[0].color.set(T[0]);edgeM[1].color.set(T[1]);cM.color.set(T[2]);rockM.color.set(T[3]);gems.forEach(g=>{g.material.color.set(T[0]);g.material.emissive.set(T[1])})}
 const gems=[];for(let i=0;i<10;i++){const g=new THREE.Mesh(new THREE.OctahedronGeometry(.5+(i%3)*.2,0),new THREE.MeshStandardMaterial({color:0x8ff6ff,emissive:0x2fd8ff,emissiveIntensity:.9,roughness:.2,flatShading:true}));g.scale.y=1.7;g.userData={a:i/10*TAU,r:R+2.4+(i%2)*1.3};scene.add(g);gems.push(g)}
 /* ذيل ضوئي لكل كرة */
 const TN=16,bc=balls.map((b,i)=>i<2?"#16b85a":"#1f45f0"),tr=balls.map(()=>({p:[],m:Array.from({length:TN},(_,k)=>{const s=new THREE.Sprite(new THREE.SpriteMaterial({map:dot,...add,opacity:0}));s.scale.setScalar(BR*2.6*(1-k/TN*.75));scene.add(s);return s})}));
 const glow=balls.map(()=>{const m=new THREE.Mesh(new THREE.CircleGeometry(BR*2.5,32),new THREE.MeshBasicMaterial({map:dot,...add,opacity:.6}));m.rotation.x=-Math.PI/2;m.renderOrder=4;scene.add(m);return m});
 function setBallColor(i,c){bc[i]=c;tr[i].m.forEach(s=>s.material.color.set(c));glow[i].material.color.set(c)}
 balls.forEach((_,i)=>setBallColor(i,bc[i]));
 /* شرر وموجة ضربة (مجموعة جاهزة تتكرر) */
 const NS=mob?90:160,sg=new THREE.BufferGeometry(),sP=new Float32Array(NS*3).fill(-99),sC=new Float32Array(NS*3),sV=Array.from({length:NS},()=>[0,0,0,9]);let sn=0;
 sg.setAttribute("position",new THREE.BufferAttribute(sP,3));sg.setAttribute("color",new THREE.BufferAttribute(sC,3));const sp=new THREE.Points(sg,new THREE.PointsMaterial({map:dot,size:.38,vertexColors:true,...add}));sp.frustumCulled=false;scene.add(sp);
 const waves=Array.from({length:6},()=>{const m=new THREE.Mesh(new THREE.RingGeometry(.82,1,48),new THREE.MeshBasicMaterial({color:0xffffff,...add,opacity:0,side:THREE.DoubleSide}));m.rotation.x=-Math.PI/2;m.renderOrder=6;m.userData={t:9,k:1};scene.add(m);return m});let wn=0;
 const flash=new THREE.Sprite(new THREE.SpriteMaterial({map:dot,...add,opacity:0}));scene.add(flash);let fT=9,fK=1,punch=0;
 const tc=new THREE.Color();
 function boom(x,z,col,k){tc.set(col);const nn=Math.round((mob?12:20)*k);for(let i=0;i<nn;i++){const j=sn=(sn+1)%NS,a=Math.random()*TAU,v=(1.5+Math.random()*5)*k;sP[j*3]=x;sP[j*3+1]=BR;sP[j*3+2]=z;sC[j*3]=tc.r;sC[j*3+1]=tc.g;sC[j*3+2]=tc.b;sV[j]=[Math.cos(a)*v,2+Math.random()*5*k,Math.sin(a)*v,0]}
  sg.attributes.color.needsUpdate=true;const w=waves[wn=(wn+1)%6];w.position.set(x,.09,z);w.material.color.set(col);w.userData={t:0,k};flash.position.set(x,BR,z);flash.material.color.set(col);fT=0;fK=k;punch=Math.min(1.3,punch+k*.55)}
 /* المصدّات: فطر نيون يكبر لحظة الضربة · بلاط التسريع: دائرة بأسهم تدور */
 const fxG=new THREE.Group();scene.add(fxG);let fxK="",bps=[],pds=[];
 const padT=(()=>{const c=document.createElement("canvas");c.width=c.height=256;const x=c.getContext("2d");x.translate(128,128);x.strokeStyle="#37f0ff";x.lineWidth=12;x.beginPath();x.arc(0,0,116,0,TAU);x.stroke();x.fillStyle="rgba(20,150,220,.8)";x.fill();x.fillStyle="#d9fdff";x.beginPath();[[14,-88],[-50,14],[-6,14],[-18,88],[50,-20],[6,-20]].forEach(p=>x.lineTo(...p));x.fill();const t=new THREE.CanvasTexture(c);t.colorSpace=THREE.SRGBColorSpace;return t})();
 function setFx(bp,pd){const k=JSON.stringify([bp,pd]);if(k===fxK)return;fxK=k;fxG.traverse(o=>o.geometry&&o.geometry.dispose());fxG.clear();
  bps=bp.map(b=>{const g=new THREE.Group();g.position.set(b.x,0,b.z);const M=(geo,c,e,y)=>{const m=new THREE.Mesh(geo,new THREE.MeshStandardMaterial({color:c,emissive:e,emissiveIntensity:.55,roughness:.25,envMapIntensity:.8}));m.position.y=y;m.castShadow=true;g.add(m);return m};
   M(new THREE.CylinderGeometry(b.r*.8,b.r,.5,28),0x2a1650,0x3a1a80,.25);M(new THREE.TorusGeometry(b.r*.95,.09,10,36),0xffe14a,0xffb020,.42).rotation.x=Math.PI/2;const cap=M(new THREE.SphereGeometry(b.r*.98,28,14,0,TAU,0,Math.PI/2),0xff3f9e,0xd01070,.5);cap.scale.y=.62;M(new THREE.SphereGeometry(b.r*.3,16,10),0xffffff,0xffe9a0,.5+b.r*.6);
   g.userData={h:9,up:0};fxG.add(g);return g});
  pds=pd.map(b=>{const m=new THREE.Mesh(new THREE.CircleGeometry(b.r,40),new THREE.MeshBasicMaterial({map:padT,transparent:true,depthWrite:false,toneMapped:false}));m.rotation.x=-Math.PI/2;m.position.set(b.x,.055,b.z);m.renderOrder=3;fxG.add(m);const c=new THREE.Mesh(new THREE.CylinderGeometry(b.r,b.r,1.1,32,1,true),new THREE.MeshBasicMaterial({color:0x37f0ff,...add,opacity:.12,side:THREE.DoubleSide}));c.position.set(b.x,.55,b.z);fxG.add(c);m.userData.c=c;return m})}
 function kick(j){if(bps[j])bps[j].userData.h=0}
 let lt=0;const Q={t:0,n:0,pr:renderer.getPixelRatio()};
 function tick(P,mv){const now=performance.now();if(now-lt<(mv||punch>.02||fT<1?0:30))return false;const dt=Math.min(.1,(now-lt)/1000),t=now/1000;const real=now-lt;lt=now;
  gems.forEach((g,i)=>{const a=g.userData.a+t*.05;g.position.set(Math.cos(a)*g.userData.r,.2+Math.sin(t*.9+i*1.7)*.5,Math.sin(a)*g.userData.r);g.rotation.y=t*.7+i});
  P.forEach((p,i)=>{const T=tr[i];if(p)T.p.unshift([p[0],p[1],p[2]]);T.p.length=Math.min(T.p.length,TN);const a=T.p[0],b=T.p[Math.min(4,T.p.length-1)],v=p&&a&&b?Math.hypot(a[0]-b[0],a[2]-b[2]):0,on=Math.min(1,v*3);
   T.m.forEach((s,k)=>{const q=T.p[k];s.material.opacity=p&&q?on*.5*(1-k/TN):0;if(q)s.position.set(q[0],Math.max(q[1],-8),q[2])});const g=glow[i];g.visible=!!p&&p[1]>BR-.05;if(p)g.position.set(p[0],.062,p[2])});
  for(let i=0;i<NS;i++){const v=sV[i];if(v[3]>.9){sP[i*3+1]=-99;continue}v[3]+=dt;v[1]-=13*dt;sP[i*3]+=v[0]*dt;sP[i*3+1]+=v[1]*dt;sP[i*3+2]+=v[2]*dt}sg.attributes.position.needsUpdate=true;
  waves.forEach(w=>{const u=w.userData;u.t+=dt;const q=u.t/.55;w.visible=q<1;if(q<1){w.scale.setScalar(.4+q*2.6*u.k);w.material.opacity=(1-q)*.9}});
  fT+=dt*5;flash.material.opacity=Math.max(0,1-fT);flash.scale.setScalar(1.4+3*fK*Math.min(1,fT+.3));
  bps.forEach(g=>{const u=g.userData;u.up=Math.min(1,u.up+dt*2.4);u.h+=dt*4;const e=u.h<1?Math.sin(u.h*Math.PI*3)*(1-u.h)*.38:0;g.scale.set(1+e,(1-Math.pow(1-u.up,3))*(1-e*.6)+.001,1+e)});
  pds.forEach((m,i)=>{m.rotation.z=t*.9;m.material.opacity=.92+Math.sin(t*5+i)*.08;m.userData.c.scale.y=1+Math.sin(t*3+i)*.25});
  /* دفعة كاميرا مع الضربات */
  punch*=Math.pow(.02,dt);camera.zoom=1+punch*.045;camera.updateProjectionMatrix();
  Q.t+=real/1000;Q.n++;if(mv&&Q.t>1.5){const f=Q.n/Q.t;Q.t=Q.n=0;if(f<36&&Q.pr>.75&&!document.hidden&&((gl, draw) => {
          /* البطء من كرت الشاشة فعلاً؟ المتصفح أحيانًا يحد الإطارات بنفسه وقتها ما ننزل الجودة */
          const b = new Uint8Array(4), rp = () => gl.readPixels(0, 0, 1, 1, gl.RGBA, gl.UNSIGNED_BYTE, b);
          rp();
          for (let k = 0; k < 3; k++) {
            const a = performance.now();
            draw(), rp();
            const c = performance.now() - a;
            if (c < 13) return false;
            if (c > 40) return true;
          }
          return true;
        })(renderer.getContext(), () => renderer.render(scene, camera))){Q.pr=Math.max(.75,Q.pr*.82);renderer.setPixelRatio(Q.pr);renderer.setSize(canvas.clientWidth||300,canvas.clientHeight||200,false);render()}}else if(!mv)Q.t=Q.n=0;
  return true}
 {const sa=setArena;setArena=function(o){setFx(o.bp||[],o.pd||[]);return sa(o)}}
 /* p117: أجواء أحلى — وجوه للكرات، جمهور يشجع، وألعاب نارية لما تطيح كرة */
 let cheer=0;const fwQ=[];
 const faceT=wow=>{const c=document.createElement("canvas");c.width=c.height=128;const x=c.getContext("2d");
  const eye=ex=>{x.fillStyle="#fff";x.beginPath();x.ellipse(ex,52,wow?21:17,wow?25:21,0,0,7);x.fill();x.lineWidth=4;x.strokeStyle="#111a";x.stroke();x.fillStyle="#111";x.beginPath();x.arc(ex,wow?52:56,wow?7:10,0,7);x.fill();x.fillStyle="#fff";x.beginPath();x.arc(ex+4,wow?49:51,3.5,0,7);x.fill()};
  eye(42);eye(86);x.lineCap="round";x.strokeStyle="#111";x.lineWidth=7;
  if(wow){x.fillStyle="#3a0a0a";x.beginPath();x.ellipse(64,98,13,16,0,0,7);x.fill()}else{x.beginPath();x.arc(64,82,22,.35,Math.PI-.35);x.stroke()}
  const t=new THREE.CanvasTexture(c);t.colorSpace=THREE.SRGBColorSpace||t.colorSpace;return t};
 const FN=faceT(0),FW=faceT(1),camD=new THREE.Vector3();
 const faces=balls.map(()=>{const s=new THREE.Sprite(new THREE.SpriteMaterial({map:FN,transparent:true,depthWrite:false,toneMapped:false,fog:false}));s.scale.setScalar(BR*1.75);s.visible=false;s.renderOrder=6;scene.add(s);return{s,l:null,wow:0}});
 /* الجمهور: حلقة عائمة حول الساحة، ينطّون مع الضربات القوية */
 const CN=mob?54:80,CR=R+1.75,dmy=new THREE.Object3D(),cc=new THREE.Color();
 const stand=new THREE.Mesh(new THREE.TorusGeometry(CR,.34,8,90),new THREE.MeshStandardMaterial({color:0x241a4a,emissive:0x3b2a80,emissiveIntensity:.5,roughness:.6}));stand.rotation.x=Math.PI/2;stand.scale.z=.5;stand.position.y=-.55;scene.add(stand);
 const im=(g)=>{const m=new THREE.InstancedMesh(g,new THREE.MeshStandardMaterial({color:0xffffff,roughness:.55,emissive:0x222222}),CN);m.frustumCulled=false;scene.add(m);return m};
 const body=im(new THREE.CylinderGeometry(.17,.25,.46,10)),head=im(new THREE.SphereGeometry(.21,12,10)),arms=im(new THREE.BoxGeometry(.64,.09,.09));
 const PAL=["#ff5b6e","#4f86ff","#ffd23f","#3ddc84","#c77dff","#ff9f43","#37e0ff"],SKIN=["#f1c27d","#e0ac69","#c68642","#ffdbac"];
 const fans=Array.from({length:CN},(_,i)=>({a:i/CN*TAU,ph:Math.random()*TAU,sp:3+Math.random()*3}));
 fans.forEach((f,i)=>{body.setColorAt(i,cc.set(PAL[i%PAL.length]));arms.setColorAt(i,cc.set(PAL[i%PAL.length]));head.setColorAt(i,cc.set(SKIN[(i*7)%SKIN.length]))});
 function poseFans(t){fans.forEach((f,i)=>{const j=Math.max(0,Math.sin(t*(f.sp+cheer*6)+f.ph))*(.07+cheer*.55),x=Math.cos(f.a)*CR,z=Math.sin(f.a)*CR;
   dmy.rotation.set(0,Math.PI/2-f.a,0);dmy.position.set(x,-.18+j,z);dmy.updateMatrix();body.setMatrixAt(i,dmy.matrix);
   dmy.position.y=.22+j;dmy.updateMatrix();head.setMatrixAt(i,dmy.matrix);
   dmy.position.y=(cheer>.15?.36:-.08)+j;dmy.rotation.z=cheer>.15?Math.sin(t*14+f.ph)*.5:0;dmy.updateMatrix();arms.setMatrixAt(i,dmy.matrix)});
  body.instanceMatrix.needsUpdate=head.instanceMatrix.needsUpdate=arms.instanceMatrix.needsUpdate=true}
 poseFans(0);
 function burst(x,y,z,col){tc.set(col);for(let i=0;i<(mob?18:28);i++){const j=sn=(sn+1)%NS,a=Math.random()*TAU,b=Math.random()*2-1,q=Math.sqrt(1-b*b),v=2.5+Math.random()*3;
   sP[j*3]=x;sP[j*3+1]=y;sP[j*3+2]=z;sC[j*3]=tc.r;sC[j*3+1]=tc.g;sC[j*3+2]=tc.b;sV[j]=[Math.cos(a)*q*v,b*v+3,Math.sin(a)*q*v,0]}sg.attributes.color.needsUpdate=true}
 {const b0=boom;boom=function(x,z,col,k){b0(x,z,col,k);cheer=Math.max(cheer,Math.min(1,k/1.8));
   if(k>=2){const t=performance.now();for(let i=0;i<5;i++){const a=Math.random()*TAU,r=R*(.35+Math.random()*.6);fwQ.push({at:t+250+i*230,x:Math.cos(a)*r,y:2+Math.random()*2,z:Math.sin(a)*r,col:PAL[(i*3)%PAL.length]})}}}}
 {const t0=tick;tick=function(P,mv){const r=t0(P,mv);if(!r)return r;const now=performance.now(),t=now/1000;
   cheer*=.965;poseFans(t);
   while(fwQ.length&&fwQ[0].at<=now){const f=fwQ.shift();burst(f.x,f.y,f.z,f.col)}
   P.forEach((p,i)=>{const F=faces[i];if(!F)return;if(!p){F.s.visible=false;F.l=null;return}
    const y=p[1]+(p[1]>BR-.05?heightAtS(p[0],p[2]):0),spd=F.l?Math.hypot(p[0]-F.l[0],p[2]-F.l[1]):0;F.l=[p[0],p[2]];
    if(spd>.09||p[1]<BR-.1)F.wow=now+450;F.s.material.map=now<F.wow?FW:FN;
    camD.set(camera.position.x-p[0],camera.position.y-y,camera.position.z-p[2]).normalize();
    F.s.position.set(p[0]+camD.x*BR*1.08,y+camD.y*BR*1.08,p[2]+camD.z*BR*1.08);F.s.visible=true});
   return r}}
 setTheme(1);
 function render(){renderer.render(scene,camera)}
 function dispose(){renderer.dispose();scene.traverse(o=>{if(o.geometry)o.geometry.dispose();if(o.material){[].concat(o.material).forEach(m=>{Object.values(m).forEach(v=>{if(v&&v.isTexture)v.dispose()});m.dispose()})}});envT.dispose()}
 resize();
 return{THREE,scene,camera,renderer,balls,mats,place,heightAt:heightAtS,setArena,setMarker,setTheme,tick,boom,kick,ballMat,setBallColor,resize,render,dispose,R,BR,TH,mobile:mob}}
window.BallArena={create,R,BR,TH,heightAt};
})();
