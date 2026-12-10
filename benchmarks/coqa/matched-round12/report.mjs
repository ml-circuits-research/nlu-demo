// Usage: node benchmarks/coqa/matched-round12/report.mjs RUN_DIRECTORY COQA_DEV_JSON
// Requires the three frozen prediction and verdict files, plus ordinary.json and
// default.json for the Node traces. Writes only aggregates and input digests.
import {createHash} from 'node:crypto';
import {readFile} from 'node:fs/promises';
import {join} from 'node:path';
import {normalize,score} from '../score.mjs';

const [directory,corpusPath,...extra]=process.argv.slice(2);
if (!directory||!corpusPath||extra.length) throw Error('Pass the R12 run directory and original CoQA development JSON.');
const sha=value=>createHash('sha256').update(value).digest('hex');
const expectedCorpus='dfa367a9733ce53222918d0231d9b3bedc2b8ee831a2845f62dfc70701f2540a';
const expectedSample='6e288abe4237ecc6624b5f51bbff15466c89f45828becd03b204db04ce453a42';
const labels=['acceptable','partial','plausible_wrong','obviously_wrong','unanswered','uncertain'];
const counts=keys=>Object.fromEntries(keys.map(key=>[key,0]));
const turnKey=(id,turn)=>id+'/'+turn;
const validTurn=turn=>Number.isSafeInteger(turn)&&turn>0;
const digests={};
async function read(path,label) {
  const raw=await readFile(path);
  if(label) digests[label]=sha(raw);
  return JSON.parse(raw);
}
function assert(condition,message) {
  if(!condition) throw Error(message);
}
const {rounds}=await read(new URL('../rounds.json',import.meta.url));
const cohort=rounds.find(row=>row.round===12);
assert(cohort?.turns===262&&cohort.sampleSha256===expectedSample&&sha(cohort.ids.join('\n'))===expectedSample,
  'R12 registry differs from the frozen panel.');
const corpus=await read(corpusPath,'corpus');
assert(digests.corpus===expectedCorpus,'Unexpected CoQA development corpus digest.');
const documents=new Map(corpus.data.map(row=>[row.id,row]));
const turns=new Map();
for(const id of cohort.ids) {
  const doc=documents.get(id);
  assert(doc&&typeof doc.story==='string'&&Array.isArray(doc.questions),'Frozen dialogue is missing from the corpus.');
  const sourceId='user-passage:sha256:'+sha(doc.story);
  for(const [index,question] of doc.questions.entries()) {
    const turn=index+1;
    const references=[doc.answers,...Object.values(doc.additional_answers??{})].map(rows=>{
      assert(rows?.[index]?.turn_id===turn&&typeof rows[index].input_text==='string','Missing official reference.');
      return rows[index].input_text;
    });
    assert(question.turn_id===turn&&typeof question.input_text==='string','Unexpected corpus turn order.');
    turns.set(turnKey(id,turn),{id,turn,text:question.input_text,story:doc.story,sourceId,references});
  }
}
assert(turns.size===cohort.turns,'Unexpected R12 corpus turn count.');
const orderedKeys=[...turns.keys()];

