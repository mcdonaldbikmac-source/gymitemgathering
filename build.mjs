import {readFileSync as read, writeFileSync as write, mkdirSync as mkdir, rmSync as remove} from 'node:fs'
import {createHash} from 'node:crypto'
import {fileURLToPath} from 'node:url'
import {join} from 'node:path'
process.chdir(fileURLToPath(new URL('.',import.meta.url)))
const text = file => read(file,'utf8')
const items = JSON.parse(text('products.json'))
const preview = process.argv.includes('--preview')
const env = process.env
const origin = env.SITE_URL || (env.VERCEL_PROJECT_PRODUCTION_URL ? 'https://'+env.VERCEL_PROJECT_PRODUCTION_URL : '')
if(origin && (!origin.startsWith('https://') || new URL(origin).origin!==origin.replace(/\/$/,''))) throw Error('SITE_URL에는 HTTPS 대표 주소만 입력하세요.')
const live = !preview && !!origin && (!env.VERCEL_ENV || env.VERCEL_ENV==='production')
const site=live?new URL(origin).origin:''
const esc=v=>String(v).replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('"','&quot;')
const json=v=>JSON.stringify(v).replaceAll('<','\\u003c')
const out=(name,data)=>{const path=join('dist',name);mkdir(join(path,'..'),{recursive:true});write(path,data)}
if(!preview) remove('dist',{recursive:true,force:true})
const cache=new Map()
function asset(file){
  if(cache.has(file))return cache.get(file)
  const data=read(file),ext=file.split('.').pop()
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
const thumb=p=>asset('assets/'+p.slug+'.webp')
const brand='<a class="brand" data-nav href="'+href()+'"><img src="'+asset('assets/mark.svg')+'" width="35" height="35" alt="">장비빨</a>'
if(!preview)out('favicon.ico',read('assets/favicon.ico'))
const homeTitle='장비빨 | 헬스용품 구매 가이드'
const desc='헬스장에 있는데, 굳이 살까? 앵클 스트랩과 바패드, 풀업 밴드, 셰이커 등 헬스용품을 운동 습관별로 비교하고 장비빨 본편과 쇼츠를 찾아보세요.'
const title=p=>p?p.title+' | 장비빨':homeTitle
function structured(p){
  const org={'@type':'Organization',name:'장비빨',url:site+'/',sameAs:[channel]}
  const node=p?[
    {'@type':'Article',headline:p.title,description:p.summary,image:site+thumb(p),author:org,inLanguage:'ko-KR',mainEntityOfPage:site+pathFor(p),about:{'@type':'Thing',name:p.product},citation:p.videos.map(v=>yt+v[2])},
    {'@type':'BreadcrumbList',itemListElement:[{'@type':'ListItem',position:1,name:'장비빨',item:site+'/'},{'@type':'ListItem',position:2,name:p.name,item:site+pathFor(p)}]}
  ]:[org,{'@type':'WebSite',name:'장비빨',url:site+'/',inLanguage:'ko-KR'},{'@type':'ItemList',itemListElement:items.map((x,i)=>({'@type':'ListItem',position:i+1,url:site+pathFor(x),name:x.product}))}]
  return {'@context':'https://schema.org','@graph':node}
}
const compare=`<section class="calc" aria-label="스트랩 착용 횟수 비교">
<div class="row"><strong>발을 몇 번 바꾸세요?</strong><div class="switch js" role="group" aria-label="발을 바꾸는 횟수">${[1,2,3].map(i=>'<button data-count="'+i+'" aria-pressed="'+(i===2)+'">'+i+'번</button>').join('')}</div></div>
<div class="stats" data-level="2" aria-live="polite">
<div><span>스트랩 1개</span><div class="bar"><i></i></div><b id="wrap">3번 감기</b></div>
<div><span>스트랩 2개</span><div class="bar"><i></i></div><b>2번 감기</b></div>
<p id="route">오른발 → 왼발 → 오른발</p><small id="clip">처음 감는 횟수 포함 · 클립 이동은 둘 다 2번</small></div></section>`
const keys=new Set()
for(const p of items){
  const url=new URL(p.url)
  if(!/^[a-z0-9]+$/.test(p.slug)||keys.has(p.slug)||url.origin!=='https://www.coupang.com'||!/^\/vp\/products\/\d+$/.test(url.pathname)||!url.searchParams.get('itemId')||p.videos.some(v=>! /^(?:watch\?v=[\w-]{11}(?:&t=\d+s)?|shorts\/[\w-]{11})$/.test(v[2])))throw Error(p.slug)
  if (p.other) {
    const other=new URL(p.other.url)
    if(other.origin!==url.origin || other.pathname!==url.pathname || !/^\d+$/.test(other.searchParams.get('itemId')||''))throw Error('색상 옵션 주소 확인')
  }
  if(!items.some(x=>x.slug===p.related && x!==p))throw Error('관련 제품 확인')
  keys.add(p.slug)
}
const notice='이 포스팅은 쿠팡 파트너스 활동의 일환으로, 이에 따른 일정액의 수수료를 제공받습니다.'
function referral(p){
  if(!live || !env.WEB_OFFERS)return ''
  const x=JSON.parse(env.WEB_OFFERS)[p.slug]
  if(!x)return ''
  if(x.site!==site || x.source!==p.url || x.webApproved!==true || !new URL(p.url).searchParams.has('vendorItemId') || !x.seller || x.destinationVerified!==true || !/^\d{4}-\d{2}-\d{2}$/.test(x.checkedOn) || !/^https:\/\/link\.coupang\.com\/a\/[a-zA-Z0-9]+$/.test(x.link))throw Error('웹 제휴 검증 기록 확인 필요')
  return x.link
}
function article(p,home=false,inert=false){
 const next=items.find(x=>x.slug===p.related)
 const aff=referral(p)
 const h=home||inert?'h2':'h1'
 return `<article data-id="${p.slug}" tabindex="-1" aria-label="${esc(p.name)}">
  ${aff?'<p class="ad">'+notice+'</p>':''}
  <div class="kicker"><img class="mini" data-gear="${p.slug}" width="60" height="60" src="${thumb(p)}" alt="${esc(p.name)} 구성 예시"><b>EP. ${String(p.episode).padStart(2,'0')}</b><span>${esc(p.topic)}</span></div>
  <${h} class="headline">${esc(p.title)}</${h}>
  <p class="lead">${esc(p.summary)}</p>
  <div class="jumps"><a href="#product" data-jump="source">${icon('down')} 제품과 옵션</a>${p.videos.length?'<a href="#videos" data-jump="films">'+play+' 본편과 쇼츠</a>':''}</div>
  ${p.slug==='ankle'?compare:''}
  <div class="criteria">${p.criteria.map(([a,b])=>'<section><h3>'+icon('check')+esc(a)+'</h3><p>'+esc(b)+'</p></section>').join('')}</div>
  <div class="tip"><b>${icon('bolt')}조교의 한마디</b><p>${esc(p.note)}</p></div>
  <div class="source" id="product" tabindex="-1"><div><strong>${esc(p.product)}</strong><small>${esc(p.option)}${p.model?' · '+esc(p.model):''}</small>${p.difference?'<p class="option">'+esc(p.difference)+'</p>':''}</div>
  ${aff?'<span>'+notice+'</span>':''}
  <a href="${esc(aff||p.url)}" target="_blank" rel="${aff?'sponsored ':''}noopener noreferrer">${aff?'쿠팡에서 구성 확인하기':p.other?'라즈베리 상품 정보':'쿠팡 상품 정보'} ${icon('out')}</a>
  ${p.other?'<a class="other" href="'+esc(p.other.url)+'" '+external+'>'+esc(p.other.label)+' '+icon('out')+'</a>':''}</div>
  ${p.videos.length?'<section class="films" id="videos" tabindex="-1"><h3>'+play+' 영상으로 보기</h3>'+p.videos.map(([type,label,url])=>'<a href="'+esc(yt+url)+'" '+external+'><b>'+esc(type)+'</b><span>'+esc(label)+'</span>'+icon('out')+'</a>').join('')+'</section>':''}
  <small class="remark">제품 구성에 따른 비교 예시예요. 그림은 이해를 돕기 위한 도해이며 실착이나 성능 시험 결과는 포함하지 않았어요.</small>
  <a class="related" data-nav href="${href(next)}"><div><small>함께 볼 장비</small><strong>${esc(next.title)}</strong></div>${icon('arrow')}</a>
 </article>`
}
function render(p){
 const chosen=p||items[0], top=p?'div':'h1'
 const deck=preview?items:items.slice(0,10)
 const data=[null,...new Set([...deck,chosen])].map(x=>({slug:x?.slug||'',href:href(x),title:title(x),description:x?.summary||desc,image:preview?null:site+thumb(x||items[0]),line:(x||items[0]).line,canonical:site+pathFor(x)}))
 const verification=['google-site-verification','naver-site-verification'].map((name,i)=>{const code=env[i?'NAVER_SITE_VERIFICATION':'GOOGLE_SITE_VERIFICATION'];return live&&code?'<meta name="'+name+'" content="'+esc(code)+'">':''}).join('')
 return `<!doctype html><html lang="ko" class="${p?'detail':'home'}"><head>
<meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
<meta name="theme-color" content="#faf9f5"><meta http-equiv="x-dns-prefetch-control" content="off">
<title>${esc(title(p))}</title><meta name="description" content="${esc(p?.summary||desc)}">
${live?'<link rel="canonical" href="'+site+pathFor(p)+'">'+verification:'<meta name="robots" content="noindex,nofollow">'}
<meta property="og:title" content="${esc(title(p))}"><meta property="og:description" content="${esc(p?.summary||desc)}">
<meta property="og:locale" content="ko_KR"><meta property="og:site_name" content="장비빨">
<meta name="twitter:card" content="summary">
<meta property="og:type" content="${p?'article':'website'}">
${live?'<meta property="og:url" content="'+site+pathFor(p)+'"><meta property="og:image" content="'+site+thumb(chosen)+'"><script type="application/ld+json">'+json(structured(p))+'</script>':''}
<link rel="icon" href="${asset('assets/mark.svg')}">
${preview?'<style>'+text('style.css')+'</style>':'<link rel="stylesheet" href="'+asset('style.css')+'">'}
</head><body><header><div class="wrap">${brand}<a class="channel" href="${channel}" ${external}>${play}유튜브 채널 ${icon('out')}</a></div></header>
<main class="wrap">
<section class="hero">
 <div class="intro"><div class="eyebrow"><i></i>장비빨 구매 가이드</div><${top} class="slogan">헬스장에 있는데, <em>굳이 살까?</em></${top}><p>내 운동에 꼭 맞는 장비만 골라요.</p></div>
 <img width="400" height="400" class="coach" src="${asset('assets/coach.webp')}" alt="손가락을 들어 조언하는 장비빨 조교" fetchpriority="high">
 <span class="balloon">${esc(chosen.line)}</span>
</section>
<div class="layout">
<aside aria-label="장비 목록"><div class="row"><h2>장비 목록 <span id="total">${items.length}</span></h2><button class="reset js" hidden>필터 초기화</button></div>
<label class="search js">${icon('search')}<input type="search" placeholder="장비명, 운동, 회차로 검색" aria-label="장비명, 운동, 회차로 검색" autocomplete="off"></label>
<div class="filters js" role="group" aria-label="분류">${['전체',...new Set(items.map(p=>p.category))].map((x,i)=>'<button aria-pressed="'+(!i)+'">'+esc(x)+'</button>').join('')}</div>
<nav aria-label="장비별 구매 가이드">${items.map(x=>`<a href="${href(x)}" data-nav data-slug="${x.slug}" data-cat="${esc(x.category)}" data-name="${esc(x.product)}" data-search="${esc([x.product,x.title,x.model,x.keywords,x.topic,x.category,x.option,x.name,x.episode+'화','EP.'+String(x.episode).padStart(2,'0')].join(' '))}" ${chosen===x?'aria-current="'+(p?'page':'true')+'"':''}>
<img width="88" height="88" src="${thumb(x)}" alt="" ${items.indexOf(x)>2?'loading="lazy"':''}>
<div><small>EP. ${String(x.episode).padStart(2,'0')} · ${esc(x.topic)}</small><strong>${esc(x.name)}</strong><span>${esc(x.question)}</span></div>${icon('next')}</a>`).join('')}</nav>
<div id="empty" hidden>일치하는 장비가 없어요.<button>전체 장비 보기</button></div>
<span id="announce" class="sr" role="status"></span>
</aside>
<div id="reader"><a href="${href()}" data-nav class="back">${icon('back')} 장비 목록</a><div id="slot">${article(chosen,!p)}</div></div>
</div></main>
<footer class="wrap"><b>© 장비빨</b><a href="#top" id="up">맨 위로 ↑</a></footer>
${[...new Set([...deck,chosen])].filter(x=>x!==chosen).map(x=>'<template id="'+x.slug+'">'+article(x,false,true)+'</template>').join('')}
<script id="routes" type="application/json">${json(data)}</script>
${preview?'<script>'+text('client.js')+'</script>':'<script src="'+asset('client.js')+'"></script>'}</body></html>`
}
if(preview)write('preview.html',render(null))
else{
 for(const p of [null,...items])out(pathFor(p).slice(1)+'index.html',render(p))
 out('404.html','<!doctype html><html lang="ko"><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><meta name="robots" content="noindex"><title>장비빨 | 페이지 없음</title><h1>장비를 찾지 못했어요.</h1><a href="/">장비 목록으로 돌아가기</a></html>')
 out('robots.txt',live?'User-agent: *\nAllow: /\nSitemap: '+site+'/sitemap.xml\n':'User-agent: *\nDisallow: /\n')
 out('sitemap.xml','<?xml version="1.0" encoding="UTF-8"?><urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">'+(live?[null,...items].map(x=>'<url><loc>'+site+pathFor(x)+'</loc></url>').join(''):'')+'</urlset>')
}
console.log(preview?'미리보기 생성 완료':items.length+'개 장비 빌드 완료 · '+(live?site:'색인 차단'))
