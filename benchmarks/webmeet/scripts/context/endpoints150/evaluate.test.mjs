// Synthetic evidence only. No prompts, reader, model calls or recorded test cases.
import test from 'node:test'
import assert from 'node:assert/strict'
import {allocate,evidence} from './match.mjs'
import {assign,measure} from './observe.mjs'
import {record,check,compareRuns} from './tables.mjs'
import {contrast} from './archive.mjs'
import {markdown} from './report.mjs'

const AB=['A','B'],BC=['B','C'],CD=['C','D']
const offer=(a,b)=>({ids:[a,b],labels:[a,b],self:a===b,identified:true})
const proposal=(goals,pairs)=>allocate(goals,pairs.map(p=>offer(...p)),{proposal:true})
const scene=objects=>({objects,bars:[],serial:0,revision:0})
const objects=['A','B','C','D'].map(label=>({label,id:label,kind:'node'}))
const edge=(start,end,id='e')=>({id,kind:'edge',start,end})
const type='tool.draw-arrow'
const call=(from,to)=>({type,args:{from,to}})
const wire=(type,id,slots)=>({type,id,slots:Object.entries(slots).map(([k,v])=>[k,'ref',v])})
const parts=(calls,extra={})=>[{calls,decisions:calls.length+1,...extra}]

function fixture({goals=[AB],words=['A','B'],before=objects,after=before,steps=parts([]),updates={}}={}){
  const q={id:'id',scene:scene(before),whole:{syntax:'frozen',sourceOrder:words.map(value=>({value}))}}
  const p={id:'id',family:'f',arrows:goals,teacher:{whole:true},text:true,kind:'fixture',nodes:[]}
  const a=assign(q,p)
  const run={steps,scene:scene(after),invoked:true,clean:true,...updates}
  return {q,p,a,run,x:measure(q,p,a,run)}
}

test('a repeated node and a repeated exact name are independent',()=>{
  const {a}=fixture({goals:[AB,BC],words:['A','B','C']})
  assert.deepEqual(a.goals.map(g=>[g.share,g.repeat]),[['shared','once'],['shared','once']])
  const second=fixture({goals:[AB,CD],words:['B','A','D','C','D']}).a
  assert.equal(second.graphNames,'independent')
  assert.equal(second.textNames,'repeat')
  assert.equal(second.goals[0].first,'destination')
  assert.equal(second.goals[1].repeat,'repeat')
  assert.equal(fixture({words:['A','A']}).a.goals[0].repeat,'absent')
  assert.equal(fixture({words:[]}).a.goals[0].repeat,'unknown')
})

test('one partial edge cannot get two credits even if either goal is equally possible',()=>{
  const r=proposal([AB,BC],[['A','C']])
  assert.equal(r.counts.oneWrong,1)
  assert.equal(r.counts.unassigned,1)
  assert.equal(r.counts.ambiguous,2)
  for(const item of r.items)assert.deepEqual(item.options,[-1,0])
  const self=proposal([AB,BC],[['B','B']])
  assert.equal(self.counts.self,1)
  assert.equal(self.counts.ambiguous,2)
})

test('exact matches have priority and duplicated edges cannot reverse a reciprocal request',()=>{
  const r=proposal([AB,['B','A']],[AB,AB])
  assert.equal(r.items[0].kind,'correct')
  assert.deepEqual(r.items[0].options,[0,1])
  assert.equal(r.items[1].kind,'noAssigned')
  assert.equal(r.counts.surplus,1)
  const x=fixture({goals:[AB,['B','A']],after:[...objects,edge('A','B')]}).x
  assert.equal(x.tally.reverse,1)
  assert.equal(x.final.reversed,0)
  assert.equal(x.final.correct,1)
})

test('edges in different order, one wrong side, one wrong role and both wrong',()=>{
  assert.equal(proposal([AB,CD],[CD,AB]).counts.correct,2)
  assert.equal(proposal([AB],[['B','A']]).counts.reversed,1)
  assert.deepEqual(proposal([AB],[['A','D']]).items[0].sides,['destination'])
  assert.deepEqual(proposal([AB],[['D','B']]).items[0].sides,['source'])
  assert.equal(proposal([AB],[['C','A']]).counts.wrongRole,1)
  assert.equal(proposal([AB],[CD]).counts.bothWrong,1)
  assert.equal(proposal([AB,BC],[['K','L']]).items[0].kind,'unattributed')
  assert.equal(proposal([AB],[]).items[0].kind,'noAttempt')
})

