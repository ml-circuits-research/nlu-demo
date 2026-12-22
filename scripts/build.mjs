// Verify the exact self-contained distribution tested by WireVM. With no
// argument a fresh checkout verifies itself, even without a training machine.
import assert from 'node:assert/strict'
import {cp,readFile,writeFile,mkdtemp,rm} from 'node:fs/promises'
import {resolve,join,relative,isAbsolute} from 'node:path'
import {pathToFileURL} from 'node:url'
import {createHash} from 'node:crypto'

const dest=resolve(import.meta.dirname,'../docs')
const webmeet=process.argv[2]==='--webmeet'
const src=webmeet?dest:resolve(process.argv[2]||process.env.WIREVM_SITE||dest)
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
  const web=JSON.parse(await readFile(join(comparison,'webmeet.json'),'utf8'))
  await checkFiles(comparison,web.files)
  assert.equal(createHash('sha256').update(JSON.stringify(Object.fromEntries(Object.entries(web.files).filter(([key])=>key!=='webmeet.mjs')))).digest('hex').slice(0,16),web.release)
  console.log('Verified WebMeet',web.release,Object.keys(web.files).length,'files')
  assert.equal(manifest.release,web.release)
  assert.equal(items.length,2)
  assert.deepEqual(items,Object.values(web.active))
  assert.deepEqual(manifest.active,web.active)
  for(const mode of ['toolVSS','wireVSS']){
    const active=manifest.active[mode]
    assert.equal(main[mode],active.name)
    assert.equal(web.active[mode].name,active.name)
    assert.equal(web.active[mode].dataset,active.dataset)
    assert.equal(web.files['build/'+active.name+'.zip'],active.sha256)
    assert.equal(files[active.name+'.zip'],active.sha256)
    assert.equal(active.joint.version,'joint100')
    assert.equal(web.joint[mode].sha256,active.sha256)
    assert.equal(files[active.joint.settings],web.files['build/'+active.joint.settings])
  }
  await checkFiles(join(site,'build'),manifest.files)
  await checkFiles(join(comparison,'build'),files)
  console.log('Verified',manifest.release,Object.keys(manifest.files).length+Object.keys(files).length,'assets')
}
if(webmeet){
  const root=resolve(process.argv[3]??join(import.meta.dirname,'../../wireVM-webmeet'))
  const {build}=await import(pathToFileURL(join(root,'build.mjs')))
  const stage=await mkdtemp(join(import.meta.dirname,'webmeet-'))
  try{
    const result=await build(stage)
    await checkFiles(stage,result.files)
    const target=join(dest,'model-comparison')
    const existing=JSON.parse(await readFile(join(target,'manifest.json'),'utf8'))
    const items=Object.values(result.active)
    const main=Object.fromEntries(items.map(m=>[m.mode,m.name]))
    const files=Object.fromEntries(Object.entries(existing.files).filter(([p])=>p.startsWith('nlu/')||p.startsWith('gemma/')))
    for(const [key,sum] of Object.entries(result.files)){
      if(key.startsWith('build/'))files[key.slice(6)]=sum
    }
    const host=join(dest,'build/manifest.mjs')
    const {default:prior}=await import(pathToFileURL(host)+'?prior')
    const manifest={...prior,release:result.release,active:result.active}
    await writeFile(join(stage,'manifest.json'),JSON.stringify({items,files,main},null,2)+'\n')
    await writeFile(host,'export default '+JSON.stringify(manifest,null,2)+'\n')
    // Drop retired generated modules as well as replacing current files.
    const old=JSON.parse(await readFile(join(target,'webmeet.json'),'utf8'))
    await cp(stage,target,{recursive:true})
    for(const file of Object.keys(old.files)){
      if(Object.hasOwn(result.files,file)||!file.startsWith('wireVMTools/'))continue
      const path=resolve(target,file)
      assert(!relative(target,path).startsWith('..')&&!isAbsolute(relative(target,path)))
      await rm(path,{force:true})
    }
  }finally{await rm(stage,{recursive:true,force:true})}
}
await verify(src)
if(src!==dest){
  await cp(src,dest,{recursive:true})
  await verify(dest)
}
