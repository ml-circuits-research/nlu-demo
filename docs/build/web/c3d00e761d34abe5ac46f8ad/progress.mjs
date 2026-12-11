// Translate a terminal disposition without turning candidates into answers.
function oneLine(value, limit = 120) {
  return typeof value === 'string' && value.trim().length <= limit &&
    !/[@$<>\p{Cc}]/u.test(value) ? value.trim() : '';
}

function appearsIn(value, input) {
  const words = (text) => ' ' + (text.normalize('NFKC').toLowerCase()
    .match(/[\p{L}\p{N}]+/gu) ?? []).join(' ') + ' ';
  return value && words(value).trim() && words(input).includes(words(value));
}

function readingAnchor(checked, input) {
  if (!checked?.ok) return '';
  const root = checked.wires.find(({id}) => id === checked.root);
  const literal = (key) => {
    const entries = root?.slots.filter((slot) => slot.key === key) ?? [];
    if (entries.length !== 1 || entries[0].kind !== 'string') return '';
    const value = oneLine(entries[0].value, 64);
    return appearsIn(value, input) ? value : '';
  };
  const concept = literal('concept');
  if (root?.type !== 'semantic-goal.query') return '';
  const topic = literal('topic');
  if (topic) return {subject:topic, topic:true};
  const subject = literal('possessor') || literal('theme') || literal('agent');
  if (subject) return {subject, concept: concept === subject ? '' : concept};

  const carrier = root.slots.find(slot => ['topic','theme','possessor'].includes(slot.key) && slot.kind === 'ref');
  const target = carrier && checked.wires.find(wire => wire.id === carrier.value.$ref);
  if (target) {
    const alternatives = target.slots.filter(slot => slot.key === 'either');
    if (alternatives.length >= 2 && alternatives.length <= 6 && alternatives.length === target.slots.length &&
        alternatives.every(slot => slot.kind === 'string' && appearsIn(oneLine(slot.value,64), input)))
      return {alternatives: [...new Set(alternatives.map(slot => slot.value))]};
    const attribute = target.slots.find(slot => slot.key === 'concept' && slot.kind === 'string');
    const owner = target.slots.find(slot => slot.key === 'possessor' && slot.kind === 'ref');
    const ownerGoal = owner && checked.wires.find(wire => wire.id === owner.value.$ref);
    if (attribute && appearsIn(oneLine(attribute.value,64), input) && ownerGoal?.slots.length &&
        ownerGoal.slots.every(slot => ['quantity','animacy','gender','person'].includes(slot.key)))
      return {unresolvedOwnerOf: attribute.value};
    const mention = target.slots.filter(slot => ['concept','property','name'].includes(slot.key) &&
      slot.kind === 'string').map(slot => oneLine(slot.value, 64)).filter(value => appearsIn(value, input));
    // Use the speaker's word order and boundaries, including modifiers on a term.
    const terms = [...new Set(mention)].sort((a,b) =>
      input.toLowerCase().indexOf(a.toLowerCase()) - input.toLowerCase().indexOf(b.toLowerCase()));
    if (terms.length && appearsIn(terms.join(' '), input)) return {subject:terms.join(' '), topic:true};
  }
  return concept ? {relation:concept} : '';
}

