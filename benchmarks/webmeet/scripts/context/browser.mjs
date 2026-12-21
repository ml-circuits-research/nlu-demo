// Run --register once before inference. Run browser.sh through pworker.
// No HTTP server. Each policy starts a new headless Chromium instance.
import assert from 'node:assert/strict'
import {createHash} from 'node:crypto'
import {readFile,mkdir,open,writeFile} from 'node:fs/promises'
import {pathToFileURL} from 'node:url'
import {extname} from 'node:path'
import {arch,cpus,release} from 'node:os'
import {board,levels,grade} from './boards.mjs'

const sha=bytes=>createHash('sha256').update(bytes).digest('hex')
const here=path=>new URL(path,import.meta.url)
const output=name=>here('../../results/context/browser/'+name)
const js=here('../../../../../wireVM-webmeet/')
const docs=here('../../../../docs/model-comparison/')
const fit=new URL('runs/context-window-1/wire-4096-fit.zip',js)
const source=await readFile(here('../../cases/context/paired.jsonl'))
assert.equal(sha(source),'4f9105a77bef38cef8deccaa5e941043ca6b1acdf0d465ff479f978e8e64a219')
const c=JSON.parse(source.toString().split('\n')[0])
assert.equal(c.id,'ctx-001')
const pairedFile=name=>here('../../results/context/paired/'+name+'.jsonl')
const saved=await readFile(pairedFile('toolVSS-4096'))
const select=buffer=>buffer.toString().trim().split('\n').map(JSON.parse).filter(r=>r.id===c.id)
const rows=select(saved)
const syntax=rows[0].syntax
assert(syntax&&rows.length===4&&rows.every(r=>r.syntax===syntax&&r.say===c.say&&r.casesSha256===sha(source)))
const site=await readFile(new URL('manifest.json',docs))
const manifest=JSON.parse(site)
const policies=['toolVSS','wireVSS'].map(mode=>{
  const key=mode==='toolVSS'?'twice-toolVSS-e62cf14521a4':'twice-wireVSS-061e149f3e23'
  const item=manifest.items.find(m=>m.name===key)
  assert.equal(item.mode,mode)
  const archive=mode==='toolVSS'?key+'.zip':'wire-4096-fit.zip'
  const weightsSha256=mode==='toolVSS'?manifest.files[archive]:'6d46d1e0fef59d32b7941e9861cccb937c43bad7d6e37eb2f774c593b19b4a95'
  return {mode,key,archive,weightsSha256,dataset:item.dataset}
})
assert.equal(sha(await readFile(fit)),policies[1].weightsSha256)
assert.equal(rows[0].weightsSha256,policies[0].weightsSha256)
const plan={
  study:'Single visible development prompt, one real Chromium prediction per size and policy in increasing size order.',
  case:c.id,say:c.say,casesSha256:sha(source),savedSyntaxFile:'paired/toolVSS-4096.jsonl',
  savedSyntaxFileSha256:sha(saved),syntax,syntaxSha256:sha(syntax),reader:rows[0].reader,
  readerSha256:rows[0].readerSha256,liveReader:false,policies,positions:4096,workingWires:8192,limit:12,
  scenes:levels.map(([level,extra])=>{
    const {scene}=board(c,extra)
    const hash=sha(JSON.stringify(scene))
    assert.equal(hash,rows.find(r=>r.level===level).initialSceneSha256)
    return {level,extra,initialSceneSha256:hash}
  }),
  measurement:'performance.now around request and predict, excluding load, syntax decoding and fixture setup. CDP heap before/after and renderer RSS samples every 50 ms.',
  scriptSha256:sha(await readFile(new URL(import.meta.url))),boardScriptSha256:sha(await readFile(here('boards.mjs'))),
  manifestSha256:sha(site)
}

