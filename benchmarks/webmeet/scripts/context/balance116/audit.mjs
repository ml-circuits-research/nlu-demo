// Offline diagnostic for seen development boards. Preserve every earlier outcome.
// The original reference names are used only for scoring, never for inference.
import {readFileSync} from 'node:fs'
import {createHash} from 'node:crypto'
import {gunzipSync} from 'node:zlib'
import assert from 'node:assert/strict'

const stages=process.argv.slice(2)
assert(stages.length>=2&&new Set(stages).size===stages.length)
const root=new URL('../../../',import.meta.url)
const hash=b=>createHash('sha256').update(b).digest('hex')
const sources={'audit.mjs':hash(readFileSync(import.meta.filename))}
const read=k=>{
  const data=readFileSync(new URL(k,root))
  sources[k]=hash(data)
  return data
}
const count=(items,p)=>items.filter(p).length
const evidence=new Map()
const summaries=[]
const rows=b=>b.toString().trimEnd().split('\n').map(JSON.parse)
function describe(r,kind){
  const desired=r.effects.map((e,i)=>[e,r.hits[i]]).filter(([[k]])=>kind===k)
  const tool='tool.draw-'+kind
  const picks=r.steps.flatMap(s=>s.calls).filter(c=>c.type===tool)
  const ids=new Set(r.before.objects.map(o=>o.id))
  const added=r.scene.objects.filter(o=>o.kind===(kind==='node'?'node':'edge')&&!ids.has(o.id))
  return {required:desired.length,hits:count(desired,d=>d[1]),calls:picks.length,added:added.length,
    newIDs:added.map(o=>o.id),selected:picks.map(c=>c.args)}
}
const scopes=['all','controls','independent','dependent']
for(const stage of stages){
  assert(/^[a-z]+[0-9]+$/.test(stage))
  const observations=[],totals={}
  let weights
  for(const suite of scopes.slice(1)){
    const prefix='results/context/decomposition90/'+stage+'/joint93/'+suite
    const h=JSON.parse(read(prefix+'.json'))
    assert.equal(h.stage,stage)
    assert.equal(h.suite,suite)
    assert.equal(h.variant,'joint93')
    assert(!h.uninvoked&&!h.readerOrRuntimeFailures)
    const raw=gunzipSync(read(prefix+'.jsonl.gz'))
    assert.equal(h.raw,hash(raw))
    weights??=h.weights
    assert.equal(h.weights,weights)
    const runs=rows(raw)
    const cases=read('cases/context/decomposition90/'+suite+'.jsonl')
    assert.equal(hash(cases),h.cases)
    assert.equal(h.success,count(runs,r=>r.success))
    assert.equal(h.n,runs.length)
    const planned=rows(cases)
    assert.equal(runs.length,planned.length)
    for(const [i,r] of runs.entries()){
      assert.equal(r.id,planned[i].id)
      assert.deepEqual(r.effects,planned[i].effects)
      assert.equal(r.effects.length,r.hits.length)
      if(stage===stages[0])evidence.set(r.id,{before:r.before,goal:r.expected})
      assert.deepEqual(evidence.get(r.id),{before:r.before,goal:r.expected})
      observations.push({id:r.id,suite,success:r.success,node:describe(r,'node'),arrow:describe(r,'arrow')})
    }
  }
  for(const kind of ['node','arrow']){
    for(const scope of scopes){
      const relevant=observations.filter(o=>scope==='all'||scope===o.suite)
      for(const wanted of [false,true]){
        const s=relevant.filter(r=>!!r[kind].required===wanted)
        const key=[kind,scope,wanted?'requested':'absent'].join('/')
        const n=field=>s.reduce((t,v)=>t+v[kind][field],0)
        totals[key]={n:s.length,strict:count(s,x=>x.success),requested:n('required'),effects:n('hits'),
          withCalls:count(s,x=>x[kind].calls),calls:n('calls'),withAdditions:count(s,x=>x[kind].added),newIDs:n('added'),
          emittedNoAddition:count(s,x=>x[kind].calls&&!x[kind].added)}
      }
    }
  }
  summaries.push({stage,weights,observations,totals})
}
const paired={}
for(const variant of summaries.slice(1)){
  const changes={}
  for(const kind of ['node','arrow']){
    const changed={addedCalls:[],removedCalls:[],newChanges:[],prevented:[],lost:[],gained:[]}
    for(const [i,a] of summaries[0].observations.entries()){
      const b=variant.observations[i]
      assert.equal(a.id,b.id)
      if(a[kind].required)continue
      if(!a[kind].calls&&b[kind].calls)changed.addedCalls.push(a.id)
      if(a[kind].calls&&!b[kind].calls)changed.removedCalls.push(a.id)
      if(!a[kind].added&&b[kind].added)changed.newChanges.push(a.id)
      if(a[kind].added&&!b[kind].added)changed.prevented.push(a.id)
      if(a.success&&!b.success)changed.lost.push(a.id)
      if(!a.success&&b.success)changed.gained.push(a.id)
    }
    changes[kind]=changed
  }
  paired[variant.stage]=changes
}
console.log(JSON.stringify({description:'Open development, wireVSS joint93, actual selected calls and final new object IDs. An added node may originate from an endpoint or a counted call. Earlier strict grades remain unchanged.',sources,reference:stages[0],paired,summaries}))
