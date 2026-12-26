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
const policy='bf980a5ad44076aaeb3e19597867e284d112867a'
const archive='d9aa192020ea7dd3aaf0c0cf388597f8f8054f33895161115fdcddf330a67ecf'
const release='starts162'
// The version a visitor reads: major.minor.build (owner, 24 December). Major: the list of tools of the model or
// what the model is shown changes. Minor: a newly fitted archive. Build: a counter that goes on from 162 and
// rises with every build, published or internal. 1.0.162 was the build of 24 December 12:34, 1.0.163 that of
// 13:56, 1.1.164 that of 16:28, 1.2.165 that of 17:52, 1.2.166 that of 18:02, 2.0.167 that of 20:08. 2.0 has three tools more in the
// menu of the model. `release` stays the name the loader checks: the batch the archive was fitted on.
const shown='4.0.175'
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
assert.equal(p.inputCondition,prior.joint.inputCondition)
assert(Number.isInteger(p.execution)&&p.execution>1,'The review slot holds a model of the published version of execution')
const table=source('models/common/editor-execution.mjs')
assert.equal(hash(table),hash(await readFile(join(root,'wireVM-webmeet/models/common/editor-execution.mjs'))),'Commit the table of versions first')
const {executions}=await import('../../../wireVM-webmeet/models/common/editor-execution.mjs')
const version=executions[p.execution]
// The menu of the archive: the published one, or a wider one of its own where the version appends tools. The
// loader of the page compiles the menu and refuses an archive whose menu is another.
if(!version.extensions)assert.equal(p.menu,prior.dataset)
assert(/^[a-f0-9]{64}$/.test(p.menu))
const lineage='tests/lineage/simulation/starts162/'
// A version that tells placeholders by the role in the reading may have no list of words.
const words=version.words?source(lineage+version.words):null,splitter=source(lineage+version.splitter)
if(words)assert.equal(hash(words),version.wordsSha256)
else assert.equal(version.placeholders,'role')
// From version 18 the archive carries the words its policy is shown, made with the rows of its fit; the page gets
// them as a file of their own.
const own=version.shown==='archive'?Buffer.from(JSON.stringify({words:p.shown.words,...(p.shown.inside?{inside:p.shown.inside}:{})})+'\n'):null
if(own)assert(p.shown.words.length>1000,'The archive carries no list of words')
// The words of the books of the editor that a version by role pins.
const visible=version.visible?source(lineage+version.visible):null
if(visible)assert.equal(hash(visible),version.visibleSha256)
// The reader of the model's worker, built from soplang-nlu at the commit named here. fff88f4e… of 26 December 2026 is
// the package 99f42993… of 3.0.174 made faster, with 16,553 readings the same byte for byte (its README), and with the
// end of a line as a boundary of the source order: "Kiln -> Glaze" above "Glaze -> Oven" gave a name "Glaze Glaze".
const readerCommit='86808dec28db3cbe1edc3cfed6c8cabc6fbfddea',readerBundle='fff88f4ea3746113fedeb16c1ca172fa964ee07f9ab5f077f0193eaa730e5fa9'
const bundle=await readFile(join(root,'soplang-nlu/portableLib/dist/soplang-nlu.mjs'))
assert.equal(hash(bundle),readerBundle,'Build the reader: node soplang-nlu/portableLib/build.mjs --bundle-only')
for(const path of ['portableLib/build.mjs','portableLib/rvss/scorer.mjs','portableLib/rvss/complex.mjs','portableLib/brainvss/model/matrix.mjs','portableLib/brainvss/model/math.mjs','portableLib/brainvss/model/segment.mjs','lib/source-order.mjs'])
  source(path,'soplang-nlu',readerCommit)
const partition={name:version.splitter,sources:{...Object.fromEntries(Object.entries(prior.joint.partition.sources)
  .filter(([k])=>k.startsWith('tools/'))),[lineage+version.splitter]:hash(splitter)}}
