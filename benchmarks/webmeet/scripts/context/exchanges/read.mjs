import {readFile,writeFile} from 'node:fs/promises'
import assert from 'node:assert/strict'
import {sha} from '../clutter-meta.mjs'
import {readReply,readerHash,closeReader} from '../../../../../../wireVM-webmeet/tools/simulation/exchanges/reader.mjs'
const file=new URL('../../../cases/conversations/knowledge.jsonl',import.meta.url)
const raw=await readFile(file)
assert.equal(sha(raw),'e7662eb9de179f42cbac5c23268837cb14693375b91e45d41553dc679d051f06')
const cases=raw.toString().trimEnd().split('\n').map(JSON.parse)
const readings=[]
try{
  for(const {id,turns} of cases){
    const group=[]
    for(const {say} of turns){
      try{group.push({say,syntax:await readReply(say)})}
      catch(e){group.push({say,error:e.message})}
    }
    readings.push({id,turns:group})
  }
  assert.equal(readings.length,246)
  const turns=readings.flatMap(r=>r.turns)
  assert.equal(turns.length,339)
  const dest=new URL('../../../results/context/exchanges/knowledge-reader.json',import.meta.url)
  const bytes=JSON.stringify({readerHash,source:sha(raw),readings})+'\n'
  await writeFile(dest,bytes,{flag:'wx'})
  console.log(sha(bytes),turns.filter(t=>t.error).length,'failures')
}finally{await closeReader()}
