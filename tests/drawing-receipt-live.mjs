// Live visitor interaction with the real worker. No fixture actions,
// reference scene or text classification are passed to the application.
import assert from 'node:assert/strict'
import {resolve,extname} from 'node:path'
import {pathToFileURL} from 'node:url'
import {readFile} from 'node:fs/promises'
const {chromium}=await import(process.env.PLAYWRIGHT_PATH?pathToFileURL(process.env.PLAYWRIGHT_PATH):'playwright-core')
const url='https://ml-circuits-research.github.io/nlu-demo/'
const browser=await chromium.launch({executablePath:process.env.CHROMIUM??'/usr/bin/chromium',headless:true})
try{
  for(const [width,mode] of [[390,'wireVSS'],[1366,'toolVSS']]){
    const page=await browser.newPage({viewport:{width,height:844},isMobile:width===390,hasTouch:width===390})
    const errors=[],archives=[]
    page.on('pageerror',e=>errors.push(e.message))
    page.on('response',r=>{if(new URL(r.url()).pathname.endsWith('.zip'))archives.push(r.url())})
    if(process.env.PREVIEW)await page.route(url+'**',async route=>{
      const name=decodeURIComponent(new URL(route.request().url()).pathname.slice(new URL(url).pathname.length))
      const path=resolve(process.env.PREVIEW,name||'index.html')
      assert(path.startsWith(resolve(process.env.PREVIEW)+'/'))
      const mime={'.mjs':'text/javascript','.css':'text/css','.html':'text/html','.json':'application/json','.svg':'image/svg+xml','.wasm':'application/wasm'}
      await route.fulfill({body:await readFile(path),contentType:mime[extname(path)]??'application/octet-stream'})
    })
    await page.goto(url+'?mode='+mode+'&reader=rvss&view=diagram',{waitUntil:'domcontentloaded'})
    const trials=[]
    for(const text of ['Add a node named Inbox.','Make Inbox blue.','Add a node named Review.','Connect Inbox to Review.']){
      await page.waitForFunction(()=>!document.getElementById('message').readOnly,null,{timeout:120000})
      const number=await page.locator('#log .reply').count()
      await page.fill('#message',text)
      await page.click('#send')
      const latest=page.locator('#log .reply').nth(number)
      await latest.waitFor({timeout:90000,state:'attached'})
      const answer=await latest.locator('p').first().textContent()
      const lines=await latest.locator('.drawing-outcome li').allTextContents()
      trials.push({text,answer,lines})
      assert(await page.evaluate(()=>document.body.scrollWidth<=innerWidth))
    }
    console.log(JSON.stringify({mode,width,archives,trials,errors}))
    assert.deepEqual(errors,[])
    assert(trials.some(v=>v.lines.length>0),'No live change receipt')
    if(process.env.SHOTS)await page.screenshot({path:process.env.SHOTS+'/drawing-outcome-'+width+'.png'})
    await page.close()
  }
}finally{await browser.close()}
