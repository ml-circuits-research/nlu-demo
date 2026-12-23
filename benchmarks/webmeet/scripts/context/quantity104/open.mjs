// Optional pworker smoke check of the installed browser loader. No server,
// real visitor turn, expected call sequence or model inference is needed.
import assert from 'node:assert/strict'
import {readFile} from 'node:fs/promises'
import {join,resolve,sep} from 'node:path'
import {fileURLToPath,pathToFileURL} from 'node:url'
import {checkReview} from '../review-route.mjs'

const [name,...extra]=process.argv.slice(2)
assert(!extra.length&&name&&/^[a-z0-9-]+$/.test(name))
const repo=fileURLToPath(new URL('../../../../../../wireVM-webmeet',import.meta.url))
const target=resolve(process.env.WEBMEET_REVIEW_DIR??join(repo,'runs/review'),name,'docs')
const dir=join(target,'model-comparison')
const local=path=>pathToFileURL(join(dir,path)).href
const review=await readFile(join(dir,'review.mjs'),'utf8')
assert(review.startsWith('export default '))
const spec=JSON.parse(review.slice('export default '.length))
await checkReview(target,spec.mode,spec.files['candidate.zip'])
const fetchBefore=globalThis.fetch,requests=[],progress=[]
let policy
try{
  globalThis.fetch=async url=>{
    const file=fileURLToPath(url)
    assert(file.startsWith(target+sep),'Assets must come from this review tree')
    requests.push(file.slice(target.length+1))
    return new Response(await readFile(file))
  }
  const {loadPolicy}=await import(local('loader.mjs'))
  const {parse}=await import(local('wireVMTools/common/parser.mjs'))
  policy=await loadPolicy(spec.item.name,s=>parse(s,{ordered:true}),text=>progress.push(text))
  const {runtime,model}=policy,config=runtime.lib.config
  assert.equal(config.dataset,spec.menu)
  assert.equal(model.mode,spec.mode)
  assert.equal(!!runtime.host.quantity,!!spec.quantity)
  assert.equal(!!model.circuitPolicy,!!spec.circuits)
  const assets=requests.filter(k=>k.startsWith('model-comparison/build/quantity/'))
  if(spec.quantity){
    assert.equal(runtime.inputCondition,'input4')
    assert.equal(typeof runtime.remember,'function')
    const {menu}=JSON.parse(await readFile(join(dir,'build/quantity/menu.json')))
    for(const key of ['classes','ops','slots','domain'])assert.deepEqual(config[key],menu[key])
    assert.deepEqual(runtime.lib.profile.fields['tool.draw-node'].name.to,['vm.value','vm.num'])
    assert.deepEqual(assets.sort(),Object.keys(spec.files).filter(k=>k.startsWith('quantity/'))
      .map(k=>'model-comparison/build/'+k).sort())
  }else{
    assert.equal(assets.length,0)
  }
  console.log(JSON.stringify({name,mode:model.mode,archive:spec.files['candidate.zip'],menu:config.dataset,
    circuits:spec.circuits,classes:config.classes.length,operations:config.ops.length,quantityAssets:assets,
    cardinals:spec.quantity?.cardinals,progress}))
}finally{
  globalThis.fetch=fetchBefore
  try{await policy?.model.close?.()}finally{await policy?.runtime.lib?.close?.()}
}
