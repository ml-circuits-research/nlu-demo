// Offline only. Rebuild reference boards from the typed, pre-author plan.
// The immutable digest must match even when the authored replay failed.
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {join} from 'node:path'
import {unpack} from '../../../../../../wireVM-webmeet/models/common/archive.mjs'
import {edit,start} from '../../../../../../wireVM-webmeet/wireVMTools/diagram/scene.mjs'
import {openState,readState} from '../../../../../../wireVM-webmeet/wireVMTools/common/state.mjs'
import {handle} from '../../../../../../wireVM-webmeet/wireVMTools/common/wires.mjs'
import {base,sha,json,collection,pins} from './io.mjs'

const source='models/common/assets/'
const digest=s=>sha(JSON.stringify(s))
const literal=n=>'literal.'+handle(n)
export const dependencies=pins([source+'runtime.zip',source+'manifest.json','models/common/archive.mjs',
  ...['common/state','common/wires','common/sop-world-instance','common/state-profile',
    'diagram/scene','diagram/ends'].map(k=>'wireVMTools/'+k+'.mjs')])

export async function editor(){
  const bytes=readFileSync(join(base,source,'runtime.zip'))
  const manifest=json(join(base,source,'manifest.json'))
  assert.equal(sha(bytes),manifest.files['runtime.zip'])
  const menu=(await unpack(Uint8Array.from(bytes).buffer)).get('menu')
  const {host}=JSON.parse(new TextDecoder().decode(menu))
  return host
}

export function reference(host,q,p){
  assert.equal(q.id,p.id)
  assert.equal(p.before,digest(q.scene),p.id)
  assert.equal(p.program,digest([q.scene,q.focus,[p.expectedCalls]]),p.id)
  const oldNodes=q.scene.objects.filter(o=>o.kind==='node')
  const assigned=[...p.nodes],arrows=[...p.arrows],styles=[...p.styles]
  const prior=new Set(oldNodes.map(n=>n.label))
  assert(assigned.every(label=>!prior.has(label)))
  let scene=q.scene,focus=q.focus
  const name=id=>scene.objects.find(o=>o.id===id&&o.kind==='node')?.label
  for(const {type,args} of p.expectedCalls){
    if(type==='tool.dialog-reply'){
      assert.equal(p.kind,'remark')
      assert.deepEqual(args,{choice:'speech.ack',source:'user'})
      continue
    }
    if(type==='tool.draw-find'){
      assert(oldNodes.some(o=>literal(o.label)===args.query))
      continue
    }
    if(type==='tool.draw-node'){
      const label=assigned.shift()
      assert(label&&literal(label)===args.name)
      ;[scene,focus]=edit(host,scene,'node',{name:label})
    }else if(type==='tool.draw-set'){
      const {label,property,value}=styles.shift()
      assert.equal(name(args.target),label)
      assert(!prior.has(label))
      assert.deepEqual(args,{target:args.target,property:'p.'+property,value:literal(value)})
      ;[scene,focus]=edit(host,scene,'set',{target:args.target,property,value},true)
    }else{
      assert.equal(type,'tool.draw-arrow')
      assert.deepEqual([name(args.from),name(args.to)],arrows.shift())
      assert(!scene.objects.some(o=>o.kind==='edge'&&o.start===args.from&&o.end===args.to))
      ;[scene,focus]=edit(host,scene,'arrow',args)
    }
  }
  assert(!assigned.length&&!styles.length&&!arrows.length)
  assert.equal(scene.revision,q.scene.revision+p.edits)
  assert.equal(focus,p.expectedFocus)
  // The plan's VM serializes all state, including no-edit replies, through
  // the SOP codec. Restore that key order before hashing. Never round positions.
  const normalized=readState(host,openState(host,{...start(scene),focus})).scene
  assert.deepEqual(scene,normalized)
  assert.equal(digest(normalized),p.after,p.id+' reference board differs from frozen effect')
  return normalized
}

export function checkCache(input,grade){
  for(const {meta} of [input,grade]){
    assert.equal(meta.study,'networks115')
    assert.equal(meta.split,'development')
    assert.equal(meta.collection,collection)
  }
  const {grade:target,raw,compressed,kind,...rest}=input.meta
  assert.equal(grade.meta.raw,target)
  for(const [k,v] of Object.entries(rest))assert.deepEqual(grade.meta[k],v,k)
  assert.deepEqual(input.rows.map(q=>q.id),grade.rows.map(p=>p.id))
}
