'use strict';
(()=>{
const $=id=>document.getElementById(id), base=new URL('./',location.href), origin=location.origin;
const toolRows=[
 ['Studio Pro','✦','studio-suite.html','Media and creative work'],['Work Studio','▧','../Pocket-Studio/','Documents · sheets · slides'],['Public Services','◉','public-services.html','Government help & official links'],['CINI FX Drop','⇄','cinifx-drop.html','Nearby browser file sharing'],['Essentials','⊞','essentials.html','Everyday tools'],['Student Offers','▣','../cinifx-student-offers/','Verified education offers'],['Media Editor','▶','studio-media.html','Media timelines'],['Chroma Key','◈','studio-keyer.html','Green / blue screen'],['Roto Studio','✎','studio-roto.html','Keyframed masks'],['Color Grade','◐','studio-grade.html','Local grading'],['Captions','CC','studio-captions.html','Local subtitle workspace'],['3D Studio','◇','studio-3d.html','3D workspace'],['Graphics','✧','studio-editor.html','Graphics editor'],['Planner','☷','creator-planner.html','Creative project planner'],['Drive Save','☁','drive-save.html','Optional file saving'],['AI Tools','✳','ai.html','AI directory'],['Repos','⌘','repos.html','Open-source directory'],['Learning','▤','learning.html','Learning resources'],['Arcade','◎','arcade.html','CINI DASH'],['Portfolio','◉','portfolio.html','CINI FX creator'],['App Downloads','↓','fx-browser-downloads.html','Windows / Linux / Android'],
 ['Cinema Lab','▁','cinema-lab.html','Experimental local creative tools'],['Media Fix','◐','media-fix-lab.html','Local media fixes'],['Creator Workbench','▦','creator-workbench.html','Planning workspace'],['Presets & Templates','▧','studio-library.html','Creative assets'],['Agent Relay','⇆','../Agent-Relay/','Local developer tools']
];
const siblingNames=['Pocket-Studio','cinifx-student-offers','Agent-Relay'];
const allowed=new Set(toolRows.map(x=>new URL(x[2],base).pathname).concat(['home.html','neon-atlas.html','universe.html','studio.html'].map(x=>new URL(x,base).pathname)));
const siblingBases=siblingNames.map(n=>new URL('../'+n+'/',base).pathname);
const MAX=6;let seq=0,active=null,tabs=[],category='all',tamil=false,bookmarks=[],allTools=false,allServices=false;
const serviceCats={all:['All services','அனைத்து சேவைகள்'],ration:['Ration cards','குடும்ப அட்டை'],jobs:['Jobs','அரசு வேலை'],documents:['Certificates','சான்றிதழ்கள்'],identity:['Identity','அடையாளம்'],land:['Land records','நில ஆவணங்கள்'],utilities:['Bills & utilities','கட்டணங்கள்'],education:['Education & schemes','கல்வி திட்டங்கள்'],travel:['Travel','பயணம்'],help:['Public help','பொது உதவி']};
function node(tag,txt,klass){let e=document.createElement(tag);if(txt!==undefined)e.textContent=txt;if(klass)e.className=klass;return e}
function say(t,url){$('status').replaceChildren(document.createTextNode(t));if(url){let a=node('a',' Open separately ↗');a.href=url;a.target='_blank';a.rel='noopener noreferrer';$('status').append(a)}}
function safe(v){try{let u=new URL(v,base);if(!['http:','https:'].includes(u.protocol)||u.username||u.password)return null;return u}catch{return null}}
function internal(u){if(!u||u.origin!==origin)return null;if(u.pathname===base.pathname||u.pathname===base.pathname+'index.html'){let q=u.searchParams.get('view');if(q){let nested=safe(q);if(!nested||nested.pathname===base.pathname||nested.pathname===base.pathname+'index.html')return null;return internal(nested)}return new URL('home.html'+u.hash,base)}if(allowed.has(u.pathname)||siblingBases.some(b=>u.pathname===b||u.pathname.startsWith(b)&&u.pathname.endsWith('.html')))return u;return null}
function resolve(s){let t=String(s||'').trim().slice(0,2048);if(!t)return null;if(/[\u0000-\u001f\u007f]/.test(t))return null;let row=toolRows.find(r=>r[0].toLowerCase()===t.toLowerCase());if(row)return safe(row[2]);if(t.startsWith('/')||t.startsWith('./')||t.startsWith('../')){return safe(t)}if(/^[a-z][a-z0-9+.-]*:/i.test(t))return safe(t);if(/^(?:[a-z0-9-]+\.)+[a-z]{2,}(?::\d+)?(?:[/?#].*)?$/i.test(t))return safe('https://'+t);return safe('https://duckduckgo.com/?q='+encodeURIComponent(t))}
function titleFor(u){if(!u)return 'New tab';const r=toolRows.find(x=>new URL(x[2],base).pathname===u.pathname);if(u.pathname===new URL('public-services.html',base).pathname&&u.searchParams.has('service')){let n=Number(u.searchParams.get('service'));if(Number.isInteger(n)&&PS_SERVICES[n])return PS_SERVICES[n].name}return r?r[0]:(u.pathname.split('/').pop()||'Workspace').replace('.html','')}
function visible(){return tabs.find(t=>t.id===active)}
function renderTabs(){const root=$('tabs');root.replaceChildren();tabs.forEach(t=>{let wrap=node('div',undefined,'tab'+(t.id===active?' active':'')),sel=node('button',t.title);sel.type='button';sel.setAttribute('role','tab');sel.setAttribute('aria-selected',String(t.id===active));sel.title=t.title;sel.onclick=()=>select(t.id);let close=node('button','×','close');close.type='button';close.setAttribute('aria-label','Close '+t.title);close.onclick=()=>closeTab(t.id);wrap.append(sel,close);root.append(wrap)});$('add-tab').disabled=tabs.length>=MAX;root.querySelector('.active')?.scrollIntoView({block:'nearest',inline:'nearest'})}
function render(){let t=visible();if(!t)return;renderTabs();$('address').value=t.url||'';$('start').hidden=!!t.url;$('frames').hidden=!t.url;tabs.forEach(x=>{if(x.frame)x.frame.hidden=x.id!==active||!x.url||x.external;if(x.remote)x.remote.hidden=x.id!==active||!x.url||!x.external});$('back').disabled=t.pos<=0;$('forward').disabled=t.pos>=t.history.length-1;$('reload').disabled=!t.url;$('expand').disabled=!t.url}
function makeFrame(t){let f=node('iframe');f.title=t.title;f.referrerPolicy='strict-origin-when-cross-origin';f.setAttribute('allow','camera; microphone; clipboard-read; clipboard-write; fullscreen; display-capture; web-share; autoplay');f.setAttribute('allowfullscreen','');f.hidden=true;t.frame=f;$('frames').append(f);
 f.addEventListener('load',()=>{let doc;try{doc=f.contentDocument;let u=internal(safe(f.contentWindow.location.href));if(u&&t.url&&u.href!==t.url){t.history.splice(t.pos+1);t.history.push(u.href);t.pos=t.history.length-1;t.url=u.href;t.title=titleFor(u)}if(t.id===active)render()}catch{}
 try{if(doc){bindNestedFeedback(doc);bindLinks(doc,t)}}catch{}
 if(t.id===active)say('Workspace ready · '+t.title);
 });
 return f}
// External embeds are optional previews, never a proxy or a replacement for a browser's trusted address bar.
function isDownload(u){return !!u&&(/\.(?:zip|apk|exe|msi|dmg|pkg|deb|pdf|rar|7z|tar|gz|docx|xlsx|pptx)$/i.test(u.pathname)||u.hostname==='raw.githubusercontent.com'||u.pathname.includes('/releases/download/'))}
function directOnly(u){if(!u)return true;const host=u.hostname.toLowerCase(), path=u.pathname.toLowerCase();
 return u.protocol!=='https:'||u.origin===origin||/^(?:www\.)?(?:duckduckgo\.com|bing\.com|google\.(?:com|co\.in|in|co\.uk))$/.test(host)||/^(localhost|\[.*\]|[\d.]+)$/i.test(host)||!host.includes('.')||
 /(?:^|\.)(gov\.in|nic\.in|gov|mil|ac\.in)$/.test(host)||
 /(?:^|[.-])(bank|banking|payment|payments|pay|upi|accounts|auth|login|signin|passport)(?:[.-]|$)/.test(host)||
 /(?:login|sign[-_]?in|oauth|checkout|payment|password|authenticate|otp|verify)/.test(path)||
 isDownload(u);
}
function searchQuery(u){
 if(!u)return null;let host=u.hostname.toLowerCase().replace(/^www\./,'');
 if(host!=='duckduckgo.com'&&host!=='bing.com'&&!/^google\.(?:com|co\.in|in|co\.uk)$/.test(host))return null;
 let q=u.searchParams.get('q');return q&&q.trim()?q.trim().slice(0,300):null
}
function searchLink(engine,q){
 let u=new URL(engine==='google'?'https://www.google.com/search':engine==='bing'?'https://www.bing.com/search':'https://duckduckgo.com/');
 u.searchParams.set('q',q);let a=node('a',engine==='google'?'Search Google ↗':engine==='bing'?'Search Bing ↗':'Search DuckDuckGo ↗','secondary search-link');
 a.href=u.href;a.target='_blank';a.rel='noopener noreferrer';return a
}
function makeSearch(t,u,q){
 let panel=node('section',undefined,'remote-panel search-panel');panel.setAttribute('aria-label','FX Browser search');
 let scroll=node('div',undefined,'search-scroll'), hero=node('div',undefined,'search-hero');
 hero.append(node('p','FX BROWSER · SEARCH','eyebrow'),node('h2','Results for “'+q+'”'),node('p','Search engines restrict website embedding. Choose a CINI FX result, get Wikipedia article results, or open the full web search on the original search engine.','search-copy'));
 let links=node('div',undefined,'search-links');for(let engine of ['google','duckduckgo','bing'])links.append(searchLink(engine,q));hero.append(links);scroll.append(hero);
 let local=node('section',undefined,'search-section');local.append(node('h3','CINI FX workspace & government guides'));
 let all=toolRows.map(r=>({name:r[0],desc:r[3],path:r[2]})).concat(PS_SERVICES.map((r,i)=>({name:r.name+' · '+r.ta,desc:r.agency+' · '+r.detail,path:'public-services.html?service='+i})));
 let tokens=q.toLowerCase().split(/\s+/).filter(Boolean),matches=all.filter(x=>tokens.every(k=>(x.name+' '+x.desc).toLowerCase().includes(k))).slice(0,12);
 if(matches.length){matches.forEach(x=>{let b=node('button',undefined,'search-result');b.type='button';b.append(node('strong',x.name),node('span',x.desc));b.onclick=()=>newTool(x.path);local.append(b)})}
 else local.append(node('p','No matching CINI FX tools or guides. Full web search is available above.','fine'));
 scroll.append(local);
 let wiki=node('section',undefined,'search-section');wiki.append(node('h3','Wikipedia · article search'),node('p','Optional: send this search query to Wikipedia for public article titles. No login or CINI FX backend; this is not a full-web search.','fine'));
 let actions=node('div',undefined,'wiki-actions'), lang=node('select');lang.setAttribute('aria-label','Wikipedia language');for(let [v,l] of [['en','English'],['ta','தமிழ்']]){let o=node('option',l);o.value=v;lang.append(o)}lang.value=/[\u0B80-\u0BFF]/.test(q)?'ta':'en';
 let b=node('button','Find Wikipedia articles','primary');b.type='button';actions.append(lang,b);wiki.append(actions);let result=node('div',undefined,'wiki-results');result.setAttribute('aria-live','polite');wiki.append(result);scroll.append(wiki);
 b.onclick=async()=>{b.disabled=true;result.replaceChildren(node('p','Searching Wikipedia…','fine'));let ctrl=new AbortController(),timer=setTimeout(()=>ctrl.abort(),10000);
  try{let langCode=lang.value==='ta'?'ta':'en',api=new URL('https://'+langCode+'.wikipedia.org/w/api.php');api.search=new URLSearchParams({action:'query',list:'search',srsearch:q,srlimit:'8',srprop:'',format:'json',origin:'*'}).toString();
   let res=await fetch(api.href,{credentials:'omit',referrerPolicy:'no-referrer',signal:ctrl.signal});if(!res.ok)throw Error('Unavailable');let data=await res.json(),rows=Array.isArray(data?.query?.search)?data.query.search.slice(0,8):[];result.replaceChildren();
   for(let row of rows){if(!Number.isSafeInteger(row.pageid)||typeof row.title!=='string')continue;let link=node('button',undefined,'search-result');link.type='button';link.append(node('strong',row.title),node('span','Wikipedia · '+(langCode==='ta'?'தமிழ்':'English')+' · open article'));link.onclick=()=>newExternal(new URL('https://'+langCode+'.wikipedia.org/?curid='+row.pageid));result.append(link)}
   if(!result.children.length)result.append(node('p','No matching Wikipedia articles. Try another query or search engine.','fine'));
  }catch{result.replaceChildren(node('p','Wikipedia search is currently unavailable. Use the original search links above.','fine'))}finally{clearTimeout(timer);b.disabled=false}
 };
 panel.append(scroll);panel.hidden=true;t.remote=panel;$('frames').append(panel);
}
function makeRemote(t,u){
 let q=searchQuery(u);if(q){makeSearch(t,u,q);return}

 let panel=node('section',undefined,'remote-panel');panel.setAttribute('aria-label','External website preview');
 let bar=node('div',undefined,'remote-bar'), info=node('div',undefined,'remote-info'), tag=node('span',directOnly(u)?'OFFICIAL / SEPARATE WEBSITE':'EXTERNAL WEBSITE PREVIEW','remote-tag');
 let host=node('strong',u.hostname);host.title=u.href;
 let note=node('small',directOnly(u)?'Open the original site for secure access, forms or downloads.':'Some websites block embedded previews. This is the requested address, not a verified live browser address. Do not enter passwords, OTPs or payment information.');
 info.append(tag,host,note);
 let a=node('a','Open original site ↗','primary remote-open');a.href=u.href;a.target='_blank';a.rel='noopener noreferrer';bar.append(info,a);panel.append(bar);
 if(directOnly(u)){
  let card=node('div',undefined,'remote-card');card.append(node('div','↗','remote-mark'),node('h2','Continue on the original website'),node('p','This address needs a separate browser tab for a secure session or download. The FX Browser tab stays here so you can return to your CINI FX tools.'));let link=node('a','Open '+u.hostname+' ↗','primary');link.href=u.href;link.target='_blank';link.rel='noopener noreferrer';card.append(link);panel.append(card);
 }else{
  let hint=node('div','If the preview is blank or says refused to connect, tap Open original site. Forms and popups are disabled in this preview.','remote-hint');panel.append(hint);
  let f=node('iframe');f.title='External preview of '+u.hostname;f.setAttribute('sandbox','allow-scripts allow-same-origin');f.referrerPolicy='no-referrer';f.setAttribute('allow',"camera 'none'; microphone 'none'; geolocation 'none'; payment 'none'");f.src=u.href;panel.append(f);t.remoteFrame=f;
  // Never read or claim successful loading of a cross-origin iframe. The host controls embedding.
 }
 panel.hidden=true;t.remote=panel;$('frames').append(panel);
}
function removeRemote(t){t.remote?.remove();t.remote=null;t.remoteFrame=null}
function showRemote(t,u,record){if(!u)return;let url=u.href;if(t.external&&t.url===url&&t.remote)return;
 if(record){t.history.splice(t.pos+1);t.history.push(url);t.pos=t.history.length-1}
 removeRemote(t);t.frame?.remove();t.frame=null;t.url=url;let q=searchQuery(u);t.title=q?'Search · '+q.slice(0,50):u.hostname;t.external=true;makeRemote(t,u);render();say(q?'Search workspace · choose a result or original engine.':directOnly(u)?'Separate site · '+u.hostname:'External preview · '+u.hostname+' · original website available.',u.href);
}
function newExternal(u){if(!u)return;let owned=internal(u);if(owned){newTool(owned.href);return}let existing=tabs.find(t=>t.external&&t.url===u.href);if(existing){select(existing.id);return}let t=visible();if(t&&!t.url){showRemote(t,u,true);return}if(!create())return;showRemote(visible(),u,true)}
function bindLinks(doc,t){doc.addEventListener('click',ev=>{if(ev.defaultPrevented||ev.button!==0||ev.metaKey||ev.ctrlKey||ev.shiftKey||ev.altKey)return;const a=ev.target?.closest?.('a[href]');if(!a||a.hasAttribute('download')||a.getAttribute('href')?.startsWith('#'))return;let u;try{u=new URL(a.href,doc.location.href)}catch{return}if(u.protocol==='blob:'||u.protocol==='mailto:'||u.protocol==='tel:')return;let owned=internal(u);if(owned){if(a.target==='_blank'){ev.preventDefault();newTool(owned.href);return}if(owned.pathname===internal(safe(t.url))?.pathname&&owned.search===internal(safe(t.url))?.search&&owned.hash)return;ev.preventDefault();go(t,owned,true);return}if(['http:','https:'].includes(u.protocol)){if(isDownload(u)){// Keep actual file downloads functional.
  if(a.target==='_blank')return;ev.preventDefault();openExternal(u);return
 }ev.preventDefault();newExternal(u)}else ev.preventDefault()},true)}
function select(id){active=id;render();let t=visible();say(t.url?(t.external?'External tab · '+t.title:'Workspace · '+t.title):'New tab · choose a tool or search.',t.external?t.url:null)}
function create(u){if(tabs.length>=MAX){say('Six tabs are open. Close a tab before opening another.');return false}let t={id:++seq,title:'New tab',url:'',history:[''],pos:0,frame:null,external:false,remote:null,remoteFrame:null};tabs.push(t);select(t.id);if(u)go(t,u,true);return true}
function closeTab(id){let i=tabs.findIndex(t=>t.id===id);if(i<0)return;let t=tabs[i];if(t.url&&!confirm('Close '+t.title+'? Save any unsaved work first.'))return;t.frame?.remove();removeRemote(t);tabs.splice(i,1);if(!tabs.length){create();return}if(active===id)active=tabs[Math.max(0,i-1)].id;render()}
function go(t,u,record){let owned=internal(u);if(!owned){if(u)showRemote(t,u,record);return}removeRemote(t);t.external=false;let url=owned.href;if(t.url===url)return;if(record){t.history.splice(t.pos+1);t.history.push(url);t.pos=t.history.length-1}t.url=url;t.title=titleFor(owned);let f=t.frame||makeFrame(t);f.title=t.title;f.src=url;render();say('Opening '+t.title+'…')}
function historyMove(d){let t=visible(),p=t.pos+d;if(p<0||p>=t.history.length)return;t.pos=p;let url=t.history[p];t.url='';if(url){let u=safe(url);if(u)go(t,u,false)}else{t.title='New tab';t.external=false;removeRemote(t);render();say('New tab')}};
function home(){let t=visible();if(!t.url)return;t.history.splice(t.pos+1);t.history.push('');t.pos=t.history.length-1;t.url='';t.title='New tab';t.external=false;removeRemote(t);render();say('New tab · Back returns to the previous route (may reload).')}
function openExternal(u){if(!u||!['http:','https:'].includes(u.protocol)||u.username||u.password)return;let a=node('a');a.href=u.href;a.target='_blank';a.rel='noopener noreferrer';document.body.append(a);a.click();a.remove();say('Opened in your browser. Official sites keep their own security and UI.',u.href)}
function newTool(path){let u=internal(safe(path));if(!u)return;let existing=tabs.find(x=>x.url===u.href);if(existing){select(existing.id);return}if(!visible().url)go(visible(),u,true);else create(u)}
$('add-tab').onclick=()=>create();$('back').onclick=()=>historyMove(-1);$('forward').onclick=()=>historyMove(1);$('home').onclick=home;$('reload').onclick=()=>{let t=visible();if(t.url&&confirm('Reload '+t.title+'? Save any unsaved work first.')){if(t.external){let u=safe(t.url);removeRemote(t);makeRemote(t,u);render();say('External preview refreshed.',t.url)}else if(t.frame)t.frame.src=t.url}};$('expand').onclick=()=>{let u=safe(visible().url);if(u)openExternal(u)};
$('address-form').onsubmit=e=>{e.preventDefault();let u=resolve($('address').value);if(!u){say('Enter a website or search words. Only HTTP/HTTPS links are supported.');return}$('address').blur();if(internal(u))go(visible(),u,true);else newExternal(u)};
document.addEventListener('click',e=>{let b=e.target.closest?.('[data-tool]');if(b)newTool(b.dataset.tool);else if(e.target.closest?.('[data-category]'))home()});
$('downloads').onclick=()=>newTool('fx-browser-downloads.html');
function renderTools(){const r=$('tool-grid');r.replaceChildren();(allTools?toolRows:toolRows.slice(0,8)).forEach(([name,icon,path,sub])=>{let b=node('button',undefined,'tool');b.type='button';b.dataset.tool=path;b.append(node('span',icon,'icon'),node('strong',name),node('small',sub));r.append(b)});$('show-tools').textContent=allTools?'Show fewer':'All '+toolRows.length+' tools'}
$('show-tools').onclick=()=>{allTools=!allTools;renderTools()};
function serviceTitle(s){return tamil?(s.ta||s.name):s.name}
function renderFilters(){const r=$('service-filters');r.replaceChildren();Object.entries(serviceCats).forEach(([k,v])=>{let b=node('button',v[tamil?1:0]);b.type='button';b.setAttribute('aria-pressed',String(category===k));b.onclick=()=>{category=k;allServices=false;renderFilters();renderServices()};r.append(b)})}
function renderServices(){let txt=$('service-query').value.trim().toLowerCase();let r=$('service-grid');r.replaceChildren();let matches=PS_SERVICES.map((s,i)=>({s,i})).filter(({s})=>(category==='all'||s.cat===category)&&(!txt||[s.name,s.ta,s.agency,s.detail,serviceCats[s.cat]?.join(' ')].join(' ').toLowerCase().includes(txt)));(allServices||txt?matches:matches.slice(0,8)).forEach(({s,i})=>{let b=node('button',undefined,'service');b.type='button';b.setAttribute('aria-label','Open '+s.name+' guide');b.onclick=()=>newTool('public-services.html?service='+i+(tamil?'&lang=ta':''));b.append(node('span',(serviceCats[s.cat]||['Public service','அரசு சேவை'])[tamil?1:0],'label'),node('strong',serviceTitle(s)),node('small',tamil?s.name:s.ta),node('small',s.agency));r.append(b)});if(!r.children.length)r.append(node('p','No matching services. Try another search.','empty'));$('show-services').hidden=!!txt||matches.length<=8;$('show-services').textContent=allServices?'Show fewer':(tamil?'அனைத்தும் பார்க்க ':'Show all ')+matches.length+' services'}
$('show-services').onclick=()=>{allServices=!allServices;renderServices()};
$('service-query').oninput=()=>{allServices=false;renderServices()};$('language').onclick=()=>{tamil=!tamil;$('language').textContent=tamil?'English':'தமிழ்';$('language').setAttribute('aria-pressed',String(tamil));$('service-query').placeholder=tamil?'குடும்ப அட்டை, TNPSC, மின்சாரம்…':'Search 33 services: ration card, TNPSC, TNEB…';renderFilters();renderServices()};
const KEY='cinifx-fx-browser-web-bookmarks-v1';try{let b=JSON.parse(localStorage.getItem(KEY)||'[]');if(Array.isArray(b))bookmarks=b.filter(x=>typeof x==='string'&&safe(x)?.href===x).slice(0,30)}catch{}
function saveBookmarks(){try{localStorage.setItem(KEY,JSON.stringify(bookmarks))}catch{say('Bookmarks are session-only on this browser.')}}
function renderBookmarks(){let root=$('bookmarks');root.replaceChildren();if(!bookmarks.length){root.append(node('p','No saved sites. Enter a URL in the address bar and tap ☆.','empty'));return}bookmarks.forEach((url,i)=>{let r=node('div',undefined,'bookmark'),b=node('button',safe(url).hostname+' · '+safe(url).pathname),del=node('button','Remove');b.onclick=()=>{let u=internal(safe(url));if(u)newTool(u.href);else newExternal(safe(url))};del.onclick=()=>{bookmarks.splice(i,1);saveBookmarks();renderBookmarks()};r.append(b,del);root.append(r)})}
$('star').onclick=()=>{let raw=$('address').value.trim();if(!raw||(!/^https?:\/\//i.test(raw)&&!/^[\w-]+(?:\.[\w-]+)+(?:[:/?#].*)?$/.test(raw))){say('Enter a website address to save a bookmark.');return}let u=resolve(raw);if(!u){say('Only valid HTTP/HTTPS URLs can be saved.');return}if(bookmarks.includes(u.href)){say('Already bookmarked.');return}if(bookmarks.length>=30){say('30 bookmarks maximum. Remove one first.');return}bookmarks.unshift(u.href);saveBookmarks();renderBookmarks();say('Bookmark saved on this device.')};$('clear-bookmarks').onclick=()=>{if(bookmarks.length&&confirm('Clear saved FX Browser bookmarks?')){bookmarks=[];saveBookmarks();renderBookmarks()}};
const FB='cinifx-feedback-v2';let prefs={sound:false,touch:false},audio=new WeakMap(),bound=new WeakSet(),last=0;
function readPrefs(){try{let p=JSON.parse(localStorage.getItem(FB)||'{}');return{sound:p.sound===true,touch:p.touch===true}}catch{return prefs}}
function vibrateSupported(w){return typeof w.navigator.vibrate==='function'}
function cue(doc,e){if(!e.isTrusted||doc.hidden||performance.now()-last<80)return;last=performance.now();let p=readPrefs(),w=doc.defaultView;if(!w)return;if(p.touch&&vibrateSupported(w)&&e.pointerType==='touch'){try{w.navigator.vibrate(10)}catch{}}if(p.sound){try{let a=audio.get(doc);if(!a){let C=w.AudioContext||w.webkitAudioContext;if(!C)return;a=new C();audio.set(doc,a)}const play=()=>{if(a.state!=='running')return;let b=a.createBuffer(1,Math.round(a.sampleRate*.025),a.sampleRate),d=b.getChannelData(0);for(let i=0;i<d.length;i++){let x=i/d.length;d[i]=(Math.random()*2-1)*Math.exp(-x*9)*Math.min(x*12,1)*.12}let s=a.createBufferSource();s.buffer=b;s.connect(a.destination);s.start()};if(a.state==='suspended')a.resume().then(play).catch(()=>{});else play()}catch{}}}
function bindNestedFeedback(doc){if(bound.has(doc))return;bound.add(doc);doc.addEventListener('click',e=>{if(e.target?.closest?.('button,a[href],[role=button],[role=tab],summary,input[type=checkbox]'))cue(doc,e)},true)}
try{if(window.parent===window||!window.parent.document.getElementById('feedback-toggle'))bindNestedFeedback(document)}catch{bindNestedFeedback(document)}
$('feedback').onclick=()=>{prefs=readPrefs();$('sound').checked=prefs.sound;$('touch').checked=prefs.touch;$('touch').disabled=!vibrateSupported(window);$('feedback-info').textContent=vibrateSupported(window)?'On compatible devices only.':'iPhone usually does not support website vibration. Optional sound is available.';$('feedback-dialog').showModal()};
for(const id of ['sound','touch'])$(id).onchange=()=>{prefs={sound:$('sound').checked,touch:$('touch').checked};try{localStorage.setItem(FB,JSON.stringify(prefs))}catch{}};$('feedback-close').onclick=()=>$('feedback-dialog').close();
renderTools();renderFilters();renderServices();renderBookmarks();create();
})();
