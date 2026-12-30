// Closed-Class Algebraic & Phonological Schemas for `knowledgeBase` (`src/kb/lexicon.mjs`).
// Strictly closed-class grammatical/algebraic structures ONLY (`AGENTS.md` §3):
//   1. Closed-class personal attribute slot head nouns & booking price-tier protocol labels
//   2. ISO/CLDR currency symbols & unit aliases
//   3. Inverse comparative degree morphology (`older/younger`, `taller/shorter`, `longer/shorter`, etc.)
//   4. Closed-class `kb.*` protocol field relation cues & English indefinite-article `a`/`an` phonology
//   5. Kinship relational composition algebra & 2D/3D spatial vector algebra
// ZERO open-class word lists (occupations, pets, vehicles, foods, cuisines, venues, verbs, weekdays, months).
// Browser-bundleable: zero node: imports.

const freezeSet = list => Object.freeze(new Set(list))

// Closed-class personal attribute slot head nouns ("My hobby is cycling" -> field: 'hobby', owner: self;
// "My sister's job is nursing" -> field: 'work', owner: 'sister').
export const PERSONAL_ATTRIBUTE_NOUNS = Object.freeze({
  name: 'name',
  hobby: 'hobby',
  hobbies: 'hobby',
  pastime: 'hobby',
  job: 'work',
  work: 'work',
  occupation: 'work',
  profession: 'work',
  trade: 'work',
  career: 'work',
  age: 'age',
  pet: 'pet',
  goal: 'goal',
  aim: 'goal',
  ambition: 'goal',
  preference: 'preference',
  favorite: 'preference',
  favourite: 'preference',
  hometown: 'city',
  city: 'city',
  address: 'location',
  schedule: 'schedule',
  mood: 'feeling',
  feeling: 'feeling'
})

export const PRICE_RANGE_TERMS = Object.freeze({
  cheap: 'cheap',
  inexpensive: 'cheap',
  budget: 'cheap',
  affordable: 'cheap',
  moderate: 'moderate',
  moderately: 'moderate',
  'mid-range': 'moderate',
  midrange: 'moderate',
  expensive: 'expensive',
  pricey: 'expensive',
  upscale: 'expensive',
  'high-end': 'expensive',
  luxury: 'expensive'
})

export function parseNarrativeTimeAnchor(raw) {
  const s = String(raw ?? '').trim().toLowerCase().replace(/[.,;!?]+$/g, '').replace(/\s+/g, ' ')
  if (!s) return null
  if (/\bbefore\s+that\b|\bearlier\b|\bpreviously\b/.test(s)) return {relative: 'before_prev', label: s}
  if (/\bafter\s+that\b|\blater\b|\bafterwards\b/.test(s)) return {relative: 'after_prev', label: s}
  if (/\bday\s+before\s+yesterday\b/.test(s)) return {rank: 5, label: 'day before yesterday'}
  if (/\byesterday\s+morning\b/.test(s)) return {rank: 8, label: 'yesterday morning'}
  if (/\byesterday\s+afternoon\b/.test(s)) return {rank: 9, label: 'yesterday afternoon'}
  if (/\byesterday\s+evening\b|\blast\s+night\b/.test(s)) return {rank: 11, label: 'last night'}
  if (/\byesterday\b/.test(s)) return {rank: 10, label: 'yesterday'}
  if (/\bthis\s+morning\b|\bin\s+the\s+morning\b|^morning$/.test(s)) return {rank: 20, label: 'this morning'}
  if (/\bat\s+noon\b|^noon$/.test(s)) return {rank: 25, label: 'noon'}
  if (/\bthis\s+afternoon\b|\bin\s+the\s+afternoon\b|^afternoon$/.test(s)) return {rank: 30, label: 'this afternoon'}
  if (/\bthis\s+evening\b|\bin\s+the\s+evening\b|^evening$/.test(s)) return {rank: 40, label: 'this evening'}
  if (/\btonight\b|\bat\s+night\b|^night$/.test(s)) return {rank: 50, label: 'tonight'}
  if (/\btomorrow\b/.test(s)) return {rank: 60, label: 'tomorrow'}
  return null
}

export const CURRENCY_LEXICON = Object.freeze({
  euro: 'euro',
  euros: 'euro',
  eur: 'euro',
  '€': 'euro',
  dollar: 'dollar',
  dollars: 'dollar',
  usd: 'dollar',
  '$': 'dollar',
  cent: 'cent',
  cents: 'cent',
  gbp: 'pound',
  '£': 'pound',
  pence: 'penny',
  penny: 'penny',
  yen: 'yen',
  jpy: 'yen',
  franc: 'franc',
  francs: 'franc',
  chf: 'franc',
  krona: 'krona',
  kronor: 'krona',
  krone: 'krone',
  kroner: 'krone',
  zloty: 'zloty',
  zlote: 'zloty',
  pln: 'zloty',
  leu: 'leu',
  lei: 'leu',
  ron: 'leu',
  forint: 'forint',
  forints: 'forint',
  koruna: 'koruna',
  peso: 'peso',
  pesos: 'peso',
  rupee: 'rupee',
  rupees: 'rupee',
  lira: 'lira',
  dirham: 'dirham',
  dirhams: 'dirham',
  real: 'real',
  reais: 'real',
  won: 'won'
})

