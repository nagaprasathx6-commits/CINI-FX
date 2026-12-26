'use strict';
(()=>{
const form=document.querySelector('.web-search'), q=document.getElementById('query'), engine=document.getElementById('web-engine'), status=document.getElementById('web-status'), list=document.getElementById('web-bookmarks'), bookmark=document.getElementById('bookmark-add'), clear=document.getElementById('bookmark-clear');
if(!form||!q||!list)return;
const KEY='cinifx-fx-browser-web-bookmarks-v1';
let items=[];
function cleanURL(input,allowSearch){
 const t=String(input||'').trim().slice(0,2048);
 if(!t)return null;
 if(/[\u0000-\u001f\u007f]/.test(t))return null;
 let raw=t;
 if(!/^[a-z][a-z0-9+.-]*:/i.test(raw)){
  if(!/\s/.test(raw)&&/^(?:[a-z0-9-]+\.)+[a-z]{2,}(?::\d+)?(?:[/?#]|$)/i.test(raw))raw='https://'+raw;
  else if(/^\d{1,3}(?:\.\d{1,3}){3}(?::\d+)?(?:[/?#]|$)/.test(raw))raw='http://'+raw;
  else return allowSearch?(engine.value==='google'?'https://www.google.com/search?q=':'https://duckduckgo.com/?q=')+encodeURIComponent(t):null;
 }
 try{let u=new URL(raw);if(!['http:','https:'].includes(u.protocol)||u.username||u.password)return null;return u.href}catch{return null}
}
try{const arr=JSON.parse(localStorage.getItem(KEY)||'[]');if(Array.isArray(arr))items=arr.filter(x=>typeof x==='string'&&cleanURL(x,false)===x).slice(0,30)}catch{}
function save(){try{localStorage.setItem(KEY,JSON.stringify(items))}catch{status.textContent='Browser storage unavailable. Bookmarks stay only until page closes.'}}
function draw(){
 list.replaceChildren();
 if(!items.length){const p=document.createElement('p');p.className='fine';p.textContent='No saved sites. Type a website URL and tap Save bookmark.';list.append(p);return}
 items.forEach((url,i)=>{const row=document.createElement('div');row.className='bookmark-row';const a=document.createElement('a');a.href=url;a.target='_blank';a.rel='noopener noreferrer';a.textContent=new URL(url).hostname;const small=document.createElement('small');small.textContent=url;const wrap=document.createElement('span');wrap.append(a,small);const b=document.createElement('button');b.type='button';b.textContent='Remove';b.addEventListener('click',()=>{items.splice(i,1);save();draw()});row.append(wrap,b);list.append(row)})
}
form.addEventListener('submit',ev=>{
 ev.preventDefault();
 const url=cleanURL(q.value,true);
 if(!url){status.textContent='Enter an HTTP/HTTPS website or search words.';return}
 const link=document.createElement('a');link.href=url;link.target='_blank';link.rel='noopener noreferrer';document.body.append(link);link.click();link.remove();
 status.replaceChildren(document.createTextNode('Opened in your browser. If a new tab did not open, '));
 const fallback=document.createElement('a');fallback.href=url;fallback.target='_blank';fallback.rel='noopener noreferrer';fallback.textContent='tap here';status.append(fallback,document.createTextNode('.'));
});
bookmark.addEventListener('click',()=>{
 const u=cleanURL(q.value,false);
 if(!u){status.textContent='Enter a full website URL to save a bookmark.';return}
 if(items.includes(u)){status.textContent='Bookmark already saved.';return}
 if(items.length>=30){status.textContent='Remove a bookmark first (30 maximum).';return}
 items.unshift(u);save();draw();status.textContent='Bookmark saved on this device.';
});
clear.addEventListener('click',()=>{if(!items.length)return;if(window.confirm('Remove all FX Browser web bookmarks from this device?')){items=[];save();draw();status.textContent='Bookmarks cleared.'}});
draw();
})();
