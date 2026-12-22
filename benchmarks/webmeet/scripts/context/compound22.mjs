// Visible, user-facing diagnostics on the static Pages assets, with rVSS and rendering.
// No server, remote API or reference plan. Only the visitor text goes to respond().
import {resolve,extname,join} from 'node:path'
import {pathToFileURL} from 'node:url'
import assert from 'node:assert/strict'
import {readFile,open,mkdir} from 'node:fs/promises'
import {createHash} from 'node:crypto'
import {caseDir,resultDir,siteDir} from '../paths.mjs'
const {chromium}=await import(process.env.PLAYWRIGHT_PATH?pathToFileURL(process.env.PLAYWRIGHT_PATH):'playwright-core')
const url='https://ml-circuits-research.github.io/nlu-demo/'
const root=join(resultDir,'context/release-joint100')
const frozen=await readFile(join(caseDir,'context/compound22.json'))
const controls=JSON.parse(await readFile(join(caseDir,'model-only/controls.json')))
const probes=controls.slice(0,6).map(({board,messages},i)=>({id:'control-'+i,board,say:messages[0]}))
const samples=[...probes,...JSON.parse(frozen)]
const mode=process.argv[2]
assert(['toolVSS','wireVSS'].includes(mode))
const browser=await chromium.launch({executablePath:process.env.CHROMIUM??'/usr/bin/chromium',headless:true})
await mkdir(root,{recursive:true})
const log=await open(join(root,mode+'-chromium.jsonl'),'wx')
try{
  const page=await browser.newPage()
  await page.route('**',async route=>{
    const request=route.request().url()
    if(!request.startsWith(url))return route.abort()
    const path=resolve(siteDir,decodeURIComponent(new URL(request).pathname.slice(new URL(url).pathname.length)))
    if(path===resolve(siteDir))return route.fulfill({contentType:'text/html',body:'<!doctype html><title>Joint requests</title>'})
    assert(path.startsWith(resolve(siteDir)+'/'))
    const mime={'.mjs':'text/javascript','.json':'application/json','.wasm':'application/wasm'}
    await route.fulfill({body:await readFile(path),contentType:mime[extname(path)]??'application/octet-stream'})
  })
  await page.goto(url)
  const meta=await page.evaluate(async mode=>{
    const {default:release}=await import('./build/manifest.mjs')
    const {createSession}=await import('./session.mjs')
    const now=performance.now()
    window.chat=await createSession('rvss','browser',undefined,mode)
    return {release:release.release,mode,model:release.active[mode].sha256,reader:release.files['nlu/rvss.zip'].sha256,loadMs:performance.now()-now}
  },mode)
  for(const {id,say,board,labels} of samples){
    const seeded=board??(labels??[]).map(s=>[s,'grey'])
    const observation=await page.evaluate(async ({say,seeded})=>{
      const before=window.chat.reset(seeded)
      const now=performance.now()
      const {board,status,decision,decisions,program,text,modelInvoked,readingMs,generationMs,input}=await window.chat.respond(say)
      const ms=performance.now()-now
      const scene=b=>({objects:b.objects,bars:b.bars,profile:b.modules.profiling,pending:b.pending})
      return {before:scene(before),after:scene(board),status,decision,decisions,program,text,modelInvoked,readingMs,generationMs,input,ms}
    },{say,seeded})
    await log.writeFile(JSON.stringify({...meta,browser:browser.version(),cases:createHash('sha256').update(frozen).digest('hex'),id,say,...observation})+'\n')
    console.log(mode,id,observation.status,Math.round(observation.ms))
  }
}finally{await log.close();await browser.close()}
