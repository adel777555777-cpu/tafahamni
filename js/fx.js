/* مؤثرات بصرية خفيفة: جزيئات بكسل بالخلفية، نبضة النقاط، واحتفال بالبكسل.
   بصرية فقط: ما تلمس منطق الألعاب. */
(function(){
"use strict";
const RM=matchMedia("(prefers-reduced-motion: reduce)").matches;
/* 1) جزيئات البكسل بالخلفية (قليلة وبطيئة، توقف لما الصفحة مخفية) */
if(!RM){const c=document.createElement("canvas");c.id="pxFx";c.setAttribute("aria-hidden","true");document.body.prepend(c);const x=c.getContext("2d");
 const COL=["#b04bff","#3ee0ff","#ffd23f","#ff3d86"];let W=0,H=0,P=[];
 const fit=()=>{W=c.width=Math.ceil(innerWidth/3);H=c.height=Math.ceil(innerHeight/3);c.style.width="100vw";c.style.height="100vh";c.style.imageRendering="pixelated";
  const n=Math.round(Math.min(34,W*H/2600));P=Array.from({length:n},()=>({x:Math.random()*W,y:Math.random()*H,v:.05+Math.random()*.18,s:Math.random()<.2?2:1,c:COL[Math.random()*COL.length|0],t:Math.random()*6}))};
 fit();addEventListener("resize",fit);let last=0;
 const step=t=>{requestAnimationFrame(step);if(document.hidden||t-last<50)return;last=t;x.clearRect(0,0,W,H);
  for(const p of P){p.y-=p.v;p.t+=.05;if(p.y<-2){p.y=H+2;p.x=Math.random()*W}x.globalAlpha=.35+.35*Math.sin(p.t);x.fillStyle=p.c;x.fillRect(p.x|0,p.y|0,p.s,p.s)}};
 requestAnimationFrame(step)}
/* 2) نبضة لما تزيد النقاط */
const SEL="#nxSc .t b,#hVS .t b,.nx-sc .team .pts,.lvsc .t b,.psx-sc b,.nx-pt .v";
const seen=new Map();
function num(el){const v=parseInt(String(el.textContent).replace(/[٠-٩]/g,d=>"٠١٢٣٤٥٦٧٨٩".indexOf(d)).replace(/[^\d-]/g,""),10);return isNaN(v)?null:v}
function scan(){const cnt={};document.querySelectorAll(SEL).forEach(el=>{const v=num(el);if(v==null)return;const box=el.closest("[id]");const b=(box?box.id:"")+"|";cnt[b]=(cnt[b]||0)+1;const key=b+cnt[b];const o=seen.get(key);seen.set(key,v);
 if(o!=null&&v>o){el.classList.remove("fx-bump");void el.offsetWidth;el.classList.add("fx-bump");
  const r=el.getBoundingClientRect();if(r.width){const p=document.createElement("div");p.className="fx-plus";p.textContent="+"+(v-o);p.style.left=(r.left+r.width/2-14)+"px";p.style.top=(r.top-6)+"px";document.body.append(p);setTimeout(()=>p.remove(),1000)}}})}
let q=0;new MutationObserver(()=>{if(q)return;q=requestAnimationFrame(()=>{q=0;scan()})}).observe(document.body,{subtree:true,childList:true,characterData:true});
/* 3) احتفال بالبكسل: TFH_FX.burst(x,y) */
function burst(x,y,n){if(RM)return;n=n||26;const C=["#ffd23f","#7cf06a","#3ee0ff","#ff3d86","#fff"];for(let i=0;i<n;i++){const d=document.createElement("i");d.className="fx-px";const a=Math.random()*Math.PI*2,r=60+Math.random()*120;
 d.style.cssText=`left:${x}px;top:${y}px;background:${C[i%C.length]};--dx:${Math.cos(a)*r}px;--dy:${Math.sin(a)*r-40}px;--r:${Math.random()*360}deg`;document.body.append(d);setTimeout(()=>d.remove(),950)}}
window.TFH_FX={burst};
/* احتفال تلقائي: لما تنكشف إجابة صحيحة في «مين الباشا» أو يطلع فائز */
new MutationObserver(ms=>{for(const m of ms){if(m.type!=="attributes")continue;const el=m.target;if(!(el instanceof Element))continue;
 if(el.classList.contains("win")&&el.classList.contains("psx-c")&&!el._fx){el._fx=1;const r=el.getBoundingClientRect();burst(r.left+r.width/2,r.top+r.height/2,34)}}})
 .observe(document.body,{subtree:true,attributes:true,attributeFilter:["class"]});
})();
