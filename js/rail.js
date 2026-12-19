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

window.TFH_EYES=EYES;window.TFH_SHADES=SHADES;
let el=null,last={},lastLead=-2,lastKey="",pops={},lastOrd=null;
const RM=()=>{try{return matchMedia("(prefers-reduced-motion: reduce)").matches}catch(e){return false}};
/* r139: صوت الإيداع والخصم (يحترم كتم الصوت بالإعدادات) */
let AC=null;function snd(up){try{const T=window.TFH;if(T&&T.S&&T.S.set&&T.S.set.snd===false)return;const AM=window.TFH_AUDIO;if(AM&&AM.allow&&!AM.allow("sfx"))return;if(document.hidden)return;
 AC=AC||new(window.AudioContext||window.webkitAudioContext)();if(AC.state==="suspended")AC.resume();const t0=AC.currentTime;
 const ns=up?[988,1319,1568,1976]:[523,415,330,262];ns.forEach((f,k)=>{const o=AC.createOscillator(),g=AC.createGain(),t=t0+k*(up?.06:.09);o.type=up?"square":"triangle";o.frequency.setValueAtTime(f,t);if(!up)o.frequency.exponentialRampToValueAtTime(f*.82,t+.12);g.gain.setValueAtTime(0,t);g.gain.linearRampToValueAtTime(up?.05:.07,t+.01);g.gain.exponentialRampToValueAtTime(.0001,t+(up?.14:.18));o.connect(g);g.connect(AC.destination);o.start(t);o.stop(t+.22)})}catch(e){}}
function ensure(){if(el)return el;el=document.createElement("aside");el.id="tfhRail";el.className="trl";el.setAttribute("aria-label","ترتيب الثروات");el.hidden=true;document.body.appendChild(el);return el}
function avHTML(p,lead){const e=EYES[p.av]||[50,45,52];
 return`<span class="trl-av"><img src="img/ui/av_${esc(p.av)}.webp" alt="">${lead?`<i class="trl-sh" style="left:${e[0]}%;top:${e[1]}%;width:${e[2]}%">${SHADES}</i>`:""}${p.on?"":`<i class="trl-off" title="غير متصل"></i>`}</span>`}
function layoutMode(){if(location.hash==="#host"&&innerWidth<1480)return"top";return innerWidth>=1100&&innerWidth/innerHeight>=1.25?"side":"top"}
const RKN=["الأول","الثاني","الثالث","الرابع"];
function cardHTML(x,i,d){const main=x.pl[0]||{av:"potato",nm:x.nm,on:1};
 return`<div class="trl-c" data-i="${i}" style="--tc:${esc(x.c)}">
   <span class="trl-rb" aria-hidden="true"></span><div class="trl-avw"><span class="trl-cr">${CROWN}</span><span class="trl-avs"></span>${x.pl.length>1?`<span class="trl-more">${x.pl.slice(1,4).map(p=>`<img src="img/ui/av_${esc(p.av)}.webp" alt="">`).join("")}</span>`:""}</div>
   <div class="trl-tx"><b class="trl-nm">${esc(d.md==="ind"?(main.nm||x.nm):x.nm)}</b><span class="trl-rk"></span></div>
   <b class="trl-v" dir="ltr"></b><em class="trl-pop" dir="ltr"></em><em class="trl-ps" aria-hidden="true">▲ تجاوز!</em></div>`}
