// Diagnostics on logged predictions only. Match the archived single and paired analyses.
import assert from 'node:assert/strict'
import {readFileSync,writeFileSync,existsSync} from 'node:fs'
import {cases} from '../clutter.mjs'
import {inspect} from './inspect.mjs'

const root=new URL('../../../results/context/',import.meta.url)
const original=JSON.parse(readFileSync(new URL('exchanges/drawing-arguments.json',root)))
const partial=process.argv.includes('--partial')
const cohort=process.argv.includes('--paired')?'order33':'order32'
const report={}
for(const [mode,ctx] of [['toolVSS','sum'],['wireVSS','copied']]){
 const parent=mode+'-input1-'+ctx
 const items=[['exchanges',parent]]
 for(const seed of [731,732,733]){
   items.push(['fit31',mode+'-input1-contrast-'+seed],['blend31',mode+'-blend31-input1-backward-'+seed])
   for(const arm of ['repeat','scene','request'])items.push([cohort,mode+'-'+cohort+'-'+arm+'-'+seed])
 }
 for(const [study,name] of items){
   const path=new URL(study+'/'+name+'/diagram.jsonl',root)
   if(partial&&!existsSync(path))continue
   const rows=readFileSync(path,'utf8').trimEnd().split('\n')
   if(partial&&rows.length!==300)continue
   assert.equal(rows.length,cases.length)
   const raw=rows.map(JSON.parse)
   const result={single:[],pair:[]}
   raw.forEach((q,i)=>{
     assert.equal(q.mode,mode)
     assert.equal(q.condition,'input1')
     result[q.group==='pair'?'pair':'single'].push(inspect(cases[i],q))
   })
   if(study==='exchanges')assert.deepEqual(result,original[parent])
   const twoCalls=raw.filter(x=>x.group==='pair'&&x.calls.length===2).length
   const scores={}
   for(const [k,v] of Object.entries(result)){
     scores[k]=Object.fromEntries(['tools','fields','targets','exact'].map(key=>[key,v.filter(r=>r[key]).length]))
   }
   report[name]={...result,twoCalls,scores}
   console.log(name,scores.single.exact,scores.pair.exact,'of',twoCalls,'two-call plans')
 }
}
if(!partial){
 const path=new URL(cohort+'/direct.json',root)
 if(process.argv.includes('--check'))assert.deepEqual(JSON.parse(readFileSync(path)),report)
 else writeFileSync(path,JSON.stringify(report)+'\n',{flag:'wx'})
}
