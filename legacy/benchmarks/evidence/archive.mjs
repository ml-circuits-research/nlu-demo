import {normalizeQuestion} from '../classic/nq-reference.mjs';
import {firstMatchingRank, normalizedAnswer, sameAnswer} from './metrics.mjs';

const termsOf = text => normalizeQuestion(text).match(/[\p{L}\p{N}]+/gu) ?? [];

/** A fixed question-only lexical diagnostic. The index receives no answers or evaluation labels. */
export function indexQuestions(questions, {k1 = 1.2, b = 0.75} = {}) {
  const postings = new Map(), lengths = new Uint32Array(questions.length);
  const normalized = questions.map(normalizeQuestion);
  for (const [id, question] of normalized.entries()) {
    const counts = new Map(), terms = termsOf(question);
    lengths[id] = terms.length;
    for (const term of terms) counts.set(term, (counts.get(term) ?? 0) + 1);
    for (const [term, count] of counts) {
      if (!postings.has(term)) postings.set(term, []);
      postings.get(term).push([id, count]);
    }
  }
  const averageLength = lengths.reduce((sum, length) => sum + length, 0) / lengths.length;
  return function rank(question, {limit = 10, leaveExactOut = false} = {}) {
    const query = normalizeQuestion(question), scores = new Map();
    for (const term of new Set(termsOf(query))) {
      const posting = postings.get(term);
      if (!posting) continue;
      const idf = Math.log1p((questions.length - posting.length + 0.5) / (posting.length + 0.5));
      for (const [id, count] of posting) {
        if (leaveExactOut && normalized[id] === query) continue;
        const score = idf * count * (k1 + 1) / (count + k1 * (1 - b + b * lengths[id] / averageLength));
        scores.set(id, (scores.get(id) ?? 0) + score);
      }
    }
    return [...scores].sort(([idA, scoreA], [idB, scoreB]) => scoreB - scoreA || idA - idB)
      .slice(0, limit).map(([id]) => id);
  };
}

export function indexAliasAvailability(rows) {
  const aliases = new Map();
  for (const row of rows) {
    const question = normalizeQuestion(row.question);
    for (const alias of row.answer) {
      const normalized = normalizedAnswer(alias);
      if (!normalized) continue;
      if (!aliases.has(normalized)) aliases.set(normalized, new Set());
      aliases.get(normalized).add(question);
    }
  }
  return (question, answers, leaveExactOut) => answers.some(answer => {
    const matching = aliases.get(normalizedAnswer(answer));
    return matching && (!leaveExactOut || !matching.has(normalizeQuestion(question)) || matching.size > 1);
  });
}

export function archiveOracle(candidates, rows, answers) {
  return firstMatchingRank(candidates, id => rows[id].answer.some(alias => sameAnswer(alias, answers)));
}
