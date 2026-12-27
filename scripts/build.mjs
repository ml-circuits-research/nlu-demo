// Verify the exact self-contained distribution tested by WireVM. With no
// argument a fresh checkout verifies itself, even without a training machine.
import assert from 'node:assert/strict'
import {cp,readFile,writeFile,mkdtemp,rm} from 'node:fs/promises'
import {resolve,join,relative,isAbsolute} from 'node:path'
import {pathToFileURL} from 'node:url'
import {createHash} from 'node:crypto'

const dest=resolve(import.meta.dirname,'../docs')
const [command,argument,...extra]=process.argv.slice(2)
const webmeet=command==='--webmeet'
const blend=['--blend86','--check-blend86','--activate-blend86'].includes(command)
const repair=['--repair112','--check-repair112','--activate-repair112'].includes(command)
const starts=['--starts162','--check-starts162','--activate-starts162'].includes(command)
const readOnly=command==='--verify'
if(command?.startsWith('--'))assert(webmeet||blend||repair||starts||readOnly,'Unknown build option')
if(blend||repair||starts)assert(argument&&!extra.length,'Supply one stage directory')
if(readOnly)assert(!extra.length,'Supply one site directory')
const stagePath=blend||repair||starts?resolve(argument):null
if(command==='--blend86'){
  const {rebuild}=await import('./staging99/release.mjs')
  await rebuild(stagePath)
}
if(command==='--repair112'){
  const {execFileSync}=await import('node:child_process')
  execFileSync(process.execPath,[join(import.meta.dirname,'repair112/stage.mjs'),stagePath],{stdio:'inherit'})
}
if(command==='--starts162'){
  const {execFileSync}=await import('node:child_process')
  execFileSync(process.execPath,[join(import.meta.dirname,'starts162/stage.mjs'),stagePath],{stdio:'inherit'})
}
const src=blend||repair||starts?join(stagePath,'docs'):webmeet?dest:readOnly?resolve(argument||dest):resolve(command||process.env.WIREVM_SITE||dest)
async function hostManifest(site){
  const source=await readFile(join(site,'build/manifest.mjs'),'utf8')
  assert(source.startsWith('export default '),'Expected a static host manifest')
  return JSON.parse(source.slice('export default '.length))
}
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
  const manifest=await hostManifest(site)
  const version=manifest.active?.wireVSS?.joint?.version
  const mixed=['blend86','repair112','starts162'].includes(version)
  const comparison=join(site,'model-comparison')
  const {files,items,main}=JSON.parse(await readFile(join(comparison,'manifest.json'),'utf8'))
  const web=JSON.parse(await readFile(join(comparison,'webmeet.json'),'utf8'))
  await checkFiles(comparison,web.files)
  assert.equal(createHash('sha256').update(JSON.stringify(Object.fromEntries(Object.entries(web.files).filter(([key])=>key!=='webmeet.mjs')))).digest('hex').slice(0,16),web.release)
  console.log('Verified WebMeet',web.release,Object.keys(web.files).length,'files')
  assert.equal(manifest.release,web.release)
  assert(Object.keys(web.active).every(m=>['toolVSS','wireVSS','wireVSA','textVSA','toolLLM'].includes(m)),'Unknown engine')
  assert.deepEqual(items,Object.values(web.active))
  assert.deepEqual(manifest.active,web.active)
  for(const mode of ['toolVSS','wireVSS',...['wireVSA','textVSA'].filter(m=>web.active[m])]){
    const active=manifest.active[mode]
    assert.equal(main[mode],active.name)
    assert.equal(web.active[mode].name,active.name)
    assert.equal(web.active[mode].dataset,active.dataset)
    assert.equal(web.files['build/'+active.name+'.zip'],active.sha256)
    assert.equal(files[active.name+'.zip'],active.sha256)
    // Up to 4.1.176 the toolVSS of the site was that of joint100; after it both policies are fitted on the same rows.
    assert((mixed?[version,...(mode==='toolVSS'?['joint100']:[])]:['joint100']).includes(active.joint.version))
    assert.equal(active.joint.version,web.joint[mode].version)
    assert.equal(web.joint[mode].sha256,active.sha256)
    assert.equal(files[active.joint.settings],web.files['build/'+active.joint.settings])
  }
  await checkFiles(join(site,'build'),manifest.files)
  await checkFiles(join(comparison,'build'),files)
  if(version==='repair112'){
    const {verifyRelease}=await import('./repair112/release.mjs')
    await verifyRelease(site,web)
  }else if(version==='starts162'){
    const {verifyRelease}=await import('./starts162/release.mjs')
    await verifyRelease(site,web)
  }else if(mixed){
    const {verifyMixed}=await import('./staging99/release.mjs')
    await verifyMixed(site,web)
  }
  console.log('Verified',manifest.release,Object.keys(manifest.files).length+Object.keys(files).length,'assets')
  return mixed
}
if(webmeet){
  assert.equal((await hostManifest(dest)).active.wireVSS.joint.version,'joint100',
    'The legacy WebMeet builder cannot replace a mixed release. Use --repair112 with a fresh directory.')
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
const mixed=await verify(src)
if(starts){
  assert.equal((await hostManifest(src)).active.wireVSS.joint.version,'starts162')
  if(command!=='--starts162'){
    const {activate}=await import('./starts162/release.mjs')
    await activate(stagePath,command==='--check-starts162')
    if(command==='--activate-starts162')await verify(dest)
  }
}else if(repair){
  assert.equal((await hostManifest(src)).active.wireVSS.joint.version,'repair112')
  if(command!=='--repair112'){
    const {activate}=await import('./repair112/release.mjs')
    await activate(stagePath,command==='--check-repair112')
    if(command==='--activate-repair112')await verify(dest)
  }
}else if(blend){
  assert(mixed,'Expected the reviewed mixed release')
  const {activate,verifyStage}=await import('./staging99/release.mjs')
  if(command==='--blend86'){
    await verifyStage(stagePath)
    console.log('Fresh build',src)
  }else{
    await activate(stagePath,{checkOnly:command==='--check-blend86'})
    if(command==='--activate-blend86')await verify(dest)
  }
}else if(src!==dest&&!readOnly){
  assert(!mixed,'Use the release-specific activation command with the directory containing stage.json')
  assert.equal((await hostManifest(dest)).active.wireVSS.joint.version,'joint100',
    'Legacy site import would replace the selected wireVSS strategy')
  await cp(src,dest,{recursive:true})
  await verify(dest)
}
