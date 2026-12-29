// Step 2 · Retrieval <-> Step 3 · Deduction (`src/cognitive/working-memory.mjs`) — vsaLLM-proposal.md §2.
// Builds `workingMemory` per message part from `sessionState`, `history`, and `knowledgeBase`
// with ZERO diagram/board or personality-profiling references.
// Assigns selectable wire reference IDs (`wm.c1`, `wm.f1`, `wm.d1`, `wm.n1`, `wm.r1`, `wm.offer1`)
// so `vsaLLM` can bind prepared conclusions, ambiguities, pending offers, or missing-info items directly!

import {wire, str, atom} from '../vsa/wires.mjs'
import {activeSessionFacts} from '../tools/session-facts.mjs'
import {solveReasonQuery, emptyReasonState} from '../tools/reasoning.mjs'
import {comparativeOf, convertQuantity, humanizeQuantity, lookupUnit} from '../kb/units.mjs'
import {
  CLOSED_CLASS_WORDS,
  WH_WORDS,
  SHELL_HEADS,
  ANAPHOR_WORDS,
  NON_UNIVERSAL_QUANTS
} from '../kb/grammar.mjs'

const MAX_ROUNDS = 3

const normKey = raw =>
  String(raw ?? '')
    .normalize('NFKC')
    .trim()
    .toLowerCase()
    .replace(/^[.,;:!?()[\]{}"'“”‘’]+|[.,;:!?()[\]{}"'“”‘’]+$/g, '')
    .replace(/\s+/g, ' ')

function readingWords(partReading) {
  const words = []
  for (const rows of Array.isArray(partReading) ? partReading : []) {
    for (const o of rows?.sourceOrder ?? []) {
      if (o?.value) words.push(String(o.value))
    }
  }
  return words
}

function isQuestionReading(partReading) {
  for (const rows of Array.isArray(partReading) ? partReading : []) {
    if ((rows?.sourceOrder ?? []).some(o => o?.ask || o?.value === '?')) return true
    if ((rows?.chunks ?? []).some(c => c?.kind === 'verb' && c.form === 'interrogative')) return true
    if ((rows?.sourceOrder ?? []).some(o => WH_WORDS.has(normKey(o?.value)))) return true
  }
  return false
}

// Step 2a: Retrieve active session facts, quantities/stays, pending offers, open questions, and pronoun referents.
export function retrieveFromSession(sessionState, history, partReading) {
  const currentFactsMap = activeSessionFacts(sessionState)
  const facts = []
  const quantities = []
  const referents = []
  const offers = []
  const doubts = []

  let fIdx = 0
  let rIdx = 0
  let dIdx = 0

  for (const entry of currentFactsMap.values()) {
    const subjLabel = entry.role || (entry.subject === 'user' ? 'visitor' : entry.subject)
    const fRec = {
      id: `wm.f${++fIdx}`,
      subject: subjLabel,
      subjectKey: entry.subject,
      relation: entry.field,
      role: entry.role || '',
      value: entry.value,
      ...(entry.numValue !== undefined ? {numValue: entry.numValue} : {}),
      ...(entry.unit ? {unit: entry.unit} : {}),
      ...(entry.scale ? {scale: entry.scale} : {}),
      ...(entry.canonicalValue !== undefined ? {canonicalValue: entry.canonicalValue} : {}),
      polarity: 'pos',
      quantifier: 'all',
      turn: entry.turn ?? 0,
      origin: 'told',
      source: 'session.facts'
    }
    facts.push(fRec)

    if (entry.numValue !== undefined && Number.isFinite(entry.numValue)) {
      quantities.push({
        subject: entry.role || entry.field,
        field: entry.field,
        value: entry.numValue,
        unit: entry.unit || '',
        scale: entry.scale || 'amount',
        canonicalValue: entry.canonicalValue ?? entry.numValue,
        raw: entry.value,
        turn: entry.turn ?? 0
      })
    }
  }

  // Surface active pending correction offer from sessionState / history (`@wm.offer1`)
  if (sessionState?.pendingOffer) {
    offers.push({
      ...sessionState.pendingOffer,
      id: sessionState.pendingOffer.id || 'wm.offer1'
    })
  }

  // Resolve shell/anaphoric referents ("one", "which one", "them", "both") against multi-role session entities
  const wordsLow = readingWords(partReading).map(normKey)
  const roleEntities = [...new Set(facts.filter(f => f.role).map(f => f.role))]
  if (roleEntities.length >= 2 && wordsLow.some(w => SHELL_HEADS.has(w) || ANAPHOR_WORDS.has(w))) {
    const spanWord = wordsLow.find(w => SHELL_HEADS.has(w) || ANAPHOR_WORDS.has(w)) || 'one'
    referents.push({
      id: `wm.r${++rIdx}`,
      spanLabel: spanWord,
      normSpan: spanWord,
      label: roleEntities.join(', '),
      candidates: roleEntities,
      kind: 'told.group',
      confidence: 'strong',
      source: 'session.facts'
    })
  } else if (roleEntities.length === 1 && wordsLow.some(w => ANAPHOR_WORDS.has(w))) {
    const spanWord = wordsLow.find(w => ANAPHOR_WORDS.has(w))
    referents.push({
      id: `wm.r${++rIdx}`,
      spanLabel: spanWord,
      normSpan: spanWord,
      label: roleEntities[0],
      candidates: roleEntities,
      kind: 'told.entity',
      confidence: 'strong',
      source: 'session.facts'
    })
  }

  // Detect ambiguous singular pronoun reference when 2+ entities exist without a comparative selector
  const hasComparative = wordsLow.some(w => Boolean(comparativeOf(w)))
  const hasReversal = wordsLow.some(w => ['backwards', 'reversed', 'swapped'].includes(w))
  if (
    roleEntities.length >= 2 &&
    !hasComparative &&
    !hasReversal &&
    wordsLow.some(w => ['it', 'that'].includes(w)) &&
    !wordsLow.some(w => roleEntities.map(normKey).includes(w))
  ) {
    doubts.push({
      id: `wm.d${++dIdx}`,
      spanLabel: wordsLow.find(w => ['it', 'that'].includes(w)),
      kind: 'ambiguous-referent',
      candidates: roleEntities,
      reason: `Could refer to ${roleEntities.join(' or ')}.`
    })
  }

  return {
    facts,
    quantities,
    referents,
    offers,
    doubts,
    openQuestion: sessionState?.openQuestion ?? null,
    historyLength: Array.isArray(history) ? history.length : 0
  }
}

// Step 2b: Retrieve relevant sourced facts from `knowledgeBase` for content nominals in the current part.
export async function retrieveFacts(sessionCtx, kb, partReading) {
  const facts = [...sessionCtx.facts]
  const referents = [...sessionCtx.referents]
  const nothings = []
  let fIdx = facts.length
  let rIdx = referents.length

  if (!kb) {
    return {...sessionCtx, facts, referents, nothings, conclusions: []}
  }

  const seenTerms = new Set()
  for (const rows of Array.isArray(partReading) ? partReading : []) {
    const order = rows?.sourceOrder ?? []
    for (const c of rows?.chunks ?? []) {
      if (c?.kind !== 'nominal') continue
      const span = (c.parts ?? []).map(i => order[i]?.value ?? '').join(' ').trim()
      const clean = normKey(span).replace(/^(?:the|a|an)\s+/, '')
      if (!clean || CLOSED_CLASS_WORDS.has(clean) || seenTerms.has(clean)) continue
      seenTerms.add(clean)

      const capCity = kb.commonsense?.capitalCityOf?.(clean)
      if (capCity) {
        facts.push({
          id: `wm.f${++fIdx}`,
          subject: span,
          relation: 'capital',
          value: capCity,
          polarity: 'pos',
          quantifier: 'all',
          origin: 'public',
          source: 'knowledgeBase.places'
        })
        referents.push({
          id: `wm.r${++rIdx}`,
          spanLabel: span,
          normSpan: clean,
          label: span,
          kind: 'public.place',
          confidence: 'strong',
          source: 'knowledgeBase.places'
        })
      }
      const triples = kb.lookupCommonsense?.(clean) ?? []
      for (const t of triples.slice(0, 4)) {
        facts.push({
          id: `wm.f${++fIdx}`,
          subject: t.subject,
          relation: t.rel,
          value: t.object,
          polarity: t.polarity < 0 ? 'neg' : 'pos',
          quantifier: t.isDefault ? 'most' : 'all',
          origin: 'commonsense',
          source: t.source || 'commonsense'
        })
      }
    }
  }

  return {...sessionCtx, facts, referents, nothings, conclusions: []}
}

// Step 3: Symbolic Deduction (`deriveConclusions`) — unit conversions, comparative differences,
// non-universal quantifier guard, unestablished-assessment detection, and taxonomic/commonsense deduction.
// NEVER selects a tool or emits a reply!
export function deriveConclusions(retrieved, kb, partReading, {round = 1} = {}) {
  const conclusions = [...(retrieved.conclusions ?? [])]
  const nothings = [...(retrieved.nothings ?? [])]
  const doubts = [...(retrieved.doubts ?? [])]
  let cIdx = conclusions.length
  let nIdx = nothings.length

  const words = readingWords(partReading)
  const lowWords = words.map(normKey).filter(Boolean)
  const isQuestion = isQuestionReading(partReading)

  // 1. Quantitative & stay-duration comparisons with unit conversion & exact difference ("by three nights").
  // Guard against analytic degree modifiers before an ungrounded open-class adjective (e.g. "more exciting", "more relaxing")!
  let compWord = null
  for (let wi = 0; wi < lowWords.length; wi++) {
    const w = lowWords[wi]
    const cand = comparativeOf(w)
    if (!cand) continue
    if (['more', 'most', 'less', 'least'].includes(w) && wi + 1 < lowWords.length) {
      const next = lowWords[wi + 1]
      if (
        next &&
        !CLOSED_CLASS_WORDS.has(next) &&
        !lookupUnit(next) &&
        !comparativeOf(next) &&
        !['time', 'duration', 'distance', 'length', 'weight', 'mass', 'volume', 'space'].includes(next)
      ) {
        continue
      }
    }
    compWord = cand
    break
  }
  const quantities = retrieved.quantities ?? []
  if (compWord && quantities.length >= 2) {
    // Group compatible quantities by physical scale (e.g. 'duration': nights, days, weeks)
    const compatible = quantities.filter(q => compWord.scales.includes(q.scale))
    if (compatible.length >= 2) {
      const sorted = [...compatible].sort((a, b) =>
        compWord.way === 'down' ? a.canonicalValue - b.canonicalValue : b.canonicalValue - a.canonicalValue
      )
      const top = sorted[0]
      const second = sorted[1]
      const tied = Math.abs(top.canonicalValue - second.canonicalValue) < 1e-9
      const sameUnit = top.unit && top.unit === second.unit
      const finerUnit =
        top.unit && second.unit
          ? top.canonicalValue / Math.max(1e-9, top.value) > second.canonicalValue / Math.max(1e-9, second.value)
            ? second.unit
            : top.unit
          : top.unit || second.unit || ''
      const reportUnit = sameUnit ? top.unit : finerUnit
      const topInReport =
        sameUnit || !reportUnit ? top.value : convertQuantity(top.value, top.unit, reportUnit) ?? top.canonicalValue
      const secInReport =
        sameUnit || !reportUnit ? second.value : convertQuantity(second.value, second.unit, reportUnit) ?? second.canonicalValue
      const diff = Math.round(Math.abs(topInReport - secInReport) * 1e6) / 1e6
      const premises = sorted.map(q => `${q.subject}: ${humanizeQuantity(q.value, q.unit, {prose: true})}`)

      if (tied) {
        conclusions.push({
          id: `wm.c${++cIdx}`,
          verdict: 'tie',
          subject: `${top.subject}, ${second.subject}`,
          rel: top.field || 'quantity',
          answer: 'tie',
          unit: reportUnit,
          diff: 0,
          scope: 'told',
          explanation: `It is a tie between ${top.subject} and ${second.subject} (${humanizeQuantity(topInReport, reportUnit, {prose: true})} each).`,
          sources: ['told'],
          premises
        })
      } else {
        const diffText = humanizeQuantity(diff, reportUnit, {prose: true})
        const winQty = humanizeQuantity(top.value, top.unit, {prose: true})
        const secQtyFull = humanizeQuantity(second.value, second.unit, {prose: true})
        const secDisplay = sameUnit ? secQtyFull.split(' ')[0] : secQtyFull
        conclusions.push({
          id: `wm.c${++cIdx}`,
          verdict: 'value',
          subject: top.subject,
          rel: top.field || 'duration',
          answer: top.subject,
          winner: top.subject,
          runnerUp: second.subject,
          winnerValue: topInReport,
          runnerUpValue: secInReport,
          surfaceWinnerQty: winQty,
          surfaceRunnerUpQty: secDisplay,
          runnerUpUnit: second.unit,
          unit: reportUnit,
          diff,
          scope: 'told',
          shortAnswer: `${top.subject}, by ${diffText}.`,
          explanation: `${top.subject}. ${winQty[0].toUpperCase() + winQty.slice(1)} there, compared with ${secDisplay} in ${second.subject}.`,
          sources: ['told'],
          premises
        })
      }
    } else if (isQuestion) {
      const distinctScales = [...new Set(quantities.map(q => q.scale).filter(Boolean))]
      if (distinctScales.length >= 2) {
        nothings.push({
          id: `wm.n${++nIdx}`,
          spanLabel: compWord.label,
          normSpan: compWord.label,
          reason: 'incompatible-units',
          knownKind: distinctScales.join('-vs-'),
          detail: `Those measurements use incompatible units (${quantities.map(q => q.unit || q.scale).join(' vs ')}) and cannot be compared directly.`,
          source: 'session.facts'
        })
      }
    }
  }

  // 2. Unestablished personal assessment / unstated relation detection (e.g. "And where was I happier?" when only stay/quantity measurements exist)
  if (isQuestion && conclusions.length === 0 && nothings.length === 0) {
    const qtyFacts = (retrieved.facts ?? []).filter(
      f =>
        f.origin === 'told' &&
        (['stay', 'duration', 'quantity'].includes(f.relation) || f.numValue !== undefined)
    )
    const stayFacts = qtyFacts.filter(f => f.relation === 'stay')
    const happinessFacts = (retrieved.facts ?? []).filter(
      f => f.origin === 'told' && ['happiness', 'feeling', 'preference', 'likes'].includes(f.relation)
    )
    const contentTokens = lowWords.filter(w => !CLOSED_CLASS_WORDS.has(w) && !comparativeOf(w))
    const knownSubjects = new Set((retrieved.facts ?? []).map(f => normKey(f.subject)))
    const ungroundedPredicates = contentTokens.filter(
      w => !knownSubjects.has(w) && !['stay', 'stayed', 'spend', 'spent', 'trip', 'trips', 'visit', 'visits'].includes(w)
    )

    if (qtyFacts.length >= 2 && happinessFacts.length === 0 && ungroundedPredicates.length > 0) {
      const span = ungroundedPredicates.join(' ')
      const isStay = stayFacts.length >= 2
      nothings.push({
        id: `wm.n${++nIdx}`,
        spanLabel: span,
        normSpan: span,
        reason: isStay ? 'unestablished-by-duration' : 'unestablished-by-quantity',
        knownKind: isStay ? 'stay-duration' : 'quantity',
        detail: isStay
          ? 'You told me how long you stayed, but not which trip you enjoyed more.'
          : 'You told me the measurements, but not that personal assessment.',
        source: 'session.facts'
      })
    }
  }

  // 3. Polar deductive / non-universal quantifier check over retrieved facts & commonsense
  if (isQuestion && conclusions.length === 0 && nothings.length === 0 && retrieved.facts?.length) {
    for (const rows of Array.isArray(partReading) ? partReading : []) {
      const order = rows?.sourceOrder ?? []
      const chunks = rows?.chunks ?? []
      const qVerb = chunks.find(c => c.kind === 'verb' && c.form === 'interrogative')
      if (!qVerb) continue
      const subjC = chunks.find(c => c.kind === 'nominal' && c.verb === qVerb.id && c.role === 'subject')
      const compC = chunks.find(
        c => (c.kind === 'nominal' && c.verb === qVerb.id && c.role === 'complement') || (c.kind === 'modifier' && c.verb === qVerb.id)
      )
      if (!subjC || !compC) continue
      const sText = (subjC.parts ?? []).map(i => order[i]?.value ?? '').join(' ').replace(/^(?:the|a|an)\s+/i, '').trim()
      const oText = (compC.parts ?? []).map(i => order[i]?.value ?? '').join(' ').replace(/^(?:the|a|an)\s+/i, '').trim()
      if (!sText || !oText || CLOSED_CLASS_WORDS.has(normKey(sText))) continue

      const nonUniv = retrieved.facts.find(
        f => NON_UNIVERSAL_QUANTS.has(f.quantifier) && normKey(f.value) === normKey(oText)
      )
      if (nonUniv) {
        const pText = `${nonUniv.quantifier} ${nonUniv.subject} ${nonUniv.relation} ${nonUniv.value}`
        conclusions.push({
          id: `wm.c${++cIdx}`,
          verdict: 'unknown',
          subject: sText,
          rel: nonUniv.relation || 'has_prop',
          object: oText,
          answer: 'unknown',
          scope: nonUniv.origin === 'told' ? 'told' : 'public',
          explanation: `I don't know — the premise only says ${nonUniv.quantifier} ${nonUniv.subject}, not all.`,
          sources: [nonUniv.origin || 'session'],
          premises: [pText]
        })
        break
      }

      const solverFacts = retrieved.facts
        .filter(f => (f.quantifier || 'all') === 'all')
        .map(f => ({
          subject: normKey(f.subject),
          rel: f.relation === 'role' ? 'is_a' : f.relation,
          object: normKey(f.value),
          polarity: f.polarity === 'neg' ? -1 : 1,
          weight: 1.0,
          weightLabel: 'all',
          origin: f.origin === 'public' ? 'knowledge' : f.origin === 'commonsense' ? 'commonsense' : 'session',
          source: f.source
        }))
      const solved = solveReasonQuery(
        emptyReasonState(),
        {op: 'rop.check', rel: 'rel.is_a', subject: sText, object: oText},
        {cs: kb?.commonsense, knowledgeFacts: solverFacts}
      )
      if (solved && (solved.verdict === 'yes' || solved.verdict === 'no')) {
        conclusions.push({
          id: `wm.c${++cIdx}`,
          verdict: solved.verdict,
          subject: sText,
          rel: solved.rel || 'is_a',
          object: oText,
          answer: solved.verdict,
          scope: (solved.sources ?? []).includes('session') ? 'told' : 'public',
          explanation: (solved.steps ?? []).join('; '),
          sources: solved.sources ?? ['solver'],
          premises: solved.steps ?? []
        })
        break
      }
    }
  }

  return {
    ...retrieved,
    conclusions,
    nothings,
    doubts,
    round
  }
}

// Build selectable `@wm.*` wires so vsaLLM can point to them directly in Step 4 Decision!
export function buildSelectableWorkingMemoryWires(wm) {
  if (!wm) return []
  const wires = []
  for (const o of wm.offers ?? []) {
    wires.push(
      wire(
        o.id,
        'wm.offer',
        atom('kind', o.kind || 'replace'),
        str('summary', o.summary || o.question || '')
      )
    )
  }
  for (const c of (wm.conclusions ?? []).slice(0, 4)) {
    wires.push(
      wire(
        c.id,
        'wm.conclusion',
        atom('verdict', c.verdict || 'unknown'),
        str('subject', c.subject || ''),
        str('rel', c.rel || ''),
        str('answer', c.answer || ''),
        ...(c.unit ? [str('unit', c.unit)] : []),
        ...(c.diff !== undefined ? [atom('diff', String(c.diff))] : []),
        atom('scope', c.scope || 'public')
      )
    )
  }
  for (const d of (wm.doubts ?? []).slice(0, 3)) {
    wires.push(
      wire(
        d.id,
        'wm.doubt',
        str('spanLabel', d.spanLabel || ''),
        atom('kind', d.kind || 'ambiguity'),
        str('reason', d.reason || '')
      )
    )
  }
  for (const n of (wm.nothings ?? []).slice(0, 3)) {
    wires.push(
      wire(
        n.id,
        'wm.nothing',
        str('spanLabel', n.spanLabel || ''),
        atom('reason', n.reason || 'no-records')
      )
    )
  }
  for (const r of (wm.referents ?? []).slice(0, 4)) {
    wires.push(
      wire(
        r.id,
        'wm.referent',
        str('spanLabel', r.spanLabel || ''),
        str('label', r.label || ''),
        atom('kind', r.kind || 'told')
      )
    )
  }
  for (const f of (wm.facts ?? []).slice(0, 6)) {
    wires.push(
      wire(
        f.id,
        'wm.fact',
        str('subject', f.subject || ''),
        str('relation', f.relation || ''),
        str('value', f.value || ''),
        ...(f.unit ? [str('unit', f.unit)] : []),
        atom('origin', f.origin || 'told')
      )
    )
  }
  return wires
}

export function summarizeWorkingMemory(wm) {
  if (!wm) return []
  const out = []
  const firstConc = (wm.conclusions ?? [])[0]
  if (firstConc) {
    out.push(
      wire(
        'inf.sum.conclusion',
        'inferred.summary',
        atom('kind', 'conclusion'),
        atom('verdict', firstConc.verdict || 'unknown'),
        atom('scope', firstConc.scope || 'public')
      )
    )
  }
  for (const [idx, n] of (wm.nothings ?? []).slice(0, 2).entries()) {
    out.push(
      wire(
        'inf.sum.nothing.' + (idx + 1),
        'inferred.summary',
        atom('kind', 'nothing'),
        atom('reason', n.reason || 'no-records'),
        atom('knownKind', n.knownKind || 'none')
      )
    )
  }
  const hasDoubt = (wm.doubts ?? []).length > 0
  const hasOffer = (wm.offers ?? []).length > 0
  const hasRef = (wm.referents ?? []).length > 0
  const hasCalc = (wm.conclusions ?? []).some(c => c.diff !== undefined)
  if (hasDoubt || hasOffer || hasRef || hasCalc) {
    out.push(
      wire(
        'inf.sum.turn',
        'inferred.summary',
        atom('kind', 'turn'),
        atom('calc', hasCalc ? 'true' : 'false'),
        atom('hasDoubt', hasDoubt ? 'true' : 'false'),
        atom('hasOffer', hasOffer ? 'true' : 'false'),
        atom('hasRef', hasRef ? 'true' : 'false')
      )
    )
  }
  return out
}

function footprint(wm) {
  return JSON.stringify([
    (wm.referents ?? []).map(r => `${r.normSpan}|${r.label}`),
    (wm.facts ?? []).map(f => `${f.subject}|${f.relation}|${f.value}`),
    (wm.conclusions ?? []).map(c => `${c.verdict}|${c.subject}|${c.answer}|${c.diff ?? ''}`),
    (wm.nothings ?? []).map(n => `${n.normSpan}|${n.reason}`),
    (wm.doubts ?? []).map(d => `${d.spanLabel}|${d.kind}`),
    (wm.offers ?? []).map(o => o.id)
  ])
}

export async function buildWorkingMemory({
  sessionState,
  history = [],
  partReading = [],
  kb = null,
  enableDeduction = true
} = {}) {
  let sessionCtx = retrieveFromSession(sessionState, history, partReading)
  let wm = await retrieveFacts(sessionCtx, kb, partReading)
  let prev = ''
  let round = 0
  const unresolved = []

  if (enableDeduction) {
    while (round < MAX_ROUNDS) {
      round++
      wm = deriveConclusions(wm, kb, partReading, {round})
      const cur = footprint(wm)
      if (cur === prev) break
      prev = cur
      if (round === MAX_ROUNDS) {
        unresolved.push({reason: 'round-limit', limit: MAX_ROUNDS})
      }
    }
  }

  const selectableWires = buildSelectableWorkingMemoryWires(wm)
  const summaryWires = summarizeWorkingMemory(wm)

  function knowledgeFacts() {
    return (wm.facts ?? [])
      .filter(f => (f.quantifier || 'all') === 'all')
      .map(f => ({
        subject: normKey(f.subject),
        rel: f.relation === 'role' ? 'is_a' : f.relation,
        object: normKey(f.value),
        polarity: f.polarity === 'neg' ? -1 : 1,
        weight: 1.0,
        weightLabel: 'all',
        origin: f.origin === 'public' ? 'knowledge' : f.origin === 'commonsense' ? 'commonsense' : 'session',
        source: f.source
      }))
  }

  return Object.freeze({
    ...wm,
    rounds: round,
    deductionEnabled: Boolean(enableDeduction),
    unresolved: Object.freeze(unresolved),
    selectableWires: Object.freeze(selectableWires),
    summaryWires: Object.freeze(summaryWires),
    knowledgeFacts
  })
}
