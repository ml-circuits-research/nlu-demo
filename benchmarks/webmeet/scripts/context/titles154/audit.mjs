// Post-hoc analysis of signed development records. Never runs a model or editor.
import assert from 'node:assert/strict'
import {createHash} from 'node:crypto'
import {basename,resolve,join} from 'node:path'
import {fileURLToPath} from 'node:url'
import {mkdirSync,readFileSync,writeFileSync,existsSync} from 'node:fs'
import {gzipSync,gunzipSync} from 'node:zlib'
import {readArchive,contrast} from '../endpoints150/archive.mjs'
import {hash,header,json,sha} from '../order108/io.mjs'
import {projector} from '../capacity117/offered.mjs'
import {assignment,measure} from './evidence.mjs'
import {check,paired,record} from './tables.mjs'
import {report} from './report.mjs'
import {follow} from './follow.mjs'

const protocol='a46e5350ee7a195335d8e3f0b7c45cedf05fd74e8250a5ae3383adec96cd0d25'
const paths=['audit.mjs','evidence.mjs','tables.mjs','report.mjs','follow.mjs',
  '../endpoints150/archive.mjs','../networks115/io.mjs','../sketch139/io.mjs','../order108/io.mjs',
  '../capacity117/offered.mjs','../capacity117/trace.mjs','../capacity117/capacity.mjs',
  '../../../../../../wireVM-webmeet/tools/simulation/spans132/literals.mjs',
  '../../../../../../wireVM-webmeet/models/common/encoder.mjs',
  '../../../../../../wireVM-webmeet/wireVMTools/common/state-profile.mjs']
const pins=()=>Object.fromEntries(paths.map(path=>[path,hash(new URL(path,import.meta.url))]))

export async function analyze(root,specs){
  assert.equal(hash(new URL('PROTOCOL.md',import.meta.url)),protocol)
  const projections=new Map(),locks=Object.create(null)
  const code=pins()
  for(const spec of specs){
    const dir=resolve(root,spec.split('=')[0]),name=basename(dir)
    const p=json(header(dir,0,'actual')).policy
    assert(p.mode==='wireVSS'&&p.condition==='input4'&&p.variant==='joint93')
    assert(!p.relation&&!p.quantity&&!p.endpointHints&&!p.targetHints&&!p.segmentValues)
    const tool=await projector(p)
    projections.set(name,tool)
    locks[name]={hashes:tool.lock,notPinnedInOriginal:Object.keys(tool.lock).filter(k=>!p.sources[k])}
  }
  const hashRaw=createHash('sha256'),members=[]
  const results=Object.create(null),comparisons=new Map()
  let plain='',packet=-1
  function flush(){
    if(!plain)return
    hashRaw.update(plain)
    members.push(gzipSync(plain,{level:9}))
    plain=''
  }
  const population=readArchive('sketch139',root,specs,(q,p,i,j,entries)=>{
    if(i!==packet){flush();packet=i}
    const info=assignment(q,p,i,j)
    const outcomes=Object.create(null)
    for(const {name,run,grade} of entries){
      const recordData=results[name]??={follow:{}}
      const output=measure(q,p,info,run,grade,projections.get(name))
      outcomes[name]=output
      record(recordData,info,output)
      follow(recordData.follow,info,output)
    }
    for(const [index,{name:before}] of entries.entries())for(const {name:after} of entries.slice(index+1)){
      const id=JSON.stringify([before,after])
      if(!comparisons.has(id))comparisons.set(id,{before,after})
      paired(comparisons.get(id),info,outcomes[before],outcomes[after])
    }
    plain+=JSON.stringify({assignment:info,outcomes})+'\n'
  })
  flush()
  for(const model of Object.values(results))check(model,population)
  const pairs=[...comparisons.values()]
  const meta=name=>population.stages.find(stage=>stage.name===name)
  for(const item of pairs){
    item.difference=contrast(meta(item.before),meta(item.after))
    assert.equal(item.titles.all.assigned,9007)
    assert.equal(item.turns.all.assigned,2215)
    const x=item.titles.all.hit
    assert.equal(item.turns.all.delta.hits,(x.gained??0)-(x.lost??0))
  }
  assert.deepEqual(pins(),code)
  const doc={study:'titles154',visibility:'development',protocol,code,locks,population,results,pairs,
    raw:{rows:population.assigned,sha256:hashRaw.digest('hex')}}
  const markdown=report(doc)
  doc.report=sha(markdown)
  return {doc,markdown,raw:Buffer.concat(members)}
}

async function main(){
  const args=process.argv.slice(2),verify=args.at(-1)==='--verify'
  if(verify)args.pop()
  const [root,out,...runs]=args
  assert(root&&out&&runs.length&&runs.every(k=>!k.startsWith('--')),
    'Usage: node audit.mjs ROOT OUTPUT RUN[=SCORE@COLUMN] [SECOND ...] [--verify]')
  assert(verify||!existsSync(out),'Output already exists. Verify it or use a fresh output directory.')
  const {doc,markdown,raw}=await analyze(root,runs)
  const body=JSON.stringify(doc,null,2)+'\n'
  const file=join(out,'summary.json'),md=join(out,'report.md'),evidence=join(out,'rows.jsonl.gz')
  if(verify){
    assert.equal(hash(file),sha(body))
    assert.equal(hash(md),doc.report)
    assert.equal(sha(gunzipSync(readFileSync(evidence))),doc.raw.sha256)
  }else{
    mkdirSync(out)
    writeFileSync(md,markdown,{flag:'wx'})
    writeFileSync(file,body,{flag:'wx'})
    writeFileSync(evidence,raw,{flag:'wx'})
  }
  console.log(JSON.stringify({out,verify,summary:sha(body),raw:doc.raw,report:doc.report,
    stages:Object.entries(doc.results).map(([name,g])=>({name,hits:g.titles.all.hits,
      misses:g.titles.all.missPath,capacity:g.turns.all.capacity}))}))
}
if(process.argv[1]&&resolve(process.argv[1])===fileURLToPath(import.meta.url))await main()
