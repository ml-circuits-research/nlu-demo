// Development only. Same 300 public commands and same grade as the short
// drawing panel. Change exactly one initial condition: the lead question.
import assert from 'node:assert/strict'
import {readFileSync,mkdirSync,writeFileSync} from 'node:fs'
import {fileURLToPath} from 'node:url'
import {gzipSync} from 'node:zlib'
import {board,grade} from '../clutter.mjs'
import {sha,digest,fixtures,pickCases,pickConditions,readCache} from '../clutter-meta.mjs'
import {loadCandidate} from '../../../../../../wireVM-webmeet/tools/simulation/load.mjs'
import {aligned,close,readerId} from '../../../../../../wireVM-webmeet/tools/simulation/contrasts74/reader.mjs'
import {sentences} from '../../../../../../wireVM-webmeet/models/common/training/translate.mjs'
import {start} from '../../../../../../wireVM-webmeet/wireVMTools/diagram/scene.mjs'
import {policyConfig} from '../../../../../../wireVM-webmeet/models/profiling/interview/policy-config.mjs'
import {ask} from '../../../../../../wireVM-webmeet/tools/interview/observations.mjs'
const [stage]=process.argv.slice(2)
assert(/^[a-z]+[0-9]+$/.test(stage))
const base=new URL('../../../results/context/',import.meta.url)
const cache=readCache(fileURLToPath(new URL('clutter/reader.jsonl',base)),
  'c07ae536d564995e7ea2d3d155fa6f271d511e70a4fb9b71026d63ee25ef4bcf')
const archive=new URL('../../../../../../wireVM-webmeet/models/wireVSS/weights/candidates/mass38/wireVSS-mass38-'+stage+'-731.zip',import.meta.url)
const manifest=JSON.parse(readFileSync(new URL(archive.href.slice(0,-4)+'.json')))
assert.equal(manifest.sha256,sha(readFileSync(archive)))
const bank=policyConfig.bank.filter(q=>q.id==='lead')
assert.equal(bank.length,1)
const {runtime,model}=await loadCandidate('wireVSS',archive,bank,undefined,{reusePrefix:false})
const lines=[]
const [size]=pickConditions('short')
try{
  const tools=runtime.interview
  const {world}=tools.execute(tools.initial,0,[],[ask])
  const view=tools.snapshot(world)
  assert.equal(view.questions[0].axis,'lead')
  assert.equal(view.observations.length,0)
  bank.splice(0,bank.length,...policyConfig.bank)
  for(const c of pickCases('0/1')){
    const input=cache.rows.get(c.id)
    const scene=board({id:c.id,labels:c.labels},size)
    const before=digest(scene)
    assert(!input.readerError)
    const reading=manifest.params.sourceOrder?await aligned(input.say):input
    const state={...start(scene),interview:world,interviewView:view}
    const result=await model.run(runtime,state,sentences(reading.syntax,reading.sourceOrder))
    assert.equal(before,digest(scene))
    const {matches,delta}=grade(runtime.host,scene,result.session.scene,c.expected)
    const changed=digest(result.session.interviewView)!==digest(view)
    const scores=result.session.interviewView.observations.length
    const pending=!!result.session.pending
    const effect=!result.error&&matches
    lines.push({id:c.id,group:c.group,before,syntax:sha(reading.syntax),after:digest(result.session.scene),
      invoked:result.decisions>0,decisions:result.decisions,error:result.error??null,calls:result.calls,
      response:result.response,delta,effect,profileChanged:changed,scores,pending,
      pass:effect&&!changed&&!pending&&result.decisions<=20})
    if(lines.length%50===0)console.log(stage,lines.length,'open question')
  }
  assert.equal(lines.length,300)
  const body=lines.map(r=>JSON.stringify(r)+'\n').join('')
  const folder=new URL('parameters79/'+stage+'/open-question/',base)
  mkdirSync(folder,{recursive:true})
  const count=key=>lines.filter(r=>r[key]).length
  const result={stage,weights:manifest.sha256,reader:manifest.params.sourceOrder?readerId:'clutter/reader.jsonl',
    ...fixtures,source:sha(readFileSync(import.meta.filename)),raw:sha(body),initial:view.questions[0],
    total:lines.length,invoked:count('invoked'),board:count('effect'),profileChanged:count('profileChanged'),
    scored:count('scores'),exact:count('pass'),error:count('error')}
  writeFileSync(new URL('lead.jsonl.gz',folder),gzipSync(body),{flag:'wx'})
  writeFileSync(new URL('lead.json',folder),JSON.stringify(result,null,2)+'\n',{flag:'wx'})
  console.log(result)
}finally{await runtime.lib.close();await close()}