const origin='https://editor-probe.invalid/'
async function intercept(route,files){
  const url=new URL(route.request().url())
  if(url.origin+'/'!==origin)return route.abort()
  const path=url.pathname.slice(1)
  if(!path)return route.fulfill({contentType:'text/html',body:'<!doctype html><meta charset="utf-8"><title>VSS probe</title>'})
  if(path==='favicon.ico')return route.fulfill({status:204,body:''})
  let file
  if(path==='wire-4096-fit.zip')file=fit
  else if(path==='manifest.json'||path.startsWith('build/'))file=new URL(path,docs)
  else if((path.startsWith('models/')||path.startsWith('wireVMTools/'))&&path.endsWith('.mjs'))file=new URL(path,js)
  else return route.abort()
  const bytes=await readFile(file)
  files[path]=sha(bytes)
  const types={'.mjs':'text/javascript','.json':'application/json','.wasm':'application/wasm'}
  await route.fulfill({body:bytes,contentType:types[extname(path)]??'application/octet-stream'})
}

// Executed in Chromium, without changing the policy, its numeric kernels or clocks.
async function boot(policy){
  const begin=performance.now()
  const {openRuntime}=await import('/models/common/runtime.mjs')
  const {openStrategy}=await import('/models/index.mjs')
  const {verified}=await import('/wireVMTools/common/knowledge-context.mjs')
  const {lemmatiseWord}=await import('/build/nlu/morph.mjs')
  const {parse}=await import('/wireVMTools/common/parser.mjs')
  const {reading}=await import('/wireVMTools/common/wires.mjs')
  const {request}=await import('/wireVMTools/common/inference.mjs')
  const {start}=await import('/wireVMTools/diagram/scene.mjs')
  const {items,files}=await (await fetch('/manifest.json')).json()
  const item=items.find(m=>m.name===policy.key)
  const get=async(path,hash)=>{
    if(!hash)throw Error('Unregistered asset '+path)
    const r=await fetch(path)
    if(!r.ok)throw Error('Cannot read '+path)
    return verified(await r.arrayBuffer(),hash)
  }
  const load=file=>get('/build/'+file,files[file])
  const openSQL=async()=>{
    const sql=await import('/build/sql/sql.mjs')
    return sql.default({wasmBinary:await load('sql/sql.wasm')})
  }
  const decode=s=>parse(s,{ordered:true})
  const runtime=await openRuntime({item,files,load,parse:decode,lemmatiseWord,openSQL})
  const config=runtime.lib.config
  if(config.ops.length!==67||config.dataset!==policy.dataset)throw Error('Different editor contract')
  for(const menu of [runtime.host,config])Object.assign(menu,{positions:4096,workingWires:8192,limit:12})
  const weights=name=>name===item.name+'.zip'&&policy.mode==='wireVSS'?
    get('/'+policy.archive,policy.weightsSha256):load(name)
  const {model}=await openStrategy(policy.mode,{item,runtime,load:weights})
  window.fixture=({scene,syntax})=>{
    window.after=null
    const state=start(scene)
    const wires=syntax.split(' || ').map(s=>reading(decode,s))
    window.measure=async()=>{
      const start=performance.now()
      const tx=request(runtime,state,wires)
      const initialPositions=tx.enc.features.length
      const ready=performance.now()
      const result=await tx.predict(model)
      const end=performance.now()
      window.after=result.session.scene
      return {initialPositions,maxPositions:tx.enc.features.length,requestMs:ready-start,
        predictMs:end-ready,elapsedMs:end-start,decisions:result.decisions,modelInvoked:result.decisions>0,
        accepted:!result.error,error:result.error??null,response:result.response,calls:result.calls}
    }
  }
  window.closeRuntime=()=>runtime.lib.close()
  return {loadMs:performance.now()-begin,userAgent:navigator.userAgent,ink:runtime.host.ink}
}