// The terms by which the profile tool scores more dimensions of an answer, for the reader of the page.
const terms=source('models/profiling/weights/terms-rvss.json'),termsFile='profile-terms-rvss.json'
// The dimensions that go together in the profiles of the training visitors: the tool moves them with a scored one.
const links=source('models/profiling/weights/links-interview.json'),linksFile='profile-links-interview.json'
const joint={...prior.joint,reader:{...prior.joint.reader,bundle:readerBundle},version:release,execution:p.execution,parameterRules:version.host.parameterRules,partition,terms:termsFile,links:linksFile}
const item={...prior,name,sha256,bytes:weights.length,dataset:p.menu,joint,label:'wireVSS · '+shown+' · '+version.splitter.replace('.json','')+' · '+prior.joint.referenceSearch}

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
for(const [file,data] of [[name+'.zip',weights],...(words?[[version.words,words]]:[]),...(visible?[[version.visible,visible]]:[]),...(own?[['shown-words.json',own]]:[]),[version.splitter,splitter],[termsFile,terms],[linksFile,links]]){
  await writeFile(join(comp,'build',file),data,{flag:'wx'})
  manifest.assets[file]=catalog.files[file]=web.files['build/'+file]=hash(data)
}
// The page puts a gesture into English with its own copy of two files of the tools. They come from the same
// commit as the tools, or the page would have no name for a new layout ("Arrange all nodes in undefined").
for(const file of ['wireVMTools/diagram/intent.mjs','wireVMTools/common/gesture-profile.mjs']){
  assert(Object.hasOwn(web.files,file),file)
  const data=source(file)
  await writeFile(join(comp,file),data)
  web.files[file]=hash(data)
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
    "    Object.assign(base.host,structuredClone(version.host),{sourceOrder:true,nominalSpans:true,composeKnowledge:true})\n"+
    "    // A version that appends tools to the menu says so before the menu is compiled.\n"+
    "    if(version.extensions)base.host.extensions=true\n"+
    "    // A version in which a row of nodes may be the target of an edit says so before the menu is compiled too.\n"+
    "    if(version.setTargets)base.host.setTargets=true\n")
  code=replace(code,"menu.ops.length!==72","menu.ops.length!==(version.extensions?75:72)")
  code=replace(code,"    const menu=runtime.lib.config\n",
    "    Object.assign(runtime.host,structuredClone(version.host))\n"+
    "    const menu=runtime.lib.config\n"+
    "    // By list: the structure words of the version. By role: the words of the books as the version pins them, and the list if it names one.\n"+
    "    // From version 18: the words the archive carries, books and data in one list.\n"+
    "    const own=version.shown==='archive'?await readJSON('shown-words.json'):null,listed=own?own.words:version.words?(await readJSON(version.words)).words:[]\n"+
    "    const books=own?[]:version.visible?(await readJSON(version.visible)).words:editorWords(runtime.host)\n"+
    "    menu.words=version.placeholders==='role'?new Set([...books,...listed]):new Set(listed)\n"+
    "    if(version.placeholders==='role')menu.placeholders='role'\n"+
    "    // The part of them that stays visible inside a nominal, where the names stand.\n"+
    "    if(own?.inside)menu.nominalWords=new Set(own.inside)\n"+
    "    // A version may write a word outside a nominal that the model does not know as one code.\n"+
    "    if(version.unknown==='coded')menu.unknownWords=true\n")
  code=replace(code,"boundaryModel(await readJSON('boundary92.json'))","boundaryModel(await readJSON(version.splitter))")
  // The policy keeps what it computed for the earlier steps of a part of a message. Without it every step walked
  // its part from the start: 1,432 positions for a message of six sentences, 28 seconds on a phone (owner,
  // 25 December). With it the network takes 0.44 s for 1.09 s on that message, and every call and reply of the
  // stories and of the six sets, about 1,700 messages, is the same (wireVM-webmeet runs/v15/measure3 and measure4).
  code=replace(code,"createStrategy({runtime,item,reusePrefix:false,load})","createStrategy({runtime,item,reusePrefix:true,load})")
  // The terms by which the profile tool scores more dimensions of an answer.
  code=replace(code,"    const settings=await readJSON(joint.settings)\n",
    "    const settings=await readJSON(joint.settings)\n    if(joint.terms)settings.terms=await readJSON(joint.terms)\n    if(joint.links)settings.links=await readJSON(joint.links)\n")
  return code
})

// Version 8 of execution. The board is told whether what the visitor tells is drawn, and the Auto-draw box of
// the board sets that directly: it is a setting of the conversation, like a permission, and not a request, so it
// does not go through the model (owner, 24 December: the button sent a sentence and the model could answer
// something else). Said in words, "stop drawing what I say", it is still the model that selects the tool.
await update(join(lib,'studio.mjs'),code=>{
  code=replace(code,"canRedo:!!s.forward.length&&!s.pending,pending:s.pending?.[0]||''}","canRedo:!!s.forward.length&&!s.pending,pending:s.pending?.[0]||'',sketching:!s.story?.off}")
  code=replace(code,"  return {reset,respond,snapshot,saveWorld:()=>dump(c,s),","  return {reset,respond,snapshot,setSketching(on){s={...s,story:{...s.story,off:!on}};return snapshot()},saveWorld:()=>dump(c,s),")
  // Each part of a message is reported when it is ready: see the note on the page further down.
  code=replace(code,
  "      result=model.mode==='apiLLM'?await model.run(runtime,s,syntax,text):await model.run(runtime,s,syntax)\n",
  "      runtime.progress=expected||model.mode==='apiLLM'?null:({part,of,result:r})=>{\n"+
  "        let board\n"+
  "        if(!r.error&&!r.cancelled&&!r.consent&&r.session){\n"+
  "          const keep=s\n"+
  "          s=r.session\n"+
  "          try{board=snapshot()}catch{}finally{s=keep}\n"+
  "        }\n"+
  "        const said=r.error?r.response||r.error:r.interviewQuestion&&r.presentation?.body!==undefined?r.presentation.body:r.presentation?.text??r.response??''\n"+
  "        stage({part:{index:part,of,text:said,board}})\n"+
  "      }\n"+
  "      try{result=model.mode==='apiLLM'?await model.run(runtime,s,syntax,text):await model.run(runtime,s,syntax)}\n"+
  "      finally{runtime.progress=null}\n")
  // A gesture that the editor refused is answered with the editor's reason, "Crating and Kiln would overlap.",
  // where it has one; a node dragged onto another was answered with the words of a wrong prediction.
  return replace(code,"  if(!ok)throw Error('The prediction did not match the requested board action.')",
    "  const refused=result.receipts?.find(r=>r.issue&&r.status==='failed')?.issue??result.circuits?.find(c=>c.error)?.error\n"+
    "  if(!ok)throw Error(refused||'The prediction did not match the requested board action.')")
})
await update(join(docs,'worker.mjs'),code=>replace(code,"    } else if(data.type==='ask') {","    } else if(data.type==='setting') {\n      postMessage({type:'setting',board:session.setSketching?session.setSketching(data.sketching):session.snapshot?.()})\n    } else if(data.type==='ask') {"))
// wireVSS runs in the session of its own folder; the session of the site passes other models through.
for(const file of [join(isolated,'session.mjs'),join(docs,'session.mjs')])
  await update(file,code=>replace(code,"    snapshot:chat.snapshot,\n","    snapshot:chat.snapshot,\n    setSketching:on=>chat.setSketching?chat.setSketching(on):chat.snapshot(),\n"))
