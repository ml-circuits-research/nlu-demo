// Unified semantic KnowledgeBase (`knowledgeBase`) API for vsaLLM.
// Hides all storage, SQLite, and commonsense triple details behind clean business APIs.
// Browser-bundleable: zero node: imports.

import * as grammar from './grammar.mjs'
import {
  UNIT_TABLE,
  COMPARATIVE_TABLE,
  lookupUnit,
  comparativeOf,
  parseNumberToken,
  parseQuantityPhrase,
  convertQuantity,
  humanizeNumber,
  humanizeQuantity
} from './units.mjs'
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

export {
  grammar,
  UNIT_TABLE,
  COMPARATIVE_TABLE,
  REASON_RELS,
  lookupUnit,
  comparativeOf,
  parseNumberToken,
  parseQuantityPhrase,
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
    else if (normField === 'kb.habitat') body = `${subj} lives in ${joined}.`
    else if (normField === 'kb.eats') body = `${subj} eats ${joined}.`
    else if (normField === 'kb.legs') body = `${subj} has ${joined} legs.`
    else if (normField === 'kb.sound') body = `${subj} makes a ${joined} sound.`
    else if (normField === 'kb.baby') body = `A young ${queryTerm.toLowerCase()} is called a ${joined}.`

    return {
      status: 'found',
      field: normField,
      subject: queryTerm,
      values,
      citations: [...citations],
      body
    }
  }

  return {
    commonsense: cs,
    catalog: cat,
    grammar,
    find,
    get: getFieldFromBatch,
    lookupCommonsense: (subject, rel = null) => cs.lookup(subject, rel),
    hasTerm: term => cs.hasTerm(term),
    comparativeOf,
    lookupUnit,
    parseNumberToken,
    parseQuantityPhrase,
    convertQuantity,
    humanizeQuantity,
    lemmatise: word => lemmatiseWord(word),
    singularOf: word => canonicalTerm(word, cs.terms, lemmatiseWord),
    close: () => cat.close?.()
  }
}
