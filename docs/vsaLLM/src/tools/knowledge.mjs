// Tool Family 2: Public Knowledge (`src/tools/knowledge.mjs`) — vsaLLM-proposal.md §3.
// Executes `tool.knowledge-find` and `tool.knowledge-get` against `knowledgeBase` with
// genuine `found` / `miss` / `ambiguous` / `pending` outcomes and Explanatory Coverage guard.

import {ANAPHOR_WORDS, CLOSED_CLASS_WORDS} from '../kb/grammar.mjs'
import {normalizeTerm} from '../kb/commonsense.mjs'
import {lemmatiseWord} from '../vendor/nlu/morph.mjs'
import {projectPartReading} from '../cognitive/reading.mjs'

const NO_RELATION_ABSTENTION = "I don't know — I don't have information about that."

export function extractEllipticalFollowUpInfo(proj, entityTerms = []) {
  if (!proj) return {isElliptical: false, predicateLemmas: []}
  const entitySet = new Set()
  for (const raw of entityTerms) {
    const clean = normalizeTerm(raw)
    if (!clean) continue
    entitySet.add(clean)
    for (const f of lemmatiseWord(clean)) {
      const nf = normalizeTerm(f)
      if (nf) entitySet.add(nf)
    }
    for (const tok of clean.split(/\s+/)) {
      if (!tok) continue
      entitySet.add(tok)
      for (const f of lemmatiseWord(tok)) {
        const nf = normalizeTerm(f)
        if (nf) entitySet.add(nf)
      }
    }
  }
  const qLemmas = (proj.contentLemmas ?? []).map(normalizeTerm).filter(Boolean)
  const vLemmas = (proj.verbMentions ?? []).map(v => normalizeTerm(v.lemma)).filter(Boolean)
  const nonCopulaVerbs = vLemmas.filter(v => v && v !== 'be')
  const predicateLemmas = [
    ...qLemmas.filter(l => !entitySet.has(l) && !CLOSED_CLASS_WORDS.has(l)),
    ...nonCopulaVerbs.filter(l => !entitySet.has(l) && !CLOSED_CLASS_WORDS.has(l))
  ]
  const whWords = (proj.sentences ?? []).map(s => s.whWord).filter(Boolean)
  const hasIncompatibleWh = whWords.some(w => ['where', 'when', 'who', 'why'].includes(w))
  // Require genuine elliptical syntactic structure:
  //   - verbless fragment / preposition-led NP / `"What/How about X?"` (`vLemmas.length === 0`), OR
  //   - anaphoric copular `"What is it for/of X?"` (`subj` is anaphoric + prepositional complement),
  //   NEVER a full finite copular `"What is X?"` clause!
  const isVerbless = vLemmas.length === 0
  const hasAnaphorPrepEllipsis =
    vLemmas.length === 1 &&
    vLemmas[0] === 'be' &&
    (proj.clauses ?? []).some(
      c =>
        ANAPHOR_WORDS.has(normalizeTerm(c.subjectNP?.rawText)) &&
        (c.complements ?? []).some(comp => ['of', 'for', 'in', 'about'].includes(comp.marker))
    )
  const isElliptical =
    (isVerbless || hasAnaphorPrepEllipsis) &&
    predicateLemmas.length === 0 &&
    nonCopulaVerbs.length === 0 &&
    !hasIncompatibleWh
  return {isElliptical, predicateLemmas}
}

export function findLastResolvedKnowledgeField(sessionState = null, history = []) {
  const kf = sessionState?.knowledgeFocus
  if (Array.isArray(history) && history.length > 0) {
    const prevEx = history.at(-1)
    if (prevEx?.sameTurnPrefix) {
      return kf?.field && Number.isFinite(kf.turn) && kf.turn === prevEx.turn ? String(kf.field) : null
    }
    const calls = prevEx?.calls ?? []
    const outcomes = prevEx?.outcomes ?? []
    for (let j = calls.length - 1; j >= 0; j--) {
      if (calls[j]?.type === 'tool.knowledge-get' && outcomes[j]?.status === 'found' && (outcomes[j]?.field || calls[j]?.args?.field)) {
        return String(outcomes[j]?.field || calls[j].args.field)
      }
      if (calls[j]?.type === 'tool.reason-render' && outcomes[j]?.status === 'found' && outcomes[j]?.items?.[0]?.scope === 'public') {
        const rel = String(outcomes[j].items[0].rel ?? '').trim()
        if (rel) return rel.startsWith('kb.') ? rel : `kb.${rel}`
        if (kf?.field && kf.turn === prevEx?.turn) return String(kf.field)
      }
    }
    return null
  }
  if (kf?.field) {
    if (Number.isFinite(sessionState?.turnIndex) && Number.isFinite(kf.turn) && kf.turn < sessionState.turnIndex) {
      return null
    }
    return String(kf.field)
  }
  return null
}

