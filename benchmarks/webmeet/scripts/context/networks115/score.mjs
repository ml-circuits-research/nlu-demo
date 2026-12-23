// Offline scoring only. The candidate process has already ended.
import assert from 'node:assert/strict'
import {existsSync} from 'node:fs'
import {join,resolve,relative} from 'node:path'
import {isDeepStrictEqual as same} from 'node:util'
import {study,split,total,collection,packets,own,base,sha,hash,load,header,store,document,save} from './io.mjs'
import {reference,editor,dependencies,checkCache} from './reference.mjs'
import {grade} from './measure.mjs'
import {keys,count,pair} from './aggregate.mjs'
import {markdown} from './report.mjs'

const [cache,actual,dest,stop=total,before,...extra]=process.argv.slice(2)
assert(cache&&actual&&dest&&!extra.length,'Usage: node score.mjs CACHE RUN REPORT [stop [EARLIER_RUN]]')
const paths=[cache,actual,dest,...before?[before]:[]].map(p=>resolve(p))
assert.equal(new Set(paths).size,paths.length)
const source={code:own('score.mjs','measure.mjs','reference.mjs','aggregate.mjs','report.mjs',
  '../stories35/effects.mjs','../../../../../docs/model-comparison/reset-consent.mjs'),dependencies}
const directories=Object.fromEntries(Object.entries({cache,actual,before}).filter(([,p])=>p)
  .map(([k,p])=>[k,relative(resolve(base,'..'),resolve(p))]))
const host=await editor()
const ids=new Set(),families=new Set()
const report={study,split,collection,source,directories,allPackets:+stop===total,
  packets:[],assignment:null,policies:{current:{},before:{}},current:{},before:{},paired:{},incomplete:false}

function predictions(dir,i,input,side){
  if(!dir)return null
  if(!existsSync(header(dir,i,'actual'))){report.incomplete=true;return null}
  const {meta,rows}=load(dir,i,'actual')
  assert.equal(meta.study,study)
  assert.equal(meta.split,split)
  assert.equal(meta.input,input)
  const p=meta.policy
  assert(p.actualPredictions&&!p.teacherForcing&&p.mode==='wireVSS')
  assert.deepEqual(p.reader,report.assignment.reader)
  assert.equal(p.condition,'input4')
  const key=sha(JSON.stringify(p))
  report.policies[side][key]=p
  return {key,rows,receipt:hash(header(dir,i,'actual'))}
}

for(const index of packets(0,1,stop)){
  const inputs=load(cache,index,'input'),labels=load(cache,index,'grade')
  checkCache(inputs,labels)
  const {code,reader,readerCode,plans,writer,campaign,stream}=inputs.meta
  const assignment={code,reader,readerCode,plans}
  report.assignment??=assignment
  assert.deepEqual(report.assignment,assignment)
  const input=hash(header(cache,index,'input')),label=hash(header(cache,index,'grade'))
  const now=predictions(actual,index,input,'current'),prior=predictions(before,index,input,'before')
  for(const t of [now,prior])if(t)assert.deepEqual(t.rows.map(x=>x.id),inputs.rows.map(x=>x.id))
  const graded=[]
  for(const [i,q] of inputs.rows.entries()){
    const p=labels.rows[i]
    assert(!ids.has(q.id))
    ids.add(q.id)
    families.add(p.family)
    const goal=reference(host,q,p)
    const score=run=>grade(q,p,goal,run?.rows[i].whole)
    const current=await score(now)
    const previous=before?await score(prior):null
    for(const k of keys(p,writer)){
      count(report.current,k,p,current)
      if(previous){
        count(report.before,k,p,previous)
        pair(report.paired,k,previous,current)
      }
    }
    const {id,family,program,kind,graph,layout,parts,edits,via,teacher}=p
    graded.push({id,family,program,kind,graph,layout,parts,edits,via,teacher,writer,expectedCalls:p.expectedCalls.length,
      current,before:previous})
  }
  const proof={study,split,source,input,label,run:now?.receipt??null,policy:now?.key??null,
    baseline:prior?.receipt??null,baselinePolicy:prior?.key??null}
  const meta=store(dest,index,'score',proof,graded)
  report.packets.push({index,n:graded.length,stream,campaign,input,label,score:hash(header(dest,index,'score')),
    raw:meta.raw,run:proof.run,baseline:proof.baseline,policy:proof.policy,baselinePolicy:proof.baselinePolicy})
}

report.assigned=ids.size
report.families=families.size
if(report.allPackets){
  assert.equal(report.assigned,2307)
  assert.equal(report.families,69)
  assert.equal(report.current.edit.assigned,1808)
  assert.equal(report.current.noEdit.assigned,499)
  assert.equal(report.current.all.teacherFailed,95)
}
const differences=(a,b)=>[...new Set([...Object.keys(a),...Object.keys(b)])].sort().filter(k=>!same(a[k],b[k]))
const current=Object.values(report.policies.current),prior=Object.values(report.policies.before)
report.oneCurrent=current.length===1
report.oneBefore=prior.length===1
if(report.oneCurrent&&report.oneBefore){
  const a=prior[0],b=current[0]
  report.differences={policy:differences(a,b),sources:differences(a.sources,b.sources),
    runner:differences(a.code,b.code)}
  report.matchedSettings=report.differences.policy.every(k=>['stage','weights','sidecar'].includes(k))
}
const md=markdown(report)
report.markdown=save(join(dest,'report.md'),md)
const digest=document(join(dest,'summary.json'),report)
console.log({assigned:report.assigned,families:report.families,incomplete:report.incomplete,
  oneCurrent:report.oneCurrent,matchedSettings:report.matchedSettings,digest})
console.log(md.split('\n').slice(0,22).join('\n'))
