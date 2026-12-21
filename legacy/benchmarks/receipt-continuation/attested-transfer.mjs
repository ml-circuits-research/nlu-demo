import {DatabaseSync} from 'node:sqlite';
import {readFile,writeFile} from 'node:fs/promises';
import {createHash} from 'node:crypto';
import {join} from 'node:path';
import {createWorkspacePipeline} from '../../scripts/node-pipeline.mjs';

const [previousPanels, database, directory]=process.argv.slice(2);
if(!directory)throw Error('Usage: node attested-transfer.mjs PREVIOUS_PANEL_PREFIX PANTHEON_SQLITE OUTPUT_DIRECTORY');
const hash=text=>createHash('sha256').update(text).digest('hex');
const excluded=new Set((await Promise.all(['development','confirmation'].map(name=>
    readFile(previousPanels+'.'+name+'.json','utf8').then(JSON.parse))))
    .flatMap(data=>data.cases.flatMap(row=>row.turns.map(turn=>turn.target?.id).filter(Boolean))));
const db=new DatabaseSync(database,{readOnly:true});
const rows=db.prepare(`SELECT e.id,e.name, a.field,a.value FROM entity e JOIN assertion a ON a.entity=e.id
    WHERE a.field IN ('occupation','birthplace','birth_year')`).all();
db.close();
const byId=new Map();
for(const row of rows){
 if(excluded.has(row.id)||!/^[\p{Lu}][\p{L}\p{M}.'’-]+(?: \p{Lu}[\p{L}\p{M}.'’-]+){1,3}$/u.test(row.name))continue;
 const item=byId.get(row.id)??{id:row.id,name:row.name};
 item[row.field]=JSON.parse(row.value);
 byId.set(row.id,item);
}
const sample=[...byId.values()].filter(row=>row.birthplace&&row.birth_year&&row.occupation)
 .sort((a,b)=>hash('attested-source-property-confirm-v1/'+a.id).localeCompare(hash('attested-source-property-confirm-v1/'+b.id)))
 .slice(0,32);
const questions=[
 ['birthplace','Where were they born?'],
 ['birth_year','When were they born?'],
 ['occupation','What was their profession?'],
 ['birthplace','What was their birthplace?']
];
const intro=(name,i)=>[
 'How did '+name+' learn their trade?',
 'What influenced '+name+' at school?',
 'How did '+name+' develop their ideas?',
 'Who taught '+name+' to read?'
][i%4];
const panel=sample.slice(0,24).map((row,index)=>{
 const [field,question]=questions[index%4];
 return {id:row.id,name:row.name,field,expected:row[field],questions:[intro(row.name,index),question]};
});
for(let i=24;i<32;i+=2)panel.push({id:'ambiguous-'+i,control:true,questions:[
 intro(sample[i].name,i),intro(sample[i+1].name,i+1),'Where were they born?'
]});
panel.push({id:'no-mention',control:true,questions:['Where were they born?']});
await writeFile(join(directory,'panel.json'),JSON.stringify(panel),{flag:'wx'});
const all=[];
for (const enabled of [false,true]){
 const resources={nativeCatalogGoals:true,attestedSourceGoals:enabled,readers:new Map()};
 for (const row of panel){
  const p=createWorkspacePipeline({resources});
  try{
   for(const [i,text] of row.questions.entries()){
    const calls=[],readings=[],sources=[];let final,reason;
    await p.handleTurn({id:i+1,text,reader:'auto',spellingMode:'off'},event=>{
      if(event.stage===2)readings.push(event.detail);
      if(event.stage===3){
        const parsed=JSON.parse(event.detail);
        for(const item of [parsed].flat()){
          calls.push(...(item.calls??[]).map(call=>call.tool));
          if(item.stopped?.value?.reason)reason=item.stopped.value.reason;
        }
      }
      if(event.answer){final=event;sources.push(...(event.sources??[]));}
    });
    all.push({id:row.id,enabled,turn:i+1,answer:final?.answer,sources,calls,readings,reason,failed:final?.failed===true});
   }
  }finally{await p.close();}
 }
 await Promise.all([...resources.readers.values()].map(reader=>reader.close?.()));
 await Promise.all([...(resources.catalogFactHandles?.values()??[])].map(async item=>(await item)?.close()));
 await resources.passageQA?.close();
 await (await resources.factualStore)?.close();
}
await writeFile(join(directory,'results.json'),JSON.stringify(all),{flag:'wx'});
const scored=[];
for(const row of panel) for(const arm of [false,true]){
 const result=all.find(item=>item.id===row.id&&item.turn===row.questions.length&&item.enabled===arm);
 const typed=result.sources.some(source=>source.id===row.id&&source.source.startsWith('pantheon-1'));
 const verified=!row.control&&typed&&result.answer.startsWith('Recorded ')&&
   result.answer.includes(row.name+': ')&&result.answer.toLowerCase().includes(String(row.expected).toLowerCase());
 scored.push({arm,control:row.control??false,verified,hasSource:result.sources.length>0,failed:result.failed,
  attempted:result.calls.some(name=>name.includes('attested')),id:row.id});
}
await writeFile(join(directory,'scores.json'),JSON.stringify(scored),{flag:'wx'});
for(const arm of [false,true]){
 const found=scored.filter(item=>item.arm===arm);
 console.log({arm,total:found.length,verified:found.filter(item=>item.verified).length,
  attempted:found.filter(item=>item.attempted).length,citedControls:found.filter(item=>item.control&&item.hasSource).length,
  failed:found.filter(item=>item.failed).length});
}
