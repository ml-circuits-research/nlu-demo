import {execFileSync} from 'node:child_process';
import {createHash} from 'node:crypto';
import {readFile,writeFile} from 'node:fs/promises';
import {fileURLToPath} from 'node:url';
import {parseArgs} from 'node:util';
import {Worker,isMainThread,parentPort,workerData} from 'node:worker_threads';
import {score,normalize} from '../../benchmarks/coqa/score.mjs';

const release = 'bd27214d9f85aa0eec5a656cbe130182955c21bb';
const source = 'https://downloads.cs.stanford.edu/nlp/data/coqa/coqa-dev-v1.0.json';
const datasetSha256 = 'dfa367a9733ce53222918d0231d9b3bedc2b8ee831a2845f62dfc70701f2540a';
const sampleSha256 = '6fd351d06779aa45533fe972d856f2d1515564047bbebd24e534112dfef3791e';
const sha = bytes => createHash('sha256').update(bytes).digest('hex');
const order = row => sha('nlu-demo/coqa/conversation/v1/'+row.id);
const verify = 'knowledge.verify-passage-answer';
const offset = 32, size = 16, turns = 262;
const fragmentText = /^(?:and\s+)?(?:when|where)\s*\?$/iu;

function evidence(event,final,story,id) {
  const observation = final?.observation;
  const answer = observation?.value?.answer;
  const span = citation => citation?.id === id && citation.sourceType === 'user' && citation.text === story &&
    Number.isSafeInteger(citation.start) && Number.isSafeInteger(citation.end) && citation.start >= 0 &&
    citation.end <= story.length && citation.end > citation.start && story.slice(citation.start,citation.end) === answer;
  return Boolean(final?.status === 'solved' && observation.tool === verify && observation.usable === true &&
    observation.epistemic === 'observed' && observation.complete === true && event.answer === answer &&
    observation.value?.citations?.some(span) && event.sources?.some(span));
}

async function worker() {
  globalThis.fetch = async () => {throw Error('The benchmark host uses only local assets');};
  const {createNodePipeline} = await import('../../scripts/node-pipeline.mjs');
  const resources = {readers:new Map()};
  try {
    for (const {sample,story,questions} of workerData) {
      const passageId = 'user-passage:sha256:'+sha(story);
      for (const enabled of sample%2 ? [true,false] : [false,true]) {
        const session = createNodePipeline({resources,readingText:story,contextualPassage:enabled});
        let priorVerified = false;
        try {
          for (const [index,text] of questions.entries()) {
            let event, action, syntax, semantic;
            await session.handleTurn({id:index+1,text,reader:'brainvss',spell:true},message=>{
              if (message.stage === 1) syntax = message;
              if (message.stage === 2) semantic = message;
              if (message.stage === 3) action = message;
              if (typeof message.answer === 'string') event = message;
            });
            if (!event) throw Error('Missing visible host response');
            const trace = action?.detail ? JSON.parse(action.detail) : null;
            const final = Array.isArray(trace) ? trace.at(-1) : null;
            const verified = evidence(event,final,story,passageId);
            const contextual = final?.skill === 'contextual-passage-evidence';
            const contextualAbstention = action?.summary === 'Could not verify the follow-up';
            if (contextual) {
              const calls = final.calls?.map(call=>call.handler).join('/');
              if (!enabled || !verified ||
                  calls !== 'knowledge.search-passages/knowledge.extract-passage-answer/'+verify)
                throw Error('Contextual answer failed the required receipt or call-chain check');
            }
            const surface = index > 0 && fragmentText.test(text.trim());
            const singleton = / · 1 syntax circuit\(s\)$/u.test(syntax?.summary??'');
            const typed = surface && singleton && semantic?.summary === 'No goal returned' &&
              action?.summary !== 'Incomplete reading' &&
              /^@\S+ syntax\.clause form=fragment(?: [^\r\n]+)?\s*$/u.test(syntax?.detail??'');
            parentPort.postMessage({sample,turn:index+1,enabled,answer:event.answer,verified,
              failed:Boolean(event.failed),surface,typed,priorVerified,contextual,contextualAbstention});
            priorVerified = verified;
          }
        } finally {await session.close();}
      }
    }
  } finally {
    await resources.passageQA?.close();
    await resources.spellChecker?.close();
    await resources.factualStore?.close();
    for (const item of resources.readers.values()) await item.close?.();
  }
}

