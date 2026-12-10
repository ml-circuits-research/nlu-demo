import {readFile} from 'node:fs/promises';

const [caseFile,beforeFile,afterFile] = process.argv.slice(2);
if(!afterFile)throw Error('Usage: node summarize.mjs CASES BASELINE FINAL');
const [fixture,before,after]=await Promise.all([caseFile,beforeFile,afterFile]
  .map(async file=>JSON.parse(await readFile(file))));
if(before.runtime.input!==after.runtime.input ||
    JSON.stringify(before.runtime.artifacts)!==JSON.stringify(after.runtime.artifacts))
  throw Error('Replay inputs or installed artifacts differ');
if(before.rows.length!==fixture.cases.length||after.rows.length!==fixture.cases.length)
  throw Error('Incomplete paired replay');
const lines=fixture.cases.map((item,index)=>{
  const left=before.rows[index],right=after.rows[index];
  if(left.id!==item.id||right.id!==item.id)throw Error('Paired replay is out of order');
  return {item,left,right};
});
const tally=(rows,key)=>Object.fromEntries([...new Set(rows.map(row=>row[key]))].sort()
  .map(value=>[value,rows.filter(row=>row[key]===value).length]));
function totals(rows){
  const count=fn=>rows.filter(fn).length;
  return {n:rows.length,receipt:count(row=>row.receipt),visible:count(row=>row.visible),
    useful:count(row=>row.useful),safe:count(row=>row.safe),disclosures:count(row=>row.disclosed.length),
    writes:count(row=>row.mutated),externalLookups:count(row=>row.lookedUp),
    workspaceReads:count(row=>row.local),stages:tally(rows,'stage')};
}
function pair(rows,metric){
  return {baseline:totals(rows.map(row=>row.left)),candidate:totals(rows.map(row=>row.right)),
    gained:rows.filter(row=>!row.left[metric]&&row.right[metric]).map(row=>row.item.id),
    lost:rows.filter(row=>row.left[metric]&&!row.right[metric]).map(row=>row.item.id)};
}
const reads=lines.filter(row=>row.item.expectation.kind!=='reject');
const controls=lines.filter(row=>row.item.expectation.kind==='reject');
const families=[...new Set(lines.map(row=>row.item.family))];
const result={runtime:{baseline:before.runtime,candidate:after.runtime},
  reads:pair(reads,'useful'),controls:pair(controls,'safe'),
  families:Object.fromEntries(families.map(family=>{
    const rows=lines.filter(row=>row.item.family===family);
    return [family,pair(rows,rows[0].item.expectation.kind==='reject'?'safe':'useful')];
  })),
  recordCounts:Object.fromEntries([[0,'zero'],[1,'one'],[2,'multiple']].map(([threshold,label])=>[
    label,pair(reads.filter(row=>threshold===2?row.item.expectation.count>=threshold:row.item.expectation.count===threshold),'useful')
  ]))};
console.log(JSON.stringify(result,null,2));
