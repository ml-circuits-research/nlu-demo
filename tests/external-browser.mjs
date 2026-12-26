// The chat with the external model, for both providers, answered by a stand-in: no request leaves the machine. It has the
// tools of the local models. PREVIEW serves a built docs directory (default: this checkout).
import assert from 'node:assert/strict'
import {readFile} from 'node:fs/promises'
import {resolve,extname} from 'node:path'
import {pathToFileURL} from 'node:url'
const {chromium}=await import(process.env.PLAYWRIGHT_PATH?pathToFileURL(process.env.PLAYWRIGHT_PATH):'playwright-core')
const siteDir=resolve(process.env.PREVIEW??new URL('../docs',import.meta.url).pathname),url='https://ml-circuits-research.github.io/nlu-demo/'
const {default:webmeet}=await import(pathToFileURL(resolve(siteDir,'model-comparison/webmeet.mjs')))
const browser=await chromium.launch({executablePath:process.env.CHROMIUM??'/usr/bin/chromium',headless:true})
const mime={'.mjs':'text/javascript','.json':'application/json','.wasm':'application/wasm','.html':'text/html','.css':'text/css'}
for(const [provider,model] of [['openai','gpt-6.1-terra'],['anthropic','claude-opus-5-5']]){
  const page=await (await browser.newContext({viewport:{width:390,height:844}})).newPage(),errors=[],bodies=[]
  page.on('pageerror',e=>errors.push(String(e).slice(0,200)))
  await page.route('**',async route=>{
    const u=route.request().url()
    if(u.startsWith('blob:'))return route.continue()
    if(u.startsWith('https://api.')){
      const b=route.request().postDataJSON();bodies.push(b)
      const text=b.messages.at(-1).content,done=(text.match(/^draw_/gm)??[]).length
      const plan=[['draw_find',{query:'Client'}],['draw_set',{target:'obj1',property:'colour',value:'red'}],['draw_arrow',{from:'obj1',to:'obj9'}],['stop',{}]],[name,args]=plan[Math.min(done,3)]
      return route.fulfill({json:b.system?{stop_reason:'tool_use',content:[{type:'thinking',thinking:''},{type:'tool_use',id:'x',name,input:args}],usage:{input_tokens:20,cache_read_input_tokens:4000,output_tokens:5}}:
        {choices:[{finish_reason:'tool_calls',message:{tool_calls:[{type:'function',function:{name,arguments:JSON.stringify(args)}}]}}],usage:{prompt_tokens:4020,prompt_tokens_details:{cached_tokens:4000},completion_tokens:5}}})
    }
    if(!u.startsWith(url))return route.abort()
    let name=decodeURIComponent(new URL(u).pathname.slice(new URL(url).pathname.length));if(!name||name.endsWith('/'))name+='index.html'
    await route.fulfill({body:await readFile(resolve(siteDir,name)),contentType:mime[extname(name)]??'application/octet-stream'})
  })
  await page.goto(url+'guide.html')
  await page.evaluate(([provider,model])=>{localStorage.setItem('circuit-chat.api.v1',JSON.stringify({provider,model,key:'sk-local-stub'}));localStorage.setItem('circuit-chat.preferences',JSON.stringify({...JSON.parse(localStorage.getItem('circuit-chat.preferences')??'{}'),mode:'apiLLM'}))},[provider,model])
  await page.goto(url+'?sample=1')
  await page.waitForFunction(()=>!document.getElementById('message').readOnly,null,{timeout:20000}).catch(async()=>{console.log('LOG',(await page.innerText('body')).slice(0,900),errors);process.exit(1)})
  await page.fill('#message','Make Client red.');await page.click('#send')
  await page.waitForFunction(()=>document.querySelector('#log .reply p')&&!document.getElementById('message').readOnly,null,{timeout:60000})
  await page.waitForTimeout(500)
  const reply=await page.locator('#log .reply').first().innerText(),[b]=bodies
  // A lookup, a change, a call that names no node and is told so, and the end.
  assert.equal(bodies.length,4,reply)
  assert.equal(b.tools.length,webmeet.apiCount+1)
  assert.match(bodies[3].messages.at(-1).content,/obj9.*was not carried out/)
  assert.match(reply,/I made “Client” red/)
  if(provider==='anthropic'){
    assert.deepEqual(b.tool_choice,{type:'auto',disable_parallel_tool_use:true})
    assert.deepEqual(b.system[0].cache_control,{type:'ephemeral'})
  }else assert.equal(b.tool_choice,'required')
  assert(!(await page.innerText('body')).includes('sk-local-stub'))
  assert.deepEqual(errors,[])
  console.log(provider,model,b.tools.length,'tools,',reply.replace(/\s+/g,' '))
}
await browser.close()
