/* CINI FX Drop — original UI/protocol; PeerJS MIT optional signaling. Direct WebRTC, no file relay. */
'use strict';
(()=>{
const $=id=>document.getElementById(id), MAX=256*1024*1024, MAX_FILES=25, CHUNK=48*1024, HIGH=1024*1024, LOW=256*1024;
const enc=new TextEncoder(), dec=new TextDecoder();
let peer=null, peerConn=null, pc=null, dc=null, connectionGen=0, mode='quick', quickCode='', name='Nearby device', role='', queue=[], inbox=[], tx=null, rx=null, pending=null, busy=false, connected=false, connectionTimer=null, offerTimer=null, inactivity=null, lastUI=0, progressStart=0, lastBytes=0, speedAt=0, rate=0;
const loadCache=new Map(); let camera=null, scanTimer=null, scanGen=0;
const fmt=n=>n<1024?n+' B':n<1024**2?(n/1024).toFixed(1)+' KiB':n<1024**3?(n/1024**2).toFixed(1)+' MiB':(n/1024**3).toFixed(2)+' GiB';
const say=(s,kind='')=>{$('connection-info').textContent=s;$('status-pill').textContent=connected?'Connected':kind==='error'?'Connection problem':kind==='waiting'?'Pairing…':'Not connected';$('status-pill').className='state '+(connected?'connected':kind==='error'?'error':'');};
const text=(id,s)=>{$(id).textContent=s;};
const toggle=(id,on)=>{$(id).hidden=!on;};
const safeName=s=>{const n=String(s||'unnamed').replace(/[\u0000-\u001f\u007f-\u009f\u202a-\u202e\u2066-\u2069/\\]/g,'_').slice(0,180).trim().replace(/\.+$/,'');return n||'unnamed';};
const safeType=s=>typeof s==='string'&&/^[a-z0-9.+-]+\/[a-z0-9.+-]+$/i.test(s)&&s.length<100?s:'application/octet-stream';
const code12=()=>Array.from(crypto.getRandomValues(new Uint8Array(12)),n=>'ABCDEFGHJKLMNPQRSTUVWXYZ23456789'[n%32]).join('');
const token=()=>Array.from(crypto.getRandomValues(new Uint8Array(16)),n=>n.toString(16).padStart(2,'0')).join('');
const getBytes=arr=>arr.reduce((n,f)=>n+f.size,0);
// Incremental CRC-32 detects incomplete or altered transfers without buffering a second file.
// This is an accidental-corruption check, not a cryptographic signature.
const crcTable=Uint32Array.from({length:256},(_,i)=>{for(let k=0;k<8;k++)i=(i&1)?(0xedb88320^(i>>>1)):(i>>>1);return i>>>0;});
function crcUpdate(crc,buffer){const bytes=new Uint8Array(buffer);for(let i=0;i<bytes.length;i++)crc=(crc>>>8)^crcTable[(crc^bytes[i])&255];return crc>>>0;}
const crcHex=crc=>((crc^0xffffffff)>>>0).toString(16).padStart(8,'0');
let lifecycleKey='', unloadGuard=false;
function lifecycle(){
 const transferring=!!(tx||rx||pending), pairing=!!(busy||(!connected&&(peer||pc||camera))), dirty=!!(queue.length||inbox.length);
 const detail=transferring?'File transfer or approval is active.':pairing?'Pairing is in progress.':inbox.length?'Received files are held in this tab. Save each before leaving.':queue.length?'Selected files will be lost if this page closes.':'';
 return {type:'cinifx:lifecycle',version:1,busy:transferring||pairing,dirty,detail};
}
function beforeUnload(e){if(lifecycle().busy||lifecycle().dirty){e.preventDefault();e.returnValue='';}}
function publishLifecycle(force=false){
 const state=lifecycle(), key=JSON.stringify(state), guard=state.busy||state.dirty;
 if(guard!==unloadGuard){unloadGuard=guard;window[guard?'addEventListener':'removeEventListener']('beforeunload',beforeUnload);}
 if(force||key!==lifecycleKey){lifecycleKey=key;if(window.parent!==window)window.parent.postMessage(state,location.origin);}
}
window.addEventListener('message',e=>{if(window.parent!==window&&e.origin===location.origin&&e.source===window.parent&&e.data?.type==='cinifx:lifecycle-query'&&e.data.version===1)publishLifecycle(true);});
const active=()=>dc&&dc.readyState==='open';
const isCode=s=>/^[A-HJ-NP-Z2-9]{12}$/.test(s);
const cleanCode=s=>String(s||'').toUpperCase().replace(/[^A-Z2-9]/g,'');
function loadScript(src){
 if(!loadCache.has(src))loadCache.set(src,new Promise((resolve,reject)=>{const el=document.createElement('script');el.src=src;el.async=true;el.onload=resolve;el.onerror=()=>{el.remove();loadCache.delete(src);reject(Error('Could not load pairing component.'));};document.head.append(el);}));
 return loadCache.get(src);
}
function syncButtons(){
 const working=!!(tx||rx||pending);
 $('send').disabled=!connected||!queue.length||working;
 $('clear-queue').disabled=!queue.length||working;
 $('files').disabled=working;
 $('choose-files').disabled=working;
 $('start-receive').disabled=busy||connected;
 $('connect').disabled=busy||connected;
 $('make-offer').disabled=busy||connected;
 $('make-answer').disabled=busy||connected;
 $('finish-answer').disabled=busy||connected;
 $('quick-mode').disabled=working||connected;
 $('manual-mode').disabled=working||connected;
 $('clear-received').disabled=!inbox.length||working;
 toggle('cancel-pairing',!connected&&!!(busy||peer||pc||camera));
 publishLifecycle();
}
function fileRow(f,action,caption){
 const row=document.createElement('div');row.className='file-row';
 const icon=document.createElement('div');icon.className='file-icon';icon.textContent=(f.name.includes('.')?f.name.split('.').pop().slice(0,4):'FILE').toUpperCase();
 const inf=document.createElement('div');inf.className='file-info';let strong=document.createElement('strong'),small=document.createElement('small');strong.textContent=f.name;strong.title=f.name;small.textContent=fmt(f.size);inf.append(strong,small);
 row.append(icon,inf,action);
 if(caption)small.textContent=fmt(f.size)+' · '+caption;
 return row;
}
function renderQueue(){
 const dst=$('queue');dst.replaceChildren();
 queue.forEach((f,i)=>{let b=document.createElement('button');b.type='button';b.className='button text';b.textContent='Remove';b.setAttribute('aria-label','Remove '+f.name);b.disabled=!!(tx||rx||pending);b.onclick=()=>{queue.splice(i,1);renderQueue();};dst.append(fileRow(f,b));});
 text('queue-summary',queue.length?queue.length+' file'+(queue.length===1?'':'s')+' · '+fmt(getBytes(queue)):'No files selected');syncButtons();
}
function renderInbox(){
 const dst=$('inbox');dst.replaceChildren();dst.className=inbox.length?'file-list':'empty';
 if(!inbox.length){let p=document.createElement('p');p.textContent='Files will appear here once you accept a transfer.';dst.append(p);}
 for(const f of inbox){let a=document.createElement('a');a.className='button secondary';a.textContent='Save file ↓';a.setAttribute('aria-label','Save '+f.name);a.href=f.url;a.download=f.name;a.rel='noopener noreferrer';dst.append(fileRow(f,a,f.verified?'Checksum verified':'Size verified · older sender'));}
 syncButtons();
}
function addFiles(list){
 if(tx||rx||pending)return;
 let rejected=0;
 for(const f of Array.from(list)){if(queue.length>=MAX_FILES||getBytes(queue)+f.size>MAX){rejected++;continue;}queue.push(f);}
 renderQueue();
 if(rejected){say(rejected+' file(s) were not added: maximum 25 files and 256 MiB combined. Split into smaller batches.','error');}
}
function progress(label,title,total,done,details,force=false){
 const now=performance.now();
 if(!force&&now-lastUI<100)return;
 if(now-speedAt>400){rate=(done-lastBytes)/Math.max(0.001,(now-speedAt)/1000);lastBytes=done;speedAt=now;}
 lastUI=now;toggle('progress-card',true);text('progress-label',label);text('progress-title',title);
 const pct=total?Math.min(100,Math.floor(done/total*100)):0;$('progress').value=pct;text('percent',pct+'%');
 text('progress-detail',fmt(done)+' / '+fmt(total)+(details?' · '+details:''));text('speed',rate>0?fmt(rate)+'/s':'');toggle('cancel-transfer',true);
}
function beginProgress(label,title,total){
 progressStart=speedAt=performance.now();lastUI=lastBytes=rate=0;text('transfer-status','');progress(label,title,total,0,'',true);
}
function completeProgress(label,title,total,details){
 progress(label,title,total,total,details,true);$('progress').value=100;text('percent','100%');text('transfer-status',details);toggle('cancel-transfer',false);
}
function setInactivity(){
 clearTimeout(inactivity);inactivity=setTimeout(()=>{if(tx||rx||pending)fail('Transfer timed out. Reconnect and try again.');},60000);
}
function sendControl(object){
 if(!active())throw Error('The peer connection is closed.');
 dc.send(JSON.stringify(object));
}
function clearTransferTimers(){clearTimeout(offerTimer);clearTimeout(inactivity);}
function disconnect(message='Disconnected. Reconnect when ready.'){
 stopScanner();toggle('manual-qr',false);toggle('manual-qr-note',false);
 connectionGen++;clearTimeout(connectionTimer);clearTransferTimers();
 const old=dc, oldPeer=peer, oldPc=pc;dc=pc=peer=peerConn=null;connected=false;busy=false;
 if(tx||rx||pending){text('transfer-status',message);text('speed','');toggle('cancel-transfer',false);}
 tx=rx=pending=null;toggle('incoming',false);toggle('paired',false);toggle('invite',false);text('my-code','— — —');text('my-code-hint','Start receiving to create a private code.');quickCode='';role='';$('manual-out').value='';$('start-receive').textContent='Receive';
 try{old?.close();}catch{}try{oldPc?.close();}catch{}try{oldPeer?.destroy();}catch{}
 renderQueue();syncButtons();say(message);
}
function fail(s){disconnect(s);say(s,'error');}
function bindChannel(channel,gen){
 if(gen!==connectionGen){channel.close();return;}
 if(dc&&dc!==channel){channel.close();return;}
 dc=channel;dc.binaryType='arraybuffer';dc.bufferedAmountLowThreshold=LOW;
 const opened=()=>{
  if(gen!==connectionGen||dc!==channel||connected)return;
  clearTimeout(connectionTimer);busy=false;connected=true;
  toggle('paired',true);text('peer-name',name);say('Direct connection established. Choose files on either device.');
  syncButtons();
 };
 channel.addEventListener('open',opened);
 channel.addEventListener('message',e=>{if(gen!==connectionGen)return;try{onMessage(e.data);}catch(err){fail('Transfer stopped: '+err.message);}});
 channel.addEventListener('close',()=>{if(gen===connectionGen)disconnect('The other device disconnected.');});
 channel.addEventListener('error',()=>{if(gen===connectionGen)fail('Connection error. Try pairing again.');});
 if(channel.readyState==='open')opened();
}
function startConnectionTimer(gen){clearTimeout(connectionTimer);connectionTimer=setTimeout(()=>{if(gen===connectionGen&&!connected)fail('Could not make a direct connection. Check same Wi-Fi/hotspot, keep both screens open, and try Offline codes.');},30000);}
async function startPeer(forReceive,otherCode=''){
 if(busy||connected)return;
 if(!window.RTCPeerConnection){say('This browser does not support WebRTC data channels. Use an updated browser.','error');return;}
 disconnect('Starting quick connection…');let gen=connectionGen;busy=true;syncButtons();say('Connecting to the free pairing service…','waiting');
 try{
  await loadScript('cinifx-drop-peerjs.min.js');if(gen!==connectionGen)return;
  if(!window.Peer)throw Error('Pairing library unavailable.');
  quickCode=code12();
  const own='cinifxdrop-'+quickCode.toLowerCase();
  peer=new Peer(own,{debug:0,config:{iceServers:[],iceTransportPolicy:'all'}});
  peer.on('error',e=>{if(gen!==connectionGen)return;if(connected){say('Pairing service disconnected. Direct transfer can continue.');return;}fail('Quick pairing unavailable ('+(e.type||'connection error')+'). Try Offline codes.');});
  peer.on('disconnected',()=>{if(gen===connectionGen&&!connected)fail('Pairing service disconnected. Use Offline codes.');});
  peer.on('connection',c=>{
   if(gen!==connectionGen||!forReceive||peerConn||connected){c.close();return;}
   attachPeerConnection(c,gen);
  });
  peer.on('open',async()=>{
   if(gen!==connectionGen)return;
   if(forReceive){
    busy=false;text('my-code',quickCode.match(/.{1,4}/g).join(' '));text('my-code-hint','Share only with the intended nearby device.');toggle('invite',true);say('Ready to receive. Open the invite on your other device.','waiting');$('start-receive').textContent='New code';syncButtons();clearTimeout(connectionTimer);
    try{await loadScript('cinifx-drop-qr.js');if(gen!==connectionGen)return;let q=qrcode(0,'M');q.addData(inviteUrl());q.make();$('qr').innerHTML=q.createSvgTag(3,2);}catch{if(gen===connectionGen)text('qr','Copy link');}
   }else{
    try{const c=peer.connect('cinifxdrop-'+otherCode.toLowerCase(),{reliable:true,serialization:'raw',label:'cinifx-drop-v1'});attachPeerConnection(c,gen);}catch(e){if(gen===connectionGen)fail('Quick connect could not start. Try Offline codes.');}
   }
  });
  startConnectionTimer(gen);
 }catch(e){if(gen===connectionGen)fail(e.message+' Try Offline codes.');}
}
function attachPeerConnection(c,gen){
 peerConn=c;name='Nearby device';c.on('error',()=>{if(gen===connectionGen)fail('Peer disconnected or the network blocked direct transfer.');});
 c.on('close',()=>{if(gen===connectionGen)disconnect('The other device closed the connection.');});
 c.on('open',()=>{
  if(gen!==connectionGen)return;
  if(!c.dataChannel){fail('Direct channel unavailable.');return;}
  bindChannel(c.dataChannel,gen);
 });
 if(c.open&&c.dataChannel)bindChannel(c.dataChannel,gen);
 startConnectionTimer(gen);say('Establishing a direct encrypted channel…','waiting');
}
function inviteUrl(){let u=new URL(location.href);u.hash='pair='+quickCode;return u.href;}
async function copy(s){if(!s)return;try{await navigator.clipboard.writeText(s);say('Copied. Paste on the other device.',!connected?'waiting':'');}catch{say('Clipboard unavailable. Select the displayed code and copy manually.');}}
function b64encode(s){let b=enc.encode(s);let str='';for(let i=0;i<b.length;i++)str+=String.fromCharCode(b[i]);return btoa(str).replace(/\+/g,'-').replace(/\//g,'_').replace(/=+$/,'');}
function b64decode(s){s=s.trim();if(!/^CFXD1\.[A-Za-z0-9_-]+$/.test(s)||s.length>40000)throw Error('Invalid or incomplete pairing code.');let v=s.slice(6).replace(/-/g,'+').replace(/_/g,'/');v+='='.repeat((4-v.length%4)%4);return JSON.parse(dec.decode(Uint8Array.from(atob(v),c=>c.charCodeAt(0))));}
function descCode(d){return 'CFXD1.'+b64encode(JSON.stringify({type:d.type,sdp:d.sdp}));}
function parseDesc(s,type){let d=b64decode(s);if(d.type!==type||typeof d.sdp!=='string'||d.sdp.length>30000||!d.sdp.includes('m=application'))throw Error('That is not a valid '+type+' code.');return d;}
function rtc(gen){
 const p=new RTCPeerConnection({iceServers:[]});
 p.addEventListener('connectionstatechange',()=>{if(gen!==connectionGen)return;if(['failed','closed'].includes(p.connectionState))fail('Direct connection failed. Check same network and device isolation.');});
 p.addEventListener('datachannel',e=>bindChannel(e.channel,gen));return p;
}
async function gather(p){
 if(p.iceGatheringState==='complete')return;
 await new Promise((resolve,reject)=>{
  const fn=()=>{if(p.iceGatheringState==='complete'){clearTimeout(t);p.removeEventListener('icegatheringstatechange',fn);resolve();}};
  const t=setTimeout(()=>{p.removeEventListener('icegatheringstatechange',fn);reject(Error('Local pairing candidates were not ready. Try again.'));},15000);
  p.addEventListener('icegatheringstatechange',fn);fn();
 });
}
async function manualOffer(){
 if(busy||connected)return;disconnect('Preparing manual invitation…');let gen=connectionGen;busy=true;syncButtons();say('Creating local pairing invitation…','waiting');
 try{pc=rtc(gen);role='offer';bindChannel(pc.createDataChannel('cinifx-drop-v1',{ordered:true}),gen);await pc.setLocalDescription(await pc.createOffer());await gather(pc);if(gen!==connectionGen)return;$('manual-out').value=descCode(pc.localDescription);showManualQR($('manual-out').value,gen);busy=false;syncButtons();say('Copy your invite to the second device, then paste its response here.','waiting');}
 catch(e){if(gen===connectionGen)fail(e.message);}
}
async function manualAnswer(){
 if(busy||connected)return;let d;try{d=parseDesc($('manual-in').value,'offer');}catch(e){say(e.message,'error');return;}
 disconnect('Preparing manual response…');let gen=connectionGen;busy=true;syncButtons();
 try{pc=rtc(gen);role='answer';await pc.setRemoteDescription(d);await pc.setLocalDescription(await pc.createAnswer());await gather(pc);if(gen!==connectionGen)return;$('manual-out').value=descCode(pc.localDescription);showManualQR($('manual-out').value,gen);busy=false;syncButtons();say('Copy the response to the first device. Leave this page open.','waiting');}
 catch(e){if(gen===connectionGen)fail(e.message);}
}
async function manualFinish(){
 if(busy||connected)return;if(!pc||role!=='offer'){say('Create an invite first on this device.','error');return;}
 const gen=connectionGen;try{let d=parseDesc($('manual-in').value,'answer');busy=true;syncButtons();await pc.setRemoteDescription(d);if(gen!==connectionGen)return;startConnectionTimer(gen);say('Establishing a direct encrypted channel…','waiting');}catch(e){busy=false;syncButtons();say(e.message,'error');}
}
function validManifest(m){
 if(typeof m.id!=='string'||!(/^[a-f0-9]{32}$/).test(m.id)||!Array.isArray(m.files)||m.files.length<1||m.files.length>MAX_FILES)throw Error('Invalid transfer offer.');
 const f=m.files.map(x=>{if(!x||typeof x.name!=='string'||!Number.isSafeInteger(x.size)||x.size<0||x.size>MAX)throw Error('Invalid file description.');return {name:safeName(x.name),size:x.size,type:safeType(x.type)};});
 const total=getBytes(f);
 if(total>MAX||getBytes(inbox)+total>MAX)throw Error('Receiver storage limit (256 MiB) reached. Save and clear inbox first.');
 return {id:m.id,files:f,total};
}
function onMessage(data){
 if(typeof data!=='string'){
  if(!rx||!rx.current||!(data instanceof ArrayBuffer))throw Error('Unexpected file data.');
  const f=rx.current, remaining=f.meta.size-f.bytes;
  if(data.byteLength<1||data.byteLength>remaining||data.byteLength>CHUNK||(data.byteLength<1024&&data.byteLength!==remaining))throw Error('File length mismatch.');
  // Compact bounded pieces to avoid hundreds of thousands of live ArrayBuffer wrappers.
  f.crc=crcUpdate(f.crc,data);f.parts.push(data);if(f.parts.length>=64){f.blocks.push(new Blob(f.parts));f.parts=[];}f.bytes+=data.byteLength;rx.done+=data.byteLength;setInactivity();
  progress('RECEIVING',f.meta.name,rx.total,rx.done,'File '+(rx.index+1)+' of '+rx.files.length);return;
 }
 if(data.length>65536)throw Error('Control message too large.');
 const m=JSON.parse(data);
 if(!m||typeof m.t!=='string')throw Error('Invalid control message.');
 switch(m.t){
 case 'offer':{
  if(tx||rx||pending){sendControl({t:'decline',id:m.id,reason:'Receiver is busy'});return;}
  try{pending=validManifest(m);}catch(e){sendControl({t:'decline',id:m.id,reason:e.message});return;}
  text('incoming-title',pending.files.length+' incoming file'+(pending.files.length===1?'':'s'));text('incoming-summary',fmt(pending.total)+' · Accept only files you expect from the connected device.');
  let li=$('incoming-list');li.replaceChildren();pending.files.forEach(f=>{const n=document.createElement('li');n.textContent=f.name+' — '+fmt(f.size);li.append(n);});
  toggle('incoming',true);$('incoming').scrollIntoView({block:'nearest',behavior:'smooth'});syncButtons();setInactivity();break;
 }
 case 'accept':if(tx&&m.id===tx.id&&tx.state==='offered'){clearTimeout(offerTimer);tx.state='sending';setInactivity();runSend(tx).catch(e=>{if(tx&&tx.id===m.id)fail(e.message);});}break;
 case 'decline':if(tx&&m.id===tx.id){clearTransferTimers();tx=null;toggle('cancel-transfer',false);text('transfer-status','Transfer declined: '+String(m.reason||'Not accepted').slice(0,100));text('speed','');syncButtons();renderQueue();}break;
 case 'start':{
  if(!rx||rx.id!==m.id||rx.current||m.index!==rx.index||rx.index>=rx.files.length)throw Error('Invalid file start.');
  rx.current={meta:rx.files[rx.index],parts:[],blocks:[],bytes:0,crc:0xffffffff};setInactivity();break;
 }
 case 'end':{
  if(!rx||rx.id!==m.id||m.index!==rx.index||!rx.current||rx.current.bytes!==rx.current.meta.size)throw Error('Incomplete file.');
  let f=rx.current;const verified=m.crc32!==undefined;if(verified&&(typeof m.crc32!=='string'||m.crc32!==crcHex(f.crc)))throw Error('File checksum mismatch. Try sending again.');
  // Treat all inbound content as downloads, never executable same-origin HTML/SVG.
  const blob=new Blob([...f.blocks,...f.parts],{type:'application/octet-stream'});if(blob.size!==f.meta.size)throw Error('File verification failed.');
  inbox.push({...f.meta,verified,url:URL.createObjectURL(blob)});rx.current=null;rx.index++;renderInbox();setInactivity();break;
 }
 case 'finish':{
  if(!rx||rx.id!==m.id||rx.index!==rx.files.length||rx.done!==rx.total||rx.current)throw Error('Incomplete transfer.');
  let current=rx;rx=null;clearTransferTimers();sendControl({t:'received',id:m.id,total:current.total});completeProgress('RECEIVED','Files received',current.total,current.files.length+' file(s) received. Save them below.');syncButtons();renderInbox();break;
 }
 case 'received':{
  if(!tx||tx.id!==m.id||tx.state!=='waiting'||m.total!==tx.total)throw Error('Unmatched transfer receipt.');
  let current=tx;tx=null;clearTransferTimers();completeProgress('SENT','Transfer complete',current.total,'Receiver confirmed '+current.files.length+' file(s).');queue=[];renderQueue();syncButtons();break;
 }
 case 'cancel': if((tx||rx||pending)&&(!m.id||m.id===(tx||rx||pending).id))fail('Transfer cancelled by the other device.');break;
 default:throw Error('Unsupported transfer message.');
 }
}
function acceptIncoming(){
 if(!pending||!active())return;
 rx={...pending,index:0,done:0,current:null};pending=null;toggle('incoming',false);beginProgress('RECEIVING','Waiting for files',rx.total);sendControl({t:'accept',id:rx.id});syncButtons();setInactivity();
}
function declineIncoming(){
 if(!pending)return;try{sendControl({t:'decline',id:pending.id,reason:'Declined by receiver'});}catch{}pending=null;clearTransferTimers();toggle('incoming',false);syncButtons();
}
const sleep=ms=>new Promise(r=>setTimeout(r,ms));
async function waitBuffer(current){
 const expiry=performance.now()+20000;
 while(dc&&dc.bufferedAmount>HIGH){if(tx!==current||!active())throw Error('Transfer cancelled.');if(performance.now()>expiry)throw Error('Network stalled. Try a closer connection.');await sleep(12);}
}
async function runSend(current){
 let done=0;const limit=(pc||peerConn?.peerConnection)?.sctp?.maxMessageSize;if(Number.isFinite(limit)&&limit>0&&limit<1024)throw Error('This peer channel cannot transfer files safely.');const chunkSize=limit&&limit<CHUNK?Math.floor(limit):CHUNK;
 for(let i=0;i<current.files.length;i++){
  if(tx!==current||!active())return;
  const f=current.files[i];let crc=0xffffffff;sendControl({t:'start',id:current.id,index:i});
  for(let off=0;off<f.size;off+=chunkSize){
   await waitBuffer(current);if(tx!==current||!active())return;
   let bytes=await f.slice(off,off+chunkSize).arrayBuffer();if(tx!==current||!active())return;
   crc=crcUpdate(crc,bytes);dc.send(bytes);done+=bytes.byteLength;setInactivity();
   progress('SENDING',safeName(f.name),current.total,done,'File '+(i+1)+' of '+current.files.length);
  }
  if(tx!==current||!active())return;sendControl({t:'end',id:current.id,index:i,crc32:crcHex(crc)});
 }
 if(tx!==current||!active())return;current.state='waiting';sendControl({t:'finish',id:current.id});progress('SENDING','Waiting for receiver confirmation',current.total,done,'Bytes queued',true);setInactivity();
}
function offerFiles(){
 if(!active()||!queue.length||tx||rx||pending)return;
 tx={id:token(),files:queue.slice(),total:getBytes(queue),state:'offered'};
 beginProgress('SENDING','Waiting for receiver approval',tx.total);
 text('transfer-status','The receiver must accept first. No file data has been sent.');
 sendControl({t:'offer',id:tx.id,files:tx.files.map(f=>({name:safeName(f.name),size:f.size,type:safeType(f.type)}))});
 renderQueue();syncButtons();
 let id=tx.id;offerTimer=setTimeout(()=>{if(tx&&tx.id===id)fail('Receiver did not accept in time. Reconnect and try again.');},60000);
}
async function showManualQR(code,gen){
 try {await loadScript('cinifx-drop-qr.js');if(gen!==connectionGen)return;text('manual-qr-note','Scan this QR with Drop on the other device.');let q=qrcode(0,'L');q.addData(code);q.make();$('manual-qr').innerHTML=q.createSvgTag(3,4);toggle('manual-qr',true);toggle('manual-qr-note',true);}catch{toggle('manual-qr',false);text('manual-qr-note','Code is too long to scan. Copy or share the text instead.');toggle('manual-qr-note',true);}
}
function stopScanner(){
 scanGen++;clearTimeout(scanTimer);scanTimer=null;try{camera?.getTracks().forEach(t=>t.stop());}catch{}camera=null;let v=$('scanner-video');if(v){v.srcObject=null;}toggle('scanner-panel',false);$('scan-manual').disabled=false;toggle('cancel-pairing',!connected&&!!(busy||peer||pc));publishLifecycle();
}
async function startScanner(){
 if(!navigator.mediaDevices?.getUserMedia){say('Camera access is not available. Paste the pairing code instead.','error');return;}
 stopScanner();let gen=++scanGen;$('scan-manual').disabled=true;toggle('scanner-panel',true);
 try{
  await loadScript('cinifx-drop-scanner.js');if(gen!==scanGen)return;
  let stream=await navigator.mediaDevices.getUserMedia({video:{facingMode:{ideal:'environment'},width:{ideal:640},height:{ideal:640}},audio:false});
  if(gen!==scanGen){stream.getTracks().forEach(t=>t.stop());return;}camera=stream;syncButtons();
  let v=$('scanner-video');v.srcObject=stream;await v.play();let canvas=document.createElement('canvas'),ctx=canvas.getContext('2d',{willReadFrequently:true});
  const frame=()=>{
   if(gen!==scanGen)return;
   if(v.readyState>=2&&v.videoWidth){
    let scale=Math.min(1,640/Math.max(v.videoWidth,v.videoHeight));canvas.width=Math.max(1,Math.round(v.videoWidth*scale));canvas.height=Math.max(1,Math.round(v.videoHeight*scale));ctx.drawImage(v,0,0,canvas.width,canvas.height);
    try{let data=ctx.getImageData(0,0,canvas.width,canvas.height),code=jsQR(data.data,data.width,data.height,{inversionAttempts:'dontInvert'});if(code&&code.data.startsWith('CFXD1.')){
     b64decode(code.data);$('manual-in').value=code.data;stopScanner();say('Pairing code scanned. Tap Accept invite or Complete pairing.','waiting');return;
    }}catch{}
   }
   scanTimer=setTimeout(frame,140);
  };frame();
 }catch(e){if(gen===scanGen){stopScanner();say('Camera scanning unavailable. Paste the code instead.','error');}}
}
function selectMode(m){
 if(connected||tx||rx||pending||mode===m)return;disconnect('Choose a pairing method.');mode=m;
 $('quick-mode').setAttribute('aria-pressed',String(m==='quick'));$('manual-mode').setAttribute('aria-pressed',String(m==='manual'));toggle('quick',m==='quick');toggle('manual',m==='manual');$('manual-in').value='';$('manual-out').value='';$('start-receive').textContent='Receive';
}
$('quick-mode').onclick=()=>selectMode('quick');$('manual-mode').onclick=()=>selectMode('manual');
$('start-receive').onclick=()=>startPeer(true);$('connect').onclick=()=>{let c=cleanCode($('peer-code').value);if(!isCode(c)){say('Enter the 12-character code shown on the receiving device.','error');return;}if(c===quickCode){say('Use the other device’s code.','error');return;}startPeer(false,c);};
$('disconnect').onclick=()=>{if((tx||rx||pending)&&!confirm('Disconnect and stop the current transfer? Completed files will remain in the inbox.'))return;disconnect();};
$('cancel-pairing').onclick=()=>disconnect('Pairing cancelled. Start again when ready.');
$('copy-link').onclick=()=>copy(inviteUrl());
$('share-link').onclick=async()=>{if(navigator.share){try{await navigator.share({title:'CINI FX Drop pairing',url:inviteUrl()});}catch(e){if(e.name!=='AbortError')copy(inviteUrl());}}else copy(inviteUrl());};
$('scan-manual').onclick=startScanner;$('stop-scan').onclick=stopScanner;$('make-offer').onclick=manualOffer;$('make-answer').onclick=manualAnswer;$('finish-answer').onclick=manualFinish;$('copy-manual').onclick=()=>copy($('manual-out').value);
$('choose-files').onclick=()=>$('files').click();
$('files').onchange=e=>{addFiles(e.target.files);e.target.value='';};
const zone=$('dropzone');zone.addEventListener('dragover',e=>{e.preventDefault();zone.classList.add('drag');});zone.addEventListener('dragleave',()=>zone.classList.remove('drag'));zone.addEventListener('drop',e=>{e.preventDefault();zone.classList.remove('drag');addFiles(e.dataTransfer.files);});
$('clear-queue').onclick=()=>{queue=[];renderQueue();};$('send').onclick=()=>{try{offerFiles();}catch(e){fail(e.message);}};
$('accept').onclick=()=>{try{acceptIncoming();}catch(e){fail(e.message);}};$('reject').onclick=declineIncoming;
$('cancel-transfer').onclick=()=>{try{if(active())sendControl({t:'cancel',id:(tx||rx||pending)?.id});}catch{}disconnect('Transfer cancelled. Completed files remain in the inbox; reconnect to start again.');};
$('clear-received').onclick=()=>{if(!inbox.length||!confirm('Clear received files? Save each file to your device first. This cannot be undone.'))return;inbox.forEach(f=>URL.revokeObjectURL(f.url));inbox=[];renderInbox();};
window.addEventListener('pagehide',e=>{if(e.persisted){disconnect('Page was restored; reconnect to resume.');return;}stopScanner();try{peer?.destroy();pc?.close();}catch{};inbox.forEach(f=>URL.revokeObjectURL(f.url));});
window.addEventListener('pageshow',e=>{if(e.persisted){renderQueue();renderInbox();publishLifecycle(true);}});
let hash=new URLSearchParams(location.hash.slice(1)), hint=cleanCode(hash.get('pair')||'');if(isCode(hint)){$('peer-code').value=hint;say('Invitation ready. Tap Connect to pair with the receiver.','waiting');}
if(!window.RTCPeerConnection){say('WebRTC is unavailable. Open this tool in a modern browser.','error');}
renderQueue();renderInbox();syncButtons();
})();