test('unresolved aliases and withheld evidence preserve uncertainty',()=>{
  const candidate=evidence({ids:['A','Z'],ends:[{label:'A',origin:'duplicate'},{label:'A',origin:'duplicate'}]})
  assert.equal(candidate.self,false)
  assert.equal(allocate([AB],[candidate],{proposal:true}).items[0].kind,'unresolved')
  const {x}=fixture({steps:parts([],{receipts:[{position:1,type,status:'incomplete'}]})})
  assert.equal(x.edges[0].proposed.kind,'unresolved')
})

test('first same-ID rejection and interrupted terminal retry remain independent',()=>{
  const calls=[call('A','A'),call('A','A')]
  const receipts=[{position:1,type,status:'failed',issue:true},{position:2,type,status:'skipped',issue:true}]
  const {x}=fixture({steps:parts(calls,{receipts,interrupted:true})})
  assert.equal(x.tally.self,1)
  assert.equal(x.tally.refusedSelf,1)
  assert.equal(x.tally.retries,1)
  assert.equal(x.tally.rawArrows,2)
  assert.equal(x.edges[0].proposed.kind,'self')
  assert(x.edges[0].refusedCertain)
  assert.equal(x.tally.missedWithBothPresent,1)
})

test('wrong initial pair, changed committed view and final drawing stay separate',()=>{
  const observations=[wire(type,'c',{from:'B',to:'A'}),wire('draw.edge','e',{}),
    wire('draw.view','v',{object:'e',revision:'r',from:'A',to:'B'}),
    wire('draw.result','res',{object:'e',by:'c',revision:'r',status:'changed'})]
  const receipts=[{position:1,type,status:'changed',resolution:{overrode:true},rows:observations.map(w=>w.id)}]
  const steps=parts([call('B','A')],{receipts,observations})
  const {x}=fixture({steps,after:[...objects,edge('A','B')]})
  assert.equal(x.initial.reversed,1)
  assert.equal(x.committed.correct,1)
  assert.equal(x.final.correct,1)
  assert.equal(x.tally.viewGained,1)
  assert.equal(x.first.correction.index,0)
  const rollback=fixture({steps:[{...steps[0],error:'rollback'}]}).x
  assert.equal(rollback.committed.correct,0)
  assert.equal(rollback.final.correct,0)
  assert.equal(rollback.initial.reversed,1)
  assert.equal(rollback.tally.rolledBack,1)
})

test('old arrows do not count, missing names and board damage do',()=>{
  const old=[...objects,edge('A','B','old')]
  assert(!fixture({before:old}).x.edges[0].hit)
  const {x}=fixture({before:old,after:objects.slice(1)})
  assert.equal(x.tally.lostEdges,1)
  assert.equal(x.tally.lostNodes,1)
  assert.equal(x.edges[0].finalClass,'missingName')
  assert(x.tally.knownDamage)
  const extra=fixture({goals:[],after:[...objects,edge('A','B')]}).x
  assert.equal(extra.tally.extraArrows,1)
  assert.equal(extra.final.surplus,1)
})

test('an unobserved turn is not a failed proposal and a bad saved grade is rejected',()=>{
  const {q,p,a,run,x}=fixture({updates:{invoked:false,scene:undefined}})
  assert(!x.observed)
  assert.deepEqual(x.edges,[null])
  const earlier=fixture().x
  const pairs={}
  compareRuns(pairs,a,earlier,x)
  assert.equal(pairs.goals.all.paired,0)
  assert.equal(pairs.goals.all.beforeOnly,1)
  assert.throws(()=>measure(q,p,a,run,{observed:true,status:'observed'}))
  const complete=fixture()
  assert.throws(()=>measure(complete.q,p,a,complete.run,
    {observed:true,status:'observed',invoked:true,nodeHits:99}))
})

test('paired tables and report disclose damage, gains and missing evidence',()=>{
  const {a,x}=fixture({goals:[AB,CD]})
  const y=fixture({goals:[AB,CD],after:[...objects,edge('C','D')]}).x
  const stage={},paired={}
  record(stage,a,y)
  check(stage,{assigned:1,arrows:2})
  compareRuns(paired,a,x,y)
  assert.equal(paired.goals.all.correct.gained,1)
  assert.equal(paired.turns.all.edgeDelta,1)
  assert.equal(stage.turns.all.counts.partialHits,1)
  const output=markdown({population:{stages:[{name:'fixture',policy:{weights:'fixture'}}]},
    stages:{fixture:stage},pairs:[]})
  assert.match(output,/Only raw predictions/)
  const diff=contrast({policy:{sources:{s:1},code:{c:1}}},{policy:{sources:{s:2},code:{c:1}}})
  assert.deepEqual(diff.sources,['s'])
})
