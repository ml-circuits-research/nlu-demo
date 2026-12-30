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
import {computeExplanatoryCoverage, summarizeTurnMetrics, spansOverlap} from '../vsa/metrics.mjs'
import {readVisitorMessage, buildPartInputWires} from './reading.mjs'
import {createEmptySessionState, createEmptyHistory, buildSessionStateWires} from './state.mjs'
import {buildWorkingMemory} from './working-memory.mjs'
import {executeSelectedTool} from '../tools/executor.mjs'
import {factSlotKey, entityMatchesRole, semanticSlotGroup} from '../tools/session-facts.mjs'
import {ensureReasonState} from '../tools/reasoning.mjs'

export function encodePartForDecision(config, sessionState, history, partReading, workingMemory) {
  const stateWires = buildSessionStateWires(sessionState, history, config.labels)
  const registerWires = stateWires.filter(w => w.type === 'vm.value')
  const partInput = buildPartInputWires(partReading)
  const summaryWires = workingMemory?.summaryWires ?? []
  const rawSelectableWmWires = workingMemory?.selectableWires ?? []

  // Ensure every inter-wire `ref` on `@wm.*` resolves within `public ∪ stateWires ∪ partInput ∪ summaryWires ∪ selectableWmWires`
  const knownIds = new Set([
    ...(config?.public ?? []).map(w => w.id),
    ...stateWires.map(w => w.id),
    ...partInput.wires.map(w => w.id),
    ...summaryWires.map(w => w.id),
    ...rawSelectableWmWires.map(w => w.id)
  ])
  const selectableWmWires = rawSelectableWmWires.map(w => {
    if (!w?.slots?.some(([, kind, val]) => kind === 'ref' && !knownIds.has(val))) return w
    const nextSlots = w.slots.map(s => (s[1] === 'ref' && !knownIds.has(s[2]) ? [s[0], 'ref', 'arg.none'] : s))
    const cloned = {id: w.id, type: w.type, slots: nextSlots}
    if (w.payload !== undefined) {
      Object.defineProperty(cloned, 'payload', {value: w.payload, enumerable: false, configurable: true})
    }
    return cloned
  })

  const encodedInputs = [...partInput.wires, ...summaryWires, ...selectableWmWires]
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
    allVisibleWires: [...registerWires, ...partInput.wires, ...selectableWmWires]
  }
}

// Shared per-step wire visibility updater (Astra §3):
// Used identically across live `runCognitiveTurn` (`loop.mjs`), `replayConversation` (`training/replay-and-pack.mjs`),
// and `verify-py-js-parity.mjs` so that after EVERY executed call inside a message part, newly emitted
// `@b*` (`knowledge.batch`), `@v*` (`value.quantity`), and `@verdict.*` (`reason.verdict`) wires are immediately
// visible to BOTH the VSA encoder/word-reader AND the tool executor for the next step!
export function appendStepResultWires(encoded, stepWires) {
  if (!encoded || !Array.isArray(stepWires) || stepWires.length === 0) return encoded
  encoded.enc.add(stepWires)
  if (Array.isArray(encoded.enc.message?.wires)) {
    encoded.enc.message.wires.push(...stepWires)
  }
  if (Array.isArray(encoded.allVisibleWires)) {
    encoded.allVisibleWires.push(...stepWires)
  }
  return encoded
}

