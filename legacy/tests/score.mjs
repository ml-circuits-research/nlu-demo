import {isDeepStrictEqual} from 'node:util'

const valueAt = (value, path) => path.split('.').reduce((parent, key) => parent?.[key], value)
const matchesValues = (actual, expected = {}) => Object.entries(expected).every(
  ([path, value]) => isDeepStrictEqual(valueAt(actual, path), value),
)

function actionDetails(stage) {
  if (!stage?.detail) return []
  try {
    return JSON.parse(stage.detail)
  } catch {
    return null
  }
}

export function scoreTurn(turn, output) {
  const {expected} = turn
  if (!output) return {observed: 'missing', pass: false}
  const {stages, answer = '', failed, transportError} = output
  const detail = actionDetails(stages[3])
  const execution = Array.isArray(detail) ? detail :
    detail && ('calls' in detail || 'observation' in detail || stages[2]?.summary === 'Clarification reply') ? [detail] : []
  const grounding = execution.length ? execution.flatMap(row => row.tool ?? []) : detail?.tool ? [detail.tool] : []
  const calls = execution.flatMap(row => Array.isArray(row.calls) ? row.calls : [])
  const handlers = calls.map(call => call.handler ?? call.tool)
  const normalization = expected.clean === undefined || stages[0]?.detail === expected.clean
  const visibleAnswer = answer.toLowerCase()
  const answerCorrect = (expected.answerIncludes ?? []).every(part => visibleAnswer.includes(part.toLowerCase()))
  const observationCorrect = matchesValues(execution, expected.values)
  const callCorrect = isDeepStrictEqual(handlers, expected.calls ?? []) && matchesValues(calls.map(call => call.args?.input ?? call.args), expected.args)
  const groundingCorrect = expected.grounding === undefined || isDeepStrictEqual(grounding, expected.grounding)

  let observed = 'unexpected'
  if (transportError || detail === null) observed = 'runtime-error'
  else if (execution.length) {
    if (execution.every(row => row.status === 'solved')) observed = 'solved'
    else if (execution.some(row => ['needs_input', 'needs-clarification', 'question'].includes(row.status))) observed = 'clarification'
    else observed = 'execution-unsolved'
  } else if (detail?.status === 'unmatched' || detail?.status === 'ambiguous') {
    observed = detail.status === 'unmatched' ? 'grounding-abstention' : 'ambiguous-grounding'
  } else if (['needs_input', 'missing-arguments', 'needs-clarification'].includes(detail?.status)) {
    observed = 'clarification'
  } else if (detail?.status === 'invalid_input') observed = 'invalid-goal'
  else if (failed && stages[2] && /^No goal returned$/u.test(stages[2].summary)) observed = 'no-goal'
  else if (failed) observed = 'runtime-error'

  const groundingAbstention = ['grounding-abstention', 'ambiguous-grounding'].includes(observed)
  const pass = expected.outcome === 'execute'
    ? observed === 'solved' && groundingCorrect && callCorrect && observationCorrect && answerCorrect && normalization
    : expected.outcome === 'clarify'
      ? observed === 'clarification' && calls.length === 0 && groundingCorrect &&
        (!expected.answerPattern || new RegExp(expected.answerPattern, 'iu').test(answer))
      : groundingAbstention && calls.length === 0
  return {observed, pass, grounding, handlers, groundingCorrect, callCorrect,
    observationCorrect, answerCorrect, normalization, answer}
}

function count(rows, predicate) {
  return rows.filter(predicate).length
}

export function summarize(rows) {
  const byReader = {}
  for (const reader of new Set(rows.map(row => row.reader))) {
    const turns = rows.filter(row => row.reader === reader)
    const execute = turns.filter(row => row.expected === 'execute')
    const unsupported = turns.filter(row => row.expected === 'abstain')
    const clarify = turns.filter(row => row.expected === 'clarify')
    const dialogues = [...new Set(turns.map(turn => turn.scenario))]
      .map(id => turns.filter(turn => turn.scenario === id))
    byReader[reader] = {
      turns: turns.length,
      passed: count(turns, row => row.pass),
      dialogues: dialogues.length,
      allTurnsCorrect: count(dialogues, dialogue => dialogue.every(turn => turn.pass)),
      execute: {
        expected: execute.length,
        grounded: count(execute, row => row.groundingCorrect),
        correctCalls: count(execute, row => row.callCorrect),
        solvedWithCorrectObservation: count(execute, row => row.observed === 'solved' && row.observationCorrect),
        solvedWithCorrectAnswer: count(execute, row => row.observed === 'solved' && row.answerCorrect),
        passed: count(execute, row => row.pass),
      },
      unsupported: {
        expected: unsupported.length,
        groundedAbstention: count(unsupported, row => row.pass),
        noGoal: count(unsupported, row => row.observed === 'no-goal'),
        unexpectedCalls: count(unsupported, row => row.handlers?.length > 0),
      },
      clarification: {expected: clarify.length, passed: count(clarify, row => row.pass)},
      runtimeErrors: count(turns, row => row.observed === 'runtime-error' || row.observed === 'missing'),
    }
  }
  return byReader
}
