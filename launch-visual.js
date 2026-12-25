(() => {
  "use strict";
  const visual=document.getElementById("launch-visual"), scene=document.getElementById("launch-scene");
  const mode=document.getElementById("hero-mode-toggle"),pause=document.getElementById("launch-pause");
  const enter=document.getElementById("launch-enter"),status=document.getElementById("launch-spark-status");
  if(!visual||!mode||!scene||!pause||!enter)return;
  const reduced=matchMedia("(prefers-reduced-motion: reduce)"), fine=matchMedia("(pointer: fine)");
  let paused=false,active=true,raf=0,px=0,py=0;
  const sparks=new Set();
  function setPaused(on){paused=on;visual.classList.toggle("is-paused",on);pause.setAttribute("aria-pressed",String(on));pause.textContent=on?"▶ Resume":"Ⅱ Pause"; if(on)reset();document.dispatchEvent(new CustomEvent("cini:portal-pause",{detail:on}));}
  function reset(){px=0;py=0;apply();}
  function apply(){if(raf)return;raf=requestAnimationFrame(()=>{raf=0;scene.style.setProperty("--px",px*12+"px");scene.style.setProperty("--py",py*10+"px");scene.style.setProperty("--rx",-py*3+"deg");scene.style.setProperty("--ry",px*4+"deg");});}
  function changeMode(){const title=document.body.dataset.heroMode!=="title";document.body.dataset.heroMode=title?"title":"portal";mode.setAttribute("aria-pressed",String(title));mode.textContent=title?"◉ Lens scene":"◇ Live 3D title";document.dispatchEvent(new Event("cini:hero-mode"));}
  mode.addEventListener("click",e=>{e.stopPropagation();changeMode()});
  pause.addEventListener("click",e=>{e.stopPropagation();setPaused(!paused)});
  visual.addEventListener("pointermove",e=>{if(document.getElementById("hero3d-canvas")||paused||reduced.matches||!fine.matches||!active||document.body.dataset.heroMode!=="portal")return;const r=visual.getBoundingClientRect();px=(e.clientX-r.left)/r.width-.5;py=(e.clientY-r.top)/r.height-.5;apply();},{passive:true});
  visual.addEventListener("pointerleave",reset);
  visual.querySelectorAll("[data-spark]").forEach(b=>b.addEventListener("click",e=>{e.stopPropagation();const i=b.dataset.spark;if(sparks.has(i))return;sparks.add(i);b.classList.add("collected");b.disabled=true;status.textContent=sparks.size===3?"ALL SPARKS FOUND!":"SPARKS 0"+sparks.size+" / 03";}));
  enter.addEventListener("click",e=>{if(reduced.matches)return;e.preventDefault();visual.classList.add("is-launching");setTimeout(()=>{document.querySelector("#explore").scrollIntoView({behavior:"smooth"});setTimeout(()=>visual.classList.remove("is-launching"),800)},330)});
  new IntersectionObserver(([entry])=>{active=entry.isIntersecting;if(!active)reset();visual.style.setProperty("--active",active?"1":"0");visual.classList.toggle("is-paused",!active||paused);},{threshold:.1}).observe(visual);
  if(reduced.matches)setPaused(true);
  reduced.addEventListener?.("change",e=>{if(e.matches)setPaused(true)});
})();
