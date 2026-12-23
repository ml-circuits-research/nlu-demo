// Synthetic, typed archival fixtures. No model, parser, executor or real prompt.
import test from 'node:test'
import assert from 'node:assert/strict'
import {assigned,observe,literal,ARROW,FIND} from './trace.mjs'
import {tables,paired} from './tables.mjs'
import {compareSources} from './archive.mjs'

const seen=[{id:'a',label:'A',kind:'node'},{id:'b',label:'B',kind:'node'}]
const ab=['A','B']
const edge=(start='a',end='b',id='edge')=>({id,kind:'edge',start,end})
const wire=(type,id,attrs)=>({type,id,slots:Object.entries(attrs).map(([k,v])=>[k,'ref',v])})
const lookup=(name,id,options={})=>({type:FIND,args:{query:literal(name)},id,...options})
const arrow=(from='a',to='b',options={})=>({type:ARROW,args:{from,to},...options})
const node=label=>({type:'tool.draw-node',args:{name:literal(label)},label})
function step(actions,extra={}){
  const calls=[],receipts=[],observations=[]
  for(const [i,action] of actions.entries()){
    const {type,args,id,issue}=action
    const position=i+1,by='t'+position
    calls.push({type,args})
    if(action.unrecorded)continue
    const linked=[wire(type,by,args)]
    const rc={type,position,status:'changed'}
    if(issue)Object.assign(rc,{issue:'refusal',status:issue})
    else if(type===FIND){
      rc.status=action.status??(id?'found':'missing')
      rc.matches=id?[id]:[]
      rc.resolution={rule:'lookup',overrode:!!action.corrected,
        hint:{status:action.corrected?'missing':rc.status,objects:action.corrected?[]:rc.matches}}
      linked.push(wire('draw.outcome','o'+position,{by,status:rc.status,...id?{object:id}:{}}))
    }else if(type===ARROW){
      const ends=action.effect??args
      linked.push(wire('draw.edge','edge',{}),
        wire('draw.view','v'+position,{object:'edge',revision:'rev',...ends}),
        wire('draw.result','r'+position,{by,object:'edge',revision:'rev',status:'changed'}))
    }else if(type==='tool.draw-node'){
      linked.push(wire('draw.node','c',{label:action.label}))
    }
    rc.rows=linked.map(w=>w.id)
    observations.push(...linked)
    receipts.push(rc)
  }
  return {calls,receipts,observations,decisions:actions.length+1,...extra}
}

const scene=objects=>({objects})
function row(steps,options={}){
  const before=options.before??seen,after=options.after??before
  const p={id:'x',arrows:options.goals??[ab],nodes:options.nodes??[],kind:'fixture'}
  const q={id:'x',scene:scene(before)}
  const run={steps,invoked:true,scene:scene(after)}
  const hits=options.hits??p.arrows.map(()=>false)
  const actual=hits.filter(Boolean).length
  const extra=after.filter(x=>x.kind==='edge').length-actual
  const g={status:'observed',observed:true,invoked:true,available:true,detail:{arrow:hits},
    reverse:options.reverse??0,arrowHits:actual,missingEndpoint:options.missing??0,
    missedWithBothPresent:hits.length-actual-(options.missing??0),extraArrows:extra,
    completeSemantic:options.complete??true,allArrows:hits.length>0&&hits.every(Boolean),unasked:extra>0}
  if(options.unobserved){
    return {assignment:assigned(q,p),result:observe(q,p,{invoked:false},
      {status:'readingError',observed:false,invoked:false})}
  }
  return {assignment:assigned(q,p),result:observe(q,p,run,g)}
}

