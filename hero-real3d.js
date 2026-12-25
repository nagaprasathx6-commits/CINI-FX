import * as THREE from './cinifx-three.module.min.js';
import { SoftwareRenderer } from './software-renderer.js';
let canvas=document.getElementById('hero3d-canvas');const visual=document.getElementById('launch-visual');
const css=document.body;
if(canvas&&visual){
try{
let renderer,software=false;try{const context=canvas.getContext('webgl2',{alpha:true,depth:true,stencil:false,antialias:true,premultipliedAlpha:true,preserveDrawingBuffer:false,powerPreference:'high-performance',failIfMajorPerformanceCaveat:false});if(!context)throw new Error('WebGL2 unavailable; use the software renderer.');renderer=new THREE.WebGLRenderer({canvas,context,alpha:true,antialias:true,powerPreference:'high-performance'});}catch(error){software=true;const alternate=canvas.cloneNode(false);canvas.replaceWith(alternate);canvas=alternate;renderer=new SoftwareRenderer(canvas);}
renderer.setClearColor(0x07101c,0);renderer.outputColorSpace=THREE.SRGBColorSpace;renderer.toneMapping=THREE.ACESFilmicToneMapping;renderer.toneMappingExposure=1.22;
const scene=new THREE.Scene(), camera=new THREE.PerspectiveCamera(38,1,.1,50);
const rig=new THREE.Group();scene.add(rig);
const mat=(c,m=.6,r=.28,extra={})=>new THREE.MeshStandardMaterial({color:c,metalness:m,roughness:r,envMapIntensity:.95,...extra});
const silver=mat(0x98b8db,.88,.21),steel=mat(0x3e5d81,.84,.24),dark=mat(0x0e1726,.66,.36),midnight=mat(0x142d55,.80,.27),blue=mat(0x0d67c9,.73,.21),blueDeep=mat(0x114a93,.75,.29),rubber=mat(0x10151d,.1,.75),white=mat(0xf1f6ff,.2,.28),gold=mat(0xdbb16b,.75,.35);
const lightBlue=new THREE.MeshBasicMaterial({color:0x60c5ff});const accent=new THREE.MeshBasicMaterial({color:0x1789ff});
const gentle=new THREE.MeshBasicMaterial({color:0x3769a3});
function mesh(g,m,p,xyz=[0,0,0],rot=[0,0,0]){const o=new THREE.Mesh(g,m);o.position.set(...xyz);o.rotation.set(...rot);p.add(o);return o}
function box(p,m,x,y,z,dx,dy,dz){return mesh(new THREE.BoxGeometry(dx,dy,dz),m,p,[x,y,z])}
function cyl(p,m,x,y,z,r1,r2,h,n=32,axis='y'){let o=mesh(new THREE.CylinderGeometry(r1,r2,h,software?Math.min(n,28):n),m,p,[x,y,z]);if(axis==='z')o.rotation.x=Math.PI/2;return o}
function tor(p,m,x,y,z,r,t=.035,n=110){return mesh(new THREE.TorusGeometry(r,t,software?5:9,software?Math.min(n,42):n),m,p,[x,y,z])}
function ring(p,m,x,y,z,r,inner,depth,bevel=.035){const s=new THREE.Shape();s.absarc(0,0,r,0,Math.PI*2,false);const h=new THREE.Path();h.absarc(0,0,inner,0,Math.PI*2,true);s.holes.push(h);const g=new THREE.ExtrudeGeometry(s,{depth,bevelEnabled:true,bevelSize:bevel,bevelThickness:bevel,bevelSegments:software?1:3,curveSegments:software?18:64,steps:1});return mesh(g,m,p,[x,y,z-depth/2]);}
function bar(p,m,a,b,r=.045,n=12){let va=new THREE.Vector3(...a),vb=new THREE.Vector3(...b),dir=vb.clone().sub(va),mid=va.clone().add(vb).multiplyScalar(.5);let o=mesh(new THREE.CylinderGeometry(r,r,dir.length(),n),m,p,mid.toArray());o.quaternion.setFromUnitVectors(new THREE.Vector3(0,1,0),dir.normalize());return o;}
function plate(p,m,pos,w,h,d=.04,bevel=.045){const sh=new THREE.Shape(),x=-w/2,y=-h/2,r=Math.min(bevel,w/4,h/4);sh.moveTo(x+r,y);sh.lineTo(x+w-r,y);sh.quadraticCurveTo(x+w,y,x+w,y+r);sh.lineTo(x+w,y+h-r);sh.quadraticCurveTo(x+w,y+h,x+w-r,y+h);sh.lineTo(x+r,y+h);sh.quadraticCurveTo(x,y+h,x,y+h-r);sh.lineTo(x,y+r);sh.quadraticCurveTo(x,y,x+r,y);return mesh(new THREE.ExtrudeGeometry(sh,{depth:d,bevelEnabled:true,bevelSegments:2,bevelSize:.018,bevelThickness:.018,curveSegments:5}),m,p,pos);}
function setInstanced(g,m,p,count,transform){const o=new THREE.InstancedMesh(g,m,count),dummy=new THREE.Object3D();for(let i=0;i<count;i++){dummy.position.set(0,0,0);dummy.rotation.set(0,0,0);dummy.scale.setScalar(1);transform(dummy,i,count);dummy.updateMatrix();o.setMatrixAt(i,dummy.matrix)}p.add(o);return o}
function group(p,x=0,y=0,z=0){const g=new THREE.Group();g.position.set(x,y,z);p.add(g);return g}
function labelTexture(words,opts={}){const c=document.createElement('canvas');c.width=1024;c.height=256;const ctx=c.getContext('2d');ctx.clearRect(0,0,1024,256);ctx.fillStyle=opts.bg||'#0b1a30';ctx.roundRect(10,10,1004,236,30);ctx.fill();ctx.strokeStyle='#60b0ff';ctx.lineWidth=3;ctx.stroke();ctx.fillStyle=opts.color||'#e4f2ff';ctx.font='800 116px Arial';ctx.textAlign='center';ctx.textBaseline='middle';ctx.fillText(words,512,122);const t=new THREE.CanvasTexture(c);t.colorSpace=THREE.SRGBColorSpace;return t;}
function label(p,x,y,z,w,h,t){return mesh(new THREE.PlaneGeometry(w,h),new THREE.MeshBasicMaterial({map:labelTexture(t),transparent:true,depthWrite:false}),p,[x,y,z]);}
// Physically lit studio environment: procedural room, broad softbox reflections.
const envScene=new THREE.Scene();envScene.background=new THREE.Color(0x142339);
const envPanel=(x,y,z,sx,sy,sz,color)=>mesh(new THREE.BoxGeometry(sx,sy,sz),new THREE.MeshBasicMaterial({color}),envScene,[x,y,z]);
envPanel(0,5,0,7,.1,4,0xe5f4ff);envPanel(-5,1,2,.15,5,6,0xb8d9ff);envPanel(4,1,-2,.1,5,4,0x327dd1);envPanel(0,-4,1,6,.1,7,0x22374f);envPanel(1,1,6,4,2,.1,0x799dbe);
if(!software){const pmrem=new THREE.PMREMGenerator(renderer);scene.environment=pmrem.fromScene(envScene,.055).texture;pmrem.dispose();}envScene.traverse(o=>{if(o.isMesh){o.geometry.dispose();o.material.dispose();}});
scene.add(new THREE.HemisphereLight(0xd9edff,0x1b2943,2.0));const key=new THREE.DirectionalLight(0xe7f5ff,3.0);key.position.set(-4,7,6);scene.add(key);const rim=new THREE.DirectionalLight(0x5ba7ff,2.65);rim.position.set(6,3,-3);scene.add(rim);const fill=new THREE.DirectionalLight(0xb0cfff,1.0);fill.position.set(-3,0,-4);scene.add(fill);
// Actual platform mesh, contact-shadow disc, inset rail geometry.
const platform=group(rig,0,-2.18,0);
const deck=cyl(platform,midnight,0,-.13,0,2.88,2.98,.26,96);
cyl(platform,steel,0,-.27,0,2.89,2.89,.05,96);
const deckRim=tor(platform,silver,0,.005,0,2.8,.025,120);deckRim.rotation.x=Math.PI/2;
let led=tor(platform,lightBlue,0,-.18,0,2.925,.022,120);led.rotation.x=Math.PI/2;
const tc=document.createElement('canvas');tc.width=tc.height=128;const ct=tc.getContext('2d');const grd=ct.createRadialGradient(64,64,8,64,64,64);grd.addColorStop(0,'rgba(0,0,0,.62)');grd.addColorStop(1,'rgba(0,0,0,0)');ct.fillStyle=grd;ct.fillRect(0,0,128,128);
let sh=mesh(new THREE.PlaneGeometry(7.9,6.1),new THREE.MeshBasicMaterial({map:new THREE.CanvasTexture(tc),transparent:true,depthWrite:false}),rig,[0,-2.46,0],[-Math.PI/2,0,0]);
for(let i=0;i<8;i++){const a=i*Math.PI/4;const v=group(platform,2.55*Math.cos(a),.025,2.55*Math.sin(a));v.rotation.y=-a;box(v,lightBlue,0,0,0,.27,.02,.055);}
const stand=group(rig,0,-1.98,-.13);box(stand,dark,0,.16,0,2.0,.27,1.07);plate(stand,blueDeep,[0,.26,.54],1.48,.32,.09,.065);label(stand,0,.27,.665,.8,.20,'CINI FX');
// Main lens housing: real extruded rings, bevels, barrel, knurled grip and screws.
const barrel=group(rig,0,.01,0);
barrel.rotation.y=-.16;barrel.rotation.x=.045;
ring(barrel,dark,0,0,-.46,1.97,1.48,.40,.07);
ring(barrel,blueDeep,0,0,-.22,2.00,1.57,.34,.065);
ring(barrel,steel,0,0,.03,2.04,1.60,.29,.04);
ring(barrel,blue,0,0,.31,2.075,1.70,.23,.075);
ring(barrel,dark,0,0,.49,1.76,1.56,.095,.02);
tor(barrel,silver,0,0,.43,2.035,.042,144);tor(barrel,lightBlue,0,0,.50,1.821,.025,144);tor(barrel,steel,0,0,.56,1.68,.035,128);
setInstanced(new THREE.BoxGeometry(.048,.12,.22),dark,barrel,software?56:104,(d,i,n)=>{let a=i/n*Math.PI*2;d.position.set(2.02*Math.cos(a),2.02*Math.sin(a),.02);d.rotation.z=a-Math.PI/2;});
setInstanced(new THREE.CylinderGeometry(.038,.038,.035,8),silver,barrel,12,(d,i,n)=>{let a=i/n*Math.PI*2;d.position.set(1.92*Math.cos(a),1.92*Math.sin(a),.46);d.rotation.x=Math.PI/2;});
setInstanced(new THREE.BoxGeometry(.016,.055,.016),white,barrel,40,(d,i,n)=>{let a=i/n*Math.PI*2;d.position.set(1.91*Math.cos(a),1.91*Math.sin(a),.51);d.rotation.z=a-Math.PI/2;});
const lensUV=new THREE.ShaderMaterial({uniforms:{time:{value:0}},vertexShader:'varying vec2 vUv; void main(){vUv=uv; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.0);}',fragmentShader:`
varying vec2 vUv; uniform float time;
float hash(vec2 v){return fract(sin(dot(v,vec2(127.1,311.7)))*43758.5453);}
void main(){vec2 p=(vUv-.5)*2.;float r=length(p);float a=atan(p.y,p.x);float spin=a+time*.08+r*3.7;
float core=exp(-r*r*6.0), light=pow(max(.0,cos(spin*2.0+sin(r*6.0)*1.2)),6.0)*exp(-r*2.0);
float rings=pow(max(0.,cos(31.0*r-time*.65)),16.0)*.13;
vec2 pp=p*58.;float st=step(.993,hash(floor(pp)))*(1.0-smoothstep(.16,.48,length(fract(pp)-.5)))*.58;
vec3 color=vec3(.011,.039,.088)+core*vec3(.038,.20,.43)+light*vec3(.01,.18,.47)+rings*vec3(.03,.28,.58)+st*vec3(.45,.78,1.);
color+=exp(-pow((r-.68)*28.,2.))*.14*vec3(.04,.5,1.);
color+=exp(-r*r*63.)*vec3(.35,.65,1.0);color*=1.-.38*smoothstep(.74,1.0,r);
gl_FragColor=vec4(color,1.);}`});
mesh(new THREE.CircleGeometry(1.59,128),lensUV,barrel,[0,0,-.18]);const innerGlow=tor(barrel,accent,0,0,-.08,1.42,.035,112);
const iris=group(barrel,0,0,.17);const bladeMat=mat(0x182d49,.80,.30);
function irisBlade(){const sh=new THREE.Shape();sh.moveTo(0.97,.15);sh.quadraticCurveTo(1.31,.12,1.66,.12);sh.absarc(0,0,1.66,.073,.83,false);sh.quadraticCurveTo(1.25,1.04,.79,.74);sh.quadraticCurveTo(.97,.6,.97,.15);return new THREE.ExtrudeGeometry(sh,{depth:.045,bevelEnabled:true,bevelSize:.016,bevelThickness:.016,bevelSegments:2,curveSegments:14});}
const bladeGeom=irisBlade();for(let i=0;i<8;i++){let b=mesh(bladeGeom,bladeMat,iris,[0,0,0]);b.rotation.z=i*Math.PI/4;}
tor(barrel,steel,0,0,.23,1.62,.024,110);
const glass=new THREE.MeshPhysicalMaterial({color:0x87b9ed,metalness:.10,roughness:.09,clearcoat:1,transparent:true,opacity:.11,depthWrite:false,envMapIntensity:1.6});
const gl=mesh(new THREE.SphereGeometry(1.57,software?24:48,software?12:20),glass,barrel,[0,0,.18]);gl.scale.set(1,1,.08);gl.renderOrder=5;
// Tangible stage components. Film reel with holes and bevels, not a 2D sprite.
const film=group(rig,-2.27,-1.47,.83);film.rotation.set(.05,.40,-.18);const R=.70;
function reelFace(){let s=new THREE.Shape();s.absarc(0,0,R,0,Math.PI*2,false);let center=new THREE.Path();center.absarc(0,0,.13,0,Math.PI*2,true);s.holes.push(center);for(let i=0;i<5;i++){let h=new THREE.Path(),a=i*Math.PI*2/5;h.absarc(.42*Math.cos(a),.42*Math.sin(a),.175,0,Math.PI*2,true);s.holes.push(h);}return new THREE.ExtrudeGeometry(s,{depth:.055,bevelEnabled:true,bevelSize:.022,bevelThickness:.022,bevelSegments:software?1:3,curveSegments:software?12:40});}
mesh(reelFace(),silver,film,[0,0,.12]);mesh(reelFace(),steel,film,[0,0,-.17]);cyl(film,dark,0,0,-.03,.58,.58,.23,64,'z');tor(film,blue,0,0,.2,.65,.027,90);cyl(film,silver,0,0,.205,.1,.1,.075,24,'z');
// Folded cinema clapperboard at the right. Individual diagonal slate tiles.
const clap=group(rig,2.12,-1.39,.92);clap.rotation.set(-.10,-.28,.12);plate(clap,dark,[0,0,0],1.20,.85,.09,.055);
for(let i=0;i<3;i++)box(clap,steel,0,.09-i*.20,.115,1.02,.019,.008);
let top=group(clap,0,.47,.025);box(top,midnight,0,0,0,1.24,.19,.16);
for(let i=0;i<5;i++){let c=box(top,i%2?blue:white,-.51+i*.255,0,.088,.12,.175,.012);c.rotation.z=-.30;}
let hinge=group(clap,-.57,.48,0);hinge.rotation.z=.43;box(hinge,midnight,.55,.10,0,1.24,.17,.16);
for(let i=0;i<5;i++){let c=box(hinge,i%2?white:blue,.05+i*.25,.1,.088,.12,.16,.012);c.rotation.z=-.29;}
cyl(clap,silver,-.55,.48,.14,.047,.047,.04,24,'z');
label(clap,0,-.24,.13,.64,.13,'FX');
// Cinema camera on a tripod with lens, matte box, viewfinder, wheels and practical light.
const cameraRig=group(rig,-2.53,-.84,-.38);cameraRig.rotation.y=.48;
const camBody=group(cameraRig,0,.20,0);plate(camBody,midnight,[0,0,0],.88,.53,.36,.07);box(camBody,steel,0,.33,.1,.57,.065,.32);bar(camBody,silver,[-.21,.39,.1],[.21,.39,.1],.038);cyl(camBody,dark,.0,0,.45,.24,.25,.24,48,'z');tor(camBody,blue,0,0,.58,.235,.035,60);cyl(camBody,steel,0,0,.61,.185,.185,.05,48,'z');const lens=mesh(new THREE.CircleGeometry(.172,48),mat(0x0e66b6,.4,.08,{emissive:0x06182d}),camBody,[0,0,.643]);box(camBody,dark,.52,.04,.13,.19,.26,.30);box(camBody,lightBlue,.52,.04,.293,.12,.15,.011);box(camBody,blueDeep,-.46,-.01,.21,.08,.34,.36);
const tripod=group(cameraRig,0,-.08,.12);cyl(tripod,silver,0,-.1,0,.08,.08,.2,16);for(let i=0;i<3;i++){let a=i*Math.PI*2/3;bar(tripod,dark,[0,-.14,0],[.48*Math.cos(a),-1.23,.48*Math.sin(a)],.045);bar(tripod,steel,[0,-.26,0],[.31*Math.cos(a),-.92,.31*Math.sin(a)],.029);box(tripod,rubber,.48*Math.cos(a),-1.25,.48*Math.sin(a),.16,.07,.14);}
const lamp=group(rig,2.55,-.40,-.60);lamp.rotation.y=-.32;const head=group(lamp,0,.45,0);head.rotation.x=-.10;plate(head,dark,[0,0,0],.56,.48,.30,.045);box(head,steel,0,0,.335,.52,.44,.05);box(head,lightBlue,0,0,.37,.39,.31,.02);
for(const [x,y] of [[0,.31],[0,-.31],[.345,0],[-.345,0]]){const b=box(head,midnight,x,y,.40,x? .12:.53,y?.12:.42,.07);b.rotation.y=x*.9;b.rotation.x=y*.9}
for(let i=0;i<3;i++){let a=i*Math.PI*2/3;bar(lamp,steel,[0,.1,0],[.42*Math.cos(a),-1.72,.42*Math.sin(a)],.04)}bar(lamp,dark,[0,-.42,0],[0,.45,0],.055);
// Two physically modeled supporting orbit structures behind the hero.
const backOrbit=group(rig,0,.06,-.78);let o=tor(backOrbit,steel,0,0,0,2.49,.025,120);o.rotation.set(.36,.38,.1);let o2=tor(backOrbit,gentle,0,0,-.04,2.68,.014,120);o2.rotation.set(-.39,.2,.0);
const orbitDot=mesh(new THREE.SphereGeometry(.075,16,12),lightBlue,backOrbit,[2.5,0,0]);
// Custom real-time 3D interaction, no full-scene image. Limit device draw cost and sleep offscreen.
let width=0,height=0,visible=true,paused=false,raf=0,last=0,elapsed=0,prev=0,frames=0;
const reduced=matchMedia('(prefers-reduced-motion: reduce)');
let yaw=-.10,pitch=.075,targetYaw=-.10,targetPitch=.075,drag=null,quality=Math.min(devicePixelRatio,software?1:1.4),cost=0,fr=0,dprChanged=false;
function resize(){const r=canvas.getBoundingClientRect();if(r.width<2||r.height<2)return false;const w=Math.round(r.width),h=Math.round(r.height);if(w===width&&h===height&&!dprChanged)return true;width=w;height=h;dprChanged=false;renderer.setPixelRatio(quality);renderer.setSize(w,h,false);camera.aspect=w/h;camera.fov=38;camera.position.set(0,1.05,10.6*Math.max(1,1.11/camera.aspect));camera.lookAt(0,-.2,0);camera.updateProjectionMatrix();return true;}
function render(now=performance.now()){if(!resize()||css.dataset.heroMode!=='portal')return;const dt=Math.min(.05,last? (now-last)/1000:0);last=now; if(!paused&&!reduced.matches&&!software)elapsed+=dt;
if(software){yaw=targetYaw;pitch=targetPitch}else{yaw+=(targetYaw-yaw)*.16;pitch+=(targetPitch-pitch)*.16;}rig.rotation.y=yaw;rig.rotation.x=pitch;
barrel.rotation.y=-.15+Math.sin(elapsed*.47)*.055;barrel.rotation.x=.045;
iris.rotation.z=elapsed*.055;innerGlow.rotation.z=elapsed*.15;lensUV.uniforms.time.value=elapsed;
orbitDot.position.set(2.51*Math.cos(elapsed*.2),2.51*Math.sin(elapsed*.2),-.05);
hinge.rotation.z=.40+.095*Math.sin(elapsed*.75);cameraRig.rotation.y=.48+.07*Math.sin(elapsed*.65);
const start=performance.now();renderer.render(scene,camera);cost=cost*.93+(performance.now()-start)*.07;frames++;canvas.dataset.frames=String(frames);canvas.dataset.triangles=String(renderer.info.render.triangles);canvas.dataset.engine=software?'software-real-3d':'webgl-real-3d';if(cost>22&&quality>.85&&frames%45===0){quality=Math.max(.85,quality-.15);dprChanged=true}}
function tick(now){raf=0;if(!visible||css.dataset.heroMode!=='portal'||document.hidden)return;const active=!software&&!paused&&!reduced.matches;const moving=Math.abs(targetYaw-yaw)+Math.abs(targetPitch-pitch)>.001;if(software||now-prev>25||!active){render(now);prev=now}if(active||(!software&&moving))raf=requestAnimationFrame(tick)}
function wake(){if(!raf&&visible&&css.dataset.heroMode==='portal'&&!document.hidden){raf=requestAnimationFrame(tick)}}
canvas.tabIndex=0;canvas.setAttribute('aria-label','Live 3D lens, drag to rotate. Arrow keys rotate; Home resets.');
canvas.addEventListener('pointerdown',e=>{if(e.button!==0)return;drag={id:e.pointerId,x:e.clientX,y:e.clientY};canvas.setPointerCapture(e.pointerId);canvas.classList.add('dragging');wake()});
canvas.addEventListener('pointermove',e=>{if(!drag||drag.id!==e.pointerId)return;targetYaw=Math.max(-.8,Math.min(.8,targetYaw+(e.clientX-drag.x)*.006));targetPitch=Math.max(-.20,Math.min(.25,targetPitch+(e.clientY-drag.y)*.004));drag.x=e.clientX;drag.y=e.clientY;wake()});
function end(){drag=null;canvas.classList.remove('dragging');}canvas.addEventListener('pointerup',end);canvas.addEventListener('pointercancel',end);
canvas.addEventListener('keydown',e=>{if(['ArrowLeft','ArrowRight','ArrowUp','ArrowDown','Home'].includes(e.key)){e.preventDefault();if(e.key==='Home'){targetYaw=-.10;targetPitch=.075}else if(e.key==='ArrowLeft')targetYaw=Math.max(-.8,targetYaw-.14);else if(e.key==='ArrowRight')targetYaw=Math.min(.8,targetYaw+.14);else if(e.key==='ArrowUp')targetPitch=Math.max(-.2,targetPitch-.09);else targetPitch=Math.min(.25,targetPitch+.09);wake()}});
document.addEventListener('cini:portal-pause',e=>{paused=!!e.detail;wake()});document.addEventListener('cini:hero-mode',()=>{if(css.dataset.heroMode==='portal'){visible=true;wake()}else{cancelAnimationFrame(raf);raf=0}});
document.addEventListener('visibilitychange',()=>{if(document.hidden){cancelAnimationFrame(raf);raf=0;}else wake()});
new IntersectionObserver(([entry])=>{visible=entry.isIntersecting;if(visible)wake();else{cancelAnimationFrame(raf);raf=0}},{threshold:.03}).observe(visual);
new ResizeObserver(()=>{width=0;wake()}).observe(canvas);reduced.addEventListener?.('change',wake);paused=reduced.matches;wake();
canvas.addEventListener('webglcontextlost',e=>{e.preventDefault();cancelAnimationFrame(raf);raf=0;fallback()},{once:true});
function fallback(){css.dataset.heroMode='title';const toggle=document.getElementById('hero-mode-toggle');if(toggle){toggle.hidden=true}document.dispatchEvent(new Event('cini:hero-mode'))}
}catch(err){console.warn('CINI FX WebGL unavailable; using existing 3D title',err);css.dataset.heroMode='title';const toggle=document.getElementById('hero-mode-toggle');if(toggle)toggle.hidden=true;document.dispatchEvent(new Event('cini:hero-mode'))}
}
