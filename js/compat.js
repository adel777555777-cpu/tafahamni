/* =====================================================================
   Game Player Compatibility — مرجع واحد يحدد هل اللعبة تنلعب بعدد اللاعبين الحالي.
   كل لعبة لها إعداد مستقل:
     sizes : التشكيلات المسموحة (عدد اللاعبين بكل فريق، والفريقين متساويين)
     max   : أعلى عدد يشارك من كل فريق (الباقي ينتظر دوره بالقرعة)
     draw  : القرعة مسموحة لتوحيد العدد أو تقليله
     eq    : لازم الفريقين متساويين (false = أي عدد مع لاعب واحد على الأقل بكل فريق)
     exact : ما تشتغل إلا بهالتشكيلة بالضبط (وإلا تنقفل)
     why   : سبب الإقفال اللي يشوفه الهوست
   النتيجة: {st:"ok"|"draw"|"lock", n, why, label}
   ===================================================================== */
(function(){
"use strict";
const T={
 khl:  {sizes:[1,2,3,4,5,6],max:6,draw:true,eq:true},
 meme: {sizes:[1,2],max:2,draw:true,eq:true},
 pasha:{sizes:[1,2],max:2,draw:true,eq:true},
 words:{sizes:[2],max:2,draw:false,eq:true,exact:true,why:"تحتاج لاعبين اثنين بكل فريق بالضبط (2 ضد 2)"},
 memo: {sizes:[1],max:1,draw:true,eq:true},
 glass:{sizes:null,max:8,draw:false,eq:false},
 race: {sizes:[1],max:1,draw:true,eq:true},
 bet:  {sizes:[2],max:2,draw:false,eq:true,exact:true,why:"تحتاج لاعبين اثنين بكل فريق بالضبط (2 ضد 2)"},
 /* لوحة الأسئلة للفريق كامل، مو لشخص: أي عدد يلعب */
 trivia:{sizes:null,max:99,draw:false,eq:false},
 quiz: {sizes:[1,2],max:2,draw:true,eq:true},
 ltr:  {sizes:[1,2],max:2,draw:true,eq:true},
 clip: {sizes:[1],max:1,draw:true,eq:true},
 eng:  {sizes:[1],max:1,draw:true,eq:true},
 ball: {sizes:[1],max:1,draw:true,eq:true},
 sync: {sizes:[2],max:2,draw:false,eq:true,exact:true,why:"تحتاج لاعبين اثنين بكل فريق بالضبط (2 ضد 2)"},
 taste:{sizes:[2],max:2,draw:false,eq:true,exact:true,why:"تحتاج لاعبين اثنين بكل فريق بالضبط (2 ضد 2)"},
 /* إيش اللي انسرق + ركلات الجزاء: تبقى على تصنيفها السابق (لاعب على الأقل بكل فريق، بدون قرعة) */
 thief:{sizes:null,max:99,draw:false,eq:false},
 pen:  {sizes:null,max:99,draw:false,eq:false},
 /* r100: ثقة أم خيانة لاعب من كل فريق، ومداقش كل واحد لحاله (حتى 4 من كل فريق) */
 /* r114: ثقة أم خيانة ومداقش وبرا اللوحة للوضع الفردي بس */
 tob:  {solo:1},
 mdq:  {solo:1},
 bra:  {solo:1}
};
const ar=x=>String(x);
function label(n){return`${ar(n)} ضد ${ar(n)}`}
/* a,b = عدد اللاعبين الحقيقيين المتصلين بكل فريق (بدون المتفرجين والمحجوزين والمنقطعين) */
function evaluate(id,a,b){const c=T[id];a=a|0;b=b|0;
 if(c&&c.solo)return{st:"lock",why:"هذي اللعبة للوضع الفردي بس"};
 if(!c)return a&&b?{st:"ok",n:Math.min(a,b),label:""}:{st:"lock",why:"تحتاج لاعب واحد على الأقل بكل فريق"};
 if(!a||!b)return{st:"lock",why:"تحتاج لاعب واحد على الأقل بكل فريق"};
 if(!c.eq){/* أي عدد: كل الموجودين يلعبون (لحد الأعلى) */const x=Math.min(a,c.max),y=Math.min(b,c.max);
  return x===a&&y===b?{st:"ok",n:0,label:`${ar(b)} ضد ${ar(a)}`}:{st:"draw",n:c.max,label:`حتى ${ar(c.max)} من كل فريق`}}
 if(c.exact){const k=c.sizes[0];if(a===k&&b===k)return{st:"ok",n:k,label:label(k)};
  if(c.draw&&a>=k&&b>=k)return{st:"draw",n:k,label:label(k)};return{st:"lock",why:c.why||`تحتاج ${label(k)}`}}
 if(a===b&&c.sizes.includes(a))return{st:"ok",n:a,label:label(a)};
 const n=Math.min(a,b,c.max);
 if(c.draw&&c.sizes.includes(n))return{st:"draw",n,label:label(n)};
 return{st:"lock",why:`التشكيلة الحالية غير مدعومة (تنلعب ${c.sizes.map(label).join(" أو ")})`}}
/* القرعة العادلة: الأقل مشاركة أولًا، وبعدين عشوائي، وما يتكرر نفس اللاعب إذا فيه بديل */
function pickFair(list,k,part,last){const rnd=new Uint32Array(Math.max(1,list.length));try{crypto.getRandomValues(rnd)}catch(e){for(let i=0;i<rnd.length;i++)rnd[i]=Math.random()*4e9}
 const L=list.map((p,i)=>({p,c:(part&&part[p.pid])|0,l:last&&last.includes(p.pid)?1:0,r:rnd[i]}));
 L.sort((x,y)=>x.c-y.c||x.l-y.l||x.r-y.r);return L.slice(0,k).map(x=>x.p)}
/* r84: الوضع الفردي (2 إلى 4 لاعبين، كل لاعب لحاله). on = جاهزة فرديًا، والباقي تنفتح مرحلة مرحلة */
/* r114: الأعداد المسموحة لكل لعبة بالوضع الفردي (2 أو 3 أو 4 لاعبين) */
const IND={tob:{on:1,c:[2,3,4]},mdq:{on:1,c:[4]},bra:{on:1,c:[3,4]},khl:{on:1,c:[2,3,4]},meme:{on:1,c:[2,3,4]},pasha:{on:1,c:[2,3,4]},glass:{on:1,c:[2,3,4]},race:{on:1,c:[2,3,4]},trivia:{on:1,c:[2,3,4]},quiz:{on:1,c:[2,3,4]},ltr:{on:1,c:[2,3,4]},clip:{on:1,c:[2,3,4]},ball:{on:1,c:[2,3,4]},memo:{on:1,c:[2,3,4]}};
function evalInd(id,on){const c=IND[id];on=on|0;
 if(!c)return{st:"lock",why:"هذي اللعبة لنظام الفرق بس"};
 if(!c.on)return{st:"lock",why:"قريبًا في الوضع الفردي"};
 if(on<2)return{st:"lock",why:"تحتاج لاعبين اثنين على الأقل"};
 if(c.c&&!c.c.includes(on)){const need=c.c.find(x=>x>on);return{st:"lock",why:need?`${ar(on)}/${ar(need)} · تحتاج ${need-on===1?"لاعبًا إضافيًا":ar(need-on)+" لاعبين إضافيين"}`:`تنلعب بـ${c.c.map(ar).join(" أو ")} لاعبين بس`}}
 return{st:"ok",n:1,label:`${ar(on)} لاعبين`}}
window.TFH_GPC={T,evaluate,pickFair,label,IND,evalInd};
/* حالة كل لعبة بقائمة الهوست: 🟢 متاحة · 🟡 تحتاج قرعة · 🔴 مقفلة (مع السبب)، وتتحدث لحالها مع دخول وخروج اللاعبين */
function badges(){const N=window.NET;if(!N||!N.H||!N.H.sv||!N.realCount)return;const a=N.realCount(0),b=N.realCount(1);
 const put=(el,k)=>{if(!el||!k)return;const ind=N.MODE&&N.MODE.md==="ind";let on=0;if(ind){N.seatN&&N.seatN();for(let i=0;i<4;i++)if(N.realCount(i))on++}const r=ind?evalInd(k,on):evaluate(k,a,b);let s=el.querySelector(":scope>.gpcb");if(!s){s=document.createElement("span");s.className="gpcb";el.appendChild(s)}
  const txt=r.st==="ok"?`🟢 متاحة${r.label?" · "+r.label:""}`:r.st==="draw"?`🟡 تحتاج قرعة · ${r.label}`:`🔴 مقفلة`;
  const tip=r.st==="lock"?r.why:r.st==="draw"?`بتصير قرعة تختار ${r.label} والباقي يتابعون`:"تبدأ مباشرة";
  if(s.textContent!==txt){s.textContent=txt;s.className="gpcb "+r.st}s.title=tip;s.setAttribute("aria-label",txt+" — "+tip);
  let w=el.querySelector(":scope>.gpcw");if(r.st==="lock"){if(!w){w=document.createElement("small");w.className="gpcw";el.appendChild(w)}if(w.textContent!==r.why)w.textContent=r.why}else if(w)w.remove()};
 document.querySelectorAll("#gameGrid .gc[data-card]").forEach(el=>put(el.querySelector(".cap")||el,el.dataset.card));
 document.querySelectorAll("#nxPanel .nxg[data-nxk]").forEach(el=>put(el,el.dataset.nxk))}
setInterval(()=>{try{badges()}catch(e){}},1500);
window.TFH_GPC.badges=badges;
})();
