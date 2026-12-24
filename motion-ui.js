(() => {
"use strict";
const shell=document.querySelector(".portal-stage"),panel=document.querySelector("#world-panel");
if(!shell||!panel)return;
const tabs=[...shell.querySelectorAll("[data-world][role=tab]")];
const q=s=>document.querySelector(s);
const worlds=[
 {id:"repos",label:"OPEN SOURCE DISCOVERY",title:["Build","something."],description:"Explore trending GitHub repositories, organized by category with practical use cases.",link:"repos.html",cta:"Explore repositories",symbol:"GIT"},
 {id:"tools",label:"THE CREATIVE TOOLKIT",title:["Make","anything."],description:"Discover 32 categorized AI tools, from research and coding to filmmaking and 3D.",link:"ai.html",cta:"Explore AI tools",symbol:"FX"},
 {id:"student",label:"THE STUDENT EDIT",title:["Learn","without limits."],description:"Explore verified student benefits, free creative tools and learning opportunities in India.",link:"https://nagaprasathx6-commits.github.io/cinifx-student-offers/",cta:"Find student offers",symbol:"EDU"},
 {id:"creator",label:"BEHIND THE FRAME",title:["Meet","the creator."],description:"Discover Nagaprasath’s creative journey, skills and portfolio.",link:"portfolio.html",cta:"View the portfolio",symbol:"CINI"}
];
const reduce=matchMedia("(prefers-reduced-motion: reduce)").matches;
let current=0;
function select(i,focus=false){
 i=(i+worlds.length)%worlds.length;const w=worlds[i];current=i;
 tabs.forEach((t,k)=>{t.setAttribute("aria-selected",String(k===i));t.tabIndex=k===i?0:-1});
 panel.dataset.world=w.id;panel.setAttribute("aria-labelledby",tabs[i].id);
 q("#world-kicker").textContent=w.label;
 const title=q("#world-title");title.replaceChildren(document.createTextNode(w.title[0]),document.createElement("br"),document.createTextNode(w.title[1]));
 q("#world-description").textContent=w.description;
 const cta=q("#world-link");cta.href=w.link;cta.replaceChildren(document.createTextNode(w.cta+" "),Object.assign(document.createElement("span"),{textContent:"↗"}));
 if(w.id==="student"){cta.target="_blank";cta.rel="noopener noreferrer";}else{cta.removeAttribute("target");cta.removeAttribute("rel")}
 q("#world-symbol").textContent=w.symbol;q("#world-index").textContent="0"+(i+1)+" / 04";
 if(!reduce){panel.classList.remove("world-reveal");void panel.offsetWidth;panel.classList.add("world-reveal");}
 if(focus)tabs[i].focus();
}
tabs.forEach((t,i)=>{t.addEventListener("click",()=>select(i));t.addEventListener("keydown",e=>{let n=i;if(e.key==="ArrowRight")n=i+1;else if(e.key==="ArrowLeft")n=i-1;else if(e.key==="Home")n=0;else if(e.key==="End")n=worlds.length-1;else return;e.preventDefault();select(n,true)})});
const visual=q(".world-visual");
if(!reduce&&matchMedia("(pointer:fine)").matches){
 visual.addEventListener("pointermove",e=>{const r=visual.getBoundingClientRect();visual.style.setProperty("--mx",((e.clientX-r.left)/r.width-.5)*19+"deg");visual.style.setProperty("--my",((e.clientY-r.top)/r.height-.5)*-16+"deg");});
 visual.addEventListener("pointerleave",()=>{visual.style.setProperty("--mx","0deg");visual.style.setProperty("--my","0deg")});
}
let pending=false;const line=q(".site-scroll-progress i");
function measure(){pending=false;const y=scrollY,range=document.documentElement.scrollHeight-innerHeight;line.style.transform="scaleX("+Math.max(0,Math.min(1,y/Math.max(1,range)))+")";}
function update(){if(!pending){pending=true;requestAnimationFrame(measure)}}
addEventListener("scroll",update,{passive:true});addEventListener("resize",update);update();
if(!reduce&&"IntersectionObserver" in window){
 const observer=new IntersectionObserver(entries=>entries.forEach(e=>{e.target.classList.toggle("world-active",e.isIntersecting)}),{threshold:.12});observer.observe(panel);
 // Add restrained individual motion to the editorial items, including the asynchronously loaded headlines.
 const sections=[...document.querySelectorAll(".news-row,.route-list>a,.quick-links>a")];
 const reveal=new IntersectionObserver(entries=>entries.forEach(e=>{if(e.isIntersecting){e.target.classList.add("motion-enter");reveal.unobserve(e.target)}}),{threshold:.12});
 function observe(el){if(el.classList.contains("motion-armed"))return;el.classList.add("motion-armed");reveal.observe(el);}
 sections.forEach(observe);const list=q("#news-list");if(list)new MutationObserver(()=>list.querySelectorAll(".news-row").forEach(observe)).observe(list,{childList:true});
}
})();
