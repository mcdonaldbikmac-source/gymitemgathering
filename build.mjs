import {readFileSync as read, writeFileSync as write, mkdirSync as mkdir, rmSync as remove, existsSync} from 'node:fs'
import {createHash} from 'node:crypto'
import {fileURLToPath} from 'node:url'
import {join} from 'node:path'
process.chdir(fileURLToPath(new URL('.',import.meta.url)))
import {journal} from './blog.mjs'
import {prepare} from './editorial.mjs'
const bundle={'style.css':['tools.css'],'client.js':['tools.js','signals.js','search.js']}
const text=file=>[...(bundle[file]||[]),file].map(name=>read(name,'utf8')).join(file.endsWith('.js')?'\n;':'\n')
const items = JSON.parse(text('products.json'))
const dates=prepare(items)
for(const p of items)p.description=p.guide.description||p.description
const offers=readOffers()
const preview = process.argv.includes('--preview')
const env = process.env
const origin = env.SITE_URL || (env.VERCEL_PROJECT_PRODUCTION_URL ? 'https://'+env.VERCEL_PROJECT_PRODUCTION_URL : '')
if(origin && (!origin.startsWith('https://') || new URL(origin).origin!==origin.replace(/\/$/,''))) throw Error('SITE_URL에는 HTTPS 대표 주소만 입력하세요.')
const live = !preview && !!origin && (!env.VERCEL_ENV || env.VERCEL_ENV==='production')
if(live && items.some(p=>!dates[p.slug].datePublished))throw Error('미발행 가이드가 포함되어 있습니다')
if(live && offers.size!==items.reduce((n,p)=>n+1+Number(!!p.other),0))throw Error('구매 링크 누락')
const site=live?new URL(origin).origin:''
const esc=v=>String(v).replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('"','&quot;')
const json=v=>JSON.stringify(v).replaceAll('<','\\u003c')
const out=(name,data)=>{const path=join('dist',name);mkdir(join(path,'..'),{recursive:true});write(path,data)}
if(!preview) remove('dist',{recursive:true,force:true})
const cache=new Map()
function asset(file){
  if(cache.has(file))return cache.get(file)
  const data=bundle[file]?Buffer.from(text(file)):read(file),ext=file.split('.').pop()
  const id=createHash('sha256').update(data).digest('hex').slice(0,14)
  const name='assets/'+file.split('/').pop().split('.')[0]+'.'+id+'.'+ext
  if(!preview)out(name,data)
  const url=preview?'data:image/'+(ext==='svg'?'svg+xml':ext)+';base64,'+data.toString('base64'):'/'+name
  cache.set(file,url)
  return url
}
const yt='https://www.youtube.com/'
const channel=yt+'@JangbippalTV'
const external='target="_blank" rel="noopener noreferrer"'
const paths={
 bag:'M4 7h16l1 14H3L4 7ZM8 10V6a4 4 0 0 1 8 0v4',
 grid:'M3 3h7v7H3zM14 3h7v7h-7zM3 14h7v7H3zM14 14h7v7h-7z',
 barbell:'M2 12h2m16 0h2M4 8h3v8H4zM7 5h3v14H7zM14 5h3v14h-3zM17 8h3v8h-3zM10 12h4',
 squat:'M16 4a2 2 0 1 1-4 0 2 2 0 1 1 4 0ZM12 8l-5 6 9 1-2 6h4M11 9l4 2 5-2M2 7h7M4 5v4',
 pull:'M2 3h20M5 3v5l6 5v4l-3 4M19 3v5l-6 5v4l3 4M14 8a2 2 0 1 1-4 0 2 2 0 1 1 4 0Z',
 machine:'M2 21h20M4 21V3h12v4m-4 3 4-3 4 3M4 12h5v9M9 16H4M8 3v9',
 bottle:'M5 8h14l-2 13H7zM4 5h16v3H4zM8 5V2h6v3M13 12h5M14 16h3',
 arrow:'M5 12h14m-6-6 6 6-6 6',out:'M6 18 18 6M7 6h11v11',back:'M20 12H4m6-6-6 6 6 6',
 search:'M17 10a7 7 0 1 1-14 0 7 7 0 0 1 14 0Zm-2 5 6 6',
 next:'m9 5 7 7-7 7',down:'m5 9 7 7 7-7',
 check:'m4 12 5 5L20 6',book:'M12 6C9 4 5 4 2 5v14c3-1 7-1 10 1 3-2 7-2 10-1V5c-3-1-7-1-10 1v14',
 bolt:'M14 2 4 14h7l-1 8 10-12h-7z',list:'M4 6h2m4 0h10M4 12h2m4 0h10M4 18h2m4 0h10'
}
const icon=n=>'<svg class="icon" aria-hidden="true" viewBox="0 0 24 24"><path d="'+paths[n]+'"/></svg>'
const play='<svg aria-hidden="true" width="22" height="16" viewBox="0 0 22 16"><rect width="22" height="16" rx="5" fill="#ed3434"/><path d="M9 4.5v7L15 8Z" fill="white"/></svg>'
const pathFor=p=>p?'/gear/'+p.slug+'/':'/'
const href=p=>preview?'#'+(p?.slug||'home'):pathFor(p)
const thumb=p=>p.slug==='armblaster'?asset('assets/art/armblaster.svg'):asset('assets/'+p.slug+'.webp')
function illustration(p){
 const vector='assets/art/'+p.slug+'.svg'
 return existsSync(vector)?asset(vector):thumb(p)
}
const brand='<a class="brand" data-nav href="'+href()+'"><img src="'+asset('assets/mark.svg')+'" width="35" height="35" alt="">장비빨</a>'
if(!preview)out('favicon.ico',read('assets/favicon.ico'))
const homeTitle='장비빨 | 헬스용품 선택과 사용법 가이드'
const desc='헬스장 첫날 준비물부터 폼롤러 고르는 법과 풀업밴드 사용법까지 살펴보세요. 공용 장비로 충분한 경우와 따로 사면 편한 경우를 비교해요.'
const title=p=>p?p.guide.title+' | 장비빨':homeTitle
function structured(p){
  const org={'@type':'Organization',name:'장비빨',url:site+'/',sameAs:[channel]}
  const node=p?[
    {'@type':'Article',headline:p.title,description:p.description,image:site+thumb(p),author:org,inLanguage:'ko-KR',mainEntityOfPage:site+pathFor(p),about:{'@type':'Thing',name:p.product},citation:[p.reference,...p.videos.map(v=>yt+v[2])],...dates[p.slug]},
    {'@type':'BreadcrumbList',itemListElement:[{'@type':'ListItem',position:1,name:'장비빨',item:site+'/'},{'@type':'ListItem',position:2,name:p.name.replace(p.product.split(' ')[0]+' ',''),item:site+pathFor(p)}]}
  ]:[org,{'@type':'WebSite',name:'장비빨',url:site+'/',inLanguage:'ko-KR'},{'@type':'ItemList',itemListElement:items.map((x,i)=>({'@type':'ListItem',position:i+1,url:site+pathFor(x),name:x.product}))}]
  return {'@context':'https://schema.org','@graph':node}
}
const compare=p=>`<section id="tool" tabindex="-1" class="calc" aria-label="스트랩 착용 횟수 비교">
<div class="row"><strong>${esc(p.check)}</strong><div class="switch js" role="group" aria-label="발을 바꾸는 횟수">${[1,2,3].map(i=>'<button data-count="'+i+'" aria-pressed="'+(i===2)+'">'+i+'번</button>').join('')}</div></div>
<div class="stats" data-level="2" aria-live="polite">
<div><span>스트랩 1개</span><div class="bar"><i></i></div><b id="wrap">3번 감기</b></div>
<div><span>스트랩 2개</span><div class="bar"><i></i></div><b>2번 감기</b></div>
<p id="route">오른발 → 왼발 → 오른발</p><small id="clip">처음 감는 횟수 포함 · 클립 이동은 둘 다 2번</small></div></section>`
const keys=new Set()
for(const p of items){
  const url=new URL(p.url)
  const source=new URL(p.reference)
  if(!p.question?.trim()||!p.title.trim()||!p.description.trim()||!p.summary||!p.alt||!p.note||!p.context||p.criteria.length!==2||!/^\d{4}-\d{2}-\d{2}$/.test(p.checked))throw Error('구매 가이드 확인 '+p.slug)
  if(source.protocol!=='https:'||source.username||source.password||!p.referenceName)throw Error('제품 근거 확인 '+p.slug)
  if(p.slug!=='ankle'&&(!p.check||p.choices.length<2||p.choices.some(([q,a])=>!q||!a)))throw Error('선택 기준 확인 '+p.slug)
  if(p.videos.length){
    if(!/^watch\?v=[\w-]{11}$/.test(p.videos[0][2])||p.chapters.length!==3||new Set(p.chapters.map(c=>c[0])).size!==3||p.chapters.some(([n,label])=>!Number.isSafeInteger(n)||n<=0||!label))throw Error('본편 장면 확인 '+p.slug)
  }else if(p.chapters.length)throw Error('공개 본편 없는 장면 '+p.slug)
  if(!/^[a-z0-9]+$/.test(p.slug)||keys.has(p.slug)||url.origin!=='https://www.coupang.com'||!/^\/vp\/products\/\d+$/.test(url.pathname)||!url.searchParams.get('itemId')||p.videos.some(v=>! /^(?:watch\?v=[\w-]{11}(?:&t=\d+s)?|shorts\/[\w-]{11})$/.test(v[2])))throw Error(p.slug)
  if (p.other) {
    const other=new URL(p.other.url)
    if(!p.other.button || !p.other.availability || other.origin!==url.origin || other.pathname!==url.pathname || !/^\d+$/.test(other.searchParams.get('itemId')||''))throw Error('색상 옵션 주소 확인')
  }
  if(!items.some(x=>x.slug===p.related && x!==p))throw Error('관련 제품 확인')
  keys.add(p.slug)
}
const notice='이 포스팅은 쿠팡 파트너스 활동의 일환으로, 이에 따른 일정액의 수수료를 제공받습니다.'
function readOffers(){
  let rows
  try{rows=JSON.parse(text('offers.json'))}
  catch(error){
    if(error.code==='ENOENT')return new Map()
    throw error
  }
  if(!rows || typeof rows!=='object' || Array.isArray(rows))throw Error('상품 링크 목록 확인')
  const expected=new Map(items.map(p=>[p.slug,p.url]))
  const shaker=items.find(p=>p.slug==='shaker')
  if(shaker?.other)expected.set('shakerBlack',shaker.other.url)
  const links=new Map(), used=new Set()
  for(const [key,row] of Object.entries(rows)){
    const source=expected.get(key)
    if(!source || !/^https:\/\/www\.coupang\.com\/vp\/products\/\d+\?itemId=\d+(?:&vendorItemId=\d+)?$/.test(source)
      || row?.originalUrl!==source || row.subId!=='jangbippalTV'
      || typeof row.shortenUrl!=='string' || !/^https:\/\/link\.coupang\.com\/a\/[a-zA-Z0-9]+$/.test(row.shortenUrl)
      || used.has(row.shortenUrl))throw Error('상품별 제휴 링크 확인 필요 · '+key)
    used.add(row.shortenUrl)
    links.set(key,row.shortenUrl)
  }
  return links
}
const sponsored=url=>'href="'+esc(url)+'" target="_blank" rel="sponsored noopener noreferrer"'
const pending=(label='')=>'<span class="pending" role="link" aria-disabled="true">'+(label?esc(label)+' · ':'')+'상품 링크 확인 중</span>'
const maker=p=>esc(p.product.split(' ')[0])
const number=p=>String(p.episode).padStart(2,'0')
function visual(p,priority=false,detail=false){
 const color=esc(p.category)
 const drawing=`<img width="180" height="180" src="${illustration(p)}" alt="${detail?esc(p.alt):''}" ${priority?'':'loading="lazy"'}>`
 if(!detail||!p.photoAlt){
   const hover=!preview&&p.photoAlt?' data-hover="'+asset('assets/photos/'+p.slug+'Photo.webp')+'"':''
   const note=p.slug==='pouch'?'<span class="hover-note" aria-hidden="true">물병과 휴대폰은 연출용입니다</span>':''
   return `<div class="art ${p.slug}" data-category="${color}"${hover}>${drawing}${note}</div>`
 }
 return `<div class="art ${p.slug} gallery" data-category="${color}" role="group" aria-label="${esc(p.name)} 이미지">
  ${drawing}
  <img hidden class="cutout" data-photo="${asset('assets/photos/'+p.slug+'Photo.webp')}" alt="${esc(p.product+' · '+p.photoAlt)}">
  <span class="type">${color}</span>
  <div class="js views"><button type="button" data-view="drawing" aria-pressed="true">일러스트</button><button type="button" data-view="photo" aria-pressed="false">제품 사진</button></div>
  <span class="image-note" role="status" hidden></span>
 </div>`
}
const groups=[
 ['전체','grid'],['하체 운동','squat'],['등 운동','pull'],['바벨 운동','barbell'],['머신 운동','machine'],['팔 운동','grid'],['운동 전후','bottle']
]
const workouts=[...new Set(items.flatMap(p=>p.moves))]
const belongs=(p,cat)=>cat==='전체'||p.moves.includes(cat)||p.groups.includes(cat)
function filterButton(cat,symbol){
 const count=items.filter(p=>belongs(p,cat)).length
 return `<button data-filter="${esc(cat)}" aria-pressed="${cat==='전체'}">${symbol?icon(symbol):''}${esc(cat)}${symbol?'':'<small>'+count+'</small>'}</button>`
}
const scenes=`<div class="panels" aria-hidden="true"><img alt="" src="${asset('assets/cable.webp')}" width="328" height="328"><img alt="" src="${asset('assets/whistle.webp')}" width="328" height="328"><i>득근!</i></div>`
// Some crawlers count headings inside inert templates as part of the current page.
function pageHeading(content,cached,attrs=''){
 const tag=cached?'div':'h1'
 return `<${tag}${cached?' data-page-heading':''}${attrs}>${content}</${tag}>`
}
const analytics=live&&site==='https://rocketboybelly.com'
const analyticsTag=analytics?'<script defer src="'+asset('analytics.js')+'"></script>':''
const preferences=analytics?'<button id="stats-settings" hidden aria-controls="stats-choice">방문 분석 설정</button>':''
const consent=analytics?`<div class="wrap" id="stats-choice" hidden role="region" aria-label="방문 분석 설정" data-nosnippet>
 <p>장비 선택에 도움이 된 글을 알아보려고 Google 애널리틱스 쿠키로 유입 경로, 페이지 조회와 버튼 클릭을 분석해요. 거절해도 모든 기능을 쓸 수 있어요. 하단에서 언제든 바꿀 수 있어요.</p>
 <div><button id="stats-no">거절</button><button id="stats-yes">동의</button></div>
</div>`:''
function header(reading=false){
 const section=reading?'blog':'gear'
 return `<header><div class="wrap">${brand}
 <nav class="site-tabs" aria-label="사이트 메뉴">
 <a data-nav data-tab="gear" ${section==='gear'?'aria-current="true"':''} href="${href()}">장비</a>
 <a data-nav data-tab="blog" ${section==='blog'?'aria-current="true"':''} href="${preview?'#blog':'/blog/'}">블로그</a></nav>
 ${reading?'':`<label class="search js">${icon('search')}<input type="search" placeholder="장비와 블로그 검색" aria-label="장비와 블로그 검색" autocomplete="off"></label>`}
 <a class="channel" aria-label="유튜브 채널" href="${channel}" ${external}>${play}<span>유튜브 채널</span> ${icon('out')}</a></div></header>${consent}`
}
function catalog(cached=false){
 return `<section id="catalog" aria-labelledby="catalog-title">
 <div class="poster"><div class="spread"><div class="slogan"><b>장비빨 헬스용품 가이드</b>${pageHeading('<span>오늘은</span> <em>무슨 운동</em> 해?',cached,' id="catalog-title" tabindex="-1"')}</div>${scenes}</div></div>
 <div class="zones js"><div class="filters spread" role="group" aria-label="운동별 장비">${groups.map(([g,s])=>filterButton(g,s)).join('')}</div></div>
 <div class="floor">
 <aside class="js"><div class="moves" role="group" aria-label="종목과 상황으로 찾기"><h2>${icon('list')} 종목과 상황</h2>
 ${workouts.map(m=>filterButton(m)).join('')}</div>
 <button class="reset">전체 장비 보기 ${icon('back')}</button></aside>
 <div class="shelves">
 ${blog.featured}
 ${blog.results}
 <div class="shelfhead"><h2><span id="selection">운동별 헬스용품</span> <span id="total">${items.length}</span></h2>
 <label class="select js"><select aria-label="종목과 상황으로 찾기"><option value="">종목과 상황</option>${workouts.map(m=>'<option>'+esc(m)+'</option>').join('')}</select>${icon('down')}</label></div>
 <nav aria-label="장비 목록">${items.map((p,i)=>`<a class="card" data-nav href="${href(p)}" data-slug="${p.slug}" data-episode="${p.episode}" data-filters="${esc([...p.groups,...p.moves].join('|'))}" data-name="${esc(p.product)}" data-search="${esc([p.product,p.model,p.title,p.guide.title,p.question,p.keywords,p.topic,p.activity,p.category,p.option,p.name,...p.groups,...p.moves,p.episode+'화','EP.'+number(p)].join(' '))}">
 ${visual(p,i<4)}
 <div class="labels"><small>${maker(p)}</small><strong>${esc(p.name.replace(p.product.split(" ")[0]+" ",""))}</strong>
 <p>${esc(p.question)}</p>
 <span>${esc(p.activity||p.topic)} ${icon('arrow')}</span></div>
 </a>`).join('')}</nav>
 <div id="empty" hidden>검색 결과가 없어요.<button>전체 장비 보기</button></div>
 <div id="announce" class="sr" role="status"></div>
 </div></div></section>`
}
function moment(p,i){
 if(!p.chapters[i])return ''
 const [sec,label]=p.chapters[i]
 const stamp=Math.floor(sec/60)+':'+String(sec%60).padStart(2,'0')
 return `<a class="moment" href="${esc(yt+p.videos[0][2]+'&t='+sec+'s')}" ${external}>${play}<b>본편 ${stamp}</b><span>${esc(label)}</span>${icon('out')}</a>`
}
function shortFor(p,i){
 const match=p.guide.shorts.find(([index])=>index===i)
 if(!match)return ''
 const [type,label,path]=p.videos[match[1]]
 if(!path.startsWith('shorts/'))throw Error('쇼츠 연결 확인')
 return `<a class="supplement" href="${esc(yt+path)}" ${external}>${play}<b>${esc(type)}</b><span>${esc(label)}</span>${icon('out')}</a>`
}
function choice(p){
 if(p.slug==='ankle')return compare(p)
 return `<section class="choice"><h2>${icon('bolt')}${esc(p.check)}</h2>${p.choices.map(([label,value])=>`<details name="choice-${p.slug}"><summary>${esc(label)}${icon('down')}</summary><p>${esc(value)}</p></details>`).join('')}</section>`
}
function measurement(p){
 const m=p.guide.measurement
 if(!m)return ''
 return `<section class="measured"><h2>직접 잰 ${esc(m.metric)}</h2><strong>${m.values.map(n=>n+' '+esc(m.unit)).join(' · ')}</strong><p>${esc(m.option)} ㅣ ${esc(m.instrument)} ㅣ ${esc(m.conditions)}</p><p>${esc(m.limits)} <time datetime="${m.date}">${m.date.replaceAll('-','.')}</time> 측정</p></section>`
}
function article(p,cached=false){
 const {datePublished:pub,dateModified:mod}=dates[p.slug]
 const tool=p.guide.example
 const more=[p.related,...p.guide.links.map(([slug])=>slug)].map(slug=>{
   const item=items.find(x=>x.slug===slug)
   return `<a class="related" data-nav href="${href(item)}"><div class="art ${item.slug}" data-category="${esc(item.category)}"><img width="180" height="180" loading="lazy" src="${illustration(item)}" alt="${esc(item.name)}"></div><strong>${esc(item.question)}</strong></a>`
 }).join('')
 const offer=offers.get(p.slug)
 const other=p.slug==='shaker' && p.other && offers.get('shakerBlack')
 const aff=offer || other
 const variant=bottom=>other
   ? `<a${bottom?' class="other"':''} ${sponsored(other)} data-placement="${bottom?'bottom':'top'}" data-option="black">${esc(bottom?p.other.label:p.other.button)} ${icon('out')}</a>`
   : pending(p.other.label)
 return `<article tabindex="-1" data-id="${p.slug}">
 <div class="trail"><a class="back" data-nav href="${href()}">${icon('back')} 장비 목록</a>
 <a class="resume" data-nav hidden></a></div>
 ${aff?'<div class="ad" data-nosnippet>'+notice+'</div>':''}
 <div class="product">
 <div class="guide-intro">
 <div class="byline"><span class="topic">${esc(p.activity)}</span>장비빨 구매 가이드</div>
 ${pageHeading(esc(p.title),cached)}
 <p class="lead">${esc(p.summary)}</p>
 </div>
 <div class="portrait">
 ${visual(p,true,true)}
 <div class="caption"><b>${esc(p.product)}</b><small>${esc(p.option)}</small>${p.optionNotice?'<small class="optionNotice">'+esc(p.optionNotice)+'</small>':''}</div>
 <div class="purchase">
 ${offer?`<a class="shop" ${sponsored(offer)} data-placement="top" data-option="${p.other?'raspberry':'standard'}" aria-label="제품 구경하기 · ${esc(p.product)} ${esc(p.option)} · 쿠팡 새 탭">${icon('bag')}<span>제품 구경하기</span><small>쿠팡 ${icon('out')}</small></a>`:pending()}
 ${p.other?'<div class="variant"><small>'+esc(p.other.availability)+'</small>'+variant(false)+'</div>':''}
 </div></div>
 <div class="story">
 <div class="jumps">${p.slug==='bag'?`<a data-nav href="${preview?'#packing/faq4':'/blog/packing/#faq4'}">${icon('book')} XS와 S 비교</a>`:''}${tool||p.slug==='ankle'?'<a class="js" href="#tool" data-jump="tool">'+icon('bolt')+(p.slug==='ankle'?'횟수 비교':'직접 계산')+'</a>':''}<a href="#product" data-jump="source">${icon('down')} 제품과 옵션</a>${p.videos.length?'<a href="#videos" data-jump="films">'+play+(p.videos.length>1?' 본편과 쇼츠':' 본편 보기')+'</a>':''}</div>
 ${tool?`<div id="tool" class="decision-tools" tabindex="-1" data-tool="${p.slug}"><p>${esc(tool)}</p></div>`:''}
 ${choice(p)}
 ${measurement(p)}
 <div class="criteria">${p.criteria.map(([a,b],i)=>'<section><h2>'+icon('check')+esc(a)+'</h2><p>'+esc(b)+'</p>'+moment(p,i)+shortFor(p,i)+'</section>').join('')}</div>
 <div class="tip"><img src="${asset('assets/coach.webp')}" width="62" height="62" alt="" loading="lazy"><div><b>조교의 한마디</b><p>${esc(p.note)}</p>${moment(p,2)}</div></div>
 <div class="source" id="product" tabindex="-1"><div><strong>${esc(p.product)}</strong><small>${esc(p.option)}${p.model?' · '+esc(p.model):''}</small>${p.difference?'<p class="option">'+esc(p.difference)+'</p>':''}</div>
 ${aff?'<span data-nosnippet>'+notice+'</span>':''}
 ${offer?`<a ${sponsored(offer)} data-placement="bottom" data-option="${p.other?'raspberry':'standard'}">${p.other?'라즈베리 상품 정보':'쿠팡에서 구성 확인하기'} ${icon('out')}</a>`:pending(p.other?'라즈베리':'')}
 ${p.other?variant(true):''}</div>
 ${p.videos.length?'<section class="films" id="videos" tabindex="-1"><h2>'+play+' 영상으로 보기</h2>'+p.videos.map(([type,label,url])=>'<a href="'+esc(yt+url)+'" '+external+'><b>'+esc(type)+'</b><span>'+esc(label)+'</span>'+icon('out')+'</a>').join('')+'</section>':''}
 <section class="evidence"><h2>확인한 자료</h2>
 <a class="reference" href="${esc(p.reference)}" ${external}>${esc(p.referenceName)} ${icon('out')}</a>
 <p>${p.category==='식품'?'조리법과 영양 정보는 제조사 자료를, 판매 옵션은':'제품 구조는 위 자료와 장비빨의 제작 자료를, 구성과 규격은'} <time datetime="${p.checked}">${p.checked.replaceAll('-','.')}</time>에 확인한 쿠팡 옵션을 기준으로 정리했어요. ${p.guide.measurement?'표시한 항목만 직접 측정했어요.':p.category==='식품'?'그림은 조리 예시예요. 실제로 시식하거나 중량을 잰 결과는 포함하지 않았어요.':'그림은 설명용이며 실착이나 성능 시험 결과는 포함하지 않았어요.'}</p>
 ${pub?`<small>첫 발행 <time datetime="${pub}">${pub.replaceAll('-','.')}</time>${mod!==pub?' · 본문 수정 <time datetime="'+mod+'">'+mod.replaceAll('-','.')+'</time>':''}</small>`:''}</section>
 ${blog.related(p)}
 <nav class="also" aria-label="이어서 볼 장비">${more}</nav>
 </div></div></article>`
}
const verification=['google-site-verification','naver-site-verification'].map((name,i)=>{const code=env[i?'NAVER_SITE_VERIFICATION':'GOOGLE_SITE_VERIFICATION'];return live&&code?'<meta name="'+name+'" content="'+esc(code)+'">':''}).join('')
const blog=journal({items,asset,href,site,live,preview,icon,play,external,yt,header,analyticsTag,preferences,notice,esc,json,pageHeading,verification,
 image:illustration,thumb})
