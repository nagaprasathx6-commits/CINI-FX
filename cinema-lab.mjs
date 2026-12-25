/* CINI FX Cinema Lab — first-party UI, local effects and Diffusers.js browser integration. */
const $ = id => document.getElementById(id);
const modelSpecs = {
  image:{id:'prism-ml/bonsai-image-ternary-4B-mlx-2bit',name:'Bonsai Image',size:'3.9 GB',task:'text-to-image',presets:[['512x512','512 × 512 · draft'],['1024x1024','1024 × 1024 · square'],['768x432','768 × 432 · wide'],['432x768','432 × 768 · vertical']]},
  video:{id:'Wan-AI/Wan2.1-T2V-1.3B-Diffusers',name:'Wan 2.1',size:'6.7 GB',task:'text-to-video',presets:[['416x256','416 × 256 · draft'],['832x480','832 × 480 · landscape (heavy)'],['480x832','480 × 832 · portrait (heavy)']]}
};
const m = {runtime:null,checked:null,pipe:null,loaded:null,loadingController:null,operationController:null,task:null,resultUrl:null};
const safeText = err => String(err?.message || err || 'Unknown error').slice(0,700);
const setStatus = (node, text, error=false) => {node.textContent=text;node.classList.toggle('error',error);};
function badge(text, type=''){$('gpu-badge').textContent=text;$('gpu-badge').className='badge '+type;}
function refresh(){
 const active=m.task!==null, selected=$('model').value;
 $('model').disabled=active;
 $('check').disabled=active;
 $('consent').disabled=active||m.checked!==selected||m.loaded===selected;
 $('load').disabled=active||m.checked!==selected||!$('consent').checked||m.loaded===selected;
 $('release').disabled=active||!m.pipe;
 $('generate-btn').disabled=active||!m.pipe||m.loaded!==selected||!$('prompt').value.trim();
 $('cancel').disabled=!active||!m.operationController||m.operationController.signal.aborted;
}
function progress(value,stage,msg,err=false){
 const bar=$('progress');if(value===null)bar.removeAttribute('value');else bar.value=Math.max(0,Math.min(100,value));
 $('stage').textContent=stage;setStatus($('progress-text'),msg,err);
}
function clearResult(){
 if(m.resultUrl)URL.revokeObjectURL(m.resultUrl);m.resultUrl=null;
 $('ai-image').hidden=true;$('ai-image').removeAttribute('src');$('ai-video').pause();$('ai-video').hidden=true;$('ai-video').removeAttribute('src');$('ai-video').load();$('empty').hidden=false;
 $('ai-download').removeAttribute('href');$('ai-download').removeAttribute('download');$('ai-download').classList.add('disabled');$('ai-download').setAttribute('aria-disabled','true');$('clear-result').disabled=true;$('output-meta').textContent='WAITING FOR RENDER';
}
function setModel(){
 let type=$('model').value,spec=modelSpecs[type];
 $('model-info').textContent='Approx. '+spec.size+' download · Apache-2.0 · '+spec.task;
 $('hardware-info').textContent=type==='video'?'Modern desktop Chromium, WebGPU and WebCodecs H.264 encoding. Video has a much larger compute/memory budget; begin with 416 × 256 and 17 frames.':'Modern desktop Chrome or Edge and a capable WebGPU GPU are recommended. Download size is not a measurement of GPU memory usage.';
 $('resolution').replaceChildren(...spec.presets.map(([value,label])=>Object.assign(document.createElement('option'),{value,textContent:label})));
 document.querySelector('.video-only').hidden=type!=='video';m.checked=m.loaded===type?type:null;$('consent').checked=false;
 if(m.loaded===type){badge(spec.name+' loaded','good');setStatus($('device-status'),'Model ready. Enter your prompt and generate.');}
 else {badge('Device not checked');setStatus($('device-status'),'Check compatibility before downloading model weights.');}
 refresh();
}
async function dropPipe(){
 const pipe=m.pipe, controller=m.loadingController;
 m.pipe=null;m.loaded=null;m.loadingController=null;
 if(controller&&!controller.signal.aborted)controller.abort();
 if(pipe)await pipe.dispose();
}
async function getRuntime(){
 if(m.runtime)return m.runtime;
 // Bundled, exact verified npm distribution. No model data is loaded simply by importing.
 const mod=await import('./cinema-diffusers-0.0.1-preview.2.mjs');
 for(const name of ['DiffusionPipeline','Generator','export_to_video'])if(!mod[name])throw new Error('The packaged Diffusers runtime is incomplete.');
 m.runtime=mod;
 return mod;
}
async function checkDevice(){
 const selected=$('model').value,spec=modelSpecs[selected];m.checked=null;$('consent').checked=false;m.task='check';refresh();badge('Checking…');setStatus($('device-status'),'Checking secure context and GPU adapter…');
 try{
  if(!window.isSecureContext)throw new Error('WebGPU requires HTTPS or localhost.');
  if(!navigator.gpu)throw new Error('WebGPU is not exposed by this browser. Try a current desktop Chrome or Edge with a supported GPU.');
  const adapter=await navigator.gpu.requestAdapter({powerPreference:'high-performance'});
  if(!adapter)throw new Error('No WebGPU adapter was found. This device cannot run this model through the browser.');
  if(adapter.info?.isFallbackAdapter===true)throw new Error('Only a fallback GPU adapter is available. Hardware GPU acceleration is needed for the multi-GB models.');
  if(selected==='video'){
    if(typeof VideoEncoder==='undefined'||typeof VideoFrame==='undefined')throw new Error('This browser lacks WebCodecs video encoding, which is required to export an MP4.');
    // Check the codec used by export_to_video. Resolution-specific failures can still occur.
    const [width,height]=$('resolution').value.split('x').map(Number);
    let codecOk=false;for(const codec of ['avc1.640028','avc1.4d0028','avc1.42e028','avc1.640033']){try{const support=await VideoEncoder.isConfigSupported({codec,width,height,bitrate:Math.round(width*height*16/4),framerate:16,avc:{format:'avc'}});if(support.supported){codecOk=true;break}}catch{}}
    if(!codecOk)throw new Error('H.264 WebCodecs encoding is not supported on this device. Try another supported browser or use the image workspace.');
  }
  setStatus($('device-status'),'WebGPU found. Checking the selected model lightweight compatibility information…');
  const runtime=await getRuntime();
  const support=await runtime.DiffusionPipeline.checkAvailability(spec.id);
  if(!support?.ok)throw new Error(support?.reason||'Model compatibility check failed.');
  m.checked=selected;badge('Compatibility check passed','good');
  let estimate='';
  try{const s=await navigator.storage?.estimate?.();if(Number.isFinite(s?.quota)&&Number.isFinite(s?.usage))estimate=' Browser-reported available quota: '+Math.max(0,(s.quota-s.usage)/1e9).toFixed(1)+' GB (estimate).';}catch{}
  setStatus($('device-status'),'Compatibility check passed; actual GPU memory and output size can still fail during generation. Approve approx. '+spec.size+' of model weights to continue.'+estimate);
 }catch(err){badge('Not available','bad');setStatus($('device-status'),safeText(err)+' Image editing and Sound FX remain available without a model.',true);}
 finally{m.task=null;refresh();}
}
async function loadModel(){
 const selected=$('model').value,spec=modelSpecs[selected];
 if(m.checked!==selected||!$('consent').checked||m.task)return;
 m.task='load';const controller=new AbortController();m.operationController=controller;refresh();progress(null,'LOADING','Preparing model '+spec.name+'…');
 try{
   await dropPipe();controller.signal.throwIfAborted();
   const runtime=await getRuntime();
   m.loadingController=controller;
   const pipe=await runtime.DiffusionPipeline.from_pretrained(spec.id,{
    device_map:'cpu',signal:controller.signal,
    progress_callback:e=>{
      if(controller.signal.aborted)return;
      const name=String(e?.component||'model').slice(0,90), total=Number(e?.total), loaded=Number(e?.loaded);
      if(total>0&&Number.isFinite(loaded)){const percentage=(100*loaded)/total;progress(percentage,'LOADING',name+' · '+Math.round(percentage)+'%'+(e?.fromCache?' (cached)':'')+' — per component');}
      else progress(null,'LOADING',name+' · '+String(e?.phase||'preparing'));
    }
   });
   m.pipe=pipe;controller.signal.throwIfAborted();pipe.enable_model_cpu_offload();m.loaded=selected;badge(spec.name+' ready','good');
   progress(100,'READY','Model loaded. Low-memory offloading enabled. Enter a prompt to render.');setStatus($('device-status'),'Model loaded and ready on this device.');
 }catch(err){
  const cancelled=controller.signal.aborted;
  try{await dropPipe()}catch{}
  progress(0,cancelled?'CANCELLED':'ERROR',cancelled?'Model loading cancelled. Any already cached ranges may remain.':safeText(err),!cancelled);
  badge(cancelled?'Download cancelled':'Model load failed','bad');
  setStatus($('device-status'),cancelled?'Download cancelled. You may retry.':'The model could not load; check free storage, network connection and device memory. '+safeText(err),!cancelled);
 }finally{m.operationController=null;m.task=null;refresh();}
}
function getSeed(id){const n=Number($(id).value);if(!Number.isInteger(n)||n<0||n>2147483647)throw new Error('Seed must be an integer from 0 to 2147483647.');return n}
async function runModel(){
 const type=$('model').value,spec=modelSpecs[type],pipe=m.pipe;
 if(!pipe||m.loaded!==type||m.task)return;
 const userPrompt=$('prompt').value.trim();if(!userPrompt)return;
 m.task='generate';const controller=new AbortController();m.operationController=controller;refresh();progress(null,'PREPARING','Preparing inference…');
 try{
  const runtime=await getRuntime();const [width,height]=$('resolution').value.split('x').map(Number);
  if(!spec.presets.some(([id])=>id===width+'x'+height))throw new Error('Unsupported frame size.');
  const prompt=[userPrompt,$('look').value].filter(Boolean).join(', ');
  const seed=getSeed('seed');const options={prompt,width,height,generator:new runtime.Generator().manual_seed(seed),signal:controller.signal,
   progress_callback:(stage,step,total)=>{if(controller.signal.aborted)return;const isStep=stage==='denoise'&&Number.isFinite(step)&&Number.isFinite(total)&&total>0;progress(isStep?(100*step/total):null,String(stage).toUpperCase(),isStep?'Denoising '+step+' / '+total:String(stage)+' stage…');}};
  if(type==='image')options.num_inference_steps=4;
  else{
    options.num_frames=Number($('frames').value);options.num_inference_steps=Number($('steps').value);options.guidance_scale=5;
    const negative=$('negative').value.trim();if(negative)options.negative_prompt=negative;
    if(![17,33,81].includes(options.num_frames)||![30,50].includes(options.num_inference_steps))throw Error('Invalid video settings.');
  }
  const output=await pipe(options);controller.signal.throwIfAborted();
  let blob,extension,displayMeta;
  if(type==='image'){
   if(!Array.isArray(output?.images)||!output.images[0]?.toBlob)throw Error('The model returned no image.');
   blob=await output.images[0].toBlob();extension='png';displayMeta=output.images[0].width+' × '+output.images[0].height+' · PNG';
  }else{
   const frames=output?.frames?.[0];
   if(!Array.isArray(frames)||frames.length===0)throw Error('The model returned no video frames.');
   progress(null,'ENCODING','Encoding '+frames.length+' generated frames locally into silent MP4…');
   blob=await runtime.export_to_video(frames,undefined,16);
   extension='mp4';displayMeta=frames.length+' FRAMES · '+(frames.length/16).toFixed(2)+'s · MP4';
  }
  controller.signal.throwIfAborted();
  if(!(blob instanceof Blob)||!blob.size)throw Error('The model returned an empty media file.');
  clearResult();m.resultUrl=URL.createObjectURL(blob);$('empty').hidden=true;
  const viewer=type==='image'?$('ai-image'):$('ai-video');viewer.src=m.resultUrl;viewer.hidden=false;
  $('output-meta').textContent=displayMeta;$('ai-download').href=m.resultUrl;$('ai-download').download='CINI-FX-'+spec.name.replace(/[^a-z0-9]+/gi,'-')+'-'+seed+'.'+extension;$('ai-download').classList.remove('disabled');$('ai-download').setAttribute('aria-disabled','false');$('clear-result').disabled=false;
  progress(100,'COMPLETE','Actual model output is ready. Download it before leaving the page.');
 }catch(err){
  const cancelled=controller.signal.aborted;progress(0,cancelled?'CANCELLED':'ERROR',cancelled?'Generation cancelled. A running GPU stage or video encoder must finish before it can stop.':safeText(err),!cancelled);
  // Re-load after failures rather than risk a half-offloaded or device-lost pipeline.
  try{await dropPipe()}catch{}badge(cancelled?'Generation cancelled':'Generation failed','bad');setStatus($('device-status'),'GPU pipeline released. Re-load the model to try again. Lower settings may help.',!cancelled);
 }finally{m.task=null;m.operationController=null;refresh();}
}
$('model').addEventListener('change',async()=>{if(m.pipe&&m.loaded!==$('model').value){m.task='release';refresh();try{await dropPipe()}catch{}finally{m.task=null}}setModel()});
$('prompt').addEventListener('input',refresh);$('consent').addEventListener('change',refresh);$('check').addEventListener('click',checkDevice);$('load').addEventListener('click',loadModel);$('generate-btn').addEventListener('click',runModel);
$('cancel').addEventListener('click',()=>{if(m.operationController){m.operationController.abort();progress(null,'CANCELLING','Stopping when the active operation reaches a cancellation point…');refresh();}});
$('release').addEventListener('click',async()=>{if(!m.pipe||m.task)return;m.task='release';refresh();try{await dropPipe();badge('GPU released','good');progress(0,'IDLE','GPU memory released. Model cache may still be available.');setStatus($('device-status'),'GPU released. You can approve loading again.');}catch(e){progress(0,'ERROR',safeText(e),true)}finally{$('consent').checked=false;m.task=null;refresh()}});
$('random').addEventListener('click',()=>{$('seed').value=crypto.getRandomValues(new Uint32Array(1))[0]&2147483647;});
$('clear-result').addEventListener('click',clearResult);
window.addEventListener('pagehide',()=>{m.operationController?.abort();if(!m.task)void dropPipe().catch(()=>{});if(m.resultUrl)URL.revokeObjectURL(m.resultUrl)});

