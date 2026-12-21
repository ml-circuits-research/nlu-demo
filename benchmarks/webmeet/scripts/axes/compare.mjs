// Replay the same serialized syntax used by GitHub Pages. A null reading never earns a hit.
import {caseDir,resultDir,siteDir} from '../paths.mjs'
import assert from 'node:assert/strict'
import {readFile,writeFile,mkdir} from 'node:fs/promises'
import {join} from 'node:path'
import {createHash} from 'node:crypto'
import release from '../../../../docs/model-comparison/webmeet.mjs'
import site from '../../../../docs/build/manifest.mjs'
import {reading} from '../../../../docs/model-comparison/wireVMTools/common/wires.mjs'
import {parse} from '../../../../docs/model-comparison/wireVMTools/common/parser.mjs'
import {openDiscovery} from '../../../../docs/model-comparison/wireVMTools/profiling/discovery/open.mjs'
import {sentenceEncoder} from '../../../../docs/model-comparison/models/profiling/encoder.mjs'
import {axisPolicy} from '../../../../docs/model-comparison/models/profiling/axes.mjs'
const work=process.argv[2]
const initial=process.argv.includes('--initial'),blind=process.argv.includes('--blind')
const replication=process.argv.includes('--replicate')
assert.ok(!(replication&&process.argv.includes('--site')))
const dir=join(replication?work:join(resultDir,'axes',release.build),(initial?'axes-v1':'axes')+(blind?'-blind':''))
await mkdir(dir,{recursive:true})
const file=async path=>Uint8Array.from(await readFile(path)).buffer
const load=async key=>{
  if(initial||replication){
    if(key.includes('terms-'))return file(join(work,key.split('/').at(-1)))
    if(key.includes('weights/axes-'))return file(join(work,key.split('/')[1]+'-'+key.split('axes-')[1]))
  }
  const bytes=await file(join(siteDir,'model-comparison',key))
  assert.equal(createHash('sha256').update(new Uint8Array(bytes)).digest('hex'),release.profileAssets[key])
  return bytes
}
const {rows,labels,stamp}=JSON.parse(await readFile(join(work,'manifest.json')))
const mini=new Float32Array(await file(join(work,'mini.f32')))
assert.equal(JSON.parse(await readFile(join(work,'mini.json'))).stamp,stamp)
const blindPath=join(caseDir,'axes','blind.jsonl')
const blindRaw=blind?await readFile(blindPath,'utf8'):''
const test=blind?blindRaw.trim().split('\n').map(JSON.parse).flatMap(c=>c.turns.map((t,j)=>({
  suite:'blind',text:t.say,id:c.id,j,signals:Object.fromEntries(t.signals.map(k=>[k.replace(/^-/u,''),k.startsWith('-')?-1:1]))
}))):rows.map((r,i)=>({...r,i})).filter(r=>!r.train)
for(const row of test)for(const k in row.signals)assert.ok(labels.includes(k),k)
const embed=blind?await sentenceEncoder(await load('models/profiling/weights/encoder.zip'),await load('build/kernels.wasm')):null
const key=s=>s.toLowerCase().replace(/[^a-z0-9]+/g,' ').trim()
const train=new Set(rows.filter(r=>r.train&&!r.omit).map(r=>key(r.text)))
assert.ok(test.every(r=>!train.has(key(r.text))))
const cases={}
for(const [reader,version] of Object.entries({rvss:site.versions.rvss,brainvss:site.versions.brainvss})){
  const map=cases[reader]=new Map()
  for(const name of new Set(test.map(r=>r.suite))){
    const raw=await readFile(join(resultDir,'syntax',version,name+'.jsonl'),'utf8')
    const [meta,...cs]=raw.trim().split('\n').map(JSON.parse)
    if(blind)assert.equal(meta.caseSHA,createHash('sha256').update(blindRaw).digest('hex'))
    assert.equal(site.files['nlu/'+reader+'.zip'].sha256,meta.sha)
    for(const {turns,id} of cs)map.set(name+'/'+id,turns.map(s=>s&&reading(t=>parse(t,{ordered:true}).map(w=>({...w,slots:w.slots??[]})),s)))
  }
}
const all=[],modes=['toolVSS','wireVSS']
async function compare(name,reader,mode,matched=false){
  const loaded=new Set()
  const game=await openDiscovery(async path=>{loaded.add(path);return load(path)},()=>.25,mode,{reader,version:site.versions[reader],lazy:true})
  const control=matched&&await axisPolicy(await file(join(work,mode+'-mini.zip')),await load('build/kernels.wasm'),mode,'mini',labels.map(id=>({id})))
  const output=[]
  let group
  for(const {suite,text,signals,id,j,i} of test){
    const session=suite+'/'+id
    if(group!==session||['contrasts','scope','holdout'].includes(suite))game.control({action:'clear'})
    group=session
    const wires=cases[reader]?.get(session)[j]
    const missing=reader!=='mini'&&!wires
    let actual={},reply
    if(matched){
      const {ranked,abstain}=control(blind?embed(text):mini.slice(384*i,384*i+384))
      for(const x of ranked.slice(0,2)){
        if(x.probability>=.2&&x.probability>abstain)actual[x.axis.id]=Math.sign(x.direction)
      }
    }else{
      const ans=await game.message(text,reader==='mini'?'mini':mode,wires??[])
      reply=ans?.text
      for(const r of ans?.records??[]){
        assert.ok(text.includes(r.quote))
        actual[r.axis]=Math.sign(r.value)
      }
    }
    output.push({suite,id,j,text,signals,actual,missing,reply})
  }
  if(reader!=='mini')assert.ok(![...loaded].some(v=>v.includes('encoder.zip')||v.includes('semantics.json')||v.includes('discovery.zip')))
  const metrics={}
  for(const s of blind?['blind']:['holdout','contrasts','scope','fresh','discovery','mixed','challenge','unseen','reserve']){
    const data=output.filter(r=>r.suite===s)
    const m=metrics[s]={n:data.length,targets:0,hits:0,extras:0,opposite:0,miss:0,success:0,exact:0,quiet:0,falseChanges:0,missing:0}
    for(const {signals,actual,missing} of data){
      let ok=!missing
      if(missing)m.missing++
      const labels=Object.keys(signals).filter(k=>signals[k])
      const extras=Object.keys(actual).filter(k=>!signals[k]).length
      if(!labels.length){
        m.quiet++
        if(Object.keys(actual).length){m.falseChanges++;ok=false}
      }
      for(const k of labels){
        m.targets++
        if(actual[k]===signals[k])m.hits++
        else{ok=false;if(actual[k])m.opposite++;else m.miss++}
      }
      m.extras+=extras
      if(ok)m.success++
      if(ok&&!extras)m.exact++
    }
  }
  const result={name,reader,mode,matched,metrics}
  all.push(result)
  await writeFile(join(dir,name+'.jsonl'),output.map(x=>JSON.stringify(x)).join('\n')+'\n')
  console.log(name,...Object.entries(metrics).slice(0,4).map(([k,m])=>k+' '+m.success+'/'+m.n+' ('+m.extras+' extra)'))
}
for(const reader of ['rvss','brainvss'])for(const mode of modes)await compare(reader+'-'+mode,reader,mode)
for(const mode of modes)await compare('MiniLM-trained-'+mode,'mini',mode,true)
if(!initial&&!replication)for(const mode of modes)await compare('MiniLM-'+mode,'mini',mode)
const data={build:release.build,stamp,train:train.size,all}
const report=['# Axis comparison · '+release.build,'','One shared training set with '+train.size+' distinct sentences. The four wire options use only SOP syntax for prediction, including a sparse estimate from observed literals. The two MiniLM-trained rows swap in the frozen MiniLM embedding before fitting the same VSS sequence architectures. MiniLM rows with no “trained” qualifier use the original chat detector and rules. Inspect the individual JSONL files for every prediction.','','A success requires every named axis with the correct direction, or silence on a control. Exact also rejects any extra observation. Unlabelled observations are not necessarily false. An empty reading fails the turn. A wrong direction is counted separately from a missing prediction. The displayed chat can still hand off a non-profile turn to its regular model.','']
for(const s of Object.keys(all[0].metrics)){
  report.push('## '+s,'','| Strategy | Success | Exact | Signed targets | Wrong direction | Missing target | Extra | Changed controls | No syntax |','|---|---:|---:|---:|---:|---:|---:|---:|---:|')
  for(const r of all){
    const m=r.metrics[s]
    report.push('| '+['['+r.name+']('+r.name+'.jsonl)',m.success+'/'+m.n,m.exact+'/'+m.n,m.hits+'/'+m.targets,m.opposite,m.miss,m.extras,m.quiet?m.falseChanges+'/'+m.quiet:'—',m.missing].join(' | ')+' |')
  }
  report.push('')
}
await writeFile(join(dir,'REPORT.md'),report.join('\n'))
await writeFile(join(dir,'scores.json'),JSON.stringify(data,null,2)+'\n')
if(process.argv.includes('--site'))await writeFile(join(siteDir,'benchmark/'+((initial?'axes-v1':'axes')+(blind?'-blind':'')+'.json')),JSON.stringify(data)+'\n')
