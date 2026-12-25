(() => {
"use strict";
const menu=document.getElementById("menu"),links=document.getElementById("links");
function close(){if(!menu||!links)return;links.classList.remove("open");menu.setAttribute("aria-expanded","false");menu.setAttribute("aria-label","Open navigation");menu.querySelector("span").textContent="+";}
if(menu&&links&&!document.body.classList.contains("inner-page")){menu.addEventListener("click",()=>{if(links.classList.contains("open")){close();return}links.classList.add("open");menu.setAttribute("aria-expanded","true");menu.setAttribute("aria-label","Close navigation");menu.querySelector("span").textContent="−";});links.addEventListener("click",e=>{if(e.target.closest("a"))close()});}
else if(menu&&links&&location.pathname.endsWith("ai.html")){menu.addEventListener("click",()=>{if(links.classList.contains("open")){close();return}links.classList.add("open");menu.setAttribute("aria-expanded","true");menu.setAttribute("aria-label","Close navigation");menu.querySelector("span").textContent="−";});links.addEventListener("click",e=>{if(e.target.closest("a"))close()});}
document.addEventListener("keydown",e=>{if(e.key==="Escape"&&links?.classList.contains("open")){close();menu?.focus();}});
const reduce=matchMedia("(prefers-reduced-motion: reduce)").matches;
if(!reduce&&"IntersectionObserver" in window){document.body.classList.add("reveal-ready");const io=new IntersectionObserver(entries=>entries.forEach(e=>{if(e.isIntersecting){e.target.classList.add("in-view");io.unobserve(e.target)}}),{threshold:.08});document.querySelectorAll("[data-reveal]").forEach(el=>io.observe(el));}
const art=document.querySelector(".cover-art");if(art&&!reduce&&matchMedia("(pointer:fine)").matches){art.addEventListener("pointermove",e=>{const r=art.getBoundingClientRect();art.style.setProperty("--art-x",((e.clientX-r.left)/r.width-.5)*18+"px");art.style.setProperty("--art-y",((e.clientY-r.top)/r.height-.5)*15+"px");});art.addEventListener("pointerleave",()=>{art.style.setProperty("--art-x","0px");art.style.setProperty("--art-y","0px")});}
})();