// Sample renderer processes from this browser instance independently of the
// page's main thread, which stays busy throughout the attention computation.
async function sampleRenderers(browserCDP){
  const processes=await browserCDP.send('SystemInfo.getProcessInfo')
  const ids=processes.processInfo.filter(p=>p.type==='renderer').map(p=>p.id)
  if(!ids.length)throw Error('No Chromium renderer PID')
  const rss=await Promise.all(ids.map(async pid=>{
    const text=await readFile('/proc/'+pid+'/status','utf8')
    const match=/^VmRSS:\s+(\d+) kB$/m.exec(text)
    if(!match)throw Error('Missing VmRSS')
    return Number(match[1])*1024
  }))
  return {ids,bytes:rss.reduce((a,b)=>a+b,0)}
}

async function probe(page,cdp,browserCDP,scene){
  await page.evaluate(input=>window.fixture(input),{scene,syntax})
  const heapBefore=await cdp.send('Runtime.getHeapUsage')
  const rss={samples:0,peakBytes:null}
  let pending
  async function sample(){
    try{
      const value=await sampleRenderers(browserCDP)
      rss.first??=value
      rss.last=value
      rss.samples++
      rss.peakBytes=Math.max(rss.peakBytes??0,value.bytes)
    }catch(e){rss.error=e.message}
  }
  await sample()
  const timer=setInterval(()=>{
    if(!pending)pending=sample().finally(()=>{pending=null})
  },50)
  let result
  try{
    result=await page.evaluate(()=>window.measure())
  }finally{
    clearInterval(timer)
    await pending
    await sample()
  }
  const heapAfter=await cdp.send('Runtime.getHeapUsage')
  // Transfer the resulting board only after timing and memory measurement.
  const after=await page.evaluate(()=>window.after)
  return {result:{...result,heapBefore,heapAfter,rendererRss:rss},after}
}

async function benchmark(chromium,policy,out){
  const files={}
  const browser=await chromium.launch({executablePath:process.env.CHROMIUM??'/usr/bin/chromium',headless:true,timeout:0})
  const host={chromium:browser.version(),system:release(),arch:arch(),cpu:cpus()[0]?.model}
  try{
    const page=await browser.newPage({serviceWorkers:'block'})
    page.setDefaultTimeout(0)
    await page.route('**/*',route=>intercept(route,files))
    await page.goto(origin)
    const browserCDP=await browser.newBrowserCDPSession()
    const cdp=await page.context().newCDPSession(page)
    const {ink,...startup}=await page.evaluate(boot,policy)
    assert.equal(files['manifest.json'],plan.manifestSha256)
    const archive=policy.mode==='wireVSS'?policy.archive:'build/'+policy.archive
    assert.equal(files[archive],policy.weightsSha256)
    for(const fixture of plan.scenes){
      const {scene}=board(c,fixture.extra)
      const {result,after}=await probe(page,cdp,browserCDP,scene)
      assert.equal(result.initialPositions<=plan.positions,true)
      assert(result.modelInvoked)
      const {matches,delta}=grade({ink},scene,after,c.expected)
      const row={...policy,...host,...startup,id:c.id,syntaxSha256:plan.syntaxSha256,...fixture,...result,delta,
        pass:result.accepted&&matches}
      await out.writeFile(JSON.stringify(row)+'\n')
      console.log(policy.mode,fixture.level,result.elapsedMs,'ms',result.rendererRss.peakBytes,'B',result.error??'accepted')
    }
    await page.evaluate(()=>window.closeRuntime())
  }finally{
    await browser.close()
    await writeFile(output(policy.mode+'-files.json'),JSON.stringify(files,null,2)+'\n',{flag:'wx'})
  }
}

if(process.argv[2]==='--register'){
  await mkdir(output(''),{recursive:true})
  await writeFile(output('registration.json'),JSON.stringify(plan,null,2)+'\n',{flag:'wx'})
  console.log(sha(JSON.stringify(plan)))
}else{
  assert.deepEqual(JSON.parse(await readFile(output('registration.json'),'utf8')),plan)
  const {chromium}=await import(process.env.PLAYWRIGHT_PATH?pathToFileURL(process.env.PLAYWRIGHT_PATH):'playwright-core')
  const out=await open(output('trials.jsonl'),'wx')
  try{for(const policy of policies)await benchmark(chromium,policy,out)}
  finally{await out.close()}
}