export function renderProgress({
  text = '', checked, unread = [], context, disposition, response, stopped, priorCalls = [], verifiedStep
} = {}) {
  const status = response?.status;
  const calls = [...priorCalls, ...(response?.result?.calls ?? [])];
  const facts = response?.result?.facts ?? [];
  const called = (tool) => calls.some((call) => call.tool === tool || call.handler === tool);
  const retrieval = facts.findLast((fact) =>
    fact.concept === 'cognition-result' &&
    fact.tool === 'knowledge.search-passages' && called(fact.tool));
  const passages = retrieval?.value?.$data?.passages ?? [];
  const firstTitle = oneLine(passages[0]?.title);
  const observation = response?.observation;
  const verifiedValues = verifiedStep?.values?.map((value) => oneLine(value)).filter(Boolean);
  const verifiedAttribute = oneLine(verifiedStep?.input?.attribute);
  const verifiedSubject = oneLine(verifiedStep?.input?.entity);
  const partialStep = verifiedAttribute && verifiedSubject && verifiedValues?.length &&
    verifiedStep.citations?.length
    ? 'The cited records give “' + verifiedValues.join('”, “') + '” for “' +
      verifiedAttribute + '” of “' + verifiedSubject + '”.'
    : '';
  const partial = partialStep || (observation?.epistemic === 'observed' &&
    observation?.status === 'partial' && called(observation.tool)
    ? oneLine(observation.summary, 250)
    : '');
  const anchor = readingAnchor(checked, text);
  const focus = anchor?.concept && '“' + anchor.concept + '” for “' + anchor.subject + '”';

  if (context === 'missing-verified-source')
    return 'There is no verified answer from this passage to quote yet. Which question should I check against the passage first?';

  if (status === 'budget' || response?.innerStatus === 'budget') {
    return [
      partial,
      calls.length ? 'I reached the work limit for this request before finishing.' :
        'This request reached its work limit before any step could run.',
      response?.continuationAvailable ? 'Reply “Continue” to pick up where I stopped.' :
        'Could you narrow the request to one part?'
    ].filter(Boolean).join(' ');
  }

  if (status === 'cancelled') return 'Request cancelled.';

  if (status === 'progress' && response?.continuationAvailable)
    return [partial, 'The work is still open. Reply “Continue” to pick up where I stopped.']
      .filter(Boolean).join(' ');

  if (retrieval?.status === 'ok') {
    if (context === 'passage')
      return partial || (focus
        ? 'I checked your passage, but it did not establish ' + focus + '.'
        : 'I checked your passage, but it did not provide enough evidence to verify an answer.');
    const found = firstTitle ? 'I found a possible source, “' + firstTitle + '”.' :
        'I found potential sources for the question.';
    return [
      found,
      partial || 'The available evidence did not let me verify an answer.',
      'Do you have a source that addresses the specific question?'
    ].join(' ');
  }

  if (retrieval?.status === 'not-found')
    return context === 'passage'
      ? 'The selected passage did not provide a usable source for this question. Is there a different passage I should check?'
      : 'The search did not turn up a usable passage. Do you have a source I can check?';

  if (status === 'needs_reconciliation')
    return 'An earlier operation has an uncertain outcome. Reply “Resume” to check its status before starting new work.';

  const missing = response?.result?.diagnosis?.issues?.find(issue=>issue.category==='missing-grounded-input');
  const field=oneLine(missing?.role??missing?.parameter,55)?.replaceAll(/[-_]/gu,' ');
  if(field&&['blocked','needs_input','tool_stopped'].includes(status))
    return [partial,'Which '+field+' should I use? Naming it would let me continue checking the request.']
      .filter(Boolean).join(' ');

  if (calls.length) {
    const stoppedMessage = ['not-found', 'invalid'].includes(stopped?.status) &&
      called(stopped.tool) && oneLine(stopped.summary, 250);
    if (stopped?.status === 'invalid' && stoppedMessage) return stoppedMessage;
    return [
      partial || stoppedMessage || 'I started checking the request but did not verify a result.',
      partialStep && 'I could not verify the remaining link.',
      'Is there a more specific part of the request I can check?'
    ].filter(Boolean).join(' ');
  }

  const part = oneLine(unread[0], 96);
  if (part && appearsIn(part, text))
    return 'Could you put “' + part + '” in a separate sentence so I can read the whole request?';

  if (anchor?.alternatives?.length >= 2) {
    const topics = anchor.alternatives.map(value => '“' + value + '”').join(' or ');
    return 'You mentioned ' + topics + '. Which one should I look up first? You can ask “Tell me about ' + anchor.alternatives[0] + '.”';
  }
  if (anchor?.unresolvedOwnerOf)
    return 'You asked about “' + anchor.unresolvedOwnerOf + '”. Which subject does it belong to?';
  if (disposition?.status === 'ambiguous') {
    if (disposition.reason === 'missing-dialogue-antecedent')
      return 'Which earlier message, record, or item are you referring to?';
    if (!focus) return 'Which person, item, or action did you mean? Name it explicitly so I can choose the intended reading.';
  }

  if (anchor?.topic)
    return 'I understood the topic as “' + anchor.subject +
      '”. Which aspect would you like to explore? A passage or a specific question about it would give me something to check.';
  if (anchor?.relation)
    return 'I picked up “' + anchor.relation +
      '” in your question. Which person, place, or thing should I connect it to?';
  if (anchor) {
    const subject = '“' + anchor.subject + '”';
    if (focus) {
      return context === 'passage'
        ? 'I read the question as asking about ' + focus + '. I have not established that from the supplied passage. A passage that addresses that detail would give me evidence to check.'
        : 'I read the question as asking about ' + focus + '. I have not verified an answer. Is there a source you would like me to check?';
    }
    return 'I picked up the reference to ' + subject + '. What would you like to find out about it?';
  }

  if (context === 'passage')
    return 'What would you like to find out from your passage? Name the person, place, or event your question refers to.';
  if (checked?.ok)
    return checked.wires.find(wire => wire.id === checked.root)?.type === 'semantic-goal.task'
      ? 'I read this as a request to do something. Which item should I act on, and what change do you want?'
      : 'I could not reliably identify the subject of your request. What should I look up or work on?';
  return 'What would you like to find out or do? A single question or instruction will help me focus.';
}