export function findLastResolvedKnowledgeSchemaSlot(sessionState = null, history = []) {
  const kf = sessionState?.knowledgeFocus
  if (Array.isArray(history) && history.length > 0) {
    const prevEx = history.at(-1)
    if (prevEx?.sameTurnPrefix) {
      return kf?.schemaSlot && Number.isFinite(kf.turn) && kf.turn === prevEx.turn ? String(kf.schemaSlot) : null
    }
    const calls = prevEx?.calls ?? []
    const outcomes = prevEx?.outcomes ?? []
    for (let j = calls.length - 1; j >= 0; j--) {
      if (calls[j]?.type === 'tool.knowledge-get' && outcomes[j]?.status === 'found') {
        const slot = outcomes[j]?.knowledgeFocus?.schemaSlot || outcomes[j]?.matchedSchemaSlots?.[0]
        if (slot) return String(slot)
      }
    }
    return null
  }
  if (kf?.schemaSlot) {
    if (Number.isFinite(sessionState?.turnIndex) && Number.isFinite(kf.turn) && kf.turn < sessionState.turnIndex) {
      return null
    }
    return String(kf.schemaSlot)
  }
  return null
}

function isFunctionWordOnly(term) {
  const parts = String(term ?? '')
    .trim()
    .toLowerCase()
    .split(/\s+/)
    .map(w => w.replace(/^[^a-z0-9]+|[^a-z0-9]+$/g, ''))
    .filter(Boolean)
  return !parts.length || parts.every(p => CLOSED_CLASS_WORDS.has(p))
}

function readingQuestionContext(reading) {
  const proj = projectPartReading(reading)
  return {
    proj,
    isQuestion: Boolean(proj.isQuestion),
    isFirstPersonEpisodic: Boolean(proj.isFirstPersonEpisodicQuestion)
  }
}

export async function resolveKnowledgeFocusAnaphor(rawQuery, reading = [], sessionState = null, kb = null) {
  const kf = sessionState?.knowledgeFocus
  if (!kf) return null
  const proj = Array.isArray(reading) && reading.length ? projectPartReading(reading) : null
  const demList = proj?.demonstrativeFocusNPs ?? []
  const normArg = String(rawQuery ?? '').trim().toLowerCase().replace(/^(?:the|a|an)\s+/, '')
  const matchedDem = demList.find(
    d => normArg === d.fullText.toLowerCase() || normArg === d.headNoun || normArg === d.rawHead.toLowerCase()
  )
  const isBareAnaphor = normArg === 'it' || normArg === 'that' || normArg === 'this' || normArg === 'there'
  if (!matchedDem && !isBareAnaphor) return null

  const head = matchedDem?.headNoun || ''
  const ansEntity = String(kf.entity || kf.value || kf.term || '').trim()
  const queriedEntity = String(kf.queriedTerm || kf.term || '').trim()
  if (!head) return ansEntity || queriedEntity || null

  if (ansEntity) {
    if (kf.kind === head) return ansEntity
    if (head === 'country' && kb?.commonsense?.capitalCityOf?.(ansEntity.toLowerCase())) return ansEntity
    if (head === 'city' && kb?.commonsense?.capitalCountryOf?.(ansEntity.toLowerCase())) return ansEntity
    if (kb?.isKindOf && (await kb.isKindOf(ansEntity, 'place')) && (head === 'place' || head === 'location')) {
      return ansEntity
    }
  }
  if (queriedEntity) {
    if (kf.queriedKind === head) return queriedEntity
    if (head === 'city' && (kf.field === 'kb.country' || kb?.commonsense?.capitalCountryOf?.(queriedEntity.toLowerCase()))) {
      return queriedEntity
    }
    if (head === 'country' && (kf.field === 'kb.capital' || kb?.commonsense?.capitalCityOf?.(queriedEntity.toLowerCase()))) {
      return queriedEntity
    }
  }
  return ansEntity || queriedEntity || null
}

