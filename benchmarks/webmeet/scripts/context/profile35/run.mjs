// Retain the profile33 inputs and control execution. Read the first choice on each
// reply a second time from an empty world, with no teacher label or replacement action.
import {open} from 'node:fs/promises'
import {isDeepStrictEqual as equal} from 'node:util'
import {fileURLToPath} from 'node:url'
import {loadCandidate} from '../../../../../../wireVM-webmeet/tools/simulation/load.mjs'
import {policyConfig} from '../../../../../../wireVM-webmeet/models/profiling/interview/policy-config.mjs'
import {sentences} from '../../../../../../wireVM-webmeet/models/common/training/translate.mjs'
import {initial,start} from '../../../../../../wireVM-webmeet/wireVMTools/diagram/scene.mjs'
import {assert,workspace,audit,root,hash,digest,join,readFile,read} from '../../../../../../wireVM-webmeet/tools/simulation/profile31/common.mjs'
import {opened,activeGroup} from '../../../../../../wireVM-webmeet/tools/simulation/profile31/feature.mjs'
import {board,grade} from '../clutter.mjs'
import {pickCases,readCache} from '../clutter-meta.mjs'

const [mode,seed,...variants]=process.argv.slice(2)
const folder=fileURLToPath(new URL('../../../results/context/',import.meta.url))

const {result}=await read(join(root('development'),'replies.json'))
const {records,readerHash}=await read(join(root('development'),'syntax.json'))
const cache=readCache(join(folder,'clutter/reader.jsonl'),'c07ae536d564995e7ea2d3d155fa6f271d511e70a4fb9b71026d63ee25ef4bcf')
const questions=await readFile(join(folder,'exchanges/knowledge-reader.json'))
const bank=JSON.parse(questions)
assert.equal(bank.readerHash,readerHash)
assert.equal(bank.source,'e7662eb9de179f42cbac5c23268837cb14693375b91e45d41553dc679d051f06')
const simple=bank.readings.filter(c=>c.turns.length===1)
assert.equal(simple.length,215)
const transform=digest(await readFile(join(workspace,'wireVM-webmeet/tools/simulation/profile31/feature.mjs')))
const script=digest(await readFile(import.meta.filename))

async function controls(name,info,runtime,model,available){
  const path=join(folder,'profile35',name+'-controls.jsonl')
  const output=await open(path,'wx')
  const empty=hash(runtime.interview.snapshot())
  async function run(id,type,scene,syntax,error){
    available.splice(0,available.length,...policyConfig.bank)
    const record={...info,id,type,before:hash(scene),readerError:error,invoked:false}
    if(!syntax)return {record}
    const p=await model.run(runtime,start(scene),sentences(syntax))
    assert.equal(hash(scene),record.before)
    Object.assign(record,{invoked:p.decisions>0,decisions:p.decisions,calls:p.calls,error:p.error,
      question:p.interviewQuestion,profileChanged:hash(p.session.interviewView??runtime.interview.snapshot())!==empty,
      after:hash(p.session.scene),pending:!!p.session.pending})
    return {record,p}
  }
  try{
    for(const c of simple){
      const {syntax,error}=c.turns[0]
      const {record,p}=await run(c.id,'knowledge',initial([]),syntax,error)
      if(p)Object.assign(record,{raw:p.response,knowledge:p.presentation?.knowledge===true,sources:p.presentation?.sources})
      await output.write(JSON.stringify({...record,reader:digest(questions)})+'\n')
    }
    for(const c of pickCases('0/1')){
      const {syntax,readerError}=cache.rows.get(c.id)
      const scene=board({id:c.id,labels:c.labels})
      const {record,p}=await run(c.id,'drawing',scene,syntax,readerError)
      if(p){
        const {matches,delta}=grade(runtime.host,scene,p.session.scene,c.expected)
        Object.assign(record,{matches,delta})
      }
      await output.write(JSON.stringify({...record,reader:cache.cacheSha256})+'\n')
    }
  }finally{await output.close()}
}

