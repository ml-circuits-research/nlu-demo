// Freeze a source-sampled panel from the independently published PERSON data.
import {createHash} from 'node:crypto';
import {readFile,writeFile} from 'node:fs/promises';
import {pathToFileURL} from 'node:url';
import {resolve} from 'node:path';
const [cityWorld,sourcePath,output]=process.argv.slice(2);
if(!output)throw Error('Expected WORLD_CHECKOUT PINNED_PERSON_TSV OUTPUT');
const root=pathToFileURL(resolve(cityWorld)+'/');
const {parsePantheon,birthReading}=await import(new URL('tools/import/pantheon.mjs',root));
const bytes=await readFile(sourcePath), people=parsePantheon(bytes);
const hash=value=>createHash('sha256').update(value).digest('hex');
const development=new Set(['Ada Lovelace','Johann Sebastian Bach','Marie Curie','Frida Kahlo','Aristotle','Isaac Newton',
  'Claude Shannon','René Descartes','Andrew Johnson','Abraham Lincoln','Benigno "Noynoy" Aquino III']);
const names=new Map();
for(const person of people) {
  const normalized=person.name.normalize('NFC').toLowerCase();
  const list=names.get(normalized)??[];
  list.push(person);
  names.set(normalized,list);
}
const usefulName=name=>/^[\p{L}\p{M}\p{N}.'’ -]{2,90}$/u.test(name)&&!development.has(name);
const bySeed=seed=>(a,b)=>hash(seed+a.page_id).localeCompare(hash(seed+b.page_id));
const forward=[
  ['birthplace',name=>'Where was '+name+' born?'],
  ['birthplace',name=>'In which city was '+name+' born?'],
  ['birthplace',name=>'What is the birthplace of '+name+'?'],
  ['occupation',name=>'What was the occupation of '+name+'?'],
  ['occupation',name=>'What is '+name+'’s occupation?'],
  ['occupation',name=>'What did '+name+' do for a living?'],
  ['birth_year',name=>'When was '+name+' born?'],
  ['birth_year',name=>'What year was '+name+' born?']
];
const sourceValue=(person,key)=>key==='birth_year'?birthReading(person.birth_year_source).year:
  key==='birthplace'?person.birth_city_source:person.occupation;
const pool=people.filter(person=>usefulName(person.name)&&names.get(person.name.normalize('NFC').toLowerCase()).length===1&&
  person.birth_city_source!=='Other'&&birthReading(person.birth_year_source).year);
const chosen=pool.sort(bySeed('pantheon-positive-v1/')).slice(0,208);
const positives=chosen.map((person,index)=>{
  const [attribute,phrase]=forward[index%forward.length];
  return {id:'person-'+index,kind:'exact',page:person.page_id,name:person.name,attribute,
    text:phrase(person.name),expected:sourceValue(person,attribute),form:index%forward.length};
});
const ambiguous=[...names.values()].filter(list=>list.length>1&&list.every(person=>usefulName(person.name)))
  .sort((a,b)=>bySeed('pantheon-ambiguity-v1/')(a[0],b[0])).map((group,index)=>
    ({id:'shared-'+index,kind:'ambiguity',name:group[0].name,
      candidates:group.map(row=>row.page_id),text:'Where was '+group[0].name+' born?'}));
const missing=people.filter(person=>person.birth_city_source==='Other'&&usefulName(person.name)&&
  names.get(person.name.normalize('NFC').toLowerCase()).length===1)
  .sort(bySeed('pantheon-no-city-v1/')).slice(0,12).map((person,index)=>({
    id:'unreported-'+index,kind:'missing',name:person.name,page:person.page_id,text:'Where was '+person.name+' born?'
  }));
const used=new Set([...chosen.map(row=>row.page_id),...missing.map(row=>row.page)]);
const controls=pool.filter(person=>!used.has(person.page_id)).sort(bySeed('pantheon-scope-v1/')).slice(0,16).map((person,i)=>({
  id:'scope-'+i,kind:'unsupported',name:person.name,page:person.page_id,
  text:[
    name=>'Where did '+name+' die?',name=>'What is the nationality of '+name+'?',
    name=>'Has '+name+' ever lived in Paris?',name=>'Where was '+name+' born, and where did that person die?'
  ][i%4](person.name)
}));
const rows=[...positives,...ambiguous,...missing,...controls];
const data=JSON.stringify(rows)+'\n';
await writeFile(output,data,{flag:'wx'});
console.log(JSON.stringify({cases:rows.length,people:positives.length,ambiguous:ambiguous.length,
  missing:missing.length,controls:controls.length,sha256:hash(data),eligible:pool.length}));