await update(join(docs,'chat.mjs'),code=>replace(code,"const board=attachBoard((control,label)=>submit(control,label))",
  "const board=attachBoard((control,label)=>control?.kind==='setting'?worker.postMessage({type:'setting',sketching:control.sketching}):submit(control,label))"))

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
{
  const path='nlu/soplang-nlu.mjs',entry=manifest.files[path]
  assert.equal(entry.sha256,prior.joint.reader.bundle)
  await writeFile(join(isolated,'build',path),bundle)
  manifest.files[path]={...entry,sha256:readerBundle,...Object.hasOwn(entry,'bytes')?{bytes:bundle.length}:{}}
}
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
  "'wireVSS "+shown+" uses the learned "+cutter+" model to split requests. wireVSS chooses the calls for each part from the syntax of the request; names reach it as placeholders. Diagram tools can refine name, property, arrow, size and lookup hints, and refuse a deletion or a rename that the request contradicts. The reply names a node that was mentioned and left unchanged. In the profile, wireVSS scores the dimension of the question; the profile tool adds illustrative scores from keywords and from dimensions that go together. If a lookup fails,"))
// The header of the chat names the active model by its version, not by the batch it was fitted on.
await update(join(docs,'chat.mjs'),s=>replace(replace(s,"'boundary92 · '","'"+cutter+" · '"),
  "  el('active-profile').textContent=joint.version","  el('active-profile').textContent=joint.version==='"+release+"'?'"+shown+"':joint.version"))