/** Label an accepted, active source excerpt as partial evidence. */
export function checkedPublicPartial(response,{catalog,parseSop,parseObservation}={}) {
  const run=response?.result;
  if(response?.question||typeof parseObservation!=='function'||typeof parseSop!=='function'||!catalog||!run||
    !['blocked','tool_stopped','budget'].includes(response.status))return null;
  let events;
  try{events=parseSop(run.traceText??'').wires;}catch{return null;}
  for(const record of [...(run.observations??[])].reverse()){
    const event=events.find(row=>row.kind==='observed'&&row.operation===record.operation&&row.tool===record.tool);
    if(!event||!['ok','partial'].includes(event.outcome)||
      !run.calls?.some(call=>call.operation===record.operation&&call.tool===record.tool)||
      !catalog.tools.some(tool=>tool.name===record.tool&&tool.kind==='read'))continue;
    let receipt;
    try{
      const parsed=parseObservation(record.text,{...record,catalog});
      if(parsed.outcome!==event.outcome)continue;
      receipt=parsed.facts.find(fact=>fact.concept==='cognition-result'&&fact.tool===record.tool);
    }catch{continue;}
    if(!receipt?.usable||!['observed','entailed','candidate'].includes(receipt.epistemic))continue;
    if (!run.history?.some(row=>row.active&&row.source===record.tool&&
      JSON.stringify(row.fact)===JSON.stringify(receipt)))continue;
    const evidence=receipt.evidence?.$data, citations=receipt.value?.$data?.citations;
    if(!Array.isArray(evidence)||!Array.isArray(citations))continue;
    for(const item of citations){
      const {id,title,url,start,end,quote,text,source,license}=item??{};
      if(typeof url!=='string'||!url.startsWith('https://')||typeof quote!=='string'||!quote.trim()||
        quote.length>400||typeof text!=='string'||!Number.isSafeInteger(start)||!Number.isSafeInteger(end)||
        start<0||end>text.length||text.slice(start,end)!==quote||
        !evidence.some(value=>value?.id===id&&value.url===url&&value.start===start&&value.end===end&&
          value.quote===quote&&value.text===text&&value.title===title&&value.source===source&&value.license===license))continue;
      return {answer:'A source passage says “'+quote+'”. It may be relevant, but I could not verify the full answer.',
        citation:{id,title,url,text,source,license,quote,start,end},epistemic:'candidate'};
    }
  }
  return null;
}
