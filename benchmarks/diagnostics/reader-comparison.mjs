import {readFile, readdir, writeFile} from 'node:fs/promises';
import {createHash} from 'node:crypto';
import {resolve} from 'node:path';
import {fileURLToPath, pathToFileURL} from 'node:url';

const demo = fileURLToPath(new URL('../../', import.meta.url));
const [syntaxCheckout, datasetCheckout, cold] = process.argv.slice(2);
if (!syntaxCheckout || !datasetCheckout || cold && !['rvss', 'brainvss'].includes(cold))
  throw Error('Usage: reader-comparison.mjs SOPLANG_NLU WEBMEET_DATASET [rvss|brainvss]');
const src = resolve(syntaxCheckout);
const data = resolve(datasetCheckout);
const url = (path) => pathToFileURL(resolve(path)).href;
const digest = (value) => createHash('sha256').update(value).digest('hex');
const pick = (rows, count) => rows.map((row) => ({row, key: digest('paired-2026-12-10-v1\n' + row.id)}))
  .sort((a,b) => a.key.localeCompare(b.key)).slice(0,count).map(({row}) => row);
const words = (value) => value.trim().split(/\s+/u).length;
const ms = (values) => {
  const sorted = [...values].sort((a,b) => a-b);
  return {n:sorted.length, median:sorted[Math.floor(sorted.length/2)],
    p90:sorted[Math.ceil(sorted.length*0.9)-1], mean:values.reduce((a,b)=>a+b,0)/values.length};
};
const {createNodePipeline} = await import(url(demo + '/scripts/node-pipeline.mjs'));
const install = createNodePipeline();
await install.close();
const importStart = performance.now();
const nlu = await import(url(demo + '/docs/build/nlu/soplang-nlu.mjs'));
const sharedImport = performance.now() - importStart;
const keys = ['rvss','brainvss'];
const probes = [
  'What color was the door behind the library?',
  'Move the second chair back to the porch.',
  'Did Alice leave the small bag beside the bench yesterday?'
];
if (keys.includes(cold)) {
  const openAt = performance.now();
  const reader = await nlu.createReader({strategy:nlu[cold],readings:3});
  const readerOpen = performance.now() - openAt;
  try {
    const firstAt = performance.now();
    await reader.propose(probes[0]);
    const firstSyntax = performance.now() - firstAt;
    const session = await nlu.createGoalSession({strategy:nlu.goalRules,reader});
    const goalAt = performance.now();
    await session.send({role:'request',text:probes[1]});
    const firstGoal = performance.now()-goalAt;
    await session.close();
    console.log(JSON.stringify({reader:cold,sharedImport,readerOpen,firstSyntax,firstGoal}));
  } finally { await reader.close(); }
  process.exit(0);
}

const {readCsv} = await import(url(src + '/tests/benchmark/syntax/lib.mjs'));
const {loadGold,score} = await import(url(src + '/tests/benchmark/semantic-goal/gold-metrics.mjs'));
const pools = [['banking77',6],['taskmaster-1',6],['smcalflow',5],['nvbench',5]];
const syntax = [];
const seen = new Set();
for (const [source,n] of pools) {
  const dir = data + '/syntax/eval/nlu/' + source;
  const csv = (await readdir(dir)).filter((file)=>file.endsWith('.csv')).sort();
  const rows = [];
  for (const file of csv) {
    const [columns,...lines] = readCsv(await readFile(dir + '/' + file, 'utf8'));
    for (const [i,line] of lines.entries()) {
      const get = (name) => line[columns.indexOf(name)]?.trim() ?? '';
      const text = get('text');
      const labels = ['','2','3'].filter((s)=>get('accepted_by'+s)&&get('sop'+s)).map((s)=>get('sop'+s));
      if (!labels.length || !text || words(text)<3 || words(text)>21 || seen.has(text)) continue;
      const cores = labels.map((sop)=>nlu.coreOf(text,sop)).filter(Boolean);
      if (!cores.length) continue;
      rows.push({id:source + '/' + file + ':'+(i+2),text,cores});
      seen.add(text);
    }
  }
  const chosen = pick(rows,n);
  if(chosen.length!==n)throw Error('Not enough independently accepted labels in '+source);
  syntax.push(...chosen);
}
const gold = loadGold(data + '/semantic-goal/eval/gold/rows.csv');
const goals = [
  ...pick(gold.filter((r)=>r.kind==='short'&&words(r.input)<=10),16),
  ...pick(gold.filter((r)=>r.kind==='short'&&words(r.input)>=11&&words(r.input)<=24),16),
  ...pick(gold.filter((r)=>r.kind==='context'&&words(r.input)<=24&&words(r.context)<=50),12)
];
console.error('Fixed samples',syntax.length, goals.length, digest(JSON.stringify(syntax.map(r=>r.id))),
  digest(JSON.stringify(goals.map(r=>r.id))));
