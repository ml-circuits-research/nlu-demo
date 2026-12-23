// Real browser workers. PREVIEW serves only the already built files through
// a browser routing fixture. Omit it to use the public GitHub Pages deployment.
import {resolve,extname} from 'node:path'
import {pathToFileURL} from 'node:url'
import assert from 'node:assert/strict'
import {mkdir,readFile,writeFile} from 'node:fs/promises'
const {chromium}=await import(process.env.PLAYWRIGHT_PATH?pathToFileURL(process.env.PLAYWRIGHT_PATH):'playwright-core')
const base='https://ml-circuits-research.github.io/nlu-demo/'
const root=resolve(process.env.PREVIEW??new URL('../docs',import.meta.url).pathname)
const {default:manifest}=await import(pathToFileURL(root+'/build/manifest.mjs'))
const config=JSON.parse(await readFile(root+'/model-comparison/webmeet.json'))
const release=manifest.release,timeout=120000
const browser=await chromium.launch({executablePath:process.env.CHROMIUM??'/usr/bin/chromium',headless:true})
const receipts=[]
const modes=['wireVSS','toolVSS']
const names=Object.fromEntries(modes.map(k=>[k,manifest.active[k].name]))
async function visit(width){
  const page=await browser.newPage({viewport:{width,height:844},isMobile:width<500,hasTouch:width<500})
  const errors=[],fetches=[],failures=[]
  const record={width,errors,failures,fetches,messages:[]}
  receipts.push(record)
  page.on('pageerror',e=>errors.push(e.message))
  page.on('requestfailed',r=>failures.push([r.url(),r.failure()?.errorText]))
  page.on('response',r=>{
    const path=new URL(r.url()).pathname
    if(path.endsWith('.zip')||path.includes('boundary92'))fetches.push([path,r.status()])
    if(r.status()>=400)errors.push([path,r.status()])
  })
  if(process.env.PREVIEW)await page.route(base+'**',async route=>{
    const name=decodeURIComponent(new URL(route.request().url()).pathname.slice(new URL(base).pathname.length))
    const file=resolve(root,name+(name===''||name.endsWith('/')?'index.html':''))
    assert(file.startsWith(root+'/'))
    const mime={'.mjs':'text/javascript','.css':'text/css','.html':'text/html','.json':'application/json','.svg':'image/svg+xml','.wasm':'application/wasm'}
    try{await route.fulfill({body:await readFile(file),contentType:mime[extname(file)]??'application/octet-stream'})}
    catch(e){if(e.code!=='ENOENT')throw e;await route.fulfill({status:404,body:'Missing file'})}
  })
  const go=async path=>{
    const url=new URL(path||'.',base)
    url.searchParams.set('check',release)
    await page.goto(url.href,{waitUntil:'domcontentloaded',timeout})
  }
  const fit=()=>page.evaluate(()=>document.body.scrollWidth<=innerWidth)
  async function ready(mode){
    await page.waitForFunction(()=>document.getElementById('message')?.readOnly===false,null,{timeout})
    assert.equal(await page.locator('#active-mode').textContent(),mode)
    assert.equal(await page.locator('#active-profile').textContent(),config.joint[mode].version)
    assert.equal(await page.locator('#active-build').textContent(),release.slice(0,8))
    assert(fetches.some(([path,status])=>path.endsWith('/'+names[mode]+'.zip')&&status===200))
    assert(await fit())
  }
  async function send(mode,text){
    const index=await page.locator('#log .reply').count()
    await page.fill('#message',text)
    const start=Date.now()
    await page.click('#send')
    const reply=page.locator('#log .reply').nth(index)
    await reply.waitFor({state:'attached',timeout})
    const entry={mode,text,ms:Date.now()-start,answer:await reply.locator('p').first().textContent(),
      changes:await reply.locator('.drawing-outcome li').allTextContents(),
      trace:await reply.locator('details').allTextContents()}
    record.messages.push(entry)
    console.log(width,mode,text,entry.ms,entry.answer,entry.changes)
    assert(entry.trace.some(v=>v.includes('Decision by '+mode)))
    assert(await fit())
    return entry
  }
  const mode=width<500?'wireVSS':'toolVSS'
  await go('?sample=1&reader=rvss&view=diagram'+(mode==='wireVSS'?'':'&mode='+mode))
  await ready(mode)
  assert(!fetches.some(([path])=>path.endsWith('/'+names[modes.find(m=>m!==mode)]+'.zip')))
  const link=await send(mode,'Connect Client to API.')
  assert(link.trace.some(t=>t.includes('tool.draw-arrow')))
  assert(link.changes.length)
  await send(mode,'Make Client red.')
  if(process.env.SHOTS)await page.screenshot({path:resolve(process.env.SHOTS,'drawing-'+width+'.png')})
  await go('settings.html')
  await page.waitForSelector('#mode')
  const choices=await page.locator('#mode option').evaluateAll(el=>el.map(o=>o.value))
  assert(['toolVSS','wireVSS','apiLLM'].every(m=>choices.includes(m)))
  await page.selectOption('#mode',mode)
  assert.equal(await page.locator('#mode').inputValue(),mode)
  assert(await fit())
  await go('?view=diagram')
  await ready(mode)
  if(width>500){
    await go('model-comparison/')
    await page.waitForFunction(()=>document.querySelectorAll('#panes select').length===2&&
      [...document.querySelectorAll('#panes select')].every(el=>el.value)&&!document.getElementById('send').disabled,null,{timeout})
    const selected=await page.locator('#panes select').evaluateAll(el=>el.map(o=>o.value))
    assert.deepEqual(selected.sort(),Object.values(names).sort())
    await page.fill('#request','Connect Client to API.')
    await page.click('#send')
    await page.waitForFunction(()=>document.querySelectorAll('.results').length===2&&
      [...document.querySelectorAll('.results')].every(e=>e.textContent.includes('tool.draw-arrow')),null,{timeout})
    record.comparison=selected
  }
  assert.deepEqual(errors,[])
  await page.close()
}
try{
  if(process.env.SHOTS)await mkdir(process.env.SHOTS,{recursive:true})
  assert.equal(config.joint.wireVSS.partition,'boundary92')
  assert.equal(config.joint.wireVSS.parameterRules.lookup,true)
  await visit(390)
  await visit(1366)
  console.log('Checked',release,names)
}finally{
  if(process.env.SHOTS)await writeFile(resolve(process.env.SHOTS,'browser.json'),
    JSON.stringify({release,names,preview:!!process.env.PREVIEW,receipts},null,2)+'\n',{flag:'wx'})
  await browser.close()
}
