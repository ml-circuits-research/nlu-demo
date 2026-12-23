// Synthetic booleans and typed scene stubs only. No target records are used.
import assert from 'node:assert/strict'
import {test} from 'node:test'
import {summarise,paired,effects,turnGrade} from './paired.mjs'

const grade=(pass,moves,semantic=pass)=>({pass,moves,semantic,required:moves.length,
  achieved:moves.filter(Boolean).length,removed:[],confirmations:0,nonDrawing:[],historyTurns:0})
const stub=(id,own,certified,loadWorld,prior=true)=>({id,story:'example',at:1,
  before:{semantic:prior,focus:true,noPending:true,scene:prior},own,certified,loadWorld,effects:['x','y']})
const accepted=grade(true,[true,true]),keptEarlierError=grade(false,[true,true]),miss=grade(false,[false,true])
const cases=[
  stub('a',accepted,miss,accepted),
  stub('b',keptEarlierError,accepted,miss,false),
  stub('c',miss,accepted,accepted,false),
  stub('d',miss,miss,miss),
  stub('e',accepted,accepted,accepted)
]
test('paired counts keep positive and negative changes and a stale board separately',()=>{
  const p=paired(cases,'own','certified')
  assert.deepEqual([p.both,p.neither,p.rightOnly,p.leftOnly],[1,1,2,1])
  assert.equal(p.allLeftEffectsButLostBoard,1)
  assert.deepEqual(p.effects,{n:10,rightOnly:1,leftOnly:1})
  assert.deepEqual(effects(cases,'own','certified'),{
    x:{both:2,leftOnly:1,rightOnly:1,neither:1},
    y:{both:5,leftOnly:0,rightOnly:0,neither:0}
  })
})
test('a different prior scene and the transcript-only pair use different denominators',()=>{
  const {groups,followupPatterns}=summarise(cases)
  assert.equal(groups.priorBoardWrong.ownToCertified.n,2)
  assert.equal(groups.priorBoardRight.ownToCertified.n,3)
  assert.equal(groups.openings.ownToCertified.n,0)
  assert.equal(groups.followups.loadWorldToCertified.n,5)
  assert.equal(groups.followups.loadWorldToCertified.rightOnly,1)
  assert.equal(groups.followups.loadWorldToCertified.leftOnly,1)
  assert.deepEqual(followupPatterns.ids['010'],['b'])
  assert.deepEqual(followupPatterns.ids['101'],['a'])
})
test('an exact visible result requires an actual clean edit',()=>{
  const scoring={compare:()=>({semantic:true}),changed:()=>false}
  const gold={after:{scene:{}},before:{index:2},effects:[{}]}
  const raw={id:'r',clean:true,before:{revision:0,objects:[]},scene:{revision:1,objects:[]}}
  assert.equal(turnGrade(raw,gold,[],scoring).pass,true)
  assert.equal(turnGrade({...raw,clean:false},gold,[],scoring).pass,false)
  assert.equal(turnGrade({...raw,scene:raw.before},gold,[],scoring).pass,false)
})
