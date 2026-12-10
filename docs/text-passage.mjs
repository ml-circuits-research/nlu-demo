const maxSourceLength = 10_000;
const maxQuestionLength = 4_000;
const maxEnvelopeLength = 30_000;
const quote = /^ {0,3}>(?:(?: |\t)(.*))?$/u;
const fence = /^ {0,3}(`{3,}|~{3,})(?:[ \t]*(?:text|plaintext))?[ \t]*$/iu;
const blank = line => line.trim() === '';

/**
 * Split an explicitly delimited passage from its question. The caller submits
 * the returned question to the ordinary reader with readingText as its source.
 * Offsets refer to the extracted text, with LF line endings.
 */
export function parseTextPassage(text) {
  if (typeof text !== 'string' || text.length > maxEnvelopeLength ||
      /[\u0000\uD800-\uDFFF]/u.test(text)) return null;
  const lines = text.split(/\r\n?|\n/u);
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

  const readingText = source.join('\n');
  const trailing = lines.slice(questionAt).filter(line => !blank(line));
  if (!readingText.trim() || readingText.length > maxSourceLength || trailing.length !== 1) return null;
  const question = trailing[0].trim();
  if (question.length > maxQuestionLength || !/^[\p{L}\p{N}][^?!;]*\?$/u.test(question)) return null;
  return {readingText, question};
}
