import {referenceGroups} from './wireVMTools/diagram/parameters/reference-groups.mjs'
// Browser entry for the declared wireVSS strategy. The staging script installs
// this file beside its isolated runtime. Absolute paths would break Pages.
import initSQL from '../../build/sql/sql.mjs'
import {lemmatiseWord} from '../../build/nlu/morph.mjs'
import manifest from '../build/manifest.mjs'
import {verified} from './wireVMTools/common/knowledge-context.mjs'
import {withAcknowledgement,withCourtesy} from './wireVMTools/misc/acknowledgement.mjs'
import {interviewPolicy} from './wireVMTools/profiling/sequence.mjs'
import {adjacent} from './models/profiling/interview/adjacent.mjs'
import {openRuntime} from './models/common/runtime.mjs'
import {executions} from './models/common/editor-execution.mjs'
import {editorWords} from './wireVMTools/diagram/editor-words.mjs'
import {exchangeProjection} from './models/common/exchanges.mjs'
import {installCircuits} from './models/common/circuit-policy.mjs'
import {createStrategy as wireVSS} from './models/wireVSS/inference.mjs'
import {createStrategy as toolVSS} from './models/toolVSS/inference.mjs'
import {createStrategy as textVSA} from './models/textVSA/inference.mjs'
import {openSmallTalk,openReasoning,resolveTalkMenu} from './models/textVSA/smalltalk.mjs'
import {loadCommonsense,setDefaultCommonsense} from './wireVMTools/misc/reasoning/commonsense.mjs'
import {ackFallbackModule} from './wireVMTools/common/dialog.mjs'
import {createStrategy as apiLLM} from './models/apiLLM/policy.mjs'
import {createStrategy as toolLLM} from './models/toolLLM/policy.mjs'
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

const strategies={wireVSS,textVSA,toolVSS,toolLLM,apiLLM}

