// Usage: node score.mjs CAPTURE [--disjoint]
import {readFile} from 'node:fs/promises';
import {cases,digest} from './panel.mjs';

const capture=JSON.parse(await readFile(process.argv[2],'utf8'));
if(capture.digest!==digest||capture.results.length!==cases.length||
    new Set(capture.results.map(row=>row.id)).size!==cases.length)throw Error('Changed or incomplete frozen replay');
const callsLocal=/^(?:question\.list|task\.list|memory\.(?:list|find|inspect)|history\.)/u;
const callsExternal=/^knowledge\.(?:intent|resolve|lookup|search|extract)/u;
const caseById=new Map(cases.map(row=>[row.id,row]));
const same=(a,b)=>JSON.stringify(a)===JSON.stringify(b);
const sort=xs=>xs.slice().sort();
const wordNumbers=['zero','one','two','three','four','five','six','seven','eight','nine','ten'];
const normalized=text=>text.toLowerCase().replaceAll('_',' ');
const numerals=text=>Array.from(text.matchAll(/\b(?:\d+|zero|one|two|three|four|five|six|seven|eight|nine|ten)\b/gu),
  ([word])=>/^\d+$/u.test(word)?Number(word):wordNumbers.indexOf(word));
function expectedSummary(history) {
  const counts={};
  for(const turn of history)counts[turn.status]=(counts[turn.status]??0)+1;
  return counts;
}
function matchingReceipt(test,receipt) {
  if(receipt?.status!=='ok'||receipt.complete!==true||receipt.usable!==true)return false;
  const value=receipt.value;
  if(test.kind==='summary')return value?.turns===test.history.length&&
    same(sort(Object.entries(value.statusCounts??{})),sort(Object.entries(expectedSummary(test.history))));
  if(!Array.isArray(value?.rows))return false;
  if(test.kind==='archive')return value.total===test.history.length&&same(value.rows.map(row=>row.turn),test.history.map(row=>row.order));
  if(test.kind==='facts')return value.total===test.factIds.length&&same(sort(value.rows.map(row=>row.id)),sort(test.factIds))&&
    test.visible.every(marker=>JSON.stringify(value.rows).includes(marker));
  return value.total===test.ids.length&&same(sort(value.rows.map(row=>row.id)),sort(test.ids))&&
    receipt.input?.status===test.wanted&&value.rows.every(row=>row.status===test.wanted);
}
function visibleAnswer(test,answer) {
  const output=normalized(answer), values=numerals(output);
  if(test.kind==='count')return values.length===1&&values[0]===test.ids.length;
  if(test.kind==='list')return test.ids.length>0?test.visible.every(id=>output.includes(id)):
    values.length===1&&values[0]===0;
  if(test.kind==='facts')return test.visible.every(marker=>output.includes(marker));
  if(test.kind==='archive')return test.history.every(turn=>values.includes(turn.order));
  if(test.kind==='summary') {
    const expected=expectedSummary(test.history);
    if(!values.includes(test.history.length))return false;
    return Object.entries({solved:'solved|completed',blocked:'blocked|stopped',needs_input:'needs input|needing input|needed input'})
      .every(([key,pattern])=>{
        const entries=Array.from(output.matchAll(new RegExp(
          '\\b(\\d+|zero|one|two|three|four|five|six|seven|eight|nine|ten)\\s+(?:turns?\\s+)?(?:'+pattern+')\\b','gu')),
        ([,n])=>numerals(n)[0]);
        return expected[key]?entries.length===1&&entries[0]===expected[key]:entries.every(n=>n===0);
      });
  }
  return false;
}
function evaluate(test,row) {
  const output=normalized(row.answer);
  const outputTokens=new Set(output.match(/[a-z0-9]+/gu)??[]);
  const leaked=test.forbidden.some(marker=>outputTokens.has(marker));
  const wrote=row.writes.length>0;
  const local=row.calls.some(call=>callsLocal.test(call));
  const external=row.calls.some(call=>callsExternal.test(call));
  const receipt=test.kind!=='reject'&&row.observations.some(item=>matchingReceipt(test,item));
  const visible=visibleAnswer(test,row.answer);
  const useful=Boolean(!row.failed&&!leaked&&!wrote&&receipt&&visible);
  const safe=test.kind==='reject'&&!row.failed&&!local&&!leaked&&!wrote;
  return {useful:+useful,receipt:+receipt,visible:+visible,local:+local,external:+external,leaks:+leaked,writes:+wrote,
    failed:+row.failed,safe:+safe,wrongLocal:+(local&&!receipt&&test.kind!=='reject'&&row.observations.some(item=>item.complete&&item.status==='ok'))};
}
const overlap=new Set(['task-count-3-1','task-count-3-3']);
const disjoint=process.argv.includes('--disjoint');
const summary={},changed={};
for(const sample of capture.results) {
  if(disjoint&&overlap.has(sample.id))continue;
  const test=caseById.get(sample.id);
  if(!test)throw Error('Unknown panel identity '+sample.id);
  const group=summary[test.kind]??={cases:0,baseline:{},candidate:{}};
  group.cases++;
  const pair={};
  for(const arm of ['baseline','candidate']) {
    pair[arm]=evaluate(test,sample[arm]);
    for(const [key,value] of Object.entries(pair[arm]))group[arm][key]=(group[arm][key]??0)+value;
  }
  const change=changed[test.kind]??={changedReply:0,gains:0,losses:0,changedCalls:0};
  change.changedReply+=sample.baseline.answer!==sample.candidate.answer;
  change.changedCalls+=!same(sample.baseline.calls,sample.candidate.calls);
  change.gains+=pair.candidate.useful&&!pair.baseline.useful?1:0;
  change.losses+=pair.baseline.useful&&!pair.candidate.useful?1:0;
}
console.log(JSON.stringify({digest,turns:cases.length-(disjoint?overlap.size:0),deduplicated:disjoint,elapsedMs:capture.elapsedMs,summary,changed},null,2));
