// Exercise both actual workers and the settings that feed the joint menu.
import {resolve,extname} from 'node:path'
import {pathToFileURL} from 'node:url'
import assert from 'node:assert/strict'
import {readFile} from 'node:fs/promises'
// The names and the build are those of the site under test.
const {default:release}=await import(pathToFileURL(resolve(process.env.PREVIEW??new URL('../docs',import.meta.url).pathname,'build/manifest.mjs')))
const {chromium}=await import(process.env.PLAYWRIGHT_PATH?pathToFileURL(process.env.PLAYWRIGHT_PATH):'playwright-core')
const url='https://ml-circuits-research.github.io/nlu-demo/'
const browser=await chromium.launch({executablePath:process.env.CHROMIUM??'/usr/bin/chromium',headless:true})
try{
  const page=await browser.newPage({viewport:{width:390,height:844}})
  const errors=[]
  page.on('pageerror',e=>errors.push(e.message))
  page.on('requestfailed',r=>console.log('Request failed',r.url()))
  if(process.env.PREVIEW)await page.route(url+'**',async route=>{
    const root=resolve(process.env.PREVIEW)
    const name=decodeURIComponent(new URL(route.request().url()).pathname.slice(new URL(url).pathname.length))
    const path=resolve(root,name+(name===''||name.endsWith('/')?'index.html':''))
    assert(path.startsWith(root+'/'))
    const mime={'.mjs':'text/javascript','.css':'text/css','.html':'text/html','.json':'application/json','.svg':'image/svg+xml','.wasm':'application/wasm'}
    await route.fulfill({body:await readFile(path),contentType:mime[extname(path)]??'application/octet-stream'})
  })
  const go=path=>page.goto(url+path,{waitUntil:'domcontentloaded'})
  const edit=async (id,value)=>{
    const field=page.locator('#'+id)
    await field.fill(String(value))
    await field.blur()
  }
  const show=async (mode,request)=>{
    await go('?sample=1&mode='+mode)
    await page.waitForFunction(()=>!document.getElementById('message').readOnly,null,{timeout:60000})
    assert.equal(await page.locator('#active-profile').textContent(),release.active[mode].label.split(' · ')[1])
    assert.equal(await page.locator('#active-build').textContent(),release.release.slice(0,8))
    await page.fill('#message',request)
    await page.click('#send')
    const message=await page.locator('#log .reply p').first().innerText()
    console.log(mode,request,message)
    return message
  }
  await go('settings.html')
  await page.waitForSelector('#context-size')
  assert(await page.evaluate(()=>document.body.scrollWidth<=innerWidth))
  await edit('context-size',1)
  assert.match(await show('toolVSS','Connect Client to API.'),/context size/)
  await go('settings.html')
  await page.click('#full-window')
  await edit('plan-size',1)
  assert.match(await show('wireVSS','What is a baby whale called?'),/limit exceeded/)
  await go('settings.html')
  await page.click('#full-window')
  for(const mode of ['toolVSS','wireVSS',...['wireVSA','textVSA'].filter(m=>release.active[m])]){
    const answer=await show(mode,'What is a baby whale called?')
    assert.match(answer,/calf/)
  }
  await go('model-comparison/')
  await page.waitForSelector('#send:enabled',{timeout:60000})
  assert.equal(await page.locator('#panes section').count(),2)
  await page.fill('#request','Connect Client to API.')
  await page.click('#send')
  await page.waitForFunction(()=>[...document.querySelectorAll('.results')].every(e=>e.textContent.includes('tool.draw-arrow')),null,{timeout:60000})
  console.log('Both comparison workers returned tool calls',release.release)
  assert.deepEqual(errors,[])
}finally{await browser.close()}
