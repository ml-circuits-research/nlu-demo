// No final goals or grading logic in this process. Run exclusively through pworker.
import assert from 'node:assert/strict'
import {readFile,mkdir,open,writeFile} from 'node:fs/promises'
import {gzipSync} from 'node:zlib'
import {basename,resolve} from 'node:path'
import {sha,digest} from '../clutter-meta.mjs'
import {loadCandidate} from '../../../../../../wireVM-webmeet/tools/simulation/load.mjs'
import {readerHash,closeReader} from '../../../../../../wireVM-webmeet/tools/simulation/exchanges/reader.mjs'
import {sentences} from '../../../../../../wireVM-webmeet/models/common/training/translate.mjs'
import {start} from '../../../../../../wireVM-webmeet/wireVMTools/diagram/scene.mjs'
import {pairHash,pairs,fileHash,results,board,prelude,prepare,fingerprint,snapshot,checkPair} from './fixtures.mjs'

const [mode,condition,zip,out]=process.argv.slice(2)
assert(['input1','input5','input4'].includes(condition))
assert(['toolVSS','wireVSS'].includes(mode))
const dest=new URL('runs/'+out+'/',results)
assert.equal(out,basename(out))
await mkdir(dest,{recursive:true})
const source=resolve(zip)
const weights=sha(await readFile(source))
const fixtureBytes=await readFile(new URL('fixtures.jsonl',results))
const data=await readFile(new URL('reader.json',results))
const reader=JSON.parse(data)
assert.deepEqual([reader.readerHash,reader.fileHash,reader.pairHash],[readerHash,fileHash,pairHash])
const corpus=new Map(reader.readings)
const syntax=text=>{
  const t=corpus.get(text)
  if(t.error)throw Error(t.error)
  return t.syntax
}
const prepared=new Map(fixtureBytes.toString().trimEnd().split('\n').map(JSON.parse)
  .filter(r=>r.condition===condition).map(r=>[r.id,r]))
assert.equal(prepared.size,pairs.length)
const {model,runtime}=await loadCandidate(mode,source,undefined,undefined,{reusePrefix:false})
const rules={ink:runtime.host.ink,book:{scale:runtime.host.book.scale,shape:runtime.host.book.shape}}
const script=sha(await readFile(import.meta.filename))
const header={mode,condition,archive:basename(source),weights,script,fileHash,pairHash,reader:sha(data),
  fixtures:sha(fixtureBytes),readerHash,menu:runtime.lib.config.dataset,rules}
const rowfile=await open(new URL('observed.jsonl.gz',dest),'wx')
const write=x=>rowfile.writeFile(gzipSync(JSON.stringify(x)+'\n'))
const startTime=Date.now()
let completions=0
async function runTurn(session,text){
  const before=snapshot(runtime,session)
  const input=sentences(syntax(text))
  const decisionInput=fingerprint(runtime,session,input)
  const start=performance.now()
  const result=await model.run(runtime,session,input)
  const ms=Math.round((performance.now()-start)*1000)/1000
  if(result.error)assert.equal(result.session,session)
  assert.deepEqual(before,snapshot(runtime,session))
  const turn={text,input:decisionInput,invoked:result.decisions>0,calls:result.calls,decisions:result.decisions,
    error:result.error??null,response:result.response,reply:result.presentation?.text??null,
    replySyntax:result.replySyntax?digest(result.replySyntax):null,
    before,after:snapshot(runtime,result.session),ms}
  completions++
  return {session:result.session,turn}
}

async function last(session,c){
  const result=await runTurn(session,c.last)
  return {turn:result.turn,scene:result.session.scene}
}

async function ownHistory(c,i){
  // No calls or selections are supplied. Every result carries over, even on failure.
  let session=start(board(c))
  const prefix=[]
  for(const {request} of prelude(c,i)){
    const actual=await runTurn(session,request)
    prefix.push(actual.turn)
    session=actual.session
  }
  return {prefix,...await last(session,c)}
}

async function fixedHistory(c,i){
  const {session,prior}=await prepare(runtime,c,i,syntax)
  const verified=prepared.get(c.id)
  assert.equal(runtime.lib.config.dataset,verified.menu)
  assert.deepEqual(prior,verified.branches[i].prior)
  const final=await last(session,c)
  assert.deepEqual(final.turn.input,verified.branches[i].input)
  return {prefixHash:digest(prior),...final}
}
try{
  await write(header)
  for(const c of pairs){
    const fixture=prepared.get(c.id)
    const record={id:c.id,family:c.family,fixed:[],own:[]}
    if(fixture.error)record.error=fixture.error
    else{
      for(const branch of [0,1]){
        record.fixed.push(await fixedHistory(c,branch))
        if(c.family!=='answer')record.own.push(await ownHistory(c,branch))
      }
      record.check=checkPair(c,condition,record.fixed.map(b=>b.turn.input))
      if(record.check.equal){
        const [a,b]=record.fixed.map(f=>f.turn)
        record.sameCalls=digest(a.calls)===digest(b.calls)
        record.sameScene=a.after.scene===b.after.scene
      }
    }
    await write(record)
    if(record.id.endsWith('-8'))console.log(out,c.family,completions)
  }
  assert.equal(weights,sha(await readFile(source)))
  const log=sha(await readFile(new URL('observed.jsonl.gz',dest)))
  await writeFile(new URL('done.json',dest),JSON.stringify({weights,log,mode,condition,pairs:pairs.length,
    completions,ms:Date.now()-startTime})+'\n',{flag:'wx'})
}finally{
  await rowfile.close()
  await runtime.lib.close()
  await closeReader()
}
