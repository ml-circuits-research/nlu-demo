// Sourced Lexical, Comparative, Temporal, Measure-Verb & Relation Metadata for `knowledgeBase` (`src/kb/lexicon.mjs`).
// Centralizes lexical semantic properties inside `knowledgeBase` (`AGENTS.md` §3):
//   1. Measure-taking and story-delta verb valency (`isQuantitativeVerb`, `storyDeltaOfVerb`)
//   2. Inverse comparative degree pairs & axes (`older/younger`, `taller/shorter`, `longer/shorter`,
//      `heavier/lighter`, `faster/slower`, `earlier/later`, `before/after`, `more/fewer/less`,
//      `larger/smaller`, `warmer/cooler`, `cheaper/pricier`)
//   3. Calendar & core occupation fallback descriptions when full `commonsense.json.gz` is unloaded
//   4. `knowledgeBase` field relation cues & English indefinite-article formatting (`"A spider has 8 legs."`)
// Browser-bundleable: zero node: imports.

import {baseForms} from '../vendor/nlu/words.mjs'

const freezeSet = list => Object.freeze(new Set(list))

// Verbs whose primary complement or extent modifier denotes a measurable quantity, duration, distance, mass, or cost.
export const MEASURE_CLAUSE_VERBS = freezeSet([
  'stay', 'spend', 'last', 'take', 'run', 'walk', 'drive', 'ride', 'swim', 'hike', 'cycle',
  'jog', 'row', 'paddle', 'fly', 'travel', 'sail', 'climb', 'measure', 'weigh', 'hold',
  'contain', 'span', 'cover', 'have', 'log', 'record', 'stand', 'come', 'cost', 'pay',
  'earn', 'save', 'buy', 'sell', 'eat', 'drink', 'give', 'lose', 'use', 'bake', 'pick',
  'collect', 'carry', 'stretch', 'reach', 'rise', 'drop', 'score', 'wait', 'sleep', 'work'
])

// Story arithmetic state-transfer verb polarity (+1 initial stock / acquisition, -1 consumption / expenditure / transfer out).
export const STORY_STOCK_VERBS = freezeSet([
  'have', 'own', 'hold', 'start', 'begin', 'keep', 'carry'
])

export const STORY_GAIN_VERBS = freezeSet([
  'buy', 'get', 'find', 'earn', 'receive', 'collect', 'bake', 'make', 'pick', 'gather',
  'bring', 'win', 'save', 'pack', 'harvest', 'add', 'catch', 'grow', 'adopt', 'order'
])

export const STORY_LOSS_VERBS = freezeSet([
  'spend', 'eat', 'give', 'lose', 'drop', 'sell', 'use', 'pay', 'drink', 'break',
  'consume', 'donate', 'share', 'spill', 'waste', 'hand', 'lend', 'return', 'remove', 'burn'
])

export const DEPARTURE_OR_SCHEDULE_VERBS = freezeSet([
  'leave', 'depart', 'start', 'begin', 'open', 'close', 'arrive', 'land', 'board',
  'end', 'finish', 'meet', 'happen', 'occur', 'run', 'air', 'sail', 'fly', 'gather', 'schedule'
])

export const DURATION_CLAUSE_VERBS = freezeSet(['take', 'last', 'run'])

export const RESIDENCE_OR_LOC_VERBS = freezeSet([
  'live', 'reside', 'park', 'meet', 'happen', 'sit', 'stand', 'locate', 'hold', 'host',
  'study', 'gather', 'base', 'take'
])

export const PREFERENCE_CLAUSE_VERBS = freezeSet([
  'prefer', 'like', 'love', 'adore', 'fancy', 'favor', 'favour'
])

export const HOBBY_CLAUSE_VERBS = freezeSet([
  'enjoy', 'play', 'practice', 'practise', 'collect', 'knit', 'paint', 'garden'
])

export const LIVELIHOOD_AS_VERBS = freezeSet([
  'work', 'earn', 'serve', 'train', 'practice', 'practise', 'act', 'teach'
])

export const PET_OWNERSHIP_VERBS = freezeSet([
  'have', 'own', 'keep', 'adopt', 'get', 'raise'
])

export const TIME_OF_DAY_TERMS = freezeSet([
  'morning', 'mornings', 'afternoon', 'afternoons', 'evening', 'evenings', 'night', 'nights'
])

// Discourse meta-framing & relational shell nouns (Review 79 parameter resolution in `Execution`, `AGENTS.md`).
export const FRAMING_AND_RELATIONAL_SHELL_NOUNS = freezeSet([
  'path', 'paths', 'route', 'routes', 'connection', 'connections', 'link', 'links',
  'relation', 'relations', 'relationship', 'relationships', 'fact', 'facts', 'rule', 'rules',
  'premise', 'premises', 'sequence', 'sequences', 'event', 'events', 'statement', 'statements',
  'claim', 'claims', 'above', 'following', 'preceding', 'story', 'context', 'node', 'nodes',
  'agent', 'agents', 'object', 'objects', 'entity', 'entities', 'verdict', 'conclusion',
  'true', 'false', 'unknown'
])

