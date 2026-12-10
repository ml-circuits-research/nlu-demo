import {readFile} from 'node:fs/promises';
import {createHash} from 'node:crypto';
const [panelFile,replayFile,source='pantheon-1 1.0']=process.argv.slice(2);
const panel=await readFile(panelFile);
const {digest,results,elapsedMs}=JSON.parse(await readFile(replayFile));
if(digest!==createHash('sha256').update(panel).digest('hex'))throw Error('Result belongs to another panel');
const rows=JSON.parse(panel), byId=new Map(results.map(row=>[row.id,row]));
if(rows.length!==byId.size||rows.length!==results.length||rows.some(row=>!byId.has(row.id)))throw Error('Missing paired result');
const normalized=s=>String(s).toLowerCase().normalize('NFC').replace(/[^\p{L}\p{M}\p{N}]+/gu,' ').trim();
const matched=(text,value)=>(' '+normalized(text)+' ').includes(' '+normalized(value)+' ');
const labels={birthplace:'birthplace',birth_year:'birth year',occupation:'occupation',population:'population',
 country:'country',elevation:'elevation',timezone:'time zone'};
const comparison={gains:0,losses:0,changed:0};
const kinds={};
const executions={};
const forms={};
for(const test of rows) {
 const captured=byId.get(test.id);
 const answers=[];
 const distribution=kinds[test.kind]??={total:0,changed:0};
 distribution.total++;
 distribution.changed+=Number(captured.baseline.answer!==captured.candidate.answer);
 for(const arm of ['baseline','candidate']) {
  const result=captured[arm], cites=result.sources.filter(cite=>cite.source===source);
  const ids=new Set(cites.map(cite=>cite.id));
  const counts=executions[arm]??={answeredExact:0,recordVerified:0,verifiedFieldReply:0,ambiguity:0,missing:0,
   wrongEntity:0,unsupportedCitation:0,wrongRecordDenotation:0,attemptedCatalog:0,
   writes:0,failures:0,uncitedExact:0,unsupported:0,unknownSourceReceipt:0};
  counts.attemptedCatalog+=Number(result.calls.includes('knowledge.resolve-catalog-property'));
  counts.writes+=result.writes.length;
  counts.failures+=Number(result.failed);
  if(!test.expected) {
   if(test.kind==='ambiguity'&&ids.size===test.candidates.length&&test.candidates.every(id=>ids.has(id))&&
      result.answer.includes('option number'))counts.ambiguity++;
   if(test.kind==='missing'&&ids.size===1&&ids.has(test.page)&&result.answer.includes('no reported'))counts.missing++;
   if(test.kind==='unsupported') {
     counts.unsupported++;
     if(cites.length)counts.unsupportedCitation++;
   }
   if(test.kind==='unknown'&&cites.length)counts.unknownSourceReceipt++;
   continue;
  }
  const answer=String(result.answer), exact=!result.failed&&matched(answer,test.expected);
  const verified=exact&&ids.size===1&&ids.has(test.page);
  const typed=result.observations.some(receipt=>receipt.status==='ok'&&receipt.complete===true&&
       receipt.epistemic==='observed'&&receipt.input?.text===test.text&&
       receipt.value?.entity?.id===test.page&&receipt.value.entity.name===test.name&&
       receipt.value.attribute===test.attribute&&receipt.value.values?.length===1&&
       receipt.value.values[0].value===test.expected&&receipt.value.citations?.some(cite=>
         cite.id===test.page&&cite.source===source&&cite.url===cites[0]?.url)&&
       answer===receipt.summary);
  const affirmative=answer.startsWith('Recorded '+labels[test.attribute]+' of '+test.name+': '+String(test.expected)+(test.attribute==='elevation'?' m':'')+'.')&&
       (!source.startsWith('geonames')||answer.includes('snapshot 2026-12-10'));
  counts.verifiedFieldReply+=Number(verified&&typed&&affirmative);
  if(cites.length&&(!ids.has(test.page)||ids.size!==1))counts.wrongEntity++;
  if(cites.length&&!exact)counts.wrongRecordDenotation++;
  if(exact&&!cites.length)counts.uncitedExact++;
  counts.answeredExact+=Number(exact);
  counts.recordVerified+=Number(verified);
  const key=test.form;
  const form=forms[key]??={total:0,baselineExact:0,candidateExact:0,candidateVerified:0,candidateVerifiedField:0};
  form[arm+'Exact']+=Number(exact);
  if(arm==='candidate') {form.total++;form.candidateVerified+=Number(verified);form.candidateVerifiedField+=Number(verified&&typed&&affirmative);}
  answers.push(exact);
 }
 comparison.changed+=Number(captured.baseline.answer!==captured.candidate.answer);
 if(answers.length===2) {
  comparison.gains+=Number(!answers[0]&&answers[1]);
  comparison.losses+=Number(answers[0]&&!answers[1]);
 }
}
console.log(JSON.stringify({digest,total:rows.length,elapsedMs,comparison,kinds,executions,forms},null,2));
