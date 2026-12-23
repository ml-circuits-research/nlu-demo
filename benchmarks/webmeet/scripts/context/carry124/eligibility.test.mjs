import assert from 'node:assert/strict'
import {test} from 'node:test'
import {prerequisite} from './eligibility.mjs'

const node=label=>({kind:'node',label})
const arrow=(from,to)=>({kind:'edge',from,to})
const edge=(id,start,end)=>({kind:'edge',id,start,end})
const scene={objects:[{...node('North'),id:'a',colour:'green',size:'large'},
  {...node('East'),id:'b'},edge('line','a','b')]}
const check=(type,props,board=scene)=>prerequisite({type:'tool.draw-'+type,...props},board)

test('a missing original object blocks a required old identity only',()=>{
  assert.equal(check('rename',{prior:node('South')}).reason,'missing')
  assert.equal(check('delete',{prior:node('East')}).reason,null)
  assert.equal(check('set',{prior:null,field:'colour',value:'green'}).reason,null)
  assert.equal(check('arrow',{goal:arrow('North','South')}).reason,null)
})
test('ordered links and duplicates use the visible ordered endpoint labels',()=>{
  assert.equal(check('arrow',{goal:arrow('North','East')}).reason,'creationAlreadyPresent')
  assert.equal(check('arrow',{goal:arrow('East','North')}).reason,null)
  assert.equal(check('node',{goal:node('North')}).reason,'creationAlreadyPresent')
  assert.equal(check('delete',{prior:arrow('North','East')},
    {objects:[...scene.objects,edge('second','a','b')]}).reason,'nonUnique')
})
test('same-ID property edit requires a change on the old object',()=>{
  assert.equal(check('set',{prior:node('North'),field:'colour',value:'green'}).reason,'alreadySet')
  assert.equal(check('scale',{prior:node('North'),field:'size',value:'large'}).reason,'alreadySet')
  assert.equal(check('set',{prior:node('North'),field:'colour',value:'blue'}).reason,null)
})
