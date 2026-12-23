// Run with pworker and --preserve-symlinks. Only local browser assets are read.
import assert from 'node:assert/strict'
import {readFileSync,writeFileSync,existsSync,mkdirSync} from 'node:fs'
import {createHash} from 'node:crypto'
import {gunzipSync,gzipSync} from 'node:zlib'
import {parse,readValue} from '../../../../../../wireVM-webmeet/wireVMTools/common/parser.mjs'
import {grade,board} from '../decomposition90/grade.mjs'
import {classify,summarize} from '../tolerance93/classify.mjs'

const [name,mode,suite,saveName=name,operation='full']=process.argv.slice(2)
assert([name,saveName].every(n=>/^[a-z0-9-]+$/.test(n)))
assert(['wireVSS','toolVSS'].includes(mode))
assert(['controls','independent','dependent'].includes(suite))
assert(['smoke','full'].includes(operation))
const root=new URL('../../../',import.meta.url)
const site=name==='pages'?new URL('../../docs/',root):
  new URL('../../../wireVM-webmeet/runs/review/'+name+'/docs/',root)
const out=new URL('results/context/delivery99/'+saveName+'/'+mode+'/',root)
const path=ext=>new URL(suite+ext,out)
const read=p=>readFileSync(new URL(p,root))
const hash=b=>createHash('sha256').update(b).digest('hex')
const lines=b=>b.toString().trimEnd().split('\n').map(JSON.parse)
const src=p=>hash(readFileSync(new URL(p,import.meta.url)))
const asset=name=>readFileSync(new URL(name,site))
if(operation==='full')assert(!existsSync(path('.json'))&&!existsSync(path('.jsonl.gz')))
const assets={}
globalThis.fetch=async url=>{
  const p=new URL(url)
  assert.equal(p.protocol,'file:')
  assert(p.href.startsWith(site.href))
  const bytes=readFileSync(p)
  assets[p.pathname.slice(site.pathname.length)]=hash(bytes)
  return new Response(bytes)
}
const approval=[]
globalThis.postMessage=({type,count,action,names,port})=>{
  assert.equal(type,'confirmDiagramReset')
  approval.push({count,action,names})
  port.postMessage(false)
  port.close()
}
const {default:manifest}=await import(new URL('build/manifest.mjs',site))
const {createSession}=await import(new URL('session.mjs',site))
const isPublic=name==='pages'
const review=isPublic?null:(await import(new URL('model-comparison/review.mjs',site))).default
if(review){
  assert.equal(review.fixture,null)
  assert.equal(review.mode,mode)
}
const weights=review?.files['candidate.zip']??manifest.active[mode].sha256
const session=await createSession('rvss','browser',()=>{},mode)
function actual(snapshot){
  const saved=parse(session.saveWorld(),{ordered:true})
  const canvas=saved.find(w=>w.id==='canvas')
  const layout=saved.find(w=>w.id==='layout')
  assert.equal(canvas.type,'draw.canvas')
  assert.equal(layout.type,'draw.layout')
  return {objects:snapshot.objects.map(({extent,primitive,...object})=>object),
    bars:snapshot.bars,serial:Number(canvas.attrs.serial[0]),revision:snapshot.revision,
    layout:{axis:snapshot.layout,manual:snapshot.manualLayout,order:(layout.attrs.order??[]).map(x=>readValue(x).v)}}
}
const cases=read('cases/context/decomposition90/'+suite+'.jsonl')
const rows=lines(cases)
assert.equal(rows.length,100)
const raw=[]
try{
  for(const {id,board:labels,parts} of rows){
    approval.length=0
    const before=actual(session.reset(labels.map(name=>[name,'grey'])))
    assert.deepEqual(before,board(labels))
    const say=parts.join('')
    const result=await session.respond(say)
    const scene=actual(session.snapshot())
    const {decisions=0,program,input,text,modelInvoked,status,partial,decision,receipts,readingMs,generationMs}=result
    const clean=!!modelInvoked&&!approval.length&&!partial&&status!=='refused'
    const steps=result.circuits?.map(({calls,decisions,partial,error,interrupted})=>({calls,decisions,partial,error,interrupted}))
    raw.push({id,say,before,scene,decisions,program,input,text,invoked:!!modelInvoked,status,partial,
      decision,receipts,readingMs,generationMs,approval:approval.slice(),steps,clean})
    if(raw.length%25===0)console.log(name,mode,suite,raw.length)
    if(operation==='smoke'&&raw.length===2)break
  }
}finally{await session.close()}
assert(Object.values(assets).includes(weights))
const baseline='results/context/decomposition90/blend86/joint93/'+suite
const original=JSON.parse(read(baseline+'.json'))
const saved=gunzipSync(read(baseline+'.jsonl.gz'))
assert.equal(hash(cases),original.cases)
assert.equal(hash(saved),original.raw)
const reference=lines(saved)
for(const [i,r] of raw.entries()){
  const {id,before,expected,effects}=reference[i]
  assert.equal(id,r.id)
  assert.deepEqual(before,r.before)
  assert.deepEqual(rows[i].effects,effects)
  const names=new Map(before.objects.map(o=>[o.label,o.id]))
  const fresh=expected.objects.filter(o=>o.kind==='node'&&!before.objects.some(n=>n.id===o.id))
  const wanted=effects.map(([kind,name,value])=>{
    if(kind==='node')names.set(name,fresh.shift().id)
    const id=names.get(name)
    assert(id)
    const to=kind==='arrow'?names.get(value):undefined
    if(kind==='arrow')assert(to)
    if(kind==='rename'){
      names.delete(name)
      names.set(value,id)
    }
    return {id,to,kind,name,value}
  })
  const result=grade(before,r.scene,{target:expected,wanted})
  Object.assign(r,{effects,expected,...result,success:r.clean&&result.exact})
  r.classification=classify(r)
}
const text=raw.map(r=>JSON.stringify(r)+'\n').join('')
const report={name,mode,suite,weights,cases:hash(cases),reference:hash(saved),raw:hash(text),assets,
  code:Object.fromEntries(['run.mjs','README.md','../decomposition90/grade.mjs','../tolerance93/classify.mjs'].map(k=>[k,src(k)])),
  session:hash(asset('session.mjs')),studio:hash(asset('model-comparison/studio.mjs')),loader:hash(asset('model-comparison/loader.mjs')),
  release:manifest.release,splitter:review?.circuits,interpreter:review?.parameterRules,
  rule:'All content removals declined. Every prompt and refusal retained.',
  ...summarize(raw.map(r=>r.classification)),consent:raw.filter(t=>t.approval.length).length,
  invoked:raw.filter(t=>t.invoked).length,clean:raw.filter(t=>t.clean).length,
  requested:raw.flatMap(t=>t.effects).length,achieved:raw.flatMap(t=>t.hits).filter(Boolean).length}
if(operation==='full'){
  mkdirSync(out,{recursive:true})
  writeFileSync(path('.jsonl.gz'),gzipSync(text),{flag:'wx'})
  writeFileSync(path('.json'),JSON.stringify(report,null,2)+'\n',{flag:'wx'})
}else console.log(raw.map(r=>[r.id,r.decision,r.status,r.text.slice(0,60)]))
console.log({name,mode,suite,weights,execution:report.execution,exact:report.exact,
  acceptable:report.acceptable,ignored:report.ignored,unasked:report.unasked,invoked:report.invoked,achieved:report.achieved})
