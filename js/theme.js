/* =====================================================================
   الهوية البصرية الجديدة: تبدأ من لوبي الألعاب وما بعده فقط
   (الواجهة الرئيسية واختيار الشخصيات ما تتأثر).
   - خلفية خاصة لكل لعبة + شعارها
   - شاشة اللاعب: لوحة الفريقين بالشخصيات (كمبيوتر) أو شريط + صف لاعبين (جوال)
   - نافذة «كيف تلعب؟» بتصميم اللعبة
   ===================================================================== */
(function(){
"use strict";
const X=window.TFH||{},N=()=>window.NET;
const esc=s=>String(s==null?"":s).replace(/[&<>"']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"})[c]);
const num=v=>String(v==null?0:v);
/* r102: نتيجة اللعبة الحالية بالدولار */
const MON=(v,id)=>{const T=window.TFH_MONEY;if(!T)return num(v);let r=1;try{r=T.rate(id)||1}catch(e){}return T.fmt(Math.max(0,Math.round((+v||0)*r)))};
const TCOL=["#22d36b","#3b8bff"];
const AV=k=>/^[a-z]+$/.test(k||"")?`img/ui/av_${k}.webp`:"img/ui/av_potato.webp";
const ART="img/th/";
const abs=u=>{try{return new URL(u,location.href).href}catch(e){return u}};

/* ---------- بيانات كل لعبة (من التصاميم) ---------- */
const T={
 pasha:{bg:"tech",art:1,lg:"مين الباشا فيكم؟",ic:"👑",who:"نفس عدد اللاعبين في كل فريق",
  steps:["اقرأ السؤال التقني وقارن الصورتين.","اختر يمين أو يسار من جوالك.","تقدر تغيّر اختيارك قبل تأكيد الإجابة.","تظهر الإجابات بعد تأكيد الكل أو انتهاء الوقت."],tag:"جاوب صح وبأسرع وقت!"},
 glass:{bg:"hazard",art:1,lg:"زراعة الألغام",ic:"🔴",goal:"اعبر الجسر لأبعد مسافة بدون ما تدوس على لغم!",
  steps:["الجسر 8 صفوف، في كل صف 3 ألواح.","الخصم يزرع 3 أو 4 ألغام بالسر، بحد أقصى لغم واحد في كل صف.","اختاروا لوح واحد من كل صف.","اللوح السليم يقدمكم، واللغم يوقفكم."]},
 clip:{bg:"cinema",art:1,lg:"توقع إيش النهاية؟",ic:"🎬",
  steps:["شوفوا المقطع لين يوقف قبل النهاية.","اتفقوا على نهاية من أربع خيارات.","اختاروا 10 أو 20 أو 30 نقطة.","أي لاعب من فريقكم يقدر يثبّت التوقع والنقاط."],note:"اختياركم مخفي عن الخصم والهوست."},
 taste:{bg:"disco",art:1,lg:"مين يفهم ذوقي؟",ic:"💗",
  steps:["لكل سؤال 4 خيارات.","وزّع 6 بلوكات بالسر حسب ذوقك، بحد أقصى 4 لكل خيار.","خويك يتوقع توزيعك بنفس عدد البلوكات.","تنكشف التوزيعين جنب بعض ونشوف وين تطابقتوا!"]},
 sync:{bg:"palace",art:1,lg:"نتفق أو نختلف",ic:"🤝",
  steps:["اقرأ السؤال وشوف المطلوب.","اتفقوا يعني اختاروا نفس الإجابة، واختلفوا يعني كل واحد يختار إجابة مختلفة.","اختر من جوالك بالسر وبدون كلام.","بعد ما يثبت الكل، تنكشف الإجابات والهوست يحكم."]},
 ltr:{bg:"arcade",art:1,lg:"تحدي الحروف",ic:"👑",goal:"كوّن أكبر عدد من الكلمات خلال 60 ثانية",
  steps:["كل فريق لاعبين أو ثلاثة، وكل لاعب يلعب من جواله.","تظهر للجميع 9 حروف، منها 4 ذهبية. كل حرف ذهبي في الكلمة يجيب لفريقك 10 نقاط.","اضغط أو اكتب 3 حروف على الأقل. استخدم كل حرف بعدد مرات ظهوره فقط.","القاموس يقبل الكلمات المعروفة والهوست يحكم على الباقي. ممنوع تكرار الكلمة."]},
 memo:{bg:"room",art:1,lg:"مين يتذكرني؟",sub:"خمّن لعبة البلايستيشن.",ic:"🎮",
  steps:["شاهد مقطع قصير من لعبة بلايستيشن.","بعد المقطع تظهر 3 أغلفة ألعاب.","الفريقان يتناوبون، كل مقطع لفريق.","اختر غلاف اللعبة وتظهر النتيجة فوراً."]},
 quiz:{bg:"palace",art:1,lg:"معركة العقول",ic:"👑",
  steps:["الفريقان بنفس العدد، ولكل لاعب نفس عدد الأسئلة.","يتناوب الفريقان، ويبدأ لاعب من الفريق الأخضر.","اختر من 4 إجابات قبل ما يخلص الوقت.","إذا انتهى الوقت بدون إجابة، ينحسب السؤال غلط."],tag:"جاوب صح وبسرعة عشان تكسب نقاط إضافية!"},
 bra:{bg:"arcade",hero:"img/g_bra.webp",lg:"برا اللوحة",ic:"✏️",steps:["الفئة للجميع والكلمة للجميع إلا لاعب واحد","كل لاعب يرسم تلميح بدوره (دورتين)","نقاش، بعدين تصويت سري","إذا انكشف المتخفي يخمّن الكلمة من 4 خيارات"],note:"المتخفي إذا أفلت $300 · إذا انكشف وخمّن $200 · التصويت الصح $100",tag:"ارسم.. لمّح.. ولا تنكشف"},
 tob:{bg:"casino",hero:"img/g_tob.webp",lg:"ثقة أم خيانة",ic:"🤝",steps:["يدير كل لاعب عجلة الأموال","يُجمع المبلغ في خزنة مشتركة","تفاوض لمدة محددة","اختر سرًا: ثقة أو خيانة","كشف القرارات وتوزيع الأموال"],note:"ثقة + ثقة بالنص · خائن واحد ياخذ الخزنة كاملة · خيانة + خيانة تضيع",tag:"تثق فيه ولا تخونه؟"},
 mdq:{bg:"stadium",hero:"img/g_mdq.webp",lg:"مداقش",ic:"🃏",steps:["الكل يدخل بالرسوم وياخذ خمس أوراق","زايد أو انسحب (فرصة وحدة)","أعلى مزايدة يفاوض الباقين","اقبل أو اطلب أكثر أو داقش","أقوى ورق يحسم"],note:"تنبيه: الاتفاقات تنلغي إذا خسر المراهن",tag:"شوف ورقك زين!"},
 /* بقية الألعاب: نفس الأسلوب بخلفيات مناسبة */
 ball:{bg:"arena",ic:"⚽"},bet:{bg:"casino",ic:"🎲"},eng:{bg:"tech",ic:"📐"},pen:{bg:"arena",ic:"🥅"},
 race:{bg:"stadium",ic:"⏱️",own:"all"},thief:{bg:"museum",ic:"💎"},trivia:{bg:"palace",ic:"❓"},words:{bg:"arcade",ic:"🔤"},
 /* ألعاب لها تصميمها الخاص داخل الساحة: نستخدم شعارها ورسمتها، وما نكرر عناصرها */
 meme:{bg:"palace",ic:"😂",hero:"img/g_meme.webp",logo:"img/meme_logo.webp",own:"logo"},
 khl:{bg:"palace",ic:"👑",hero:"img/g_khl.webp",logo:"img/kh_logo.webp",own:"all"}
};
X.theme=T;

/* ---------- الصور (لو ما انرفعت ننزل للشعار المرسوم بالكود) ---------- */
const OK={};
function probe(src){if(src in OK)return OK[src];OK[src]=null;const i=new Image();i.onload=()=>{OK[src]=true;apply(true)};i.onerror=()=>{OK[src]=false;apply(true)};i.src=src;return null}
const heroOf=id=>{const t=T[id];if(!t)return"";const s=t.hero||(t.art?ART+"hero_"+id+".webp":"");return s&&probe(s)?s:""};
const logoOf=id=>{const t=T[id];if(!t)return"";const s=t.logo||(t.art?ART+"logo_"+id+".webp":"");return s&&probe(s)?s:""};
const noEmo=s=>String(s||"").replace(/[\u{1F000}-\u{1FFFF}\u2600-\u27BF\uFE0F\u200D]/gu,"").trim();
const titleOf=id=>{const t=T[id];const m=N()&&N().games[id];return noEmo((t&&t.lg)||(m&&m.title)||"")};
function logoHTML(id,cls){const t=T[id]||{},src=logoOf(id),tt=titleOf(id);
 if(src)return`<div class="thl img ${cls||""}" data-g="${esc(id)}"><img src="${esc(src)}" alt="${esc(tt)}" draggable="false"></div>`;
 return`<div class="thl txt ${cls||""}" data-g="${esc(id)}">${t.ic?`<i class="thl-ic" aria-hidden="true">${t.ic}</i>`:""}<b class="thl-t">${esc(tt)}</b>${t.sub?`<small class="thl-s">${esc(t.sub)}</small>`:""}</div>`}
X.thLogo=logoHTML;

/* ---------- الخلفية ---------- */
let bgEl=null;
function bg(id){if(!bgEl){bgEl=document.createElement("div");bgEl.id="thBg";bgEl.setAttribute("aria-hidden","true");bgEl.innerHTML=`<i class="thbg-img"></i><i class="thbg-fl"></i><i class="thbg-sp l"></i><i class="thbg-sp r"></i><i class="thbg-cu l"></i><i class="thbg-cu r"></i><i class="thbg-vg"></i>`;document.body.prepend(bgEl)}
 const t=T[id]||{},kind=t.bg||"tech",h=heroOf(id);
 if(bgEl.dataset.k!==id+"|"+kind+"|"+h){bgEl.dataset.k=id+"|"+kind+"|"+h;bgEl.className="thbg bg-"+kind;bgEl.firstChild.style.backgroundImage=h?`url("${h}")`:""}}

/* ---------- أي لعبة معروضة الحين؟ ---------- */
function current(){const n=N();if(!n)return{id:"",who:""};
 /* اللاعب: لعبة شغالة أو شرح لعبة */
 const v=n.C&&n.C.view;if(v&&v.room&&location.hash==="#live"){const r=v.room;if(r.gid)return{id:r.gid,who:"p"};const b=r.bn;if(b&&b.gid&&(b.k==="guide"||b.k==="peek"))return{id:b.gid,who:"p",guide:1}}
 /* الهوست: صفحة لعبة */
 const h=location.hash.slice(1);if(n.games&&n.games[h]&&!document.body.classList.contains("guest"))return{id:h,who:"h"};
 return{id:"",who:""}}

/* ---------- شاشة اللاعب: الفريقين ---------- */
function card(p,me,cls,col){return`<li class="thp ${cls||""}${p.pid===me?" me":""}${p.on?" on":" off"}"${col?` style="--tc:${col}"`:""}><span class="thp-av"><img src="${AV(p.av)}" alt="" draggable="false"><i class="dot"></i></span><b class="thp-nm">${esc(p.nm)}${p.pid===me?` <small>(أنت)</small>`:""}</b></li>`}
function hud(v,id){const n=N(),w=document.getElementById("nxLive");if(!w)return;const room=v.room,me=v.me.pid;
 let H=document.getElementById("thHud");
 if(!H){H=document.createElement("div");H.id="thHud";H.innerHTML=`<div id="thLogo" class="th-logo"></div><div id="thMb" class="th-mb"></div><aside id="thS0" class="ths"></aside><aside id="thS1" class="ths"></aside><div id="thMp" class="th-mp"></div><div id="thSp" class="th-sp"></div>`;
  /* العناصر تصير أبناء مباشرين للشبكة */
  const kids=[...H.children];kids.forEach(k=>w.appendChild(k));H.remove();
  const mk=document.createElement("i");mk.id="thHud";mk.hidden=true;w.appendChild(mk)}
 const L=document.getElementById("thLogo"),lh=logoHTML(id);if(L._h!==lh){L._h=lh;L.innerHTML=lh}
 const ros=room.ros||[],sc=room.sc||[0,0],tm=room.teams||["",""];
 /* r84: الوضع الفردي: كل لاعب خانة بلونه (الأزرق والأحمر يمين، الأخضر والأصفر يسار) */
 if(room.md==="ind"){const NN=window.NET,C=(NN&&NN.TC)||TCOL,K=Math.max(2,room.n|0||2),seats=Array.from({length:K},(_,i)=>i);
  [0,1].forEach(t=>{const S=document.getElementById("thS"+t);const mine=seats.filter(i=>i%2===t);
   const h=mine.map(i=>{const p=ros.find(x=>x.sd===i);return`<div class="ths-seat" style="--tc:${C[i]}"><div class="ths-hd"><b class="ths-sc">${MON(sc[i],id)}</b><span class="ths-nm">${esc(tm[i]||"")}</span></div><ul class="ths-ul">${p?card(p,me,"",C[i]):`<li class="thp emp">—</li>`}</ul></div>`}).join("");
   if(S._h!==h){S._h=h;S.innerHTML=h;S.style.setProperty("--tc","#22e6ff");S.className="ths ind t"+t}});
  const mb=document.getElementById("thMb"),mbh=seats.map(i=>`<div class="thm" style="--tc:${C[i]}"><b>${MON(sc[i],id)}</b><span>${esc(tm[i]||"")}</span></div>`).join("");if(mb._h!==mbh){mb._h=mbh;mb.innerHTML=mbh;mb.classList.add("ind")}
  const mp=document.getElementById("thMp"),pl=seats.map(i=>ros.find(x=>x.sd===i)).filter(Boolean);
  const mph=`<ul>${pl.map(p=>card(p,me,"sd",C[p.sd])).join("")}</ul>`;if(mp._h!==mph){mp._h=mph;mp.innerHTML=mph;mp.style.setProperty("--n",Math.max(1,pl.length))}
 }else{
 {const mb=document.getElementById("thMb");if(mb)mb.classList.remove("ind")}
 [0,1].forEach(t=>{const S=document.getElementById("thS"+t);const ps=ros.filter(p=>p.sd===t);
  const h=`<div class="ths-hd"><b class="ths-sc">${MON(sc[t],id)}</b><span class="ths-nm">${esc(tm[t])}</span></div><ul class="ths-ul">${ps.map(p=>card(p,me)).join("")||`<li class="thp emp">—</li>`}</ul>`;
  if(S._h!==h){S._h=h;S.innerHTML=h;S.style.setProperty("--tc",TCOL[t]);S.className="ths t"+t}});
 const mb=document.getElementById("thMb"),mbh=[0,1].map(t=>`<div class="thm t${t}" style="--tc:${TCOL[t]}"><b>${MON(sc[t],id)}</b><span>${esc(tm[t])}</span><i class="thm-ic" aria-hidden="true">👥</i></div>`).join("");if(mb._h!==mbh){mb._h=mbh;mb.innerHTML=mbh}
 const mp=document.getElementById("thMp"),pl=[...ros.filter(p=>p.sd===0),...ros.filter(p=>p.sd===1)];
 const mph=`<ul>${pl.map(p=>card(p,me,"t"+p.sd)).join("")}</ul>`;if(mp._h!==mph){mp._h=mph;mp.innerHTML=mph;mp.style.setProperty("--n",Math.max(1,pl.length))}}
 const sp=document.getElementById("thSp"),spn=ros.filter(p=>p.sd==="s").length,sph=`<span class="eye" aria-hidden="true"><svg viewBox="0 0 24 24"><path d="M1.5 12S5.5 5 12 5s10.5 7 10.5 7-4 7-10.5 7S1.5 12 1.5 12z" fill="none" stroke="currentColor" stroke-width="2.2"/><circle cx="12" cy="12" r="3.2" fill="currentColor"/></svg></span>المتفرجون <b dir="ltr">${num(spn)}</b>`;if(sp._h!==sph){sp._h=sph;sp.innerHTML=sph}}

/* ---------- نافذة «كيف تلعب؟» ---------- */
function guide(card){if(card.dataset.th)return;const id=card.dataset.game;card.dataset.th="1";const t=T[id];
 card.classList.add("thg");card.style.setProperty("--tc0",TCOL[0]);card.style.setProperty("--tc1",TCOL[1]);
 const hero=card.querySelector(".gc-hero"),body=card.querySelector(".gc-body");if(!hero||!body)return;
 const hs=heroOf(id);
 if(hs){const im=hero.querySelector("img");if(im)im.src=hs;else hero.insertAdjacentHTML("afterbegin",`<img src="${esc(hs)}" alt="">`);hero.classList.add("art")}
 else if(hero.querySelector("img"))hero.classList.add("art");
 else{hero.classList.add("noart");hero.insertAdjacentHTML("beforeend",logoHTML(id,"in-hero"))}
 body.insertAdjacentHTML("afterbegin",`<div class="thg-h"><b>كيف تلعب؟</b></div>`);
 /* r125: لو فيه شرح مختصر نعتمده وما نغطيه بالشرح الطويل */
 let sh=false;try{const G=window.TFH&&TFH.gguide&&TFH.gguide(id);sh=!!(G&&G.short)}catch(e){}
 if(t){
  if(t.who){const w=body.querySelector(".gc-who");const h=`<div class="gc-who thg-who"><span>${esc(t.who)}</span></div>`;if(w)w.outerHTML=h;else body.querySelector(".thg-h").insertAdjacentHTML("afterend",h)}
  const g=body.querySelector(".gc-goal:not(.gc-pts):not(.gc-tm)");
  if(sh){if(g)g.classList.add("thg-goal")}
  else if(t.goal){const h=`<p class="gc-goal thg-goal"><i aria-hidden="true">🎯</i> ${esc(t.goal)}</p>`;if(g)g.outerHTML=h;else(body.querySelector(".gc-who")||body.querySelector(".thg-h")).insertAdjacentHTML("afterend",h)}
  else if(g&&t.steps)g.classList.add("thg-hide");
  if(t.steps&&!sh){const ol=body.querySelector(".gc-steps");if(ol)ol.innerHTML=t.steps.map(s=>`<li>${esc(s)}</li>`).join("")}
  const ol=body.querySelector(".gc-steps");
  if(ol&&t.note&&!sh)ol.insertAdjacentHTML("afterend",`<p class="thg-note"><i aria-hidden="true">🔒</i> ${esc(t.note)}</p>`);
  if(ol&&t.tag&&!sh)ol.insertAdjacentHTML("afterend",`<p class="thg-tag"><i aria-hidden="true">⚡</i> ${esc(t.tag)} <i aria-hidden="true">⚡</i></p>`)}
 card.closest(".apov")&&card.closest(".apov").classList.add("thov");
 const ov=card.closest(".apov");if(ov){ov.dataset.th=id;if(hs)ov.style.setProperty("--hero",`url("${abs(hs)}")`)}}


/* ---------- نافذة تأكيد بنفس الأسلوب (بدل نافذة المتصفح) ---------- */
window.thAsk=function(msg,yes,o){o=o||{};const old=document.querySelector(".th-ask");if(old)old.remove();
 const d=document.createElement("div");d.className="th-ask";d.setAttribute("role","dialog");d.setAttribute("aria-modal","true");
 d.innerHTML=`<div class="th-ask-c"><i class="th-ask-ic" aria-hidden="true">${o.ic||"⚠️"}</i><p>${esc(msg)}</p><div class="th-ask-b"><button type="button" class="ok">${esc(o.ok||"نعم، أكّد")}</button><button type="button" class="no">${esc(o.no||"إلغاء")}</button></div></div>`;
 document.body.appendChild(d);const ok=d.querySelector(".ok");setTimeout(()=>ok.focus(),30);
 const close=r=>{d.classList.add("out");setTimeout(()=>d.remove(),180);document.removeEventListener("keydown",kd);if(r)try{yes()}catch(e){console.error(e)}};
 const kd=e=>{if(e.key==="Escape")close(false)};document.addEventListener("keydown",kd);
 d.addEventListener("click",e=>{if(e.target===d||e.target.closest(".no"))close(false);else if(e.target.closest(".ok"))close(true)})};

/* ---------- تطبيق ---------- */
let last="";
function apply(force){const c=current(),root=document.documentElement;const k=c.id+"|"+c.who+"|"+(c.guide?1:0);
 if(force||k!==last){last=k;
  root.classList.toggle("th-on",!!c.id);root.classList.toggle("th-p",c.who==="p");root.classList.toggle("th-h",c.who==="h");
  if(c.id){root.dataset.th=c.id;root.dataset.thb=(T[c.id]||{}).bg||"tech";bg(c.id)}else{delete root.dataset.th;delete root.dataset.thb}
  const own=c.id&&T[c.id]&&T[c.id].own||"";if(own)root.dataset.thown=own;else delete root.dataset.thown}
 if(c.id){const lg=logoOf(c.id);root.classList.toggle("th-art",!!lg);if(lg)root.style.setProperty("--th-logo",`url("${abs(lg)}")`);else root.style.removeProperty("--th-logo")}
 if(c.who==="p"&&c.id){const v=N().C.view;try{hud(v,c.id)}catch(e){console.error(e)}}
 document.querySelectorAll(".gcard[data-game]:not([data-th])").forEach(guide)}
setInterval(()=>apply(false),250);
addEventListener("hashchange",()=>apply(true));
new MutationObserver(ms=>{for(const m of ms)for(const n of m.addedNodes){if(n.nodeType===1&&(n.matches(".gcard,.apov,#apG")||n.querySelector&&n.querySelector(".gcard"))){apply(false);return}}}).observe(document.body,{childList:true,subtree:true});
/* أول تحميل: نجهز الصور مبكرًا */
setTimeout(()=>Object.keys(T).forEach(id=>{heroOf(id);logoOf(id)}),1500);
})();
