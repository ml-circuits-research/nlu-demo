// Step 5 · Execution (`src/tools/executor.mjs`) — vsaLLM-proposal.md §2 & §3.
// Executes ONE model-selected tool against `workingMemory` and `sessionState`,
// returning distinguishable typed outcomes BEFORE the next Decision step:
//   `found` (with count/items), `miss`, `contradiction`, `ambiguous`, `pending`, `rejected` (with reason).

import {wire, atom, str, ref, get} from '../vsa/wires.mjs'
import {
  executeSessionRemember,
  executeSessionOfferCorrection,
  executeSessionApplyCorrection,
  executeSessionRecall
} from './session-facts.mjs'
import {executeKnowledgeFind, executeKnowledgeGet} from './knowledge.mjs'
import {
  ensureReasonState,
  applyReasonScope,
  applyReasonAssert,
  applyReasonKb,
  solveReasonQuery,
  computeReasonCalc
} from './reasoning.mjs'
import {executeReasonRender} from './render.mjs'
import {executeDialogSay} from './converse.mjs'

const OUTCOME_STATUSES = new Set(['found', 'miss', 'contradiction', 'ambiguous', 'pending', 'rejected'])

export function buildExecutionWires(stepNumber, call, outcome) {
  const callId = 't' + stepNumber
  const status = OUTCOME_STATUSES.has(outcome?.status) ? outcome.status : 'found'

  if (status === 'rejected') {
    return [
      wire(
        'rej' + stepNumber,
        'host.rejection',
        str('op', String(call?.type ?? 'unknown')),
        atom('status', 'rejected'),
        str('reason', String(outcome?.reason ?? 'invalid-call'))
      )
    ]
  }

  const cleanArgs = Object.entries(call?.args ?? {}).filter(
    ([, v]) => v !== undefined && v !== null && v !== '' && v !== 'arg.none'
  )
  const callWire = wire(callId, call.type, ...cleanArgs.map(([k, v]) => ref(k, v)))
  const resultSlots = [
    ref('by', callId),
    atom('status', status),
    ...(outcome?.count !== undefined ? [atom('count', String(outcome.count))] : [])
  ]
  const resultWire = wire('r' + stepNumber, 'vm.result', ...resultSlots)

  if (call.type === 'tool.reason-query' || call.type === 'tool.reason-calc') {
    const verdictId = `verdict.${stepNumber}`
    const vStatus = outcome?.verdict ?? status
    const verdictWire = wire(verdictId, 'reason.verdict', ref('by', callId), atom('status', vStatus))
    return [callWire, resultWire, verdictWire]
  }

  if (call.type === 'tool.knowledge-find') {
    const batchId = outcome?.batchId ?? `batch.t${stepNumber}`
    const batchWire = wire(
      batchId,
      'knowledge.batch',
      ref('by', callId),
      atom('total', String(outcome?.total ?? 0))
    )
    return [callWire, resultWire, batchWire]
  }

  return [callWire, resultWire]
}

