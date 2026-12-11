import {doesNotMatch, equal, match} from 'node:assert/strict';
import {test} from 'node:test';
import {checkSemanticGoal} from '../docs/build/agent/runtime.mjs';
import {checkedPublicPartial,renderProgress} from '../docs/progress.mjs';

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

test('a supplied short passage verifies a supported answer while retaining an unsupported reading', async () => {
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
    match(missing.reply.answer, /food.*Mina.*have not established that from the supplied passage/u);
    doesNotMatch(missing.reply.answer, /blue drawer|red bag|work limit|available skill|checked your passage|ask that as|names the person/u);
    equal(missing.reply.sources?.length??0, 0);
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

test('only a scoped accepted active excerpt becomes a cited candidate', () => {
  const tool='read-archive', operation='op';
  const citation={id:'archive-one',title:'Town archive',url:'https://example.org/archive',
    text:'The bridge opened. The date is unclear.',quote:'The bridge opened.',start:0,end:18,
    source:'town archive',license:'CC BY 4.0'};
  const receipt={concept:'cognition-result',tool,usable:true,epistemic:'candidate',
    value:{$data:{citations:[citation]}},evidence:{$data:[structuredClone(citation)]}};
  const response={status:'blocked',result:{
    calls:[{operation,tool}],observations:[{operation,tool,text:'checked receipt'}],
    history:[{active:true,source:tool,fact:receipt}]
  }};
  const event={kind:'observed',operation,tool,outcome:'partial'};
  const dependencies={catalog:{tools:[{name:tool,kind:'read'}]},parseSop:()=>({wires:[event]}),
    parseObservation:()=>({outcome:'partial',facts:[receipt]})};
  const check=()=>checkedPublicPartial(response,dependencies);
  match(check().answer,/bridge opened.*could not verify the full answer/u);
  equal(check().citation.license,'CC BY 4.0');
  equal(check().epistemic,'candidate');
  response.result.history[0].active=false;
  equal(check(),null);
  response.result.history[0].active=true;
  event.kind='rejected';
  equal(check(),null);
  event.kind='observed';
  citation.license='wrong license';
  equal(check(),null);
  citation.license='CC BY 4.0';
  citation.end=17;
  equal(check(),null);
  citation.end=18;
  response.status='solved';
  equal(check(),null);
});

test('a real native read receipt can support a candidate while the original goal is open', async () => {
  const [{createThinkingSession}, {parseSop,parseToolObservation,loadCatalog}, {buildToolCatalog,cognitiveRequest}]=await Promise.all([
    import('../../goal-to-tool/lib/thinking-session.mjs'),import('../../goal-to-tool/lib/index.mjs'),
    import('../../goal-to-tool/tools/default/catalog.mjs')
  ]);
  const quote='The bridge opened.';
  const citation={id:'record-one',title:'Town archive',url:'https://example.org/record',
    text:quote+' The year is unknown.',source:'town archive',license:'CC BY 4.0',
    quote,start:0,end:quote.length};
  let withCitation=true;
  const definitions=[{name:'read-archive',family:'archive',kind:'read',description:'Read a town archive.',
    inputFields:[],run:()=>({status:'partial',complete:false,epistemic:'candidate',
      summary:'The year is unknown.',value:{citations:withCitation?[citation]:[]},evidence:withCitation?[citation]:[]})}];
  const compiled=buildToolCatalog(definitions);
  const session=createThinkingSession({compiled,definitions});
  const response=await session.submit({requestText:cognitiveRequest('read-archive',{})});
  equal(response.status,'blocked');
  const dependencies={catalog:loadCatalog(compiled.catalogText),parseSop,parseObservation:parseToolObservation};
  const result=checkedPublicPartial(response,dependencies);
  equal(result?.citation.id,citation.id);
  equal(result?.epistemic,'candidate');
  const inactive=structuredClone(response);
  inactive.result.history.find(row=>row.fact.tool==='read-archive').active=false;
  equal(checkedPublicPartial(inactive,dependencies),null);
  const noReceipt=structuredClone(response);
  noReceipt.result.observations=[];
  equal(checkedPublicPartial(noReceipt,dependencies),null);
  const wrongOperation=structuredClone(response);
  const [observation]=wrongOperation.result.observations;
  observation.text=observation.text.replace(observation.operation,'wrong_operation');
  equal(checkedPublicPartial(wrongOperation,dependencies),null);
  withCitation=false;
  const noCitation=await createThinkingSession({compiled,definitions}).submit({
    requestText:cognitiveRequest('read-archive',{})
  });
  equal(noCitation.status,'blocked');
  equal(noCitation.result.calls.length,1);
  equal(checkedPublicPartial(noCitation,dependencies),null);
});
