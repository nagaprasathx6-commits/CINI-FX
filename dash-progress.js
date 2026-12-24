/* Independent progression model. Local-only persistence, no account or purchases. */
((root,factory)=>{const model=factory();if(typeof module==="object"&&module.exports)module.exports=model;else root.CiniDashProgress=model;})(typeof globalThis==="object"?globalThis:this,()=>{
"use strict";
const skins=[
 {name:"Aero",tag:"Metro explorer",jacket:"#248ddd",pants:"#243e65",cap:"#efbc69",pack:"#344e87",accent:"#b8eaff",hair:"#30334a",skin:"#d99b73",look:"cap",board:"#79d6f3"},
 {name:"Solar",tag:"Sunset rider",jacket:"#ff8653",pants:"#483b5c",cap:"#ffcf65",pack:"#884b4c",accent:"#fff0a3",hair:"#603e37",skin:"#ca885b",look:"beanie",board:"#ffaf68"},
 {name:"Prism",tag:"Color architect",jacket:"#b282ea",pants:"#352b67",cap:"#c8f6fc",pack:"#5f479c",accent:"#a7f9ff",hair:"#594265",skin:"#c08165",look:"visor",board:"#d3a8ff"},
 {name:"Drift",tag:"Street racer",jacket:"#27aeb0",pants:"#1d4e68",cap:"#eeec9d",pack:"#287477",accent:"#c6f5dc",hair:"#32394c",skin:"#ae7159",look:"hood",board:"#74f0cd"},
 {name:"Nova",tag:"Future surfer",jacket:"#f2e6fa",pants:"#496081",cap:"#7fa7ff",pack:"#5572ac",accent:"#fff8b6",hair:"#302b4d",skin:"#e5b19a",look:"helmet",board:"#9bbcff"},
 {name:"Frost",tag:"Glacier runner",jacket:"#8bd7f1",pants:"#426592",cap:"#ccefff",pack:"#577bb1",accent:"#eafaff",hair:"#52627d",skin:"#dba88e",look:"beanie",board:"#e0fcff"},
 {name:"Pixel",tag:"Arcade icon",jacket:"#f0cf53",pants:"#3f476d",cap:"#ee73ad",pack:"#a94088",accent:"#90ffdc",hair:"#533954",skin:"#c18b66",look:"visor",board:"#fa85cb"},
 {name:"Comet",tag:"Legendary rider",jacket:"#ee566f",pants:"#2b314d",cap:"#ffde81",pack:"#512a68",accent:"#ffda90",hair:"#1c2940",skin:"#d29b74",look:"helmet",board:"#ffcb6e"}
];
function defaults(){return {version:1,best:0,coins:0,unlocked:[0],selected:0,gifts:[],earned:0,boards:0}}
function integer(v,max=1e9){return typeof v==="number"&&Number.isFinite(v)?Math.min(max,Math.max(0,Math.floor(v))):0}
function normalize(raw){let p=defaults();if(!raw||typeof raw!=="object")return p;
 p.best=integer(raw.best);p.coins=integer(raw.coins);p.boards=integer(raw.boards);
 p.unlocked=[...new Set([0,...(Array.isArray(raw.unlocked)?raw.unlocked:[]).filter(v=>Number.isInteger(v)&&v>0&&v<skins.length)])].sort((a,b)=>a-b);
 p.earned=integer(raw.earned,1000000);p.gifts=[...new Set((Array.isArray(raw.gifts)?raw.gifts:[]).filter(v=>Number.isInteger(v)&&v>0&&v<=p.earned))].sort((a,b)=>a-b);
 p.selected=p.unlocked.includes(raw.selected)?raw.selected:0;return p;
}
function observeScore(p,score){score=integer(score);let changed=false,newGifts=[];if(score>p.best){p.best=score;changed=true}let milestone=Math.floor(p.best/1000);while(p.earned<milestone){p.earned++;p.gifts.push(p.earned);newGifts.push(p.earned);changed=true}return {changed,newGifts}}
function claim(p){if(!p.gifts.length)return null;const rank=p.gifts.shift();if(rank<skins.length&&!p.unlocked.includes(rank)){p.unlocked.push(rank);p.unlocked.sort((a,b)=>a-b);return {type:"character",rank,name:skins[rank].name}}p.boards+=3;return {type:"boards",rank,name:"3 board charges"}}
function select(p,i){if(!p.unlocked.includes(i))return false;p.selected=i;return true}
return {skins,defaults,normalize,observeScore,claim,select};
});
