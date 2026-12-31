// The release starts162: the model of the review slot of wireVM-webmeet, at a pinned commit, as the wireVSS policy
// of the published site. Built beside the checkout; scripts/build.mjs verifies and activates it.
//   node scripts/build.mjs --starts162 OUT
// Every file comes from the pinned commits below, never from a working tree. Derived from scripts/candidate/stage.mjs,
// which stages the same thing from HEAD for the review.
import {installLanguage} from './language.mjs'
import {installDemoNav} from '../demo-nav.mjs'
import assert from 'node:assert/strict'
import {execFileSync,spawn} from 'node:child_process'
import {once} from 'node:events'
import {existsSync,readFileSync} from 'node:fs'
import {mkdir,readFile,readdir,rename,rm,writeFile} from 'node:fs/promises'
import {dirname,join,resolve} from 'node:path'
import {pipeline} from 'node:stream/promises'
import {dependencies,hash,json,readModule,root} from '../staging99/inputs.mjs'
import {inventory,releaseHash} from '../staging99/verify.mjs'

// The published site this release replaces, the policy and its tools, and the archive in the review slot there.
const base='cb733f75e2b1f7c092c71bddff10e56328840056'
const worktree=process.env.TRIAL_POLICY==='worktree'
const policy=process.env.TRIAL_POLICY&&!worktree?process.env.TRIAL_POLICY:'9b163c8525bc297a75ecf5d86adf733157b3df5b'
const chunkerCommit=process.env.TRIAL_CHUNKER_COMMIT&&!worktree?process.env.TRIAL_CHUNKER_COMMIT:'b7f2f6e9fdd2ab8bf94da8ec60aad025d4a1e4c0'
const datasetCommit='a23e9fd5b6c93ddd78944624a3cce6bebdc4ce69'
const archive='596a89a0a11468824915410b1b29bd84b4a35633be88fd56728f1d6d024d9643'
const release='starts162'
// toolVSS of the comparison and of the settings, fitted on the same rows as the policy (owner, 26 December): the same
// reader, splitter, tools and list of words, and its own weights. TRIAL_TOOLVSS names a file on disk for a stage that
// is only tried; such a stage is never activated, its hash is not the one release.mjs knows.
const toolFile='models/toolVSS/weights/starts162.zip'
// The models that write a call as one VSA vector, cleaned by likeness under the schema of its tool. Each is in the site only when it has weights: a file
// named by its TRIAL variable, for a stage that is only tried, or else the committed one. All work with the tools of the policy.
const vectorModels=[
  // owner, 26 December, 21:36, and 27 December, 07:10
  {mode:'wireVSA',trial:'TRIAL_WIREVSA',about:'Reads the same wires as wireVSS and writes each call as one vector: the tool, and a value for each of its arguments. The vector is compared with those of the tools, then with the values that each argument may take, and the nearest are used.'},
  // owner, 27 December, 12:29 and 13:45
  {mode:'textVSA',trial:'TRIAL_TEXTVSA',about:'Reads the words of the message instead of its syntax. The meaning of each word comes from a table taken from DistilBERT; the rest of DistilBERT is not used. The page still reads the syntax, to cut a message into parts and for the tools. It writes each call as one vector, which is compared with those of the tools, then with the values that each argument may take, and the nearest are used.'}
].map(m=>({...m,file:'models/'+m.mode+'/weights/starts162.zip'}))
// The version a visitor reads: major.minor.build (owner, 24 December). Major: the list of tools of the model or
// what the model is shown changes. Minor: a newly fitted archive. Build: a counter that goes on from 162 and
// rises with every build, published or internal. 1.0.162 was the build of 24 December 12:34, 1.0.163 that of
// 13:56, 1.1.164 that of 16:28, 1.2.165 that of 17:52, 1.2.166 that of 18:02, 2.0.167 that of 20:08. 2.0 has three tools more in the
// menu of the model. `release` stays the name the loader checks: the batch the archive was fitted on.
const shown='6.15.194'
// The settings and the comparison page, from a commit of this repository. They read the names, versions and sizes of
// the models from the manifest; a release changes only the worker that app.mjs starts.
const pages='1e3722aa2da473a7e0b009f2e30c70e96071ad27'
const pageFiles=['settings.html','settings.mjs','settings.css','model-comparison/index.html','model-comparison/app.mjs','model-comparison/compare.css']
const sources={}
function source(path,repo='wireVM-webmeet',revision=policy){
  if(worktree&&((repo==='wireVM-webmeet'&&revision===policy)||(repo==='soplang-nlu'&&revision===chunkerCommit))){
    const data=readFileSync(join(root,repo,path))
    sources[repo+'/'+path]={revision:'worktree',sha256:hash(data)}
    return data
  }
  const data=execFileSync('git',['-C',join(root,repo),'show',revision+':'+path],{maxBuffer:64*1024*1024})
  sources[repo+'/'+path]={revision,sha256:hash(data)}
  return data
}
// The file at the commit of the policy, or null where that commit has none.
const committed=path=>worktree?(existsSync(join(root,'wireVM-webmeet',path))?source(path):null):execFileSync('git',['-C',join(root,'wireVM-webmeet'),'ls-tree','--name-only',policy,'--',path],{encoding:'utf8'}).trim()?source(path):null
// A list of names as the pages write it.
const names=list=>"["+list.map(m=>"'"+m+"'").join()+"]"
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
    if(name==='chat.mjs')code=code.replace(/href\+'\?v=[a-f\d]+'/,"href+'?v="+hash(await readFile(join(folder,'settings.html'))).slice(0,16)+"'")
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
const listed=shown=>Buffer.from(JSON.stringify({words:shown.words,...(shown.inside?{inside:shown.inside}:{})})+'\n')
const own=version.shown==='archive'?listed(p.shown):null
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

const toolWeights=process.env.TRIAL_TOOLVSS?await readFile(process.env.TRIAL_TOOLVSS):source(toolFile)
const toolSha=hash(toolWeights),priorTool=web.active.toolVSS
const vectors=[]
for(const m of vectorModels){
  const data=process.env[m.trial]?await readFile(process.env[m.trial]):committed(m.file)
  if(data)vectors.push({...m,data,sha:hash(data)})
}
const vectorNames=vectors.map(v=>v.mode),ownLists={},courtesyOf={wireVSS:Boolean(p.courtesy)},chunkerOf={}
for(const [mode,data] of [['toolVSS',toolWeights],...vectors.map(v=>[v.mode,v.data])]){
  const {unpack}=await import('../../../wireVM-webmeet/models/common/archive.mjs')
  const head=(await unpack(Uint8Array.from(data).buffer)).get('manifest.json'),q=head.simulation
  assert.equal(head.mode,mode)
  assert.equal(q.menu,p.menu)
  assert.equal(q.execution,p.execution)
  if(q.courtesy)courtesyOf[mode]=true
  if(q.syntacticChunker||head.syntacticChunker){
    assert.equal(mode,'textVSA','syntacticChunker is only supported for textVSA')
    chunkerOf[mode]=q.syntacticChunker||head.syntacticChunker
  }
  // A model fitted on later data has a longer list of words: it keeps its own, under a name that its item carries.
  if(own&&!listed(q.shown).equals(own)){
    assert(q.shown.words.length>1000,'The archive of '+mode+' carries no list of words')
    ownLists[mode]={file:'shown-words-'+hash(listed(q.shown)).slice(0,12)+'.json',data:listed(q.shown)}
  }
}
// syntacticChunker weights: bundled when an archive was fitted with syntacticChunker, toolLLM or apiLLM uses it, or TRIAL_CHUNKER is set.
// toolLLM and apiLLM run with syntacticChunker by default; set TRIAL_TOOLLLM_CHUNKER=0 or TRIAL_APILLM_CHUNKER=0 to stage with the syntax reader instead.
const toolLLMChunker=Boolean(process.env.TRIAL_TOOLLLM)&&process.env.TRIAL_TOOLLLM_CHUNKER!=='0'
if(toolLLMChunker)chunkerOf.toolLLM=true
const apiLLMChunker=process.env.TRIAL_APILLM_CHUNKER!=='0'
if(apiLLMChunker)chunkerOf.apiLLM=true
const chunkerModes=Object.keys(chunkerOf)
const chunkerNames=chunkerModes.length>1?chunkerModes.slice(0,-1).join(', ')+' and '+chunkerModes.at(-1):chunkerModes[0]
const needsChunker=chunkerModes.length>0
const chunkerFile='nlu/chunker-i8.sc.gz'
const chunkerWeights=needsChunker||process.env.TRIAL_CHUNKER
  ?(process.env.TRIAL_CHUNKER?await readFile(process.env.TRIAL_CHUNKER):committed('models/textVSA/weights/chunker-i8.sc.gz'))
  :null
if(needsChunker&&!chunkerWeights)throw Error('An archive was fitted with syntacticChunker: name its weights in TRIAL_CHUNKER, or commit them')
// An archive names the very weights whose division and wires it was fitted on; with others it would read other rows.
for(const [mode,wanted] of Object.entries(chunkerOf))if(typeof wanted==='string')assert.equal(hash(chunkerWeights),wanted,mode+' was fitted with other weights of syntacticChunker')
const chunkerSpec=chunkerWeights?{file:chunkerFile,sha256:hash(chunkerWeights),bytes:chunkerWeights.length}:null
const jointOf=mode=>({
  ...joint,
  ...(ownLists[mode]?{shown:ownLists[mode].file}:{}),
  ...(courtesyOf[mode]?{courtesy:true}:{}),
  ...(chunkerOf[mode]?{syntacticChunker:chunkerSpec}:{})
})
item.joint=jointOf('wireVSS')
const tool={...item,joint:jointOf('toolVSS'),name:'twice-toolVSS-'+toolSha.slice(0,12),mode:'toolVSS',sha256:toolSha,bytes:toolWeights.length,label:item.label.replace('wireVSS','toolVSS')}
for(const v of vectors){
  const modeJoint=jointOf(v.mode)
  let modeLabel=item.label.replace('wireVSS',v.mode)
  if(modeJoint.syntacticChunker)modeLabel=modeLabel.replace(version.splitter.replace('.json',''),'syntacticChunker')
  v.item={...item,joint:modeJoint,name:'twice-'+v.mode+'-'+v.sha.slice(0,12),mode:v.mode,sha256:v.sha,bytes:v.data.length,label:modeLabel}
  if(v.mode==='textVSA'&&modeJoint.syntacticChunker){
    v.about='Reads the words of the message instead of its syntax. The meaning of each word comes from a table taken from DistilBERT; the rest of DistilBERT is not used. syntacticChunker cuts the message into parts and supplies the chunks for the tools; rVSS is not downloaded. It writes each call as one vector, which is compared with those of the tools, then with the values that each argument may take, and the nearest are used.'
  }
}

