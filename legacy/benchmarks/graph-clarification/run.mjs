import {DatabaseSync} from 'node:sqlite';
import {readFile,writeFile} from 'node:fs/promises';
import {pathToFileURL} from 'node:url';
import {resolve} from 'node:path';
import {execFileSync} from 'node:child_process';
const [before,after,graphPath,output]=process.argv.slice(2);
if(!output)throw Error('Usage: node run.mjs BEFORE_TOOLKIT AFTER_TOOLKIT GRAPH_SQLITE OUTPUT_JSON');
const live=resolve(after)+'/';
const previous=resolve(before)+'/';
const database=resolve(graphPath);
const db=new DatabaseSync(database,{readOnly:true});
const metadata=JSON.parse(db.prepare("SELECT value FROM metadata WHERE key='hashes'").get().value);
const total=db.prepare('SELECT max(row) AS n FROM edge').get().n;
const graphRow=db.prepare('SELECT row,subject,predicate,object FROM edge WHERE row=?');
const labels=db.prepare('SELECT text,key FROM alias INDEXED BY alias_display WHERE kind=? AND owner=? ORDER BY source_row,ordinal LIMIT 80');
const aliasOwners=db.prepare('SELECT DISTINCT owner FROM alias WHERE kind=? AND key=? ORDER BY owner LIMIT 6');
let seed=2510274;
const random=()=>{seed=(Math.imul(seed,1664525)+1013904223)>>>0;return seed/4294967296;};
const cases=[];
for(let tries=0;cases.length<240&&tries<10000;tries++){
 const edge=graphRow.get(1+Math.floor(random()*total));
 const entityLabels=labels.all('Q',edge.subject).filter(r=>r.text.trim()&&r.text.length<=150&&!/[\p{Cc}]/u.test(r.text));
 const relationLabels=labels.all('P',edge.predicate).filter(r=>/^[A-Za-z][A-Za-z-]{0,40}$/u.test(r.text));
 const entity=entityLabels.find(r=>aliasOwners.all('Q',r.key).length>1)??entityLabels[0]??{text:'Q'+edge.subject};
 const attribute=relationLabels.find(r=>aliasOwners.all('P',r.key).length>1)??relationLabels[0]??{text:'P'+edge.predicate};
 if(cases.some(c=>c.row===edge.row))continue;
 const ambiguousEntity=aliasOwners.all('Q',entity.key??'').length>1;
 const ambiguousRelation=aliasOwners.all('P',attribute.key??'').length>1;
 cases.push({...edge,entity:entity.text,attribute:attribute.text,ambiguousEntity,ambiguousRelation});
}
db.close();
const source=await readFile(live+'skills/catalog-read/native-goals.sop','utf8');
const load=(root,path)=>import(pathToFileURL(root+path));
const {openGraphStore}=await load(live,'skills/knowledge-graph/store.mjs');
const store=openGraphStore(database);
const results=[];
for(const [arm,root] of [['previous',previous],['current',live]]){
 const [{createThinkingSession},{buildToolCatalog},{graphCatalogTools,groundGraphCatalogProperty},{declareFocusedCatalog,namedCatalogTool,focusedCatalogTool,readCatalogGoalResult},{emitSemantic},{semanticTool}]=await Promise.all([
  load(root,'lib/index.mjs'),load(root,'tools/default/catalog.mjs'),load(root,'skills/knowledge-graph/tools.mjs'),
  load(root,'skills/catalog-read/native-focus.mjs'),load(root,'lib/values.mjs'),load(root,'tools/default/semantic-tool.mjs')]);
 const definitions=[namedCatalogTool,focusedCatalogTool,...graphCatalogTools.map(tool=>({...tool,name:'public.record-reader'}))].map(semanticTool);
 const compiled=declareFocusedCatalog(buildToolCatalog(definitions),source);
 for(const item of cases){
  const sop=emitSemantic([{id:{$ref:'g'},type:'semantic-goal.query',concept:item.attribute,possessor:{$ref:'subject'}},
   {id:{$ref:'subject'},type:'semantic-goal.query',name:item.entity.split(/\s+/u)}]);
  const request=groundGraphCatalogProperty(sop,{text:'What is the '+item.attribute+' of '+item.entity+'?',syntax:''});
  if(!request){results.push({arm,row:item.row,status:'unsupported'});continue;}
  const session=createThinkingSession({compiled,definitions,context:{graphStore:store},runOptions:{limits:{maxSteps:8,maxCost:16}}});
  const started=performance.now();
  let response=await session.submitText(request.requestText),selections=[];
  for(let i=0;i<2&&response.question?.kind==='observed-choice';i++){
   const chosen=response.question.choices.find(choice=>choice.id==='Q'+item.subject||choice.id==='P'+item.predicate);
   if(!chosen)break;
   selections.push(chosen.id);response=await session.submitText(chosen.id);
  }
  const fact=response.result?.facts.find(f=>f.concept==='verified-source-property');
  const answer=readCatalogGoalResult(response)?.summary??response.cnlText;
  const citations=fact?.citations?.$data??fact?.citations??[fact?.citation?.$data??fact?.citation];
  const accepted=response.status==='solved'&&new RegExp('\\bQ'+item.object+'\\b','u').test(answer)&&
   citations.some(row=>row?.subject==='Q'+item.subject&&row?.predicate==='P'+item.predicate&&row?.object==='Q'+item.object);
  results.push({arm,row:item.row,status:response.status,accepted,answer,selections,ms:performance.now()-started,
    originalPreserved:response.originalRequestText===request.requestText,
    citations:fact?.citations??fact?.citation});
 }
}
store.close();
const report={source:'Complete raw Wikidata5M input; seeded source-row sampling independent of public question panels.',
 seed:2510274,sourceHashes:metadata,
 revisions:{before:execFileSync('git',['-C',previous,'rev-parse','HEAD'],{encoding:'utf8'}).trim(),
 after:execFileSync('git',['-C',live,'rev-parse','HEAD'],{encoding:'utf8'}).trim()},
 cases,results};
await writeFile(output,JSON.stringify(report,null,2)+'\n');
for(const arm of ['previous','current']){
 const selected=results.filter(r=>r.arm===arm);
 console.log(arm,{cases:selected.length,accepted:selected.filter(r=>r.accepted).length,
  selected: selected.filter(r=>r.selections?.length).length, twoSelections:selected.filter(r=>r.selections?.length===2).length,
  states:Object.fromEntries([...new Set(selected.map(r=>r.status))].map(k=>[k,selected.filter(r=>r.status===k).length]))});
}
console.log('ambiguity families',cases.filter(c=>c.ambiguousEntity).length,cases.filter(c=>c.ambiguousRelation).length);
