// Build beside the checkout. No visitor traffic or inference runs in this process.
import assert from 'node:assert/strict'
import {execFileSync,spawn} from 'node:child_process'
import {once} from 'node:events'
import {mkdir,readFile,readdir,rename,writeFile} from 'node:fs/promises'
import {dirname,join,resolve} from 'node:path'
import {pipeline} from 'node:stream/promises'
import {dependencies,hash,json,readModule,root} from '../staging99/inputs.mjs'
import {inventory,releaseHash} from '../staging99/verify.mjs'

const base='b402913c9e3328bd29f9d19ec09a8d85acbe7943'
const policy='3e33b17a46cccb7fc673f84d695d45ee95a89df8'
const diagram='3d022f6e6429da2518af8678333d02750edb4f91'
const dataset='b73f2cc69d3eb2c95de14d831044453f6cb43c99'
const direction='6286d47ebca38cf5c6594c3a5c90ff47360f29f0'
const vocabulary='943736f86a44dd6d112060e616f408e08276e29a'
const coordinates='34b425454e186d4cfbbcbdfb04d2164c8fb0dd72'
const parameters=new Set(['models/common/circuit-policy.mjs',
  ...['arrow','book','direction','label','scope'].map(k=>'wireVMTools/diagram/parameters/'+k+'.mjs')])
