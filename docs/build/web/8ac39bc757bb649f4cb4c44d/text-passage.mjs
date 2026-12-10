const maxSourceLength = 10_000;
const maxQuestionLength = 4_000;
const maxEnvelopeLength = 30_000;
const quote = /^ {0,3}>(?:(?: |\t)(.*))?$/u;
const fence = /^ {0,3}(`{3,}|~{3,})(?:[ \t]*(?:text|plaintext))?[ \t]*$/iu;
// A determiner and a source noun can introduce a quotation. Its name does
// not affect how the enclosed evidence is read or how offsets are calculated.
const quotedStart = /^(?:(?:the|this|that|a|an)[ \t]+\p{L}[\p{L}\p{M}'’-]*[ \t]+(?:says|reads)(?:[ \t]*:[ \t]*|[ \t]+))?(["“])/iu;
const explicitQuestion = /^(?:who|whom|whose|what|which|where|when|why|how|am|is|are|was|were|do|does|did|has|have|had|can|could|will|would|should|shall|may|might|must)\b/iu;
const sentences = new Intl.Segmenter('en', {granularity: 'sentence'});
const blank = line => line.trim() === '';

/** Reserve explicit source starts even when the envelope is incomplete. */
export function isTextPassageInput(text) {
  if (typeof text !== 'string') return false;
  const start = text.trimStart();
  return /^(?:>|`{3,}|~{3,})/u.test(start) || quotedStart.test(start);
}

function splitRequest(readingText, trailing, questionStart) {
  const lines = trailing.filter(line => !blank(line));
  if (!readingText.trim() || readingText.length > maxSourceLength || lines.length !== 1) return null;
  const question = lines[0].trim();
  if (question.length > maxQuestionLength ||
      !/^[\p{L}\p{N}][^?!;]*\?$/u.test(question) ||
      (questionStart && (!questionStart.test(question) || [...sentences.segment(question)].length !== 1))) return null;
  return {readingText, question};
}

function splitQuoted(start, opening) {
  const rest = start.slice(opening[0].length);
  const end = rest.search(/["“”]/u);
  const closing = opening[1] === '“' ? '”' : '"';
  if (end < 0 || rest[end] !== closing || !/^\s/u.test(rest.slice(end + 1))) return null;
  const trailing = rest.slice(end + 1);
  if (/["“”]/u.test(trailing)) return null;
  return splitRequest(rest.slice(0, end), trailing.split('\n'), explicitQuestion);
}

/**
 * Split an explicitly delimited passage from its question. The caller submits
 * the returned question to the ordinary reader with readingText as its source.
 * Offsets refer to the extracted text, with LF line endings.
 */
export function parseTextPassage(text) {
  if (typeof text !== 'string' || text.length > maxEnvelopeLength ||
      /[\u0000\uD800-\uDFFF]/u.test(text)) return null;
  const normalized = text.replace(/\r\n?/gu, '\n');
  const start = normalized.trimStart();
  const quoted = quotedStart.exec(start);
  if (quoted) return splitQuoted(start, quoted);
  const lines = normalized.split('\n');
  const first = lines.findIndex(line => !blank(line));
  if (first < 0) return null;

  const opening = fence.exec(lines[first]);
  let source, questionAt;
  if (opening) {
    const delimiter = opening[1];
    const closing = new RegExp('^ {0,3}' + delimiter[0] + '{' + delimiter.length + ',}[ \\t]*$', 'u');
    const last = lines.findIndex((line, index) => index > first && closing.test(line));
    if (last < 0) return null;
    source = lines.slice(first + 1, last);
    questionAt = last + 1;
  } else {
    source = [];
    let index = first;
    for (; index < lines.length; index++) {
      const marked = quote.exec(lines[index]);
      if (!marked) break;
      source.push(marked[1] ?? '');
    }
    // An unquoted line adjoining a blockquote can continue the quotation.
    if (!source.length || index === lines.length || !blank(lines[index])) return null;
    questionAt = index + 1;
  }

  return splitRequest(source.join('\n'), lines.slice(questionAt));
}
