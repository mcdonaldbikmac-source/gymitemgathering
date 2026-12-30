// Keep article context in the fragment. No tracking or persistent storage.
;(()=>{
 document.addEventListener('click',e=>{
   const a=e.target.closest('.packing a[data-nav]')
   const id=a?.closest('.packing')?.dataset.id
   if(!id||e.defaultPrevented||e.button!==0||e.metaKey||e.ctrlKey||e.shiftKey||e.altKey)return
   const target=new URL(a.href)
   if(target.origin!==location.origin||!target.pathname.startsWith('/gear/'))return
   e.preventDefault()
   const section=a.closest('.quick,section').id
   target.hash='read.'+id+'.'+section+(target.hash==='#tool'?'.tool':'')
   location.assign(target.href)
 })
})()
