import {resolve,extname} from 'node:path'
import {pathToFileURL} from 'node:url'
import assert from 'node:assert/strict'
import release from '../docs/model-comparison/webmeet.mjs'
import {readFile} from 'node:fs/promises'
const {chromium}=await import(process.env.PLAYWRIGHT_PATH?pathToFileURL(process.env.PLAYWRIGHT_PATH):'playwright-core')
const url='https://ml-circuits-research.github.io/nlu-demo/'
const browser=await chromium.launch({executablePath:process.env.CHROMIUM??'/usr/bin/chromium',headless:true})
const types={'.mjs':'text/javascript','.js':'text/javascript','.json':'application/json','.wasm':'application/wasm','.html':'text/html','.css':'text/css','.svg':'image/svg+xml'}
const preview=process.env.PREVIEW
const shots=process.env.SHOTS
try{
  const page=await browser.newPage({viewport:{width:1380,height:890}})
  const errors=[]
  const capture=async name=>{if(shots)await page.screenshot({path:shots+'/'+name+'.png'})}
  page.on('pageerror',error=>{errors.push(error.message);console.error(error.message)})
  if(preview)await page.route(url+'**',async route=>{
    const relative=decodeURIComponent(new URL(route.request().url()).pathname.slice(new URL(url).pathname.length))
    const path=resolve(preview,relative||'index.html')
    if(!path.startsWith(resolve(preview)+'/'))return route.abort()
    await route.fulfill({body:await readFile(path),contentType:types[extname(path)]??'application/octet-stream'})
  })
  page.on('dialog',d=>d.accept())
  await page.goto(url+'?mode=wireVSS&profile=wireVSS&demos=1')
  await page.waitForSelector('#demo-list button',{timeout:120000})
  assert.equal(await page.textContent('#active-build'),release.build.slice(0,8))
  assert.equal(await page.locator('#demo-list button').count(),10)
  await capture('menu')
  for(const width of [320,390,1380]){
    await page.setViewportSize({width,height:890})
    assert.ok(await page.evaluate(()=>document.body.scrollWidth<=innerWidth&&document.querySelector('#demo-panel').scrollWidth<=document.querySelector('#demo-panel').clientWidth))
  }
  const first=(JSON.parse(await readFile(new URL('../docs/demos.json',import.meta.url))))[0].turns[0].say
  await page.locator('#message').evaluate(input=>{
    const descriptor=Object.getOwnPropertyDescriptor(HTMLTextAreaElement.prototype,'value')
    window.drafts=[]
    Object.defineProperty(input,'value',{get:descriptor.get,set(value){
      if(value)window.drafts.push(value)
      descriptor.set.call(this,value)
    }})
  })
  await page.click('#demo-list button')
  await page.waitForFunction(()=>document.querySelector('#message').value.length>6)
  await page.click('#play-pause')
  const draft=await page.inputValue('#message')
  await page.waitForTimeout(520)
  assert.equal(await page.inputValue('#message'),draft)
  await page.click('#play-speed')
  await page.click('#play-speed')
  await page.click('#play-pause')
  const steps=await page.locator('#play-progress').evaluate(p=>p.max)
  for(let i=1;i<=steps;i++){
    await page.waitForFunction(i=>document.querySelector('#play-progress').value>=i,i,{timeout:30000})
    const n=await page.locator('.reply').count()
    console.log(i,n,(await page.locator('.reply').last().locator('p').first().textContent()).slice(0,68))
    assert.equal(n,i)
    if(i===1){
      const words=await page.evaluate(()=>window.drafts)
      assert.deepEqual(words,[...first.matchAll(/\S+/gu)].map(m=>first.slice(0,m.index+m[0].length)))
      console.log('Whole-word playback verified for',words.length,'words.')
    }
    if([1,6,steps].includes(i))await capture('step'+i)
  }
  await page.waitForFunction(()=>!document.body.classList.contains('presenting'))
  assert.ok((await page.locator('.profile-tile').count())>0)
  assert.ok((await page.textContent('#counts')).includes('nodes'))
  await page.click('#demos')
  await page.locator('#demo-list button').nth(1).click()
  await page.waitForFunction(()=>document.querySelector('#message').value.length>=3)
  await page.click('#play-stop')
  await page.waitForTimeout(2100)
  assert.equal(await page.locator('.request').count(),0)
  assert.equal(await page.inputValue('#message'),'')
  await page.fill('#message','What is the population of Ecuador?')
  await page.press('#message','Enter')
  await page.waitForSelector('.reply')
  assert.match(await page.locator('.reply p').first().textContent(),/17,373,662/)
  assert.equal(await page.locator('.knowledge-sources').isVisible(),false)
  await page.click('#open-settings')
  await page.frameLocator('#settings-frame').locator('#knowledge-citations').check()
  await page.click('#close-settings')
  assert.equal(await page.locator('.knowledge-sources').isVisible(),true)
  assert.deepEqual(errors,[])
  console.log('Live demos, typed messages, pause, speed, takeover and citations passed.')
}finally{await browser.close()}
