/* =====================================================================
   الكل يجاوب (على أجهزة اللاعبين)
   سؤال واحد يطلع للكل بنفس اللحظة، وكل لاعب يجاوب من جواله قبل ما يخلص الوقت.
   كل إجابة صحيحة = +10 لفريق صاحبها، والأسرع ياخذ +5 زيادة. اللعبة تمشي لحالها.
   ===================================================================== */
(function(){
"use strict";
const N=window.NET,X=window.TFH;if(!N||!X)return;
const {esc,n,TC,teamName}=N;
const QB=()=>X.QB||[];
const shuffle=a=>{a=a.slice();for(let i=a.length-1;i>0;i--){const j=Math.floor(Math.random()*(i+1));[a[i],a[j]]=[a[j],a[i]]}return a};
const REVMS=4500;
function newQ(G,ctx){const raw=QB()[G.qs[G.qi]];const order=shuffle([1,2,3,4]);G.cur={q:raw[0],o:order.map(i=>raw[i]),ok:order.indexOf(1)};G.ans={};G.ph="q";G.at=ctx.now()+800;G.until=G.at+G.T*1000;G.fast=null}
function players(ctx){return[0,1].flatMap(t=>ctx.team(t).map(p=>({pid:p.pid,t,nm:p.name,on:p.on})))}
function finishQ(G,ctx){if(G.ph!=="q")return;const c=G.cur;let fastest=null;
 for(const pid in G.ans){const a=G.ans[pid];if(a.i===c.ok){const t=ctx.pside(pid);if(t!==0&&t!==1)continue;G.tot[t]+=10;ctx.add(t,10,"الكل يجاوب",`qz:${G.gid}:${G.qi}:${pid}`);G.pc[pid]=(G.pc[pid]||0)+1;if(!fastest||a.ms<fastest.ms)fastest={pid,t,ms:a.ms}}}
 if(fastest){G.tot[fastest.t]+=5;ctx.add(fastest.t,5,"أسرع إجابة",`qzf:${G.gid}:${G.qi}`);G.fast={nm:ctx.pname(fastest.pid),t:fastest.t,ms:fastest.ms}}
 G.ph="rv";G.rvAt=ctx.now()}
N.reg({
 id:"quiz",title:"الكل يجاوب",
 how:"يطلع سؤال واحد للكل <b>بنفس اللحظة</b>، وكل لاعب يجاوب من جواله قبل ما يخلص الوقت. كل إجابة صحيحة = <b>+10</b> لفريقك، و<b>أسرع إجابة صحيحة</b> تاخذ +5 زيادة. بعد كل سؤال تنكشف الإجابة ومين صاب، والأسئلة تمشي لحالها.",
 defaults:()=>({n:6,T:15}),
 setupHTML(o){const seg=(k,vals,lab,fmt)=>`<div class="nx-opts"><b>${lab}</b><div class="seg2">${vals.map(v=>`<button type="button" data-nx="opt" data-k="${k}" data-v="${v}" aria-pressed="${String(o[k])===String(v)}">${fmt(v)}</button>`).join("")}</div></div>`;
  return seg("n",[4,6,8,10],"عدد الأسئلة",v=>`${n(v)} أسئلة`)+seg("T",[10,15,20],"وقت كل سؤال",v=>`${n(v)} ثانية`)},
 check(ctx){if(!QB().length)return"ما لقينا أسئلة";for(const t of [0,1])if(!ctx.team(t).length)return`${teamName(t)} يحتاج لاعب واحد على الأقل`;return""},
 init(ctx,o){const cnt=[4,6,8,10].includes(+o.n)?+o.n:6;const G={qs:shuffle([...QB().keys()]).slice(0,cnt),qi:0,T:[10,15,20].includes(+o.T)?+o.T:15,tot:[0,0],pc:{},gid:N.rid(6),ph:"ready"};return G},
 view(G,who,ctx){const host=who.role==="host";const v={ph:G.ph,qi:G.qi,n:G.qs.length,tot:G.tot.slice(),T:G.T};
  if(G.ph==="ready"){if(host)v.ctl=[{c:"start",t:"▶ ابدأ الأسئلة"}];return v}
  if(G.ph==="over"){v.final=true;v.top=Object.entries(G.pc).sort((a,b)=>b[1]-a[1]).slice(0,5).map(([pid,c])=>({nm:ctx.pname(pid),t:ctx.pside(pid),c}));return v}
  const c=G.cur;v.q=c.q;v.o=c.o;v.at=G.at;v.until=G.until;
  const ps=players(ctx);v.board=ps.map(p=>({nm:p.nm,t:p.t,a:!!G.ans[p.pid],ok:G.ph==="rv"&&G.ans[p.pid]?G.ans[p.pid].i===c.ok:null}));
  if(who.role==="player"&&(who.side===0||who.side===1)){const a=G.ans[who.pid];v.can=G.ph==="q"&&!a;v.mine=a?a.i:null}
  if(G.ph==="rv"){v.ok=c.ok;v.fast=G.fast}
  if(host){v.secret=`<p>الإجابة: <b>${esc(c.o[c.ok])}</b></p>`;v.status=ps.map(p=>({pid:p.pid,sd:p.t,r:"يجاوب",x:G.ans[p.pid]?"جاوب ✓":G.ph==="q"?"يفكر…":"",ok:!!G.ans[p.pid],now:G.ph==="q"&&!G.ans[p.pid]}));
   v.ctl=G.ph==="q"?[{c:"close",t:"⏭ أنهِ السؤال الحين",ghost:true}]:[]}
  return v},
 act(G,who,a,d,ctx){if(who.side!==0&&who.side!==1)return"المتفرج يشاهد بس";if(G.ph!=="q")return"انتظر السؤال الجاي";if(G.ans[who.pid])return"جاوبت خلاص";
  const now=ctx.now();if(now<G.at)return"لحظة…";if(now>G.until+800)return"خلص الوقت";
  const i=+d;if(!(i>=0&&i<4))return"";G.ans[who.pid]={i,ms:now-G.at};
  const ps=players(ctx).filter(p=>p.on);if(ps.every(p=>G.ans[p.pid]))finishQ(G,ctx);return true},
 ctl(G,c,d,ctx){if(c==="start"&&G.ph==="ready"){newQ(G,ctx);return true}if(c==="close"&&G.ph==="q"){finishQ(G,ctx);return true}return""},
 tick(G,ctx){const now=ctx.now();
  if(G.ph==="q"&&now>G.until+400){finishQ(G,ctx);return true}
  if(G.ph==="rv"&&now-G.rvAt>REVMS){if(G.qi>=G.qs.length-1){G.ph="over";return true}G.qi++;newQ(G,ctx);return true}
  return false},
 render(el,v,api){const st=el._st||(el._st={});st.v=v;st.api=api;bindQ(el);
  if(!v||v.ph==null){el.innerHTML='<div class="act"><p class="muted">…</p></div>';return}
  const sc=`<div class="trx-sc sm">${[0,1].map(t=>`<div style="--tc:${TC[t]}"><span>${esc(api.teamName(t))}</span><b dir="ltr">${n(v.tot[t])}</b></div>`).join("")}</div>`;
  let h;
  if(v.ph==="ready")h=`<div class="qzx">${sc}<div class="qzx-wait"><b>❓</b><h3>استعدوا… أول سؤال جاي</h3><p class="muted">كل واحد يجاوب من جواله، والأسرع ياخذ نقاط زيادة</p></div></div>`;
  else if(v.final){const w=v.tot[0]===v.tot[1]?-1:v.tot[0]>v.tot[1]?0:1;h=`<div class="qzx">${sc}<div class="qzx-wait"><h3>${w<0?"تعادل!":"🏆 فاز "+esc(api.teamName(w))}</h3>${v.top&&v.top.length?`<ul class="trx-gs">${v.top.map(x=>`<li style="color:${TC[x.t]||"#fff"}">${esc(x.nm)} · ${n(x.c)} صح</li>`).join("")}</ul>`:""}</div></div>`}
  else{const rv=v.ph==="rv";
   h=`<div class="qzx">${sc}<div class="qzx-top"><span class="k">السؤال ${n(v.qi+1)} من ${n(v.n)}</span><span class="qzx-tm" dir="ltr"></span></div><div class="qzx-bar"><i></i></div><div class="bigq">${esc(v.q)}</div>
   <div class="qzx-o">${v.o.map((o,i)=>{const cls=rv?(i===v.ok?"ok":v.mine===i?"no":""):v.mine===i?"sel":"";return v.can?`<button type="button" class="qzx-b" data-i="${i}">${esc(o)}</button>`:`<div class="qzx-b ${cls}">${esc(o)}</div>`}).join("")}</div>
   ${v.can===false&&!rv&&v.mine!=null?`<p class="syx-done">جاوبت ✓ بانتظار الباقين…</p>`:""}
   ${rv&&v.fast?`<p class="qzx-fast">⚡ أسرع إجابة صحيحة: <b style="color:${TC[v.fast.t]}">${esc(v.fast.nm)}</b> <span dir="ltr">${n((v.fast.ms/1000).toFixed(1))}s</span></p>`:""}
   <div class="qzx-pl">${v.board.map(p=>`<span style="--tc:${TC[p.t]}" class="${p.ok===true?"ok":p.ok===false?"no":p.a?"a":""}">${esc(p.nm)}${p.ok===true?" ✓":p.ok===false?" ✗":p.a?" •":""}</span>`).join("")}</div></div>`}
  const key=h;if(st.h!==key){st.h=key;el.innerHTML=h;if(v.ph==="rv"&&st.rvk!==v.qi){st.rvk=v.qi;(v.mine===v.ok?api.sfx.ok:v.mine!=null?api.sfx.no:null)?.call(api.sfx)}}
  clearInterval(st.ti);if(v.ph==="q"){const tick=()=>{const tm=el.querySelector(".qzx-tm"),bar=el.querySelector(".qzx-bar i");if(!tm){clearInterval(st.ti);return}const left=Math.max(0,v.until-api.now());tm.textContent=Math.ceil(left/1000)+"s";if(bar)bar.style.width=Math.max(0,Math.min(100,left/(v.T*1000)*100))+"%"};tick();st.ti=setInterval(tick,200)}}
});
function bindQ(el){if(el._qzB)return;el._qzB=1;el.addEventListener("click",e=>{const st=el._st;if(!st||!st.v||!st.v.can)return;const b=e.target.closest(".qzx-b[data-i]");if(!b)return;el.querySelectorAll(".qzx-b[data-i]").forEach(x=>{x.disabled=true;x.classList.toggle("sel",x===b)});st.api.sfx.lockIn&&st.api.sfx.lockIn();st.api.send("ans",+b.dataset.i)})}
})();
