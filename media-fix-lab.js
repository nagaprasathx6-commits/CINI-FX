(() => {
  'use strict';
  const $ = id => document.getElementById(id);
  const clamp = (n,min=0,max=255) => Math.min(max,Math.max(min,n));
  const controls = {
    exposure: 0, contrast: 0, saturation: 0, temperature: 0,
    tolerance: 42, feather: 18, despill: 50,
    threshold: -32, reduction: 24, release: 130, gain: 0
  };
  const presets = {
    custom: {exposure:0,contrast:0,saturation:0,temperature:0},
    dark: {exposure:0.65,contrast:10,saturation:8,temperature:0},
    flat: {exposure:0,contrast:22,saturation:22,temperature:0},
    warm: {exposure:0.1,contrast:6,saturation:0,temperature:-45},
    cool: {exposure:0.1,contrast:6,saturation:0,temperature:45},
    key: {exposure:0,contrast:0,saturation:0,temperature:0}
  };
  const tips = {
    custom:'Correct exposure first, then balance color and contrast. A little adjustment goes a long way.',
    dark:'This preset brightens a frame by 0.65 EV. Reduce exposure if highlights lose texture.',
    flat:'Contrast adds separation; saturation restores intensity. Watch bright skin and artificial light.',
    warm:'A cooler shift can correct orange light, but keep intentional warm lighting where appropriate.',
    cool:'A warmer shift reduces blue cast. Compare a neutral surface before and after.',
    key:'Use green-screen footage or the included key sample. Adjust the key-color picker to match your backdrop.'
  };
  const sourceCanvas = document.createElement('canvas');
  const sctx = sourceCanvas.getContext('2d', {willReadFrequently:true});
  const before = $('beforeCanvas'), after = $('afterCanvas');
  const bctx = before.getContext('2d'), actx = after.getContext('2d');
  const video = $('sourceVideo');
  let sourceImage = null, processedAvailable = false, importSerial=0, visualUrl='', videoMode=false, imageName='sample-city', renderPending=false, videoAnimation=0, lastVideoFrameTime=-1;
  let selectedPreset = 'custom';
  let visualBusy=false,audioBusy=false,hasImportedAudio=false;const life=CiniStudioLifecycle(()=>({busy:visualBusy||audioBusy,dirty:!!visualUrl||hasImportedAudio,detail:"Media Fix Lab changes are session-only; export processed media before closing."}),visible=>{if(!visible){video.pause();stopAudio()}});
  let originalAudio=null, processedAudio=null, audioRenderTimer=0, audioCtx=null, audioSource=null, audioImportSerial=0, toastTimer=0;
  const visualControls = ['exposure','contrast','saturation','temperature','tolerance','feather','despill'];
  const audioControls = ['threshold','reduction','release','gain'];
  const dbAmp = dB => Math.pow(10,dB/20);
  const ampDb = val => val<=0.000001 ? -120 : Math.max(-120,20*Math.log10(val));
  const time = seconds => Number.isFinite(seconds) ? Math.floor(seconds/60)+':'+String(Math.floor(seconds%60)).padStart(2,'0'):'0:00';
  function toast(message,error=false) {
    const t=$('toast'); t.textContent=message; t.classList.toggle('error',error); t.classList.add('show');
    clearTimeout(toastTimer); toastTimer=setTimeout(()=>t.classList.remove('show'),4000);
  }
  function titleName(name){return (name || 'media').replace(/\.[^.]+$/,'').replace(/[^\w-]+/g,'-').slice(0,64)||'media';}
  function updateOutput(id) {
    const n=Number($(id).value);
    $(id+'Out').textContent=id==='exposure'?n.toFixed(2):String(n);
  }
  function setControl(id,value){$(id).value=String(value);updateOutput(id);}
  function setComparison(v) {
    const n=clamp(Number(v),0,100);
    $('compareValue').textContent=Math.round(n)+'%';
    $('compareLine').style.left=n+'%';
    before.style.clipPath='inset(0 '+(100-n)+'% 0 0)';
    $('compareLine').style.visibility=n===0||n===100?'hidden':'visible';
  }
  function inputValues(){return Object.fromEntries(visualControls.map(id=>[id,Number($(id).value)]));}
  function hexToRgb(hex){return [parseInt(hex.substring(1,3),16),parseInt(hex.substring(3,5),16),parseInt(hex.substring(5,7),16)];}
  // Normalize chroma independently of brightness. This preserves shadows on a key-colored screen.
  function chroma(r,g,b){const n=Math.max(1,r+g+b);return [r/n*255,g/n*255,b/n*255];}
  function processVisualData(img, settings, keyEnabled, color) {
    const data=img.data, exposure=Math.pow(2,settings.exposure);
    const contrast=settings.contrast>=0?1+settings.contrast/100:1+settings.contrast/100;
    const sat=1+settings.saturation/100, warm=settings.temperature*0.48;
    const key=chroma(...color), threshold=settings.tolerance, softness=Math.max(0.01,settings.feather);
    const greenKey=color[1]>color[0]*1.15&&color[1]>color[2]*1.1;
    for(let i=0;i<data.length;i+=4){
      let r=data[i],g=data[i+1],b=data[i+2],a=data[i+3];
      if(keyEnabled && a>0){
        const c=chroma(r,g,b);
        const dist=Math.hypot(c[0]-key[0],c[1]-key[1],c[2]-key[2]);
        let edge=clamp((dist-threshold)/softness,0,1);
        edge=edge*edge*(3-2*edge);
        a=Math.round(a*edge);
        if(greenKey && edge<1 && g>Math.max(r,b)) g-= (g-Math.max(r,b))*(settings.despill/100)*(1-edge);
      }
      r=(r*exposure-127.5)*contrast+127.5+warm;
      g=(g*exposure-127.5)*contrast+127.5;
      b=(b*exposure-127.5)*contrast+127.5-warm;
      const l=0.2126*r+0.7152*g+0.0722*b;
      data[i]=clamp(l+(r-l)*sat);data[i+1]=clamp(l+(g-l)*sat);data[i+2]=clamp(l+(b-l)*sat);data[i+3]=a;
    }
    return img;
  }
  function resizeVisual(w,h,maxEdge){
    const scale=Math.min(1,maxEdge/Math.max(w,h));
    w=Math.max(1,Math.round(w*scale));h=Math.max(1,Math.round(h*scale));
    for(const c of [sourceCanvas,before,after]) {c.width=w;c.height=h;}
    const frame=$('canvasFrame');frame.style.aspectRatio=w+'/'+h;
    if(h>w){frame.style.width='min(100%, '+Math.round(540*w/h)+'px)';}else frame.style.width='100%';
    return {w,h};
  }
  function paintSource(media){
    sctx.clearRect(0,0,sourceCanvas.width,sourceCanvas.height);
    sctx.drawImage(media,0,0,sourceCanvas.width,sourceCanvas.height);
    bctx.clearRect(0,0,before.width,before.height);bctx.drawImage(sourceCanvas,0,0);
  }
  function renderVisual(){
    if(!sourceImage) return;
    if(videoMode && (video.readyState<2 || video.seeking)) return;
    try {
      if(videoMode) paintSource(video);
      const pixels=sctx.getImageData(0,0,sourceCanvas.width,sourceCanvas.height);
      processVisualData(pixels,inputValues(),$('keyEnabled').checked,hexToRgb($('keyColor').value));
      actx.putImageData(pixels,0,0);
      processedAvailable=true;
      $('exportImage').disabled=false;
    } catch (err) {console.error(err);toast('Could not process this media frame.',true);}
  }
  function queueVisual(){
    if(renderPending)return;
    renderPending=true;requestAnimationFrame(()=>{renderPending=false;renderVisual();});
  }
  function stopVisual(){
    if(videoAnimation) cancelAnimationFrame(videoAnimation);
    videoAnimation=0;video.pause();video.removeAttribute('src');video.load();
    if(visualUrl) URL.revokeObjectURL(visualUrl); visualUrl='';
    videoMode=false;sourceImage=null;processedAvailable=false;lastVideoFrameTime=-1;
    $('videoControls').hidden=true;$('exportImage').disabled=true;
  }
  function drawCity(canvas) {
    const ctx=canvas.getContext('2d'), w=canvas.width,h=canvas.height, scale=w/960;
    ctx.save();ctx.scale(scale,h/540);
    const sky=ctx.createLinearGradient(0,0,0,540);sky.addColorStop(0,'#182e47');sky.addColorStop(.54,'#59667c');sky.addColorStop(.77,'#aa876d');sky.addColorStop(1,'#3d354c');ctx.fillStyle=sky;ctx.fillRect(0,0,960,540);
    const glow=ctx.createRadialGradient(705,259,2,705,259,164);glow.addColorStop(0,'#ffe3a5a0');glow.addColorStop(.25,'#d8a36b60');glow.addColorStop(1,'#d09c6800');ctx.fillStyle=glow;ctx.fillRect(530,80,350,340);
    ctx.fillStyle='#dbba90';ctx.beginPath();ctx.arc(705,254,47,0,Math.PI*2);ctx.fill();
    let seed=109;const rand=()=>{seed=(seed*1664525+1013904223)>>>0;return seed/4294967296;};
    for(let j=0;j<3;j++){
      ctx.beginPath();ctx.moveTo(0,400+j*24);for(let x=0;x<=960;x+=28)ctx.lineTo(x,325+j*44+Math.sin(x*.012+j*1.8)*38+rand()*12);ctx.lineTo(960,540);ctx.lineTo(0,540);ctx.closePath();ctx.fillStyle=['#263951','#1d2e43','#152638'][j];ctx.fill();
    }
    for(let k=0;k<16;k++){
      let x=k*65-10,bw=35+rand()*42,bh=20+rand()*105,by=432-bh;
      ctx.fillStyle=k%3===0?'#182e43':'#1e344a';ctx.fillRect(x,by,bw,bh+40);
      ctx.fillStyle='#61788a';ctx.fillRect(x,by,2,bh+40);
      for(let wx=x+8;wx<x+bw-5;wx+=11){for(let wy=by+8;wy<430;wy+=12)if(rand()>.55){ctx.fillStyle=rand()>.2?'#d6b787':'#78a9ba';ctx.globalAlpha=.45+rand()*.45;ctx.fillRect(wx,wy,4,5);}}
      ctx.globalAlpha=1;
    }
    const water=ctx.createLinearGradient(0,450,0,540);water.addColorStop(0,'#273c50');water.addColorStop(1,'#0b1e31');ctx.fillStyle=water;ctx.fillRect(0,441,960,99);
    for(let i=0;i<160;i++){let x=rand()*960,y=444+rand()*96;ctx.fillStyle=rand()>.5?'#d4b68a66':'#76a8bd55';ctx.fillRect(x,y,1+rand()*38,1);}
    // Foreground rail for a meaningful contrast reference.
    ctx.fillStyle='#111d2e';ctx.fillRect(0,488,960,7);ctx.fillRect(0,526,960,14);for(let x=42;x<960;x+=180)ctx.fillRect(x,476,7,64);
    ctx.restore();
  }
  function drawKey(canvas){
    const ctx=canvas.getContext('2d'),w=canvas.width,h=canvas.height;
    const grad=ctx.createLinearGradient(0,0,w,h);grad.addColorStop(0,'#00cb42');grad.addColorStop(1,'#009e34');ctx.fillStyle=grad;ctx.fillRect(0,0,w,h);
    // Original geometric prop rendering with a clean soft shadow and neutral edge tones.
    const scale=w/960;ctx.save();ctx.scale(scale,h/540);
    ctx.fillStyle='#005b2266';ctx.beginPath();ctx.ellipse(482,451,250,25,0,0,Math.PI*2);ctx.fill();
    const body=ctx.createLinearGradient(300,170,740,420);body.addColorStop(0,'#454e59');body.addColorStop(.4,'#101b2b');body.addColorStop(1,'#52616c');
    ctx.fillStyle=body;ctx.beginPath();ctx.roundRect(265,183,465,234,25);ctx.fill();
    ctx.strokeStyle='#8595a9';ctx.lineWidth=3;ctx.stroke();
    ctx.fillStyle='#aeb7ca';ctx.beginPath();ctx.roundRect(297,144,129,58,12);ctx.fill();ctx.fillStyle='#38495c';ctx.fillRect(315,154,95,35);
    ctx.fillStyle='#1a2c40';ctx.beginPath();ctx.arc(514,300,124,0,Math.PI*2);ctx.fill();
    for(let rad=119;rad>=82;rad-=9){ctx.strokeStyle=rad%2?'#62778d':'#25364c';ctx.lineWidth=4;ctx.beginPath();ctx.arc(514,300,rad,0,Math.PI*2);ctx.stroke();}
    const lens=ctx.createRadialGradient(483,263,2,514,300,80);lens.addColorStop(0,'#a9c4db');lens.addColorStop(.24,'#435c7d');lens.addColorStop(.54,'#161e3a');lens.addColorStop(.85,'#0f2238');lens.addColorStop(1,'#4b657b');ctx.fillStyle=lens;ctx.beginPath();ctx.arc(514,300,76,0,Math.PI*2);ctx.fill();
    ctx.fillStyle='#c6e6ff88';ctx.beginPath();ctx.ellipse(483,278,19,10,-.7,0,Math.PI*2);ctx.fill();
    ctx.fillStyle='#d5dfed';ctx.fillRect(637,210,55,16);ctx.fillStyle='#d89b8a';ctx.beginPath();ctx.arc(676,386,7,0,Math.PI*2);ctx.fill();
    ctx.font='bold 25px sans-serif';ctx.fillStyle='#dbebfa';ctx.fillText('CINI',303,383);ctx.restore();
  }
  function loadSample(kind='city') {
    ++importSerial;stopVisual();life.update();
    const canvas=document.createElement('canvas');canvas.width=960;canvas.height=540;
    if(kind==='key')drawKey(canvas);else drawCity(canvas);
    sourceImage=canvas;resizeVisual(canvas.width,canvas.height,2560);paintSource(canvas);
    imageName='sample-'+kind;$('visualName').textContent=kind==='key'?'Sample / Camera prop · green screen':'Sample / City lights';
    $('visualInfo').textContent='960 × 540 · Procedural sample';
    $('visualModeNote').textContent='Original procedural sample · full canvas export';
    renderVisual();
  }
  function selectPreset(preset,loadKey=false){
    selectedPreset=preset;document.querySelectorAll('.problem').forEach(b=>b.classList.toggle('active',b.dataset.preset===preset));
    for(const [id,value] of Object.entries(presets[preset]))setControl(id,value);
    $('keyEnabled').checked=preset==='key';if(preset==='key'&&loadKey){loadSample('key');}
    $('visualTip').querySelector('p').textContent=tips[preset];
    queueVisual();
  }
  function resetVisual(){
    for(const id of visualControls)setControl(id,controls[id]);
    $('keyEnabled').checked=false;$('keyColor').value='#00cb42';selectedPreset='custom';
    document.querySelectorAll('.problem').forEach(b=>b.classList.toggle('active',b.dataset.preset==='custom'));
    $('visualTip').querySelector('p').textContent=tips.custom;
    queueVisual();
  }
  function setVideoTime(){
    $('videoSeek').value=String(video.currentTime||0);
    $('videoTime').textContent=time(video.currentTime)+' / '+time(video.duration);
  }
  function videoLoop(t){
    if(!videoMode||video.paused||video.ended){videoAnimation=0;return;}
    if(t-lastVideoFrameTime>85){lastVideoFrameTime=t;renderVisual();setVideoTime();}
    videoAnimation=requestAnimationFrame(videoLoop);
  }
  async function importVisual(file) {
    if(!file||visualBusy)return;
    const serial=++importSerial, isVideo=file.type.startsWith('video/')||/\.(mp4|webm|mov|mkv|m4v)$/i.test(file.name);
    if(file.size>(isVideo?250:100)*1024*1024){toast('This file exceeds the browser import limit.',true);return;}
    visualBusy=true;life.update();try{if(visualUrl){if(!confirm("Replace current visual? Export your processed frame first if needed."))return;await CiniStudioProbeVisual(file,isVideo)}}catch(error){toast("Existing source kept: "+error.message,true);return}finally{visualBusy=false;life.update()}
    visualBusy=true;life.update();const url=URL.createObjectURL(file);
    stopVisual();
    visualUrl=url;imageName=titleName(file.name);$('visualName').textContent=file.name;$('visualInfo').textContent='Opening media…';
    if(isVideo){
      videoMode=true;sourceImage=video;
      try {
        await new Promise((resolve,reject)=>{
          const timer=setTimeout(()=>{cleanup();reject(Error('Video loading timed out'));},12000);const cleanup=()=>{clearTimeout(timer);video.removeEventListener('loadeddata',ok);video.removeEventListener('error',bad)};
          const ok=()=>{cleanup();resolve();},bad=()=>{cleanup();reject(new Error('Unsupported video format'));};
          video.addEventListener('loadeddata',ok,{once:true});video.addEventListener('error',bad,{once:true});
          video.src=url;video.load();
        });
        if(serial!==importSerial)return;
        if(!video.videoWidth||!video.videoHeight||!Number.isFinite(video.duration))throw Error('Unable to read video');
        const dims=resizeVisual(video.videoWidth,video.videoHeight,960);
        $('visualInfo').textContent=video.videoWidth+' × '+video.videoHeight+' · '+time(video.duration)+' · Preview '+dims.w+' × '+dims.h;
        $('videoSeek').max=String(video.duration);$('videoSeek').value='0';$('videoControls').hidden=false;
        $('visualModeNote').textContent='Frame review · video audio muted · export current PNG frame only';
        $('playVideo').textContent='▶ Preview';setVideoTime();renderVisual();
      }catch(e){if(serial!==importSerial)return;loadSample();toast('Video could not be decoded. Try MP4 (H.264) or WebM.',true);}
    }else{
      try {
        const image = new Image();
        await new Promise((resolve,reject)=>{image.onload=resolve;image.onerror=reject;image.src=url;});
        if(serial!==importSerial)return;
        sourceImage=image;videoMode=false;
        const dims=resizeVisual(image.naturalWidth,image.naturalHeight,2560);
        paintSource(image);
        $('visualInfo').textContent=image.naturalWidth+' × '+image.naturalHeight+' · Output '+dims.w+' × '+dims.h;
        $('visualModeNote').textContent='Local image · export processed PNG'+($('keyEnabled').checked?' with alpha':'');
        renderVisual();
      }catch(err){if(serial!==importSerial)return;loadSample();toast('Image could not be decoded. Try PNG, JPEG or WebP.',true);}
    }
    visualBusy=false;life.update();
  }
  function download(blob,name){
    const url=URL.createObjectURL(blob), a=document.createElement('a');a.href=url;a.download=name;document.body.appendChild(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(url),30000);
  }
  function exportVisual(){
    if(!processedAvailable)return;
    if(videoMode) video.pause();
    renderVisual();
    after.toBlob(blob=>{if(!blob){toast('PNG generation failed.',true);return;}download(blob,imageName+'-fixed'+(videoMode?'-frame':'')+'.png');toast('Processed PNG exported.');},'image/png');
  }
  function getAudioSettings(){return {...Object.fromEntries(audioControls.map(id=>[id,Number($(id).value)])),normalize:$('normalize').checked};}
  function gateAudio(input,settings){
    const rate=input.sampleRate,len=input.channels[0].length,ch=input.channels.map(a=>new Float32Array(a.length));
    const limit=dbAmp(settings.threshold), reduced=dbAmp(-settings.reduction), gain=dbAmp(settings.gain);
    const attack=Math.exp(-1/(0.008*rate)),rel=Math.exp(-1/(settings.release/1000*rate)), detectorAttack=Math.exp(-1/(0.004*rate)),detectorRel=Math.exp(-1/(0.060*rate));
    let env=0, smoothGain=reduced, quiet=0,beforePeak=0,afterPeak=0;
    for(let i=0;i<len;i++){
      let peak=0;
      for(let c=0;c<ch.length;c++)peak=Math.max(peak,Math.abs(input.channels[c][i]));
      beforePeak=Math.max(beforePeak,peak);
      const d=peak>env?detectorAttack:detectorRel;env=d*env+(1-d)*peak;
      // Transition softly over a ±4 dB region to avoid gate chatter.
      const openness=clamp((ampDb(env)-settings.threshold+4)/8,0,1);
      const target=reduced+(1-reduced)*openness;
      const coeff=target>smoothGain?attack:rel;smoothGain=coeff*smoothGain+(1-coeff)*target;
      if(env<limit && smoothGain<.5)quiet++;
      for(let c=0;c<ch.length;c++){const v=input.channels[c][i]*smoothGain*gain;ch[c][i]=v;afterPeak=Math.max(afterPeak,Math.abs(v));}
    }
    const finalGain=settings.normalize&&afterPeak>0.000001?dbAmp(-1)/afterPeak:1;
    let peak=0,clipped=0;
    for(const array of ch)for(let i=0;i<len;i++){
      const v=array[i]*finalGain;if(Math.abs(v)>1)clipped++;array[i]=clamp(v,-1,1);peak=Math.max(peak,Math.abs(array[i]));
    }
    return {sampleRate:rate,channels:ch,beforePeak,afterPeak:peak,quietRatio:quiet/len,clipped};
  }
  function paintWave(canvas,channels,color){
    const ctx=canvas.getContext('2d'),w=canvas.width,h=canvas.height,array=channels[0],n=channels.length;
    ctx.fillStyle='#111f2d';ctx.fillRect(0,0,w,h);
    ctx.strokeStyle='#273b50';ctx.lineWidth=1;
    for(let x=0;x<w;x+=50){ctx.beginPath();ctx.moveTo(x,0);ctx.lineTo(x,h);ctx.stroke();}
    ctx.beginPath();ctx.moveTo(0,h/2);ctx.lineTo(w,h/2);ctx.stroke();
    ctx.strokeStyle=color;ctx.lineWidth=1.25;ctx.beginPath();
    for(let x=0;x<w;x++){
      const start=Math.floor(x*array.length/w),end=Math.min(array.length,Math.max(start+1,Math.floor((x+1)*array.length/w)));
      let low=0,high=0;
      for(let i=start;i<end;i++)for(let c=0;c<n;c++){const v=channels[c][i];if(v<low)low=v;if(v>high)high=v;}
      ctx.moveTo(x,h/2-high*h*.45);ctx.lineTo(x,h/2-low*h*.45);
    }
    ctx.stroke();
  }
  function renderAudio(){
    if(!originalAudio)return;
    processedAudio=gateAudio(originalAudio,getAudioSettings());
    paintWave($('waveOriginal'),originalAudio.channels,'#6dadf3');
    paintWave($('waveProcessed'),processedAudio.channels,'#68dfb0');
    $('peakBefore').textContent=ampDb(processedAudio.beforePeak).toFixed(1)+' dBFS';
    $('peakAfter').textContent=ampDb(processedAudio.afterPeak).toFixed(1)+' dBFS';
    $('quietRatio').textContent=Math.round(processedAudio.quietRatio*100)+'%';
    $('exportAudio').disabled=false;$('playOriginal').disabled=false;$('playProcessed').disabled=false;
    if(processedAudio.clipped)$('audioInfo').textContent=originalAudio.info+' · Output clipped; lower gain or normalize.';
    else $('audioInfo').textContent=originalAudio.info;
  }
  function queueAudio(){
    clearTimeout(audioRenderTimer);
    audioRenderTimer=setTimeout(()=>{stopAudio();renderAudio()},100);
  }
  function makeAudioSample(){
    ++audioImportSerial;stopAudio();hasImportedAudio=false;life.update();
    const rate=24000,len=rate*7,array=new Float32Array(len);
    let seed=198, smooth=0;
    const windows=[[.7,1.3],[2.1,2.9],[3.1,3.5],[4.3,5.2],[5.6,6.1]];
    for(let i=0;i<len;i++){
      seed=(seed*1664525+1013904223)>>>0;const noise=(seed/4294967296*2-1);
      smooth=smooth*.88+noise*.12;const t=i/rate;
      let envelope=0;
      for(const [start,end] of windows)if(t>=start&&t<=end){envelope=Math.min(1,(t-start)*22,(end-t)*18)*(.45+.55*Math.abs(Math.sin(t*38)));break;}
      // Deterministic, non-musical test noise with irregular louder bursts.
      array[i]=noise*.0085+smooth*.017+(noise-smooth*.6)*envelope*.32;
    }
    originalAudio={sampleRate:rate,channels:[array],name:'noise-gate-sample',info:'7 seconds · 24 kHz · Mono · Synthetic non-musical test noise'};
    $('audioName').textContent='Noise gate sample';renderAudio();
  }
  function getAudioContext(){
    if(!audioCtx){const AC=window.AudioContext||window.webkitAudioContext;if(!AC)throw Error('Web Audio is unavailable');audioCtx=new AC();}
    return audioCtx;
  }
  async function importAudio(file){
    if(!file||audioBusy)return;
    if(file.size>100*1024*1024){toast('Audio import is limited to 100 MB.',true);return;}
    if(hasImportedAudio&&!confirm('Replace current audio? Export processed WAV first if needed.'))return;audioBusy=true;life.update();const serial=++audioImportSerial;stopAudio();$('audioInfo').textContent='Decoding audio…';
    try{
      const context=getAudioContext(), bytes=await file.arrayBuffer(), decoded=await context.decodeAudioData(bytes);
      if(serial!==audioImportSerial)return;
      if(decoded.duration>120)throw Error('Choose audio no longer than 120 seconds.');
      if(decoded.numberOfChannels>2)throw Error('Choose mono or stereo audio.');
      const channels=Array.from({length:decoded.numberOfChannels},(_,i)=>new Float32Array(decoded.getChannelData(i)));
      originalAudio={sampleRate:decoded.sampleRate,channels,name:titleName(file.name),info:decoded.duration.toFixed(2)+' seconds · '+(decoded.sampleRate/1000).toFixed(1)+' kHz · '+(channels.length===1?'Mono':'Stereo')};
      $('audioName').textContent=file.name;hasImportedAudio=true;renderAudio();
    }catch(e){if(serial!==audioImportSerial)return;$('audioInfo').textContent=originalAudio?.info||'Unsupported audio';toast(e.message||'Audio could not be decoded. Try a WAV file.',true);}finally{audioBusy=false;life.update()}
  }
  function stopAudio(){
    if(audioSource){try{audioSource.stop()}catch{}audioSource.disconnect();audioSource=null;}
    $('playOriginal').textContent='▶ Original';$('playProcessed').textContent='▶ Processed';
  }
  async function playAudio(which){
    const data=which==='original'?originalAudio:processedAudio;if(!data)return;
    stopAudio();
    try{
      const context=getAudioContext();await context.resume();
      const buf=context.createBuffer(data.channels.length,data.channels[0].length,data.sampleRate);
      data.channels.forEach((a,i)=>buf.copyToChannel(a,i));
      const source=context.createBufferSource();source.buffer=buf;source.connect(context.destination);audioSource=source;
      source.onended=()=>{if(audioSource===source){audioSource=null;$('playOriginal').textContent='▶ Original';$('playProcessed').textContent='▶ Processed';}};
      $(which==='original'?'playOriginal':'playProcessed').textContent='Playing…';source.start();
    }catch(e){toast('Audio playback unavailable: '+e.message,true);}
  }
  function wavBlob(data){
    const ch=data.channels.length, n=data.channels[0].length, bytes=n*ch*2;
    const b=new ArrayBuffer(44+bytes), v=new DataView(b);
    const word=(p,s)=>{for(let i=0;i<s.length;i++)v.setUint8(p+i,s.charCodeAt(i));};
    word(0,'RIFF');v.setUint32(4,36+bytes,true);word(8,'WAVE');word(12,'fmt ');v.setUint32(16,16,true);v.setUint16(20,1,true);v.setUint16(22,ch,true);v.setUint32(24,data.sampleRate,true);v.setUint32(28,data.sampleRate*ch*2,true);v.setUint16(32,ch*2,true);v.setUint16(34,16,true);word(36,'data');v.setUint32(40,bytes,true);
    let pos=44;
    for(let i=0;i<n;i++)for(let c=0;c<ch;c++){const s=clamp(data.channels[c][i],-1,1);v.setInt16(pos,Math.round(s<0?s*32768:s*32767),true);pos+=2;}
    return new Blob([b],{type:'audio/wav'});
  }
  function switchMode(mode){
    const audio=mode==='audio';
    $('visualPanel').hidden=audio;$('audioPanel').hidden=!audio;
    $('visualTab').classList.toggle('active',!audio);$('audioTab').classList.toggle('active',audio);
    $('visualTab').setAttribute('aria-selected',String(!audio));$('audioTab').setAttribute('aria-selected',String(audio));
    if(audio){video.pause();if(!originalAudio)makeAudioSample();}else stopAudio();
  }
  document.querySelectorAll('.tab').forEach(button=>button.addEventListener('click',()=>switchMode(button.dataset.mode)));
  document.querySelectorAll('.problem').forEach(button=>button.addEventListener('click',()=>selectPreset(button.dataset.preset,button.dataset.preset==='key'&&!visualUrl)));
  visualControls.forEach(id=>$(id).addEventListener('input',()=>{updateOutput(id);selectedPreset='custom';document.querySelectorAll('.problem').forEach(b=>b.classList.toggle('active',b.dataset.preset==='custom'));queueVisual();}));
  audioControls.forEach(id=>$(id).addEventListener('input',()=>{updateOutput(id);queueAudio();}));
  $('normalize').addEventListener('change',queueAudio);
  $('keyEnabled').addEventListener('change',queueVisual);$('keyColor').addEventListener('input',queueVisual);
  $('compareSlider').addEventListener('input',()=>setComparison($('compareSlider').value));
  $('resetVisual').addEventListener('click',resetVisual);
  $('sampleBtn').addEventListener('click',()=>{if(!visualBusy&&(!visualUrl||confirm('Replace the imported source with a sample?'))){resetVisual();loadSample('city');}});
  $('visualImportBtn').addEventListener('click',()=>$('visualInput').click());
  $('visualInput').addEventListener('change',e=>{importVisual(e.target.files[0]);e.target.value='';});
  $('exportImage').addEventListener('click',exportVisual);
  $('playVideo').addEventListener('click',async()=>{if(!videoMode)return;if(video.paused||video.ended){try{if(video.ended)video.currentTime=0;await video.play();}catch{toast('Could not play this video.',true);}}else video.pause();});
  video.addEventListener('play',()=>{$('playVideo').textContent='Ⅱ Pause';if(!videoAnimation)videoAnimation=requestAnimationFrame(videoLoop);});
  video.addEventListener('pause',()=>{$('playVideo').textContent='▶ Preview';setVideoTime();queueVisual();});
  video.addEventListener('ended',()=>{$('playVideo').textContent='▶ Preview';setVideoTime();queueVisual();});
  video.addEventListener('seeked',()=>{if(videoMode){setVideoTime();queueVisual();}});
  $('videoSeek').addEventListener('input',()=>{if(videoMode){video.pause();video.currentTime=Number($('videoSeek').value);}});
  $('audioImportBtn').addEventListener('click',()=>$('audioInput').click());$('audioInput').addEventListener('change',e=>{importAudio(e.target.files[0]);e.target.value='';});
  $('sampleAudio').addEventListener('click',()=>{if(!audioBusy&&(!hasImportedAudio||confirm('Replace the imported audio with a sample?')))makeAudioSample()});
  $('resetAudio').addEventListener('click',()=>{for(const id of audioControls)setControl(id,controls[id]);$('normalize').checked=false;stopAudio();renderAudio();});
  $('playOriginal').addEventListener('click',()=>playAudio('original'));$('playProcessed').addEventListener('click',()=>playAudio('processed'));$('stopAudio').addEventListener('click',stopAudio);
  $('exportAudio').addEventListener('click',()=>{if(!originalAudio)return;clearTimeout(audioRenderTimer);renderAudio();download(wavBlob(processedAudio),originalAudio.name+'-fixed.wav');toast('Processed WAV exported.');});
  window.addEventListener('pagehide',()=>{stopAudio();if(visualUrl)URL.revokeObjectURL(visualUrl);});
  setComparison(50);resetVisual();loadSample('city');makeAudioSample();
})();
