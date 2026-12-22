// Reuse only proposed changes that actually occurred in archived traces.
// This checks the browser's consent transaction without model inference.
import {readFileSync} from 'node:fs'
import {gunzipSync} from 'node:zlib'
import {test} from 'node:test'
import assert from 'node:assert/strict'
import {createHash} from 'node:crypto'
import {confirmModelReset} from '../../../../../docs/model-comparison/reset-consent.mjs'

const root=new URL('../../../results/context/',import.meta.url)
const read=p=>readFileSync(new URL(p,root))
const sha=b=>createHash('sha256').update(b).digest('hex')
for(const [stage,variant] of [['order74','components'],['blend86','components'],
    ['endpoints91','components'],['endpoints91','boundary92']]){
  test(stage+' '+variant+' requests permission before a proposed deletion',async()=>{
    const counts=JSON.parse(read('tolerance93/'+stage+'/'+variant+'.json'))
    let reports=0
    for(const [suite,hashes] of Object.entries(counts.inputs)){
      const raw=gunzipSync(read('decomposition90/'+stage+'/'+variant+'/'+suite+'.jsonl.gz'))
      assert.equal(sha(raw),hashes.raw)
      for(const row of raw.toString().trimEnd().split('\n').map(JSON.parse)){
        const after=new Set(row.scene.objects.map(o=>o.id))
        const missing=row.before.objects.filter(o=>!after.has(o.id))
        if(!missing.length)continue
        const before={scene:row.before}
        const snapshot=structuredClone(before)
        const proposal={session:{scene:row.scene},changed:true,calls:row.steps.flatMap(t=>t.calls)}
        const asked=[]
        const cancelled=await confirmModelReset(before,proposal,async(count,action,names)=>{
          asked.push({count,action,names})
          return false
        })
        assert.equal(asked.length,1)
        for(const item of missing)assert(asked[0].names.some(s=>s.endsWith('['+item.id+']')))
        assert.equal(cancelled.session,before)
        assert.equal(cancelled.changed,false)
        assert.equal(cancelled.cancelled,true)
        assert.deepEqual(before,snapshot)
        const allowed=await confirmModelReset(before,proposal,async()=>true)
        assert.equal(allowed,proposal)
        reports++
      }
    }
    assert.equal(reports,counts.messages.removed)
    assert(reports>0)
  })
}
