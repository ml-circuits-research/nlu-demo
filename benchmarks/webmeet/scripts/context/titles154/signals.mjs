// Post-hoc case and protected literal audit on already checked titles154 receipts.
import assert from 'node:assert/strict'
import {existsSync,readFileSync,writeFileSync,mkdirSync} from 'node:fs'
import {join} from 'node:path'
import {gunzipSync,gzipSync} from 'node:zlib'
import {hash,json,sha} from '../order108/io.mjs'
import {readArchive} from '../endpoints150/archive.mjs'
import {projector} from '../capacity117/offered.mjs'
import {countSource,observed} from './shape.mjs'

const args=process.argv.slice(2),verify=args.at(-1)==='--verify'
if(verify)args.pop()
const [root,titles,out,...specs]=args
assert(root&&titles&&out&&specs.length,'Usage: node signals.mjs ROOT TITLES OUTPUT RUN ... [--verify]')
const protocol='aeef654076c584e9bfacd1940137aecc6378f978ce1684988b97f7172ea658b5'
const code=Object.fromEntries(['signals.mjs','shape.mjs','SHAPES.md']
  .map(k=>[k,hash(new URL(k,import.meta.url))]))
assert.equal(code['SHAPES.md'],protocol)
assert(verify||!existsSync(out))
const file=join(titles,'summary.json'),data=json(file)
assert.equal(data.study,'titles154')
assert.equal(data.visibility,'development')
assert.equal(hash(join(titles,'report.md')),data.report)
for(const [name,digest] of Object.entries(data.code))assert.equal(hash(new URL(name,import.meta.url)),digest)
const text=gunzipSync(readFileSync(join(titles,'rows.jsonl.gz')))
assert.equal(sha(text),data.raw.sha256)
const lines=text.toString().trimEnd().split('\n')
assert.equal(lines.length,data.population.assigned)
const readers={},results={}
for(const {name,policy} of data.population.stages){
  readers[name]=await projector(policy)
  assert.deepEqual(readers[name].lock,data.locks[name].hashes)
  results[name]={}
}
const source={},outcomes=[]
const population=readArchive('sketch139',root,specs,(q,p,i,j,arms)=>{
  const {assignment:a,outcomes:x}=JSON.parse(lines[outcomes.length])
  assert.equal(q.id,a.id)
  assert.equal(a.packet,i)
  assert.equal(a.index,j)
  assert.deepEqual(a.goals.map(g=>g.name),p.nodes)
  countSource(source,q)
  const row={id:q.id,arms:{}}
  for(const {name,run} of arms){
    const view=x[name].observed?readers[name].read(q.whole,run):null
    row.arms[name]=observed(results[name],a,x[name],run,view)
  }
  outcomes.push(JSON.stringify(row)+'\n')
})
assert.deepEqual(population,data.population)
for(const [key,table] of Object.entries(results)){
  const prior=data.results[key]
  assert.equal(table.observed,prior.turns.all.observed)
  assert.equal(Object.values(table.titles).reduce((sum,x)=>sum+x.hit,0),prior.titles.all.hits)
  if(!table.unknownProjection){
    assert.equal(table.selected.attempts,prior.turns.all.calls.attempts)
    assert.equal(table.first.attempts,table.observed-prior.turns.all.facts.noAttempt)
    assert.equal(table.parts,prior.turns.all.parts.count)
    for(const scope of [table.all,table.withCall,table.withoutCall]){
      if(!scope)continue
      assert.equal(scope.candidates,(scope.others??0)+(scope.requested??0))
      for(const key of ['letterCase','plusFlags','plusGeometry']){
        const bin=scope[key]
        assert.equal((bin.mixedWithOther??0)+(bin.requestedOnly??0),scope.requested??0)
      }
    }
  }
}
const raw=outcomes.join(''),doc={study:'titles154-signals',visibility:'development',protocol,code,
  titles:{summary:hash(file),raw:data.raw.sha256},source,results,raw:{sha256:sha(raw),rows:outcomes.length}}
const body=JSON.stringify(doc,null,2)+'\n'
const summary=join(out,'summary.json'),evidence=join(out,'rows.jsonl.gz')
if(verify){
  assert.equal(hash(summary),sha(body))
  assert.equal(sha(gunzipSync(readFileSync(evidence))),doc.raw.sha256)
}else{
  mkdirSync(out)
  writeFileSync(summary,body,{flag:'wx'})
  writeFileSync(evidence,gzipSync(raw,{level:9}),{flag:'wx'})
}
console.log(JSON.stringify({out,verify,summary:sha(body),raw:doc.raw,source,stages:Object.keys(results)}))
