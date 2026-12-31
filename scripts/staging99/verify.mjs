// Static verification. Run no reader, editor, neural policy or API.
import assert from 'node:assert/strict'
import {execFileSync} from 'node:child_process'
import {readdir,readFile,stat} from 'node:fs/promises'
import {dirname,join} from 'node:path'
import {hash,json,readModule,dependencies} from './inputs.mjs'

export const releaseHash=files=>hash(JSON.stringify(Object.fromEntries(
  Object.entries(files).filter(([name])=>name!=='webmeet.mjs')))).slice(0,16)

export async function inventory(root){
  const files={}
  async function visit(prefix){
    const entries=await readdir(join(root,prefix),{withFileTypes:true})
    for(const entry of entries){
      if(!prefix&&(entry.name==='vsaLLM'||entry.name==='jsMiniBrain'))continue
      const path=join(prefix,entry.name)
      if(entry.isDirectory())await visit(path)
      else{
        assert(entry.isFile(),'Unexpected file type '+path)
        files[path]=hash(await readFile(join(root,path)))
      }
    }
  }
  await visit('')
  return Object.fromEntries(Object.keys(files).sort().map(file=>[file,files[file]]))
}

const allowed=new Set(['index.html','guide.html','session.mjs','worker.mjs','settings.mjs','settings.html',
  'profile.mjs','chat.mjs','model-comparison/app.mjs','model-comparison/index.html',
  'model-comparison/manifest.json','model-comparison/webmeet.json','model-comparison/webmeet.mjs',
  'chat-preferences.mjs','build/manifest.mjs'])

export async function verify(directory,baseline){
  const root=join(directory,'docs'),read=path=>readFile(join(root,path),'utf8')
  const report=await json(join(directory,'stage.json'))
  const {before,isolated:{folder,worker}}=report
  const files=await inventory(root)
  assert.equal(report.baseline,baseline)
  assert.equal(hash(JSON.stringify(files)),report.digest)
  assert.deepEqual(files,report.files)
  for(const [path,digest] of Object.entries(before)){
    assert(Object.hasOwn(files,path),'Missing original file '+path)
    if(!allowed.has(path))assert.equal(files[path],digest,path)
  }
  const comparison=join(root,'model-comparison')
  const web=await json(join(comparison,'webmeet.json'))
  const ui=await readModule(join(comparison,'webmeet.mjs'))
  const catalog=await json(join(comparison,'manifest.json'))
  const host=await readModule(join(root,'build/manifest.mjs'))
  const candidate=await readModule(join(comparison,folder,'build/manifest.mjs'))
  assert.equal(web.release,releaseHash(web.files))
  for(const id of [report.release,host.release,ui.build])assert.equal(id,web.release)
  assert.deepEqual(web.joint,ui.joint)
  assert.deepEqual(web.active,host.active)
  assert.deepEqual(web.active,report.selected)
  assert.deepEqual(catalog.items,Object.values(web.active))
  assert.deepEqual(Object.keys(web.active),['toolVSS','wireVSS'])
  for(const [dir,registry] of [['build',host.files],['model-comparison',web.files],['model-comparison/build',catalog.files]]){
    for(const [name,asset] of Object.entries(registry)){
      const path=join(dir,name)
      assert.equal(files[path],asset.sha256??asset,path)
      if(asset.bytes!==undefined)assert.equal((await stat(join(root,path))).size,asset.bytes,path)
    }
  }
  for(const [mode,item] of Object.entries(web.active)){
    assert.equal(catalog.main[mode],item.name)
    assert.equal(web.joint[mode].sha256,item.sha256)
    assert.equal(web.joint[mode].version,mode==='wireVSS'?'blend86':'joint100')
    assert.equal(item.joint.version,web.joint[mode].version)
    const file=item.name+'.zip'
    assert.equal(web.files['build/'+file],item.sha256)
    assert.equal(catalog.files[file],item.sha256)
    assert.equal(catalog.files[item.joint.settings],web.files['build/'+item.joint.settings])
    assert.equal((await stat(join(comparison,'build',file))).size,item.bytes)
  }
  const wire=web.active.wireVSS
  assert.equal(web.active.toolVSS.sha256,'60b32da11e7cbb616bee0dc7c2d5133bcf1d92673663892a40dbb615b0676189')
  assert.equal(wire.sha256,'acdc41676d8abe9d8d7cc6b1192d003e8c325727df5829ad7e1ca92201ab16a9')
  assert.deepEqual(candidate.active,{wireVSS:wire})
  assert.equal(wire.joint.partition.name,'boundary92')
  assert.equal(wire.joint.inputCondition,'input4')
  if(web.release==='e1e0f66cd258bd40'){
    // Historical four-provider stage, never eligible for activation.
    assert.deepEqual(wire.joint.parameterRules,{name:true,arrow:true,property:true,size:true})
    assert.equal(files['chat-preferences.mjs'],before['chat-preferences.mjs'])
  }else{
    assert.deepEqual(wire.joint.parameterRules,{name:true,property:true,arrow:true,size:true,lookup:true})
    assert.equal(await readModule(join(comparison,'initial-mode.mjs')),'wireVSS')
    assert((await read('chat-preferences.mjs')).includes('mode: initialMode'))
  }
  assert.equal(candidate.assets['boundary92.json'],wire.joint.partition.sources['tests/lineage/simulation/boundary92/weights.json'])
  for(const [name,digest] of Object.entries(candidate.assets))assert.equal(catalog.files[name],digest,name)
  for(const [name,spec] of Object.entries(candidate.files)){
    const prefix=['nlu/soplang-nlu.mjs','nlu/soplang-nlu-assets.zip'].includes(name)?'model-comparison/'+folder+'/':''
    assert.equal(files[prefix+'build/'+name],spec.sha256,name)
  }
  assert.equal(candidate.files['nlu/soplang-nlu.mjs'].sha256,wire.joint.reader.bundle)
  assert.equal(candidate.assets['nlu/rvss.zip'],wire.joint.reader.model)
  assert((await read('session.mjs')).includes("if(mode==='wireVSS'){"))
  assert((await read('model-comparison/app.mjs')).includes("selected==='"+wire.name+"'?'./"+worker))
  for(const file of ['model-comparison/'+folder+'/session.mjs','model-comparison/'+worker])
    assert((await read(file)).includes('includeSourceOrder:true'))
  // Syntax checks are parse-only. Also reject missing import targets and stale
  // cache keys anywhere in the changed module graph, including both workers.
  for(const [path,digest] of Object.entries(files)){
    if(before[path]===digest)continue
    if(!Object.hasOwn(before,path)){
      assert(path.startsWith('model-comparison/'),path)
      assert.equal(web.files[path.slice('model-comparison/'.length)],digest,path)
    }
    if(!/\.(mjs|html)$/.test(path))continue
    const text=await read(path)
    if(path.endsWith('.mjs')){
      execFileSync(process.execPath,['--check',join(root,path)],{stdio:'pipe'})
      for(const ref of dependencies(text))assert(files[join(dirname(path),ref)],path+' imports '+ref)
    }
    for(const [,ref,version] of text.matchAll(/['"]((?:\.\.?\/)[\w./-]+\.(?:mjs|css))\?v=([a-f0-9]+)['"]/g))
      assert.equal(files[join(dirname(path),ref)]?.slice(0,16),version,path+' refers to '+ref)
  }
  return {release:web.release,files:Object.keys(files).length,digest:report.digest,folder,policy:wire.label,
    weights:wire.sha256,partition:candidate.assets['boundary92.json'],staticOnly:true}
}
