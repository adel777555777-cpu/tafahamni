/* =====================================================================
   مشغّل يوتيوب الرسمي (IFrame Player API) بواجهة تشبه عنصر <video>
   عشان كود الألعاب الحالي يشتغل عليه بدون تغيير كبير:
   currentTime / duration / paused / muted / play() / pause()
   ontimeupdate / onended / onerror
   - الوقت نسبي: 0 = بداية المقطع المختار (s)، والمدة = e - s
   - limit: يوقف بالضبط عند هالثانية (للوقفة قبل النهاية)
   - pre: ثواني تمهيد قبل المقطع (وقت سالب). يوتيوب يعرض عنوان الفيديو
     أول ما يبدأ التشغيل ثم يخفيه، فالتمهيد يخلي العنوان يختفي قبل اللحظة المهمة
   - ما نغطي المشغل بأي عنصر وهو شغّال (شروط يوتيوب)
   https://developers.google.com/youtube/iframe_api_reference
   ===================================================================== */
(function(){
"use strict";
let apiP=null;
function loadAPI(){
 if(window.YT&&window.YT.Player)return Promise.resolve();
 if(apiP)return apiP;
 apiP=new Promise((res,rej)=>{
  const prev=window.onYouTubeIframeAPIReady;
  window.onYouTubeIframeAPIReady=()=>{try{prev&&prev()}catch(_){}res()};
  const s=document.createElement("script");s.src="https://www.youtube.com/iframe_api";s.async=true;
  s.onerror=()=>{apiP=null;rej(new Error("yt-api"))};
  document.head.appendChild(s);
  setTimeout(()=>{if(!(window.YT&&window.YT.Player)){apiP=null;rej(new Error("yt-api-timeout"))}},15000)});
 return apiP}

const PLAYING=1,BUFFERING=3,ENDED=0;

function mount(host,o){
 const s=+o.s||0,len=Math.max(1,(+o.e||s+12)-s),lo=-Math.min(Math.max(0,+o.pre||0),s);
 const box=document.createElement("div");box.className="ytp-host";
 const slot=document.createElement("div");box.appendChild(slot);
 host.appendChild(box);
 let P=null,ready=false,dead=false,want=!!o.autoplay,muted=!!o.muted,ended=false;
 let poll=0,stopT=0,lastTU=0,seekTo=null,seekAt=0,errored=false;
 const A={
  ontimeupdate:null,onended:null,onerror:null,onplaying:null,
  limit:len,
  get duration(){return len},
  get readyState(){return ready?4:0},
  get isConnected(){return !dead&&box.isConnected},
  get paused(){return !want},
  get ended(){return ended},
  get muted(){return muted},
  set muted(v){muted=!!v;if(ready){try{v?P.mute():P.unMute()}catch(_){}}},
  get pre(){return -lo},
  get currentTime(){
   if(seekTo!=null&&performance.now()-seekAt<700)return seekTo;
   seekTo=null;
   if(!ready)return lo;
   let t=0;try{t=P.getCurrentTime()-s}catch(_){}
   return Math.max(lo,Math.min(len,t))},
  set currentTime(v){v=Math.max(lo,Math.min(len,+v||0));seekTo=v;seekAt=performance.now();if(v<A.limit-.05)ended=false;
   if(ready){try{P.seekTo(s+v,true)}catch(_){}}schedule()},
  play(){want=true;ended=false;
   if(A.currentTime>=A.limit-.05&&A.limit>=len-.05)A.currentTime=lo;
   if(ready){try{muted?P.mute():P.unMute();P.playVideo()}catch(_){}}
   return new Promise((res,rej)=>{const t0=performance.now();
    const chk=()=>{if(dead||!want)return res();
     let st=-1;try{st=ready?P.getPlayerState():-1}catch(_){}
     if(st===PLAYING||st===BUFFERING)return res();
     if(performance.now()-t0>(ready?2600:15000)){
      /* المتصفح منع التشغيل بالصوت: الكود الحالي يكتم ويعيد المحاولة */
      if(ready&&!muted){want=false;return rej(new Error("autoplay-blocked"))}
      return res()}
     setTimeout(chk,150)};chk()})},
  pause(){want=false;clearTimeout(stopT);if(ready){try{P.pauseVideo()}catch(_){}}},
  destroy(){if(dead)return;dead=true;clearInterval(poll);clearTimeout(stopT);try{P&&P.destroy()}catch(_){}box.remove()}
 };
 function fail(code){if(errored||dead)return;errored=true;want=false;clearInterval(poll);try{A.onerror&&A.onerror({code})}catch(_){}}
 /* إيقاف دقيق عند limit بمؤقت محسوب بدل الانتظار للدورة الجاية */
 function schedule(){clearTimeout(stopT);if(!ready||!want)return;
  let st=-1;try{st=P.getPlayerState()}catch(_){}
  if(st!==PLAYING)return;
  const left=(A.limit-A.currentTime)*1000;
  if(left<=40){hit();return}
  stopT=setTimeout(()=>{if(A.currentTime>=A.limit-.08)hit();else schedule()},Math.max(0,left-25))}
 function hit(){if(!want)return;want=false;try{P.pauseVideo()}catch(_){}
  if(A.limit>=len-.05)ended=true;
  try{A.ontimeupdate&&A.ontimeupdate()}catch(_){}
  if(ended){try{A.onended&&A.onended()}catch(_){}}}
 function tick(){if(dead||!ready)return;
  let st=-1;try{st=P.getPlayerState()}catch(_){}
  if(want&&st===PLAYING&&A.currentTime>=A.limit-.04){hit();return}
  if(want&&st===ENDED){hit();return}
  const now=performance.now();if(want&&now-lastTU>240){lastTU=now;try{A.ontimeupdate&&A.ontimeupdate()}catch(_){}}}

 loadAPI().then(()=>{if(dead)return;
  const origin=/^https?:/.test(location.protocol)?location.origin:undefined;
  P=new YT.Player(slot,{
   host:"https://www.youtube-nocookie.com",
   videoId:o.id,width:"100%",height:"100%",
   playerVars:{autoplay:want?1:0,mute:muted?1:0,start:Math.floor(s+lo),controls:0,disablekb:1,fs:0,rel:0,playsinline:1,iv_load_policy:3,cc_load_policy:0,...(origin?{origin}:{})},
   events:{
    onReady(){if(dead)return;ready=true;
     try{muted?P.mute():P.unMute();P.seekTo(s+(seekTo!=null?seekTo:lo),true);want?P.playVideo():P.pauseVideo()}catch(_){}
     poll=setInterval(tick,50)},
    onStateChange(e){if(dead)return;if(e.data===PLAYING){schedule();try{A.onplaying&&A.onplaying()}catch(_){}}else clearTimeout(stopT)},
    onError(e){fail(e&&e.data)}}})
 }).catch(()=>fail("api"));
 /* إذا ما جهز خلال 20 ثانية نعتبره معطّل وننتقل لبديل */
 setTimeout(()=>{if(!ready&&!dead)fail("timeout")},20000);
 return A}

window.TFH_YT={mount,load:loadAPI};
})();
