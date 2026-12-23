// Run from a checkout with all four sibling repos and the pinned portable JS.
// This command has no publish mode. It cannot write to the source site.
import assert from 'node:assert/strict'
import {spawn} from 'node:child_process'
import {once} from 'node:events'
import {existsSync} from 'node:fs'
import {copyFile,mkdir,mkdtemp,readFile,rename,writeFile} from 'node:fs/promises'
import {dirname,join} from 'node:path'
import {pipeline} from 'node:stream/promises'
import {orderedBuild} from '../benchmarks/webmeet/scripts/context/ordered-build.mjs'
import {hash,json,prepare,readModule,root} from './staging99/inputs.mjs'
import {inventory,verify,releaseHash} from './staging99/verify.mjs'

const baseline='801f8b86c4969fb7dc07d95fa33271778206abb2' // nlu-demo 015fc3e8:docs
const runs=join(root,'wireVM-webmeet/runs/review')
const checking=process.argv[2]==='--verify'
const [slug='staged99',...unexpected]=process.argv.slice(checking?3:2)
assert(/^staged99(?:-[a-z0-9]+)*$/.test(slug)&&!unexpected.length,
  'Use node scripts/stage-blend86.mjs [--verify] [staged99-<suffix>]')
const destination=join(runs,slug)
const text=path=>readFile(path,'utf8')
const stringify=value=>JSON.stringify(value,null,2)+'\n'
const declaration=value=>'export default '+stringify(value)
const short=async path=>hash(await readFile(path)).slice(0,16)
const fresh=(file,data)=>writeFile(file,data,{flag:'wx'})
function replace(body,old,next){
  assert.equal(body.split(old).length,2,'Unexpected Pages interface for '+old)
  return body.replace(old,()=>next)
}
// Regenerate the exact frozen host from history even after a Pages release.
// This also prevents a local, untracked file from entering the candidate.
async function extract(directory){
  const git=spawn('git',['-C',join(root,'nlu-demo'),'archive','--format=tar','--prefix=docs/',baseline],{stdio:['ignore','pipe','inherit']})
  // Consume the padding through EOF so the writer can verify its exit code.
  const tar=spawn('tar',['-x','-i','-f','-','-C',directory],{stdio:['pipe','ignore','inherit']})
  const [[from],[to]]=await Promise.all([once(git,'close'),once(tar,'close'),pipeline(git.stdout,tar.stdin)])
  assert.equal(from,0,'A complete nlu-demo clone with 015fc3e8:docs is required')
  assert.equal(to,0,'Could not extract the Pages host')
}

