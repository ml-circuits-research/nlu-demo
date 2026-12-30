// Compact commonsense & taxonomic graph loader for vsaLLM (Node + browser via DecompressionStream('gzip')).
import {lemmatiseWord} from '../vendor/nlu/morph.mjs'

export const REASON_RELS = Object.freeze([
  'is_a', 'has_prop', 'has_part', 'capable_of', 'at_loc', 'made_of', 'used_for',
  'causes', 'same_as', 'antonym_of', 'implies', 'before', 'after', 'during',
  'until', 'moves_to', 'holds_at', 'sees', 'told', 'requires', 'either_or',
  'more_than', 'less_than', 'connected_to'
])

export function normalizeTerm(value) {
  return String(value ?? '')
    .normalize('NFKC')
    .trim()
    .toLowerCase()
    .replace(/\u2019/gu, "'")
    .replace(/[.,!?;:"()]+$/gu, '')
    .replace(/^[.,!?;:"()]+/gu, '')
    .replace(/_/gu, ' ')
    .replace(/\s+/gu, ' ')
    .trim()
}

export function termForms(value, lemmaFn = lemmatiseWord) {
  const base = normalizeTerm(value)
  if (!base) return []
  const out = []
  const seen = new Set()
  const add = x => {
    if (x && !seen.has(x)) {
      seen.add(x)
      out.push(x)
    }
  }
  add(base)
  if (!base.includes(' ')) {
    if (typeof lemmaFn === 'function') {
      for (const f of lemmaFn(base)) add(f)
    }
    if (base.endsWith('ies') && base.length > 4) add(base.slice(0, -3) + 'y')
    if (base.endsWith('es') && base.length > 4) add(base.slice(0, -2))
    if (base.endsWith('s') && base.length > 3 && !base.endsWith('ss') && !base.endsWith('us') && !base.endsWith('is')) {
      add(base.slice(0, -1))
    }
  } else {
    const parts = base.split(' ')
    const last = parts.at(-1)
    for (const lf of termForms(last, lemmaFn)) {
      if (lf !== last) add([...parts.slice(0, -1), lf].join(' '))
    }
    add(base.replace(/\s+/gu, '_'))
  }
  return out
}

export function canonicalTerm(value, knownTerms = null, lemmaFn = lemmatiseWord) {
  const forms = termForms(value, lemmaFn)
  if (!forms.length) return ''
  const base = forms[0]
  const singular =
    forms.length > 1 && !base.includes(' ') && base.endsWith('s') && !base.endsWith('ss') && !base.endsWith('us') && !base.endsWith('is')
      ? forms.find(f => f !== base)
      : forms[1] && forms.length === 2 && base !== forms[1] && base.endsWith('men')
        ? forms[1]
        : null
  if (knownTerms) {
    if (singular && knownTerms.has(singular)) return singular
    for (const f of forms) if (knownTerms.has(f)) return f
  }
  return singular ?? base
}

async function gunzipBytes(bytes) {
  const u8 = bytes instanceof Uint8Array ? bytes : new Uint8Array(bytes)
  if (u8.length >= 2 && u8[0] === 0x7b) {
    return new TextDecoder().decode(u8)
  }
  const stream = new Blob([u8]).stream().pipeThrough(new DecompressionStream('gzip'))
  return new TextDecoder().decode(await new Response(stream).arrayBuffer())
}

export function buildCommonsenseIndex(data) {
  if (!data || data.version !== 1 || !Array.isArray(data.triples)) {
    throw Error('Invalid commonsense graph format')
  }
  const rels = data.rels ?? REASON_RELS
  const sources = data.sources ?? []
  const bySubject = new Map()
  const byObject = new Map()
  const byRel = new Map()
  const terms = new Set()
  const disjoint = new Map()
  const currenciesByCountry = new Map()
  const currenciesByName = new Map()
  const capitals = new Map()
  const countriesCapital = new Map()

  for (const [k, v] of Object.entries(data.capitals ?? {})) capitals.set(normalizeTerm(k), String(v))
  for (const [k, v] of Object.entries(data.countriesCapital ?? {})) countriesCapital.set(normalizeTerm(k), String(v))

  for (const e of Array.isArray(data.currencies) ? data.currencies : []) {
    const rec = {
      id: e.id,
      code: e.code,
      name: e.name,
      unit: e.unit,
      countries: e.countries ?? [],
      source: e.source || 'cldr 48'
    }
    for (const c of rec.countries) {
      const k = normalizeTerm(c)
      if (!currenciesByCountry.has(k)) currenciesByCountry.set(k, [])
      currenciesByCountry.get(k).push(rec)
    }
    for (const alias of [rec.code, rec.name, rec.unit, rec.unit + 's', rec.name + 's']) {
      const k = normalizeTerm(alias)
      if (!k) continue
      if (!currenciesByName.has(k)) currenciesByName.set(k, [])
      if (!currenciesByName.get(k).some(x => x.id === rec.id)) currenciesByName.get(k).push(rec)
    }
  }

  const addDisjoint = (a, b) => {
    if (!disjoint.has(a)) disjoint.set(a, new Set())
    disjoint.get(a).add(b)
  }
  for (const [a, b] of data.disjoint ?? []) {
    const ca = normalizeTerm(a)
    const cb = normalizeTerm(b)
    addDisjoint(ca, cb)
    addDisjoint(cb, ca)
    terms.add(ca)
    terms.add(cb)
  }

  const push = (map, key, rec) => {
    let list = map.get(key)
    if (!list) {
      list = []
      map.set(key, list)
    }
    list.push(rec)
  }
  for (const row of data.triples) {
    const [s, ri, o, pol, wt, si, isDef] = row
    const rec = {
      subject: s,
      rel: rels[ri] ?? String(ri),
      object: o,
      polarity: pol,
      weight: wt,
      source: sources[si] ?? 'commonsense',
      isDefault: Boolean(isDef),
      origin: 'commonsense'
    }
    terms.add(s)
    terms.add(o)
    push(bySubject, s, rec)
    push(byObject, o, rec)
    push(byRel, rec.rel, rec)
  }

  return {
    version: data.version,
    size: data.triples.length,
    rels,
    sources,
    terms,
    disjoint,
    bySubject,
    byObject,
    byRel,
    areDisjoint(a, b) {
      return Boolean(disjoint.get(normalizeTerm(a))?.has(normalizeTerm(b)))
    },
    prerequisitesOf(target) {
      const out = []
      for (const f of termForms(target)) {
        for (const r of bySubject.get(f) ?? []) if (r.rel === 'requires' && r.polarity > 0) out.push(r)
      }
      return out
    },
    antonymsOf(target) {
      const out = new Set()
      for (const f of termForms(target)) {
        for (const r of bySubject.get(f) ?? []) if (r.rel === 'antonym_of') out.add(r.object)
        for (const r of byObject.get(f) ?? []) if (r.rel === 'antonym_of') out.add(r.subject)
      }
      return [...out]
    },
    lookup(subject, rel = null) {
      const seen = new Set()
      const out = []
      for (const f of termForms(subject)) {
        for (const r of bySubject.get(f) ?? []) {
          if (rel && r.rel !== rel) continue
          const k = `${r.subject}|${r.rel}|${r.object}|${r.polarity}`
          if (!seen.has(k)) {
            seen.add(k)
            out.push(r)
          }
        }
      }
      return out
    },
    hasTerm(term) {
      return termForms(term).some(f => terms.has(f)) || capitals.has(normalizeTerm(term)) || countriesCapital.has(normalizeTerm(term))
    },
    capitalCountryOf(city) {
      for (const f of termForms(city)) if (capitals.has(f)) return capitals.get(f)
      return null
    },
    capitalCityOf(country) {
      for (const f of termForms(country)) if (countriesCapital.has(f)) return countriesCapital.get(f)
      return null
    },
    lookupCurrency(term, direction = 'direction.out') {
      const q = normalizeTerm(term)
      if (!q) return null
      const fmt = items => {
        const u = [...new Set(items.filter(Boolean))]
        if (!u.length) return ''
        if (u.length === 1) return u[0]
        if (u.length === 2) return `${u[0]} and ${u[1]}`
        return `${u.slice(0, -1).join(', ')} and ${u.at(-1)}`
      }
      if (String(direction) === 'direction.in') {
        const hits = currenciesByName.get(q)
        if (!hits?.length) return null
        const byCode = new Map()
        for (const h of hits) if (!byCode.has(h.code)) byCode.set(h.code, h)
        if (byCode.size > 1) {
          const options = [...byCode.values()]
          const shown = options.slice(0, 8).map(h => `${h.name} (${h.code})`)
          return {
            ambiguous: true,
            options,
            body: `“${term}” is ambiguous and matches ${options.length} currencies: ${fmt(shown)}. Which country or currency code do you mean?`,
            citations: options.slice(0, 8).map(h => `${h.id} (${h.source})`),
            matched: q
          }
        }
        const rec = hits[0]
        return {
          body: `${rec.name[0].toUpperCase() + rec.name.slice(1)} (${rec.code}) is used in ${fmt(rec.countries.slice(0, 8))}.`,
          citations: [`${rec.id} (${rec.source})`],
          matched: rec.name
        }
      }
      const hits = currenciesByCountry.get(q)
      if (!hits?.length) return null
      const label = hits[0].countries.find(c => normalizeTerm(c) === q) || term
      return {
        body: `${label} uses the ${fmt(hits.map(h => `${h.name} (${h.code})`))}.`,
        citations: hits.map(h => `${h.id} (${h.source})`),
        matched: label
      }
    }
  }
}

export async function loadCommonsense(bytesOrData) {
  if (
    bytesOrData &&
    typeof bytesOrData === 'object' &&
    !(bytesOrData instanceof Uint8Array) &&
    !(bytesOrData instanceof ArrayBuffer) &&
    !ArrayBuffer.isView(bytesOrData)
  ) {
    return buildCommonsenseIndex(bytesOrData)
  }
  const text = await gunzipBytes(bytesOrData)
  return buildCommonsenseIndex(JSON.parse(text))
}

export function emptyCommonsense() {
  return buildCommonsenseIndex({
    version: 1,
    rels: [...REASON_RELS],
    sources: ['commonsense-core'],
    disjoint: [],
    triples: []
  })
}
