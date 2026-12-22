// Development only. No labels inside the feature constructor or the learned policy.
import assert from 'node:assert/strict'
import {readFile,open,mkdir} from 'node:fs/promises'
import {dirname,join} from 'node:path'
import {fileURLToPath} from 'node:url'
import {board,grade} from '../clutter.mjs'
import {sha,digest,fixtures,pickCases,pickConditions,readCache} from '../clutter-meta.mjs'
import {loadCandidate} from '../../../../../../wireVM-webmeet/tools/simulation/load.mjs'
import {closeReader,readerHash} from '../../../../../../wireVM-webmeet/tools/simulation/exchanges/reader.mjs'
import {sentences} from '../../../../../../wireVM-webmeet/models/common/training/translate.mjs'
import {start,initial} from '../../../../../../wireVM-webmeet/wireVMTools/diagram/scene.mjs'
import {request} from '../../../../../../wireVM-webmeet/wireVMTools/common/inference.mjs'

const [mode,archive,task,file]=process.argv.slice(2)
const weights=sha(await readFile(archive))
const meta=JSON.parse(await readFile(archive.slice(0,-4)+'.json'))
assert.equal(meta.sha256,weights)
assert.equal(meta.mode,mode)
const condition=meta.params.inputCondition
const controlled=condition==='input2'||condition==='input3'
assert.equal(meta.params.outputAddresses==='ordinal-v1',controlled)
const output=fileURLToPath(new URL('../../../results/context/',import.meta.url))
const cache=readCache(join(output,'clutter/reader.jsonl'),'c07ae536d564995e7ea2d3d155fa6f271d511e70a4fb9b71026d63ee25ef4bcf')
const trace=()=>{}
const {runtime,model}=await loadCandidate(mode,archive,undefined,task==='check'?trace:undefined,{reusePrefix:false})
assert.equal(runtime.lib.config.dataset,meta.params.menu)
const script=sha(await readFile(import.meta.filename))
const info={mode,condition,weights,script}
await mkdir(dirname(file),{recursive:true})
const log=await open(file,'wx')
const save=row=>log.writeFile(JSON.stringify({...info,...row})+'\n')
async function verify(){
  // Same current reading and no history. Vary world size and attributes.
  const first=cache.rows.values().next().value
  const inputs=sentences(first.syntax)
  const rows=[]
  for(const labels of [[],[['First','blue']],[['First','red'],['Second','green']],[['Zed','teal'],['X','blue']]]){
    const tx=request(runtime,start(initial(labels)),inputs)
    let vector,operation
    trace.snapshot=x=>{vector=sha(Buffer.from(x.buffer,x.byteOffset,x.byteLength))}
    trace.inspect=undefined
    const decide=model.begin()
    let error
    try{operation=decide(tx.enc)?.type??'STOP'}catch(e){error=e.message}
    assert(vector)
    rows.push({labels,vector,operation,error,context:tx.enc.context})
  }
  const equal=new Set(rows.map(r=>r.vector)).size===1
  await save({rows,equal})
  assert.equal(equal,controlled)
}
async function diagram(){
  const [size]=pickConditions('short')
  for(const c of pickCases('0/1')){
    const input=cache.rows.get(c.id)
    const scene=board({id:c.id,labels:c.labels},size)
    const before=digest(scene)
    const row={...fixtures,cache:cache.cacheSha256,id:c.id,group:c.group,syntax:input.syntaxSha256,before,
      invoked:false,error:input.readerError,decisions:0,calls:[],accepted:false,effect:false,pass:false}
    if(!input.readerError){
      const reading=sentences(input.syntax)
      const r=await model.run(runtime,start(scene),reading)
      assert.equal(before,digest(scene))
      const {matches,delta}=grade(runtime.host,scene,r.session.scene,c.expected)
      const profileChanged=digest(r.session.interviewView??runtime.interview.snapshot())!==digest(runtime.interview.snapshot())
      const pending=!!r.session.pending
      const effect=!r.error&&matches
      Object.assign(row,{invoked:r.decisions>0,error:r.error??null,calls:r.calls,decisions:r.decisions,delta,
        accepted:!r.error,after:digest(r.session.scene),profileChanged,pending,effect,
        pass:effect&&!profileChanged&&!pending&&r.decisions<=20})
    }
    await save(row)
  }
}
async function knowledge(){
  const b=await readFile(join(output,'exchanges/knowledge-reader.json'))
  const data=JSON.parse(b)
  assert.equal(data.readerHash,readerHash)
  assert.equal(data.source,'e7662eb9de179f42cbac5c23268837cb14693375b91e45d41553dc679d051f06')
  const initialProfile=digest(runtime.interview.snapshot())
  for(const c of data.readings){
    const turns=[]
    let state=start(initial([]))
    const scene=digest(state.scene)
    for(const {say,error,syntax} of c.turns){
      if(!syntax){turns.push({say,invoked:false,status:'refused',error});continue}
      const r=await model.run(runtime,state,sentences(syntax))
      if(r.error)assert.equal(r.session,state)
      state=r.session
      const p=r.presentation
      turns.push({say,status:r.error?'refused':'accepted',invoked:r.decisions>0,error:r.error??null,calls:r.calls,
        decisions:r.decisions,raw:r.response??null,text:p?.text,knowledge:p?.knowledge===true,sources:p?.sources,
        profileChanged:digest(state.interviewView??runtime.interview.snapshot())!==initialProfile,
        boardChanged:scene!==digest(state.scene),assistantSyntax:r.replySyntax})
    }
    await save({id:c.id,fixture:null,session:script,reader:sha(b),casesSha256:data.source,turns})
  }
}
try{
  await ({diagram,knowledge,check:verify})[task]()
  assert.equal(sha(await readFile(archive)),weights)
  console.log(mode,condition,task,weights)
}finally{
  await log.close()
  await runtime.lib.close()
  await closeReader()
}
