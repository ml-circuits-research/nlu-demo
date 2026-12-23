// Grading is a separate process. It has no reader, policy or editable VM.
import assert from 'node:assert/strict'
import {existsSync} from 'node:fs'
import {join,resolve} from 'node:path'
import {gzipSync} from 'node:zlib'
import {hash,json,digest,sha,study,collection,split,projection,protocol,schedules,rules,menu,
  header,handover,own,pins,load,store,assertInput,packets,save,document} from './io.mjs'
import {dimensions,summarize,stages} from './tables.mjs'
import {measure,negation} from './measure.mjs'
import {markdown} from './report.mjs'

const [cache,repair,contrast,out,...extra]=process.argv.slice(2)
assert(cache&&repair&&contrast&&out&&!extra.length,'Usage: node score.mjs CACHE REPAIR112 CONTRAST138 NEW_OUTPUT')
assert.equal(new Set([cache,repair,contrast,out].map(p=>resolve(p))).size,4)
const inputs=join(cache,'inputs'),targets=join(cache,'targets')
const readyHash='903bf74b280a5344ecdb5da4096730d2237f76de94952ac2ff0519eac7d081fb'
const population='5ea40ec7afe75e8a374d05e3d96e097c5f149e4cd240e0803430770970de6a74'
const ready=handover(inputs,readyHash)
const file=join(targets,'population.json')
assert.equal(hash(file),population)
const census=json(file)
assert.equal(census.collection,collection)
assert.equal(census.protocol,protocol)
assert.deepEqual(census.schedules,schedules)
assert.deepEqual(census.reader,ready.reader)
const code=own('PROTOCOL.md','score.mjs','measure.mjs','tables.mjs','report.mjs',
  '../order108/grade.mjs','../order108/evidence.mjs','../decomposition90/grade.mjs',
  '../consent113/inspect.mjs','../capacity117/trace.mjs','../../../../../docs/model-comparison/reset-consent.mjs')
assert.equal(code['PROTOCOL.md'],protocol)
const dependencies=pins(['models/common/training/translate.mjs','wireVMTools/common/wires.mjs',
  'wireVMTools/common/parser.mjs','tools/simulation/count104/transaction.mjs',
  'tools/simulation/negation136/syntax.mjs'])
const report={study,split,protocol,collection,schedules,readyHash,population,code,dependencies,
  assigned:census.assigned,pairCount:census.pairs,families:census.families,
  priorRows:census.priorRows,priorTexts:census.priorTexts,retained:census.retained,
  priorThemeExposure:census.priorThemeExposure,policies:{},incomplete:false,missingPackets:[],packets:[]}
let policyBasis
function comparePolicy(p){
  const {weights,sidecar,stage,schedule,...common}=p
  assert.equal(schedule,schedules[stage])
  assert.equal(weights.length,64)
  assert.equal(sidecar.length,64)
  if(stage==='repair112'){
    assert.equal(weights,'850429283a01207bc0bfbac30364a723a9b910ab122e565f413335e5e8368a1b')
    assert.equal(sidecar,'55f38174e6ccb7391249859c3ea629cfc62c7ff2b026dbfcb8410e1270a65706')
  }
  assert.equal(p.mode,'wireVSS')
  assert.equal(p.dataset,menu)
  assert.equal(p.protocol,protocol)
  assert.equal(p.readyHash,readyHash)
  assert.equal(p.condition,'input4')
  assert.equal(p.variant,projection.name)
  assert.deepEqual(p.projection,{base:projection.base,lookup:projection.lookup})
  assert.deepEqual(p.rules,rules)
  assert.deepEqual(p.reader,ready.reader)
  assert.deepEqual(p.code,own('run.mjs'))
  assert(p.actualPredictions&&!p.teacherForcing&&!p.reusePrefix&&p.circuits&&p.acknowledgement)
  assert(p.discussionFocus&&p.nominalSpans&&p.partialResults&&p.sourceOrder)
  assert.equal(p.sources['tests/lineage/simulation/boundary92/weights.json'],projection.weights)
  assert.equal(p.sources['tools/simulation/boundary92/project.mjs'],projection.projector)
  assert.equal(p.sources['tools/simulation/contrasts74/reader.mjs'],ready.readerCode)
  for(const name of ['models/common/training/translate.mjs','wireVMTools/common/wires.mjs'])
    assert.equal(p.sources[name],dependencies[name])
  report.policies[stage]??=p
  assert.deepEqual(p,report.policies[stage])
  policyBasis??=common
  assert.deepEqual(common,policyBasis,'The two runs require the same runtime, reader, host and rules')
}

