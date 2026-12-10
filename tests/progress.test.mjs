import {doesNotMatch, equal, match} from 'node:assert/strict';
import {test} from 'node:test';
import {checkSemanticGoal} from '../docs/build/agent/runtime.mjs';
import {renderProgress} from '../docs/progress.mjs';

test('no reading and unscoped requests ask for a concrete next input', () => {
  match(renderProgress({text: '...'}), /What would you like to find out or do/);
  const checked = checkSemanticGoal('@g semantic-goal.query concept="capital" possessor="Aldeber"');
  const answer = renderProgress({checked, text: 'What is the capital of Alder?'});
  doesNotMatch(answer, /Aldeber|checked|searched|skill|quota/u);
  match(answer, /capital.*Which person, place, or thing/u);
  match(renderProgress({checked, text: 'What is the capital of Aldeber?'}), /read the question.*capital.*Aldeber.*source/u);
  match(renderProgress({unread: ['and how long'], text: 'Where, and how long?' }), /put “and how long” in a separate sentence/u);
});

test('a named source candidate is not treated as evidence of an answer', () => {
  const tool = 'knowledge.search-passages';
  const facts = [{concept: 'cognition-result', status: 'ok', tool,
    value: {$data: {passages: [{title: 'Transport in Silverbay', text: 'unverified'}]}}}];
  const result = {calls: [{handler: tool}], facts};
  const response = {status: 'tool_stopped', result};
  const answer = renderProgress({response});
  match(answer, /possible source, “Transport in Silverbay”.*did not let me verify/u);
  doesNotMatch(answer, /unverified|quota/u);
  const checked = checkSemanticGoal('@g semantic-goal.query concept="length" possessor="Silverbay"');
  const selected = renderProgress({
    response, checked, context: 'passage', text: 'What is the length of Silverbay?'
  });
  match(selected, /checked your passage.*did not establish “length” for “Silverbay”/u);
  doesNotMatch(selected, /paragraph|\?/u);
  doesNotMatch(renderProgress({response: {...response, result: {calls: [], facts}}}), /I found/u);
});

test('verified observations support progress even when the next link stops', () => {
  const verifiedStep = {
    values: ['Harbor Library'], input: {entity: 'Cedar Collection', attribute: 'owner'},
    citations: [{url: 'https://example.org/catalog'}]
  };
  const priorCalls = [{handler: 'catalog.read'}];
  const answer = renderProgress({verifiedStep, priorCalls, response: {status: 'tool_stopped'}});
  match(answer, /cited records.*Harbor Library.*remaining link/u);
  match(renderProgress({verifiedStep, priorCalls, response: {status: 'budget'}}), /Harbor Library.*work limit/u);
  match(renderProgress({response: {status: 'budget', continuationAvailable: true}}), /before any step could run.*Continue/u);
  equal((answer.match(/\?/gu) ?? []).length, 1);
});

test('a tool stop uses the observed disposition, without inventing a quota', () => {
  const stopped = {tool: 'archive.lookup', status: 'not-found', summary: 'No record in the archive identifies the reporter.'};
  const response = {status: 'tool_stopped', result: {calls: [{handler: 'archive.lookup'}]}};
  match(renderProgress({response, stopped}), /No record in the archive identifies the reporter/u);
  doesNotMatch(renderProgress({response, stopped}), /work limit|quota/u);
  match(renderProgress({
    disposition: {status: 'ambiguous', reason: 'missing-dialogue-antecedent'}
  }), /Which earlier message, record, or item/u);
  match(renderProgress({context: 'missing-verified-source'}), /no verified answer from this passage to quote yet/u);
  match(renderProgress({response: {status: 'needs_reconciliation'}}), /uncertain outcome.*Resume/u);
});

test('a supplied short passage earns an exact supported answer and a concise unsupported disposition', async () => {
  const {createNodePipeline} = await import('../scripts/node-pipeline.mjs');
  const resources = {readers: new Map()};
  const readingText = 'Mina stored the spare key in the blue drawer. Leon carried the red bag to the station.';
  const pipeline = createNodePipeline({resources, readingText});
  const ask = async (id, text) => {
    const events = [];
    await pipeline.handleTurn({id, text, reader: 'rvss', spell: false}, (event) => events.push(event));
    return {
      reply: events.findLast((event) => event.answer),
      trace: JSON.parse(events.findLast((event) => event.stage === 3).detail)
    };
  };
  try {
    const answered = await ask(1, 'Where did Mina store the spare key?');
    equal(answered.reply.answer, 'in the blue drawer');
    const missing = await ask(2, "What is Mina's favorite food?");
    match(missing.reply.answer, /checked your passage.*(did not establish|did not provide enough evidence)/u);
    doesNotMatch(missing.reply.answer, /paragraph|\?|work limit|available skill/u);
    equal(missing.reply.sources.length, 0);
    equal(missing.trace[0].status, 'tool_stopped');
    equal(missing.trace[0].calls.some(({handler}) => handler === 'knowledge.search-passages'), true);
  } finally {
    await pipeline.close();
    await Promise.all([...resources.readers.values()].map((reader) => reader.close()));
  }
});

test('a clarification names witnessed alternatives or the attribute missing its owner', () => {
  const root = '@r semantic-goal.query concept="know" tense=present agent=assistant theme=asked topic=$q';
  const options = checkSemanticGoal(root+'\n@q semantic-goal.query either="Aster" either="Birch"');
  match(renderProgress({text:'What do you know about Aster or Birch?',checked:options}), /“Aster” or “Birch”/);
  doesNotMatch(renderProgress({text:'What do you know about Aster?',checked:options}), /Birch/);
  const owner = checkSemanticGoal(root+'\n@q semantic-goal.query concept="diameter" possessor=$x'+
    '\n@x semantic-goal.query quantity=1 animacy=nonhuman');
  match(renderProgress({text:'What do you know about its diameter?',checked:owner}), /“diameter”.*Which subject/u);
});
