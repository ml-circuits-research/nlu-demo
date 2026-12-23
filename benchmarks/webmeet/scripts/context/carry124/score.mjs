// Offline only. The full inference records are required before loading either
// the target states or the original effect predicates.
import assert from 'node:assert/strict'
import {isDeepStrictEqual as same} from 'node:util'
import {join} from 'node:path'
import {readFileSync,writeFileSync,existsSync} from 'node:fs'
import {gzipSync} from 'node:zlib'
import {parse} from '../../../../../../wireVM-webmeet/wireVMTools/common/parser.mjs'
import {verify} from './verify.mjs'
import {extra,summarise,turnGrade,stateBefore} from './paired.mjs'
import {modes,control,cases,read,sha,hash,lines,checked,exchangeWires} from './inputs.mjs'

const [name,directory,flag]=process.argv.slice(2)
assert(flag===undefined||flag==='--verify')
const {info,rows,cert,runs,evidence,source}=verify(name,directory)
const checks=checked(read('../stories35/effects.mjs'),info.effects,'effects')
const grading=await import('../stories35/effects.mjs')
const proof=lines(checked(read('proof.jsonl',cases),info.proof,'proof'))
const original=read('stories-grade.json',control(name))
const graded=JSON.parse(original)
assert.equal(graded.source,source.archive)
assert.equal(graded.script,sha(read('../delivery99/journeys.mjs')))
assert.equal(graded.checks,source.check)
assert.equal(proof.length,rows.length)
assert.equal(graded.turns.length,rows.length)

const prior=[],paired=[],replyLog=[]
function replyEvidence({raw,audit},reference,stored){
  const current=audit.detail.afterExchanges
  const live=current.flatMap(x=>x.reply).filter(w=>w.type.startsWith('syntax.'))
  const bodies=audit.detail.circuits?.filter(r=>!r.error).map(r=>r.replySyntax)??[audit.detail.replySyntax]
  return {currentText:raw.text,committedPairs:current.length,currentSyntaxWires:live.length,
    sameVisibleText:raw.text===reference.reply,sameSingleReplySyntax:current.length===1&&
      bodies.length===1&&bodies[0]===reference.replySyntax,sameScopedExchanges:same(current,[stored])}
}
let placements=[],loss=false
for(const [i,{id,story,at,prefix}] of rows.entries()){
  const gold=proof[i]
  assert.equal(gold.id,id)
  assert.equal(gold.before.index,at*2)
  assert.equal(gold.before.history,cert[i].transcript)
  if(!at){placements=[];loss=false}
  else assert.deepEqual(gold.before,proof[i-1].after)
  for(const [k,{request,reply}] of (prefix.transcript??[]).entries()){
    const earlier=i-at+k,ref=proof[earlier]
    assert.equal(ref.id,cert[i].prior[k].id)
    assert(earlier<i&&rows[earlier].story===story)
    assert.deepEqual(reply,exchangeWires(parse,ref.replySyntax,k+1,'assistant'))
    assert.equal(hash(prefix.transcript.slice(0,k+1)),ref.after.history)
    prior.push({current:id,earlier:ref.id,request:hash(request),reply:hash(reply),text:sha(ref.reply),
      replySyntax:sha(ref.replySyntax),history:ref.after.history})
  }
  const {audit,raw}=runs.own[i]
  const before=stateBefore(raw,audit,gold,placements,grading.compare)
  const clock=parse(audit.world,{ordered:true}).find(w=>w.type==='host.clock')
  before.fullDocument=audit.hashes.world===cert[i].world
  before.clock=Number(clock.attrs.turn[0])
  before.clockSame=before.clock===gold.before.index
  before.lastSame=sha(JSON.parse(clock.attrs.last[0]))===cert[i].previousDrawingResult
  before.sameRequestHistory=same(audit.prior.transcript.map(t=>t.request),
    (prefix.transcript??[]).map(t=>t.request))
  const row={id,story,at,before,afterLoss:loss,effects:gold.effects.map(t=>t.type)}
  placements.push(...gold.effects.filter(e=>e.type==='tool.draw-place'))
  for(const mode of modes){
    const {raw:r,audit:a}=runs[mode][i]
    if(mode!=='own'){
      assert.deepEqual(r.before,gold.before.scene)
      assert.equal(a.priorFocus,gold.before.focus)
      assert.equal(a.priorPending,'')
    }
    const grade=turnGrade(r,gold,placements,grading)
    if(mode==='own')assert.deepEqual(grade,graded.turns[i],'Frozen grade mismatch '+id)
    row[mode]={...grade,...extra(r,a,gold)}
  }
  row.firstLoss=!loss&&!row.own.pass
  loss||=!row.own.pass
  row.programSame={ownToCertified:raw.program===runs.certified[i].raw.program,
    loadWorldToCertified:runs.loadWorld[i].raw.program===runs.certified[i].raw.program}
  if(!at){
    row.openingParity=same(raw,runs.certified[i].raw)&&same(raw,runs.loadWorld[i].raw)
    // The blank state must not gain or lose a wire in the low-level path.
    row.openingProjection=same(audit.detail.projections,runs.certified[i].audit.detail.projections)
  }
  paired.push(row)
  if(at<5){
    const stored=rows[i+1].prefix.transcript.at(-1)
    const old=stored.reply.filter(w=>w.type.startsWith('syntax.'))
    const replies={id,originalText:gold.reply,originalSyntax:gold.replySyntax,
      originalSyntaxWires:old.length,historyInputSame:before.historySame,
      originalClockEqualsVisibleAnswer:cert[i+1].previousDrawingResult===sha(gold.reply),
      own:replyEvidence(runs.own[i],gold,stored),
      certified:replyEvidence(runs.certified[i],gold,stored),certifiedPass:row.certified.pass}
    replyLog.push(replies)
  }
}
assert.equal(prior.length,210)
assert.equal(replyLog.length,70)
const summary=summarise(paired)
assert.equal(summary.groups.all.conditions.own.required,info.checks.input4.calls)
assert.equal(summary.actuallyComplete,graded.summary.complete)
assert.equal(summary.finalBoard,graded.summary.final)
for(const group of ['all','openings','followups'])for(const [key,n] of Object.entries(graded.summary[group]))
  assert.equal(summary.groups[group].conditions.own[key],n)