// Canonical inverse comparative degree pairs & axes in `knowledgeBase` (Opus §3.5).
// Polysemous comparatives such as `shorter` belong to BOTH `height` (inverse of `taller`)
// and `length` (inverse of `longer`), so qualitative comparative chains match either axis!
export const COMPARATIVE_AXIS_DEFS = Object.freeze([
  {
    axis: 'age',
    pos: ['old', 'older', 'oldest'],
    neg: ['young', 'younger', 'youngest'],
    canonicalInverse: {old: 'young', older: 'younger', oldest: 'youngest', young: 'old', younger: 'older', youngest: 'oldest'}
  },
  {
    axis: 'height',
    pos: ['tall', 'taller', 'tallest', 'high', 'higher', 'highest'],
    neg: ['short', 'shorter', 'shortest', 'low', 'lower', 'lowest'],
    canonicalInverse: {tall: 'short', taller: 'shorter', tallest: 'shortest', high: 'low', higher: 'lower', highest: 'lowest', short: 'tall', shorter: 'taller', shortest: 'tallest', low: 'high', lower: 'higher', lowest: 'highest'}
  },
  {
    axis: 'length',
    pos: ['long', 'longer', 'longest'],
    neg: ['short', 'shorter', 'shortest', 'brief', 'briefer', 'briefest'],
    canonicalInverse: {long: 'short', longer: 'shorter', longest: 'shortest', short: 'long', shorter: 'longer', shortest: 'longest', brief: 'long', briefer: 'longer', briefest: 'longest'}
  },
  {
    axis: 'distance',
    pos: ['far', 'farther', 'farthest', 'further', 'furthest'],
    neg: ['close', 'closer', 'closest', 'near', 'nearer', 'nearest'],
    canonicalInverse: {far: 'close', farther: 'closer', farthest: 'closest', further: 'closer', furthest: 'closest', close: 'far', closer: 'farther', closest: 'farthest', near: 'far', nearer: 'farther', nearest: 'farthest'}
  },
  {
    axis: 'width',
    pos: ['wide', 'wider', 'widest'],
    neg: ['narrow', 'narrower', 'narrowest'],
    canonicalInverse: {wide: 'narrow', wider: 'narrower', widest: 'narrowest', narrow: 'wide', narrower: 'wider', narrowest: 'widest'}
  },
  {
    axis: 'depth',
    pos: ['deep', 'deeper', 'deepest'],
    neg: ['shallow', 'shallower', 'shallowest'],
    canonicalInverse: {deep: 'shallow', deeper: 'shallower', deepest: 'shallowest', shallow: 'deep', shallower: 'deeper', shallowest: 'deepest'}
  },
  {
    axis: 'weight',
    pos: ['heavy', 'heavier', 'heaviest'],
    neg: ['light', 'lighter', 'lightest'],
    canonicalInverse: {heavy: 'light', heavier: 'lighter', heaviest: 'lightest', light: 'heavy', lighter: 'heavier', lightest: 'heaviest'}
  },
  {
    axis: 'speed',
    pos: ['fast', 'faster', 'fastest', 'quick', 'quicker', 'quickest', 'rapid'],
    neg: ['slow', 'slower', 'slowest'],
    canonicalInverse: {fast: 'slow', faster: 'slower', fastest: 'slowest', quick: 'slow', quicker: 'slower', quickest: 'slowest', slow: 'fast', slower: 'faster', slowest: 'fastest'}
  },
  {
    axis: 'time',
    pos: ['early', 'earlier', 'earliest', 'before', 'sooner'],
    neg: ['late', 'later', 'latest', 'after'],
    canonicalInverse: {early: 'late', earlier: 'later', earliest: 'latest', before: 'after', sooner: 'later', late: 'early', later: 'earlier', latest: 'earliest', after: 'before'}
  },
  {
    axis: 'quantity',
    pos: ['more', 'most'],
    neg: ['less', 'fewer', 'least', 'fewest'],
    canonicalInverse: {more: 'less', most: 'least', less: 'more', fewer: 'more', least: 'most', fewest: 'most'}
  },
  {
    axis: 'size',
    pos: ['large', 'larger', 'largest', 'big', 'bigger', 'biggest'],
    neg: ['small', 'smaller', 'smallest', 'tiny', 'tinier', 'tiniest'],
    canonicalInverse: {large: 'small', larger: 'smaller', largest: 'smallest', big: 'small', bigger: 'smaller', biggest: 'smallest', small: 'large', smaller: 'larger', smallest: 'largest', tiny: 'large', tinier: 'larger'}
  },
  {
    axis: 'temperature',
    pos: ['warm', 'warmer', 'warmest', 'hot', 'hotter', 'hottest'],
    neg: ['cool', 'cooler', 'coolest', 'cold', 'colder', 'coldest'],
    canonicalInverse: {warm: 'cool', warmer: 'cooler', warmest: 'coolest', hot: 'cold', hotter: 'colder', hottest: 'coldest', cool: 'warm', cooler: 'warmer', coolest: 'warmest', cold: 'hot', colder: 'hotter', coldest: 'hottest'}
  },
  {
    axis: 'cost',
    pos: ['pricier', 'priciest', 'expensive', 'costly', 'costlier', 'costliest'],
    neg: ['cheap', 'cheaper', 'cheapest', 'inexpensive'],
    canonicalInverse: {pricier: 'cheaper', priciest: 'cheapest', expensive: 'cheap', costly: 'cheap', costlier: 'cheaper', costliest: 'cheapest', cheap: 'expensive', cheaper: 'pricier', cheapest: 'priciest', inexpensive: 'expensive'}
  },
  {
    axis: 'volume',
    pos: ['full', 'fuller', 'fullest'],
    neg: ['empty', 'emptier', 'emptiest'],
    canonicalInverse: {full: 'empty', fuller: 'emptier', fullest: 'emptiest', empty: 'full', emptier: 'fuller', emptiest: 'fullest'}
  }
])

const COMPARATIVE_BY_WORD = (() => {
  const map = new Map()
  for (const def of COMPARATIVE_AXIS_DEFS) {
    for (const [sign, words] of [[1, def.pos], [-1, def.neg]]) {
      for (const w of words) {
        const prev = map.get(w)
        if (!prev) {
          map.set(w, {
            word: w,
            primaryAxis: def.axis,
            axes: [def.axis],
            signByAxis: {[def.axis]: sign},
            sign,
            inverse: def.canonicalInverse[w] ?? null
          })
        } else {
          if (!prev.axes.includes(def.axis)) prev.axes.push(def.axis)
          prev.signByAxis[def.axis] = sign
        }
      }
    }
  }
  return map
})()

export function lookupComparativeAxis(rawWord, rel = 'more_than') {
  const clean = String(rawWord ?? '').trim().toLowerCase().replace(/^more\s+|^less\s+/, m => m)
  const isLessRel = String(rel ?? '').replace(/^rel\./, '') === 'less_than'
  const flip = isLessRel ? -1 : 1
  if (!clean) {
    return {primaryAxis: 'degree', axes: ['degree'], sign: flip, signByAxis: {degree: flip}, label: '', inverse: null}
  }
  if (clean.startsWith('more ')) {
    const adj = clean.slice(5).trim()
    const base = COMPARATIVE_BY_WORD.get(adj)
    if (base) {
      const signByAxis = Object.fromEntries(Object.entries(base.signByAxis).map(([a, s]) => [a, s * flip]))
      return {primaryAxis: base.primaryAxis, axes: [...base.axes], sign: base.sign * flip, signByAxis, label: clean, inverse: base.inverse}
    }
  }
  if (clean.startsWith('less ')) {
    const adj = clean.slice(5).trim()
    const base = COMPARATIVE_BY_WORD.get(adj)
    if (base) {
      const signByAxis = Object.fromEntries(Object.entries(base.signByAxis).map(([a, s]) => [a, -s * flip]))
      return {primaryAxis: base.primaryAxis, axes: [...base.axes], sign: -base.sign * flip, signByAxis, label: clean, inverse: adj}
    }
  }
  const hit = COMPARATIVE_BY_WORD.get(clean)
  if (hit) {
    const signByAxis = Object.fromEntries(Object.entries(hit.signByAxis).map(([a, s]) => [a, s * flip]))
    return {
      primaryAxis: hit.primaryAxis,
      axes: [...hit.axes],
      sign: hit.sign * flip,
      signByAxis,
      label: clean,
      inverse: hit.inverse
    }
  }
  const stem = clean.length > 3 && clean.endsWith('er') ? clean.slice(0, -2) : clean
  return {
    primaryAxis: stem,
    axes: [stem],
    sign: flip,
    signByAxis: {[stem]: flip},
    label: clean,
    inverse: null
  }
}

export function inverseComparativeOf(word) {
  return COMPARATIVE_BY_WORD.get(String(word ?? '').trim().toLowerCase())?.inverse ?? null
}

// Closed-class protocol field relation cues for `knowledge-get` Relation Guard (Opus §3.7).
export const KB_FIELD_LEXICAL_CUES = Object.freeze({
  'kb.capital': freezeSet(['capital', 'capitals', 'seat']),
  'kb.country': freezeSet(['country', 'countries', 'nation', 'where', 'located', 'part', 'continent', 'state', 'in']),
  'kb.population': freezeSet(['population', 'people', 'inhabitants', 'residents', 'many', 'populous', 'live', 'size']),
  'kb.currency': freezeSet(['currency', 'currencies', 'money', 'coin', 'coins', 'pay', 'paid', 'tender', 'banknote', 'spend']),
  'kb.legs': freezeSet(['leg', 'legs', 'foot', 'feet', 'limb', 'limbs', 'walk']),
  'kb.eats': freezeSet(['eat', 'eats', 'eating', 'diet', 'food', 'feed', 'feeds', 'prey', 'consume', 'herbivore', 'carnivore']),
  'kb.habitat': freezeSet(['habitat', 'habitats', 'live', 'lives', 'living', 'where', 'home', 'environment', 'found', 'dwell', 'native']),
  'kb.sound': freezeSet(['sound', 'sounds', 'noise', 'call', 'calls', 'say', 'says', 'voice', 'cry']),
  'kb.baby': freezeSet(['baby', 'babies', 'young', 'offspring', 'called', 'juvenile', 'infant', 'newborn']),
  'kb.next': freezeSet(['next', 'after', 'follow', 'follows', 'following', 'succeed', 'comes', 'come', 'before', 'day', 'month', 'number'])
})

