// Browser-safe knowledge catalog adapter for vsaLLM (`src/kb/catalog-browser.mjs`).
// Zero node: imports. Supports:
//   1. Lazy v2 bucket-indexed shard sets (`<domain>.index.json.gz` + `<domain>-b00..b63.json.gz`)
//      with per-bucket sorted FNV-1a 32-bit hash presence filters so misses trigger 0 bucket fetches
//      and cold start fetches 0 bytes.
//   2. Backward-compatible v1 monolithic domain shards (`<domain>.json.gz`).
//   3. Preloaded `recordsByDomain` fixtures and `pendingDomains` status for deterministic unit tests.
//   4. Sourced commonsense index fallback when no domain shard is present.
//   5. Strict transient failure retry: never memoizes a degraded miss or failed index/bucket load.

import {lemmatiseWord} from '../vendor/nlu/morph.mjs'
import {normalizeTerm, termForms} from './commonsense.mjs'
import {KNOWLEDGE_SOURCES} from '../tools/menu.mjs'

export const KB_BUCKET_COUNT = 64

const LAZY_SHARD_DOMAINS = Object.freeze(
  KNOWLEDGE_SOURCES.filter(s => s.startsWith('knowledge.')).map(s => s.slice('knowledge.'.length))
)

const textEncoder = new TextEncoder()

// Canonical UTF-8 32-bit FNV-1a hash (unsigned uint32), shared by exporter and browser catalog.
export function fnv1a32(input) {
  const bytes = textEncoder.encode(String(input ?? ''))
  let h = 0x811c9dc5
  for (let i = 0; i < bytes.length; i++) {
    h ^= bytes[i]
    h = Math.imul(h, 0x01000193)
  }
  return h >>> 0
}

export function bucketForKey(key, bucketCount = KB_BUCKET_COUNT) {
  return fnv1a32(key) % bucketCount
}

function decodeBase64ToUint32Array(b64) {
  if (!b64) return new Uint32Array(0)
  const bin = atob(b64)
  const bytes = new Uint8Array(bin.length)
  for (let i = 0; i < bin.length; i++) bytes[i] = bin.charCodeAt(i)
  const len = Math.floor(bytes.byteLength / 4)
  const view = new DataView(bytes.buffer, bytes.byteOffset, len * 4)
  const out = new Uint32Array(len)
  for (let i = 0; i < len; i++) out[i] = view.getUint32(i * 4, true)
  return out
}

function sortedUint32Contains(arr, target) {
  let lo = 0
  let hi = arr.length - 1
  const t = target >>> 0
  while (lo <= hi) {
    const mid = (lo + hi) >>> 1
    const v = arr[mid]
    if (v === t) return true
    if (v < t) lo = mid + 1
    else hi = mid - 1
  }
  return false
}

function padBucket(bucket) {
  return String(bucket).padStart(2, '0')
}

async function fetchAndDecompressGzipJson(url) {
  const res = await fetch(url)
  if (res.status === 404) return {notFound: true, payload: null, bytes: 0}
  if (!res.ok) throw Error(`HTTP ${res.status} fetching ${url}`)
  const buf = await res.arrayBuffer()
  const u8 = new Uint8Array(buf)
  let payload
  if (u8.length >= 2 && u8[0] === 0x1f && u8[1] === 0x8b) {
    const stream = new Blob([u8]).stream().pipeThrough(new DecompressionStream('gzip'))
    const text = await new Response(stream).text()
    payload = JSON.parse(text)
  } else {
    payload = JSON.parse(new TextDecoder().decode(u8))
  }
  return {notFound: false, payload, bytes: u8.byteLength}
}

function buildLabelMap(labels) {
  const labelMap = new Map()
  for (const [form, lemma, id] of labels ?? []) {
    if (!labelMap.has(form)) labelMap.set(form, new Map())
    labelMap.get(form).set(lemma, id)
  }
  return labelMap
}

function buildCandidateVariants(term, labelMap) {
  const forms = [...new Set([term, ...lemmatiseWord(term).map(normalizeTerm)])].filter(Boolean)
  const variants = new Map(forms.map(f => [f, '']))
  const declared = labelMap.get(term)
  if (declared?.size === 1) {
    for (const [lemma, id] of declared) {
      if (!variants.has(lemma)) variants.set(lemma, id)
    }
  }
  return {forms, variants}
}

