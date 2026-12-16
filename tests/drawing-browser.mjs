import assert from 'node:assert/strict'
import {readFile} from 'node:fs/promises'
import {pathToFileURL} from 'node:url'
const {chromium}=await import(process.env.PLAYWRIGHT_PATH?pathToFileURL(process.env.PLAYWRIGHT_PATH):'playwright-core')
const url=process.argv[2]??'http://127.0.0.1:8787/'
const browser=await chromium.launch({executablePath:process.env.CHROMIUM??'/usr/bin/chromium',headless:true})
const page=await browser.newPage({viewport:{width:1330,height:805},acceptDownloads:true})
const errors=[],loaded=[]
page.on('pageerror',e=>errors.push(e.message))
page.on('response',r=>{if(r.url().includes('.zip'))loaded.push(new URL(r.url()).pathname)})
page.on('console',m=>{if(m.type()==='error')console.error(m.text())})
page.on('dialog',d=>d.accept())
async function ready() {
  await page.waitForFunction(()=>/ready$/.test(document.querySelector('#state')?.textContent)||document.querySelector('#state.error'),null,{timeout:120000})
  assert.match(await page.textContent('#state'),/ready$/)
}
async function ask(text,expected){
  const count=await page.locator('.reply').count()
  await page.fill('#message',text)
  await page.press('#message','Enter')
  await ready()
  assert.equal(await page.locator('.reply').count(),count+1)
  const reply=await page.locator('.reply>p').last().textContent()
  console.log(text,reply)
  assert.match(reply,expected)
}
async function picture(file){
  await page.locator('#preview').evaluate(e=>e.decode())
  assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth===innerWidth))
  if(process.env.DB)await page.screenshot({path:process.env.DB+'/'+file+'.png'})
}
async function download(selector){
  const event=page.waitForEvent('download')
  await page.click(selector)
  return readFile(await (await event).path(),'utf8')
}
try{
  await page.goto(url)
  await ready()
  assert.equal(await page.textContent('#active-mode'),'toolVSS')
  assert.equal(await page.textContent('#active-reader'),'rVSS')
  assert.equal(await page.textContent('#counts'),'3 nodes · 0 arrows')
  assert.ok(await page.locator('#message').evaluate(e=>e.spellcheck))
  assert.ok(loaded.some(x=>x.endsWith('/toolVSS.zip')))
  assert.ok(!loaded.some(x=>/brainvss|wireVSS|pointVSA|circuitVSS|spell-assets/.test(x)))
  assert.ok(await page.evaluate(()=>document.querySelector('#board').getBoundingClientRect().left>=document.querySelector('.thread').getBoundingClientRect().right))
  await picture('desktop')
  await ask('Hello!',/Hi/)
  await ask('Draw an arrow from the blue node.',/\?$/)
  await ask('Thanks!',/welcome|No problem at all/)
  assert.equal(await page.textContent('#undo'),'Cancel')
  assert.equal(await page.textContent('#counts'),'3 nodes · 0 arrows')
  await ask('To API.',/Client → API/)
  await ask('Label the arrow Request.',/Request/)
  assert.equal(await page.textContent('#counts'),'3 nodes · 1 arrow')
  await picture('edited')
  const svg=await download('#svg')
  assert.match(svg,/data-from="obj1" data-to="obj2"/)
  assert.match(svg,/>Request<\/text>/)
  await page.click('#undo')
  await ready()
  assert.doesNotMatch(await download('#svg'),/>Request<\/text>/)
  await page.click('#redo')
  await ready()
  assert.equal(await download('#svg'),svg)
  const transcript=await download('#export')
  assert.match(transcript,/toolVSS · Chat \+ diagram/)
  assert.match(transcript,/\[Undo\][\s\S]*\[Redo\]/)
  assert.doesNotMatch(transcript,/syntax\.|<svg/)
  await page.setViewportSize({width:390,height:810})
  await picture('mobile')
  await page.click('#blank')
  await ready()
  assert.equal(await page.textContent('#counts'),'0 nodes · 0 arrows')
  await ask('Add a node named API.',/Added API/)
  await page.click('#reset')
  await ready()
  assert.equal(await page.textContent('#counts'),'3 nodes · 0 arrows')
  assert.deepEqual(errors,[])
  console.log('OK',loaded)
}finally{
  await browser.close()
}
