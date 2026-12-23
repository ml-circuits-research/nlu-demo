// Audit pre-existing frozen recordings, including the one broken host.
// No reader, model, or grading step runs in this script.
import assert from 'node:assert/strict'
import {readFileSync,writeFileSync} from 'node:fs'
import {createHash} from 'node:crypto'
import {gunzipSync} from 'node:zlib'
import {fileURLToPath} from 'node:url'
import {checkReview} from '../review-route.mjs'
const directory=new URL('../../../',import.meta.url)
const webmeet=new URL('../../../wireVM-webmeet/',directory)
const read=(name,root=directory)=>readFileSync(new URL(name,root))
const sha=value=>createHash('sha256').update(value).digest('hex')
const receipt=name=>JSON.parse(read(name))
const delivery='results/context/delivery99/'
const header=name=>JSON.parse(read('models/wireVSS/weights/candidates/mass38/wireVSS-mass38-'+name+'-731.json',webmeet))
const proof={scope:'Visible evidence only. Static check on actual review builds and completed Page recordings.',direct:{},sessions:[],lookup:[]}
const runs=['pairs96-wirevss-lead','pairs96-wirevss-reference','pairs96-joint105','targets94-joint105']
for(const name of runs){
  const stage=name.split('-')[0],expected=header(stage).sha256
  const path=new URL('runs/review/'+name+'/docs/',webmeet)
  const entry={name,expected}
  if(name==='pairs96-wirevss-lead'){
    await assert.rejects(checkReview(fileURLToPath(path),'wireVSS',expected),/Only the review studio/)
    entry.rejected=sha(read('session.mjs',path))
    const error=read('tests/lineage/simulation/pairs96/first-smoke-failed.txt',webmeet)
    assert(error.toString().includes('ERR_MODULE_NOT_FOUND'))
    entry.error=sha(error)
  }else{
    entry.final=await checkReview(fileURLToPath(path),'wireVSS',expected)
    if(name.endsWith('joint105')){
      entry.actual={}
      for(const suite of ['stories','owner']){
        const log=receipt(delivery+name+'/wireVSS/'+suite+'.json')
        assert.equal(log.weights,expected)
        assert.equal(log.assets['model-comparison/build/candidate.zip'],expected)
        assert(!Object.keys(log.assets).some(k=>k.includes('/wire-')))
        entry.actual[suite]={weights:log.weights,raw:log.raw}
      }
    }else{
      const log=read('tests/lineage/simulation/pairs96/smoke.jsonl',webmeet)
      assert.equal(JSON.parse(log.toString().split('\n')[0]).weights,expected)
      entry.smoke=sha(log)
    }
  }
  proof.sessions.push(entry)
}
for(const name of ['decomposition90/assembly','decomposition90/study92','decomposition90/study93',
    'decomposition90/study102','exchanges/panel','parameters79/measure','lookup41/evaluate']){
  const bytes=name.startsWith('lookup41/')?read('tools/simulation/'+name+'.mjs',webmeet):
    read('scripts/context/'+name+'.mjs')
  const body=bytes.toString()
  assert(body.includes('await loadCandidate(')&&!body.includes('session.mjs'))
  proof.direct[name]=sha(bytes)
}
const spec=JSON.parse(read('runs/review/blend86-pages99/docs/model-comparison/review.mjs',webmeet)
  .toString().slice('export default '.length))
assert.equal(spec.parameterRules.lookup,true)
assert(!spec.segmentValues)
const weights=header('blend86').sha256
function rows(site,suite){
  const path=delivery+site+'/wireVSS/'+suite
  const meta=receipt(path+'.json')
  const raw=gunzipSync(read(path+'.jsonl.gz'))
  assert.equal(meta.weights,weights)
  assert.equal(sha(raw),meta.raw)
  return {raw:meta.raw,data:raw.toString().trimEnd().split('\n').map(JSON.parse)}
}
proof.variables={weights,segmentValues:!!spec.segmentValues,pins:{}}
for(const suite of ['controls','independent','dependent','stories','owner']){
  const on=rows('blend86-pages99',suite),off=rows('staged99',suite)
  assert.equal(on.data.length,off.data.length)
  const stats={on:on.raw,off:off.raw,n:on.data.length,different:0,allLookups:0,selectedSpans:0}
  proof.variables.pins[suite]=stats
  for(const [i,r] of on.data.entries()){
    const prior=off.data[i]
    assert.equal(r.id,prior.id)
    assert.equal(r.say,prior.say)
    const resolution=x=>x.type==='tool.draw-find'&&x.resolution
    for(const q of r.receipts){
      if(q.type==='tool.draw-find')stats.allLookups++
      if(resolution(q)?.selected)stats.selectedSpans++
    }
    if(r.program===prior.program)continue
    stats.different++
    assert.deepEqual(r.before,prior.before)
    const changes=[]
    for(const [j,left] of r.receipts.entries()){
      const a=resolution(left),right=prior.receipts[j]
      if(!a||!right||right.type!==left.type)continue
      if(!a.overrode&&JSON.stringify(left.matches)===JSON.stringify(right.matches))continue
      changes.push({position:j+1,circuit:left.circuit,query:a.hint.query,effective:a.resolved.query,
        origin:a.selected??null,basis:a.reason,matchesBefore:right.matches,matchesAfter:left.matches})
    }
    proof.lookup.push({id:r.id,say:r.say,changes,before:prior.program,after:r.program,
      invoked:r.invoked&&prior.invoked,completeBefore:prior.success,completeAfter:r.success})
  }
}
const encoded=JSON.stringify(proof,null,2)+'\n'
const file=new URL('results/context/release105/audit.json',directory)
if(process.argv.includes('--write'))writeFileSync(file,encoded,{flag:'wx'})
else assert.equal(readFileSync(file,'utf8'),encoded)
console.log('Host cases',proof.sessions.length,'differences',proof.lookup.length,
  'selected',Object.values(proof.variables.pins).reduce((n,t)=>n+t.selectedSpans,0))