function pickWinningForm(candidates, forms) {
  let bestRank = Infinity
  let matched = ''
  let matchedEntry = null
  let matchedFacts = null
  let matchedMaxFacts = 64

  for (const {form, entry, facts, maxFacts} of candidates) {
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
      matchedFacts = facts
      matchedMaxFacts = maxFacts
    }
  }

  return {bestRank, matched, matchedEntry, matchedFacts, matchedMaxFacts}
}

function materializeMatch(domain, winner) {
  const {bestRank, matched, matchedEntry, matchedFacts, matchedMaxFacts} = winner
  if (!matched || !matchedEntry || !matchedFacts) {
    return {status: 'miss', total: 0, matchedTotal: 0, matched: '', minPriority: Infinity, domain, records: []}
  }
  const [, rawTotal, topIndices] = matchedEntry
  const maxLimit = Math.max(Number(matchedMaxFacts) || 0, 64)
  const total = Math.min(rawTotal, maxLimit)
  const records = []
  for (const fi of topIndices.slice(0, maxLimit)) {
    const row = matchedFacts[fi]
    if (!row) continue
    const [id, type, fields, source] = row
    records.push({id, type, fields, source: source ?? ''})
  }
  return {
    status: total > 0 && records.length > 0 ? 'found' : 'miss',
    total: records.length,
    matchedTotal: rawTotal,
    matched,
    minPriority: Number.isFinite(bestRank) ? bestRank : Infinity,
    domain,
    records
  }
}

function compileV1ShardPayload(payload) {
  if (!payload || typeof payload !== 'object' || !payload.terms || !Array.isArray(payload.facts)) {
    return null
  }
  return {
    version: 1,
    domain: payload.domain,
    maxFacts: payload.maxFacts ?? 64,
    facts: payload.facts,
    terms: payload.terms,
    labelMap: buildLabelMap(payload.labels)
  }
}

function compileV2IndexPayload(payload) {
  if (
    !payload ||
    typeof payload !== 'object' ||
    payload.version !== 2 ||
    !Array.isArray(payload.bucketPresence)
  ) {
    return null
  }
  const bucketCount = Number(payload.bucketCount) || payload.bucketPresence.length || KB_BUCKET_COUNT
  const presence = payload.bucketPresence.map(entry => {
    if (entry instanceof Uint32Array) return entry
    if (Array.isArray(entry)) return Uint32Array.from(entry, n => n >>> 0)
    return decodeBase64ToUint32Array(entry)
  })
  return {
    version: 2,
    domain: payload.domain,
    bucketCount,
    maxFacts: payload.maxFacts ?? 64,
    labelMap: buildLabelMap(payload.labels),
    presence
  }
}

function compileV2BucketPayload(payload) {
  if (!payload || typeof payload !== 'object' || !payload.terms || !Array.isArray(payload.facts)) {
    return null
  }
  return {
    version: 2,
    domain: payload.domain,
    bucket: Number(payload.bucket),
    maxFacts: payload.maxFacts ?? 64,
    facts: payload.facts,
    terms: payload.terms
  }
}

function queryCompiledV1Shard(shard, term) {
  const {forms, variants} = buildCandidateVariants(term, shard.labelMap)
  const candidates = []
  for (const [form] of variants) {
    const entry = shard.terms[form]
    if (entry) candidates.push({form, entry, facts: shard.facts, maxFacts: shard.maxFacts})
  }
  return materializeMatch(shard.domain, pickWinningForm(candidates, forms))
}

