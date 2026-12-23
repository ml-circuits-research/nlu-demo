// Pure, post-score inspection of the given programs. No dispatch or inference.
import assert from 'node:assert/strict'
import {isDeepStrictEqual as same} from 'node:util'
import {hash} from '../carry124/inputs.mjs'

const point=o=>o?{id:o.id,label:o.label,x:o.x,y:o.y}:null
const node=(board,label)=>board.objects.find(w=>w.kind==='node'&&w.label===label)
const get=(board,id)=>board.objects.find(w=>w.kind==='node'&&w.id===id)
const direction=(t,a)=>t&&a?[Math.sign(t.x-a.x),Math.sign(t.y-a.y)]:null
const short=type=>type.replace(/^tool\.draw-/,'')
const order=ops=>ops.join(' ')
const placement='tool.draw-place'

export function wanted(gold,calls){
  const i=gold.effects.findIndex(e=>e.type===placement)
  const effect=gold.effects[i],args=calls[i].args
  assert.equal(gold.effects.filter(e=>e.type===placement).length,1)
  assert.deepEqual(calls.map(c=>c.type),gold.effects.map(c=>c.type))
  assert.equal(effect.anchor,args.anchor)
  assert.equal(effect.id,args.target)
  assert.equal(effect.goal.kind,'node')
  assert.equal(effect.origin.kind,'node')
  const sequence=calls.map(c=>short(c.type))
  const identity=!effect.prior?'created':calls.slice(0,i).some(c=>
    c.type==='tool.draw-rename'&&c.args.target===effect.id)?'renamed':'existing'
  const scene=gold.before.scene
  return {index:i,sequence,identity,relation:args.relation.slice(2),vector:effect.direction,
    target:effect.goal.label,prior:effect.prior?.label??null,anchor:effect.origin.label,
    edges:scene.objects.filter(o=>o.kind==='edge').length,previous:gold.before.index/2,
    before:point(get(scene,effect.id)),anchorBefore:point(get(scene,effect.anchor)),
    targetAfter:point(get(gold.after.scene,effect.id)),anchorAfter:point(get(gold.after.scene,effect.anchor))}
}

// Run the released deterministic geometry function on already certified typed
// operands only. This is a contract test, never counted as a model action.
// There is no search, no proposed language, and no policy or VM transaction.
export function geometry(api,proof,calls,expected,grading,menu){
  const {index,vector}=expected,base=proof.before.scene
  const [step,op,target,relation,anchor]=proof.targets.input4[index]
  assert.equal(menu.operations.find(x=>x.op===placement).index,op)
  assert.equal(menu.constants[relation].id,calls[index].args.relation)
  assert.equal(menu.constants[relation].type,'vm.value')
  assert.notEqual(target,anchor)
  assert([target,anchor].every(p=>p>=menu.constants.length&&p<menu.constants.length+step))
  assert.equal(api.palette[calls[index].args.relation],expected.relation)
  assert.deepEqual(api.host.book.direction[expected.relation].split(' ').map(Number),vector)
  const typed=v=>api.palette[v]??(v.startsWith('literal.')?v.slice(8):v)
  let scene=base,focus,prior,after
  for(const [j,c] of calls.entries()){
    const args=Object.fromEntries(Object.entries(c.args).map(([k,v])=>[k,typed(v)]))
    if(j===index){
      prior={target:point(get(scene,args.target)),anchor:point(get(scene,args.anchor))}
      assert.equal(prior.target.label,expected.target)
      assert.equal(prior.anchor.label,expected.anchor)
      assert.notEqual(prior.target.id,prior.anchor.id)
    }
    const fresh=c.type==='tool.draw-set'&&args.property==='shape'&&!get(base,args.target)
    ;[scene,focus]=api.edit(api.host,scene,short(c.type),args,fresh)
    if(j===index)after={target:point(get(scene,args.target)),anchor:point(get(scene,args.anchor))}
  }
  return {step,op,target,relation,anchor,prior,after,focus,sequenceLength:calls.length,
    placed:same(direction(after.target,after.anchor),vector),
    scored:grading.changed(proof.effects[index],base,scene),scene:same(scene,proof.after.scene),
    finalFocus:focus===proof.after.focus,afterDigest:hash(scene)}
}

export function coverage(training,expected){
  const exact=training.filter(t=>order(t.excludingFind)===order(expected.sequence))
  const sameTarget=exact.filter(t=>t.targetMode===expected.identity)
  const sameRelation=sameTarget.filter(t=>t.direction===expected.relation)
  const edgeHistory=exact.filter(t=>t.board.edges&&t.context.speakers.includes('assistant'))
  return {sequence:exact.length,sameTarget:sameTarget.length,sameTargetAndRelation:sameRelation.length,
    sameTargetAndRelationParents:new Set(sameRelation.map(t=>t.parent).filter(Boolean)).size,
    edgesAndAssistant:edgeHistory.length,
    edgesAndExchange:edgeHistory.filter(t=>t.context.speakers.includes('user')).length}
}