const readers = Object.fromEntries(await Promise.all(keys.map(async (key) =>
  [key,await nlu.createReader({strategy:nlu[key],readings:3})])));
const out = Object.fromEntries(keys.map(key=>[key,{syntax:[],goals:[]}]));
try {
  for (const key of keys) for (const text of probes) {
    await readers[key].propose(text);
    await nlu.goalsOf({input:text,strategy:nlu.goalRules,reader:readers[key]});
  }
  for (const [i,row] of syntax.entries()) {
    for(const key of i%2 ? [...keys].reverse() : keys) {
      const start = performance.now();
      const reading = await readers[key].propose(row.text);
      const elapsed = performance.now()-start;
      const candidates = reading.candidates.map(({sop})=>nlu.coreOf(row.text,sop));
      out[key].syntax.push({id:row.id,elapsed,top:row.cores.includes(candidates[0]),any:candidates.some((c)=>row.cores.includes(c)),available:candidates.length>0});
    }
  }
  for (const [i,row] of goals.entries()) {
    for(const key of i%2 ? keys : [...keys].reverse()) {
      const start = performance.now();
      const read = await nlu.goalsOf({context:row.context,input:row.input,strategy:nlu.goalRules,reader:readers[key]});
      const elapsed = performance.now()-start;
      out[key].goals.push({id:row.id,kind:row.kind,elapsed,goals:read.goals.map(g=>g.sop),error:Boolean(read.error)});
    }
  }
} finally { await Promise.all(keys.map((key)=>readers[key].close())); }
const reports = {};
for (const key of keys) {
  const row = out[key], prediction = new Map(row.goals.map(({id,goals})=>[id,goals]));
  // Each arm requires fresh row objects: its upstream overlap cache is keyed by row.
  const goalReport = score(structuredClone(goals),r=>prediction.get(r.id));
  out[key].judged = new Map(goalReport.perTurn.map(({id, exact, matched}) => [id, {exact, matched}]));
  reports[key] = {syntax:{n:row.syntax.length,top:row.syntax.filter(r=>r.top).length,any:row.syntax.filter(r=>r.any).length,
    available:row.syntax.filter(r=>r.available).length,wall:ms(row.syntax.map(r=>r.elapsed))},
    goal:{...goalReport.all,byKind:Object.fromEntries(Object.entries(goalReport.byKind).map(([k,v])=>[k,{n:v.turns,exact:v.exact,frameRoles:v.frameRoles}])),
      errors:row.goals.filter(r=>r.error).length,wall:ms(row.goals.map(r=>r.elapsed)),
      walls:Object.fromEntries(['short','context'].map(k=>[k,ms(row.goals.filter(r=>r.kind===k).map(r=>r.elapsed))]))}};
}
const pairedSpeed = {};
for (const stage of ['syntax','goals']) {
  const paired = out.rvss[stage].map((x,i)=>out.brainvss[stage][i].elapsed/x.elapsed);
  pairedSpeed[stage] = ms(paired);
}
await writeFile(resolve('reader-results.json'),JSON.stringify({reports,pairedSpeed,
  selected:{syntax:syntax.map(r=>r.id),goals:goals.map(r=>r.id)},
  observations:Object.fromEntries(keys.map(k=>[k,{
    syntax:out[k].syntax,goals:out[k].goals.map(({goals,...r})=>({...r,count:goals.length,...out[k].judged.get(r.id)}))
  }]))},null,2));
if (process.env.READER_PAIR_PRIVATE_DETAILS)
  await writeFile(resolve(process.env.READER_PAIR_PRIVATE_DETAILS), JSON.stringify({
    gold: goals, predictions: Object.fromEntries(keys.map(k=>[k,out[k].goals]))
  }, null, 2));
console.log(JSON.stringify({reports,pairedSpeed},null,2));