// FunctionGemma, where TRIAL_TOOLLLM names the OUT of its export: fitted on the same rows, with the same tools.
const gemma=process.env.TRIAL_TOOLLLM?await installLanguage({from:process.env.TRIAL_TOOLLLM,folder:join(docs,'build/gemma'),execution:p.execution,menu:p.menu}):null
const language=gemma&&{...item,joint:{...item.joint,...(toolLLMChunker?{syntacticChunker:chunkerSpec}:{})},name:'toolLLM',mode:'toolLLM',sha256:gemma.sha256,bytes:gemma.bytes,label:'toolLLM · FunctionGemma 270M · '+shown+(toolLLMChunker?' · syntacticChunker':'')}

// smallTalk, reasoning & commonsense: separate learned policies sharing textVSA's word table (owner, 28 December 2026).
const legacyTalkDataset='04f328f1e915b8e4902cdf96d7bc3f91560c274b31f9ae9efe53d146c8b355c6'
const smallTalkWeights=process.env.TRIAL_SMALLTALK?await readFile(process.env.TRIAL_SMALLTALK):committed('models/textVSA/weights/smalltalk.zip')
const reasoningWeights=process.env.TRIAL_REASONING?await readFile(process.env.TRIAL_REASONING):committed('models/textVSA/weights/reasoning.zip')
const commonsenseBytes=process.env.TRIAL_COMMONSENSE?await readFile(process.env.TRIAL_COMMONSENSE):committed('models/textVSA/weights/commonsense.json.gz')
let smallTalkSpec=null,smallTalkLabels=null,smallTalkAxes=null,reasoningSpec=null,commonsenseSpec=null
if(smallTalkWeights||reasoningWeights){
  const {unpack}=await import('../../../wireVM-webmeet/models/common/archive.mjs')
  smallTalkLabels=source('datasets/common/simulation/batches/smalltalk181/labels.json','sop-llm-dataset',datasetCommit)
  smallTalkAxes=source('worlds/profiling/discovery/axes.json','sop-llm-dataset',datasetCommit)
  let stSaidSha=null
  if(smallTalkWeights){
    const stHead=(await unpack(Uint8Array.from(smallTalkWeights).buffer)).get('manifest.json')
    assert.equal(stHead.mode,'textVSA','smallTalk archive must use textVSA mode')
    assert.equal(stHead.said?.shared,true,'smallTalk archive must share textVSA word table')
    stSaidSha=stHead.said?.sha256??null
    const stSha=hash(smallTalkWeights),stName='twice-smallTalk-'+stSha.slice(0,12),stFile=stName+'.zip'
    smallTalkSpec={name:stName,file:stFile,sha256:stSha,bytes:smallTalkWeights.length,dataset:stHead.dataset,labels:'smalltalk-labels.json',axes:'smalltalk-axes.json'}
  }
  if(reasoningWeights){
    const rHead=(await unpack(Uint8Array.from(reasoningWeights).buffer)).get('manifest.json')
    assert.equal(rHead.mode,'textVSA','reasoning archive must use textVSA mode')
    assert.equal(rHead.said?.shared,true,'reasoning archive must share textVSA word table')
    if(stSaidSha&&rHead.said?.sha256)assert.equal(rHead.said.sha256,stSaidSha,'reasoning and smallTalk must share the same textVSA word table')
    const rSha=hash(reasoningWeights),rName='twice-reasoning-'+rSha.slice(0,12),rFile=rName+'.zip'
    reasoningSpec={name:rName,file:rFile,sha256:rSha,bytes:reasoningWeights.length,dataset:rHead.dataset,labels:'smalltalk-labels.json',axes:'smalltalk-axes.json'}
  }
}
if(reasoningSpec&&!commonsenseBytes)throw Error('reasoning.zip requires commonsense.json.gz: name it in TRIAL_COMMONSENSE, or commit it')
if(commonsenseBytes){
  commonsenseSpec={file:'commonsense.json.gz',sha256:hash(commonsenseBytes),bytes:commonsenseBytes.length}
}

