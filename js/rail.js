/* =====================================================================
   r92: شريط المنافسين أثناء اللعب (مكوّن مشترك لكل الألعاب)
   - الكمبيوتر والتلفزيون: البطاقات على جانبي الشاشة واللعبة بالنص.
   - الجوال والشاشات الضيقة: صف أفقي مختصر فوق اللعبة.
   - المتصدر (أعلى رصيد إجمالي في الجلسة) يلبس تاج ونظارة شمسية فوق شخصيته نفسها.
   البيانات من window.TFH_RAIL (الهوست يحسبها من الحساب نفسه ويرسلها للاعبين)،
   فما فيه عداد مالي ثاني ممكن يختلف عن الرصيد الحقيقي.
   ===================================================================== */
(function(){
"use strict";
/* مكان العيون في كل شخصية (نسبة من عرض/طول الصورة) عشان النظارة تجي على الوجه نفسه */
const EYES={tomato:[50,50,58],pickle:[52,28,52],potato:[52,47,56],fish:[62,42,46],donut:[42,43,52],crab:[50,15,34],olive:[50,48,52],eggplant:[60,40,50]};
/* ألعاب فيها مراحل لازم تبقى الهويات مخفية (تقييم الميمات): ما نعرض الشريط فيها */
const HIDE=new Set(["meme"]);
const esc=s=>String(s==null?"":s).replace(/[&<>"']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));
const fmt=v=>{const T=window.TFH_MONEY;return T?T.fmt(v):"$"+Math.round(+v||0)};
const gain=v=>{const T=window.TFH_MONEY;return T?T.gain(v):(v>0?"+":"")+"$"+Math.round(+v||0)};
const CROWN='<svg viewBox="0 0 64 44" aria-hidden="true"><path d="M4 40h56l3-30-15 12L32 2 16 22 1 10z" fill="#ffd23f" stroke="#7a4a00" stroke-width="3" stroke-linejoin="round"/><circle cx="32" cy="4" r="4" fill="#fff3a8" stroke="#7a4a00" stroke-width="2"/><circle cx="2" cy="10" r="3.4" fill="#fff3a8" stroke="#7a4a00" stroke-width="2"/><circle cx="62" cy="10" r="3.4" fill="#fff3a8" stroke="#7a4a00" stroke-width="2"/><rect x="6" y="32" width="52" height="7" rx="2" fill="#e0a417"/></svg>';
const SHADES='<svg viewBox="0 0 100 34" aria-hidden="true"><path d="M2 6h96v5l-4 2-2 14c-1 5-5 7-10 7H64c-6 0-9-3-10-8l-2-9h-4l-2 9c-1 5-4 8-10 8H18c-5 0-9-2-10-7L6 13l-4-2z" fill="#0b0b10" stroke="#000" stroke-width="2"/><path d="M14 11h26l-3 13c-1 3-3 4-6 4H20c-3 0-5-1-6-4z M60 11h26l-2 13c-1 3-3 4-6 4H67c-3 0-5-1-6-4z" fill="#ffffff22"/><path d="M17 13l8 0-6 8z M63 13l8 0-6 8z" fill="#ffffff55"/></svg>';

let el=null,last={},lastLead=-2,lastKey="",pops={};
function ensure(){if(el)return el;el=document.createElement("aside");el.id="tfhRail";el.className="trl";el.setAttribute("aria-label","المنافسون");el.hidden=true;document.body.appendChild(el);return el}
function avHTML(p,lead){const e=EYES[p.av]||[50,45,52];
 return`<span class="trl-av"><img src="img/ui/av_${esc(p.av)}.webp" alt="">${lead?`<i class="trl-sh" style="left:${e[0]}%;top:${e[1]}%;width:${e[2]}%">${SHADES}</i>`:""}${p.on?"":`<i class="trl-off" title="غير متصل"></i>`}</span>`}
function layoutMode(){return innerWidth>=1100&&innerWidth/innerHeight>=1.25?"side":"top"}
function render(){
 let d=null;try{d=window.TFH_RAIL&&window.TFH_RAIL()}catch(e){}
 const R=ensure();
 const show=!!(d&&d.on&&d.s&&d.s.length>1&&!HIDE.has(d.gid)&&!document.querySelector(".apov:not([hidden])"));
 document.body.classList.toggle("rail-on",show);
 if(!show){R.hidden=true;document.body.classList.remove("rail-side","rail-top");return}
 const mode=layoutMode();document.body.classList.toggle("rail-side",mode==="side");document.body.classList.toggle("rail-top",mode==="top");
 /* أسفل شريط التنقل */
 let top=0;document.querySelectorAll("header,.topbar,nav,.pkbar").forEach(h=>{if(!h.offsetParent&&getComputedStyle(h).position!=="fixed")return;const r=h.getBoundingClientRect();if(r.height>0&&r.top<160&&r.bottom<innerHeight*.4)top=Math.max(top,Math.round(r.bottom))});R.style.setProperty("--trl-top",top+"px");
 const S=d.s,vals=S.map(x=>+x.v||0),mx=Math.max(...vals),leaders=vals.filter(v=>v===mx).length,lead=mx>0&&leaders===1?vals.indexOf(mx):-1;
 const rk=vals.map(v=>1+vals.filter(w=>w>v).length);
 /* مكافأة جديدة: نعرض الفرق جنب الرصيد */
 S.forEach((x,i)=>{const k=i+"|"+d.gid,pv=last[i];if(pv!=null&&pv!==vals[i])pops[i]={v:vals[i]-pv,t:Date.now()};last[i]=vals[i]});
 const key=JSON.stringify([mode,S.map(x=>[x.nm,x.c,x.pl]),lead,rk]);
 const cards=S.map((x,i)=>{const isL=i===lead,main=x.pl[0]||{av:"potato",nm:x.nm,on:1};
  return`<div class="trl-c${isL?" lead":""}" data-i="${i}" style="--tc:${esc(x.c)}">
   <div class="trl-avw">${isL?`<span class="trl-cr">${CROWN}</span>`:""}${avHTML(main,isL)}${x.pl.length>1?`<span class="trl-more">${x.pl.slice(1,4).map(p=>`<img src="img/ui/av_${esc(p.av)}.webp" alt="">`).join("")}</span>`:""}</div>
   <div class="trl-tx"><b class="trl-nm">${esc(d.md==="ind"?(main.nm||x.nm):x.nm)}</b><span class="trl-rk">${rk[i]===1?"المركز الأول":"المركز "+rk[i]}</span></div>
   <b class="trl-v" dir="ltr" data-v="${vals[i]}">${fmt(vals[i])}</b><em class="trl-pop" dir="ltr"></em></div>`});
 if(key!==lastKey){lastKey=key;
  if(mode==="side"){const half=Math.ceil(cards.length/2);R.innerHTML=`<div class="trl-col r">${cards.slice(0,half).join("")}</div><div class="trl-col l">${cards.slice(half).join("")}</div>`}
  else R.innerHTML=`<div class="trl-row" style="--n:${cards.length}">${cards.join("")}</div>`;
  R.dataset.mode=mode}
 /* الأرصدة تتحرك تدريجياً + فقاعة الربح/الخصم */
 R.querySelectorAll(".trl-c").forEach(c=>{const i=+c.dataset.i,b=c.querySelector(".trl-v"),to=vals[i],from=+b.dataset.shown||to;
  if(from!==to){if(!b._a||b._to!==to){b._to=to;const t0=Date.now(),f=()=>{const k=Math.min(1,(Date.now()-t0)/900),v=Math.round(from+(to-from)*(1-Math.pow(1-k,3)));b.textContent=fmt(v);b.dataset.shown=v;if(k<1)b._a=requestAnimationFrame(f);else b._a=0};b._a=requestAnimationFrame(f)}}
  else{b.dataset.shown=to;if(!b._a)b.textContent=fmt(to)}
  const P=pops[i],pe=c.querySelector(".trl-pop");if(P&&Date.now()-P.t<2600){if(pe.dataset.t!=String(P.t)){pe.dataset.t=P.t;pe.textContent=gain(P.v);pe.className="trl-pop "+(P.v>0?"up":"dn");void pe.offsetWidth;pe.classList.add("go");/* r113: الشخصية تفرح أو تزعل */const em=P.v>0?"joy":"sad";c.classList.remove("joy","sad");void c.offsetWidth;c.classList.add(em);clearTimeout(c._em);c._em=setTimeout(()=>c.classList.remove(em),1500)}}});
 if(lead!==lastLead){if(lastLead!==-2&&lead>=0){const c=R.querySelector(`.trl-c[data-i="${lead}"]`);if(c){c.classList.add("newlead");setTimeout(()=>c.classList.remove("newlead"),1400)}}lastLead=lead}
 R.hidden=false;
 /* r104: نزل المحتوى بقدر ارتفاع الشريط الفعلي عشان ما يغطي شعار اللعبة */
 if(mode==="top"){const hb=Math.round(R.getBoundingClientRect().bottom);if(hb>0&&document.body.style.getPropertyValue("--trl-b")!==hb+"px")document.body.style.setProperty("--trl-b",hb+"px")}}
setInterval(render,400);addEventListener("resize",()=>{lastKey="";render()});addEventListener("hashchange",()=>setTimeout(render,50));
})();