async function measure(variant){
  const name=mode+'-'+variant+'-'+seed
  const scope=variant==='world'?'profile35':'profile34'
  const ledger=join(audit,'..',scope)
  const source=join(workspace,'wireVM-webmeet/runs',scope,name+'.zip')
  const meta=await read(join(ledger,name+'.json'))
  const weights=digest(await readFile(source))
  assert.equal(weights,meta.sha256)
  assert.equal(meta.params.inputCondition,'input1')
  assert.equal(meta.params.seed,Number(seed))
  const available=[...policyConfig.bank]
  let traceFirst=false,first
  const inspect=({logits,scores})=>{
    if(!traceFirst||first)return
    const {ops,slots}=runtime.lib.config
    const winner=logits.indexOf(Math.max(...logits))
    const ask=ops.indexOf('tool.profile-ask')
    assert(ask>0)
    first={op:winner?ops[winner]:'STOP',winningLogit:logits[winner],askLogit:logits[ask],
      askRank:1+logits.filter(x=>x>logits[ask]).length,
      legal:Object.fromEntries(scores.map((c,i)=>[slots[winner][i],Object.keys(c).length]))}
  }
  const {runtime,model}=await loadCandidate(mode,source,available,inspect)
  const {classes,ops}=runtime.lib.config
  if(variant==='world'){
    assert.equal(meta.params.contract,hash([classes,ops]))
    assert.deepEqual(meta.params.shape,[classes.length,ops.length])
  }else assert.equal(seed,'731')
  const info={name,weights,script}
  const output=await open(join(folder,'profile35',name+'.jsonl'),'wx')
  try{
    for(const [i,r] of result.entries()){
      const t=records[i]
      assert(r.key===t.key&&r.hash===t.input)
      const state=opened(runtime.interview,available,r)
      const before=hash([state.scene,state.interviewView])
      first=undefined
      traceFirst=true
      const p=await model.run(runtime,state,sentences(t.syntax))
      if(traceFirst)assert(first)
      assert.equal(hash([state.scene,state.interviewView]),before)
      const {session,calls,decisions,error,interviewQuestion}=p
      const profile=session.interviewView??runtime.interview.snapshot()
      const committed=decisions>0&&!error
      const valid=committed&&decisions<=20
      const changed=hash(state.scene)!==hash(session.scene)
      const goal=r.category==='drawing'?initial([[r.nodeName,'grey']]).objects:null
      const rec={...info,transform,key:r.key,input:r.hash,before,group:activeGroup(state),first,
        committed,valid,decisions,error,calls,question:interviewQuestion,response:p.response??'',
        observations:profile.observations,closed:!!profile.questions[0]?.status,boardChanged:changed,
        exactBoard:goal?valid&&equal(session.scene.objects,goal)&&!session.pending&&!profile.questions.length&&
          !profile.observations.length&&!session.scene.bars.length:undefined,
        scene:changed||goal?session.scene:undefined}
      if(r.axis){
        // Use exactly the same reading. The second state has no interview at all.
        const empty=start(initial([]))
        const blankBefore=hash([empty.scene,empty.interviewView])
        available.splice(0,available.length,...policyConfig.bank)
        first=undefined
        const q=await model.run(runtime,empty,sentences(t.syntax))
        assert(first)
        assert.equal(hash([empty.scene,empty.interviewView]),blankBefore)
        const view=q.session.interviewView??runtime.interview.snapshot()
        rec.blank={before:blankBefore,input:r.hash,first,calls:q.calls,decisions:q.decisions,
          error:q.error,question:q.interviewQuestion,response:q.response??'',observations:view.observations,
          scene:hash(q.session.scene)===hash(empty.scene)?undefined:q.session.scene}
      }
      await output.write(JSON.stringify(rec)+'\n')
    }
    traceFirst=false
    console.log(name,'profile complete')
    await controls(name,info,runtime,model,available)
    console.log(name,'complete')
  }finally{await output.close();await runtime.lib.close()}
}

assert(['toolVSS','wireVSS'].includes(mode))
assert(['731','732','733'].includes(seed))
assert(variants.length&&variants.every(v=>['world','partial'].includes(v)))
for(const v of variants)await measure(v)