function render(p){
 const chosen=p||items[0]
 const deck=preview?items:(p?[]:items.slice(0,10))
 const data=[null,...new Set([...deck,chosen])].map(x=>({slug:x?.slug||'',href:href(x),title:title(x),description:x?.description||desc,image:preview?null:site+thumb(x||items[0]),imageAlt:(x||items[0]).alt,canonical:site+pathFor(x),dates:dates[x?.slug||'home']}))
 if(preview)data.push(...blog.entries.map(e=>e.route))
 return `<!doctype html><html lang="ko" class="${p?'detail':'home'}"><head>
<meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
${analyticsTag}<meta name="theme-color" content="#fffcf3"><meta http-equiv="x-dns-prefetch-control" content="off">
<title>${esc(title(p))}</title><meta name="description" content="${esc(p?.description||desc)}">
${live?'<link rel="canonical" href="'+site+pathFor(p)+'">'+verification:'<meta name="robots" content="noindex,nofollow">'}
<meta property="og:title" content="${esc(title(p))}"><meta property="og:description" content="${esc(p?.description||desc)}">
<meta property="og:locale" content="ko_KR"><meta property="og:site_name" content="장비빨">
<meta name="twitter:card" content="summary"><meta property="og:image:alt" content="${esc(chosen.alt)}">
<meta property="og:type" content="${p?'article':'website'}">
${live?'<meta property="og:url" content="'+site+pathFor(p)+'"><meta property="og:image" content="'+site+thumb(chosen)+'"><script type="application/ld+json">'+json(structured(p))+'</script>':''}
<link rel="icon" href="${asset('assets/mark.svg')}">
${preview?'<style>'+text('style.css')+text('packing.css')+'</style>':'<link rel="stylesheet" href="'+asset('style.css')+'">'}
</head><body id="top">${header()}
<main class="wrap">${p?article(p):catalog()}</main>
<footer class="wrap"><b>© 장비빨</b>${preferences}<a href="#top" id="up">맨 위로 ↑</a></footer>
${p?'<template id="home">'+catalog(true)+'</template>':''}
${deck.filter(x=>x!==p).map(x=>'<template id="'+x.slug+'">'+article(x,true)+'</template>').join('')}
${preview?blog.entries.map(e=>'<template id="'+e.route.slug+'">'+e.main+'</template>').join(''):''}
<script id="routes" type="application/json">${json(data)}</script>
${preview?'<script>'+text('client.js')+'</script>':'<script src="'+asset('client.js')+'"></script>'}</body></html>`
}
function sitemap(){
 const start='<?xml version="1.0" encoding="UTF-8"?><urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9" xmlns:image="http://www.google.com/schemas/sitemap-image/1.1">'
 if(!live)return start+'</urlset>'
 // Limit discovery to the existing public catalog artwork. Never scan gallery data-photo attributes.
 const artwork=new Set(items.flatMap(p=>[illustration(p),thumb(p)]))
 function entry(path,modified,images){
   const stamp=modified?'<lastmod>'+esc(modified)+'</lastmod>':''
   const pictures=[...new Set(images)].filter(src=>artwork.has(src)).map(src=>
     '<image:image><image:loc>'+esc(site+src)+'</image:loc></image:image>').join('')
   return '<url><loc>'+esc(site+path)+'</loc>'+stamp+pictures+'</url>'
 }
 const home=entry('/',dates.home.dateModified,[...items.map(illustration),thumb(items[0])])
 const products=items.map(p=>entry(pathFor(p),dates[p.slug].dateModified,[illustration(p),thumb(p)]))
 const articles=blog.entries.map(({path,modified,html})=>{
   const images=[...artwork].filter(src=>html.includes('src="'+src+'"')||html.includes('content="'+site+src+'"'))
   return entry(path,modified,images)
 })
 return start+home+products.join('')+articles.join('')+'</urlset>'
}
if(preview)write('preview.html',render(null))
else{
 for(const e of blog.entries)out(e.path.slice(1)+'index.html',e.html)
 for(const p of [null,...items])out(pathFor(p).slice(1)+'index.html',render(p))
 out('404.html','<!doctype html><html lang="ko"><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><meta name="robots" content="noindex"><title>장비빨 | 페이지 없음</title><h1>장비를 찾지 못했어요.</h1><a href="/">장비 목록으로 돌아가기</a></html>')
 out('robots.txt',live?'User-agent: *\nAllow: /\nSitemap: '+site+'/sitemap.xml\n':'User-agent: *\nDisallow: /\n')
 out('sitemap.xml',sitemap())
}
console.log(preview?'미리보기 생성 완료':items.length+'개 장비 빌드 완료 · '+(live?site:'색인 차단'))
