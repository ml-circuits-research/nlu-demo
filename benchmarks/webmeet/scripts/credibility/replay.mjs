import {caseDir,resultDir,siteDir} from '../paths.mjs'
import {readFile,writeFile,mkdir} from 'node:fs/promises'
import {join} from 'node:path'
import {createHash} from 'node:crypto'
import assert from 'node:assert/strict'
import manifest from '../../../../docs/model-comparison/webmeet.mjs'
import readers from '../../../../docs/build/manifest.mjs'
import {reading} from '../../../../docs/model-comparison/wireVMTools/common/wires.mjs'
import {parse} from '../../../../docs/model-comparison/wireVMTools/common/parser.mjs'
import {openDiscovery} from '../../../../docs/model-comparison/wireVMTools/profiling/discovery/open.mjs'
const [work,suite,reader,mode,run]=process.argv.slice(2)
assert.ok(['test','human','blind','fresh','challenge','unseen','reserve','scope','contrasts','holdout'].includes(suite))
const dir=join(work,'results',run)
await mkdir(dir,{recursive:true})
const lines=s=>s.trim().split('\n').map(JSON.parse)
const sha=s=>createHash('sha256').update(s).digest('hex')
const outside=['test','human'].includes(suite),single=['scope','contrasts','holdout'].includes(suite)
const path=outside?join(work,suite+'.jsonl'):join(caseDir,single||['fresh','blind'].includes(suite)?'axes':'conversations',suite+(single?'.json':'.jsonl'))
const raw=await readFile(path,'utf8')
if(suite==='test')assert.equal(sha(raw),'61dd85f84d362b1e5544928e4e71c285e24ea02b50e1e05503c106b3e2a102d5')
const inputs=single?JSON.parse(raw).map(([a,say,b],id)=>({id,turns:suite==='scope'?[{say,signals:Object.entries(b).filter(([,v])=>v).map(([k,v])=>(v<0?'-':'')+k)}]:suite==='contrasts'?[{say,signals:[a]},{say:b,signals:['-'+a]}]:[{say,signals:a?a.split(','):[]}]})):lines(raw)
const kind=reader==='mini'?'rvss':reader
const version=readers.versions[kind]
const [header,...cache]=lines(await readFile(join(outside?work:resultDir,'syntax',version,suite+'.jsonl'),'utf8'))
assert.equal(header.caseSHA,sha(raw))
assert.equal(header.sha,readers.files['nlu/'+kind+'.zip'].sha256)
const load=async path=>{
  const bytes=await readFile(join(siteDir,'model-comparison',path))
  assert.equal(sha(bytes),manifest.profileAssets[path])
  if(reader!=='mini')assert.ok(!path.includes('encoder.zip'))
  return Uint8Array.from(bytes).buffer
}
const game=await openDiscovery(load,()=>.25,mode,{reader:kind,version,lazy:true})
const output=[]
for(const [i,c] of inputs.entries()){
  game.control({action:'clear'})
  assert.equal(c.id,cache[i].id)
  const turns=[]
  for(const [j,t] of c.turns.entries()){
    if(single)game.control({action:'clear'})
    const sop=cache[i].turns[j]
    const wires=sop?reading(s=>parse(s,{ordered:true}).map(w=>({...w,slots:w.slots??[]})),sop):[]
    const reply=await game.message(t.say,reader==='mini'?'mini':mode,wires)
    const actual={}
    for(const r of reply?.records??[]){
      assert.ok(t.say.includes(r.quote))
      actual[r.axis]=Math.sign(r.value)
    }
    turns.push({actual,reply:reply?.text??'',missing:reader!=='mini'&&!sop})
  }
  output.push({id:c.id,turns})
}
const file=join(dir,reader+'-'+mode+'-'+suite+'.jsonl')
const body=output.map(r=>JSON.stringify(r)).join('\n')+'\n'
await writeFile(file,body)
await writeFile(file+'.meta.json',JSON.stringify({build:manifest.build,reader,mode,version,sourceSHA:sha(raw),outputSHA:sha(body)})+'\n')
if(suite!=='human'){
  const {score}=await import('./score.mjs')
  console.log(reader,mode,suite,score(inputs,output).summary)
}
