import assert from 'node:assert/strict'
import {runInNewContext} from 'node:vm'
import {readFileSync} from 'node:fs'
const code=readFileSync(new URL('./signals.js',import.meta.url),'utf8')
for(const campaign of ['jbb009','jbb008','unknown']){
 const events=[], listeners={}
 const dataset={id:'ankle'}
 runInNewContext(code,{URLSearchParams,location:{search:'?utm_source=youtube&utm_medium=video&utm_campaign='+campaign},
  CustomEvent:class{constructor(type,{detail}){assert.equal(type,'jangbippal');this.detail=detail}},
  window:{dispatchEvent:e=>events.push(e.detail)},
  document:{querySelector:()=>({dataset}),querySelectorAll:()=>[{content:{querySelector:()=>({dataset:{episode:'9'}})}}],
    addEventListener:(name,fn)=>{listeners[name]=fn}}})
 const event={target:{closest:()=>({closest:()=>({dataset})})},isTrusted:true}
 listeners.click({...event,isTrusted:false})
 listeners.click({...event,defaultPrevented:true})
 listeners.auxclick({...event,type:'auxclick',button:2})
 assert.equal(events.length,Number(campaign==='jbb009'))
 listeners.click(event)
 listeners.auxclick({...event,type:'auxclick',button:1})
 assert.equal(events.at(-1).campaign,campaign==='jbb009'?campaign:null)
 dataset.id='pad'
 listeners.auxclick({...event,type:'auxclick',button:1})
 assert.equal(events.filter(v=>v.event==='first_shop_click').length,2)
 assert.equal(events.at(-1).campaign,null)
}
