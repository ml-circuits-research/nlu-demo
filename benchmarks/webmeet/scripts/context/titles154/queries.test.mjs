import test from 'node:test'
import assert from 'node:assert/strict'
import {proof,trace} from './queries.mjs'

const sample=()=>{
  const type='tool.draw-find',args={query:'literal.B'}
  const receipt={position:1,status:'missing',type,rows:['t','u'],matches:[],
    resolution:{hint:{query:'B',status:'missing'},resolved:{query:'B',status:'missing'},overrode:false}}
  const observations=[{type,id:'t',slots:[['query','ref',args.query]]},
    {type:'draw.outcome',id:'u',slots:[['by','ref','t'],['status','atom','missing']]}]
  const step={calls:[{type,args}],receipts:[receipt],observations}
  const event={pos:1,status:'missing',at:0,type,part:0,requested:[['query',0]]}
  return {step,event}
}

test('A receipt must identify the same query, caller, matches and status',()=>{
  const {event,step}=sample()
  assert.equal(proof(event,step,'B').linked,true)
  step.receipts[0].resolution.resolved.query='X'
  assert.equal(proof(event,step,'B').resolvedSame,false)
  step.receipts[0].matches.push('other')
  assert.equal(proof(event,step,'B').linked,false)
  step.receipts[0].matches=[]
  step.observations[1].slots[0][2]='other'
  assert.equal(proof(event,step,'B').linked,false)
})

test('Later attempts of the same address in a different part remain distinct',()=>{
  const {event,step}=sample()
  const title={usedElsewhere:[0,1],hit:true,outcome:'direct',current:[0],exposed:[0],published:[2]}
  const events=[event,{...event,at:1},{at:2,part:1,choice:{pointer:'literal.B'}}]
  const x={observed:true,events,titles:[title],facts:{uncertain:false}}
  const result=trace(x,{goals:[{name:'B'}]},{steps:[step]})
  assert.equal(result.length,1)
  assert.equal(result[0].alreadyPresent,false)
  assert.equal(result[0].laterLocalSameAddress,false)
  assert.deepEqual(result[0].laterSameAddress,[2])
  assert.equal(result[0].laterPublication,true)
})
