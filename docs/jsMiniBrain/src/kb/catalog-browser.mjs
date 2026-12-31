// Browser-safe knowledge catalog adapter for vsaLLM (`src/kb/catalog-browser.mjs`).
// Zero node: imports. Supports:
//   1. Lazy on-demand fetch + `DecompressionStream('gzip')` loading of `assets/knowledge/<domain>.json.gz`
//      domain shards (`places`, `biography`, `general`, `basics`, `language`, `taxonomy`) matching Node SQLite parity.
//   2. Preloaded `recordsByDomain` fixtures and `pendingDomains` status for deterministic unit tests.
//   3. Sourced commonsense index fallback when no domain shard is present.

import {lemmatiseWord} from '../vendor/nlu/morph.mjs'
import {normalizeTerm, termForms} from './commonsense.mjs'
import {KNOWLEDGE_SOURCES} from '../tools/menu.mjs'

const LAZY_SHARD_DOMAINS = Object.freeze(
  KNOWLEDGE_SOURCES.filter(s => s.startsWith('knowledge.')).map(s => s.slice('knowledge.'.length))
)

async function fetchAndDecompressGzipJson(url) {
  const res = await fetch(url)
  if (!res.ok) return null
  const buf = await res.arrayBuffer()
  const u8 = new Uint8Array(buf)
  if (u8.length >= 2 && u8[0] === 0x1f && u8[1] === 0x8b) {
    const stream = new Blob([u8]).stream().pipeThrough(new DecompressionStream('gzip'))
    const text = await new Response(stream).text()
    return JSON.parse(text)
  }
  return JSON.parse(new TextDecoder().decode(u8))
}

function queryCompiledShard(shard, term) {
  const forms = [...new Set([term, ...lemmatiseWord(term).map(normalizeTerm)])].filter(Boolean)
  const variants = new Map(forms.map(f => [f, '']))
  const declared = shard.labelMap.get(term)
  if (declared?.size === 1) {
    for (const [lemma, id] of declared) {
      if (!variants.has(lemma)) variants.set(lemma, id)
    }
  }

  let bestRank = Infinity
  let matched = ''
  let matchedEntry = null

  for (const [form] of variants) {
    const entry = shard.terms[form]
    if (!entry) continue
    const [priority, count] = entry
    if (!count) continue
    if (
      priority < bestRank ||
      (priority === bestRank &&
        forms.indexOf(form) >= 0 &&
        (forms.indexOf(matched) < 0 || forms.indexOf(form) < forms.indexOf(matched)))
    ) {
      bestRank = priority
      matched = form
      matchedEntry = entry
    }
  }

  if (!matched || !matchedEntry) {
    return {status: 'miss', total: 0, matched: '', domain: shard.domain, records: []}
  }

  const [, rawTotal, topIndices] = matchedEntry
  const maxLimit = Math.max(Number(shard.maxFacts) || 0, 64)
  const total = Math.min(rawTotal, maxLimit)
  const records = []
  for (const fi of topIndices.slice(0, maxLimit)) {
    const row = shard.facts[fi]
    if (!row) continue
    const [id, type, fields, source] = row
    records.push({id, type, fields, source: source ?? ''})
  }
  return {
    status: total > 0 && records.length > 0 ? 'found' : 'miss',
    total: records.length,
    matchedTotal: rawTotal,
    matched,
    domain: shard.domain,
    records
  }
}

function compileShardPayload(payload) {
  if (!payload || typeof payload !== 'object' || !payload.terms || !Array.isArray(payload.facts)) {
    return null
  }
  const labelMap = new Map()
  for (const [form, lemma, id] of payload.labels ?? []) {
    if (!labelMap.has(form)) labelMap.set(form, new Map())
    labelMap.get(form).set(lemma, id)
  }
  return {
    domain: payload.domain,
    maxFacts: payload.maxFacts ?? 64,
    facts: payload.facts,
    terms: payload.terms,
    labelMap
  }
}

