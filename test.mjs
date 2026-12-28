import assert from 'node:assert/strict'
import {execFileSync} from 'node:child_process'
import {createServer} from 'node:http'
import {tmpdir} from 'node:os'
import {join} from 'node:path'
import {pathToFileURL,fileURLToPath} from 'node:url'
import {readFileSync as read, cpSync, mkdtempSync,rmSync,readdirSync} from 'node:fs'
import {gzipSync} from 'node:zlib'
process.chdir(fileURLToPath(new URL('.',import.meta.url)))
const tmp=mkdtempSync(join(tmpdir(),'jbbtest'))
const items=JSON.parse(read('products.json'))
const url='https://fitness.example'
const html=path=>read(join(tmp,'dist',path),'utf8')
const run=(env={},args=[])=>execFileSync(process.execPath,['build.mjs',...args],{cwd:tmp,env,stdio:'pipe'})
let server
try{
 for(const file of ['build.mjs','serve.mjs','assets','vercel.json','client.js','products.json','style.css'])cpSync(file,join(tmp,file),{recursive:true})
 run({SITE_URL:url,VERCEL_ENV:'preview'})
 for(const p of ['',...items.map(x=>'gear/'+x.slug+'/')])assert(html(p+'index.html').includes('noindex'))
 assert(!html('sitemap.xml').includes(url))
 run({SITE_URL:url,VERCEL_ENV:'production',NAVER_SITE_VERIFICATION:'example'})
 const allAssets=readdirSync(join(tmp,'dist/assets'))
 let total=0
 for(const name of allAssets){
   assert.match(name,/\.[a-f0-9]{14}\./)
   const bytes=read(join(tmp,'dist/assets',name))
   total+=name.endsWith('webp')?bytes.length:gzipSync(bytes).length
 }
 assert(total+gzipSync(html('index.html')).length<170000,'첫 화면 용량 예산 초과')
 console.log('첫 화면 상한 추정값',total+gzipSync(html('index.html')).length,'바이트, 기본 아이콘 별도')
 const routes=['/',...items.map(x=>'/gear/'+x.slug+'/')]
 const titles=new Set(),videoIds=new Set(),descriptions=new Set()
 let moments=0
 assert.equal((html('sitemap.xml').match(/<loc>/g)||[]).length,routes.length)
 assert.equal(new Set(items.map(p=>p.slug)).size,items.length)
 for(const [i,path] of routes.entries()){
   const page=html(path+'index.html')
   const visible=page.split('<template')[0]
   const schema=JSON.parse(page.split('<script type="application/ld+json">')[1].split('</script>')[0])
   assert.equal(schema['@graph'][0]['@type'],i?'Article':'Organization')
   assert(!page.includes('noindex')&&page.includes('naver-site-verification'))
   assert(page.includes('rel="canonical" href="'+url+path+'"'))
   assert(html('sitemap.xml').includes('<loc>'+url+path+'</loc>'))
   assert.equal((page.match(/rel="canonical"/g)||[]).length,1)
   assert(page.includes('property="og:url" content="'+url+path+'"'))
   descriptions.add(page.match(/<meta name="description" content="([^"]+)"/)[1])
   titles.add(page.match(/<title>(.+?)<\/title>/)[1])
   if(!i){
     assert.equal((visible.match(/class="card"/g)||[]).length,items.length)
     assert(!visible.includes('class="shop"'))
     assert.equal(schema['@graph'][2].itemListElement.length,items.length)
     assert(!/<article|class="lead"|class="source"|class="calc"|class="films"|class="hero"|굳이 살까/.test(visible))
     for(const item of items){
       assert(visible.includes('href="/gear/'+item.slug+'/"'))
       assert(!visible.includes(item.summary))

       assert(visible.includes('<span>'+item.activity+' '))
       assert(visible.includes('data-filters="'+[...item.groups,...item.moves].join('|')+'"'))
       for(const name of [...item.groups,...item.moves])assert(visible.includes('data-filter="'+name+'"'))
       for(const name of item.moves)assert(visible.includes('<option>'+name+'</option>'))
     }
   }
   if(i){
     assert(!visible.includes('class="card"'))
     assert(visible.includes('class="back"'))
     assert.equal((visible.match(/<article /g)||[]).length,1)
     const p=items[i-1]
     assert(visible.includes('<h1>'+p.title+'</h1>'))
     assert(visible.includes('<title>'+p.title+' | 장비빨</title>'))
     assert(visible.includes('<p class="lead">'+p.summary+'</p>'))
     assert(visible.includes('alt="'+p.alt+'"'))
     assert(visible.includes('name="description" content="'+p.description+'"'))
     assert(visible.includes('property="og:description" content="'+p.description+'"'))
     assert(visible.includes('href="'+p.reference.replaceAll('&','&amp;')+'"'))
     assert.equal(new URL(p.reference).protocol,'https:')
     assert(visible.includes(p.option)&&visible.includes(p.note))
     const intro=visible.split('<div class="portrait">')[1].split('<div class="story">')[0]
     assert(intro.indexOf(p.option)>=0&&intro.indexOf(p.option)<intro.indexOf('class="shop"'))
     assert(intro.includes('<span>제품 구경하기</span>'))
     assert(intro.includes('class="shop" href="'+p.url.replaceAll('&','&amp;')+'" target="_blank" rel="noopener noreferrer"'))
     assert.equal((intro.match(/<a /g)||[]).length,p.other?2:1)
     if(p.other)assert(intro.includes(p.other.url.replaceAll('&','&amp;'))&&intro.includes('블랙 650ml'))
     assert(visible.split('id="product"')[1].includes('href="'+p.url.replaceAll('&','&amp;')+'"'))
     assert(visible.includes(p.check))
     if(p.extra)assert(visible.includes('class="supplement" href="https://www.youtube.com/'+p.videos[p.extra[1]][2]+'"'))
     for(const [q,a] of [...p.choices,...p.criteria])assert(visible.includes(q)&&visible.includes(a))
     const meta=schema['@graph'][0]
     assert.equal(meta.mainEntityOfPage,url+path)
     assert.equal(meta.headline,p.title)
     assert.equal(meta.description,p.description)
     assert.equal(meta.about.name,p.product)
     assert.equal(meta.dateModified,p.checked)
     assert.equal(schema['@graph'][1].itemListElement[1].item,url+path)
     const scenes=Array.from(visible.matchAll(/class="moment" href="([^"]+)"/g),m=>m[1].replaceAll('&amp;','&'))
     assert.deepEqual(scenes,p.chapters.map(([seconds])=>'https://www.youtube.com/'+p.videos[0][2]+'&t='+seconds+'s'))
     assert.equal(scenes.length,p.videos.length?3:0)
     moments+=scenes.length
     const embedded=html('index.html').split('<template id="'+p.slug+'">')[1]
     if(embedded)assert.equal(embedded.split('</template>')[0].trim(),visible.split('<main class="wrap">')[1].split('</main>')[0].trim())
     assert(gzipSync(page).length<13000,'상세 HTML 용량 초과')
     assert(visible.includes(p.title)&&visible.includes(p.summary)&&visible.includes(p.product))
     assert(visible.includes(p.url.replaceAll('&','&amp;')))
     const linked=Array.from(visible.matchAll(/<a href="https:\/\/www\.youtube\.com\/((?:watch|shorts)[^"]*)"/g),m=>m[1].replaceAll('&amp;','&'))
     assert.deepEqual(linked,p.videos.map(v=>v[2]))
     assert.deepEqual(schema['@graph'][0].citation,[p.reference,...linked.map(v=>'https://www.youtube.com/'+v)])
     for(const link of linked){
       const id=link.replace(/^watch\?v=|^shorts\//,'').split('&')[0]
       assert(!videoIds.has(id),'중복 영상 '+id)
       videoIds.add(id)
     }
     for(const addr of [p.url,p.other?.url].filter(Boolean)){
       const url=new URL(addr)
       assert(visible.includes('href="'+addr.replaceAll('&','&amp;')+'"'))
       assert.equal(url.origin,'https://www.coupang.com')
       assert([...url.searchParams.keys()].every(k=>['itemId','vendorItemId'].includes(k)))
     }
     assert(visible.includes('href="/gear/'+p.related+'/"'))
     assert.equal(visible.includes('id="videos"'),!!p.videos.length)
   }
   assert.equal((visible.match(/<h1[ >]/g)||[]).length,1)
   for(const match of page.matchAll(/(?:src|href)="(\/assets\/[^"]+)"/g)) assert(allAssets.includes(match[1].slice(8)))
   assert(!/(?:src="https?:|<iframe|<video|<audio|link\.coupang\.com|COUPANG_|\/Users\/|localhost|mmUggAODa44|XWm1WBPB7cA|OWZQXxe_Moo)/.test(page))
 }
 assert.equal(titles.size,routes.length)
 assert.equal(descriptions.size,routes.length)
 console.log(routes.length,'개 고유 주소와 검색 설명, 장면',moments,'개 확인')
 console.log(items.length,'개 제품, 고유 영상',videoIds.size,'편 검사 완료')
 assert(!/\b(fetch|XMLHttpRequest|WebSocket|setInterval|sendBeacon)\b/.test(html('assets/'+allAssets.find(x=>x.endsWith('.js')))))
 assert(!/@import|url\(/.test(html('assets/'+allAssets.find(x=>x.endsWith('.css')))))
 const {handler}=await import(pathToFileURL(join(tmp,'serve.mjs')))
 server=createServer(handler)
 await new Promise(done=>server.listen(0,'127.0.0.1',done))
 const get=(path,headers)=>fetch('http://127.0.0.1:'+server.address().port+path,{headers})
 let first=0
 for(const path of [...routes,...allAssets.map(x=>'/assets/'+x),'/favicon.ico','/sitemap.xml','/robots.txt']){
   const res=await get(path)
   assert.equal(res.status,200)
   if(path==='/'||path.startsWith('/assets/')||path==='/favicon.ico')first+=Number(res.headers.get('content-length'))
   assert(res.headers.get('cache-control').includes(path.startsWith('/assets/')?'immutable':'must-revalidate'))
   await res.arrayBuffer()
   const next=await get(path,{'if-none-match':res.headers.get('etag')})
   assert.equal(next.status,304)
   assert.equal((await next.arrayBuffer()).byteLength,0)
 }
 console.log('첫 방문 본문 합계',first,'바이트, 아이콘 포함. 변경 없는 재검증 응답 본문 0바이트')
 assert.equal((await get('/not_here/')).status,404)
 run({VERCEL_PROJECT_PRODUCTION_URL:'fitness.example',VERCEL_ENV:'production'})
 assert(html('robots.txt').includes(url+'/sitemap.xml'))
 assert.throws(()=>run({SITE_URL:url,WEB_OFFERS:'{"ankle":{}}'}))
 run()
 for(const p of ['',...items.map(x=>'gear/'+x.slug+'/')])assert(html(p+'index.html').includes('noindex'))
 run({},['--preview'])
 const preview=read(join(tmp,'preview.html'),'utf8')
 assert(!preview.includes('/assets/'))
 assert(preview.includes('data:image/webp;base64,'))
 console.log('모든 검사 통과')
}finally{
 server?.close()
 rmSync(tmp,{recursive:true,force:true})
}
