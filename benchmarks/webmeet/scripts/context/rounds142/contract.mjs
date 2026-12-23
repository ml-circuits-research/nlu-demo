// A stage may change only the supervised schedule, candidate, and sidecar.
import assert from 'node:assert/strict'
import {join} from 'node:path'
import {protocol,source,study,split,own,pins,hash,json,projection,schedules} from './io.mjs'

export const lock={
  ready:'f2b13f403fc05edc77c64cdfcf6518f351107e3fda8ecc8a654400751a5cd963',
  population:'bcb507df62cca4674cf7282a1c6789ec567b0cf028f25d497797a8ab8e121325',
  menu:'3d28ebd6e653fa402a98ebd0df70f3391049d240884c293cdcb724beb066e043',
  fingerprint:'72937b0de89e951842141bd253be70d62d0505f41cc4c2ab4bbedc4ac138d842'
}
export function ready(cache){
  const path=join(cache,'ready.json')
  assert.equal(hash(path),lock.ready)
  const data=json(path)
  assert(data.source===source&&data.protocol===protocol&&data.study===study&&data.split===split)
  return data
}

export const worker=()=>own('contract.mjs','run.mjs','capture.mjs','session.mjs',
  '../../../../../docs/model-comparison/reset-consent.mjs')
export function executable(){
  const files={
    'tools/simulation':'load arms contrasts74/reader shared93/variants boundary92/project boundary92/features boundary92/scorer rounds131/transaction',
    models:'index wireVSS/inference wireVSS/attention',
    'models/common':'runtime release reference-policy archive network encoder propagation source-features binding space intents tensors training/translate circuit-policy circuit-link circuits shared-syntax editor-execution exchanges committed-replies',
    'models/profiling/interview':'adjacent config policy-config',
    wireVMTools:'index',
    'wireVMTools/profiling':'index sequence frames identity facts interview roles questions/contract questions/provider questions/state',
    'wireVMTools/knowledge':'index',
    'wireVMTools/common':'wires state vm registry effect-profile knowledge-context value-observations library-acts policy-contract inference source-order source-segments parser restore-menu state-profile rejection-profile receipts tool-contract sop-world-instance',
    'wireVMTools/diagram':'index draw scene svg drawing-hashes bulk/actions bulk/contract bulk/lists bulk/native bulk/provider endpoint-menu target-menu connection-menu lookup lookup-book reference-book ends',
    'wireVMTools/diagram/parameters':'index arrow label book anaphora property references size name target scope connect reference-groups',
    'wireVMTools/misc':'acknowledgement reply'
  }
  const modules=Object.entries(files).flatMap(([dir,names])=>names.split(' ').map(s=>dir+'/'+s+'.mjs'))
  return pins([...modules,'models/common/assets/manifest.json','models/common/assets/nlu/morph.mjs','models/common/assets/kernels.wasm','models/common/assets/runtime.zip',
    ...['inputs','fit','weights'].map(k=>'tests/lineage/simulation/boundary92/'+k+'.json')])
}

export function verifyPolicy(p,stage,data){
  assert(Object.hasOwn(schedules,stage))
  assert.equal(p.name,'wireVSS-mass38-'+stage+'-731')
  assert.equal(p.schedule,schedules[stage])
  assert.equal(p.stage,stage)
  assert.equal(p.mode,'wireVSS')
  assert.equal(p.seed,731)
  assert.equal(p.arm,'frozen')
  assert.equal(p.argumentContext,'prefix')
  assert.equal(p.limit,4096)
  assert.equal(p.positions,4096)
  assert.equal(p.context,'copied')
  assert.equal(p.inputProjection,'pointer')
  assert(p.composeKnowledge&&p.acknowledgement)
  assert(p.actualPredictions&&!p.teacherForcing&&!p.reusePrefix&&p.circuits)
  assert.equal(p.variant,projection.name)
  assert.deepEqual(p.projection,{base:projection.base,lookup:projection.lookup})
  assert.equal(p.condition,'input4')
  assert.equal(p.menu,lock.menu)
  assert.deepEqual(p.reader,data.reader)
  assert.deepEqual(p.rules,['arrow','lookup','name','property','size'])
  assert(p.nominalSpans&&p.sourceOrder&&p.partialResults&&p.discussionFocus)
  assert(!p.connectHints&&!p.targetHints&&!p.endpointHints&&!p.relation&&!p.quantity&&!p.segmentValues)
  assert.equal(p.sources['tools/simulation/contrasts74/reader.mjs'],data.inputs['tools/simulation/contrasts74/reader.mjs'])
  assert.equal(p.sources['tools/simulation/rounds131/transaction.mjs'],lock.fingerprint)
  assert.equal(p.sources['tools/simulation/boundary92/project.mjs'],projection.projector)
  assert.equal(p.sources['tests/lineage/simulation/boundary92/weights.json'],projection.weights)
  assert.equal(p.code['PROTOCOL.md'],protocol)
  assert(p.weights?.length===64&&p.sidecar?.length===64)
}

export function matchPolicies(a,b){
  const shared=({name,stage,schedule,weights,sidecar,...rest})=>rest
  assert.notEqual(a.weights,b.weights)
  assert.deepEqual(shared(a),shared(b),'Different settings or executable dependencies')
}