export const GENERIC_RULE_HEAD_NOUNS = freezeSet([
  'thing', 'things', 'person', 'people', 'someone', 'anyone', 'everybody', 'everyone',
  'something', 'anything', 'everything', 'one', 'ones', 'item', 'items', 'entity', 'entities', 'object', 'objects'
])

export const SELF_OP_ARITHMETIC_CUES = freezeSet([
  'double', 'doubled', 'doubling', 'twice', 'square', 'squared', 'squaring'
])

export function isFramingOrShellNoun(raw) {
  const clean = String(raw ?? '')
    .trim()
    .toLowerCase()
    .replace(/^(?:the|a|an|this|that|these|those|all|only)\s+/i, '')
    .replace(/[.,;:!?]+$/g, '')
    .trim()
  if (!clean) return false
  return FRAMING_AND_RELATIONAL_SHELL_NOUNS.has(clean)
}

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

export const CORE_PET_TERMS = freezeSet([
  'beagle', 'poodle', 'terrier', 'retriever', 'golden retriever', 'labrador', 'bulldog',
  'collie', 'dachshund', 'spaniel', 'greyhound', 'husky', 'corgi', 'chihuahua', 'pug',
  'shepherd', 'german shepherd', 'border collie', 'puppy', 'dog', 'hound',
  'tabby', 'siamese', 'persian', 'maine coon', 'calico', 'tortoiseshell', 'kitten', 'cat',
  'parakeet', 'canary', 'cockatiel', 'parrot', 'budgie', 'macaw',
  'hamster', 'guinea pig', 'gerbil', 'ferret', 'rabbit', 'bunny', 'tortoise', 'turtle', 'goldfish'
])

export const VEHICLE_CLAUSE_VERBS = freezeSet(['drive'])

export const CORE_VEHICLE_TERMS = freezeSet([
  'car', 'truck', 'pickup', 'suv', 'sedan', 'hatchback', 'convertible', 'coupe', 'minivan', 'van',
  'jeep', 'motorcycle', 'motorbike', 'scooter', 'moped', 'bicycle', 'mercedes', 'toyota', 'honda',
  'ford', 'bmw', 'audi', 'volvo', 'subaru', 'tesla', 'chevy', 'chevrolet', 'nissan', 'mazda',
  'volkswagen', 'porsche', 'lexus', 'hyundai', 'kia', 'fiat', 'renault', 'peugeot', 'jaguar'
])

export const BOOKING_ACTION_VERBS = freezeSet(['book', 'reserve', 'dine'])

export const BOOKING_VENUE_TERMS = freezeSet([
  'reservation', 'booking', 'table', 'hotel', 'guesthouse', 'restaurant', 'restaurants',
  'bistro', 'brasserie', 'trattoria', 'pizzeria', 'steakhouse', 'diner', 'cafe', 'motel', 'inn',
  'train', 'trains', 'flight', 'flights', 'taxi', 'cab', 'ticket', 'tickets', 'venue', 'attraction'
])

export const TOWN_AREA_TERMS = freezeSet(['north', 'south', 'east', 'west', 'centre', 'center', 'downtown', 'midtown', 'uptown'])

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

export const CUISINE_STYLE_TERMS = freezeSet([
  'african', 'american', 'asian', 'australian', 'austrian', 'barbecue', 'basque', 'belgian',
  'bistro', 'brazilian', 'british', 'cambodian', 'cantonese', 'caribbean', 'catalan', 'chinese',
  'corsican', 'creole', 'crossover', 'cuban', 'danish', 'dutch', 'english', 'eritrean',
  'ethiopian', 'european', 'french', 'fusion', 'gastropub', 'german', 'greek', 'halal',
  'hungarian', 'indian', 'indonesian', 'international', 'irish', 'italian', 'jamaican',
  'japanese', 'korean', 'kosher', 'latin', 'lebanese', 'malaysian', 'mediterranean', 'mexican',
  'modern', 'moroccan', 'nepalese', 'oriental', 'pakistani', 'persian', 'peruvian', 'polish',
  'polynesian', 'portuguese', 'punjabi', 'romanian', 'russian', 'scandinavian', 'scottish',
  'seafood', 'singaporean', 'spanish', 'sri lankan', 'steakhouse', 'swedish', 'swiss', 'thai',
  'traditional', 'turkish', 'tuscan', 'vegan', 'vegetarian', 'venetian', 'vietnamese', 'welsh'
])

export const WEEKDAY_TERMS = freezeSet([
  'monday', 'tuesday', 'wednesday', 'thursday', 'friday', 'saturday', 'sunday',
  'mondays', 'tuesdays', 'wednesdays', 'thursdays', 'fridays', 'saturdays', 'sundays',
  'weekday', 'weekdays', 'weekend', 'weekends'
])

export const MONTH_TERMS = freezeSet([
  'january', 'february', 'march', 'april', 'may', 'june',
  'july', 'august', 'september', 'october', 'november', 'december'
])

