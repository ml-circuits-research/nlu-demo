// pworker startup check. Load exactly the generated review tree through
// the browser entry, exclusively from local assets, without a visitor turn.
import assert from 'node:assert/strict'
import {readFile} from 'node:fs/promises'
import {join,resolve,sep} from 'node:path'
import {fileURLToPath,pathToFileURL} from 'node:url'
import {checkReview} from '../review-route.mjs'
import {declaration,menuName} from './portable.mjs'
import {materials,root,verifyRelation} from './build.mjs'

const [name,...extra]=process.argv.slice(2)
assert(!extra.length&&name&&/^[a-z0-9-]+$/.test(name))
const target=resolve(process.env.WEBMEET_REVIEW_DIR??join(root,'runs/review'),name,'docs')
const studio=join(target,'model-comparison'),entry=path=>pathToFileURL(join(studio,path)).href
const source=await readFile(join(studio,'review.mjs'),'utf8')
assert(source.startsWith('export default '))
const spec=JSON.parse(source.slice('export default '.length))
await checkReview(target,spec.mode,spec.files['candidate.zip'])
if(spec.relation)await verifyRelation(studio,spec,await materials())
const previousFetch=globalThis.fetch,requested=[],progress=[]
let active
try{
  globalThis.fetch=async url=>{
    const file=fileURLToPath(url)
    assert(file.startsWith(target+sep),'Review assets must be site-local')
    requested.push(file.slice(target.length+1))
    return new Response(await readFile(file))
  }
  const {loadPolicy}=await import(entry('loader.mjs'))
  const {parse}=await import(entry('wireVMTools/common/parser.mjs'))
  active=await loadPolicy(spec.item.name,s=>parse(s,{ordered:true}),s=>progress.push(s))
  const {runtime,model}=active,config=runtime.lib.config
  assert.equal(config.dataset,spec.menu)
  assert.equal(model.mode,spec.mode)
  assert.equal(!!runtime.host.relation,!!spec.relation)
  assert.equal(!!runtime.host.quantity,!!spec.quantity)
  assert.equal(!!model.circuitPolicy,!!spec.circuits)
  const assets=requested.filter(k=>k.startsWith('model-comparison/build/relation/'))
  if(spec.relation){
    assert.equal(runtime.inputCondition,'input4')
    assert.equal(typeof runtime.remember,'function')
    assert.equal(config.dataset,declaration.dataset)
    assert.equal(typeof runtime.host.relation.prepare,'function')
    assert.equal(typeof runtime.host.relation.currentInputs,'function')
    const {menu}=JSON.parse(await readFile(join(studio,'build',menuName)))
    for(const k of ['classes','ops','slots','domain','currentSlots'])assert.deepEqual(config[k],menu[k])
    for(const k of ['from','to'])assert.deepEqual(runtime.lib.profile.fields['tool.draw-arrow'][k].to,
      ['draw.node','vm.value','vm.new-end'])
    assert.deepEqual(assets,['model-comparison/build/'+menuName])
  }else{
    assert.equal(assets.length,0)
    assert(!config.classes.includes('vm.new-end'))
  }
  console.log(JSON.stringify({name,mode:model.mode,archive:spec.files['candidate.zip'],menu:config.dataset,
    operations:config.ops.length,classes:config.classes.length,circuits:spec.circuits,relationAssets:assets,progress}))
}finally{
  globalThis.fetch=previousFetch
  try{await active?.model.close?.()}finally{await active?.runtime.lib?.close?.()}
}
