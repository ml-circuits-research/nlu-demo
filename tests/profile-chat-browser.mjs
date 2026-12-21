// Exercise the public worker and UI. Neither a model decision nor a score is mocked.
import {resolve,extname} from 'node:path'
import {pathToFileURL} from 'node:url'
import assert from 'node:assert/strict'
import {readFile} from 'node:fs/promises'
const {chromium}=await import(process.env.PLAYWRIGHT_PATH?pathToFileURL(process.env.PLAYWRIGHT_PATH):'playwright-core')
const url='https://ml-circuits-research.github.io/nlu-demo/'
const browser=await chromium.launch({executablePath:process.env.CHROMIUM??'/usr/bin/chromium',headless:true})
try{
  for(const mode of ['wireVSS','toolVSS']){
    const page=await browser.newPage({viewport:{width:390,height:844},isMobile:true,hasTouch:true})
    const errors=[]
    page.on('pageerror',e=>errors.push(e.message))
    if(process.env.PREVIEW)await page.route(url+'**',async route=>{
      const path=resolve(process.env.PREVIEW,decodeURIComponent(new URL(route.request().url()).pathname.slice(new URL(url).pathname.length))||'index.html')
      assert(path.startsWith(resolve(process.env.PREVIEW)+'/'))
      const mime={'.mjs':'text/javascript','.css':'text/css','.html':'text/html','.json':'application/json','.svg':'image/svg+xml','.wasm':'application/wasm'}
      await route.fulfill({body:await readFile(path),contentType:mime[extname(path)]??'application/octet-stream'})
    })
    await page.goto(url+'?mode='+mode+'&reader=rvss&view=profile',{waitUntil:'domcontentloaded'})
    await page.waitForSelector('.profile-totals',{timeout:25000})
    const sha=await page.locator('#active-profile').innerText()
    const initial=await page.locator('.profile-totals strong').innerText()
    await page.waitForFunction(()=>!document.getElementById('message').readOnly,null,{timeout:60000})
    await page.fill('#message',"I like do do ML rseaerch, i'm wroning with a small team")
    await page.click('#send')
    await page.waitForSelector('#log .reply')
    const reply=await page.locator('#log .reply p').first().innerText()
    const updated=await page.locator('.profile-totals strong').innerText()
    console.log(mode,sha,initial,updated,reply)
    assert.notEqual(updated,initial)
    assert(await page.locator('#profile-tab').isVisible())
    assert(await page.locator('.profile-tile.updated').count()>0)
    assert(await page.evaluate(()=>document.body.scrollWidth<=innerWidth))
    assert.deepEqual(errors,[])
    if(process.env.SHOTS)await page.screenshot({path:process.env.SHOTS+'/profile-'+mode+'.png'})
    await page.close()
  }
}finally{await browser.close()}
