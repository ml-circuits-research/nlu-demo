// Optional independent cross-check for the distinct, named score columns of
// open153. No model, editor, or scorer is invoked. Does not alter titles154.
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {join,resolve} from 'node:path'
import {fileURLToPath} from 'node:url'
import {gunzipSync} from 'node:zlib'
import {schedules,validatePair,hash,json,load,header,digest} from '../open153/contract.mjs'
import {sha} from '../order108/io.mjs'

export function compare(x,g){
  assert.equal(g.status,x.disposition)
  assert.equal(g.observed,x.observed)
  if(!g.observed)return
  assert.deepEqual(g.detail.node,x.titles.map(v=>v.hit))
  assert.equal(g.nodeHits,x.facts.hits)
  assert.equal(g.extraNodes,x.facts.extra)
  assert.equal(g.missingNodes,x.facts.missing)
  assert.equal(g.missingEndpoint,x.facts.missingEdges)
  for(const [key,field] of [['complete','completeSemantic'],['unasked','unasked'],['blocked','blocked']])
    if(Object.hasOwn(x.facts,key))assert.equal(x.facts[key],g[field])
}

export function checkOpen(titles,report){
  const meta=join(titles,'summary.json'),source=join(report,'summary.json')
  const u=json(meta),v=json(source)
  assert.equal(u.study,'titles154')
  assert.equal(u.visibility,'development')
  assert.equal(hash(join(titles,'report.md')),u.report)
  const pop=u.population
  assert.equal(pop.study,'sketch139')
  assert.equal(pop.split,'development')
  assert.equal(v.study,pop.study)
  assert.equal(v.collection,pop.collection)
  assert.equal(v.split,pop.split)
  assert.equal(v.population,pop.proof)
  assert.equal(v.packets.length,pop.packets.length)
  assert.equal(pop.packets.length,96)
  assert.equal(v.assigned,pop.assigned)
  assert.equal(v.assigned,2215)
  assert(v.matched&&v.completePopulation&&!v.incomplete)
  const stages=pop.stages
  assert.equal(stages.length,2)
  assert.deepEqual(v.comparison,validatePair(...stages.map(stage=>stage.stage)))
  for(const stage of stages){
    const label=stage.stage
    assert.equal(stage.name,label)
    assert.equal(v.schedules[label],schedules[label])
    assert.equal(stage.policy.schedule,schedules[label])
    assert.deepEqual(stage.policy,v.policies[label])
    assert.equal(stage.policyHash,digest(v.policies[label]))
    assert.equal(stage.policy.code['studies.json'],v.code['studies.json'])
  }
  assert.notEqual(stages[0].policy.weights,stages[1].policy.weights)
  const bytes=gunzipSync(readFileSync(join(titles,'rows.jsonl.gz')))
  assert.equal(sha(bytes),u.raw.sha256)
  const records=bytes.toString().trimEnd().split('\n')
  assert.equal(records.length,pop.assigned)
  let count=0
  for(const [i,packet] of v.packets.entries()){
    assert.equal(packet.index,i)
    assert.equal(hash(header(report,i,'score')),packet.header)
    const {rows,meta:m}=load(report,i,'score')
    assert.equal(m.study,pop.study)
    assert.equal(m.split,pop.split)
    assert.equal(m.code,digest(v.code))
    assert.equal(m.raw,packet.raw)
    assert.equal(m.population,pop.proof)
    assert.equal(rows.length,packet.count)
    assert.deepEqual([m.input,m.grade],pop.packets[i])
    assert.deepEqual(m.policy,stages.map(s=>s.policyHash))
    for(const key of ['study','split','code','population','input','grade','policy',...stages.map(x=>x.stage)])
      assert.deepEqual(m[key],packet[key])
    for(const stage of stages)assert.equal(m[stage.stage],stage.raw[i])
    for(const [index,row] of rows.entries()){
      const {assignment:a,outcomes}=JSON.parse(records[count++])
      assert.equal(a.packet,i)
      assert.equal(a.index,index)
      assert.equal(a.id,row.id)
      assert.equal(a.program,row.program)
      assert.equal(a.family,row.family)
      assert.equal(a.goals.length,row.nodes)
      for(const stage of stages)compare(outcomes[stage.name],row[stage.stage])
    }
  }
  assert.equal(count,v.assigned)
  return {report:hash(source),titles:hash(meta),pair:v.comparison,count,stages:stages.map(s=>s.policyHash)}
}

if(process.argv[1]&&resolve(process.argv[1])===fileURLToPath(import.meta.url)){
  const [titles,score,...extra]=process.argv.slice(2)
  assert(titles&&score&&!extra.length,'Usage: node open.mjs TITLES REPORT')
  console.log(JSON.stringify(checkOpen(titles,score)))
}
