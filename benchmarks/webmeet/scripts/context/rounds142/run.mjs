// Isolated candidate process. It opens only the input cache and portable
// model assets. All target and training overlap data remain in the scorer.
import assert from 'node:assert/strict'
import {existsSync,readFileSync} from 'node:fs'
import {resolve,join} from 'node:path'
import {unpack} from '../../../../../../wireVM-webmeet/models/common/archive.mjs'
import {loadCandidate} from '../../../../../../wireVM-webmeet/tools/simulation/load.mjs'
import {configure} from '../../../../../../wireVM-webmeet/tools/simulation/shared93/variants.mjs'
import {close,readerId} from '../../../../../../wireVM-webmeet/tools/simulation/contrasts74/reader.mjs'
import boundary from '../../../../../../wireVM-webmeet/tools/simulation/boundary92/project.mjs'
import {base,study,split,source,protocol,load,header,hash,json,store,packets,projection,
  schedules,assertInput} from './io.mjs'
import {executable,lock,worker,verifyPolicy,ready} from './contract.mjs'
import {observer} from './capture.mjs'

const [cache,out,stage,variant,...span]=process.argv.slice(2)
assert(cache&&out&&resolve(cache)!==resolve(out)&&span.length<=3,
  'Usage: node run.mjs CACHE OUT STAGE joint93 [first stride stop]')
assert(Object.hasOwn(schedules,stage)&&variant===projection.name)
assert(process.env.WEBMEET_ARCHIVE_CONTROL!=='1')
const seal=ready(cache)
assert.deepEqual(seal.reader,readerId)
const name='wireVSS-mass38-'+stage+'-731'
const location=['models/wireVSS/weights/candidates/mass38','runs/mass38']
  .map(path=>join(base,path,name)).find(path=>existsSync(path+'.zip')&&existsSync(path+'.json'))
assert(location,'Missing candidate '+name)
const weights=hash(location+'.zip'),sidecar=hash(location+'.json')
const info=json(location+'.json'),{params}=info
assert(info.sha256===weights&&info.mode==='wireVSS'&&info.name===name)
assert.equal(params.corpus,'mass38-'+stage)
assert.equal(params.inputCondition,'input4')
assert.deepEqual(params.reader,seal.reader)
assert.equal(params.relabel,schedules[stage])
assert.equal(params.menu,lock.menu)
const manifest=(await unpack(Uint8Array.from(readFileSync(location+'.zip')).buffer)).get('manifest.json')
assert.deepEqual(manifest.simulation,params)
assert.equal(manifest.dataset,params.menu)
for(const k of ['context','argumentContext','inputProjection'])assert.equal(manifest[k],params[k])


const view=observer()
const {model,runtime}=await loadCandidate('wireVSS',location+'.zip',undefined,view.trace,
  {reusePrefix:false,circuits:false})
try{
  const {host}=runtime
  assert(!model.circuitPolicy&&runtime.projection?.encode&&runtime.remember)
  const {description,project,files}=await configure(variant,model,runtime)
  assert.equal(project,boundary)
  const execute=view.attach(model,runtime,project)
  const policy={stage,name,mode:model.mode,variant,weights,sidecar,schedule:params.relabel,seed:params.seed,
    arm:params.arm,reader:readerId,projection:description,condition:runtime.inputCondition,
    menu:runtime.lib.config.dataset,code:worker(),sources:executable(),actualPredictions:true,
    reusePrefix:false,circuits:model.circuitPolicy,teacherForcing:false,
    rules:Object.keys(host.parameterRules).filter(k=>host.parameterRules[k]).sort(),
    acknowledgement:params.acknowledgement,context:params.context,inputProjection:params.inputProjection,
    limit:host.limit,positions:host.positions,argumentContext:params.argumentContext}
  assert.equal(runtime.lib.config.positions,host.positions)
  assert.equal(runtime.lib.config.limit,host.limit)
  for(const key of ['nominalSpans','sourceOrder','partialResults','discussionFocus','composeKnowledge',
    'targetHints','segmentValues','endpointHints','connectHints','quantity','relation'])policy[key]=!!host[key]
  for(const file of files)assert(policy.sources[file],file)
  verifyPolicy(policy,stage,seal)
  for(const i of packets(...span)){
    const input=hash(header(cache,i,'input'))
    assert.equal(input,seal.files[i])
    const {meta,rows}=load(cache,i,'input')
    assert(meta.study===study&&meta.protocol===protocol&&meta.split===split&&meta.source===source)
    assert.deepEqual(meta.reader,readerId)
    for(const q of rows)assertInput(q)
    if(existsSync(header(out,i,'actual'))){
      const old=load(out,i,'actual')
      assert.equal(old.meta.input,input)
      assert.deepEqual(old.meta.policy,policy)
      assert.deepEqual(old.rows.map(x=>x.id),rows.map(x=>x.id))
      continue
    }
    const records=[]
    for(const row of rows)records.push(await execute(row))
    assert.equal(hash(header(cache,i,'input')),input)
    store(out,i,'actual',{study,protocol,split,source,ready:lock.ready,input,policy},records)
    const turns=records.flatMap(r=>r.turns)
    const count=key=>turns.filter(x=>x.status===key).length
    console.log(stage,i,'conversations',rows.length,'returned',count('returned'),
      'unavailable',count('missingMessage')+count('readingError'),
      'failed',count('decodeFailure')+count('runtimeFailure'))
  }
  assert.deepEqual(policy.code,worker())
  assert.deepEqual(policy.sources,executable())
  assert.equal(hash(location+'.zip'),weights)
  assert.equal(hash(location+'.json'),sidecar)
}finally{
  await model.close?.()
  await runtime.lib.close()
  await close()
}
