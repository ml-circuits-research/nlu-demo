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
  extractComparativeMorph,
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
  extractComparativeCandidates,
  registerComparativeOpposite,
  registerVerifiedAdjectiveBase,
  CURRENCY_LEXICON,
  parseNarrativeTimeAnchor,
  PERSONAL_ATTRIBUTE_NOUNS,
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
import {KB_BUCKET_COUNT, fnv1a32, bucketForKey, createBrowserCatalog} from './catalog-browser.mjs'
import {projectPartReading} from '../cognitive/reading.mjs'
import {lemmatiseWord} from '../vendor/nlu/morph.mjs'
import {irregular as IRREGULAR_EN_FORMS} from '../vendor/nlu/english-forms.mjs'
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
  KB_BUCKET_COUNT,
  fnv1a32,
  bucketForKey,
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

export const ENCYCLOPEDIC_DOMAINS = Object.freeze([
  'knowledge.biography',
  'knowledge.places',
  'knowledge.general',
  'knowledge.basics',
  'knowledge.taxonomy'
])

const KB_FIELD_MAP = Object.freeze({
  'kb.capital': ['capital', 'capital_city'],
  'kb.country': ['country', 'country_name', 'capital_of'],
  'kb.population': ['population', 'population_source'],
  'kb.currency': ['currency', 'currency_name', 'currency_code', 'currency_body'],
  'kb.continent': ['continent', 'continent_source'],
  'kb.antonym': ['opposite', 'antonym'],
  'kb.legs': ['legs', 'leg_count', 'has_part'],
  'kb.eats': ['eats', 'diet', 'food'],
  'kb.habitat': ['habitat', 'at_loc', 'lives_in'],
  'kb.sound': ['sound', 'call', 'voice'],
  'kb.baby': ['baby', 'offspring', 'young'],
  'kb.next': ['next', 'after', 'follows'],
  'kb.other': [...OTHER_RECORD_KEYS, ...REASON_RELS]
})

const CYCLE_NAMES = Object.freeze(['week', 'year', 'day', 'seasons', 'clock'])

// Closed tool-schema concept anchors referenced strictly as formal SOPLang `k.words` catalog wire IDs (`Opus §2.4`, `Astra §2`).
// Every sense number verified against WordNet 3.1 glosses in `sop-llm-dataset/worlds/common/k.words/shards/*.sop`.
export const CANONICAL_KIND_ROOT_IDS = Object.freeze({
  occupation: ['k.words.occupation.noun.1', 'k.words.worker.noun.1', 'k.words.professional.noun.1', 'k.words.creator.noun.2', 'k.words.entertainer.noun.1'],
  livelihood: ['k.words.livelihood.noun.1', 'k.words.occupation.noun.1', 'k.words.work.noun.1'],
  distress: [
    'k.words.illness.noun.1',
    'k.words.injury.noun.1',
    'k.words.pain.noun.1',
    'k.words.sorrow.noun.1',
    'k.words.grief.noun.1',
    'k.words.misfortune.noun.1',
    'k.words.death.noun.1',
    'k.words.loss.noun.1',
    'k.words.failure.noun.2',
    'k.words.trouble.noun.1',
    'k.words.accident.noun.1',
    'k.words.disease.noun.1',
    'k.words.damage.noun.1'
  ],
  animal: ['k.words.animal.noun.1', 'k.words.vertebrate.noun.1', 'k.words.invertebrate.noun.1'],
  domestic_animal: ['k.words.domestic_animal.noun.1', 'k.words.pet.noun.1'],
  vehicle: ['k.words.conveyance.noun.1', 'k.words.vehicle.noun.1', 'k.words.craft.noun.2', 'k.words.motor_vehicle.noun.1', 'k.words.wheeled_vehicle.noun.1'],
  food_or_beverage: ['k.words.food.noun.1', 'k.words.beverage.noun.1', 'k.words.nutrient.noun.1', 'k.words.dish.noun.2', 'k.words.produce.noun.1'],
  musical_instrument: ['k.words.musical_instrument.noun.1'],
  establishment_or_transport: [
    'k.words.building.noun.1',
    'k.words.facility.noun.1',
    'k.words.mercantile_establishment.noun.1',
    'k.words.conveyance.noun.1',
    'k.words.air_travel.noun.1'
  ],
  place: ['k.words.location.noun.1', 'k.words.region.noun.1', 'k.words.administrative_district.noun.1', 'k.words.municipality.noun.2', 'k.words.country.noun.1', 'k.words.continent.noun.1'],
  clothing: ['k.words.clothing.noun.1', 'k.words.garment.noun.1', 'k.words.footwear.noun.1'],
  plant: ['k.words.plant.noun.2', 'k.words.flora.noun.1'],
  container: ['k.words.container.noun.1', 'k.words.vessel.noun.3', 'k.words.receptacle.noun.1'],
  time_period: ['k.words.time_period.noun.1', 'k.words.time_unit.noun.1', 'k.words.calendar_month.noun.1', 'k.words.day_of_the_week.noun.1'],
  activity_or_sport: ['k.words.sport.noun.1', 'k.words.game.noun.1', 'k.words.pastime.noun.1', 'k.words.hobby.noun.1', 'k.words.handicraft.noun.1', 'k.words.cultivation.noun.1', 'k.words.music.noun.1', 'k.words.dancing.noun.1'],
  substance: ['k.words.substance.noun.1', 'k.words.matter.noun.3', 'k.words.liquid.noun.1', 'k.words.fluid.noun.1', 'k.words.gas.noun.2', 'k.words.metal.noun.1'],
  person_or_group: ['k.words.person.noun.1', 'k.words.group.noun.1'],
  seat_or_ticket: ['k.words.seat.noun.1', 'k.words.ticket.noun.1']
})

// Closed `UNIT_TABLE` physical-scale `+1` positive-pole anchors as formal SOPLang `k.words` catalog wire IDs.
export const SCALE_POSITIVE_POLE_IDS = Object.freeze({
  duration: ['k.words.long.adjective.1'],
  length: ['k.words.long.adjective.2', 'k.words.tall.adjective.1', 'k.words.wide.adjective.1', 'k.words.deep.adjective.3', 'k.words.far.adjective.1', 'k.words.large.adjective.1', 'k.words.big.adjective.1', 'k.words.high.adjective.2'],
  mass: ['k.words.heavy.adjective.1', 'k.words.large.adjective.1', 'k.words.big.adjective.1'],
  volume: ['k.words.large.adjective.1', 'k.words.big.adjective.1', 'k.words.full.adjective.1'],
  speed: ['k.words.fast.adjective.1'],
  age: ['k.words.old.adjective.1'],
  time: ['k.words.late.adjective.1'],
  temperature: ['k.words.hot.adjective.1', 'k.words.warm.adjective.1', 'k.words.high.adjective.1'],
  money: ['k.words.expensive.adjective.1', 'k.words.high.adjective.1'],
  amount: ['k.words.large.adjective.1', 'k.words.big.adjective.1', 'k.words.high.adjective.1']
})

export const PRICE_POLE_IDS = Object.freeze({
  cheap: 'k.words.cheap.adjective.1',
  moderate: 'k.words.moderate.adjective.1',
  expensive: 'k.words.expensive.adjective.1'
})

export const GRAPH_OBJECTIVE_SENSE_IDS = Object.freeze({
  min_weight: ['k.words.weight.noun.1', 'k.words.cost.noun.1', 'k.words.cost.noun.3'],
  direct_edge: ['k.words.directly.adverb.2', 'k.words.adjacent.adjective.3'],
  reachable_path: ['k.words.path.noun.3', 'k.words.route.noun.1', 'k.words.way.noun.3'],
  neighbor_degree: ['k.words.degree.noun.1', 'k.words.neighbor.noun.2', 'k.words.neighbour.noun.2'],
  step_unit: ['k.words.step.noun.1', 'k.words.step.noun.2']
})

export const RELATION_CONCEPT_SENSE_IDS = Object.freeze({
  antonym: {ids: ['k.words.antonym.noun.1', 'k.words.opposite.noun.1'], rel: 'antonym_of', kbField: 'kb.antonym'},
  synonym: {ids: ['k.words.synonym.noun.1'], rel: 'same_as', kbField: 'kb.other'},
  hypernym: {ids: ['k.words.category.noun.1', 'k.words.category.noun.2'], rel: 'is_a', kbField: 'kb.other'},
  material: {ids: ['k.words.material.noun.1', 'k.words.ingredient.noun.1'], rel: 'made_of', kbField: 'kb.other'},
  purpose: {ids: ['k.words.purpose.noun.2', 'k.words.function.noun.2'], rel: 'used_for', kbField: 'kb.other'},
  part: {ids: ['k.words.part.noun.1', 'k.words.component.noun.1'], rel: 'has_part', kbField: 'kb.other'},
  next: {
    ids: ['k.words.following.adjective.2', 'k.words.follow.verb.2', 'k.words.next.adjective.1', 'k.words.succeed.verb.2'],
    rel: 'next',
    kbField: 'kb.next'
  },
  prev: {
    ids: ['k.words.preceding.adjective.1', 'k.words.precede.verb.1', 'k.words.previous.adjective.1', 'k.words.anterior.adjective.2'],
    rel: 'prev',
    kbField: 'kb.next'
  }
})

export const ARITHMETIC_QUERY_SENSE_IDS = Object.freeze({
  aggregate: ['k.words.total.noun.1', 'k.words.total.adjective.1', 'k.words.sum.noun.2', 'k.words.combine.verb.2', 'k.words.altogether.adverb.2', 'k.words.share.verb.3'],
  remainder: ['k.words.remain.verb.3', 'k.words.leave.verb.2', 'k.words.odd.adjective.4', 'k.words.miss.verb.5', 'k.words.still.adverb.1'],
  difference: ['k.words.remainder.noun.3', 'k.words.minus.noun.1'],
  modulo: ['k.words.remainder.noun.2'],
  division: ['k.words.divide.verb.2', 'k.words.division.noun.3', 'k.words.quotient.noun.1']
})

export const BOOKING_SUBSLOT_SENSE_IDS = Object.freeze({
  cuisine: ['k.words.cuisine.noun.1'],
  destination: ['k.words.destination.noun.1'],
  departure: ['k.words.departure.noun.1']
})

const K_ACTIONS_SCHEMA_ENUM = Object.freeze({
  lossHolds: Object.freeze(new Set(['remove', 'give'])),
  lossActs: Object.freeze(new Set(['remove', 'send'])),
  gainActs: Object.freeze(new Set(['add', 'make'])),
  addToken: 'add',
  removeToken: 'remove',
  setToken: 'set',
  moveToken: 'move'
})

const VERB_MEASURE_SUPERSENSES = Object.freeze([
  'verb.motion', 'verb.possession', 'verb.consumption', 'verb.stative', 'verb.creation', 'verb.competition'
])

const META_OR_RELATIONAL_SUPERSENSES = Object.freeze([
  'noun.Tops', 'noun.relation', 'noun.communication', 'noun.cognition'
])