export function indefiniteArticleFor(rawPhrase) {
  const first = String(rawPhrase ?? '')
    .trim()
    .toLowerCase()
    .replace(/^[^a-z0-9]+/, '')
    .split(/[\s-]+/)[0]
  if (!first) return 'a'
  if (/^(?:hour|hours|honest|honor|honour|heir)\b/.test(first)) return 'an'
  if (/^(?:one|once|uni(?:vers|form|on|que|t)|use|user|usu|euro|ewe)\b/.test(first)) return 'a'
  if (/^[aeiou]/.test(first)) return 'an'
  return 'a'
}

function isMassNounViaKb(head, {cs = null, isMassFn = null} = {}) {
  if (!head) return false
  if (typeof isMassFn === 'function' && isMassFn(head)) return true
  if (!cs?.lookup) return false
  const q = [head]
  const seen = new Set([head])
  for (let hop = 0; hop < 2 && q.length; hop++) {
    const nextQ = []
    for (const cur of q) {
      for (const t of cs.lookup(cur) ?? []) {
        if (t.polarity <= 0 || (t.rel !== 'is_a' && t.rel !== 'has_prop')) continue
        const obj = String(t.object ?? '').trim().toLowerCase()
        if (!obj) continue
        if (
          obj === 'substance' ||
          obj === 'matter' ||
          obj === 'liquid' ||
          obj === 'fluid' ||
          obj === 'gas' ||
          obj === 'metal' ||
          obj === 'furnishing' ||
          obj === 'data'
        ) {
          return true
        }
        if (t.rel === 'is_a' && !seen.has(obj)) {
          seen.add(obj)
          nextQ.push(obj)
        }
      }
    }
    q.splice(0, q.length, ...nextQ)
  }
  return false
}

export function withIndefiniteArticle(rawPhrase, opts = {}) {
  const clean = String(rawPhrase ?? '').trim()
  if (!clean) return ''
  if (/^(?:a|an|the|some|any|my|your|his|her|our|their)\b/i.test(clean)) return clean
  const head = clean.toLowerCase().split(/\s+/).at(-1)
  if (isMassNounViaKb(head, opts)) return clean
  return `${indefiniteArticleFor(clean)} ${clean}`
}

export function formatCategoryNounPhrase(rawPhrase, {cs = null, looksPluralFn = null, isMassFn = null} = {}) {
  const clean = String(rawPhrase ?? '').trim()
  if (!clean) return ''
  if (/^(?:a|an|the)\s+/i.test(clean)) return clean
  const low = clean.toLowerCase()
  const head = low.split(/\s+/).at(-1)
  const isPlural = looksPluralFn ? looksPluralFn(head) : /[^s]s$/u.test(head) && !/(?:us|is|ss)$/u.test(head)
  if (isPlural || isMassNounViaKb(head, {cs, isMassFn})) return clean
  return `${indefiniteArticleFor(clean)} ${clean}`
}

export function formatSubjectWithArticle(rawTerm, {cs = null, isProper = false, looksPluralFn = null, isMassFn = null} = {}) {
  const clean = String(rawTerm ?? '').trim()
  if (!clean) return 'It'
  if (/^(?:a|an|the)\s+/i.test(clean)) {
    return clean[0].toUpperCase() + clean.slice(1)
  }
  const low = clean.toLowerCase()
  const head = low.split(/\s+/).at(-1)
  const properByCase = isProper || (clean.length > 1 && /^[A-Z]/.test(clean) && Boolean(cs?.capitalCityOf?.(low) || cs?.capitalCountryOf?.(low)))
  if (properByCase || cs?.capitalCityOf?.(low) || cs?.capitalCountryOf?.(low)) {
    return clean[0].toUpperCase() + clean.slice(1)
  }
  const isPlural = looksPluralFn ? looksPluralFn(head) : /[^s]s$/u.test(head) && !/(?:us|is|ss)$/u.test(head)
  if (isPlural || isMassNounViaKb(head, {cs, isMassFn})) {
    return clean[0].toUpperCase() + clean.slice(1)
  }
  if (cs) {
    const triples = cs.lookup?.(low, 'is_a') ?? []
    if (triples.some(t => t.polarity > 0 && (t.object === 'city' || t.object === 'country'))) {
      return clean[0].toUpperCase() + clean.slice(1)
    }
  }
  const art = indefiniteArticleFor(low)
  return `${art[0].toUpperCase() + art.slice(1)} ${low}`
}

// ============================================================================
// Kinship Relational Schema & Multi-Hop Algebra (`knowledgeBase` Lexicon)
// Convention: edge `(A, baseRel, B)` means `A` is the `baseRel` of `B`
// (e.g. "Alice is Bob's mother" -> A="Alice", base="parent", B="Bob", gender(Alice)="F").
// ============================================================================

export const KINSHIP_ROLE_LABELS = Object.freeze({
  parent: {F: 'mother', M: 'father', neutral: 'parent', inverse: 'child'},
  child: {F: 'daughter', M: 'son', neutral: 'child', inverse: 'parent'},
  sibling: {F: 'sister', M: 'brother', neutral: 'sibling', inverse: 'sibling'},
  grandparent: {F: 'grandmother', M: 'grandfather', neutral: 'grandparent', inverse: 'grandchild'},
  grandchild: {F: 'granddaughter', M: 'grandson', neutral: 'grandchild', inverse: 'grandparent'},
  'great-grandparent': {F: 'great-grandmother', M: 'great-grandfather', neutral: 'great-grandparent', inverse: 'great-grandchild'},
  'great-grandchild': {F: 'great-granddaughter', M: 'great-grandson', neutral: 'great-grandchild', inverse: 'great-grandparent'},
  pibling: {F: 'aunt', M: 'uncle', neutral: 'aunt or uncle', inverse: 'nibling'},
  nibling: {F: 'niece', M: 'nephew', neutral: 'niece or nephew', inverse: 'pibling'},
  'great-pibling': {F: 'great-aunt', M: 'great-uncle', neutral: 'great-aunt or great-uncle', inverse: 'great-nibling'},
  'great-nibling': {F: 'great-niece', M: 'great-nephew', neutral: 'great-niece or great-nephew', inverse: 'great-pibling'},
  cousin: {F: 'cousin', M: 'cousin', neutral: 'cousin', inverse: 'cousin'},
  spouse: {F: 'wife', M: 'husband', neutral: 'spouse', inverse: 'spouse'},
  'parent-in-law': {F: 'mother-in-law', M: 'father-in-law', neutral: 'parent-in-law', inverse: 'child-in-law'},
  'child-in-law': {F: 'daughter-in-law', M: 'son-in-law', neutral: 'child-in-law', inverse: 'parent-in-law'},
  'sibling-in-law': {F: 'sister-in-law', M: 'brother-in-law', neutral: 'sibling-in-law', inverse: 'sibling-in-law'}
})

