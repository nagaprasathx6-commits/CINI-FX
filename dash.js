(() => {
"use strict";
const q=id=>document.getElementById(id),c=q("game"),ctx=c.getContext("2d"),clamp=(v,a,b)=>Math.max(a,Math.min(b,v)),mod=(n,m)=>((n%m)+m)%m;
let W=1,H=1,players=[],mode=1,state="menu",distance=0,speed=16,last=0,count=3,next=12,seed=1,objects=[],best=0,time=0,touch=new Map();
const lanes=[-3.2,0,3.2],palette=["#1d8bd9","#ff805d"];
try{best=+localStorage.getItem("cini-dash-record")||0}catch{}q("best").textContent=best;
function fit(){const r=c.getBoundingClientRect(),d=Math.min(2,devicePixelRatio||1);W=Math.max(1,Math.round(r.width*d));H=Math.max(1,Math.round(r.height*d));if(c.width!==W||c.height!==H){c.width=W;c.height=H;}}
new ResizeObserver(fit).observe(c);fit();
function rand(){seed=(Math.imul(1664525,seed)+1013904223)>>>0;return seed/4294967296}
function player(i){return {lane:1,x:0,y:0,vy:0,slide:0,hp:3,coins:0,score:0,hit:0,boost:0,dead:false,flash:0,color:palette[i],taken:new Set(),dist:0}}
function addRow(z,initial=false){let lane=Math.floor(rand()*3),safe=(lane+1+Math.floor(rand()*2))%3,type=initial?"barrier":["train","barrier","gate"][Math.floor(rand()*3)];
 objects.push({id:objectsID++,x:lanes[lane],lane,z,type,len:type==="train"?12:1.2});
 if(!initial&&rand()<.38){const second=3-lane-safe;objects.push({id:objectsID++,x:lanes[second],lane:second,z:z+3,type:rand()<.55?"barrier":"gate",len:1.2});}
 for(let j=0;j<5;j++)objects.push({id:objectsID++,lane:safe,x:lanes[safe],z:z-10+j*2.4,type:"coin",len:.2});
 if(!initial&&rand()<.16)objects.push({id:objectsID++,lane:safe,x:lanes[safe],z:z+7,type:"power",len:.6});
}
let objectsID=0;
function start(n){mode=n;players=Array.from({length:n},(_,i)=>player(i));seed=Date.now()>>>0;distance=0;speed=16;next=9;objects=[];objectsID=0;time=0;count=3;for(let i=0;i<5;i++)addRow(22+i*19,i===0);state="count";q("hud2").hidden=n===1;q("control2").hidden=n===1;q("overlay").hidden=true;q("pause").textContent="Ⅱ";q("pause").setAttribute("aria-label","Pause");document.activeElement?.blur();hud();q("announce").textContent="Run starting";}
function menu(){state="menu";mode=1;players=[];distance=0;objects=[];q("hud2").hidden=true;q("control2").hidden=true;q("score1").textContent="0000";q("coins1").textContent="0";q("hp1").textContent="●●●";q("mode-label").textContent="METRO RUSH / SEASON 01";q("modal-title").replaceChildren(document.createTextNode("Run the"),document.createElement("br"),Object.assign(document.createElement("b"),{textContent:"city."}));q("modal-copy").textContent="Dodge trains, jump barriers, slide under gates and collect golden coins. Swipe to play or use the keyboard.";q("solo").textContent="▶ Play solo";q("duo").textContent="2-player local";q("overlay").hidden=false;}
function finish(){state="end";let hi=Math.max(...players.map(p=>p.score));if(hi>best){best=hi;try{localStorage.setItem("cini-dash-record",best)}catch{}q("best").textContent=best}let desc=mode===1?"Score "+players[0].score+" · "+players[0].coins+" coins · "+Math.floor(players[0].dist)+" m":players[0].score===players[1].score?"Tie! "+players[0].score+" points each.":"Player "+(players[0].score>players[1].score?1:2)+" wins! "+players[0].score+" – "+players[1].score;q("modal-title").textContent="Great run!";q("mode-label").textContent="FINAL SCORE";q("modal-copy").textContent=desc+" · Record "+best;q("solo").textContent="▶ Play again";q("duo").textContent="2-player rematch";q("overlay").hidden=false;q("announce").textContent=desc;}
function hud(){players.forEach((p,i)=>{q("score"+(i+1)).textContent=String(p.score).padStart(4,"0");q("coins"+(i+1)).textContent=p.coins;q("hp"+(i+1)).textContent=p.dead?"OUT":p.boost>0?"⚡":"●".repeat(p.hp)});}
function act(i,a){const p=players[i];if(!p||p.dead||!(state==="run"||state==="count"))return;if(a==="left"||a==="right")p.lane=clamp(p.lane+(a==="right"?1:-1),0,2);if(a==="jump"&&p.y<=.03&&p.slide<=0){p.vy=8.1;p.y=.025;}if(a==="slide"){if(p.y>.05){p.vy=-10;}p.slide=.77;}}
function pause(){if(state==="run"||state==="count"){state="pause";q("pause").textContent="▶";q("pause").setAttribute("aria-label","Resume");}else if(state==="pause"){state=count>0?"count":"run";q("pause").textContent="Ⅱ";q("pause").setAttribute("aria-label","Pause")}}
q("solo").onclick=()=>start(1);q("duo").onclick=()=>start(2);q("menu").onclick=menu;q("pause").onclick=pause;
document.querySelectorAll("[data-p]").forEach(b=>{b.addEventListener("pointerdown",e=>{e.preventDefault();act(+b.dataset.p,b.dataset.action)});b.addEventListener("click",e=>{if(e.detail===0)act(+b.dataset.p,b.dataset.action)})});
document.addEventListener("keydown",e=>{if(e.repeat)return;let k=e.key.toLowerCase();const keys={a:"left",d:"right",w:"jump",s:"slide",arrowleft:"left",arrowright:"right",arrowup:"jump",arrowdown:"slide"};if(keys[k]){e.preventDefault();act(k.startsWith("arrow")&&mode===2?1:0,keys[k]);}else if(k==="p"||k===" "&&!e.target.closest("button,a")){e.preventDefault();pause()}});
c.addEventListener("pointerdown",e=>{if(state!=="run"&&state!=="count")return;let r=c.getBoundingClientRect(),split=mode===2,p=split?(r.width>=r.height?Math.floor((e.clientX-r.left)/r.width*2):Math.floor((e.clientY-r.top)/r.height*2)):0;touch.set(e.pointerId,{x:e.clientX,y:e.clientY,p:clamp(p,0,mode-1)});c.setPointerCapture(e.pointerId)});
c.addEventListener("pointerup",e=>{let t=touch.get(e.pointerId);if(!t)return;touch.delete(e.pointerId);let dx=e.clientX-t.x,dy=e.clientY-t.y;if(Math.max(Math.abs(dx),Math.abs(dy))<15){act(t.p,"jump");return;}act(t.p,Math.abs(dx)>Math.abs(dy)?dx>0?"right":"left":dy<0?"jump":"slide")});c.addEventListener("pointercancel",e=>touch.delete(e.pointerId));document.addEventListener("visibilitychange",()=>{if(document.hidden&&(state==="run"||state==="count"))pause()});
function update(dt){if(state==="count"){count-=dt;if(count<=0){count=0;state="run";q("announce").textContent="Go!"}return}if(state!=="run")return;
 time+=dt;speed=Math.min(31,16+time*.16);distance+=speed*dt;next-=speed*dt;if(next<=0){addRow(108);next=18+rand()*5;}
 objects.forEach(o=>o.z-=speed*dt);
 for(const p of players){if(p.dead)continue;p.dist+=speed*dt;p.x+=(lanes[p.lane]-p.x)*Math.min(1,dt*16);if(p.y>0||p.vy>0){p.y=Math.max(0,p.y+p.vy*dt);p.vy-=20.5*dt;if(p.y===0)p.vy=0;}p.slide=Math.max(0,p.slide-dt);p.hit=Math.max(0,p.hit-dt);p.boost=Math.max(0,p.boost-dt);p.flash=Math.max(0,p.flash-dt);
 for(const o of objects){if(p.taken.has(o.id)||o.z>1.25)continue;if(o.z+(o.type==="train"?o.len:0)<-1.8){p.taken.add(o.id);continue}let same=Math.abs(p.x-o.x)<1.16;if(!same)continue;
 if(o.type==="coin"){p.coins++;p.flash=.17;p.taken.add(o.id)}else if(o.type==="power"){p.boost=7;p.taken.add(o.id)}else {let safe=o.type==="barrier"&&p.y>.78||o.type==="gate"&&p.slide>.01&&p.y<.2;if(!safe&&p.hit<=0&&p.boost<=0){p.hp--;p.hit=1.1;if(!p.hp)p.dead=true}p.taken.add(o.id);}
 }
 p.score=Math.floor(p.dist*2)+p.coins*20;
 }
 objects=objects.filter(o=>o.z+o.len>-4);if(objectsID>10000){for(const p of players){let live=new Set(objects.map(o=>o.id));p.taken=new Set([...p.taken].filter(id=>live.has(id)))}}
 hud();if(players.every(p=>p.dead))finish();
}
function poly(p,color,outline,width=1){ctx.beginPath();p.forEach(([x,y],i)=>i?ctx.lineTo(x,y):ctx.moveTo(x,y));ctx.closePath();ctx.fillStyle=color;ctx.fill();if(outline){ctx.strokeStyle=outline;ctx.lineWidth=width;ctx.stroke()}}
function line(a,b,color,w=1){ctx.beginPath();ctx.moveTo(a[0],a[1]);ctx.lineTo(b[0],b[1]);ctx.strokeStyle=color;ctx.lineWidth=w;ctx.stroke()}
function ellipse(x,y,rx,ry,color){ctx.beginPath();ctx.ellipse(x,y,Math.max(.1,rx),Math.max(.1,ry),0,0,Math.PI*2);ctx.fillStyle=color;ctx.fill()}
function tint(hex,delta){let c=parseInt(hex.slice(1),16);return "rgb("+[c>>16,(c>>8)&255,c&255].map(v=>clamp(v+delta,0,255)).join(",")+")"}
function shade(points,base,bright=12,dark=-22){const a=points[0],b=points[2];if(Math.hypot(a[0]-b[0],a[1]-b[1])<.01)return base;let g=ctx.createLinearGradient(a[0],a[1],b[0],b[1]);g.addColorStop(0,tint(base,dark));g.addColorStop(.55,base);g.addColorStop(1,tint(base,bright));return g}
function box(proj,x,y,z,w,h,len,colors){let a=proj(x-w/2,y,z),b=proj(x+w/2,y,z),cc=proj(x+w/2,y+h,z),d=proj(x-w/2,y+h,z),e=proj(x-w/2,y,z+len),f=proj(x+w/2,y,z+len),g=proj(x+w/2,y+h,z+len),k=proj(x-w/2,y+h,z+len);poly([e,f,g,k],colors[1]);poly([d,cc,g,k],shade([d,cc,g,k],colors[2],16,-6));if(x<0)poly([b,f,g,cc],shade([b,f,g,cc],colors[1],12,-20));else poly([a,e,k,d],shade([a,e,k,d],colors[1],12,-20));poly([a,b,cc,d],shade([a,b,cc,d],colors[0],18,-18));return [a,b,cc,d]}
function face(proj,x,y,z,w,h,color){poly([proj(x-w/2,y,z),proj(x+w/2,y,z),proj(x+w/2,y+h,z),proj(x-w/2,y+h,z)],color)}
const buildingPal=[["#db835e","#b75f56","#f6b37f"],["#e8ba72","#b89a64","#ffdc96"],["#74a7bb","#518ba8","#aad7cf"],["#c58bbe","#a46da2","#e4b0d4"],["#71b59d","#448f82","#a8d5b1"]];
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
function train(proj,o,p){const x=o.x,z=o.z,col=o.lane===1?["#ffc96b","#c97e44","#fff0cf"]:["#4b9ada","#216fa3","#aee8ff"];let len=o.len;box(proj,x,.12,z,2.65,3.1,len,col);face(proj,x,2.02,z-.02,2.33,.78,"#c8e6e9");face(proj,x,2.09,z-.03,2.18,.65,"#173c5d");face(proj,x,2.55,z-.04,2.18,.07,"#6f9bb3");face(proj,x,2.09,z-.04,.08,.65,"#b9d9e6");face(proj,x,1.17,z-.03,2.38,.23,"#fcf4dd");face(proj,x,.20,z-.03,2.52,.19,"#1c415d");face(proj,x,.91,z-.04,1.3,.07,"#497a97");for(let s of [-1,1]){face(proj,x+s*.79,.54,z-.04,.34,.24,"#f9f7c3");face(proj,x+s*.77,2.95,z-.04,.25,.13,"#476b8f");}let a=proj(x+(x<0?1.33:-1.33),1.9,z+.9),b=proj(x+(x<0?1.33:-1.33),2.6,z+.9);for(let off=1;off<len-1;off+=2.7){let xx=x+(x<0?1.327:-1.327);poly([proj(xx,1.75,z+off),proj(xx,1.75,z+off+1.7),proj(xx,2.55,z+off+1.7),proj(xx,2.55,z+off)],"#174b73","#83c6e5",.6);}}
function obstacle(proj,o,p){if(o.type==="train"){train(proj,o,p);return}if(o.type==="barrier"){box(proj,o.x,0,o.z,2.45,1.03,.62,["#f36d59","#b84942","#ffd9a0"]);for(let j=-1;j<=1;j++){face(proj,o.x+j*.71,.29,o.z-.03,.32,.47,"#fff0cb")}return;}if(o.type==="gate"){box(proj,o.x-1.15,0,o.z,.25,2.75,.7,["#f4a14a","#bd703c","#fff0be"]);box(proj,o.x+1.15,0,o.z,.25,2.75,.7,["#f4a14a","#bd703c","#fff0be"]);box(proj,o.x,1.3,o.z,2.55,1.15,.59,["#ff765d","#b34e40","#ffdda0"]);for(let j=-1;j<=1;j++)face(proj,o.x+j*.69,1.52,o.z-.02,.35,.44,"#ffe5a9");return}
let y=o.type==="power"?1.1:1.08,[x,py,s]=proj(o.x,y,o.z);let r=s*(o.type==="power"?.41:.32);if(r<.5)return;ctx.save();ctx.shadowBlur=r*.6;ctx.shadowColor=o.type==="power"?"#72fff7":"#ffd674";if(o.type==="coin"){let rx=Math.max(r*.25,r*Math.abs(Math.cos((time+o.id*.12)*5)));ellipse(x,py,rx,r,"#c77820");ellipse(x-r*.06,py-r*.04,rx*.84,r*.86,"#ffca54");ellipse(x-r*.08,py-r*.05,rx*.55,r*.58,"#f6a52e");ctx.strokeStyle="#fff5bb";ctx.lineWidth=Math.max(.6,r*.1);ctx.beginPath();ctx.ellipse(x-r*.05,py-r*.08,rx*.73,r*.73,0,0,Math.PI*2);ctx.stroke()}else{poly([[x,py-r*1.18],[x+r,py],[x,py+r*1.18],[x-r,py]],"#5ae7df","#ddfff5",r*.1);poly([[x,py-r],[x+r,py],[x,py+r]],"#2d9eb2")}ctx.restore();}
function runner(proj,p,col,phase){const x=p?.x||0,y=p?.y||0,slide=p?.slide>0,dead=p?.dead,[px,ground,unit]=proj(x,0,.8),s=unit*.81;ctx.save();ellipse(px,ground+3,s*.62,s*.19,"#243f5b65");ctx.translate(px,ground-y*unit);ctx.scale(s,s);ctx.globalAlpha=dead?.35:p?.hit>0?.5+.5*Math.abs(Math.sin(time*15)):1;
 let bob=Math.sin(phase*2)*.05,tilt=slide?.65:0;ctx.rotate(tilt);const footY=slide?-.23:0,hip=slide?-.74:-.98,top=slide?-1.32:-1.87,head=slide?-1.48:-2.11;const swing=Math.sin(phase);
 function limb(a,b,c,width,color){ctx.lineCap="round";ctx.lineJoin="round";ctx.strokeStyle=color;ctx.lineWidth=width;ctx.beginPath();ctx.moveTo(...a);ctx.lineTo(...b);ctx.lineTo(...c);ctx.stroke()}
 for(const k of [-1,1]){let v=swing*k,leg=slide?.15:v*.26;limb([k*.17,hip+bob],[k*.25+leg,-.53+Math.max(0,-v)*.18],[k*.20+leg*.6,footY-Math.max(0,v)*.34],.22,"#273c63");ellipse(k*.20+leg*.6,footY-Math.max(0,v)*.34,.17,.09,"#f1f5ff");}
 // Animated sleeves and hands; backpack and jacket have layered color and highlights.
 for(const k of [-1,1]){let v=swing*k;limb([k*.34,top+.16+bob],[k*.48+v*.08,top+.53+v*.12],[k*.35+v*.14,top+.75-v*.21],.19,col);ellipse(k*.35+v*.14,top+.75-v*.21,.1,.12,"#db976c");}
 ctx.beginPath();ctx.moveTo(-.39,top+.14+bob);ctx.quadraticCurveTo(-.44,hip-.17,-.24,hip+.04);ctx.lineTo(.24,hip+.04);ctx.quadraticCurveTo(.44,hip-.17,.39,top+.14+bob);ctx.quadraticCurveTo(.28,top-.08,-.28,top-.08);ctx.closePath();let jacket=ctx.createLinearGradient(-.42,top,.4,hip);jacket.addColorStop(0,"#e8f7ff");jacket.addColorStop(.20,col);jacket.addColorStop(1,"#23426a");ctx.fillStyle=jacket;ctx.fill();
 poly([[-.27,top+.26],[.27,top+.26],[.31,hip-.05],[-.31,hip-.05]],"#eef7ff");poly([[-.21,top+.28],[.21,top+.28],[.23,hip-.07],[-.23,hip-.07]],"#354e7a");ctx.fillStyle="#90e8ff";ctx.fillRect(-.17,top+.43,.34,.095);ctx.fillStyle="#f5be6c";ctx.fillRect(-.16,hip-.2,.32,.09);
 ellipse(0,head+bob,.29,.36,"#d69a74");ellipse(-.29,head+.07+bob,.075,.11,"#cb926d");ellipse(.29,head+.07+bob,.075,.11,"#cb926d");ellipse(0,head-.10+bob,.31,.27,"#37314a");poly([[-.30,head-.14],[-.24,head-.42],[.15,head-.49],[.33,head-.22],[.29,head-.04],[-.3,head-.04]],"#f4c26c");ellipse(.03,head-.07+bob,.34,.07,"#d2974b");
 if(p?.boost>0){ctx.strokeStyle="#90fff1";ctx.lineWidth=.06;ctx.beginPath();ctx.ellipse(0,-1.2,.7,1.42,0,0,Math.PI*2);ctx.stroke()}ctx.restore();}
function renderView(vx,vy,w,h,p,index){ctx.save();ctx.translate(vx,vy);ctx.beginPath();ctx.rect(0,0,w,h);ctx.clip();
 let horizon=h*.25,near=h*.87,unit=Math.min(w*.13,h*.16),cx=w/2,camera=(near-horizon)/unit,focus=13;
 const proj=(x,y,z)=>{z=Math.max(-3.9,z);let s=unit*focus/(focus+z);return[cx+x*s,horizon+(camera-y)*s,s]};
 const sky=ctx.createLinearGradient(0,0,0,h);sky.addColorStop(0,"#62cbe9");sky.addColorStop(.39,"#b2e3e7");sky.addColorStop(.70,"#f4c69e");sky.addColorStop(1,"#c9bb9d");ctx.fillStyle=sky;ctx.fillRect(0,0,w,h);
 ellipse(w*.81,h*.12,w*.065,w*.065,"#fff2c1");for(let i=0;i<6;i++){let x=mod(i*173+distance*.035,w+90)-40,y=h*.08+mod(i*37,60);ellipse(x,y,w*.055,h*.017,"#f6ffff9c");ellipse(x+w*.032,y-h*.009,w*.037,h*.019,"#f6ffffa6")}
 // Skyline and atmospheric depth.
 for(let i=0;i<15;i++){let ww=w/13,xx=i*ww-w*.05,hh=h*(.05+mod(i*13,6)*.017);ctx.fillStyle=i%2?"#91b7c9":"#9ac4d0";ctx.fillRect(xx,horizon-hh,ww*.77,hh+5);}
 poly([proj(-6.6,0,150),proj(6.6,0,150),proj(6.6,0,-3.3),proj(-6.6,0,-3.3)],"#465665");
 for(let lane of lanes){poly([proj(lane-1.56,.015,135),proj(lane+1.56,.015,135),proj(lane+1.56,.015,-3.3),proj(lane-1.56,.015,-3.3)],"#8b8881");rail(proj,lane,-3.3,135)}
 let off=mod(distance,2.5);for(let z=130-off;z>-3.4;z-=2.5){for(let lane of lanes){poly([proj(lane-1.1,.025,z),proj(lane+1.1,.025,z),proj(lane+1.1,.025,z+.32),proj(lane-1.1,.025,z+.32)],"#6c584e");}}
 for(let side of [-1,1]){poly([proj(side*5.5,0,135),proj(side*12,0,135),proj(side*12,0,-3.3),proj(side*5.5,0,-3.3)],"#e4b584");poly([proj(side*5.3,.16,135),proj(side*5.55,.16,135),proj(side*5.55,.16,-3.3),proj(side*5.3,.16,-3.3)],"#fff1c7")}
 const scene=[];let shift=mod(distance,15),row=Math.floor(distance/15);for(let i=0;i<9;i++)for(let side of [-1,1])scene.push({type:"building",z:i*15-shift,x:side*8.4,id:row+i+(side===1?19:0)});
 const demo=state==="menu"?[{type:"train",x:-3.2,lane:0,z:14,len:13},{type:"train",x:3.2,lane:2,z:31,len:13},{type:"barrier",x:0,lane:1,z:38,len:1},{type:"coin",x:0,lane:1,z:7},{type:"coin",x:0,lane:1,z:11},{type:"coin",x:0,lane:1,z:15}]:objects;
 for(const o of demo){if(o.z>-2.9&&o.z<135&&(!p||!p.taken.has(o.id)||o.type==="train"))scene.push(o)}
 scene.sort((a,b)=>b.z-a.z);
 for(const o of scene){if(o.type==="building"){if(o.z>-3.8)build(proj,o.x,o.z,o.id)}else obstacle(proj,o,p)}
 // Running pose is built from independently animated joints at ground level.
 runner(proj,p,p?.color||palette[index],time*11+(state==="menu"?performance.now()*.005:0));
 const vign=ctx.createRadialGradient(w*.5,h*.48,h*.16,w*.5,h*.48,Math.hypot(w,h)*.54);vign.addColorStop(0,"#182d4b00");vign.addColorStop(.8,"#182d4b0b");vign.addColorStop(1,"#182d4b3a");ctx.fillStyle=vign;ctx.fillRect(0,0,w,h);if(p?.flash>0){ctx.fillStyle="#ffdf7930";ctx.fillRect(0,0,w,h)}
 if(p?.hit>0){ctx.strokeStyle="#ff6e61";ctx.lineWidth=4;ctx.strokeRect(2,2,w-4,h-4)}
 if(mode===2){ctx.fillStyle="#142341b5";ctx.fillRect(8,h*.12,85,27);ctx.font="700 "+Math.max(10,Math.min(14,w*.035))+"px system-ui";ctx.textAlign="left";ctx.fillStyle=palette[index];ctx.fillText("PLAYER "+(index+1),14,h*.12+18)}
 ctx.restore();}
function render(){fit();ctx.clearRect(0,0,W,H);if(mode===2&&players.length===2){if(W>=H){renderView(0,0,W/2,H,players[0],0);renderView(W/2,0,W/2,H,players[1],1);ctx.fillStyle="#e8f8ff";ctx.fillRect(W/2-1,0,2,H)}else{renderView(0,0,W,H/2,players[0],0);renderView(0,H/2,W,H/2,players[1],1);ctx.fillStyle="#e8f8ff";ctx.fillRect(0,H/2-1,W,2)}}else renderView(0,0,W,H,players[0],0);
 if(state==="count"||state==="pause"){ctx.fillStyle="#102d5555";ctx.fillRect(0,0,W,H);ctx.textAlign="center";ctx.font="700 "+Math.min(W*.19,H*.24)+"px system-ui";ctx.lineWidth=7;ctx.strokeStyle="#18395c";ctx.strokeText(state==="pause"?"PAUSED":Math.ceil(count),W/2,H*.53);ctx.fillStyle="#fff1b3";ctx.fillText(state==="pause"?"PAUSED":Math.ceil(count),W/2,H*.53);}
 c.dataset.state=state;c.dataset.mode=String(mode);c.dataset.distance=String(Math.floor(distance));c.dataset.p1lane=String(players[0]?.lane??1);c.dataset.p1jump=String((players[0]?.y??0)>.1);c.dataset.p1slide=String((players[0]?.slide??0)>0);
}
function frame(now){let dt=Math.min(.05,(now-last)/1000||0);last=now;update(dt);render();requestAnimationFrame(frame)}requestAnimationFrame(frame);
})();
