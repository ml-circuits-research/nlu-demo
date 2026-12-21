// This is a UI fixture. No example, expected label or target graph enters model code.
import {readFile,writeFile} from 'node:fs/promises'
const here=import.meta.url
const read=async s=>readFile(new URL(s,here),'utf8')
const lines=async s=>(await read(s)).trim().split('\n').map(JSON.parse)
const sources=new URL('../../../../sop-llm-dataset/datasets/profiling/discovery/axes/',here)
const key=s=>s.toLowerCase().replace(/[^a-z0-9]+/g,' ').trim()
const exclude=new Set()
for(const source of ['v2/train.jsonl','v3/agent.jsonl','v3/worker.jsonl']){
  for(const {text} of await lines(new URL(source,sources)))exclude.add(key(text))
}
const topics=new Map()
for(const group of JSON.parse(await read('../../../docs/model-comparison/wireVMTools/profiling/discovery/axes.json'))){
  for(const a of group.axes)topics.set(a.id,group.name)
}
const rows=[]
function offer(module,level,topic,text,source,context){
  if(exclude.has(key(text)))return
  exclude.add(key(text))
  rows.push({module,level,topic,text,source,...(context?{context}:{})})
}
for(const source of ['../axes/holdout.json','../axes/blind.jsonl','../axes/fresh.jsonl','../cases/discovery.jsonl','../cases/reserve.jsonl','../cases/unseen.jsonl','../cases/challenge.jsonl']){
  const stories=source.endsWith('.json')?JSON.parse(await read(source)).map(([targets,say],id)=>({id,turns:[{signals:targets?targets.split(','):[],say}]})):await lines(source)
  for(const {id,turns} of stories)for(const {say,signals} of turns){
    if(!signals||say.length<15||say.length>300)continue
    offer('profiling',signals.length>1||say.split(' ').length>14?'complex':'simple',topics.get(signals[0]?.replace(/^-/u,''))??'Uncertainty',say,source+'#'+id)
  }
}
for(const source of ['../cases/diagram.jsonl','../cases/transfer.jsonl','drawing.jsonl']){
  for(const {id,turns} of await lines(source)){
    for(const [i,{say}] of turns.entries()){
      const topic=i?'Edit a drawing':/\b(?:flow|to|connect|arrow|link|feed|routes)\b|[>→]/i.test(say)?'Flows and connections':'Shapes and labels'
      offer('diagram',say.split(' ').length>9||say.includes(' and ')||i>1?'complex':'simple',topic,say,source+'#'+id,i?'Earlier steps · '+turns.slice(0,i).map(t=>t.say).join(' '):'')
    }
  }
}
const knowledge=await lines('../cases/knowledge.jsonl')
for(const [i,{id,turns}] of knowledge.entries()){
  if(i%3!==0)continue
  const {say,answer}=turns[0]
  if(!say.endsWith('?')||!answer.includes('['))continue
  offer('knowledge',say.split(' ').length>6?'complex':'simple',answer.includes('natural-earth')?'Geography':'Public facts',say,'../cases/knowledge.jsonl#'+id)
}
const stats={}
for(const r of rows)stats[r.module+'-'+r.level]=(stats[r.module+'-'+r.level]??0)+1
console.log(rows.length,stats)
await writeFile(new URL('../../../docs/examples.json',here),JSON.stringify(rows,null,2)+'\n')
