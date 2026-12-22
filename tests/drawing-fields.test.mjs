import {test} from 'node:test'
import assert from 'node:assert/strict'
import {drawingOutcome} from '../docs/drawing-outcomes.mjs'

const box={id:'b',kind:'node',label:'Relay',shape:'rounded',colour:'blue',background:'teal',x:0,y:0}

test('a new box distinguishes outline and fill in its single visible line',()=>{
  const result=drawingOutcome({objects:[]},{objects:[box]})
  assert.deepEqual(result.lines,['Added node “Relay” · rounded box · Colour blue · Fill teal'])
  assert.deepEqual(result.items,[{id:'b',fields:['added','label','shape','colour','background']}])
})

test('the visitor and the offline observer see the same objects in the same order',()=>{
  const before={objects:[{...box,id:'gone',label:'Old'},box]}
  const after={objects:[{...box,y:20,colour:'black',background:''},{...box,id:'new',label:'New'}]}
  const result=drawingOutcome(before,after)
  assert.deepEqual(result.items.slice(0,result.visible),[
    {id:'gone',fields:['removed']},{id:'b',fields:['colour','background','y']}
  ])
  assert.equal(result.lines[1],'“Relay” · Colour blue → black · Fill teal → auto · Moved (0, 0) → (0, 20)')
  assert.equal(result.items[result.visible].id,'new')
  assert.equal(result.items.length,result.lines.length)
})
