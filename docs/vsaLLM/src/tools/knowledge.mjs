// Tool Family 2: Public Knowledge (`src/tools/knowledge.mjs`) — vsaLLM-proposal.md §3.
// Executes `tool.knowledge-find` and `tool.knowledge-get` against `knowledgeBase` with
// genuine `found` / `miss` / `ambiguous` / `pending` outcomes and Explanatory Coverage guard.

import {CLOSED_CLASS_WORDS} from '../kb/grammar.mjs'

function isFunctionWordOnly(term) {
  const parts = String(term ?? '')
    .trim()
    .toLowerCase()
    .split(/\s+/)
    .map(w => w.replace(/^[^a-z0-9]+|[^a-z0-9]+$/g, ''))
    .filter(Boolean)
  return !parts.length || parts.every(p => CLOSED_CLASS_WORDS.has(p))
}

export async function executeKnowledgeFind(call, {kb, resolveWireText, stepNumber, batchStore}) {
  const query = resolveWireText(call.args?.query).trim()
  const source = String(call.args?.source ?? 'knowledge.general')

  if (!query || isFunctionWordOnly(query)) {
    return {
      status: 'rejected',
      reason: 'empty-or-function-word-query',
      origin: 'tool.knowledge-find'
    }
  }

  const res = await kb.find(query, source)
  const batchId = `batch.t${stepNumber}`
  const stored = {...res, query, source, batchId}
  batchStore.set(batchId, stored)
  // Also allow legacy `batch.N` lookup during training batch replay
  batchStore.set(`batch.${stepNumber}`, stored)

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

export function executeKnowledgeGet(call, {kb, batchStore}) {
  const batchRef = String(call.args?.batch ?? '')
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
    return {
      status: 'miss',
      count: 0,
      items: [],
      field,
      subject: batch.query,
      origin: 'tool.knowledge-get',
      reply: `I couldn't find ${field.replace(/^kb\./, '')} for “${batch.query}” in my records.`
    }
  }

  return {
    status: 'found',
    count: out.values.length,
    items: out.values,
    citations: out.citations ?? [],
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
