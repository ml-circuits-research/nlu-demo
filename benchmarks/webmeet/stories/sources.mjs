// Input and evaluation metadata stay separate. The site receives only prose.
import {readFile} from 'node:fs/promises'
const text=file=>readFile(new URL(file,import.meta.url),'utf8')
export async function examples(module){
  return (await text(module+'.jsonl')).trim().split('\n').map(JSON.parse)
}
export async function tours(){
  const diagrams=new Map((await examples('diagram')).map(c=>[c.id,c]))
  return JSON.parse(await text('tours.json')).map(tour=>({...tour,turns:tour.turns.map(t=>{
    const say=t.example?diagrams.get(t.example)?.say:t.say
    if(!say||say.length>1400||!t.caption)throw Error('Missing demo step in '+tour.id+' '+t.example)
    return {...t,say}
  })}))
}
