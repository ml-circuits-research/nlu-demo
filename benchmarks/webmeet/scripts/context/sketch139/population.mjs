// The two input4 schedules are cumulative. Count a shared physical source
// once and report the additional sketch127 portion independently.
import assert from 'node:assert/strict'
import {join} from 'node:path'
import {readFileSync} from 'node:fs'
import {base,sha,digest,json,hash,schedules} from './io.mjs'

const stage=join(base,'tests/lineage/simulation')
export function exposure(source){
  const control={}
  for(const [k,pin] of Object.entries(schedules)){
    const path=join(stage,k,'schedule.json')
    assert.equal(hash(path),pin)
    control[k]=json(path)
    assert.deepEqual(control[k].reader,source.reader)
  }
  const {paths100,sketch127}=control
  assert.equal(sketch127.control,schedules.paths100)
  for(const [k,v] of Object.entries(paths100.sources))assert.deepEqual(sketch127.sources[k],v)
  const families=new Set(source.developmentParents)
  const indexed={},syntax=new Map(),previous={}
  let inherited=0
  for(const [key,spec] of Object.entries(sketch127.sources)){
    const kind=Object.hasOwn(paths100.sources,key)?'paths100':'sketch127Added'
    const part=indexed[kind]??={rows:0,withSyntaxDigest:0,fromDevelopmentThemes:0}
    const data=readFileSync(join(base,'runs',key,'input4.jsonl'))
    assert.equal(sha(data),spec.trace,key)
    const rows=data.length?data.toString().trimEnd().split('\n'):[]
    assert.equal(rows.length,spec.rows)
    for(const line of rows){
      const r=JSON.parse(line)
      part.rows++
      if(kind==='paths100'&&source.themeFamilies.has(r.parent))inherited++
      if(families.has(r.parent)){
        assert.equal(kind,'paths100','Development family added to sketch127 training')
        previous[r.parent]=(previous[r.parent]??0)+1
        part.fromDevelopmentThemes++
      }
      if(typeof r.input==='string'&&r.input.length===64){
        part.withSyntaxDigest++
        if(!syntax.has(r.input))syntax.set(r.input,{paths100:0,sketch127Added:0})
        syntax.get(r.input)[kind]++
      }
    }
  }
  assert.equal(indexed.paths100.rows,paths100.rows)
  assert.equal(indexed.paths100.rows+indexed.sketch127Added.rows,sketch127.rows)
  assert.equal(indexed.sketch127Added.rows,source.counts.train.whole)
  assert.equal(inherited,source.inheritedTrainingRows)
  return {indexed,previous,syntax}
}

export function opening(p,r,packet,index,source){
  const t=p.trail[0]
  return {id:p.id,packet,index,program:p.program,before:digest(p.scene),after:t.effect,
    focus:t.focus,source,record:digest(r)}
}

// Missing answers and previously rejected readings remain unavailable. No
// writer request or reader call is attempted here.
export function reading(r){
  if(r.reading){
    const {syntax,sourceOrder,say}=r.reading
    assert(syntax&&sourceOrder?.length&&say&&say===r.say)
    return {via:'archive',whole:{syntax,sourceOrder}}
  }
  if(r.phase==='message'){
    assert(!r.say)
    return {via:'missing',whole:null}
  }
  assert(r.phase==='reading'&&r.say&&r.error)
  return {via:'readingError',whole:{error:r.error}}
}

export function target(p,r,provenance,via,seen){
  assert.equal(p.key,p.program)
  assert.equal(p.fold,'development')
  assert.equal(p.zone,'sketch127')
  assert.equal(p.context.kind,'blank')
  assert.equal(p.trail.length,1)
  assert.equal(p.id,r.id)
  assert.equal(p.family,r.parent)
  assert.equal(p.fold,r.fold)
  assert.equal(p.program,r.program)
  assert.equal(p.goals.length,r.goals)
  const {effect,focus,calls,proof}=p.trail[0]
  assert.equal(proof.before,provenance.before)
  assert.equal(effect,p.steps.at(-1).effect)
  assert.equal(focus,p.steps.at(-1).focus)
  assert.equal(p.program,digest([p.scene,p.focus,[calls]]))
  assert.equal(!!r.names?.complete,r.verified.names)
  if(r.verified.whole){
    assert(r.whole.verified&&r.verified.names&&r.whole.result.replySyntax&&r.whole.result.exchange)
    assert.equal(r.whole.result.afterDigest,effect)
    assert.equal(r.whole.result.say,r.say)
    assert.equal(digest(r.whole.result.scene),provenance.before)
  }else assert(r.phase&&r.error)
  const nodes=p.goals.flatMap(g=>g.create),styles=p.goals.flatMap(g=>g.styles)
  const arrows=p.goals.filter(g=>g.kind==='relation').map(g=>[g.from,g.to])
  const edits=nodes.length+styles.length+arrows.length
  assert.equal(edits,calls.length)
  assert.equal(nodes.length,p.spec.n)
  assert.equal(nodes.length,new Set(nodes).size)
  assert.equal(arrows.length,new Set(arrows.map(digest)).size)
  const shared=nodes.filter(label=>arrows.filter(edge=>edge.includes(label)).length>1)
  const single=r.names?.items.filter(z=>shared.includes(z.label)&&z.match.length===1).length
  const repeated=r.names?.items.filter(z=>shared.includes(z.label)&&z.match.length>1).length
  const {kind,graph,layout,traversal}=p.context
  return {id:p.id,opening:provenance,family:p.family,program:p.program,kind,graph,layout,traversal,
    via,teacher:r.verified,phase:r.phase??'verified',priorError:r.error??null,
    spec:p.spec,first:r.names?.first??'absent',shared:{total:shared.length,single,repeated},
    parts:p.goals.length,edits,nodes,styles,arrows,expectedCalls:calls,before:proof.before,after:effect,
    expectedFocus:focus,text:!!r.say,textHash:r.say?sha(r.say):null,partMismatch:false,seen}
}
