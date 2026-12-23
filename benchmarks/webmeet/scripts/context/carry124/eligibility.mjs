// Post-score diagnostic. A lower bound specific to the frozen changed() predicate.
// These are necessary before-state conditions for individual points only.
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {join,resolve} from 'node:path'
import {isDeepStrictEqual as same} from 'node:util'
import {gunzipSync} from 'node:zlib'
import {verify} from './verify.mjs'
import {cases,checked,read,sha,hash,lines,modes} from './inputs.mjs'

function identity(scene,object){
  if(object.kind!=='edge')return {kind:object.kind,label:object.label}
  const label=id=>scene.objects.find(o=>o.id===id).label
  return {kind:object.kind,from:label(object.start),to:label(object.end)}
}
export function prerequisite(effect,scene){
  const creation=effect.type==='tool.draw-node'||effect.type==='tool.draw-arrow'
  const key=creation?effect.goal:effect.prior
  // A target might be introduced during this same visitor message. The
  // reference has no prior identity in that case. Do not assume it is lost.
  if(!key)return {reason:null}
  const matches=scene.objects.filter(o=>same(identity(scene,o),key))
  const evidence={key,matches:matches.map(o=>o.id)}
  if(creation)return {...evidence,reason:matches.length?'creationAlreadyPresent':null}
  if(!matches.length)return {...evidence,reason:'missing'}
  if(matches.length>1)return {...evidence,reason:'nonUnique'}
  // A prior match requires the same ID in the after-state. The last clause
  // of changed() requires the corresponding prior property to differ.
  if((effect.type==='tool.draw-scale'||effect.type==='tool.draw-set')&&effect.field&&
      matches[0][effect.field]===effect.value)
    return {...evidence,reason:'alreadySet',field:effect.field,value:effect.value}
  return {...evidence,reason:null}
}

function collect(name,directory){
  const bytes=readFileSync(join(directory,name,'summary.json'))
  const report=JSON.parse(bytes)
  const {source,info,runs,evidence}=verify(name,directory)
  assert.equal(report.name,name)
  for(const [k,value] of Object.entries(source))assert.deepEqual(report.source[k],value)
  assert.deepEqual(report.source.evidence,JSON.parse(JSON.stringify(evidence)))
  assert.equal(report.source.score,sha(read('score.mjs')))
  assert.equal(report.source.paired,sha(read('paired.mjs')))
  assert.equal(report.source.proof,info.proof)
  assert.equal(report.source.effects,info.effects)
  assert.equal(report.protocol.identicalBlankResults,14)
  assert.equal(report.protocol.identicalBlankPolicyProjections,14)
  const file=readFileSync(join(directory,name,'turns.jsonl.gz'))
  const turns=lines(gunzipSync(checked(file,report.detail.turns,'turn grades')))
  const proof=lines(checked(read('proof.jsonl',cases),info.proof,'proof'))
  checked(read('../stories35/effects.mjs'),info.effects,'predicates')
  assert.equal(turns.length,84)
  const rows=[]
  for(const [i,t] of turns.entries()){
    const expected=proof[i]
    assert.equal(expected.id,t.id)
    assert.deepEqual(expected.effects.map(e=>e.type),t.effects)
    for(const mode of modes)assert.equal(runs[mode][i].raw.id,t.id)
    for(const [j,effect] of expected.effects.entries()){
      for(const mode of ['certified','loadWorld']){
        assert.equal(prerequisite(effect,runs[mode][i].raw.before).reason,null)
      }
      const check=prerequisite(effect,runs.own[i].raw.before)
      if(check.reason){
        assert(t.at>0,'Empty openings cannot have inherited obstacles')
        assert.equal(t.own.moves[j],false,'A counted success contradicts a necessary condition')
      }
      if(!t.at)continue
      rows.push({name,story:t.story,id:t.id,position:j+1,type:effect.type,...check,
        priorBoardWrong:!t.before.semantic,ownPass:t.own.pass,
        own:t.own.moves[j],certified:t.certified.moves[j],loadWorld:t.loadWorld.moves[j]})
    }
  }
  assert.equal(rows.length,report.summary.groups.followups.conditions.own.required)
  return {name,rows,summary:sha(bytes),proof:info.proof,turns:report.detail.turns}
}

const count=(rows,f)=>rows.filter(f).length
const distinct=(rows,f)=>new Set(rows.filter(f).map(r=>r.id)).size
function report(sets){
  const print=console.log
  print('# Earlier errors and individual effect points\n')
  print('This is a lower bound on follow-up effect points foreclosed by the actual starting scene under stories35. It does not change a grade. A correct final drawing can still be possible. Each row concerns the same 70 follow-up messages from 14 visible development stories.\n')
  print('An edit with a required prior identity needs exactly one matching object before the message. A creation needs no prior match. A set or scale on the same original ID requires a different old value. Edge identities use both endpoint labels in order. The check leaves all other losses unclassified, including a missing endpoint for a new arrow that might still be created within the message.\n')
  print('| Release | Requested | Missed on Own | Blocked by prior scene | Affected turns | Missing | Non-unique | Already created | Already set | Other misses |')
  print('| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |')
  for(const {name,rows} of sets){
    const misses=count(rows,r=>!r.own),blocked=rows.filter(r=>r.reason)
    const types=['missing','nonUnique','creationAlreadyPresent','alreadySet'].map(k=>count(blocked,r=>r.reason===k))
    print('| '+[name,rows.length,misses,blocked.length,distinct(rows,r=>r.reason),...types,misses-blocked.length].join(' | ')+' |')
  }
  print('\n## What happened to the same blocked points on the restored document?\n')
  print('Both restored inputs pass every prerequisite above. Certified includes prior request and assistant syntax. Document uses loadWorld without those exchange arrays. The last two columns count whole messages, independently of the effect score.\n')
  print('| Release | Blocked points | Recovered on Certified | Recovered on Document | Recovered in both | In neither | Already wrong prior board, turns | Own exact despite blocked points, turns |')
  print('| --- | --- | --- | --- | --- | --- | --- | --- |')
  for(const {name,rows} of sets){
    const lost=rows.filter(r=>r.reason)
    print('| '+[name,lost.length,count(lost,r=>r.certified),count(lost,r=>r.loadWorld),
      count(lost,r=>r.certified&&r.loadWorld),count(lost,r=>!r.certified&&!r.loadWorld),
      distinct(lost,r=>r.priorBoardWrong),distinct(lost,r=>r.ownPass)].join(' | ')+' |')
  }
  print('\nThe remaining misses can also depend on earlier work. The two restored inputs change more than the individual missing object. A blocked point measures a constraint in the grading predicate, and a recovered point measures an observed result under the supplied context.\n')
  print('## Digests\n')
  print('Script SHA-256 '+sha(read('eligibility.mjs'))+'. Reference proof SHA-256 '+sets[0].proof+'.\n')
  for(const {name,rows,summary} of sets)print('- '+name+' summary '+summary+' and effect array '+hash(rows)+'.')
}

if(import.meta.filename===resolve(process.argv[1]??'')){
  const [directory,option]=process.argv.slice(2)
  assert(!option||option==='--jsonl')
  const sets=['blend86-pages99','paths100-joint105','repair112-joint105'].map(name=>collect(name,directory))
  if(option)for(const {rows} of sets)for(const row of rows)console.log(JSON.stringify(row))
  else report(sets)
}
