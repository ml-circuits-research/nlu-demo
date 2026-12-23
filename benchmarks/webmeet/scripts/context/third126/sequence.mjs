// A sequence of operation names alone cannot tell us whether a lookup
// matched an existing endpoint. Read each actual receipt in call order.
import assert from 'node:assert/strict'
import {gunzipSync} from 'node:zlib'
import {readFileSync} from 'node:fs'
import {sha,hash,json} from '../order108/io.mjs'
const file=process.argv[2]
const study=json(file)
const sum=(xs,fn)=>xs.filter(fn).length
const result={source:hash(file),method:hash(import.meta.filename),panels:{}}
for(const [panel,p] of Object.entries(study.panels)){
  const f=new URL('../../../results/context/delivery99/'+panel+'/stories.jsonl.gz',import.meta.url)
  const data=gunzipSync(readFileSync(f))
  assert.equal(sha(data),p.trace)
  const rows=data.toString().trim().split('\n').map(JSON.parse)
  const samples=[]
  for(const [i,t] of p.rows.entries()){
    if(!t.opening||!t.twoThenLookups)continue
    const r=rows[i]
    assert.equal(r.id,t.id)
    const actions=(r.receipts??[]).filter(x=>x.status!=='incomplete')
    const aligned=['node','node','find','find'].every((name,k)=>actions[k]?.type==='tool.draw-'+name)
    const pair=aligned?actions.slice(2,4):[]
    const both=aligned&&pair.every(x=>x.status==='found')
    const arrow=aligned&&actions[4]?.type==='tool.draw-arrow'&&actions[4].status==='changed'
    samples.push({id:t.id,aligned,both,arrow,missing:pair.some(x=>x.status==='missing'),
      laterMissing:aligned&&actions.slice(4).some(x=>x.type==='tool.draw-find'&&x.status==='missing'),
      noFurtherCall:arrow&&actions.length===5,anyCorrectEdge:t.correctArrows>0,
      receipt:actions.map(x=>[x.type,x.status])})
  }
  result.panels[panel]={sequences:samples.length,
    ...Object.fromEntries(['aligned','both','arrow','missing','laterMissing','noFurtherCall','anyCorrectEdge']
      .map(k=>[k,sum(samples,s=>s[k])])),samples}
}
console.log(JSON.stringify(result,null,2))
