// Step 2 · Retrieval <-> Step 3 · Deduction (`src/cognitive/working-memory.mjs`) — vsaLLM-proposal.md §2.
// Builds `workingMemory` per message part from `sessionState`, `history`, and `knowledgeBase`
// with ZERO diagram/board or personality-profiling references, ZERO ad-hoc open-class word lists,
// and ZERO hardcoded example sentences.
// Assigns deterministically ordered selectable wire reference IDs (`wm.c*`, `wm.f*`, `wm.d*`, `wm.n*`, `wm.r*`, `wm.offer*`)
// with full semantic summary slots so `vsaLLM` selects candidates by content unbinding, never by fixed index #1.

import {wire, atom, ref, get} from '../vsa/wires.mjs'
import {seed} from '../vsa/encoder.mjs'
import {spans} from '../vsa/words.mjs'
import {normalizeDialogueLabels, REASON_RELS, WM_SEM_CATS} from '../tools/menu.mjs'
import {activeSessionFacts, unifiedActiveFacts, extractPreparedFactCandidates} from '../tools/session-facts.mjs'
import {solveReasonQuery, ensureReasonState, applyReasonAssert} from '../tools/reasoning.mjs'
import {
  comparativeOf,
  convertQuantity,
  humanizeQuantity,
  humanizeNumber,
  lookupUnit,
  parseClockTime,
  formatClockMinutes,
  parseEntityDesignator,
  isEntityDesignator,
  unitDimensionOf,
  parseQuantityPhrase
} from '../kb/units.mjs'
import {
  lookupComparativeAxis,
  lookupKinshipTerm,
  lookupSpatialRelation,
  parseSpatialComplement,
  canonicalizeSpatialEntity
} from '../kb/lexicon.mjs'
import {
  buildPartInputWires,
  detectSentenceAct,
  partHasEntityDesignator,
  extractReadingClauses,
  extractCoordinatedEndpoints,
  extractEmbeddedKinshipRelations,
  extractConjunctiveRulesFromReading,
  extractFramingAndRelationalTarget,
  extractChoiceListFrame,
  projectPartReading
} from './reading.mjs'
import {activeDeclaredEntities} from './state.mjs'
import {
  deduceStoryArithmetic,
  deduceNarrativeEventOrder,
  deduceMultiTurnSpatial
} from './story-deduction.mjs'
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
  if (forms.length > 1) {
    const f1 = forms[1]
    if ((/([bgmnprt])\1$/u.test(f1) || /[aeiou][a-z]+ll$/u.test(f1)) && forms.includes(f1.slice(0, -1))) {
      return f1.slice(0, -1)
    }
    return f1
  }
  return forms[0] ?? clean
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
    const order = rows?.sourceOrder ?? []
    if (order.some(o => o?.ask || o?.value === '?')) return true
    if ((rows?.chunks ?? []).some(c => c?.kind === 'verb' && c.form === 'interrogative')) return true
    if (order.some(o => WH_WORDS.has(normKey(o?.value)))) return true
    const headLow = order.slice(0, 8).map(o => normKey(o?.value))
    if (headLow.includes('true') && headLow.includes('false') && order.some(o => o?.listSep === ':')) return true
  }
  const {embeddedClaim} = extractFramingAndRelationalTarget(partReading)
  if (embeddedClaim?.isTruthFrame) return true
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
    f.candidate ? 'candidate' : f.origin || '',
    normKey(f.owner || f.subject || ''),
    normKey(f.field || f.relation || ''),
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

