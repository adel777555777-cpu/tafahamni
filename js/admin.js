/* =====================================================================
   لوحة «إدارة المحتوى التلقائي» — تتكلم مع دالة admin في Supabase
   ===================================================================== */
(function(){
"use strict";
const $=s=>document.querySelector(s),$$=s=>[...document.querySelectorAll(s)];
const esc=s=>String(s??"").replace(/[&<>"']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));
const n=x=>Number(x||0).toLocaleString("en-US");
const C=window.TFH_AUTO_CFG||{};
const API=C.url?C.url.replace(/\/+$/,"")+"/functions/v1/admin":"";
let PW="";try{PW=sessionStorage.getItem("tfh-admin")||""}catch(_){}
const S={tab:"home",kind:"mr",page:0,lpage:0,ov:null,sel:new Set()};

const PLAT={PS1:"بلايستيشن 1",PS2:"بلايستيشن 2",PS3:"بلايستيشن 3",PS4:"بلايستيشن 4"};
const DIFF={easy:"سهل",medium:"متوسط",hard:"صعب"};
const STAT={active:["معتمد","ok"],pending:["ينتظر موافقتك","warn"],disabled:["موقوف","bad"]};
const JOB={"harvest-games":"جلب خمّن اللعبة","harvest-clips":"جلب توقع النهاية","check-links":"فحص الروابط"};
const SRV={youtube:"يوتيوب (وحدات)",youtube_games:"يوتيوب لخمّن اللعبة",gemini_calls:"Gemini (طلبات)",gemini_sec:"Gemini (ثواني فيديو)"};
const REASON={inappropriate:"غير مناسب",wrong:"الإجابة غلط",broken:"ما يشتغل",other:"ثاني"};
const KEYS=[
 {k:"YOUTUBE_API_KEY",t:"مفتاح YouTube Data API",need:true,url:"https://console.cloud.google.com/apis/library/youtube.googleapis.com",how:"فعّل YouTube Data API v3 ← Credentials ← Create credentials ← API key"},
 {k:"GEMINI_API_KEY",t:"مفتاح Gemini",need:true,url:"https://aistudio.google.com/apikey",how:"Create API key. أنشئه في مشروع جوجل بدون فوترة (Billing) عشان يبقى مجاني 100%"},
 {k:"TWITCH_CLIENT_ID",t:"IGDB: Client ID",need:true,url:"https://dev.twitch.tv/console/apps",how:"Register Your Application ← Redirect: http://localhost ← Category: Application Integration ← Client Type: Confidential"},
 {k:"TWITCH_CLIENT_SECRET",t:"IGDB: Client Secret",need:true,url:"https://dev.twitch.tv/console/apps",how:"من نفس التطبيق ← Manage ← New Secret"},
 {k:"RAWG_API_KEY",t:"مفتاح RAWG (اختياري)",need:false,url:"https://rawg.io/apidocs",how:"Get API Key — يُستخدم فقط إذا غلاف IGDB تالف"},
 {k:"GEMINI_MODEL",t:"نموذج Gemini (اختياري)",need:false,url:"https://ai.google.dev/gemini-api/docs/models",how:"اتركه فاضي = gemini-flash-latest"}];

function toast(m,err){document.querySelectorAll(".toast").forEach(x=>x.remove());const d=document.createElement("div");d.className="toast"+(err?" err":"");d.setAttribute("role","status");d.textContent=m;document.body.appendChild(d);setTimeout(()=>d.remove(),3200)}
async function call(action,data){
 const r=await fetch(API,{method:"POST",headers:{"Content-Type":"application/json","x-admin-key":PW,...(C.key?{apikey:C.key}:{})},body:JSON.stringify({action,...data})});
 let j={};try{j=await r.json()}catch(_){}
 if(r.status===401){logout(j.error||"كلمة السر غلط");throw new Error("auth")}
 if(!r.ok)throw new Error(j.error||("خطأ "+r.status));
 return j}
const safe=fn=>async(...a)=>{try{return await fn(...a)}catch(e){if(e.message!=="auth")toast(e.message,true)}};

/* ---------------- دخول ---------------- */
function logout(msg){PW="";try{sessionStorage.removeItem("tfh-admin")}catch(_){}$("#app").hidden=true;$("#logout").hidden=true;$("#login").hidden=false;$("#loginErr").textContent=msg||""}
$("#logout").onclick=()=>logout();
$("#loginF").onsubmit=async e=>{e.preventDefault();PW=$("#pw").value;$("#loginErr").textContent="…";
 try{await call("overview");try{sessionStorage.setItem("tfh-admin",PW)}catch(_){}start()}catch(x){if(x.message!=="auth")$("#loginErr").textContent=x.message}};

function start(){$("#login").hidden=true;$("#app").hidden=false;$("#logout").hidden=false;go(S.tab)}

/* ---------------- تبويبات ---------------- */
$$("nav button").forEach(b=>b.onclick=()=>go(b.dataset.tab));
function go(t){S.tab=t;$$("nav button").forEach(b=>b.setAttribute("aria-current",b.dataset.tab===t?"page":"false"));$$("main>section").forEach(s=>s.hidden=s.id!=="t-"+t);
 ({home,qs:loadQs,reports,usage,logs:loadLogs,settings,keys})[t]()}

/* ---------------- الرئيسية ---------------- */
const home=safe(async()=>{const el=$("#t-home");el.innerHTML='<p class="muted">يحمّل…</p>';const o=S.ov=await call("overview");const st=o.settings;
 const rb=$("#repBadge");rb.hidden=!o.reports;rb.textContent=n(o.reports);
 const target=+st.mr_target_per_platform||500,ctarget=+st.clip_target||1000;
 const missing=KEYS.filter(k=>k.need&&!o.keys[k.k].set);
 const lastRun=j=>{const l=o.last[j];return l?`${ago(l.at)} · <span class="${l.level==="error"?"pill bad":""}">${esc(l.msg)}</span>`:'<span class="muted">ما اشتغل للحين</span>'};
 const mrTot=Object.values(o.mr).reduce((a,b)=>a+b.active,0);
 el.innerHTML=`
 ${missing.length?`<div class="card" style="border-color:var(--amber);margin-bottom:12px"><b>⚠️ باقي مفاتيح:</b> ${missing.map(k=>esc(k.t)).join("، ")}. <button type="button" class="ghost" data-go="keys">حطها الحين</button></div>`:""}
 ${!o.cron?`<div class="card" style="border-color:var(--bad);margin-bottom:12px">الجدولة ما تفعّلت للحين. شغّل خطوة GitHub Actions مرة وحدة.</div>`:""}
 <div class="grid">
  <div class="card"><small>الجلب التلقائي</small><div class="big">${st.auto_enabled!==false?'<span style="color:var(--ok)">شغّال</span>':'<span style="color:var(--bad)">موقف</span>'}</div>
   <small>${st.schedule==="weekly"?`أسبوعي (${dayName(st.schedule_day)})`:"يومي"} · كل ربع ساعة لين تخلص حصة اليوم المجانية</small>
   <div class="row" style="margin-top:8px"><button type="button" id="autoT" class="${st.auto_enabled!==false?"ghost":""}">${st.auto_enabled!==false?"⏸ إيقاف":"▶ تشغيل"}</button></div></div>
  <div class="card"><small>خمّن اللعبة: أسئلة معتمدة</small><div class="big">${n(mrTot)}</div><small>ينتظر موافقتك: ${n(o.mrStatus.pending)} · موقوف: ${n(o.mrStatus.disabled)}</small></div>
  <div class="card"><small>توقع النهاية: أسئلة معتمدة</small><div class="big"><span dir="ltr">${n(o.clipStatus.active)} <small>/ ${n(ctarget)}</small></span></div><div class="bar"><i style="width:${Math.min(100,o.clipStatus.active/ctarget*100)}%"></i></div><small>ينتظر موافقتك: ${n(o.clipStatus.pending)} · موقوف: ${n(o.clipStatus.disabled)}</small></div>
  <div class="card"><small>بلاغات مفتوحة</small><div class="big">${n(o.reports)}</div><button type="button" class="ghost" data-go="reports">راجعها</button></div>
 </div>
 <h3>خمّن اللعبة لكل جيل (الهدف ${n(target)})</h3>
 <div class="grid">${Object.entries(o.mr).map(([p,v])=>`<div class="card"><b>${PLAT[p]}</b><div class="big">${n(v.active)}</div><div class="bar"><i style="width:${Math.min(100,v.active/target*100)}%"></i></div></div>`).join("")}</div>
 <p class="muted">المستويات: سهل ${n(o.diff.easy)} · متوسط ${n(o.diff.medium)} · صعب ${n(o.diff.hard)} — الألعاب في الطابور: ${n(o.games.new)} · بدون مقطع مناسب: ${n(o.games.no_video)}</p>
 <p class="muted">مقاطع توقع النهاية: مقبولة ${n(o.videos.analyzed)} · مرفوضة ${n(o.videos.rejected)} · تنتظر التحليل ${n(o.videos.new+o.videos.verifying)}</p>
 <h3>جلب الحين</h3>
 <div class="card">
  <p class="muted" style="margin-top:0">الأسئلة الإضافية تنجلب بأسرع ما تسمح الحصة المجانية (عادة خلال ساعات، والكبيرة على أيام).</p>
  <div class="row"><b style="min-width:110px">خمّن اللعبة</b>${[10,50,100].map(x=>`<button type="button" data-run="harvest-games" data-b="${x}">+${n(x)}</button>`).join("")}${+st.mr_boost?`<span class="pill warn">باقي ${n(st.mr_boost)}</span>`:""}</div>
  <div class="row" style="margin-top:8px"><b style="min-width:110px">توقع النهاية</b>${[10,50,100].map(x=>`<button type="button" data-run="harvest-clips" data-b="${x}">+${n(x)}</button>`).join("")}${+st.clip_boost?`<span class="pill warn">باقي ${n(st.clip_boost)}</span>`:""}</div>
  <div class="row" style="margin-top:8px"><button type="button" class="ghost" data-run="check-links" data-b="0">🔍 افحص الروابط المعطلة الحين</button>${+st.mr_boost||+st.clip_boost?'<button type="button" class="ghost" id="boostX">إلغاء الطلبات الإضافية</button>':""}</div>
 </div>
 <h3>آخر تشغيل</h3>
 <div class="card">${Object.keys(JOB).map(j=>`<div class="log"><b>${JOB[j]}</b><span></span><span class="m">${lastRun(j)}</span></div>`).join("")}</div>
 <h3>آخر الأحداث</h3><div class="card">${o.logs.map(logRow).join("")||'<p class="muted">ما فيه شي للحين</p>'}</div>`;
 $("#autoT").onclick=safe(async()=>{await call("settings_save",{patch:{auto_enabled:st.auto_enabled===false}});toast("تم");home()});
 el.querySelectorAll("[data-go]").forEach(b=>b.onclick=()=>go(b.dataset.go));
 el.querySelectorAll("[data-run]").forEach(b=>b.onclick=safe(async()=>{b.disabled=true;const r=await call("run",{job:b.dataset.run,boost:+b.dataset.b});toast(r.fired?"بدأ الشغل ✓":"انحفظ الطلب، بيبدأ مع الجدولة الجاية");home()}));
 const bx=$("#boostX");if(bx)bx.onclick=safe(async()=>{await call("boost_cancel");home()});
});
function ago(t){const s=(Date.now()-new Date(t))/1000;if(!isFinite(s))return"";if(s<90)return"قبل لحظات";if(s<3600)return`قبل ${n(Math.round(s/60))} دقيقة`;if(s<86400)return`قبل ${n(Math.round(s/3600))} ساعة`;return`قبل ${n(Math.round(s/86400))} يوم`}
const DAYS=["الأحد","الاثنين","الثلاثاء","الأربعاء","الخميس","الجمعة","السبت"];
const dayName=d=>DAYS[+d]||"";
function logRow(l){return`<div class="log ${esc(l.level)}"><span class="t">${ago(l.at)}</span><span class="pill">${esc(JOB[l.job]||l.job)}</span><span class="m">${esc(l.msg)}</span></div>`}

/* ---------------- الأسئلة ---------------- */
$$("[data-kind]").forEach(b=>b.onclick=()=>{S.kind=b.dataset.kind;S.page=0;$$("[data-kind]").forEach(x=>x.setAttribute("aria-pressed",String(x===b)));$("#fPlat").hidden=$("#fDiff").hidden=S.kind!=="mr";loadQs()});
["#fStatus","#fPlat","#fDiff","#fRep"].forEach(s=>$(s).onchange=()=>{S.page=0;loadQs()});
let st0;$("#fSearch").oninput=()=>{clearTimeout(st0);st0=setTimeout(()=>{S.page=0;loadQs()},400)};
const loadQs=safe(async()=>{const L=$("#qList");L.innerHTML='<p class="muted">يحمّل…</p>';S.sel.clear();
 const r=await call("list",{kind:S.kind,status:$("#fStatus").value,platform:$("#fPlat").value,difficulty:$("#fDiff").value,search:$("#fSearch").value,reported:$("#fRep").checked,page:S.page});
 S.rows=r.rows;
 L.innerHTML=r.rows.length?r.rows.map(S.kind==="mr"?mrRow:clipRow).join(""):'<p class="muted">ما فيه أسئلة بهالفلتر.</p>';
 pager("#qPager",r.total,r.per,S.page,p=>{S.page=p;loadQs()});
 L.querySelectorAll("[data-a]").forEach(b=>b.onclick=()=>act(b.dataset.a,+b.dataset.id));
 L.querySelectorAll("input[data-sel]").forEach(c=>c.onchange=()=>{c.checked?S.sel.add(+c.dataset.sel):S.sel.delete(+c.dataset.sel)})});
function stat(q){const s=STAT[q.status]||[q.status,""];return`<span class="pill ${s[1]}">${s[0]}</span>${q.disabled_reason?` <small class="muted">${esc(reasonTxt(q.disabled_reason))}</small>`:""}${q.reports?` <span class="pill bad">🚩 ${n(q.reports)}</span>`:""}`}
function reasonTxt(r){return r==="admin"?"أوقفته أنت":r.startsWith("reports:")?"بلاغات: "+(REASON[r.split(":")[1]]||""):r.startsWith("video:")?"الفيديو ما صار متاح":r==="cover_broken"?"غلاف تالف":r}
const sec=x=>(+x).toFixed(1).replace(/\.0$/,"");
function acts(q){return`<div class="acts"><button type="button" data-a="preview" data-id="${q.id}">▶ معاينة</button><button type="button" class="ghost" data-a="edit" data-id="${q.id}">✎ تعديل</button>
 ${q.status!=="active"?`<button type="button" class="ok" data-a="approve" data-id="${q.id}">✓ اعتماد</button>`:`<button type="button" class="ghost" data-a="off" data-id="${q.id}">⏸ إيقاف</button>`}<button type="button" class="bad" data-a="del" data-id="${q.id}">🗑 حذف</button></div>`}
function mrRow(q){const o=q.options||[];return`<div class="q ${esc(q.status)}"><input type="checkbox" data-sel="${q.id}" aria-label="تحديد"><div>
 <div class="row"><b>${esc(o[0]&&o[0].t)}</b><span class="pill">${esc(q.platform)}</span><span class="pill">${DIFF[q.difficulty]||""}</span>${stat(q)}</div>
 <div class="covers" style="margin:8px 0">${o.map((x,i)=>`<img src="${esc(x.img)}" alt="${esc(x.t)}" title="${esc(x.t)}" loading="lazy" referrerpolicy="no-referrer" class="${i?"":"ans"}">`).join("")}</div>
 <small class="muted">الخيارات الخطأ: ${o.slice(1).map(x=>esc(x.t)).join(" · ")} — المقطع ${sec(q.start_s)}→${sec(q.end_s)} ث ${q.ai_checked?"· فحصه Gemini ✓":"· بدون فحص Gemini"}</small></div>${acts(q)}</div>`}
function clipRow(q){return`<div class="q ${esc(q.status)}"><input type="checkbox" data-sel="${q.id}" aria-label="تحديد"><div>
 <div class="row"><b>${esc(q.title_ar)}</b>${stat(q)}<span class="pill">😂 ${n(q.funny)}</span><span class="pill">😮 ${n(q.surprise)}</span><span class="pill">ثقة ${n(Math.round(q.confidence*100))}%</span>${q.orientation==="portrait"?'<span class="pill">طولي</span>':""}</div>
 <ul class="opts"><li class="c">${esc(q.correct)}</li>${(q.wrong||[]).map(w=>`<li>${esc(w)}</li>`).join("")}</ul>
 <small class="muted">يبدأ ${sec(q.start_s)} · يوقف ${sec(q.pause_s)} · ينتهي ${sec(q.end_s)} ث</small></div>${acts(q)}</div>`}
function pager(sel,total,per,page,cb){const P=$(sel),pages=Math.ceil(total/per);if(pages<=1){P.innerHTML=total?`<small class="muted">${n(total)}</small>`:"";return}
 P.innerHTML=`<button type="button" class="ghost" ${page<=0?"disabled":""} data-p="${page-1}">السابق</button><span>${n(page+1)} / ${n(pages)} <small class="muted">(${n(total)})</small></span><button type="button" class="ghost" ${page>=pages-1?"disabled":""} data-p="${page+1}">التالي</button>`;
 P.querySelectorAll("[data-p]").forEach(b=>b.onclick=()=>cb(+b.dataset.p))}

const act=safe(async(a,id)=>{const q=(S.rows||[]).find(x=>x.id===id);if(!q)return;
 if(a==="preview")return preview(S.kind,q);
 if(a==="edit")return edit(S.kind,q);
 if(a==="approve"){await call("set_status",{kind:S.kind,ids:[id],status:"active"});toast("انعتمد ✓")}
 if(a==="off"){await call("set_status",{kind:S.kind,ids:[id],status:"disabled"});toast("انوقف")}
 if(a==="del"){if(!confirm("تحذف السؤال نهائياً؟ ما راح ينجلب نفس المقطع مرة ثانية."))return;await call("delete",{kind:S.kind,ids:[id]});toast("انحذف")}
 loadQs()});
const bulk=(fn)=>safe(async()=>{const ids=[...S.sel];if(!ids.length)return toast("حدد أسئلة أول",true);await fn(ids);loadQs()});
$("#selAll").onclick=()=>{const cs=$$("#qList input[data-sel]");const all=cs.every(c=>c.checked);cs.forEach(c=>{c.checked=!all;c.onchange()})};
$("#bulkOk").onclick=bulk(async ids=>{await call("set_status",{kind:S.kind,ids,status:"active"});toast(`انعتمد ${n(ids.length)}`)});
$("#bulkOff").onclick=bulk(async ids=>{await call("set_status",{kind:S.kind,ids,status:"disabled"});toast(`انوقف ${n(ids.length)}`)});
$("#bulkDel").onclick=bulk(async ids=>{if(!confirm(`تحذف ${ids.length} سؤال نهائياً؟`))return;await call("delete",{kind:S.kind,ids});toast(`انحذف ${n(ids.length)}`)});

/* معاينة بمشغّل يوتيوب الرسمي */
function ytEmbed(id,s,e){const u=`https://www.youtube-nocookie.com/embed/${encodeURIComponent(id)}?start=${Math.floor(s)}&end=${Math.ceil(e)}&autoplay=1&rel=0&playsinline=1`;return`<div class="yt"><iframe src="${u}" title="معاينة" allow="autoplay; encrypted-media; picture-in-picture" allowfullscreen></iframe></div>`}
function dlg(html){const d=$("#dlg");$("#dlgIn").innerHTML=html+'<div class="row" style="margin-top:12px"><button type="button" class="ghost" id="dlgX">إغلاق</button></div>';$("#dlgX").onclick=()=>d.close();d.onclose=()=>{$("#dlgIn").innerHTML=""};d.showModal()}
function preview(kind,q){
 if(kind==="mr"){const o=q.options||[];dlg(`<h2>${esc(o[0]&&o[0].t)} <small class="muted">${esc(q.platform)}</small></h2>${ytEmbed(q.video_id,q.start_s,q.end_s)}<p class="muted">اللاعبين يشوفون من ${sec(q.start_s)} إلى ${sec(q.end_s)} ثانية فقط.</p><div class="covers row">${o.map((x,i)=>`<figure style="margin:0;text-align:center"><img src="${esc(x.img)}" alt="" referrerpolicy="no-referrer" style="width:110px;height:150px;object-fit:cover;border:3px solid ${i?"#000":"var(--ok)"}"><figcaption><small>${esc(x.t)}</small></figcaption></figure>`).join("")}</div>`);return}
 dlg(`<h2>${esc(q.title_ar)}</h2><h3>1. اللي يشوفونه قبل الوقفة</h3>${ytEmbed(q.video_id,q.start_s,q.pause_s)}<h3>2. النهاية</h3>${ytEmbed(q.video_id,q.pause_s,q.end_s).replace("autoplay=1","autoplay=0")}<ul class="opts"><li class="c">${esc(q.correct)}</li>${(q.wrong||[]).map(w=>`<li>${esc(w)}</li>`).join("")}</ul>`)}
function edit(kind,q){
 const f=(id,l,v,t="number",extra="")=>`<div class="field"><label for="${id}">${l}</label><input id="${id}" type="${t}" value="${esc(v)}" ${t==="number"?'step="0.1" min="0"':'maxlength="70"'} ${extra}></div>`;
 if(kind==="mr"){dlg(`<h2>تعديل: ${esc(q.options[0].t)}</h2>${ytEmbed(q.video_id,q.start_s,q.end_s)}<div class="grid">${f("eS","بداية المقطع (ثانية)",q.start_s)}${f("eE","نهاية المقطع (ثانية)",q.end_s)}</div>
  <div class="field"><label for="eD">المستوى</label><select id="eD">${Object.entries(DIFF).map(([k,v])=>`<option value="${k}" ${q.difficulty===k?"selected":""}>${v}</option>`).join("")}</select></div><small class="muted">المقطع لازم يكون بين 8 و15 ثانية.</small><div class="row" style="margin-top:10px"><button type="button" id="eSave">حفظ</button></div>`)}
 else dlg(`<h2>تعديل سؤال</h2>${ytEmbed(q.video_id,q.start_s,q.end_s)}<div class="grid">${f("eS","يبدأ (ثانية)",q.start_s)}${f("eP","يوقف (ثانية)",q.pause_s)}${f("eE","ينتهي (ثانية)",q.end_s)}</div>
  ${f("eT","العنوان",q.title_ar,"text",'maxlength="40"')}${f("eC","الإجابة الصحيحة",q.correct,"text")}${f("eW1","خيار خطأ 1",(q.wrong||[])[0]||"","text")}${f("eW2","خيار خطأ 2",(q.wrong||[])[1]||"","text")}
  <small class="muted">قبل الوقفة لازم 5–15 ثانية، والنهاية بعد الوقفة بحد أقصى 20 ثانية. خلّ الخيارات متقاربة بالطول.</small><div class="row" style="margin-top:10px"><button type="button" id="eSave">حفظ</button></div>`);
 $("#eSave").onclick=safe(async()=>{const v=id=>$(id).value;
  const fields=kind==="mr"?{start_s:+v("#eS"),end_s:+v("#eE"),difficulty:v("#eD")}:{start_s:+v("#eS"),pause_s:+v("#eP"),end_s:+v("#eE"),title_ar:v("#eT"),correct:v("#eC"),wrong:[v("#eW1"),v("#eW2")]};
  await call("update",{kind,id:q.id,fields});$("#dlg").close();toast("انحفظ ✓");loadQs()})}

/* ---------------- البلاغات ---------------- */
const reports=safe(async()=>{const el=$("#t-reports");el.innerHTML='<p class="muted">يحمّل…</p>';const r=await call("reports");
 el.innerHTML=`<h2>البلاغات</h2><p class="muted">السؤال يتوقف تلقائياً إذا بلّغ عنه ${n((S.ov&&S.ov.settings.report_threshold)||3)} أشخاص بنفس السبب. «تجاهل» يمسح البلاغات ويرجّعه، و«إيقاف» يشيله من اللعب.</p>`+
 (r.list.length?r.list.map(g=>{const q=g.q||{};const name=g.kind==="mr"?((q.options||[])[0]||{}).t:q.title_ar;
  return`<div class="q"><span class="pill">${g.kind==="mr"?"خمّن اللعبة":"توقع النهاية"}</span><div><b>${esc(name||"(محذوف)")}</b> ${q.status?stat(q):""}<div class="row" style="margin-top:6px">${Object.entries(g.reasons).map(([k,v])=>`<span class="pill bad">${REASON[k]||esc(k)}: ${n(v)}</span>`).join("")}<small class="muted">${ago(g.last)}</small></div>
  ${g.kind==="clip"&&q.correct?`<ul class="opts"><li class="c">${esc(q.correct)}</li>${(q.wrong||[]).map(w=>`<li>${esc(w)}</li>`).join("")}</ul>`:""}</div>
  <div class="acts">${q.video_id?`<button type="button" data-rp="${g.kind}:${g.id}">▶ معاينة</button>`:""}<button type="button" class="ghost" data-rr="dismiss" data-k="${g.kind}" data-id="${g.id}">تجاهل</button><button type="button" class="bad" data-rr="disable" data-k="${g.kind}" data-id="${g.id}">إيقاف</button></div></div>`}).join(""):'<p class="muted">ما فيه بلاغات 👌</p>');
 el.querySelectorAll("[data-rr]").forEach(b=>b.onclick=safe(async()=>{await call("report_resolve",{kind:b.dataset.k,id:+b.dataset.id,do:b.dataset.rr});toast("تم");reports()}));
 el.querySelectorAll("[data-rp]").forEach(b=>b.onclick=()=>{const[k,id]=b.dataset.rp.split(":");const g=r.list.find(x=>x.kind===k&&x.id===+id);preview(k,g.q)})});

/* ---------------- الاستهلاك ---------------- */
const usage=safe(async()=>{const el=$("#t-usage");const o=S.ov||await call("overview");S.ov=o;const st=o.settings;
 const lim={youtube:+st.yt_units_daily,youtube_games:+st.yt_units_games_max,gemini_calls:+st.gemini_calls_daily,gemini_sec:+st.gemini_video_sec_daily};
 const days=[...new Set(o.usage.map(u=>u.day))].sort().reverse();
 const cell=(d,s)=>{const u=o.usage.find(x=>x.day===d&&x.service===s);const v=u?+u.units:0,L=lim[s]||1;return`<td>${n(Math.round(v))}<div class="bar"><i style="width:${Math.min(100,v/L*100)}%"></i></div></td>`};
 el.innerHTML=`<h2>الاستهلاك والتكلفة</h2>
 <div class="grid"><div class="card"><small>التكلفة المتوقعة هذا الشهر</small><div class="big" style="color:var(--ok)">0 ريال</div><small>كل الخدمات على الحصص المجانية فقط. الميزانية مقفلة على صفر: إذا خلصت الحصة يوقف الجلب ويكمل بكرة، وما يتحوّل لمدفوع أبداً.</small></div>
 <div class="card"><small>حدود اليوم</small><div>يوتيوب: ${n(lim.youtube)} وحدة <small class="muted">(من 10,000 مجانية)</small></div><div>Gemini: ${n(lim.gemini_calls)} طلب · ${n(Math.round(lim.gemini_sec/3600*10)/10)} ساعة فيديو <small class="muted">(المجاني 8 ساعات)</small></div><button type="button" class="ghost" data-go2="settings" style="margin-top:8px">تعديل الحدود</button></div></div>
 <h3>آخر 14 يوم</h3>${days.length?`<div style="overflow-x:auto"><table><thead><tr><th>اليوم</th>${Object.keys(SRV).map(s=>`<th>${SRV[s]}</th>`).join("")}</tr></thead><tbody>${days.map(d=>`<tr><td>${esc(d)}</td>${Object.keys(SRV).map(s=>cell(d,s)).join("")}</tr>`).join("")}</tbody></table></div>`:'<p class="muted">ما فيه استهلاك للحين.</p>'}
 <p class="muted">⚠️ Gemini يبقى مجاني بس إذا مفتاحه من مشروع جوجل <b>بدون</b> حساب فوترة (Billing). إذا فعّلت الفوترة في نفس المشروع، جوجل ممكن تحاسب حسب استخدامها.</p>`;
 el.querySelector("[data-go2]").onclick=()=>go("settings")});

/* ---------------- السجل ---------------- */
["#lJob","#lLevel"].forEach(s=>$(s).onchange=()=>{S.lpage=0;loadLogs()});
const loadLogs=safe(async()=>{const r=await call("logs",{job:$("#lJob").value,level:$("#lLevel").value,page:S.lpage});
 $("#lList").innerHTML=r.rows.map(logRow).join("")||'<p class="muted">فاضي</p>';pager("#lPager",r.total,r.per,S.lpage,p=>{S.lpage=p;loadLogs()})});

/* ---------------- الإعدادات ---------------- */
const settings=safe(async()=>{const el=$("#t-settings");const o=await call("overview");S.ov=o;const st=o.settings,cm=st.clip_min||{};
 const num=(k,l,h,min,max,step=1)=>`<div class="field"><label for="s_${k}">${l}</label><input id="s_${k}" data-k="${k}" type="number" min="${min}" max="${max}" step="${step}" value="${esc(st[k])}"><small>${h}</small></div>`;
 const sw=(k,l,h)=>`<div class="field"><label class="switch"><input type="checkbox" id="s_${k}" data-k="${k}" ${st[k]===true||(k==="auto_enabled"&&st[k]!==false)||(k==="auto_approve_high"&&st[k]!==false)?"checked":""}> ${l}</label><small>${h}</small></div>`;
 el.innerHTML=`<h2>الإعدادات</h2>
 <div class="card"><h3 style="margin-top:0">الجلب التلقائي</h3>${sw("auto_enabled","الجلب التلقائي شغّال","إذا أوقفته، أزرار «جلب الحين» تبقى تشتغل.")}
  <div class="grid"><div class="field"><label for="s_schedule">الجدولة</label><select id="s_schedule"><option value="daily" ${st.schedule!=="weekly"?"selected":""}>يومي</option><option value="weekly" ${st.schedule==="weekly"?"selected":""}>أسبوعي</option></select></div>
  <div class="field"><label for="s_schedule_day">يوم الجلب الأسبوعي</label><select id="s_schedule_day">${DAYS.map((d,i)=>`<option value="${i}" ${+st.schedule_day===i?"selected":""}>${d}</option>`).join("")}</select></div></div>
  <div class="grid">${num("mr_target_per_platform","هدف خمّن اللعبة لكل جيل","بعده يوقف الجلب (الأزرار الإضافية تتجاوزه).",0,5000)}${num("clip_target","هدف توقع النهاية","",0,10000)}</div></div>
 <div class="card" style="margin-top:12px"><h3 style="margin-top:0">مراجعة الأسئلة</h3>
  ${sw("mr_require_approval","أراجع أسئلة خمّن اللعبة قبل ما تنزل","الأسئلة الجديدة تنتظر موافقتك في تبويب «الأسئلة».")}
  ${sw("clip_require_approval","أراجع أسئلة توقع النهاية قبل ما تنزل","")}
  ${sw("auto_approve_high","اعتمد تلقائياً الأسئلة عالية الجودة حتى مع المراجعة","توقع النهاية: ضحك 8+ ومفاجأة 8+ وثقة 95%+. خمّن اللعبة: فحص Gemini بثقة 85%+.")}
  <div class="grid">${["funny","surprise"].map(k=>`<div class="field"><label for="s_cm_${k}">أقل درجة ${k==="funny"?"ضحك":"مفاجأة"} (من 10)</label><input id="s_cm_${k}" type="number" min="0" max="10" value="${esc(cm[k]??7)}"></div>`).join("")}
  <div class="field"><label for="s_cm_conf">أقل ثقة بالإجابة (%)</label><input id="s_cm_conf" type="number" min="0" max="100" value="${esc(Math.round((cm.confidence??.9)*100))}"></div></div>
  ${num("report_threshold","عدد البلاغات اللي توقف السؤال","من أشخاص مختلفين بنفس السبب.",1,50)}</div>
 <div class="card" style="margin-top:12px"><h3 style="margin-top:0">الحدود اليومية (مجانية)</h3><div class="grid">
  ${num("yt_units_daily","وحدات يوتيوب باليوم","الحد المجاني 10,000. كل بحث = 100 وحدة.",0,10000,100)}
  ${num("yt_units_games_max","منها لخمّن اللعبة","الباقي لتوقع النهاية وفحص الروابط.",0,10000,100)}
  ${num("gemini_calls_daily","طلبات Gemini باليوم","",0,1500)}
  ${num("gemini_video_sec_daily","ثواني فيديو Gemini باليوم","المجاني لروابط يوتيوب 8 ساعات = 28800 ثانية.",0,28800,600)}</div></div>
 <div class="row" style="margin-top:14px"><button type="button" id="sSave">💾 حفظ الإعدادات</button></div>`;
 $("#sSave").onclick=safe(async()=>{const patch={};
  el.querySelectorAll("input[data-k]").forEach(i=>{patch[i.dataset.k]=i.type==="checkbox"?i.checked:+i.value});
  patch.schedule=$("#s_schedule").value;patch.schedule_day=+$("#s_schedule_day").value;
  patch.clip_min={funny:+$("#s_cm_funny").value,surprise:+$("#s_cm_surprise").value,confidence:+$("#s_cm_conf").value/100};
  await call("settings_save",{patch});toast("انحفظت ✓")})});

/* ---------------- المفاتيح ---------------- */
const keys=safe(async()=>{const el=$("#t-keys");const o=await call("overview");S.ov=o;
 el.innerHTML=`<h2>المفاتيح</h2><p class="muted">تنحفظ في قاعدة بياناتك المقفلة، وما تطلع للموقع أبداً. بعد الحفظ نختبر المفتاح مباشرة.</p>`+
 KEYS.map(k=>{const s=o.keys[k.k]||{};return`<div class="keyrow"><div class="h"><b>${esc(k.t)}</b>${s.set?'<span class="pill ok">محفوظ</span>':k.need?'<span class="pill bad">ناقص</span>':'<span class="pill">اختياري</span>'}${s.env?'<small class="muted">(من GitHub)</small>':""}</div>
  <small class="muted">${esc(k.how)} — <a href="${k.url}" target="_blank" rel="noopener">افتح الرابط</a></small>
  <div class="row"><input type="password" autocomplete="off" data-key="${k.k}" placeholder="${s.set?"•••••••• (اكتب مفتاح جديد للتغيير)":"الصق المفتاح هنا"}" style="flex:1;min-width:200px" aria-label="${esc(k.t)}">
  <button type="button" data-save="${k.k}">حفظ واختبار</button>${s.set?`<button type="button" class="ghost" data-test="${k.k}">اختبار</button>`:""}</div><small class="res" data-res="${k.k}" aria-live="polite"></small></div>`}).join("");
 const show=(k,r)=>{const e=el.querySelector(`[data-res="${k}"]`);e.textContent=r?(r.ok?(/✓/.test(r.msg)?"":"✓ "):"✗ ")+r.msg:"";e.style.color=r&&r.ok?"var(--ok)":"var(--bad)"};
 el.querySelectorAll("[data-save]").forEach(b=>b.onclick=safe(async()=>{const k=b.dataset.save,v=el.querySelector(`[data-key="${k}"]`).value.trim();if(!v&&!confirm("تمسح هذا المفتاح؟"))return;b.disabled=true;
  try{const r=await call("keys_save",{name:k,value:v});toast(v?"انحفظ":"انمسح");await keys();show(k,r.test||(v?{ok:true,msg:"انحفظ"}:null))}finally{b.disabled=false}}));
 el.querySelectorAll("[data-test]").forEach(b=>b.onclick=safe(async()=>{b.disabled=true;show(b.dataset.test,{ok:true,msg:"يختبر…"});const r=await call("keys_test",{name:b.dataset.test});show(b.dataset.test,r);b.disabled=false}))});

/* ---------------- تشغيل ---------------- */
if(!API){$("#login").hidden=false;$("#cfgMsg").innerHTML="الموقع مو مربوط بـSupabase للحين. شغّل خطوة GitHub Actions «Setup auto content» مرة وحدة، وهي تربطه تلقائياً.";$("#loginF").hidden=true}
else if(PW){call("overview").then(start).catch(()=>{})}
else $("#login").hidden=false;
})();
