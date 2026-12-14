import assert from 'node:assert/strict'
import {readFile} from 'node:fs/promises'
import {pathToFileURL} from 'node:url'
const {chromium}=await import(process.env.PLAYWRIGHT_PATH?pathToFileURL(process.env.PLAYWRIGHT_PATH):'playwright-core')
const url=process.argv[2]??'http://127.0.0.1:8787/'
const browser=await chromium.launch({executablePath:process.env.CHROMIUM??'/usr/bin/chromium',headless:true})
const page=await browser.newPage({viewport:{width:1280,height:820},acceptDownloads:true})
const errors=[],requests=[]
page.on('pageerror',e=>errors.push(e.message))
page.on('request',r=>requests.push(r.url()))
page.on('console',m=>{if(m.type()==='error')console.error(m.text())})
const ready=async()=>{
  await page.waitForFunction(()=>/ready$/.test(document.querySelector('#state')?.textContent)||document.querySelector('#state.error'),null,{timeout:90000})
  const status=await page.textContent('#state')
  assert.match(status,/ready$/)
  return status
}
const ask=async text=>{
  const n=await page.locator('.reply').count()
  await page.fill('#message',text)
  await page.press('#message','Enter')
  await ready()
  assert.equal(await page.locator('.reply').count(),n+1)
  console.log(text,await page.locator('.reply>p').last().textContent(),await page.textContent('#timing'))
}
try {
  await page.goto(url)
  assert.equal(await ready(),'rVSS ready')
  assert.equal(await page.locator('#message').evaluate(e=>e.spellcheck),true)
  assert.equal(await page.textContent('#active-mode'),'searchVSS · E17')
  assert.equal(await page.locator('select#mode').count(),0)
  assert.ok(requests.some(r=>r.includes('search-e17.bin.gz')))
  assert.ok(!requests.some(r=>/brainvss\.zip|spell-assets/.test(r)))
  await page.screenshot({path:'/tmp/chat-start.png'})
  await ask('I finally passed my driving test!')
  await ask('It took me three tries.')
  await page.locator('.rating button').first().click()
  await page.locator('summary').last().click()
  assert.match(await page.locator('details').last().textContent(),/prior exchanges in context 1/)
  assert.match(await page.locator('details').last().textContent(),/searchVSS selected reply/)
  const download=page.waitForEvent('download')
  await page.click('#export')
  const file=await download
  assert.match(file.suggestedFilename(),/^circuit-chat-rvss-\d+\.txt$/)
  const saved=await readFile(await file.path(),'utf8')
  const [header,...turns]=saved.trimEnd().split('\n\n')
  assert.match(header,/wireVSS.*[0-9a-f]{12} · rVSS · .+ · spelling browser$/)
  const answers=await page.locator('.reply>p').allTextContents()
  assert.deepEqual(turns,[
    'You: I finally passed my driving test!\nBot: '+answers[0]+' [Natural]',
    'You: It took me three tries.\nBot: '+answers[1]
  ])
  assert.doesNotMatch(saved,/syntax\.|generationMs|readingMs/)
  assert.match(await page.locator('details pre').first().textContent(),/syntax\./)
  await page.screenshot({path:'/tmp/chat-dialogue.png'})
  await page.selectOption('#reader','brainvss')
  assert.equal(await ready(),'brainVSS ready')
  assert.equal(await page.locator('.reply').count(),0)
  await ask('I finally passed my driving test!')
  await page.setViewportSize({width:390,height:780})
  await page.screenshot({path:'/tmp/chat-mobile.png'})
  assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth===innerWidth))
  await page.click('#reset')
  await ready()
  assert.equal(await page.locator('.reply').count(),0)
  await page.click('a[href="./settings.html"]')
  await page.waitForLoadState('load')
  assert.equal(await page.inputValue('#reader'),'brainvss')
  assert.equal(await page.inputValue('#spell'),'browser')
  assert.equal(await page.inputValue('#mode'),'searchVSS')
  await page.selectOption('#mode','wireVSS')
  const change=requests.length
  await page.selectOption('#spell','symbolic')
  await page.selectOption('#reader','rvss')
  assert.match(await page.textContent('#settings-status'),/Saved/)
  await page.click('section a')
  await ready()
  assert.ok(requests.some(r=>r.includes('spell-assets')))
  assert.equal(await page.textContent('#active-mode'),'wireVSS · E17')
  assert.ok(!requests.slice(change).some(r=>r.includes('search-e17.bin.gz')))
  assert.equal(await page.locator('#message').evaluate(e=>e.spellcheck),false)
  await ask('Helo there!')
  assert.equal(requests.filter(r=>!r.startsWith(new URL(url).origin+'/')).length,0)
  assert.deepEqual(errors,[])
  console.log('Passed browser checks')
}finally {
  console.log(errors,requests.filter(r=>r.includes('.zip')).map(r=>new URL(r).pathname))
  await browser.close()
}
