// Step 2 · Retrieval <-> Step 3 · Deduction (`src/cognitive/working-memory.mjs`) — vsaLLM-proposal.md §2.
// Builds `workingMemory` per message part from `sessionState`, `history`, and `knowledgeBase`
// with ZERO diagram/board or personality-profiling references, ZERO ad-hoc open-class word lists,
// and ZERO hardcoded example sentences.
// Assigns deterministically ordered selectable wire reference IDs (`wm.c*`, `wm.f*`, `wm.d*`, `wm.n*`, `wm.r*`, `wm.offer*`)
// with full semantic summary slots so `vsaLLM` selects candidates by content unbinding, never by fixed index #1.

import {wire, atom, ref, get} from '../vsa/wires.mjs'
import {seed} from '../vsa/encoder.mjs'
import {normalizeDialogueLabels, REASON_RELS, WM_SEM_CATS} from '../tools/menu.mjs'
import {activeSessionFacts, unifiedActiveFacts, extractPreparedFactCandidates} from '../tools/session-facts.mjs'
import {
  resolveKnowledgeFocusAnaphor,
  extractEllipticalFollowUpInfo,
  findLastResolvedKnowledgeField
} from '../tools/knowledge.mjs'
import {
  solveReasonQuery,
  ensureReasonState,
  applyReasonAssert,
  extractClauseVerbPhrase,
  extractClauseComparativePhrase
} from '../tools/reasoning.mjs'
import {formatTwoReadingsReply} from '../tools/render.mjs'
import {
  comparativeOf,
  extractComparativeMorph,
  convertQuantity,
  humanizeQuantity,
  humanizeNumber,
  lookupUnit,
  parseNumberToken,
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
import {
  activeDeclaredEntities,
  activeCompleteDeclaredNetwork,
  readUnifiedToldFacts,
  projectPremisesFromToldFacts
} from './state.mjs'
import {getActiveDeductionEngine, projectPremisesToTypedAtoms} from './deduction-strategy.mjs'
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
    const f0 = forms[0] ?? ''
    const f1 = forms[1]
    if ((/([bgmnprt])\1$/u.test(f1) || /[aeiou][a-z]+ll$/u.test(f1)) && forms.includes(f1.slice(0, -1))) {
      return f1.slice(0, -1)
    }
    if (forms.includes(f1 + 'e') && (/[b-df-hj-np-tv-z]l$/u.test(f1) || /[cgvz]$/u.test(f1) || f0.endsWith('es'))) {
      return f1 + 'e'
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

function isQuestionReading(partReading) {
  const proj = projectPartReading(partReading)
  return Boolean(proj.isQuestion || proj.embeddedClaim?.isTruthFrame)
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
  const proj = projectPartReading(partReading)
  const currentFactsMap = activeSessionFacts(sessionState)
  const baseRs = ensureReasonState(sessionState?.reasonState)
  const projectedPremises = sessionState ? projectPremisesFromToldFacts(readUnifiedToldFacts(sessionState)) : baseRs.premises
  const rs = {
    ...baseRs,
    premises: projectedPremises,
    premiseKeys: projectedPremises.map(p => p.key).filter(Boolean)
  }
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

  // Prepare complete structured `wm.fact` candidates for declarative told statements in `partReading` (Opus §3.1).
  // Opus Review 18 §3.3: Do NOT emit visitor personal `hobby`/`quantity` candidates from a part that ends in a question
  // (e.g. `"I own a bassoon, two oboes, a harp and three lutes. How many musical instruments do I own?"`) unless answering an open question
  // OR it is a hedged declarative correction (`startsHedgedDeclarative`) OR a booking search constraint (`isBookingSlot`)!
  const rawPreparedAll = await extractPreparedFactCandidates(partReading, sessionState, kb)
  const rawPreparedCandidates =
    proj.isQuestion && !proj.startsHedgedDeclarative && !sessionState?.openQuestion
      ? rawPreparedAll.filter(c => c.isBookingSlot)
      : rawPreparedAll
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
  const anaphors = proj.anaphorMentions ?? []
  const roleEntities = [...new Set(facts.filter(f => f.role).map(f => f.role))]
  if (roleEntities.length >= 2 && anaphors.length > 0) {
    const spanWord = anaphors[0].word || 'one'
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
  } else if (roleEntities.length === 1 && anaphors.some(a => ANAPHOR_WORDS.has(a.word))) {
    const spanWord = anaphors.find(a => ANAPHOR_WORDS.has(a.word)).word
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
  const hasComparative = (proj.comparativeTokens?.length ?? 0) > 0
  const partContentSet = new Set(proj.contentWords.map(cw => cw.low))
  const singularAnaphor = anaphors.find(a => a.word === 'it' || a.word === 'that')
  if (
    roleEntities.length >= 2 &&
    !hasComparative &&
    singularAnaphor &&
    !roleEntities.some(re => partContentSet.has(normKey(re)))
  ) {
    const sp = singularAnaphor.word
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
    declaredNodes: activeDeclaredEntities(sessionState, proj.declaredEntities),
    completeDeclaredNetwork: activeCompleteDeclaredNetwork(sessionState, proj.isCompleteDeclaration),
    queryCandidate: null,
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
  const doubts = [...(sessionCtx.doubts ?? [])]
  const nothings = []
  let fIdx = facts.length
  let rIdx = referents.length

  if (!kb) {
    return {...sessionCtx, facts, referents, doubts, nothings, conclusions: []}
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

  const proj = projectPartReading(partReading)
  if (typeof kb.warmComparativeTerm === 'function') {
    for (const ct of proj.comparativeTokens ?? []) {
      await kb.warmComparativeTerm(ct.word)
    }
  }

  const seenTerms = new Set()
  const focusResolvedEntities = []

  // Resolve demonstrative focus anaphora ("that country", "this city" -> `sessionState.knowledgeFocus`, Opus §3.4)
  if (sessionCtx.rawSessionState?.knowledgeFocus) {
    for (const dem of proj.demonstrativeFocusNPs ?? []) {
      const resolvedEnt = await resolveKnowledgeFocusAnaphor(dem.fullText, partReading, sessionCtx.rawSessionState, kb)
      if (resolvedEnt) {
        const cleanEnt = String(resolvedEnt).replace(/^(?:the|a|an)\s+/i, '').trim()
        focusResolvedEntities.push({dem, entity: cleanEnt})
        referents.push({
          id: `wm.r${++rIdx}`,
          spanLabel: dem.fullText,
          normSpan: normKey(dem.fullText),
          label: cleanEnt,
          kind: 'focus.entity',
          confidence: 'strong',
          source: 'sessionState.knowledgeFocus'
        })
      }
    }
  }

  const nominalQueue = [
    ...focusResolvedEntities.map(fe => ({
      kind: 'nominal',
      text: fe.entity,
      cleanText: fe.entity.toLowerCase(),
      headLow: fe.dem.headNoun || '',
      isCapitalized: /^[A-Z]/.test(fe.entity),
      isProper: /^[A-Z]/.test(fe.entity),
      fromFocusAnaphor: true
    })),
    ...proj.nominalMentions
  ]

  for (const m of nominalQueue) {
    if (m.kind !== 'nominal') continue
    const span = m.text
    const clean = stripLeadingArticles(m.cleanText || span)
    if (!clean || seenTerms.has(clean)) continue
    seenTerms.add(clean)
    const headTok = m.headLow || clean.split(/\s+/).at(-1) || ''
    if (headTok && kb.isGenericTopNoun) await kb.isGenericTopNoun(headTok)
    if (m.isCapitalized && toldProperEntityKeys.has(clean)) continue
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
    // Surface multi-holder KB ambiguity (`biography` distinct historical figures across periods)
    if (m.isProper && clean.includes(' ') && typeof kb.find === 'function') {
      const dispName = stripLeadingArticles(m.text) || clean
      const bioRes = await kb.find(clean, 'knowledge.biography')
      const exactBio = (bioRes?.records ?? []).filter(
        r => r.type === 'k.biographies.person' && normKey(r.fields?.name) === clean
      )
      if (exactBio.length > 1) {
        const dispBioName = String(exactBio[0]?.fields?.name || dispName).trim()
        const holderDescs = []
        for (const r of exactBio) {
          const occ = String(r.fields?.occupation || '').toLowerCase()
          const byr = String(r.fields?.birth_year || '').trim()
          const bpl = String(r.fields?.birthplace || '').trim()
          const desc = [occ, byr ? `b. ${byr}` : '', bpl].filter(Boolean).join(', ')
          if (desc && !holderDescs.includes(desc)) holderDescs.push(desc)
          if (bpl) {
            facts.push({
              id: `wm.f${++fIdx}`,
              owner: dispBioName,
              field: 'birthplace',
              aliases: [],
              unit: '',
              subject: dispBioName,
              relation: 'birthplace',
              value: byr ? `${bpl} (${byr})` : bpl,
              summary: `${dispBioName} birthplace ${bpl} ${byr}`.trim(),
              polarity: 'pos',
              quantifier: 'all',
              origin: 'public',
              source: r.source || 'knowledge.biography'
            })
          }
        }
        if (holderDescs.length > 1) {
          doubts.push({
            id: `wm.d${doubts.length + 1}`,
            kind: 'multi_holder',
            spanLabel: dispBioName,
            candidates: holderDescs,
            holders: exactBio.map(r => ({
              id: r.id,
              name: r.fields?.name || dispBioName,
              birth_year: r.fields?.birth_year || '',
              birthplace: r.fields?.birthplace || '',
              occupation: String(r.fields?.occupation || '').toLowerCase(),
              source: r.source || 'knowledge.biography'
            })),
            reply: `Multiple historical figures match ${dispBioName}: ${holderDescs.join('; ')}.`
          })
        }
      }
    }
  }

  // Lexical Retrieval (`WordNet 3.1` + `ConceptNet` via `knowledgeBase`)
  const isQ = isQuestionReading(partReading)
  let oddOneOutCandidate = null
  let choiceConclusion = null
  let cycleConclusion = null
  let hasChoiceOptions = false

  if (isQ) {
    const choiceFrame = extractChoiceListFrame(partReading, history)
    if (choiceFrame?.options?.length >= 2) hasChoiceOptions = true
    const relConceptTerms = [
      ...new Set([
        ...proj.contentLemmas,
        ...proj.contentWords.map(cw => String(cw.raw ?? '').toLowerCase()).filter(Boolean)
      ])
    ]
    const relConcepts = typeof kb.relationConceptOf === 'function'
      ? (await Promise.all(relConceptTerms.map(w => kb.relationConceptOf(w)))).filter(Boolean)
      : []
    const asksAntonym = relConcepts.some(rc => rc.concept === 'antonym') || Boolean(proj.quoteFrame?.asksAntonym)
    const asksCycleNext =
      relConcepts.some(rc => rc.concept === 'next' || rc.concept === 'prev') ||
      proj.sentences.some(s => s.hasAfterPrep || s.hasBeforePrep)
    const asksOddOneOut =
      Boolean(proj.quoteFrame?.asksOddOneOut) || relConcepts.some(rc => rc.rel === 'odd_one_out')

    if (choiceFrame && (!choiceFrame.relationCue || choiceFrame.relationCue === 'commonsense_pred')) {
      if (asksOddOneOut) choiceFrame.relationCue = 'odd_one_out'
      else if (asksAntonym) choiceFrame.relationCue = 'antonym_of'
      else if (!choiceFrame.relationCue && relConcepts.some(rc => rc.concept === 'hypernym')) choiceFrame.relationCue = 'hypernym'
    }
    if (choiceFrame && typeof kb.resolveChoiceRelation === 'function' && (choiceFrame.options.length >= 2 || choiceFrame.relationCue === 'odd_one_out')) {
      choiceConclusion = await kb.resolveChoiceRelation(choiceFrame)
    }

    if (asksCycleNext && typeof kb.nextInCycle === 'function' && typeof kb.isCycleMember === 'function') {
      const cycleItems = []
      for (const cw of proj.contentWords) {
        if (cw.raw && (await kb.isCycleMember(cw.raw))) cycleItems.push(cw.raw)
      }
      if (cycleItems.length >= 1) {
        const asksPrev =
          relConcepts.some(rc => rc.concept === 'prev') ||
          proj.sentences.some(s => s.hasBeforePrep && !s.hasAfterPrep)
        const dir = asksPrev ? 'prev' : 'next'
        cycleConclusion = await kb.nextInCycle(cycleItems, {direction: dir})
      }
    }

    if (asksAntonym && !hasChoiceOptions && typeof kb.antonymsOf === 'function') {
      for (const term of seenTerms) {
        const termRel = typeof kb.relationConceptOf === 'function' ? await kb.relationConceptOf(term) : null
        if (termRel?.concept === 'antonym' || termRel?.concept === 'synonym' || (await kb.isMetaOrRelationalNoun?.(term))) continue
        const antRes = await kb.antonymsOf(term)
        for (const [antIdx, ant] of (antRes?.antonyms ?? []).slice(0, 3).entries()) {
          facts.push({
            id: `wm.f${++fIdx}`,
            owner: term,
            field: 'antonym_of',
            aliases: [],
            unit: '',
            subject: term,
            relation: 'antonym_of',
            value: ant,
            senseOrder: antIdx,
            summary: `${term} antonym_of ${ant}`,
            polarity: 'pos',
            quantifier: 'all',
            origin: 'public',
            source: antRes.sources?.[0] || 'wordnet 3.1'
          })
        }
      }
    }

    // Elliptical follow-up inherited-field retrieval ("And of Mongolia?", "What about a lobster?" — `Opus §2.2`)
    const inheritedField = findLastResolvedKnowledgeField(sessionCtx.rawSessionState, history)
    if (inheritedField && inheritedField !== 'kb.other' && typeof kb.find === 'function' && typeof kb.get === 'function') {
      const entityMentions = proj.nominalMentions.filter(
        m => m.kind === 'nominal' && !m.isWh && m.cleanText && !CLOSED_CLASS_WORDS.has(normKey(m.cleanText))
      )
      if (entityMentions.length === 1) {
        const entM = entityMentions[0]
        const {isElliptical} = extractEllipticalFollowUpInfo(proj, [entM.cleanText, entM.text])
        if (isElliptical) {
          const focusSrc =
            sessionCtx.rawSessionState?.knowledgeFocus?.source ||
            (['kb.capital', 'kb.country', 'kb.population', 'kb.currency', 'kb.continent'].includes(inheritedField)
              ? 'knowledge.places'
              : 'knowledge.general')
          const bRes = await kb.find(entM.cleanText, focusSrc)
          if (bRes?.status === 'found') {
            const got = kb.get({...bRes, query: entM.cleanText, source: focusSrc}, inheritedField, 'direction.out')
            if (got?.status === 'found' && got.values?.length) {
              const relSlot = inheritedField.replace(/^kb\./, '')
              const val0 = String(got.values[0]).trim()
              const alreadyHas = facts.some(
                f => normKey(f.subject) === normKey(entM.cleanText) && normKey(f.relation) === normKey(relSlot) && normKey(f.value) === normKey(val0)
              )
              if (!alreadyHas) {
                facts.push({
                  id: `wm.f${++fIdx}`,
                  owner: entM.cleanText,
                  field: relSlot,
                  aliases: [],
                  unit: '',
                  subject: entM.cleanText,
                  relation: relSlot,
                  value: val0,
                  summary: `${entM.cleanText} ${relSlot} ${val0}`,
                  polarity: 'pos',
                  quantifier: 'all',
                  origin: 'public',
                  source: focusSrc
                })
              }
            }
          }
        }
      }
    }

    if (asksOddOneOut && typeof kb.findOddOneOut === 'function') {
      const chunkTerms = []
      if (proj.colonListItems.length >= 3) {
        for (const seg of proj.colonListItems) {
          const span = stripLeadingArticles(seg)
          const low = normKey(span)
          if (low && !CLOSED_CLASS_WORDS.has(low) && !WH_WORDS.has(low) && !chunkTerms.some(x => normKey(x) === low)) {
            chunkTerms.push(span)
          }
        }
      } else {
        for (const m of proj.nominalMentions) {
          if (m.kind !== 'nominal' || m.isWh) continue
          const span = stripLeadingArticles(m.cleanText || m.text)
          const low = normKey(span)
          if (!low || CLOSED_CLASS_WORDS.has(low) || WH_WORDS.has(low)) continue
          if (await kb.isMetaOrRelationalNoun?.(low)) continue
          if (!chunkTerms.some(x => normKey(x) === low)) chunkTerms.push(span)
        }
      }
      if (chunkTerms.length >= 3 && chunkTerms.length <= 6) {
        oddOneOutCandidate = await kb.findOddOneOut(chunkTerms)
      }
    } else if (!asksAntonym && typeof kb.hypernymPathsOf === 'function' && seenTerms.size >= 2 && seenTerms.size <= 4) {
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

  return {...sessionCtx, facts, referents, doubts, nothings, oddOneOutCandidate, choiceConclusion, cycleConclusion, hasChoiceOptions, conclusions: []}
}

// Match quantities mentioned in `proj.contentWords` (returning matched items with their earliest token position).
function matchReferencedQuantities(quantities, proj) {
  const cWords = proj.contentWords ?? []
  const itemMeta = quantities.map(q => {
    const toks = contentLemmas(q.subject)
    const head = toks.at(-1) || lemmaOf(q.subject)
    return {q, toks, head}
  })

  const exactHits = []
  for (const m of itemMeta) {
    if (!m.toks.length) continue
    let foundPos = -1
    for (let i = 0; i + m.toks.length <= cWords.length; i++) {
      let ok = true
      for (let j = 0; j < m.toks.length; j++) {
        if (cWords[i + j].lemma !== m.toks[j]) {
          ok = false
          break
        }
      }
      if (ok) {
        foundPos = cWords[i].pos
        break
      }
    }
    if (foundPos >= 0) exactHits.push({q: m.q, pos: foundPos, exact: true})
  }
  if (exactHits.length > 0) {
    const hitSubjects = new Set(exactHits.map(h => h.q.subject))
    for (const m of itemMeta) {
      if (hitSubjects.has(m.q.subject) || !m.head) continue
      const sameHeadCount = itemMeta.filter(x => x.head === m.head).length
      if (sameHeadCount === 1) {
        const hitCw = cWords.find(cw => cw.lemma === m.head)
        if (hitCw) exactHits.push({q: m.q, pos: hitCw.pos, exact: false})
      }
    }
    return exactHits.sort((a, b) => a.pos - b.pos)
  }

  const headHits = []
  for (const m of itemMeta) {
    if (!m.head) continue
    const hitCw = cWords.find(cw => cw.lemma === m.head)
    if (hitCw) headHits.push({q: m.q, pos: hitCw.pos, exact: false})
  }
  return headHits.sort((a, b) => a.pos - b.pos)
}

async function detectComparative(proj, quantities, kb = null) {
  const qtyLemmas = new Set()
  for (const q of quantities) {
    for (const l of contentLemmas(q.subject)) qtyLemmas.add(l)
    if (q.unit) qtyLemmas.add(lemmaOf(q.unit))
    if (q.countNoun) qtyLemmas.add(lemmaOf(q.countNoun))
    if (q.field) qtyLemmas.add(lemmaOf(q.field))
  }
  const mainVerbs = (proj.verbMentions ?? []).map(vm => vm.lemma).filter(v => v && !CLOSED_CLASS_WORDS.has(v))
  const verbTakesMeasure = new Map()
  for (const v of mainVerbs) {
    if (!verbTakesMeasure.has(v)) {
      const vp = kb?.verbSemanticProfile ? await kb.verbSemanticProfile(v) : null
      verbTakesMeasure.set(v, Boolean(vp?.takesExtentOrMeasure))
    }
  }

  for (const ct of proj.comparativeTokens ?? []) {
    const w = ct.word
    const cand = kb?.resolveScaleComparative ? await kb.resolveScaleComparative(w) : comparativeOf(w)
    if (!cand) continue
    if (['more', 'most', 'less', 'least'].includes(w)) {
      const nextCw = (proj.contentWords ?? []).find(cw => cw.pos === ct.pos + 1)
      if (nextCw) {
        if (
          !lookupUnit(nextCw.low) &&
          !(kb?.resolveScaleComparative ? await kb.resolveScaleComparative(nextCw.low) : comparativeOf(nextCw.low)) &&
          !qtyLemmas.has(nextCw.lemma) &&
          !(await kb?.isMetaOrRelationalNoun?.(nextCw.lemma))
        ) {
          continue
        }
      } else {
        if (mainVerbs.length > 0 && !mainVerbs.every(v => verbTakesMeasure.get(v) || qtyLemmas.has(v))) {
          continue
        }
      }
    }
    return {compWord: cand, compIndex: ct.pos}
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

  const proj = projectPartReading(partReading)
  const qSent = [...(proj.sentences ?? [])].reverse().find(s => s.isQuestion) ?? proj.sentences.at(-1) ?? null
  const isQuestion = isQuestionReading(partReading)
  const quantities = retrieved.quantities ?? []

  // 1. Quantitative & stay-duration comparisons grouped strictly by physical dimension (`scale`)
  const {compWord, compIndex} = await detectComparative(proj, quantities, kb)
  const refMatches = matchReferencedQuantities(quantities, proj)

  const hasWhWord = Boolean(qSent?.isWhQuestion)
  const thanIdx = qSent?.thanTokenPos ?? -1
  const orIdx = qSent?.orTokenPos ?? -1
  const qArithCompConcepts =
    isQuestion && compWord && kb?.arithmeticQueryConceptsOf
      ? await kb.arithmeticQueryConceptsOf(proj.contentLemmas)
      : new Set()
  const isDifferenceWh = Boolean(
    isQuestion &&
      compWord &&
      (qSent?.howDegree === 'much' || qSent?.howDegree === 'many' || qArithCompConcepts.has('difference'))
  )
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
      compWord.axis === 'quantity' ||
      (Array.isArray(compWord.scales) && (compWord.scales.includes(q.scale) || compWord.scales.includes(q.field)))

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
          proj.anaphorMentions.length === 0 &&
          !proj.hasFirstPerson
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

  // 1b. Clock-Time + Duration Deduction (`9:15 + 40 minutes = 9:55`, `"starts at seven and lasts three hours" -> 10:00` — Opus §3.4)
  if (conclusions.length === 0) {
    const partClauses = extractReadingClauses(partReading)
    const clocks = [...(retrieved.clockTimes ?? [])]
    const durations = quantities.filter(q => q.scale === 'duration' && q.field !== 'stay')
    const spokenClockSpansLow = (proj.clocks ?? [])
      .map(pc => String(pc?.spanText ?? '').trim().toLowerCase())
      .filter(s => s.includes(' '))
    const isTruncatedSpokenClockPrefix = rawText => {
      const clean = String(rawText ?? '').trim().toLowerCase().replace(/^at\s+/, '').trim()
      return Boolean(clean && !clean.includes(' ') && spokenClockSpansLow.some(sp => sp.startsWith(`${clean} `)))
    }

    for (const pc of proj.clocks ?? []) {
      if (pc?.clock && !clocks.some(c => c.clock.totalMinutes === pc.clock.totalMinutes)) {
        const subj = partClauses.find(cl => Boolean(cl.subjectNP?.rawText))?.subjectNP?.rawText || 'start'
        clocks.push({subject: subj, field: 'time', clock: pc.clock})
      }
    }

    const tryBareHourClock = rawText => {
      if (isTruncatedSpokenClockPrefix(rawText)) return null
      const direct = parseClockTime(rawText)
      if (direct) return direct
      const hr = parseNumberToken(String(rawText ?? '').trim().toLowerCase().replace(/^at\s+/, ''))
      if (hr !== null && Number.isInteger(hr) && hr >= 1 && hr <= 23) {
        return parseClockTime(`${hr}:00`)
      }
      return null
    }

    for (const pf of [...(retrieved.preparedFacts ?? []), ...(retrieved.facts ?? [])]) {
      if (pf.unit === 'clock' || pf.field === 'time') {
        const clk = tryBareHourClock(pf.value)
        if (clk && !clocks.some(c => c.clock.totalMinutes === clk.totalMinutes)) {
          clocks.push({subject: pf.owner || pf.subject || 'start', field: 'time', clock: clk})
        }
      } else if (pf.field === 'duration') {
        const q = parseQuantityPhrase(pf.value)
        if (q && q.scale === 'duration' && !durations.some(d => d.value === q.value && d.unit === q.unit)) {
          durations.push({subject: pf.owner || pf.subject || 'duration', field: 'duration', value: q.value, unit: q.unit, scale: 'duration', canonicalValue: q.canonicalValue, raw: pf.value})
        }
      }
    }

    for (const cl of partClauses) {
      for (const comp of cl.complements) {
        const clk = comp.marker === 'at' ? tryBareHourClock(comp.text) : parseClockTime(comp.text)
        if (clk && !clocks.some(c => c.clock.totalMinutes === clk.totalMinutes)) {
          clocks.push({subject: cl.subjectNP?.rawText || 'start', field: 'time', clock: clk})
        } else if (!clk) {
          const q = parseQuantityPhrase(comp.text)
          if (q && q.scale === 'duration' && !durations.some(d => d.value === q.value && d.unit === q.unit)) {
            durations.push({subject: cl.subjectNP?.rawText || 'duration', field: 'duration', value: q.value, unit: q.unit, scale: 'duration', canonicalValue: q.canonicalValue, raw: comp.text})
          }
        }
      }
    }

    const asksArrivalOrFinishTime =
      (isQuestion || proj.sentenceAct === 'imperative') &&
      (qSent?.whWord === 'when' ||
        (qSent?.whWord === 'what' && proj.contentLemmas.includes('time')) ||
        proj.contentLemmas.some(l => l === 'arrive' || l === 'finish' || l === 'end' || l === 'clock'))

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

  // 1c. Multi-Turn & Multi-Clause Story Arithmetic Deduction + Mandatory `unused_quantity` Abstention (`Opus §3.4, §3.5`)
  // Skip ONLY when the question is a genuine taxonomic `how many <category>` query (`kb.isKindOf` matches a stated item
  // that is NOT the exact same noun phrase as `<category>`, working across ALL WordNet hypernyms!).
  let hasUnusedQuantityDoubt = false
  let looksTaxonomicKindCountQ = false
  if (isQuestion && qSent?.howDegree === 'many' && typeof kb?.isKindOf === 'function') {
    const allClsEarly = proj.clauses ?? []
    const hmCl = allClsEarly.find(c => (c.isQuestion || c.form === 'interrogative') && (c.sentIdx ?? 0) === (qSent.sentIdx ?? 0))
    const hmComp = (hmCl?.complements ?? []).find(c => !c.marker && c.kind === 'nominal')
    const toks = String(hmComp?.expandedText || hmComp?.text || '').trim().split(/\s+/).filter(Boolean)
    const startIdx = toks[0]?.toLowerCase() === 'how' && toks[1]?.toLowerCase() === 'many' ? 2 : toks[0]?.toLowerCase() === 'many' ? 1 : 0
    const qPhrase = []
    for (let i = startIdx; i < toks.length; i++) {
      const lw = toks[i].toLowerCase()
      if (CLOSED_CLASS_WORDS.has(lw) || ['do', 'does', 'did', 'are', 'is', 'have', 'has', 'had', 'can', 'will'].includes(lw)) break
      qPhrase.push(toks[i])
    }
    const singW = w => (typeof kb?.singularOf === 'function' ? kb.singularOf(w) : w.toLowerCase()) || w.toLowerCase()
    const targetSing = qPhrase.length
      ? [...qPhrase.slice(0, -1).map(w => w.toLowerCase()), singW(qPhrase.at(-1).toLowerCase())].join(' ').toLowerCase()
      : ''
    const declComps = allClsEarly
      .filter(c => !c.isQuestion && c.form === 'declarative')
      .flatMap(c => (c.complements ?? []).filter(cm => !cm.marker))
    if (
      targetSing &&
      targetSing !== 'item' &&
      targetSing !== 'thing' &&
      declComps.length > 0 &&
      !declComps.some(cm => String(cm.expandedText || cm.text || '').toLowerCase().includes(targetSing))
    ) {
      for (const cm of declComps) {
        const dtToks = String(cm.expandedText || cm.text || '').replace(/^(?:the|a|an)\s+/i, '').trim().split(/\s+/).filter(Boolean)
        const hs = dtToks.length ? singW(dtToks.at(-1).toLowerCase()) : ''
        if (hs && hs !== targetSing && !CLOSED_CLASS_WORDS.has(hs) && (await kb.isKindOf(hs, targetSing))) {
          looksTaxonomicKindCountQ = true
          break
        }
      }
    }
  }
  if (conclusions.length === 0 && isQuestion && !looksTaxonomicKindCountQ) {
    const storyCalc = await deduceStoryArithmetic({
      sessionState: retrieved.rawSessionState,
      history,
      partReading,
      quantities,
      kb
    })
    if (storyCalc?.isDoubt && storyCalc.kind === 'unused_quantity') {
      hasUnusedQuantityDoubt = true
      addDoubt({
        id: `wm.d${doubts.length + 1}`,
        kind: 'unused_quantity',
        spanLabel: storyCalc.spanLabel || 'unused quantities',
        candidates: storyCalc.candidates ?? [],
        unusedNumbers: storyCalc.unusedNumbers ?? [],
        reason: storyCalc.reason,
        reply: storyCalc.reply
      })
    } else if (storyCalc) {
      addConc({
        id: `wm.c${conclusions.length + 1}`,
        ...storyCalc
      })
    }
  }

  // 1d. Session-Quantity Delta Arithmetic Fallback (for multi-turn `sessionState.quantities` without `story` clauses)
  if (conclusions.length === 0 && !hasUnusedQuantityDoubt) {
    const qArithConcepts = kb?.arithmeticQueryConceptsOf ? await kb.arithmeticQueryConceptsOf(proj.contentLemmas) : new Set()
    const asksRemainingOrTotal =
      isQuestion &&
      (qSent?.howDegree === 'much' ||
        qSent?.howDegree === 'many' ||
        Boolean(qSent?.hasNowTemporal) ||
        qArithConcepts.has('remainder') ||
        qArithConcepts.has('aggregate'))

    if (asksRemainingOrTotal) {
      const qAskedU = (qSent?.contentLemmas ?? []).map(l => lookupUnit(l)).find(Boolean) ?? null
      const events = []
      for (const q of quantities) {
        if (q.deltaSign === 1 || q.deltaSign === -1 || (q.scale === 'duration' && q.field !== 'stay')) {
          events.push({
            sign: q.deltaSign || 1,
            role: q.deltaRole || 'gain',
            value: q.value,
            unit: q.unit,
            countNoun: q.countNoun,
            scale: q.scale,
            label: q.raw
          })
        }
      }

      if (events.length >= 2 && events.some(e => e.sign > 0)) {
        const anchor = events[0]
        const targetUnit =
          qAskedU && anchor.scale && qAskedU.scale === anchor.scale ? qAskedU.unit : anchor.unit
        const compatible = []
        let hasIncompat = false
        for (const ev of events) {
          if (targetUnit && ev.unit && lookupUnit(ev.unit)) {
            const conv = convertQuantity(ev.value, ev.unit, targetUnit)
            if (conv === null) hasIncompat = true
            else compatible.push({...ev, convValue: conv})
          } else if (!targetUnit && (!ev.countNoun || !anchor.countNoun || lemmaOf(ev.countNoun) === lemmaOf(anchor.countNoun))) {
            compatible.push({...ev, convValue: ev.value})
          } else {
            hasIncompat = true
          }
        }
        if (hasIncompat) {
          addDoubt({
            id: `wm.d${doubts.length + 1}`,
            kind: 'unused_quantity',
            spanLabel: 'incompatible quantities',
            candidates: events.map(e => String(e.label || e.value)),
            reason: 'Stored quantities have incompatible units without a connecting rate.',
            reply: "I can't safely combine those quantities because they measure incompatible units."
          })
        } else if (compatible.length >= 2) {
          let running = 0
          const stepParts = []
          for (const [idx, ev] of compatible.entries()) {
            running += ev.sign * ev.convValue
            const signedPrefix = idx === 0 ? '' : ev.sign < 0 ? '- ' : '+ '
            stepParts.push(`${signedPrefix}${ev.convValue}`)
          }
          const outVal = Math.round(running * 1e6) / 1e6
          const outText = targetUnit
            ? humanizeQuantity(outVal, targetUnit, {prose: false})
            : anchor.countNoun
              ? `${humanizeNumber(outVal)} ${Math.abs(outVal) === 1 ? lemmaOf(anchor.countNoun) : anchor.countNoun}`
              : humanizeNumber(outVal)
          addConc({
            id: `wm.c${conclusions.length + 1}`,
            kind: 'story-arithmetic',
            verdict: 'value',
            subjects: [targetUnit || anchor.countNoun || 'total'],
            subject: targetUnit || anchor.countNoun || 'remaining',
            rel: 'story_delta',
            answer: outText,
            unit: targetUnit || anchor.countNoun || '',
            diff: outVal,
            scope: 'told',
            summary: `${targetUnit || anchor.countNoun || 'amount'} left remaining ${outText}`,
            shortAnswer: `${outText}.`,
            explanation: `${outText} (${stepParts.join(' ')} = ${outText}).`,
            sources: ['told', 'calculator'],
            premises: compatible.map(e => `${e.sign > 0 ? '+' : '-'}${e.label}`)
          })
        }
      }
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

      // Inspect typed `proj.nominalMentions` to distinguish told/anaphoric reference vs external public entities!
      const externalNominals = []
      let mentionsToldEntityCount = 0
      for (const m of proj.nominalMentions) {
        if (m.kind !== 'nominal') continue
        const cLemmas = contentLemmas(m.cleanText || m.text).filter(w => !SHELL_HEADS.has(w) && !WH_WORDS.has(w))
        if (!cLemmas.length) continue
        if (cLemmas.some(l => toldEntityLemmas.has(l))) {
          mentionsToldEntityCount++
        } else {
          externalNominals.push({raw: m.cleanText || m.text, lemmas: cLemmas, isProper: m.isProper})
        }
      }

      const hasFirstPerson = Boolean(proj.hasFirstPerson)
      const hasCompToken = proj.comparativeTokens.length > 0
      const hasChoiceOrAnaphor =
        qSent?.whWord === 'which' ||
        qSent?.whWord === 'where' ||
        proj.anaphorMentions.length > 0 ||
        hasCompToken
      const asksWho = qSent?.whWord === 'who'
      const asksDirectKnownUserSlot =
        hasFirstPerson &&
        mentionsToldEntityCount === 0 &&
        externalNominals.some(n => n.lemmas.some(l => knownDirectUserFields.has(l)))

      const hasExternalProperNoun = externalNominals.some(
        n => n.isProper && !n.lemmas.some(l => toldEntityLemmas.has(l))
      )

      const whichSelectsToldEntity = Boolean(
        qSent?.whichNextLemma && toldEntityLemmas.has(qSent.whichNextLemma)
      )

      const isSingleEntityPublicFactQuery =
        !whichSelectsToldEntity &&
        mentionsToldEntityCount === 1 &&
        !hasFirstPerson &&
        !hasCompToken &&
        externalNominals.length > 0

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
        for (const cw of proj.contentWords) {
          if (SHELL_HEADS.has(cw.low) || ANAPHOR_WORDS.has(cw.low)) continue
          if (toldEntityLemmas.has(cw.lemma) || recordedPropLemmas.has(cw.lemma)) continue
          const vp = kb?.verbSemanticProfile ? await kb.verbSemanticProfile(cw.lemma) : null
          if (vp?.takesExtentOrMeasure) continue
          ungroundedTokens.push(cw.low)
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
    const sameTurnPrefixParts = (Array.isArray(history) ? history : [])
      .filter(h => h?.sameTurnPrefix && Array.isArray(h.reading) && h.reading.length > 0)
      .map(h => h.reading)
    const sameTurnAndCurrentParts = [...sameTurnPrefixParts, partReading]
    for (const rPart of sameTurnAndCurrentParts) {
      for (const kin of extractEmbeddedKinshipRelations(rPart)) {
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
      for (const rule of extractConjunctiveRulesFromReading(rPart, {isGenericHeadFn: kb?.peekIsGenericTopNoun})) {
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
    }
    const {
      relationalPair: partRelationalPair,
      embeddedClaim: partEmbeddedClaim
    } = extractFramingAndRelationalTarget(partReading)
    const partClausesAll = extractReadingClauses(partReading)
    const inlineSetupClauses = [
      ...sameTurnPrefixParts.flatMap(rPart => extractReadingClauses(rPart)),
      ...partClausesAll
    ]
    const hasFormalRuleContext =
      Boolean(partEmbeddedClaim?.isTruthFrame) ||
      rs.premises.some(
        p =>
          (Array.isArray(p?.antecedents) && p.antecedents.length >= 1) ||
          Boolean(p?.binaryRel) ||
          (Array.isArray(p?.relativeClauses) && p.relativeClauses.length >= 1)
      ) ||
      inlineSetupClauses.some(
        c =>
          (Array.isArray(c.relativeClauses) && c.relativeClauses.length >= 1) ||
          /^(?:all|every|each|any|no)\s+/i.test(String(c.subjectNP?.rawText ?? ''))
      ) ||
      sameTurnAndCurrentParts.some(rPart => extractConjunctiveRulesFromReading(rPart, {isGenericHeadFn: kb?.peekIsGenericTopNoun}).length > 0)

    for (const cl of inlineSetupClauses) {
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

      // Inline `connected_to` ("Lviv is connected to Tampere and Riga", "Brockhurst is next to Calloway", "There is an edge between X and Y")
      if (
        cl.predicate?.rel === 'connected_to' ||
        (vLem === 'be' &&
          (cl.predicate?.marker === 'next to' || cl.predicate?.marker === 'adjacent to') &&
          cl.predicate?.subjectArg &&
          cl.predicate?.objectArg)
      ) {
        if (
          vLem === 'be' &&
          (cl.predicate?.marker === 'next to' || cl.predicate?.marker === 'adjacent to')
        ) {
          rs = applyReasonAssert(
            rs,
            {
              rel: 'rel.connected_to',
              polarity: pol,
              weight: 'wt.all',
              subject: cl.predicate.subjectArg,
              object: cl.predicate.objectArg
            },
            {cs: kb?.commonsense}
          ).reason
          continue
        }
        let betweenComps = cl.complements.filter(c => c.marker === 'between' || c.coordinatedWith)
        if (betweenComps.length < 2 && cl.betweenEndpoints?.length >= 2) {
          betweenComps = cl.betweenEndpoints.map(text => ({text}))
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
      // or simple containment/room `at_loc` ("The key is in the hall", "Sally is in the kitchen")
      if (vLem === 'be') {
        const parsedSp = cl.spatialPredicate
        if (parsedSp) {
          rs = applyReasonAssert(
            rs,
            {rel: 'rel.at_loc', polarity: pol, weight: 'wt.all', subject: sRaw, object: parsedSp.object, prop: parsedSp.spatial.canonical},
            {cs: kb?.commonsense}
          ).reason
          continue
        }
        const locComp = cl.complements.find(c => ['in', 'at', 'on'].includes(c.marker) && !parseClockTime(c.text) && !parseQuantityPhrase(c.text))
        if (locComp) {
          rs = applyReasonAssert(
            rs,
            {rel: 'rel.at_loc', polarity: pol, weight: 'wt.all', subject: sRaw, object: locComp.text},
            {cs: kb?.commonsense}
          ).reason
          continue
        }
      }

      // Inline movement / pick-up / drop / room departure (`bAbI 1-3` & `ToMi`) via `kb.verbSemanticProfile` (VerbNet 3.4)!
      // Astra §2: Negated action events ("Ana did not pick up the key") MUST NOT update object/agent location state!
      const vProf = vLem && kb?.verbSemanticProfile ? await kb.verbSemanticProfile(vLem) : null
      const directItemComp = cl.complements.find(c => c.kind === 'nominal' && !c.marker)
      const destLocComp = cl.complements.find(c => ['to', 'into', 'in', 'on', 'inside'].includes(c.marker))

      if (vProf?.isScheduleOrMotion && !directItemComp && destLocComp) {
        if (cl.negated) {
          rs = applyReasonAssert(
            rs,
            {rel: 'rel.has_prop', polarity: 'mod.neg', weight: 'wt.all', subject: sRaw, object: `${vLem} ${destLocComp.text}`, binaryRel: vLem, binarySubj: sRaw, binaryObj: destLocComp.text},
            {cs: kb?.commonsense}
          ).reason
        } else {
          rs = applyReasonAssert(rs, {rel: 'rel.moves_to', polarity: 'mod.pos', weight: 'wt.all', subject: sRaw, object: destLocComp.text}, {cs: kb?.commonsense}).reason
        }
        continue
      }
      if (
        vProf?.isScheduleOrMotion &&
        directItemComp &&
        !destLocComp &&
        !parseClockTime(directItemComp.text) &&
        !parseQuantityPhrase(directItemComp.text) &&
        (vProf?.isDepartureMotion || vProf?.isEntryMotion)
      ) {
        const targetRel = vProf.isEntryMotion ? 'rel.moves_to' : 'rel.at_loc'
        const targetPol = vProf.isEntryMotion ? 'mod.pos' : 'mod.neg'
        if (cl.negated) {
          rs = applyReasonAssert(
            rs,
            {rel: 'rel.has_prop', polarity: 'mod.neg', weight: 'wt.all', subject: sRaw, object: `${vLem} ${directItemComp.text}`, binaryRel: vLem, binarySubj: sRaw, binaryObj: directItemComp.text},
            {cs: kb?.commonsense}
          ).reason
        } else {
          rs = applyReasonAssert(rs, {rel: targetRel, polarity: targetPol, weight: 'wt.all', subject: sRaw, object: directItemComp.text}, {cs: kb?.commonsense}).reason
        }
        continue
      }
      if (
        directItemComp &&
        !parseQuantityPhrase(directItemComp.text) &&
        !parseClockTime(directItemComp.text) &&
        vProf?.polarityDelta === 1 &&
        vProf?.deltaRole === 'gain' &&
        !vProf?.vnEffects?.includes('cost_asset')
      ) {
        if (cl.negated) {
          const cleanItem = stripLeadingArticles(directItemComp.text)
          rs = applyReasonAssert(
            rs,
            {rel: 'rel.has_prop', polarity: 'mod.neg', weight: 'wt.all', subject: sRaw, object: `${vLem} ${cleanItem}`, binaryRel: vLem, binarySubj: sRaw, binaryObj: cleanItem},
            {cs: kb?.commonsense}
          ).reason
        } else {
          rs = applyReasonAssert(rs, {rel: 'rel.holds_at', polarity: 'mod.pos', weight: 'wt.all', subject: directItemComp.text, object: sRaw}, {cs: kb?.commonsense}).reason
        }
        continue
      }
      if (
        directItemComp &&
        !parseQuantityPhrase(directItemComp.text) &&
        !parseClockTime(directItemComp.text) &&
        (vLem === 'pick' || (vProf?.vnEffects?.includes('transfer_in') && !vProf?.vnEffects?.includes('transfer_out') && !destLocComp && !hasFormalRuleContext))
      ) {
        if (cl.negated) {
          const cleanItem = stripLeadingArticles(directItemComp.text)
          rs = applyReasonAssert(
            rs,
            {rel: 'rel.has_prop', polarity: 'mod.neg', weight: 'wt.all', subject: sRaw, object: `${vLem} ${cleanItem}`, binaryRel: vLem, binarySubj: sRaw, binaryObj: cleanItem},
            {cs: kb?.commonsense}
          ).reason
        } else {
          rs = applyReasonAssert(rs, {rel: 'rel.holds_at', polarity: 'mod.pos', weight: 'wt.all', subject: directItemComp.text, object: sRaw}, {cs: kb?.commonsense}).reason
        }
        continue
      }
      if (
        directItemComp &&
        !parseQuantityPhrase(directItemComp.text) &&
        !parseClockTime(directItemComp.text) &&
        ((vProf?.isScheduleOrMotion && Boolean(destLocComp)) ||
          (vProf?.polarityDelta === -1 && vProf?.isScheduleOrMotion))
      ) {
        if (cl.negated) {
          const cleanItem = stripLeadingArticles(directItemComp.text)
          rs = applyReasonAssert(
            rs,
            {rel: 'rel.has_prop', polarity: 'mod.neg', weight: 'wt.all', subject: sRaw, object: `${vLem} ${cleanItem}`, binaryRel: vLem, binarySubj: sRaw, binaryObj: cleanItem},
            {cs: kb?.commonsense}
          ).reason
        } else if (destLocComp) {
          rs = applyReasonAssert(rs, {rel: 'rel.moves_to', polarity: 'mod.pos', weight: 'wt.all', subject: directItemComp.text, object: destLocComp.text}, {cs: kb?.commonsense}).reason
        } else {
          rs = applyReasonAssert(rs, {rel: 'rel.holds_at', polarity: 'mod.neg', weight: 'wt.all', subject: directItemComp.text, object: sRaw}, {cs: kb?.commonsense}).reason
        }
        continue
      }

      // Inline qualitative comparative clause ("Mabli is taller than Iorwerth.", "Corin is more unalert than Beryl.")
      if (vLem === 'be') {
        const thanComp = cl.complements.find(c => c.marker === 'than')
        const compProp = extractClauseComparativePhrase(cl)
        if (thanComp && compProp) {
          if (kb?.warmComparativeTerm) await kb.warmComparativeTerm(compProp)
          rs = applyReasonAssert(
            rs,
            {
              rel: 'rel.more_than',
              polarity: pol,
              weight: 'wt.all',
              subject: sFullOrRaw,
              object: thanComp.expandedText || thanComp.text,
              prop: compProp
            },
            {cs: kb?.commonsense}
          ).reason
          continue
        }
      }

      // Inline simple copular property / category clause ("Gary is green.", "All red things are bright.")
      if (vLem === 'be' && cl.complements.length === 1 && !cl.subjectNP.conjunctiveModifiers?.length) {
        const c0 = cl.complements[0]
        if (!c0.marker && !parseClockTime(c0.text) && !parseQuantityPhrase(c0.text)) {
          const isAllQ = /^(?:all|every|each|any)\s+/i.test(sRaw)
          const cleanS = sRaw.replace(/^(?:all|every|each|any)\s+/i, '').trim()
          const isNegQ = /^no\s+/i.test(sRaw)
          const effS = isNegQ ? sRaw.replace(/^no\s+/i, '').trim() : cleanS
          const effPol = isNegQ ? 'mod.neg' : pol
          const effWt = isNegQ ? 'wt.never' : 'wt.all'
          const effRel = c0.kind === 'modifier' ? 'rel.has_prop' : /^(?:a|an)\s+/i.test(c0.text) ? 'rel.is_a' : 'rel.has_prop'
          rs = applyReasonAssert(
            rs,
            {
              rel: effRel,
              polarity: effPol,
              weight: effWt,
              subject: effS,
              object: c0.text,
              ...(isNegQ ? {ruleQuantifier: 'no'} : isAllQ ? {ruleQuantifier: 'all'} : {})
            },
            {cs: kb?.commonsense}
          ).reason
        }
        continue
      }

      // Inline universal / rule-context verb-phrase rule ("All glassblowers work at night.", "All bakers get up early." — `Opus §3.2`)
      const inlineVp =
        hasFormalRuleContext && rs.premises.some(p => p?.binaryRel || (Array.isArray(p?.antecedents) && p.antecedents.some(a => a.includes(' '))))
          ? null
          : extractClauseVerbPhrase(cl)
      const isNoQVp = /^no\s+/i.test(sRaw)
      const isAllQVp = /^(?:all|every|each|any)\s+/i.test(sRaw)
      const isPluralGenVp = Boolean(cl.subjectNP?.isPlural) && !/^[A-Z]/.test(cl.subjectNP?.rawTokens?.at(-1) || '') && (isAllQVp || isNoQVp)
      if (inlineVp && !hasFormalRuleContext ? (isAllQVp || isNoQVp || isPluralGenVp) : (inlineVp && (isAllQVp || isNoQVp || isPluralGenVp || rs.premises.some(p => p && !p.retracted && p.rel === 'does_vp')))) {
        const cleanS = sRaw.replace(/^(?:all|every|each|any|no|the|a|an)\s+/i, '').trim()
        if (cleanS) {
          rs = applyReasonAssert(
            rs,
            {
              rel: 'rel.does_vp',
              polarity: isNoQVp ? 'mod.neg' : pol,
              weight: isNoQVp ? 'wt.never' : 'wt.all',
              subject: cleanS,
              object: inlineVp.vpText,
              ...(isNoQVp || isAllQVp ? {ruleQuantifier: isNoQVp ? 'no' : 'all'} : {})
            },
            {cs: kb?.commonsense}
          ).reason
          continue
        }
      }

      // Inline transitive relational fact or binary Horn rule in formal rule deduction ("Every cat that chases a mouse sees a dog.", "Tom chases Jerry.")
      if (hasFormalRuleContext && vLem && !['be', 'have'].includes(vLem) && cl.complements.length >= 1 && !cl.complements[0].marker) {
        const c0Raw = String(cl.complements[0].text ?? '').trim()
        const c0Clean = stripLeadingArticles(c0Raw)
        if (c0Clean && !parseClockTime(c0Clean) && !parseQuantityPhrase(c0Clean)) {
          const isNegQ = /^no\s+/i.test(sRaw)
          const isAllQ = /^(?:all|every|each|any)\s+/i.test(sRaw)
          const cleanS = sRaw.replace(/^(?:all|every|each|any|no|the|a|an)\s+/i, '').trim()
          rs = applyReasonAssert(
            rs,
            {
              rel: 'rel.has_prop',
              polarity: isNegQ ? 'mod.neg' : pol,
              weight: isNegQ ? 'wt.never' : 'wt.all',
              subject: cleanS,
              object: `${vLem} ${c0Clean}`,
              binaryRel: vLem,
              binarySubj: cleanS,
              binaryObj: c0Clean,
              ...(isNegQ ? {ruleQuantifier: 'no'} : isAllQ ? {ruleQuantifier: 'all'} : {}),
              ...(/^(?:a|an)\s+/i.test(c0Raw) ? {existentialObj: true} : {}),
              ...(cl.relativeClauses?.length ? {relativeClauses: cl.relativeClauses} : {})
            },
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
        const isMulti = Boolean(solved.multiHolder && solved.values.length > 1)
        const valAns = isMulti ? solved.values.join('; ') : solved.values[0]
        if (isMulti) {
          addDoubt({
            id: `wm.d${doubts.length + 1}`,
            kind: 'multi_holder',
            spanLabel: dispS || valAns,
            relation: solved.rel || fallbackRel,
            candidates: solved.values,
            reply: `Multiple valid records found for ${dispS || 'that'}: ${solved.values.join('; ')}.`
          })
        }
        addConc({
          id: `wm.c${conclusions.length + 1}`,
          kind,
          verdict: 'value',
          ...(isMulti ? {multiHolder: true, values: solved.values} : {}),
          subjects: [dispS, ...solved.values].filter(Boolean),
          subject: dispS || solved.values[0],
          rel: solved.rel || fallbackRel,
          object: valAns,
          answer: valAns,
          scope,
          summary: `${dispS} ${solved.rel || fallbackRel} ${valAns}`.trim(),
          shortAnswer: isMulti ? `Multiple valid records found: ${valAns}.` : `${valAns}.`,
          explanation: solved.steps?.length ? `${valAns} (${solved.steps.map(s => s.replace(/\s*\[[^\]]+\]$/, '')).join('; ')}).` : `${valAns}.`,
          sources: solved.sources ?? ['session'],
          premises: solved.steps ?? []
        })
        return true
      }
      if (solved.twoReadings && Array.isArray(solved.viaNodes) && solved.viaNodes.length > 0) {
        const dirTruth = solved.directTruth === 'false' ? 'false' : 'unknown'
        const twoReply = formatTwoReadingsReply({
          subject: dispS,
          object: dispO,
          viaNodes: solved.viaNodes,
          directTruth: dirTruth
        })
        const cleanSteps = (solved.steps ?? []).map(s => s.replace(/\s*\[[^\]]+\]$/, '')).join('; ')
        addDoubt({
          id: `wm.d${doubts.length + 1}`,
          kind: 'two_readings',
          spanLabel: `${dispS} ↔ ${dispO}`,
          subject: dispS,
          object: dispO,
          directTruth: dirTruth,
          reachableTruth: 'true',
          via: solved.viaNodes,
          path: solved.pathNodes ?? [dispS, ...solved.viaNodes, dispO],
          candidates: [dirTruth === 'false' ? 'direct connection (no)' : 'direct connection (unknown)', `path through ${solved.viaNodes.join(' → ')} (yes)`],
          premisesText: cleanSteps,
          reply: twoReply,
          explanation: cleanSteps ? `${twoReply.replace(/\.$/, '')} (${cleanSteps}).` : twoReply
        })
        addConc({
          id: `wm.c${conclusions.length + 1}`,
          kind: 'graph-connectivity',
          verdict: 'yes',
          truth: 'true',
          twoReadings: true,
          directTruth: dirTruth,
          viaNodes: solved.viaNodes,
          subjects: [dispS, dispO].filter(Boolean),
          subject: dispS,
          rel: 'reachable',
          object: dispO,
          answer: twoReply,
          scope,
          summary: `${dispS} reachable ${dispO} through ${solved.viaNodes.join(' ')}`.trim(),
          shortAnswer: twoReply,
          explanation: cleanSteps ? `${twoReply.replace(/\.$/, '')} (${cleanSteps}).` : twoReply,
          sources: solved.sources ?? ['session'],
          premises: solved.steps ?? []
        })
        addConc({
          id: `wm.c${conclusions.length + 1}`,
          kind: 'graph-connectivity',
          verdict: dirTruth === 'false' ? 'no' : 'unknown',
          truth: dirTruth,
          twoReadings: true,
          directTruth: dirTruth,
          viaNodes: solved.viaNodes,
          subjects: [dispS, dispO].filter(Boolean),
          subject: dispS,
          rel: 'connected_to',
          object: dispO,
          answer: twoReply,
          scope,
          summary: `${dispS} connected_to ${dispO} not directly`.trim(),
          shortAnswer: twoReply,
          explanation: cleanSteps ? `${twoReply.replace(/\.$/, '')} (${cleanSteps}).` : twoReply,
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
      ? (await Promise.all(proj.contentLemmas.map(w => kb.relationConceptOf(w)))).filter(Boolean)
      : []
    const focusRefs = (retrieved.referents ?? []).filter(r => r.kind === 'focus.entity' && r.label)
    if (conclusions.length === 0 && hasWhWord && focusRefs.length > 0 && relConceptsInQ.length > 0) {
      const fEnt = focusRefs[0].label
      for (const rc of relConceptsInQ) {
        const hitF = (retrieved.facts ?? []).find(
          f => f.origin === 'public' && normKey(f.subject) === normKey(fEnt) && normKey(f.relation) === normKey(rc.concept)
        )
        if (hitF?.value) {
          const sent =
            rc.concept === 'capital'
              ? `The capital of ${fEnt} is ${hitF.value}.`
              : rc.concept === 'country'
                ? `${fEnt} is in ${hitF.value}.`
                : `${fEnt}: ${hitF.value}.`
          addConc({
            id: `wm.c${conclusions.length + 1}`,
            kind: 'focus-knowledge',
            verdict: 'value',
            subjects: [fEnt, hitF.value],
            subject: fEnt,
            rel: rc.concept,
            object: hitF.value,
            answer: hitF.value,
            scope: 'public',
            summary: `${fEnt} ${rc.concept} ${hitF.value}`,
            shortAnswer: sent,
            explanation: sent,
            sources: [hitF.source || 'knowledgeBase.places'],
            premises: [`${focusRefs[0].spanLabel} = ${fEnt}`]
          })
          break
        }
      }
    }
    if (conclusions.length === 0 && !retrieved.hasChoiceOptions && (relConceptsInQ.some(rc => rc.concept === 'antonym') || proj.quoteFrame?.asksAntonym)) {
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
          const qTermSet = new Set(proj.contentWords.map(cw => cw.low))
          const contentTerms = [...new Set(antFacts.map(f => normKey(f.subject)))].filter(t => qTermSet.has(t))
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

    // 3a. Graph connectivity (`rel.connected_to`): derived from active graph facts & syntactic query form (zero `graphObjective` in Reading!)
    const hasConnPremises = activePremises.some(p => p.rel === 'connected_to')
    if (conclusions.length === 0 && hasConnPremises) {
      const qClauses = partClausesAll.filter(c => c.isQuestion || c.form === 'interrogative')
      let src = partRelationalPair?.endpointA ?? ''
      let dst = partRelationalPair?.endpointB ?? ''
      if (!src || !dst) {
        for (const cl of qClauses) {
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
          if (cl.betweenEndpoints?.length >= 2) {
            src = cl.betweenEndpoints[0]
            dst = cl.betweenEndpoints[1]
            break
          }
          if (cl.subjectNP && !cl.subjectNP.isFirstPerson && !cl.subjectNP.isSecondPerson && !WH_WORDS.has(normKey(cl.subjectNP.rawText)) && toPP) {
            src = cl.subjectNP.rawText
            dst = toPP.text
            break
          }
          // Opus Review 18 §5.1: `"Is there a way/route/path from Brockhurst to Dunmere?"` via pure `syntactic-chunk` `nominalMentions`
          const clSentIdx = cl.sentIdx ?? qSent?.sentIdx ?? 0
          const fromNom = proj.nominalMentions.find(m => m.sentIdx === clSentIdx && m.marker === 'from' && !m.isWh)
          const toNom = proj.nominalMentions.find(m => m.sentIdx === clSentIdx && m.marker === 'to' && !m.isWh)
          if (fromNom?.cleanText && toNom?.cleanText) {
            src = fromNom.cleanText
            dst = toNom.cleanText
            break
          }
        }
      }
      let qHasMotionVerb = false
      for (const cl of qClauses) {
        const vp = cl.verbLemma && kb?.verbSemanticProfile ? await kb.verbSemanticProfile(cl.verbLemma) : null
        if (vp?.isScheduleOrMotion) {
          qHasMotionVerb = true
          break
        }
      }
      const graphNodeNames = [src, dst].filter(Boolean)
      const hasHowMany = Boolean(qSent?.howDegree === 'many')
      const resolvedGraphObj = kb?.resolveGraphObjective
        ? await kb.resolveGraphObjective({
            lemmas: proj.contentLemmas,
            nodeNames: graphNodeNames,
            hasWhOrHowMany: Boolean(hasHowMany || qSent?.isWhQuestion),
            hasHowMany,
            hasSingleEndpoint: !dst,
            hasMotionVerb: qHasMotionVerb
          })
        : {
            objective: !dst && hasHowMany ? 'neighbor_degree' : hasHowMany ? 'min_hops' : qSent?.isWhQuestion ? 'shortest_path' : qHasMotionVerb ? 'reachable_path' : '',
            explicitStepsUnit: false
          }
      const asksSingleNodeDegree = !dst && resolvedGraphObj.objective === 'neighbor_degree'
      if (asksSingleNodeDegree && !src) {
        const qSentIdx = qSent?.sentIdx ?? 0
        const nodeM = proj.nominalMentions.find(
          m => m.sentIdx === qSentIdx && !m.isWh && (m.marker === 'of' || isEntityDesignator(m.cleanText) || m.isProper)
        )
        if (nodeM?.cleanText) src = nodeM.cleanText
      }
      const inferredObj = resolvedGraphObj.objective
      const explicitSteps = resolvedGraphObj.explicitStepsUnit

      if (src && (dst || inferredObj === 'neighbor_degree')) {
        const solvedConn = solveReasonQuery(
          rs,
          {op: 'rop.check', rel: 'rel.connected_to', subject: src, object: dst, prop: inferredObj},
          {
            cs: kb?.commonsense,
            knowledgeFacts: solverFacts,
            sessionState: rawSessionState,
            graphObjective: inferredObj,
            explicitStepsUnit: explicitSteps,
            declaredNodes: retrieved.declaredNodes ?? activeDeclaredEntities(rawSessionState, proj.declaredEntities),
            closedWorld: Boolean(retrieved.completeDeclaredNetwork || activeCompleteDeclaredNetwork(rawSessionState, proj.isCompleteDeclaration))
          }
        )
        if (solvedConn.missingWeights) {
          addDoubt({
            id: `wm.d${doubts.length + 1}`,
            kind: 'missing_edge_weights',
            spanLabel: `${solvedConn.displaySubject || src} ↔ ${solvedConn.displayObject || dst}`,
            candidates: [],
            reason: `Edge weights are not specified between ${solvedConn.displaySubject || src} and ${solvedConn.displayObject || dst}.`,
            reply: `I don't know — edge weights are not specified between ${solvedConn.displaySubject || src} and ${solvedConn.displayObject || dst}.`
          })
        } else if (solvedConn.verdict === 'unknown' && !solvedConn.partial) {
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
            explanation:
              inferredObj === 'direct_edge'
                ? `I don't know — the stated edges do not specify whether ${solvedConn.displaySubject || src} is directly connected to ${solvedConn.displayObject || dst}.`
                : `I don't know — I don't have enough evidence to tell whether there is a path between ${solvedConn.displaySubject || src} and ${solvedConn.displayObject || dst}.`,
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
      for (const p of rs.premises ?? []) {
        if (p && !p.retracted && ['more_than', 'less_than'].includes(p.rel) && p.prop && kb?.warmComparativeTerm) {
          await kb.warmComparativeTerm(p.prop)
        }
      }
      let askedComp = null
      const qSentIdx = qSent?.sentIdx ?? 0
      const qCompTokens = (proj.comparativeTokens ?? []).filter(ct => (ct.sentIdx ?? 0) === qSentIdx)
      for (const ct of qCompTokens.length ? qCompTokens : proj.comparativeTokens ?? []) {
        let candWord = ct.word
        if (['more', 'less', 'most', 'least'].includes(candWord)) {
          const nextAdj = proj.contentWords.find(x => x.pos === ct.pos + 1)
          if (nextAdj?.low) candWord = `${candWord} ${nextAdj.low}`
        }
        if (kb?.warmComparativeTerm) await kb.warmComparativeTerm(candWord)
        const ax = lookupComparativeAxis(candWord)
        if (ax && ax.primaryAxis !== 'degree' && ax.verifiedAdjective) {
          askedComp = candWord
          break
        }
      }
      if (conclusions.length === 0 && askedComp) {
        const qCl = partClausesAll.find(c => (c.form === 'interrogative' || c.isQuestion) && c.subjectNP)
        const thanC =
          qCl?.complements?.find(c => c.marker === 'than') ||
          proj.nominalMentions.find(m => m.sentIdx === qSentIdx && m.marker === 'than') ||
          null
        if (hasWhWord && !thanC) {
          const solvedWhComp = solveReasonQuery(
            rs,
            {op: 'rop.check', rel: 'rel.more_than', subject: '', object: '', prop: askedComp},
            {cs: kb?.commonsense, knowledgeFacts: solverFacts, isWhQuestion: true, sessionState: rawSessionState}
          )
          emitFromSolved(solvedWhComp, {kind: 'qualitative-comparative', fallbackRel: 'more_than'})
        } else if (!hasWhWord && thanC) {
          let sComp = qCl?.subjectNP ? stripLeadingArticles(qCl.subjectNP.fullText || qCl.subjectNP.rawText) : ''
          if (sComp && askedComp && sComp.toLowerCase().endsWith(` ${askedComp.toLowerCase()}`)) {
            sComp = sComp.slice(0, -(askedComp.length + 1)).trim()
          }
          const oComp = stripLeadingArticles(thanC.expandedText || thanC.text || thanC.cleanText || '')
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
    const hasKinPremises =
      activePremises.some(
        p =>
          (p.prop && lookupKinshipTerm(p.prop)) ||
          ((p.rawObject || '').includes("'s ") && lookupKinshipTerm((p.rawObject || '').split(/'s\s+/i).at(-1))) ||
          (/\bof\s+/i.test(p.rawObject || '') &&
            lookupKinshipTerm(String(p.rawObject || '').replace(/^(?:the|a|an)\s+/i, '').split(/\s+of\s+/i)[0]))
      ) ||
      rs.premises.some(p => p && !p.retracted && p.prop && lookupKinshipTerm(p.prop))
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
        if (sLow0 === 'who' || compIsWho) {
          const roleCarrier =
            sLow0 === 'who' && qCl.complements[0] && !WH_WORDS.has(normKey(qCl.complements[0].text))
              ? qCl.complements[0]
              : qCl.subjectNP && !WH_WORDS.has(sLow0)
                ? qCl.subjectNP
                : qCl.complements.find(
                    c => !WH_WORDS.has(normKey(c.text)) && (c.possessorTokens?.length || c.ofTokens?.length || lookupKinshipTerm(c.text))
                  )
          const roleWord = roleCarrier?.text ?? roleCarrier?.rawText ?? ''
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
        } else if (qSent?.whWord === 'how' || (qSent?.whWord === 'what' && qSent?.hasToPrep)) {
          const personA =
            partRelationalPair?.pattern === 'of-to'
              ? partRelationalPair.endpointA
              : qCl.subjectNP && !WH_WORDS.has(sLow0)
                ? qCl.subjectNP.rawText
                : ''
          const toPPText = qCl.toPPText || qCl.complements.find(c => c.marker === 'to')?.text || ''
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
    const hasSpatialPremises = activePremises.some(p => Boolean(p.prop && lookupSpatialRelation(p.prop)))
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
        const parsedQSp = qCl.spatialPredicate
        if ((sLow0 === 'what' || sLow0 === 'which' || sLow0 === 'who') && parsedQSp) {
          const solvedSp = solveReasonQuery(
            rs,
            {op: 'rop.check', rel: 'rel.at_loc', subject: '', object: parsedQSp.object, prop: parsedQSp.spatial.canonical},
            {cs: kb?.commonsense, isWhQuestion: true, sessionState: rawSessionState}
          )
          emitFromSolved(solvedSp, {kind: 'spatial', fallbackRel: 'spatial', oHint: parsedQSp.object})
        } else if (
          (qSent?.whWord === 'where' && qSent?.hasToPrep) ||
          (qSent?.whWord === 'what' && partRelationalPair?.pattern === 'of-to') ||
          qSent?.whWord === 'how'
        ) {
          const entA =
            partRelationalPair?.pattern === 'of-to'
              ? canonicalizeSpatialEntity(partRelationalPair.endpointA)
              : qCl.subjectNP && !WH_WORDS.has(sLow0)
                ? canonicalizeSpatialEntity(qCl.subjectNP.rawText)
                : ''
          const toPP = qCl.complements.find(c => c.marker === 'to' || c.marker === 'from')
          const entB =
            partRelationalPair?.pattern === 'of-to'
              ? canonicalizeSpatialEntity(partRelationalPair.endpointB)
              : toPP
                ? canonicalizeSpatialEntity(toPP.text)
                : qCl.toPPText
                  ? canonicalizeSpatialEntity(qCl.toPPText)
                  : ''
          if (entA && entB) {
            const solvedSp = solveReasonQuery(
              rs,
              {op: 'rop.check', rel: 'rel.at_loc', subject: entA, object: entB, prop: 'spatial'},
              {cs: kb?.commonsense, isWhQuestion: true, sessionState: rawSessionState}
            )
            emitFromSolved(solvedSp, {
              kind: 'spatial',
              fallbackRel: 'spatial',
              sHint: entA,
              oHint: entB,
              spatialTrace: {pair: [entA, entB], extractedRelations: solvedSp?.steps ?? [], chain: solvedSp?.chain ?? solvedSp?.steps ?? []}
            })
          }
        } else if (qCl.form === 'interrogative' && qCl.subjectNP && parsedQSp) {
          const entA = stripLeadingArticles(qCl.subjectNP.rawText)
          const entB = stripLeadingArticles(parsedQSp.object)
          const solvedSp = solveReasonQuery(
            rs,
            {op: 'rop.check', rel: 'rel.at_loc', subject: entA, object: entB, prop: parsedQSp.spatial.canonical},
            {cs: kb?.commonsense, isWhQuestion: false, sessionState: rawSessionState}
          )
          emitFromSolved(solvedSp, {
            kind: 'spatial',
            fallbackRel: 'spatial',
            sHint: entA,
            oHint: entB,
            spatialTrace: {pair: [entA, entB], askedRel: parsedQSp.spatial.canonical, extractedRelations: solvedSp?.steps ?? [], chain: solvedSp?.chain ?? solvedSp?.steps ?? []}
          })
        }
      }
    }

    // 3b-tax. Taxonomic Kind-Count Deduction (`Opus Review 18 §3.3 & Review 19 §2.3`, `Astra Review 19 §3`):
    // Zero raw-text regexes: reads `howDegree === 'many'` from `qSent`, matches owners (Ana vs Dan),
    // uses `kb.verbSemanticProfile` compatibility (`collect`/`own`/`keep`/`buy` <-> `have`), and checks prior-turn `toldFacts`!
    if (conclusions.length === 0 && proj.isQuestion && typeof kb?.isKindOf === 'function') {
      const hmSent = (proj.sentences ?? []).find(s => s.isQuestion && s.howDegree === 'many')
      const hmCl = partClausesAll.find(
        c => (c.isQuestion || c.form === 'interrogative') && (hmSent ? (c.sentIdx ?? 0) === (hmSent.sentIdx ?? 0) : true)
      )
      if (hmSent && hmCl) {
        const singWord = w => (typeof kb?.singularOf === 'function' ? kb.singularOf(w) : w.toLowerCase()) || w.toLowerCase()
        const normOwner = np => {
          if (!np) return 'visitor'
          if (np.isFirstPerson) return 'visitor'
          if (np.isSecondPerson) return 'assistant'
          return String(np.rawText ?? '').replace(/^(?:the|a|an)\s+/i, '').trim().toLowerCase() || 'visitor'
        }
        const hmComps = (hmCl.complements ?? []).filter(c => !c.marker && c.kind === 'nominal')
        const rawTargetTokens = []
        for (const comp of hmComps) {
          const toks = String(comp.expandedText || comp.text || '').trim().split(/\s+/).filter(Boolean)
          let startIdx = 0
          if (toks[0]?.toLowerCase() === 'how' && toks[1]?.toLowerCase() === 'many') startIdx = 2
          else if (toks[0]?.toLowerCase() === 'many') startIdx = 1
          for (let i = startIdx; i < toks.length; i++) {
            const lw = toks[i].toLowerCase()
            if (CLOSED_CLASS_WORDS.has(lw) || ['do', 'does', 'did', 'are', 'is', 'have', 'has', 'had', 'can', 'will'].includes(lw)) break
            rawTargetTokens.push(toks[i])
          }
          if (rawTargetTokens.length) break
        }
        const rawTargetPlural = rawTargetTokens.join(' ').trim()
        const targetToks = rawTargetTokens.filter(Boolean)
        const targetSing = targetToks.length
          ? [...targetToks.slice(0, -1).map(w => w.toLowerCase()), singWord(targetToks.at(-1).toLowerCase())]
              .join(' ')
              .toLowerCase()
          : ''
        if (targetSing && targetSing !== 'item' && targetSing !== 'thing') {
          const qOwner = normOwner(hmCl.subjectNP)
          const hmProf = hmCl.verbLemma && kb?.verbSemanticProfile ? await kb.verbSemanticProfile(hmCl.verbLemma) : null
          const hmIsPoss = hmCl.verbLemma === 'have' || Boolean(hmProf?.isPossessionOrKeeping) || Boolean(hmProf?.polarityDelta > 0)
          const declClauses = inlineSetupClauses.filter(
            c =>
              !c.isQuestion &&
              c.form === 'declarative' &&
              !c.negated &&
              !c.isEntityDeclaration &&
              (c.complements?.length ?? 0) >= 1
          )
          const matchedItems = []
          const seenItemSpan = new Set()
          const tryCountItem = async (rawItemText, dedupPrefix) => {
            const cText = String(rawItemText ?? '').trim()
            if (!cText) return
            const qParsed = parseQuantityPhrase(cText)
            let count = 1
            let nounPhrase = cText
            if (qParsed && Number.isFinite(qParsed.value) && qParsed.value >= 0) {
              count = qParsed.value
              nounPhrase = String(qParsed.countNoun || qParsed.itemNoun || cText).trim()
            } else {
              const firstTok = cText.split(/\s+/)[0]?.toLowerCase() || ''
              if (firstTok === 'a' || firstTok === 'an') {
                count = 1
                nounPhrase = cText.split(/\s+/).slice(1).join(' ').trim()
              }
            }
            const npClean = nounPhrase.replace(/^(?:the|a|an)\s+/i, '').trim()
            const npToks = npClean.split(/\s+/).filter(Boolean)
            const headSing = npToks.length ? singWord(npToks.at(-1).toLowerCase()) : ''
            if (!headSing || headSing === targetSing || CLOSED_CLASS_WORDS.has(headSing)) return
            const dedupKey = `${dedupPrefix}|${headSing}|${count}`
            if (seenItemSpan.has(dedupKey)) return
            const isMatch =
              (await kb.isKindOf(headSing, targetSing)) ||
              (targetToks.length > 1 && (await kb.isKindOf(npClean, targetSing)))
            if (isMatch) {
              seenItemSpan.add(dedupKey)
              matchedItems.push({label: npClean, head: headSing, count})
            }
          }
          // 1. Prior-turn active `sessionState.toldFacts` with matching owner
          for (const tf of readUnifiedToldFacts(rawSessionState)) {
            if (!tf || tf.active === false || tf.kind === 'entities') continue
            if (tf.kind === 'story' && tf.sentenceProjection?.clauses) {
              for (const pc of tf.sentenceProjection.clauses) {
                if (pc.isQuestion || pc.negated || !pc.complements?.length) continue
                const dcOwner = normOwner(pc.subjectNP)
                if (dcOwner !== qOwner) continue
                const dcProf = pc.verbLemma && kb?.verbSemanticProfile ? await kb.verbSemanticProfile(pc.verbLemma) : null
                const verbOk =
                  pc.verbLemma === hmCl.verbLemma ||
                  (hmIsPoss && (pc.verbLemma === 'have' || Boolean(dcProf?.isPossessionOrKeeping) || (dcProf?.polarityDelta ?? 0) > 0))
                if (!verbOk) continue
                for (const comp of pc.complements) {
                  if (comp.marker) continue
                  await tryCountItem(comp.expandedText || comp.text, `tf${tf.turnIndex ?? 0}.${pc.sentIdx ?? 0}`)
                }
              }
            }
          }
          // 2. Current-turn inline declarative clauses with matching owner
          for (const dc of declClauses) {
            const dcOwner = normOwner(dc.subjectNP)
            if (dcOwner !== qOwner) continue
            const dcProf = dc.verbLemma && kb?.verbSemanticProfile ? await kb.verbSemanticProfile(dc.verbLemma) : null
            const verbOk =
              !hmCl.verbLemma ||
              !dc.verbLemma ||
              dc.verbLemma === hmCl.verbLemma ||
              (hmIsPoss && (dc.verbLemma === 'have' || Boolean(dcProf?.isPossessionOrKeeping) || (dcProf?.polarityDelta ?? 0) > 0))
            if (!verbOk) continue
            for (const comp of dc.complements) {
              if (comp.marker) continue
              await tryCountItem(comp.expandedText || comp.text, `cur.${dc.sentIdx ?? 0}`)
            }
          }
          if (matchedItems.length >= 1) {
            const total = matchedItems.reduce((s, it) => s + it.count, 0)
            const breakdown = matchedItems.map(it => `${it.count} ${it.head}`).join(' + ')
            addConc({
              id: `wm.c${conclusions.length + 1}`,
              kind: 'arithmetic',
              verdict: 'value',
              subject: hmCl.subjectNP?.rawText || 'visitor',
              rel: 'count_of',
              object: rawTargetPlural,
              answer: String(total),
              diff: total,
              scope: 'told',
              summary: `count ${rawTargetPlural} ${total}`,
              explanation: `${total} ${rawTargetPlural} (${breakdown}).`,
              sources: ['session', 'knowledge'],
              premises: matchedItems.map(it => `${it.count} ${it.label}`)
            })
          }
        }
      }
    }

    // 3c. False-belief & Temporal location (`bAbI 1-3` & `ToMi`: `believe` scope, `moves_to`, `holds_at`, `at_loc`)
    const allChronPremises = rs.premises.filter(p => p && !p.retracted)
    const hasLocOrBeliefPremises = allChronPremises.some(p => ['at_loc', 'moves_to', 'holds_at', 'sees', 'told'].includes(p.rel))
    if (conclusions.length === 0 && hasLocOrBeliefPremises) {
      const beliefClauses = []
      for (const c of partClausesAll) {
        if (!c.subjectNP || WH_WORDS.has(normKey(c.subjectNP.rawText))) continue
        const vp = c.verbLemma && kb?.verbSemanticProfile ? await kb.verbSemanticProfile(c.verbLemma) : null
        const isBelOrSearch = Boolean(vp?.isEpistemicOrBelief) || (qSent?.whWord === 'where' && c.complements?.some(x => x.marker === 'for'))
        if (isBelOrSearch) beliefClauses.push(c)
      }
      const asksBelief = beliefClauses.length > 0 || rs.scope?.mode === 'believe'
      const qWordSet = new Set(proj.contentWords.map(cw => cw.low))

      if (asksBelief && qSent?.whWord === 'where') {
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
        const namedAgent = syntacticBeliefAgent || candidateAgents.find(a => qWordSet.has(normKey(a))) || ''
        const agentPrem = allChronPremises.find(p => p.rel === 'sees' || p.rel === 'told' || p.scope?.agent)
        const agent = namedAgent || rs.scope?.agent || agentPrem?.rawSubject || agentPrem?.scope?.agent || ''

        const movedCandidates = allChronPremises.filter(
          p => ['moves_to', 'at_loc'].includes(p.rel) && normKey(p.rawSubject || p.subject) !== normKey(agent)
        )
        const namedObjPrem =
          [...movedCandidates].reverse().find(p => qWordSet.has(normKey(p.rawSubject || p.subject))) ||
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
      } else {
        const whereSent = [...(proj.sentences ?? [])].reverse().find(s => s.isQuestion && s.whWord === 'where')
        if (whereSent) {
          const beforeLoc = whereSent.beforeTarget || ''
          const asksInitLoc = Boolean(whereSent.asksInitialTime)
          for (const cl of partClausesAll.filter(c => c.form === 'interrogative' || c.isQuestion)) {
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
            explanation: `I don't know — I don't have enough evidence to tell whether ${sText} is ${qNeg ? 'not ' : ''}${oText}.`,
            sources: ['session'],
            premises: []
          })
        }
      }

      const qClausesPolar = conclusions.length === 0
        ? partClausesAll.filter(c => c.form === 'interrogative' && c.subjectNP)
        : []
      for (const qCl of qClausesPolar) {
        const sText = stripLeadingArticles(qCl.subjectNP.rawText)
        const compC = qCl.complements?.[0] ?? null
        const vHead = qCl.verbLemma || ''
        const hasAuxCan = Boolean(qCl.hasAuxCan)
        const qVpPolar = rs.premises.some(p => p && !p.retracted && p.rel === 'does_vp') ? extractClauseVerbPhrase(qCl) : null
        const oText = qVpPolar
          ? qVpPolar.vpText
          : compC
            ? stripLeadingArticles(compC.text)
            : hasAuxCan && vHead && vHead !== 'be'
              ? vHead
              : ''
        if (!sText || !oText || CLOSED_CLASS_WORDS.has(normKey(sText)) || WH_WORDS.has(normKey(sText))) continue
        if (qVpPolar) {
          const solvedVp = solveReasonQuery(
            rs,
            {op: 'rop.check', rel: 'rel.does_vp', subject: sText, object: qVpPolar.vpText},
            {cs: kb?.commonsense, knowledgeFacts: solverFacts, sessionState: rawSessionState}
          )
          if (emitFromSolved(solvedVp, {kind: 'deductive', fallbackRel: 'does_vp', sHint: sText, oHint: qVpPolar.vpText})) {
            break
          }
          continue
        }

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

        const isBinRelQuery =
          qCl.predicate?.kind === 'binary_rel' &&
          qCl.predicate.rel !== 'connected_to' &&
          vHead &&
          vHead !== 'be' &&
          vHead !== 'have' &&
          activePremises.some(p => p.binaryRel === qCl.predicate.rel)

        // Iterative `Retrieval ↔ Deduction` fixed-point loop (`Opus §4`):
        // When `Deduction` needs additional KB taxonomy/lexical edges (`dRes.needs`), retrieve them from `kb`
        // as typed `origin: 'kb'` atoms without ever passing `kb` or `partProjection` into `Deduction`!
        let iterKbFacts = [...solverFacts]
        if (kb?.hypernymChain) {
          const fulfilledNeeds = []
          const seenKbEdge = new Set(iterKbFacts.map(f => `${f.rel}|${f.subject}|${f.object}`))
          for (let roundIdx = 0; roundIdx < 3; roundIdx++) {
            const typedIn = projectPremisesToTypedAtoms({
              premises: activePremises,
              kbFacts: iterKbFacts,
              declaredEntities: retrieved.declaredNodes ?? []
            })
            const qPredTry = isBinRelQuery ? qCl.predicate.rel : (compC?.kind === 'modifier' ? 'has_prop' : 'is_a')
            const dProbe = getActiveDeductionEngine().deriveConclusions({
              ...typedIn,
              needs: fulfilledNeeds,
              query: {
                pred: qPredTry,
                args: [normKey(sText), normKey(oText)],
                displayArgs: [sText, oText],
                negated: false,
                qualifiers: {
                  existentialObject: Boolean(isBinRelQuery && compC && /^(?:a|an|any|some)\s+/i.test(String(compC.text ?? '').trim()))
                }
              }
            })
            if (!dProbe.unknown || !dProbe.needs.length) break
            let addedNeed = false
            for (const nd of dProbe.needs) {
              const nk = `${nd.pred}:${nd.term}`
              if (fulfilledNeeds.includes(nk)) continue
              fulfilledNeeds.push(nk)
              if (nd.pred === 'is_a' && kb?.hypernymChain) {
                const chain = await kb.hypernymChain(nd.term, 6)
                for (let ci = 0; ci + 1 < chain.length; ci++) {
                  const child = normKey(chain[ci])
                  const parent = normKey(chain[ci + 1])
                  const ek = `is_a|${child}|${parent}`
                  if (child && parent && child !== parent && !seenKbEdge.has(ek)) {
                    seenKbEdge.add(ek)
                    iterKbFacts.push({
                      subject: child,
                      rawSubject: chain[ci],
                      rel: 'is_a',
                      object: parent,
                      rawObject: chain[ci + 1],
                      polarity: 1,
                      weight: 1.0,
                      weightLabel: 'all',
                      origin: 'knowledge',
                      source: 'wordnet 3.1'
                    })
                    addedNeed = true
                  }
                }
              } else if (nd.pred === 'antonym_of' && kb?.antonymsOf) {
                const antRes = await kb.antonymsOf(nd.term)
                for (const ant of antRes?.antonyms ?? []) {
                  const cAnt = normKey(ant)
                  const ek = `antonym_of|${normKey(nd.term)}|${cAnt}`
                  if (cAnt && !seenKbEdge.has(ek)) {
                    seenKbEdge.add(ek)
                    iterKbFacts.push({
                      subject: normKey(nd.term),
                      rawSubject: nd.term,
                      rel: 'antonym_of',
                      object: cAnt,
                      rawObject: ant,
                      polarity: 1,
                      weight: 1.0,
                      weightLabel: 'all',
                      origin: 'knowledge',
                      source: 'wordnet 3.1'
                    })
                    addedNeed = true
                  }
                }
              } else if (['has_part', 'capable_of', 'used_for', 'made_of', 'is_a'].includes(nd.pred) && kb?.commonsense?.bySubject) {
                for (const ce of kb.commonsense.bySubject.get(normKey(nd.term)) ?? []) {
                  if (ce.rel !== nd.pred) continue
                  const ek = `${ce.rel}|${ce.subject}|${ce.object}`
                  if (!seenKbEdge.has(ek)) {
                    seenKbEdge.add(ek)
                    iterKbFacts.push({
                      ...ce,
                      origin: ce.origin || 'commonsense',
                      source: ce.source || 'commonsense'
                    })
                    addedNeed = true
                  }
                }
              }
            }
            if (!addedNeed) break
          }
        }

        const isExistentialQueryObj = Boolean(compC && /^(?:a|an|any|some)\s+/i.test(String(compC.text ?? '').trim()))
        if (isBinRelQuery) {
          const solvedBin = solveReasonQuery(
            rs,
            {op: 'rop.check', rel: 'rel.has_prop', subject: sText, object: oText, binaryQueryRel: qCl.predicate.rel, existentialQueryObj: isExistentialQueryObj},
            {cs: kb?.commonsense, knowledgeFacts: iterKbFacts, sessionState: rawSessionState, existentialQueryObj: isExistentialQueryObj}
          )
          if (emitFromSolved(solvedBin, {kind: 'deductive', fallbackRel: qCl.predicate.rel, sHint: sText, oHint: oText})) {
            break
          }
          continue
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
            {cs: kb?.commonsense, knowledgeFacts: iterKbFacts, sessionState: rawSessionState}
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
  const entries = []
  for (const w of partInput?.wires ?? []) {
    if (w?.type !== 'vm.value') continue
    const txt = String(get(w, 'text') ?? '').trim()
    if (!txt) continue
    const pos = w.spanMeta?.pos ?? -1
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
  return {entries}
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

  const hasFirstPersonInQuery = isQueryOrCmd && Boolean(projectPartReading(partReading).hasFirstPerson)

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
  const proj = projectPartReading(partReading)
  const allRawFacts = wm.facts ?? []
  const isSelfQuery = isQuestionReading(partReading) && Boolean(proj.hasFirstPerson)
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
  const partSalt = proj.partSalt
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
    return [...(wm.facts ?? [])]
      .filter(f => (f.quantifier || 'all') === 'all')
      .sort((a, b) => (a.senseOrder ?? 999) - (b.senseOrder ?? 999))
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
