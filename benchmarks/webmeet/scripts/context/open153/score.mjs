// This process has no candidate loader. Reference, effects, confirmation
// handling and denominators use the existing directed-network benchmark.
import assert from 'node:assert/strict'
import {existsSync} from 'node:fs'
import {join,resolve} from 'node:path'
import {editor,reference,dependencies} from '../networks115/reference.mjs'
import {base,split,study,collection,total,schedules,projection,packets,load,header,hash,json,store,
  save,document,digest,code as own,assertInput,validatePair} from './contract.mjs'
import {schedules as populationSources} from '../sketch139/io.mjs'
import {groups,measure,comparePair} from '../sketch139/measure.mjs'
import {markdown} from '../sketch139/report.mjs'

const [cache,prior,current,out,earlier,later,...extra]=process.argv.slice(2)
assert(cache&&prior&&current&&out&&!extra.length,'Usage: node score.mjs CACHE PRIOR CURRENT OUTPUT BASELINE CANDIDATE')
const stop=total,comparison=validatePair(earlier,later)
assert.equal(new Set([cache,prior,current,out].map(k=>resolve(k))).size,4)
const targets=join(cache,'targets')
const population='859a83a6f7c47ac2ff3c88b021e0585b0189fb3303daa8b7e8b20d2b540c5906'
assert.equal(hash(join(targets,'population.json')),population)
const census=json(join(targets,'population.json'))
assert.equal(census.collection,collection)
assert.deepEqual(census.schedules,populationSources)
const code=own('PROTOCOL.md','score.mjs','../sketch139/PROTOCOL.md',
  '../sketch139/report.mjs','../sketch139/measure.mjs',
  '../networks115/measure.mjs','../networks115/reference.mjs','../networks115/aggregate.mjs',
  '../stories35/effects.mjs','../../../../../docs/model-comparison/reset-consent.mjs')
const report={study,split,population,collection,comparison,schedules,code,dependencies,policies:{},
  completePopulation:+stop===total,incomplete:false,packets:[],before:{},after:{},paired:{},
  exposure:{publicHits:census.publicHits,internalOverlap:census.internalOverlap,
    inheritedThemeRows:census.inheritedThemeRows,syntaxIndex:census.syntaxIndex,
    syntaxOverlap:census.syntaxOverlap,families:census.families},handover:census.handover}

function predictions(dir,stage,index,source,ids){
  const file=header(dir,index,'actual')
  if(!existsSync(file)){
    throw Error('Missing candidate packet '+file)
  }
  const {meta,rows}=load(dir,index,'actual')
  const policy=meta.policy
  assert(meta.study===study&&meta.split===split&&meta.input===source.input)
  assert.equal(policy.stage,stage)
  assert.equal(policy.schedule,schedules[stage])
  assert(policy.mode==='wireVSS'&&policy.actualPredictions&&!policy.teacherForcing&&!policy.reusePrefix)
  assert.equal(policy.condition,'input4')
  assert.equal(policy.variant,projection.name)
  assert(policy.circuits&&policy.nominalSpans&&policy.partialResults&&policy.discussionFocus)
  assert.deepEqual(policy.projection,{base:projection.base,lookup:projection.lookup})
  assert.equal(policy.sources['tests/lineage/simulation/boundary92/weights.json'],projection.weights)
  assert.equal(policy.sources['tools/simulation/boundary92/project.mjs'],projection.projector)
  assert.deepEqual(policy.reader,census.reader)
  assert.deepEqual(rows.map(q=>q.id),ids)
  report.policies[stage]??=policy
  assert.deepEqual(policy,report.policies[stage])
  return {rows,receipt:hash(file),signature:digest(policy)}
}
const host=await editor(),ids=new Set(),families=new Set()
for(const i of packets(0,1,stop)){
  const src=census.packets[i]
  assert.equal(src.i,i)
  assert.equal(hash(header(cache,i,'input')),src.input)
  assert.equal(hash(header(targets,i,'grade')),src.grade)
  const inputs=load(cache,i,'input'),grades=load(targets,i,'grade')
  assert.equal(grades.meta.input,src.input)
  assert.equal(inputs.rows.length,src.count)
  const keys=inputs.rows.map(q=>q.id)
  assert.deepEqual(keys,grades.rows.map(p=>p.id))
  const a=predictions(prior,earlier,i,src,keys)
  const b=predictions(current,later,i,src,keys)
  const scored=[]
  for(const [j,q] of inputs.rows.entries()){
    assertInput(q)
    const p=grades.rows[j]
    assert(!ids.has(q.id))
    ids.add(q.id)
    families.add(p.family)
    const target=reference(host,q,p)
    const score=async row=>{
      if(row&&!q.whole?.syntax)assert(!row.whole.invoked&&!row.whole.scene)
      return measure(q,p,target,row?.whole)
    }
    const before=await score(a.rows[j]),after=await score(b.rows[j])
    for(const key of groups(p,src.writer))comparePair(report,key,p,before,after)
    const {id,program,family,phase,graph,edits,via,teacher,first}=p
    scored.push({id,family,program,packet:i,index:p.opening.index,graph,edits,phase,via,teacher,first,
      nodes:p.nodes.length,arrows:p.arrows.length,styles:p.styles.length,[earlier]:before,[later]:after})
  }
  const proof={study,split,population,input:src.input,grade:src.grade,code:digest(code),
    [earlier]:a.receipt,[later]:b.receipt,policy:[a.signature??null,b.signature??null]}
  const result=store(out,i,'score',proof,scored)
  report.packets.push({index:i,count:result.n,...proof,header:hash(header(out,i,'score')),raw:result.raw})
}
report.assigned=ids.size
report.familyCount=families.size
if(report.completePopulation){
  assert.equal(ids.size,census.assigned)
  assert.deepEqual(families,new Set(Object.keys(census.families)))
  for(const group of [report.before,report.after]){
    assert.equal(group.all.available,census.available)
    assert.equal(group['edit/teacher/passed'].assigned,census.verified)
    assert.equal(group['edit/teacher/failed'].assigned,census.assigned-census.verified)
    for(const [family,r] of Object.entries(census.families))assert.equal(group['family/'+family].assigned,r.assigned)
  }
}
assert(!report.incomplete&&report.policies[earlier]&&report.policies[later])
const comparable=({weights,sidecar,stage,schedule,...rest})=>rest
const a=report.policies[earlier], b=report.policies[later]
assert.notEqual(a.weights,b.weights)
assert.deepEqual(comparable(a),comparable(b),'Incompatible policy settings or executable sources')
report.matched=true
const text=markdown(report).replace('paths100 → sketch127',earlier+' → '+later)
report.markdown=save(join(out,'report.md'),text)
const token=document(join(out,'summary.json'),report)
console.log({assigned:report.assigned,families:report.familyCount,matched:report.matched,
  completePopulation:report.completePopulation,completeStrict:[report.before.all.completeStrict,report.after.all.completeStrict],token})
