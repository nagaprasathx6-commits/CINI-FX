(()=>{'use strict';
const $=s=>document.querySelector(s),$$=s=>[...document.querySelectorAll(s)],NS='http://www.w3.org/2000/svg',svg=$('#artboard'),scene=$('#scene'),selection=$('#selection'),holder=$('#canvas-holder'),viewport=$('#canvas-scroll');
const clamp=(n,a,b)=>Math.max(a,Math.min(b,n)),copy=x=>JSON.parse(JSON.stringify(x)),num=(v,f=0)=>Number.isFinite(Number(v))?Number(v):f;
const colors=['#0084fa','#d5eafa','#f4f6fb','#172a3c','#f9bf6a'];let serial=0,selected=null,zoom=null,drag=null,noticeTimer=0,playhead=0,motionPreview=false,motionRunning=false,motionRAF=0,motionStart=0,exporting=false;
const makeId=()=>Date.now().toString(36)+'-'+(++serial).toString(36);
const base=(type,x,y,w,h)=>({id:makeId(),type,name:type[0].toUpperCase()+type.slice(1),x,y,w,h,rotation:0,skew:0,opacity:100,fill:'#0084fa',stroke:'#ffffff',strokeWidth:0,radius:20,shadow:false,hidden:false,text:'Your idea',font:'Arial',fontSize:64,weight:'700',src:'',anim:'none',animDelay:0,animDuration:.8,ease:'out',brightness:100,contrast:100,saturation:100,grayscale:0,blur:0});
// Original editable composition catalog: 10 categories, 8 purpose-built designs each.
// These are contemporary style studies, not claims of external popularity rankings.
const catalogGroups=[
 {category:'Reels & Shorts',size:[1080,1920],items:[
 ['Hook / watch this','hook','WAIT FOR\nIT.','THE MOMENT IS NOW','#14161f','#f5d553','#f8f8f4'],
 ['Creator tips','stack','3 QUICK\nTIPS','01 / SHOOT · 02 / EDIT · 03 / SHARE','#132137','#75b8ff','#fdf8ed'],
 ['Before & after','split','BEFORE /\nAFTER','A CREATIVE TRANSFORMATION','#1d1c25','#f69f98','#fff6ed'],
 ['Concept reveal','spot','YOUR NEXT\nBIG IDEA','A NEW WAY TO CREATE','#121f28','#79e6c6','#f7f9f4'],
 ['Daily vlog','diary','A DAY\nWITH ME','STORIES FROM THE EVERYDAY','#ede4d6','#ad4c3c','#342c26'],
 ['Vertical countdown','numbers','03','READY. SET. CREATE.','#10131b','#ff795e','#f7f8fc'],
 ['Reel episode cover','film','EPISODE 01','THIS IS THE BEGINNING','#192133','#6a9cfe','#f5f8ff'],
 ['Kinetic tutorial','steps','HOW TO\nMAKE IT','PLAN / BUILD / REFINE','#252032','#d5b6ff','#fff8f2']]},
 {category:'YouTube & Thumbnails',size:[1280,720],items:[
 ['The ultimate guide','split','THE ULTIMATE\nGUIDE','EVERYTHING YOU NEED TO KNOW','#141b25','#ffb546','#f8f8ec'],
 ['Big reveal thumbnail','hook','I TRIED\nTHIS!','THE RESULTS SURPRISED ME','#171b25','#f8e35b','#ffffff'],
 ['Tech review','product','IS IT\nWORTH IT?','THE CREATOR REVIEW','#101e2b','#62c4e6','#ebfafb'],
 ['Comparison thumbnail','versus','OLD','NEW','#121827','#e7755f','#f6f9ff'],
 ['Tutorial preview','film','EDIT LIKE\nA PRO','5 CREATIVE TECHNIQUES','#202b39','#71a2f6','#fff7ed'],
 ['Challenge thumbnail','numbers','24H','ONE CREATOR. ONE CHALLENGE.','#221b2a','#e887d7','#fff7fa'],
 ['Channel series','stack','CREATOR\nLAB','THE FIRST EXPERIMENT','#242336','#b1a2fa','#fcf8ff'],
 ['Top tools','steps','5 TOOLS','MAKE MORE IN LESS TIME','#132e35','#5ed2ad','#eaf8f2']]},
 {category:'Social & Carousels',size:[1080,1080],items:[
 ['Creator announcement','spot','BIG\nNEWS','A NEW CHAPTER STARTS HERE','#151f2d','#8bd3ff','#f9f8f3'],
 ['Carousel cover','stack','SAVE THIS','A FIELD GUIDE FOR CREATORS','#242334','#c5a4f6','#fefaf3'],
 ['Daily inspiration','quote','Good things\ntake practice.','A SMALL REMINDER','#efe8db','#b65b48','#282525'],
 ['Social milestone','numbers','10K','THANK YOU FOR BEING HERE','#132b2a','#79d5b5','#f0fbf2'],
 ['Creator quote','editorial','MAKE THE\nNEXT THING.','CINI FX / NOTES','#f1eee5','#2658bd','#172130'],
 ['Weekly agenda','steps','THIS WEEK','MON · PLAN / WED · MAKE / FRI · SHARE','#182b3a','#72b6f4','#f4fbff'],
 ['Launch countdown','count','02','DAYS TO GO','#221d2a','#f5aa8d','#fff5f0'],
 ['Community question','dialog','WHAT ARE\nYOU MAKING?','DROP YOUR IDEA BELOW','#1c2338','#b0b7ff','#f9f7ff']]},
 {category:'Posters & Editorial',size:[1080,1350],items:[
 ['Modern gallery poster','editorial','FORM /\nFUNCTION','DESIGN EXHIBITION · 01','#e9e2d3','#a33e33','#282723'],
 ['Bold typography','hook','MAKE\nA MARK.','MODERN CREATIVE THINKING','#232538','#ffc55c','#f6f4ec'],
 ['Cinematic event poster','film','AFTER\nTHE LIGHT','A FILM EXPERIENCE','#1a1721','#b49cde','#f7f4ef'],
 ['Minimal art print','spot','STILL.','STUDIES IN SPACE AND SHAPE','#f0e6db','#b95c4c','#312824'],
 ['Workshop flyer','steps','MAKE IT\nMOVE','LEARN · PRACTICE · CREATE','#132936','#70c6e6','#f5f8ff'],
 ['Magazine front','diary','THE\nCREATIVE\nISSUE','VOLUME 04 / COVER STORY','#e8e8df','#22528a','#182431'],
 ['Exhibition program','stack','DESIGN\nWEEK','A COLLECTION OF NEW IDEAS','#1b1c26','#eaa66a','#f8f4ed'],
 ['Abstract design study','abstract','IN\nBALANCE','AN EXPLORATION OF FORM','#122b2d','#88d9c6','#f1fbf5']]},
 {category:'Titles & Lower Thirds',size:[1920,1080],items:[
 ['Minimal name lower third','lower','YOUR NAME','FILMMAKER / CREATOR','#101c2b','#52a9ff','#f4f8ff'],
 ['Interview lower third','lowerAlt','GUEST NAME','IN CONVERSATION','#1e1b24','#e8af9c','#fff7f1'],
 ['Chapter title','title','CHAPTER 01','THE BEGINNING','#11151b','#84c8ff','#f8f8f4'],
 ['Documentary headline','editorial','A STORY\nWORTH TELLING','A CINI FX PRODUCTION','#e4ddd0','#a54f3e','#252626'],
 ['Tech intro title','film','NEXT FRAME','CREATIVE TECHNOLOGY','#122233','#639bfa','#f1f6ff'],
 ['Elegant opening title','spot','IN FOCUS','A VISUAL STUDY','#1c1b22','#dbbd98','#f6f0e8'],
 ['Live stream caption','dialog','NOW LIVE','WELCOME TO THE STUDIO','#152634','#66d2c0','#f3fbfa'],
 ['Episode bumper','numbers','05','THE CREATOR SERIES','#201d2e','#c0a2f8','#fdfaff']]},
 {category:'Product & Commerce',size:[1080,1080],items:[
 ['Product launch','product','MEET THE\nNEW THING','DESIGNED FOR YOUR NEXT IDEA','#102d2b','#5ad8b8','#f3fbf7'],
 ['Limited offer','numbers','30%','LIMITED-TIME OFFER','#20232d','#f4bc5e','#fff9ef'],
 ['Feature highlight','split','THOUGHTFULLY\nMADE','FEATURES THAT MATTER','#162435','#83b9fc','#f5faff'],
 ['Product comparison','versus','CLASSIC','PRO','#162331','#f5a98d','#f9f7f1'],
 ['Price card','ticket','₹999','YOUR PERFECT START','#1e2133','#9fc6ff','#f5f8ff'],
 ['New collection','film','THE NEW\nCOLLECTION','DISCOVER SOMETHING BETTER','#27212c','#e1b7c6','#fcf3ef'],
 ['Unboxing teaser','stack','WHAT’S\nINSIDE?','A FIRST LOOK','#141f2b','#7da7f5','#f6faff'],
 ['Service benefits','steps','BUILT\nFOR YOU','FASTER / SIMPLER / SMARTER','#142d28','#6ad4a9','#f4fbf7']]},
 {category:'Creator Promos & Channel',size:[1920,1080],items:[
 ['Animated channel opener','title','CINI FX','CREATE · INSPIRE · NURTURE · INNOVATE','#101b2d','#0084fa','#ffffff'],
 ['Follow creator','dialog','FOLLOW FOR\nMORE','NEW IDEAS EVERY WEEK','#212033','#d1b0f3','#fcf7ff'],
 ['Subscribe end card','lowerAlt','SUBSCRIBE','MORE CREATIVE VIDEOS','#171c26','#ef746c','#f9f9f6'],
 ['Creator workshop','steps','MAKE YOUR\nFIRST FILM','LEARN / SHOOT / EDIT','#1d2835','#83c6fa','#f6faff'],
 ['Stream starting soon','count','05','LIVE STREAM STARTING SOON','#10292e','#72d6b5','#effbf6'],
 ['Portfolio showcase','film','SELECTED\nWORK','VISUALS · MOTION · STORIES','#111923','#8fbaff','#faf8ef'],
 ['Channel trailer','abstract','IDEAS IN\nMOTION','A CREATIVE TECHNOLOGY CHANNEL','#1c2134','#88a5fa','#f6faff'],
 ['Creator collaboration','versus','YOU','CINI FX','#1b2030','#e4ae9d','#fff9f3']]},
 {category:'Infographics & Data',size:[1080,1350],items:[
 ['Three key statistics','bars','THE NUMBERS','01 / 02 / 03','#f2eee5','#2b73c8','#1b2731'],
 ['Progress dashboard','progress','YOUR\nPROGRESS','TRACK WHAT MATTERS','#132738','#58bdff','#f4faff'],
 ['Number highlight','numbers','72%','PROGRESS THIS MONTH','#132d2d','#79e1ba','#f2faf5'],
 ['Comparison chart','versus','OPTION A','OPTION B','#f0e5db','#b34b39','#292929'],
 ['Process breakdown','steps','THE PROCESS','RESEARCH / BUILD / REFINE','#1c2337','#bcb8fa','#f9f8ff'],
 ['Timeline infographic','timeline','THE JOURNEY','FROM IDEA TO IMPACT','#1e2738','#82c1f4','#f3f8ff'],
 ['Benefits checklist','stack','THE\nBENEFITS','THREE THINGS TO KNOW','#e7e6db','#356ec7','#25323d'],
 ['Cost overview','ticket','₹0','FREE CREATIVE TOOLS','#142a31','#85d6e2','#eefbfa']]},
 {category:'Film & Credits',size:[1920,1080],items:[
 ['Opening slate','film','SCENE 01','TAKE 01 / CINI FX','#13171e','#c9ad86','#f4f0e7'],
 ['Director credit','title','DIRECTED BY','YOUR NAME','#151618','#d5c19c','#f6f0e8'],
 ['Film closing credits','credits','A FILM BY','YOUR CREATIVE TEAM','#0c1017','#9db8d2','#f8f7ef'],
 ['Documentary location','lower','LOCATION','A PLACE WORTH DISCOVERING','#18252a','#a3d6c0','#f7f8ef'],
 ['Festival title','spot','OFFICIAL\nSCREENING','A CINEMATIC EXPERIENCE','#211d2a','#d5b28f','#f8f1e9'],
 ['Behind the scenes','split','BEHIND\nTHE SCENES','THE MAKING OF AN IDEA','#1d2633','#7f9bd9','#f9f9f3'],
 ['Cast introduction','diary','MEET THE\nCAST','A STORY TOLD TOGETHER','#e7ddcd','#895b50','#2c2a28'],
 ['Production timeline','timeline','THE MAKING','PRE-PRODUCTION / PRODUCTION / POST','#161f2c','#78babc','#f8f6f0']]},
 {category:'Education & Events',size:[1080,1350],items:[
 ['Student resource offer','ticket','FREE','STUDENT CREATIVE RESOURCES','#14283a','#68c7f0','#f0faff'],
 ['Workshop registration','spot','LEARN\nTO CREATE','A PRACTICAL CREATOR WORKSHOP','#202236','#cfb1ff','#fdfaff'],
 ['Course roadmap','steps','THE\nROADMAP','LEARN / BUILD / SHOWCASE','#172b35','#7bd8ca','#f1faf6'],
 ['Event countdown','count','03','DAYS UNTIL THE EVENT','#24202e','#f6ad83','#fff7f1'],
 ['Certificate announcement','editorial','YOU DID IT.','A MILESTONE WORTH CELEBRATING','#efe6d9','#c16346','#312828'],
 ['Schedule board','timeline','TODAY’S\nAGENDA','10 AM / 12 PM / 2 PM','#1a2434','#87bffe','#f7faff'],
 ['Learning infographic','bars','BUILD\nYOUR SKILLS','READ / PRACTICE / SHARE','#e9e8df','#3272cb','#202e3a'],
 ['Event invitation','diary','YOU’RE\nINVITED','JOIN THE CREATIVE COMMUNITY','#f1e4d8','#ab554f','#382a2a']]}
];
const expandedCatalog=new Map();
catalogGroups.forEach((g,gi)=>g.items.forEach((v,i)=>{const [name,layout,title,sub,bg,accent,ink]=v;expandedCatalog.set('library-'+gi+'-'+i,{name,layout,title,sub,bg,accent,ink,category:g.category,w:g.size[0],h:g.size[1],variant:i%2,ordinal:i+1});}));
function catalogStarter(spec){
 const {name,layout,title,sub,bg,accent,ink,w,h,variant,ordinal}=spec,layers=[],wide=w>h,vertical=h>w,light=bg[1]>='d',dim=light?'#7b7066':'#95afc4',panel=light?'#d7c9b9':'#26394c',dark=light?'#322c28':'#10141b',font=layout==='editorial'||layout==='diary'||layout==='quote'?'Georgia':'Arial';
 function sh(type,x,y,ww,hh,p={}){const o=Object.assign(base(type,x*w,y*h,Math.max(8,ww*w),Math.max(8,hh*h)),p);layers.push(o);return o;}
 function tx(x,y,ww,hh,words,size,p={}){return sh('text',x,y,ww,hh,{name:words.replace(/\n/g,' ').slice(0,70),text:words,fontSize:Math.round(w*size),fill:ink,font,...p});}
 function line(x,y,ww,hh=.004,fill=accent){return sh('rect',x,y,ww,hh,{name:'Editorial rule',fill,radius:0,anim:'wipe',animDuration:.6});}
 function box(x,y,ww,hh,fill=panel,p={}){return sh('rect',x,y,ww,hh,{name:'Graphic panel',fill,radius:Math.round(w*.012),...p});}
 function circle(x,y,ww,hh,fill=accent,p={}){return sh('ellipse',x,y,ww,hh,{name:'Graphic disc',fill,...p});}
 function label(x,y,words,fill=dim){tx(x,y,.88,.04,words,wide?.015:.026,{font:'Courier New',weight:'400',fill,anim:'fade'});}
 function heading(x,y,ww,hh,size=.087,p={}){tx(x,y,ww,hh,title,size,{anim:'slideU',animDelay:.15,animDuration:.9,...p});}
 function foot(x=.08,y=.89){tx(x,y,.86,.06,sub,wide?.017:.028,{fill:dim,font:'Arial',weight:'400',anim:'fade',animDelay:.8});}
 function frame(x,y,ww,hh,rot=0){box(x,y,ww,hh,dark,{name:'Frame border',stroke:accent,strokeWidth:3,rotation:rot,shadow:true,anim:'slideL'});box(x+.025,y+.025,ww-.05,hh-.05,accent,{name:'Image placeholder',opacity:65,rotation:rot,anim:'pop'});}
 // Each layout is a different editable visual grammar, not a baked image.
 switch(layout){
 case'hook':{
  line(.07,.06,.86);label(.07,.09,'CINI FX  /  '+String(ordinal).padStart(2,'0'));box(.62,.21,.28,.42,accent,{rotation:variant?9:-8,name:'Impact block',anim:'pop'});sh('triangle',.68,.31,.17,.17,{name:'Directional mark',rotation:90,fill:dark,anim:'zoom'});heading(.06,wide?.23:.40,.89,.42,wide?.095:vertical?.115:.115,{anim:'pop'});foot(.07,.88);break;}
 case'stack':{
  label(.07,.06,'CREATOR SERIES / '+ordinal);for(let i=0;i<3;i++)box(.33+i*.09,.16+i*.045,.46,.36,i===2?accent:panel,{stroke:accent,strokeWidth:2,rotation:(i-1)*8,name:'Editorial sheet '+(i+1),anim:'slideL',animDelay:i*.17});heading(.07,.55,.86,.27,wide?.082:.097);foot();break;}
 case'split':{
  box(.05,.07,.9,.86,panel,{radius:12});box(.51,.07,.44,.86,accent,{name:'Image area',radius:12,anim:'slideL'});box(.56,.16,.34,.39,dark,{name:'Replace with your image',stroke:ink,strokeWidth:3,rotation:variant?4:-4,anim:'pop'});label(.08,.11,'01 / FEATURE');heading(.08,.42,.82,.36,wide?.074:.086);foot(.08,.86);break;}
 case'spot':{
  circle(.30,.12,.55,wide?.73:.43,accent,{opacity:.83*100,anim:'pulse',animDuration:2.5});circle(.39,.19,.36,wide?.55:.30,bg,{name:'Cutout disc',anim:'zoom'});sh('triangle',.43,.26,.24,wide?.35:.20,{name:'Direction motif',rotation:variant?90:180,fill:accent,anim:'spin'});label(.07,.07,'FEATURED / '+ordinal);heading(.07,.53,.86,.27,wide?.08:.105);foot();break;}
 case'diary':{
  line(.07,.06,.86,.003,ink);label(.07,.09,'THE EDIT / VOL. '+String(ordinal).padStart(2,'0'));frame(.60,.19,.30,.33,variant?6:-5);heading(.07,.30,.85,.42,wide?.072:.086,{font:'Georgia',weight:'700'});line(.07,.82,.86,.003,ink);foot(.07,.88);break;}
 case'numbers':{
  label(.07,.07,'MILESTONE / '+ordinal);circle(.58,.16,.31,.35,accent,{opacity:46,anim:'pulse',animDuration:2});heading(.06,.34,.90,.34,wide?.19:vertical?.25:.24,{anim:'zoom',font:'Arial',fill:ink});line(.08,.76,.84,.014,accent);foot(.08,.87);break;}
 case'film':{
  box(.06,.12,.88,.68,dark,{stroke:accent,strokeWidth:3,name:'Screening matte',radius:5});for(let i=0;i<8;i++){box(.09+i*.105,.15,.065,.035,accent,{name:'Upper perforation '+(i+1),radius:3});box(.09+i*.105,.72,.065,.035,accent,{name:'Lower perforation '+(i+1),radius:3});}box(.12,.21,.76,.45,panel,{name:'Replace with still',stroke:accent,strokeWidth:2,anim:'wipe'});heading(.15,.35,.72,.27,wide?.062:.078,{anim:'slideU'});foot(.08,.88);break;}
 case'steps':{
  label(.07,.06,'FIELD GUIDE / '+ordinal);heading(.07,.14,.86,.24,wide?.065:.086);for(let i=0;i<3;i++){const y=.43+i*.13;box(.07,y,.86,.10,panel,{name:'Step row '+(i+1),stroke:accent,strokeWidth:1,anim:'slideR',animDelay:.35+i*.17});tx(.10,y+.01,.13,.07,'0'+(i+1),wide?.033:.051,{fill:accent,anim:'fade',animDelay:.5+i*.15});tx(.29,y+.018,.62,.065,(sub.split(' / ')[i]||['PLAN','CREATE','SHARE'][i]).slice(0,32),wide?.021:.034,{anim:'stagger',animDelay:.55+i*.15});}break;}
 case'product':{
  circle(.53,.16,.40,.47,accent,{opacity:60,anim:'float',animDuration:2.4});box(.61,.19,.24,.37,ink,{name:'Product placeholder',radius:Math.round(w*.035),rotation:variant?11:-12,shadow:true,anim:'pop'});box(.66,.23,.14,.23,panel,{name:'Product surface',radius:Math.round(w*.019),rotation:variant?11:-12});label(.07,.07,'NEW RELEASE');heading(.07,.52,.86,.28,wide?.075:.087);foot();break;}
 case'versus':{
  box(.06,.15,.42,.63,panel,{name:'Left comparison',anim:'slideR'});box(.52,.15,.42,.63,accent,{name:'Right comparison',anim:'slideL'});circle(.39,.42,.22,.17,bg,{name:'VS badge',shadow:true,anim:'pop'});tx(.447,.45,.18,.09,'VS',wide?.045:.06,{fill:ink,anim:'zoom'});heading(.09,.35,.38,.24,wide?.055:.064);tx(.57,.35,.36,.24,sub,wide?.055:.061,{fill:dark,anim:'slideL'});label(.07,.86,'COMPARE THE DIFFERENCE');break;}
 case'quote':{
  line(.08,.12,.28,.006);tx(.08,.18,.20,.19,'“',wide?.15:.19,{fill:accent,font:'Georgia',anim:'zoom'});heading(.08,.35,.86,.36,wide?.068:.093,{font:'Georgia',anim:'stagger',animDuration:1.4});foot(.08,.87);break;}
 case'editorial':{
  line(.07,.065,.86,.003,ink);label(.07,.095,'CINI FX / EDITION '+String(ordinal).padStart(2,'0'));circle(.70,.18,.21,.19,accent,{anim:'float',animDuration:2.6});heading(.07,.29,.86,.46,wide?.077:.089,{font:'Georgia'});line(.07,.82,.86,.003,ink);foot(.07,.87);break;}
 case'count':{
  circle(.19,.18,.62,wide?.63:.42,panel,{name:'Countdown inner',stroke:accent,strokeWidth:6,anim:'pulse',animDuration:2.5});circle(.25,.24,.50,wide?.47:.31,bg,{name:'Countdown mask'});heading(.33,wide?.32:.28,.64,.31,wide?.15:.25,{anim:'pop'});label(.08,.07,'COMING UP');foot(.08,.87);break;}
 case'dialog':{
  box(.07,.22,.86,.47,panel,{name:'Message body',stroke:accent,strokeWidth:3,radius:Math.round(w*.035),anim:'pop',shadow:true});sh('triangle',variant?.16:.73,.64,.13,.14,{name:'Speech tail',rotation:180,fill:panel,anim:'slideD'});heading(.12,.30,.77,.30,wide?.068:.084,{anim:'typewriter',animDuration:1.4});label(.08,.09,'SAY HELLO');foot(.08,.86);break;}
 case'abstract':{
  box(.60,.14,.26,.40,accent,{name:'Angular form',rotation:35,anim:'spin'});circle(.42,.23,.32,.27,panel,{name:'Orb',anim:'float'});sh('triangle',.55,.18,.33,.21,{name:'Intersecting triangle',rotation:variant?-30:45,fill:ink,opacity:84,anim:'pop'});heading(.07,.53,.86,.27,wide?.073:.096);foot();break;}
 case'lower':case'lowerAlt':{
  const y=layout==='lower'?.69:.17;box(.055,y,.66,.21,panel,{name:'Lower third plate',anim:'slideR',shadow:true});box(.055,y,.012,.21,accent,{name:'Identity strip',anim:'wipe'});heading(.088,y+.025,.60,.11,wide?.049:.072,{anim:'slideR'});tx(.09,y+.135,.60,.06,sub,wide?.02:.034,{fill:accent,anim:'fade',animDelay:.6});break;}
 case'title':{
  line(.27,.27,.46,.005);heading(.16,.37,.78,.27,wide?.082:.101,{anim:'stagger',animDuration:1.2});line(.27,.68,.46,.005);foot(.16,.78);break;}
 case'ticket':{
  box(.09,.14,.82,.68,panel,{name:'Ticket',radius:Math.round(w*.045),stroke:accent,strokeWidth:4,anim:'pop',shadow:true});circle(.065,.45,.07,.07,bg,{name:'Left ticket punch'});circle(.867,.45,.07,.07,bg,{name:'Right ticket punch'});label(.14,.18,'EXCLUSIVE / '+ordinal);heading(.14,.37,.74,.28,wide?.114:.18,{anim:'zoom'});line(.14,.70,.72,.003,accent);foot(.14,.84);break;}
 case'bars':{
  label(.07,.055,'INSIGHTS / '+ordinal);heading(.07,.12,.86,.20,wide?.064:.085);for(let i=0;i<3;i++){let val=[38,66,84][i],y=.40+i*.14;tx(.08,y-.025,.24,.09,val+'%',wide?.041:.064,{fill:ink,anim:'fade',animDelay:.3+i*.15});box(.34,y,.57,.05,panel,{name:'Chart track '+(i+1)});box(.34,y,.57*val/100,.05,accent,{name:'Chart value '+(i+1),anim:'wipe',animDelay:.5+i*.17});}foot(.08,.89);break;}
 case'progress':{
  heading(.07,.13,.86,.23,wide?.064:.086);[.65,.82,.47].forEach((val,i)=>{const y=.43+i*.12;box(.08,y,.84,.075,panel,{name:'Progress item '+(i+1)});box(.08,y,.84*val,.075,accent,{name:'Progress fill '+(i+1),anim:'wipe',animDelay:.4+i*.2});tx(.1,y+.005,.8,.06,['PROJECTS','SKILLS','PRACTICE'][i],wide?.024:.033,{fill:dark,anim:'fade',animDelay:.5+i*.2});});foot();break;}
 case'timeline':{
  heading(.07,.09,.86,.27,wide?.064:.083);line(.15,.41,.005,.42,accent);for(let i=0;i<3;i++){const y=.40+i*.16;circle(.125,y,.06,.063,accent,{name:'Timeline node '+(i+1),anim:'pop',animDelay:i*.25});box(.24,y-.01,.69,.11,panel,{name:'Timeline milestone '+(i+1),anim:'slideL',animDelay:.15+i*.25});tx(.28,y+.015,.59,.08,(sub.split(' / ')[i]||['START','MAKE','FINISH'][i]).slice(0,33),wide?.024:.035,{anim:'fade',animDelay:.3+i*.25});}break;}
 case'credits':{
  line(.17,.13,.66,.003);label(.17,.19,'CREDITS  /  CINI FX');heading(.17,.36,.73,.22,wide?.064:.083,{anim:'fade'});tx(.17,.59,.72,.10,sub,wide?.036:.06,{font:'Georgia',anim:'stagger',animDelay:.3});line(.17,.83,.66,.003);break;}
 default:heading(.07,.35,.86,.35,.09);foot();
 }
 return {name,w,h,bg,duration:5,layers};
}

function starter(kind='social'){
 if(expandedCatalog.has(kind))return catalogStarter(expandedCatalog.get(kind));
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
const animationNames=['none','fade','slideL','slideR','slideU','slideD','zoom','pop','spin','float','pulse','swing','wipe','typewriter','stagger','flash','orbit','tilt','bounce','shrink','flipX','flipY','stretch','marquee','shake','elastic','drift','sweep'];
const easingNames=['out','inout','linear','back'];
function motionPose(o,t){
 const duration=Math.max(.1,o.animDuration||.8),raw=clamp((t-(o.animDelay||0))/duration,0,1),p=o.ease==='linear'?raw:o.ease==='inout'?(raw<.5?2*raw*raw:1-Math.pow(-2*raw+2,2)/2):o.ease==='back'?1+2.70158*Math.pow(raw-1,3)+1.70158*Math.pow(raw-1,2):1-Math.pow(1-raw,3);
 const v={dx:0,dy:0,scale:1,sx:1,sy:1,rotation:0,alpha:1,reveal:1};const phase=Math.max(0,t-(o.animDelay||0))/duration*Math.PI*2,k=1-p;
 switch(o.anim){case'fade':v.alpha=raw;break;case'slideL':v.dx=o.w*.5*k;v.alpha=raw;break;case'slideR':v.dx=-o.w*.5*k;v.alpha=raw;break;case'slideU':v.dy=o.h*.85*k;v.alpha=raw;break;case'slideD':v.dy=-o.h*.85*k;v.alpha=raw;break;case'zoom':v.scale=.55+.45*p;v.alpha=raw;break;case'pop':v.scale=.4+.6*(1+2.70158*Math.pow(raw-1,3)+1.70158*Math.pow(raw-1,2));v.alpha=clamp(raw*3,0,1);break;case'spin':v.rotation=-90*k;v.alpha=raw;break;case'float':v.dy=Math.sin(phase)*o.h*.035;break;case'pulse':v.scale=1+Math.sin(phase)*.055;break;case'swing':v.rotation=Math.sin(phase)*9;break;case'wipe':v.reveal=clamp(p,0,1);break;case'typewriter':v.reveal=raw;break;case'stagger':v.reveal=raw;v.dy=o.h*.12*(1-p);v.alpha=clamp(raw*4,0,1);break;case'flash':v.alpha=raw<.2?raw*5:raw<.6?.72+.28*Math.abs(Math.cos(raw*25)):1;break;
 case'orbit':v.dx=Math.cos(phase)*o.w*.045;v.dy=Math.sin(phase)*o.h*.08;break;
 case'tilt':v.rotation=-28*k;v.dy=o.h*.32*k;v.alpha=raw;break;
 case'bounce':v.dy=-Math.abs(Math.sin(phase*1.5))*o.h*.11;break;
 case'shrink':v.scale=1.75-.75*p;v.alpha=raw;break;
 case'flipX':v.sx=Math.max(.035,Math.sin(raw*Math.PI/2));v.alpha=raw;break;
 case'flipY':v.sy=Math.max(.035,Math.sin(raw*Math.PI/2));v.alpha=raw;break;
 case'stretch':v.sx=.25+.75*p;v.sy=1.25-.25*p;v.alpha=raw;break;
 case'marquee':v.dx=o.w*(.6-(Math.max(0,t-(o.animDelay||0))/duration%1)*1.2);break;
 case'shake':v.dx=Math.sin(phase*4)*o.w*.025*(1-raw);v.rotation=Math.sin(phase*3)*3*(1-raw);break;
 case'elastic':v.scale=1-Math.cos(raw*Math.PI*5)*Math.pow(1-raw,2)*.65;v.alpha=clamp(raw*4,0,1);break;
 case'drift':v.dx=Math.sin(phase)*o.w*.07;v.rotation=Math.sin(phase*.5)*2;break;
 case'sweep':v.dx=o.w*.18*k;v.reveal=clamp(p,0,1);v.alpha=clamp(raw*2,0,1);break;}
 if(t<(o.animDelay||0)&&!['none','float','pulse','swing','orbit','bounce','marquee','drift'].includes(o.anim))v.alpha=0;return v;
}
function visual(o,t){return t===null?{dx:0,dy:0,scale:1,sx:1,sy:1,rotation:0,alpha:1,reveal:1}:motionPose(o,t);}
function imageFilter(o){return `brightness(${o.brightness??100}%) contrast(${o.contrast??100}%) saturate(${o.saturation??100}%) grayscale(${o.grayscale??0}%) blur(${o.blur??0}px)`;}
let doc=starter(),history=[],future=[],revision=0,committed=0,storedRevision=null,saveTimer=null,saveInFlight=false,loading=true,previewOnly=false,recoveryBlocked=false;
const localStore=CiniStudioStore("cinifx-design-studio-project-v2","state"),life=CiniStudioLifecycle(()=>({busy:loading||exporting,dirty:revision!==committed||!!drag?.moved,detail:$("#save-state").textContent}),visible=>{if(!visible&&!exporting&&motionRunning)stopMotion()});
function el(tag,attrs={}){const n=document.createElementNS(NS,tag);for(const [key,value] of Object.entries(attrs))if(value!==undefined)n.setAttribute(key,String(value));return n;}
function toast(msg){const t=$('#toast');t.textContent=msg;t.classList.add('show');clearTimeout(noticeTimer);noticeTimer=setTimeout(()=>t.classList.remove('show'),2800);}
function current(){return doc.layers.find(x=>x.id===selected);}
function syncStatus(s='Unsaved changes'){$('#save-state').textContent=s;life.update();}
function changed(){revision++;previewOnly=false;syncStatus('Saving…');clearTimeout(saveTimer);saveTimer=setTimeout(flushSave,240);}
async function flushSave(){clearTimeout(saveTimer);if(loading||saveInFlight||revision===committed)return;if(recoveryBlocked){syncStatus("Recovery blocked · Download project");return;}saveInFlight=true;let target=revision,token=crypto.randomUUID?.()||Date.now()+"-"+Math.random();
 try{storedRevision=await localStore.write({...doc,_revision:token},storedRevision);committed=target;syncStatus(revision===committed?'Saved locally':'Saving…');}
 catch(e){syncStatus('Not saved · Download project');toast(e.message||'Local storage is unavailable. Download Project instead.');return;}
 finally{saveInFlight=false;life.update()}
 if(revision!==committed)flushSave();
}
window.addEventListener('pagehide',()=>flushSave());document.addEventListener('visibilitychange',()=>{if(document.hidden)flushSave()});
function trimHistory(){let size=history.reduce((n,v)=>n+v.length,0);while(history.length>1&&(history.length>45||size>24*1024*1024))size-=history.shift().length;}
function checkpoint(){const snap=JSON.stringify(doc);if(history.at(-1)===snap)return;history.push(snap);trimHistory();future=[];syncStatus();updateButtons();}
function mutate(fn){if(motionRunning)stopMotion();motionPreview=false;checkpoint();fn();render();changed();}
function restore(s){stopMotion();motionPreview=false;doc=JSON.parse(s);if(!current())selected=null;render();changed();}
function undo(){if(!history.length)return;future.push(JSON.stringify(doc));restore(history.pop());}
function redo(){if(!future.length)return;history.push(JSON.stringify(doc));trimHistory();restore(future.pop());}
function updateButtons(){$('#undo').disabled=!history.length;$('#redo').disabled=!future.length;const item=current(),idx=doc.layers.indexOf(item);$('#delete').disabled=$('#duplicate').disabled=!item;$('#move-up').disabled=!item||idx===doc.layers.length-1;$('#move-down').disabled=!item||idx<1;}
function transform(o){return `translate(${o.x+o.w/2} ${o.y+o.h/2}) rotate(${o.rotation}) skewX(${o.skew}) translate(${-o.w/2} ${-o.h/2})`;}
function buildObject(o,t=null){const v=visual(o,t),g=el('g',{'data-id':o.id,transform:transform({...o,x:o.x+v.dx,y:o.y+v.dy,rotation:o.rotation+v.rotation})+` translate(${o.w/2} ${o.h/2}) scale(${v.scale*v.sx} ${v.scale*v.sy}) translate(${-o.w/2} ${-o.h/2})`,opacity:o.opacity/100*v.alpha});if(o.hidden)g.setAttribute('display','none');if(o.shadow)g.setAttribute('filter','url(#shadow)');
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
 if(node)g.append(node);if(t!==null&&['wipe','sweep'].includes(o.anim)){const id='clip-'+o.id,cp=el('clipPath',{id});cp.append(el('rect',{width:o.w*v.reveal,height:o.h}));g.prepend(cp);g.setAttribute('clip-path','url(#'+id+')');}return g;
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
svg.addEventListener('pointermove',e=>{if(!drag||e.pointerId!==drag.pid)return;const pt=coordinates(e),o=drag.o,orig=drag.original,dx=pt.x-drag.start.x,dy=pt.y-drag.start.y;if(Math.hypot(dx,dy)<.5&&!drag.moved)return;drag.moved=true;life.update();
 if(drag.type==='move'){o.x=Math.round(orig.x+dx);o.y=Math.round(orig.y+dy);}
 else if(drag.type==='rotate'){const center={x:orig.x+orig.w/2,y:orig.y+orig.h/2};o.rotation=Math.round(orig.rotation+angle(pt,center)-angle(drag.start,center));if(e.shiftKey)o.rotation=Math.round(o.rotation/15)*15;}
 else{const rad=-orig.rotation*Math.PI/180,sx=dx*Math.cos(rad)-dy*Math.sin(rad),sy=dx*Math.sin(rad)+dy*Math.cos(rad),skew=Math.tan(orig.skew*Math.PI/180);o.w=clamp(Math.round(orig.w+sx-skew*sy),8,8192);o.h=clamp(Math.round(orig.h+sy),8,8192);if(e.shiftKey||o.type==='image')o.h=Math.round(o.w*orig.h/orig.w);}
 renderScene();updateInspector();
});
function endDrag(){if(!drag)return;if(drag.moved){history.push(drag.before);trimHistory();future=[];changed();updateButtons();}drag=null;life.update();}svg.addEventListener('pointerup',endDrag);svg.addEventListener('pointercancel',endDrag);
function setProp(inp){const o=current();if(!o)return;const key=inp.dataset.prop;let v=inp.type==='checkbox'?inp.checked:inp.type==='number'||inp.type==='range'?num(inp.value,o[key]):inp.value;if(['w','h'].includes(key))v=clamp(v,8,8192);if(key==='fontSize')v=clamp(v,8,500);if(key==='rotation')v=clamp(v,-3600,3600);if(key==='skew')v=clamp(v,-50,50);if(key==='radius')v=Math.max(0,v);if(key==='strokeWidth')v=clamp(v,0,80);if(key==='opacity')v=clamp(v,0,100);if(['brightness','contrast','saturation'].includes(key))v=clamp(v,0,200);if(key==='grayscale')v=clamp(v,0,100);if(key==='blur')v=clamp(v,0,25);if(key==='animDelay')v=clamp(v,0,20);if(key==='animDuration')v=clamp(v,.1,20);if(o[key]===v)return;mutate(()=>{o[key]=v;});}
$$('[data-prop]').forEach(inp=>inp.addEventListener('change',()=>setProp(inp)));
// Text is a live design property; group one focus session as a single undo step.
const liveText=document.querySelector('[data-prop="text"]');let textCheckpoint=false;
liveText.addEventListener('focus',()=>{textCheckpoint=false;});
liveText.addEventListener('input',()=>{const o=current();if(!o||o.type!=='text'||o.text===liveText.value)return;if(!textCheckpoint){checkpoint();textCheckpoint=true;}o.text=liveText.value;renderScene();updateButtons();changed();});
liveText.addEventListener('blur',()=>{textCheckpoint=false;});

$('#doc-name').addEventListener('change',e=>mutate(()=>doc.name=e.target.value.trim()||'Untitled design'));
for(const k of ['width','height'])$('#board-'+k).addEventListener('change',e=>mutate(()=>doc[k==='width'?'w':'h']=clamp(Math.round(num(e.target.value,1080)),64,4096)));
$('#board-bg').addEventListener('change',e=>mutate(()=>doc.bg=e.target.value));
$('#undo').onclick=undo;$('#redo').onclick=redo;$('#fit').onclick=()=>{zoom=null;fitBoard();};$('#zoom-in').onclick=()=>changeZoom(1.2);$('#zoom-out').onclick=()=>changeZoom(1/1.2);$('#delete').onclick=remove;$('#duplicate').onclick=duplicate;$('#move-up').onclick=()=>moveLayer(1);$('#move-down').onclick=()=>moveLayer(-1);$('#add-layer').onclick=()=>add('rect');$$('[data-add]').forEach(b=>b.onclick=()=>add(b.dataset.add));
$('#new-doc').onclick=()=>{if(!confirm('Start a new blank document? You can undo this, or save your current project first.'))return;mutate(()=>{doc={name:'Untitled design',w:1080,h:1080,bg:'#101a29',duration:5,layers:[]};selected=null;zoom=null;});};
$('.template-grid').addEventListener('click',e=>{const b=e.target.closest('[data-template]');if(!b)return;if(doc.layers.length&&!confirm('Replace the canvas with this starter design? Undo will restore your current work.'))return;mutate(()=>{doc=starter(b.dataset.template);selected=null;zoom=null;});showPane('layers');});
function readFile(file){return new Promise((res,rej)=>{const reader=new FileReader();reader.onload=()=>res(String(reader.result));reader.onerror=rej;reader.readAsDataURL(file);});}
$('#upload-img').onclick=()=>$('#image-file').click();
async function addImage(f){if(!f)return;if(f.size>12*1024*1024){toast('Image is too large. Choose a file under 12 MB.');return;}if(!/^image\/(png|jpeg|webp|gif)$/i.test(f.type)){toast('Choose PNG, JPEG, WebP or GIF.');return;}try{const src=await readFile(f),img=new Image();img.src=src;await img.decode();const scale=Math.min(doc.w*.6/img.naturalWidth,doc.h*.6/img.naturalHeight,1),w=img.naturalWidth*scale,h=img.naturalHeight*scale,o=base('image',(doc.w-w)/2,(doc.h-h)/2,w,h);o.src=src;o.name=f.name.slice(0,90);mutate(()=>{doc.layers.push(o);selected=o.id;});toast('Image added locally.');}catch{toast('Could not read this image.');}}
$('#image-file').onchange=e=>{const f=e.target.files[0];e.target.value='';addImage(f);};$('#vault-img').onclick=async()=>{try{if(!window.CiniVault?.pick){toast('Vault is unavailable. Use local Image upload.');return;}const f=await window.CiniVault.pick({accept:'image/*'});if(f)await addImage(f);}catch{toast('Unable to open vault.');}};
const storageKey='cinifx-design-studio-v1';
$('#save-doc').onclick=()=>{if(revision===committed)changed();flushSave();};
function download(blob,name){const url=URL.createObjectURL(blob),a=document.createElement('a');a.href=url;a.download=name;document.body.append(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(url),3000);if(window.CiniVault?.save){CiniVault.save(new File([blob],name,{type:blob.type||'application/octet-stream'})).catch(()=>{});}}
function filename(){return doc.name.replace(/[^a-z0-9_-]+/gi,'-').replace(/^-|-$/g,'').slice(0,70)||'cini-design';}
$('#download-doc').onclick=()=>download(new Blob([JSON.stringify(doc,null,2)],{type:'application/json'}),filename()+'.cinifx.json');
function safeProject(raw){if(!raw||!Number.isFinite(+raw.w)||!Number.isFinite(+raw.h)||!Array.isArray(raw.layers)||raw.layers.length>250)throw Error('Invalid project');const out={name:String(raw.name||'Untitled design').slice(0,90),w:clamp(Math.round(+raw.w),64,4096),h:clamp(Math.round(+raw.h),64,4096),bg:/^#[0-9a-f]{6}$/i.test(raw.bg)?raw.bg:'#101a29',duration:clamp(num(raw.duration,5),1,20),layers:[]};
 for(const val of raw.layers){if(!val||!['rect','ellipse','triangle','text','image'].includes(val.type))throw Error('Unsupported layer');const o=base(val.type,num(val.x),num(val.y),clamp(num(val.w,120),8,8192),clamp(num(val.h,120),8,8192));o.name=String(val.name||o.name).slice(0,90);for(const k of ['fill','stroke'])if(/^#[0-9a-f]{6}$/i.test(val[k]))o[k]=val[k];o.rotation=clamp(num(val.rotation),-3600,3600);o.skew=clamp(num(val.skew),-50,50);o.opacity=clamp(num(val.opacity,100),0,100);o.radius=clamp(num(val.radius),0,4096);o.strokeWidth=clamp(num(val.strokeWidth),0,80);o.hidden=!!val.hidden;o.shadow=!!val.shadow;o.text=String(val.text||'').slice(0,500);o.font=['Arial','Georgia','Trebuchet MS','Verdana','Courier New','Impact','CINI DM Sans','CINI Manrope','CINI Space','CINI Jost'].includes(val.font)?val.font:'Arial';o.fontSize=clamp(num(val.fontSize,64),8,500);o.weight=String(val.weight)==='700'?'700':'400';o.anim=animationNames.includes(val.anim)?val.anim:'none';o.ease=easingNames.includes(val.ease)?val.ease:'out';o.animDelay=clamp(num(val.animDelay),0,20);o.animDuration=clamp(num(val.animDuration,.8),.1,20);for(const k of ['brightness','contrast','saturation'])o[k]=clamp(num(val[k],100),0,200);o.grayscale=clamp(num(val.grayscale),0,100);o.blur=clamp(num(val.blur),0,25);if(o.type==='image'){if(typeof val.src!=='string'||!/^data:image\/(png|jpeg|webp|gif);base64,[A-Za-z0-9+/=]+$/i.test(val.src)||val.src.length>18*1024*1024)throw Error('Invalid embedded raster image');o.src=val.src;}out.layers.push(o);}return out;}
$('#load-doc').onclick=()=>$('#project-file').click();$('#project-file').onchange=async e=>{const f=e.target.files[0];e.target.value='';if(!f)return;if(doc.layers.length&&!confirm('Replace the existing design? Download a project copy first if needed.'))return;try{if(f.size>60*1024*1024)throw Error();const incoming=safeProject(JSON.parse(await f.text()));mutate(()=>{doc=incoming;selected=null;zoom=null;});toast('Project opened locally.');}catch{toast('This is not a valid CINI FX project file.');}};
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
 for(const o of design.layers){if(o.hidden)continue;const v=visual(o,t);if(v.alpha<=.001)continue;ctx.save();ctx.translate(o.x+o.w/2+v.dx,o.y+o.h/2+v.dy);ctx.rotate((o.rotation+v.rotation)*Math.PI/180);ctx.transform(1,0,Math.tan(o.skew*Math.PI/180),1,0,0);ctx.scale(v.scale*v.sx,v.scale*v.sy);ctx.translate(-o.w/2,-o.h/2);ctx.globalAlpha=o.opacity/100*v.alpha;ctx.fillStyle=o.fill;ctx.strokeStyle=o.stroke;ctx.lineWidth=o.strokeWidth;
 if(o.shadow){ctx.shadowColor='rgba(0,0,0,.35)';ctx.shadowBlur=14;ctx.shadowOffsetX=7;ctx.shadowOffsetY=12;}
 if(['wipe','sweep'].includes(o.anim)&&t!==null){ctx.beginPath();ctx.rect(0,0,o.w*v.reveal,o.h);ctx.clip();}
 if(o.type==='rect'||o.type==='ellipse'||o.type==='triangle'){ctx.beginPath();if(o.type==='ellipse')ctx.ellipse(o.w/2,o.h/2,o.w/2,o.h/2,0,0,Math.PI*2);else if(o.type==='triangle'){ctx.moveTo(o.w/2,0);ctx.lineTo(o.w,o.h);ctx.lineTo(0,o.h);ctx.closePath();}else if(ctx.roundRect)ctx.roundRect(0,0,o.w,o.h,Math.min(o.radius,o.w/2,o.h/2));else ctx.rect(0,0,o.w,o.h);ctx.fill();if(o.strokeWidth>0)ctx.stroke();}
 else if(o.type==='image'){const im=images.get(o.id);if(im){const s=Math.min(o.w/im.naturalWidth,o.h/im.naturalHeight),w=im.naturalWidth*s,h=im.naturalHeight*s;ctx.filter=imageFilter(o);ctx.drawImage(im,(o.w-w)/2,(o.h-h)/2,w,h);}}
 else if(o.type==='text'){ctx.font=o.weight+' '+o.fontSize+'px "'+o.font+'"';ctx.textBaseline='alphabetic';const words=t!==null&&['typewriter','stagger'].includes(o.anim)?Array.from(o.text).slice(0,Math.round(Array.from(o.text).length*v.reveal)).join(''):o.text;words.split('\n').forEach((line,i)=>{const y=o.fontSize*.84+i*o.fontSize*1.14;if(o.strokeWidth>0)ctx.strokeText(line,0,y);ctx.fillText(line,0,y);});}ctx.restore();
 }
}
async function imageMap(){const result=new Map();await Promise.all(doc.layers.filter(o=>o.type==='image'&&!o.hidden).map(async o=>{const im=new Image();im.src=o.src;try{await im.decode();result.set(o.id,im);}catch{}}));return result;}
$('#export-webm').onclick=async()=>{
 if(exporting)return;if(!window.MediaRecorder||!HTMLCanvasElement.prototype.captureStream){toast('WebM recording is not supported by this browser. Try desktop Chrome or Edge.');return;}
 const mime=['video/webm;codecs=vp9','video/webm;codecs=vp8','video/webm'].find(x=>MediaRecorder.isTypeSupported(x));if(!mime){toast('This browser cannot encode WebM. Try desktop Chrome or Edge.');return;}
 stopMotion();exporting=true;life.update();const button=$('#export-webm');button.disabled=true;button.textContent='Rendering…';const snapshot=copy(doc),old=doc;let stream;
 try{const images=await imageMap(),c=document.createElement('canvas'),ratio=Math.min(1,1920/Math.max(doc.w,doc.h));c.width=Math.round(doc.w*ratio/2)*2;c.height=Math.round(doc.h*ratio/2)*2;const ctx=c.getContext('2d');drawFrame(ctx,0,images,ratio);stream=c.captureStream(30);const rec=new MediaRecorder(stream,{mimeType:mime,videoBitsPerSecond:7000000}),chunks=[];rec.ondataavailable=e=>{if(e.data.size)chunks.push(e.data);};let animationID;
 await new Promise((resolve,reject)=>{rec.onerror=()=>{cancelAnimationFrame(animationID);reject(Error('Recorder error'));};rec.onstop=resolve;rec.start(200);const start=performance.now(),duration=snapshot.duration||5;function tick(now){const elapsed=(now-start)/1000;const live=doc;doc=snapshot;drawFrame(ctx,Math.min(elapsed,duration),images,ratio);doc=live;button.textContent='Rendering '+Math.min(100,Math.round(elapsed/duration*100))+'%';if(elapsed<duration)animationID=requestAnimationFrame(tick);else if(rec.state!=='inactive')rec.stop();}animationID=requestAnimationFrame(tick);setTimeout(()=>{if(rec.state!=='inactive'){cancelAnimationFrame(animationID);rec.stop();}},(duration+3)*1000);});
 const blob=new Blob(chunks,{type:'video/webm'});if(!blob.size)throw Error('Empty recording');download(blob,filename()+'.webm');toast('Silent motion WebM exported. Upload the file to Drive if desired.');
 }catch{toast('WebM recording failed. Use another browser or shorter timeline.');}finally{stream?.getTracks().forEach(t=>t.stop());button.disabled=false;button.textContent='Motion WebM ↓';exporting=false;life.update();}
};
function showPane(which){const layers=which==='layers';$('#layer-pane').hidden=!layers;$('#template-pane').hidden=layers;$$('[data-pane]').forEach(b=>b.setAttribute('aria-selected',String(b.dataset.pane===which)));if(!layers)makeThumbs();}
function showInspector(which){$('#design-pane').hidden=which!=='design';$('#motion-pane').hidden=which!=='motion';$$('[data-inspector]').forEach(b=>b.setAttribute('aria-selected',String(b.dataset.inspector===which)));}
$$('[data-pane]').forEach(b=>b.addEventListener('click',()=>showPane(b.dataset.pane)));$$('[data-inspector]').forEach(b=>b.addEventListener('click',()=>showInspector(b.dataset.inspector)));
for(const selector of ['[data-pane]','[data-inspector]'])$$(selector).forEach((b,i,all)=>b.addEventListener('keydown',e=>{if(e.key==='ArrowLeft'||e.key==='ArrowRight'){e.preventDefault();all[(i+1)%all.length].focus();all[(i+1)%all.length].click();}}));
const legacyCategories={social:'Social & Carousels',reel:'Reels & Shorts',slide:'Posters & Editorial',lower:'Titles & Lower Thirds',title:'Titles & Lower Thirds',thumbnail:'YouTube & Thumbnails',poster:'Posters & Editorial',quote:'Social & Carousels',product:'Product & Commerce',infographic:'Infographics & Data',brand:'Creator Promos & Channel',announcement:'Reels & Shorts',caption:'Reels & Shorts',intro:'Creator Promos & Channel',end:'YouTube & Thumbnails',split:'Reels & Shorts',credits:'Film & Credits',promo:'Product & Commerce',badge:'Creator Promos & Channel',stat:'Infographics & Data'};
const templateGrid=$('.template-grid'),filter=$('#template-category');
for(const g of catalogGroups){const opt=document.createElement('option');opt.value=g.category;opt.textContent=g.category;filter.append(opt);}
$$('[data-template]').forEach(b=>b.dataset.category=legacyCategories[b.dataset.template]||'Other');
for(const [id,spec] of expandedCatalog){const b=document.createElement('button');b.type='button';b.dataset.template=id;b.dataset.category=spec.category;const title=document.createElement('b'),sub=document.createElement('small');title.textContent=spec.name;sub.textContent=spec.w+' × '+spec.h;b.append(title,sub);templateGrid.append(b);}
let thumbsReady=false,thumbObserver=null,thumbQueue=[],thumbRAF=0;
function renderThumb(b){if(b.dataset.thumb==='done'||b.hidden)return;b.dataset.thumb='done';const design=starter(b.dataset.template),p=b.querySelector('.template-preview'),c=document.createElement('canvas'),ratio=Math.min(260/design.w,176/design.h);c.width=Math.max(1,Math.round(design.w*ratio));c.height=Math.max(1,Math.round(design.h*ratio));drawFrame(c.getContext('2d'),null,new Map(),ratio,design);const img=document.createElement('img');img.src=c.toDataURL('image/png');img.alt='';img.decoding='async';p.prepend(img);p.classList.remove('pending-thumb');}
function queueThumb(b){if(b.dataset.thumb==='done'||thumbQueue.includes(b)||b.hidden)return;thumbQueue.push(b);if(!thumbRAF)thumbRAF=requestAnimationFrame(renderBatch);}
function renderBatch(){thumbRAF=0;for(let i=0;i<2&&thumbQueue.length;i++)renderThumb(thumbQueue.shift());if(thumbQueue.length)thumbRAF=requestAnimationFrame(renderBatch);}
function makeThumbs(){if(thumbsReady)return;thumbsReady=true;
 if('IntersectionObserver'in window)thumbObserver=new IntersectionObserver(entries=>entries.forEach(e=>{if(e.isIntersecting){queueThumb(e.target);}}),{root:null,rootMargin:'200px'});
 $$('[data-template]').forEach(b=>{const p=document.createElement('div');p.className='template-preview pending-thumb';const tag=document.createElement('i'),meta=expandedCatalog.get(b.dataset.template)||starter(b.dataset.template);tag.textContent=meta.w>meta.h?'WIDE':meta.w===meta.h?'1:1':'VERTICAL';p.append(tag);b.prepend(p);if(thumbObserver)thumbObserver.observe(b);else queueThumb(b);});}
function applyTemplateFilter(){const q=$('#template-search').value.toLowerCase().trim(),category=filter.value;let n=0;$$('[data-template]').forEach(b=>{b.hidden=!!(q&&!((b.textContent+' '+b.dataset.category).toLowerCase().includes(q)))||!!(category&&b.dataset.category!==category);if(!b.hidden){n++;if(thumbObserver){thumbObserver.unobserve(b);thumbObserver.observe(b);}else queueThumb(b);}});$('#template-count').textContent=n+' editable compositions';}
$('#template-search').oninput=applyTemplateFilter;filter.onchange=applyTemplateFilter;
(async()=>{document.body.inert=true;try{const saved=await localStore.read();if(saved){storedRevision=saved._revision||null;doc=safeProject(saved);syncStatus('Saved design restored');}else{const legacy=localStorage.getItem(storageKey);if(legacy){doc=safeProject(JSON.parse(legacy));syncStatus('Legacy design restored · Save to update');}}}catch(e){recoveryBlocked=true;syncStatus('Recovery unavailable');toast('Previous project could not be recovered.');}
const urlParams=new URLSearchParams(location.search),requestedTemplate=urlParams.get('template'),requestedMotion=urlParams.get('motion'),requestedFont=urlParams.get('font');
if(requestedTemplate&&(expandedCatalog.has(requestedTemplate)||Object.hasOwn(legacyCategories,requestedTemplate))){doc=starter(requestedTemplate);previewOnly=true;syncStatus('Template preview · edits autosave');selected=null;}
if(requestedMotion&&animationNames.includes(requestedMotion)&&requestedMotion!=='none'||requestedFont&&['CINI DM Sans','CINI Manrope','CINI Space','CINI Jost','Arial','Georgia','Trebuchet MS','Verdana','Courier New','Impact'].includes(requestedFont)){doc=starter('social');const headline=doc.layers.find(o=>o.type==='text'&&o.text.includes('DESIGN'))||doc.layers.find(o=>o.type==='text');if(headline){selected=headline.id;if(requestedMotion&&animationNames.includes(requestedMotion)){headline.anim=requestedMotion;headline.animDelay=0;headline.animDuration=1.5;}if(requestedFont)headline.font=requestedFont;}previewOnly=true;syncStatus('Preset preview · edits autosave');}
loading=false;document.body.inert=false;life.update();
let fitFrame=0;new ResizeObserver(()=>{if(!fitFrame)fitFrame=requestAnimationFrame(()=>{fitFrame=0;fitBoard();});}).observe(viewport);render();showPane(selected?'layers':'templates');if(requestedMotion&&selected)showInspector('motion');
if(document.fonts?.ready)document.fonts.ready.then(()=>{if(thumbsReady){$$('[data-template][data-thumb="done"]').forEach(b=>{const img=b.querySelector('.template-preview img');if(img)img.remove();delete b.dataset.thumb;});applyTemplateFilter();}});
})();
})();
