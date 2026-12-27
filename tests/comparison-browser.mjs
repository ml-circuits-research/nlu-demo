// The settings page and the comparison page in a real browser, with the real local models.
// PREVIEW serves a built docs directory (default: this checkout). The external provider is a local stub: no request leaves the machine.
import {resolve,extname,join} from 'node:path'
import {pathToFileURL} from 'node:url'
import assert from 'node:assert/strict'
import {readFile} from 'node:fs/promises'
const {chromium}=await import(process.env.PLAYWRIGHT_PATH?pathToFileURL(process.env.PLAYWRIGHT_PATH):'playwright-core')
const base='https://ml-circuits-research.github.io/nlu-demo/'
const root=resolve(process.env.PREVIEW??new URL('../docs',import.meta.url).pathname)
const {default:manifest}=await import(pathToFileURL(root+'/build/manifest.mjs'))
const {default:webmeet}=await import(pathToFileURL(root+'/model-comparison/webmeet.mjs'))
const {wireVSS,toolVSS}=manifest.active,vectors=['wireVSA','textVSA'].map(m=>manifest.active[m]).filter(Boolean)
const mime={'.mjs':'text/javascript','.css':'text/css','.html':'text/html','.json':'application/json','.svg':'image/svg+xml','.wasm':'application/wasm'}
const browser=await chromium.launch({executablePath:process.env.CHROMIUM??'/usr/bin/chromium',headless:true})
async function open(width,change={}){
  const context=await browser.newContext({viewport:{width,height:844},hasTouch:width<500})
  const page=await context.newPage()
  const seen={errors:[],zips:[],provider:0,outside:[]}
  page.on('pageerror',e=>seen.errors.push(e.message))
  await context.route('**',async route=>{
    const url=new URL(route.request().url())
    if(url.protocol==='blob:')return route.continue()
    if(url.origin==='https://api.openai.com'){
      seen.provider++
      // One arrow, then stop. Every request carries the tools of the menu and one tool to stop.
      const {messages,tools}=route.request().postDataJSON()
      assert.equal(tools.length,webmeet.apiCount+1)
      const next=messages[1].content.includes('Calls so far')?{name:'stop',arguments:'{}'}:{name:'draw_arrow',arguments:'{"from":"obj1","to":"obj2"}'}
      return route.fulfill({json:{choices:[{finish_reason:'tool_calls',message:{tool_calls:[{type:'function',function:next}]}}],usage:{prompt_tokens:9,completion_tokens:1}}})
    }
    if(!url.href.startsWith(base)){seen.outside.push(url.href);return route.abort()}
    let name=decodeURIComponent(url.pathname.slice(new URL(base).pathname.length))
    if(!name||name.endsWith('/'))name+='index.html'
    if(name.endsWith('.zip'))seen.zips.push(name)
    const body=await readFile(join(root,name)).catch(()=>null)
    if(!body){seen.errors.push('Missing '+name);return route.fulfill({status:404,body:''})}
    await route.fulfill({body:change[name]?.(body.toString())??body,contentType:mime[extname(name)]??'application/octet-stream'})
  })
  return {page,seen}
}
const shot=(page,name,options)=>process.env.SHOTS&&page.screenshot({path:resolve(process.env.SHOTS,name+'.png'),fullPage:true,...options})
const fits=page=>page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth)
const key='sk-local-stub',preferences=page=>page.evaluate(()=>JSON.parse(localStorage.getItem('circuit-chat.preferences')))

