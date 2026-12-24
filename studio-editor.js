(()=>{'use strict';
const $=s=>document.querySelector(s),$$=s=>[...document.querySelectorAll(s)],NS='http://www.w3.org/2000/svg',svg=$('#artboard'),scene=$('#scene'),selection=$('#selection'),holder=$('#canvas-holder'),viewport=$('#canvas-scroll');
const clamp=(n,a,b)=>Math.max(a,Math.min(b,n)),copy=x=>JSON.parse(JSON.stringify(x)),num=(v,f=0)=>Number.isFinite(Number(v))?Number(v):f;
const colors=['#0084fa','#d5eafa','#f4f6fb','#172a3c','#f9bf6a'];let serial=0,selected=null,zoom=null,drag=null,noticeTimer=0,playhead=0,motionPreview=false,motionRunning=false,motionRAF=0,motionStart=0,exporting=false;
const makeId=()=>Date.now().toString(36)+'-'+(++serial).toString(36);
const base=(type,x,y,w,h)=>({id:makeId(),type,name:type[0].toUpperCase()+type.slice(1),x,y,w,h,rotation:0,skew:0,opacity:100,fill:'#0084fa',stroke:'#ffffff',strokeWidth:0,radius:20,shadow:false,hidden:false,text:'Your idea',font:'Arial',fontSize:64,weight:'700',src:'',anim:'none',animDelay:0,animDuration:.8,ease:'out',brightness:100,contrast:100,saturation:100,grayscale:0,blur:0});
function starter(kind='social'){
 if(!['social','reel','slide'].includes(kind))return extraStarter(kind);
 const [w,h]=kind==='reel'?[1080,1920]:kind==='slide'?[1920,1080]:[1080,1080],isTall=kind==='reel';
 const layers=[],bg=kind==='social'?'#142431':kind==='reel'?'#201b29':'#e9e4da',accent=kind==='social'?'#51a8ff':kind==='reel'?'#f2a290':'#b2442c',ink=kind==='slide'?'#21262b':'#f4f5ef';
 function sh(type,x,y,ww,hh,p={}){const o=Object.assign(base(type,x*w,y*h,ww*w,hh*h),p);layers.push(o);return o;}
 function tx(x,y,ww,hh,text,size,p={}){return sh('text',x,y,ww,hh,{text,name:text.replace(/\n/g,' '),fontSize:Math.round(w*size),fill:ink,...p});}
 if(kind==='social'){
  sh('rect',.075,.06,.85,.004,{name:'Upper rule',fill:'#6a8ca9',radius:0});tx(.08,.09,.82,.05,'CINI FX / VOLUME 01',.027,{fill:'#a5c9e8',weight:'400',font:'Courier New'});
  // Four brushed, offset film frames, each independently editable.
  sh('rect',.53,.19,.36,.37,{name:'Film matte',fill:'#0d1a27',stroke:'#5e8ac0',strokeWidth:4,rotation:12,radius:3,shadow:true,anim:'slideL'});
  sh('rect',.44,.22,.36,.37,{name:'Film frame',fill:'#2c5b8b',stroke:'#8bbcf3',strokeWidth:3,rotation:-7,radius:3,shadow:true,anim:'pop'});
  sh('rect',.47,.25,.30,.22,{name:'Image field',fill:'#8ec6f4',rotation:-7,radius:2});
  sh('triangle',.54,.28,.20,.18,{name:'Play motif',fill:'#f0f5f1',rotation:90,anim:'zoom'});
  tx(.08,.48,.82,.26,'DESIGN IN\nMOTION.',.094,{anim:'slideU',animDelay:.25,animDuration:.85});
  sh('rect',.08,.82,.84,.003,{name:'Lower rule',fill:'#6a8ca9',radius:0});
  tx(.08,.86,.80,.08,'CREATE  /  PLAY  /  EXPERIMENT',.025,{fill:'#a5c9e8',weight:'400',font:'Courier New',anim:'fade',animDelay:.8});
 }else if(kind==='reel'){
  sh('rect',.055,.035,.89,.93,{name:'Editorial border',fill:bg,stroke:'#b49594',strokeWidth:3,radius:8});
  tx(.10,.07,.8,.045,'THE CREATIVE EDIT',.027,{fill:'#e6b8b3',font:'Courier New',weight:'400'});
  sh('ellipse',.16,.18,.68,.37,{name:'Sun disk',fill:'#f4a28f',anim:'pulse',animDuration:2});
  for(let i=0;i<5;i++)sh('rect',.10,.34+i*.034,.80,.008,{name:'Horizon band '+(i+1),fill:bg,radius:0,anim:'wipe',animDelay:i*.13});
  sh('triangle',.29,.22,.46,.31,{name:'Mountain silhouette',fill:'#614f67',rotation:180,anim:'slideU'});
  tx(.10,.59,.80,.17,'YOUR NEXT\nBIG IDEA.',.108,{font:'Arial',anim:'stagger',animDelay:.2,animDuration:1.4});
  sh('rect',.10,.84,.80,.002,{name:'Bottom rule',fill:'#e1b5b0',radius:0});
  tx(.10,.87,.8,.05,'CINI FX / CREATION',.03,{weight:'400',font:'Courier New',fill:'#e6b8b3',anim:'fade',animDelay:.8});
 }else{
  tx(.055,.085,.88,.08,'CINI FX  /  FIELD NOTES',.023,{font:'Courier New',weight:'400',fill:'#685a51'});
  sh('rect',.055,.17,.89,.003,{fill:'#71685c',radius:0,name:'Editorial rule'});
  tx(.055,.27,.75,.34,'The art of\nwhat’s next.',.082,{font:'Georgia',anim:'slideR',animDuration:1});
  sh('ellipse',.72,.29,.19,.31,{name:'Copper sun',fill:accent,anim:'pulse',animDuration:2});
  sh('triangle',.76,.36,.15,.17,{name:'Abstract arrow',fill:'#e9e4da',rotation:90,anim:'pop'});
  tx(.06,.79,.88,.09,'VOLUME 01  /  A CREATIVE TECHNOLOGY STUDIO',.018,{font:'Courier New',weight:'400',fill:'#685a51',anim:'fade',animDelay:.8});
  sh('rect',.055,.91,.89,.003,{fill:'#71685c',radius:0,name:'Footer rule'});
 }
 return {name:kind==='reel'?'Reel cover':kind==='slide'?'Wide graphic':'Social post',w,h,bg,duration:5,layers};

}
function extraStarter(kind){
 const more={
 caption:['Kinetic caption',1080,1920,'#10131b','#8ad5ff'],
 intro:['Channel opener',1920,1080,'#0a1528','#1589ff'],
 end:['End screen',1920,1080,'#122136','#8ad5ff'],
 split:['Split screen',1080,1920,'#0e1926','#20a9ef'],
 credits:['Film credits',1920,1080,'#141417','#dbb78f'],
 promo:['Offer spotlight',1080,1080,'#131d35','#f9bf6a'],
 badge:['Subscribe CTA',1920,1080,'#101720','#ea414b'],
 stat:['Number reveal',1080,1080,'#112b30','#75e3c3']
 };
 if(more[kind]){
 const [name,w,h,bg,accent]=more[kind],layers=[];
 const sh=(type,x,y,ww,hh,p)=>{let o=Object.assign(base(type,x*w,y*h,ww*w,hh*h),p);layers.push(o);return o};
 const tx=(x,y,ww,hh,text,size,p={})=>sh('text',x,y,ww,hh,{name:text,text,fontSize:Math.round(w*size),fill:'#f1f7ff',...p});
 if(kind==='caption'){sh('rect',.07,.67,.86,.24,{fill:'#152437',shadow:true,radius:48,anim:'pop'});tx(.12,.71,.76,.07,'YOUR STORY',.09,{anim:'stagger',animDuration:.6});tx(.12,.80,.76,.07,'STARTS HERE.',.087,{fill:accent,anim:'slideU',animDelay:.28});}
 if(kind==='intro'){sh('ellipse',.58,.12,.37,.65,{fill:accent,opacity:45,anim:'pulse',animDuration:2});sh('rect',.12,.17,.76,.009,{fill:accent,anim:'wipe'});tx(.10,.33,.82,.24,'CINI FX',.15,{anim:'pop',animDuration:1});tx(.12,.68,.76,.08,'CREATE • INSPIRE • NURTURE • INNOVATE',.024,{anim:'typewriter',animDelay:.7,animDuration:1.6});}
 if(kind==='end'){tx(.07,.07,.86,.12,'WATCH NEXT',.06,{anim:'slideU'});sh('rect',.07,.26,.40,.45,{fill:'#254568',stroke:'#5099d4',strokeWidth:3,radius:20,anim:'slideR'});sh('rect',.53,.26,.40,.45,{fill:'#254568',stroke:'#5099d4',strokeWidth:3,radius:20,anim:'slideL'});tx(.08,.77,.84,.08,'THANKS FOR WATCHING',.027,{fill:accent,anim:'fade',animDelay:.8});}
 if(kind==='split'){sh('rect',.06,.15,.88,.36,{fill:'#193e67',stroke:accent,strokeWidth:3,radius:22,anim:'slideR'});sh('rect',.06,.55,.88,.30,{fill:'#2c3548',stroke:accent,strokeWidth:3,radius:22,anim:'slideL'});tx(.08,.05,.85,.07,'THE COMPARISON',.054,{anim:'fade'});tx(.10,.87,.80,.07,'BEFORE / AFTER',.05,{fill:accent,anim:'stagger',animDelay:.6});}
 if(kind==='credits'){tx(.10,.13,.80,.07,'A CINI FX FILM',.027,{fill:accent,anim:'fade'});tx(.10,.35,.80,.17,'DIRECTED BY',.066,{anim:'slideU',animDelay:.25});tx(.10,.57,.80,.12,'YOUR NAME',.046,{anim:'stagger',animDelay:.65});sh('rect',.10,.78,.80,.006,{fill:accent,anim:'wipe',animDelay:1});}
 if(kind==='promo'){sh('ellipse',.57,.05,.36,.36,{fill:accent,opacity:85,anim:'pop'});tx(.07,.14,.83,.12,'EXCLUSIVE',.05,{fill:accent,anim:'slideR'});tx(.07,.34,.86,.20,'50% OFF',.13,{anim:'zoom',animDelay:.25});tx(.07,.63,.86,.10,'YOUR OFFER HERE',.045,{anim:'stagger',animDelay:.55});sh('rect',.08,.81,.43,.09,{fill:accent,radius:18,anim:'slideU',animDelay:.8});tx(.10,.825,.40,.06,'DISCOVER MORE',.035,{fill:'#142032',anim:'fade',animDelay:1});}
 if(kind==='badge'){sh('rect',.24,.34,.52,.29,{fill:accent,radius:62,shadow:true,anim:'pop',animDuration:1});tx(.30,.43,.44,.10,'SUBSCRIBE',.065,{anim:'slideU',animDelay:.25});tx(.31,.68,.40,.05,'CINI FX / CREATION',.023,{anim:'fade',animDelay:.6});}
 if(kind==='stat'){sh('ellipse',.52,.09,.39,.39,{fill:accent,opacity:35,anim:'pulse',animDuration:2});tx(.10,.11,.80,.08,'THE NUMBERS',.048,{fill:accent,anim:'fade'});tx(.08,.33,.88,.28,'100K',.23,{anim:'zoom',animDuration:1});sh('rect',.10,.70,.80,.025,{fill:'#385759',radius:15});sh('rect',.10,.70,.58,.025,{fill:accent,radius:15,anim:'wipe',animDelay:.6,animDuration:1});tx(.10,.82,.80,.08,'MILESTONE REACHED',.041,{anim:'stagger',animDelay:.8});}
 return {name,w,h,bg,duration:5,layers};
 }

 const specs={lower:['Lower third',1920,1080,'#121c2a','#0084fa','YOUR NAME','CREATOR / DESIGNER'],title:['Cinematic title',1920,1080,'#151419','#cda17c','THE NEXT FRAME','AN ORIGINAL PRODUCTION'],thumbnail:['YouTube thumbnail',1280,720,'#101a29','#ffb834','MAKE IT\nEPIC','CINI FX / TUTORIAL'],poster:['Minimal poster',1080,1350,'#f0e5d7','#b8492e','FORM.\nMOTION.','DESIGN STUDY / 001'],quote:['Quote card',1080,1080,'#1c1b32','#9688ec','“Ideas need\na little space.”','CINI FX — CREATE'],product:['Product launch',1080,1080,'#102924','#45c9a5','Made for\nthe next idea.','INTRODUCING / 01'],infographic:['Infographic',1080,1350,'#f6f2e9','#0084fa','YOUR DATA','01 / 02 / 03'],brand:['Brand ident',1920,1080,'#101722','#0084fa','CINI FX','CREATE. INSPIRE. NURTURE. INNOVATE.'],announcement:['Announcement',1080,1920,'#191522','#fa8268','COMING\nSOON','STAY TUNED']};
 const a=specs[kind]||specs.title,[name,w,h,bg,accent,title,sub]=a,layers=[],light=kind==='poster'||kind==='infographic',ink=light?'#171b22':'#f8f7f3';
 function addShape(type,x,y,ww,hh,props){const o=Object.assign(base(type,x*w,y*h,ww*w,hh*h),props);layers.push(o);return o;}
 function text(x,y,ww,hh,words,size,props){return addShape('text',x,y,ww,hh,{text:words,fontSize:Math.round(w*size),fill:ink,name:words.replace(/\n/g,' ').slice(0,40),...props});}
 if(kind==='lower'){addShape('rect',.06,.66,.58,.23,{fill:'#192b42',radius:24,anim:'slideR',animDuration:.6,shadow:true});addShape('rect',.06,.66,.013,.23,{fill:accent,anim:'wipe',animDuration:.5});text(.09,.70,.50,.09,title,.047,{anim:'slideR',animDelay:.15});text(.09,.81,.50,.05,sub,.018,{fill:'#b5d4e9',anim:'fade',animDelay:.55});}
 else if(kind==='infographic'){text(.08,.06,.85,.14,title,.070,{anim:'slideU'});[.66,.48,.82].forEach((v,i)=>{text(.08,.27+i*.20,.20,.09,String((i+1)*20)+'%',.06,{anim:'fade',animDelay:i*.25});addShape('rect',.30,.30+i*.20,.61,.045,{fill:'#d3d7d6',radius:20});addShape('rect',.30,.30+i*.20,.61*v,.045,{fill:accent,radius:20,anim:'wipe',animDelay:.3+i*.25});});text(.08,.91,.82,.05,sub,.024,{fill:accent,anim:'fade',animDelay:1});}
 else if(kind==='brand'){addShape('rect',.31,.20,.38,.48,{fill:'#162f45',rotation:-8,radius:55,anim:'spin',animDuration:1.2,shadow:true});text(.22,.40,.65,.21,title,.11,{anim:'zoom',animDuration:1.0});text(.23,.71,.73,.08,sub,.026,{fill:'#b6d4f0',anim:'stagger',animDelay:.6,animDuration:1.2});}
 else if(kind==='thumbnail'){addShape('rect',.60,.08,.37,.84,{fill:accent,rotation:5,radius:40,anim:'slideL'});addShape('ellipse',.57,.18,.31,.58,{fill:'#1c3448',anim:'pop',animDelay:.2});text(.06,.18,.70,.62,title,.095,{anim:'pop',animDelay:.2});text(.07,.81,.58,.09,sub,.026,{fill:accent,anim:'fade',animDelay:.7});}
 else if(kind==='poster'||kind==='quote'){addShape('ellipse',.52,.05,.41,.30,{fill:accent,anim:'float',animDuration:2,opacity:88});addShape('rect',.07,.12,.30,.009,{fill:accent,anim:'wipe'});text(.07,.34,.89,.42,title,kind==='quote'?.076:.105,{anim:'stagger',animDuration:1.2});text(.08,.88,.80,.06,sub,.03,{fill:accent,anim:'fade',animDelay:.8});}
 else if(kind==='product'){addShape('ellipse',.46,.16,.45,.45,{fill:accent,anim:'pulse',animDuration:2,opacity:70});addShape('rect',.47,.20,.32,.34,{fill:'#d6e7e3',rotation:-12,radius:40,anim:'pop',shadow:true});text(.07,.57,.85,.26,title,.072,{anim:'slideU',animDelay:.35});text(.08,.91,.82,.05,sub,.024,{fill:accent,anim:'fade',animDelay:.9});}
 else{addShape('rect',.08,.09,.84,.012,{fill:accent,anim:'wipe'});addShape('ellipse',.64,.18,.27,.29,{fill:accent,anim:'float',animDuration:2,opacity:60});text(.08,.37,.88,.36,title,kind==='announcement'?.10:.08,{anim:'slideU',animDuration:1.1});text(.08,.81,.86,.07,sub,.024,{fill:accent,anim:'fade',animDelay:.8});}
 return {name,w,h,bg,duration:5,layers};
}
const animationNames=['none','fade','slideL','slideR','slideU','slideD','zoom','pop','spin','float','pulse','swing','wipe','typewriter','stagger','flash'];
const easingNames=['out','inout','linear','back'];
function motionPose(o,t){
 const duration=Math.max(.1,o.animDuration||.8),raw=clamp((t-(o.animDelay||0))/duration,0,1),p=o.ease==='linear'?raw:o.ease==='inout'?(raw<.5?2*raw*raw:1-Math.pow(-2*raw+2,2)/2):o.ease==='back'?1+2.70158*Math.pow(raw-1,3)+1.70158*Math.pow(raw-1,2):1-Math.pow(1-raw,3);
 const v={dx:0,dy:0,scale:1,rotation:0,alpha:1,reveal:1};const phase=Math.max(0,t-(o.animDelay||0))/duration*Math.PI*2,k=1-p;
 switch(o.anim){case'fade':v.alpha=raw;break;case'slideL':v.dx=o.w*.5*k;v.alpha=raw;break;case'slideR':v.dx=-o.w*.5*k;v.alpha=raw;break;case'slideU':v.dy=o.h*.85*k;v.alpha=raw;break;case'slideD':v.dy=-o.h*.85*k;v.alpha=raw;break;case'zoom':v.scale=.55+.45*p;v.alpha=raw;break;case'pop':v.scale=.4+.6*(1+2.70158*Math.pow(raw-1,3)+1.70158*Math.pow(raw-1,2));v.alpha=clamp(raw*3,0,1);break;case'spin':v.rotation=-90*k;v.alpha=raw;break;case'float':v.dy=Math.sin(phase)*o.h*.035;break;case'pulse':v.scale=1+Math.sin(phase)*.055;break;case'swing':v.rotation=Math.sin(phase)*9;break;case'wipe':v.reveal=clamp(p,0,1);break;case'typewriter':v.reveal=raw;break;case'stagger':v.reveal=raw;v.dy=o.h*.12*(1-p);v.alpha=clamp(raw*4,0,1);break;case'flash':v.alpha=raw<.2?raw*5:raw<.6?.72+.28*Math.abs(Math.cos(raw*25)):1;break;}
 if(t<(o.animDelay||0)&&!['none','float','pulse','swing'].includes(o.anim))v.alpha=0;return v;
}
function visual(o,t){return t===null?{dx:0,dy:0,scale:1,rotation:0,alpha:1,reveal:1}:motionPose(o,t);}
function imageFilter(o){return `brightness(${o.brightness??100}%) contrast(${o.contrast??100}%) saturate(${o.saturation??100}%) grayscale(${o.grayscale??0}%) blur(${o.blur??0}px)`;}
let doc=starter(),history=[],future=[];
function el(tag,attrs={}){const n=document.createElementNS(NS,tag);for(const [key,value] of Object.entries(attrs))if(value!==undefined)n.setAttribute(key,String(value));return n;}
function toast(msg){const t=$('#toast');t.textContent=msg;t.classList.add('show');clearTimeout(noticeTimer);noticeTimer=setTimeout(()=>t.classList.remove('show'),2800);}
function current(){return doc.layers.find(x=>x.id===selected);}
function syncStatus(s='Unsaved changes'){$('#save-state').textContent=s;}
function trimHistory(){let size=history.reduce((n,v)=>n+v.length,0);while(history.length>1&&(history.length>45||size>24*1024*1024))size-=history.shift().length;}
function checkpoint(){const snap=JSON.stringify(doc);if(history.at(-1)===snap)return;history.push(snap);trimHistory();future=[];syncStatus();updateButtons();}
function mutate(fn){if(motionRunning)stopMotion();motionPreview=false;checkpoint();fn();render();}
function restore(s){stopMotion();motionPreview=false;doc=JSON.parse(s);if(!current())selected=null;render();syncStatus();}
function undo(){if(!history.length)return;future.push(JSON.stringify(doc));restore(history.pop());}
function redo(){if(!future.length)return;history.push(JSON.stringify(doc));trimHistory();restore(future.pop());}
function updateButtons(){$('#undo').disabled=!history.length;$('#redo').disabled=!future.length;const item=current(),idx=doc.layers.indexOf(item);$('#delete').disabled=$('#duplicate').disabled=!item;$('#move-up').disabled=!item||idx===doc.layers.length-1;$('#move-down').disabled=!item||idx<1;}
function transform(o){return `translate(${o.x+o.w/2} ${o.y+o.h/2}) rotate(${o.rotation}) skewX(${o.skew}) translate(${-o.w/2} ${-o.h/2})`;}
function buildObject(o,t=null){const v=visual(o,t),g=el('g',{'data-id':o.id,transform:transform({...o,x:o.x+v.dx,y:o.y+v.dy,rotation:o.rotation+v.rotation})+` translate(${o.w/2} ${o.h/2}) scale(${v.scale}) translate(${-o.w/2} ${-o.h/2})`,opacity:o.opacity/100*v.alpha});if(o.hidden)g.setAttribute('display','none');if(o.shadow)g.setAttribute('filter','url(#shadow)');
 const attrs={fill:o.fill,stroke:o.stroke,'stroke-width':o.strokeWidth};let node;
 if(o.type==='rect')node=el('rect',{x:0,y:0,width:o.w,height:o.h,rx:clamp(o.radius,0,Math.min(o.w,o.h)/2),...attrs});
 else if(o.type==='ellipse')node=el('ellipse',{cx:o.w/2,cy:o.h/2,rx:o.w/2,ry:o.h/2,...attrs});
 else if(o.type==='triangle')node=el('polygon',{points:`${o.w/2},0 ${o.w},${o.h} 0,${o.h}`,...attrs});
 else if(o.type==='image')node=el('image',{x:0,y:0,width:o.w,height:o.h,href:o.src,preserveAspectRatio:'xMidYMid meet',style:'filter:'+imageFilter(o)});
 else if(o.type==='text'){
  node=el('text',{x:0,y:o.fontSize*.84,fill:o.fill,stroke:o.stroke,'stroke-width':o.strokeWidth,'font-family':o.font,'font-size':o.fontSize,'font-weight':o.weight,'paint-order':'stroke fill'});
  const words=t!==null&&['typewriter','stagger'].includes(o.anim)?Array.from(o.text).slice(0,Math.round(Array.from(o.text).length*v.reveal)).join(''):o.text;words.split('\n').forEach((line,i)=>{const sp=el('tspan',{x:0,dy:i===0?0:o.fontSize*1.14});sp.textContent=line||' ';node.append(sp);});
  g.append(el('rect',{width:o.w,height:o.h,fill:'transparent','pointer-events':'all'}));
 }
 if(node)g.append(node);if(t!==null&&o.anim==='wipe'){const id='clip-'+o.id,cp=el('clipPath',{id});cp.append(el('rect',{width:o.w*v.reveal,height:o.h}));g.prepend(cp);g.setAttribute('clip-path','url(#'+id+')');}return g;
}
function renderScene(){
 svg.setAttribute('viewBox',`0 0 ${doc.w} ${doc.h}`);svg.style.background=doc.bg;scene.replaceChildren();
 const defs=el('defs'),filter=el('filter',{id:'shadow',x:'-50%',y:'-50%',width:'200%',height:'200%'});filter.append(el('feDropShadow',{dx:7,dy:12,stdDeviation:14,'flood-opacity':'.34','flood-color':'#000000'}));defs.append(filter);scene.append(defs,el('rect',{id:'artboard-bg',x:0,y:0,width:doc.w,height:doc.h,fill:doc.bg}));doc.layers.forEach(o=>scene.append(buildObject(o,motionPreview?playhead:null)));renderSelection();
}
function renderSelection(){selection.replaceChildren();const o=current();if(!o||o.hidden||motionPreview)return;const g=el('g',{transform:transform(o)});const scale=Math.max(.08,svg.getBoundingClientRect().width/doc.w),pixel=1/scale,r=Math.min(30,Math.max(5,5.5*pixel)),off=28*pixel;g.append(el('rect',{x:0,y:0,width:o.w,height:o.h,fill:'none',stroke:'#58b8ff','stroke-width':1.6*pixel,'stroke-dasharray':`${5*pixel} ${3*pixel}`}),el('line',{x1:o.w/2,y1:0,x2:o.w/2,y2:-off,stroke:'#59baff','stroke-width':1.6*pixel}));
 g.append(el('circle',{cx:o.w/2,cy:-off,r,fill:'#e6f4ff',stroke:'#0987eb','stroke-width':pixel*1.1,'data-handle':'rotate'}),el('rect',{x:o.w-r,y:o.h-r,width:r*2,height:r*2,rx:r*.2,fill:'#e6f4ff',stroke:'#0987eb','stroke-width':pixel*1.1,'data-handle':'resize'}));selection.append(g);
}
function renderLayers(){const list=$('#layer-list');list.replaceChildren();[...doc.layers].reverse().forEach(o=>{const row=document.createElement('div');row.className='layer-row'+(o.id===selected?' current':'')+(o.hidden?' hidden-layer':'');const btn=document.createElement('button');btn.className='layer-name';btn.setAttribute('aria-pressed',String(o.id===selected));const icon=document.createElement('i');icon.textContent={rect:'□',ellipse:'○',triangle:'△',text:'T',image:'▧'}[o.type];const title=document.createElement('span');title.textContent=o.name;btn.append(icon,title);btn.onclick=()=>select(o.id);btn.ondblclick=()=>{const n=prompt('Layer name',o.name);if(n&&n.trim())mutate(()=>o.name=n.trim().slice(0,90));};const vis=document.createElement('button');vis.className='visibility';vis.textContent=o.hidden?'◌':'●';vis.title=o.hidden?'Show layer':'Hide layer';vis.setAttribute('aria-label',vis.title);vis.onclick=()=>mutate(()=>o.hidden=!o.hidden);row.append(btn,vis);list.append(row);});}
function updateInspector(){const o=current();$('#doc-name').value=doc.name;$('#board-width').value=doc.w;$('#board-height').value=doc.h;$('#board-bg').value=doc.bg;$('#object-properties').hidden=!o;$('#empty-inspector').hidden=!!o;$('#inspector-title').textContent=o?o.name:'Canvas';$('#selected-type').textContent=o?o.type.toUpperCase():'ARTBOARD';if(!o)return;$('#text-properties').hidden=o.type!=='text';$('#radius-field').hidden=o.type!=='rect';$('#image-controls').hidden=o.type!=='image';$$('[data-prop]').forEach(inp=>{const v=o[inp.dataset.prop];if(inp.type==='checkbox')inp.checked=!!v;else inp.value=v;});$('#opacity-value').textContent=o.opacity+'%';}
function render(){renderScene();renderLayers();updateInspector();fitBoard();updateButtons();updateTimeline();$('#canvas-size').textContent=doc.w+' × '+doc.h;$('#layer-count').textContent=doc.layers.length;}
function select(id){selected=id;if(id)showPane("layers");renderSelection();renderLayers();updateInspector();updateButtons();updateTimeline();}
function fitBoard(){const pad=innerWidth<=760?26:50,bw=Math.max(120,viewport.clientWidth-pad),bh=Math.max(100,viewport.clientHeight-pad),f=Math.min(bw/doc.w,bh/doc.h),z=zoom===null?f:zoom;svg.style.width=Math.max(1,doc.w*z)+'px';svg.style.height=Math.max(1,doc.h*z)+'px';$('#zoom-value').textContent=zoom===null?'Fit':Math.round(z*100)+'%';renderSelection();}
function changeZoom(delta){let old=svg.getBoundingClientRect().width/doc.w;zoom=clamp(old*delta,.06,4);fitBoard();}
function add(type){const w=Math.round(doc.w*.27),h=Math.round(doc.h*.22),o=base(type,Math.round(doc.w*.35),Math.round(doc.h*.30),w,h);if(type==='text'){o.w=Math.round(doc.w*.65);o.x=Math.round(doc.w*.12);o.h=Math.min(170,Math.round(doc.h*.16));o.fill='#f5f8fc';o.fontSize=Math.max(24,Math.round(doc.w*.063));}else o.fill=colors[doc.layers.length%colors.length];mutate(()=>{doc.layers.push(o);selected=o.id;});}
function remove(){if(!current())return;mutate(()=>{doc.layers=doc.layers.filter(o=>o.id!==selected);selected=null;});}
function duplicate(){const o=current();if(!o)return;mutate(()=>{const n=copy(o);n.id=makeId();n.x+=24;n.y+=24;n.name+=' copy';doc.layers.push(n);selected=n.id;});}
function moveLayer(d){const o=current(),i=doc.layers.indexOf(o),next=i+d;if(i<0||next<0||next>=doc.layers.length)return;mutate(()=>{doc.layers.splice(i,1);doc.layers.splice(next,0,o);});}
function coordinates(e){const point=new DOMPoint(e.clientX,e.clientY).matrixTransform(svg.getScreenCTM().inverse());return {x:point.x,y:point.y};}
function angle(pt,c){return Math.atan2(pt.y-c.y,pt.x-c.x)*180/Math.PI;}
svg.addEventListener('pointerdown',e=>{if(e.button!==0||exporting)return;if(motionPreview){resetMotion();return;}const handle=e.target.closest('[data-handle]'),target=e.target.closest('[data-id]');if(!handle&&!target){select(null);return;}const o=target?doc.layers.find(x=>x.id===target.dataset.id):current();if(!o||o.hidden)return;e.preventDefault();select(o.id);const start=coordinates(e);drag={type:handle?handle.dataset.handle:'move',pid:e.pointerId,start,o,original:copy(o),before:JSON.stringify(doc),moved:false};svg.setPointerCapture(e.pointerId);});
svg.addEventListener('pointermove',e=>{if(!drag||e.pointerId!==drag.pid)return;const pt=coordinates(e),o=drag.o,orig=drag.original,dx=pt.x-drag.start.x,dy=pt.y-drag.start.y;if(Math.hypot(dx,dy)<.5&&!drag.moved)return;drag.moved=true;
 if(drag.type==='move'){o.x=Math.round(orig.x+dx);o.y=Math.round(orig.y+dy);}
 else if(drag.type==='rotate'){const center={x:orig.x+orig.w/2,y:orig.y+orig.h/2};o.rotation=Math.round(orig.rotation+angle(pt,center)-angle(drag.start,center));if(e.shiftKey)o.rotation=Math.round(o.rotation/15)*15;}
 else{const rad=-orig.rotation*Math.PI/180,sx=dx*Math.cos(rad)-dy*Math.sin(rad),sy=dx*Math.sin(rad)+dy*Math.cos(rad),skew=Math.tan(orig.skew*Math.PI/180);o.w=clamp(Math.round(orig.w+sx-skew*sy),8,8192);o.h=clamp(Math.round(orig.h+sy),8,8192);if(e.shiftKey||o.type==='image')o.h=Math.round(o.w*orig.h/orig.w);}
 renderScene();updateInspector();
});
function endDrag(){if(!drag)return;if(drag.moved){history.push(drag.before);trimHistory();future=[];syncStatus();updateButtons();}drag=null;}svg.addEventListener('pointerup',endDrag);svg.addEventListener('pointercancel',endDrag);
function setProp(inp){const o=current();if(!o)return;const key=inp.dataset.prop;let v=inp.type==='checkbox'?inp.checked:inp.type==='number'||inp.type==='range'?num(inp.value,o[key]):inp.value;if(['w','h'].includes(key))v=clamp(v,8,8192);if(key==='fontSize')v=clamp(v,8,500);if(key==='rotation')v=clamp(v,-3600,3600);if(key==='skew')v=clamp(v,-50,50);if(key==='radius')v=Math.max(0,v);if(key==='strokeWidth')v=clamp(v,0,80);if(key==='opacity')v=clamp(v,0,100);if(['brightness','contrast','saturation'].includes(key))v=clamp(v,0,200);if(key==='grayscale')v=clamp(v,0,100);if(key==='blur')v=clamp(v,0,25);if(key==='animDelay')v=clamp(v,0,20);if(key==='animDuration')v=clamp(v,.1,20);if(o[key]===v)return;mutate(()=>{o[key]=v;});}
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
$('#new-doc').onclick=()=>{if(!confirm('Start a new blank document? You can undo this, or save your current project first.'))return;mutate(()=>{doc={name:'Untitled design',w:1080,h:1080,bg:'#101a29',duration:5,layers:[]};selected=null;zoom=null;});};
$$('[data-template]').forEach(b=>b.onclick=()=>{if(doc.layers.length&&!confirm('Replace the canvas with this starter design? Undo will restore your current work.'))return;mutate(()=>{doc=starter(b.dataset.template);selected=null;zoom=null;});showPane('layers');});
function readFile(file){return new Promise((res,rej)=>{const reader=new FileReader();reader.onload=()=>res(String(reader.result));reader.onerror=rej;reader.readAsDataURL(file);});}
$('#upload-img').onclick=()=>$('#image-file').click();
async function addImage(f){if(!f)return;if(f.size>12*1024*1024){toast('Image is too large. Choose a file under 12 MB.');return;}if(!/^image\/(png|jpeg|webp|gif)$/i.test(f.type)){toast('Choose PNG, JPEG, WebP or GIF.');return;}try{const src=await readFile(f),img=new Image();img.src=src;await img.decode();const scale=Math.min(doc.w*.6/img.naturalWidth,doc.h*.6/img.naturalHeight,1),w=img.naturalWidth*scale,h=img.naturalHeight*scale,o=base('image',(doc.w-w)/2,(doc.h-h)/2,w,h);o.src=src;o.name=f.name.slice(0,90);mutate(()=>{doc.layers.push(o);selected=o.id;});toast('Image added locally.');}catch{toast('Could not read this image.');}}
$('#image-file').onchange=e=>{const f=e.target.files[0];e.target.value='';addImage(f);};$('#vault-img').onclick=async()=>{try{if(!window.CiniVault?.pick){toast('Vault is unavailable. Use local Image upload.');return;}const f=await window.CiniVault.pick({accept:'image/*'});if(f)await addImage(f);}catch{toast('Unable to open vault.');}};
const storageKey='cinifx-design-studio-v1';
$('#save-doc').onclick=()=>{try{localStorage.setItem(storageKey,JSON.stringify(doc));syncStatus('Saved locally');toast('Saved in this browser. Download Project for a portable copy.');}catch{toast('Browser storage is full. Download Project instead.');}};
function download(blob,name){const url=URL.createObjectURL(blob),a=document.createElement('a');a.href=url;a.download=name;document.body.append(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(url),3000);if(window.CiniVault?.save){CiniVault.save(new File([blob],name,{type:blob.type||'application/octet-stream'})).catch(()=>{});}}
function filename(){return doc.name.replace(/[^a-z0-9_-]+/gi,'-').replace(/^-|-$/g,'').slice(0,70)||'cini-design';}
$('#download-doc').onclick=()=>download(new Blob([JSON.stringify(doc,null,2)],{type:'application/json'}),filename()+'.cinifx.json');
function safeProject(raw){if(!raw||!Number.isFinite(+raw.w)||!Number.isFinite(+raw.h)||!Array.isArray(raw.layers)||raw.layers.length>250)throw Error('Invalid project');const out={name:String(raw.name||'Untitled design').slice(0,90),w:clamp(Math.round(+raw.w),64,4096),h:clamp(Math.round(+raw.h),64,4096),bg:/^#[0-9a-f]{6}$/i.test(raw.bg)?raw.bg:'#101a29',duration:clamp(num(raw.duration,5),1,20),layers:[]};
 for(const val of raw.layers){if(!val||!['rect','ellipse','triangle','text','image'].includes(val.type))continue;const o=base(val.type,num(val.x),num(val.y),clamp(num(val.w,120),8,8192),clamp(num(val.h,120),8,8192));o.name=String(val.name||o.name).slice(0,90);for(const k of ['fill','stroke'])if(/^#[0-9a-f]{6}$/i.test(val[k]))o[k]=val[k];o.rotation=clamp(num(val.rotation),-3600,3600);o.skew=clamp(num(val.skew),-50,50);o.opacity=clamp(num(val.opacity,100),0,100);o.radius=clamp(num(val.radius),0,4096);o.strokeWidth=clamp(num(val.strokeWidth),0,80);o.hidden=!!val.hidden;o.shadow=!!val.shadow;o.text=String(val.text||'').slice(0,500);o.font=['Arial','Georgia','Trebuchet MS','Verdana','Courier New','Impact'].includes(val.font)?val.font:'Arial';o.fontSize=clamp(num(val.fontSize,64),8,500);o.weight=String(val.weight)==='700'?'700':'400';o.anim=animationNames.includes(val.anim)?val.anim:'none';o.ease=easingNames.includes(val.ease)?val.ease:'out';o.animDelay=clamp(num(val.animDelay),0,20);o.animDuration=clamp(num(val.animDuration,.8),.1,20);for(const k of ['brightness','contrast','saturation'])o[k]=clamp(num(val[k],100),0,200);o.grayscale=clamp(num(val.grayscale),0,100);o.blur=clamp(num(val.blur),0,25);if(o.type==='image'){if(typeof val.src!=='string'||!/^data:image\/(png|jpeg|webp|gif);base64,[A-Za-z0-9+/=]+$/i.test(val.src)||val.src.length>18*1024*1024)continue;o.src=val.src;}out.layers.push(o);}return out;}
$('#load-doc').onclick=()=>$('#project-file').click();$('#project-file').onchange=async e=>{const f=e.target.files[0];e.target.value='';if(!f)return;try{if(f.size>60*1024*1024)throw Error();const incoming=safeProject(JSON.parse(await f.text()));mutate(()=>{doc=incoming;selected=null;zoom=null;});toast('Project opened locally.');}catch{toast('This is not a valid CINI FX project file.');}};
function svgBlob(){const out=el('svg',{width:doc.w,height:doc.h,viewBox:`0 0 ${doc.w} ${doc.h}`});const g=scene.cloneNode(true);g.querySelectorAll('[data-id]').forEach(x=>x.removeAttribute('data-id'));out.append(g);return new Blob([new XMLSerializer().serializeToString(out)],{type:'image/svg+xml;charset=utf-8'});}
$('#export-svg').onclick=()=>{download(svgBlob(),filename()+'.svg');toast('SVG exported.');};
$('#export-png').onclick=async()=>{try{const images=await imageMap(),c=document.createElement('canvas');c.width=doc.w;c.height=doc.h;drawFrame(c.getContext('2d'),motionPreview?playhead:null,images);c.toBlob(b=>{if(b){download(b,filename()+'.png');toast('PNG exported at '+doc.w+' × '+doc.h+'.');}else toast('PNG export failed. Try a smaller artboard.');},'image/png');}catch{toast('PNG export failed. SVG and project export are available.');}};
document.addEventListener('keydown',e=>{if(e.target.matches('input,textarea,select,[contenteditable]'))return;const mod=e.ctrlKey||e.metaKey;if(mod&&e.key.toLowerCase()==='z'){e.preventDefault();e.shiftKey?redo():undo();return;}if(mod&&e.key.toLowerCase()==='y'){e.preventDefault();redo();return;}if(mod&&e.key.toLowerCase()==='d'){e.preventDefault();duplicate();return;}if(mod&&e.key.toLowerCase()==='s'){e.preventDefault();$('#save-doc').click();return;}if(e.key==='Escape'){select(null);return;}const o=current();if(!o)return;if(e.key==='Delete'||e.key==='Backspace'){e.preventDefault();remove();return;}const dirs={ArrowLeft:[-1,0],ArrowRight:[1,0],ArrowUp:[0,-1],ArrowDown:[0,1]};if(dirs[e.key]){e.preventDefault();const d=dirs[e.key],step=e.shiftKey?10:1;mutate(()=>{o.x+=d[0]*step;o.y+=d[1]*step;});}});
function updateTimeline(){
 const d=doc.duration||5;$('#motion-duration').value=d;$('#motion-scrub').max=d;$('#motion-scrub').value=clamp(playhead,0,d);$('#motion-clock').textContent=playhead.toFixed(2)+' / '+d+'s';const tracks=$('#motion-tracks');tracks.replaceChildren();
 const ruler=$('#timeline-ruler');ruler.replaceChildren();let label=document.createElement('span');label.textContent='LAYER';ruler.append(label);const ticks=document.createElement('div');for(let i=0;i<=5;i++){const tick=document.createElement('span');tick.textContent=(d*i/5).toFixed(d%5?1:0)+'s';ticks.append(tick);}ruler.append(ticks);
 [...doc.layers].reverse().forEach(o=>{const row=document.createElement('button');row.className='motion-row'+(o.id===selected?' selected':'')+(o.hidden?' muted-track':'');row.title=o.name+' · '+o.anim;row.onclick=()=>{select(o.id);showInspector('motion');};const label=document.createElement('span');label.textContent=({rect:'□',ellipse:'○',triangle:'△',text:'T',image:'▧'}[o.type]||'')+' '+o.name;const lane=document.createElement('i');const bar=document.createElement('b');bar.className=o.anim==='none'?'still-track':o.type==='text'?'type-track':'shape-track';const start=o.anim==='none'?0:Math.min(100,100*o.animDelay/d),len=o.anim==='none'?100:Math.max(0,Math.min(100-start,100*o.animDuration/d));bar.style.left=start+'%';bar.style.width=len+'%';bar.textContent=o.anim==='none'?'Static':o.anim;lane.append(bar);row.append(label,lane);tracks.append(row);});
 syncTimelineMarker();
}
function syncTimelineMarker(){const progress=clamp(playhead/(doc.duration||5),0,1)*100;$('#motion-tracks').style.setProperty('--time',progress+'%');}
function setTime(t){playhead=clamp(t,0,doc.duration||5);motionPreview=true;$('#motion-scrub').value=playhead;$('#motion-clock').textContent=playhead.toFixed(2)+' / '+(doc.duration||5)+'s';syncTimelineMarker();renderScene();}
function stopMotion(){motionRunning=false;cancelAnimationFrame(motionRAF);$('#motion-play').textContent='▶ Play';}
function resetMotion(){stopMotion();motionPreview=false;playhead=0;renderScene();updateTimeline();}
function motionTick(now){if(!motionRunning)return;const t=(now-motionStart)/1000;setTime(t);if(t>=doc.duration){stopMotion();return;}motionRAF=requestAnimationFrame(motionTick);}
function startMotion(from=0){stopMotion();motionPreview=true;motionRunning=true;motionStart=performance.now()-from*1000;$('#motion-play').textContent='Ⅱ Pause';motionRAF=requestAnimationFrame(motionTick);}
$('#motion-play').onclick=()=>motionRunning?stopMotion():startMotion(playhead>=doc.duration?0:playhead);$('#motion-reset').onclick=resetMotion;$('#motion-scrub').oninput=e=>{stopMotion();setTime(+e.target.value);};
$('#motion-duration').onchange=e=>{stopMotion();mutate(()=>{doc.duration=clamp(num(e.target.value,5),1,20);playhead=Math.min(playhead,doc.duration);});};
$('#preview-layer').onclick=()=>{const o=current();if(o&&o.anim!=='none')startMotion(Math.min(o.animDelay,doc.duration-.1));else toast('Choose a motion preset first.');};
$('#reset-image').onclick=()=>{const o=current();if(o)mutate(()=>Object.assign(o,{brightness:100,contrast:100,saturation:100,grayscale:0,blur:0}));};
const presetKey='cinifx-motion-preset-v1';function presetOf(o){return {name:o.name,anim:o.anim,ease:o.ease,animDelay:o.animDelay,animDuration:o.animDuration};}
function applyPreset(p){const o=current();if(!o||!p||!animationNames.includes(p.anim))throw Error();mutate(()=>Object.assign(o,{anim:p.anim,ease:easingNames.includes(p.ease)?p.ease:'out',animDelay:clamp(num(p.animDelay),0,20),animDuration:clamp(num(p.animDuration,.8),.1,20)}));}
$('#save-preset').onclick=()=>{const o=current();if(!o)return;try{localStorage.setItem(presetKey,JSON.stringify(presetOf(o)));toast('Motion preset saved locally.');}catch{toast('Browser storage is unavailable.');}};
$('#load-preset').onclick=()=>{try{applyPreset(JSON.parse(localStorage.getItem(presetKey)));toast('Saved preset applied.');}catch{toast('No saved preset found.');}};
$('#export-preset').onclick=()=>{if(current())download(new Blob([JSON.stringify(presetOf(current()),null,2)],{type:'application/json'}),'cinifx-motion-preset.json');};
$('#import-preset').onclick=()=>$('#preset-file').click();$('#preset-file').onchange=async e=>{const f=e.target.files[0];e.target.value='';if(!f)return;try{if(f.size>32000)throw Error();applyPreset(JSON.parse(await f.text()));toast('Motion preset imported.');}catch{toast('Invalid motion preset file.');}};
function drawFrame(ctx,t,images,ratio=1,design=doc){
 ctx.setTransform(ratio,0,0,ratio,0,0);ctx.fillStyle=design.bg;ctx.fillRect(0,0,design.w,design.h);
 for(const o of design.layers){if(o.hidden)continue;const v=visual(o,t);if(v.alpha<=.001)continue;ctx.save();ctx.translate(o.x+o.w/2+v.dx,o.y+o.h/2+v.dy);ctx.rotate((o.rotation+v.rotation)*Math.PI/180);ctx.transform(1,0,Math.tan(o.skew*Math.PI/180),1,0,0);ctx.scale(v.scale,v.scale);ctx.translate(-o.w/2,-o.h/2);ctx.globalAlpha=o.opacity/100*v.alpha;ctx.fillStyle=o.fill;ctx.strokeStyle=o.stroke;ctx.lineWidth=o.strokeWidth;
 if(o.shadow){ctx.shadowColor='rgba(0,0,0,.35)';ctx.shadowBlur=14;ctx.shadowOffsetX=7;ctx.shadowOffsetY=12;}
 if(o.anim==='wipe'&&t!==null){ctx.beginPath();ctx.rect(0,0,o.w*v.reveal,o.h);ctx.clip();}
 if(o.type==='rect'||o.type==='ellipse'||o.type==='triangle'){ctx.beginPath();if(o.type==='ellipse')ctx.ellipse(o.w/2,o.h/2,o.w/2,o.h/2,0,0,Math.PI*2);else if(o.type==='triangle'){ctx.moveTo(o.w/2,0);ctx.lineTo(o.w,o.h);ctx.lineTo(0,o.h);ctx.closePath();}else if(ctx.roundRect)ctx.roundRect(0,0,o.w,o.h,Math.min(o.radius,o.w/2,o.h/2));else ctx.rect(0,0,o.w,o.h);ctx.fill();if(o.strokeWidth>0)ctx.stroke();}
 else if(o.type==='image'){const im=images.get(o.id);if(im){const s=Math.min(o.w/im.naturalWidth,o.h/im.naturalHeight),w=im.naturalWidth*s,h=im.naturalHeight*s;ctx.filter=imageFilter(o);ctx.drawImage(im,(o.w-w)/2,(o.h-h)/2,w,h);}}
 else if(o.type==='text'){ctx.font=o.weight+' '+o.fontSize+'px "'+o.font+'"';ctx.textBaseline='alphabetic';const words=t!==null&&['typewriter','stagger'].includes(o.anim)?Array.from(o.text).slice(0,Math.round(Array.from(o.text).length*v.reveal)).join(''):o.text;words.split('\n').forEach((line,i)=>{const y=o.fontSize*.84+i*o.fontSize*1.14;if(o.strokeWidth>0)ctx.strokeText(line,0,y);ctx.fillText(line,0,y);});}ctx.restore();
 }
}
async function imageMap(){const result=new Map();await Promise.all(doc.layers.filter(o=>o.type==='image'&&!o.hidden).map(async o=>{const im=new Image();im.src=o.src;try{await im.decode();result.set(o.id,im);}catch{}}));return result;}
$('#export-webm').onclick=async()=>{
 if(exporting)return;if(!window.MediaRecorder||!HTMLCanvasElement.prototype.captureStream){toast('WebM recording is not supported by this browser. Try desktop Chrome or Edge.');return;}
 const mime=['video/webm;codecs=vp9','video/webm;codecs=vp8','video/webm'].find(x=>MediaRecorder.isTypeSupported(x));if(!mime){toast('This browser cannot encode WebM. Try desktop Chrome or Edge.');return;}
 stopMotion();exporting=true;const button=$('#export-webm');button.disabled=true;button.textContent='Rendering…';const snapshot=copy(doc),old=doc;let stream;
 try{const images=await imageMap(),c=document.createElement('canvas'),ratio=Math.min(1,1920/Math.max(doc.w,doc.h));c.width=Math.round(doc.w*ratio/2)*2;c.height=Math.round(doc.h*ratio/2)*2;const ctx=c.getContext('2d');drawFrame(ctx,0,images,ratio);stream=c.captureStream(30);const rec=new MediaRecorder(stream,{mimeType:mime,videoBitsPerSecond:7000000}),chunks=[];rec.ondataavailable=e=>{if(e.data.size)chunks.push(e.data);};let animationID;
 await new Promise((resolve,reject)=>{rec.onerror=()=>{cancelAnimationFrame(animationID);reject(Error('Recorder error'));};rec.onstop=resolve;rec.start(200);const start=performance.now(),duration=snapshot.duration||5;function tick(now){const elapsed=(now-start)/1000;const live=doc;doc=snapshot;drawFrame(ctx,Math.min(elapsed,duration),images,ratio);doc=live;button.textContent='Rendering '+Math.min(100,Math.round(elapsed/duration*100))+'%';if(elapsed<duration)animationID=requestAnimationFrame(tick);else if(rec.state!=='inactive')rec.stop();}animationID=requestAnimationFrame(tick);setTimeout(()=>{if(rec.state!=='inactive'){cancelAnimationFrame(animationID);rec.stop();}},(duration+3)*1000);});
 const blob=new Blob(chunks,{type:'video/webm'});if(!blob.size)throw Error('Empty recording');download(blob,filename()+'.webm');toast('Silent motion WebM exported. Upload the file to Drive if desired.');
 }catch{toast('WebM recording failed. Use another browser or shorter timeline.');}finally{stream?.getTracks().forEach(t=>t.stop());button.disabled=false;button.textContent='Motion WebM ↓';exporting=false;}
};
function showPane(which){const layers=which==='layers';$('#layer-pane').hidden=!layers;$('#template-pane').hidden=layers;$$('[data-pane]').forEach(b=>b.setAttribute('aria-selected',String(b.dataset.pane===which)));if(!layers)makeThumbs();}
function showInspector(which){$('#design-pane').hidden=which!=='design';$('#motion-pane').hidden=which!=='motion';$$('[data-inspector]').forEach(b=>b.setAttribute('aria-selected',String(b.dataset.inspector===which)));}
$$('[data-pane]').forEach(b=>b.addEventListener('click',()=>showPane(b.dataset.pane)));$$('[data-inspector]').forEach(b=>b.addEventListener('click',()=>showInspector(b.dataset.inspector)));
for(const selector of ['[data-pane]','[data-inspector]'])$$(selector).forEach((b,i,all)=>b.addEventListener('keydown',e=>{if(e.key==='ArrowLeft'||e.key==='ArrowRight'){e.preventDefault();all[(i+1)%all.length].focus();all[(i+1)%all.length].click();}}));
let thumbsReady=false;function makeThumbs(){if(thumbsReady)return;thumbsReady=true;$$('[data-template]').forEach(b=>{const design=starter(b.dataset.template),preview=document.createElement('div');preview.className='template-preview';const c=document.createElement('canvas'),ratio=Math.min(300/design.w,190/design.h);c.width=Math.max(1,Math.round(design.w*ratio));c.height=Math.max(1,Math.round(design.h*ratio));drawFrame(c.getContext('2d'),null,new Map(),ratio,design);c.setAttribute('aria-hidden','true');preview.append(c);b.prepend(preview);const tag=document.createElement('i');tag.textContent=design.w>design.h?'WIDE':design.w===design.h?'1:1':'VERTICAL';preview.append(tag);});}
$('#template-search').oninput=e=>{const q=e.target.value.toLowerCase().trim();$$('[data-template]').forEach(b=>b.hidden=!!q&&!b.textContent.toLowerCase().includes(q));};
try{const saved=localStorage.getItem(storageKey);if(saved){doc=safeProject(JSON.parse(saved));syncStatus('Saved design restored');}}catch{}
new ResizeObserver(fitBoard).observe(viewport);render();showPane('templates');
})();
