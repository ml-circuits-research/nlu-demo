// Tool Family 2: Public Knowledge (`src/tools/knowledge.mjs`) — vsaLLM-proposal.md §3.
// Executes `tool.knowledge-find` and `tool.knowledge-get` against `knowledgeBase` with
// genuine `found` / `miss` / `ambiguous` / `pending` outcomes and Explanatory Coverage guard.

import {CLOSED_CLASS_WORDS, WH_WORDS} from '../kb/grammar.mjs'
import {extractReadingClauses} from '../cognitive/reading.mjs'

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
  const words = []
  let isQuestion = false
  for (const rows of Array.isArray(reading) ? reading : []) {
    for (const o of rows?.sourceOrder ?? []) {
      if (o?.value) {
        words.push(String(o.value))
        if (o.ask || o.value === '?' || WH_WORDS.has(String(o.value).toLowerCase())) isQuestion = true
      }
    }
    if ((rows?.chunks ?? []).some(c => c?.kind === 'verb' && c.form === 'interrogative')) isQuestion = true
  }
  const clauses = extractReadingClauses(reading)
  const hasPersonalPossessiveTarget =
    isQuestion &&
    clauses.length > 0 &&
    clauses.every(cl =>
      Boolean(
        cl.subjectNP?.isFirstPerson ||
          cl.subjectNP?.hasFirstPersonPossessive ||
          cl.complements?.some(
            c =>
              (c.words?.[0] && ['my', 'our'].includes(c.words[0].toLowerCase())) ||
              (c.possessorTokens?.[0] && ['my', 'our'].includes(c.possessorTokens[0].toLowerCase()))
          )
      )
    )
  const isFirstPersonEpisodic = hasPersonalPossessiveTarget
  return {words, isQuestion, isFirstPersonEpisodic}
}

export async function executeKnowledgeFind(call, {kb, resolveWireText, stepNumber, batchStore, reading = []}) {
  const query = resolveWireText(call.args?.query).trim()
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
      reply: `I don't have a public record for “${query}” in ${source.replace(/^knowledge\./, '')}.`
    }
  }
  return {
    status: 'found',
    count: res.total,
    total: res.total,
    matched: res.matched,
    batchId,
    query,
    source,
    items: res.records,
    origin: 'tool.knowledge-find'
  }
}

export function executeKnowledgeGet(call, {kb, batchStore, reading = [], sessionState = null}) {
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

  // Relation Guard (Opus §3.7): never answer or report a specific unrelated relation (such as `currency`)
  // when the question is a 1st-person episodic question ("What did I cook last night?") or no KB relation fits!
  const qCtx = readingQuestionContext(reading)
  const focusMatchesField = sessionState?.knowledgeFocus?.field === field
  const relationMatchesQuestion =
    !qCtx.words.length ||
    focusMatchesField ||
    (kb.questionMatchesKbField ? kb.questionMatchesKbField(field, qCtx.words) : true)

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
    const cleanReply =
      field === 'kb.other' || !relationMatchesQuestion
        ? NO_RELATION_ABSTENTION
        : `I couldn't find ${field.replace(/^kb\./, '')} for “${batch.query}” in my records.`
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

  return {
    status: 'found',
    count: out.values.length,
    items: out.values,
    citations: out.citations ?? [],
    ...(out.quantity ? {quantity: out.quantity} : {}),
    field,
    subject: batch.query,
    knowledgeFocus: {
      term: batch.query,
      field,
      source: batch.source
    },
    origin: 'tool.knowledge-get',
    reply: out.body
  }
}
