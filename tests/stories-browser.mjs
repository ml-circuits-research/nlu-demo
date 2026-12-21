import {resolve,extname} from 'node:path'
import {pathToFileURL} from 'node:url'
import assert from 'node:assert/strict'
import {readFile} from 'node:fs/promises'
const {chromium}=await import(process.env.PLAYWRIGHT_PATH?pathToFileURL(process.env.PLAYWRIGHT_PATH):'playwright-core')
const root='https://ml-circuits-research.github.io/nlu-demo/'
const browser=await chromium.launch({executablePath:process.env.CHROMIUM??'/usr/bin/chromium',headless:true})
const types={'.mjs':'text/javascript','.json':'application/json','.html':'text/html','.css':'text/css','.svg':'image/svg+xml'}
const {PREVIEW,SHOTS}=process.env
try{
  const page=await browser.newPage({viewport:{width:1320,height:870}})
  const errors=[]
  page.on('pageerror',error=>{errors.push(error.message);console.error(error.message)})
  if(PREVIEW)await page.route(root+'**',async route=>{
    const name=decodeURIComponent(new URL(route.request().url()).pathname.slice(new URL(root).pathname.length))
    const path=resolve(PREVIEW,name+(name.endsWith('/')?'index.html':''))
    if(!path.startsWith(resolve(PREVIEW)+'/'))return route.abort()
    await route.fulfill({body:await readFile(path),contentType:types[extname(path)]??'application/octet-stream'})
  })
  await page.goto(root+'benchmark/stories/?lang=ro')
  await page.waitForSelector('#turns article')
  assert.match(await page.textContent('#heading'),/De la cerere/)
  assert.equal(await page.locator('#graphs tbody tr').count(),8)
  assert.equal(await page.locator('#profiles tbody tr').count(),6)
  assert.match(await page.textContent('#progress'),/86 \/ 86/)
  assert.match(await page.textContent('#graphs'),/12 \/ 88/)
  if(SHOTS)await page.screenshot({path:SHOTS+'/report.png'})
  await page.locator('#graphs button').first().click()
  assert.equal(await page.inputValue('#suite'),'transfer')
  assert.ok(await page.locator('.mismatch').count())
  await page.click('#next')
  const id=await page.inputValue('#example')
  await page.click('#language')
  assert.equal(await page.inputValue('#example'),id)
  assert.match(await page.textContent('#heading'),/From request/)
  await page.reload()
  await page.waitForSelector('#turns article')
  assert.equal(await page.inputValue('#example'),id)
  await page.click('#prev')
  assert.notEqual(await page.inputValue('#example'),id)
  const counts={knowledge:118,profiling:132,diagram:72,unseen:16,retest:16,transfer:20,tours:10}
  for(const [group,count] of Object.entries(counts)){
    await page.selectOption('#suite',group)
    assert.equal(await page.locator('#example option').count(),count)
    const keys=await page.locator('#strategy option').evaluateAll(os=>os.map(o=>o.value))
    for(const key of keys){
      await page.selectOption('#strategy',key)
      for(const index of [0,count-1]){
        await page.selectOption('#example',{index})
        const articles=page.locator('#turns article')
        assert.ok(await articles.count()>=(group==='tours'?10:1))
        assert.doesNotMatch(await page.textContent('#turns'),/undefined|NaN|\[object Object\]/)
        assert.equal(await page.locator('.expected').count(),await articles.count())
        assert.equal(await page.locator('.actual').count(),await articles.count())
      }
    }
    for(const width of [320,390,1320]){
      await page.setViewportSize({width,height:870})
      assert.ok(await page.evaluate(()=>document.body.scrollWidth<=innerWidth),group+' at '+width)
    }
  }
  assert.deepEqual(errors,[])
  console.log('Live report, all seven groups, both languages, permalinks and mobile widths passed.')
}finally{await browser.close()}
