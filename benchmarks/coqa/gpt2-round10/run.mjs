import {readFile, writeFile, appendFile} from 'node:fs/promises';
import {createHash} from 'node:crypto';
import {resolve} from 'node:path';
import {pathToFileURL} from 'node:url';

const [dataset, demo, base, mode = 'own', predictionOutput = 'predictions.json', jobsArg = '4'] = process.argv.slice(2);
if (!dataset || !demo || !base || !['own', 'reference'].includes(mode) ||
    !/^http:\/\/127\.0\.0\.1:\d+$/u.test(base))
  throw Error('Usage: run.mjs COQA_DEV PINNED_DEMO LOCAL_MODEL_URL [own|reference] [PREDICTIONS] [JOBS]');
const jobs = Number(jobsArg);
if (!Number.isSafeInteger(jobs) || jobs < 1 || jobs > 8) throw Error('Invalid slot count');
const hash = (data) => createHash('sha256').update(data).digest('hex');
const datasetBytes = await readFile(dataset);
const datasetSha256 = hash(datasetBytes);
if (datasetSha256 !== 'dfa367a9733ce53222918d0231d9b3bedc2b8ee831a2845f62dfc70701f2540a')
  throw Error('Changed CoQA development dataset');
const {rounds} = JSON.parse(await readFile(resolve(demo, 'benchmarks/coqa/rounds.json'), 'utf8'));
const selected = rounds.find(({round}) => round === Number(process.env.SOP_COQA_ROUND??10));
if (!selected || hash(selected.ids.join('\n')) !== selected.sampleSha256)
  throw Error('Changed CoQA panel');
const data = new Map(JSON.parse(datasetBytes).data.map((row) => [row.id, row]));
const corpus = selected.ids.map((id) => data.get(id));
if (corpus.length !== selected.ids.length || corpus.reduce((sum, row) => sum + row.questions.length, 0) !== selected.turns)
  throw Error('Unexpected panel size');
const {score} = await import(pathToFileURL(resolve(demo, 'benchmarks/coqa/score.mjs')));
const cap = 48;
const context = 1024;
const started = performance.now();
const predictions = Array(corpus.length);
const progressPath = predictionOutput + '.jsonl';
await writeFile(progressPath, '');
const stats = {trimmedTurns: 0, droppedPairs: 0, empty: 0, capped: 0, maximumPrompt: 0,
  evaluatedPromptTokens: 0, generatedTokens: 0};

async function post(path, body) {
  const response = await fetch(base + path, {
    method: 'POST', headers: {'content-type': 'application/json'},
    body: JSON.stringify(body), signal: AbortSignal.timeout(120_000)
  });
  if (!response.ok) throw Error('GPT-2 request failed: ' + path + ' ' + await response.text());
  return response.json();
}

async function generate(session, index, slot) {
  const history = [], outputs = [];
  for (const [i, question] of session.questions.entries()) {
    if (question.turn_id !== i + 1) throw Error('Invalid conversation turn sequence');
    const turn = question.turn_id;
    const current = 'Q: ' + question.input_text + '\nA:';
    let prompt, dropped = 0;
    do {
      const blocks = history.slice(dropped).map(({question, answer}) => 'Q: ' + question + '\nA: ' + answer);
      const text = [session.story, ...blocks, current].join('\n\n');
      prompt = (await post('/tokenize', {content: text, add_special: false, parse_special: false})).tokens;
      if (prompt.length <= context - cap) break;
      if (dropped >= history.length) throw Error('Original story/current question exceed reserved GPT-2 context');
      dropped++;
    } while (true);

    const completion = await post('/completion', {prompt, id_slot: slot, n_predict: cap, temperature: 0,
      top_k: 1, repeat_penalty: 1, stop: ['\n'], cache_prompt: true, stream: false});
    if (typeof completion.content !== 'string' || completion.truncated)
      throw Error('Missing completion or unplanned model truncation');
    const answer = completion.content.trim();
    stats.trimmedTurns += Number(dropped > 0);
    stats.droppedPairs += dropped;
    stats.empty += Number(!answer);
    stats.capped += Number(completion.stop_type === 'limit');
    stats.maximumPrompt = Math.max(stats.maximumPrompt, prompt.length);
    stats.evaluatedPromptTokens += completion.timings.prompt_n;
    stats.generatedTokens += completion.timings.predicted_n;
    outputs.push({conversation: session.id, turn, answer, promptTokens: prompt.length,
      droppedPairs: dropped, stop: completion.stop_type});
    await appendFile(progressPath, JSON.stringify(outputs.at(-1)) + '\n');

    const provided = mode === 'own' ? answer : session.answers[i].input_text;
    history.push({question: question.input_text, answer: provided});
  }
  predictions[index] = outputs;
  console.error('Completed story', index + 1, 'with', outputs.length, 'turns');
}

await Promise.all(Array.from({length: jobs}, async (_, slot) => {
  for (let index = slot; index < corpus.length; index += jobs) await generate(corpus[index], index, slot);
}));
const ordered = predictions.flat();
if (ordered.length !== selected.turns || new Set(ordered.map(({conversation, turn}) => conversation + '/' + turn)).size !== selected.turns)
  throw Error('Incomplete generated panel');

function compare(rows) {
  let em = 0, f1 = 0;
  for (const {conversation, turn, answer} of rows) {
    const session = data.get(conversation);
    const refs = [session.answers, ...Object.values(session.additional_answers)].map((group) => group[turn - 1].input_text);
    const item = score(answer, refs);
    em += item.em;
    f1 += item.f1;
  }
  return {turns: rows.length, em: em * 100 / rows.length, f1: f1 * 100 / rows.length};
}
const metrics = {
  mode,
  model: 'OpenAI GPT-2 XL q8_0 via ddh0/GPT-2-XL-GGUF@403fb721a0f2eb85062562331c3a862a8bddb498',
  modelSha256: '3787235e7a6918f321fb9f3892e2015124f4d6691d4a0c6c1113b9933e6fe4f4',
  runtime: 'llama.cpp 1579b02545274244eb159d204218d8dfab37baf0 CUDA', corpusSha256: datasetSha256,
  sampleSha256: selected.sampleSha256, conversations: corpus.length, jobs, cap, context,
  ...stats, seconds: (performance.now() - started) / 1000,
  first: compare(ordered.filter(({turn}) => turn === 1)),
  subsequent: compare(ordered.filter(({turn}) => turn > 1)),
  all: compare(ordered)
};
await writeFile(predictionOutput, JSON.stringify({release: metrics.runtime, datasetSha256,
  sampleSha256: selected.sampleSha256, predictions: ordered}, null, 2) + '\n');
console.log(JSON.stringify(metrics, null, 2));
