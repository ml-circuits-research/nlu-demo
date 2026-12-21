// Exercise the published UI without any credential or translation service.
import assert from 'node:assert/strict'
import {pathToFileURL} from 'node:url'
const {chromium}=await import(process.env.PLAYWRIGHT_PATH?pathToFileURL(process.env.PLAYWRIGHT_PATH):'playwright-core')
const root='https://ml-circuits-research.github.io/nlu-demo/'
const browser=await chromium.launch({executablePath:process.env.CHROMIUM??'/usr/bin/chromium',headless:true})
try{
  for(const reader of ['rvss','brainvss']){
    const page=await browser.newPage()
    const urls=[],errors=[]
    page.on('pageerror',err=>errors.push(String(err)))
    page.on('request',r=>urls.push(r.url()))
    const ready=()=>page.waitForFunction(()=>/ready$/.test(document.querySelector('#state')?.textContent),null,{timeout:120000})
    const send=async text=>{
      const n=await page.locator('.reply').count()
      await page.fill('#message',text)
      await page.press('#message','Enter')
      await page.waitForFunction(n=>document.querySelectorAll('.reply').length>n,n,{timeout:90000})
      await ready()
      return page.locator('.reply').last().innerText()
    }
    await page.goto(root+'?mode=toolVSS&reader='+reader+'&profile=toolVSS')
    await ready()
    assert.match(await page.textContent('#active-profile'),/toolVSS/)
    const changeStrategy=async (from,to)=>{
      await page.click('#open-settings')
      const selector=page.frameLocator('#settings-frame').locator('#profile-strategy')
      await page.frameLocator('#settings-frame').locator('body.embedded-settings').waitFor()
      assert.equal(await selector.inputValue(),from)
      await selector.selectOption(to)
      await page.click('#close-settings')
      assert.equal(new URL(page.url()).searchParams.get('profile'),to)
      assert.equal(new URL(page.url()).searchParams.get('reader'),reader)
      assert.equal(await page.isVisible('#changed-settings'),false)
    }
    console.log(reader,await page.textContent('#active-build'))
    await send('I love reading novels.')
    assert.match(await page.textContent('.profile-updates'),/Reading/i)
    assert.match(await page.locator('.profile-trace').last().textContent(),/syntax\.clause.*|tool\.profile-observe/)
    await changeStrategy('toolVSS','wireVSS')
    await send("I don't like reading novels.")
    assert.equal(await page.locator('.profile-turn.reply').count(),2)
    assert.match(await page.locator('.profile-trace').last().textContent(),/tool\.profile-observe axis=reading direction=negative/)
    for(const mode of ['toolVSS','wireVSS'])assert.ok(urls.some(url=>url.includes('/'+mode+'/weights/axes-'+reader+'.zip')))
    assert.equal(urls.some(url=>url.includes('encoder.zip')),false)
    assert.match(await send('Draw a diagram where Web connects to Search and Archive.'),/3 nodes/)
    assert.match(await send('Rename Archive to Records.'),/Records/)
    assert.match(await send('Make Records blue.'),/blue/)
    assert.match(await send('How many legs does a hen have?'),/A hen has 2 legs/)
    await changeStrategy('wireVSS','mini')
    const reply=await send('I enjoy mentoring junior researchers.')
    assert.match(reply,/MiniLM/i)
    assert.ok(urls.some(url=>url.includes('encoder.zip')))
    assert.match(await page.locator('.compact-count').innerText(),/3 answers/)
    assert.ok(urls.filter(url=>url.startsWith('http')).every(url=>new URL(url).origin===new URL(root).origin))
    await page.setViewportSize({width:390,height:844})
    assert.ok(await page.evaluate(()=>document.body.scrollWidth<=innerWidth))
    assert.deepEqual(errors,[])
    await page.close()
    console.log(reader,'strategy switching, profile continuity, diagram and knowledge passed')
  }
}finally{await browser.close()}
