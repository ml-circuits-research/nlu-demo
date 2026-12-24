// The release starts162: the model of the review slot of wireVM-webmeet, at a pinned commit, as the wireVSS policy
// of the published site. Built beside the checkout; scripts/build.mjs verifies and activates it.
//   node scripts/build.mjs --starts162 OUT
// Every file comes from the pinned commits below, never from a working tree. Derived from scripts/candidate/stage.mjs,
// which stages the same thing from HEAD for the review.
import assert from 'node:assert/strict'
import {execFileSync,spawn} from 'node:child_process'
import {once} from 'node:events'
import {mkdir,readFile,readdir,rename,rm,writeFile} from 'node:fs/promises'
import {dirname,join,resolve} from 'node:path'
import {pipeline} from 'node:stream/promises'
import {dependencies,hash,json,readModule,root} from '../staging99/inputs.mjs'
import {inventory,releaseHash} from '../staging99/verify.mjs'

// The published site this release replaces, the policy and its tools, and the archive in the review slot there.
const base='cb733f75e2b1f7c092c71bddff10e56328840056'
const policy='63e98edef0e9b534dfae1ee017caea464ae5fbe4'
const archive='d6169b057d4f996d0644f2f6bbfa56e3889d7a98da9396db086e11e21c8adba5'
const release='starts162'
const sources={}
function source(path,repo='wireVM-webmeet',revision=policy){
  const data=execFileSync('git',['-C',join(root,repo),'show',revision+':'+path],{maxBuffer:64*1024*1024})
  sources[repo+'/'+path]={revision,sha256:hash(data)}
  return data
}
const show=value=>JSON.stringify(value,null,2)+'\n'
const moduleText=value=>'export default '+show(value)
const text=path=>readFile(path,'utf8')
function replace(value,from,to){
  assert.equal(value.split(from).length,2,'Unexpected template for '+from)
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
const comp=join(docs,'model-comparison')
const web=await json(join(comp,'webmeet.json')),ui=await readModule(join(comp,'webmeet.mjs'))
const host=await readModule(join(docs,'build/manifest.mjs')),catalog=await json(join(comp,'manifest.json'))
const prior=web.active.wireVSS

// The model, and the version of execution it names.
const weights=source('models/review/candidate.zip'),record=JSON.parse(source('models/review/candidate.json'))
const p=record.params,sha256=hash(weights),name='twice-wireVSS-'+sha256.slice(0,12)
assert.equal(sha256,archive)
assert.equal(sha256,record.sha256)
assert.equal(p.menu,prior.dataset)
assert.equal(p.inputCondition,prior.joint.inputCondition)
assert(Number.isInteger(p.execution)&&p.execution>1,'The review slot holds a model of the published version of execution')
const table=source('models/common/editor-execution.mjs')
assert.equal(hash(table),hash(await readFile(join(root,'wireVM-webmeet/models/common/editor-execution.mjs'))),'Commit the table of versions first')
const {executions}=await import('../../../wireVM-webmeet/models/common/editor-execution.mjs')
const version=executions[p.execution]
const lineage='tests/lineage/simulation/starts162/'
// A version that tells placeholders by the role in the reading may have no list of words.
const words=version.words?source(lineage+version.words):null,splitter=source(lineage+version.splitter)
if(words)assert.equal(hash(words),version.wordsSha256)
else assert.equal(version.placeholders,'role')
// The words of the books of the editor that a version by role pins.
const visible=version.visible?source(lineage+version.visible):null
if(visible)assert.equal(hash(visible),version.visibleSha256)
const bundle=await readFile(join(root,'soplang-nlu/portableLib/dist/soplang-nlu.mjs'))
assert.equal(hash(bundle),prior.joint.reader.bundle,'The staged site keeps the reader of the published one')
const partition={name:version.splitter,sources:{...Object.fromEntries(Object.entries(prior.joint.partition.sources)
  .filter(([k])=>k.startsWith('tools/'))),[lineage+version.splitter]:hash(splitter)}}
// The terms by which the profile tool scores more dimensions of an answer, for the reader of the page.
const terms=source('models/profiling/weights/terms-rvss.json'),termsFile='profile-terms-rvss.json'
// The dimensions that go together in the profiles of the training visitors: the tool moves them with a scored one.
const links=source('models/profiling/weights/links-interview.json'),linksFile='profile-links-interview.json'
const joint={...prior.joint,version:release,execution:p.execution,parameterRules:version.host.parameterRules,partition,terms:termsFile,links:linksFile}
const item={...prior,name,sha256,bytes:weights.length,joint,label:'wireVSS · '+release+' · '+version.splitter.replace('.json','')+' · '+prior.joint.referenceSearch}

const oldDir=(await readdir(comp)).find(f=>/^wire-[a-f0-9]{16}$/.test(f)),oldKey=oldDir.slice(5)
const isolated=join(comp,oldDir),lib=join(isolated,'model-comparison')
const manifest=await readModule(join(isolated,'build/manifest.mjs'))
assert.equal(manifest.release,oldKey)
assert.deepEqual(manifest.active.wireVSS,prior)
const original=prior.name+'.zip'
assert.equal(hash(await readFile(join(comp,'build',original))),prior.sha256)
await rm(join(comp,'build',original))
delete manifest.assets[original]
delete catalog.files[original]
delete web.files['build/'+original]
for(const [file,data] of [[name+'.zip',weights],...(words?[[version.words,words]]:[]),...(visible?[[version.visible,visible]]:[]),[version.splitter,splitter],[termsFile,terms],[linksFile,links]]){
  await writeFile(join(comp,'build',file),data,{flag:'wx'})
  manifest.assets[file]=catalog.files[file]=web.files['build/'+file]=hash(data)
}

// The loader of the published site, changed in the places where a version of execution decides.
const loader=join(lib,'loader.mjs')
await update(loader,code=>{
  code=replace(code,"joint.version!=='repair112'||joint.referenceSearch!=='place111'||joint.partition.name!=='boundary92'",
    "joint.version!=='"+release+"'||!executions[joint.execution]||joint.referenceSearch!=='place111'||joint.partition.name!==executions[joint.execution].splitter")
  code=replace(code,"import {editorExecution} from './models/common/editor-execution.mjs'","import {executions} from './models/common/editor-execution.mjs'\nimport {editorWords} from './wireVMTools/diagram/editor-words.mjs'")
  code=replace(code,"    const editor=editorExecution(['name','property','arrow','size','lookup'])\n"+
    "    if(JSON.stringify(editor.parameterRules)!==JSON.stringify(joint.parameterRules))\n"+
    "      throw Error('Unexpected diagram parameter rules')\n"+
    "    Object.assign(base.host,editor,{sourceOrder:true,nominalSpans:true,composeKnowledge:true})\n"+
    "    const exact={name:true,property:true,arrow:true,size:true,lookup:true}\n"+
    "    if(JSON.stringify(base.host.parameterRules)!==JSON.stringify(exact))\n"+
    "      throw Error('The wireVSS release requires all five parameter providers')\n",
    "    const version=executions[joint.execution]\n"+
    "    if(JSON.stringify(version.host.parameterRules)!==JSON.stringify(joint.parameterRules))\n"+
    "      throw Error('Unexpected diagram parameter rules')\n"+
    "    Object.assign(base.host,structuredClone(version.host),{sourceOrder:true,nominalSpans:true,composeKnowledge:true})\n")
  code=replace(code,"    const menu=runtime.lib.config\n",
    "    Object.assign(runtime.host,structuredClone(version.host))\n"+
    "    const menu=runtime.lib.config\n"+
    "    // By list: the structure words of the version. By role: the words of the books as the version pins them, and the list if it names one.\n"+
    "    const listed=version.words?(await readJSON(version.words)).words:[]\n"+
    "    const books=version.visible?(await readJSON(version.visible)).words:editorWords(runtime.host)\n"+
    "    menu.words=version.placeholders==='role'?new Set([...books,...listed]):new Set(listed)\n"+
    "    if(version.placeholders==='role')menu.placeholders='role'\n"+
    "    // A version may write a word outside a nominal that the model does not know as one code.\n"+
    "    if(version.unknown==='coded')menu.unknownWords=true\n")
  code=replace(code,"boundaryModel(await readJSON('boundary92.json'))","boundaryModel(await readJSON(version.splitter))")
  // The terms by which the profile tool scores more dimensions of an answer.
  code=replace(code,"    const settings=await readJSON(joint.settings)\n",
    "    const settings=await readJSON(joint.settings)\n    if(joint.terms)settings.terms=await readJSON(joint.terms)\n    if(joint.links)settings.links=await readJSON(joint.links)\n")
  return code
})

// Only the transitive browser dependencies, all from the same commit.
for(const folder of ['models','wireVMTools','tools'])await rm(join(lib,folder),{recursive:true})
const visited=new Set()
async function install(code,folder='.'){
  for(const dep of dependencies(code)){
    const file=join(folder,dep)
    if(file.startsWith('../build/')||file.startsWith('../../build/')||visited.has(file))continue
    assert(/^(models|wireVMTools|tools\/simulation\/(boundary92|match110|outcomes118))\//.test(file),file)
    visited.add(file)
    const data=source(file)
    assert(!/['"]node:/.test(data.toString()),file)
    await mkdir(dirname(join(lib,file)),{recursive:true})
    await writeFile(join(lib,file),data)
    await install(data.toString(),dirname(file))
  }
}
await install(await text(loader))
await install((await text(join(lib,'studio.mjs'))).split('\n').filter(s=>s.includes("from './wireVMTools/")).join('\n'))
const oldWorker='worker-'+oldKey+'.mjs'
const workerSrc=await text(join(comp,oldWorker))
await install(workerSrc.replaceAll('./'+oldDir+'/model-comparison/','./').split('\n').filter(s=>s.includes("from './wireVMTools/")).join('\n'))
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
web.joint.wireVSS={...web.joint.wireVSS,version:joint.version,sha256,bytes:item.bytes}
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
await update(join(docs,'profile.mjs'),s=>replace(s,"version==='"+prior.joint.version+"'","version==='"+release+"'"))
await update(join(docs,'settings.html'),s=>replace(s,prior.label,item.label))
// What the pages say about the model.
const cutter=version.splitter.replace('.json','')
await update(join(docs,'settings.mjs'),s=>replace(s,
  "'repair112 uses the learned boundary92 model to split requests. wireVSS chooses the calls for each part. Diagram tools can refine name, property, arrow, size and lookup hints. If a lookup fails,",
  "'"+release+" uses the learned "+cutter+" model to split requests. wireVSS chooses the calls for each part from the syntax of the request; names reach it as placeholders. Diagram tools can refine name, property, arrow, size and lookup hints, and refuse a deletion or a rename that the request contradicts. The reply names a node that was mentioned and left unchanged. In the profile, wireVSS scores the dimension of the question; the profile tool adds illustrative scores from keywords and from dimensions that go together. If a lookup fails,"))
await update(join(docs,'chat.mjs'),s=>replace(s,"'boundary92 · '","'"+cutter+" · '"))
await update(join(docs,'guide.html'),s=>{
  s=replace(s,'New visitors start with wireVSS · repair112.','New visitors start with wireVSS · '+release+'.')
  s=replace(s,'<p>wireVSS uses boundary92 to split a message into parts.',
    '<p>A deletion or a rename is refused, with the reason, where the request contradicts it: it asks to remove an arrow, says that the node stays, or gives no name. When a message names a node and nothing was done for it, the reply says so.</p>\n'+
    '<p>Profile scores are illustrative. wireVSS scores the dimension of the question it asked. The profile tool then adds scores of its own for dimensions that the words of the answer support and for dimensions that go together with the scored one. They are minimally trained and not validated.</p>\n'+
    '<p>wireVSS uses '+cutter+' to split a message into parts.')
  return s
})
await update(join(docs,'specifications.html'),s=>{
  s=replace(s,'Settings lists wireVSS · repair112 and toolVSS · joint100.','Settings lists wireVSS · '+release+' and toolVSS · joint100.')
  return replace(s,'A learned model called boundary92 groups that reading into parts.','A learned model called '+cutter+' groups that reading into parts.')
})
await refresh(docs,['model-comparison/app.mjs','model-comparison/index.html','settings.mjs','settings.html',
  'session.mjs','worker.mjs','chat.mjs','index.html','guide.html','specifications.html'])
const files=await inventory(docs)
const retired=[oldDir,oldWorker,'build/'+original]
const report={base,policy,name:release,release:web.release,weights:sha256,execution:p.execution,folder,worker,retired,sources:ordered,before,files,digest:hash(JSON.stringify(files))}
await writeFile(join(stage,'stage.json'),show(report),{flag:'wx'})
console.log(web.release,report.digest,folder)
