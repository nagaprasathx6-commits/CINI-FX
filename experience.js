(() => {
"use strict";
let canvas=document.getElementById("scene");const stage=document.querySelector(".world-stage");
const pause=document.getElementById("spin"), rotate=document.getElementById("rotate"), reset=document.getElementById("world-reset"), themeBtns=[...document.querySelectorAll("[data-world]")];
let yaw=.45,pitch=.14,theme=0,paused=matchMedia("(prefers-reduced-motion: reduce)").matches,visible=true,drag=null,last=0,raf=0,dirty=true;
const setPause=()=>{pause.textContent=paused?"Play orbit":"Pause orbit";pause.setAttribute("aria-pressed",String(paused));};
setPause();
const gl=canvas.getContext("webgl",{alpha:true,antialias:false,preserveDrawingBuffer:false,premultipliedAlpha:false});
let program=null,uniforms={};
if(gl){
 const vertex='attribute vec2 a; void main(){gl_Position=vec4(a,0.,1.);}';
 const fragment=`
 precision highp float;
 uniform vec2 res;uniform float yaw,pitch,theme,t;
 float hash(vec3 p){return fract(sin(dot(p,vec3(127.1,311.7,74.7)))*43758.5453);}
 float noise(vec3 p){vec3 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);
 return mix(mix(mix(hash(i),hash(i+vec3(1,0,0)),f.x),mix(hash(i+vec3(0,1,0)),hash(i+vec3(1,1,0)),f.x),f.y),mix(mix(hash(i+vec3(0,0,1)),hash(i+vec3(1,0,1)),f.x),mix(hash(i+vec3(0,1,1)),hash(i+vec3(1,1,1)),f.x),f.y),f.z);}
 float fbm(vec3 p){float n=0.,w=.5;for(int i=0;i<4;i++){n+=w*noise(p);p=p*2.06+vec3(9.2,2.7,5.6);w*=.5;}return n;}
 vec3 spin(vec3 p){float c=cos(yaw),s=sin(yaw);p=vec3(c*p.x+s*p.z,p.y,-s*p.x+c*p.z);c=cos(pitch);s=sin(pitch);return vec3(p.x,c*p.y-s*p.z,s*p.y+c*p.z);}
 void main(){
 vec2 uv=(gl_FragCoord.xy-res*.5)/min(res.x,res.y)*2.95;uv.y+=.01;
 float radius=length(uv);vec3 a,m,b,rim;
 if(theme<.5){a=vec3(.025,.16,.29);m=vec3(.08,.56,.65);b=vec3(.85,.97,.96);rim=vec3(.30,.98,.90);}
 else if(theme<1.5){a=vec3(.12,.05,.23);m=vec3(.53,.19,.78);b=vec3(1.,.74,.93);rim=vec3(.61,.38,1.);}
 else{a=vec3(.25,.055,.042);m=vec3(.88,.34,.10);b=vec3(1.,.89,.58);rim=vec3(1.,.54,.18);}
 vec3 color=vec3(0.);float alpha=0.;
 float haze=exp(-pow(abs(radius-1.)*9.,1.35));color=rim;alpha=haze*.25;
 // Ring plane tilted in screen space, front and rear segments naturally occlude.
 float tilt=.31;vec2 ring=mat2(.94,.342,-.342,.94)*uv;
 float ringR=length(vec2(ring.x,ring.y/tilt));float bands=smoothstep(1.09,1.20,ringR)*(1.-smoothstep(1.62,1.71,ringR));
 float lines=.30+.33*sin(ringR*150.)+.22*sin(ringR*62.);
 float ringAlpha=bands*max(.12,lines)*.83;
 if(ringAlpha>alpha){color=mix(m,b,.62+lines*.22);alpha=ringAlpha;}
 if(radius<=1.){
 float z=sqrt(max(0.,1.-radius*radius));vec3 normal=vec3(uv,z),tex=spin(normal);
 float terrain=fbm(tex*5.5+vec3(1.4,3.2,9.));
 float fine=fbm(tex*12.+vec3(2.,4.,7.));
 float stripes=.5+.5*sin(tex.y*22.+terrain*11.+fine*3.);
 float cloud=smoothstep(.45,.66,fbm(tex*8.+vec3(8.,4.,2.)));
 float pattern=mix(terrain,stripes,.32);vec3 surface=mix(a,m,smoothstep(.25,.67,pattern));surface=mix(surface,b,cloud*.66);
 float key=max(0.,dot(normal,normalize(vec3(-.68,.55,1.0))));
 float light=.19+key*.91;float fres=pow(1.-z,3.);
 color=surface*light + rim*fres*(.23+key*.4);alpha=1.;
 if(ring.y<0.&&ringAlpha>.005){color=mix(color,mix(m,b,.65),ringAlpha*.93);}
 }
 gl_FragColor=vec4(color,clamp(alpha,0.,1.));
 }`;
 function compile(type,src){const s=gl.createShader(type);gl.shaderSource(s,src);gl.compileShader(s);if(!gl.getShaderParameter(s,gl.COMPILE_STATUS)){console.warn(gl.getShaderInfoLog(s));return null;}return s;}
 const vs=compile(gl.VERTEX_SHADER,vertex),fs=compile(gl.FRAGMENT_SHADER,fragment);
 if(vs&&fs){const p=gl.createProgram();gl.attachShader(p,vs);gl.attachShader(p,fs);gl.linkProgram(p);
 if(gl.getProgramParameter(p,gl.LINK_STATUS)){program=p;gl.useProgram(p);let b=gl.createBuffer();gl.bindBuffer(gl.ARRAY_BUFFER,b);gl.bufferData(gl.ARRAY_BUFFER,new Float32Array([-1,-1,1,-1,-1,1,1,1]),gl.STATIC_DRAW);let a=gl.getAttribLocation(p,"a");gl.enableVertexAttribArray(a);gl.vertexAttribPointer(a,2,gl.FLOAT,false,0,0);["res","yaw","pitch","theme","t"].forEach(k=>uniforms[k]=gl.getUniformLocation(p,k));}}
}
// A software-rendered sphere preserves real 3D rotation on browsers with no WebGL.
let cpu=null, sphere=null, sctx=null, pixels=null, normals=[], texture=null, n=0;
const mapW=448,mapH=224;
function initCPU(){
 const replacement=canvas.cloneNode(false);canvas.replaceWith(replacement);canvas=replacement;
 cpu=canvas.getContext("2d",{alpha:true});if(!cpu){stage.classList.add("world-fallback");canvas.hidden=true;return;}
 sphere=document.createElement("canvas");sctx=sphere.getContext("2d");
 texture=new Float32Array(mapW*mapH);
 for(let j=0;j<mapH;j++)for(let i=0;i<mapW;i++){
 const lon=i/mapW*Math.PI*2,lat=(j/mapH-.5)*Math.PI,x=Math.cos(lat)*Math.cos(lon),y=Math.sin(lat),z=Math.cos(lat)*Math.sin(lon);
 const distort=Math.sin(x*11.4+z*9.1+Math.sin(y*8.2))*1.6+Math.cos(z*8.4-y*10.1)*.7;
 const swirls=.5+.5*Math.sin(y*23+distort+Math.sin(z*15+x*5)*.5);
 const clouds=.5+.25*Math.sin(x*16+z*21+y*8+distort)+.14*Math.cos(y*25-z*19+x*22)+.075*Math.sin(x*49+z*47+y*34)+.035*Math.cos(x*85-z*62);
 texture[j*mapW+i]=Math.max(0,Math.min(1,swirls*.50+clouds*.50));
 }
}
const palettes=[[[8,27,52],[36,169,174],[213,255,246]],[[36,12,66],[151,72,216],[255,211,248]],[[53,17,15],[218,96,37],[255,233,168]]];
function cpuDraw(){
 const b=canvas.getBoundingClientRect(),w=Math.round(b.width),h=Math.round(b.height);if(!w||!h)return;
 const scale=Math.min(1,700/Math.max(w,h)),W=Math.max(1,Math.round(w*scale)),H=Math.max(1,Math.round(h*scale));
 if(canvas.width!==W||canvas.height!==H){canvas.width=W;canvas.height=H;}
 const cx=W/2,cy=H/2+2,R=Math.min(W,H)*.338,newN=Math.max(80,Math.min(330,Math.round(R*2)));
 if(n!==newN){n=newN;sphere.width=sphere.height=n;pixels=sctx.createImageData(n,n);normals=[];
 for(let j=0;j<n;j++)for(let i=0;i<n;i++){let x=(i+.5)/n*2-1,y=1-(j+.5)/n*2,z2=1-x*x-y*y;if(z2<0)continue;let z=Math.sqrt(z2),light=.19+.83*Math.max(0,(-.68*x+.55*y+z)/1.33),rim=Math.pow(1-z,3);normals.push([4*(j*n+i),x,y,z,light,rim]);}}
 const palette=palettes[theme],c=Math.cos(yaw),s=Math.sin(yaw),cp=Math.cos(pitch),sp=Math.sin(pitch),arr=pixels.data;
 for(const [at,x,y,z,light,rim] of normals){const tx=c*x+s*z,tz=-s*x+c*z,ty=cp*y-sp*tz,tzz=sp*y+cp*tz;
 let u=Math.floor((Math.atan2(tzz,tx)/(2*Math.PI)+1)%1*mapW),v=Math.min(mapH-1,Math.max(0,Math.floor((Math.asin(Math.max(-1,Math.min(1,ty)))/Math.PI+.5)*mapH)));let f=texture[v*mapW+u],mix=Math.max(0,Math.min(1,(f-.21)/.61)),a=mix<.62?palette[0]:palette[1],b=mix<.62?palette[1]:palette[2],q=mix<.62?mix/.62:(mix-.62)/.38;
 for(let k=0;k<3;k++)arr[at+k]=Math.min(255,(a[k]+(b[k]-a[k])*q)*light+palette[2][k]*rim*.26);arr[at+3]=255;}
 sctx.putImageData(pixels,0,0);cpu.clearRect(0,0,W,H);
 let glow=cpu.createRadialGradient(cx,cy,R*.87,cx,cy,R*1.39);glow.addColorStop(0,"transparent");glow.addColorStop(.22,"rgba("+palette[1].join(",")+",.22)");glow.addColorStop(1,"transparent");cpu.fillStyle=glow;cpu.fillRect(0,0,W,H);
 function rings(front){for(let i=0;i<16;i++){const r=R*(1.10+i*.033);cpu.beginPath();cpu.ellipse(cx,cy,r,r*.31,-.35,front?0:0,front?Math.PI:2*Math.PI);cpu.lineWidth=Math.max(.6,R*.010);cpu.strokeStyle="rgba("+palette[2].join(",")+","+(i%3===0?.58:.25)+")";cpu.stroke();}}
 rings(false);cpu.drawImage(sphere,cx-R,cy-R,R*2,R*2);rings(true);
}
if(!program)initCPU();
function render(){dirty=false;stage.style.setProperty("--planet-turn",yaw+"rad");stage.style.setProperty("--planet-tilt",pitch+"rad");stage.dataset.worldRender=program?"webgl":cpu?"software-3d":"css";stage.dataset.yaw=yaw.toFixed(3);
 if(!program){if(cpu)cpuDraw();return;}const b=canvas.getBoundingClientRect(),scale=Math.min(devicePixelRatio||1,1.2,700/Math.max(b.width,b.height));let w=Math.max(1,Math.round(b.width*scale)),h=Math.max(1,Math.round(b.height*scale));if(canvas.width!==w||canvas.height!==h){canvas.width=w;canvas.height=h;gl.viewport(0,0,w,h);}
 gl.uniform2f(uniforms.res,w,h);gl.uniform1f(uniforms.yaw,yaw);gl.uniform1f(uniforms.pitch,pitch);gl.uniform1f(uniforms.theme,theme);gl.drawArrays(gl.TRIANGLE_STRIP,0,4);
}
function frame(ts){raf=0;if(!visible)return;let dt=Math.min(50,ts-last||16);if(!paused&&!drag){yaw+=dt*.00019;dirty=true;}if(dirty&&(ts-last>(cpu?45:27)||paused||drag)){render();last=ts;}if(!paused||dirty||drag)raf=requestAnimationFrame(frame);}
function wake(){dirty=true;if(!raf&&visible)raf=requestAnimationFrame(frame);}
pause.onclick=()=>{paused=!paused;setPause();wake();};
rotate.onclick=()=>{yaw+=.6;wake();};
reset.onclick=()=>{yaw=.45;pitch=.14;wake();};
function mode(i){theme=i;stage.dataset.world=String(i);document.documentElement.dataset.colorMode=String(i);themeBtns.forEach((btn,j)=>btn.setAttribute("aria-pressed",String(i===j)));wake();}
themeBtns.forEach((btn,i)=>btn.onclick=()=>mode(i));
stage.addEventListener("pointerdown",e=>{if(e.target.closest("button,a"))return;drag={x:e.clientX,y:e.clientY,id:e.pointerId};stage.setPointerCapture(e.pointerId);stage.classList.add("dragging");e.preventDefault();});
stage.addEventListener("pointermove",e=>{if(!drag)return;yaw+=(e.clientX-drag.x)*.012;pitch=Math.max(-1.35,Math.min(1.35,pitch+(e.clientY-drag.y)*.009));drag.x=e.clientX;drag.y=e.clientY;wake();});
function release(){drag=null;stage.classList.remove("dragging");wake();}
stage.addEventListener("pointerup",release);stage.addEventListener("pointercancel",release);
stage.addEventListener("keydown",e=>{if(e.target.closest("button,a"))return;if(["ArrowLeft","ArrowRight","ArrowUp","ArrowDown"].includes(e.key)){e.preventDefault();if(e.key==="ArrowLeft")yaw-=.2;if(e.key==="ArrowRight")yaw+=.2;if(e.key==="ArrowUp")pitch-=.15;if(e.key==="ArrowDown")pitch+=.15;wake();}});
new ResizeObserver(wake).observe(stage);
new IntersectionObserver(([e])=>{visible=e.isIntersecting;if(visible)wake();else if(raf){cancelAnimationFrame(raf);raf=0;}},{threshold:.03}).observe(stage);mode(0);render();
const film=document.querySelector(".student-film");if(!film)return;const play=document.getElementById("film-play"),next=document.getElementById("film-next"),dots=[...film.querySelectorAll("[data-frame]")],scenes=[...film.querySelectorAll(".film-scene")];let current=0,playing=!matchMedia("(prefers-reduced-motion: reduce)").matches,timer=0,inView=false;
function filmState(){film.dataset.playing=String(playing);play.textContent=playing?"Ⅱ Pause":"▶ Play";play.setAttribute("aria-pressed",String(!playing));clearTimeout(timer);if(playing&&inView)timer=setTimeout(()=>show((current+1)%scenes.length),4500);}
function show(i){current=i;scenes.forEach((s,j)=>{s.classList.toggle("active",i===j);s.setAttribute("aria-hidden",String(i!==j));});dots.forEach((d,j)=>d.setAttribute("aria-pressed",String(i===j)));filmState();}
dots.forEach((d,i)=>d.onclick=()=>show(i));play.onclick=()=>{playing=!playing;filmState();};next.onclick=()=>show((current+1)%scenes.length);new IntersectionObserver(([e])=>{inView=e.isIntersecting;filmState();},{threshold:.12}).observe(film);show(0);
})();
