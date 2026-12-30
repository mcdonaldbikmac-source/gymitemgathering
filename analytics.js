// One GA4 destination. Enhanced measurement owns page views and generic outbound clicks.
;(()=>{
 if(location.origin!=='https://rocketboybelly.com')return
 const id='G-XZP4E3SKXY', key='jbb.analytics.v1'
 const get=id=>document.getElementById(id)
 const panel=get('stats-choice'),settings=get('stats-settings')
 if(!panel||!settings)return
 // Keep the entry restriction across pushState, late consent and back navigation.
 const skipDocument=[...new URLSearchParams(location.search).keys()].some(k=>/^(q|s|search|query|keyword|term|search_term|utm_term)$/i.test(k))
 const read=()=>{try{return localStorage.getItem(key)}catch{return null}}
 let started=false,allowed=false
 function gtag(){window.dataLayer.push(arguments)}
 function apply(value){
   allowed=value==='yes'
   panel.hidden=allowed||value==='no'
   settings.hidden=false
   settings.setAttribute('aria-expanded',String(!panel.hidden))
   if(!allowed){
     if(started){
       window['ga-disable-'+id]=true
       for(const name of ['_ga','_ga_'+id.slice(2)]){
         for(const domain of ['','; Domain=rocketboybelly.com']){
           document.cookie=name+'=; Max-Age=0; Path=/'+domain
         }
       }
       location.reload()
     }
     return
   }
   if(started||skipDocument)return
   started=true
   window.dataLayer=window.dataLayer||[]
   gtag('consent','default',{analytics_storage:'granted',ad_storage:'denied',ad_user_data:'denied',ad_personalization:'denied'})
   gtag('js',new Date())
   const config={allow_google_signals:false,allow_ad_personalization_signals:false}
   if(document.referrer){
     const ref=new URL(document.referrer)
     config.page_referrer=ref.origin+(ref.origin===location.origin?ref.pathname:'/')
   }
   gtag('config',id,config)
   const script=document.createElement('script')
   script.async=true
   script.src='https://www.googletagmanager.com/gtag/js?id='+id
   document.head.append(script)
 }
 function choose(value){
   try{localStorage.setItem(key,value)}catch{}
   apply(value)
 }
 get('stats-yes').onclick=()=>choose('yes')
 get('stats-no').onclick=()=>choose('no')
 settings.onclick=()=>{
   panel.hidden=false
   settings.setAttribute('aria-expanded','true')
   panel.scrollIntoView({block:'center'})
   get('stats-no').focus({preventScroll:true})
 }
 window.addEventListener('storage',e=>{if(e.key===key||e.key===null)apply(read())})
 window.addEventListener('pageshow',e=>{if(e.persisted)apply(read())})
 function track(e){
   if(!allowed||!started||!e.isTrusted||e.defaultPrevented||e.type==='auxclick'&&e.button!==1)return
   const a=e.target.closest('a')
   if(!a)return
   if(a.matches('a[rel~="sponsored"]')&&a.hostname==='link.coupang.com'){
     const gear=a.closest('article')?.dataset.id
     if(gear&&a.dataset.placement&&a.dataset.option)
       gtag('event','coupang_click',{gear_id:gear,button_position:a.dataset.placement,gear_option:a.dataset.option})
     return
   }
   const blog=a.closest('article.packing')
   if(blog&&a.origin===location.origin&&/^\/gear\/[a-z0-9]+\/$/.test(a.pathname)){
     gtag('event','blog_to_gear',{article_id:blog.dataset.id.replace(/^post_/,''),gear_id:a.pathname.split('/')[2]})
   }
 }
 // Run before the article navigation handler takes over the link.
 document.addEventListener('click',track,true)
 document.addEventListener('auxclick',track,true)
 document.addEventListener('change',e=>{
   if(!allowed||!started||!e.isTrusted||!e.target.matches('.search input')||!e.target.value.trim())return
   const count=selector=>document.querySelectorAll(selector).length
   gtag('event','catalog_search',{gear_count:count('.card:not([hidden])'),article_count:count('.matches a:not([hidden])')})
 })
 apply(read())
})()
