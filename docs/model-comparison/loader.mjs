import {lemmatiseWord} from './build/nlu/morph.mjs'
import {verified} from './wireVMTools/common/knowledge-context.mjs'
import {openRuntime} from './models/common/runtime.mjs'
import {openStrategy} from './models/index.mjs'

export async function loadPolicy(key,parse,stage,expected,api,interview){
  const manifest=await (await fetch(new URL('./manifest.json',import.meta.url),{cache:'no-cache'})).json()
  const files=manifest.files
  const load=async file=>{
    if(!Object.hasOwn(files,file))throw Error('Missing asset '+file)
    const r=await fetch(new URL('build/'+file+'?v='+files[file].slice(0,12),import.meta.url))
    if(!r.ok)throw Error('Could not load '+file+' ('+r.status+')')
    return verified(await r.arrayBuffer(),files[file])
  }
  const external=key==='apiLLM'
  const item=external?{arm:'typed',mode:key}:manifest.items.find(r=>r.name===key)
  if(!item)throw Error('Unknown model '+key)
  if(expected&&expected!==files[key+'.zip'])throw Error('Updated model available. Reload the page.')
  stage('Loading the tool contracts')
  const openSQL=async()=>{
    const [sql,wasmBinary]=await Promise.all([import('./build/sql/sql.mjs'),load('sql/sql.wasm')])
    return sql.default({wasmBinary})
  }
  const runtime=await openRuntime({item,files,load,parse,lemmatiseWord,openSQL})
  stage('Preparing '+item.mode)
  if(external){
    const {label,apiMenu,apiProfile}=await import('./api-settings.mjs')
    api={...api,label:label(api),menu:apiMenu,profile:apiProfile}
  }
  if(interview&&(external||files[item.name+'.zip']!==interview.parent))throw Error('Unexpected interview parent')
  const loadModel=async file=>{
    if(!interview||file!==item.name+'.zip')return load(file)
    const url=new URL('./'+interview.file+'?v='+interview.sha256.slice(0,12),import.meta.url)
    const r=await fetch(url)
    if(!r.ok)throw Error('Could not load '+interview.file+' ('+r.status+')')
    return verified(await r.arrayBuffer(),interview.sha256)
  }
  const policy=await openStrategy(item.mode,{runtime,item,load:loadModel,api,stage})
  if(interview&&!policy.model.interview)throw Error('Incomplete interview model. Reload the page.')
  return policy
}
