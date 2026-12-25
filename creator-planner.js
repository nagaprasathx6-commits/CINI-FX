(() => {
"use strict";
const $ = id => document.getElementById(id);
const KEY = "cini-fx:creator-planner:v1";
const MAX = 80;
const MAXIMG = 180000;
const MAXIMPORT = 4_000_000;
const formats = ["Social reel","Short film","Documentary","Interview","Product video","YouTube explainer","Other"];
const aspectRatios = ["9:16","16:9","1:1","2.39:1","4:5"];
const sizes = ["Wide","Medium","Close-up","Extreme close-up","Over shoulder","POV","Insert","Drone / aerial"];
const movements = ["Static","Pan","Tilt","Dolly in","Dolly out","Tracking","Handheld","Gimbal","Zoom","Crane"];
const gcats = ["Camera","Lens","Lighting","Audio","Power","Storage","Grip","Other"];
const bcats = ["Equipment","Transport","Food","Location","Talent","Post-production","Other"];
const uid = () => globalThis.crypto?.randomUUID?.() || Math.random().toString(36).slice(2)+Date.now().toString(36);
const str = (v,n=500) => typeof v === "string" ? v.slice(0,n) : "";
const number = (v,min=0,max=1e8,fall=0) => {const n=Number(v);return Number.isFinite(n)?Math.min(max,Math.max(min,n)):fall};
const opt = (v,list,def=list[0]) => list.includes(v)?v:def;
const date = v => /^\d{4}-\d\d-\d\d$/.test(v||"") ? v : "";
const time = v => /^\d\d:\d\d$/.test(v||"") ? v : "";
const newShot = (x={}) => ({id:uid(),scene:str(x.scene,30)||"1",title:str(x.title,120),size:opt(x.size,sizes),movement:opt(x.movement,movements),duration:number(x.duration,0,36000,0),description:str(x.description,1200),notes:str(x.notes,1200),ready:x.ready===true,image:typeof x.image==="string"&&x.image.length<=MAXIMG&&/^data:image\/(jpeg|png|webp);base64,[A-Za-z0-9+/=]+$/.test(x.image)?x.image:""});
const newGear = (x={}) => ({id:uid(),name:str(x.name,120),category:opt(x.category,gcats,"Other"),qty:number(x.qty,1,10000,1),packed:x.packed===true,note:str(x.note,500)});
const newSched = (x={}) => ({id:uid(),date:date(x.date),time:time(x.time),activity:str(x.activity,150),location:str(x.location,150),owner:str(x.owner,100),minutes:number(x.minutes,0,10080,0),note:str(x.note,500)});
const newCost = (x={}) => ({id:uid(),item:str(x.item,150),category:opt(x.category,bcats,"Other"),qty:number(x.qty,0,10000,1),unit:number(x.unit,0,100000000,0),note:str(x.note,500)});
const fresh = () => ({schema:"cini-fx-creator-planner/1",project:{title:"",format:"Social reel",duration:60,aspect:"9:16",location:"",idea:"",lead:"",budgetTarget:0},shots:[],gear:[],schedule:[],budget:[]});
function normalize(v){
 if(!v||v.schema!=="cini-fx-creator-planner/1"||!v.project||!Array.isArray(v.shots)||!Array.isArray(v.gear)||!Array.isArray(v.schedule)||!Array.isArray(v.budget))throw new Error("This is not a supported CINI FX planner project.");
 const p=v.project,s=fresh();s.project={title:str(p.title,120),format:opt(p.format,formats),duration:number(p.duration,1,36000,60),aspect:opt(p.aspect,aspectRatios),location:str(p.location,150),idea:str(p.idea,2500),lead:str(p.lead,100),budgetTarget:number(p.budgetTarget,0,1e8,0)};
 for(const [key,fn] of [["shots",newShot],["gear",newGear],["schedule",newSched],["budget",newCost]])s[key]=v[key].slice(0,MAX).filter(x=>x&&typeof x==="object"&&!Array.isArray(x)).map(fn);
 let bytes=0;for(const shot of s.shots){bytes+=shot.image.length;if(bytes>2_400_000)shot.image=""}
 return s
}
let state;try{const raw=localStorage.getItem(KEY);state=raw?normalize(JSON.parse(raw)):fresh()}catch{state=fresh()}
let saveTimer,toastTimer;
function toast(msg,error=false){const el=$("toast");el.textContent=msg;el.classList.toggle("error",error);el.hidden=false;clearTimeout(toastTimer);toastTimer=setTimeout(()=>el.hidden=true,4500)}
function saveNow(){clearTimeout(saveTimer);try{localStorage.setItem(KEY,JSON.stringify(state));$("saveStatus").textContent="Saved locally"}catch{$("saveStatus").textContent="Not saved · export";toast("Storage is full or unavailable. Export this project to keep your work.",true)}}
function changed(){updateStats();clearTimeout(saveTimer);$("saveStatus").textContent="Saving…";saveTimer=setTimeout(saveNow,220)}
addEventListener("pagehide",saveNow);
const INR=new Intl.NumberFormat("en-IN",{style:"currency",currency:"INR",maximumFractionDigits:2});
const seconds = n => {const h=Math.floor(n/3600),m=Math.floor(n%3600/60),s=Math.round(n%60);return h? h+":"+String(m).padStart(2,"0")+":"+String(s).padStart(2,"0"):m+":"+String(s).padStart(2,"0")};
const cost = () => state.budget.reduce((a,b)=>a+b.qty*b.unit,0);
function updateStats(){const n=state.shots.reduce((a,b)=>a+b.duration,0),packed=state.gear.filter(x=>x.packed).length,c=cost(),left=state.project.budgetTarget-c;
 $("statShots").textContent=state.shots.filter(x=>x.ready).length+" / "+state.shots.length;
 $("statDuration").textContent=seconds(n);$("statDurationNote").textContent="target "+seconds(state.project.duration);
 $("statGear").textContent=packed+" / "+state.gear.length;$("gearProgress").textContent=packed+" of "+state.gear.length+" packed";
 $("statBudget").textContent=INR.format(c);$("totalBudget").textContent=INR.format(c);
 $("statBudgetNote").textContent=state.project.budgetTarget?(left<0?INR.format(-left)+" over target":INR.format(left)+" remaining"):"estimated production cost";
 $("budgetBalance").textContent=state.project.budgetTarget?$("statBudgetNote").textContent:"Set a target in your project brief.";
 $("sideName").textContent=state.project.title||"Untitled project"
}
function el(tag,cls,text){const node=document.createElement(tag);if(cls)node.className=cls;if(text!==undefined)node.textContent=text;return node}
function button(text,cls,fn,title){const b=el("button",cls,text);b.type="button";b.addEventListener("click",fn);if(title){b.title=title;b.setAttribute("aria-label",title)}return b}
function field(label,key,obj,opts={}){
 const l=el("label",opts.cls,label),id="field-"+uid();let input;
 if(opts.options){input=el("select");for(const value of opts.options){const option=el("option","",value);option.value=value;input.append(option)}}
 else if(opts.area){input=el("textarea");input.rows=opts.rows||2}
 else{input=el("input");input.type=opts.type||"text"}
 input.id=id;l.htmlFor=id;input.value=obj[key]??"";
 if(opts.maxLength)input.maxLength=opts.maxLength;if(opts.placeholder)input.placeholder=opts.placeholder;
 if(opts.type==="number"){input.min=opts.min??0;input.max=opts.max??1e8;input.step=opts.step??1}
 input.addEventListener("input",()=>{obj[key]=opts.type==="number"?number(input.value,opts.min??0,opts.max??1e8,0):input.value.slice(0,opts.maxLength||1500);changed();if(opts.update)opts.update()})
 input.addEventListener("change",()=>{if(opts.type==="number")input.value=obj[key]});l.append(input);return l
}
function checkbox(label,obj,key){const l=el("label","rowcheck"),i=el("input");i.type="checkbox";i.checked=obj[key];i.addEventListener("change",()=>{obj[key]=i.checked;changed()});l.append(i,document.createTextNode(label));return l}
function empty(parent,title,detail){const e=el("div","empty");e.append(el("strong","",title),el("span","",detail));parent.replaceChildren(e)}
let page="brief";
function nav(to,scroll=false){if(!["brief","shots","boards","gear","schedule","budget","ai"].includes(to))return;page=to;document.querySelectorAll(".tab").forEach(b=>{const active=b.dataset.page===to;b.classList.toggle("active",active);b.setAttribute("aria-selected",String(active))});document.querySelectorAll(".panel").forEach(p=>p.hidden=p.id!=="page-"+to);render(to);if(scroll){$("workspace").scrollIntoView({behavior:"smooth",block:"start"})}}
for(const b of document.querySelectorAll(".tab"))b.addEventListener("click",()=>nav(b.dataset.page,innerWidth<720));
$("startBtn").onclick=()=>nav("brief",true);
function entry(key,i,label){const e=el("article","entry"),top=el("div","entry-top"),actions=el("div","entry-actions"),arr=state[key];top.append(el("span","seq",label+" "+String(i+1).padStart(2,"0")));
 function move(by){const n=i+by;if(n<0||n>=arr.length)return;[arr[i],arr[n]]=[arr[n],arr[i]];changed();render(page)}
 const up=button("↑","",()=>move(-1),"Move "+label+" "+(i+1)+" up"),down=button("↓","",()=>move(1),"Move "+label+" "+(i+1)+" down");up.disabled=i===0;down.disabled=i===arr.length-1;
 actions.append(up,down,button("Remove","delete",()=>{if(confirm("Remove this "+label.toLowerCase()+"?")){arr.splice(i,1);changed();render(page)}},"Remove "+label+" "+(i+1)));top.append(actions);e.append(top);return e
}
function renderShots(){const root=$("shotList");root.replaceChildren();if(!state.shots.length){empty(root,"No shots yet","Add a shot, or generate a starting plan from Project brief.");return}
 state.shots.forEach((s,i)=>{const e=entry("shots",i,"SHOT"),g=el("div","linegrid");g.append(field("Scene","scene",s,{maxLength:30}),field("Shot title","title",s,{maxLength:120,cls:"wide2"}),field("Duration (sec)","duration",s,{type:"number",min:0,max:36000}),field("Camera framing","size",s,{options:sizes,cls:"wide2"}),field("Movement","movement",s,{options:movements,cls:"wide2"}),field("Action / visual","description",s,{area:true,maxLength:1200,cls:"all",placeholder:"What happens in this shot?"}),field("Composition / audio notes","notes",s,{area:true,maxLength:1200,cls:"all",placeholder:"Light, framing, dialogue, sound..." }));e.append(g,checkbox("Shot ready",s,"ready"));root.append(e)})
}
async function imageData(file){
 if(!file.type.startsWith("image/"))throw new Error("Select an image file.");
 if(file.size>25_000_000)throw new Error("Choose an image smaller than 25 MB.");
 const url=URL.createObjectURL(file);try{const img=new Image();img.src=url;await img.decode();const c=document.createElement("canvas");
 for(let max of [960,720,540,360]){const scale=Math.min(1,max/Math.max(img.width,img.height));c.width=Math.max(1,Math.round(img.width*scale));c.height=Math.max(1,Math.round(img.height*scale));const ctx=c.getContext("2d");ctx.fillStyle="#111";ctx.fillRect(0,0,c.width,c.height);ctx.drawImage(img,0,0,c.width,c.height);for(const q of [.78,.6,.43]){const data=c.toDataURL("image/jpeg",q);if(data.length<=MAXIMG)return data}}
 throw new Error("Reference photo too large to store locally.")}finally{URL.revokeObjectURL(url)}
}
function renderBoards(){const root=$("boardList");root.replaceChildren();if(!state.shots.length){empty(root,"No storyboard frames","Add a shot to create its storyboard frame.");return}
 state.shots.forEach((s,i)=>{const e=el("article","board"),f=el("div","board-frame");const ratio=state.project.aspect==="9:16"?"9 / 16":state.project.aspect==="1:1"?"1 / 1":state.project.aspect==="4:5"?"4 / 5":state.project.aspect==="2.39:1"?"2.39 / 1":"16 / 9";f.style.aspectRatio=ratio;f.style.maxHeight="320px";
 if(s.image){const img=el("img");img.src=s.image;img.alt="Storyboard reference for "+(s.title||"shot "+(i+1));f.append(img)}f.append(el("span","","SHOT "+String(i+1).padStart(2,"0")));
 e.append(f,el("h3","",s.title||"Untitled shot"),el("p","muted",s.size+" · "+s.movement+" · "+s.duration+" sec"));
 const actions=el("div","board-buttons"),l=el("label","file-btn",s.image?"Replace image":"＋ Add local image"),fInput=el("input");fInput.type="file";fInput.accept="image/*";fInput.setAttribute("aria-label","Image for shot "+(i+1));fInput.addEventListener("change",async()=>{if(!fInput.files[0])return;try{const data=await imageData(fInput.files[0]);if(state.shots.reduce((n,x)=>n+(x.id===s.id?0:x.image.length),0)+data.length>2_400_000)throw new Error("Image storage limit reached. Remove a reference first.");if(!state.shots.includes(s))return;s.image=data;changed();renderBoards()}catch(e){toast(e.message,true)}});l.append(fInput);actions.append(l);if(s.image)actions.append(button("Remove image","secondary",()=>{s.image="";changed();renderBoards()}));e.append(actions,field("Composition / audio notes","notes",s,{area:true,maxLength:1200}));root.append(e)})
}
function renderGear(){const root=$("gearList");root.replaceChildren();if(!state.gear.length){empty(root,"No gear checklist","Add equipment or start with the template.");return}
 state.gear.forEach((s,i)=>{const e=entry("gear",i,"ITEM"),g=el("div","linegrid");g.append(field("Equipment","name",s,{maxLength:120,cls:"wide2"}),field("Category","category",s,{options:gcats}),field("Quantity","qty",s,{type:"number",min:1,max:10000}),field("Notes","note",s,{maxLength:500,cls:"all"}));e.append(g,checkbox("Packed / ready",s,"packed"));root.append(e)})
}
function renderSchedule(){const root=$("scheduleList");root.replaceChildren();if(!state.schedule.length){empty(root,"No schedule yet","Add activities and assign call times.");return}
 state.schedule.forEach((s,i)=>{const e=entry("schedule",i,"ACTIVITY"),g=el("div","linegrid");g.append(field("Date","date",s,{type:"date"}),field("Start time","time",s,{type:"time"}),field("Duration (min)","minutes",s,{type:"number",min:0,max:10080,cls:"wide2"}),field("Activity","activity",s,{maxLength:150,cls:"wide2"}),field("Location","location",s,{maxLength:150,cls:"wide2"}),field("Responsible person","owner",s,{maxLength:100,cls:"wide2"}),field("Notes","note",s,{maxLength:500,cls:"wide2"}));e.append(g);root.append(e)})
}
function renderBudget(){const root=$("budgetList");root.replaceChildren();if(!state.budget.length){empty(root,"No costs recorded","Add estimates for production expenses.");return}
 state.budget.forEach((s,i)=>{const e=entry("budget",i,"COST"),g=el("div","linegrid"),subtotal=el("strong","",INR.format(s.qty*s.unit));const u=()=>subtotal.textContent=INR.format(s.qty*s.unit);g.append(field("Cost item","item",s,{maxLength:150,cls:"wide2"}),field("Category","category",s,{options:bcats,cls:"wide2"}),field("Quantity","qty",s,{type:"number",min:0,max:10000,update:u}),field("Unit cost (₹)","unit",s,{type:"number",min:0,max:1e8,step:.01,update:u}),field("Notes","note",s,{maxLength:500,cls:"wide2"}));const summary=el("p","helper","Subtotal: ");summary.append(subtotal);e.append(g,summary);root.append(e)})
}
function render(to){if(to==="shots")renderShots();if(to==="boards")renderBoards();if(to==="gear")renderGear();if(to==="schedule")renderSchedule();if(to==="budget")renderBudget();if(to==="brief")loadBrief();updateStats()}
const briefKeys=["title","format","duration","aspect","location","idea","lead","budgetTarget"];
for(const key of briefKeys){$(key).addEventListener("input",()=>{state.project[key]=key==="duration"?number($(key).value,1,36000,60):key==="budgetTarget"?number($(key).value,0,1e8,0):$(key).value;changed()});$(key).addEventListener("change",()=>{if(key==="duration"||key==="budgetTarget")$(key).value=state.project[key]})}
function loadBrief(){for(const key of briefKeys)$(key).value=state.project[key]}
function push(key,fn){if(state[key].length>=MAX){toast("Maximum "+MAX+" items in this section.",true);return}state[key].push(fn());changed();render(page)}
$("addShot").onclick=()=>push("shots",()=>newShot({duration:5}));
$("addBoard").onclick=()=>push("shots",()=>newShot({duration:5}));
$("addGear").onclick=()=>push("gear",()=>newGear({qty:1}));
$("addSchedule").onclick=()=>push("schedule",()=>newSched({minutes:30}));
$("addBudget").onclick=()=>push("budget",()=>newCost({qty:1}));
const T={
 "Social reel":[["Hook","Close-up","Dolly in","Open with a clear visual question or reveal",.12],["Context","Medium","Static","Show the situation and subject",.18],["Main demonstration","Medium","Tracking","Show the key process or transformation",.35],["Detail / proof","Insert","Static","Highlight a result or useful detail",.22],["End frame","Medium","Static","Close with a simple takeaway or CTA",.13]],
 "Short film":[["Establish location","Wide","Static","Introduce the world and tone",.12],["Character action","Medium","Tracking","Introduce the protagonist and objective",.18],["Conflict","Over shoulder","Handheld","Build a turning point",.28],["Reaction","Close-up","Dolly in","Show the emotional response",.17],["Resolution","Wide","Dolly out","Resolve and hold the final moment",.25]],
 "Documentary":[["Opening visual","Wide","Static","Establish the subject and place",.15],["Subject introduction","Medium","Static","Interview or observational setup",.26],["Supporting evidence","Insert","Tracking","Collect relevant contextual details",.24],["Perspective","Close-up","Static","Include a meaningful quote or reaction",.22],["Closing observation","Wide","Static","End with an evidence-based takeaway",.13]],
 "Interview":[["Opening context","Wide","Static","Set the interview location",.1],["Primary camera","Medium","Static","Main answer and narrative",.42],["Secondary camera","Close-up","Static","Key moments and reaction coverage",.21],["Cutaways","Insert","Static","Record relevant B-roll",.17],["Closing","Medium","Static","Conclude the exchange",.1]],
 "Product video":[["Product reveal","Wide","Dolly in","Introduce the object clearly",.15],["Hero frame","Medium","Gimbal","Show the design and use case",.22],["Feature details","Close-up","Tracking","Demonstrate meaningful features",.33],["Usage context","Medium","Static","Show product in use",.18],["Brand close","Insert","Static","Finish with product and message",.12]],
 "YouTube explainer":[["Hook","Close-up","Static","Ask a clear question",.08],["Setup","Medium","Static","Explain the topic and why it matters",.2],["Demonstration","Medium","Static","Show an example or screen recording",.4],["Supporting B-roll","Insert","Tracking","Show details related to the explanation",.2],["Takeaway","Medium","Static","Summarize key learning",.12]]
};
function makeStarter(){
 const p=state.project, rows=T[p.format]||T["Short film"];let used=0;
 state.shots=rows.map((x,i)=>{const dur=i===rows.length-1?Math.max(0,p.duration-used):Math.min(p.duration-used,Math.round(p.duration*x[4]));used+=dur;return newShot({scene:String(i+1),title:x[0],size:x[1],movement:x[2],description:x[3],duration:dur})});
 state.gear=[newGear({name:"Primary camera / phone",category:"Camera"}),newGear({name:"Microphone",category:"Audio"}),newGear({name:"Tripod / support",category:"Grip"}),newGear({name:"Lighting kit",category:"Lighting"}),newGear({name:"Spare battery / charger",category:"Power"}),newGear({name:"Memory card / backup drive",category:"Storage"})];
 const loc=p.location,owner=p.lead;
 state.schedule=[newSched({time:"09:00",activity:"Call time & setup",location:loc,owner,minutes:30}),newSched({time:"09:30",activity:"Principal shooting",location:loc,owner,minutes:90}),newSched({time:"11:00",activity:"B-roll & pickups",location:loc,owner,minutes:45}),newSched({time:"11:45",activity:"Wrap, media check & backups",location:loc,owner,minutes:15})];
 state.budget=["Equipment rental","Transport","Food","Post-production"].map((item,i)=>newCost({item,category:["Equipment","Transport","Food","Post-production"][i],qty:1,unit:0,note:"Enter actual estimate"}))
}
function hasRows(){return state.shots.length||state.gear.length||state.schedule.length||state.budget.length}
$("templateBtn").onclick=()=>{if(hasRows()&&!confirm("Replace the current shot list, gear, schedule and budget with a new starter template? Your project brief stays."))return;makeStarter();changed();nav("shots",true);toast("Editable starter plan created. Add real costs before budgeting.")};
$("sampleBtn").onclick=()=>{if((hasRows()||state.project.title)&&!confirm("Replace your current project with an example? Export first if needed."))return;state=fresh();Object.assign(state.project,{title:"Behind the Lens",format:"Social reel",duration:60,aspect:"9:16",location:"Studio",idea:"A 60-second look at how a creator sets up a cinematic product shot.",lead:"Creative team",budgetTarget:1500});makeStarter();state.shots[0].description="Begin on the final shot, then cut to the lighting setup.";state.gear[0].packed=state.gear[1].packed=true;state.shots[0].ready=true;state.budget[0].unit=500;state.budget[1].unit=250;state.budget[2].unit=200;changed();nav("brief",true);toast("Sample project loaded.")};
function newProject(){if(!confirm("Start a new blank project? Export your existing project first if needed."))return;state=fresh();changed();nav("brief",true);toast("Blank project created.")}
$("newBtn").onclick=newProject;$("newMobileBtn")?.addEventListener("click",newProject);
const fileName=()=> (state.project.title.trim().replace(/[^a-zA-Z0-9_-]+/g,"-").replace(/^-|-$/g,"")||"cinifx-production").slice(0,80)+".creator-plan.json";
$("exportBtn").onclick=()=>{saveNow();const u=URL.createObjectURL(new Blob([JSON.stringify(state,null,2)],{type:"application/json"}));const a=el("a");a.href=u;a.download=fileName();a.click();setTimeout(()=>URL.revokeObjectURL(u),1000);toast("Project backup exported.")};
$("importBtn").onclick=()=>$("importFile").click();
$("importFile").onchange=async()=>{const input=$("importFile"),f=input.files[0];if(!f)return;try{if(f.size>MAXIMPORT)throw new Error("Project exceeds 4 MB.");const imported=normalize(JSON.parse(await f.text()));if((hasRows()||state.project.title)&&!confirm("Replace your current workspace with this imported project?"))return;state=imported;changed();nav("brief",true);toast("Project imported.")}catch(e){toast(e.message||"Could not import the project.",true)}finally{input.value=""}};
function printReport(){
 const root=$("printReport");root.replaceChildren();const p=state.project;
 root.append(el("div","pr-label","CINI FX · PRODUCTION PLAN"),el("h1","",p.title||"Untitled production"));
 const intro=el("div","pr-grid");for(const [k,v] of [["Format",p.format],["Target",seconds(p.duration)],["Aspect ratio",p.aspect],["Location",p.location],["Lead",p.lead],["Budget target",p.budgetTarget?INR.format(p.budgetTarget):"Not set"]])intro.append(el("p","",k+": "+(v||"—")));root.append(intro,el("p","",p.idea));
 root.append(el("h2","","Shot list & storyboard"));
 if(!state.shots.length)root.append(el("p","","No shots planned."));
 state.shots.forEach((s,i)=>{const e=el("div","pr-entry");e.append(el("strong","","#"+(i+1)+" · Scene "+s.scene+" · "+(s.title||"Untitled shot")+(s.ready?" [READY]":"")),el("p","",s.size+" · "+s.movement+" · "+s.duration+" sec"),el("p","",s.description),el("p","",s.notes));if(s.image){const img=el("img");img.src=s.image;img.alt="Storyboard frame";e.append(img)}root.append(e)});
 root.append(el("h2","","Gear checklist"));for(const s of state.gear)root.append(el("p","",(s.packed?"✓":"□")+" "+(s.name||"Unnamed item")+" × "+s.qty+" · "+s.category+" "+s.note));if(!state.gear.length)root.append(el("p","","No gear listed."));
 root.append(el("h2","","Shooting schedule"));for(const s of state.schedule){const e=el("div","pr-entry");e.append(el("strong","",[(s.date||"Date TBD"),s.time,s.activity||"Untitled activity"].filter(Boolean).join(" · ")),el("p","",s.minutes+" min · "+(s.location||"Location TBD")+" · "+(s.owner||"Lead TBD")),el("p","",s.note));root.append(e)}if(!state.schedule.length)root.append(el("p","","No activities scheduled."));
 root.append(el("h2","","Estimated budget"));for(const s of state.budget)root.append(el("p","",(s.item||"Unnamed cost")+" · "+s.category+" · "+s.qty+" × "+INR.format(s.unit)+" = "+INR.format(s.qty*s.unit)+(s.note?" · "+s.note:"")));root.append(el("p","","Estimated total: "+INR.format(cost())),el("p","","Generated locally · Review actual costs and timing before production."));
}
addEventListener("beforeprint",printReport);$("printBtn").onclick=()=>{saveNow();printReport();window.print()};
/* Optional AI. Only the small, explicitly listed models or free API router are selectable. */
const modelNames=["SmolLM2-360M-Instruct-q4f32_1-MLC","SmolLM2-1.7B-Instruct-q4f32_1-MLC"];
let worker=null,loaded=false,busy=false,cloudBusy=false,controller=null,gpuOK=false;
function modelState(msg,progress){$("modelStatus").textContent=msg;if(progress!==undefined)$("modelProgress").querySelector("span").style.width=Math.round(number(progress,0,1)*100)+"%";$("localGenerate").disabled=!loaded||busy;$("modelLoad").disabled=busy||!gpuOK||loaded;$("modelUnload").disabled=!worker}
function selectAI(local){$("localPane").hidden=!local;$("cloudPane").hidden=local;$("localTab").classList.toggle("active",local);$("cloudTab").classList.toggle("active",!local);$("localTab").setAttribute("aria-pressed",String(local));$("cloudTab").setAttribute("aria-pressed",String(!local))}
$("localTab").onclick=()=>selectAI(true);$("cloudTab").onclick=()=>selectAI(false);
(async()=>{if(!navigator.gpu){modelState("WebGPU is unavailable in this browser. Manual and optional cloud planning still work.",0);return}try{const a=await navigator.gpu.requestAdapter();gpuOK=!!a;modelState(gpuOK?"WebGPU available. Download a model to start.":"No usable GPU adapter. Use manual or cloud planning.",0)}catch{modelState("WebGPU check failed. Use manual or cloud planning.",0)}})();
function closeWorker(){if(worker)worker.terminate();worker=null;loaded=busy=false;$("model").disabled=false;modelState("Model unloaded. Download/cache may stay in browser storage.",0)}
$("modelUnload").onclick=closeWorker;
$("modelLoad").onclick=()=>{if(!gpuOK||busy||loaded)return;if(!$("downloadConsent").checked){toast("Confirm download and local resource use first.",true);return}const model=$("model").value;if(!modelNames.includes(model))return;try{worker=new Worker("creator-planner-llm.js",{type:"module"});busy=true;$("model").disabled=true;modelState("Loading model runtime…",0);worker.onmessage=e=>{const m=e.data;if(m.kind==="progress"){const msg=str(m.text,180).replace(/https?:\/\/\S+/g,"[model file]");modelState(msg||"Downloading and initializing…",m.progress)}else if(m.kind==="loaded"){loaded=true;busy=false;modelState("Local model ready. Generate suggestions when needed.",1)}else if(m.kind==="result"){busy=false;modelState("Local generation finished. Review the draft.",1);showDraft(m.text,"Local model output")}else if(m.kind==="error"){if(loaded){busy=false;modelState("Generation failed. Try again or unload the model.",1)}else{closeWorker();modelState("Model could not initialize. Check WebGPU, storage, connection, or try a lighter model.",0)}}};worker.onerror=()=>{closeWorker();modelState("Local model failed to load. Manual template remains available.",0)};worker.postMessage({kind:"load",model})}catch{closeWorker();modelState("Local model runtime is unavailable.",0)}};
function promptData(){
 const p=state.project;
 return {title:p.title,format:p.format,idea:p.idea.slice(0,1600),duration:p.duration,aspectRatio:p.aspect}
}
const system="You are a production planning assistant. Suggest 3 to 6 practical video shots for the given brief. Avoid claiming any shot has been filmed. Return only JSON with property shots containing an array of objects with title, size (Wide, Medium, Close-up, Extreme close-up, Over shoulder, POV, Insert, Drone / aerial), movement (Static, Pan, Tilt, Dolly in, Dolly out, Tracking, Handheld, Gimbal, Zoom, Crane), duration (nonnegative seconds), description, notes. Do not include links or instructions outside the JSON. Use concise descriptions. Aim for the target total duration.";
function messages(){return [{role:"system",content:system},{role:"user",content:JSON.stringify(promptData())}]}
function validBrief(){if(!state.project.title.trim()&&!state.project.idea.trim()){toast("Add a project title or idea in Project brief first.",true);return false}return true}
$("localGenerate").onclick=()=>{if(!loaded||busy||!worker||!validBrief())return;busy=true;modelState("Generating shots locally…",1);worker.postMessage({kind:"generate",messages:messages()})};
$("keyClear").onclick=()=>{$("apiKey").value="";$("cloudConsent").checked=false;if(controller)controller.abort();$("cloudStatus").textContent="Key removed from the input. Active request cancelled if possible."};
$("cloudGenerate").onclick=async()=>{
 if(cloudBusy||!validBrief())return;
 if(!$("cloudConsent").checked){toast("Review and accept the transmission consent first.",true);return}
 let key=$("apiKey").value.trim();if(!/^sk-or-v1-[a-f0-9]{64}$/i.test(key)){toast("Enter a valid dedicated OpenRouter inference key.",true);return}
 $("apiKey").value="";$("cloudConsent").checked=false;cloudBusy=true;$("cloudGenerate").disabled=true;controller=new AbortController();
 const headers=()=>({Authorization:"Bearer "+key,"Content-Type":"application/json"});
 let timeout=setTimeout(()=>controller?.abort(),90000);
 try{
  $("cloudStatus").textContent="Checking key credit limit…";
  const info=await fetch("https://openrouter.ai/api/v1/key",{headers:headers(),cache:"no-store",credentials:"omit",referrerPolicy:"no-referrer",signal:controller.signal});
  if(!info.ok)throw new Error("Could not verify the API key (HTTP "+info.status+").");
  const data=(await info.json()).data;
  if(!data||typeof data.limit!=="number"||!Number.isFinite(data.limit)||data.limit<0||data.limit>5)throw new Error("Use a dedicated key with a credit limit of $5 or less. No request was sent for inference.");
  $("cloudStatus").textContent="Credit limit checked. Sending the minimal brief via free model router…";
  const response=await fetch("https://openrouter.ai/api/v1/chat/completions",{method:"POST",headers:headers(),credentials:"omit",referrerPolicy:"no-referrer",cache:"no-store",signal:controller.signal,body:JSON.stringify({model:"openrouter/free",messages:messages(),max_tokens:1000,temperature:.4,stream:false,provider:{data_collection:"deny"}})});
  if(!response.ok)throw new Error("Free API unavailable (HTTP "+response.status+"). No paid fallback is used.");
  const out=await response.json();const result=out?.choices?.[0]?.message?.content;if(typeof result!=="string"||!result.trim())throw new Error("No usable model response returned.");
  $("cloudStatus").textContent="Response received. Key cleared from application memory.";showDraft(result,"OpenRouter free-model output");
 }catch(e){$("cloudStatus").textContent=e.name==="AbortError"?"Request cancelled or timed out.":"Request failed. "+str(e.message,200)+" Try manual planning.";toast("Cloud AI request did not complete.",true)}finally{clearTimeout(timeout);key="";controller=null;cloudBusy=false;$("cloudGenerate").disabled=false;$("apiKey").value=""}
};
function showDraft(text,source){$("aiPreview").hidden=false;$("aiRaw").value=str(text,16000);$("aiSummary").textContent=source+" · inspect and edit the JSON before applying.";$("aiError").textContent="";$("aiPreview").scrollIntoView({behavior:"smooth",block:"nearest"})}
function parseDraft(raw){
 let clean=raw.trim().replace(/^\s*```(?:json)?\s*/i,"").replace(/\s*```\s*$/,"");let data;
 try{data=JSON.parse(clean)}catch{const start=clean.indexOf("{"),end=clean.lastIndexOf("}");if(start<0||end<=start)throw new Error("The output is not a valid JSON object.");try{data=JSON.parse(clean.slice(start,end+1))}catch{throw new Error("The output does not contain valid shot JSON. Edit the draft or copy its ideas manually.")}}
 if(!data||!Array.isArray(data.shots)||!data.shots.length)throw new Error("No shots array found. Use the format {shots:[{title, description, duration}]}.");
 const shots=data.shots.slice(0,12).filter(x=>x&&typeof x==="object"&&typeof x.title==="string"&&x.title.trim()).map((x,i)=>newShot({scene:String(state.shots.length+i+1),title:x.title,size:x.size,movement:x.movement,duration:number(x.duration,0,36000,5),description:x.description,notes:x.notes}));if(!shots.length)throw new Error("No usable titled shots found.");return shots
}
$("applyAI").onclick=()=>{try{const shots=parseDraft($("aiRaw").value);if(state.shots.length+shots.length>MAX)throw new Error("Maximum 80 shots. Remove some existing shots first.");state.shots.push(...shots);changed();$("aiPreview").hidden=true;$("aiRaw").value="";nav("shots",true);toast(shots.length+" draft shots added for review.")}catch(e){$("aiError").textContent=e.message;toast("Draft needs correction before it can be applied.",true)}};
$("discardAI").onclick=()=>{$("aiPreview").hidden=true;$("aiRaw").value="";$("aiError").textContent=""};
addEventListener("pagehide",()=>{if(worker)worker.terminate();if(controller)controller.abort();$("apiKey").value=""});
loadBrief();updateStats();saveNow();
})();
