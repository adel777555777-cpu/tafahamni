/* تفهمني — مشاهد البث: شاشة النتائج بين المراحل + لحظة التتويج
   كل المشهد محسوب من وقت بدايته (t0 بساعة الهوست)، فالهوست واللاعبين يشوفون نفس اللحظة،
   واللي يرجع بعد انقطاع يدخل على اللحظة الحالية. عدّاد النقاط عرض فقط ولا يحسب أي نقاط. */
(()=>{"use strict";
const SHOW={};window.SHOW=SHOW;
const VL={w:1600,h:900},VP={w:900,h:1600};
const RES_MS=12000;
const E=(t,c,h)=>{const e=document.createElement(t);if(c)e.className=c;if(h!=null)e.innerHTML=h;return e};
const es=s=>String(s==null?"":s).replace(/[&<>"']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));
const cl=(v,a,b)=>v<a?a:v>b?b:v;
const ease=k=>1-Math.pow(1-cl(k,0,1),3);
const tcOf=t=>{try{if(typeof TC!=="undefined"&&TC[t])return TC[t]}catch(e){}return["#2ee66b","#3b8bff"][t]||"#ffd23f"};
const hx=c=>{c=String(c||"#ffd23f").replace("#","");if(c.length===3)c=c.split("").map(x=>x+x).join("");const v=parseInt(c,16);return[(v>>16)&255,(v>>8)&255,v&255]};
const rgba=(c,a)=>{const[r,g,b]=hx(c);return`rgba(${r},${g},${b},${a})`};
const darken=(c,k)=>{const[r,g,b]=hx(c);return`rgb(${Math.round(r*(1-k))},${Math.round(g*(1-k))},${Math.round(b*(1-k))})`};
const lighten=(c,k)=>{const[r,g,b]=hx(c);return`rgb(${Math.round(r+(255-r)*k)},${Math.round(g+(255-g)*k)},${Math.round(b+(255-b)*k)})`};
const RM=()=>{try{return matchMedia("(prefers-reduced-motion: reduce)").matches}catch(e){return false}};
const LOGO="img/logo.webp";let HOSTIMG="img/host.webp";{const i=new Image();i.onload=()=>{HOSTIMG="img/duck.webp"};i.src="img/duck.webp"}(new Image()).src=LOGO;

/* ===== الصوت: مؤلف بالكود، الصوت الرئيسي على جهاز الهوست، وكل جهاز يتحكم بمستواه ===== */
const AU={c:null,m:null,nb:null,mus:0};
let role="player";
function vol(){try{if(typeof S!=="undefined"&&S.set&&S.set.snd===false)return 0}catch(e){}const v=localStorage.getItem("tvVol_"+role);return v!=null?+v:(role==="host"?.9:0)}
function ac(){if(!vol())return null;try{if(!AU.c){AU.c=new (window.AudioContext||window.webkitAudioContext)();AU.m=AU.c.createGain();const cmp=AU.c.createDynamicsCompressor();AU.m.connect(cmp);cmp.connect(AU.c.destination)}AU.m.gain.value=vol();if(AU.c.state==="suspended")AU.c.resume();return AU.c}catch(e){return null}}
function nbuf(c){if(!AU.nb){const n=c.sampleRate*2,b=c.createBuffer(1,n,c.sampleRate),d=b.getChannelData(0);for(let i=0;i<n;i++)d[i]=Math.random()*2-1;AU.nb=b}return AU.nb}
function tone(f,d,o={}){const c=ac();if(!c)return;const t=c.currentTime+(o.at||0);const os=c.createOscillator(),g=c.createGain();os.type=o.type||"sine";os.frequency.setValueAtTime(f,t);if(o.to)os.frequency.exponentialRampToValueAtTime(o.to,t+d);if(o.det)os.detune.value=o.det;const v=o.v||.2;g.gain.setValueAtTime(0,t);g.gain.linearRampToValueAtTime(v,t+(o.a||.008));g.gain.exponentialRampToValueAtTime(.0008,t+d);let out=g;if(o.lp){const f2=c.createBiquadFilter();f2.type="lowpass";f2.frequency.setValueAtTime(o.lp,t);if(o.lpTo)f2.frequency.exponentialRampToValueAtTime(o.lpTo,t+d);g.connect(f2);out=f2}os.connect(g);out.connect(AU.m);os.start(t);os.stop(t+d+.05)}
function noise(d,o={}){const c=ac();if(!c)return;const t=c.currentTime+(o.at||0);const s=c.createBufferSource();s.buffer=nbuf(c);s.loop=true;const f=c.createBiquadFilter();f.type=o.ft||"bandpass";f.frequency.setValueAtTime(o.f||1000,t);if(o.fTo)f.frequency.exponentialRampToValueAtTime(o.fTo,t+d);f.Q.value=o.q||.8;const g=c.createGain();const v=o.v||.2;g.gain.setValueAtTime(0,t);g.gain.linearRampToValueAtTime(v,t+(o.a||.01));if(o.hold)g.gain.setValueAtTime(v,t+o.hold);g.gain.exponentialRampToValueAtTime(.0008,t+d);s.connect(f);f.connect(g);g.connect(AU.m);s.start(t,Math.random());s.stop(t+d+.05)}
const SND={
 tick:p=>tone(520+760*p,.06,{type:"triangle",v:.16}),
 whoosh:()=>noise(.7,{f:300,fTo:3200,q:1.2,v:.25,a:.25}),
 boom:()=>{tone(140,.6,{to:38,v:.55});noise(.35,{ft:"lowpass",f:900,v:.3})},
 pop:()=>{tone(784,.14,{type:"square",v:.08,to:1568});tone(1568,.3,{type:"sine",v:.08,at:.08})},
 coin:()=>{tone(988,.09,{type:"square",v:.09});tone(1319,.35,{type:"square",v:.09,at:.08})},
 cheer:(d=2.6)=>{noise(d,{f:950,q:.6,v:.22,a:.35,hold:d*.35});noise(d,{f:2600,q:.9,v:.12,a:.3,hold:d*.3});for(let i=0;i<26;i++)noise(.05,{f:1500+Math.random()*2500,q:2,v:.12*Math.random(),at:Math.random()*d*.85,ft:"bandpass"})},
 heart:()=>{tone(70,.18,{to:42,v:.9});tone(66,.2,{to:40,v:.7,at:.24})},
 roll:(d=2)=>{const c=ac();if(!c)return;for(let i=0;i<d*22;i++){noise(.05,{ft:"highpass",f:1800,v:.05+.18*(i/(d*22)),at:i/22})}},
 roar:(d=2)=>noise(d,{f:700,fTo:1400,q:.5,v:.3,a:d*.8}),
 shimmer:()=>[1568,1976,2349,2637,3136].forEach((f,i)=>tone(f,.5,{v:.05,at:i*.06})),
 fw:()=>{tone(90,.4,{to:40,v:.3});for(let i=0;i<10;i++)noise(.04,{ft:"highpass",f:3000,v:.06,at:.15+Math.random()*.5})},
 brass:(f,d,at)=>{tone(f,d,{type:"sawtooth",v:.09,a:.04,lp:900,lpTo:2600,at});tone(f*1.005,d,{type:"sawtooth",v:.07,a:.05,lp:900,lpTo:2400,at})},
 fanfare(){const N={G4:392,C5:523.25,E5:659.25,G5:783.99,C6:1046.5,A4:440,F5:698.46,D5:587.33,B4:493.88};const seq=[["G4",0,.16],["C5",.18,.16],["E5",.36,.16],["G5",.54,.5],["E5",1.08,.16],["G5",1.26,1.3]];seq.forEach(([n,a,d])=>this.brass(N[n],d,a));[N.C5,N.E5,N.G5,N.C6].forEach(f=>this.brass(f,1.6,1.26));tone(98,.5,{to:60,v:.5,at:0});tone(98,.5,{to:60,v:.5,at:.54});tone(130,1.2,{to:65,v:.55,at:1.26})}
};
/* موسيقى احتفال هادئة تدور بعد التتويج */
function musicStart(){musicStop();return;const c=ac();if(!c)return;let step=0;const bpm=118,sp=60/bpm/2;const prog=[[261.63,329.63,392],[220,261.63,329.63],[174.61,220,261.63],[196,246.94,293.66]];const mel=[784,659,784,880,784,659,587,659,523,587,659,784,659,587,523,0];
 AU.mus=setInterval(()=>{const c2=ac();if(!c2){musicStop();return}const bar=Math.floor(step/8)%4,ch=prog[bar];const s=step%8;
  if(s===0)ch.forEach(f=>tone(f,sp*7,{type:"triangle",v:.035,a:.08}));
  if(s%2===0)tone(ch[0]/2,sp*1.6,{type:"sine",v:.16});
  if(s%2===1)noise(.05,{ft:"highpass",f:6000,v:.04});
  if(s===4)noise(.12,{f:1800,q:.7,v:.06});
  const m=mel[step%16];if(m&&step%2===0)tone(m,sp*1.8,{type:"square",v:.025,lp:2400});
  step++},sp*1000)}
function musicStop(){if(AU.mus){clearInterval(AU.mus);AU.mus=0}}

/* ===== الحالة ===== */
let root=null,box=null,bg=null,fx=null,bx=null,fxx=null,raf=0,B=null,mode="",T=["",""],off=0,ori="L",K=1,W=0,H=0,DPR=1,q=0,closedId=null,me=null;
let t0=0,lastE=-1,stad=null,crowd=[],flashes=[],parts=[],beamT=null,dimV=0,zoom=1,shakeT=0,lastF=0,slow=0,fr=0,ctl=null,cdEl=null,plan=null,els={},rm=false,emitR=0;
const V=()=>ori==="L"?VL:VP;
const now=()=>Date.now()+off;

SHOW.active=()=>!!root;
SHOW.sync=(b,teams,nowMs,rl,meInfo)=>{
 /* r83: نتيجة الجولة صارت مشهد «rr» في net.js، والتتويج باقي هنا */if(!b||b.k!=="final"||(window.NET&&NET.MODE&&NET.MODE.md==="ind")){if(root)close();return false}
 off=(nowMs||Date.now())-Date.now();role=rl||"player";me=meInfo||null;
 const id=b.id8||(b.k+":"+(b.st||0));
 if(closedId===id){if(root)close(true);return true}
 if(!root||!B||B.id8!==b.id8||mode!==b.k){open(b,teams||T)}else{B=b;T=teams||T}
 return true};
SHOW.close=()=>close();

function close(keep){if(!root)return;cancelAnimationFrame(raf);raf=0;musicStop();removeEventListener("resize",onRs);root.remove();root=null;parts=[];if(!keep)B=null}

function open(b,teams){if(root)close();B=b;T=teams;mode=b.k;rm=RM();
 t0=b.t0||(b.k==="res"&&b.until?b.until-RES_MS:now());
 q=(navigator.hardwareConcurrency&&navigator.hardwareConcurrency<=4)||(navigator.deviceMemory&&navigator.deviceMemory<=3)?1:0;slow=0;fr=0;
 root=E("div",mode==="res"?"tv-res":"tv-crown");root.id="tvShow";if(HOSTIMG.indexOf("duck")>0)root.classList.add("dk");if(rm)root.classList.add("rm");root.setAttribute("role","dialog");root.setAttribute("aria-label",mode==="res"?"نتيجة المرحلة":"التتويج");
 bg=E("canvas","tv-bg");fx=E("canvas","tv-fx");box=E("div","tv-box");
 root.append(bg,box,fx);bx=bg.getContext("2d");fxx=fx.getContext("2d");
 const fl=E("div","tv-flash"),sw=E("div","tv-sweep");root.append(fl,sw);els={fl,sw};
 document.body.appendChild(root);
 ori=root.clientHeight>root.clientWidth*1.05?"P":"L";root.classList.toggle("tv-port",ori==="P");
 if(mode==="res")buildRes();else buildCrown();
 buildCtl();
 resize();addEventListener("resize",onRs);
 const e=(now()-t0)/1000;lastE=e;root.classList.add("nt");step(e,true);requestAnimationFrame(()=>root&&root.classList.remove("nt"));
 parts=[];lastF=performance.now();raf=requestAnimationFrame(frame)}

let rsT=0;function onRs(){clearTimeout(rsT);rsT=setTimeout(()=>{if(!root)return;const o=root.clientHeight>root.clientWidth*1.05?"P":"L";if(o!==ori){const b=B,t=T;close(true);open(b,t)}else resize()},120)}

function resize(){W=(root&&root.clientWidth)||innerWidth;H=(root&&root.clientHeight)||innerHeight;DPR=Math.min(q?1:1.6,window.devicePixelRatio||1);
 [bg,fx].forEach(c=>{c.width=Math.round(W*DPR);c.height=Math.round(H*DPR)});
 const v=V();K=Math.min(W/v.w,H/v.h);applyCam();stad=drawStadium();place()}
function applyCam(sx=0,sy=0){if(!box)return;box.style.transform=`translate(-50%,-50%) translate(${sx}px,${sy}px) scale(${K*zoom})`}
/* تحويل إحداثيات المشهد الافتراضي إلى بكسل الشاشة */
function v2s(x,y){const v=V();return[(W/2+(x-v.w/2)*K*zoom)*DPR,(H/2+(y-v.h/2)*K*zoom)*DPR]}
function put(el,x,y,w,h){Object.assign(el.style,{left:x+"px",top:y+"px",width:w+"px",height:h+"px"})}

/* ===== الملعب: يرسم مرة وحدة، والحركة (كشافات، فلاشات) فوقه كل إطار ===== */
let seed=7;const rnd=()=>{seed=(seed*16807)%2147483647;return(seed-1)/2147483646};
function drawStadium(){seed=7;const c=document.createElement("canvas");c.width=bg.width;c.height=bg.height;const x=c.getContext("2d");const w=c.width,h=c.height;crowd=[];
 let g=x.createLinearGradient(0,0,0,h);g.addColorStop(0,"#010409");g.addColorStop(.35,"#061827");g.addColorStop(.62,"#0a2233");g.addColorStop(1,"#02070c");x.fillStyle=g;x.fillRect(0,0,w,h);
 const cx=w/2,cy=h*.98,rows=q?26:38,port=ori==="P";
 const team=[tcOf(0),tcOf(1)];
 for(let i=rows;i>=0;i--){const t=i/rows;const rx=w*(port?.9:.62)+w*(port?1.1:.62)*t,ry=h*(port?.42:.36)+h*(port?.36:.5)*t;
  x.beginPath();x.ellipse(cx,cy,rx,ry,0,Math.PI,2*Math.PI);x.lineWidth=Math.max(2,h*.018);x.strokeStyle=`rgba(${10+t*8},${22+t*10},${32+t*12},1)`;x.stroke();
  const len=Math.PI*(rx+ry),step=Math.max(2.2,(1.5+t*4.5)*(w/1600)*1.4),n=Math.min(1400,Math.floor(len/step/2));
  for(let k=0;k<n;k++){const a=Math.PI+Math.PI*(k+rnd()*.6)/n;const px=cx+Math.cos(a)*rx,py=cy+Math.sin(a)*ry;if(py<h*.08||px<-4||px>w+4)continue;
   const side=px<cx?0:1,near=Math.abs(Math.cos(a));const s=(1+near*3.2+t*1.4)*(w/1600)*1.15;const r=rnd();
   let col;if(r<.2)col=rgba(team[side],.35+rnd()*.3);else{const l=12+rnd()*30;col=`hsl(${Math.floor(rnd()*360)},${10+rnd()*25}%,${l}%)`}
   x.fillStyle=col;x.fillRect(px-s/2,py-s,s,s*1.3);if(k%9===0)crowd.push([px,py-s*.5,s])}
  if(i%7===3){x.beginPath();x.ellipse(cx,cy,rx,ry,0,Math.PI*1.03,Math.PI*1.97);x.lineWidth=Math.max(1.5,h*.003);x.strokeStyle="rgba(255,230,170,.55)";x.shadowColor="rgba(255,210,120,.9)";x.shadowBlur=10*DPR;x.stroke();x.shadowBlur=0}}
 /* أرضية الملعب */
 const irx=w*(port?.9:.62),iry=h*(port?.42:.36);x.save();x.beginPath();x.ellipse(cx,cy,irx,iry,0,0,2*Math.PI);x.clip();
 g=x.createRadialGradient(cx,cy-iry*.3,10,cx,cy,irx);g.addColorStop(0,"#1f8a45");g.addColorStop(.6,"#11592b");g.addColorStop(1,"#062612");x.fillStyle=g;x.fillRect(0,0,w,h);
 for(let i=0;i<14;i++){if(i%2)continue;x.fillStyle="rgba(255,255,255,.035)";x.fillRect(cx-irx+i*irx*2/14,0,irx*2/14,h)}
 x.restore();
 /* أرضية المسرح اللامعة */
 g=x.createLinearGradient(0,h*.74,0,h);g.addColorStop(0,"rgba(4,6,10,0)");g.addColorStop(.35,"rgba(4,6,10,.85)");g.addColorStop(1,"#010203");x.fillStyle=g;x.fillRect(0,h*.74,w,h*.26);
 /* هيكل السقف */
 x.strokeStyle="#1a2633";x.lineWidth=Math.max(2,h*.006);const ty=h*.05,tb=h*.11;x.beginPath();x.moveTo(0,ty);x.lineTo(w,ty);x.moveTo(0,tb);x.lineTo(w,tb);const seg=w/28;for(let i=0;i<=28;i++){x.moveTo(i*seg,ty);x.lineTo((i+.5)*seg,tb);x.lineTo((i+1)*seg,ty)}x.stroke();
 x.strokeStyle="rgba(120,160,200,.18)";x.lineWidth=1;x.beginPath();x.moveTo(0,ty-2);x.lineTo(w,ty-2);x.stroke();
 /* أبراج الإضاءة */
 [[.06,.1],[.94,.1]].forEach(([fx_,fy])=>{const lx=w*fx_,ly=h*fy;const rg=x.createRadialGradient(lx,ly,2,lx,ly,w*.16);rg.addColorStop(0,"rgba(220,240,255,.55)");rg.addColorStop(.3,"rgba(150,200,255,.12)");rg.addColorStop(1,"rgba(0,0,0,0)");x.fillStyle=rg;x.fillRect(lx-w*.2,ly-w*.2,w*.4,w*.4);
  const s=w*.008;for(let r=0;r<3;r++)for(let k=0;k<5;k++){x.fillStyle="#f4fbff";x.shadowColor="#bfe2ff";x.shadowBlur=12*DPR;x.beginPath();x.arc(lx+(k-2)*s*1.6,ly+(r-1)*s*1.6,s*.55,0,7);x.fill()}x.shadowBlur=0});
 return c}

/* الكشافات: تتجه لهدف (فريق) أو تتمايل */
const BEAMS=[.13,.27,.4,.6,.73,.87];
function drawBeams(t,o){const w=bg.width,h=bg.height;const n=q?4:6;bx.save();bx.globalCompositeOperation="lighter";
 for(let i=0;i<n;i++){const f=BEAMS[q?[0,2,3,5][i]:i];const sx=w*f,sy=h*.09;let a=Math.PI/2+Math.sin(t*(o.spd||.55)+i*1.7)*(o.amp||.32);
  if(o.tg){const tg=o.tg[i%o.tg.length];const at=Math.atan2(tg[1]-sy,tg[0]-sx);a=a+(at-a)*(o.mix==null?1:o.mix)}
  const L=h*1.25,ww=w*(o.wd||.05),col=o.cols[i%o.cols.length],al=o.al==null?.22:o.al;const ex=sx+Math.cos(a)*L,ey=sy+Math.sin(a)*L,nx=-Math.sin(a),ny=Math.cos(a);
  const g=bx.createLinearGradient(sx,sy,ex,ey);g.addColorStop(0,rgba(col,al*1.6));g.addColorStop(.5,rgba(col,al*.55));g.addColorStop(1,rgba(col,0));bx.fillStyle=g;
  bx.beginPath();bx.moveTo(sx+nx*4,sy+ny*4);bx.lineTo(ex+nx*ww,ey+ny*ww);bx.lineTo(ex-nx*ww,ey-ny*ww);bx.lineTo(sx-nx*4,sy-ny*4);bx.closePath();bx.fill();
  const lg=bx.createRadialGradient(sx,sy,1,sx,sy,w*.018);lg.addColorStop(0,"rgba(255,255,255,.95)");lg.addColorStop(1,rgba(col,0));bx.fillStyle=lg;bx.fillRect(sx-w*.02,sy-w*.02,w*.04,w*.04);
  if(!q){const fy=h*.93;if(ey>fy){const k=(fy-sy)/(ey-sy),px=sx+(ex-sx)*k;const rg=bx.createRadialGradient(px,fy,1,px,fy,w*.07);rg.addColorStop(0,rgba(col,al*.9));rg.addColorStop(1,rgba(col,0));bx.fillStyle=rg;bx.save();bx.translate(px,fy);bx.scale(1,.25);bx.translate(-px,-fy);bx.fillRect(px-w*.08,fy-w*.08,w*.16,w*.16);bx.restore()}}}
 bx.restore()}
function drawBg(t,o){bx.globalCompositeOperation="source-over";bx.drawImage(stad,0,0);
 /* فلاشات الجمهور */
 if(!q&&!rm&&crowd.length){if(Math.random()<(o.fl||.35))flashes.push([crowd[(Math.random()*crowd.length)|0],t]);bx.save();bx.globalCompositeOperation="lighter";flashes=flashes.filter(([p,s])=>{const k=(t-s)/.12;if(k>1)return false;const r=p[2]*4*(1-k)+1;bx.fillStyle=`rgba(255,255,255,${.9*(1-k)})`;bx.beginPath();bx.arc(p[0],p[1],r,0,7);bx.fill();return true});bx.restore()}
 if(o.beams!==false)drawBeams(t,o);
 if(o.dim>0){bx.fillStyle=`rgba(0,0,0,${o.dim})`;bx.fillRect(0,0,bg.width,bg.height)}}

/* ===== الجزيئات: ألعاب نارية، شرار، قصاصات ===== */
const CAP=()=>q?380:1100;
function addP(p){if(parts.length<CAP())parts.push(p)}
function burst(x,y,cols,n,sp){n=q?Math.ceil(n/2):n;for(let i=0;i<n;i++){const a=Math.random()*7,s=(sp||5)*(.4+Math.random())*DPR;addP({x,y,vx:Math.cos(a)*s,vy:Math.sin(a)*s,g:.05*DPR,dr:.975,l:1,dl:.012+Math.random()*.012,c:cols[i%cols.length],r:(1.4+Math.random()*1.6)*DPR,k:"s"})}}
function rocket(cols){const w=fx.width,h=fx.height;addP({x:w*(.12+Math.random()*.76),y:h,vx:(Math.random()-.5)*1.2*DPR,vy:-(9+Math.random()*4)*DPR*(h/900/DPR),g:.12*DPR,dr:.995,l:1,dl:0,c:"#ffe9a8",r:2.2*DPR,k:"r",ty:h*(.14+Math.random()*.3),cols})}
function confetti(n,cols){const w=fx.width;for(let i=0;i<n;i++)addP({x:Math.random()*w,y:-20*DPR-Math.random()*fx.height*.3,vx:(Math.random()-.5)*1.5*DPR,vy:(1.2+Math.random()*1.8)*DPR,g:0,dr:1,l:1,dl:0,c:cols[i%cols.length],r:(5+Math.random()*6)*DPR,k:"c",a:Math.random()*7,va:(Math.random()-.5)*.25,ph:Math.random()*7})}
function sparkler(x,y,n){for(let i=0;i<n;i++){const a=-Math.PI/2+(Math.random()-.5)*.55,s=(7+Math.random()*7)*DPR*(fx.height/900/DPR);addP({x:x+(Math.random()-.5)*6*DPR,y,vx:Math.cos(a)*s,vy:Math.sin(a)*s,g:.22*DPR,dr:.985,l:1,dl:.018+Math.random()*.02,c:Math.random()<.3?"#ffffff":Math.random()<.5?"#ffe08a":"#ffb22e",r:(1+Math.random()*1.4)*DPR,k:"s"})}}
function drawFx(){const w=fx.width,h=fx.height;fxx.clearRect(0,0,w,h);fxx.globalCompositeOperation="lighter";
 parts=parts.filter(p=>{p.vx*=p.dr;p.vy=p.vy*p.dr+p.g;const ox=p.x,oy=p.y;p.x+=p.vx;p.y+=p.vy;p.l-=p.dl;
  if(p.k==="r"){if(p.y<=p.ty||p.vy>=0){burst(p.x,p.y,p.cols,70,5.2);if(!rm)SND.fw();return false}fxx.strokeStyle="rgba(255,220,150,.8)";fxx.lineWidth=p.r;fxx.beginPath();fxx.moveTo(ox,oy);fxx.lineTo(p.x+p.vx*-3,p.y+p.vy*-3);fxx.stroke();return true}
  if(p.k==="c"){p.a+=p.va;p.ph+=.08;p.x+=Math.sin(p.ph)*.8*DPR;if(p.y>h+30)return false;fxx.globalCompositeOperation="source-over";fxx.save();fxx.translate(p.x,p.y);fxx.rotate(p.a);fxx.scale(1,Math.abs(Math.cos(p.ph*1.3))+.15);fxx.fillStyle=p.c;fxx.fillRect(-p.r/2,-p.r/4,p.r,p.r/2);fxx.restore();fxx.globalCompositeOperation="lighter";return true}
  if(p.l<=0)return false;fxx.strokeStyle=p.c;fxx.globalAlpha=Math.max(0,p.l);fxx.lineWidth=p.r;fxx.beginPath();fxx.moveTo(ox,oy);fxx.lineTo(p.x,p.y);fxx.stroke();fxx.globalAlpha=1;return true});
 fxx.globalCompositeOperation="source-over"}

/* ===== حلقة الرسم ===== */
function frame(ts){if(!root)return;raf=requestAnimationFrame(frame);const dt=ts-lastF;lastF=ts;
 if(!q&&dt>34){slow++;if(slow>45){q=1;resize()}}else if(slow>0)slow-=.5;
 const e=(now()-t0)/1000;step(e,false);lastE=e}
/* حدث يقع لما الوقت يتعدى لحظته (وما يتكرر لو دخل اللاعب بعدها) */
/* r76: التتويج أسرع (نفس المراحل بنص الوقت) */const CRW=e=>e<9?e*2:e+9;
const hit=(e,at)=>(mode==="res"?lastE:CRW(lastE))<at&&e>=at;

/* ================== شاشة النتائج ================== */
function buildRes(){const gain=(B.gain||[0,0]).map(v=>+v||0),tot=(B.tot||[0,0]).map(v=>+v||0),bef=[tot[0]-gain[0],tot[1]-gain[1]];
 const g=[0,1].filter(t=>gain[t]>0).sort((a,b)=>gain[a]-gain[b]||a-b);const sl=g.length===2?3:3.6;let t=2;const slots=g.map(tm=>{const s={tm,s:t,dur:g.length===2?1.5:2};t+=sl;return s});
 plan={gain,tot,bef,slots,cele:t,steady:t+1.6,shown:[bef[0],bef[1]]};
 const sign=E("div","tv-sign",`<img src="${LOGO}" alt="تفهمني"><div class="tv-bulbs"></div>`);
 const lb=E("div","lb");const P=[0,1].map(tm=>{const p=E("div","lb-p t"+tm);p.style.setProperty("--tc",tcOf(tm));
  p.innerHTML=`<div class="lb-led"></div><div class="lb-plate"><b>${es(tnm(tm))}</b></div><div class="lb-ring"></div><div class="lb-gain">+${gain[tm]}</div><canvas class="lb-num"></canvas><div class="lb-lamps">${"<i></i>".repeat(7)}</div>`;lb.appendChild(p);return p});
 lb.appendChild(E("div","lb-seam"));
 const ld=tot[0]===tot[1]?-1:tot[0]>tot[1]?0:1;
 const lead=E("div","lb-lead",ld<0?`متعادلين <b>${tot[0]}</b> — <b>${tot[1]}</b>`:`المتصدر <b style="--lc:${tcOf(ld)};color:${tcOf(ld)};filter:brightness(.7)">${es(tnm(ld))}</b> بفارق <b>${Math.abs(tot[0]-tot[1])}</b>`);
 const host=E("div","tv-host",`<img src="${HOSTIMG}" alt="">`);
 const desk=E("div","tv-desk",deskSVG());
 const bub=E("div","tv-bub",es(B.q||""));
 const pl=(B.pl||[]);const pv=pl.map(p=>avatar(p));
 const nb=E("div","tv-nb",`<div class="nb-ring"><svg viewBox="0 0 100 100" aria-hidden="true"><circle class="tk" cx="50" cy="50" r="42"/><circle class="pr" cx="50" cy="50" r="42" pathLength="100"/></svg><b class="nb-n" dir="ltr"></b><i class="nb-sp"></i></div><div class="nb-tx"><b class="nb-t"></b><span class="nb-d"><i></i><i></i><i></i></span></div>`);
 const nxc=E("div","tv-nx",`<div class="nx-im"></div><div class="nx-tx"><span>اللعبة التالية</span><b></b></div>`);
 box.append(sign,lb,lead,host,desk,bub,...pv.map(x=>x.el),nxc,nb);
 els=Object.assign(els,{nb,nxc,sign,lb,P,lead,host,desk,bub,pv,cv:P.map(p=>p.querySelector(".lb-num")),gn:P.map(p=>p.querySelector(".lb-gain")),ring:P.map(p=>p.querySelector(".lb-ring"))})}
function tnm(t){const n=(T&&T[t])||(t?"الفريق الأزرق":"الفريق الأخضر");return n}
function avatar(p){const el=E("div","pv idle");const tm=p.t===1?1:0;el.style.setProperty("--tc",p.c&&false?p.c:tcOf(tm));el.style.setProperty("--dl",(Math.random()*1.5).toFixed(2)+"s");
 const nm=String(p.nm||"");el.style.setProperty("--fs",(nm.length>10?20:nm.length>7?23:26)+"px");
 if(me&&me.nm&&nm===me.nm&&(me.sd==null||me.sd===tm))el.classList.add("me");
 el.innerHTML=`<div class="pv-r"><div class="pv-i">${p.src?`<img src="${es(p.src)}" alt="">`:`<i>?</i>`}</div></div><div class="pv-n"><b>${es(nm)}</b></div>`;return{el,t:tm,p}}
function deskSVG(){return`<svg viewBox="0 0 420 170" preserveAspectRatio="none" width="100%" height="100%"><defs><linearGradient id="dkg" x1="0" x2="1"><stop offset="0" stop-color="#7a4c0b"/><stop offset=".2" stop-color="#ffe9a2"/><stop offset=".5" stop-color="#c98b21"/><stop offset=".8" stop-color="#fff1b8"/><stop offset="1" stop-color="#7a4c0b"/></linearGradient><linearGradient id="dkf" x1="0" x2="0" y1="0" y2="1"><stop offset="0" stop-color="#0e3b3c"/><stop offset="1" stop-color="#041516"/></linearGradient><linearGradient id="dkl" x1="0" x2="1"><stop offset="0" stop-color="rgba(255,255,255,0)"/><stop offset=".5" stop-color="rgba(255,255,255,.18)"/><stop offset="1" stop-color="rgba(255,255,255,0)"/></linearGradient></defs>
 <path d="M18 34 Q210 70 402 34 L380 160 Q210 178 40 160Z" fill="url(#dkf)" stroke="url(#dkg)" stroke-width="6"/><path d="M30 60 Q210 92 390 60" fill="none" stroke="url(#dkg)" stroke-width="3" opacity=".8"/><path d="M60 40 L120 150 M360 40 L300 150" stroke="url(#dkl)" stroke-width="18" opacity=".6"/>
 <ellipse cx="210" cy="30" rx="200" ry="26" fill="#0b2b2c" stroke="url(#dkg)" stroke-width="8"/><ellipse cx="210" cy="27" rx="170" ry="14" fill="rgba(120,220,210,.18)"/></svg>`}

function place(){if(mode==="res")placeRes();else placeCrown()}
function bulbs(el,w,h,n){const b=el.querySelector(".tv-bulbs");if(!b)return;const r=30,per=2*(w+h);let s="";for(let i=0;i<n;i++){const d=i/n*per;let x,y;if(d<w){x=d;y=0}else if(d<w+h){x=w;y=d-w}else if(d<2*w+h){x=w-(d-w-h);y=h}else{x=0;y=h-(d-2*w-h)}x=cl(x,r*.3,w-r*.3);y=cl(y,r*.3,h-r*.3);s+=`<i style="left:${x}px;top:${y}px"></i>`}b.innerHTML=s}
function placeRes(){const L=ori==="L";const v=V();
 const sw=L?380:400,sh=L?100:104;put(els.sign,(v.w-sw)/2,L?16:22,sw,sh);bulbs(els.sign,sw,sh,22);
 const bw=L?1140:830,bh=L?372:470,bxp=(v.w-bw)/2,by=L?136:160;put(els.lb,bxp,by,bw,bh);
 const pw=bw/2,inner=pw-30;
 els.P.forEach((p,i)=>{const pl=p.querySelector(".lb-plate");const plw=Math.min(inner*.78,L?400:330),plh=L?78:74;Object.assign(pl.style,{width:plw+"px",height:plh+"px",top:(L?34:34)+"px"});const nm=tnm(i);pl.style.setProperty("--pf",(nm.length>14?30:nm.length>10?38:nm.length>7?46:54)*(L?1:.9)+"px");
  const g=els.gn[i];g.style.top=(L?112:122)+"px";g.style.setProperty("--gf",(L?58:56)+"px");els.ring[i].style.top=(L?140:150)+"px";
  const c=els.cv[i];const cw=Math.min(inner*.84,L?420:350),ch=cw*.4;Object.assign(c.style,{width:cw+"px",height:ch+"px",top:(bh-ch-(L?24:40))+"px"});c._w=cw;c._h=ch;c._v=null});
 put(els.lead,(v.w-(L?620:760))/2,by+bh+(L?16:22),L?620:760,L?52:60);
 const hw=L?340:330,hh=hw/.75;const hx_=(v.w-hw)/2,hy=L?566:760;put(els.host,hx_,hy,hw,hh);
 const dw=L?470:470,dh=L?104:170;put(els.desk,(v.w-dw)/2,L?v.h-dh-4:hy+hh*.52,dw,dh);
 {const lw=L?620:760;Object.assign(els.bub.style,{left:(v.w-lw)/2+"px",top:(by+bh+(L?8:12))+"px",width:lw+"px",maxWidth:"none",textAlign:"center",zIndex:5});els.bub.style.setProperty("--bo","50% 100%");els.bub.style.setProperty("--tx","calc(50% - 14px)")}
 if(L){put(els.nb,(v.w-560)/2,v.h-118,560,104);put(els.nxc,(v.w-660)/2,by+bh+10,660,150)}else{put(els.nb,30,v.h-178,v.w-60,156);put(els.nxc,60,by+bh+14,v.w-120,170)}
 /* الشخصيات: الأخضر يسار والأزرق يمين */
 [0,1].forEach(tm=>{const arr=els.pv.filter(a=>a.t===tm);const n=arr.length;if(!n)return;let ax,aw,ay,ah;
  if(L){aw=(v.w-hw)/2-60;ax=tm===0?20:v.w-20-aw;ay=hy+10;ah=v.h-ay-10}else{aw=v.w/2-30;ax=tm===0?15:v.w/2+15;ay=hy+hh*.52+150;ah=v.h-ay-180}
  const perRow=L?(n<=3?n:Math.ceil(n/2)):Math.min(3,n),rows=Math.ceil(n/perRow);const gap=14;let s=Math.min(L?170:150,(aw-gap*(perRow-1))/perRow,(ah/rows)/1.32);
  arr.forEach((a,i)=>{const r=Math.floor(i/perRow),c=i%perRow,cnt=Math.min(perRow,n-r*perRow);const rowW=cnt*s+(cnt-1)*gap;const x0=ax+(aw-rowW)/2;const ord=tm===0?c:cnt-1-c;put(a.el,x0+ord*(s+gap),ay+r*s*1.3,s,s*1.25)})})}
/* أرقام LED نقطية */
const FONT={"0":["01110","10001","10001","10001","10001","10001","01110"],"1":["00100","01100","00100","00100","00100","00100","01110"],"2":["01110","10001","00001","00010","00100","01000","11111"],"3":["11111","00010","00100","00010","00001","10001","01110"],"4":["00010","00110","01010","10010","11111","00010","00010"],"5":["11111","10000","11110","00001","00001","10001","01110"],"6":["00110","01000","10000","11110","10001","10001","01110"],"7":["11111","00001","00010","00100","01000","01000","01000"],"8":["01110","10001","10001","01110","10001","10001","01110"],"9":["01110","10001","10001","01111","00001","00010","01100"],"-":["00000","00000","00000","11111","00000","00000","00000"]};
const spr={};function sprite(col,r){const k=col+r;if(spr[k])return spr[k];const c=document.createElement("canvas");const s=Math.ceil(r*6);c.width=c.height=s;const x=c.getContext("2d");let g=x.createRadialGradient(s/2,s/2,0,s/2,s/2,s/2);g.addColorStop(0,rgba(col,.55));g.addColorStop(.35,rgba(col,.22));g.addColorStop(1,rgba(col,0));x.fillStyle=g;x.fillRect(0,0,s,s);g=x.createRadialGradient(s/2-r*.25,s/2-r*.25,0,s/2,s/2,r);g.addColorStop(0,"#ffffff");g.addColorStop(.45,lighten(col,.55));g.addColorStop(1,lighten(col,.1));x.fillStyle=g;x.beginPath();x.arc(s/2,s/2,r,0,7);x.fill();return spr[k]=c}
function drawLED(c,val,col,beat){const str=String(Math.max(0,Math.round(val)));const key=str+"|"+(beat?1:0)+"|"+K;if(c._v===key)return;c._v=key;const pw=c._w*K*DPR,ph=c._h*K*DPR;if(c.width!==Math.round(pw)){c.width=Math.round(pw);c.height=Math.round(ph)}const x=c.getContext("2d");x.clearRect(0,0,c.width,c.height);
 const sub=2,cols=str.length*5*sub+(str.length-1)*sub*1.2,rows=7*sub;const p=Math.min(c.width/(cols+1),c.height/(rows+1));const r=p*.42*(beat?1.12:1);const sp=sprite(col,Math.max(1.5,r));const ox=(c.width-cols*p)/2+p/2,oy=(c.height-rows*p)/2+p/2;
 x.fillStyle=rgba(col,.12);for(let i=0;i<str.length;i++){const gl=FONT[str[i]]||FONT["0"];const bx0=ox+i*(5*sub+sub*1.2)*p;for(let ry=0;ry<7;ry++)for(let rx=0;rx<5;rx++){const on=gl[ry][rx]==="1";for(let a=0;a<sub;a++)for(let b=0;b<sub;b++){const px=bx0+(rx*sub+a)*p,py=oy+(ry*sub+b)*p;if(on)x.drawImage(sp,px-sp.width/2,py-sp.height/2);else{x.beginPath();x.arc(px,py,r*.55,0,7);x.fill()}}}}}
function stepRes(e,init){const pl=plan;const L=ori==="L";let focus=-1,hostCls="",dim=e<1?e*.1:.38;
 for(const s of pl.slots){const u=e-s.s;if(u>=0&&u<s.dur+1.3)focus=s.tm;
  const k=ease((u-.7)/s.dur);pl.shown[s.tm]=u<.7?pl.bef[s.tm]:pl.bef[s.tm]+pl.gain[s.tm]*k;
  if(u>=.2){if(!els.gn[s.tm].classList.contains("on")&&!els.gn[s.tm].classList.contains("st")){els.gn[s.tm].classList.add(init||u>1.2?"st":"on");if(!init&&u<1.2){els.ring[s.tm].classList.add("go");SND.boom();SND.pop();const r=els.gn[s.tm].getBoundingClientRect();burst((r.left+r.width/2)*DPR,(r.top+r.height/2)*DPR,["#fff1b0","#ffd24a","#ffffff",tcOf(s.tm)],60,5)}}}
  if(!init&&u>=.7&&u<.7+s.dur){const steps=Math.min(26,pl.gain[s.tm]);const si=Math.floor(k*steps);if(si!==s._si){s._si=si;SND.tick(si/steps)}}
  if(hit(e,s.s+.7+s.dur)&&!init){const p=els.P[s.tm];p.classList.remove("pulse","shake");void p.offsetWidth;p.classList.add("pulse");if(!rm)p.classList.add("shake");SND.coin();SND.cheer(2.2);shakeT=rm?0:.35;
   els.pv.filter(a=>a.t===s.tm).forEach(a=>{a.el.classList.remove("idle");a.el.classList.add("joy")});
   if(navigator.vibrate&&me&&me.sd===s.tm)try{navigator.vibrate([60,40,90])}catch(_){}
   const r=els.cv[s.tm].getBoundingClientRect();burst((r.left+r.width/2)*DPR,(r.top+r.height/2)*DPR,["#ffe9a8",tcOf(s.tm),"#ffffff"],90,6.5);setTimeout(()=>{if(root)els.host.className="tv-host wow"},10)}}
 if(e>=pl.cele){pl.shown=[pl.tot[0],pl.tot[1]];dim=e<pl.steady?.25:.15}
 if(hit(e,.05)&&!init)SND.whoosh();
 if(hit(e,pl.cele)&&!init&&pl.slots.length){const tops=pl.slots.map(s=>s.tm);els.pv.forEach(a=>{if(!tops.includes(a.t)){a.el.classList.remove("idle");a.el.classList.add("sad")}})}
 const bubOn=!!B.q&&e>=pl.cele+1.8&&e<pl.cele+5.6;els.lead.classList.toggle("on",e>=pl.cele-.01&&!bubOn);els.bub.classList.toggle("on",bubOn);
 if(false){els.sw.classList.remove("go");void els.sw.offsetWidth;els.sw.classList.add("go");SND.whoosh()}
 /* المذيع */
 if(focus>=0){hostCls=focus===0?"tv-host pl":"tv-host pr fl"}else if(e>=pl.cele&&e<pl.steady)hostCls="tv-host cele";else hostCls="tv-host";
 if(!els.host.classList.contains("wow")||e>=pl.cele)els.host.className=hostCls;
 /* الأرقام */
 [0,1].forEach(t=>drawLED(els.cv[t],pl.shown[t],tcOf(t),focus===t&&e>0));
 /* الكشافات */
 let o={cols:["#bfe2ff","#ffd27a"],dim,al:.2};if(focus>=0){const r=els.P[focus].getBoundingClientRect();const tx=(r.left+r.width/2)*DPR,ty=(r.top+r.height*.6)*DPR;o={cols:[tcOf(focus),"#ffe9a8"],tg:[[tx,ty],[tx-40*DPR,ty+30*DPR],[tx+40*DPR,ty+20*DPR]],mix:.92,dim,al:.3,wd:.045}}
 else if(e>=pl.cele){o={cols:[tcOf(0),"#ffe9a8",tcOf(1)],spd:1.4,amp:.45,dim,al:.22}}
 drawBg(e,o);camera(e);drawFx();
 /* شريط اللعبة التالية */
 nbUpd();
 if(cdEl){const left=B.until?Math.max(0,Math.ceil((B.until-now())/1000)):0;const nx=B.next?`التالي: ${es(B.next)}`:"النتيجة النهائية";cdEl.innerHTML=left?`${nx} · خلال <b dir="ltr">${left}</b>`:nx}}
function nbUpd(){const nb=els.nb;if(!nb)return;const X=B.nx;let st,tx,num="",fr=0;
 if(X&&X.until){const left=Math.max(0,(X.until-now())/1000);st="cd";tx="اللعبة التالية خلال";num=String(Math.max(0,Math.ceil(left)));fr=Math.max(0,Math.min(1,left/((X.until-(X.at||X.until-5000))/1000||5)))}
 else{st="wt";tx=B.tb?"بانتظار الهوست لتجهيز الجولة الفاصلة":"بانتظار الهوست لتجهيز اللعبة التالية"}
 if(nb._st!==st){nb._st=st;nb.className="tv-nb "+st;nb.querySelector(".nb-t").textContent=tx;if(st==="cd"){SND.whoosh();try{SND.stg&&SND.stg()}catch(e){}}}
 if(st==="cd"){const n=nb.querySelector(".nb-n");if(n.textContent!==num){n.textContent=num;n.classList.remove("pop");void n.offsetWidth;n.classList.add("pop");if(+num>0)SND.tick(.4+(5-+num)*.12)}nb.querySelector(".pr").style.strokeDashoffset=String(100-fr*100)}
 const c=els.nxc;const key=X&&X.until?(X.gid||"")+"|"+(X.t||""):"";if(c._k!==key){c._k=key;c.classList.toggle("on",!!key);if(key){c.querySelector("b").textContent=X.t||"";c.querySelector(".nx-im").innerHTML=X.src?`<img src="${es(X.src)}" alt="">`:"";els.lead.classList.remove("on");els.bub.classList.remove("on")}}
 if(key){els.lead.classList.remove("on");els.bub.classList.remove("on")}}
function camera(e){let sx=0,sy=0;if(shakeT>0){shakeT-=.016;const a=shakeT*14;sx=(Math.random()-.5)*a;sy=(Math.random()-.5)*a}
 if(mode==="final"&&!rm){const k=ease((e-11)/7);zoom=1+.045*k}else zoom=1;applyCam(sx,sy)}

/* ================== التتويج ================== */
function laurel(flip){let s=`<svg viewBox="0 0 140 160" width="100%" height="100%" style="${flip?"transform:scaleX(-1)":""}"><defs><linearGradient id="lg${flip?1:0}" x1="0" x2="1" y1="0" y2="1"><stop offset="0" stop-color="#fff4c0"/><stop offset=".45" stop-color="#f0b234"/><stop offset=".6" stop-color="#9a600c"/><stop offset="1" stop-color="#ffe08a"/></linearGradient></defs><path d="M118 150 Q30 120 40 20" fill="none" stroke="url(#lg${flip?1:0})" stroke-width="6" stroke-linecap="round"/>`;
 for(let i=0;i<8;i++){const t=i/7;const x=118-78*t-Math.sin(t*3)*14,y=150-130*t;const a=-60-t*40;s+=`<ellipse cx="${x-12}" cy="${y-4}" rx="15" ry="6.5" transform="rotate(${a} ${x-12} ${y-4})" fill="url(#lg${flip?1:0})" stroke="#6b3d03" stroke-width="1.2"/><ellipse cx="${x+10}" cy="${y-8}" rx="14" ry="6" transform="rotate(${a+70} ${x+10} ${y-8})" fill="url(#lg${flip?1:0})" stroke="#6b3d03" stroke-width="1.2"/>`}return s+"</svg>"}
function ribbon(c1,c2){return`<svg viewBox="0 0 600 90" preserveAspectRatio="none"><defs><linearGradient id="rbg" x1="0" x2="0" y1="0" y2="1"><stop offset="0" stop-color="${lighten(c1,.25)}"/><stop offset=".5" stop-color="${c1}"/><stop offset="1" stop-color="${rgba(c2,1)}"/></linearGradient><linearGradient id="rbd" x1="0" x2="0" y1="0" y2="1"><stop offset="0" stop-color="${c2}"/><stop offset="1" stop-color="#000"/></linearGradient><linearGradient id="rbe" x1="0" x2="1"><stop offset="0" stop-color="#9a600c"/><stop offset=".5" stop-color="#fff1b8"/><stop offset="1" stop-color="#9a600c"/></linearGradient></defs>
 <path d="M0 22 L70 22 L70 82 L0 82 L24 52Z" fill="url(#rbd)" stroke="url(#rbe)" stroke-width="3"/><path d="M600 22 L530 22 L530 82 L600 82 L576 52Z" fill="url(#rbd)" stroke="url(#rbe)" stroke-width="3"/>
 <path d="M50 8 Q300 -6 550 8 L550 72 Q300 58 50 72Z" fill="url(#rbg)" stroke="url(#rbe)" stroke-width="4"/><path d="M50 72 L70 82 L70 70Z M550 72 L530 82 L530 70Z" fill="#000" opacity=".55"/></svg>`}
function trophySVG(){return`<svg viewBox="0 0 240 320"><defs><linearGradient id="tg" x1="0" x2="1"><stop offset="0" stop-color="#8a560a"/><stop offset=".18" stop-color="#ffe9a0"/><stop offset=".35" stop-color="#f0b232"/><stop offset=".55" stop-color="#a8660a"/><stop offset=".78" stop-color="#ffe390"/><stop offset="1" stop-color="#8a560a"/></linearGradient><linearGradient id="tgv" x1="0" x2="0" y1="0" y2="1"><stop offset="0" stop-color="#fff6c8"/><stop offset="1" stop-color="#c98a1c"/></linearGradient><radialGradient id="tgl"><stop offset="0" stop-color="rgba(255,230,150,.9)"/><stop offset="1" stop-color="rgba(255,200,80,0)"/></radialGradient>
 <clipPath id="tcl"><path d="M48 34 H192 Q194 140 120 168 Q46 140 48 34Z M104 166 H136 L132 214 H108Z M80 214 H160 L170 250 H70Z M58 252 H182 V292 H58Z"/></clipPath><linearGradient id="tsh" x1="0" x2="1"><stop offset="0" stop-color="rgba(255,255,255,0)"/><stop offset=".5" stop-color="rgba(255,255,255,.85)"/><stop offset="1" stop-color="rgba(255,255,255,0)"/></linearGradient></defs>
 <ellipse class="tr-glow" cx="120" cy="110" rx="130" ry="120" fill="url(#tgl)"/>
 <path d="M50 52 C4 50 4 120 66 132" fill="none" stroke="url(#tgv)" stroke-width="13" stroke-linecap="round"/><path d="M50 52 C4 50 4 120 66 132" fill="none" stroke="#7a4706" stroke-width="3" opacity=".45"/>
 <path d="M190 52 C236 50 236 120 174 132" fill="none" stroke="url(#tgv)" stroke-width="13" stroke-linecap="round"/><path d="M190 52 C236 50 236 120 174 132" fill="none" stroke="#7a4706" stroke-width="3" opacity=".45"/>
 <path d="M48 34 H192 Q194 140 120 168 Q46 140 48 34Z" fill="url(#tg)" stroke="#6b3d03" stroke-width="2"/>
 <ellipse cx="120" cy="34" rx="72" ry="13" fill="url(#tgv)" stroke="#6b3d03" stroke-width="2"/><ellipse cx="120" cy="35" rx="62" ry="8" fill="#5a3200"/><ellipse cx="120" cy="38" rx="54" ry="4" fill="rgba(255,220,140,.35)"/>
 <g transform="translate(120 96)" fill="#fff3c4" stroke="#8a560a" stroke-width="1.6"><path d="M0 -30 L8 -9 L30 -9 L12 4 L19 26 L0 13 L-19 26 L-12 4 L-30 -9 L-8 -9Z"/></g>
 <path d="M104 166 H136 L132 214 H108Z" fill="url(#tg)" stroke="#6b3d03" stroke-width="2"/><ellipse cx="120" cy="190" rx="22" ry="9" fill="url(#tgv)" stroke="#6b3d03" stroke-width="2"/>
 <path d="M80 214 H160 L170 250 H70Z" fill="url(#tg)" stroke="#6b3d03" stroke-width="2"/>
 <rect x="58" y="252" width="124" height="40" rx="5" fill="#1d1208" stroke="url(#tg)" stroke-width="5"/><rect x="86" y="262" width="68" height="18" rx="3" fill="url(#tgv)"/>
 <g clip-path="url(#tcl)"><rect class="tr-sh" x="20" y="0" width="60" height="320" fill="url(#tsh)" transform="skewX(-18)"/></g></svg>`}
function podiumSVG(c1,c2){const tier=(cx,cy,rx,ry,h,id)=>`<path d="M${cx-rx} ${cy} L${cx-rx} ${cy+h} A${rx} ${ry} 0 0 0 ${cx+rx} ${cy+h} L${cx+rx} ${cy}Z" fill="url(#ps)"/><path d="M${cx-rx} ${cy+h} A${rx} ${ry} 0 0 0 ${cx+rx} ${cy+h}" fill="none" stroke="url(#pe)" stroke-width="6"/><ellipse cx="${cx}" cy="${cy}" rx="${rx}" ry="${ry}" fill="url(#pt)" stroke="url(#pe)" stroke-width="8"/><ellipse cx="${cx}" cy="${cy-ry*.1}" rx="${rx*.8}" ry="${ry*.55}" fill="rgba(255,255,255,.07)"/>`;
 return`<svg viewBox="0 0 940 300"><defs><linearGradient id="ps" x1="0" x2="1"><stop offset="0" stop-color="${darken(c1,.65)}"/><stop offset=".22" stop-color="${darken(c1,.15)}"/><stop offset=".45" stop-color="${darken(c1===c2?c1:"#c99a2a",.35)}"/><stop offset=".78" stop-color="${darken(c2,.15)}"/><stop offset="1" stop-color="${darken(c2,.65)}"/></linearGradient><radialGradient id="pt" cx=".5" cy=".35" r=".7"><stop offset="0" stop-color="${c1===c2?lighten(c1,.12):"#4a3a1a"}"/><stop offset=".7" stop-color="${c1===c2?darken(c1,.25):"#241a08"}"/><stop offset="1" stop-color="${c1===c2?darken(c1,.5):"#120c02"}"/></radialGradient><linearGradient id="pe" x1="0" x2="1"><stop offset="0" stop-color="#8a560a"/><stop offset=".3" stop-color="#ffe9a0"/><stop offset=".55" stop-color="#c98a1c"/><stop offset=".8" stop-color="#fff1b8"/><stop offset="1" stop-color="#8a560a"/></linearGradient></defs>
 ${tier(470,190,460,70,50)}${tier(470,132,380,58,50)}${tier(470,80,300,46,48)}</svg>`}
function buildCrown(){const w=B.w===0||B.w===1?B.w:-1;const wc=w>=0?tcOf(w):"#ffd23f";root.style.setProperty("--wc",wc);
 const sign=E("div","tv-sign",`<img src="${LOGO}" alt="تفهمني"><div class="tv-bulbs"></div>`);
 const title=E("div","cr-title",w>=0?"أبطال المسابقة":"تعادل الأبطال");
 const la=E("div","cr-laurel",laurel(false)),lb_=E("div","cr-laurel",laurel(true));
 const rib=E("div","cr-rib",ribbon(w>=0?wc:"#d8a224",w>=0?wc:"#8a5a10")+`<b>${es(w>=0?tnm(w):"الفريقين")}</b>`);
 const pod=E("div","cr-pod",podiumSVG(w>=0?wc:tcOf(0),w>=0?wc:tcOf(1)));
 const tro=E("div","cr-tro",trophySVG());
 const rays=E("div","cr-rays",""),ring=E("div","cr-ring",""),ring2=E("div","cr-ring r2",""),dust=E("div","cr-dust","");
 const who=E("div","cr-who","والفائز هو...");
 const nm=E("div","cr-name",w>=0?es(tnm(w)):"تعادل!");
 const host=E("div","tv-host",`<img src="${HOSTIMG}" alt="">`);
 const tot=B.tot||[0,0];const sc=E("div","cr-sc",[0,1].map(t=>`<div class="${w===t?"w":""}" style="--tc:${tcOf(t)}"><span>${es(tnm(t))}</span><b>${+tot[t]||0}</b></div>`).join(""));
 let pl=(B.pl||[]);if(w>=0)pl=pl.filter(p=>p.t===w);
 const pv=pl.map((p,i)=>{const a=avatar(p);a.el.className="pv go";a.el.style.setProperty("--dl",(i*.18).toFixed(2)+"s");return a});
 box.append(rays,dust,sign,la,lb_,title,rib,pod,tro,host,...pv.map(a=>a.el),ring,ring2,who,nm,sc);
 els=Object.assign(els,{sign,title,la,lb:lb_,rib,pod,tro,who,nm,host,sc,pv,w,wc,rays,ring,ring2,dust})}
function placeCrown(){const L=ori==="L",v=V();const n=els.pv.length;
 if(L){put(els.sign,650,12,300,84);bulbs(els.sign,300,84,18);put(els.title,300,96,1000,124);els.title.style.setProperty("--tf","104px");put(els.la,250,92,150,170);put(els.lb,1200,92,150,170);put(els.rib,520,214,560,76);els.rib.style.setProperty("--rf","44px");
  put(els.pod,380,560,840,268);put(els.tro,690,300,220,294);put(els.rays,500,110,600,600);put(els.ring,500,110,600,600);put(els.ring2,500,110,600,600);put(els.dust,0,0,1600,900);put(els.host,10,410,330,440);put(els.who,0,330,1600,170);put(els.nm,0,300,1600,220);put(els.sc,1262,330,280,130);els.sc.classList.add("col");
  const left=Math.ceil(n/2),right=n-left;const lay=(arr,x0,x1,dir)=>{const cnt=arr.length;if(!cnt)return;const span=x1-x0;let s=Math.min(250,(span-(cnt-1)*12)/cnt);let rows=1;if(s<120){rows=2;s=Math.min(150,(span-(Math.ceil(cnt/2)-1)*12)/Math.ceil(cnt/2))}const per=Math.ceil(cnt/rows);arr.forEach((a,i)=>{const r=Math.floor(i/per),c=i%per,cn=Math.min(per,cnt-r*per);const rw=cn*s+(cn-1)*12;const st=dir<0?x1-rw:x0;const ord=dir<0?cn-1-c:c;put(a.el,st+ord*(s+12)+(dir<0?0:0),(rows===1?640-s*1.1:640-s*1.1-(rows-1-r)*s*.85),s,s*1.25);a.el.style.zIndex=r+2})};
  lay(els.pv.slice(0,left),380,680,-1);lay(els.pv.slice(left),920,1220,1)}
 else{put(els.sign,300,20,300,82);bulbs(els.sign,300,82,18);put(els.title,40,118,820,110);els.title.style.setProperty("--tf","84px");put(els.la,0,110,120,140);put(els.lb,780,110,120,140);put(els.rib,200,234,500,70);els.rib.style.setProperty("--rf","40px");
  put(els.tro,330,330,240,320);put(els.rays,150,190,600,600);put(els.ring,150,420,600,600);put(els.ring2,150,420,600,600);put(els.dust,0,0,900,1600);put(els.pod,40,560,820,262);put(els.who,0,620,900,200);els.who.style.setProperty("--wf","96px");put(els.nm,0,600,900,240);els.nm.style.setProperty("--nf","120px");
  const per=n<=2?n:n<=4?2:3,rows=Math.ceil(n/per);const s=Math.min(240,(820-(per-1)*16)/per,(420/rows)/1.3);els.pv.forEach((a,i)=>{const r=Math.floor(i/per),c=i%per,cn=Math.min(per,n-r*per);const rw=cn*s+(cn-1)*16;put(a.el,(900-rw)/2+c*(s+16),850+r*s*1.32,s,s*1.25)});
  const hy=n?850+rows*s*1.32:900;put(els.host,20,Math.max(1110,hy),300,400);put(els.sc,330,Math.min(1530,Math.max(1180,hy+40)),560,64)}}
function stepCrown(e,init){const w=els.w,wc=els.wc;const ph=[0,2,4,6,8,11,14,18];ph.forEach((s,i)=>root.classList.toggle("p"+(i+1),e>=s));
 const cols=w>=0?[wc,"#ffd23f","#ffffff"]:[tcOf(0),"#ffd23f",tcOf(1)];
 if(!init){
  if(e<2.4&&Math.floor(e/.9)!==Math.floor(lastE/.9))SND.heart();
  if(hit(e,2)){SND.roar(2.2);SND.roll(4)}
  if(hit(e,4.05))SND.whoosh();
  if(hit(e,6)){els.fl.classList.remove("go");void els.fl.offsetWidth;els.fl.classList.add("go");SND.boom();SND.cheer(3.5);shakeT=rm?0:.5;const c=v2s(V().w/2,V().h*.42);burst(c[0],c[1],cols,120,8)}
  if(hit(e,8.6))SND.shimmer();
  if(hit(e,11)){els.pv.forEach(a=>{const r=a.el.getBoundingClientRect();burst((r.left+r.width/2)*DPR,(r.top+r.height/2)*DPR,["#ffe9a8",a.t===1?tcOf(1):tcOf(0)],30,4)})}
  if(hit(e,14)){SND.fanfare();SND.cheer(4);confetti(q?60:160,["#ffd23f","#fff1b0",wc,"#ffffff",w>=0?wc:tcOf(1)]);if(role==="host"||vol()>0)setTimeout(()=>root&&e<1e9&&musicStart(),2600)}}
 if(init&&e>=16&&!AU.mus)setTimeout(()=>root&&musicStart(),400);
 /* الإضاءة */
 let o;if(e<2)o={beams:false,dim:.25+.6*ease(e/2),cols:["#fff"]};else if(e<4)o={cols:["#ffffff",wc,"#ffd27a"],spd:3.2,amp:.7,dim:.55,al:.26};else if(e<6)o={cols:["#ffd27a"],spd:.4,amp:.15,dim:.62,al:.18};else if(e<8)o={cols:[wc,"#ffffff"],spd:2.2,amp:.6,dim:.15,al:.38};else{const ex=V().w/2,ey=V().h*(ori==="L"?.5:.4);const tg=v2s(ex,ey);o={cols:[wc,"#ffd27a","#ffffff"],spd:.9,amp:.38,dim:e<11?.3:.18,al:.28,tg:[tg],mix:e<14?.55:.25}}
 drawBg(e,o);camera(e);
 /* شرار ونوافير وألعاب نارية */
 if(e>=14&&!rm){const v=V();const sx=ori==="L"?[300,1300]:[70,830],sy=ori==="L"?720:640;const rate=e<18?(q?3:7):(q?1:3);sx.forEach(x=>{const p=v2s(x,sy);sparkler(p[0],p[1],rate)});
  emitR+=e<18?.05:.012;if(emitR>=1){emitR=0;rocket(cols)}
  if(e>=18&&Math.random()<(q?.04:.1))confetti(1,["#ffd23f","#fff1b0",wc])}
 drawFx()}

function step(e,init){if(!root)return;try{if(mode==="res")stepRes(e,init);else stepCrown(CRW(e),init)}catch(err){console.warn("show",err)}}

/* ===== أزرار التحكم ===== */
const IC={tie:'<svg viewBox="0 0 24 24"><path fill="currentColor" d="M3 3l7 7-2 2 2 2 2-2 7 7 2-2-7-7 2-2-2-2-2 2-7-7zM14 3l7 0 0 7-3-3-3 3-1-1 3-3z"/></svg>',next:'<svg viewBox="0 0 24 24"><path fill="currentColor" d="M5 4l10 8-10 8zM16 4h3v16h-3z"/></svg>',re:'<svg viewBox="0 0 24 24"><path fill="none" stroke="currentColor" stroke-width="2.4" d="M4 12a8 8 0 1 0 3-6.2M4 4v5h5"/></svg>',home:'<svg viewBox="0 0 24 24"><path fill="currentColor" d="M12 3l9 8h-3v9h-5v-6h-2v6H6v-9H3z"/></svg>',cam:'<svg viewBox="0 0 24 24"><path fill="currentColor" d="M9 4l-2 3H4a2 2 0 0 0-2 2v9a2 2 0 0 0 2 2h16a2 2 0 0 0 2-2V9a2 2 0 0 0-2-2h-3l-2-3zm3 5a4.5 4.5 0 1 1 0 9 4.5 4.5 0 0 1 0-9z"/></svg>',tb:'<svg viewBox="0 0 24 24"><path fill="currentColor" d="M3 4h18v4H3zm0 6h18v4H3zm0 6h18v4H3z"/></svg>',x:'<svg viewBox="0 0 24 24"><path fill="none" stroke="currentColor" stroke-width="2.6" d="M5 5l14 14M19 5L5 19"/></svg>',v0:'<svg viewBox="0 0 24 24"><path fill="currentColor" d="M3 9h4l5-4v14l-5-4H3z"/><path stroke="currentColor" stroke-width="2.2" d="M16 9l5 6M21 9l-5 6"/></svg>',v1:'<svg viewBox="0 0 24 24"><path fill="currentColor" d="M3 9h4l5-4v14l-5-4H3z"/><path fill="none" stroke="currentColor" stroke-width="2.2" d="M15.5 8.5a5 5 0 0 1 0 7"/></svg>',v2:'<svg viewBox="0 0 24 24"><path fill="currentColor" d="M3 9h4l5-4v14l-5-4H3z"/><path fill="none" stroke="currentColor" stroke-width="2.2" d="M15.5 8.5a5 5 0 0 1 0 7M18.5 5.5a9 9 0 0 1 0 13"/></svg>'};
function btn(cls,ic,txt,fn,lbl){const b=E("button","tv-b "+cls,(IC[ic]||"")+(txt?`<span>${txt}</span>`:""));b.type="button";if(lbl)b.setAttribute("aria-label",lbl);b.onclick=ev=>{ev.stopPropagation();fn(b)};return b}
function volBtn(){const b=btn("ic tv-vol","v0","",()=>{const v=vol();const nv=v===0?.5:v<.8?1:0;try{localStorage.setItem("tvVol_"+role,String(nv))}catch(e){}if(AU.m)AU.m.gain.value=nv;if(!nv)musicStop();else if(mode==="final"&&(now()-t0)/1000>15&&!AU.mus)musicStart();set()},"مستوى الصوت");const set=()=>{const v=vol();b.innerHTML=IC[v===0?"v0":v<.8?"v1":"v2"]};set();return b}
function buildCtl(){ctl=E("div","tv-ctl");cdEl=null;
 if(mode==="res"){ctl.append(volBtn())}
 else{if(role==="host"){ctl.append(...(B.w!==0&&B.w!==1?[btn("pri tie","tie","جولة فاصلة",()=>{try{TFH.pkTie()}catch(e){}})]:[]),btn(B.w===0||B.w===1?"pri":"","re","مسابقة جديدة",()=>{try{TFH.pkReplay()}catch(e){}}),btn("","home","اللوبي",()=>{try{TFH.pkHome()}catch(e){}close()}))}
  ctl.append(btn("","tb","النتائج",()=>toggleTb()),btn("","cam","صورة تذكارية",()=>photo()));
  if(role!=="host")ctl.append(btn("ic","x","",()=>{closedId=B.id8||"x";close(true)},"إغلاق"));ctl.append(volBtn())}
 root.appendChild(ctl);let it=0;const wake=()=>{ctl.classList.remove("dim");clearTimeout(it);it=setTimeout(()=>ctl&&ctl.classList.add("dim"),role==="host"?5000:3500)};root.addEventListener("pointermove",wake);root.addEventListener("pointerdown",wake);wake()}
function toggleTb(){const ex=root.querySelector(".tv-tb");if(ex){ex.remove();return}const tot=B.tot||[0,0];const t=E("div","tv-tb",`<table><thead><tr><th>#</th><th>اللعبة</th><th style="color:${tcOf(0)}">${es(tnm(0))}</th><th style="color:${tcOf(1)}">${es(tnm(1))}</th></tr></thead><tbody>${(B.res||[]).map((r,i)=>{const g=r.g||[0,0];return`<tr><td>${i+1}</td><td>${es(r.t)}</td><td class="${g[0]>g[1]?"hi":""}" dir="ltr">+${g[0]}</td><td class="${g[1]>g[0]?"hi":""}" dir="ltr">+${g[1]}</td></tr>`}).join("")}</tbody><tfoot><tr><td></td><td>المجموع</td><td dir="ltr">${tot[0]}</td><td dir="ltr">${tot[1]}</td></tr></tfoot></table>`);t.onclick=()=>t.remove();root.appendChild(t)}
function photo(){root.classList.add("tv-photo");const h=E("div","tv-hint","صوّر الشاشة الحين · اضغط أي مكان للرجوع");root.appendChild(h);setTimeout(()=>{const f=()=>{root&&root.classList.remove("tv-photo");h.remove();root&&root.removeEventListener("pointerdown",f)};root&&root.addEventListener("pointerdown",f)},300)}

/* اختبار محلي: SHOW.demo("res"|"final") */
SHOW.demo=(k,o={})=>{const pl=o.pl||[{t:0,nm:"عادل",src:"img/ui/av_pickle.webp"},{t:0,nm:"سعد",src:"img/ui/av_tomato.webp"},{t:1,nm:"نورة",src:"img/ui/av_donut.webp"},{t:1,nm:"فهد",src:"img/ui/av_potato.webp"}];
 const b=k==="res"?Object.assign({k:"res",id8:"d"+Math.random(),st:3,of:6,t:"سباق الوقت",gain:[0,50],tot:[100,150],next:"لوحة الأسئلة",q:"يا سلام! الأزرق ولّع الملعب!",pl,t0:Date.now()-(o.at||0)*1000,until:Date.now()-(o.at||0)*1000+RES_MS},o.b||{}):Object.assign({k:"final",id8:"f"+Math.random(),w:1,tot:[230,310],pl,t0:Date.now()-(o.at||0)*1000,res:[{t:"سباق الوقت",g:[50,100]},{t:"لوحة الأسئلة",g:[100,60]}]},o.b||{});
 SHOW.sync(b,o.T||["الفريق الأخضر","الفريق الأزرق"],Date.now(),o.role||"host",o.me||null)};
})();
