// Only the published world supplies examples. No transcripts or evaluation labels enter training.
import {readFile} from 'node:fs/promises'
import {join} from 'node:path'
const data=name=>readFile(join(import.meta.dirname,'../../docs/model-comparison/wireVMTools/profiling/discovery',name+'.json'),'utf8').then(JSON.parse)
const {voices}=await data('reflections')
const groups=await data('axes')
export const axes=groups.flatMap(g=>g.axes)
export const samples=axes.flatMap(a=>{
  const v=voices[a.id]
  const plus=[...a.highExamples,...a.examples,...a.topics.map(t=>'I enjoy '+t+'.'),
    ...new Set(v.positive.map(w=>'I like '+w+'.')),...(v.actions??[]).map(s=>'I '+s+'.')]
  const minus=[...a.lowExamples,...new Set(v.negative.map(w=>'I prefer '+w+'.'))]
  return [{id:a.id+'+',turns:plus.map(say=>({say}))},{id:a.id+'-',turns:minus.map(say=>({say}))}]
})
// Apply the existing training patterns to the same four situations per dimension.
// Each situation has a positive and negative version of equal frequency.
const templates=JSON.parse(await readFile(join(import.meta.dirname,'../../../sop-llm-dataset/datasets/profiling/discovery/polarity.json'),'utf8'))
export const sentiment=axes.flatMap((a,i)=>['affirm','deny'].map((key,k)=>({
  id:a.id+(k?'-':'+'),
  turns:a.topics.flatMap((t,j)=>[0,4].map(offset=>({say:templates[key][(i+j+offset)%templates[key].length].replace('{}',t)})))
})))
const acts=JSON.parse(await readFile(join(import.meta.dirname,'../../../sop-llm-dataset/datasets/profiling/discovery/acts.json'),'utf8'))
export const controls=[
  ...Object.entries(acts).filter(([k])=>k!=='story').map(([id,lines])=>({id,turns:lines.map(say=>({say}))})),
  ...['My cousin likes {}.', 'I am undecided about {}.', 'Would you enjoy {}?', 'Someone else is keen on {}.']
    .map((p,i)=>({id:'abstain-'+i,turns:axes.map(a=>({say:p.replace('{}',a.topics[i])}))}))
]
