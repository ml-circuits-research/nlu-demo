// pworker only. This process reads no goals, annotations or earlier predictions.
import assert from 'node:assert/strict'
import {readFile,open,mkdir,writeFile} from 'node:fs/promises'
import {basename} from 'node:path'
import {fileURLToPath} from 'node:url'
import {createHash} from 'node:crypto'
import {gunzipSync,gzipSync} from 'node:zlib'
import {loadCandidate} from '../../../../../../wireVM-webmeet/tools/simulation/load.mjs'
import {closeReader} from '../../../../../../wireVM-webmeet/tools/simulation/exchanges/reader.mjs'
import {sentences} from '../../../../../../wireVM-webmeet/models/common/training/translate.mjs'
import {start} from '../../../../../../wireVM-webmeet/wireVMTools/diagram/scene.mjs'
import {request} from '../../../../../../wireVM-webmeet/wireVMTools/common/inference.mjs'
import {activeMemory,openState} from '../../../../../../wireVM-webmeet/wireVMTools/common/state.mjs'

const [mode,run]=process.argv.slice(2)
const pin={toolVSS:'bf74c23c1c91b728e6c2993be480e27ddead462e8b97ce7c92c9b68697193802',
  wireVSS:'289732bff3184afa6ce59aec1cecc0e6061fbe1849aeff4b72cb6d12b6bc11ce'}
assert(Object.hasOwn(pin,mode))
assert(run&&basename(run)===run&&!run.includes('.')&&encodeURIComponent(run)===run)
const sha=x=>createHash('sha256').update(x).digest('hex')
const digest=x=>sha(JSON.stringify(x))
const archive=mode+'-transfer33-order32-731.zip'
const source=fileURLToPath(new URL('../../../../../../wireVM-webmeet/runs/transfer33/'+archive,import.meta.url))
assert.equal(sha(await readFile(source)),pin[mode])
const cases=new URL('../../../cases/context/invariance35/',import.meta.url)
const folder=new URL('../../../results/context/invariance35/'+run+'/'+mode+'/',import.meta.url)
const data=await readFile(new URL('inputs.jsonl.gz',cases))
assert.equal(sha(data),'2ff6634da6ce07fcdc6a6483fc3591f795dee0ade4c77da1867902bfe8da9339')
const examples=gunzipSync(data).toString().trimEnd().split('\n').map(JSON.parse)
assert.equal(examples.length,1700)
await mkdir(folder,{recursive:true})
const raw=await open(new URL('observed.jsonl.gz',folder),'wx')
const save=x=>raw.writeFile(gzipSync(JSON.stringify(x)+'\n'))
let trace=[]
const {model,runtime}=await loadCandidate(mode,source,undefined,x=>trace.push(x),{reusePrefix:false})
const config=runtime.lib.config
assert.equal(config.dataset,'5918b9133db8b286962ed6fdee5557ee3858254fc746c74ecd124906d144f6a4')
assert.equal(mode,model.mode)
const contract={ink:runtime.host.ink,book:{scale:runtime.host.book.scale,shape:runtime.host.book.shape}}
const header={mode,archive,condition:'input1',weights:pin[mode],menu:config.dataset,
  script:sha(await readFile(import.meta.filename)),inputs:sha(data),contract}
const empty=digest(runtime.interview.snapshot())
const memory=state=>digest(activeMemory({current:openState(runtime.host,state)}))
const started=Date.now()
let count=0
try{
  await save(header)
  for(const {id,arm,say,syntax,scene} of examples){
    const before=digest(scene)
    const input=sentences(syntax)
    const state=start(scene)
    const {enc}=request(runtime,state,input)
    assert.equal(enc.context.condition,'input1')
    const initial=digest({handles:enc.handles,types:enc.types,features:enc.features,currentValues:enc.currentValues})
    trace=[]
    const begin=performance.now()
    const result=await model.run(runtime,state,input)
    const ms=Math.round((performance.now()-begin)*1000)/1000
    const votes=trace.map(({logits,scores})=>{
      const op=logits.indexOf(Math.max(...logits))
      return {type:config.ops[op],missing:scores.map((slots,i)=>Object.keys(slots).length?null:
        config.slots[op][i]).filter(Boolean)}
    })
    assert.equal(digest(scene),before)
    assert.equal(votes.length,result.decisions)
    assert.deepEqual(result.calls.map(c=>c.type),votes.slice(0,result.calls.length).map(v=>v.type))
    assert(result.decisions>0)
    if(result.error)assert.equal(result.session,state)
    else assert.equal(votes.at(-1).type,null)
    const row={id,arm,invoked:true,mode,before,say,syntax:sha(syntax),initial,ms,
      decisions:result.decisions,calls:result.calls,votes,observations:digest(result.observations),
      error:result.error??null,reply:result.presentation?.text??null,response:result.response,
      scene:result.session.scene,after:digest(result.session.scene),focus:result.session.focus,
      pending:!!result.session.pending,memoryChanged:memory(result.session)!==memory(state),
      profileChanged:digest(result.session.interviewView??runtime.interview.snapshot())!==empty}
    await save(row)
    count++
    if(count%100===0)console.log(mode,count,id,arm)
  }
  assert.equal(sha(await readFile(source)),pin[mode])
  const log=sha(await readFile(new URL('observed.jsonl.gz',folder)))
  await writeFile(new URL('done.json',folder),JSON.stringify({mode,weights:pin[mode],
    count,ms:Date.now()-started,log})+'\n',{flag:'wx'})
}finally{await raw.close();await runtime.lib.close();await closeReader()}