for(const tab of document.querySelectorAll('.tab'))tab.addEventListener('click',()=>{
 for(const t of document.querySelectorAll('.tab')){const active=t===tab;t.classList.toggle('active',active);t.setAttribute('aria-selected',active?'true':'false');$(t.dataset.tab).hidden=!active;}
 if(tab.dataset.tab==='sound')renderWaveform();
});
setModel();

// Local canvas image editor. No AI, no network.
const adjustmentSpecs=[['brightness','Exposure',50,150,100,'%'],['contrast','Contrast',50,150,100,'%'],['saturation','Saturation',0,200,100,'%'],['warmth','Warmth',-40,40,0,''],['vignette','Vignette',0,70,0,'%']];
let editBitmap=null,editTick=0,editVersion=0;
const adjustContainer=$('adjustments');
for(const [id,label,min,max,value,suffix] of adjustmentSpecs){const l=document.createElement('label');l.htmlFor='adjust-'+id;l.textContent=label+' ';const out=document.createElement('output');out.id='output-'+id;out.textContent=value+suffix;l.append(out);const range=document.createElement('input');Object.assign(range,{id:'adjust-'+id,type:'range',min,max,value,disabled:true});range.addEventListener('input',()=>{out.textContent=range.value+suffix;scheduleEdit()});adjustContainer.append(l,range)}
function editControls(enabled){for(const name of ['crop','reset-edit','before','export-image','clear-image'])$(name).disabled=!enabled;for(const [id] of adjustmentSpecs)$('adjust-'+id).disabled=!enabled}
function resetEdit(){for(const [id,, , ,value,suffix] of adjustmentSpecs){$('adjust-'+id).value=value;$('output-'+id).textContent=value+suffix}$('crop').value='original';$('before').checked=false;scheduleEdit()}
function clearImage(){editVersion++;if(editBitmap?.close)editBitmap.close();editBitmap=null;$('photo').value='';$('edit-canvas').hidden=true;$('edit-empty').hidden=false;$('edit-size').textContent='NO IMAGE';$('edit-info').textContent='No image loaded.';editControls(false);const c=$('edit-canvas');c.width=1;c.height=1}
function scheduleEdit(){if(editTick)cancelAnimationFrame(editTick);editTick=requestAnimationFrame(()=>{editTick=0;renderEdit()})}
function renderEdit(forceOriginal=null){
 if(!editBitmap)return;
 const canvas=$('edit-canvas'),image=editBitmap,original=forceOriginal===null?$('before').checked:forceOriginal;
 const ratio=$('crop').value==='original'?image.width/image.height:Number($('crop').value);
 let sw=image.width,sh=image.height;if(sw/sh>ratio)sw=Math.round(sh*ratio);else sh=Math.round(sw/ratio);
 const sx=(image.width-sw)/2,sy=(image.height-sh)/2,scale=Math.min(1,2560/Math.max(sw,sh));
 canvas.width=Math.max(1,Math.round(sw*scale));canvas.height=Math.max(1,Math.round(sh*scale));
 const ctx=canvas.getContext('2d',{willReadFrequently:true});ctx.imageSmoothingQuality='high';
 if(!original)ctx.filter='brightness('+$('adjust-brightness').value+'%) contrast('+$('adjust-contrast').value+'%) saturate('+$('adjust-saturation').value+'%)';
 ctx.drawImage(image,sx,sy,sw,sh,0,0,canvas.width,canvas.height);ctx.filter='none';
 if(!original){
  const warmth=Number($('adjust-warmth').value),vignette=Number($('adjust-vignette').value)/100;
  if(warmth!==0||vignette>0){
   const data=ctx.getImageData(0,0,canvas.width,canvas.height),d=data.data,w=data.width,h=data.height;
   for(let y=0;y<h;y++)for(let x=0;x<w;x++){const i=(y*w+x)*4;if(!d[i+3])continue;let k=1;if(vignette){const radius=Math.min(1,((x-w/2)/(w/2))**2+((y-h/2)/(h/2))**2);k-=vignette*radius*.87}d[i]=(d[i]+warmth*.8)*k;d[i+1]=(d[i+1]+warmth*.13)*k;d[i+2]=(d[i+2]-warmth*.75)*k;}
   ctx.putImageData(data,0,0);
  }
 }
 $('edit-size').textContent=canvas.width+' × '+canvas.height+(original?' · ORIGINAL CROP':' · GRADED');
}
$('photo').addEventListener('change',async()=>{
 const file=$('photo').files?.[0];if(!file)return;
 const version=++editVersion;
 try{
  if(!['image/png','image/jpeg','image/webp','image/avif'].includes(file.type))throw Error('Choose a supported PNG, JPEG, WebP or AVIF image.');
  if(file.size>20*1024*1024)throw Error('This file exceeds the 20 MB local editor limit.');
  const bitmap=await createImageBitmap(file);
  if(version!==editVersion){bitmap.close();return}
  if(bitmap.width*bitmap.height>50e6){bitmap.close();throw Error('Image exceeds the 50 megapixel decode limit. Resize it first.')}
  editBitmap?.close?.();editBitmap=bitmap;editControls(true);$('edit-empty').hidden=true;$('edit-canvas').hidden=false;
  setStatus($('edit-info'),file.name+' · '+bitmap.width+' × '+bitmap.height);resetEdit();
 }catch(e){setStatus($('edit-info'),safeText(e),true)}
});
$('crop').addEventListener('change',scheduleEdit);$('before').addEventListener('change',scheduleEdit);$('reset-edit').addEventListener('click',resetEdit);$('clear-image').addEventListener('click',clearImage);
function downloadBlob(blob,name){const url=URL.createObjectURL(blob),a=document.createElement('a');a.href=url;a.download=name;document.body.append(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(url),60_000)}
$('export-image').addEventListener('click',()=>{
 if(!editBitmap)return;const c=$('edit-canvas');
 // Always export the adjusted version, even while the comparison switch shows original.
 renderEdit(false);c.toBlob(b=>{if(b)downloadBlob(b,'CINI-FX-Edited.png');else setStatus($('edit-info'),'PNG export failed.',true);if($('before').checked)renderEdit();},'image/png')
});

