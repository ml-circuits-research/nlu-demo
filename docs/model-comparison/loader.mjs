import {lemmatiseWord} from './build/nlu/morph.mjs'
import {network,unpack} from './browser/editor-network.mjs'
import {verified} from './browser/knowledge-context.mjs'
import {restoreMenu} from './experiments/compare/restore-menu.mjs'
import {loadGemma} from './function-gemma.mjs'
import initSQL from './build/sql/sql.mjs'

export async function loadPolicy(key,parse,stage,expected,api){
  const manifest=await (await fetch(new URL('./manifest.json',import.meta.url),{cache:'no-cache'})).json()
  const files=manifest.files
  const load=async file=>{
    if(!Object.hasOwn(files,file))throw Error('Missing asset '+file)
    const r=await fetch(new URL('build/'+file+'?v='+files[file].slice(0,12),import.meta.url))
    if(!r.ok)throw Error('Could not load '+file+' ('+r.status+')')
    return verified(await r.arrayBuffer(),files[file])
  }
  const external=key==='apiLLM'
  const item=manifest.items.find(r=>external?r.arm==='typed':r.name===key)
  if(!item)throw Error('Unknown model '+key)
  const hash=files[item.mode==='toolLLM'?'gemma/model.json':key+'.zip']
  if(expected&&expected!==hash)throw Error('Updated model available. Reload the page.')
  stage('Loading the tool contracts')
  const [bytes,sql]=await Promise.all([load('runtime.zip'),
    item.arm==='baseline'?null:load('sql/sql.wasm').then(wasmBinary=>initSQL({wasmBinary}))])
  const text=new TextDecoder().decode((await unpack(bytes)).get('menu'))
  let runtime=await restoreMenu(text,item.arm,parse,lemmatiseWord,sql,f=>load('knowledge/'+f))
  if(!external&&item.roleOptions){
    const options=item.roleOptions
    if(options.arm!=='roles'||item.arm!=='typed'||item.variant!=='twice'||
       options.packDigest!==files['role-observations.json'])throw Error('Incorrect observation pack')
    const {referencePolicy}=await import('./experiments/role-observations/reference-policy.mjs')
    const active=await referencePolicy(runtime,{...options,pack:await load('role-observations.json')})
    if(active.version.dataset!==item.dataset)throw Error('Observation contract mismatch')
    runtime=active.runtime
  }
  const config=runtime.lib?.config??runtime.host
  config.dataset=item.dataset
  stage('Preparing '+(external?'external API':item.mode))
  let model
  if(external){
    if(!runtime.lib||config.ops.length!==67)throw Error('The required 66-operation menu is unavailable.')
    const {loadApiPolicy}=await import('./api-policy.mjs?v=785e5d22822b32d3')
    return loadApiPolicy(runtime,api,stage)
  }else if(item.mode==='toolLLM'){
    const info=JSON.parse(new TextDecoder().decode(await load('gemma/model.json')))
    if(info.dataset!==item.dataset||info.arm!==item.arm||info.limits.languageTokens!==config.languageTokens||
       !config.ops.slice(1).every((op,i)=>JSON.stringify(info.arguments[op])===JSON.stringify(config.slots[i+1])))
      throw Error('Incompatible toolLLM release')
    model=await loadGemma({info,stage,load,unpack})
  }else if(item.variant){
    if(!['linked','twice'].includes(item.variant)||item.arm!=='typed'||
       ![item.variant+'-'+item.mode,item.variant+'-'+item.mode+'-'+hash.slice(0,12)].includes(item.name)||!runtime.lib?.observeTypes||config.ops.length!==67)
      throw Error('Incompatible linked policy or menu')
    const [{referenceNetwork},zip,wasm]=await Promise.all([
      import('./experiments/references-3561b46fe21cd9b8/network.mjs'),load(key+'.zip'),load('kernels.wasm')])
    const info=(await unpack(zip)).get('manifest.json')
    if(info.dataset!==item.dataset||info.variant!==item.variant||info.mode!==item.mode||!info.roles?.length)
      throw Error('Incorrect linked archive')
    model=await referenceNetwork(zip,wasm,config)
  }else{
    model=await network(await load(key+'.zip'),await load('kernels.wasm'),config)
    if(model.mode!==item.mode)throw Error('Unexpected model')
  }
  return {runtime,model}
}
