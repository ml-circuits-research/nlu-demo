import assert from 'node:assert/strict'
import {pathToFileURL} from 'node:url'
import {readFile} from 'node:fs/promises'
const {chromium}=await import(process.env.PLAYWRIGHT_PATH?pathToFileURL(process.env.PLAYWRIGHT_PATH):'playwright-core')
const root=process.argv[2]??'https://ml-circuits-research.github.io/nlu-demo/'
const browser=await chromium.launch({executablePath:process.env.CHROMIUM??'/usr/bin/chromium',headless:true})
try{
  const page=await browser.newPage({viewport:{width:1360,height:800}})
  const errors=[]
  page.on('pageerror',error=>errors.push(error.message))
  page.on('request',request=>{if(request.url().startsWith('http'))assert.equal(new URL(request.url()).origin,new URL(root).origin)})
  // Isolate the UI from vendor pack downloads. The profile and VSS models are real.
  await page.addInitScript(()=>{
    window.SpeechRecognition=class{
      start(){window.dictation=this.lang}
      abort(){}
    }
    Object.defineProperty(window,'Translator',{value:{
      availability:async pair=>pair.sourceLanguage==='de'?'unavailable':'available',
      create:async ({sourceLanguage,targetLanguage})=>({
        async translate(text){
          if(text==='fail')throw Error('Simulated translation failure')
          return sourceLanguage==='ro'?'I prefer working alone but love mentoring young engineers.':targetLanguage+' · '+text
        },
        destroy(){}
      })
    }})
  })
  const ready=()=>page.waitForFunction(()=>/ready$/.test(document.getElementById('state').textContent),null,{timeout:180000})
  const send=async text=>{await page.fill('#message',text);await page.press('#message','Enter');await ready()}
  await page.goto(root+'?mode=toolVSS&view=profile')
  await ready()
  assert.equal(await page.locator('#chat-language,#profile-strategy').count(),0)
  const settings=page.frameLocator('#settings-frame')
  await page.click('#open-settings')
  await settings.locator('body.embedded-settings').waitFor()
  assert.equal(await settings.locator('#chat-language').inputValue(),'en')
  assert.equal(await settings.locator('#chat-language option').count(),21)
  assert.equal(await page.locator('.profile-tile').count(),8)
  await settings.locator('#chat-language').selectOption('de')
  await page.waitForSelector('#language-note:has-text("cannot translate")')
  assert.equal(await settings.locator('#chat-language').inputValue(),'en')
  await settings.locator('#chat-language').selectOption('ro')
  await page.waitForSelector('#message[lang=ro]')
  await page.click('#close-settings')
  await page.click('#mic')
  assert.equal(await page.evaluate(()=>window.dictation),'ro-RO')
  await page.keyboard.press('Escape')
  await page.fill('#message','fail')
  await page.press('#message','Enter')
  await page.waitForSelector('#state.error')
  assert.equal(await page.inputValue('#message'),'fail')
  await send('Original untranslated message')
  assert.equal(await page.textContent('.user'),'Original untranslated message')
  assert.match(await page.locator('.reply p').last().innerText(),/^ro · /)
  assert.ok(await page.locator('.radar-body circle').count()>=2)
  await page.click('#open-settings')
  await settings.locator('body.embedded-settings').waitFor()
  assert.equal(await settings.locator('#chat-language').inputValue(),'ro')
  await settings.locator('#chat-language').selectOption('en')
  await page.waitForSelector('#message[lang=en]')
  await page.click('#close-settings')
  assert.equal(await page.locator('#board-mode,[data-profile-action],#profile-return,#explore-profile').count(),0)
  await send('Draw a diagram: Client -> API -> Cache.')
  assert.equal(await page.isVisible('#preview'),true)
  await send('How many legs does a hen have?')
  assert.match(await page.locator('.reply>p').last().innerText(),/hand-core/)
  await page.click('#diagram-tab')
  assert.ok(await page.isVisible('#preview'))
  await page.click('#profile-tab')
  const downloading=page.waitForEvent('download')
  await page.click('#export')
  const file=await readFile(await (await downloading).path(),'utf8')
  assert.doesNotMatch(file,/Original untranslated|mentoring|working alone/)
  assert.match(file,/Draw a diagram/)
  await page.setViewportSize({width:390,height:844})
  assert.ok(await page.evaluate(()=>document.body.scrollWidth<=innerWidth))
  page.once('dialog',d=>d.accept())
  await page.click('#reset')
  await ready()
  assert.equal(await page.locator('.profile-turn').count(),0)
  assert.equal(await page.locator('.reply').count(),0)
  await page.goto(root+'settings.html')
  await page.waitForSelector('#chat-language option[value=ro]',{state:'attached'})
  await page.selectOption('#chat-language','ro')
  await page.waitForSelector('#chat-language:enabled')
  await page.selectOption('#profile-strategy','wireVSS')
  await page.selectOption('#spell','off')
  await page.click('#start-chat')
  await ready()
  assert.equal(await page.getAttribute('#message','lang'),'ro')
  assert.match(await page.textContent('#active-profile'),/wireVSS/)
  assert.equal(await page.textContent('#spelling'),'Off')
  // No credentials or outgoing API calls. A link cannot authorize a provider.
  await page.goto(root+'settings.html')
  await page.selectOption('#mode','apiLLM')
  await page.goto(root+'?profile=apiLLM')
  await page.waitForSelector('#state.error')
  assert.equal(await page.textContent('#active-profile'),'Off')
  await page.click('#open-settings')
  const selector=settings.locator('#profile-strategy')
  await settings.locator('body.embedded-settings').waitFor()
  page.once('dialog',dialog=>dialog.dismiss())
  await selector.selectOption('apiLLM')
  assert.equal(await selector.inputValue(),'off')
  page.once('dialog',dialog=>dialog.accept())
  await selector.selectOption('apiLLM')
  assert.equal(await page.textContent('#active-profile'),'apiLLM')
  await page.reload()
  await page.waitForSelector('#state.error')
  assert.equal(await page.textContent('#active-profile'),'Off')
  assert.deepEqual(errors,[])
  console.log('Profile browser checks passed with simulated browser translation and real local models')
}finally{await browser.close()}