export function createBrowserCatalog({
  recordsByDomain = {},
  pendingDomains = [],
  commonsense = null,
  shardBaseUrl = null,
  manifest = null,
  loadDomainShard = null,
  loadDomainIndex = null,
  loadDomainBucket = null,
  supportedDomains = LAZY_SHARD_DOMAINS
} = {}) {
  const pendingSet = new Set(pendingDomains)
  const preloadedIndex = new Map()
  const compiledV1Shards = new Map()
  const compiledV2Indexes = new Map()
  const compiledV2Buckets = new Map() // `${domain}|${bucket}` -> compiled bucket
  const missingV2Domains = new Set()
  const inflightDomain = new Map()
  const inflightBuckets = new Map()
  const memo = new Map()
  const allowedLazyDomains = new Set(supportedDomains)
  const typeSlotsMap = new Map()
  const seedTypeSlots = src => {
    if (!src || typeof src !== 'object') return
    for (const [tName, list] of Object.entries(src)) {
      if (Array.isArray(list)) typeSlotsMap.set(tName, [...list])
    }
  }
  seedTypeSlots(manifest?.typeSlots)

  const metrics = {
    indexFetches: 0,
    bucketFetches: 0,
    v1ShardFetches: 0,
    indexBytesFetched: 0,
    bucketBytesFetched: 0,
    v1ShardBytesFetched: 0
  }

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

  function hasLazySource() {
    return Boolean(loadDomainIndex || loadDomainBucket || loadDomainShard || shardBaseUrl)
  }

  let activeManifest = manifest
  let inflightManifest = null

  function manifestVersionFor(domain) {
    const entry = activeManifest?.domains?.[domain]
    if (!entry) return null
    return Number(entry.version) || 1
  }

  async function ensureManifestLoaded() {
    if (activeManifest || !shardBaseUrl || loadDomainIndex || loadDomainShard) return
    if (inflightManifest) return inflightManifest
    inflightManifest = (async () => {
      try {
        const res = await fetch(new URL('index.json', shardBaseUrl))
        if (res.ok) {
          const parsed = await res.json()
          if (parsed && typeof parsed === 'object' && parsed.domains) {
            activeManifest = parsed
            seedTypeSlots(parsed.typeSlots)
          }
        }
      } catch {
        // Transient fetch failure: leave null so next lookup can retry or probe.
      } finally {
        inflightManifest = null
      }
    })()
    return inflightManifest
  }

  async function ensureDomainMetaLoaded(domain) {
    if (compiledV2Indexes.has(domain)) return {kind: 'v2', index: compiledV2Indexes.get(domain), failed: false}
    if (compiledV1Shards.has(domain)) return {kind: 'v1', shard: compiledV1Shards.get(domain), failed: false}
    if (!allowedLazyDomains.has(domain) || !hasLazySource()) return {kind: 'none', failed: false}

    if (inflightDomain.has(domain)) return inflightDomain.get(domain)

    const promise = (async () => {
      try {
        await ensureManifestLoaded()
        const manVer = manifestVersionFor(domain)

        // Path A: explicit v2 loader hooks (`loadDomainIndex` + `loadDomainBucket`)
        if (loadDomainIndex && !missingV2Domains.has(domain) && manVer !== 1) {
          metrics.indexFetches++
          const rawIdx = await loadDomainIndex(domain)
          if (rawIdx && typeof rawIdx === 'object') {
            const payload = rawIdx.payload ?? rawIdx
            if (Number.isFinite(rawIdx.bytes)) metrics.indexBytesFetched += rawIdx.bytes
            const compiled = compileV2IndexPayload(payload)
            if (!compiled) throw Error(`Invalid v2 index payload for ${domain}`)
            compiledV2Indexes.set(domain, compiled)
            return {kind: 'v2', index: compiled, failed: false}
          }
          if (rawIdx === null) missingV2Domains.add(domain)
        }

        // Path B: HTTP/fetch from `shardBaseUrl` (v2 index first unless manifest specifies v1)
        if (shardBaseUrl && !loadDomainShard && !missingV2Domains.has(domain) && manVer !== 1) {
          metrics.indexFetches++
          const idxRes = await fetchAndDecompressGzipJson(new URL(`${domain}.index.json.gz`, shardBaseUrl))
          if (!idxRes.notFound && idxRes.payload) {
            metrics.indexBytesFetched += idxRes.bytes
            const compiled = compileV2IndexPayload(idxRes.payload)
            if (!compiled) throw Error(`Invalid v2 index payload for ${domain}`)
            compiledV2Indexes.set(domain, compiled)
            return {kind: 'v2', index: compiled, failed: false}
          }
          if (idxRes.notFound) missingV2Domains.add(domain)
        }

        // Path C: v1 monolithic shard via `loadDomainShard` or `shardBaseUrl`
        if (loadDomainShard) {
          metrics.v1ShardFetches++
          const raw = await loadDomainShard(domain)
          if (raw === null) return {kind: 'none', failed: false}
          const payload = raw?.payload ?? raw
          if (Number.isFinite(raw?.bytes)) metrics.v1ShardBytesFetched += raw.bytes
          if (payload?.version === 2 && Array.isArray(payload.bucketPresence)) {
            const compiled = compileV2IndexPayload(payload)
            if (!compiled) throw Error(`Invalid v2 index payload for ${domain}`)
            compiledV2Indexes.set(domain, compiled)
            return {kind: 'v2', index: compiled, failed: false}
          }
          const compiled = compileV1ShardPayload(payload)
          if (!compiled) throw Error(`Invalid shard payload for ${domain}`)
          compiledV1Shards.set(domain, compiled)
          return {kind: 'v1', shard: compiled, failed: false}
        }

        if (shardBaseUrl) {
          metrics.v1ShardFetches++
          const v1Res = await fetchAndDecompressGzipJson(new URL(`${domain}.json.gz`, shardBaseUrl))
          if (v1Res.notFound) return {kind: 'none', failed: false}
          metrics.v1ShardBytesFetched += v1Res.bytes
          const compiled = compileV1ShardPayload(v1Res.payload)
          if (!compiled) throw Error(`Invalid shard payload for ${domain}`)
          compiledV1Shards.set(domain, compiled)
          return {kind: 'v1', shard: compiled, failed: false}
        }

        return {kind: 'none', failed: false}
      } catch {
        // Never cache `null` permanently on a transient fetch/load failure: allow retry on next lookup!
        return {kind: 'none', failed: true}
      } finally {
        inflightDomain.delete(domain)
      }
    })()

    inflightDomain.set(domain, promise)
    return promise
  }

  async function ensureBucketLoaded(domain, bucket) {
    const bKey = `${domain}|${bucket}`
    if (compiledV2Buckets.has(bKey)) return {bucket: compiledV2Buckets.get(bKey), failed: false}
    if (inflightBuckets.has(bKey)) return inflightBuckets.get(bKey)

    const promise = (async () => {
      try {
        metrics.bucketFetches++
        let rawPayload = null
        let fetchedBytes = 0
        if (loadDomainBucket) {
          const res = await loadDomainBucket(domain, bucket)
          if (res && typeof res === 'object' && 'payload' in res) {
            rawPayload = res.payload
            fetchedBytes = Number(res.bytes) || 0
          } else {
            rawPayload = res
          }
        } else if (shardBaseUrl) {
          const res = await fetchAndDecompressGzipJson(
            new URL(`${domain}-b${padBucket(bucket)}.json.gz`, shardBaseUrl)
          )
          if (res.notFound) throw Error(`Missing bucket ${domain}-b${padBucket(bucket)}.json.gz`)
          rawPayload = res.payload
          fetchedBytes = res.bytes
        } else {
          throw Error(`No bucket loader configured for ${domain}`)
        }
        if (fetchedBytes) metrics.bucketBytesFetched += fetchedBytes
        const compiled = compileV2BucketPayload(rawPayload)
        if (!compiled) throw Error(`Invalid v2 bucket payload for ${domain} bucket ${bucket}`)
        compiledV2Buckets.set(bKey, compiled)
        return {bucket: compiled, failed: false}
      } catch {
        // Never memoize failed bucket loads so transient errors retry cleanly on next lookup!
        return {bucket: null, failed: true}
      } finally {
        inflightBuckets.delete(bKey)
      }
    })()

    inflightBuckets.set(bKey, promise)
    return promise
  }

  async function queryV2Domain(index, term) {
    const {forms, variants} = buildCandidateVariants(term, index.labelMap)
    const hitFormsByBucket = new Map()

    for (const [form] of variants) {
      const h = fnv1a32(form)
      const b = h % index.bucketCount
      const filter = index.presence[b]
      if (!filter || !sortedUint32Contains(filter, h)) continue
      let list = hitFormsByBucket.get(b)
      if (!list) {
        list = []
        hitFormsByBucket.set(b, list)
      }
      list.push(form)
    }

    // Zero bucket fetches when FNV-1a presence filters reject all candidate forms!
    if (hitFormsByBucket.size === 0) {
      return {
        res: {status: 'miss', total: 0, matchedTotal: 0, matched: '', minPriority: Infinity, domain: index.domain, records: []},
        failed: false
      }
    }

    const bucketIds = [...hitFormsByBucket.keys()]
    const loadedResults = await Promise.all(bucketIds.map(b => ensureBucketLoaded(index.domain, b)))
    let anyFailed = false
    const candidates = []

    for (let i = 0; i < bucketIds.length; i++) {
      const b = bucketIds[i]
      const {bucket: compiled, failed} = loadedResults[i]
      if (failed || !compiled) {
        anyFailed = true
        continue
      }
      for (const form of hitFormsByBucket.get(b)) {
        const entry = compiled.terms[form]
        if (entry) candidates.push({form, entry, facts: compiled.facts, maxFacts: compiled.maxFacts})
      }
    }

    const winner = pickWinningForm(candidates, forms)
    const res = materializeMatch(index.domain, winner)
    return {res, failed: anyFailed}
  }

  async function find(rawQuery, sourceId) {
    const domain = String(sourceId ?? '').startsWith('knowledge.')
      ? String(sourceId).slice(10)
      : String(sourceId ?? '')
    const term = normalizeTerm(String(rawQuery ?? '').replace(/^literal\./, '').replace(/_20/g, ' '))
    if (!term || !domain) return {status: 'miss', total: 0, matched: '', minPriority: Infinity, domain, records: []}

    if (pendingSet.has(domain) && !preloadedIndex.has(domain) && !hasLazySource()) {
      return {status: 'pending', total: 0, matched: '', minPriority: Infinity, domain, records: []}
    }

    const cacheKey = `${domain}|${term}`
    if (memo.has(cacheKey)) return memo.get(cacheKey)

    // 1. Check lazy-loaded v2 bucket-indexed shard or v1 monolithic shard
    const meta = await ensureDomainMetaLoaded(domain)
    let shardFailed = meta.failed
    if (meta.kind === 'v2') {
      const {res: v2Res, failed: bucketFailed} = await queryV2Domain(meta.index, term)
      if (bucketFailed) shardFailed = true
      if (v2Res.status === 'found') {
        if (shardFailed) {
          return {...v2Res, degraded: true}
        }
        memo.set(cacheKey, v2Res)
        return v2Res
      }
    } else if (meta.kind === 'v1') {
      const shardRes = queryCompiledV1Shard(meta.shard, term)
      if (shardRes.status === 'found') {
        if (shardFailed) {
          return {...shardRes, degraded: true}
        }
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

    if (shardFailed) {
      return {status: 'unavailable', degraded: true, total: 0, matchedTotal: 0, matched: '', minPriority: Infinity, domain, records: []}
    }
    const isCsOnlyFallback = records.length > 0 && records.every(r => String(r.id ?? '').startsWith('cs.'))
    const out = !records.length
      ? {status: 'miss', total: 0, matchedTotal: 0, matched: '', minPriority: Infinity, domain, records: []}
      : {
          status: 'found',
          total: records.length,
          matchedTotal: records.length,
          matched: matched || term,
          minPriority: isCsOnlyFallback ? 4 : 0,
          domain,
          records
        }
    // Never memoize a degraded fallback when `shardFailed` is true so transient load failures retry cleanly!
    if (!shardFailed) {
      memo.set(cacheKey, out)
    }
    return out
  }

  return {
    available: true,
    domains: [...new Set([...preloadedIndex.keys(), ...allowedLazyDomains])],
    loadedShards: () => [
      ...compiledV1Shards.keys(),
      ...compiledV2Indexes.keys()
    ],
    stats: () => ({
      ...metrics,
      loadedV1Shards: [...compiledV1Shards.keys()],
      loadedV2Indexes: [...compiledV2Indexes.keys()],
      loadedV2Buckets: [...compiledV2Buckets.keys()]
    }),
    find,
    getTypeSlots(typeName) {
      if (typeSlotsMap.has(typeName)) return typeSlotsMap.get(typeName)
      return activeManifest?.typeSlots?.[typeName] ?? []
    },
    close() {
      compiledV1Shards.clear()
      compiledV2Indexes.clear()
      compiledV2Buckets.clear()
      missingV2Domains.clear()
      memo.clear()
    }
  }
}
