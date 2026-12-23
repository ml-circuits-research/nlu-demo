// Offline only. No creation or modification of candidate, cache, labels or scorer.
import assert from 'node:assert/strict'
import {createHash} from 'node:crypto'
import {join,resolve} from 'node:path'
import {fileURLToPath} from 'node:url'
import {mkdirSync,writeFileSync,readFileSync} from 'node:fs'
import {gzipSync,gunzipSync} from 'node:zlib'
import {hash,sha} from '../order108/io.mjs'
import {contrast,readArchive} from './archive.mjs'
import {assign,measure} from './observe.mjs'
import {check,compareRuns,record} from './tables.mjs'
import {markdown} from './report.mjs'

const protocol='7a64188ffeb674ae3fc130915b69e858108dccbbb3464beafdd364165a1fbfc2'
const helpers={
  '../sketch139/io.mjs':'b4767ebb7bfb37913c2659e61eb890b6c910bd13eb8d687030b434caef17830c',
  '../networks115/io.mjs':'71f604b6a3f0f9130939fb11cd26883116d412f9afe453753b28dee2f55351f9',
  '../first145/trace.mjs':'2d3919a9b3f5b7f24a49ca17b8b4b7ed61087442aeda305827f02fb997ac415d',
  '../capacity117/trace.mjs':'ffb14017a7c20a8c573fbe00e9cd1defa91a632bd6fed8757889003b209c97c7',
  '../order108/io.mjs':'f74c205c9eebad6795ffc392c2e24953b226f652b9bb9464f0c56c27fba9ff0f',
  '../../../../../../wireVM-webmeet/tools/simulation/spans132/literals.mjs':
    '191bdf290c512d284baad7734cf5f3cffdb34c90daadd47c7973856cd0937442',
  '../../../../../../wireVM-webmeet/models/common/encoder.mjs':
    'c5df834b165f8c8b4458354b643bcc1e71028bd52b6e29e0c6b23466d1b94351',
  '../../../../../../wireVM-webmeet/wireVMTools/common/wires.mjs':
    '4f36b8fcf5adab58333347e9ec5e88c50cb831bbd86663e805eab7cb16f32016'
}

function pins(){
  assert.equal(hash(new URL('PROTOCOL.md',import.meta.url)),protocol)
  for(const [k,v] of Object.entries(helpers))assert.equal(hash(new URL(k,import.meta.url)),v,k)
  return Object.fromEntries(['audit','archive','observe','match','tables','report'].map(k=>
    [k+'.mjs',hash(new URL(k+'.mjs',import.meta.url))]))
}

export function analyze(panel,root,specs){
  const code=pins(),stages=Object.create(null),comparisons=new Map()
  let chunk='',previous=-1,n=0
  const digest=createHash('sha256'),chunks=[]
  function flush(){
    if(!chunk)return
    digest.update(chunk)
    chunks.push(gzipSync(chunk,{level:6}))
    chunk=''
  }
  const population=readArchive(panel,root,specs,(q,p,i,j,runs)=>{
    if(previous!==i){flush();previous=i}
    const assignment=assign(q,p,i,j)
    const outcomes=Object.create(null)
    for(const {name,run,grade} of runs){
      const observed=measure(q,p,assignment,run,grade)
      record(stages[name]??={},assignment,observed)
      outcomes[name]=observed
    }
    for(const [index,{name:before}] of runs.entries())for(const {name:after} of runs.slice(index+1)){
      const id=JSON.stringify([before,after])
      if(!comparisons.has(id))comparisons.set(id,{before,after})
      compareRuns(comparisons.get(id),assignment,outcomes[before],outcomes[after])
    }
    chunk+=JSON.stringify({assignment,outcomes})+'\n'
    n++
  })
  flush()
  assert.equal(n,population.assigned)
  for(const table of Object.values(stages))check(table,population)
  const pairs=[...comparisons.values()]
  const lookup=k=>population.stages.find(x=>x.name===k)
  for(const p of pairs){
    p.difference=contrast(lookup(p.before),lookup(p.after))
    assert.equal(p.turns.all.assigned,n)
    assert.equal(p.goals.all.assigned,population.arrows)
    const score=p.goals.all.correct??{}
    assert.equal(p.goals.all.paired,Object.values(score).reduce((a,b)=>a+b,0))
    assert.equal(p.turns.all.edgeDelta??0,(score.gained??0)-(score.lost??0))
  }
  const doc={study:'endpoints150',visibility:'development',protocol,code,helpers,population,
    stages,pairs,raw:{rows:n,sha256:digest.digest('hex')}}
  const report=markdown(doc)
  doc.report=sha(report)
  assert.deepEqual(pins(),code)
  return {doc,report,raw:Buffer.concat(chunks)}
}

function main(){
  const args=process.argv.slice(2),verify=args.at(-1)==='--verify'
  if(verify)args.pop()
  const [panel,root,out,...specs]=args
  assert(root&&out&&specs.length&&specs.every(k=>!k.startsWith('--')),
    'Usage: node audit.mjs PANEL ROOT OUTPUT RUN[=SCORE@FIELD] [RUN2 ...] [--verify]')
  const {doc,raw,report}=analyze(panel,root,specs)
  const body=JSON.stringify(doc,null,2)+'\n'
  const path=join(out,'summary.json'),md=join(out,'report.md'),details=join(out,'rows.jsonl.gz')
  if(verify){
    assert.equal(hash(path),sha(body))
    assert.equal(hash(md),doc.report)
    assert.equal(sha(gunzipSync(readFileSync(details))),doc.raw.sha256)
  }else{
    mkdirSync(out)
    writeFileSync(details,raw,{flag:'wx'})
    writeFileSync(md,report,{flag:'wx'})
    writeFileSync(path,body,{flag:'wx'})
  }
  console.log(JSON.stringify({panel,out,verify,protocol,rows:doc.raw,summary:sha(body),
    results:Object.entries(doc.stages).map(([name,t])=>({name,observed:t.goals.all.observed,
      hit:t.goals.all.hit,missing:t.goals.all.missingAny,attemptedSelf:t.turns.all.counts.self,
      pairedScoreAvailable:!!doc.population.stages.find(p=>p.name===name).archive}))}))
}

if(process.argv[1]&&resolve(process.argv[1])===fileURLToPath(import.meta.url))main()