function commands(raw,api){
  return (raw.program?api.parse(raw.program,{ordered:true}):[]).map((r,i)=>{
    const args=Object.fromEntries((r.slots??[]).map(([key,value])=>{
      assert(value.startsWith('$'))
      return [key,value.slice(1)]
    }))
    return {position:i+1,type:r.type,args}
  })
}
function attempted(raw,api){
  const calls=commands(raw,api)
  const receipts=raw.receipts??[]
  for(const c of calls){
    const r=receipts.find(q=>q.position===c.position)
    if(r)assert.equal(c.type,r.type)
    c.circuit=r?.circuit??null
    c.status=r?.status??'notRecorded'
    if(r?.matches)c.matches=r.matches
    if(r?.issue)c.issue=r.issue
    if(r?.resolution)c.resolution=r.resolution
    if(r?.basis)c.basis=r.basis
  }
  // An incomplete choice can have a rejection receipt but no complete call.
  for(const r of receipts)if(r.type===placement&&!calls.some(c=>c.position===r.position&&c.type===r.type))
    calls.push({position:r.position,type:r.type,issue:r.issue,status:r.status,args:null,circuit:r.circuit??null})
  return calls
}

export function diagnostic(api,observation,expected,grade,available,mode){
  const {raw,audit}=observation
  const calls=attempted(raw,api)
  const beforeTarget=node(raw.before,expected.prior??expected.target)
  const afterTarget=node(raw.scene,expected.target)
  const beforeAnchor=node(raw.before,expected.anchor)
  const afterAnchor=node(raw.scene,expected.anchor)
  const target=expected.identity==='created'?afterTarget:beforeTarget
  const places=calls.filter(c=>c.type===placement).map(c=>{
    if(!c.args)return {...c,binding:'incomplete'}
    const ids=c.args
    const relation=api.palette[ids.relation]??null
    const vector=relation&&api.host.book.direction[relation]?.split(' ').map(Number)
    const right=ids.target===target?.id&&ids.anchor===beforeAnchor?.id
    const reverse=ids.anchor===target?.id&&ids.target===beforeAnchor?.id
    const binding=ids.anchor===ids.target?'sameObject':right?'matched':reverse?'reversed':
      !target||!beforeAnchor?'intendedEndpointMissing':'otherObjects'
    return {...c,binding,relation,directionMatch:same(vector,expected.vector),
      targetLabel:get(raw.before,ids.target)?.label??get(raw.scene,ids.target)?.label,
      anchorLabel:get(raw.before,ids.anchor)?.label??get(raw.scene,ids.anchor)?.label}
  })
  const finds=calls.filter(c=>c.type==='tool.draw-find')
  const findsFor=id=>finds.filter(c=>c.status==='found'&&c.matches?.length===1&&c.matches[0]===id).length
  const created=raw.scene.objects.filter(o=>o.kind==='node'&&!get(raw.before,o.id))
  const geometry=direction(afterTarget,afterAnchor)
  const matched=grade.moves[expected.index]
  return {mode,available,verifiedInternalHashes:mode!=='loadWorld',
    qualified:{targetBefore:point(beforeTarget),anchorBefore:point(beforeAnchor),
      targetAfter:point(afterTarget),anchorAfter:point(afterAnchor),
      targetFinds:findsFor(target?.id),anchorFinds:findsFor(beforeAnchor?.id),
      newLabels:created.map(o=>o.label),requestedNameCreated:created.some(o=>o.label===expected.target)},
    places,calls,program:raw.program,invoked:raw.invoked,decisions:raw.decisions,
    selectedNode:calls.some(c=>c.type==='tool.draw-node'),
    alternativeMotion:calls.filter(c=>['tool.draw-at','tool.draw-move','tool.draw-shift','tool.draw-swap',
      'tool.draw-layout'].includes(c.type)).map(c=>c.type),
    findMisses:finds.filter(c=>['missing','ambiguous','conflict'].includes(c.status)).length,
    asks:calls.filter(c=>c.type==='tool.draw-ask').length,pendingBefore:audit.priorPending,
    pendingAfter:raw.pending,focusBefore:audit.priorFocus,approvals:raw.approval.length,
    status:raw.status,partial:!!raw.partial,geometry,physicallyCorrect:same(geometry,expected.vector),
    placementPoint:matched,turnPass:grade.pass,
    circuitStatus:(audit.detail.circuits??[]).map(c=>({index:c.index,error:c.error,partial:c.partial,
      calls:c.calls.map(k=>k.type),decisions:c.decisions,interrupted:c.interrupted}))}
}
