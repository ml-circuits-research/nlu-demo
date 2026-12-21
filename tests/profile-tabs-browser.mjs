// Test the public tabs with the released modules, without sending a visitor message.
import {resolve,extname} from 'node:path'
import {pathToFileURL} from 'node:url'
import assert from 'node:assert/strict'
import {readFile} from 'node:fs/promises'
const {chromium}=await import(process.env.PLAYWRIGHT_PATH?pathToFileURL(process.env.PLAYWRIGHT_PATH):'playwright-core')
const url='https://ml-circuits-research.github.io/nlu-demo/'
const browser=await chromium.launch({executablePath:process.env.CHROMIUM??'/usr/bin/chromium',headless:true})
try{
  const page=await browser.newPage({viewport:{width:390,height:844}})
  const errors=[]
  page.on('pageerror',e=>errors.push(e.message))
  if(process.env.PREVIEW)await page.route(url+'**',async route=>{
    const path=resolve(process.env.PREVIEW,decodeURIComponent(new URL(route.request().url()).pathname.slice(new URL(url).pathname.length))||'index.html')
    assert(path.startsWith(resolve(process.env.PREVIEW)+'/'))
    const mime={'.mjs':'text/javascript','.css':'text/css','.html':'text/html','.json':'application/json','.svg':'image/svg+xml','.wasm':'application/wasm'}
    await route.fulfill({body:await readFile(path),contentType:mime[extname(path)]??'application/octet-stream'})
  })
  await page.goto(url+'?view=profile',{waitUntil:'domcontentloaded'})
  await page.waitForSelector('#profile-view .profile-tile',{timeout:20000})
  assert.equal(await page.locator('.profile-tile').count(),8)
  for(const [width,height] of [[390,844],[320,660],[768,1024],[1380,890]]){
    await page.setViewportSize({width,height})
    await page.click('#diagram-tab')
    assert(await page.isVisible('#surface'))
    assert(!await page.isVisible('#profile-view'))
    await page.click('#profile-tab')
    assert(!await page.isVisible('#surface'))
    assert(await page.isVisible('#profile-view'))
    assert(await page.isVisible('#message'))
    assert(await page.evaluate(()=>['profile-view','board','view-tabs'].every(id=>{
      const t=document.getElementById(id)
      return t.clientWidth>=t.scrollWidth&&t.getBoundingClientRect().right<=innerWidth+1
    })&&document.body.scrollWidth<=innerWidth))
    if(process.env.SHOTS)await page.screenshot({path:process.env.SHOTS+'/tabs-'+width+'.png'})
    console.log('Both tabs accessible at',width,height)
  }
  let count=0
  for(const tile of await page.locator('.profile-tile').all()){
    await tile.click()
    assert.equal(await page.locator('.profile-panel h3').textContent(),await tile.locator('strong').textContent())
    count+=await page.locator('.radar-line').count()
  }
  assert.equal(count,54)
  await page.locator('.radar-line').first().click()
  assert(await page.isVisible('.profile-detail'))
  await page.focus('#profile-tab')
  await page.keyboard.press('ArrowLeft')
  assert(await page.isVisible('#surface'))
  assert.deepEqual(errors,[])
  console.log('All charts, 54 axes and keyboard navigation verified')
}finally{await browser.close()}
