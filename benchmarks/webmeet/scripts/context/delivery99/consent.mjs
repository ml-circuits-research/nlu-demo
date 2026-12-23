// Replay saved proposals on the real browser confirmation path. This does
// not improve or reclassify the model's original decision.
import {createHash} from 'node:crypto'
import {gunzipSync} from 'node:zlib'
import {readFileSync,writeFileSync,existsSync} from 'node:fs'
import assert from 'node:assert/strict'
import {confirmModelReset} from '../../../../../docs/model-comparison/reset-consent.mjs'
const [stage,...variants]=process.argv.slice(2)
assert(variants.length&&[stage,...variants].every(k=>/^[a-z][a-z0-9]+$/.test(k)))
const root=new URL('../../../results/context/',import.meta.url)
const sha=b=>createHash('sha256').update(b).digest('hex')
const editor=sha(readFileSync(new URL('../../../../../docs/model-comparison/reset-consent.mjs',import.meta.url)))
for(const variant of variants){
  const read=path=>readFileSync(new URL(path,root))
  const path='tolerance93/'+stage+'/'+variant
  const header=read(path+'.json')
  const stats=JSON.parse(header)
  const proposals=[]
  for(const [suite,hash] of Object.entries(stats.inputs)){
    const raw=gunzipSync(read('decomposition90/'+stage+'/'+variant+'/'+suite+'.jsonl.gz'))
    assert.equal(sha(raw),hash.raw)
    for(const row of raw.toString().trimEnd().split('\n').map(JSON.parse)){
      const ids=new Set(row.scene.objects.map(o=>o.id))
      const lost=row.before.objects.filter(o=>!ids.has(o.id)).map(o=>o.id)
      if(!lost.length)continue
      const start={scene:row.before}
      const copy=structuredClone(start)
      const proposed={session:{scene:row.scene},changed:true,calls:row.steps.flatMap(s=>s.calls)}
      const prompts=[]
      const result=await confirmModelReset(start,proposed,async(count,reason,names)=>{
        prompts.push({count,reason,names})
        return false
      })
      assert.equal(prompts.length,1)
      for(const id of lost)assert(prompts[0].names.some(s=>s.endsWith('['+id+']')))
      assert.equal(result.session,start)
      assert(result.cancelled&&!result.changed)
      assert.deepEqual(result.session,copy)
      assert.equal(await confirmModelReset(start,proposed,async()=>true),proposed)
      proposals.push({id:row.id,lost,prompts,before:sha(JSON.stringify(copy)),after:sha(JSON.stringify(result.session))})
    }
  }
  assert.equal(proposals.length,stats.messages.removed)
  const out=new URL(path+'-consent.json',root)
  const body=JSON.stringify({editor,source:sha(header),version:sha(readFileSync(import.meta.filename)),proposals},null,2)+'\n'
  if(existsSync(out))assert.equal(readFileSync(out,'utf8'),body)
  else writeFileSync(out,body,{flag:'wx'})
  console.log(stage,variant,proposals.length,'declined')
}
