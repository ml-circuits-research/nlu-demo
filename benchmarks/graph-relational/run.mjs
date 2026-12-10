import {readFile,writeFile} from 'node:fs/promises';
import {createHash} from 'node:crypto';
import {resolve} from 'node:path';
import {pathToFileURL} from 'node:url';

const [database,output,panelPath,toolkitPath]=process.argv.slice(2);
if(!database||!output)throw Error('Usage: node run.mjs GRAPH_SQLITE OUTPUT_JSON [PANEL_JSON [TOOLKIT_ROOT]]');
const toolkit=toolkitPath?pathToFileURL(resolve(toolkitPath)+'/'):new URL('../../../goal-to-tool/',import.meta.url);
const load=path=>import(new URL(path,toolkit));
const [{createThinkingSession},{unboxData},{buildToolCatalog},{graphRelationalRequest,graphRelationalTools},{openGraphStore}]=await Promise.all([
 load('lib/thinking-session.mjs'),load('lib/terms.mjs'),load('tools/default/catalog.mjs'),
 load('skills/knowledge-graph/relational.mjs'),load('skills/knowledge-graph/store.mjs')
]);
const bytes=await readFile(panelPath??new URL('panel.json',import.meta.url));
const panelSha256=createHash('sha256').update(bytes).digest('hex');
if(panelSha256!=='8f1beab4349f1d8a7a59770503b36bd12624d26791a942cb8f9dbc7dc276a5e5')
 throw Error('Unexpected panel digest');
const panel=JSON.parse(bytes);
const declarations=await readFile(new URL('skills/knowledge-graph/relational-goals.sop',toolkit),'utf8');
const graphStore=openGraphStore(database,{expectedGraph:panel.hashes.graph,expectedAliases:panel.hashes.aliases});
const definitions=graphRelationalTools.map((tool,index)=>({...tool,name:'source-capability-'+index}));
const generated=buildToolCatalog(definitions),compiled={...generated,catalogText:generated.catalogText+declarations};
const sameSet=(a,b)=>JSON.stringify([...a].sort())===JSON.stringify([...b].sort());
const outcomes=[];
try {
 for(const item of panel.panel){
  const request=graphRelationalRequest({entity:item.entity,fields:item.steps.map(step=>step.field)});
  const started=performance.now();
  const session=createThinkingSession({definitions,compiled,context:{graphStore},runOptions:{limits:{maxSteps:8,maxCost:16}}});
  const response=await session.submitText(request);
  const root=response.result?.assessments?.at(-1)?.objective?.trace?.find(row=>row.kind==='want'&&row.state==='supported');
  const result=root?.support?.length===1&&response.result.history.find(row=>row.active&&row.id===root.support[0]);
  const answer=result?.fact?.concept==='observed-property-result'?unboxData(result.fact.answer):null;
  const last=item.steps.at(-1);
  const correct=response.status==='solved'&&answer&&sameSet(answer.values.map(row=>row.identity.id),last.targets)&&
   sameSet(answer.citations.map(row=>row.row),last.rows)&&
   answer.citations.every(row=>row.subject===last.subject&&row.predicate===last.field&&row.sourceRevision===panel.hashes.graph);
  const observations=response.result?.facts?.filter(row=>row.concept==='observed-property-result')
   .map(row=>unboxData(row.answer))??[];
  const causal=observations.length===item.steps.length&&item.steps.every(step=>observations.some(value=>
   sameSet(value.values.map(row=>row.identity.id),step.targets)&&sameSet(value.citations.map(row=>row.row),step.rows)&&
   value.citations.every(row=>row.subject===step.subject&&row.predicate===step.field)));
  outcomes.push({id:item.id,hops:item.steps.length,status:response.status,correct:!!correct,causal,
    responseText:response.cnlText,answer,ms:performance.now()-started,calls:response.result?.calls?.length});
 }
}finally{graphStore.close();}
await writeFile(output,JSON.stringify({panelSha256,hashes:panel.hashes,outcomes},null,2)+'\n',{flag:'wx'});
for(const hops of [2,3,4]){
 const rows=outcomes.filter(row=>row.hops===hops);
 console.log({hops,cases:rows.length,correct:rows.filter(row=>row.correct).length,causal:rows.filter(row=>row.causal).length,
 statuses:[...new Set(rows.map(row=>row.status))],ms:rows.reduce((n,row)=>n+row.ms,0)});
}
if(outcomes.some(row=>!row.correct||!row.causal))process.exitCode=1;
