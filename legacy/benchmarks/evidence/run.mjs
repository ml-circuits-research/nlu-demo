import {readFile, writeFile} from 'node:fs/promises';
import {fileURLToPath, pathToFileURL} from 'node:url';
import {parseArgs} from 'node:util';
import {loadQuestionIndex} from '../../../goal-to-tool/skills/qa-retrieval/index.mjs';
import {normalizeQuestion} from '../classic/nq-reference.mjs';
import {archiveOracle, indexAliasAvailability, indexQuestions} from './archive.mjs';
import {hash, loadExperiment} from './dataset.mjs';
import {outcomeSummary, sameAnswer, scoreAuthored} from './metrics.mjs';
import {passageResult, scanPassageAvailability, searchPassages} from './passages.mjs';

const {values: opts} = parseArgs({options: {
  train:{type:'string'}, dev:{type:'string'}, output:{type:'string'},
  mode:{type:'string',default:'both'}, suite:{type:'string',default:'all'},
  reader:{type:'string',default:'rvss'}, pipeline:{type:'boolean'},
  'archive-assets':{type:'string'}, 'passage-assets':{type:'string'}, 'extractor-assets':{type:'string'},
  'extractor-module':{type:'string'}, 'search-module':{type:'string'},
}});
if (!['archive','passages','both'].includes(opts.mode)) throw Error('Unknown evaluation mode: ' + opts.mode);
if (!['all','calibration','diagnostic','authored'].includes(opts.suite)) throw Error('Unknown evaluation suite: ' + opts.suite);
if (!['rvss','brainvss'].includes(opts.reader)) throw Error('Unknown syntax reader: ' + opts.reader);
const {frozen, authored, training, calibration, diagnostic, known} = await loadExperiment(opts);
const suites = {calibration,diagnostic};
const cohorts = Object.entries(suites).filter(([name]) => opts.suite === 'all' || opts.suite === name);
const authoredGroups = opts.suite === 'all' || opts.suite === 'authored' ? authored : [];
const maxK = Math.max(...frozen.topK);

const useArchive = opts.mode !== 'passages', usePassages = opts.mode !== 'archive';
const archiveAssets = opts['archive-assets'] ?? new URL('../../docs/build/agent/qa-questions.zip', import.meta.url);
const build = new URL('../../docs/build/agent/', import.meta.url);
const passageAssets = opts['passage-assets'] ?? fileURLToPath(new URL('passage-search/', build));
const searchModule = opts['search-module'] ? pathToFileURL(opts['search-module']) : new URL('tools.mjs', build);
const extractorModule = opts['extractor-module'] ? pathToFileURL(opts['extractor-module']) : new URL('passage-qa.mjs', build);
const archiveBytes = useArchive ? await readFile(archiveAssets) : null;
const lookup = archiveBytes ? await loadQuestionIndex(archiveBytes) : null;
const rank = useArchive ? indexQuestions(training.map(row => row.question), frozen.questionRanker) : null;
const available = useArchive ? indexAliasAvailability(training) : null;
const search = usePassages ? searchPassages(passageAssets,(await import(searchModule)).createPassageSearch) : null;
const corpus = search ? await scanPassageAvailability(passageAssets, cohorts.flatMap(([,rows])=>rows), authoredGroups) : null;
const extractBytes = usePassages && opts['extractor-assets'] ? await readFile(opts['extractor-assets']) : null;
const extractor = extractBytes ? await (await import(extractorModule)).openPassageQA({assets: extractBytes}) : null;
const pipeline = opts.pipeline ? (await import('./pipeline.mjs')).openWorkbench(opts.reader, {rows:training}) : null;
const report = {
  fixtures:frozen.version, source:frozen.source, authoredSha256:frozen.authoredSha256,
  archiveSha256:archiveBytes && hash(archiveBytes), passageCorpus:corpus?.metadata,
  searchModuleSha256:search && hash(await readFile(searchModule)),
  extractorSha256:extractBytes && hash(extractBytes),
  extractorModuleSha256:extractBytes && hash(await readFile(extractorModule)),
  pipeline:opts.pipeline ? {reader:opts.reader,
    buildManifestSha256:hash(await readFile(new URL('../../docs/build/manifest.mjs',import.meta.url))),
    pipelineSha256:hash(Buffer.concat(await Promise.all(['agent.mjs','pipeline.mjs','language.mjs'].map(
      name=>readFile(new URL('../../docs/'+name,import.meta.url))
    ))))} : null, cases:{}, summary:{},
};
const maxRanks = (cases, key) => Object.fromEntries(frozen.topK.map(k => [k,
  cases.filter(outcome => outcome[key] !== null && outcome[key] <= k).length]));

function scoreQuestion(spec, observed, answer) {
  const emitted = ['answered','solved'].includes(observed.status);
  const correct = emitted && sameAnswer(answer, spec.aliases);
  return {status:observed.status, emitted, correct, wrongEmission:emitted&&!correct};
}

