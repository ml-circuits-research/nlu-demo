// Step 5 · Execution (`src/tools/executor.mjs`) — vsaLLM-proposal.md §2 & §3.
// Executes ONE model-selected tool against `workingMemory` and `sessionState`,
// returning distinguishable typed outcomes BEFORE the next Decision step:
//   `found` (with count/items), `miss`, `contradiction`, `ambiguous`, `pending`, `rejected` (with reason).

import {wire, atom, str, ref, get} from '../vsa/wires.mjs'
import {WH_WORDS, ANAPHOR_WORDS} from '../kb/grammar.mjs'
import {unitDimensionOf, parseClockTime, parseFractionPhrase} from '../kb/units.mjs'
import {
  extractCoordinatedEndpoints,
  isInterrogativePartReading,
  projectPartReading
} from '../cognitive/reading.mjs'
import {
  activeDeclaredEntities,
  activeCompleteDeclaredNetwork,
  readUnifiedToldFacts,
  projectPremisesFromToldFacts
} from '../cognitive/state.mjs'
import {lemmatiseWord} from '../vendor/nlu/morph.mjs'
import {
  executeSessionRemember,
  executeSessionOfferCorrection,
  executeSessionApplyCorrection,
  executeSessionRecall,
  unifiedActiveFacts,
  cleanRoleKey,
  entityMatchesRole
} from './session-facts.mjs'
import {executeKnowledgeFind, executeKnowledgeGet} from './knowledge.mjs'
import {
  ensureReasonState,
  applyReasonScope,
  applyReasonAssert,
  applyReasonKb,
  solveReasonQuery,
  computeReasonCalc,
  resolveReasonAssertFromClause,
  resolveReasonQueryFromClause,
  validateReasonCalcBinding
} from './reasoning.mjs'
import {executeReasonRender, appendCleanParenthetical} from './render.mjs'
import {executeDialogSay} from './converse.mjs'

const OUTCOME_STATUSES = new Set(['found', 'miss', 'contradiction', 'ambiguous', 'pending', 'rejected'])
const QUANTITY_PRODUCER_OPS = new Set(['tool.session-recall', 'tool.knowledge-get', 'tool.reason-calc'])

function attachPayload(w, payload) {
  Object.defineProperty(w, 'payload', {
    value: payload,
    enumerable: false,
    configurable: true
  })
  return w
}

function lemmaToken(raw) {
  const clean = String(raw ?? '').trim().toLowerCase()
  if (!clean) return ''
  const forms = lemmatiseWord(clean)
  return forms.length > 1 ? forms[1] : forms[0] ?? clean
}

function findMatchingLiteralIdInPool(rawPhrase, wireById) {
  if (!rawPhrase || !wireById) return 'arg.none'
  const clean = String(rawPhrase).trim().toLowerCase()
  if (!clean || ['visitor', 'user', 'assistant'].includes(clean)) return 'arg.none'
  const cleanLem = clean.split(/\s+/).map(lemmaToken).join(' ')
  for (const [id, w] of wireById.entries()) {
    if (w?.type !== 'vm.value' || w.slots?.some(([k]) => k === 'register')) continue
    const txt = String(get(w, 'text') ?? '').trim().toLowerCase()
    if (!txt) continue
    if (txt === clean || txt.split(/\s+/).map(lemmaToken).join(' ') === cleanLem) return id
  }
  // Secondary check: trailing proper token of compound role ("Team Nuc" -> "Nuc")
  const toks = clean.split(/\s+/).filter(Boolean)
  if (toks.length === 2 && !/^\d+$/.test(toks[1])) {
    for (const [id, w] of wireById.entries()) {
      if (w?.type !== 'vm.value' || w.slots?.some(([k]) => k === 'register')) continue
      const txt = String(get(w, 'text') ?? '').trim().toLowerCase()
      if (txt === toks[1]) return id
    }
  }
  return 'arg.none'
}

