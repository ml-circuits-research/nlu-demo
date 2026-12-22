// Registered Chromium latency and renderer memory sample. No local HTTP server.
import assert from 'node:assert/strict'
import {open,readFile,writeFile,mkdir} from 'node:fs/promises'
import {arch,cpus,release} from 'node:os'
import {pathToFileURL} from 'node:url'
import {cases,board,conditions,grade} from './clutter.mjs'
import {readCache,key,sha,budget,fixtures} from './clutter-meta.mjs'

const [family,name,flag]=process.argv.slice(2)
assert(['baseline','fit'].includes(family))
assert(['wireVSS-copied','wireVSS-split','wireVSS-relative','toolVSS-sum'].includes(name))
assert(!flag||flag==='--register')
const mode=name.split('-')[0]
const root='nlu-demo/benchmarks/webmeet/results/context/clutter/'
const folder=root+'board-'+family+'-v1/browser/'
const out=folder+name
const docs='nlu-demo/docs/model-comparison/'
const archive='wireVM-webmeet/models/'+mode+'/weights/candidates/board-'+family+'-v1/'+name+'.zip'
const site=await readFile(docs+'manifest.json')
const item=JSON.parse(site).items.find(m=>m.name===(mode==='wireVSS'?'twice-wireVSS-061e149f3e23':'twice-toolVSS-e62cf14521a4'))
assert.equal(item.mode,mode)
const {rows,cacheSha256}=readCache(root+'reader.jsonl','c07ae536d564995e7ea2d3d155fa6f271d511e70a4fb9b71026d63ee25ef4bcf')
const sample=cases.filter((c,i)=>cases.findIndex(t=>t.group===c.group)===i)
const sizes=conditions.filter(c=>['short','256-middle','1000-middle','4000-middle'].includes(key(c)))
assert.equal(sample.length,6)
assert.equal(sizes.length,4)
const plan={...fixtures,...budget,mode,name,family,archive,item:item.name,dataset:item.dataset,
  cacheSha256,manifest:sha(site),weights:sha(await readFile(archive)),script:sha(await readFile(new URL(import.meta.url))),
  trials:sizes.flatMap(level=>sample.map(c=>({condition:key(level),id:c.id,syntax:rows.get(c.id).syntaxSha256,
    board:sha(JSON.stringify(board(c,level)))})))}
if(flag){
  await mkdir(folder,{recursive:true})
  await writeFile(out+'.plan.json',JSON.stringify(plan,null,2)+'\n',{flag:'wx'})
  process.exit(0)
}
assert.deepEqual(plan,JSON.parse(await readFile(out+'.plan.json')))
const {chromium}=await import(process.env.PLAYWRIGHT_PATH?pathToFileURL(process.env.PLAYWRIGHT_PATH):'playwright-core')
const origin='https://clutter.invalid'
const files={}
async function assets(route){
  const url=new URL(route.request().url())
  if(url.origin!==origin)return route.abort()
  const p=url.pathname.slice(1)
  if(!p)return route.fulfill({contentType:'text/html',body:'<!doctype html><title>Development benchmark</title>'})
  let path
  if(p==='candidate.zip')path=archive
  else if(p==='manifest.json'||p.startsWith('build/'))path=docs+p
  else if((p.startsWith('models/')||p.startsWith('wireVMTools/'))&&p.endsWith('.mjs'))path='wireVM-webmeet/'+p
  else return route.abort()
  const body=await readFile(path)
  files[path]=sha(body)
  return route.fulfill({body,contentType:p.endsWith('.mjs')?'text/javascript':'application/octet-stream'})
}

