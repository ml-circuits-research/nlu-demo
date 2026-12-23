import {test} from 'node:test'
import assert from 'node:assert/strict'
import {compare,exposure,recover} from './inspect.mjs'
const t={naming:['rename'],drawing:['square']}
const span=(...parts)=>parts.flatMap((s,i)=>s.split(' ').map((value,j)=>({value,boundary:i>0&&!j})))
test('A writer annotation and an SOP boundary are measured independently',()=>{
  const hit=exposure(span('Three delays','Redo North Gate','tonight'),2,['North Gate'],t)
  assert(hit.dropIntro&&hit.fragmentLoss&&!hit.onlyIntro)
  assert.deepEqual(hit.after,['board'])
  const miss=exposure(span('No time today','okay'),3,[],t)
  assert(miss.keepAll&&!miss.dropRequest&&!miss.dropIntro)
  assert(!exposure([],3,[],t).available)
  assert(exposure(span('A square box','Make it so'),3,[],t).dropRequest)
})
test('The same object has to be the target inside the same decision sequence',()=>{
  const parts=span('Please change it to Green Room')
  const change={type:'tool.draw-rename',status:'changed',position:2,
    resolution:{resolved:{name:'Green Room'}}}
  const find={type:'tool.draw-find',position:1,status:'found',matches:['a'],
    resolution:{arm:'place111',confidence:'weak',overrode:true}}
  const r={regions:[[parts]],steps:[{receipts:[find,change],
    calls:[{type:find.type},{type:change.type,args:{target:'a'}}]}]}
  const trace=recover(r,parts,t)
  assert(trace.checks[0].scope.missingCue)
  assert(!trace.checks[0].scope.unsupported)
  const pair=compare({observed:true},{observed:true,complete:true},trace,'scope')
  assert(pair.won&&pair.flagged&&pair.onlyChange)
  r.steps[0].calls[1].args.target='b'
  assert.equal(recover(r,parts,t).checks.length,0)
  assert.deepEqual(compare({}, {},trace,'scope'),{paired:false})
})
test('A missing value is different from missing recorded evidence',()=>{
  const region=span('A square')
  const r={regions:[[region]],steps:[{receipts:[
    {type:'find',position:1,status:'changed'},
    {type:'tool.draw-find',position:2,status:'found',matches:['a'],
      resolution:{arm:'place111',confidence:'weak',overrode:true}},
    {type:'tool.draw-set',position:3,status:'changed',resolution:{resolved:{value:'red'}}}
  ],calls:[{type:'find'},{type:'tool.draw-find'},{type:'tool.draw-set',args:{target:'a'}}]}]}
  const trace=recover(r,[],t)
  assert(trace.checks[0].scope.unsupported)
  assert(!trace.checks[0].authored.known)
  assert(!compare({observed:true},{observed:true},trace,'scope').onlyChange)
})