function buildQuantityValueWire(
  stepNumber,
  callId,
  quantity,
  {leftRef = '', rightRef = '', wireById = null, call = null} = {}
) {
  const valId = `v${stepNumber}`
  const subj = String(quantity.subject ?? '')
  const amtNum = Number(quantity.amount)
  const amtStr = String(quantity.amount)
  const unitStr = String(quantity.unit ?? '')
  const srcStr = String(quantity.source ?? 'calculator')
  const summary = [subj, amtStr, unitStr].filter(Boolean).join(' ')

  let subjRef = 'arg.none'
  if (call?.type === 'tool.session-recall' && call.args?.role && call.args.role !== 'arg.none') {
    const rId = String(call.args.role).replace(/^@/, '')
    if (wireById?.has(rId)) subjRef = rId
  }
  if (subjRef === 'arg.none' && subj) {
    subjRef = findMatchingLiteralIdInPool(subj, wireById)
  }
  if (subjRef === 'arg.none' && call?.type === 'tool.reason-calc' && wireById) {
    const lWire = leftRef ? wireById.get(leftRef) : null
    const rWire = rightRef ? wireById.get(rightRef) : null
    const lSubj = lWire?.type === 'value.quantity' ? get(lWire, 'subjRef', 'arg.none') : 'arg.none'
    const rSubj = rWire?.type === 'value.quantity' ? get(rWire, 'subjRef', 'arg.none') : 'arg.none'
    if (lSubj !== 'arg.none' && rSubj === 'arg.none') subjRef = lSubj
    else if (rSubj !== 'arg.none' && lSubj === 'arg.none') subjRef = rSubj
  }

  const predRef = unitStr && unitStr !== 'clock' ? findMatchingLiteralIdInPool(unitStr, wireById) : 'arg.none'
  const unitDim = unitDimensionOf({scale: quantity.scale || '', unit: unitStr})
  const semCat =
    unitDim === 'clock'
      ? 'time'
      : unitDim === 'currency'
        ? 'money'
        : unitDim === 'duration'
          ? 'duration'
          : 'quantity'
  const qRole =
    call?.type === 'tool.reason-calc'
      ? 'asked'
      : stepNumber === 1
        ? 'target_a'
        : stepNumber === 2
          ? 'target_b'
          : 'subject'

  const validLeft = leftRef && (!wireById || wireById.has(leftRef)) ? leftRef : 'arg.none'
  const validRight = rightRef && (!wireById || wireById.has(rightRef)) ? rightRef : 'arg.none'

  const slots = [
    ref('by', callId),
    ref('subjRef', !wireById || subjRef === 'arg.none' || wireById.has(subjRef) ? subjRef : 'arg.none'),
    ref('objRef', 'arg.none'),
    ref('predRef', !wireById || predRef === 'arg.none' || wireById.has(predRef) ? predRef : 'arg.none'),
    atom('qRole', qRole),
    atom('semCat', semCat),
    atom('unitDim', unitDim),
    atom('polarity', amtNum < 0 ? 'neg' : 'pos'),
    atom('rank', 'latest'),
    ...(quantity.op ? [atom('op', String(quantity.op))] : []),
    ref('left', validLeft),
    ref('right', validRight),
    atom('tie', quantity.tie ? 'true' : 'false')
  ]

  return attachPayload(wire(valId, 'value.quantity', ...slots), {
    summary,
    subject: subj,
    amount: amtNum,
    unit: unitStr,
    scale: quantity.scale || '',
    source: srcStr,
    ...(quantity.op ? {op: String(quantity.op)} : {}),
    ...(quantity.tie !== undefined ? {tie: Boolean(quantity.tie)} : {})
  })
}

export function buildExecutionWires(stepNumber, call, outcome, {wireById = null} = {}) {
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

  const cleanArgs = Object.entries(call?.args ?? {})
    .filter(([, v]) => v !== undefined && v !== null && v !== '' && v !== 'arg.none')
    .map(([k, v]) => [k, String(v).startsWith('@') ? String(v).slice(1) : String(v)])
  const callWire = wire(callId, call.type, ...cleanArgs.map(([k, v]) => ref(k, v)))
  const resultSlots = [
    ref('by', callId),
    atom('status', status),
    ...(outcome?.count !== undefined ? [atom('count', String(outcome.count))] : [])
  ]
  const resultWire = wire('r' + stepNumber, 'vm.result', ...resultSlots)
  const outWires = [callWire, resultWire]

  if (call.type === 'tool.reason-query' || call.type === 'tool.reason-calc') {
    const verdictId = `verdict.${stepNumber}`
    const vStatus = outcome?.verdict ?? status
    outWires.push(wire(verdictId, 'reason.verdict', ref('by', callId), atom('status', vStatus)))
  }

  if (call.type === 'tool.knowledge-find') {
    const batchId = outcome?.batchId ?? `batch.t${stepNumber}`
    outWires.push(
      wire(
        batchId,
        'knowledge.batch',
        ref('by', callId),
        atom('total', String(outcome?.total ?? 0))
      )
    )
  }

  // Emit reusable typed `@v*` (`value.quantity`) wire ONLY on `found` numeric/quantity/duration/clock outcomes
  // (NEVER on `miss`, `ambiguous`, `pending`, `contradiction`, or `rejected` — Astra §3)!
  if (
    status === 'found' &&
    QUANTITY_PRODUCER_OPS.has(call.type) &&
    outcome?.quantity &&
    Number.isFinite(Number(outcome.quantity.amount))
  ) {
    const leftArg = call.type === 'tool.reason-calc' ? String(call.args?.a ?? '').replace(/^@/, '') : ''
    const rightArg = call.type === 'tool.reason-calc' ? String(call.args?.b ?? '').replace(/^@/, '') : ''
    outWires.push(
      buildQuantityValueWire(stepNumber, callId, outcome.quantity, {
        leftRef: leftArg,
        rightRef: rightArg,
        wireById,
        call
      })
    )
  }

  return outWires
}

