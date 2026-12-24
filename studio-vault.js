/* Shared, origin-local creative assets. No uploads without a deliberate Drive action. */
(()=>{'use strict';
const DB='cinifx-creative-vault-v1', TABLE='files';let dbp;
function db(){return dbp ||= new Promise((resolve,reject)=>{let r=indexedDB.open(DB,1);r.onupgradeneeded=()=>r.result.createObjectStore(TABLE,{keyPath:'id'});r.onsuccess=()=>resolve(r.result);r.onerror=()=>reject(r.error);});}
async function transact(mode,fn){const d=await db();return new Promise((resolve,reject)=>{let t=d.transaction(TABLE,mode),req=fn(t.objectStore(TABLE));t.oncomplete=()=>resolve(req.result);t.onabort=()=>reject(t.error||new Error('Storage operation cancelled'));t.onerror=()=>reject(t.error||req.error);});}
async function save(file){if(!(file instanceof Blob))throw new Error('Select a valid local file');let name=file.name||'Untitled asset';if(/\.(apk|exe|msi|bat|cmd|ps1|sh|dll|dmg|app|js|html?)$/i.test(name))throw new Error('Executable files cannot be installed or run in Studio.');let id=crypto.randomUUID?crypto.randomUUID():Date.now()+'-'+Math.random().toString(36).slice(2);let item={id,name,type:file.type||'application/octet-stream',size:file.size,created:Date.now(),blob:file};await transact('readwrite',s=>s.put(item));return id;}
async function list(){let all=await transact('readonly',s=>s.getAll());return all.sort((a,b)=>b.created-a.created);}
const get=id=>transact('readonly',s=>s.get(id));const remove=id=>transact('readwrite',s=>s.delete(id));
const asFile=item=>new File([item.blob],item.name,{type:item.type,lastModified:item.created});
function download(file){let url=URL.createObjectURL(file),a=document.createElement('a');a.href=url;a.download=file.name||'asset';a.click();setTimeout(()=>URL.revokeObjectURL(url),3000);}
const sfx=()=>window.CINI_STUDIO_SFX||[];
function sfxFile(item){let bytes=Uint8Array.from(atob(item.base64),x=>x.charCodeAt(0));return new File([bytes],item.name,{type:'audio/mpeg'});}
function accepts(item,accept){if(!accept||accept==='*/*')return true;return accept.split(',').some(t=>{t=t.trim();return t.startsWith('.')?item.name.toLowerCase().endsWith(t.toLowerCase()):t.endsWith('/*')?item.type.startsWith(t.slice(0,-1)):item.type===t;});}
function pick({accept='*/*'}={}){return new Promise(async(resolve)=>{let d=document.createElement('dialog');d.setAttribute('aria-label','Choose Studio asset');d.style.cssText='width:min(560px,92vw);max-height:82vh;border:1px solid #33445c;border-radius:20px;background:#121924;color:#e7f0ff;padding:22px;box-shadow:0 25px 100px #0009;font:14px system-ui';let h=document.createElement('h2');h.textContent='Asset Vault';h.style.margin='0 0 8px';d.append(h);let detail=document.createElement('p');detail.textContent='Choose a saved file, a built-in sound effect, or import from this device.';d.append(detail);
let close=document.createElement('button');close.textContent='Cancel';close.style.cssText=buttonCss;close.onclick=()=>d.close();let upload=document.createElement('input');upload.type='file';upload.accept=accept;upload.style.display='none';let importBtn=document.createElement('button');importBtn.textContent='Import file';importBtn.style.cssText=buttonCss+'background:#0878ed;color:white';importBtn.onclick=()=>upload.click();d.append(importBtn,close,upload);
let result=null;const finish=f=>{result=f;d.close();};upload.onchange=()=>{if(upload.files[0])finish(upload.files[0]);};
let box=document.createElement('div');box.style.cssText='display:grid;gap:8px;margin-top:15px';d.append(box);
const row=(label,meta,action)=>{let b=document.createElement('button');b.style.cssText=buttonCss+'text-align:left;width:100%;display:flex;justify-content:space-between;gap:10px';let x=document.createElement('span'),y=document.createElement('small');x.textContent=label;y.textContent=meta;y.style.color='#9bb3d1';b.append(x,y);b.onclick=action;box.append(b);};
d.addEventListener('close',()=>{d.remove();resolve(result);},{once:true});document.body.append(d);d.showModal();
try{let files=await list();for(let f of files.filter(f=>accepts(f,accept)))row(f.name,Math.round(f.size/1024)+' KB',()=>finish(asFile(f)));if(accept.includes('audio')||accept==='*/*'){for(let a of sfx())row(a.name,'CC0 SFX',()=>finish(sfxFile(a)));}if(!box.children.length)box.textContent='No compatible files saved. Import a file above.';}catch(e){box.textContent='Vault unavailable; you can still import files directly.';}
});}
const buttonCss='border:1px solid #435772;border-radius:10px;background:#202d40;color:#eef4ff;padding:11px 15px;margin:3px;cursor:pointer;font:600 13px system-ui;';
window.CiniVault={save,list,get,remove,asFile,download,pick,sfx,sfxFile,accepts};
})();
