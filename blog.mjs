import {readFileSync} from 'node:fs'

const read=name=>JSON.parse(readFileSync(new URL(name+'.json',import.meta.url),'utf8'))
const packing=read('packing')
const groups=[
 ['준비물과 수납',['beginner','packing','shaker']],
 ['운동별 장비',['pullup','straps','curl','shared']],
 ['크기와 규격',['roller','hipthrust','homegym']]
]
const list=groups.flatMap(([,slugs])=>slugs)
export const featuredGuides=[['beginner','헬스장 준비물'],['packing','헬스가방 크기'],['pullup','풀업밴드 사용법'],['roller','폼롤러 고르는 법']]
const comparisons={
 pullup:[4,'straps',1,'랫풀다운 바에 그립형 스트랩을 감는 법'],
 beginner:[2,'packing',4,'신발을 넣을 가방, XS와 S 비교하기'],
 packing:[1,'hipthrust',2,'40cm 패드를 넣고 남는 길이 확인하기'],
 roller:[1,'packing',4,'운동가방 25L와 41L의 바깥 치수 비교하기'],
 homegym:[4,'roller',3,'폼롤러를 둘 선반 길이 재기'],
 hipthrust:[4,'packing',4,'운동가방 두 크기의 전체 치수 보기']
}
export const posts=list.map(slug=>{
 const c=slug==='packing'?{...packing,slug,topic:'헬스가방',gear:['bag','pad','pouch']}:read('posts/'+slug)
 if(c.slug!==slug||c.sections.length!==5||!c.title||!c.description||!c.written||
    c.gear.some(key=>c.sections.filter(s=>s.slug===key).length!==1))throw Error('문답 또는 장비 확인 '+slug)
 return {...c,id:slug==='packing'?'packing':'post_'+slug,path:'/blog/'+slug+'/'}
})
export const blogPaths=['/blog/',...posts.map(c=>c.path)]
const clips={roller:['roller',102],curl:['armblaster',20],packing:['pouch',65],beginner:['bag',62],pullup:['pullup',26],shared:['ankle',33],shaker:['shaker',47],hipthrust:['pad',23],homegym:['collar',16]}
const calculators={pad:'40cm 바패드를 넣고 남는 길이 계산하기',ankle:'스트랩을 감는 횟수 비교하기',collar:'마구리를 몇 번 만지는지 계산하기',shaker:'가루 수납통이 몇 개 필요한지 계산하기'}
const more={beginner:'packing',packing:'shaker',shaker:'beginner',pullup:'curl',straps:'pullup',curl:'shared',shared:'hipthrust',hipthrust:'homegym',homegym:'roller',roller:'packing'}
const byProduct={roller:'roller',armblaster:'curl',ankle:'shared',pouch:'packing',bag:'packing',pad:'hipthrust',collar:'homegym',shaker:'shaker',pullup:'pullup',powerband:'pullup'}
const keywords={straps:'헬스스트랩 리프팅스트랩 렛풀다운 랫풀다운 스트랩 사용법 그립형 끈형 손목보호대 베르사그립 짐리퍼스',roller:'폼롤러 사이즈 길이 지름 소재 미니폼롤러 휴대용폼롤러 멜킨폼롤러 멜킨스포츠 피치코랄 블랙롤 STANDARD HYROX 9.5cm 15cm EVA EPP 30cm 45cm 60cm 90cm 91cm',curl:'덤벨컬 프리처컬 프리쳐컬 이두운동 암블래스터 위팔 받침 팔 운동',beginner:'처음 헬린이 준비물 등록 운동복 수건 실내화',packing:'나이키더플백 나이키 브라질리아 더플백 XS 25L S 41L 크기 사이즈 운동화 수납 헬스가방 헬스장가방 운동가방 더플백 짐백 출퇴근 신발칸 젖은 옷',shared:'공용 개인용 킥백 발목 띠 하체',pullup:'초록 초록색 색상 폭 단계 로그 시리어스 스틸 Rogue Serious Steel 사용법 발걸이형 고리형 4단계 풀업밴드 턱걸이밴드 턱걸이 보조밴드 파워밴드 강도',hipthrust:'힙패드 사물함 하체 운동',homegym:'마구리 50mm 원판 교체',shaker:'쉐이커 보틀 프로틴쉐이커 단백질쉐이커 셰이커 세척 설거지 지퍼백 수납통 가루'}
export function journal({items,asset,href,site,live,preview,icon,play,external,yt,header,notice,esc,json,pageHeading,verification,image,thumb}){
 const product=slug=>items.find(p=>p.slug===slug)
 const dest=(c,anchor='')=>(preview?'#'+c.id:c.path)+(anchor?(preview?'/':'#')+anchor:'')
 const hub={id:'blog',path:'/blog/',title:'헬스장 준비물과 운동별 장비 고르는 법',description:'헬스가방 신발칸과 용량, 풀업밴드 사용법, 헬스 스트랩 종류, 폼롤러 길이와 소재를 비교해 보세요. 운동할 때 생기는 질문마다 장비를 따로 살지 판단할 기준을 정리했어요.'}
 const find=slug=>posts.find(c=>c.slug===slug)
 const pic=(p,size=64)=>`<img width="${size}" height="${size}" src="${p?image(p):asset('assets/coach.webp')}" alt="">`
 const tags=c=>esc([c.topic,keywords[c.slug],...(c.sizes||[]).map(row=>row.capacity||row.model),...c.sections.flatMap(s=>[s.label,s.q]),...c.gear.map(k=>product(k).name)].join(' '))
 const teaser=c=>`<a class="journal" data-nav href="${dest(c)}">${icon('book')}<b>장비빨 블로그</b><span>${esc(c.title)}</span>${icon('arrow')}</a>`
 const related=p=>teaser(byProduct[p.slug]?find(byProduct[p.slug]):hub)
 const featured='<nav class="guide-links" aria-label="헬스용품 선택 가이드">'+
   featuredGuides.map(([slug,label,anchor])=>
     `<a data-nav href="${dest(find(slug),anchor)}">${esc(label)}${icon('arrow')}</a>`).join('')+'</nav>'
 const results=`<section class="matches" hidden><h2>블로그 <span></span></h2>${posts.map(c=>`<a data-nav data-groups="${esc((c.filters||[]).join('|'))}" data-words="${tags(c)}" data-gear="${c.gear.join(' ')}" href="${dest(c)}">${esc(c.title)}${icon('arrow')}</a>`).join('')}</section>`
 const index=`<section class="library" tabindex="-1" data-id="blog">
 <div class="library-top"><div><b>장비빨 블로그</b>${pageHeading(hub.title,preview)}<p>글 ${posts.length}편 · 질문 ${posts.length*5}개</p></div>${picCoach()}</div>
 ${groups.map(([label,slugs])=>`<section class="guide-group"><h2>${label}</h2>
 <div class="browse-grid">${slugs.map(find).map(c=>`<a class="browse" href="${dest(c)}" data-nav><div class="scene">${pic(product(c.slug==='beginner'?'pouch':c.gear[0]),120)}</div><div><small>${esc(c.topic)}</small><h3>${esc(c.title)}</h3><p>${esc(c.lead)}</p></div>${icon('arrow')}</a>`).join('')}</div></section>`).join('')}
 <a class="back" data-nav href="${href()}">${icon('back')} 장비 목록으로</a></section>`
 function picCoach(){return `<img width="80" height="80" src="${asset('assets/coach.webp')}" alt="">`}
 function render(c){
   const isHub=c===hub, isBag=c.slug==='packing'
   const canonical=site+c.path,title=c.title+' | 장비빨 블로그'
   const route={slug:c.id,title,description:c.description,href:dest(c)}
   const hero=isHub?product('bag'):product(c.gear[0])
   const og=site+(hero?thumb(hero):asset('assets/coach.webp'))
   const data={'@context':'https://schema.org','@type':isHub?'CollectionPage':'BlogPosting',headline:c.title,description:c.description,url:canonical,mainEntityOfPage:canonical,inLanguage:'ko-KR',author:{'@type':'Organization',name:'장비빨',url:site+'/'},image:og}
   let main=index
   if(isHub)data.mainEntity={'@type':'ItemList',itemListElement:posts.map((a,i)=>({'@type':'ListItem',position:i+1,name:a.title,url:site+a.path}))}
   else{
     const products=c.gear.map(product),[first]=products
     if((!first&&c.slug!=='straps')||products.some(p=>!p)||notice!==packing.ad||!product('bag').option.includes('51 ×')||!product('pad').option.includes('40cm'))throw Error('규격 또는 고지 확인')
     const [key,sec]=clips[c.slug]||[],movie=product(key)
     const chapter=movie?.chapters.find(([t])=>t===sec)
     if(products.length&&(!chapter||!movie.videos[0]?.[2].startsWith('watch?')||!products.includes(movie)))throw Error('영상 구간 확인 '+key)
     const clip=movie?yt+movie.videos[0][2]+'&t='+sec+'s':'', stamp=Math.floor(sec/60)+':'+String(sec%60).padStart(2,'0')
     const date=c.published||c.written
     data.dateCreated=c.written
     if(c.modified)data.dateModified=c.modified
     if(c.published)data.datePublished=c.published
     data.citation=[...new Set([...(c.bands||[]).map(row=>row.url),...products.map(p=>p.reference),...(clip?[clip]:[]),...c.sections.filter(s=>s.source).map(s=>s.source[1]),...(c.sizes||[]).map(row=>row.url)])]
     const shortcuts=c.shortcuts?`<nav class="shortcuts" aria-label="주요 질문">${c.shortcuts.map(([i,label])=>`<a data-jump href="#faq${i}">${esc(label)}${icon('down')}</a>`).join('')}</nav>`:''
     const sizes=isBag?`<div class="bag-sizes"><table><caption>나이키 브라질리아 전체 규격</caption>
       <thead><tr><th scope="col">모델</th><th scope="col">용량</th><th scope="col">가로 × 폭 × 세로 (cm)</th></tr></thead>
       <tbody>${c.sizes.map(row=>`<tr><th scope="row"><a href="${esc(row.url)}" ${external} aria-label="나이키 브라질리아 ${esc(row.size)} 공식 규격">${esc(row.size)} ${icon('out')}</a></th><td>${esc(row.capacity)}</td><td>${esc(row.dimensions)}</td></tr>`).join('')}</tbody></table>
       <p>${esc(c.sizeNote)}</p></div>`:'' 
     const lengths=c.slug==='roller'?`<figure class="lengths"><figcaption>멜킨 원형 폼롤러 길이 비교</figcaption>
       ${c.sizes.map(row=>`<div><a href="${esc(row.url)}" ${external}>${esc(row.model)} ${icon('out')}</a>
       ${row.lengths.map(n=>`<span><meter aria-hidden="true" min="0" max="91" value="${n}"></meter>${n}cm</span>`).join('')}</div>`).join('')}</figure>`:''
     const ends=c.slug==='roller'?`<figure class="roller-ends"><figcaption>길이 30cm인 두 폼롤러의 단면</figcaption>
       <div>${c.ends.map(({model,material,diameter})=>{
         const r=diameter*5
         return `<div><svg aria-hidden="true" viewBox="0 0 160 160" width="144" height="144">
           <circle cx="80" cy="80" r="${r}"></circle><path d="M${80-r} 80H${80+r}m-8 -5l8 5 -8 5M${88-r} 75l-8 5 8 5"></path>
           </svg><strong>지름 ${diameter}cm</strong><span>${esc(model)} · ${esc(material)}</span></div>`
       }).join('')}</div>
       <p>멜킨 미니는 피치코랄 1개 판매 옵션, 블랙롤은 STANDARD HYROX 기준이에요. 실제 크기는 아니며 같은 비율로 그렸어요.</p></figure>`:''
     const storage=c.slug==='roller'?`<nav class="roller-back" aria-label="둘 곳에 맞춰 다시 비교하기"><a data-jump href="#faq1">가방 입구 확인하기 ${icon('arrow')}</a><a data-jump href="#faq3">선반 길이 확인하기 ${icon('arrow')}</a></nav>`:''
     const bandTable=c.bands?`<div class="band-table"><table>
       <caption>풀업밴드 색상과 폭 비교</caption>
       <thead><tr><th scope="col">모델과 색상</th><th scope="col">단계</th><th scope="col">밴드 폭</th></tr></thead>
       <tbody>${c.bands.map(row=>`<tr>
         <th scope="row"><a href="${esc(row.url)}" ${external}>${esc(row.model)} ${icon('out')}</a><span><i aria-hidden="true"></i>${esc(row.color)}</span></th>
         <td>${esc(row.level)}</td><td>${esc(row.width)}${row.inch?`<small>${esc(row.inch)}</small>`:''}</td>
       </tr>`).join('')}</tbody></table><p>${esc(c.bandNote)}</p></div>`:''
     const [at,to,question,caption]=comparisons[c.slug]||[]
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
       const compare=i===at?`<a class="calc-link" data-nav href="${dest(find(to),'faq'+question)}"><span>${esc(caption)}</span>${icon('arrow')}</a>`:''
       const demo=movie&&p===movie?`<div class="readlinks"><a href="${esc(clip)}" ${external}>${play} ${stamp}　${esc(chapter[1])}</a></div>`:''
       return `<section id="faq${i}" tabindex="-1"><div class="day"><b>0${i+1}</b>${esc(label)}</div>
       <h2>${esc(q)}</h2><p><strong>${esc(a)}</strong></p>${demo}${slug==='powerband'?bandTable:''}${i===1?ends:''}<p>${c.slug==='roller'?paragraph.replaceAll('9.5cm','<span class="unit">9.5cm</span>'):paragraph}</p>${isBag&&i===4?sizes:''}${i===0?lengths:''}${i===4?storage:''}${tool}${compare}
       ${ref&&!c.bands?.some(row=>row.url===ref[1])?`<div class="readlinks">
       <a class="refnote" href="${esc(ref[1])}" ${external}>${esc(ref[0])} ${icon('out')}</a></div>`:''}
       </section>`
     }).join('')
     const next=find(more[c.slug])
     main=`<article class="packing" data-id="${c.id}" tabindex="-1">
     <div class="rail"><a data-nav href="${dest(hub)}" class="back">${icon('back')} 블로그 목록</a><small>질문 5개</small></div>
     <div class="cover"><div><b>${esc(c.badge||'장비 선택 가이드')}</b>${pageHeading(esc(c.title),preview)}<p><strong>${esc(c.lead)}</strong> ${esc(c.answer)}</p>${shortcuts}</div>
     <div class="kit" aria-hidden="true">${pic(first,240)}${products.length>1?pic(products.at(-1),110):''}</div></div>
     <div class="credit"><span>글 <b>장비빨</b></span><span>${c.published?'발행':'작성'} <time datetime="${date}">${date.replaceAll('-','.')}</time></span>${c.modified?`<span>수정 <time datetime="${c.modified}">${c.modified.replaceAll('-','.')}</time></span>`:''}</div>
     ${products.length?`<p class="disclose" data-nosnippet>${esc(notice)}</p>`:''}
     <div class="columns"><aside><div class="itinerary" role="navigation" aria-label="질문 목차"><strong>${esc(c.jumpLabel||'궁금한 질문부터 보기')}</strong>${jumps}</div></aside>
     <div class="read">${rows}
     ${products.length?`<div class="quick" id="picks" tabindex="-1"><h2>${esc(c.summaryTitle||'관련 장비 살펴보기')}</h2><div>${picks}</div></div>`:''}
     <div class="closeup">${picCoach()}<div><h2>${esc(c.closing)}</h2><p>${esc(c.decision)}</p></div></div>
     <div class="refs"><h2>자료와 확인 범위</h2><p>${esc(c.source||'제품 설명과 장비빨 영상에서 확인한 내용을 정리했어요. 사용 상황은 구매를 판단하기 위한 예시예요.')}</p></div>
     <a class="next-guide" data-nav href="${dest(next)}">${pic(product(next.gear[0]))}<span><small>이어서 읽기</small><strong>${esc(next.title)}</strong></span>${icon('arrow')}</a>
     <a class="back" data-nav href="${dest(hub)}">${icon('back')} 블로그 전체 보기</a></div></div></article>`
   }
   if(preview)return {route,main}
   const html=`<!doctype html><html lang="ko" class="detail reading"><head>
   <meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
   <meta http-equiv="x-dns-prefetch-control" content="off"><title>${esc(title)}</title>
   <meta name="description" content="${esc(c.description)}">
   <meta property="og:title" content="${esc(title)}"><meta property="og:description" content="${esc(c.description)}">
   <meta property="og:type" content="${isHub?'website':'article'}"><meta property="og:locale" content="ko_KR">
   ${live?`<link rel="canonical" href="${canonical}">${verification}<meta property="og:url" content="${canonical}"><meta property="og:image" content="${og}"><script type="application/ld+json">${json(data)}</script>`:'<meta name="robots" content="noindex,nofollow">'}
   <link rel="icon" href="${asset('assets/mark.svg')}"><link rel="stylesheet" href="${asset('style.css')}"><link rel="stylesheet" href="${asset('packing.css')}"></head>
   <body id="top">${header(true)}<main class="wrap">${main}</main><footer class="wrap"><b>© 장비빨</b><a href="#top">맨 위로 ↑</a></footer>
   <script src="${asset('reading.js')}"></script></body></html>`
   return {path:c.path,html,modified:isHub?posts.map(p=>p.modified||p.published||p.written).sort().at(-1):c.modified||c.published||c.written}
 }
 return {entries:[hub,...posts].map(render),related,featured,results}
}
