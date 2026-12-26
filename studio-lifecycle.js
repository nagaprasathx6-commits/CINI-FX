/* Studio-local project lifecycle. No data is shared with parent; only status. */
(()=>{'use strict';
const sameOriginParent=()=>window.parent!==window && location.origin!=='null';
window.CiniStudioLifecycle=function(read,onVisibility){
 let attached=false,last='';
 function state(){let s=read();return {type:'cinifx:lifecycle',version:1,busy:!!s.busy,dirty:!!s.dirty,detail:String(s.detail||'').slice(0,140)}}
 function unload(e){e.preventDefault();e.returnValue='';}
 function update(force=false){let data=state(),risk=data.busy||data.dirty;
 if(risk&&!attached){window.addEventListener('beforeunload',unload);attached=true}
 if(!risk&&attached){window.removeEventListener('beforeunload',unload);attached=false}
 let key=JSON.stringify(data);if(sameOriginParent()&&(force||key!==last))window.parent.postMessage(data,location.origin);
 last=key;}
 window.addEventListener('message',e=>{if(e.source!==window.parent||e.origin!==location.origin||e.data?.version!==1)return;if(e.data.type==='cinifx:lifecycle-query')update(true);else if(e.data.type==='cinifx:visibility'&&typeof e.data.visible==='boolean')onVisibility?.(e.data.visible)});
 document.addEventListener('visibilitychange',()=>onVisibility?.(!document.hidden));
 update();return {update};
};
window.CiniStudioStore=function(name,table){
 let connection=null;
 const open=()=>connection ||= new Promise((resolve,reject)=>{
  let r=indexedDB.open(name,1);
  r.onupgradeneeded=()=>{if(!r.result.objectStoreNames.contains(table))r.result.createObjectStore(table)};
  r.onerror=()=>reject(r.error||Error('Storage unavailable'));
  r.onblocked=()=>reject(Error('Storage is blocked by another open tab'));
  r.onsuccess=()=>{r.result.onversionchange=()=>{r.result.close();connection=null};resolve(r.result)};
 }).catch(e=>{connection=null;throw e});
 async function read(){const db=await open();return new Promise((resolve,reject)=>{
  let tx=db.transaction(table),req=tx.objectStore(table).get('latest');
  tx.oncomplete=()=>resolve(req.result);tx.onabort=tx.onerror=()=>reject(tx.error||req.error||Error('Storage read failed'));
 })}
 async function write(value,expected){const db=await open();return new Promise((resolve,reject)=>{
  let tx=db.transaction(table,'readwrite'),store=tx.objectStore(table),req=store.get('latest'),conflict=false;
  req.onsuccess=()=>{let current=req.result?._revision||null;if(current!==expected){conflict=true;tx.abort();return}store.put(value,'latest')};
  tx.oncomplete=()=>resolve(value._revision);tx.onabort=tx.onerror=()=>reject(conflict?Error('Another tab saved a newer project. Download your work before re-opening.'):tx.error||Error('Local save failed'));
 })}
 return {read,write};
};
window.CiniStudioProbeVisual=async function(file,isVideo){
 const url=URL.createObjectURL(file);const media=isVideo?document.createElement('video'):new Image();
 try{await new Promise((resolve,reject)=>{let timer=setTimeout(()=>finish(Error('Media loading timed out.')),12000);
 function finish(error){clearTimeout(timer);media.onloadeddata=media.onload=media.onerror=null;error?reject(error):resolve()}
 media.onerror=()=>finish(Error('This browser could not decode the selected media.'));
 if(isVideo){media.preload='auto';media.muted=true;media.playsInline=true;media.onloadeddata=()=>finish()}
 else media.onload=()=>finish();
 media.src=url;
 });
 if(!(isVideo?media.videoWidth:media.naturalWidth))throw Error('Media has no visual frames.');
 }finally{if(isVideo){media.pause();media.removeAttribute('src');media.load()}URL.revokeObjectURL(url)}
};
})();