export async function executeKnowledgeFind(call, {kb, resolveWireText, stepNumber, batchStore, reading = [], sessionState = null}) {
  const rawQuery = resolveWireText(call.args?.query).trim()
  const focusResolved = await resolveKnowledgeFocusAnaphor(rawQuery, reading, sessionState, kb)
  const query = (focusResolved || rawQuery).trim()
  const source = String(call.args?.source ?? 'knowledge.general')

  if (!query || isFunctionWordOnly(query)) {
    return {
      status: 'rejected',
      reason: 'empty-or-function-word-query',
      origin: 'tool.knowledge-find'
    }
  }

  const qCtx = readingQuestionContext(reading)
  if (qCtx.isFirstPersonEpisodic) {
    const batchId = `batch.t${stepNumber}`
    const stored = {status: 'miss', total: 0, matched: '', records: [], query, source, batchId, episodicBlocked: true}
    batchStore.set(batchId, stored)
    batchStore.set(`batch.${stepNumber}`, stored)
    batchStore.set(`b${stepNumber}`, stored)
    return {
      status: 'miss',
      count: 0,
      total: 0,
      batchId,
      query,
      source,
      origin: 'tool.knowledge-find',
      reply: NO_RELATION_ABSTENTION
    }
  }

  const res = typeof kb.findAcrossDomains === 'function'
    ? await kb.findAcrossDomains(query, source)
    : await kb.find(query, source)
  const resolvedSource = res.source || source
  const resolvedDomain = res.resolvedDomain || resolvedSource.replace(/^knowledge\./, '')
  const crossDomainFallback = Boolean(res.crossDomainFallback && resolvedSource !== source)
  const batchId = `batch.t${stepNumber}`
  const stored = {
    ...res,
    query,
    source: resolvedSource,
    requestedSource: source,
    resolvedDomain,
    crossDomainFallback,
    batchId
  }
  batchStore.set(batchId, stored)
  // Also allow legacy `batch.N` and `@bN` shorthand lookup
  batchStore.set(`batch.${stepNumber}`, stored)
  batchStore.set(`b${stepNumber}`, stored)

  if (res.status === 'pending' || res.status === 'unavailable') {
    return {
      status: 'pending',
      count: 0,
      total: 0,
      batchId,
      query,
      source: resolvedSource,
      requestedSource: source,
      resolvedDomain,
      crossDomainFallback,
      origin: 'tool.knowledge-find'
    }
  }
  if (res.status !== 'found' || !res.total) {
    return {
      status: 'miss',
      count: 0,
      total: 0,
      batchId,
      query,
      source: resolvedSource,
      requestedSource: source,
      resolvedDomain,
      crossDomainFallback,
      origin: 'tool.knowledge-find',
      reply: `I don't know — I don't have a public record for “${query}” in ${source.replace(/^knowledge\./, '')}.`
    }
  }
  const resolutions = []
  if (focusResolved && focusResolved !== rawQuery) {
    resolutions.push({slot: 'query', from: rawQuery, to: focusResolved, evidence: 'strong:session-knowledge-focus-anaphora'})
  }
  if (crossDomainFallback) {
    resolutions.push({slot: 'source', from: source, to: resolvedSource, evidence: 'strong:cross-domain-kb-priority'})
  }
  return {
    status: 'found',
    count: res.total,
    total: res.total,
    matched: res.matched,
    minPriority: Number.isFinite(res.minPriority) ? res.minPriority : undefined,
    batchId,
    query,
    ...(resolutions.length ? {resolutions} : {}),
    source: resolvedSource,
    requestedSource: source,
    resolvedDomain,
    crossDomainFallback,
    items: res.records,
    origin: 'tool.knowledge-find'
  }
}

