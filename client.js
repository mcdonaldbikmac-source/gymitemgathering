(()=>{
 const $=q=>document.querySelector(q)
 const all=q=>[...document.querySelectorAll(q)]
 const root=document.documentElement
 const routes=JSON.parse($('#routes').textContent)
 const offline=routes[0].href==='#home'
 const mobile=matchMedia('(max-width: 800px)')
 const slot=$('#slot'), first=$('article'), cards=all('nav a')
 const pages=new Map([[first.dataset.id,first]])
 for(const t of all('template'))pages.set(t.id,t.content.firstElementChild)
 const home=routes[1].slug
 let current=root.classList.contains('home')?'':first.dataset.id
 function heading(node,level){
   if(node.localName===level)return
   const next=document.createElement(level)
   next.className=node.className
   next.innerHTML=node.innerHTML
   node.replaceWith(next)
 }
 function show(r,scroll=true){
   const id=r.slug||home
   const page=pages.get(id)
   if(!page)return
   current=r.slug
   root.classList.toggle('home',!current)
   root.classList.toggle('detail',!!current)
   heading($('.slogan'),current?'div':'h1')
   slot.replaceChildren(page)
   heading($('.headline'),current?'h1':'h2')
   $('.balloon').textContent=r.line
   for(const a of cards){
     if(a.dataset.slug===id)a.setAttribute('aria-current',current?'page':'true')
     else a.removeAttribute('aria-current')
   }
   document.title=r.title
   for(const [query,value] of Object.entries({'[name=description]':r.description,'[property="og:description"]':r.description,'[property="og:title"]':r.title,'[property="og:url"]':r.canonical,'[property="og:image"]':r.image,'[property="og:type"]':current?'article':'website'})){
     const meta=$(query)
     if(meta)meta.content=value
   }
   const canonical=$('link[rel=canonical]')
   if(canonical)canonical.href=r.canonical
   const schema=$('script[type="application/ld+json"]')
   if(schema){
     const org={'@type':'Organization',name:'장비빨',url:routes[0].canonical,sameAs:[$('.channel').href]}
     schema.textContent=JSON.stringify({'@context':'https://schema.org','@graph':current?[
       {'@type':'Article',headline:$('.headline').textContent,description:r.description,image:r.image,author:org,inLanguage:'ko-KR',mainEntityOfPage:r.canonical,about:{'@type':'Thing',name:$('.source strong').textContent},citation:all('.films a').map(a=>a.href)},
       {'@type':'BreadcrumbList',itemListElement:[{'@type':'ListItem',position:1,name:'장비빨',item:org.url},{'@type':'ListItem',position:2,name:$('nav [aria-current] strong').textContent,item:r.canonical}]}
     ]:[org,{'@type':'WebSite',name:'장비빨',url:org.url,inLanguage:'ko-KR'},{'@type':'ItemList',itemListElement:cards.map((a,i)=>({'@type':'ListItem',position:i+1,url:a.href,name:a.dataset.name}))}]})
   }
   if(scroll){
     if(mobile.matches||!current)window.scrollTo(0,0)
     else if(page.getBoundingClientRect().top<0)page.scrollIntoView({block:'start'})
     if(!mobile.matches){
       const nav=$('aside'),card=$('nav [aria-current]')
       if(!current)nav.scrollTop=0
       else if(card.offsetTop<nav.scrollTop||card.offsetTop+card.offsetHeight>nav.scrollTop+nav.clientHeight)
         nav.scrollTop=Math.max(0,card.offsetTop-80)
     }
     if(current)page.focus({preventScroll:true})
     else $('.brand').focus({preventScroll:true})
   }
 }
 function navigate(r,replace=false){
   if(current!==r.slug)history[replace?'replaceState':'pushState'](null,'',r.href)
   show(r,!replace)
 }
 function restore(){
   const key=offline?location.hash||'#home':location.pathname
   const route=routes.find(r=>r.href===key)
   if(route){
     if(!mobile.matches && (root.classList.contains('none')||cards.find(a=>a.dataset.slug===(route.slug||home))?.hidden))reset()
     show(route,false)
   }
 }
 addEventListener('popstate',restore)

 const input=$('input')
 const filters=all('.filters button')
 const clean=s=>s.normalize('NFC').toLowerCase().replace(/\s/g,'')
 const index=cards.map(a=>clean(a.dataset.search))
 function filter(btn){
   if(btn)filters.forEach(b=>b.setAttribute('aria-pressed',b===btn))
   const cat=$('.filters [aria-pressed=true]').textContent
   const q=clean(input.value).replace(/^0?([1-9])(?:화)?$/,'$1화')
   const terms=/^0?[1-9](?:화)?$/.test(clean(input.value))?[q]:input.value.trim().split(/\s+/).map(clean)
   cards.forEach((a,i)=>a.hidden=!(cat==='전체'||cat===a.dataset.cat)||!terms.every(term=>index[i].includes(term)))
   const matches=cards.filter(a=>!a.hidden)
   $('#total').textContent=matches.length
   $('#announce').textContent=matches.length+'개 장비'
   $('#empty').hidden=!!matches.length
   $('.reset').hidden=!q&&cat==='전체'
   root.classList.toggle('none',!matches.length&&!mobile.matches)
   if(matches.length&&!mobile.matches&&$('nav [aria-current]').hidden){
     const r=routes.find(x=>x.slug===matches[0].dataset.slug)
     if(r)navigate(r,true)
     else root.classList.add('none')
   }
 }
 function reset(){input.value='';filter(filters[0])}
 filters.forEach(b=>b.onclick=()=>filter(b))
 input.oninput=()=>filter()
 $('.reset').onclick=$('#empty button').onclick=()=>{reset();input.focus()}
 document.addEventListener('click',e=>{
   const jump=e.target.closest('[data-jump]')
   if(jump&&!e.metaKey&&!e.ctrlKey&&!e.shiftKey&&!e.altKey&&e.button===0){
     e.preventDefault()
     const section=$('#slot .'+jump.dataset.jump)
     section?.focus({preventScroll:true})
     section?.scrollIntoView({block:'start'})
     return
   }
   const b=e.target.closest('[data-count]')
   if(b){
     const count=Number(b.dataset.count)
     all('[data-count]').forEach(x=>x.setAttribute('aria-pressed',x===b))
     $('.stats').dataset.level=count
     $('#wrap').textContent=count+1+'번 감기'
     $('#route').textContent=['오른발','왼발','오른발','왼발'].slice(0,count+1).join(' → ')
     $('#clip').textContent='처음 감는 횟수 포함 · 클립 이동은 둘 다 '+count+'번'
   }
   const a=e.target.closest('a[data-nav]')
   if(!a||e.metaKey||e.ctrlKey||e.altKey||e.shiftKey||e.button!==0)return
   const r=routes.find(x=>x.href===a.getAttribute('href'))
   if(!r)return
   e.preventDefault()
   if(a.classList.contains('brand')||a.classList.contains('related')){
     input.value=''
     filters.forEach((b,i)=>b.setAttribute('aria-pressed',i===0))
     cards.forEach(a=>a.hidden=false)
     $('#empty').hidden=true
     $('.reset').hidden=true
     $('#total').textContent=cards.length
   }
   root.classList.remove('none')
   navigate(r)
 })
 $('#up').onclick=e=>{e.preventDefault();window.scrollTo(0,0)}
 mobile.addEventListener('change',()=>{if(!mobile.matches)filter()})
 if(offline)restore()
 root.classList.add('enhanced')
})()
