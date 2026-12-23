// Offline fixtures only. No model, reader, authoring or executor.
import test from 'node:test'
import assert from 'node:assert/strict'
import {join} from 'node:path'
import {hash,json,base} from '../networks115/io.mjs'
import {projector} from './offered.mjs'
import {retry,trace} from './trace.mjs'
import {matching,opportunities,physical,chronological} from './capacity.mjs'

const pair={nodes:['A','B'],arrows:[['A','B']]}
const labels=new Set(['A','B'])
const part={names:labels,direct:labels,aliases:labels}
const a={type:'tool.draw-arrow',args:{from:'obj1',to:'obj1'}}
const skipped={status:'skipped'},failed={status:'failed',issue:'x'}

test('Only the terminal repeated refusal in an interrupted circuit is a retry',()=>{
  const step={calls:[a,a],interrupted:true}
  assert(retry(step,1,skipped,failed))
  assert(!retry(step,1,skipped,{status:'changed'}))
  assert(!retry({...step,interrupted:false},1,skipped,failed))
  assert(!retry({...step,calls:[a,a,a]},1,skipped,failed))
  assert(!retry({...step,calls:[a,{...a,args:{from:'obj1',to:'obj2'}}]},1,skipped,failed))
  assert(!retry(step,1,failed,failed))
})

test('Matching does not reuse a call and handles a forced second choice',()=>{
  const can=(v,slot)=>slot.includes(v)
  assert.equal(matching(pair.nodes,[['A','B']],can),1)
  assert.equal(matching(pair.nodes,[['A','B'],['A']],can),2)
  const c={at:1,circuit:1,nodeUnits:1,slots:[{label:'A'}]}
  const arrow={at:2,circuit:1,arrow:true,available:['A']}
  const late={at:3,circuit:1,nodeUnits:1,slots:[{label:'B'}]}
  const result=opportunities(pair,[c,arrow,late],{parts:[part],whole:part})
  assert.equal(result.direct,2)
  assert.equal(result.timed,false)
  assert.equal(result.ready,0)
  assert.equal(chronological(pair,[c,late,arrow],[part]),true)
  assert.equal(physical(pair,[c,arrow,{nodeUnits:null}]).enough,null)
  assert.equal(physical(pair,[c,arrow,{nodeUnits:3}]).enough,true)
})

test('A new-end alias has a role and is available on its own arrow',()=>{
  const rows=[{circuit:1,arrow:true,slots:[{role:'from'},{role:'to'}]}]
  assert.equal(chronological(pair,rows,[part]),true)
  assert.equal(chronological(pair,rows,[{...part,aliases:new Set(['A'])}]),false)
  const one={...pair,nodes:['A']}
  const right=[{circuit:1,arrow:true,slots:[{role:'from'}]}]
  const wrong=[{circuit:1,arrow:true,slots:[{role:'to'}]}]
  assert.equal(chronological(one,right,[part]),true)
  assert.equal(chronological(one,wrong,[part]),false)
})

test('A refused circuit never publishes a node to the following call',()=>{
  const scene={objects:[]}
  const bad={calls:[{type:'tool.draw-node',args:{name:'literal.A'}}],error:'rolled back',
    receipts:[{position:1,type:'tool.draw-node',rows:['obj1'],status:'changed'}],
    observations:[{id:'obj1',type:'draw.node',slots:[['label','str','A']]}]}
  const next={calls:[a],receipts:[{position:1,type:a.type,...failed}],decisions:2}
  const p={values:new Map([['literal.A','A']])}
  const t=trace({scene},{scene,steps:[bad,next]},{parts:[p,p]})
  assert.equal(t.rows[0].active,false)
  assert.deepEqual(t.rows[1].available,[])
  assert.equal(t.steps[0].end,'failed')
  assert.equal(t.steps[1].end,'stop')
  assert.deepEqual(t.uncertain,[])
})

test('Menu-checked quantity and relation aliases use the original SOP coordinates',async()=>{
  const syntax='@w1 syntax.nominal head="3"'
  const sourceOrder=[{value:'3',first:0,last:0,wires:['w1']}]
  const region={steps:[{}],regions:[[sourceOrder]]}
  for(const [key,tag] of [['quantity','quantity100'],['relation','relation107']]){
    const file=join(base,'tests/lineage/simulation/',tag,'menu.json')
    const policy={projection:{base:'boundary'},reader:{},sources:{},nominalSpans:true,
      [key]:true,[key+'Menu']:hash(file),dataset:json(file).menu.dataset}
    const project=await projector(policy)
    const result=project.read({syntax,sourceOrder},region)
    assert.equal(result.reason,undefined)
    assert(result.whole.direct.has('3'))
    if(policy.quantity)assert.equal(result.whole.numbers.get('num.u0.w1.0'),3)
    else assert.equal(result.whole.fresh.get('new.literal.3'),'3')
    assert(project.read({syntax,sourceOrder},{...region,regions:[[[]]]}).reason)
    assert((await projector({...policy,dataset:'other'})).read().reason)
  }
})
