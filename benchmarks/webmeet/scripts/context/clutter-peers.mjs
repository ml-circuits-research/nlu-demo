// Reuse the registered operation and slot order only. No feedback of a preceding decision.
import assert from 'node:assert/strict'
import {readFileSync,mkdirSync,openSync,writeFileSync,closeSync} from 'node:fs'
import {cases,board,conditions} from './clutter.mjs'
import {budget,sha,readCache,key} from './clutter-meta.mjs'
import {peers} from '../../../../../wireVM-webmeet/tools/context/scale/boards/role-peers.mjs'
import {openModel} from '../../../../../wireVM-webmeet/models/common/release.mjs'
import {constantFeatures} from '../../../../../wireVM-webmeet/models/common/encoder.mjs'
import {sentences} from '../../../../../wireVM-webmeet/models/common/training/translate.mjs'
import {request} from '../../../../../wireVM-webmeet/wireVMTools/common/inference.mjs'
import {start} from '../../../../../wireVM-webmeet/wireVMTools/diagram/scene.mjs'

const root='nlu-demo/benchmarks/webmeet/results/context/clutter'
const dest=root+'/role-peers-v1'
const train='wireVM-webmeet/tests/lineage/context/boards/role-peers-v1/'
const raw=readFileSync(root+'/role-probe-v1/raw.jsonl')
const audit=JSON.parse(readFileSync(root+'/role-probe-v1/audit.json'))
assert.equal(sha(raw),audit.raw)
const schedule=raw.toString().trimEnd().split('\n').map(line=>{
  const {id,condition,operation,arguments:args}=JSON.parse(line)
  return {id,condition,operation,slots:args.map(a=>a.slot)}
})
const history=readFileSync(train+'training.json')
const info=JSON.parse(history)
const weights=['peers','linked'].map(k=>JSON.parse(readFileSync(train+k+'.json')))
assert.equal(info.original,audit.training['training.json'])
for(const w of weights)assert.equal(w.train,sha(history))
const cache=readCache(root+'/reader.jsonl',audit.reader)
const {runtime}=await openModel('wireVSS',{weights:false})
for(const menu of [runtime.host,runtime.lib.config])Object.assign(menu,budget)
const menu=runtime.lib.config
assert.equal(info.dataset,menu.dataset)
assert.equal(info.dim,menu.dim)
const setup=peers(menu,...weights)
const constants=constantFeatures(menu)
const fixtures=new Map(cases.map(c=>[c.id,c]))
mkdirSync(dest)
const out=openSync(dest+'/raw.jsonl','wx')
try{
  let count=0
  for(const {id,condition,operation,slots} of schedule){
    const {labels}=fixtures.get(id)
    const scene=board({id,labels},conditions.find(c=>key(c)===condition))
    const input=cache.rows.get(id)
    assert(!input.readerError)
    const {enc}=request(runtime,start(scene),sentences(input.syntax))
    const project=setup(enc)
    const options=constants.concat(enc.features.slice(0,-1))
    const action=menu.ops.indexOf(operation)
    const decisions=[]
    for(const name of slots){
      const slot=menu.slots[action].indexOf(name)
      assert(action>0&&slot>=0)
      const allowed=[]
      for(let i=0;i<options.length;i++)if(menu.domain[action][slot][enc.types[i]])allowed.push(i)
      const scores=project(allowed.map(i=>options[i]),action,slot)
      const output={slot:name,count:allowed.length}
      for(const [mode,values] of Object.entries(scores)){
        const best=Math.max(...values)
        assert(Number.isFinite(best)&&values.length===allowed.length)
        const winners=allowed.filter((_,i)=>values[i]===best)
        output[mode]={best,ties:winners.length,selected:winners.length===1?enc.handles[winners[0]]:null,
          alternatives:sha(JSON.stringify(values))}
      }
      decisions.push(output)
    }
    writeFileSync(out,JSON.stringify({id,condition,operation,arguments:decisions})+'\n')
    if(++count%100===0)console.log(condition,count)
  }
}finally{closeSync(out);await runtime.lib.close()}
