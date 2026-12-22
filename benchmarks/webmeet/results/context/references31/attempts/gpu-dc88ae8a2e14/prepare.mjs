// Submit through pworker. No fitted VSS policy is loaded or queried here.
import assert from 'node:assert/strict'
import {open,readFile,writeFile} from 'node:fs/promises'
import {sha} from '../clutter-meta.mjs'
import {openModel} from '../../../../../../wireVM-webmeet/models/common/release.mjs'
import {policy} from '../../../../../../wireVM-webmeet/tools/simulation/arms.mjs'
import {readReply,readerHash,closeReader} from '../../../../../../wireVM-webmeet/tools/simulation/exchanges/reader.mjs'
import {sentences} from '../../../../../../wireVM-webmeet/models/common/training/translate.mjs'
import {pairHash,pairs,fileHash,results,prelude,prepare,fingerprint,checkPair} from './fixtures.mjs'

const script=sha(await readFile(import.meta.filename))
const texts=[...new Set(pairs.flatMap(c=>[...c.branches.flatMap((_,i)=>prelude(c,i).map(r=>r.request)),c.last]))]
const readings=new Map()
const log=await open(new URL('fixtures.jsonl',results),'wx')
try{
  for(const text of texts){
    try{readings.set(text,{syntax:await readReply(text)})}
    catch(e){readings.set(text,{error:e.message})}
  }
  const data={readerHash,script,fileHash,pairHash,readings:[...readings]}
  const bytes=JSON.stringify(data)+'\n'
  await writeFile(new URL('reader.json',results),bytes,{flag:'wx'})
  console.log('Reader',sha(bytes),texts.length,'readings',[...readings.values()].filter(t=>t.error).length,'errors')
  const syntax=text=>{
    const t=readings.get(text)
    if(t.error)throw Error(t.error)
    return t.syntax
  }
  for(const condition of ['input1','input5','input4']){
    const {runtime:base}=await openModel('wireVSS',{weights:false,observer:'typed'})
    base.inputCondition=condition
    const runtime=await policy(base,'frozen')
    let checked=0
    try{
      for(const c of pairs){
        const row={condition,id:c.id,menu:runtime.lib.config.dataset,branches:[]}
        const missing=prelude(c,0).concat(prelude(c,1)).some(r=>readings.get(r.request).error)||readings.get(c.last).error
        if(missing)row.error='Missing visitor reading'
        else{
          for(const branch of [0,1]){
            const {session,prior}=await prepare(runtime,c,branch,syntax)
            const input=fingerprint(runtime,session,sentences(syntax(c.last)))
            row.branches.push({prior,input})
          }
          row.check=checkPair(c,condition,row.branches.map(r=>r.input))
          if(c.family==='mention')assert.equal(row.branches[0].prior[0].reply,row.branches[1].prior[0].reply)
          else assert.notEqual(row.branches[0].prior[0].reply,row.branches[1].prior[0].reply)
          checked++
        }
        await log.writeFile(JSON.stringify(row)+'\n')
      }
      console.log(condition,checked,'pairs verified')
    }finally{await runtime.lib.close()}
  }
}finally{await log.close();await closeReader()}
