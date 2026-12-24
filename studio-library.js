(()=>{'use strict';const $=id=>document.getElementById(id),catalog=window.CINI_TEMPLATE_CATALOG||[],motion=window.CINI_MOTION_CATALOG||[],grades=window.CINI_GRADE_CATALOG||[],fonts=window.CINI_FONT_CATALOG||[
 {id:'CINI DM Sans',name:'DM Sans',category:'Clean sans',font:'CINI DM Sans',description:'Readable headlines and everyday creator typography.'},
 {id:'CINI Manrope',name:'Manrope',category:'Modern sans',font:'CINI Manrope',description:'Contemporary, clean editorial and product headlines.'},
 {id:'CINI Space',name:'Space Grotesk',category:'Technology',font:'CINI Space',description:'Expressive geometric lettering for tech and VFX.'},
 {id:'CINI Jost',name:'Jost',category:'Geometric sans',font:'CINI Jost',description:'Balanced geometric proportions for branding.'}
];
const templates=catalog.map(x=>({...x,kind:'template',link:'studio-editor.html?template='+encodeURIComponent(x.id),title:x.name||x.title||x.id,cat:x.category||'Creative layouts',description:x.description||((x.w&&x.h)?x.w+' × '+x.h+' · Editable composition':'Editable layered template.')}));
const motions=motion.map(x=>({...x,kind:'motion',link:'studio-editor.html?motion='+encodeURIComponent(x.id),title:x.name||x.label||x.id,cat:x.category||'Text animation',description:x.description||'Adjust the animation timing, easing and layers in Motion Studio.'}));
const color=grades.map(x=>({...x,kind:'grade',title:x.name,cat:x.category,link:'studio-grade.html?look='+encodeURIComponent(x.slug),description:x.description||'Editable RGB grading controls.'}));
const typefaces=fonts.map(x=>({...x,kind:'font',title:x.name||x.label||x.id,cat:x.category||'Typefaces',link:'studio-editor.html?font='+encodeURIComponent(x.id||x.font||x.name),description:x.description||'Customize lettering, size and styling.'}));
const resources=[...templates,...motions,...color,...typefaces],labels={template:'TEMPLATE',motion:'MOTION PRESET',grade:'COLOR RECIPE',font:'TYPEFACE'};
let kind='all',page=0,query='',category='all';const pageSize=20;
$('total').textContent=String(resources.length);for(const k of ['all','template','motion','grade','font'])$('count-'+k).textContent=k==='all'?resources.length:resources.filter(x=>x.kind===k).length;
function categories(){let c=$('category');c.replaceChildren();let o=document.createElement('option');o.value='all';o.textContent='All categories';c.append(o);for(let entry of [...new Set(resources.filter(r=>kind==='all'||r.kind===kind).map(r=>r.cat))].sort()){let option=document.createElement('option');option.value=entry;option.textContent=entry;c.append(option)}c.value='all';category='all'}
function element(tag,cls,text){let e=document.createElement(tag);if(cls)e.className=cls;if(text!==undefined)e.textContent=text;return e;}
function preview(r){let box=element('div','preview '+r.kind);if(r.kind==='template'){
 let url=r.thumb||r.thumbnail||r.preview||r.image;
 if(typeof url==='string'&&url.length){let img=document.createElement('img');img.alt='';img.loading='lazy';img.decoding='async';img.src=url;box.append(img)}
 else if(r.preview&&typeof r.preview==='object'&&r.preview.atlasWidth){const sp=r.preview;let cell=element('div','atlas-cell');cell.style.aspectRatio=sp.width+'/'+sp.height;cell.style.backgroundImage='url("studio-template-atlas.webp")';cell.style.backgroundSize=(100*sp.atlasWidth/sp.width)+'% '+(100*sp.atlasHeight/sp.height)+'%';cell.style.backgroundPosition=(100*sp.x/(sp.atlasWidth-sp.width))+'% '+(100*sp.y/(sp.atlasHeight-sp.height))+'%';box.append(cell)}
 else if(r.sprite&&typeof r.sprite==='object'){let sprite=element('div','sprite');let sp=r.sprite;sprite.style.backgroundImage='url("'+sp.url+'")';if(sp.size)sprite.style.backgroundSize=sp.size;if(sp.position)sprite.style.backgroundPosition=sp.position;box.append(sprite)}
 else{let s=element('div','template-fallback','EDITABLE DESIGN');box.append(s)}
 }else if(r.kind==='motion'){let s=element('strong','',r.title);s.dataset.effect=r.id;box.append(s);box.setAttribute('aria-label','Motion preset: open editor for full animation preview')}
 else if(r.kind==='grade'){let colors=r.colors||[];if(/^#[0-9a-f]{3,6}$/i.test(colors[0]))box.style.setProperty('--a',colors[0]);if(/^#[0-9a-f]{3,6}$/i.test(colors[1]))box.style.setProperty('--b',colors[1]);box.append(element('span','','ILLUSTRATIVE SWATCH'))}
 else{box.textContent='Aa';box.style.fontFamily='"'+(r.font||r.id||r.name)+'",sans-serif';}
 return box}
function render(){const q=query.trim().toLowerCase();const matched=resources.filter(r=>(kind==='all'||r.kind===kind)&&(category==='all'||r.cat===category)&&(!q||[r.title,r.cat,r.description,r.id,r.slug].join(' ').toLowerCase().includes(q)));const pages=Math.max(1,Math.ceil(matched.length/pageSize));page=Math.min(page,pages-1);const list=matched.slice(page*pageSize,(page+1)*pageSize);$('grid').replaceChildren();for(let i=0;i<list.length;i++){let r=list[i],a=element('a','resource');a.href=r.link;a.style.setProperty('--stagger',Math.min(i,8)*.035+'s');a.append(preview(r));let meta=element('div','meta');meta.append(element('span','kind',labels[r.kind]+' / '+r.cat),element('h3','',r.title),element('p','desc',r.description),element('span','open',r.kind==='grade'?'Open in Grade Studio':'Open in Motion Studio'));a.append(meta);$('grid').append(a)}$('empty').hidden=!!matched.length;$('results').textContent=matched.length+' resources'+(matched.length?' · '+(page*pageSize+1)+'–'+Math.min((page+1)*pageSize,matched.length):'');$('page').textContent=(page+1)+' / '+pages;$('prev').disabled=page===0;$('next').disabled=page===pages-1;}
$('search').oninput=e=>{query=e.target.value;page=0;render()};$('category').onchange=e=>{category=e.target.value;page=0;render()};
for(const t of document.querySelectorAll('[data-kind]'))t.onclick=()=>{kind=t.dataset.kind;document.querySelectorAll('[data-kind]').forEach(b=>b.setAttribute('aria-selected',String(b===t)));page=0;categories();render()};
$('reset').onclick=()=>{kind='all';query='';$('search').value='';page=0;document.querySelectorAll('[data-kind]').forEach(b=>b.setAttribute('aria-selected',String(b.dataset.kind==='all')));categories();render()};
const jump=()=>document.getElementById('browse').scrollIntoView({behavior:matchMedia('(prefers-reduced-motion: reduce)').matches?'instant':'smooth'});
$('prev').onclick=()=>{page=Math.max(0,page-1);render();jump()};$('next').onclick=()=>{page++;render();jump()};categories();render();
})();
