// Fixed, visible development inputs. No scorer or outcome files in this module.
import assert from 'node:assert/strict'
import {createHash} from 'node:crypto'
import {readFileSync,readdirSync} from 'node:fs'
import {gunzipSync} from 'node:zlib'

export const root=new URL('../../../',import.meta.url)
export const cases=new URL('cases/context/stories35/',root)
export const sha=value=>createHash('sha256').update(value).digest('hex')
export const hash=value=>sha(JSON.stringify(value))
export const read=(name,base=import.meta.url)=>readFileSync(new URL(name,base))
export const lines=bytes=>bytes.toString().trimEnd().split('\n').map(JSON.parse)
export const modes=['own','certified','loadWorld']
export const control=name=>new URL('results/context/delivery99/'+name+'/wireVSS/',root)
export const checkPin='48ee3674fb2b066b790c4fe090a73d19e3a265879a037522f41b247dd158cf8a'

// The second pin includes all model-comparison JS, the input reader, session
// and release manifest. A rebuilt site with changed modules is a different run.
const pins={
  'blend86-pages99':['56b02120f5bb5fc0ba1b3d49e453c48b368568ccea4372b57778263ab7d8e85a',
    'd653f13f519547f8fb4575a8aa1b073384d746d5c9ced3cbb075d5cee20950e6'],
  'repair112-joint105':['7f79b574dd57a3671defbe8562e3107994c480f2fe14314f9b34fde4007f3d48',
    '8388551574e1f9ae73e0b6c0772ea6e52184840a2be5fb1ff4d1e23db0660d19'],
  'paths100-joint105':['b218a77e9634ae7909228830b6ce294b39eeb3e773948808e1b108141c1549cf',
    'b7eb986aac4c375c1ef7055f03f698313b9d52cd0e1dc99a68e78ec1304991b8']
}
export const names=Object.keys(pins)
export function checked(bytes,wanted,name){
  assert.equal(sha(bytes),wanted,'Changed source '+name)
  return bytes
}
export function receipt(name){
  assert(Object.hasOwn(pins,name),'Unregistered delivery')
  const [header,modules]=pins[name]
  const data=JSON.parse(checked(read('stories.json',control(name)),header,'delivery header'))
  assert.equal(data.name,name)
  assert.equal(data.mode,'wireVSS')
  assert.equal(data.suite,'stories')
  assert.equal(data.n,84)
  assert.equal(data.invoked,84)
  assert.equal(data.code,sha(read('../delivery99/record.mjs')))
  assert.equal(data.protocol,sha(read('../delivery99/conversations.md')))
  return {data,header,modules}
}
export function checkSite(name){
  const {data,header,modules}=receipt(name)
  const site=new URL('../../../wireVM-webmeet/runs/review/'+name+'/docs/',root)
  const files=['session.mjs','build/manifest.mjs','build/nlu/soplang-nlu.mjs',
    ...readdirSync(new URL('model-comparison/',site),{recursive:true})
      .filter(f=>f.endsWith('.mjs')).map(f=>'model-comparison/'+f)].sort()
  const scripts=Object.fromEntries(files.map(f=>[f,sha(read(f,site))]))
  assert.equal(hash(scripts),modules,'Delivered JS changed')
  assert.equal(scripts['session.mjs'],data.session)
  assert.equal(scripts['model-comparison/studio.mjs'],data.studio)
  assert.equal(scripts['model-comparison/loader.mjs'],data.loader)
  for(const [key,pin] of Object.entries(data.assets))checked(read(key,site),pin,key)
  return {site,scripts,data,header,modules}
}

