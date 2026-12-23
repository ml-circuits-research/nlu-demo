// Replay identical visitor messages in two self-contained Pages distributions.
// No expected answers, parameter substitutions or counterfactual decisions.
import {resolve,extname} from 'node:path'
import {pathToFileURL} from 'node:url'
import assert from 'node:assert/strict'
import {readFile,writeFile} from 'node:fs/promises'
const {chromium}=await import(process.env.PLAYWRIGHT_PATH?pathToFileURL(process.env.PLAYWRIGHT_PATH):'playwright-core')
const [old,current,out]=process.argv.slice(2)
assert(old&&current&&out)
const cases=[
  [true,'Connect Client to API.'],
  [true,'Client <- API.'],
  [true,'Draw an arrow from API to Client.'],
  [true,'Client receives messages from API.'],
  [false,'Draw a box for Science Quad and one for Library Walk 74. Add a directed line from Science Quad to Library Walk 74.'],
  [false,'Draw a flow diagram: Tide -> Basin -> Garden -> Pond.']
]
const base='https://ml-circuits-research.github.io/nlu-demo/'
const browser=await chromium.launch({executablePath:process.env.CHROMIUM??'/usr/bin/chromium',headless:true})
const results=[]
async function probe(root,sample,text){
  const {default:m}=await import(pathToFileURL(resolve(root,'build/manifest.mjs')))
  const page=await browser.newPage()
  const errors=[]
  page.on('pageerror',e=>errors.push(e.message))
  const mime={'.mjs':'text/javascript','.css':'text/css','.html':'text/html','.json':'application/json','.svg':'image/svg+xml','.wasm':'application/wasm'}
  await page.route('**/*',async route=>{
    const path=route.request().url()
    if(!path.startsWith(base))return route.abort()
    const name=decodeURIComponent(new URL(path).pathname.slice(new URL(base).pathname.length))||'index.html'
    const file=resolve(root,name)
    assert(file.startsWith(root+'/'))
    try{await route.fulfill({body:await readFile(file),contentType:mime[extname(file)]??'application/octet-stream'})}
    catch(e){if(e.code==='ENOENT')return route.fulfill({status:404,body:''});throw e}
  })
  try{
    await page.goto(base+'?mode=wireVSS&reader=rvss&view=diagram'+(sample?'&sample=1':''))
    await page.waitForFunction(()=>document.getElementById('message')?.readOnly===false,null,{timeout:120000})
    assert.equal(await page.locator('#active-build').textContent(),m.release.slice(0,8))
    const index=await page.locator('#log .reply').count()
    await page.fill('#message',text)
    await page.click('#send')
    const reply=page.locator('#log .reply').nth(index)
    await reply.waitFor({state:'attached',timeout:120000})
    const changes=await reply.locator('.drawing-outcome li').allTextContents()
    const trace=await reply.locator('details').allTextContents()
    assert(trace.some(t=>t.includes('Decision by wireVSS')))
    const answer=await reply.locator('p').first().textContent()
    console.log(m.release,text,changes)
    assert.deepEqual(errors,[])
    return {release:m.release,model:m.active.wireVSS.sha256,sample,text,changes,answer,trace}
  }finally{await page.close()}
}
try{
  for(const [sample,text] of cases){
    const row=await Promise.all([old,current].map(dir=>probe(resolve(dir),sample,text)))
    assert.equal(row[0].model,row[1].model)
    results.push(row)
  }
}finally{
  await writeFile(out,JSON.stringify(results,null,2)+'\n',{flag:'wx'})
  await browser.close()
}
