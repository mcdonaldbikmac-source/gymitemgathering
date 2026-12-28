// Document-local events only. No identifiers, storage, network or raw query text.
;(()=>{
 const params=new URLSearchParams(location.search)
 const card=document.querySelector('article[data-id]')
 const entry=card?.dataset.id
 const listing=[...document.querySelectorAll('template')].map(t=>t.content.querySelector('.card[data-slug="'+entry+'"]')).find(Boolean)
 const campaign=listing?'jbb'+listing.dataset.episode.padStart(3,'0'):''
 const tagged=campaign&&params.get('utm_source')==='youtube'&&params.get('utm_medium')==='video'&&params.get('utm_campaign')===campaign
 const clicked=new Set()
 function signal(event,slug){
   window.dispatchEvent(new CustomEvent('jangbippal',{detail:{event,slug,campaign:tagged&&entry===slug?campaign:null}}))
 }
 if(tagged)signal('video_entry',entry)
 function track(e){
   if(!e.isTrusted||e.defaultPrevented||e.type==='auxclick'&&e.button!==1)return
   const shop=e.target.closest('a[rel~="sponsored"]')
   const slug=shop?.closest('article')?.dataset.id
   if(!slug||clicked.has(slug))return
   clicked.add(slug)
   signal('first_shop_click',slug)
 }
 document.addEventListener('click',track)
 document.addEventListener('auxclick',track)
})()
