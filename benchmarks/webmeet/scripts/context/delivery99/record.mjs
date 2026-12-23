// Run with pworker and --preserve-symlinks. Only local browser assets are read.
import assert from 'node:assert/strict'
import {readFileSync,writeFileSync,existsSync,mkdirSync} from 'node:fs'
import {createHash} from 'node:crypto'
import {gunzipSync,gzipSync} from 'node:zlib'
import {parse,readValue} from '../../../../../../wireVM-webmeet/wireVMTools/common/parser.mjs'

const [name,mode,suite,saveName=name,operation='full']=process.argv.slice(2)
assert([name,saveName].every(n=>/^[a-z0-9-]+$/.test(n)))
assert(['wireVSS','toolVSS'].includes(mode))
assert(['stories','owner'].includes(suite))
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
const isPublic=!existsSync(new URL('model-comparison/review.mjs',site))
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
const cases=read(suite==='owner'?'cases/model-only/controls.json':'cases/context/stories35/messages.jsonl')
const rows=suite==='stories'?lines(cases):JSON.parse(cases).flatMap(({board,messages},i)=>
  [0,1,2,3,4,5,12,13,14,15].includes(i)?[{id:i,board,turns:messages.map(say=>({say,id:i}))}]:[])
const raw=[]
try{
  for(const story of rows){
    let before=actual(session.reset(story.board??[]))
    for(const {id,say} of story.turns){
      approval.length=0
      const result=await session.respond(say)
      const snapshot=session.snapshot()
      const scene=actual(snapshot)
      const {decisions,program,input,text,modelInvoked,status,partial,decision,receipts,readingMs,generationMs}=result
      const clean=!!modelInvoked&&!approval.length&&!partial&&status!=='refused'&&!snapshot.pending
      raw.push({story:story.id,id,say,before,scene,pending:snapshot.pending,focus:snapshot.focus,
        decisions,program,input,text,invoked:!!modelInvoked,status,partial,decision,receipts,readingMs,
        generationMs,approval:approval.slice(),clean})
      before=scene
    }
    console.log(story.id,raw.length)
    if(operation==='smoke')break
  }
}finally{await session.close()}
assert(Object.values(assets).includes(weights))
const text=raw.map(r=>JSON.stringify(r)+'\n').join('')
const report={name,mode,suite,weights,cases:hash(cases),raw:hash(text),assets,
  code:src('record.mjs'),protocol:src('conversations.md'),
  session:hash(asset('session.mjs')),studio:hash(asset('model-comparison/studio.mjs')),loader:hash(asset('model-comparison/loader.mjs')),
  release:manifest.release,splitter:review?.circuits,interpreter:review?.parameterRules,
  invoked:raw.filter(r=>r.invoked).length,consent:raw.filter(r=>r.approval.length).length,n:raw.length}
if(operation==='full'){
  assert.equal(raw.length,suite==='stories'?84:10)
  mkdirSync(out,{recursive:true})
  writeFileSync(path('.jsonl.gz'),gzipSync(text),{flag:'wx'})
  writeFileSync(path('.json'),JSON.stringify(report,null,2)+'\n',{flag:'wx'})
}
