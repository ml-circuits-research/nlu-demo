// Steps 1–6 · Unified Cognitive Architecture Turn & Part Loop (`src/cognitive/loop.mjs`).
// Used identically by the browser Web Worker (`web/worker.mjs`), training episode replayer
// (`training/replay-and-pack.mjs`), and standalone evaluation harness (`eval/harness.mjs`).
//
// Per message part:
//   1. Reading (`syntacticChunker`)
//   2. Retrieval <-> 3. Deduction (`buildWorkingMemory` with selectable `@wm.*` IDs)
//   4. Decision (`vsaLLM` single policy)
//   5. Execution (`executeSelectedTool` -> distinguishable typed outcome before next Decision)
//   6. Update (`sessionState` committed after each part; full exchange appended to `history`)

import {encodeCircuit} from '../vsa/encoder.mjs'
import {summarizeTurnMetrics} from '../vsa/metrics.mjs'
import {readVisitorMessage, buildPartInputWires} from './reading.mjs'
import {createEmptySessionState, createEmptyHistory, buildSessionStateWires} from './state.mjs'
import {buildWorkingMemory} from './working-memory.mjs'
import {executeSelectedTool} from '../tools/executor.mjs'
import {factSlotKey} from '../tools/session-facts.mjs'

export function encodePartForDecision(config, sessionState, history, partReading, workingMemory) {
  const stateWires = buildSessionStateWires(sessionState, history, config.labels)
  const registerWires = stateWires.filter(w => w.type === 'vm.value')
  const partInput = buildPartInputWires(partReading, sessionState?.turnIndex ?? 0)
  const summaryWires = workingMemory?.summaryWires ?? []
  const selectableWmWires = workingMemory?.selectableWires ?? []

  const encodedInputs = [...summaryWires, ...selectableWmWires, ...partInput.wires]
  const enc = encodeCircuit(config, stateWires, encodedInputs)
  enc.message = {
    wires: [...registerWires, ...encodedInputs],
    words: partInput.words,
    pauses: partInput.pauses,
    summary: summaryWires
  }

  return {
    enc,
    stateWires,
    partInput,
    summaryWires,
    selectableWmWires,
    allVisibleWires: [...registerWires, ...selectableWmWires, ...partInput.wires]
  }
}

// Step 6a: Apply a part's executed tool outcomes to `sessionState` immediately so subsequent parts
// of the same visitor message (e.g. "Yes. So which was longer?") see the updated facts!
export function applyPartUpdatesToSessionState(prevState, {partCalls, partOutcomes, reasonState, turnIndex}) {
  let facts = [...(prevState?.facts ?? [])]
  let pendingOffer = prevState?.pendingOffer ?? null
  let openQuestion = prevState?.openQuestion ?? null
  let knowledgeFocus = prevState?.knowledgeFocus ?? null
  let talk = {...(prevState?.talk ?? {})}
  const priorValues = []

  for (let i = 0; i < partOutcomes.length; i++) {
    const call = partCalls[i]
    const out = partOutcomes[i]
    if (!out || out.status === 'rejected') continue

    if (out.committedFact) {
      const cf = out.committedFact
      if (cf.previousValue !== null && cf.previousValue !== undefined) {
        priorValues.push({subject: cf.subject, field: cf.field, role: cf.role, before: cf.previousValue, after: cf.value, turn: turnIndex})
      }
      facts.push(cf)
      // Close an ask-field open question ONLY if this fact answers the asked field
      if (openQuestion?.kind === 'ask-field' && openQuestion.field === cf.field) {
        openQuestion = null
        talk.askedQuestion = false
      }
    }

    if (Array.isArray(out.committedFacts) && out.committedFacts.length) {
      for (const cf of out.committedFacts) {
        const slot = factSlotKey(cf.subject, cf.field, cf.role)
        const old = facts.findLast(f => !f.retracted && factSlotKey(f.subject, f.field, f.role) === slot)
        if (old) {
          priorValues.push({subject: cf.subject, field: cf.field, role: cf.role, before: old.value, after: cf.value, turn: turnIndex})
        }
        facts.push(cf)
      }
    }

    if (out.closeOffer) {
      pendingOffer = null
      if (openQuestion?.kind === 'confirm-correction') {
        openQuestion = null
        talk.askedQuestion = false
      }
    }

    if (out.pendingOffer) {
      pendingOffer = out.pendingOffer
    }
    if (out.openQuestion) {
      openQuestion = out.openQuestion
    }
    if (out.knowledgeFocus) {
      knowledgeFocus = out.knowledgeFocus
    }
    if (out.talkUpdate) {
      talk = {...talk, ...out.talkUpdate}
      // Do NOT overwrite an open confirmation question created earlier in the same part unless closed!
      if (!out.openQuestion && openQuestion && openQuestion.turn === turnIndex) {
        talk.askedQuestion = true
        talk.lastQuestion = openQuestion.text
      }
    }
    // Close a clarification question when a subsequent turn resolves one of its offered candidates
    if (
      openQuestion &&
      openQuestion.turn < turnIndex &&
      openQuestion.kind === 'clarification' &&
      (call?.type === 'tool.reason-render' || call?.type === 'tool.session-remember' || call?.type === 'tool.knowledge-get') &&
      out.status === 'found'
    ) {
      openQuestion = null
      talk.askedQuestion = false
    }
  }

  return {
    nextState: {
      ...prevState,
      turnIndex,
      facts,
      pendingOffer,
      openQuestion,
      knowledgeFocus,
      reasonState,
      talk
    },
    priorValues
  }
}