const sources={}
function source(path,revision=policy,repo='wireVM-webmeet'){
  const data=execFileSync('git',['-C',join(root,repo),'show',revision+':'+path],{maxBuffer:16*1024*1024})
  sources[repo+'/'+path]={revision,sha256:hash(data)}
  return data
}
const show=value=>JSON.stringify(value,null,2)+'\n'
const moduleText=value=>'export default '+show(value)
const text=path=>readFile(path,'utf8')
function replace(value,from,to){
  assert.equal(value.split(from).length,2,'Unexpected release template for '+from)
  return value.replace(from,()=>to)
}
async function update(path,change){
  await writeFile(path,change(await text(path)))
}
async function refresh(folder,files){
  for(const name of files){
    const path=join(folder,name)
    let code=await text(path)
    for(const [match,ref] of code.matchAll(/['"]((?:\.\.?\/)[\w./-]+\.(?:mjs|css))\?v=[a-f\d]+/g)){
      const id=hash(await readFile(join(dirname(path),ref))).slice(0,16)
      code=code.replaceAll(match,match.split('?')[0]+'?v='+id)
    }
    if(name==='chat.mjs')code=code.replace(/href\+'\?v=[a-f\d]+'/, "href+'?v="+hash(await readFile(join(folder,'settings.html'))).slice(0,16)+"'")
    await writeFile(path,code)
  }
}

assert(process.argv.length===3,'Supply a fresh output directory')
const stage=resolve(process.argv[2]),docs=join(stage,'docs')
assert(!stage.startsWith(join(root,'nlu-demo','docs')))
await mkdir(stage)
const git=spawn('git',['-C',join(root,'nlu-demo'),'archive','--prefix=docs/',base+':docs'],{stdio:['ignore','pipe','inherit']})
const tar=spawn('tar',['-x','-i','-C',stage],{stdio:['pipe','ignore','inherit']})
const [[code],[unpacked]]=await Promise.all([once(git,'close'),once(tar,'close'),pipeline(git.stdout,tar.stdin)])
assert.equal(code,0)
assert.equal(unpacked,0)
const before=await inventory(docs)
assert.equal(hash(JSON.stringify(before)),'529700372d342dea0ba0165da799064e1dbc9a6956783f77a95585aee8cf7067')
const comp=join(docs,'model-comparison')
const web=await json(join(comp,'webmeet.json')),ui=await readModule(join(comp,'webmeet.mjs'))
const host=await readModule(join(docs,'build/manifest.mjs')),catalog=await json(join(comp,'manifest.json'))
const prior=web.active.wireVSS
assert.equal(web.release,'16d493a53016ae83')
assert.equal(prior.joint.version,'blend86')
const path='models/wireVSS/weights/candidates/mass38/wireVSS-mass38-repair112-731'
const weights=source(path+'.zip'),record=JSON.parse(source(path+'.json'))
const schedule=source('tests/lineage/simulation/repair112/schedule.json')
const p=record.params,sha256=hash(weights),name='twice-wireVSS-'+sha256.slice(0,12)
assert.equal(sha256,'850429283a01207bc0bfbac30364a723a9b910ab122e565f413335e5e8368a1b')
assert.equal(sha256,record.sha256)
assert.equal(p.relabel,hash(schedule))
assert.equal(p.parent,JSON.parse(schedule).parents.wireVSS)
assert.equal(p.menu,prior.dataset)
assert.equal(p.corpus,'mass38-repair112')
assert.equal(p.inputCondition,prior.joint.inputCondition)
assert.deepEqual(p.reader,prior.joint.reader)
assert.deepEqual(p.scoreSlots,[269,273])
for(const flag of ['nominalSpans','sourceOrder','inheritedPrefix','partialResults','discussionFocus','composeKnowledge'])assert.equal(p[flag],true)
const readerFile='nlu/soplang-nlu.mjs'
const bundle=await readFile(join(root,'soplang-nlu/portableLib/dist/soplang-nlu.mjs'))
assert.equal(hash(bundle),'99f4299344f3ea0e0e6b2a2d0281fd89b3b63afa6a4c730821d89e3f30143a0e',
  'Build the portable reader at the pinned soplang-nlu revision first')
source('lib/source-order.mjs',coordinates,'soplang-nlu')
source('lib/source-partitions.mjs',coordinates,'soplang-nlu')
const roleBook=JSON.parse(source('worlds/diagram/editor/parameters.json',vocabulary,'sop-llm-dataset'))
const joint={...prior.joint,version:'repair112',referenceSearch:'place111',
  trainingReader:p.reader,reader:{...p.reader,bundle:hash(bundle)}}
const item={...prior,name,sha256,bytes:weights.length,joint,label:'wireVSS · repair112 · boundary92 · place111'}
const forms=source('worlds/diagram/editor/reference-forms.json',dataset,'sop-llm-dataset')
const oldKey='c4307b3d014008e0',oldDir='wire-'+oldKey
const isolated=join(comp,oldDir),lib=join(isolated,'model-comparison')
const manifest=await readModule(join(isolated,'build/manifest.mjs'))
assert.equal(manifest.release,oldKey)
assert.deepEqual(manifest.active.wireVSS,prior)
assert.equal(hash(await readFile(join(isolated,'build/nlu/soplang-nlu.mjs'))),p.reader.bundle)
await writeFile(join(isolated,'build',readerFile),bundle)
manifest.files[readerFile]={...manifest.files[readerFile],bytes:bundle.length,sha256:hash(bundle)}
assert.equal(manifest.assets['nlu/rvss.zip'],p.reader.model)
assert.equal(manifest.assets['boundary92.json'],joint.partition.sources['tests/lineage/simulation/boundary92/weights.json'])
const original=prior.name+'.zip'
assert.equal(hash(await readFile(join(comp,'build',original))),prior.sha256)
await mkdir(join(stage,'retired'))
await rename(join(comp,'build',original),join(stage,'retired',original))
delete manifest.assets[original]
delete catalog.files[original]
delete web.files['build/'+original]
for(const [file,data] of [[name+'.zip',weights],['reference-forms.json',forms]]){
  await writeFile(join(comp,'build',file),data,{flag:'wx'})
  manifest.assets[file]=catalog.files[file]=web.files['build/'+file]=hash(data)
}

// Copy only the transitive browser dependencies. Keep the policy implementation
// from its reviewed revision and the two diagram files from the disclosure fix.
const visited=new Set()
async function install(code,folder='.'){
  for(const dep of dependencies(code)){
    const file=join(folder,dep)
    if(file.startsWith('../build/')||file.startsWith('../../build/')||visited.has(file))continue
    assert(/^(models|wireVMTools|tools\/simulation\/boundary92)\//.test(file),file)
    visited.add(file)
    const current=['wireVMTools/diagram/parameters/reference-groups.mjs','wireVMTools/diagram/lookup.mjs'].includes(file)
    const data=source(file,parameters.has(file)?direction:current?diagram:policy)
    if(file==='wireVMTools/diagram/parameters/book.mjs')
      assert.deepEqual(JSON.parse(data.toString().split('export default ')[1]),roleBook)
    assert(!/['"]node:/.test(data.toString()),file)
    await mkdir(dirname(join(lib,file)),{recursive:true})
    await writeFile(join(lib,file),data)
    await install(data.toString(),dirname(file))
  }
}
const loader=join(lib,'loader.mjs')
await update(loader,code=>{
  code=replace(code,"joint.version!=='blend86'","joint.version!=='repair112'||joint.referenceSearch!=='place111'")
  code=replace(code,'    const menu=runtime.lib.config',
    "    runtime.host.referenceForms=await readJSON('reference-forms.json')\n"+
    "    runtime.host.referenceSearch=joint.referenceSearch\n"+
    "    runtime.host.resolveMissing=referenceGroups\n    const menu=runtime.lib.config")
  return "import {referenceGroups} from './wireVMTools/diagram/parameters/reference-groups.mjs'\n"+code
})
await install(await text(loader))
await install((await text(join(lib,'studio.mjs'))).split('\n').filter(s=>s.includes("from './wireVMTools/")).join('\n'))
const oldWorker='worker-'+oldKey+'.mjs'
const workerSrc=await text(join(comp,oldWorker))
await install(workerSrc.replaceAll('./'+oldDir+'/model-comparison/','./').split('\n').filter(s=>s.includes("from './wireVMTools/")).join('\n'))
for(const file of parameters)assert(visited.has(file),file)
for(const folder of ['models','wireVMTools','tools']){
  const paths=await readdir(join(lib,folder),{recursive:true,withFileTypes:true})
  for(const file of paths)if(file.isFile())assert(visited.has(join(file.parentPath,file.name).slice(lib.length+1)),file.name)
}
const ordered=Object.fromEntries(Object.keys(sources).sort().map(k=>[k,sources[k]]))
const key=hash(JSON.stringify({base,ordered,item,loader:hash(await readFile(loader))})).slice(0,16)
const folder='wire-'+key,worker='worker-'+key+'.mjs'
manifest.release=key
manifest.active.wireVSS=item
await writeFile(join(isolated,'build/manifest.mjs'),moduleText(manifest))
await refresh(isolated,['model-comparison/studio.mjs','session.mjs'])
await rename(isolated,join(comp,folder))
await rename(join(comp,oldWorker),join(comp,worker))
await update(join(comp,worker),s=>s.replaceAll(oldDir,folder))
await refresh(comp,[worker])
for(const f of Object.keys(web.files))if(f===oldWorker||f.startsWith(oldDir+'/'))delete web.files[f]
for(const [f,sha] of Object.entries(await inventory(join(comp,folder))))web.files[folder+'/'+f]=sha
web.files[worker]=hash(await readFile(join(comp,worker)))
web.active.wireVSS=item
web.joint.wireVSS={...web.joint.wireVSS,version:joint.version,sha256,bytes:item.bytes,referenceSearch:joint.referenceSearch}
catalog.items=Object.values(web.active)
catalog.main.wireVSS=name
ui.joint=web.joint
ui.build=host.release=web.release=releaseHash(web.files)
web.files['webmeet.mjs']=hash(moduleText(ui))
host.active.wireVSS=item
await writeFile(join(comp,'webmeet.mjs'),moduleText(ui))
await writeFile(join(comp,'webmeet.json'),show(web))
await writeFile(join(comp,'manifest.json'),show(catalog))
await writeFile(join(docs,'build/manifest.mjs'),moduleText(host))
await update(join(docs,'session.mjs'),s=>replace(s,oldDir,folder))
await update(join(comp,'app.mjs'),s=>replace(replace(s,oldWorker,worker),prior.name,name))
await update(join(docs,'profile.mjs'),s=>replace(s,"version==='blend86'","version==='repair112'"))
await update(join(docs,'settings.html'),s=>replace(s,prior.label,item.label))
await update(join(docs,'settings.mjs'),s=>replace(replace(s,'blend86','repair112'),
  'and lookup hints.', 'and lookup hints. If a lookup fails, place111 can use a position in the same instruction to identify a single existing object.'))
for(const file of ['guide.html','specifications.html']){
  await update(join(docs,file),s=>{
    const updated=replace(s,'blend86','repair112')
    const hint=file==='guide.html'?'Check the object name under the reply. If the first lookup fails, the tool may use a position such as “on the left” to identify an existing object.':'When a draw-find call misses, place111 can check a position in the same instruction against the board. A recovered match is marked as a guess. The tool cannot create an object or choose an action.'
    const anchor=file==='guide.html'?'wireVSS uses boundary92':'For wireVSS, soplang-nlu provides syntax'
    const directionNote='Once wireVSS chooses a pair of nodes, the arrow tool checks the direction in their clause. It can use an explicit link elsewhere in the same message if the clause is incomplete. It cannot add another connection.'
    return replace(updated,'<p>'+anchor,'<p>'+hint+'</p>\n<p>'+directionNote+'</p>\n<p>'+anchor)
  })
}
// Install the settings listeners before users can change an engine.
// A top-level dynamic import can otherwise resume after the first selection.
await update(join(docs,'settings.html'),s=>replace(s,'<select id="mode">','<select id="mode" disabled>'))
await update(join(docs,'settings.mjs'),s=>{
  const names='{configureApi,apiSettings,notice,label,watchApi}'
  const api="'./model-comparison/api-settings.mjs?v=556896a22c468de6'"
  const body=replace(s,'  const '+names+'=await import('+api+')\n','')
  return 'import '+names+' from '+api+'\n'+body+"\nmode.disabled=false\n"
})
await refresh(docs,['model-comparison/app.mjs','model-comparison/index.html','settings.mjs','settings.html',
  'session.mjs','worker.mjs','chat.mjs','index.html','guide.html'])
const files=await inventory(docs)
const report={base,release:web.release,policy:sha256,folder,worker,sources:ordered,before,files,digest:hash(JSON.stringify(files))}
await writeFile(join(stage,'stage.json'),show(report),{flag:'wx'})
console.log(web.release,report.digest,folder)