test('indirect confirmation cannot rewrite an earlier unknown query',()=>{
  const x=row([step([lookup('alias','a',{corrected:true}),lookup('B','b'),arrow()])],
    {after:[...seen,edge()],hits:[true]})
  const first=x.result.events[0].lookup
  assert.equal(first.raw.origin,'unidentified')
  assert.equal(first.directStatus,'missing')
  assert.equal(first.confirmed.role,'source')
  assert.equal(first.indirect,true)
  assert.equal(x.result.choice.pair.raw,'unknown')
  assert.equal(x.result.choice.pair.continuation,'goal')
  assert.equal(x.result.events[2].preceding.order,'kept')
  const {counts}=tables([x]).turns.all
  assert.equal(counts.initialHint,0)
  assert.equal(counts.initialConfirmed,1)
  assert.equal(counts.firstEffect,1)
})

test('opposite proposal, changed direction and actual board retain independent evidence',()=>{
  const x=row([step([lookup('B','b'),lookup('A','a'),arrow('b','a',{effect:{from:'a',to:'b'}})])],
    {after:[...seen,edge()],hits:[true]})
  const {choice,events,effects}=x.result
  assert.equal(choice.pair.confirmed,'reverse')
  assert.equal(events[2].arrow.direction,'reverse')
  assert.equal(events[2].effect.direction,'goal')
  assert.equal(effects[0].opposite,1)
  assert.equal(effects[0].result,'hit')
  const t=tables([x]).turns.all
  assert.equal(t.proposals.changedEndpoints,1)
  assert.equal(t.changes.proposalToEffect.gained,1)
  const reverse=row([step([arrow('b','a')])],{after:[...seen,edge('b','a')],reverse:1,complete:false})
  assert.equal(reverse.result.effects[0].result,'reverse')
  assert.throws(()=>row([step([arrow('b','a')])],{after:[...seen,edge('b','a')]}))
})

test('same ID, failed first proposal and terminal repeated rejection are all retained',()=>{
  const x=row([step([lookup('A','a'),lookup('A','a'),arrow('a','a',{issue:'failed'}),
    arrow('a','a',{issue:'skipped'})],{interrupted:'repeated'})],{complete:false})
  const p=tables([x]).turns.all.proposals
  assert.equal(p.direction.sameId,2)
  assert.equal(p.retry,1)
  assert.equal(p.priorFailure,1)
  assert.equal(p.refused,2)
  assert.equal(p.afterTwo.sameId,1)
  assert.equal(x.result.effects[0].raw,0)
})

test('a first confirmed name in both roles is compatible with several orders',()=>{
  const c={kind:'node',id:'c',label:'C'}
  const x=row([step([lookup('B','b'),lookup('C','c'),arrow('b','c')])],
    {goals:[ab,['B','C']],before:[...seen,c],after:[...seen,c,edge('b','c')],hits:[false,true]})
  const {turns,edges}=tables([x])
  assert.equal(turns['existing/multi'].initialHint.both,1)
  assert.equal(turns.all.counts.firstProposal,1)
  assert.equal(edges.firstDeclared.counts.firstProposal,0)
  assert.equal(edges.laterDeclared.counts.firstProposal,1)
  assert.equal(edges.all.counts.noDirectionProposed,1)
})

test('a new node from the preceding part is not an initial lookup',()=>{
  const x=row([step([node('C')]),step([lookup('C','c'),lookup('A','a'),arrow('c','a')])],
    {goals:[['C','A']],nodes:['C'],after:[...seen,{kind:'node',id:'c',label:'C'},edge('c','a')],hits:[true]})
  assert.equal(x.assignment.start,'mixed')
  assert.equal(x.result.choice.beforeAny,false)
  assert.equal(x.result.events[1].lookup.raw.origin,'new')
  assert.equal(x.result.events[1].prior.earlierWrite,true)
  assert.equal(x.result.choice.pair.confirmed,'goal')
  assert.equal(x.result.effects[0].old,1)
})

test('rollback leaves no synthetic node and never links across parts',()=>{
  const x=row([step([node('C'),lookup('A','a')],{error:'rollback'}),
    step([lookup('C'),arrow('a','c',{issue:'failed'})])],
    {goals:[['A','C']],nodes:['C'],missing:1})
  assert.equal(x.result.choice.next,'part/failed')
  assert.equal(x.result.choice.pair,undefined)
  assert.equal(x.result.events[2].lookup.raw.origin,'missingName')
  assert.equal(x.result.events[2].prior.failure,true)
  assert.equal(x.result.events[3].prior.failedLookup,true)
  assert.equal(x.result.events[3].arrow.direction,'unknown')
  assert.equal(x.result.effects[0].result,'missingEndpoint')
  assert.deepEqual(x.result.uncertain,[])
})

