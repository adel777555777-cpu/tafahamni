/* =====================================================================
   Audio Manager — مستوى صوت مستقل لكل نوع (الموسيقى، المؤثرات، الأزرار، العد، الفوز)
   ويتحفظ لكل مستخدم. كل مصدر صوت يمر من هنا، فتغيير المستوى ينطبق على طول.
   ===================================================================== */
(function(){
"use strict";
const DEF={music:.15,sfx:.45,voice:.8,ui:.25,count:.4,win:.35};
/* المستوى المرجعي = الصوت الأصلي للتصميم (يعني 50% = نفس الصوت القديم) */
const REF={music:.5,sfx:.5,voice:.8,ui:.5,count:.5,win:.5};
const K="tfh-audio";let L={...DEF},mute=false;
try{const j=JSON.parse(localStorage.getItem(K)||"null");if(j&&typeof j==="object"){for(const k in DEF)if(typeof j[k]==="number"&&j[k]>=0&&j[k]<=1)L[k]=j[k];mute=!!j.mute}}catch(e){}
const nodes=[];/* {g,base,cat} */const buses=new Map();
const mult=cat=>mute?0:(L[cat]==null?1:L[cat]/(REF[cat]||.5));
function apply(){for(let i=nodes.length-1;i>=0;i--){const x=nodes[i];try{x.g.gain.value=x.base*mult(x.cat)}catch(e){nodes.splice(i,1)}}
 buses.forEach((m,ctx)=>m.forEach((g,cat)=>{try{g.gain.value=mult(cat)}catch(e){}}))}
function save(){try{localStorage.setItem(K,JSON.stringify({...L,mute}))}catch(e){}}
const AM=window.TFH_AUDIO={
 DEF,get levels(){return{...L}},get muted(){return mute},
 lv:cat=>L[cat],mult,
 set(cat,v){if(!(cat in DEF))return;L[cat]=Math.max(0,Math.min(1,+v||0));save();apply()},
 setMute(v){mute=!!v;save();apply()},
 reset(){L={...DEF};mute=false;save();apply()},
 /* عقدة صوت موجودة (موسيقى مثلًا): نضبطها الحين ونحدّثها مع أي تغيير */
 track(g,base,cat){if(!g||!g.gain)return g;if(nodes.length>40)nodes.splice(0,nodes.length-40);nodes.push({g,base,cat});try{g.gain.value=base*mult(cat)}catch(e){}return g},
 /* مسار لكل نوع داخل كل AudioContext */
 bus(ctx,cat){cat=cat||AM.cur||"sfx";let m=buses.get(ctx);if(!m){m=new Map();buses.set(ctx,m)}let g=m.get(cat);if(!g){g=ctx.createGain();g.gain.value=mult(cat);g.connect(ctx.destination);m.set(cat,g)}return g},
 cur:"sfx"};
/* أي مؤثر صوتي ينتمي لأي نوع */
const CAT={click:"ui",hover:"ui",tick:"count",cd:"count",win:"win",fanfare:"win",cheer:"win",lose:"sfx"};
AM.catOf=k=>CAT[k]||"sfx";
/* نفس صوت الإجابة/الفوز ما يتكرر خلال أقل من ربع ثانية (ضغطتين أو حدثين بنفس اللحظة) */
const ONCE=new Set(["ok","no","win","lose","start","boom","heart","lockIn","deny","coin","fanfare"]);const last={};
AM.allow=k=>{if(!ONCE.has(k))return true;const t=performance.now();if(t-(last[k]||0)<250)return false;last[k]=t;return true};
/* ميزة الجوال: أول لمسة تفتح الصوت (سفاري يقفله لين يتفاعل المستخدم) */
const unlock=()=>{buses.forEach((m,ctx)=>{try{if(ctx.state==="suspended")ctx.resume()}catch(e){}})};
addEventListener("pointerdown",unlock,{passive:true});addEventListener("keydown",unlock);
})();
