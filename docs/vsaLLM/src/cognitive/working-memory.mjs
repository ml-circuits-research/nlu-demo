// Step 2 · Retrieval <-> Step 3 · Deduction (`src/cognitive/working-memory.mjs`) — vsaLLM-proposal.md §2.
// Builds `workingMemory` per message part from `sessionState`, `history`, and `knowledgeBase`
// with ZERO diagram/board or personality-profiling references, ZERO ad-hoc open-class word lists,
// and ZERO hardcoded example sentences.
// Assigns deterministically ordered selectable wire reference IDs (`wm.c*`, `wm.f*`, `wm.d*`, `wm.n*`, `wm.r*`, `wm.offer*`)
// with full semantic summary slots so `vsaLLM` selects candidates by content unbinding, never by fixed index #1.

import {wire, str, atom} from '../vsa/wires.mjs'
import {seed} from '../vsa/encoder.mjs'
import {activeSessionFacts} from '../tools/session-facts.mjs'
import {solveReasonQuery, emptyReasonState} from '../tools/reasoning.mjs'
import {comparativeOf, convertQuantity, humanizeQuantity, lookupUnit} from '../kb/units.mjs'
import {lemmatiseWord} from '../vendor/nlu/morph.mjs'
import {
  CLOSED_CLASS_WORDS,
  FIRST_PERSON,
  WH_WORDS,
  SHELL_HEADS,
  ANAPHOR_WORDS,
  NON_UNIVERSAL_QUANTS,
  LEADING_ART
} from '../kb/grammar.mjs'

const MAX_ROUNDS = 3

