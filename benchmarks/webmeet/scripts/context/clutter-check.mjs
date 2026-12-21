// Offline fixture validation only. Never import this file in a scoring runner.
// The controls below prove that the author-supplied effects are reachable in
// the typed editor. No reader, policy, model weights or predictions are used.
import assert from 'node:assert/strict'
import {execFileSync} from 'node:child_process'
import {createHash} from 'node:crypto'
import {readFileSync} from 'node:fs'
import {fileURLToPath} from 'node:url'
import {cases,casesSha256,conditions,board,grade,pitch} from './clutter.mjs'
import {support} from '../../../../../wireVM-webmeet/wireVMTools/index.mjs'
import {begin} from '../../../../../wireVM-webmeet/wireVMTools/common/vm.mjs'
import {wire,str,ref} from '../../../../../wireVM-webmeet/wireVMTools/common/wires.mjs'
import {parse} from '../../../../../wireVM-webmeet/wireVMTools/common/parser.mjs'
import {start,dimensions} from '../../../../../wireVM-webmeet/wireVMTools/diagram/scene.mjs'

const file=fileURLToPath(new URL('../../../../docs/model-comparison/build/runtime.zip',import.meta.url))
const archive=readFileSync(file)
const runtimeSha256=createHash('sha256').update(archive).digest('hex')
const {host}=JSON.parse(execFileSync('unzip',['-p',file,'menu'],{maxBuffer:16*1024**2}),
  (_,v)=>v?.__map?new Map(v.__map):v?.__set?new Set(v.__set):v)
support.install(host)
const fold=s=>s.toLowerCase().replace(/[^a-z0-9]/g,'')
assert.equal(cases.length,300)
assert.equal(new Set(cases.map(c=>fold(c.say))).size,cases.length)
assert.equal(new Set(cases.map(c=>[...c.labels].sort().join('|'))).size,cases.length)
assert.equal(conditions.length,16)
const labels=new Set(),groups={},effects={},positions=Array(6).fill(0)
let bound=0,maxExtent=0
function dimensionsFit(o){
  const [w,h]=dimensions(host,o)
  bound=Math.max(bound,Math.abs(o.x),Math.abs(o.y))
  maxExtent=Math.max(maxExtent,w,h)
  assert(Math.max(w,h)+8<pitch&&bound<100000)
  assert(o.x%pitch===0&&o.y%pitch===0)
}

function verifyShort(c){
  const before=board(c),names=new Map(before.objects.map(o=>[o.label,o.id]))
  assert.equal(names.size,6)
  assert.equal(new Set(c.labels.map(s=>s.toLowerCase())).size,6)
  assert.equal(c.expected.length,c.group==='pair'?2:1)
  const literal=[],checks=[]
  const participants=new Set()
  for(const {op,target,value} of c.expected){
    assert(c.group==='pair'||c.group===op||c.group==='scale'&&['grow','shrink'].includes(op))
    const t=names.get(target)
    assert(t&&c.say.includes(target)&&!participants.has(t))
    participants.add(t)
    if(value!==null)assert(c.say.includes(value))
    effects[op]=(effects[op]??0)+1
    positions[c.labels.indexOf(target)]++
    if(op==='connect'){
      const to=names.get(value)
      assert(to&&!participants.has(to))
      participants.add(to)
      checks.push({type:'tool.draw-arrow',args:{from:t,to}})
    }else if(op==='grow'||op==='shrink'){
      checks.push({type:'tool.draw-scale',args:{target:t,direction:'p.'+op}})
    }else{
      // Supply this literal as an explicit control value for the static check.
      // Runtime predictions must source it from their own reading instead.
      const id='check'+literal.length
      literal.push(wire(id,'vm.value',str('text',value),ref('source','user')))
      if(op==='rename'){
        labels.add(value.toLowerCase())
        checks.push({type:'tool.draw-rename',args:{target:t,name:id}})
      }else{
        checks.push({type:'tool.draw-set',args:{target:t,property:'p.'+op,value:id}})
      }
    }
  }
  const tx=begin(host,parse,start(before),[],literal)
  for(const check of checks)tx.step(check)
  const after=tx.finish().session.scene
  for(const item of after.objects)if(item.kind==='node')dimensionsFit(item)
  assert(grade(host,before,after,c.expected).matches,c.id)
  assert(!grade(host,before,before,c.expected).matches,c.id)
  const other=after.objects.find(o=>!participants.has(o.id))
  const collateral={...after,objects:after.objects.map(o=>o===other?{...o,colour:'red'}:o)}
  assert(!grade(host,before,collateral,c.expected).matches,c.id)
}
for(const [i,c] of cases.entries()){
  assert.equal(c.id,'clutter-'+String(i+1).padStart(3,'0'))
  groups[c.group]=(groups[c.group]??0)+1
  for(const name of c.labels)labels.add(name.toLowerCase())
  verifyShort(c)
}
assert.deepEqual(Object.values(groups),Array(6).fill(50))

// Every offset moves a six-node block within an otherwise unchanged sequence.
// A single complete set of grid seats suffices for all cases. Verify that the
// full distractor vocabulary is disjoint from every core and replacement name.
const universe=new Set()
for(const c of cases){
  const extra=board(c,conditions.at(-3)).objects.slice(6)
  for(const o of extra){
    dimensionsFit(o)
    const lower=o.label.toLowerCase()
    assert(!labels.has(lower),lower)
    universe.add(lower)
  }
  if(universe.size===35200)break
}
assert.equal(universe.size,35200)
const c=cases[0],largest=board(c,conditions.at(-3))
assert.equal(new Set(largest.objects.map(o=>o.x+','+o.y)).size,32000)
assert.equal(new Set(largest.objects.map(o=>o.id)).size,32000)
assert.equal(new Set(largest.objects.map(o=>o.label.toLowerCase())).size,32000)
for(const condition of conditions){
  const scene=board(c,condition)
  const {offset,nodes}=condition
  assert.equal(scene.objects.length,nodes)
  const ordered=scene.objects.slice()
  const core=ordered.splice(offset,6)
  assert.deepEqual(core,largest.objects.slice(0,6))
  assert.deepEqual(ordered,largest.objects.slice(6,nodes))
}

// A large empty-reading transaction exercises the real state codec and wire ID
// checks. Raise only this check's host capacity. Never launch a large policy.
const tx=begin({...host,workingWires:70000},parse,start(largest),[])
assert.equal(tx.state.length,64002)
assert.equal(tx.state[0].type,'draw.revision')
assert.equal(tx.state.at(-1).type,'draw.history')
assert.deepEqual(tx.projection.scene,largest)
console.log(JSON.stringify({casesSha256,runtimeSha256,requests:cases.length,groups,effects,positions,
  worlds:conditions.length*cases.length,shortExecutorChecks:cases.length,distinctFillerNames:universe.size,
  maximumCentre:bound,maximumDimension:maxExtent,maximumStateWires:tx.state.length,modelsInvoked:0},null,2))
