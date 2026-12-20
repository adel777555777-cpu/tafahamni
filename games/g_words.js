/* =====================================================================
   خمّن الكلمة (على أجهزة اللاعبين) — 2 ضد 2
   في كل فريق واصف ومخمّن. الكلمة نفسها للفريقين وتطلع للواصفين بس على جوالاتهم.
   الفريق اللي عليه الدور يختار الصعوبة، واصفه يكتب تلميحة، ومخمّنه يكتب تخمينه.
   إذا غلط ينتقل الدور للفريق الثاني ويضيف واصفهم تلميحة. أول فريق يعرفها ياخذ النقاط.
   ===================================================================== */
(function(){
"use strict";
/* r102: المبالغ بالدولار */
const M$=p=>{const T=window.TFH_MONEY;const r=T?T.rate("words"):1;const v=Math.round(Math.abs(+p||0)*r);return T?T.fmt(v):String(v)};
const N=window.NET,X=window.TFH;if(!N||!X)return;
const {esc,n,TC,teamName}=N;
const LVL=[["easy","سهلة",10],["mid","متوسطة",25],["hard","صعبة",50]];
const shuffle=a=>{a=a.slice();for(let i=a.length-1;i>0;i--){const j=Math.floor(Math.random()*(i+1));[a[i],a[j]]=[a[j],a[i]]}return a};
const nz=x=>String(x||"").trim().toLowerCase().replace(/[ً-ْـ]/g,"").replace(/[أإآٱ]/g,"ا").replace(/ة/g,"ه").replace(/ى/g,"ي").replace(/[^\p{L}\p{N} ]/gu," ").split(/\s+/).filter(Boolean).map(w=>w.replace(/^ال(?=..)/,"")).join(" ");
function lev(a,b){if(a===b)return 0;const m=a.length,k=b.length;if(!m||!k)return m||k;let p=[...Array(k+1).keys()];for(let i=1;i<=m;i++){const c=[i];for(let j=1;j<=k;j++)c[j]=Math.min(p[j]+1,c[j-1]+1,p[j-1]+(a[i-1]===b[j-1]?0:1));p=c}return p[k]}
const same=(g,w)=>{g=nz(g);w=nz(w);return !!g&&(g===w||(w.length>=5&&lev(g,w)<=1))};
const WB=()=>X.WB||{easy:[],mid:[],hard:[]};
function roles(G,t){const p=G.pl[t];const k=G.wi%2;return{d:p[k%p.length],g:p[(k+1)%p.length]}}
function newWord(G,ctx){G.ph="pick";G.lv=null;G.word="";G.hints=[];G.gs=[];G.won=0;G.turn=(G.first+G.wi)%2;G.pickAt=ctx.now()}
N.reg({
 id:"words",title:"خمّن الكلمة",
 how:"اثنين ضد اثنين. في كل فريق <b>واصف</b> و<b>مخمّن</b>، والأدوار تتبدل كل كلمة. الكلمة نفسها للفريقين وتطلع <b>للواصفين بس</b> على جوالاتهم. الفريق اللي عليه الدور يختار الصعوبة: سهلة $10، متوسطة $25، صعبة $50. الواصف يكتب <b>تلميحة وحدة</b> تطلع للكل، ومخمّن فريقه يكتب تخمينه. إذا غلط ينتقل الدور للفريق الثاني ويضيف واصفهم تلميحة. أول فريق يعرفها ياخذ النقاط.",
 defaults:()=>({n:6}),
 setupHTML(o){return`<div class="nx-opts"><b>عدد الكلمات</b><div class="seg2">${[4,6,8,10].map(v=>`<button type="button" data-nx="opt" data-k="n" data-v="${v}" aria-pressed="${String(o.n)===String(v)}">${n(v)} كلمات</button>`).join("")}</div></div>`},
 check(ctx){for(const t of [0,1])if(ctx.team(t).length<2)return`${teamName(t)} يحتاج لاعبين اثنين على الأقل`;return""},
 init(ctx,o){const G={pl:[0,1].map(t=>ctx.team(t).slice(0,2).map(p=>p.pid)),N:[4,6,8,10].includes(+o.n)?+o.n:6,wi:0,first:Math.random()<.5?0:1,sc:[0,0],decks:{easy:shuffle(WB().easy),mid:shuffle(WB().mid),hard:shuffle(WB().hard)},gid:N.rid(6)};newWord(G,ctx);return G},
 view(G,who,ctx){const host=who.role==="host";const me=who.pid;
  const R=[0,1].map(t=>roles(G,t));const myT=who.role==="player"?who.side:null;const isD=myT!=null&&R[myT].d===me,isG=myT!=null&&R[myT].g===me;
  const v={ph:G.ph,wi:G.wi,N:G.N,turn:G.turn,lv:G.lv,sc:G.sc.slice(),hints:G.hints.slice(),gs:G.gs.slice(-6),won:G.won,
   roles:[0,1].map(t=>({d:ctx.pname(R[t].d),g:ctx.pname(R[t].g)})),isD,isG,myT,last:G.wi>=G.N-1};
  if((isD||host||G.ph==="res")&&G.word)v.word=G.word;
  v.canPick=G.ph==="pick"&&isD&&myT===G.turn;v.canHint=G.ph==="hint"&&isD&&myT===G.turn;v.canGuess=G.ph==="guess"&&isG&&myT===G.turn;
  if(G.ph==="over")v.final=true;
  if(host){v.secret=G.word?`<p>الكلمة: <b>${esc(G.word)}</b></p>`:"";
   const cur=R[G.turn];v.status=[{pid:cur.d,sd:G.turn,r:"الواصف",x:G.ph==="hint"?"يكتب تلميحة…":G.ph==="pick"?"يختار الصعوبة…":"",now:G.ph==="hint"||G.ph==="pick"},{pid:cur.g,sd:G.turn,r:"المخمّن",x:G.ph==="guess"?"يخمّن…":"",now:G.ph==="guess"}];
   v.ctl=G.ph==="res"?[{c:"next",t:v.last?"🏁 اعرض النتيجة النهائية":"⏭ الكلمة التالية"}]:G.ph==="guess"?[{c:"right",t:"✓ احسب آخر تخمين صح",ghost:true,off:!G.gs.length},{c:"pass",t:"⏭ انقل الدور",ghost:true}]:G.ph==="hint"?[{c:"pass",t:"⏭ انقل الدور",ghost:true}]:[]}
  return v},
 act(G,who,a,d,ctx){const t=who.side;if(t!==0&&t!==1)return"المتفرج يشاهد بس";if(t!==G.turn)return"مو دور فريقك";const R=roles(G,t);
  if(a==="lv"){if(G.ph!=="pick")return"";if(R.d!==who.pid)return"الواصف يختار الصعوبة";const L=LVL.find(x=>x[0]===d);if(!L)return"";pick(G,ctx,L[0]);return true}
  if(a==="hint"){if(G.ph!=="hint")return"انتظر دورك";if(R.d!==who.pid)return"الواصف بس يكتب التلميحة";const x=String(d||"").trim().slice(0,60);if(!x)return"اكتب تلميحة";
   if(nz(x).includes(nz(G.word))||nz(G.word).split(" ").some(w=>w.length>2&&nz(x).split(" ").includes(w)))return"ممنوع تكتب الكلمة نفسها 😅";
   G.hints.push({t,x,nm:who.name});G.ph="guess";return true}
  if(a==="guess"){if(G.ph!=="guess")return"انتظر التلميحة";if(R.g!==who.pid)return"المخمّن بس يخمّن";const x=String(d||"").trim().slice(0,40);if(!x)return"";
   const ok=same(x,G.word);G.gs.push({t,x,nm:who.name,ok});if(ok)win(G,ctx,t);else wrong(G,ctx);return true}
  return""},
 ctl(G,c,d,ctx){if(c==="next"&&G.ph==="res"){if(G.wi>=G.N-1){G.ph="over";return true}G.wi++;newWord(G,ctx);return true}
  if(c==="right"&&G.ph==="guess"){const g=G.gs[G.gs.length-1];if(!g)return"";g.ok=true;win(G,ctx,G.turn);return true}
  if(c==="pass"&&(G.ph==="guess"||G.ph==="hint")){wrong(G,ctx);return true}return""},
 tick(G,ctx){if(G.ph==="pick"&&ctx.now()-G.pickAt>25000){pick(G,ctx,"mid");ctx.log("خمّن الكلمة: انختارت «متوسطة» تلقائيًا","sys");return true}return false},
 render(el,v,api){const st=el._st||(el._st={});st.v=v;st.api=api;bindW(el);
  if(!v||v.ph==null){el.innerHTML='<div class="act"><p class="muted">…</p></div>';return}
  const sc=`<div class="trx-sc sm">${[0,1].map(t=>`<div style="--tc:${TC[t]}"><span>${esc(api.teamName(t))}</span><b>${M$(v.sc[t])}</b></div>`).join("")}</div>`;
  if(v.final){const w=v.sc[0]===v.sc[1]?-1:v.sc[0]>v.sc[1]?0:1;const h=`<div class="qzx">${sc}<div class="qzx-wait"><h3>${w<0?"تعادل!":"🏆 فاز "+esc(api.teamName(w))}</h3></div></div>`;if(el._h!==h){el._h=h;el.innerHTML=h}return}
  const T=api.teamName(v.turn),L=LVL.find(x=>x[0]===v.lv);
  const roles=`<div class="wdx-r">${[0,1].map(t=>`<div class="${t===v.turn?"on":""}" style="--tc:${TC[t]}"><b>${esc(api.teamName(t))}</b><span><i>الملمّح</i>${esc(v.roles[t].d)}</span><span><i>المخمّن</i>${esc(v.roles[t].g)}</span></div>`).join("")}</div>`;
  const word=v.word?`<div class="wdx-w"><small>${v.isD?"الكلمة (لك وللواصف الثاني بس 🤫)":"الكلمة"}</small><b>${esc(v.word)}</b></div>`:"";
  const hints=v.hints.length?`<ol class="wdx-h">${v.hints.map(h=>`<li style="--tc:${TC[h.t]}"><b>${esc(h.x)}</b><small>${esc(h.nm)}</small></li>`).join("")}</ol>`:"";
  const gs=v.gs.length?`<ul class="trx-gs">${v.gs.map(g=>`<li class="${g.ok?"ok":"no"}"><b>${esc(g.nm)}:</b> ${esc(g.x)} ${g.ok?"✓":"✗"}</li>`).join("")}</ul>`:"";
  let act="";
  if(v.ph==="pick")act=v.canPick?`<div class="wdx-lv"><p>اختر صعوبة الكلمة لفريقك:</p>${LVL.map(l=>`<button type="button" class="btn" data-lv="${l[0]}">${l[1]}: ${M$(l[2])}</button>`).join("")}</div>`:`<p class="rcx-who">⏳ ${esc(T)} يختارون الصعوبة…</p>`;
  else if(v.ph==="hint")act=v.canHint?`<form class="trx-f" data-wd="hint"><input name="a" maxlength="60" autocomplete="off" placeholder="اكتب تلميحة وحدة (بدون الكلمة)…" dir="auto"><button class="btn" type="submit">أرسل</button></form>`:`<p class="rcx-who" style="color:${TC[v.turn]}">✍️ واصف ${esc(T)} يكتب تلميحة…</p>`;
  else if(v.ph==="guess")act=v.canGuess?`<form class="trx-f" data-wd="guess"><input name="a" maxlength="40" autocomplete="off" placeholder="وش الكلمة؟" dir="auto"><button class="btn" type="submit">خمّن</button></form>`:`<p class="rcx-who" style="color:${TC[v.turn]}">🤔 مخمّن ${esc(T)} يفكر…</p>`;
  else if(v.ph==="res")act=`<div class="trx-v ${v.won?"win":"lose"}"><h3>${v.won?`صح! +${M$(v.won)}`:"ما أحد عرفها"}</h3><p>الكلمة: <b>${esc(v.word||"")}</b></p></div>`;
  const h=`<div class="qzx wdx">${sc}<div class="qzx-top"><span class="k">الكلمة ${n(v.wi+1)} من ${n(v.N)}${L?` · ${L[1]} (${M$(L[2])})`:""}</span><span style="color:${TC[v.turn]}">الدور: ${esc(T)}</span></div>${roles}${word}${hints}${gs}${act}</div>`;
  if(el._h!==h){const inp=el.querySelector(".trx-f input");const kv=inp&&inp.value;el._h=h;el.innerHTML=h;const ni=el.querySelector(".trx-f input");if(ni){if(kv&&st.ph===v.ph)ni.value=kv;try{ni.focus()}catch(e){}}st.ph=v.ph;
   if(v.ph==="res"&&st.res!==v.wi){st.res=v.wi;(v.won?api.sfx.ok:api.sfx.no)?.call(api.sfx)}}}
});
function pick(G,ctx,lv){G.lv=lv;const d=G.decks[lv];if(!d.length)G.decks[lv]=shuffle(WB()[lv]);G.word=G.decks[lv].pop()||"قهوة";G.ph="hint";ctx.log(`خمّن الكلمة: ${teamName(G.turn)} اختاروا «${LVL.find(x=>x[0]===lv)[1]}»`,"sys")}
function win(G,ctx,t){const L=LVL.find(x=>x[0]===G.lv);G.won=L?L[2]:10;G.sc[t]+=G.won;ctx.add(t,G.won,"خمّن الكلمة",`wd:${G.gid}:${G.wi}`);G.ph="res";G.turn=t}
function wrong(G,ctx){if(G.hints.length>=10){G.ph="res";G.won=0;return}G.turn=1-G.turn;G.ph="hint"}
function bindW(el){if(el._wdB)return;el._wdB=1;
 el.addEventListener("click",e=>{const b=e.target.closest("[data-lv]");if(!b)return;const st=el._st;if(!st||!st.v||!st.v.canPick)return;el.querySelectorAll("[data-lv]").forEach(x=>x.disabled=true);st.api.send("lv",b.dataset.lv)});
 el.addEventListener("submit",e=>{const f=e.target.closest("[data-wd]");if(!f)return;e.preventDefault();const st=el._st;if(!st||!st.v)return;const i=f.querySelector("input");const x=i.value.trim();if(!x)return;i.value="";st.api.send(f.dataset.wd,x)})}
})();
