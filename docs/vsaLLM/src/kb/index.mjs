// Unified semantic KnowledgeBase (`knowledgeBase`) API for vsaLLM.
// Queries sourced SOPLang wires (`@k.*`) directly via the existing `catalog.find(query, domain)` interface
// (`knowledge.language`, `knowledge.taxonomy`, `knowledge.basics`, `knowledge.general`, `knowledge.procedures`,
//  `knowledge.places`, `knowledge.biography`) + `commonsense`, with memoization.
// ZERO open-class word lists, ZERO parallel derived sidecar files, ZERO `node:` imports.

import * as grammar from './grammar.mjs'
import * as lexicon from './lexicon.mjs'
import {
  UNIT_TABLE,
  COMPARATIVE_TABLE,
  lookupUnit,
  comparativeOf,
  parseNumberToken,
  parseClockTime,
  formatClockMinutes,
  parseEntityDesignator,
  isEntityDesignator,
  unitDimensionOf,
  parseQuantityPhrase,
  parseFractionPhrase,
  parsePercentagePhrase,
  parseMultiplierPhrase,
  convertQuantity,
  humanizeNumber,
  humanizeQuantity,
  registerCalendarTerms
} from './units.mjs'
import {
  lookupComparativeAxis,
  inverseComparativeOf,
  CURRENCY_LEXICON,
  PRICE_RANGE_TERMS,
  parseNarrativeTimeAnchor,
  PERSONAL_ATTRIBUTE_NOUNS,
  KB_FIELD_LEXICAL_CUES,
  indefiniteArticleFor,
  withIndefiniteArticle,
  formatCategoryNounPhrase,
  formatSubjectWithArticle,
  lookupKinshipTerm,
  formatKinshipLabel,
  composeKinshipPair,
  inferKinshipClosure,
  canonicalizeSpatialEntity,
  clockHourToSpatialRelation,
  lookupSpatialRelation,
  parseSpatialComplement,
  describeSpatialVector,
  inferSpatialClosure
} from './lexicon.mjs'
import {
  REASON_RELS,
  normalizeTerm,
  termForms,
  canonicalTerm,
  buildCommonsenseIndex,
  loadCommonsense,
  emptyCommonsense
} from './commonsense.mjs'
import {createBrowserCatalog} from './catalog-browser.mjs'
import {lemmatiseWord} from '../vendor/nlu/morph.mjs'
import {looksPlural, baseForms} from '../vendor/nlu/words.mjs'

export {
  grammar,
  lexicon,
  UNIT_TABLE,
  COMPARATIVE_TABLE,
  REASON_RELS,
  lookupUnit,
  comparativeOf,
  lookupComparativeAxis,
  inverseComparativeOf,
  indefiniteArticleFor,
  withIndefiniteArticle,
  formatCategoryNounPhrase,
  formatSubjectWithArticle,
  lookupKinshipTerm,
  formatKinshipLabel,
  composeKinshipPair,
  inferKinshipClosure,
  canonicalizeSpatialEntity,
  clockHourToSpatialRelation,
  lookupSpatialRelation,
  parseSpatialComplement,
  describeSpatialVector,
  inferSpatialClosure,
  PRICE_RANGE_TERMS,
  parseNarrativeTimeAnchor,
  parseNumberToken,
  parseClockTime,
  formatClockMinutes,
  parseEntityDesignator,
  isEntityDesignator,
  unitDimensionOf,
  parseQuantityPhrase,
  parseFractionPhrase,
  parsePercentagePhrase,
  parseMultiplierPhrase,
  convertQuantity,
  humanizeNumber,
  humanizeQuantity,
  normalizeTerm,
  termForms,
  canonicalTerm,
  buildCommonsenseIndex,
  loadCommonsense,
  emptyCommonsense,
  createBrowserCatalog
}

const OTHER_RECORD_KEYS = Object.freeze([
  'opposite',
  'antonym',
  'kind_of',
  'part_of',
  'gloss',
  'synonym',
  'about',
  'description',
  'role',
  'occupation',
  'industry',
  'birthplace',
  'birth_year',
  'class',
  'covering',
  'group'
])

const KB_FIELD_MAP = Object.freeze({
  'kb.capital': ['capital', 'capital_city'],
  'kb.country': ['country', 'country_name', 'capital_of'],
  'kb.population': ['population', 'population_source'],
  'kb.currency': ['currency', 'currency_name', 'currency_code', 'currency_body'],
  'kb.legs': ['legs', 'leg_count', 'has_part'],
  'kb.eats': ['eats', 'diet', 'food'],
  'kb.habitat': ['habitat', 'at_loc', 'lives_in'],
  'kb.sound': ['sound', 'call', 'voice'],
  'kb.baby': ['baby', 'offspring', 'young'],
  'kb.next': ['next', 'after', 'follows'],
  'kb.other': [...OTHER_RECORD_KEYS, ...REASON_RELS]
})

const CYCLE_NAMES = Object.freeze(['week', 'year', 'day', 'seasons', 'clock'])

// Closed canonical WordNet 3.1 / SOPLang root concepts for `kb.isKindOf` (<= 5 canonical synset roots per schema category)
const CANONICAL_KIND_ROOTS = Object.freeze({
  occupation: ['occupation', 'worker', 'professional', 'creator', 'entertainer'],
  animal: ['animal', 'vertebrate', 'invertebrate'],
  domestic_animal: ['domestic animal', 'pet'],
  vehicle: ['conveyance', 'vehicle', 'craft', 'motor vehicle', 'wheeled vehicle'],
  food_or_beverage: ['food', 'beverage', 'nutrient', 'dish', 'produce'],
  musical_instrument: ['musical instrument'],
  establishment_or_transport: ['establishment', 'building', 'public transport', 'conveyance', 'air travel', 'reservation', 'ticket'],
  place: ['location', 'region', 'administrative district', 'municipality', 'country', 'continent'],
  clothing: ['clothing', 'garment', 'footwear'],
  plant: ['plant', 'flora'],
  container: ['container', 'vessel', 'receptacle'],
  time_period: ['time period', 'time unit', 'calendar month', 'day of the week'],
  activity_or_sport: ['sport', 'game', 'pastime', 'hobby', 'handicraft', 'cultivation', 'music', 'dancing'],
  substance: ['substance', 'matter', 'liquid', 'fluid', 'gas', 'metal', 'furnishing', 'data']
})

const VERB_GAIN_ROOTS = Object.freeze([
  'get', 'acquire', 'obtain', 'receive', 'find', 'win', 'make', 'create',
  'produce', 'gather', 'collect', 'earn', 'save', 'grow', 'catch', 'order'
])

const VERB_LOSS_ROOTS = Object.freeze([
  'give', 'transfer', 'lose', 'spend', 'pay', 'sell', 'consume', 'eat',
  'drink', 'remove', 'destroy', 'drop', 'break', 'waste', 'burn', 'use'
])

const VERB_STOCK_ROOTS = Object.freeze(['have', 'own', 'possess', 'hold', 'keep', 'carry', 'start', 'begin'])

const VERB_SCHEDULE_ROOTS = Object.freeze([
  'begin', 'end', 'start', 'finish', 'stop', 'open', 'close',
  'schedule', 'happen', 'occur', 'meet', 'gather', 'leave', 'arrive'
])

const VERB_MEASURE_SUPERSENSES = Object.freeze([
  'verb.motion', 'verb.possession', 'verb.consumption', 'verb.stative', 'verb.creation', 'verb.competition'
])

const META_OR_RELATIONAL_SUPERSENSES = Object.freeze([
  'noun.Tops', 'noun.relation', 'noun.communication', 'noun.cognition'
])

