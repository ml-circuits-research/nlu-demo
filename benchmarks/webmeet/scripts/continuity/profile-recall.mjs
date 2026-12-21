// R3.2. Score only after execution. The session receives the two messages alone.
import {readFile,writeFile,mkdir} from 'node:fs/promises'
import assert from 'node:assert/strict'
import {createSession} from '../../../../docs/session.mjs'
import manifest from '../../../../docs/build/manifest.mjs'
import {openModel} from '../../../../../wireVM-webmeet/models/common/release.mjs'
import {sentences} from '../../../../../wireVM-webmeet/models/common/training/translate.mjs'
import {restore} from '../../../../../wireVM-webmeet/wireVMTools/common/state.mjs'
import {perception,get} from '../../../../../wireVM-webmeet/wireVMTools/common/wires.mjs'
import {view} from '../../../../../wireVM-webmeet/wireVMTools/profiling/facts.mjs'
const docs=new URL('../../../../docs/',import.meta.url)
globalThis.fetch=async url=>{
  const file=new URL(url)
  assert(file.href.startsWith(docs.href))
  return new Response(await readFile(file))
}
const {pairs,control}=JSON.parse(await readFile(new URL('../../cases/continuity/profile-recall.json',import.meta.url)))
const out=process.argv[2]
await mkdir(out)
for(const mode of ['toolVSS','wireVSS']){
  const {runtime:{host,lib}}=await openModel(mode,{weights:false})
  const session=await createSession('rvss','browser',()=>{},mode)
  const rows=[]
  try{
    for(const pair of [...pairs,control]){
      session.reset()
      const initial=session.saveWorld()
      const turns=[]
      for(const message of pair.slice(0,2)){
        const {modelInvoked,decisions,decision,program,text,rawResponse,status,sources,input}=await session.respond(message)
        const values=input.flatMap(s=>perception(host,sentences(s),turns.length)
          .filter(w=>w.type==='vm.value').map(w=>get(w,'text')))
        const sop=session.saveWorld()
        const {world}=restore(host,sop)
        turns.push({message,modelInvoked,decision,decisions,program,status,text,rawResponse,sources,input,values,sop,world})
      }
      const [statement,answer]=turns
      const [,,who,field,expected]=pair
      const match=s=>s.toLowerCase()===expected.toLowerCase()
      const {world}=statement
      const subject=who==='user'?'user':world.entities.find(([,parent,role])=>parent==='user'&&role===who)?.[0]
      const fact=view(world).facts.get(JSON.stringify([subject,field]))
      const stored=!!(fact?.positive&&fact.speaker==='user'&&match(fact.value))
      const recalled=answer.status!=='refused'&&answer.text.toLowerCase().includes(expected.toLowerCase())
      const ok=stored&&recalled&&turns.every(t=>t.modelInvoked)
      rows.push({pair,control:pair===control,initial,turns,stored,recalled,ok})
      console.log(mode,expected,stored,recalled,statement.text,answer.text,statement.values)
    }
    await writeFile(out+'/'+mode+'.json',JSON.stringify({mode,reader:'rvss',spelling:'browser',active:manifest.active[mode],rows},null,2)+'\n',{flag:'wx'})
  }finally{await session.close();await lib.close()}
}
