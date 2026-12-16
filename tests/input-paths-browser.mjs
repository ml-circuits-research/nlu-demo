// Same initial state, same text. Inspect actual worker replies, not the labels on buttons.
import assert from 'node:assert/strict'
import {readFile,writeFile} from 'node:fs/promises'
import {pathToFileURL} from 'node:url'
const {chromium}=await import(process.env.PLAYWRIGHT_PATH?pathToFileURL(process.env.PLAYWRIGHT_PATH):'playwright-core')
const root=process.argv[2]??'http://127.0.0.1:8789/'
const modes=process.argv.length>3?process.argv.slice(3):['wireVSS','toolVSS','toolLLM']
const browser=await chromium.launch({executablePath:process.env.CHROMIUM??'/usr/bin/chromium',headless:true})
const report={}
try{
  for(const mode of modes){
    const page=await browser.newPage({viewport:{width:1340,height:836}})
    if(process.env.EDITOR_CANDIDATE){
      const {stage}=await import('./stage.mjs')
      await stage(page,root,[mode])
    }
    page.on('dialog',d=>d.accept())
    await page.addInitScript(()=>{
      window.replies=[]
      window.Worker=class extends Worker{
        constructor(...args){
          super(...args)
          this.addEventListener('message',({data})=>{
            if(data.reply)window.replies.push(data.reply)
          })
        }
      }
      window.SpeechRecognition=class{
        start(){window.speech=this}
        stop(){this.onend()}
        abort(){this.onend()}
        say(text){this.onresult({results:[Object.assign([{transcript:text+' send'}],{isFinal:true})]})}
      }
    })
    await page.goto(root+'?mode='+mode)
    const ready=()=>page.waitForFunction(()=>/ready$/.test(document.querySelector('#state').textContent),null,{timeout:240000})
    await ready()
    async function work(source,text){
      if(await page.locator('.reply').count()){
        await page.click('#reset')
        await ready()
      }
      if(source==='voice'){
        await page.click('#mic')
        await page.evaluate(t=>speech.say(t),text)
      }else if(source==='text'){
        await page.fill('#message',text)
        await page.click('#send')
      }else{
        await page.click('#'+source)
        await page.click('#layouts')
        await page.click('[data-layout=grid]')
      }
      await page.waitForSelector('.reply')
      await ready()
      if(source==='voice')await page.click('#mic')
      const label=await page.textContent('.origin')
      assert.equal(label,['direct','translated'].includes(source)?
        (source==='direct'?'Board (Direct)':'Board (Translated)'):'You ('+source+')')
      const question=await page.textContent('.request p')
      assert.equal(question,text)
      const downloading=page.waitForEvent('download')
      await page.click('#export')
      const saved=await readFile(await (await downloading).path(),'utf8')
      assert.ok(saved.includes(label+': '+text))
      const {input,clean,program,status,board,command,comparison}=await page.evaluate(()=>replies.at(-1))
      assert.equal(!!command,source==='direct')
      assert.equal(comparison?.via,['direct','translated'].includes(source)?source:undefined)
      return {input,clean,program,status,svg:board.svg,focus:board.focus,layout:board.layout}
    }
    const sentence='Arrange all nodes in a grid.'
    const ref=await work('direct',sentence)
    assert.equal(ref.layout,'grid')
    const typed=await work('text',sentence)
    for(const via of ['translated','voice'])assert.deepEqual(await work(via,sentence),typed)
    const rows=[]
    for(const text of [sentence,'arrange all nodes in a grid','grid layout','arrange all nodes in a tree']){
      const result=text===sentence?typed:await work('text',text)
      rows.push({text,program:result.program,status:result.status,layout:result.layout,gridMatchesDirect:result.svg===ref.svg})
    }
    console.log(mode,JSON.stringify(rows))
    report[mode]=rows
    await page.close()
  }
  if(process.env.DB)await writeFile(process.env.DB+'/input-paths.json',JSON.stringify(report,null,2)+'\n')
}finally{await browser.close()}
