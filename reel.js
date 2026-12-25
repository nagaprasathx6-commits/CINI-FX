(() => {
"use strict";
const qs=s=>document.querySelector(s),shell=qs(".reel-shell"),sticky=qs(".reel-sticky"),canvas=qs("#reel-canvas"),lab=qs("#lab-canvas");
if(!shell||!sticky||!canvas)return;
const reduced=matchMedia("(prefers-reduced-motion: reduce)").matches;
const intro=document.querySelector(".reel-intro-screen");
if(intro&&!reduced){try{if(!sessionStorage.getItem("cinifx-reel-intro")){sessionStorage.setItem("cinifx-reel-intro","1");intro.classList.add("active");}}catch{intro.classList.add("active");}}
const clamp=(n,a=0,b=1)=>Math.max(a,Math.min(b,n)),lerp=(a,b,t)=>a+(b-a)*t,ease=t=>{t=clamp(t);return t*t*(3-2*t)},TAU=Math.PI*2;
const palettes=[
 [[64,70,80],[246,249,252],[0,132,250]],
 [[78,82,92],[246,249,252],[9,142,255]],
 [[69,79,88],[245,250,252],[0,120,239]],
 [[49,57,69],[250,251,255],[0,140,255]]
];
const sceneNames=["Create","Inspire","Nurture","Innovate"],artNames=["01 / TITLE DESIGN","02 / SIGNAL & CODE","03 / COMPOSITE LAYERS","04 / FINAL MASTER"];
const phrases=[...document.querySelectorAll("[data-phrase]")],steps=[...document.querySelectorAll("[data-chapter]")];
const scrub=qs("#reel-scrub"),play=qs("#reel-play"),tc=qs("#reel-time"),frameLabel=qs("#reel-frame"),pct=qs("#reel-percent"),artLabel=qs("#art-label");
const labScrub=qs("#lab-scrub"),labPlay=qs("#lab-play"),labTime=qs("#lab-time");
let finishIndex=0,qualityScale=1,renderCost=0;
let progress=0,previousScene=-1,visible=true,playing=false,raf=0,last=0,lastRender=0,pointer={x:0,y:0},pointerAim={x:0,y:0},previewManual=false,playStarted=0,drag=null,dragYaw=0,dragPitch=0;
let labVisible=false,labPlaying=false,labStart=0,labRaf=0,labValue=0,labLast=0,labDrag=null,labYaw=0,labPitch=0;
function rgb(c){return "rgb("+c.map(v=>Math.round(clamp(v,0,255))).join(",")+")";}
function rgba(c,a){return "rgba("+c.map(v=>Math.round(clamp(v,0,255))).join(",")+","+clamp(a)+")";}
function mixPalette(p){const i=Math.min(3,Math.floor(p*4)),n=Math.min(3,i+1),s=ease((p*4-i-.62)/.38);return palettes[i].map((a,j)=>a.map((v,k)=>lerp(v,palettes[n][j][k],s)));}
function fit(c){const r=c.getBoundingClientRect(),scale=Math.min(Math.max(devicePixelRatio||1,1.15),1.8,1600/Math.max(r.width,r.height,1));const w=Math.max(1,Math.round(r.width*scale)),h=Math.max(1,Math.round(r.height*scale));if(c.width!==w||c.height!==h){c.width=w;c.height=h;}return [w,h];}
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

// Smooth software rasterizer: interpolated vertex lighting and depth buffer, not flat polygons.
// The same renderer works on browsers without WebGL and runs at a capped resolution.
const buffers=new WeakMap();
function smoothMesh(ctx,cx,cy,scale,rotation,palette,form,t,wire=0,alpha=1,detail=72,geometry=torusGeometry){
 if(alpha<.005)return;
 if(wire>.985){mesh(ctx,cx,cy,scale,rotation,palette,form,t,1,alpha,detail);return;}
 const cw=ctx.canvas.width,ch=ctx.canvas.height,rs=Math.min(1,(geometry===torusGeometry?800:(cw<700?980:1400)*qualityScale)/Math.max(cw,ch));
 const W=Math.max(1,Math.round(cw*rs)),H=Math.max(1,Math.round(ch*rs));
 let b=buffers.get(ctx.canvas);
 if(!b||b.W!==W||b.H!==H){const off=document.createElement("canvas");off.width=W;off.height=H;const c=off.getContext("2d");b={W,H,off,c,img:c.createImageData(W,H),z:new Float32Array(W*H)};buffers.set(ctx.canvas,b);}
 const px=b.img.data,zbuf=b.z;px.fill(0);zbuf.fill(-999);
 const U=Math.max(72,detail+8),V=geometry===torusGeometry?34:48,vertices=[],base=palette[0],light=palette[1],accent=palette[2];
 function vert(i,j){const u=i/U*TAU,v=j/V*TAU,[pos,normal]=geometry(u,v,t,form),r=rotation(...pos),n=rotation(...normal),p=projected(r,cx*rs,cy*rs,scale*rs);
 const d=Math.max(0,dot(n,-.47,.53,.70)),spec=Math.pow(Math.max(0,dot(n,-.27,.29,.92)),24),rim=Math.pow(1-clamp(n[2]),2.8),fill=Math.max(0,dot(n,.82,-.35,.44));
 const metal=.5+.5*Math.sin(v*3+u*4+t*.4);
 const env=geometry===torusGeometry?0:Math.pow(.5+.5*Math.cos(n[0]*5+n[1]*3+n[2]*2),7);
 let color;
 if(geometry===torusGeometry){color=base.map((c,k)=>clamp(c*(.20+.53*d+.09*metal)+light[k]*(.31*d+spec*.72)+accent[k]*(rim*.35+fill*.20),0,255));}
 else {
  // Directional studio softboxes, physically inspired Fresnel, colored bounce.
  const reflectY=2*n[2]*n[1],reflectX=2*n[2]*n[0],fresnel=Math.pow(1-clamp(Math.abs(n[2])),3);
  const panel=Math.exp(-Math.pow((reflectX+.46)/.29,4))*Math.exp(-Math.pow((reflectY-.33)/.65,4));
  const edgePanel=Math.exp(-Math.pow((reflectY+.55)/.14,2))*.65;
  const hue=.5+.5*Math.sin(u*2+v+t*.1),fine=.025*Math.sin(u*58+v*12);
  color=base.map((c,k)=>{
    const iridescent=lerp(accent[k],light[k],hue);
    if(finishIndex===1)return clamp(c*(.06+.16*d)+light[k]*(panel*.92+edgePanel*.38+spec*.45)+accent[k]*(fresnel*.48+fill*.13)+iridescent*.09,0,255);
    if(finishIndex===2)return clamp(c*(.12+.24*d+fine)+light[k]*(panel*.13+spec*.46)+accent[k]*(fresnel*.56+fill*.28)+iridescent*.13,0,255);
    return clamp(c*(.18+.48*d+fine)+light[k]*(.28*d+panel*.56+edgePanel*.25+spec*.39)+iridescent*(.15+fresnel*.36)+accent[k]*fill*.18,0,255);
  });
 }
 return [p[0],p[1],p[2],...color,n[2]];}
 for(let i=0;i<U;i++){const row=[];for(let j=0;j<V;j++)row.push(vert(i,j));vertices.push(row);}
 function tri(a,c,d){
  // Depth buffer resolves both sides of the bent surface, so no false backface holes.
  let minX=Math.max(0,Math.floor(Math.min(a[0],c[0],d[0]))),maxX=Math.min(W-1,Math.ceil(Math.max(a[0],c[0],d[0]))),minY=Math.max(0,Math.floor(Math.min(a[1],c[1],d[1]))),maxY=Math.min(H-1,Math.ceil(Math.max(a[1],c[1],d[1])));
  if(minX>maxX||minY>maxY)return;
  const den=(c[1]-d[1])*(a[0]-d[0])+(d[0]-c[0])*(a[1]-d[1]);if(Math.abs(den)<.00001)return;
  const da=(c[1]-d[1])/den,db=(d[1]-a[1])/den;
  for(let y=minY;y<=maxY;y++){
   let l=((c[1]-d[1])*(minX+.5-d[0])+(d[0]-c[0])*(y+.5-d[1]))/den;
   let m=((d[1]-a[1])*(minX+.5-d[0])+(a[0]-d[0])*(y+.5-d[1]))/den,at=y*W+minX;
   for(let x=minX;x<=maxX;x++,at++,l+=da,m+=db){const q=1-l-m;if(l<-.0001||m<-.0001||q<-.0001)continue;
    const zz=a[2]*l+c[2]*m+d[2]*q;if(zz<=zbuf[at])continue;zbuf[at]=zz;const k=at*4;
    px[k]=a[3]*l+c[3]*m+d[3]*q;px[k+1]=a[4]*l+c[4]*m+d[4]*q;px[k+2]=a[5]*l+c[5]*m+d[5]*q;px[k+3]=255;
   }
  }
 }
 for(let i=0;i<U;i++)for(let j=0;j<V;j++){const ii=(i+1)%U,jj=(j+1)%V,a=vertices[i][j],c=vertices[ii][j],d=vertices[ii][jj],e=vertices[i][jj];tri(a,c,d);tri(a,d,e);}
 b.c.putImageData(b.img,0,0);ctx.save();ctx.globalAlpha=alpha*(1-wire);ctx.imageSmoothingEnabled=true;ctx.imageSmoothingQuality="high";ctx.drawImage(b.off,0,0,cw,ch);ctx.restore();
 if(wire>.025)mesh(ctx,cx,cy,scale,rotation,palette,form,t,1,alpha*wire,detail);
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

// A physical iris, animated wave bands and a distinct linked form per chapter.
function drawIris(ctx,cx,cy,s,rot,pal,phase,alpha){
 if(alpha<.005)return;
 const radius=.83,open=.22+.24*(.5+.5*Math.sin(phase)),count=7;
 ctx.save();ctx.globalAlpha=alpha;
 for(let i=0;i<count;i++){const a=i/count*TAU+phase*.24,b=a+TAU/count,pp=(r,q,z)=>projected(rot(r*Math.cos(q),r*Math.sin(q),z),cx,cy,s);
 const ps=[pp(radius,a,-.18),pp(radius,b+.12,-.18),pp(open,a+.65,-.04),pp(open,a+.12,-.04)];
 const g=ctx.createLinearGradient(ps[0][0],ps[0][1],ps[2][0],ps[2][1]);g.addColorStop(0,rgba(pal[1],.72));g.addColorStop(.45,rgba(pal[0],.91));g.addColorStop(1,rgba(pal[2],.37));poly(ctx,ps,g,rgba(pal[1],.8),1);
 }
 ctx.restore();
}
function signalRibbons(ctx,cx,cy,s,rot,pal,t,alpha){
 if(alpha<.005)return;const bands=5,segments=70,faces=[];
 function v(u,k,side){const a=u*TAU,phase=t*.7+k*.44,x=(u-.5)*2.65,y=Math.sin(a*1.25+phase)*.62+(k-2)*.19,z=Math.cos(a*1.25+phase)*.56+(k-2)*.035;const roll=a+.8*k;return projected(rot(x,y+side*.09*Math.cos(roll),z+side*.09*Math.sin(roll)),cx,cy,s);}
 for(let k=0;k<bands;k++)for(let i=0;i<segments;i++){const u=i/segments,v2=(i+1)/segments,p=[v(u,k,-1),v(v2,k,-1),v(v2,k,1),v(u,k,1)];faces.push({p,z:p.reduce((a,b)=>a+b[2],0)/4,k,u});}
 faces.sort((a,b)=>a.z-b.z);ctx.save();ctx.globalAlpha=alpha;
 for(const face of faces){const shine=.34+.47*Math.pow(.5+.5*Math.cos(face.u*TAU*2+t*.6+face.k*.68),2.1),base=pal[0],hi=pal[1],accent=pal[2],color=base.map((x,k)=>lerp(x,hi[k],shine)*(1-.07*face.k)+accent[k]*.11);poly(ctx,face.p,rgb(color),rgb(color),.5);}
 // Sharp edge accents follow the geometry, not a flat decorative overlay.
 for(let k=0;k<bands;k++){const points=[];for(let i=0;i<=segments;i++)points.push(v(i/segments,k,1));ringPath(ctx,points,rgba(pal[1],.58),1.05);}
 ctx.restore();
}
// A solid, twisted sculptural ribbon. Closed swept surface, genuine depth,
// smooth normals, changing material highlights, no camera frame or iris.
function sculptureCenter(u,t,form){
 const r=.88+.41*Math.cos(3*u+t*.26),a=2*u;
 return [r*Math.cos(a),r*Math.sin(a),(.46+.08*form)*Math.sin(3*u+t*.26)];
}
const cross3=(a,b)=>[a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0]];
const unit3=a=>{const l=Math.hypot(...a)||1;return a.map(x=>x/l)};
function ribbonPoint(u,v,t,form){
 const p=sculptureCenter(u,t,form),a=sculptureCenter(u+.001,t,form),b=sculptureCenter(u-.001,t,form);
 const tangent=unit3(a.map((x,i)=>x-b[i])),side=unit3(cross3(tangent,[0,0,1])),up=unit3(cross3(tangent,side));
 const twist=u*2+t*.24,c=Math.cos(twist),d=Math.sin(twist),width=.37+.07*Math.sin(3*u+t*.65),thick=.095+.04*form;
 const x=width*Math.cos(v),y=thick*Math.sin(v);
 return p.map((z,i)=>z+side[i]*(x*c-y*d)+up[i]*(x*d+y*c));
}
function ribbonGeometry(u,v,t,form){
 const p=ribbonPoint(u,v,t,form),a=ribbonPoint(u+.002,v,t,form),b=ribbonPoint(u,v+.002,t,form),center=sculptureCenter(u,t,form);
 let n=unit3(cross3(a.map((v,i)=>v-p[i]),b.map((v,i)=>v-p[i])));
 if(n.reduce((z,x,i)=>z+x*(p[i]-center[i]),0)<0)n=n.map(x=>-x);
 return [p,n];
}
function crystal(ctx,cx,cy,s,rot,pal,t,which,front,opacity=1){
 const a=t*.45+which*2.24,rad=which===0?1.69:1.83,center=[rad*Math.cos(a),.72*rad*Math.sin(a),.67*Math.sin(a+which)],size=.13+which*.035;
 const r2=makeRotation(t*.37+which, t*.62+which, t*.27);
 const pos=[[0,1.45,0],[1,0,0],[0,0,1],[-1,0,0],[0,0,-1],[0,-1.45,0]].map(v=>rot(...r2(...v).map((v,k)=>center[k]+v*size)));
 if((rot(...center)[2]>=0)!==front)return;
 const faces=[[0,1,2],[0,2,3],[0,3,4],[0,4,1],[5,2,1],[5,3,2],[5,4,3],[5,1,4]].map((q,i)=>({q,i,z:q.reduce((a,k)=>a+pos[k][2],0)/3})).sort((a,b)=>a.z-b.z);
 ctx.save();ctx.globalAlpha=opacity;
 for(const f of faces){const [a,b,c]=f.q.map(i=>pos[i]),n=unit3(cross3(b.map((x,i)=>x-a[i]),c.map((x,i)=>x-a[i]))),l=.26+.68*Math.abs(dot(n,-.4,.65,.65));poly(ctx,[a,b,c].map(v=>projected(v,cx,cy,s)),rgb(pal[0].map((v,k)=>lerp(v,pal[1][k],l))),rgba(pal[1],.65),.45);}
 ctx.restore();
}
// ORIGINAL 3D TITLE SYSTEM: polygon letters cut from beveled solid metal.
// Each face is projected and depth-sorted in camera space. The custom glyphs
// spell CINI / FX at every stage; the chapter changes lighting and assembly.
// No camera or random geometry, and no static picture of a logo.
// Precision-milled CINI FX glyphs. Closed compound solids with rounded bevels
// and real sprocket holes. All faces have consistent outward winding.
function roundCorners(points,rad=.045,segments=2){
 const out=[];for(let i=0;i<points.length;i++){
  const a=points[(i-1+points.length)%points.length],b=points[i],c=points[(i+1)%points.length],l1=Math.hypot(a[0]-b[0],a[1]-b[1]),l2=Math.hypot(c[0]-b[0],c[1]-b[1]);
  const r=Math.min(rad,l1*.23,l2*.23),p=[b[0]+(a[0]-b[0])*r/l1,b[1]+(a[1]-b[1])*r/l1],q=[b[0]+(c[0]-b[0])*r/l2,b[1]+(c[1]-b[1])*r/l2];
  for(let k=0;k<=segments;k++){const t=k/segments,u=1-t;out.push([u*u*p[0]+2*u*t*b[0]+t*t*q[0],u*u*p[1]+2*u*t*b[1]+t*t*q[1]]);}
 }return out;
}
function letterC(){const p=[],start=Math.PI*.19,end=TAU-start,N=28;for(let i=0;i<=N;i++){const a=lerp(start,end,i/N);p.push([.5+.5*Math.cos(a),.5+.5*Math.sin(a)]);}
 for(let i=N;i>=0;i--){const a=lerp(start,end,i/N);p.push([.5+.28*Math.cos(a),.5+.29*Math.sin(a)]);}return p;}
const logoGlyphs={
 C:letterC(),I:roundCorners([[0,0],[1,0],[1,1],[0,1]],.055),
 N:roundCorners([[0,0],[.27,0],[.27,.57],[.74,0],[1,0],[1,1],[.73,1],[.73,.44],[.26,1],[0,1]],.028),
 F:roundCorners([[0,0],[.28,0],[.28,.39],[.88,.39],[.88,.65],[.28,.65],[.28,.75],[1,.75],[1,1],[0,1]],.028),
 X:roundCorners([[0,0],[.32,0],[.5,.29],[.68,0],[1,0],[.66,.51],[1,1],[.68,1],[.5,.71],[.32,1],[0,1],[.34,.51]],.024)
};
const titleParts=[
 {g:"C",x:-1.65,y:.08,w:.75,h:.89},{g:"I",x:-.79,y:.08,w:.18,h:.89},
 {g:"N",x:-.50,y:.08,w:.72,h:.89},{g:"I",x:.34,y:.08,w:.18,h:.89},
 {g:"F",x:-1.58,y:-1.17,w:.77,h:1.08},{g:"X",x:-.70,y:-1.17,w:1.05,h:1.08}
];
const faceNormal=(a,b,c)=>unit3(cross3(b.map((v,i)=>v-a[i]),c.map((v,i)=>v-a[i])));
function area2(points){return points.reduce((a,p,i)=>{const q=points[(i+1)%points.length];return a+p[0]*q[1]-p[1]*q[0]},0);}
function orientRing(p,hole=false){return (area2(p)<0)!==hole?[...p].reverse():p;}
function offsetRing(p,d){
 return p.map((v,i)=>{const a=p[(i-1+p.length)%p.length],b=p[(i+1)%p.length],u=[v[0]-a[0],v[1]-a[1]],w=[b[0]-v[0],b[1]-v[1]],l=Math.hypot(...u)||1,m=Math.hypot(...w)||1,n1=[-u[1]/l,u[0]/l],n2=[-w[1]/m,w[0]/m],norm=[n1[0]+n2[0],n1[1]+n2[1]],den=Math.max(.24,norm[0]*n2[0]+norm[1]*n2[1]);return [v[0]+d*norm[0]/den,v[1]+d*norm[1]/den];});
}
function titleSolid(faces,outline,zf,zb,material,tag,wire=0,bevel=.028,holes=[]){
 const rings=[orientRing(outline),...holes.map(h=>orientRing(h,true))],b=Math.min(Math.abs(bevel),(zf-zb)*.25),steps=tag==="letter"?3:1;
 const profile=[];
 // Circular cross-section, sampled equally in angle; front bevel to cylindrical side
 // to rear bevel. Rounded back lip has the same quality as the front.
 for(let k=0;k<=steps;k++){const a=(k/steps)*Math.PI/2;profile.push([b*(1-Math.sin(a)),zf-b*(1-Math.cos(a))]);}
 profile.push([0,zb+b]);
 for(let k=steps-1;k>=0;k--){const a=(k/steps)*Math.PI/2;profile.push([b*(1-Math.sin(a)),zb+b*(1-Math.cos(a))]);}
 const grid=profile.map(([d,z])=>rings.map(r=>offsetRing(r,d).map(q=>[q[0],q[1],z])));
 const front=grid[0],rear=grid.at(-1).map(r=>[...r].reverse());
 faces.push({verts:front[0],rings:front,normal:[0,0,1],material,kind:"face",wire,tag});
 faces.push({verts:rear[0],rings:rear,normal:[0,0,-1],material,kind:"back",wire,tag});
 for(let k=0;k<grid.length-1;k++)for(let r=0;r<rings.length;r++)for(let i=0;i<rings[r].length;i++){
  const j=(i+1)%rings[r].length,a=grid[k][r],b=grid[k+1][r],verts=[a[i],b[i],b[j],a[j]],normal=faceNormal(...verts);
  if(normal.every(Number.isFinite))faces.push({verts,normal,material,kind:k===steps?"side":"bevel",wire,tag});
 }
}
function titleBox(faces,x,y,w,h,z,depth,mat,tag,wire=0){
 const p=[[x,y],[x+w,y],[x+w,y+h],[x,y+h]];
 titleSolid(faces,tag==="letter"?roundCorners(p,Math.min(w,h)*.10,2):p,z+depth,z,mat,tag,wire,Math.min(w,h,depth)*.11);
}
function stageIdentity(faces,chapter,p,t,pal,wire){
 // Only one restrained editorial track system. Nothing appears/disappears at
 // chapter boundaries; a sliding illumination cue interpolates continuously.
 const dark=[pal[0].map(v=>v*.42),pal[1].map(v=>v*.38),pal[2].map(v=>v*.55)];
 titleBox(faces,-1.80,-1.48,3.50,.038,-.67,.08,dark,"rail",wire);
 for(let k=0;k<4;k++){const active=Math.exp(-Math.pow((p*3-k)*1.65,2)),m=dark.map((c,j)=>c.map((v,i)=>lerp(v,pal[j][i],active*.55)));titleBox(faces,-1.75+k*.89,-1.65,.80,.055,-.67,.07,m,"timeline",wire);}
}
function titleMaterial(raw,finish,accent=false){
 const lit=raw[1],blue=raw[2];
 if(finish===1)return [accent?[8,97,196]:[160,166,177],[246,251,255],blue];
 if(finish===2)return [accent?[0,71,159]:[54,60,70],[189,201,215],blue];
 return [accent?blue.map((v,i)=>lerp(v,lit[i],.035)):raw[0].map((v,i)=>lerp(v,lit[i],.83)),lit,blue];
}
// One continuous open-loop filmstrip profile, rather than overlapping cuboids.
// Hole loops use opposite winding; both caps retain openings at every angle.
const stripOuter=roundCorners([[.52,-.62],[.80,-.22],[.77,-.72],[.87,-.87],[1.30,-.87],[1.37,-.79],[1.37,.16],[1.70,.16],[1.70,-.80],[1.49,-1.12],[.89,-1.12],[.56,-.79]],.035,3);
const stripHoles=Array.from({length:4},(_,j)=>{const x=1.445,y=-.70+j*.20,w=.18,h=.105;return roundCorners([[x,y],[x+w,y],[x+w,y+h],[x,y+h]],.012,2);});
const stripUpper=roundCorners([[.54,.28],[.75,.49],[1.23,.49],[1.23,.29],[.91,.29],[.54,-.04]],.027,2);
let logoMeshCache=null;
function buildTitleFaces(p,t,pal,wire=0,labMode=false){
 const faces=[],material=finishIndex;stageIdentity(faces,0,p,t,pal,wire);
 if(logoMeshCache){const neutral=titleMaterial(pal,material,false),blue=titleMaterial(pal,material,true);return faces.concat(logoMeshCache.map(f=>({...f,material:f.blue?blue:neutral,wire})));}
 const first=faces.length;
 // No character moves independently: a coherent brand lockup remains rigid.
 for(const g of titleParts){const outline=logoGlyphs[g.g].map(([x,y])=>[g.x+x*g.w,g.y+y*g.h]),mat=titleMaterial(pal,material,false);titleSolid(faces,outline,.34,-.22,mat,"letter",wire,g.g==="I"?.018:.026);}
 const blueStart=faces.length,fx=titleMaterial(pal,material,true);titleSolid(faces,stripOuter,.34,-.22,fx,"letter",wire,.012,stripHoles);titleSolid(faces,stripUpper,.34,-.22,fx,"letter",wire,.020);
 for(const [x,y,w] of [[.87,.62,.25],[1.21,.85,.20],[1.42,.60,.12]])titleBox(faces,x,y,w,w,-.16,.44,fx,"letter",wire);
 logoMeshCache=faces.slice(first).map((f,i)=>({...f,blue:i>=blueStart-first}));return faces;
}
function paintTitleFace(ctx,rings,fill,stroke,width){
 ctx.beginPath();for(const pts of rings){if(!pts.length)continue;ctx.moveTo(pts[0][0],pts[0][1]);for(let i=1;i<pts.length;i++)ctx.lineTo(pts[i][0],pts[i][1]);ctx.closePath();}
 if(fill){ctx.fillStyle=fill;ctx.fill("evenodd");}if(stroke){ctx.strokeStyle=stroke;ctx.lineWidth=width;ctx.stroke();}
}
function drawTitle(ctx,cx,cy,s,rot,pal,chapter,t,p,wire=0,labMode=false){
 const faces=buildTitleFaces(p,t,pal,wire,labMode),material=finishIndex;
 const transformed=faces.map((f,idx)=>{
  const n=unit3(rot(...f.normal)),c=f.verts.reduce((a,v)=>[a[0]+v[0],a[1]+v[1],a[2]+v[2]],[0,0,0]).map(v=>v/f.verts.length),center=rot(...c),eye=unit3([-center[0],-center[1],4.5-center[2]]),facing=dot(n,...eye);if(wire<=.65&&facing<=.00001)return null;const points3=f.verts.map(v=>rot(...v));
  const points=points3.map(v=>projected(v,cx,cy,s)),rings=f.rings?f.rings.map(r=>r.map(v=>projected(rot(...v),cx,cy,s))):[points];
  return {...f,idx,n,eye,facing,center,points,rings,z:center[2]};
 }).filter(Boolean).sort((a,b)=>a.z-b.z||a.idx-b.idx);
 // Soft contact shadow on a stable horizon; no colour flashes on chapter changes.
 ctx.save();const shadow=ctx.createRadialGradient(cx,cy+s*1.46,s*.12,cx,cy+s*1.46,s*1.9);shadow.addColorStop(0,"rgba(1,5,14,.48)");shadow.addColorStop(.52,"rgba(1,5,14,.22)");shadow.addColorStop(1,"rgba(1,5,14,0)");ctx.translate(cx,cy+s*1.46);ctx.scale(1,.22);ctx.translate(-cx,-(cy+s*1.46));ctx.fillStyle=shadow;ctx.fillRect(cx-s*2.1,cy-s*.65,s*4.2,s*4.2);ctx.restore();
 for(const f of transformed){
  const n=f.n,base=f.material[0],light=f.material[1],accent=f.material[2],isLetter=f.tag==="letter",cap=f.kind==="face"||f.kind==="back";
  const direct=Math.max(0,dot(n,-.48,.67,.565)),fill=Math.max(0,dot(n,.82,-.18,.54)),back=Math.max(0,dot(n,.35,.2,-.91)),rim=Math.pow(1-Math.abs(dot(n,...f.eye)),2.7);
  const half=unit3([-.48+f.eye[0],.67+f.eye[1],.565+f.eye[2]]),spec=Math.pow(Math.max(0,dot(n,...half)),material===1?25:18),gloss=material===1?.35:material===2?.12:.21;
  const ambient=cap?.58:f.kind==="side"?.39:.50,shade=ambient+.30*direct+.13*fill+.18*back;
  const col=base.map((v,k)=>clamp(v*shade+light[k]*(gloss*spec+.055*direct)+accent[k]*(.085*rim+.025*fill),0,255));
  if(wire<.99){
   let paint=rgb(col);
   if(cap&&isLetter){
    const xs=f.points.map(q=>q[0]),ys=f.points.map(q=>q[1]),minX=Math.min(...xs),maxX=Math.max(...xs),minY=Math.min(...ys),maxY=Math.max(...ys),gr=ctx.createLinearGradient(minX,minY,maxX+1,maxY+1);
    gr.addColorStop(0,rgb(col.map((v,k)=>lerp(v,light[k],material===1?.35:.14))));gr.addColorStop(.54,rgb(col));gr.addColorStop(1,rgb(col.map(v=>v*.79)));paint=gr;
   }
   ctx.globalAlpha=1-wire*.78;
   // Fill same-colour seams, but never outline every polygon with white.
   // The continuous bevel strips catch light naturally.
   paintTitleFace(ctx,f.rings,paint,cap?null:rgb(col),.44);
  }
  if(wire>.008){ctx.globalAlpha=(wire*.78+.08)*clamp(f.facing+1,.25,1);paintTitleFace(ctx,f.rings,null,rgba(accent,.85),.55+wire*.55);}
 }
 ctx.globalAlpha=1;
}
function renderReel(now){
 if(document.body.dataset.heroMode==="portal")return;
 const [w,h]=fit(canvas),ctx=canvas.getContext("2d",{alpha:true});if(!ctx)return;
 ctx.clearRect(0,0,w,h);
 const p=progress,chapter=Math.min(3,Math.floor(p*4)),pal=mixPalette(p),t=reduced?0:now*.00038,cx=w*.51,cy=h*.49,s=Math.min(w*.215,h*.278);
 // Readable title face at rest, real depth at all angles and unrestricted
 // pointer-driven yaw. Chapter motion is restrained so text stays legible.
 const rot=makeRotation(.16+.045*Math.sin(p*TAU)+Math.sin(t*.65)*.022+pointer.y*.20+dragPitch,-.24+.22*Math.sin(p*TAU)+Math.sin(t*.72)*.075+pointer.x*.22+dragYaw,-.018+.018*Math.sin(p*TAU));
 // Keep the title defined by red lacquer and neutral reflections, not a glow.

 drawTitle(ctx,cx,cy,s,rot,pal,chapter,t,p,0);
 canvas.dataset.rendered=String(Math.round(p*1000));canvas.dataset.visual="precision-bevel";canvas.dataset.finish=["Opal","Chrome","Obsidian"][finishIndex];canvas.dataset.identity="CINI FX";
}
function timecode(p){const total=Math.round(p*12*24),sec=Math.floor(total/24),frames=total%24;return "00:00:"+String(sec).padStart(2,"0")+":"+String(frames).padStart(2,"0");}
function setProgress(v){progress=clamp(v);const i=Math.min(3,Math.floor(progress*4));if(i!==previousScene){previousScene=i;sticky.dataset.scene=String(i);document.body.dataset.reelScene=String(i);phrases.forEach((x,k)=>{x.classList.toggle("current",k===i);x.setAttribute("aria-hidden",String(k!==i));});steps.forEach((b,k)=>b.setAttribute("aria-pressed",String(k===i)));frameLabel.textContent="CHAPTER 0"+(i+1)+" / 04";artLabel.textContent=artNames[i];}
 scrub.value=Math.round(progress*1000);scrub.setAttribute("aria-valuetext",sceneNames[i]+" — "+Math.round(progress*100)+" percent");tc.textContent=timecode(progress);pct.textContent=String(Math.round(progress*100)).padStart(2,"0")+"%";sticky.style.setProperty("--progress",progress);sticky.dataset.progress=progress.toFixed(3);
}
function metrics(){const r=shell.getBoundingClientRect(),top=Number.parseFloat(getComputedStyle(sticky).top)||0,start=scrollY+r.top-top,travel=Math.max(0,shell.offsetHeight-sticky.offsetHeight);return {start,travel,top};}
function syncFromScroll(){if(reduced||previewManual)return;const m=metrics();setProgress(m.travel?clamp((scrollY-m.start)/m.travel):progress);wake();}
function jump(v,doScroll=true){setProgress(v);if(!reduced&&doScroll){const m=metrics();previewManual=true;window.scrollTo({top:m.start+progress*m.travel,behavior:"instant"});requestAnimationFrame(()=>{previewManual=false;});}renderReel(performance.now());wake();}
function setPlaying(x){playing=x;play.setAttribute("aria-pressed",String(x));play.textContent=x?"Ⅱ Pause reel":"▶ Play reel";if(x){if(progress>.995)jump(0);playStarted=performance.now()-progress*12000;wake();}}
function tick(now){raf=0;if(!visible&&!playing)return;if(playing){const p=clamp((now-playStarted)/12000);if(p>=1){jump(1);setPlaying(false);}else{setProgress(p);if(!reduced){const m=metrics();previewManual=true;window.scrollTo({top:m.start+p*m.travel,behavior:"instant"});requestAnimationFrame(()=>previewManual=false);}}}
 if(!reduced){pointer.x=lerp(pointer.x,pointerAim.x,.08);pointer.y=lerp(pointer.y,pointerAim.y,.08);}
 if(now-lastRender>30){const began=performance.now();renderReel(now);renderCost=renderCost*.9+(performance.now()-began)*.1;if(renderCost>38)qualityScale=Math.max(.65,qualityScale-.012);else if(renderCost<18)qualityScale=Math.min(1,qualityScale+.006);lastRender=now;}
 if(!raf&&((visible&&!reduced&&document.body.dataset.heroMode!=="portal")||playing))raf=requestAnimationFrame(tick);
}
function wake(){if(!raf&&(visible||playing))raf=requestAnimationFrame(tick);}
play.onclick=()=>setPlaying(!playing);
scrub.addEventListener("input",()=>{setPlaying(false);jump(Number(scrub.value)/1000);});
steps.forEach((b,i)=>b.onclick=()=>{setPlaying(false);jump(i===0?0:(i+.40)/4);});
window.addEventListener("scroll",syncFromScroll,{passive:true});
window.addEventListener("resize",()=>{syncFromScroll();renderReel(performance.now());});
window.addEventListener("wheel",()=>{if(playing)setPlaying(false);},{passive:true});
window.addEventListener("touchstart",e=>{if(playing&&!e.target.closest("#reel-play"))setPlaying(false);},{passive:true});
sticky.addEventListener("pointermove",e=>{const r=sticky.getBoundingClientRect();pointerAim.x=clamp((e.clientX-r.left)/r.width)-.5;pointerAim.y=clamp((e.clientY-r.top)/r.height)-.5;});
sticky.addEventListener("pointerleave",()=>{pointerAim.x=0;pointerAim.y=0;});

const art=document.getElementById("reel-art"),resetView=document.getElementById("reset-view");
function reset3D(){dragYaw=0;dragPitch=0;renderReel(performance.now());wake();}
resetView.onclick=e=>{e.stopPropagation();reset3D();};
const finishes=[...document.querySelectorAll("[data-finish]")];
finishes.forEach((button,i)=>button.addEventListener("click",e=>{e.stopPropagation();finishIndex=i;finishes.forEach((b,k)=>b.setAttribute("aria-pressed",String(k===i)));renderReel(performance.now());wake();}));

art.addEventListener("pointerdown",e=>{if(document.body.dataset.heroMode==="portal"||e.target.closest("button,a"))return;setPlaying(false);drag={id:e.pointerId,x:e.clientX,y:e.clientY};art.setPointerCapture(e.pointerId);art.classList.add("grabbing");});
art.addEventListener("pointermove",e=>{if(!drag||e.pointerId!==drag.id)return;dragYaw+=(e.clientX-drag.x)*.009;dragPitch=clamp(dragPitch+(e.clientY-drag.y)*.007,-1.15,1.15);drag.x=e.clientX;drag.y=e.clientY;sticky.dataset.orbit=dragYaw.toFixed(3);if(reduced)renderReel(performance.now());wake();});
function endDrag(){drag=null;art.classList.remove("grabbing");}art.addEventListener("pointerup",endDrag);art.addEventListener("pointercancel",endDrag);
art.addEventListener("keydown",e=>{if(document.body.dataset.heroMode==="portal"||e.target!==art)return;if(["ArrowLeft","ArrowRight","ArrowUp","ArrowDown","Home"].includes(e.key)){e.preventDefault();if(e.key==="Home"){reset3D();return;}if(e.key==="ArrowLeft")dragYaw-=.18;if(e.key==="ArrowRight")dragYaw+=.18;if(e.key==="ArrowUp")dragPitch=clamp(dragPitch-.16,-1.15,1.15);if(e.key==="ArrowDown")dragPitch=clamp(dragPitch+.16,-1.15,1.15);sticky.dataset.orbit=dragYaw.toFixed(3);renderReel(performance.now());wake();}});
new IntersectionObserver(([entry])=>{visible=entry.isIntersecting;if(visible)wake();else if(!playing){cancelAnimationFrame(raf);raf=0;}},{threshold:0}).observe(sticky);
new ResizeObserver(()=>{renderReel(performance.now());}).observe(canvas);
document.addEventListener("cini:hero-mode",()=>{renderReel(performance.now());wake();});
setProgress(0);syncFromScroll();renderReel(performance.now());wake();

if(lab&&labScrub&&labPlay){
 const labDraw=()=>{const [w,h]=fit(lab),ctx=lab.getContext("2d",{alpha:true});if(!ctx)return;const p=labValue/120,pal=palettes[0],s=Math.min(w*.23,h*.26),cx=w*.5,cy=h*.5;
 ctx.clearRect(0,0,w,h);glow(ctx,cx,cy,s,pal);guide(ctx,cx,cy,s,pal,p*TAU);
 const rot=makeRotation(.46+p*.42+labPitch,-.5+p*1.05+labYaw,-.14+p*.40);
 drawTitle(ctx,cx,cy,s,rot,pal,0,p*3.5,p,1-ease(p),true);
 lab.dataset.frame=String(labValue);labTime.textContent="FRAME "+String(Math.round(labValue)).padStart(3,"0")+" / 120";
 labScrub.setAttribute("aria-valuetext",Math.round(p*100)+" percent rendered");document.querySelectorAll("[data-lab-frame]").forEach((button,index)=>button.setAttribute("aria-pressed",String(index===(labValue<27?0:labValue<87?1:2))));};
 function setLab(v){labValue=clamp(Number(v),0,120);labScrub.value=labValue;labDraw();}
 function stopLab(){labPlaying=false;labPlay.setAttribute("aria-pressed","false");labPlay.textContent="▶ Play";cancelAnimationFrame(labRaf);labRaf=0;}
 function labTick(now){if(!labPlaying||!labVisible){stopLab();return;}let v=clamp((now-labStart)/4500)*120;if(now-labLast>34||v>=120){setLab(v);labLast=now;}if(v>=120)stopLab();else labRaf=requestAnimationFrame(labTick);}
 labPlay.onclick=()=>{if(labPlaying){stopLab();return;}if(labValue>=120)setLab(0);labPlaying=true;labPlay.textContent="Ⅱ Pause";labPlay.setAttribute("aria-pressed","true");labStart=performance.now()-labValue/120*4500;labRaf=requestAnimationFrame(labTick);};
 labScrub.addEventListener("input",()=>{stopLab();setLab(labScrub.value);});
 document.querySelectorAll("[data-lab-frame]").forEach(button=>button.onclick=()=>{stopLab();setLab(button.dataset.labFrame);});
 lab.addEventListener("pointerdown",e=>{stopLab();labDrag={id:e.pointerId,x:e.clientX,y:e.clientY};lab.setPointerCapture(e.pointerId);lab.classList.add("grabbing");});
 lab.addEventListener("pointermove",e=>{if(!labDrag||e.pointerId!==labDrag.id)return;labYaw+=(e.clientX-labDrag.x)*.009;labPitch=clamp(labPitch+(e.clientY-labDrag.y)*.007,-1.15,1.15);labDrag.x=e.clientX;labDrag.y=e.clientY;lab.dataset.orbit=labYaw.toFixed(3);labDraw();});
 function stopLabDrag(){labDrag=null;lab.classList.remove("grabbing");}lab.addEventListener("pointerup",stopLabDrag);lab.addEventListener("pointercancel",stopLabDrag);
 lab.addEventListener("keydown",e=>{if(!["ArrowLeft","ArrowRight","ArrowUp","ArrowDown","Home"].includes(e.key))return;e.preventDefault();if(e.key==="Home"){labYaw=0;labPitch=0;}if(e.key==="ArrowLeft")labYaw-=.18;if(e.key==="ArrowRight")labYaw+=.18;if(e.key==="ArrowUp")labPitch=clamp(labPitch-.16,-1.15,1.15);if(e.key==="ArrowDown")labPitch=clamp(labPitch+.16,-1.15,1.15);lab.dataset.orbit=labYaw.toFixed(3);labDraw();});

 let labAutoDone=false;new ResizeObserver(labDraw).observe(lab);new IntersectionObserver(([e])=>{labVisible=e.isIntersecting;if(!labVisible&&labPlaying)stopLab();else if(labVisible){labDraw();if(!reduced&&!labAutoDone&&labValue===0){labAutoDone=true;labPlay.click();}}},{threshold:.38}).observe(lab);setLab(0);
}
})();
