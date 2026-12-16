// Raw SOP programs from the shipped GGUF on a fixed dev subset. No reference programs enter Chromium.
import {readFile,writeFile} from 'node:fs/promises'
import {pathToFileURL, fileURLToPath} from 'node:url'
import assert from 'node:assert/strict'
import {stage} from './stage.mjs'
const {chromium}=await import(process.env.PLAYWRIGHT_PATH?pathToFileURL(process.env.PLAYWRIGHT_PATH):'playwright-core')
const root=process.argv[2]??'http://127.0.0.1:8789/'
const group=process.env.EDITOR_CANDIDATE?'next':'common'
const dir=fileURLToPath(new URL('../../external-data/wirevm/diagram-dialogue/'+group+'/',import.meta.url))
const inputs=JSON.parse(await readFile(dir+'compression-inputs.json'))
const browser=await chromium.launch({executablePath:process.env.CHROMIUM??'/usr/bin/chromium',headless:true,args:['--disable-gpu']})
try{
  const page=await browser.newPage(),other=[]
  await stage(page,root,['toolLLM'])
  page.on('request',r=>{if(new URL(r.url()).origin!==new URL(root).origin)other.push(r.url())})
  page.on('console',m=>{if(['log','error'].includes(m.type()))console.log(m.text().slice(0,240))})
  await page.goto(root+'guide.html')
  const output=await page.evaluate(async inputs=>{
    const {loadGemma}=await import('./function-gemma.mjs')
    const {prompt}=await import('./build/wire/editor.mjs')
    const {unpack}=await import('./build/wire/editor-network.mjs')
    const {default:manifest}=await import('./build/manifest.mjs')
    const load=async name=>{
      const bytes=await (await fetch('./build/'+name)).arrayBuffer()
      const digest=await crypto.subtle.digest('SHA-256',bytes)
      if(Array.from(new Uint8Array(digest),n=>n.toString(16).padStart(2,'0')).join('')!==manifest.files[name].sha256)
        throw Error('Checksum mismatch')
      return bytes
    }
    const model=await loadGemma({info:manifest.gemma,stage:console.log,prompt,unpack,load})
    for(const {scene,text,tokens} of inputs){
      const ids=await model.tokenize(prompt(scene,[],text))
      if(JSON.stringify(tokens)!==JSON.stringify(ids))throw Error('Tokenizer disagreement '+text)
    }
    const result=[]
    for(const {scene,text} of inputs){
      const t=performance.now()
      let program='',error=''
      try{program=await model.generate(scene,[],text)}
      catch(e){error=e.message}
      result.push({text,program,error,ms:performance.now()-t})
      if(result.length%16===0)console.log(result.length,'turns',Math.round(performance.now()/1000),'seconds')
    }
    await model.close()
    return result
  },inputs)
  assert.deepEqual(other,[])
  await writeFile(dir+'compression-browser.json',JSON.stringify(output))
}finally{await browser.close()}
