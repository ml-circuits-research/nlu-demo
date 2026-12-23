// Offline reference construction. Only typed pre-author calls and archived
// state are consumed here. The runtime does not import this module.
import assert from 'node:assert/strict'
import {reference} from '../networks115/reference.mjs'
import {edit,start} from '../../../../../../wireVM-webmeet/wireVMTools/diagram/scene.mjs'
import {openState,readState} from '../../../../../../wireVM-webmeet/wireVMTools/common/state.mjs'
import {handle} from '../../../../../../wireVM-webmeet/wireVMTools/common/wires.mjs'
import {digest} from './io.mjs'

const literal=x=>'literal.'+handle(x)
const constant=x=>{
  assert(x.startsWith('p.'))
  return x.slice(2)
}
const object=(scene,id)=>scene.objects.find(o=>o.id===id)
function decode(item){
  const {type,args}=item.calls.at(-1)
  assert(item.calls.slice(0,-1).every(call=>call.type==='tool.draw-find'))
  assert(type.startsWith('tool.draw-'))
  const op=type.slice('tool.draw-'.length)
  const {target}=args,{value}=item.intent
  switch(op){
    case 'node':case 'rename':
      assert.equal(args.name,literal(value))
      return {op,args:target?{target,name:value}:{name:value}}
    case 'arrow':return {op,args}
    case 'set':
      assert.equal(args.value,literal(value))
      return {op,args:{target,property:constant(args.property),value}}
    case 'scale':
      assert.equal(constant(args.direction),value)
      return {op,args:{target,direction:value}}
    case 'place':return {op,args:{target,anchor:args.anchor,relation:constant(args.relation)}}
    case 'move':return {op,args:{target,position:constant(args.position)}}
    default:throw Error('Unexpected typed follow-up action '+op)
  }
}

export function reconstruct(host,before,turn){
  assert.equal(digest(before),turn.proof.before)
  assert.deepEqual(turn.calls,turn.intents.flatMap(k=>k.calls))
  assert.equal(turn.intents.length,turn.goals.length)
  let scene=before,focus=''
  const edits=[]
  for(const item of turn.intents){
    const {op,args}=decode(item)
    const prior=scene
    const reshaping=op==='set'&&args.property==='shape'&&!object(before,args.target)
    ;[scene,focus]=edit(host,prior,op,args,reshaping)
    assert.equal(scene.revision,prior.revision+1)
    const added=op==='node'||op==='arrow'
    assert.equal(added,!object(prior,focus))
    assert.equal(focus,added?'obj'+scene.serial:args.target)
    const e={op,id:focus,...args}
    if(op==='set')e.value=object(scene,focus)[args.property]
    if(op==='place'||op==='move')e.vector=host.book.direction[args.relation??args.position].split(' ').map(Number)
    edits.push(e)
  }
  assert.equal(focus,turn.focus)
  // The VM closes each turn by serializing the scene. Preserve its field
  // order in the proof, without changing coordinates or any field value.
  const normalized=readState(host,openState(host,{...start(scene),focus})).scene
  assert.deepEqual(normalized,scene)
  assert.equal(digest(normalized),turn.effect,'Reference differs from the frozen editor receipt')
  return {edits,scene:normalized,focus,expectedCalls:turn.calls,pronoun:turn.pronoun,
    before:turn.proof.before,after:turn.effect}
}

export function targets(host,p,q,label,raw){
  assert.equal(p.id,raw.id)
  assert.equal(label.family,p.family)
  assert.equal(q.id,p.opening.id)
  assert.deepEqual(label.opening,p.opening)
  assert.deepEqual(raw.opening,p.opening)
  assert(label.teacher.whole&&label.teacher.names&&q.whole.syntax)
  assert.equal(p.zone,'rounds131')
  assert.equal(p.fold,'development')
  assert.equal(raw.fold,p.fold)
  assert.equal(p.split,'train')
  assert.equal(p.trail.length,2)
  assert.equal(p.key,p.program)
  assert.equal(raw.program,p.program)
  assert.equal(p.program,digest([p.scene,p.focus,p.trail.map(t=>t.calls)]))
  const scene=reference(host,q,label)
  assert.deepEqual(scene,p.scene)
  assert.equal(label.expectedFocus,p.focus)
  const results=[{scene,focus:p.focus,goal:label,after:p.opening.after,before:p.opening.before}]
  for(const [index,turn] of p.trail.entries()){
    const step=raw.steps[index]
    const previous=results.at(-1),out=reconstruct(host,previous.scene,turn)
    assert.equal(out.before,previous.after)
    if(step){
      assert.equal(step.turn,index+1)
      assert.equal(step.before.scene,previous.after)
      assert.equal(step.before.focus,previous.focus)
      if(step.verified){
        assert.deepEqual(step.after,out.scene)
        assert.equal(step.result.afterDigest,out.after)
        assert.equal(step.afterFocus,out.focus)
      }
    }
    results.push(out)
  }
  return results
}
