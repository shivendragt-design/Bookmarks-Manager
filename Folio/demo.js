const [heading,desc,view,art,preview,theme,add,save,saveForm,notice]="heading desc view art preview theme add save saveForm notice".split(" ").map(id=>document.getElementById(id))
const $=s=>document.querySelector(s), each=(n,fn)=>Array.from({length:n},(_,i)=>fn(i)).join('')
const svg=(h,b,c)=>`<svg aria-hidden="true" viewBox="0 0 320 ${h}" style="background:${b}" xmlns="http://www.w3.org/2000/svg">${c}</svg>`
const txt=(x,y,size,t,c,w=560)=>`<text x="${x}" y="${y}" font-size="${size}" font-weight="${w}" fill="${c}" letter-spacing="-.045em">${t}</text>`
const artSet=[
['Orbit study','Motion',svg(375,'#171616',each(32,i=>`<ellipse cx="160" cy="184" rx="136" ry="49" transform="rotate(${i*5.625} 160 184)" stroke="hsl(${15+i},100%,${54+i}%)" stroke-width="2" fill="none"/>`)+txt(15,355,14,'Orbital studies                                         01','#fff'))],
['Form & field','Print',svg(244,'#e7e6de',txt(14,83,88,'Forma®','#161715',720)+each(14,i=>`<path d="M${16+i*21} 106 l18 0 -42 114 h-18z" fill="#2547ee"/>`))],
['Alpine','Illustration',svg(322,'#ffd799','<circle cx="203" cy="115" r="64" fill="#ff531d"/>'+each(16,i=>`<path fill="hsl(${195+i*2},36%,${61-i*3}%)" d="M0 ${130+i*12} Q70 ${65+i*19} 160 ${165+i*10} T320 ${111+i*13} V330 H0Z"/>`)+txt(16,300,16,'Mt. Kiso    35° N','#fff'))],
['Switch states','Interface',svg(245,'#e6e6e8',each(2,i=>`<rect x="100" y="${50+i*80}" width="120" height="66" rx="33" fill="${i?'#252629':'#c1c1c4'}"/><circle cx="${133+i*54}" cy="${83+i*80}" r="28" fill="${i?'#d5fe54':'#fff'}"/>`))],
['Edition 08','Print',svg(400,'#fe532b',txt(9,77,84,'Index','#181817',700)+txt(18,108,16,'Catalogue of objects     2026','#181817')+txt(0,371,252,'08','#181817',680))],
['Ripple','Motion',svg(270,'#192584',each(40,i=>`<path d="M-5 ${i*5} C120 320 160 -100 325 ${90+i*5}" fill="none" stroke="#9eebfc" stroke-width="1.5"/>`))],
['Sunday sound','Interface',svg(288,'#d8c9b9','<rect x="37" y="61" width="246" height="166" rx="22" fill="#232322"/>'+txt(56,97,18,'FM   98.4','#fc9')+each(48,i=>`<rect x="${56+4.4*i}" y="122" width="2" height="${12+46*Math.sin(i*.3)**2}" fill="#ff8846"/>`)+txt(56,205,13,'RADIO                                      LIVE','#fafafa'))],
['Plum','Illustration',svg(360,'#e8d9fa',each(12,i=>`<ellipse cx="160" cy="110" rx="34" ry="73" transform="rotate(${30*i} 160 180)" fill="#502579"/>`)+'<circle cx="160" cy="180" r="48" fill="#ffb844"/>')],
['Signal','Print',svg(250,'#d9f453',txt(10,220,100,'Signal','#151714',720)+each(6,i=>`<circle cx="${35+i*50}" cy="${45+12*i}" r="24" fill="#151714"/>`))],
['Eclipse','Motion',svg(370,'#101114',each(42,i=>`<circle cx="160" cy="${152+i*1.52}" r="${135-i*2}" fill="none" stroke="#e3deca"/>`))],
['Frame','Interface',svg(270,'#f0ebdf',txt(24,60,24,'Monthly activity','#131314')+each(12,i=>`<rect x="${24+i*23}" y="${200-i*10}" width="17" height="${30+i*10}" rx="6" fill="${i===11?'#fc5b24':'#292928'}"/>`))],
['After hours','Illustration',svg(255,'#202023',each(35,i=>`<circle cx="${30+i%7*43}" cy="${40+Math.floor(i/7)*43}" r="${5+i%6*3}" fill="hsl(${220+i*4} 80% 74%)"/>`))]
]
const pages={Design:'Visual references',Skills:'Markdown files',Inbox:'Unsorted links',Foundations:'Folio 1.0',Components:'Interaction states'}
let page='Design',filter='All',reverse=false,timer
const saved={Inbox:[],Design:[],Skills:[]}
const row=(a,b,c)=>`<div class=f-row><span class=f-label>${a}</span><span class=f-meta>${b}</span><span class=f-meta>${c}</span></div>`
const section=(a,b)=>'<section><h2 class=f-heading>'+a+'</h2>'+b+'</section>'
function render(){
 heading.textContent=page;desc.textContent=pages[page]
 view.innerHTML=''
 for(const url of saved[page]||[]){const a=document.createElement('a');a.className='f-row';a.style.color='inherit';a.href=url;a.textContent=url;a.target='_blank';a.rel='noopener noreferrer';view.append(a)}
 if(page==='Design'){
 view.insertAdjacentHTML('beforeend','<div class=f-bar>'+['All','Interface','Motion','Print','Illustration'].map(f=>`<button class=f-chip aria-pressed="${f===filter}">${f}</button>`).join('')+'<button class=f-btn style="margin-left:auto" id=sort>'+ (reverse?'Oldest ↑':'Recent ↓')+'</button></div><div class=f-grid></div>')
 const paint=()=>{const list=artSet.filter(x=>filter==='All'||filter===x[1]);if(reverse)list.reverse()
 $('.f-grid').replaceChildren(...list.map(([title,type,pic])=>{const b=document.createElement('button');b.className='f-tile';b.innerHTML=pic+'<span class=f-caption>'+title+'</span>';b.onclick=()=>{$('#name').textContent=title;art.innerHTML=pic;preview.showModal()};return b}))}
 paint();document.querySelectorAll('.f-bar .f-chip').forEach(b=>b.onclick=()=>{$('.f-bar [aria-pressed=true]').setAttribute('aria-pressed',false);b.setAttribute('aria-pressed',true);filter=b.textContent;paint()})
 $('#sort').onclick=e=>{reverse=!reverse;e.currentTarget.textContent=reverse?'Oldest ↑':'Recent ↓';paint()}
 }
 if(page==='Skills')view.insertAdjacentHTML('beforeend',section('Interface',row('motion.md','Timing, easing and reduced motion','4 KB')+row('contrast.md','Checks for both themes','2 KB')+row('typography.md','Allo settings and type roles','6 KB')))
 if(page==='Inbox'&&!saved.Inbox.length)view.innerHTML=section('Inbox is empty','Save a link here to sort it later.')
 if(page==='Foundations'){
 const t=getComputedStyle(document.body)
 view.innerHTML=section('Allo Variable',['title','heading','label','body','meta'].map((k,i)=>row('<span class=f-'+k+'>Motion studies</span>',k,t.getPropertyValue('--f-'+k).trim().split(' Allo')[0])).join(''))+section('Theme roles','canvas surface soft hover line boundary ink muted focus good error'.split(' ').map(k=>row(k,t.getPropertyValue('--f-'+k),'<div class=swatch style="background:var(--f-'+k+')"></div>')).join(''))+section('Spacing',[1,2,3,4,6,8,12].map(n=>row('s'+n,n*4+' px','<div style="height:8px;background:currentColor;width:var(--f-s'+n+')"></div>')).join(''))
 }
 if(page==='Components')view.innerHTML=section('Capture','<div class=f-line><button class="f-btn f-primary" onclick="add.click()">Save a link</button><button class=f-btn onclick="document.querySelectorAll(\'.f-nav\')[2].click()">View inbox</button><button class=f-btn disabled>Saving…</button></div>')+section('Filters','<div class=f-line><button class=f-chip aria-pressed=true onclick="this.ariaPressed=this.ariaPressed!==\'true\'">Motion</button><button class=f-chip aria-pressed=false onclick="this.ariaPressed=this.ariaPressed!==\'true\'">Print</button></div>')+section('Validation','<label>Website <input class=f-field aria-invalid=true aria-describedby=err value="https:/"></label><p id=err class=f-error>Enter a complete URL.</p>')+section('Feedback','<p class=f-good>Saved to Inbox</p><p class=f-meta>Preview unavailable. Your original link is saved.</p>')
}
document.querySelectorAll('.f-nav').forEach(b=>b.onclick=()=>{$('[aria-current]').removeAttribute('aria-current');b.setAttribute('aria-current','page');page=b.textContent;render()})
theme.onchange=()=>{document.body.dataset.theme=theme.value.toLowerCase();try{localStorage.folio=theme.value}catch{}if(page==='Foundations')render()}
try{theme.value=localStorage.folio||'System'}catch{}theme.onchange()
matchMedia('(prefers-color-scheme:dark)').onchange=()=>{if(page==='Foundations')render()}
add.onclick=()=>save.showModal()
saveForm.onsubmit=e=>{e.preventDefault();const data=new FormData(saveForm),dest=data.get('dest'),url=data.get('url')
if(!saved[dest].includes(url))saved[dest].unshift(url)
save.close();saveForm.reset();render();notice.textContent='Saved to '+dest;clearTimeout(timer);timer=setTimeout(()=>notice.textContent='',2400)}
render()
