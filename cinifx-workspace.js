(() => {
"use strict";
const base = new URL("./", location.href), origin = location.origin;
const owned = ["Pocket-Studio", "cinifx-student-offers", "Agent-Relay"].map(p=>new URL("../"+p+"/",base).pathname);
const groups = [
 {label:"Home", routes:[["Home","home.html"]]},
 {label:"Studio", routes:[["Studio Pro","studio-suite.html"],["Windows App","studio-suite.html#desktop-app"],["Media Editor","studio-media.html"],["Audio Editor","studio-media.html?mode=audio"],["Color Grade","studio-grade.html"],["Captions","studio-captions.html"],["Rotoscope","studio-roto.html"],["Chroma Key Studio","studio-keyer.html"],["3D Studio","studio-3d.html"],["Graphics Editor","studio-editor.html"],["Presets & Templates","studio-library.html"]]},
 {label:"FX Browser",routes:[["FX Browser","fx-browser.html"]]},
 {label:"Toolkit",routes:[["Creator Workbench","creator-workbench.html"],["Creator Planner","creator-planner.html"],["Media Fix Lab","media-fix-lab.html"],["Cinema Lab","cinema-lab.html"],["Agent Relay","../Agent-Relay/"],["Drive Save","drive-save.html"]]},
 {label:"Drop",routes:[["CINI FX Drop","cinifx-drop.html"]]},
 {label:"Essentials",routes:[["All everyday utilities","essentials.html"]]},
 {label:"Public Services",routes:[["Government & public services","public-services.html"]]},
 {label:"Pocket Studio",routes:[["Overview","../Pocket-Studio/"],["Work Studio & Downloads","../Pocket-Studio/#downloads"],["Smart Scanner","../Pocket-Studio/pocket-scanner.html"],["Documents","../Pocket-Studio/pocket-documents.html"],["Presentations","../Pocket-Studio/pocket-design.html?mode=slides"],["Design Canvas","../Pocket-Studio/pocket-design.html?mode=design"],["Spreadsheets","../Pocket-Studio/pocket-spreadsheet.html"],["All utilities","../Pocket-Studio/#all"]]},
 {label:"AI Tools",routes:[["AI Tools","ai.html"],["Prompt Studio","ai.html#prompt-studio"]]},
 {label:"Repos",routes:[["GitHub Repositories","repos.html"]]},
 {label:"Student Offers",routes:[["Student Offers","../cinifx-student-offers/"]]},
 {label:"Learning",routes:[["Learning Library","learning.html"],["Creative Quiz","learning.html#quiz"]]},
 {label:"Arcade",routes:[["CINI DASH","arcade.html"],["Neon Atlas","neon-atlas.html"],["Interactive Universe","universe.html"]]},
 {label:"Portfolio",routes:[["Portfolio","portfolio.html"]]}
];
const licenses=["DROP-PEERJS-LICENSE.html","DROP-QR-LICENSE.html","DROP-SCANNER-LICENSE.html","STUDIO-SFX-LICENSE.html","cinema-diffusers-LICENSE.html","mobile-preview.html"];
const known=new Set(groups.flatMap(g=>g.routes.map(r=>new URL(r[1],base).pathname)).concat(licenses.map(r=>new URL(r,base).pathname)));
const frame=document.getElementById("workspace"), nav=document.getElementById("primary-nav"), sub=document.getElementById("subnav"), trail=document.getElementById("trail"), loading=document.getElementById("loading"), dir=document.getElementById("directory"), browse=document.getElementById("browse"), search=document.getElementById("tool-search"), list=document.getElementById("directory-list");
let active=null, timer=null, bound=null, sequence=0;
function resolve(value) {
 try{
  const u=new URL(value,base);
  if(u.origin!==origin || u.username || u.password)return null;
  if(u.pathname===base.pathname || u.pathname===base.pathname+"index.html"){
    const target=u.searchParams.get("view");
    if(target){if(target.length>1600 || target.includes("index.html?view="))return null;const nested=new URL(target,base);if(nested.pathname===base.pathname||nested.pathname===base.pathname+"index.html")return null;return resolve(nested.href)}
    return new URL("home.html"+u.hash,base);
  }
  if(!known.has(u.pathname)&&!owned.some(p=>u.pathname.startsWith(p)))return null;
  // Allow only owned HTML applications, not downloads or backend resources.
  if(!u.pathname.endsWith("/")&&!/\.html$/i.test(u.pathname))return null;
  if(u.pathname===base.pathname+"fx-browser.html")u.searchParams.set("v","external-tabs-3");
  if(u.pathname===base.pathname+"studio-suite.html"&&!u.searchParams.has("v"))u.searchParams.set("v","creative-workspace-2");
  if(u.pathname===owned[1]&&!u.searchParams.has("v"))u.searchParams.set("v","unique-visuals-20261226b");
  return u;
 }catch{return null}
}
function same(a,b){return a&&b&&a.href===b.href}
function routeFor(u){
 for(const group of groups){
  const exact=group.routes.find(r=>same(resolve(r[1]),u));
  if(exact)return {group,label:exact[0]};
 }
 for(const group of groups){
  const found=group.routes.find(r=>{const p=new URL(r[1],base).pathname;return p.endsWith("/")?u.pathname.startsWith(p):u.pathname===p});
  if(found)return {group,label:found[0]};
 }
 if(u.pathname.includes("DROP-"))return {group:groups.find(g=>g.label==="Drop"),label:"Open-source license"};
 return {group:groups[1],label:"Workspace resource"};
}
function shellHref(u){
 const s=new URL("./",base);
 if(u.pathname!==base.pathname+"home.html"||u.search)s.searchParams.set("view",u.pathname+u.search+u.hash);
 else s.hash=u.hash;
 return s;
}
function anchor(text,route){
 const a=document.createElement("a");const u=resolve(route);a.href=shellHref(u).href;a.dataset.route=route;a.textContent=text;return a;
}
function draw(u){
 const {group,label}=routeFor(u);
 nav.replaceChildren(...groups.map(g=>{const a=anchor(g.label,g.routes[0][1]);if(g===group)a.setAttribute("aria-current","page");return a}));
 sub.hidden=group.routes.length<2;sub.replaceChildren(...group.routes.map(r=>{const a=anchor(r[0],r[1]);if(r[0]===label)a.setAttribute("aria-current","page");return a}));
 trail.hidden=group===groups[0];trail.classList.toggle("drop-trail",u.pathname===base.pathname+"cinifx-drop.html");document.getElementById("current-label").textContent=label;const hint=trail.querySelector(".save-hint");if(hint)hint.textContent=u.pathname===base.pathname+"cinifx-drop.html"?"Save received files before changing tabs; switching ends the transfer.":"Save your work before switching tools.";
 document.getElementById("standalone").href=u.href;
 frame.title="CINI FX · "+label;document.title="CINI FX — "+label;
 const current=nav.querySelector("[aria-current]"); if(current && (current.offsetLeft<nav.scrollLeft || current.offsetLeft+current.offsetWidth>nav.scrollLeft+nav.clientWidth))nav.scrollLeft=current.offsetLeft-nav.offsetLeft-12;
}
function setRoute(value,mode="push"){
 const u=resolve(value);if(!u)return false;
 if(same(u,active))return true;
 const before=active; active=u;draw(u);
 if(mode!=="none"){const target=shellHref(u);if(target.href!==location.href)history[mode==="replace"?"replaceState":"pushState"]({view:u.href},"",target)}
 // Same document fragments do not reload the active tool.
 if(before && before.pathname===u.pathname && before.search===u.search && before.hash!==u.hash){
  try{const doc=frame.contentDocument;if(doc && doc.location.pathname===u.pathname){frame.contentWindow.location.hash=u.hash||"#";return true}}catch{}
 }
 loading.hidden=false;clearTimeout(timer);const check=++sequence;timer=setTimeout(()=>{if(check===sequence)loading.hidden=true},9000);
 if(before && frame.contentWindow){try{frame.contentWindow.location.replace(u.href)}catch{frame.src=u.href}}else{frame.src=u.href;}
 return true
}
function fromLocation(){
 const page=new URL(location.href);
 return resolve(page.searchParams.get("view")||"home.html"+page.hash)||resolve("home.html");
}
function modified(e){return e.button!==0||e.ctrlKey||e.metaKey||e.shiftKey||e.altKey;}
function closeDirectory(){if(dir.open)dir.close();browse.setAttribute("aria-expanded","false")}
document.addEventListener("click",e=>{
 const a=e.target.closest("a[data-route],#brand");
 if(!a||modified(e))return;
 e.preventDefault();setRoute(a.dataset.route||"home.html");closeDirectory();
});
frame.addEventListener("load",()=>{
 clearTimeout(timer);loading.hidden=true;
 try{
 const doc=frame.contentDocument;if(!doc||!doc.location||doc.location.href==="about:blank")return;
 const actual=resolve(doc.location.href);if(!actual)return;
 // Avoid an accidental nested workspace when legacy scripts open index.html.
 if(doc.location.pathname===base.pathname||doc.location.pathname===base.pathname+"index.html"){
   active=null;setRoute(actual.href,"replace");return;
 }
 const requested=active; if(!same(actual,requested)){active=actual;draw(actual);history.replaceState({view:actual.href},"",shellHref(actual))}
 if(doc===bound)return;bound=doc;
 doc.addEventListener("click",e=>{
   if(modified(e)||e.defaultPrevented)return;
   const a=e.target.closest && e.target.closest("a[href],area[href]");if(!a||a.hasAttribute("download"))return;
   let raw;try{raw=new URL(a.href,doc.baseURI)}catch{return}
   if(raw.protocol!=="https:"&&raw.protocol!=="http:")return;
   const target=resolve(raw.href);
   if(target){
    // Leave in-tool fragment interactions untouched; synchronize via hashchange.
    if(raw.pathname===doc.location.pathname&&raw.search===doc.location.search&&raw.hash && a.target!=="_blank")return;
    e.preventDefault();setRoute(target.href);return;
   }
   // Official third-party destinations stay external rather than being proxied.
   if(raw.origin!==origin && (!a.target||a.target==="_self"||a.target==="_top"||a.target==="_parent")){
    a.target="_blank";a.rel="noopener noreferrer";
   }
 },true);
 frame.contentWindow.addEventListener("hashchange",()=>{
   const updated=resolve(frame.contentWindow.location.href);
   if(updated && !same(updated,active)){active=updated;draw(updated);history.replaceState({view:updated.href},"",shellHref(updated))}
 });
 }catch{ /* Cross-origin content is never routed by the directory. */ }
});
window.addEventListener("popstate",()=>setRoute(fromLocation().href,"none"));
function renderDirectory(){
 const q=search.value.trim().toLowerCase();list.replaceChildren();
 for(const g of groups){const routes=g.routes.filter(r=>(g.label+" "+r[0]+" "+r[1]).toLowerCase().includes(q));if(!routes.length)continue;
 const section=document.createElement("section");section.className="directory-group"; const covers={Home:"cinifx-launch-visual.webp",Studio:"studio-template-atlas.webp","Student Offers":"student-editorial.webp",Arcade:"dash-key-art-final.webp",Portfolio:"founder.webp"};if(covers[g.label]&&!q){const cover=document.createElement("img");cover.className="directory-cover";cover.src=new URL(covers[g.label],base);cover.alt="";cover.loading="lazy";cover.decoding="async";section.append(cover)}const h=document.createElement("h2");h.textContent=g.label;const grid=document.createElement("div");grid.className="directory-grid";
 routes.forEach(r=>{const a=anchor(r[0],r[1]);const i=document.createElement("span");i.setAttribute("aria-hidden","true");i.textContent="→";a.append(i);grid.append(a)});
 section.append(h,grid);list.append(section)}
 if(!list.childElementCount){const p=document.createElement("p");p.className="directory-empty";p.textContent="No matching tools. Try a different search.";list.append(p)}
}
browse.addEventListener("click",()=>{renderDirectory();dir.showModal();browse.setAttribute("aria-expanded","true");search.focus()});
document.getElementById("close-dir").addEventListener("click",closeDirectory);
dir.addEventListener("close",()=>browse.setAttribute("aria-expanded","false"));
dir.addEventListener("click",e=>{if(e.target===dir){const b=dir.getBoundingClientRect();if(e.clientX<b.left||e.clientX>b.right||e.clientY<b.top||e.clientY>b.bottom)closeDirectory()}});
search.addEventListener("input",renderDirectory);
const initial=fromLocation();setRoute(initial.href,"none");
})();