export async function executeKnowledgeGet(call, {kb, batchStore, reading = [], sessionState = null, history = []}) {
  const rawBatchRef = String(call.args?.batch ?? '')
  const batchRef = rawBatchRef.startsWith('@') ? rawBatchRef.slice(1) : rawBatchRef
  const requestedField = String(call.args?.field ?? 'kb.other')
  let field = requestedField
  const direction = String(call.args?.direction ?? 'direction.out')
  const batch = batchStore.get(batchRef)
  const resolutions = []

  if (!batch) {
    return {
      status: 'rejected',
      reason: 'missing-knowledge-batch:' + batchRef,
      origin: 'tool.knowledge-get'
    }
  }

  if (batch.status === 'pending' || batch.status === 'unavailable') {
    return {
      status: 'pending',
      count: 0,
      items: [],
      field,
      origin: 'tool.knowledge-get',
      reply: `Public records for “${batch.query}” are still loading or unavailable.`
    }
  }

  // Relation Guard (`Opus §3.7` & `Opus §2.2` elliptical follow-up focus inheritance):
  const qCtx = readingQuestionContext(reading)
  const activeFocusField = findLastResolvedKnowledgeField(sessionState, history)
  const {isElliptical, predicateLemmas} = extractEllipticalFollowUpInfo(qCtx.proj, [batch.query, batch.matched])
  let focusInherited = false

  if (isElliptical && activeFocusField) {
    const verbless = (qCtx.proj?.verbMentions?.length ?? 0) === 0
    if (
      field === activeFocusField ||
      field === 'kb.other' ||
      (verbless && field !== activeFocusField && kb?.get?.(batch, activeFocusField, direction)?.status === 'found')
    ) {
      if (field !== activeFocusField) {
        resolutions.push({
          slot: 'field',
          from: field,
          to: activeFocusField,
          evidence: 'strong:elliptical-followup-history-focus-field'
        })
        field = activeFocusField
      }
      focusInherited = true
    }
  }

  const focusMatchesField = focusInherited && activeFocusField === field
  let schemaSlotCandidateKeys = null
  let matchedSchemaSlots = null
  let activeBatch = batch

  const activeSchemaSlot = findLastResolvedKnowledgeSchemaSlot(sessionState, history)
  if (focusInherited && activeFocusField === 'kb.other' && activeSchemaSlot && !batch.episodicBlocked && !qCtx.isFirstPersonEpisodic) {
    const hasSlot = recBatch =>
      (recBatch?.records ?? []).some(r => {
        const v = r?.fields?.[activeSchemaSlot]
        return v !== '' && v !== null && v !== undefined
      })
    let foundInherited = hasSlot(activeBatch)
    if (!foundInherited && Array.isArray(batch.alternateHits) && batch.alternateHits.length > 0) {
      for (const alt of batch.alternateHits) {
        if (hasSlot(alt)) {
          const prevSrc = activeBatch.source || ''
          activeBatch = {...alt, query: batch.query}
          foundInherited = true
          if (alt.source && alt.source !== prevSrc) {
            resolutions.push({
              slot: 'source',
              from: prevSrc,
              to: alt.source,
              evidence: 'strong:cross-domain-schema-slot-match'
            })
          }
          break
        }
      }
    }
    if (foundInherited) {
      schemaSlotCandidateKeys = [activeSchemaSlot]
      matchedSchemaSlots = [{key: activeSchemaSlot, score: 10, matchType: 'elliptical-followup-schema-slot'}]
      resolutions.push({
        slot: 'field',
        from: requestedField,
        to: `schema:${activeSchemaSlot}`,
        evidence: 'strong:elliptical-followup-history-schema-slot'
      })
    }
  }

  if (!schemaSlotCandidateKeys && field === 'kb.other' && qCtx.isQuestion && qCtx.proj && !batch.episodicBlocked && !qCtx.isFirstPersonEpisodic) {
    if (typeof kb?.matchRecordSchemaSlots === 'function') {
      let slotMatch = await kb.matchRecordSchemaSlots(activeBatch, qCtx.proj, {
        entityTerms: [batch.query, batch.matched]
      })
      const primaryIsExact = slotMatch?.matchedSlots?.[0]?.matchType === 'exact-schema-slot'
      // Inspect `alternateHits` from cross-domain lookup whenever the primary domain missed OR had only a non-exact match (Astra §4.1)!
      if ((!slotMatch?.candidateKeys?.length || !primaryIsExact) && Array.isArray(batch.alternateHits) && batch.alternateHits.length > 0) {
        for (const alt of batch.alternateHits) {
          const altMatch = await kb.matchRecordSchemaSlots(alt, qCtx.proj, {
            entityTerms: [batch.query, alt.matched]
          })
          const altIsExact = altMatch?.matchedSlots?.[0]?.matchType === 'exact-schema-slot'
          if (
            altMatch?.candidateKeys?.length &&
            (!slotMatch?.candidateKeys?.length || (!primaryIsExact && altIsExact))
          ) {
            slotMatch = altMatch
            const prevSrc = activeBatch.source || ''
            activeBatch = {...alt, query: batch.query}
            if (alt.source && alt.source !== prevSrc) {
              resolutions.push({
                slot: 'source',
                from: prevSrc,
                to: alt.source,
                evidence: 'strong:cross-domain-schema-slot-match'
              })
            }
            if (altIsExact) break
          }
        }
      }
      if (slotMatch?.candidateKeys?.length) {
        schemaSlotCandidateKeys = slotMatch.candidateKeys
        matchedSchemaSlots = slotMatch.matchedSlots
        resolutions.push({
          slot: 'field',
          from: requestedField,
          to: `schema:${slotMatch.matchedSlots[0].key}`,
          evidence: `strong:${slotMatch.matchedSlots[0].matchType}`
        })
      } else {
        if (typeof kb?.recordGuardCheck === 'function') {
          kb.recordGuardCheck({passed: false, focusInherited: false})
        }
        return {
          status: 'miss',
          count: 0,
          items: [],
          field,
          subject: batch.query,
          reason: 'no-matching-kb-relation',
          guardrailBlocked: true,
          origin: 'tool.knowledge-get',
          reply: NO_RELATION_ABSTENTION
        }
      }
    }
  }

  const relationMatchesQuestion =
    !qCtx.proj ||
    focusMatchesField ||
    Boolean(schemaSlotCandidateKeys?.length) ||
    (typeof kb?.questionMatchesKbField === 'function'
      ? await kb.questionMatchesKbField(field, qCtx.proj, predicateLemmas)
      : true)

  const guardBlocked = Boolean(batch.episodicBlocked || qCtx.isFirstPersonEpisodic || (qCtx.isQuestion && !relationMatchesQuestion))
  if (qCtx.isQuestion && typeof kb?.recordGuardCheck === 'function') {
    kb.recordGuardCheck({passed: !guardBlocked, focusInherited})
  }

  if (guardBlocked) {
    const unblockedProbe = !batch.episodicBlocked && typeof kb?.get === 'function' ? kb.get(batch, field, direction) : null
    return {
      status: 'miss',
      count: 0,
      items: [],
      field,
      subject: batch.query,
      reason: 'no-matching-kb-relation',
      guardrailBlocked: true,
      guardDiagnostic: {
        unblockedStatus: unblockedProbe?.status ?? 'miss',
        unblockedBody: String(unblockedProbe?.body ?? ''),
        unblockedValues: Array.isArray(unblockedProbe?.values) ? unblockedProbe.values : []
      },
      origin: 'tool.knowledge-get',
      reply: NO_RELATION_ABSTENTION
    }
  }

  const out = kb.get(
    activeBatch,
    field,
    direction,
    schemaSlotCandidateKeys ? {candidateKeys: schemaSlotCandidateKeys, matchedSlots: matchedSchemaSlots} : undefined
  )
  if (out.status === 'ambiguous') {
    return {
      status: 'ambiguous',
      count: out.values?.length ?? 0,
      items: out.options ?? out.values ?? [],
      citations: out.citations ?? [],
      field,
      subject: batch.query,
      origin: 'tool.knowledge-get',
      reply: out.body
    }
  }
  if (out.status !== 'found' || !out.values?.length) {
    const fieldLabel = field.replace(/^kb\./, '')
    const cleanReply =
      field === 'kb.other' || !relationMatchesQuestion
        ? NO_RELATION_ABSTENTION
        : `I don't know — I have no record of ${fieldLabel} for “${batch.query}”.`
    return {
      status: 'miss',
      count: 0,
      items: [],
      field,
      subject: batch.query,
      origin: 'tool.knowledge-get',
      reply: cleanReply
    }
  }

  const ansVal = out.values.length === 1 ? String(out.values[0] ?? '').trim() : ''
  const ansKind =
    field === 'kb.country'
      ? 'country'
      : field === 'kb.capital'
        ? direction === 'direction.in'
          ? 'country'
          : 'city'
        : field === 'kb.currency'
          ? 'currency'
          : field.replace(/^kb\./, '')
  const queriedKind =
    field === 'kb.country'
      ? 'city'
      : field === 'kb.capital'
        ? direction === 'direction.in'
          ? 'city'
          : 'country'
        : 'entity'

  return {
    status: 'found',
    count: out.values.length,
    items: out.values,
    ...(out.multiHolder ? {multiHolder: true, holders: out.holders} : {}),
    citations: out.citations ?? [],
    ...(out.quantity ? {quantity: out.quantity} : {}),
    ...(matchedSchemaSlots?.length ? {matchedSchemaSlots: matchedSchemaSlots.map(s => s.key)} : {}),
    ...(resolutions.length ? {originalHints: {field: requestedField}, resolutions} : {}),
    field,
    subject: batch.query,
    knowledgeFocus: {
      term: ansVal || batch.query,
      entity: ansVal || batch.query,
      kind: ansVal ? ansKind : queriedKind,
      queriedTerm: batch.query,
      queriedKind,
      field,
      ...(schemaSlotCandidateKeys?.[0] ? {schemaSlot: schemaSlotCandidateKeys[0]} : {}),
      value: ansVal,
      source: activeBatch.source
    },
    origin: 'tool.knowledge-get',
    reply: out.body
  }
}