// Core occupation fallback terms so unit tests without `commonsense.json.gz` still classify common trades;
// with `commonsense.json.gz` loaded, `isSubkind(term, 'occupation' | 'worker' | 'professional', cs)` covers thousands.
export const CORE_OCCUPATION_TERMS = freezeSet([
  'architect', 'baker', 'barber', 'biologist', 'blacksmith', 'bookkeeper', 'botanist',
  'builder', 'butcher', 'carpenter', 'cashier', 'chef', 'chemist', 'clerk', 'coach',
  'composer', 'cook', 'counselor', 'curator', 'dancer', 'dentist', 'designer', 'detective',
  'doctor', 'driver', 'economist', 'editor', 'electrician', 'engineer', 'farmer',
  'firefighter', 'florist', 'gardener', 'geologist', 'goldsmith', 'grocer', 'historian',
  'illustrator', 'inspector', 'interpreter', 'jeweler', 'journalist', 'judge', 'lawyer',
  'lecturer', 'librarian', 'locksmith', 'machinist', 'mason', 'mathematician', 'mechanic',
  'midwife', 'miner', 'musician', 'navigator', 'notary', 'nurse', 'optician', 'painter',
  'paramedic', 'pharmacist', 'photographer', 'physician', 'physicist', 'pianist', 'pilot',
  'plumber', 'poet', 'potter', 'printer', 'professor', 'programmer', 'psychologist',
  'ranger', 'receptionist', 'reporter', 'researcher', 'roofer', 'sailor', 'scientist',
  'sculptor', 'seamstress', 'shoemaker', 'singer', 'smith', 'soldier', 'surgeon',
  'surveyor', 'tailor', 'teacher', 'technician', 'therapist', 'translator', 'tutor',
  'typesetter', 'veterinarian', 'violinist', 'waiter', 'waitress', 'watchmaker', 'weaver',
  'welder', 'writer'
])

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
// Note: polysemous comparatives such as `shorter` belong to BOTH `height` (inverse of `taller`)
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
    pos: ['long', 'longer', 'longest', 'far', 'farther', 'farthest', 'further', 'furthest', 'wide', 'wider', 'widest', 'deep', 'deeper', 'deepest'],
    neg: ['short', 'shorter', 'shortest', 'brief', 'briefer', 'briefest', 'close', 'closer', 'closest', 'near', 'nearer', 'nearest', 'narrow', 'narrower', 'narrowest', 'shallow', 'shallower', 'shallowest'],
    canonicalInverse: {long: 'short', longer: 'shorter', longest: 'shortest', far: 'close', farther: 'closer', further: 'closer', wide: 'narrow', wider: 'narrower', deep: 'shallow', deeper: 'shallower', brief: 'long', briefer: 'longer', close: 'far', closer: 'farther', narrow: 'wide', narrower: 'wider'}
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

export function isQuantitativeVerb(lemma) {
  const raw = String(lemma ?? '').trim().toLowerCase()
  if (!raw) return false
  return baseForms(raw).some(f => MEASURE_CLAUSE_VERBS.has(f))
}

export function storyDeltaOfVerb(lemma) {
  const raw = String(lemma ?? '').trim().toLowerCase()
  if (!raw) return null
  const forms = baseForms(raw)
  if (forms.some(f => STORY_LOSS_VERBS.has(f))) return {role: 'loss', sign: -1}
  if (forms.some(f => STORY_GAIN_VERBS.has(f))) return {role: 'gain', sign: 1}
  if (forms.some(f => STORY_STOCK_VERBS.has(f))) return {role: 'stock', sign: 1}
  return null
}

// Sourced lexical relation cues for `knowledge-get` Relation Guard (Opus §3.7).
export const KB_FIELD_LEXICAL_CUES = Object.freeze({
  'kb.capital': freezeSet(['capital', 'capitals', 'seat']),
  'kb.country': freezeSet(['country', 'countries', 'nation', 'where', 'located', 'part', 'continent', 'state', 'in']),
  'kb.population': freezeSet(['population', 'people', 'inhabitants', 'residents', 'many', 'populous', 'live', 'size']),
  'kb.currency': freezeSet([
    'currency', 'currencies', 'money', 'coin', 'coins', 'pay', 'paid', 'tender', 'banknote', 'spend',
    ...Object.keys(CURRENCY_LEXICON)
  ]),
  'kb.legs': freezeSet(['leg', 'legs', 'foot', 'feet', 'limb', 'limbs', 'walk']),
  'kb.eats': freezeSet(['eat', 'eats', 'eating', 'diet', 'food', 'feed', 'feeds', 'prey', 'consume', 'herbivore', 'carnivore']),
  'kb.habitat': freezeSet(['habitat', 'habitats', 'live', 'lives', 'living', 'where', 'home', 'environment', 'found', 'dwell', 'native']),
  'kb.sound': freezeSet(['sound', 'sounds', 'noise', 'call', 'calls', 'say', 'says', 'voice', 'cry', 'bark', 'meow', 'roar', 'chirp', 'moo']),
  'kb.baby': freezeSet(['baby', 'babies', 'young', 'offspring', 'called', 'juvenile', 'infant', 'newborn', 'cub', 'calf', 'pup', 'kitten', 'chick']),
  'kb.next': freezeSet(['next', 'after', 'follow', 'follows', 'following', 'succeed', 'comes', 'come', 'before', 'day', 'month', 'number'])
})