try {
  for (const [name, rows] of cohorts) {
    const results = report.cases[name] = [];
    for (const spec of rows) {
      const result = {id:spec.id, exactTrainingQuestion:known.has(normalizeQuestion(spec.question))};
      if (lookup) {
        const stage = lookup.lookup(spec.question);
        const candidates = rank(spec.question,{limit:maxK,leaveExactOut:true});
        result.archive = {
          anyAvailable: available(spec.question,spec.aliases,false),
          available: available(spec.question,spec.aliases,true),
          aliasRank: archiveOracle(candidates,training,spec.aliases),
          candidates:candidates.length,
          lookup:scoreQuestion(spec,stage,stage.answer),
        };
      }
      if (search) {
        const {outcome,...retrieval} = await passageResult(search,extractor,spec,{limit:maxK});
        result.passages = {...retrieval, available:corpus.available.has(spec.id)};
        if (outcome) {
          result.passages.extraction = {...scoreQuestion(spec,outcome,outcome.receipt?.answer),
            verified:Boolean(outcome.receipt), rawExact:sameAnswer(outcome.answer,spec.aliases), reason:outcome.reason};
        }
      }
      if (pipeline) {
        const [turn] = await pipeline.runTurns([spec.question]);
        const verified = turn.receipt?.answer ?? turn.archiveAnswer ?? turn.factAnswer;
        result.pipeline = {...scoreQuestion(spec,turn,verified), tool:turn.tool, verified:Boolean(verified),
          strictExact:['answered','solved'].includes(turn.status)&&sameAnswer(turn.answer,spec.aliases),chain:turn.chain};
      }
      results.push(result);
      if (results.length % 16 === 0) console.error(name+' '+results.length+'/'+rows.length);
    }
    const sum = report.summary[name] = {total:results.length, exactTrainingQuestions:results.filter(r=>r.exactTrainingQuestion).length};
    if (lookup) {
      const cases = results.map(row=>row.archive);
      sum.archive = {aliasAvailableAll:cases.filter(r=>r.anyAvailable).length,
        aliasAvailableLeaveExactOut:cases.filter(r=>r.available).length,
        oracleAliasAtK:maxRanks(cases,'aliasRank'),
        lookup:outcomeSummary(cases.map(r=>r.lookup))};
    }
    if (search) {
      const cases = results.map(row=>row.passages);
      sum.passages = {aliasAvailable:cases.filter(r=>r.available).length,
        oracleAliasAtK:maxRanks(cases,'aliasRank'),
        incomplete:cases.filter(r=>!r.complete).length,
        zeroCandidates:cases.filter(r=>!r.candidates).length};
      if (extractor) sum.passages.extraction = {
        ...outcomeSummary(cases.map(row=>row.extraction)),
        candidateAliasAvailable:cases.filter(r=>r.extractorInputAlias).length,
        rawExact:cases.filter(r=>r.extraction.rawExact).length,
      };
    }
    if (pipeline) sum.pipeline = {...outcomeSummary(results.map(r=>r.pipeline)),
      strictExact:results.filter(r=>r.pipeline.strictExact).length,tools:toolCounts(results),chain:chainCounts(results)};
  }

  if (authoredGroups.length) {
    const results = report.cases.authored = [];
    for (const group of authoredGroups) {
      const actual = pipeline ? await pipeline.runTurns(group.turns.map(turn=>turn.text)) : [];
      for (const [i, spec] of group.turns.entries()) {
        const id = group.id + '/' + spec.id;
        const result = {id, expect:spec.expect};
        if (lookup) {
          const lookupStage = lookup.lookup(spec.text);
          // A historical answer has archive-row provenance but carries no independent scope-checked passage.
          result.archive = {...scoreAuthored(spec,{status:lookupStage.status}),status:lookupStage.status};
        }
        if (search) {
          const {outcome,...retrieval} = await passageResult(search,extractor,spec,{limit:maxK});
          result.passages = {...retrieval, scopeAvailable:spec.titles?.length ? corpus.scopedAvailable.has(id) : null};
          if (outcome) result.passages.extraction = {...scoreAuthored(spec,outcome), status:outcome.status, reason:outcome.reason};
        }
        if (pipeline) {
          const turn = actual[i], scored = scoreAuthored(spec,turn);
          result.pipeline = {...scored,status:turn.status,tool:turn.tool,chain:turn.chain,
            ...(scored.emitted && {answer:turn.answer,sourceTitle:turn.receipt?.citation.title,sourceUrl:turn.receipt?.citation.url})};
        }
        results.push(result);
      }
    }
    const sum = report.summary.authored = {total:results.length,
      byExpectation:Object.fromEntries([...new Set(results.map(r=>r.expect))].map(expect=>[
        expect,results.filter(r=>r.expect===expect).length]))};
    if (lookup) sum.archive = outcomeSummary(results.map(r=>r.archive));
    if (search) {
      const cases = results.map(r=>r.passages);
      sum.passages = {scopeAvailable:cases.filter(r=>r.scopeAvailable===true).length,
        scopeRequired:cases.filter(r=>r.scopeAvailable!==null).length,
        scopedCandidatesAtK:maxRanks(cases,'scopedRank'), incomplete:cases.filter(r=>!r.complete).length};
      if (extractor) sum.passages.extraction = outcomeSummary(cases.map(r=>r.extraction));
    }
    if (pipeline) sum.pipeline = {...outcomeSummary(results.map(r=>r.pipeline)),tools:toolCounts(results),chain:chainCounts(results)};
  }
} finally {
  await Promise.all([extractor?.close(),pipeline?.close()]);
}
if (opts.output) await writeFile(opts.output,JSON.stringify(report,null,2)+'\n');
console.log(JSON.stringify(report.summary,null,2));

function toolCounts(results) {
  const tools = new Map();
  for (const {pipeline: outcome} of results) {
    const key = outcome.tool ?? 'none';
    tools.set(key,(tools.get(key)??0)+1);
  }
  return Object.fromEntries(tools);
}

function chainCounts(results) {
  return Object.fromEntries(['search','extract','verify'].map(step=>[
    step,results.filter(({pipeline:outcome})=>outcome.chain?.[step]).length
  ]));
}
