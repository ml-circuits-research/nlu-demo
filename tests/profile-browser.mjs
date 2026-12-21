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
  const control=async name=>{await page.click('[data-profile-action='+name+']');await ready()}
  const send=async text=>{await page.fill('#message',text);await page.press('#message','Enter');await ready()}
  await page.goto(root+'?mode=toolVSS&view=profile')
  await ready()
  assert.equal(await page.inputValue('#chat-language'),'en')
  assert.equal(await page.locator('#chat-language option').count(),21)
  assert.equal(await page.locator('.profile-tile').count(),8)
  await page.selectOption('#chat-language','de')
  await page.waitForSelector('#language-note:has-text("cannot translate")')
  assert.equal(await page.inputValue('#chat-language'),'en')
  await page.selectOption('#chat-language','ro')
  await page.waitForSelector('#message[lang=ro]')
  await page.click('#mic')
  assert.equal(await page.evaluate(()=>window.dictation),'ro-RO')
  await page.keyboard.press('Escape')
  await control('start')
  assert.match(await page.textContent('.profile-turn p'),/^ro · /)
  await page.fill('#message','fail')
  await page.press('#message','Enter')
  await page.waitForSelector('#state.error')
  assert.equal(await page.inputValue('#message'),'fail')
  await send('Original untranslated message')
  assert.equal(await page.textContent('.user'),'Original untranslated message')
  assert.match(await page.locator('.reply p').last().innerText(),/^ro · /)
  assert.ok(await page.locator('.radar-body circle').count()>=2)
  await control('confirm')
  await control('reverse')
  await control('dismiss')
  await control('skip')
  await control('pause')
  await page.selectOption('#chat-language','en')
  await page.waitForSelector('#message[lang=en]')
  await control('start')
  await send('Connect Client to API.')
  await send('How many legs does a hen have?')
  assert.match(await page.locator('.reply>p').last().innerText(),/hand-core/)
  await page.click('#diagram-tab')
  assert.ok(await page.isVisible('#preview'))
  await page.click('#profile-tab')
  const downloading=page.waitForEvent('download')
  await page.click('#export')
  const file=await readFile(await (await downloading).path(),'utf8')
  assert.doesNotMatch(file,/Original untranslated|mentoring|working alone/)
  assert.match(file,/Connect Client/)
  await page.setViewportSize({width:390,height:844})
  assert.ok(await page.evaluate(()=>document.body.scrollWidth<=innerWidth))
  page.once('dialog',d=>d.accept())
  await control('clear')
  assert.equal(await page.locator('.profile-turn').count(),0)
  assert.equal(await page.locator('.reply').count(),2)
  assert.deepEqual(errors,[])
  console.log('Profile browser checks passed with simulated browser translation and real local models')
}finally{await browser.close()}
