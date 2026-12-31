import {readFileSync} from 'node:fs'

const read=name=>JSON.parse(readFileSync(new URL(name+'.json',import.meta.url),'utf8'))
const packing=read('packing')
const list=['beginner','packing','shaker','pullup','shared','hipthrust','homegym']
export const posts=list.map(slug=>{
 const c=slug==='packing'?{...packing,slug,topic:'출근 가방',gear:['bag','pad','pouch']}:read('posts/'+slug)
 if(c.slug!==slug||c.sections.length!==5||!c.title||!c.description||!c.written||
    c.gear.some(key=>c.sections.filter(s=>s.slug===key).length!==1))throw Error('문답 또는 장비 확인 '+slug)
 return {...c,id:slug==='packing'?'packing':'post_'+slug,path:'/blog/'+slug+'/'}
})
export const blogPaths=['/blog/',...posts.map(c=>c.path)]
const clips={packing:['pouch',65],beginner:['bag',62],pullup:['pullup',10],shared:['ankle',33],shaker:['shaker',47],hipthrust:['pad',23],homegym:['collar',16]}
const calculators={pad:'40cm 바패드를 넣고 남는 길이 계산하기',ankle:'스트랩을 감는 횟수 비교하기',collar:'마구리를 몇 번 만지는지 계산하기',shaker:'가루 수납통이 몇 개 필요한지 계산하기'}
const more={beginner:'packing',packing:'shaker',shaker:'beginner',pullup:'shared',shared:'hipthrust',hipthrust:'homegym',homegym:'packing'}
const byProduct={armblaster:'shared',rice:'shaker',droppin:'shared',ankle:'shared',pouch:'packing',bag:'packing',pad:'hipthrust',collar:'homegym',shaker:'shaker',pullup:'pullup',powerband:'pullup'}
const keywords={beginner:'처음 헬린이 준비물 등록 운동복 수건 실내화',packing:'운동화 수납 헬스가방 짐백 출퇴근 신발칸 젖은 옷',shared:'공용 개인용 킥백 발목 띠 하체',pullup:'풀업밴드 파워밴드 강도',hipthrust:'힙패드 사물함 하체 운동',homegym:'마구리 50mm 원판 교체',shaker:'쉐이커 보틀 프로틴 세척 설거지 지퍼백 수납통 가루'}
export function journal({items,asset,href,site,live,preview,icon,play,external,yt,header,analyticsTag,preferences,notice,esc,json,pageHeading,verification,image}){
 const product=slug=>items.find(p=>p.slug===slug)
 const dest=c=>preview?'#'+c.id:c.path
 const hub={id:'blog',path:'/blog/',title:'장비빨 블로그',description:'헬스장 첫날 준비물부터 턱걸이 보조밴드와 홈짐까지, 장비를 사기 전에 생기는 질문을 상황별로 모았어요.'}
 const find=slug=>posts.find(c=>c.slug===slug)
 const pic=(p,size=64)=>`<img width="${size}" height="${size}" src="${image(p)}" alt="">`
 const tags=c=>esc([c.topic,keywords[c.slug],...c.sections.flatMap(s=>[s.label,s.q]),...c.gear.map(k=>product(k).name)].join(' '))
 const teaser=c=>`<a class="journal" data-nav href="${dest(c)}">${icon('book')}<b>장비빨 블로그</b><span>${esc(c.title)}</span>${icon('arrow')}</a>`
 const related=p=>teaser(find(byProduct[p.slug]||'beginner'))
 const results=`<section class="matches" hidden><h2>블로그 <span></span></h2>${posts.map(c=>`<a data-nav data-words="${tags(c)}" data-gear="${c.gear.join(' ')}" href="${dest(c)}">${esc(c.title)}${icon('arrow')}</a>`).join('')}</section>`
 const index=`<section class="library" tabindex="-1" data-id="blog">
 <div class="library-top"><div><b>장비빨 블로그</b>${pageHeading('어떤 장비가 고민이세요?',preview)}<p>글 ${posts.length}편 · 질문 ${posts.length*5}개</p></div>${picCoach()}</div>
 <div class="browse-grid">${posts.map((c,i)=>`<a class="browse" href="${dest(c)}" data-nav><div class="scene">${pic(product(c.slug==='beginner'?'pouch':c.gear[0]),120)}</div><div><small>0${i+1}　${esc(c.topic)}</small><h2>${esc(c.title)}</h2><p>${esc(c.lead)}</p></div>${icon('arrow')}</a>`).join('')}</div>
 <a class="back" data-nav href="${href()}">${icon('back')} 장비 목록으로</a></section>`
 function picCoach(){return `<img width="80" height="80" src="${asset('assets/coach.webp')}" alt="">`}
 function render(c){
   const isHub=c===hub, isBag=c.slug==='packing'
   const canonical=site+c.path,title=isHub?'헬스장 준비물과 장비 선택 질문 모음 | 장비빨 블로그':c.title+' | 장비빨 블로그'
   const route={slug:c.id,title,description:c.description,href:dest(c)}
   const hero=isHub?product('bag'):product(c.gear[0])
   const og=site+asset('assets/'+hero.slug+'.webp')
   const data={'@context':'https://schema.org','@type':isHub?'CollectionPage':'BlogPosting',headline:c.title,description:c.description,url:canonical,mainEntityOfPage:canonical,inLanguage:'ko-KR',author:{'@type':'Organization',name:'장비빨',url:site+'/'},image:og}
   let main=index
   if(isHub)data.mainEntity={'@type':'ItemList',itemListElement:posts.map((a,i)=>({'@type':'ListItem',position:i+1,name:a.title,url:site+a.path}))}
   else{
     const products=c.gear.map(product),[first,second]=products
     if(!first||!second||notice!==packing.ad||!product('bag').option.includes('51 ×')||!product('pad').option.includes('40cm'))throw Error('규격 또는 고지 확인')
     const [key,sec]=clips[c.slug],movie=product(key)
     const chapter=movie.chapters.find(([t])=>t===sec)
     if(!chapter||!movie.videos[0]?.[2].startsWith('watch?')||!products.includes(movie))throw Error('영상 구간 확인 '+key)
     const clip=yt+movie.videos[0][2]+'&t='+sec+'s', stamp=Math.floor(sec/60)+':'+String(sec%60).padStart(2,'0')
     const date=c.published||c.written
     data.dateCreated=c.written
     if(c.published)data.datePublished=c.published
     data.citation=[...products.map(p=>p.reference),clip,...c.sections.filter(s=>s.source).map(s=>s.source[1])]
     const jumps=c.sections.map((s,i)=>`<a data-jump href="#faq${i}"><b>0${i+1}</b>${esc(c.jumps?.[i]||s.label)}</a>`).join('')
     const picks=products.map((p,i)=>`<a data-nav href="${href(p)}">${pic(p)}<span><b>${esc(c.cards?.[i]||p.question)}</b><small>${esc(c.tips?.[i]||p.name)}</small></span>${icon('arrow')}</a>`).join('')
     const calc=p=>`<a class="calc-link" data-nav href="${href(p)}${preview?'/tool':'#tool'}">${icon('bolt')}<span>${esc(calculators[p.slug])}</span>${icon('arrow')}</a>`
     const ruler=()=>`<figure class="ruler"><figcaption>${esc(c.scaleLabel)}</figcaption>
      ${[0,1].map(i=>`<div><span>${esc(c.scale[i])}</span><i aria-hidden="true"></i><strong>${esc(c.scale[i+2])}</strong></div>`).join('')}
      <small>${esc(c.scaleNote)}</small>${calc(product('pad'))}</figure>`
     const rows=c.sections.map(({label,q,a,body,slug,link,source},i)=>{
       const p=slug&&product(slug),parts=p&&link?body.split(link):[body]
       if(!label||!q||!a||!body||slug&&(!products.includes(p)||parts.length!==2))throw Error('본문 링크 확인 '+c.slug+i)
       const paragraph=p?`${esc(parts[0])}<a class="inline-gear" data-nav href="${href(p)}">${esc(link)}</a>${esc(parts[1])}`:esc(body)
       const ref=source||(p&&[c.materials?.[i]||p.referenceName,p.reference])
       const tool=isBag&&slug==='pad'?ruler():c.slug==='hipthrust'&&i===2?calc(first):!isBag&&c.slug!=='hipthrust'&&slug===c.gear[0]&&calculators[slug]?calc(p):''
       return `<section id="faq${i}" tabindex="-1"><div class="day"><b>0${i+1}</b>${esc(label)}</div>
       <h2>${esc(q)}</h2><p><strong>${esc(a)}</strong></p><p>${paragraph}</p>${tool}
       ${ref?`<div class="readlinks">${p===movie?`<a href="${esc(clip)}" ${external}>${play} ${stamp}　${esc(chapter[1])}</a>`:''}
       <a class="refnote" href="${esc(ref[1])}" ${external}>${esc(ref[0])} ${icon('out')}</a></div>`:''}
       </section>`
     }).join('')
     const next=find(more[c.slug])
     main=`<article class="packing" data-id="${c.id}" tabindex="-1">
     <div class="rail"><a data-nav href="${dest(hub)}" class="back">${icon('back')} 블로그 목록</a><small>${esc(c.topic)}</small></div>
     <div class="cover"><div><b>${esc(c.badge||c.topic+' · 5문답')}</b>${pageHeading(esc(c.title),preview)}<p><strong>${esc(c.lead)}</strong> ${esc(c.answer)}</p></div>
     <div class="kit" aria-hidden="true">${pic(first,240)}${pic(products.at(-1),110)}</div></div>
     <div class="credit"><span>글 <b>장비빨</b></span><span>${c.published?'발행':'작성'} <time datetime="${date}">${date.replaceAll('-','.')}</time></span></div>
     <p class="disclose" data-nosnippet>${esc(notice)}</p>
     <div class="columns"><aside><div class="itinerary" role="navigation" aria-label="질문 목차"><strong>${esc(c.jumpLabel||'궁금한 질문부터 보기')}</strong>${jumps}</div></aside>
     <div class="read"><div class="quick" id="picks" tabindex="-1"><h2>${esc(c.summaryTitle||'관련 장비 살펴보기')}</h2><div>${picks}</div></div>
     ${rows}
     <div class="closeup">${picCoach()}<div><h2>${esc(c.closing)}</h2><p>${esc(c.decision)}</p></div></div>
     <div class="refs"><h2>자료와 확인 범위</h2><p>${esc(c.source||'제품 설명과 장비빨 영상에서 확인한 내용을 정리했어요. 사용 상황은 구매를 판단하기 위한 예시예요.')}</p></div>
     <a class="next-guide" data-nav href="${dest(next)}">${pic(product(next.gear[0]))}<span><small>이어서 읽기</small><strong>${esc(next.title)}</strong></span>${icon('arrow')}</a>
     <a class="back" data-nav href="${dest(hub)}">${icon('back')} 블로그 전체 보기</a></div></div></article>`
   }
   if(preview)return {route,main}
   const html=`<!doctype html><html lang="ko" class="detail reading"><head>
   <meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
   ${analyticsTag}<meta http-equiv="x-dns-prefetch-control" content="off"><title>${esc(title)}</title>
   <meta name="description" content="${esc(c.description)}">
   <meta property="og:title" content="${esc(title)}"><meta property="og:description" content="${esc(c.description)}">
   <meta property="og:type" content="${isHub?'website':'article'}"><meta property="og:locale" content="ko_KR">
   ${live?`<link rel="canonical" href="${canonical}">${verification}<meta property="og:url" content="${canonical}"><meta property="og:image" content="${og}"><script type="application/ld+json">${json(data)}</script>`:'<meta name="robots" content="noindex,nofollow">'}
   <link rel="icon" href="${asset('assets/mark.svg')}"><link rel="stylesheet" href="${asset('style.css')}"><link rel="stylesheet" href="${asset('packing.css')}"></head>
   <body id="top">${header(true)}<main class="wrap">${main}</main><footer class="wrap"><b>© 장비빨</b>${preferences}<a href="#top">맨 위로 ↑</a></footer>
   <script src="${asset('reading.js')}"></script></body></html>`
   return {path:c.path,html}
 }
 return {entries:[hub,...posts].map(render),related,featured:teaser(find('packing')),results}
}
