/* =====================================================================
   لوحة الأسئلة (على أجهزة اللاعبين)
   فئة مكشوفة + 10 تلميحات مخفية. الفريق اللي عليه الدور يفتح التلميحات من جواله
   (كل تلميح −10 من 100) ويكتب إجابته. عندهم 3 محاولات. الكل يشوف اللوحة نفسها.
   ===================================================================== */
(function(){
"use strict";
const N=window.NET,X=window.TFH;if(!N||!X)return;
const {esc,n,TC,teamName}=N;
const HP=()=>X.HP||[];
const shuffle=a=>{a=a.slice();for(let i=a.length-1;i>0;i--){const j=Math.floor(Math.random()*(i+1));[a[i],a[j]]=[a[j],a[i]]}return a};
const nz=x=>String(x||"").trim().toLowerCase().replace(/[ً-ْـ]/g,"").replace(/[أإآٱ]/g,"ا").replace(/ة/g,"ه").replace(/ى/g,"ي").replace(/[^\p{L}\p{N} ]/gu," ").split(/\s+/).filter(Boolean).map(w=>w.replace(/^ال(?=..)/,"")).join(" ");
function lev(a,b){if(a===b)return 0;const m=a.length,k=b.length;if(!m||!k)return m||k;let p=[...Array(k+1).keys()];for(let i=1;i<=m;i++){const c=[i];for(let j=1;j<=k;j++)c[j]=Math.min(p[j]+1,c[j-1]+1,p[j-1]+(a[i-1]===b[j-1]?0:1));p=c}return p[k]}
function match(guess,ans){const g=nz(guess);if(!g)return false;const alts=String(ans||"").split(/[\/،,|]| أو /).map(nz).filter(Boolean);
 return alts.some(a=>a===g||(a.length>=5&&lev(a,g)<=1)||(a.length>=4&&g.length>=4&&(a.includes(g)&&g.length>=a.length*.7||g.includes(a))))}
function newQ(G){const k=G.qi;G.q={p:G.qs[k],team:(G.first+k)%2,open:[],tries:3,gs:[],done:false,won:0,at:Date.now()};G.ph="ready"}
const potOf=q=>Math.max(0,100-q.open.length*10);

N.reg({
 id:"trivia",title:"لوحة الأسئلة",
 how:"كل سؤال له <b>فئة</b> مكشوفة، مثل «دولة عربية»، و<b>10 تلميحات مخفية</b>. الفريق اللي عليه الدور يفتح التلميحات من جواله، وكل تلميح يخصم <b>10 نقاط</b> من الـ100. بعدها يكتبون الإجابة من جوالهم، وعندهم <b>3 محاولات</b>. إذا صابوا ياخذون النقاط اللي باقية. الفريقين يتناوبون، والكل يشوف اللوحة نفسها.",
 defaults:()=>({n:3}),
 setupHTML(o){return`<div class="nx-opts"><b>عدد الأسئلة لكل فريق</b><div class="seg2">${[2,3,4,5].map(v=>`<button type="button" data-nx="opt" data-k="n" data-v="${v}" aria-pressed="${String(o.n)===String(v)}">${n(v)}</button>`).join("")}</div></div>`},
 check(ctx){if(!HP().length)return"ما لقينا أسئلة";for(const t of [0,1])if(!ctx.team(t).length)return`${teamName(t)} يحتاج لاعب واحد على الأقل`;return""},
 init(ctx,o){const per=[2,3,4,5].includes(+o.n)?+o.n:3;let idx=shuffle([...HP().keys()]);while(idx.length<per*2)idx=idx.concat(shuffle([...HP().keys()]));
  const G={qs:idx.slice(0,per*2),qi:0,first:Math.random()<.5?0:1,sc:[0,0],gid:N.rid(6)};newQ(G);return G},
 view(G,who,ctx){const q=G.q,p=HP()[q.p]||{c:"",h:[],a:""};const host=who.role==="host";
  const meT=who.role==="player"?who.side:null,can=meT===q.team&&G.ph==="play"&&!q.done;
  const v={ph:G.ph,k:G.qi,n:G.qs.length,team:q.team,cat:p.c,pot:potOf(q),tries:q.tries,sc:G.sc.slice(),can,meT,
   hints:p.h.map((h,i)=>({i,o:q.open.includes(i)||q.done,x:(q.open.includes(i)||q.done)?h:""})),
   gs:q.gs.slice(-6),done:q.done,won:q.won,last:G.qi>=G.qs.length-1};
  if(q.done||host)v.ans=p.a;
  if(host){v.status=ctx.team(q.team).map(pl=>({pid:pl.pid,sd:q.team,r:"يلعب",x:G.ph==="play"?"يجاوب…":"",now:G.ph==="play"}));
   v.secret=`<p>الإجابة: <b>${esc(p.a)}</b></p>`;
   const lastWrong=q.gs.length&&!q.gs[q.gs.length-1].ok;
   v.ctl=G.ph==="ready"?[{c:"start",t:"▶ اعرض اللوحة وابدأ"},{c:"skip",t:"⏭ سؤال ثاني",ghost:true}]
    :G.ph==="play"?[{c:"right",t:"✓ احسب آخر إجابة صح",ghost:true,off:!lastWrong},{c:"give",t:"🏳 اكشف الإجابة (بدون نقاط)",ghost:true}]
    :G.ph==="res"?[{c:"next",t:v.last?"🏁 اعرض النتيجة النهائية":"⏭ السؤال التالي"}]:[]}
  if(G.ph==="over")v.final=true;
  return v},
 act(G,who,a,d,ctx){const q=G.q;if(who.side!==q.team)return"مو دور فريقك، تابع اللوحة";if(G.ph!=="play"||q.done)return"انتظر السؤال";
  if(a==="open"){const i=+d;const p=HP()[q.p];if(!(i>=0&&i<p.h.length))return"";if(q.open.includes(i))return true;q.open.push(i);ctx.log(`${who.name} فتح التلميح ${n(i+1)}`,"act");return true}
  if(a==="ans"){const txt=String(d||"").trim().slice(0,60);if(!txt)return"اكتب الإجابة";const p=HP()[q.p];const ok=match(txt,p.a);q.gs.push({nm:who.name,x:txt,ok});
   if(ok){settle(G,ctx,true)}else{q.tries--;ctx.log(`${who.name}: «${txt}» ✗`,"act");if(q.tries<=0)settle(G,ctx,false)}return true}
  return""},
 ctl(G,c,d,ctx){const q=G.q;
  if(c==="start"&&G.ph==="ready"){G.ph="play";q.at=ctx.now();return true}
  if(c==="skip"&&G.ph==="ready"){const used=new Set(G.qs);const pool=[...HP().keys()].filter(i=>!used.has(i));if(!pool.length)return"خلصت الأسئلة";G.qs[G.qi]=pool[Math.floor(Math.random()*pool.length)];newQ(G);return true}
  if(c==="right"&&G.ph==="play"){const g=q.gs[q.gs.length-1];if(!g||g.ok)return"ما فيه إجابة غلط تنحسب";g.ok=true;q.tries++;settle(G,ctx,true);ctx.log("الهوست احتسب الإجابة صح","sys");return true}
  if(c==="give"&&G.ph==="play"){settle(G,ctx,false);return true}
  if(c==="next"&&G.ph==="res"){if(G.qi>=G.qs.length-1){G.ph="over";return true}G.qi++;newQ(G);return true}
  return""},
 tick(G,ctx){return false},
 render(el,v,api){
  if(!v||v.ph==null){el.innerHTML='<div class="act"><p class="muted">…</p></div>';return}
  const st=el._st||(el._st={});st.v=v;st.api=api;bindT(el);
  if(v.final){const w=v.sc[0]===v.sc[1]?-1:v.sc[0]>v.sc[1]?0:1;const h=`<div class="trx"><div class="trx-end"><h3>${w<0?"تعادل!":"🏆 فاز "+esc(api.teamName(w))}</h3><div class="trx-sc">${[0,1].map(t=>`<div style="--tc:${TC[t]}"><span>${esc(api.teamName(t))}</span><b dir="ltr">${n(v.sc[t])}</b></div>`).join("")}</div></div></div>`;if(el._h!==h){el._h=h;el.innerHTML=h}return}
  const T=api.teamName(v.team),mine=v.meT===v.team;
  const head=`<div class="trx-head" style="--tc:${TC[v.team]}"><div><span class="k">السؤال ${n(v.k+1)} من ${n(v.n)} · الفئة</span><div class="cat">${esc(v.cat)}</div><div class="who">${v.ph==="ready"?"استعدوا…":mine&&v.ph==="play"?"🎯 دوركم! افتحوا تلميح واكتبوا الإجابة":"يلعب الحين: "+esc(T)}</div></div><div class="pot"><b dir="ltr">${n(v.pot)}</b><span>نقطة</span></div></div>`;
  const tiles=`<div class="trx-tiles">${v.hints.map(h=>h.o?`<div class="trx-t o"><i>${n(h.i+1)}</i><span>${esc(h.x)}</span></div>`:v.can?`<button type="button" class="trx-t c" data-open="${h.i}"><b>−10</b><small>${n(h.i+1)}</small></button>`:`<div class="trx-t c"><b>?</b><small>${n(h.i+1)}</small></div>`).join("")}</div>`;
  const tries=`<div class="trx-tries"><span>المحاولات</span>${[0,1,2].map(i=>`<i class="${i<v.tries?"":"x"}"></i>`).join("")}</div>`;
  const gs=v.gs.length?`<ul class="trx-gs">${v.gs.map(g=>`<li class="${g.ok?"ok":"no"}"><b>${esc(g.nm)}:</b> ${esc(g.x)} ${g.ok?"✓":"✗"}</li>`).join("")}</ul>`:"";
  const form=v.can?`<form class="trx-f" data-ans="1"><input name="a" maxlength="60" autocomplete="off" placeholder="اكتب إجابة فريقك…" dir="auto"><button class="btn" type="submit">جاوب ✓</button></form>`:"";
  const res=v.done?`<div class="trx-v ${v.won?"win":"lose"}"><h3>${v.won?`صح! +${n(v.won)} لـ ${esc(T)}`:"خلصت المحاولات"}</h3><p>الإجابة: <b>${esc(v.ans||"")}</b></p></div>`:"";
  const sc=`<div class="trx-sc sm">${[0,1].map(t=>`<div style="--tc:${TC[t]}"><span>${esc(api.teamName(t))}</span><b dir="ltr">${n(v.sc[t])}</b></div>`).join("")}</div>`;
  const key=JSON.stringify([v.ph,v.k,v.hints.map(h=>h.o),v.tries,v.gs,v.done,v.can,v.pot,v.sc]);
  if(st.key===key)return;const keepTxt=el.querySelector(".trx-f input")?.value||"";const hadFocus=document.activeElement&&el.contains(document.activeElement)&&document.activeElement.name==="a";
  if(st.k!==v.k){st.k=v.k}
  if(st.done!==v.done&&v.done){(v.won?api.sfx.ok:api.sfx.no)&&((v.won?api.sfx.ok:api.sfx.no)())}st.done=v.done;
  st.key=key;el.innerHTML=`<div class="trx">${sc}${head}${tiles}${tries}${gs}${form}${res}</div>`;
  const inp=el.querySelector(".trx-f input");if(inp){inp.value=keepTxt;if(hadFocus){inp.focus();try{inp.setSelectionRange(inp.value.length,inp.value.length)}catch(e){}}}}
});
function settle(G,ctx,ok){const q=G.q;q.done=true;G.ph="res";if(ok){q.won=potOf(q);G.sc[q.team]+=q.won;ctx.add(q.team,q.won,"لوحة الأسئلة",`tr:${G.gid}:${G.qi}`)}else q.won=0;
 ctx.log(ok?`لوحة الأسئلة: ${teamName(q.team)} جاوبوا صح +${n(q.won)}`:`لوحة الأسئلة: ${teamName(q.team)} ما عرفوها`,"sys")}
function bindT(el){if(el._trB)return;el._trB=1;
 el.addEventListener("click",e=>{const st=el._st;if(!st||!st.v||!st.v.can)return;const b=e.target.closest("[data-open]");if(!b)return;b.disabled=true;st.api.sfx.click&&st.api.sfx.click();st.api.send("open",+b.dataset.open)});
 el.addEventListener("submit",e=>{const f=e.target.closest(".trx-f");if(!f)return;e.preventDefault();const st=el._st;if(!st||!st.v||!st.v.can)return;const i=f.querySelector("input");const x=i.value.trim();if(!x)return;i.value="";st.api.send("ans",x)})}
})();