async function launch({mode,item:catalog,weights,positions,workingWires,limit,dataset}){
  const {openRuntime}=await import('/models/common/runtime.mjs')
  const {openStrategy}=await import('/models/index.mjs')
  const {verified}=await import('/wireVMTools/common/knowledge-context.mjs')
  const {lemmatiseWord}=await import('/build/nlu/morph.mjs')
  const {parse}=await import('/wireVMTools/common/parser.mjs')
  const {reading}=await import('/wireVMTools/common/wires.mjs')
  const {request}=await import('/wireVMTools/common/inference.mjs')
  const {start}=await import('/wireVMTools/diagram/scene.mjs')
  const {items,files}=await (await fetch('/manifest.json')).json()
  const item=items.find(m=>m.name===catalog)
  const get=async(path,hash)=>verified(await (await fetch(path)).arrayBuffer(),hash)
  const load=path=>get('/build/'+path,files[path])
  const openSQL=async()=> (await import('/build/sql/sql.mjs')).default({wasmBinary:await load('sql/sql.wasm')})
  const decode=s=>parse(s,{ordered:true})
  const runtime=await openRuntime({item,files,load,parse:decode,lemmatiseWord,openSQL})
  const config=runtime.lib.config
  if(config.ops.length!==67||config.dataset!==dataset)throw Error('Wrong catalog')
  for(const menu of [config,runtime.host])Object.assign(menu,{positions,workingWires,limit})
  const {model}=await openStrategy(mode,{item,runtime,load:path=>
    path===catalog+'.zip'?get('/candidate.zip',weights):load(path)})
  window.prepare=({scene,syntax})=>{
    const state=start(scene),wires=syntax.split(' || ').map(x=>reading(decode,x))
    window.scene=null
    window.measure=async()=>{
      const begin=performance.now()
      const tx=request(runtime,state,wires)
      const initial=tx.enc.features.length
      const ready=performance.now()
      const result=await tx.predict(model)
      const finish=performance.now()
      window.scene=result.session.scene
      return {requestMs:ready-begin,predictMs:finish-ready,elapsedMs:finish-begin,
        decisions:result.decisions,calls:result.calls,error:result.error??null,
        initial,maxPositions:tx.enc.features.length}
    }
  }
  window.closeExperiment=()=>runtime.lib.close()
  return {ink:runtime.host.ink,book:{scale:runtime.host.book.scale,shape:runtime.host.book.shape}}
}

async function measure(page,cdp,browserCDP){
  const heap=()=>cdp.send('Runtime.getHeapUsage')
  const memory={samples:0,peak:0,errors:[],before:await heap()}
  let pending
  async function tick(){
    try{
      const {processInfo}=await browserCDP.send('SystemInfo.getProcessInfo')
      const ids=processInfo.filter(p=>p.type==='renderer').map(p=>p.id)
      assert(ids.length)
      let bytes=0
      for(const id of ids){
        const status=await readFile('/proc/'+id+'/status','utf8')
        bytes+=Number(status.match(/^VmRSS:\s+(\d+) kB$/m)[1])*1024
      }
      memory.samples++
      memory.peak=Math.max(memory.peak,bytes)
      memory.first??=bytes
      memory.last=bytes
    }catch(e){memory.errors.push(e.message)}
  }
  await tick()
  const timer=setInterval(()=>{pending??=tick().finally(()=>{pending=null})},50)
  let result
  try{result=await page.evaluate(()=>window.measure())}
  finally{clearInterval(timer);await pending;await tick()}
  memory.after=await heap()
  return {result,memory}
}

const browser=await chromium.launch({executablePath:process.env.CHROMIUM??'/usr/bin/chromium',headless:true,timeout:0})
const output=await open(out+'.jsonl','wx')
try{
  const page=await browser.newPage({serviceWorkers:'block'})
  page.setDefaultTimeout(0)
  await page.route('**/*',assets)
  await page.goto(origin)
  const browserCDP=await browser.newBrowserCDPSession()
  const cdp=await page.context().newCDPSession(page)
  const config=await page.evaluate(launch,plan)
  assert.equal(files[archive],plan.weights)
  assert.equal(files[docs+'manifest.json'],plan.manifest)
  for(const trial of plan.trials){
    const c=sample.find(q=>q.id===trial.id)
    const before=board(c,sizes.find(t=>key(t)===trial.condition))
    assert.equal(sha(JSON.stringify(before)),trial.board)
    await page.evaluate(input=>window.prepare(input),{scene:before,syntax:rows.get(c.id).syntax})
    const {result,memory}=await measure(page,cdp,browserCDP)
    const after=await page.evaluate(()=>window.scene)
    const {matches,delta}=grade(config,before,after,c.expected)
    assert(result.decisions>0)
    await output.writeFile(JSON.stringify({...trial,...result,memory,pass:!result.error&&matches,delta})+'\n')
    console.log(trial.condition,trial.id,result.elapsedMs,result.decisions,memory.peak)
  }
  await page.evaluate(()=>window.closeExperiment())
}finally{
  await output.close()
  const metadata={chromium:browser.version(),cpu:cpus()[0]?.model,arch:arch(),system:release(),files}
  await browser.close()
  await writeFile(out+'.files.json',JSON.stringify(metadata,null,2)+'\n',{flag:'wx'})
}
