// Visible diagnostic only. Both modes that run models must be submitted to pworker.
import assert from 'node:assert/strict'
import {createHash} from 'node:crypto'
import {open,readFile,mkdir} from 'node:fs/promises'
import {resolve,dirname} from 'node:path'
import release from '../../../../docs/build/manifest.mjs'
import {sentences} from '../../../../../wireVM-webmeet/models/common/training/translate.mjs'
import {policyConfig} from '../../../../../wireVM-webmeet/models/profiling/interview/policy-config.mjs'
import {interviewTools} from '../../../../../wireVM-webmeet/wireVMTools/profiling/interview.mjs'
import {start,initial} from '../../../../../wireVM-webmeet/wireVMTools/diagram/scene.mjs'
import {loadCandidate} from '../../../../../wireVM-webmeet/tools/simulation/load.mjs'

const sha=bytes=>createHash('sha256').update(bytes).digest('hex')
const parse=bytes=>bytes.toString().trimEnd().split('\n').map(JSON.parse)
const source=await readFile(new URL('../../cases/context/lengths/paired.jsonl',import.meta.url))
const casesSha256=sha(source)
assert.equal(casesSha256,'37c7dde241be134dbcab89533cdb42b803b9f229e84a49ffab743d94e3cb86e2')
const cases=parse(source)
const bank=new Map(policyConfig.bank.map(q=>[q.id,q]))
assert.deepEqual(new Set(cases.map(c=>c.axis+c.direction)),new Set([...bank.keys()].flatMap(axis=>[axis+'-1',axis+'1'])))
assert.equal(new Set(cases.map(c=>c.id)).size,108)
const trials=cases.flatMap(({id,axis,direction,question,short,long})=>{
  assert.equal(bank.get(axis).question,question)
  return [{kind:'short',text:short},{kind:'long',text:long}].map(({kind,text})=>({
    id,kind,text,axis,direction,input:sha(text),words:text.trim().split(/\s+/u).length}))
})
assert.equal(new Set(trials.map(t=>t.input)).size,216)
const folder=new URL('../../results/context/lengths/pairs/',import.meta.url)
const path=new URL('readings.jsonl',folder)
const site=new URL('../../../../docs/build/nlu/',import.meta.url)
const reader=release.files['nlu/rvss.zip'].sha256

async function prepare(){
  await mkdir(folder,{recursive:true})
  const bytes=await readFile(new URL('rvss.zip',site))
  assert.equal(sha(bytes),reader)
  globalThis.fetch=async url=>{
    const file=new URL(url)
    assert(file.href.startsWith(site.href))
    return new Response(await readFile(file))
  }
  const {createReader,rvss}=await import(new URL('soplang-nlu.mjs',site))
  const engine=await createReader({strategy:rvss,readings:1,modelUrl:Uint8Array.from(bytes).buffer})
  try{
    const file=await open(path,'wx')
    try{
      let count=0,failed=0
      for(const {id,kind,text,input} of trials){
        const row={id,kind,input,reader,syntax:null}
        try{
          const response=await engine.propose(text)
          const syntax=response.candidates?.[0]?.sop
          if(!syntax)throw Error(response.error||'No reading')
          sentences(syntax)
          row.syntax=syntax
        }catch(e){row.error=e.message;failed++}
        await file.writeFile(JSON.stringify(row)+'\n')
        if(++count%36===0)console.log(count,failed)
      }
    }finally{await file.close()}
  }finally{await engine.close()}
}
function ask(axis){
  const question=bank.get(axis)
  const tools=interviewTools(policyConfig,[question])
  const first=tools.execute(tools.initial,0,[],[{type:'tool.profile-ask',args:{action:'action.continue'}}])
  assert.equal(first.question,question.question)
  const interviewView=tools.snapshot(first.world)
  assert.equal(interviewView.questions.length,1)
  assert.equal(interviewView.questions[0].axis,axis)
  assert.equal(interviewView.observations.length,0)
  return {...start(initial([])),interview:first.world,interviewView}
}
async function evaluate(mode,archive,out){
  assert(['wireVSS','toolVSS'].includes(mode))
  const bytes=await readFile(path)
  const rows=parse(bytes)
  assert.equal(rows.length,trials.length)
  const weights=sha(await readFile(archive))
  const {runtime,model}=await loadCandidate(mode,resolve(archive))
  try{
    assert.equal(model.mode,mode)
    await mkdir(dirname(resolve(out)),{recursive:true})
    const file=await open(out,'wx')
    try{
      const meta={split:'development',mode,weights,reader,readings:sha(bytes),casesSha256,
        menu:runtime.lib.config.dataset,positions:runtime.lib.config.positions}
      for(const [i,{id,axis,direction,kind,words,input}] of trials.entries()){
        const row=rows[i]
        assert.deepEqual([row.id,row.kind,row.input,row.reader],[id,kind,input,reader])
        const s=ask(axis)
        const [question]=s.interviewView.questions
        const r={...meta,id,kind,words,input,question,expected:direction,
          called:false,decisions:0,calls:[],observations:[],followUp:null,close:null,error:null}
        if(!row.syntax)r.error={stage:'reader',message:row.error}
        else{
          try{
            const wires=sentences(row.syntax)
            r.called=true
            const result=await model.run(runtime,s,wires)
            r.decisions=result.decisions
            r.calls=result.calls
            r.response=result.response
            if(result.error)r.error={stage:'transaction',message:result.error}
            else{
              assert(result.decisions>0)
              const view=runtime.interview.snapshot(result.session.interview)
              r.observations=view.observations
              r.close=view.questions.find(q=>q.id===question.id).status
              r.followUp=result.interviewQuestion??null
            }
          }catch(e){r.error={stage:'run',message:e.message}}
        }
        await file.writeFile(JSON.stringify(r)+'\n')
      }
      assert.equal(sha(await readFile(archive)),weights)
      console.log(archive,weights,rows.length)
    }finally{await file.close()}
  }finally{await runtime.lib.close()}
}
const args=process.argv.slice(2)
if(args.length===1&&args[0]==='--prepare')await prepare()
else if(args.length===3)await evaluate(...args)
else if(args[0]==='--check')console.log(casesSha256,trials.length)
else throw Error('Use --check, --prepare or MODE ARCHIVE.zip OUTPUT.jsonl')
