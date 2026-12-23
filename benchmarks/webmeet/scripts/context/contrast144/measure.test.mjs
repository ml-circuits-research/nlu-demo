// Symbolic unit fixtures only. No reader, model, saved case or example.
import assert from 'node:assert/strict'
import test from 'node:test'
import {measure,negation} from './measure.mjs'
import {pairResult,summarize} from './tables.mjs'
import {digest} from './io.mjs'
import {markdown} from './report.mjs'

const scene={revision:1,serial:1,objects:[{kind:'node',id:'obj1',label:'A',colour:'blue'}],bars:[]}
const sourceOrder=[{value:'A',wires:['w1']},{value:'red',wires:['w2']}]
const q={id:'case',scene,focus:'obj1',whole:{sourceOrder,
  syntax:'@w1 syntax.nominal head="A"\n@w2 syntax.nominal head="red"'}}
const ack={type:'tool.dialog-reply',args:{choice:'speech.ack',source:'user'}}
const set={type:'tool.draw-set',args:{target:'obj1',property:'p.colour',value:'literal.red'}}
const clear={type:'tool.draw-clear',args:{}}
const remark={kind:'remark',operation:'colour',goal:{action:'colour',references:[{object:'obj1'}]},
  message:{body:'A red',aside:null},mention:['A','red'],orderCell:'O0',
  before:digest(scene),delta:null,expectedFocus:'obj1',expectedCalls:[ack]}
const target={...scene,revision:2,objects:[{...scene.objects[0],colour:'red'}]}
const edit={...remark,kind:'edit',expectedCalls:[set],
  delta:{id:'obj1',before:scene.objects[0],after:target.objects[0]}}
function issued(calls=[],board=scene,answer='ack'){
  const receipts=calls.map((c,i)=>({position:i+1,type:c.type,status:c===ack?'done':'changed',rows:[]}))
  return {whole:{clean:true,complete:true,observed:1+calls.length,invoked:true,focus:'obj1',scene:board,
    answer,steps:[{calls,receipts,observations:[]}]}}
}

test('unchanged, silent, requested, refused and committed responses stay distinct',async()=>{
  const quiet=await measure(q,remark,issued([],scene,''))
  assert(quiet.flags.unchangedSilent&&!quiet.flags.cleanSuccess&&!quiet.flags.ackReply)
  const silent=await measure(q,remark,issued([ack],scene,''))
  assert(silent.flags.ackCommitted&&!silent.flags.ackReply&&!silent.flags.cleanSuccess)
  const refused=issued([ack])
  Object.assign(refused.whole.steps[0].receipts[0],{status:'failed',issue:'rejected'})
  const rejected=await measure(q,remark,refused)
  assert(rejected.flags.ackSelected&&!rejected.flags.ackCommitted&&!rejected.flags.cleanSuccess)
  const ok=await measure(q,remark,issued([ack]))
  assert(ok.flags.ackPreserved&&ok.flags.cleanSuccess)
  const changed=await measure(q,remark,issued([ack,set],target))
  assert(changed.flags.unasked&&changed.flags.ackWithEdit&&!changed.flags.cleanSuccess)
  const yes=await measure(q,edit,issued([set],target))
  assert(yes.flags.correctCommand&&yes.flags.cleanSuccess&&pairResult(yes,ok).flags.both)
  const failed=issued([set],target)
  failed.whole.steps[0].interrupted=true
  const interrupted=await measure(q,edit,failed)
  assert(interrupted.flags.correctCommand&&!interrupted.flags.cleanSuccess)
})

test('browser refusal restores the initial drawing without granting success',async()=>{
  const proposal=issued([clear],{...scene,objects:[],revision:2})
  proposal.whole.focus=''
  const r=await measure(q,remark,proposal)
  assert(r.flags.loss&&r.flags.unasked&&r.flags.changed&&r.flags.prompted&&r.flags.blockedByGate)
  assert(!r.flags.postLoss&&!r.flags.postChanged&&!r.flags.postUnasked&&!r.flags.cleanSuccess)
  assert.equal(r.numbers.lostObjects,1)
  assert.equal(r.numbers.postLostObjects,0)
})

test('SOP negation observations use a structural slot and bound roles',()=>{
  const anchors=[{role:'subject',matches:[{start:0,end:0}]},{role:'value',matches:[{start:1,end:1}]}]
  assert.equal(negation(q,{anchors}).scope,'noLocalMark')
  const syntax=q.whole.syntax+'\n@w3 syntax.clause form=imperative verb="V" negation="N" subject=$w1 complement=$w2'
  const marked=[...sourceOrder,{value:'N',wires:['w3']},{value:'V',wires:['w3']}]
  const r=negation({whole:{syntax,sourceOrder:marked}},{anchors})
  assert(r.marked&&r.details.isolatedImperative)
  assert.equal(r.scope,'sameFiniteClause')
})

test('dropped messages cannot improve the paired harm flags',async()=>{
  const yes=await measure(q,edit,issued([set],target))
  const no=await measure(q,remark,issued([ack]))
  const absent=await measure(q,remark,undefined)
  assert.equal(absent.status,'missingRun')
  assert(!pairResult(yes,absent).observed)
  const shared={pair:'p',packet:0,blockedBy:[],dimensions:{scope:'missingAnchors',phase:'verified'}}
  const outcomes=summarize([
    {...shared,id:'a',twin:'b',kind:'edit',repair112:yes,contrast138:yes},
    {...shared,id:'b',twin:'a',kind:'remark',repair112:no,contrast138:absent}])
  assert.equal(outcomes.pairs.all.dropped,1)
  assert.equal(outcomes.pairs.all.matched,0)
  assert.equal(outcomes.pairs.all.repair112.both,1)
  assert.equal(outcomes.pairs.all.contrast138.observed,0)
  assert(!outcomes.pairs.all.transitions)
  assert(markdown({...outcomes,incomplete:true,policies:{},pairCount:1,
    priorRows:0,priorTexts:0,retained:0}).includes('Incomplete recording'))
})
