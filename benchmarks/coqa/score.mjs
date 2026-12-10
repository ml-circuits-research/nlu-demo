// Port of the official CoQA v1.0 exact match, token F1 and leave-one-out scoring.
const punctuation = /[\x21-\x2f\x3a-\x40\x5b-\x60\x7b-\x7e]/gu;
const articles = /(?<![\p{L}\p{N}_])(?:a|an|the)(?![\p{L}\p{N}_])/gu;
const whitespace = /[\u0009-\u000d\u001c-\u0020\u0085\u00a0\u1680\u2000-\u200a\u2028\u2029\u202f\u205f\u3000]+/gu;

export const normalize = text => text.toLowerCase().replace(punctuation, '').replace(articles, ' ')
  .split(whitespace).filter(Boolean).join(' ');

function pair(actual, reference) {
  const em = Number(actual === reference);
  if (!actual || !reference) return {em, f1: em};
  const predicted = actual.split(' '), expected = reference.split(' '), counts = new Map();
  for (const token of predicted) counts.set(token, (counts.get(token) ?? 0) + 1);
  let common = 0;
  for (const token of expected) {
    const count = counts.get(token) ?? 0;
    if (count) {
      common++;
      counts.set(token, count - 1);
    }
  }
  return {em, f1: 2 * common / (predicted.length + expected.length)};
}

export function score(prediction, references) {
  if (!references.length) throw Error('CoQA turn has no references');
  const actual = normalize(prediction);
  const scores = references.map(value => pair(actual, normalize(value)));
  if (scores.length === 1) return scores[0];
  return scores.reduce((average, _, i) => {
    const remainder = scores.filter((_, j) => i !== j);
    average.em += Math.max(...remainder.map(row => row.em)) / scores.length;
    average.f1 += Math.max(...remainder.map(row => row.f1)) / scores.length;
    return average;
  }, {em: 0, f1: 0});
}
