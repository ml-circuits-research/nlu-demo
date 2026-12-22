// Run via pworker. File transport only, no HTTP or local demo server.
import assert from 'node:assert/strict'
import {readFile} from 'node:fs/promises'
const [name]=process.argv.slice(2)
assert(/^[a-z0-9-]+$/.test(name))
const base=new URL('../../../../../../wireVM-webmeet/runs/review/'+name+'/docs/',import.meta.url)
globalThis.fetch=async url=>{
  const path=new URL(url)
  assert(path.protocol==='file:'&&path.href.startsWith(base.href))
  return new Response(await readFile(path))
}
const {default:review}=await import(new URL('model-comparison/review.mjs',base))
const {createSession}=await import(new URL('session.mjs',base))
const session=await createSession('rvss','browser',()=>{},review.mode)
assert(review.circuits)
const stories=[
  [['Mill','Brook','Grove'],['Make Grove green.', 'Make Brook blue. Make Mill bigger.', 'Undo.']],
  [['North','South'],['Add a node named West and connect West to North.', 'Make West red and make South blue.']],
  [['Lime','Maple'],['I teach my nieces to sail on weekends. Make Maple green. What is the capital of France?']],
  [['Station','Road'],['Make Missing blue. Make Road bigger.']],
  [['Left','Right'],['Make Left red and Right blue.']]
]
const key='results/context/decomposition90/builds/'+name+'.json'
const log=[]
try{
  for(const [labels,turns] of stories){
    const initial=session.reset(labels.map(l=>[l,'grey']))
    for(const say of turns){
      const response=await session.respond(say)
      const {circuits,links,receipts,program,text,status,decisions,board,partial,modelInvoked,trace,sources,valid}=response
      const parts=circuits?.length??1
      const record={labels,say,program,text,status,modelInvoked,decisions,parts,circuits,links,partial,receipts,
        trace,sources,valid,objects:board.objects,revision:board.revision,undo:board.canUndo,redo:board.canRedo,
        initial:initial.revision,scores:board.modules.profiling?.observations?.length}
      log.push(record)
      console.log(JSON.stringify({say,parts,text,status,decisions,valid,scores:record.scores}))
    }
  }
}finally{await session.close()}
const {mkdir,writeFile}=await import('node:fs/promises')
const output=new URL('../../../'+key,import.meta.url)
await mkdir(new URL('.',output),{recursive:true})
await writeFile(output,JSON.stringify({name,weights:review.files['candidate.zip'],circuits:review.circuits,log},null,2)+'\n',{flag:'wx'})
assert(log.some(r=>r.parts>1))
for(const r of log){
  assert(r.modelInvoked)
  if(!r.circuits)continue
  assert.equal(r.decisions,r.circuits.reduce((n,c)=>n+c.decisions,0))
  assert(r.circuits.every(c=>c.decisions>0))
  assert.equal(r.receipts.length,r.circuits.reduce((n,c)=>n+c.receipts.length,0))
}
