// Typed, post-commit examples. No reader, policy or executor is run here.
import {test} from 'node:test'
import assert from 'node:assert/strict'
import {drawingOutcome} from '../docs/drawing-outcomes.mjs'

const first={id:'a',kind:'node',label:'Intake',colour:'blue',shape:'circle',size:'small',x:0,y:0}
const last={id:'b',kind:'node',label:'Review',colour:'grey',shape:'rounded',size:'medium',x:320,y:0}
const edge={id:'e',kind:'edge',start:'a',end:'b',label:'Next',style:'solid',startcap:'none',endcap:'arrow'}
const group={id:'g',kind:'group',label:'Team',members:['a','b']}
const board={objects:[first,last,edge,group],bars:[],layout:'row',focus:'a'}

test('empty, refused and profile-only changes do not add a drawing receipt',()=>{
  assert.equal(drawingOutcome(null,board),null)
  assert.equal(drawingOutcome(board,structuredClone(board)),null)
  assert.equal(drawingOutcome(board,{...board,modules:{profiling:{axes:{a:1}}},pending:'which'}),null)
})

test('a small wrong-object change is named by actual ID and the old name survives rename',()=>{
  const after={...board,objects:[{...first,colour:'pink'},{...last,label:'Approve'},edge,group]}
  assert.deepEqual(drawingOutcome(board,after).lines,[
    '“Intake” · Colour blue → pink','“Review” · Renamed to “Approve”'
  ])
  assert.deepEqual(drawingOutcome(board,{...board,focus:'b'}).lines,['Focus node “Intake” → node “Review”'])
})

test('lost objects, connected arrows, dissolved groups and chart bars are counted before additions',()=>{
  const before={...board,bars:[['Week',0]]}
  const after={...board,objects:[last,{...first,id:'c'}],focus:'c',canUndo:true,canRedo:false}
  const summary=drawingOutcome(before,after)
  assert.deepEqual(summary.lines,[
    'Removed node “Intake”','Removed arrow “Intake” → “Review” · “Next”','Removed group “Team”',
    'Removed bar “Week” · 0','Added node “Intake” · small blue circle'
  ])
  assert.equal(summary.removed,4)
  assert.equal(summary.visible,2)
  assert.equal(summary.more,'Show 3 more changes (2 removed)')
  assert.equal(summary.undo,'Try Undo in Diagram.')
})

test('undo hint requires actual edit history, no open question and no redo path',()=>{
  const after={...board,objects:[last]}
  for(const extra of [{},{canUndo:false},{canUndo:true,pending:'which'},{canUndo:true,canRedo:true}])
    assert.equal(drawingOutcome(board,{...after,...extra}).undo,'')
  assert.equal(drawingOutcome(board,{...board,objects:[...board.objects,{...last,id:'x'}],canUndo:true}).undo,'')
})

test('studio and VM views yield the same English lines, including all zero-valued fields',()=>{
  const before={...board,bars:[['Week',12]]}
  const after={...board,layout:'grid',objects:[{...first,x:84,y:1,size:'large'},last,
    {...edge,start:'b',end:'a',style:'dotted',tail:0,endcap:'circle'},group],bars:[['Week',0],['Day',5]]}
  const vm=view=>({scene:{objects:view.objects,bars:view.bars,layout:{axis:view.layout}},focus:view.focus,
    back:[],forward:[],pending:null})
  const result=drawingOutcome(before,after)
  assert.deepEqual(result,drawingOutcome(vm(before),vm(after)))
  assert.deepEqual(result.lines,[
    'Layout row → grid','“Intake” · Size small → large · Moved (0, 0) → (84, 1)',
    'Arrow “Intake” → “Review” · Now “Review” → “Intake” · Style solid → dotted · End marker arrow → circle · Start angle auto → 0°',
    'Bar “Week” · 12 → 0','Added bar “Day” · 5'
  ])
})

test('only the first two effects are previewed on a large board, with no omissions in the full list',()=>{
  const objects=Array.from({length:100},(_,i)=>({...last,id:'id'+i,label:'Item '+i}))
  const result=drawingOutcome({objects:[]},{objects})
  assert.equal(result.visible,2)
  assert.equal(result.lines.length,100)
  assert.equal(result.more,'Show 98 more changes')
  assert.equal(result.lines.at(-1),'Added node “Item 99” · rounded box')
})