// Step 6a: Apply a part's executed tool outcomes to `sessionState` immediately so subsequent parts
// of the same visitor message (e.g. "Yes. So which was longer?") see the updated facts!
export function applyPartUpdatesToSessionState(prevState, {partCalls, partOutcomes, reasonState, turnIndex}) {
  let facts = [...(prevState?.facts ?? [])]
  let nextOfferSeq = Number(prevState?.nextOfferSeq ?? 1)
  let pendingOffers = Array.isArray(prevState?.pendingOffers)
    ? [...prevState.pendingOffers]
    : prevState?.pendingOffer
      ? [prevState.pendingOffer]
      : []
  let openQuestion = prevState?.openQuestion ?? null
  let knowledgeFocus = prevState?.knowledgeFocus ?? null
  let talk = {...(prevState?.talk ?? {})}
  let effReasonState = reasonState ? ensureReasonState(reasonState) : ensureReasonState(prevState?.reasonState)
  const priorValues = []
  const resolvedQuestions = []

  const retractPremiseIdsInReasonState = idsToRetract => {
    if (!Array.isArray(idsToRetract) || !idsToRetract.length) return
    const idSet = new Set(idsToRetract)
    const nextPremises = effReasonState.premises.filter(p => !idSet.has(p?.id))
    effReasonState = {
      ...effReasonState,
      premises: nextPremises,
      premiseKeys: nextPremises.map(p => p.key).filter(Boolean)
    }
  }

  for (let i = 0; i < partOutcomes.length; i++) {
    const call = partCalls[i]
    const out = partOutcomes[i]
    if (!out || out.status === 'rejected') continue

    if (out.nextOfferSeq && Number(out.nextOfferSeq) > nextOfferSeq) {
      nextOfferSeq = Number(out.nextOfferSeq)
    }

    if (Array.isArray(out.retractedPremiseIds) && out.retractedPremiseIds.length) {
      retractPremiseIdsInReasonState(out.retractedPremiseIds)
    }

    if (Array.isArray(out.retractedFactIds) && out.retractedFactIds.length) {
      const retractSet = new Set(out.retractedFactIds)
      facts = facts.map(f => (f && retractSet.has(f.id) ? {...f, retracted: true} : f))
    }

    if (out.committedFact) {
      const cf = out.committedFact
      // Retract earlier conflicting entries for the same entity (including by alias!) and semantic slot
      const cfGroup = semanticSlotGroup(cf.field, cf.semanticCategory)
      facts = facts.map(f => {
        if (!f || f.retracted || f.subject !== cf.subject) return f
        const sameGroup = semanticSlotGroup(f.field, f.semanticCategory) === cfGroup || f.field === cf.field
        if (!sameGroup) return f
        const sameEntity =
          (!f.role && !cf.role) ||
          (f.role && cf.role && (entityMatchesRole(f, cf.role) || entityMatchesRole(cf, f.role)))
        return sameEntity ? {...f, retracted: true} : f
      })
      if (cf.previousValue !== null && cf.previousValue !== undefined) {
        priorValues.push({subject: cf.subject, field: cf.field, role: cf.role, before: cf.previousValue, after: cf.value, turn: turnIndex})
      }
      facts.push(cf)
      // Close an ask-field open question ONLY if this fact answers the asked field
      if (openQuestion?.kind === 'ask-field' && openQuestion.field === cf.field) {
        resolvedQuestions.push({questionId: openQuestion.id, resolvedOption: cf.value, turn: turnIndex})
        openQuestion = null
        talk.askedQuestion = false
      }
    }

    if (Array.isArray(out.committedFacts) && out.committedFacts.length) {
      for (const cf of out.committedFacts) {
        const slot = factSlotKey(cf.subject, cf.field, cf.role)
        const old = facts.findLast(f => !f.retracted && factSlotKey(f.subject, f.field, f.role) === slot)
        const beforeVal = old ? old.value : cf.previousValue ?? null
        if (beforeVal !== null && beforeVal !== undefined) {
          priorValues.push({subject: cf.subject, field: cf.field, role: cf.role, before: beforeVal, after: cf.value, turn: turnIndex})
        }
        facts = facts.map(f => (!f?.retracted && factSlotKey(f.subject, f.field, f.role) === slot ? {...f, retracted: true} : f))
        facts.push(cf)
      }
    }

    if (out.closeOffer) {
      const closedId = out.closedOfferId ?? null
      const closedSummary = out.closedOfferSummary ?? null
      if (closedId) {
        pendingOffers = pendingOffers.filter(o => (o.offerId || o.id) !== closedId)
      } else if (closedSummary && pendingOffers.length > 1) {
        pendingOffers = pendingOffers.filter(o => o.summary !== closedSummary)
      } else {
        pendingOffers = []
      }

      if (closedId || closedSummary) {
        resolvedQuestions.push({
          questionId: openQuestion?.id ?? (closedId ? `q.${closedId}` : `q.${turnIndex}`),
          offerId: closedId,
          resolvedOption: out.appliedOffer ? out.closedOfferSummary || 'accepted' : 'rejected',
          turn: turnIndex
        })
      }

      // Close ONLY the resolved/cancelled offer's `openQuestion`, promoting any untouched remaining offer's question!
      if (openQuestion?.kind === 'confirm-correction') {
        const matchesClosed =
          !openQuestion.offerId ||
          (closedId && openQuestion.offerId === closedId) ||
          pendingOffers.length === 0
        if (matchesClosed) {
          if (pendingOffers.length > 0) {
            const rem = pendingOffers.at(-1)
            const remId = rem.offerId || rem.id
            openQuestion = {
              id: rem.questionId || `q.${remId}`,
              kind: 'confirm-correction',
              text: rem.question,
              offerId: remId,
              options: [rem.summary],
              turn: rem.turn ?? turnIndex
            }
            talk.askedQuestion = true
            talk.lastQuestion = rem.question
          } else {
            openQuestion = null
            talk.askedQuestion = false
          }
        }
      }
    }

    if (out.pendingOffer) {
      const nextOff = out.pendingOffer
      const nextStableId = nextOff.offerId || nextOff.id
      pendingOffers = pendingOffers.filter(
        o => (o.offerId || o.id) !== nextStableId && o.summary !== nextOff.summary
      )
      pendingOffers.push(nextOff)
    }
    if (out.openQuestion) {
      openQuestion = out.openQuestion
    }
    if (out.knowledgeFocus) {
      knowledgeFocus = out.knowledgeFocus
    }
    if (out.talkUpdate) {
      talk = {...talk, ...out.talkUpdate}
      // Preserve an open question created earlier unless explicitly closed or replaced!
      if (!out.openQuestion && openQuestion) {
        talk.askedQuestion = true
        talk.lastQuestion = openQuestion.text
      }
    }

    // Close a clarification question ONLY when one of its offered candidate options is resolved or explicitly cancelled!
    if (
      openQuestion &&
      openQuestion.turn < turnIndex &&
      openQuestion.kind === 'clarification' &&
      !out.openQuestion
    ) {
      const opts = Array.isArray(openQuestion.options) ? openQuestion.options : []
      const itemTexts = [
        out.reply ?? '',
        out.subject ?? '',
        out.role ?? '',
        ...(Array.isArray(out.items)
          ? out.items.map(it =>
              typeof it === 'string'
                ? it
                : [it?.subject, it?.role, it?.value, it?.answer].filter(Boolean).join(' ')
            )
          : [])
      ].filter(Boolean)

      const matchedOpt = opts.find(opt => itemTexts.some(txt => spansOverlap(opt, txt)))
      const explicitlyCancelled =
        call?.type === 'tool.dialog-say' &&
        ['act.farewell', 'act.apology'].includes(String(call.args?.act ?? ''))

      if (matchedOpt && out.status === 'found') {
        resolvedQuestions.push({questionId: openQuestion.id, resolvedOption: matchedOpt, turn: turnIndex})
        openQuestion = null
        talk.askedQuestion = false
      } else if (explicitlyCancelled) {
        resolvedQuestions.push({questionId: openQuestion.id, resolvedOption: 'cancelled', turn: turnIndex})
        openQuestion = null
        talk.askedQuestion = false
      }
    }
  }

  const pendingOffer = pendingOffers.at(-1) ?? null
  return {
    nextState: {
      ...prevState,
      turnIndex,
      nextOfferSeq,
      facts,
      pendingOffer,
      pendingOffers,
      openQuestion,
      knowledgeFocus,
      reasonState: effReasonState,
      talk
    },
    priorValues,
    resolvedQuestions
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
  // Identify intermediate data-flow steps whose emitted `@v*` or `@verdict.*` handle was consumed as an argument
  // by a later non-rejected `reason-calc` or `reason-render` in the same part (Astra §3).
  const consumedHandles = new Set()
  for (let j = 0; j < partCalls.length; j++) {
    const c = partCalls[j]
    const o = partOutcomes[j]
    if (!c || !o || o.status === 'rejected') continue
    if (c.type === 'tool.reason-calc' || c.type === 'tool.reason-render') {
      for (const rawV of Object.values(c.args ?? {})) {
        if (typeof rawV === 'string' && rawV && rawV !== 'arg.none') {
          consumedHandles.add(rawV.startsWith('@') ? rawV.slice(1) : rawV)
        }
      }
    }
  }

  const explicit = []
  const receipts = []
  for (let i = 0; i < partOutcomes.length; i++) {
    const call = partCalls[i]
    const out = partOutcomes[i]
    if (!out?.reply || out.status === 'rejected') continue
    const stepNum = i + 1
    const producedHandles = [`v${stepNum}`, `verdict.${stepNum}`, out.valueId, out.verdictId].filter(Boolean)
    if (producedHandles.some(h => consumedHandles.has(h))) continue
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
  maxCallsPerPart = 8,
  maxStepsPerPart = null,
  policyOrigin = null
} = {}) {
  if (!policy) throw Error('runCognitiveTurn requires a policy instance (no bypass permitted)')
  if (!reader) throw Error('runCognitiveTurn requires a syntacticChunker reader')
  if (!config) throw Error('runCognitiveTurn requires a compiled vsaLLM menu config')

  const effectiveMaxCalls = maxStepsPerPart !== null ? maxStepsPerPart : maxCallsPerPart
  const turnStart = performance.now()
  const turnIndex = sessionState.turnIndex ?? history.length

  // Step 1 · Reading
  const readResult = readVisitorMessage(message, reader)

  let currentState = {...sessionState, turnIndex}
  const allCalls = []
  const allOutcomes = []
  const allStepMetrics = []
  const partCoverages = []
  const partTraces = []
  const allPriorValues = []
  const allResolvedQuestions = []
  const allCitations = new Set()
  const explicitSegments = []
  const receiptSegments = []
  let wmMsTotal = 0
  let decisionMsTotal = 0
  let executionMsTotal = 0

  for (let pIdx = 0; pIdx < readResult.parts.length; pIdx++) {
    const partReading = readResult.parts[pIdx]
    const partFocusBefore = currentState.knowledgeFocus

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
      focus: partFocusBefore,
      workingMemory: wm,
      partIndex: pIdx
    })

    const partCalls = []
    const partOutcomes = []
    const partStepTraces = []
    const batchStore = new Map()
    let reasonState = currentState.reasonState
    let stopReason = 'max-calls-reached'

    // Separate `effectiveMaxCalls` (up to 8 executed tool calls) from the 9th `STOP` step!
    for (let stepNum = 1; stepNum <= effectiveMaxCalls + 1; stepNum++) {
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
        stopReason = 'model-stop'
        partStepTraces.push({
          step: stepNum,
          action: 'STOP',
          origin: policyOrigin ?? (policy.untrained ? 'vsaLLM:untrained' : policy.mode || 'vsaLLM'),
          metrics: decision.metrics ?? null,
          latencyMs: Number(decElapsed.toFixed(3))
        })
        break
      }

      if (stepNum > effectiveMaxCalls) {
        stopReason = 'max-calls-reached'
        break
      }

      if (decision.missingSlot) {
        stopReason = 'missing-slot'
        const rejOutcome = {
          status: 'rejected',
          reason: `missing-slot:${decision.missingSlot.type}.${decision.missingSlot.slot}`,
          origin: 'policy-decoder'
        }
        const {wires} = await executeSelectedTool(null, {stepNumber: stepNum})
        appendStepResultWires(encoded, wires)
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

      // Feed actual typed result/value/rejection wires back into BOTH encoder and visible-wire pool before next Decision step!
      appendStepResultWires(encoded, execRes.wires)

      // Apply committed state mutations immediately so later steps in the same part see updated session facts
      const stepUpdate = applyPartUpdatesToSessionState(currentState, {
        partCalls: [decision.call],
        partOutcomes: [execRes.outcome],
        reasonState,
        turnIndex
      })
      currentState = stepUpdate.nextState
      reasonState = currentState.reasonState
      allPriorValues.push(...stepUpdate.priorValues)
      allResolvedQuestions.push(...(stepUpdate.resolvedQuestions ?? []))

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
        if (partOutcomes.filter(o => o.status === 'rejected').length >= 2) {
          stopReason = 'repeated-rejection'
          break
        }
      }
    }

    currentState = {...currentState, reasonState}
    allCalls.push(...partCalls)
    allOutcomes.push(...partOutcomes)

    const partCov = computeExplanatoryCoverage({
      reading: partReading,
      calls: partCalls,
      inputWires: encoded.allVisibleWires,
      focus: partFocusBefore,
      workingMemory: wm
    })
    partCoverages.push({
      ...partCov,
      hadFocus: Boolean(partFocusBefore?.term || (typeof partFocusBefore === 'string' && partFocusBefore.trim()))
    })

    const {explicitReply, receiptReply} = classifyPartReplies(partCalls, partOutcomes)
    if (explicitReply) explicitSegments.push(explicitReply)
    if (receiptReply) receiptSegments.push(receiptReply)
    const partReply = explicitReply || receiptReply

    partTraces.push({
      partIndex: pIdx,
      words: encoded.partInput.words,
      stopReason,
      coverage: partCov,
      workingMemory: {
        rounds: wm.rounds,
        deductionEnabled: wm.deductionEnabled,
        conclusions: wm.conclusions.map(c => ({id: c.id, verdict: c.verdict, subject: c.subject, answer: c.answer, diff: c.diff, unit: c.unit, premises: c.premises})),
        factsCount: wm.facts.length,
        offers: wm.offers.map(o => ({id: o.id, offerId: o.offerId || o.id, summary: o.summary, question: o.question})),
        doubts: wm.doubts,
        nothings: wm.nothings
      },
      steps: partStepTraces,
      partReply
    })
  }

  const chosenSegments = explicitSegments.length ? explicitSegments : receiptSegments
  const joinedReply = chosenSegments.join(' ').trim()

  const nonRejectedPairs = []
  for (let i = 0; i < allOutcomes.length; i++) {
    if (allOutcomes[i] && allOutcomes[i].status !== 'rejected') {
      nonRejectedPairs.push({call: allCalls[i], out: allOutcomes[i]})
    }
  }
  const policyEmptyStop = nonRejectedPairs.length === 0
  const stateRecordedWithoutSpeech =
    !joinedReply &&
    nonRejectedPairs.some(({call, out}) =>
      Boolean(
        out.committedFact ||
          out.committedFacts?.length ||
          out.pendingOffer ||
          out.closeOffer ||
          ['tool.reason-assert', 'tool.reason-scope', 'tool.reason-kb'].includes(call?.type)
      )
    )

  // Opus §3.3: Never return silent "" to the user!
  // - When state/assertions were recorded without an explicit speech tool -> "Noted."
  // - When zero non-rejected tools ran (`policyEmptyStop: true`) -> "I'm not sure what you mean." (`replyStatus: 'unanswered'`)
  const replyStatus = joinedReply
    ? 'answered'
    : stateRecordedWithoutSpeech
      ? 'noted'
      : 'unanswered'
  const replyText = joinedReply
    ? joinedReply
    : policy.untrained
      ? '[Untrained bootstrap policy: no verbalizing tool selected before STOP.]'
      : stateRecordedWithoutSpeech
        ? 'Noted.'
        : "I'm not sure what you mean."

  const turnMetrics = summarizeTurnMetrics(allStepMetrics, {
    reading: readResult.fullReading,
    calls: allCalls,
    partCoverages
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
    replyStatus,
    policyEmptyStop,
    calls: allCalls,
    outcomes: allOutcomes.map(o => ({
      status: o.status,
      count: o.count ?? 0,
      origin: o.origin,
      ...(o.selectedRef ? {selectedRef: o.selectedRef} : {}),
      ...(o.resolvedOfferId ? {resolvedOfferId: o.resolvedOfferId} : {}),
      ...(o.originalHints ? {originalHints: o.originalHints} : {}),
      ...(o.resolutions ? {resolutions: o.resolutions} : {}),
      ...(o.reason ? {reason: o.reason} : {})
    })),
    citations: [...allCitations],
    openQuestionAfter: finalState.openQuestion,
    pendingOfferAfter: finalState.pendingOffer,
    pendingOffersAfter: finalState.pendingOffers ?? [],
    resolvedQuestions: allResolvedQuestions,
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
