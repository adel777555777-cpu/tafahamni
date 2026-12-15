/* =====================================================================
   الكل يجاوب (على أجهزة اللاعبين)
   سؤال واحد يطلع للكل بنفس اللحظة، وكل لاعب يجاوب من جواله قبل ما يخلص الوقت.
   كل إجابة صحيحة = +10 لفريق صاحبها، والأسرع ياخذ +5 زيادة. اللعبة تمشي لحالها.
   ===================================================================== */
(function(){
"use strict";
const N=window.NET,X=window.TFH;if(!N||!X)return;
const {esc,n,TC,teamName}=N;
const HARD=[["ما أطول نهر في العالم؟", "النيل", "الأمازون", "المسيسيبي", "اليانغتسي"], ["كم عدد عظام جسم الإنسان البالغ؟", "206", "208", "212", "196"], ["ما أصغر دولة في العالم مساحة؟", "الفاتيكان", "موناكو", "سان مارينو", "مالطا"], ["في أي سنة هجرية كانت غزوة بدر؟", "2", "3", "5", "1"], ["ما عاصمة أستراليا؟", "كانبرا", "سيدني", "ملبورن", "بيرث"], ["ما الغاز الأكثر وفرة في هواء الأرض؟", "النيتروجين", "الأكسجين", "ثاني أكسيد الكربون", "الأرغون"], ["كم عدد سور القرآن الكريم؟", "114", "112", "116", "110"], ["ما أعلى قمة جبلية في العالم؟", "إيفرست", "كي 2", "كليمنجارو", "مون بلان"], ["ما عاصمة كندا؟", "أوتاوا", "تورنتو", "فانكوفر", "مونتريال"], ["ما العنصر الكيميائي الذي رمزه Fe؟", "الحديد", "الفلور", "الفضة", "الرصاص"], ["ما الرمز الكيميائي للذهب؟", "Au", "Ag", "Gd", "Go"], ["من مكتشف البنسلين؟", "ألكسندر فلمنج", "لويس باستور", "إدوارد جينر", "ماري كوري"], ["كم عدد لاعبي فريق كرة السلة داخل الملعب؟", "5", "6", "7", "4"], ["في أي سنة أُعلن توحيد المملكة العربية السعودية؟", "1932", "1925", "1945", "1902"], ["ما أكبر محيط في العالم؟", "الهادئ", "الأطلسي", "الهندي", "المتجمد الشمالي"], ["ما أكبر صحراء حارة في العالم؟", "الصحراء الكبرى", "الربع الخالي", "صحراء جوبي", "صحراء كالاهاري"], ["كم عدد قلوب الأخطبوط؟", "3", "1", "2", "4"], ["ما عاصمة تركيا؟", "أنقرة", "إسطنبول", "إزمير", "بورصة"], ["ما الكوكب الأقرب إلى الشمس؟", "عطارد", "الزهرة", "المريخ", "الأرض"], ["كم ثانية في الساعة الواحدة؟", "3600", "360", "6000", "1800"], ["من كتب رواية «البؤساء»؟", "فيكتور هوغو", "تشارلز ديكنز", "تولستوي", "ألكسندر دوما"], ["ما عملة اليابان؟", "الين", "الوون", "اليوان", "الروبية"], ["كم عدد دول مجلس التعاون الخليجي؟", "6", "5", "7", "8"], ["ما أسرع حيوان بري؟", "الفهد", "الأسد", "الغزال", "النمر"], ["في أي قارة تقع تشيلي؟", "أمريكا الجنوبية", "أمريكا الشمالية", "أوروبا", "أفريقيا"], ["ما عاصمة البرازيل؟", "برازيليا", "ريو دي جانيرو", "ساو باولو", "سلفادور"], ["ما أكبر عضو في جسم الإنسان؟", "الجلد", "الكبد", "الرئتان", "الدماغ"], ["كم عدد أسنان الإنسان البالغ عادةً؟", "32", "28", "30", "36"], ["ما أطول سورة في القرآن الكريم؟", "البقرة", "آل عمران", "النساء", "الأعراف"], ["كم درجة غليان الماء بالفهرنهايت؟", "212", "100", "180", "200"], ["كم عدد كواكب المجموعة الشمسية؟", "8", "9", "7", "10"], ["ما أكبر دولة في العالم مساحة؟", "روسيا", "كندا", "الصين", "الولايات المتحدة"], ["ما عاصمة المغرب؟", "الرباط", "الدار البيضاء", "مراكش", "فاس"], ["ما أكبر حيوان ثديي في العالم؟", "الحوت الأزرق", "الفيل الأفريقي", "القرش الحوتي", "الزرافة"], ["كم عدد أضلاع المضلع العشاري؟", "10", "12", "8", "9"], ["من أول إنسان مشى على سطح القمر؟", "نيل أرمسترونغ", "يوري غاغارين", "باز ألدرين", "مايكل كولينز"], ["في أي سنة ميلادية سقطت غرناطة آخر ممالك الأندلس؟", "1492", "1453", "1517", "1258"], ["في أي سنة ميلادية فُتحت القسطنطينية؟", "1453", "1492", "1258", "1071"], ["ما أطول عظمة في جسم الإنسان؟", "عظمة الفخذ", "عظمة الساق", "عظمة العضد", "عظمة الترقوة"], ["كم عدد أرجل العنكبوت؟", "8", "6", "10", "12"], ["ما اللغة الرسمية في البرازيل؟", "البرتغالية", "الإسبانية", "الإنجليزية", "الفرنسية"], ["ما عاصمة سويسرا؟", "برن", "زيورخ", "جنيف", "بازل"], ["كم عدد لاعبي فريق الكرة الطائرة داخل الملعب؟", "6", "5", "7", "9"], ["أي معدن يكون سائلًا في درجة حرارة الغرفة؟", "الزئبق", "الرصاص", "القصدير", "الألمنيوم"], ["من رسم لوحة الموناليزا؟", "ليوناردو دافنشي", "مايكل أنجلو", "بيكاسو", "فان جوخ"], ["ما عاصمة كوريا الجنوبية؟", "سيول", "بوسان", "بيونغ يانغ", "إنتشون"], ["أي دولة فازت بأول كأس عالم لكرة القدم عام 1930؟", "الأوروغواي", "البرازيل", "الأرجنتين", "إيطاليا"], ["كم مرة فازت البرازيل بكأس العالم؟", "5", "4", "6", "3"], ["ما عاصمة النرويج؟", "أوسلو", "ستوكهولم", "كوبنهاغن", "هلسنكي"], ["ما وحدة قياس شدة التيار الكهربائي؟", "الأمبير", "الفولت", "الواط", "الأوم"], ["ما أقرب نجم إلى الأرض؟", "الشمس", "بروكسيما سنتوري", "الشعرى اليمانية", "سهيل"], ["في أي مدينة يقع متحف اللوفر؟", "باريس", "لندن", "روما", "مدريد"], ["ما عاصمة نيوزيلندا؟", "ولينغتون", "أوكلاند", "كرايستشيرش", "سيدني"], ["كم عدد الصمامات في قلب الإنسان؟", "4", "2", "3", "6"], ["ما أعمق نقطة معروفة في المحيطات؟", "خندق ماريانا", "خندق بورتوريكو", "خندق جاوة", "البحر الميت"], ["ما الدولة صاحبة أكبر عدد سكان في أفريقيا؟", "نيجيريا", "مصر", "إثيوبيا", "جنوب أفريقيا"]];
const QB=()=>HARD;
const shuffle=a=>{a=a.slice();for(let i=a.length-1;i>0;i--){const j=Math.floor(Math.random()*(i+1));[a[i],a[j]]=[a[j],a[i]]}return a};
const REVMS=4500;
function newQ(G,ctx){const raw=QB()[G.qs[G.qi]];const order=shuffle([1,2,3,4]);G.cur={q:raw[0],o:order.map(i=>raw[i]),ok:order.indexOf(1)};G.ans={};G.ph="q";G.at=ctx.now()+800;G.until=G.at+G.T*1000;G.fast=null}
function players(ctx){return[0,1].flatMap(t=>ctx.team(t).map(p=>({pid:p.pid,t,nm:p.name,on:p.on})))}
function finishQ(G,ctx){if(G.ph!=="q")return;const c=G.cur;let fastest=null;
 for(const pid in G.ans){const a=G.ans[pid];if(a.i===c.ok){const t=ctx.pside(pid);if(t!==0&&t!==1)continue;G.tot[t]+=10;ctx.add(t,10,"الكل يجاوب",`qz:${G.gid}:${G.qi}:${pid}`);G.pc[pid]=(G.pc[pid]||0)+1;if(!fastest||a.ms<fastest.ms)fastest={pid,t,ms:a.ms}}}
 if(fastest){G.tot[fastest.t]+=5;ctx.add(fastest.t,5,"أسرع إجابة",`qzf:${G.gid}:${G.qi}`);G.fast={nm:ctx.pname(fastest.pid),t:fastest.t,ms:fastest.ms}}
 G.ph="rv";G.rvAt=ctx.now();G.lastG=[G.tot[0]-(G.prevTot||[0,0])[0],G.tot[1]-(G.prevTot||[0,0])[1]];G.prevTot=G.tot.slice()}
N.reg({
 id:"quiz",title:"الكل يجاوب",
 how:"يطلع سؤال واحد للكل <b>بنفس اللحظة</b>، وكل لاعب يجاوب من جواله قبل ما يخلص الوقت. الوقت <b>7 ثواني بس</b>! كل إجابة صحيحة = <b>+10</b> لفريقك، و<b>أسرع إجابة صحيحة</b> تاخذ +5 زيادة. بعد كل سؤال تنكشف الإجابة ومين صاب، والأسئلة تمشي لحالها.",
 defaults:()=>({n:8,T:7}),
 setupHTML(o){const seg=(k,vals,lab,fmt)=>`<div class="nx-opts"><b>${lab}</b><div class="seg2">${vals.map(v=>`<button type="button" data-nx="opt" data-k="${k}" data-v="${v}" aria-pressed="${String(o[k])===String(v)}">${fmt(v)}</button>`).join("")}</div></div>`;
  return seg("n",[4,6,8,10],"عدد الأسئلة",v=>`${n(v)} أسئلة`)+seg("T",[5,7,10],"وقت كل سؤال",v=>`${n(v)} ثواني`)},
 check(ctx){if(!QB().length)return"ما لقينا أسئلة";for(const t of [0,1])if(!ctx.team(t).length)return`${teamName(t)} يحتاج لاعب واحد على الأقل`;return""},
 init(ctx,o){const cnt=[4,6,8,10].includes(+o.n)?+o.n:6;const G={qs:shuffle([...QB().keys()]).slice(0,cnt),qi:0,T:[5,7,10].includes(+o.T)?+o.T:7,tot:[0,0],pc:{},gid:N.rid(6),ph:"ready"};return G},
 view(G,who,ctx){const host=who.role==="host";const v={ph:G.ph,qi:G.qi,n:G.qs.length,tot:G.tot.slice(),T:G.T};
  if(G.ph==="ready"){if(host)v.ctl=[{c:"start",t:"▶ ابدأ الأسئلة"}];return v}
  if(G.ph==="over"){v.final=true;v.top=Object.entries(G.pc).sort((a,b)=>b[1]-a[1]).slice(0,5).map(([pid,c])=>({nm:ctx.pname(pid),t:ctx.pside(pid),c}));return v}
  const c=G.cur;v.q=c.q;v.o=c.o;v.at=G.at;v.until=G.until;
  const ps=players(ctx);v.board=ps.map(p=>({nm:p.nm,t:p.t,a:!!G.ans[p.pid],ok:G.ph==="rv"&&G.ans[p.pid]?G.ans[p.pid].i===c.ok:null}));
  if(who.role==="player"&&(who.side===0||who.side===1)){const a=G.ans[who.pid];v.can=G.ph==="q"&&!a;v.mine=a?a.i:null}
  if(G.ph==="rv"){v.ok=c.ok;v.fast=G.fast;v.gain=G.lastG||[0,0]}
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
  else if(v.final){const w=v.tot[0]===v.tot[1]?-1:v.tot[0]>v.tot[1]?0:1;h=`<div class="qzx">${sc}<div class="qzx-wait"><h3>${w<0?"تعادل!":"🏆 فاز "+esc(api.teamName(w))}</h3><div class="qzx-fin">${[0,1].map(t=>`<div class="${w===t?"win":""}" style="--tc:${TC[t]}"><span>${esc(api.teamName(t))}</span><b dir="ltr">${n(v.tot[t])}</b><small>نقطة</small></div>`).join("")}</div>${v.top&&v.top.length?`<ul class="trx-gs">${v.top.map(x=>`<li style="color:${TC[x.t]||"#fff"}">${esc(x.nm)} · ${n(x.c)} صح</li>`).join("")}</ul>`:""}</div></div>`}
  else{const rv=v.ph==="rv";
   h=`<div class="qzx">${sc}<div class="qzx-top"><span class="k">السؤال ${n(v.qi+1)} من ${n(v.n)}</span><span class="qzx-tm" dir="ltr"></span></div><div class="qzx-bar"><i></i></div><div class="bigq">${esc(v.q)}</div>
   <div class="qzx-o abcd">${v.o.map((o,i)=>{const cls=(rv?(i===v.ok?"ok":v.mine===i?"no":"dim"):v.mine===i?"sel":"")+" c"+i;const inner=`<span class="lt" dir="ltr">${"ABCD"[i]}</span><span class="tx">${esc(o)}</span>`;return v.can?`<button type="button" class="qzx-b c${i}" data-i="${i}">${inner}</button>`:`<div class="qzx-b ${cls}">${inner}</div>`}).join("")}</div>
   ${v.can===false&&!rv&&v.mine!=null?`<p class="syx-done">جاوبت ✓ بانتظار الباقين…</p>`:""}
   ${rv&&v.gain?`<div class="qzx-gain">${[0,1].map(t=>`<span style="--tc:${TC[t]}">${esc(api.teamName(t))} <b dir="ltr">+${n(v.gain[t])}</b></span>`).join("")}</div>`:""}${rv&&v.fast?`<p class="qzx-fast">⚡ أسرع إجابة صحيحة: <b style="color:${TC[v.fast.t]}">${esc(v.fast.nm)}</b> <span dir="ltr">${n((v.fast.ms/1000).toFixed(1))}s</span></p>`:""}
   <div class="qzx-pl">${v.board.map(p=>`<span style="--tc:${TC[p.t]}" class="${p.ok===true?"ok":p.ok===false?"no":p.a?"a":""}">${esc(p.nm)}${p.ok===true?" ✓":p.ok===false?" ✗":p.a?" •":""}</span>`).join("")}</div></div>`}
  const key=h;if(st.h!==key){st.h=key;el.innerHTML=h;if(v.ph==="rv"&&st.rvk!==v.qi){st.rvk=v.qi;(v.mine===v.ok?api.sfx.ok:v.mine!=null?api.sfx.no:null)?.call(api.sfx)}}
  clearInterval(st.ti);if(v.ph==="q"){const tick=()=>{const tm=el.querySelector(".qzx-tm"),bar=el.querySelector(".qzx-bar i");if(!tm){clearInterval(st.ti);return}const left=Math.max(0,v.until-api.now());tm.textContent=Math.ceil(left/1000)+"s";if(bar)bar.style.width=Math.max(0,Math.min(100,left/(v.T*1000)*100))+"%"};tick();st.ti=setInterval(tick,200)}}
});
function bindQ(el){if(el._qzB)return;el._qzB=1;el.addEventListener("click",e=>{const st=el._st;if(!st||!st.v||!st.v.can)return;const b=e.target.closest(".qzx-b[data-i]");if(!b)return;el.querySelectorAll(".qzx-b[data-i]").forEach(x=>{x.disabled=true;x.classList.toggle("sel",x===b)});st.api.sfx.lockIn&&st.api.sfx.lockIn();st.api.send("ans",+b.dataset.i)})}
})();
