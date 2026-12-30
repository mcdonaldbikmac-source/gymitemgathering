import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {runInNewContext} from 'node:vm'
const code=readFileSync(new URL('analytics.js',import.meta.url),'utf8')
const id='G-XZP4E3SKXY',origin='https://rocketboybelly.com'
function fixture(site,choice,search=''){
 const listeners={},scripts=[],elements={},cookies=[]
 let reloads=0
 const listen=(name,fn)=>{listeners[name]=fn}
 const window={addEventListener:listen}
 const document={
  referrer:'https://search.naver.com/search.naver?query=private',
  getElementById:key=>elements[key]??={setAttribute(){},scrollIntoView(){},focus(){}},
  createElement:()=>({}),head:{append:s=>scripts.push(s.src)},
  querySelectorAll:()=>[],addEventListener:listen,set cookie(v){cookies.push(v)}
 }
 const localStorage={getItem:()=>choice,setItem:(_,value)=>choice=value}
 const location={origin:site,search,reload:()=>reloads++}
 runInNewContext(code,{URL,URLSearchParams,location,window,document,localStorage})
 const click=(a,overrides={})=>listeners[overrides.type||'click']({isTrusted:true,target:{closest:()=>a},...overrides})
 return {location,window,click,scripts,elements,listeners,cookies,reloads:()=>reloads}
}
const button={matches:()=>true,hostname:'link.coupang.com',dataset:{placement:'top',option:'black'},closest:()=>({dataset:{id:'shaker'}})}
assert.equal(fixture('https://preview.vercel.app','yes').scripts.length,0)
assert.equal(fixture(origin,'no').scripts.length,0)
assert.equal(fixture(origin,'yes').scripts.length,1)
const skipped=fixture(origin,'yes','?query=private')
skipped.location.search=''
skipped.elements['stats-yes'].onclick()
skipped.click(button)
assert.equal(skipped.scripts.length,0)
assert.equal(skipped.window.dataLayer,undefined)
assert.equal(fixture(origin,'yes','?utm_source=youtube&utm_medium=video&utm_campaign=jbb010').scripts.length,1)
const {elements,window,scripts,click,listeners,cookies,reloads}=fixture(origin,null)
assert.equal(elements['stats-choice'].hidden,false)
click(button)
elements['stats-no'].onclick()
click(button)
assert.equal(scripts.length,0)
assert.equal(window.dataLayer,undefined)
elements['stats-settings'].onclick()
elements['stats-yes'].onclick()
elements['stats-yes'].onclick()
assert.deepEqual(scripts,['https://www.googletagmanager.com/gtag/js?id='+id])
assert.equal(window.dataLayer.filter(a=>a[0]==='config'&&a[1]===id).length,1)
const events=()=>window.dataLayer.filter(a=>a[0]==='event')
click(button,{isTrusted:false})
click(button,{defaultPrevented:true})
click(button,{type:'auxclick',button:2})
assert.equal(events().length,0)
click(button)
click({...button,dataset:{placement:'bottom',option:'raspberry'}},{type:'auxclick',button:1})
click({matches:()=>false,origin,pathname:'/gear/pad/',closest:()=>({dataset:{id:'post_hipthrust'}})})
listeners.change({isTrusted:true,target:{matches:()=>true,value:'private search text'}})
assert.deepEqual(Array.from(events(),a=>a[1]),['coupang_click','coupang_click','blog_to_gear','catalog_search'])
assert.equal(events()[0][2].button_position,'top')
assert.equal(events()[1][2].button_position,'bottom')
assert.equal(events()[1][2].gear_option,'raspberry')
assert.equal(events()[2][2].article_id,'hipthrust')
assert.equal(events()[3][2].article_count,0)
assert(!JSON.stringify(window.dataLayer).includes('private'))
elements['stats-no'].onclick()
click(button)
assert.equal(events().length,4)
assert.equal(window['ga-disable-'+id],true)
assert.equal(cookies.length,4)
assert.equal(reloads(),1)
console.log('GA4 동의와 거절, 철회, 태그 단일 로드, 클릭 구분, 검색어 제외 모의 검사 통과')
