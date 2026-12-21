import {execFileSync} from 'node:child_process';
import {createHash} from 'node:crypto';
import {readFile, writeFile} from 'node:fs/promises';
import {resolve} from 'node:path';
import {pathToFileURL} from 'node:url';
import {parseArgs} from 'node:util';
import {Worker, isMainThread, parentPort, workerData} from 'node:worker_threads';
import {normalize, score} from '../score.mjs';

const release = '56b87f1864360bdb6e5adf5cac34cc4b322e556d';
const datasetSha256 = 'dfa367a9733ce53222918d0231d9b3bedc2b8ee831a2845f62dfc70701f2540a';
const panels = [
  {name: 'primary', offset: 0, turns: 246, hash: 'a01f7b6112f472aab1aadffd86eda9e90f7f94dcb9f9c7a52d442e983df949dc'},
  {name: 'reserve', offset: 16, turns: 254, hash: 'd43feeeac722e86c66ce58bd0a0947451efcd2a2b30780e76fdf77ab6ac1d93e'}
];
const sha = input => createHash('sha256').update(input).digest('hex');
const sourceUrl = 'https://downloads.cs.stanford.edu/nlp/data/coqa/coqa-dev-v1.0.json';

function historyQuery(row, index) {
  const question = row.questions[index].input_text;
  let suffix = '';
  const clean = text => text.trim().replace(/\s+/gu, ' ');
  for (let at = index - 1; at >= Math.max(0, index - 2); at--) {
    const entry = '\nEarlier question: ' + clean(row.questions[at].input_text) +
      '\nEarlier answer: ' + clean(row.answers[at].input_text);
    if (question.length + entry.length + suffix.length > 256) break;
    suffix = entry + suffix;
  }
  return question + suffix;
}

function references(row, index) {
  return [row.answers, ...Object.values(row.additional_answers)].map(group => {
    const answer = group[index];
    if (answer?.turn_id !== index + 1 || typeof answer.input_text !== 'string') throw Error('Unexpected CoQA reference order');
    return answer.input_text;
  });
}

function labelOf(references, story) {
  if (['yes', 'no'].includes(normalize(references[0]))) return 'yesNo';
  const source = ' ' + normalize(story) + ' ';
  return references.map(normalize).some(answer => answer && source.includes(' ' + answer + ' ')) ? 'extractable' : 'other';
}

async function readerWork(host, items) {
  const asset = name => resolve(host, 'docs/build/agent', name);
  const {openPassageQA} = await import(pathToFileURL(asset('passage-qa.mjs')));
  const reader = await openPassageQA({assets: await readFile(asset('passage-qa-assets.zip'))});
  try {
    for (const {sample, story, questions, contextual} of items) {
      const passage = {id:'user-passage:sha256:' + sha(story), source:'User-supplied passage', text:story};
      async function extract(question) {
        const result = await reader.answer({question, passages:[passage]});
        if (result.status !== 'answered') return {answer:'', state:result.reason ?? result.status};
        const proof = result.evidence;
        if (proof?.passageId !== passage.id || !Number.isSafeInteger(proof.start) || !Number.isSafeInteger(proof.end) ||
            proof.start < 0 || proof.end <= proof.start || proof.end > story.length ||
            story.slice(proof.start,proof.end) !== result.answer) throw Error('Reader returned a span outside the original story');
        return {answer:result.answer, state:'answered'};
      }
      for (const [turn, question] of questions.entries()) {
        const direct = await extract(question);
        const historyIncluded = contextual[turn] !== question;
        const teacher = historyIncluded ? await extract(contextual[turn]) : direct;
        parentPort.postMessage({sample, turn, direct, teacher, historyIncluded});
      }
    }
  } finally { await reader.close(); }
}

async function liveWork(host, items) {
  const {createNodePipeline} = await import(pathToFileURL(resolve(host, 'scripts/node-pipeline.mjs')));
  const resources = {readers:new Map()};
  try {
    for (const {sample, story, questions} of items) {
      const session = createNodePipeline({resources, readingText:story});
      try {
        for (const [turn, text] of questions.entries()) {
          let reply;
          await session.handleTurn({id:turn+1, text, reader:'brainvss', spell:true}, event => {
            if (typeof event.answer === 'string') reply = event;
          });
          parentPort.postMessage({sample,turn,live:{answer:reply?.answer ?? '',
            state:reply?.failed ? 'failed' : reply?.answer ? 'displayed' : 'empty'}});
        }
      } finally { await session.close(); }
    }
  } finally {
    await resources.passageQA?.close();
    await resources.spellChecker?.close();
    await resources.factualStore?.close();
    for (const reader of resources.readers.values()) await reader.close?.();
  }
}

function summarize(rows, mode) {
  const measures = rows.map(row => row[mode]);
  const mean = key => measures.reduce((sum,row) => sum+row[key],0)*100/measures.length;
  const states = {};
  for (const {state} of measures) states[state] = (states[state] ?? 0)+1;
  return {turns:measures.length,exactMatch:mean('em'),f1:mean('f1'),states};
}

