// Synthetic records for the post-run checker only. No strategy or reader.
import test from 'node:test'
import assert from 'node:assert/strict'
import {editor} from '../networks115/reference.mjs'
import {assembleCircuits} from '../../../../../../wireVM-webmeet/models/common/circuit-policy.mjs'
import {sentences} from '../../../../../../wireVM-webmeet/models/common/training/translate.mjs'
import {context} from '../../../../../../wireVM-webmeet/wireVMTools/common/vm.mjs'
import {edit} from '../../../../../../wireVM-webmeet/wireVMTools/diagram/scene.mjs'
import {record} from '../../../../../../wireVM-webmeet/wireVMTools/common/receipts.mjs'
import {view,handle} from '../../../../../../wireVM-webmeet/wireVMTools/common/state.mjs'
import {wire,turn,atom,ref,str} from '../../../../../../wireVM-webmeet/wireVMTools/common/wires.mjs'
import {digest} from './io.mjs'
import {audit} from './audit.mjs'
import {measure} from './measure.mjs'
import {empty,snapshot,scoped,drawing,region,decision} from './session.mjs'
import {summarize} from './aggregate.mjs'
import {markdown} from './report.mjs'

const host=await editor()
const input={syntax:'@x syntax.name text="A"',sourceOrder:[1]}
const syntax=sentences(input.syntax,input.sourceOrder)
const replySyntax='@r syntax.token text="B"'
const call=(type,args)=>({type:'tool.draw-'+type,args})
const make=name=>call('node',{name:'literal.'+name})
const readingHash=region(syntax)

function fixture(state,item){
  const before=snapshot(state),added=item.type==='tool.draw-node'
  const [scene,focus]=added?edit(host,state.scene,'node',{name:item.args.name.slice(8)}):edit(host,state.scene,'clear',{})
  const observations=[
    wire('t1',item.type,...Object.entries(item.args).map(([k,v])=>ref(k,v))),
    wire('d1','draw.revision',atom('number',scene.revision),ref('by','t1'))]
  if(added)observations.push(handle(scene.objects.at(-1)),view(host,'d2',scene.objects.at(-1),'d1'))
  observations.push(wire('d3','draw.result',ref('by','t1'),ref('revision','d1'),
    atom('status','changed'),str('text','B'),...added?[]:state.scene.objects.map(o=>str('removed',o.id))))
  const request=scoped(turn(syntax[0],state.index,'user'),'past.'+(state.index/2+1)+'.')
  const reply=scoped(turn(sentences(replySyntax)[0],state.index+1,'assistant'),
    'past.'+(state.index/2+1)+'.assistant.')
  const appended=[{request,reply}]
  const session={...state,scene,focus,index:state.index+2,back:[...state.back,[state.scene,state.focus]],
    transcript:[...state.transcript??[],...appended]}
  const physical={world:1,length:2,sha256:digest([before.identity,item.type])}
  const prefix={context:{condition:'input4',history:before.history,turns:before.speakers,world:1},
    drawing:drawing(context(host,state)),input:physical,request:digest(request),features:digest(physical),
    historyIds:before.historyIds}
  const step={before,after:snapshot(session),previousStable:true,calls:[item],observations,
    receipts:[record(1,item.type,observations)],signals:2,decisions:2,partial:false,changed:true,scene,
    syntax:readingHash,prefixes:[prefix],response:'B',presentation:{text:'B'},replySyntax,appended}
  return {step,session}
}
async function visit(state,items){
  const steps=[],pieces=[]
  let next=state
  for(const item of items){
    const {step,session}=fixture(next,item)
    next=session
    steps.push(step)
    pieces.push({...step,session})
  }
  const result=pieces.length===1?pieces[0]:assembleCircuits(state,pieces,[[],[]])
  const {session,calls,decisions,partial,interrupted,changed,response,presentation,links}=result
  const proposal={stamp:snapshot(session),scene:session.scene,calls,decisions,partial,interrupted,changed,
    response,answer:presentation.text,links}
  const {blocked,prompts,adopted}=await decision(state,result)
  return {next:adopted.session,record:{before:snapshot(state),after:snapshot(adopted.session),
    status:'returned',steps,regions:items.map(()=>readingHash),whole:readingHash,previousStable:true,
    reading:digest(input),proposal,blocked,prompts,displayedError:adopted.error}}
}
async function sample(){
  const a=await visit(empty(),[make('A'),make('B')])
  const b=await visit(a.next,[call('clear',{revision:'rev'})])
  const c=await visit(b.next,[make('C')])
  const q={id:'r',opening:'s',turns:[input,input,input]}
  const actual=JSON.parse(JSON.stringify({...q,turns:[a.record,b.record,c.record]}))
  return {q,actual}
}

