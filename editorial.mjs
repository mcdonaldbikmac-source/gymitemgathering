import {featuredGuides} from './blog.mjs'
import {pathToFileURL} from 'node:url'
import {createHash} from 'node:crypto'
import {readFileSync,writeFileSync} from 'node:fs'
const load=file=>JSON.parse(readFileSync(file,'utf8'))
const hash=value=>createHash('sha256').update(JSON.stringify(value)).digest('hex')
const today=new Intl.DateTimeFormat('sv-SE',{timeZone:'Asia/Seoul'}).format(new Date())
const date=v=>/^\d{4}-\d\d-\d\d$/.test(v)&&v<=today&&new Date(v).toISOString().slice(0,10)===v
const valid=v=>typeof v==='string'&&v.trim().length>0
export function prepare(items,{record=false,publish=[]}={}){
 const history=load('editorial.json'), guides=load('guides.json'), measured=load('measurements.json')
 const byId=new Map(items.map(p=>[p.slug,p]))
 const dates={}
 function stamp(key,body){
   let row=history[key]
   const digest=hash(body)
   if(!row&&publish.includes(key))row=history[key]={datePublished:today}
   if(!row)return {}
   if(row.digest!==digest){
     if(!record)throw Error('본문 변경일 기록 필요  '+key+'  npm run record')
     row.dateModified=today
     row.digest=digest
   }
   if(!date(row.datePublished)||!date(row.dateModified)||row.datePublished>row.dateModified)throw Error('발행일 검토 '+key)
   return {datePublished:row.datePublished,dateModified:row.dateModified}
 }
 for(const slug of [...publish,...Object.keys(measured)])if(!byId.has(slug))throw Error('제품 없음 '+slug)
 for(const p of items){
   const g=guides[p.slug],m=measured[p.slug]
   if(!g||!valid(g.title)||!Array.isArray(g.shorts))throw Error('검색 제목과 영상 확인 '+p.slug)
   const links=[g.more]
   if(g.food&&byId.has(g.food[0]))links.push(g.food)
   const targets=new Set([p.slug,p.related])
   for(const [to,why,label] of links){
     if(targets.has(to)||!byId.has(to)||!valid(why)||!valid(label))throw Error('문맥 링크 확인 '+p.slug)
     targets.add(to)
   }
   const sections=new Set(),videos=new Set()
   for(const [i,j] of g.shorts){
     if(![0,1].includes(i)||!Number.isInteger(j)||!p.videos[j]?.[2].startsWith('shorts/')||sections.has(i)||videos.has(j))throw Error('문단별 쇼츠 확인 '+p.slug)
     sections.add(i); videos.add(j)
   }
   if(m&&(!date(m.date)||(m.option!==p.option&&!(p.slug==='shaker'&&p.other&&m.option==='블랙 · 650ml · 1개'))||![m.metric,m.unit,m.instrument,m.conditions,m.limits].every(valid)||
     !/^[a-f0-9]{64}$/.test(m.proofSha256)||!Array.isArray(m.values)||!m.values.length||!m.values.every(n=>Number.isFinite(n)&&n>0)))throw Error('실측 근거 확인 '+p.slug)
   const {checked,keywords,groups,moves,extra,description,question,...body}=p
   body.description=g.description||description
   p.guide={title:g.title,description:g.description,links,shorts:g.shorts,example:g.example,measurement:m}
   dates[p.slug]=stamp(p.slug,[body,p.guide,byId.get(p.related)?.title])
 }
 dates.home=stamp('home',[featuredGuides,items.filter(p=>dates[p.slug].datePublished).map(p=>[p.slug,p.name,p.product,p.activity,p.groups,p.moves,p.question])])
 if(record)writeFileSync('editorial.json',JSON.stringify(history,null,2)+'\n')
 return dates
}
if(process.argv[1]&&import.meta.url===pathToFileURL(process.argv[1]).href){
 const items=load('products.json')
 const args=process.argv.slice(2)
 if(args.length&&args[0]!=='--publish')throw Error('발행 대상 확인')
 prepare(items,{record:true,publish:args.slice(1)})
}
