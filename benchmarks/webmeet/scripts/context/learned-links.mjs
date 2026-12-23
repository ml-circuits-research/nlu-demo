// Offline release checks. The browser receives a numeric graph projection and
// the signed model. It never sees packs, schedules, expected calls or scores.
import assert from 'node:assert/strict'
import {createHash} from 'node:crypto'
import {mkdir,readFile,writeFile} from 'node:fs/promises'
import {dirname,join} from 'node:path'

const hash=s=>createHash('sha256').update(s).digest('hex')
const configs={
  agreement:{folder:'match110',table:'roles',version:'match110.draw.view.v1'},
  outcomes:{folder:'outcomes118',table:'features',version:'visible-outcome-reference.v1'}
}

export async function releasedLinks(root,study,schedule,info){
  const spec=configs[study.kind]
  if(!spec)return
  assert.equal(info.mode,'wireVSS')
  assert.equal(info.variant,'twice')
  const {simulation:params,tensors}=info
  const slot=schedule[study.kind]
  const path='tools/simulation/'+spec.folder+'/runtime.mjs'
  const bytes=await readFile(join(root,path))
  assert.equal(hash(bytes),slot.runtime)
  const raw=await readFile(join(root,'tests/lineage/simulation',schedule.stage,'packs.json'))
  assert.equal(hash(raw),slot.selection)
  const doc=JSON.parse(raw)
  assert.equal(doc.version,spec.version)
  assert.equal(doc.control,study.control)
  assert.equal(doc.schedule,schedule.control)
  assert.equal(doc.parent,schedule.parents.wireVSS)
  assert.equal(doc.rows??doc.counts.rows,schedule.rows)
  assert.deepEqual(params.joint.schedule,slot.epochs)
  assert.equal(params.joint.source,doc.parent)
  assert(doc[spec.table].length)
  const metadata={version:spec.version,registry:hash(JSON.stringify(doc)),[spec.table]:doc[spec.table]}
  assert.deepEqual(params[study.kind],metadata)
  assert.deepEqual(params.joint[study.kind],metadata)
  if(study.kind==='agreement'){
    assert.deepEqual(info.roles.filter(k=>k>=2**32),doc.roles)
    assert.equal(tensors['messages.weight'].shape[0],2*(info.roles.length+1))
  }else{
    assert.deepEqual(info.roles,doc.roles)
    const arity=tensors['role.weight'].shape[0]/tensors['op.weight'].shape[0]
    assert(Number.isInteger(arity))
    assert.deepEqual(tensors['outcomes.weight'].shape,
      [doc.features.length+arity-1,tensors['keys.weight'].shape[0]])
  }
  return {path,bytes}
}

export async function writeLinks(studio,link){
  const file=join(studio,link.path)
  await mkdir(dirname(file),{recursive:true})
  await writeFile(file,link.bytes,{flag:'wx'})
  assert.deepEqual(await readFile(file),link.bytes)
}
