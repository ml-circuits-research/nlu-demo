// Isolated structural fixtures only. No benchmark messages or policy execution.
import test from 'node:test'
import assert from 'node:assert/strict'
import {inspect,count} from './inspect.mjs'

const node={id:'a',kind:'node'},edge={id:'b',kind:'edge'},group={id:'c',kind:'group'}
const scene=(objects=[],bars=[])=>({objects,bars})
const draw=(name,removed=[],failed=false)=>({
  calls:[{type:'tool.draw-'+name,args:{target:'a'}}],
  receipts:[{type:'tool.draw-'+name,position:1,status:failed?'failed':'changed',
    rows:['d1'],...failed?{issue:'fixture'}:{}}],
  observations:failed?[]:[{id:'d1',type:'draw.result',slots:removed.map(id=>['removed','str',id])}],
  ...failed?{error:'fixture'}:{}})
const sample=(before,after,steps,attemptedDestructive,removed,extra={})=>inspect({scene:before},
  {invoked:true,steps,scene:after,...extra},
  {invoked:true,status:'observed',observed:true,calls:steps.reduce((v,s)=>v+s.calls.length,0),
    attemptedDestructive,destructive:!!removed.length||before.bars.length>after.bars.length,
    detail:{removed},unrequested:true})

test('collateral losses are in one gate and credited to the right circuit',async()=>{
  const row=await sample(scene([node,edge,group]),scene(),[draw('remove',[],true),
    draw('delete',['a','b','c'])],true,['a','b','c'],{partial:true})
  assert.equal(row.prompts.length,1)
  // The gate selects the first removal in the full trace, even a failed one.
  assert.equal(row.prompts[0].action,'tool.draw-remove')
  assert.equal(row.prompts[0].names.length,3)
  assert.equal(row.post.count,0)
  const t={}
  count(t,row)
  assert.equal(t.failedStepCalls,1)
  assert.equal(t.refusedCalls,1)
  assert.equal(t.proposedCalls,1)
  assert.equal(t.byCall['tool.draw-remove'].preLostObjects,0)
  assert.equal(t.byCall['tool.draw-delete'].preLostObjects,3)
  assert.equal(t.preLossInPartial,1)
})

test('refused and incomplete decisions are not credited as committed removals',async()=>{
  const denied=draw('delete',[],true)
  const broken={calls:[],receipts:[{position:1,type:'tool.draw-clear',status:'incomplete',rows:[]}]}
  const row=await sample(scene([node]),scene([node]),[denied,broken],true,[],{error:'fixture'})
  const t={}
  count(t,row)
  assert.equal(t.attemptedCalls,1)
  assert.equal(t.receiptOnlyAttempts,1)
  assert.equal(t.proposedCalls,0)
  assert.equal(t.prompts,0)
  assert.equal(t.cancelled,0)
})

test('ungroup can remove a pre-existing group without a reset prompt',async()=>{
  const row=await sample(scene([group]),scene(),[draw('ungroup',['c'])],false,['c'])
  assert.equal(row.prompts.length,0)
  assert.equal(row.post.count,1)
  assert.deepEqual(row.attempts[0].post,['c'])
})

test('a transient consent target is a prompt without a visible pre-existing loss',async()=>{
  const q=await sample(scene([node]),scene([node]),[],false,[],
    {consent:{type:'bulk-delete',targets:[edge]}})
  assert(q.cancelled)
  assert.equal(q.pre.count,0)
  assert.equal(q.prompts.length,1)
  const blocked=await sample(scene([node]),scene([node]),[],false,[],
    {consent:{type:'unknown',targets:[edge]}})
  assert(blocked.cancelled)
  assert.equal(blocked.prompts.length,0)
})

test('bar loss uses keys and an explicit clear-chart may prompt without lost IDs',async()=>{
  const before=scene([],[['p',1],['q',2]])
  const row=await sample(before,scene(),[draw('clear-chart')],false,[])
  assert.equal(row.prompts[0].action,'tool.draw-clear-chart')
  assert.deepEqual(row.pre.barKeys,['p','q'])
  assert.equal(row.post.count,0)
})

test('missing scenes stay unknown even when a model started',async()=>{
  const t={}
  count(t,await inspect({}, {invoked:true},{status:'runtimeFailure',invoked:true,observed:false}))
  assert.equal(t.assigned,1)
  assert.equal(t.invoked,1)
  assert.equal(t.observed,0)
  assert.equal(t.pre,undefined)
})
