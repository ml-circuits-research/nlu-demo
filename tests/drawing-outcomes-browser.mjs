// Rendering-only fixtures. All page resources come from the repository. No
// network, model, tool call, publication or local HTTP server is involved.
import assert from 'node:assert/strict'
import {readFile} from 'node:fs/promises'
import {extname} from 'node:path'
import {pathToFileURL} from 'node:url'
const {chromium}=await import(process.env.PLAYWRIGHT_PATH?pathToFileURL(process.env.PLAYWRIGHT_PATH):'playwright-core')
const browser=await chromium.launch({executablePath:process.env.CHROMIUM??'/usr/bin/chromium',headless:true})
const site='https://preview.invalid/nlu-demo/'
const docs=new URL('../docs/',import.meta.url)
const types={'.mjs':'text/javascript','.css':'text/css','.html':'text/html','.svg':'image/svg+xml','.json':'application/json'}
const node=(id,label,colour)=>({id,label,colour,kind:'node',shape:'rounded',size:'medium',x:0,y:0,extent:[160,86,17]})
const a=node('a','Review','grey'),b=node('b','<em>'+'A'.repeat(58)+'</em>','green')
const edge={id:'e',kind:'edge',start:'b',end:'a',label:'Next'}
const group={id:'g',kind:'group',label:'Pair',members:['a','b']}
const boards=[[a,b,edge,group],[{...a,colour:'blue'},b,edge,group],[{...a,colour:'red'}],[{...a,colour:'red'}],
  [{...a,colour:'orange'}],[{...a,colour:'orange'}]].map((objects,i)=>({
    objects,canUndo:i>0,canRedo:false,bars:[],layouts:['row'],layout:'row',focus:'a',pending:'',
    modules:i===3?{profiling:{facts:[{field:'Work',value:'Cartography',turn:2}]}}:{},
    svg:'<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 100 100"><rect width="100" height="100"/></svg>'
  }))
try{
  for(const width of [320,390,1366]){
    const page=await browser.newPage({viewport:{width,height:850},serviceWorkers:'block'})
    const errors=[]
    page.on('pageerror',error=>errors.push(error.message))
    await page.route('**/*',async route=>{
      const url=new URL(route.request().url())
      if(!url.href.startsWith(site))return route.abort()
      const file=new URL(url.pathname.slice(new URL(site).pathname.length)||'index.html',docs)
      if(!file.href.startsWith(docs.href)||!types[extname(file.pathname)])return route.abort()
      await route.fulfill({contentType:types[extname(file.pathname)],body:await readFile(file)})
    })
    await page.addInitScript(snapshots=>{
      window.Worker=class {
        index=0
        terminate(){}
        postMessage({type}){
          const i=type==='ask'?++this.index:0,board=snapshots[i]
          const data=!i?{type:'ready',board}:{type:'reply',reply:{
            board,text:'Fixture response '+i,modelInvoked:false,status:i===5?'refused':i===3?'answer':'changed',
            comparison:i===4?{lines:['Existing comparison']}:undefined,
            input:[],trace:[],output:[],readingMs:0,generationMs:0
          }}
          queueMicrotask(()=>this.onmessage({data}))
        }
      }
    },boards)
    await page.goto(site)
    const replies=page.locator('#log .reply')
    async function next(i){
      await page.locator('#message').fill('UI fixture '+i)
      await page.locator('#send').click()
      const reply=replies.nth(i-1)
      await reply.waitFor()
      assert.equal(await reply.locator(':scope > p').textContent(),'Fixture response '+i)
      assert.equal(await reply.locator('details').count(),1)
      return reply
    }
    const first=await next(1)
    assert.equal(await first.locator('.drawing-outcome li').textContent(),'“Review” · Colour grey → blue')
    assert.equal(await first.locator('.rating').count(),1)
    const second=await next(2)
    const panel=second.getByRole('group',{name:'Diagram changes'})
    assert.equal(await panel.getAttribute('lang'),'en')
    assert.equal(await panel.locator('.removed:visible').count(),2)
    assert.equal(await panel.locator('em').count(),0)
    assert.equal(await panel.locator('.drawing-undo').count(),1)
    assert.equal(await page.locator('#undo').isEnabled(),true)
    const button=panel.getByRole('button')
    assert.equal(await button.getAttribute('aria-expanded'),'false')
    assert.equal(await button.textContent(),'Show 2 more changes (1 removed)')
    if(width<760)assert((await button.boundingBox()).height>=44)
    await button.press('Enter')
    assert.equal(await button.getAttribute('aria-expanded'),'true')
    assert.equal(await panel.locator('li:visible').count(),4)
    assert(await panel.evaluate(el=>el.scrollWidth<=el.clientWidth&&el.getBoundingClientRect().right<=innerWidth))
    await button.press('Space')
    assert.equal(await panel.locator('li:visible').count(),2)
    const third=await next(3)
    assert.equal(await page.locator('.drawing-undo').count(),0)
    assert.equal(await third.locator('.drawing-outcome').count(),0)
    assert.equal(await page.locator('#profile-facts dd').textContent(),'Cartography')
    const fourth=await next(4)
    assert.equal(await fourth.locator('.drawing-outcome').count(),0)
    assert.equal(await fourth.locator('.delta').textContent(),'Existing comparison')
    const fifth=await next(5)
    assert.equal(await fifth.locator('.drawing-outcome').count(),0)
    assert.deepEqual(errors,[])
    console.log('Drawing receipts at '+width+'px passed')
    await page.close()
  }
}finally{await browser.close()}
