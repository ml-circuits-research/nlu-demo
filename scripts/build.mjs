// Verify the exact self-contained distribution tested by WireVM. With no
// argument a fresh checkout verifies itself, even without a training machine.
import assert from 'node:assert/strict'
import {cp,readFile} from 'node:fs/promises'
import {resolve,join,relative,isAbsolute} from 'node:path'
import {pathToFileURL} from 'node:url'
import {createHash} from 'node:crypto'

const dest=resolve(import.meta.dirname,'../docs')
const src=resolve(process.argv[2]||process.env.WIREVM_SITE||dest)
async function checkFiles(root,files){
  for(const [name,asset] of Object.entries(files)){
    const path=resolve(root,name)
    assert(!isAbsolute(name)&&!relative(root,path).startsWith('..'),name)
    const bytes=await readFile(path)
    if(typeof asset!=='string')assert.equal(bytes.length,asset.bytes,name)
    assert.equal(createHash('sha256').update(bytes).digest('hex'),asset.sha256??asset,name)
  }
}
async function verify(site){
  const {default:manifest}=await import(pathToFileURL(join(site,'build/manifest.mjs')))
  const comparison=join(site,'model-comparison')
  const {files,items,main}=JSON.parse(await readFile(join(comparison,'manifest.json'),'utf8'))
  assert(manifest.release)
  for(const mode of ['toolVSS','wireVSS']){
    const active=manifest.active[mode]
    assert.equal(main[mode],active.name)
    assert.equal(files[active.name+'.zip'],active.sha256)
    assert(items.some(item=>item.name===active.name&&item.mode===mode&&item.dataset===active.dataset&&item.epoch===active.epoch))
    for(const arm of ['baseline','plain','typed']){
      const entry=items.find(item=>item.mode===mode&&item.arm===arm)
      assert(entry&&files[entry.name+'.zip'],mode+' '+arm)
    }
  }
  await checkFiles(join(site,'build'),manifest.files)
  await checkFiles(join(comparison,'build'),files)
  console.log('Verified',manifest.release,Object.keys(manifest.files).length+Object.keys(files).length,'assets')
}
await verify(src)
if(src!==dest){
  await cp(src,dest,{recursive:true})
  await verify(dest)
}
