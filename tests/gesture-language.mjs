// Diagnostic. Paired descriptions of identical, independently reset gestures. No fallback.
import {stage} from './stage.mjs'
import {writeFile} from 'node:fs/promises'
import {pathToFileURL} from 'node:url'
const {chromium}=await import(process.env.PLAYWRIGHT_PATH?pathToFileURL(process.env.PLAYWRIGHT_PATH):'playwright-core')
const root=process.argv[2]??'http://127.0.0.1:8789/'
const browser=await chromium.launch({executablePath:process.env.CHROMIUM??'/usr/bin/chromium',headless:true})
try{
  const page=await browser.newPage()
  const modes=process.argv.slice(3)
  await stage(page,root,modes)
  await page.goto(root+'guide.html')
  const report={}
  for(const mode of modes.length?modes:['toolVSS','wireVSS','toolLLM']){
    const rows=await page.evaluate(async mode=>{
      const {createSession}=await import('./session.mjs')
      const {intent}=await import('./build/wire/editor-intent.mjs')
      const s=await createSession('rvss','browser',undefined,mode)
      const rows=[]
      const tasks=[
        ['move',1,14,-20],['move',2,-22,36],['move',0,0,42],['move',1,-18,0],
        ['move',2,24,0],['move',0,32,64],['move',1,0,-30],['move',0,-13,17],
        ['resize',1,24,12],['resize',0,40,0],['resize',2,-14,-10],['resize',1,0,30]]
      for(const [kind,index,dx,dy] of tasks){
        const board=s.reset()
        const o=board.objects[index],name=o.label
        const fields=kind==='move'?{x:o.x+dx,y:o.y+dy}:
          {width:o.extent[0]+dx,height:o.extent[1]+dy,x:o.x+Math.round(dx/2),y:o.y+Math.round(dy/2)}
        const grip=kind==='move'?'move':!dx?'s':!dy?'e':'se'
        const gesture={kind:'properties',target:o.id,fields,grip}
        const old='Move '+name+' to x '+fields.x+' and y '+fields.y+'.'+
          (kind==='move'?'':' Set the width of '+name+' to '+fields.width+' and height to '+fields.height+'.')
        const expected=await s.respond('Reference',{...gesture,via:'direct'})
        if(expected.status!=='changed')throw Error('Bad reference')
        for(const [version,text] of [['absolute',old],['relative',intent(board,gesture)]]){
          s.reset()
          // Deliberately pass the string alone. Never send the intended object, coordinates or a comparison.
          const out=await s.respond(text)
          rows.push({kind,version,text,read:out.input,program:out.program,status:out.status,reply:out.text,
            exact:out.board.svg===expected.board.svg&&out.board.focus===expected.board.focus&&!out.board.pending,
            changed:out.board.svg!==board.svg})
        }
      }
      await s.close()
      return rows
    },mode)
    report[mode]=rows
    for(const kind of ['move','resize'])for(const version of ['absolute','relative']){
      const a=rows.filter(r=>r.kind===kind&&r.version===version)
      console.log(mode,kind,version,a.filter(r=>r.exact).length,'of',a.length,'changed',a.filter(r=>r.changed).length)
    }
    if(process.env.DB)await writeFile(process.env.DB+'/gesture-language.json',JSON.stringify(report,null,2)+'\n')
  }
}finally{await browser.close()}