await update(join(docs,'guide.html'),s=>{
  s=replace(s,'New visitors start with wireVSS · repair112.','New visitors start with wireVSS '+shown+'.')
  s=replace(s,'<p>wireVSS uses boundary92 to split a message into parts.',
    '<p>A deletion or a rename is refused, with the reason, where the request contradicts it: it asks to remove an arrow, says that the node stays, or gives no name. When a message names a node and nothing was done for it, the reply says so.</p>\n'+
    '<p>Profile scores are illustrative. wireVSS scores the dimension of the question it asked. The profile tool then adds scores of its own for dimensions that the words of the answer support and for dimensions that go together with the scored one. They are minimally trained and not validated.</p>\n'+
    '<p>Say a layout in your own words: “layout tree”, “arrange everything as a heart”, “put them in a spiral”. The editor knows 32 layouts, among them triangle, diamond, hexagon, heart, arc, wave, spiral, zigzag, stairs, pyramid, fan and sunflower. “Create 10 nodes” makes L1 to L10, and “Add nodes A1 to A5” makes the series. Every node and arrow shows a short id, such as n3 or a5, that you can say instead of its name: “make n3 red”, “label a5 as hot”. The ids button of the diagram hides them. The Layout menu of the diagram lists every layout. An arrow is removed by its ends or its id: “remove the arrow from Kiln to Crating”, “delete a5”.</p>\n'+
    '<p>Tell a story and the diagram draws it. “I’m Tomasz. I keep three beehives on the roof.” gives Tomasz, the beehives and the roof, with arrows named by the verbs. Say “stop drawing what I say” to switch that off and “draw what I say” to switch it back on, or untick Auto-draw in the bar of the diagram: then only clear drawing requests are drawn. “Connect them all” joins every node by the arrows its layout suggests, a ring closed and a row as a chain, and labels them E1, E2 and so on. A number of nodes may be said as a word: “give me nine nodes”.</p>\n'+
    '<p>wireVSS uses '+cutter+' to split a message into parts.')
  return s
})
await update(join(docs,'specifications.html'),s=>{
  s=replace(s,'Settings lists wireVSS · repair112 and toolVSS · joint100.','Settings lists wireVSS '+shown+' and toolVSS · joint100.')
  return replace(s,'A learned model called boundary92 groups that reading into parts.','A learned model called '+cutter+' groups that reading into parts.')
})
// Every node and every arrow shows a short id, small and grey: "n3", "a5". A visitor can say the id instead of
// a name, and an arrow without a label has no other name; the lookup tool finds the element by it. A button of
// the board hides them (owner, 24 December).
await update(join(docs,'board.mjs'),s=>{
  s=replace(s,"      hits.append(target)\n    }\n  }",
    "      hits.append(target)\n"+
    "      const number=g.id.startsWith('obj')?g.id.slice(3):'',letter={node:'n',edge:'a'}[g.dataset.kind],shape=target.firstElementChild\n"+
    "      if(!letter||!number||!shape)continue\n"+
    "      let at\n"+
    "      try{\n"+
    "        if(letter==='a'){const p=shape.getPointAtLength(shape.getTotalLength()/2);at=[p.x+6*unit,p.y-6*unit]}\n"+
    "        else{const box=shape.getBBox();at=[box.x+box.width+3*unit,box.y-3*unit]}\n"+
    "      }catch{continue}\n"+
    "      const tag=document.createElementNS(ns,'text')\n"+
    "      tag.setAttribute('class','oid')\n"+
    "      tag.setAttribute('x',at[0]);tag.setAttribute('y',at[1]);tag.setAttribute('font-size',11*unit)\n"+
    "      tag.textContent=letter+number\n"+
    "      target.append(tag)\n"+
    "    }\n  }")
  s=replace(s,"    hits.replaceChildren()\n    for(const g of doc.querySelectorAll('g[id][data-kind]')){",
    "    hits.replaceChildren()\n"+
    "    const view=hits.viewBox.baseVal,unit=view.width/(hits.clientWidth||view.width||1)\n"+
    "    for(const g of doc.querySelectorAll('g[id][data-kind]')){")
  return replace(s,"  el('add-object').onclick=()=>choose('new')\n",
    "  el('add-object').onclick=()=>choose('new')\n"+
    "  const showIds=on=>{hits.classList.toggle('no-ids',!on);el('ids').setAttribute('aria-pressed',String(on))}\n"+
    "  let idsOn=true\n"+
    "  try{idsOn=localStorage.getItem('webmeet.ids')!=='0'}catch{}\n"+
    "  showIds(idsOn)\n"+
    "  el('ids').onclick=()=>{idsOn=!idsOn;showIds(idsOn);try{localStorage.setItem('webmeet.ids',idsOn?'1':'0')}catch{}}\n")
})
// The id of the selected element stands in the title of its panel, read only, and before its name in the list
// of elements and in the legend (owner, 24 December).
await update(join(docs,'properties.mjs'),s=>{
  s=replace(s,"const title=value=>value[0].toUpperCase()+value.slice(1)\n",
    "const title=value=>value[0].toUpperCase()+value.slice(1)\n"+
    "const shortId=o=>({node:'n',edge:'a'}[o.kind]??'')&&o.id.startsWith('obj')?{node:'n',edge:'a'}[o.kind]+o.id.slice(3):''\n"+
    "const named=(o,objects)=>(shortId(o)?shortId(o)+' · ':'')+label(o,objects)\n")
  s=replace(s,"    root.append(make('p',title(o.kind)+' · '+label(o,board.objects),'selected-name'))",
    "    root.append(make('p',title(o.kind)+' · '+named(o,board.objects),'selected-name'))")
  s=replace(s,"  for(const o of board.objects)select.add(new Option(label(o,board.objects),o.id))",
    "  for(const o of board.objects)select.add(new Option(named(o,board.objects),o.id))")
  return replace(s,"      b.append(sample,document.createTextNode(label(o,board.objects)))",
    "      b.append(sample,document.createTextNode(named(o,board.objects)))")
})
// The four small buttons of the board carry an icon in place of a word (owner, 24 December); the word stays as
// the title and the label read aloud. Undo turns into Cancel while a question is open.
const ic=paths=>'<svg class="ic" viewBox="0 0 20 20" aria-hidden="true">'+paths.map(d=>'<path d="'+d+'"/>').join('')+'</svg>'
await update(join(docs,'index.html'),s=>{
  s=replace(s,'      <button id="blank" disabled title="Start with a blank board">Blank</button>',
    '      <button id="ids" class="icon" aria-pressed="true" aria-label="Short ids" title="Show or hide the short ids of nodes and arrows, such as n3 and a5. Say an id instead of a name.">'+ic(['M8 3.5 6.5 16.5','M13.5 3.5 12 16.5','M4 7.5h12.5','M3.5 12.5H16'])+'</button>\n'+
    '      <label id="auto-draw" title="Auto-draw: what you tell is drawn as a diagram. Untick it and only clear drawing requests are drawn. In words: stop drawing what I say.">'+
    '<input type="checkbox" id="sketching" checked disabled> Auto-draw</label>\n'+
    '      <button id="blank" class="icon" disabled aria-label="Blank board" title="Start with a blank board">'+ic(['M5.5 2.8h6l4 4.2v10.2h-10z','M11.5 2.8V7h4'])+'</button>')
  s=replace(s,'      <button id="undo" disabled>Undo</button>',
    '      <button id="undo" class="icon" disabled aria-label="Undo" title="Undo"><span class="i-undo">'+ic(['M7.5 4.5 4 8l3.5 3.5','M4 8h7.5a4.5 4.5 0 0 1 0 9H8'])+'</span><span class="i-cancel">'+ic(['M5.5 5.5l9 9','M14.5 5.5l-9 9'])+'</span></button>')
  return replace(s,'      <button id="redo" disabled>Redo</button>',
    '      <button id="redo" class="icon" disabled aria-label="Redo" title="Redo">'+ic(['M12.5 4.5 16 8l-3.5 3.5','M16 8H8.5a4.5 4.5 0 0 0 0 9H12'])+'</button>')
})
await update(join(docs,'board.mjs'),s=>{
  s=replace(s,"  el('redo').onclick=()=>send({kind:'redo'})\n","  el('redo').onclick=()=>send({kind:'redo'})\n"+
    "  // The box shows the setting of the conversation and never its own state: a tap asks for the other value\n"+
    "  // and the drawing that comes back sets the box.\n"+
    "  el('sketching').onclick=event=>{\n"+
    "    event.preventDefault()\n"+
    "    event.stopPropagation()\n"+
    "    if(current&&!busy)submit({kind:'setting',sketching:current.sketching===false})\n"+
    "  }\n")
  return replace(s,"    el('redo').disabled=busy||!current?.canRedo\n","    el('redo').disabled=busy||!current?.canRedo\n"+
    "    el('sketching').disabled=busy||!current\n"+
    "    if(current)el('sketching').checked=current.sketching!==false\n")
})
await update(join(docs,'board.mjs'),s=>replace(s,"    el('undo').textContent=pending?'Cancel':'Undo'",
  "    el('undo').classList.toggle('cancel',!!pending)\n    el('undo').title=pending?'Cancel':'Undo'\n    el('undo').setAttribute('aria-label',el('undo').title)"))
