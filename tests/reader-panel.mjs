// Run the release predictor unchanged on three readings of the same scripts.
import {readFile,writeFile,mkdir} from 'node:fs/promises'
import {resolve} from 'node:path'
import assert from 'node:assert/strict'
import {createSession} from '../docs/session.mjs'
function parse(reading,parseCircuit) {
  const wires=parseCircuit(reading)
  const index=new Map(wires.map((w,i)=>[w.id,i]))
  if(!wires.length||index.size!==wires.length)throw Error('Missing or duplicate wire')
  return wires.map(({type,slots},i)=>[type,slots.map(([k,v])=>{
    if(v.startsWith('"'))return [k,'str',JSON.parse(v)]
    if(!v.startsWith('$'))return [k,'atom',v]
    const j=index.get(v.slice(1))
    if(j===undefined||j===i)throw Error('Invalid reference')
    return [k,'ref',j-i]
  })])
}
import {createEditor} from '../docs/build/wire/editor.mjs'
import manifest from '../docs/build/manifest.mjs'
if(!process.env.READER_PANEL_URL)throw Error('Set READER_PANEL_URL to the archived input directory URL')
const base=new URL(process.env.READER_PANEL_URL)
const out=resolve(import.meta.dirname,'../../external-data/wirevm/diagram-dialogue/common/reader-panel')
await mkdir(out,{recursive:true})
globalThis.fetch=async url=>{
  assert.equal(new URL(url).protocol,'file:')
  return new Response(await readFile(url))
}
const scripts=[]
for(const name of ['short','long','fresh']){
  const cases=JSON.parse(await readFile(new URL(name+'/spacy-direct-inputs.json',base)))
  scripts.push(...cases.map(r=>({...r,session:name+'/'+r.session})))
}
const bytes=async name=>Uint8Array.from(await readFile(new URL('../docs/build/wire/'+name,import.meta.url))).buffer
const {parseCircuit}=await import('../docs/build/nlu/soplang-nlu.mjs')
const normalized=rows=>JSON.stringify(rows.map(c=>parse(c,parseCircuit)))
const data={}
for(const reader of ['spacy-direct','rvss','brainvss']){
  const offline=reader==='spacy-direct'
  const bot=offline?await createEditor({mode:'wireVSS',model:await bytes('wireVSS.zip'),wasm:await bytes('kernels.wasm'),
      catalog:await bytes('catalog.zip'),parse:parseCircuit,seed:[['Client','blue'],['API','teal'],['Cache','orange']]}):await createSession(reader,'browser',undefined,'wireVSS')
  const rows=[]
  for(const {session,turn,user,input,group} of scripts){
    if(turn==='1')bot.reset()
    try{
      const r=await bot.respond(offline?input:user,offline?user:undefined)
      rows.push({session,turn,user,group,input:r.input??input,text:r.text,output:r.output,status:r.status,
        readingMs:r.readingMs,generationMs:r.generationMs})
    }catch(e){rows.push({session,turn,user,group,text:'',error:e.message})}
  }
  await writeFile(resolve(out,reader+'.json'),JSON.stringify(rows))
  data[reader]=rows.filter(r=>r.group==='social')
  assert.equal(data[reader].length,131)
  console.log(reader,rows.length,data[reader].filter(r=>!r.text).length)
  await bot.close?.()
}
const report={model:manifest.drawing,sha256:manifest.files['wire/wireVSS.zip'].sha256,readers:manifest.versions,pairs:[]}
for(const [first,second] of [['spacy-direct','rvss'],['spacy-direct','brainvss'],['rvss','brainvss']]){
  const stats={first,second,turns:131,bothAnswered:0,sameInput:0,sameReply:0,sameReadingHistory:0,sameReplyWithSameHistory:0}
  const firstRows=JSON.parse(await readFile(resolve(out,first+'.json')))
  const secondRows=JSON.parse(await readFile(resolve(out,second+'.json')))
  let identical=true
  for(const [i,a] of firstRows.entries()){
    const b=secondRows[i]
    if(a.turn==='1')identical=true
    const same=!!a.input&&!!b.input&&normalized(a.input)===normalized(b.input)
    identical=identical&&same
    if(a.group!=='social')continue
    const answered=!!(a.text&&b.text)
    stats.bothAnswered+=Number(answered)
    stats.sameInput+=Number(same)
    stats.sameReply+=Number(answered&&a.text===b.text)
    stats.sameReadingHistory+=Number(identical)
    stats.sameReplyWithSameHistory+=Number(identical&&answered&&a.text===b.text)
  }
  report.pairs.push(stats)
}
await writeFile(resolve(out,'summary.json'),JSON.stringify(report,null,2)+'\n')
console.log(report)
