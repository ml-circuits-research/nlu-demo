// A new site can be delivered only under the selected strategy names.
// Compare full visitor-visible behaviour, not just the number of successes.
import {createHash} from 'node:crypto'
import {gunzipSync} from 'node:zlib'
import {readFileSync,writeFileSync,existsSync} from 'node:fs'
import assert from 'node:assert/strict'
import {isDeepStrictEqual as same} from 'node:util'
const [stage,wire='blend86-pages99',tool='pages100']=process.argv.slice(2)
const here=new URL('../../../results/context/delivery99/',import.meta.url)
const hash=bytes=>createHash('sha256').update(bytes).digest('hex')
const read=file=>readFileSync(new URL(file,here))
const output={stage,wire,tool,code:hash(readFileSync(import.meta.filename)),checks:[]}
const meta=JSON.parse(readFileSync(new URL('../../../../../../wireVM-webmeet/runs/review/'+stage+'/stage.json',import.meta.url)))
assert([stage,wire,tool].every(k=>/^[a-z0-9-]+$/.test(k)))
function load(key,mode,suite){
  const name=[key,mode,suite].join('/')
  const header=read(name+'.json'),h=JSON.parse(header)
  const raw=gunzipSync(read(name+'.jsonl.gz'))
  assert.equal(h.raw,hash(raw))
  const observations=raw.toString().trimEnd().split('\n').map(JSON.parse)
  assert.equal(observations.length,h.n)
  assert.equal(h.mode,mode)
  assert.equal(h.suite,suite)
  return {header:hash(header),h,observations}
}
for(const [mode,base] of [['toolVSS',tool],['wireVSS',wire]]){
  for(const suite of ['controls','independent','dependent','owner','stories']){
    const a=load(base,mode,suite),b=load(stage,mode,suite)
    for(const k of ['cases','reference','code','n','weights'])assert.deepEqual(a.h[k],b.h[k],k)
    assert.equal(b.h.release,meta.release)
    assert.equal(a.h.assets['build/nlu/rvss.zip'],b.h.assets['build/nlu/rvss.zip'])
    const differences=[]
    for(const [i,r] of a.observations.entries()){
      const s=b.observations[i]
      assert.equal(r.id,s.id)
      assert.equal(r.say,s.say)
      const keys=new Set([...Object.keys(r),...Object.keys(s)])
      keys.delete('readingMs');keys.delete('generationMs')
      const changed=[...keys].filter(key=>!same(r[key],s[key]))
      if(changed.length)differences.push([r.id,changed])
    }
    output.checks.push({mode,suite,source:a.header,staged:b.header,n:b.h.n,differences})
    console.log(mode,suite,b.h.n,differences.length)
  }
}
output.inventory=meta.digest
output.release=meta.release
const file=new URL(stage+'/comparisons.json',here)
const text=JSON.stringify(output,null,2)+'\n'
if(existsSync(file))assert.equal(readFileSync(file,'utf8'),text)
else writeFileSync(file,text,{flag:'wx'})
assert(output.checks.every(t=>t.differences.length===0),'Different prediction, receipt or board')
