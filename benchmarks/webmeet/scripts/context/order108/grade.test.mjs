// Structural fixtures use isolated symbols and explicit typed scene changes.
// They require neither model weights nor a natural-language reader.
import test from 'node:test'
import assert from 'node:assert/strict'
import {board} from '../decomposition90/grade.mjs'
import {grade,reference} from './grade.mjs'
import {locate,lookups} from './evidence.mjs'
import {sha} from './io.mjs'

function fixture(cell='O0',link=false){
  const aside=cell.endsWith('1')
  const mention=cell.startsWith('O')?['A','V']:['V','A']
  const pieces=['F',...mention]
  const syntax='@a syntax.nominal head="A" @v syntax.nominal head="V" '+
    '@f syntax.clause form=imperative verb="F" complement=$a complement=$v'
  function reading(lead){
    const seq=lead?['X',...pieces]:pieces
    return {syntax:syntax+(lead?' @x syntax.clause form=declarative verb="X"'+(link?' subject=$a':''):''),
      sourceOrder:seq.map((value,k)=>({value,first:k,last:k,wires:[value.toLowerCase()],boundary:lead&&k===1}))}
  }
  const scene=board(['A','B'])
  const [first,second]=scene.objects
  const delta={id:first.id,before:first,after:{...first,label:'V'}}
  const input={scene,focus:'',whole:reading(aside),bare:aside?reading(false):null}
  const p={before:sha(JSON.stringify(scene)),kind:'edit',operation:'rename',orderCell:cell,mention,
    message:{body:pieces.join(' '),aside:aside?'X':null},expectedFocus:first.id,
    goal:{action:'rename',value:'V',references:[{object:first.id}]},delta,expectedCalls:[]}
  const result=(scene,extra={})=>({whole:{scene,focus:first.id,invoked:true,clean:true,steps:[],...extra}})
  return {input,p,result,first,second}
}

test('writer, graph, and marker-confirmed cells align only with distinct finite components',()=>{
  for(const cell of ['O0','O1','V0','V1']){
    const {input,p}=fixture(cell)
    const marks=locate(p,input.whole,input.bare)
    assert.equal(marks.writerCell,cell)
    assert.equal(marks.structuralCell,cell)
    assert.equal(marks.confirmedCell,cell)
  }
  const {input,p}=fixture('V1',true)
  const m=locate(p,input.whole,input.bare)
  assert.equal(m.writerCell,'V1')
  assert.equal(m.markerStatus,'linked')
  assert.equal(m.structuralCell,'V?')
  assert.equal(m.confirmedCell,'??')
})

test('assigned order and authored order may differ, and uncertain spans remain uncertain',()=>{
  const {input,p}=fixture('O1')
  p.orderCell='V1'
  p.mention.reverse()
  const m=locate(p,input.whole,input.bare)
  assert.equal(m.writerCell,'O1')
  assert(!m.delivered)
  p.message.body+=' A'
  assert.equal(locate(p,input.whole,null).writerCell,'?1')
  assert.equal(locate(p,input.whole,null).cut,null)
})

test('locate first-sentence, value and subject pointers independently of lookup status',()=>{
  const {input,p}=fixture('V1')
  const markers=locate(p,input.whole,input.bare)
  const calls=['X','V','A'].map(t=>({type:'tool.draw-find',args:{query:'literal.'+t}}))
  const receipts=calls.map((c,i)=>({position:i+1,type:c.type,status:i?'found':'missing'}))
  const pointers=lookups(input.whole,{steps:[{calls,receipts}]},markers)
  assert.deepEqual(pointers.map(p=>p.origin),['aside','value','subject'])
  assert.deepEqual(pointers.map(p=>p.failed),[true,false,false])
})

test('unobserved and partial outcomes cannot receive complete credit',()=>{
  const {input,p,result}=fixture()
  const {target}=reference(input,p)
  assert(grade(input,p,result(target)).complete)
  const partial=grade(input,p,result(target,{clean:false}))
  assert(partial.exactBoard&&!partial.complete)
  assert.equal(grade(input,p,null).status,'missingRun')
  assert.equal(grade(input,p,result(target,{invoked:false})).status,'notInvoked')
  const absent=grade({...input,whole:null},{...p,message:{missing:'missingPacket'}},null)
  assert(absent.noModel&&!absent.observed&&!absent.complete)
  assert.equal(absent.status,'missingPacket')
})

test('wrong subject, destruction and incorrect value have independent counters',()=>{
  const {input,p,result}=fixture()
  const other=structuredClone(input.scene)
  other.objects[1].label='V'
  other.revision++
  const wrong=grade(input,p,result(other))
  assert(wrong.missed&&wrong.wrongTarget&&wrong.unrequested&&!wrong.destructive)
  other.objects.pop()
  assert(grade(input,p,result(other)).destructive)
  const wrongName=structuredClone(input.scene)
  wrongName.objects[0].label='W'
  wrongName.revision++
  const label=grade(input,p,result(wrongName))
  assert(label.wrongValue&&!label.destructive&&!label.wrongTarget)
})

test('a reversed edge cannot be a correct connection',()=>{
  const {input,p,result,first,second}=fixture()
  const edge={kind:'edge',id:'obj3',start:first.id,end:second.id}
  p.operation=p.goal.action='arrow'
  p.goal.references.push({object:second.id})
  p.expectedFocus=edge.id
  p.delta={id:edge.id,before:null,after:edge}
  const {target}=reference(input,p)
  assert(grade(input,p,result(target,{focus:edge.id})).complete)
  const reverse=structuredClone(target)
  Object.assign(reverse.objects.at(-1),{start:second.id,end:first.id})
  const bad=grade(input,p,result(reverse))
  assert(bad.wrongDirection&&bad.unrequested&&bad.missed&&!bad.complete)
})

test('non-edit controls require an actual acknowledgement for complete credit',()=>{
  const {input,p,result}=fixture()
  Object.assign(p,{kind:'remark',delta:null,expectedFocus:''})
  const noChange=result(input.scene,{focus:''})
  assert(grade(input,p,noChange).exactBoard)
  assert(!grade(input,p,noChange).complete)
  noChange.whole.steps=[{calls:[{type:'tool.dialog-reply',args:{choice:'speech.ack'}}]}]
  assert(grade(input,p,noChange).complete)
})
