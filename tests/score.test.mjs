import assert from 'node:assert/strict'
import {test} from 'node:test'
import {scoreTurn} from './score.mjs'

function trace(action, answer = '') {
  const stages = []
  stages[3] = {detail: JSON.stringify(action)}
  return {stages, answer}
}

test('missing goals and infrastructure failures are not credited as abstentions', () => {
  const turn = {expected: {outcome: 'abstain'}}
  assert.equal(scoreTurn(turn, trace({status: 'unmatched'}, 'No matching skill.')).pass, true)
  assert.equal(scoreTurn(turn, {stages: [null, null, {summary: 'No goal returned'}], failed: true}).observed, 'no-goal')
  assert.equal(scoreTurn(turn, {stages: [], failed: true, transportError: 'Worker stopped'}).pass, false)
  assert.equal(scoreTurn(turn, trace([{tool: 'question.list', status: 'solved', calls: [{tool: 'question.list'}]}])).pass, false)
})

test('execution requires the actual ordered calls, typed arguments, observation and visible answer', () => {
  const turn = {
    expected: {
      outcome: 'execute',
      grounding: ['math.statistics.describe'],
      calls: ['math.statistics.describe'],
      args: {'0.values': [2, 16]},
      values: {'0.observation.value.mean': 9},
      answerIncludes: ['9'],
    },
  }
  const action = [{
    status: 'solved',
    tool: 'math.statistics.describe',
    calls: [{handler: 'math.statistics.describe', args: {input: {values: [2, 16]}}}],
    observation: {value: {mean: 9}},
  }]
  assert.equal(scoreTurn(turn, trace(action, 'The mean is 9.')).pass, true)
  assert.equal(scoreTurn(turn, trace(action, 'Calculated the mean.')).pass, false)
  action[0].calls[0].args.input.values = ['2', '16']
  assert.equal(scoreTurn(turn, trace(action, 'The mean is 9.')).callCorrect, false)
})

test('typed clarification counts only when the expected skill requests input with no call', () => {
  const turn = {expected: {outcome: 'clarify', grounding: ['math.statistics.describe'], answerPattern: 'values'}}
  const action = [{status: 'needs_input', tool: 'math.statistics.describe'}]
  assert.equal(scoreTurn(turn, trace(action, 'Which values?')).pass, true)
  assert.equal(scoreTurn(turn, trace({status: 'unmatched'}, 'Which values?')).pass, false)
  action[0].calls = [{handler: 'math.statistics.describe'}]
  assert.equal(scoreTurn(turn, trace(action, 'Which values?')).pass, false)
})
