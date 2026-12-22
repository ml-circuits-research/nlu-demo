// Supplied operations only. This development diagnostic cannot apply an edit.
import assert from 'node:assert/strict'
import {readFileSync,mkdirSync,openSync,writeFileSync,closeSync} from 'node:fs'
import {cases,board,conditions} from './clutter.mjs'
import {budget,sha,readCache,key} from './clutter-meta.mjs'
import {probes} from '../../../../../wireVM-webmeet/tools/context/scale/boards/role-probe.mjs'
import {openModel} from '../../../../../wireVM-webmeet/models/common/release.mjs'
import {constantFeatures} from '../../../../../wireVM-webmeet/models/common/encoder.mjs'
import {sentences} from '../../../../../wireVM-webmeet/models/common/training/translate.mjs'
import {request} from '../../../../../wireVM-webmeet/wireVMTools/common/inference.mjs'
import {start} from '../../../../../wireVM-webmeet/wireVMTools/diagram/scene.mjs'

const root='nlu-demo/benchmarks/webmeet/results/context/clutter'
const out=root+'/role-probe-v1'
const training='wireVM-webmeet/tests/lineage/context/boards/role-probe-v1/'
const source=file=>readFileSync(training+file+'.json')
const info=JSON.parse(source('training'))
const [pooled,roles]=['pooled','roles'].map(k=>JSON.parse(source(k)))
assert.equal(info.split,'train')
assert.equal(pooled.train,sha(source('training')))
assert.equal(roles.train,pooled.train)
assert.equal(pooled.mode,'pooled')
assert.equal(roles.mode,'roles')
const model=probes(info.dim,pooled,roles)
const cache=readCache(root+'/reader.jsonl','c07ae536d564995e7ea2d3d155fa6f271d511e70a4fb9b71026d63ee25ef4bcf')
const {runtime}=await openModel('wireVSS',{weights:false})
for(const menu of [runtime.host,runtime.lib.config])Object.assign(menu,budget)
const menu=runtime.lib.config
assert.equal(menu.dataset,info.dataset)
assert.equal(info.dim,menu.dim)
const constants=constantFeatures(menu)
const items=cases.filter(c=>c.expected.length===1)
assert.equal(items.length,250)
const selected=conditions.filter(c=>['short','256-middle','1000-middle','4000-middle'].includes(key(c)))
assert.equal(selected.length,4)
mkdirSync(out)
const handle=openSync(out+'/raw.jsonl','wx')
const given={connect:'arrow',colour:'set',shape:'set',grow:'scale',shrink:'scale',rename:'rename'}

function result(scores,allowed,handles){
  const best=Math.max(...scores)
  assert(Number.isFinite(best))
  const winners=allowed.filter((_,i)=>scores[i]===best)
  return {best,ties:winners.length,selected:winners.length===1?handles[winners[0]]:null,
    alternatives:sha(JSON.stringify(scores))}
}

try{
  for(const cond of selected){
    for(const c of items){
      const reading=cache.rows.get(c.id)
      // The supplied operation and slot are the same as the fixture's reachability check.
      const {op,target,value}=c.expected[0]
      const action=menu.ops.indexOf('tool.draw-'+given[op])
      assert(action>0)
      const scene=board({id:c.id,labels:c.labels},cond)
      const answer={id:c.id,group:c.group,condition:key(cond),syntax:reading.syntaxSha256,
        operation:menu.ops[action],readerError:reading.readerError,arguments:[]}
      if(!reading.readerError){
        const {enc}=request(runtime,start(scene),sentences(reading.syntax))
        const inputs=enc.features.slice(enc.worldCount,-1)
        const options=constants.concat(enc.features.slice(0,-1))
        assert.equal(options.length,enc.handles.length-1)
        for(const [slot,label] of (op==='connect'?[target,value]:[target]).entries()){
          const allowed=[]
          for(let i=0;i<options.length;i++)if(menu.domain[action][slot][enc.types[i]])allowed.push(i)
          const predictions=model(inputs,allowed.map(i=>options[i]),action,slot)
          const measured=Object.fromEntries(Object.entries(predictions).map(([k,scores])=>
            [k,result(scores,allowed,enc.handles)]))
          // Resolve the labelled address only after all candidate scores are recorded.
          const expected=scene.objects.find(o=>o.label===label).id
          assert(allowed.includes(enc.handles.indexOf(expected)))
          answer.arguments.push({slot:menu.slots[action][slot],count:allowed.length,expected,...measured})
        }
      }
      writeFileSync(handle,JSON.stringify(answer)+'\n')
    }
    console.log(key(cond),items.length)
  }
}finally{closeSync(handle);await runtime.lib.close()}