const count=(items,fn)=>items.filter(fn).length
const sum=(items,fn)=>items.reduce((n,r)=>n+fn(r),0)
const replyCount=(rows,mode)=>({earlierTurns:rows.length,originalSyntaxWires:sum(rows,r=>r.originalSyntaxWires),
  currentSyntaxWires:sum(rows,r=>r[mode].currentSyntaxWires),
  sameVisibleText:count(rows,r=>r[mode].sameVisibleText),sameSingleReplySyntax:count(rows,r=>r[mode].sameSingleReplySyntax),
  noCommit:count(rows,r=>!r[mode].committedPairs),multipleCommittedPairs:count(rows,r=>r[mode].committedPairs>1),
  sameScopedExchanges:count(rows,r=>r[mode].sameScopedExchanges)})
const protocol={ownEquivalent:rows.length,originalGrades:graded.turns.length,
  precedingPairs:prior.length,distinctEarlierTurns:replyLog.length,
  certifiedEqualsLoadWorldDocument:rows.length,identicalReaderAndCoordinates:rows.length,
  openers:summary.groups.openings.conditions.own.n,
  identicalBlankResults:count(paired,r=>r.openingParity),
  identicalBlankPolicyProjections:count(paired,r=>r.openingProjection),
  followupsWithSameDocument:count(paired,r=>r.at&&r.before.fullDocument),
  followupsWithSameClockIndex:count(paired,r=>r.at&&r.before.clockSame),
  followupsWithSameLastDrawingResult:count(paired,r=>r.at&&r.before.lastSame),
  followupsWithSamePriorVisitorSyntax:count(paired,r=>r.at&&r.before.sameRequestHistory),
  followupsWithSamePriorTranscript:count(paired,r=>r.at&&r.before.historySame),
  replies:{earlierTurns:replyLog.length,clockEqualsVisibleAnswer:count(replyLog,r=>r.originalClockEqualsVisibleAnswer),
    singleOriginalClause:count(replyLog,r=>exchangeWires(parse,r.originalSyntax,1,'assistant').filter(w=>w.type==='syntax.clause').length===1),
    own:replyCount(replyLog,'own'),certified:replyCount(replyLog,'certified'),
    certifiedPass:replyCount(replyLog.filter(r=>r.certifiedPass),'certified')}}
function save(filename,bytes){
  const path=join(directory,name,filename)
  if(flag||existsSync(path))assert.deepEqual(readFileSync(path),bytes,filename)
  else writeFileSync(path,bytes,{flag:'wx'})
  return sha(bytes)
}
const archive=(name,data)=>save(name+'.jsonl.gz',gzipSync(data.map(row=>JSON.stringify(row)+'\n').join('')))
const detail={turns:archive('turns',paired),history:archive('history',prior),replies:archive('replies',replyLog)}
const report={name,panel:'stories35-visible-development',source:{...source,evidence,proof:info.proof,
  effects:sha(checks),deliveryGrade:sha(original),grading:graded.script,score:sha(read('score.mjs')),paired:sha(read('paired.mjs'))},
  detail,protocol,summary}
save('summary.json',Buffer.from(JSON.stringify(report,null,2)+'\n'))
console.log(name,JSON.stringify({protocol,all:summary.groups.all.conditions,followups:summary.groups.followups}))
assert.equal(protocol.identicalBlankResults,protocol.openers,'Blank request parity failed')
assert.equal(protocol.identicalBlankPolicyProjections,protocol.openers,'Blank input parity failed')