const EXPLICIT_REPLY_OPS = new Set([
  'tool.reason-render',
  'tool.knowledge-get',
  'tool.session-offer-correction',
  'tool.session-recall',
  'tool.dialog-say'
])

function classifyPartReplies(partCalls, partOutcomes) {
  const explicit = []
  const receipts = []
  for (let i = 0; i < partOutcomes.length; i++) {
    const call = partCalls[i]
    const out = partOutcomes[i]
    if (!out?.reply || out.status === 'rejected') continue
    if (EXPLICIT_REPLY_OPS.has(call?.type)) explicit.push(out.reply)
    else receipts.push(out.reply)
  }
  return {
    explicitReply: explicit.join(' ').trim(),
    receiptReply: receipts.join(' ').trim()
  }
}

export async function runCognitiveTurn({
  message,
  policy,
  reader,
  kb,
  config,
  sessionState = createEmptySessionState(),
  history = createEmptyHistory(),
  enableDeduction = true,
  maxStepsPerPart = 8,
  policyOrigin = null
} = {}) {
  if (!policy) throw Error('runCognitiveTurn requires a policy instance (no bypass permitted)')
  if (!reader) throw Error('runCognitiveTurn requires a syntacticChunker reader')
  if (!config) throw Error('runCognitiveTurn requires a compiled vsaLLM menu config')

  const turnStart = performance.now()
  const turnIndex = sessionState.turnIndex ?? history.length

  // Step 1 · Reading
  const readResult = readVisitorMessage(message, reader)

  let currentState = {...sessionState, turnIndex}
  const allCalls = []
  const allOutcomes = []
  const allStepMetrics = []
  const partTraces = []
  const allPriorValues = []
  const allCitations = new Set()
  const explicitSegments = []
  const receiptSegments = []
  let wmMsTotal = 0
  let decisionMsTotal = 0
  let executionMsTotal = 0

  for (let pIdx = 0; pIdx < readResult.parts.length; pIdx++) {
    const partReading = readResult.parts[pIdx]

    // Step 2 · Retrieval <-> Step 3 · Deduction
    const wmStart = performance.now()
    const wm = await buildWorkingMemory({
      sessionState: currentState,
      history,
      partReading,
      kb,
      enableDeduction
    })
    wmMsTotal += performance.now() - wmStart

    const encoded = encodePartForDecision(config, currentState, history, partReading, wm)
    const stepper = policy.begin({
      reading: partReading,
      inputWires: encoded.allVisibleWires,
      focus: currentState.knowledgeFocus,
      workingMemory: wm,
      partIndex: pIdx
    })

    const partCalls = []
    const partOutcomes = []
    const partStepTraces = []
    const batchStore = new Map()
    let reasonState = currentState.reasonState

    for (let stepNum = 1; stepNum <= maxStepsPerPart; stepNum++) {
      // Step 4 · Decision (`vsaLLM`)
      const decStart = performance.now()
      const decision = stepper(encoded.enc, {
        stepNumber: stepNum,
        partIndex: pIdx,
        workingMemory: wm,
        sessionState: currentState,
        allVisibleWires: encoded.allVisibleWires
      })
      const decElapsed = performance.now() - decStart
      decisionMsTotal += decElapsed

      if (decision.metrics) {
        allStepMetrics.push(decision.metrics)
      }

      if (decision.stop) {
        partStepTraces.push({
          step: stepNum,
          action: 'STOP',
          origin: policyOrigin ?? (policy.untrained ? 'vsaLLM:untrained' : policy.mode || 'vsaLLM'),
          metrics: decision.metrics ?? null,
          latencyMs: Number(decElapsed.toFixed(3))
        })
        break
      }

      if (decision.missingSlot) {
        const rejOutcome = {
          status: 'rejected',
          reason: `missing-slot:${decision.missingSlot.type}.${decision.missingSlot.slot}`,
          origin: 'policy-decoder'
        }
        const {wires} = await executeSelectedTool(null, {stepNumber: stepNum})
        encoded.enc.add(wires)
        partCalls.push(decision.missingSlot)
        partOutcomes.push(rejOutcome)
        partStepTraces.push({
          step: stepNum,
          action: decision.missingSlot.type,
          args: decision.missingSlot.args,
          outcome: rejOutcome,
          origin: policyOrigin ?? (policy.mode || 'vsaLLM'),
          metrics: decision.metrics ?? null
        })
        break
      }

      // Step 5 · Execution
      const execStart = performance.now()
      const execRes = await executeSelectedTool(decision.call, {
        stepNumber: stepNum,
        turnIndex,
        sessionState: currentState,
        reasonState,
        workingMemory: wm,
        kb,
        inputWires: encoded.allVisibleWires,
        reading: partReading,
        batchStore
      })
      executionMsTotal += performance.now() - execStart
      reasonState = execRes.reasonState

      // Feed actual typed result/rejection wires back before the next Decision step!
      encoded.enc.add(execRes.wires)

      // Apply committed state mutations immediately so later steps in the same part see updated session facts
      const stepUpdate = applyPartUpdatesToSessionState(currentState, {
        partCalls: [decision.call],
        partOutcomes: [execRes.outcome],
        reasonState,
        turnIndex
      })
      currentState = stepUpdate.nextState
      allPriorValues.push(...stepUpdate.priorValues)

      partCalls.push(decision.call)
      partOutcomes.push(execRes.outcome)
      for (const c of execRes.outcome.citations ?? execRes.outcome.sources ?? []) {
        if (c) allCitations.add(c)
      }

      partStepTraces.push({
        step: stepNum,
        action: decision.call.type,
        args: decision.call.args,
        outcome: {
          status: execRes.outcome.status,
          count: execRes.outcome.count ?? 0,
          ...(execRes.outcome.reason ? {reason: execRes.outcome.reason} : {}),
          ...(execRes.outcome.selectedRef ? {selectedRef: execRes.outcome.selectedRef} : {}),
          ...(execRes.outcome.reply ? {reply: execRes.outcome.reply} : {})
        },
        origin: policyOrigin ?? (policy.untrained ? 'vsaLLM:untrained' : policy.mode || 'vsaLLM'),
        toolOrigin: execRes.outcome.origin,
        metrics: decision.metrics ?? null
      })

      if (execRes.outcome.status === 'rejected') {
        if (partOutcomes.filter(o => o.status === 'rejected').length >= 2) break
      }
    }

    currentState = {...currentState, reasonState}
    allCalls.push(...partCalls)
    allOutcomes.push(...partOutcomes)

    const {explicitReply, receiptReply} = classifyPartReplies(partCalls, partOutcomes)
    if (explicitReply) explicitSegments.push(explicitReply)
    if (receiptReply) receiptSegments.push(receiptReply)
    const partReply = explicitReply || receiptReply

    partTraces.push({
      partIndex: pIdx,
      words: encoded.partInput.words,
      workingMemory: {
        rounds: wm.rounds,
        deductionEnabled: wm.deductionEnabled,
        conclusions: wm.conclusions.map(c => ({id: c.id, verdict: c.verdict, subject: c.subject, answer: c.answer, diff: c.diff, unit: c.unit, premises: c.premises})),
        factsCount: wm.facts.length,
        offers: wm.offers.map(o => ({id: o.id, summary: o.summary, question: o.question})),
        doubts: wm.doubts,
        nothings: wm.nothings
      },
      steps: partStepTraces,
      partReply
    })
  }

  const chosenSegments = explicitSegments.length ? explicitSegments : receiptSegments
  const replyText =
    chosenSegments.join(' ').trim() ||
    (policy.untrained
      ? '[Untrained bootstrap policy: no verbalizing tool selected before STOP.]'
      : "I don't have enough evidence to answer that yet.")

  const turnMetrics = summarizeTurnMetrics(allStepMetrics, {
    reading: readResult.fullReading,
    calls: allCalls,
    inputWires: partTraces.length ? [] : [],
    focus: currentState.knowledgeFocus
  })

  const totalMs = Number((performance.now() - turnStart).toFixed(3))
  const finalState = {...currentState, turnIndex: turnIndex + 1}

  // Step 6b · Append complete exchange record to `history`
  const exchange = {
    exchangeId: `ex.${turnIndex + 1}`,
    turnIndex,
    visitorText: readResult.text,
    reading: readResult.fullReading,
    replyText,
    calls: allCalls,
    outcomes: allOutcomes.map(o => ({
      status: o.status,
      count: o.count ?? 0,
      origin: o.origin,
      ...(o.selectedRef ? {selectedRef: o.selectedRef} : {}),
      ...(o.reason ? {reason: o.reason} : {})
    })),
    citations: [...allCitations],
    openQuestionAfter: finalState.openQuestion,
    pendingOfferAfter: finalState.pendingOffer,
    priorValues: allPriorValues,
    partTraces,
    metrics: turnMetrics,
    provenance: {
      policyMode: policy.mode || 'vsaLLM',
      policyUntrained: Boolean(policy.untrained),
      policyOrigin: policyOrigin ?? (policy.untrained ? 'vsaLLM:untrained' : policy.mode || 'vsaLLM'),
      readerName: readResult.readerName,
      deductionEnabled: Boolean(enableDeduction)
    },
    timings: {
      readingMs: readResult.readingMs,
      workingMemoryMs: Number(wmMsTotal.toFixed(3)),
      decisionMs: Number(decisionMsTotal.toFixed(3)),
      executionMs: Number(executionMsTotal.toFixed(3)),
      totalMs
    }
  }

  const nextHistory = [...history, exchange]
  return {
    replyText,
    exchange,
    sessionState: finalState,
    history: nextHistory
  }
}

