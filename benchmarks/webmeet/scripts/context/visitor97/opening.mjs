// Seen diagnostic only. First turns are isolated, with or without a real
// question from the tool. There is no labelled personality or pass threshold.
import assert from 'node:assert/strict'
import {readFile,writeFile,mkdir} from 'node:fs/promises'
import {createHash} from 'node:crypto'
const [stage]=process.argv.slice(2)
assert(/^[a-z]+[0-9]+$/.test(stage))
const root=new URL('../../../',import.meta.url)
const raw=await readFile(new URL('cases/context/visitor97/opening.jsonl',root))
const messages=raw.toString().trimEnd().split('\n').map(JSON.parse)
const sha=b=>createHash('sha256').update(b).digest('hex')
const out=new URL('results/context/visitor97/opening/',root)
await mkdir(out,{recursive:true})
const data=[]
for(const name of ['blank','lead']){
  const dir=new URL('../../../../../../wireVM-webmeet/runs/review/'+stage+'-wirevss-'+name+'/docs/',import.meta.url)
  globalThis.fetch=async url=>{
    const path=new URL(url)
    assert(path.protocol==='file:'&&path.href.startsWith(dir.href))
    return new Response(await readFile(path))
  }
  const {default:review}=await import(new URL('model-comparison/review.mjs',dir))
  const {createSession}=await import(new URL('session.mjs',dir))
  const session=await createSession('rvss','browser',()=>{},review.mode)
  try{
    for(const {id,text} of messages){
      const before=session.reset([])
      const question=before.modules.profiling?.questions?.[0]
      if(name==='lead')assert.equal(question.axis,'lead')
      const r=await session.respond(text)
      const p=r.board.modules.profiling
      const row={stage,mode:review.mode,weights:review.files['candidate.zip'],reader:sha(await readFile(new URL('build/nlu/rvss.zip',dir))),
        arm:name,id,question:question??null,inputs:sha(raw),input:r.input,invoked:r.modelInvoked,calls:r.program,status:r.status,
        reply:r.text,observations:p?.observations??[],objects:r.board.objects.length,active:p?.questions??[]}
      data.push(row)
      console.log(stage,name,id,row.status,row.observations.length,row.objects,row.reply.slice(0,65))
    }
  }finally{await session.close()}
}
await writeFile(new URL(stage+'.jsonl',out),data.map(r=>JSON.stringify(r)+'\n').join(''),{flag:'wx'})
