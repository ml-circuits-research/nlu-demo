import {isDeepStrictEqual} from 'node:util';

// Explicit identities of the intent-scoped adapters around the same deployed implementations.
// Comparisons may accept these equivalents. Captured tool and handler strings stay unchanged.
const equivalents = new Map([
  ['knowledge.intent.lookup-fact','knowledge.lookup-fact'],
  ['knowledge.intent.verify-passage-answer','knowledge.verify-passage-answer'],
  ['knowledge.verify-selected-passage','knowledge.verify-passage-answer'],
  ['knowledge.extract-selected-passage','knowledge.extract-passage-answer'],
  ['knowledge.focus-selected-passage','knowledge.extract-passage-answer'],
]);
export const equivalentTraceTool = (actual, expected) =>
  actual === expected || equivalents.get(actual) === expected;
export const traceHandler = call => call?.handler ?? call?.tool;
const box = value => value && typeof value === 'object' && Object.hasOwn(value,'$data') ? value.$data : value;
const list = value => Array.isArray(value) ? value : [];
const hasText = value => typeof value === 'string' && value.length > 0;
const normalized = Symbol('normalized workbench trace');

function observedAttempt(attempts, call) {
  if (!hasText(call?.operation) || !hasText(call.tool) || traceHandler(call) !== call.tool ||
      !call.args || !Object.hasOwn(call.args,'input')) return null;
  const fact = attempts.findLast(row => row?.concept === 'cognition-result' && row.polarity === 'positive' &&
    row.tool === call.tool && isDeepStrictEqual(box(row.input),call.args.input));
  return fact && Object.fromEntries(Object.entries(fact).map(([key,value]) => [key,box(value)]));
}

function binds(attempt, supplied) {
  return attempt && supplied && ['tool','input','status','complete','usable','epistemic','value','evidence','summary']
    .every(key => isDeepStrictEqual(attempt[key],supplied[key]));
}

export function normalizeWorkbenchTrace(trace) {
  if (trace?.[normalized]) return trace;
  if (Array.isArray(trace)) {
    const turns = trace.filter(row => row && typeof row === 'object');
    const calls = turns.flatMap(row => list(row.calls));
    const final = turns.at(-1) ?? null;
    return {[normalized]:true, format:'legacy', turns, calls, handlerIds:calls.map(traceHandler).filter(hasText),
      final, status:final?.status ?? 'empty'};
  }
  if (!trace || typeof trace !== 'object') return normalizeWorkbenchTrace([]);

  const native = typeof trace.request === 'string' && Array.isArray(trace.calls);
  const calls = native ? trace.calls : Array.isArray(trace.steps) ?
    trace.steps.flatMap(step => list(step.calls)) : list(trace.calls);
  if (!native) {
    const priorCalls = list(trace.previous).flatMap(previous => normalizeWorkbenchTrace(previous).calls);
    const observedCalls = [...priorCalls,...calls];
    return {[normalized]:true, format:'other', turns:[], calls:observedCalls,
      handlerIds:observedCalls.map(traceHandler).filter(hasText), final:null, status:trace.status ?? 'unmatched'};
  }
  const attempts = list(trace.attempts);
  const finalCall = calls.at(-1);
  const attempt = observedAttempt(attempts,finalCall);
  const observation = trace.status === 'solved' && attempt?.status === 'ok' && attempt.complete === true &&
    binds(attempt,trace.observation) ? trace.observation : null;
  const stopped = trace.status === 'tool_stopped' && attempt?.status !== 'ok' &&
    binds(attempt,trace.stopped) ? trace.stopped : null;
  const sourceObservations = observation ? calls.slice(0,-1).flatMap(call => {
    const support = observedAttempt(attempts,call);
    return support?.status === 'ok' && support.complete === true &&
      isDeepStrictEqual(support.input,observation.input) ? [support] : [];
  }) : [];
  const final = {status:trace.status, tool:observation?.tool ?? stopped?.tool ?? finalCall?.tool,
    calls, observation, stopped, sourceObservations, invocation:finalCall};
  return {[normalized]:true, format:'native', turns:[final], calls, handlerIds:calls.map(traceHandler).filter(hasText),
    final, status:trace.status ?? 'unmatched'};
}