const KINSHIP_WORD_ENTRIES = [
  ['parent', 'parent', null],
  ['parents', 'parent', null],
  ['mother', 'parent', 'F'],
  ['mom', 'parent', 'F'],
  ['mum', 'parent', 'F'],
  ['father', 'parent', 'M'],
  ['dad', 'parent', 'M'],
  ['child', 'child', null],
  ['children', 'child', null],
  ['daughter', 'child', 'F'],
  ['son', 'child', 'M'],
  ['sibling', 'sibling', null],
  ['siblings', 'sibling', null],
  ['sister', 'sibling', 'F'],
  ['brother', 'sibling', 'M'],
  ['grandparent', 'grandparent', null],
  ['grandparents', 'grandparent', null],
  ['grandmother', 'grandparent', 'F'],
  ['grandma', 'grandparent', 'F'],
  ['grandfather', 'grandparent', 'M'],
  ['grandpa', 'grandparent', 'M'],
  ['grandchild', 'grandchild', null],
  ['grandchildren', 'grandchild', null],
  ['granddaughter', 'grandchild', 'F'],
  ['grandson', 'grandchild', 'M'],
  ['great-grandparent', 'great-grandparent', null],
  ['great grandparent', 'great-grandparent', null],
  ['great-grandmother', 'great-grandparent', 'F'],
  ['great grandmother', 'great-grandparent', 'F'],
  ['great-grandfather', 'great-grandparent', 'M'],
  ['great grandfather', 'great-grandparent', 'M'],
  ['great-grandchild', 'great-grandchild', null],
  ['great grandchild', 'great-grandchild', null],
  ['great-granddaughter', 'great-grandchild', 'F'],
  ['great granddaughter', 'great-grandchild', 'F'],
  ['great-grandson', 'great-grandchild', 'M'],
  ['great grandson', 'great-grandchild', 'M'],
  ['aunt', 'pibling', 'F'],
  ['uncle', 'pibling', 'M'],
  ['niece', 'nibling', 'F'],
  ['nephew', 'nibling', 'M'],
  ['great-aunt', 'great-pibling', 'F'],
  ['great aunt', 'great-pibling', 'F'],
  ['grandaunt', 'great-pibling', 'F'],
  ['great-uncle', 'great-pibling', 'M'],
  ['great uncle', 'great-pibling', 'M'],
  ['granduncle', 'great-pibling', 'M'],
  ['great-niece', 'great-nibling', 'F'],
  ['great niece', 'great-nibling', 'F'],
  ['grandniece', 'great-nibling', 'F'],
  ['great-nephew', 'great-nibling', 'M'],
  ['great nephew', 'great-nibling', 'M'],
  ['grandnephew', 'great-nibling', 'M'],
  ['cousin', 'cousin', null],
  ['cousins', 'cousin', null],
  ['spouse', 'spouse', null],
  ['partner', 'spouse', null],
  ['married', 'spouse', null],
  ['wife', 'spouse', 'F'],
  ['husband', 'spouse', 'M'],
  ['parent-in-law', 'parent-in-law', null],
  ['mother-in-law', 'parent-in-law', 'F'],
  ['mother in law', 'parent-in-law', 'F'],
  ['father-in-law', 'parent-in-law', 'M'],
  ['father in law', 'parent-in-law', 'M'],
  ['child-in-law', 'child-in-law', null],
  ['daughter-in-law', 'child-in-law', 'F'],
  ['daughter in law', 'child-in-law', 'F'],
  ['son-in-law', 'child-in-law', 'M'],
  ['son in law', 'child-in-law', 'M'],
  ['sibling-in-law', 'sibling-in-law', null],
  ['sister-in-law', 'sibling-in-law', 'F'],
  ['sister in law', 'sibling-in-law', 'F'],
  ['brother-in-law', 'sibling-in-law', 'M'],
  ['brother in law', 'sibling-in-law', 'M']
]

const KINSHIP_BY_TERM = new Map(
  KINSHIP_WORD_ENTRIES.map(([word, base, gender]) => [
    word,
    Object.freeze({
      word,
      base,
      gender,
      inverseBase: KINSHIP_ROLE_LABELS[base].inverse
    })
  ])
)

const KINSHIP_COMPOSITION_MAP = Object.freeze({
  'parent|parent': 'grandparent',
  'parent|grandparent': 'great-grandparent',
  'grandparent|parent': 'great-grandparent',
  'child|child': 'grandchild',
  'child|grandchild': 'great-grandchild',
  'grandchild|child': 'great-grandchild',
  'sibling|sibling': 'sibling',
  'child|parent': 'sibling',
  'parent|child': 'spouse',
  'parent|sibling': 'parent',
  'grandparent|sibling': 'grandparent',
  'sibling|child': 'child',
  'sibling|grandchild': 'grandchild',
  'sibling|parent': 'pibling',
  'pibling|sibling': 'pibling',
  'parent|pibling': 'grandparent',
  'sibling|grandparent': 'great-pibling',
  'pibling|parent': 'great-pibling',
  'child|sibling': 'nibling',
  'sibling|nibling': 'nibling',
  'grandchild|sibling': 'great-nibling',
  'child|nibling': 'great-nibling',
  'nibling|child': 'grandchild',
  'child|pibling': 'cousin',
  'nibling|parent': 'cousin',
  'sibling|cousin': 'cousin',
  'cousin|sibling': 'cousin',
  'spouse|parent': 'parent',
  'spouse|grandparent': 'grandparent',
  'spouse|pibling': 'pibling',
  'child|spouse': 'child',
  'grandchild|spouse': 'grandchild',
  'parent|spouse': 'parent-in-law',
  'spouse|child': 'child-in-law',
  'sibling|spouse': 'sibling-in-law',
  'spouse|sibling': 'sibling-in-law'
})

export function lookupKinshipTerm(raw) {
  let clean = String(raw ?? '')
    .trim()
    .toLowerCase()
    .replace(/^(?:the|a|an|my|your|his|her|our|their)\s+/i, '')
    .replace(/\s+(?:of|to)$/i, '')
    .replace(/\s+/g, ' ')
  clean = clean.replace(/^(?:older|elder|younger|little|big|twin|eldest|oldest|youngest)\s+/, '')
  return KINSHIP_BY_TERM.get(clean) ?? null
}

export function formatKinshipLabel(base, gender = null) {
  const spec = KINSHIP_ROLE_LABELS[base]
  if (!spec) return base
  if (gender === 'F') return spec.F
  if (gender === 'M') return spec.M
  return spec.neutral
}

export function composeKinshipPair(r1, r2) {
  return KINSHIP_COMPOSITION_MAP[`${r1}|${r2}`] ?? null
}

