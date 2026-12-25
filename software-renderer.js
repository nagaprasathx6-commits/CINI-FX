// Lightweight Canvas 2D software rasterizer for the same actual 3D scene.
// It transforms 3D mesh vertices, projects them, depth-orders faces and evaluates lights.
// No flat hero image is used on browsers without WebGL.
import * as T from './cinifx-three.module.min.js';
export class SoftwareRenderer{
 constructor(canvas){this.canvas=canvas;this.ctx=canvas.getContext('2d',{alpha:true});if(!this.ctx)throw Error('No canvas context');this.info={render:{triangles:0}};this.pixelRatio=1;this.w=1;this.h=1;this.tmp=new T.Matrix4();this.cameraM=new T.Matrix4();this.model=new T.Matrix4();this.instance=new T.Matrix4();this.normal=new T.Matrix3();}
 setClearColor(){} setPixelRatio(v){this.pixelRatio=Math.min(1.15,v)} setSize(w,h){this.w=w;this.h=h;this.canvas.width=Math.round(w*this.pixelRatio);this.canvas.height=Math.round(h*this.pixelRatio)}
 render(scene,camera){
  const ctx=this.ctx,W=this.canvas.width,H=this.canvas.height;
  ctx.clearRect(0,0,W,H);scene.updateMatrixWorld(true);camera.updateMatrixWorld(true);this.cameraM.multiplyMatrices(camera.projectionMatrix,camera.matrixWorldInverse);let commands=[],triangles=0;
  const light1=[-.45,.65,.61],light2=[.71,.12,-.69],light3=[.18,.25,.95];
  const add=(obj,model)=>{
   const g=obj.geometry,m=obj.material;if(!g||!m||Array.isArray(m)||m.opacity<.15)return;
   const p=g.attributes.position,n=g.attributes.normal,index=g.index; if(!p)return;
   const M=this.tmp.multiplyMatrices(this.cameraM,model).elements, N=this.normal.getNormalMatrix(model).elements;
   const positions=p.array, normals=n?.array, count=p.count, screen=new Float32Array(count*3);
   for(let i=0;i<count;i++){const a=i*3,x=positions[a],y=positions[a+1],z=positions[a+2],w=M[3]*x+M[7]*y+M[11]*z+M[15];screen[a]=(M[0]*x+M[4]*y+M[8]*z+M[12])/w*W*.5+W*.5;screen[a+1]=H*.5-(M[1]*x+M[5]*y+M[9]*z+M[13])/w*H*.5;screen[a+2]=(M[2]*x+M[6]*y+M[10]*z+M[14])/w}
   // Procedural lens display, drawn inside the projected true geometry.
   if(m.isShaderMaterial&&g.type==='CircleGeometry'){
     let pts=[];for(let i=1;i<count;i++){pts.push([screen[i*3],screen[i*3+1]])}
     const cx=screen[0],cy=screen[1],r=Math.max(...pts.map(q=>Math.hypot(q[0]-cx,q[1]-cy)));
     commands.push({z:screen[2],kind:'lens',pts,cx,cy,r,time:m.uniforms?.time?.value||0});return;
   }
   // Text plates and procedural contact shadow are simple mapped 3D planes.
   if(m.map?.image&&g.type==='PlaneGeometry'&&count===4){
     const q=[0,1,3,2].map(i=>[screen[i*3],screen[i*3+1]]);commands.push({z:(screen[2]+screen[5]+screen[8]+screen[11])*.25,kind:'map',q,img:m.map.image});return;
   }
   if(m.transparent)return; // Skip transparent lens cover in CPU mode, aperture is still full geometry.
   const base=m.color||new T.Color(0x7296bd),metal=m.metalness||0,em=m.emissive||null,rough=m.roughness??.4,basic=m.isMeshBasicMaterial;
   const idx=index?.array, len=idx?idx.length:count;
   for(let k=0;k<len;k+=3){
    const ia=(idx?idx[k]:k)*3,ib=(idx?idx[k+1]:k+1)*3,ic=(idx?idx[k+2]:k+2)*3;
    const ax=screen[ia],ay=screen[ia+1],bx=screen[ib],by=screen[ib+1],cx=screen[ic],cy=screen[ic+1];
    const cross=(bx-ax)*(cy-ay)-(by-ay)*(cx-ax);if(cross>=-.02)continue;
    if(Math.max(ax,bx,cx)<0||Math.min(ax,bx,cx)>W||Math.max(ay,by,cy)<0||Math.min(ay,by,cy)>H)continue;
    let nx=0,ny=0,nz=1;
    if(normals){let u=normals[ia]+normals[ib]+normals[ic],v=normals[ia+1]+normals[ib+1]+normals[ic+1],w=normals[ia+2]+normals[ib+2]+normals[ic+2];nx=N[0]*u+N[3]*v+N[6]*w;ny=N[1]*u+N[4]*v+N[7]*w;nz=N[2]*u+N[5]*v+N[8]*w;let l=Math.hypot(nx,ny,nz)||1;nx/=l;ny/=l;nz/=l}
    let d=Math.max(0,nx*light1[0]+ny*light1[1]+nz*light1[2]),r=Math.max(0,nx*light2[0]+ny*light2[1]+nz*light2[2]),f=Math.max(0,nx*light3[0]+ny*light3[1]+nz*light3[2]);
    let shade=basic?1:.23+d*.76+r*.27+f*.12;
    let highlight=basic?0:Math.pow(Math.max(0,nx*-.26+ny*.42+nz*.865),7+15*(1-rough))*(.20+metal*.38);
    // A broad reflection band across the cylindrical metal surfaces.
    let refl=basic?0:metal*.08*(1+Math.cos(nx*7.6+ny*4.0));
    const srgb=x=>Math.round(255*Math.pow(Math.max(0,Math.min(1,x)),.4545));
    const red=srgb(base.r*shade+highlight*.75+refl*.35+(em?.r||0)*.4);
    const green=srgb(base.g*shade+highlight*.88+refl*.57+(em?.g||0)*.4);
    const blue=srgb(base.b*shade+highlight+refl*.85+(em?.b||0)*.4);
    commands.push({z:(screen[ia+2]+screen[ib+2]+screen[ic+2])/3,kind:'tri',ax,ay,bx,by,cx,cy,color:'rgb('+red+','+green+','+blue+')'});triangles++;
   }
  };
  scene.traverse(o=>{if(!o.isMesh||!o.visible)return;if(o.isInstancedMesh){for(let i=0;i<o.count;i++){o.getMatrixAt(i,this.instance);this.model.multiplyMatrices(o.matrixWorld,this.instance);add(o,this.model)}}else add(o,o.matrixWorld)});
  commands.sort((a,b)=>b.z-a.z);
  let last='';ctx.lineWidth=.40;ctx.lineJoin='round';
  for(const c of commands){
   if(c.kind==='tri'){if(last!==c.color){ctx.fillStyle=c.color;ctx.strokeStyle=c.color;last=c.color}ctx.beginPath();ctx.moveTo(c.ax,c.ay);ctx.lineTo(c.bx,c.by);ctx.lineTo(c.cx,c.cy);ctx.closePath();ctx.fill();ctx.stroke();}
   else if(c.kind==='lens'){
    ctx.save();ctx.beginPath();c.pts.forEach((p,i)=>i?ctx.lineTo(p[0],p[1]):ctx.moveTo(p[0],p[1]));ctx.closePath();ctx.clip();
    const x=c.cx,y=c.cy,r=c.r;let gr=ctx.createRadialGradient(x-r*.05,y-r*.04,r*.01,x,y,r);gr.addColorStop(0,'#b9ecff');gr.addColorStop(.14,'#448dea');gr.addColorStop(.40,'#163b84');gr.addColorStop(.75,'#0f2147');gr.addColorStop(1,'#081224');ctx.fillStyle=gr;ctx.fillRect(x-r,y-r,2*r,2*r);
    ctx.lineWidth=1.5;for(let i=1;i<8;i++){ctx.strokeStyle='rgba(99,177,255,'+(.19-i*.014)+')';ctx.beginPath();ctx.arc(x,y,r*i/8,0,Math.PI*2);ctx.stroke()}
    for(let j=0;j<5;j++){ctx.strokeStyle=j%2?'rgba(125,207,255,.18)':'rgba(86,128,255,.27)';ctx.lineWidth=2.0;ctx.beginPath();for(let k=0;k<=100;k++){let phi=k/100*Math.PI*2.2+j*Math.PI*.4+c.time*.12;let rr=r*(.1+.8*k/100);let a=x+rr*Math.cos(phi),b=y+rr*.77*Math.sin(phi);if(k===0)ctx.moveTo(a,b);else ctx.lineTo(a,b)}ctx.stroke()}
    ctx.restore();last='';
   } else if(c.kind==='map'){
     const [a,b,cc,d]=c.q;ctx.save();ctx.beginPath();ctx.moveTo(...a);ctx.lineTo(...b);ctx.lineTo(...cc);ctx.lineTo(...d);ctx.closePath();ctx.clip();
     ctx.setTransform((b[0]-a[0])/c.img.width,(b[1]-a[1])/c.img.width,(d[0]-a[0])/c.img.height,(d[1]-a[1])/c.img.height,a[0],a[1]);ctx.drawImage(c.img,0,0);ctx.restore();last='';
   }
  }
  this.info.render.triangles=triangles;
 }
}
