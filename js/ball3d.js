/* تحدي الكرات — مشهد الساحة ثلاثي الأبعاد (Three.js r158)
   ساحة ترابية دائرية مرتفعة لها سماكة، دائرتين طباشير، خلفية سوداء، 4 كرات (2 زرق و2 حمر)،
   إضاءة علوية وظلال، وكاميرا علوية مائلة ثابتة. الوحدات بالمتر تقريبًا: نصف القطر 5. */
(function(){
"use strict";
const R=5,TH=0.85,BR=0.38,RING=[0.835,0.345];
/* seeded random + smooth noise (the arena looks the same on every device) */
function rng(s){return()=>{s|=0;s=s+0x6D2B79F5|0;let t=Math.imul(s^s>>>15,1|s);t=t+Math.imul(t^t>>>7,61|t)^t;return((t^t>>>14)>>>0)/4294967296}}
function noise1(seed,n){const r=rng(seed),v=[...Array(n)].map(()=>r()*2-1);return a=>{const x=(a/(Math.PI*2))*n,i=Math.floor(x),f=x-i,s=f*f*(3-2*f);const p=((i%n)+n)%n;return v[p]*(1-s)+v[(p+1)%n]*s}}
function noise2(seed){const r=rng(seed),N=64,g=[...Array(N*N)].map(()=>r()*2-1);const at=(i,j)=>g[((j%N+N)%N)*N+((i%N+N)%N)];
 return(x,y)=>{const i=Math.floor(x),j=Math.floor(y),fx=x-i,fy=y-j,sx=fx*fx*(3-2*fx),sy=fy*fy*(3-2*fy);const a=at(i,j)*(1-sx)+at(i+1,j)*sx,b=at(i,j+1)*(1-sx)+at(i+1,j+1)*sx;return a*(1-sy)+b*sy}}
const eN1=noise1(11,23),eN2=noise1(29,97),hN=noise2(5);
const edgeR=a=>R*(1+0.006*eN1(a)+0.004*eN2(a));
const topH=(x,z)=>0.010*hN(x*1.3+20,z*1.3+20)+0.004*hN(x*4.1,z*4.1);
const BEV=0.16,DROP=0.09;
function heightAt(x,z){const r=Math.hypot(x,z),re=edgeR(Math.atan2(z,x));let y=topH(x,z);const k=(r-(re-BEV))/BEV;if(k>0)y-=DROP*k*k;return y}

/* ------------ textures ------------ */
function loadImg(src){return new Promise((res,rej)=>{const i=new Image();i.decoding="async";i.onload=()=>res(i);i.onerror=()=>rej(new Error(src));i.src=src})}
/* the dirt photo with the two chalk rings painted on it (one texture across the whole top) */
function topCanvas(img,S){const c=document.createElement("canvas");c.width=c.height=S;const x=c.getContext("2d");
 x.filter="saturate(0.82) brightness(1.04)";x.drawImage(img,0,0,S,S);x.filter="none";
 const px=u=>(u/(2*R)+.5)*S, sc=S/(2*R);
 const r=rng(77);
 RING.forEach((k,ri)=>{const rad=R*k*sc,w=0.058*sc,n=Math.round(rad*2*Math.PI/(w*0.6));const gap=noise1(100+ri,ri?9:15),wob=noise1(200+ri,31);
  for(let i=0;i<n;i++){const a=i/n*Math.PI*2;const g=gap(a);if(g<-0.82)continue;
   const rr=rad+wob(a)*w*0.6;const cx=S/2+Math.cos(a)*rr,cy=S/2+Math.sin(a)*rr;
   const al=(0.5+0.3*r())*(g<-0.66?0.5:1);
   for(let k2=0;k2<3;k2++){const ox=(r()-.5)*w*0.7,oy=(r()-.5)*w*0.7,s=w*(0.35+0.3*r());x.fillStyle=`rgba(236,232,222,${(al*(0.55+0.45*r())).toFixed(3)})`;x.beginPath();x.ellipse(cx+ox,cy+oy,s,s*0.7,a,0,Math.PI*2);x.fill()}}
  /* chalk dust around the line */
  for(let i=0;i<n*0.8;i++){const a=r()*Math.PI*2;const rr=rad+(r()-.5)*w*3.2;x.fillStyle=`rgba(230,224,210,${(0.05+0.07*r()).toFixed(3)})`;x.beginPath();x.arc(S/2+Math.cos(a)*rr,S/2+Math.sin(a)*rr,w*(0.15+0.25*r()),0,Math.PI*2);x.fill()}});
 /* soft darkening toward the rim, like the photo */
 const gr=x.createRadialGradient(S/2,S/2,S*0.30,S/2,S/2,S*0.52);gr.addColorStop(0,"rgba(0,0,0,0)");gr.addColorStop(1,"rgba(30,18,8,0.28)");x.fillStyle=gr;x.fillRect(0,0,S,S);
 return c}

/* ------------ geometry ------------ */
function topGeo(THREE,NS,NR){const pos=[],uv=[],idx=[];
 pos.push(0,heightAt(0,0),0);uv.push(.5,.5);
 for(let j=1;j<=NR;j++){const t=j/NR;const f=t<0.85?t/0.85*0.93:0.93+(t-0.85)/0.15*0.07;
  for(let i=0;i<NS;i++){const a=i/NS*Math.PI*2;const rr=edgeR(a)*f;const x=Math.cos(a)*rr,z=Math.sin(a)*rr;pos.push(x,heightAt(x,z),z);uv.push(x/(2*R)+.5,1-(z/(2*R)+.5))}}
 for(let i=0;i<NS;i++)idx.push(0,1+(i+1)%NS,1+i);
 for(let j=1;j<NR;j++){const a0=1+(j-1)*NS,b0=1+j*NS;for(let i=0;i<NS;i++){const i1=(i+1)%NS;idx.push(a0+i,a0+i1,b0+i,a0+i1,b0+i1,b0+i)}}
 const g=new THREE.BufferGeometry();g.setAttribute("position",new THREE.Float32BufferAttribute(pos,3));g.setAttribute("uv",new THREE.Float32BufferAttribute(uv,2));g.setIndex(idx);g.computeVertexNormals();return g}
function sideGeo(THREE,NS,NV){const pos=[],uv=[],idx=[],sN=noise2(9);
 for(let j=0;j<=NV;j++){const t=j/NV;
  for(let i=0;i<=NS;i++){const a=(i%NS)/NS*Math.PI*2;const re=edgeR(a);const yTop=heightAt(Math.cos(a)*re,Math.sin(a)*re);
   const y=yTop+(-TH-yTop)*t;const crumb=0.045*sN(i/NS*90,t*4)+0.02*sN(i/NS*260,t*11);const rr=re*(1+0.018*t)+crumb*Math.min(1,t*3);
   pos.push(Math.cos(a)*rr,y,Math.sin(a)*rr);uv.push(i/NS*(2*Math.PI*R)/7,(yTop-y)/7)}}
 for(let j=0;j<NV;j++)for(let i=0;i<NS;i++){const a=j*(NS+1)+i,b=a+NS+1;idx.push(a,a+1,b,a+1,b+1,b)}
 const g=new THREE.BufferGeometry();g.setAttribute("position",new THREE.Float32BufferAttribute(pos,3));g.setAttribute("uv",new THREE.Float32BufferAttribute(uv,2));g.setIndex(idx);g.computeVertexNormals();return g}

/* ------------ scene ------------ */
async function create(THREE,canvas,opt){opt=opt||{};
 const mob=opt.mobile!=null?opt.mobile:matchMedia("(pointer:coarse)").matches||Math.min(screen.width,screen.height)<700;
 const base=opt.base||"tex/";
 const renderer=new THREE.WebGLRenderer({canvas,antialias:true,alpha:false,powerPreference:"high-performance"});
 renderer.setPixelRatio(Math.min(window.devicePixelRatio||1,mob?1.6:2));
 renderer.setClearColor(0x000000,1);renderer.toneMapping=THREE.ACESFilmicToneMapping;renderer.toneMappingExposure=1.15;
 renderer.shadowMap.enabled=true;renderer.shadowMap.type=THREE.PCFSoftShadowMap;
 const scene=new THREE.Scene();
 const camera=new THREE.PerspectiveCamera(30,1,0.5,120);

 /* reflections: a dim room with one soft overhead panel (gives the balls their highlight) */
 const pm=new THREE.PMREMGenerator(renderer);const es=new THREE.Scene();
 es.add(new THREE.Mesh(new THREE.BoxGeometry(30,30,30),new THREE.MeshBasicMaterial({color:0x0c0a08,side:THREE.BackSide})));
 const pan=new THREE.Mesh(new THREE.PlaneGeometry(10,10),new THREE.MeshBasicMaterial({color:0xffffff}));pan.position.set(2,14,-2);pan.rotation.x=Math.PI/2;es.add(pan);
 const pan2=new THREE.Mesh(new THREE.PlaneGeometry(14,4),new THREE.MeshBasicMaterial({color:0x6a5a48}));pan2.position.set(0,3,14.5);pan2.rotation.y=Math.PI;es.add(pan2);
 const envT=pm.fromScene(es,0.04).texture;scene.environment=envT;pm.dispose();

 /* textures */
 const [dImg,nImg,rImg]=await Promise.all([loadImg(base+(mob?"dirt_diff_1k.jpg":"dirt_diff_2k.jpg")),loadImg(base+"dirt_nor_1k.jpg"),loadImg(base+"dirt_rough_1k.jpg")]);
 const S=mob?1024:2048;const aniso=Math.min(8,renderer.capabilities.getMaxAnisotropy());
 const tTop=new THREE.CanvasTexture(topCanvas(dImg,S));tTop.colorSpace=THREE.SRGBColorSpace;tTop.anisotropy=aniso;
 const tN=new THREE.Texture(nImg);tN.needsUpdate=true;tN.anisotropy=aniso;
 const tR=new THREE.Texture(rImg);tR.needsUpdate=true;
 const tSide=new THREE.Texture(dImg);tSide.needsUpdate=true;tSide.colorSpace=THREE.SRGBColorSpace;tSide.wrapS=tSide.wrapT=THREE.RepeatWrapping;
 const tSideN=new THREE.Texture(nImg);tSideN.needsUpdate=true;tSideN.wrapS=tSideN.wrapT=THREE.RepeatWrapping;

 /* arena */
 const arena=new THREE.Group();scene.add(arena);
 const top=new THREE.Mesh(topGeo(THREE,mob?160:256,mob?36:56),new THREE.MeshStandardMaterial({map:tTop,normalMap:tN,normalScale:new THREE.Vector2(0.9,0.9),roughnessMap:tR,roughness:1,metalness:0,envMapIntensity:0.35}));
 top.receiveShadow=true;arena.add(top);
 const side=new THREE.Mesh(sideGeo(THREE,mob?160:256,mob?10:16),new THREE.MeshStandardMaterial({map:tSide,normalMap:tSideN,normalScale:new THREE.Vector2(1.4,1.4),color:0x8f8070,roughness:1,metalness:0,envMapIntensity:0.3}));
 side.receiveShadow=true;side.castShadow=false;arena.add(side);
 /* small pebbles scattered on the dirt */
 {const r=rng(321),n=mob?120:220;const g=new THREE.IcosahedronGeometry(1,1);const p=g.attributes.position;for(let i=0;i<p.count;i++){const k=0.75+r()*0.5;p.setXYZ(i,p.getX(i)*k,p.getY(i)*k,p.getZ(i)*k)}g.computeVertexNormals();
  const m=new THREE.MeshStandardMaterial({roughness:0.95,metalness:0});const im=new THREE.InstancedMesh(g,m,n);const M=new THREE.Matrix4(),Q=new THREE.Quaternion(),E=new THREE.Euler(),P=new THREE.Vector3(),Sc=new THREE.Vector3(),C=new THREE.Color();
  for(let i=0;i<n;i++){let x,z;do{x=(r()*2-1)*R;z=(r()*2-1)*R}while(Math.hypot(x,z)>R*0.96);const s=0.014+Math.pow(r(),2.4)*0.06;
   P.set(x,heightAt(x,z)+s*0.25,z);E.set(r()*3,r()*3,r()*3);Q.setFromEuler(E);Sc.set(s,s*(0.45+r()*0.3),s*(0.8+r()*0.4));M.compose(P,Q,Sc);im.setMatrixAt(i,M);
   const l=0.16+r()*0.2;C.setRGB(l*1.1,l*0.9,l*0.7);im.setColorAt(i,C)}
  im.castShadow=!mob;im.receiveShadow=true;arena.add(im)}

 /* balls: 2 blue, 2 green (r82: نفس لون الفريق) */
 const ballGeo=new THREE.SphereGeometry(BR,mob?40:64,mob?28:48);
 const mats=[new THREE.MeshStandardMaterial({color:0x16b85a,roughness:0.42,metalness:0,envMapIntensity:0.7}),new THREE.MeshStandardMaterial({color:0x1f45f0,roughness:0.42,metalness:0,envMapIntensity:0.7})];
 const balls=[0,0,1,1].map(t=>{const b=new THREE.Mesh(ballGeo,mats[t]);b.castShadow=true;b.receiveShadow=true;b.userData.t=t;scene.add(b);return b});
 const place=(i,x,z,y)=>{balls[i].position.set(x,(y==null?heightAt(x,z):y)+BR,z)};
 /* the reference layout: reds back-right, blues front-left */
 (opt.layout||[[1.45,-2.75],[2.85,-0.35],[-2.75,-1.25],[-1.45,0.85]]).forEach(([x,z],i)=>place(i,x,z));

 /* light: overhead key from the back right, soft fill */
 scene.add(new THREE.HemisphereLight(0xfff2e0,0x1a120a,0.55));
 const key=new THREE.DirectionalLight(0xfff4e6,2.6);key.position.set(3.2,11,-4.2);key.target.position.set(0,0,0);scene.add(key,key.target);
 key.castShadow=true;key.shadow.mapSize.set(mob?1024:2048,mob?1024:2048);const sc=key.shadow.camera;sc.left=-6.4;sc.right=6.4;sc.top=6.4;sc.bottom=-6.4;sc.near=2;sc.far=26;key.shadow.bias=-0.0004;key.shadow.normalBias=0.02;
 const fill=new THREE.DirectionalLight(0xffe8cc,0.55);fill.position.set(-4,5,8);scene.add(fill);const front=new THREE.DirectionalLight(0xfff0e0,1.0);front.position.set(-5,1.2,10);scene.add(front);

 /* fixed camera: high and tilted, the whole arena and its thickness in view */
 const EL=38*Math.PI/180,tgt=new THREE.Vector3(0,-0.35,0.15);
 const rim=[];for(let i=0;i<48;i++){const a=i/48*Math.PI*2,re=edgeR(a)*1.02;rim.push(new THREE.Vector3(Math.cos(a)*re,0.1,Math.sin(a)*re),new THREE.Vector3(Math.cos(a)*re*1.02,-TH,Math.sin(a)*re*1.02))}
 function fit(w,h){camera.aspect=w/h;const land=w/h>1.15;const fx=opt.fx||(land?0.62:0.93),fy=opt.fy||(land?0.92:0.88);
  let lo=5,hi=200;const v=new THREE.Vector3();
  const fs=FX.fs;for(let k=0;k<30;k++){const d=(lo+hi)/2;camera.position.set(tgt.x,tgt.y+Math.sin(EL)*d,tgt.z+Math.cos(EL)*d);camera.lookAt(tgt);camera.updateProjectionMatrix();camera.updateMatrixWorld();
   let ok=true;for(const p of rim){v.set(p.x*fs,p.y,p.z*fs).project(camera);if(Math.abs(v.x)>fx||Math.abs(v.y)>fy){ok=false;break}}if(ok)hi=d;else lo=d}
  const d=hi;camera.position.set(tgt.x,tgt.y+Math.sin(EL)*d,tgt.z+Math.cos(EL)*d);camera.lookAt(tgt);camera.updateProjectionMatrix()}
 function resize(){const w=canvas.clientWidth||300,h=canvas.clientHeight||200;renderer.setSize(w,h,false);fit(w,h);render()}
 /* the shrinking floor, the red zone that is about to go, and the holes (open: black with a bright rim; coming: a pulsing yellow ring) */
 const FX={s:1,fs:1,rk:"",hk:"",red:null,hs:[]};
 const redMat=new THREE.MeshBasicMaterial({color:0xff2a2a,transparent:true,opacity:.45,depthWrite:false,side:THREE.DoubleSide});
 const holeMat=new THREE.MeshBasicMaterial({color:0x040302,depthWrite:true});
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
window.BallArena={create,R,BR,TH,RING,heightAt};
})();