export function inferKinshipClosure(seedEdges, maxHops = 5) {
  const norm = s => String(s ?? '').trim().toLowerCase()
  const displayByKey = new Map()
  const genderByKey = new Map()
  const bestRel = new Map()

  const recordPerson = (key, raw, gender = null) => {
    if (raw && (!displayByKey.has(key) || /^[A-Z]/.test(raw))) displayByKey.set(key, raw)
    if (gender && !genderByKey.has(key)) genderByKey.set(key, gender)
  }

  const addRel = (a, b, base, hops, steps) => {
    if (!a || !b || a === b || !KINSHIP_ROLE_LABELS[base]) return false
    const k = `${a}|${b}`
    const prev = bestRel.get(k)
    if (prev && prev.hops <= hops) return false
    bestRel.set(k, {from: a, to: b, base, hops, steps})
    return true
  }

  for (const e of seedEdges ?? []) {
    const a = norm(e.from)
    const b = norm(e.to)
    if (!a || !b || a === b) continue
    recordPerson(a, e.rawFrom || e.from, e.fromGender || null)
    recordPerson(b, e.rawTo || e.to, e.toGender || null)
    const stepText = e.step || `${e.rawFrom || e.from} is ${formatKinshipLabel(e.base, e.fromGender)} of ${e.rawTo || e.to}`
    addRel(a, b, e.base, 1, [stepText])
    const inv = KINSHIP_ROLE_LABELS[e.base]?.inverse
    if (inv) addRel(b, a, inv, 1, [stepText])
  }

  for (let hop = 2; hop <= maxHops; hop++) {
    const snapshot = [...bestRel.values()]
    let changed = false
    for (const r1 of snapshot) {
      for (const r2 of snapshot) {
        if (r1.to !== r2.from || r1.from === r2.to) continue
        const totalHops = r1.hops + r2.hops
        if (totalHops > maxHops) continue
        const composed = composeKinshipPair(r1.base, r2.base)
        if (!composed) continue
        const mergedSteps = [...new Set([...r1.steps, ...r2.steps])]
        if (addRel(r1.from, r2.to, composed, totalHops, mergedSteps)) changed = true
        const inv = KINSHIP_ROLE_LABELS[composed]?.inverse
        if (inv && addRel(r2.to, r1.from, inv, totalHops, mergedSteps)) changed = true
      }
    }
    if (!changed) break
  }

  return {
    relations: bestRel,
    displayByKey,
    genderByKey,
    queryPair(aRaw, bRaw) {
      const a = norm(aRaw)
      const b = norm(bRaw)
      const hit = bestRel.get(`${a}|${b}`)
      if (!hit) return null
      const gender = genderByKey.get(a) ?? null
      return {
        ...hit,
        gender,
        label: formatKinshipLabel(hit.base, gender),
        displayFrom: displayByKey.get(a) || aRaw,
        displayTo: displayByKey.get(b) || bRaw
      }
    },
    matchesRole(aRaw, bRaw, askedKinWord) {
      const spec = lookupKinshipTerm(askedKinWord)
      if (!spec) return {matched: false, reason: 'not-kinship'}
      const rel = this.queryPair(aRaw, bRaw)
      if (!rel) return {matched: false, verdict: 'unknown'}
      if (rel.base !== spec.base) {
        return {matched: true, verdict: 'no', actual: rel}
      }
      if (spec.gender && rel.gender && spec.gender !== rel.gender) {
        return {matched: true, verdict: 'no', actual: rel}
      }
      return {matched: true, verdict: 'yes', actual: rel}
    },
    findRelativesOf(targetRaw, askedKinWord) {
      const spec = lookupKinshipTerm(askedKinWord)
      if (!spec) return []
      const b = norm(targetRaw)
      const out = []
      for (const rel of bestRel.values()) {
        if (rel.to !== b || rel.base !== spec.base) continue
        const g = genderByKey.get(rel.from) ?? null
        if (spec.gender && g && spec.gender !== g) continue
        out.push({
          ...rel,
          gender: g,
          label: formatKinshipLabel(rel.base, g),
          displayFrom: displayByKey.get(rel.from) || rel.from,
          displayTo: displayByKey.get(b) || targetRaw
        })
      }
      return out.sort((x, y) => x.hops - y.hops)
    }
  }
}

// ============================================================================
// 2D / 3D Spatial & Containment Relational Algebra (`knowledgeBase` Lexicon)
// ============================================================================