export function inputs(){
  const info=JSON.parse(checked(read('check.json',cases),checkPin,'check.json'))
  assert.equal(info.failures.length,0)
  for(const file of ['prepare','fixtures'])checked(read('../stories35/'+file+'.mjs'),info[file],file)
  const take=(name,pin)=>checked(read(name,cases),pin,name)
  const stories=lines(take('messages.jsonl',info.messageHash))
  const readings=lines(take('readings.jsonl',info.readings))
  const data=take('input4.jsonl.gz',info.checks.input4.prefixes)
  const prefixes=lines(gunzipSync(data))
  assert.equal(stories.length,14)
  assert.equal(new Set(stories.map(s=>s.id)).size,14)
  const ids=stories.flatMap(s=>s.turns.map(t=>t.id))
  assert.equal(ids.length,84)
  assert.equal(new Set(ids).size,84)
  for(const records of [readings,prefixes])assert.deepEqual(records.map(r=>r.id),ids)
  let i=0
  const rows=stories.flatMap(({id:story,turns})=>{
    assert.equal(turns.length,6)
    return turns.map(({id,say},at)=>{
      const prefix=prefixes[i],{syntax}=readings[i++]
      assert(say.trim().length&&syntax.length&&!syntax.includes(' || '))
      return {story,id,at,say,syntax,prefix}
    })
  })
  return {info,rows}
}

// The reader produced one complete syntax graph per prior message. Verify
// the stored graph directly against its SOP, including typed slots and scope.
export function exchangeWires(parse,sop,number,speaker){
  assert(['user','assistant'].includes(speaker))
  const user=speaker==='user'
  const index=2*(number-1)+(user?0:1)
  const scope='past.'+number+'.'+(user?'u0.':'assistant.u'+index+'.')
  const words=parse(sop,{ordered:true}).map(({id,type,slots=[]})=>{
    assert(type.startsWith('syntax.'))
    return {id:scope+id,type,slots:slots.map(([k,v])=>v.startsWith('$')?[k,'ref',scope+v.slice(1)]:
      v.startsWith('"')?[k,'str',JSON.parse(v)]:[k,'atom',v])}
  })
  assert(words.length)
  return [{id:user?'past.'+number+'.user':scope.slice(0,-1),type:'channel.turn',
    slots:[['speaker','atom',speaker],['listener','atom',user?'assistant':'user'],['index','atom',String(index)],
      ...words.map(w=>['member','ref',w.id])]},...words]
}

export function validatePrefixes(rows,parse){
  return rows.map(({story,id,at,prefix:p},i)=>{
    assert.equal(id,p.id)
    const transcript=p.transcript??[],history=p.history??[]
    assert.equal(transcript.length,at)
    assert.equal(history.length,at)
    if(at){
      assert.deepEqual(transcript.slice(0,-1),rows[i-1].prefix.transcript??[])
      assert.deepEqual(history.slice(0,-1),rows[i-1].prefix.history??[])
    }
    const clock=parse(p.sop,{ordered:true}).filter(w=>w.type==='host.clock')
    assert.equal(clock.length,1)
    assert.deepEqual(clock[0].attrs.turn,[String(at*2)])
    const prior=transcript.map(({request,reply},j)=>{
      const earlier=rows[i-at+j]
      assert.equal(earlier.story,story)
      assert.equal(earlier.at,j)
      assert.deepEqual(request,history[j])
      assert.deepEqual(request,exchangeWires(parse,earlier.syntax,j+1,'user'))
      assert.equal(reply[0].type,'channel.turn')
      assert.deepEqual(reply[0].slots.slice(0,3),
        [['speaker','atom','assistant'],['listener','atom','user'],['index','atom',String(2*j+1)]])
      assert(reply.length>1)
      const ids=new Set(reply.map(w=>w.id))
      assert.equal(ids.size,reply.length)
      for(const w of reply){
        assert(w.id.startsWith('past.'+(j+1)+'.assistant.'))
        assert(w===reply[0]||w.type.startsWith('syntax.'))
        for(const [,kind,value] of w.slots)if(kind==='ref')assert(ids.has(value))
      }
      return {id:earlier.id,request:hash(request),reply:hash(reply)}
    })
    const turns=transcript.flatMap(t=>[t.request,t.reply])
    assert.deepEqual(p.decision.context.turns,turns.map(t=>t[0].slots[0][2]))
    assert.equal(p.decision.context.condition,'input4')
    assert.equal(p.decision.context.history,turns.flat().length)
    return {id,source:hash(p),world:sha(p.sop),previousDrawingResult:sha(JSON.parse(clock[0].attrs.last[0])),
      transcript:hash(transcript),history:hash(history),prior}
  })
}