export async function loadPolicy(key,parse,stage,expected,_api,limits={}){
  const external=key==='apiLLM',item=external?{...manifest.active.wireVSS,joint:{...manifest.active.wireVSS.joint,...(manifest.apiChunker?{syntacticChunker:manifest.apiChunker}:{})},name:key,mode:key,label:key}:Object.values(manifest.active).find(i=>i.name===key),joint=item?.joint
  if(!joint||!external&&item.mode!=='toolLLM'&&files[key+'.zip']!==item.sha256||
    expected&&expected!==item.sha256)throw Error('Incorrect wireVSS selection. Reload the demo.')
  if(joint.version!=='starts162'||!executions[joint.execution]||joint.referenceSearch!=='place111'||joint.partition.name!==executions[joint.execution].splitter||joint.inputCondition!=='input4'||
    joint.arm!=='frozen'||joint.reader.model!==files['nlu/rvss.zip']||
    joint.reader.bundle!==manifest.files['nlu/soplang-nlu.mjs'].sha256)
    throw Error('Unexpected wireVSS input contract')
  if(joint.syntacticChunker&&(!['textVSA','toolLLM','apiLLM'].includes(item.mode)||files[joint.syntacticChunker.file]!==joint.syntacticChunker.sha256))
    throw Error('Unexpected syntacticChunker input contract')
  // The language models have no menu of their own: they take that of wireVSS.
  const language=item.mode==='toolLLM',borrowed=external||language
  let api,link
  if(external){
    const {label,apiMenu,apiProfile}=await import(new URL('../../api-settings.mjs',import.meta.url).href)
    api={..._api,label:label(_api),menu:apiMenu,profile:apiProfile}
  }
  const {positions}=joint
  const {contextSize=positions,planSize=positions}=limits
  for(const n of [contextSize,planSize]){
    if(!Number.isSafeInteger(n)||n<1||n>positions)throw Error('Invalid chat budget')
  }
  const openSQL=async()=>initSQL({wasmBinary:await load('sql/sql.wasm')})
  const source={name:borrowed?manifest.active.wireVSS.name:key,mode:borrowed?'wireVSS':item.mode,arm:item.arm,variant:item.variant,dataset:joint.sourceMenu}
  stage('Loading '+item.label)
  const base=await openRuntime({item:source,files,load,parse,lemmatiseWord,openSQL,tools:joint.courtesy?withCourtesy:withAcknowledgement})
  let reader
  try{
    const version=executions[joint.execution]
    if(JSON.stringify(version.host.parameterRules)!==JSON.stringify(joint.parameterRules))
      throw Error('Unexpected diagram parameter rules')
    Object.assign(base.host,structuredClone(version.host),{sourceOrder:true,nominalSpans:true,composeKnowledge:true})
    if(joint.syntacticChunker)base.host.syntacticChunker=true
    // A version that appends tools to the menu says so before the menu is compiled.
    if(version.extensions)base.host.extensions=true
    // A version in which a row of nodes may be the target of an edit says so before the menu is compiled too.
    if(version.setTargets)base.host.setTargets=version.setTargets
    const settings=await readJSON(joint.settings)
    if(joint.terms)settings.terms=await readJSON(joint.terms)
    if(joint.links)settings.links=await readJSON(joint.links)
    const runtime=adjacent(await interviewPolicy(base,settings,{positions,windowSize:contextSize}))
    runtime.host.referenceForms=await readJSON('reference-forms.json')
    runtime.host.referenceSearch=joint.referenceSearch
    runtime.host.resolveMissing=referenceGroups
    Object.assign(runtime.host,structuredClone(version.host))
    if(joint.syntacticChunker)runtime.host.syntacticChunker=true
    const menu=runtime.lib.config
    // By list: the structure words of the version. By role: the words of the books as the version pins them, and the list if it names one.
    // From version 18: the words the archive carries, books and data in one list.
    const own=version.shown==='archive'?await readJSON(joint.shown??'shown-words.json'):null,listed=own?own.words:version.words?(await readJSON(version.words)).words:[]
    const books=own?[]:version.visible?(await readJSON(version.visible)).words:editorWords(runtime.host)
    menu.words=version.placeholders==='role'?new Set([...books,...listed]):new Set(listed)
    if(version.placeholders==='role')menu.placeholders='role'
    // The part of them that stays visible inside a nominal, where the names stand.
    if(own?.inside)menu.nominalWords=new Set(own.inside)
    // A version may write a word outside a nominal that the model does not know as one code.
    if(version.unknown==='coded')menu.unknownWords=true
    menu.dataset=await hash(menu.dataset+'-'+joint.arm)
    menu.dataset=await hash(menu.dataset+'-exchanges-v1-'+joint.inputCondition)
    if(menu.dataset!==item.dataset||menu.ops.length!==(version.extensions?75:72))throw Error('Incompatible wireVSS menu')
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
    const partition=joint.syntacticChunker?null:boundaryModel(await readJSON(version.splitter))
    if(language)link=await (await import(new URL('../../../function-gemma.mjs',import.meta.url).href)).loadGemma({info:manifest.gemma,stage})
    const policy=await strategies[item.mode]({runtime,item,reusePrefix:true,load,api,link,stage})
    const {model}=policy
    if(model.mode!==item.mode)throw Error('Wrong strategy')
    if(model.inferredSummary&&limits?.groundedContext!==false){runtime.host.groundedContext=true;runtime.host.inferredSummary=true}
    else if(limits?.groundedContext===false){runtime.host.groundedContext=false;runtime.host.inferredSummary=false}
    else if(!model.inferredSummary)runtime.host.inferredSummary=false
    let stMod,rsMod
    if(item.mode==='textVSA'&&(manifest.smallTalk||manifest.reasoning)&&limits?.smallTalk!==false){
      const labelSpec=manifest.smallTalk??manifest.reasoning
      const [stLabels,stAxes]=await Promise.all([readJSON(labelSpec.labels),readJSON(labelSpec.axes)])
      if(manifest.commonsense){
        setDefaultCommonsense(await loadCommonsense(new Uint8Array(await load(manifest.commonsense.file))))
      }
      if(manifest.reasoning){
        rsMod=await openReasoning({
          runtime,
          item:{name:manifest.reasoning.name,mode:'textVSA',variant:'twice'},
          menu:await resolveTalkMenu(stLabels,stAxes,manifest.reasoning.dataset),
          shared:model.saidFiles,
          load:file=>load(file==='starts162.zip'?item.name+'.zip':file),
          labels:stLabels,
          axes:stAxes,
          seedOffset:Math.floor(Math.random()*1000003)
        })
      }
      if(manifest.smallTalk){
        stMod=await openSmallTalk({
          runtime,
          item:{name:manifest.smallTalk.name,mode:'textVSA',variant:'twice'},
          menu:await resolveTalkMenu(stLabels,stAxes,manifest.smallTalk.dataset),
          hideReasonState:Boolean(manifest.reasoning),
          shared:model.saidFiles,
          load:file=>load(file==='starts162.zip'?item.name+'.zip':file),
          labels:stLabels,
          axes:stAxes,
          seedOffset:Math.floor(Math.random()*1000003)
        })
      }
      runtime.host.smallTalk=true
      if(limits?.groundedContext!==false)runtime.host.groundedContext=true
      runtime.dialog=[...(rsMod?[rsMod]:[]),...(stMod?[stMod]:[]),...(runtime.host.acknowledge?[ackFallbackModule(runtime.host.acknowledge)]:[])]
    }
    const run=model.run.bind(model),close=model.close?.bind(model)
    model.run=async(...args)=>runtime.remember(await run(...args))
    model.close=async()=>{try{await rsMod?.model?.close?.();await stMod?.model?.close?.();await reader?.close()}finally{await close?.()}}
    installCircuits(model,partition?.project)
    if(borrowed)model.whole()
    return policy
  }catch(error){
    await base.lib?.close?.()
    throw error
  }
}
