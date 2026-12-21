import {caseDir,resultDir} from '../paths.mjs'
import {readFile,mkdir,writeFile,stat} from 'node:fs/promises'
import {resolve,join,extname} from 'node:path'
import {pathToFileURL} from 'node:url'
import {createHash} from 'node:crypto'
import {gzipSync} from 'node:zlib'
import assert from 'node:assert/strict'
const {chromium}=await import(process.env.PLAYWRIGHT_PATH?pathToFileURL(process.env.PLAYWRIGHT_PATH):'playwright-core')
const site='https://ml-circuits-research.github.io/nlu-demo/'
const suite=process.env.DRAW_SUITE??'drawing'
assert.ok(['drawing','transfer'].includes(suite))
const raw=await readFile(join(caseDir,'credibility',suite+'.jsonl'),'utf8')
const cases=raw.trim().split('\n').map(JSON.parse)
const hash=createHash('sha256').update(raw).digest('hex')
const strategy=process.env.PROFILE_STRATEGY??'off'
const reader=process.env.READER??'rvss'
assert.ok(['rvss','brainvss'].includes(reader))
const preview=process.env.PREVIEW?resolve(process.env.PREVIEW):null
const chunks=Number(process.env.CHUNKS??3)
const modes=(process.env.MODES??'toolVSS,wireVSS').split(',')
const browser=await chromium.launch({executablePath:process.env.CHROMIUM??'/usr/bin/chromium',headless:true})
const contentTypes={'.mjs':'text/javascript','.js':'text/javascript','.json':'application/json','.wasm':'application/wasm','.html':'text/html','.css':'text/css','.zip':'application/zip'}
async function lane(mode,index){
  const page=await browser.newPage()
  if(preview)await page.route(site+'**',async route=>{
    const relative=decodeURIComponent(new URL(route.request().url()).pathname.slice(new URL(site).pathname.length))
    const file=resolve(preview,relative)
    if(file.startsWith(preview+'/')&&await stat(file).then(v=>v.isFile(),()=>false)){
      await route.fulfill({path:file,contentType:contentTypes[extname(file)]??'application/octet-stream'})
    }else await route.continue()
  })
  try{
    await page.goto(site+'guide.html',{timeout:120000})
    const meta=await page.evaluate(async ({mode,reader})=>{
      const {default:web}=await import('./model-comparison/webmeet.mjs')
      const {default:manifest}=await import('./build/manifest.mjs')
      const worker=new Worker(new URL('./worker.mjs',location.href),{type:'module'})
      window.request=data=>new Promise((resolve,reject)=>{
        const timer=setTimeout(()=>reject(Error('Worker timed out')),180000)
        worker.onerror=e=>{clearTimeout(timer);reject(Error(e.message))}
        worker.onmessage=({data:d})=>{
          if(d.type==='stage')return
          if(d.type==='confirmDiagramReset'){// Simulate approval only in the isolated test world, on explicit removal turns.
            d.port.postMessage(data.type==='ask'&&/^(?:remove|delete|clear)\b/i.test(data.text))
            return}
          clearTimeout(timer);resolve(d)
        }
        worker.postMessage(data)
      })
      const first=await window.request({type:'open',mode,reader,spelling:'browser'})
      if(first.type!=='ready')throw Error(first.message)
      return {build:web.build,reader:manifest.versions[reader],mode,policy:manifest.active[mode].name}
    },{mode,reader})
    if(process.env.EXPECT_BUILD)assert.equal(meta.build,process.env.EXPECT_BUILD)
    const results=[]
    for(const c of cases.filter((_,i)=>i%chunks===index)){
      const r=await page.evaluate(async ({inputs,blank,strategy})=>{
        const reset=await window.request({type:'reset',blank})
        if(reset.type!=='ready')throw Error(reset.message)
        const turns=[]
        let last=reset.board
        for(const text of inputs){
          const res=await window.request({type:'ask',text,profileStrategy:strategy})
          const reply=res.reply??res
          // Export the actual world for audit, without altering the ongoing dialogue.
          // Keep missing snapshots visible; the grader does not substitute an old board.
          if(reply.board)last=reply.board
          const saved=await window.request({type:'saveWorld'})
          turns.push({reply,board:reply.board??null,priorBoard:reply.board?null:last,world:saved.sop??null})
        }
        return {initial:reset.board,turns}
      },{inputs:c.turns.map(t=>t.say),blank:c.blank,strategy})
      results.push({id:c.id,...r})
      console.log(meta.build,mode,index,c.id)
    }
    return {meta,results}
  }finally{await page.close()}
}
try{
  await Promise.all(modes.map(async mode=>{
    const batches=await Promise.all(Array.from({length:chunks},(_,index)=>lane(mode,index)))
    const meta={...batches[0].meta,site,strategy,consent:'explicit deletion requests only',preview:preview?'local overlay':null,hash}
    assert.ok(batches.every(b=>b.meta.build===meta.build))
    const all=batches.flatMap(b=>b.results)
    const byId=new Map(all.map(r=>[r.id,r]))
    const dir=join(resultDir,'credibility',suite,meta.build,reader==='rvss'?strategy:reader+'-'+strategy)
    await mkdir(dir,{recursive:true})
    const log=[meta,...cases.map(c=>byId.get(c.id))].map(r=>JSON.stringify(r)).join('\n')+'\n'
    await writeFile(join(dir,mode+'.jsonl.gz'),gzipSync(log,{level:9}))
  }))
}finally{await browser.close()}
