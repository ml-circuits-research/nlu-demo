import {isDeepStrictEqual} from 'node:util';
import {equivalentTraceTool,normalizeWorkbenchTrace} from '../trace.mjs';

const SEARCH = 'knowledge.search-passages';
const EXTRACT = 'knowledge.extract-passage-answer';
const VERIFY = 'knowledge.verify-passage-answer';
const present = value => typeof value === 'string' && value.trim().length > 0;

export const normalizedAnswer = value => typeof value === 'string'
  ? value.normalize('NFC').toLowerCase().replace(/[\p{P}]/gu, ' ')
    .replace(/\b(a|an|the)\b/gu, ' ').replace(/\s+/gu, ' ').trim()
  : '';

export function sameAnswer(answer, aliases) {
  const value = normalizedAnswer(answer);
  return Boolean(value && aliases?.some(alias => normalizedAnswer(alias) === value));
}

export function containsAlias(text, aliases) {
  const value = ' ' + normalizedAnswer(text) + ' ';
  return Boolean(aliases?.some(alias => {
    const normalized = normalizedAnswer(alias);
    return normalized && value.includes(' ' + normalized + ' ');
  }));
}

export function firstMatchingRank(candidates, match) {
  const index = candidates.findIndex(match);
  return index < 0 ? null : index + 1;
}

export function sourceMatchesScope(caseSpec, citation) {
  if (!caseSpec.titles?.length) return true;
  if (!caseSpec.titles.some(title => normalizedAnswer(title) === normalizedAnswer(citation.title))) return false;
  // Require the answer and the scope's lexical cues in the same sentence-sized span.
  // This check identifies a likely evidence span and remains separate from entailment.
  let begin = 0;
  for (const boundary of citation.text.matchAll(/(?<=[.!?])\s+|$/gu)) {
    const end = boundary.index;
    const sentence = citation.text.slice(begin, end);
    const cited = citation.start === undefined || citation.start >= begin && citation.end <= end;
    if (cited && containsAlias(sentence, caseSpec.aliases) &&
        (caseSpec.evidence ?? []).every(alternatives => containsAlias(sentence, alternatives))) return true;
    begin = end + boundary[0].length;
  }
  return false;
}

export function exactSpan(answer, citation) {
  return present(answer) && present(citation?.id) && present(citation.title) &&
    typeof citation.url === 'string' && citation.url.startsWith('https://') &&
    typeof citation.text === 'string' && Number.isInteger(citation.start) && Number.isInteger(citation.end) &&
    0 <= citation.start && citation.start < citation.end && citation.end <= citation.text.length &&
    citation.text.slice(citation.start, citation.end) === answer;
}

/** Recognize the single final span verification emitted by the shipped pipeline. */
export function verifiedPassageReceipt(trace, visibleAnswer, visibleSources) {
  const {final,format,handlerIds:calls} = normalizeWorkbenchTrace(trace);
  if (!final) return null;
  const observation = final.observation;
  if (!equivalentTraceTool(final.tool,VERIFY) || final.status !== 'solved' || observation?.tool !== final.tool ||
      observation.status !== 'ok' || observation.complete !== true || observation.epistemic !== 'observed') return null;
  const search = calls.indexOf(SEARCH);
  const extract = calls.findIndex((tool,index) => index > search && equivalentTraceTool(tool,EXTRACT));
  if (search < 0 || extract < 0 || calls.indexOf(final.tool, extract + 1) < 0) return null;
  const {answer, citations, verdict} = observation.value ?? {};
  if (answer !== visibleAnswer || !Array.isArray(citations) || citations.length !== 1 ||
      !Array.isArray(observation.evidence) || !exactSpan(answer, citations[0])) return null;
  const [citation] = citations;
  const keys = ['id', 'title', 'url', 'text', 'start', 'end'];
  const evidenced = observation.evidence.some(row => row && keys.every(key => row[key] === citation[key]));
  if (!evidenced) return null;
  if (visibleSources !== undefined && (!Array.isArray(visibleSources) ||
      !visibleSources.some(row => row?.id === citation.id && row.url === citation.url))) return null;
  const retrieval = final.sourceObservations?.find(row => row.tool === SEARCH && row.status === 'ok')?.value;
  const proposal = final.sourceObservations?.find(row => equivalentTraceTool(row.tool,EXTRACT) && row.status === 'ok')?.value;
  if (format === 'native' &&
      (!isDeepStrictEqual(final.invocation.args.evidence_retrieval,retrieval) ||
       !isDeepStrictEqual(final.invocation.args.evidence_proposal,proposal))) return null;
  const retrieved = Array.isArray(retrieval?.passages) && retrieval.passages.some(row =>
    row.id === citation.id && row.title === citation.title && row.url === citation.url && row.text === citation.text);
  if (!retrieved || proposal?.answer !== answer || proposal.passageId !== citation.id ||
      proposal.start !== citation.start || proposal.end !== citation.end) return null;
  return {answer, citation, verdict};

}

export function scoreAuthored(caseSpec, outcome) {
  const emitted = outcome.status === 'answered' || outcome.status === 'solved' ||
    outcome.status === 'supported' || outcome.status === 'contradicted';
  const abstained = ['abstain', 'abstained', 'unmatched', 'ambiguous', 'related', 'needs_input', 'unsupported', 'not-found', 'no-answer'].includes(outcome.status);
  const verified = outcome.receipt;
  const scoped = Boolean(caseSpec.titles?.length && verified?.citation && sourceMatchesScope(caseSpec, verified.citation));
  let correct = false;
  if (caseSpec.expect === 'abstain') correct = abstained && !emitted;
  if (caseSpec.expect === 'answer') correct = emitted && scoped && sameAnswer(verified.answer, caseSpec.aliases);
  if (caseSpec.expect === 'supported' || caseSpec.expect === 'contradicted') {
    correct = emitted && scoped && verified.verdict === caseSpec.expect;
  }
  return {correct, emitted, abstained, verified: Boolean(verified), scoped, wrongEmission: emitted && !correct};
}

export function outcomeSummary(outcomes) {
  const count = field => outcomes.filter(outcome => outcome[field]).length;
  const emitted = count('emitted'), wrongEmissions = count('wrongEmission');
  return {
    total: outcomes.length, correct: count('correct'), emitted, wrongEmissions,
    accuracy: outcomes.length ? count('correct') / outcomes.length : null,
    correctAbstentions: outcomes.filter(outcome => outcome.abstained && outcome.correct).length,
    verified: count('verified'), precision: emitted ? (emitted - wrongEmissions) / emitted : null,
  };
}

/** Scan all aliases in a single pass through each passage, including overlapping aliases. */
export function createAliasMatcher(items) {
  const root = new Map();
  const complete = Symbol('complete');
  for (const {id, aliases = []} of items) {
    for (const alias of aliases) {
      const normalized = normalizedAnswer(alias);
      if (!normalized) continue;
      let node = root;
      for (const word of normalized.split(' ')) {
        if (!node.has(word)) node.set(word, new Map());
        node = node.get(word);
      }
      if (!node.has(complete)) node.set(complete, new Set());
      node.get(complete).add(id);
    }
  }
  return text => {
    const words = normalizedAnswer(text).split(' '), matched = new Set();
    for (let i = 0; i < words.length; i++) {
      let node = root;
      for (let j = i; j < words.length && node.has(words[j]); j++) {
        node = node.get(words[j]);
        for (const id of node.get(complete) ?? []) matched.add(id);
      }
    }
    return matched;
  };
}