const oldDir=(await readdir(comp)).find(f=>/^wire-[a-f0-9]{16}$/.test(f)),oldKey=oldDir.slice(5)
const isolated=join(comp,oldDir),lib=join(isolated,'model-comparison')
const manifest=await readModule(join(isolated,'build/manifest.mjs'))
assert.equal(manifest.release,oldKey)
assert.deepEqual(manifest.active.wireVSS,prior)
for(const {name,sha256} of [prior,priorTool]){
  const original=name+'.zip'
  assert.equal(hash(await readFile(join(comp,'build',original))),sha256)
  await rm(join(comp,'build',original))
  delete manifest.assets[original]
  delete catalog.files[original]
  delete web.files['build/'+original]
}
for(const [file,data] of [[name+'.zip',weights],[tool.name+'.zip',toolWeights],...vectors.map(v=>[v.item.name+'.zip',v.data]),...(words?[[version.words,words]]:[]),...(visible?[[version.visible,visible]]:[]),...(own?[['shown-words.json',own]]:[]),...new Map(Object.values(ownLists).map(l=>[l.file,l.data])),[version.splitter,splitter],[termsFile,terms],[linksFile,links],...(chunkerWeights?[[chunkerFile,chunkerWeights]]:[]),...(smallTalkSpec||reasoningSpec?[['smalltalk-labels.json',smallTalkLabels],['smalltalk-axes.json',smallTalkAxes]]:[]),...(smallTalkSpec?[[smallTalkSpec.file,smallTalkWeights]]:[]),...(reasoningSpec?[[reasoningSpec.file,reasoningWeights]]:[]),...(commonsenseSpec?[[commonsenseSpec.file,commonsenseBytes]]:[])]){
  await mkdir(dirname(join(comp,'build',file)),{recursive:true})
  await writeFile(join(comp,'build',file),data,{flag:'wx'})
  manifest.assets[file]=catalog.files[file]=web.files['build/'+file]=hash(data)
}
// Overwrite repaired public knowledge shards from sop-llm-dataset at datasetCommit.
for(const [srcPath,destRel] of [
  ['worlds/common/catalog/catalog.json','knowledge/catalog.json'],
  ['worlds/common/catalog/places-2.sqlite.gz','knowledge/places-2.sqlite.gz'],
  ['worlds/common/catalog/taxonomy-0.sqlite.gz','knowledge/taxonomy-0.sqlite.gz'],
  ['worlds/knowledge/build.json','knowledge/build.json']
]){
  const data=source(srcPath,'sop-llm-dataset',datasetCommit)
  const digest=hash(data)
  await mkdir(dirname(join(comp,'build',destRel)),{recursive:true})
  await writeFile(join(comp,'build',destRel),data)
  if(Object.hasOwn(manifest.assets,destRel))manifest.assets[destRel]=digest
  if(Object.hasOwn(catalog.files,destRel))catalog.files[destRel]=digest
  if(Object.hasOwn(web.files,'build/'+destRel))web.files['build/'+destRel]=digest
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
  // Two policies share the loader; the name of the archive says which one is asked for.
  code=replace(code,"  const item=manifest.active.wireVSS\n  const {joint}=item\n  if(!joint||item.mode!=='wireVSS'||item.name!==key||",
    "  const external=key==='apiLLM',item=external?{...manifest.active.wireVSS,joint:{...manifest.active.wireVSS.joint,...(manifest.apiChunker?{syntacticChunker:manifest.apiChunker}:{})},name:key,mode:key,label:key}:Object.values(manifest.active).find(i=>i.name===key),joint=item?.joint\n  if(!joint||!external&&item.mode!=='toolLLM'&&")
  code=replace(code,"joint.version!=='repair112'||joint.referenceSearch!=='place111'||joint.partition.name!=='boundary92'",
    "joint.version!=='"+release+"'||!executions[joint.execution]||joint.referenceSearch!=='place111'||joint.partition.name!==executions[joint.execution].splitter")
  code=replace(code,"import {withAcknowledgement} from './wireVMTools/misc/acknowledgement.mjs'","import {withAcknowledgement,withCourtesy} from './wireVMTools/misc/acknowledgement.mjs'")
  code=replace(code,"joint.reader.bundle!==manifest.files['nlu/soplang-nlu.mjs'].sha256)\n    throw Error('Unexpected wireVSS input contract')",
    "joint.reader.bundle!==manifest.files['nlu/soplang-nlu.mjs'].sha256)\n    throw Error('Unexpected wireVSS input contract')\n  if(joint.syntacticChunker&&(!['textVSA','toolLLM','apiLLM'].includes(item.mode)||files[joint.syntacticChunker.file]!==joint.syntacticChunker.sha256))\n    throw Error('Unexpected syntacticChunker input contract')")
  code=replace(code,"tools:withAcknowledgement","tools:joint.courtesy?withCourtesy:withAcknowledgement")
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
    "    if(joint.syntacticChunker)base.host.syntacticChunker=true\n"+
    "    // A version that appends tools to the menu says so before the menu is compiled.\n"+
    "    if(version.extensions)base.host.extensions=true\n"+
    "    // A version in which a row of nodes may be the target of an edit says so before the menu is compiled too.\n"+
    "    if(version.setTargets)base.host.setTargets=version.setTargets\n")
  code=replace(code,"menu.ops.length!==72","menu.ops.length!==(version.extensions?75:72)")
  code=replace(code,"    const menu=runtime.lib.config\n",
    "    Object.assign(runtime.host,structuredClone(version.host))\n"+
    "    if(joint.syntacticChunker)runtime.host.syntacticChunker=true\n"+
    "    const menu=runtime.lib.config\n"+
    "    // By list: the structure words of the version. By role: the words of the books as the version pins them, and the list if it names one.\n"+
    "    // From version 18: the words the archive carries, books and data in one list.\n"+
    "    const own=version.shown==='archive'?await readJSON(joint.shown??'shown-words.json'):null,listed=own?own.words:version.words?(await readJSON(version.words)).words:[]\n"+
    "    const books=own?[]:version.visible?(await readJSON(version.visible)).words:editorWords(runtime.host)\n"+
    "    menu.words=version.placeholders==='role'?new Set([...books,...listed]):new Set(listed)\n"+
    "    if(version.placeholders==='role')menu.placeholders='role'\n"+
    "    // The part of them that stays visible inside a nominal, where the names stand.\n"+
    "    if(own?.inside)menu.nominalWords=new Set(own.inside)\n"+
    "    // A version may write a word outside a nominal that the model does not know as one code.\n"+
    "    if(version.unknown==='coded')menu.unknownWords=true\n")
  code=replace(code,"const partition=boundaryModel(await readJSON('boundary92.json'))","const partition=joint.syntacticChunker?null:boundaryModel(await readJSON(version.splitter))")
  // The policy keeps what it computed for the earlier steps of a part of a message. Without it every step walked
  // its part from the start: 1,432 positions for a message of six sentences, 28 seconds on a phone (owner,
  // 25 December). With it the network takes 0.44 s for 1.09 s on that message, and every call and reply of the
  // stories and of the six sets, about 1,700 messages, is the same (wireVM-webmeet runs/v15/measure3 and measure4).
  // The external model gets the same runtime, tools and splitter, with the texts of its settings.
  code=replace(code,"const source={name:key,mode:item.mode,","const source={name:borrowed?manifest.active.wireVSS.name:key,mode:borrowed?'wireVSS':item.mode,")
  code=replace(code,"  const {positions}=joint\n","  // The language models have no menu of their own: they take that of wireVSS.\n  const language=item.mode==='toolLLM',borrowed=external||language\n  let api,link\n  if(external){\n    const {label,apiMenu,apiProfile}=await import(new URL('../../api-settings.mjs',import.meta.url).href)\n    api={..._api,label:label(_api),menu:apiMenu,profile:apiProfile}\n  }\n  const {positions}=joint\n")
  code=replace(code,"    installCircuits(model,partition.project)\n","    installCircuits(model,partition?.project)\n    if(borrowed)model.whole()\n")
  code=replace(code,"createStrategy({runtime,item,reusePrefix:false,load})","strategies[item.mode]({runtime,item,reusePrefix:true,load,api,link,stage})")
  code=replace(code,"    const policy=await strategies","    if(language)link=await (await import(new URL('../../../function-gemma.mjs',import.meta.url).href)).loadGemma({info:manifest.gemma,stage})\n    const policy=await strategies")
  code=replace(code,"    const run=model.run.bind(model),close=model.close?.bind(model)\n    model.run=async(...args)=>runtime.remember(await run(...args))\n    model.close=async()=>{try{await reader?.close()}finally{await close?.()}}\n",
    "    if(model.inferredSummary&&limits?.groundedContext!==false){runtime.host.groundedContext=true;runtime.host.inferredSummary=true}\n"+
    "    else if(limits?.groundedContext===false){runtime.host.groundedContext=false;runtime.host.inferredSummary=false}\n"+
    "    else if(!model.inferredSummary)runtime.host.inferredSummary=false\n"+
    "    let stMod,rsMod\n"+
    "    if(item.mode==='textVSA'&&(manifest.smallTalk||manifest.reasoning)&&limits?.smallTalk!==false){\n"+
    "      const labelSpec=manifest.smallTalk??manifest.reasoning\n"+
    "      const [stLabels,stAxes]=await Promise.all([readJSON(labelSpec.labels),readJSON(labelSpec.axes)])\n"+
    (commonsenseSpec?
    "      if(manifest.commonsense){\n"+
    "        setDefaultCommonsense(await loadCommonsense(new Uint8Array(await load(manifest.commonsense.file))))\n"+
    "      }\n":'')+
    (reasoningSpec?
    "      if(manifest.reasoning){\n"+
    "        rsMod=await openReasoning({\n"+
    "          runtime,\n"+
    "          item:{name:manifest.reasoning.name,mode:'textVSA',variant:'twice'},\n"+
    "          menu:await resolveTalkMenu(stLabels,stAxes,manifest.reasoning.dataset),\n"+
    "          shared:model.saidFiles,\n"+
    "          load:file=>load(file==='starts162.zip'?item.name+'.zip':file),\n"+
    "          labels:stLabels,\n"+
    "          axes:stAxes,\n"+
    "          seedOffset:Math.floor(Math.random()*1000003)\n"+
    "        })\n"+
    "      }\n":'')+
    "      if(manifest.smallTalk){\n"+
    "        stMod=await openSmallTalk({\n"+
    "          runtime,\n"+
    "          item:{name:manifest.smallTalk.name,mode:'textVSA',variant:'twice'},\n"+
    "          menu:await resolveTalkMenu(stLabels,stAxes,manifest.smallTalk.dataset),\n"+
    "          hideReasonState:Boolean(manifest.reasoning),\n"+
    "          shared:model.saidFiles,\n"+
    "          load:file=>load(file==='starts162.zip'?item.name+'.zip':file),\n"+
    "          labels:stLabels,\n"+
    "          axes:stAxes,\n"+
    "          seedOffset:Math.floor(Math.random()*1000003)\n"+
    "        })\n"+
    "      }\n"+
    "      runtime.host.smallTalk=true\n"+
    "      if(limits?.groundedContext!==false)runtime.host.groundedContext=true\n"+
    "      runtime.dialog=[...(rsMod?[rsMod]:[]),...(stMod?[stMod]:[]),...(runtime.host.acknowledge?[ackFallbackModule(runtime.host.acknowledge)]:[])]\n"+
    "    }\n"+
    "    const run=model.run.bind(model),close=model.close?.bind(model)\n"+
    "    model.run=async(...args)=>runtime.remember(await run(...args))\n"+
    "    model.close=async()=>{try{await rsMod?.model?.close?.();await stMod?.model?.close?.();await reader?.close()}finally{await close?.()}}\n")
  code=replace(code,"import {createStrategy} from './models/wireVSS/inference.mjs'","import {createStrategy as wireVSS} from './models/wireVSS/inference.mjs'\nimport {createStrategy as toolVSS} from './models/toolVSS/inference.mjs'"+vectorNames.map(m=>"\nimport {createStrategy as "+m+"} from './models/"+m+"/inference.mjs'").join('')+"\nimport {openSmallTalk"+(reasoningSpec?',openReasoning':'')+",resolveTalkMenu} from './models/textVSA/smalltalk.mjs'"+(commonsenseSpec?"\nimport {loadCommonsense,setDefaultCommonsense} from './wireVMTools/misc/reasoning/commonsense.mjs'":'')+"\nimport {ackFallbackModule} from './wireVMTools/common/dialog.mjs'\nimport {createStrategy as apiLLM} from './models/apiLLM/policy.mjs'\nimport {createStrategy as toolLLM} from './models/toolLLM/policy.mjs'")
  code=replace(code,"export async function loadPolicy(","const strategies={"+['wireVSS',...vectorNames,'toolVSS','toolLLM','apiLLM'].join()+"}\n\nexport async function loadPolicy(")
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
  // The visitor reads the reply the conversation keeps, also when the message has one part. Until 4.1.176 only a
  // message of several parts did, and "What is the capital of France?" was answered "Paris" and kept as a sentence.
  code=replace(code,"=result.circuits?result.presentation:committedReplies(","=result.presentation??committedReplies(")
  code=replace(code,"const citations=result.circuits?result.presentation.citations:","const citations=result.presentation?result.presentation.citations:")
  code=replace(code,"const readable=result.circuits?answer:","const readable=result.presentation?answer:")
  // A second "text" in the same block hid the words of the visitor from the external model: every message to it
  // ended with "Cannot access 'text' before initialization" (found 26 December, in the chat of the published page).
  code=replace(code,"      const text=follow&&","      const reply=follow&&")
  code=replace(code,"return {knowledge,citations,text,modelInvoked,","return {knowledge,citations,text:reply,modelInvoked,")
  code=replace(code,"canRedo:!!s.forward.length&&!s.pending,pending:s.pending?.[0]||''}","canRedo:!!s.forward.length&&!s.pending,pending:s.pending?.[0]||'',sketching:!s.story?.off}")
  code=replace(code,"  return {reset,respond,snapshot,saveWorld:()=>dump(c,s),","  return {reset,respond,snapshot,setSketching(on){s={...s,story:{...s.story,off:!on}};return snapshot()},saveWorld:()=>dump(c,s),")
  // Accept pre-built syntacticChunker readings alongside raw syntax circuits.
  code=replace(code,"      const syntax=input.map((sop,i)=>reading(parse,sop,input.coordinates?.[i]))",
    "      const syntax=input.chunked??input.map((sop,i)=>reading(parse,sop,input.coordinates?.[i]))")
  // Each part of a message is reported when it is ready: see the note on the page further down.
  code=replace(code,
  "      result=model.mode==='apiLLM'?await model.run(runtime,s,syntax,text):await model.run(runtime,s,syntax)\n",
  "      runtime.progress=expected?null:({part,of,result:r})=>{\n"+
  "        let board\n"+
  "        if(!r.error&&!r.cancelled&&!r.consent&&r.session){\n"+
  "          const keep=s\n"+
  "          s=r.session\n"+
  "          try{board=snapshot()}catch{}finally{s=keep}\n"+
  "        }\n"+
  "        const said=r.error?r.response||r.error:r.interviewQuestion&&r.presentation?.body!==undefined?r.presentation.body:r.presentation?.text??r.response??''\n"+
  "        stage({part:{index:part,of,text:said,board}})\n"+
  "      }\n"+
  "      try{result=['apiLLM','toolLLM'].includes(model.mode)?await model.run(runtime,s,syntax,text):await model.run(runtime,s,syntax)}\n"+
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
    if(/^(?:\.\.\/)+build\//.test(file)||visited.has(file))continue
    assert(/^(models|wireVMTools|tools\/simulation\/(boundary92|match110|outcomes118))\//.test(file),file)
    visited.add(file)
    let data=source(file)
    if(file==='wireVMTools/misc/reasoning/commonsense.mjs'){
      data=Buffer.from(data.toString('utf8').replace("'../../../../soplang-nlu/strategies/z3/src/lattice/morph.mjs'","'../../../../../build/nlu/morph.mjs'"))
    }
    assert(!/['"]node:/.test(data.toString()),file)
    await mkdir(dirname(join(lib,file)),{recursive:true})
    await writeFile(join(lib,file),data)
    await install(data.toString(),dirname(file))
  }
}
const chunkerReadingPath=committed('models/common/chunker-reading.mjs')?'models/common/chunker-reading.mjs':'wireVMTools/common/chunker-input.mjs'
await install(await text(loader))
await install(`import './${chunkerReadingPath}'\nimport './wireVMTools/common/parser.mjs'`)
await install((await text(join(lib,'studio.mjs'))).split('\n').filter(s=>s.includes("from './wireVMTools/")).join('\n'))
const oldWorker='worker-'+oldKey+'.mjs'
const workerSrc=await text(join(comp,oldWorker))
await install(workerSrc.replaceAll('./'+oldDir+'/model-comparison/','./').split('\n').filter(s=>s.includes("from './wireVMTools/")).join('\n'))
const mentionTokens=committed('models/common/assets/mention-tokens.json')
if(mentionTokens){
  await mkdir(dirname(join(lib,'models/common/assets/mention-tokens.json')),{recursive:true})
  await writeFile(join(lib,'models/common/assets/mention-tokens.json'),mentionTokens)
}
const readerInputJs=source('lib/reader-input.mjs','soplang-nlu',chunkerCommit)
const chunkerJs=Buffer.from(source('strategies/syntactic-chunk/chunker.mjs','soplang-nlu',chunkerCommit).toString('utf8').replace("'../../lib/reader-input.mjs'","'./reader-input.mjs'"))
await writeFile(join(isolated,'build/nlu/reader-input.mjs'),readerInputJs)
await writeFile(join(isolated,'build/nlu/chunker.mjs'),chunkerJs)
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
manifest.active.toolVSS=tool
for(const v of vectors)manifest.active[v.mode]=v.item
if(language){manifest.active.toolLLM=language;manifest.gemma=gemma}
if(apiLLMChunker)manifest.apiChunker=chunkerSpec
if(smallTalkSpec)manifest.smallTalk=smallTalkSpec
if(reasoningSpec)manifest.reasoning=reasoningSpec
if(commonsenseSpec)manifest.commonsense=commonsenseSpec
const modelOrder=['textVSA','wireVSS','toolVSS','toolLLM','wireVSA']
const orderActive=active=>Object.fromEntries([
  ...modelOrder.filter(k=>Object.hasOwn(active,k)).map(k=>[k,active[k]]),
  ...Object.entries(active).filter(([k])=>!modelOrder.includes(k))
])
manifest.active=orderActive(manifest.active)
await writeFile(join(isolated,'build/manifest.mjs'),moduleText(manifest))
await update(join(isolated,'session.mjs'),s=>{
  s=replace(s,"  if(mode!=='wireVSS')throw Error('Select wireVSS')\n",'')
  s=replace(s,'  const external=false\n',"  const external=mode==='apiLLM'\n")
  s=replace(s,"if(!['toolVSS','wireVSS'].includes(mode)&&","if(!"+names(['toolVSS','wireVSS',...vectorNames,'toolLLM'])+".includes(mode)&&")
  s=replace(s,
    "  stage('Loading '+(reader==='rvss'?'rVSS':'brainVSS')+' and '+mode)\n"+
    "  const [nlu,readerBytes]=await Promise.all([\n"+
    "    import('./build/nlu/soplang-nlu.mjs?v=99f4299344f3ea0e'),load('nlu/'+reader+'.zip')\n"+
    "  ])\n"+
    "  stage('Preparing local models')\n"+
    "  const engine=await nlu.createReader({strategy:nlu[reader],readings:1,includeSourceOrder:true,\n"+
    "    ...(reader==='rvss'?{modelUrl:readerBytes}:{modelURL:readerBytes})})\n"+
    "  const seed=[['Client','blue'],['API','teal'],['Cache','orange']]\n"+
    "  const active=external?{name:mode}:manifest.active[mode]\n"+
    "  if(!active)throw Error('This model is not in this release.')\n"+
    "  const {createStudio}=await import('./model-comparison/studio.mjs?v=223e57b13ee240ae')\n"+
    "  const chat=await createStudio({active,stage,parse:nlu.parseCircuit,seed,api,limits})",
    "  const seed=[['Client','blue'],['API','teal'],['Cache','orange']]\n"+
    "  const active=external?{name:mode,...(manifest.apiChunker?{joint:{syntacticChunker:manifest.apiChunker}}:{})}:manifest.active[mode]\n"+
    "  if(!active)throw Error('This model is not in this release.')\n"+
    "  const chunkerSpec=active.joint?.syntacticChunker\n"+
    "  let nlu,engine,chunker,toReading,parse\n"+
    "  if(chunkerSpec){\n"+
    "    stage('Loading syntacticChunker and '+mode)\n"+
    "    const asset=async name=>{\n"+
    "      const sha=manifest.assets[name],file=new URL('../build/'+name,import.meta.url)\n"+
    "      file.searchParams.set('v',sha.slice(0,12))\n"+
    "      const response=await fetch(file)\n"+
    "      if(!response.ok)throw Error('Could not load '+name+' ('+response.status+')')\n"+
    "      const bytes=await response.arrayBuffer()\n"+
    "      const digest=await crypto.subtle.digest('SHA-256',bytes)\n"+
    "      const hex=Array.from(new Uint8Array(digest),b=>b.toString(16).padStart(2,'0')).join('')\n"+
    "      if(hex!==sha)throw Error('Incomplete or outdated '+name+'. Reload the page.')\n"+
    "      return bytes\n"+
    "    }\n"+
    "    const [{loadChunker},{messageReading},{parse:parseSOP},chunkerBytes,wasmBytes]=await Promise.all([\n"+
    "      import('./build/nlu/chunker.mjs?v=0000000000000000'),\n"+
    "      import('./model-comparison/"+chunkerReadingPath+"?v=0000000000000000'),\n"+
    "      import('./model-comparison/wireVMTools/common/parser.mjs?v=0000000000000000'),\n"+
    "      asset(chunkerSpec.file),asset('kernels.wasm')\n"+
    "    ])\n"+
    "    stage('Preparing local models')\n"+
    "    chunker=await loadChunker(chunkerBytes,{wasm:wasmBytes})\n"+
    "    toReading=messageReading\n"+
    "    parse=s=>parseSOP(s,{ordered:true})\n"+
    "  }else{\n"+
    "    stage('Loading '+(reader==='rvss'?'rVSS':'brainVSS')+' and '+mode)\n"+
    "    const [mod,readerBytes]=await Promise.all([\n"+
    "      import('./build/nlu/soplang-nlu.mjs?v=99f4299344f3ea0e'),load('nlu/'+reader+'.zip')\n"+
    "    ])\n"+
    "    nlu=mod\n"+
    "    stage('Preparing local models')\n"+
    "    engine=await nlu.createReader({strategy:nlu[reader],readings:1,includeSourceOrder:true,\n"+
    "      ...(reader==='rvss'?{modelUrl:readerBytes}:{modelURL:readerBytes})})\n"+
    "    parse=nlu.parseCircuit\n"+
    "  }\n"+
    "  const {createStudio}=await import('./model-comparison/studio.mjs?v=223e57b13ee240ae')\n"+
    "  const chat=await createStudio({active,stage,parse,seed,api,limits})")
  s=replace(s,"await engine.close()","await engine?.close()")
  s=replace(s,
    "      stage('Reading syntax')\n"+
    "      try{\n"+
    "        const prediction=await engine.propose(clean.trim())\n"+
    "        if(!prediction.candidates.length)throw Error(prediction.error||'No valid reading.')\n"+
    "        input.push(prediction.candidates[0].sop)\n"+
    "        input.coordinates=[prediction.candidates[0].sourceOrder]\n"+
    "      }catch(error){\n"+
    "        return {status:'refused',modelInvoked:false,decision:'reader-error',mode,reader,spelling,input,clean,valid:[],"+
    "\n          text:'No valid syntax reading. '+error.message,trace:[],board:chat.snapshot(),output:[],wires:0,sources:[],"+
    "\n          readingMs:Math.round(performance.now()-start),generationMs:0}\n"+
    "      }",
    "      stage(chunker?'Reading chunks':'Reading syntax')\n"+
    "      try{\n"+
    "        const trimmed=clean.trim()\n"+
    "        if(chunker){\n"+
    "          const res=chunker.read(trimmed)\n"+
    "          if(!res.chunks.length)throw Error('No valid reading.')\n"+
    "          input.push(res.wires)\n"+
    "          input.chunked=toReading(trimmed,res)\n"+
    "        }else{\n"+
    "          const prediction=await engine.propose(trimmed)\n"+
    "          if(!prediction.candidates.length)throw Error(prediction.error||'No valid reading.')\n"+
    "          input.push(prediction.candidates[0].sop)\n"+
    "          input.coordinates=[prediction.candidates[0].sourceOrder]\n"+
    "        }\n"+
    "      }catch(error){\n"+
    "        return {status:'refused',modelInvoked:false,decision:'reader-error',mode,reader:chunker?'syntacticChunker':reader,spelling,input,clean,valid:[],"+
    "\n          text:'No valid syntax reading. '+error.message,trace:[],board:chat.snapshot(),output:[],wires:0,sources:[],"+
    "\n          readingMs:Math.round(performance.now()-start),generationMs:0}\n"+
    "      }")
  s=replace(s,"const valid=result.output.map((s,i)=>nlu.validateSyntax(result.sentences[i],s).valid)",
    "const valid=nlu?result.output.map((s,i)=>nlu.validateSyntax(result.sentences[i],s).valid):result.output.map(()=>true)")
  return replace(s,"return {...result,input,clean,spellChecked:!!correction,mode,reader,spelling,valid,",
    "return {...result,input,clean,spellChecked:!!correction,mode,reader:chunker?'syntacticChunker':reader,spelling,valid,")
})
// A step back alone is not asked about: one "redo" returns the drawing. When another part of the same message changes the
// drawing after it, the history no longer holds what the visitor had ("when charles darwin was born" was once read as
// undo, then a new node; review of 27 December).
const consent=s=>replace(s,"  if(!reason&&!removal&&!result.consent)return result\n",
  "  // A step back alone is not asked about: one \"redo\" returns the drawing. When another part of the same message changes the\n"+
  "  // drawing after it, the history no longer holds what the visitor had, and what is gone is gone.\n"+
  "  const held=[...result.session.back??[],...result.session.forward??[]].some(([scene])=>scene.revision===before.scene.revision)\n"+
  "  const stepped=!held&&result.calls.find(c=>c.type==='tool.draw-undo'||c.type==='tool.draw-redo')\n"+
  "  if(!reason&&!removal&&!stepped&&!result.consent)return result\n")
for(const folder of [comp,join(isolated,'model-comparison')])await update(join(folder,'reset-consent.mjs'),consent)
if(Object.hasOwn(web.files,'reset-consent.mjs'))web.files['reset-consent.mjs']=hash(await readFile(join(comp,'reset-consent.mjs')))
await refresh(isolated,['model-comparison/studio.mjs','session.mjs'])
await rename(isolated,join(comp,folder))
await rename(join(comp,oldWorker),join(comp,worker))
await update(join(comp,worker),s=>{
  s=s.replaceAll(oldDir,folder)
  s=replace(s,"import * as nlu from './"+folder+"/build/nlu/soplang-nlu.mjs?v=99f4299344f3ea0e'",
    "import manifest from './"+folder+"/build/manifest.mjs?v=0000000000000000'")
  s=replace(s,"let runtime,model,engine,state","let runtime,model,engine,chunker,toReading,nlu,state")
  s=replace(s,
    "async function boot(key,api,limits){\n"+
    "  const files=(await (await fetch('./manifest.json',{cache:'no-cache'})).json()).files\n"+
    "  const path='nlu/rvss.zip'\n"+
    "  const bytes=await (await fetch('./build/'+path+'?v='+files[path].slice(0,12))).arrayBuffer()\n"+
    "  engine=await nlu.createReader({strategy:nlu.rvss,readings:1,includeSourceOrder:true,modelUrl:await verified(bytes,files[path])})\n"+
    "  const loaded=await loadPolicy(key,nlu.parseCircuit,stage,undefined,api,limits)\n"+
    "  runtime=loaded.runtime\n"+
    "  model=loaded.model\n"+
    "  await reset()\n"+
    "}",
    "async function boot(key,api,limits){\n"+
    "  const files=(await (await fetch('./manifest.json',{cache:'no-cache'})).json()).files\n"+
    "  const item=key==='apiLLM'?{...manifest.active.wireVSS,joint:{...manifest.active.wireVSS.joint,...(manifest.apiChunker?{syntacticChunker:manifest.apiChunker}:{})}}:Object.values(manifest.active).find(i=>i.name===key)\n"+
    "  const chunkerSpec=item?.joint?.syntacticChunker\n"+
    "  let parse\n"+
    "  if(chunkerSpec){\n"+
    "    const fetchAsset=async path=>verified(await (await fetch('./build/'+path+'?v='+files[path].slice(0,12))).arrayBuffer(),files[path])\n"+
    "    const [{loadChunker},{messageReading},{parse:parseSOP},chunkerBytes,wasmBytes]=await Promise.all([\n"+
    "      import('./"+folder+"/build/nlu/chunker.mjs?v=0000000000000000'),\n"+
    "      import('./"+folder+"/model-comparison/"+chunkerReadingPath+"?v=0000000000000000'),\n"+
    "      import('./"+folder+"/model-comparison/wireVMTools/common/parser.mjs?v=0000000000000000'),\n"+
    "      fetchAsset(chunkerSpec.file),fetchAsset('kernels.wasm')\n"+
    "    ])\n"+
    "    chunker=await loadChunker(chunkerBytes,{wasm:wasmBytes})\n"+
    "    toReading=messageReading\n"+
    "    parse=s=>parseSOP(s,{ordered:true})\n"+
    "  }else{\n"+
    "    const path='nlu/rvss.zip'\n"+
    "    const [mod,bytes]=await Promise.all([\n"+
    "      import('./"+folder+"/build/nlu/soplang-nlu.mjs?v=99f4299344f3ea0e'),\n"+
    "      (await fetch('./build/'+path+'?v='+files[path].slice(0,12))).arrayBuffer()\n"+
    "    ])\n"+
    "    nlu=mod\n"+
    "    engine=await nlu.createReader({strategy:nlu.rvss,readings:1,includeSourceOrder:true,modelUrl:await verified(bytes,files[path])})\n"+
    "    parse=nlu.parseCircuit\n"+
    "  }\n"+
    "  const loaded=await loadPolicy(key,parse,stage,undefined,api,{...limits,smallTalk:false})\n"+
    "  runtime=loaded.runtime\n"+
    "  model=loaded.model\n"+
    "  await reset()\n"+
    "}")
  s=replace(s,
    "  const syntax=await engine.propose(text)\n"+
    "  if(!syntax.candidates?.length)throw Error(syntax.error||'No valid syntax reading.')\n"+
    "  const inputs=[reading(nlu.parseCircuit,syntax.candidates[0].sop,syntax.candidates[0].sourceOrder)]",
    "  let inputs\n"+
    "  if(chunker){\n"+
    "    const res=chunker.read(text)\n"+
    "    if(!res.chunks.length)throw Error('No valid reading.')\n"+
    "    inputs=toReading(text,res)\n"+
    "  }else{\n"+
    "    const syntax=await engine.propose(text)\n"+
    "    if(!syntax.candidates?.length)throw Error(syntax.error||'No valid syntax reading.')\n"+
    "    inputs=[reading(nlu.parseCircuit,syntax.candidates[0].sop,syntax.candidates[0].sourceOrder)]\n"+
    "  }")
  s=replace(s,"const proposal=model.mode==='apiLLM'?await model.run(runtime,state,inputs,text):await model.run(runtime,state,inputs)",
    "const proposal=['apiLLM','toolLLM'].includes(model.mode)?await model.run(runtime,state,inputs,text):await model.run(runtime,state,inputs)")
  return replace(s,"const presented=result.circuits?result.presentation:","const presented=result.presentation??")
})
await refresh(comp,[worker,'studio.mjs','worker.mjs'])
for(const f of Object.keys(web.files))if(f===oldWorker||f.startsWith(oldDir+'/'))delete web.files[f]
for(const [f,sha] of Object.entries(await inventory(join(comp,folder))))web.files[folder+'/'+f]=sha
web.files[worker]=hash(await readFile(join(comp,worker)))
web.active.wireVSS=item
web.active.toolVSS=tool
for(const v of vectors)web.active[v.mode]=v.item
if(language)web.active.toolLLM=language
web.active=orderActive(web.active)
for(const i of [item,tool,...vectors.map(v=>v.item),...(language?[language]:[])])web.joint[i.mode]={...web.joint.wireVSS,version:joint.version,sha256:i.sha256,bytes:i.bytes}
catalog.items=Object.values(web.active)
catalog.main.wireVSS=name
catalog.main.toolVSS=tool.name
for(const v of vectors)catalog.main[v.mode]=v.item.name
if(language)catalog.main.toolLLM=language.name
// What the external model is given: the same menu, and the instructions of models/apiLLM. Both files are those of the
// release, or the count and the hash would be of something else.
for(const f of ['models/apiLLM/instructions.mjs','models/apiLLM/tool-text.mjs'])
  assert.equal(hash(source(f)),hash(await readFile(join(root,'wireVM-webmeet',f))),'Commit '+f+' first')
{
  const {execFileSync}=await import('node:child_process'),wire=join(root,'wireVM-webmeet')
  const told=JSON.parse(execFileSync('node',['--import','./tools/simulation/starts162/hooks.mjs','tools/simulation/compare3/menu.mjs','models/review/candidate.zip'],{cwd:wire,encoding:'utf8',stdio:['ignore','pipe','inherit']}).trim().split('\n').at(-1))
  assert.equal(told.count,version.extensions?74:71)
  for(const m of [web,ui]){m.apiCount=told.count;m.apiProfile=told.profile}
}
await update(join(comp,'api-settings.mjs'),s=>replace(replace(s,' · one SOP wire per step',' · one tool call per step'),
  'The provider returns one SOP wire or STOP at each step. Earlier messages stay out of the prompt.',
  'At each step the provider chooses one call among the tools that the local models have, or stops. Earlier messages stay out of the prompt.'))
if(Object.hasOwn(web.files,'api-settings.mjs'))web.files['api-settings.mjs']=hash(await readFile(join(comp,'api-settings.mjs')))
await writeFile(join(comp,'initial-mode.mjs'),'export default "textVSA"\n')
web.files['initial-mode.mjs']=hash(await readFile(join(comp,'initial-mode.mjs')))
ui.joint=web.joint
ui.build=host.release=web.release=releaseHash(web.files)
web.files['webmeet.mjs']=hash(moduleText(ui))
host.active.wireVSS=item
host.active.toolVSS=tool
for(const v of vectors)host.active[v.mode]=v.item
if(language){
  host.active.toolLLM=language
  host.gemma=gemma
  for(const f of ['model.json','wllama.mjs','wllama.wasm',...gemma.parts.map(part=>part.name)]){
    const data=await readFile(join(docs,'build/gemma',f))
    host.files['gemma/'+f]={sha256:hash(data),bytes:data.length}
  }
}
host.active=orderActive(host.active)
if(apiLLMChunker)host.apiChunker=chunkerSpec
if(smallTalkSpec)host.smallTalk=smallTalkSpec
if(reasoningSpec)host.reasoning=reasoningSpec
if(commonsenseSpec)host.commonsense=commonsenseSpec
host.sizes={[version.splitter]:splitter.length,[termsFile]:terms.length,[linksFile]:links.length,...(chunkerWeights?{[chunkerFile]:chunkerWeights.length}:{}),...(smallTalkSpec?{[smallTalkSpec.file]:smallTalkWeights.length}:{}),...(reasoningSpec?{[reasoningSpec.file]:reasoningWeights.length}:{}),...(commonsenseSpec?{[commonsenseSpec.file]:commonsenseBytes.length}:{})}
execFileSync('npx',['--prefix',join(root,'symbolic-spell'),'esbuild',join(root,'symbolic-spell/src/browser.mjs'),'--bundle','--format=esm','--platform=browser','--outfile='+join(docs,'build/spell/symbolic-spell.mjs')],{stdio:'inherit'})
const spellBytes=await readFile(join(docs,'build/spell/symbolic-spell.mjs'))
host.files['spell/symbolic-spell.mjs']={sha256:hash(spellBytes),bytes:spellBytes.length}
await writeFile(join(comp,'webmeet.mjs'),moduleText(ui))
await writeFile(join(comp,'webmeet.json'),show(web))
await writeFile(join(comp,'manifest.json'),show(catalog))
await writeFile(join(docs,'build/manifest.mjs'),moduleText(host))
await update(join(docs,'session.mjs'),s=>replace(replace(s,oldDir,folder),"  if(mode==='wireVSS'){","  if("+names(['wireVSS',...vectorNames,'toolVSS','toolLLM','apiLLM'])+".includes(mode)){"))
for(const file of pageFiles)
  await writeFile(join(docs,file),execFileSync('git',['-C',join(root,'nlu-demo'),'show',pages+':docs/'+file]))
await update(join(comp,'app.mjs'),s=>{
  s=replace(replace(replace(s,"digest:files[m.mode==='toolLLM'?'gemma/model.json':m.name+'.zip']",'digest:m.sha256'),s.match(/worker-[a-f0-9]{16}\.mjs/)[0],worker),"new Worker(mode==='wireVSS'?","new Worker("+names(['wireVSS',...vectorNames,'toolVSS','toolLLM','apiLLM'])+".includes(mode)?")
  s=replace(s,
    "// Every model of the build, the one of the chat first, then the external one. The menu order is the order of the panes.\n"+
    "const chosen=readChatPreferences().mode\n"+
    "const local=[...items].sort((a,b)=>(b.mode===chosen)-(a.mode===chosen)).map(m=>({key:m.name,mode:m.mode,label:m.label??m.mode,",
    "// Every model of the build, in recommended order, then the external one. The menu order is the order of the panes.\n"+
    "const rank=['textVSA','wireVSS','toolVSS','toolLLM','wireVSA']\n"+
    "const local=[...items].sort((a,b)=>rank.indexOf(a.mode)-rank.indexOf(b.mode)).map(m=>({key:m.name,mode:m.mode,label:m.label??m.mode,")
  s=replace(s,
    "  block(row,'span',item.label)\n"+
    "  block(row,'small',item.size)\n"+
    "  box.onchange=()=>(box.checked?tick:untick)(item)\n"+
    "  // The model of the chat and the next local one. Each of the others loads its weights only when it is ticked.",
    "  const title=block(row,'span',''),sep=item.label.indexOf(' · ')\n"+
    "  block(title,'b',sep>0?item.label.slice(0,sep):item.mode)\n"+
    "  if(sep>0)block(title,'span',item.label.slice(sep)).className='detail'\n"+
    "  else if(item.label!==item.mode)block(title,'span',' · '+item.label).className='detail'\n"+
    "  const size=block(row,'small','')\n"+
    "  if(item.mode==='apiLLM'){size.append('API key');block(size,'span',', charges may apply').className='detail'}\n"+
    "  else set(size,item.size)\n"+
    "  box.onchange=()=>(box.checked?tick:untick)(item)\n"+
    "  // The first two recommended local models. Each of the others loads its weights only when it is ticked.")
  if(apiLLMChunker)s=replace(s,"(syntax?'rVSS syntax':'NL Direct')","(syntax?(manifest.apiChunker?'syntactic-chunk wires':'rVSS syntax'):'NL Direct')")
  if(chunkerWeights)s=replace(s,"set($('#shared'),'Every model here also uses the rVSS reader, '+megabytes(manifest.files['nlu/rvss.zip'].bytes)+'.')",
    "set($('#shared'),'Models that read syntax also use the rVSS reader, '+megabytes(manifest.files['nlu/rvss.zip'].bytes)+'; "+chunkerNames+" "+(chunkerModes.length>1?'use':'uses')+" syntacticChunker, '+megabytes(manifest.sizes['"+chunkerFile+"'])+'.')")
  return s
})
await update(join(comp,'compare.css'),s=>replace(s,
  '@media(max-width:800px){header{flex-wrap:wrap;gap:8px 14px}.local{flex-basis:100%}}',
  '@media(max-width:800px){\n'+
  '  header{flex-wrap:wrap;gap:8px 14px}\n'+
  '  .local{flex-basis:100%}\n'+
  '  main,header{width:100%;padding-inline:6px}\n'+
  '  #models{grid-template-columns:repeat(5,minmax(0,1fr));gap:4px}\n'+
  '  #models label{padding:6px 4px;gap:2px 3px;border-radius:8px;font-size:11px;line-height:1.15}\n'+
  '  #models input{width:13px;height:13px}\n'+
  '  #models label .detail{display:none}\n'+
  '  #models small{grid-column:1/-1;font-size:9.5px;line-height:1.1;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}\n'+
  '  form{padding:10px 12px}\n'+
  '  #panes{gap:8px}\n'+
  '  article{padding:12px 10px}\n'+
  '}'))
if(apiLLMChunker)await update(join(comp,'index.html'),s=>replace(s,'<option value="syntax">rVSS · syntax wires</option>','<option value="syntax">syntacticChunker · syntactic-chunk wires</option>'))
// Default engine is textVSA (owner, 28 December 2026); engines listed with textVSA first.
await update(join(docs,'settings.html'),s=>{
  const orderedEngines=['textVSA','wireVSS',...vectorNames.filter(m=>m!=='textVSA')]
  s=replace(s,'<option value="wireVSS">wireVSS</option>',orderedEngines.map(m=>'<option value="'+m+'">'+m+'</option>').join(''))
  s=replace(s,'<p id="local-sizes">wireVSS and toolVSS<span id="language-mention">','<p id="local-sizes">'+orderedEngines.join(', ')+' and toolVSS<span id="language-mention">')
  const tv=vectors.find(v=>v.mode==='textVSA')
  const otherVectors=vectors.filter(v=>v.mode!=='textVSA')
  const tvAuxNote=(smallTalkSpec||reasoningSpec)?' In Chat it delegates non-drawing turns to '+[reasoningSpec&&'reasoning',smallTalkSpec&&'smallTalk'].filter(Boolean).join(' and ')+(commonsenseSpec?' (with commonsense)':'')+'.':''
  const wireStart='<article><h4 id="wireVSS-name">wireVSS</h4>'
  if(tv){
    s=replace(s,wireStart,'<article><h4 id="textVSA-name">textVSA</h4><p class="size"><b id="textVSA-size"></b> · this browser</p>\n  <p>The default. '+tv.about+tvAuxNote+'</p></article>\n'+wireStart)
    s=replace(s,'<p>The default. A small learned model that reads the syntax of your message, the board, the profile and its own tool results. It chooses each tool, its arguments and when to stop.</p>',
      '<p>A small learned model that reads the syntax of your message, the board, the profile and its own tool results. It chooses each tool, its arguments and when to stop. Standalone comparison baseline: does not use the reasoning model, smallTalk or commonsense.</p>')
  }
  s=replace(s,'<article><h4 id="toolVSS-name">',otherVectors.map(v=>'<article><h4 id="'+v.mode+'-name">'+v.mode+'</h4><p class="size"><b id="'+v.mode+'-size"></b> · this browser</p>\n  <p>'+v.about+'</p></article>\n').join('')+'<article><h4 id="toolVSS-name">')
  const mb=bytes=>(bytes/1e6).toFixed(1)+' MB'
  const textVsaEntry=vectors.find(v=>v.mode==='textVSA')
  const chatDownloadParts=[
    ...(textVsaEntry?[['textVSA',textVsaEntry.data.length]]:[]),
    ...(chunkerWeights?[['syntacticChunker',chunkerWeights.length]]:[]),
    ...(smallTalkSpec?[['smallTalk',smallTalkWeights.length]]:[]),
    ...(reasoningSpec?[['reasoning',reasoningWeights.length]]:[]),
    ...(commonsenseSpec?[['commonsense',commonsenseBytes.length]]:[])
  ]
  const chatDownloadNote=chatDownloadParts.length>1
    ?' Initial chat download is '+mb(chatDownloadParts.reduce((n,[,b])=>n+b,0))+' ('+chatDownloadParts.map(([k,b])=>k+' '+mb(b)).join(' + ')+'), with no rVSS or brainVSS download.'
    :''
  const chunkerAuxNames=[smallTalkSpec&&'smallTalk',reasoningSpec&&'reasoning'].filter(Boolean).join(' and ')
  if(chunkerWeights)s=replace(s,'<article><h4>rVSS</h4>','<article><h4>syntacticChunker</h4><p class="size"><b id="chunker-size"></b> · this browser</p>\n  <p>Cuts a message into parts and writes syntactic-chunk wires for '+chunkerNames+(chunkerAuxNames?' and '+chunkerAuxNames:'')+', without downloading rVSS or brainVSS.'+chatDownloadNote+'</p></article>\n'+(smallTalkSpec?'<article><h4>smallTalk</h4><p class="size"><b id="smalltalk-size"></b> · this browser</p>\n  <p>A second small textVSA policy for conversation, sharing textVSA’s word table. Called by dialog-start and dialog-reply with textVSA for greetings, visitor facts and remarks when confident, recorded with origin smallTalk; it never chooses drawing edits and is off in Compare models and evaluations.</p></article>\n':'')+(reasoningSpec?'<article><h4>reasoning</h4><p class="size"><b id="reasoning-size"></b> · this browser</p>\n  <p>A separate small textVSA policy sharing textVSA’s word table for neuro-symbolic reasoning (tool.reason-*), identity lookups and confirmations, run ahead of smallTalk when textVSA delegates a non-drawing turn; recorded with origin reasoning and off in Compare models and evaluations.</p></article>\n':'')+(commonsenseSpec?'<article><h4>commonsense</h4><p class="size"><b id="commonsense-size"></b> · this browser</p>\n  <p>A compact gzip-compressed commonsense and taxonomic graph used by the reasoning engine in textVSA chat; verified by SHA-256 and not downloaded in Compare models or evaluations.</p></article>\n':'')+'<article><h4>rVSS</h4>')
  s=replace(s,'Syntax reader. It turns your message into syntax wires: who does what, and to what. The local models were trained on its wires.','Syntax reader used by wireVSS and toolVSS. It turns your message into syntax wires: who does what, and to what. Not downloaded for textVSA, toolLLM or apiLLM.')
  if(toolLLMChunker)s=replace(s,'The editor uses the syntax reader to verify values.','syntacticChunker cuts the message into parts and supplies the chunks for the tools; rVSS is not downloaded.')
  if(apiLLMChunker){
    s=replace(s,'A language model of OpenAI or Anthropic, with your own key. Select the engine apiLLM to open its settings. The same local tools carry out its calls.',
      'A language model of OpenAI or Anthropic, with your own key. Select the engine apiLLM to open its settings. syntacticChunker cuts the message into parts and supplies the chunks for the local tools; rVSS is not downloaded, and it runs standalone without the reasoning model, smallTalk or commonsense.')
    s=replace(s,'The model reads the wires that rVSS or brainVSS makes from your message. With apiLLM, the provider receives them in place of your sentence. They include words from your request.',
      'Local syntax engines read the wires that rVSS or brainVSS makes from your message. With apiLLM, choosing syntactic-chunk wires sends the wires of syntacticChunker in place of your sentence. They include words from your request.')
    s=replace(s,'Only for apiLLM. The provider receives your message as text. The syntax reader still supplies the allowed values for tool calls.',
      'Only for apiLLM. The provider receives your message as text. syntacticChunker still cuts long messages into parts and supplies the allowed values for tool calls; rVSS is not downloaded.')
  }
  s=replace(s,'A smaller learned model for the same chat and drawing. It reads the whole message at once.',
    'A smaller and faster learned model for the same chat and drawing. Standalone comparison baseline: does not use the reasoning model, smallTalk or commonsense.')
  s=replace(s,'A small language model, FunctionGemma 270M, modified for these tools. It reads your current message as text, with the saved facts and the drawing.',
    'A small language model, FunctionGemma 270M, modified for these tools. It reads your current message as text, with the saved facts and the drawing. Standalone comparison baseline: does not use the reasoning model, smallTalk or commonsense.')
  s=replace(s,'A message is split into parts and wireVSS chooses the calls for each part.','A message is split into parts and the engine chooses the calls for each part.')
  s=replace(s,'A learned model that splits a message into parts. Used by wireVSS.','A learned model that splits a message into parts. Used by '+(chunkerWeights?'wireVSS and toolVSS.':'every local engine.'))
  s=replace(s,'to identify a single existing object. Used by wireVSS.','to identify a single existing object. Used by every local engine.')
  s=replace(s,'The selected toolVSS or wireVSS also runs the experimental profile interview and scores the dimension of its question. With wireVSS, the profile tool adds','The selected engine also runs the experimental profile interview and scores the dimension of its question. The profile tool adds')
  return replace(s,'With wireVSS the call limit applies to each part of a message. With toolVSS a request that exceeds a limit changes nothing.','The call limit applies to each part of a message.')
})
await update(join(docs,'settings.mjs'),s=>{
  s=replace(s,"for(const name of ['toolVSS','wireVSS']){","for(const name of "+names(['toolVSS','wireVSS',...vectorNames])+"){")
  s=replace(s,
    "const direct=reader.querySelector('[value=\"direct\"]')\n"+
    "let localReader=preferences.reader,apiSyntax=!!preferences.apiSyntax\n"+
    "const readerName=()=>localReader==='brainvss'?'brainVSS':'rVSS'\n"+
    "function formats(){\n"+
    "  const external=mode.value==='apiLLM'\n"+
    "  if(external)reader.prepend(direct)\n"+
    "  else direct.remove()\n"+
    "  reader.value=external&&!apiSyntax?'direct':localReader\n"+
    "  const name=readerName()\n"+
    "  document.getElementById('reader-note').textContent=external\n"+
    "    ?apiSyntax?'The provider receives '+name+' wires, which include words from your request.':'The provider receives your message as text.'\n"+
    "    :mode.value==='toolLLM'?'The model reads text. '+name+' supplies the allowed values.'\n"+
    "    :name==='rVSS'?'The format used in training.':'The local models were trained on rVSS.'\n"+
    "  document.getElementById('local-sizes').hidden=external\n"+
    "}",
    "const direct=reader.querySelector('[value=\"direct\"]'),rvssOpt=reader.querySelector('[value=\"rvss\"]'),brainOpt=reader.querySelector('[value=\"brainvss\"]')\n"+
    "const readerRow=reader.closest('.setting')\n"+
    "const chunkerOpt=new Option('syntacticChunker · syntactic-chunk wires','chunker')\n"+
    "let localReader=preferences.reader,apiSyntax=!!preferences.apiSyntax\n"+
    "const readerName=()=>localReader==='brainvss'?'brainVSS':'rVSS'\n"+
    "function formats(){\n"+
    "  const external=mode.value==='apiLLM',apiChunk=external&&!!manifest.apiChunker\n"+
    "  const usesChunker=!external&&!!manifest.active?.[mode.value]?.joint?.syntacticChunker\n"+
    "  if(readerRow)readerRow.hidden=usesChunker\n"+
    "  if(apiChunk)reader.replaceChildren(direct,chunkerOpt)\n"+
    "  else reader.replaceChildren(...(external?[direct]:[]),rvssOpt,brainOpt)\n"+
    "  reader.value=apiChunk?(apiSyntax?'chunker':'direct'):external&&!apiSyntax?'direct':localReader\n"+
    "  const name=readerName()\n"+
    "  document.getElementById('reader-note').textContent=apiChunk\n"+
    "    ?apiSyntax?'The provider receives syntactic-chunk wires from syntacticChunker, which include words from your request; rVSS is not downloaded.':'The provider receives your message as text. syntacticChunker supplies the chunks and allowed values; rVSS is not downloaded.'\n"+
    "    :external?apiSyntax?'The provider receives '+name+' wires, which include words from your request.':'The provider receives your message as text.'\n"+
    "    :usesChunker?'This engine uses syntacticChunker instead of a syntax reader; rVSS is not downloaded.'\n"+
    "    :mode.value==='toolLLM'?'The model reads text. '+name+' supplies the allowed values.'\n"+
    "    :name==='rVSS'?'The format used in training.':'The local models were trained on rVSS.'\n"+
    "  document.getElementById('local-sizes').hidden=external\n"+
    "}")
  s=replace(s,
    "  limits.hidden=!webmeet.joint[mode.value]\n  formats()",
    "  const isToolLLM=mode.value==='toolLLM'\n  limits.hidden=!webmeet.joint[mode.value]\n  contextSize.closest('div').hidden=isToolLLM\n  document.getElementById('full-window').hidden=isToolLLM\n  setLimitsNote(isToolLLM)\n  formats()")
  s=replace(s,"  set('limits-note','Up to '+capacity+'. Larger contexts can be slow.')",
    "  setLimitsNote(mode.value==='toolLLM')")
  s=replace(s,"function describe(){",
    "function setLimitsNote(isToolLLM){const el=document.getElementById('limits-note');if(el)el.textContent=isToolLLM?'Max tool calls per part (up to '+capacity+').':'Up to '+capacity+'. Larger contexts can be slow.'}\nfunction describe(){")
  s=replace(s,"  if(reader.value!=='direct')localReader=reader.value","  if(reader.value!=='direct'&&reader.value!=='chunker')localReader=reader.value")
  const sizeLines=[
    ...(chunkerWeights?["  if(document.getElementById('chunker-size'))set('chunker-size',size(part('"+chunkerFile+"')))"]:[]),
    ...(smallTalkSpec?["  if(document.getElementById('smalltalk-size'))set('smalltalk-size',size(part('"+smallTalkSpec.file+"')))"]:[]),
    ...(reasoningSpec?["  if(document.getElementById('reasoning-size'))set('reasoning-size',size(part('"+reasoningSpec.file+"')))"]:[]),
    ...(commonsenseSpec?["  if(document.getElementById('commonsense-size'))set('commonsense-size',size(part('"+commonsenseSpec.file+"')))"]:[])
  ].join('\n')
  if(sizeLines)s=replace(s,"  for(const name of ['rvss','brainvss'])set(name+'-size',size(file('nlu/'+name+'.zip')))",
    sizeLines+"\n  for(const name of ['rvss','brainvss'])set(name+'-size',size(file('nlu/'+name+'.zip')))")
  return s
})
await update(join(docs,'chat-preferences.mjs'),s=>replace(s,"['toolVSS','wireVSS','toolLLM','apiLLM'].includes(preferences?.mode)",names(['toolVSS','wireVSS',...vectorNames,'toolLLM','apiLLM'])+".includes(preferences?.mode)"))
await update(join(docs,'profile.mjs'),s=>replace(s,"version==='"+prior.joint.version+"'","version==='"+release+"'"))
// What the pages say about the model.
const cutter=version.splitter.replace('.json','')
// The header of the chat names the active model by its version, not by the batch it was fitted on.
await update(join(docs,'chat.mjs'),s=>{
  s=replace(s,"const boardModes=['toolVSS','wireVSS','toolLLM']","const boardModes="+names(['toolVSS','wireVSS',...vectorNames,'toolLLM']))
  s=replace(s,"el('active-reader').textContent=directNL?'Direct':readerName\nif(directNL)el('active-reader').parentNode.dataset.tip='Direct text · '+readerName+' supplies values'",
    "const usesChunker=!!(external?manifest.apiChunker:active?.joint?.syntacticChunker)\nel('active-reader').textContent=directNL?'Direct':usesChunker?'syntacticChunker':readerName\nif(directNL)el('active-reader').parentNode.dataset.tip='Direct text · '+(usesChunker?'syntacticChunker':readerName)+' supplies values'\nelse if(usesChunker)el('active-reader').parentNode.dataset.tip=external?'syntacticChunker · sends syntactic-chunk wires':'syntacticChunker · cuts your message into parts and chunks'")
  s=replace(s,"turn.reader+' syntax'","(turn.reader==='syntacticChunker'?'syntacticChunker chunks':turn.reader+' syntax')")
  s=replace(s,"(language||directNL?'Executor evidence · ':'Input · ')+readerName",
    "(turn.reader==='syntacticChunker'?(directNL?'Executor evidence · syntacticChunker':'Input · syntacticChunker'):(language||directNL?'Executor evidence · ':'Input · ')+readerName)")
  s=replace(s,"'boundary92 · '","(turn.reader==='syntacticChunker'?'syntacticChunker · ':'"+cutter+" · ')")
  s=replace(s,"external?(directNL?'NL Direct · values from ':'SOP syntax · ')+readerName:readerName,manifest.versions[prefs.reader]",
    "external?(directNL?'NL Direct · values from '+(usesChunker?'syntacticChunker':readerName):usesChunker?'syntactic-chunk wires · syntacticChunker':'SOP syntax · '+readerName):usesChunker?'syntacticChunker':readerName,usesChunker?'chunker-i8':manifest.versions[prefs.reader]")
  return replace(s,"  el('active-profile').textContent=joint.version","  el('active-profile').textContent=joint.version==='"+release+"'?'"+shown+"':joint.version")
})
await update(join(docs,'guide.html'),s=>{
  s=replace(s,'Choose <a href="./?mode=toolVSS">toolVSS</a> or <a href="./?mode=wireVSS">wireVSS</a>. A syntax reader prepares your message.',
    'Choose <a href="./?mode=textVSA">textVSA</a>, <a href="./?mode=wireVSS">wireVSS</a> or <a href="./?mode=toolVSS">toolVSS</a>. syntacticChunker (for textVSA, toolLLM and apiLLM) or a syntax reader (for wireVSS and toolVSS) prepares your message.')
  s=replace(s,'New visitors start with wireVSS · repair112.','New visitors start with textVSA '+shown+'.')
  s=replace(s,'Choose toolVSS · joint100 in ','Choose wireVSS, toolVSS or toolLLM in ')
  s=replace(s,'At each step the model returns one SOP Lang tool wire or STOP as plain text.','At each step the model calls one of the tools that the local models have, or stops.')
  s=replace(s,'<p>wireVSS uses boundary92 to split a message into parts.',
    '<p>A deletion or a rename is refused, with the reason, where the request contradicts it: it asks to remove an arrow, says that the node stays, or gives no name. When a message names a node and nothing was done for it, the reply says so.</p>\n'+
    '<p>Profile scores are illustrative. wireVSS scores the dimension of the question it asked. The profile tool then adds scores of its own for dimensions that the words of the answer support and for dimensions that go together with the scored one. They are minimally trained and not validated.</p>\n'+
    '<p>Say a layout in your own words: “layout tree”, “arrange everything as a heart”, “put them in a spiral”. The editor knows 32 layouts, among them triangle, diamond, hexagon, heart, arc, wave, spiral, zigzag, stairs, pyramid, fan and sunflower. “Create 10 nodes” makes L1 to L10, and “Add nodes A1 to A5” makes the series. Every node and arrow shows a short id, such as n3 or a5, that you can say instead of its name: “make n3 red”, “label a5 as hot”. The ids button of the diagram hides them. The Layout menu of the diagram lists every layout. An arrow is removed by its ends or its id: “remove the arrow from Kiln to Crating”, “delete a5”.</p>\n'+
    '<p>Tell a story and the diagram draws it. “I’m Tomasz. I keep three beehives on the roof.” gives Tomasz, the beehives and the roof, with arrows named by the verbs. Say “stop drawing what I say” to switch that off and “draw what I say” to switch it back on, or untick Auto-draw in the bar of the diagram: then only clear drawing requests are drawn. “Connect them all” joins every node by the arrows its layout suggests, a ring closed and a row as a chain, and labels them E1, E2 and so on. A number of nodes may be said as a word: “give me nine nodes”.</p>\n'+
    '<p>wireVSS uses '+cutter+' to split a message into parts.')
  return s
})
await update(join(docs,'specifications.html'),s=>{
  const mb=bytes=>(bytes/1e6).toFixed(1)+' MB'
  const tv=vectors.find(v=>v.mode==='textVSA')
  const specParts=[
    ...(tv?[['textVSA',tv.data.length]]:[]),
    ...(chunkerWeights?[['syntacticChunker',chunkerWeights.length]]:[]),
    ...(smallTalkSpec?[['smallTalk',smallTalkWeights.length]]:[]),
    ...(reasoningSpec?[['reasoning',reasoningWeights.length]]:[]),
    ...(commonsenseSpec?[['commonsense',commonsenseBytes.length]]:[])
  ]
  const specDl=specParts.length>1?' Total initial chat download is '+mb(specParts.reduce((n,[,b])=>n+b,0))+' ('+specParts.map(([k,b])=>k+' '+mb(b)).join(' + ')+'), with zero rVSS or brainVSS download.':''
  s=replace(s,'Small talk is disabled.',
    'With textVSA in chat, dialog-start and dialog-reply may call '+(reasoningSpec?'reasoning (origin reasoning) and ':'')+'smallTalk (origin smallTalk), separate learned policies sharing textVSA’s word table'+(commonsenseSpec?', backed by commonsense.json.gz':'')+'; they stay off in Compare models and evaluations.'+specDl)
  const auxList=[smallTalkSpec&&'smallTalk',reasoningSpec&&'reasoning'].filter(Boolean)
  s=replace(s,'Settings lists wireVSS · repair112 and toolVSS · joint100.','Settings lists textVSA (default), wireVSS and toolVSS '+shown+(toolLLMChunker?', and toolLLM':'')+'. textVSA, toolLLM'+(apiLLMChunker?', apiLLM':'')+(auxList.length?' and '+auxList.join(' / '):'')+' use syntacticChunker without downloading rVSS or brainVSS.')
  s=replace(s,'Its menu contains the enabled modules and their extensions. The provider returns one SOP Lang tool wire or STOP as plain text at each step.',
    'It has the same tools as the local models. The provider calls one of them at each step, or stops.')
  s=replace(s,'The editor checks the same constraints as for local policies and commits the entire request together.',
    'The editor checks the same constraints as for local policies. A long message is carried out part by part, as with them.'+(apiLLMChunker?' syntacticChunker divides the message into parts and supplies the chunks and allowed values for the tools, or the syntactic-chunk wires when syntax input is selected; rVSS is not downloaded.':''))
  s=replace(s,'There is no chat transcript or provider-native function calling.','There is no chat transcript.')
  if(toolLLMChunker)s=replace(s,'It predicts the entire SOP program before execution, so it has to anticipate IDs created by earlier calls. The reader supplies evidence for the executor.',
    'It chooses one tool call at a time, seeing each tool result before the next call. syntacticChunker divides the message into parts and supplies the chunks and allowed values for the tools; rVSS is not downloaded.')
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
// Rebrand header/titles to "AI Agents without LLMs" and keep mobile header on one line.
for(const page of ['index.html','settings.html','guide.html','specifications.html']){
  await update(join(docs,page),s=>{
    if(page==='guide.html')s=replace(s,'<title>Trying WebMeet Support · WebMeet Support</title>','<title>Trying AI Agents without LLMs</title>')
    s=s.replaceAll('WebMeet Support','AI Agents without LLMs')
    assert(!s.includes('WebMeet Support'),'Leftover WebMeet Support in '+page)
    return s
  })
}
await update(join(docs,'chat.css'),s=>s+
  '\n.brand{white-space:nowrap}\n'+
  '@media(max-width:760px){header{padding:0 10px}nav{gap:10px}header a{font-size:.82rem}.brand{font-size:.92rem;gap:6px}}\n'+
  '@media(max-width:380px){.brand,.drawing header .brand{font-size:.84rem;gap:5px}nav,.drawing header nav{gap:8px}header a,.drawing header nav a{font-size:.78rem}}\n')
installDemoNav(docs,'Diagrams')
// board.mjs first: it names properties.mjs, and chat.mjs names board.mjs.
await refresh(docs,['board.mjs','chat-preferences.mjs','model-comparison/app.mjs','model-comparison/index.html','settings.mjs','settings.html',
  'session.mjs','worker.mjs','chat.mjs','index.html','guide.html','specifications.html'])
const files=await inventory(docs)
const retired=[oldDir,oldWorker,...[prior,priorTool].map(i=>'build/'+i.name+'.zip')]
const report={base,policy,pages,name:release,release:web.release,weights:sha256,toolWeights:toolSha,vectorWeights:Object.fromEntries(vectors.map(v=>[v.mode,v.sha])),execution:p.execution,folder,worker,retired,sources:ordered,before,files,digest:hash(JSON.stringify(files))}
await writeFile(join(stage,'stage.json'),show(report),{flag:'wx'})
console.log(web.release,report.digest,folder)