function lemmaFromWireId(wireId) {
  const m = /^k\.words\.([a-z0-9_-]+)\.(?:noun|verb|adjective|adverb)\.\d+$/i.exec(String(wireId ?? ''))
  return m ? m[1].replace(/_/g, ' ').toLowerCase() : ''
}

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
  let transientFailures = 0
  let guardChecked = 0
  let guardPassed = 0
  let guardBlocked = 0
  let guardFocusInherited = 0

  function recordGuardCheck({passed, focusInherited = false} = {}) {
    guardChecked++
    if (focusInherited) guardFocusInherited++
    if (passed) guardPassed++
    else guardBlocked++
  }

  function guardStats() {
    return {
      checked: guardChecked,
      passed: guardPassed,
      blocked: guardBlocked,
      focusInherited: guardFocusInherited,
      reset() {
        guardChecked = 0
        guardPassed = 0
        guardBlocked = 0
        guardFocusInherited = 0
      }
    }
  }

  const isMassFn = w => massWordSet.has(normalizeTerm(w))

  async function find(query, source = 'knowledge.general') {
    const qClean = String(query ?? '').trim()
    if (!qClean) return {status: 'miss', query: '', records: []}
    const cacheKey = `${qClean.toLowerCase()}|${source}`
    if (findCache.has(cacheKey)) return findCache.get(cacheKey)

    const res = await cat.find(qClean, source)
    if (res?.status === 'pending' || res?.status === 'unavailable' || res?.degraded) {
      transientFailures++
      return res
    }
    if (res.status === 'found') {
      findCache.set(cacheKey, res)
      return res
    }
    if (cat !== csFallbackCatalog) {
      const fallback = await csFallbackCatalog.find(qClean, source)
      if (fallback?.status === 'pending' || fallback?.status === 'unavailable' || fallback?.degraded) {
        transientFailures++
        return fallback
      }
      if (fallback.status === 'found') {
        findCache.set(cacheKey, fallback)
        return fallback
      }
    }
    findCache.set(cacheKey, res)
    return res
  }

  // Unified cross-domain encyclopedic lookup priority (task #63):
  // Queries `preferredSource` first; if it misses OR is `knowledge.general`, also queries
  // the other encyclopedic domains (`biography`, `places`, `general`, `basics`, `taxonomy`)
  // and returns the hit with best `(MIN(priority) ASC, exact form match, preferredSource first)`,
  // recording actual resolved domain transparently in provenance.
  async function findAcrossDomains(query, preferredSource = 'knowledge.general') {
    const qClean = String(query ?? '').trim()
    const normPreferred = String(preferredSource || 'knowledge.general').startsWith('knowledge.')
      ? String(preferredSource || 'knowledge.general')
      : `knowledge.${preferredSource}`
    if (!qClean) {
      return {
        status: 'miss',
        query: '',
        records: [],
        requestedSource: normPreferred,
        source: normPreferred,
        resolvedDomain: normPreferred.slice(10),
        crossDomainFallback: false
      }
    }

    const qNorm = normalizeTerm(qClean.replace(/^literal\./, '').replace(/_20/g, ' '))
    const primary = await find(qClean, normPreferred)
    const primaryIsCsOnly =
      primary?.status === 'found' &&
      primary.records?.length > 0 &&
      primary.records.every(r => String(r.id ?? '').startsWith('cs.'))
    const primaryMinP = Number.isFinite(primary?.minPriority) ? primary.minPriority : Infinity
    const shouldExpand =
      primary?.status === 'miss' ||
      normPreferred === 'knowledge.general' ||
      primaryIsCsOnly ||
      primaryMinP >= 2

    if (!shouldExpand) {
      const dom = primary?.domain || normPreferred.slice(10)
      return {
        ...primary,
        requestedSource: normPreferred,
        source: normPreferred,
        resolvedDomain: dom,
        crossDomainFallback: false
      }
    }

    const candidates = []
    if (primary?.status === 'found' && primary.records?.length) {
      candidates.push({source: normPreferred, domain: primary.domain || normPreferred.slice(10), res: primary, orderIdx: -1})
    }

    let anyTransient = Boolean(primary?.status === 'pending' || primary?.status === 'unavailable' || primary?.degraded)
    const otherDomains = ENCYCLOPEDIC_DOMAINS.filter(d => d !== normPreferred)
    const otherResults = await Promise.all(otherDomains.map(d => find(qClean, d)))
    for (let i = 0; i < otherDomains.length; i++) {
      const src = otherDomains[i]
      const r = otherResults[i]
      if (r?.status === 'pending' || r?.status === 'unavailable' || r?.degraded) {
        anyTransient = true
      }
      if (r?.status === 'found' && r.records?.length && r?.status !== 'unavailable') {
        candidates.push({source: src, domain: r.domain || src.slice(10), res: r, orderIdx: i})
      }
    }

    if (!candidates.length) {
      const status = anyTransient ? 'pending' : primary?.status || 'miss'
      return {
        ...primary,
        status,
        ...(anyTransient ? {degraded: true} : {}),
        requestedSource: normPreferred,
        source: normPreferred,
        resolvedDomain: normPreferred.slice(10),
        crossDomainFallback: false
      }
    }

    const rankCandidate = c => {
      const minP = Number.isFinite(c.res.minPriority) ? c.res.minPriority : 0
      const exact = normalizeTerm(c.res.matched) === qNorm ? 0 : 1
      const isPref = c.source === normPreferred ? 0 : 1
      return [minP, exact, isPref, c.orderIdx]
    }
    candidates.sort((a, b) => {
      const ra = rankCandidate(a)
      const rb = rankCandidate(b)
      for (let i = 0; i < ra.length; i++) {
        if (ra[i] !== rb[i]) return ra[i] - rb[i]
      }
      return 0
    })

    const win = candidates[0]
    const crossDomainFallback = win.source !== normPreferred
    const alternateHits = candidates.slice(1).map(c => ({
      ...c.res,
      source: c.source,
      resolvedDomain: c.domain
    }))
    return {
      ...win.res,
      ...(anyTransient ? {degraded: true} : {}),
      requestedSource: normPreferred,
      source: win.source,
      resolvedDomain: win.domain,
      crossDomainFallback,
      ...(alternateHits.length ? {alternateHits} : {})
    }
  }

  // 1. Ordered Cycles directly from `@k.time.cycle` & `@k.time.*` (`next=...`) in `knowledge.basics`
  async function ensureCycles() {
    if (cyclesPromise) return cyclesPromise
    const failBefore = transientFailures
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
      if (transientFailures !== failBefore) cyclesPromise = null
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
    const rawTrim = String(rawTerm ?? '').trim()
    const directIdMatch = /^k\.words\.([a-z0-9_-]+)\.(noun|verb|adjective|adverb)\.(\d+)$/i.exec(rawTrim)
    if (directIdMatch) {
      const lemma = directIdMatch[1].replace(/_/g, ' ')
      const allForLemma = await lookupWordNetSenses(lemma)
      const exact = allForLemma.filter(s => s.id.toLowerCase() === rawTrim.toLowerCase())
      return exact
    }
    const clean = normalizeTerm(rawTrim)
    if (!clean) return []
    let allSenses = sensesCache.get(clean)
    if (!allSenses) {
      const failBefore = transientFailures
      const forms = termForms(clean, lemmatiseWord)
      const res = await find(clean, 'knowledge.language')
      if (res?.status === 'unavailable' || res?.status === 'pending' || transientFailures !== failBefore) {
        return []
      }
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
    if (pos === 'adjective' || pos === 'adj') {
      return allSenses.filter(s => !s.fields?.pos || s.fields.pos === 'adjective' || s.fields.pos === 'adj')
    }
    return allSenses.filter(s => !s.fields?.pos || s.fields.pos === pos)
  }

  const resolvedRootTermsCache = new Map()
  async function resolveCanonicalKindTargets(rootConcept) {
    if (resolvedRootTermsCache.has(rootConcept)) return resolvedRootTermsCache.get(rootConcept)
    const failBefore = transientFailures
    const canonKey = String(rootConcept ?? '').trim().toLowerCase().replace(/\s+/g, '_')
    const ids = CANONICAL_KIND_ROOT_IDS[rootConcept] ?? CANONICAL_KIND_ROOT_IDS[canonKey] ?? []
    const verifiedIds = new Set()
    const csTargetTerms = new Set()
    let anyLanguageHit = false
    for (const id of ids) {
      const seedLemma = lemmaFromWireId(id)
      if (!seedLemma) continue
      const res = await find(seedLemma, 'knowledge.language')
      if (res?.status === 'found' && Array.isArray(res.records) && res.records.length > 0) {
        anyLanguageHit = true
      }
      const matchedRec = (res?.records ?? []).find(r => r.id === id)
      if (matchedRec) {
        verifiedIds.add(matchedRec.id)
        // Only allow unambiguous primary senses (`n === 1`) as surface targets for non-WordNet `k.kinds.parent` / `commonsense` links!
        // Polysemous non-primary senses (`plant.noun.2`, `craft.noun.2`, `dish.noun.2`, `vessel.noun.3`, `matter.noun.3`)
        // MUST match strictly by WordNet sense ID (`Astra §2`).
        if (Number(matchedRec.fields?.n ?? 1) === 1 && matchedRec.fields?.word) {
          csTargetTerms.add(normalizeTerm(matchedRec.fields.word))
        }
      }
    }
    if (!ids.length) {
      const normRoot = normalizeTerm(rootConcept)
      if (normRoot) {
        const rootSenses = await lookupWordNetSenses(normRoot, {pos: 'noun'})
        if (rootSenses.length > 0) {
          anyLanguageHit = true
          for (const rs of rootSenses.slice(0, 2)) verifiedIds.add(rs.id)
        }
        csTargetTerms.add(normRoot)
      }
    }
    if (!anyLanguageHit && ids.length) {
      // Pure in-memory / commonsense-only test catalog with no `knowledge.language` shard loaded
      for (const id of ids) {
        verifiedIds.add(id)
        const m = /\.(\d+)$/.exec(id)
        if (!m || Number(m[1]) === 1) {
          const seedLemma = lemmaFromWireId(id)
          if (seedLemma) csTargetTerms.add(seedLemma)
        }
      }
    }
    if (!csTargetTerms.size && !ids.length) csTargetTerms.add(normalizeTerm(rootConcept))
    const resolved = {targetIds: verifiedIds, targetTerms: csTargetTerms, hasLanguageCatalog: anyLanguageHit}
    if (transientFailures === failBefore) {
      resolvedRootTermsCache.set(rootConcept, resolved)
    }
    return resolved
  }

  // Disambiguate a WordNet parent lemma `parentTerm` along `childSense`'s hypernym chain (`s.fields.kind_of` or `inheritedChain`),
  // preserving exact `k.words.*.sense` IDs and recording `alternatives` + `source` when a link is ambiguous (`Astra §2`).
  async function resolveParentWordNetSenses(childSense, parentTerm, {pos = 'noun', inheritedChain = []} = {}) {
    const pSenses = await lookupWordNetSenses(parentTerm, {pos})
    if (!pSenses.length) return {senses: [], alternatives: [], nextChain: [], source: 'wordnet 3.1'}
    const rawChain = childSense?.fields?.kind_of
    const ownChain = (Array.isArray(rawChain) ? rawChain : rawChain ? [rawChain] : []).map(normalizeTerm).filter(Boolean)
    const kindChain = ownChain.length > 0 ? ownChain : inheritedChain
    const idx = kindChain.indexOf(parentTerm)
    const nextChain = idx >= 0 ? kindChain.slice(idx + 1) : []
    if (pSenses.length === 1) {
      return {senses: pSenses, alternatives: [pSenses[0].id], nextChain, source: pSenses[0].source || 'wordnet 3.1'}
    }
    if (idx >= 0 && idx + 1 < kindChain.length) {
      const nextAnc = kindChain[idx + 1]
      const chainMatched = pSenses.filter(ps => {
        const psIsA = (Array.isArray(ps.fields?.is_a) ? ps.fields.is_a : ps.fields?.is_a ? [ps.fields.is_a] : []).map(normalizeTerm)
        const psKind0 = (Array.isArray(ps.fields?.kind_of) ? ps.fields.kind_of : ps.fields?.kind_of ? [ps.fields.kind_of] : []).map(normalizeTerm)[0]
        const psSyns = (Array.isArray(ps.fields?.synonym) ? ps.fields.synonym : ps.fields?.synonym ? [ps.fields.synonym] : []).map(normalizeTerm)
        return psIsA.includes(nextAnc) || psKind0 === nextAnc || psSyns.includes(nextAnc)
      })
      if (chainMatched.length > 0) {
        return {
          senses: chainMatched,
          alternatives: chainMatched.map(x => x.id),
          nextChain,
          source: chainMatched[0].source || 'wordnet 3.1'
        }
      }
    }
    const childSS = childSense?.fields?.supersense || ''
    if (childSS && childSS !== 'noun.Tops') {
      const ssMatched = pSenses.filter(
        ps => Number(ps.fields?.n ?? 99) === 1 || ps.fields?.supersense === childSS || ps.fields?.supersense === 'noun.Tops'
      )
      if (ssMatched.length > 0 && ssMatched.length < pSenses.length) {
        return {
          senses: ssMatched,
          alternatives: ssMatched.map(x => x.id),
          nextChain,
          source: ssMatched[0].source || 'wordnet 3.1'
        }
      }
    }
    return {
      senses: pSenses,
      alternatives: pSenses.map(x => x.id),
      nextChain,
      source: pSenses[0].source || 'wordnet 3.1'
    }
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
    const isDirectWireId = /^k\.words\.[a-z0-9_-]+\.(?:noun|verb|adjective|adverb)\.\d+$/i.test(rawTrim)
    const clean = isDirectWireId ? rawTrim.toLowerCase() : normalizeTerm(rawTrim)
    if (!clean || !rootConcept) return false
    const isCapitalized = !isDirectWireId && /^[A-Z]/.test(rawTrim)
    const cacheKey = `${clean}|${isCapitalized ? 'U' : 'l'}|${rootConcept}|${pos}`
    if (kindOfCache.has(cacheKey)) return kindOfCache.get(cacheKey)
    const failBefore = transientFailures

    const compute = async () => {
      const {targetIds, targetTerms: targets, hasLanguageCatalog} = await resolveCanonicalKindTargets(rootConcept)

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

      // Astra §2: `k.animals.animal` ONLY satisfies `'animal'`, NEVER `'domestic_animal'`!
      if (rootConcept === 'animal') {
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
        // Guard lowercase common words whose primary WordNet sense is non-locative ("march", "mood", "table", "apple")
        const primaryNonLoc =
          !isCapitalized &&
          nounSenses.length > 0 &&
          nounSenses[0].fields?.supersense &&
          nounSenses[0].fields.supersense !== 'noun.location'
        if (primaryNonLoc) return false
        const plRes = await find(clean, 'knowledge.places')
        const hasPlaceRec = (plRes?.records ?? []).some(r => {
          if (!r.type?.startsWith('k.city-records.') && !r.type?.startsWith('k.geo.')) return false
          const recName = normalizeTerm(r.fields?.name || r.fields?.city || r.fields?.country)
          return recName === clean
        })
        if (hasPlaceRec) return true
      }

      // Consult `knowledge.language` (`k.words.*.sense`) BEFORE checking root membership (`Astra §2`: never return before catalog lookup!)
      const senses = await lookupWordNetSenses(isDirectWireId ? rawTrim : clean, {pos})
      const maxRootSenses =
        isDirectWireId
          ? 1
          : rootConcept === 'occupation' ||
            rootConcept === 'person_or_group' ||
            rootConcept === 'animal' ||
            rootConcept === 'domestic_animal'
            ? 1
            : 3
      if (senses.slice(0, maxRootSenses).some(s => targetIds.has(s.id))) {
        if (rootConcept === 'substance') massWordSet.add(clean)
        return true
      }
      const primarySense = senses[0] ?? null
      const primarySS = primarySense?.fields?.supersense || ''

      if (rootConcept === 'person_or_group') {
        if (senses.some(s => Number(s.fields?.n ?? 1) <= 2 && s.fields?.supersense === 'noun.animal')) return false
        if (senses.length > 0 && primarySS && primarySS !== 'noun.person' && primarySS !== 'noun.group' && primarySS !== 'noun.Tops') return false
      }
  const NON_OCCUPATION_SUPERSENSES = new Set([
    'noun.artifact', 'noun.food', 'noun.plant', 'noun.location', 'noun.time',
    'noun.substance', 'noun.Tops', 'noun.quantity', 'noun.attribute', 'noun.feeling',
    'noun.state', 'noun.event', 'noun.cognition', 'noun.relation'
  ])
  if (rootConcept === 'occupation' && senses.length > 0 && primarySS && NON_OCCUPATION_SUPERSENSES.has(primarySS)) {
    return false
  }
      if (rootConcept === 'vehicle' && (senses.length === 0 || (primarySS && primarySS !== 'noun.artifact'))) {
        if (!isSubkindInCs(clean, targets, 2)) {
          return false
        }
      }
      if (rootConcept === 'animal' || rootConcept === 'domestic_animal') {
        if (senses.length > 0 && primarySS && primarySS !== 'noun.animal') return false
        if (rootConcept === 'animal' && senses.some(s => Number(s.fields?.n ?? 1) <= 2 && s.fields?.supersense === 'noun.animal')) {
          return true
        }
      }
      if (rootConcept === 'food_or_beverage') {
        if (
          senses.length > 0 &&
          Number(senses[0].fields?.n ?? 1) === 1 &&
          senses[0].fields?.supersense === 'noun.animal' &&
          !senses.slice(0, 2).some(s => s.fields?.supersense === 'noun.food')
        ) {
          return false
        }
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

      // Check commonsense `is_a` graph:
      // When `knowledge.language` is loaded, only check direct 1-hop non-WordNet `commonsense` triples on `clean` itself
      // (multi-hop walks transition into `k.words.*.sense` IDs as soon as a WordNet sense is reached so noisy surface chains
      // like `tartu -> city -> market -> marketplace` or `canoe -> boat -> vessel -> container` NEVER cross senses — `Astra §2`)!
      const csMaxHops = hasLanguageCatalog ? 1 : maxHops
      if (isSubkindInCs(clean, targets, csMaxHops)) {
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

      // Sense-ID preserving multi-hop BFS over `knowledge.language` (`k.words.*.sense`) + `knowledge.taxonomy` (`k.kinds.parent`) + `cs` (`Astra §2`)
      const maxSensesAtHop =
        rootConcept === 'occupation' ||
        rootConcept === 'person_or_group' ||
        rootConcept === 'animal' ||
        rootConcept === 'domestic_animal'
          ? 1
          : 3
      const queue = []
      const visitedSenseIds = new Set()
      const visitedSurfaceTerms = new Set([clean])

      for (const s of senses.slice(0, maxSensesAtHop)) {
        if (
          rootConcept === 'occupation' &&
          s.fields?.supersense &&
          NON_OCCUPATION_SUPERSENSES.has(s.fields.supersense)
        ) {
          continue
        }
        if (
          rootConcept === 'vehicle' &&
          s.fields?.supersense &&
          s.fields.supersense !== 'noun.artifact'
        ) {
          continue
        }
        visitedSenseIds.add(s.id)
        queue.push({kind: 'sense', sense: s, term: normalizeTerm(s.fields?.word) || clean, depth: 0, source: s.source || 'wordnet 3.1', alternatives: [s.id]})
      }
      if (!isDirectWireId) {
        queue.push({
          kind: 'term',
          sense: null,
          term: clean,
          depth: 0,
          maxSurfaceHops: hasLanguageCatalog && senses.length > 0 ? 1 : maxHops,
          source: 'taxonomy',
          alternatives: []
        })
      }

      while (queue.length) {
        const curNode = queue.shift()
        if (curNode.depth >= maxHops) continue

        if (curNode.kind === 'sense' && curNode.sense) {
          const s = curNode.sense
          const parentKeys = rootConcept === 'person_or_group' || rootConcept === 'occupation' ? ['is_a'] : ['is_a', 'kind_of']
          const parentLemmas = []
          for (const key of parentKeys) {
            const rawParents = s.fields?.[key]
            const arr = Array.isArray(rawParents) ? rawParents : rawParents ? [rawParents] : []
            for (const p of arr) {
              const np = normalizeTerm(p)
              if (np && !parentLemmas.includes(np)) parentLemmas.push(np)
              const pParts = np.split(/\s+/)
              if (pParts.length >= 2 && targets.has(pParts.at(-1)) && !parentLemmas.includes(pParts.at(-1))) {
                parentLemmas.push(pParts.at(-1))
              }
            }
          }
          for (const np of parentLemmas) {
            const resolvedParent = await resolveParentWordNetSenses(s, np, {
              pos,
              inheritedChain: curNode.inheritedChain ?? []
            })
            const candParentSenses =
              rootConcept === 'occupation' && s.fields?.supersense === 'noun.act' && (curNode.inheritedChain ?? []).length === 0
                ? resolvedParent.senses.slice(0, 1)
                : resolvedParent.senses
            for (const ps of candParentSenses) {
              if (targetIds.has(ps.id)) {
                if (rootConcept === 'substance') massWordSet.add(clean)
                return true
              }
              if (!visitedSenseIds.has(ps.id) && visitedSenseIds.size < 48) {
                visitedSenseIds.add(ps.id)
                queue.push({
                  kind: 'sense',
                  sense: ps,
                  term: np,
                  depth: curNode.depth + 1,
                  inheritedChain: resolvedParent.nextChain,
                  source: resolvedParent.source,
                  alternatives: resolvedParent.alternatives
                })
              }
            }
            // Only fall back to surface `targets` if `np` has ZERO WordNet senses in `knowledge.language`
            if (resolvedParent.senses.length === 0 && targets.has(np)) {
              if (rootConcept === 'substance') massWordSet.add(clean)
              return true
            }
          }
          continue
        }

        // Non-WordNet catalog (`k.kinds.parent`) & `commonsense` links carry surface lemmas with recorded `source` and `alternatives`
        const surfaceCap = curNode.maxSurfaceHops ?? maxHops
        if (curNode.depth >= surfaceCap) continue
        const cur = curNode.term
        const lemmaEdges = []
        const taxRes = await find(cur, 'knowledge.taxonomy')
        for (const r of taxRes?.records ?? []) {
          if (
            r.type === 'k.kinds.parent' &&
            normalizeTerm(r.fields?.name) === cur &&
            (!r.fields?.dimension || r.fields.dimension === 'kind') &&
            !(hasLanguageCatalog && senses.length > 0 && r.fields?.from === 'k.words.sense') &&
            r.fields?.is_a
          ) {
            const np = normalizeTerm(r.fields.is_a)
            if (np) lemmaEdges.push({term: np, source: r.source || 'knowledge.taxonomy'})
          }
        }

        const cKey = canonicalTerm(cur, cs.terms, lemmatiseWord) || cur
        for (const e of cs.bySubject?.get(cKey) ?? []) {
          if (e.rel === 'is_a' && e.polarity > 0) {
            const np = normalizeTerm(e.object)
            if (np) lemmaEdges.push({term: np, source: e.source || 'commonsense'})
          }
        }

        for (const edge of lemmaEdges) {
          const nxt = edge.term
          const nxtSenses = await lookupWordNetSenses(nxt, {pos})
          const primaryMatchesId = nxtSenses.filter(s => Number(s.fields?.n ?? 1) === 1).some(s => targetIds.has(s.id))
          if (primaryMatchesId || targets.has(nxt)) {
            if (rootConcept === 'substance') massWordSet.add(clean)
            return true
          }
          if (hasLanguageCatalog && nxtSenses.length > 0) {
            for (const ns of nxtSenses.slice(0, 1)) {
              if (!visitedSenseIds.has(ns.id) && visitedSenseIds.size < 48) {
                visitedSenseIds.add(ns.id)
                queue.push({
                  kind: 'sense',
                  sense: ns,
                  term: nxt,
                  depth: curNode.depth + 1,
                  source: ns.source || edge.source,
                  alternatives: nxtSenses.map(s => s.id)
                })
              }
            }
          } else if (!visitedSurfaceTerms.has(nxt) && visitedSurfaceTerms.size < 36) {
            visitedSurfaceTerms.add(nxt)
            queue.push({
              kind: 'term',
              sense: null,
              term: nxt,
              depth: curNode.depth + 1,
              maxSurfaceHops: surfaceCap,
              source: edge.source,
              alternatives: []
            })
          }
        }
      }

      // Compound modifier + head noun fallback ("civil engineer" -> "engineer", "golden retriever" -> "retriever", "boutique hotel" -> "hotel")
      if (!isDirectWireId) {
        const toks = clean.split(/\s+/).filter(Boolean)
        if (toks.length >= 2 && toks.length <= 3 && rootConcept !== 'place') {
          const head = toks.at(-1)
          if (head && head !== clean && !grammar.CLOSED_CLASS_WORDS.has(head)) {
            return isKindOf(head, rootConcept, {pos, maxHops})
          }
        }
      }

      return false
    }

    const ans = await compute()
    if (transientFailures === failBefore) {
      kindOfCache.set(cacheKey, ans)
    }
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

    const failBefore = transientFailures
    const ans = await compute()
    if (transientFailures === failBefore) demonymCache.set(clean, ans)
    return ans
  }

  // 5. Verb Valency & State-Transfer Polarity Profile strictly from `knowledge.procedures` (`k.verbnet.member` + `k.actions`) & `knowledge.language` (`k.words.sense`).
  // ZERO hardcoded open-class verb lists!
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
        isResidenceOrLocation: false,
        isCostOrAsset: false,
        isEpistemicOrBelief: false,
        isConsumptionOrDining: false,
        isDepartureMotion: false,
        isEntryMotion: false,
        isArrivalMotion: false,
        isInchoativeState: false,
        vnFrames: Object.freeze([])
      }
    }
    if (verbProfileCache.has(clean)) return verbProfileCache.get(clean)
    const failBefore = transientFailures

    const forms = [...new Set([clean, ...baseForms(clean), ...lemmatiseWord(clean)].map(normalizeTerm).filter(Boolean))]
    const primaryLemma = forms.find(f => f !== clean) || clean

    const actionRecs = []
    const verbActSet = new Set()
    const vnEffects = new Set()
    const vnPreds = new Set()
    const vnRoles = new Set()
    const vnPreps = new Set()
    const vnFrames = []
    const seenFrameKeys = new Set()
    const supersenses = new Set()
    let primarySupersense = ''
    const glosses = []

    const toNormList = raw =>
      [...new Set((Array.isArray(raw) ? raw : raw ? [raw] : []).map(x => String(x ?? '').trim().toLowerCase()).filter(Boolean))]
    const addMany = (set, raw) => {
      for (const nx of toNormList(raw)) set.add(nx)
    }

    for (const f of forms) {
      const pRes = await find(f, 'knowledge.procedures')
      for (const r of pRes?.records ?? []) {
        if (r.type === 'k.verbnet.member' && normalizeTerm(r.fields?.word) === f) {
          addMany(vnEffects, r.fields?.effect)
          addMany(vnPreds, r.fields?.predicates)
          addMany(vnRoles, r.fields?.roles)
          addMany(vnPreps, r.fields?.preps)
          const classId = String(r.fields?.class || r.id || '').trim().toLowerCase()
          const fKey = `${f}|${classId}`
          if (!seenFrameKeys.has(fKey)) {
            seenFrameKeys.add(fKey)
            vnFrames.push(
              Object.freeze({
                classId,
                word: f,
                roles: Object.freeze(toNormList(r.fields?.roles)),
                preps: Object.freeze(toNormList(r.fields?.preps)),
                effects: Object.freeze(toNormList(r.fields?.effect)),
                predicates: Object.freeze(toNormList(r.fields?.predicates))
              })
            )
          }
        } else if (r.type === 'k.actions.action' && normalizeTerm(r.fields?.name) === f) {
          actionRecs.push(r.fields)
        } else if (r.type === 'k.actions.similar' && normalizeTerm(r.fields?.name) === f && r.fields?.action) {
          const targetAct = normalizeTerm(r.fields.action)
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
      }
    }

    const holdsVals = new Set(actionRecs.map(a => normalizeTerm(a.holds)).filter(Boolean))
    const moneyVals = new Set(actionRecs.map(a => normalizeTerm(a.money)).filter(Boolean))
    const groups = new Set(actionRecs.map(a => normalizeTerm(a.group)).filter(Boolean))
    const joinedGloss = glosses.join(' | ').toLowerCase()

    let polarityDelta = 0
    let deltaRole = null

    const explicitPureLoss =
      [...holdsVals].some(h => K_ACTIONS_SCHEMA_ENUM.lossHolds.has(h)) ||
      (moneyVals.has(K_ACTIONS_SCHEMA_ENUM.removeToken) && !holdsVals.has(K_ACTIONS_SCHEMA_ENUM.addToken)) ||
      [...verbActSet].some(a => K_ACTIONS_SCHEMA_ENUM.lossActs.has(a)) ||
      (vnEffects.has('transfer_out') && !vnEffects.has('transfer_in') && primarySupersense !== 'verb.motion') ||
      (primarySupersense === 'verb.consumption' && vnEffects.has('consumption'))

    const explicitGain =
      !explicitPureLoss &&
      (holdsVals.has(K_ACTIONS_SCHEMA_ENUM.addToken) ||
        moneyVals.has(K_ACTIONS_SCHEMA_ENUM.addToken) ||
        [...verbActSet].some(a => K_ACTIONS_SCHEMA_ENUM.gainActs.has(a)) ||
        (vnEffects.has('transfer_in') &&
          !vnEffects.has('transfer_out') &&
          (supersenses.has('verb.possession') || supersenses.has('verb.competition') || supersenses.has('verb.contact'))) ||
        (vnEffects.has('creation') && ['verb.creation', 'verb.change', 'verb.social'].includes(primarySupersense) && !vnEffects.has('possession_stock')))

    const explicitLoss =
      explicitPureLoss ||
      (!explicitGain &&
        vnEffects.has('consumption') &&
        !vnEffects.has('possession_stock') &&
        !vnEffects.has('transfer_in'))

    const explicitStock =
      !explicitGain &&
      !explicitLoss &&
      (holdsVals.has('set') ||
        (vnEffects.has('possession_stock') && ['verb.possession', 'verb.stative'].includes(primarySupersense)))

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
      (vnEffects.has('preference_emotion') && supersenses.has('verb.emotion'))

    const isCostOrAsset =
      vnEffects.has('cost_asset') ||
      moneyVals.size > 0 ||
      vnRoles.has('asset') ||
      vnPreds.has('cost') ||
      vnPreds.has('has_value')

    const isEpistemicOrBelief =
      vnPreds.has('think') ||
      vnPreds.has('believe') ||
      (primarySupersense === 'verb.cognition' && vnEffects.has('epistemic_belief') && !vnEffects.has('transfer_in'))

    const takesExtentOrMeasure =
      !isPreferenceOrEnjoyment &&
      (polarityDelta !== 0 ||
        vnEffects.has('measure_extent') ||
        vnRoles.has('extent') ||
        VERB_MEASURE_SUPERSENSES.some(ss => supersenses.has(ss)))

    const isScheduleOrMotion =
      groups.has('move') ||
      primarySupersense === 'verb.motion' ||
      supersenses.has('verb.motion') ||
      vnEffects.has('motion_schedule') ||
      vnPreds.has('co-temporal')

    const isPossessionOrKeeping =
      holdsVals.has('set') ||
      holdsVals.has('add') ||
      vnEffects.has('possession_stock') ||
      supersenses.has('verb.possession')

    const impliesVehicleObject =
      actionRecs.some(a => Boolean(a.tool) && supersenses.has('verb.motion')) ||
      (supersenses.has('verb.motion') && vnPreds.has('utilize') && vnPreds.has('motion'))

    const isBookingOrReservation =
      /\b(?:reserve|reservation|lodging|in advance)\b/.test(joinedGloss) ||
      (vnEffects.has('cost_asset') && vnRoles.has('beneficiary') && supersenses.has('verb.cognition'))

    const isResidenceOrLocation =
      vnPreds.has('reside') ||
      (vnPreds.has('has_location') && ['verb.stative', 'verb.change'].includes(primarySupersense))

    const isConsumptionOrDining =
      primarySupersense === 'verb.consumption' ||
      vnEffects.has('consumption')

    const isDepartureMotion = vnFrames.some(
      fr =>
        fr.classId.startsWith('escape-51.1-1-1') ||
        fr.classId.startsWith('leave-51.2') ||
        fr.classId.startsWith('resign-10.11')
    )
    const isEntryMotion = vnFrames.some(fr => fr.classId.startsWith('escape-51.1-1-2'))
    const isArrivalMotion =
      isEntryMotion ||
      vnFrames.some(fr => fr.classId === 'escape-51.1-1' || fr.classId.startsWith('reach-51.8'))
    const isInchoativeState =
      vnFrames.some(
        fr =>
          fr.classId.startsWith('become-109.1') ||
          fr.classId.startsWith('turn-26.6') ||
          (fr.predicates.includes('has_state') && (fr.roles.includes('result') || fr.roles.includes('patient')))
      ) ||
      (vnPreds.has('has_state') && vnRoles.has('result'))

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
      isResidenceOrLocation,
      isCostOrAsset,
      isEpistemicOrBelief,
      isConsumptionOrDining,
      isDepartureMotion,
      isEntryMotion,
      isArrivalMotion,
      isInchoativeState,
      vnFrames: Object.freeze(vnFrames),
      vnEffects: Object.freeze([...vnEffects]),
      vnPreds: Object.freeze([...vnPreds]),
      vnRoles: Object.freeze([...vnRoles]),
      vnPreps: Object.freeze([...vnPreps])
    })
    if (transientFailures === failBefore) verbProfileCache.set(clean, profile)
    return profile
  }

  // 5b. Dynamic Adjective Comparative & Physical Scale Orientation via `k.words.*.adjective.*` SOPLang wires
  let scalePolesPromise = null
  const scalePoleMap = new Map() // scale -> { up: Set<string>, down: Set<string> }
  const pricePoleMap = new Map() // word -> 'cheap' | 'moderate' | 'expensive'

  async function ensureScaleAndPricePoles() {
    if (scalePolesPromise) return scalePolesPromise
    const failBefore = transientFailures
    scalePolesPromise = (async () => {
      for (const [scale, ids] of Object.entries(SCALE_POSITIVE_POLE_IDS)) {
        const up = new Set()
        const down = new Set()
        for (const id of ids) {
          const seed = lemmaFromWireId(id)
          if (!seed) continue
          up.add(seed)
          const senses = await lookupWordNetSenses(seed, {pos: 'adjective'})
          const exactSense = senses.find(s => s.id === id) ?? senses[0] ?? null
          const targetSenses = exactSense ? [exactSense] : []
          for (const s of targetSenses) {
            for (const oppKey of ['opposite', 'near_opposite']) {
              for (const opp of Array.isArray(s.fields?.[oppKey]) ? s.fields[oppKey] : s.fields?.[oppKey] ? [s.fields[oppKey]] : []) {
                const no = normalizeTerm(opp)
                if (no && no !== seed) {
                  down.add(no)
                  registerComparativeOpposite(seed, no)
                }
              }
            }
          }
          for (const csAnt of cs.antonymsOf?.(seed) ?? []) {
            const na = normalizeTerm(csAnt)
            if (na && na !== seed) {
              down.add(na)
              registerComparativeOpposite(seed, na)
            }
          }
        }
        scalePoleMap.set(scale, {up, down})
      }

      for (const [tier, id] of Object.entries(PRICE_POLE_IDS)) {
        const seed = lemmaFromWireId(id)
        if (!seed) continue
        pricePoleMap.set(seed, tier)
        const senses = await lookupWordNetSenses(seed, {pos: 'adjective'})
        for (const s of senses.slice(0, 3)) {
          for (const syn of Array.isArray(s.fields?.synonym) ? s.fields.synonym : s.fields?.synonym ? [s.fields.synonym] : []) {
            const ns = normalizeTerm(syn)
            if (ns && !pricePoleMap.has(ns)) pricePoleMap.set(ns, tier)
          }
        }
      }
      // Also include direct adjective opposites of `expensive` -> `cheap` and `cheap` -> `expensive`
      for (const [baseWord, invTier] of [['expensive', 'cheap'], ['cheap', 'expensive']]) {
        const senses = await lookupWordNetSenses(baseWord, {pos: 'adjective'})
        for (const s of senses.slice(0, 3)) {
          for (const opp of Array.isArray(s.fields?.opposite) ? s.fields.opposite : s.fields?.opposite ? [s.fields.opposite] : []) {
            const no = normalizeTerm(opp)
            if (no && !pricePoleMap.has(no)) pricePoleMap.set(no, invTier)
          }
        }
        for (const csAnt of cs.antonymsOf?.(baseWord) ?? []) {
          const na = normalizeTerm(csAnt)
          if (na && !pricePoleMap.has(na)) pricePoleMap.set(na, invTier)
        }
      }
      if (transientFailures !== failBefore) scalePolesPromise = null
    })()
    return scalePolesPromise
  }

  async function warmComparativeTerm(rawWord) {
    const clean = normalizeTerm(rawWord)
    if (!clean) return null
    await ensureScaleAndPricePoles()
    const cands = extractComparativeCandidates(clean)
    for (const c of cands) {
      const adjSenses = await lookupWordNetSenses(c, {pos: 'adjective'})
      if (adjSenses.length > 0) registerVerifiedAdjectiveBase(c)
      for (const s of adjSenses.slice(0, 4)) {
        for (const oppKey of ['opposite', 'near_opposite']) {
          for (const opp of Array.isArray(s.fields?.[oppKey]) ? s.fields[oppKey] : s.fields?.[oppKey] ? [s.fields[oppKey]] : []) {
            const no = normalizeTerm(opp)
            if (no && no !== c) registerComparativeOpposite(c, no)
          }
        }
      }
      // Also harvest `opposite` / `near_opposite` from synonym-matched adjective records in `knowledge.language`
      // (e.g. `hard` -> `k.words.difficult.adjective.1` `{ synonym: 'hard', opposite: 'easy' }` unifies `harder` <-> `easier`!).
      const langFound = await find(c, 'knowledge.language')
      if (langFound?.status === 'found' && Array.isArray(langFound.records)) {
        let synChecked = 0
        for (const r of langFound.records) {
          const pos = normalizeTerm(r.fields?.pos)
          if (pos !== 'adj' && pos !== 'adjective') continue
          const rWord = normalizeTerm(r.fields?.word)
          const syns = (Array.isArray(r.fields?.synonym) ? r.fields.synonym : r.fields?.synonym ? [r.fields.synonym] : [])
            .map(normalizeTerm)
            .filter(Boolean)
          if (rWord !== c && !syns.includes(c)) continue
          registerVerifiedAdjectiveBase(c)
          for (const oppKey of ['opposite', 'near_opposite']) {
            for (const opp of Array.isArray(r.fields?.[oppKey]) ? r.fields[oppKey] : r.fields?.[oppKey] ? [r.fields[oppKey]] : []) {
              const no = normalizeTerm(opp)
              if (no && no !== c) registerComparativeOpposite(c, no)
            }
          }
          if (++synChecked >= 8) break
        }
      }
      for (const csAnt of cs.antonymsOf?.(c) ?? []) {
        const na = normalizeTerm(csAnt)
        if (na && na !== c) registerComparativeOpposite(c, na)
      }
    }
    return lookupComparativeAxis(rawWord)
  }

  async function resolveScaleComparative(rawWord) {
    const k = normalizeTerm(rawWord)
    if (!k) return null
    const closedHit = comparativeOf(k)
    if (closedHit) return closedHit
    const morph = extractComparativeMorph(k)
    if (!morph) return null
    await warmComparativeTerm(k)

    let way = null
    const scales = []
    for (const [scale, poles] of scalePoleMap.entries()) {
      const isUp = morph.baseCandidates.some(b => poles.up.has(b))
      const isDown = morph.baseCandidates.some(b => poles.down.has(b))
      if (isUp) {
        if (!way) way = 'up'
        scales.push(scale)
      } else if (isDown) {
        if (!way) way = 'down'
        scales.push(scale)
      }
    }
    if (way && scales.length) {
      return {
        label: k,
        way,
        scales: [...new Set(scales)],
        ...(morph.superlative ? {superlative: true} : {})
      }
    }
    return null
  }

  async function classifyPriceTier(rawWord) {
    const clean = normalizeTerm(rawWord)
    if (!clean || grammar.CLOSED_CLASS_WORDS.has(clean)) return null
    await ensureScaleAndPricePoles()
    for (const cand of [clean, ...extractComparativeCandidates(clean)]) {
      if (pricePoleMap.has(cand)) return pricePoleMap.get(cand)
    }
    return null
  }

  // 6. Relational Noun Concept Mapping (`kb.relationConceptOf`) via `KB_FIELD_MAP` + `knowledge.language`
  async function relationConceptOf(rawTerm) {
    const clean = normalizeTerm(rawTerm)
    if (!clean || grammar.CLOSED_CLASS_WORDS.has(clean)) return null
    if (relationConceptCache.has(clean)) return relationConceptCache.get(clean)
    const failBefore = transientFailures

    const compute = async () => {
      const forms = [...new Set([clean, ...termForms(clean, lemmatiseWord)].map(normalizeTerm).filter(Boolean))]
      for (const [fieldId, keys] of Object.entries(KB_FIELD_MAP)) {
        if (fieldId === 'kb.other' || fieldId === 'kb.antonym') continue
        if (forms.some(f => keys.includes(f))) {
          const concept = fieldId.slice(3)
          return Object.freeze({concept, kbField: fieldId, rel: keys[0]})
        }
      }

      const senses = await lookupWordNetSenses(clean)
      for (const s of senses.slice(0, 5)) {
        const w = normalizeTerm(s.fields?.word)
        const syns = (Array.isArray(s.fields?.synonym) ? s.fields.synonym : s.fields?.synonym ? [s.fields.synonym] : []).map(normalizeTerm)
        const parents = [
          ...(Array.isArray(s.fields?.is_a) ? s.fields.is_a : s.fields?.is_a ? [s.fields.is_a] : []),
          ...(Array.isArray(s.fields?.kind_of) ? s.fields.kind_of : s.fields?.kind_of ? [s.fields.kind_of] : [])
        ].map(normalizeTerm)
        const relatedPool = new Set([w, ...syns, ...parents])
        for (const [concept, spec] of Object.entries(RELATION_CONCEPT_SENSE_IDS)) {
          if (spec.ids.includes(s.id) || (s.fields?.pos === 'noun' && spec.ids.some(id => relatedPool.has(lemmaFromWireId(id))))) {
            return Object.freeze({concept, kbField: spec.kbField || 'kb.other', rel: spec.rel})
          }
        }
        if (s.fields?.pos === 'noun') {
          for (const [fieldId, keys] of Object.entries(KB_FIELD_MAP)) {
            if (fieldId === 'kb.other' || fieldId === 'kb.antonym') continue
            if (keys.some(k => relatedPool.has(k))) {
              return Object.freeze({concept: fieldId.slice(3), kbField: fieldId, rel: keys[0]})
            }
          }
        }
      }
      return null
    }

    const ans = await compute()
    if (transientFailures === failBefore) relationConceptCache.set(clean, ans)
    return ans
  }

  // Graph objective & arithmetic query concept resolution grounded strictly in WordNet 3.1 sense IDs
  // after stripping matched graph node names (`Astra §4`).
  async function resolveGraphObjective({
    lemmas = [],
    nodeNames = [],
    hasWhOrHowMany = false,
    hasHowMany = false,
    hasSingleEndpoint = false,
    hasMotionVerb = false
  } = {}) {
    const excluded = new Set()
    for (const nm of nodeNames ?? []) {
      const rawStr = String(nm ?? '').trim()
      const cleanNm = normalizeTerm(rawStr)
      if (!cleanNm) continue
      // Only exclude proper/single-word node names (e.g. a node named `"Cost"` or `"Path"`, `Astra §4`),
      // never measure+digit phrases like `"weight 3"`!
      if (/\d/.test(rawStr) && !parseEntityDesignator(rawStr)) continue
      excluded.add(cleanNm)
      if (!/\d/.test(rawStr)) {
        for (const tok of cleanNm.split(/\s+/)) {
          if (tok) {
            excluded.add(tok)
            for (const lf of lemmatiseWord(tok)) {
              const nlf = normalizeTerm(lf)
              if (nlf) excluded.add(nlf)
            }
          }
        }
      }
    }
    const matchedGroups = new Set()
    for (const rawLem of lemmas ?? []) {
      const lem = normalizeTerm(rawLem)
      if (!lem || grammar.CLOSED_CLASS_WORDS.has(lem) || excluded.has(lem)) continue
      const senses = await lookupWordNetSenses(lem)
      const senseIds = new Set(senses.map(s => s.id))
      for (const [group, ids] of Object.entries(GRAPH_OBJECTIVE_SENSE_IDS)) {
        if (ids.some(id => senseIds.has(id))) matchedGroups.add(group)
      }
    }
    if (hasSingleEndpoint && (hasWhOrHowMany || matchedGroups.has('neighbor_degree'))) {
      return {objective: 'neighbor_degree', explicitStepsUnit: false}
    }
    if (hasWhOrHowMany) {
      const objective = matchedGroups.has('min_weight')
        ? 'min_weight'
        : hasHowMany || matchedGroups.has('step_unit')
          ? 'min_hops'
          : 'shortest_path'
      const explicitStepsUnit =
        objective === 'min_hops' && matchedGroups.has('step_unit') && !matchedGroups.has('reachable_path')
      return {objective, explicitStepsUnit}
    }
    if (matchedGroups.has('direct_edge')) {
      return {objective: 'direct_edge', explicitStepsUnit: false}
    }
    if (hasMotionVerb || matchedGroups.has('reachable_path')) {
      return {objective: 'reachable_path', explicitStepsUnit: false}
    }
    return {objective: '', explicitStepsUnit: false}
  }

  async function arithmeticQueryConceptsOf(lemmas = []) {
    const matched = new Set()
    let sawPolysemousRemainderWord = false
    let sawNonRemainderDifference = false
    for (const rawLem of lemmas ?? []) {
      const lem = normalizeTerm(rawLem)
      if (!lem) continue
      const senses = await lookupWordNetSenses(lem)
      const senseIds = new Set(senses.map(s => s.id))
      const hasMod = ARITHMETIC_QUERY_SENSE_IDS.modulo.some(id => senseIds.has(id))
      const hasDiff = ARITHMETIC_QUERY_SENSE_IDS.difference.some(id => senseIds.has(id))
      if (hasMod && hasDiff && senses[0]?.id === 'k.words.remainder.noun.1') {
        sawPolysemousRemainderWord = true
      } else if (hasDiff) {
        sawNonRemainderDifference = true
      }
      for (const [group, ids] of Object.entries(ARITHMETIC_QUERY_SENSE_IDS)) {
        if (ids.some(id => senseIds.has(id))) matched.add(group)
      }
    }
    // Astra §5: Distinguish division modulo ("remainder when 17 is divided by 5") from subtraction `difference`
    // and leftover `remainder`: when polysemous `"remainder"` appears in a division query (`matched.has('division')`),
    // classify it as `'modulo'` (removing spurious `'difference'`); when `"remainder"` appears without division or
    // explicit subtraction (`minus`/`difference`), classify it as leftover `'remainder'` rather than `'difference'`.
    if (sawPolysemousRemainderWord) {
      if (matched.has('division')) {
        matched.add('modulo')
        if (!sawNonRemainderDifference) matched.delete('difference')
      } else {
        matched.delete('modulo')
        matched.add('remainder')
        if (!sawNonRemainderDifference) matched.delete('difference')
      }
    } else if (!matched.has('division')) {
      matched.delete('modulo')
    }
    return matched
  }

  async function bookingSubslotConceptsOf(lemmas = []) {
    const matched = new Set()
    for (const rawLem of lemmas ?? []) {
      const lem = normalizeTerm(rawLem)
      if (!lem) continue
      const senses = await lookupWordNetSenses(lem)
      const senseIds = new Set(senses.map(s => s.id))
      for (const [group, ids] of Object.entries(BOOKING_SUBSLOT_SENSE_IDS)) {
        if (ids.some(id => senseIds.has(id))) matched.add(group)
      }
    }
    return matched
  }

  async function isMeasureAttributeTerm(rawTerm) {
    const clean = normalizeTerm(rawTerm)
    if (!clean) return false
    if (lookupUnit(clean)) return true
    const senses = await lookupWordNetSenses(clean, {pos: 'noun'})
    return senses.slice(0, 3).some(s => ['noun.attribute', 'noun.quantity', 'noun.possession'].includes(s.fields?.supersense))
  }

  async function isGenericTopNoun(rawTerm) {
    const clean = normalizeTerm(rawTerm)
    if (!clean) return false
    if (grammar.INDEFINITES.has(clean) || grammar.SHELL_HEADS.has(clean)) return true
    if (genericTopCache.has(clean)) return genericTopCache.get(clean)
    const failBefore = transientFailures
    const senses = await lookupWordNetSenses(clean, {pos: 'noun'})
    const isTop =
      clean === 'people' ||
      (senses.length > 0 && senses[0].fields?.supersense === 'noun.Tops')
    if (transientFailures === failBefore) genericTopCache.set(clean, isTop)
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
    const failBefore = transientFailures
    const senses = await lookupWordNetSenses(clean, {pos: 'noun'})
    const ans =
      senses.length > 0 &&
      META_OR_RELATIONAL_SUPERSENSES.includes(senses[0].fields?.supersense || '')
    if (transientFailures === failBefore) metaNounCache.set(clean, ans)
    return ans
  }

  function getFieldFromBatch(batchResult, fieldId, direction = 'direction.out', opts = {}) {
    if (!batchResult || batchResult.status === 'pending') {
      return {status: 'pending', field: fieldId, values: [], citations: [], body: ''}
    }
    if (batchResult.status !== 'found' || !batchResult.records?.length) {
      return {status: 'miss', field: fieldId, values: [], citations: [], body: ''}
    }

    const normField = fieldId.startsWith('kb.') ? fieldId : 'kb.' + fieldId
    const queryTerm = batchResult.query ?? batchResult.matched ?? ''
    const explicitSchemaKeys = Array.isArray(opts?.candidateKeys) && opts.candidateKeys.length > 0
      ? opts.candidateKeys.map(String).filter(Boolean)
      : null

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

    let candidateKeys = explicitSchemaKeys ?? KB_FIELD_MAP[normField] ?? [normField.slice(3)]
    const normQuery = normalizeTerm(queryTerm) || normalizeTerm(batchResult.matched ?? '')
    let activeRecords = batchResult.records

    // 1. In `knowledge.language`, restrict `k.words.sense` field extraction (`kb.antonym` / `kb.other`) to senses of the queried word itself
    //    so reverse-indexed antonym records (`stingy -> opposite: generous`) never echo `generous` as its own opposite!
    if (normQuery && activeRecords.some(r => r.type === 'k.words.sense')) {
      const qFormSet = new Set([normQuery, ...termForms(normQuery, lemmatiseWord).map(normalizeTerm)].filter(Boolean))
      const ownSenses = activeRecords.filter(
        r =>
          r.type === 'k.words.sense' &&
          (qFormSet.has(normalizeTerm(r.fields?.word)) ||
            (Array.isArray(r.fields?.synonym) && r.fields.synonym.some(s => qFormSet.has(normalizeTerm(s)))) ||
            qFormSet.has(normalizeTerm(r.fields?.synonym)))
      )
      if (ownSenses.length > 0) {
        activeRecords = [
          ...ownSenses.sort((a, b) => Number(a.fields?.n ?? 99) - Number(b.fields?.n ?? 99)),
          ...activeRecords.filter(r => r.type !== 'k.words.sense')
        ]
      }
    }

    // 2. Sovereign Country Preference in `knowledge.places` (`Opus §2.3`):
    //    - Exclude sub-places whose own `name` is not `queryTerm` (e.g., Diekirch & Grevenmacher inside `country: Luxembourg`) when exact-name records exist.
    //    - When multiple place records share a sovereign country's name (e.g., `"Luxembourg"` country vs `"Luxembourg"` city),
    //      prefer sovereign country records on country-level fields (`kb.population`, `kb.capital`, `kb.currency`, `kb.continent`).
    if (direction !== 'direction.in' && normQuery) {
      const isEncyclopediaPlace = r =>
        r.type === 'k.encyclopedia.entity' &&
        (batchResult.source === 'knowledge.places' ||
          Boolean(r.fields?.country || r.fields?.capital || r.fields?.continent || r.fields?.population))
      const isPlaceRec = r =>
        Boolean(
          r.type?.startsWith('k.geo.') ||
            r.type?.startsWith('k.city-records.') ||
            r.type === 'k.places.entry' ||
            isEncyclopediaPlace(r)
        )
      if (activeRecords.some(isPlaceRec)) {
        const exactNamePlaces = activeRecords.filter(r => {
          if (!isPlaceRec(r)) return true
          const nm = normalizeTerm(r.fields?.name || r.fields?.subject)
          const formal = normalizeTerm(r.fields?.formal)
          return nm === normQuery || formal === normQuery
        })
        if (exactNamePlaces.some(isPlaceRec)) {
          activeRecords = exactNamePlaces
        }
        if (['kb.population', 'kb.capital', 'kb.currency', 'kb.continent', 'kb.country'].includes(normField)) {
          // Strict sovereign-country guard (Opus Review 18 §2.1):
          // Only authoritative `k.geo.country` / `k.city-records.country` (or `independent === 'true'`) with exact name match
          // qualify as a sovereign country. Never let `k.encyclopedia.entity` (e.g. Berlin as state) masquerade as one!
          const isAuthoritativeCountryRecord = r =>
            r.type === 'k.geo.country' ||
            r.type === 'k.city-records.country' ||
            r.fields?.independent === 'true'
          let countryRecs = activeRecords.filter(isAuthoritativeCountryRecord)
          if (countryRecs.length > 0) {
            if (normField === 'kb.country') {
              const sovRec = countryRecs.find(r => r.fields?.continent || r.fields?.region || r.fields?.formal) || countryRecs[0]
              const sovName = String(sovRec?.fields?.name || queryTerm || '').trim()
              const sovCont = String(sovRec?.fields?.continent || sovRec?.fields?.region || '').trim()
              const sovCitations = new Set()
              for (const cr of countryRecs) {
                for (const srcItem of Array.isArray(cr.source) ? cr.source : cr.source ? [cr.source] : []) {
                  if (srcItem) sovCitations.add(String(srcItem))
                }
              }
              // Dual reading for multi-city countries whose capital shares the country's name (e.g. Luxembourg, Djibouti — Opus §2.1)
              const hasExactCityRec = (batchResult.records ?? []).some(
                r =>
                  (r.type === 'k.geo.city' || r.type === 'k.city-records.city') &&
                  normalizeTerm(r.fields?.name) === normQuery &&
                  normalizeTerm(r.fields?.country) === normQuery
              )
              const hasOtherCityInCountry = (batchResult.records ?? []).some(
                r =>
                  (r.type === 'k.geo.city' || r.type === 'k.city-records.city') &&
                  normalizeTerm(r.fields?.country) === normQuery &&
                  normalizeTerm(r.fields?.name) &&
                  normalizeTerm(r.fields?.name) !== normQuery
              )
              const dualCityClause =
                hasExactCityRec && hasOtherCityInCountry
                  ? `; the city of ${sovName} is its capital.`
                  : '.'
              return {
                status: 'found',
                field: normField,
                subject: queryTerm,
                isSovereignCountry: true,
                ...(hasExactCityRec && hasOtherCityInCountry ? {dualReadingCityCapital: true} : {}),
                values: [sovName],
                citations: [...sovCitations],
                body: sovCont ? `${sovName} is a sovereign country in ${sovCont}${dualCityClause}` : `${sovName} is a sovereign country${dualCityClause}`
              }
            }
            activeRecords = countryRecs
            if (normField === 'kb.population' && countryRecs.some(r => r.fields?.population !== undefined && r.fields?.population !== '')) {
              activeRecords = countryRecs.filter(r => r.fields?.population !== undefined && r.fields?.population !== '')
              candidateKeys = ['population']
            }
          }
        }
        // Deduplicate cross-source duplicate city records (`k.geo.city` vs `k.city-records.city` vs `k.encyclopedia.entity`)
        // for the SAME physical city (same normalized `(name, country)` and non-conflicting coordinates within 0.5°, e.g. Nairobi in Kenya — `Opus §1`),
        // while keeping genuinely distinct same-named cities (different countries or distant coordinates) separate!
        const isTypedCityRecord = r => r.type === 'k.geo.city' || r.type === 'k.city-records.city'
        const isCityOrEncPlace = r => isTypedCityRecord(r) || isEncyclopediaPlace(r)
        if (activeRecords.filter(isCityOrEncPlace).length > 1) {
          const dedupedCities = []
          const seenCityReps = []
          for (const rec of activeRecords) {
            if (!isTypedCityRecord(rec)) {
              dedupedCities.push(rec)
              continue
            }
            const nm = normalizeTerm(rec.fields?.name || queryTerm)
            const ctry = normalizeTerm(rec.fields?.country || '')
            const lat = Number(rec.fields?.lat ?? rec.fields?.latitude_source)
            const lon = Number(rec.fields?.lon ?? rec.fields?.longitude_source)
            const hasCoords = Number.isFinite(lat) && Number.isFinite(lon)
            const existingRep = seenCityReps.find(rep => {
              if (rep.nm !== nm || !ctry || rep.ctry !== ctry) return false
              if (hasCoords && rep.hasCoords) {
                return Math.abs(rep.lat - lat) <= 0.5 && Math.abs(rep.lon - lon) <= 0.5
              }
              return true
            })
            if (existingRep) {
              if (normField === 'kb.population' && (existingRep.rec.fields?.population === undefined || existingRep.rec.fields?.population === '') && rec.fields?.population !== undefined) {
                dedupedCities[existingRep.idx] = rec
                existingRep.rec = rec
              }
              continue
            }
            seenCityReps.push({nm, ctry, lat, lon, hasCoords, rec, idx: dedupedCities.length})
            dedupedCities.push(rec)
          }
          // If typed geo records resolve `normQuery` to a single unambiguous physical city, collapse cross-source `k.encyclopedia.entity` mirrors of that same city
          if (seenCityReps.length === 1) {
            const singleCity = seenCityReps[0]
            activeRecords = dedupedCities.filter(rec => {
              if (!isEncyclopediaPlace(rec)) return true
              const nm = normalizeTerm(rec.fields?.name || queryTerm)
              const ctry = normalizeTerm(rec.fields?.country || '')
              if (nm === singleCity.nm && (!ctry || ctry === singleCity.ctry)) return false
              return true
            })
          } else {
            activeRecords = dedupedCities
          }
        }
      }
    }

    // Cycle member lookup on `kb.next` when `cycleMap` is loaded (`"The day following Sunday is?"` -> `Monday`)
    if (normField === 'kb.next' && normQuery && cycleMap.size > 0) {
      for (const [, cyc] of cycleMap.entries()) {
        const singQ = singularCycleToken(normQuery)
        const idx = cyc.lowerMembers.indexOf(normQuery) >= 0 ? cyc.lowerMembers.indexOf(normQuery) : cyc.lowerMembers.indexOf(singQ)
        if (idx >= 0) {
          const step = direction === 'direction.in' ? -1 : 1
          const nextMember = cyc.members[(idx + step + cyc.members.length) % cyc.members.length]
          return {
            status: 'found',
            field: 'kb.next',
            subject: queryTerm,
            values: [nextMember],
            citations: [cyc.source || 'k.time.cycle'],
            body: step > 0 ? `${nextMember} comes after ${queryTerm}.` : `${nextMember} comes before ${queryTerm}.`
          }
        }
      }
    }

    const values = []
    const holders = []
    const citations = new Set()

    for (const rec of activeRecords) {
      const f = rec.fields ?? {}
      const recVals = []
      for (const k of candidateKeys) {
        if (f[k] !== undefined && f[k] !== '' && f[k] !== null) {
          const arr = Array.isArray(f[k]) ? f[k] : [f[k]]
          for (const v of arr) {
            const sv = String(v).trim()
            if (normField === 'kb.antonym' && normalizeTerm(sv) === normQuery) continue
            if (sv && !values.includes(sv)) values.push(sv)
            if (sv && !recVals.includes(sv)) recVals.push(sv)
          }
          if (recVals.length && rec.source) {
            for (const srcItem of Array.isArray(rec.source) ? rec.source : [rec.source]) {
              if (srcItem) citations.add(String(srcItem))
            }
          }
        }
      }
      if (f.rel && f.object && (f.polarity === undefined || Number(f.polarity) > 0)) {
        if (candidateKeys.includes(f.rel) || (normField === 'kb.habitat' && f.rel === 'at_loc')) {
          const sv = String(f.object).trim()
          if (sv && !values.includes(sv)) values.push(sv)
          if (sv && !recVals.includes(sv)) recVals.push(sv)
          if (rec.source) citations.add(String(rec.source))
        }
      }
      if (recVals.length > 0 && rec.id && !holders.some(h => h.id === rec.id)) {
        const periodOrCtx = String(f.birth_year || f.period || f.country || f.birthplace || '').trim()
        holders.push({
          id: rec.id,
          name: String(f.name || f.word || queryTerm || '').trim(),
          values: recVals,
          ...(periodOrCtx ? {qualifier: periodOrCtx} : {}),
          source: Array.isArray(rec.source) ? rec.source[0] || '' : rec.source || ''
        })
      }
    }

    // Fallback to `near_opposite` on `kb.antonym` if no direct `opposite` / `antonym` exists
    if (!values.length && normField === 'kb.antonym') {
      for (const rec of activeRecords) {
        const near = rec.fields?.near_opposite
        for (const v of Array.isArray(near) ? near : near ? [near] : []) {
          const sv = String(v).trim()
          if (sv && normalizeTerm(sv) !== normQuery && !values.includes(sv)) values.push(sv)
        }
        if (values.length && rec.source) citations.add(String(rec.source))
      }
    }

    if (!values.length) {
      return {status: 'miss', field: normField, values: [], citations: [], body: ''}
    }

    const isMultiEntityHolder =
      holders.length > 1 &&
      new Set(holders.map(h => `${h.values[0]}|${h.qualifier || ''}`)).size > 1
    const subj = queryTerm ? queryTerm[0].toUpperCase() + queryTerm.slice(1) : 'It'
    const articleSubj = formatSubjectWithArticle(queryTerm, {cs, looksPluralFn: looksPlural, isMassFn})
    const joined =
      values.length === 1
        ? values[0]
        : values.length === 2
          ? `${values[0]} and ${values[1]}`
          : `${values.slice(0, -1).join(', ')} and ${values.at(-1)}`
    let body = joined.endsWith('.') ? `${subj}: ${joined}` : `${subj}: ${joined}.`
    if (isMultiEntityHolder && (normField === 'kb.other' || normField === 'kb.population' || normField === 'kb.country')) {
      const desc = [...new Set(holders.map(h => {
        const v0 = normField === 'kb.population' && Number.isFinite(Number(h.values[0]))
          ? Number(h.values[0]).toLocaleString('en-US')
          : h.values.slice(0, 2).join(', ')
        return h.qualifier && !v0.includes(h.qualifier) ? `${v0} (${h.qualifier})` : v0
      }))]
      body = `Multiple records match ${subj}: ${desc.join('; ')}.`
    } else if (normField === 'kb.capital') body = `The capital of ${subj} is ${joined}.`
    else if (normField === 'kb.country') body = `${subj} is in ${joined}.`
    else if (normField === 'kb.continent') body = `${subj} is in ${joined}.`
    else if (normField === 'kb.antonym') body = `The opposite of ${queryTerm.toLowerCase()} is ${joined}.`
    else if (normField === 'kb.population') body = `The population of ${subj} is ${Number(values[0]).toLocaleString('en-US')}.`
    else if (normField === 'kb.habitat') body = `${articleSubj} ${looksPlural(queryTerm) ? 'live' : 'lives'} in ${joined}.`
    else if (normField === 'kb.eats') body = `${articleSubj} ${looksPlural(queryTerm) ? 'eat' : 'eats'} ${joined}.`
    else if (normField === 'kb.legs') {
      const legWord = String(joined).trim() === '1' ? 'leg' : 'legs'
      body = `${articleSubj} ${looksPlural(queryTerm) ? 'have' : 'has'} ${joined} ${legWord}.`
    } else if (normField === 'kb.sound') body = `${articleSubj} ${looksPlural(queryTerm) ? 'make' : 'makes'} a ${joined} sound.`
    else if (normField === 'kb.baby') body = `A young ${queryTerm.toLowerCase()} is called ${withIndefiniteArticle(joined, {cs, isMassFn})}.`
    else if (explicitSchemaKeys?.length) {
      const slotLabel = explicitSchemaKeys[0].replace(/_/g, ' ')
      if (isMultiEntityHolder) {
        const desc = [...new Set(holders.map(h => {
          const v0 = h.values.slice(0, 2).join(', ')
          return h.qualifier && !v0.includes(h.qualifier) ? `${v0} (${h.qualifier})` : v0
        }))]
        body = `Multiple records match ${subj} (${slotLabel}): ${desc.join('; ')}.`
      } else {
        body = `The ${slotLabel} of ${subj} is ${joined}.`
      }
    }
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
      ...(isMultiEntityHolder ? {multiHolder: true, holders} : {}),
      ...(quantity ? {quantity} : {}),
      citations: [...citations],
      body
    }
  }

  function singularUnitOfCountNoun(countNoun) {
    const clean = normalizeTerm(countNoun)
    if (!clean) return ''
    if (Object.hasOwn(IRREGULAR_EN_FORMS, clean)) {
      const hitPl = IRREGULAR_EN_FORMS[clean].find(([, kind]) => kind === 'plural')
      if (hitPl?.[0]) return hitPl[0]
    }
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
  // strictly via `knowledgeBase` SOPLang wires (cycles, WordNet hypernyms/supersenses, VerbNet/procedures profiles, currencies, units).
  // ZERO hardcoded open-class verb/noun lists!
  async function classifyValueSemantics(
    rawValue,
    {marker = '', verbLemma = '', trailingModifier = '', subjectHead = '', chunkKind = ''} = {}
  ) {
    const raw = String(rawValue ?? '').trim()
    if (!raw) return {category: 'unknown', field: null}
    const cKey = `${valueSemCacheKey(raw, {marker, verbLemma, trailingModifier, subjectHead})}|${chunkKind}`
    if (valueSemCache.has(cKey)) return valueSemCache.get(cKey)
    const failBefore = transientFailures

    const rememberSem = res => {
      if (transientFailures === failBefore) {
        valueSemCache.set(cKey, res)
        const bareKey = valueSemCacheKey(raw, {})
        if (!valueSemCache.has(bareKey)) valueSemCache.set(bareKey, res)
      }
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
    const isCopulaBe = vForms.includes('be')
    const vProf = rawVLow && !isCopulaBe ? await verbSemanticProfile(rawVLow) : null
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

    // 3. Age ("7 years old", "<N> years" + trailing modifier "old", or "age is <N>", or VerbNet change-of-state + bare age)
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
    if (attrFieldFromSubj === 'age' || (vForms.includes('turn') && !mLow)) {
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
      (vProf?.polarityDelta === -1 || vProf?.isCostOrAsset || attrFieldFromSubj === 'money')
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
    // Note: "paddled for 40 minutes" is `duration` (never `stay`), whereas `unit === 'night'` or residence/lodging verb (`vProf.isResidenceOrLocation && !isScheduleOrMotion`) is `stay`!
    if (qty?.scale === 'duration') {
      const field = qty.unit === 'night' || (vForms.includes('stay')) ? 'stay' : 'duration'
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
      if (
        !qty.unit &&
        unitOut &&
        !(await isKindOf(unitOut, 'person_or_group')) &&
        (!vProf || vProf.isPossessionOrKeeping || isCopulaBe) &&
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

    if (parseFractionPhrase(rawValue) || parseFractionPhrase(stripped)) {
      return rememberSem({category: 'other', field: null, unit: '', compatibleFields: [], normalizedValue: stripped})
    }

    // 7. Occupation / work ("baker", "an architect", "civil engineer", "works as a <NP>", "... for a living")
    // Chunk-role homograph guard: interjection/adjective `modifier` chunks (like `"Okay great."`) are NEVER occupations!
    const isNonNominalModifier = Boolean(chunkKind && chunkKind !== 'nominal')
    const headWord = parts.at(-1) || low
    const hasLivelihoodCtx = await hasLivelihoodModifier(trailingModifier)
    if (
      attrFieldFromSubj === 'work' ||
      hasLivelihoodCtx ||
      (!isNonNominalModifier &&
        ((mLow === 'as' && Boolean(rawVLow) && !isCopulaBe) ||
          (await isKindOf(low, 'occupation')) ||
          (parts.length <= 3 && !grammar.CLOSED_CLASS_WORDS.has(headWord) && (await isKindOf(headWord, 'occupation')))))
    ) {
      return rememberSem({category: 'work', field: 'work', unit: '', compatibleFields: ['work'], normalizedValue: stripped})
    }

    // 8. Pet ("beagle", "golden retriever", "We have a puppy", "My dog is a beagle")
    const subjIsAnimal = sHeadLow && !Object.hasOwn(PERSONAL_ATTRIBUTE_NOUNS, sHeadLow) && (await isKindOf(sHeadLow, 'animal'))
    if (
      attrFieldFromSubj === 'pet' ||
      (!isNonNominalModifier && !mLow && (isCopulaBe || !rawVLow) && subjIsAnimal) ||
      (!isNonNominalModifier &&
        !mLow &&
        (vProf?.isPossessionOrKeeping || isCopulaBe) &&
        ((await isKindOf(low, 'animal')) || (parts.length <= 3 && (await isKindOf(headWord, 'animal')))))
    ) {
      return rememberSem({category: 'pet', field: 'pet', unit: '', compatibleFields: ['pet'], normalizedValue: stripped})
    }

    // 8b. Vehicle ("I drive a mercedes", "My car is a Volvo")
    const subjIsVehicle = sHeadLow && (await isKindOf(sHeadLow, 'vehicle'))
    if (
      (!isNonNominalModifier && !mLow && (isCopulaBe || !rawVLow) && subjIsVehicle) ||
      (!isNonNominalModifier &&
        !mLow &&
        (vProf?.impliesVehicleObject ||
          ((vProf?.isPossessionOrKeeping || isCopulaBe || !rawVLow) &&
            ((await isKindOf(low, 'vehicle')) || (parts.length <= 3 && (await isKindOf(headWord, 'vehicle')))))))
    ) {
      return rememberSem({category: 'vehicle', field: 'vehicle', unit: '', compatibleFields: ['vehicle'], normalizedValue: stripped})
    }

    // 9. Place / location ("Ghent", "Turku", "Passau", "level B2", "floor 3", "platform 6", "room 204")
    if (
      attrFieldFromSubj === 'city' ||
      attrFieldFromSubj === 'location' ||
      (!isNonNominalModifier && isEntityDesignator(stripped) && (!mLow || ['on', 'at', 'in', 'from', 'to'].includes(mLow))) ||
      (!isNonNominalModifier && (await isKindOf(stripped, 'place'))) ||
      (!isNonNominalModifier &&
        (mLow === 'in' || mLow === 'at' || mLow === 'from' || vProf?.isResidenceOrLocation) &&
        /^[A-Z][\p{L}'-]+(?:\s+[A-Z][\p{L}'-]+)*$/u.test(stripped) &&
        !(await isCycleMember(low)))
    ) {
      const field = vProf?.isResidenceOrLocation || attrFieldFromSubj === 'city' ? 'city' : 'location'
      return rememberSem({category: 'place', field, unit: '', compatibleFields: ['place', 'location', 'city'], normalizedValue: stripped})
    }

    // 10. Hobby vs Preference ("My hobby is cycling", "enjoys beekeeping", "plays water polo", "I prefer green tea")
    const isActivityOrInstrument =
      !isNonNominalModifier &&
      ((await isKindOf(low, 'activity_or_sport')) || (await isKindOf(low, 'musical_instrument')))
    if (
      attrFieldFromSubj === 'hobby' ||
      (!mLow && isActivityOrInstrument && (Boolean(rawVLow) && !isCopulaBe))
    ) {
      return rememberSem({
        category: 'hobby',
        field: 'hobby',
        unit: '',
        compatibleFields: ['hobby', 'likes'],
        normalizedValue: stripped
      })
    }
    if (
      attrFieldFromSubj === 'preference' ||
      (!mLow &&
        vProf?.isPreferenceOrEnjoyment &&
        !grammar.INDEFINITES.has(low) &&
        !grammar.SHELL_HEADS.has(low) &&
        !grammar.CLOSED_CLASS_WORDS.has(low))
    ) {
      const prefField =
        attrFieldFromSubj === 'preference' && sHeadLow && (await isKindOf(sHeadLow, 'food_or_beverage'))
          ? 'favorite_food'
          : 'preference'
      return rememberSem({
        category: 'preference',
        field: prefField,
        unit: '',
        compatibleFields: ['preference', 'likes', 'favorite_food', 'favorite_drink', 'favorite_color', 'favorite_music'],
        normalizedValue: stripped
      })
    }

    // 12. Personal name ("My name is Kofi", "Call me Nora")
    if (
      attrFieldFromSubj === 'name' ||
      (Boolean(rawVLow) && !isCopulaBe && !mLow && vProf?.vnPreds?.includes('characterize') && /^[A-Z][\p{L}'-]+(?:\s+[A-Z][\p{L}'-]+)?$/u.test(stripped))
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

  // Schema-driven slot matcher for `kb.other`:
  // Matches typed `syntactic-chunk` question concepts strictly against the matched record's own schema
  // slot keys (tokenized by `_` / `.`, lemmatized, optionally 1-hop WordNet synonyms) — ZERO hardcoded
  // open-class word lists and ZERO raw-text second parsers.
  const SCHEMA_META_KEYS = new Set([
    'name', 'subject', 'word', 'qid', 'site_links', 'page_id', 'geoname_id',
    'id', 'derived', 'core.source', 'alt_name', 'yago_type', 'kind', 'description', 'about', 'n'
  ])

  function expandLemmaForms(raw) {
    const out = new Set()
    const clean = normalizeTerm(raw)
    if (!clean) return out
    out.add(clean)
    for (const f of lemmatiseWord(clean)) {
      const nf = normalizeTerm(f)
      if (nf) out.add(nf)
    }
    for (const bf of baseForms(clean)) {
      const nbf = normalizeTerm(bf)
      if (nbf) out.add(nbf)
    }
    return out
  }

  async function matchRecordSchemaSlots(batchResult, proj = null, {entityTerms = []} = {}) {
    if (!batchResult?.records?.length || !proj) {
      return {matchedSlots: [], candidateKeys: []}
    }

    const entityTokens = new Set()
    for (const raw of entityTerms) {
      const clean = normalizeTerm(raw)
      if (!clean) continue
      for (const tok of clean.split(/\s+/)) {
        for (const f of expandLemmaForms(tok)) entityTokens.add(f)
      }
    }

    const qConceptForms = new Set()
    const qPrimaryLemmas = new Set()
    const rawConcepts = [
      ...(proj.contentLemmas ?? []),
      ...(proj.verbMentions ?? []).map(v => v?.lemma)
    ]
    for (const raw of rawConcepts) {
      const clean = normalizeTerm(raw)
      if (!clean || clean === 'be' || grammar.CLOSED_CLASS_WORDS.has(clean)) continue
      if (entityTokens.has(clean)) continue
      qPrimaryLemmas.add(clean)
      for (const f of expandLemmaForms(clean)) {
        if (!grammar.CLOSED_CLASS_WORDS.has(f)) qConceptForms.add(f)
      }
    }
    if (!qConceptForms.size) {
      return {matchedSlots: [], candidateKeys: []}
    }

    // Collect distinct non-meta schema keys actually populated on the matched records,
    // PLUS full known SOPLang schema slots for each matched record's `type` (Astra Review 18 §4.1),
    // so asking `"place of death"` for Kafka (missing `death_place`, populated `birth_place`) abstains
    // instead of falling through bare `"place"` into `birth_place`!
    const populatedKeySet = new Set()
    const fullSchemaKeySet = new Set()
    const seenTypes = new Set()
    for (const rec of batchResult.records) {
      if (rec?.type && !seenTypes.has(rec.type)) {
        seenTypes.add(rec.type)
        const schemaKeys = typeof cat?.getTypeSlots === 'function' ? cat.getTypeSlots(rec.type) : []
        for (const sk of schemaKeys) {
          if (!SCHEMA_META_KEYS.has(sk) && !sk.endsWith('_source')) fullSchemaKeySet.add(sk)
        }
      }
      const fields = rec?.fields ?? {}
      for (const [k, v] of Object.entries(fields)) {
        if (v === '' || v === null || v === undefined) continue
        if (SCHEMA_META_KEYS.has(k) || k.endsWith('_source')) continue
        populatedKeySet.add(k)
        fullSchemaKeySet.add(k)
      }
    }
    if (!populatedKeySet.size && !fullSchemaKeySet.size) {
      return {matchedSlots: [], candidateKeys: []}
    }

    const buildSlotInfos = keys => {
      const infos = []
      for (const key of keys) {
        const rawTokens = key
          .split(/[_\-.]+/)
          .map(t => normalizeTerm(t))
          .filter(Boolean)
        const contentTokens = rawTokens.filter(t => !grammar.CLOSED_CLASS_WORDS.has(t))
        if (!contentTokens.length) continue
        const tokenForms = contentTokens.map(t => expandLemmaForms(t))
        const matchedMask = tokenForms.map(forms => {
          for (const f of forms) {
            if (qConceptForms.has(f)) return true
          }
          return false
        })
        const matchedCount = matchedMask.filter(Boolean).length
        infos.push({
          key,
          contentTokens,
          tokenForms,
          matchedMask,
          matchedCount,
          allMatched: matchedCount === contentTokens.length,
          headMatched: matchedMask[matchedMask.length - 1],
          populated: populatedKeySet.has(key)
        })
      }
      return infos
    }

    // Pass 1 (Full SOPLang Schema Check): exact full-slot matches across ALL known slots of the record's type!
    const allSchemaSlotInfos = buildSlotInfos(fullSchemaKeySet)
    const exactSchemaMatches = allSchemaSlotInfos
      .filter(s => s.allMatched)
      .sort((a, b) => b.contentTokens.length - a.contentTokens.length || (a.key < b.key ? -1 : a.key > b.key ? 1 : 0))
    if (exactSchemaMatches.length > 0) {
      const topLen = exactSchemaMatches[0].contentTokens.length
      const topWinners = exactSchemaMatches.filter(s => s.contentTokens.length === topLen)
      const populatedWinners = topWinners.filter(s => s.populated)
      if (!populatedWinners.length) {
        // Explicit qualifier matched a real SOPLang slot (e.g. `death_place`) that is NOT populated on these records!
        return {matchedSlots: [], candidateKeys: [], missingPopulatedSlot: topWinners[0].key}
      }
      return {
        matchedSlots: populatedWinners.map(w => ({key: w.key, score: 10 + w.contentTokens.length, matchType: 'exact-schema-slot'})),
        candidateKeys: populatedWinners.map(w => w.key)
      }
    }

    // Pass 2: multi-token head-noun match ONLY when a single unique schema slot (populated OR unpopulated) owns that head token!
    const allHeadCandidates = allSchemaSlotInfos.filter(s => s.contentTokens.length > 1 && s.headMatched)
    if (allHeadCandidates.length > 0) {
      const headGroups = new Map()
      for (const s of allHeadCandidates) {
        const headTok = s.contentTokens[s.contentTokens.length - 1]
        if (!headGroups.has(headTok)) headGroups.set(headTok, [])
        headGroups.get(headTok).push(s)
      }
      const uniqueWinners = []
      for (const group of headGroups.values()) {
        if (group.length === 1 && group[0].populated) uniqueWinners.push(group[0])
      }
      if (uniqueWinners.length === 1) {
        const w = uniqueWinners[0]
        return {
          matchedSlots: [{key: w.key, score: 4 + w.matchedCount, matchType: 'head-schema-slot'}],
          candidateKeys: [w.key]
        }
      }
    }

    const slotInfos = allSchemaSlotInfos.filter(s => s.populated)

    // Pass 3: 1-hop WordNet synonym match from question concepts to schema slot tokens
    const qSynForms = new Set()
    for (const lem of [...qPrimaryLemmas].slice(0, 6)) {
      const senses = await lookupWordNetSenses(lem)
      for (const s of senses.slice(0, 2)) {
        const syns = Array.isArray(s.fields?.synonym) ? s.fields.synonym : s.fields?.synonym ? [s.fields.synonym] : []
        for (const syn of syns) {
          for (const f of expandLemmaForms(syn)) {
            if (!grammar.CLOSED_CLASS_WORDS.has(f)) qSynForms.add(f)
          }
        }
      }
    }
    if (qSynForms.size > 0) {
      const synMatches = []
      for (const s of slotInfos) {
        const headForms = s.tokenForms[s.tokenForms.length - 1]
        let hit = false
        for (const f of headForms) {
          if (qSynForms.has(f)) {
            hit = true
            break
          }
        }
        if (hit && (s.contentTokens.length === 1 || s.matchedCount >= 1)) {
          synMatches.push(s)
        }
      }
      if (synMatches.length === 1) {
        const w = synMatches[0]
        return {
          matchedSlots: [{key: w.key, score: 2, matchType: 'wordnet-synonym-schema-slot'}],
          candidateKeys: [w.key]
        }
      }
    }

    return {matchedSlots: [], candidateKeys: []}
  }

  // KB-grounded `knowledge-get` field guard (`Opus §3.7`):
  // Verifies that the question's typed content/verb concepts match the requested `KB_FIELD_MAP` schema field
  // strictly via `knowledgeBase` (`k.words.sense` synonyms, 1–2 hop `is_a`/`kind_of`, `k.verbnet`/`k.actions` predicates — ZERO word lists!).
  async function questionMatchesKbField(fieldId, proj = null, predicateLemmas = null) {
    const normField = fieldId.startsWith('kb.') ? fieldId : 'kb.' + fieldId
    if (normField === 'kb.other') {
      if (!proj || !Array.isArray(predicateLemmas) || predicateLemmas.length === 0) return true
    }
    const targetKeys =
      normField === 'kb.other'
        ? OTHER_RECORD_KEYS.filter(k => !['description', 'gloss', 'about'].includes(k))
        : KB_FIELD_MAP[normField]
    if (!targetKeys || !proj) return true

    const qLemmas =
      normField === 'kb.other' && Array.isArray(predicateLemmas)
        ? [...new Set(predicateLemmas.map(normalizeTerm).filter(Boolean))]
        : [...new Set((proj.contentLemmas ?? []).map(normalizeTerm).filter(Boolean))]
    const vLemmas = [...new Set((proj.verbMentions ?? []).map(v => normalizeTerm(v.lemma)).filter(Boolean))]
    const allLemmas =
      normField === 'kb.other' && Array.isArray(predicateLemmas)
        ? [...new Set([...qLemmas, ...vLemmas.filter(v => v !== 'be')])]
        : [...new Set([...qLemmas, ...vLemmas])]
    if (!allLemmas.length) return true

    const targetSet = new Set()
    for (const rawKey of targetKeys) {
      const nk = normalizeTerm(rawKey)
      if (!nk) continue
      targetSet.add(nk)
      for (const bf of baseForms(nk)) {
        const nbf = normalizeTerm(bf)
        if (nbf) targetSet.add(nbf)
      }
      for (const lf of lemmatiseWord(nk)) {
        const nlf = normalizeTerm(lf)
        if (nlf) targetSet.add(nlf)
      }
    }
    const sents = proj.sentences ?? []
    const whWords = sents.map(s => s.whWord).filter(Boolean)
    const howDegrees = sents.map(s => s.howDegree).filter(Boolean)
    const hasTemporalSeqPrep = sents.some(s => Boolean(s.hasAfterPrep || s.hasBeforePrep))

    if (normField === 'kb.next' && hasTemporalSeqPrep) return true

    // 1. Direct `relationConceptOf` & 1–2 hop WordNet 3.1 `k.words.sense` (`synonym`, `is_a`, `kind_of`) against `targetSet`
    for (const lem of allLemmas) {
      if (targetSet.has(lem)) return true
      const rc = await relationConceptOf(lem)
      if (rc?.kbField === normField) return true

      if (normField === 'kb.currency') {
        if (Object.hasOwn(CURRENCY_LEXICON, lem) || cs.lookupCurrency?.(lem, 'direction.in')) return true
        const shared = await commonHypernymOf([lem, 'currency'])
        if (shared && shared.depth >= 4) return true
      }

      const senses = await lookupWordNetSenses(lem)
      for (const s of senses.slice(0, 3)) {
        const hop1 = [
          ...(Array.isArray(s.fields?.synonym) ? s.fields.synonym : s.fields?.synonym ? [s.fields.synonym] : []),
          ...(Array.isArray(s.fields?.is_a) ? s.fields.is_a : s.fields?.is_a ? [s.fields.is_a] : []),
          ...(Array.isArray(s.fields?.kind_of) ? s.fields.kind_of : s.fields?.kind_of ? [s.fields.kind_of] : [])
        ].map(normalizeTerm).filter(Boolean)
        if (hop1.some(h => targetSet.has(h))) return true
        for (const p of hop1.slice(0, 2)) {
          const pSenses = await lookupWordNetSenses(p)
          for (const ps of pSenses.slice(0, 1)) {
            const hop2 = [
              ...(Array.isArray(ps.fields?.synonym) ? ps.fields.synonym : ps.fields?.synonym ? [ps.fields.synonym] : []),
              ...(Array.isArray(ps.fields?.is_a) ? ps.fields.is_a : ps.fields?.is_a ? [ps.fields.is_a] : [])
            ].map(normalizeTerm).filter(Boolean)
            if (hop2.some(h => targetSet.has(h))) return true
          }
        }
      }
    }

    // 2. VerbNet 3.4 (`k.verbnet.member`) + SOPLang `isKindOf` structural equivalences
    // Exclude copula `'be'` from VerbNet location/consumption matching (`'be'` carries `has_location` in VerbNet 3.4)
    const nonCopulaVerbs = vLemmas.filter(v => v !== 'be')
    const nonCopulaProfiles = await Promise.all(nonCopulaVerbs.map(v => verbSemanticProfile(v)))
    if (normField === 'kb.eats') {
      if (nonCopulaProfiles.some(vp => vp.isConsumptionOrDining)) return true
      for (const lem of qLemmas) {
        if (await isKindOf(lem, 'food_or_beverage')) return true
      }
    } else if (normField === 'kb.habitat') {
      if (nonCopulaProfiles.some(vp => vp.isResidenceOrLocation) && (whWords.includes('where') || qLemmas.length >= 1)) {
        return true
      }
    } else if (normField === 'kb.population') {
      if (howDegrees.includes('many') && nonCopulaProfiles.some(vp => vp.isResidenceOrLocation)) {
        return true
      }
      const asksQuantity =
        howDegrees.includes('many') ||
        howDegrees.includes('much') ||
        qLemmas.some(l => l === 'number' || l === 'count' || l === 'total')
      if (asksQuantity) {
        let hasPersonNoun = false
        for (const lem of qLemmas) {
          if (await isKindOf(lem, 'person_or_group')) {
            hasPersonNoun = true
            break
          }
        }
        const hasLocCue =
          nonCopulaProfiles.some(vp => vp.isResidenceOrLocation) ||
          vLemmas.includes('have') ||
          (proj.nominalMentions ?? []).some(m => m.marker === 'in' || m.marker === 'of')
        if (hasPersonNoun && hasLocCue) return true
      }
    } else if (normField === 'kb.country') {
      if (whWords.includes('where') && !whWords.includes('when') && nonCopulaVerbs.every((_, idx) => nonCopulaProfiles[idx]?.isResidenceOrLocation)) {
        return true
      }
    }

    return false
  }

  async function hasLivelihoodModifier(rawModifier) {
    const clean = String(rawModifier ?? '').trim().toLowerCase()
    if (!clean) return false
    const toks = clean
      .replace(/[^a-z\s-]/g, ' ')
      .split(/\s+/)
      .filter(Boolean)
    if (!toks.length) return false
    const prep = toks[0]
    if (!['for', 'by', 'as'].includes(prep)) return false
    const tail = toks.slice(1).filter(w => !grammar.ARTICLES.has(w) && !grammar.ALL_POSSESSIVES.has(w))
    const head = tail.at(-1) || ''
    if (!head || grammar.CLOSED_CLASS_WORDS.has(head)) return false
    const rawRes = await find(head, 'knowledge.language')
    if ((rawRes?.records ?? []).some(r => CANONICAL_KIND_ROOT_IDS.livelihood.includes(r.id))) return true
    if (await isKindOf(head, 'livelihood')) return true
    if (await isKindOf(head, 'occupation')) return true
    const senses = await lookupWordNetSenses(head, {pos: 'noun'})
    for (const s of senses.slice(0, 4)) {
      if (s.id === 'k.words.livelihood.noun.1' || s.id === 'k.words.occupation.noun.1' || s.id === 'k.words.work.noun.1') {
        return true
      }
      const syns = (Array.isArray(s.fields?.synonym) ? s.fields.synonym : s.fields?.synonym ? [s.fields.synonym] : []).map(normalizeTerm)
      if (syns.includes('livelihood') || syns.includes('occupation') || syns.includes('profession')) return true
    }
    return false
  }

  async function deriveAgentiveRole(rawVerb, objectPhrase = '') {
    const verb = normalizeTerm(rawVerb)
    const objClean = String(objectPhrase ?? '').replace(/^(?:the|a|an)\s+/i, '').trim()
    if (!verb || ['be', 'work', 'serve', 'act', 'have', 'do'].includes(verb)) {
      return {roleNoun: '', workVerb: verb, workObject: objClean, isVerbPhrase: true}
    }
    const forms = [...new Set([verb, ...baseForms(verb), ...lemmatiseWord(verb)].map(normalizeTerm).filter(Boolean))]
    const base = forms.find(f => !/(?:ing|ed|s)$/.test(f)) || verb
    const cands = []
    const pushCand = w => {
      if (w && w.length >= 3 && !cands.includes(w)) cands.push(w)
    }
    if (base.endsWith('e')) {
      pushCand(`${base}r`)
      pushCand(`${base.slice(0, -1)}or`)
    } else if (base.endsWith('y') && base.length >= 3 && !/[aeiou]y$/.test(base)) {
      pushCand(`${base.slice(0, -1)}ier`)
    } else {
      pushCand(`${base}er`)
      pushCand(`${base}or`)
      if (/[aeiou][bdglmnprt]$/.test(base)) {
        pushCand(`${base}${base.at(-1)}er`)
      }
    }
    const stemPrefix = base.length >= 4 ? base.slice(0, -1) : base
    for (const cand of cands) {
      const senses = await lookupWordNetSenses(cand, {pos: 'noun'})
      const personSenses = senses.filter(s => s.fields?.supersense === 'noun.person')
      if (!personSenses.length) continue
      const glossHit = personSenses.some(s => {
        const g = String(s.fields?.gloss ?? '').toLowerCase()
        return g.includes(base) || (stemPrefix.length >= 4 && g.includes(stemPrefix))
      })
      const isOcc = await isKindOf(cand, 'occupation')
      if (glossHit && isOcc) {
        if (!objClean) {
          return {roleNoun: cand, workVerb: base, workObject: '', isVerbPhrase: false}
        }
        const objToks = objClean.split(/\s+/).filter(Boolean)
        const lastTok = objToks.at(-1) || ''
        const lastLow = lastTok.toLowerCase()
        let modLast = lastTok
        if (lastLow && looksPlural(lastLow) && !(await isMassFn(lastLow))) {
          const sing = canonicalTerm(lastLow, cs.terms, lemmatiseWord)
          if (sing && sing !== lastLow) modLast = sing
        }
        const modObj = [...objToks.slice(0, -1), modLast].join(' ').trim()
        return {roleNoun: `${modObj} ${cand}`.trim(), workVerb: base, workObject: objClean, isVerbPhrase: false}
      }
    }
    return {roleNoun: '', workVerb: base, workObject: objClean, isVerbPhrase: true}
  }

  async function hasDistressOrNegativeAffect(reading) {
    if (!Array.isArray(reading) || !reading.length) return false
    // Query formal SOPLang catalog root senses (`CANONICAL_KIND_ROOT_IDS.distress`) & VerbNet 3.4 predicates
    // (ZERO hardcoded open-class word lists or regex alternations — `AGENTS.md`!).
    const distressConceptTerms = new Set()
    for (const rootId of CANONICAL_KIND_ROOT_IDS.distress) {
      const m = /^k\.words\.([^.]+)\./.exec(rootId)
      if (m?.[1]) distressConceptTerms.add(m[1].replace(/_/g, ' '))
    }
    const hasDistressTermInText = text => {
      const words = String(text ?? '')
        .toLowerCase()
        .replace(/[^a-z\s-]/g, ' ')
        .split(/\s+/)
        .filter(w => w.length >= 3 && !grammar.CLOSED_CLASS_WORDS.has(w))
      for (const w of words) {
        if (distressConceptTerms.has(w)) return true
        for (const f of [...baseForms(w), ...lemmatiseWord(w)]) {
          if (distressConceptTerms.has(normalizeTerm(f))) return true
        }
      }
      return false
    }
    const projDist = projectPartReading(reading)
    const distWords = []
    for (const cl of projDist.clauses ?? []) {
      if (cl.verbLemma && cl.verbLemma !== 'be' && cl.verbLemma !== 'have') distWords.push({w: cl.verbLemma, kind: 'verb'})
      if (cl.subjectNP?.rawTokens?.length) {
        for (const tk of cl.subjectNP.rawTokens) distWords.push({w: tk, kind: 'nominal'})
      }
      for (const cm of cl.complements ?? []) {
        for (const tk of String(cm.text ?? '').split(/\s+/).filter(Boolean)) {
          distWords.push({w: tk, kind: cm.kind === 'modifier' ? 'modifier' : 'nominal'})
        }
      }
    }
    for (const cw of projDist.contentWords ?? []) {
      if (cw?.low) distWords.push({w: cw.low, kind: 'any'})
    }
    for (const clm of projDist.contentLemmas ?? []) {
      if (clm) distWords.push({w: clm, kind: 'any'})
    }
    const seenTok = new Set()
    for (const {w, kind} of distWords) {
      const tk = String(w ?? '').toLowerCase().replace(/[^a-z-]/g, '')
      if (!tk || tk.length <= 2 || grammar.CLOSED_CLASS_WORDS.has(tk) || seenTok.has(`${kind}:${tk}`)) continue
      seenTok.add(`${kind}:${tk}`)
      const forms = [...new Set([tk, ...baseForms(tk), ...lemmatiseWord(tk)].map(normalizeTerm).filter(Boolean))]
      if (kind === 'verb' || kind === 'any') {
        const vp = await verbSemanticProfile(tk)
        const hasNegVn = (vp?.vnFrames ?? []).some(
          f => (f.predicates ?? []).some(p => hasDistressTermInText(String(p).replace(/_/g, ' '))) ||
            hasDistressTermInText(String(f.classId || '').split('-')[0].replace(/_/g, ' '))
        )
        if (hasNegVn) return true
        for (const f of forms.slice(0, 2)) {
          const vSenses = await lookupWordNetSenses(f, {pos: 'verb'})
          if (vSenses.slice(0, 2).some(vs => hasDistressTermInText(vs.fields?.gloss))) return true
        }
      }
      if (kind !== 'verb') {
        for (const f of forms.slice(0, 2)) {
          if (await isKindOf(f, 'distress')) return true
          const senses = await lookupWordNetSenses(f, kind === 'modifier' ? {pos: 'adjective'} : {pos: 'noun'})
          const top = senses[0]
          if (top && hasDistressTermInText(top.fields?.gloss)) return true
        }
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
    findAcrossDomains,
    get: getFieldFromBatch,
    lookupCommonsense: (subject, rel = null) => cs.lookup(subject, rel),
    hasTerm: term => cs.hasTerm(term),
    ensureCycles,
    isCycleMember,
    nextInCycle,
    isKindOf,
    isDemonymOrOrigin,
    verbSemanticProfile,
    hasLivelihoodModifier,
    deriveAgentiveRole,
    hasDistressOrNegativeAffect,
    relationConceptOf,
    resolveGraphObjective,
    arithmeticQueryConceptsOf,
    bookingSubslotConceptsOf,
    isMeasureAttributeTerm,
    matchRecordSchemaSlots,
    questionMatchesKbField,
    recordGuardCheck,
    guardStats,
    isGenericTopNoun,
    peekIsGenericTopNoun,
    isMetaOrRelationalNoun,
    comparativeOf,
    warmComparativeTerm,
    resolveScaleComparative,
    classifyPriceTier,
    lookupComparativeAxis,
    inverseComparativeOf,
    classifyValueSemantics,
    peekCachedValueSemantics,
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
