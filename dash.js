(() => {
"use strict";
const q=id=>document.getElementById(id),c=q("game"),ctx=c.getContext("2d"),clamp=(v,a,b)=>Math.max(a,Math.min(b,v)),mod=(n,m)=>((n%m)+m)%m;
let resolutionScale=1,renderMs=0,renderSamples=0,W=1,H=1,players=[],mode=1,state="menu",distance=0,speed=16,last=0,count=3,next=12,seed=1,objects=[],best=0,time=0,touch=new Map(),location=0,nextZone=420,crashWait=0,zoneFlash=0;
const lanes=[-3.2,0,3.2],palette=["#1d8bd9","#ff805d"],Progress=window.CiniDashProgress,skins=Progress.skins,storageKey="cini-dash-locker-v1";
const SFX=window.CiniDashSFX||{unlock(){},play(){},toggle(){return false},isEnabled(){return false}};
function sound(k){SFX.play(k)}function audioUnlock(){SFX.unlock()}
function soundUI(){q("sound").textContent=SFX.isEnabled()?"🔊":"🔇";q("sound").setAttribute("aria-pressed",String(SFX.isEnabled()));}q("sound").onclick=()=>{SFX.toggle();soundUI();if(SFX.isEnabled())sound("click")};soundUI();
let profile=Progress.defaults(),toastTimer=0,lockerWasRunning=false,previousFocus=null,saveAt=0;
try{profile=Progress.normalize(JSON.parse(localStorage.getItem(storageKey)||"null"));Progress.observeScore(profile,+localStorage.getItem("cini-dash-record")||0)}catch{}
best=profile.best;q("best").textContent=best;
function save(){try{localStorage.setItem(storageKey,JSON.stringify(profile));localStorage.setItem("cini-dash-record",String(profile.best))}catch{}}
function toast(msg){const el=q("award-toast");el.textContent=msg;el.hidden=false;clearTimeout(toastTimer);toastTimer=setTimeout(()=>el.hidden=true,3200);q("announce").textContent=msg;}
function updateProfileUI(){best=profile.best;q("best").textContent=best;q("gift-count").textContent=profile.gifts.length;q("locker-best").textContent=best.toLocaleString();q("locker-coins").textContent=profile.coins.toLocaleString();q("locker-boards").textContent=profile.boards;q("goal").textContent=profile.gifts.length?profile.gifts.length+" gift"+(profile.gifts.length===1?"":"s")+" waiting in your locker":"Next gift at "+((profile.earned+1)*1000).toLocaleString()+" points";
 q("gift-title").textContent=profile.gifts.length?profile.gifts.length+" gift"+(profile.gifts.length===1?"":"s")+" ready!":"Next milestone";
 q("gift-detail").textContent=profile.gifts.length?"Open a gift to reveal the reward.":((profile.earned+1)*1000).toLocaleString()+" score · "+Math.max(0,(profile.earned+1)*1000-profile.best).toLocaleString()+" points to go.";
 q("gift-progress").style.width=(profile.gifts.length?100:clamp((profile.best-profile.earned*1000)/1000*100,0,100))+"%";q("claim").disabled=!profile.gifts.length;
}
function portrait(s){
 return '<svg viewBox="0 0 80 100" aria-hidden="true" focusable="false"><ellipse cx="40" cy="90" rx="23" ry="5" fill="#101e3c70"/><path d="M29 67 L25 87 L34 88 L40 71 L46 88 L55 87 L51 67" fill="'+s.pants+'"/><circle cx="40" cy="25" r="16" fill="'+s.skin+'"/><path d="M23 24Q22 6 40 5Q58 6 58 25L51 23Q40 13 28 23Z" fill="'+s.hair+'"/><path d="M24 18Q27 5 40 6Q53 5 57 18L59 23H22Z" fill="'+s.cap+'"/><path d="M20 44L29 38H51L60 44L64 64L55 67L51 53L51 72H29V53L25 67L16 64Z" fill="'+s.jacket+'"/><rect x="30" y="42" width="20" height="24" rx="4" fill="'+s.pack+'" stroke="'+s.accent+'" stroke-width="2"/><path d="M34 49H46M34 57H46" stroke="'+s.accent+'" stroke-width="3" stroke-linecap="round"/><path d="M23 90H35M45 90H57" stroke="'+s.accent+'" stroke-width="5" stroke-linecap="round"/><path d="M23 95H57" stroke="'+s.board+'" stroke-width="3" stroke-linecap="round"/></svg>';
}
function drawLocker(){updateProfileUI();const grid=q("skin-grid");grid.replaceChildren();skins.forEach((skin,i)=>{let b=document.createElement("button"),unlocked=profile.unlocked.includes(i);b.type="button";b.className="skin";b.disabled=!unlocked;b.setAttribute("aria-pressed",String(profile.selected===i));b.setAttribute("aria-label",skin.name+(unlocked?" select runner":" locked, "+i*1000+" points"));b.dataset.skin=String(i);b.innerHTML=portrait(skin)+'<span class="tag">'+(profile.selected===i?"EQUIPPED":unlocked?"UNLOCKED":i+"K")+'</span><b>'+skin.name+'</b><small>'+ (unlocked?skin.tag:(i*1000).toLocaleString()+" score")+'</small>';b.onclick=()=>{if(Progress.select(profile,i)){save();drawLocker();q("gift-result").textContent=skin.name+" equipped for your next run.";}};grid.appendChild(b);if(typeof atlas!=="undefined"&&atlas.complete&&atlas.naturalWidth)drawLockerThumb(b,skin,i);});}
function openLocker(){audioUnlock();sound("click");previousFocus=document.activeElement;lockerWasRunning=state==="run"||state==="count";if(lockerWasRunning)pause();drawLocker();q("locker").hidden=false;q("locker-close").focus();}
function closeLocker(){sound("click");q("locker").hidden=true;if(lockerWasRunning&&state==="pause")pause();lockerWasRunning=false;previousFocus?.focus();}
q("locker-open").onclick=openLocker;q("locker-menu").onclick=openLocker;q("locker-close").onclick=closeLocker;
q("claim").onclick=()=>{audioUnlock();const reward=Progress.claim(profile);if(!reward)return;save();drawLocker();sound("gift");q("gift-result").textContent=reward.type==="character"?"Unlocked "+reward.name+"! Choose your new runner below.":"Gift opened: "+reward.name+".";toast(reward.type==="character"?"🎉 "+reward.name+" unlocked!":"🛹 "+reward.name+" added!");};
updateProfileUI();save();
function fit(){const r=c.getBoundingClientRect(),d=Math.max(1,Math.min(2,devicePixelRatio||1)*resolutionScale);W=Math.max(1,Math.round(r.width*d));H=Math.max(1,Math.round(r.height*d));if(c.width!==W||c.height!==H){c.width=W;c.height=H;}}
new ResizeObserver(fit).observe(c);fit();
function rand(){seed=(Math.imul(1664525,seed)+1013904223)>>>0;return seed/4294967296}
const worldNames=["METRO CITY","SKYWAY EXPRESS","SUNSET BOARDWALK"];
function player(i){const id=i===0?profile.selected:profile.unlocked.find(x=>x!==profile.selected)??profile.selected;const skin=skins[id];return {lane:1,x:0,y:0,vy:0,slide:0,hp:3,coins:0,score:0,hit:0,boost:0,magnet:0,board:0,boards:1,nitro:0,brake:0,nitroCooldown:0,dead:false,flash:0,fall:0,shake:0,fragments:[],color:i===1&&profile.unlocked.length===1?palette[1]:skin.jacket,skin,taken:new Set(),dist:0}}
function activateBoard(i){let p=players[i];if(!p||p.dead||!(state==="run"||state==="count"))return;if(location===1){if(p.nitroCooldown<=0){p.nitro=1.8;p.nitroCooldown=5.5;sound("power");toast("⚡ Nitro boost!")}return;}if(p.board>0)return;if(p.boards>0)p.boards--;else if(profile.boards>0){profile.boards--;save();updateProfileUI()}else{toast("Collect a board on the tracks or claim a gift");return}p.board=10;sound("power");toast("🛹 Skateboard activated · one crash protected!");hud();}
q("board1").onclick=()=>activateBoard(0);q("board2").onclick=()=>activateBoard(1);
function addRow(z,initial=false){let lane=Math.floor(rand()*3),safe=(lane+1+Math.floor(rand()*2))%3,type=location===1?(rand()<.68?"traffic":"barrier"):location===2?(rand()<.55?"barrier":"gate"):initial?"barrier":["train","barrier","gate"][Math.floor(rand()*3)];
 objects.push({id:objectsID++,x:lanes[lane],lane,z,type,len:type==="train"?12:type==="traffic"?3.6:1.2});
 if(!initial&&rand()<.38){const second=3-lane-safe;objects.push({id:objectsID++,x:lanes[second],lane:second,z:z+3,type:location===1?"traffic":rand()<.55?"barrier":"gate",len:location===1?3.6:1.2});}
 for(let j=0;j<5;j++)objects.push({id:objectsID++,lane:safe,x:lanes[safe],z:z-10+j*2.4,type:"coin",len:.2});
 if(!initial&&rand()<.26)objects.push({id:objectsID++,lane:safe,x:lanes[safe],z:z+7,type:["power","magnet","board"][Math.floor(rand()*3)],len:.6});
}
let objectsID=0;
function setLocation(loc,announce=true){location=loc;const label=q("zone-label");label.textContent=worldNames[loc];label.classList.remove("changed");void label.offsetWidth;label.classList.add("changed");zoneFlash=announce?1.1:0;for(let i=1;i<=2;i++){const b=q("board"+i);b.childNodes[0].textContent=loc===1?"⚡ ":"🛹 ";b.setAttribute("aria-label","Player "+(i===1?"one":"two")+(loc===1?" nitro boost":" activate skateboard"));}if(announce){toast("📍 "+worldNames[loc]+(loc===1?" · Nitro / brake mode":loc===2?" · Skateboard zone":" · Jump / slide mode"));sound("power");}}
function start(n,loc=0){audioUnlock();sound("click");mode=n;location=loc;nextZone=420;crashWait=0;setLocation(loc,false);players=Array.from({length:n},(_,i)=>player(i));seed=Date.now()>>>0;distance=0;speed=16;next=9;objects=[];objectsID=0;time=0;saveAt=0;count=3;for(let i=0;i<5;i++)addRow(22+i*19,i===0);state="count";q("hud2").hidden=n===1;q("control2").hidden=n===1;q("board2").hidden=n===1;q("award-toast").hidden=true;q("overlay").hidden=true;q("pause").textContent="Ⅱ";q("pause").setAttribute("aria-label","Pause");document.activeElement?.blur();hud();q("announce").textContent="Run starting";}
function menu(){sound("click");save();state="menu";mode=1;players=[];distance=0;objects=[];q("hud2").hidden=true;q("control2").hidden=true;q("board2").hidden=true;q("board-count1").textContent="1";updateProfileUI();q("score1").textContent="0000";q("coins1").textContent="0";q("hp1").textContent="●●●";q("mode-label").textContent="METRO RUSH / SEASON 01";q("modal-title").replaceChildren(document.createTextNode("Run the"),document.createElement("br"),Object.assign(document.createElement("b"),{textContent:"city."}));q("modal-copy").textContent="Dodge trains, jump barriers, drive cars and skate the boardwalk. Three unprotected collisions end the run. Swipe or use the keyboard.";q("solo").textContent="▶ Metro run";q("duo").textContent="2-player local";q("drive").textContent="Drive car";q("skate").textContent="Beach skate";setLocation(0,false);q("overlay").hidden=false;}
function finish(){state="end";sound("end");save();updateProfileUI();let desc=mode===1?"Score "+players[0].score+" · "+players[0].coins+" coins · "+Math.floor(players[0].dist)+" m":players[0].score===players[1].score?"Tie! "+players[0].score+" points each.":"Player "+(players[0].score>players[1].score?1:2)+" wins! "+players[0].score+" – "+players[1].score;q("modal-title").textContent="Great run!";q("mode-label").textContent="FINAL SCORE";q("modal-copy").textContent=desc+" · Record "+profile.best+(profile.gifts.length?" · "+profile.gifts.length+" gift(s) waiting!":"");q("solo").textContent="▶ Metro run";q("drive").textContent="Drive car";q("skate").textContent="Beach skate";q("duo").textContent="2-player rematch";q("overlay").hidden=false;q("announce").textContent=desc;}
function textIfChanged(id,value){const el=q(id),v=String(value);if(el.textContent!==v)el.textContent=v}
function hud(){players.forEach((p,i)=>{textIfChanged("score"+(i+1),String(p.score).padStart(4,"0"));textIfChanged("coins"+(i+1),p.coins);textIfChanged("hp"+(i+1),p.dead?"OUT":p.board>0?"🛹":p.boost>0?"⚡":"●".repeat(p.hp));textIfChanged("board-count"+(i+1),location===1?p.nitro>0?Math.ceil(p.nitro)+"s":p.nitroCooldown>0?Math.ceil(p.nitroCooldown)+"s":"GO":p.board>0?Math.ceil(p.board)+"s":p.boards+profile.boards);});}
function act(i,a){const p=players[i];if(!p||p.dead||!(state==="run"||state==="count"))return;if(a==="left"||a==="right"){let l=clamp(p.lane+(a==="right"?1:-1),0,2);if(l!==p.lane)sound("click");p.lane=l;}if(location===1){if(a==="jump")activateBoard(i);if(a==="slide"){p.brake=1.15;sound("slide");}return;}if(a==="jump"&&p.y<=.03&&p.slide<=0){p.vy=8.1;p.y=.025;sound("jump");}if(a==="slide"){if(p.y>.05){p.vy=-10;}p.slide=.77;sound("slide");}}
function pause(){sound("click");if(state==="run"||state==="count"){state="pause";q("pause").textContent="▶";q("pause").setAttribute("aria-label","Resume");}else if(state==="pause"){state=count>0?"count":"run";q("pause").textContent="Ⅱ";q("pause").setAttribute("aria-label","Pause")}}
q("solo").onclick=()=>start(1,0);q("drive").onclick=()=>start(1,1);q("skate").onclick=()=>start(1,2);q("duo").onclick=()=>start(2,0);q("menu").onclick=menu;q("pause").onclick=pause;
document.querySelectorAll("[data-p]").forEach(b=>{b.addEventListener("pointerdown",e=>{e.preventDefault();act(+b.dataset.p,b.dataset.action)});b.addEventListener("click",e=>{if(e.detail===0)act(+b.dataset.p,b.dataset.action)})});
document.addEventListener("keydown",e=>{if(e.repeat)return;let k=e.key.toLowerCase();if(!q("locker").hidden){if(k==="escape")closeLocker();return;}if(k==="x"){e.preventDefault();activateBoard(0);return;}if(k==="m"&&mode===2){e.preventDefault();activateBoard(1);return;}const keys={a:"left",d:"right",w:"jump",s:"slide",arrowleft:"left",arrowright:"right",arrowup:"jump",arrowdown:"slide"};if(keys[k]){e.preventDefault();act(k.startsWith("arrow")&&mode===2?1:0,keys[k]);}else if(k==="p"||k===" "&&!e.target.closest("button,a")){e.preventDefault();pause()}});
c.addEventListener("pointerdown",e=>{if(state!=="run"&&state!=="count")return;let r=c.getBoundingClientRect(),split=mode===2,p=split?(r.width>=r.height?Math.floor((e.clientX-r.left)/r.width*2):Math.floor((e.clientY-r.top)/r.height*2)):0;touch.set(e.pointerId,{x:e.clientX,y:e.clientY,p:clamp(p,0,mode-1)});c.setPointerCapture(e.pointerId)});
c.addEventListener("pointerup",e=>{let t=touch.get(e.pointerId);if(!t)return;touch.delete(e.pointerId);let dx=e.clientX-t.x,dy=e.clientY-t.y;if(Math.max(Math.abs(dx),Math.abs(dy))<15){act(t.p,"jump");return;}act(t.p,Math.abs(dx)>Math.abs(dy)?dx>0?"right":"left":dy<0?"jump":"slide")});c.addEventListener("pointercancel",e=>touch.delete(e.pointerId));document.addEventListener("visibilitychange",()=>{if(document.hidden&&(state==="run"||state==="count"))pause()});
function crash(p,o,protectedHit=false){p.hit=.45;p.shake=.42;p.fall=.48;for(let j=0;j<13;j++){const a=j/13*Math.PI*2; p.fragments.push({x:Math.cos(a)*.15,y:.5+Math.sin(a)*.14,vx:Math.cos(a)*(1.1+Math.random()),vy:1.1+Math.random()*2,life:.50+Math.random()*.35,color:j%3===0?"#fff0ac":j%3===1?"#ff6d54":"#6e9cb7"});}sound("hit");
 if(protectedHit){toast(p.board>0?"🛹 Skateboard absorbed the hit!":"⚡ Shield absorbed the hit!");p.board=0;p.boost=0;return;}
 p.hp=Math.max(0,p.hp-1);if(!p.hp){p.dead=true;p.fall=1.1;toast("💥 OUT! Three collisions.");}else toast("💥 Collision "+(3-p.hp)+"/3 · "+p.hp+" life"+(p.hp===1?"":"s")+" left");}
function animateCrash(p,dt){p.shake=Math.max(0,p.shake-dt);p.fall=Math.max(0,p.fall-dt);for(const f of p.fragments){f.x+=f.vx*dt;f.y+=f.vy*dt;f.vy-=7*dt;f.life-=dt;}p.fragments=p.fragments.filter(f=>f.life>0);}
function update(dt){if(state==="crash"){crashWait-=dt;for(const p of players)animateCrash(p,dt);if(crashWait<=0)finish();return;}if(state==="count"){count-=dt;if(count<=0){count=0;state="run";q("announce").textContent="Go!"}return}if(state!=="run")return;
 time+=dt;let base=Math.min(32,17+time*.19);speed=base*(mode===1&&location===1&&players[0]?.nitro>0?1.26:mode===1&&location===1&&players[0]?.brake>0?.58:1);distance+=speed*dt;zoneFlash=Math.max(0,zoneFlash-dt);if(distance>=nextZone){nextZone+=420;setLocation((location+1)%worldNames.length);objects=[];next=10;for(let i=0;i<5;i++)addRow(28+i*20,i===0);for(const p of players){p.y=0;p.vy=0;p.slide=0;p.taken.clear();}}next-=speed*dt;if(next<=0){addRow(108);next=18+rand()*5;}
 objects.forEach(o=>o.z-=speed*dt);
 for(const p of players){animateCrash(p,dt);if(p.dead)continue;p.nitro=Math.max(0,p.nitro-dt);p.brake=Math.max(0,p.brake-dt);p.nitroCooldown=Math.max(0,p.nitroCooldown-dt);p.dist+=speed*dt;p.x+=(lanes[p.lane]-p.x)*Math.min(1,dt*16);if(p.y>0||p.vy>0){p.y=Math.max(0,p.y+p.vy*dt);p.vy-=20.5*dt;if(p.y===0)p.vy=0;}p.slide=Math.max(0,p.slide-dt);p.hit=Math.max(0,p.hit-dt);p.boost=Math.max(0,p.boost-dt);p.magnet=Math.max(0,p.magnet-dt);p.board=Math.max(0,p.board-dt);p.flash=Math.max(0,p.flash-dt);
 for(const o of objects){if(p.taken.has(o.id)||o.z>1.25)continue;if(o.z+(o.type==="train"||o.type==="traffic"?o.len:0)<-1.8){p.taken.add(o.id);continue}let same=Math.abs(p.x-o.x)<1.16||o.type==="coin"&&p.magnet>0;if(!same)continue;
 if(o.type==="coin"){p.coins++;profile.coins++;p.flash=.17;sound("coin");p.taken.add(o.id)}else if(o.type==="power"){p.boost=7;p.taken.add(o.id);sound("power");toast("⚡ Shield active!")}else if(o.type==="magnet"){p.magnet=8;p.taken.add(o.id);sound("power");toast("🧲 Coin magnet active!")}else if(o.type==="board"){p.boards++;p.taken.add(o.id);sound("power");toast("🛹 Skateboard charge collected!")}else {let safe=o.type==="barrier"&&p.y>.78||o.type==="gate"&&p.slide>.01&&p.y<.2;if(!safe){crash(p,o,p.board>0&&location!==1||p.boost>0);if(p.dead){p.taken.add(o.id);break;}}p.taken.add(o.id);}
 }
 p.score=Math.floor(p.dist*2)+p.coins*20;
 }
 objects=objects.filter(o=>o.z+o.len>-4);if(objectsID>10000){for(const p of players){let live=new Set(objects.map(o=>o.id));p.taken=new Set([...p.taken].filter(id=>live.has(id)))}}
 const result=Progress.observeScore(profile,Math.max(...players.map(p=>p.score)));if(result.newGifts.length){save();updateProfileUI();sound("gift");toast("🎁 Milestone "+(result.newGifts.at(-1)*1000).toLocaleString()+"! Gift waiting in your locker.");}if(time-saveAt>2){saveAt=time;save();updateProfileUI();}hud();if(players.every(p=>p.dead)){state="crash";crashWait=.95;}
}
function poly(p,color,outline,width=1){ctx.beginPath();p.forEach(([x,y],i)=>i?ctx.lineTo(x,y):ctx.moveTo(x,y));ctx.closePath();ctx.fillStyle=color;ctx.fill();if(outline){ctx.strokeStyle=outline;ctx.lineWidth=width;ctx.stroke()}}
function line(a,b,color,w=1){ctx.beginPath();ctx.moveTo(a[0],a[1]);ctx.lineTo(b[0],b[1]);ctx.strokeStyle=color;ctx.lineWidth=w;ctx.stroke()}
function ellipse(x,y,rx,ry,color){ctx.beginPath();ctx.ellipse(x,y,Math.max(.1,rx),Math.max(.1,ry),0,0,Math.PI*2);ctx.fillStyle=color;ctx.fill()}
function tint(hex,delta){let c=parseInt(hex.slice(1),16);return "rgb("+[c>>16,(c>>8)&255,c&255].map(v=>clamp(v+delta,0,255)).join(",")+")"}
function shade(points,base,bright=12,dark=-22){const a=points[0],b=points[2];if(Math.hypot(a[0]-b[0],a[1]-b[1])<.01)return base;let g=ctx.createLinearGradient(a[0],a[1],b[0],b[1]);g.addColorStop(0,tint(base,dark));g.addColorStop(.55,base);g.addColorStop(1,tint(base,bright));return g}
function box(proj,x,y,z,w,h,len,colors){let a=proj(x-w/2,y,z),b=proj(x+w/2,y,z),cc=proj(x+w/2,y+h,z),d=proj(x-w/2,y+h,z),e=proj(x-w/2,y,z+len),f=proj(x+w/2,y,z+len),g=proj(x+w/2,y+h,z+len),k=proj(x-w/2,y+h,z+len);poly([e,f,g,k],colors[1]);poly([d,cc,g,k],shade([d,cc,g,k],colors[2],16,-6));if(x<0)poly([b,f,g,cc],shade([b,f,g,cc],colors[1],12,-20));else poly([a,e,k,d],shade([a,e,k,d],colors[1],12,-20));poly([a,b,cc,d],shade([a,b,cc,d],colors[0],18,-18));return [a,b,cc,d]}
function face(proj,x,y,z,w,h,color){poly([proj(x-w/2,y,z),proj(x+w/2,y,z),proj(x+w/2,y+h,z),proj(x-w/2,y+h,z)],color)}
const buildingPal=[["#ad5551","#6d343d","#e29a85"],["#b78966","#84634f","#eac3a1"],["#67727f","#424d59","#a1a5a9"],["#97566a","#674456","#bd8493"],["#8a998a","#596b60","#b4bcb0"]];
function build(proj,x,z,id){
 let w=3.7+mod(id*7,5)*.45,h=4+mod(id*7,8)*.8,len=9,pal=buildingPal[mod(id,5)];box(proj,x,0,z,w,h,len,pal);
 const inner=x+(x<0?w/2:-w/2);
 for(let yy=1.25;yy<h-.6;yy+=1.5){
  for(let col=-1;col<=1;col++){let xx=x+col*w*.24;face(proj,xx,yy-.06,z-.05,w*.19,.81,"#d9e6d9");face(proj,xx,yy,z-.06,w*.15,.69,"#356581");face(proj,xx,yy+.36,z-.07,w*.15,.05,"#9bd7e0");}
  for(let off=1.0;off<len-1;off+=2.2){let z1=z+off,z2=z+off+1.35,a=[proj(inner,yy,z1),proj(inner,yy,z2),proj(inner,yy+.73,z2),proj(inner,yy+.73,z1)];poly(a,shade(a,"#39617e",17,-12),"#c1d2d2",.6);}
 }
 for(let yy=1.1;yy<h;yy+=1.5)line(proj(inner,yy,z),proj(inner,yy,z+len),"#f7dec255",Math.max(.6,proj(inner,yy,z)[2]*.008));
 if(proj(x,0,z)[2]>.12){face(proj,x,.12,z-.05,w*.25,1.0,"#784e4e");face(proj,x,h-.22,z-.06,w*.82,.17,"#f9e7c7");}
 // Roof parapet, storefront awnings and facade ledges provide scale.
 box(proj,x,h,z+.03,w,.16,len-.05,[pal[0],pal[1],pal[2]]);
 if(mod(id,3)===0){let sign=proj(inner,1.5,z+1.6);poly([proj(inner,1.4,z+.25),proj(inner,1.4,z+2.6),proj(inner+(x<0?.64:-.64),1.14,z+2.6),proj(inner+(x<0?.64:-.64),1.14,z+.25)],"#e9b758");}
 if(z>-.8){const a=proj(x<0?-6.1:6.1,0,z+.9),b=proj(x<0?-6.1:6.1,2.2,z+.9);line(a,b,"#35566b",Math.max(1,a[2]*.064));ellipse(b[0],b[1],b[2]*.3,b[2]*.12,"#f8e4a5");}
}
function rail(proj,x,z1,z2){for(let s of [-.55,.55]){poly([proj(x+s-.04,.04,z1),proj(x+s+.04,.04,z1),proj(x+s+.04,.04,z2),proj(x+s-.04,.04,z2)],"#d5dfea");}}
function train(proj,o,p){const x=o.x,z=o.z,col=o.lane===1?["#ffc96b","#c97e44","#fff0cf"]:["#c84b4f","#832b37","#f1b4a9"];let len=o.len;box(proj,x,.12,z,2.65,3.1,len,col);face(proj,x,2.02,z-.02,2.33,.78,"#c8e6e9");face(proj,x,2.09,z-.03,2.18,.65,"#173c5d");face(proj,x,2.55,z-.04,2.18,.07,"#6f9bb3");face(proj,x,2.09,z-.04,.08,.65,"#b9d9e6");face(proj,x,1.17,z-.03,2.38,.23,"#fcf4dd");face(proj,x,.20,z-.03,2.52,.19,"#1c415d");face(proj,x,.91,z-.04,1.3,.07,"#497a97");for(let s of [-1,1]){face(proj,x+s*.79,.54,z-.04,.34,.24,"#f9f7c3");face(proj,x+s*.77,2.95,z-.04,.25,.13,"#476b8f");}let a=proj(x+(x<0?1.33:-1.33),1.9,z+.9),b=proj(x+(x<0?1.33:-1.33),2.6,z+.9);for(let off=1;off<len-1;off+=2.7){let xx=x+(x<0?1.327:-1.327);poly([proj(xx,1.75,z+off),proj(xx,1.75,z+off+1.7),proj(xx,2.55,z+off+1.7),proj(xx,2.55,z+off)],"#174b73","#83c6e5",.6);}}
const carImage=new Image();carImage.src="dash-car.webp?v=4";
function carSprite(proj,x,z,player=false,boost=false,dead=false,tintId=0){
 if(!carImage.complete||!carImage.naturalWidth)return false;const [px,py,u]=proj(x,0,z),width=u*(player?2.28:2.18),height=width*897/1179;
 ellipse(px,py+2,width*.53,Math.max(1,u*.18),"#10243d68");ctx.save();ctx.translate(px,py);ctx.rotate(dead?.12:0);if(boost){let g=ctx.createLinearGradient(0,0,0,u*.7);g.addColorStop(0,"#a9f9ff");g.addColorStop(1,"#a9f9ff00");poly([[-width*.33,0],[-width*.20,0],[-width*.24,u*.6]],g);poly([[width*.20,0],[width*.33,0],[width*.24,u*.6]],g);}
 if(!player)ctx.filter="hue-rotate("+([32,145,235][mod(tintId,3)])+"deg)";ctx.imageSmoothingQuality="high";ctx.drawImage(carImage,244,22,1185,903,-width/2,-height,width,height);ctx.restore();return true;
}
function traffic(proj,o){if(carSprite(proj,o.x,o.z,false,false,false,o.id||0))return;let z=o.z,x=o.x,len=o.len||3.6,cars=[["#dd6858","#96474a","#ffbc83"],["#377fae","#2c5378","#b3e9fa"],["#e7b15e","#926937","#ffe3b0"]],col=cars[mod(o.lane+Math.floor(o.id||0),3)];
 box(proj,x,.23,z,2.15,.72,len,col);box(proj,x,.92,z+.75,1.65,.68,Math.max(.9,len-1.5),[col[0],col[1],col[2]]);face(proj,x,.99,z+.70,1.4,.47,"#233d64");face(proj,x,.31,z-.04,1.95,.22,"#25374c");for(let j of [-1,1]){face(proj,x+j*.75,.62,z-.04,.44,.20,"#ff7f73");face(proj,x+j*.87,.30,z-.04,.23,.23,"#161b2d");}face(proj,x,.56,z-.05,.48,.19,"#e7f6ff");}
function drawCar(proj,p){if(carSprite(proj,p?.x||0,.8,true,p?.nitro>0,p?.dead))return;let [px,py,u]=proj(p?.x||0,0,.8),s=u*.94,dead=p?.dead,boost=p?.nitro>0;
 ctx.save();ellipse(px,py+2,s*1.25,s*.35,"#11243c75");ctx.translate(px,py);ctx.scale(s,s);ctx.rotate(dead?.16:Math.sin(time*5)*.005);
 if(boost){ctx.shadowBlur=.4;ctx.shadowColor="#8cfbff";poly([[-.65,.02],[-.46,.02],[-.51,.65]],"#a9f9ff");poly([[.46,.02],[.65,.02],[.51,.65]],"#a9f9ff");ctx.shadowBlur=0;}
 ellipse(-.90,-.10,.19,.24,"#182236");ellipse(.90,-.10,.19,.24,"#182236");const color=p?.skin?.jacket||"#45a6d8",b=ctx.createLinearGradient(-1,-1.4,1,.3);b.addColorStop(0,"#e7f9ff");b.addColorStop(.22,color);b.addColorStop(1,"#22416b");poly([[-.98,-.14],[-.9,-.85],[-.55,-1.45],[.55,-1.45],[.90,-.85],[.98,-.14],[.74,.11],[-.74,.11]],b,"#a8d9ec",.027);poly([[-.57,-.82],[-.42,-1.27],[.42,-1.27],[.57,-.82]],"#16314f","#7fc6e3",.025);poly([[-.80,-.48],[.80,-.48],[.91,-.18],[-.91,-.18]],"#203953");ellipse(-.65,-.38,.2,.09,"#ff645f");ellipse(.65,-.38,.2,.09,"#ff645f");poly([[-.20,-.39],[.20,-.39],[.20,-.23],[-.20,-.23]],"#faf2bb");ctx.restore();}
function debris(proj,p){if(!p||!p.fragments.length)return;const [px,py,u]=proj(p.x,0,.8);ctx.save();for(let f of p.fragments){ctx.globalAlpha=clamp(f.life*2,0,1);ctx.translate(px+f.x*u,py-f.y*u);ctx.rotate(f.life*9);poly([[-u*.09,-u*.05],[u*.08,-u*.06],[u*.05,u*.09]],f.color);ctx.rotate(-f.life*9);ctx.translate(-px-f.x*u,-py+f.y*u);}ctx.restore();}
function obstacle(proj,o,p){if(o.type==="traffic"){traffic(proj,o);return;}if(o.type==="train"){train(proj,o,p);return}if(o.type==="barrier"){box(proj,o.x,0,o.z,2.45,1.03,.62,["#f36d59","#b84942","#ffd9a0"]);for(let j=-1;j<=1;j++){face(proj,o.x+j*.71,.29,o.z-.03,.32,.47,"#fff0cb")}return;}if(o.type==="gate"){box(proj,o.x-1.15,0,o.z,.25,2.75,.7,["#f4a14a","#bd703c","#fff0be"]);box(proj,o.x+1.15,0,o.z,.25,2.75,.7,["#f4a14a","#bd703c","#fff0be"]);box(proj,o.x,1.3,o.z,2.55,1.15,.59,["#ff765d","#b34e40","#ffdda0"]);for(let j=-1;j<=1;j++)face(proj,o.x+j*.69,1.52,o.z-.02,.35,.44,"#ffe5a9");return}
let y=o.type==="power"||o.type==="magnet"||o.type==="board"?1.25:1.08,[x,py,s]=proj(o.x,y,o.z);let r=s*(o.type==="coin"?.32:.44);if(r<.5)return;ctx.save();ctx.shadowBlur=r*.6;ctx.shadowColor=o.type==="coin"?"#ffd674":o.type==="magnet"?"#ffa6d5":"#72fff7";if(o.type==="coin"){let rx=Math.max(r*.25,r*Math.abs(Math.cos((time+o.id*.12)*5)));ellipse(x,py,rx,r,"#c77820");ellipse(x-r*.06,py-r*.04,rx*.84,r*.86,"#ffca54");ellipse(x-r*.08,py-r*.05,rx*.55,r*.58,"#f6a52e");ctx.strokeStyle="#fff5bb";ctx.lineWidth=Math.max(.6,r*.1);ctx.beginPath();ctx.ellipse(x-r*.05,py-r*.08,rx*.73,r*.73,0,0,Math.PI*2);ctx.stroke()}else if(o.type==="board"){ellipse(x,py,r*1.15,r*.38,"#88f7e5");ellipse(x-r*.72,py+r*.35,r*.19,r*.22,"#d7f3ff");ellipse(x+r*.72,py+r*.35,r*.19,r*.22,"#d7f3ff");line([x-r*.6,py],[x+r*.6,py],"#fae5a6",Math.max(1,r*.13));}else if(o.type==="magnet"){ctx.strokeStyle="#ff9bbf";ctx.lineWidth=Math.max(1,r*.35);ctx.beginPath();ctx.arc(x,py,r*.65,0,Math.PI);ctx.stroke();line([x-r*.65,py],[x-r*.65,py-r*.7],"#ffeff8",r*.35);line([x+r*.65,py],[x+r*.65,py-r*.7],"#ffeff8",r*.35);}else{poly([[x,py-r*1.18],[x+r,py],[x,py+r*1.18],[x-r,py]],"#5ae7df","#ddfff5",r*.1);poly([[x,py-r],[x+r,py],[x,py+r]],"#2d9eb2")}ctx.restore();}
const atlas=new Image();atlas.src="dash-runner.webp?v=brand-1";
const frames=[[126,7,200,422],[588,6,186,414],[1027,6,200,422],[1464,6,191,423],[107,453,253,346],[451,549,418,290],[956,461,332,403],[1472,448,173,428]];
const previewMotion=typeof matchMedia==="function"&&!matchMedia("(prefers-reduced-motion: reduce)").matches;
let lockerPreviewFrame=-1;
function paintPortrait(canvas,skin,frame=7,phase=0){
 const g=canvas.getContext("2d");if(!g)return;
 const image=spriteFor(skin);if(!image)return;const [sx,sy,sw,sh]=frames[frame];
 // Canvas has a stable aspect ratio; scale source uniformly; feet stay grounded.
 const scale=Math.min(174/sw,203/428),width=sw*scale,height=sh*scale,base=211;
 g.clearRect(0,0,180,220);g.save();
 g.translate(90,base);g.rotate(frame===7?Math.sin(phase)*.013:0);
 g.drawImage(image,sx,sy,sw,sh,-width/2,-height,width,height);g.restore();
 canvas.dataset.pose=String(frame);
}
function drawLockerThumb(button,skin,id){
 const thumb=document.createElement("canvas");thumb.width=180;thumb.height=220;thumb.className="runner-portrait";thumb.setAttribute("aria-hidden","true");
 paintPortrait(thumb,skin);const old=button.querySelector("svg");if(old)old.replaceWith(thumb);
}
function animateLocker(now){
 if(q("locker").hidden||!previewMotion)return;let tick=Math.floor(now/100);
 if(tick===lockerPreviewFrame)return;lockerPreviewFrame=tick;
 for(const b of q("skin-grid").querySelectorAll(".skin:not(:disabled)")){
  const portrait=b.querySelector("canvas");if(!portrait)continue;let selected=b.matches(":hover,:focus-visible")||b.getAttribute("aria-pressed")==="true";
  // Equipped preview demonstrates the real running animation in place; other runners stand at rest.
  const frame=selected?Math.floor(now/115)%4:7;
  if(selected||portrait.dataset.pose!=="7")paintPortrait(portrait,skins[Number(b.dataset.skin)],frame,now/600);
 }
}
const variants=new Map(),skinHue=[0,146,48,-38,0,-14,113,159];
function spriteFor(skin){
 if(!atlas.complete||!atlas.naturalWidth)return null;let id=skins.indexOf(skin);if(id<=0)return atlas;if(variants.has(id))return variants.get(id);
 // Recolor only the cyan/blue jacket and equipment in-game; preserve the original skin and cap.
 const off=document.createElement("canvas");off.width=atlas.naturalWidth;off.height=atlas.naturalHeight;const k=off.getContext("2d",{willReadFrequently:true});k.drawImage(atlas,0,0);let pixels=k.getImageData(0,0,off.width,off.height),d=pixels.data;const target=skin.jacket.slice(1),rr=parseInt(target.slice(0,2),16),gg=parseInt(target.slice(2,4),16),bb=parseInt(target.slice(4,6),16);
 const cap=parseInt(skin.cap.slice(1),16), capRGB=[cap>>16,(cap>>8)&255,cap&255], width=off.width;
 // Jacket, equipment & headwear variations retain the hand-rendered fabric/shadow detail.
 for(let i=0;i<d.length;i+=4){if(d[i+3]<16)continue;let r=d[i],g=d[i+1],b=d[i+2];if(b>r*1.22&&b>g*.94&&b-r>23){const brightness=(r+g+b)/3,alpha=clamp((b-r-23)/38,0,1)*.88;let l=brightness/110;d[i]=r*(1-alpha)+clamp(rr*l,0,255)*alpha;d[i+1]=g*(1-alpha)+clamp(gg*l,0,255)*alpha;d[i+2]=b*(1-alpha)+clamp(bb*l,0,255)*alpha;}
  else if(r>g*1.10&&g>b*1.55&&r-b>60){const x=(i/4)%width,y=Math.floor(i/4/width);const top=frames.some(([sx,sy,sw,sh])=>x>=sx&&x<sx+sw&&y>=sy&&y<sy+sh*.16);if(top){let q=clamp((r-b-60)/45,0,.94),l=(r+g+b)/370;[r,g,b].forEach((v,j)=>d[i+j]=v*(1-q)+clamp(capRGB[j]*l,0,255)*q);}}
 }
 k.putImageData(pixels,0,0);variants.set(id,off);return off;
}
function drawRunnerSprite(proj,p,phase){
 let skin=p?.skin||skins[profile.selected],image=spriteFor(skin);if(!image)return false;
 let x=p?.x||0,y=p?.y||0,board=p?.board>0||location===2,slide=p?.slide>0,dead=p?.dead;
 let [px,ground,unit]=proj(x,0,.8),phaseTime=state==="menu"?performance.now()*.001:time*13.0,frame=state==="menu"&&!board?7:dead||slide?5:y>.12?4:board?6:Math.floor(phaseTime)%4;
 let [sx,sy,sw,sh]=frames[frame],scale=unit*2.12/424,dh=sh*scale,dw=sw*scale,feet=ground-y*unit;
 ellipse(px,ground+2,unit*.47,unit*.16,"#162d4870");
 ctx.save();ctx.translate(px,feet);ctx.globalAlpha=dead?.62:p?.hit>0?.70+.30*Math.abs(Math.sin(time*22)):1;
 let wobble=dead?1.10:p?.fall>0?p.fall*.8:board?Math.sin(time*5)*.045:state==="menu"?Math.sin(phaseTime*1.75)*.018:Math.sin(phaseTime*Math.PI/2)*.023;const steering=p?clamp((lanes[p.lane]-p.x)*.07,-.17,.17):0;ctx.rotate(wobble+steering);let bob=board?-Math.sin(time*7)*unit*.035:state==="run"&&!slide&&y<.1?-Math.abs(Math.sin(phaseTime*Math.PI/2))*unit*.028:0;
 ctx.imageSmoothingEnabled=true;ctx.imageSmoothingQuality="high";ctx.drawImage(image,sx,sy,sw,sh,-dw/2,-dh+bob,dw,dh);
 if(p?.boost>0||p?.magnet>0){ctx.lineWidth=Math.max(1,unit*.033);ctx.strokeStyle=p.magnet>0?"#ffafd8":"#9bfff1";ctx.beginPath();ctx.ellipse(0,-dh*.5,dw*.62,dh*.55,0,0,Math.PI*2);ctx.stroke();}ctx.restore();return true;
}
function runner(proj,p,col,phase){if(drawRunnerSprite(proj,p,phase))return;const skin=p?.skin||skins[profile.selected],board=p?.board>0||location===2,colored=p?.color||skin.jacket,x=p?.x||0,y=p?.y||0,slide=p?.slide>0,dead=p?.dead,[px,ground,unit]=proj(x,0,.8),s=unit*.81;ctx.save();ellipse(px,ground+3,s*.62,s*.19,"#243f5b65");ctx.translate(px,ground-y*unit-(board?s*.09:0));ctx.scale(s,s);ctx.globalAlpha=dead?.35:p?.hit>0?.5+.5*Math.abs(Math.sin(time*15)):1;
 let bob=Math.sin(phase*2)*.05,tilt=slide?.65:0;ctx.rotate(dead?.98:tilt+(p?.fall||0)*.36);const footY=slide?-.23:0,hip=slide?-.74:-.98,top=slide?-1.32:-1.87,head=slide?-1.48:-2.11;const swing=board?0.45:Math.sin(phase);
 if(board){ctx.save();ctx.shadowColor=skin.board;ctx.shadowBlur=.25;ellipse(0,.08,.66,.12,skin.board);ellipse(-.38,.18,.11,.1,"#102b4e");ellipse(.38,.18,.11,.1,"#102b4e");line([-.49,.05],[.49,.05],skin.accent,.055);ctx.restore();}
 function limb(a,b,c,width,color){ctx.lineCap="round";ctx.lineJoin="round";ctx.strokeStyle=color;ctx.lineWidth=width;ctx.beginPath();ctx.moveTo(...a);ctx.lineTo(...b);ctx.lineTo(...c);ctx.stroke()}
 for(const k of [-1,1]){let v=swing*k,leg=slide?.15:v*.26;limb([k*.17,hip+bob],[k*.25+leg,-.53+Math.max(0,-v)*.18],[k*.20+leg*.6,footY-Math.max(0,v)*.34],.22,skin.pants);ellipse(k*.20+leg*.6,footY-Math.max(0,v)*.34,.17,.09,skin.accent);}
 // Animated sleeves and hands; backpack and jacket have layered color and highlights.
 for(const k of [-1,1]){let v=swing*k;limb([k*.34,top+.16+bob],[k*.48+v*.08,top+.53+v*.12],[k*.35+v*.14,top+.75-v*.21],.19,colored);ellipse(k*.35+v*.14,top+.75-v*.21,.1,.12,skin.skin);}
 ctx.beginPath();ctx.moveTo(-.39,top+.14+bob);ctx.quadraticCurveTo(-.44,hip-.17,-.24,hip+.04);ctx.lineTo(.24,hip+.04);ctx.quadraticCurveTo(.44,hip-.17,.39,top+.14+bob);ctx.quadraticCurveTo(.28,top-.08,-.28,top-.08);ctx.closePath();let jacket=ctx.createLinearGradient(-.42,top,.4,hip);jacket.addColorStop(0,"#e8f7ff");jacket.addColorStop(.20,colored);jacket.addColorStop(1,"#23426a");ctx.fillStyle=jacket;ctx.fill();
 poly([[-.27,top+.26],[.27,top+.26],[.31,hip-.05],[-.31,hip-.05]],"#eef7ff");poly([[-.21,top+.28],[.21,top+.28],[.23,hip-.07],[-.23,hip-.07 ]],skin.pack);ctx.fillStyle=skin.accent;ctx.fillRect(-.17,top+.43,.34,.095);ctx.fillStyle=skin.board;ctx.fillRect(-.16,hip-.2,.32,.09);
 ellipse(0,head+bob,.29,.36,skin.skin);ellipse(-.29,head+.07+bob,.075,.11,skin.skin);ellipse(.29,head+.07+bob,.075,.11,skin.skin);ellipse(0,head-.10+bob,.31,.27,skin.hair);
 if(skin.look==="helmet"){ellipse(0,head-.18+bob,.36,.34,skin.cap);ellipse(.03,head+.02+bob,.34,.09,skin.accent);}
 else if(skin.look==="hood"){ellipse(0,head-.03+bob,.39,.42,colored);ellipse(0,head+.02+bob,.25,.33,skin.hair);}
 else if(skin.look==="beanie"){ellipse(0,head-.21+bob,.32,.30,skin.cap);ellipse(0,head-.04+bob,.33,.075,skin.accent);ellipse(0,head-.46+bob,.10,.12,skin.cap);}
 else if(skin.look==="visor"){ellipse(0,head-.16+bob,.33,.24,skin.cap);ellipse(0,head-.045+bob,.37,.09,skin.accent);}
 else{poly([[-.30,head-.14],[-.24,head-.42],[.15,head-.49],[.33,head-.22],[.29,head-.04],[-.3,head-.04]],skin.cap);ellipse(.03,head-.07+bob,.34,.07,skin.accent);}
 if(p?.boost>0||p?.magnet>0){ctx.strokeStyle=p?.magnet>0?"#ffafd8":"#90fff1";ctx.lineWidth=.06;ctx.beginPath();ctx.ellipse(0,-1.2,.7,1.42,0,0,Math.PI*2);ctx.stroke()}ctx.restore();}
function palm(proj,x,z,id){const a=proj(x,0,z),b=proj(x+.35,3.8,z);line(a,b,"#8e6046",Math.max(2,b[2]*.22));for(let j=0;j<7;j++){let angle=j/7*Math.PI*2+id*.7,xx=x+.35+Math.cos(angle)*1.9,zz=z+Math.sin(angle)*1.8;poly([b,proj(xx,3.5,zz),proj(xx*.8+x*.2,3.15,zz+.25),b],"#3d9b78");}ellipse(b[0],b[1],b[2]*.3,b[2]*.20,"#e0bb6a");}
function renderView(vx,vy,w,h,p,index){ctx.save();ctx.translate(vx,vy);ctx.beginPath();ctx.rect(0,0,w,h);ctx.clip();
 let horizon=h*.25,near=h*.87,unit=Math.min(w*.13,h*.16),cx=w/2+(p?.shake||0)*Math.sin(time*80)*unit*.21,camera=(near-horizon)/unit,focus=13,cameraX=(p?.x||0)*.19;
 const proj=(x,y,z)=>{z=Math.max(-3.9,z);let s=unit*focus/(focus+z);return[cx+(x-cameraX)*s,horizon+(camera-y)*s,s]};
 const zones=[["#603942","#de9183","#efc7af","#82746d"],["#424454","#b47a85","#f5bd98","#9a8177"],["#774a67","#e9a298","#ffe0b0","#b58d80"]],zi=Math.floor(distance/620)%zones.length,m=clamp((distance%620-500)/120,0,1),za=zones[zi],zb=zones[(zi+1)%zones.length];const blend=(a,b,t)=>{let x=parseInt(a.slice(1),16),y=parseInt(b.slice(1),16);return "rgb("+[16,8,0].map(k=>Math.round(((x>>k)&255)*(1-t)+((y>>k)&255)*t)).join(",")+")"};const sky=ctx.createLinearGradient(0,0,0,h);[0,.39,.70,1].forEach((stop,i)=>sky.addColorStop(stop,blend(za[i],zb[i],m)));ctx.fillStyle=sky;ctx.fillRect(0,0,w,h);
 ellipse(w*.81,h*.12,w*.065,w*.065,"#fff2c1");for(let i=0;i<6;i++){let x=mod(i*173+distance*.035,w+90)-40,y=h*.08+mod(i*37,60);ellipse(x,y,w*.055,h*.017,"#f6ffff9c");ellipse(x+w*.032,y-h*.009,w*.037,h*.019,"#f6ffffa6")}
 // Skyline and atmospheric depth.
 for(let i=0;i<15;i++){let ww=w/13,xx=i*ww-w*.05,hh=h*(.05+mod(i*13,6)*.017);ctx.fillStyle=i%2?"#91b7c9":"#9ac4d0";ctx.fillRect(xx,horizon-hh,ww*.77,hh+5);}
 poly([proj(-6.6,0,150),proj(6.6,0,150),proj(6.6,0,-3.3),proj(-6.6,0,-3.3)],"#465665");
 for(let lane of lanes){let pts=[proj(lane-1.56,.015,135),proj(lane+1.56,.015,135),proj(lane+1.56,.015,-3.3),proj(lane-1.56,.015,-3.3)],base=location===1?"#414c61":location===2?"#b98e66":"#8b8881";poly(pts,shade(pts,base,19,-19));if(location===0)rail(proj,lane,-3.3,135);}
 if(location===1){for(let split of [-1.6,1.6])for(let z=125-mod(distance,8);z>-3.2;z-=8)poly([proj(split-.05,.03,z),proj(split+.05,.03,z),proj(split+.05,.03,z+3),proj(split-.05,.03,z+3)],"#ebf8f8");}
 let off=mod(distance,2.5);if(location!==1)for(let z=130-off;z>-3.4;z-=2.5){for(let lane of lanes){poly([proj(lane-1.1,.025,z),proj(lane+1.1,.025,z),proj(lane+1.1,.025,z+.32),proj(lane-1.1,.025,z+.32)],location===2?"#89624c":"#6c584e");}}
 for(let side of [-1,1]){poly([proj(side*5.5,0,135),proj(side*12,0,135),proj(side*12,0,-3.3),proj(side*5.5,0,-3.3)],"#e4b584");poly([proj(side*5.3,.16,135),proj(side*5.55,.16,135),proj(side*5.55,.16,-3.3),proj(side*5.3,.16,-3.3)],"#fff1c7")}
 const scene=[];let shift=mod(distance,15),row=Math.floor(distance/15);
 if(location===2){poly([proj(-6.0,0,145),proj(-30,0,145),proj(-30,0,-3.5),proj(-6.0,0,-3.5)],"#52b8d0");for(let i=0;i<7;i++)scene.push({type:"palm",z:i*19-mod(distance,19),x:-6.0,id:row+i});for(let i=0;i<7;i++)scene.push({type:"palm",z:i*19-mod(distance,19),x:6.5,id:row+i+2});}
 else for(let i=0;i<9;i++)for(let side of [-1,1])scene.push({type:"building",z:i*15-shift,x:side*8.4,id:row+i+(side===1?19:0)});
 const demo=state==="menu"?[{type:"train",x:-3.2,lane:0,z:14,len:13},{type:"train",x:3.2,lane:2,z:31,len:13},{type:"barrier",x:0,lane:1,z:38,len:1},{type:"coin",x:0,lane:1,z:7},{type:"coin",x:0,lane:1,z:11},{type:"coin",x:0,lane:1,z:15}]:objects;
 for(const o of demo){if(o.z>-2.9&&o.z<135&&(!p||!p.taken.has(o.id)||o.type==="train"))scene.push(o)}
 scene.sort((a,b)=>b.z-a.z);
 for(const o of scene){if(o.type==="building"){if(o.z>-3.8)build(proj,o.x,o.z,o.id)}else if(o.type==="palm"){if(o.z>-3.8)palm(proj,o.x,o.z,o.id)}else obstacle(proj,o,p)}
 // Running pose is built from independently animated joints at ground level.
 if(location===1)drawCar(proj,p);else runner(proj,p,p?.color||palette[index],time*11+(state==="menu"?performance.now()*.005:0));debris(proj,p);
 const vign=ctx.createRadialGradient(w*.5,h*.48,h*.16,w*.5,h*.48,Math.hypot(w,h)*.54);vign.addColorStop(0,"#182d4b00");vign.addColorStop(.8,"#182d4b0b");vign.addColorStop(1,"#182d4b3a");ctx.fillStyle=vign;ctx.fillRect(0,0,w,h);if(state==="run"&&(location===1&&p?.nitro>0||p?.board>0)){ctx.save();ctx.globalAlpha=.20;for(let j=0;j<7;j++){let f=mod(j/7+time*2.2,1),a=proj(j%2?4.8:-4.8,.13,28-f*26),b=proj(j%2?4.8:-4.8,.13,32-f*26);line(a,b,"#b1ffff",Math.max(1,a[2]*.035));}ctx.restore();}if(zoneFlash>0){ctx.fillStyle="rgba(231,247,255,"+Math.min(.22,zoneFlash*.18)+")";ctx.fillRect(0,0,w,h);}if(p?.flash>0){ctx.fillStyle="#ffdf7930";ctx.fillRect(0,0,w,h)}
 if(p?.hit>0){ctx.strokeStyle="#ff6e61";ctx.lineWidth=4;ctx.strokeRect(2,2,w-4,h-4)}
 if(mode===2){ctx.fillStyle="#142341b5";ctx.fillRect(8,h*.12,85,27);ctx.font="700 "+Math.max(10,Math.min(14,w*.035))+"px system-ui";ctx.textAlign="left";ctx.fillStyle=palette[index];ctx.fillText("PLAYER "+(index+1),14,h*.12+18)}
 ctx.restore();}
function render(){ctx.clearRect(0,0,W,H);if(mode===2&&players.length===2){if(W>=H){renderView(0,0,W/2,H,players[0],0);renderView(W/2,0,W/2,H,players[1],1);ctx.fillStyle="#e8f8ff";ctx.fillRect(W/2-1,0,2,H)}else{renderView(0,0,W,H/2,players[0],0);renderView(0,H/2,W,H/2,players[1],1);ctx.fillStyle="#e8f8ff";ctx.fillRect(0,H/2-1,W,2)}}else renderView(0,0,W,H,players[0],0);
 if(state==="count"||state==="pause"){ctx.fillStyle="#102d5555";ctx.fillRect(0,0,W,H);ctx.textAlign="center";ctx.font="700 "+Math.min(W*.19,H*.24)+"px system-ui";ctx.lineWidth=7;ctx.strokeStyle="#18395c";ctx.strokeText(state==="pause"?"PAUSED":Math.ceil(count),W/2,H*.53);ctx.fillStyle="#fff1b3";ctx.fillText(state==="pause"?"PAUSED":Math.ceil(count),W/2,H*.53);}
 c.dataset.renderPose=state==="run"?String(Math.floor(time*13)%4):"idle";c.dataset.state=state;c.dataset.mode=String(mode);c.dataset.distance=String(Math.floor(distance));c.dataset.p1lane=String(players[0]?.lane??1);c.dataset.p1jump=String((players[0]?.y??0)>.1);c.dataset.p1slide=String((players[0]?.slide??0)>0);c.dataset.p1board=String((players[0]?.board??0)>0);c.dataset.skin=skins[profile.selected].name;c.dataset.gifts=String(profile.gifts.length);c.dataset.location=String(location);c.dataset.p1hp=String(players[0]?.hp??3);
}
function frame(now){let dt=Math.min(.05,(now-last)/1000||0);last=now;update(dt);if(!document.hidden){let began=performance.now();render();animateLocker(now);renderMs=renderMs*.96+(performance.now()-began)*.04;if(++renderSamples%120===0){let nextScale=resolutionScale;if(renderMs>25)nextScale=Math.max(.63,resolutionScale-.10);else if(renderMs<11)nextScale=Math.min(1,resolutionScale+.06);if(Math.abs(nextScale-resolutionScale)>.01){resolutionScale=nextScale;fit();}}}requestAnimationFrame(frame)}requestAnimationFrame(frame);
})();
