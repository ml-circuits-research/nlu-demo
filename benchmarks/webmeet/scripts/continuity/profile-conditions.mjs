// Independent R3.2 diagnostic. Keep the original probe and scores intact.
// Test whether syntax reader, drawing state, or prior messages explain divergent calls.
import {readFile,writeFile,mkdir} from 'node:fs/promises'
import assert from 'node:assert/strict'
import {createSession} from '../../../../docs/session.mjs'
const docs=new URL('../../../../docs/',import.meta.url)
globalThis.fetch=async url=>{
  const file=new URL(url)
  assert(file.href.startsWith(docs.href))
  return new Response(await readFile(file))
}
const {pairs,control}=JSON.parse(await readFile(new URL('../../cases/continuity/profile-recall.json',import.meta.url)))
const out=process.argv[2]
await mkdir(out)
for(const mode of ['toolVSS','wireVSS'])for(const reader of ['rvss','brainvss']){
  const session=await createSession(reader,'browser',()=>{},mode)
  try{
    for(const condition of ['sample','blank','continuous']){
      session.reset()
      const rows=[]
      for(const [statement,question] of [...pairs,control]){
        if(condition!=='continuous')session.reset(condition==='blank'?[]:undefined)
        for(const message of [statement,question]){
          const {input,modelInvoked,decision,decisions,program,text,status}=await session.respond(message)
          rows.push({message,input,modelInvoked,decision,decisions,program,text,status,sop:session.saveWorld()})
        }
      }
      await writeFile(out+'/'+mode+'-'+reader+'-'+condition+'.json',JSON.stringify({mode,reader,condition,rows})+'\n',{flag:'wx'})
      console.log(mode,reader,condition,rows.filter((r,i)=>i%2===0).map(r=>r.text))
    }
  }finally{await session.close()}
}
