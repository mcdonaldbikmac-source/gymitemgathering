(()=>{
 const $=q=>document.querySelector(q)
 const routes=JSON.parse($('#routes').textContent)
 const offline=routes[0].href==='#home'
 const main=$('main'), input=$('input')
 const first=main.firstElementChild
 const pages=new Map([[first.dataset.id||'',first]])
 for(const t of document.querySelectorAll('template'))pages.set(t.id==='home'?'':t.id,t.content.firstElementChild)
 const home=pages.get(''), cards=[...home.querySelectorAll('.card')]
 const hover=matchMedia('(min-width:721px) and (hover:hover) and (pointer:fine)')
 home.addEventListener('pointerover',e=>{
   if(e.pointerType!=='mouse'||!hover.matches)return
   const art=e.target.closest('.card .art')
   if(!art||art.contains(e.relatedTarget)||art.querySelector('.hover-photo'))return
   const src=offline?pages.get(art.parentElement.dataset.slug)?.querySelector('.cutout')?.dataset.photo:art.dataset.hover
   if(!src)return
   const pic=new Image()
   pic.alt=''
   pic.className='hover-photo'
   pic.onload=()=>art.classList.add('photo-ready')
   pic.onerror=()=>pic.remove()
   art.append(pic)
   pic.src=src
 })
 const buttons=[...home.querySelectorAll('[data-filter]')], select=home.querySelector('select')
 const clean=s=>s.normalize('NFC').toLowerCase().replace(/\s/g,'')
 const index=cards.map(a=>clean(a.dataset.search))
 const matches=home.querySelector('.matches')
 const articles=[...matches.querySelectorAll('a')].map(a=>({a,text:clean(a.textContent+a.dataset.words),groups:a.dataset.groups.split('|'),gear:a.dataset.gear.split(' ')}))
 let cat='전체',lastCard,homeY=0
 function filter(){
   const raw=input.value.trim()
   const episode=/^(?:ep\.?\s*)?0*([1-9]\d*)(?:화)?$/i.exec(raw)
   const byEpisode=episode&&(/[a-z화]/i.test(raw)||episode[1].length===1||cards.some(a=>a.dataset.episode===episode[1]))
   const words=catalogTerms(raw)
   let count=0
   cards.forEach((a,i)=>{
     const match=byEpisode ? a.dataset.episode===episode[1] : words.every(w=>index[i].includes(w))
     a.hidden=(cat!=='전체'&&!a.dataset.filters.split('|').includes(cat))||!match
     if(!a.hidden)count++
   })
   let hits=0
   const searching=!!raw||cat!=='전체'
   for(const {a,text,gear,groups} of articles){
     const inGroup=cat==='전체'||groups.includes(cat)||cards.some(card=>gear.includes(card.dataset.slug)&&card.dataset.filters.split('|').includes(cat))
     a.hidden=!searching||!inGroup||!!byEpisode||!words.every(w=>text.includes(w))
     if(!a.hidden)hits++
   }
   home.querySelector('.guide-links').hidden=searching
   matches.hidden=!hits
   matches.querySelector('h2 span').textContent=hits+'편'
   home.querySelector('.shelfhead h2').hidden=!!hits&&!count
   home.querySelector('#total').textContent=count
   home.querySelector('#selection').textContent=cat!=='전체'?cat:raw?'장비 검색 결과':'운동별 헬스용품'
   select.value=[...select.options].some(o=>o.value===cat)?cat:''
   home.querySelector('#announce').textContent='장비 '+count+'개, 블로그 '+hits+'편'
   home.querySelector('#empty').hidden=count+hits>0
   buttons.forEach(b=>b.setAttribute('aria-pressed',b.dataset.filter===cat))
 }
 input.oninput=filter
 buttons.forEach(b=>b.onclick=()=>{cat=cat===b.dataset.filter?'전체':b.dataset.filter;filter()})
 select.onchange=()=>{cat=select.value||'전체';filter()}
 home.querySelector('.reset').onclick=clear
 function clear(){input.value='';cat='전체';filter()}
 home.querySelector('#empty button').onclick=()=>{clear();input.focus()}
 function updateMeta(r){
   document.title=r.title
   for(const [query,value] of Object.entries({'[name=description]':r.description,'[property="og:description"]':r.description,'[property="og:title"]':r.title,'[property="og:url"]':r.canonical,'[property="og:image"]':r.image,'[property="og:image:alt"]':r.imageAlt,'[property="og:type"]':r.slug?'article':'website'})){
     const meta=$(query)
     if(meta)meta.content=value
   }
   const canonical=$('link[rel=canonical]')
   if(canonical)canonical.href=r.canonical
   const schema=$('script[type="application/ld+json"]')
   if(!schema)return
   const org={'@type':'Organization',name:'장비빨',url:routes[0].canonical,sameAs:[$('.channel').href]}
   const card=cards.find(a=>a.dataset.slug===r.slug)
   schema.textContent=JSON.stringify({'@context':'https://schema.org','@graph':card?[
     {'@type':'Article',headline:$('h1').textContent,description:r.description,image:r.image,author:org,inLanguage:'ko-KR',mainEntityOfPage:r.canonical,about:{'@type':'Thing',name:card.dataset.name},citation:[$('.reference').href,...[...document.querySelectorAll('.films a')].map(a=>a.href)],...r.dates},
     {'@type':'BreadcrumbList',itemListElement:[{'@type':'ListItem',position:1,name:'장비빨',item:org.url},{'@type':'ListItem',position:2,name:card.querySelector('strong').textContent,item:r.canonical}]}
   ]:[org,{'@type':'WebSite',name:'장비빨',url:org.url,inLanguage:'ko-KR'},{'@type':'ItemList',itemListElement:cards.map((a,i)=>({'@type':'ListItem',position:i+1,url:a.href,name:a.dataset.name}))}]})
 }
 function navState(target,fragment){
   const reading=target.matches('.packing,.library')
   document.documentElement.classList.toggle('reading',reading)
   for(const a of document.querySelectorAll('[data-tab]')){
     if(a.dataset.tab===(reading?'blog':'gear'))a.setAttribute('aria-current','true')
     else a.removeAttribute('aria-current')
   }
   const back=target.querySelector('.resume')
   if(!back)return
   const found=/^read\.(packing|post_[a-z]+)\.(picks|faq[0-4])(?:\.tool)?$/.exec(fragment)
   back.hidden=!found
   const toolBack=target.querySelector('.return-tool')
   if(toolBack)toolBack.remove()
   if(!found)return
   const [,id,pos]=found
   back.href=offline?'#'+id+'/'+pos:'/blog/'+id.replace(/^post_/,'')+'/#'+pos
   back.textContent=pos==='picks'?'읽던 글로 돌아가기':'읽던 질문 '+(Number(pos.slice(3))+1)+'로 돌아가기'
   const tool=target.querySelector('#tool')
   if(tool&&fragment.endsWith('.tool')){
     const link=back.cloneNode(true)
     link.className='return-tool'
     tool.after(link)
   }
 }
 function jumpTo(fragment){
   if(fragment.endsWith('.tool'))fragment='tool'
   if(/^(tool|product|videos|picks|faq[0-4])$/.test(fragment))go(document.getElementById(fragment))
 }
 function fragment(){return offline?location.hash.split('/')[1]||'':location.hash.slice(1)}
 function show(r){
   const target=pages.get(r.slug)
   if(!target)return
   document.documentElement.className=(r.slug?'detail':'home')+' enhanced'
   const gallery=target.querySelector('.gallery')
   if(gallery)changeView(gallery,false)
   const placeholder=target.querySelector('[data-page-heading]')
   if(placeholder){
     const heading=document.createElement('h1')
     for(const attr of placeholder.attributes)if(attr.name!=='data-page-heading')heading.setAttribute(attr.name,attr.value)
     heading.append(...placeholder.childNodes)
     placeholder.replaceWith(heading)
   }
   main.replaceChildren(target)
   window.initGearTools(main)
   navState(target,history.state?.resume||fragment())
   updateMeta(r)
   if(!r.slug)filter()
   window.scrollTo(0,r.slug?0:homeY)
   const focus=r.slug?target:lastCard&&!lastCard.hidden?lastCard:$('#catalog-title')
   focus.focus({preventScroll:true})
   jumpTo(fragment())
 }
 function restore(){
   const key=offline?location.hash.split('/')[0]||'#home':location.pathname
   const route=routes.find(r=>r.href===key)
   if(route)show(route)
 }
 addEventListener('popstate',restore)
 function changeView(g,photo){
   const image=g.querySelector('.cutout'), note=g.querySelector('.image-note')
   const display=()=>{
     g.querySelector('img').hidden=photo
     image.hidden=!photo
     g.querySelectorAll('[data-view]').forEach(b=>b.setAttribute('aria-pressed',photo===(b.dataset.view==='photo')))
     note.hidden=!(photo&&g.classList.contains('pouch'))
     note.textContent=note.hidden?'':'물병과 휴대폰은 연출용입니다'
     g.removeAttribute('aria-busy')
   }
   image.onload=image.onerror=null
   if(!photo||image.naturalWidth)return display()
   g.setAttribute('aria-busy','true')
   image.onload=display
   image.onerror=()=>{
     changeView(g,false)
     note.hidden=false
     note.textContent='사진을 불러오지 못했어요. 다시 눌러 주세요.'
   }
   image.src=image.dataset.photo
 }
 let start
 main.addEventListener('pointerdown',e=>{
   const g=e.target.closest('.gallery')
   start=e.isPrimary&&g&&!e.target.closest('button')?{g,x:e.clientX,y:e.clientY,id:e.pointerId}:null
   if(start)g.setPointerCapture(start.id)
 })
 main.addEventListener('pointercancel',()=>{start=null})
 main.addEventListener('pointerup',e=>{
   if(start&&start.id===e.pointerId){
     const dx=e.clientX-start.x
     if(Math.abs(dx)>Math.max(32,Math.abs(e.clientY-start.y)*1.4))changeView(start.g,dx<0)
     start=null
   }
 })
 main.addEventListener('keydown',e=>{
   const g=e.target.closest('.gallery')
   if(g&&['ArrowLeft','ArrowRight'].includes(e.key)){
     e.preventDefault()
     const button=g.querySelector(e.key==='ArrowRight'?'[data-view=photo]':'[data-view=drawing]')
     button.focus()
     button.click()
   }
 })
 document.addEventListener('click',e=>{
   const view=e.target.closest('[data-view]')
   if(view)return changeView(view.closest('.gallery'),view.dataset.view==='photo')
   const b=e.target.closest('[data-count]')
   if(b){
     const n=Number(b.dataset.count)
     document.querySelectorAll('[data-count]').forEach(x=>x.setAttribute('aria-pressed',x===b))
     $('.stats').dataset.level=n
     $('#wrap').textContent=n+1+'번 감기'
     $('#route').textContent=['오른발','왼발','오른발','왼발'].slice(0,n+1).join(' → ')
     $('#clip').textContent='처음 감는 횟수 포함 · 클립 이동은 둘 다 '+n+'번'
   }
   if(e.metaKey||e.ctrlKey||e.altKey||e.shiftKey||e.button!==0)return
   const jump=e.target.closest('[data-jump]')
   if(jump){
     e.preventDefault()
     const previous=fragment()
     const hash=offline?'#'+main.firstElementChild.dataset.id+'/'+jump.hash.slice(1):jump.hash
     if(location.hash!==hash)history.pushState({resume:history.state?.resume||(previous.startsWith('read.')?previous:'')},'',hash)
     go($(jump.hash))
     return
   }
   const a=e.target.closest('a[data-nav]')
   if(!a)return
   let dest=a.getAttribute('href')
   const r=routes.find(x=>x.href===(offline?dest.split('/')[0]:dest))
   if(!r||!pages.has(r.slug))return
   // A direct visit carries only its own article. Load the full catalog once on exit.
   if(first.dataset.id&&!r.slug&&!offline)return
   e.preventDefault()
   if(offline&&a.closest('.packing')&&pages.get(r.slug).querySelector('.resume')){
     const ref=a.closest('.packing').dataset.id
     const pos=a.closest('.quick,section').id
     dest=r.href+'/read.'+ref+'.'+pos+(dest.endsWith('/tool')?'.tool':'')
   }
   if(a.classList.contains('brand')){clear();lastCard=null;homeY=0}
   if(a.classList.contains('card')||a.closest('.matches')){lastCard=a;homeY=scrollY}
   if(offline&&a.closest('.packing')&&dest.includes('/read.')){
     const id=a.closest('.packing').dataset.id
     history.replaceState(null,'','#'+id+'/'+a.closest('.quick,section').id)
   }
   if(main.firstElementChild!==pages.get(r.slug))history.pushState(null,'',dest)
   show(r)
 })
 $('#up').onclick=e=>{e.preventDefault();window.scrollTo(0,0)}
 function go(section){
   if(!section)return
   section.focus({preventScroll:true})
   section.scrollIntoView({block:'start'})
 }
 window.initGearTools(main)
 document.documentElement.classList.add('enhanced')
 if(offline&&location.hash)restore()
 else {
   navState(first,history.state?.resume||fragment())
   if(fragment().endsWith('.tool'))jumpTo(fragment())
 }
 if(!offline&&!first.dataset.id)addEventListener('pageshow',()=>{if(main.firstElementChild===home)filter()})
})()
