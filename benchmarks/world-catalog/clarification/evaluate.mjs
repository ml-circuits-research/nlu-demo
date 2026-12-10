import {createHash} from 'node:crypto';
import {readFileSync, readdirSync} from 'node:fs';
import {gunzipSync} from 'node:zlib';
import {resolve} from 'node:path';
import {pathToFileURL} from 'node:url';
import {parseArgs} from 'node:util';
import {conversationToolDefinitions} from '../../../docs/build/agent/tools.mjs';

const {values} = parseArgs({options:{pipeline:{type:'string'},reader:{type:'string',default:'rvss'}}});
const {createNodePipeline} = await import(values.pipeline ? pathToFileURL(resolve(values.pipeline)) :
  new URL('../../../scripts/node-pipeline.mjs', import.meta.url));
const root = new URL('../../../docs/build/agent/world-catalog/', import.meta.url);
const read = f => JSON.parse(gunzipSync(readFileSync(new URL(f,root))));
const meta = read('manifest.json.gz');
const groups = new Map();
for (const file of readdirSync(root).filter(f => /^facts-\d+\.json\.gz$/u.test(f))) {
  for (const [id,type,entity,identity,slots] of read(file)) {
    if (!/^[a-z]+(?: [a-z]+){0,2}$/u.test(entity)) continue;
    for (const [slot,assertions] of Object.entries(slots)) {
      if (!/^[a-z]+$/u.test(slot) || assertions.length !== 1) continue;
      const [[answers,source,line]] = assertions;
      if (answers.length !== 1 || !['string','number'].includes(typeof answers[0])) continue;
      const key = entity + '/' + slot, rows = groups.get(key) ?? [];
      rows.push({id,type,entity,identity:Object.fromEntries(identity),slot,value:String(answers[0]),
        source:meta.sources[source].path+'#L'+line,world:meta.types[type].world});
      groups.set(key,rows);
    }
  }
}

function terms(row) {
  return [row.type.split('.').at(-1), ...Object.values(row.identity)].map(v=>String(v).replaceAll('_',' '));
}
const byWorld = new Map();
const seenGroups = new Set();
const candidates = [];
for (const [group,rows] of groups) {
  if (new Set(rows.map(r=>r.id)).size < 2 || new Set(rows.map(r=>r.value)).size < 2) continue;
  for (const row of rows) {
    const answer = terms(row).find(t => t !== row.entity && rows.filter(r=>terms(r).includes(t)).length === 1);
    if (!answer) continue;
    const rank = createHash('sha256').update(['catalog-choice-transfer-1',row.id,row.slot].join('\n')).digest('hex');
    candidates.push({...row,group,rank,answer});
  }
}
for (const row of candidates.sort((a,b)=>a.rank.localeCompare(b.rank))) {
  if (byWorld.has(row.world) || seenGroups.has(row.group)) continue;
  byWorld.set(row.world,row);
  seenGroups.add(row.group);
  if (byWorld.size === 20) break;
}
const resources = {readers:new Map()}, records=[];
const writes = new Set(conversationToolDefinitions.filter(t=>t.kind==='write').map(t=>t.name));
const tokens = s => String(s).normalize('NFKC').toLowerCase().match(/[\p{L}\p{N}]+/gu) ?? [];
const contains = (s,value) => {
  const result=tokens(s), expected=tokens(value);
  return expected.length>0 && result.some((_,i)=>expected.every((t,j)=>result[i+j]===t));
};
for (const row of byWorld.values()) {
  const session = createNodePipeline({resources}), replies=[];
  let unexpectedWrites=0, failed=false;
  try {
    for (const [i,text] of ['What is the '+row.slot+' of '+row.entity+'?',row.answer].entries()) {
      await session.handleTurn({id:i+1,text,reader:values.reader,spell:false},event=>{
        if (event.stage===3 && event.detail) {
          let trace;
          try { trace=JSON.parse(event.detail); } catch {return;}
          for (const step of Array.isArray(trace)?trace:trace?.previous??[])
            for (const call of step.calls??[]) if(writes.has(call.handler)) unexpectedWrites++;
        }
        if ('answer' in event) {replies.push({answer:event.answer,citations:(event.sources??[]).map(s=>s.url)});failed ||= Boolean(event.failed);}
      });
    }
  } finally {await session.close();}
  const [first,second]=replies;
  const asked = first.answer.includes('?') && /(?:which|choose|select|mean|clarify)\b/iu.test(first.answer);
  const cited = second.citations.some(url=>url.endsWith(row.source));
  const matched = contains(second.answer,row.value);
  records.push({...row,asked,cited,matched,success:asked&&cited&&matched,unexpectedWrites,failed,replies});
}
await resources.factualStore?.close?.();
for (const reader of resources.readers.values()) await reader.close?.();
console.log(JSON.stringify({reader:values.reader,groups:records.length,successful:records.filter(r=>r.success).length,
  asked:records.filter(r=>r.asked).length,wrongCitations:records.filter(r=>r.replies[1].citations.length && !r.cited).length,
  unexpectedWrites:records.reduce((n,r)=>n+r.unexpectedWrites,0),runtimeErrors:records.filter(r=>r.failed).length,records},null,2));
