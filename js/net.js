/* =====================================================================
   تفهمني — المحرك الجماعي (NET)
   - جهاز الهوست هو "الخادم": يملك حالة اللعب الكاملة، يتحقق من كل إجراء،
     ويحسب النقاط، ويحفظ المباراة في جهازه.
   - كل جهاز ياخذ "منظوره" الخاص فقط، مشفّر بمفتاح خاص فيه (ECDH + AES-GCM)،
     فالبيانات السرية ما توصل أصلًا للجهاز غير المصرّح له.
   - المتفرج يستلم المنظور العام + منظور الأخضر + منظور الأزرق، والتبديل فوري.
   ===================================================================== */
(function(){
"use strict";
const ASK=(m,f)=>{if(window.thAsk)window.thAsk(m,f);else if(confirm(m))f()};
const X=window.TFH;if(!X){console.error("TFH missing");return}
const {$,esc,SFX,RT}=X;
const TC=X.TC||["#22d36b","#3b8bff"];
/* r84: الوضع الفردي. فرق = خانتين (0 أخضر،1 أزرق) مثل قبل بالضبط. فردي = كل لاعب خانة برقم ولون ثابت طول الجلسة */
const PAL={team:["#22d36b","#3b8bff"],ind:["#3b8bff","#22d36b","#ff4d5e","#f5c518"]},INDN=["الأزرق","الأخضر","الأحمر","الأصفر"],IND_MAX=4;
const MODE={md:"team",n:2};
const SD=()=>MODE.md==="ind"?Array.from({length:MODE.n},(_,i)=>i):[0,1];
const ZZ=()=>SD().map(()=>0);
const isSeat=s=>typeof s==="number"&&s>=0;
function applyMode(md,nn){md=md==="ind"?"ind":"team";const n2=md==="ind"?Math.max(2,Math.min(IND_MAX,nn|0||2)):2;const ch=md!==MODE.md||n2!==MODE.n;MODE.md=md;MODE.n=n2;const P=PAL[md];if(TC.length!==P.length||TC.some((c,i)=>c!==P[i])){TC.length=0;P.forEach(c=>TC.push(c))}try{document.body.classList.toggle("md-ind",md==="ind");document.body.dataset.seats=String(n2)}catch(e){}return ch}
const n=x=>String(x);
const sleep=ms=>new Promise(r=>setTimeout(r,ms));
const LS={get(k,d){try{const v=localStorage.getItem(k);return v==null?d:JSON.parse(v)}catch(e){return d}},set(k,v){try{localStorage.setItem(k,JSON.stringify(v))}catch(e){}},del(k){try{localStorage.removeItem(k)}catch(e){}}};
const ALPH="abcdefghijkmnpqrstuvwxyz23456789";
const rid=(k=10)=>{const a=crypto.getRandomValues(new Uint8Array(k));let s="";for(const x of a)s+=ALPH[x%32];return s};
const clip=(x,k)=>String(x==null?"":x).replace(/[\u0000-\u001f​-‏‪-‮⁦-⁩]/g,"").trim().slice(0,k||40);
const normName=s=>clip(s,16).replace(/\s+/g," ").replace(/[أإآ]/g,"ا").replace(/ة/g,"ه").replace(/ى/g,"ي").toLowerCase();
const teamName=i=>MODE.md==="ind"?seatName(i):clip((X.S.teams||[])[i]||(i?"الفريق الأزرق":"الفريق الأخضر"),30);
function seatName(i){try{if(H.sv){const p=Object.values(H.sv.players).find(p=>p.side===i);if(p)return clip(p.name,30)}else if(C.view&&C.view.room&&C.view.room.teams&&C.view.room.teams[i])return clip(C.view.room.teams[i],30)}catch(e){}return "اللاعب "+(INDN[i]||String(i+1))}
const sideName=s=>s==="s"?"المتفرجين":teamName(s);
const deep=o=>JSON.parse(JSON.stringify(o));

/* ------------------------------------------------------------------ crypto */
const b64=u8=>{u8=u8 instanceof Uint8Array?u8:new Uint8Array(u8);let s="";for(let i=0;i<u8.length;i+=0x8000)s+=String.fromCharCode.apply(null,u8.subarray(i,i+0x8000));return btoa(s)};
const ub64=s=>{const b=atob(s),u=new Uint8Array(b.length);for(let i=0;i<b.length;i++)u[i]=b.charCodeAt(i);return u};
const CS=!!(window.crypto&&crypto.subtle&&window.isSecureContext!==false);
const EC={name:"ECDH",namedCurve:"P-256"};
async function kpLoad(lsKey){
 if(!CS)return{kp:null,pub:"plain-"+rid(12)};
 const j=LS.get(lsKey,null);
 if(j&&j.pub&&j.priv&&j.raw){try{return{kp:{publicKey:await crypto.subtle.importKey("jwk",j.pub,EC,true,[]),privateKey:await crypto.subtle.importKey("jwk",j.priv,EC,false,["deriveKey"])},pub:j.raw}}catch(e){}}
 const kp=await crypto.subtle.generateKey(EC,true,["deriveKey"]);
 const raw=b64(await crypto.subtle.exportKey("raw",kp.publicKey));
 LS.set(lsKey,{pub:await crypto.subtle.exportKey("jwk",kp.publicKey),priv:await crypto.subtle.exportKey("jwk",kp.privateKey),raw});
 return{kp,pub:raw}}
async function derive(priv,pubB64){
 if(!CS||!priv||/^plain-/.test(pubB64))return{plain:true};
 const pub=await crypto.subtle.importKey("raw",ub64(pubB64),EC,false,[]);
 return crypto.subtle.deriveKey({name:"ECDH",public:pub},priv,{name:"AES-GCM",length:256},false,["encrypt","decrypt"])}
const TE=new TextEncoder(),TD=new TextDecoder();
async function seal(key,obj){
 if(!key||key.plain)return{p:obj};
 const iv=crypto.getRandomValues(new Uint8Array(12));
 const ct=await crypto.subtle.encrypt({name:"AES-GCM",iv},key,TE.encode(JSON.stringify(obj)));
 return{iv:b64(iv),ct:b64(ct)}}
async function unseal(key,box){
 if(!box)throw new Error("box");
 if(box.p!==undefined){if(key&&!key.plain)throw new Error("plain refused");return box.p}
 const pt=await crypto.subtle.decrypt({name:"AES-GCM",iv:ub64(box.iv)},key,ub64(box.ct));
 return JSON.parse(TD.decode(pt))}

/* ------------------------------------------------------------- registry */
const NET=window.NET={games:{},CS,teamName,sideName,clip,esc,n,sleep,TC,deep,rid,MODE,SD,ZZ,isSeat,PAL,INDN,IND_MAX,applyMode};
/* عدد الخانات عند الهوست: أثناء المسابقة ثابت، وبرّاها = أعلى خانة مشغولة */
function hostSeatN(){const sv=H.sv;if(!sv||sv.mode!=="ind")return 2;if(sv.gn)return sv.gn;try{const PK=X.PK;if(PK&&PK.idx>=0&&!PK.over&&PK.n)return PK.n}catch(e){}let m=1;for(const k in sv.players){const p=sv.players[k];if(isSeat(p.side))m=Math.max(m,p.side)}return Math.min(IND_MAX,m+1)}
function hostMode(){const sv=H.sv;if(!sv)return false;return applyMode(sv.mode||"team",hostSeatN())}
NET.seatN=()=>(hostMode(),MODE.n);
/* تبديل الوضع (بين الألعاب فقط): فردي = أول 4 لاعبين بالترتيب ياخذون الخانات، الباقي متفرجين. فرق = الخانة الزوجية للأخضر والفردية للأزرق */
NET.setMode=md=>{const sv=H.sv;md=md==="ind"?"ind":"team";if(!sv)return"";if((sv.mode||"team")===md)return"";if(sv.game||H.pend)return"ما تقدر تغيّر نوع اللعب وفيه لعبة شغالة";if(apOn())return"نوع اللعب مقفول بعد بداية المسابقة — يتغير بعد التتويج";
 const ps=Object.values(sv.players).sort((a,b)=>a.ord-b.ord);
 if(md==="ind"){let k=0;ps.forEach(p=>{if(isSeat(p.side)&&!p.manual&&k<IND_MAX)p.side=k++;else if(isSeat(p.side))p.side="s"})}
 else ps.forEach(p=>{if(isSeat(p.side))p.side=p.side%2});
 sv.mode=md;LS.set("tfh-mode",md);sv.gn=0;sv.score=[0,0];hostMode();log(md==="ind"?"الهوست حوّل اللعب إلى الوضع الفردي":"الهوست حوّل اللعب إلى نظام الفرق","sys");mark(true);try{X.drawRos&&X.drawRos()}catch(e){}return""};
NET.getMode=()=>H.sv?(H.sv.mode||"team"):MODE.md;
/* أول خانة فاضية (الوضع الفردي) */
function freeSeat(){const sv=H.sv,used=new Set(Object.values(sv.players).map(p=>p.side));for(let i=0;i<IND_MAX;i++)if(!used.has(i))return i;return "s"}
NET.freeSeat=()=>H.sv?freeSeat():"s";
NET.reg=m=>{NET.games[m.id]=m};
/* scope each game's existing skin (#tsPlay …) to a class so it can be reused on every device */
const SKIN={"#tsPlay":".gx-taste","#syPlay":".gx-sync","#btPlay":".gx-bet","#pnPlay":".gx-pen","#thPlay":".gx-thief","#cpPlay":".gx-clip","#mrPlay":".gx-memo","#gbPlay":".gx-glass"};
function cloneSkins(){
 const out=[];const rx=new RegExp(Object.keys(SKIN).map(k=>k.replace("#","#")+"(?![\\w-])").join("|"),"g");
 for(const sh of document.styleSheets){let rules;try{rules=sh.cssRules}catch(e){continue}if(!rules)continue;
  const walk=(list,wrap)=>{for(const r of list){
   if(r.cssRules&&r.media){walk(r.cssRules,b=>`@media ${r.media.mediaText}{${b}}`);continue}
   if(!r.selectorText||!rx.test(r.selectorText)){rx.lastIndex=0;continue}rx.lastIndex=0;
   const sel=r.selectorText.replace(rx,m=>SKIN[m]);const body=`${sel}{${r.style.cssText}}`;out.push(wrap?wrap(body):body)}};
  walk(rules,null)}
 const st=document.createElement("style");st.id="nxSkins";st.textContent=out.join("\n");document.head.appendChild(st)}
try{cloneSkins()}catch(e){console.warn("skins",e)}

/* ============================================================ HOST (server) */
const H={sv:null,code:"",hk:null,keys:new Map(),last:new Map(),g:null,dirty:false,full:false,toasts:{},disp:LS.get("tfh-disp",false),pt:0,ui:{tab:"ctl"}};
const now=()=>Date.now();
const ONLINE_MS=25000;/* r118: مهلة أطول قبل «غير متصل» (الجوال يوقف الصفحة لما تطلع منها لحظة) */
function svNew(code){return{v:3,code,hs:rid(8),s:0,players:{},ord:0,cids:{},banned:{},score:[0,0],log:[],keys:{},hist:[],game:null,paused:false}}
function svSave(){if(!H.sv)return;H.sv.at=now();try{localStorage.setItem("tfh-sv-"+H.code,JSON.stringify(H.sv))}catch(e){}}
function pOnline(pid){const sv=H.sv;if(!sv)return false;for(const c in sv.cids){const x=sv.cids[c];if(x.pid===pid&&now()-(x.seen||0)<ONLINE_MS)return true}return false}
function playersOf(side){const sv=H.sv;return Object.values(sv.players).filter(p=>p.side===side).sort((a,b)=>a.ord-b.ord).map(p=>({pid:p.pid,name:p.name,on:pOnline(p.pid),manual:!!p.manual,av:p.av||""}))}
function log(txt,kind){const sv=H.sv;if(!sv)return;sv.log.push({t:now(),x:clip(txt,140),k:kind||""});if(sv.log.length>160)sv.log.splice(0,sv.log.length-160)}
function mark(full){H.dirty=true;if(full)H.full=true;if(!H.pt)H.pt=setTimeout(()=>{H.pt=0;flushHost()},40)}
/* ============ صور اللاعبين (رفع من الجهاز بدون أي خدمة خارجية) ============
   اللاعب يقسم الصورة لقطع صغيرة ويرسلها للهوست، والهوست يتأكد من نوعها وحجمها،
   وبعدين يوزعها على الأجهزة وقت ما تنعرض (مو قبل، عشان ما تنكشف بدري). */
const BL={m:new Map(),parts:new Map(),sent:new Map(),url:new Map()};
const BL_MAGIC={"image/gif":[0x47,0x49,0x46,0x38],"image/png":[0x89,0x50,0x4e,0x47],"image/jpeg":[0xff,0xd8,0xff],"image/webp":[0x52,0x49,0x46,0x46]};
const BL_MAXN=340,BL_CH=1900,BL_PIECE=2800;
function blobOk(t,b64){try{const s=atob(b64.slice(0,24));const by=[...s].map(c=>c.charCodeAt(0));const mg=BL_MAGIC[t];if(!mg||!mg.every((x,i)=>by[i]===x))return false;if(t==="image/webp"&&s.slice(8,12)!=="WEBP")return false;return true}catch(e){return false}}
function blobIn(cid,pid,d){if(!d||typeof d!=="object")return;const h=String(d.h||""),n=d.n|0,i=d.i|0,ty=String(d.t||""),x=String(d.d||"");
 const ack=(o)=>{try{H.g&&H.g.emit("nq",Object.assign({c:cid,h},o)).catch(()=>{})}catch(e){}};
 if(!/^[a-f0-9]{16,40}$/.test(h))return;if(BL.m.has(h)){ack({ok:1});return}
 if(!(n>=1&&n<=BL_MAXN&&i>=0&&i<n)||!BL_MAGIC[ty]||x.length>BL_CH||!/^[A-Za-z0-9+/=]*$/.test(x))return;
 let P=BL.parts.get(h);if(!P){if(BL.parts.size>30){const old=[...BL.parts.entries()].sort((a,b)=>a[1].at-b[1].at)[0];BL.parts.delete(old[0])}P={a:new Array(n),c:0,n,t:ty,pid,at:now()};BL.parts.set(h,P)}
 if(P.n!==n||P.pid!==pid||P.t!==ty)return;P.at=now();if(P.a[i]==null){P.a[i]=x;P.c++}
 if(P.c===n){BL.parts.delete(h);const b64=P.a.join("");if(!blobOk(ty,b64)){ack({bad:1});return}
  /* كل لاعب له حد معقول من الصور */const mine=[...BL.m.entries()].filter(([k,v])=>v.pid===pid);if(mine.length>=6)BL.m.delete(mine[0][0]);
  BL.m.set(h,{t:ty,b64,pid,at:now()});ack({ok:1});return}
 if(P.c%6===0||i===n-1){const miss=[];for(let k=0;k<n&&miss.length<60;k++)if(P.a[k]==null)miss.push(k);ack({got:P.c,n,miss})}}
function blobOut(h){const B=BL.m.get(h);if(!B||!H.g)return;const t0=BL.sent.get(h)||0;if(now()-t0<3500)return;BL.sent.set(h,now());
 const s=B.b64,N2=Math.ceil(s.length/BL_PIECE);(async()=>{for(let k=0;k<N2;k++){H.g.emit("nb",{h,t:B.t,k,n:N2,d:s.slice(k*BL_PIECE,(k+1)*BL_PIECE)}).catch(()=>{});if(k%8===7)await sleep(260)}})()}
function hostBlobURL(h){if(BL.url.has(h))return BL.url.get(h);const B=BL.m.get(h);if(!B)return"";try{const bin=atob(B.b64),u8=new Uint8Array(bin.length);for(let i=0;i<bin.length;i++)u8[i]=bin.charCodeAt(i);const u=URL.createObjectURL(new Blob([u8],{type:B.t}));BL.url.set(h,u);return u}catch(e){return""}}
function blobClear(){BL.m.clear();BL.parts.clear();BL.sent.clear();BL.url.forEach(u=>{try{URL.revokeObjectURL(u)}catch(e){}});BL.url.clear()}
NET.blobHas=h=>BL.m.has(String(h));
NET.blobPublish=list=>{const g=H.sv&&H.sv.game;(list||[]).forEach(h=>{if(BL.m.has(h)){if(g){g._blobPub=g._blobPub||[];if(!g._blobPub.includes(h))g._blobPub.push(h)}BL.sent.delete(h);blobOut(h)}})};
/* ctx handed to game modules (server side) */
/* r103: ساعة اللعبة: توقف مع الإيقاف المؤقت، والهوست يقدر يزيد وقت لأي لعبة (كل المؤقتات تتمدد مع بعض) */
const gnow=()=>{const sv=H.sv;if(!sv)return now();const t=now();return t-(sv.pz||0)-(sv.paused&&sv.pzAt?t-sv.pzAt:0)};
const ctx={
 now:gnow,
 team:t=>{const L=H.sv&&H.sv.lu,ps=playersOf(t);return L&&L[t]?ps.filter(p=>L[t].includes(p.pid)):ps},
 pname:pid=>{const p=H.sv&&H.sv.players[pid];return p?p.name:"—"},
 pside:pid=>{const p=H.sv&&H.sv.players[pid];return p?p.side:null},
 online:pid=>pOnline(pid),
 /* idempotent scoring: the same key is never counted twice */
 add(t,pts,why,key){const sv=H.sv;if(key){if(sv.keys[key])return false;sv.keys[key]=1}pts=Math.round(+pts||0);sv.score[t]+=pts;log(`${pts>=0?"+":"−"}${n(Math.abs(pts))} ${teamName(t)}${why?" · "+why:""}`,"pts");return true},
 log,
 toast(pid,txt){H.toasts[pid]={id:rid(4),x:clip(txt,120)}},
 save:()=>mark()};
NET.ctx=ctx;
function curMod(){const g=H.sv&&H.sv.game;return g?NET.games[g.id]:null}
function benched(p){const L=H.sv&&H.sv.lu;return !!(H.sv&&H.sv.game&&L&&isSeat(p.side)&&L[p.side]&&!L[p.side].includes(p.pid))}
function whoOf(pid){const p=H.sv.players[pid];if(benched(p))return{role:"spec",pid,side:p.side,name:p.name,bench:true};return{role:p.side==="s"?"spec":"player",pid,side:p.side,name:p.name}}
/* اللاعبين الحقيقيين: بالفريق، متصلين الحين، ومو محجوزين بالاسم بس */
function realOf(side){return Object.values(H.sv.players).filter(p=>p.side===side&&!p.manual&&pOnline(p.pid)).sort((a,b)=>a.ord-b.ord)}
const DRAW_MS=11000;
/* يحدد مين يلعب: مباشرة، أو قرعة، أو اللعبة مقفلة (من جدول js/compat.js) */
function prepLineup(id){const sv=H.sv,G=window.TFH_GPC;
 if(sv.mode==="ind"){hostMode();const S=SD(),lu={};let on=0;S.forEach(t=>{lu[t]=realOf(t).slice(0,1).map(p=>p.pid);if(lu[t].length)on++});
  const r=G&&G.evalInd?G.evalInd(id,on):{st:on>=2?"ok":"lock",why:"تحتاج لاعبين اثنين على الأقل"};if(r.st==="lock")return r;return{st:"ok",lu,label:"",n:1}}
 const A0=realOf(0),B0=realOf(1);
 const f=H.forceLu;if(f&&f.id===id&&[0,1].every(t=>f.lu[t].length&&f.lu[t].every(pid=>sv.players[pid]&&sv.players[pid].side===t&&pOnline(pid)))){return{st:f.st||"ok",lu:f.lu,label:f.label||"",keep:1}}
 const r=G?G.evaluate(id,A0.length,B0.length):{st:A0.length&&B0.length?"ok":"lock",why:"تحتاج لاعب واحد على الأقل بكل فريق"};
 if(r.st==="lock")return r;
 const all={0:A0.map(p=>p.pid),1:B0.map(p=>p.pid)};
 if(r.st==="ok")return{...r,lu:all};
 const c=(G.T[id]||{});const lu={};const last=sv.plu||[];
 [0,1].forEach(t=>{const L=t?B0:A0;const k=c.eq===false?Math.min(L.length,r.n):r.n;lu[t]=(k>=L.length?L:G.pickFair(L,k,sv.part,last)).map(p=>p.pid)});
 return{...r,lu,all}}
function drawBanner(id,pre){const sv=H.sv,m=NET.games[id]||{};const t0=now();
 return{k:"draw",gid:id,t:clip(m.title||"",40),lb:pre.label||"",t0,until:t0+DRAW_MS,
  cols:[0,1].map(t=>({t,ps:realOf(t).map(p=>({nm:clip(p.name,16),av:p.av||"",in:pre.lu[t].includes(p.pid)?1:0}))}))}}
NET.prepLineup=prepLineup;NET.realCount=s=>H.sv?realOf(s).length:0;
function roomPub(){const sv=H.sv;hostMode();return{code:sv.code,md:MODE.md,n:MODE.n,teams:SD().map(teamName),
 ros:Object.values(sv.players).sort((a,b)=>a.ord-b.ord).map(p=>({pid:p.pid,nm:p.name,sd:p.side,on:pOnline(p.pid),mn:!!p.manual,av:p.av||"",rd:!!p.rdy&&!sv.game})),
 sc:sv.score.slice(),paused:!!sv.paused,pz:sv.pz||0,pzAt:sv.paused?(sv.pzAt||0):0,bn:H.bn||null,gid:sv.game?sv.game.id:"",gk:sv.game?sv.game._k:"",gd:sv.game?!!sv.game._gd:false,gt:sv.game?(NET.games[sv.game.id]||{}).title||"":"",dr:sv.game||!X.drPub?null:(()=>{try{return X.drPub()}catch(e){return null}})()}}
function gameView(who){const m=curMod(),g=H.sv.game;if(!m||!g)return null;try{return m.view(g,who,ctx)}catch(e){console.error(e);return{err:1}}}
function viewForCid(cid){const sv=H.sv,c=sv.cids[cid];if(!c)return null;const p=sv.players[c.pid];if(!p)return{kicked:1};
 const v={me:{pid:p.pid,nm:p.name,sd:p.side},room:roomPub(),ack:c.seq||0};
 if(p.side==="s"){v.gv={n:gameView({role:"spec",side:"n"})};SD().forEach(t=>{v.gv[t]=gameView({role:"spec",side:t})})}
 else{const w=whoOf(p.pid);if(w.bench){v.me.bn=1;v.g=gameView({role:"spec",side:p.side})}else v.g=gameView(w)}
 const t=H.toasts[p.pid];if(t)v.toast=t;return v}
async function keyOf(cid){if(H.keys.has(cid))return H.keys.get(cid);const c=H.sv.cids[cid];if(!c)throw new Error("nokey");const k=derive(H.hk.kp&&H.hk.kp.privateKey,c.pub);H.keys.set(cid,k);return k}
let flushing=false;
async function flushHost(){
 if(!H.sv)return;if(flushing){H.pt=H.pt||setTimeout(()=>{H.pt=0;flushHost()},60);return}flushing=true;
 try{const full=H.full;H.full=false;H.dirty=false;svSave();
  const sv=H.sv,batch={};let cnt=0;
  for(const cid in sv.cids){const c=sv.cids[cid];if(now()-(c.seen||0)>ONLINE_MS*4&&!full)continue;
   const v=viewForCid(cid);if(!v)continue;const j=JSON.stringify(v);if(!full&&H.last.get(cid)===j)continue;H.last.set(cid,j);
   v.now=now();try{batch[cid]=await seal(await keyOf(cid),v);cnt++}catch(e){}}
  for(const cid in sv.banned){if(sv.banned[cid]>now()-60000&&sv.cids[cid]===undefined&&H.keys.has(cid)){try{batch[cid]=await seal(await H.keys.get(cid),{kicked:1,now:now()});cnt++}catch(e){}}}
  H.toasts={};
  if(cnt&&H.g){sv.s++;await sendViews(batch)}
  hostRender()}
 finally{flushing=false}}
/* claude.ai's room carries at most 4 KiB per message: every device's sealed view goes on its own, cut into pieces
   well under that, and the device puts them back together (pieces of an older send are dropped there) */
const PIECE=3200;
function pieces(s){const out=[];let cur="",b=0;for(const ch of s){const cb=ch.charCodeAt(0)<128?1:ch.codePointAt(0)<2048?2:ch.codePointAt(0)<65536?3:4;if(b+cb>PIECE){out.push(cur);cur="";b=0}cur+=ch;b+=cb}if(cur||!out.length)out.push(cur);return out}
H.sentP=new Map();
async function emitPieces(cid,p){const g=H.g;if(!g)return;for(let k=0;k<p.ps.length;k++){g.emit("nv",{hs:p.hs,s:p.s,c:cid,k,n:p.ps.length,d:p.ps[k]}).catch(()=>{});
 /* stay inside the room's budget (about 40 messages a second, shared with everything else) */
 if(++H.sentN%12===0)await sleep(320)}}
H.sentN=0;
async function sendViews(batch){const sv=H.sv,s=sv.s,hs=sv.hs;
 for(const cid in batch){const p={hs,s,ps:pieces(JSON.stringify(batch[cid]))};H.sentP.set(cid,p);const c=sv.cids[cid];if(c){c.vs=s;c.vt=now()}await emitPieces(cid,p)}}
async function onHello(d){
 const sv=H.sv;if(!sv||!d||d.code!==sv.code)return;
 const cid=String(d.cid||"");if(!/^[a-z0-9]{8,24}$/.test(cid))return;const pub=String(d.pub||"").slice(0,200);if(!pub)return;
 if(sv.banned[cid]){H.keys.has(cid)||H.keys.set(cid,derive(H.hk.kp&&H.hk.kp.privateKey,pub));mark(true);return}
 let c=sv.cids[cid];
 if(c&&c.pub!==pub)return; /* a different key for a known device: refuse (no hijacking) */
 if(c&&!sv.players[c.pid]){delete sv.cids[cid];c=null}
 if(!c){const nm=clip(String(d.nm||"").replace(/\s+/g," "),16).trim();if(nm.length<2||!/\p{L}/u.test(nm))return;d={...d,nm};let side=d.sd===0||d.sd===1?d.sd:"s";
  let p=Object.values(sv.players).find(p=>normName(p.name)===normName(nm));
  /* نفس الاسم والجهاز القديم ساكت من 6 ثواني (تحديث الصفحة أو مسح بيانات المتصفح): نفس اللاعب، ما ننشئ واحد جديد */
  if(p&&pOnline(p.pid)){let last=0;for(const k in sv.cids){const x=sv.cids[k];if(x.pid===p.pid)last=Math.max(last,x.seen||0)}if(now()-last>6000){for(const k in sv.cids)if(sv.cids[k].pid===p.pid)delete sv.cids[k]}}
  if(p&&pOnline(p.pid)){/* name in use right now by another device */let k=2,nm2;do{nm2=clip(nm,13)+" "+n(k++)}while(Object.values(sv.players).some(q=>normName(q.name)===normName(nm2)));p=null;d={...d,nm:nm2}}
  if(!p){if(sv.mode==="ind"&&side!=="s")side=freeSeat();p={pid:rid(8),name:clip(d.nm,16),side,ord:++sv.ord};sv.players[p.pid]=p;log(`${p.name} دخل ${side==="s"?"كمتفرج":"مع "+teamName(side)}`,"in")}
  else{const was=p.manual;p.manual=false;log(was?`${p.name} دخل مكانه المحجوز في ${sideName(p.side)}`:`${p.name} رجع للغرفة`,"in")}
  c=sv.cids[cid]={pid:p.pid,pub,seq:0,seen:0};SFX.add&&SFX.add()}
 /* a player switched team from the lobby (only between games) */
 if(d.swt&&d.swt!==c.swt&&(d.sd===0||d.sd===1)&&sv.mode==="ind"){c.swt=d.swt;const p=sv.players[c.pid];if(p&&p.side==="s"&&!sv.game){const f=freeSeat();if(f!=="s"){p.side=f;p.rdy=false;log(`${p.name} دخل يلعب`,"in");mark(true)}}}
 else if(d.swt&&d.swt!==c.swt&&(d.sd===0||d.sd===1)){c.swt=d.swt;const p=sv.players[c.pid];if(p&&p.side!==d.sd&&!sv.game){p.side=d.sd;p.rdy=false;log(`${p.name} انتقل إلى ${teamName(d.sd)}`,"in");mark(true)}}
 /* the lobby: the player's character and «أنا جاهز» */
 {const p=sv.players[c.pid];if(p){const av=typeof d.av==="string"?d.av.replace(/[^a-z]/g,"").slice(0,16):"",rd=!!d.rd;let ch=false;if(av!==(p.av||"")){p.av=av;ch=true}if(rd!==!!p.rdy){p.rdy=rd;ch=true}if(ch)mark(true)}}
 const wasOff=!pOnline(c.pid);c.seen=now();
 /* the device says which view it last put together: if it missed the latest (a piece was dropped), send it again */
 const behind=c.vs&&(d.vh!==sv.hs||!(+d.vs>=c.vs))&&now()-(c.vt||0)>3000;
 /* same pieces again (the device keeps the ones it has), a fresh view only if those are gone */
 if(behind&&!wasOff){const p=H.sentP.get(cid);if(p&&p.s===c.vs&&p.hs===sv.hs){c.vt=now();emitPieces(cid,p);return}}
 if(wasOff||behind)H.last.delete(cid);mark(wasOff||behind);
 /* r81: اللاعب الجديد يطلع عند الهوست فورًا، ومفتاح الهوست يوصله على طول بدل ما ينتظر الإعلان الدوري (3 ثواني) */
 if(wasOff){H.annSoon&&H.annSoon();rosSoon()}}
let rosQ=0;function rosSoon(){if(rosQ)return;rosQ=requestAnimationFrame(()=>{rosQ=0;try{X.drawRos&&X.drawRos()}catch(e){}})}
async function onAct(d){
 const sv=H.sv;if(!sv||!d)return;const cid=String(d.cid||"");const c=sv.cids[cid];if(!c)return;
 let m;try{m=await unseal(await keyOf(cid),d.b)}catch(e){return}
 /* قطع الصور ما تمشي على ترتيب الرسائل (توصل بأي ترتيب وتتجمع عند الهوست) */
 if(m&&m.a==="blob"){c.seen=now();blobIn(cid,c.pid,m.d);return}
 if(!m||typeof m.s!=="number"||m.s<=(c.seq||0))return;c.seq=m.s;c.seen=now();
 const p=sv.players[c.pid];if(!p){mark();return}
 const a=String(m.a||"");
 if(a==="ping"){mark();return}
 if(a==="blobneed"){const h=String(m.d&&m.d.h||"");const g=sv.game;if(g&&g._blobPub&&g._blobPub.includes(h))blobOut(h);mark();return}
 /* اللاعب ضغط «فهمت» على شرح اللعبة */
 if(a==="got"){const b=H.bn;if(b&&b.k==="guide"){b.rd=b.rd||[];if(!b.rd.includes(p.pid))b.rd.push(p.pid);try{guideStep()}catch(e){}}else{const g=sv.game;if(g){g._got=g._got||{};g._got[p.pid]=1}}mark();return}
 /* game selection on the players' devices (the strip): handled and validated by the page */
 if(a==="dpick"){let r;try{r=X.drPick?X.drPick({pid:p.pid,side:p.side,name:p.name},m.d||{}):"غير متاح"}catch(e){console.error(e);r="صار خطأ"}if(typeof r==="string")ctx.toast(p.pid,r);mark();return}
 const mod=curMod();if(!mod||!sv.game){mark();return}
 if(benched(p)){ctx.toast(p.pid,"🎲 القرعة ما اختارتك بهاللعبة، تابع فريقك وشجّعهم");mark();return}
 if(sv.paused){ctx.toast(p.pid,"اللعبة متوقفة مؤقتًا من الهوست");mark();return}
 let r;try{r=mod.act(sv.game,whoOf(p.pid),a,m.d,ctx)}catch(e){console.error(e);r="صار خطأ"}
 if(typeof r==="string")ctx.toast(p.pid,r);
 mark()}
function onPresence(peers){
 for(const p of peers){if(p.isMe)continue;const q=(p.presence||{}).nx;if(!q||typeof q!=="object")continue;
  if(q.h)onHello(q.h);if(Array.isArray(q.a))q.a.slice(0,4).forEach(b=>b&&b.cid&&onAct(b))}}
async function hostInit(code,g){
 if(H.code!==code||!H.sv){H.code=code;H.keys.clear();H.last.clear();
  let sv=LS.get("tfh-sv-"+code,null);
  /* جلسة قديمة (أكثر من 6 ساعات بدون نشاط) = غرفة جديدة: ما تطلع أسماء من مسابقات سابقة */
  if(!sv||sv.v!==3||sv.code!==code||(sv.at&&now()-sv.at>6*3600*1000))sv=svNew(code);
  sv.part=sv.part||{};sv.lu=sv.game?sv.lu||null:null;if(!sv.mode)sv.mode=LS.get("tfh-mode","team")==="ind"?"ind":"team";H.sv=sv;
  H.hk=await kpLoad("tfh-hk-"+code)}
 if(H.g===g)return;H.g=g;
 g.on("nh",m=>onHello(m.data));g.on("na",m=>onAct(m.data));g.onPeers(c=>onPresence(c.peers||[]));
 const announce=()=>{if(H.g===g)g.emit("nk",{code,pub:H.hk.pub,hs:H.sv.hs}).catch(()=>{})};announce();
 let annT=0;H.annSoon=()=>{const t=Date.now();if(t-annT<250)return;annT=t;announce()};
 g.on("nkq",()=>H.annSoon());g.onPeers(c=>{if(c&&c.joined&&c.joined.some(p=>!p.isMe))H.annSoon()});
 clearInterval(H.ai);H.ai=setInterval(()=>{announce();tickHost()},3000);
 clearInterval(H.ti);H.ti=setInterval(()=>{tickGame();try{pendTick()}catch(e){console.error(e)}try{apTick()}catch(e){console.error(e)}},500);
 mark(true);NET.hostReady=true;hostRender();X.drawRos&&X.drawRos()}
let lastOn="";
function tickHost(){if(!H.sv)return;pruneRoom();const on=Object.keys(H.sv.players).filter(pOnline).sort().join(",");if(on!==lastOn){lastOn=on;mark();X.drawRos&&X.drawRos()}
 if(now()%15000<3000)mark(true)}
/* تنظيف الغرفة: اللي غاب أكثر من 5 دقايق (بين الألعاب) أو 15 دقيقة (وقت لعبة وما هو مشارك) ينشال، عشان ما تطلع أسماء وهمية */
function pruneRoom(){const sv=H.sv;if(!sv)return;const t=now();let ch=false;
 for(const pid in sv.players){const p=sv.players[pid];if(pOnline(pid)){p.ls=t;continue}if(p.manual){if(!p.ls)p.ls=t;continue}if(!p.ls)p.ls=t;
  const inLu=sv.game&&sv.lu&&isSeat(p.side)&&sv.lu[p.side]&&sv.lu[p.side].includes(pid);
  const away=t-p.ls,lim=sv.game?(inLu?Infinity:15*60000):5*60000;
  if(inLu&&away>30000&&!p.warn){p.warn=1;log(`⚠️ ${p.name} منقطع من 30 ثانية (اللعبة تكمل، ولو ما رجع تقدر تنهيها أو تعيد الجولة)`,"sys");ch=true}
  if(!inLu&&p.warn)p.warn=0;
  if(away>lim){for(const c in sv.cids)if(sv.cids[c].pid===pid)delete sv.cids[c];delete sv.players[pid];log(`${p.name} انشال من الغرفة (غاب ${n(Math.round(away/60000))} دقيقة)`,"sys");ch=true}}
 for(const c in sv.cids){if(!sv.players[sv.cids[c].pid]){delete sv.cids[c];ch=true}}
 if(ch){mark(true);X.drawRos&&X.drawRos()}}
/* الهوست ضغط «ابدأ» واللعبة تحتاج قرعة: تظهر القرعة للكل وبعدها تبدأ اللعبة */
function pendTick(){const p=H.pend;if(!p||now()<p.at)return;H.pend=null;H.forceLu={id:p.id,lu:p.lu,st:"draw",label:p.label};const r=A.startGame(p.id,p.opt);H.forceLu=null;
 if(H.bn&&H.bn.k==="draw")NET.setBanner(null);if(typeof r==="string"){flash(r);log("ما بدأت اللعبة: "+r,"sys")}else if(H.sv.game&&apOn()){H.sv.game._gd=1;H.sv.game._ap1=1}}
/* ===== autopilot: once the host starts a session, games run by themselves; the host only organises ===== */
const AP={intro:null,key:"",t:0,overAt:0,fail:0};
const AP_SKIP=new Set(["hold","redo","oral","run","stop","swap","skip","skipq","force","forcewalk","forcesteal","forceacc","pass","revall","replay","endvid","auto","mode","dur","end","back","plus","unoral"]);
const WD_MS=75000,WD_OK=new Set(["pass","skip","skipq","force","forceacc","forcesteal","forcewalk","endvid","close","give"]);
const AP_DWELL={again:8000,qauto:25000,next:8000,nextq:8000,nextr:8000,nextc:8000,fin:8000,ok:6000,reveal:2500,play:3500,start:3500,go:3500,memo:3500,draw:3500,walk:2500,hold:5000,endmemo:999999};
const stripTags=h=>String(h||"").replace(/<br\s*\/?>/g," ").replace(/<[^>]+>/g,"").replace(/&nbsp;/g," ").replace(/\s+/g," ").trim();
function apOn(){try{const PK=X.PK;return !!(PK&&PK.idx>=0&&!PK.done)}catch(e){return false}}
NET.setBanner=b=>{/* شاشات النتيجة والبداية والتتويج توقف أي مقدمة لعبة شغالة عشان ما تغطيها */if(b&&(b.k==="res"||b.k==="final"||b.k==="start"||b.k==="rnd"))AP.intro=null;H.bn=b?Object.assign({id8:rid(4)},b):null;mark(true)};
const INTRO_MS=10000,GUIDE_MAX=90000,CD_MS=3000;
NET.intro=(id,title,how,isNet,meta)=>{meta=meta||{};const t0=now();NET.setBanner({k:"intro",gid:id,t:clip(title,40),q:clip(meta.q||"",160),pi:clip(meta.pi||"",90),t0,until:t0+INTRO_MS,net:!!isNet,st:meta.st,of:meta.of,mul:meta.mul});AP.intro={id,at:t0+INTRO_MS,ph:"intro",net:!!isNet,t:clip(title,40),st:meta.st,of:meta.of,mul:meta.mul};AP.force=0;AP.fail=0};
/* who must press «فهمت»: players in the two teams who are online on their phones */
function rdPlayers(){const I=AP.intro,L=I&&I.lu;return Object.values(H.sv.players).filter(p=>isSeat(p.side)&&!p.manual&&pOnline(p.pid)&&(!L||L[p.side].includes(p.pid)))}
function guideStep(){const I=AP.intro,b=H.bn;if(!b||b.k!=="guide")return;const ps=rdPlayers(),rd=b.rd||(b.rd=[]);
 const list=ps.map(p=>({n:clip(p.name,16),s:p.side,r:rd.includes(p.pid)?1:0}));const js=JSON.stringify(list);if(b._ps!==js){b._ps=js;b.ps=list;mark()}
 const all=ps.length>0&&ps.every(p=>rd.includes(p.pid));
 if(all||!ps.length||AP.force||now()>=I.at){AP.force=0;const t0=now();I.ph="cd";I.at=t0+CD_MS;NET.setBanner({k:"cd",gid:I.id,t:I.t,st:I.st,of:I.of,mul:I.mul,until:t0+CD_MS})}}
function apTick(){if(!H.sv)return;const sv=H.sv;
 if(AP.intro&&AP.intro.ph==="intro"&&now()>=AP.intro.at&&AP.intro.net&&!AP.intro.drawn){const I=AP.intro;I.drawn=1;if(!apOn()){AP.intro=null;return}
  const pre=prepLineup(I.id);if(pre.st==="draw"){I.lu=pre.lu;I.lab=pre.label;I.ph="draw";I.at=now()+DRAW_MS;{/* r115: نتيجة القرعة ما تطلع للأجهزة إلا لحظة الكشف */const full=Object.assign(drawBanner(I.id,pre),{st:I.st,of:I.of});const hid=Object.assign({},full,{cols:full.cols.map(c=>({t:c.t,ps:c.ps.map(p=>Object.assign({},p,{in:0}))}))});NET.setBanner(hid);setTimeout(()=>{try{if(H.bn&&H.bn.k==="draw"&&H.bn.t0===full.t0)NET.setBanner(full)}catch(e){}},3800)}return}
  if(pre.st==="ok")I.lu=pre.lu}
 if(AP.intro&&AP.intro.ph==="draw"&&now()>=AP.intro.at){AP.intro.ph="intro"}
 if(AP.intro&&AP.intro.ph==="intro"&&now()>=AP.intro.at){const I=AP.intro;if(!apOn()){AP.intro=null;return}I.ph="guide";I.at=now()+GUIDE_MAX;NET.setBanner({k:"guide",gid:I.id,t:I.t,st:I.st,of:I.of,mul:I.mul,rd:[]});guideStep();return}
 if(AP.intro&&AP.intro.ph==="guide"){if(!apOn()){AP.intro=null;NET.setBanner(null);return}guideStep();return}
 if(AP.intro&&AP.intro.ph==="cd"&&now()>=AP.intro.at){const id=AP.intro.id,m=NET.games[id];if(!AP.intro.net||!m||!apOn()){AP.intro=null;NET.setBanner(null);return}
  if(sv.game&&sv.game.id===id){AP.intro=null;NET.setBanner(null);return}
  if(AP.intro.lu)H.forceLu={id,lu:AP.intro.lu,st:"draw",label:AP.intro.lab};
  const r=A.startGame(id,(H.ui.opt&&H.ui.opt.id===id)?H.ui.opt:(m.defaults?{id,...m.defaults(ctx)}:{id}));H.forceLu=null;
  if(typeof r==="string"&&m.strict){AP.intro=null;NET.setBanner({k:"wait",gid:id,t:m.title,msg:r+" · تم تخطّي اللعبة"});setTimeout(()=>{try{if(H.bn&&H.bn.k==="wait"&&H.bn.gid===id)NET.setBanner(null);X.pkSkipId&&X.pkSkipId(id)}catch(e){}},3500)}
   else if(typeof r==="string"){AP.fail++;AP.intro.at=now()+3000;NET.setBanner({k:"wait",gid:id,t:m.title,msg:r});if(AP.fail>15){AP.intro=null;NET.setBanner(null);try{X.pkSkipId&&X.pkSkipId(id)}catch(e){}}}
  else{AP.intro=null;if(!H.pend)NET.setBanner(null);if(sv.game){sv.game._gd=1;sv.game._ap1=1}}
  return}
 if(AP.intro)return;
 const g=sv.game,m=curMod();if(!g||!m||sv.paused||!apOn())return;
 /* r87: «end» بين جولات لعبة فيها أكثر من جولة (مثل زراعة الألغام) مو نهاية اللعبة */const over=g.ph==="over"||g.ph==="final"||(g.ph==="end"&&!(Array.isArray(g.rounds)&&typeof g.r==="number"&&g.r<g.rounds.length-1)&&!(g.res&&g.res.more));
 if(over){if(!AP.overAt)AP.overAt=now();if(now()-AP.overAt>(g.ph==="final"?16000:7000)){AP.overAt=0;A.approve()}return}AP.overAt=0;
 if(g._st&&!g._ap1){const ps=Object.values(sv.players).filter(p=>isSeat(p.side)&&!p.manual&&pOnline(p.pid)&&!benched(p));const all=ps.every(p=>g._got&&g._got[p.pid]);if(!all&&now()-g._st<25000)return}
 /* اللاعبين اللي ما اختارتهم القرعة ما ننتظرهم أبد */
 let hv=null;try{hv=m.view(g,{role:"host"},ctx)}catch(e){return}
 /* حارس التعليق: اللعبة ما تحركت 75 ثانية (لاعب غايب أو ما جاوب) = نضغط زر التخطي المتاح عشان المسابقة ما توقف */
 /* لعبة بوقت مفتوح (مثل ميمها ∞): ما نتدخل، الهوست هو اللي ينهي */
 if(hv&&hv.hold){AP.sigT=now();AP.key="";return}
 {let sig="";try{sig=JSON.stringify(g)}catch(e){}
  if(AP.wdG!==g._k){AP.wdG=g._k;AP.wdN=0;AP.wdSig=""}
  if(AP.sig!==sig){if(sig!==AP.wdSig)AP.wdN=0;AP.sig=sig;AP.sigT=now()}
  else if(now()-AP.sigT>WD_MS){AP.sigT=now();
   /* تخطّينا 4 مرات وما أحد تفاعل: اللعبة تنعتمد بنتيجتها الحالية والمسابقة تكمل */
   if(AP.wdN>=4){log("⏱️ ما فيه تفاعل من اللاعبين: انعتمدت اللعبة بنتيجتها الحالية","sys");AP.wdN=0;A.approve();return}
   const w=((hv&&hv.ctl)||[]).find(x=>x&&!x.off&&WD_OK.has(x.c));
   if(w){const r=A.ctl(w.c,w.d);AP.wdN++;try{AP.wdSig=JSON.stringify(H.sv.game)}catch(e){}log(`⏱️ ما صار شي من ${n(WD_MS/1000)} ثانية: «${stripTags(w.t)}» تلقائيًا${typeof r==="string"&&r?" ("+r+")":""}`,"sys")}
   else{AP.wdN++}}}
 const b=((hv&&hv.ctl)||[]).find(x=>x&&!x.ghost&&!x.off&&!x.manual&&!AP_SKIP.has(x.c));if(!b){AP.key="";return}
 const key=g.ph+"|"+b.c+"|"+JSON.stringify(b.d==null?"":b.d)+"|"+(g.rn!=null?g.rn:g.r!=null?g.r:"");
 if(AP.key!==key){AP.key=key;AP.t=now();return}
 if(now()-AP.t>=(AP_DWELL[b.c]||5000)){AP.key="";g._ap1=1;const r=A.ctl(b.c,b.d);if(typeof r==="string"&&r)ctx.log("تلقائي: "+r,"sys")}}
NET.apTick=apTick;
function tickGame(){const m=curMod(),g=H.sv&&H.sv.game;if(!m||!g||!m.tick||H.sv.paused)return;try{if(m.tick(g,ctx))mark()}catch(e){console.error(e)}}

/* ---------------- host commands (admin) ---------------- */
const A={
 pause(v){const sv=H.sv;if(!!v!==!!sv.paused){if(v)sv.pzAt=now();else{sv.pz=(sv.pz||0)+(sv.pzAt?now()-sv.pzAt:0);sv.pzAt=0}}H.sv.paused=!!v;log(v?"الهوست أوقف اللعب مؤقتًا":"الهوست استأنف اللعب","sys");const g=H.sv.game;const m=curMod();if(m&&g&&m.onPause)m.onPause(g,!!v,ctx);mark()},
 pts(t,d,why){ctx.add(t,d,why||"تعديل يدوي من الهوست");mark()},
 setPts(t,v){const sv=H.sv;const old=sv.score[t];v=Math.round(+v);if(!isFinite(v))return;sv.score[t]=v;log(`الهوست عدّل مجموع ${teamName(t)} من ${n(old)} إلى ${n(v)}`,"pts");mark()},
 move(pid,side){const p=H.sv.players[pid];if(!p)return;if(H.sv.mode==="ind"&&isSeat(side)){const occ=Object.values(H.sv.players).find(q=>q.side===side&&q.pid!==pid);if(occ||side>=IND_MAX)side=freeSeat();if(side==="s"){flash("الخانات الأربع مليانة");return}if(H.sv.game&&side>=(H.sv.gn||MODE.n)){flash("اللعبة شغالة: يدخل بعد ما تخلص");return}}p.side=side;log(`${p.name} انتقل إلى ${sideName(side)}`,"sys");mark(true)},
 kick(pid){const sv=H.sv,p=sv.players[pid];if(!p)return;for(const c in sv.cids)if(sv.cids[c].pid===pid){sv.banned[c]=now();delete sv.cids[c]}delete sv.players[pid];log(`الهوست طرد ${p.name}`,"sys");const g=sv.game,m=curMod();if(m&&g&&m.onKick)m.onKick(g,pid,ctx);mark(true)},
 addManual(name,side){const sv=H.sv;const nm=clip(name,16);if(!nm)return"اكتب الاسم";if(Object.values(sv.players).some(p=>normName(p.name)===normName(nm)))return"الاسم موجود";
  const p={pid:rid(8),name:nm,side,ord:++sv.ord,manual:true};sv.players[p.pid]=p;log(`الهوست أضاف ${nm} إلى ${sideName(side)} (ينتظر دخوله بنفس الاسم)`,"sys");mark(true)},
 startGame(id,opt){const m=NET.games[id];if(!m)return"اللعبة غير موجودة";const sv=H.sv;
  if(sv.game&&sv.game.id===id)return"اللعبة شغالة";if(H.pend)return"القرعة شغالة… لحظات";
  const pre=prepLineup(id);if(pre.st==="lock")return pre.why;
  /* تحتاج قرعة وما انعرضت للحين: نعرضها للكل وتبدأ اللعبة بعدها تلقائيًا */
  if(pre.st==="draw"&&!pre.keep){H.pend={id,opt,lu:pre.lu,label:pre.label,at:now()+DRAW_MS};NET.setBanner(drawBanner(id,pre));log(`🎲 قرعة «${m.title}»: ${[0,1].map(t=>pre.lu[t].map(ctx.pname).join("، ")).join(" ضد ")}`,"sys");return{pending:1}}
  sv.lu={};SD().forEach(t=>{sv.lu[t]=(pre.lu[t]||[]).slice()});
  const chk=m.check?m.check(ctx,opt||{}):"";if(chk){sv.lu=null;return chk}
  SD().forEach(t=>(sv.lu[t]||[]).forEach(pid=>{sv.part[pid]=(sv.part[pid]|0)+1}));sv.plu=SD().flatMap(t=>sv.lu[t]||[]);
  if(H.bn&&(H.bn.k==="peek"||H.bn.k==="res"||H.bn.k==="final"))H.bn=null;
  sv.game=m.init(ctx,opt||{});sv.game.id=id;sv.game._k=rid(6);sv.game._st=now();sv.game._got={};if(AP.intro&&AP.intro.ph==="cd"&&AP.intro.id===id){sv.game._gd=1;sv.game._ap1=1}sv.gn=sv.mode==="ind"?MODE.n:0;sv.score=ZZ();sv.keys={};sv.paused=false;sv.pz=0;sv.pzAt=0;log(`بدأت لعبة «${m.title}»`,"sys");mark(true)},
 endGame(){const sv=H.sv;H.pend=null;blobClear();if(H.bn&&H.bn.k==="draw")NET.setBanner(null);if(!sv.game)return;log("الهوست أنهى اللعبة","sys");sv.game=null;sv.lu=null;sv.gn=0;mark(true)},
 ctl(cmd,d){const m=curMod(),g=H.sv.game;if(!m||!g)return;if(H.sv.paused&&cmd!=="force")return"استأنف اللعب أول";let r;try{r=m.ctl(g,cmd,d,ctx)}catch(e){console.error(e);r="صار خطأ"}mark();return r},
 approve(){const sv=H.sv,g=sv.game;if(!g)return;const sc=sv.score.slice(),mx=Math.max(...sc),top=sc.map((v,i)=>v===mx?i:-1).filter(i=>i>=0);const w=top.length===1?top[0]:-1;sv.hist.push({id:g.id,t:(NET.games[g.id]||{}).title,sc,w,at:now()});log(`اعتمد الهوست النتيجة: ${sc.map((v,i)=>teamName(i)+" "+n(v)).join(" · ")}`,"sys");
  sv.game=null;sv.lu=null;sv.gn=0;blobClear();mark(true);try{X.pkDoneId?X.pkDoneId(w,g.id,sv.score.slice()):X.pkDone&&X.pkDone(w)}catch(e){}}};
NET.A=A;

/* ---------------- host UI (arena inside each converted game section) ---------------- */
function arenaOf(id){const sec=document.getElementById(id);if(!sec)return null;let a=sec.querySelector(":scope>.nx-arena");if(!a){a=document.createElement("div");a.className="nx-arena";sec.prepend(a);
  const b=document.createElement("button");b.type="button";b.className="nx-back2";b.textContent="الرجوع للوضع الجماعي ⇦";b.onclick=()=>{LS.set("tfh-legacy-"+id,false);hostRender()};sec.prepend(b)}return a}
/* ألعاب ما لها نسخة «شاشة واحدة»: تنلعب بأجهزة اللاعبين بس، فالوضع القديم فيها يعلّق الهوست على رسالة «أنشئ غرفة» */ const NOLEG=new Set(["ltr","khl","meme","pasha","ball","eng"]); function legacyOn(id){return !NOLEG.has(id)&&LS.get("tfh-legacy-"+id,false)}
function curSec(){const h=location.hash.slice(1);return NET.games[h]&&RT.role==="host"?h:""}
let hrq=0;function hostRender(){if(hrq)return;hrq=requestAnimationFrame(()=>{hrq=0;try{hostRender0()}catch(e){console.error(e)}})}
NET.hostRender=hostRender;
function hostRender0(){
 Object.keys(NET.games).forEach(id=>{const s=document.getElementById(id);if(s){s.classList.toggle("nx-mode",RT.role==="host"&&!legacyOn(id));s.classList.toggle("nx-legacy",RT.role==="host"&&legacyOn(id))}});
 const id=curSec();if(!id||legacyOn(id))return;const A0=arenaOf(id);if(!A0)return;const m=NET.games[id];
 if(!H.sv){A0.innerHTML=`<div class="nx-card"><h2>${esc(m.title)}</h2><p class="muted">نجهّز الغرفة… تأكد إن عندك اتصال بالإنترنت.</p>${NOLEG.has(id)?"":`<button class="btn ghost sm" type="button" data-nx="legacy">العب على شاشة واحدة بدل كذا</button>`}</div>`;bindArena(A0);return}
 const sv=H.sv,g=sv.game;
 if(!g||g.id!==id){renderSetup(A0,id);return}
 /* "watch as": the host can look at the main display, a team's view or any player's own screen (read-only) */
 let as=String(H.ui.as||"host");const asP=as.slice(0,2)==="p:"?sv.players[as.slice(2)]:null;if(as.slice(0,2)==="p:"&&!asP)as=H.ui.as="host";
 const who=as==="host"?(H.disp?{role:"spec",side:"n"}:{role:"host"}):as==="n"?{role:"spec",side:"n"}:/^\d$/.test(as)?{role:"spec",side:+as}:whoOf(asP.pid);
 const hv=gameView({role:"host"})||{};const gv=who.role==="host"?hv:(gameView(who)||{});
 const ab=(k,t,c)=>`<button type="button" class="nx-asb${as===k?" on":""}" data-nx="as" data-k="${esc(k)}" style="--bc:${c}" aria-pressed="${as===k}">${t}</button>`;
 const asPl=side=>playersOf(side).filter(p=>!p.manual).map(p=>ab("p:"+p.pid,`${p.on?"":'<i class="off" title="غير متصل"></i>'}${esc(p.name)}`,TC[side])).join("");
 const asBar=`<div class="nx-as"><b>تشاهد كـ:</b>${ab("host","🎛 الهوست (التحكم)","#ffd23f")}${ab("n","📺 شاشة العرض","#b9b3ff")}${SD().map(t=>ab(String(t),"منظور "+esc(teamName(t)),TC[t])).join("")}<span class="sep"></span>${SD().map(asPl).join("")}${asPl("s")}</div>${as==="host"?"":`<div class="nx-asn">👁 ${as==="n"?"تشاهد شاشة العرض الرئيسية":as==="0"||as==="1"?"تشاهد منظور "+esc(teamName(+as)):`تشاهد شاشة ${esc(asP.name)} (${esc(sideName(asP.side))}) كما تظهر له بالضبط`} · للمشاهدة فقط، ما تأثر على أحد</div>`}`;
 const head=`<div class="nx-top"><div class="nx-ttl"><span class="nx-code" dir="ltr">ROOM ${esc(sv.code)}</span><h2>${esc(m.title)}</h2><span class="nx-ph">${esc(hv.phase||"")}</span></div><div class="nx-tools"><button type="button" class="nx-tb${sv.paused?" on":""}" data-nx="pause">${sv.paused?"▶ استئناف":"⏸ إيقاف مؤقت"}</button><button type="button" class="nx-tb" data-nx="addt" title="يمدد كل المؤقتات الشغالة في اللعبة">⏱ +10 ثواني</button><button type="button" class="nx-tb${H.disp?" on":""}" data-nx="disp" title="يخفي المعلومات السرية عن شاشة الهوست لو كانت معروضة على تلفزيون">${H.disp?"🙈 وضع العرض العام":"👁 أعرض الأسرار"}</button></div></div>`+asBar;
 const sc=`<div class="score nx-sc${MODE.md==="ind"?" ind n"+MODE.n:""}">${SD().map(t=>`<div class="team${hv.turn===t?" on":""}" style="--tc:${TC[t]}"><div><div class="nm">${esc(teamName(t))}</div>${hv.turn===t?'<div class="tag">دورهم الآن</div>':""}</div><div class="pts" dir="ltr">${n(sv.score[t])}</div></div>`).join("")}</div>`;
 let stage=A0.querySelector(".nx-stage");
 if(!stage||A0.dataset.g!==g._k){A0.dataset.g=g._k;A0.innerHTML=`<div class="nx-head"></div><div class="nx-grid"><div class="nx-stage ${m.skin||""}"></div><aside class="nx-admin"></aside></div><div class="nx-pause" hidden><b>⏸ اللعب متوقف مؤقتًا</b></div>`;stage=A0.querySelector(".nx-stage");bindArena(A0)}
 /* each viewpoint gets its own stage element, so a game's screen state never leaks between viewpoints */
 const sk=as+"|"+(who.role==="host"?"h":"v");if(stage.dataset.sk&&stage.dataset.sk!==sk){const f=document.createElement("div");f.className="nx-stage "+(m.skin||"");stage.replaceWith(f);stage=f}stage.dataset.sk=sk;
 A0.querySelector(".nx-head").innerHTML=head+sc;
 A0.querySelector(".nx-pause").hidden=!sv.paused;
 try{m.render(stage,gv,as==="host"?hostApi(who):viewApi(who,asP))}catch(e){console.error(e);stage.textContent="صار خطأ في العرض"}
 /* the admin panel always works from the host's own view (in public-display mode the secrets stay hidden) */
 renderAdmin(A0.querySelector(".nx-admin"),H.disp?{...hv,secret:""}:hv,m)}
const SFX0=new Proxy({},{get:()=>()=>{}});
function viewApi(who,p){const nm=p?p.name:"";const ro=()=>flash(p?`تشاهد شاشة ${nm} فقط، التحكم من جهازه`:"هذي شاشة مشاهدة فقط");
 return{role:who.role==="player"?"player":"spec",side:who.side,me:p?p.pid:null,myName:nm,host:false,view:true,send:ro,ctl:ro,now:gnow,teamName,name:pid=>ctx.pname(pid),sfx:SFX0,flash,disp:false}}
function hostApi(who){return{role:who.role,side:who.side,me:null,host:true,send:()=>{},ctl:(c,d)=>{const r=A.ctl(c,d);if(typeof r==="string")flash(r)},now:gnow,teamName,name:pid=>ctx.pname(pid),sfx:SFX,flash,disp:H.disp}}
function flash(txt){const t=document.createElement("div");t.className="nx-toast";t.textContent=txt;document.body.appendChild(t);setTimeout(()=>t.classList.add("out"),2600);setTimeout(()=>t.remove(),3200)}
NET.flash=flash;
function rosterHTML(admin){const sv=H.sv;hostMode();
 /* الوضع الفردي: كل خانة بلونها، والهوست يقدر ينقل اللاعب لخانة فاضية أو للمتفرجين */
 const box2=()=>{const S=Array.from({length:IND_MAX},(_,i)=>i);return`<div class="nx-ros-c nx-seats"><h4>المتنافسون <small>(${n(Object.values(sv.players).filter(p=>isSeat(p.side)).length)} من ${n(IND_MAX)})</small></h4><ul>${S.map(i=>{const p=Object.values(sv.players).find(q=>q.side===i);const c=PAL.ind[i];if(!p)return`<li class="emp" style="--tc:${c}"><i class="dot"></i><span class="nm">خانة ${INDN[i]} فاضية</span></li>`;const on=pOnline(p.pid);return`<li class="${on?"on":"off"}" style="--tc:${c}"><i class="dot"></i><span class="nm">${esc(p.name)}</span>${on?"":'<small class="mn">منقطع</small>'}${admin?`<span class="ops"><button type="button" data-nx="move" data-p="${p.pid}" data-s="s" title="انقله للمتفرجين" style="--bc:#b9b3ff">👀</button><button type="button" data-nx="kick" data-p="${p.pid}" title="اطرد ${esc(p.name)}" class="kk">✕</button></span>`:""}</li>`}).join("")}</ul></div>`};
 const box=(side,ttl,col)=>{const ps=Object.values(sv.players).filter(p=>p.side===side).sort((a,b)=>a.ord-b.ord);
  return`<div class="nx-ros-c" style="--tc:${col}"><h4>${esc(ttl)} <small>(${n(ps.length)})</small></h4><ul>${ps.map(p=>{const on=pOnline(p.pid);return`<li class="${on?"on":"off"}"><i class="dot" title="${on?"متصل":p.manual?"بانتظار دخوله":"غير متصل"}"></i><span class="nm">${esc(p.name)}</span>${p.manual?'<small class="mn">محجوز</small>':on?"":'<small class="mn">منقطع</small>'}${admin?`<span class="ops">${(MODE.md==="ind"?(side==="s"?[0]:["s"]):[0,1,"s"].filter(s=>s!==side)).map(s=>`<button type="button" data-nx="move" data-p="${p.pid}" data-s="${s}" title="انقله إلى ${esc(sideName(s))}" style="--bc:${s==="s"?"#b9b3ff":TC[s]}">${s==="s"?"👀":"⇄"}</button>`).join("")}<button type="button" data-nx="kick" data-p="${p.pid}" title="اطرد ${esc(p.name)}" class="kk">✕</button></span>`:""}</li>`}).join("")||'<li class="muted">ما فيه أحد</li>'}</ul></div>`};
 return`<div class="nx-ros"><div class="nx-host"><i>👑</i> الهوست <small>(أنت)</small></div>${MODE.md==="ind"?box2():`${box(0,teamName(0),TC[0])}${box(1,teamName(1),TC[1])}`}${box("s","المتفرجين","#b9b3ff")}</div>`}
NET.hostRosterHTML=()=>H.sv?rosterHTML(true):"";
function renderSetup(A0,id){const m=NET.games[id],sv=H.sv;A0.dataset.g="";
 const opt=H.ui.opt&&H.ui.opt.id===id?H.ui.opt:(H.ui.opt={id,...(m.defaults?m.defaults(ctx):{})});
 const pre=prepLineup(id);let err=pre.st==="lock"?pre.why:"";
 if(!err&&m.check&&!sv.game){sv.lu=pre.lu;try{err=m.check(ctx,opt)||""}catch(e){err=""}sv.lu=null}
 const okTxt=pre.st==="draw"?`🎲 جاهزين · بتصير قرعة (${esc(pre.label||"")}) والباقي يتابعون`:`✓ جاهزين${pre.label?" · "+esc(pre.label):""}`;
 if(A0.querySelector(".nx-setup")&&A0.contains(document.activeElement)&&document.activeElement.matches("input"))return;
 A0.innerHTML=`<div class="nx-setup"><div class="nx-top"><div class="nx-ttl"><span class="nx-code" dir="ltr">ROOM ${esc(sv.code)}</span><h2>${esc(m.title)}</h2><span class="nx-ph">تجهيز اللعبة</span></div><div class="nx-tools">${NOLEG.has(id)?"":`<button class="nx-tb" type="button" data-nx="legacy" title="الطريقة القديمة: كل شي على شاشة الهوست">شاشة واحدة</button>`}</div></div>
 <div class="nx-card"><p class="nx-how">${m.how||""}</p>${m.setupHTML?m.setupHTML(opt,ctx):""}
 <div class="nx-need ${err?"bad":"ok"}">${err?esc(err):okTxt}</div>
 <button class="btn" type="button" data-nx="start"${err?" disabled":""}>ابدأ اللعبة</button></div>
 <div class="nx-card"><h3>اللي في الغرفة</h3><p class="muted">اللاعبين يدخلون من أي جهاز: يكتبون كود الغرفة <b dir="ltr" class="nx-bigcode">${esc(sv.code)}</b> ثم اسمهم ويختارون فريقهم. تقدر تنقلهم أو تطردهم من هنا.</p>${rosterHTML(true)}</div></div>`;
 bindArena(A0)}
function renderAdmin(el,gv,m){
 if(el.contains(document.activeElement)&&document.activeElement.matches("input"))return;
 const sv=H.sv,tab=H.ui.tab;
 const ctlBtns=(gv.ctl||[]).map(b=>`<button type="button" class="btn${b.ghost?" ghost":""} sm" data-nx="ctl" data-c="${esc(b.c)}"${b.d!=null?` data-d='${esc(JSON.stringify(b.d))}'`:""}${b.ask?` data-ask="${esc(b.ask)}"`:""}${b.off?" disabled":""}>${esc(b.t)}</button>`).join("");
 const st=(gv.status||[]).map(s=>`<li style="--tc:${s.sd==="s"?"#b9b3ff":TC[s.sd]}"><i class="dot ${pOnline(s.pid)?"on":"off"}"></i><b>${esc(ctx.pname(s.pid))}</b><span>${esc(s.r||"")}</span><em class="${s.ok?"ok":s.now?"now":""}">${esc(s.x||"")}</em></li>`).join("");
 const lg=sv.log.slice(-60).reverse().map(l=>`<li class="k-${esc(l.k)}"><time>${new Date(l.t).toLocaleTimeString("ar",{hour:"2-digit",minute:"2-digit"})}</time>${esc(l.x)}</li>`).join("");
 const pts=SD().map(t=>`<div class="nx-pt" style="--tc:${TC[t]}"><b>${esc(teamName(t))}</b><span class="v" dir="ltr">${n(sv.score[t])}</span><div class="r">${[10,5,-5,-10].map(d=>`<button type="button" data-nx="pts" data-t="${t}" data-v="${d}">${d>0?"+":"−"}${n(Math.abs(d))}</button>`).join("")}</div><form class="nx-set" data-t="${t}"><input inputmode="numeric" placeholder="المجموع" aria-label="عدّل مجموع ${esc(teamName(t))}"><button type="submit">تعديل</button></form></div>`).join("");
 const tabs=[["ctl","التحكم"],["pts","النقاط"],["ros","اللاعبين"],["log","السجل"]];
 const body=tab==="ctl"?`<div class="nx-ctl">${ctlBtns||'<p class="muted">ما فيه إجراء الآن</p>'}</div>${st?`<h4>حالة اللاعبين</h4><ul class="nx-st">${st}</ul>`:""}${gv.secret?`<h4>🔒 معلومات سرية للهوست</h4><div class="nx-sec">${gv.secret}</div>`:""}<div class="nx-ctl2"><button type="button" class="btn ghost sm" data-nx="ctl" data-c="redo">↺ أعد الجولة</button><button type="button" class="btn ghost sm" data-nx="approve">✓ اعتمد النتيجة وأنهِ اللعبة</button><button type="button" class="btn ghost sm" data-nx="end">✕ ألغِ اللعبة</button></div>`
  :tab==="pts"?`<div class="nx-pts">${pts}</div><h4>سجل النقاط</h4><ul class="nx-log">${sv.log.filter(l=>l.k==="pts").slice(-40).reverse().map(l=>`<li><time>${new Date(l.t).toLocaleTimeString("ar",{hour:"2-digit",minute:"2-digit"})}</time>${esc(l.x)}</li>`).join("")||'<li class="muted">ما فيه تغييرات</li>'}</ul>`
  :tab==="ros"?rosterHTML(true):`<ul class="nx-log">${lg}</ul>`;
 const html=`<div class="nx-tabs" role="tablist">${tabs.map(([k,t])=>`<button type="button" role="tab" aria-selected="${tab===k}" data-nx="tab" data-k="${k}">${t}</button>`).join("")}</div><div class="nx-body">${body}</div>`;
 if(el._h!==html){el._h=html;el.innerHTML=html}}
function bindArena(A0){if(A0._b)return;A0._b=1;
 A0.addEventListener("click",e=>{const b=e.target.closest("[data-nx]");if(!b)return;const k=b.dataset.nx;let r;
  if(k==="legacy"){LS.set("tfh-legacy-"+curSec(),true);hostRender();try{X.route&&X.route()}catch(e){}return}
  if(k==="pause")return A.pause(!H.sv.paused);
  if(k==="addt"){H.sv.pz=(H.sv.pz||0)+10000;log("⏱ الهوست زاد 10 ثواني للوقت","sys");mark(true);return}
  if(k==="disp"){H.disp=!H.disp;LS.set("tfh-disp",H.disp);return hostRender()}
  if(k==="tab"){H.ui.tab=b.dataset.k;return hostRender()}
  if(k==="as"){H.ui.as=b.dataset.k;SFX.click&&SFX.click();return hostRender()}
  if(k==="pts")return A.pts(+b.dataset.t,+b.dataset.v);
  if(k==="move"){const s=b.dataset.s;return A.move(b.dataset.p,s==="s"?"s":+s)}
  if(k==="kick"){const p=H.sv.players[b.dataset.p];if(p)ASK(`تطرد ${p.name} من الغرفة؟`,()=>A.kick(b.dataset.p));return}
  if(k==="start"){r=A.startGame(curSec(),H.ui.opt);if(typeof r==="string")flash(r);return}
  if(k==="end"){ASK("تلغي اللعبة الحالية بدون اعتماد النتيجة؟",()=>A.endGame());return}
  if(k==="approve"){ASK("تعتمد النتيجة الحالية وتنهي اللعبة؟",()=>A.approve());return}
  if(k==="ctl"){let d=null;try{d=b.dataset.d?JSON.parse(b.dataset.d):null}catch(e){}const go=()=>{const r2=A.ctl(b.dataset.c,d);if(typeof r2==="string")flash(r2)};if(b.dataset.ask){ASK(b.dataset.ask,go);return}go();return}
  if(k==="opt"){const o=H.ui.opt;let v=b.dataset.v;try{v=JSON.parse(v)}catch(e){}o[b.dataset.k]=v;return hostRender()}});
 A0.addEventListener("change",e=>{const s=e.target.closest("select[data-opt]");if(s){let v=s.value;try{v=JSON.parse(v)}catch(x){}H.ui.opt[s.dataset.opt]=v;hostRender()}});
 A0.addEventListener("submit",e=>{e.preventDefault();const f=e.target;const i=f.querySelector("input");
  if(f.matches(".nx-add")){const r=A.addManual(i.value,+f.dataset.s);if(typeof r==="string")flash(r);else i.value=""}
  if(f.matches(".nx-set")){A.setPts(+f.dataset.t,i.value.replace(/[٠-٩]/g,d=>"٠١٢٣٤٥٦٧٨٩".indexOf(d)));i.value="";i.blur()}})}
document.addEventListener("submit",e=>{const f=e.target;if(!f.matches||!f.matches("#rmRos .nx-add"))return;e.preventDefault();const i=f.querySelector("input");const r=A.addManual(i.value,+f.dataset.s);if(typeof r==="string")flash(r);else{i.value="";X.drawRos&&X.drawRos()}});
document.addEventListener("click",e=>{const b=e.target.closest("#rmRos [data-nx]");if(!b)return;const k=b.dataset.nx;
 if(k==="move"){const s=b.dataset.s;A.move(b.dataset.p,s==="s"?"s":+s);X.drawRos&&X.drawRos()}
 if(k==="kick"){const p=H.sv.players[b.dataset.p];if(p)ASK(`تطرد ${p.name} من الغرفة؟`,()=>{A.kick(b.dataset.p);X.drawRos&&X.drawRos()})}});

/* ============================================================ CLIENT */
const C={code:"",cid:"",hk:null,hpub:"",key:null,seq:0,hs:"",s:0,view:null,persp:LS.get("tfh-persp","n"),off:null,offs:[],pend:[],g:null,nm:"",sd:null,hostAt:0,lastToast:""};
function clock(hostNow){const d=hostNow-Date.now();C.offs.push(d);if(C.offs.length>24)C.offs.shift();C.off=Math.max(...C.offs)}
const hnow=()=>Date.now()+(C.off||0);
async function clientInit(code,g){
 if(C.code!==code){C.code=code;C.cid=LS.get("tfh-cid-"+code,"");if(!/^[a-z0-9]{8,24}$/.test(C.cid)){C.cid=rid(12);LS.set("tfh-cid-"+code,C.cid)}
  C.seq=LS.get("tfh-seq-"+code,0)||0;C.hk=await kpLoad("tfh-ck-"+code);C.key=null;C.hpub="";C.view=null;C.hs="";C.s=0;C.pend=[]}
 C.nm=RT.name;C.sd=RT.side;
 if(C.g===g)return;C.g=g;
 g.on("nk",m=>onHK(m.data));g.on("nv",m=>onNV(m.data));g.on("nb",m=>cbPiece(m.data));g.on("nq",m=>cbAck(m.data));
 clearInterval(C.hi);C.hi=setInterval(()=>{hello();resend();clientStatus()},3500);hello();
 /* r81: أول ما يدخل: يطلب مفتاح الهوست ويكرر السلام بسرعة لين يوصله رد، عشان يطلع للكل بأقل من ثانية */
 const g0=g;[0,250,700,1200,1700,2200,2700,3200,4000,5000,6500].forEach(ms=>setTimeout(()=>{if(C.g!==g0||C.view)return;g0.emit("nkq",{code:C.code}).catch(()=>{});hello()},ms))}
/* ---- صور اللاعبين عند الأجهزة ---- */
const CB={url:new Map(),parts:new Map(),ask:new Map(),q:new Map()};
function cbPiece(d){if(!d||typeof d.h!=="string"||!/^[a-f0-9]{16,40}$/.test(d.h)||CB.url.has(d.h))return;const n=d.n|0,k=d.k|0;if(!(n>0&&n<=400&&k>=0&&k<n)||typeof d.d!=="string"||!BL_MAGIC[d.t])return;
 let P=CB.parts.get(d.h);if(!P){P={a:new Array(n),c:0,n,t:d.t};CB.parts.set(d.h,P)}if(P.n!==n)return;if(P.a[k]==null){P.a[k]=d.d;P.c++}
 if(P.c===n){CB.parts.delete(d.h);const b64=P.a.join("");if(!blobOk(P.t,b64))return;try{const bin=atob(b64),u8=new Uint8Array(bin.length);for(let i=0;i<bin.length;i++)u8[i]=bin.charCodeAt(i);CB.url.set(d.h,URL.createObjectURL(new Blob([u8],{type:P.t})));window.dispatchEvent(new CustomEvent("tfh-blob",{detail:d.h}))}catch(e){}}}
function cbAck(d){if(!d||d.c!==C.cid||typeof d.h!=="string")return;CB.q.set(d.h,d)}
NET.blobURL=h=>{h=String(h||"");if(RT.role==="host"&&H.sv)return hostBlobURL(h);return CB.url.get(h)||""};
NET.blobWant=h=>{h=String(h||"");if(!h||RT.role==="host"||CB.url.has(h))return;const t0=CB.ask.get(h)||0;if(Date.now()-t0<5000)return;CB.ask.set(h,Date.now());send("blobneed",{h})};
/* يرفع صورة (Uint8Array) للهوست على شكل قطع، ويرجع رمزها لما توصل كاملة */
NET.blobUpload=async(u8,type,onP)=>{if(!C.key||!C.g)throw new Error("مو متصل بالغرفة");if(!BL_MAGIC[type])throw new Error("نوع الصورة غير مدعوم");
 const dg=await crypto.subtle.digest("SHA-256",u8);const h=[...new Uint8Array(dg)].slice(0,12).map(x=>x.toString(16).padStart(2,"0")).join("");
 let s="";for(let i=0;i<u8.length;i+=0x8000)s+=String.fromCharCode.apply(null,u8.subarray(i,i+0x8000));const b64=btoa(s);
 const n=Math.ceil(b64.length/BL_CH);if(n>BL_MAXN)throw new Error("الصورة كبيرة على الإرسال داخل الغرفة");CB.q.delete(h);
 const put=async i=>{const m={s:0,a:"blob",d:{h,i,n,t:type,d:b64.slice(i*BL_CH,(i+1)*BL_CH)}};const box=await seal(C.key,m);C.g.emit("na",{cid:C.cid,b:box}).catch(()=>{})};
 let todo=[...Array(n).keys()];for(let round=0;round<8&&todo.length;round++){
  for(let j=0;j<todo.length;j++){await put(todo[j]);if(j%5===4)await sleep(180);const q=CB.q.get(h);if(onP)onP(Math.min(.99,((q&&q.got)||j)/n));if(q&&q.ok)break}
  const t0=Date.now();while(Date.now()-t0<3500){const q=CB.q.get(h);if(q&&(q.ok||q.bad))break;await sleep(150)}
  const q=CB.q.get(h);if(q&&q.bad)throw new Error("الصورة ما انقبلت (نوعها غير صحيح)");if(q&&q.ok){if(onP)onP(1);return h}
  todo=q&&q.miss&&q.miss.length?q.miss:todo}
 throw new Error("ما وصلت الصورة كاملة، جرّب مرة ثانية")};
function helloData(){return{code:C.code,cid:C.cid,pub:C.hk.pub,nm:C.nm,sd:C.sd,vh:C.hs,vs:C.s,swt:C.swt||0,av:String(RT.av||"").slice(0,16),rd:C.rd||0}}
NET.swapSide=sd=>{C.sd=sd;C.swt=Date.now();C.rd=0;presenceSync()};
NET.setReady=on=>{const v=on?Date.now():0;if(!!v===!!C.rd)return;C.rd=v;hello()};
/* guests cannot send events, so their hello and actions travel in presence; a heartbeat keeps it fresh so the host never marks them offline */
function hello(){if(!C.g)return;C.hb=Date.now();C.g.emit("nh",helloData()).catch(()=>{});presenceSync()}
async function onHK(d){if(!d||d.code!==C.code)return;C.hostAt=Date.now();if(d.pub!==C.hpub){C.hpub=d.pub;C.key=await derive(C.hk.kp&&C.hk.kp.privateKey,d.pub);hello();resend()}}
/* a view comes in pieces addressed to this device; put them together, keep only the newest unfinished one */
const PCS=new Map();
function onPiece(d){if(d.c!==C.cid||typeof d.d!=="string"||!(d.n>0&&d.n<=64)||!(d.k>=0&&d.k<d.n))return null;if(d.hs===C.hs&&d.s<=C.s)return null;
 const key=d.hs+"|"+d.s;let b=PCS.get(key);if(!b){b={a:new Array(d.n),got:0,n:d.n};PCS.set(key,b)}if(b.n!==d.n)return null;
 if(b.a[d.k]===undefined){b.a[d.k]=d.d;b.got++}if(PCS.size>6)PCS.delete(PCS.keys().next().value);
 if(b.got<b.n)return null;PCS.delete(key);try{return JSON.parse(b.a.join(""))}catch(e){return null}}
async function onNV(d){if(!d||!C.key)return;let box;
 if(d.c!==undefined){box=onPiece(d);if(!box)return}else{if(!d.m)return;box=d.m[C.cid];if(!box)return}
 if(d.hs===C.hs&&d.s<=C.s)return;
 let v;try{v=await unseal(C.key,box)}catch(e){return}
 if(d.hs===C.hs&&d.s<=C.s)return;C.hs=d.hs;C.s=d.s;C.hostAt=Date.now();
 if(v.now)clock(v.now);
 if(v.kicked){kicked();return}
 C.view=v;if(v.room){applyMode(v.room.md,v.room.n)}if(v.me){if(RT.side!==v.me.sd){RT.side=v.me.sd;C.sd=v.me.sd}}
 const ack=v.ack||0;C.pend=C.pend.filter(m=>m.s>ack);presenceSync();
 if(v.toast&&v.toast.id!==C.lastToast){C.lastToast=v.toast.id;flash(v.toast.x)}
 clientRender()}
function kicked(){LS.del("tfh-join");C.view=null;C.g&&C.g.presence({nx:null}).catch(()=>{});try{RT.role=null;RT.joinCode="";if(RT.g)RT.g.leave()}catch(e){}RT.g=null;LS.del("tfh-cid-"+C.code);C.code="";C.g=null;
 document.body.classList.remove("joined");const live=$("#live");if(live)live.classList.remove("nx-on");
 const o=document.createElement("div");o.className="nx-kick";o.innerHTML=`<div><b>الهوست أخرجك من الغرفة</b><a class="btn" href="#">الرئيسية</a></div>`;document.body.appendChild(o);o.querySelector("a").onclick=()=>o.remove()}
async function send(a,d){if(!C.code)return;const m={s:++C.seq,a,d};LS.set("tfh-seq-"+C.code,C.seq);C.pend.push(m);if(C.pend.length>12)C.pend.shift();await resend()}
async function resend(){if(!C.key||!C.g||!C.pend.length)return;const boxes=[];
 for(const m of C.pend){if(!m.box)m.box=await seal(C.key,m);boxes.push({cid:C.cid,b:m.box})}
 for(const b of boxes)C.g.emit("na",b).catch(()=>{});presenceSync(boxes)}
function presenceSync(boxes){if(!C.g||!C.hk)return;const nx={h:helloData(),t:C.hb||0};if(boxes||C.pend.length)nx.a=(boxes||C.pend.filter(m=>m.box).map(m=>({cid:C.cid,b:m.box}))).slice(-3);C.g.presence({nx}).catch(()=>{})}
NET.send=send;
/* -------- client rendering -------- */
function clientStatus(){const st=$("#nxConn");if(!st)return;const ok=C.view&&Date.now()-C.hostAt<15000;st.hidden=!!ok||!C.view;}
let crq=0;function clientRender(){if(crq)return;const run=()=>{if(!crq)return;crq=0;try{clientRender0()}catch(e){console.error(e)}};crq=1;requestAnimationFrame(run);setTimeout(run,150)}
NET.clientRender=clientRender;
function liveEls(){const live=$("#live");if(!live)return null;let w=$("#nxLive");
 if(!w){w=document.createElement("div");w.id="nxLive";w.innerHTML=`<div id="nxConn" class="nx-conn" hidden>انقطع الاتصال بالهوست… نحاول نرجع تلقائيًا</div><div class="nx-persp" id="nxPersp" hidden></div><div class="nx-psc" id="nxSc"></div><div class="nx-stage" id="nxStage"></div><div class="nx-pause" id="nxPause" hidden><b>⏸ الهوست أوقف اللعب مؤقتًا</b></div><div id="nxRos"></div>`;
  const now=live.querySelector(".lvnow");now.prepend(w);
  w.addEventListener("click",e=>{const b=e.target.closest("[data-persp]");if(!b)return;C.persp=b.dataset.persp==="n"?"n":+b.dataset.persp;LS.set("tfh-persp",C.persp);SFX.click&&SFX.click();clientRender()})}
 return{live,w}}
function clientRender0(){
 const E=liveEls();if(!E)return;const v=C.view;E.live.classList.toggle("nx-on",!!v);if(!v)return;
 const room=v.room,me=v.me,spec=me.sd==="s";
 E.live.classList.toggle("nx-g",!!room.gid);if(room.gid)E.live.classList.remove("nx-draft");
 /* team colour + name on header */
 const meEl=$("#lvMe");if(meEl){meEl.style.setProperty("--mc",spec?"#b9b3ff":TC[me.sd]||"#ffd23f");const s=meEl.querySelector("span");if(s)s.textContent=`${me.nm} · ${spec?"متفرج 👀":room.teams[me.sd]}`}
 /* scores */
 $("#nxSc").classList.toggle("ind",MODE.md==="ind");$("#nxSc").innerHTML=SD().map(t=>`<div class="t" style="--tc:${TC[t]}"><i class="inv" aria-hidden="true"></i><span>${esc(room.teams[t])}</span><b dir="ltr">${n(room.sc[t])}</b></div>`).join("");
 /* perspective switch (spectators) */
 const P=$("#nxPersp");P.hidden=!spec||!room.gid;if(spec)P.innerHTML=`<span>تشاهد من منظور:</span>${[["n","العرض العام","#ffd23f"],...SD().map(t=>[t,room.teams[t],TC[t]])].map(([k,t,c])=>`<button type="button" data-persp="${k}" aria-pressed="${String(C.persp)===String(k)}" style="--bc:${c}">${esc(t)}</button>`).join("")}`;
 $("#nxPause").hidden=!room.paused;
 /* roster */
 const box=(side,ttl,col)=>{const ps=room.ros.filter(p=>p.sd===side);return`<div style="--tc:${col}"><h4>${esc(ttl)} <small>(${n(ps.length)})</small></h4><ul>${ps.map(p=>`<li class="${p.pid===me.pid?"me":""} ${p.on?"on":"off"}"><i class="dot"></i>${esc(p.nm)}${p.pid===me.pid?" (أنت)":""}</li>`).join("")||'<li class="muted">—</li>'}</ul></div>`};
 $("#nxRos").innerHTML=`<div class="lvros nx-lros"><div class="nx-hostc"><i>👑</i> الهوست</div>${SD().map(t=>box(t,room.teams[t],TC[t])).join("")}${box("s","المتفرجين","#b9b3ff")}</div>`;
 /* game stage */
 let St=$("#nxStage");const m=room.gid?NET.games[room.gid]:null;
 const gk=room.gid+"|"+room.gk+"|"+(spec?"s"+C.persp:"p");
 if(St._g!==gk){const f=document.createElement("div");f.id="nxStage";St.replaceWith(f);St=f;St._g=gk;St.className="nx-stage "+(m&&m.skin||"")}
 {const gk2=room.gid?room.gid+"|"+room.gk:"";const G0=document.getElementById("apG");
  if(!gk2){if(G0)G0.remove();C._gd=""}
  else if(room.gd){if(G0)G0.remove();C._gd=gk2}else if(C._gd!==gk2&&X.gguide&&X.gguide(room.gid)){C._gd=gk2;if(G0)G0.remove();const g=guideCard({k:"game",gid:room.gid,t:(NET.games[room.gid]||{}).title||""});if(g){const ov=document.createElement("div");ov.id="apG";ov.className="apov apg";ov.innerHTML=g;document.body.appendChild(ov)}}}
 if(!m){const gh0=document.getElementById("nxGh");if(gh0)gh0.hidden=true;if(X.drClient){let shown=false;try{shown=X.drClient(St,room,me,send)}catch(e){console.error(e)}if(shown)return}St.innerHTML=`<div class="nx-idle"><b>الهوست يجهّز اللعبة</b><small>بتظهر لك شاشتك هنا تلقائيًا أول ما تبدأ اللعبة</small></div>`;return}
 const gv=spec?(v.gv||{})[String(C.persp)]:v.g;
 /* the game's picture and name on top of every player's screen */
 {let gh=document.getElementById("nxGh");if(!gh){gh=document.createElement("div");gh.id="nxGh";gh.className="nx-gh";St.before(gh)}const gi=X.gimg?X.gimg(room.gid):"";const h=gi?`<img src="${esc(gi)}" alt=""><b>${esc(room.gt||"")}</b>`:"";if(gh._h!==h){gh._h=h;gh.innerHTML=h;gh.hidden=!h}}
 {let bz=document.getElementById("nxBench");if(me.bn){if(!bz){bz=document.createElement("div");bz.id="nxBench";bz.className="nx-bench";bz.setAttribute("role","status");St.before(bz)}bz.innerHTML="🎲 القرعة ما اختارتك بهاللعبة · <b>تتابع فريقك وتشجّعهم</b> · دورك يجي باللعبة الجاية";bz.hidden=false}else if(bz)bz.hidden=true}
 const api={role:spec||me.bn?"spec":"player",side:spec?C.persp:me.sd,me:me.pid,myName:me.nm,host:false,send,ctl:()=>{},now:()=>{const t=hnow();return t-(room.pz||0)-(room.paused&&room.pzAt?t-room.pzAt:0)},teamName:i=>room.teams[i],name:pid=>{const p=room.ros.find(x=>x.pid===pid);return p?p.nm:"—"},sfx:SFX,flash};
 try{m.render(St,gv||{},api)}catch(e){console.error(e);St.textContent="صار خطأ في العرض"}}

/* ============================================================ wiring */
function poll(){
 const g=RT.g;
 if(RT.role==="player"&&RT.joinCode&&RT.name){const j=LS.get("tfh-join",null);if(!j||j.code!==RT.joinCode||j.nm!==RT.name||j.sd!==RT.side||Date.now()-j.at>15000)LS.set("tfh-join",{code:RT.joinCode,nm:RT.name,sd:RT.side,at:Date.now()})}
 if(RT.role==="host"&&g&&RT.code){hostInit(RT.code,g)}
 else if(RT.role==="player"&&g&&RT.joinCode){if(C.nm!==RT.name)C.nm=RT.name;clientInit(RT.joinCode,g)}}
setInterval(poll,400);
/* a refresh or a dropped connection brings the player back with the same identity */
function doRejoin(j){const jc=$("#jCode"),f=$("#joinF");if(!jc||!f)return;jc.value=j.code;if(f.requestSubmit)f.requestSubmit();else f.dispatchEvent(new Event("submit",{cancelable:true}));
 setTimeout(()=>{const ln=$("#lobN");if(!ln)return;ln.value=j.nm;ln.dispatchEvent(new Event("input",{bubbles:true}));const b=document.querySelector(`#lob [data-side="${j.sd==="s"?"s":j.sd}"]`);if(b){b.disabled=false;b.click()}},60)}
NET.rejoin=doRejoin;
/* ---- join link + QR (host) ---- */
function joinLink(code){let b=location.href.split("#")[0].split("?")[0];try{const r=document.referrer||"";if(window.top!==window&&/^https:\/\/claude\.ai\//.test(r))b=r.split("#")[0]}catch(e){}return b+"#j"+code}
function linkBox(){const code=(H.sv&&H.sv.code)||($("#rmCode")||{}).textContent||"";if(!/^\d{4,6}$/.test(code))return flash("أنشئ الغرفة أول");const url=joinLink(code);
 const inFrame=window.top!==window&&!/claude\.ai/.test(url);
 const o=document.createElement("div");o.className="nx-lk";o.innerHTML=`<div class="nx-lkc" role="dialog" aria-label="رابط الدخول"><h3>ادخلوا الغرفة <b dir="ltr">${esc(code)}</b></h3><div class="qr">${X.qrSVG?X.qrSVG(url):""}</div><p>صوّروا الباركود بالجوال، أو افتحوا الرابط من أي جهاز. كل واحد يكتب اسمه ويختار فريقه وتطلع له شاشته الخاصة.</p><input readonly dir="ltr" value="${esc(url)}" aria-label="الرابط"><div class="row"><button type="button" class="btn" data-k="cp">نسخ الرابط</button><button type="button" class="btn ghost" data-k="x">إغلاق</button></div>${inFrame?`<p class="muted">إذا ما اشتغل الرابط: افتحوا صفحة اللعبة نفسها وأضيفوا في آخر رابطها <b dir="ltr">#j${esc(code)}</b>، أو اكتبوا الكود.</p>`:""}</div>`;
 document.body.appendChild(o);o.addEventListener("click",e=>{const k=(e.target.closest("[data-k]")||{}).dataset;if(e.target===o||k&&k.k==="x"){o.remove();return}
  if(k&&k.k==="cp"){const i=o.querySelector("input");try{navigator.clipboard.writeText(url).then(()=>flash("نسخت الرابط ✓"),()=>{i.select();flash("حدّد الرابط وانسخه")})}catch(x){i.select()}}})}
document.addEventListener("click",e=>{if(e.target.closest("#rmLink"))linkBox()});
NET.joinLink=joinLink;
setTimeout(()=>{const jc=window.TFH_JOIN;if(!jc||RT.role)return;window.TFH_JOIN="";const j=LS.get("tfh-join",null);
 if(j&&j.code===jc&&Date.now()-j.at<4*3600e3){doRejoin(j);return}
 const i=$("#jCode"),f=$("#joinF");if(!i||!f)return;i.value=jc;if(f.requestSubmit)f.requestSubmit();else f.dispatchEvent(new Event("submit",{cancelable:true}))},250);
setTimeout(()=>{const j=LS.get("tfh-join",null);if(!j||!j.code||Date.now()-j.at>4*3600e3||RT.role){/* r138: صفحة اللاعب بدون غرفة يرجع لها (انطرد أو طلع): نوديه للرئيسية بدل شاشة فاضية */if(!RT.role&&location.hash==="#live")location.hash="";return}
 /* r136: اللاعب كان داخل الغرفة قبل شوي (حدّث الصفحة أو الجوال سكّرها بالخلفية): يرجع لها مباشرة بدل الواجهة الرئيسية */
 if(location.hash==="#live"||(!location.hash&&Date.now()-j.at<3*60e3)){doRejoin(j);return}
 const c=document.createElement("div");c.className="nx-rj";c.innerHTML=`<button type="button" class="go">↩ ارجع للغرفة <b dir="ltr">${esc(j.code)}</b> باسم ${esc(j.nm)}</button><button type="button" class="x" aria-label="لا، شكرًا">✕</button>`;document.body.appendChild(c);
 c.querySelector(".go").onclick=()=>{c.remove();doRejoin(j)};c.querySelector(".x").onclick=()=>{c.remove();LS.del("tfh-join")};
 window.addEventListener("hashchange",()=>{if(location.hash)c.remove()},{once:true})},300);
window.addEventListener("hashchange",()=>setTimeout(hostRender,0));
NET.isHost=()=>RT.role==="host"&&!!H.sv;
NET.clientStop=()=>{clearInterval(C.hi);C.hi=0;C.g=null;C.view=null;C.code="";C.key=null;C.hpub="";C.pend=[]};
/* r136: النافذة تخلّت عن الغرفة لنافذة أحدث: توقف كل شي (بدون ما تكتب فوق حفظ النافذة الجديدة) */
NET.hostStop=()=>{clearInterval(H.ai);clearInterval(H.ti);H.ai=H.ti=0;clearTimeout(H.pt);H.pt=0;H.g=null;H.sv=null;H.code="";H.keys.clear();H.last.clear();NET.hostReady=false};
NET.touch=()=>{if(H.sv)mark()};
NET.active=id=>RT.role==="host"&&!!NET.games[id]&&!legacyOn(id);
NET.H=H;NET.C=C;NET.hnow=hnow;NET.bnHTML=(b,tm)=>bnHTML(b,tm,Date.now());
/* test hooks */
NET._t={clientInit,onHello,onAct,flushHost,viewForCid,seal,unseal,derive,kpLoad,hostInit,pruneRoom,pendTick,whoOf,gameView};

/* ===== session banners (game explanation, waiting, stage results, final) — shown on every device ===== */
const CUP=`<svg class="cup8" viewBox="0 0 16 16" shape-rendering="crispEdges" aria-hidden="true"><path fill="#7a4a00" d="M3 2h10v1H3zM1 3h2v1H1zM13 3h2v1h-2zM1 4h1v3H1zM14 4h1v3h-1zM2 7h1v1H2zM13 7h1v1h-1zM5 10h6v1H5zM7 11h2v2H7zM4 13h8v2H4z"/><path fill="#ffd23f" d="M3 3h10v4H3zM4 7h8v2H4zM5 9h6v1H5zM8 11h1v2H8zM5 13h6v1H5z"/><path fill="#fff6b0" d="M4 3h2v3H4zM5 13h2v1H5z"/></svg>`;
function towersHTML(T,bef,tot,ref,o){o=o||{};const pc=v=>Math.max(0,Math.min(100,v/ref*100)).toFixed(1);
 return`<div class="tw${o.final?" fin":""}">${o.cup?`<div class="tw-cup">${CUP}</div>`:""}<div class="tw-cols">${[0,1].map(t=>`<div class="tw-col${o.win===t?" win":""}" style="--tc:${TC[t]};--h0:${pc(bef[t])}%;--h1:${pc(tot[t])}%"><div class="tw-slot"><div class="tw-b">${o.win===t?`<div class="tw-wcup">${CUP}</div>`:""}<i class="tw-top"></i><span class="tw-v" dir="ltr">${M$(tot[t])}</span></div></div><span class="tw-nm">${esc(T[t])}</span></div>`).join("")}</div></div>`}
function cinHTML(b){const id=b.gid,gi=X.gimg?X.gimg(id):"",ac=X.gac?X.gac(id):"#ffd23f";
 return`<div class="cin" style="--ac:${ac}">${gi?`<div class="cin-bg" style="background-image:url('${esc(gi)}')"></div>`:""}<div class="cin-px" aria-hidden="true">${Array.from({length:14},(_,i)=>`<i style="--x:${(i*53)%100}%;--d:${(i%7)*.25}s;--s:${i%3+1}"></i>`).join("")}</div>
 <div class="cin-in"><span class="cin-stage">${b.st?`المرحلة ${n(b.st)} من ${n(b.of)}`:"اللعبة الجاية"}${b.mul>1?` · الجائزة ×${n(b.mul)}`:""}</span>
 ${b.of?`<div class="cin-dots">${Array.from({length:b.of},(_,i)=>`<i class="${i<b.st-1?"d":i===b.st-1?"c":""}"></i>`).join("")}</div>`:""}
 <div class="cin-cover${b.k==="cd"?" sm":""}">${gi?`<img src="${esc(gi)}" alt="">`:""}</div>${b.k==="cd"?"":`<span class="cin-next">اللعبة القادمة</span>`}<h2>${esc(b.t)}</h2>${b.k!=="cd"&&PZL(id)?`<div class="cin-pz"><small>جائزة قدرها</small><b>${esc(PZL(id,b.mul||1))}</b>${(b.mul||1)>1?`<em>${esc(PZL(id,1))} × ${n(b.mul)}</em>`:""}</div>`:""}
 ${b.k==="cd"?`<p class="cin-rdy">استعدوا… اللعبة بتبدأ!</p><div class="cin-cd" dir="ltr" data-until="${b.until||0}">3</div>`
 :`<div class="cin-n" dir="ltr" data-until="${b.until||0}">10</div>${b.q?`<div class="cin-q"><span class="cin-qt" data-t0="${b.t0||0}" data-q="${esc(b.q)}"></span><i class="cin-cur"></i></div>`:""}<div class="cin-bar" data-t0="${b.t0||0}" data-until="${b.until||0}"><i></i></div>`}</div></div>`}
let cinLast="";function atari(f,d,v){try{const A=atari.c||(atari.c=new (window.AudioContext||window.webkitAudioContext)());const o=A.createOscillator(),g=A.createGain();o.type="square";o.frequency.value=f;g.gain.value=v||.06;o.connect(g);g.connect(A.destination);const t0=A.currentTime;g.gain.setValueAtTime(v||.06,t0);g.gain.exponentialRampToValueAtTime(.0001,t0+(d||.12));o.start(t0);o.stop(t0+(d||.12)+.02)}catch(e){}}
function cinTick(nowMs){document.querySelectorAll(".cin-cd[data-until]").forEach(el=>{const u=+el.dataset.until;if(!u)return;const left=Math.max(0,u-nowMs),k=left>0?Math.ceil(left/1000):0,txt=k>0?String(k):"انطلق!";
 if(el.textContent!==txt){el.textContent=txt;el.classList.remove("pop");void el.offsetWidth;el.classList.add("pop");const key=u+":"+txt;if(cinLast!==key){cinLast=key;k>0?atari(440+ (3-k)*110,.12):(atari(880,.08),setTimeout(()=>atari(1320,.22,.07),90))}}})}
/* typed quip, 7-second bar and Atari jingles — driven by the host clock so every device is in step */
let fxQ={fan:0,res:"",fin:""};
setInterval(()=>{const t=RT.role==="host"?Date.now():hnow();
 document.querySelectorAll(".cin-n[data-until]").forEach(el=>{const u=+el.dataset.until;if(!u)return;const v=String(Math.max(0,Math.ceil((u-t)/1000)));if(el.textContent!==v)el.textContent=v});
 document.querySelectorAll(".cin-bar[data-until]").forEach(el=>{const t0=+el.dataset.t0,u=+el.dataset.until;if(!u)return;const k=Math.max(0,Math.min(1,(u-t)/Math.max(1,u-t0)));el.firstElementChild.style.width=(k*100).toFixed(1)+"%";el.classList.toggle("lo",u-t<2500);
  if(fxQ.fan!==t0&&t-t0<4000){fxQ.fan=t0;[523,659,784,1047].forEach((f,i)=>setTimeout(()=>atari(f,i===3?.35:.11,.07),i*120))}});
 document.querySelectorAll(".cin-qt[data-q]").forEach(el=>{const q=Array.from(el.dataset.q),t0=+el.dataset.t0,c=Math.max(0,Math.min(q.length,Math.floor((t-t0-900)/48)));if(el._c===c)return;const pc=el._c||0;el._c=c;el.textContent=q.slice(0,c).join("");el.parentElement.classList.toggle("done",c>=q.length);if(c>pc&&c<q.length&&c%2===0&&t-t0<9000)atari(180+(c*37)%160,.025,.02)});
 const rs=document.querySelector(".apov:not([hidden]) .apb-res3");const rk=rs?rs.closest(".apov")._key||"x":"";if(rk&&fxQ.res!==rk){fxQ.res=rk;[392,523,659,784,659,1047].forEach((f,i)=>setTimeout(()=>atari(f,.1,.06),300+i*110))}
 const fn=document.querySelector(".apov:not([hidden]) .apb-fin2");const fk=fn?fn.closest(".apov")._key||"x":"";if(fk&&fxQ.fin!==fk){fxQ.fin=fk;[523,523,523,659,784,659,784,1047].forEach((f,i)=>setTimeout(()=>atari(f,i===7?.5:.12,.07),200+i*150))}
},60);
function guideCard(b){const id=b.gid,gi=X.gimg?X.gimg(id):"",ac=X.gac?X.gac(id):"#ffd23f",G=X.gguide(id);if(!G)return"";
 const steps=(G.steps||[]).slice(0,b.k==="guide"?6:4);
 const top=b.k==="guide"?(b.st?`المرحلة ${n(b.st)} من ${n(b.of)} · شرح اللعبة`:"شرح اللعبة"):b.k==="game"?"شرح سريع":b.k==="peek"?"الهوست يجهّز اللعبة":b.st?`المرحلة ${n(b.st)} من ${n(b.of)}`:"اللعبة الجاية";
 return`<div class="gcard" style="--ac:${ac}" data-game="${esc(id)}">
 <div class="gc-hero">${gi?`<img src="${esc(gi)}" alt="">`:""}<span class="gc-stage">${top}${b.mul>1?` · <b>×${n(b.mul)} نقاط</b>`:""}</span></div>
 <div class="gc-body"><h2>${esc(b.t)}</h2>
 ${(G.who||[]).length?`<div class="gc-who">${G.who.map(w=>`<span>${esc(w)}</span>`).join("")}</div>`:""}
 ${G.goal?`<p class="gc-goal"><b>🎯 الهدف:</b> ${esc(G.goal)}</p>`:""}
 <ol class="gc-steps">${steps.map(x=>`<li>${esc(x)}</li>`).join("")}</ol>
 ${b.k==="guide"?`${G.pts?`<p class="gc-goal gc-pts"><b>🏆 النقاط:</b> ${esc(G.pts)}</p>`:""}${!G.short&&X.gtime&&X.gtime(id)?`<p class="gc-goal gc-tm"><b>⏱️ الوقت:</b> ${esc(X.gtime(id))}</p>`:""}${G.ex?`<div class="gc-ex"><b>👀 مثال</b><p>${esc(G.ex)}</p></div>`:""}${rdHTML(b)}`
 :`<button type="button" class="gc-ok" data-apgot>فهمت ✓</button>`}
 ${b.k==="guide"?"":`<small class="gc-note">${b.k==="game"?"اللعبة بدأت! اضغط «فهمت» وابدأ":b.k==="peek"?"تبدأ أول ما يضغط الهوست":"الهوست بيبدأها بعد شوي"}</small>`}</div></div>`}
function rdHTML(b){const ps=b.ps||[],r=ps.filter(x=>x.r).length,host=RT.role==="host";let mine=false,play=false;
 if(!host){const me=C.view&&C.view.me;play=!!me&&isSeat(me.sd);const p=me&&ps.find(x=>x.n===clip(me.nm,16)&&x.s===me.sd);mine=(p&&p.r)||C._rd===b.id8}
 return`<div class="gc-rdy"><div class="gc-cnt"><b dir="ltr">${n(r)} / ${n(ps.length)}</b> جاهزين</div>
 <div class="gc-pp">${ps.map(x=>`<span class="${x.r?"ok":""}" style="--tc:${TC[x.s]}">${x.r?"✓":"…"} ${esc(x.n)}</span>`).join("")}</div>
 ${host?`<button type="button" class="gc-ok" data-apforce>▶ ابدأ بدون انتظار</button><small class="gc-note">تبدأ اللعبة تلقائيًا أول ما يضغط الكل «فهمت»</small>`
 :play?(mine?`<div class="gc-wait">✓ أنت جاهز · ننتظر البقية</div>`:`<button type="button" class="gc-ok" data-aprd>فهمت ✓</button>`):`<small class="gc-note">تبدأ اللعبة أول ما يجهز اللاعبين</small>`}</div>`}
/* r84: النتيجة النهائية للوضع الفردي: منصة للمراكز الثلاثة الأولى والرابع تحتها، بلون كل لاعب ونقاطه */
const CROWN='<svg viewBox="0 0 64 44" aria-hidden="true"><path d="M4 40 L8 10 L22 24 L32 4 L42 24 L56 10 L60 40 Z" fill="#ffd23f" stroke="#a8730a" stroke-width="2.5" stroke-linejoin="round"/><circle cx="8" cy="10" r="4" fill="#fff3b0"/><circle cx="32" cy="4" r="4" fill="#fff3b0"/><circle cx="56" cy="10" r="4" fill="#fff3b0"/></svg>';
function indRank(tot){const ix=tot.map((v,i)=>i).sort((a,b)=>tot[b]-tot[a]||a-b);const rk=[];ix.forEach((i,k)=>{rk[i]=k&&tot[i]===tot[ix[k-1]]?rk[ix[k-1]]:k+1});return{ix,rk}}
/* r91: حفظ صورة النتيجة النهائية (رسم على canvas، بدون مكتبات خارجية) */
function finShot(){const F=window.__tfhFin;if(!F)return;const W=1080,Hh=1350,cv=document.createElement("canvas");cv.width=W;cv.height=Hh;const g=cv.getContext("2d");
 const bg=g.createLinearGradient(0,0,0,Hh);bg.addColorStop(0,"#1b0f45");bg.addColorStop(1,"#070418");g.fillStyle=bg;g.fillRect(0,0,W,Hh);
 g.strokeStyle="#ffd23f";g.lineWidth=10;g.strokeRect(30,30,W-60,Hh-60);g.textAlign="center";g.direction="rtl";
 const ord=F.tot.map((v,i)=>i).sort((a,b)=>F.tot[b]-F.tot[a]);const w=ord[0];
 g.fillStyle="#ffd23f";g.font="bold 64px Lalezar, Tajawal, sans-serif";g.fillText("تفهمني",W/2,130);
 g.fillStyle="#fff";g.font="bold 46px Tajawal, sans-serif";g.fillText("بطل الجلسة",W/2,215);
 g.fillStyle=F.c[w]||"#ffd23f";g.font="bold 84px Lalezar, Tajawal, sans-serif";g.fillText(F.T[w]||"",W/2,320);
 g.fillStyle="#ffd23f";g.font="bold 110px Lalezar, sans-serif";g.direction="ltr";g.fillText(M$(F.tot[w]).replace(/[\u2066\u2069]/g,""),W/2,450);g.direction="rtl";
 g.fillStyle="#cfc4ee";g.font="bold 30px Tajawal, sans-serif";g.fillText("الثروة النهائية",W/2,500);
 const mx=Math.max(1,...F.tot);let y=590;
 ord.forEach((t,k)=>{const c=F.c[t]||"#ffd23f";g.fillStyle="#ffffff12";g.fillRect(90,y,W-180,130);g.fillStyle=c;g.fillRect(W-100,y,10,130);
  g.textAlign="right";g.fillStyle="#fff";g.font="bold 46px Lalezar, Tajawal, sans-serif";g.fillText(`${k+1}. ${F.T[t]||""}`,W-130,y+60);
  g.fillStyle="#0007";g.fillRect(130,y+86,W-260,22);g.fillStyle=c;const bw=(W-260)*Math.max(.02,F.tot[t]/mx);g.fillRect(W-130-bw,y+86,bw,22);
  g.textAlign="left";g.direction="ltr";g.fillStyle="#ffd23f";g.font="bold 50px Lalezar, sans-serif";g.fillText(M$(F.tot[t]).replace(/[\u2066\u2069]/g,""),130,y+62);g.direction="rtl";y+=152});
 g.textAlign="center";g.fillStyle="#9b8fd0";g.font="26px Tajawal, sans-serif";g.fillText(new Date().toLocaleDateString("ar-SA"),W/2,Hh-60);
 cv.toBlob(async bl=>{if(!bl)return;const fn="tafahamni-result.png";try{const f=new File([bl],fn,{type:"image/png"});if(navigator.canShare&&navigator.canShare({files:[f]})&&/Android|iPhone|iPad/i.test(navigator.userAgent)){await navigator.share({files:[f],title:"نتيجة تفهمني"});return}}catch(e){}
  const a=document.createElement("a");a.href=URL.createObjectURL(bl);a.download=fn;document.body.append(a);a.click();setTimeout(()=>{URL.revokeObjectURL(a.href);a.remove()},1500)},"image/png")}
document.addEventListener("click",e=>{if(e.target.closest("[data-fshot]"))finShot()});
const FSHOT=`<button type="button" class="btn ghost" data-fshot>📷 حفظ صورة النتيجة</button>`;
function indFinalHTML(b,T,teams){const tot=(b.tot||[]).slice(0,T.length).map(x=>+x||0);while(tot.length<T.length)tot.push(0);const{ix,rk}=indRank(tot),host=!teams,pl=b.pl||[];window.__tfhFin={tot,T:T.slice(),c:T.map((_,t)=>TC[t])};
 /* r139: التتويج من الرابع للأول، والأغنى يلبس التاج والنظارة السودا فوق شخصيته */
 const tie0=ix.length>1&&tot[ix[0]]===tot[ix[1]];
 const av=(t,win)=>{const x=pl.find(p=>p.t===t);if(!(x&&x.src))return`<i>${esc((T[t]||"?").slice(0,1))}</i>`;const k=(String(x.src).match(/av_([a-z]+)\./)||[])[1]||"",E=(window.TFH_EYES||{})[k]||[50,45,52];
  return`<img src="${esc(x.src)}" alt="">${win&&window.TFH_SHADES?`<i class="ipd-sh" style="left:${E[0]}%;top:${E[1]}%;width:${E[2]}%">${window.TFH_SHADES}</i>`:""}`};
 const D0=ix.length>3?1.1:0,DL={3:D0,2:D0+1.1,1:D0+2.6};
 const step=(t,pos)=>`<div class="ipd-s p${pos}${pos===1&&!tie0?" win":""}" style="--tc:${TC[t]};--d:${DL[pos]||0}s">${pos===1?`<span class="ipd-cr">${CROWN}</span>`:""}<span class="ipd-av">${av(t,pos===1&&!tie0)}</span><b class="ipd-nm">${esc(T[t])}</b><span class="ipd-pt" dir="ltr" data-cu="0|${tot[t]}" data-cd="${Math.round(((DL[pos]||0)+.6)*1000)}">0</span><div class="ipd-blk"><em>${n(rk[t])}</em></div></div>`;
 const top=ix.slice(0,3),order=top.length===2?[top[1],top[0]]:[top[1],top[0],top[2]];
 const tie=ix.length>1&&tot[ix[0]]===tot[ix[1]];
 const rows=(b.res||[]).map((r,i)=>{const g=r.g||[];const mx=Math.max(...T.map((_,t)=>+g[t]||0));return`<tr><td>${n(i+1)}</td><td>${esc(r.t)}</td>${T.map((_,t)=>`<td class="${mx>0&&(+g[t]||0)===mx?"hi":""}" dir="ltr">${G$(+g[t]||0)}</td>`).join("")}</tr>`}).join("");
 return`<div class="apb apb-fin2 ipd" data-n="${ix.length}" data-d1="${DL[1]}" style="--d1:${DL[1]}s;--wc:${tie?"#ffd23f":TC[ix[0]]}"><span class="apk blink" dir="ltr">GAME OVER</span><h2 class="ipd-h" style="--d1:${DL[1]}s"><span class="ipd-h0">مين أغنى لاعب بالبطولة؟</span><span class="ipd-h1">${tie?"تعادل على المركز الأول!":`بطل الجلسة وصاحب أكبر ثروة: <span style="color:${TC[ix[0]]}">${esc(T[ix[0]])}</span>`}</span></h2>
 <div class="ipd-pod">${order.map((t,k)=>step(t,order.length===2?[2,1][k]:[2,1,3][k])).join("")}</div>
 ${ix.length>3?`<div class="ipd-rest">${ix.slice(3).map(t=>`<div style="--tc:${TC[t]};--d:0s"><em>${n(rk[t])}</em><span class="ipd-av sm">${av(t)}</span><b>${esc(T[t])}</b><span dir="ltr">${M$(tot[t])}</span></div>`).join("")}</div>`:""}
 ${b.q?`<div class="rs-q"><span>💬</span> ${esc(b.q)}</div>`:""}
 ${rows?`<table class="rs-tb"><thead><tr><th>#</th><th>اللعبة</th>${T.map((nm,t)=>`<th style="color:${TC[t]}">${esc(nm)}</th>`).join("")}</tr></thead><tbody>${rows}</tbody><tfoot><tr><td></td><td>الثروة النهائية</td>${T.map((_,t)=>`<td dir="ltr">${M$(tot[t])}</td>`).join("")}</tr></tfoot></table>`:""}
 ${host?`<div class="rs-btns">${FSHOT}<button type="button" class="btn" onclick="window.TFH&&TFH.pkReplay&&TFH.pkReplay()">↺ إعادة المسابقة</button><button type="button" class="btn ghost" onclick="window.TFH&&TFH.pkHome&&TFH.pkHome()">🏠 القائمة الرئيسية</button></div>`:`<div class="rs-btns">${FSHOT}<button type="button" class="btn ghost" data-apgot>🏠 القائمة الرئيسية</button></div>`}</div>`}
NET.indRank=indRank;
/* r139: أصوات التتويج: نقرة لكل مركز، طبول قبل الأول، وبعدها احتفال وقصاصات */
setInterval(()=>{const el=document.querySelector(".apov:not([hidden]) .ipd");if(!el||el._fx)return;el._fx=1;const d1=+el.dataset.d1||1.2,nn=+el.dataset.n||3,RMv=matchMedia("(prefers-reduced-motion: reduce)").matches;
 const at=(s,f)=>setTimeout(()=>{if(document.body.contains(el))try{f()}catch(x){}},s*1000);
 if(nn>3)at(0,()=>SFX.bump&&SFX.bump());at(d1-2.6>=0?d1-2.6:0,()=>SFX.pop&&SFX.pop(1));at(d1-1.5,()=>SFX.pop&&SFX.pop(2));at(d1-1.2,()=>SFX.roll&&SFX.roll(1.1));
 at(d1,()=>{SFX.win&&SFX.win();if(!RMv&&window.confetti){window.confetti();setTimeout(()=>window.confetti(),900)}})},300);
function bnHTML(b,teams,nowMs){if(!b)return"";const T=teams||SD().map(teamName);const left=b.until?Math.max(0,Math.ceil((b.until-nowMs)/1000)):0;
 const tc=t=>TC[t]||"#ffd23f";
 if(b.k==="intro"||b.k==="cd")return cinHTML(b);
 if(b.k==="guide"&&X.gguide){const g=guideCard(b);if(g)return g;return`<div class="apb"><h2>${esc(b.t)}</h2>${rdHTML(b)}</div>`}
 if(b.k==="peek"&&X.gguide){const g=guideCard(b);if(g)return g}
 if(b.k==="intro"){const gi=X.gimg?X.gimg(b.gid):"";return`<div class="apb apb-in"><span class="apk">${b.st?`المرحلة ${n(b.st)} من ${n(b.of)}`:"اللعبة الجاية"}${b.mul>1?` · <b style="color:#ff3d86">الجائزة ×${n(b.mul)}</b>`:""}</span>${b.of?`<div class="apdots">${Array.from({length:b.of},(_,i)=>`<i class="${i<b.st-1?"d":i===b.st-1?"c":""}"></i>`).join("")}</div>`:""}${gi?`<img class="apimg" src="${esc(gi)}" alt="">`:""}<h2>${esc(b.t)}</h2><div class="aph"><b>📖 طريقة اللعب</b><p>${esc(b.how)}</p></div>${b.net?`<div class="apc">تبدأ خلال <b dir="ltr" class="apcd">${n(left)}</b></div><div class="apbar"><i style="width:${Math.max(0,Math.min(100,left/15*100))}%"></i></div>`:`<div class="apc">الهوست بيبدأها بعد شوي</div>`}</div>`;}
 if(b.k==="peek"){const gi=X.gimg?X.gimg(b.gid):"";return`<div class="apb apb-in"><span class="apk">الهوست يجهّز اللعبة</span>${gi?`<img class="apimg" src="${esc(gi)}" alt="">`:""}<h2>${esc(b.t)}</h2><div class="aph"><b>📖 طريقة اللعب</b><p>${esc(b.how)}</p></div><div class="apc">استعدوا… تبدأ أول ما يضغط الهوست</div></div>`}
 /* بداية المسابقة: النتيجة صفر مقابل صفر والفريقين بشخصياتهم */
 if(b.k==="start"){const pl=b.pl||[];const one=t=>{const m=pl.filter(x=>x.t===t);return m.length===1&&m[0].nm===T[t]};
  return`<div class="apb apb-start st2"><div class="st2-tt"><span aria-hidden="true">💰</span><h2>اجمعوا الأموال</h2></div>
  <p class="st-zero">الكل يبدأ برصيد <b dir="ltr">$0</b> · اجمع أكبر مبلغ</p>
  <p class="st2-of"><b>${n(b.of||0)}</b> ${(b.of||0)>2&&(b.of||0)<11?"ألعاب":"لعبة"} · الأعلى رصيد في النهاية هو الفائز</p>
  <div class="st-board${T.length>2?" many":""}">${T.map((_,t)=>`<div class="st-tm" style="--tc:${tc(t)};--i:${t}"><b class="st-nm">${esc(T[t])}</b><span class="st-sc" dir="ltr">$0</span><div class="st-pl">${pl.filter(x=>x.t===t).map(x=>`<span class="st-p" style="--ac:${x.c||tc(t)}">${x.src?`<img src="${esc(x.src)}" alt="">`:"<i>?</i>"}${one(t)?"":`<small>${esc(x.nm)}</small>`}</span>`).join("")||`<small class="muted">—</small>`}</div></div>`).join(`<span class="st-vs">VS</span>`)}</div>
  <div class="apc st2-cd"><span>أول لعبة خلال</span><b class="cin-n" dir="ltr" data-until="${b.until||0}">5</b></div></div>`}
 if(b.k==="draw"){/* r114: نظام القرعة الموحد — مجسم زجاجي وكرات، كشف ممثل كل فريق بالتتابع، وبعدين VS */
  const AVS=new Set(["tomato","pickle","potato","donut","fish","crab","olive","eggplant"]);
  const av=p=>AVS.has(p.av)?`<img src="img/ui/av_${p.av}.webp" alt="">`:`<i>${esc((p.nm||"?").slice(0,1))}</i>`;
  const cols=(b.cols||[]).filter(c=>c.ps&&c.ps.length);
  const card=(p,c,k)=>`<div class="udr-c${p.in?" w":""}" data-t="${c.t}" style="--tc:${tc(c.t)}"><span class="udr-av">${av(p)}</span><b>${esc(p.nm)}</b></div>`;
  let bi=0;const balls=cols.map(c=>c.ps.map(p=>{const k=bi++;return`<span class="udr-b${p.in?" w":""}" data-t="${c.t}" style="--tc:${tc(c.t)};--x:${(18+((k*37)%64))}%;--y:${(22+((k*53)%52))}%;--d:${(k*.13)%1}s;--r:${(k*47)%360}deg">${av(p)}</span>`}).join("")).join("");
  const side=(c,ci)=>`<div class="udr-col" data-i="${ci}" style="--tc:${tc(c.t)}"><h4>${esc(T[c.t])}</h4><div class="udr-cs">${c.ps.map(p=>card(p,c)).join("")}</div></div>`;
  const res=cols.map(c=>`<div class="udr-r" style="--tc:${tc(c.t)}">${c.ps.filter(p=>p.in).map(p=>`<div class="udr-rc"><span class="udr-av">${av(p)}</span><b>${esc(p.nm)}</b></div>`).join("")}<small>${esc(T[c.t])}</small></div>`).join(`<span class="udr-vs">VS</span>`);
  return`<div class="udr" data-t0="${b.t0||0}" data-until="${b.until||0}" data-n="${cols.length}" role="status" aria-live="polite">
   <h3 class="udr-t">اختيار ممثلي الفرق</h3><span class="udr-st">${esc(b.t||"")}${b.lb?` · ${esc(b.lb)}`:""}${b.st?` · المرحلة ${n(b.st)} من ${n(b.of)}`:""}</span>
   <div class="udr-stg">${cols[0]?side(cols[0],0):""}<div class="udr-glb"><div class="udr-gl">${balls}</div><i class="udr-ch" aria-hidden="true"></i></div>${cols[1]?side(cols[1],1):""}</div>
   <div class="udr-res">${res}</div>
   <div class="drw-cd">اللعبة تبدأ خلال <b class="cin-n" dir="ltr" data-until="${b.until||0}">10</b></div></div>`}
 if(b.k==="rnd")return rndHTML(b);
 if(b.k==="wait")return`<div class="apb"><span class="apk">نجهز اللعبة</span><h2>${esc(b.t)}</h2><p class="apw">⏳ ${esc(b.msg||"")}</p><p class="muted">تبدأ أول ما يكتمل العدد</p></div>`;
 if(b.k==="res")return rrHTML(b,T);
 if(b.k==="res_old"){const w=b.w,tot=b.tot||[0,0],gain=b.gain||[0,0],bef=[tot[0]-(gain[0]||0),tot[1]-(gain[1]||0)];
  const ld=tot[0]===tot[1]?-1:tot[0]>tot[1]?0:1,wc=ld===0||ld===1?tc(ld):"#ffd23f",rem=Math.max(0,(b.of||0)-(b.st||0)),ref=Math.max(100*(b.of||6),tot[0],tot[1],1);
  return`<div class="apb apb-res3" style="--wc:${wc}"><div class="apconf" aria-hidden="true">${Array.from({length:18},(_,i)=>`<i style="--x:${(i*37)%100}%;--d:${(i%6)*.18}s;--c:${["#ffd23f","#ff3d86","#3ee0ff","#7cf06a",wc][i%5]}"></i>`).join("")}</div>
  <span class="apk" dir="ltr">STAGE ${n(b.st)} / ${n(b.of)} CLEAR!</span><h2>${esc(b.t)}${b.mul>1?` <small>×${n(b.mul)}</small>`:""}</h2>
  <div class="rs-teams">${[0,1].map(t=>`<div class="rs-t${ld===t?" lead":""}" style="--tc:${tc(t)}"><span class="rs-nm">${ld===t?"👑 ":""}${esc(T[t])}</span>
   <div class="rs-gain" dir="ltr">+${n(gain[t]||0)}</div><small class="rs-sub">نقاط هذي اللعبة</small>
   <div class="rs-row"><span>الرصيد السابق</span><b dir="ltr">${n(bef[t])}</b></div>
   <div class="rs-row tot"><span>المجموع الجديد</span><b dir="ltr" data-cu="${bef[t]}|${tot[t]}">${n(bef[t])}</b></div></div>`).join("")}</div>
  ${towersHTML(T,bef,tot,ref,{cup:true})}
  <div class="rs-lead">${ld<0?"🤝 متعادلين حتى الحين":`👑 المتصدر: <b style="color:${wc}">${esc(T[ld])}</b> بفارق <b dir="ltr">${n(Math.abs(tot[0]-tot[1]))}</b>`}</div>
  ${b.q?`<div class="rs-q"><span>💬</span> ${esc(b.q)}</div>`:""}
  <div class="apc">${rem?`باقي <b>${n(rem)}</b> ${rem===1?"لعبة":rem===2?"لعبتين":"ألعاب"} · الجاية: <b>${esc(b.next||"")}</b>`:"خلصت الألعاب! النتيجة النهائية جاية…"}${b.until?` · التالي خلال <b class="cin-n" dir="ltr" data-until="${b.until}"></b>`:""}</div></div>`}
 if(b.k==="final"&&MODE.md==="ind")return indFinalHTML(b,T,teams);
 if(b.k==="final"){window.__tfhFin={tot:(b.tot||[0,0]).slice(0,2),T:T.slice(0,2),c:[TC[0],TC[1]]};const w=b.w,tot=b.tot||[0,0],ref=Math.max(100*((b.res||[]).length||6),tot[0],tot[1],1),host=!teams;
  return`<div class="apb apb-fin2" style="--wc:${w===0||w===1?tc(w):"#ffd23f"}"><div class="fw" aria-hidden="true">${Array.from({length:6},(_,i)=>`<span style="--x:${12+i*15}%;--y:${10+(i%3)*12}%;--d:${(i*.45).toFixed(2)}s;--c:${["#ffd23f","#ff3d86","#3ee0ff","#7cf06a","#ff8a3a","#b04bff"][i]}">${Array.from({length:12},(_,k)=>`<i style="--a:${k*30}deg"></i>`).join("")}</span>`).join("")}</div>
  <span class="apk blink" dir="ltr">GAME OVER</span><h2>${w===0||w===1?`🏆 أبطال المسابقة: <span style="color:${tc(w)}">${esc(T[w])}</span>`:"🤝 تعادل!"}</h2>${(b.pl||[]).length?`<div class="cr-pod">${(b.pl||[]).map((x,i)=>`<span class="cr-p" style="--ac:${x.c||"#ffd23f"};--d:${(i*.15).toFixed(2)}s">${x.src?`<img src="${esc(x.src)}" alt="">`:"<i>?</i>"}<small>${esc(x.nm)}</small></span>`).join("")}</div>`:""}${b.q?`<div class="rs-q"><span>💬</span> ${esc(b.q)}</div>`:""}
  <div class="rs-final">${[0,1].map(t=>`<div style="--tc:${tc(t)}" class="${w===t?"win":""}"><span>${esc(T[t])}</span><b dir="ltr" data-cu="0|${tot[t]}">0</b></div>`).join("")}</div>
  ${towersHTML(T,[0,0],tot,ref,{win:w,final:true})}
  <table class="rs-tb"><thead><tr><th>#</th><th>اللعبة</th><th style="color:${tc(0)}">${esc(T[0])}</th><th style="color:${tc(1)}">${esc(T[1])}</th></tr></thead><tbody>${(b.res||[]).map((r,i)=>{const g=r.g||[0,0];return`<tr><td>${n(i+1)}</td><td>${esc(r.t)}</td><td class="${g[0]>g[1]?"hi":""}" dir="ltr">${G$(g[0])}</td><td class="${g[1]>g[0]?"hi":""}" dir="ltr">${G$(g[1])}</td></tr>`}).join("")}</tbody><tfoot><tr><td></td><td>الثروة النهائية</td><td dir="ltr">${M$(tot[0])}</td><td dir="ltr">${M$(tot[1])}</td></tr></tfoot></table>
  ${host?`<div class="rs-btns">${FSHOT}<button type="button" class="btn" onclick="window.TFH&&TFH.pkReplay&&TFH.pkReplay()">↺ إعادة المسابقة</button><button type="button" class="btn ghost" onclick="window.TFH&&TFH.pkHome&&TFH.pkHome()">🏠 القائمة الرئيسية</button></div>`:`<div class="rs-btns">${FSHOT}<button type="button" class="btn ghost" data-apgot>🏠 القائمة الرئيسية</button></div>`}</div>`}
 return""}
document.addEventListener("click",e=>{const r=e.target.closest("[data-aprd]");if(r){const b=C.view&&C.view.room&&C.view.room.bn;C._rd=b&&b.id8;try{send("got",1)}catch(_){}try{SFX.click&&SFX.click()}catch(_){}atari(660,.08);setTimeout(()=>atari(990,.12),80);r.outerHTML=`<div class="gc-wait">✓ أنت جاهز · ننتظر البقية</div>`;return}
 if(e.target.closest("[data-apforce]")){AP.force=1;return}});
document.addEventListener("click",e=>{const g=e.target.closest("[data-apgot]");if(!g)return;const ov=g.closest(".apov");if(!ov)return;if(ov.id==="apG"){try{send("got",1)}catch(_){}}ov.dataset.closed=ov._key||"1";ov.hidden=true;try{SFX.click&&SFX.click()}catch(_){}});
function bnShow(id,html,closable){let el=document.getElementById(id);if(!html){if(el)el.remove();return}
 if(!el){el=document.createElement("div");el.id=id;el.className="apov";document.body.appendChild(el)}
 const h=html+(closable?`<button type="button" class="apx" aria-label="سكّر">✕</button>`:"");if(el._h!==h){const first=!el._h||el._h.split("data-cu").length!==h.split("data-cu").length||!el.querySelector("[data-cu]");el._h=h;el.innerHTML=h;const x=el.querySelector(".apx");if(x)x.onclick=()=>{el.dataset.closed=el._key||"1";el.hidden=true};
  if(el._cuKey!==(h.match(/STAGE [^<]*/)||[""])[0]){el._cuKey=(h.match(/STAGE [^<]*/)||[""])[0];el.querySelectorAll("[data-cu]").forEach(e=>{const[a0,b0]=e.dataset.cu.split("|").map(Number);if(a0===b0)return;const t0=Date.now();const f=()=>{const k=Math.min(1,(Date.now()-t0)/1400);e.textContent=M$(Math.round(a0+(b0-a0)*(1-Math.pow(1-k,3))));if(k<1)setTimeout(f,30)};setTimeout(f,+e.dataset.cd||700)})}else el.querySelectorAll("[data-cu]").forEach(e=>{e.textContent=M$(e.dataset.cu.split("|")[1])})}}
/* قرعة المواجهة: كل عجلة تاخذ دورها (السهم يلف ويوقف على المختار)، كلها على ساعة الهوست عشان الكل يشوف نفس اللحظة */
/* ===== r82: إعلان الجولة + عجلة المضاعفات =====
   الهوست يقرر المضاعف ويحفظه قبل ما يبدأ المشهد، والمشهد كله محسوب من t0 بساعة الهوست:
   كل الأجهزة تشوف نفس الدوران ونفس النتيجة، واللي يحدّث الصفحة يرجع على نفس اللحظة. */
/* r90: عرض الأموال (التسعيرة نفسها في index.html → TFH_MONEY) */
const M$=v=>{const T=window.TFH_MONEY;return T?T.fmt(v):String(Math.round(+v||0))};
const G$=v=>{const T=window.TFH_MONEY;return T?T.gain(v):((+v>0?"+":"")+Math.round(+v||0))};
const PZL=(gid,m)=>{const T=window.TFH_MONEY;return T&&gid?T.label(gid,m||1):""};
const RND_ORD=["الأولى","الثانية","الثالثة","الرابعة","الخامسة","السادسة","السابعة","الثامنة","التاسعة","العاشرة","الحادية عشرة","الثانية عشرة"];
const RND_COL={1:"#2f7bff",2:"#22c55e",3:"#a855f7",4:"#f5b70a"};
const RND_SAY={1:"جائزة عادية.. ورّونا لعبكم!",2:"الجائزة دبل!",3:"ثلاث أضعاف الجائزة!",4:"أربعة أضعاف! ممكن تقلب الترتيب كله!"};
function rndHTML(b){const st=b.st||1,of=Math.max(b.of||st,st),left=of-st,last=st>=of,pre=of-st===1&&of>2;
 const lab=last?"جولة الحسم":pre?"اشتداد المنافسة":st===1?"انطلاقة المنافسة":"استمرار التحدي";
 const sub=last?"آخر فرصة لتغيير الترتيب!":pre?"باقي جولتين.. وكل شي ممكن يتغير!":left>0?`باقي ${left===1?"جولة وحدة":left===2?"جولتين":n(left)+" جولات"} على التتويج`:"";
 const segs=b.segs||[];let wheel="";
 if(segs.length){let a=0;const grad=[],lbl=[];segs.forEach((s,i)=>{const a2=a+s.d;grad.push(`${RND_COL[s.m]} ${a.toFixed(2)}deg ${a2.toFixed(2)}deg`);const mid=(a+a2)/2;if(s.d>=10)lbl.push(`<span class="rw-l${s.d<22?" sm":""}" style="--a:${mid.toFixed(2)}deg">×${n(s.m)}</span>`);a=a2});
  const bul=Array.from({length:24},(_,i)=>`<i style="--a:${i*15}deg"></i>`).join("");
  wheel=`<div class="rw"><h3 class="rw-q">كم بتصير الجائزة؟</h3>${PZL(b.gid)?`<p class="rw-pz">الجائزة الأساسية: <b>${esc(PZL(b.gid))}</b></p>`:""}<div class="rw-box"><div class="rw-bul">${bul}</div><div class="rw-d" style="background:conic-gradient(${grad.join(",")})">${segs.map((s,i)=>"").join("")}${lbl.join("")}<b class="rw-hub">×</b></div><div class="rw-ptr" aria-hidden="true"></div></div><div class="rw-leg">${[1,2,3,4].map(m=>{const pc=segs.filter(s=>s.m===m).reduce((x,s)=>x+s.d,0)/3.6;return pc>0?`<span style="--mc:${RND_COL[m]}"><i></i><b dir="ltr">×${n(m)}</b><small dir="ltr">${n(Math.round(pc))}%</small></span>`:""}).join("")}</div></div>`}
 const pz0=PZL(b.gid,1),pz1=PZL(b.gid,b.m||1);
 const big=`<div class="rw-big" style="--mc:${RND_COL[b.m||1]}"><b dir="ltr">×${n(b.m||1)}</b><span>${esc(b.fixed?"جائزة هالجولة مضاعفة":RND_SAY[b.m||1])}</span>${pz0?`<div class="rw-pzx"><span><small>الجائزة الأساسية</small><b>${esc(pz0)}</b></span><i aria-hidden="true">«</i><span class="hi"><small>الجائزة بعد المضاعف</small><b>${esc(pz1)}</b></span></div>`:""}</div>`;
 return`<div class="rnd${last?" fin":pre?" pre":""}${segs.length?" hasw":""}" data-t0="${b.t0||0}" data-until="${b.until||0}" data-it="${b.it||2200}" data-sp="${b.sp||0}" data-rot="${(b.rot||0).toFixed(2)}" data-m="${b.m||1}" role="status" aria-live="polite">
  <div class="rnd-cur l" aria-hidden="true"></div><div class="rnd-cur r" aria-hidden="true"></div><div class="rnd-flash" aria-hidden="true"></div><div class="rnd-beam l" aria-hidden="true"></div><div class="rnd-beam r" aria-hidden="true"></div>
  <div class="rnd-in"><span class="rnd-logo">تفهمني</span><h2>${last?"جولة الحسم":`الجولة ${RND_ORD[st-1]||n(st)}`}</h2><div class="rnd-of" dir="ltr">${n(st)} / ${n(of)}</div><p class="rnd-lab">${esc(lab)}</p>${sub?`<p class="rnd-sub">${esc(sub)}</p>`:""}${b.t?`<p class="rnd-g">اللعبة القادمة: <b>${esc(b.t)}</b></p>`:""}${PZL(b.gid)?`<p class="rnd-pz"><small>جائزة قدرها</small><b>${esc(PZL(b.gid))}</b></p>`:""}</div>
  ${wheel}${(segs.length||b.fixed)?big:""}</div>`}
/* ===== r83: نتيجة الجولة + لوحة الترتيب المتحركة =====
   كل شي محسوب من t0 بساعة الهوست: العدادات والضرب وتبديل المراكز يصير بنفس اللحظة عند الكل،
   والنقاط نفسها محسوبة ومحفوظة عند الهوست قبل ما يبدأ العرض (العرض ما يحسب شي). */
const RR={A:1600,B0:1800,B1:2800,BM:3100,B2:3500,B3:4500,C:6000,C1:6700,C2:7900,C3:8300,C4:9000};
function rrRows(b,T){const tot=b.tot||[],gain=b.gain||[],m=b.mul||1,pl=b.pl||[];
 return T.map((nm,t)=>{const g=+gain[t]||0,to=+tot[t]||0;return{nm,c:TC[t]||"#ffd23f",pl:pl.filter(p=>p.t===t).slice(0,4),prev:to-g,gain:g,base:Math.round(g/m),tot:to}})}
function rrAv(p,sz){return`<span class="rr-av" style="--ac:${p.c||"#22e6ff"};--sz:${sz}px">${p.src?`<img src="${esc(p.src)}" alt="">`:`<i>${esc((p.nm||"?").slice(0,1))}</i>`}</span>`}
function r0gap(rows,l,tie){if(tie)return`<p class="rr-t2s">🤝 الفريقين متعادلين!</p>`;const o=rows[1-l];return`<p class="rr-t2s">${esc(rows[l].nm)} متقدم بفارق <b dir="ltr">${M$(rows[l].tot-o.tot)}</b> · حصة كل لاعب من مكسب فريقه تحت اسمه</p>`}
/* r114: فائز الجولة (أعلى مكسب بهالجولة) — منفصل عن المتصدر بالثروة */
function rrWin(rows){const mx=Math.max(0,...rows.map(r=>r.gain));if(mx<=0)return`<div class="rr-win none"><small>ما أحد كسب بهالجولة</small></div>`;const W=rows.filter(r=>r.gain===mx);
 return`<div class="rr-win"><span class="rr-wk">${W.length>1?"فائزين الجولة":"فائز الجولة"}</span><div class="rr-wp">${W.map(r=>`<div class="rr-wc" style="--tc:${r.c}">${r.pl.slice(0,2).map(p=>rrAv(p,74)).join("")||rrAv({nm:r.nm,c:r.c},74)}<b>${esc(r.nm)}</b><em dir="ltr">${G$(r.gain)}</em></div>`).join("")}</div></div>`}
function rrHTML(b,T){const rows=rrRows(b,T),m=b.mul||1,N=rows.length,MC={1:"#2f7bff",2:"#22c55e",3:"#a855f7",4:"#f5b70a"}[m]||"#2f7bff";
 const prevOrd=rows.map((r,i)=>i).sort((a,c)=>rows[c].prev-rows[a].prev||a-c),newOrd=rows.map((r,i)=>i).sort((a,c)=>rows[c].tot-rows[a].tot||a-c);
 /* r139: الأرصدة تتحدث لاعب بعد لاعب (مو كلها مرة وحدة) */const rs=i=>RR.C1+prevOrd.indexOf(i)*250;
 const ref=Math.max(1,...rows.map(r=>r.tot));const lead0=prevOrd[0],lead1=newOrd[0],tie=N>1&&rows[newOrd[0]].tot===rows[newOrd[1]].tot;
 const gap=N>1?rows[newOrd[0]].tot-rows[newOrd[1]].tot:0;
 const say=tie?"تعادل في الصدارة! المنافسة ما انتهت":rows.some(r=>r.prev>0)&&lead0!==lead1&&rows[lead0].prev!==rows[lead1].prev?`عندنا متصدر جديد: ${rows[lead1].nm}!`:N>1&&gap>0&&gap<=50?`الفرق بين الأول والثاني ${M$(gap)} بس!`:"المنافسة ما انتهت!";
 const mvp=b.mvp?`<p class="rr-mvp">نجم الجولة: <b>${esc(b.mvp)}</b></p>`:"";
 const gi=X.gimg?X.gimg(b.gid):"";
 /* r91: بطاقة المتصدر (البطاقة البنكية): دايم لصاحب أعلى رصيد، مو للي يشوف الشاشة */
 const L=rows[lead1],bank=`<div class="rr-bank${tie?" tie":""}" style="--tc:${L.c}"><i class="rr-bk-nfc" aria-hidden="true"></i><i class="rr-bk-chip" aria-hidden="true"></i>
  <div class="rr-bk-av"><span class="rr-bk-cr" aria-hidden="true">${CROWN}</span>${L.pl.slice(0,2).map(p=>rrAv(p,92)).join("")||rrAv({nm:L.nm,c:L.c},92)}</div>
  <span class="rr-bk-t">${tie?"تعادل في الصدارة":"المتصدر حاليًا"}</span><b class="rr-bk-nm">${tie?"تعادل في الصدارة":esc(L.nm)}</b><small class="rr-bk-k">إجمالي الرصيد</small>
  <b class="rr-bk-v" dir="ltr" data-cnt="${L.prev}|${L.tot}|${RR.C1}|${RR.C2}">${M$(L.prev)}</b>
  ${L.gain?`<span class="rr-bk-g" dir="ltr">${G$(L.gain)} <i aria-hidden="true">▲</i></span>`:""}
  <div class="rr-bk-prev"><span>الرصيد السابق</span><b dir="ltr">${M$(L.prev)}</b></div></div>`;
 /* r96: وضع الفرق: لوحتين كبار للفريقين وتحت كل فريق لاعبينه وحصة كل واحد من مكسب الجولة */
 const TEAM=MODE.md!=="ind"&&N===2;const tm2=TEAM?`<div class="rr-t2">${rows.map((r,i)=>{const L1=!tie&&i===lead1,k=r.pl.length||1,sh=Math.round(r.gain/k);return`<div class="rr-t2c${L1?" lead":""}" style="--tc:${r.c}">${L1?`<span class="rr-t2cr" aria-hidden="true">${CROWN}</span>`:""}<b class="rr-t2n">${esc(r.nm)}</b>
  <b class="rr-t2v" dir="ltr" data-cnt="${r.prev}|${r.tot}|${RR.C1}|${RR.C2}">${M$(r.prev)}</b><span class="rr-t2g" dir="ltr">${G$(r.gain)}</span>
  <div class="rr-t2p">${r.pl.map(p=>`<span class="rr-t2m">${rrAv(p,58)}<small>${esc(p.nm)}</small><em dir="ltr">${G$(sh)}</em></span>`).join("")}</div></div>`}).join("")}</div>${r0gap(rows,lead1,tie)}`:"";
 return`<div class="rr${b.tb?" tb":""}${TEAM?" t2":""}" data-t0="${b.t0||0}" data-m="${m}" data-po="${prevOrd.join(",")}" data-no="${newOrd.join(",")}" style="--mc:${MC}" role="status" aria-live="polite">
 <div class="rnd-beam l" aria-hidden="true"></div><div class="rnd-beam r" aria-hidden="true"></div>
 <div class="rr-a"><span class="rr-k">${b.tb?"جولة فاصلة":`نتائج الجولة ${n(b.st||1)} من ${n(b.of||1)}`}</span><h2>انتهت الجولة!</h2>${gi?`<img class="rr-gi" src="${esc(gi)}" alt="">`:""}<p class="rr-gt">${esc(b.t||"")}</p>${rrWin(rows)}</div>
 <div class="rr-b"><span class="rr-k">${esc(b.t||"")} · ${b.tb?"جولة فاصلة":`الجولة ${n(b.st||1)} من ${n(b.of||1)}`}</span>
  <div class="rr-cards">${rows.map((r,i)=>`<div class="rr-card" style="--tc:${r.c}"><div class="rr-who">${r.pl.map(p=>rrAv(p,44)).join("")||rrAv({nm:r.nm,c:r.c},44)}<b>${esc(r.nm)}</b></div>
   <div class="rr-calc"><div class="rr-c1"><small>الجائزة الأساسية</small><b dir="ltr" data-cnt="0|${r.base}|${RR.B0}|${RR.B1}">0</b></div><div class="rr-x" dir="ltr">×${n(m)}</div><div class="rr-c2"><small>المكتسب</small><b dir="ltr" data-cnt="${r.base}|${r.gain}|${RR.B2}|${RR.B3}">${G$(r.base)}</b></div></div></div>`).join("")}</div>
  <p class="rr-mt">${m>1?`المضاعف ×${n(m)} طبّق على جائزة هالجولة بس`:"جولة عادية بدون مضاعف"}</p>${mvp}</div>
 <div class="rr-c"><span class="rr-k">تحديث الأرصدة</span><h3>${b.tb?"بعد الجولة الفاصلة":`بعد الجولة ${RND_ORD[(b.st||1)-1]||n(b.st||1)}`}</h3>${b.tb?"":`<span class="rr-of">\u2066${n(b.st||1)} / ${n(b.of||1)}\u2069</span>`}
  ${tm2}<div class="rr-grid"${TEAM?" hidden":""}>${bank}<div class="rr-tbl"><div class="rr-hd" aria-hidden="true"><span class="h-rk">#</span><span class="h-nm">${MODE.md==="ind"?"اللاعب":"الفريق"}</span><span class="h-bf">قبل الجولة</span><span class="h-g">التغيير</span><span class="h-pt">بعد الجولة</span></div><div class="rr-lb" style="--n:${N}">${rows.map((r,i)=>`<div class="rr-row" data-i="${i}" data-v="${r.tot}" data-s="${rs(i)}" data-g="${r.gain}" style="--tc:${r.c}"><span class="rr-rk"></span><span class="rr-cr" aria-hidden="true"><svg viewBox="0 0 24 18"><path d="M2 16h20l1-11-6 5-5-8-5 8-6-5z" fill="#ffd23f" stroke="#7a4a00" stroke-width="1.4" stroke-linejoin="round"/></svg></span>
   <span class="rr-avs">${r.pl.slice(0,3).map(p=>rrAv(p,40)).join("")||rrAv({nm:r.nm,c:r.c},40)}</span><b class="rr-nm">${esc(r.nm)}<small class="rr-pv" dir="ltr">السابق ${M$(r.prev)}</small></b>
   <span class="rr-bar"><i data-w0="${(r.prev/ref*100).toFixed(1)}" data-w1="${(r.tot/ref*100).toFixed(1)}"></i></span>
   <span class="rr-bf" dir="ltr">${M$(r.prev)}</span><em class="rr-g${r.gain<0?" neg":r.gain?"":" z"}" dir="ltr">${G$(r.gain)}</em><i class="rr-ar" aria-hidden="true">←</i><b class="rr-pt" dir="ltr" data-cnt="${r.prev}|${r.tot}|${rs(i)}|${rs(i)+800}">${M$(r.prev)}</b><span class="rr-mv"></span>
   <small class="rr-gap">${r.tot===rows[lead1].tot?"المتصدر":`خلف الأول بـ ${M$(rows[lead1].tot-r.tot)}`}</small></div>`).join("")}</div></div></div>
  <p class="rr-say">${esc(say)}</p>${b.q?`<p class="rr-q">${esc(b.q)}</p>`:""}
  ${b.nx?`<div class="rr-nx">${b.nx.src?`<img src="${esc(b.nx.src)}" alt="">`:""}<span>الجولة الجاية: <b>${esc(b.nx.t||"")}</b> خلال <b class="cin-n" dir="ltr" data-until="${b.nx.until||0}"></b></span></div>`:RT.role==="host"&&!b.tb?`<button type="button" class="rr-go" data-rrgo>${(b.st||0)>=(b.of||0)?"🏆 للتتويج":"متابعة الجولة التالية ▶"}</button>`:`<p class="rr-wait">${(b.st||0)>=(b.of||0)?"خلصت الجولات… التتويج قريب":"الهوست يجهّز الجولة الجاية"}</p>`}</div></div>`}
function rrFrame(){const el=document.querySelector(".apov:not([hidden]) .rr");if(!el){rrFrame.on=0;return}requestAnimationFrame(rrFrame);
 const t=(RT.role==="host"?Date.now():hnow())-(+el.dataset.t0||0);
 const ph=t<RR.A?"a":t<RR.C?"b":"c";if(el._ph!==ph){const first=!el._ph;el._ph=ph;el.dataset.ph=ph;if(!first)try{ph==="b"?(SFX.stage&&SFX.stage()):ph==="c"?(SFX.open&&SFX.open()):0}catch(x){}else if(ph==="a")try{SFX.lock&&SFX.lock()}catch(x){}}
 el.querySelectorAll("[data-cnt]").forEach(e=>{const[a,b2,s,f]=e.dataset.cnt.split("|").map(Number),k=Math.max(0,Math.min(1,(t-s)/(f-s))),v=Math.round(a+(b2-a)*(1-Math.pow(1-k,3)));const pre=e.closest(".rr-c2")&&v>0?"+":"";const tx=pre+M$(v);if(e.textContent!==tx){e.textContent=tx;if(k>0&&k<1&&Math.random()<.25)try{SFX.tick&&SFX.tick()}catch(x){}}});
 if(t>=RR.BM&&!el._bm){el._bm=1;el.classList.add("bm");try{(+el.dataset.m>=3?SFX.x2:SFX.bump)&&(+el.dataset.m>=3?SFX.x2():SFX.bump())}catch(x){}}
 if(t>=RR.B3&&!el._b3){el._b3=1;el.classList.add("b3");try{SFX.coin&&SFX.coin()}catch(x){}}
 /* لوحة الترتيب: تبدأ بترتيب الجولة اللي قبل، وبعدين تتبدّل المراكز */
 const po=el.dataset.po.split(",").map(Number),no=el.dataset.no.split(",").map(Number),moved=t>=RR.C3,ord=moved?no:po;
 el.querySelectorAll(".rr-row").forEach(r=>{const i=+r.dataset.i,pos=ord.indexOf(i),was=po.indexOf(i),now2=no.indexOf(i);
  r.style.setProperty("--pos",pos);{const tv=+r.dataset.v;let rk=pos+1;if(moved){const vals=no.map(j=>+el.querySelector(`.rr-row[data-i="${j}"]`).dataset.v);rk=1+vals.filter(v=>v>tv).length}r.querySelector(".rr-rk").textContent=n(rk)}
  const rs0=+r.dataset.s||RR.C1;r.classList.toggle("g",t>=rs0);r.classList.toggle("lead",pos===0&&moved);
  if(t>=rs0&&!r._snd){r._snd=1;const g=+r.dataset.g||0;r.classList.add(g<0?"gdn":g>0?"gup":"gz");if(t-rs0<600)try{g>0?(SFX.coin&&SFX.coin()):g<0?(SFX.blkDn&&SFX.blkDn()):0}catch(x){}}
  const bar=r.querySelector(".rr-bar i"),k=Math.max(0,Math.min(1,(t-rs0)/800));bar.style.width=(+bar.dataset.w0+(+bar.dataset.w1-+bar.dataset.w0)*(1-Math.pow(1-k,3))).toFixed(1)+"%";
  const mv=r.querySelector(".rr-mv"),d=was-now2,tx=moved&&d?`${d>0?"▲":"▼"} ${n(Math.abs(d))}`:"";if(mv.textContent!==tx){mv.textContent=tx;mv.className="rr-mv"+(d>0?" rr-up":d<0?" rr-dn":"")}});
 if(moved&&!el._mv){el._mv=1;el.classList.add("mv");try{po.join()!==no.join()?(SFX.win&&SFX.win()):(SFX.ok&&SFX.ok())}catch(x){}}
 el.classList.toggle("say",t>=RR.C4)}
setInterval(()=>{if(!rrFrame.on&&document.querySelector(".apov:not([hidden]) .rr")){rrFrame.on=1;requestAnimationFrame(rrFrame)}},150);
function rndFrame(){const el=document.querySelector(".apov:not([hidden]) .rnd");if(!el){rndFrame.on=0;return}requestAnimationFrame(rndFrame);
 const t=(RT.role==="host"?Date.now():hnow())-(+el.dataset.t0||0),IT=+el.dataset.it||2200,SP=+el.dataset.sp||0,m=+el.dataset.m||1;
 const ph=t<IT?"in":!el.classList.contains("hasw")?(el.querySelector(".rw-big")&&t>=IT?"big":"in"):t<IT+500?"wz":t<IT+500+SP?"spin":"big";
 if(el._ph!==ph){el._ph=ph;el.dataset.ph=ph;try{if(ph==="in"){el.classList.contains("fin")?(SFX.heart&&SFX.heart()):(SFX.stage&&SFX.stage())}if(ph==="big"){m>=4?(SFX.win&&SFX.win()):m>=2?(SFX.x2&&SFX.x2()):(SFX.coin&&SFX.coin())}}catch(x){}}
 const d=el.querySelector(".rw-d");if(!d)return;const R=+el.dataset.rot||0;
 const e=Math.max(0,Math.min(1,(t-IT-500)/Math.max(1,SP))),k=1-Math.pow(1-e,3.6),ang=R*k;d.style.transform=`rotate(${ang.toFixed(2)}deg)`;
 /* تكتكة مع كل قسم يعدي المؤشر */
 const sl=Math.floor(((ang%360)+360)%360/15);if(ph==="spin"&&el._sl!==sl){el._sl=sl;try{SFX.tick&&SFX.tick()}catch(x){}}
 el.querySelectorAll(".rw-bul i").forEach((b,i)=>b.classList.toggle("on",ph==="spin"?((i+Math.floor(t/90))%3===0):ph==="big"?((Math.floor(t/250)+i)%2===0):(i%2===0)))}
setInterval(()=>{if(!rndFrame.on&&document.querySelector(".apov:not([hidden]) .rnd")){rndFrame.on=1;requestAnimationFrame(rndFrame)}},150);
function drwFrame(){const el=document.querySelector(".apov:not([hidden]) .udr");if(!el){drwFrame.on=0;return}requestAnimationFrame(drwFrame);
 const t=(RT.role==="host"?Date.now():hnow())-(+el.dataset.t0||0),n=+el.dataset.n||1,R0=4000,STEP=1400,RES=R0+n*STEP+700;
 const ph=t<600?"in":t<R0?"mix":t<RES?"rev":"res";if(el._ph!==ph){const o=el._ph;el._ph=ph;el.dataset.ph=ph;if(o)try{if(ph==="mix")SFX.roll&&SFX.roll(3);if(ph==="res"){SFX.bump&&SFX.bump();SFX.sparkle&&SFX.sparkle()}}catch(x){}}
 for(let i=0;i<n;i++){const on=t>=R0+i*STEP;const col=el.querySelector(`.udr-col[data-i="${i}"]`);if(!col||!!col._on===on)continue;col._on=on;col.classList.toggle("done",on);
  const tt=col.querySelector(".udr-c")?col.querySelector(".udr-c").dataset.t:null;el.querySelectorAll(`.udr-b.w[data-t="${tt}"]`).forEach(b=>b.classList.toggle("out",on));
  if(on&&t-(R0+i*STEP)<800)try{SFX.coin&&SFX.coin()}catch(x){}}}
setInterval(()=>{if(!drwFrame.on&&document.querySelector(".apov:not([hidden]) .udr")){drwFrame.on=1;requestAnimationFrame(drwFrame)}},200);
setInterval(()=>{
 /* players follow the host: opening a game page (outside an automatic session) shows that game to everyone */
 if(RT.role==="host"&&H.sv&&!H.sv.game&&!H.pend&&!apOn()&&!(H.bn&&(H.bn.k==="intro"||H.bn.k==="draw"||H.bn.k==="rnd"||H.bn.k==="wait"||H.bn.k==="guide"||H.bn.k==="cd"||H.bn.k==="res"||H.bn.k==="final"||H.bn.k==="start"))){const id=curSec();
  if(id&&!(H.bn&&H.bn.k==="peek"&&H.bn.gid===id)){const m=NET.games[id];NET.setBanner({k:"peek",gid:id,t:m.title,how:clip(stripTags(m.how),600)})}
  else if(!id&&H.bn&&H.bn.k==="peek")NET.setBanner(null)}
 /* host: intro/wait banners (stage results and the final page already have their own host screens) */
 if(RT.role==="host"&&H.sv){const b=H.bn;let sh=false;try{sh=!!(window.SHOW&&b&&(b.k==="final"||(b.k==="res"&&document.querySelector(".srov")))&&SHOW.sync(b,[teamName(0),teamName(1)],Date.now(),"host",null))}catch(e){}if(!sh)try{window.SHOW&&SHOW.active()&&SHOW.sync(null)}catch(e){}
  const show=!sh&&b&&(b.k==="intro"||b.k==="rnd"||b.k==="draw"||b.k==="guide"||b.k==="cd"||b.k==="wait"||b.k==="final"||(b.k==="res"&&document.querySelector(".srov")));const el=document.getElementById("apH");
  if(show){bnShow("apH",bnHTML(b,null,Date.now()),true);const e2=document.getElementById("apH");if(e2._key!==b.id8){e2._key=b.id8;e2.hidden=false}else if(e2.dataset.closed===b.id8)e2.hidden=true}else if(el)el.remove()}
 try{cinTick(RT.role==="host"?Date.now():hnow())}catch(e){}
 /* players */
 if(RT.role!=="host"&&C.view&&C.view.room){const b=C.view.room.bn;const el=document.getElementById("apP");
  /* شاشة النتائج والتتويج السينمائية (js/show.js) */
  let sh=false;if(b&&location.hash==="#live"&&(b.k==="res"||b.k==="final"))try{sh=!!(window.SHOW&&SHOW.sync(b,C.view.room.teams,hnow(),"player",C.view.me))}catch(e){}
  if(!sh)try{window.SHOW&&SHOW.active()&&SHOW.sync(null)}catch(e){}
  if(sh){if(el)el.remove()}else if(b&&location.hash==="#live"){bnShow("apP",bnHTML(b,C.view.room.teams,hnow()),b.k==="final");const e2=document.getElementById("apP");if(e2._key!==b.id8){e2._key=b.id8;e2.hidden=false;try{SFX.stage&&SFX.stage()}catch(e){}}else if(e2.dataset.closed===b.id8)e2.hidden=true}
  else if(el)el.remove()}},500);
})();
