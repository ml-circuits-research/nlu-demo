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
  await page.goto(url+'?mode=wireVSS&demos=1')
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
  await page.waitForSelector('.reply',{timeout:60000})
  const words=await page.evaluate(()=>window.drafts)
  assert.deepEqual(words.slice(0,first.trim().split(/\s+/).length),[...first.matchAll(/\S+/gu)].map(m=>first.slice(0,m.index+m[0].length)))
  assert.match(await page.locator('.reply details').first().textContent(),/Decision by wireVSS/)
  assert.equal(await page.isVisible('#profile-tab'),false)
  await capture('step1')
  await page.waitForFunction(()=>!document.body.classList.contains('presenting')||!document.querySelector('#play-stop').disabled)
  await page.click('#play-stop')
  await page.click('#demos')
  await page.locator('#demo-list button').nth(1).click()
  await page.waitForFunction(()=>document.querySelector('#message').value.length>=3)
  await page.click('#play-stop')
  await page.waitForTimeout(600)
  assert.equal(await page.locator('.request').count(),0)
  assert.equal(await page.inputValue('#message'),'')
  async function submit(text){
    const index=await page.locator('.reply').count()
    await page.fill('#message',text)
    await page.press('#message','Enter')
    const turn=page.locator('.reply').nth(index)
    await turn.waitFor()
    assert.match(await turn.locator('details').textContent(),/Decision by wireVSS/)
    return turn.locator('p').first().textContent()
  }
  assert.match(await submit('What is the population of Ecuador?'),/17373662/)
  assert.equal(await page.locator('.knowledge-sources').isVisible(),false)
  await page.click('#open-settings')
  const settings=page.frameLocator('#settings-frame')
  await settings.locator('#knowledge-citations').check()
  assert.equal(await settings.locator('#profile-strategy').isVisible(),false)
  await page.click('#close-settings')
  assert.equal(await page.locator('.knowledge-sources').isVisible(),true)
  assert.match(await submit('My name is Alex.'),/Alex/)
  assert.match(await submit('What is my name?'),/Alex/)
  await page.locator('button[title="Dislike"]').last().click()
  await page.fill('.feedback:visible textarea','Test note')
  await page.click('.feedback:visible button')
  assert.equal(await page.locator('.feedback:visible').count(),0)
  await page.goto(url+'?mode=wireVSS&sample=1')
  await page.waitForFunction(()=>document.querySelector('#state').textContent.endsWith(' ready'),null,{timeout:120000})
  await submit('Connect Client to API.')
  assert.match(await page.locator('.reply details').textContent(),/tool.draw-arrow from=\$obj1 to=\$obj2/)
  assert.deepEqual(errors,[])
  console.log('Playback, decision trace, memory, sources, feedback and learned arrow passed.')
}finally{await browser.close()}
