// Tool Family 2: Public Knowledge (`src/tools/knowledge.mjs`) — vsaLLM-proposal.md §3.
// Executes `tool.knowledge-find` and `tool.knowledge-get` against `knowledgeBase` with
// genuine `found` / `miss` / `ambiguous` / `pending` outcomes and Explanatory Coverage guard.

import {CLOSED_CLASS_WORDS} from '../kb/grammar.mjs'
import {projectPartReading} from '../cognitive/reading.mjs'

const NO_RELATION_ABSTENTION = "I don't know — I don't have information about that."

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

  const res = await kb.find(query, source)
  const batchId = `batch.t${stepNumber}`
  const stored = {...res, query, source, batchId}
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
      source,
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
      source,
      origin: 'tool.knowledge-find',
      reply: `I don't know — I don't have a public record for “${query}” in ${source.replace(/^knowledge\./, '')}.`
    }
  }
  return {
    status: 'found',
    count: res.total,
    total: res.total,
    matched: res.matched,
    batchId,
    query,
    ...(focusResolved && focusResolved !== rawQuery
      ? {resolutions: [{slot: 'query', from: rawQuery, to: focusResolved, evidence: 'strong:session-knowledge-focus-anaphora'}]}
      : {}),
    source,
    items: res.records,
    origin: 'tool.knowledge-find'
  }
}

export async function executeKnowledgeGet(call, {kb, batchStore, reading = [], sessionState = null}) {
  const rawBatchRef = String(call.args?.batch ?? '')
  const batchRef = rawBatchRef.startsWith('@') ? rawBatchRef.slice(1) : rawBatchRef
  const field = String(call.args?.field ?? 'kb.other')
  const direction = String(call.args?.direction ?? 'direction.out')
  const batch = batchStore.get(batchRef)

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

  // Relation Guard (`Opus §3.7`): never answer or report an unrelated KB relation (such as `currency` or `habitat`)
  // when the question is a 1st-person episodic question or its KB-grounded concepts do not match `field`!
  const qCtx = readingQuestionContext(reading)
  const focusMatchesField = sessionState?.knowledgeFocus?.field === field && !(qCtx.proj?.contentLemmas?.length > 0)
  const relationMatchesQuestion =
    !qCtx.proj ||
    focusMatchesField ||
    (typeof kb?.questionMatchesKbField === 'function' ? await kb.questionMatchesKbField(field, qCtx.proj) : true)

  if (batch.episodicBlocked || qCtx.isFirstPersonEpisodic || (qCtx.isQuestion && !relationMatchesQuestion)) {
    return {
      status: 'miss',
      count: 0,
      items: [],
      field,
      subject: batch.query,
      reason: 'no-matching-kb-relation',
      origin: 'tool.knowledge-get',
      reply: NO_RELATION_ABSTENTION
    }
  }

  const out = kb.get(batch, field, direction)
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
    field,
    subject: batch.query,
    knowledgeFocus: {
      term: ansVal || batch.query,
      entity: ansVal || batch.query,
      kind: ansVal ? ansKind : queriedKind,
      queriedTerm: batch.query,
      queriedKind,
      field,
      value: ansVal,
      source: batch.source
    },
    origin: 'tool.knowledge-get',
    reply: out.body
  }
}