async function settings(width){
  const {page,seen}=await open(width)
  await page.goto(base+'settings.html')
  await page.waitForSelector('#mode:enabled')
  assert(await fits(page))
  assert.equal(await page.isVisible('#compare-models'),true)
  assert.equal(await page.textContent('#mode option[value=wireVSS]'),wireVSS.label)
  assert.equal(await page.textContent('#wireVSS-size'),(wireVSS.bytes/1e6).toFixed(1)+' MB')
  assert.equal(await page.textContent('#toolVSS-size'),(toolVSS.bytes/1e6).toFixed(1)+' MB')
  for(const v of vectors)assert.equal(await page.textContent('#'+v.mode+'-size'),(v.bytes/1e6).toFixed(1)+' MB')
  assert.doesNotMatch(await page.innerText('#about-models'),/not stated|undefined|NaN/)
  assert.equal((await page.textContent('#toolLLM-size'))==='Not in this build',!manifest.active.toolLLM)
  await shot(page,'settings-'+width)
  await page.selectOption('#reader','brainvss')
  await page.selectOption('#spell','symbolic')
  await page.selectOption('#mode','apiLLM')
  assert.equal(await page.isVisible('#api-settings'),true)
  assert.equal(await page.isVisible('#joint-limits'),false)
  assert.equal(await page.inputValue('#reader'),'direct')
  await shot(page,'settings-api-'+width)
  await page.selectOption('#mode','toolVSS')
  await page.fill('#plan-size','7')
  await page.locator('#plan-size').blur()
  const saved=await preferences(page)
  assert.deepEqual([saved.mode,saved.reader,saved.spelling,saved.planSize],['toolVSS','brainvss','symbolic',7])
  assert.match(await page.textContent('#settings-status'),/Saved/)
  await page.click('#full-window')
  assert.equal(await page.inputValue('#plan-size'),String(toolVSS.joint.positions))
  assert.deepEqual([seen.errors,seen.outside,seen.zips],[[],[],[]])
  await page.context().close()
}
async function embedded(){
  const {page,seen}=await open(390)
  await page.goto(base)
  await page.click('#open-settings')
  const frame=page.frameLocator('#settings-frame')
  await frame.locator('body.embedded-settings').waitFor()
  await frame.locator('#mode:enabled').waitFor()
  assert.equal(await frame.locator('#start-chat').isVisible(),false)
  assert.equal(await frame.locator('#compare-models').getAttribute('target'),'_blank')
  await shot(page,'settings-in-chat-390',{fullPage:false})
  await frame.locator('#mode').selectOption('toolVSS')
  await page.click('#close-settings')
  await page.waitForFunction(()=>document.getElementById('apply-settings').textContent.includes('toolVSS'))
  assert.deepEqual(seen.errors,[])
  await page.context().close()
}
async function comparison(width){
  const {page,seen}=await open(width)
  const ready=n=>page.waitForFunction(n=>document.querySelectorAll('#panes section').length===n&&!document.getElementById('send').disabled,n,{timeout:90000})
  const send=async text=>{await page.fill('#request',text);await page.click('#send')}
  await page.goto(base+'model-comparison/')
  await ready(2)
  assert.deepEqual(await page.locator('#models :checked').evaluateAll(l=>l.map(e=>e.value)),[wireVSS.name,toolVSS.name])
  assert.equal(await page.locator('#models input').count(),Object.keys(manifest.active).length+1)
  for(const text of ['Connect Client to API.','Make Client red.']){
    await send(text)
    await ready(2)
  }
  for(const pane of await page.locator('#panes section').all()){
    const cards=await pane.locator('article').allInnerTexts()
    console.log(width,await pane.locator('h3').innerText(),cards.map(t=>t.split('\n').slice(0,3).join(' | ')))
    assert.equal(cards.length,2)
    assert.match(await pane.locator('article').last().textContent(),/Tool calls · \d.*tool\.draw-arrow/s)
    assert.match(cards[0],/\d+ ms/)
  }
  assert(await fits(page))
  await shot(page,'comparison-'+width)
  // A model ticked later gets the same requests; the other panes keep theirs.
  await page.uncheck('#models input[value="'+toolVSS.name+'"]')
  await ready(1)
  await page.check('#models input[value="'+toolVSS.name+'"]')
  await ready(2)
  assert.deepEqual(await page.locator('#panes section').evaluateAll(l=>l.map(e=>e.querySelectorAll('article').length)),[2,2])
  assert.equal(await page.locator('#panes h3').first().innerText(),wireVSS.label)
  // A model that writes a vector is not ticked at first; ticked, it gets the same requests, and its weights are loaded only then.
  for(const v of vectors){
    assert(!seen.zips.some(z=>z.includes(v.name)))
    await page.check('#models input[value="'+v.name+'"]')
    await ready(3)
    assert.equal(await page.locator('#panes section',{hasText:v.label}).locator('article').count(),2)
    assert(seen.zips.some(z=>z.includes(v.name)))
    await page.uncheck('#models input[value="'+v.name+'"]')
    await ready(2)
  }
  // The external model asks for a key, then for consent, before it gets one earlier request.
  const box=page.locator('#models input[value=apiLLM]')
  await box.click()
  assert.equal(await box.isChecked(),false)
  await page.selectOption('#api-preset',{index:1})
  await page.fill('#api-key',key)
  const asked=[]
  page.once('dialog',d=>{asked.push(d.message());return d.dismiss()})
  await page.click('#api-save')
  await page.waitForFunction(()=>!document.querySelector('#models input[value=apiLLM]').checked)
  assert.match(asked[0],/Replay all 2 previous requests/)
  assert.equal(seen.provider,0)
  page.once('dialog',d=>d.accept())
  await box.click()
  await ready(3)
  assert(seen.provider>=2)
  assert.equal(await page.isVisible('#api-warning'),true)
  assert(await fits(page))
  await shot(page,'comparison-api-stub-'+width)
  const file=page.waitForEvent('download')
  await page.click('#export')
  const text=await readFile(await (await file).path(),'utf8')
  assert(text.includes(wireVSS.name)&&text.includes(toolVSS.name)&&!text.includes(key))
  await page.uncheck('#models input[value=apiLLM]')
  await ready(2)
  const calls=seen.provider
  await send('Add a node named Store.')
  await ready(2)
  assert.equal(seen.provider,calls)
  assert.deepEqual([seen.errors,seen.outside],[[],[]])
  await page.context().close()
}
// A build with toolLLM: both pages show it with its size, and nothing of it loads before it is ticked.
async function languageModel(){
  const info=JSON.parse(await readFile(join(root,'build/gemma/model.json'))),item={name:'toolLLM',mode:'toolLLM',label:'toolLLM · test',sha256:'0'.repeat(64)}
  const {page,seen}=await open(1280,manifest.active.toolLLM?{}:{
    'build/manifest.mjs':s=>{const m=JSON.parse(s.slice(15));m.active.toolLLM=item;m.gemma=info;return 'export default '+JSON.stringify(m)},
    'model-comparison/manifest.json':s=>{const m=JSON.parse(s);m.items.push(item);m.files['gemma/model.json']=item.sha256;return JSON.stringify(m)}
  })
  const size=(info.parts.reduce((n,p)=>n+p.bytes,0)/1e6).toFixed(1)+' MB'
  await page.goto(base+'settings.html')
  await page.selectOption('#mode','toolLLM')
  assert.match(await page.innerText('#about-models'),new RegExp(size.replace('.','\\.')+' · this browser'))
  await page.selectOption('#mode','wireVSS')
  await page.goto(base+'model-comparison/')
  const row=page.locator('#models label',{hasText:'toolLLM'})
  assert((await row.innerText()).includes(size))
  assert.equal(await row.locator('input').isChecked(),false)
  assert(!seen.zips.some(z=>z.includes('gemma')))
  assert.deepEqual(seen.errors,[])
  await page.context().close()
}
try{
  const only=process.argv[2]
  if(!only||only==='settings'){await settings(390);await settings(1280);await embedded();await languageModel()}
  if(!only||only==='comparison'){await comparison(390);await comparison(1280)}
  console.log('Settings and comparison checks passed',manifest.release)
}finally{await browser.close()}
