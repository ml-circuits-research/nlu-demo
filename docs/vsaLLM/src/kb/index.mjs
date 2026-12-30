// Unified semantic KnowledgeBase (`knowledgeBase`) API for vsaLLM.
// Hides all storage, SQLite, and commonsense triple details behind clean business APIs.
// Browser-bundleable: zero node: imports.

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
  humanizeQuantity
} from './units.mjs'
import {
  lookupComparativeAxis,
  inverseComparativeOf,
  isQuantitativeVerb,
  storyDeltaOfVerb,
  WEEKDAY_TERMS,
  MONTH_TERMS,
  TIME_OF_DAY_TERMS,
  CORE_OCCUPATION_TERMS,
  CORE_PET_TERMS,
  CURRENCY_LEXICON,
  PRICE_RANGE_TERMS,
  parseNarrativeTimeAnchor,
  DEPARTURE_OR_SCHEDULE_VERBS,
  DURATION_CLAUSE_VERBS,
  RESIDENCE_OR_LOC_VERBS,
  PREFERENCE_CLAUSE_VERBS,
  HOBBY_CLAUSE_VERBS,
  LIVELIHOOD_AS_VERBS,
  PET_OWNERSHIP_VERBS,
  VEHICLE_CLAUSE_VERBS,
  CORE_VEHICLE_TERMS,
  PERSONAL_ATTRIBUTE_NOUNS,
  FRAMING_AND_RELATIONAL_SHELL_NOUNS,
  GENERIC_RULE_HEAD_NOUNS,
  SELF_OP_ARITHMETIC_CUES,
  isFramingOrShellNoun,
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
  extractSpatialEdgesFromText,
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
  isQuantitativeVerb,
  storyDeltaOfVerb,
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
  extractSpatialEdgesFromText,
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
  FRAMING_AND_RELATIONAL_SHELL_NOUNS,
  GENERIC_RULE_HEAD_NOUNS,
  SELF_OP_ARITHMETIC_CUES,
  isFramingOrShellNoun,
  normalizeTerm,
  termForms,
  canonicalTerm,
  buildCommonsenseIndex,
  loadCommonsense,
  emptyCommonsense,
  createBrowserCatalog
}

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
  'kb.other': [
    'opposite',
    'antonym',
    'antonym_of',
    'used_for',
    'made_of',
    'capable_of',
    'has_prop',
    'is_a',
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
  ]
})

