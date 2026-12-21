import assert from 'node:assert/strict'
import {pathToFileURL} from 'node:url'
const {chromium}=await import(process.env.PLAYWRIGHT_PATH?pathToFileURL(process.env.PLAYWRIGHT_PATH):'playwright-core')
const root=process.argv[2]??'https://ml-circuits-research.github.io/nlu-demo/'
const modes=process.argv.length>3?process.argv.slice(3):['toolVSS','wireVSS']
const browser=await chromium.launch({executablePath:process.env.CHROMIUM??'/usr/bin/chromium',headless:true})
try{
  for(const mode of modes){
    const page=await browser.newPage({viewport:{width:1380,height:850}})
    const requests=[],errors=[]
    page.on('pageerror',e=>errors.push(e.message))
    page.on('request',r=>requests.push(r.url()))
    const ready=async()=>{
      await page.waitForFunction(()=>/ready$/.test(document.querySelector('#state')?.textContent)||document.querySelector('#state.error'),null,{timeout:240000})
      assert.match(await page.textContent('#state'),/ready$/)
    }
    const drawing=()=>page.locator('#svg').evaluate(async e=>(await fetch(e.href)).text())
    const send=async text=>{
      const n=await page.locator('.reply').count()
      await page.fill('#message',text)
      await page.press('#message','Enter')
      await page.waitForFunction(n=>document.querySelectorAll('.reply').length>n,n,{timeout:120000})
      await ready()
      const reply=page.locator('.reply').last(),program=await reply.locator('h3').filter({hasText:/^(Diagram tool|Proposed calls)$/}).locator('xpath=following-sibling::pre[1]').textContent()
      const answer=await reply.locator('p').first().textContent()
      console.log(mode,text,answer,await page.textContent('#timing'),program)
      return program
    }
    await page.goto(root+'?sample=1&mode='+mode)
    await ready()
    assert.equal(await page.textContent('#active-mode'),mode)
    const before=await drawing()
    await page.fill('#message','help')
    await page.press('#message','Enter')
    await ready()
    const guide=page.locator('.reply').last()
    assert.match(await guide.textContent(),/tool.draw-help source=\$user/)
    assert.ok(await guide.locator('.lesson button').count()>=4)
    assert.equal(await drawing(),before)
    const first=guide.locator('.lesson button').first()
    await first.click()
    assert.equal(await page.inputValue('#message'),await first.textContent())
    const result=await send('Make API bigger and red.')
    assert.match(result,/@t2 /)
    assert.match(result,/tool\.draw-scale/)
    assert.match(result,/tool\.draw-set/)
    const after=await drawing()
    assert.notEqual(after,before)
    await page.click('#undo')
    await ready()
    assert.equal(await drawing(),before)
    await page.click('#redo')
    await ready()
    assert.equal(await drawing(),after)
    await send('Add a star named Spark.')
    await send('Move Cache below API.')
    await send('My name is Mia.')
    assert.equal(await page.textContent('#profile-facts dd'),'Mia')
    await send('What is my name?')
    assert.equal(await page.locator('.reply>p').last().textContent(),'Mia.')
    assert.ok(requests.every(r=>new URL(r).origin===new URL(root).origin))
    assert.ok(!requests.some(r=>['toolVSS','wireVSS','toolLLM'].some(m=>m!==mode&&r.includes('/'+m))))
    assert.deepEqual(errors,[])
    if(process.env.DB)await page.screenshot({path:process.env.DB+'/editor-'+mode+'.png'})
    await page.close()
  }
}finally{await browser.close()}
