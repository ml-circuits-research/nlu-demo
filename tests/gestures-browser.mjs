import {readFile} from 'node:fs/promises'
import assert from 'node:assert/strict'
import {pathToFileURL} from 'node:url'
const {chromium}=await import(process.env.PLAYWRIGHT_PATH?pathToFileURL(process.env.PLAYWRIGHT_PATH):'playwright-core')
const root=process.argv[2]??'https://ml-circuits-research.github.io/nlu-demo/'
const mode=process.argv[3]??'wireVSS'
const browser=await chromium.launch({executablePath:process.env.CHROMIUM??'/usr/bin/chromium',headless:true})
try{
  const page=await browser.newPage({viewport:{width:1360,height:865}})
  const errors=[]
  page.on('pageerror',e=>{errors.push(e.message);console.log(e.message)})
  const ready=()=>page.waitForFunction(()=>/ready$/.test(document.getElementById('state')?.textContent),null,{timeout:240000})
  const image=()=>page.locator('#svg').evaluate(e=>fetch(e.href).then(r=>r.text()))
  const last=()=>page.locator('.reply').last()
  const go=async(selector)=>{
    const n=await page.locator('.reply').count()
    await page.click(selector)
    await ready()
    assert.equal(await page.locator('.reply').count(),n+1,selector)
    console.log(selector,(await last().innerText()).slice(0,480))
  }
  const shot=async name=>{if(process.env.DB)await page.screenshot({path:process.env.DB+'/gestures-'+name+'.png'})}
  const drag=async(id,x,y)=>{
    const n=await page.locator('.reply').count()
    const box=await page.locator('#hit-map g[data-id='+id+']').boundingBox()
    const cx=box.x+box.width/2,cy=box.y+box.height/2
    await page.mouse.move(cx,cy)
    await page.mouse.down()
    await page.mouse.move(cx+x,cy+y,{steps:8})
    await page.mouse.up()
    await ready()
    assert.equal(await page.locator('.reply').count(),n+1)
    console.log('drag',await last().innerText())
  }
  await page.goto(root+'?sample=1&mode='+mode)
  await ready()
  const original=await image()
  await go('#hit-map [data-id=obj2]')
  assert.equal(await page.inputValue('#properties input[name=label]'),'API')
  await page.fill('#properties [name=label]','Server')
  await page.fill('#properties [name=font]','24')
  await page.click('[aria-label="Stroke purple"]')
  await go('#properties .primary')
  assert.match(await image(),/font-size="24"[^>]*>Server</)
  await page.selectOption('[aria-label="Connect to"]','obj3')
  await go('#inspector .connect-to button')
  const path=page.locator('#hit-map [data-id=obj4] polyline')
  const middle=await path.evaluate(e=>{
    const p=e.getPointAtLength(e.getTotalLength()/2).matrixTransform(e.getScreenCTM())
    return [p.x,p.y]
  })
  await page.mouse.click(...middle)
  await ready()
  assert.equal(await page.inputValue('#objects'),'obj4')
  await page.fill('#properties [name=label]','A')
  await page.selectOption('#properties [name=style]','dotted')
  await go('#properties .primary')
  assert.match(await image(),/stroke-dasharray="2 5"[^>]*>.*>A<\/text>/)
  await shot('line')
  await page.click('#legend')
  assert.match(await page.textContent('#inspector'),/A · Server → Cache/)
  await page.click('#legend')
  const before=await image()
  await drag('obj2',8,120)
  assert.notEqual(await image(),before)
  assert.match(await last().textContent(),/Δy \+/)
  await go('#undo')
  assert.equal(await image(),before)
  await go('#redo')
  await page.click('#layouts')
  await shot('layouts')
  await go('[data-layout=ring]')
  assert.match(await last().textContent(),/tool\.draw-layout/)
  await page.click('#add-object')
  await page.fill('#properties [name=label]','New Star')
  await page.selectOption('#properties [name=shape]','star')
  await go('#properties .primary')
  assert.match(await image(),/New Star/)
  await page.click('[aria-label="Close properties"]')
  for(const query of ['helpp arraw','help chat','Help editing','Layout grid']){
    await page.fill('#message',query)
    await go('#send')
    if(query==='helpp arraw'){
      assert.match(await last().textContent(),/dotted/)
      await shot('guide')
    }
  }
  assert.equal(await page.locator('#translated,#direct').count(),0)
  const target=await image()
  await drag('obj1',0,45)
  assert.notEqual(await image(),target)
  await page.click('#layouts')
  await go('[data-layout=hub]')
  assert.match(await last().textContent(),/tool\.draw-layout/)
  const download=page.waitForEvent('download')
  await page.click('#export')
  const txt=await readFile(await (await download).path(),'utf8')
  assert.match(txt,/Board \(Direct\): Make API purple\. Set the text in API to 24 pixels\. Rename API/)
  assert.match(txt,/Board \(Direct\): Move Client \d+ pixels down\./)
  assert.ok(original!==target)
  assert.deepEqual(errors,[])
  console.log(mode,'gesture tests passed')
}finally{await browser.close()}