// Every layout of the editor is a button of the board (owner, 24 December). The icon of a figure is the figure
// itself with six nodes, from the geometry of the tools; the menu scrolls.
const figureSource=source('wireVMTools/diagram/figures.mjs')
assert.equal(hash(figureSource),hash(await readFile(join(root,'wireVM-webmeet/wireVMTools/diagram/figures.mjs'))),'Commit the figures first')
const {figures,cells}=await import('../../../wireVM-webmeet/wireVMTools/diagram/figures.mjs')
function icon(name){
  const points=cells(name,6,60,30),xs=points.map(p=>p[0]),ys=points.map(p=>p[1])
  const span=v=>Math.max(...v)-Math.min(...v)||1,mid=v=>(Math.max(...v)+Math.min(...v))/2,k=Math.min(30/span(xs),26/span(ys))
  return points.map(([x,y])=>[Math.round(20+(x-mid(xs))*k),Math.round(18+(y-mid(ys))*k)])
}
await update(join(docs,'board.mjs'),s=>replace(s,"  tree:[[20,6],[7,29],[20,29],[33,29]],flow:[[7,18],[32,6],[32,18],[32,30]]\n}",
  "  tree:[[20,6],[7,29],[20,29],[33,29]],flow:[[7,18],[32,6],[32,18],[32,30]],\n  "+
  Object.keys(figures).map(name=>name+':'+JSON.stringify(icon(name))).join(',\n  ')+"\n}"))
await update(join(docs,'chat.css'),s=>replace(s,'#layout-list{width:258px;display:grid;grid-template-columns:repeat(3,1fr);position:absolute;top:calc(100% + 8px);right:0;',
  '#layout-list{width:388px;max-height:min(70dvh,520px);overflow:auto;z-index:5;display:grid;grid-template-columns:repeat(4,1fr);position:absolute;top:calc(100% + 8px);left:0;'))