test('duplicate names, identical names and ambiguous aliases stay distinct',()=>{
  const x=row([step([lookup('A',null,{status:'ambiguous'}),arrow('a','z',{issue:'failed'})])],
    {before:[...seen,{kind:'node',id:'z',label:'A'}]})
  assert.equal(x.result.events[0].lookup.raw.origin,'duplicate')
  assert.equal(x.result.events[0].lookup.confirmed,undefined)
  assert.equal(x.result.events[1].arrow.direction,'sameName')
  assert.equal(tables([x]).turns.all.lookups.provisionalAmbiguity,1)
})

test('missing evidence cannot be read back from a later correct board',()=>{
  const x=row([step([lookup('A','a',{unrecorded:true}),arrow('a','b',{unrecorded:true})])],
    {after:[...seen,edge()],hits:[true]})
  assert.equal(x.result.uncertain.length,2)
  assert.equal(x.result.events[0].lookup.confirmed,undefined)
  assert.equal(x.result.events[1].effect,undefined)
  assert.equal(x.result.effects[0].accepted,0)
  assert.equal(x.result.effects[0].result,'hit')
})

test('no proposals, direct arrows, missing readings and no-edit controls remain in totals',()=>{
  const silent=row([step([])],{complete:false})
  const hit=row([step([arrow()])],{after:[...seen,edge()],hits:[true]})
  const missing=row([],{unobserved:true})
  const unwanted=row([step([arrow()])],{goals:[],after:[...seen,edge()],complete:false})
  const {turns,edges}=tables([silent,hit,missing,unwanted])
  assert.equal(turns.all.assigned,4)
  assert.equal(turns.all.observed,3)
  assert.equal(turns.arrows.assigned,3)
  assert.equal(turns.arrows.context.noProposal,1)
  assert.equal(turns.arrows.counts.anyLookup,0)
  assert.equal(turns.arrows.counts.firstProposal,1)
  assert.equal(turns.zero.counts.unasked,1)
  assert.equal(edges.all.result.unobserved,1)
  const pair=paired([silent,hit,missing],[hit,silent,missing])
  assert.deepEqual(pair.edges.all.changes.final,{both:0,gained:1,lost:1,neither:0})
  assert.equal(pair.edges.all.neitherObserved,1)
  assert.equal(pair.turns.all.assigned,3)
})

test('later proposals remain counted after a wrong accepted edge and an incomplete decision',()=>{
  const s=step([arrow('b','a'),arrow()])
  const t=step([arrow()])
  t.receipts.push({position:2,type:ARROW,status:'incomplete'})
  // Keep evidence identifiers local to each part.
  const x=row([step([s.calls[0]]),t],{after:[...seen,edge('b','a','first'),edge()],hits:[true]})
  assert.equal(x.result.events[1].prior.offGoalArrow,true)
  assert.equal(x.result.incomplete.length,1)
  assert.equal(x.result.effects[0].opposite,1)
  assert.equal(x.result.effects[0].reverseAlso,true)
  assert.equal(tables([x]).turns.all.proposals.emitted,2)
})

test('a changed runner is disclosed even if other policy settings agree',()=>{
  const a={policy:{code:{run:'a'},sources:{network:'x'},stage:'one'},scorer:{code:{}}}
  const b={policy:{code:{run:'a'},sources:{network:'y'},stage:'two'},scorer:{code:{}}}
  const t=compareSources(a,b)
  assert.equal(t.matchingSources,false)
  assert.equal(t.matchingSettings,true)
  assert.deepEqual(t.sources,['network'])
  b.policy.variant='other'
  assert.equal(compareSources(a,b).matchingSettings,false)
})
