// Freeze source-sampled conversations by independent source identity, before running an arm.
import {DatabaseSync} from 'node:sqlite';
import {createHash} from 'node:crypto';
import {readFile,writeFile} from 'node:fs/promises';
import {join} from 'node:path';
const [data,kvret,out]=process.argv.slice(2);
if(!out)throw Error('Usage: node panel.mjs DATABASE_DIRECTORY PINNED_KVRET OUTPUT_PREFIX');
const hash=value=>createHash('sha256').update(value).digest('hex');
const sort=(seed,rows)=>rows.map(row=>({row,key:hash(seed+'/'+row.id)})).sort((a,b)=>a.key.localeCompare(b.key)).map(({row})=>row);
const sourceFiles=['pantheon-1.sqlite','geonames-cities.sqlite'];
const [persons,places]=sourceFiles.map(file=>new DatabaseSync(join(data,file),{readOnly:true}));
const oldPeople=new Set(['Ada Lovelace','Aristotle','Andrew Johnson','Marie Curie','Johann Sebastian Bach','Isaac Newton']);
const oldCities=new Set(['Paris','Toronto','Santiago','Manila','Santa Cruz','Marseille','Bangkok','Cairo','Santo Domingo']);
const readable=name=>/^[\p{L}][\p{L}\p{M} -]{1,55}$/u.test(name);
function rows(db,fields,excluded) {
    const select=db.prepare('SELECT entity.id,entity.name,assertion.field,assertion.value FROM entity JOIN assertion ON entity.id=assertion.entity');
    const map=new Map();
    for(const {id,name,field,value} of select.iterate()) {
        if(!readable(name)||excluded.has(name))continue;
        if(!map.has(id))map.set(id,{id,name});
        map.get(id)[field]=JSON.parse(value);
    }
    const all=[...map.values()].filter(row=>fields.every(field=>Object.hasOwn(row,field)));
    const aliases=db.prepare('SELECT entity FROM alias WHERE normalized=? LIMIT 2');
    return all.filter(row=>aliases.all(row.name.normalize('NFC').toLowerCase()).length===1);
}
const people=rows(persons,['birthplace','birth_year','occupation'],oldPeople);
const cities=rows(places,['country','population','elevation','timezone'],oldCities);
const citiesByName=new Map(cities.map(row=>[row.name.normalize('NFC').toLowerCase(),row]));
const eligiblePeople=people.filter(row=>citiesByName.has(row.birthplace.normalize('NFC').toLowerCase()));
const expected=(source,record,attribute)=>({source,id:record.id,name:record.name,attribute,value:record[attribute]});
const ask=(question,role,target)=>({question,role,target});
const byPartition={development:[],confirmation:[]};
const peopleDraw=sort('receipt-continuation/people/v1',eligiblePeople).slice(0,48);
const cityDraw=sort('receipt-continuation/cities/v1',cities.filter(city=>!peopleDraw.some(person=>person.birthplace===city.name))).slice(0,48);
for(let i=0;i<24;i++){
    const turnForm=Math.floor(i/2), part=i%2?'confirmation':'development', subject=peopleDraw[2*i], replacement=peopleDraw[2*i+1];
    const seed=expected('pantheon-1 1.0',subject,'occupation');
    const birthplace=expected(seed.source,subject,'birthplace'), year=expected(seed.source,subject,'birth_year');
    const city=citiesByName.get(subject.birthplace.normalize('NFC').toLowerCase());
    const alternative=expected(seed.source,replacement,'occupation');
    byPartition[part].push({id:'person-'+i,domain:'biography',turns:[
        ask(['What was the occupation of '+subject.name+'?','What did '+subject.name+' do for a living?'][turnForm%2],'seed',seed),
        ask(['What was their birthplace?','Where were they born?','And their birthplace?'][turnForm%3],'same-identity',birthplace),
        turnForm%4===0?ask('What is the population of their birthplace?','cross-source',expected('geonames-cities 2026-12-10',city,'population')):
            turnForm%4===1?ask('What was their nationality?','unsupported'):ask('What was their birth year?','same-identity',year),
        ask('What was the occupation of '+replacement.name+'?','replace',alternative),
        ask(['Where were they born?','And their birthplace?','What was their birthplace?'][turnForm%3],'fresh-identity',expected(seed.source,replacement,'birthplace'))
    ]});
    const place=cityDraw[2*i], next=cityDraw[2*i+1], source='geonames-cities 2026-12-10';
    byPartition[part].push({id:'city-'+i,domain:'geography',turns:[
        ask(['What is the population of '+place.name+'?', 'Which country is '+place.name+' in?'][turnForm%2],
            'seed',expected(source,place,turnForm%2?'country':'population')),
        ask(['What is its elevation?','And its elevation?','What is the elevation of that city?'][turnForm%3],'same-identity',expected(source,place,'elevation')),
        turnForm%4<2?ask('What is its time zone?','same-identity',expected(source,place,'timezone')):
            ask('What is its current population?','unsupported'),
        ask('What is the population of '+next.name+'?','replace',expected(source,next,'population')),
        ask(['Which country is it in?','What is its time zone?','What is its elevation?'][turnForm%3],
            'fresh-identity',expected(source,next,['country','timezone','elevation'][turnForm%3]))
    ]});
}
persons.close();places.close();
const bytes=await readFile(kvret);
const publicHash='b043b02a2d553ffa59c6d0eafb1a3d5b085f28e4ca08b227992921d176fa455b';
if(hash(bytes)!==publicHash)throw Error('Unrecognized Stanford public dialogue release');
const publicRows=new Map();
for(const {scenario,dialogue} of JSON.parse(bytes)) {
    const rows=[];
    for(let i=0;i<dialogue.length-1;i++)if(dialogue[i].turn==='driver'&&dialogue[i+1].turn==='assistant')
        rows.push({question:dialogue[i].data.utterance,role:'public',ordinal:i});
    if(!rows.length)continue;
    const domain=scenario.task.intent, {kb}=scenario, columns=kb.column_names;
    const existing=publicRows.get(domain)??[];
    existing.push({id:scenario.uuid,domain,turns:rows,table:{title:kb.kb_title??domain,columns,items:kb.items??[]}});
    publicRows.set(domain,existing);
}
const publicCases=[...publicRows.values()].flatMap(rows=>rows.sort((a,b)=>hash('workspace-table-transfer-v1'+a.id).localeCompare(hash('workspace-table-transfer-v1'+b.id))).slice(60,66));
const sources=await Promise.all(sourceFiles.map(file=>readFile(join(data,file)).then(hash)));
for(const [partition,cases] of Object.entries({...byPartition,public:publicCases})){
    const payload=JSON.stringify({partition,sources,publicHash,cases})+'\n';
    await writeFile(out+'.'+partition+'.json',payload,{flag:'wx'});
    console.log(partition,cases.length,cases.reduce((n,row)=>n+row.turns.length,0),hash(payload));
}
