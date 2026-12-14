import {readFile,writeFile} from 'node:fs/promises'
import {createSession} from '../docs/session.mjs'
import assert from 'node:assert/strict'
const base=new URL('../../sop-wireVM/experiments/e12_social/',import.meta.url)
globalThis.fetch=async url=>{
  assert.equal(new URL(url).protocol,'file:')
  return new Response(await readFile(url))
}
const {replies}=JSON.parse(await readFile(new URL('volume-17316/social.json',base)))
for(const reader of ['rvss','brainvss']) {
  const bot=await createSession(reader,'browser')
  const rows=[]
  for(const {session,turn,user,input,reply} of replies) {
    if(turn==='1')bot.reset()
    try {
      const r=await bot.respond(user)
      rows.push({session,turn,user,reply:r.text,input:r.input,output:r.output,wires:r.wires,drift:r.drift,
         sameInput:JSON.stringify(r.input)===JSON.stringify(input),sameReply:r.text===reply,
         readingMs:r.readingMs,generationMs:r.generationMs})
    } catch(e){rows.push({session,turn,user,reply:'',error:e.message})}
  }
  await writeFile(new URL('../../sop-wireVM/experiments/e17_review/wave-10/'+reader+'-live.json',import.meta.url),JSON.stringify(rows,null,2)+'\n')
  console.log(reader,rows.filter(x=>x.sameInput).length,rows.filter(x=>x.sameReply).length,rows.filter(x=>x.error).length)
  await bot.close()
}
