import {readFile,writeFile} from 'node:fs/promises';
import {DatabaseSync} from 'node:sqlite';
import {resolve} from 'node:path';
import {pathToFileURL} from 'node:url';
const [database,sourcePath,panel1,panel2,toolkitRoot,output]=process.argv.slice(2);
if(!output)throw Error('Usage: node graph-source-coverage.mjs GRAPH ORIGINAL PANEL1 PANEL2 TOOLKIT OUTPUT');
const {normalizeAlias,graphNumber}=await import(pathToFileURL(resolve(toolkitRoot,'skills/knowledge-graph/format.mjs')));
const db=new DatabaseSync(database,{readOnly:true});
const exists=db.prepare("SELECT 1 AS found WHERE EXISTS(SELECT 1 FROM alias WHERE kind='Q' AND owner=?) OR EXISTS(SELECT 1 FROM edge WHERE subject=?) OR EXISTS(SELECT 1 FROM edge WHERE object=?)");
const aliases=db.prepare("SELECT DISTINCT owner FROM alias WHERE kind='Q' AND key=? LIMIT 5");
const aliasIncludes=db.prepare("SELECT 1 AS found FROM alias WHERE kind='Q' AND key=? AND owner=? LIMIT 1");
const linked=db.prepare('SELECT 1 AS found FROM edge WHERE subject=? AND object=? LIMIT 1');
const metadata=Object.fromEntries(db.prepare('SELECT key,value FROM metadata').all().map(r=>[r.key,JSON.parse(r.value)]));
const source=new Map(JSON.parse(await readFile(sourcePath,'utf8')).map(r=>[r.id,r]));
const panels=[];
try{for(const [label,path]of [['p1',panel1],['p2',panel2]]){
 const panel=JSON.parse(await readFile(path,'utf8'));const counts={questions:0,withEntityQuestionAnnotations:0,allQuestionEntitiesPresent:0,withEntityAnswer:0,allAnswerEntitiesPresent:0,allQuestionAndAnswerEntitiesPresent:0,withAnyQuestionToAnswerEdgeEitherDirection:0,questionEntityOccurrences:0,presentQuestionEntityOccurrences:0,uniqueIntendedQuestionMention:0,ambiguousQuestionMentionIncludesIntended:0,questionMentionNotResolvingToIntended:0};
 const byAnswerType={};
 for(const row of panel.cases){
  const original=source.get(row.id);if(!original)throw Error('Unknown public source ID');counts.questions++;
  byAnswerType[original.answer.answerType]=(byAnswerType[original.answer.answerType]??0)+1;
  const questionEntities=original.questionEntity.filter(e=>graphNumber(e.name,'Q')!==null);
  const answers=Array.isArray(original.answer.answer)?original.answer.answer.filter(e=>graphNumber(e.name,'Q')!==null):[];
  const has=id=>{const n=graphNumber(id,'Q');return !!exists.get(n,n,n)};
  const allQuestion=questionEntities.length>0&&questionEntities.every(e=>has(e.name));
  const allAnswer=answers.length>0&&answers.every(e=>has(e.name));
  if(questionEntities.length)counts.withEntityQuestionAnnotations++;
  if(allQuestion)counts.allQuestionEntitiesPresent++;
  if(answers.length)counts.withEntityAnswer++;
  if(allAnswer)counts.allAnswerEntitiesPresent++;
  if(allQuestion&&allAnswer)counts.allQuestionAndAnswerEntitiesPresent++;
  if(questionEntities.some(q=>answers.some(a=>{const qn=graphNumber(q.name,'Q'),an=graphNumber(a.name,'Q');return linked.get(qn,an)||linked.get(an,qn)})))counts.withAnyQuestionToAnswerEdgeEitherDirection++;
  for(const e of questionEntities){counts.questionEntityOccurrences++;if(has(e.name))counts.presentQuestionEntityOccurrences++;
   const owners=typeof e.mention==='string'?aliases.all(normalizeAlias(e.mention)).map(r=>r.owner):[];
   const intended=graphNumber(e.name,'Q');
   if(owners.length===1&&owners[0]===intended)counts.uniqueIntendedQuestionMention++;
   else if(typeof e.mention==='string'&&aliasIncludes.get(normalizeAlias(e.mention),intended))counts.ambiguousQuestionMentionIncludesIntended++;
   else counts.questionMentionNotResolvingToIntended++;
  }
 }
 panels.push({panel:label,counts,byAnswerType});
}}finally{db.close();}
const report={scope:'Offline annotated-entity source coverage only. Annotations are intentionally used here after inference, never in production knowledge or chat requests. Existence, alias agreement and an arbitrary undirected edge do not establish the requested relation, correct formalization, available plan or final answer.',graphMetadata:metadata,panels};
await writeFile(output,JSON.stringify(report,null,2)+'\n',{flag:'wx'});console.log(JSON.stringify(panels,null,2));