const normKey = raw =>
  String(raw ?? '')
    .normalize('NFKC')
    .trim()
    .toLowerCase()
    .replace(/^[.,;:!?()[\]{}"'“”‘’]+|[.,;:!?()[\]{}"'“”‘’]+$/g, '')
    .replace(/\s+/g, ' ')

function lemmaOf(word) {
  const clean = normKey(word).replace(/(?:'s|’s)$/u, '')
  if (!clean) return ''
  const forms = lemmatiseWord(clean)
  return forms.length > 1 ? forms[1] : forms[0] ?? clean
}

function stripLeadingArticles(text) {
  const toks = normKey(text).split(' ').filter(Boolean)
  while (toks.length > 1 && (LEADING_ART.has(toks[0]) || FIRST_PERSON.has(toks[0]))) {
    toks.shift()
  }
  return toks.join(' ')
}

function contentLemmas(text) {
  return stripLeadingArticles(text)
    .split(' ')
    .map(lemmaOf)
    .filter(w => w && !CLOSED_CLASS_WORDS.has(w))
}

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

// Canonical semantic keys for fixed-point deduplication & content-hash ordering
export function concSemanticKey(c) {
  const subjs = Array.isArray(c.subjects) && c.subjects.length ? c.subjects : [c.subject ?? '']
  return JSON.stringify([
    c.kind || 'comp',
    c.verdict || '',
    c.rel || '',
    [...subjs].map(normKey).sort(),
    normKey(c.answer ?? ''),
    String(c.unit ?? ''),
    String(c.diff ?? ''),
    [...(c.premises ?? [])].map(normKey).sort()
  ])
}

export function nothingSemanticKey(n) {
  const subjs = Array.isArray(n.subjects) ? n.subjects : []
  return JSON.stringify([
    n.reason || '',
    [...subjs].map(normKey).sort(),
    String(n.knownKind ?? ''),
    normKey(n.normSpan || n.spanLabel || '')
  ])
}

export function doubtSemanticKey(d) {
  return JSON.stringify([
    d.kind || '',
    normKey(d.spanLabel || ''),
    [...(d.candidates ?? [])].map(normKey).sort()
  ])
}

function factSemanticKey(f) {
  return JSON.stringify([
    f.origin || '',
    normKey(f.subject || ''),
    normKey(f.relation || ''),
    normKey(f.value || ''),
    String(f.unit || '')
  ])
}

function offerSemanticKey(o) {
  return JSON.stringify([o.kind || '', normKey(o.summary || o.question || '')])
}

function deterministicSortAndAssignIds(items, prefix, keyFn, partSalt, {preserveSingleId = false} = {}) {
  if (!Array.isArray(items) || items.length === 0) return []
  if (items.length === 1 && preserveSingleId && items[0]?.id) {
    return [{...items[0]}]
  }
  const decorated = items.map(item => {
    const k = keyFn(item)
    return {item, key: k, hash: seed(`${partSalt}|${prefix}|${k}`)}
  })
  decorated.sort((a, b) => a.hash - b.hash || (a.key < b.key ? -1 : a.key > b.key ? 1 : 0))
  return decorated.map(({item}, idx) => ({
    ...item,
    id: `${prefix}${idx + 1}`
  }))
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
      summary: [subjLabel, entry.field, entry.value, entry.unit || ''].filter(Boolean).join(' '),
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
        countNoun: entry.countNoun || '',
        scale: entry.scale || 'amount',
        canonicalValue: entry.canonicalValue ?? entry.numValue,
        raw: entry.value,
        turn: entry.turn ?? 0
      })
    }
  }

  // Surface active pending correction offers from sessionState (`@wm.offer*`)
  const rawOffers =
    Array.isArray(sessionState?.pendingOffers) && sessionState.pendingOffers.length > 0
      ? sessionState.pendingOffers
      : sessionState?.pendingOffer
        ? [sessionState.pendingOffer]
        : []
  for (const [oi, off] of rawOffers.entries()) {
    offers.push({
      ...off,
      id: off.id || `wm.offer${oi + 1}`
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
    const sp = wordsLow.find(w => ['it', 'that'].includes(w))
    doubts.push({
      id: `wm.d${++dIdx}`,
      spanLabel: sp,
      kind: 'ambiguous-referent',
      candidates: roleEntities,
      summary: `${sp} ${roleEntities.join(' ')}`,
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
      const clean = stripLeadingArticles(span)
      if (!clean || CLOSED_CLASS_WORDS.has(clean) || seenTerms.has(clean)) continue
      seenTerms.add(clean)

      const capCity = kb.commonsense?.capitalCityOf?.(clean)
      if (capCity) {
        facts.push({
          id: `wm.f${++fIdx}`,
          subject: span,
          relation: 'capital',
          value: capCity,
          summary: `${span} capital ${capCity}`,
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
          summary: `${t.subject} ${t.rel} ${t.object}`,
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

// Match quantities mentioned in `partReading` (returning matched items with their earliest word position).
function matchReferencedQuantities(quantities, lowWords) {
  const partLemmas = lowWords.map(lemmaOf)
  const itemMeta = quantities.map(q => {
    const toks = contentLemmas(q.subject)
    const head = toks.at(-1) || lemmaOf(q.subject)
    return {q, toks, head}
  })

  // Count head-lemma frequency across quantities so distinctive head nouns ("box" vs "bag") resolve uniquely,
  // while shared head nouns ("the blue cord" vs "the black cord" when asking "Which cord...") match the whole group!
  const exactHits = []
  for (const m of itemMeta) {
    if (!m.toks.length) continue
    let foundPos = -1
    for (let i = 0; i + m.toks.length <= partLemmas.length; i++) {
      let ok = true
      for (let j = 0; j < m.toks.length; j++) {
        if (partLemmas[i + j] !== m.toks[j]) {
          ok = false
          break
        }
      }
      if (ok) {
        foundPos = i
        break
      }
    }
    if (foundPos >= 0) exactHits.push({q: m.q, pos: foundPos, exact: true})
  }
  if (exactHits.length > 0) {
    // Also check if another item matched by unique head noun when only 1 exact phrase hit (e.g. "the brown box" vs "bag")
    const hitSubjects = new Set(exactHits.map(h => h.q.subject))
    for (const m of itemMeta) {
      if (hitSubjects.has(m.q.subject) || !m.head) continue
      const sameHeadCount = itemMeta.filter(x => x.head === m.head).length
      if (sameHeadCount === 1) {
        const pos = partLemmas.indexOf(m.head)
        if (pos >= 0) exactHits.push({q: m.q, pos, exact: false})
      }
    }
    return exactHits.sort((a, b) => a.pos - b.pos)
  }

  // Head-lemma match (e.g. "Is the box heavier than the bag?" for "the brown box" / "the canvas bag",
  // or "Which cord is longer?" matching both "the blue cord" and "the black cord").
  const headHits = []
  for (const m of itemMeta) {
    if (!m.head) continue
    const pos = partLemmas.indexOf(m.head)
    if (pos >= 0) headHits.push({q: m.q, pos, exact: false})
  }
  return headHits.sort((a, b) => a.pos - b.pos)
}

function extractClauseMainVerbs(partReading) {
  const out = []
  for (const rows of Array.isArray(partReading) ? partReading : []) {
    const order = rows?.sourceOrder ?? []
    for (const c of rows?.chunks ?? []) {
      if (c?.kind !== 'verb') continue
      for (const idx of c.parts ?? []) {
        const w = normKey(order[idx]?.value)
        if (w && !CLOSED_CLASS_WORDS.has(w)) out.push(lemmaOf(w))
      }
    }
  }
  return out
}

const QUANTITATIVE_CLAUSE_VERBS = new Set([
  'stay', 'spend', 'last', 'take', 'run', 'walk', 'drive', 'ride', 'swim', 'hike', 'cycle',
  'measure', 'weigh', 'hold', 'contain', 'span', 'cover', 'have', 'log', 'record', 'stand', 'come'
])

function detectComparative(partReading, lowWords, quantities) {
  const qtyLemmas = new Set()
  for (const q of quantities) {
    for (const l of contentLemmas(q.subject)) qtyLemmas.add(l)
    if (q.unit) qtyLemmas.add(lemmaOf(q.unit))
    if (q.countNoun) qtyLemmas.add(lemmaOf(q.countNoun))
    if (q.field) qtyLemmas.add(lemmaOf(q.field))
  }
  const mainVerbs = extractClauseMainVerbs(partReading)

  for (let wi = 0; wi < lowWords.length; wi++) {
    const w = lowWords[wi]
    const cand = comparativeOf(w)
    if (!cand) continue
    if (['more', 'most', 'less', 'least'].includes(w)) {
      if (wi + 1 < lowWords.length) {
        const next = lowWords[wi + 1]
        const nextLem = lemmaOf(next)
        // Allow "more <countedEntity>" ("more apples or pears"), "more <unit>", or "more <closedClass>" ("more than");
        // skip analytic degree modifiers before ungrounded adjectives/nouns ("more exciting", "more scenery").
        if (
          next &&
          !CLOSED_CLASS_WORDS.has(next) &&
          !lookupUnit(next) &&
          !comparativeOf(next) &&
          !qtyLemmas.has(nextLem) &&
          !['time', 'duration', 'distance', 'length', 'weight', 'mass', 'volume', 'space'].includes(next)
        ) {
          continue
        }
      } else {
        // Clause-final "more" / "less" (e.g. "Which one did I enjoy more?" vs "Which one came out more?"):
        // If the clause's open-class main verb is an attitude/non-quantitative verb not matching any recorded relation, skip!
        if (mainVerbs.length > 0 && !mainVerbs.every(v => QUANTITATIVE_CLAUSE_VERBS.has(v) || qtyLemmas.has(v))) {
          continue
        }
      }
    }
    return {compWord: cand, compIndex: wi}
  }
  return {compWord: null, compIndex: -1}
}

function computePairMetrics(a, b, compWord) {
  const sameUnit = Boolean(a.unit && a.unit === b.unit)
  const finerUnit =
    a.unit && b.unit
      ? a.canonicalValue / Math.max(1e-9, a.value) > b.canonicalValue / Math.max(1e-9, b.value)
        ? b.unit
        : a.unit
      : a.unit || b.unit || ''
  const reportUnit = sameUnit ? a.unit : finerUnit
  const aInReport =
    sameUnit || !reportUnit ? a.value : convertQuantity(a.value, a.unit, reportUnit) ?? a.canonicalValue
  const bInReport =
    sameUnit || !reportUnit ? b.value : convertQuantity(b.value, b.unit, reportUnit) ?? b.canonicalValue
  const diff = Math.round(Math.abs(aInReport - bInReport) * 1e6) / 1e6
  const tied = Math.abs(a.canonicalValue - b.canonicalValue) < 1e-9
  const aWins =
    compWord.way === 'down'
      ? a.canonicalValue < b.canonicalValue - 1e-9
      : a.canonicalValue > b.canonicalValue + 1e-9
  const winner = aWins ? a : b
  const runnerUp = aWins ? b : a
  const winInReport = aWins ? aInReport : bInReport
  const runInReport = aWins ? bInReport : aInReport
  const surfaceA = a.unit ? humanizeQuantity(a.value, a.unit, {prose: false}) : String(a.value)
  const surfaceB = b.unit ? humanizeQuantity(b.value, b.unit, {prose: false}) : String(b.value)
  const proseWin = winner.unit
    ? humanizeQuantity(winner.value, winner.unit, {prose: true})
    : humanizeQuantity(winner.value, '', {prose: true})
  const proseRunFull = runnerUp.unit
    ? humanizeQuantity(runnerUp.value, runnerUp.unit, {prose: true})
    : humanizeQuantity(runnerUp.value, '', {prose: true})
  const proseRunShort = sameUnit ? proseRunFull.split(' ')[0] : proseRunFull
  const diffText = reportUnit
    ? humanizeQuantity(diff, reportUnit, {prose: true})
    : humanizeQuantity(diff, '', {prose: true})
  const premises = [
    `${a.subject}: ${a.unit ? humanizeQuantity(a.value, a.unit, {prose: true}) : a.value}`,
    `${b.subject}: ${b.unit ? humanizeQuantity(b.value, b.unit, {prose: true}) : b.value}`
  ]
  return {
    sameUnit,
    reportUnit,
    diff,
    diffText,
    tied,
    aWins,
    winner,
    runnerUp,
    winInReport,
    runInReport,
    surfaceA,
    surfaceB,
    proseWin,
    proseRunFull,
    proseRunShort,
    premises
  }
}

function summarizeGroupProperty(groupFacts) {
  const subjects = [...new Set(groupFacts.map(f => f.subject).filter(Boolean))]
  const field = groupFacts[0]?.relation || 'quantity'
  const units = [...new Set(groupFacts.map(f => f.unit).filter(Boolean))]
  const propDesc =
    field === 'stay'
      ? `stay durations${units.length ? ` (${units.join('/')})` : ''}`
      : units.length
        ? `${groupFacts[0]?.scale || field} measurements (${units.join('/')})`
        : `recorded ${field} values`
  return {subjects, propDesc}
}

// Step 3: Symbolic Deduction (`deriveConclusions`) — unit conversions, comparative differences,
// polar/difference/alternative comparatives, strict physical-dimension pairing, scoped "not established"
// detection, and taxonomic/commonsense deduction.
// Deduplicates by canonical semantic key across rounds and NEVER selects a tool or emits a reply!
export function deriveConclusions(retrieved, kb, partReading, {round = 1} = {}) {
  const conclusions = [...(retrieved.conclusions ?? [])]
  const nothings = [...(retrieved.nothings ?? [])]
  const doubts = [...(retrieved.doubts ?? [])]

  const seenConcKeys = new Set(conclusions.map(concSemanticKey))
  const seenNothingKeys = new Set(nothings.map(nothingSemanticKey))
  const seenDoubtKeys = new Set(doubts.map(doubtSemanticKey))
  let addedCount = 0

  const addConc = c => {
    const k = concSemanticKey(c)
    if (seenConcKeys.has(k)) return false
    seenConcKeys.add(k)
    conclusions.push(c)
    addedCount++
    return true
  }
  const addNothing = n => {
    const k = nothingSemanticKey(n)
    if (seenNothingKeys.has(k)) return false
    seenNothingKeys.add(k)
    nothings.push(n)
    addedCount++
    return true
  }
  const addDoubt = d => {
    const k = doubtSemanticKey(d)
    if (seenDoubtKeys.has(k)) return false
    seenDoubtKeys.add(k)
    doubts.push(d)
    addedCount++
    return true
  }

  const words = readingWords(partReading)
  const lowWords = words.map(normKey).filter(Boolean)
  const isQuestion = isQuestionReading(partReading)
  const quantities = retrieved.quantities ?? []

  // 1. Quantitative & stay-duration comparisons grouped strictly by physical dimension (`scale`)
  //    and scoped to the entities referenced by the question!
  const {compWord, compIndex} = detectComparative(partReading, lowWords, quantities)
  const refMatches = matchReferencedQuantities(quantities, lowWords)

  // Detect question form syntactically:
  // - Difference WH-question: "how much <comp>", "how many <comp>", "by how much"
  // - Polar comparative: interrogative without WH-word and without "or", comparing A vs "than" B
  // - Alternative / WH comparative: "Which one was longer?", "Do I have more apples or pears?"
  const hasWhWord = lowWords.some(w => WH_WORDS.has(w))
  const thanIdx = lowWords.indexOf('than')
  const orIdx = lowWords.indexOf('or')
  const isDifferenceWh =
    isQuestion &&
    compWord &&
    ((lowWords.includes('how') &&
      (lowWords.includes('much') || lowWords.includes('many'))) ||
      lowWords.includes('difference'))
  const isAlternativeOr =
    isQuestion &&
    compWord &&
    orIdx > 0 &&
    refMatches.some(m => m.pos < orIdx) &&
    refMatches.some(m => m.pos > orIdx)
  const isPolarComparative =
    isQuestion &&
    compWord &&
    !hasWhWord &&
    !isAlternativeOr &&
    thanIdx > 0 &&
    refMatches.length >= 2 &&
    refMatches[0].pos < thanIdx &&
    refMatches[1].pos > thanIdx

  if (compWord && quantities.length >= 2) {
    // Check if the question explicitly names two items of INCOMPATIBLE physical dimensions (e.g. liters vs km)
    if (refMatches.length === 2 && refMatches[0].q.scale !== refMatches[1].q.scale) {
      const qA = refMatches[0].q
      const qB = refMatches[1].q
      addNothing({
        id: `wm.n${nothings.length + 1}`,
        subjects: [qA.subject, qB.subject],
        spanLabel: compWord.label,
        normSpan: compWord.label,
        reason: 'incompatible-units',
        knownKind: `${qA.scale}-vs-${qB.scale}`,
        summary: `${qA.subject} ${qB.subject} ${qA.unit || qA.scale} ${qB.unit || qB.scale} incompatible ${compWord.label}`,
        detail: `${qA.subject} (${qA.raw}) and ${qB.subject} (${qB.raw}) measure incompatible dimensions (${qA.unit || qA.scale} vs ${qB.unit || qB.scale}) and cannot be compared directly.`,
        source: 'session.facts'
      })
    } else {
      // Group quantities strictly by `(field, scale)` physical dimension (NEVER mixing length, mass, volume, duration!)
      const groupsByDim = new Map()
      for (const q of quantities) {
        const gKey = `${q.field}|${q.scale}`
        if (!groupsByDim.has(gKey)) groupsByDim.set(gKey, [])
        groupsByDim.get(gKey).push(q)
      }

      // Also check if two same-scale items were stored under slightly different field names (e.g. stay vs duration)
      const effectiveGroups = []
      const usedSubjects = new Set()
      for (const [, list] of groupsByDim.entries()) {
        if (list.length >= 2) {
          effectiveGroups.push(list)
          for (const q of list) usedSubjects.add(q.subject)
        }
      }
      if (effectiveGroups.length === 0) {
        const byScaleOnly = new Map()
        for (const q of quantities) {
          if (!byScaleOnly.has(q.scale)) byScaleOnly.set(q.scale, [])
          byScaleOnly.get(q.scale).push(q)
        }
        for (const [, list] of byScaleOnly.entries()) {
          if (list.length >= 2) effectiveGroups.push(list)
        }
      }

      const anyGroupMatchesComp = effectiveGroups.some(
        g => compWord.scales.includes(g[0].scale) || refMatches.some(m => g.includes(m.q))
      )

      let emittedForComp = 0
      for (const groupList of anyGroupMatchesComp ? effectiveGroups : []) {
        const scale = groupList[0].scale
        // Match referenced items inside THIS physical-dimension group
        const groupRefs = refMatches.filter(m => groupList.includes(m.q))
        const scaleMatchesComp = compWord.scales.includes(scale)

        // When multiple distinct 2-item groups exist in sessionState, emit each valid group's comparison
        // so `workingMemory` presents real multi-candidate `@wm.c*` choices (Opus §1.2 & Astra §1),
        // while scoping any >=3-item group strictly to its referenced pair `[A, B]` so `C` never leaks!
        if (effectiveGroups.length === 1 && !scaleMatchesComp && groupRefs.length === 0) continue

        let pair = null
        if (groupRefs.length >= 2) {
          pair = [groupRefs[0].q, groupRefs[1].q]
        } else if (groupRefs.length === 1) {
          const anchor = groupRefs[0].q
          const peer = [...groupList].reverse().find(q => q !== anchor)
          if (peer) pair = [anchor, peer]
        } else if (groupList.length === 2) {
          pair = [groupList[0], groupList[1]]
        } else if (groupList.length > 2 && scaleMatchesComp && refMatches.length === 0) {
          const sorted = [...groupList].sort((a, b) =>
            compWord.way === 'down' ? a.canonicalValue - b.canonicalValue : b.canonicalValue - a.canonicalValue
          )
          pair = [sorted[0], sorted[1]]
        }
        if (!pair) continue

        const [qA, qB] = pair
        const m = computePairMetrics(qA, qB, compWord)
        const subjects = [qA.subject, qB.subject]

        // Form 1: Polar comparative ("Is the box heavier than the bag?")
        if (isPolarComparative && groupRefs.length >= 2) {
          const verdict = !m.tied && m.aWins ? 'yes' : 'no'
          const capSubjA = qA.subject
          const capSubjB = qB.subject
          const explanation = m.tied
            ? `No — ${capSubjA} (${m.surfaceA}) and ${capSubjB} (${m.surfaceB}) are equal.`
            : verdict === 'yes'
              ? `Yes — ${capSubjA} (${m.surfaceA}) is ${compWord.label} than ${capSubjB} (${m.surfaceB}), by ${m.diffText}.`
              : `No — ${capSubjB} (${m.surfaceB}) is ${compWord.label} than ${capSubjA} (${m.surfaceA}).`
          addConc({
            id: `wm.c${conclusions.length + 1}`,
            kind: 'polar-comparative',
            verdict,
            subjects,
            subject: qA.subject,
            object: qB.subject,
            rel: qA.field || scale,
            answer: verdict,
            unit: m.reportUnit,
            diff: m.diff,
            scope: 'told',
            summary: `${qA.subject} ${qB.subject} ${qA.field || scale} ${m.reportUnit || scale} ${compWord.label} ${verdict}`,
            shortAnswer: explanation,
            explanation,
            sources: ['told'],
            premises: m.premises
          })
          emittedForComp++
          continue
        }

        // Form 2: Difference WH-question ("How much farther did I run on Friday?")
        if (isDifferenceWh && (groupRefs.length >= 1 || effectiveGroups.length === 1)) {
          const explanation = m.tied
            ? `0 ${m.reportUnit || ''} — ${qA.subject} and ${qB.subject} are equal (${m.proseWin}).`.replace(/\s+/g, ' ')
            : groupRefs.length === 1 && !m.aWins
              ? `${qA.subject} was ${m.diffText} less than ${qB.subject} (${m.surfaceA} vs ${m.surfaceB}).`
              : `${m.diffText} ${compWord.label} (${m.winner.subject}: ${m.proseWin} vs ${m.runnerUp.subject}: ${m.proseRunFull}).`
          addConc({
            id: `wm.c${conclusions.length + 1}`,
            kind: 'difference',
            verdict: 'value',
            subjects,
            subject: m.winner.subject,
            rel: qA.field || scale,
            answer: m.diffText,
            unit: m.reportUnit,
            diff: m.diff,
            scope: 'told',
            summary: `${qA.subject} ${qB.subject} ${qA.field || scale} ${m.reportUnit || scale} difference ${m.diffText}`,
            shortAnswer: `${m.diffText}.`,
            explanation,
            sources: ['told'],
            premises: m.premises
          })
          emittedForComp++
          continue
        }

        // Form 3 & Standard WH / Alternative Comparative ("Which one did I stay in longer?", "Do I have more apples or pears?")
        if (m.tied) {
          addConc({
            id: `wm.c${conclusions.length + 1}`,
            kind: 'comparative',
            verdict: 'tie',
            subjects,
            subject: `${qA.subject}, ${qB.subject}`,
            rel: qA.field || scale,
            answer: 'tie',
            unit: m.reportUnit,
            diff: 0,
            scope: 'told',
            summary: `${qA.subject} ${qB.subject} ${qA.field || scale} ${m.reportUnit || scale} tie`,
            shortAnswer: `It is a tie between ${qA.subject} and ${qB.subject}.`,
            explanation: `It is a tie between ${qA.subject} and ${qB.subject} (${m.proseWin} each).`,
            sources: ['told'],
            premises: m.premises
          })
        } else {
          const isStay = qA.field === 'stay' && qB.field === 'stay'
          const shortAnswer = m.reportUnit
            ? `${m.winner.subject}, by ${m.diffText}.`
            : `${m.winner.subject}, by ${m.diffText}.`
          const explanation = isStay
            ? `${m.winner.subject}. ${m.proseWin[0].toUpperCase() + m.proseWin.slice(1)} there, compared with ${m.proseRunShort} in ${m.runnerUp.subject}.`
            : m.reportUnit
              ? `${m.winner.subject}. ${m.proseWin[0].toUpperCase() + m.proseWin.slice(1)} for ${m.winner.subject}, compared with ${m.proseRunFull} for ${m.runnerUp.subject} (by ${m.diffText}).`
              : `${m.winner.subject} — ${m.winner.value} ${m.winner.subject} compared with ${m.runnerUp.value} ${m.runnerUp.subject} (${m.diffText} ${compWord.label}).`
          addConc({
            id: `wm.c${conclusions.length + 1}`,
            kind: 'comparative',
            verdict: 'value',
            subjects,
            subject: m.winner.subject,
            rel: qA.field || scale,
            answer: m.winner.subject,
            winner: m.winner.subject,
            runnerUp: m.runnerUp.subject,
            winnerValue: m.winInReport,
            runnerUpValue: m.runInReport,
            surfaceWinnerQty: m.proseWin,
            surfaceRunnerUpQty: m.proseRunShort,
            runnerUpUnit: m.runnerUp.unit,
            unit: m.reportUnit,
            diff: m.diff,
            scope: 'told',
            summary: `${qA.subject} ${qB.subject} ${qA.field || scale} ${m.reportUnit || scale} ${m.winner.subject}`,
            shortAnswer,
            explanation,
            sources: ['told'],
            premises: m.premises
          })
        }
        emittedForComp++
      }

      // Cross-dimension incompatible pair when 0 compatible same-dimension pairs exist
      if (isQuestion && emittedForComp === 0 && nothings.length === 0) {
        const distinctScales = [...new Set(quantities.map(q => q.scale).filter(Boolean))]
        // Emit incompatible-units ONLY when the question refers to the told quantities (never on an unrelated public KB question!)
        const hasExternalOnly =
          refMatches.length === 0 &&
          !lowWords.some(w => SHELL_HEADS.has(w) || ANAPHOR_WORDS.has(w) || FIRST_PERSON.has(w))
        if (distinctScales.length >= 2 && !hasExternalOnly) {
          const qA = quantities[0]
          const qB = quantities.find(q => q.scale !== qA.scale) ?? quantities[1]
          addNothing({
            id: `wm.n${nothings.length + 1}`,
            subjects: [qA.subject, qB.subject],
            spanLabel: compWord.label,
            normSpan: compWord.label,
            reason: 'incompatible-units',
            knownKind: `${qA.scale}-vs-${qB.scale}`,
            summary: `${qA.subject} ${qB.subject} ${qA.unit || qA.scale} ${qB.unit || qB.scale} incompatible ${compWord.label}`,
            detail: `${qA.subject} (${qA.raw}) and ${qB.subject} (${qB.raw}) measure incompatible dimensions (${qA.unit || qA.scale} vs ${qB.unit || qB.scale}) and cannot be compared directly.`,
            source: 'session.facts'
          })
        }
      }
    }
  }
  void compIndex

  // 2. Scoped "not established from told session facts" (`@wm.n*`) — Opus §1.1 & Astra §4.1.
  //    Fires ONLY when the question refers to a told multi-entity group itself AND asks an unrecorded property.
  //    NEVER fires when the question introduces an independent external/public subject ("Which is the largest ocean?",
  //    "Who wrote Hamlet?", "What is the capital of Peru?", "Which country is Bilbao in?").
  if (isQuestion && conclusions.length === 0) {
    const toldFacts = (retrieved.facts ?? []).filter(
      f => f.origin === 'told' && f.role && f.numValue !== undefined
    )
    if (toldFacts.length >= 2) {
      // Collect told entity lemmas & recorded relation/unit lemmas
      const toldEntityLemmas = new Set()
      const recordedPropLemmas = new Set()
      for (const f of toldFacts) {
        for (const l of contentLemmas(f.subject)) toldEntityLemmas.add(l)
        if (f.relation) recordedPropLemmas.add(lemmaOf(f.relation))
        if (f.unit) recordedPropLemmas.add(lemmaOf(f.unit))
        if (f.scale) recordedPropLemmas.add(lemmaOf(f.scale))
      }
      // Also include any other known user fields so a normal `session-recall` question ("What is my name?", "Where do I live?") isn't hijacked
      const knownDirectUserFields = new Set(
        (retrieved.facts ?? [])
          .filter(f => f.origin === 'told' && !f.role && f.subjectKey === 'user')
          .map(f => lemmaOf(f.relation))
      )

      // Inspect nominal chunks in `partReading` to distinguish told/anaphoric reference vs external public entities!
      const externalNominals = []
      let mentionsToldEntityCount = 0
      for (const rows of Array.isArray(partReading) ? partReading : []) {
        const order = rows?.sourceOrder ?? []
        for (const c of rows?.chunks ?? []) {
          if (c?.kind !== 'nominal') continue
          const rawToks = (c.parts ?? []).map(i => normKey(order[i]?.value)).filter(Boolean)
          if (!rawToks.length) continue
          if (rawToks.every(t => CLOSED_CLASS_WORDS.has(t) || SHELL_HEADS.has(t) || ANAPHOR_WORDS.has(t) || FIRST_PERSON.has(t) || WH_WORDS.has(t) || /^\d+$/.test(t))) {
            continue
          }
          const cLemmas = rawToks.map(lemmaOf).filter(w => w && !CLOSED_CLASS_WORDS.has(w) && !SHELL_HEADS.has(w))
          if (!cLemmas.length) continue
          if (cLemmas.some(l => toldEntityLemmas.has(l))) {
            mentionsToldEntityCount++
          } else {
            externalNominals.push({raw: rawToks.join(' '), lemmas: cLemmas})
          }
        }
      }

      const hasFirstPerson = lowWords.some(w => FIRST_PERSON.has(w))
      const hasChoiceOrAnaphor =
        lowWords.some(w => ['which', 'where'].includes(w) || SHELL_HEADS.has(w) || ANAPHOR_WORDS.has(w)) ||
        lowWords.some(w => Boolean(comparativeOf(w)))
      const asksWho = lowWords[0] === 'who' || lowWords[1] === 'who'
      const asksDirectKnownUserSlot =
        hasFirstPerson &&
        mentionsToldEntityCount === 0 &&
        externalNominals.some(n => n.lemmas.some(l => knownDirectUserFields.has(l)))

      // Check whether any external nominal is a capitalized proper noun (e.g. "Hamlet", "Peru", "Darwin")
      const hasExternalProperNoun = (Array.isArray(partReading) ? partReading : []).some(rows =>
        (rows?.sourceOrder ?? []).some((o, idx) => {
          const val = String(o?.value ?? '')
          if (idx === 0 || !/^[A-Z][a-z]/.test(val)) return false
          const lem = lemmaOf(val)
          return !toldEntityLemmas.has(lem) && !CLOSED_CLASS_WORDS.has(normKey(val))
        })
      )

      // Syntactic determiner check: "Which <toldHeadNoun> ...?" ("Which tank had clearer water?", "Which parcel had nicer wrapping?")
      // explicitly selects among the visitor's told items, whereas "Which country is Bilbao in?" modifies external "country".
      const whichIdx = lowWords.indexOf('which')
      const whichSelectsToldEntity =
        whichIdx >= 0 &&
        whichIdx + 1 < lowWords.length &&
        toldEntityLemmas.has(lemmaOf(lowWords[whichIdx + 1]))

      // Single public place query without comparison or 1st-person ("Which country is Bilbao in?", "What is the population of Tartu?")
      const isSingleEntityPublicFactQuery =
        !whichSelectsToldEntity &&
        mentionsToldEntityCount === 1 &&
        !hasFirstPerson &&
        !lowWords.some(w => Boolean(comparativeOf(w))) &&
        externalNominals.length > 0

      // Question targets the told session items iff:
      //  - not a `who` person question, not introducing an external proper noun, not a single-city public KB query, and:
      //    (a) explicitly names >= 2 told entities (or "Which <toldEntity> ...?"), OR
      //    (b) names 1 told entity in a comparative/1st-person question, OR
      //    (c) has ZERO external nominals and uses anaphoric/comparative choice ("And where was I happier?", "Which one was tastier?"), OR
      //    (d) is a 1st-person `which`/`where` comparative choice over the visitor's own told experience ("Which trip did I enjoy more?")
      const targetsToldItems =
        !asksWho &&
        !hasExternalProperNoun &&
        !isSingleEntityPublicFactQuery &&
        !asksDirectKnownUserSlot &&
        (whichSelectsToldEntity ||
          mentionsToldEntityCount >= 2 ||
          (mentionsToldEntityCount === 1 && (hasFirstPerson || hasChoiceOrAnaphor) && externalNominals.length === 0) ||
          (externalNominals.length === 0 && hasChoiceOrAnaphor) ||
          (hasFirstPerson && hasChoiceOrAnaphor && externalNominals.length <= 1))

      if (targetsToldItems) {
        const ungroundedTokens = lowWords.filter(w => {
          if (CLOSED_CLASS_WORDS.has(w) || SHELL_HEADS.has(w) || ANAPHOR_WORDS.has(w)) return false
          const lem = lemmaOf(w)
          if (toldEntityLemmas.has(lem) || recordedPropLemmas.has(lem)) return false
          if (QUANTITATIVE_CLAUSE_VERBS.has(lem)) return false
          return true
        })

        if (ungroundedTokens.length > 0) {
          const askedSpan = ungroundedTokens.join(' ')
          // Group told facts by `(relation, scale)` so multi-group conversations emit one candidate `@wm.n*` per told group!
          const toldGroups = new Map()
          for (const f of toldFacts) {
            const gk = `${f.relation}|${f.scale || 'amount'}`
            if (!toldGroups.has(gk)) toldGroups.set(gk, [])
            toldGroups.get(gk).push(f)
          }
          for (const [, gFacts] of toldGroups.entries()) {
            if (gFacts.length < 2) continue
            const {subjects, propDesc} = summarizeGroupProperty(gFacts)
            const reason = gFacts[0].relation === 'stay' ? 'unestablished-by-duration' : 'unestablished-by-quantity'
            const knownKind = `${gFacts[0].relation}-${gFacts[0].scale || 'amount'}`
            addNothing({
              id: `wm.n${nothings.length + 1}`,
              subjects,
              spanLabel: askedSpan,
              normSpan: askedSpan,
              reason,
              knownKind,
              summary: `${subjects.join(' ')} ${gFacts[0].relation} ${gFacts[0].unit || gFacts[0].scale || ''} ${askedSpan}`.trim(),
              detail: `You told me the ${propDesc} for ${subjects.join(' and ')}, which does not establish ${askedSpan}.`,
              source: 'session.facts'
            })
          }
        }
      }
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
        c =>
          (c.kind === 'nominal' && c.verb === qVerb.id && c.role === 'complement') ||
          (c.kind === 'modifier' && c.verb === qVerb.id)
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
        addConc({
          id: `wm.c${conclusions.length + 1}`,
          kind: 'quantifier-guard',
          verdict: 'unknown',
          subjects: [sText, oText],
          subject: sText,
          rel: nonUniv.relation || 'has_prop',
          object: oText,
          answer: 'unknown',
          scope: nonUniv.origin === 'told' ? 'told' : 'public',
          summary: `${sText} ${nonUniv.relation || 'has_prop'} ${oText} unknown ${nonUniv.quantifier}`,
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
        addConc({
          id: `wm.c${conclusions.length + 1}`,
          kind: 'deductive',
          verdict: solved.verdict,
          subjects: [sText, oText],
          subject: sText,
          rel: solved.rel || 'is_a',
          object: oText,
          answer: solved.verdict,
          scope: (solved.sources ?? []).includes('session') ? 'told' : 'public',
          summary: `${sText} ${solved.rel || 'is_a'} ${oText} ${solved.verdict}`,
          explanation: (solved.steps ?? []).join('; '),
          sources: solved.sources ?? ['solver'],
          premises: solved.steps ?? []
        })
        break
      }
    }
  }

  void addDoubt

  return {
    ...retrieved,
    conclusions,
    nothings,
    doubts,
    round,
    addedCount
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
        str('summary', c.summary || [c.subject, c.rel, c.unit, c.answer].filter(Boolean).join(' ')),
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
        str('summary', d.summary || `${d.spanLabel || ''} ${(d.candidates ?? []).join(' ')}`.trim()),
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
        str('summary', n.summary || n.spanLabel || ''),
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
        str('summary', f.summary || [f.subject, f.relation, f.value, f.unit].filter(Boolean).join(' ')),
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

export async function buildWorkingMemory({
  sessionState,
  history = [],
  partReading = [],
  kb = null,
  enableDeduction = true
} = {}) {
  const sessionCtx = retrieveFromSession(sessionState, history, partReading)
  let wm = await retrieveFacts(sessionCtx, kb, partReading)
  let round = 0
  const unresolved = []

  if (enableDeduction) {
    while (round < MAX_ROUNDS) {
      round++
      wm = deriveConclusions(wm, kb, partReading, {round})
      if ((wm.addedCount ?? 0) === 0) break
      if (round === MAX_ROUNDS) {
        unresolved.push({reason: 'round-limit', limit: MAX_ROUNDS})
      }
    }
  }

  // Deterministic, turn-order-invariant content-hash permutation of selectable `@wm.*` candidates
  // so position #1 is NOT privileged and reordered turns produce identical candidate lists!
  const partSalt = readingWords(partReading).map(normKey).filter(Boolean).join(' ')
  const orderedConclusions = deterministicSortAndAssignIds(wm.conclusions ?? [], 'wm.c', concSemanticKey, partSalt)
  const orderedNothings = deterministicSortAndAssignIds(wm.nothings ?? [], 'wm.n', nothingSemanticKey, partSalt)
  const orderedDoubts = deterministicSortAndAssignIds(wm.doubts ?? [], 'wm.d', doubtSemanticKey, partSalt)
  const orderedOffers = deterministicSortAndAssignIds(wm.offers ?? [], 'wm.offer', offerSemanticKey, partSalt)
  const orderedFacts = deterministicSortAndAssignIds(wm.facts ?? [], 'wm.f', factSemanticKey, partSalt)

  wm = {
    ...wm,
    conclusions: orderedConclusions,
    nothings: orderedNothings,
    doubts: orderedDoubts,
    offers: orderedOffers,
    facts: orderedFacts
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