// Step 2a: Retrieve active unified session facts, quantities/stays, reasonState premises, pending offers, open questions, and pronoun referents.
export async function retrieveFromSession(sessionState, history, partReading, kb = null) {
  const unifiedFacts = unifiedActiveFacts(sessionState, kb)
  const currentFactsMap = activeSessionFacts(sessionState)
  const rs = ensureReasonState(sessionState?.reasonState)
  const facts = []
  const quantities = []
  const clockTimes = []
  const referents = []
  const offers = []
  const doubts = []

  let fIdx = 0
  let rIdx = 0
  let dIdx = 0
  const seenFactKeys = new Set()

  const allSourceEntries = [...currentFactsMap.values()]
  for (const uf of unifiedFacts) {
    if (uf.fromPremiseId) allSourceEntries.push(uf)
  }

  for (const entry of allSourceEntries) {
    const subjLabel = entry.role || (entry.subject === 'user' ? 'visitor' : entry.subject)
    const fRec = {
      id: `wm.f${++fIdx}`,
      owner: subjLabel,
      field: entry.field,
      subject: subjLabel,
      subjectKey: entry.subject,
      relation: entry.field,
      role: entry.role || '',
      aliases: entry.aliases ? [...entry.aliases] : [],
      value: entry.value,
      ...(entry.numValue !== undefined ? {numValue: entry.numValue} : {}),
      unit: entry.unit || '',
      ...(entry.countNoun ? {countNoun: entry.countNoun} : {}),
      ...(entry.scale ? {scale: entry.scale} : {}),
      ...(entry.canonicalValue !== undefined ? {canonicalValue: entry.canonicalValue} : {}),
      ...(entry.deltaSign !== undefined ? {deltaSign: entry.deltaSign, deltaRole: entry.deltaRole} : {}),
      summary: [subjLabel, ...(entry.aliases ?? []), entry.field, entry.value, entry.unit || ''].filter(Boolean).join(' '),
      polarity: 'pos',
      quantifier: 'all',
      turn: entry.turnIndex ?? entry.turn ?? 0,
      turnIndex: entry.turnIndex ?? entry.turn ?? 0,
      factSeq: entry.factSeq ?? 0,
      toldFactId: entry.toldFactId || entry.id,
      factKind: entry.kind || 'personal',
      isVisitorSelf: Boolean(entry.isVisitorSelf ?? (!entry.role && (entry.subject || 'user') === 'user')),
      origin: 'told',
      source: entry.fromPremiseId ? 'session.premise' : 'session.facts'
    }
    seenFactKeys.add(`${normKey(fRec.subject)}|${normKey(fRec.relation)}|${normKey(fRec.value)}|pos`)
    facts.push(fRec)

    const clk = parseClockTime(entry.value)
    if (clk) {
      clockTimes.push({
        subject: entry.role || entry.field || 'time',
        field: entry.field,
        clock: clk,
        turn: entry.turn ?? 0
      })
    }

    if (entry.numValue !== undefined && Number.isFinite(entry.numValue)) {
      quantities.push({
        subject: entry.role || entry.field,
        field: entry.field,
        value: entry.numValue,
        unit: entry.unit || '',
        countNoun: entry.countNoun || '',
        scale: entry.scale || 'amount',
        canonicalValue: entry.canonicalValue ?? entry.numValue,
        deltaSign: entry.deltaSign ?? null,
        deltaRole: entry.deltaRole ?? null,
        raw: entry.value,
        turn: entry.turn ?? 0
      })
    }
  }

  // Prepare complete structured `wm.fact` candidates for declarative told statements in `partReading` (Opus §3.1)
  const rawPreparedCandidates = await extractPreparedFactCandidates(partReading, sessionState, kb)
  const preparedFacts = []
  for (const cand of rawPreparedCandidates) {
    const dedupK = `${normKey(cand.owner)}|${normKey(cand.field)}|${normKey(cand.value)}|candidate`
    if (seenFactKeys.has(dedupK)) continue
    seenFactKeys.add(dedupK)
    const rec = {
      ...cand,
      id: `wm.f${++fIdx}`
    }
    preparedFacts.push(rec)
    facts.push(rec)
  }

  // Extract NP-internal possessive & appositive 3rd-person kinship premise candidates (`CLUTRR` style:
  // "<X>'s <kin>, <Y>...", "<X> and his/her <kin> <Y>...", "<X>'s <kin> <Y>...") into `facts` & `embeddedKinshipPremises`
  // (flagged `isPremiseCandidate: true` so `preparedFacts` for `session-remember` stays 100% pure!).
  const embeddedKinshipPremises = extractEmbeddedKinshipRelations(partReading)
  for (const kin of embeddedKinshipPremises) {
    const dedupK = `${normKey(kin.subject)}|has_prop|${normKey(kin.object)}|${normKey(kin.kinTerm)}|kin-cand`
    if (seenFactKeys.has(dedupK)) continue
    seenFactKeys.add(dedupK)
    facts.push({
      id: `wm.f${++fIdx}`,
      owner: kin.subject,
      subject: kin.subject,
      subjectKey: normKey(kin.subject),
      field: 'has_prop',
      relation: 'has_prop',
      prop: kin.kinTerm,
      kinTerm: kin.kinTerm,
      role: kin.subject,
      aliases: [],
      value: kin.object,
      unit: '',
      semanticCategory: 'kinship',
      summary: kin.summary,
      polarity: 'pos',
      quantifier: 'all',
      origin: 'told',
      source: 'reading.kinship',
      candidate: true,
      isPremiseCandidate: true
    })
  }

  // Also surface active `reasonState.premises` (with negation, quantifiers all/some/none/most, belief scope, connected_to, comparatives!)
  for (const p of rs.premises) {
    if (!p || p.retracted || p.superseded) continue
    const subjDisp = p.rawSubject || p.subject
    const objDisp = p.rawObject || p.object
    const polStr = p.polarity < 0 ? 'neg' : 'pos'
    const dedupK = `${normKey(subjDisp)}|${normKey(p.rel)}|${normKey(objDisp)}|${polStr}`
    if (seenFactKeys.has(dedupK)) continue
    seenFactKeys.add(dedupK)
    facts.push({
      id: `wm.f${++fIdx}`,
      subject: subjDisp,
      subjectKey: p.subject,
      relation: p.rel,
      role: subjDisp,
      value: objDisp,
      ...(p.prop ? {prop: p.prop} : {}),
      summary: [p.weightLabel && p.weightLabel !== 'all' ? p.weightLabel : '', subjDisp, polStr === 'neg' ? 'not' : '', p.rel, p.prop || '', objDisp].filter(Boolean).join(' '),
      polarity: polStr,
      quantifier: p.weightLabel || 'all',
      scopeMode: p.scope?.mode || 'world',
      scopeAgent: p.scope?.agent || null,
      turn: p.turnIndex ?? p.turn ?? 0,
      turnIndex: p.turnIndex ?? p.turn ?? 0,
      factSeq: p.factSeq ?? 0,
      toldFactId: p.toldFactId || p.id,
      factKind: 'story',
      isVisitorSelf: false,
      origin: 'told',
      source: 'session.premise'
    })
  }

  // Surface active pending correction offers from sessionState (`@wm.offer*` mapped to stable `offerId`!)
  const rawOffers =
    Array.isArray(sessionState?.pendingOffers) && sessionState.pendingOffers.length > 0
      ? sessionState.pendingOffers
      : sessionState?.pendingOffer
        ? [sessionState.pendingOffer]
        : []
  for (const [oi, off] of rawOffers.entries()) {
    const stableOfferId = off.offerId || off.id || `offer.${oi + 1}`
    offers.push({
      ...off,
      offerId: stableOfferId,
      id: off.id?.startsWith('wm.offer') ? off.id : `wm.offer${oi + 1}`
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
    preparedFacts,
    embeddedKinshipPremises,
    quantities,
    clockTimes,
    referents,
    offers,
    doubts,
    declaredNodes: activeDeclaredEntities(sessionState, projectPartReading(partReading).declaredEntities),
    queryCandidate: projectPartReading(partReading).graphQuery || null,
    reasonState: rs,
    rawSessionState: sessionState ?? null,
    openQuestion: sessionState?.openQuestion ?? null,
    historyLength: Array.isArray(history) ? history.length : 0
  }
}

// Step 2b: Retrieve relevant sourced facts from `knowledgeBase` for content nominals in the current part.
export async function retrieveFacts(sessionCtx, kb, partReading, history = []) {
  const facts = [...sessionCtx.facts]
  const referents = [...sessionCtx.referents]
  const nothings = []
  let fIdx = facts.length
  let rIdx = referents.length

  if (!kb) {
    return {...sessionCtx, facts, referents, nothings, conclusions: []}
  }

  // Collect active told third-party proper names so lowercase ConceptNet common-noun homographs
  // ("Iris" -> flower, "Violet" -> color, "Mason" -> worker, "Amber" -> resin) never pollute proper-name entities!
  const toldProperEntityKeys = new Set()
  for (const f of facts) {
    if (f.origin !== 'told') continue
    for (const h of [f.owner, f.subject, f.role, ...(f.aliases ?? [])]) {
      const s = String(h ?? '').trim()
      if (/^[A-Z]/.test(s)) {
        toldProperEntityKeys.add(normKey(s))
        for (const part of s.split(/\s+/)) {
          if (/^[A-Z][\p{L}'-]+$/u.test(part)) toldProperEntityKeys.add(normKey(part))
        }
      }
    }
  }

  const seenTerms = new Set()
  for (const rows of Array.isArray(partReading) ? partReading : []) {
    const order = rows?.sourceOrder ?? []
    for (const c of rows?.chunks ?? []) {
      if (c?.kind !== 'nominal') continue
      const span = (c.parts ?? []).map(i => order[i]?.value ?? '').join(' ').trim()
      const clean = stripLeadingArticles(span)
      if (seenTerms.has(clean)) continue
      seenTerms.add(clean)
      const headTok = clean.split(/\s+/).at(-1) || ''
      if (headTok && kb.isGenericTopNoun) await kb.isGenericTopNoun(headTok)
      if (/^[A-Z]/.test(span) && toldProperEntityKeys.has(clean)) continue
      if (sessionCtx.facts.some(f => f.origin === 'told') && (await kb.isMetaOrRelationalNoun?.(clean))) continue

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
          owner: t.subject,
          field: t.rel,
          aliases: [],
          unit: '',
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

  // Lexical Retrieval (`WordNet 3.1` + `ConceptNet` via `knowledgeBase`):
  //   1. `antonym_of` / opposite lookups when an antonym question is read
  //   2. `hypernymPathsOf` (`is_a`) enrichment on nominal terms in taxonomic questions
  //   3. `findOddOneOut` candidate over 3..5 listed terms when an odd-one-out question is read
  const partWords = readingWords(partReading)
  const lowPartWords = partWords.map(normKey).filter(Boolean)
  const isQ = isQuestionReading(partReading)
  let oddOneOutCandidate = null
  let choiceConclusion = null
  let cycleConclusion = null
  let hasChoiceOptions = false

  if (isQ) {
    // 0. Choice-List Grounded Relation & Multi-Turn Odd-One-Out Resolution (`verbal_lexicon` & comparisons)
    const choiceFrame = extractChoiceListFrame(partReading, history)
    if (choiceFrame?.options?.length >= 2) hasChoiceOptions = true
    if (choiceFrame && typeof kb.resolveChoiceRelation === 'function' && (choiceFrame.options.length >= 2 || choiceFrame.relationCue === 'odd_one_out')) {
      choiceConclusion = await kb.resolveChoiceRelation(choiceFrame)
    }
    const relConcepts = typeof kb.relationConceptOf === 'function'
      ? (await Promise.all(lowPartWords.map(w => kb.relationConceptOf(w)))).filter(Boolean)
      : []
    const asksAntonym = relConcepts.some(rc => rc.concept === 'antonym')
    const asksCycleNext = relConcepts.some(rc => rc.concept === 'next') || lowPartWords.includes('after') || lowPartWords.includes('before')
    const asksOddOneOut =
      (lowPartWords.includes('odd') && lowPartWords.includes('out')) ||
      (lowPartWords.includes('not') && lowPartWords.includes('belong')) ||
      lowPartWords.includes('outlier') ||
      (lowPartWords.includes('different') && lowPartWords.includes('rest'))

    if (asksCycleNext && typeof kb.nextInCycle === 'function' && typeof kb.isCycleMember === 'function') {
      const cycleItems = []
      for (const w of partWords) {
        const cleanW = String(w ?? '').replace(/[.,;:!?]+$/g, '').trim()
        if (cleanW && (await kb.isCycleMember(cleanW))) cycleItems.push(cleanW)
      }
      if (cycleItems.length >= 1) {
        const dir = lowPartWords.includes('before') && !lowPartWords.includes('after') ? 'prev' : 'next'
        cycleConclusion = await kb.nextInCycle(cycleItems, {direction: dir})
      }
    }

    if (asksAntonym && !hasChoiceOptions && typeof kb.antonymsOf === 'function') {
      for (const term of seenTerms) {
        const termRel = typeof kb.relationConceptOf === 'function' ? await kb.relationConceptOf(term) : null
        if (termRel?.concept === 'antonym' || termRel?.concept === 'synonym' || (await kb.isMetaOrRelationalNoun?.(term))) continue
        const antRes = await kb.antonymsOf(term)
        for (const ant of (antRes?.antonyms ?? []).slice(0, 3)) {
          facts.push({
            id: `wm.f${++fIdx}`,
            owner: term,
            field: 'antonym_of',
            aliases: [],
            unit: '',
            subject: term,
            relation: 'antonym_of',
            value: ant,
            summary: `${term} antonym_of ${ant}`,
            polarity: 'pos',
            quantifier: 'all',
            origin: 'public',
            source: antRes.sources?.[0] || 'wordnet 3.1'
          })
        }
      }
    }

    if (asksOddOneOut && typeof kb.findOddOneOut === 'function') {
      const allOrder = (Array.isArray(partReading) ? partReading : []).flatMap(r => r?.sourceOrder ?? [])
      const colonStart = allOrder.findIndex(o => o?.listSep === ':')
      const chunkTerms = []

      if (colonStart >= 0) {
        const segments = []
        let curSeg = []
        for (let oi = colonStart; oi < allOrder.length; oi++) {
          const o = allOrder[oi]
          const val = String(o?.value ?? '').trim()
          const low = normKey(val)
          if ((oi > colonStart && o?.listSep) || low === 'or' || low === 'and' || val === '?') {
            if (curSeg.length) {
              segments.push(curSeg.join(' '))
              curSeg = []
            }
            if (low === 'or' || low === 'and' || val === '?') continue
          }
          if (val) curSeg.push(val)
        }
        if (curSeg.length) segments.push(curSeg.join(' '))
        for (const seg of segments) {
          const span = stripLeadingArticles(seg).replace(/^[:;,]+|[:;,.?!]+$/g, '').trim()
          const low = normKey(span)
          if (!low || CLOSED_CLASS_WORDS.has(low) || WH_WORDS.has(low)) continue
          if (!chunkTerms.some(x => normKey(x) === low)) chunkTerms.push(span)
        }
      } else {
        // Extract coordinated / PP list nominal chunks syntactically (excluding WH-subject & predicate nominals)
        for (const rows of Array.isArray(partReading) ? partReading : []) {
          const order = rows?.sourceOrder ?? []
          const chunks = rows?.chunks ?? []
          const qVerb = chunks.find(c => c.kind === 'verb' && c.form === 'interrogative')
          for (const c of chunks) {
            if (c?.kind !== 'nominal') continue
            const toks = (c.parts ?? []).map(i => String(order[i]?.value ?? '')).filter(Boolean)
            if (!toks.length || WH_WORDS.has(normKey(toks[0]))) continue
            if (qVerb && c.verb === qVerb.id && !c.marker && !c.coordinatedWith && !chunks.some(x => x.coordinatedWith === c.id)) {
              continue
            }
            const span = stripLeadingArticles(toks.join(' ')).replace(/^[:;,]+|[:;,.?!]+$/g, '').trim()
            const low = normKey(span)
            if (!low || CLOSED_CLASS_WORDS.has(low) || WH_WORDS.has(low)) continue
            if (!chunkTerms.some(x => normKey(x) === low)) chunkTerms.push(span)
          }
        }
      }
      if (chunkTerms.length >= 3 && chunkTerms.length <= 6) {
        oddOneOutCandidate = await kb.findOddOneOut(chunkTerms)
      }
    } else if (!asksAntonym && typeof kb.hypernymPathsOf === 'function' && seenTerms.size >= 2 && seenTerms.size <= 4) {
      // Enrich `is_a` hypernym facts from WordNet 3.1 for polar taxonomic questions ("Is a violin a musical instrument?")
      for (const term of seenTerms) {
        const paths = await kb.hypernymPathsOf(term)
        const topHypernyms = paths[0]?.hypernyms?.slice(0, 6) ?? []
        for (const h of topHypernyms) {
          if (seenTerms.has(h)) {
            facts.push({
              id: `wm.f${++fIdx}`,
              owner: term,
              field: 'is_a',
              aliases: [],
              unit: '',
              subject: term,
              relation: 'is_a',
              value: h,
              summary: `${term} is_a ${h}`,
              polarity: 'pos',
              quantifier: 'all',
              origin: 'public',
              source: paths[0]?.source || 'wordnet 3.1'
            })
          }
        }
      }
    }
  }

  return {...sessionCtx, facts, referents, nothings, oddOneOutCandidate, choiceConclusion, cycleConclusion, hasChoiceOptions, conclusions: []}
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

async function detectComparative(partReading, lowWords, quantities, kb = null) {
  const qtyLemmas = new Set()
  for (const q of quantities) {
    for (const l of contentLemmas(q.subject)) qtyLemmas.add(l)
    if (q.unit) qtyLemmas.add(lemmaOf(q.unit))
    if (q.countNoun) qtyLemmas.add(lemmaOf(q.countNoun))
    if (q.field) qtyLemmas.add(lemmaOf(q.field))
  }
  const mainVerbs = extractClauseMainVerbs(partReading)
  const verbTakesMeasure = new Map()
  for (const v of mainVerbs) {
    if (!verbTakesMeasure.has(v)) {
      const vp = kb?.verbSemanticProfile ? await kb.verbSemanticProfile(v) : null
      verbTakesMeasure.set(v, Boolean(vp?.takesExtentOrMeasure))
    }
  }

  for (let wi = 0; wi < lowWords.length; wi++) {
    const w = lowWords[wi]
    const cand = comparativeOf(w)
    if (!cand) continue
    if (['more', 'most', 'less', 'least'].includes(w)) {
      if (wi + 1 < lowWords.length) {
        const next = lowWords[wi + 1]
        const nextLem = lemmaOf(next)
        if (
          next &&
          !CLOSED_CLASS_WORDS.has(next) &&
          !lookupUnit(next) &&
          !comparativeOf(next) &&
          !qtyLemmas.has(nextLem) &&
          !['time', 'duration', 'distance', 'length', 'weight', 'mass', 'volume', 'space', 'money'].includes(next)
        ) {
          continue
        }
      } else {
        // Clause-final "more" / "less" (e.g. "Which one did I enjoy more?" vs "When did I swim more?"):
        // Check `kb.verbSemanticProfile(v).takesExtentOrMeasure` — zero ad-hoc verb list!
        if (mainVerbs.length > 0 && !mainVerbs.every(v => verbTakesMeasure.get(v) || qtyLemmas.has(v))) {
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
export async function deriveConclusions(retrieved, kb, partReading, {round = 1, history = []} = {}) {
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
  const {compWord, compIndex} = await detectComparative(partReading, lowWords, quantities, kb)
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
    const itemMatchesCompScale = q =>
      compWord.scales.includes(q.scale) || compWord.scales.includes(q.field)

    // Check if the question explicitly names two items of INCOMPATIBLE physical dimensions (e.g. liters vs km)
    // AND at least one of those dimensions is eligible for the asked comparative!
    if (
      refMatches.length === 2 &&
      refMatches[0].q.scale !== refMatches[1].q.scale &&
      (itemMatchesCompScale(refMatches[0].q) || itemMatchesCompScale(refMatches[1].q))
    ) {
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
      for (const [, list] of groupsByDim.entries()) {
        if (list.length >= 2) {
          effectiveGroups.push(list)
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

      let emittedForComp = 0
      for (const groupList of effectiveGroups) {
        const scale = groupList[0].scale
        // Astra §4: ALWAYS verify that the asked physical/measure dimension was actually observed for this group!
        // Never compare two lengths when asked "which is heavier?", even if the entities are explicitly named!
        const scaleMatchesComp = groupList.every(itemMatchesCompScale)
        if (!scaleMatchesComp) continue

        // Match referenced items inside THIS physical-dimension group
        const groupRefs = refMatches.filter(m => groupList.includes(m.q))
        // If the question explicitly named entities belonging ONLY to a different group, do not emit an unreferenced group
        if (refMatches.length > 0 && groupRefs.length === 0 && effectiveGroups.filter(g => g.every(itemMatchesCompScale)).length === 1) {
          continue
        }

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
        const eligibleQtys = quantities.filter(itemMatchesCompScale)
        const distinctScales = [...new Set(quantities.map(q => q.scale).filter(Boolean))]
        const refSameUnmatchedScale =
          refMatches.length >= 2 && refMatches.every(m => m.q.scale === refMatches[0].q.scale && !itemMatchesCompScale(m.q))
        const hasExternalOnly =
          refMatches.length === 0 &&
          !lowWords.some(w => SHELL_HEADS.has(w) || ANAPHOR_WORDS.has(w) || FIRST_PERSON.has(w))
        if (distinctScales.length >= 2 && eligibleQtys.length >= 1 && !refSameUnmatchedScale && !hasExternalOnly) {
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

  // 1b. Clock-Time + Duration Deduction (`9:15 + 40 minutes = 9:55`, `14:20 + 1 hour 15 minutes = 15:35` — Opus §3.4)
  if (conclusions.length === 0) {
    const partClauses = extractReadingClauses(partReading)
    const clocks = [...(retrieved.clockTimes ?? [])]
    const durations = quantities.filter(q => q.scale === 'duration' && q.field !== 'stay')

    for (const cl of partClauses) {
      for (const comp of cl.complements) {
        const clk = parseClockTime(comp.text)
        if (clk && !clocks.some(c => c.clock.totalMinutes === clk.totalMinutes)) {
          clocks.push({subject: cl.subjectNP?.rawText || 'start', field: 'time', clock: clk})
        } else if (!clk) {
          const q = parseQuantityPhrase(comp.text)
          if (q && q.scale === 'duration' && !durations.some(d => d.raw === comp.text)) {
            durations.push({subject: cl.subjectNP?.rawText || 'duration', field: 'duration', value: q.value, unit: q.unit, scale: 'duration', canonicalValue: q.canonicalValue, raw: comp.text})
          }
        }
      }
    }

    const asksArrivalOrFinishTime =
      (isQuestion || lowWords.includes('give')) &&
      (lowWords.includes('when') ||
        (lowWords.includes('what') && lowWords.includes('time')) ||
        lowWords.some(w => ['arrive', 'arrives', 'arrival', 'finish', 'finishes', 'finishing', 'end', 'ends', 'clock'].includes(w)))

    if (asksArrivalOrFinishTime && clocks.length >= 1 && durations.length >= 1) {
      const latestClock = clocks.at(-1)
      const latestDur = durations.at(-1)
      const durMins = convertQuantity(latestDur.value, latestDur.unit || 'minute', 'minute')
      if (durMins !== null) {
        const totalMins = latestClock.clock.totalMinutes + durMins
        const formatted = formatClockMinutes(totalMins, {
          use12h: latestClock.clock.use12h,
          zeroPaddedHour: latestClock.clock.zeroPaddedHour
        })
        const durProse = humanizeQuantity(latestDur.value, latestDur.unit || 'minute', {prose: false})
        addConc({
          id: `wm.c${conclusions.length + 1}`,
          kind: 'time-calc',
          verdict: 'value',
          subjects: [latestClock.subject, latestDur.subject],
          subject: latestClock.subject,
          rel: 'time_add',
          answer: formatted,
          unit: 'clock',
          diff: durMins,
          scope: 'told',
          summary: `${latestClock.subject} ${latestClock.clock.formatted} ${durProse} ${formatted}`,
          shortAnswer: `${formatted}.`,
          explanation: `${formatted} (${latestClock.clock.formatted} plus ${durProse}).`,
          sources: ['told', 'calculator'],
          premises: [`${latestClock.subject}: ${latestClock.clock.formatted}`, `${latestDur.subject}: ${durProse}`]
        })
      }
    }
  }

  // 1c. Story Delta Arithmetic Deduction (`bought/had N, ate/spent/gave M -> N - M left` — Opus §3.4)
  if (conclusions.length === 0) {
    const asksRemainingOrTotal =
      isQuestion &&
      ((lowWords.includes('how') && (lowWords.includes('much') || lowWords.includes('many'))) ||
        lowWords.some(w => ['left', 'remain', 'remaining', 'total', 'now'].includes(w)))

    if (asksRemainingOrTotal) {
      const events = []
      for (const q of quantities) {
        if (q.deltaSign === 1 || q.deltaSign === -1) {
          events.push({
            sign: q.deltaSign,
            role: q.deltaRole,
            value: q.value,
            unit: q.unit,
            countNoun: q.countNoun,
            scale: q.scale,
            label: q.raw
          })
        }
      }
      // Also inspect declarative story clauses inside `partReading` ("Kofi bought five pears and ate two. How many pears are left?")
      const partClauses = extractReadingClauses(partReading)
      let lastUnit = events.at(-1)?.unit || ''
      let lastCountNoun = events.at(-1)?.countNoun || ''
      let lastScale = events.at(-1)?.scale || 'amount'
      for (const cl of partClauses) {
        if (cl.form === 'interrogative') continue
        const vp = kb?.verbSemanticProfile ? await kb.verbSemanticProfile(cl.verbLemma) : null
        const dv = vp && vp.polarityDelta !== 0 ? {sign: vp.polarityDelta, role: vp.deltaRole} : null
        if (!dv) continue
        const numComp = cl.complements.find(c => !c.marker && parseQuantityPhrase(c.text)) || cl.complements.find(c => parseQuantityPhrase(c.text))
        if (!numComp) continue
        const pq = parseQuantityPhrase(numComp.text)
        if (!pq) continue
        const effUnit = pq.unit || (!pq.countNoun ? lastUnit : '')
        const effCount = !effUnit ? pq.countNoun || lastCountNoun : ''
        const effScale = pq.unit ? pq.scale : lastScale
        if (effUnit) lastUnit = effUnit
        if (effCount) lastCountNoun = effCount
        if (pq.unit) lastScale = pq.scale
        // Avoid double-counting if already in `quantities`
        if (!quantities.some(q => q.deltaSign === dv.sign && q.value === pq.value)) {
          events.push({
            sign: dv.sign,
            role: dv.role,
            value: pq.value,
            unit: effUnit,
            countNoun: effCount,
            scale: effScale,
            label: numComp.text
          })
        }
      }

      if (events.length >= 2 && events.some(e => e.sign > 0) && events.some(e => e.sign < 0 || events.filter(x => x.role === 'gain').length >= 2)) {
        const anchor = events[0]
        const compatible = events.filter(
          e =>
            (anchor.unit && (!e.unit || e.unit === anchor.unit)) ||
            (!anchor.unit && (!e.countNoun || !anchor.countNoun || lemmaOf(e.countNoun) === lemmaOf(anchor.countNoun)))
        )
        if (compatible.length >= 2) {
          let running = 0
          const stepParts = []
          for (const [idx, ev] of compatible.entries()) {
            running += ev.sign * ev.value
            const signedPrefix = idx === 0 ? '' : ev.sign < 0 ? '- ' : '+ '
            stepParts.push(`${signedPrefix}${ev.value}`)
          }
          const outVal = Math.round(running * 1e6) / 1e6
          const outText = anchor.unit
            ? humanizeQuantity(outVal, anchor.unit, {prose: false})
            : anchor.countNoun
              ? `${humanizeNumber(outVal)} ${Math.abs(outVal) === 1 ? lemmaOf(anchor.countNoun) : anchor.countNoun}`
              : humanizeNumber(outVal)
          addConc({
            id: `wm.c${conclusions.length + 1}`,
            kind: 'story-arithmetic',
            verdict: 'value',
            subjects: [anchor.unit || anchor.countNoun || 'total'],
            subject: anchor.unit || anchor.countNoun || 'remaining',
            rel: 'story_delta',
            answer: outText,
            unit: anchor.unit || anchor.countNoun || '',
            diff: outVal,
            scope: 'told',
            summary: `${anchor.unit || anchor.countNoun || 'amount'} left remaining ${outText}`,
            shortAnswer: `${outText}.`,
            explanation: `${outText} (${stepParts.join(' ')} = ${outText}).`,
            sources: ['told', 'calculator'],
            premises: compatible.map(e => `${e.sign > 0 ? '+' : '-'}${e.label}`)
          })
        }
      }
    }
  }

  // 1d. Multi-Turn Story Arithmetic Deduction (unit-rate scaling, fractions, percentages, capacity ledgers & state equations)
  if (conclusions.length === 0) {
    const storyCalc = isQuestion
      ? await deduceStoryArithmetic({sessionState: retrieved.rawSessionState, history, partReading, quantities, kb})
      : null
    if (storyCalc) {
      addConc({
        id: `wm.c${conclusions.length + 1}`,
        ...storyCalc
      })
    }
  }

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
        const ungroundedTokens = []
        for (const w of lowWords) {
          if (CLOSED_CLASS_WORDS.has(w) || SHELL_HEADS.has(w) || ANAPHOR_WORDS.has(w)) continue
          const lem = lemmaOf(w)
          if (toldEntityLemmas.has(lem) || recordedPropLemmas.has(lem)) continue
          const vp = kb?.verbSemanticProfile ? await kb.verbSemanticProfile(lem) : null
          if (vp?.takesExtentOrMeasure) continue
          ungroundedTokens.push(w)
        }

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

  // 3. Real `sessionState.reasonState` & Unified Store Deduction (Astra §4 + Opus §3.5 & §3.6 + 11 Capability Families):
  //    Covers polarity, quantifiers (`all`/`some`/`none`/`most`), belief scope, `is_a`, `has_prop`,
  //    `capable_of`, `has_part`, `at_loc`, `moves_to` (`bAbI 1-3` / `ToMi`), `connected_to` graph reachability,
  //    kinship chain composition (2-3 hops), 2D spatial relation composition & inverses,
  //    WordNet/ConceptNet `antonym_of` & `odd one out`, and qualitative KB inverse comparatives!
  if (isQuestion && conclusions.length === 0 && nothings.length === 0) {
    // Project any unambiguous inline declarative relational clauses stated in the SAME `partReading`
    // (e.g. "Alice is Bob's mother. Bob is Clara's father. Who is Clara's grandmother?") into a local
    // Deduction-only working `rs` copy (never mutating `sessionState`!).
    let rs = ensureReasonState(retrieved.reasonState)
    for (const kin of extractEmbeddedKinshipRelations(partReading)) {
      rs = applyReasonAssert(
        rs,
        {
          rel: 'rel.has_prop',
          polarity: 'mod.pos',
          weight: 'wt.all',
          subject: kin.subject,
          object: kin.object,
          prop: kin.kinTerm,
          ...(kin.gender ? {fromGender: kin.gender} : {}),
          ...(kin.objectGender ? {toGender: kin.objectGender} : {})
        },
        {cs: kb?.commonsense}
      ).reason
    }
    for (const rule of extractConjunctiveRulesFromReading(partReading, {isGenericHeadFn: kb?.peekIsGenericTopNoun})) {
      rs = applyReasonAssert(
        rs,
        {
          rel: 'rel.' + rule.rel,
          polarity: rule.polarity === 'neg' ? 'mod.neg' : 'mod.pos',
          weight: rule.quantifier === 'never' ? 'wt.never' : 'wt.all',
          subject: rule.antecedents.join(', '),
          object: rule.consequent,
          antecedents: rule.antecedents,
          ...(rule.targetEntity ? {targetEntity: rule.targetEntity} : {})
        },
        {cs: kb?.commonsense}
      ).reason
    }
    const {
      relationalPair: partRelationalPair,
      embeddedClaim: partEmbeddedClaim,
      graphQuery: partGraphQuery
    } = extractFramingAndRelationalTarget(partReading)
    const partClausesAll = extractReadingClauses(partReading)
    const hasFormalRuleContext =
      Boolean(partEmbeddedClaim?.isTruthFrame) ||
      rs.premises.some(p => Array.isArray(p?.antecedents) && p.antecedents.length >= 1) ||
      extractConjunctiveRulesFromReading(partReading, {isGenericHeadFn: kb?.peekIsGenericTopNoun}).length > 0

    for (const cl of partClausesAll) {
      if (cl.form === 'interrogative' || cl.form === 'imperative' || cl.isQuestion || cl.isEntityDeclaration || cl.isFragment || !cl.subjectNP) continue
      const sFullOrRaw = cl.subjectNP.fullText || cl.subjectNP.rawText
      // Do not project an embedded target claim inside a truth-evaluation question ("...is it true, false, or unknown that: Gary is red.") as a premise!
      if (
        partEmbeddedClaim &&
        (normKey(cl.subjectNP.rawText) === normKey(partEmbeddedClaim.subject) ||
          normKey(sFullOrRaw) === normKey(partEmbeddedClaim.subject)) &&
        cl.complements.some(
          c =>
            normKey(c.text) === normKey(partEmbeddedClaim.object) ||
            normKey(c.text) === normKey(partEmbeddedClaim.rawObject || '')
        )
      ) {
        continue
      }
      const sRaw = cl.subjectNP.rawText
      if (!sRaw || WH_WORDS.has(normKey(sRaw)) || cl.subjectNP.isFirstPerson || cl.subjectNP.isSecondPerson) continue
      const pol = cl.negated ? 'mod.neg' : 'mod.pos'
      const vLow = normKey(cl.verbText)
      const vLem = cl.verbLemma

      // Inline `connected_to` ("Lviv is connected to Tampere and Riga", "There is an edge between X and Y", "Node 0 is connected to node 1 with weight 4")
      if (
        /\b(?:connect|connected|connects|link|links|linked|edge)\b/.test(vLow) ||
        cl.complements.some(c => /\b(?:connected|edge|path)\b/i.test(c.text))
      ) {
        let betweenComps = cl.complements.filter(c => c.marker === 'between' || c.coordinatedWith)
        if (betweenComps.length < 2) {
          // Also check nominal-attached `between` children of `"an edge"` / `"a path"` (`repairNominalPP` attaches `between X` to `edge`!)
          const edgeHolderIds = new Set(cl.complements.map(c => c.chunkId).filter(Boolean))
          for (const rows of Array.isArray(partReading) ? partReading : []) {
            const order = rows?.sourceOrder ?? []
            const attached = (rows?.chunks ?? [])
              .filter(c => c.kind === 'nominal' && String(c.marker ?? '').toLowerCase() === 'between' && edgeHolderIds.has(c.verb))
              .map(c => ({text: (c.parts ?? []).map(i => String(order[i]?.value ?? '')).join(' ').trim()}))
            if (attached.length >= 2) {
              betweenComps = attached
              break
            }
          }
        }
        if (/^(?:there|it)$/i.test(sRaw.trim()) && betweenComps.length >= 2) {
          rs = applyReasonAssert(
            rs,
            {rel: 'rel.connected_to', polarity: pol, weight: 'wt.all', subject: betweenComps[0].text, object: betweenComps[1].text},
            {cs: kb?.commonsense}
          ).reason
          continue
        }
        const toComp = cl.complements.find(c => c.marker === 'to' || c.marker === 'with') || cl.complements.at(-1)
        const weightComp = cl.complements.find(c => c !== toComp && c.marker === 'with' && /\bweight\b|\d/i.test(c.expandedText || c.text))
        if (toComp) {
          const endpoints = extractCoordinatedEndpoints([partReading[0]].filter(Boolean), toComp.expandedText || toComp.text)
          const targets = endpoints.length >= 2 && toComp.coordinatedWith !== undefined ? endpoints : [toComp.expandedText || toComp.text]
          for (const ep of targets) {
            if (!/\bconnected\b/i.test(ep)) {
              rs = applyReasonAssert(
                rs,
                {
                  rel: 'rel.connected_to',
                  polarity: pol,
                  weight: 'wt.all',
                  subject: sRaw,
                  object: ep,
                  ...(weightComp ? {prop: weightComp.expandedText || weightComp.text} : {})
                },
                {cs: kb?.commonsense}
              ).reason
            }
          }
        }
        continue
      }

      // Inline container-fit size comparison ("The box of chocolates fits inside the suitcase" -> less_than(smaller))
      if (vLem === 'fit') {
        const inComp = cl.complements.find(c => ['in', 'into', 'inside'].includes(c.marker)) || cl.complements[0]
        if (inComp) {
          rs = applyReasonAssert(
            rs,
            {rel: 'rel.less_than', polarity: pol, weight: 'wt.all', subject: sFullOrRaw, object: inComp.expandedText || inComp.text, prop: 'smaller'},
            {cs: kb?.commonsense}
          ).reason
          continue
        }
      }

      // Inline kinship ("Alice is Bob's mother", "Dario is the brother of Elena")
      if (vLem === 'be' && cl.complements.length >= 1) {
        const c0 = cl.complements[0]
        if (c0.possessorTokens?.length && lookupKinshipTerm(c0.text)) {
          rs = applyReasonAssert(
            rs,
            {rel: 'rel.has_prop', polarity: pol, weight: 'wt.all', subject: sRaw, object: c0.possessorTokens.join(' '), prop: c0.text},
            {cs: kb?.commonsense}
          ).reason
          continue
        }
        if (c0.ofTokens?.length && lookupKinshipTerm(c0.text)) {
          rs = applyReasonAssert(
            rs,
            {rel: 'rel.has_prop', polarity: pol, weight: 'wt.all', subject: sRaw, object: c0.ofTokens.join(' '), prop: c0.text},
            {cs: kb?.commonsense}
          ).reason
          continue
        }
      }

      // Inline 2D spatial relation ("The cup is to the left of the plate", "A is north of B", "The coin is inside the box")
      if (vLem === 'be') {
        const fullPred = cl.complements.map(c => (c.marker ? `${c.marker} ${c.expandedText || c.text}` : c.expandedText || c.text)).join(' ')
        const parsedSp = parseSpatialComplement(fullPred)
        if (parsedSp) {
          rs = applyReasonAssert(
            rs,
            {rel: 'rel.at_loc', polarity: pol, weight: 'wt.all', subject: sRaw, object: parsedSp.object, prop: parsedSp.spatial.canonical},
            {cs: kb?.commonsense}
          ).reason
          continue
        }
      }

      // Inline movement / pick-up / drop / room departure (`bAbI 1-3` & `ToMi`: "John went to the kitchen", "Mary picked up the football", "Mary dropped the football", "Sally left the kitchen")
      if (['go', 'move', 'walk', 'travel', 'journey', 'enter', 'return'].includes(vLem)) {
        const dest = cl.complements.find(c => ['to', 'into', 'in'].includes(c.marker)) || cl.complements[0]
        if (dest) {
          rs = applyReasonAssert(rs, {rel: 'rel.moves_to', polarity: pol, weight: 'wt.all', subject: sRaw, object: dest.text}, {cs: kb?.commonsense}).reason
          continue
        }
      }
      if (vLem === 'leave' || vLem === 'exit') {
        const fromPlace = cl.complements[0]
        if (fromPlace && !parseClockTime(fromPlace.text)) {
          rs = applyReasonAssert(rs, {rel: 'rel.at_loc', polarity: 'mod.neg', weight: 'wt.all', subject: sRaw, object: fromPlace.text}, {cs: kb?.commonsense}).reason
          continue
        }
      }
      if (['pick', 'grab', 'take', 'get'].includes(vLem) && cl.complements.length >= 1) {
        const item = cl.complements.find(c => !c.marker) || cl.complements[0]
        if (item && !parseQuantityPhrase(item.text)) {
          rs = applyReasonAssert(rs, {rel: 'rel.holds_at', polarity: 'mod.pos', weight: 'wt.all', subject: item.text, object: sRaw}, {cs: kb?.commonsense}).reason
          continue
        }
      }
      if (['drop', 'put', 'discard', 'leave'].includes(vLem) && cl.complements.length >= 1) {
        const item = cl.complements.find(c => !c.marker)
        const intoLoc = cl.complements.find(c => ['in', 'into', 'on', 'inside'].includes(c.marker))
        if (item) {
          if (intoLoc) {
            rs = applyReasonAssert(rs, {rel: 'rel.moves_to', polarity: 'mod.pos', weight: 'wt.all', subject: item.text, object: intoLoc.text}, {cs: kb?.commonsense}).reason
          } else {
            rs = applyReasonAssert(rs, {rel: 'rel.holds_at', polarity: 'mod.neg', weight: 'wt.all', subject: item.text, object: sRaw}, {cs: kb?.commonsense}).reason
          }
          continue
        }
      }

      // Inline simple copular property / category clause ("Gary is green.", "All red things are bright.")
      if (vLem === 'be' && cl.complements.length === 1 && !cl.subjectNP.conjunctiveModifiers?.length) {
        const c0 = cl.complements[0]
        if (!c0.marker && !parseClockTime(c0.text) && !parseQuantityPhrase(c0.text)) {
          const cleanS = sRaw.replace(/^(?:all|every|each)\s+/i, '').trim()
          const isNegQ = /^no\s+/i.test(sRaw)
          const effS = isNegQ ? sRaw.replace(/^no\s+/i, '').trim() : cleanS
          const effPol = isNegQ ? 'mod.neg' : pol
          const effRel = c0.kind === 'modifier' ? 'rel.has_prop' : /^(?:a|an)\s+/i.test(c0.text) ? 'rel.is_a' : 'rel.has_prop'
          rs = applyReasonAssert(
            rs,
            {rel: effRel, polarity: effPol, weight: 'wt.all', subject: effS, object: c0.text},
            {cs: kb?.commonsense}
          ).reason
        }
        continue
      }

      // Inline transitive relational fact in formal rule deduction ("The bald eagle chases the rabbit.", "The lion does not see the dog.")
      if (hasFormalRuleContext && vLem && !['be', 'have'].includes(vLem) && cl.complements.length >= 1 && !cl.complements[0].marker) {
        const c0Clean = stripLeadingArticles(cl.complements[0].text)
        if (c0Clean && !parseClockTime(c0Clean) && !parseQuantityPhrase(c0Clean)) {
          const cleanS = sRaw.replace(/^(?:all|every|each|the|a|an)\s+/i, '').trim()
          rs = applyReasonAssert(
            rs,
            {rel: 'rel.has_prop', polarity: pol, weight: 'wt.all', subject: cleanS, object: `${vLem} ${c0Clean}`},
            {cs: kb?.commonsense}
          ).reason
        }
      }
    }

    const rawSessionState = retrieved.rawSessionState ?? null
    const activePremises = rs.premises.filter(p => p && !p.retracted && !p.superseded)
    const solverFacts = (retrieved.facts ?? [])
      .filter(f => (f.quantifier || 'all') === 'all' && f.source !== 'session.premise')
      .map(f => ({
        subject: normKey(f.subject),
        rawSubject: f.subject,
        rel: f.relation === 'role' || f.relation === 'work' ? 'is_a' : ['location', 'place', 'city'].includes(f.relation) ? 'at_loc' : f.relation,
        object: normKey(f.value),
        rawObject: f.value,
        polarity: f.polarity === 'neg' ? -1 : 1,
        weight: 1.0,
        weightLabel: 'all',
        origin: f.origin === 'public' ? 'knowledge' : f.origin === 'commonsense' ? 'commonsense' : 'session',
        source: f.source
      }))

    const emitFromSolved = (solved, {kind = 'deductive', fallbackRel = 'is_a', sHint = '', oHint = '', isTruthFrame = false} = {}) => {
      if (!solved) return false
      const dispS = solved.displaySubject || sHint || solved.subject || ''
      const dispO = solved.displayObject || oHint || solved.object || ''
      const scope = (solved.sources ?? []).includes('session') ? 'told' : 'public'
      if (solved.openQuery && solved.values?.length) {
        const valAns = solved.values[0]
        addConc({
          id: `wm.c${conclusions.length + 1}`,
          kind,
          verdict: 'value',
          subjects: [dispS, valAns].filter(Boolean),
          subject: dispS || valAns,
          rel: solved.rel || fallbackRel,
          object: valAns,
          answer: valAns,
          scope,
          summary: `${dispS} ${solved.rel || fallbackRel} ${valAns}`.trim(),
          shortAnswer: `${valAns}.`,
          explanation: solved.steps?.length ? `${valAns} (${solved.steps.map(s => s.replace(/\s*\[[^\]]+\]$/, '')).join('; ')}).` : `${valAns}.`,
          sources: solved.sources ?? ['session'],
          premises: solved.steps ?? []
        })
        return true
      }
      if (solved.op === 'belief' && solved.believedLocation) {
        const loc = solved.believedLocation
        const outer = solved.outerAgent || dispS
        const sent = solved.innerAgent
          ? `${outer} thinks ${solved.innerAgent} thinks the ${dispO} is in the ${loc}.`
          : `${outer} thinks the ${dispO} is in the ${loc}.`
        addConc({
          id: `wm.c${conclusions.length + 1}`,
          kind: 'belief',
          verdict: solved.verdict === 'no' ? 'no' : 'value',
          subjects: [outer, ...(solved.innerAgent ? [solved.innerAgent] : []), dispO, loc].filter(Boolean),
          subject: outer,
          rel: 'at_loc',
          object: loc,
          answer: loc,
          scope: 'told',
          summary: [outer, solved.innerAgent || '', 'believe', dispO, loc].filter(Boolean).join(' '),
          shortAnswer: sent,
          explanation: sent,
          sources: ['session'],
          premises: solved.steps ?? []
        })
        return true
      }
      if (solved.verdict === 'yes' || solved.verdict === 'no' || solved.verdict === 'contradiction' || solved.verdict === 'conflict') {
        const yn = solved.verdict === 'yes' ? 'Yes' : solved.verdict === 'no' ? 'No' : 'Those premises conflict'
        const shortAns =
          isTruthFrame && (solved.verdict === 'yes' || solved.verdict === 'no')
            ? solved.verdict === 'yes'
              ? 'Yes, that is true.'
              : 'No, that is false.'
            : `${yn}.`
        const cleanSteps = (solved.steps ?? []).map(s => s.replace(/\s*\[[^\]]+\]$/, '')).join('; ')
        addConc({
          id: `wm.c${conclusions.length + 1}`,
          kind,
          verdict: solved.verdict,
          subjects: [dispS, dispO].filter(Boolean),
          subject: dispS,
          rel: solved.rel || fallbackRel,
          object: dispO,
          answer: solved.verdict,
          scope,
          summary: `${dispS} ${solved.rel || fallbackRel} ${dispO} ${solved.verdict}`.trim(),
          shortAnswer: shortAns,
          explanation: cleanSteps ? `${shortAns.replace(/\.$/, '')} (${cleanSteps}).` : shortAns,
          sources: solved.sources ?? ['solver'],
          premises: solved.steps ?? []
        })
        return true
      }
      if (solved.verdict === 'unknown' && solved.partial) {
        const cleanSteps = (solved.steps ?? []).map(s => s.replace(/\s*\[[^\]]+\]$/, '')).join('; ')
        addConc({
          id: `wm.c${conclusions.length + 1}`,
          kind: 'quantifier-guard',
          verdict: 'unknown',
          subjects: [dispS, dispO].filter(Boolean),
          subject: dispS,
          rel: solved.rel || fallbackRel,
          object: dispO,
          answer: 'unknown',
          scope,
          summary: `${dispS} ${solved.rel || fallbackRel} ${dispO} unknown partial`.trim(),
          explanation: cleanSteps
            ? `I can't be sure — the premise is not universal (${cleanSteps}).`
            : "I don't know — the premise is not universal.",
          sources: solved.sources ?? ['session'],
          premises: solved.steps ?? []
        })
        return true
      }
      return false
    }

    // 3.0 Choice-List Grounded Relation, Odd-One-Out & Antonym Deduction (`WordNet 3.1` + `ConceptNet`)
    if (retrieved.choiceConclusion) {
      const cc = retrieved.choiceConclusion
      addConc({
        id: `wm.c${conclusions.length + 1}`,
        kind: cc.kind || 'choice-relation',
        verdict: 'value',
        subjects: [cc.chosen, ...(cc.targets ?? [])].filter(Boolean),
        subject: cc.chosen,
        rel: cc.rel || 'is_a',
        object: cc.targets?.[0] || cc.chosen,
        answer: cc.chosen,
        scope: 'public',
        summary: `${cc.kind || 'choice'} ${cc.chosen} ${(cc.targets ?? []).join(' ')}`.trim(),
        shortAnswer: `${cc.chosen}.`,
        explanation: cc.explanation || `${cc.chosen}.`,
        sources: cc.sources ?? ['wordnet 3.1'],
        premises: []
      })
    } else if (retrieved.cycleConclusion) {
      const cyc = retrieved.cycleConclusion
      const relWord = cyc.step < 0 ? 'before' : 'after'
      addConc({
        id: `wm.c${conclusions.length + 1}`,
        kind: 'temporal-order',
        verdict: 'value',
        subjects: [cyc.item, cyc.previous],
        subject: cyc.item,
        rel: cyc.step < 0 ? 'before' : 'next',
        object: cyc.previous,
        answer: cyc.item,
        scope: 'public',
        summary: `${cyc.cycle} ${relWord} ${cyc.previous} ${cyc.item}`,
        shortAnswer: `${cyc.item}.`,
        explanation: `${cyc.item} comes ${relWord} ${cyc.previous}.`,
        sources: [cyc.source || 'knowledge.basics'],
        premises: [`${cyc.previous} -> ${cyc.item}`]
      })
    } else if (retrieved.oddOneOutCandidate) {
      const odd = retrieved.oddOneOutCandidate
      addConc({
        id: `wm.c${conclusions.length + 1}`,
        kind: 'odd-one-out',
        verdict: 'value',
        subjects: [odd.outlier, ...odd.group],
        subject: odd.outlier,
        rel: 'is_a',
        object: odd.sharedHypernym,
        answer: odd.outlier,
        scope: 'public',
        summary: `odd one out ${odd.outlier} ${odd.sharedHypernym}`,
        shortAnswer: `${odd.outlier}.`,
        explanation: odd.explanation,
        sources: odd.sources ?? ['wordnet 3.1'],
        premises: [`${odd.group.join(', ')} are ${odd.sharedHypernym}s`]
      })
    }

    const relConceptsInQ = kb?.relationConceptOf
      ? (await Promise.all(lowWords.map(w => kb.relationConceptOf(w)))).filter(Boolean)
      : []
    if (conclusions.length === 0 && !retrieved.hasChoiceOptions && relConceptsInQ.some(rc => rc.concept === 'antonym')) {
      const antFacts = (retrieved.facts ?? []).filter(f => f.relation === 'antonym_of')
      if (antFacts.length > 0) {
        if (hasWhWord) {
          const targetTerm = antFacts[0].subject
          const ans = antFacts[0].value
          addConc({
            id: `wm.c${conclusions.length + 1}`,
            kind: 'antonym',
            verdict: 'value',
            subjects: [targetTerm, ans],
            subject: targetTerm,
            rel: 'antonym_of',
            object: ans,
            answer: ans,
            scope: 'public',
            summary: `${targetTerm} antonym_of ${ans}`,
            shortAnswer: `The opposite of ${targetTerm} is ${ans}.`,
            explanation: `The opposite of ${targetTerm} is ${ans}.`,
            sources: [antFacts[0].source || 'wordnet 3.1'],
            premises: [`${targetTerm} ↔ ${ans}`]
          })
        } else {
          // Polar antonym check ("Are hot and cold opposites?", "Is happy the opposite of sad?")
          const contentTerms = [...new Set(antFacts.map(f => normKey(f.subject)))].filter(t => lowWords.includes(t))
          if (contentTerms.length >= 2) {
            const [tA, tB] = contentTerms
            const solvedAnt = solveReasonQuery(
              rs,
              {op: 'rop.check', rel: 'rel.antonym_of', subject: tA, object: tB},
              {cs: kb?.commonsense, knowledgeFacts: solverFacts}
            )
            emitFromSolved(solvedAnt, {kind: 'antonym', fallbackRel: 'antonym_of', sHint: tA, oHint: tB})
          }
        }
      }
    }

    // 3.0b Narrative Event Sequence Temporal Ordering (`time_and_comparisons`)
    if (conclusions.length === 0) {
      const narrOrder = deduceNarrativeEventOrder({sessionState: retrieved.rawSessionState, history, partReading})
      if (narrOrder) {
        addConc({
          id: `wm.c${conclusions.length + 1}`,
          ...narrOrder
        })
      }
    }

    // 3a. Graph connectivity (`rel.connected_to`): reachability, weighted/unweighted shortest path, direct edge, degree
    const hasConnPremises = activePremises.some(p => p.rel === 'connected_to')
    if (conclusions.length === 0 && hasConnPremises) {
      const partClauses = extractReadingClauses(partReading)
      let src = partRelationalPair?.endpointA ?? ''
      let dst = partRelationalPair?.endpointB ?? ''
      if (partGraphQuery?.objective === 'neighbor_degree' && partGraphQuery.nodeTarget) {
        src = partGraphQuery.nodeTarget
        dst = ''
      }
      if (!src || (!dst && partGraphQuery?.objective !== 'neighbor_degree')) {
        for (const cl of partClauses) {
          const fromPP = cl.complements.find(c => c.marker === 'from')
          const toPP = cl.complements.find(c => c.marker === 'to' || c.marker === 'with')
          const betweenComps = cl.complements.filter(c => c.marker === 'between' || c.coordinatedWith)
          if (fromPP && toPP) {
            src = fromPP.text
            dst = toPP.text
            break
          }
          if (betweenComps.length >= 2) {
            src = betweenComps[0].text
            dst = betweenComps[1].text
            break
          }
          if (cl.subjectNP && !cl.subjectNP.isFirstPerson && !cl.subjectNP.isSecondPerson && toPP) {
            src = cl.subjectNP.rawText
            dst = toPP.text
            break
          }
        }
      }
      if (src && (dst || partGraphQuery?.objective === 'neighbor_degree')) {
        const solvedConn = solveReasonQuery(
          rs,
          {op: 'rop.check', rel: 'rel.connected_to', subject: src, object: dst, prop: partGraphQuery?.objective || ''},
          {
            cs: kb?.commonsense,
            knowledgeFacts: solverFacts,
            sessionState: rawSessionState,
            graphObjective: partGraphQuery?.objective || 'reachable_path',
            explicitStepsUnit: Boolean(partGraphQuery?.explicitStepsUnit),
            declaredNodes: retrieved.declaredNodes ?? activeDeclaredEntities(rawSessionState, projectPartReading(partReading).declaredEntities)
          }
        )
        if (solvedConn.verdict === 'unknown' && !solvedConn.partial) {
          addConc({
            id: `wm.c${conclusions.length + 1}`,
            kind: 'graph-connectivity',
            verdict: 'unknown',
            subjects: [src, dst].filter(Boolean),
            subject: solvedConn.displaySubject || src,
            rel: 'connected_to',
            object: solvedConn.displayObject || dst,
            answer: 'unknown',
            scope: 'told',
            summary: `${src} connected_to ${dst} unknown`,
            explanation: `I don't have enough evidence to tell whether there is a path between ${solvedConn.displaySubject || src} and ${solvedConn.displayObject || dst}.`,
            sources: ['session'],
            premises: []
          })
        } else {
          emitFromSolved(solvedConn, {kind: 'graph-connectivity', fallbackRel: 'connected_to', sHint: src, oHint: dst})
        }
      }
    }

    // 3b. Qualitative KB Inverse Comparatives & Container Fit ("Hugo is older than Maelle. Who is younger?", "Does the suitcase fit in the box?")
    const hasQualCompPremises = activePremises.some(p => ['more_than', 'less_than', 'before', 'after'].includes(p.rel))
    if (conclusions.length === 0 && hasQualCompPremises) {
      const fitQClause = partClausesAll.find(c => c.form === 'interrogative' && c.verbLemma === 'fit' && c.subjectNP)
      if (fitQClause) {
        const inComp = fitQClause.complements.find(c => ['in', 'into', 'inside'].includes(c.marker)) || fitQClause.complements[0]
        if (inComp) {
          const sFit = stripLeadingArticles(fitQClause.subjectNP.fullText || fitQClause.subjectNP.rawText)
          const oFit = stripLeadingArticles(inComp.expandedText || inComp.text)
          const solvedFit = solveReasonQuery(
            rs,
            {op: 'rop.check', rel: 'rel.less_than', subject: sFit, object: oFit, prop: 'smaller'},
            {cs: kb?.commonsense, knowledgeFacts: solverFacts, isWhQuestion: false, sessionState: rawSessionState}
          )
          emitFromSolved(solvedFit, {kind: 'qualitative-comparative', fallbackRel: 'less_than', sHint: sFit, oHint: oFit})
        }
      }
      let askedComp = null
      for (const w of lowWords) {
        const ax = lookupComparativeAxis(w)
        if (ax && ax.primaryAxis !== w && ax.primaryAxis !== 'degree') {
          askedComp = w
          break
        }
      }
      if (conclusions.length === 0 && askedComp) {
        if (hasWhWord && thanIdx < 0) {
          const solvedWhComp = solveReasonQuery(
            rs,
            {op: 'rop.check', rel: 'rel.more_than', subject: '', object: '', prop: askedComp},
            {cs: kb?.commonsense, knowledgeFacts: solverFacts, isWhQuestion: true, sessionState: rawSessionState}
          )
          emitFromSolved(solvedWhComp, {kind: 'qualitative-comparative', fallbackRel: 'more_than'})
        } else if (!hasWhWord && thanIdx > 0) {
          const qCl = partClausesAll.find(c => c.form === 'interrogative' && c.subjectNP)
          const sFromCl = qCl?.subjectNP ? stripLeadingArticles(qCl.subjectNP.fullText || qCl.subjectNP.rawText) : ''
          const thanC = qCl?.complements?.find(c => c.marker === 'than')
          const oFromCl = thanC ? stripLeadingArticles(thanC.expandedText || thanC.text) : ''
          const beforeThan = words.slice(0, thanIdx).filter(w => !CLOSED_CLASS_WORDS.has(normKey(w)) && normKey(w) !== askedComp)
          const afterThan = words.slice(thanIdx + 1).filter(w => !CLOSED_CLASS_WORDS.has(normKey(w)) && w !== '?')
          const sComp = sFromCl || beforeThan.join(' ')
          const oComp = oFromCl || afterThan.join(' ')
          if (sComp && oComp) {
            const solvedPolComp = solveReasonQuery(
              rs,
              {op: 'rop.check', rel: 'rel.more_than', subject: sComp, object: oComp, prop: askedComp},
              {cs: kb?.commonsense, knowledgeFacts: solverFacts, isWhQuestion: false, sessionState: rawSessionState}
            )
            emitFromSolved(solvedPolComp, {kind: 'qualitative-comparative', fallbackRel: 'more_than', sHint: sComp, oHint: oComp})
          }
        }
      }
    }

    // 3b-kin. Multi-hop Kinship Deduction ("Who is Clara's grandmother?", "How is Alice related to Clara?", "Is Alice Clara's grandmother?")
    const hasKinPremises = activePremises.some(
      p =>
        (p.prop && lookupKinshipTerm(p.prop)) ||
        ((p.rawObject || '').includes("'s ") && lookupKinshipTerm((p.rawObject || '').split(/'s\s+/i).at(-1))) ||
        (/\bof\s+/i.test(p.rawObject || '') && lookupKinshipTerm((p.rawObject || '').split(/\s+of\s+/i)[0]))
    )
    if (conclusions.length === 0 && hasKinPremises) {
      const qClauses = partClausesAll.filter(
        c =>
          c.form === 'interrogative' ||
          c.subjectNP?.rawTokens?.some(t => WH_WORDS.has(t.toLowerCase())) ||
          c.complements?.some(comp => WH_WORDS.has(normKey(comp.text)))
      )
      const qCl = qClauses.at(-1)
      if (qCl) {
        const sLow0 = qCl.subjectNP?.rawTokens?.[0]?.toLowerCase() ?? ''
        const compIsWho = qCl.complements.some(c => normKey(c.text) === 'who')
        // Form A: "Who is Clara's grandmother?" (syntacticChunker may place `Who` in `subjectNP` OR in `complements`!)
        if (sLow0 === 'who' || compIsWho) {
          const roleCarrier = sLow0 === 'who' ? qCl.complements[0] : qCl.subjectNP
          const roleWord = sLow0 === 'who' ? roleCarrier?.text ?? '' : roleCarrier?.rawText ?? ''
          const anchor =
            roleCarrier?.possessorTokens?.join(' ') ||
            roleCarrier?.ofTokens?.join(' ') ||
            roleCarrier?.ofModifierTokens?.join(' ') ||
            ''
          if (anchor && lookupKinshipTerm(roleWord)) {
            const solvedKin = solveReasonQuery(
              rs,
              {op: 'rop.check', rel: 'rel.has_prop', subject: '', object: anchor, prop: roleWord},
              {cs: kb?.commonsense, knowledgeFacts: solverFacts, isWhQuestion: true, sessionState: rawSessionState}
            )
            emitFromSolved(solvedKin, {kind: 'kinship', fallbackRel: 'kinship', oHint: anchor})
          }
        } else if (lowWords.includes('how') || (lowWords.includes('what') && lowWords.includes('to'))) {
          // Form B: "How is Alice related to Clara?" / "What is Dario to Felix?" / "What is the relationship of Lillian to Ashley?"
          const personA =
            partRelationalPair?.pattern === 'of-to'
              ? partRelationalPair.endpointA
              : qCl.subjectNP && !WH_WORDS.has(sLow0)
                ? qCl.subjectNP.rawText
                : ''
          let toPPText = qCl.complements.find(c => c.marker === 'to')?.text ?? ''
          if (!toPPText) {
            // In `"How is Lorraine related to Nancy?"`, `syntacticChunker` attaches `to Nancy` to `related` rather than `is`!
            for (const rows of Array.isArray(partReading) ? partReading : []) {
              const order = rows?.sourceOrder ?? []
              const toChunk = (rows?.chunks ?? []).find(
                c => c?.kind === 'nominal' && String(c.marker ?? '').toLowerCase() === 'to'
              )
              if (toChunk) {
                toPPText = (toChunk.parts ?? []).map(i => String(order[i]?.value ?? '')).join(' ').trim()
                break
              }
            }
          }
          const personB = partRelationalPair?.pattern === 'of-to' ? partRelationalPair.endpointB : toPPText
          if (personA && personB) {
            const solvedKin = solveReasonQuery(
              rs,
              {op: 'rop.check', rel: 'rel.has_prop', subject: personA, object: personB, prop: 'kinship'},
              {cs: kb?.commonsense, knowledgeFacts: solverFacts, isWhQuestion: true, sessionState: rawSessionState}
            )
            emitFromSolved(solvedKin, {kind: 'kinship', fallbackRel: 'kinship', sHint: personA, oHint: personB})
          }
        } else if (qCl.form === 'interrogative' && qCl.subjectNP && qCl.complements.length >= 1) {
          // Form C: "Is Alice Clara's grandmother?"
          const personA = qCl.subjectNP.rawText
          const c0 = qCl.complements[0]
          const roleWord = c0.text
          const personB = c0.possessorTokens?.join(' ') || c0.ofTokens?.join(' ') || ''
          if (personA && personB && lookupKinshipTerm(roleWord)) {
            const solvedKin = solveReasonQuery(
              rs,
              {op: 'rop.check', rel: 'rel.has_prop', subject: personA, object: personB, prop: roleWord},
              {cs: kb?.commonsense, knowledgeFacts: solverFacts, isWhQuestion: false, sessionState: rawSessionState}
            )
            emitFromSolved(solvedKin, {kind: 'kinship', fallbackRel: 'kinship', sHint: personA, oHint: personB})
          }
        }
      }
    }

    // 3b-spat. 2D 8-Direction + Clock-Face Spatial Algebra & Quantified Spatial Deduction
    if (conclusions.length === 0) {
      const multiTurnSpat = deduceMultiTurnSpatial({sessionState: retrieved.rawSessionState, history, partReading, rs})
      if (multiTurnSpat) {
        addConc({
          id: `wm.c${conclusions.length + 1}`,
          ...multiTurnSpat
        })
      }
    }
    const hasSpatialPremises = activePremises.some(
      p => (p.prop && lookupSpatialRelation(p.prop)) || parseSpatialComplement(p.rawObject || '')
    )
    if (conclusions.length === 0 && hasSpatialPremises) {
      const qClauses = partClausesAll.filter(
        c =>
          c.form === 'interrogative' ||
          c.subjectNP?.rawTokens?.some(t => WH_WORDS.has(t.toLowerCase())) ||
          c.complements?.some(comp => WH_WORDS.has(normKey(comp.text)))
      )
      const qCl = qClauses.at(-1)
      if (qCl) {
        const sLow0 = qCl.subjectNP?.rawTokens?.[0]?.toLowerCase() ?? ''
        let fullQPred = qCl.complements
          .map(c => (c.marker ? `${c.marker} ${c.expandedText || c.text}` : c.expandedText || c.text))
          .join(' ')
        // In inverted polar questions ("Is the lamp to the right of the cup?"), `repairNominalPP` attaches `"to the right of the cup"`
        // under `subjectNP` ("the lamp") rather than the copula verb! Check tokens following `subjectNP` in the interrogative sentence:
        if (!fullQPred && qCl.form === 'interrogative' && qCl.subjectNP) {
          const lastRows = (Array.isArray(partReading) ? partReading : []).at(-1)
          const order = lastRows?.sourceOrder ?? []
          const subjChunk = (lastRows?.chunks ?? []).find(c => c.id === qCl.subjectNP.chunkId)
          if (subjChunk?.parts?.length) {
            const afterSubjIdx = subjChunk.parts.at(-1) + 1
            const qSent = order[subjChunk.parts[0]]?.sent ?? 0
            const tailWords = []
            for (let ti = afterSubjIdx; ti < order.length; ti++) {
              if ((order[ti]?.sent ?? 0) !== qSent) break
              const v = String(order[ti]?.value ?? '').trim()
              if (v && v !== '?') tailWords.push(v)
            }
            fullQPred = tailWords.join(' ')
          }
        }
        const parsedQSp = parseSpatialComplement(fullQPred)
        if ((sLow0 === 'what' || sLow0 === 'which' || sLow0 === 'who') && parsedQSp) {
          const solvedSp = solveReasonQuery(
            rs,
            {op: 'rop.check', rel: 'rel.at_loc', subject: '', object: parsedQSp.object, prop: parsedQSp.spatial.canonical},
            {cs: kb?.commonsense, isWhQuestion: true, sessionState: rawSessionState}
          )
          emitFromSolved(solvedSp, {kind: 'spatial', fallbackRel: 'spatial', oHint: parsedQSp.object})
        } else if (
          (lowWords.includes('where') && (lowWords.includes('relative') || lowWords.includes('relation'))) ||
          (lowWords.includes('what') && lowWords.some(w => ['relation', 'direction', 'position'].includes(w))) ||
          (lowWords.includes('how') && lowWords.includes('positioned')) ||
          (partRelationalPair?.pattern === 'of-to' && lowWords.some(w => ['relation', 'position', 'direction'].includes(w)))
        ) {
          let entA =
            partRelationalPair?.pattern === 'of-to'
              ? canonicalizeSpatialEntity(partRelationalPair.endpointA)
              : qCl.subjectNP && !WH_WORDS.has(sLow0)
                ? canonicalizeSpatialEntity(qCl.subjectNP.rawText)
                : ''
          if (!entA || ['relation', 'direction', 'position'].includes(normKey(entA))) {
            const ofCarrier =
              qCl.complements.find(c => c.ofTokens?.length || c.ofModifierTokens?.length) ||
              (qCl.subjectNP?.ofModifierTokens?.length ? qCl.subjectNP : null)
            const ofToks = ofCarrier?.ofTokens || ofCarrier?.ofModifierTokens || []
            if (ofToks.length) entA = canonicalizeSpatialEntity(ofToks.join(' '))
            else {
              const ofPP = qCl.complements.find(c => c.marker === 'of')
              if (ofPP) entA = canonicalizeSpatialEntity(ofPP.text)
            }
          }
          const toPP = qCl.complements.find(c => c.marker === 'to' || c.marker === 'from')
          let entB =
            partRelationalPair?.pattern === 'of-to'
              ? canonicalizeSpatialEntity(partRelationalPair.endpointB)
              : toPP
                ? canonicalizeSpatialEntity(toPP.text)
                : ''
          if ((!entA || !entB) && lowWords.includes('of') && (lowWords.includes('to') || lowWords.includes('from'))) {
            const ofIdx = lowWords.indexOf('of')
            const toIdx = lowWords.findIndex((w, idx) => idx > ofIdx && (w === 'to' || w === 'from'))
            if (ofIdx >= 0 && toIdx > ofIdx + 1) {
              entA = entA || canonicalizeSpatialEntity(words.slice(ofIdx + 1, toIdx).join(' '))
              entB = entB || canonicalizeSpatialEntity(words.slice(toIdx + 1).filter(w => w !== '?').join(' '))
            }
          }
          if (entA && entB) {
            const solvedSp = solveReasonQuery(
              rs,
              {op: 'rop.check', rel: 'rel.at_loc', subject: entA, object: entB, prop: 'spatial'},
              {cs: kb?.commonsense, isWhQuestion: true, sessionState: rawSessionState}
            )
            emitFromSolved(solvedSp, {kind: 'spatial', fallbackRel: 'spatial', sHint: entA, oHint: entB})
          }
        } else if (qCl.form === 'interrogative' && qCl.subjectNP && parsedQSp) {
          const entA = stripLeadingArticles(qCl.subjectNP.rawText)
          const entB = stripLeadingArticles(parsedQSp.object)
          const solvedSp = solveReasonQuery(
            rs,
            {op: 'rop.check', rel: 'rel.at_loc', subject: entA, object: entB, prop: parsedQSp.spatial.canonical},
            {cs: kb?.commonsense, isWhQuestion: false, sessionState: rawSessionState}
          )
          emitFromSolved(solvedSp, {kind: 'spatial', fallbackRel: 'spatial', sHint: entA, oHint: entB})
        }
      }
    }

    // 3c. False-belief & Temporal location (`bAbI 1-3` & `ToMi`: `believe` scope, `moves_to`, `holds_at`, `at_loc`)
    const allChronPremises = rs.premises.filter(p => p && !p.retracted)
    const hasLocOrBeliefPremises = allChronPremises.some(p => ['at_loc', 'moves_to', 'holds_at', 'sees', 'told'].includes(p.rel))
    if (conclusions.length === 0 && hasLocOrBeliefPremises) {
      const asksBelief = lowWords.some(w => ['think', 'thinks', 'believe', 'believes', 'look'].includes(w)) || rs.scope?.mode === 'believe'
      if (asksBelief && lowWords.includes('where')) {
        // Prefer the syntactic subject of the belief verb ("Where does Anne think the apple is?" -> "Anne")!
        const beliefClauses = partClausesAll.filter(
          c => ['think', 'believe', 'look', 'search'].includes(c.verbLemma) && c.subjectNP && !WH_WORDS.has(normKey(c.subjectNP.rawText))
        )
        const syntacticBeliefAgent = beliefClauses[0]?.subjectNP?.rawText ? stripLeadingArticles(beliefClauses[0].subjectNP.rawText) : ''
        const syntacticInnerAgent = beliefClauses[1]?.subjectNP?.rawText ? stripLeadingArticles(beliefClauses[1].subjectNP.rawText) : null
        const candidateAgents = [
          ...new Set(
            allChronPremises.flatMap(p => [
              p.rel === 'sees' || p.rel === 'told' ? p.rawSubject || p.subject : '',
              p.scope?.agent || '',
              ['moves_to', 'at_loc'].includes(p.rel) ? p.rawSubject || p.subject : ''
            ]).filter(Boolean)
          )
        ]
        const namedAgent = syntacticBeliefAgent || candidateAgents.find(a => lowWords.includes(normKey(a))) || ''
        const agentPrem = allChronPremises.find(p => p.rel === 'sees' || p.rel === 'told' || p.scope?.agent)
        const agent = namedAgent || rs.scope?.agent || agentPrem?.rawSubject || agentPrem?.scope?.agent || ''

        const movedCandidates = allChronPremises.filter(
          p => ['moves_to', 'at_loc'].includes(p.rel) && normKey(p.rawSubject || p.subject) !== normKey(agent)
        )
        const namedObjPrem =
          [...movedCandidates].reverse().find(p => lowWords.includes(normKey(p.rawSubject || p.subject))) ||
          movedCandidates.at(-1)
        if (agent && namedObjPrem) {
          const objName = namedObjPrem.rawSubject || namedObjPrem.subject
          const belRs = {...rs, scope: {mode: 'believe', agent, anchor: syntacticInnerAgent}}
          const solvedBel = solveReasonQuery(
            belRs,
            {op: 'rop.belief', rel: 'rel.at_loc', subject: objName},
            {cs: kb?.commonsense, sessionState: rawSessionState}
          )
          emitFromSolved(solvedBel, {kind: 'belief', fallbackRel: 'at_loc', sHint: agent, oHint: objName})
        }
      } else if (lowWords[0] === 'where') {
        const beforeIdx = lowWords.indexOf('before')
        const beforeLoc = beforeIdx > 0 ? stripLeadingArticles(words.slice(beforeIdx + 1).filter(w => w !== '?').join(' ')) : ''
        const asksInitLoc =
          lowWords.includes('beginning') ||
          lowWords.includes('initially') ||
          lowWords.includes('originally') ||
          lowWords.includes('first')
        for (const cl of partClausesAll.filter(c => c.form === 'interrogative' || lowWords[0] === 'where')) {
          const targetNominal =
            (cl.subjectNP && !WH_WORDS.has(normKey(cl.subjectNP.rawText)) ? cl.subjectNP.rawText : '') ||
            cl.complements.find(c => !WH_WORDS.has(normKey(c.text)) && c.marker !== 'before')?.text ||
            ''
          const cleanT = stripLeadingArticles(targetNominal)
          if (cleanT) {
            const solvedLoc = solveReasonQuery(
              rs,
              {
                op: 'rop.temporal',
                rel: 'rel.at_loc',
                subject: cleanT,
                ...(beforeLoc ? {object: beforeLoc, prop: 'before'} : asksInitLoc ? {prop: 'beginning'} : {})
              },
              {cs: kb?.commonsense, knowledgeFacts: solverFacts, isWhQuestion: true, sessionState: rawSessionState}
            )
            if (emitFromSolved(solvedLoc, {kind: 'location', fallbackRel: 'at_loc', sHint: cleanT})) break
          }
        }
      }
    }

    // 3d. Polar deductive, meta-framed truth-evaluation (`...is it true, false, or unknown that: Gary is red.`),
    //     and non-universal quantifier checks (`is_a`, `has_prop`, `capable_of`, `has_part`, `at_loc`, `made_of`, `used_for`)
    if (conclusions.length === 0 && (retrieved.facts?.length || activePremises.length)) {
      if (partEmbeddedClaim?.subject && partEmbeddedClaim?.object) {
        const sText = partEmbeddedClaim.subject
        const oText = partEmbeddedClaim.object
        const qNeg = Boolean(partEmbeddedClaim.isTruthFrame && partEmbeddedClaim.negated)
        const candidateRels = partEmbeddedClaim.hasAuxCan
          ? ['rel.capable_of']
          : ['in', 'at', 'on'].includes(partEmbeddedClaim.marker)
            ? ['rel.at_loc']
            : partEmbeddedClaim.verbLemma === 'have'
              ? ['rel.has_part', 'rel.has_prop']
              : partEmbeddedClaim.compKind === 'modifier'
                ? ['rel.has_prop', 'rel.is_a']
                : ['rel.has_prop', 'rel.is_a']

        let emittedEmbedded = false
        for (const relTry of candidateRels) {
          const solved = solveReasonQuery(
            rs,
            {op: relTry === 'rel.at_loc' ? 'rop.temporal' : 'rop.check', rel: relTry, subject: sText, object: oText},
            {
              cs: kb?.commonsense,
              knowledgeFacts: solverFacts,
              sessionState: rawSessionState,
              strictRuleWorld: Boolean(partEmbeddedClaim.isTruthFrame),
              queryNegated: qNeg
            }
          )
          if (
            emitFromSolved(solved, {
              kind: 'deductive',
              fallbackRel: relTry.slice(4),
              sHint: sText,
              oHint: oText,
              isTruthFrame: Boolean(partEmbeddedClaim.isTruthFrame)
            })
          ) {
            emittedEmbedded = true
            break
          }
        }
        if (!emittedEmbedded && partEmbeddedClaim.isTruthFrame) {
          addConc({
            id: `wm.c${conclusions.length + 1}`,
            kind: 'deductive',
            verdict: 'unknown',
            subjects: [sText, oText],
            subject: sText,
            rel: candidateRels[0].slice(4),
            object: oText,
            answer: 'unknown',
            scope: 'told',
            summary: `${sText} ${candidateRels[0].slice(4)} ${oText} unknown`,
            shortAnswer: 'Unknown.',
            explanation: `I don't have enough evidence to tell whether ${sText} is ${qNeg ? 'not ' : ''}${oText}.`,
            sources: ['session'],
            premises: []
          })
        }
      }

      for (const rows of conclusions.length === 0 && Array.isArray(partReading) ? partReading : []) {
        const order = rows?.sourceOrder ?? []
        const chunks = rows?.chunks ?? []
        const qVerb = chunks.find(c => c.kind === 'verb' && c.form === 'interrogative')
        if (!qVerb) continue
        const subjC = chunks.find(c => c.kind === 'nominal' && c.verb === qVerb.id && c.role === 'subject')
        const compC = chunks.find(
          c =>
            (c.kind === 'nominal' && c.verb === qVerb.id && c.role !== 'subject') ||
            (c.kind === 'modifier' && c.verb === qVerb.id)
        )
        const sText = subjC
          ? (subjC.parts ?? []).map(i => order[i]?.value ?? '').join(' ').replace(/^(?:the|a|an)\s+/i, '').trim()
          : ''
        const vWords = (qVerb.parts ?? []).map(i => normKey(order[i]?.value)).filter(Boolean)
        const vHead = lemmaOf(vWords.at(-1) || '')
        const hasAuxCan = lowWords[0] === 'can' || chunks.some(c => c.kind === 'auxiliary' && c.verb === qVerb.id && normKey(order[c.parts?.[0]]?.value) === 'can')
        let oText = compC
          ? (compC.parts ?? []).map(i => order[i]?.value ?? '').join(' ').replace(/^(?:the|a|an)\s+/i, '').trim()
          : hasAuxCan && vHead && vHead !== 'be'
            ? vHead
            : ''
        if (!sText || !oText || CLOSED_CLASS_WORDS.has(normKey(sText))) continue

        const nonUniv = (retrieved.facts ?? []).find(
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

        const candidateRels = hasAuxCan
          ? ['rel.capable_of']
          : compC?.marker === 'in' || compC?.marker === 'at' || compC?.marker === 'on'
            ? ['rel.at_loc']
            : vHead === 'have'
              ? ['rel.has_part', 'rel.has_prop']
              : compC?.kind === 'modifier'
                ? ['rel.has_prop', 'rel.is_a']
                : ['rel.is_a', 'rel.has_prop']

        let matched = false
        for (const relTry of candidateRels) {
          const solved = solveReasonQuery(
            rs,
            {op: relTry === 'rel.at_loc' ? 'rop.temporal' : 'rop.check', rel: relTry, subject: sText, object: oText},
            {cs: kb?.commonsense, knowledgeFacts: solverFacts, sessionState: rawSessionState}
          )
          if (emitFromSolved(solved, {kind: 'deductive', fallbackRel: relTry.slice(4), sHint: sText, oHint: oText})) {
            matched = true
            break
          }
        }
        if (matched) break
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

const KNOWN_PUBLIC_FIELDS = new Set(normalizeDialogueLabels().field)
const KNOWN_PUBLIC_RELS = new Set(REASON_RELS)

const ALLOWED_SEM_CATS = new Set(WM_SEM_CATS)

const SELF_ENTITY_TOKENS = new Set(['', 'visitor', 'user', 'assistant', 'i', 'me', 'my', 'self'])

function attachPayload(w, payload) {
  Object.defineProperty(w, 'payload', {
    value: payload,
    enumerable: false,
    configurable: true
  })
  return w
}

function lemmaPhrase(raw) {
  const s = stripLeadingArticles(raw)
  if (!s) return ''
  return s
    .split(/\s+/)
    .map(lemmaOf)
    .filter(Boolean)
    .join(' ')
}

function buildPartLiteralIndex(partInput) {
  const words = partInput?.words ?? []
  const entries = []
  for (const w of partInput?.wires ?? []) {
    if (w?.type !== 'vm.value') continue
    const txt = String(get(w, 'text') ?? '').trim()
    if (!txt) continue
    const foundSpans = spans(words, txt)
    const pos = foundSpans.length ? foundSpans[0][0] : -1
    entries.push({
      id: w.id,
      text: txt,
      low: normKey(txt),
      stripped: stripLeadingArticles(txt),
      lem: lemmaPhrase(txt),
      desig: parseEntityDesignator(txt),
      pos
    })
  }
  return {words, entries}
}

function matchPhraseToLiteral(phrases, litIndex, {uniqueHeadCounts = null, allowUniqueHead = false} = {}) {
  const list = (Array.isArray(phrases) ? phrases : [phrases])
    .map(p => String(p ?? '').trim())
    .filter(p => p && !SELF_ENTITY_TOKENS.has(normKey(p)))
  if (!list.length || !litIndex.entries.length) return {refId: 'arg.none', pos: -1}

  for (const phrase of list) {
    const pDesig = parseEntityDesignator(phrase)
    if (pDesig) {
      const wantHead = lemmaOf(pDesig.head)
      const wantIdx = pDesig.index.toLowerCase()
      const hit = litIndex.entries.find(
        e => e.desig && lemmaOf(e.desig.head) === wantHead && e.desig.index.toLowerCase() === wantIdx
      )
      if (hit) return {refId: hit.id, pos: hit.pos}
      continue
    }

    const pLow = normKey(phrase)
    const pStrip = stripLeadingArticles(phrase)
    const pLem = lemmaPhrase(phrase)

    const exact = litIndex.entries.find(e => e.low === pLow || (pStrip && (e.low === pStrip || e.stripped === pStrip)))
    if (exact) return {refId: exact.id, pos: exact.pos}

    if (pLem) {
      const morph = litIndex.entries.find(e => e.lem === pLem && !e.desig)
      if (morph) return {refId: morph.id, pos: morph.pos}
    }

    if (allowUniqueHead && uniqueHeadCounts) {
      const toks = contentLemmas(phrase)
      const head = toks.at(-1) || ''
      if (head && !CLOSED_CLASS_WORDS.has(head) && uniqueHeadCounts.get(head) === 1) {
        const headHit = litIndex.entries.find(e => !e.desig && (e.lem === head || e.stripped === head))
        if (headHit) return {refId: headHit.id, pos: headHit.pos}
      }
    }
  }

  return {refId: 'arg.none', pos: -1}
}

function classifyFactSemCat(f, kb = null) {
  if (f.kinTerm || (f.prop && lookupKinshipTerm(f.prop)) || f.semanticCategory === 'kinship') return 'kinship'
  if (f.prop && lookupSpatialRelation(f.prop)) return 'spatial'
  const rel = normKey(f.relation || f.field)
  if (rel === 'connected_to') return 'connectivity'
  if (rel === 'more_than' || rel === 'less_than' || rel === 'before' || rel === 'after') return 'comparative'
  if (rel === 'antonym_of') return 'antonym'
  if (rel === 'capable_of') return 'capability'
  if (f.scopeMode === 'believe' || rel === 'sees' || rel === 'told') return 'belief'
  if (f.semanticCategory && ALLOWED_SEM_CATS.has(f.semanticCategory)) return f.semanticCategory
  if (ALLOWED_SEM_CATS.has(rel)) return rel
  if (rel === 'stay') return 'duration'
  if (rel === 'city' || rel === 'location' || rel === 'at_loc' || rel === 'moves_to' || rel === 'holds_at') return 'place'
  if (rel === 'party_size') return 'quantity'
  if (['cuisine', 'favorite_food', 'favorite_color', 'favorite_drink', 'favorite_music', 'likes'].includes(rel)) {
    return 'preference'
  }
  if (['is_a', 'has_prop', 'has_part', 'made_of', 'used_for', 'implies'].includes(rel)) return 'taxonomy'
  if (kb?.peekCachedValueSemantics && f.value) {
    const sem = kb.peekCachedValueSemantics(f.value, {subjectHead: rel})
    if (sem?.category && ALLOWED_SEM_CATS.has(sem.category)) return sem.category
  }
  return 'other'
}

function classifyConclusionSemCat(c) {
  switch (c.kind) {
    case 'kinship': return 'kinship'
    case 'spatial': return 'spatial'
    case 'graph-connectivity': return 'connectivity'
    case 'comparative':
    case 'polar-comparative':
    case 'difference':
    case 'qualitative-comparative': return 'comparative'
    case 'time-calc':
    case 'temporal-order': return 'time'
    case 'story-arithmetic': return 'quantity'
    case 'antonym':
    case 'choice-antonym': return 'antonym'
    case 'belief': return 'belief'
    case 'location': return 'place'
    default:
      if (c.rel === 'antonym_of') return 'antonym'
      if (c.rel === 'capable_of') return 'capability'
      if (c.rel === 'at_loc' || c.rel === 'moves_to') return 'place'
      return 'taxonomy'
  }
}

// Build de-lexicalized selectable `@wm.*` VSA wires for Step 4 Decision (Owner's V3 Template + Inter-Wire `ref` Architecture).
// Every VSA slot on `@wm.*` is strictly a closed-class `atom` or an inter-wire `ref` (`subjRef`, `objRef`, `predRef`, `slotRef`)
// — ZERO open-class `summary` prose, ZERO raw concrete digit strings, and ZERO proper-noun text flood `Decision`!
// Full concrete records remain attached via non-enumerable `w.payload` and `wm.*` arrays for Step 5 `Execution` & `render.mjs`.
export function buildSelectableWorkingMemoryWires(wm, {partReading = [], partInput = null, kb = null} = {}) {
  if (!wm) return []
  const activePartInput = partInput ?? buildPartInputWires(partReading)
  const litIndex = buildPartLiteralIndex(activePartInput)
  const sentenceAct = detectSentenceAct(partReading)
  const isQueryOrCmd = sentenceAct === 'interrogative' || sentenceAct === 'imperative'
  const wires = []

  // Count head-noun frequency across active facts so unique head nouns ("box" vs "bag") link cleanly without colliding shared heads ("cord" vs "cord")
  const uniqueHeadCounts = new Map()
  for (const f of wm.facts ?? []) {
    const ownerPhrase = f.owner ?? f.subject ?? ''
    if (!ownerPhrase || isEntityDesignator(ownerPhrase)) continue
    const head = contentLemmas(ownerPhrase).at(-1) || ''
    if (head) uniqueHeadCounts.set(head, (uniqueHeadCounts.get(head) ?? 0) + 1)
  }

  // 1. `@wm.offer*` (`wm.offer`)
  const offers = wm.offers ?? []
  const maxOfferTurn = offers.reduce((m, o) => Math.max(m, Number(o.turn ?? 0)), 0)
  for (const o of offers) {
    const targetRoles = (o.targets ?? []).map(t => t?.role).filter(Boolean)
    const targetVals = (o.targets ?? []).map(t => t?.after).filter(Boolean)
    const subjMatch = matchPhraseToLiteral([o.role, targetRoles[0]], litIndex, {uniqueHeadCounts, allowUniqueHead: true})
    const objMatch = matchPhraseToLiteral([targetRoles[1], targetVals[0]], litIndex)
    const predMatch = matchPhraseToLiteral([o.field], litIndex)
    const semCat = ALLOWED_SEM_CATS.has(normKey(o.field))
      ? normKey(o.field)
      : normKey(o.field) === 'stay'
        ? 'duration'
        : 'other'
    const firstRep = o.replacements?.[0] ?? null
    const unitDim = unitDimensionOf({
      scale: firstRep?.scale || '',
      unit: firstRep?.unit || '',
      countNoun: firstRep?.countNoun || ''
    })
    const anyMentioned = offers.some(off => {
      const roles = [off.role, ...(off.targets ?? []).map(t => t?.role)].filter(Boolean)
      return matchPhraseToLiteral(roles, litIndex, {uniqueHeadCounts, allowUniqueHead: true}).pos >= 0
    })
    const qRole =
      subjMatch.pos >= 0 || objMatch.pos >= 0
        ? 'asked'
        : anyMentioned
          ? 'distractor'
          : 'asked'
    const rank = offers.length > 1 && Number(o.turn ?? 0) < maxOfferTurn ? 'prior' : 'latest'

    wires.push(
      attachPayload(
        wire(
          o.id,
          'wm.offer',
          atom('kind', o.kind || 'replace'),
          ref('subjRef', subjMatch.refId),
          ref('objRef', objMatch.refId),
          ref('predRef', predMatch.refId),
          atom('qRole', qRole),
          atom('semCat', semCat),
          atom('unitDim', unitDim),
          atom('polarity', 'pos'),
          atom('rank', rank)
        ),
        o
      )
    )
  }

  // 2. `@wm.c*` (`wm.conclusion`)
  const conclusions = (wm.conclusions ?? []).slice(0, 4)
  for (const [cIdx, c] of conclusions.entries()) {
    const subjs = Array.isArray(c.subjects) && c.subjects.length ? c.subjects : [c.subject].filter(Boolean)
    const subjMatch = matchPhraseToLiteral([c.winner, subjs[0], c.subject], litIndex, {uniqueHeadCounts, allowUniqueHead: true})
    const objMatch = matchPhraseToLiteral([c.runnerUp, c.object, subjs[1]], litIndex, {uniqueHeadCounts, allowUniqueHead: true})
    const predMatch = matchPhraseToLiteral([c.rel, c.unit], litIndex)
    const semCat = classifyConclusionSemCat(c)
    const unitDim = unitDimensionOf({
      unit: c.unit || '',
      raw: isEntityDesignator(c.subject) || isEntityDesignator(c.object) ? (isEntityDesignator(c.subject) ? c.subject : c.object) : ''
    })
    const pol =
      c.verdict === 'no'
        ? 'neg'
        : c.verdict === 'unknown' || c.verdict === 'contradiction' || c.verdict === 'conflict'
          ? 'unknown'
          : 'pos'

    wires.push(
      attachPayload(
        wire(
          c.id,
          'wm.conclusion',
          atom('verdict', c.verdict || 'unknown'),
          atom('kind', c.kind || 'deductive'),
          ref('subjRef', subjMatch.refId),
          ref('objRef', objMatch.refId),
          ref('predRef', predMatch.refId),
          atom('qRole', 'asked'),
          atom('semCat', semCat),
          atom('unitDim', unitDim),
          atom('polarity', pol),
          atom('hasDiff', c.diff !== undefined ? 'true' : 'false'),
          atom('tie', c.verdict === 'tie' ? 'true' : 'false'),
          atom('rank', cIdx === 0 ? 'latest' : 'alt'),
          atom('scope', c.scope || 'public')
        ),
        c
      )
    )
  }

  // 3. `@wm.d*` (`wm.doubt`)
  for (const [dIdx, d] of (wm.doubts ?? []).slice(0, 3).entries()) {
    const subjMatch = matchPhraseToLiteral([d.spanLabel], litIndex)
    wires.push(
      attachPayload(
        wire(
          d.id,
          'wm.doubt',
          atom('kind', d.kind || 'ambiguity'),
          ref('subjRef', subjMatch.refId),
          ref('objRef', 'arg.none'),
          ref('predRef', 'arg.none'),
          atom('qRole', 'asked'),
          atom('semCat', 'other'),
          atom('unitDim', 'none'),
          atom('polarity', 'unknown'),
          atom('rank', dIdx === 0 ? 'latest' : 'alt')
        ),
        d
      )
    )
  }

  // 4. `@wm.n*` (`wm.nothing`)
  for (const [nIdx, n] of (wm.nothings ?? []).slice(0, 3).entries()) {
    const subjs = Array.isArray(n.subjects) ? n.subjects : []
    const subjMatch = matchPhraseToLiteral([subjs[0]], litIndex, {uniqueHeadCounts, allowUniqueHead: true})
    const objMatch = matchPhraseToLiteral([subjs[1]], litIndex, {uniqueHeadCounts, allowUniqueHead: true})
    const predMatch = matchPhraseToLiteral([n.spanLabel], litIndex)
    wires.push(
      attachPayload(
        wire(
          n.id,
          'wm.nothing',
          atom('reason', n.reason || 'no-records'),
          ref('subjRef', subjMatch.refId),
          ref('objRef', objMatch.refId),
          ref('predRef', predMatch.refId),
          atom('qRole', 'asked'),
          atom('semCat', n.reason === 'incompatible-units' ? 'comparative' : 'other'),
          atom('unitDim', 'none'),
          atom('polarity', 'unknown'),
          atom('rank', nIdx === 0 ? 'latest' : 'alt')
        ),
        n
      )
    )
  }

  // 5. `@wm.r*` (`wm.referent`)
  for (const [rIdx, r] of (wm.referents ?? []).slice(0, 4).entries()) {
    const subjMatch = matchPhraseToLiteral([r.spanLabel], litIndex)
    const objMatch = matchPhraseToLiteral([r.label], litIndex)
    wires.push(
      attachPayload(
        wire(
          r.id,
          'wm.referent',
          atom('kind', r.kind || 'told'),
          ref('subjRef', subjMatch.refId),
          ref('objRef', objMatch.refId),
          ref('predRef', 'arg.none'),
          atom('qRole', isQueryOrCmd ? 'asked' : 'subject'),
          atom('semCat', r.kind === 'public.place' ? 'place' : 'other'),
          atom('unitDim', 'none'),
          atom('polarity', 'pos'),
          atom('rank', rIdx === 0 ? 'latest' : 'alt')
        ),
        r
      )
    )
  }

  // 6. `@wm.f*` (`wm.fact`) — pre-match all facts to assign `qRole` (`target_a` vs `target_b` vs `asked` vs `distractor` vs `setup`)
  const rawFacts = wm.facts ?? []
  const preMatchedFacts = rawFacts.map(f => {
    const owner = f.owner ?? f.subject ?? ''
    const field = f.field ?? f.relation ?? ''
    const aliases = Array.isArray(f.aliases) ? f.aliases.filter(Boolean) : []
    const subjMatch = matchPhraseToLiteral([owner, f.subject, ...aliases], litIndex, {
      uniqueHeadCounts,
      allowUniqueHead: !f.candidate
    })
    const objMatch = matchPhraseToLiteral([f.value, f.prop], litIndex, {
      uniqueHeadCounts,
      allowUniqueHead: false
    })
    const predMatch = matchPhraseToLiteral([field, f.relation, f.prop, f.unit, f.countNoun], litIndex)
    const semCat = classifyFactSemCat(f, kb)
    const hasDesigEndpoint =
      f.numValue === undefined &&
      (!f.unit || f.unit === '') &&
      (isEntityDesignator(owner) || isEntityDesignator(f.subject) || isEntityDesignator(f.value))
    const unitDim = unitDimensionOf({
      scale: f.scale || '',
      unit: f.unit || '',
      countNoun: f.countNoun || '',
      isDesignator: hasDesigEndpoint
    })
    const entityPos = subjMatch.pos >= 0 ? subjMatch.pos : objMatch.pos
    const entityRefKey = subjMatch.refId !== 'arg.none' ? subjMatch.refId : objMatch.refId
    return {f, owner, field, subjMatch, objMatch, predMatch, semCat, unitDim, entityPos, entityRefKey}
  })

  // Distinct matched entity positions in query/imperative turns determine `target_a` (earlier entity) vs `target_b` (later entity)!
  const distinctQueryEntityRefs = []
  if (isQueryOrCmd) {
    const allMatched = preMatchedFacts.filter(
      m => !m.f.candidate && m.entityPos >= 0 && m.entityRefKey !== 'arg.none'
    )
    const toldMatched = allMatched.filter(m => m.f.origin === 'told')
    const sortedHits = (toldMatched.length ? toldMatched : allMatched).sort((a, b) => a.entityPos - b.entityPos)
    for (const h of sortedHits) {
      if (!distinctQueryEntityRefs.some(x => x.refId === h.entityRefKey)) {
        distinctQueryEntityRefs.push({refId: h.entityRefKey, pos: h.entityPos})
      }
    }
  }

  // Group max `(turnIndex, factSeq)` by `(ownerKey, semCat, isCandidate)` for recency `rank` (`latest` vs `prior` vs `alt`)
  const slotMaxRecency = new Map()
  const slotSeenCount = new Map()
  for (const m of preMatchedFacts) {
    const gk = `${normKey(m.owner)}|${m.semCat}|${Boolean(m.f.candidate)}`
    const t = Number(m.f.turnIndex ?? m.f.turn ?? 0)
    const seq = Number(m.f.factSeq ?? 0)
    const prev = slotMaxRecency.get(gk)
    if (!prev || t > prev.turn || (t === prev.turn && seq > prev.seq)) {
      slotMaxRecency.set(gk, {turn: t, seq})
    }
  }

  const partLowWords = (litIndex.words ?? []).map(normKey)
  const hasFirstPersonInQuery = isQueryOrCmd && partLowWords.some(w => FIRST_PERSON.has(w))

  for (const m of preMatchedFacts) {
    const {f, owner, field, subjMatch, objMatch, predMatch, semCat, unitDim, entityRefKey} = m
    let qRole = 'distractor'
    if (!isQueryOrCmd) {
      if (f.candidate || f.isPremiseCandidate) qRole = 'setup'
      else if (subjMatch.pos >= 0) qRole = 'subject'
      else if (objMatch.pos >= 0) qRole = 'object'
      else qRole = 'distractor'
    } else if (distinctQueryEntityRefs.length >= 2) {
      if (entityRefKey === distinctQueryEntityRefs[0].refId) qRole = 'target_a'
      else if (entityRefKey === distinctQueryEntityRefs[1].refId) qRole = 'target_b'
      else if (m.entityPos >= 0) qRole = 'object'
      else qRole = 'distractor'
    } else if (m.entityPos >= 0) {
      qRole = predMatch.pos >= 0 || distinctQueryEntityRefs.length === 1 ? 'asked' : subjMatch.pos >= 0 ? 'subject' : 'object'
    } else if (hasFirstPersonInQuery && !f.role && f.subjectKey === 'user') {
      qRole = predMatch.pos >= 0 ? 'asked' : 'subject'
    }

    const gk = `${normKey(owner)}|${semCat}|${Boolean(f.candidate)}`
    const maxRec = slotMaxRecency.get(gk) ?? {turn: 0, seq: 0}
    const curCount = (slotSeenCount.get(gk) ?? 0) + 1
    slotSeenCount.set(gk, curCount)
    const fTurn = Number(f.turnIndex ?? f.turn ?? 0)
    const fSeq = Number(f.factSeq ?? 0)
    const rank =
      f.preHashRank ??
      (fTurn < maxRec.turn || (fTurn === maxRec.turn && fSeq < maxRec.seq)
        ? 'prior'
        : f.origin !== 'told' && curCount > 1
          ? 'alt'
          : 'latest')

    const ownerLow = normKey(owner)
    const ownerKind = f.isBookingSlot || ownerLow === 'booking'
      ? 'booking'
      : ownerLow === 'assistant' || f.subjectKey === 'assistant'
        ? 'assistant'
        : !f.role && (ownerLow === 'visitor' || ownerLow === 'user' || f.subjectKey === 'user')
          ? 'self'
          : 'third_party'

    const cleanField = normKey(field)
    const cleanRel = normKey(f.relation || field)
    const slotRef = KNOWN_PUBLIC_FIELDS.has(cleanField)
      ? 'field.' + cleanField
      : KNOWN_PUBLIC_RELS.has(cleanRel)
        ? 'rel.' + cleanRel
        : 'arg.none'

    const pol = f.polarity === 'neg' ? 'neg' : 'pos'
    const quant = ['all', 'most', 'likely', 'even', 'some', 'rarely', 'never'].includes(f.quantifier)
      ? f.quantifier
      : 'all'

    wires.push(
      attachPayload(
        wire(
          f.id,
          'wm.fact',
          ref('subjRef', subjMatch.refId),
          ref('objRef', objMatch.refId),
          ref('predRef', predMatch.refId),
          ref('slotRef', slotRef),
          atom('qRole', qRole),
          atom('semCat', semCat),
          atom('unitDim', unitDim),
          atom('polarity', pol),
          atom('quantifier', quant),
          atom('ownerKind', ownerKind),
          atom('isCandidate', f.candidate || f.isPremiseCandidate ? 'true' : 'false'),
          atom('rank', rank),
          atom('origin', f.origin || 'told')
        ),
        f
      )
    )
  }

  return wires
}

export function summarizeWorkingMemory(wm, partReading = []) {
  if (!wm) return []
  const out = []
  const sentenceAct = detectSentenceAct(partReading)
  const hasDesig = partHasEntityDesignator(partReading)
  const clauseCount = Math.min(extractReadingClauses(partReading).length, 6)
  out.push(
    wire(
      'part.meta',
      'inferred.summary',
      atom('kind', 'frame'),
      atom('sentenceAct', sentenceAct),
      atom('hasDesignator', hasDesig ? 'true' : 'false'),
      atom('clauseCount', String(clauseCount))
    )
  )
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
  const sessionCtx = await retrieveFromSession(sessionState, history, partReading, kb)
  let wm = await retrieveFacts(sessionCtx, kb, partReading, history)
  let round = 0
  const unresolved = []

  if (enableDeduction) {
    while (round < MAX_ROUNDS) {
      round++
      wm = await deriveConclusions(wm, kb, partReading, {round, history})
      if ((wm.addedCount ?? 0) === 0) break
      if (round === MAX_ROUNDS) {
        unresolved.push({reason: 'round-limit', limit: MAX_ROUNDS})
      }
    }
  }

  // Prioritize active `owner === 'user'` (`personal`) facts on visitor-self queries ("my ..."),
  // and compute `preHashRank` (`latest` vs `prior` vs `alt`) from `(turnIndex, factSeq)` BEFORE hash sorting!
  const allRawFacts = wm.facts ?? []
  const partWordsLow = readingWords(partReading).map(normKey).filter(Boolean)
  const isSelfQuery = isQuestionReading(partReading) && partWordsLow.some(w => FIRST_PERSON.has(w))
  const priorityFacts = allRawFacts
    .filter(f => f.candidate || f.origin === 'told')
    .sort((a, b) => {
      if (isSelfQuery) {
        const aSelf = a.isVisitorSelf && a.factKind !== 'story' ? 0 : 1
        const bSelf = b.isVisitorSelf && b.factKind !== 'story' ? 0 : 1
        if (aSelf !== bSelf) return aSelf - bSelf
      }
      return 0
    })
  const externalFacts = allRawFacts
    .filter(f => !f.candidate && f.origin !== 'told')
    .slice(0, Math.max(2, 8 - priorityFacts.length))
  const rawCappedFacts = [...priorityFacts, ...externalFacts].slice(0, Math.max(8, priorityFacts.length))

  // Compute `preHashRank` & `recencyOrder` from `(turnIndex, factSeq)` BEFORE `deterministicSortAndAssignIds`!
  const preHashMaxByGroup = new Map()
  const preHashExtSeen = new Map()
  for (const [idx, f] of rawCappedFacts.entries()) {
    const owner = f.owner ?? f.subject ?? ''
    const semCat = classifyFactSemCat(f, kb)
    const gk = `${normKey(owner)}|${semCat}|${Boolean(f.candidate)}`
    const t = Number(f.turnIndex ?? f.turn ?? 0)
    const seq = Number(f.factSeq ?? idx)
    const prev = preHashMaxByGroup.get(gk)
    if (!prev || t > prev.turn || (t === prev.turn && seq > prev.seq)) {
      preHashMaxByGroup.set(gk, {turn: t, seq})
    }
  }
  const cappedFacts = rawCappedFacts.map((f, idx) => {
    const owner = f.owner ?? f.subject ?? ''
    const semCat = classifyFactSemCat(f, kb)
    const gk = `${normKey(owner)}|${semCat}|${Boolean(f.candidate)}`
    const maxRec = preHashMaxByGroup.get(gk) ?? {turn: 0, seq: 0}
    const t = Number(f.turnIndex ?? f.turn ?? 0)
    const seq = Number(f.factSeq ?? idx)
    const extCnt = (preHashExtSeen.get(gk) ?? 0) + 1
    preHashExtSeen.set(gk, extCnt)
    const preHashRank =
      t < maxRec.turn || (t === maxRec.turn && seq < maxRec.seq)
        ? 'prior'
        : f.origin !== 'told' && extCnt > 1
          ? 'alt'
          : 'latest'
    return {
      ...f,
      stableSourceId: f.toldFactId || f.id,
      recencyOrder: t * 100000 + seq,
      preHashRank,
      rank: preHashRank
    }
  })

  // Deterministic, turn-order-invariant content-hash permutation of selectable `@wm.*` candidates
  // so position #1 is NOT privileged and reordered turns produce identical candidate lists!
  const partSalt = readingWords(partReading).map(normKey).filter(Boolean).join(' ')
  const orderedConclusions = deterministicSortAndAssignIds(wm.conclusions ?? [], 'wm.c', concSemanticKey, partSalt)
  const orderedNothings = deterministicSortAndAssignIds(wm.nothings ?? [], 'wm.n', nothingSemanticKey, partSalt)
  const orderedDoubts = deterministicSortAndAssignIds(wm.doubts ?? [], 'wm.d', doubtSemanticKey, partSalt)
  const orderedOffers = deterministicSortAndAssignIds(wm.offers ?? [], 'wm.offer', offerSemanticKey, partSalt)
  const orderedFacts = deterministicSortAndAssignIds(cappedFacts, 'wm.f', factSemanticKey, partSalt)
  const orderedPreparedFacts = orderedFacts.filter(f => Boolean(f.candidate && !f.isPremiseCandidate))

  // Explicit bidirectional mapping between temporary per-part `@wm.offer*` refs and stable `sessionState` `offerId`s (Astra §2)
  const offerIdByWmRef = {}
  const wmRefByOfferId = {}
  for (const off of orderedOffers) {
    const stableId = off.offerId || off.id
    offerIdByWmRef[off.id] = stableId
    wmRefByOfferId[stableId] = off.id
  }

  wm = {
    ...wm,
    conclusions: orderedConclusions,
    nothings: orderedNothings,
    doubts: orderedDoubts,
    offers: orderedOffers,
    offerIdByWmRef: Object.freeze(offerIdByWmRef),
    wmRefByOfferId: Object.freeze(wmRefByOfferId),
    facts: orderedFacts,
    preparedFacts: Object.freeze(orderedPreparedFacts)
  }

  const partInput = buildPartInputWires(partReading)
  const selectableWires = buildSelectableWorkingMemoryWires(wm, {partReading, partInput, kb})
  const summaryWires = summarizeWorkingMemory(wm, partReading)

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
