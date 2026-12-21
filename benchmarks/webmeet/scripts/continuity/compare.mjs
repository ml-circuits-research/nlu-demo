// Replay the first changed scores using three independent runtime instances.
// Never give a reference action to a policy. Sol's prepared condition uses the
// reference history only up to the turn before the evaluated request.
import {readFile} from 'node:fs/promises'
import {readFileSync} from 'node:fs'
import {createHash} from 'node:crypto'
import assert from 'node:assert/strict'
import {asset,manifest} from '../../../../../wireVM-webmeet/models/common/release.mjs'
import {sentences} from '../../../../../wireVM-webmeet/models/common/training/translate.mjs'
import {fileURLToPath} from 'node:url'
const [, ,tmp,mode]=process.argv
const old=tmp+'/docs/model-comparison/'
const root=fileURLToPath(new URL('../../../../../wireVM-webmeet/',import.meta.url))
const bundle=manifest.active[mode].name+'.zip'
async function published(){
  const load=file=>import(old+file+'.mjs')
  const {restoreMenu}=await load('experiments/compare/restore-menu')
  const {referencePolicy}=await load('experiments/role-observations/reference-policy')
  const {unpack}=await load('browser/editor-network')
  const {parse}=await load('sopworld/src/parser')
  const {lemmatiseWord}=await load('build/nlu/morph')
  const {default:sql}=await load('build/sql/sql')
  const archive=JSON.parse(await readFile(old+'manifest.json'))
  const item=archive.items.find(r=>r.name===manifest.active[mode].name)
  for(const f of ['runtime.zip','kernels.wasm','role-observations.json',bundle,'nlu/morph.mjs']){
    assert.equal(archive.files[f],manifest.files[f])
  }
  const menu=new TextDecoder().decode((await unpack(await asset('runtime.zip'))).get('menu'))
  const base=await restoreMenu(menu,item.arm,s=>parse(s,{ordered:true}),lemmatiseWord,
    await sql({wasmBinary:await asset('sql/sql.wasm')}),f=>asset('knowledge/'+f))
  // The public roles checkpoint attaches a provider. Steps uses the typed menu directly.
  const {referenceNetwork}=await load('experiments/references-3561b46fe21cd9b8/network')
  if(!item.roleOptions)base.lib.config.dataset=item.dataset
  const policy=item.roleOptions?
    await referencePolicy(base,{...item.roleOptions,pack:await asset('role-observations.json')}):
    {runtime:base,load:(zip,kernel)=>referenceNetwork(zip,kernel,base.lib.config)}
  assert.equal(policy.runtime.lib.config.dataset,item.dataset)
  const model=await policy.load(await asset(bundle),await asset('kernels.wasm'))
  return {model,runtime:policy.runtime,...await load('browser/editor-state'),...await load('browser/editor-scene'),
    ...await load('browser/editor-vm'),...await load('experiments/compare/inference')}
}
async function moved(path){
  const load=file=>import(path+'wireVMTools/'+file+'.mjs')
  const {registry}=await load('common/registry')
  const tools=registry(await Promise.all(['diagram','profiling','knowledge','misc'].map(async name=>
    (await load(name+'/index')).default)))
  const {openModel}=await import(path+'models/common/release.mjs')
  return {...await openModel(mode,{tools}),...await load('common/state'),...await load('diagram/scene'),
    ...await load('common/vm'),...await load('common/inference')}
}
const systems={published:await published(),moved:await moved(tmp+'/'),fixed:await moved(root)}
const hash=b=>createHash('sha256').update(b).digest('hex')
async function replay(api,rows,prepared){
  const {runtime,model,request,restore,initial,start,parseProgram}=api
  let state=rows[0].module?start(initial([])):restore(runtime.host,rows[0].initial_world)
  const path=[]
  for(const [i,row] of rows.entries()){
    const tx=request(runtime,state,sentences(row.syntax),row.text)
    if(prepared&&i<rows.length-1){
      for(const op of parseProgram(row.calls))await tx.step(op)
      state=tx.finish().session
      continue
    }
    const inputs=[]
    const prediction=await tx.predict({begin(){
      const choose=model.begin()
      return enc=>{
        inputs.push(Buffer.from(JSON.stringify([enc.features,enc.types,enc.handles])))
        return choose(enc)
      }
    }})
    const {calls,response,error}=prediction
    path.push({turn:i,text:row.text,calls,response,error,inputs})
    state=prediction.session
  }
  return path
}
const reports=[]
try{
  for(const {rows,history,before,after,...info} of JSON.parse(readFileSync(0))){
    const paths={}
    for(const [name,api] of Object.entries(systems))paths[name]=await replay(api,rows,history==='prepared')
    assert.deepEqual(paths.published,paths.fixed)
    for(const [path,ref] of [[paths.fixed,after],[paths.moved,before]]){
      const logged=history==='prepared'?ref.prepared:ref
      const got=path.at(-1)
      assert.deepEqual(got.calls,logged.calls)
      assert.equal(got.error,logged.error)
      assert.equal(got.response,logged.response)
      if(logged.inputs)assert.deepEqual(got.inputs.map(hash),logged.inputs)
    }
    for(const path of Object.values(paths))for(const r of path)r.inputs=r.inputs.map(b=>({bytes:b.length,sha256:hash(b)}))
    reports.push({...info,history,before,after,paths})
  }
  console.log(JSON.stringify(reports,null,2))
}finally{for(const {runtime} of Object.values(systems))await runtime.lib.close()}
