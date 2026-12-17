/* =====================================================================
   المحتوى التلقائي: يجيب الأسئلة الجاهزة من قاعدة البيانات ويدمجها مع
   محتوى الموقع الأصلي (بدون تكرار)، ويرسل البلاغات.
   ما يحلل شي في المتصفح: كل التحليل صار مسبقاً في الخادم.
   ===================================================================== */
(function(){
"use strict";
const X=window.TFH;if(!X)return;
const C=window.TFH_AUTO_CFG||{};
const ON=!!(C.url&&C.key&&/^https:\/\//.test(C.url));
const LS={get(k,d){try{const v=localStorage.getItem(k);return v==null?d:JSON.parse(v)}catch(e){return d}},set(k,v){try{localStorage.setItem(k,JSON.stringify(v))}catch(e){}}};
const shuffle=a=>{a=a.slice();for(let i=a.length-1;i>0;i--){const j=Math.floor(Math.random()*(i+1));[a[i],a[j]]=[a[j],a[i]]}return a};
const norm=s=>String(s||"").toLowerCase().replace(/[^a-z0-9]+/g,"");

let reporter=LS.get("tfh-reporter","");
if(!/^[a-z0-9]{16,40}$/.test(reporter)){const a=crypto.getRandomValues(new Uint8Array(12));reporter=[...a].map(x=>x.toString(16).padStart(2,"0")).join("");LS.set("tfh-reporter",reporter)}

async function rpc(fn,args){
 const h={"Content-Type":"application/json","apikey":C.key};
 if(/^eyJ/.test(C.key))h.Authorization="Bearer "+C.key;
 const r=await fetch(C.url.replace(/\/+$/,"")+"/rest/v1/rpc/"+fn,{method:"POST",headers:h,body:JSON.stringify(args||{})});
 if(!r.ok)throw new Error(fn+" "+r.status);
 return r.json()}

/* الأسئلة اللي انلعبت (آخر 400) ما ترجع إلا بعد ما تخلص الباقية */
const seen={mr:LS.get("tfh-auto-seen-mr",[]),clip:LS.get("tfh-auto-seen-clip",[])};
function used(kind,list){let ch=false;for(const it of list||[]){const q=it&&it.q;if(q&&!seen[kind].includes(q)){seen[kind].push(q);ch=true}}
 if(ch){seen[kind]=seen[kind].slice(-400);LS.set("tfh-auto-seen-"+kind,seen[kind]);clearTimeout(used._t);used._t=setTimeout(load,4000)}}

/* ألعاب الفقرة الأصلية: ما نكررها من المحتوى التلقائي */
const builtinMr=new Set((X.MRQ||[]).filter(q=>!q.auto).map(q=>norm(q.o[q.a]&&q.o[q.a].t)));

function addMr(rows){const have=new Set(X.MRQ.map(q=>q.v));let n=0;
 for(const r of rows||[]){const v="a"+r.id;if(have.has(v))continue;
  const o=(r.options||[]).map(x=>({t:String(x.t||""),img:String(x.img||"")}));
  if(o.length!==3||!o.every(x=>x.t&&/^https:\/\//.test(x.img))||builtinMr.has(norm(o[0].t)))continue;
  X.MRQ.push({v,p:r.platform,y:{id:r.video_id,s:+r.start_s,e:+r.end_s},o,a:0,d:r.difficulty,q:r.id,auto:true});have.add(v);n++}
 return n}
function addClips(rows){const have=new Set(X.RCLIPS.map(c=>c.id));let n=0;
 for(const r of rows||[]){const id="ya"+r.id;if(have.has(id))continue;
  /* نوقف قبل الوقت المحدد بربع ثانية احتياط عشان ما يبان أول الحدث */
  const s=+r.start_s,ps=Math.max(4,+r.pause_s-s-.25),e=+r.end_s-s;if(!(ps>0&&e>ps))continue;
  const opts=shuffle([r.correct,...(r.wrong||[])].map(String));
  X.RCLIPS.push({id,kind:"yta",title:String(r.title_ar||"مقطع"),yid:r.video_id,start:s,pause:ps,end:e,think:30,opts,o:opts.indexOf(String(r.correct)),q:r.id,orient:r.orientation==="portrait"?"portrait":"landscape",auto:true});
  have.add(id);n++}
 return n}

let loading=null,stats={mr:0,clips:0};
function load(){if(!ON)return Promise.resolve(stats);if(loading)return loading;
 loading=Promise.all([
  rpc("mr_sample",{p_platforms:null,p_difficulty:null,p_exclude:seen.mr.slice(-300),p_limit:90}).catch(()=>[]),
  rpc("clip_sample",{p_exclude:seen.clip.slice(-300),p_limit:45}).catch(()=>[])
 ]).then(([m,c])=>{stats.mr+=addMr(m);stats.clips+=addClips(c);
  /* لو كل شي انلعب، نصفّر الذاكرة عشان ترجع الأسئلة */
  if(!m.length&&seen.mr.length){seen.mr=[];LS.set("tfh-auto-seen-mr",[])}
  if(!c.length&&seen.clip.length){seen.clip=[];LS.set("tfh-auto-seen-clip",[])}
  try{window.dispatchEvent(new Event("tfh-auto"))}catch(_){}
  /* نجهّز مشغل يوتيوب مسبقاً عشان يبدأ المقطع بسرعة */
  if((stats.mr||stats.clips)&&window.TFH_YT)window.TFH_YT.load().catch(()=>{});
  return stats}).finally(()=>{loading=null});
 return loading}

/* بلاغ: inappropriate | wrong | broken | other */
async function report(kind,q,reason){if(!ON||!q)return"off";
 try{return await rpc("report_question",{p_kind:kind,p_id:q,p_reason:reason,p_reporter:reporter})}catch(e){return"error"}}

/* سؤال بديل لما يتعطل مقطع */
function substituteMr(exclude,d){const pool=X.MRQ.filter(q=>!exclude.has(q.v));
 const same=pool.filter(q=>!d||d==="mix"||(q.d||"medium")===d);const list=same.length?same:pool;
 const fresh=list.filter(q=>!(q.q&&seen.mr.includes(q.q)));
 const pick=(fresh.length?fresh:list);return pick.length?pick[Math.floor(Math.random()*pick.length)]:null}
function substituteClip(exclude){const pool=X.RCLIPS.filter(c=>c.url||c.kind==="yta").filter(c=>!exclude.has(c.id));
 return pool.length?pool[Math.floor(Math.random()*pool.length)]:null}

/* فلتر مستوى الصعوبة. المحتوى الأصلي يُعتبر «متوسط» */
function filterMr(all,d,need){if(!d||d==="mix")return all;const f=all.filter(q=>(q.d||"medium")===d);
 return f.length>=(need||1)?f:f.concat(shuffle(all.filter(q=>!f.includes(q))))}

/* يختار n أسئلة: من المستوى المطلوب أول، وإذا ما كفّت يكمّل من الباقي */
function pickMr(all,d,n,pick){if(!d||d==="mix")return pick(all,n);const f=all.filter(q=>(q.d||"medium")===d);
 if(f.length>=n)return pick(f,n);const rest=all.filter(q=>!f.includes(q));
 return shuffle([...pick(f,f.length),...pick(rest,n-f.length)])}

/* قائمة البلاغ الصغيرة (نفس الشكل في كل الفقرات) */
function reportMenu(kind,q,anchor){if(!q||!ON)return;const old=document.querySelector(".tfh-rep");if(old)old.remove();
 const m=document.createElement("div");m.className="tfh-rep";m.setAttribute("role","dialog");m.setAttribute("aria-label","بلّغ عن المقطع");
 m.innerHTML=`<div class="in"><b>وش المشكلة؟</b><button type="button" data-r="inappropriate">مقطع غير مناسب</button><button type="button" data-r="wrong">الإجابة غلط</button><button type="button" data-r="broken">المقطع ما يشتغل</button><button type="button" class="x" data-r="">إلغاء</button><p class="msg" aria-live="polite"></p></div>`;
 m.onclick=async e=>{const b=e.target.closest("button");if(!b&&e.target!==m)return;if(!b||!b.dataset.r){m.remove();return}
  m.querySelectorAll("button").forEach(x=>x.disabled=true);const r=await report(kind,q,b.dataset.r);
  m.querySelector(".msg").textContent=r==="ok"?"وصل بلاغك، شكراً لك ✓":r==="limit"?"وصلت حد البلاغات اليومي":"ما قدرنا نرسل البلاغ، جرّب بعدين";
  if(anchor){anchor.disabled=true;anchor.textContent="🚩 تم البلاغ"}setTimeout(()=>m.remove(),1600)};
 document.body.appendChild(m)}

function toast(msg){const d=document.createElement("div");d.className="tfh-toast";d.setAttribute("role","status");d.textContent=msg;document.body.appendChild(d);setTimeout(()=>d.classList.add("out"),2600);setTimeout(()=>d.remove(),3200)}

window.TFH_AUTO={on:ON,load,used,report,reportMenu,substituteMr,substituteClip,filterMr,pickMr,toast,get stats(){return stats}};
if(ON){if(document.readyState==="complete")load();else window.addEventListener("load",()=>load())}
})();
