import assert from 'node:assert/strict'
import {test} from 'node:test'
import {readFile} from 'node:fs/promises'
import {gunzipSync} from 'node:zlib'
import {createHash} from 'node:crypto'
import {positive,irrelevant,permute,contrast} from './metrics.mjs'

const cases=new URL('../../../cases/context/invariance35/',import.meta.url)
const sha=x=>createHash('sha256').update(x).digest('hex')
const load=name=>readFile(new URL(name,cases))
const lines=data=>gunzipSync(data).toString().trimEnd().split('\n').map(JSON.parse)
const info=JSON.parse(await load('check.json'))
const labels=lines(await load('goals.jsonl.gz'))
const inputs=lines(await load('inputs.jsonl.gz'))

test('every board is certified and no goal is in the inference files',async()=>{
  assert.deepEqual(info.issues,[])
  assert.equal(inputs.length,1700)
  assert.equal(labels.length,1700)
  for(const [key,name] of [['inputs','inputs.jsonl.gz'],['goals','goals.jsonl.gz'],
    ['swaps','swaps.jsonl'],['unrelated','unrelated.jsonl']])assert.equal(info[key],sha(await load(name)))
  const seen=new Set()
  for(const [i,t] of inputs.entries()){
    assert.deepEqual(Object.keys(t),['id','arm','scene','say','syntax'])
    assert.equal(t.id,labels[i].id)
    assert.equal(t.arm,labels[i].arm)
    assert.equal(labels[i].targets.length,labels[i].calls.length+1)
    assert.equal(labels[i].targets.at(-1)[1],0)
    seen.add(sha(t.say.trim().toLowerCase()))
  }
  assert.equal(seen.size,400)
  assert.deepEqual([...seen].sort(),JSON.parse(await load('exclude.json')))
})

test('single-factor interventions preserve all other world fields and the named targets',()=>{
  const rows=Map.groupBy(inputs,t=>t.id)
  const goals=Map.groupBy(labels,t=>t.id)
  assert.equal(rows.size,300)
  for(const [id,trial] of rows){
    const [base,renamed,coloured,ordered,extra,moved,wording]=trial
    const [ref,...rest]=goals.get(id)
    const required=ref.expected.flatMap(e=>e.op==='connect'?[e.target,e.value]:[e.target])
    const o=base.scene.objects
    const spare=extra.scene.objects.at(-1)
    const slot=renamed.scene.objects.findIndex(a=>a.label===spare.label)
    assert(slot>=0&&!required.includes(o[slot].label))
    const replace=patch=>({...base.scene,objects:o.map((a,i)=>i===slot?{...a,...patch}:a)})
    assert.deepEqual(renamed.scene,replace({label:spare.label}))
    assert.deepEqual(coloured.scene,replace({colour:'red'}))
    assert.deepEqual(ordered.scene,{...base.scene,objects:o.slice().reverse()})
    assert.deepEqual(extra.scene,{...base.scene,objects:[...o,spare]})
    for(const [i,arm] of irrelevant.entries()){
      assert.equal(rest[i].arm,arm)
      assert.equal(trial[i+1].syntax,base.syntax)
      assert.deepEqual(rest[i].calls,ref.calls)
    }
    if(!moved)continue
    assert.deepEqual(wording.scene,base.scene)
    assert.notEqual(wording.say,base.say)
    assert.equal(moved.syntax,base.syntax)
    assert.equal(moved.say,base.say)
    const [a,b]=rest[4].swap
    const other=id=>id===a?b:id===b?a:id
    const expected=o.map(node=>({...node,label:o.find(v=>v.id===other(node.id)).label}))
    assert.deepEqual(moved.scene,{...base.scene,objects:expected})
    const swapped=permute(ref.calls,[a,b])
    assert.notDeepEqual(swapped,ref.calls)
    assert.deepEqual(permute(swapped,[a,b]),ref.calls)
    for(const [i,arm] of positive.entries()){
      assert.equal(rest[4+i].arm,arm)
      assert.deepEqual(rest[4+i].calls,swapped)
    }
  }
})

test('stable wrong decisions and unresponsive positive controls stay visible',()=>{
  const row={id:'test',group:'connect',calls:[{type:'a',args:{from:'u',to:'v'}}],
    votes:[{type:'a',missing:[]},{type:null,missing:[]}],pass:false,error:null,
    delta:{added:[],removed:[],updated:[]}}
  const same=contrast(row,{...row,arm:'order'})
  assert(same.sameProgram&&same.stableButWrong&&!same.both)
  const pair=['u','v']
  const base={...row,pass:true}
  const ignored=contrast(base,{...row,arm:'requestSwap',swap:pair})
  assert(ignored.lost&&!ignored.followedSwap&&ignored.unchangedFromCorrect)
  const swapped=contrast(base,{...base,calls:permute(base.calls,pair),arm:'requestSwap',swap:pair})
  assert(swapped.both&&swapped.followedSwap&&swapped.reason==='argument from')
  const unrelated=contrast(base,{...row,arm:'boardSwap',swap:['x','y']})
  assert(!unrelated.addressed&&!unrelated.followedSwap)
  const blocked=contrast(row,{...row,arm:'extra',calls:[],votes:[{type:'a',missing:['from']}],error:'missing'})
  assert(blocked.reason==='missing argument'&&!blocked.sameProgram&&blocked.rejected)
})
