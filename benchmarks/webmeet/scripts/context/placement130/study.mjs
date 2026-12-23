// Post-score only. stdout is a JSONL archive. No weights, model or reader are run.
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {join} from 'node:path'
import {gunzipSync} from 'node:zlib'
import {root,cases,read as bytes,sha,hash,checked,lines,modes} from '../carry124/inputs.mjs'
import {verify} from '../carry124/verify.mjs'
import {contract,offers,documentOffers} from './offered.mjs'
import {coverage,diagnostic,geometry,wanted} from './cases.mjs'

const read=(name,base=import.meta.url)=>bytes(name,base)
const [carry,directory]=process.argv.slice(2)
assert(carry&&directory)
const raw=readFileSync(join(directory,'inventory.json'))
const provenance=JSON.parse(raw)
assert.equal(provenance.scope,'train-only')
assert.equal(sha(read('inventory.py')),provenance.sourceFiles['nlu-demo/benchmarks/webmeet/scripts/context/placement130/inventory.py'])
const inventory=lines(gunzipSync(checked(readFileSync(join(directory,'placements.jsonl.gz')),provenance.placements,'training')))
const menu=JSON.parse(checked(read('../../../wireVM-webmeet/tests/lineage/simulation/product38/menu.json',root),
  provenance.sourceFiles['wireVM-webmeet/tests/lineage/simulation/product38/menu.json'],'typed policy contract'))
const code=Object.fromEntries(['study.mjs','offered.mjs','cases.mjs'].map(k=>[k,sha(read(k))]))
const results=[]
for(const name of ['blend86-pages99','paths100-joint105','repair112-joint105']){
  const stage=name.split('-')[0]
  const {source,info,evidence,runs}=verify(name,carry)
  const file=k=>readFileSync(join(carry,name,k))
  const scoreBytes=file('summary.json'),summary=JSON.parse(scoreBytes)
  for(const [key,value] of Object.entries(source))assert.deepEqual(summary.source[key],value)
  assert.deepEqual(summary.source.evidence,JSON.parse(JSON.stringify(evidence)))
  assert.equal(summary.source.score,sha(read('../carry124/score.mjs')))
  assert.equal(summary.source.paired,sha(read('../carry124/paired.mjs')))
  assert.equal(summary.source.proof,info.proof)
  assert.equal(summary.source.effects,info.effects)
  const grades=lines(gunzipSync(checked(file('turns.jsonl.gz'),summary.detail.turns,'grades')))
  const proof=lines(checked(read('proof.jsonl',cases),info.proof,'proof'))
  const goals=lines(checked(read('goals.jsonl',cases),info.goals,'reference calls')).flatMap(s=>s.turns)
  assert.equal(goals.length,84)
  checked(read('../stories35/effects.mjs'),info.effects,'grading')
  const grading=await import('../stories35/effects.mjs')
  const site=new URL('../../../wireVM-webmeet/runs/review/'+name+'/docs/',root)
  const {scripts}=JSON.parse(file('own.json'))
  const api=await contract(site,name,scripts)
  const train=inventory.filter(t=>t.stages.includes(stage)&&t.active)
  assert.equal(train.length,provenance.stages[stage].all.calls)
  assert.equal(source.weights,provenance.stages[stage].model.archive)
  const release={name,stage,source,inventory:sha(raw),training:provenance.placements,
    graded:sha(scoreBytes),proof:info.proof,goals:info.goals,effects:info.effects,code,
    contract:{...api.info,sources:hash(api.info.sources)}}
  const rows=[]
  for(const [i,t] of grades.entries()){
    if(!t.effects.includes('tool.draw-place'))continue
    const ref=proof[i],goal=goals[i]
    assert.equal(t.id,ref.id)
    assert.equal(t.id,goal.id)
    const expected=wanted(ref,goal.calls)
    const geometryCheck=geometry(api,ref,goal.calls,expected,grading,menu)
    const data={story:t.story,turn:t.at+1,id:t.id,message:runs.own[i].raw.say,expected,geometryCheck,
      training:coverage(train,expected),conditions:{}}
    for(const mode of modes){
      const r=runs[mode][i]
      const available=mode==='loadWorld'?documentOffers(runs.certified[i],r,data.conditions.certified.available):
        offers(api,r,expected)
      assert.equal(t[mode].moves[expected.index],grading.changed(ref.effects[expected.index],r.raw.before,r.raw.scene))
      data.conditions[mode]=diagnostic(api,r,expected,t[mode],available,mode)
    }
    rows.push(data)
  }
  assert.equal(rows.length,13)
  results.push({release,rows})
}
for(const result of results)console.log(JSON.stringify(result))
