// Replay the published worker. Expectations stay in Node. Only user text and UI
// actions enter the page, in order, without correcting intermediate responses.
import {caseDir,resultDir} from '../paths.mjs'
import {readFile, mkdir,writeFile,readdir} from 'node:fs/promises'
import {join} from 'node:path'
import {pathToFileURL} from 'node:url'
import {createHash} from 'node:crypto'
import assert from 'node:assert/strict'
const {chromium}=await import(process.env.PLAYWRIGHT_PATH?pathToFileURL(process.env.PLAYWRIGHT_PATH):'playwright-core')
const site='https://ml-circuits-research.github.io/nlu-demo/'
const chosen=process.argv.slice(2)
const suites=(await readdir(join(caseDir,'conversations'))).filter(f=>f.endsWith('.jsonl')).map(f=>f.slice(0,-6)).sort()
assert.ok(chosen.every(x=>suites.includes(x)),'Unknown suite')
const browser=await chromium.launch({executablePath:process.env.CHROMIUM??'/usr/bin/chromium',headless:true})
async function run(mode){
  const page=await browser.newPage()
  await page.goto(site+'guide.html')
  const build=await page.evaluate(async mode=>{
    const {default:web}=await import('./model-comparison/webmeet.mjs')
    const {default:manifest}=await import('./build/manifest.mjs')
    const worker=new Worker(new URL('./worker.mjs',location.href),{type:'module'})
    window.request=data=>new Promise((resolve,reject)=>{
      const timeout=setTimeout(()=>reject(Error('Worker timed out')),180000)
      worker.onerror=e=>{clearTimeout(timeout);reject(Error(e.message))}
      worker.onmessage=({data:d})=>{
        if(d.type==='stage')return
        if(d.type==='confirmDiagramReset'){d.port.postMessage(false);return}
        clearTimeout(timeout)
        resolve(d)
      }
      worker.postMessage(data)
    })
    const first=await window.request({type:'open',mode,reader:'rvss',spelling:'browser'})
    if(first.type!=='ready')throw Error(first.message)
    return {site:location.origin+location.pathname.replace('guide.html',''),build:web.build,reader:manifest.versions.rvss,mode,policy:manifest.active[mode].name}
  },mode)
  console.log(build)
  const root=join(resultDir,'conversations',build.build,mode)
  await mkdir(root,{recursive:true})
  for(const name of chosen.length?chosen:suites){
    const raw=await readFile(join(caseDir,'conversations',name+'.jsonl'),'utf8')
    const cases=raw.trim().split('\n').map(line=>JSON.parse(line))
    assert.equal(new Set(cases.map(c=>c.id)).size,cases.length)
    const results=[]
    for(let i=0;i<cases.length;i+=12){
      const batch=cases.slice(i,i+12).map(c=>({blank:c.blank,limit:c.limit,inputs:c.turns.map(t=>({text:t.say,when:t.when}))}))
      const responses=await page.evaluate(async batch=>{
        const results=[]
        for(const {inputs,blank,limit} of batch){
          const reset=await window.request({type:'reset',blank})
          if(reset.type!=='ready')throw Error(reset.message)
          const turns=[]
          const used=new Set()
          while(used.size<(limit??inputs.length)){
            const axis=turns.at(-1)?.profile?.axis
            const match=axis?inputs.findIndex((item,i)=>item.when?.includes(axis)&&!used.has(i)):-1
            const index=match>=0?match:inputs.findIndex((item,i)=>!used.has(i))
            used.add(index)
            const textInput=inputs[index].text
            const res=await window.request({type:'ask',text:textInput})
            const {status,text,program,profile,records,board,sources}=res.reply??res
            const out={status:status??res.type,text:text??res.message??''}
            if(limit)out.branch={index,matched:match>=0}
            if(program)out.program=program
            if(sources?.length)out.sources=sources
            if(board&&(blank||board.revision||board.objects.length!==3))out.objects=board.objects.map(
              ({id,kind,label,start,end,colour,shape,x,y,size})=>({id,kind,label,start,end,colour,shape,x,y,size}))
            if(profile){
              const axes=profile.groups.flatMap(g=>g.axes)
              out.profile={turn:profile.turn,active:profile.active,question:profile.current,kind:profile.kind,axis:profile.currentAxis,policy:profile.policy,
                scores:Object.fromEntries(axes.filter(a=>a.score!==null).map(a=>[a.id,a.score])),
                hints:Object.fromEntries(axes.filter(a=>a.hint).map(a=>[a.id,{score:a.hint.score,sources:a.hint.sources}])),
                mixed:axes.filter(a=>a.mixed).map(a=>a.id),
                records:(records??[]).map(r=>[r.axis,Math.sign(r.value),r.quote])}
            }
            turns.push(out)
          }
          results.push(turns)
        }
        return results
      },batch)
      for(const turns of responses)results.push({id:cases[results.length].id,turns})
    }
    const report={...build,suite:name,sha256:createHash('sha256').update(raw).digest('hex')}
    await writeFile(join(root,name+'.jsonl'),[report,...results].map(r=>JSON.stringify(r)).join('\n')+'\n')
    console.log(mode,name,results.length,'sessions')
  }
  await page.close()
}
try{await Promise.all(['toolVSS','wireVSS'].map(run))}finally{await browser.close()}