function indexRows(rows,keyOf,description) {
  assert(Array.isArray(rows)&&rows.length===turns.size,description+' does not contain 262 rows.');
  const byKey=new Map();
  for(const row of rows) {
    const key=keyOf(row);
    assert(turns.has(key)&&!byKey.has(key),description+' has unknown or duplicated turns.');
    byKey.set(key,row);
  }
  return byKey;
}
function convertPrediction(row) {
  return row&&validTurn(row.turn)?turnKey(row.conversation,row.turn):undefined;
}
function validCitation(citation,turn) {
  return citation?.id===turn.sourceId&&Number.isSafeInteger(citation.start)&&Number.isSafeInteger(citation.end)
    &&citation.start>=0&&citation.end>citation.start&&citation.end<=turn.story.length;
}
const sameCitation=(a,b)=>a?.id===b?.id&&a?.start===b?.start&&a?.end===b?.end;
const quoteOf=(citation,turn)=>turn.story.slice(citation.start,citation.end);
const useful=verdict=>verdict==='acceptable'||verdict==='partial';
const mistaken=verdict=>verdict==='plausible_wrong'||verdict==='obviously_wrong';
function inspectCitations(raw,turn) {
  const sources=raw.sources??[], claimed=raw.verified;
  assert(Array.isArray(sources)&&Array.isArray(claimed),'Invalid citation trace fields.');
  const disposition=[];
  for (const citation of sources) {
    if (!validCitation(citation,turn)) {
      disposition.push({kind:citation?.id!==turn.sourceId?'wrongSource':'invalidRange',citation});
      continue;
    }
    const literal=quoteOf(citation,turn);
    if (citation.quote!==undefined ? citation.quote!==literal||!raw.answer.includes(literal) : raw.answer!==literal) {
      disposition.push({kind:'textMismatch',citation});
      continue;
    }
    const observed=raw.traceStatus==='solved'&&
      (raw.traceEvidence===undefined||raw.traceEvidence==='observed')&&
      claimed.some(span=>sameCitation(span,citation))&&raw.answer===literal;
    disposition.push({kind:observed?'verified':citation.quote!==undefined?'attributedQuote':'exactUnverified',citation});
  }
  const rejectedClaims=claimed.filter(span=>!disposition.some(mark=>mark.kind==='verified'&&sameCitation(span,mark.citation)));
  return {disposition,rejectedClaims};
}
function provenance(entries) {
  const kinds=['verified','attributedQuote','exactUnverified','wrongSource','invalidRange','textMismatch'];
  const citations=counts(kinds),turnCounts=counts(kinds);
  let displayingTurns=0,invalidAttributionTurns=0,rejectedVerified=0;
  for (const {inspection} of entries) {
    const {disposition}=inspection;
    displayingTurns+=Number(disposition.length>0);
    for (const {kind} of disposition) citations[kind]++;
    for (const kind of new Set(disposition.map(row=>row.kind))) turnCounts[kind]++;
    invalidAttributionTurns+=Number(disposition.some(row=>['wrongSource','invalidRange','textMismatch'].includes(row.kind)));
    rejectedVerified+=inspection.rejectedClaims.length;
  }
  return {displayingTurns,invalidAttributionTurns,rejectedVerifiedClaims:rejectedVerified,citations,turns:turnCounts};
}
const average=values=>values.reduce((sum,value)=>sum+value,0)/values.length;
const percentage=value=>Number((100*value).toFixed(4));
const milliseconds=value=>Number(value.toFixed(3));
function latency(entries) {
  const values=entries.map(({raw})=>raw.elapsedMs).sort((left,right)=>left-right);
  const quantile=fraction=>values[Math.ceil(fraction*values.length)-1];
  return {turns:values.length,method:'nearest-rank',p50Ms:milliseconds(quantile(.50)),p95Ms:milliseconds(quantile(.95))};
}
function calibration(judge,arm) {
  const batches=Math.ceil(cohort.ids.length/2);
  assert(judge.batches===batches&&Array.isArray(judge.calibration)&&judge.calibration.length===batches,
    arm+' has incomplete controls.');
  const seen=new Set();
  const passed={paraphrase:0,wrongEntity:0,wrongType:0,triples:0};
  for (const row of judge.calibration) {
    assert(Number.isSafeInteger(row.batch)&&row.batch>=1&&row.batch<=batches&&!seen.has(row.batch),
      arm+' has mismatched control batch IDs.');
    assert(['paraphrase','wrongEntity','wrongType'].every(key=>labels.includes(row[key])),arm+' has invalid control labels.');
    seen.add(row.batch);
    const paraphrase=row.paraphrase==='acceptable', wrongEntity=row.wrongEntity==='plausible_wrong',
      wrongType=row.wrongType==='obviously_wrong';
    passed.paraphrase+=Number(paraphrase);
    passed.wrongEntity+=Number(wrongEntity);
    passed.wrongType+=Number(wrongType);
    passed.triples+=Number(paraphrase&&wrongEntity&&wrongType);
  }
  return {batches,passed};
}
async function arm(name,node) {
  const predictionPath=node?name+'-predictions.json':'gpt2/predictions.json';
  const [predictions,judge,rows]=await Promise.all([
    read(join(directory,predictionPath),name+'Predictions'),
    read(join(directory,name+'-verdicts.json'),name+'Verdicts'),
    node?read(join(directory,name+'.json'),name+'Trace'):undefined
  ]);
  assert(predictions.datasetSha256===expectedCorpus&&predictions.sampleSha256===expectedSample&&
    judge.sampleSha256===expectedSample&&judge.release===predictions.release&&judge.questions===turns.size&&
    typeof judge.model==='string'&&/^[a-f0-9]{64}$/u.test(judge.rubricSha256),name+' has mismatched judge or corpus metadata.');
  const answers=indexRows(predictions.predictions,convertPrediction,name+' predictions');
  assert(predictions.predictions.every((row,index)=>convertPrediction(row)===orderedKeys[index]),
    name+' predictions do not use the frozen conversation and control order.');
  const grades=indexRows(judge.rows,row=>row?.id,name+' grades');
  const raw=node&&indexRows(rows,row=>row&&validTurn(row.turn)?turnKey(row.id,row.turn):undefined,name+' Node traces');
  const category=counts(labels);
  let aliases=0,disagreements=0;
  const entries=orderedKeys.map(key=>{
    const turn=turns.get(key), answer=answers.get(key).answer, grade=grades.get(key), trace=raw&&raw.get(key);
    assert(typeof answer==='string'&&labels.includes(grade.verdict),name+' has invalid final replies or verdicts.');
    const official=score(answer,turn.references);
    assert(['em','f1'].every(metric=>Number.isFinite(grade.official?.[metric])&&
      Math.abs(grade.official[metric]-official[metric])<1e-10),name+' judge official scores disagree with full replies.');
    const alias=turn.references.some(reference=>normalize(reference)===normalize(answer));
    assert(grade.exactAlias===alias,name+' judge normalization differs from the official scorer.');
    aliases+=Number(alias);
    disagreements+=Number(alias&&grade.verdict!=='acceptable');
    category[grade.verdict]++;
    if(node) assert(trace.key===key&&trace.text===turn.text&&trace.answer===answer&&trace.failed===false&&
      Number.isFinite(trace.elapsedMs)&&trace.elapsedMs>=0,name+' raw trace differs from the graded turn or failed.');
    return {answer,verdict:grade.verdict,official,raw:trace,inspection:node?inspectCitations(trace,turn):null};
  });
  assert(labels.every(label=>judge.totals?.[label]===category[label])&&
    judge.exactAliases===aliases&&judge.referenceDisagreements===disagreements,
    name+' published judge totals disagree with its turn verdicts.');
  return {entries,model:judge.model,rubric:judge.rubricSha256,report:{
    release:predictions.release,counts:category,acceptableOrPartial:category.acceptable+category.partial,
    mistaken:category.plausible_wrong+category.obviously_wrong,
    exactAliases:aliases,referenceDisagreements:disagreements,calibration:calibration(judge,name),
    official:{em:percentage(average(entries.map(row=>row.official.em))),f1:percentage(average(entries.map(row=>row.official.f1)))},
    ...(node&&{latency:latency(entries),provenance:provenance(entries)})
  }};
}
function paired(from,to) {
  const delta={repliesChanged:0,unchangedReplyDifferentVerdict:0,changedReplySameVerdict:0,
    gainedAcceptable:0,lostAcceptable:0,gainedUseful:0,lostUseful:0,newMistaken:0,removedMistaken:0};
  for(const [index,prior] of from.entries.entries()) {
    const next=to.entries[index];
    if (prior.answer===next.answer) {
      delta.unchangedReplyDifferentVerdict+=Number(prior.verdict!==next.verdict);
      continue;
    }
    delta.repliesChanged++;
    delta.changedReplySameVerdict+=Number(prior.verdict===next.verdict);
    delta.gainedAcceptable+=Number(prior.verdict!=='acceptable'&&next.verdict==='acceptable');
    delta.lostAcceptable+=Number(prior.verdict==='acceptable'&&next.verdict!=='acceptable');
    delta.gainedUseful+=Number(!useful(prior.verdict)&&useful(next.verdict));
    delta.lostUseful+=Number(useful(prior.verdict)&&!useful(next.verdict));
    delta.newMistaken+=Number(!mistaken(prior.verdict)&&mistaken(next.verdict));
    delta.removedMistaken+=Number(mistaken(prior.verdict)&&!mistaken(next.verdict));
  }
  return delta;
}
const [ordinary,enabled,gpt2]=await Promise.all([arm('ordinary',true),arm('default',true),arm('gpt2',false)]);
assert([enabled,gpt2].every(other=>other.model===ordinary.model&&other.rubric===ordinary.rubric),
  'The three arms require the same judge and rubric.');
const newEvidence=enabled.entries.map((row,index)=>({
  inspection:{
    disposition:row.inspection.disposition.filter(mark=>!ordinary.entries[index].inspection.disposition
      .some(prior=>sameCitation(prior.citation,mark.citation)&&prior.kind===mark.kind&&prior.citation?.quote===mark.citation?.quote)),
    rejectedClaims:row.inspection.rejectedClaims.filter(claim=>!ordinary.entries[index].inspection.rejectedClaims
      .some(prior=>sameCitation(prior,claim)))
  }
}));
console.log(JSON.stringify({
  panel:{round:12,turns:turns.size,conversations:cohort.ids.length,sha256:expectedSample},
  judge:{model:ordinary.model,rubricSha256:ordinary.rubric},
  inputs:Object.fromEntries(Object.entries(digests).sort(([a],[b])=>a.localeCompare(b))),
  arms:{ordinary:ordinary.report,default:enabled.report,gpt2:gpt2.report},
  pairs:{defaultVersusOrdinary:paired(ordinary,enabled),gpt2VersusOrdinary:paired(ordinary,gpt2),
    gpt2VersusDefault:paired(enabled,gpt2)},
  newlyDisplayedDefaultCitations:provenance(newEvidence)
},null,2));
