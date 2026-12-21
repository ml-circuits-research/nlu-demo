// Replay the same visible visitor stories in Chromium. The policy chooses its own questions.
// Stories were written for bank prompts, so this measures replay, not adaptive human responses.
import {resolve,extname,join} from 'node:path'
import {pathToFileURL} from 'node:url'
import assert from 'node:assert/strict'
import {readFile,mkdir,writeFile} from 'node:fs/promises'
import {createHash} from 'node:crypto'
import {interview} from './interview.mjs'
import {root,siteDir} from '../paths.mjs'
const {chromium}=await import(process.env.PLAYWRIGHT_PATH?pathToFileURL(process.env.PLAYWRIGHT_PATH):'playwright-core')
const url='https://ml-circuits-research.github.io/nlu-demo/'
const out=resolve(process.argv[2])
const source=join(root,'../../../sop-llm-dataset/datasets/profiling/interview-v1')
const visitors=[]
for(const file of ['agent-data.jsonl','agent-transfer.jsonl']){
  for(const line of (await readFile(join(source,file),'utf8')).trim().split('\n')){
    const v=JSON.parse(line)
    if(v.split==='dev')visitors.push(v)
  }
}
const digest=x=>createHash('sha256').update(JSON.stringify(x)).digest('hex')
const browser=await chromium.launch({executablePath:process.env.CHROMIUM??'/usr/bin/chromium',headless:true})
const report={}
try{
  await mkdir(out)
  const page=await browser.newPage({viewport:{width:390,height:844}})
  await page.route(url+'**',async route=>{
    const path=resolve(siteDir,decodeURIComponent(new URL(route.request().url()).pathname.slice(new URL(url).pathname.length)))
    assert(path.startsWith(resolve(siteDir)))
    if(path===resolve(siteDir))return route.fulfill({contentType:'text/html',body:'<!doctype html><html lang="en"></html>'})
    const mime={'.mjs':'text/javascript','.json':'application/json','.wasm':'application/wasm'}
    await route.fulfill({body:await readFile(path),contentType:mime[extname(path)]??'application/octet-stream'})
  })
  await page.goto(url)
  for(const mode of ['toolVSS','wireVSS']){
    const model=await page.evaluate(async mode=>{
      const {createSession}=await import('./session.mjs')
      const {default:meta}=await import('./model-comparison/webmeet.mjs')
      window.chat=await createSession('rvss','browser',()=>{},mode)
      return meta.interview[mode]
    },mode)
    const traces=[],total={}
    for(const v of visitors){
      await page.evaluate(()=>window.chat.reset([]))
      const transcript=[],turns=[],predictions=[],records=[]
      for(const {say,axis} of v.turns){
        const row=await page.evaluate(async text=>{
          const reply=await window.chat.respond(text)
          const {status,decision,program,input,readingMs,generationMs,text:answer,modelInvoked,trace}=reply
          const state=window.chat.snapshot().modules.profiling
          return {status,decision,program,input,readingMs,generationMs,answer,modelInvoked,trace,state}
        },say)
        const asked=row.state.questions.length-(records.at(-1)?.state.questions.length??0)
        transcript.push([say,row.answer])
        const prefixSHA256=digest(transcript)
        turns.push({prefixSHA256,questions:asked})
        predictions.push({prefixSHA256,scores:row.state.axes})
        records.push({say,writtenFor:axis,askedPreviously:records.at(-1)?.state.questions.at(-1)?.axis??null,...row})
      }
      const result=interview({reference:v.reference,turns,strategies:{[mode]:predictions}})
      traces.push({id:v.id,model,records,result})
      for(const row of result.rows.filter(r=>r.strategy===mode)){
        const t=total[row.replies]??={}
        for(const k of ['questions','dimensions','scored','sameDirection','opposite','neutralMismatch','absoluteErrorSum'])t[k]=(t[k]??0)+row[k]
      }
      console.log(mode,v.id,records.map(t=>t.state.observations.length),records.filter(t=>t.status==='refused').map(t=>t.answer))
    }
    const all=traces.flatMap(t=>t.records)
    const ms=all.map(t=>t.generationMs).sort((a,b)=>a-b)
    report[mode]={model,browser:browser.version(),visitors:visitors.length,turns:all.length,
      invoked:all.filter(t=>t.modelInvoked).length,rejected:all.filter(t=>t.status==='refused').length,
      aligned:all.filter(t=>t.writtenFor===t.askedPreviously).length,
      overflow:all.filter(t=>t.answer.includes('position budget')).length,
      medianMs:ms[Math.floor(ms.length/2)],maxMs:ms.at(-1),total}
    await writeFile(join(out,mode+'.jsonl'),traces.map(t=>JSON.stringify(t)).join('\n')+'\n',{flag:'wx'})
    await page.evaluate(()=>window.chat.close())
  }
  await writeFile(join(out,'browser.json'),JSON.stringify(report,null,2)+'\n',{flag:'wx'})
  console.log(JSON.stringify(report))
}finally{await browser.close()}