// The drawing examples of the page were 72 whole diagrams in one long message; the archive of this build
// completes none of them. They are replaced by short requests that it does, each run on the loader path first;
// the ones marked "Next" go on from a drawing with Kiln, Crating and Depot.
await update(join(docs,'examples.json'),s=>{
  const rows=JSON.parse(s),fresh=[{"module": "diagram", "level": "simple", "topic": "A story draws itself", "text": "I'm Tomasz. I keep three beehives on the roof of our block.", "source": "release 2.0.167, checked on the loader path"}, {"module": "diagram", "level": "simple", "topic": "Next: the story goes on", "text": "My neighbour Ines carried the box to the roof.", "source": "release 2.0.167, checked on the loader path"}, {"module": "diagram", "level": "simple", "topic": "Next: stop drawing what is told", "text": "Stop drawing what I say.", "source": "release 2.0.167, checked on the loader path"}, {"module": "diagram", "level": "simple", "topic": "Next: draw what is told again", "text": "Draw what I say.", "source": "release 2.0.167, checked on the loader path"}, {"module": "diagram", "level": "simple", "topic": "Six nodes, a ring, all connected", "text": "Create 6 nodes.", "source": "release 2.0.167, checked on the loader path"}, {"module": "diagram", "level": "simple", "topic": "Next: put them in a ring", "text": "Arrange them in a ring.", "source": "release 2.0.167, checked on the loader path"}, {"module": "diagram", "level": "simple", "topic": "Next: close the ring with arrows", "text": "Link them up.", "source": "release 2.0.167, checked on the loader path"}, {"module": "diagram", "level": "simple", "topic": "Three nodes", "text": "Add Kiln, Crating and Depot.", "source": "release 1.2.165, checked on the loader path"}, {"module": "diagram", "level": "simple", "topic": "Nodes and arrows in one message", "text": "Add Kiln, Crating and Depot. Kiln feeds Crating, and Crating feeds Depot.", "source": "release 1.2.165, checked on the loader path"}, {"module": "diagram", "level": "simple", "topic": "Ten blank nodes, L1 to L10", "text": "Create 10 nodes.", "source": "release 1.2.165, checked on the loader path"}, {"module": "diagram", "level": "simple", "topic": "A series by its two ends", "text": "Add nodes A1 to A5.", "source": "release 1.2.165, checked on the loader path"}, {"module": "diagram", "level": "simple", "topic": "A spiral of eight", "text": "Create 8 nodes. Arrange everything in a spiral.", "source": "release 1.2.165, checked on the loader path"}, {"module": "diagram", "level": "simple", "topic": "A heart of twelve", "text": "Create 12 nodes. Arrange everything as a heart.", "source": "release 1.2.165, checked on the loader path"}, {"module": "diagram", "level": "simple", "topic": "A pyramid of ten", "text": "Create 10 nodes. Lay everything out as a pyramid.", "source": "release 1.2.165, checked on the loader path"}, {"module": "diagram", "level": "simple", "topic": "A sunflower of twenty", "text": "Create 20 nodes. Arrange everything as a sunflower.", "source": "release 1.2.165, checked on the loader path"}, {"module": "diagram", "level": "simple", "topic": "Buoys on a wave", "text": "Add nodes Buoy 1 through Buoy 7. Put everything in a wave.", "source": "release 1.2.165, checked on the loader path"}, {"module": "diagram", "level": "simple", "topic": "Planets in a ring", "text": "Add Sun, Mercury, Venus, Earth and Mars. Arrange everything in a ring.", "source": "release 1.2.165, checked on the loader path"}, {"module": "diagram", "level": "simple", "topic": "A gold star", "text": "Add a gold star named Bea.", "source": "release 1.2.165, checked on the loader path"}, {"module": "diagram", "level": "simple", "topic": "Colour and shape", "text": "Add Kiln and Crating. Make Kiln red. Turn Crating into a hexagon.", "source": "release 1.2.165, checked on the loader path"}, {"module": "diagram", "level": "simple", "topic": "Next: a node by its id", "text": "Make n2 red.", "source": "release 1.2.165, checked on the loader path"}, {"module": "diagram", "level": "simple", "topic": "Next: an arrow between two ids", "text": "Connect n3 to n1.", "source": "release 1.2.165, checked on the loader path"}, {"module": "diagram", "level": "simple", "topic": "Next: words on an arrow", "text": "Label the arrow from Kiln to Crating as \"hot\".", "source": "release 1.2.165, checked on the loader path"}, {"module": "diagram", "level": "simple", "topic": "Next: move by pixels", "text": "Move Kiln 80 pixels up.", "source": "release 1.2.165, checked on the loader path"}, {"module": "diagram", "level": "simple", "topic": "Next: another shape", "text": "Turn Depot into a diamond.", "source": "release 1.2.165, checked on the loader path"}, {"module": "diagram", "level": "simple", "topic": "Next: a new name", "text": "Rename Depot to Yard.", "source": "release 1.2.165, checked on the loader path"}, {"module": "diagram", "level": "simple", "topic": "Next: a hexagon", "text": "Arrange everything as a hexagon.", "source": "release 1.2.165, checked on the loader path"}, {"module": "diagram", "level": "simple", "topic": "Next: a zigzag", "text": "Put everything in a zigzag.", "source": "release 1.2.165, checked on the loader path"}, {"module": "diagram", "level": "simple", "topic": "Next: a tree, in two words", "text": "layout tree", "source": "release 1.2.165, checked on the loader path"}, {"module": "diagram", "level": "simple", "topic": "Next: take an arrow away", "text": "Remove the arrow from Kiln to Crating.", "source": "release 1.2.165, checked on the loader path"}, {"module": "diagram", "level": "simple", "topic": "Next: remove an arrow by its id", "text": "Delete a5.", "source": "release 1.2.165, checked on the loader path"}, {"module": "diagram", "level": "simple", "topic": "Next: a bigger node", "text": "Make Kiln bigger.", "source": "release 1.2.165, checked on the loader path"}]
  assert.equal(rows.filter(r=>r.module==='diagram').length,72)
  // One example of the profile could not be read: three verbs under one subject in one sentence. It is told in
  // three sentences (owner, 24 December: an example answered with a syntax error).
  const clarinet=rows.find(r=>r.topic==='The missing clarinet')
  clarinet.text=replace(clarinet.text,'I put the older kids in charge of tuning, gave the pianist two extra solos and rearranged the whole running order on the back of a program.',
    'I put the older kids in charge of tuning. I gave the pianist two extra solos. I rearranged the whole running order on the back of a program.')
  return JSON.stringify([...fresh,...rows.filter(r=>r.module!=='diagram')],null,1)+'\n'
})
// The ten stories of "Replay tests" are told in plain sentences that the sketch draws by itself, with a few orders
// about people of the story and a figure at the end (owner, 24 December: more spectacular and more coherent, no
// requests about nodes that are not there). Written by Opus 5.5 and run on the loader path with this archive.
await writeFile(join(docs,'demos.json'),await readFile(new URL('./demos.json',import.meta.url)))
// Each part of a message is shown when it is ready: its reply in the place where the whole reply will stand, and
// its drawing on the board, while the later parts are still worked on (owner, 25 December: six sentences took 28
// seconds on a phone and nothing was seen before the end). The policy reports each part it has finished
// (models/common/circuit-policy.mjs, runtime.progress). What is shown is a view of that part's own result; the
// session adopts the whole message once, at the end, as before, and a part that waits for consent is not drawn.
await update(join(docs,'worker.mjs'),code=>replace(code,"const stage=message=>postMessage({type:'stage',message})",
  "const stage=message=>postMessage(typeof message==='string'?{type:'stage',message}:{type:'part',...message.part})"))
