(() => {
 "use strict";
 if(window.self!==window.top)return;
 // Scoped to the CINI FX homepage; the visual controls never require vibration.
 const footer=document.querySelector(".site-footer");
 if(!footer||!document.body.classList.contains("reel-home")||document.getElementById("cinifx-touch-settings"))return;
 const key="cinifx-touch-feedback-v1",supported=typeof navigator.vibrate==="function";
 let enabled=false,saveAvailable=true,last=0;
 try{enabled=supported&&localStorage.getItem(key)==="on"}catch{saveAvailable=false}
 const section=document.createElement("section");
 section.id="cinifx-touch-settings";
 section.className="frame cinifx-touch-settings";
 section.setAttribute("aria-labelledby","cinifx-touch-title");
 section.innerHTML='<div class="cinifx-touch-copy"><strong id="cinifx-touch-title">Touch feedback</strong><p id="cinifx-touch-status" aria-live="polite"></p></div><div class="cinifx-touch-actions"><button type="button" id="cinifx-touch-toggle" aria-pressed="false" aria-describedby="cinifx-touch-status">Enable vibration</button><button type="button" id="cinifx-touch-preview" disabled>Try feedback</button></div>';
 const target=footer.querySelector(".footer-bottom");if(target)target.before(section);else footer.append(section);
 const toggle=section.querySelector("#cinifx-touch-toggle"),preview=section.querySelector("#cinifx-touch-preview"),status=section.querySelector("#cinifx-touch-status");
 function update(){
  toggle.disabled=!supported;
  toggle.setAttribute("aria-pressed",String(enabled));
  toggle.textContent=supported?(enabled?"Disable vibration":"Enable vibration"):"Unavailable";
  preview.disabled=!supported||!enabled;
  status.textContent=!supported?"This browser does not expose web vibration (often the case on iPhone/iPad). Visual feedback still works.":(enabled?"On for selected touch controls. Device hardware may ignore vibration.":"Off by default. Enable short vibration pulses for selected touch controls.")+(saveAvailable?"":" Preference is session-only in this browser.");
 }
 function save(){try{localStorage.setItem(key,enabled?"on":"off")}catch{saveAvailable=false}}
 function pulse(){
  if(!supported||!enabled||document.hidden)return false;
  const now=performance.now();
  if(now-last<150&&last>0)return false;
  last=now;
  try{return navigator.vibrate(12)!==false}catch{return false}
 }
 toggle.addEventListener("click",()=>{if(!supported)return;enabled=!enabled;save();update()});
 preview.addEventListener("click",e=>{
  if(!e.isTrusted||!enabled)return;
  if(pulse())status.textContent="Feedback requested. If you did not feel it, your device may ignore web vibration.";
  else status.textContent="No vibration was confirmed. Check your browser or device settings; visual feedback is unaffected.";
 });
 // Only real, deliberate touchscreen clicks on selected interaction controls.
 // No hover, scroll, automatic animation, ordinary links, or synthetic clicks trigger a pulse.
 const selected="#menu,#launch-pause,#hero-mode-toggle,#reset-view,.film-step,[data-world],[data-lab-frame]";
 document.addEventListener("click",e=>{
  if(!e.isTrusted||e.pointerType!=="touch"||!(e.target instanceof Element))return;
  const control=e.target.closest(selected);
  if(!control||control.matches(":disabled,[aria-disabled='true']"))return;
  pulse();
 });
 update();
})();
