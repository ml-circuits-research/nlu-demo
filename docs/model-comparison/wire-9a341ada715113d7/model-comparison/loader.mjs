import {referenceGroups} from './wireVMTools/diagram/parameters/reference-groups.mjs'
// Browser entry for the declared wireVSS strategy. The staging script installs
// this file beside its isolated runtime. Absolute paths would break Pages.
import initSQL from '../../build/sql/sql.mjs'
import {lemmatiseWord} from '../../build/nlu/morph.mjs'
import manifest from '../build/manifest.mjs'
import {verified} from './wireVMTools/common/knowledge-context.mjs'
import {withAcknowledgement} from './wireVMTools/misc/acknowledgement.mjs'
import {interviewPolicy} from './wireVMTools/profiling/sequence.mjs'
import {adjacent} from './models/profiling/interview/adjacent.mjs'
import {openRuntime} from './models/common/runtime.mjs'
import {editorExecution} from './models/common/editor-execution.mjs'
import {exchangeProjection} from './models/common/exchanges.mjs'
import {installCircuits} from './models/common/circuit-policy.mjs'
import {createStrategy} from './models/wireVSS/inference.mjs'
import {boundaryModel} from './tools/simulation/boundary92/scorer.mjs'

async function hash(value){
  const bytes=await crypto.subtle.digest('SHA-256',new TextEncoder().encode(value))
  return Array.from(new Uint8Array(bytes),v=>v.toString(16).padStart(2,'0')).join('')
}
const files=manifest.assets
async function load(name){
  if(!Object.hasOwn(files,name))throw Error('Unknown wireVSS asset '+name)
  const path=new URL('../../build/'+name,import.meta.url)
  path.searchParams.set('v',files[name].slice(0,12))
  const response=await fetch(path)
  if(!response.ok)throw Error('Could not load '+name)
  return verified(await response.arrayBuffer(),files[name])
}
const readJSON=async name=>JSON.parse(new TextDecoder().decode(await load(name)))

export async function loadPolicy(key,parse,stage,expected,_api,limits={}){
  const item=manifest.active.wireVSS
  const {joint}=item
  if(!joint||item.mode!=='wireVSS'||item.name!==key||files[key+'.zip']!==item.sha256||
    expected&&expected!==item.sha256)throw Error('Incorrect wireVSS selection. Reload the demo.')
  if(joint.version!=='repair112'||joint.referenceSearch!=='place111'||joint.partition.name!=='boundary92'||joint.inputCondition!=='input4'||
    joint.arm!=='frozen'||joint.reader.model!==files['nlu/rvss.zip']||
    joint.reader.bundle!==manifest.files['nlu/soplang-nlu.mjs'].sha256)
    throw Error('Unexpected wireVSS input contract')
  const {positions}=joint
  const {contextSize=positions,planSize=positions}=limits
  for(const n of [contextSize,planSize]){
    if(!Number.isSafeInteger(n)||n<1||n>positions)throw Error('Invalid chat budget')
  }
  const openSQL=async()=>initSQL({wasmBinary:await load('sql/sql.wasm')})
  const source={name:key,mode:item.mode,arm:item.arm,variant:item.variant,dataset:joint.sourceMenu}
  stage('Loading '+item.label)
  const base=await openRuntime({item:source,files,load,parse,lemmatiseWord,openSQL,tools:withAcknowledgement})
  let reader
  try{
    const editor=editorExecution(['name','property','arrow','size','lookup'])
    if(JSON.stringify(editor.parameterRules)!==JSON.stringify(joint.parameterRules))
      throw Error('Unexpected diagram parameter rules')
    Object.assign(base.host,editor,{sourceOrder:true,nominalSpans:true,composeKnowledge:true})
    const exact={name:true,property:true,arrow:true,size:true,lookup:true}
    if(JSON.stringify(base.host.parameterRules)!==JSON.stringify(exact))
      throw Error('The wireVSS release requires all five parameter providers')
    const settings=await readJSON(joint.settings)
    const runtime=adjacent(await interviewPolicy(base,settings,{positions,windowSize:contextSize}))
    runtime.host.referenceForms=await readJSON('reference-forms.json')
    runtime.host.referenceSearch=joint.referenceSearch
    runtime.host.resolveMissing=referenceGroups
    const menu=runtime.lib.config
    menu.dataset=await hash(menu.dataset+'-'+joint.arm)
    menu.dataset=await hash(menu.dataset+'-exchanges-v1-'+joint.inputCondition)
    if(menu.dataset!==item.dataset||menu.ops.length!==72)throw Error('Incompatible wireVSS menu')
    menu.limit=runtime.host.limit=planSize
    exchangeProjection(runtime,joint.inputCondition,async text=>{
      if(!reader){
        const nlu=await import('../build/nlu/soplang-nlu.mjs')
        reader=await nlu.createReader({strategy:nlu.rvss,readings:1,modelUrl:await load('nlu/rvss.zip')})
      }
      const syntax=(await reader.propose(text)).candidates?.[0]?.sop
      if(!syntax)throw Error('No syntax for a committed reply')
      return syntax
    })
    // input4 also carries the transcript. Respect a smaller visitor budget
    // on that complete representation without dropping or editing exchanges.
    if(contextSize<positions){
      const encode=runtime.projection.encode
      runtime.projection.encode=tx=>{
        const enc=encode(tx)
        const check=()=>{if(enc.features.length>contextSize)throw Error('Selected context size exceeded')}
        check()
        const add=enc.add
        enc.add=rows=>{add(rows);check()}
        return enc
      }
    }
    const partition=boundaryModel(await readJSON('boundary92.json'))
    const policy=await createStrategy({runtime,item,reusePrefix:false,load})
    const {model}=policy
    if(model.mode!==item.mode)throw Error('Wrong strategy')
    const run=model.run.bind(model),close=model.close?.bind(model)
    model.run=async(...args)=>runtime.remember(await run(...args))
    model.close=async()=>{try{await reader?.close()}finally{await close?.()}}
    installCircuits(model,partition.project)
    return policy
  }catch(error){
    await base.lib?.close?.()
    throw error
  }
}