await update(join(docs,'chat.mjs'),code=>replace(code,"    if(data.type==='stage'){state(data.message+'…',true);return}\n",
  "    if(data.type==='stage'){state(data.message+'…',true);return}\n"+
  "    if(data.type==='part'){\n"+
  "      if(waiting?.pending&&data.index<data.of){\n"+
  "        if(data.text){\n"+
  "          const line=node('p',data.text,'part')\n"+
  "          line.dir='auto'\n"+
  "          waiting.pending.insertBefore(line,waiting.pending.lastElementChild)\n"+
  "        }\n"+
  "        if(data.board)board.paint(data.board,false)\n"+
  "        scroll()\n"+
  "      }\n"+
  "      return\n"+
  "    }\n"))
// Each reply shows how long the visitor waited for it, in seconds, under the reply itself, and while the page works
// a counter runs where the reply will stand. The status line showed the time of the last reply in milliseconds,
// once for the whole chat (owner, 24 December); beside the name of the model the time read as that of the
// question above it, and nothing moved while a reply was being made (owner, 25 December).
await update(join(docs,'chat.mjs'),s=>{
  const seconds="(t=>t<10?t.toFixed(1):String(Math.round(t)))"
  s=replace(s,"function scroll(){el('scroll').scrollTop=el('scroll').scrollHeight}\n",
    "function scroll(){el('scroll').scrollTop=el('scroll').scrollHeight}\n"+
    "const seconds="+seconds+"\n"+
    "function settle(){\n  if(!waiting)return\n  clearInterval(waiting.timer)\n  waiting.pending?.remove()\n}\n")
  s=replace(s,"  log.append(container)\n  state('Reading…',true)\n",
    "  log.append(container)\n"+
    "  const pending=node('article','','reply pending'),began=performance.now()\n"+
    "  pending.append(node('div',prefs.mode,'who'),node('small','0.0 s','took'))\n"+
    "  log.append(pending)\n"+
    "  Object.assign(waiting,{pending,began,timer:setInterval(()=>{pending.lastElementChild.textContent=seconds((performance.now()-began)/1000)+' s'},100)})\n"+
    "  state('Reading…',true)\n")
  s=replace(s,"  waiting?.container.remove()\n","  settle()\n  waiting?.container.remove()\n")
  s=replace(s,"  log.replaceChildren()\n  waiting=null\n","  settle()\n  log.replaceChildren()\n  waiting=null\n")
  s=replace(s,"      const turn={user,...reply,rating:null,fromBoard,source}\n",
    "      const turn={user,...reply,rating:null,fromBoard,source,waitMs:performance.now()-waiting.began}\n")
  s=replace(s,"      waiting=null\n      show(turn)\n","      settle()\n      waiting=null\n      show(turn)\n")
  s=replace(s,"  message.dir='auto'\n  block.append(message)\n","  message.dir='auto'\n  block.append(message)\n"+
    "  const took=(turn.waitMs??turn.readingMs+turn.generationMs)/1000\n"+
    "  if(Number.isFinite(took))block.append(node('small',seconds(took)+' s','took'))\n")
  return replace(s,"      el('timing').textContent=turn.readingMs+turn.generationMs+' ms'","      el('timing').textContent=''")
})
// The view is fitted on what is drawn (owner, 24 December: the nodes stood crowded in the middle of the page).
// The generated SVG keeps an empty border of 130 units and more on every side, and the board kept the frame of an
// earlier, larger drawing: a ring of eight filled half of a phone's board. Here the frame on screen is the box of
// the shapes, the routes and the labels with a margin of 40, never smaller than a few nodes side by side; it is
// taken again when the layout changes or when the drawing has become much smaller than the frame. It still stays
// put across edits that fit, so that a drag does not make the board jump. The downloaded SVG is not touched.
await update(join(docs,'board.mjs'),s=>{
  s=replace(s,"  function project(svg,reset,changed){\n",
    "  function content(doc){\n"+
    "    const xs=[],ys=[],n=(e,k)=>Number(e.getAttribute(k))\n"+
    "    const put=(list,...values)=>{if(values.every(Number.isFinite))list.push(...values)}\n"+
    "    for(const e of doc.querySelectorAll('g[data-kind] *')){\n"+
    "      if(e.localName==='rect'){put(xs,n(e,'x'),n(e,'x')+n(e,'width'));put(ys,n(e,'y'),n(e,'y')+n(e,'height'))}\n"+
    "      else if(e.localName==='ellipse'){put(xs,n(e,'cx')-n(e,'rx'),n(e,'cx')+n(e,'rx'));put(ys,n(e,'cy')-n(e,'ry'),n(e,'cy')+n(e,'ry'))}\n"+
    "      else if(e.localName==='polygon'||e.localName==='polyline')(e.getAttribute('points')??'').trim().split(/[\\s,]+/).map(Number).forEach((v,i)=>put(i%2?ys:xs,v))\n"+
    "      else if(e.localName==='text'&&e.hasAttribute('x')){const half=4.8*e.textContent.length;put(xs,n(e,'x')-half,n(e,'x')+half);put(ys,n(e,'y')-14,n(e,'y')+8)}\n"+
    "    }\n"+
    "    if(!xs.length||!ys.length)return null\n"+
    "    const m=40,w=Math.max(460,Math.max(...xs)-Math.min(...xs)+2*m),h=Math.max(320,Math.max(...ys)-Math.min(...ys)+2*m)\n"+
    "    return [Math.round((Math.min(...xs)+Math.max(...xs)-w)/2),Math.round((Math.min(...ys)+Math.max(...ys)-h)/2),Math.round(w),Math.round(h)]\n"+
    "  }\n"+
    "  let shownLayout\n"+
    "  function project(svg,reset,changed){\n")
  s=replace(s,"    const next=root.getAttribute('viewBox').split(' ').map(Number)\n",
    "    const next=(current?.bars?.length?null:content(doc))??root.getAttribute('viewBox').split(' ').map(Number)\n"+
    "    const relaid=shownLayout!==undefined&&shownLayout!==current?.layout\n"+
    "    shownLayout=current?.layout\n")
  return replace(s,"    if(reset||!frame||next.some((v,i)=>i<2?v<frame[i]-92:v+next[i-2]>frame[i]+frame[i-2]+92))",
    "    const loose=frame&&next[2]<frame[2]*.72&&next[3]<frame[3]*.72\n"+
    "    if(reset||relaid||!frame||loose||next.some((v,i)=>i<2?v<frame[i]-8:v+next[i-2]>frame[i]+frame[i-2]+8))")
})
// A finger on a node drags it on every screen: the layer that takes the gesture tells the browser not to pan.
// It did so only below 760 pixels of width, so on a tablet a drag never started (owner, 24 December).
await update(join(docs,'chat.css'),s=>replace(s,'#hit-map{width:96%;height:96%;overflow:visible;position:relative;user-select:none}',
  '#hit-map{width:96%;height:96%;overflow:visible;position:relative;user-select:none;touch-action:none}\n'+
  '#hit-map text.oid{fill:#7c8a86;stroke:none;font-family:ui-monospace,SFMono-Regular,Menlo,monospace;pointer-events:none;user-select:none}\n'+
  '#hit-map.no-ids text.oid{display:none}\n#ids[aria-pressed=false]{opacity:.5}\n'+
  '#auto-draw{display:inline-flex;align-items:center;gap:6px;font-size:.8rem;font-weight:600;padding:7px 10px;border:1px solid var(--line);border-radius:9px;background:white;white-space:nowrap;cursor:pointer;text-transform:none;letter-spacing:0;color:inherit}\n'+
  '#auto-draw input{width:16px;height:16px;margin:0;accent-color:var(--deep)}\n'+
  '.reply>.took{display:block;font-size:.78rem;opacity:.6;margin:-8px 0 12px;font-variant-numeric:tabular-nums}\n'+
  '.reply.pending>.took{margin:0 0 12px;opacity:.8}\n'+
  '.reply.pending>p.part{margin:0 0 6px;font-size:1rem;opacity:.8;white-space:pre-wrap}\n'+
  '.board-tools button.icon{padding:7px 9px;line-height:0}\n'+
  '.board-tools svg.ic{width:18px;height:18px;display:block;fill:none;stroke:currentColor;stroke-width:1.7;stroke-linecap:round;stroke-linejoin:round}\n'+
  '#undo .i-cancel,#undo.cancel .i-undo{display:none}\n#undo.cancel .i-cancel{display:block}'))