export function createBrowserCatalog({
  recordsByDomain = {},
  pendingDomains = [],
  commonsense = null,
  shardBaseUrl = null,
  loadDomainShard = null,
  supportedDomains = LAZY_SHARD_DOMAINS
} = {}) {
  const pendingSet = new Set(pendingDomains)
  const preloadedIndex = new Map()
  const compiledShards = new Map()
  const inflightShards = new Map()
  const memo = new Map()
  const allowedLazyDomains = new Set(supportedDomains)

  for (const [domain, list] of Object.entries(recordsByDomain)) {
    const map = new Map()
    for (const rec of list ?? []) {
      const keys = [
        rec.name,
        rec.subject,
        rec.fields?.name,
        rec.fields?.subject,
        rec.fields?.country
      ]
        .map(normalizeTerm)
        .filter(Boolean)
      for (const k of keys) {
        if (!map.has(k)) map.set(k, [])
        map.get(k).push(rec)
      }
    }
    preloadedIndex.set(domain, map)
  }

  async function ensureShardLoaded(domain) {
    if (compiledShards.has(domain)) return {compiled: compiledShards.get(domain), failed: false}
    if (!allowedLazyDomains.has(domain)) return {compiled: null, failed: false}
    if (!loadDomainShard && !shardBaseUrl) return {compiled: null, failed: false}

    if (inflightShards.has(domain)) return inflightShards.get(domain)

    const promise = (async () => {
      try {
        const rawPayload = loadDomainShard
          ? await loadDomainShard(domain)
          : await fetchAndDecompressGzipJson(new URL(`${domain}.json.gz`, shardBaseUrl))
        const compiled = compileShardPayload(rawPayload)
        if (!compiled) throw Error(`Invalid shard payload for ${domain}`)
        compiledShards.set(domain, compiled)
        return {compiled, failed: false}
      } catch {
        // Never cache `null` permanently on a transient fetch/load failure (Astra §2): allow retry on next lookup!
        return {compiled: null, failed: true}
      } finally {
        inflightShards.delete(domain)
      }
    })()

    inflightShards.set(domain, promise)
    return promise
  }

  async function find(rawQuery, sourceId) {
    const domain = String(sourceId ?? '').startsWith('knowledge.')
      ? String(sourceId).slice(10)
      : String(sourceId ?? '')
    const term = normalizeTerm(String(rawQuery ?? '').replace(/^literal\./, '').replace(/_20/g, ' '))
    if (!term || !domain) return {status: 'miss', total: 0, matched: '', domain, records: []}

    if (pendingSet.has(domain) && !preloadedIndex.has(domain) && !loadDomainShard && !shardBaseUrl) {
      return {status: 'pending', total: 0, matched: '', domain, records: []}
    }

    const cacheKey = `${domain}|${term}`
    if (memo.has(cacheKey)) return memo.get(cacheKey)

    // 1. Check lazy-loaded gzipped domain shard (`assets/knowledge/<domain>.json.gz`)
    const {compiled: shard, failed: shardFailed} = await ensureShardLoaded(domain)
    if (shard) {
      const shardRes = queryCompiledShard(shard, term)
      if (shardRes.status === 'found') {
        memo.set(cacheKey, shardRes)
        return shardRes
      }
    }

    // 2. Check preloaded in-memory recordsByDomain fixtures
    const domMap = preloadedIndex.get(domain)
    const records = []
    let matched = ''
    if (domMap) {
      for (const f of termForms(term)) {
        const hits = domMap.get(f)
        if (hits?.length) {
          matched = f
          records.push(...hits)
          break
        }
      }
    }

    // 3. Fallback to sourced commonsense index for taxonomy/places/general/basics when available
    if (!records.length && commonsense) {
      if (domain === 'places') {
        const cap = commonsense.capitalCityOf(term)
        const country = commonsense.capitalCountryOf(term)
        const curOut = commonsense.lookupCurrency(term, 'direction.out')
        const curIn = commonsense.lookupCurrency(term, 'direction.in')
        if (cap || country || curOut || curIn) {
          matched = term
          records.push({
            id: `cs.places.${term}`,
            type: 'k.places.entry',
            fields: {
              name: rawQuery,
              ...(cap ? {capital: cap} : {}),
              ...(country ? {country, capital_of: country} : {}),
              ...(curOut ? {currency_body: curOut.body} : {}),
              ...(curIn ? {currency_in: curIn.body} : {})
            },
            source: curOut?.citations?.[0] ?? curIn?.citations?.[0] ?? 'commonsense-places'
          })
        }
      }
      if (!records.length && ['knowledge.taxonomy', 'knowledge.general', 'knowledge.basics', 'knowledge.places'].includes(`knowledge.${domain}`)) {
        const triples = commonsense.lookup(term)
        if (triples.length) {
          matched = triples[0].subject
          records.push(
            ...triples.map((t, idx) => ({
              id: `cs.${domain}.${matched}.${idx}`,
              type: `k.${domain}.triple`,
              fields: {
                name: t.subject,
                subject: t.subject,
                rel: t.rel,
                object: t.object,
                polarity: t.polarity,
                weight: t.weight
              },
              source: t.source
            }))
          )
        }
      }
    }

    if (!records.length && shardFailed) {
      return {status: 'unavailable', total: 0, matchedTotal: 0, matched: '', domain, records: []}
    }
    const out = !records.length
      ? {status: 'miss', total: 0, matchedTotal: 0, matched: '', domain, records: []}
      : {status: 'found', total: records.length, matchedTotal: records.length, matched: matched || term, domain, records}
    // Never memoize a degraded fallback when `shardFailed` is true so transient load failures retry cleanly!
    if (!shardFailed) {
      memo.set(cacheKey, out)
    }
    return out
  }

  return {
    available: true,
    domains: [...new Set([...preloadedIndex.keys(), ...allowedLazyDomains])],
    loadedShards: () => [...compiledShards.entries()].filter(([, v]) => Boolean(v)).map(([k]) => k),
    find,
    close() {
      compiledShards.clear()
      memo.clear()
    }
  }
}
