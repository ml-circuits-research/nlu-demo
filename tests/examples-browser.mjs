import assert from 'node:assert/strict'
import {pathToFileURL} from 'node:url'
const {chromium}=await import(process.env.PLAYWRIGHT_PATH?pathToFileURL(process.env.PLAYWRIGHT_PATH):'playwright-core')
const root=process.argv[2]??'https://ml-circuits-research.github.io/nlu-demo/'
const browser=await chromium.launch({executablePath:process.env.CHROMIUM??'/usr/bin/chromium',headless:true})
try{
  const page=await browser.newPage({viewport:{width:390,height:844}})
  const errors=[]
  page.on('pageerror',error=>errors.push(error.message))
  await page.goto(root)
  await page.waitForFunction(()=>/ready$/.test(document.getElementById('state').textContent),null,{timeout:120000})
  assert.equal(await page.locator('#manual,#help,.starters').count(),0)
  assert.ok(await page.locator('#load-world + #examples').isVisible())
  assert.ok(await page.getByRole('button',{name:'Examples',exact:true}).locator('svg').isVisible())
  assert.equal(await page.locator('.configuration svg').count(),4)
  assert.equal(await page.textContent('#runtime'),'Local')
  await page.locator('.configuration div').first().focus()
  assert.match(await page.locator('.configuration div').first().evaluate(d=>getComputedStyle(d,'::after').content),/Formalizer/)
  for(const width of [320,390,1280,390]){
    await page.setViewportSize({width,height:844})
    assert.ok(await page.evaluate(()=>document.body.scrollWidth<=innerWidth))
  }
  const draft='Keep my own draft.'
  await page.fill('#message',draft)
  await page.click('#examples')
  await page.waitForSelector('#example-list button')
  assert.equal(await page.locator('#example-list h3').count(),3)
  assert.ok(await page.locator('#example-list button').count()>=300)
  for(const module of ['profiling','knowledge','diagram']){
    await page.selectOption('#example-module',module)
    for(const level of ['complex','simple']){
      await page.selectOption('#example-level',level)
      assert.ok(await page.locator('#example-list button').count()>0)
      assert.equal(await page.locator('#example-list button:not([data-module="'+module+'"][data-level="'+level+'"])').count(),0)
    }
  }
  const row=page.locator('#example-list button:has(small)').first()
  const text=await row.locator('span').textContent()
  await page.fill('#example-search','no-match-456789')
  assert.match(await page.textContent('#example-count'),/No matches/)
  await page.fill('#example-search',text.toUpperCase())
  assert.equal(await row.locator('span').textContent(),text)
  assert.ok(await page.evaluate(()=>['examples-panel','example-list'].every(id=>{
    const panel=document.getElementById(id)
    return panel.scrollWidth<=panel.clientWidth&&panel.getBoundingClientRect().bottom<=innerHeight
  })))
  await row.click()
  assert.equal(await page.inputValue('#message'),draft+'\n'+text)
  assert.equal(await page.locator('.request').count(),0)
  assert.equal(await page.isVisible('#examples-panel'),false)
  assert.ok(await page.evaluate(()=>document.activeElement.id==='message'))
  await page.fill('#message','x'.repeat(1400))
  await page.click('#examples')
  await row.click()
  assert.match(await page.textContent('#example-count'),/exceed/)
  await page.keyboard.press('Escape')
  assert.equal(await page.inputValue('#message'),'x'.repeat(1400))
  await page.fill('#message','help')
  await page.press('#message','Enter')
  await page.waitForSelector('.reply',{timeout:120000})
  assert.match(await page.locator('.reply details').textContent(),/Decision by (tool|wire)VSS/)
  await page.click('#examples')
  assert.ok(await page.locator('#example-list button').count()>0)
  assert.deepEqual(errors,[])
  console.log('Examples filters, context, draft preservation, mobile layout and typed help passed')
}finally{await browser.close()}
