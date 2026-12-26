(() => {
 "use strict";
 const KEY="cinifx-feedback-v2", OLD="cinifx-touch-feedback-v1";
 const button=document.getElementById("feedback-toggle"), panel=document.getElementById("feedback-panel");
 if(!button||!panel)return;
 const sound=document.getElementById("feedback-sound"),touch=document.getElementById("feedback-touch"), status=document.getElementById("feedback-status"), demo=document.getElementById("feedback-demo"), close=document.getElementById("feedback-close");
 let prefs={sound:false,touch:false},persist=true,last=0;
 try{const old=localStorage.getItem(KEY);if(old){const p=JSON.parse(old);prefs={sound:p.sound===true,touch:p.touch===true}}else prefs.touch=localStorage.getItem(OLD)==="on"}catch{persist=false}
 const contexts=new WeakMap(),bound=new WeakSet();
 function supported(win){return typeof win.navigator.vibrate==="function"}
 function soundSupported(win){return typeof (win.AudioContext||win.webkitAudioContext)==="function"}
 function save(){try{localStorage.setItem(KEY,JSON.stringify(prefs))}catch{persist=false}}
 function update(){
  sound.checked=prefs.sound;touch.checked=prefs.touch;touch.disabled=!supported(window);
  button.setAttribute("aria-pressed",String(prefs.sound||prefs.touch&&supported(window)));
  button.setAttribute("aria-label","Feedback settings. "+(prefs.sound?"Sound on. ":"Sound off. ")+(prefs.touch&&supported(window)?"Touch on.":"Touch off or unavailable."));
  status.textContent=(soundSupported(window)?"Sound plays only after a click or tap. ":"Web Audio is unavailable on this browser. ")+(supported(window)?"Vibration is requested on compatible touch devices; hardware may ignore it.":"This browser does not expose vibration (including most iPhone browsers). Sound is the alternative.")+(persist?"":" Preferences are session-only.");
 }
 function clickSound(doc){
  const win=doc.defaultView;if(!win||!soundSupported(win))return;
  try{
   let ac=contexts.get(doc);
   if(!ac||ac.state==="closed"){const C=win.AudioContext||win.webkitAudioContext;ac=new C();contexts.set(doc,ac)}
   let play=()=>{
    if(ac.state!=="running"||doc.hidden)return;
    const length=Math.max(32,Math.round(ac.sampleRate*0.032)),buf=ac.createBuffer(1,length,ac.sampleRate),data=buf.getChannelData(0);
    // Low-level, short nonmusical contact tick; no soundtrack or asset download.
    for(let i=0;i<length;i++){const t=i/length;data[i]=(Math.random()*2-1)*Math.exp(-t*9)*Math.min(1,t*16)*0.32;}
    const src=ac.createBufferSource(),filter=ac.createBiquadFilter(),level=ac.createGain();
    src.buffer=buf;filter.type="bandpass";filter.frequency.value=1800;filter.Q.value=.65;level.gain.value=.18;
    src.connect(filter);filter.connect(level);level.connect(ac.destination);src.start();src.onended=()=>{try{src.disconnect();filter.disconnect();level.disconnect()}catch{}};
   };
   if(ac.state==="suspended"||ac.state==="interrupted")ac.resume().then(play).catch(()=>{});else play();
  }catch{}
 }
 function feedback(doc,event,force=false){
  if(!event?.isTrusted||doc.hidden)return;
  const now=performance.now();if(!force&&now-last<85)return;last=now;
  if(prefs.sound)clickSound(doc);
  const win=doc.defaultView;
  if(prefs.touch&&win&&supported(win)&&(force||event.pointerType==="touch")){
    try{win.navigator.vibrate(10)}catch{}
  }
 }
 function bind(doc){
  if(!doc||bound.has(doc))return;bound.add(doc);
  doc.addEventListener("click",event=>{
   if(!event.isTrusted||!event.target?.closest)return;
   const control=event.target.closest("button,a[href],[role=button],[role=tab],input[type=checkbox],input[type=radio],summary");
   if(!control||control.matches(":disabled,[aria-disabled='true']")||control.closest("[data-feedback-ignore],[contenteditable=true]"))return;
   if(control.closest("#feedback-panel")||control.id==="feedback-toggle")return;
   feedback(doc,event);
  },true);
 }
 button.addEventListener("click",e=>{if(panel.open)panel.close();else panel.showModal();button.setAttribute("aria-expanded",String(panel.open))});
 panel.addEventListener("close",()=>button.setAttribute("aria-expanded","false"));
 close.addEventListener("click",()=>panel.close());
 sound.addEventListener("change",e=>{prefs.sound=sound.checked;save();update();if(prefs.sound)feedback(document,e,true)});
 touch.addEventListener("change",e=>{prefs.touch=touch.checked;save();update();if(prefs.touch)feedback(document,e,true)});
 demo.addEventListener("click",e=>{feedback(document,e,true);status.textContent=(!prefs.sound&&!prefs.touch?"Enable sound or touch first.":"Feedback requested. Browser/device settings may affect whether you hear or feel it.")});
 window.addEventListener("storage",e=>{if(e.key===KEY)try{const p=JSON.parse(e.newValue||"{}");prefs={sound:p.sound===true,touch:p.touch===true};update()}catch{}});
 bind(document);function bindFrame(frame){if(!frame)return;frame.addEventListener("load",()=>{try{bind(frame.contentDocument)}catch{}});try{bind(frame.contentDocument)}catch{}}
 document.querySelectorAll(".workspace-frame").forEach(bindFrame);window.addEventListener("cinifx-frame-created",e=>bindFrame(e.detail?.frame));
 update();
})();