const MASS_OR_SUBSTANCE_SUPERKINDS = freezeSet([
  'substance', 'liquid', 'fluid', 'metal', 'element', 'material', 'chemical', 'gas', 'wood', 'cloth', 'fabric'
])

const UNCOUNTABLE_HEAD_NOUNS = freezeSet([
  'furniture', 'equipment', 'information', 'advice', 'water', 'milk', 'wood', 'music',
  'luggage', 'baggage', 'traffic', 'weather', 'money', 'rice', 'bread', 'sand', 'air',
  'gold', 'silver', 'steel', 'iron', 'plastic', 'glass', 'cloth', 'wool', 'cotton', 'produce', 'matter'
])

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

export function withIndefiniteArticle(rawPhrase) {
  const clean = String(rawPhrase ?? '').trim()
  if (!clean) return ''
  if (/^(?:a|an|the|some|any|my|your|his|her|our|their)\b/i.test(clean)) return clean
  const head = clean.toLowerCase().split(/\s+/).at(-1)
  if (UNCOUNTABLE_HEAD_NOUNS.has(head)) return clean
  return `${indefiniteArticleFor(clean)} ${clean}`
}

export function formatCategoryNounPhrase(rawPhrase, {cs = null, looksPluralFn = null} = {}) {
  const clean = String(rawPhrase ?? '').trim()
  if (!clean) return ''
  if (/^(?:a|an|the)\s+/i.test(clean)) return clean
  const low = clean.toLowerCase()
  const head = low.split(/\s+/).at(-1)
  const isPlural = looksPluralFn ? looksPluralFn(head) : /[^s]s$/u.test(head) && !/(?:us|is|ss)$/u.test(head)
  if (isPlural || UNCOUNTABLE_HEAD_NOUNS.has(head)) return clean
  if (cs) {
    const triples = cs.lookup?.(low, 'is_a') ?? []
    if (triples.some(t => t.polarity > 0 && MASS_OR_SUBSTANCE_SUPERKINDS.has(t.object))) return clean
  }
  return `${indefiniteArticleFor(clean)} ${clean}`
}

