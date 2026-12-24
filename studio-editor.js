(()=>{'use strict';
const $=s=>document.querySelector(s),$$=s=>[...document.querySelectorAll(s)],NS='http://www.w3.org/2000/svg',svg=$('#artboard'),scene=$('#scene'),selection=$('#selection'),holder=$('#canvas-holder'),viewport=$('#canvas-scroll');
const clamp=(n,a,b)=>Math.max(a,Math.min(b,n)),copy=x=>JSON.parse(JSON.stringify(x)),num=(v,f=0)=>Number.isFinite(Number(v))?Number(v):f;
const colors=['#0084fa','#d5eafa','#f4f6fb','#172a3c','#f9bf6a'];let serial=0,selected=null,zoom=null,drag=null,noticeTimer=0;
const makeId=()=>Date.now().toString(36)+'-'+(++serial).toString(36);
const base=(type,x,y,w,h)=>({id:makeId(),type,name:type[0].toUpperCase()+type.slice(1),x,y,w,h,rotation:0,skew:0,opacity:100,fill:'#0084fa',stroke:'#ffffff',strokeWidth:0,radius:20,shadow:false,hidden:false,text:'Your idea',font:'Arial',fontSize:64,weight:'700',src:''});
function starter(kind='social'){
 const [w,h]=kind==='reel'?[1080,1920]:kind==='slide'?[1920,1080]:[1080,1080],isTall=kind==='reel';
 const background=base('rect',0,0,w,h);Object.assign(background,{name:'Ink panel',fill:'#101a29',radius:0});
 const bar=base('rect',w*.08,h*.08,w*.19,h*.012);Object.assign(bar,{fill:'#0084fa',radius:3,name:'Brand line'});
 const round=base('ellipse',w*.43,h*.26,w*.40,Math.min(h*.40,w*.40));Object.assign(round,{name:'Graphic circle',fill:'#0084fa',shadow:true});
 const shape=base('rect',w*.50,h*.33,w*.38,Math.min(h*.26,w*.25));Object.assign(shape,{name:'Layered shape',fill:'#d5eafa',rotation:-12,radius:33,shadow:true,opacity:92});
 const title=base('text',w*.08,h*.61,w*.84,Math.min(180,h*.18));Object.assign(title,{name:'Headline',text:'Design in motion.',fontSize:isTall?82:Math.min(110,w*.09),fill:'#f5f8fd'});
 const sub=base('text',w*.08,h*.81,w*.84,Math.min(80,h*.09));Object.assign(sub,{name:'Caption',text:'CINI FX  /  CREATIVE STUDIO',fontSize:Math.round(w*.025),fill:'#a4c8e9',weight:'400'});
 return {name:kind==='reel'?'Reel cover':kind==='slide'?'Wide graphic':'Social post',w,h,bg:'#101a29',layers:[background,bar,round,shape,title,sub]};
}
let doc=starter(),history=[],future=[];
function el(tag,attrs={}){const n=document.createElementNS(NS,tag);for(const [key,value] of Object.entries(attrs))if(value!==undefined)n.setAttribute(key,String(value));return n;}
function toast(msg){const t=$('#toast');t.textContent=msg;t.classList.add('show');clearTimeout(noticeTimer);noticeTimer=setTimeout(()=>t.classList.remove('show'),2800);}
function current(){return doc.layers.find(x=>x.id===selected);}
function syncStatus(s='Unsaved changes'){$('#save-state').textContent=s;}
function trimHistory(){let size=history.reduce((n,v)=>n+v.length,0);while(history.length>1&&(history.length>45||size>24*1024*1024))size-=history.shift().length;}
function checkpoint(){const snap=JSON.stringify(doc);if(history.at(-1)===snap)return;history.push(snap);trimHistory();future=[];syncStatus();updateButtons();}
function mutate(fn){checkpoint();fn();render();}
function restore(s){doc=JSON.parse(s);if(!current())selected=null;render();syncStatus();}
function undo(){if(!history.length)return;future.push(JSON.stringify(doc));restore(history.pop());}
function redo(){if(!future.length)return;history.push(JSON.stringify(doc));trimHistory();restore(future.pop());}
function updateButtons(){$('#undo').disabled=!history.length;$('#redo').disabled=!future.length;const item=current(),idx=doc.layers.indexOf(item);$('#delete').disabled=$('#duplicate').disabled=!item;$('#move-up').disabled=!item||idx===doc.layers.length-1;$('#move-down').disabled=!item||idx<1;}
function transform(o){return `translate(${o.x+o.w/2} ${o.y+o.h/2}) rotate(${o.rotation}) skewX(${o.skew}) translate(${-o.w/2} ${-o.h/2})`;}
function buildObject(o){const g=el('g',{'data-id':o.id,transform:transform(o),opacity:o.opacity/100});if(o.hidden)g.setAttribute('display','none');if(o.shadow)g.setAttribute('filter','url(#shadow)');
 const attrs={fill:o.fill,stroke:o.stroke,'stroke-width':o.strokeWidth};let node;
 if(o.type==='rect')node=el('rect',{x:0,y:0,width:o.w,height:o.h,rx:clamp(o.radius,0,Math.min(o.w,o.h)/2),...attrs});
 else if(o.type==='ellipse')node=el('ellipse',{cx:o.w/2,cy:o.h/2,rx:o.w/2,ry:o.h/2,...attrs});
 else if(o.type==='triangle')node=el('polygon',{points:`${o.w/2},0 ${o.w},${o.h} 0,${o.h}`,...attrs});
 else if(o.type==='image')node=el('image',{x:0,y:0,width:o.w,height:o.h,href:o.src,preserveAspectRatio:'xMidYMid meet'});
 else if(o.type==='text'){
  node=el('text',{x:0,y:o.fontSize*.84,fill:o.fill,stroke:o.stroke,'stroke-width':o.strokeWidth,'font-family':o.font,'font-size':o.fontSize,'font-weight':o.weight,'paint-order':'stroke fill'});
  o.text.split('\n').forEach((line,i)=>{const sp=el('tspan',{x:0,dy:i===0?0:o.fontSize*1.14});sp.textContent=line||' ';node.append(sp);});
  g.append(el('rect',{width:o.w,height:o.h,fill:'transparent','pointer-events':'all'}));
 }
 if(node)g.append(node);return g;
}
function renderScene(){
 svg.setAttribute('viewBox',`0 0 ${doc.w} ${doc.h}`);svg.style.background=doc.bg;scene.replaceChildren();
 const defs=el('defs'),filter=el('filter',{id:'shadow',x:'-50%',y:'-50%',width:'200%',height:'200%'});filter.append(el('feDropShadow',{dx:7,dy:12,stdDeviation:14,'flood-opacity':'.34','flood-color':'#000000'}));defs.append(filter);scene.append(defs,el('rect',{id:'artboard-bg',x:0,y:0,width:doc.w,height:doc.h,fill:doc.bg}));doc.layers.forEach(o=>scene.append(buildObject(o)));renderSelection();
}
function renderSelection(){selection.replaceChildren();const o=current();if(!o||o.hidden)return;const g=el('g',{transform:transform(o)});const scale=Math.max(.08,svg.getBoundingClientRect().width/doc.w),pixel=1/scale,r=Math.min(30,Math.max(5,5.5*pixel)),off=28*pixel;g.append(el('rect',{x:0,y:0,width:o.w,height:o.h,fill:'none',stroke:'#58b8ff','stroke-width':1.6*pixel,'stroke-dasharray':`${5*pixel} ${3*pixel}`}),el('line',{x1:o.w/2,y1:0,x2:o.w/2,y2:-off,stroke:'#59baff','stroke-width':1.6*pixel}));
 g.append(el('circle',{cx:o.w/2,cy:-off,r,fill:'#e6f4ff',stroke:'#0987eb','stroke-width':pixel*1.1,'data-handle':'rotate'}),el('rect',{x:o.w-r,y:o.h-r,width:r*2,height:r*2,rx:r*.2,fill:'#e6f4ff',stroke:'#0987eb','stroke-width':pixel*1.1,'data-handle':'resize'}));selection.append(g);
}
function renderLayers(){const list=$('#layer-list');list.replaceChildren();[...doc.layers].reverse().forEach(o=>{const row=document.createElement('div');row.className='layer-row'+(o.id===selected?' current':'')+(o.hidden?' hidden-layer':'');const btn=document.createElement('button');btn.className='layer-name';btn.setAttribute('aria-pressed',String(o.id===selected));const icon=document.createElement('i');icon.textContent={rect:'□',ellipse:'○',triangle:'△',text:'T',image:'▧'}[o.type];const title=document.createElement('span');title.textContent=o.name;btn.append(icon,title);btn.onclick=()=>select(o.id);btn.ondblclick=()=>{const n=prompt('Layer name',o.name);if(n&&n.trim())mutate(()=>o.name=n.trim().slice(0,90));};const vis=document.createElement('button');vis.className='visibility';vis.textContent=o.hidden?'◌':'●';vis.title=o.hidden?'Show layer':'Hide layer';vis.setAttribute('aria-label',vis.title);vis.onclick=()=>mutate(()=>o.hidden=!o.hidden);row.append(btn,vis);list.append(row);});}
function updateInspector(){const o=current();$('#doc-name').value=doc.name;$('#board-width').value=doc.w;$('#board-height').value=doc.h;$('#board-bg').value=doc.bg;$('#object-properties').hidden=!o;$('#empty-inspector').hidden=!!o;$('#inspector-title').textContent=o?o.name:'Canvas';$('#selected-type').textContent=o?o.type.toUpperCase():'ARTBOARD';if(!o)return;$('#text-properties').hidden=o.type!=='text';$('#radius-field').hidden=o.type!=='rect';$$('[data-prop]').forEach(inp=>{const v=o[inp.dataset.prop];if(inp.type==='checkbox')inp.checked=!!v;else inp.value=v;});$('#opacity-value').textContent=o.opacity+'%';}
function render(){renderScene();renderLayers();updateInspector();fitBoard();updateButtons();}
function select(id){selected=id;renderSelection();renderLayers();updateInspector();updateButtons();}
function fitBoard(){const pad=innerWidth<=760?26:50,bw=Math.max(120,viewport.clientWidth-pad),bh=Math.max(100,viewport.clientHeight-pad),f=Math.min(bw/doc.w,bh/doc.h),z=zoom===null?f:zoom;svg.style.width=Math.max(1,doc.w*z)+'px';svg.style.height=Math.max(1,doc.h*z)+'px';$('#zoom-value').textContent=zoom===null?'Fit':Math.round(z*100)+'%';renderSelection();}
function changeZoom(delta){let old=svg.getBoundingClientRect().width/doc.w;zoom=clamp(old*delta,.06,4);fitBoard();}
function add(type){const w=Math.round(doc.w*.27),h=Math.round(doc.h*.22),o=base(type,Math.round(doc.w*.35),Math.round(doc.h*.30),w,h);if(type==='text'){o.w=Math.round(doc.w*.65);o.x=Math.round(doc.w*.12);o.h=Math.min(170,Math.round(doc.h*.16));o.fill='#f5f8fc';o.fontSize=Math.max(24,Math.round(doc.w*.063));}else o.fill=colors[doc.layers.length%colors.length];mutate(()=>{doc.layers.push(o);selected=o.id;});}
function remove(){if(!current())return;mutate(()=>{doc.layers=doc.layers.filter(o=>o.id!==selected);selected=null;});}
function duplicate(){const o=current();if(!o)return;mutate(()=>{const n=copy(o);n.id=makeId();n.x+=24;n.y+=24;n.name+=' copy';doc.layers.push(n);selected=n.id;});}
function moveLayer(d){const o=current(),i=doc.layers.indexOf(o),next=i+d;if(i<0||next<0||next>=doc.layers.length)return;mutate(()=>{doc.layers.splice(i,1);doc.layers.splice(next,0,o);});}
function coordinates(e){const point=new DOMPoint(e.clientX,e.clientY).matrixTransform(svg.getScreenCTM().inverse());return {x:point.x,y:point.y};}
function angle(pt,c){return Math.atan2(pt.y-c.y,pt.x-c.x)*180/Math.PI;}
svg.addEventListener('pointerdown',e=>{if(e.button!==0)return;const handle=e.target.closest('[data-handle]'),target=e.target.closest('[data-id]');if(!handle&&!target){select(null);return;}const o=target?doc.layers.find(x=>x.id===target.dataset.id):current();if(!o||o.hidden)return;e.preventDefault();select(o.id);const start=coordinates(e);drag={type:handle?handle.dataset.handle:'move',pid:e.pointerId,start,o,original:copy(o),before:JSON.stringify(doc),moved:false};svg.setPointerCapture(e.pointerId);});
svg.addEventListener('pointermove',e=>{if(!drag||e.pointerId!==drag.pid)return;const pt=coordinates(e),o=drag.o,orig=drag.original,dx=pt.x-drag.start.x,dy=pt.y-drag.start.y;if(Math.hypot(dx,dy)<.5&&!drag.moved)return;drag.moved=true;
 if(drag.type==='move'){o.x=Math.round(orig.x+dx);o.y=Math.round(orig.y+dy);}
 else if(drag.type==='rotate'){const center={x:orig.x+orig.w/2,y:orig.y+orig.h/2};o.rotation=Math.round(orig.rotation+angle(pt,center)-angle(drag.start,center));if(e.shiftKey)o.rotation=Math.round(o.rotation/15)*15;}
 else{const rad=-orig.rotation*Math.PI/180,sx=dx*Math.cos(rad)-dy*Math.sin(rad),sy=dx*Math.sin(rad)+dy*Math.cos(rad),skew=Math.tan(orig.skew*Math.PI/180);o.w=clamp(Math.round(orig.w+sx-skew*sy),8,8192);o.h=clamp(Math.round(orig.h+sy),8,8192);if(e.shiftKey||o.type==='image')o.h=Math.round(o.w*orig.h/orig.w);}
 renderScene();updateInspector();
});
function endDrag(){if(!drag)return;if(drag.moved){history.push(drag.before);trimHistory();future=[];syncStatus();updateButtons();}drag=null;}svg.addEventListener('pointerup',endDrag);svg.addEventListener('pointercancel',endDrag);
function setProp(inp){const o=current();if(!o)return;const key=inp.dataset.prop;let v=inp.type==='checkbox'?inp.checked:inp.type==='number'||inp.type==='range'?num(inp.value,o[key]):inp.value;if(['w','h'].includes(key))v=clamp(v,8,8192);if(key==='fontSize')v=clamp(v,8,500);if(key==='rotation')v=clamp(v,-3600,3600);if(key==='skew')v=clamp(v,-50,50);if(key==='radius')v=Math.max(0,v);if(key==='strokeWidth')v=clamp(v,0,80);if(key==='opacity')v=clamp(v,0,100);if(o[key]===v)return;mutate(()=>{o[key]=v;});}
$$('[data-prop]').forEach(inp=>inp.addEventListener('change',()=>setProp(inp)));
// Text is a live design property; group one focus session as a single undo step.
const liveText=document.querySelector('[data-prop="text"]');let textCheckpoint=false;
liveText.addEventListener('focus',()=>{textCheckpoint=false;});
liveText.addEventListener('input',()=>{const o=current();if(!o||o.type!=='text'||o.text===liveText.value)return;if(!textCheckpoint){checkpoint();textCheckpoint=true;}o.text=liveText.value;renderScene();updateButtons();});
liveText.addEventListener('blur',()=>{textCheckpoint=false;});

$('#doc-name').addEventListener('change',e=>mutate(()=>doc.name=e.target.value.trim()||'Untitled design'));
for(const k of ['width','height'])$('#board-'+k).addEventListener('change',e=>mutate(()=>doc[k==='width'?'w':'h']=clamp(Math.round(num(e.target.value,1080)),64,4096)));
$('#board-bg').addEventListener('change',e=>mutate(()=>doc.bg=e.target.value));
$('#undo').onclick=undo;$('#redo').onclick=redo;$('#fit').onclick=()=>{zoom=null;fitBoard();};$('#zoom-in').onclick=()=>changeZoom(1.2);$('#zoom-out').onclick=()=>changeZoom(1/1.2);$('#delete').onclick=remove;$('#duplicate').onclick=duplicate;$('#move-up').onclick=()=>moveLayer(1);$('#move-down').onclick=()=>moveLayer(-1);$('#add-layer').onclick=()=>add('rect');$$('[data-add]').forEach(b=>b.onclick=()=>add(b.dataset.add));
$('#new-doc').onclick=()=>{if(!confirm('Start a new blank document? You can undo this, or save your current project first.'))return;mutate(()=>{doc={name:'Untitled design',w:1080,h:1080,bg:'#101a29',layers:[]};selected=null;zoom=null;});};
$$('[data-template]').forEach(b=>b.onclick=()=>{if(doc.layers.length&&!confirm('Replace the canvas with this starter design? Undo will restore your current work.'))return;mutate(()=>{doc=starter(b.dataset.template);selected=null;zoom=null;});});
function readFile(file){return new Promise((res,rej)=>{const reader=new FileReader();reader.onload=()=>res(String(reader.result));reader.onerror=rej;reader.readAsDataURL(file);});}
$('#upload-img').onclick=()=>$('#image-file').click();
$('#image-file').onchange=async e=>{const f=e.target.files[0];e.target.value='';if(!f)return;if(f.size>12*1024*1024){toast('Image is too large. Choose a file under 12 MB.');return;}if(!/^image\/(png|jpeg|webp|gif)$/i.test(f.type)){toast('Choose PNG, JPEG, WebP or GIF.');return;}try{const src=await readFile(f),img=new Image();img.src=src;await img.decode();const scale=Math.min(doc.w*.6/img.naturalWidth,doc.h*.6/img.naturalHeight,1),w=img.naturalWidth*scale,h=img.naturalHeight*scale,o=base('image',(doc.w-w)/2,(doc.h-h)/2,w,h);o.src=src;o.name=f.name.slice(0,90);mutate(()=>{doc.layers.push(o);selected=o.id;});toast('Image added locally.');}catch{toast('Could not read this image.');}};
const storageKey='cinifx-design-studio-v1';
$('#save-doc').onclick=()=>{try{localStorage.setItem(storageKey,JSON.stringify(doc));syncStatus('Saved locally');toast('Saved in this browser. Download Project for a portable copy.');}catch{toast('Browser storage is full. Download Project instead.');}};
function download(blob,name){const url=URL.createObjectURL(blob),a=document.createElement('a');a.href=url;a.download=name;document.body.append(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(url),3000);}
function filename(){return doc.name.replace(/[^a-z0-9_-]+/gi,'-').replace(/^-|-$/g,'').slice(0,70)||'cini-design';}
$('#download-doc').onclick=()=>download(new Blob([JSON.stringify(doc,null,2)],{type:'application/json'}),filename()+'.cinifx.json');
function safeProject(raw){if(!raw||!Number.isFinite(+raw.w)||!Number.isFinite(+raw.h)||!Array.isArray(raw.layers)||raw.layers.length>250)throw Error('Invalid project');const out={name:String(raw.name||'Untitled design').slice(0,90),w:clamp(Math.round(+raw.w),64,4096),h:clamp(Math.round(+raw.h),64,4096),bg:/^#[0-9a-f]{6}$/i.test(raw.bg)?raw.bg:'#101a29',layers:[]};
 for(const val of raw.layers){if(!val||!['rect','ellipse','triangle','text','image'].includes(val.type))continue;const o=base(val.type,num(val.x),num(val.y),clamp(num(val.w,120),8,8192),clamp(num(val.h,120),8,8192));o.name=String(val.name||o.name).slice(0,90);for(const k of ['fill','stroke'])if(/^#[0-9a-f]{6}$/i.test(val[k]))o[k]=val[k];o.rotation=clamp(num(val.rotation),-3600,3600);o.skew=clamp(num(val.skew),-50,50);o.opacity=clamp(num(val.opacity,100),0,100);o.radius=clamp(num(val.radius),0,4096);o.strokeWidth=clamp(num(val.strokeWidth),0,80);o.hidden=!!val.hidden;o.shadow=!!val.shadow;o.text=String(val.text||'').slice(0,500);o.font=['Arial','Georgia','Trebuchet MS','Verdana','Courier New','Impact'].includes(val.font)?val.font:'Arial';o.fontSize=clamp(num(val.fontSize,64),8,500);o.weight=String(val.weight)==='700'?'700':'400';if(o.type==='image'){if(typeof val.src!=='string'||!/^data:image\/(png|jpeg|webp|gif);base64,[A-Za-z0-9+/=]+$/i.test(val.src)||val.src.length>18*1024*1024)continue;o.src=val.src;}out.layers.push(o);}return out;}
$('#load-doc').onclick=()=>$('#project-file').click();$('#project-file').onchange=async e=>{const f=e.target.files[0];e.target.value='';if(!f)return;try{if(f.size>60*1024*1024)throw Error();const incoming=safeProject(JSON.parse(await f.text()));mutate(()=>{doc=incoming;selected=null;zoom=null;});toast('Project opened locally.');}catch{toast('This is not a valid CINI FX project file.');}};
function svgBlob(){const out=el('svg',{xmlns:NS,width:doc.w,height:doc.h,viewBox:`0 0 ${doc.w} ${doc.h}`});const g=scene.cloneNode(true);g.querySelectorAll('[data-id]').forEach(x=>x.removeAttribute('data-id'));out.append(g);return new Blob([new XMLSerializer().serializeToString(out)],{type:'image/svg+xml;charset=utf-8'});}
$('#export-svg').onclick=()=>{download(svgBlob(),filename()+'.svg');toast('SVG exported.');};
$('#export-png').onclick=async()=>{const blob=svgBlob(),url=URL.createObjectURL(blob);try{const img=new Image();img.src=url;await img.decode();const c=document.createElement('canvas');c.width=doc.w;c.height=doc.h;c.getContext('2d').drawImage(img,0,0);c.toBlob(b=>{if(b){download(b,filename()+'.png');toast('PNG exported at '+doc.w+' × '+doc.h+'.');}else toast('PNG export failed. Try a smaller artboard.');},'image/png');}catch{toast('PNG export failed. SVG and project export are available.');}finally{URL.revokeObjectURL(url);}};
document.addEventListener('keydown',e=>{if(e.target.matches('input,textarea,select,[contenteditable]'))return;const mod=e.ctrlKey||e.metaKey;if(mod&&e.key.toLowerCase()==='z'){e.preventDefault();e.shiftKey?redo():undo();return;}if(mod&&e.key.toLowerCase()==='y'){e.preventDefault();redo();return;}if(mod&&e.key.toLowerCase()==='d'){e.preventDefault();duplicate();return;}if(mod&&e.key.toLowerCase()==='s'){e.preventDefault();$('#save-doc').click();return;}if(e.key==='Escape'){select(null);return;}const o=current();if(!o)return;if(e.key==='Delete'||e.key==='Backspace'){e.preventDefault();remove();return;}const dirs={ArrowLeft:[-1,0],ArrowRight:[1,0],ArrowUp:[0,-1],ArrowDown:[0,1]};if(dirs[e.key]){e.preventDefault();const d=dirs[e.key],step=e.shiftKey?10:1;mutate(()=>{o.x+=d[0]*step;o.y+=d[1]*step;});}});
try{const saved=localStorage.getItem(storageKey);if(saved){doc=safeProject(JSON.parse(saved));syncStatus('Saved design restored');}}catch{}
new ResizeObserver(fitBoard).observe(viewport);render();
})();
