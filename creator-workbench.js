"use strict";
(() => {
const BASE="https://nagaprasathx6-commits.github.io/CINI-FX/";
const tools=[
 ["planner","PL","Creator Project Planner","Planning","Build a storyboard, shot list, schedule and production notes.","creator-planner.html"],
 ["media","ME","Media Studio","Editing","Arrange local footage and audio; trim, split, reorder and add effects.","studio-media.html"],
 ["grade","CG","Color Grade Studio","Color","Refine exposure, color balance and grading looks.","studio-grade.html"],
 ["captions","CC","Caption Studio","Captions","Transcribe supported languages, refine timing and export captions.","studio-captions.html"],
 ["design","DM","Design & Motion Studio","Design","Create editable titles, thumbnails, graphics and motion layouts.","studio-editor.html"],
 ["roto","RT","Roto Studio","Compositing","Create manual polygon masks and refine cutouts.","studio-roto.html"],
 ["cinema","CL","Cinema Lab","Creative","Explore image and video tools and original effects on compatible hardware.","cinema-lab.html"],
 ["fix","FX","Media Fix Lab","Repair","Inspect and prepare your source media before editing.","media-fix-lab.html"],
 ["library","LB","Studio Library","Assets","Browse reusable presets and design collections.","studio-library.html"],
 ["pocket","PS","Pocket Studio","Documents","Scan, edit documents, design and spreadsheets in a separate suite.","https://nagaprasathx6-commits.github.io/Pocket-Studio/"],
 ["3d","3D","3D Studio","3D","Explore 3D tools and scenes in the CINI FX suite.","studio-3d.html"]
].map(([id,badge,name,category,desc,path])=>({id,badge,name,category,desc,url:new URL(path,BASE).href}));
const byTool=Object.fromEntries(tools.map(t=>[t.id,t]));
const s=(title,desc,...toolIds)=>({title,desc,toolIds});
const flows=[
 {id:"reel",name:"Reel / Short",subtitle:"Vertical video",desc:"Plan a punchy story, shape the rhythm, then check sound, captions and the cover.",steps:[s("Write the hook and storyboard","Define the first few seconds and the visual beats.","planner"),s("Organize your clips and check quality","Inspect media and fix avoidable source problems.","fix","media"),s("Cut the sequence","Keep the story moving and trim repeated sections.","media"),s("Grade the footage","Match shots and set a consistent look.","grade"),s("Add captions and motion titles","Ensure subtitles are readable in vertical framing.","captions","design"),s("Check the mix and export","Watch through for timing, sound and clean transitions.","media"),s("Design the cover and final review","Confirm title, framing, and your own branding.","design")]},
 {id:"youtube",name:"YouTube video",subtitle:"Long-form video",desc:"Keep the narrative, footage, titles and final delivery organized in one repeatable checklist.",steps:[s("Define the topic and outline","Write the central idea and rough timing.","planner"),s("Plan scenes and gather media","Create a shot list and check clips.","planner","fix"),s("Edit the main sequence","Build the first cut and refine pacing.","media"),s("Match color across shots","Check exposure and skin tones.","grade"),s("Add motion graphics and lower thirds","Build titles and supporting visual explanations.","design","library"),s("Create and review captions","Correct text, timing and readability.","captions"),s("Mix, export and play back","Review your actual exported file.","media"),s("Prepare thumbnail and publishing notes","Create a strong cover without misleading text.","design")]},
 {id:"film",name:"Short film",subtitle:"Story and production",desc:"Follow pre-production, editing, visual effects, finishing and delivery.",steps:[s("Write the story and shot list","Plan continuity, scene order, cast and locations.","planner"),s("Prepare and review source media","Check footage, audio and backups before editing.","fix"),s("Assemble the rough cut","Find the story rhythm before detailed finishing.","media"),s("Refine masks and VFX","Work on supported compositing and creative shots.","roto","cinema"),s("Match shots and grade the story","Set a cohesive visual language.","grade"),s("Create titles and sound mix","Confirm credits, dialogue clarity and transitions.","design","media"),s("Check captions and final delivery","Export, replay, proof credits and archive source.","captions","media")]},
 {id:"poster",name:"Poster / Design",subtitle:"Graphics and artwork",desc:"Move from a visual brief to polished artwork with a clean export and review.",steps:[s("Confirm brief and target format","Define audience, copy, dimensions and brand direction.","planner"),s("Collect and inspect source artwork","Use only assets you have rights to.","fix"),s("Explore layouts and references","Choose templates or build a custom composition.","library","design"),s("Refine image and visual hierarchy","Adjust type, contrast, spacing and palette.","design","cinema"),s("Review and export your design","Check alignment, spelling, size and final file.","design")]},
 {id:"student",name:"Student project",subtitle:"Academic creative work",desc:"Organize a brief, prepare assets, build the deliverable and check the final submission.",steps:[s("Read the assignment and plan the deliverable","Write requirements, deadline and evaluation criteria.","planner"),s("Gather and organize references","Keep citations and permissions in your notes.","pocket"),s("Build the draft","Create your document, design or video according to the brief.","pocket","design","media"),s("Refine media and presentation","Check readability and consistency.","fix","grade","captions"),s("Check format, citations and export","Proofread, review rubric and retain a backup.","pocket","media")]}
];
const flowMap=Object.fromEntries(flows.map(f=>[f.id,f]));
const key="cinifx.creator-workbench.v2";
let canSave=true;
const initial=()=>({active:"reel",projects:{},favorites:[],recent:[]});
let state=initial();
try {const raw=localStorage.getItem(key); if(raw){const p=JSON.parse(raw);if(p&&typeof p==="object"){
 state.active=flowMap[p.active]?p.active:"reel";
 state.favorites=Array.isArray(p.favorites)?[...new Set(p.favorites.filter(x=>byTool[x]))]:[];
 state.recent=Array.isArray(p.recent)?[...new Set(p.recent.filter(x=>byTool[x]))].slice(0,8):[];
 if(p.projects&&typeof p.projects==="object")for(const f of flows){const a=p.projects[f.id];if(!a||typeof a!=="object")continue;
 state.projects[f.id]={title:typeof a.title==="string"?a.title.slice(0,120):"",notes:typeof a.notes==="string"?a.notes.slice(0,12000):"",checked:Array.isArray(a.checked)?a.checked.filter(x=>typeof x==="string").slice(0,128):[],custom:Array.isArray(a.custom)?a.custom.filter(x=>x&&typeof x.id==="string"&&x.id.startsWith("c-")&&typeof x.title==="string").map(x=>({id:x.id.slice(0,80),title:x.title.slice(0,180)})).slice(0,100):[]};}
 }} }catch(e){canSave=false;}
const $=id=>document.getElementById(id);
const make=(tag,cls,txt)=>{const n=document.createElement(tag);if(cls)n.className=cls;if(txt!==undefined)n.textContent=txt;return n};
const flow=()=>flowMap[state.active];
function project(){return state.projects[state.active]??(state.projects[state.active]={title:"",notes:"",checked:[],custom:[]});}
function items(){const f=flow();return f.steps.map((x,i)=>({...x,id:"s-"+i,custom:false})).concat(project().custom.map(x=>({...x,custom:true,desc:"Your own checklist step",toolIds:[]})));}
function save(){
 try{localStorage.setItem(key,JSON.stringify(state));canSave=true;}catch(e){canSave=false;}
 $("save-status").textContent=canSave?"Saved on this device.":"Storage unavailable. Export before closing.";
}
function opened(id){state.recent=[id,...state.recent.filter(x=>x!==id)].slice(0,8);save();renderRecent();}
function toolLink(id,label,cls=""){const t=byTool[id];const a=make("a",cls,label??t.name+" ↗");a.href=t.url;a.target="_blank";a.rel="noopener noreferrer";a.addEventListener("click",()=>opened(id));return a;}
function renderTabs(){const el=$("workflow-tabs");el.replaceChildren();
 flows.forEach((f,i)=>{const b=make("button","workflow-tab");b.type="button";b.setAttribute("aria-pressed",String(state.active===f.id));b.append(make("span","index",String(i+1).padStart(2,"0")+"/"+String(flows.length).padStart(2,"0")),make("strong","",f.name),make("small","",f.subtitle));b.addEventListener("click",()=>{state.active=f.id;save();renderProject();renderTabs();$("workflow-tabs").querySelector('[aria-pressed="true"]')?.focus();});el.append(b);});}
function renderProgress(){const p=project(),list=items();const done=list.filter(x=>p.checked.includes(x.id));const pct=Math.round(done.length/list.length*100);
 $("percent").textContent=pct+"%";$("progress-bar").value=pct;$("progress-count").textContent=done.length+" of "+list.length+" steps completed";
 const next=list.find(x=>!p.checked.includes(x.id));$("next-step").textContent=next?next.title:"All steps complete. Nice work!";
 const a=$("next-tool");if(next&&next.toolIds.length){const t=byTool[next.toolIds[0]];a.textContent="Open "+t.name+" ↗";a.href=t.url;a.hidden=false;a.onclick=()=>opened(t.id);}else{a.hidden=true;a.removeAttribute("href");a.onclick=null;}
}
function renderSteps(){const el=$("steps");el.replaceChildren();const p=project();
 for(const item of items()){
 const row=make("li","step"+(p.checked.includes(item.id)?" done":""));const cb=make("input");cb.type="checkbox";cb.id="task-"+item.id;cb.checked=p.checked.includes(item.id);cb.setAttribute("aria-label",item.title);
 cb.addEventListener("change",()=>{const checked=new Set(p.checked);cb.checked?checked.add(item.id):checked.delete(item.id);p.checked=[...checked];row.classList.toggle("done",cb.checked);save();renderProgress();});
 const content=make("div");const title=make("label","step-title",item.title);title.htmlFor=cb.id;content.append(title,make("p","",item.desc));item.toolIds.forEach(id=>content.append(toolLink(id)));
 const actions=make("div","step-buttons");
 if(item.custom){const edit=make("button","icon-button","✎");edit.type="button";edit.setAttribute("aria-label","Edit "+item.title);edit.onclick=()=>{if(content.querySelector("form"))return;const form=make("form","edit-field");const field=make("input");field.type="text";field.maxLength=180;field.value=item.title;field.required=true;field.setAttribute("aria-label","Edit custom step name");const done=make("button","button primary","Save");done.type="submit";form.append(field,done);form.addEventListener("submit",ev=>{ev.preventDefault();const v=field.value.trim();if(!v)return;const x=p.custom.find(x=>x.id===item.id);if(x)x.title=v;save();renderSteps();renderProgress();$("step-message").textContent="Step updated."});content.append(form);field.focus();field.select();};
 const del=make("button","icon-button","×");del.type="button";del.setAttribute("aria-label","Remove "+item.title);del.onclick=()=>{p.custom=p.custom.filter(x=>x.id!==item.id);p.checked=p.checked.filter(x=>x!==item.id);save();renderSteps();renderProgress();$("step-message").textContent="Custom step removed."};actions.append(edit,del);}
 row.append(cb,content,actions);el.append(row);}
 renderProgress();
}
function renderProject(){const f=flow(),p=project();$("workflow-kicker").textContent="WORKFLOW / "+f.subtitle.toUpperCase();$("workflow-name").textContent=f.name;$("workflow-desc").textContent=f.desc;$("project-title").value=p.title;$("project-notes").value=p.notes;$("new-step").value="";$("step-message").textContent="";renderSteps();save();}
let favoritesOnly=false;
function renderTools(){const q=$("tool-search").value.trim().toLowerCase();const el=$("tool-grid");el.replaceChildren();const matches=tools.filter(t=>(!favoritesOnly||state.favorites.includes(t.id))&&[t.name,t.category,t.desc].join(" ").toLowerCase().includes(q));
 $("tool-count").textContent=matches.length+" "+(matches.length===1?"tool":"tools")+" available";
 for(const t of matches){const card=make("article","tool");const fav=make("button","favorite",state.favorites.includes(t.id)?"★":"☆");fav.type="button";fav.setAttribute("aria-pressed",String(state.favorites.includes(t.id)));fav.setAttribute("aria-label",(state.favorites.includes(t.id)?"Remove favorite: ":"Favorite: ")+t.name);fav.onclick=()=>{const f=new Set(state.favorites);f.has(t.id)?f.delete(t.id):f.add(t.id);state.favorites=[...f];save();if(favoritesOnly&&!f.has(t.id))renderTools();else{fav.textContent=f.has(t.id)?"★":"☆";fav.setAttribute("aria-pressed",String(f.has(t.id)));fav.setAttribute("aria-label",(f.has(t.id)?"Remove favorite: ":"Favorite: ")+t.name);}};
 const open=toolLink(t.id,"Open tool ↗","open-tool");card.append(make("div","badge",t.badge),fav,make("span","category",t.category),make("h3","",t.name),make("p","",t.desc),open);el.append(card);}
 if(!matches.length)el.append(make("p","empty",favoritesOnly?"No matching favorites yet. Add a star in All tools.":"No matching tools. Try a different search."));
}
function renderRecent(){const el=$("recent-tools");el.replaceChildren();state.recent.forEach(id=>el.append(toolLink(id)));if(!state.recent.length)el.append(make("p","empty","Opened tools will appear here."));$("clear-recent").disabled=!state.recent.length;}
function setFilter(val){favoritesOnly=val;$("all-tools").setAttribute("aria-pressed",String(!val));$("fav-tools").setAttribute("aria-pressed",String(val));renderTools();}
$("project-title").addEventListener("input",e=>{project().title=e.target.value;save();});
$("project-notes").addEventListener("input",e=>{project().notes=e.target.value;save();});
$("add-step").addEventListener("submit",e=>{e.preventDefault();const title=$("new-step").value.trim(),p=project();if(!title)return;if(p.custom.length>=100){$("step-message").textContent="Limit reached: 100 custom steps.";return;}const id="c-"+(globalThis.crypto?.randomUUID?.()??String(Date.now())+"-"+Math.random().toString(36).slice(2));p.custom.push({id,title});$("new-step").value="";save();renderSteps();$("step-message").textContent="Custom step added.";});
$("tool-search").addEventListener("input",renderTools);$("all-tools").onclick=()=>setFilter(false);$("fav-tools").onclick=()=>setFilter(true);$("clear-recent").onclick=()=>{state.recent=[];save();renderRecent();};
$("export-json").onclick=()=>{const p=project(),f=flow(),list=items();const data={format:"CINI FX Creator Workbench checklist report",version:1,createdAt:new Date().toISOString(),workflow:f.name,title:p.title,notes:p.notes,completed:list.filter(x=>p.checked.includes(x.id)).length,total:list.length,steps:list.map(x=>({title:x.title,completed:p.checked.includes(x.id),custom:x.custom,tools:x.toolIds.map(id=>({name:byTool[id].name,url:byTool[id].url}))}))};const blob=new Blob([JSON.stringify(data,null,2)],{type:"application/json"});const u=URL.createObjectURL(blob);const a=make("a");a.href=u;a.download=(p.title||f.id).trim().replace(/[^a-zA-Z0-9_-]+/g,"-").slice(0,60).replace(/^-+|-+$/g,"")||"workbench";a.download+="-checklist.json";document.body.append(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(u),2000);};
const printNotes=make("p","","");printNotes.id="print-notes";printNotes.hidden=true;$("project-notes").after(printNotes);
const printTitle=make("p","","");printTitle.id="print-title";printTitle.hidden=true;$("project-title").after(printTitle);
function preparePrint(){printTitle.hidden=false;printTitle.textContent=project().title||flow().name;printNotes.hidden=false;printNotes.textContent=project().notes||"No notes."; }
window.addEventListener("beforeprint",preparePrint);window.addEventListener("afterprint",()=>{printNotes.hidden=true;printTitle.hidden=true;});
$("print-project").onclick=()=>{preparePrint();window.print();printNotes.hidden=true;printTitle.hidden=true;};
const logo=$("logo");logo.addEventListener("error",()=>{logo.hidden=true;});if(logo.complete&&!logo.naturalWidth)logo.hidden=true;
renderTabs();renderProject();renderTools();renderRecent();
})();
