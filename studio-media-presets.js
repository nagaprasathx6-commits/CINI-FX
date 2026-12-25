/* CINI FX media parameter library. Original procedural preset recipes; no external assets. */
(function(root){
"use strict";
const round=n=>Math.round(n*1000)/1000,clamp=(n,a,b)=>Math.max(a,Math.min(b,n)),mix=(a,b,t)=>round(a+(b-a)*t);
const groups={color:{label:"Color looks",icon:"◐"},motion:{label:"Clip motion",icon:"↗"},text:{label:"Titles",icon:"Aa"},frame:{label:"Reframe",icon:"▣"},audio:{label:"Audio mix",icon:"≋"}};
const list=[];
function put(group,id,name,patch,details,family){list.push(Object.freeze({group,id,name,patch:Object.freeze(patch),details,family}))}
const lookFamilies=[
 ["Clean daylight",1.08,1.09,1.04,0,0,0,0,0],
 ["Soft portrait",1.06,.88,.94,0,.04,0,.25,.09],
 ["Cinematic teal",.93,1.16,.84,12,.03,0,0,.16],
 ["Golden afternoon",1.01,1.05,1.17,-6,.14,0,0,.10],
 ["Cool editorial",1.04,1.1,.8,16,0,0,0,.08],
 ["Muted documentary",1.01,.96,.68,-4,.04,0,0,.06],
 ["Vivid travel",1.02,1.2,1.44,2,0,0,0,.08],
 ["Autumn amber",1.00,1.11,1.15,-17,.21,0,0,.15],
 ["Blue hour",.84,1.18,.74,28,.02,0,0,.22],
 ["Low-key drama",.78,1.32,.88,-4,0,0,0,.36],
 ["High-key beauty",1.22,.85,.83,4,.02,0,.2,.03],
 ["Silver noir",.95,1.34,.5,0,0,1,0,.2],
 ["Classic newsprint",1.08,1.23,.72,0,.12,.88,0,.07],
 ["Sepia archive",1.02,1.13,.78,-8,.8,.3,.25,.18],
 ["Vintage postcard",1.1,.9,.85,8,.34,0,.6,.12],
 ["Retro neon",.91,1.28,1.45,37,0,0,0,.15],
 ["Rose film",1.06,.97,1.04,-28,.12,0,.2,.06],
 ["Olive cinema",.95,1.16,.71,-40,.18,0,0,.15],
 ["Product polish",1.15,1.2,1.1,0,0,0,0,.02],
 ["Soft matte",1.13,.77,.83,0,.05,0,.18,.06],
 ["Night street",.83,1.25,1.2,62,0,0,0,.3],
 ["Pastel editorial",1.19,.78,.7,10,.07,0,.3,.02],
 ["Indie desaturated",.98,1.17,.49,0,.11,0,0,.12],
 ["Cyber violet",.89,1.22,1.27,91,0,0,0,.23],
 ["Glacier blue",1.04,1.07,.77,49,0,0,.15,.09],
 ["Hazy dream",1.16,.86,.9,-8,.07,0,2.4,.13],
 ["Warm skin",1.05,1.05,.97,-3,.22,0,0,.04],
 ["Graphic duotone-like",.99,1.47,1.32,110,0,.08,0,.12]
];
const strengths=[["Light",.4],["Soft",.65],["Standard",.9],["Strong",1.15],["Maximum",1.4]];
const lights=[["−2",-.24],["−1",-.15],["Shade",-.07],["Neutral",0],["Lift",.1],["Bright",.2]];
for(let f=0;f<lookFamilies.length;f++){
 const [label,exp,ct,sat,hue,se,gray,blur,vig]=lookFamilies[f];
 for(let a=0;a<strengths.length;a++)for(let b=0;b<lights.length;b++){
  const [strength,k]=strengths[a],[light,ev]=lights[b];
  const p={look:"natural",exposure:round(clamp(mix(1,exp,k)+ev,.4,2)),contrast:round(clamp(mix(1,ct,k),.5,2)),saturation:round(clamp(mix(1,sat,k),0,2)),hue:round(clamp(hue*k,-180,180)),sepia:round(clamp(se*k,0,1)),grayscale:round(clamp(gray*k,0,1)),blur:round(blur*k),vignette:round(clamp(vig*k,0,.8))};
  put("color",`c-${f}-${a}-${b}`,`${label} · ${strength} / ${light}`,p,`Exposure ${p.exposure}× · Contrast ${p.contrast}× · Sat ${p.saturation}×`,label)
 }
}
const motions=[["Fade both","fade"],["Slow push","push"],["Slow pull","pull"],["Reveal left","slide"],["Reveal right","slide-right"],["Reveal up","slide-up"],["Reveal down","slide-down"],["White flash","flash"],["Dark flash","flash-dark"],["Drift left","drift-left"],["Drift right","drift-right"],["Tilt reveal","tilt"]];
const motionStrength=[["Micro",.18],["Gentle",.35],["Balanced",.55],["Bold",.78],["Maximum",1]];
const motionTiming=[.18,.32,.55,.85,1.25,1.8];
for(let i=0;i<motions.length;i++)for(let a=0;a<motionStrength.length;a++)for(let b=0;b<motionTiming.length;b++){
 const [label,motion]=motions[i],[s,k]=motionStrength[a],d=motionTiming[b];
 put("motion",`m-${i}-${a}-${b}`,`${label} · ${s} / ${d}s`,{motion,motionAmount:k,motionDuration:d},`Intensity ${Math.round(k*100)}% · ${d}s motion`,label)
}
const titleStyles=[["Dark box","box"],["Outlined headline","bold"],["Highlight band","accent"],["Lower third","lower"],["Clean shadow","clean"]];
const titleAnims=[["Fade","fade"],["Rise","rise"],["Pop","pop"],["Typewriter","type"]];
const titleSizes=[["Small",.82],["Standard",1],["Large",1.25]];
const titlePlaces=[["Upper",.25],["Middle",.55],["Lower",.85]];
const titleColors=[["Neutral","#ffffff"],["Gold","#ffd47d"]];
for(let i=0;i<titleStyles.length;i++)for(let j=0;j<titleAnims.length;j++)for(let a=0;a<titleSizes.length;a++)for(let b=0;b<titlePlaces.length;b++)for(let c=0;c<titleColors.length;c++){
 const [family,captionStyle]=titleStyles[i],[anim,captionAnim]=titleAnims[j],[size,captionSize]=titleSizes[a],[place,captionY]=titlePlaces[b],[pal,captionColor]=titleColors[c];
 put("text",`t-${i}-${j}-${a}-${b}-${c}`,`${family} · ${anim} / ${size} / ${place} / ${pal}`,{captionStyle,captionAnim,captionSize,captionY,captionColor},`${place} · ${size} · ${anim}`,family)
}
const positions=[["Center",0,0],["Left",-.12,0],["Right",.12,0],["Upper",0,-.12],["Lower",0,.12],["Upper left",-.12,-.12],["Upper right",.12,-.12],["Lower left",-.12,.12],["Lower right",.12,.12]];
const zooms=[1.05,1.12,1.2,1.28,1.36,1.45,1.6,1.8];
const tilts=[["Level",0],["Dutch left",-3],["Dutch right",3]];
for(let i=0;i<2;i++)for(let a=0;a<positions.length;a++)for(let b=0;b<zooms.length;b++)for(let c=0;c<tilts.length;c++){
 const [place,offsetX,offsetY]=positions[a],zoom=zooms[b],[tilt,rotation]=tilts[c],fit=i?"cover":"contain",family=i?"Fill canvas":"Preserve frame";
 put("frame",`f-${i}-${a}-${b}-${c}`,`${family} · ${place} / ${zoom}× / ${tilt}`,{fit,zoom,offsetX,offsetY,rotation},`${place} · ${zoom}× · ${rotation}°`,family)
}
const eqs=[["Flat mix","flat"],["Dialogue high-pass","voice"],["Glossy highs","bright"],["Full low end","bass"],["Speech presence","presence"],["Soft treble","soft"]];
const levels=[.5,.7,.85,1,1.12,1.25];
const fades=[["Hard cut",0,0],["Micro fades",.12,.12],["Soft entry",.45,.3],["Smooth both",.8,.8],["Long tail",0,1.2]];
for(let i=0;i<eqs.length;i++)for(let a=0;a<levels.length;a++)for(let b=0;b<fades.length;b++){
 const [family,eq]=eqs[i],[fade,fadeIn,fadeOut]=fades[b],volume=levels[a];
 put("audio",`a-${i}-${a}-${b}`,`${family} · ${Math.round(volume*100)}% / ${fade}`,{eq,volume,fadeIn,fadeOut},`Gain ${Math.round(volume*100)}% · In ${fadeIn}s / Out ${fadeOut}s`,family)
}
const byId=new Map(list.map(p=>[p.id,p]));
root.CiniMediaPresets=Object.freeze({list:Object.freeze(list),groups:Object.freeze(groups),byId});
})(typeof window==="undefined"?globalThis:window);