// Stateful session entry point shared identically between Browser Web Worker and Evaluation Harness (§7 & §8).
export function createCognitiveSession({policy, reader, kb, config, enableDeduction = true, policyOrigin = null} = {}) {
  let sessionState = createEmptySessionState()
  let history = createEmptyHistory()

  return {
    async send(message) {
      const res = await runCognitiveTurn({
        message,
        policy,
        reader,
        kb,
        config,
        sessionState,
        history,
        enableDeduction,
        policyOrigin
      })
      sessionState = res.sessionState
      history = res.history
      return res
    },
    reset() {
      sessionState = createEmptySessionState()
      history = createEmptyHistory()
      return {sessionState, history}
    },
    getState: () => sessionState,
    getHistory: () => history,
    getAssetReport: () => ({
      policyMode: policy?.mode ?? 'vsaLLM',
      policyUntrained: Boolean(policy?.untrained),
      policyArchiveBytes: policy?.archiveByteLength ?? 0,
      policyParameters: policy?.parameterCount ?? 0,
      policyVocabSize: policy?.vocabSize ?? 0,
      readerName: reader?.readerName ?? 'syntacticChunker',
      readerBytes: reader?.readerByteLength ?? 0,
      commonsenseTriples: kb?.commonsense?.size ?? 0,
      deductionEnabled: Boolean(enableDeduction)
    })
  }
}
