import assert from 'node:assert/strict';
import test from 'node:test';
import {isTextPassageInput, parseTextPassage} from '../docs/text-passage.mjs';

test('binds marked passage lines and one ordinary question', () => {
  assert.deepEqual(parseTextPassage(
    '> Mira Bell was born in Geneva.\n> She later moved to Paris.\n\nWhere was Mira Bell born?'
  ), {
    readingText: 'Mira Bell was born in Geneva.\nShe later moved to Paris.',
    question: 'Where was Mira Bell born?'
  });
  assert.deepEqual(parseTextPassage('\n> Which package arrived?\r\n>\r\n>  The blue one.\r\n\r\n  What color was the package?  '),
    {readingText: 'Which package arrived?\n\n The blue one.', question: 'What color was the package?'});
});

test('preserves indents and internal delimiters in an explicitly fenced passage', () => {
  assert.deepEqual(parseTextPassage([
    '````text', '  First line.', '```', 'A quote asks "Who came?"', '````',
    'What did the quote ask?'
  ].join('\n')), {
    readingText: '  First line.\n```\nA quote asks "Who came?"',
    question: 'What did the quote ask?'
  });
  assert.deepEqual(parseTextPassage('~~~\nPlain passage.\n~~~\n\nWhat is plain?\n'),
    {readingText: 'Plain passage.', question: 'What is plain?'});
});

test('leaves unmarked or ambiguous requests to ordinary chat', () => {
  for (const input of [
    'What happened in Geneva?', 'Mira was born in Geneva.\n\nWhere was Mira born?',
    '> only evidence', '> No separator.\nWhat happened?',
    '>\n\nWhat happened?', '> The first passage.\n\n> The second passage.\n\nWhat happened?',
    'Read this:\n> An example.\n\nWhat happened?', '>> Nested quotation.\n\nWhat happened?',
    '```javascript\nconst example = 4\n```\n\nWhat is the example?',
    '```\nNo closing fence.\n\nWhat happened?', '> An example.\n\nWrite a record.',
    '> An example.\n\nWhat happened? Where is it?', '> An example.\n\nWhat happened?\nExtra instruction.'
  ]) assert.equal(parseTextPassage(input), null, input);
});

test('rejects oversized or ill-formed source while preserving valid Unicode', () => {
  assert.equal(parseTextPassage('> ' + 'x'.repeat(10_001) + '\n\nWhat happened?'), null);
  assert.equal(parseTextPassage('> Source.\n\n' + 'x'.repeat(4_000) + '?'), null);
  assert.equal(parseTextPassage('> \uD800\n\nWhat happened?'), null);
  assert.deepEqual(parseTextPassage('> A display showed a 🐦.\n\nWhat did the display show?'),
    {readingText: 'A display showed a 🐦.', question: 'What did the display show?'});
});

test('accepts a single explicit natural-language quotation', () => {
  const expected = {
    readingText: 'Mira Bell was born in Geneva. She later moved to Paris.',
    question: 'Where was Mira Bell born?'
  };
  for (const text of [
    'The note says “Mira Bell was born in Geneva. She later moved to Paris.” Where was Mira Bell born?',
    '“Mira Bell was born in Geneva. She later moved to Paris.” Where was Mira Bell born?',
    ' This excerpt reads: "Mira Bell was born in Geneva. She later moved to Paris."\nWhere was Mira Bell born? '
  ]) {
    assert.equal(isTextPassageInput(text), true);
    assert.deepEqual(parseTextPassage(text), expected);
  }
});

test('reserves explicit malformed wrappers without intercepting incidental mentions', () => {
  for (const text of [
    '> Incomplete quote', '  >> Nested quote', '\n```code\nMissing delimiter.',
    '“An unfinished note. Where did it go?', 'The note says "No closing mark. Where is it?',
    'The text reads “Hello". Where is this from?', '“A “nested” quote.” What happened?',
    '“A quotation.” Write a record.', '“Quoted.” is the label. What next?',
    '“Quoted.”Where was it found?', '“Quoted.” Where was it found? Where is it now?'
  ]) {
    assert.equal(isTextPassageInput(text), true, text);
    assert.equal(parseTextPassage(text), null, text);
  }
  for (const text of [
    'Find details about “Mira Bell”.', 'What does "passage" mean?',
    'The note says to close the door.', 'The note says the name is “Mira Bell”.'
  ]) {
    assert.equal(isTextPassageInput(text), false, text);
    assert.equal(parseTextPassage(text), null, text);
  }
});

test('binds direct quotations from sources named by the user', () => {
  const readingText = 'Three blue crates arrived.';
  const question = 'How many crates arrived?';
  for (const lead of ['That logbook reads:', 'An inscription says', 'The co-op says']) {
    const text = lead + ' “' + readingText + '” ' + question;
    assert.equal(isTextPassageInput(text), true);
    assert.deepEqual(parseTextPassage(text), {readingText, question});
  }
  assert.equal(isTextPassageInput('What does the logbook say about “blue crates”?'), false);
});