export function createKnowledgeBase({commonsense = null, catalog = null} = {}) {
  const cs = commonsense ?? emptyCommonsense()
  const csFallbackCatalog = createBrowserCatalog({commonsense: cs})
  const cat = catalog ?? csFallbackCatalog

  const findCache = new Map()
  const sensesCache = new Map()
  const kindOfCache = new Map()
  const verbProfileCache = new Map()
  const relationConceptCache = new Map()
  const demonymCache = new Map()
  const genericTopCache = new Map()
  const metaNounCache = new Map()
  const valueSemCache = new Map()
  const massWordSet = new Set()
  let cyclesPromise = null
  const cycleMap = new Map() // cycleName -> { name, members: string[], lowerMembers: string[], lowerSet: Set<string> }

  const isMassFn = w => massWordSet.has(normalizeTerm(w))

  async function find(query, source = 'knowledge.general') {
    const qClean = String(query ?? '').trim()
    if (!qClean) return {status: 'miss', query: '', records: []}
    const cacheKey = `${qClean.toLowerCase()}|${source}`
    if (findCache.has(cacheKey)) return findCache.get(cacheKey)

    const res = await cat.find(qClean, source)
    if (res.status === 'pending') return res
    if (res.status === 'found') {
      findCache.set(cacheKey, res)
      return res
    }
    if (cat !== csFallbackCatalog) {
      const fallback = await csFallbackCatalog.find(qClean, source)
      if (fallback.status === 'found') {
        findCache.set(cacheKey, fallback)
        return fallback
      }
    }
    findCache.set(cacheKey, res)
    return res
  }

  // 1. Ordered Cycles directly from `@k.time.cycle` & `@k.time.*` (`next=...`) in `knowledge.basics`
  async function ensureCycles() {
    if (cyclesPromise) return cyclesPromise
    cyclesPromise = (async () => {
      for (const cName of CYCLE_NAMES) {
        const res = await find(cName, 'knowledge.basics')
        if (res?.status !== 'found') continue
        const cRec = (res.records ?? []).find(
          r => r.type === 'k.time.cycle' && normalizeTerm(r.fields?.name) === cName
        )
        if (!cRec?.fields?.first) continue
        const maxLen = Math.min(32, Math.max(2, Number(cRec.fields.length) || 16))
        const members = []
        const seen = new Set()
        let cur = String(cRec.fields.first).trim()
        for (let step = 0; step < maxLen && cur && !seen.has(cur.toLowerCase()); step++) {
          seen.add(cur.toLowerCase())
          members.push(cur)
          const itemRes = await find(cur, 'knowledge.basics')
          const memberRec = (itemRes?.records ?? []).find(
            r =>
              normalizeTerm(r.fields?.name) === cur.toLowerCase() &&
              normalizeTerm(r.fields?.cycle) === cName &&
              r.fields?.next
          )
          cur = memberRec?.fields?.next ? String(memberRec.fields.next).trim() : ''
        }
        if (members.length >= 2) {
          const lowerMembers = members.map(m => m.toLowerCase())
          cycleMap.set(cName, {
            name: cName,
            members,
            lowerMembers,
            lowerSet: new Set(lowerMembers)
          })
        }
      }
      const calWords = [
        ...(cycleMap.get('week')?.lowerMembers ?? []),
        ...(cycleMap.get('year')?.lowerMembers ?? [])
      ]
      if (calWords.length) registerCalendarTerms(calWords)
      return cycleMap
    })()
    return cyclesPromise
  }

  function singularCycleToken(raw) {
    const low = normalizeTerm(raw)
    if (!low) return ''
    return low.length > 4 && low.endsWith('s') && !low.endsWith('ss') ? low.slice(0, -1) : low
  }

  async function isCycleMember(rawTerm, targetCycle = null) {
    const low = normalizeTerm(rawTerm)
    if (!low) return targetCycle ? false : null
    await ensureCycles()
    const sing = singularCycleToken(low)
    if (targetCycle) {
      const cyc = cycleMap.get(targetCycle)
      if (!cyc) return false
      return cyc.lowerSet.has(low) || cyc.lowerSet.has(sing)
    }
    for (const [cName, cyc] of cycleMap.entries()) {
      if (cyc.lowerSet.has(low) || cyc.lowerSet.has(sing)) return cName
    }
    return null
  }

  async function nextInCycle(items, {direction = 'next'} = {}) {
    const list = (Array.isArray(items) ? items : [items])
      .map(x => String(x ?? '').trim())
      .filter(Boolean)
    if (!list.length) return null
    await ensureCycles()
    const normItems = list.map(x => {
      const l = normalizeTerm(x)
      return {raw: x, low: l, sing: singularCycleToken(l)}
    })

    for (const [cName, cyc] of cycleMap.entries()) {
      const indices = normItems.map(it => {
        const i1 = cyc.lowerMembers.indexOf(it.low)
        return i1 >= 0 ? i1 : cyc.lowerMembers.indexOf(it.sing)
      })
      if (indices.some(idx => idx < 0)) continue
      const n = cyc.members.length
      let step = direction === 'prev' || direction === 'before' ? -1 : 1
      if (indices.length >= 2) {
        const diff = (indices.at(-1) - indices.at(-2) + n) % n
        if (diff === n - 1) step = -1
        else if (diff >= 1 && diff < n / 2) step = diff
      }
      const nextIdx = ((indices.at(-1) + step) % n + n) % n
      return {
        cycle: cName,
        item: cyc.members[nextIdx],
        previous: cyc.members[indices.at(-1)],
        index: nextIdx,
        step,
        source: 'knowledge.basics'
      }
    }
    return null
  }

  // 2. WordNet 3.1 Senses (`@k.words.*.sense` in `knowledge.language`)
  async function lookupWordNetSenses(rawTerm, {pos = null} = {}) {
    const clean = normalizeTerm(rawTerm)
    if (!clean) return []
    let allSenses = sensesCache.get(clean)
    if (!allSenses) {
      const forms = termForms(clean, lemmatiseWord)
      const res = await find(clean, 'knowledge.language')
      const formSet = new Set(forms)
      allSenses =
        res?.status === 'found' && Array.isArray(res.records)
          ? res.records
              .filter(
                r =>
                  r.type === 'k.words.sense' &&
                  r.fields &&
                  (formSet.has(normalizeTerm(r.fields.word)) ||
                    (Array.isArray(r.fields.synonym) && r.fields.synonym.some(syn => formSet.has(normalizeTerm(syn)))) ||
                    normalizeTerm(r.fields.synonym) === clean)
              )
              .sort((a, b) => {
                const aExact = formSet.has(normalizeTerm(a.fields.word)) ? 0 : 1
                const bExact = formSet.has(normalizeTerm(b.fields.word)) ? 0 : 1
                return aExact - bExact || Number(a.fields.n ?? 99) - Number(b.fields.n ?? 99)
              })
          : []
      if (allSenses.some(s => s.fields?.pos === 'noun' && s.fields?.supersense === 'noun.substance')) {
        massWordSet.add(clean)
      }
      sensesCache.set(clean, allSenses)
    }
    if (!pos) return allSenses
    return allSenses.filter(s => !s.fields?.pos || s.fields.pos === pos)
  }

  function isSubkindInCs(term, targetSet, maxHops = 3) {
    const start = canonicalTerm(term, cs.terms, lemmatiseWord)
    if (!start) return false
    if (targetSet.has(start)) return true
    const q = [{t: start, d: 0}]
    const seen = new Set([start])
    while (q.length) {
      const cur = q.shift()
      if (cur.d >= maxHops) continue
      for (const e of cs.bySubject?.get(cur.t) ?? []) {
        if (e.rel !== 'is_a' || e.polarity <= 0) continue
        const next = canonicalTerm(e.object, cs.terms, lemmatiseWord) || normalizeTerm(e.object)
        if (!next || seen.has(next)) continue
        if (targetSet.has(next)) return true
        seen.add(next)
        q.push({t: next, d: cur.d + 1})
      }
    }
    return false
  }

  // 3. Multi-hop Taxonomic Hypernym & Supersense API (`kb.isKindOf`)
  async function isKindOf(rawTerm, rootConcept, {pos = 'noun', maxHops = 5} = {}) {
    const rawTrim = String(rawTerm ?? '').trim()
    const clean = normalizeTerm(rawTrim)
    if (!clean || !rootConcept) return false
    const isCapitalized = /^[A-Z]/.test(rawTrim)
    const cacheKey = `${clean}|${isCapitalized ? 'U' : 'l'}|${rootConcept}|${pos}`
    if (kindOfCache.has(cacheKey)) return kindOfCache.get(cacheKey)

    const compute = async () => {
      const targets = new Set(CANONICAL_KIND_ROOTS[rootConcept] ?? [normalizeTerm(rootConcept)])
      if (targets.has(clean)) return true

      if (rootConcept === 'time_period') {
        if (await isCycleMember(clean)) return true
      }

      if (rootConcept === 'occupation') {
        if (lookupKinshipTerm(clean)) return false
        const genRes = await find(clean, 'knowledge.general')
        if (
          (genRes?.records ?? []).some(
            r =>
              r.type === 'k.people.role' &&
              normalizeTerm(r.fields?.name) === clean &&
              normalizeTerm(r.fields?.group) === 'job'
          )
        ) {
          return true
        }
      }

      if (rootConcept === 'animal' || rootConcept === 'domestic_animal') {
        const genRes = await find(clean, 'knowledge.general')
        if (
          (genRes?.records ?? []).some(
            r => r.type === 'k.animals.animal' && normalizeTerm(r.fields?.name) === clean
          )
        ) {
          return true
        }
      }

      if (rootConcept === 'place') {
        if (await isCycleMember(clean)) return false
        if (cs.capitalCityOf?.(clean) || cs.capitalCountryOf?.(clean)) return true
        const nounSenses = await lookupWordNetSenses(clean, {pos: 'noun'})
        if (nounSenses.some(s => Number(s.fields?.n ?? 1) <= 2 && s.fields?.supersense === 'noun.location')) {
          return true
        }
        // Guard lowercase common words whose primary WordNet sense is non-locative ("march", "table", "apple")
        const primaryNonLoc =
          !isCapitalized &&
          nounSenses.length > 0 &&
          nounSenses[0].fields?.supersense &&
          nounSenses[0].fields.supersense !== 'noun.location'
        if (!primaryNonLoc) {
          const plRes = await find(clean, 'knowledge.places')
          const hasPlaceRec = (plRes?.records ?? []).some(r => {
            if (!r.type?.startsWith('k.city-records.') && !r.type?.startsWith('k.geo.')) return false
            const recName = normalizeTerm(r.fields?.name || r.fields?.city || r.fields?.country)
            return recName === clean
          })
          if (hasPlaceRec) return true
        }
      }

      const senses = await lookupWordNetSenses(clean, {pos})
      const primarySense = senses[0] ?? null
      const primarySS = primarySense?.fields?.supersense || ''

      if (rootConcept === 'occupation' && senses.length > 0 && primarySS && primarySS !== 'noun.person') {
        return false
      }
      if (rootConcept === 'vehicle' && (senses.length === 0 || (primarySS && primarySS !== 'noun.artifact'))) {
        if (!isSubkindInCs(clean, new Set(['car', 'motor vehicle', 'wheeled vehicle', 'conveyance']), 2)) {
          return false
        }
      }
      if (rootConcept === 'animal' && senses.some(s => Number(s.fields?.n ?? 1) <= 2 && s.fields?.supersense === 'noun.animal')) {
        return true
      }
      if (rootConcept === 'food_or_beverage') {
        if (senses.some(s => Number(s.fields?.n ?? 1) <= 2 && s.fields?.supersense === 'noun.food')) return true
        if (senses.some(s => /\b(?:eater of|eats no\b|dietary law)/i.test(String(s.fields?.gloss ?? '')))) return true
      }
      if (rootConcept === 'plant' && senses.some(s => Number(s.fields?.n ?? 1) <= 2 && s.fields?.supersense === 'noun.plant')) {
        return true
      }
      if (rootConcept === 'substance' && senses.some(s => Number(s.fields?.n ?? 1) <= 2 && s.fields?.supersense === 'noun.substance')) {
        massWordSet.add(clean)
        return true
      }
      if (
        rootConcept === 'activity_or_sport' &&
        clean.endsWith('ing') &&
        senses.some(s => Number(s.fields?.n ?? 1) <= 2 && s.fields?.supersense === 'noun.act')
      ) {
        return true
      }

      // Check commonsense `is_a` graph
      if (isSubkindInCs(clean, targets, maxHops)) {
        if (rootConcept === 'occupation') {
          // Ensure non-person homographs ("engineer -> instrument") still have a person sense when senses exist
          if (senses.length > 0 && !senses.some(s => s.fields?.supersense === 'noun.person')) {
            // allow only if cs directly has `(clean, is_a, occupation)`
            const directOcc = (cs.lookup?.(clean, 'is_a') ?? []).some(
              t => t.polarity > 0 && normalizeTerm(t.object) === 'occupation'
            )
            if (!directOcc) return false
          }
        }
        if (rootConcept === 'substance') massWordSet.add(clean)
        return true
      }

      // Multi-hop BFS over `knowledge.language` (`is_a`, `kind_of`) + `knowledge.taxonomy` (`k.kinds.parent`) + `cs`
      const queue = [{term: clean, depth: 0}]
      const visited = new Set([clean])

      while (queue.length) {
        const {term: cur, depth} = queue.shift()
        if (depth >= maxHops) continue

        const curSenses = cur === clean ? senses : await lookupWordNetSenses(cur, {pos})
        const nextCandidates = []

        for (const s of curSenses.slice(0, cur === clean && rootConcept === 'occupation' ? 1 : 3)) {
          if (
            rootConcept === 'occupation' &&
            cur === clean &&
            s.fields?.supersense &&
            s.fields.supersense !== 'noun.person'
          ) {
            continue
          }
          if (
            rootConcept === 'vehicle' &&
            cur === clean &&
            s.fields?.supersense &&
            s.fields.supersense !== 'noun.artifact'
          ) {
            continue
          }
          for (const key of ['is_a', 'kind_of']) {
            const rawParents = s.fields?.[key]
            const arr = Array.isArray(rawParents) ? rawParents : rawParents ? [rawParents] : []
            for (const p of arr) {
              const np = normalizeTerm(p)
              if (np) nextCandidates.push(np)
              // If WordNet parent is a modifier+head phrase ("skilled worker", "health professional", "public transport"),
              // also enqueue its head noun when `targets` contains that head
              const pParts = np.split(/\s+/)
              if (pParts.length >= 2) nextCandidates.push(pParts.at(-1))
            }
          }
        }

        const taxRes = await find(cur, 'knowledge.taxonomy')
        for (const r of taxRes?.records ?? []) {
          if (
            r.type === 'k.kinds.parent' &&
            normalizeTerm(r.fields?.name) === cur &&
            (!r.fields?.dimension || r.fields.dimension === 'kind') &&
            r.fields?.is_a
          ) {
            const np = normalizeTerm(r.fields.is_a)
            if (np) nextCandidates.push(np)
          }
        }

        const cKey = canonicalTerm(cur, cs.terms, lemmatiseWord) || cur
        for (const e of cs.bySubject?.get(cKey) ?? []) {
          if (e.rel === 'is_a' && e.polarity > 0) {
            const np = normalizeTerm(e.object)
            if (np) nextCandidates.push(np)
          }
        }

        for (const nxt of nextCandidates) {
          if (targets.has(nxt)) {
            if (rootConcept === 'substance') massWordSet.add(clean)
            return true
          }
          if (!visited.has(nxt) && visited.size < 36) {
            visited.add(nxt)
            queue.push({term: nxt, depth: depth + 1})
          }
        }
      }

      // Compound modifier + head noun fallback ("civil engineer" -> "engineer", "golden retriever" -> "retriever", "boutique hotel" -> "hotel")
      const toks = clean.split(/\s+/).filter(Boolean)
      if (toks.length >= 2 && toks.length <= 3 && rootConcept !== 'place') {
        const head = toks.at(-1)
        if (head && head !== clean && !grammar.CLOSED_CLASS_WORDS.has(head)) {
          return isKindOf(head, rootConcept, {pos, maxHops})
        }
      }

      return false
    }

    const ans = await compute()
    kindOfCache.set(cacheKey, ans)
    return ans
  }

  // 4. Demonym / Geographical Origin & Culinary Style Check (`knowledge.language` + `knowledge.places` morphology)
  async function isDemonymOrOrigin(rawTerm) {
    const clean = normalizeTerm(rawTerm)
    if (!clean || clean.length < 3 || grammar.CLOSED_CLASS_WORDS.has(clean)) return false
    if (demonymCache.has(clean)) return demonymCache.get(clean)

    const compute = async () => {
      const senses = await lookupWordNetSenses(clean)
      for (const s of senses) {
        const gloss = String(s.fields?.gloss ?? '')
        if (
          /\b(?:native or inhabitant of|language spoken in|member of the people of|people of|characteristic of|cooking of|cuisine of)\b/i.test(
            gloss
          )
        ) {
          return true
        }
        if (
          (s.fields?.pos === 'adj' || s.fields?.pos === 'adjective') &&
          /\b(?:of or relating to|characteristic of)\s+[A-Z]/.test(gloss)
        ) {
          return true
        }
      }

      // Morphological demonym stem derivation against sourced countries/regions/cities in `knowledge.places` & `commonsense`
      const stems = new Set()
      if (clean.endsWith('ian') && clean.length >= 5) {
        stems.add(clean.slice(0, -3))
        stems.add(clean.slice(0, -3) + 'ia')
        stems.add(clean.slice(0, -3) + 'a')
        stems.add(clean.slice(0, -3) + 'y')
      }
      if (clean.endsWith('tian') && clean.length >= 6) {
        stems.add(clean.slice(0, -4) + 'ce')
      }
      if (clean.endsWith('an') && clean.length >= 4) {
        stems.add(clean.slice(0, -1))
        stems.add(clean.slice(0, -2))
        stems.add(clean.slice(0, -2) + 'a')
        stems.add(clean.slice(0, -2) + 'y')
      }
      if (clean.endsWith('ese') && clean.length >= 5) {
        stems.add(clean.slice(0, -3))
        stems.add(clean.slice(0, -3) + 'a')
        stems.add(clean.slice(0, -3) + 'al')
      }
      if (clean.endsWith('ish') && clean.length >= 5) {
        stems.add(clean.slice(0, -3))
        stems.add(clean.slice(0, -3) + 'land')
        stems.add(clean.slice(0, -3) + 'ain')
      }
      if (clean.endsWith('ch') && clean.length >= 5) {
        stems.add(clean.slice(0, -2) + 'ce')
      }
      if (clean.endsWith('i') && clean.length >= 4) {
        stems.add(clean.slice(0, -1))
      }

      for (const stem of stems) {
        if (stem.length < 3) continue
        if (cs.capitalCityOf?.(stem) || cs.capitalCountryOf?.(stem)) return true
        const pl = await find(stem, 'knowledge.places')
        const hit = (pl?.records ?? []).some(r => {
          if (!r.type?.startsWith('k.city-records.') && !r.type?.startsWith('k.geo.')) return false
          const nm = normalizeTerm(r.fields?.name || r.fields?.country || r.fields?.city)
          return nm === stem
        })
        if (hit) return true
      }
      return false
    }

    const ans = await compute()
    demonymCache.set(clean, ans)
    return ans
  }

  // 5. Verb Valency & State-Transfer Polarity Profile (`knowledge.procedures` + `knowledge.language`)
  async function verbSemanticProfile(rawVerb) {
    const clean = normalizeTerm(rawVerb)
    if (!clean) {
      return {
        lemma: '',
        polarityDelta: 0,
        deltaRole: null,
        takesExtentOrMeasure: false,
        isScheduleOrMotion: false,
        isPreferenceOrEnjoyment: false,
        isPossessionOrKeeping: false,
        impliesVehicleObject: false,
        isBookingOrReservation: false,
        isResidenceOrLocation: false
      }
    }
    if (verbProfileCache.has(clean)) return verbProfileCache.get(clean)

    const forms = [...new Set([clean, ...baseForms(clean), ...lemmatiseWord(clean)].map(normalizeTerm).filter(Boolean))]
    const primaryLemma = forms.find(f => f !== clean) || clean

    const actionRecs = []
    const verbActSet = new Set()
    const supersenses = new Set()
    let primarySupersense = ''
    const hypernyms = new Set(forms)
    const glosses = []

    for (const f of forms) {
      const pRes = await find(f, 'knowledge.procedures')
      for (const r of pRes?.records ?? []) {
        if (r.type === 'k.actions.action' && normalizeTerm(r.fields?.name) === f) {
          actionRecs.push(r.fields)
        } else if (r.type === 'k.actions.similar' && normalizeTerm(r.fields?.name) === f && r.fields?.action) {
          const targetAct = normalizeTerm(r.fields.action)
          hypernyms.add(targetAct)
          const tRes = await find(targetAct, 'knowledge.procedures')
          for (const tr of tRes?.records ?? []) {
            if (tr.type === 'k.actions.action' && normalizeTerm(tr.fields?.name) === targetAct) {
              actionRecs.push(tr.fields)
            }
          }
        } else if (r.type === 'k.actions.verb' && normalizeTerm(r.fields?.text) === f && r.fields?.act) {
          verbActSet.add(normalizeTerm(r.fields.act))
        }
      }

      const vSenses = await lookupWordNetSenses(f, {pos: 'verb'})
      for (const s of vSenses.slice(0, 4)) {
        const ss = s.fields?.supersense || ''
        if (ss) {
          if (!primarySupersense) primarySupersense = ss
          supersenses.add(ss)
        }
        if (s.fields?.gloss) glosses.push(String(s.fields.gloss))
        for (const k of ['is_a', 'kind_of']) {
          const v = s.fields?.[k]
          for (const p of Array.isArray(v) ? v : v ? [v] : []) {
            const np = normalizeTerm(p)
            if (np) hypernyms.add(np)
          }
        }
      }
    }

    // Expand 1 extra hop of WordNet verb `is_a` so hyponyms (`donate -> give`, `purchase -> buy -> get`, `consume -> eat`) reach canonical roots
    for (const h of [...hypernyms].slice(0, 10)) {
      if (forms.includes(h)) continue
      const hSenses = await lookupWordNetSenses(h, {pos: 'verb'})
      for (const hs of hSenses.slice(0, 2)) {
        for (const k of ['is_a', 'kind_of']) {
          const v = hs.fields?.[k]
          for (const p of Array.isArray(v) ? v : v ? [v] : []) {
            const np = normalizeTerm(p)
            if (np) hypernyms.add(np)
          }
        }
      }
    }

    const holdsVals = new Set(actionRecs.map(a => normalizeTerm(a.holds)).filter(Boolean))
    const moneyVals = new Set(actionRecs.map(a => normalizeTerm(a.money)).filter(Boolean))
    const groups = new Set(actionRecs.map(a => normalizeTerm(a.group)).filter(Boolean))
    const joinedGloss = glosses.join(' | ').toLowerCase()

    const hasRoot = list => list.some(r => hypernyms.has(r))

    // Polarity delta classification:
    // Note: `buy` has `holds: 'add', money: 'remove'` (acquires item -> +1), whereas `spend`/`pay` has `money: 'remove'` without `holds: 'add'` (-1),
    // and `share`/`donate`/`remove` has `verbActSet` `remove`/`send` or `VERB_LOSS_ROOTS` (-1).
    let polarityDelta = 0
    let deltaRole = null

    const explicitPureLoss =
      holdsVals.has('remove') ||
      holdsVals.has('give') ||
      (moneyVals.has('remove') && !holdsVals.has('add')) ||
      verbActSet.has('remove') ||
      verbActSet.has('send') ||
      forms.some(f => VERB_LOSS_ROOTS.includes(f)) ||
      (/\b(?:divide|portion|give out|distribute)\b/.test(joinedGloss) && forms.includes('share'))

    const explicitGain =
      holdsVals.has('add') ||
      moneyVals.has('add') ||
      forms.some(f => VERB_GAIN_ROOTS.includes(f)) ||
      (!explicitPureLoss && (verbActSet.has('add') || verbActSet.has('make') || hasRoot(VERB_GAIN_ROOTS)))

    const explicitLoss = explicitPureLoss || (!explicitGain && hasRoot(VERB_LOSS_ROOTS))
    const explicitStock =
      !explicitGain &&
      !explicitLoss &&
      (holdsVals.has('set') || forms.some(f => VERB_STOCK_ROOTS.includes(f)) || hasRoot(VERB_STOCK_ROOTS))

    if (explicitLoss) {
      polarityDelta = -1
      deltaRole = 'loss'
    } else if (explicitGain) {
      polarityDelta = 1
      deltaRole = 'gain'
    } else if (explicitStock) {
      polarityDelta = 1
      deltaRole = 'stock'
    }

    const isPreferenceOrEnjoyment =
      primarySupersense === 'verb.emotion' ||
      (verbActSet.has('pick') && supersenses.has('verb.emotion')) ||
      (/\b(?:pleasure|enjoyment|like better|fondness)\b/.test(joinedGloss) && supersenses.has('verb.emotion'))

    const takesExtentOrMeasure =
      !isPreferenceOrEnjoyment &&
      (polarityDelta !== 0 ||
        VERB_MEASURE_SUPERSENSES.some(ss => supersenses.has(ss)) ||
        hasRoot(['measure', 'be', 'last', 'take', 'stay', 'wait', 'sleep', 'work']))

    const isScheduleOrMotion =
      groups.has('move') ||
      supersenses.has('verb.motion') ||
      hasRoot(VERB_SCHEDULE_ROOTS)

    const isPossessionOrKeeping =
      holdsVals.has('set') ||
      holdsVals.has('add') ||
      supersenses.has('verb.possession') ||
      hasRoot(['have', 'own', 'keep', 'adopt', 'raise'])

    const impliesVehicleObject =
      actionRecs.some(a => normalizeTerm(a.tool) === 'car' || (Array.isArray(a.object) && a.object.includes('car'))) ||
      (supersenses.has('verb.motion') && /\b(?:operate or control a vehicle|in a vehicle)\b/.test(joinedGloss))

    const isBookingOrReservation =
      hasRoot(['schedule']) ||
      /\b(?:reserve|reservation|lodging|take one's meals|dine|eat dinner|have supper|in advance|hold back or set aside)\b/.test(
        joinedGloss
      )

    const isResidenceOrLocation =
      /\b(?:inhabitant|reside|dwell|populate|situated|located|park a vehicle)\b/.test(joinedGloss) ||
      hasRoot(['populate', 'reside', 'dwell', 'inhabit', 'stay', 'meet', 'study'])

    const profile = Object.freeze({
      lemma: primaryLemma,
      polarityDelta,
      deltaRole,
      takesExtentOrMeasure,
      isScheduleOrMotion,
      isPreferenceOrEnjoyment,
      isPossessionOrKeeping,
      impliesVehicleObject,
      isBookingOrReservation,
      isResidenceOrLocation
    })
    verbProfileCache.set(clean, profile)
    return profile
  }

  // 6. Relational Noun Concept Mapping (`kb.relationConceptOf`) via `KB_FIELD_MAP` + `knowledge.language`
  async function relationConceptOf(rawTerm) {
    const clean = normalizeTerm(rawTerm)
    if (!clean) return null
    if (relationConceptCache.has(clean)) return relationConceptCache.get(clean)

    const compute = async () => {
      const forms = [...new Set([clean, ...termForms(clean, lemmatiseWord)].map(normalizeTerm).filter(Boolean))]
      for (const [fieldId, keys] of Object.entries(KB_FIELD_MAP)) {
        if (fieldId === 'kb.other') continue
        const cues = KB_FIELD_LEXICAL_CUES[fieldId]
        if (forms.some(f => keys.includes(f) || (cues && cues.has(f) && !grammar.CLOSED_CLASS_WORDS.has(f)))) {
          const concept = fieldId.slice(3)
          return Object.freeze({concept, kbField: fieldId, rel: keys[0]})
        }
      }

      const senses = await lookupWordNetSenses(clean, {pos: 'noun'})
      for (const s of senses.slice(0, 3)) {
        const w = normalizeTerm(s.fields?.word)
        const syns = (Array.isArray(s.fields?.synonym) ? s.fields.synonym : s.fields?.synonym ? [s.fields.synonym] : []).map(normalizeTerm)
        const gloss = String(s.fields?.gloss ?? '').toLowerCase()
        if (w === 'opposite' || w === 'antonym' || syns.includes('antonym') || syns.includes('opposite') || /\bopposite meaning\b/.test(gloss)) {
          return Object.freeze({concept: 'antonym', kbField: 'kb.other', rel: 'antonym_of'})
        }
        if (w === 'synonym' || syns.includes('synonym') || /\bsame meaning\b/.test(gloss)) {
          return Object.freeze({concept: 'synonym', kbField: 'kb.other', rel: 'same_as'})
        }
        if (w === 'hypernym' || w === 'category' || syns.includes('hypernym')) {
          return Object.freeze({concept: 'hypernym', kbField: 'kb.other', rel: 'is_a'})
        }
        if (w === 'material' || w === 'ingredient' || /\bsubstance of which\b/.test(gloss)) {
          return Object.freeze({concept: 'material', kbField: 'kb.other', rel: 'made_of'})
        }
        if (w === 'purpose' || w === 'function' || /\bwhat something is used for\b/.test(gloss)) {
          return Object.freeze({concept: 'purpose', kbField: 'kb.other', rel: 'used_for'})
        }
        if (w === 'part' || w === 'component' || syns.includes('component')) {
          return Object.freeze({concept: 'part', kbField: 'kb.other', rel: 'has_part'})
        }
      }
      return null
    }

    const ans = await compute()
    relationConceptCache.set(clean, ans)
    return ans
  }

  async function isGenericTopNoun(rawTerm) {
    const clean = normalizeTerm(rawTerm)
    if (!clean) return false
    if (grammar.INDEFINITES.has(clean) || grammar.SHELL_HEADS.has(clean)) return true
    if (genericTopCache.has(clean)) return genericTopCache.get(clean)
    const senses = await lookupWordNetSenses(clean, {pos: 'noun'})
    const isTop =
      clean === 'people' ||
      (senses.length > 0 && senses[0].fields?.supersense === 'noun.Tops')
    genericTopCache.set(clean, isTop)
    return isTop
  }

  function peekIsGenericTopNoun(rawTerm) {
    const clean = normalizeTerm(rawTerm)
    if (!clean) return false
    if (grammar.INDEFINITES.has(clean) || grammar.SHELL_HEADS.has(clean)) return true
    if (genericTopCache.has(clean)) return genericTopCache.get(clean)
    return clean === 'people'
  }

  async function isMetaOrRelationalNoun(rawTerm) {
    const clean = normalizeTerm(rawTerm)
    if (!clean) return false
    if (metaNounCache.has(clean)) return metaNounCache.get(clean)
    const senses = await lookupWordNetSenses(clean, {pos: 'noun'})
    const ans =
      senses.length > 0 &&
      META_OR_RELATIONAL_SUPERSENSES.includes(senses[0].fields?.supersense || '')
    metaNounCache.set(clean, ans)
    return ans
  }

  function getFieldFromBatch(batchResult, fieldId, direction = 'direction.out') {
    if (!batchResult || batchResult.status === 'pending') {
      return {status: 'pending', field: fieldId, values: [], citations: [], body: ''}
    }
    if (batchResult.status !== 'found' || !batchResult.records?.length) {
      return {status: 'miss', field: fieldId, values: [], citations: [], body: ''}
    }

    const normField = fieldId.startsWith('kb.') ? fieldId : 'kb.' + fieldId
    const queryTerm = batchResult.query ?? batchResult.matched ?? ''

    if (normField === 'kb.currency') {
      const curHit = cs.lookupCurrency(queryTerm, direction)
      if (curHit) {
        if (curHit.ambiguous) {
          return {
            status: 'ambiguous',
            field: normField,
            values: curHit.options.map(o => `${o.name} (${o.code})`),
            options: curHit.options,
            citations: curHit.citations,
            body: curHit.body
          }
        }
        return {
          status: 'found',
          field: normField,
          values: [curHit.matched],
          citations: curHit.citations,
          body: curHit.body
        }
      }
    }

    if (normField === 'kb.capital') {
      if (direction === 'direction.in') {
        const country = cs.capitalCountryOf(queryTerm)
        if (country) {
          return {
            status: 'found',
            field: normField,
            values: [country],
            citations: ['commonsense-places'],
            body: `${queryTerm} is the capital of ${country}.`
          }
        }
      } else {
        const cap = cs.capitalCityOf(queryTerm)
        if (cap) {
          return {
            status: 'found',
            field: normField,
            values: [cap],
            citations: ['commonsense-places'],
            body: `The capital of ${queryTerm} is ${cap}.`
          }
        }
      }
    }

    const candidateKeys = KB_FIELD_MAP[normField] ?? [normField.slice(3)]
    const values = []
    const citations = new Set()

    for (const rec of batchResult.records) {
      const f = rec.fields ?? {}
      for (const k of candidateKeys) {
        if (f[k] !== undefined && f[k] !== '' && f[k] !== null) {
          const arr = Array.isArray(f[k]) ? f[k] : [f[k]]
          for (const v of arr) {
            const sv = String(v).trim()
            if (sv && !values.includes(sv)) values.push(sv)
          }
          if (rec.source) citations.add(rec.source)
        }
      }
      if (f.rel && f.object && (f.polarity === undefined || Number(f.polarity) > 0)) {
        if (candidateKeys.includes(f.rel) || (normField === 'kb.habitat' && f.rel === 'at_loc')) {
          const sv = String(f.object).trim()
          if (sv && !values.includes(sv)) {
            values.push(sv)
            if (rec.source) citations.add(rec.source)
          }
        }
      }
    }

    if (!values.length) {
      return {status: 'miss', field: normField, values: [], citations: [], body: ''}
    }

    const subj = queryTerm ? queryTerm[0].toUpperCase() + queryTerm.slice(1) : 'It'
    const articleSubj = formatSubjectWithArticle(queryTerm, {cs, looksPluralFn: looksPlural, isMassFn})
    const joined =
      values.length === 1
        ? values[0]
        : values.length === 2
          ? `${values[0]} and ${values[1]}`
          : `${values.slice(0, -1).join(', ')} and ${values.at(-1)}`
    let body = `${subj}: ${joined}.`
    if (normField === 'kb.capital') body = `The capital of ${subj} is ${joined}.`
    else if (normField === 'kb.country') body = `${subj} is in ${joined}.`
    else if (normField === 'kb.population') body = `The population of ${subj} is ${Number(values[0]).toLocaleString('en-US')}.`
    else if (normField === 'kb.habitat') body = `${articleSubj} ${looksPlural(queryTerm) ? 'live' : 'lives'} in ${joined}.`
    else if (normField === 'kb.eats') body = `${articleSubj} ${looksPlural(queryTerm) ? 'eat' : 'eats'} ${joined}.`
    else if (normField === 'kb.legs') {
      const legWord = String(joined).trim() === '1' ? 'leg' : 'legs'
      body = `${articleSubj} ${looksPlural(queryTerm) ? 'have' : 'has'} ${joined} ${legWord}.`
    } else if (normField === 'kb.sound') body = `${articleSubj} ${looksPlural(queryTerm) ? 'make' : 'makes'} a ${joined} sound.`
    else if (normField === 'kb.baby') body = `A young ${queryTerm.toLowerCase()} is called ${withIndefiniteArticle(joined, {cs, isMassFn})}.`
    else if (normField === 'kb.next') body = `${values[0]} comes after ${subj}.`

    let quantity = null
    if (values.length === 1) {
      const pq = parseQuantityPhrase(values[0])
      if (pq !== null && Number.isFinite(pq.value)) {
        const intrinsicUnit =
          pq.unit ||
          (pq.countNoun ? canonicalTerm(pq.countNoun, cs.terms, lemmatiseWord) || pq.countNoun : '') ||
          (normField === 'kb.legs' ? 'leg' : normField === 'kb.population' ? 'person' : '')
        const intrinsicScale =
          pq.unit ? pq.scale : intrinsicUnit ? `count:${intrinsicUnit}` : 'scalar'
        quantity = {
          subject: queryTerm,
          amount: pq.value,
          unit: intrinsicUnit,
          scale: intrinsicScale,
          source: [...citations][0] || normField,
          citations: [...citations]
        }
      }
    }

    return {
      status: 'found',
      field: normField,
      subject: queryTerm,
      values,
      ...(quantity ? {quantity} : {}),
      citations: [...citations],
      body
    }
  }

  function singularUnitOfCountNoun(countNoun) {
    const clean = normalizeTerm(countNoun)
    if (!clean) return ''
    if (clean === 'people' || clean === 'persons') return 'person'
    if (clean === 'children') return 'child'
    if (clean === 'feet') return 'foot'
    if (clean === 'teeth') return 'tooth'
    if (clean === 'mice') return 'mouse'
    if (clean === 'geese') return 'goose'
    return canonicalTerm(clean, cs.terms, lemmatiseWord) || clean
  }

  function valueSemCacheKey(rawValue, {marker = '', verbLemma = '', trailingModifier = '', subjectHead = ''} = {}) {
    return `${String(rawValue ?? '').trim()}|${String(marker ?? '').toLowerCase()}|${String(verbLemma ?? '').toLowerCase()}|${String(trailingModifier ?? '').toLowerCase()}|${String(subjectHead ?? '').toLowerCase()}`
  }

  function peekCachedValueSemantics(rawValue, opts = {}) {
    const exactKey = valueSemCacheKey(rawValue, opts)
    if (valueSemCache.has(exactKey)) return valueSemCache.get(exactKey)
    const bareKey = valueSemCacheKey(rawValue, {})
    return valueSemCache.get(bareKey) ?? null
  }

  // Classify a candidate told-fact value phrase into its semantic category & preferred session field
  // strictly via `knowledgeBase` SOPLang wires (cycles, WordNet hypernyms/supersenses, procedures verb profiles, currencies, units).
  async function classifyValueSemantics(
    rawValue,
    {marker = '', verbLemma = '', trailingModifier = '', subjectHead = ''} = {}
  ) {
    const raw = String(rawValue ?? '').trim()
    if (!raw) return {category: 'unknown', field: null}
    const cKey = valueSemCacheKey(raw, {marker, verbLemma, trailingModifier, subjectHead})
    if (valueSemCache.has(cKey)) return valueSemCache.get(cKey)

    const rememberSem = res => {
      valueSemCache.set(cKey, res)
      const bareKey = valueSemCacheKey(raw, {})
      if (!valueSemCache.has(bareKey)) valueSemCache.set(bareKey, res)
      return res
    }

    let stripped = raw
    while (/^(?:a|an|the|on|in|at|as|for|to|by|from)\s+/i.test(stripped)) {
      stripped = stripped.replace(/^(?:a|an|the|on|in|at|as|for|to|by|from)\s+/i, '').trim()
    }
    const low = normalizeTerm(stripped)
    const mLow = String(marker ?? '').trim().toLowerCase()
    const rawVLow = String(verbLemma ?? '').trim().toLowerCase()
    const vForms = rawVLow ? baseForms(rawVLow) : []
    const hasVerb = arr => vForms.some(f => arr.includes(f))
    const vProf = rawVLow ? await verbSemanticProfile(rawVLow) : null
    const modLow = String(trailingModifier ?? '').trim().toLowerCase()
    const sHeadLow = normalizeTerm(subjectHead)
    const attrFieldFromSubj =
      sHeadLow && Object.hasOwn(PERSONAL_ATTRIBUTE_NOUNS, sHeadLow)
        ? PERSONAL_ATTRIBUTE_NOUNS[sHeadLow]
        : null

    // 1. Clock time ("9:15", "14:20", "7:30 am", "quarter past 5 in the evening", "noon", or bare hour after "at" + schedule/motion verb)
    const clock = parseClockTime(stripped)
    if (clock) {
      return rememberSem({
        category: 'time',
        field: 'time',
        unit: 'clock',
        compatibleFields: ['time', 'schedule'],
        normalizedValue: clock.spoken ? clock.rawSpoken : clock.formatted,
        clock
      })
    }
    if (mLow === 'at' && vProf?.isScheduleOrMotion) {
      const bareH = parseNumberToken(low)
      if (bareH !== null && Number.isInteger(bareH) && bareH >= 1 && bareH <= 24) {
        return rememberSem({
          category: 'time',
          field: 'time',
          unit: 'clock',
          compatibleFields: ['time', 'schedule'],
          normalizedValue: stripped
        })
      }
    }

    // 2. Weekday / calendar date directly from `knowledge.basics` ordered cycles ("Thursday", "Tuesday evenings", "March 14", "every Tuesday")
    await ensureCycles()
    const dayTok = low.replace(/^every\s+/, '')
    const parts = dayTok.split(/\s+/)
    const isWeekdayPlusDaypart =
      parts.length === 2 &&
      (await isCycleMember(parts[0], 'week')) &&
      (await isCycleMember(parts[1], 'day'))
    const isMonthDate =
      ((await isCycleMember(parts[0], 'year')) &&
        (parts.length === 1 || /^\d{1,2}(?:st|nd|rd|th)?$/.test(parts[1]))) ||
      (/^\d{1,2}(?:st|nd|rd|th)?$/.test(parts[0]) &&
        Boolean(parts[1]) &&
        (await isCycleMember(parts.at(-1), 'year')))
    if (
      (await isCycleMember(dayTok, 'week')) ||
      dayTok === 'weekday' ||
      dayTok === 'weekdays' ||
      dayTok === 'weekend' ||
      dayTok === 'weekends' ||
      isWeekdayPlusDaypart ||
      isMonthDate
    ) {
      const normDayVal = isWeekdayPlusDaypart
        ? stripped.split(/\s+/)[0].replace(/s$/i, '')
        : stripped
      return rememberSem({
        category: 'day',
        field: 'day',
        unit: '',
        compatibleFields: ['day', 'schedule'],
        normalizedValue: normDayVal
      })
    }

    // 3. Age ("7 years old", "<N> years" + trailing modifier "old", or "turned <N>", or "age is <N>")
    const combinedForAge = modLow === 'old' && !/\bold\b/i.test(stripped) ? `${stripped} old` : stripped
    const qty = parseQuantityPhrase(combinedForAge)
    if (qty?.isAge || qty?.scale === 'age') {
      return rememberSem({
        category: 'age',
        field: 'age',
        unit: qty.unit || 'year',
        compatibleFields: ['age'],
        normalizedValue: `${qty.value} ${Math.abs(qty.value) === 1 ? qty.unit : qty.plural} old`,
        quantity: qty
      })
    }
    if (hasVerb(['turn']) || attrFieldFromSubj === 'age') {
      const bareAge = parseNumberToken(low)
      if (bareAge !== null && Number.isInteger(bareAge) && bareAge >= 1 && bareAge <= 125) {
        return rememberSem({
          category: 'age',
          field: 'age',
          unit: 'year',
          compatibleFields: ['age'],
          normalizedValue: String(bareAge),
          quantity: {value: bareAge, unit: 'year', plural: 'years', scale: 'age', canonicalValue: bareAge, baseUnit: 'year', isAge: true, raw: stripped}
        })
      }
    }

    // 4. Money / currency ("12 euros", "$20", "850 euros a month")
    if (qty?.scale === 'money') {
      return rememberSem({
        category: 'money',
        field: 'money',
        unit: qty.unit || '',
        compatibleFields: ['money', 'quantity'],
        normalizedValue: stripped,
        quantity: qty
      })
    }
    const lastTok = parts.at(-1)
    const isAmbiguousPound = lastTok === 'pound' || lastTok === 'pounds'
    if (
      qty &&
      !isAmbiguousPound &&
      (Object.hasOwn(CURRENCY_LEXICON, lastTok) || cs.lookupCurrency?.(lastTok, 'direction.in'))
    ) {
      const curUnit = CURRENCY_LEXICON[lastTok] || lastTok.replace(/s$/, '')
      const moneyQty = {...qty, unit: curUnit, plural: curUnit + 's', scale: 'money', baseUnit: curUnit, canonicalValue: qty.value}
      return rememberSem({
        category: 'money',
        field: 'money',
        unit: curUnit,
        compatibleFields: ['money', 'quantity'],
        normalizedValue: stripped,
        quantity: moneyQty
      })
    }
    if (
      qty &&
      isAmbiguousPound &&
      (vProf?.polarityDelta === -1 ||
        hasVerb(['cost', 'earn', 'save', 'buy', 'owe', 'borrow', 'charge']) ||
        ['money', 'price', 'cost', 'budget', 'rent', 'fee', 'salary'].includes(attrFieldFromSubj ?? ''))
    ) {
      const moneyQty = {...qty, unit: 'pound', plural: 'pounds', scale: 'money', baseUnit: 'gbp', canonicalValue: qty.value}
      return rememberSem({
        category: 'money',
        field: 'money',
        unit: 'pound',
        compatibleFields: ['money', 'quantity'],
        normalizedValue: stripped,
        quantity: moneyQty
      })
    }

    // 5. Duration ("40 minutes", "1 hour 15 minutes", "two nights")
    if (qty?.scale === 'duration') {
      const field = hasVerb(['stay']) || qty.unit === 'night' ? 'stay' : 'duration'
      return rememberSem({
        category: 'duration',
        field,
        unit: qty.unit || '',
        compatibleFields: ['duration', 'stay'],
        normalizedValue: stripped,
        quantity: qty
      })
    }

    // 6. Other physical measure or discrete quantity ("14 km", "3.5 kg", "4 liters", "5 pears", "12 people", "3 dogs", "two tortoises")
    if (qty && (qty.unit || qty.countNoun)) {
      const unitOut = qty.unit || singularUnitOfCountNoun(qty.countNoun)
      // Counted animals in possession/keeping clauses ("I have 3 dog", "two tortoises") denote the `pet` slot with `unit: unitOut`!
      if (
        !qty.unit &&
        unitOut &&
        unitOut !== 'person' &&
        unitOut !== 'child' &&
        (!vProf || vProf.isPossessionOrKeeping || hasVerb(['be'])) &&
        (await isKindOf(unitOut, 'animal'))
      ) {
        return rememberSem({
          category: 'pet',
          field: 'pet',
          unit: unitOut,
          compatibleFields: ['pet', 'quantity'],
          normalizedValue: stripped,
          quantity: qty
        })
      }
      return rememberSem({
        category: 'quantity',
        field: 'quantity',
        unit: unitOut,
        compatibleFields: ['quantity'],
        normalizedValue: stripped,
        quantity: qty
      })
    }

    // 7. Occupation / work ("baker", "an architect", "civil engineer", "works as a <NP>")
    const headWord = parts.at(-1) || low
    if (
      attrFieldFromSubj === 'work' ||
      (mLow === 'as' && hasVerb(['work', 'earn', 'serve', 'train', 'practice', 'practise', 'act', 'teach'])) ||
      (await isKindOf(low, 'occupation')) ||
      (parts.length <= 3 && !grammar.CLOSED_CLASS_WORDS.has(headWord) && (await isKindOf(headWord, 'occupation')))
    ) {
      return rememberSem({category: 'work', field: 'work', unit: '', compatibleFields: ['work'], normalizedValue: stripped})
    }

    // 8. Pet ("beagle", "golden retriever", "We have a puppy", "My dog is a beagle")
    const subjIsAnimal = sHeadLow && !Object.hasOwn(PERSONAL_ATTRIBUTE_NOUNS, sHeadLow) && (await isKindOf(sHeadLow, 'animal'))
    if (
      attrFieldFromSubj === 'pet' ||
      (!mLow && (hasVerb(['be']) || !rawVLow) && subjIsAnimal) ||
      (!mLow &&
        (vProf?.isPossessionOrKeeping || hasVerb(['be'])) &&
        ((await isKindOf(low, 'animal')) || (parts.length <= 3 && (await isKindOf(headWord, 'animal')))))
    ) {
      return rememberSem({category: 'pet', field: 'pet', unit: '', compatibleFields: ['pet'], normalizedValue: stripped})
    }

    // 8b. Vehicle ("I drive a mercedes", "My car is a Volvo")
    const subjIsVehicle = sHeadLow && (await isKindOf(sHeadLow, 'vehicle'))
    if (
      (!mLow && (hasVerb(['be']) || !rawVLow) && subjIsVehicle) ||
      (!mLow &&
        (vProf?.impliesVehicleObject ||
          ((vProf?.isPossessionOrKeeping || hasVerb(['be']) || !rawVLow) &&
            ((await isKindOf(low, 'vehicle')) || (parts.length <= 3 && (await isKindOf(headWord, 'vehicle')))))))
    ) {
      return rememberSem({category: 'vehicle', field: 'vehicle', unit: '', compatibleFields: ['vehicle'], normalizedValue: stripped})
    }

    // 9. Place / location ("Ghent", "Turku", "Passau", "level B2", "floor 3", "platform 4", "room 204")
    if (
      attrFieldFromSubj === 'city' ||
      attrFieldFromSubj === 'location' ||
      /^(?:level|floor|platform|gate|room|bay|deck|zone|terminal|aisle|hall|ward|track)\s+[a-z0-9-]+$/i.test(stripped) ||
      (await isKindOf(stripped, 'place')) ||
      ((mLow === 'in' || mLow === 'at' || mLow === 'from' || vProf?.isResidenceOrLocation) &&
        /^[A-Z][\p{L}'-]+(?:\s+[A-Z][\p{L}'-]+)*$/u.test(stripped) &&
        !(await isCycleMember(low)))
    ) {
      const field =
        vProf?.isResidenceOrLocation || hasVerb(['live', 'reside', 'study', 'base']) || attrFieldFromSubj === 'city'
          ? 'city'
          : 'location'
      return rememberSem({category: 'place', field, unit: '', compatibleFields: ['place', 'location', 'city'], normalizedValue: stripped})
    }

    // 10. Preference / likes ("I prefer green tea", "My favorite drink is espresso", "I love jazz")
    if (
      attrFieldFromSubj === 'preference' ||
      (!mLow && vProf?.isPreferenceOrEnjoyment && !hasVerb(['enjoy']))
    ) {
      return rememberSem({
        category: 'preference',
        field: 'preference',
        unit: '',
        compatibleFields: ['preference', 'likes'],
        normalizedValue: stripped
      })
    }

    // 11. Hobby ("My hobby is cycling", "enjoys beekeeping", "plays water polo")
    if (
      attrFieldFromSubj === 'hobby' ||
      (!mLow &&
        (hasVerb(['enjoy']) ||
          ((await isKindOf(low, 'activity_or_sport')) &&
            hasVerb(['do', 'keep', 'play', 'practice', 'practise', 'collect'])) ||
          ((await isKindOf(low, 'musical_instrument')) && hasVerb(['play', 'practice', 'practise']))))
    ) {
      return rememberSem({
        category: 'hobby',
        field: 'hobby',
        unit: '',
        compatibleFields: ['hobby', 'likes'],
        normalizedValue: stripped
      })
    }

    // 12. Personal name ("My name is Kofi", "Call me Nora")
    if (
      attrFieldFromSubj === 'name' ||
      (hasVerb(['call', 'name']) && /^[A-Z][\p{L}'-]+(?:\s+[A-Z][\p{L}'-]+)?$/u.test(stripped))
    ) {
      return rememberSem({category: 'name', field: 'name', unit: '', compatibleFields: ['name'], normalizedValue: stripped})
    }

    // 13. Goal / feeling from explicit attribute head
    if (attrFieldFromSubj === 'goal') {
      return rememberSem({category: 'goal', field: 'goal', unit: '', compatibleFields: ['goal'], normalizedValue: stripped})
    }
    if (attrFieldFromSubj === 'feeling') {
      return rememberSem({category: 'feeling', field: 'feeling', unit: '', compatibleFields: ['feeling'], normalizedValue: stripped})
    }

    return rememberSem({category: 'other', field: null, unit: '', compatibleFields: [], normalizedValue: stripped})
  }

  async function antonymsOf(rawTerm) {
    const clean = normalizeTerm(rawTerm)
    if (!clean) return {term: '', antonyms: [], sources: []}
    const out = []
    const sources = new Set()
    const add = (w, src) => {
      const nw = normalizeTerm(w)
      if (nw && nw !== clean && !out.includes(nw)) {
        out.push(nw)
        if (src) sources.add(src)
      }
    }
    const senses = await lookupWordNetSenses(clean)
    for (const s of senses) {
      const opp = s.fields?.opposite
      if (Array.isArray(opp)) for (const x of opp) add(x, s.source || 'wordnet 3.1')
      else if (opp) add(opp, s.source || 'wordnet 3.1')
    }
    for (const a of cs.antonymsOf(clean)) add(a, 'commonsense')
    const invComp = inverseComparativeOf(clean)
    if (invComp) add(invComp, 'lexicon.comparatives')
    return {term: clean, antonyms: out, sources: [...sources]}
  }

  const SUPERSENSE_TO_HYPERNYM = Object.freeze({
    'noun.food': 'food',
    'noun.animal': 'animal',
    'noun.plant': 'plant',
    'noun.person': 'person',
    'noun.artifact': 'artifact',
    'noun.location': 'location',
    'noun.body': 'body part',
    'noun.substance': 'substance',
    'noun.time': 'time',
    'noun.communication': 'communication',
    'noun.cognition': 'cognition',
    'noun.act': 'act',
    'noun.group': 'group',
    'noun.feeling': 'feeling',
    'noun.state': 'state',
    'noun.phenomenon': 'phenomenon',
    'noun.possession': 'possession',
    'noun.quantity': 'quantity',
    'noun.shape': 'shape',
    'noun.attribute': 'attribute',
    'noun.event': 'event',
    'noun.object': 'natural object'
  })

  function expandHypernymBranchInCs(seedHypernyms, supersense = '') {
    const merged = [...seedHypernyms]
    let cur = merged.at(-1)
    for (let d = 0; cur && d < 5; d++) {
      if (cur === 'entity') break
      const cKey = canonicalTerm(cur, cs.terms, lemmatiseWord) || cur
      const nextEdge = (cs.bySubject?.get(cKey) ?? []).find(
        e => e.rel === 'is_a' && e.polarity > 0 && !merged.includes(normalizeTerm(e.object))
      )
      if (!nextEdge) break
      cur = normalizeTerm(nextEdge.object)
      merged.push(cur)
    }
    const ssAnchor = supersense ? SUPERSENSE_TO_HYPERNYM[supersense] : ''
    if (ssAnchor && !merged.includes(ssAnchor)) {
      merged.push(ssAnchor)
    }
    if (!merged.includes('entity')) {
      merged.push('entity')
    }
    return merged
  }

  async function hypernymPathsOf(rawTerm) {
    const clean = normalizeTerm(rawTerm)
    if (!clean) return []
    const paths = []
    const seenPathSigs = new Set()

    const senses = await lookupWordNetSenses(clean, {pos: 'noun'})
    for (const s of senses) {
      const direct = Array.isArray(s.fields?.is_a) ? s.fields.is_a : s.fields?.is_a ? [s.fields.is_a] : []
      const chain = Array.isArray(s.fields?.kind_of) ? s.fields.kind_of : s.fields?.kind_of ? [s.fields.kind_of] : []
      const seedList = []
      for (const h of [...direct, ...chain]) {
        const nh = normalizeTerm(h)
        if (nh && !seedList.includes(nh)) seedList.push(nh)
      }
      if (seedList.length) {
        const expanded = expandHypernymBranchInCs(seedList, s.fields?.supersense || '')
        const sig = expanded.slice(0, 3).join('|')
        if (!seenPathSigs.has(sig)) {
          seenPathSigs.add(sig)
          paths.push({
            senseRank: Number(s.fields?.n ?? 1) || 1,
            supersense: s.fields?.supersense || '',
            hypernyms: expanded,
            source: s.source || 'wordnet 3.1'
          })
        }
      }
    }

    const csStart = canonicalTerm(clean, cs.terms, lemmatiseWord)
    if (csStart && cs.bySubject?.has(csStart)) {
      for (const e1 of (cs.bySubject.get(csStart) ?? []).filter(e => e.rel === 'is_a' && e.polarity > 0).slice(0, 6)) {
        const firstH = normalizeTerm(e1.object)
        if (!firstH) continue
        const expanded = expandHypernymBranchInCs([firstH], '')
        const sig = expanded.slice(0, 3).join('|')
        if (seenPathSigs.has(sig)) continue
        seenPathSigs.add(sig)
        paths.push({
          senseRank: paths.length + 1,
          supersense: '',
          hypernyms: expanded,
          source: e1.source || 'commonsense'
        })
      }
    }
    return paths
  }

  function hypernymSpecificity(hypernyms, h) {
    const idx = hypernyms.indexOf(h)
    if (idx < 0) return -1
    return hypernyms.length - 1 - idx
  }

  const GENERIC_UPPER_HYPERNYMS = new Set([
    'entity', 'physical entity', 'abstraction', 'object', 'whole', 'thing', 'matter', 'unit', 'part'
  ])

  async function commonHypernymOf(terms) {
    const cleanTerms = (terms ?? []).map(normalizeTerm).filter(Boolean)
    if (cleanTerms.length < 2) return null
    const allPaths = await Promise.all(cleanTerms.map(hypernymPathsOf))
    if (allPaths.some(p => p.length === 0)) return null

    const candidateHypernyms = new Set(allPaths[0].flatMap(p => p.hypernyms))
    let best = null
    for (const h of candidateHypernyms) {
      let minSpec = Infinity
      let rankPenalty = 0
      let ok = true
      const sources = new Set()
      for (const pathsOfWord of allPaths) {
        let bestForWord = null
        for (const p of pathsOfWord) {
          const sp = hypernymSpecificity(p.hypernyms, h)
          if (sp >= 0) {
            const sc = sp - 0.2 * (p.senseRank - 1)
            if (!bestForWord || sc > bestForWord.sc) {
              bestForWord = {sp, sc, rank: p.senseRank, source: p.source}
            }
          }
        }
        if (!bestForWord) {
          ok = false
          break
        }
        minSpec = Math.min(minSpec, bestForWord.sp)
        rankPenalty += 0.15 * (bestForWord.rank - 1)
        sources.add(bestForWord.source)
      }
      if (!ok) continue
      const genericPenalty = GENERIC_UPPER_HYPERNYMS.has(h) ? 3.5 : 0
      const score = minSpec - rankPenalty - genericPenalty
      if (!best || score > best.score) {
        best = {hypernym: h, specificity: minSpec, score, sources: [...sources]}
      }
    }
    return best
  }

  async function findOddOneOut(rawTerms) {
    const displayTerms = (rawTerms ?? []).map(t => String(t ?? '').trim()).filter(Boolean)
    if (displayTerms.length < 3) return null
    const pathsPerWord = await Promise.all(displayTerms.map(hypernymPathsOf))
    if (pathsPerWord.filter(p => p.length > 0).length < displayTerms.length - 1) return null

    let bestChoice = null
    for (let outIdx = 0; outIdx < displayTerms.length; outIdx++) {
      const groupIndices = displayTerms.map((_, i) => i).filter(i => i !== outIdx)
      const groupTerms = groupIndices.map(i => displayTerms[i])
      const common = await commonHypernymOf(groupTerms)
      if (!common || GENERIC_UPPER_HYPERNYMS.has(common.hypernym)) continue

      const outlierPaths = pathsPerWord[outIdx]
      const outlierPrimaryHasH = outlierPaths
        .filter(p => p.senseRank === 1)
        .some(p => p.hypernyms.includes(common.hypernym))
      if (outlierPrimaryHasH) continue
      const outlierAnySenseHasH = outlierPaths.some(p => p.hypernyms.includes(common.hypernym))
      const effectiveScore = common.score - (outlierAnySenseHasH ? 2.0 : 0)

      const outlierPrimaryCategory =
        outlierPaths[0]?.hypernyms.find(h => !GENERIC_UPPER_HYPERNYMS.has(h) && h !== common.hypernym) || ''

      if (!bestChoice || effectiveScore > bestChoice.score) {
        const outlier = displayTerms[outIdx]
        bestChoice = {
          outlier,
          outlierIndex: outIdx,
          group: groupTerms,
          sharedHypernym: common.hypernym,
          outlierHypernym: outlierPrimaryCategory,
          specificity: common.specificity,
          score: effectiveScore,
          sources: common.sources,
          explanation: outlierPrimaryCategory
            ? `${outlier} is the odd one out — ${groupTerms.join(', ')} are ${common.hypernym}s, whereas ${outlier} is ${formatCategoryNounPhrase(outlierPrimaryCategory, {cs, looksPluralFn: looksPlural, isMassFn})}.`
            : `${outlier} is the odd one out — ${groupTerms.join(', ')} share the category ${common.hypernym}.`
        }
      }
    }
    return bestChoice
  }

  function areDerivationalAntonyms(aRaw, bRaw) {
    const a = normalizeTerm(aRaw)
    const b = normalizeTerm(bRaw)
    if (!a || !b || a === b) return false
    const OPPOSITE_PREFIX_PAIRS = [
      ['up', 'down'],
      ['over', 'under'],
      ['pre', 'post'],
      ['pro', 'anti'],
      ['in', 'out'],
      ['in', 'ex'],
      ['homo', 'hetero'],
      ['mono', 'poly'],
      ['mono', 'multi'],
      ['mono', 'bi'],
      ['mono', 'tri'],
      ['uni', 'multi'],
      ['uni', 'poly'],
      ['uni', 'bi'],
      ['endo', 'exo'],
      ['hyper', 'hypo'],
      ['macro', 'micro'],
      ['inter', 'intra'],
      ['sub', 'super'],
      ['east', 'west'],
      ['north', 'south']
    ]
    const checkPair = (x, y) => {
      for (const pref of ['un', 'in', 'im', 'ir', 'il', 'non', 'dis', 'anti', 'de']) {
        if (y === pref + x && x.length >= 3) return true
      }
      for (const [p1, p2] of OPPOSITE_PREFIX_PAIRS) {
        if (x.startsWith(p1) && y.startsWith(p2)) {
          const r1 = x.slice(p1.length)
          const r2 = y.slice(p2.length)
          if (r1.length >= 3 && r2.length >= 3) {
            if (r1 === r2) return true
            if (r1.length >= 4 && r2.length >= 4 && r1.slice(0, 4) === r2.slice(0, 4)) return true
          }
        }
      }
      if (y.endsWith('less') && y.length >= 6) {
        const base = y.slice(0, -4)
        if (
          x === base ||
          x === `${base}ed` ||
          x === `${base}${base.at(-1)}ed` ||
          (base.endsWith('i') && x === `${base.slice(0, -1)}yed`) ||
          x === `${base}ful` ||
          (base.endsWith('i') && x === `${base.slice(0, -1)}yful`)
        ) {
          return true
        }
      }
      return false
    }
    return checkPair(a, b) || checkPair(b, a)
  }

  function sharesTaxonomicRoot(targetRaw, categoryRaw) {
    const t = normalizeTerm(targetRaw)
    const c = normalizeTerm(categoryRaw)
    if (!t || !c || t === c || t.length < 4 || c.length < 5) return false
    const taxSuffixMatch = c.match(/^([a-z]{4,}?)(?:ioid|oid|idae|inae|id|ine|acean|opod|form|iformes|an|ian)s?$/)
    if (!taxSuffixMatch) return false
    const root = taxSuffixMatch[1]
    return t.startsWith(root.slice(0, Math.max(4, root.length - 1)))
  }

  async function resolveChoiceRelation({
    options = [],
    targets = [],
    relationCue = '',
    predicateRel = '',
    predicateObject = ''
  } = {}) {
    const cleanOpts = options.map(o => String(o ?? '').trim()).filter(Boolean)
    const cleanTargets = targets.map(t => String(t ?? '').trim()).filter(Boolean)

    if (relationCue === 'odd_one_out') {
      const pool = cleanOpts.length >= 3 ? cleanOpts : cleanTargets
      if (pool.length >= 3) {
        const odd = await findOddOneOut(pool)
        if (odd) {
          return {
            kind: 'odd-one-out',
            chosen: odd.outlier,
            rel: 'is_a',
            target: odd.sharedHypernym,
            explanation: odd.explanation,
            sources: odd.sources
          }
        }
      }
      return null
    }

    if (cleanOpts.length < 2) return null

    if (relationCue === 'antonym_of' && cleanTargets.length >= 1) {
      const target = cleanTargets[0]
      const targetNorm = normalizeTerm(target)
      const tAnt = await antonymsOf(target)
      const directSet = new Set(tAnt.antonyms.map(normalizeTerm))
      for (const opt of cleanOpts) {
        const oNorm = normalizeTerm(opt)
        const oForms = termForms(oNorm, lemmatiseWord)
        if (directSet.has(oNorm) || oForms.some(f => directSet.has(f))) {
          return {
            kind: 'antonym',
            chosen: opt,
            rel: 'antonym_of',
            target,
            explanation: `The opposite of ${target} is ${opt}.`,
            sources: tAnt.sources.length ? tAnt.sources : ['wordnet 3.1']
          }
        }
      }
      for (const opt of cleanOpts) {
        const oAnt = await antonymsOf(opt)
        const oSet = new Set(oAnt.antonyms.map(normalizeTerm))
        const tForms = termForms(targetNorm, lemmatiseWord)
        if (oSet.has(targetNorm) || tForms.some(f => oSet.has(f))) {
          return {
            kind: 'antonym',
            chosen: opt,
            rel: 'antonym_of',
            target,
            explanation: `The opposite of ${target} is ${opt}.`,
            sources: oAnt.sources.length ? oAnt.sources : ['wordnet 3.1']
          }
        }
      }
      const morphHits = cleanOpts.filter(opt => areDerivationalAntonyms(target, opt))
      if (morphHits.length === 1) {
        return {
          kind: 'antonym',
          chosen: morphHits[0],
          rel: 'antonym_of',
          target,
          explanation: `The opposite of ${target} is ${morphHits[0]}.`,
          sources: ['morphology']
        }
      }
      return null
    }

    if (relationCue === 'hypernym' && cleanTargets.length >= 1) {
      const targetPathsList = await Promise.all(cleanTargets.map(hypernymPathsOf))
      let bestOpt = null
      let bestScore = 0
      const usedSources = new Set()

      for (const opt of cleanOpts) {
        const optNorm = normalizeTerm(opt)
        const optForms = new Set([optNorm, ...termForms(optNorm, lemmatiseWord)])
        let score = 0
        for (let ti = 0; ti < cleanTargets.length; ti++) {
          const t = cleanTargets[ti]
          const paths = targetPathsList[ti]
          let matchedThisTarget = false
          for (const p of paths) {
            const hitIdx = p.hypernyms.findIndex(h => optForms.has(h))
            if (hitIdx >= 0) {
              score += 2.0 + Math.max(0, 1.0 - 0.15 * hitIdx) - 0.1 * (p.senseRank - 1)
              usedSources.add(p.source || 'wordnet 3.1')
              matchedThisTarget = true
              break
            }
          }
          if (!matchedThisTarget && isSubkindInCs(t, optForms, 4)) {
            score += 1.5
            usedSources.add('commonsense')
            matchedThisTarget = true
          }
          if (!matchedThisTarget && sharesTaxonomicRoot(t, opt)) {
            score += 1.25
            usedSources.add('morphology.taxonomy')
          }
        }
        if (score > bestScore) {
          bestScore = score
          bestOpt = opt
        }
      }

      if (bestOpt && bestScore > 0) {
        return {
          kind: 'lexical-choice',
          chosen: bestOpt,
          rel: 'is_a',
          target: cleanTargets.join(', '),
          explanation: `${cleanTargets.join(', ')} belong to the category ${bestOpt}.`,
          sources: usedSources.size ? [...usedSources] : ['wordnet 3.1']
        }
      }
      return null
    }

    if (predicateRel || predicateObject) {
      const wantObj = normalizeTerm(predicateObject)
      const wantToks = wantObj
        .split(/\s+/)
        .flatMap(w => termForms(w, lemmatiseWord))
        .filter(w => w && w.length >= 2 && !grammar.CLOSED_CLASS_WORDS.has(w))
      const wantSet = new Set(wantToks)

      let bestOpt = null
      let bestScore = 0
      let bestTriple = null

      for (const opt of cleanOpts) {
        const triples = cs.lookup(opt)
        let optBest = 0
        let optTriple = null
        for (const tr of triples) {
          if (tr.polarity <= 0) continue
          const relMatch = !predicateRel || tr.rel === predicateRel
          const objNorm = normalizeTerm(tr.object)
          let sc = 0
          if (wantObj && objNorm === wantObj) {
            sc = (relMatch ? 5.0 : 2.5) * (tr.weight ?? 1)
          } else if (wantSet.size > 0) {
            const trToks = objNorm.split(/\s+/).flatMap(w => termForms(w, lemmatiseWord))
            const hits = [...wantSet].filter(w => trToks.includes(w)).length
            if (hits > 0) {
              sc = (relMatch ? 2.5 : 1.0) * (hits / wantSet.size) * (tr.weight ?? 1)
            }
          }
          if (sc > optBest) {
            optBest = sc
            optTriple = tr
          }
        }
        if (optBest === 0 && wantSet.size > 0) {
          const senses = await lookupWordNetSenses(opt)
          for (const s of senses.slice(0, 3)) {
            const glossNorm = normalizeTerm(s.fields?.gloss ?? '')
            if (!glossNorm) continue
            const gToks = glossNorm.split(/\s+/).flatMap(w => termForms(w, lemmatiseWord))
            const hits = [...wantSet].filter(w => gToks.includes(w)).length
            if (hits > 0) {
              const sc = 0.8 * (hits / wantSet.size)
              if (sc > optBest) {
                optBest = sc
                optTriple = {rel: predicateRel || 'is_a', object: wantObj, source: s.source || 'wordnet 3.1'}
              }
            }
          }
        }
        if (optBest > bestScore) {
          bestScore = optBest
          bestOpt = opt
          bestTriple = optTriple
        }
      }

      if (bestOpt && bestScore > 0) {
        return {
          kind: 'lexical-choice',
          chosen: bestOpt,
          rel: bestTriple?.rel || predicateRel || 'has_prop',
          target: predicateObject || bestTriple?.object || '',
          explanation: `${bestOpt} (${bestOpt} ${bestTriple?.rel || predicateRel} ${bestTriple?.object || predicateObject}).`,
          sources: [bestTriple?.source || 'commonsense']
        }
      }
    }

    return null
  }

  function questionMatchesKbField(fieldId, words = []) {
    const normField = fieldId.startsWith('kb.') ? fieldId : 'kb.' + fieldId
    if (normField === 'kb.other') return true
    const cues = KB_FIELD_LEXICAL_CUES[normField]
    if (!cues) return true
    for (const rawW of words) {
      const w = normalizeTerm(rawW)
      if (!w) continue
      if (cues.has(w)) return true
      for (const lem of lemmatiseWord(w)) {
        if (cues.has(normalizeTerm(lem))) return true
      }
      if (
        normField === 'kb.currency' &&
        (Object.hasOwn(CURRENCY_LEXICON, w) || cs.lookupCurrency?.(w, 'direction.in'))
      ) {
        return true
      }
    }
    return false
  }

  return {
    commonsense: cs,
    catalog: cat,
    grammar,
    lexicon,
    find,
    get: getFieldFromBatch,
    lookupCommonsense: (subject, rel = null) => cs.lookup(subject, rel),
    hasTerm: term => cs.hasTerm(term),
    ensureCycles,
    isCycleMember,
    nextInCycle,
    isKindOf,
    isDemonymOrOrigin,
    verbSemanticProfile,
    relationConceptOf,
    isGenericTopNoun,
    peekIsGenericTopNoun,
    isMetaOrRelationalNoun,
    comparativeOf,
    lookupComparativeAxis,
    inverseComparativeOf,
    classifyValueSemantics,
    peekCachedValueSemantics,
    questionMatchesKbField,
    antonymsOf,
    hypernymPathsOf,
    commonHypernymOf,
    findOddOneOut,
    resolveChoiceRelation,
    lookupKinshipTerm,
    formatKinshipLabel,
    inferKinshipClosure,
    canonicalizeSpatialEntity,
    clockHourToSpatialRelation,
    lookupSpatialRelation,
    parseSpatialComplement,
    inferSpatialClosure,
    parseNarrativeTimeAnchor,
    indefiniteArticleFor,
    withIndefiniteArticle: (term, opts = {}) => withIndefiniteArticle(term, {cs, isMassFn, ...opts}),
    formatCategoryNounPhrase: (term, opts = {}) => formatCategoryNounPhrase(term, {cs, looksPluralFn: looksPlural, isMassFn, ...opts}),
    formatSubjectWithArticle: (term, opts = {}) => formatSubjectWithArticle(term, {cs, looksPluralFn: looksPlural, isMassFn, ...opts}),
    lookupUnit,
    parseNumberToken,
    parseClockTime,
    formatClockMinutes,
    parseEntityDesignator,
    isEntityDesignator,
    unitDimensionOf,
    parseQuantityPhrase,
    parseFractionPhrase,
    parsePercentagePhrase,
    parseMultiplierPhrase,
    convertQuantity,
    humanizeQuantity,
    lemmatise: word => lemmatiseWord(word),
    singularOf: word => canonicalTerm(word, cs.terms, lemmatiseWord),
    close: () => cat.close?.()
  }
}