// Follow the same file digest convention as refresh-ui.mjs, in the isolated
// output only. Every changed client dependency must precede its importer.
async function refresh(directory,files){
  for(const file of files){
    const target=join(directory,file)
    let body=await text(target)
    const refs=body.matchAll(/['"]((?:\.\.?\/)[\w./-]+\.(?:mjs|css))\?v=([a-f0-9]+)['"]/g)
    for(const [,ref,version] of refs){
      const next=await short(join(dirname(target),ref))
      body=body.replaceAll(ref+'?v='+version,ref+'?v='+next)
    }
    if(file==='chat.mjs')body=body.replace(/href\+'\?v=[a-f0-9]+'/, "href+'?v="+await short(join(directory,'settings.html'))+"'")
    await writeFile(target,body)
  }
}

async function isolate(docs,host,inputs){
  const {item,key,assets,modules,loader}=inputs
  const comparison=join(docs,'model-comparison')
  const folder='wire-'+key
  const target=join(comparison,folder),studio=join(target,'model-comparison')
  await mkdir(target)
  for(const name of ['session.mjs','build/nlu/soplang-nlu.mjs','build/nlu/soplang-nlu-assets.zip',
    'model-comparison/studio.mjs','model-comparison/committed-replies.mjs','model-comparison/reset-consent.mjs']){
    await mkdir(dirname(join(target,name)),{recursive:true})
    await copyFile(join(docs,name),join(target,name))
  }
  const ordered=await orderedBuild({root,target,hash,release:host,params:item.joint})
  const manifest={release:key,active:{wireVSS:item},files:ordered.manifest.files,assets}
  await fresh(join(target,'build/manifest.mjs'),declaration(manifest))
  await fresh(join(studio,'loader.mjs'),loader)
  for(const [name,bytes] of modules){
    const file=join(studio,name)
    await mkdir(dirname(file),{recursive:true})
    await fresh(file,bytes)
  }
  const session=join(target,'session.mjs')
  let code=await text(session)
  code=replace(code,"new URL('./build/'+name,", "new URL('../../build/'+name,")
  code=replace(code,"import('./build/spell/", "import('../../build/spell/")
  code=replace(code,"const external=mode==='apiLLM'", "if(mode!=='wireVSS')throw Error('Select wireVSS')\n  const external=false")
  await writeFile(session,code)
  await refresh(target,['model-comparison/studio.mjs','session.mjs'])
  const main=join(docs,'session.mjs')
  const route="if(mode==='wireVSS'){\n"+
    "    const candidate=await import('./model-comparison/"+folder+"/session.mjs?v="+await short(session)+"')\n"+
    "    return candidate.createSession(reader,spelling,stage,mode,api,limits)\n  }\n  "
  await writeFile(main,replace(await text(main),"const external=mode==='apiLLM'",route+"const external=mode==='apiLLM'"))

  // The comparison worker has its own reader, reset consent and renderer.
  // Keep its base URL unchanged so the signed asset registry stays shared.
  const old=join(comparison,'worker.mjs'),worker='worker-'+key+'.mjs'
  let body=await text(old)
  body=body.replaceAll("from './wireVMTools/","from './"+folder+"/model-comparison/wireVMTools/")
  body=replace(body,"from './loader.mjs?", "from './"+folder+"/model-comparison/loader.mjs?")
  body=replace(body,"from './build/nlu/soplang-nlu.mjs'","from './"+folder+"/build/nlu/soplang-nlu.mjs?v="+item.joint.reader.bundle.slice(0,16)+"'")
  body=replace(body,'strategy:nlu.rvss,readings:1','strategy:nlu.rvss,readings:1,includeSourceOrder:true')
  body=replace(body,'reading(nlu.parseCircuit,syntax.candidates[0].sop)',
    'reading(nlu.parseCircuit,syntax.candidates[0].sop,syntax.candidates[0].sourceOrder)')
  body=replace(body,'const presented=committedReplies(','const presented=result.circuits?result.presentation:committedReplies(')
  body=replace(body,'apiLines:result.apiLines,events:', 'receipts:result.receipts,circuits:result.circuits,apiLines:result.apiLines,events:')
  await fresh(join(comparison,worker),body)
  await refresh(comparison,[worker])
  const app=join(comparison,'app.mjs')
  const selection="selected==='"+item.name+"'?'./"+worker+'?v='+await short(join(comparison,worker))+"':"
  let ui=replace(await text(app),"new Worker('./worker.mjs?", "new Worker("+selection+"'./worker.mjs?")
  ui=replace(ui,"const digest=external?", "if(data.receipts?.length)block(detail,'pre',JSON.stringify(data.receipts,null,2))\n      const digest=external?")
  await writeFile(app,ui)
  return {folder,worker,ordered:{session:ordered.session,studio:ordered.studio}}
}

async function describe(docs){
  async function edit(path,original,replacement){
    const file=join(docs,path)
    await writeFile(file,replace(await text(file),original,replacement))
  }
  await edit('settings.html','value="wireVSS">wireVSS<','value="wireVSS">wireVSS · blend86 · boundary92<')
  await edit('settings.html','id="toolVSS-size"></span>, default), wireVSS (<span id="wireVSS-size"></span>)',
    'id="toolVSS-size"></span>), wireVSS (<span id="wireVSS-size"></span>, default)')
  const choice='model-comparison/initial-mode.mjs'
  await fresh(join(docs,choice),declaration('wireVSS'))
  await edit('chat-preferences.mjs',"mode: 'toolVSS'","mode: initialMode")
  const preferences=join(docs,'chat-preferences.mjs')
  await writeFile(preferences,"import initialMode from './"+choice+"?v="+await short(join(docs,choice))+"'\n"+await text(preferences))
  await edit('model-comparison/app.mjs',"from '../chat-preferences.mjs'",
    "from '../chat-preferences.mjs?v="+await short(preferences)+"'")
  const settings=await text(join(docs,'settings.mjs'))
  const note=settings.split('\n').find(line=>line.startsWith("document.getElementById('limits-note').textContent="))
  assert(note)
  await edit('settings.mjs',note,'')
  await edit('settings.mjs','function describe(){',
    "function describe(){\n  if(mode.value==='wireVSS'){\n"+
    "    document.getElementById('limits-note').textContent='blend86 uses the learned boundary92 model to split requests. wireVSS chooses the calls for each part. Diagram tools can refine name, property, arrow, size and lookup hints. The board, profile, conversation, input and results share up to '+capacity+' positions. Earlier parts can succeed even if a later part fails.'\n"+
    "  }else{\n    "+note+"\n  }")
  await edit('profile.mjs',"'Experimental · See the development results'",
    "version==='blend86'?'Historical joint100 results':'Experimental · See the development results'")
  await edit('chat.mjs',"  if(turn.apiLines)details.append(",
    "  if(turn.circuits?.length)details.append(node('h3','boundary92 · '+turn.circuits.length+' parts'),node('pre',JSON.stringify(turn.circuits.map(({index,decisions,error,partial,interrupted})=>({index,decisions,error,partial,interrupted})),null,2)))\n"+
    "  if(turn.receipts?.length)details.append(node('h3','Tool hints and resolutions'),node('pre',JSON.stringify(turn.receipts,null,2)))\n"+
    "  if(turn.apiLines)details.append(")
  await edit('chat.mjs','      ...(t.apiLines??[]),',
    "      ...(t.apiLines??[]),\n      ...(t.receipts??[]).map(value=>'Tool receipt · '+JSON.stringify(value)),")
}

async function build(staging){
  await extract(staging)
  const docs=join(staging,'docs'),comparison=join(docs,'model-comparison')
  const before=await inventory(docs)
  const web=await json(join(comparison,'webmeet.json'))
  const ui=await readModule(join(comparison,'webmeet.mjs'))
  const catalog=await json(join(comparison,'manifest.json'))
  const host=await readModule(join(docs,'build/manifest.mjs'))
  assert.equal(web.release,'38457fc001ec3ad0')
  assert.equal(releaseHash(web.files),web.release)
  assert.deepEqual(host.active,web.active)
  const inputs=await prepare({...catalog,root:comparison},host)
  const {item,sources}=inputs
  const previous=host.active.wireVSS
  const isolated=await isolate(docs,host,inputs)
  await describe(docs)
  web.files['initial-mode.mjs']=hash(await readFile(join(comparison,'initial-mode.mjs')))
  for(const [file,data] of Object.entries(inputs.additions)){
    await fresh(join(comparison,'build',file),data)
    catalog.files[file]=web.files['build/'+file]=hash(data)
  }
  for(const [file,digest] of Object.entries(await inventory(join(comparison,isolated.folder))))
    web.files[isolated.folder+'/'+file]=digest
  web.files[isolated.worker]=hash(await readFile(join(comparison,isolated.worker)))
  web.active.wireVSS=item
  web.joint.wireVSS={version:item.joint.version,sha256:item.sha256,bytes:item.bytes,positions:item.joint.positions,
    partition:item.joint.partition.name,parameterRules:item.joint.parameterRules,inputCondition:item.joint.inputCondition}
  ui.joint=web.joint
  ui.build=web.release=releaseHash(web.files)
  await writeFile(join(comparison,'webmeet.mjs'),declaration(ui))
  web.files['webmeet.mjs']=hash(declaration(ui))
  catalog.items=Object.values(web.active)
  catalog.main.wireVSS=item.name
  await writeFile(join(comparison,'manifest.json'),stringify(catalog))
  await writeFile(join(comparison,'webmeet.json'),stringify(web))
  await writeFile(join(docs,'build/manifest.mjs'),declaration({...host,active:web.active,release:web.release}))
  await refresh(docs,['model-comparison/app.mjs','model-comparison/index.html','settings.mjs','settings.html',
    'session.mjs','worker.mjs','chat.mjs','index.html','guide.html'])
  const files=await inventory(docs)
  const report={baseline,previous,release:web.release,selected:web.active,isolated,sources,
    changed:Object.keys(before).filter(f=>before[f]!==files[f]),before,files,digest:hash(JSON.stringify(files))}
  await fresh(join(staging,'stage.json'),stringify(report))
  return verify(staging,baseline)
}

if(checking){
  console.log(JSON.stringify(await verify(destination,baseline)))
}else{
  assert(!existsSync(destination),'Choose a fresh stage name')
  await mkdir(runs,{recursive:true})
  const staging=await mkdtemp(join(runs,'preparing99-'))
  try{
    const result=await build(staging)
    assert(!existsSync(destination),'Stage name already in use')
    await rename(staging,destination)
    console.log(JSON.stringify({destination,...result}))
  }catch(error){
    console.error('Unpublished work directory',staging)
    throw error
  }
}