function summarize(rows) {
  const count = rows.length;
  const total = field => rows.reduce((sum,row)=>sum+Number(row[field]),0);
  return {count,exactMatch:100*total('em')/count,f1:100*total('f1')/count,verified:total('verified'),
    failures:total('failed'),surfaceOpportunities:total('surface'),typedOpportunities:total('typed'),
    typedWithPriorReceipt:rows.filter(row=>row.typed && row.priorVerified).length,
    surfaceWithPriorReceipt:rows.filter(row=>row.surface && row.priorVerified).length,
    contextualAttempts:total('contextual')+total('contextualAbstention'),contextualVerified:total('contextual'),
    contextualVerificationAbstentions:total('contextualAbstention'),
    typedWithoutContextualAttempt:rows.filter(row=>row.typed && !row.contextual && !row.contextualAbstention).length};
}
function paired(off,on,subset) {
  const pairs = [...off.entries()].filter(([,row])=>subset(row)).map(([key,row])=>[row,on.get(key)]);
  const change = (field,direction) => pairs.filter(([a,b])=>direction*(b[field]-a[field])>1e-12).length;
  return {disabled:summarize(pairs.map(([row])=>row)),enabled:summarize(pairs.map(([,row])=>row)),
    changedVisibleAnswers:pairs.filter(([a,b])=>a.visibleFingerprint!==b.visibleFingerprint).length,
    changedNormalizedAnswers:pairs.filter(([a,b])=>a.normalizedFingerprint!==b.normalizedFingerprint).length,
    exactGains:change('em',1),exactRegressions:change('em',-1),f1Gains:change('f1',1),f1Regressions:change('f1',-1),
    newlyVerified:pairs.filter(([a,b])=>!a.verified && b.verified).length,
    lostVerification:pairs.filter(([a,b])=>a.verified && !b.verified).length};
}

async function run() {
  const {values} = parseArgs({options:{source:{type:'string'},output:{type:'string'},jobs:{type:'string'}}});
  if (!values.output) throw Error('Use --output <aggregate.json> [--source <local dev.json>] [--jobs 6]');
  const jobs = Number(values.jobs??6);
  if (!Number.isSafeInteger(jobs) || jobs<1 || jobs>8) throw Error('Use one to eight workers');
  const root = fileURLToPath(new URL('../../',import.meta.url));
  const dirty = execFileSync('git',['diff','--name-only',release,'--','docs','scripts/node-pipeline.mjs'],
    {cwd:root,encoding:'utf8'}).trim();
  if (dirty) throw Error('Host and assets differ from the preregistered feature revision');
  const bytes = values.source ? await readFile(values.source) : await fetch(source).then(async response=>{
    if (!response.ok) throw Error('CoQA download failed: '+response.status);
    return Buffer.from(await response.arrayBuffer());
  });
  if (sha(bytes)!==datasetSha256) throw Error('Invalid CoQA development checksum');
  const eligible = JSON.parse(bytes).data.filter(row=>row.story.length>0 && row.story.length<=10000 &&
    row.questions.length>0 && row.questions.every(turn=>turn.input_text.length>0 && turn.input_text.length<=4000));
  const selected = eligible.sort((a,b)=>order(a).localeCompare(order(b))).slice(offset,offset+size);
  if (eligible.length!==500 || selected.reduce((sum,row)=>sum+row.questions.length,0)!==turns ||
      sha(selected.map(row=>row.id).join('\n'))!==sampleSha256) throw Error('Frozen CoQA sample mismatch');
  const inputs = selected.map((row,sample)=>({sample,story:row.story,questions:row.questions.map((turn,index)=>{
    if (turn.turn_id!==index+1) throw Error('Invalid question order');
    return turn.input_text;
  })}));
  const arms = {disabled:new Map(),enabled:new Map()}, started = performance.now();
  await Promise.all(Array.from({length:jobs},(_,job)=>new Promise((accept,reject)=>{
    const runner = new Worker(new URL(import.meta.url),{workerData:inputs.filter((_,index)=>index%jobs===job)});
    runner.on('message',output=>{
      const {sample,turn,enabled,answer,...receipt} = output;
      const row = selected[sample], key = sample+'/'+turn, arm = arms[enabled?'enabled':'disabled'];
      try {
        if (!row?.questions[turn-1] || arm.has(key)) throw Error('Invalid worker turn');
        const references = [row.answers,...Object.values(row.additional_answers)].map(group=>{
          const reference = group[turn-1];
          if (reference?.turn_id!==turn || typeof reference.input_text!=='string') throw Error('Invalid reference order');
          return reference.input_text;
        });
        arm.set(key,{turn,...receipt,...score(answer,references),visibleFingerprint:sha(answer),
          normalizedFingerprint:sha(normalize(answer))});
      } catch (error) {reject(error);}
    });
    runner.once('error',reject);
    runner.once('exit',code=>code===0 ? accept() : reject(Error('Worker exit '+code)));
  })));
  if (Object.values(arms).some(arm=>arm.size!==turns)) throw Error('Incomplete paired CoQA sample');
  const domains = {};
  for (const row of selected) domains[row.source] = (domains[row.source]??0)+1;
  const metrics = predicate => paired(arms.disabled,arms.enabled,predicate);
  const report = {release,node:process.version,jobs,source,offset,conversations:size,datasetSha256,sampleSha256,domains,
    hostManifestSha256:sha(await readFile(new URL('../../docs/build/manifest.mjs',import.meta.url))),
    elapsedSeconds:Math.round((performance.now()-started)/100)/10,
    first:metrics(row=>row.turn===1),later:metrics(row=>row.turn>1),all:metrics(()=>true)};
  const rendered = JSON.stringify(report,null,2)+'\n';
  await writeFile(values.output,rendered);
  process.stdout.write(rendered);
}

if (isMainThread) await run();
else await worker();