// On a phone the board had 38% of the height, and its two rows of buttons and the row of the object list left the
// drawing a strip of 130 pixels. The board gets close to half of the height and the buttons are closer together.
await update(join(docs,'chat.css'),s=>s+'\n@media(max-width:760px){\n'+
  ' .drawing .workspace{grid-template-rows:48% auto minmax(0,1fr)}\n'+
  ' .board-tools{gap:3px;padding-inline:4px}\n'+
  ' .board-tools button,.board-tools a{padding:6px 5px;font-size:.74rem}\n'+
  ' .board-tools button.icon{padding:6px 5px}\n'+
  ' #auto-draw{padding:6px 5px;gap:3px;font-size:.72rem}\n}\n')
// board.mjs first: it names properties.mjs, and chat.mjs names board.mjs.
await refresh(docs,['board.mjs','model-comparison/app.mjs','model-comparison/index.html','settings.mjs','settings.html',
  'session.mjs','worker.mjs','chat.mjs','index.html','guide.html','specifications.html'])
const files=await inventory(docs)
const retired=[oldDir,oldWorker,'build/'+original]
const report={base,policy,name:release,release:web.release,weights:sha256,execution:p.execution,folder,worker,retired,sources:ordered,before,files,digest:hash(JSON.stringify(files))}
await writeFile(join(stage,'stage.json'),show(report),{flag:'wx'})
console.log(web.release,report.digest,folder)
