// Requires the offline Python evaluation corpus. No evaluation text is packaged.
import {readFile} from 'node:fs/promises'
import assert from 'node:assert/strict'
import {createDrawing} from '../../sop-wireVM/browser/drawing.mjs'
globalThis.fetch=async url=>new Response(await readFile(new URL(url)))
const nlu=await import('../docs/build/nlu/soplang-nlu.mjs')
const fixtures=JSON.parse(await readFile(process.argv[2]??'../external-data/wirevm/diagram-dialogue/wording/parity.json'))
// This fixture was collected before the joint chat model. Use its archived checkpoint.
const model=Uint8Array.from(await readFile('../sop-wireVM/models/toolVSS/drawing-wording.zip')).buffer
const drawing=await createDrawing(model,nlu.parseCircuit)
let exact=0,messages=0,actions=0
for(const f of fixtures){
  drawing.reset(f.nodes)
  let ok=true
  for(const m of f.messages){
    const result=drawing.respond([m.sop])
    const actual=result.trace.filter(x=>!['render','check'].includes(x.action)).map(x=>x.action)
    if(JSON.stringify(actual)!==JSON.stringify(m.actions)){
      if(ok)console.log(f.uid,m.text,m.actions,actual)
      ok=false
    }
    messages++
    actions+=m.actions.length
  }
  if(ok)exact++
}
console.log({exact,dialogues:fixtures.length,messages,actions})
assert.equal(exact,fixtures.length)
