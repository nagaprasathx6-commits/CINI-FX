'use strict';
const $=id=>document.getElementById(id),preview=$('preview'),handles=$('handles'),pc=preview.getContext('2d'),hc=handles.getContext('2d'),scratch=document.createElement('canvas'),matte=document.createElement('canvas'),layer=document.createElement('canvas'),shape=document.createElement('canvas');
const mk=()=>({id:Math.random().toString(36).slice(2),name:'Mask '+String(masks.length+1).padStart(2,'0'),points:[],closed:false,operation:'add',feather:0,expand:0,opacity:100,enabled:true,interpolation:'linear',keys:[]});
let masks=[],selected='',source=null,sourceURL='',sourceName='',kind='',duration=0,W=0,H=0,view='overlay',mode='draw',inverted=false,drag=null,overrideTime=null,exporting=false,pendingSource='',noticeTimer,trackRunning=false,trackCancel=false,sequenceRunning=false,sequenceCancel=false;
let personCutout=null,personRunner=null,personLoading=false;
const PERSON_RUNTIME='https://cdn.jsdelivr.net/npm/@huggingface/transformers@3.8.1';
const PERSON_MODEL='Xenova/modnet', PERSON_REVISION='7aaa8a2';
function personMessage(text){$('person-status').textContent=text}
function clearPerson(){personCutout=null;$('clear-person').disabled=true;render()}
async function loadPersonRunner(){
const {AutoModel,AutoProcessor,RawImage,env}=await import(PERSON_RUNTIME);
env.allowLocalModels=false;env.useBrowserCache=true;env.backends.onnx.wasm.numThreads=1;env.backends.onnx.wasm.proxy=false;
const progress_callback=p=>{if(p.status==='progress'&&Number.isFinite(p.progress))personMessage('Downloading MODNet model: '+Math.round(p.progress)+'% · '+(p.file||''));};
let options={device:'wasm',dtype:'q8',revision:PERSON_REVISION,progress_callback};
const processor=await AutoProcessor.from_pretrained(PERSON_MODEL,{revision:PERSON_REVISION});
let model;
try{model=await AutoModel.from_pretrained(PERSON_MODEL,options)}catch(error){personMessage('Quantized model unavailable; trying full precision CPU model.');model=await AutoModel.from_pretrained(PERSON_MODEL,{...options,dtype:'fp32'})}
return {model,processor,RawImage,dtype:options.dtype};
}
async function createPersonCutout(){
if(!source||!W||!H||kind!=='image'||exporting||trackRunning)return flash('Import a still image first');
if(personLoading)return;personLoading=true;$('auto-person').disabled=true;
const capturedSource=source;if(kind==='video')source.pause();const capturedTime=now();try{
personMessage('Loading optional MODNet CPU/WASM runtime and model. Your media remains in this browser.');
if(!personRunner)personRunner=await loadPersonRunner();
if(capturedSource!==source||Math.abs(capturedTime-now())>.001)throw Error('Source or frame changed. Run cutout again.');
let frame=document.createElement('canvas');let f=Math.min(1,1280/Math.max(W,H));frame.width=Math.max(1,Math.round(W*f));frame.height=Math.max(1,Math.round(H*f));frame.getContext('2d').drawImage(capturedSource,0,0,frame.width,frame.height);
let rgba=frame.getContext('2d').getImageData(0,0,frame.width,frame.height).data,rgb=new Uint8ClampedArray(frame.width*frame.height*3);for(let i=0,j=0;i<rgba.length;i+=4,j+=3){rgb[j]=rgba[i];rgb[j+1]=rgba[i+1];rgb[j+2]=rgba[i+2]}
const image=new personRunner.RawImage(rgb,frame.width,frame.height,3);
personMessage('Computing portrait alpha on this device…');
const {pixel_values}=await personRunner.processor(image),prediction=await personRunner.model({input:pixel_values}),out=prediction.output;
if(capturedSource!==source||Math.abs(capturedTime-now())>.001)throw Error('Source or frame changed. Run cutout again.');
if(!out||!out.dims||!out.data)throw Error('The model returned no portrait matte.');
const ww=out.dims.at(-1),hh=out.dims.at(-2),values=out.data;
if(!ww||!hh||values.length!==ww*hh)throw Error('Unexpected portrait mask shape.');
let resultCanvas=document.createElement('canvas');resultCanvas.width=ww;resultCanvas.height=hh;let cx=resultCanvas.getContext('2d'),im=cx.createImageData(ww,hh);
for(let i=0,j=0;i<values.length;i++,j+=4){im.data[j]=im.data[j+1]=im.data[j+2]=255;im.data[j+3]=Math.round(clamp(Number(values[i]),0,1)*255)}cx.putImageData(im,0,0);
personCutout={canvas:resultCanvas,source:capturedSource,time:capturedTime};$('clear-person').disabled=false;personMessage(kind==='video'?'Cutout is for the current paused frame only. Export PNG or clear it before full-video export.':'Person cutout ready. Manual add/subtract polygons refine its edges.');setView('alpha');refresh();render();
}catch(e){personMessage('Automatic cutout unavailable on this device or network. Manual masks still work.');flash('Auto cutout unavailable; use manual polygon masks.');console.warn('Optional local segmenter:',e.message)}
finally{personLoading=false;$('auto-person').disabled=false;}}
const active=()=>masks.find(m=>m.id===selected),copy=p=>p.map(x=>[...x]),clamp=(x,a,b)=>Math.max(a,Math.min(b,x)),now=()=>kind==='video'&&source?source.currentTime:0,step=()=>1/Number($('fps').value);
function flash(text){$('notice').textContent=text;clearTimeout(noticeTimer);noticeTimer=setTimeout(()=>$('notice').textContent='',4200)}
function timeString(t){let minutes=Math.floor(t/60),seconds=(t%60).toFixed(2);return String(minutes).padStart(2,'0')+':'+seconds.padStart(5,'0')}
function newMask(){if(masks.length>=20)return flash('Maximum 20 mask layers');let m=mk();masks.push(m);selected=m.id;mode='draw';overrideTime=null;refresh();render()}
function pointsAt(m,t){if(!m.keys.length)return m.points;let a=m.keys[0],b=m.keys.at(-1);if(t<=a.time)b=a;else if(t>=b.time)a=b;else for(let i=0;i<m.keys.length-1;i++){if(t>=m.keys[i].time&&t<=m.keys[i+1].time){a=m.keys[i];b=m.keys[i+1];break}}let f=a.time===b.time||m.interpolation==='hold'?0:(t-a.time)/(b.time-a.time);return a.points.map((p,i)=>p.map((v,d)=>v+(b.points[i][d]-v)*f))}
function shown(m,t=now()){return m.id===selected&&overrideTime!==null&&Math.abs(overrideTime-t)<.03?m.points:pointsAt(m,t)}
function resizeBuffer(c,w,h){if(c.width!==w||c.height!==h){c.width=w;c.height=h}}
function path(ctx,p,w,h){ctx.beginPath();if(!p.length)return;ctx.moveTo(p[0][0]*w,p[0][1]*h);for(let i=1;i<p.length;i++)ctx.lineTo(p[i][0]*w,p[i][1]*h);ctx.closePath()}
function maskAt(w,h,t){resizeBuffer(matte,w,h);resizeBuffer(layer,w,h);resizeBuffer(shape,w,h);let mctx=matte.getContext('2d'),lctx=layer.getContext('2d'),sctx=shape.getContext('2d'),scale=w/Math.max(W,1);mctx.clearRect(0,0,w,h);if(personCutout&&personCutout.source===source&&(kind==='image'||Math.abs(t-personCutout.time)<.001)){mctx.filter='blur('+Math.max(.4,w/1000)+'px)';mctx.drawImage(personCutout.canvas,0,0,w,h);mctx.filter='none'}
for(let m of masks){let p=shown(m,t);if(!m.enabled||!m.closed||p.length<3||m.opacity===0)continue;sctx.clearRect(0,0,w,h);sctx.globalCompositeOperation='source-over';sctx.fillStyle='white';sctx.strokeStyle='white';sctx.lineJoin='round';sctx.lineCap='round';path(sctx,p,w,h);sctx.fill();if(m.expand){sctx.globalCompositeOperation=m.expand>0?'source-over':'destination-out';sctx.lineWidth=Math.max(.01,Math.abs(m.expand)*2*scale);sctx.stroke();sctx.globalCompositeOperation='source-over'}lctx.clearRect(0,0,w,h);lctx.filter=m.feather?'blur('+Math.max(.01,m.feather*scale)+'px)':'none';lctx.drawImage(shape,0,0);lctx.filter='none';mctx.globalCompositeOperation=m.operation==='subtract'?'destination-out':'source-over';mctx.globalAlpha=m.opacity/100;mctx.drawImage(layer,0,0);mctx.globalAlpha=1}
mctx.globalCompositeOperation='source-over';if(inverted){lctx.clearRect(0,0,w,h);lctx.fillStyle='white';lctx.fillRect(0,0,w,h);lctx.globalCompositeOperation='destination-out';lctx.drawImage(matte,0,0);lctx.globalCompositeOperation='source-over';mctx.clearRect(0,0,w,h);mctx.drawImage(layer,0,0)}return matte}
function drawSource(ctx,w,h){if(!source)return;try{ctx.drawImage(source,0,0,w,h)}catch{}}
function output(ctx,w,h,t,format){ctx.globalCompositeOperation='source-over';ctx.clearRect(0,0,w,h);let m=maskAt(w,h,t);if(format==='matte'){ctx.fillStyle='#000';ctx.fillRect(0,0,w,h);ctx.drawImage(m,0,0);return}resizeBuffer(scratch,w,h);let sc=scratch.getContext('2d');sc.clearRect(0,0,w,h);sc.globalCompositeOperation='source-over';drawSource(sc,w,h);sc.globalCompositeOperation='destination-in';sc.drawImage(m,0,0);sc.globalCompositeOperation='source-over';if(format==='composite'){ctx.fillStyle=$('background').value;ctx.fillRect(0,0,w,h)}else if(format==='checker'){let tile=Math.max(8,Math.round(w/45));for(let y=0;y<h;y+=tile)for(let x=0;x<w;x+=tile){ctx.fillStyle=((x/tile+y/tile)%2)?'#b7c0ce':'#e4e8ef';ctx.fillRect(x,y,tile,tile)}}ctx.drawImage(scratch,0,0)}
function render(){if(!source||!W||!H)return;let w=preview.width,h=preview.height,t=now();if(view==='matte')output(pc,w,h,t,'matte');else if(view==='alpha')output(pc,w,h,t,'checker');else{pc.clearRect(0,0,w,h);drawSource(pc,w,h);if(view==='overlay'){let m=maskAt(w,h,t);resizeBuffer(scratch,w,h);let sc=scratch.getContext('2d');sc.clearRect(0,0,w,h);sc.globalCompositeOperation='source-over';sc.fillStyle='rgba(85,154,255,.35)';sc.fillRect(0,0,w,h);sc.globalCompositeOperation='destination-in';sc.drawImage(m,0,0);sc.globalCompositeOperation='source-over';pc.drawImage(scratch,0,0)}}hc.clearRect(0,0,w,h);if(view==='overlay'||view==='original'){let d= Math.max(2.5,w/240);for(let m of masks){let p=shown(m,t);if(!p.length)continue;let is=m.id===selected;hc.strokeStyle=is?'#8cbdff':'#ecac60';hc.lineWidth=d*.42;hc.beginPath();hc.moveTo(p[0][0]*w,p[0][1]*h);for(let i=1;i<p.length;i++)hc.lineTo(p[i][0]*w,p[i][1]*h);if(m.closed)hc.closePath();hc.stroke();if(is)for(let i=0;i<p.length;i++){let x=p[i][0]*w,y=p[i][1]*h;hc.beginPath();hc.arc(x,y,d,0,Math.PI*2);hc.fillStyle=i===0?'#d3f498':'#101b2c';hc.fill();hc.strokeStyle='#bfd6ff';hc.stroke()}}}updateTime()}
function fit(){if(!W||!H)return;let area=$('viewer'),availableW=area.clientWidth-28,availableH=Math.max(190,area.clientHeight-28),fit=Math.min(availableW/W,availableH/H,1);let cssW=Math.max(1,Math.floor(W*fit)),cssH=Math.max(1,Math.floor(H*fit));$('stage').style.width=cssW+'px';$('stage').style.height=cssH+'px';let scale=Math.min(1,1280/Math.max(W,H));resizeBuffer(preview,Math.max(1,Math.round(W*scale)),Math.max(1,Math.round(H*scale)));resizeBuffer(handles,preview.width,preview.height);render()}
function updateTime(){$('timeLabel').textContent=timeString(now());$('scrub').value=now();$('end').textContent=duration.toFixed(2)+'s';$('play').textContent=source&&kind==='video'&&!source.paused?'■ Pause':'▶ Play';$('status').textContent=source?W+'×'+H+' · '+masks.length+' mask'+(masks.length!==1?'s':'')+' · '+(kind==='video'?'video':'image'):'Ready'}
let loadingSource=false;
const life=CiniStudioLifecycle(()=>({busy:loadingSource||trackRunning||exporting||sequenceRunning||personLoading,dirty:!!source||!!pendingSource||masks.some(m=>m.points.length>0),detail:'Roto masks: save project JSON; keep source media separately.'}),visible=>{if(!visible&&!trackRunning&&!exporting&&!personLoading)source?.pause?.()});
function refresh(){life.update();let m=active();$('mask-list').replaceChildren(...masks.map(o=>{let row=document.createElement('div');row.className='mask-row'+(o.enabled?'':' disabled-layer');let btn=document.createElement('button');btn.textContent=(o.operation==='subtract'?'− ':'＋ ')+o.name;btn.className=o===m?'active':'';btn.disabled=trackRunning||exporting;btn.onclick=()=>{selected=o.id;overrideTime=null;mode=o.closed?'edit':'draw';refresh();render()};let del=document.createElement('button');del.textContent='×';del.title='Delete mask';del.disabled=trackRunning||exporting;del.onclick=()=>{masks=masks.filter(x=>x!==o);selected=masks.at(-1)?.id||'';if(!masks.length)newMask();else {overrideTime=null;refresh();render()}};row.append(btn,del);return row}));$('mask-title').textContent=m?.name||'No mask';$('mask-name').value=m?.name||'';$('operation').value=m?.operation||'add';$('feather').value=m?.feather||0;$('expand').value=m?.expand||0;$('opacity').value=m?.opacity??100;$('opacity-value').textContent=(m?.opacity??100)+'%';$('interpolation').value=m?.interpolation||'linear';$('mask-enabled').checked=m?.enabled!==false;$('feather-value').textContent=(m?.feather||0)+' px';$('expand-value').textContent=(m?.expand||0)+' px';$('pointcount').textContent=(m?.points.length||0)+' vertices · '+(m?.closed?'closed path':'open path');$('draw').classList.toggle('active',mode==='draw');$('edit').classList.toggle('active',mode==='edit');let busy=trackRunning||exporting;for(let id of ['mask-name','operation','feather','expand','opacity','interpolation','mask-enabled','clear','close-mask','undo'])$(id).disabled=!m||busy;for(let id of ['prev','play','next','keyframe','remove-key','track','track-back','scrub','video-export','fps','track-radius','track-confidence','track-range','sequence-export','sequence-start','sequence-end','sequence-type'])$(id).disabled=kind!=='video'||busy;$('export-stop').disabled=!sequenceRunning;$('track-stop').disabled=!trackRunning;for(let id of ['png','matte-png'])$(id).disabled=!source||busy;for(let id of ['load','load2','vault','remove-source','open','save','draw','edit','add-mask','invert'])$(id).disabled=busy;$('auto-person').disabled=kind!=='image'||busy||personLoading;$('person-section').hidden=kind==='video';markers();updateTime()}
function markers(){$('markers').replaceChildren(...(active()?.keys||[]).map(k=>{let e=document.createElement('button');e.className='marker';e.style.left=100*k.time/Math.max(duration,.001)+'%';e.title=timeString(k.time);e.disabled=trackRunning||exporting;e.onclick=()=>seek(k.time);return e}))}
function resetMedia(keep=false){if(source&&kind==='video'){source.pause();source.removeAttribute('src');source.load()}if(sourceURL)URL.revokeObjectURL(sourceURL);source=null;sourceURL='';personCutout=null;$('clear-person').disabled=true;kind='';W=H=duration=0;overrideTime=null;$('stage').hidden=true;$('empty').hidden=false;$('source-name').textContent=pendingSource?'Reattach '+pendingSource:'No media imported';$('source-meta').textContent='Choose a local image or video.';if(!keep){masks=[];newMask()}refresh()}
async function loadFile(file){
 if(!file||loadingSource)return;if(!file.type.startsWith('image/')&&!file.type.startsWith('video/'))return flash('Select a supported image or video');
 let reattach=!!pendingSource;if(reattach&&pendingSource!==file.name&&!confirm('Project references '+pendingSource+'. Attach '+file.name+' instead?'))return;
 if(exporting||trackRunning||personLoading)return flash('Wait for processing to finish');
 if(source&&!reattach&&masks.some(m=>m.points.length)&&!confirm('Replace source and masks? Save current project JSON first if needed.'))return;
 loadingSource=true;life.update();const nextURL=URL.createObjectURL(file),nextKind=file.type.startsWith('video/')?'video':'image';let m=nextKind==='video'?document.createElement('video'):new Image(),committed=false;
 try{
  await new Promise((resolve,reject)=>{let timer=setTimeout(()=>finish(Error('Media loading timed out.')),12000);function finish(error){clearTimeout(timer);m.onerror=m.onloadeddata=m.onload=null;error?reject(error):resolve()}m.onerror=()=>finish(Error('This browser cannot decode the selected file.'));if(nextKind==='video'){m.preload='auto';m.muted=true;m.playsInline=true;m.onloadeddata=()=>finish()}else m.onload=()=>finish();m.src=nextURL});
  const nextW=nextKind==='video'?m.videoWidth:m.naturalWidth,nextH=nextKind==='video'?m.videoHeight:m.naturalHeight,nextDuration=nextKind==='video'?m.duration:0;if(!nextW||!nextH||!Number.isFinite(nextDuration))throw Error('Invalid media dimensions or duration');
  resetMedia(reattach);sourceURL=nextURL;sourceName=file.name;kind=nextKind;source=m;W=nextW;H=nextH;duration=nextDuration;committed=true;
  pendingSource='';$('sequence-start').value='0';$('sequence-end').value='';$('sequence-end').placeholder=duration.toFixed(3);$('stage').hidden=false;$('empty').hidden=true;$('source-name').textContent=file.name;$('source-meta').textContent=W+' × '+H+(kind==='video'?' · '+duration.toFixed(2)+' sec':' · image');$('scrub').max=Math.max(duration,.001);
  if(kind==='video'){m.onseeked=()=>{if(!trackRunning&&!exporting){overrideTime=null;render();refresh()}};m.addEventListener('play',videoLoop);m.addEventListener('pause',()=>{render();updateTime()})}
  fit();refresh();flash('Source imported locally. Save project JSON before closing.');
 }catch(e){flash('Could not open source; '+(committed?'check media: ':'existing project kept: ')+e.message)}
 finally{if(!committed){if(nextKind==='video'){m.pause();m.removeAttribute('src');m.load()}URL.revokeObjectURL(nextURL)}loadingSource=false;life.update()}
}
function videoLoop(){if(exporting)return;if(kind==='video'&&source&&!source.paused&&!source.ended){render();requestAnimationFrame(videoLoop)}else{render();updateTime()}}
function seek(t){if(kind!=='video'||exporting||trackRunning)return;if(personCutout){clearPerson();personMessage('Frame changed. Run person cutout again if needed.')}source.pause();overrideTime=null;source.currentTime=clamp(t,0,duration);updateTime()}
function seekAwait(t){return new Promise((resolve,reject)=>{let m=source;if(!m||kind!=='video')return reject(Error('No video source'));if(Math.abs(m.currentTime-t)<.0005&&m.readyState>=2)return resolve();let timer=setTimeout(()=>{m.removeEventListener('seeked',done);reject(Error('Video seek timed out'))},8000);function done(){clearTimeout(timer);resolve()}m.addEventListener('seeked',done,{once:true});m.currentTime=clamp(t,0,duration)})}
$('load').onclick=$('load2').onclick=()=>$('media-file').click();$('media-file').onchange=()=>{loadFile($('media-file').files[0]);$('media-file').value=''};$('vault').onclick=async()=>{if(!window.CiniVault)return flash('Asset vault unavailable');let f=await CiniVault.pick({accept:'image/*,video/*'}).catch(()=>null);if(f)loadFile(f)};$('remove-source').onclick=()=>{if(source&&confirm('Remove current media? Save your project first.')){pendingSource='';resetMedia(false)}};
$('draw').onclick=()=>{mode='draw';refresh();if(active()?.closed)flash('Closed path: use Edit Points, or add a new mask')};$('edit').onclick=()=>{mode='edit';refresh()};$('add-mask').onclick=newMask;
$('close-mask').onclick=()=>{let m=active();if(!m||m.points.length<3)return flash('Add at least 3 vertices');m.closed=true;mode='edit';if(kind==='video'){recordKey(m,now(),m.points);overrideTime=null}refresh();render()};$('undo').onclick=()=>{let m=active();if(!m)return;if(m.keys.length)return flash('Keyframed topology is locked. Clear the mask to start over.');m.points.pop();m.closed=false;mode='draw';refresh();render()};$('clear').onclick=()=>{let m=active();if(!m)return;if(m.keys.length&&!confirm('Clear this mask and its keyframes?'))return;m.points=[];m.keys=[];m.closed=false;mode='draw';overrideTime=null;refresh();render()};
function coord(e){let r=handles.getBoundingClientRect();return [clamp((e.clientX-r.left)/r.width,0,1),clamp((e.clientY-r.top)/r.height,0,1)]}
function dist(a,b){let r=handles.getBoundingClientRect();return Math.hypot((a[0]-b[0])*r.width,(a[1]-b[1])*r.height)}
handles.onpointerdown=e=>{let m=active();if(!source||!m||exporting||trackRunning)return;if(view==='matte'||view==='alpha'){view='overlay';setView(view)}if(kind==='video')source.pause();let p=coord(e),cur=shown(m);if(mode==='draw'&&!m.closed){if(m.points.length>=3&&dist(p,m.points[0])<12){$('close-mask').click();return}if(m.points.length>=250)return flash('Maximum 250 vertices per mask');m.points.push(p);overrideTime=now();refresh();render();return}if(kind==='video'&&m.closed&&m.keys.length>=400&&!m.keys.some(k=>Math.abs(k.time-now())<.001))return flash('400 key limit. Remove a key before editing this frame.');if(e.shiftKey&&m.closed&&cur.length>=3){m.points=copy(cur);overrideTime=now();drag={id:m.id,all:true,start:p,points:copy(cur)};handles.setPointerCapture(e.pointerId);return}let best=-1,d=Infinity;cur.forEach((q,i)=>{let ds=dist(p,q);if(ds<d){d=ds;best=i}});if(d<18&&best>=0){m.points=copy(cur);overrideTime=now();drag={id:m.id,index:best};handles.setPointerCapture(e.pointerId)}};
handles.onpointermove=e=>{if(!drag)return;let m=masks.find(x=>x.id===drag.id);if(m){let p=coord(e);if(drag.all){let dx=p[0]-drag.start[0],dy=p[1]-drag.start[1];dx=clamp(dx,-Math.min(...drag.points.map(v=>v[0])),1-Math.max(...drag.points.map(v=>v[0])));dy=clamp(dy,-Math.min(...drag.points.map(v=>v[1])),1-Math.max(...drag.points.map(v=>v[1])));m.points=drag.points.map(v=>[v[0]+dx,v[1]+dy])}else m.points[drag.index]=p;render()}};handles.onpointerup=handles.onpointercancel=()=>{if(drag){let m=masks.find(x=>x.id===drag.id);if(m&&m.closed&&kind==='video'){recordKey(m,now(),m.points);overrideTime=null}drag=null;refresh();render()}};
$('mask-name').oninput=()=>{if(active())active().name=$('mask-name').value.slice(0,40)||'Mask';$('mask-title').textContent=active()?.name||'';let selectedRow=$('mask-list').querySelector('.active');if(selectedRow)selectedRow.textContent=(active().operation==='subtract'?'− ':'＋ ')+active().name};
for(let id of ['operation','feather','expand','opacity','interpolation'])$(id).oninput=()=>{let m=active();if(!m)return;m[id]=['operation','interpolation'].includes(id)?$(id).value:Number($(id).value);$('feather-value').textContent=m.feather+' px';$('expand-value').textContent=m.expand+' px';$('opacity-value').textContent=m.opacity+'%';render()};$('mask-enabled').onchange=()=>{if(active()){active().enabled=$('mask-enabled').checked;refresh();render()}};$('invert').onchange=()=>{inverted=$('invert').checked;render()};
function setView(v){view=v;document.querySelectorAll('[data-view]').forEach(e=>e.classList.toggle('active',e.dataset.view===v));$('view-label').textContent=' / '+v.toUpperCase();render()}
document.querySelectorAll('[data-view]').forEach(e=>e.onclick=()=>setView(e.dataset.view));
$('scrub').oninput=()=>seek(Number($('scrub').value));$('prev').onclick=()=>seek(now()-step());$('next').onclick=()=>seek(now()+step());$('play').onclick=()=>{if(kind!=='video'||exporting)return;if(source.paused){if(personCutout){clearPerson();personMessage('Playing video. Pause and run cutout on another frame.')}overrideTime=null;source.play().catch(()=>flash('Playback not available'))}else source.pause();updateTime()};
function recordKey(m,t,p){let current=m.keys.find(k=>Math.abs(k.time-t)<.001);if(!current&&m.keys.length>=400)return false;m.keys=m.keys.filter(k=>Math.abs(k.time-t)>.001);m.keys.push({time:t,points:copy(p)});m.keys.sort((a,b)=>a.time-b.time);return true}
$('keyframe').onclick=()=>{let m=active();if(!m?.closed)return flash('Close your polygon before setting a keyframe');if(!recordKey(m,now(),shown(m)))return flash('Maximum 400 keyframes per mask');overrideTime=null;refresh();render();flash('Keyframe saved at '+timeString(now()))};
$('remove-key').onclick=()=>{let m=active();if(!m)return;m.keys=m.keys.filter(k=>Math.abs(k.time-now())>step()*.5);overrideTime=null;refresh();render()};
function pixelFrame(){let c=document.createElement('canvas'),f=Math.min(1,480/Math.max(W,H));c.width=Math.max(1,Math.round(W*f));c.height=Math.max(1,Math.round(H*f));let g=c.getContext('2d',{willReadFrequently:true});g.drawImage(source,0,0,c.width,c.height);let d=g.getImageData(0,0,c.width,c.height).data,gray=new Float32Array(c.width*c.height);for(let i=0,j=0;i<d.length;i+=4,j++)gray[j]=.299*d[i]+.587*d[i+1]+.114*d[i+2];return {gray,w:c.width,h:c.height}}
function inside(p,x,y){let hit=false;for(let i=0,j=p.length-1;i<p.length;j=i++){let a=p[i],b=p[j];if((a[1]>y)!==(b[1]>y)&&x<(b[0]-a[0])*(y-a[1])/(b[1]-a[1])+a[0])hit=!hit}return hit}
function samplePatches(a,p,radius){
  const r=4, candidates=[], pad=radius+r+1;
  let loX=Math.max(pad,Math.floor(Math.min(...p.map(q=>q[0]))*a.w)),hiX=Math.min(a.w-pad-1,Math.ceil(Math.max(...p.map(q=>q[0]))*a.w));
  let loY=Math.max(pad,Math.floor(Math.min(...p.map(q=>q[1]))*a.h)),hiY=Math.min(a.h-pad-1,Math.ceil(Math.max(...p.map(q=>q[1]))*a.h));
  function sample(x,y){if(x<pad||y<pad||x>=a.w-pad||y>=a.h-pad)return;let patch=[],sum=0,sq=0;for(let j=-r;j<=r;j+=2)for(let i=-r;i<=r;i+=2){let z=a.gray[(y+j)*a.w+x+i];patch.push(z);sum+=z;sq+=z*z}let mean=sum/patch.length,v=sq-sum*mean;if(v/patch.length<60)return;candidates.push({x,y,patch:patch.map(z=>z-mean),norm:Math.sqrt(v),texture:v})}
  const stride=Math.max(6,Math.round(Math.max(hiX-loX,hiY-loY)/9));
  for(let y=loY;y<=hiY;y+=stride)for(let x=loX;x<=hiX;x+=stride){if(inside(p,x/a.w,y/a.h))sample(x,y)}
  for(let q of p)sample(Math.round(q[0]*a.w),Math.round(q[1]*a.h));
  candidates.sort((a,b)=>b.texture-a.texture);let chosen=[];for(let c of candidates){if(chosen.every(x=>Math.hypot(x.x-c.x,x.y-c.y)>=6))chosen.push(c);if(chosen.length>=32)break}return chosen
}
function matchPatch(a,b,c,s){
  const r=4,n=c.patch.length, scores=[];let best=-2,bx=0,by=0;
  for(let dy=-s;dy<=s;dy++)for(let dx=-s;dx<=s;dx++){let sum=0,sq=0,dot=0,i=0;for(let yy=-r;yy<=r;yy+=2)for(let xx=-r;xx<=r;xx+=2){let value=b.gray[(c.y+dy+yy)*b.w+c.x+dx+xx];sum+=value;sq+=value*value;dot+=value*c.patch[i++]}let variance=sq-sum*sum/n;let score=variance/n>40?dot/(Math.sqrt(variance)*c.norm):-2;scores.push([score,dx,dy]);if(score>best){best=score;bx=dx;by=dy}}
  let alt=-2;for(let [sc,dx,dy] of scores)if(Math.hypot(dx-bx,dy-by)>2.5)alt=Math.max(alt,sc);
  return {dx:bx,dy:by,score:best,distinct:best-alt}
}
function trackMotion(a,b,p,radius,threshold){
  let samples=samplePatches(a,p,radius);
  if(samples.length<4)return {ok:false,reason:'Not enough texture inside the mask. Add a manual keyframe or track a more textured area.'};
  let votes=samples.map(c=>matchPatch(a,b,c,radius)).filter(v=>v.score>=threshold&&v.distinct>.045);
  if(votes.length<4||votes.length/samples.length<.35)return {ok:false,reason:'Motion uncertain: too few distinct matching patches.'};
  let clusters=votes.map(v=>({v,near:votes.filter(q=>Math.hypot(q.dx-v.dx,q.dy-v.dy)<=2)})).sort((a,b)=>b.near.length-a.near.length);
  let pool=clusters[0].near,coverage=pool.length/samples.length;
  if(pool.length<4||pool.length/votes.length<.72||coverage<.32)return {ok:false,reason:'Motion uncertain: patches disagree. Correct the shape manually.'};
  let med=arr=>{arr.sort((a,b)=>a-b);return arr[Math.floor(arr.length/2)]},dx=med(pool.map(x=>x.dx)),dy=med(pool.map(x=>x.dy));
  if(Math.abs(dx)>=radius-1||Math.abs(dy)>=radius-1)return {ok:false,reason:'Motion reached search limit. Increase Motion search or step manually.'};
  let q=p.map(v=>[v[0]+dx/a.w,v[1]+dy/a.h]);
  if(q.some(v=>v.some(x=>x<0||x>1)))return {ok:false,reason:'Mask reached clip edge. Refine the keyframe manually.'};
  let quality=Math.round(pool.reduce((acc,v)=>acc+v.score,0)/pool.length*100);
  return {ok:true,quality,support:pool.length,points:q}
}
function trackMessage(message,type=''){let el=$('track-status');el.textContent=message;el.dataset.kind=type}
async function runTrack(direction){
  let m=active();if(!m?.closed||kind!=='video'||trackRunning||exporting)return flash('Close a mask on video first');
  if(!m.enabled)return flash('Enable this mask before tracking.');
  let t=now(),end=Math.max(0,duration-step()),delta=direction*step(),range=$('track-range').value,requested=range==='all'?400:Number(range),limit=Math.min(requested,400);
  if((direction>0&&t>=end-.0005)||(direction<0&&t<=.0005))return flash('Reached clip boundary');
  let available=Math.floor((direction>0?end-t:t)/step()+.03);limit=Math.min(limit,Math.max(0,available));
  if(limit<1)return flash('No full frame remains in this direction');
  if(m.keys.length>=400)return flash('Keyframe limit reached');
  let p=copy(shown(m)),done=0,stopped='',confidence=Number($('track-confidence').value),radius=Number($('track-radius').value);trackRunning=true;trackCancel=false;source.pause();overrideTime=null;refresh();
  let progress=$('track-progress');progress.hidden=false;progress.max=limit;progress.value=0;
  trackMessage('Tracking locally…');
  try{
    if(!recordKey(m,t,p))throw Error('Maximum 400 keyframes per mask');
    let a=pixelFrame();
    while(done<limit&&!trackCancel){
      let next=Math.round((t+delta)*1e6)/1e6;if(next<-0.0005||next>end+.0005)break;
      next=clamp(next,0,end);
      if(m.keys.length>=400&&!m.keys.some(k=>Math.abs(k.time-next)<.001)){stopped='Keyframe limit reached (400).';break}
      let manual=m.keys.find(k=>Math.abs(k.time-next)<.001);
      if(manual){await seekAwait(next);p=copy(manual.points);t=next;a=pixelFrame();done++;progress.value=done;render();continue}
      await seekAwait(next);
      if(trackCancel){await seekAwait(t);break}
      let b=pixelFrame(),result=trackMotion(a,b,p,radius,confidence);
      if(!result.ok){stopped=result.reason;await seekAwait(t);break}
      p=result.points;recordKey(m,next,p);m.points=copy(p);t=next;a=b;done++;progress.value=done;
      trackMessage('Tracked '+done+' / '+limit+' · patch similarity '+result.quality+'% · '+result.support+' supporting patches');
      render();
      await new Promise(resolve=>setTimeout(resolve,0));
    }
  }catch(e){stopped=e.message;try{await seekAwait(t)}catch{}}
  finally{
    trackRunning=false;overrideTime=null;progress.hidden=true;refresh();render();
    let msg='Tracked '+done+' frame'+(done===1?'':'s')+'. ';
    if(stopped)trackMessage(msg+'Stopped: '+stopped,'warn');else if(trackCancel)trackMessage(msg+'Cancelled. Saved successful keys.','warn');else trackMessage(msg+'Review your mask. Successful movement keys saved.','ok');
  }
}
$('track').onclick=()=>runTrack(1);$('track-back').onclick=()=>runTrack(-1);$('track-stop').onclick=()=>{trackCancel=true;trackMessage('Stopping after the current frame…')};
function download(blob,name){let link=document.createElement('a');link.href=URL.createObjectURL(blob);link.download=name;link.click();setTimeout(()=>URL.revokeObjectURL(link.href),1200);if(window.CiniVault?.save){Promise.resolve(CiniVault.save(new File([blob],name,{type:blob.type}))).catch(()=>{})}}
function exportPng(format){if(!source||exporting)return;let c=document.createElement('canvas');c.width=W;c.height=H;try{output(c.getContext('2d'),W,H,now(),format);c.toBlob(b=>{if(b){download(b,format==='matte'?'CINI-FX-matte.png':'CINI-FX-roto.png');flash('PNG exported')}else flash('PNG export failed')},'image/png')}catch(e){flash(e.message)}}
$('png').onclick=()=>exportPng('alpha');$('matte-png').onclick=()=>exportPng('matte');
$('save').onclick=()=>{if(!source&&!pendingSource)return flash('Import a source first');let data={format:'CINIFX-ROTO',version:1,source:source?sourceName:pendingSource,width:W,height:H,fps:Number($('fps').value),inverted,masks:masks.map(m=>({...m,points:copy(shown(m))}))};download(new Blob([JSON.stringify(data,null,2)],{type:'application/json'}),'CINI-FX-roto-project.json');flash('Project saved. Keep the source media separately.')};
$('open').onclick=()=>$('project-file').click();function nums(p){if(!Array.isArray(p)||p.length>250||p.some(q=>!Array.isArray(q)||q.length!==2||q.some(v=>!Number.isFinite(v))))throw Error('Invalid vertices');return p.map(q=>q.map(v=>clamp(v,0,1)))}
$('project-file').onchange=async()=>{let f=$('project-file').files[0];try{if(!f)return;if((source||pendingSource)&&masks.some(m=>m.points.length)&&!confirm('Replace current masks? Save the current project first.'))return;if(f.size>12e6)throw Error('Project exceeds 12 MB');let d=JSON.parse(await f.text());if(d.format!=='CINIFX-ROTO'||d.version!==1||!Array.isArray(d.masks)||d.masks.length>20||typeof d.source!=='string')throw Error('Invalid Roto project');let clean=d.masks.map(x=>{let p=nums(x.points),m=mk();m.name=String(x.name||'Mask').slice(0,40);m.points=p;m.closed=!!x.closed&&p.length>=3;m.operation=x.operation==='subtract'?'subtract':'add';m.feather=clamp(Number(x.feather)||0,0,100);m.expand=clamp(Number(x.expand)||0,-60,60);m.opacity=Number.isFinite(x.opacity)?clamp(x.opacity,0,100):100;m.enabled=x.enabled!==false;m.interpolation=x.interpolation==='hold'?'hold':'linear';if(Array.isArray(x.keys)){m.keys=x.keys.slice(0,400).filter(k=>Number.isFinite(k.time)&&k.time>=0).map(k=>({time:k.time,points:nums(k.points)})).filter(k=>k.points.length===p.length).sort((a,b)=>a.time-b.time)}return m});pendingSource=d.source.slice(0,255);if(source&&sourceName===pendingSource){pendingSource=''}else resetMedia(true);masks=clean;selected=clean[0]?.id||'';inverted=!!d.inverted;$('invert').checked=inverted;if([24,25,30,60].includes(d.fps))$('fps').value=d.fps;mode=active()?.closed?'edit':'draw';overrideTime=null;refresh();render();flash(pendingSource?'Project opened. Import original media to continue.':'Project opened')}catch(e){flash(e.message)}finally{$('project-file').value=''}};
$('video-export').onclick=async()=>{if(kind!=='video'||exporting||trackRunning)return;if(personCutout)return flash('Clear the single-frame person cutout first. Full-video export uses manual keyframed masks.');if(!window.MediaRecorder||!HTMLCanvasElement.prototype.captureStream)return flash('Video export is not supported in this browser. Export PNG frames instead.');let mime=['video/webm;codecs=vp8','video/webm;codecs=vp9','video/webm'].find(t=>MediaRecorder.isTypeSupported(t));if(!mime)return flash('WebM encoder unavailable. Use PNG frames instead.');let old=now(),format=$('video-type').value;exporting=true;source.pause();overrideTime=null;refresh();$('export-progress').hidden=false;$('export-progress').max=1;$('export-progress').value=0;let c=document.createElement('canvas'),f=Math.min(1,1920/Math.max(W,H));c.width=Math.round(W*f);c.height=Math.round(H*f);let ctx=c.getContext('2d'),chunks=[],stream,rec;
try{await seekAwait(0);output(ctx,c.width,c.height,0,format);stream=c.captureStream(Number($('fps').value));rec=new MediaRecorder(stream,{mimeType:mime,videoBitsPerSecond:6e6});let final=new Promise((resolve,reject)=>{rec.ondataavailable=e=>{if(e.data.size)chunks.push(e.data)};rec.onerror=()=>reject(Error('Video encoding failed'));rec.onstop=()=>resolve(new Blob(chunks,{type:'video/webm'}))});rec.start(250);await source.play();await new Promise((resolve,reject)=>{function frame(){if(source.ended||now()>=duration-.02){resolve();return}if(source.paused){reject(Error('Playback paused while exporting'));return}output(ctx,c.width,c.height,now(),format);$('export-progress').value=now()/duration;requestAnimationFrame(frame)}frame()});if(rec.state!=='inactive')rec.stop();let blob=await Promise.race([final,new Promise((_,reject)=>setTimeout(()=>reject(Error('Encoder timed out; try PNG sequence export.')),15000))]);if(!blob.size)throw Error('Encoder produced no video. Try PNG sequence export.');download(blob,'CINI-FX-roto-'+format+'.webm');flash('Silent WebM exported · '+c.width+'×'+c.height)}catch(e){if(rec&&rec.state!=='inactive')rec.stop();flash(e.message)}finally{source.pause();if(stream)stream.getTracks().forEach(t=>t.stop());exporting=false;$('export-progress').hidden=true;seek(old);refresh()}}
const crcTable=Uint32Array.from({length:256},(_,i)=>{for(let j=0;j<8;j++)i=(i&1)?(i>>>1)^0xedb88320:i>>>1;return i>>>0});
function crc32(bytes){let n=0xffffffff;for(let x of bytes)n=(n>>>8)^crcTable[(n^x)&255];return (n^0xffffffff)>>>0}
function zipHead(size){let a=new Uint8Array(size),v=new DataView(a.buffer);return {a,u16:(p,n)=>v.setUint16(p,n,true),u32:(p,n)=>v.setUint32(p,n,true)}}
function storedZip(entries){
  const enc=new TextEncoder();let chunks=[],central=[],offset=0,centralSize=0;
  for(let {name,blob,crc} of entries){let n=enc.encode(name),h=zipHead(30),c=zipHead(46),z=blob.size;
    h.u32(0,0x04034b50);h.u16(4,20);h.u16(6,0x800);h.u16(12,0x21);h.u32(14,crc);h.u32(18,z);h.u32(22,z);h.u16(26,n.length);
    c.u32(0,0x02014b50);c.u16(4,20);c.u16(6,20);c.u16(8,0x800);c.u16(14,0x21);c.u32(16,crc);c.u32(20,z);c.u32(24,z);c.u16(28,n.length);c.u32(42,offset);
    chunks.push(h.a,n,blob);central.push(c.a,n);offset+=h.a.byteLength+n.byteLength+z;centralSize+=c.a.byteLength+n.byteLength;
  }
  let e=zipHead(22);e.u32(0,0x06054b50);e.u16(8,entries.length);e.u16(10,entries.length);e.u32(12,centralSize);e.u32(16,offset);
  return new Blob([...chunks,...central,e.a],{type:'application/zip'})
}
async function exportSequence(){
  if(kind!=='video'||exporting||trackRunning)return;
  if(!masks.some(m=>m.closed&&m.enabled))return flash('Draw and close a mask first.');
  const fps=Number($('fps').value),start=Number($('sequence-start').value||'0'),end=$('sequence-end').value===''?duration:Number($('sequence-end').value);
  if(!Number.isFinite(start)||!Number.isFinite(end)||start<0||end>duration+.001||end<=start)return flash('Enter a valid start and end within the clip.');
  let first=Math.ceil(start*fps-.001),last=Math.ceil(end*fps-.001)-1,total=last-first+1;
  if(total<1||total>300)return flash('Export 1–300 frames per ZIP; set a shorter range.');
  let old=now(),format=$('sequence-type').value,sourceAtStart=source,entries=[],size=0;
  let c=document.createElement('canvas'),f=Math.min(1,1920/Math.max(W,H));c.width=Math.max(1,Math.round(W*f));c.height=Math.max(1,Math.round(H*f));let ctx=c.getContext('2d'),progress=$('export-progress');
  exporting=true;sequenceRunning=true;sequenceCancel=false;source.pause();overrideTime=null;refresh();progress.hidden=false;progress.max=total;progress.value=0;
  try{
    for(let index=first;index<=last;index++){
      if(sequenceCancel||source!==sourceAtStart)throw Error('Sequence cancelled; no partial ZIP saved.');
      // Seek inside the source frame to avoid millisecond container timestamp rounding.
      let t=index/fps,sample=Math.min(duration-.0001,t+Math.min(.004,.2/fps));await seekAwait(sample);
      output(ctx,c.width,c.height,t,format);
      let png=await new Promise((resolve,reject)=>c.toBlob(b=>b?resolve(b):reject(Error('PNG encode failed')),'image/png'));
      size+=png.size;if(size>256*1024*1024)throw Error('Sequence exceeded the 256 MiB limit. Choose a shorter range.');
      let bytes=new Uint8Array(await png.arrayBuffer());entries.push({name:'frame_'+String(index+1).padStart(6,'0')+'.png',blob:png,crc:crc32(bytes)});
      progress.value=index-first+1;await new Promise(resolve=>setTimeout(resolve,0));
    }
    if(sequenceCancel)throw Error('Sequence cancelled; no partial ZIP saved.');let info=new TextEncoder().encode(JSON.stringify({format:'CINI-FX PNG sequence',fps,width:c.width,height:c.height,firstFrame:first+1,lastFrame:last+1,output:format},null,2));entries.push({name:'sequence.json',blob:new Blob([info]),crc:crc32(info)});
    download(storedZip(entries),'CINI-FX-roto-'+format+'-sequence.zip');flash('PNG sequence exported · '+total+' frames');
  }catch(e){flash(e.message)}finally{source.pause();exporting=false;sequenceRunning=false;progress.hidden=true;progress.max=1;seek(old);refresh()}
}
$('sequence-export').onclick=exportSequence;$('export-stop').onclick=()=>{sequenceCancel=true;flash('Cancelling PNG sequence…')};
$('auto-person').onclick=createPersonCutout;$('clear-person').onclick=()=>{clearPerson();personMessage('Person cutout cleared. Manual masks remain.');refresh()};
new ResizeObserver(fit).observe($('viewer'));newMask();refresh();