export async function executeSelectedTool(
  call,
  {
    stepNumber = 1,
    turnIndex = 0,
    sessionState,
    history = [],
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
  const stripAt = id => (typeof id === 'string' && id.startsWith('@') ? id.slice(1) : id)
  const resolveWireText = rawId => {
    const id = stripAt(rawId)
    if (!id || id === 'arg.none') return ''
    const w = wireById.get(id)
    if (!w) return String(id)
    if (w.type === 'vm.value') return String(get(w, 'text') ?? '')
    if (w.type === 'value.quantity') {
      const p = w.payload
      if (p) return [p.amount, p.unit].filter(x => x !== undefined && x !== '').join(' ')
      return [get(w, 'amount'), get(w, 'unit')].filter(Boolean).join(' ')
    }
    if (w.type?.startsWith('wm.')) {
      const p = w.payload
      if (p) {
        return String(p.label || p.answer || p.value || p.spanLabel || p.subject || p.owner || id)
      }
      return String(get(w, 'label') || get(w, 'answer') || get(w, 'value') || get(w, 'spanLabel') || get(w, 'subject') || id)
    }
    return String(get(w, 'name') || get(w, 'text') || id)
  }

  // Read structured `@v*` (`value.quantity`) operands directly from typed `rs.values` / non-enumerable `w.payload` — NEVER scraping prose!
  const resolveCalcOperand = (rawId, curRs) => {
    const id = stripAt(rawId)
    if (!id || id === 'arg.none') return ''
    const stored = curRs?.values?.[id]
    const w = wireById.get(id)
    if (stored || w?.type === 'value.quantity') {
      const p = w?.payload ?? null
      const amt = stored ? stored.amount : p ? Number(p.amount) : Number(get(w, 'amount'))
      const unit = stored ? stored.unit : p ? String(p.unit ?? '') : String(get(w, 'unit') ?? '')
      const subject = stored ? stored.subject : p ? String(p.subject ?? '') : String(get(w, 'subject') ?? '')
      const source = stored ? stored.source : p ? String(p.source ?? 'calculator') : String(get(w, 'source') ?? 'calculator')
      return {
        isStructuredQuantity: true,
        wireId: id,
        value: amt,
        amount: amt,
        unit,
        scale: stored?.scale ?? p?.scale ?? undefined,
        ...(stored?.perUnit || p?.perUnit ? {perUnit: stored?.perUnit ?? p?.perUnit, perScale: stored?.perScale ?? p?.perScale} : {}),
        ...(stored?.numUnit || p?.numUnit ? {numUnit: stored?.numUnit ?? p?.numUnit, numScale: stored?.numScale ?? p?.numScale} : {}),
        subject,
        source,
        citations: stored?.citations ?? (source && source !== 'calculator' ? [source] : []),
        clockMeta: stored?.clockMeta ?? null,
        traceStep: stored?.traceStep ?? (subject ? `${subject}: ${amt}${unit && unit !== 'clock' ? ' ' + unit : ''}` : `${amt}${unit && unit !== 'clock' ? ' ' + unit : ''}`),
        tie: stored?.tie ?? p?.tie
      }
    }
    return resolveWireText(id)
  }

  let rs = ensureReasonState(reasonState)
  if (sessionState && Array.isArray(sessionState.toldFacts) && sessionState.toldFacts.length > 0) {
    const projectedPremises = projectPremisesFromToldFacts(
      readUnifiedToldFacts(reasonState ? {...sessionState, reasonState: rs} : sessionState)
    )
    rs = {
      ...rs,
      premises: projectedPremises,
      premiseKeys: projectedPremises.map(p => p.key).filter(Boolean)
    }
  }
  let outcome

  switch (call.type) {
    case 'tool.session-remember':
      outcome = await executeSessionRemember(call, {sessionState, workingMemory, wireById, resolveWireText, turnIndex, reading, kb})
      break
    case 'tool.session-offer-correction':
      outcome = await executeSessionOfferCorrection(call, {sessionState, workingMemory, wireById, resolveWireText, turnIndex, kb})
      break
    case 'tool.session-apply-correction':
      outcome = executeSessionApplyCorrection(call, {sessionState, workingMemory, turnIndex})
      break
    case 'tool.session-recall':
      outcome = await executeSessionRecall(call, {sessionState, resolveWireText, turnIndex, reading, kb})
      if (outcome?.status === 'found' && outcome.quantity) {
        const valId = `v${stepNumber}`
        outcome.valueId = valId
        rs = {
          ...rs,
          values: {
            ...rs.values,
            [valId]: {
              kind: 'value',
              valueId: valId,
              ...outcome.quantity,
              text: outcome.reply,
              sources: ['session.facts']
            }
          }
        }
      }
      break
    case 'tool.knowledge-find':
      outcome = await executeKnowledgeFind(call, {kb, resolveWireText, stepNumber, batchStore, reading, sessionState})
      break
    case 'tool.knowledge-get':
      outcome = await executeKnowledgeGet(call, {kb, batchStore, reading, sessionState, history})
      if (outcome?.status === 'found' && outcome.quantity) {
        const valId = `v${stepNumber}`
        outcome.valueId = valId
        rs = {
          ...rs,
          values: {
            ...rs.values,
            [valId]: {
              kind: 'value',
              valueId: valId,
              ...outcome.quantity,
              text: outcome.reply,
              sources: outcome.citations?.length ? outcome.citations : ['knowledgeBase']
            }
          }
        }
      }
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
      // Guard against storing interrogative clauses as premises ("How many tortoises do I keep?" / "Is A above B?")
      if (Array.isArray(reading) && reading.length > 0 && isInterrogativePartReading(reading)) {
        outcome = {
          status: 'rejected',
          reason: 'interrogative-clause-cannot-be-stored',
          origin: 'tool.reason-assert'
        }
        break
      }
      const assertProj = Array.isArray(reading) && reading.length > 0 ? projectPartReading(reading) : null
      const committedDeclaredEntities =
        assertProj?.declaredEntities?.length > 0 ? [...assertProj.declaredEntities] : []
      const committedCompleteDeclaration = Boolean(assertProj?.isCompleteDeclaration)
      const committedStorySentences = assertProj
        ? assertProj.sentences.filter(s => !s.isQuestion && !s.isEntityDeclaration && !(s.negatedSpatialEdges?.length > 0))
        : []

      // Pure entity-declaration framing sentence ("Here is a network of the towns Kessel, Dorsk and Ostrow.")
      // commits ONLY `declaredEntities` (zero bogus `is_a("Here", "towns Kessel")` edges — Opus §3.3)!
      if (
        assertProj &&
        committedDeclaredEntities.length > 0 &&
        assertProj.sentences.length > 0 &&
        assertProj.sentences.every(s => s.isEntityDeclaration)
      ) {
        outcome = {
          status: 'found',
          count: committedDeclaredEntities.length,
          items: [],
          committedDeclaredEntities,
          committedCompleteDeclaration,
          origin: 'tool.reason-assert'
        }
        break
      }

      const rawSubjHint = resolveWireText(call.args?.subject)
      const rawObjHint = resolveWireText(call.args?.object)
      const rawPropHint = call.args?.prop && call.args.prop !== 'arg.none' ? resolveWireText(call.args.prop) : ''
      if (rawPropHint && kb?.warmComparativeTerm) {
        await kb.warmComparativeTerm(rawPropHint)
      }
      const resolvedAssert = await resolveReasonAssertFromClause({
        rel: call.args?.rel,
        polarity: call.args?.polarity,
        weight: call.args?.weight,
        subject: rawSubjHint,
        object: rawObjHint,
        prop: rawPropHint,
        reading,
        reasonState: rs,
        sessionState,
        cs: kb?.commonsense,
        kb
      })
      let subj = resolvedAssert.subject
      const obj = resolvedAssert.object
      const prop = resolvedAssert.prop
      if (prop && kb?.warmComparativeTerm) {
        await kb.warmComparativeTerm(prop)
      }
      if (obj && kb?.classifyValueSemantics) {
        await kb.classifyValueSemantics(obj)
      }
      if (!subj || !obj) {
        outcome = {
          status: 'rejected',
          reason: resolvedAssert.ungroundedMergedAssert ? 'cross-clause-merged-assert-rejected' : 'missing-assert-subject-or-object',
          origin: 'tool.reason-assert'
        }
      } else {
        // Resolve anaphoric subject ("it", "he", "she") across unified store when `rs.lastSubject` is absent
        if (ANAPHOR_WORDS.has(subj.trim().toLowerCase()) && !rs.lastSubject) {
          const unified = unifiedActiveFacts(sessionState, kb)
          const latestRole = [...unified].reverse().find(f => Boolean(f.role))
          if (latestRole?.role) subj = latestRole.role
        }
        // Preserve coordinated second endpoints ("A is connected to B and C" -> both (A,B) and (A,C)!)
        const relClean = String(resolvedAssert.rel ?? '').replace(/^rel\./, '')
        const rawEndpoints =
          !resolvedAssert.antecedents && !resolvedAssert.binaryRel && (relClean === 'connected_to' || /\s+and\s+/i.test(obj))
            ? extractCoordinatedEndpoints(reading, obj)
            : [obj]
        const endpoints =
          relClean === 'connected_to'
            ? rawEndpoints.filter(ep => {
                const sameEp =
                  String(ep ?? '').trim().toLowerCase() === String(subj ?? '').trim().toLowerCase()
                if (!sameEp) return true
                return Array.isArray(reading) && reading.some(w => /^(?:itself|themselves|myself|yourself|himself|herself)$/i.test(String(w?.text ?? '')))
              })
            : rawEndpoints
        const targetObjs = endpoints.length ? endpoints : relClean === 'connected_to' ? [] : [obj]

        const addedPremises = []
        let anyDuplicate = false
        if (targetObjs.length === 0) {
          outcome = {
            status: 'rejected',
            reason: 'ungrounded-self-loop-edge',
            origin: 'tool.reason-assert'
          }
          break
        }
        for (const singleObj of targetObjs) {
          const res = applyReasonAssert(
            rs,
            {
              rel: resolvedAssert.rel,
              polarity: resolvedAssert.polarity,
              weight: resolvedAssert.weight,
              subject: subj,
              object: singleObj,
              ...(prop ? {prop} : {}),
              ...(resolvedAssert.antecedents ? {antecedents: resolvedAssert.antecedents} : {}),
              ...(resolvedAssert.antecedentFreeVar ? {antecedentFreeVar: true} : {}),
              ...(resolvedAssert.targetEntity ? {targetEntity: resolvedAssert.targetEntity} : {}),
              ...(resolvedAssert.fromGender ? {fromGender: resolvedAssert.fromGender} : {}),
              ...(resolvedAssert.toGender ? {toGender: resolvedAssert.toGender} : {}),
              ...(resolvedAssert.ruleQuantifier ? {ruleQuantifier: resolvedAssert.ruleQuantifier} : {}),
              ...(resolvedAssert.existentialObj ? {existentialObj: true} : {}),
              ...(resolvedAssert.binaryRel
                ? {
                    binaryRel: resolvedAssert.binaryRel,
                    binarySubj: resolvedAssert.binarySubj || subj,
                    binaryObj: resolvedAssert.binaryObj || singleObj
                  }
                : {}),
              ...(resolvedAssert.relativeClauses ? {relativeClauses: resolvedAssert.relativeClauses} : {})
            },
            {cs: kb?.commonsense, turn: turnIndex}
          )
          rs = res.reason
          if (res.premise) addedPremises.push(res.premise)
          if (res.duplicate) anyDuplicate = true
        }

        for (const sib of resolvedAssert.siblingAssertions ?? []) {
          const sibRes = applyReasonAssert(rs, sib, {cs: kb?.commonsense, turn: turnIndex})
          rs = sibRes.reason
          if (sibRes.premise) addedPremises.push(sibRes.premise)
        }

        // Retract any superseded `sessionState.facts` entry on world-scope positive place/work/schedule assertions!
        const retractedFactIds = []
        if ((rs.scope?.mode ?? 'world') === 'world' && String(resolvedAssert.polarity ?? 'mod.pos') !== 'mod.neg') {
          const effSubj = addedPremises[0]?.rawSubject || subj
          for (const f of sessionState?.facts ?? []) {
            if (!f || f.retracted || !f.role) continue
            if (!entityMatchesRole(f, effSubj) && cleanRoleKey(f.role) !== cleanRoleKey(effSubj)) continue
            const sameCat =
              (['at_loc', 'moves_to'].includes(relClean) && ['location', 'place', 'city'].includes(f.field)) ||
              (relClean === 'holds_at' && ['schedule', 'day', 'time'].includes(f.field)) ||
              (relClean === 'is_a' && f.field === 'work')
            if (sameCat) retractedFactIds.push(f.id)
          }
        }

        outcome = {
          status: 'found',
          count: addedPremises.length,
          duplicate: anyDuplicate && addedPremises.length <= 1,
          items: addedPremises,
          ...(committedDeclaredEntities.length ? {committedDeclaredEntities} : {}),
          ...(committedCompleteDeclaration ? {committedCompleteDeclaration} : {}),
          ...(committedStorySentences.length ? {committedStorySentences} : {}),
          ...(retractedFactIds.length ? {retractedFactIds} : {}),
          originalHints: {
            rel: call.args?.rel,
            subject: rawSubjHint,
            object: rawObjHint,
            ...(rawPropHint ? {prop: rawPropHint} : {})
          },
          ...(resolvedAssert.resolutions.length ? {resolutions: resolvedAssert.resolutions} : {}),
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
      const rawSubjHint = resolveWireText(call.args?.subject)
      const rawObjHint = call.args?.object && call.args.object !== 'arg.none' ? resolveWireText(call.args.object) : ''
      const rawPropHint = call.args?.prop && call.args.prop !== 'arg.none' ? resolveWireText(call.args.prop) : ''
      const resolvedQuery = await resolveReasonQueryFromClause({
        op: call.args?.op,
        rel: call.args?.rel,
        subject: rawSubjHint,
        object: rawObjHint,
        prop: rawPropHint,
        reading,
        reasonState: rs,
        sessionState,
        cs: kb?.commonsense,
        kb
      })
      const subj = resolvedQuery.subject
      const obj = resolvedQuery.object
      const prop = resolvedQuery.prop
      const proj = projectPartReading(reading)
      const isWhQuestion = proj.sentences.some(s => Boolean(s.isWhQuestion))
      const kFacts = typeof workingMemory?.knowledgeFacts === 'function' ? workingMemory.knowledgeFacts() : []
      const cleanRelQ = String(resolvedQuery.rel ?? '').replace(/^rel\./, '')
      const declNodes =
        workingMemory?.declaredNodes ??
        activeDeclaredEntities(sessionState, proj.declaredEntities)
      const isCompleteDecl = Boolean(
        workingMemory?.completeDeclaredNetwork ||
        activeCompleteDeclaredNetwork(sessionState, proj.isCompleteDeclaration)
      )
      let queryReasonState = rs
      if (Array.isArray(resolvedQuery.inlineKinshipPremises) && resolvedQuery.inlineKinshipPremises.length > 0) {
        for (const ikp of resolvedQuery.inlineKinshipPremises) {
          queryReasonState = applyReasonAssert(queryReasonState, ikp, {cs: kb?.commonsense, turn: turnIndex}).reason
        }
      }
      const solved = solveReasonQuery(
        queryReasonState,
        {
          op: resolvedQuery.op,
          rel: resolvedQuery.rel,
          subject: subj,
          object: obj,
          prop,
          ...(resolvedQuery.binaryQueryRel ? {binaryQueryRel: resolvedQuery.binaryQueryRel} : {})
        },
        {
          cs: kb?.commonsense,
          knowledgeFacts: kFacts,
          isWhQuestion,
          sessionState,
          ...(cleanRelQ === 'connected_to'
            ? {
                graphObjective: resolvedQuery.graphObjective || '',
                explicitStepsUnit: Boolean(resolvedQuery.explicitStepsUnit),
                declaredNodes: declNodes,
                closedWorld: isCompleteDecl
              }
            : {}),
          nestedBeliefAgents: resolvedQuery.nestedBeliefAgents ?? null,
          strictRuleWorld: Boolean(resolvedQuery.strictRuleWorld),
          queryNegated: resolvedQuery.queryNegated,
          existentialQueryObj: Boolean(resolvedQuery.existentialQueryObj)
        }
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
        originalHints: {
          op: call.args?.op,
          rel: call.args?.rel,
          subject: rawSubjHint,
          ...(rawObjHint ? {object: rawObjHint} : {}),
          ...(rawPropHint ? {prop: rawPropHint} : {})
        },
        ...(resolvedQuery.resolutions.length ? {resolutions: resolvedQuery.resolutions} : {}),
        origin: 'tool.reason-query'
      }
      break
    }
    case 'tool.reason-calc': {
      let opA = resolveCalcOperand(call.args?.a, rs)
      let opB = resolveCalcOperand(call.args?.b, rs)
      const calcResolutions = []
      const calcOpNorm = String(call.args?.op ?? '').replace(/^calcop\./, '')
      if (Array.isArray(reading) && reading.length > 0) {
        const proj = projectPartReading(reading)
        if ((calcOpNorm === 'time_add' || calcOpNorm === 'time_diff') && proj.clocks.length === 1) {
          const clkEntry = proj.clocks[0]
          const clk = clkEntry.clock
          const clkSpanToks = new Set(
            String(clkEntry.spanText ?? '')
              .toLowerCase()
              .split(/\s+/)
              .map(t => t.replace(/^[.,;:!?]+|[.,;:!?]+$/g, ''))
              .filter(Boolean)
          )
          const matchesClockSubjectOrSubtoken = rawOpnd => {
            if (typeof rawOpnd !== 'string') return false
            const lowOp = rawOpnd.trim().toLowerCase()
            if (!lowOp || parseClockTime(lowOp)) return false
            if (clkSpanToks.has(lowOp)) return true
            return proj.clauses.some(
              cl =>
                cl.subjectNP &&
                String(cl.subjectNP.rawText ?? '')
                  .toLowerCase()
                  .replace(/^(?:the|a|an)\s+/, '')
                  .trim() === lowOp
            )
          }
          if (matchesClockSubjectOrSubtoken(opA)) {
            calcResolutions.push({slot: 'a', from: String(opA), to: clk.formatted, evidence: 'strong:clause-clock-span'})
            opA = {isStructuredQuantity: true, value: clk.totalMinutes, amount: clk.totalMinutes, unit: 'clock', scale: 'clock', clockMeta: clk, subject: String(opA)}
          } else if (matchesClockSubjectOrSubtoken(opB)) {
            calcResolutions.push({slot: 'b', from: String(opB), to: clk.formatted, evidence: 'strong:clause-clock-span'})
            opB = {isStructuredQuantity: true, value: clk.totalMinutes, amount: clk.totalMinutes, unit: 'clock', scale: 'clock', clockMeta: clk, subject: String(opB)}
          }
        }
        // Enrich bare single-number `literal.*` duration operands on `time_add` / `time_diff` with their
        // syntactic time unit (`"95"` -> `"95 minutes"`), and mark partitive fraction literals (`"third"` in
        // `"a third of them"`) on `add` / `sub` when `"of"` appears in the reading!
        const enrichUtteranceCalcLiteral = (rawOpnd, slotName) => {
          if (typeof rawOpnd !== 'string') return rawOpnd
          const trimmed = rawOpnd.trim()
          if (!trimmed || parseClockTime(trimmed)) return rawOpnd
          if (calcOpNorm === 'add' || calcOpNorm === 'sub') {
            const pf = parseFractionPhrase(trimmed)
            if (pf && !pf.hadPartitiveOf) {
              const hasPartitiveInReading = proj.nominalMentions.some(m => m.marker === 'of')
              if (hasPartitiveInReading) {
                return `${trimmed} of them`
              }
            }
          }
          if (calcOpNorm !== 'time_add' && calcOpNorm !== 'time_diff') return rawOpnd
          if (!/^[+-]?\d+(?:\.\d+)?$/.test(trimmed)) return rawOpnd
          const numVal = Number(trimmed)
          const matchingNums = proj.numbers.filter(
            n => !n.isFraction && !n.isPercent && !n.isRate && Math.abs(n.value - numVal) < 1e-9 && n.unit && n.scale === 'time'
          )
          if (matchingNums.length === 1) {
            const mn = matchingNums[0]
            const enriched = `${trimmed} ${mn.unit}`
            calcResolutions.push({slot: slotName, from: trimmed, to: enriched, evidence: 'strong:syntactic-number-unit'})
            return enriched
          }
          return rawOpnd
        }
        opA = enrichUtteranceCalcLiteral(opA, 'a')
        opB = enrichUtteranceCalcLiteral(opB, 'b')
      }
      const bindingCheck = validateReasonCalcBinding({
        opRaw: call.args?.op,
        rawIdA: call.args?.a,
        rawIdB: call.args?.b,
        opA,
        opB,
        wireById,
        reading
      })
      const calc = bindingCheck.ok
        ? computeReasonCalc(call.args?.op, opA, opB)
        : {ok: false, error: bindingCheck.error}
      if (!calc.ok) {
        outcome = {status: 'rejected', reason: calc.error, origin: 'tool.reason-calc'}
      } else {
        const verdictId = `verdict.${stepNumber}`
        const valueId = `v${stepNumber}`
        const leftId = stripAt(call.args?.a ?? '')
        const rightId = stripAt(call.args?.b ?? '')
        const leftRec = rs.values?.[leftId] ?? null
        const rightRec = rs.values?.[rightId] ?? null
        const priorNotes = [...(leftRec?.chainNotes ?? []), ...(rightRec?.chainNotes ?? [])]
        const stepSym =
          calc.op === 'add' || calc.op === 'time_add'
            ? '+'
            : calc.op === 'sub' || calc.op === 'time_diff'
              ? '−'
              : calc.op === 'mul'
                ? '×'
                : calc.op === 'div'
                  ? '÷'
                  : calc.op
        const fmtOpnd = (opnd, rec) => {
          if (rec?.subject) return `${rec.subject} (${rec.amount}${rec.unit && rec.unit !== 'clock' ? ' ' + rec.unit : ''})`
          if (typeof opnd === 'object' && opnd.isStructuredQuantity) {
            return opnd.subject
              ? `${opnd.subject} (${opnd.amount}${opnd.unit && opnd.unit !== 'clock' ? ' ' + opnd.unit : ''})`
              : `${opnd.amount}${opnd.unit && opnd.unit !== 'clock' ? ' ' + opnd.unit : ''}`
          }
          return String(opnd)
        }
        const curNote =
          calc.op === 'min' || calc.op === 'max'
            ? calc.tie && calc.tiedSubjects?.length === 2
              ? `${calc.op}(${fmtOpnd(opA, leftRec)}, ${fmtOpnd(opB, rightRec)}) = ${calc.text}`
              : `${calc.op}(${fmtOpnd(opA, leftRec)}, ${fmtOpnd(opB, rightRec)}) → ${calc.text}`
            : `${fmtOpnd(opA, leftRec)} ${stepSym} ${fmtOpnd(opB, rightRec)} = ${calc.text.replace(/\.\s*$/, '')}`
        const chainNotes = [...new Set([...priorNotes, curNote])]
        const explainText = appendCleanParenthetical(calc.text, chainNotes.join('; ')).replace(/\.\s*$/, '')
        const effSources = calc.sources?.length ? calc.sources : ['calculator']
        const effCitations = calc.citations ?? []
        const quantityMeta = calc.quantity
          ? {...calc.quantity, left: leftId, right: rightId}
          : null
        const vRec = {
          kind: 'calc',
          ...calc,
          verdictId,
          valueId,
          left: leftId,
          right: rightId,
          chainNotes,
          explainText,
          sources: effSources,
          citations: effCitations
        }
        rs = {
          ...rs,
          verdicts: {...rs.verdicts, [verdictId]: vRec, [valueId]: vRec},
          values: quantityMeta
            ? {
                ...rs.values,
                [valueId]: {
                  ...vRec,
                  ...quantityMeta
                }
              }
            : rs.values
        }
        outcome = {
          status: 'found',
          verdict: 'value',
          verdictId,
          valueId,
          count: 1,
          items: [vRec],
          ...(quantityMeta ? {quantity: quantityMeta} : {}),
          sources: effSources,
          ...(effCitations.length ? {citations: effCitations} : {}),
          ...(calcResolutions.length ? {resolutions: calcResolutions} : {}),
          origin: 'tool.reason-calc',
          reply: calc.text.endsWith('.') ? calc.text : `${calc.text}.`
        }
      }
      break
    }
    case 'tool.reason-render':
      outcome = executeReasonRender(call, {reasonState: rs, workingMemory, resolveWireText, turnIndex})
      break
    case 'tool.dialog-say': {
      const hasDistress =
        String(call.args?.act ?? '') === 'act.sympathy' && kb?.hasDistressOrNegativeAffect
          ? await kb.hasDistressOrNegativeAffect(reading)
          : true
      outcome = executeDialogSay(call, {sessionState, workingMemory, resolveWireText, reading, turnIndex, hasDistress})
      break
    }
    default:
      outcome = {status: 'rejected', reason: 'unsupported-tool:' + call.type, origin: 'executor'}
  }

  const wires = buildExecutionWires(stepNumber, call, outcome, {wireById})
  return {outcome, reasonState: rs, wires}
}
