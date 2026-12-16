import assert from 'node:assert/strict'
import {readFile} from 'node:fs/promises'
import {pathToFileURL} from 'node:url'
const {chromium}=await import(process.env.PLAYWRIGHT_PATH?pathToFileURL(process.env.PLAYWRIGHT_PATH):'playwright-core')
const root=process.argv[2]??'http://127.0.0.1:8789/'
const mode=process.argv[3]??'wireVSS'
const browser=await chromium.launch({executablePath:process.env.CHROMIUM??'/usr/bin/chromium',headless:true})
try{
  const page=await browser.newPage({viewport:{width:1340,height:836}})
  const errors=[]
  page.on('pageerror',e=>errors.push(e.message))
  await page.addInitScript(()=>{
    window.SpeechRecognition=class {
      start(){window.speech=this}
      stop(){this.onend()}
      abort(){this.onend()}
      say(...words){this.onresult({results:words.map(transcript=>[{transcript}])})}
    }
  })
  const ready=()=>page.waitForFunction(()=>/ready$/.test(document.querySelector('#state')?.textContent),null,{timeout:240000})
  const transcript=async()=>{
    const downloading=page.waitForEvent('download')
    await page.click('#export')
    return readFile(await (await downloading).path(),'utf8')
  }
  await page.goto(root+'?mode='+mode)
  await ready()
  const msg=page.locator('#message'),mic=page.locator('#mic')
  assert.equal(await page.evaluate(()=>window.speech===undefined),true)
  await msg.fill('Move Cache above API.')
  await msg.evaluate(e=>e.setSelectionRange(5,16))
  await mic.click()
  assert.ok(await page.isDisabled('#send'))
  assert.ok(await page.isDisabled('#help'))
  assert.equal(await page.evaluate(()=>speech.lang),'en-US')
  await page.evaluate(()=>speech.say('Cloud'))
  assert.equal(await msg.inputValue(),'Move Cloud API.')
  await page.evaluate(()=>speech.say('Cache','below'))
  await msg.press('Enter')
  assert.equal(await page.locator('.reply').count(),0)
  await mic.click()
  assert.equal(await msg.inputValue(),'Move Cache below API.')
  assert.equal(await page.locator('.reply').count(),0)
  await mic.click()
  await page.evaluate(()=>speech.say('cancel this'))
  await page.keyboard.press('Escape')
  await page.evaluate(()=>speech.say('late result'))
  assert.equal(await msg.inputValue(),'Move Cache below API.')
  await mic.click()
  await page.evaluate(()=>speech.onerror({error:'not-allowed'}))
  assert.match(await page.textContent('#voice-note'),/microphone access/)
  assert.equal(await msg.inputValue(),'Move Cache below API.')
  await msg.press('Enter')
  await ready()
  await page.click('button[title=Dislike]')
  await page.fill('.feedback textarea','Expect a vertical move.\nKeep the colour.')
  await msg.fill('Hello!')
  await msg.press('Enter')
  await ready()
  await page.locator('button[title=Like]').last().click()
  const saved=await transcript()
  assert.match(saved,/You: Move Cache below API\.[\s\S]*\[Dislike\]\nFeedback: Expect a vertical move\.\n  Keep the colour\.\n\nYou: Hello![\s\S]*\[Like\]/)
  if(process.env.DB)await page.screenshot({path:process.env.DB+'/dictate.png'})
  await page.locator('button[title=Like]').first().click()
  assert.doesNotMatch(await transcript(),/Feedback:|Expect a vertical move/)
  await page.setViewportSize({width:390,height:768})
  assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth===innerWidth))
  await page.addInitScript(()=>{window.SpeechRecognition=window.webkitSpeechRecognition=undefined})
  await page.goto(root+'?mode=toolVSS')
  await ready()
  assert.ok(await mic.isDisabled())
  assert.match(await page.textContent('#voice-note'),/unavailable/)
  await msg.fill('Typed text')
  assert.ok(await page.isEnabled('#send'))
  assert.deepEqual(errors,[])
  console.log(mode,'passed simulated browser dictation, permission denial, cancellation, feedback export and unsupported browser')
}finally{await browser.close()}
