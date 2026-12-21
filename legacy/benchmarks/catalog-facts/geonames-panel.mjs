import {createHash} from 'node:crypto';
import {readFile,writeFile} from 'node:fs/promises';
import {pathToFileURL} from 'node:url';
import {resolve} from 'node:path';
const [checkout,cityPath,countryPath,out]=process.argv.slice(2);
if(!out)throw Error('Usage: node geonames-panel.mjs WORLD_CHECKOUT CITIES_TXT COUNTRY_INFO_TXT PANEL');
const world=pathToFileURL(resolve(checkout)+'/');
const {parseCities,parseCountries,cityProjection}=await import(new URL('tools/import/geonames-cities.mjs',world));
const [cities,countries]=await Promise.all([readFile(cityPath).then(parseCities),readFile(countryPath).then(parseCountries)]);
const codes=new Map(countries.map(row=>[row.country_code,row]));
const digest=value=>createHash('sha256').update(value).digest('hex');
const order=(namespace,rows)=>[...rows].sort((a,b)=>digest(namespace+a.geoname_id).localeCompare(digest(namespace+b.geoname_id)));
const key=name=>name.normalize('NFC').toLowerCase().replace(/[’‘]/gu,"'").trim().replace(/\s+/gu,' ');
const development=new Set(['Manila','Marseille','Santo Domingo','Toronto','Santiago','Bangkok','Paris','São Paulo','İzmir','Cairo']);
const aliases=new Map();
for(const city of cities) {
    for(const name of new Set([city.name,city.ascii_name_source,...city.alternate_names_source.split(',')].map(key).filter(Boolean))) {
        const list=aliases.get(name)??[];
        list.push(city);
        aliases.set(name,list);
    }
}
const usable=name=>/^[\p{L}\p{M}\p{N}.'’ -]{2,88}$/u.test(name)&&!development.has(name);
const complete=cities.filter(row=>usable(row.name)&&row.population_source!=='0'&&row.elevation_source&&row.time_zone_source&&aliases.get(key(row.name)).length===1);
const prompts=[
    ['population',name=>'What is the population of '+name+'?'],
    ['population',name=>'What is '+name+'’s population?'],
    ['population',name=>'How many people live in '+name+'?'],
    ['country',name=>'Which country is '+name+' in?'],
    ['elevation',name=>'What is the elevation of '+name+'?'],
    ['timezone',name=>'What is the time zone of '+name+'?']
];
const positives=order('geonames-positive-v1/',complete).slice(0,192).map((city,i)=>{
    const [attribute,prompt]=prompts[i%prompts.length];
    return {id:'city-'+i,kind:'exact',page:city.geoname_id,name:city.name,attribute,form:i%prompts.length,
        text:prompt(city.name),expected:cityProjection(city,codes.get(city.country_code))[attribute]};
});
const pool=order('geonames-shared-v1/',cities.filter(city=>usable(city.name)));
const seen=new Set(), shared=[];
for(const city of pool) {
    const list=aliases.get(key(city.name));
    const name=key(city.name);
    if(seen.has(name)||list.length<2||list.length>7||!city.elevation_source||!city.time_zone_source)continue;
    seen.add(name);
    shared.push({city,list});
    if(shared.length===24)break;
}
const ambiguity=shared.slice(0,12).map(({city,list},i)=>({
    id:'shared-'+i,kind:'ambiguity',name:city.name,candidates:list.map(row=>row.geoname_id),
    text:'What is the population of '+city.name+'?'
}));
const qualified=shared.slice(12).filter(({city,list})=>list.filter(row=>row.country_code===city.country_code).length===1&&
    Number(city.population_source)>0).map(({city},i)=>{
    const country=codes.get(city.country_code).name;
    return {id:'qualified-'+i,kind:'exact',page:city.geoname_id,name:city.name,attribute:'population',form:6,
        text:'What is the population of '+city.name+' in '+country+'?',expected:Number(city.population_source)};
});
const used=new Set(positives.map(row=>row.page));
const unreported=order('geonames-unreported-v1/',cities.filter(row=>!used.has(row.geoname_id)&&usable(row.name)&&!row.elevation_source&&aliases.get(key(row.name)).length===1)).slice(0,12).map((row,i)=>({
    id:'unreported-'+i,kind:'missing',page:row.geoname_id,name:row.name,text:'What is the elevation of '+row.name+'?'
}));
const forbidden=order('geonames-scope-v1/',complete.filter(row=>!used.has(row.geoname_id))).slice(0,24).map((row,i)=>({
    id:'scope-'+i,kind:'unsupported',page:row.geoname_id,name:row.name,
    text:[
        name=>'What is the current population of '+name+'?',
        name=>'How far is '+name+' from the coast?',
        name=>'What is the citizenship of '+name+'?',
        name=>'What is the population of '+name+' and what languages are spoken there?'
    ][i%4](row.name)
}));
const unrelated=Array.from({length:8},(_,i)=>({
    id:'unknown-'+i,kind:'unknown',text:'What is the population of '+['Quenstara','Siltovar','Zelinosk','Alvatorin',
        'Bannapilu','Ternsvala','Lithorasa','Norzelquin'][i]+'?'
}));
const cases=[...positives,...ambiguity,...qualified,...unreported,...forbidden,...unrelated];
const payload=JSON.stringify(cases)+'\n';
await writeFile(out,payload,{flag:'wx'});
console.log({cases:cases.length,distinctPrimaryPopulation:complete.length,qualified:qualified.length,sha256:digest(payload)});
