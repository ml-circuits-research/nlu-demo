import assert from 'node:assert/strict'
import test from 'node:test'
import {readFile} from 'node:fs/promises'
import {openDiscovery} from '../docs/model-comparison/wireVMTools/profiling/discovery/open.mjs'
import {observe} from '../docs/model-comparison/wireVMTools/profiling/discovery/observe.mjs'
import site from '../docs/build/manifest.mjs'

const syntax=negative=>[
  {id:'a',type:'syntax.nominal',slots:[['head','str','I']]},
  {id:'b',type:'syntax.clause',slots:[['form','atom','declarative'],...(negative?[['auxiliary','str','do'],['negation','str',"n't"]]:[]),
    ['verb','str','like'],['subject','ref','a'],['complement','ref','c']]},
  {id:'c',type:'syntax.nominal',slots:[['dependent','str','reading'],['head','str','novels']]}
]
for(const reader of ['rvss','brainvss'])test(reader+' uses real weights, keeps evidence across switches and skips the text encoder',async()=>{
  const fetched=new Set()
  const load=async key=>{
    fetched.add(key)
    return Uint8Array.from(await readFile(new URL('../docs/model-comparison/'+key,import.meta.url))).buffer
  }
  const g=await openDiscovery(load,()=>.25,'toolVSS',{lazy:true,reader,version:site.versions[reader]})
  const first=await g.message('I like reading novels.','toolVSS',syntax(false))
  assert.ok(first.records.some(r=>r.axis==='reading'&&r.value>0&&r.operation.includes('tool.profile-observe')))
  const second=await g.message("I don't like reading novels.",'wireVSS',syntax(true))
  assert.equal(second.profile.turn,2)
  const a=second.profile.groups.flatMap(g=>g.axes).find(x=>x.id==='reading')
  assert.ok(a.mixed)
  assert.deepEqual(a.history.map(e=>e.strategy),['toolVSS','wireVSS'])
  assert.ok(![...fetched].some(k=>/encoder.zip|semantics.json|discovery.zip/.test(k)))
  const missing=await g.message('A story without a reading.','wireVSS',[])
  assert.equal(missing.profile.turn,2)
  const third=await g.message('I love spending hours drawing portraits.','mini')
  assert.equal(third.profile.turn,3)
  assert.ok([...fetched].some(k=>k.endsWith('/encoder.zip')))
  await assert.rejects(g.message('A local story.','apiLLM'),/Configure apiLLM/)
  g.control({action:'clear'})
  assert.equal(g.snapshot().turn,0)
})
test('unknown axes, invalid quotes, invalid directions and low confidence produce no evidence',()=>{
  const text='I read novels.'
  const base={axis:'reading',direction:1,confidence:.9,quote:text}
  const examples=[{axis:'missing'},{direction:0},{quote:'I love novels.'},{confidence:.1},{confidence:Infinity}]
  assert.deepEqual(observe([{id:'reading'}],text,examples.map(m=>({...base,...m}))),[])
})
