import './test-signals.mjs'
import {runInNewContext} from 'node:vm'
import assert from 'node:assert/strict'
import {execFileSync} from 'node:child_process'
import {createServer} from 'node:http'
import {tmpdir} from 'node:os'
import {join} from 'node:path'
import {pathToFileURL,fileURLToPath} from 'node:url'
import {readFileSync as read, writeFileSync as write, cpSync, mkdtempSync,rmSync,readdirSync} from 'node:fs'
import {gzipSync} from 'node:zlib'
process.chdir(fileURLToPath(new URL('.',import.meta.url)))
const tmp=mkdtempSync(join(tmpdir(),'jbbtest'))
const items=JSON.parse(read('products.json'))
const offers=JSON.parse(read('offers.json'))
const disclosure='이 포스팅은 쿠팡 파트너스 활동의 일환으로, 이에 따른 일정액의 수수료를 제공받습니다.'
const url='https://fitness.example'
const html=path=>read(join(tmp,'dist',path),'utf8')
const run=(env={},args=[])=>execFileSync(process.execPath,['build.mjs',...args],{cwd:tmp,env,stdio:'pipe'})
let server
try{
 for(const file of ['blog.mjs','posts','reading.js','packing.json','packing.css','build.mjs','serve.mjs','tools.js','signals.js','tools.css','guides.json','measurements.json','editorial.mjs','editorial.json','assets','vercel.json','search.js','client.js','products.json','offers.json','style.css'])cpSync(file,join(tmp,file),{recursive:true})
 run({SITE_URL:url,VERCEL_ENV:'preview'})
 for(const p of ['',...items.map(x=>'gear/'+x.slug+'/')])assert(html(p+'index.html').includes('noindex'))
 assert(!html('sitemap.xml').includes(url))
 assert(html('blog/packing/index.html').includes('noindex'))
 const guides=JSON.parse(read('guides.json')), pending=items.filter(p=>!JSON.parse(read('editorial.json'))[p.slug])
 if(pending.length){
   assert.throws(()=>run({SITE_URL:url}),/미발행/)
   for(const p of pending)assert(!html('gear/'+p.slug+'/index.html').includes('첫 발행'))
   execFileSync(process.execPath,['editorial.mjs','--publish',...pending.map(p=>p.slug)],{cwd:tmp})
 }
 const dates=JSON.parse(read(join(tmp,'editorial.json')))
 run({SITE_URL:url,VERCEL_ENV:'production',NAVER_SITE_VERIFICATION:'example'})
 const allAssets=readdirSync(join(tmp,'dist/assets'))
 const photos=allAssets.filter(name=>name.includes('Photo.'))
 const drawingOnly=p=>p.imageMode==='illustration'
 for(const item of items)assert.equal(Boolean(item.photoAlt),!drawingOnly(item))
 assert.equal(photos.length,items.filter(p=>!drawingOnly(p)).length)
 const photoSizes=photos.map(name=>read(join(tmp,'dist/assets',name)).length)
 assert(Math.max(...photoSizes)<60000)
 console.log(photos.length,'개 선택 로드 사진, 최대',Math.max(...photoSizes),'바이트')
 for(const route of ['',...items.map(p=>'gear/'+p.slug+'/')]){
   assert.doesNotMatch(html(route+'index.html'),/(?:src|srcset|href)="[^"]*Photo\./)
 }
 const blog='blog/packing/index.html'
 const slugs=['curl','beginner','packing','shared','homegym','shaker','hipthrust','pullup','roller','straps']
 const blogRoutes=['/blog/',...slugs.map(s=>'/blog/'+s+'/')]
 const hub=html('blog/index.html')
 assert.equal((hub.match(/class="browse"/g)||[]).length,slugs.length)
 assert(hub.includes('장비빨 블로그')&&hub.includes('질문 '+slugs.length*5+'개'))
 const sheet=allAssets.find(name=>name.startsWith('packing.')&&name.endsWith('.css'))
 assert(sheet&&html(blog).includes('/assets/'+sheet)&&!html('index.html').includes(sheet))
 // Count only resources referenced by active markup, excluding inert templates, hover photos and social metadata.
 const initial=new Set([...html('index.html').replace(/<template [^>]*>[\s\S]*?<\/template>/g,'').matchAll(/(?:src|href)="\/assets\/([^"]+)"/g)].map(m=>m[1]))
 assert([...initial].some(s=>s.startsWith('client.')))
 let total=0
 for(const name of allAssets){
   assert.match(name,/\.[a-f0-9]{14}\./)
   const bytes=read(join(tmp,'dist/assets',name))
   if(!initial.has(name))continue
   total+=name.endsWith('webp')?bytes.length:gzipSync(bytes).length
 }
 assert(total+gzipSync(html('index.html')).length<170000,'첫 화면 용량 예산 초과')
 console.log('첫 화면 상한 추정값',total+gzipSync(html('index.html')).length,'바이트, 기본 아이콘 별도')
 const routes=['/',...items.map(x=>'/gear/'+x.slug+'/')]
 const ankleVideos=[
   ['본편','케이블 킥백, 앵클 스트랩 하나면 충분할까?','watch?v=mmUggAODa44'],
   ['쇼츠','한 발씩 킥백하는데 발목 띠는 왜 두 개?','shorts/XWm1WBPB7cA'],
   ['쇼츠','공용 앵클 스트랩이 있는데 왜 따로 살까?','shorts/OWZQXxe_Moo']
 ]
 const ankle=items.find(p=>p.slug==='ankle')
 assert.equal(ankle?.episode,9)
 assert.deepEqual(ankle.videos,ankleVideos)
 // 9화 본편 v6 자막 14번, 11번, 17번을 구매 가이드 문단 순서로 연결한다.
 assert.deepEqual(ankle.chapters.map(([seconds])=>seconds),[44,33,54])
 function checkAnkle(article){
   const films=article.split('id="videos"')[1].split('</section>')[0]
   for(const [type,title,video] of ankleVideos){
     const link=films.split('href="https://www.youtube.com/'+video+'"')
     assert.equal(link.length,2,'9화 영상 연결 누락 또는 중복 '+video)
     assert(link[1].split('</a>')[0].includes('<b>'+type+'</b><span>'+title+'</span>'))
   }
   const scenes=Array.from(article.matchAll(/class="moment" href="([^"]+)"/g),m=>m[1])
   assert.deepEqual(scenes,[44,33,54].map(t=>'https://www.youtube.com/watch?v=mmUggAODa44&amp;t='+t+'s'))
 }
 function checkHeadings(page){
   assert.equal((page.match(/<h1\b/gi)||[]).length,1,'전체 HTML의 H1 개수')
   assert.equal((page.match(/<\/h1>/gi)||[]).length,1)
   assert.equal((page.split('<template')[0].match(/<h1\b/gi)||[]).length,1)
   for(const block of page.matchAll(/<template [^>]*>([\s\S]*?)<\/template>/g)){
     assert.equal((block[1].match(/<div data-page-heading\b/g)||[]).length,1)
     assert.doesNotMatch(block[1],/<h1\b/i)
   }
 }
 const titles=new Set(),videoIds=new Set(),descriptions=new Set()
 let moments=0
 assert.equal((html('sitemap.xml').match(/<loc>/g)||[]).length,routes.length+blogRoutes.length)
 assert(!html('sitemap.xml').includes('Photo.')&&html('sitemap.xml').includes('<image:loc>'))
 assert.equal((hub.match(/class="guide-group"/g)||[]).length,3)
 assert(html('gear/bag/index.html').includes('href="/blog/packing/#faq4"'))
 const paths=[...routes,...blogRoutes]
 const rendered=new Map(paths.map(path=>[path,html(path.slice(1)+'index.html').split('<template')[0]]))
 const incoming=new Set()
 let internal=0
 for(const [path,markup] of rendered){
   for(const [,href] of markup.matchAll(/<a [^>]*href="([^"]+)"/g)){
     const dest=new URL(href,url+path)
     if(dest.origin!==new URL(url).origin)continue
     const target=rendered.get(dest.pathname)
     assert(target,path+' → '+href)
     if(dest.hash)assert(target.includes('id="'+dest.hash.slice(1)+'"'),path+' → '+href)
     if(path!==dest.pathname)incoming.add(dest.pathname)
     internal++
   }
 }
 assert.equal(incoming.size,paths.length)
 for(const pattern of [/<title>(.+?)<\/title>/,/<meta name="description" content="([^"]+)"/]){
   assert.equal(new Set([...rendered.values()].map(page=>page.match(pattern)[1])).size,paths.length)
 }
 console.log('내부 링크와 문답 위치',internal,'건, 제목과 설명',paths.length,'개 중복 없음')
 const bandPage=html('blog/pullup/index.html')
 assert(bandPage.includes('t=26s')&&bandPage.indexOf('t=26s')<bandPage.indexOf('href="/gear/pullup/"'))
 const story=html(blog), copy=JSON.parse(read('packing.json'))
 checkHeadings(story)
 assert.equal(copy.sections.length,5)
 assert(story.includes('rel="canonical" href="'+url+'/blog/packing/"')&&!story.includes('noindex'))
 assert(html('sitemap.xml').includes('<loc>'+url+'/blog/packing/</loc>'))
 assert(story.includes(disclosure)&&!story.includes('link.coupang.com'))
 const post=JSON.parse(story.split('type="application/ld+json">')[1].split('</script>')[0])
 assert.equal(post['@type'],'BlogPosting')
 assert.equal(post.headline,copy.title)
 assert.equal(post.dateCreated,copy.written)
 assert.equal(post.datePublished,copy.published)
 assert.equal(post.author.name,copy.by)
 assert(story.includes('<time datetime="'+(copy.published||copy.written)+'">'))
 assert(story.split('class="columns"')[0].includes(copy.answer))
 assert.equal(copy.jumps.length,5)
 assert.equal(copy.cards.length,3)
 assert.equal(copy.scale[2],'약 51cm')
 assert.equal(copy.scale[3],'40cm')
 assert(html('assets/'+sheet).includes('calc(100% * 40 / 51)'))
 assert(!html('assets/'+sheet).includes('aside{display:none'))
 assert.equal((story.match(/class="refnote"/g)||[]).length,3)
 assert.equal((story.split('class="itinerary"')[1].match(/data-jump href="#faq/g)||[]).length,5)
 const cards=story.split('class="quick"')[1].split('class="closeup"')[0]
 assert.equal((cards.match(/data-nav/g)||[]).length,3)
 assert(!cards.includes('#faq'))
 assert(story.includes('href="/gear/pad/#tool"')&&html('gear/pad/index.html').includes('id="tool"'))
 assert(story.includes('href="/blog/shaker/"')&&story.includes(JSON.parse(read('posts/shaker.json')).title))
 assert(story.includes(copy.calculation)&&post.url===url+'/blog/packing/')
 assert.equal(post.mainEntityOfPage,post.url)
 assert.equal(post.description,copy.description)
 assert.equal(post.citation.length,6)
 assert.deepEqual(copy.sizes.map(r=>[r.size,r.capacity,r.dimensions]),[['XS','25L','38 × 25.4 × 25.4'],['S','41L','51 × 28 × 28']])
 for(const row of copy.sizes){
   assert(post.citation.includes(row.url)&&new URL(row.url).hostname==='www.nike.com')
   assert(story.split('id="faq4"')[1].split('</section>')[0].includes(row.dimensions))
 }
 for(const match of story.matchAll(/(?:src|href)="(\/assets\/[^"]+)"/g))assert(allAssets.includes(match[1].slice(8)))
 for(const dest of story.matchAll(/href="(\/gear\/\w+\/)(?:#tool)?"/g))assert(routes.includes(dest[1]))
 for(const text of [...copy.cards,...copy.tips,...copy.scale,copy.scaleNote])assert(story.includes(text))
 assert(html('index.html').indexOf('href="/blog/packing/"')<html('index.html').indexOf('class="card"'))
 for(const [i,s] of copy.sections.entries()){
   for(const text of [s.q,s.a,copy.jumps[i],'href="#faq'+i+'"','id="faq'+i+'"'])assert(story.includes(text))
   const section=story.split('id="faq'+i+'"')[1].split('</section>')[0]
   assert(section.replace(/<[^>]+>/g,'').includes(s.body))
   if(s.slug){
     const dest='href="/gear/'+s.slug+'/"'
     const product=items.find(p=>p.slug===s.slug)
     assert(cards.includes(dest)&&section.includes(dest+'>'+s.link+'</a>'))
     assert.equal(story.split(dest).length-1,2)
     assert(section.includes('href="'+product.reference+'"')&&section.includes(copy.materials[i]))
     assert(post.citation.includes(product.reference))
    }else if(i===4){
     assert.deepEqual([...section.matchAll(/<a href="([^"]+)"/g)].map(m=>m[1]),copy.sizes.map(row=>row.url))
   }else assert(!section.includes('<a '))
 }
 for(const path of ['index.html','gear/bag/index.html','gear/pouch/index.html'])assert(html(path).split('<template')[0].includes('href="/blog/packing/"'))
 assert(story.includes(items.find(p=>p.slug==='pouch').videos[0][2]+'&amp;t=65s'))
 const seenQuestions=new Set()
 for(const path of blogRoutes){
   const page=html(path+'index.html')
   checkHeadings(page)
   assert(page.includes('href="/blog/"')&&page.includes('href="/"'))
   assert(!page.includes('link.coupang.com')&&!page.includes('noindex'))
   assert(page.includes('rel="canonical" href="'+url+path+'"')&&html('sitemap.xml').includes('<loc>'+url+path+'</loc>'))
   const ld=JSON.parse(page.split('type="application/ld+json">')[1].split('</script>')[0])
   assert.equal(ld.url,url+path)
   if(path==='/blog/'){assert.equal(ld.mainEntity.itemListElement.length,slugs.length);continue}
   assert(hub.includes('href="'+path+'"')&&html('index.html').split('<template')[0].includes('href="'+path+'"'))
   const slug=path.split('/')[2], c=slug==='packing'?copy:JSON.parse(read('posts/'+slug+'.json'))
   assert.equal(ld.headline,c.title)
   assert.equal(ld.dateCreated,c.written)
   assert.equal(ld.description,c.description)
   assert.equal(ld['@type'],'BlogPosting')
   const independent=slug==='straps'
   assert.equal(page.split(disclosure).length,independent?1:2)
   assert.equal(c.sections.length,5)
   assert(page.includes('class="next-guide" data-nav href="/blog/')&&!page.includes('class="next-guide" data-nav href="'+path+'"'))
   assert.equal(ld.dateModified,c.modified)
   assert.equal(ld.datePublished,c.published)
   assert(html('sitemap.xml').includes('<loc>'+url+path+'</loc><lastmod>'+(c.modified||c.published||c.written)+'</lastmod>'))
   if(slug==='straps'){
     assert(!page.includes('class="quick"')&&!page.includes('link.coupang.com')&&ld.citation.length===5)
     assert(c.sections.every(s=>s.source&&ld.citation.includes(s.source[1])))
     assert(page.includes('href="/blog/pullup/"'))
   }else if(slug==='roller'){
     assert(page.includes('class="quick"')&&!page.includes('link.coupang.com')&&ld.citation.length===5)
     assert.equal((page.match(/<meter /g)||[]).length,7)
     const endView=page.split('id="faq1"')[1].split('</section>')[0]
     assert(endView.includes('class="roller-ends"')&&endView.includes('href="/blog/packing/#faq4"'))
     assert.deepEqual([...endView.matchAll(/<circle cx="80" cy="80" r="([.0-9]+)"/g)].map(m=>Number(m[1])),[47.5,75])
     for(const t of ['지름 9.5cm','지름 15cm','5.5cm','피치코랄','STANDARD HYROX'])assert(endView.includes(t))
     for(const i of [1,3])assert(page.split('id="faq4"')[1].split('</section>')[0].includes('data-jump href="#faq'+i+'"'))
     assert(!page.includes('coupang.com')&&page.includes('href="/gear/roller/">멜킨 미니 폼롤러</a>'))
     const roller=items.find(p=>p.slug==='roller')
     assert.equal(roller.episode,13)
     assert.equal(roller.videos[0][2],'watch?v=LAnfliyEuQg')
     assert.deepEqual(roller.chapters.map(row=>row[0]),[74,102,49])
     assert(endView.includes('href="https://www.youtube.com/watch?v=LAnfliyEuQg&amp;t=102s"'))
     const product=html('gear/roller/index.html').split('<template')[0]
     assert(product.includes('href="/blog/roller/#faq1"')&&product.includes('리뉴얼 전후 상품'))
     assert(product.includes('class="unit">9.5cm</span>')&&!product.includes('data-photo='))
   }else assert(page.indexOf('id="faq4"')<page.indexOf('class="quick"'))
   for(const [i,label] of c.shortcuts||[]){
     assert(c.sections[i]&&page.split('class="kit"')[0].includes('href="#faq'+i+'">'+label))
   }
   assert(page.includes('class="cover"')&&page.includes(c.lead)&&page.includes(c.answer))
   for(const [i,s] of c.sections.entries()){
     assert(!seenQuestions.has(s.q))
     seenQuestions.add(s.q)
     assert(page.includes('href="#faq'+i+'"'))
     const section=page.split('id="faq'+i+'"')[1].split('</section>')[0].replace(/<[^>]*>/g,'')
     for(const t of [s.q,s.a,s.body])assert(section.includes(t))
     if(s.slug){
       assert(page.includes('href="/gear/'+s.slug+'/">'+s.link+'</a>'))
       assert(ld.citation.includes(items.find(p=>p.slug===s.slug).reference))
     }
   }
   if(slug==='pullup'){
     const table=page.split('id="faq3"')[1].split('</section>')[0]
     assert(table.includes('<caption>풀업밴드 색상과 폭 비교</caption>')&&table.includes(c.bandNote))
     assert.deepEqual(c.bands.map(x=>[x.color,x.level,x.width]),[['초록','3번','약 28.7mm'],['초록','4번','약 44.5mm'],['마젠타와 퍼플','4단계','28mm']])
     for(const b of c.bands)assert(ld.citation.includes(b.url)&&[b.model,b.color,b.level,b.width,b.inch].every(x=>table.includes(x)))
     assert(page.includes('href="/blog/straps/#faq1"')&&page.includes('href="#faq3">색상과 폭 비교'))
   }
   for(const ref of ld.citation)assert(page.includes('href="'+ref.replaceAll('&','&amp;')+'"'))
   assert.equal(ld.citation.filter(x=>x.includes('youtube.com/watch?')).length,independent?0:1)
 }
 assert.equal(seenQuestions.size,slugs.length*5)
 console.log('블로그 목록과 글',slugs.length,'편, 문답',seenQuestions.size,'개, 대표 주소, 출처와 영상 연결 확인')
 const nav=html('index.html').split('class="guide-links"')[1].split('</nav>')[0]
 assert(nav.includes('href="/blog/pullup/">풀업밴드 사용법'))
 assert(html('blog/pullup/index.html').split('id="faq2"')[1].split('</section>')[0].includes('보조 강도'))
 for(const slug of ['packing','beginner','roller'])assert(nav.includes('href="/blog/'+slug+'/"'))
 assert(html('gear/armblaster/index.html').split('<template')[0].includes('href="/blog/curl/"'))
 assert(html('blog/curl/index.html').includes('href="/gear/armblaster/"'))
 for(const [path,term] of [['gear/bag','나이키 더플백'],['blog/packing','헬스가방'],['blog/curl','덤벨 컬'],['blog/pullup','풀업밴드']]){
   assert(html(path+'/index.html').includes('<title>'+term))
 }
 assert.equal(new Set(items.map(p=>p.slug)).size,items.length)
 for(const [i,path] of routes.entries()){
   const page=html(path+'index.html')
   checkHeadings(page)
   const visible=page.split('<template')[0]
   assert(visible.includes('data-tab="blog"')&&visible.includes('href="/blog/"'))
   if(i)assert(visible.includes('class="resume"')&&visible.includes('class="journal"'))
   assert.doesNotMatch(page,/>\s*EP\.\s*\d+/i,'목록과 상세 이미지에 회차 번호가 표시됨')
   const schema=JSON.parse(page.split('<script type="application/ld+json">')[1].split('</script>')[0])
   assert.equal(schema['@graph'][0]['@type'],i?'Article':'Organization')
   assert(!page.includes('noindex')&&page.includes('naver-site-verification'))
   assert(page.includes('rel="canonical" href="'+url+path+'"'))
   assert(html('sitemap.xml').includes('<loc>'+url+path+'</loc>'))
   const key=i?items[i-1].slug:'home'
   assert(html('sitemap.xml').includes('<loc>'+url+path+'</loc><lastmod>'+dates[key].dateModified+'</lastmod>'))
   const state=JSON.parse(page.split('id="routes" type="application/json">')[1].split('</script>')[0]).find(x=>x.slug===(i?key:''))
   assert.equal(state.dates.dateModified,dates[key].dateModified)
   assert.equal(state.dates.datePublished,dates[key].datePublished)
   assert.equal((page.match(/rel="canonical"/g)||[]).length,1)
   assert(page.includes('property="og:url" content="'+url+path+'"'))
   descriptions.add(page.match(/<meta name="description" content="([^"]+)"/)[1])
   titles.add(page.match(/<title>(.+?)<\/title>/)[1])
   if(!i){
     assert(visible.includes('placeholder="장비와 블로그 검색"'))
     assert(visible.includes('aria-label="장비와 블로그 검색"'))
     assert.equal((visible.match(/class="card"/g)||[]).length,items.length)
     const terms=runInNewContext(read('search.js','utf8')+';catalogTerms')
     const searches = [
       ["헬스용품",...items.map(p=>p.slug)],["헬스가방 추천","bag"],["헬스 가방추천","bag"],
       ["풀업밴드 추천","pullup","powerband"],["풀업밴드추천","pullup","powerband"],
       ["헬스용품 풀업 밴드 고르는 법","pullup","powerband"],["헬스 스트랩 추천"],["없는상품 추천"],
       ["운동가방","bag"],["운동 가방","bag"],["나이키 더플백 XS"],["나이키더플백XS"],["나이키 더플백 S","bag"],["나이키더플백","bag"],["운동가방 신발칸","bag"],["덤벨컬","armblaster"],
       ["헬스스트랩"],["프로틴쉐이커","shaker"],
       ["미니 폼롤러","roller"],["멜킨폼롤러","roller"],["피치코랄 30cm","roller"],
       ["폼롤러 15cm"],["폼롤러 90cm"],["블랙롤"],["EPP 폼롤러"],
       ["풀업밴드 색상과 강도", "powerband"],
       ["턱걸이 보조밴드 발걸이", "pullup"],
       ["킥백 스트랩 한 개와 두 개", "ankle"],
       ["힙쓰러스트 바패드 40cm", "pad"],
       ["프로스택 수납통", "shaker"],
       ["크림 오브 라이스 50g 기준 회분", "rice"],
       ["신발칸 헬스가방", "bag"],
       ["자석 물통 파우치", "pouch"],
       ["바벨 락조 50mm", "collar"],
       ["드롭핀 9.5mm 호환", "droppin"],
       ["밴드 턱걸이", "powerband", "pullup"],
       ["크림오브라이스", "rice"],
       ["자석 파우치", "pouch"],
       ["풀업밴드 사용법", "powerband", "pullup"]
     ]
     const index=new Map(Array.from(visible.matchAll(/data-slug="([^"]+)"[^>]* data-search="([^"]*)"/g),
       ([,slug,s])=>[slug,s.normalize('NFC').toLowerCase().replace(/\s/g,'')]))
     for(const [query,...targets] of searches){
       const words=terms(query)
       const found=[...index.keys()].filter(slug=>words.every(word=>index.get(slug).includes(word)))
       assert.deepEqual(found.sort(),targets.sort(),query)
     }
     const articles=[...visible.matchAll(/data-words="([^"]+)" data-gear="[^"]*" href="([^"]+)">([^<]+)/g)]
     assert.equal(articles.length,slugs.length)
     for(const [query,path] of [['헬스가방 추천','packing'],['풀업밴드 추천','pullup'],['헬스용품',''],['25L','packing'],['나이키 더플백 XS','packing'],['나이키더플백XS','packing'],['풀업밴드 사용법','pullup'],['헬스 스트랩','straps'],['랫풀다운 스트랩','straps'],['헬스스트랩 추천','straps'],['초록색 풀업밴드','pullup'],['폼롤러 사이즈','roller'],['미니폼롤러','roller'],['멜킨 폼 롤러 30cm','roller'],['피치코랄 9.5cm','roller'],['블랙롤 15cm','roller'],['EPP 폼 롤러','roller']]){
       const hits=articles.filter(([,tags,,title])=>terms(query).every(w=>(tags+title).toLowerCase().replace(/\s/g,'').includes(w)))
       assert(path?hits.some(m=>m[2]==='/blog/'+path+'/'):hits.length===slugs.length,query)
     }
     assert(!visible.includes('class="shop"'))
     assert.equal(schema['@graph'][2].itemListElement.length,items.length)
     assert(!/<article|class="lead"|class="source"|class="calc"|class="films"|class="hero"|굳이 살까/.test(visible))
     for(const item of items){
       assert(visible.split('data-slug="'+item.slug+'"')[1].split('</a>')[0].includes('<p>'+item.question+'</p>'))
       const photo=photos.find(name=>name.startsWith(item.slug+'Photo.'))
       if(drawingOnly(item)){
         assert(!photo&&!visible.split('data-slug="'+item.slug+'"')[1].split('</a>')[0].includes('data-hover='))
       }else{
         assert(photo&&visible.split('data-slug="'+item.slug+'"')[1].split('</a>')[0].includes('data-hover="/assets/'+photo+'"'))
         assert(html('gear/'+item.slug+'/index.html').includes('data-photo="/assets/'+photo+'"'))
       }
       const card=visible.split('data-slug="'+item.slug+'"')[1].split('>')[0]
       assert(card.includes(item.episode+'화 EP.'+String(item.episode).padStart(2,'0')),'회차 검색어 누락')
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
     const description=guides[p.slug].description||p.description
     if(p===ankle)checkAnkle(visible)
     assert(visible.includes('<h1>'+p.title+'</h1>'))
     assert(visible.includes('<title>'+guides[p.slug].title+' | 장비빨</title>'))
     assert(visible.includes('<p class="lead">'+p.summary+'</p>'))
     const order=['class="ad"','<h1','class="lead"','class="portrait"','class="shop"','class="story"'].map(x=>visible.indexOf(x))
     assert(order.every((x,i)=>x>=0&&(!i||order[i-1]<x)),p.slug+' '+order)
     assert(visible.includes('alt="'+p.alt+'"'))
     assert(visible.includes('name="description" content="'+description+'"'))
     assert(visible.includes('property="og:description" content="'+description+'"'))
     assert(visible.includes('href="'+p.reference.replaceAll('&','&amp;')+'"'))
     assert.equal(new URL(p.reference).protocol,'https:')
     const unitText=t=>t.replaceAll('<span class="unit">9.5cm</span>','9.5cm')
     assert(unitText(visible).includes(p.option)&&visible.includes(p.note))
     const intro=unitText(visible.split('<div class="portrait">')[1].split('<div class="story">')[0])
     assert(intro.includes('data-category="'+p.category+'"'))
     if(p.optionNotice)assert(intro.includes(p.optionNotice)&&intro.indexOf(p.optionNotice)<intro.indexOf('class="shop"'))
     if(drawingOnly(p)){
       assert(!/data-view=|data-photo=|class="cutout"/.test(intro))
       assert(intro.includes('alt="'+p.alt+'"'))
     }else{
       assert(intro.includes('data-view="drawing" aria-pressed="true"'))
       assert(intro.includes('data-view="photo" aria-pressed="false"'))
       assert(intro.includes('data-photo="/assets/'+p.slug+'Photo.'))
       assert(intro.includes(p.photoAlt))
       assert(intro.indexOf('alt="'+p.alt+'"')<intro.indexOf('data-photo='))
     }
     assert(intro.indexOf(p.option)>=0&&intro.indexOf(p.option)<intro.indexOf('class="shop"'))
     assert(intro.includes('<span>제품 구경하기</span>'))
     const keys=p.other?[p.slug,'shakerBlack']:[p.slug]
     const expected=keys.map(key=>offers[key].shortenUrl)
     const bottom=visible.split('id="product"')[1].split('</div>\n <section')[0]
     assert.equal(visible.split(disclosure).length,3)
     assert(visible.indexOf(disclosure)<visible.indexOf('class="shop"'))
     assert(intro.includes('class="shop" href="'+expected[0]+'"'))
     assert.equal((intro.match(/<a /g)||[]).length,expected.length)
     if(p.other)assert(intro.includes('블랙 650ml'))
     for(const part of [intro,bottom]){
       const links=Array.from(part.matchAll(/href="(https:\/\/link\.coupang\.com\/a\/[A-Za-z0-9]+)" target="_blank" rel="sponsored noopener noreferrer"/g),m=>m[1])
       assert.deepEqual(links,expected)
     }
     assert.equal((visible.match(/link\.coupang\.com/g)||[]).length,2*keys.length)
     assert(!visible.includes('상품 링크 확인 중'))
     assert(visible.includes(p.check))
     if(p.extra)assert(visible.includes('class="supplement" href="https://www.youtube.com/'+p.videos[p.extra[1]][2]+'"'))
     for(const [q,a] of [...p.choices,...p.criteria])assert(visible.includes(q)&&unitText(visible).includes(a))
     const meta=schema['@graph'][0]
     assert.equal(meta.mainEntityOfPage,url+path)
     assert.equal(meta.headline,p.title)
     assert.equal(meta.description,description)
     assert.equal(meta.about.name,p.product)
     assert.equal(meta.dateModified,dates[p.slug].dateModified)
     assert.equal(meta.datePublished,dates[p.slug].datePublished)
     assert(visible.includes('datetime="'+p.checked+'"'))
     assert(visible.includes('첫 발행'))
     assert.equal((visible.match(/data-nosnippet/g)||[]).length,2)
     const guide=guides[p.slug]
     const criteria=visible.split('<div class="criteria">')[1].split('</section>')
     assert.equal((visible.match(/class="supplement"/g)||[]).length,guide.shorts.length)
     for(const [i,j] of guide.shorts)assert(criteria[i].includes('class="supplement" href="https://www.youtube.com/'+p.videos[j][2]+'"'))
     assert.equal(visible.includes('id="tool"'),!!guide.example||p.slug==='ankle')
     if(guide.example)assert(visible.includes(guide.example))
     assert.equal(visible.includes('class="measured"'),!!JSON.parse(read('measurements.json'))[p.slug])
     assert(visible.includes('href="/gear/'+guide.more[0]+'/"'))
     const related=visible.split('<nav class="also"')[1].split('</nav>')[0]
     const cards=[...related.matchAll(/<a class="related" data-nav href="\/gear\/(\w+)\/">([\s\S]*?)<\/a>/g)]
     assert.deepEqual(cards.map(m=>m[1]),[p.related,guide.more[0],...guide.food&&items.some(x=>x.slug===guide.food[0])?[guide.food[0]]:[]])
     for(const [,slug,card] of cards){
       const target=items.find(x=>x.slug===slug)
       const src=html('index.html').split('data-slug="'+slug+'"')[1].split('</a>')[0].match(/<img [^>]*src="([^"]+)"/)[1]
       assert(card.includes('src="'+src+'" alt="'+target.name+'"'))
       assert(card.indexOf('<img')<card.indexOf('<strong>'))
       assert.equal(card.replace(/<[^>]*>/g,'').trim(),target.question)
     }
     assert.equal(schema['@graph'][1].itemListElement[1].item,url+path)
     const scenes=Array.from(visible.matchAll(/class="moment" href="([^"]+)"/g),m=>m[1].replaceAll('&amp;','&'))
     assert.deepEqual(scenes,p.chapters.map(([seconds])=>'https://www.youtube.com/'+p.videos[0][2]+'&t='+seconds+'s'))
     assert.equal(scenes.length,p.videos.length?3:0)
     moments+=scenes.length
     const embedded=html('index.html').split('<template id="'+p.slug+'">')[1]
     if(embedded)assert.equal(embedded.split('</template>')[0].trim().replace('<div data-page-heading>'+p.title+'</div>','<h1>'+p.title+'</h1>'),visible.split('<main class="wrap">')[1].split('</main>')[0].trim())
     assert(page.includes('<div data-page-heading id="catalog-title" tabindex="-1"><span>오늘은</span> <em>무슨 운동</em> 해?</div>'))
     assert(gzipSync(page).length<13000,'상세 HTML 용량 초과')
     assert(visible.includes(p.title)&&visible.includes(p.summary)&&visible.includes(p.product))
     const linked=Array.from(visible.matchAll(/<a href="https:\/\/www\.youtube\.com\/((?:watch|shorts)[^"]*)"/g),m=>m[1].replaceAll('&amp;','&'))
     assert.deepEqual(linked,p.videos.map(v=>v[2]))
     assert.deepEqual(schema['@graph'][0].citation,[p.reference,...linked.map(v=>'https://www.youtube.com/'+v)])
     for(const link of linked){
       const id=link.replace(/^watch\?v=|^shorts\//,'').split('&')[0]
       assert(!videoIds.has(id),'중복 영상 '+id)
       videoIds.add(id)
     }
     for(const [j,addr] of [p.url,p.other?.url].filter(Boolean).entries()){
       const url=new URL(addr)
       assert.equal(offers[keys[j]].originalUrl,addr)
       assert.equal(offers[keys[j]].subId,'jangbippalTV')
       assert.equal(url.origin,'https://www.coupang.com')
       assert([...url.searchParams.keys()].every(k=>['itemId','vendorItemId'].includes(k)))
     }
     assert(visible.includes('href="/gear/'+p.related+'/"'))
     assert.equal(visible.includes('id="videos"'),!!p.videos.length)
   }
   assert.equal((visible.match(/<h1[ >]/g)||[]).length,1)
   for(const match of page.matchAll(/(?:src|href)="(\/assets\/[^"]+)"/g)) assert(allAssets.includes(match[1].slice(8)))
   assert(!/(?:src="https?:|<iframe|<video|<audio|www\.coupang\.com|COUPANG_|\/Users\/|localhost)/.test(page))
 }
 for(const start of items){
   const seen=new Set([start.slug])
   for(const slug of seen){
     const page=html('gear/'+slug+'/index.html').split('<nav class="also"')[1].split('</nav>')[0]
     const out=[...page.matchAll(/href="\/gear\/(\w+)\/"/g)].map(m=>m[1])
     assert(out.length>=2&&!out.includes(slug)&&out.length===new Set(out).size)
     for(const dest of out)seen.add(dest)
   }
   assert.equal(seen.size,items.length)
 }
 assert.equal(titles.size,routes.length)
 assert.equal(descriptions.size,routes.length)
 console.log(routes.length,'개 고유 주소와 검색 설명, 장면',moments,'개 확인')
 console.log(items.length,'개 제품, 고유 영상',videoIds.size,'편 검사 완료')
 for(const script of allAssets.filter(x=>x.endsWith('.js')))assert(!/\b(fetch|XMLHttpRequest|WebSocket|setInterval|sendBeacon)\b/.test(html('assets/'+script)))
 for(const css of allAssets.filter(x=>x.endsWith('.css')))assert(!/@import|url\(/.test(html('assets/'+css)))
 const {handler}=await import(pathToFileURL(join(tmp,'serve.mjs')))
 server=createServer(handler)
 await new Promise(done=>server.listen(0,'127.0.0.1',done))
 const get=(path,headers)=>fetch('http://127.0.0.1:'+server.address().port+path,{headers})
 let first=0
 for(const path of [...routes,...blogRoutes,...allAssets.map(x=>'/assets/'+x),'/favicon.ico','/sitemap.xml','/robots.txt']){
   const res=await get(path)
   assert.equal(res.status,200)
   if(path==='/'||path.startsWith('/assets/')&&initial.has(path.slice(8))||path==='/favicon.ico')first+=Number(res.headers.get('content-length'))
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
 const host='https://rocketboybelly.com'
 for(const mode of ['preview','production']){
   run({SITE_URL:host,VERCEL_ENV:mode})
   assert(!readdirSync(join(tmp,'dist','assets')).some(x=>x.startsWith('analytics.')))
   assert.doesNotMatch(read(join(tmp,'vercel.json'),'utf8'),/googletagmanager|google-analytics|analytics[.]google/i)
   for(const path of [...routes,...blogRoutes]){
     const page=html(path+'index.html')
     assert.doesNotMatch(page,/stats-(?:choice|settings|yes|no)|방문 분석 설정|Google 애널리틱스|\/assets\/analytics\.|googletagmanager|google-analytics|G-XZP4E3SKXY/i)
     if(!path.startsWith('/gear/'))continue
     const main=page.split('<template')[0]
     for(const pos of ['top','bottom']){
       const variants=path==='/gear/shaker/'?['raspberry','black']:['standard']
       for(const variant of variants)assert.equal(main.split('data-placement="'+pos+'" data-option="'+variant+'"').length,2)
     }
   }
 }
 console.log('운영',routes.length+blogRoutes.length,'개 경로와 미리보기 분리,',Object.keys(offers).length,'개 옵션 상하단 측정 구분 확인')
 const saveOffers=value=>write(join(tmp,'offers.json'),JSON.stringify(value))
 for(const patch of [{subId:'default'},{originalUrl:offers.pad.originalUrl},{shortenUrl:offers.ankle.originalUrl},{shortenUrl:offers.pad.shortenUrl},{shortenUrl:offers.ankle.shortenUrl+'?other=1'}]){
   saveOffers({...offers,ankle:{...offers.ankle,...patch}})
   assert.throws(()=>run(),/상품별 제휴 링크 확인 필요/)
 }
 const {shakerBlack,...partial}=offers
 saveOffers(partial)
 run()
 const partialPage=html('gear/shaker/index.html')
 assert(!partialPage.includes('www.coupang.com') && !partialPage.includes(shakerBlack.shortenUrl))
 assert.equal((partialPage.match(/상품 링크 확인 중/g)||[]).length,2)
 assert(partialPage.includes(offers.shaker.shortenUrl))
 assert.throws(()=>run({SITE_URL:url,VERCEL_ENV:'production'}),/누락/)
 saveOffers(offers)
 console.log(Object.keys(offers).length,'개 옵션 상하단 제휴 링크와 오류 차단 확인')
 run()
 for(const p of ['',...items.map(x=>'gear/'+x.slug+'/')])assert(html(p+'index.html').includes('noindex'))
 run({},['--preview'])
 const preview=read(join(tmp,'preview.html'),'utf8')
 checkHeadings(preview)
 assert(preview.includes('href="#pad/tool"')&&preview.includes('href="#shaker"'))
 for(const slug of slugs){
   const id=slug==='packing'?slug:'post_'+slug
   assert(preview.includes('<template id="'+id+'">')&&preview.includes('href="#'+id+'"'))
 }
 assert(preview.includes('href="#post_pullup"'))
 assert(preview.includes('href="#packing"')&&preview.includes('<template id="packing">'))
 checkAnkle(preview.split('<template id="ankle">')[1].split('</template>')[0])
 assert(!preview.includes('/assets/'))
 assert(!preview.includes('www.coupang.com'))
 for(const offer of Object.values(offers))assert(preview.includes(offer.shortenUrl))
 assert(preview.includes('data:image/webp;base64,'))
 const set=(f,d)=>write(join(tmp,f+'.json'),JSON.stringify(d))
 const before=read(join(tmp,'editorial.json'),'utf8')
 set('products',items.map(p=>({...p,checked:'2025-01-01'})))
 run({SITE_URL:url})
 assert.equal(read(join(tmp,'editorial.json'),'utf8'),before)
 assert(html('gear/pad/index.html').includes('dateModified":"'+dates.pad.dateModified))
 set('guides',{...guides,pad:{...guides.pad,title:'제목 변경 검사'}})
 assert.throws(()=>run(),/본문 변경일/)
 set('guides',{...guides,pad:{...guides.pad,shorts:[[1,1],[1,1]]}})
 assert.throws(()=>run(),/문단별 쇼츠/)
 set('guides',guides)
 set('measurements',{pad:{date:'2026-12-28',option:'다른 옵션'}})
 assert.throws(()=>run(),/실측 근거/)
 console.log('문단별 쇼츠와 제품 간 이동, 날짜 분리와 실측 오류 차단 통과')
 console.log('모든 검사 통과')
}finally{
 server?.close()
 rmSync(tmp,{recursive:true,force:true})
}
