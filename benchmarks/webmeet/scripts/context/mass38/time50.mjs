// Run via pworker. Intercept every request using local bytes. No network or server.
import {readFile,mkdir,writeFile} from 'node:fs/promises'
import {resolve,join,sep} from 'node:path'
import {pathToFileURL,fileURLToPath} from 'node:url'
import {cpus} from 'node:os'
import {createHash} from 'node:crypto'
import assert from 'node:assert/strict'
const {chromium}=await import(process.env.PLAYWRIGHT_PATH?pathToFileURL(process.env.PLAYWRIGHT_PATH):'playwright-core')
const [mode,build,reviewDir]=process.argv.slice(2)
assert(['wireVSS','toolVSS'].includes(mode)&&['pages','balanced45'].includes(build))
const web=fileURLToPath(new URL('../../../',import.meta.url))
const docs=resolve(web,'../../docs')
const root=build==='pages'?docs:resolve(reviewDir,'docs')
const out=join(web,'results/context/mass38/time50')
await mkdir(out,{recursive:true})
const demo=await readFile(join(docs,'demos.json'))
const facts=await readFile(join(web,'cases/conversations/knowledge.jsonl'))
const cases=JSON.parse(demo).slice(0,3)
cases.push({id:'knowledge',turns:facts.toString().trim().split('\n').map(JSON.parse).filter(r=>r.turns.length===1).slice(0,10).map(r=>({say:r.turns[0].say}))})
const sha=x=>createHash('sha256').update(x).digest('hex')
const origin='https://timing.invalid/'
const browser=await chromium.launch({headless:true,executablePath:process.env.CHROMIUM??'/usr/bin/chromium'})
try{
  const page=await browser.newPage()
  const assets={}
  page.on('pageerror',e=>console.error(e))
  await page.route('**/*',async route=>{
    const u=new URL(route.request().url())
    if(u.origin+'/'!==origin)return route.abort()
    if(u.pathname==='/')return route.fulfill({contentType:'text/html',body:'<!doctype html><meta charset="utf-8">'})
    if(u.pathname==='/favicon.ico')return route.fulfill({status:204})
    const p=resolve(root,'.'+u.pathname)
    assert(p.startsWith(root+sep))
    const bytes=await readFile(p)
    assets[u.pathname]=sha(bytes)
    return route.fulfill({body:bytes,contentType:p.endsWith('.mjs')?'text/javascript':'application/octet-stream'})
  })
  await page.goto(origin)
  const result=await page.evaluate(async ({mode,cases})=>{
    const began=performance.now()
    const {createSession}=await import('./session.mjs')
    const session=await createSession('rvss','browser',()=>{},mode)
    const load=performance.now()-began
    const rows=[]
    try{
      for(const c of cases){
        session.reset([])
        let committed=0
        for(const [i,{say}] of c.turns.entries()){
          const mark=performance.now()
          const answer=await session.respond(say)
          const ms=performance.now()-mark
          const {readingMs,generationMs,modelInvoked,status,decisions,program,text}=answer
          rows.push({id:c.id,turn:i+1,priorCommits:committed,say,ms,readingMs,generationMs,modelInvoked,status,decisions,program,text})
          if(status!=='refused')committed++
        }
      }
      return {load,rows}
    }finally{await session.close()}
  },{mode,cases:cases.map(c=>({id:c.id,turns:c.turns.map(({say})=>({say}))}))})
  const info={mode,build,chromium:browser.version(),cpu:cpus()[0].model,script:sha(await readFile(import.meta.filename)),demo:sha(demo),facts:sha(facts),assets,...result}
  await writeFile(join(out,build+'-'+mode+'.json'),JSON.stringify(info,null,2)+'\n',{flag:'wx'})
  console.log(mode,build,info.load,info.rows.length,info.rows.filter(r=>r.status!=='refused').length)
}finally{await browser.close()}
