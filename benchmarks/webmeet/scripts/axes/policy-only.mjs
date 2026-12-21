// Raw axis classification diagnostic. Only soplang-nlu wires enter the axis network.
// Neither the old discovery activity nor any cue table participates in this run.
import assert from 'node:assert/strict'
import {createHash} from 'node:crypto'
import {readFile,writeFile,mkdir} from 'node:fs/promises'
import {join} from 'node:path'
import {gzipSync} from 'node:zlib'
import {caseDir,siteDir,root} from '../paths.mjs'
import manifest from '../../../../docs/build/manifest.mjs'
const docs=new URL('../../../../docs/',import.meta.url)
globalThis.fetch=async url=>{
  const file=new URL(url)
  assert(file.href.startsWith(docs.href))
  return new Response(await readFile(file))
}
const {createReader,rvss,brainvss}=await import('../../../../docs/build/nlu/soplang-nlu.mjs')
import {axisPolicy} from '../../../../../wireVM-webmeet/models/profiling/axes.mjs'
import {reading} from '../../../../../wireVM-webmeet/wireVMTools/common/wires.mjs'
import {parse} from '../../../../../wireVM-webmeet/wireVMTools/common/parser.mjs'

const out=process.argv[2]
await mkdir(out)
const models=join(root,'../../../wireVM-webmeet/models')
const dataset=join(root,'../../../sop-llm-dataset')
const sha=b=>createHash('sha256').update(new Uint8Array(b)).digest('hex')
const bytes=async p=>Uint8Array.from(await readFile(p)).buffer
const lines=b=>b.toString().trim().split('\n').map(JSON.parse)
const axes=JSON.parse(await readFile(join(dataset,'worlds/profiling/discovery/axes.json'))).flatMap(g=>g.axes.map(({id})=>({id})))
const wasm=await bytes(join(models,'common/assets/kernels.wasm'))
const cases=[],inputs={}
for(const file of ['stories/profiling','axes/blind','axes/fresh','conversations/discovery','conversations/challenge',
    'conversations/unseen','conversations/reserve','conversations/mixed']){
  const buffer=await readFile(join(caseDir,file+'.jsonl'))
  inputs[file]=sha(buffer)
  for(const entry of lines(buffer)){
    for(const [index,t] of (entry.turns??[entry]).entries()){
      if(!t.signals&&!t.stop&&!t.skip&&!t.quiet&&file!=='conversations/mixed')continue
      const expected=t.signals??[]
      assert(expected.every(k=>axes.some(({id})=>id===(k.startsWith('-')?k.slice(1):k))))
      cases.push({file,id:entry.id,index,say:t.say,expected})
    }
  }
}
const normalize=s=>s.toLowerCase().replace(/[^a-z0-9]+/g,' ').trim()
const save=(name,data)=>writeFile(join(out,name+'.jsonl.gz'),gzipSync(data.map(r=>JSON.stringify(r)+'\n').join('')),{flag:'wx'})
const report={inputs,wasm:sha(wasm),models:[]}
for(const [reader,strategy] of Object.entries({rvss,brainvss})){
  const file='nlu/'+reader+'.zip'
  const model=await bytes(join(siteDir,'build',file))
  assert.equal(sha(model),manifest.files[file].sha256)
  const engine=await createReader({strategy,readings:1,...(reader==='rvss'?{modelUrl:model}:{modelURL:model})})
  const syntax=[]
  try{
    for(const {file,id,index,say} of cases){
      let sop=null,error
      try{
        const proposal=await engine.propose(say)
        sop=proposal.candidates[0]?.sop??null
        if(!sop)error=proposal.error||'Missing reading'
      }catch(e){error=e.message}
      syntax.push({file,id,index,sop,error})
    }
  }finally{await engine.close()}
  await save(reader,syntax)
  const training=await readFile(join(dataset,'datasets/profiling/discovery/axes/v3',reader,'train.jsonl'))
  const known=new Set(lines(training).map(t=>normalize(t.text)))
  for(const mode of ['toolVSS','wireVSS']){
    const weights=await bytes(join(models,mode,'weights','axes-'+reader+'.zip'))
    const predict=await axisPolicy(weights,wasm,mode,manifest.versions[reader],axes)
    const outputs=[]
    const stats={}
    for(const [i,{file,id,index,say,expected}] of cases.entries()){
      let raw=null,error=syntax[i].error
      if(!error){
        const wires=reading(s=>parse(s,{ordered:true}).map(w=>({...w,slots:w.slots??[]})),syntax[i].sop)
        if(!wires.length||wires.length>=256)error='Unsupported wire count '+wires.length
        else raw=predict(wires)
      }
      if(raw)assert.equal(raw.independent,true)
      // Each independent binary head chooses between presence and absence.
      // Store the independent abstain score, even when a different head conflicts.
      const selected=raw?raw.ranked.filter(r=>r.probability>1-r.probability)
        .map(({axis,direction})=>(direction<0?'-':'')+axis.id):[]
      const hit=selected.filter(k=>expected.includes(k)).length
      const row={file,id,index,expected,selected,error,raw,trainingOverlap:known.has(normalize(say))}
      outputs.push(row)
      const s=stats[file]??={turns:0,errors:0,overlap:0,wanted:0,predicted:0,correct:0,exact:0,opposite:0,empty:0,topSignedHit:0,positiveTurns:0}
      s.turns++
      s.errors+=Number(!!error)
      s.overlap+=Number(row.trainingOverlap)
      s.wanted+=expected.length
      s.predicted+=selected.length
      s.correct+=hit
      s.exact+=Number(!error&&hit===expected.length&&hit===selected.length)
      s.opposite+=selected.filter(k=>expected.includes(k.startsWith('-')?k.slice(1):'-'+k)).length
      s.empty+=Number(!selected.length&&!error)
      if(expected.length){
        s.positiveTurns++
        const best=raw?.ranked[0]
        if(best&&expected.includes((best.direction<0?'-':'')+best.axis.id))s.topSignedHit++
      }
    }
    await save(reader+'-'+mode,outputs)
    const item={reader,mode,syntax:sha(model),weights:sha(weights),training:sha(training),stats}
    report.models.push(item)
    console.log(reader,mode,JSON.stringify(stats))
  }
}
await writeFile(join(out,'summary.json'),JSON.stringify(report,null,2)+'\n',{flag:'wx'})
