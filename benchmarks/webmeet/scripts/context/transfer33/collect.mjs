// Collect comparable direct calls on the unchanged development commands.
import {readFileSync,writeFileSync,existsSync} from 'node:fs'
import assert from 'node:assert/strict'
import {cases} from '../clutter.mjs'
import {inspect} from '../order32/inspect.mjs'
const root=new URL('../../../results/context/',import.meta.url)
const cohorts=['order32','order33']
const partial=process.argv.includes('--partial')
const result={}
for(const study of cohorts)for(const mode of ['toolVSS','wireVSS'])for(const seed of [731,732,733]){
  const arm=study==='order32'?'scene':'request'
  const old=mode+'-'+study+'-'+arm+'-'+seed
  const key=mode+'-transfer33-'+study+'-'+seed
  for(const [name,cohort] of [[old,study],[key,'transfer33']]){
    const path=new URL(cohort+'/'+name+'/diagram.jsonl',root)
    if(partial&&!existsSync(path))continue
    const records=readFileSync(path,'utf8').trimEnd().split('\n')
    if(partial&&records.length!==300)continue
    assert.equal(records.length,cases.length)
    const rows=records.map(JSON.parse)
    const data={single:[],pair:[]}
    for(let j=0;j<rows.length;j++){
      const r=rows[j]
      assert.equal(r.mode,mode)
      assert.equal(r.condition,'input1')
      const item=inspect(cases[j],r)
      const bucket=r.group==='pair'?'pair':'single'
      data[bucket].push({...item,group:r.group,number:r.calls.length})
    }
    assert.equal(data.single.length,250)
    assert.equal(data.pair.length,50)
    result[name]=data
    const n=a=>a.filter(q=>q.exact).length
    console.log(name,n(data.single),n(data.pair),n(data.single.filter(q=>q.group==='connect')))
  }
}
if(!partial){
  const path=new URL('transfer33/direct.json',root)
  if(process.argv.includes('--check'))assert.deepEqual(JSON.parse(readFileSync(path)),result)
  else writeFileSync(path,JSON.stringify(result)+'\n',{flag:'wx'})
}