export function formatSubjectWithArticle(rawTerm, {cs = null, isProper = false, looksPluralFn = null} = {}) {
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
  if (isPlural || UNCOUNTABLE_HEAD_NOUNS.has(head)) {
    return clean[0].toUpperCase() + clean.slice(1)
  }
  if (cs) {
    const triples = cs.lookup?.(low, 'is_a') ?? []
    if (triples.some(t => t.polarity > 0 && (MASS_OR_SUBSTANCE_SUPERKINDS.has(t.object) || t.object === 'city' || t.object === 'country'))) {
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
  {canonical: 'left', phrases: ['directly to the left of', 'horizontally to the left of', 'to the left side of', 'on the left side of', 'to the left of', 'on the left of', 'left to', 'left of', '9 o\'clock', '9 o’clock', 'left'], kind: 'vector', vec: {dx: -1, dy: 0, dz: 0, dew: 0, dns: 0}, inverse: 'right', display: 'to the left of'},
  {canonical: 'right', phrases: ['directly to the right of', 'horizontally to the right of', 'to the right side of', 'on the right side of', 'to the right of', 'on the right of', 'right to', 'right of', '3 o\'clock', '3 o’clock', 'right'], kind: 'vector', vec: {dx: 1, dy: 0, dz: 0, dew: 0, dns: 0}, inverse: 'left', display: 'to the right of'},
  {canonical: 'above', phrases: ['directly above', 'at the top of', 'on the top of', 'on top of', 'top of', 'above', 'over', 'higher than', '12 o\'clock', '12 o’clock'], kind: 'vector', vec: {dx: 0, dy: 1, dz: 0, dew: 0, dns: 0}, inverse: 'below', display: 'above'},
  {canonical: 'below', phrases: ['directly below', 'at the bottom of', 'on the bottom of', 'bottom of', 'below', 'under', 'beneath', 'underneath', 'lower than', '6 o\'clock', '6 o’clock'], kind: 'vector', vec: {dx: 0, dy: -1, dz: 0, dew: 0, dns: 0}, inverse: 'above', display: 'below'},
  {canonical: 'upper-left', phrases: ['diagonally to the upper left of', 'diagonally to the upper-left of', 'at the upper left of', 'to the upper left of', 'on the upper left of', 'upper left of', 'upper-left of', 'upper left to', 'upper-left to', 'top left of', 'top-left of', 'above and to the left of', 'to the left of and above', 'to the left and above', 'diagonally left and above', 'diagonally above and to the left of', '10 o\'clock', '11 o\'clock', 'upper-left', 'upper left', 'top-left', 'top left'], kind: 'vector', vec: {dx: -1, dy: 1, dz: 0, dew: 0, dns: 0}, inverse: 'lower-right', display: 'upper-left'},
  {canonical: 'upper-right', phrases: ['diagonally to the upper right of', 'diagonally to the upper-right of', 'at the upper right of', 'to the upper right of', 'on the upper right of', 'upper right of', 'upper-right of', 'upper right to', 'upper-right to', 'top right of', 'top-right of', 'above and to the right of', 'to the right of and above', 'to the right and above', 'diagonally right and above', 'diagonally above and to the right of', '1 o\'clock', '2 o\'clock', 'upper-right', 'upper right', 'top-right', 'top right'], kind: 'vector', vec: {dx: 1, dy: 1, dz: 0, dew: 0, dns: 0}, inverse: 'lower-left', display: 'upper-right'},
  {canonical: 'lower-left', phrases: ['diagonally to the lower left of', 'diagonally to the lower-left of', 'at the lower left of', 'to the lower left of', 'on the lower left of', 'lower left of', 'lower-left of', 'lower left to', 'lower-left to', 'bottom left of', 'bottom-left of', 'below and to the left of', 'to the left of and below', 'to the left and below', 'diagonally left and below', 'diagonally below and to the left of', '7 o\'clock', '8 o\'clock', 'lower-left', 'lower left', 'bottom-left', 'bottom left'], kind: 'vector', vec: {dx: -1, dy: -1, dz: 0, dew: 0, dns: 0}, inverse: 'upper-right', display: 'lower-left'},
  {canonical: 'lower-right', phrases: ['diagonally to the lower right of', 'diagonally to the lower-right of', 'at the lower right of', 'to the lower right of', 'on the lower right of', 'lower right of', 'lower-right of', 'lower right to', 'lower-right to', 'bottom right of', 'bottom-right of', 'below and to the right of', 'to the right of and below', 'to the right and below', 'diagonally right and below', 'diagonally below and to the right of', '4 o\'clock', '5 o\'clock', 'lower-right', 'lower right', 'bottom-right', 'bottom right'], kind: 'vector', vec: {dx: 1, dy: -1, dz: 0, dew: 0, dns: 0}, inverse: 'upper-left', display: 'lower-right'},
  {canonical: 'overlap', phrases: ['overlapping with', 'overlapping', 'at the same position as', 'in the same place as', 'overlap'], kind: 'vector', vec: {dx: 0, dy: 0, dz: 0, dew: 0, dns: 0}, inverse: 'overlap', display: 'overlap'},
  {canonical: 'front', phrases: ['in front of', 'ahead of', 'front of', 'front'], kind: 'vector', vec: {dx: 0, dy: 0, dz: 1, dew: 0, dns: 0}, inverse: 'behind', display: 'in front of'},
  {canonical: 'behind', phrases: ['in back of', 'behind', 'back of'], kind: 'vector', vec: {dx: 0, dy: 0, dz: -1, dew: 0, dns: 0}, inverse: 'front', display: 'behind'},
  {canonical: 'north', phrases: ['to the north of', 'north of', 'north'], kind: 'vector', vec: {dx: 0, dy: 0, dz: 0, dew: 0, dns: 1}, inverse: 'south', display: 'north of'},
  {canonical: 'south', phrases: ['to the south of', 'south of', 'south'], kind: 'vector', vec: {dx: 0, dy: 0, dz: 0, dew: 0, dns: -1}, inverse: 'north', display: 'south of'},
  {canonical: 'east', phrases: ['to the east of', 'east of', 'east'], kind: 'vector', vec: {dx: 0, dy: 0, dz: 0, dew: 1, dns: 0}, inverse: 'west', display: 'east of'},
  {canonical: 'west', phrases: ['to the west of', 'west of', 'west'], kind: 'vector', vec: {dx: 0, dy: 0, dz: 0, dew: -1, dns: 0}, inverse: 'east', display: 'west of'},
  {canonical: 'northeast', phrases: ['to the northeast of', 'to the north-east of', 'northeast of', 'north-east of', 'northeast', 'north-east'], kind: 'vector', vec: {dx: 0, dy: 0, dz: 0, dew: 1, dns: 1}, inverse: 'southwest', display: 'northeast of'},
  {canonical: 'northwest', phrases: ['to the northwest of', 'to the north-west of', 'northwest of', 'north-west of', 'northwest', 'north-west'], kind: 'vector', vec: {dx: 0, dy: 0, dz: 0, dew: -1, dns: 1}, inverse: 'southeast', display: 'northwest of'},
  {canonical: 'southeast', phrases: ['to the southeast of', 'to the south-east of', 'southeast of', 'south-east of', 'southeast', 'south-east'], kind: 'vector', vec: {dx: 0, dy: 0, dz: 0, dew: 1, dns: -1}, inverse: 'northwest', display: 'southeast of'},
  {canonical: 'southwest', phrases: ['to the southwest of', 'to the south-west of', 'southwest of', 'south-west of', 'southwest', 'south-west'], kind: 'vector', vec: {dx: 0, dy: 0, dz: 0, dew: -1, dns: -1}, inverse: 'northeast', display: 'southwest of'},
  {canonical: 'inside', phrases: ['inside and touching', 'inside of', 'inside', 'within'], kind: 'containment', sign: 1, inverse: 'contains', display: 'inside'},
  {canonical: 'outside', phrases: ['disconnected from', 'outside of', 'outside'], kind: 'containment', sign: -1, inverse: 'outside', display: 'outside'}
])

const SPATIAL_BY_PHRASE = (() => {
  const map = new Map()
  for (const def of SPATIAL_RELATION_DEFS) {
    map.set(def.canonical, def)
    for (const p of def.phrases) map.set(p, def)
  }
  return map
})()

const SPATIAL_PREFIXES_SORTED = SPATIAL_RELATION_DEFS
  .flatMap(def =>
    def.phrases
      .filter(
        p =>
          p.includes(' ') ||
          ['above', 'below', 'behind', 'inside', 'outside', 'under', 'over', 'beneath', 'underneath', 'within'].includes(p)
      )
      .map(p => ({phrase: p, def}))
  )
  .sort((a, b) => b.phrase.length - a.phrase.length)

export function lookupSpatialRelation(raw) {
  const clean = String(raw ?? '')
    .trim()
    .toLowerCase()
    .replace(/\s+/g, ' ')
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
  const low = clean.toLowerCase().replace(/\s+/g, ' ')

  // "at a 45 degree angle to Q, in the lower lefthand corner"
  const angleCorner = clean.match(
    /^at\s+an?\s+45[- ]degrees?\s+angle\s+(?:to|from|of)\s+(.+?)\s*,\s*in\s+the\s+(upper|lower|top|bottom)[-\s]*(left|right)(?:hand)?\s+corner$/i
  )
  if (angleCorner) {
    const v = angleCorner[2].toLowerCase()
    const h = angleCorner[3].toLowerCase()
    const dir = (v === 'upper' || v === 'top' ? 'upper-' : 'lower-') + h
    return {spatial: lookupSpatialRelation(dir), object: canonicalizeSpatialEntity(angleCorner[1])}
  }

  // Clock-face complement: "at [the] 9 o'clock [position] relative to Z" / "above Z at 2 o'clock" / "at the 10 position of a clock face [from U]"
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

  // Dual-axis same-anchor complement: "above Q and to the right of Q", "above object Q and to the right of it", "above X and to the left"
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

  // Horizontal-first same-anchor complement: "to the left of S and below S", "on the left side of A and above it"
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

  // Dual-direction-first (vertical + horizontal): "lower and slightly to the left of the object M", "above and to the right of O"
  const dualVH = clean.match(
    /^(?:diagonally\s+)?(above|over|higher|upper|below|under|lower)\s+and\s+(?:slightly\s+|diagonally\s+)?(?:(?:to|on)\s+the\s+)?(left|right)(?:\s+side)?\s+(?:of|to|from)\s+(.+)$/i
  )
  if (dualVH) {
    const v = dualVH[1].toLowerCase()
    const h = dualVH[2].toLowerCase()
    const dir = (['above', 'over', 'higher', 'upper'].includes(v) ? 'upper-' : 'lower-') + h
    return {spatial: lookupSpatialRelation(dir), object: canonicalizeSpatialEntity(dualVH[3])}
  }

  // Dual-direction-first (horizontal + vertical): "on the right side and below J", "to the right and above C", "diagonally right and above P"
  const dualHV = clean.match(
    /^(?:diagonally\s+)?(?:(?:to|on)\s+the\s+)?(left|right)(?:\s+side)?\s+and\s+(?:slightly\s+|diagonally\s+)?(above|over|higher|upper|below|under|lower)\s+(?:of\s+)?(.+)$/i
  )
  if (dualHV) {
    const h = dualHV[1].toLowerCase()
    const v = dualHV[2].toLowerCase()
    const dir = (['above', 'over', 'higher', 'upper'].includes(v) ? 'upper-' : 'lower-') + h
    return {spatial: lookupSpatialRelation(dir), object: canonicalizeSpatialEntity(dualHV[3])}
  }

  // "in the left/right/upper/lower/top/bottom direction of X"
  const dirNoun = clean.match(/^(?:in\s+)?the\s+(left|right|top|bottom|upper|lower|north|south|east|west)\s+direction\s+(?:of|from|to)\s+(.+)$/i)
  if (dirNoun) {
    const dWord = dirNoun[1].toLowerCase()
    const mapped = dWord === 'top' || dWord === 'upper' ? 'above' : dWord === 'bottom' || dWord === 'lower' ? 'below' : dWord
    const sp = lookupSpatialRelation(mapped)
    if (sp) return {spatial: sp, object: canonicalizeSpatialEntity(dirNoun[2])}
  }

  for (const {phrase, def} of SPATIAL_PREFIXES_SORTED) {
    if (low.startsWith(phrase + ' ')) {
      const rest = clean.slice(phrase.length).trim().replace(/^(?:of|to)\s+/i, '').trim()
      if (rest) return {spatial: def, object: canonicalizeSpatialEntity(rest)}
    }
  }
  return null
}

// Extract structured 2D/containment spatial edges `[{from, to, spatial}]` from multi-pattern spatial prose
// (including clock-face centers, `"presents <dir> to"`, `"Z is at the bottom and H is on the top"`,
//  `"U and F are horizontal and U is to the left of F"`, and inverted PP-first clauses).
export function extractSpatialEdgesFromText(rawText) {
  const edges = []
  const sentences = String(rawText ?? '')
    .split(/(?<=[.!?])\s+|\n+/)
    .map(s => s.trim().replace(/[.!?]+$/, '').trim())
    .filter(Boolean)

  for (const sent of sentences) {
    // 1. "If O is the center of a clock face, Z is located between 4 and 5" / "at 10"
    const centerClk = sent.match(
      /^if\s+(.+?)\s+is\s+(?:at\s+)?the\s+cent(?:er|re)\s+of\s+a\s+clock(?:\s+face)?\s*,\s*(.+?)\s+is\s+(?:located\s+|positioned\s+|placed\s+)?(?:between\s+(\d{1,2})\s+and\s+(\d{1,2})|at\s+(?:the\s+)?(\d{1,2}))/i
    )
    if (centerClk) {
      const center = canonicalizeSpatialEntity(centerClk[1])
      const target = canonicalizeSpatialEntity(centerClk[2])
      const sp = centerClk[3]
        ? clockHourToSpatialRelation(Number(centerClk[3]), Number(centerClk[4]))
        : clockHourToSpatialRelation(Number(centerClk[5]))
      if (center && target && sp) {
        edges.push({from: target, to: center, rawFrom: target, rawTo: center, spatial: sp})
        continue
      }
    }

    // 2. "U is there and B is at the 10 position of a clock face"
    const thereClk = sent.match(
      /^(.+?)\s+is\s+there\s+and\s+(.+?)\s+is\s+(?:located\s+|placed\s+)?(?:between\s+(\d{1,2})\s+and\s+(\d{1,2})|at\s+(?:the\s+)?(\d{1,2}))(?:\s*(?:o['’]clock|position))?(?:\s+of\s+a\s+clock(?:\s+face)?)?/i
    )
    if (thereClk) {
      const center = canonicalizeSpatialEntity(thereClk[1])
      const target = canonicalizeSpatialEntity(thereClk[2])
      const sp = thereClk[3]
        ? clockHourToSpatialRelation(Number(thereClk[3]), Number(thereClk[4]))
        : clockHourToSpatialRelation(Number(thereClk[5]))
      if (center && target && sp) {
        edges.push({from: target, to: center, rawFrom: target, rawTo: center, spatial: sp})
        continue
      }
    }

    // 2b. "B is [over] there and I is on the left/right/top/bottom"
    const thereDir = sent.match(
      /^(.+?)\s+is\s+(?:over\s+)?there\s+and\s+(.+?)\s+is\s+(?:on|at|to)\s+the\s+(left|right|top|bottom|upper\s+left|upper\s+right|lower\s+left|lower\s+right)$/i
    )
    if (thereDir) {
      const anchor = canonicalizeSpatialEntity(thereDir[1])
      const target = canonicalizeSpatialEntity(thereDir[2])
      const dRaw = thereDir[3].toLowerCase()
      const sp = lookupSpatialRelation(dRaw === 'top' ? 'above' : dRaw === 'bottom' ? 'below' : dRaw)
      if (anchor && target && sp) {
        edges.push({from: target, to: anchor, rawFrom: target, rawTo: anchor, spatial: sp})
        continue
      }
    }

    // 3. "Z is at the bottom and H is on the top" / "Z is on the left and H is on the right"
    const oppPair = sent.match(
      /^(.+?)\s+is\s+(?:at|on)\s+the\s+(bottom|top|left|right)\s+and\s+(.+?)\s+is\s+(?:at|on)\s+the\s+(bottom|top|left|right)$/i
    )
    if (oppPair) {
      const a = canonicalizeSpatialEntity(oppPair[1])
      const dirA = oppPair[2].toLowerCase()
      const b = canonicalizeSpatialEntity(oppPair[3])
      const dirB = oppPair[4].toLowerCase()
      if (dirA === 'bottom' && dirB === 'top') {
        edges.push({from: a, to: b, rawFrom: a, rawTo: b, spatial: lookupSpatialRelation('below')})
        continue
      }
      if (dirA === 'top' && dirB === 'bottom') {
        edges.push({from: a, to: b, rawFrom: a, rawTo: b, spatial: lookupSpatialRelation('above')})
        continue
      }
      if (dirA === 'left' && dirB === 'right') {
        edges.push({from: a, to: b, rawFrom: a, rawTo: b, spatial: lookupSpatialRelation('left')})
        continue
      }
      if (dirA === 'right' && dirB === 'left') {
        edges.push({from: a, to: b, rawFrom: a, rawTo: b, spatial: lookupSpatialRelation('right')})
        continue
      }
    }

    // 3b. "Y and S are in a vertical/horizontal line with Y on top" / "A and V are both there with the object V below the object A"
    const lineWith = sent.match(
      /^(.+?)\s+and\s+(.+?)\s+are\s+(?:in\s+a\s+(?:vertical|horizontal)\s+line|both\s+there)\s+with\s+(.+?)\s+(on\s+top|at\s+the\s+top|at\s+the\s+bottom|on\s+the\s+bottom|on\s+the\s+left|on\s+the\s+right|(?:above|below|under|over|left\s+of|right\s+of)\s+.+)$/i
    )
    if (lineWith) {
      const pair1 = canonicalizeSpatialEntity(lineWith[1])
      const pair2 = canonicalizeSpatialEntity(lineWith[2])
      const x = canonicalizeSpatialEntity(lineWith[3])
      const pred = lineWith[4].trim()
      const predLow = pred.toLowerCase()
      const other = x.toLowerCase() === pair1.toLowerCase() ? pair2 : pair1
      if (/^(?:on|at\s+the)\s+top$/.test(predLow)) {
        edges.push({from: x, to: other, rawFrom: x, rawTo: other, spatial: lookupSpatialRelation('above')})
        continue
      }
      if (/^(?:on|at)\s+the\s+bottom$/.test(predLow)) {
        edges.push({from: x, to: other, rawFrom: x, rawTo: other, spatial: lookupSpatialRelation('below')})
        continue
      }
      if (predLow === 'on the left') {
        edges.push({from: x, to: other, rawFrom: x, rawTo: other, spatial: lookupSpatialRelation('left')})
        continue
      }
      if (predLow === 'on the right') {
        edges.push({from: x, to: other, rawFrom: x, rawTo: other, spatial: lookupSpatialRelation('right')})
        continue
      }
      const parsedP = parseSpatialComplement(pred)
      if (x && parsedP?.spatial && parsedP?.object) {
        edges.push({from: x, to: parsedP.object, rawFrom: x, rawTo: parsedP.object, spatial: parsedP.spatial})
        continue
      }
    }

    // 4. Strip leading symmetric alignment prefix: "M and G are parallel, and M [is] on the right of G" / "U and F are horizontal and ..."
    let coreSent = sent.replace(
      /^.+?\s+and\s+.+?\s+are\s+(?:parallel|horizontal|vertical|next\s+to\s+each\s+other|aligned)(?:\s*,\s*|\s+)and\s+/i,
      ''
    )

    // 5. "<A> presents <dir> [to|of] <B>"
    const presMatch = coreSent.match(/^(.+?)\s+presents\s+(.+?)\s+(?:to|of)\s+(.+)$/i)
    if (presMatch) {
      const a = canonicalizeSpatialEntity(presMatch[1])
      const sp = lookupSpatialRelation(presMatch[2])
      const b = canonicalizeSpatialEntity(presMatch[3])
      if (a && b && sp) {
        edges.push({from: a, to: b, rawFrom: a, rawTo: b, spatial: sp})
        continue
      }
    }
    const presDirect = coreSent.match(/^(.+?)\s+presents\s+(above|below|over|under|left|right)\s+(.+)$/i)
    if (presDirect) {
      const a = canonicalizeSpatialEntity(presDirect[1])
      const sp = lookupSpatialRelation(presDirect[2])
      const b = canonicalizeSpatialEntity(presDirect[3])
      if (a && b && sp) {
        edges.push({from: a, to: b, rawFrom: a, rawTo: b, spatial: sp})
        continue
      }
    }

    // 6. Inverted PP-first spatial sentence: "To the south of X is Y" / "Behind X there is Y"
    const invMatch = coreSent.match(/^(to\s+the\s+[a-z-]+\s+of|in\s+front\s+of|behind|above|below|over|under|inside|within)\s+(.+?)\s+(?:there\s+)?(?:is|are)\s+(.+)$/i)
    if (invMatch) {
      const sp = lookupSpatialRelation(invMatch[1].replace(/\s+of$/i, '')) || lookupSpatialRelation(invMatch[1])
      const anchor = canonicalizeSpatialEntity(invMatch[2])
      const subj = canonicalizeSpatialEntity(invMatch[3])
      if (sp && anchor && subj) {
        edges.push({from: subj, to: anchor, rawFrom: subj, rawTo: anchor, spatial: sp})
        continue
      }
    }

    // 7. Standard "<A> [is|are] <spatialComplement>" (including verbless ellipsis after parallel prefix: "M on the right of G")
    const copMatch = coreSent.match(/^(.+?)\s+(?:is|are|was|were)\s+(.+)$/i) || coreSent.match(/^([A-Za-z0-9]{1,3})\s+((?:on|to|at|in)\s+.+)$/i)
    if (copMatch) {
      const a = canonicalizeSpatialEntity(copMatch[1])
      const parsed = parseSpatialComplement(copMatch[2])
      if (a && parsed?.spatial && parsed?.object) {
        edges.push({from: a, to: parsed.object, rawFrom: a, rawTo: parsed.object, spatial: parsed.spatial})
      }
    }
  }

  return edges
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