function render(){
 let d=null;try{d=window.TFH_RAIL&&window.TFH_RAIL()}catch(e){}
 const R=ensure();
 const show=!!(d&&d.on&&d.s&&d.s.length>1&&!HIDE.has(d.gid)&&!document.querySelector(".apov:not([hidden])"));
 document.body.classList.toggle("rail-on",show);
 if(!show){R.hidden=true;document.body.classList.remove("rail-side","rail-top");return}
 const mode=layoutMode();document.body.classList.toggle("rail-side",mode==="side");document.body.classList.toggle("rail-top",mode==="top");
 let top=0;document.querySelectorAll("header,.topbar,nav,.pkbar").forEach(h=>{if(!h.offsetParent&&getComputedStyle(h).position!=="fixed")return;const r=h.getBoundingClientRect();if(r.height>0&&r.top<160&&r.bottom<innerHeight*.4)top=Math.max(top,Math.round(r.bottom))});R.style.setProperty("--trl-top",top+"px");
 const S=d.s,vals=S.map(x=>+x.v||0),mx=Math.max(...vals),leaders=vals.filter(v=>v===mx).length,lead=mx>0&&leaders===1?vals.indexOf(mx):-1;
 const rk=vals.map(v=>1+vals.filter(w=>w>v).length);
 /* ترتيب البطاقات = ترتيب الثروات (والتعادل بترتيب الخانات) */
 const ord=vals.map((v,i)=>i).sort((a,b)=>vals[b]-vals[a]||a-b);
 /* مكافأة أو خصم جديد: نعرض الفرق جنب الرصيد (القيم كلها من الهوست، فإعادة الاتصال ما تكرر شي) */
 let gUp=false,gDn=false;S.forEach((x,i)=>{const pv=last[i];if(pv!=null&&pv!==vals[i]){pops[i]={v:vals[i]-pv,t:Date.now()};if(vals[i]>pv)gUp=true;else gDn=true}last[i]=vals[i]});
 if(gUp)snd(true);else if(gDn)snd(false);
 /* الهيكل (أسماء، شخصيات، اتصال) يتبني مرة؛ الأرصدة والترتيب يتحدثون بدون ما نهدم البطاقات عشان تتحرك بسلاسة */
 const key=JSON.stringify([mode,S.map(x=>[x.nm,x.c,x.pl.map(p=>p.av+p.nm)])]);
 if(key!==lastKey){lastKey=key;lastOrd=null;
  const cards=S.map((x,i)=>cardHTML(x,i,d));
  if(mode==="side")R.innerHTML=`<div class="trl-col r"></div><div class="trl-col l"></div><div hidden>${cards.join("")}</div>`;
  else R.innerHTML=`<div class="trl-row" style="--n:${cards.length}"></div><div hidden>${cards.join("")}</div>`;
  R.dataset.mode=mode}
 const byI=i=>R.querySelector(`.trl-c[data-i="${i}"]`);
 /* الشخصية + النظارة للمتصدر + الاتصال */
 S.forEach((x,i)=>{const c=byI(i);if(!c)return;const main=x.pl[0]||{av:"potato",nm:x.nm,on:1},isL=i===lead,k=main.av+"|"+main.on+"|"+isL;const w=c.querySelector(".trl-avs");if(w.dataset.k!==k){w.dataset.k=k;w.innerHTML=avHTML(main,isL)}
  c.classList.toggle("lead",isL);const rt=c.querySelector(".trl-rk"),t2=rk[i]===1&&lead===i?"👑 الأغنى":"المركز "+(RKN[rk[i]-1]||rk[i]);if(rt.textContent!==t2)rt.textContent=t2;c.querySelector(".trl-rb").textContent=rk[i];c.dataset.rk=rk[i]});
 /* تبديل المراكز: نحفظ مكان كل بطاقة، نرتبها من جديد، وبعدين نحركها من مكانها القديم (FLIP) */
 const okey=ord.join(",");
 if(okey!==(lastOrd&&lastOrd.join(","))){
  const before={};if(lastOrd)ord.forEach(i=>{const c=byI(i);if(c&&c.offsetParent)before[i]=c.getBoundingClientRect()});
  if(mode==="side"){const half=Math.ceil(ord.length/2),cr=R.querySelector(".trl-col.r"),clf=R.querySelector(".trl-col.l");ord.forEach((i,k)=>{const c=byI(i);if(c)(k<half?cr:clf).appendChild(c)})}
  else{const row=R.querySelector(".trl-row");ord.forEach(i=>{const c=byI(i);if(c)row.appendChild(c)})}
  if(lastOrd&&!RM())ord.forEach((i,k)=>{const c=byI(i),b0=before[i];if(!c||!b0)return;const b1=c.getBoundingClientRect(),dx=b0.left-b1.left,dy=b0.top-b1.top;if(Math.abs(dx)<1&&Math.abs(dy)<1)return;try{c.animate([{transform:`translate(${dx}px,${dy}px)`},{transform:"translate(0,0)"}],{duration:650,easing:"cubic-bezier(.2,1.25,.35,1)"})}catch(e){}});
  /* اللي تقدّم مركز أو أكثر: حركة «تجاوز» قصيرة */
  if(lastOrd)ord.forEach((i,k)=>{const was=lastOrd.indexOf(i);if(was>k){const c=byI(i);if(!c)return;c.classList.remove("pass");void c.offsetWidth;c.classList.add("pass");clearTimeout(c._ps);c._ps=setTimeout(()=>c.classList.remove("pass"),1700)}});
  lastOrd=ord.slice()}
 /* الأرصدة تتحرك تدريجياً: الربح يطلع بنعومة، والخصم ينزل بسرعة مع رجفة حمرا */
 ord.forEach(i=>{const c=byI(i);if(!c)return;const b=c.querySelector(".trl-v"),to=vals[i],from=b.dataset.shown==null?to:+b.dataset.shown;
  if(from!==to){if(b._to!==to){b._to=to;cancelAnimationFrame(b._a);const up=to>from,dur=RM()?1:up?1100:750,t0=Date.now();c.classList.remove("cu","cd");void c.offsetWidth;c.classList.add(up?"cu":"cd");clearTimeout(c._cc);c._cc=setTimeout(()=>c.classList.remove("cu","cd"),dur+500);
    const f=()=>{const k=Math.min(1,(Date.now()-t0)/dur),e=up?1-Math.pow(1-k,3):k*k*(3-2*k),v=Math.round(from+(to-from)*e);b.textContent=fmt(v);b.dataset.shown=v;if(k<1)b._a=requestAnimationFrame(f);else{b._a=0;b._to=null}};b._a=requestAnimationFrame(f)}}
  else if(!b._a){b.dataset.shown=to;const tx=fmt(to);if(b.textContent!==tx)b.textContent=tx}
  const P=pops[i],pe=c.querySelector(".trl-pop");if(P&&Date.now()-P.t<2600){if(pe.dataset.t!=String(P.t)){pe.dataset.t=P.t;pe.textContent=gain(P.v);pe.className="trl-pop "+(P.v>0?"up":"dn");void pe.offsetWidth;pe.classList.add("go");const em=P.v>0?"joy":"sad";c.classList.remove("joy","sad");void c.offsetWidth;c.classList.add(em);clearTimeout(c._em);c._em=setTimeout(()=>c.classList.remove(em),1500)}}});
 if(lead!==lastLead){if(lastLead!==-2&&lead>=0){const c=byI(lead);if(c){c.classList.add("newlead");setTimeout(()=>c.classList.remove("newlead"),1400)}}lastLead=lead}
 R.hidden=false;
 if(mode==="top"){const hb=Math.round(R.getBoundingClientRect().bottom);if(hb>0&&document.body.style.getPropertyValue("--trl-b")!==hb+"px")document.body.style.setProperty("--trl-b",hb+"px")}}
setInterval(render,400);addEventListener("resize",()=>{lastKey="";render()});addEventListener("hashchange",()=>setTimeout(render,50));
})();