export function createKnowledgeBase({commonsense = null, catalog = null} = {}) {
  const cs = commonsense ?? emptyCommonsense()
  const cat = catalog ?? createBrowserCatalog({commonsense: cs})

  async function find(query, source = 'knowledge.general') {
    const res = await cat.find(query, source)
    if (res.status === 'found' || res.status === 'pending') return res
    // Check commonsense fallback if primary SQLite catalog missed on capitals/currencies/triples
    const fallback = await createBrowserCatalog({commonsense: cs}).find(query, source)
    return fallback.status === 'found' ? fallback : res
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

    // Specialized currency lookup via sourced CLDR index in commonsense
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

    // Specialized capital lookup via sourced capitals index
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
      // Direct record attributes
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
      // Commonsense triple style records {rel, object, polarity}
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

    // Explanatory Coverage guard: NEVER substitute an unrelated property if the requested field missed!
    if (!values.length) {
      return {status: 'miss', field: normField, values: [], citations: [], body: ''}
    }

    const subj = queryTerm ? queryTerm[0].toUpperCase() + queryTerm.slice(1) : 'It'
    const articleSubj = formatSubjectWithArticle(queryTerm, {cs, looksPluralFn: looksPlural})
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
    else if (normField === 'kb.baby') body = `A young ${queryTerm.toLowerCase()} is called ${withIndefiniteArticle(joined)}.`

    // Structured scalar quantity metadata when a single numeric/measured value is retrieved (never prose-scraped!)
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

  function isSubkindInCs(term, targets, maxHops = 3) {
    const start = canonicalTerm(term, cs.terms, lemmatiseWord)
    if (!start) return false
    if (targets.has(start)) return true
    const q = [{t: start, d: 0}]
    const seen = new Set([start])
    while (q.length) {
      const cur = q.shift()
      if (cur.d >= maxHops) continue
      for (const e of cs.bySubject?.get(cur.t) ?? []) {
        if (e.rel !== 'is_a' || e.polarity <= 0) continue
        const next = canonicalTerm(e.object, cs.terms, lemmatiseWord)
        if (!next || seen.has(next)) continue
        if (targets.has(next)) return true
        seen.add(next)
        q.push({t: next, d: cur.d + 1})
      }
    }
    return false
  }

  const OCCUPATION_SUPERKINDS = new Set([
    'occupation', 'profession', 'job', 'trade', 'skilled worker', 'health professional',
    'professional', 'craftsman', 'artisan', 'worker', 'specialist', 'scientist', 'artist', 'medical practitioner'
  ])
  const PLACE_SUPERKINDS = new Set([
    'city', 'town', 'village', 'country', 'nation', 'capital', 'state', 'province',
    'region', 'island', 'continent', 'room', 'building', 'place', 'location', 'municipality', 'port'
  ])
  const PET_ANIMAL_SUPERKINDS = new Set([
    'pet', 'domestic animal', 'dog', 'canine', 'hunting dog', 'working dog', 'toy dog', 'terrier',
    'cat', 'feline', 'domestic cat', 'parrot', 'rodent', 'rabbit', 'turtle', 'tortoise', 'goldfish'
  ])
  const HOBBY_ACTIVITY_SUPERKINDS = new Set([
    'sport', 'game', 'board game', 'card game', 'hobby', 'pastime', 'craft', 'handicraft',
    'dance', 'dancing', 'musical instrument', 'art', 'outdoor sport', 'water sport'
  ])
  const VEHICLE_SUPERKINDS = new Set([
    'car', 'automobile', 'motor vehicle', 'automotive vehicle', 'wheeled vehicle', 'truck', 'motorcycle'
  ])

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

  // Classify a candidate told-fact value phrase into its semantic category & preferred session field
  // strictly via `knowledgeBase` (taxonomy, currencies, units, calendar, clock-time, and verb/marker context).
  function classifyValueSemantics(
    rawValue,
    {marker = '', verbLemma = '', trailingModifier = '', subjectHead = ''} = {}
  ) {
    const raw = String(rawValue ?? '').trim()
    if (!raw) return {category: 'unknown', field: null}
    let stripped = raw
    while (/^(?:a|an|the|on|in|at|as|for|to|by|from)\s+/i.test(stripped)) {
      stripped = stripped.replace(/^(?:a|an|the|on|in|at|as|for|to|by|from)\s+/i, '').trim()
    }
    const low = normalizeTerm(stripped)
    const mLow = String(marker ?? '').trim().toLowerCase()
    const rawVLow = String(verbLemma ?? '').trim().toLowerCase()
    const vForms = rawVLow ? baseForms(rawVLow) : []
    const hasVerb = setOrArr =>
      Array.isArray(setOrArr)
        ? vForms.some(f => setOrArr.includes(f))
        : vForms.some(f => setOrArr.has(f))
    const modLow = String(trailingModifier ?? '').trim().toLowerCase()
    const sHeadLow = normalizeTerm(subjectHead)
    const attrFieldFromSubj = sHeadLow && Object.hasOwn(PERSONAL_ATTRIBUTE_NOUNS, sHeadLow)
      ? PERSONAL_ATTRIBUTE_NOUNS[sHeadLow]
      : null

    // 1. Clock time ("9:15", "14:20", "7:30 am", "quarter past 5 in the evening", "noon", or bare hour after "at" + departure verb)
    const clock = parseClockTime(stripped)
    if (clock) {
      return {
        category: 'time',
        field: 'time',
        unit: 'clock',
        compatibleFields: ['time', 'schedule'],
        normalizedValue: clock.spoken ? clock.rawSpoken : clock.formatted,
        clock
      }
    }
    if (mLow === 'at' && hasVerb(DEPARTURE_OR_SCHEDULE_VERBS)) {
      const bareH = parseNumberToken(low)
      if (bareH !== null && Number.isInteger(bareH) && bareH >= 1 && bareH <= 24) {
        return {
          category: 'time',
          field: 'time',
          unit: 'clock',
          compatibleFields: ['time', 'schedule'],
          normalizedValue: stripped
        }
      }
    }

    // 2. Weekday / calendar date ("Thursday", "Tuesday evenings", "on Wednesday", "March 14", "every Tuesday")
    const dayTok = low.replace(/^every\s+/, '')
    const parts = dayTok.split(/\s+/)
    const isWeekdayPlusTimeOfDay =
      parts.length === 2 && WEEKDAY_TERMS.has(parts[0]) && TIME_OF_DAY_TERMS.has(parts[1])
    if (
      WEEKDAY_TERMS.has(dayTok) ||
      isWeekdayPlusTimeOfDay ||
      isSubkindInCs(dayTok, new Set(['weekday', 'day of the week'])) ||
      (MONTH_TERMS.has(parts[0]) && (parts.length === 1 || /^\d{1,2}(?:st|nd|rd|th)?$/.test(parts[1]))) ||
      (/^\d{1,2}(?:st|nd|rd|th)?$/.test(parts[0]) && parts[1] && MONTH_TERMS.has(parts[1].replace(/^of\s+/, '')))
    ) {
      const normDayVal = isWeekdayPlusTimeOfDay
        ? stripped.split(/\s+/)[0].replace(/s$/i, '')
        : stripped
      return {
        category: 'day',
        field: 'day',
        unit: '',
        compatibleFields: ['day', 'schedule'],
        normalizedValue: normDayVal
      }
    }

    // 3. Age ("7 years old", "<N> years" + trailing modifier "old", or "turned <N>", or "age is <N>")
    const combinedForAge = modLow === 'old' && !/\bold\b/i.test(stripped) ? `${stripped} old` : stripped
    const qty = parseQuantityPhrase(combinedForAge)
    if (qty?.isAge || qty?.scale === 'age') {
      return {
        category: 'age',
        field: 'age',
        unit: qty.unit || 'year',
        compatibleFields: ['age'],
        normalizedValue: `${qty.value} ${Math.abs(qty.value) === 1 ? qty.unit : qty.plural} old`,
        quantity: qty
      }
    }
    if (hasVerb(['turn']) || attrFieldFromSubj === 'age') {
      const bareAge = parseNumberToken(low)
      if (bareAge !== null && Number.isInteger(bareAge) && bareAge >= 1 && bareAge <= 125) {
        return {
          category: 'age',
          field: 'age',
          unit: 'year',
          compatibleFields: ['age'],
          normalizedValue: String(bareAge),
          quantity: {value: bareAge, unit: 'year', plural: 'years', scale: 'age', canonicalValue: bareAge, baseUnit: 'year', isAge: true, raw: stripped}
        }
      }
    }

    // 4. Money / currency ("12 euros", "$20", "850 euros a month", or bare currency word)
    if (qty?.scale === 'money') {
      return {
        category: 'money',
        field: 'money',
        unit: qty.unit || '',
        compatibleFields: ['money', 'quantity'],
        normalizedValue: stripped,
        quantity: qty
      }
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
      return {
        category: 'money',
        field: 'money',
        unit: curUnit,
        compatibleFields: ['money', 'quantity'],
        normalizedValue: stripped,
        quantity: moneyQty
      }
    }
    if (
      qty &&
      isAmbiguousPound &&
      (hasVerb(['spend', 'cost', 'pay', 'earn', 'save', 'buy', 'sell', 'owe', 'borrow', 'charge']) ||
        ['money', 'price', 'cost', 'budget', 'rent', 'fee', 'salary'].includes(attrFieldFromSubj ?? ''))
    ) {
      const moneyQty = {...qty, unit: 'pound', plural: 'pounds', scale: 'money', baseUnit: 'gbp', canonicalValue: qty.value}
      return {
        category: 'money',
        field: 'money',
        unit: 'pound',
        compatibleFields: ['money', 'quantity'],
        normalizedValue: stripped,
        quantity: moneyQty
      }
    }

    // 5. Duration ("40 minutes", "1 hour 15 minutes", "two nights")
    if (qty?.scale === 'duration') {
      const field = hasVerb(['stay']) || qty.unit === 'night' ? 'stay' : 'duration'
      return {
        category: 'duration',
        field,
        unit: qty.unit || '',
        compatibleFields: ['duration', 'stay'],
        normalizedValue: stripped,
        quantity: qty
      }
    }

    // 6. Other physical measure or discrete quantity ("14 km", "3.5 kg", "4 liters", "5 pears", "12 people", "3 dog")
    if (qty && (qty.unit || qty.countNoun)) {
      const unitOut = qty.unit || singularUnitOfCountNoun(qty.countNoun)
      // Counted domestic/pet animals ("I have 3 dog", "two cats") denote the `pet` semantic slot with `unit: unitOut`!
      if (
        !qty.unit &&
        unitOut &&
        (CORE_PET_TERMS.has(unitOut) || isSubkindInCs(unitOut, PET_ANIMAL_SUPERKINDS))
      ) {
        return {
          category: 'pet',
          field: 'pet',
          unit: unitOut,
          compatibleFields: ['pet', 'quantity'],
          normalizedValue: stripped,
          quantity: qty
        }
      }
      return {
        category: 'quantity',
        field: 'quantity',
        unit: unitOut,
        compatibleFields: ['quantity'],
        normalizedValue: stripped,
        quantity: qty
      }
    }

    // 7. Occupation / work ("baker", "an architect", "civil engineer", "works as a <NP>", "earns his living as a <NP>")
    const headWord = parts.at(-1) || low
    if (
      attrFieldFromSubj === 'work' ||
      (mLow === 'as' && hasVerb(LIVELIHOOD_AS_VERBS)) ||
      CORE_OCCUPATION_TERMS.has(low) ||
      CORE_OCCUPATION_TERMS.has(headWord) ||
      isSubkindInCs(low, OCCUPATION_SUPERKINDS) ||
      (parts.length <= 3 && isSubkindInCs(headWord, OCCUPATION_SUPERKINDS))
    ) {
      return {category: 'work', field: 'work', unit: '', compatibleFields: ['work'], normalizedValue: stripped}
    }

    // 8. Pet ("beagle", "golden retriever", "We have a puppy", "My dog is a beagle")
    if (
      attrFieldFromSubj === 'pet' ||
      (!mLow &&
        (hasVerb(['be']) || !rawVLow) &&
        ['dog', 'cat', 'puppy', 'kitten', 'parrot', 'rabbit', 'hamster', 'turtle', 'tortoise'].includes(sHeadLow)) ||
      ((hasVerb(PET_OWNERSHIP_VERBS) || hasVerb(['be'])) &&
        !mLow &&
        (CORE_PET_TERMS.has(low) ||
          CORE_PET_TERMS.has(headWord) ||
          isSubkindInCs(low, PET_ANIMAL_SUPERKINDS) ||
          (parts.length <= 3 && isSubkindInCs(headWord, PET_ANIMAL_SUPERKINDS))))
    ) {
      return {category: 'pet', field: 'pet', unit: '', compatibleFields: ['pet'], normalizedValue: stripped}
    }

    // 8b. Vehicle ("I drive a mercedes", "My car is a Volvo")
    if (
      (!mLow && (hasVerb(['be']) || !rawVLow) && (sHeadLow === 'car' || sHeadLow === 'vehicle')) ||
      (!mLow &&
        (hasVerb(VEHICLE_CLAUSE_VERBS) ||
          ((hasVerb(['have', 'own', 'buy', 'be']) || !rawVLow) &&
            (CORE_VEHICLE_TERMS.has(low) ||
              CORE_VEHICLE_TERMS.has(headWord) ||
              isSubkindInCs(low, VEHICLE_SUPERKINDS)))))
    ) {
      return {category: 'vehicle', field: 'vehicle', unit: '', compatibleFields: ['vehicle'], normalizedValue: stripped}
    }

    // 9. Place / location ("Ghent", "Turku", "level B2", "floor 3", "platform 4", "room 204")
    if (
      attrFieldFromSubj === 'city' ||
      attrFieldFromSubj === 'location' ||
      /^(?:level|floor|platform|gate|room|bay|deck|zone|terminal|aisle|hall|ward|track)\s+[a-z0-9-]+$/i.test(stripped) ||
      cs.capitalCityOf?.(low) ||
      cs.capitalCountryOf?.(low) ||
      isSubkindInCs(low, PLACE_SUPERKINDS) ||
      ((mLow === 'in' || mLow === 'at' || mLow === 'from' || hasVerb(RESIDENCE_OR_LOC_VERBS)) &&
        /^[A-Z][\p{L}'-]+(?:\s+[A-Z][\p{L}'-]+)*$/u.test(stripped) &&
        !WEEKDAY_TERMS.has(low) &&
        !MONTH_TERMS.has(low))
    ) {
      const field = hasVerb(['live', 'reside', 'study', 'base']) || attrFieldFromSubj === 'city' ? 'city' : 'location'
      return {category: 'place', field, unit: '', compatibleFields: ['place', 'location', 'city'], normalizedValue: stripped}
    }

    // 10. Preference / likes ("I prefer green tea", "My favorite drink is espresso", "I love jazz")
    if (attrFieldFromSubj === 'preference' || (!mLow && hasVerb(PREFERENCE_CLAUSE_VERBS))) {
      return {
        category: 'preference',
        field: 'preference',
        unit: '',
        compatibleFields: ['preference', 'likes'],
        normalizedValue: stripped
      }
    }

    // 11. Hobby ("My hobby is cycling", "enjoys beekeeping", "plays water polo")
    if (
      attrFieldFromSubj === 'hobby' ||
      (!mLow &&
        (hasVerb(HOBBY_CLAUSE_VERBS) ||
          (isSubkindInCs(low, HOBBY_ACTIVITY_SUPERKINDS) && hasVerb(['do', 'keep', 'play', 'practice']))))
    ) {
      return {
        category: 'hobby',
        field: 'hobby',
        unit: '',
        compatibleFields: ['hobby', 'likes'],
        normalizedValue: stripped
      }
    }

    // 12. Personal name ("My name is Kofi", "Call me Nora")
    if (attrFieldFromSubj === 'name' || (hasVerb(['call', 'name']) && /^[A-Z][\p{L}'-]+(?:\s+[A-Z][\p{L}'-]+)?$/u.test(stripped))) {
      return {category: 'name', field: 'name', unit: '', compatibleFields: ['name'], normalizedValue: stripped}
    }

    // 13. Goal / feeling from explicit attribute head
    if (attrFieldFromSubj === 'goal') {
      return {category: 'goal', field: 'goal', unit: '', compatibleFields: ['goal'], normalizedValue: stripped}
    }
    if (attrFieldFromSubj === 'feeling') {
      return {category: 'feeling', field: 'feeling', unit: '', compatibleFields: ['feeling'], normalizedValue: stripped}
    }

    return {category: 'other', field: null, unit: '', compatibleFields: [], normalizedValue: stripped}
  }

  // Lexical Relation Helpers (`WordNet 3.1` in `knowledge.language` + `ConceptNet` in `commonsense` + `COMPARATIVE_AXIS_DEFS`)
  async function lookupWordNetSenses(rawTerm) {
    const clean = normalizeTerm(rawTerm)
    if (!clean) return []
    const forms = termForms(clean, lemmatiseWord)
    const res = await find(clean, 'knowledge.language')
    if (res?.status !== 'found' || !Array.isArray(res.records)) return []
    const formSet = new Set(forms)
    return res.records
      .filter(
        r =>
          r.type === 'k.words.sense' &&
          r.fields &&
          (formSet.has(normalizeTerm(r.fields.word)) ||
            (Array.isArray(r.fields.synonym) && r.fields.synonym.some(syn => formSet.has(normalizeTerm(syn)))))
      )
      .sort((a, b) => {
        const aExact = formSet.has(normalizeTerm(a.fields.word)) ? 0 : 1
        const bExact = formSet.has(normalizeTerm(b.fields.word)) ? 0 : 1
        return aExact - bExact || Number(a.fields.n ?? 99) - Number(b.fields.n ?? 99)
      })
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
    // Walk `cs.bySubject` (`wordnet-3.1` & `conceptnet-5.7` `is_a` edges) from the deepest known hypernym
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

    const senses = await lookupWordNetSenses(clean)
    for (const s of senses) {
      if (s.fields?.pos && s.fields.pos !== 'noun') continue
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
            hypernyms: expanded, // leaf-nearest first, root ('entity') last
            source: s.source || 'wordnet 3.1'
          })
        }
      }
    }

    // Always merge `commonsense` (`wordnet-3.1` / `conceptnet-5.7`) `is_a` branches so secondary/unlisted WordNet
    // senses (e.g. `bolt -> screw`, `board -> fare -> food`, `thumbscrew -> screw`) are never dropped!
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

  // Specificity of hypernym `h` along a leaf->root path `hypernyms` (root `'entity'` has specificity 0; deeper nodes have larger specificity).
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

  // Odd-one-out across 3..6 words (especially 4 words: 3 sharing a closer hypernym vs 1 outlier!).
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

      // Check whether the candidate outlier's primary sense ALSO belongs to `common.hypernym`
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
            ? `${outlier} is the odd one out — ${groupTerms.join(', ')} are ${common.hypernym}s, whereas ${outlier} is ${formatCategoryNounPhrase(outlierPrimaryCategory, {cs, looksPluralFn: looksPlural})}.`
            : `${outlier} is the odd one out — ${groupTerms.join(', ')} share the category ${common.hypernym}.`
        }
      }
    }
    return bestChoice
  }

  // Closed-class productive derivational antonym affix check strictly between an explicit `(target, candidate)` pair
  // (e.g. `ribbed` <-> `ribless`, `careful` <-> `careless`, `formal` <-> `informal`, `possible` <-> `impossible`).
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

  // Closed-class taxonomic stem-affix alignment for rare Neo-Latin/Greek biological taxa
  // (e.g. `blenny` <-> `blennioid`, `clinid` <-> `clinidae`) when pruned WordNet shards omit rare species leaves.
  function sharesTaxonomicRoot(targetRaw, categoryRaw) {
    const t = normalizeTerm(targetRaw)
    const c = normalizeTerm(categoryRaw)
    if (!t || !c || t === c || t.length < 4 || c.length < 5) return false
    const taxSuffixMatch = c.match(/^([a-z]{4,}?)(?:ioid|oid|idae|inae|id|ine|acean|opod|form|iformes|an|ian)s?$/)
    if (!taxSuffixMatch) return false
    const root = taxSuffixMatch[1]
    return t.startsWith(root.slice(0, Math.max(4, root.length - 1)))
  }

  // Intersect `knowledgeBase` relations (`antonym_of`, `is_a`/hypernym, ConceptNet relations, co-hyponym odd-one-out)
  // against `<targets>` and explicit `<options>` offered in the conversation!
  async function resolveChoiceRelation({
    options = [],
    targets = [],
    relationCue = '',
    predicateRel = '',
    predicateObject = ''
  } = {}) {
    const cleanOpts = options.map(o => String(o ?? '').trim()).filter(Boolean)
    const cleanTargets = targets.map(t => String(t ?? '').trim()).filter(Boolean)

    // 1. Odd-one-out over 3..6 options/targets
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

    // 2. Choice-grounded Antonym (`Among "A", "B", and "C", which word is the antonym/opposite of "X"?`)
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
      // Check reverse antonym lookup on each candidate option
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
      // Productive derivational antonym affix intersection against offered options (`ribbed` <-> `ribless`)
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

    // 3. Choice-grounded Hypernym / Category (`Each of "A", "B", "C" is a kind of what category: "X", "Y", or "Z"?`)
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
              // Closer hypernyms (smaller hitIdx) and higher-ranked senses score higher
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

    // 4. Choice-grounded Commonsense Predicate (`Which of these is typically used for storing food: "data", "home", or "can"?`)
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
        // Also check WordNet glosses on `opt` if ConceptNet triple score tied at 0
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
      if (normField === 'kb.currency' && cs.lookupCurrency?.(w, 'direction.in')) return true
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
    comparativeOf,
    lookupComparativeAxis,
    inverseComparativeOf,
    isQuantitativeVerb,
    storyDeltaOfVerb,
    classifyValueSemantics,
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
    extractSpatialEdgesFromText,
    lookupSpatialRelation,
    parseSpatialComplement,
    inferSpatialClosure,
    parseNarrativeTimeAnchor,
    indefiniteArticleFor,
    withIndefiniteArticle,
    formatCategoryNounPhrase: (term, opts = {}) => formatCategoryNounPhrase(term, {cs, looksPluralFn: looksPlural, ...opts}),
    formatSubjectWithArticle: (term, opts = {}) => formatSubjectWithArticle(term, {cs, looksPluralFn: looksPlural, ...opts}),
    lookupUnit,
    parseNumberToken,
    parseClockTime,
    formatClockMinutes,
    parseEntityDesignator,
    isEntityDesignator,
    unitDimensionOf,
    isFramingOrShellNoun,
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
