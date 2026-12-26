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
 meme: {sizes:[1,2,3],max:3,draw:true,eq:true},
 pasha:{sizes:[1,2,3],max:3,draw:true,eq:true},
 words:{sizes:null,max:3,draw:false,eq:false,each:2},
 memo: {sizes:[1],max:1,draw:true,eq:true},
 glass:{sizes:null,max:8,draw:false,eq:false},
 race: {sizes:[1],max:1,draw:true,eq:true},
 bet:  {sizes:null,max:3,draw:false,eq:false},
 /* لوحة الأسئلة للفريق كامل، مو لشخص: أي عدد يلعب */
 trivia:{sizes:null,max:99,draw:false,eq:false},
 quiz: {sizes:[1,2,3],max:3,draw:true,eq:true},
 ltr:  {sizes:[1,2,3],max:3,draw:true,eq:true},
 clip: {sizes:[1],max:1,draw:true,eq:true},
 /* المهندسون: داخل اللعبة قرعة لكل جولة تدور على كل أعضاء الفريق */
 eng:  {sizes:null,max:3,draw:false,eq:false},
 ball: {sizes:[1],max:1,draw:true,eq:true},
 sync: {sizes:null,max:3,draw:false,eq:false,each:2},
 taste:{sizes:null,max:3,draw:false,eq:false,each:2},
 /* إيش اللي انسرق + ركلات الجزاء: تبقى على تصنيفها السابق (لاعب على الأقل بكل فريق، بدون قرعة) */
 thief:{sizes:null,max:99,draw:false,eq:false},
 pen:  {sizes:null,max:99,draw:false,eq:false},
 /* r100: ثقة أم خيانة لاعب من كل فريق، ومداقش كل واحد لحاله (حتى 4 من كل فريق) */
 /* r114: ثقة أم خيانة ومداقش وبرا اللوحة للوضع الفردي بس */
 /* نظام الأوضاع: ثقة أم خيانة بالفرق = ممثل من كل فريق يقرر عن فريقه (والممثل يتبدل بين الألعاب بالقرعة العادلة) */
 tob:  {sizes:[1],max:1,draw:true,eq:true},
 /* مداقش بالفرق: كل واحد يلعب لحاله والمبلغ يروح لرصيد فريقه */
 mdq:  {sizes:null,max:3,draw:false,eq:false},
 /* برا اللوحة بالفرق = 2 ضد 2، كل لاعب يرسم ويصوت ومكسبه يروح لرصيد فريقه */
 bra:  {sizes:null,max:3,draw:false,eq:false,min:3},
 /* وقفها صح!: كل الموجودين يلعبون (حتى 3 من كل فريق = 6 لاعبين) */
 stop: {sizes:null,max:3,draw:false,eq:false},
 /* بالونة الحظ: كل الموجودين ينفخون (حتى 3 من كل فريق)، وأكبر بالونة سليمة لفريقها */
 bln: {sizes:null,max:3,draw:false,eq:false},
 /* ساحة الليزر: كل عضو يلعب لحاله (حتى 3 من كل فريق) ونيران الزملاء مطفية */
 lzr: {sizes:null,max:3,draw:false,eq:false},
 /* تحدي الرامي: أربعة بالضبط بالفرق (3 عدّائين ومتحكم) */
 /* معركة القناصين: كل لاعب لنفسه (فردي 2-4، أو 1 ضد 1) */
 snb: {sizes:null,max:3,draw:false,eq:false},
 /* رحلة النجوم: وضع فردي */
 star: {sizes:[1],max:1,draw:false,eq:true,exact:true,why:"رحلة النجوم فردية (2 إلى 6)"},
 arc: {sizes:[2,3],max:3,draw:true,eq:true},
 fire: {sizes:null,max:3,draw:false,eq:false},
 tile: {sizes:null,max:3,draw:false,eq:false},
 bomb: {sizes:null,max:3,draw:false,eq:false},
 mng: {sizes:null,max:3,draw:false,eq:false,min:4},
 run: {sizes:null,max:3,draw:false,eq:false},
 tbl: {sizes:[1,2,3],max:3,draw:true,eq:true},
 /* صائد المتخفّين: قناص واحد و3 متخفّين بالأكثر (حتى لاعبين من كل فريق) */
 hnt: {sizes:null,max:3,draw:false,eq:false},
 /* رتّبها صح: 2-4 لاعبين، بالفرق ممثل واحد كل جولة */
 shf: {sizes:null,max:3,draw:false,eq:false},
 /* منصة الألوان: 2-4 لاعبين */
 cpl: {sizes:null,max:3,draw:false,eq:false},
 /* جسر الحمم: 2-4 لاعبين */
 jsr: {sizes:null,max:3,draw:false,eq:false},
 /* جسر الحظ: أي عدد لين 6 */
 brg: {sizes:null,max:3,draw:false,eq:false},
 cut: {sizes:null,max:3,draw:false,eq:false},
 diff: {sizes:null,max:3,draw:false,eq:false},
 scr: {sizes:null,max:3,draw:false,eq:false},
 cook: {sizes:null,max:3,draw:false,eq:false}
};
const ar=x=>String(x);
function label(n){return`${ar(n)} ضد ${ar(n)}`}
/* a,b = عدد اللاعبين الحقيقيين المتصلين بكل فريق (بدون المتفرجين والمحجوزين والمنقطعين) */
function evaluate(id,a,b){const c=T[id];a=a|0;b=b|0;
 if(c&&c.solo)return{st:"lock",why:"هذي اللعبة للوضع الفردي بس"};
 if(!c)return a&&b?{st:"ok",n:Math.min(a,b),label:""}:{st:"lock",why:"تحتاج لاعب واحد على الأقل بكل فريق"};
 if(!a||!b)return{st:"lock",why:"تحتاج لاعب واحد على الأقل بكل فريق"};
 if(c.each&&(a<c.each||b<c.each))return{st:"lock",why:`تحتاج ${ar(c.each)} لاعبين على الأقل بكل فريق`};
 if(c.min&&a+b<c.min)return{st:"lock",why:`تحتاج ${ar(c.min)} لاعبين أو أكثر`};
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
/* r114: الأعداد المسموحة لكل لعبة بالوضع الفردي (2 إلى 6 لاعبين) */
const IND={tob:{on:1,c:[2,3,4,5,6]},mdq:{on:1,c:[2,3,4,5,6]},bra:{on:1,c:[3,4,5,6]},khl:{on:1,c:[2,3,4,5,6]},meme:{on:1,c:[2,3,4,5,6]},pasha:{on:1,c:[2,3,4,5,6]},glass:{on:1,c:[2,3,4,5,6]},race:{on:1,c:[2,3,4,5,6]},trivia:{on:1,c:[2,3,4,5,6]},quiz:{on:1,c:[2,3,4,5,6]},ltr:{on:1,c:[2,3,4,5,6]},clip:{on:1,c:[2,3,4,5,6]},ball:{on:1,c:[2,3,4,5,6]},memo:{on:1,c:[2,3,4,5,6]},
 /* ألعاب الفرق اللي تنلعب لاعب ضد لاعب (1 ضد 1) */
 pen:{on:1,c:[2,4,5,6],vt:3},thief:{on:1,c:[2,4,5,6],vt:3},eng:{on:1,c:[2,4,5,6],vt:3},
 /* ألعاب الزملاء. vt = من هالعدد وفوق ينقسم الفردي فريقين بالقرعة، وكل لاعب ياخذ نتيجة فريقه برصيده */
 bet:{on:1,c:[2,4,5,6],vt:3},taste:{on:1,c:[2,4,5,6],vt:3},cook:{on:1,c:[2,4,5,6],vt:3},words:{on:1,c:[4,5,6],vt:3},sync:{on:1,c:[4,5,6],vt:3},
 /* وقفها صح!: كل لاعب لحاله */
 stop:{on:1,c:[2,3,4,5,6]},
 /* بالونة الحظ: كل لاعب ببالونته */
 bln:{on:1,c:[2,3,4,5,6]},
 lzr:{on:1,c:[2,3,4,5,6]},
 fire:{on:1,c:[2,3,4,5,6]},
 tile:{on:1,c:[2,3,4,5,6]},
 bomb:{on:1,c:[2,3,4,5,6]},
 mng:{on:1,c:[4,5,6]},
 tbl:{on:1,c:[2,3,4,5,6]},
 run:{on:1,c:[2,3,4,5,6]},arc:{on:1,c:[2,3,4,5,6]},star:{on:1,c:[2,3,4,5,6]},snb:{on:1,c:[2,3,4,5,6]},
 hnt:{on:1,c:[2,3,4,5,6]},
 shf:{on:1,c:[2,3,4,5,6]},
 cpl:{on:1,c:[2,3,4,5,6]},
 jsr:{on:1,c:[2,3,4,5,6]},
 brg:{on:1,c:[2,3,4,5,6]},
 cut:{on:1,c:[2,3,4,5,6]},
 diff:{on:1,c:[2,3,4,5,6]},
 scr:{on:1,c:[2,3,4,5,6]}};
function evalInd(id,on){const c=IND[id];on=on|0;
 if(!c)return{st:"lock",why:"هذي اللعبة لنظام الفرق بس"};
 if(!c.on)return{st:"lock",why:"قريبًا في الوضع الفردي"};
 if(on<2)return{st:"lock",why:"تحتاج لاعبين اثنين على الأقل"};
 if(c.c&&!c.c.includes(on)){const need=c.c.find(x=>x>on);return{st:"lock",why:need?`${ar(on)}/${ar(need)} · تحتاج ${need-on===1?"لاعبًا إضافيًا":ar(need-on)+" لاعبين إضافيين"}`:`تنلعب بـ${c.c.map(ar).join(" أو ")} لاعبين بس`}}
 return{st:"ok",n:1,vt:c.vt&&on>=c.vt?1:0,label:`${ar(on)} لاعبين`}}
window.TFH_GPC={T,evaluate,pickFair,label,IND,evalInd};
})();
