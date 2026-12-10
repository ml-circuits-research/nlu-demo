import assert from 'node:assert/strict';
import {test} from 'node:test';
import {choiceQuestion, selectChoice} from '../docs/record-choice.mjs';

const first = {label:'colour',terms:['colour','appearance'],plan:{id:'colour'}};
const second = {label:'material',terms:['material','composition'],plan:{id:'material'}};
const pending = {question:'Which record?',choices:[first,second]};
test('a source clarification accepts a label or ordinal and releases a new request', () => {
  assert.match(choiceQuestion(pending), /1\. colour/);
  for (const text of ['the material','option 2','2']) assert.deepEqual(selectChoice(pending,text),{plan:second.plan});
  assert.equal(selectChoice(pending,'3').pending,pending);
  assert.deepEqual(selectChoice(pending,'cancel'),{cancel:true});
  assert.deepEqual(selectChoice(pending,'What is twelve plus three?'),{});
});
test('unlisted ordinals never select a record and numeric identity values retain their meaning', () => {
  const choices = Array.from({length:9},(_,i)=>({label:'number '+(i+12),terms:[String(i+12)],plan:{id:i+12}}));
  const many = {question:'Which record?',choices};
  assert.deepEqual(selectChoice(many,'15'),{plan:{id:15}});
  assert.equal(selectChoice(many,'option 4').pending,many);
});