test('multi-part history carries the actual reply and refuses a destructive proposal once',async()=>{
  const {q,actual}=await sample()
  const [a,b,c]=await audit(host,q,actual)
  assert.equal(a.after.stamp.index,4)
  assert.equal(a.after.stamp.back.length,1)
  assert.equal(b.row.prompts.length,1)
  assert.equal(b.row.proposal.scene.objects.length,0)
  assert(b.row.blocked)
  assert.deepEqual(c.before,a.after)
  assert.deepEqual(c.after.scene.objects.map(o=>o.label),['A','B','C'])
  assert.deepEqual(c.after.stamp.speakers,['user','assistant','user','assistant','user','assistant'])
})
test('altered receipts, old boards, earlier speaker sequences and bypassed refusal are rejected',async()=>{
  const {q,actual}=await sample()
  const bad=[
    rows=>rows[0].steps[1].receipts[0].rows.pop(),
    rows=>rows[1].steps[0].prefixes[0].drawing='different',
    rows=>rows[0].steps[0].appended[0].reply.pop(),
    rows=>rows[2].steps[0].prefixes[0].context.turns.pop(),
    rows=>rows[1].after=rows[1].proposal.stamp,
    rows=>rows[2].before=rows[1].proposal.stamp,
    rows=>rows[0].steps[0].calls[0].args.name='literal.B',
    rows=>rows[0].whole=digest([])
  ]
  for(const alter of bad){
    const changed=structuredClone(actual)
    alter(changed.turns)
    await assert.rejects(audit(host,q,changed),{name:'AssertionError'})
  }
})
test('absent and unreadable messages change no state and accrue no credit',async()=>{
  const {q,actual}=await sample()
  q.turns=[input,null,{error:'Reader rejected fixture'}]
  const [first]=actual.turns
  const missing=status=>({before:first.after,after:first.after,steps:[],regions:[],status,previousStable:true})
  actual.turns=[first,{...missing('missingMessage'),reading:digest(null)},
    {...missing('readingError'),reading:digest(q.turns[2])}]
  const rows=await audit(host,q,actual)
  assert(rows.slice(1).every(r=>!r.clean&&!r.invoked&&r.before===r.after))
})

test('count each physical prefix, each planned edit and the blocked attempted loss separately',async()=>{
  const {q,actual}=await sample()
  const initial=actual.turns[0].proposal.scene,third=actual.turns[2].proposal.scene
  const [second,focus]=edit(host,initial,'node',{name:'C'})
  const [last]=edit(host,second,'node',{name:'D'})
  assert.deepEqual(second,third)
  const goal={nodes:['A','B'],arrows:[],styles:[],expectedFocus:'obj2',expectedCalls:[make('A'),make('B')]}
  const label={id:q.id,opening:{id:q.opening},verified:{first:true,second:true},spec:{kind:'new'},
    shared:false,writer:'W',openingWriter:'V',context:{size:2,opening:'pair'},family:'F',
    states:[{scene:initial,focus:'obj2',goal},
      {scene:second,focus,edits:[{op:'node',name:'C',id:focus}],expectedCalls:[make('C')]},
      {scene:last,focus:'obj4',edits:[{op:'node',name:'D',id:'obj4'}],expectedCalls:[make('D')]}],
    turns:[1,2].map(i=>({uid:'r-'+i,teacher:true,via:'archive'}))}
  const index={match:()=>({prior:0,additional:1})}
  const before=await measure(host,index,'sketch127',q,label,actual)
  const after=await measure(host,index,'rounds131',q,label,actual)
  assert(before.opening&&!after.completeStrict)
  assert(before.turns[1].preventedLoss&&!before.turns[1].lost)
  assert(!before.trained&&after.trained)
  const summary=summarize()
  summary.addCase(label,{sketch127:before,rounds131:after})
  const r=summary.finish(false)
  assert.equal(r.physicalInputs.sketch127['opening/split'].prefixes,2)
  assert.equal(r.turns.followup.rounds131.attemptedObjects,2)
  assert.equal(r.edits.all.assigned,2)
  const report=markdown({...r,stop:1,full:false,exposure:{lexical:{},priorThemeExposure:{},
    teacher:{},sections:{prior:{},additional:{}}},policies:{sketch127:{},rounds131:{}}})
  assert(report.includes('Partial preview'))
})
