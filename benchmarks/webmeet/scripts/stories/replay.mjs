import {checkGraph,checkEdit,graph,profile,knowledge} from './grade.mjs'
// Replay the actual browser session, in order. No expected answers are sent.
import {readFile,writeFile} from 'node:fs/promises'
import {examples,tours} from './sources.mjs'
import {createSession} from '../../../../docs/session.mjs'
import release from '../../../../docs/model-comparison/webmeet.mjs'
import assert from 'node:assert/strict'

const [suite='tours',mode='wireVSS',strategy='mini',reader='rvss',out]=process.argv.slice(2)
assert.ok(['toolVSS','wireVSS'].includes(mode)&&['mini','toolVSS','wireVSS'].includes(strategy))
globalThis.fetch=async url=>{
  assert.equal(new URL(url).protocol,'file:')
  return new Response(await readFile(url))
}
const session=await createSession(reader,'browser',undefined,mode)
const rows=[]
const signature=scene=>JSON.stringify([scene.objects,scene.bars,scene.layout])
const indices=await examples('diagram')
const edits=JSON.parse(await readFile(new URL('../../cases/stories/edits.json',import.meta.url)))
async function send(say){
  try{return await session.respond(say,undefined,strategy)}
  catch(error){return {status:'error',text:error.message}}
}
try{
  if(suite==='tours'){
    for(const story of await tours()){
      session.reset([])
      const turns=[],observed=new Set()
      let n=0
      for(const step of story.turns){
        const prev=session.snapshot(),before=signature(prev)
        const r=await send(step.say)
        const scene=session.snapshot()
        const seen=(r.records??[]).map(a=>(a.value<0?'-':'')+a.axis)
        const errors=[]
        let expected,actual
        if(step.module==='diagram'){
          if(r.status!=='changed'||before===signature(scene))errors.push('No visible edit')
          expected=step.example?indices.find(x=>x.id===step.example).expected:edits[story.id][n++]
          errors.push(...(step.example?checkGraph(scene,expected):checkEdit(prev,scene,expected)))
          actual=graph(scene)
          actual.sizes=Object.fromEntries(scene.objects.filter(o=>o.kind==='node').map(o=>[o.label,o.size]))
        }else{
          if(before!==signature(scene))errors.push('Unexpected board edit')
          expected=step.facts??step.signals
          actual=step.facts?knowledge(expected,r):profile(expected,seen)
          if(!actual.ok)errors.push(step.facts?'Missing fact or citation':'Profile differs')
        }
        for(const key of seen)observed.add(key.replace(/^-/,''))
        turns.push({caption:step.caption,module:step.module,reply:r.text,expected,actual,errors})
        if(errors.length)console.log(story.id,step.say.slice(0,48),errors,r.text.slice(0,90))
      }
      assert.equal(n,edits[story.id].length)
      rows.push({id:story.id,axes:observed.size,turns})
      console.log(story.id,observed.size,'axes',turns.filter(t=>t.errors.length).length,'issues')
    }
  }else{
    for(const c of await examples(suite)){
      session.reset([])
      const r=await send(c.say)
      if(suite==='knowledge'){
        const {missing,ok}=knowledge(c.facts,r)
        rows.push({id:c.id,missing,ok,reply:r.text,sources:r.sources??[]})
        if(!rows.at(-1).ok)console.log(c.id,missing,r.text.slice(0,85))
      }else if(['diagram','unseen','transfer'].includes(suite)){
        const errors=checkGraph(session.snapshot(),c.expected)
        rows.push({id:c.id,errors,ok:r.status==='changed'&&!errors.length,actual:graph(session.snapshot()),reply:r.text})
        if(!rows.at(-1).ok)console.log(c.id,errors,r.text.slice(0,90))
      }else{
        assert.equal(suite,'profiling')
        const actual=(r.records??[]).map(a=>(a.value<0?'-':'')+a.axis)
        rows.push({id:c.id,...profile(c.signals,actual),reply:r.text})
      }
    }
    console.log(suite,rows.filter(r=>r.ok).length,'exact of',rows.length)
    if(suite==='profiling')console.log('Mean signed F1',rows.reduce((x,r)=>x+r.f1,0)/rows.length)
  }
  if(out)await writeFile(out,JSON.stringify({build:release.build,suite,mode,strategy,reader,rows},null,2)+'\n')
}finally{await session.close()}
