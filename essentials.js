(() => {
"use strict";
const $=id=>document.getElementById(id), panel=$('panel');
const tools=[
['calculator','Calculator','Quick arithmetic','ƒx','Math','Calculate safely using numbers, brackets and arithmetic operators.'],
['converter','Unit Converter','Length · mass · volume','↔','Math','Convert common metric and imperial units or temperatures.'],
['expense','Expense Split','Share the bill','₹','Planning','Divide a bill, including an optional tip, across friends.'],
['focus','Focus Timer','Stay on task','◷','Productivity','Start a focus or break timer. It keeps running while you use another utility.'],
['timezone','Time Zones','Local time to city','◉','Planning','Convert your device’s local date and time to a selected destination time zone.'],
['hash','File Hash','Verify SHA-256','⌗','Privacy','Calculate a SHA-256 fingerprint locally. Compare it with a trusted checksum.'],
['diff','Text Compare','Spot what changed','≠','Productivity','Compare two text passages line by line without uploading them.'],
['password','Password Maker','Secure random','✳','Privacy','Generate a random password using your browser’s cryptographic random source.'],
['dates','Date Planner','Days between','▦','Planning','Find the number of calendar days between two dates, independent of time zones.'],
['ratio','Aspect Ratio','Frame dimensions','▣','Creator','Calculate a matching width or height for video and image dimensions.']
];
let current='', timer={due:0,remaining:25*60*1000,running:false,minutes:25}, hashGeneration=0;
const format=n=>Number.isFinite(n)?Number(n.toPrecision(12)).toLocaleString('en-IN',{maximumFractionDigits:12}):'Out of range';
const field=(label,id,type='text',attr='')=>`<label class="field"><span>${label}</span><input id="${id}" type="${type}" ${attr}></label>`;
const select=(label,id,options)=>`<label class="field"><span>${label}</span><select id="${id}">${options.map(([v,t])=>`<option value="${v}">${t}</option>`).join('')}</select></label>`;
const result=(label='Result',small=false)=>`<div class="result" role="status" aria-live="polite"><span class="result-label">${label}</span><div id="value" class="result-value${small?' small':''}">—</div></div>`;
const button=(label,id,secondary=false)=>`<button class="action${secondary?' secondary':''}" type="button" id="${id}">${label}</button>`;
const grid=html=>`<div class="panel-grid">${html}</div>`;
const actions=html=>`<div class="actions">${html}</div>`;
function show(text){if($('value'))$('value').textContent=text}
function val(id){let v=$(id).value.trim();return v===''?NaN:Number(v)}
function copy(id='value'){
 const text=$(id)?.textContent||'';
 if(!text||text==='—')return;
 if(navigator.clipboard?.writeText)navigator.clipboard.writeText(text).then(()=>{const b=$('copy');if(b){b.textContent='Copied';setTimeout(()=>{if(b.isConnected)b.textContent='Copy result'},1400)}}).catch(()=>{const b=$('copy');if(b)b.textContent='Copy manually from result'});
}
function buildNav(q=''){
 const filtered=tools.filter(t=>t.slice(1).join(' ').toLowerCase().includes(q.toLowerCase()));
 $('tools').replaceChildren(...filtered.map(t=>{const b=document.createElement('button');b.className='tool';b.type='button';b.dataset.tool=t[0];b.setAttribute('aria-pressed',String(current===t[0]));b.innerHTML=`<span class="icon" aria-hidden="true">${t[3]}</span><span><strong>${t[1]}</strong><small>${t[2]}</small></span>`;return b}));
 $('no-results').hidden=!!filtered.length;
}
function open(id,scroll=false){
 const t=tools.find(x=>x[0]===id);if(!t)return;
 if(current==='hash')hashGeneration++;
 current=id;$('panel-title').textContent=t[1];$('panel-description').textContent=t[5];$('category').textContent=t[4].toUpperCase();
 renderers[id]();buildNav($('search').value);
 if(scroll)$('workspace').scrollIntoView({block:'start',behavior:matchMedia('(prefers-reduced-motion:reduce)').matches?'instant':'smooth'});
}
$('tools').addEventListener('click',e=>{const b=e.target.closest('[data-tool]');if(b)open(b.dataset.tool,true)});
$('search').addEventListener('input',e=>buildNav(e.target.value));
function calculate(src){
 const s=src.replace(/×/g,'*').replace(/÷/g,'/').replace(/−/g,'-').replace(/\s/g,'');
 if(!s||s.length>180||/[^0-9.+\-*/%^()]/.test(s))throw Error('Enter a valid arithmetic expression.');
 const tokens=s.match(/(?:\d+(?:\.\d*)?|\.\d+)|[+\-*/%^()]/g)||[];
 if(tokens.join('')!==s)throw Error('Invalid number.');
 let i=0;
 function primary(){const t=tokens[i++];if(t==='('){const n=expr(0);if(tokens[i++]!==')')throw Error('Close the brackets.');return n}
 if(t===undefined||!/^\d|^\.\d/.test(t))throw Error('Check the expression.');return Number(t)}
 function expr(min){let left;const t=tokens[i];if(t==='+'||t==='-'){i++;left=(t==='-'?-1:1)*expr(3)}else left=primary();
 const prec={'+':1,'-':1,'*':2,'/':2,'%':2,'^':4};while(i<tokens.length){const op=tokens[i],p=prec[op];if(p===undefined||p<min)break;i++;const r=expr(op==='^'?p:p+1);if(op==='+')left+=r;else if(op==='-')left-=r;else if(op==='*')left*=r;else if(op==='/')left/=r;else if(op==='%')left%=r;else left=left**r;if(!Number.isFinite(left))throw Error('Result is not finite.')}
 return left}
 const n=expr(0);if(i!==tokens.length||!Number.isFinite(n))throw Error('Invalid or out-of-range expression.');return n;
}
const units={Length:[['m','Metre',1],['km','Kilometre',1000],['cm','Centimetre',.01],['mm','Millimetre',.001],['mi','Mile',1609.344],['ft','Foot',.3048],['in','Inch',.0254]],Mass:[['kg','Kilogram',1],['g','Gram',.001],['lb','Pound',.45359237],['oz','Ounce',.028349523125]],Volume:[['L','Litre',1],['mL','Millilitre',.001],['gal','US gallon',3.785411784],['cup','US cup',.2365882365]],Temperature:[['C','Celsius',1],['F','Fahrenheit',1],['K','Kelvin',1]],Speed:[['kmh','km/h',1],['mph','mph',1.609344],['ms','m/s',3.6]],Data:[['B','Bytes',1],['KB','Kilobytes (1000)',1000],['MB','Megabytes (1000²)',1e6],['GB','Gigabytes (1000³)',1e9],['KiB','Kibibytes (1024)',1024],['MiB','Mebibytes (1024²)',1048576]]};
const zones=[['Asia/Kolkata','India · IST'],['UTC','UTC'],['America/New_York','New York'],['America/Los_Angeles','Los Angeles'],['Europe/London','London'],['Europe/Paris','Paris'],['Asia/Dubai','Dubai'],['Asia/Singapore','Singapore'],['Asia/Tokyo','Tokyo'],['Australia/Sydney','Sydney'],['Pacific/Auckland','Auckland']];
const pad=n=>String(n).padStart(2,'0');
function localInput(date){return `${date.getFullYear()}-${pad(date.getMonth()+1)}-${pad(date.getDate())}T${pad(date.getHours())}:${pad(date.getMinutes())}`}
function timerTick(){
 if(timer.running){timer.remaining=Math.max(0,timer.due-Date.now());if(!timer.remaining)timer.running=false}
 const display=$('timer-display');if(display){let sec=Math.ceil(timer.remaining/1000);display.textContent=pad(Math.floor(sec/60))+':'+pad(sec%60);$('timer-start').textContent=timer.running?'Pause':'Start';$('timer-status').textContent=timer.running?'Running':timer.remaining===0?'Time is up':'Ready'}
}
setInterval(timerTick,250);
function randomIndex(max){const limit=Math.floor(256/max)*max,byte=new Uint8Array(1);do{crypto.getRandomValues(byte)}while(byte[0]>=limit);return byte[0]%max}
function securePassword(length,sets){if(!globalThis.crypto?.getRandomValues)throw Error('Secure random is unavailable in this browser.');const chars=sets.join(''),res=sets.map(s=>s[randomIndex(s.length)]);while(res.length<length)res.push(chars[randomIndex(chars.length)]);for(let i=res.length-1;i>0;i--){const j=randomIndex(i+1);[res[i],res[j]]=[res[j],res[i]]}return res.join('')}
function differences(a,b){
 const aa=a.split('\n'),bb=b.split('\n');if(aa.length>350||bb.length>350||a.length+b.length>60000)throw Error('Limit: 350 lines per text, 60,000 characters total.');
 const dp=Array.from({length:aa.length+1},()=>new Uint16Array(bb.length+1));
 for(let i=aa.length-1;i>=0;i--)for(let j=bb.length-1;j>=0;j--)dp[i][j]=aa[i]===bb[j]?1+dp[i+1][j+1]:Math.max(dp[i+1][j],dp[i][j+1]);
 let i=0,j=0,lines=[];while(i<aa.length||j<bb.length){if(i<aa.length&&j<bb.length&&aa[i]===bb[j]){lines.push(['same','  '+aa[i++]]);j++}else if(j<bb.length&&(i===aa.length||dp[i][j+1]>dp[i+1][j]))lines.push(['add','+ '+bb[j++]]);else lines.push(['del','− '+aa[i++]])}return lines;
}
const renderers={
 calculator(){panel.innerHTML='<label class="field"><span>Arithmetic expression</span><input id="expression" class="expression" type="text" inputmode="text" value="" placeholder="e.g. (18 + 7) × 4" autocomplete="off"></label><div class="keys">'+['7','8','9','/','(', '4','5','6','*',')','1','2','3','-','^','0','.','%','+','=','Clear','⌫'].map(k=>`<button type="button" data-key="${k}">${k}</button>`).join('')+'</div>'+result();
 const run=()=>{try{show(format(calculate($('expression').value)))}catch(e){show(e.message)}};
 panel.querySelector('.keys').onclick=e=>{const k=e.target.dataset.key;if(!k)return;const f=$('expression');if(k==='=')run();else if(k==='Clear'){f.value='';show('—')}else if(k==='⌫')f.value=f.value.slice(0,-1);else f.value+=k};
 $('expression').onkeydown=e=>{if(e.key==='Enter'){e.preventDefault();run()}};
 },
 converter(){panel.innerHTML=grid(select('Category','unit-kind',Object.keys(units).map(x=>[x,x]))+field('Amount','amount','number','value="1" step="any"')+select('From','from',[])+select('To','to',[]))+result('Converted value');
 function options(){const list=units[$('unit-kind').value];for(const id of ['from','to']){$(id).replaceChildren(...list.map(x=>new Option(x[1],x[0])))}$('to').selectedIndex=1;run()}
 function run(){const n=val('amount'),kind=$('unit-kind').value,f=$('from').value,t=$('to').value;if(!Number.isFinite(n)){show('Enter a valid amount.');return}let v;if(kind==='Temperature'){let c=f==='F'?(n-32)*5/9:f==='K'?n-273.15:n;if(c < -273.15000001){show('Temperature cannot be below absolute zero.');return}v=t==='F'?c*9/5+32:t==='K'?c+273.15:c}else{const list=units[kind];v=n*list.find(x=>x[0]===f)[2]/list.find(x=>x[0]===t)[2]}show(format(v)+' '+units[kind].find(x=>x[0]===t)[1]);}
 $('unit-kind').onchange=options;['amount','from','to'].forEach(id=>$(id).oninput=run);options();
 },
 expense(){panel.innerHTML=grid(field('Bill amount (₹)','bill','number','min="0" step=".01" value="1200"')+field('People','people','number','min="1" step="1" value="4"')+field('Tip (%)','tip','number','min="0" max="1000" step=".1" value="0"'))+result('Each person pays');
 const run=()=>{const b=val('bill'),p=val('people'),t=val('tip');if(!(b>=0&&p>=1&&Number.isInteger(p)&&t>=0&&t<=1000&&b<=1e12&&p<=100000)){show('Enter a valid positive bill, people and tip.');return}const total=Math.round(b*(1+t/100)*100);const base=Math.floor(total/p),extra=total%p,rupee=n=>'₹'+(n/100).toLocaleString('en-IN',{minimumFractionDigits:2,maximumFractionDigits:2});show(extra===0?rupee(base):`${extra} × ${rupee(base+1)} + ${p-extra} × ${rupee(base)}\nTotal ${rupee(total)}`)};
 ['bill','people','tip'].forEach(id=>$(id).oninput=run);run();
 },
 focus(){panel.innerHTML=grid(field('Session duration (minutes)','minutes','number',`min="1" max="180" value="${timer.minutes}"`))+'<p class="timer-display" id="timer-display">25:00</p><p id="timer-status" class="muted" role="status">Ready</p>'+actions(button('Start','timer-start')+button('Reset','timer-reset',true)+button('5 min break','timer-break',true));
 $('timer-start').onclick=()=>{if(timer.running){timerTick();timer.running=false}else{if(!timer.remaining)timer.remaining=timer.minutes*60000;timer.due=Date.now()+timer.remaining;timer.running=true}timerTick()};
 function reset(m){timer.minutes=m;timer.remaining=m*60000;timer.running=false;$('minutes').value=m;timerTick()}
 $('timer-reset').onclick=()=>reset(timer.minutes);$('timer-break').onclick=()=>reset(5);$('minutes').onchange=()=>{const n=val('minutes');if(n>=1&&n<=180&&Number.isInteger(n))reset(n);else $('minutes').value=timer.minutes};timerTick();
 },
 timezone(){panel.innerHTML='<p class="muted">Source: this device · '+(Intl.DateTimeFormat().resolvedOptions().timeZone||'Local time')+'</p>'+grid(field('Your local date and time','local-time','datetime-local')+select('Destination','zone',zones))+actions(button('Now','time-now',true))+result('Destination time');
 $('local-time').value=localInput(new Date());$('zone').value='UTC';const run=()=>{const date=new Date($('local-time').value);if(!Number.isFinite(+date)){show('Choose a valid date and time.');return}show(new Intl.DateTimeFormat('en-IN',{timeZone:$('zone').value,year:'numeric',month:'long',day:'numeric',hour:'numeric',minute:'2-digit',timeZoneName:'short'}).format(date))};
 $('time-now').onclick=()=>{$('local-time').value=localInput(new Date());run()};$('local-time').oninput=$('zone').onchange=run;run();
 },
 hash(){panel.innerHTML=grid(field('Choose a file (up to 128 MiB)','hash-file','file')+field('Expected SHA-256 (optional)','expected','text','maxlength="64" placeholder="64 hexadecimal characters" autocomplete="off"'))+actions(button('Calculate SHA-256','hash-run')+button('Copy result','copy',true))+result('SHA-256',true)+'<p id="hash-match" class="muted" role="status"></p>';
 let computed='';const check=()=>{const expected=$('expected').value.trim().toLowerCase();$('hash-match').textContent=expected&&computed?(/^[0-9a-f]{64}$/.test(expected)?(expected===computed?'✓ Checksum matches':'✕ Checksum differs'):'Expected checksum must be 64 hex characters.'):''};
 $('expected').oninput=check;$('copy').onclick=()=>{if(computed)copy()};
 $('hash-file').onchange=()=>{hashGeneration++;computed='';show('—');check()};
 $('hash-run').onclick=async()=>{const f=$('hash-file').files[0];if(!f){show('Choose a file first.');return}if(f.size>128*1024*1024){show('File exceeds 128 MiB.');return}const run=++hashGeneration;computed='';show('Calculating…');check();try{const digest=await crypto.subtle.digest('SHA-256',await f.arrayBuffer());if(current!=='hash'||run!==hashGeneration)return;computed=[...new Uint8Array(digest)].map(b=>b.toString(16).padStart(2,'0')).join('');show(computed);check()}catch(e){if(current==='hash'&&run===hashGeneration)show('Hashing failed. Use an up-to-date secure browser.')}};
 },
 diff(){panel.innerHTML=grid('<label class="field"><span>Original text</span><textarea id="original" placeholder="Paste the first version"></textarea></label><label class="field"><span>Updated text</span><textarea id="updated" placeholder="Paste the revised version"></textarea></label>')+actions(button('Compare text','diff-run'))+'<div class="result"><div id="diff-summary" role="status" class="muted">—</div><div id="diff-list" class="diff-list"></div></div>';
 $('diff-run').onclick=()=>{const list=$('diff-list');list.replaceChildren();try{const lines=differences($('original').value,$('updated').value);$('diff-summary').textContent=lines.filter(x=>x[0]==='add').length+' added · '+lines.filter(x=>x[0]==='del').length+' removed';for(const [cls,text] of lines){const p=document.createElement('p');p.className='diff-line '+cls;p.textContent=text;list.append(p)}}catch(e){$('diff-summary').textContent=e.message}};
 },
 password(){panel.innerHTML=grid(field('Length (8–128 characters)','password-length','number','min="8" max="128" value="20"'))+'<div class="checks">'+[['upper','Uppercase'],['lower','Lowercase'],['digits','Numbers'],['symbols','Symbols']].map(([id,label])=>`<label><input type="checkbox" id="${id}" checked>${label}</label>`).join('')+'</div>'+actions(button('Generate password','password-run')+button('Copy result','copy',true))+result('Generated password',true)+'<p class="muted">This password is not saved or sent anywhere. Use a password manager for storing it.</p>';
 const run=()=>{const n=val('password-length'),sets=[['upper','ABCDEFGHJKLMNPQRSTUVWXYZ'],['lower','abcdefghijkmnopqrstuvwxyz'],['digits','23456789'],['symbols','!@#$%&*+-_=?']].filter(([id])=>$(id).checked).map(x=>x[1]);if(!Number.isInteger(n)||n<8||n>128||!sets.length){show('Choose 8–128 characters and at least one character type.');return}try{show(securePassword(n,sets))}catch(e){show(e.message)}};
 $('password-run').onclick=run;$('copy').onclick=()=>copy();run();
 },
 dates(){panel.innerHTML=grid(field('From date','date-a','date')+field('To date','date-b','date'))+result('Calendar days (end minus start)');
 const start=localInput(new Date()).slice(0,10);$('date-a').value=$('date-b').value=start;const run=()=>{const a=$('date-a').value,b=$('date-b').value;if(!a||!b){show('Choose both dates.');return}const days=(Date.parse(b+'T00:00:00Z')-Date.parse(a+'T00:00:00Z'))/86400000;show(Number.isFinite(days)?format(days)+' days':'Invalid date.')};
 $('date-a').oninput=$('date-b').oninput=run;run();
 },
 ratio(){panel.innerHTML=grid(select('Aspect ratio','aspect',[['16:9','16:9 · Landscape'],['9:16','9:16 · Vertical'],['1:1','1:1 · Square'],['4:5','4:5 · Social'],['4:3','4:3 · Classic'],['21:9','21:9 · Ultrawide']])+select('Known dimension','known',[['width','Width'],['height','Height']])+field('Pixels','pixels','number','value="1920" min="1" max="1000000" step="1"'))+result('Frame size');
 const run=()=>{const [w,h]=$('aspect').value.split(':').map(Number),p=val('pixels');if(!Number.isInteger(p)||p<1||p>1000000){show('Enter a whole number from 1 to 1,000,000.');return}let a=$('known').value==='width'?p:Math.max(1,Math.round(p*w/h)),b=$('known').value==='height'?p:Math.max(1,Math.round(p*h/w));show(a+' × '+b+' px')};
 ['aspect','known','pixels'].forEach(id=>$(id).oninput=run);run();
 }
};
open('calculator');
})();
