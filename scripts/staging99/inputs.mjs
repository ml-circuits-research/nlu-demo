// Read only the four repositories. No existing review run or model evaluation
// is required. In particular, unpacking metadata never instantiates a network.
import assert from 'node:assert/strict'
import {createHash} from 'node:crypto'
import {readFile} from 'node:fs/promises'
import {dirname,join,resolve} from 'node:path'
import {unpack} from '../../../wireVM-webmeet/models/common/archive.mjs'
import {editorExecution} from '../../../wireVM-webmeet/models/common/editor-execution.mjs'

export const root=resolve(import.meta.dirname,'../../..')
export const hash=data=>createHash('sha256').update(data).digest('hex')
export const json=async path=>JSON.parse(await readFile(path,'utf8'))
export const readModule=async path=>{
  const declaration=await readFile(path,'utf8')
  assert(declaration.startsWith('export default '),path)
  return JSON.parse(declaration.slice('export default '.length))
}
export function dependencies(text){
  return Array.from(text.matchAll(/\b(?:from|import(?:\s*\()?)\s*['"]([^'"]+\.mjs)(?:\?v=[a-f0-9]+)?['"]/g),m=>m[1])
}

export async function prepare(comparison,release){
  const sources={}
  async function read(file){
    const bytes=await readFile(join(root,file))
    sources[file]=hash(bytes)
    return bytes
  }
  const source=path=>read('wireVM-webmeet/'+path)
  await Promise.all([
    'scripts/stage-blend86.mjs','scripts/staging99/inputs.mjs','scripts/staging99/verify.mjs',
    'benchmarks/webmeet/scripts/context/ordered-build.mjs'
  ].map(path=>read('nlu-demo/'+path)))
  const loader=await read('nlu-demo/scripts/staging99/loader.mjs')
  const repo='models/wireVSS/weights/candidates/mass38/'
  const study='wireVSS-mass38-blend86-731'
  const record=JSON.parse(await source(repo+study+'.json'))
  const weights=await source(repo+study+'.zip')
  const sha256=hash(weights),name='twice-wireVSS-'+sha256.slice(0,12)
  assert.equal(sha256,'acdc41676d8abe9d8d7cc6b1192d003e8c325727df5829ad7e1ca92201ab16a9')
  assert.equal(record.sha256,sha256)
  assert.equal(record.name,study)
  assert.equal(record.mode,'wireVSS')
  const lineage='tests/lineage/simulation/'
  const schedule=await source(lineage+'blend86/schedule.json')
  const plan=JSON.parse(schedule),p=record.params
  assert.equal(plan.parent,'order74')
  assert.equal(p.parent,hash(await source(repo+'wireVSS-mass38-order74-731.zip')))
  assert.equal(p.parent,plan.parents.wireVSS)
  assert.equal(p.relabel,hash(schedule))
  assert.equal(p.joint.source,p.parent)
  assert.equal(p.joint.relabel,p.relabel)
  assert.equal(p.joint.passes,3)
  assert.equal(p.joint.corpus,p.corpus)
  assert.equal(p.joint.inputCondition,p.inputCondition)
  assert(p.joint.composeKnowledge&&p.joint.inheritedPrefix&&p.joint.nominalSpans)
  assert.equal(p.arm,'frozen')
  assert.equal(p.seed,731)
  assert.equal(p.corpus,'mass38-blend86')
  assert.equal(p.inputCondition,'input4')
  assert.equal(p.context,'copied')
  assert.equal(p.profileTraining,'profile43')
  assert.deepEqual(p.scoreSlots,[269,273])
  for(const flag of ['sourceOrder','acknowledgement','nominalSpans','partialResults','discussionFocus',
    'composeKnowledge','inheritedPrefix','frozen'])assert.equal(p[flag],true,flag)
  for(const flag of ['targetHints','endpointHints','segmentValues'])assert(!p[flag],flag)
  await source('models/common/archive.mjs')
  const zip=await unpack(Uint8Array.from(weights).buffer)
  assert.deepEqual([...zip.keys()],['manifest.json','weights'])
  const info=zip.get('manifest.json')
  assert.deepEqual(info.simulation,p)
  assert.equal(info.dataset,p.menu)
  assert.equal(info.mode,record.mode)
  assert.equal(info.variant,'twice')
  assert.equal(info.inputProjection,'pointer')
  assert.equal(info.argumentContext,'prefix')
  assert(!info.intentTable&&info.tensors['current.weight']&&info.tensors['gain.weight'])
  assert.deepEqual(info.tensors['pos.weight'].shape,[4096,192])
  assert.equal(info.tensors['op.weight'].shape[0],72)

  const partitionFiles=['tools/simulation/boundary92/features.mjs','tools/simulation/boundary92/scorer.mjs',
    ...['inputs','fit','weights'].map(file=>lineage+'boundary92/'+file+'.json')]
  const bytes=await Promise.all(partitionFiles.map(source))
  const [features,,inputs,fit,boundary]=bytes
  const input=JSON.parse(inputs),training=JSON.parse(fit),params=JSON.parse(boundary)
  assert.equal(hash(features),input.files[partitionFiles[0]])
  assert.equal(hash(await source('models/common/circuits.mjs')),input.files['models/common/circuits.mjs'])
  assert.equal(training.inputs,hash(inputs))
  assert.equal(params.source,hash(inputs))
  assert.equal(training.choice,params.name)
  assert.equal(training.weights,hash(boundary))
  const partition={name:'boundary92',sources:Object.fromEntries(partitionFiles.map((path,i)=>[path,hash(bytes[i])]))}

  const library=JSON.parse(await source('models/common/assets/manifest.json'))
  const assets={}
  for(const [path,sha] of Object.entries(library.files)){
    if(path.endsWith('.zip')&&path!=='runtime.zip')continue
    assert.equal(comparison.files[path],sha,path)
    assets[path]=sha
  }
  assert(!process.env.SOP_LLM_DATASET||resolve(process.env.SOP_LLM_DATASET)===join(root,'sop-llm-dataset'),
    'The build uses the sibling sop-llm-dataset')
  const {policyConfig}=await import('../../../wireVM-webmeet/models/profiling/interview/policy-config.mjs')
  for(const path of ['models/profiling/interview/config.mjs','models/profiling/interview/policy-config.mjs',
    'models/common/release.mjs'])await source(path)
  for(const path of ['schemas/common/wirevm.sop','schemas/profiling/tools/extensions/interview/ops.sop',
    'schemas/profiling/worlds/editor/interview/profile.sop','worlds/profiling/editor/interview/constants.sop',
    'worlds/profiling/discovery/axes.json','schemas/profiling/worlds/editor/interview-context/profile.sop',
    'worlds/profiling/editor/interview/questions-rvss.json'])await read('sop-llm-dataset/'+path)
  assert.equal(hash(JSON.stringify(policyConfig)),comparison.files['interview.json'])
  assets['interview.json']=comparison.files['interview.json']
  assets['nlu/rvss.zip']=comparison.files['nlu/rvss.zip']
  assert.equal(p.reader.model,assets['nlu/rvss.zip'])
  assert.equal(p.reader.model,release.files['nlu/rvss.zip'].sha256)
  const reader='soplang-nlu/portableLib/dist/soplang-nlu.mjs'
  const rebuild='Run npm --prefix soplang-nlu/portableLib ci and node soplang-nlu/portableLib/build.mjs --bundle-only'
  const bundle=await read(reader).catch(e=>{throw Error(rebuild,{cause:e})})
  assert.equal(hash(bundle),p.reader.bundle,rebuild)
  await read('soplang-nlu/portableLib/build.mjs')
  await read('soplang-nlu/portableLib/package-lock.json')
  const additions={[name+'.zip']:weights,'boundary92.json':boundary}
  for(const [path,data] of Object.entries(additions))assets[path]=hash(data)
  const joint={arm:p.arm,version:'blend86',positions:4096,settings:'interview.json',
    sourceMenu:library.active.toolVSS.roleOptions.sourceMenu,reader:p.reader,inputCondition:p.inputCondition,
    sourceOrder:true,nominalSpans:true,acknowledgement:true,composeKnowledge:true,
    ...editorExecution(['name','property','arrow','size','lookup']),reusePrefix:false,partition}
  assert.deepEqual(joint.parameterRules,{name:true,property:true,arrow:true,size:true,lookup:true})
  assert.equal(joint.sourceMenu,release.active.wireVSS.joint.sourceMenu)
  const item={name,mode:'wireVSS',arm:'typed',variant:'twice',dataset:p.menu,joint,
    label:'wireVSS · blend86 · boundary92',bytes:weights.length,sha256}
  const modules=new Map()
  async function collect(text,folder){
    assert(!/['"]node:/.test(text),'Node-only dependency in browser code '+folder)
    for(const dependency of dependencies(text)){
      const path=join(folder,dependency)
      if(path.startsWith('../build/')||path.startsWith('../../build/'))continue
      assert(/^(?:models|wireVMTools|tools\/simulation\/boundary92)\//.test(path),path)
      if(modules.has(path))continue
      const data=await source(path)
      modules.set(path,data)
      await collect(data.toString(),dirname(path))
    }
  }
  await collect(loader.toString(),'.')
  // These imports are made by the staged studio and comparison worker.
  for(const entry of ['studio.mjs','worker.mjs']){
    const src=await readFile(join(comparison.root,entry),'utf8')
    await collect(src.split('\n').filter(line=>line.includes("from './wireVMTools/")).join('\n'),'.')
  }
  // Parallel file reads can complete in any order. Use the same canonical
  // path order in the packet, the module URL and the provenance register.
  const ordered=Object.fromEntries(Object.keys(sources).sort().map(path=>[path,sources[path]]))
  const key=hash(JSON.stringify({baseline:release.release,sources:ordered,assets,item})).slice(0,16)
  return {key,item,loader,modules,assets,additions,sources:ordered}
}
