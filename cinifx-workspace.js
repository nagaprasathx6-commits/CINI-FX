(() => {
"use strict";
const base = new URL("./", location.href), origin = location.origin;
const owned = ["Pocket-Studio", "cinifx-student-offers", "Agent-Relay"].map(p=>new URL("../"+p+"/",base).pathname);
const groups = [
 {label:"Home", routes:[["Home","workspace-home.html"],["Cinematic experience","home.html"]]},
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
const licenses=["privacy.html","fx-browser-downloads.html","DROP-PEERJS-LICENSE.html","DROP-QR-LICENSE.html","DROP-SCANNER-LICENSE.html","STUDIO-SFX-LICENSE.html","cinema-diffusers-LICENSE.html","mobile-preview.html"];
const known=new Set(groups.flatMap(g=>g.routes.map(r=>new URL(r[1],base).pathname)).concat(licenses.map(r=>new URL(r,base).pathname)));
const host=document.getElementById("frame-stack"),nav=document.getElementById("primary-nav"),sub=document.getElementById("subnav"),trail=document.getElementById("trail"),loading=document.getElementById("loading"),dir=document.getElementById("directory"),browse=document.getElementById("browse"),search=document.getElementById("tool-search"),list=document.getElementById("directory-list"),tabs=document.getElementById("open-tabs"),notice=document.getElementById("workspace-notice"),retry=document.getElementById("retry-view");
const MAX=6, sessions=new Map(), RECENT="cinifx-recent-tools-v1", FAVORITES="cinifx-favorite-tools-v1";
let active=null, uid=0, messageTimer=0;
const keywords={
 "studio-media.html":"video editor trim cut merge audio edit sound timeline வீடியோ தொகுப்பு ஒலி",
 "studio-keyer.html":"remove green screen blue screen chroma key background பச்சை பின்னணி",
 "studio-grade.html":"color grading exposure lut contrast வண்ணம்",
 "studio-roto.html":"rotoscope mask cutout tracking",
 "studio-captions.html":"subtitles tamil speech srt captions தமிழ் வசனம்",
 "studio-editor.html":"design graphics poster thumbnail",
 "pocket-documents.html":"word document docx letter pdf ஆவணம் கடிதம்",
 "pocket-spreadsheet.html":"excel spreadsheet xlsx கணக்கு",
 "pocket-design.html":"canva powerpoint pptx slide presentation poster",
 "pocket-scanner.html":"scan scanner pdf ocr document ஸ்கேன் ஆவணம்",
 "cinifx-drop.html":"airdrop local send file transfer nearby share wifi கோப்பு பகிர்வு",
 "public-services.html":"ration card government aadhaar tnpsc குடும்ப அட்டை அரசு வேலை சான்றிதழ்",
 "cinifx-student-offers":"students free software education discounts மாணவர் சலுகைகள் இலவசம்",
 "essentials.html":"qr calculator pdf everyday timer",
 "drive-save.html":"google cloud export backup drive",
 "fx-browser.html":"browser search web இணையம்"
};
function resolve(value) {
 try{
  const u=new URL(value,base);
  if(u.origin!==origin||u.username||u.password)return null;
  if(u.pathname===base.pathname||u.pathname===base.pathname+"index.html"){
    const t=u.searchParams.get("view");
    if(t){if(t.length>1600)return null;const n=new URL(t,base);if(n.pathname===base.pathname||n.pathname===base.pathname+"index.html")return null;return resolve(n.href)}
    return new URL((u.hash?"home.html":"workspace-home.html")+u.hash,base);
  }
  if(!known.has(u.pathname)&&!owned.some(p=>u.pathname.startsWith(p)))return null;
  if(!u.pathname.endsWith("/")&&!/\.html$/i.test(u.pathname))return null;
  if(u.pathname===base.pathname+"fx-browser.html")u.searchParams.set("v","elevate1");
  if(u.pathname===base.pathname+"studio-suite.html"&&!u.searchParams.has("v"))u.searchParams.set("v","creative-workspace-2");
  return u;
 }catch{return null}
}
function key(u){return u.pathname+u.search}
function routeFor(u){
 for(const g of groups){const exact=g.routes.find(r=>resolve(r[1])?.href===u.href);if(exact)return{group:g,label:exact[0]}}
 for(const g of groups){const r=g.routes.find(r=>{const p=new URL(r[1],base).pathname;return p.endsWith("/")?u.pathname.startsWith(p):u.pathname===p});if(r)return{group:g,label:r[0]}}
 return {group:groups[1],label:u.pathname.split("/").pop().replace(/[-.]/g," ")||"Workspace resource"};
}
function shellHref(u){const s=new URL("./",base);if(u.pathname!==base.pathname+"workspace-home.html"||u.search||u.hash)s.searchParams.set("view",u.pathname+u.search+u.hash);return s}
function anchor(text,route){const a=document.createElement("a"),u=resolve(route);if(!u)return a;a.href=shellHref(u).href;a.dataset.route=route;a.textContent=text;return a}
function read(keyName){try{const v=JSON.parse(localStorage.getItem(keyName)||"[]");return Array.isArray(v)?v.filter(x=>typeof x==="string"&&resolve(x)).slice(0,20):[]}catch{return[]}}
function store(keyName,arr){try{localStorage.setItem(keyName,JSON.stringify(arr.slice(0,20)))}catch{}}
function info(text){notice.textContent=text;notice.hidden=!text;clearTimeout(messageTimer);if(text)messageTimer=setTimeout(()=>notice.hidden=true,8000)}
function stateRisk(s){return s.state?.busy||s.state?.dirty||(!s.state&&s.editable)}
function editable(u){return !["workspace-home.html","home.html","repos.html","learning.html","portfolio.html","privacy.html","fx-browser-downloads.html"].includes(u.pathname.split("/").pop())}
function canClose(s){if(!stateRisk(s))return true;return confirm((s.state?.detail||"This tool may contain unsaved work or ongoing processing.")+" Close it anyway? Export or save work first if necessary.")}
function renderTabs(){
 tabs.replaceChildren();
 for(const s of sessions.values()){
  const entry=document.createElement("div");entry.className="open-tab";if(s===active)entry.dataset.active="true";
  const a=anchor(routeFor(s.url).label,s.url.href);a.setAttribute("aria-current",s===active?"page":"false");entry.append(a);
  if(s.state?.dirty||s.state?.busy){const badge=document.createElement("span");badge.className="tab-dot";badge.setAttribute("aria-label",s.state.busy?"Processing":"Unsaved");entry.append(badge)}
  const close=document.createElement("button");close.type="button";close.textContent="×";close.setAttribute("aria-label","Close "+routeFor(s.url).label);close.addEventListener("click",()=>closeSession(s));entry.append(close);tabs.append(entry)
 }
 tabs.hidden=sessions.size<=1;
}
function showStatus(s){
 loading.hidden=s.loaded&&!s.failed;
 retry.hidden=!s.failed;
 document.getElementById("loading-text").textContent=s.failed?"This page may not have loaded. Retry or open separately.":"Opening workspace…";
 const hint=trail.querySelector(".save-hint");
 hint.textContent=s.state?.detail|| (s.editable?"Tool stays open while switching. Save before closing.":"");
 document.getElementById("favorite-tool").setAttribute("aria-pressed",String(read(FAVORITES).includes(key(s.url))));
}
function draw(s){
 const u=s.url,{group,label}=routeFor(u);const primaryNames=["Home","Studio","Pocket Studio","Student Offers","Essentials","Drop","Public Services"];
 const primary=primaryNames.map(label=>groups.find(g=>g.label===label)).filter(Boolean);
 nav.replaceChildren(...primary.map(g=>{const a=anchor(g.label==="Studio"?"Create":g.label==="Pocket Studio"?"Work":g.label==="Student Offers"?"Students":g.label==="Essentials"?"Everyday":g.label,g.routes[0][1]);if(g===group)a.setAttribute("aria-current","page");return a}));
 const more=document.createElement("button");more.type="button";more.textContent="More";more.className="nav-more";more.addEventListener("click",openDirectory);if(!primary.includes(group))more.setAttribute("aria-current","page");nav.append(more);
 sub.hidden=group.routes.length<2||group===groups[0];sub.replaceChildren(...group.routes.map(r=>{const a=anchor(r[0],r[1]);if(r[0]===label)a.setAttribute("aria-current","page");return a}));
 trail.hidden=u.pathname===base.pathname+"workspace-home.html";document.getElementById("current-label").textContent=label;document.getElementById("standalone").href=u.href;
 document.title="CINI FX — "+label;s.frame.title="CINI FX · "+label;renderTabs();showStatus(s);
}
function permissions(u){
 const p=u.pathname;
 if(p.endsWith("pocket-scanner.html"))return "camera 'self'";
 if(p.endsWith("cinifx-drop.html"))return "camera 'self'; clipboard-write 'self'";
 if(p.endsWith("studio-media.html")||p.endsWith("studio-captions.html"))return "microphone 'self'; autoplay 'self'; fullscreen 'self'";
 if(p.endsWith("studio-3d.html")||p.endsWith("home.html")||p.endsWith("arcade.html")||p.endsWith("fx-browser.html"))return "fullscreen 'self'; autoplay 'self'";
 return "";
}
function historySet(u,mode){if(mode==="none")return;const target=shellHref(u);if(target.href!==location.href)history[mode==="replace"?"replaceState":"pushState"]({view:u.href},"",target)}
function record(s){if(s.url.pathname===base.pathname+"workspace-home.html")return;const k=key(s.url);store(RECENT,[k,...read(RECENT).filter(x=>x!==k)])}
function activate(s,mode="push"){
 if(active&&active!==s){active.frame.hidden=true;active.frame.removeAttribute("id");active.frame.setAttribute("aria-hidden","true");try{active.frame.contentWindow.postMessage({type:"cinifx:visibility",version:1,visible:false},origin)}catch{}}
 active=s;s.frame.hidden=false;s.frame.id="workspace";s.frame.removeAttribute("aria-hidden");try{s.frame.contentWindow.postMessage({type:"cinifx:visibility",version:1,visible:true},origin)}catch{}
 draw(s);historySet(s.url,mode);record(s);
}
function closeSession(s){
 if(!canClose(s))return;
 const was=s===active;clearTimeout(s.timer);sessions.delete(s.id);s.frame.remove();
 if(was){active=null;const n=[...sessions.values()].at(-1);if(n)activate(n);else setRoute("workspace-home.html") }
 else renderTabs();
}
function arm(s){s.loaded=false;s.failed=false;clearTimeout(s.timer);s.timer=setTimeout(()=>{if(!s.loaded){s.failed=true;if(s===active)showStatus(s)}},12000);if(s===active)showStatus(s)}
function setRoute(value,mode="push"){
 const u=resolve(value);if(!u){info("This address is not an available CINI FX workspace tool.");return false}
 if(active?.url.href===u.href)return true;
 if(active?.state?.busy&&active.url.pathname.includes("studio-")){info("This studio is processing or exporting. Wait for completion before switching to protect your result.");return false;}
 let s=[...sessions.values()].find(x=>key(x.url)===key(u));
 if(s){if(s.url.hash!==u.hash){s.url=u;try{s.frame.contentWindow.location.hash=u.hash||"#"}catch{}}activate(s,mode);return true}
 if(sessions.size>=MAX){info("Six tools are open. Close an unused tool before opening another; no open work was discarded.");return false}
 const f=document.createElement("iframe");f.className="workspace-frame";f.referrerPolicy="strict-origin-when-cross-origin";f.setAttribute("allow",permissions(u)||"camera 'none'; microphone 'none'; display-capture 'none'; geolocation 'none'; payment 'none'");
 f.setAttribute("allowfullscreen","");
 s={id:++uid,url:u,frame:f,editable:editable(u),state:null,loaded:false,failed:false,timer:null};sessions.set(s.id,s);
 f.addEventListener("load",()=>loaded(s));f.src=u.href;host.append(f);
 window.dispatchEvent(new CustomEvent("cinifx-frame-created",{detail:{frame:f}}));activate(s,mode);arm(s);return true
}
function loaded(s){
 if(!sessions.has(s.id))return;
 try{
  const doc=s.frame.contentDocument;if(!doc||doc.location.href==="about:blank")return;
  clearTimeout(s.timer);
  const u=resolve(doc.location.href);if(!u){s.failed=true;if(s===active)showStatus(s);return}
  s.loaded=true;s.failed=false;
  if(doc.location.pathname===base.pathname||doc.location.pathname===base.pathname+"index.html"){s.frame.src=u.href;arm(s);return}
  s.url=u;s.editable=editable(u);if(s===active){draw(s);historySet(u,"replace")}
  const w=s.frame.contentWindow;w.postMessage({type:"cinifx:lifecycle-query",version:1},origin);
  if(s.bound===doc)return;s.bound=doc;
  doc.addEventListener("click",e=>{
   if(e.button!==0||e.ctrlKey||e.metaKey||e.shiftKey||e.altKey||e.defaultPrevented)return;
   const a=e.target.closest?.("a[href],area[href]");if(!a||a.hasAttribute("download"))return;
   let raw;try{raw=new URL(a.href,doc.baseURI)}catch{return}
   if(!["https:","http:"].includes(raw.protocol))return;
   const target=resolve(raw.href);
   if(target){if(raw.pathname===doc.location.pathname&&raw.search===doc.location.search&&raw.hash&&a.target!=="_blank")return;e.preventDefault();setRoute(target.href);return}
   if(!a.target||["_self","_top","_parent"].includes(a.target)){a.target="_blank";a.rel="noopener noreferrer"}
  },true);
  w.addEventListener("hashchange",()=>{const updated=resolve(w.location.href);if(updated){s.url=updated;if(s===active){draw(s);historySet(updated,"replace")}}});
 }catch{s.failed=true;s.loaded=false;if(s===active)showStatus(s)}
}
function fromLocation(){return resolve(location.href)||resolve("workspace-home.html")}
function closeDirectory(){if(dir.open)dir.close();browse.setAttribute("aria-expanded","false")}
function normalized(t){return t.toLocaleLowerCase().normalize("NFKC")}
function renderDirectory(){
 const q=normalized(search.value.trim()), fav=read(FAVORITES),recent=read(RECENT);list.replaceChildren();
 function section(label,routes){if(!routes.length)return;const el=document.createElement("section");el.className="directory-group";const h=document.createElement("h2");h.textContent=label;el.append(h);const grid=document.createElement("div");grid.className="directory-grid";for(const r of routes){const a=anchor(r[0],r[1]);const v=document.createElement("span");v.textContent="→";v.setAttribute("aria-hidden","true");a.append(v);grid.append(a)}el.append(grid);list.append(el)}
 if(!q){section("Favorites",fav.map(x=>[routeFor(resolve(x)).label,x]));section("Recently used",recent.slice(0,4).map(x=>[routeFor(resolve(x)).label,x]))}
 for(const g of groups) section(g.label,g.routes.filter(r=>{const text=normalized(g.label+" "+r.join(" ")+" "+Object.entries(keywords).filter(([k])=>r[1].includes(k)).map(([,v])=>v).join(" "));return q.split(/\s+/).every(t=>text.includes(t))}));
 if(!list.childElementCount){const p=document.createElement("p");p.className="directory-empty";p.textContent="No matching tools. Try a different search.";list.append(p)}
}
function openDirectory(){if(!dir.open)search.value="";renderDirectory();if(!dir.open)dir.showModal();browse.setAttribute("aria-expanded","true");search.focus()}
document.addEventListener("click",e=>{const a=e.target.closest?.("a[data-route],#brand");if(!a||e.button!==0||e.ctrlKey||e.metaKey||e.altKey||e.shiftKey)return;e.preventDefault();if(setRoute(a.dataset.route||"workspace-home.html"))closeDirectory()});
window.addEventListener("message",e=>{
 if(e.origin!==origin)return;const s=[...sessions.values()].find(x=>x.frame.contentWindow===e.source);const d=e.data;
 if(!s||!d||typeof d!=="object"||d.version!==1||d.type!=="cinifx:lifecycle"||typeof d.busy!=="boolean"||typeof d.dirty!=="boolean")return;
 s.state={busy:d.busy,dirty:d.dirty,detail:typeof d.detail==="string"?d.detail.slice(0,240):""};renderTabs();if(s===active)showStatus(s)
});
window.addEventListener("beforeunload",e=>{if([...sessions.values()].some(stateRisk)){e.preventDefault();e.returnValue=""}});
window.addEventListener("popstate",()=>{if(!setRoute(fromLocation().href,"none")&&active)history.replaceState({view:active.url.href},"",shellHref(active.url))});
document.getElementById("close-dir").addEventListener("click",closeDirectory);
browse.addEventListener("click",openDirectory);dir.addEventListener("close",()=>browse.setAttribute("aria-expanded","false"));
dir.addEventListener("click",e=>{if(e.target===dir){const b=dir.getBoundingClientRect();if(e.clientX<b.left||e.clientX>b.right||e.clientY<b.top||e.clientY>b.bottom)closeDirectory()}});
search.addEventListener("input",renderDirectory);
search.addEventListener("keydown",e=>{if(e.key==="Enter"){const a=list.querySelector("a");if(a&&setRoute(a.dataset.route)){closeDirectory();e.preventDefault()}}else if(e.key==="ArrowDown"){list.querySelector("a")?.focus();e.preventDefault()}});
document.addEventListener("keydown",e=>{if((e.ctrlKey||e.metaKey)&&e.key.toLowerCase()==="k"){e.preventDefault();openDirectory()}});
document.getElementById("favorite-tool").addEventListener("click",()=>{if(!active)return;const k=key(active.url),arr=read(FAVORITES);store(FAVORITES,arr.includes(k)?arr.filter(x=>x!==k):[k,...arr]);showStatus(active)});
retry.addEventListener("click",()=>{if(active&&canClose(active)){active.frame.src=active.url.href;arm(active)}});
setRoute(fromLocation().href,"none");
})();