export function canonicalizeSpatialEntity(raw) {
  let s = String(raw ?? '')
    .trim()
    .replace(/^[.,;:!?()[\]{}"'“”‘’]+|[.,;:!?()[\]{}"'“”‘’]+$/g, '')
    .replace(/\s+/g, ' ')
  s = s.replace(/^(?:the|a|an)\s+/i, '').trim()
  const wrapper = s.match(
    /^(?:(?:object|entity|item|node|point|agent|letter|marker)\s+(?:labeled|labelled|named|called)\s+|(?:agent|object|entity|letter)\s+)([A-Za-z0-9]{1,4})$/i
  )
  if (wrapper) return wrapper[1]
  const namedBox = s.match(/^(?:another\s+)?(box|block|circle|triangle|square|rectangle)\s+(?:named|called|labeled|labelled)\s+([A-Za-z0-9]+)$/i)
  if (namedBox) return `${namedBox[1]} ${namedBox[2]}`
  return s
}

export const SPATIAL_RELATION_DEFS = Object.freeze([
  {canonical: 'left', phrases: ['left', "9 o'clock"], kind: 'vector', vec: {dx: -1, dy: 0, dz: 0, dew: 0, dns: 0}, inverse: 'right', display: 'to the left of'},
  {canonical: 'right', phrases: ['right', "3 o'clock"], kind: 'vector', vec: {dx: 1, dy: 0, dz: 0, dew: 0, dns: 0}, inverse: 'left', display: 'to the right of'},
  {canonical: 'above', phrases: ['above', 'top', 'over', 'higher than', "12 o'clock"], kind: 'vector', vec: {dx: 0, dy: 1, dz: 0, dew: 0, dns: 0}, inverse: 'below', display: 'above'},
  {canonical: 'below', phrases: ['below', 'bottom', 'under', 'beneath', 'underneath', 'lower than', "6 o'clock"], kind: 'vector', vec: {dx: 0, dy: -1, dz: 0, dew: 0, dns: 0}, inverse: 'above', display: 'below'},
  {canonical: 'upper-left', phrases: ['upper-left', 'top-left', "10 o'clock", "11 o'clock"], kind: 'vector', vec: {dx: -1, dy: 1, dz: 0, dew: 0, dns: 0}, inverse: 'lower-right', display: 'upper-left'},
  {canonical: 'upper-right', phrases: ['upper-right', 'top-right', "1 o'clock", "2 o'clock"], kind: 'vector', vec: {dx: 1, dy: 1, dz: 0, dew: 0, dns: 0}, inverse: 'lower-left', display: 'upper-right'},
  {canonical: 'lower-left', phrases: ['lower-left', 'bottom-left', "7 o'clock", "8 o'clock"], kind: 'vector', vec: {dx: -1, dy: -1, dz: 0, dew: 0, dns: 0}, inverse: 'upper-right', display: 'lower-left'},
  {canonical: 'lower-right', phrases: ['lower-right', 'bottom-right', "4 o'clock", "5 o'clock"], kind: 'vector', vec: {dx: 1, dy: -1, dz: 0, dew: 0, dns: 0}, inverse: 'upper-left', display: 'lower-right'},
  {canonical: 'overlap', phrases: ['overlap', 'overlapping', 'overlapping with', 'same position as', 'same place as'], kind: 'vector', vec: {dx: 0, dy: 0, dz: 0, dew: 0, dns: 0}, inverse: 'overlap', display: 'overlap'},
  {canonical: 'front', phrases: ['front', 'in front', 'ahead'], kind: 'vector', vec: {dx: 0, dy: 0, dz: 1, dew: 0, dns: 0}, inverse: 'behind', display: 'in front of'},
  {canonical: 'behind', phrases: ['behind', 'in back', 'back'], kind: 'vector', vec: {dx: 0, dy: 0, dz: -1, dew: 0, dns: 0}, inverse: 'front', display: 'behind'},
  {canonical: 'north', phrases: ['north'], kind: 'vector', vec: {dx: 0, dy: 0, dz: 0, dew: 0, dns: 1}, inverse: 'south', display: 'north of'},
  {canonical: 'south', phrases: ['south'], kind: 'vector', vec: {dx: 0, dy: 0, dz: 0, dew: 0, dns: -1}, inverse: 'north', display: 'south of'},
  {canonical: 'east', phrases: ['east'], kind: 'vector', vec: {dx: 0, dy: 0, dz: 0, dew: 1, dns: 0}, inverse: 'west', display: 'east of'},
  {canonical: 'west', phrases: ['west'], kind: 'vector', vec: {dx: 0, dy: 0, dz: 0, dew: -1, dns: 0}, inverse: 'east', display: 'west of'},
  {canonical: 'northeast', phrases: ['northeast', 'north-east'], kind: 'vector', vec: {dx: 0, dy: 0, dz: 0, dew: 1, dns: 1}, inverse: 'southwest', display: 'northeast of'},
  {canonical: 'northwest', phrases: ['northwest', 'north-west'], kind: 'vector', vec: {dx: 0, dy: 0, dz: 0, dew: -1, dns: 1}, inverse: 'southeast', display: 'northwest of'},
  {canonical: 'southeast', phrases: ['southeast', 'south-east'], kind: 'vector', vec: {dx: 0, dy: 0, dz: 0, dew: 1, dns: -1}, inverse: 'northwest', display: 'southeast of'},
  {canonical: 'southwest', phrases: ['southwest', 'south-west'], kind: 'vector', vec: {dx: 0, dy: 0, dz: 0, dew: -1, dns: -1}, inverse: 'northeast', display: 'southwest of'},
  {canonical: 'inside', phrases: ['inside', 'within', 'inside and touching'], kind: 'containment', sign: 1, inverse: 'contains', display: 'inside'},
  {canonical: 'outside', phrases: ['outside', 'disconnected', 'disconnected from'], kind: 'containment', sign: -1, inverse: 'outside', display: 'outside'}
])

const SPATIAL_BY_PHRASE = (() => {
  const map = new Map()
  for (const def of SPATIAL_RELATION_DEFS) {
    map.set(def.canonical, def)
    for (const p of def.phrases) map.set(p, def)
  }
  return map
})()

function normalizeSpatialDirectionSpan(raw) {
  let s = String(raw ?? '')
    .trim()
    .toLowerCase()
    .replace(/’/g, "'")
    .replace(/\s+/g, ' ')
  if (!s) return ''
  s = s.replace(/^(?:(?:diagonally|horizontally|vertically|directly|immediately|slightly)\s+)+/, '')
  s = s.replace(/^(?:at|to|on|in)\s+the\s+/, '')
  s = s.replace(/^on\s+(?=top\b|bottom\b)/, '')
  s = s.replace(/\s+(?:of|to|from)$/, '')
  s = s.replace(/\s+side$/, '')
  s = s.replace(/\b(upper|lower|top|bottom|north|south)\s+(left|right|east|west)\b/g, '$1-$2')
  const vh = s.match(/^(above|over|higher|upper|top|below|under|lower|bottom)\s+and\s+(?:(?:diagonally|slightly)\s+)?(?:(?:to|on)\s+the\s+)?(left|right)(?:\s+side)?$/)
  if (vh) {
    return `${['above', 'over', 'higher', 'upper', 'top'].includes(vh[1]) ? 'upper' : 'lower'}-${vh[2]}`
  }
  const hv = s.match(/^(?:(?:to|on)\s+the\s+)?(left|right)(?:\s+side)?(?:\s+of)?\s+and\s+(?:(?:diagonally|slightly)\s+)?(above|over|higher|upper|top|below|under|lower|bottom)$/)
  if (hv) {
    return `${['above', 'over', 'higher', 'upper', 'top'].includes(hv[2]) ? 'upper' : 'lower'}-${hv[1]}`
  }
  return s
}

export function lookupSpatialRelation(raw) {
  const clean = normalizeSpatialDirectionSpan(raw)
  if (!clean) return null
  return SPATIAL_BY_PHRASE.get(clean) ?? null
}

export function clockHourToSpatialRelation(h1, h2 = null) {
  const h = h2 !== null ? (Number(h1) + Number(h2)) / 2 : Number(h1)
  if (!Number.isFinite(h) || h <= 0 || h > 12) return null
  if (h === 12) return lookupSpatialRelation('above')
  if (h > 0 && h < 3) return lookupSpatialRelation('upper-right')
  if (h === 3) return lookupSpatialRelation('right')
  if (h > 3 && h < 6) return lookupSpatialRelation('lower-right')
  if (h === 6) return lookupSpatialRelation('below')
  if (h > 6 && h < 9) return lookupSpatialRelation('lower-left')
  if (h === 9) return lookupSpatialRelation('left')
  if (h > 9 && h < 12) return lookupSpatialRelation('upper-left')
  return null
}

export function parseSpatialComplement(rawText) {
  let clean = String(rawText ?? '')
    .trim()
    .replace(/[.,;!?]+$/g, '')
    .replace(/,?\s+too$/i, '')
    .replace(/^(?:on\s+the\s+same\s+(?:horizontal|vertical)\s+plane\s+)?(?:positioned|placed|located|situated|sitting|standing|lying|directly|immediately)\s+/i, '')
    .replace(/^on\s+the\s+same\s+(?:horizontal|vertical)\s+plane\s+(?:directly\s+)?/i, '')
    .replace(/\s+(?:with\s+a\s+small\s+gap\s+between\s+them|and\s+is\s+on\s+the\s+same\s+(?:horizontal|vertical)\s+plane|at\s+(?:approximately\s+|about\s+)?an?\s+(?:angle\s+of\s+(?:about\s+|approximately\s+)?)?45[- ]degrees?(?:\s+angle)?)$/i, '')
    .trim()

  const angleCorner = clean.match(
    /^at\s+an?\s+45[- ]degrees?\s+angle\s+(?:to|from|of)\s+(.+?)\s*,\s*in\s+the\s+(upper|lower|top|bottom)[-\s]*(left|right)(?:hand)?\s+corner$/i
  )
  if (angleCorner) {
    const v = angleCorner[2].toLowerCase()
    const h = angleCorner[3].toLowerCase()
    const dir = (v === 'upper' || v === 'top' ? 'upper-' : 'lower-') + h
    return {spatial: lookupSpatialRelation(dir), object: canonicalizeSpatialEntity(angleCorner[1])}
  }

  const clkRel = clean.match(
    /^(?:at\s+)?(?:the\s+)?(\d{1,2})(?:\s*(?:o['’]clock|position))?(?:\s+position)?(?:\s+of\s+a\s+clock\s+face)?\s+(?:relative\s+to|from|of)\s+(.+)$/i
  )
  if (clkRel) {
    const sp = clockHourToSpatialRelation(Number(clkRel[1]))
    if (sp) return {spatial: sp, object: canonicalizeSpatialEntity(clkRel[2])}
  }
  const aboveAtClk = clean.match(/^(?:above|below|over|under|near|beside)\s+(.+?)\s+at\s+(?:the\s+)?(\d{1,2})\s*(?:o['’]clock|position)\b/i)
  if (aboveAtClk) {
    const sp = clockHourToSpatialRelation(Number(aboveAtClk[2]))
    if (sp) return {spatial: sp, object: canonicalizeSpatialEntity(aboveAtClk[1])}
  }

  const dualSame = clean.match(
    /^(?:diagonally\s+)?(above|over|higher|upper|below|under|lower)\s+(?!and\b)(.+?)\s+(?:and\s+)?(?:slightly\s+|diagonally\s+)?(?:(?:to|on)\s+the\s+)?(left|right)(?:\s+side)?(?:\s+of\s+(.+))?$/i
  )
  if (dualSame) {
    const v = dualSame[1].toLowerCase()
    const h = dualSame[3].toLowerCase()
    const objA = canonicalizeSpatialEntity(dualSame[2])
    const rawB = dualSame[4] ? dualSame[4].trim() : ''
    const objB = rawB ? canonicalizeSpatialEntity(rawB) : objA
    if (objA && (!rawB || ['it', 'them', 'that', 'him', 'her'].includes(rawB.toLowerCase()) || objA.toLowerCase() === objB.toLowerCase())) {
      const dir = (['above', 'over', 'higher', 'upper'].includes(v) ? 'upper-' : 'lower-') + h
      return {spatial: lookupSpatialRelation(dir), object: objA}
    }
  }

  const dualSameHV = clean.match(
    /^(?:diagonally\s+)?(?:(?:to|on)\s+the\s+)?(left|right)(?:\s+side)?\s+(?:of|to)\s+(.+?)\s+and\s+(?:slightly\s+|diagonally\s+)?(above|over|higher|upper|below|under|lower)(?:\s+(?:of\s+)?(.+))?$/i
  )
  if (dualSameHV) {
    const h = dualSameHV[1].toLowerCase()
    const v = dualSameHV[3].toLowerCase()
    const objA = canonicalizeSpatialEntity(dualSameHV[2])
    const rawB = dualSameHV[4] ? dualSameHV[4].trim() : ''
    const objB = rawB ? canonicalizeSpatialEntity(rawB) : objA
    if (objA && (!rawB || ['it', 'them', 'that', 'him', 'her'].includes(rawB.toLowerCase()) || objA.toLowerCase() === objB.toLowerCase())) {
      const dir = (['above', 'over', 'higher', 'upper'].includes(v) ? 'upper-' : 'lower-') + h
      return {spatial: lookupSpatialRelation(dir), object: objA}
    }
  }

  const dualVH = clean.match(
    /^(?:diagonally\s+)?(above|over|higher|upper|below|under|lower)\s+and\s+(?:slightly\s+|diagonally\s+)?(?:(?:to|on)\s+the\s+)?(left|right)(?:\s+side)?\s+(?:of|to|from)\s+(.+)$/i
  )
  if (dualVH) {
    const v = dualVH[1].toLowerCase()
    const h = dualVH[2].toLowerCase()
    const dir = (['above', 'over', 'higher', 'upper'].includes(v) ? 'upper-' : 'lower-') + h
    return {spatial: lookupSpatialRelation(dir), object: canonicalizeSpatialEntity(dualVH[3])}
  }

  const dualHV = clean.match(
    /^(?:diagonally\s+)?(?:(?:to|on)\s+the\s+)?(left|right)(?:\s+side)?\s+and\s+(?:slightly\s+|diagonally\s+)?(above|over|higher|upper|below|under|lower)\s+(?:of\s+)?(.+)$/i
  )
  if (dualHV) {
    const h = dualHV[1].toLowerCase()
    const v = dualHV[2].toLowerCase()
    const dir = (['above', 'over', 'higher', 'upper'].includes(v) ? 'upper-' : 'lower-') + h
    return {spatial: lookupSpatialRelation(dir), object: canonicalizeSpatialEntity(dualHV[3])}
  }

  const dirNoun = clean.match(/^(?:in\s+)?the\s+(left|right|top|bottom|upper|lower|north|south|east|west)\s+direction\s+(?:of|from|to)\s+(.+)$/i)
  if (dirNoun) {
    const dWord = dirNoun[1].toLowerCase()
    const mapped = dWord === 'top' || dWord === 'upper' ? 'above' : dWord === 'bottom' || dWord === 'lower' ? 'below' : dWord
    const sp = lookupSpatialRelation(mapped)
    if (sp) return {spatial: sp, object: canonicalizeSpatialEntity(dirNoun[2])}
  }

  // Compositional spatial prefix split: `<spatial direction> (of|to|from|than|with|as) <entity>` or `<single spatial preposition> <entity>`
  const prepSplit = clean.match(
    /^((?:(?:diagonally|horizontally|vertically|directly|immediately)\s+)*(?:(?:at|to|on|in)\s+(?:the\s+)?)?[a-z'-]+(?:\s+[a-z'-]+){0,4}?)\s+(?:of|to|from|than|with|as)\s+(.+)$/i
  )
  if (prepSplit) {
    const sp = lookupSpatialRelation(prepSplit[1])
    if (sp && prepSplit[2]) {
      return {spatial: sp, object: canonicalizeSpatialEntity(prepSplit[2])}
    }
  }
  const directPrep = clean.match(
    /^(?:(?:directly|immediately)\s+)?(above|below|under|over|beneath|underneath|behind|inside|outside|within|overlapping)\s+(.+)$/i
  )
  if (directPrep) {
    const sp = lookupSpatialRelation(directPrep[1])
    if (sp && directPrep[2]) {
      return {spatial: sp, object: canonicalizeSpatialEntity(directPrep[2])}
    }
  }
  return null
}

export function describeSpatialVector(vec) {
  const {dx = 0, dy = 0, dz = 0, dew = 0, dns = 0, pureCompass = false} = vec ?? {}
  if (pureCompass && (dns !== 0 || dew !== 0) && dx === 0 && dy === 0) {
    if (dns > 0 && dew === 0) return lookupSpatialRelation('north')
    if (dns < 0 && dew === 0) return lookupSpatialRelation('south')
    if (dns === 0 && dew > 0) return lookupSpatialRelation('east')
    if (dns === 0 && dew < 0) return lookupSpatialRelation('west')
    if (dns > 0 && dew > 0) return lookupSpatialRelation('northeast')
    if (dns > 0 && dew < 0) return lookupSpatialRelation('northwest')
    if (dns < 0 && dew > 0) return lookupSpatialRelation('southeast')
    if (dns < 0 && dew < 0) return lookupSpatialRelation('southwest')
  }
  const ex = dx + dew
  const ey = dy + dns
  if (ey > 0 && ex < 0) return lookupSpatialRelation('upper-left')
  if (ey > 0 && ex > 0) return lookupSpatialRelation('upper-right')
  if (ey < 0 && ex < 0) return lookupSpatialRelation('lower-left')
  if (ey < 0 && ex > 0) return lookupSpatialRelation('lower-right')
  if (ey > 0 && ex === 0) return lookupSpatialRelation('above')
  if (ey < 0 && ex === 0) return lookupSpatialRelation('below')
  if (ey === 0 && ex < 0) return lookupSpatialRelation('left')
  if (ey === 0 && ex > 0) return lookupSpatialRelation('right')
  if (dz > 0) return lookupSpatialRelation('front')
  if (dz < 0) return lookupSpatialRelation('behind')
  if (ex === 0 && ey === 0 && dz === 0 && vec?.hasPath) return lookupSpatialRelation('overlap')
  return null
}

export function inferSpatialClosure(seedEdges, maxHops = 8) {
  const norm = s => canonicalizeSpatialEntity(s).toLowerCase()
  const displayByKey = new Map()
  const vecAdj = new Map()
  const insideAdj = new Map()
  const outsidePairs = new Map()
  let sawXY = false
  let sawCompass = false

  const recordNode = (k, raw) => {
    const clean = canonicalizeSpatialEntity(raw)
    if (clean && (!displayByKey.has(k) || /^[A-Z]/.test(clean))) displayByKey.set(k, clean)
  }
  const pushAdj = (map, u, entry) => {
    if (!map.has(u)) map.set(u, [])
    map.get(u).push(entry)
  }

  for (const e of seedEdges ?? []) {
    const def = typeof e.spatial === 'string' ? lookupSpatialRelation(e.spatial) : e.spatial
    if (!def) continue
    const a = norm(e.from)
    const b = norm(e.to)
    if (!a || !b || a === b) continue
    recordNode(a, e.rawFrom || e.from)
    recordNode(b, e.rawTo || e.to)
    const step = e.step || `${displayByKey.get(a)} is ${def.display} ${displayByKey.get(b)}`
    if (def.kind === 'vector') {
      if ((def.vec.dx || 0) !== 0 || (def.vec.dy || 0) !== 0) sawXY = true
      if ((def.vec.dew || 0) !== 0 || (def.vec.dns || 0) !== 0) sawCompass = true
      pushAdj(vecAdj, a, {to: b, vec: def.vec, step})
      const invVec = {
        dx: -(def.vec.dx || 0),
        dy: -(def.vec.dy || 0),
        dz: -(def.vec.dz || 0),
        dew: -(def.vec.dew || 0),
        dns: -(def.vec.dns || 0)
      }
      pushAdj(vecAdj, b, {to: a, vec: invVec, step})
    } else if (def.canonical === 'inside') {
      pushAdj(insideAdj, a, {to: b, step})
    } else if (def.canonical === 'outside') {
      outsidePairs.set(`${a}|${b}`, step)
      outsidePairs.set(`${b}|${a}`, step)
    }
  }

  const pureCompass = sawCompass && !sawXY

  const isInside = (a, b) => {
    const q = [{node: a, steps: []}]
    const seen = new Set([a])
    while (q.length) {
      const cur = q.shift()
      if (cur.node === b && cur.steps.length) return cur.steps
      if (cur.steps.length >= maxHops) continue
      for (const {to, step} of insideAdj.get(cur.node) ?? []) {
        if (!seen.has(to)) {
          seen.add(to)
          q.push({node: to, steps: [...cur.steps, step]})
        }
      }
    }
    return null
  }

  const isOutside = (a, b) => {
    if (outsidePairs.has(`${a}|${b}`)) return [outsidePairs.get(`${a}|${b}`)]
    for (const [pairKey, outStep] of outsidePairs.entries()) {
      const [u, v] = pairKey.split('|')
      if (v === b && u !== a) {
        const inSteps = isInside(a, u)
        if (inSteps && !isInside(b, u)) return [...inSteps, outStep]
      }
      if (u === a && v !== b) {
        const bInV = isInside(b, v)
        if (bInV) return [outStep, ...bInV]
      }
    }
    return null
  }

  const signOf = n => (n > 0 ? 1 : n < 0 ? -1 : 0)

  const findVectorRelation = (a, b) => {
    const q = [{node: a, vecs: [], steps: []}]
    const seen = new Set([a])
    while (q.length) {
      const cur = q.shift()
      if (cur.node === b && cur.vecs.length) {
        let sumX = 0
        let sumY = 0
        let sumZ = 0
        let sumEW = 0
        let sumNS = 0
        for (const v of cur.vecs) {
          sumX += v.dx || 0
          sumY += v.dy || 0
          sumZ += v.dz || 0
          sumEW += v.dew || 0
          sumNS += v.dns || 0
        }
        const vec = pureCompass
          ? {
              dx: 0,
              dy: 0,
              dz: signOf(sumZ),
              dew: signOf(sumEW),
              dns: signOf(sumNS),
              pureCompass: true,
              hasPath: true
            }
          : {
              dx: signOf(sumX + sumEW),
              dy: signOf(sumY + sumNS),
              dz: signOf(sumZ),
              dew: signOf(sumX + sumEW),
              dns: signOf(sumY + sumNS),
              pureCompass: false,
              hasPath: true
            }
        return {vec, desc: describeSpatialVector(vec), steps: [...new Set(cur.steps)]}
      }
      if (cur.vecs.length >= maxHops) continue
      for (const {to, vec, step} of vecAdj.get(cur.node) ?? []) {
        if (!seen.has(to)) {
          seen.add(to)
          q.push({node: to, vecs: [...cur.vecs, vec], steps: [...cur.steps, step]})
        }
      }
    }
    return null
  }

  return {
    displayByKey,
    checkRelation(aRaw, bRaw, askedSpatialRaw) {
      const def = typeof askedSpatialRaw === 'string' ? lookupSpatialRelation(askedSpatialRaw) : askedSpatialRaw
      if (!def) return {verdict: 'unknown', steps: []}
      const a = norm(aRaw)
      const b = norm(bRaw)
      if (!a || !b) return {verdict: 'unknown', steps: []}

      if (def.canonical === 'inside') {
        const inSteps = isInside(a, b)
        if (inSteps) return {verdict: 'yes', rel: 'inside', display: 'inside', steps: inSteps}
        const outSteps = isOutside(a, b) || isInside(b, a)
        if (outSteps) return {verdict: 'no', rel: 'inside', display: 'inside', steps: outSteps}
        return {verdict: 'unknown', steps: []}
      }
      if (def.canonical === 'outside') {
        const outSteps = isOutside(a, b)
        if (outSteps) return {verdict: 'yes', rel: 'outside', display: 'outside', steps: outSteps}
        const inSteps = isInside(a, b)
        if (inSteps) return {verdict: 'no', rel: 'outside', display: 'outside', steps: inSteps}
        return {verdict: 'unknown', steps: []}
      }

      const found = findVectorRelation(a, b)
      if (!found) return {verdict: 'unknown', steps: []}
      if (def.canonical === 'overlap') {
        const isOverlap =
          found.vec.hasPath &&
          found.vec.dx === 0 &&
          found.vec.dy === 0 &&
          found.vec.dz === 0 &&
          found.vec.dew === 0 &&
          found.vec.dns === 0
        return isOverlap
          ? {verdict: 'yes', rel: 'overlap', display: 'overlap', steps: found.steps}
          : {verdict: 'no', rel: 'overlap', display: 'overlap', actual: found.desc?.display, steps: found.steps}
      }
      const axes = ['dx', 'dy', 'dz', 'dew', 'dns'].filter(k => (def.vec[k] ?? 0) !== 0)
      if (!axes.length) return {verdict: 'unknown', steps: []}
      const allMatch = axes.every(k => found.vec[k] === def.vec[k])
      if (allMatch) {
        return {verdict: 'yes', rel: def.canonical, display: def.display, steps: found.steps}
      }
      const asks2D = axes.every(k => k !== 'dz')
      const has2D = found.vec.dx !== 0 || found.vec.dy !== 0 || found.vec.dew !== 0 || found.vec.dns !== 0
      const anyOpposite = axes.some(k => found.vec[k] === -def.vec[k] || (found.vec[k] === 0 && (axes.length > 1 || (asks2D && has2D))))
      if (anyOpposite) {
        return {verdict: 'no', rel: def.canonical, display: def.display, actual: found.desc?.display, steps: found.steps}
      }
      return {verdict: 'unknown', steps: found.steps}
    },
    describePair(aRaw, bRaw) {
      const a = norm(aRaw)
      const b = norm(bRaw)
      const inSteps = isInside(a, b)
      if (inSteps) return {rel: 'inside', display: 'inside', steps: inSteps, displayFrom: displayByKey.get(a) || aRaw, displayTo: displayByKey.get(b) || bRaw}
      const outSteps = isOutside(a, b)
      if (outSteps) return {rel: 'outside', display: 'outside', steps: outSteps, displayFrom: displayByKey.get(a) || aRaw, displayTo: displayByKey.get(b) || bRaw}
      const found = findVectorRelation(a, b)
      if (found?.desc) {
        return {
          rel: found.desc.canonical,
          display: found.desc.display,
          steps: found.steps,
          displayFrom: displayByKey.get(a) || aRaw,
          displayTo: displayByKey.get(b) || bRaw
        }
      }
      return null
    },
    findEntitiesAtRelationTo(anchorRaw, askedSpatialRaw) {
      const def = typeof askedSpatialRaw === 'string' ? lookupSpatialRelation(askedSpatialRaw) : askedSpatialRaw
      if (!def) return []
      const b = norm(anchorRaw)
      const hits = []
      for (const cand of displayByKey.keys()) {
        if (cand === b) continue
        const res = this.checkRelation(cand, b, def)
        if (res.verdict === 'yes') {
          hits.push({
            entity: displayByKey.get(cand) || cand,
            steps: res.steps
          })
        }
      }
      return hits.sort((x, y) => x.steps.length - y.steps.length)
    }
  }
}