async function main() {
  const {values} = parseArgs({options:{
    host:{type:'string'},source:{type:'string'},output:{type:'string'},jobs:{type:'string'},
    'reader-only':{type:'boolean'},
  }});
  if (!values.host) throw Error('Usage: node run.mjs --host <pinned checkout> [--source path] [--output path] [--jobs 4] [--reader-only]');
  const host = resolve(values.host), jobs = Number(values.jobs ?? 4);
  if (!Number.isInteger(jobs) || jobs < 2 || jobs > 4) throw Error('Use 2–4 workers for this diagnostic');
  const git = args => execFileSync('git',['-C',host,...args],{encoding:'utf8'}).trim();
  if (git(['rev-parse','HEAD']) !== release || git(['status','--porcelain','--','docs','scripts/node-pipeline.mjs'])) {
    throw Error('Expected the clean pinned CoQA host release');
  }
  const bytes = values.source ? await readFile(values.source) : await fetch(sourceUrl).then(async response => {
    if (!response.ok) throw Error('CoQA download failed ' + response.status);
    return Buffer.from(await response.arrayBuffer());
  });
  if (sha(bytes) !== datasetSha256) throw Error('Unexpected CoQA dataset digest');
  const rowOrder = row => sha('nlu-demo/coqa/conversation/v1/' + row.id);
  const eligible = JSON.parse(bytes).data.filter(row => row.story.length > 0 && row.story.length <= 10_000 &&
    row.questions.length > 0 && row.questions.every(turn => turn.input_text.length > 0 && turn.input_text.length <= 4_000))
    .sort((a,b) => rowOrder(a).localeCompare(rowOrder(b)));
  if (eligible.length !== 500) throw Error('Unexpected CoQA eligible population');
  const selected = panels.flatMap(panel => {
    const rows = eligible.slice(panel.offset,panel.offset+16);
    if (sha(rows.map(row => row.id).join('\n')) !== panel.hash ||
        rows.reduce((sum,row) => sum+row.questions.length,0) !== panel.turns) throw Error('Frozen CoQA panel mismatch');
    return rows.map(row => ({...row,panel:panel.name}));
  });
  const payload = selected.map((row,sample) => ({sample,story:row.story,questions:row.questions.map((turn,index) => {
    if (turn.turn_id !== index+1) throw Error('Unexpected CoQA question order');
    return turn.input_text;
  })}));
  const observations = new Map(), started = performance.now();
  async function run(mode, items) {
    await Promise.all(Array.from({length:jobs}, (_, index) => new Promise((ok, fail) => {
      const worker = new Worker(new URL(import.meta.url), {
        workerData:{mode,host,items:items.filter((_, i) => i % jobs === index)}
      });
      worker.on('message', output => {
        const {sample,turn} = output, row = selected[sample], key = sample + '/' + turn;
        const gold = references(row,turn);
        const entry = observations.get(key) ?? {panel:row.panel,turn,label:labelOf(gold,row.story),historyIncluded:false};
        const modes = mode === 'live' ? ['live'] : ['direct','teacher'];
        if (modes.some(name => entry[name])) { fail(Error('Duplicate diagnostic outcome')); return; }
        for (const name of modes) {
          const {answer,state} = output[name];
          entry[name] = {...score(answer,gold),state};
        }
        if (mode !== 'live') entry.historyIncluded = output.historyIncluded;
        observations.set(key,entry);
      });
      worker.once('error',fail);
      worker.once('exit',code => code === 0 ? ok() : fail(Error('Diagnostic worker exit ' + code)));
    })));
  }
  async function report(includeLive) {
    const rows = [...observations.entries()].sort(([a],[b]) => a.localeCompare(b)).map(([,row]) => row);
    if (rows.length !== 500 || rows.some(row => !row.direct || !row.teacher || includeLive && !row.live)) {
      throw Error('Incomplete diagnostic outcomes');
    }
    const modes = includeLive ? ['live','direct','teacher'] : ['direct','teacher'];
    const labels = ['yesNo','extractable','other'];
    const summarizePanel = part => ({
      historyIncluded:part.filter(row=>row.historyIncluded).length,
      referenceTypes:Object.fromEntries(labels.map(label=>[label,part.filter(row=>row.label === label).length])),
      scores:Object.fromEntries(modes.map(mode => [mode,Object.fromEntries([
        ['all',part],['first',part.filter(row=>row.turn === 0)],['later',part.filter(row=>row.turn > 0)],
      ].map(([name, subset])=>[name,summarize(subset,mode)]))])),
      ...(includeLive && {liveByLabel:Object.fromEntries(labels.map(label=>[
        label,summarize(part.filter(row=>row.label === label),'live'),
      ]))}),
    });
    return JSON.stringify({release,node:process.version,jobs,datasetSha256,
      archiveSha256:sha(await readFile(resolve(host,'docs/build/agent/passage-qa-assets.zip'))),
      elapsedSeconds:Math.round((performance.now()-started)/100)/10,
      panels:Object.fromEntries(panels.map(panel=>[panel.name,summarizePanel(rows.filter(row=>row.panel === panel.name))])),
      combined:summarizePanel(rows)},null,2) + '\n';
  }
  await run('reader',payload.map(item => ({
    ...item,contextual:item.questions.map((_, i) => historyQuery(selected[item.sample],i)),
  })));
  const readers = await report(false);
  if (values.output) await writeFile(values.output,readers);
  if (values['reader-only']) {
    process.stdout.write(readers);
    return;
  }
  console.error('Completed direct and teacher-forced reading');
  await run('live',payload);
  const output = await report(true);
  if (values.output) await writeFile(values.output,output);
  process.stdout.write(output);
}

if (isMainThread) await main();
else {
  globalThis.fetch = async () => { throw Error('Diagnostic inference uses only local release assets'); };
  const {mode,host,items} = workerData;
  await (mode === 'reader' ? readerWork : liveWork)(host,items);
}
