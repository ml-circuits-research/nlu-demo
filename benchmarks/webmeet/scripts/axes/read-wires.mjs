// Record the syntax-only input independently of the profile activity.
// Use exactly the reader and spelling setting used for the conversation run.
import {root,caseDir,resultDir} from '../paths.mjs'
import {readFile,writeFile,mkdir} from 'node:fs/promises'
import {join} from 'node:path'
import {pathToFileURL} from 'node:url'
import {createHash} from 'node:crypto'
import {samples,sentiment,controls} from './axis-examples.mjs'
import assert from 'node:assert/strict'
const {chromium}=await import(process.env.PLAYWRIGHT_PATH?pathToFileURL(process.env.PLAYWRIGHT_PATH):'playwright-core')
const browser=await chromium.launch({executablePath:process.env.CHROMIUM??'/usr/bin/chromium',headless:true})
try{
  const kind=process.env.READER??'rvss'
  assert.ok(['rvss','brainvss'].includes(kind))
  const pages=await Promise.all(Array.from({length:Number(process.env.JOBS??2)},async()=>{
  const page=await browser.newPage()
  await page.goto('https://ml-circuits-research.github.io/nlu-demo/guide.html')
  const meta=await page.evaluate(async kind=>{
    const {default:manifest}=await import('./build/manifest.mjs')
    const nlu=await import('./build/nlu/soplang-nlu.mjs')
    const response=await fetch('./build/nlu/'+kind+'.zip')
    const modelUrl=await response.arrayBuffer()
    const sha=Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256',modelUrl)),b=>b.toString(16).padStart(2,'0')).join('')
    if(sha!==manifest.files['nlu/'+kind+'.zip'].sha256)throw Error('Reader mismatch')
    window.reader=await nlu.createReader({strategy:nlu[kind],readings:1,...(kind==='rvss'?{modelUrl}:{modelURL:modelUrl})})
    return {reader:manifest.versions[kind],sha,bytes:modelUrl.byteLength}
  },kind)
  return {page,meta}
  }))
  const {meta}=pages[0]
  for(const p of pages)assert.deepEqual(p.meta,meta)
  const external=process.env.WEBMEET_INPUTS
  const target=join(external??resultDir,'syntax',meta.reader)
  await mkdir(target,{recursive:true})
  const requested=process.argv.slice(2)
  for(const name of requested.length?requested:['discovery','challenge','unseen','reserve','mixed','scope','contrasts','training','sentiment','controls','holdout']){
    assert.match(name,/^[a-z]+$/)
    let raw
    if(external)raw=await readFile(join(external,name+'.jsonl'),'utf8')
    else if(name==='stories')raw=await readFile(join(root,'../../../sop-llm-dataset/datasets/profiling/discovery/axes/v2/stories.jsonl'),'utf8')
    else if(['training','sentiment','controls'].includes(name)){
      raw=({training:samples,sentiment,controls}[name]).map(c=>JSON.stringify(c)).join('\n')
    }else{
      const single=['scope','contrasts','holdout'].includes(name)
      const suite=single||['blind','fresh'].includes(name)?'axes':'conversations'
      raw=await readFile(join(caseDir,suite,name+(single?'.json':'.jsonl')),'utf8')
    }
    const cases=external?raw.trim().split('\n').map(JSON.parse):name==='stories'?raw.trim().split('\n').map((r,id)=>({id,turns:[{say:JSON.parse(r).text}]})):['scope','contrasts','holdout'].includes(name)?JSON.parse(raw).map((r,id)=>({id,turns:r.slice(1,name==='contrasts'?3:2).map(say=>({say}))})):raw.trim().split('\n').map(JSON.parse)
    const results=[{...meta,suite:name,caseSHA:createHash('sha256').update(raw).digest('hex')}]
    let prior=[]
    if(name==='stories'||external){
      try{
        const [stored,...rows]=(await readFile(join(target,name+'.jsonl'),'utf8')).trim().split('\n').map(JSON.parse)
        const prefix=raw.split('\n').slice(0,rows.length).join('\n')+'\n'
        if(stored.sha===meta.sha&&stored.caseSHA===createHash('sha256').update(prefix).digest('hex'))prior=rows
      }catch(e){if(e.code!=='ENOENT')throw e}
    }
    const queue=cases.flatMap((c,i)=>{
      if(prior[i]){results.push(prior[i]);return []}
      results.push({id:c.id,turns:Array(c.turns.length)})
      return c.turns.map(({say},j)=>({i,j,say}))
    })
    await Promise.all(pages.map(async({page})=>{
    while(queue.length){
      const batch=queue.splice(0,6)
      const turns=await page.evaluate(async lines=>{
        const out=[]
        for(const text of lines){
          try{
            const r=await window.reader.propose(text)
            out.push(r.candidates[0]?.sop??null)
          }catch{out.push(null)}
        }
        return out
      },batch.map(t=>t.say))
      for(const [j,t] of batch.entries())results[t.i+1].turns[t.j]=turns[j]
    }
    }))
    await writeFile(join(target,name+'.jsonl'),results.map(x=>JSON.stringify(x)).join('\n')+'\n')
    console.log(meta.reader,name,results.length-1)
  }
  await Promise.all(pages.map(({page})=>page.evaluate(()=>window.reader.close())))
}finally{await browser.close()}
