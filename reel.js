(() => {
"use strict";
const qs=s=>document.querySelector(s),shell=qs(".reel-shell"),sticky=qs(".reel-sticky"),canvas=qs("#reel-canvas"),lab=qs("#lab-canvas");
if(!shell||!sticky||!canvas)return;
const reduced=matchMedia("(prefers-reduced-motion: reduce)").matches;
const clamp=(n,a=0,b=1)=>Math.max(a,Math.min(b,n)),lerp=(a,b,t)=>a+(b-a)*t,ease=t=>{t=clamp(t);return t*t*(3-2*t)},TAU=Math.PI*2;
const palettes=[
 [[108,116,160],[225,232,255],[152,135,240]],
 [[37,117,128],[218,255,245],[81,216,202]],
 [[105,84,158],[240,218,255],[199,138,247]],
 [[139,77,48],[255,230,190],[244,160,106]]
];
const sceneNames=["Create","Inspire","Nurture","Innovate"],artNames=["OPTICAL STUDY / 01","SIGNAL STUDY / 02","FRAME STACK / 03","FORM STUDY / 04"];
const phrases=[...document.querySelectorAll("[data-phrase]")],steps=[...document.querySelectorAll("[data-chapter]")];
const scrub=qs("#reel-scrub"),play=qs("#reel-play"),tc=qs("#reel-time"),frameLabel=qs("#reel-frame"),pct=qs("#reel-percent"),artLabel=qs("#art-label");
const labScrub=qs("#lab-scrub"),labPlay=qs("#lab-play"),labTime=qs("#lab-time");
let progress=0,previousScene=-1,visible=true,playing=false,raf=0,last=0,lastRender=0,pointer={x:0,y:0},pointerAim={x:0,y:0},previewManual=false,playStarted=0;
let labVisible=false,labPlaying=false,labStart=0,labRaf=0,labValue=0;
function rgb(c){return "rgb("+c.map(v=>Math.round(clamp(v,0,255))).join(",")+")";}
function rgba(c,a){return "rgba("+c.map(v=>Math.round(clamp(v,0,255))).join(",")+","+clamp(a)+")";}
function mixPalette(p){const i=Math.min(3,Math.floor(p*4)),n=Math.min(3,i+1),s=ease((p*4-i-.62)/.38);return palettes[i].map((a,j)=>a.map((v,k)=>lerp(v,palettes[n][j][k],s)));}
function fit(c){const r=c.getBoundingClientRect(),scale=Math.min(devicePixelRatio||1,1.3,1050/Math.max(r.width,r.height,1));const w=Math.max(1,Math.round(r.width*scale)),h=Math.max(1,Math.round(r.height*scale));if(c.width!==w||c.height!==h){c.width=w;c.height=h;}return [w,h];}
function makeRotation(ax,ay,az){const cx=Math.cos(ax),sx=Math.sin(ax),cy=Math.cos(ay),sy=Math.sin(ay),cz=Math.cos(az),sz=Math.sin(az);return (x,y,z)=>{let a=x*cy+z*sy,c=-x*sy+z*cy,b=y*cx-c*sx;c=y*sx+c*cx;return [a*cz-b*sz,a*sz+b*cz,c];}}
function projected(v,cx,cy,scale){const f=4.5/(4.5-v[2]);return [cx+v[0]*scale*f,cy-v[1]*scale*f,v[2]];}
function dot(v,a,b,c){return v[0]*a+v[1]*b+v[2]*c;}
function poly(ctx,points,fill,stroke,line=1){if(!points.length)return;ctx.beginPath();ctx.moveTo(points[0][0],points[0][1]);for(let i=1;i<points.length;i++)ctx.lineTo(points[i][0],points[i][1]);ctx.closePath();if(fill){ctx.fillStyle=fill;ctx.fill();}if(stroke){ctx.lineWidth=line;ctx.strokeStyle=stroke;ctx.stroke();}}
function ringPath(ctx,points,color,width=1){if(!points.length)return;ctx.beginPath();ctx.moveTo(points[0][0],points[0][1]);for(let i=1;i<points.length;i++)ctx.lineTo(points[i][0],points[i][1]);ctx.strokeStyle=color;ctx.lineWidth=width;ctx.stroke();}
function glow(ctx,cx,cy,scale,palette){const grad=ctx.createRadialGradient(cx,cy,scale*.2,cx,cy,scale*2.05);grad.addColorStop(0,rgba(palette[2],.21));grad.addColorStop(.42,rgba(palette[0],.11));grad.addColorStop(1,rgba(palette[0],0));ctx.fillStyle=grad;ctx.fillRect(0,0,ctx.canvas.width,ctx.canvas.height);}
function guide(ctx,cx,cy,s,palette,phase){
 ctx.save();ctx.translate(cx,cy);ctx.rotate(-.30+phase*.11);ctx.lineWidth=.75;ctx.strokeStyle=rgba(palette[1],.22);ctx.setLineDash([5,10]);ctx.beginPath();ctx.ellipse(0,0,s*1.67,s*.92,0,0,TAU);ctx.stroke();ctx.setLineDash([]);ctx.strokeStyle=rgba(palette[2],.30);ctx.beginPath();ctx.ellipse(0,0,s*1.66,s*.92,0,phase,phase+Math.PI*.72);ctx.stroke();ctx.restore();
}
function torusGeometry(u,v,t,form,R=1.04,r=.31){
 const bend=.05+.28*form,mod=1+.13*form*Math.sin(3*u+t*.7),rr=R*mod;
 const cs=Math.cos(u),sn=Math.sin(u),cv=Math.cos(v),sv=Math.sin(v);
 const tube=r*(1+.12*form*Math.cos(4*u+t));const centerZ=bend*Math.sin(3*u+t);
 return [[(rr+tube*cv)*cs,(rr+tube*cv)*sn,centerZ+tube*sv],[cv*cs,cv*sn,sv]];
}
function mesh(ctx,cx,cy,s,rotation,palette,form,t,wire=0,alpha=1,detail=60){
 const U=detail,V=18,pts=[],norms=[];
 for(let i=0;i<U;i++){const row=[],nr=[];const u=i/U*TAU;for(let j=0;j<V;j++){const v=j/V*TAU,[p,n]=torusGeometry(u,v,t,form);const r=rotation(...p);row.push(projected(r,cx,cy,s));nr.push(rotation(...n));}pts.push(row);norms.push(nr);}
 const faces=[];
 for(let i=0;i<U;i++)for(let j=0;j<V;j++){
  const i2=(i+1)%U,j2=(j+1)%V,a=pts[i][j],b=pts[i2][j],c=pts[i2][j2],d=pts[i][j2];
  const n1=norms[i][j],n2=norms[i2][j],n3=norms[i2][j2],n4=norms[i][j2],nv=[(n1[0]+n2[0]+n3[0]+n4[0])*.25,(n1[1]+n2[1]+n3[1]+n4[1])*.25,(n1[2]+n2[2]+n3[2]+n4[2])*.25];
  if(nv[2]<-.15&&wire<.64)continue;faces.push({p:[a,b,c,d],n:nv,z:(a[2]+b[2]+c[2]+d[2])*.25,i,j});
 }
 faces.sort((a,b)=>a.z-b.z);
 const base=palette[0],lit=palette[1],accent=palette[2];
 ctx.save();ctx.globalAlpha=alpha;
 for(const f of faces){
  const n=f.n,d=Math.max(0,dot(n,-.51,.57,.64)),reflect=Math.pow(Math.max(0,dot(n,-.29,.32,.9)),25),rim=Math.pow(1-clamp(n[2]),2.5);
  const stripe=.07*Math.sin(f.i*.8+f.j*.6+t*.7)+.035*Math.cos(f.j*2.1),shade=.16+.64*d+stripe;
  const color=base.map((c,k)=>c*(.25+shade*.70)+lit[k]*(d*.26+reflect*.82)+accent[k]*(rim*.29+Math.max(0,-n[0])*.10));
  if(wire<.97){ctx.fillStyle=rgb(color);ctx.strokeStyle=ctx.fillStyle;ctx.globalAlpha=alpha*(1-wire*.84);poly(ctx,f.p,ctx.fillStyle,ctx.strokeStyle,.65);}
  if(wire>.015){ctx.globalAlpha=alpha*(.05+wire*.8)*(f.n[2]<0?.30:1);poly(ctx,f.p,null,rgba(lit,.65),.65);}
 }
 ctx.restore();
}
function filmOrbit(ctx,cx,cy,s,rot,pal,t,front){
 const num=42,rad=1.56,wide=.13,tilt=.55;const polys=[];
 function point(u,v){return projected(rot(Math.cos(u)*(rad+v),Math.sin(u)*(rad+v)*Math.cos(tilt),Math.sin(u)*(rad+v)*Math.sin(tilt)),cx,cy,s);}
 for(let i=0;i<num;i++){let a=i/num*TAU+t*.12,b=(i+1)/num*TAU+t*.12-.013;let ps=[point(a,-wide),point(b,-wide),point(b,wide),point(a,wide)];let z=ps.reduce((v,p)=>v+p[2],0)/4;if((z>=0)!==front)continue;polys.push({ps,z,a,b,i});}
 polys.sort((a,b)=>a.z-b.z);
 for(const f of polys){const shade=f.z>0?.49:.20;poly(ctx,f.ps,rgba(pal[0],shade*.5),rgba(pal[1],shade*.65),.85);if(f.i%2===0){const p=[point(f.a+.02,-wide*.58),point(f.b-.02,-wide*.58),point(f.b-.02,wide*.58),point(f.a+.02,wide*.58)];poly(ctx,p,null,rgba(pal[1],shade*.62),.5);}}
}
function stack(ctx,cx,cy,s,rot,pal,form,t,alpha){
 const order=[];for(let i=0;i<5;i++){const z=(i-2)*.32,ang=.09*i+Math.sin(t*.6+i*.8)*.045,x=(i-2)*.09,y=(i-2)*.12;let corners=[[-1,-.62],[1,-.62],[1,.62],[-1,.62]].map(([a,b])=>projected(rot(a*Math.cos(ang)-b*Math.sin(ang)+x,a*Math.sin(ang)+b*Math.cos(ang)+y,z),cx,cy,s));order.push({corners,z:corners.reduce((x,p)=>x+p[2],0)/4,i});}
 order.sort((a,b)=>a.z-b.z);ctx.save();ctx.globalAlpha=alpha;
 for(const f of order){const [a,b,c,d]=f.corners,g=ctx.createLinearGradient(a[0],a[1],c[0],c[1]);g.addColorStop(0,rgba(pal[1],.76));g.addColorStop(.4,rgba(pal[0],.54));g.addColorStop(1,rgba(pal[2],.36));poly(ctx,f.corners,g,rgba(pal[1],.9),1.25);const mid=[(a[0]+b[0]+c[0]+d[0])*.25,(a[1]+b[1]+c[1]+d[1])*.25];const inner=f.corners.map(p=>[lerp(mid[0],p[0],.78),lerp(mid[1],p[1],.78)]);poly(ctx,inner,null,rgba(pal[1],.6),.8);ctx.strokeStyle=rgba(pal[2],.8);ctx.lineWidth=1;ctx.beginPath();ctx.moveTo(mid[0]-8,mid[1]);ctx.lineTo(mid[0]+8,mid[1]);ctx.moveTo(mid[0],mid[1]-8);ctx.lineTo(mid[0],mid[1]+8);ctx.stroke();}
 ctx.restore();
}
function renderReel(now){
 const [w,h]=fit(canvas);const ctx=canvas.getContext("2d",{alpha:true});if(!ctx)return;
 ctx.clearRect(0,0,w,h);
 const p=progress,pal=mixPalette(p),t=reduced?0:now*.00045,cx=w*.51,cy=h*.51,s=Math.min(w*.29,h*.31),form=.25+.65*Math.sin(p*Math.PI*.95);
 const rot=makeRotation(.39+p*1.05+pointer.y*.3,-.43+p*2.5+Math.sin(t*.65)*.14+pointer.x*.4,-.20+p*.82+Math.sin(t*.55)*.07);
 glow(ctx,cx,cy,s,pal);guide(ctx,cx,cy,s,pal,p*TAU+t*.2);
 const stackWeight=ease((p-.48)/.10)*(1-ease((p-.72)/.11));
 filmOrbit(ctx,cx,cy,s,rot,pal,t+p*2,false);
 if(stackWeight<.995)mesh(ctx,cx,cy,s,rot,pal,form,t*.8+p*4,0,1-stackWeight, w<600?48:64);
 if(stackWeight>.002)stack(ctx,cx,cy,s*.95,rot,pal,p,t,stackWeight);
 filmOrbit(ctx,cx,cy,s,rot,pal,t+p*2,true);
 // A fine optical crosshair and small stage marks anchor the motion in a camera frame.
 ctx.strokeStyle=rgba(pal[1],.34);ctx.lineWidth=.8;
 for(const [x,y,dx,dy] of [[w*.07,h*.12,17,14],[w*.93,h*.12,-17,14],[w*.07,h*.88,17,-14],[w*.93,h*.88,-17,-14]]){ctx.beginPath();ctx.moveTo(x+dx,y);ctx.lineTo(x,y);ctx.lineTo(x,y+dy);ctx.stroke();}
 canvas.dataset.rendered=String(Math.round(p*1000));
}
function timecode(p){const total=Math.round(p*12*24),sec=Math.floor(total/24),frames=total%24;return "00:00:"+String(sec).padStart(2,"0")+":"+String(frames).padStart(2,"0");}
function setProgress(v){progress=clamp(v);const i=Math.min(3,Math.floor(progress*4));if(i!==previousScene){previousScene=i;sticky.dataset.scene=String(i);phrases.forEach((x,k)=>{x.classList.toggle("current",k===i);x.setAttribute("aria-hidden",String(k!==i));});steps.forEach((b,k)=>b.setAttribute("aria-pressed",String(k===i)));frameLabel.textContent="FRAME 0"+(i+1)+" / 04";artLabel.textContent=artNames[i];}
 scrub.value=Math.round(progress*1000);scrub.setAttribute("aria-valuetext",sceneNames[i]+" — "+Math.round(progress*100)+" percent");tc.textContent=timecode(progress);pct.textContent=String(Math.round(progress*100)).padStart(2,"0")+"%";sticky.style.setProperty("--progress",progress);sticky.dataset.progress=progress.toFixed(3);
}
function metrics(){const r=shell.getBoundingClientRect(),top=Number.parseFloat(getComputedStyle(sticky).top)||0,start=scrollY+r.top-top,travel=Math.max(0,shell.offsetHeight-sticky.offsetHeight);return {start,travel,top};}
function syncFromScroll(){if(reduced||previewManual)return;const m=metrics();setProgress(m.travel?clamp((scrollY-m.start)/m.travel):progress);wake();}
function jump(v,doScroll=true){setProgress(v);if(!reduced&&doScroll){const m=metrics();previewManual=true;window.scrollTo({top:m.start+progress*m.travel,behavior:"instant"});requestAnimationFrame(()=>{previewManual=false;});}renderReel(performance.now());wake();}
function setPlaying(x){playing=x;play.setAttribute("aria-pressed",String(x));play.textContent=x?"Ⅱ Pause reel":"▶ Play reel";if(x){if(progress>.995)jump(0);playStarted=performance.now()-progress*12000;wake();}}
function tick(now){raf=0;if(!visible&&!playing)return;if(playing){const p=clamp((now-playStarted)/12000);if(p>=1){jump(1);setPlaying(false);}else{setProgress(p);if(!reduced){const m=metrics();previewManual=true;window.scrollTo({top:m.start+p*m.travel,behavior:"instant"});requestAnimationFrame(()=>previewManual=false);}}}
 if(!reduced){pointer.x=lerp(pointer.x,pointerAim.x,.08);pointer.y=lerp(pointer.y,pointerAim.y,.08);}
 if(now-lastRender>33||playing){renderReel(now);lastRender=now;}
 if((visible&&!reduced)||playing)raf=requestAnimationFrame(tick);
}
function wake(){if(!raf&&(visible||playing))raf=requestAnimationFrame(tick);}
play.onclick=()=>setPlaying(!playing);
scrub.addEventListener("input",()=>{setPlaying(false);jump(Number(scrub.value)/1000);});
steps.forEach((b,i)=>b.onclick=()=>{setPlaying(false);jump(i===3?.79:i*.25+.025);});
window.addEventListener("scroll",syncFromScroll,{passive:true});
window.addEventListener("resize",()=>{syncFromScroll();renderReel(performance.now());});
window.addEventListener("wheel",()=>{if(playing)setPlaying(false);},{passive:true});
window.addEventListener("touchstart",e=>{if(playing&&!e.target.closest("#reel-play"))setPlaying(false);},{passive:true});
sticky.addEventListener("pointermove",e=>{const r=sticky.getBoundingClientRect();pointerAim.x=clamp((e.clientX-r.left)/r.width)-.5;pointerAim.y=clamp((e.clientY-r.top)/r.height)-.5;});
sticky.addEventListener("pointerleave",()=>{pointerAim.x=0;pointerAim.y=0;});
new IntersectionObserver(([entry])=>{visible=entry.isIntersecting;if(visible)wake();else if(!playing){cancelAnimationFrame(raf);raf=0;}},{threshold:0}).observe(sticky);
new ResizeObserver(()=>{renderReel(performance.now());}).observe(canvas);
setProgress(0);syncFromScroll();renderReel(performance.now());wake();

if(lab&&labScrub&&labPlay){
 const labDraw=()=>{const [w,h]=fit(lab),ctx=lab.getContext("2d",{alpha:true});if(!ctx)return;const p=labValue/120,pal=palettes[0],s=Math.min(w*.31,h*.32),cx=w*.5,cy=h*.5;
 ctx.clearRect(0,0,w,h);glow(ctx,cx,cy,s,pal);guide(ctx,cx,cy,s,pal,p*TAU);
 const rot=makeRotation(.46+p*.77,-.5+p*1.85,-.14+p*.46);
 mesh(ctx,cx,cy,s,rot,pal,.72*ease(p),p*3.5,1-ease(p),1,w<600?45:64);
 lab.dataset.frame=String(labValue);labTime.textContent="FRAME "+String(Math.round(labValue)).padStart(3,"0")+" / 120";
 labScrub.setAttribute("aria-valuetext",Math.round(p*100)+" percent rendered");};
 function setLab(v){labValue=clamp(Number(v),0,120);labScrub.value=labValue;labDraw();}
 function stopLab(){labPlaying=false;labPlay.setAttribute("aria-pressed","false");labPlay.textContent="▶ Play";cancelAnimationFrame(labRaf);labRaf=0;}
 function labTick(now){if(!labPlaying||!labVisible){stopLab();return;}let v=clamp((now-labStart)/4500)*120;setLab(v);if(v>=120)stopLab();else labRaf=requestAnimationFrame(labTick);}
 labPlay.onclick=()=>{if(labPlaying){stopLab();return;}if(labValue>=120)setLab(0);labPlaying=true;labPlay.textContent="Ⅱ Pause";labPlay.setAttribute("aria-pressed","true");labStart=performance.now()-labValue/120*4500;labRaf=requestAnimationFrame(labTick);};
 labScrub.addEventListener("input",()=>{stopLab();setLab(labScrub.value);});
 new ResizeObserver(labDraw).observe(lab);new IntersectionObserver(([e])=>{labVisible=e.isIntersecting;if(!labVisible&&labPlaying)stopLab();else if(labVisible)labDraw();},{threshold:.03}).observe(lab);setLab(0);
}
})();