// Non-musical procedural sound generation: seeded noise and transients only.
let soundUrl=null,soundSamples=null;
export function makeEffect(kind,duration,power,seed){
 if(!['whoosh','impact','sweep','click'].includes(kind))throw Error('Unknown sound effect.');
 const sampleRate=44100,n=Math.max(1,Math.round(sampleRate*duration)),samples=new Float32Array(n);
 let state=(seed>>>0)||0x91dc7a31,low=0,slow=0,fast=0;
 const rand=()=>{state^=state<<13;state^=state>>>17;state^=state<<5;return((state>>>0)/4294967295)*2-1};
 const peak=power/100;
 for(let i=0;i<n;i++){
  const t=i/sampleRate,u=i/(n-1||1),noise=rand();let value;
  fast+=.28*(noise-fast);slow+=.028*(noise-slow);low+=.008*(noise-low);
  if(kind==='whoosh'){const env=Math.sin(Math.PI*u)**2.25;value=(fast-low)*env*1.7+noise*.14*env;}
  else if(kind==='impact'){const env=Math.exp(-t*8)*(1-Math.exp(-t*160));value=(low*5+(noise-fast)*Math.exp(-t*38)*.55)*env;}
  else if(kind==='sweep'){const env=Math.pow(u,2.8);value=(slow*(1-u)+noise*u)*env*.7;}
  else{value=(noise-slow)*Math.exp(-t*48)*Math.min(1,t*1700);}
  // Smooth ends so even a sharply cut effect does not click on export.
  const fade=Math.min(1,i/(sampleRate*.005),(n-1-i)/(sampleRate*.025));samples[i]=Math.tanh(value*2.5)*peak*fade;
 }
 return samples;
}
export function wavBlob(samples,sampleRate=44100){
 const b=new ArrayBuffer(44+samples.length*2),v=new DataView(b);
 const str=(at,s)=>{for(let i=0;i<s.length;i++)v.setUint8(at+i,s.charCodeAt(i))};
 str(0,'RIFF');v.setUint32(4,b.byteLength-8,true);str(8,'WAVE');str(12,'fmt ');v.setUint32(16,16,true);v.setUint16(20,1,true);v.setUint16(22,1,true);v.setUint32(24,sampleRate,true);v.setUint32(28,sampleRate*2,true);v.setUint16(32,2,true);v.setUint16(34,16,true);str(36,'data');v.setUint32(40,samples.length*2,true);
 for(let i=0;i<samples.length;i++)v.setInt16(44+2*i,Math.round(Math.max(-1,Math.min(1,samples[i]))*32767),true);
 return new Blob([b],{type:'audio/wav'});
}
function clearSound(){
 $('listen').pause();$('listen').removeAttribute('src');$('listen').hidden=true;$('listen').load();if(soundUrl)URL.revokeObjectURL(soundUrl);soundUrl=null;soundSamples=null;
 $('sound-download').removeAttribute('href');$('sound-download').removeAttribute('download');$('sound-download').classList.add('disabled');$('sound-download').setAttribute('aria-disabled','true');$('clear-sound').disabled=true;$('sound-meta').textContent='NO EFFECT';$('sound-status').textContent='Choose an effect and generate.';renderWaveform();
}
function renderWaveform(){
 const c=$('waveform'),ctx=c.getContext('2d');ctx.fillStyle='#0b1220';ctx.fillRect(0,0,c.width,c.height);ctx.strokeStyle='#243651';ctx.lineWidth=1;
 for(let x=0;x<c.width;x+=90){ctx.beginPath();ctx.moveTo(x,0);ctx.lineTo(x,c.height);ctx.stroke()}for(let y=0;y<c.height;y+=50){ctx.beginPath();ctx.moveTo(0,y);ctx.lineTo(c.width,y);ctx.stroke()}
 ctx.strokeStyle='#4271a8';ctx.beginPath();ctx.moveTo(0,c.height/2);ctx.lineTo(c.width,c.height/2);ctx.stroke();
 if(!soundSamples){ctx.fillStyle='#7491be';ctx.font='16px monospace';ctx.textAlign='center';ctx.fillText('GENERATE AN EFFECT TO VIEW WAVEFORM',c.width/2,c.height/2-25);return}
 ctx.strokeStyle='#80c5ff';ctx.lineWidth=1.6;const stride=Math.ceil(soundSamples.length/c.width),mid=c.height/2;ctx.beginPath();
 for(let x=0;x<c.width;x++){let max=0,min=0;for(let i=x*stride;i<Math.min(soundSamples.length,(x+1)*stride);i++){max=Math.max(max,soundSamples[i]);min=Math.min(min,soundSamples[i])}ctx.moveTo(x,mid-max*mid*.92);ctx.lineTo(x,mid-min*mid*.92)}ctx.stroke();
}
$('length').addEventListener('input',()=>{$('length-out').textContent=Number($('length').value).toFixed(2)+' s'});
$('power').addEventListener('input',()=>{$('power-out').textContent=$('power').value+'%'});
$('make-fx').addEventListener('click',()=>{
 try{
  const kind=$('fx').value,duration=Number($('length').value),power=Number($('power').value),seed=getSeed('fx-seed');
  if(!(duration>=.15&&duration<=3&&power>=10&&power<=95))throw Error('Invalid sound settings.');
  const samples=makeEffect(kind,duration,power,seed),blob=wavBlob(samples);
  clearSound();soundSamples=samples;soundUrl=URL.createObjectURL(blob);$('listen').src=soundUrl;$('listen').hidden=false;
  $('sound-download').href=soundUrl;$('sound-download').download='CINI-FX-'+kind+'-'+seed+'.wav';$('sound-download').classList.remove('disabled');$('sound-download').setAttribute('aria-disabled','false');$('clear-sound').disabled=false;
  $('sound-meta').textContent=duration.toFixed(2)+'s · 44.1 kHz';setStatus($('sound-status'),'Original effect generated. Preview and download the WAV.');renderWaveform();
 }catch(err){setStatus($('sound-status'),safeText(err),true);}
});
$('clear-sound').addEventListener('click',clearSound);renderWaveform();
window.addEventListener('pagehide',()=>{editBitmap?.close?.();if(soundUrl)URL.revokeObjectURL(soundUrl)});
