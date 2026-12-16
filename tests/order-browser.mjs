// Six permutations on an identical board. A valid call alone does not count as success.
import assert from 'node:assert/strict'
import {pathToFileURL} from 'node:url'
const {chromium}=await import(process.env.PLAYWRIGHT_PATH?pathToFileURL(process.env.PLAYWRIGHT_PATH):'playwright-core')
const root=process.argv[2]??'http://127.0.0.1:8789/'
const browser=await chromium.launch({executablePath:process.env.CHROMIUM??'/usr/bin/chromium',headless:true})
try{
  const page=await browser.newPage()
  await page.goto(root+'guide.html')
  for(const mode of ['wireVSS','toolVSS']){
    const results=await page.evaluate(async mode=>{
      const {createSession}=await import('./session.mjs?v=studio3')
      const s=await createSession('rvss','browser',undefined,mode)
      const results=[]
      for(const order of [[0,1,2],[0,2,1],[1,0,2],[1,2,0],[2,0,1],[2,1,0]]){
        const board=s.reset()
        const [first,second,third]=order.map(i=>board.objects[i])
        const text='Arrange '+first.label+', '+second.label+' and '+third.label+' in a column.'
        const out=await s.respond(text)
        const exact=order.every((i,j)=>{
          const o=out.board.objects.find(o=>o.id===board.objects[i].id)
          return o?.x===first.x&&o.y===first.y+320*j
        })
        results.push({text,exact,status:out.status,reply:out.text})
      }
      await s.close()
      return results
    },mode)
    console.log(mode,results.filter(r=>r.exact).length,'of',results.length,results.filter(r=>!r.exact))
    assert.ok(results.every(r=>r.exact))
  }
}finally{await browser.close()}