function predictions(dir,stage,i,src,ids){
  const path=header(dir,i,'actual')
  if(!existsSync(path)){
    report.incomplete=true
    report.missingPackets.push({stage,i,n:ids.length})
    return {rows:[],header:null}
  }
  const {meta,rows}=load(dir,i,'actual')
  assert(meta.study===study&&meta.split===split&&meta.input===src.input)
  assert.equal(meta.policy.stage,stage)
  comparePolicy(meta.policy)
  assert.deepEqual(rows.map(r=>r.id),ids)
  return {rows,header:hash(path),policy:digest(meta.policy)}
}

const results=[],seen=new Set()
for(const i of packets()){
  const src=census.packets[i]
  assert.equal(src.index,i)
  assert.equal(src.input,ready.inputs[i])
  assert.equal(src.input,hash(header(inputs,i,'input')))
  assert.equal(src.grade,hash(header(targets,i,'grade')))
  const q=load(inputs,i,'input'),p=load(targets,i,'grade')
  assert.equal(p.meta.input,src.input)
  assert.equal(q.meta.raw,src.questions)
  assert.equal(p.meta.raw,src.targets)
  const ids=q.rows.map(r=>r.id)
  assert.equal(ids.length,src.n)
  assert.deepEqual(ids,p.rows.map(r=>r.id))
  const a=predictions(repair,stages[0],i,src,ids)
  const b=predictions(contrast,stages[1],i,src,ids)
  const scored=[]
  for(const [j,input] of q.rows.entries()){
    assertInput(input)
    const target=p.rows[j],l=target.provenance
    const {id,pair,twin,kind,phase,blockedBy,packet,index,parent}=l
    assert.equal(id,input.id)
    assert.equal(packet,i)
    assert(l.fold===split&&!l.retained&&!seen.has(id))
    seen.add(id)
    const syntax=negation(input,target)
    const facts={id,pair,twin,kind,packet,index,parent,blockedBy,phase,
      teacherError:l.error,teacher:l.verified,exposure:target.exposure,syntax,
      dimensions:dimensions(target,syntax)}
    const row={...facts,repair112:await measure(input,target,a.rows[j]),
      contrast138:await measure(input,target,b.rows[j])}
    scored.push(row)
    results.push(row)
  }
  const proof=store(out,i,'score',{study,split,protocol,code,dependencies,input:src.input,grade:src.grade,
    repair112:a.header,contrast138:b.header},scored)
  report.packets.push({...src,repair112:a.header,contrast138:b.header,raw:proof.raw,
    score:hash(header(out,i,'score'))})
}
assert.equal(seen.size,1384)
const {outcomes,...tables}=summarize(results)
assert.equal(outcomes.length,692)
assert.equal(tables.pairs['quarantine/yes'].assigned,40)
assert.equal(tables.sides.edit['phase/execution'].assigned,29)
assert.equal(tables.sides.remark['phase/verified'].assigned,692)
for(const stage of stages){
  if(!report.policies[stage])assert(report.incomplete)
  else if(!report.incomplete){
    assert.equal(tables.sides.edit.all[stage].status.missingRun??0,0)
    assert.equal(tables.sides.remark.all[stage].status.missingRun??0,0)
  }
}
if(!report.incomplete)assert.notEqual(report.policies.repair112.weights,report.policies.contrast138.weights)
Object.assign(report,tables)
const raw=outcomes.map(r=>JSON.stringify(r)+'\n').join('')
report.pairEvidence={raw:sha(raw),compressed:save(join(out,'pairs.jsonl.gz'),gzipSync(raw,{level:9}))}
const text=markdown(report)
report.markdown=save(join(out,'report.md'),text)
const summary=document(join(out,'summary.json'),report)
console.log(text)
console.log(JSON.stringify({summary,incomplete:report.incomplete}))
