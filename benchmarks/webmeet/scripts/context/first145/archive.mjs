// Validate each archived row all the way back to the frozen networks115
// input/grade pair. No access to a network, interpreter or evaluator.
import assert from 'node:assert/strict'
import {join,resolve,basename} from 'node:path'
import {study,split,total,collection,packets,sha,hash,json,load,header} from '../networks115/io.mjs'
import {keys,count} from '../networks115/aggregate.mjs'
import {assigned,observe} from './trace.mjs'

const token=value=>sha(JSON.stringify(value))
export const inputProof='30ac82a1ce75073e1d0e1c4dda314d180ca6da988289e268ccb85801700a4f7f'
const proof={
  readerAndAssignments:'cc084c1a1a53e4f705c67a602913749c124f55102c2af65997d7b0315ac9f12d',
  scorer:'d92c2b1ede8f5226cde66a43ff4b68f459775bec05e56dd59b470df039cab119',
  settings:'689be182450689e9ab43e8f0067d553b0c0793752e3101a77f6ee9cc02011409'
}

function record(root,spec){
  const [name,report,...extra]=spec.split('=')
  assert(name&&!extra.length)
  const run=resolve(root,name),scores=resolve(root,report??'report-'+name)
  const path=join(scores,'summary.json')
  const summary=json(path)
  assert(summary.allPackets&&!summary.incomplete&&summary.oneCurrent)
  assert.equal(summary.study,study)
  assert.equal(summary.split,split)
  assert.equal(summary.collection,collection)
  assert.equal(summary.packets.length,total)
  assert.equal(summary.assigned,2307)
  assert.equal(summary.families,69)
  assert.equal(token(summary.assignment),proof.readerAndAssignments)
  assert.equal(token(summary.source.code),proof.scorer)
  assert.equal(token(summary.packets.map(p=>[p.input,p.label])),inputProof)
  const [[id,policy],...more]=Object.entries(summary.policies.current)
  assert.equal(more.length,0)
  assert.equal(token(policy),id)
  assert(policy.mode==='wireVSS'&&policy.variant==='joint93'&&policy.condition==='input4')
  assert(policy.actualPredictions&&!policy.teacherForcing&&!policy.reusePrefix)
  assert.deepEqual(policy.reader,summary.assignment.reader)
  const {stage,weights,sidecar,code,sources,...settings}=policy
  assert.equal(token(settings),proof.settings,'Incompatible policy settings')
  const meta={stage,run:basename(run),scores:basename(scores),summary:hash(path),id,weights,sidecar,
    policy,scorer:summary.source}
  return {run,scores,summary,id,policy,meta,original:{},rows:[]}
}

function packet(item,index,input,label){
  const {run,scores,summary,id,policy}=item
  const f=summary.packets[index]
  assert.equal(f.index,index)
  assert.equal(f.input,input)
  assert.equal(f.label,label)
  assert.equal(f.run,hash(header(run,index,'actual')))
  assert.equal(f.score,hash(header(scores,index,'score')))
  assert.equal(f.policy,id)
  const a=load(run,index,'actual'),s=load(scores,index,'score')
  for(const x of [a,s]){
    assert.equal(x.meta.study,study)
    assert.equal(x.meta.split,split)
    assert.equal(x.meta.input,input)
    assert.equal(x.rows.length,f.n)
  }
  assert.deepEqual(a.meta.policy,policy)
  assert.equal(s.meta.run,f.run)
  assert.equal(s.meta.policy,id)
  assert.equal(s.meta.label,label)
  assert.equal(s.meta.raw,f.raw)
  assert.deepEqual(s.meta.source,summary.source)
  return {a:a.rows,s:s.rows}
}

export function joinRuns(root,specs){
  const data=specs.map(spec=>record(root,spec))
  for(const d of data){
    const several=data.filter(item=>item.meta.stage===d.meta.stage).length>1
    d.meta.name=several?d.meta.run:d.meta.stage
  }
  assert.equal(new Set(data.map(d=>d.meta.name)).size,data.length,'Use distinct run names')
  const cache=join(root,'cache'),ids=new Set(),families=new Set()
  for(const i of packets()){
    const q=load(cache,i,'input'),p=load(cache,i,'grade')
    assert.equal(q.meta.grade,p.meta.raw)
    assert.deepEqual(q.rows.map(r=>r.id),p.rows.map(t=>t.id))
    const ih=hash(header(cache,i,'input')),lh=hash(header(cache,i,'grade'))
    for(const plan of p.rows){
      assert(!ids.has(plan.id))
      ids.add(plan.id)
      families.add(plan.family)
    }
    for(const item of data){
      const {a,s}=packet(item,i,ih,lh)
      assert.equal(a.length,p.rows.length)
      for(const [offset,plan] of p.rows.entries()){
        const x=a[offset],g=s[offset],input=q.rows[offset]
        assert.equal(x.id,plan.id)
        assert.equal(g.id,plan.id)
        assert.equal(g.program,plan.program)
        assert.equal(g.family,plan.family)
        assert.equal(g.writer,q.meta.writer)
        for(const key of keys(plan,g.writer))count(item.original,key,plan,g.current)
        const result=observe(input,plan,x.whole,g.current)
        item.rows.push({assignment:{...assigned(input,plan),packet:i,offset},result})
      }
    }
  }
  assert.equal(ids.size,2307)
  assert.equal(families.size,69)
  for(const d of data){
    assert.deepEqual(d.original,d.summary.current)
    assert.equal(d.rows.length,ids.size)
    assert.equal(d.original.all.assignedArrows,4148)
    assert.equal(d.original.edit.assigned,1808)
    assert.equal(d.original.noEdit.assigned,499)
    assert.equal(d.original.all.teacherFailed,95)
  }
  return data
}

const differences=(a,b)=>[...new Set([...Object.keys(a),...Object.keys(b)])]
  .filter(k=>token(a[k]??null)!==token(b[k]??null)).sort()
export function compareSources(before,after){
  const policy=differences(before.policy,after.policy)
  const runner=differences(before.policy.code,after.policy.code)
  const sources=differences(before.policy.sources,after.policy.sources)
  const score=differences(before.scorer,after.scorer)
  return {policy,runner,sources,score,
    matchingSources:!runner.length&&!sources.length&&!score.length,
    matchingSettings:policy.every(k=>['stage','weights','sidecar','sources','code'].includes(k))}
}
