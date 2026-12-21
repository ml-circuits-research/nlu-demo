// Publish user messages only. Keep test labels and expected drawings in the benchmark.
import {readFile,writeFile} from 'node:fs/promises'
import assert from 'node:assert/strict'
import {examples} from '../stories/sources.mjs'
const write=(name,value)=>writeFile(new URL('../../../../docs/'+name+'.json',import.meta.url),JSON.stringify(value,null,2)+'\n')
const stories=JSON.parse(await readFile(new URL('../../cases/model-only/visitors.json',import.meta.url)))
assert.equal(stories.length,10)
await write('demos',stories.map(({id,title,summary,turns})=>({
  id,title,summary,turns:turns.map(({say,caption})=>({say,caption}))
})))
console.log(stories.length,'demos',stories.reduce((n,r)=>n+r.turns.length,0),'messages')
if(process.argv.includes('--demos'))process.exit(0)
const rows=[]
for(const module of ['profiling','diagram','knowledge']){
  const source=await examples(module)
  for(const {id,topic,say:text,signals,expected} of source){
    assert.ok(text.length<=1400&&text.trim()===text)
    if(module==='diagram')assert.ok([5,6].includes(text.split('\n').length),id)
    const extended=module==='diagram'?expected.edges.length>=6:module==='profiling'?signals.length>=4:
      (text.match(/\?/g)??[]).length>=3||text.length>=105
    const context=module==='diagram'?'Requests a new drawing. Save your world before testing.':''
    rows.push({module,level:extended?'complex':'simple',topic,text,source:'cases/stories/'+module+'.jsonl#'+id,...(context?{context}:{})})
  }
  console.log(module,source.length)
}
assert.equal(rows.length,new Set(rows.map(r=>r.text.toLowerCase())).size)
await write('examples',rows)
