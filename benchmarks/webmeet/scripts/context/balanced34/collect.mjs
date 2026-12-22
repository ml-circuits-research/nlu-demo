// Apply unchanged public diagnostics to the four registered cells.
import {readFileSync,writeFileSync} from 'node:fs'
import assert from 'node:assert/strict'
import {cases} from '../clutter.mjs'
import {inspect} from '../order32/inspect.mjs'
const root=new URL('../../../results/context/balanced34/',import.meta.url)
const result={}
for(const mode of ['toolVSS','wireVSS'])for(const arm of ['repeat','scene'])for(const pointer of ['existing','expanded'])for(const seed of [731,732,733]){
  const key=[mode,'balanced34',arm,pointer,seed].join('-')
  const file=new URL(key+'/diagram.jsonl',root)
  const records=readFileSync(file,'utf8').trimEnd().split('\n').map(JSON.parse)
  assert.equal(records.length,cases.length)
  const rows=records.map((r,i)=>{
    assert.equal(r.mode,mode)
    assert.equal(r.condition,'input1')
    return {...inspect(cases[i],r),group:r.group,number:r.calls.length,created:r.calls.some(t=>t.type==='tool.draw-node')}
  })
  assert.equal(rows.filter(r=>r.group==='pair').length,50)
  assert.equal(rows.filter(r=>r.group==='rename').length,50)
  result[key]=rows
}
const path=new URL('direct.json',root)
if(process.argv.includes('--check'))assert.deepEqual(JSON.parse(readFileSync(path)),result)
else writeFileSync(path,JSON.stringify(result)+'\n',{flag:'wx'})
