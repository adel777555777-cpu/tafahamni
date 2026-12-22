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
 renderer.setPixelRatio(Math.min(window.devicePixelRatio||1,mob?1.6:2));
 renderer.setClearColor(0x000000,1);renderer.toneMapping=THREE.ACESFilmicToneMapping;renderer.toneMappingExposure=1.1;
 renderer.shadowMap.enabled=true;renderer.shadowMap.type=THREE.PCFSoftShadowMap;
 const L3=window.LaserArena3D;const scene=new THREE.Scene();scene.background=L3.skyTex(THREE);
 const camera=new THREE.PerspectiveCamera(38,1,0.5,200);

 /* reflections: a dim room with one soft overhead panel (gives the balls their highlight) */
 const pm=new THREE.PMREMGenerator(renderer);const es=new THREE.Scene();
 es.add(new THREE.Mesh(new THREE.BoxGeometry(30,30,30),new THREE.MeshBasicMaterial({color:0x0c0a08,side:THREE.BackSide})));
 const pan=new THREE.Mesh(new THREE.PlaneGeometry(10,10),new THREE.MeshBasicMaterial({color:0xffffff}));pan.position.set(2,14,-2);pan.rotation.x=Math.PI/2;es.add(pan);
 const pan2=new THREE.Mesh(new THREE.PlaneGeometry(14,4),new THREE.MeshBasicMaterial({color:0x6a5a48}));pan2.position.set(0,3,14.5);pan2.rotation.y=Math.PI;es.add(pan2);
 const envT=pm.fromScene(es,0.04).texture;scene.environment=envT;pm.dispose();

 /* arena: the laser arena's floor, with a glowing edge and the rock under it */
 const arena=new THREE.Group();scene.add(arena);
 const top=new THREE.Mesh(new THREE.CylinderGeometry(R,R,0.02,128),new THREE.MeshStandardMaterial({map:L3.stoneTex(THREE),roughness:0.92,envMapIntensity:0}));
 top.position.y=-0.01;top.receiveShadow=true;arena.add(top);
 const rockM=new THREE.MeshStandardMaterial({color:0x8e8496,roughness:0.95,flatShading:true,envMapIntensity:0});
 const cliff=new THREE.Mesh(new THREE.CylinderGeometry(R*0.995,R*0.62,4.2,34,4),rockM);cliff.position.y=-2.13;
 {const p=cliff.geometry.attributes.position,r=rng(21);for(let i=0;i<p.count;i++)if(p.getY(i)<2){const k=1+(r()-.5)*.14;p.setX(i,p.getX(i)*k);p.setZ(i,p.getZ(i)*k)}cliff.geometry.computeVertexNormals()}
 cliff.receiveShadow=true;arena.add(cliff);
 const ringM=(c,o)=>new THREE.MeshBasicMaterial({color:c,transparent:true,opacity:o,depthWrite:false});
 [[0.09,0x8ff6ff,1],[0.2,0x2fd8ff,.35]].forEach(([w,c,o])=>{const b=new THREE.Mesh(new THREE.TorusGeometry(R-0.06,w,8,128),ringM(c,o));b.rotation.x=-Math.PI/2;b.position.y=0.03;arena.add(b)});
 {const cM=new THREE.MeshStandardMaterial({color:0xc9b8ee,roughness:1,envMapIntensity:0}),r=rng(41);
  for(let i=0;i<40;i++){const a=r()*Math.PI*2,d=R+4+r()*22;const c=new THREE.Mesh(new THREE.SphereGeometry(1.4+r()*2.4,10,8),cM);c.scale.y=.42;c.position.set(Math.cos(a)*d,-4-r()*4,Math.sin(a)*d);scene.add(c)}}

 /* balls: 2 blue, 2 green (r82: نفس لون الفريق) */
 const ballGeo=new THREE.SphereGeometry(BR,mob?40:64,mob?28:48);
 const mats=[new THREE.MeshStandardMaterial({color:0x16b85a,roughness:0.42,metalness:0,envMapIntensity:0.7}),new THREE.MeshStandardMaterial({color:0x1f45f0,roughness:0.42,metalness:0,envMapIntensity:0.7})];
 const balls=[0,0,1,1].map(t=>{const b=new THREE.Mesh(ballGeo,mats[t]);b.castShadow=true;b.receiveShadow=true;b.userData.t=t;scene.add(b);return b});
 const place=(i,x,z,y)=>{balls[i].position.set(x,(y==null?heightAt(x,z):y)+BR,z)};
 /* the reference layout: reds back-right, blues front-left */
 (opt.layout||[[1.45,-2.75],[2.85,-0.35],[-2.75,-1.25],[-1.45,0.85]]).forEach(([x,z],i)=>place(i,x,z));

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
 function render(){renderer.render(scene,camera)}
 function dispose(){renderer.dispose();scene.traverse(o=>{if(o.geometry)o.geometry.dispose();if(o.material){[].concat(o.material).forEach(m=>{Object.values(m).forEach(v=>{if(v&&v.isTexture)v.dispose()});m.dispose()})}});envT.dispose()}
 resize();
 return{THREE,scene,camera,renderer,balls,mats,place,heightAt:heightAtS,setArena,setMarker,resize,render,dispose,R,BR,TH,mobile:mob}}
window.BallArena={create,R,BR,TH,heightAt};
})();
