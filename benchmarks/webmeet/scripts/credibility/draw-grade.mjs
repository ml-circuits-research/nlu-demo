import {caseDir,resultDir} from '../paths.mjs'
import {readFile,writeFile} from 'node:fs/promises'
import {join} from 'node:path'
import {gunzipSync} from 'node:zlib'
import {createHash} from 'node:crypto'
import assert from 'node:assert/strict'
const suite=process.env.DRAW_SUITE??'drawing'
assert.ok(['drawing','transfer'].includes(suite))
const raw=await readFile(join(caseDir,'credibility',suite+'.jsonl'),'utf8')
const rows=s=>s.trim().split('\n').map(JSON.parse)
const cases=rows(raw)
const hash=createHash('sha256').update(raw).digest('hex')
const build=process.argv[2]??'ae403a6865cd9a4c'
const strategy=process.argv[3]??'off'
const dir=join(resultDir,'credibility',suite,build,strategy)
const eq=(a,b)=>JSON.stringify(a)===JSON.stringify(b)
const sort=a=>[...a].sort()
const objects=b=>b?.objects
const data=b=>({objects:b?.objects,layout:b?.layout,bars:b?.bars})
const identity=b=>b?.objects?.map(({x,y,...o})=>o)
function grade(expected,board,history,reply){
  if(!board||!Array.isArray(board.objects))return ['missing actual board snapshot']
  if(expected.any){
    const errors=expected.any.map(e=>grade(e,board,history,reply))
    return errors.some(e=>!e.length)?[]:errors.sort((a,b)=>a.length-b.length)[0]
  }
  const errors=[]
  const check=(ok,error)=>{if(!ok)errors.push(error)}
  const all=board.objects,nodes=all.filter(o=>o.kind==='node')
  const edges=all.filter(o=>o.kind==='edge')
  const label=id=>nodes.find(n=>n.id===id)?.label
  const edgeKey=o=>label(o.start)+'>'+label(o.end)
  const before=history.at(-1)
  check(new Set(all.map(o=>o.id)).size===all.length,'duplicate IDs')
  check(edges.every(e=>label(e.start)!==undefined&&label(e.end)!==undefined),'dangling edge')
  check(new Set(nodes.map(o=>o.x+','+o.y)).size===nodes.length,'overlap')
  if(expected.same)check(eq(data(board),data(before)),'control modified drawing')
  if(expected.restore!==undefined)check(eq(data(board),data(history[expected.restore+1])),'failed to restore scene')
  if(expected.preserve)check(eq(identity(board),identity(before)),'layout modified object identity or attributes')
  if(expected.count!==undefined)check(nodes.length===expected.count,'expected '+expected.count+' nodes, received '+nodes.length)
  if(expected.labels)check(eq(sort(expected.labels),sort(nodes.map(n=>n.label))),'labels '+nodes.map(n=>n.label).join(', '))
  if(expected.edges)check(eq(sort(expected.edges),sort(edges.map(edgeKey))),'edges '+edges.map(edgeKey).join(', '))
  if(expected.shapes)for(const [shape,count] of Object.entries(expected.shapes)){
    const actual=nodes.filter(n=>n.shape===shape).length
    check(actual===count,'expected '+count+' '+shape+', received '+actual)
  }
  if(expected.colours)for(const [name,colour] of Object.entries(expected.colours))
    check(nodes.find(n=>n.label===name)?.colour===colour,'wrong colour for '+name)
  if(expected.edgeLabels)for(const [key,name] of Object.entries(expected.edgeLabels))
    check(edges.find(e=>edgeKey(e)===key)?.label===name,'wrong arrow label')
  if(expected.below){
    const [a,b]=expected.below.map(label=>nodes.find(n=>n.label===label))
    check(a&&b&&a.y>b.y&&a.x===b.x,'wrong relative position')
  }
  if(expected.layout)check(board.layout===expected.layout,'wrong layout')
  if(!expected.same&&expected.restore===undefined)check(reply.status!=='refused'&&reply.status!=='error','edit refused')
  if(expected.same)check(reply.status!=='error','control error')
  return errors
}
const stats={}
for(const mode of ['toolVSS','wireVSS']){
  const path=join(dir,mode+'.jsonl')
  const source=await readFile(path,'utf8').catch(async error=>{
    if(error.code!=='ENOENT')throw error
    return gunzipSync(await readFile(path+'.gz')).toString('utf8')
  })
  const [meta,...results]=rows(source)
  assert.equal(meta.hash,hash)
  assert.equal(meta.build,build)
  assert.equal(meta.mode,mode)
  assert.deepEqual(results.map(r=>r.id),cases.map(c=>c.id))
  const review=cases.map((c,i)=>{
    const r=results[i],history=[r.initial]
    const turns=c.turns.map(({say,expect},j)=>{
      const {reply,board}=r.turns[j]
      const errors=grade(expect,board,history,reply)
      history.push(board)
      return {say,expect,reply:reply.text,status:reply.status,actual:board?.objects?.map(({id,label,kind,shape,start,end,colour,x,y})=>({id,label,kind,shape,start,end,colour,x,y})),errors}
    })
    return {id:c.id,turns}
  })
  const turns=review.flatMap(r=>r.turns)
  stats[mode]={turns:turns.length,passedTurns:turns.filter(t=>!t.errors.length).length,stories:review.length,passedStories:review.filter(r=>r.turns.every(t=>!t.errors.length)).length,lastPassed:review.filter(r=>!r.turns.at(-1).errors.length).length}
  await writeFile(join(dir,mode+'-grade.json'),JSON.stringify({meta,stats:stats[mode],review},null,2)+'\n')
}
console.log(JSON.stringify(stats,null,2))
