// Pair complete packets only. A stopped worker leaves its job unfinished,
// never an optimistic partial score without the explicit preview flag.
import assert from 'node:assert/strict'
import {resolve,join} from 'node:path'
import {dependencies,editor} from '../networks115/reference.mjs'
import {study,split,source,protocol,total,schedules,packets,own,store,header,save,document,hash} from './io.mjs'
import {matchPolicies,lock} from './contract.mjs'
import {archive} from './archive.mjs'
import {exposure} from './exposure.mjs'
import {stages,summarize} from './aggregate.mjs'
import {measure} from './measure.mjs'
import {markdown} from './report.mjs'

const [cache,prior,current,out,stop=total,...extra]=process.argv.slice(2)
assert(cache&&prior&&current&&out&&!extra.length,
  'Usage: node score.mjs CACHE SKETCH127 ROUNDS131 OUTPUT [exclusivePacketEnd]')
assert.equal(new Set([cache,prior,current,out].map(p=>resolve(p))).size,4)
const sourceFolders={sketch127:prior,rounds131:current}
const code=own('aggregate.mjs','archive.mjs','audit.mjs','contract.mjs','effects.mjs','exposure.mjs',
  'measure.mjs','report.mjs','score.mjs','session.mjs','../networks115/measure.mjs',
  '../networks115/reference.mjs','../networks115/io.mjs','../stories35/effects.mjs',
  '../../../../../docs/model-comparison/reset-consent.mjs')
const {census,policies,batch,actual}=archive(cache)
const index=exposure(),host=await editor(),all=summarize()
const output={study,protocol,split,source,schedules,code,dependencies,lock,policies,
  full:+stop===total,stop:+stop,assignments:census.counts,writer:census.writer,
  exposure:{lexical:census.lexical,phrases:census.phrases,ledger:census.ledger,overlap:census.overlap,
    publicHits:census.publicHits,priorHeld:census.priorHeld,priorThemeExposure:census.priorThemeExposure,
    sections:index.sections,teacher:index.checked,teacherOverlap:census.teacherOverlap},receipts:[]}

for(const i of packets(0,1,stop)){
  const records=batch(i)
  const arms=Object.fromEntries(stages.map(s=>[s,actual(sourceFolders[s],s,records)]))
  matchPolicies(policies.sketch127,policies.rounds131)
  const scores=[]
  for(const [j,label] of records.labels.entries()){
    const {id,opening,family,program,record,writer,openingWriter,spec,context,shared,verified}=label
    const row={id,opening:opening.id,family,program,record,writer,openingWriter,spec,context,shared,verified}
    for(const stage of stages){
      try{row[stage]=await measure(host,index,stage,records.input[j],label,arms[stage].rows[j])}
      catch(e){console.error('Audit failed',i,j,id,stage);throw e}
    }
    all.addCase(label,row)
    scores.push(row)
  }
  const predictions=Object.fromEntries(stages.map(s=>[s,{header:arms[s].header,raw:arms[s].raw}]))
  const sources={...records.receipt,predictions}
  const meta=store(out,i,'score',{study,protocol,split,source,sources,code,lock},scores)
  output.receipts.push({...sources,header:hash(header(out,i,'score')),raw:meta.raw})
}
Object.assign(output,all.finish(output.full))
const summary=document(join(out,'summary.json'),output)
const report=save(join(out,'REPORT.md'),markdown(output))
console.log(JSON.stringify({summary,report,full:output.full,
  conversations:output.conversations.all,followups:output.turns.followup,edits:output.edits.all}))