export async function executeSelectedTool(
  call,
  {
    stepNumber = 1,
    turnIndex = 0,
    sessionState,
    reasonState,
    workingMemory,
    kb,
    inputWires = [],
    reading = [],
    batchStore = new Map()
  } = {}
) {
  if (!call || typeof call.type !== 'string') {
    const outcome = {status: 'rejected', reason: 'null-or-malformed-call', origin: 'executor'}
    return {outcome, reasonState, wires: buildExecutionWires(stepNumber, call, outcome)}
  }

  const wireById = new Map((inputWires ?? []).map(w => [w.id, w]))
  const resolveWireText = id => {
    if (!id || id === 'arg.none') return ''
    const w = wireById.get(id)
    if (!w) return String(id)
    if (w.type === 'vm.value') return String(get(w, 'text') ?? '')
    if (w.type?.startsWith('wm.')) {
      return String(get(w, 'label') || get(w, 'answer') || get(w, 'spanLabel') || get(w, 'subject') || id)
    }
    return String(get(w, 'name') || get(w, 'text') || id)
  }

  let rs = ensureReasonState(reasonState)
  let outcome

  switch (call.type) {
    case 'tool.session-remember':
      outcome = executeSessionRemember(call, {sessionState, resolveWireText, turnIndex})
      break
    case 'tool.session-offer-correction':
      outcome = executeSessionOfferCorrection(call, {sessionState, resolveWireText, turnIndex})
      break
    case 'tool.session-apply-correction':
      outcome = executeSessionApplyCorrection(call, {sessionState, workingMemory, turnIndex})
      break
    case 'tool.session-recall':
      outcome = executeSessionRecall(call, {sessionState, resolveWireText, turnIndex})
      break
    case 'tool.knowledge-find':
      outcome = await executeKnowledgeFind(call, {kb, resolveWireText, stepNumber, batchStore})
      break
    case 'tool.knowledge-get':
      outcome = executeKnowledgeGet(call, {kb, batchStore})
      break
    case 'tool.reason-scope': {
      rs = applyReasonScope(rs, {
        mode: call.args?.mode,
        agent: call.args?.agent && call.args.agent !== 'arg.none' ? resolveWireText(call.args.agent) : null,
        anchor: call.args?.anchor && call.args.anchor !== 'arg.none' ? resolveWireText(call.args.anchor) : null
      })
      outcome = {status: 'found', count: 1, items: [rs.scope], origin: 'tool.reason-scope'}
      break
    }
    case 'tool.reason-assert': {
      const subj = resolveWireText(call.args?.subject)
      const obj = resolveWireText(call.args?.object)
      const prop = call.args?.prop && call.args.prop !== 'arg.none' ? resolveWireText(call.args.prop) : ''
      if (!subj || !obj) {
        outcome = {status: 'rejected', reason: 'missing-assert-subject-or-object', origin: 'tool.reason-assert'}
      } else {
        const res = applyReasonAssert(
          rs,
          {
            rel: call.args?.rel,
            polarity: call.args?.polarity,
            weight: call.args?.weight,
            subject: subj,
            object: obj,
            ...(prop ? {prop} : {})
          },
          {cs: kb?.commonsense, turn: turnIndex}
        )
        rs = res.reason
        outcome = {
          status: 'found',
          count: res.added ? 1 : 0,
          duplicate: res.duplicate,
          items: res.premise ? [res.premise] : [],
          origin: 'tool.reason-assert'
        }
      }
      break
    }
    case 'tool.reason-kb': {
      const subj = resolveWireText(call.args?.subject)
      if (!subj) {
        outcome = {status: 'rejected', reason: 'missing-reason-kb-subject', origin: 'tool.reason-kb'}
      } else {
        const res = applyReasonKb(rs, {domain: call.args?.domain, subject: subj, rel: call.args?.rel}, {cs: kb?.commonsense})
        rs = res.reason
        outcome = {
          status: res.entry.count > 0 ? 'found' : 'miss',
          count: res.entry.count,
          items: res.matches,
          origin: 'tool.reason-kb'
        }
      }
      break
    }
    case 'tool.reason-query': {
      const subj = resolveWireText(call.args?.subject)
      const obj = call.args?.object && call.args.object !== 'arg.none' ? resolveWireText(call.args.object) : ''
      const prop = call.args?.prop && call.args.prop !== 'arg.none' ? resolveWireText(call.args.prop) : ''
      const isWhQuestion = Array.isArray(reading) && reading.some(r => (r?.sourceOrder ?? []).some(o => o?.ask))
      const kFacts = typeof workingMemory?.knowledgeFacts === 'function' ? workingMemory.knowledgeFacts() : []
      const solved = solveReasonQuery(
        rs,
        {op: call.args?.op, rel: call.args?.rel, subject: subj, object: obj, prop},
        {cs: kb?.commonsense, knowledgeFacts: kFacts, isWhQuestion}
      )
      const verdictId = `verdict.${stepNumber}`
      rs = {...rs, verdicts: {...rs.verdicts, [verdictId]: solved}, lastSubject: subj || rs.lastSubject}
      const status =
        solved.verdict === 'contradiction' || solved.verdict === 'conflict'
          ? 'contradiction'
          : solved.verdict === 'unknown'
            ? 'miss'
            : 'found'
      outcome = {
        status,
        verdict: solved.verdict,
        verdictId,
        count: solved.values?.length ?? (status === 'found' ? 1 : 0),
        items: [solved],
        sources: solved.sources ?? [],
        origin: 'tool.reason-query'
      }
      break
    }
    case 'tool.reason-calc': {
      const a = resolveWireText(call.args?.a)
      const b = resolveWireText(call.args?.b)
      const calc = computeReasonCalc(call.args?.op, a, b)
      if (!calc.ok) {
        outcome = {status: 'rejected', reason: calc.error, origin: 'tool.reason-calc'}
      } else {
        const verdictId = `verdict.${stepNumber}`
        const vRec = {kind: 'calc', ...calc, sources: ['calculator']}
        rs = {...rs, verdicts: {...rs.verdicts, [verdictId]: vRec}}
        outcome = {
          status: 'found',
          verdict: 'value',
          verdictId,
          count: 1,
          items: [vRec],
          sources: ['calculator'],
          origin: 'tool.reason-calc',
          reply: calc.text.endsWith('.') ? calc.text : `${calc.text}.`
        }
      }
      break
    }
    case 'tool.reason-render':
      outcome = executeReasonRender(call, {reasonState: rs, workingMemory, resolveWireText, turnIndex})
      break
    case 'tool.dialog-say':
      outcome = executeDialogSay(call, {sessionState, workingMemory, resolveWireText, turnIndex})
      break
    default:
      outcome = {status: 'rejected', reason: 'unsupported-tool:' + call.type, origin: 'executor'}
  }

  const wires = buildExecutionWires(stepNumber, call, outcome)
  return {outcome, reasonState: rs, wires}
}
