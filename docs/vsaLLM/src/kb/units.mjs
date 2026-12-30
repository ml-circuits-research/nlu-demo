// Measurement units, physical/temporal scales, and comparative degree lexicon for vsaLLM.
// Supports unit conversion (e.g. weeks <-> days, hours <-> minutes, km <-> m) while preserving
// exact surface units when quantities share the same unit (e.g. "two nights" vs "five nights" -> "by three nights").

import {CLOSED_CLASS_WORDS, LEADING_ART, NUMBER_WORDS} from './grammar.mjs'
import {CURRENCY_LEXICON} from './lexicon.mjs'

const REGISTERED_CALENDAR_TERMS = new Set()

export function registerCalendarTerms(terms) {
  for (const t of terms ?? []) {
    const clean = String(t ?? '').trim().toLowerCase()
    if (clean) {
      REGISTERED_CALENDAR_TERMS.add(clean)
      REGISTERED_CALENDAR_TERMS.add(`${clean}s`)
    }
  }
}

export function isRegisteredCalendarTerm(word) {
  return REGISTERED_CALENDAR_TERMS.has(String(word ?? '').trim().toLowerCase())
}

export const UNIT_TABLE = Object.freeze({
  second: {unit: 'second', plural: 'seconds', scale: 'duration', baseUnit: 'day', factor: 1 / 86400},
  sec: {unit: 'second', plural: 'seconds', scale: 'duration', baseUnit: 'day', factor: 1 / 86400},
  seconds: {unit: 'second', plural: 'seconds', scale: 'duration', baseUnit: 'day', factor: 1 / 86400},
  minute: {unit: 'minute', plural: 'minutes', scale: 'duration', baseUnit: 'day', factor: 1 / 1440},
  min: {unit: 'minute', plural: 'minutes', scale: 'duration', baseUnit: 'day', factor: 1 / 1440},
  mins: {unit: 'minute', plural: 'minutes', scale: 'duration', baseUnit: 'day', factor: 1 / 1440},
  minutes: {unit: 'minute', plural: 'minutes', scale: 'duration', baseUnit: 'day', factor: 1 / 1440},
  hour: {unit: 'hour', plural: 'hours', scale: 'duration', baseUnit: 'day', factor: 1 / 24},
  hr: {unit: 'hour', plural: 'hours', scale: 'duration', baseUnit: 'day', factor: 1 / 24},
  hrs: {unit: 'hour', plural: 'hours', scale: 'duration', baseUnit: 'day', factor: 1 / 24},
  hours: {unit: 'hour', plural: 'hours', scale: 'duration', baseUnit: 'day', factor: 1 / 24},
  night: {unit: 'night', plural: 'nights', scale: 'duration', baseUnit: 'day', factor: 1},
  nights: {unit: 'night', plural: 'nights', scale: 'duration', baseUnit: 'day', factor: 1},
  day: {unit: 'day', plural: 'days', scale: 'duration', baseUnit: 'day', factor: 1},
  days: {unit: 'day', plural: 'days', scale: 'duration', baseUnit: 'day', factor: 1},
  week: {unit: 'week', plural: 'weeks', scale: 'duration', baseUnit: 'day', factor: 7},
  weeks: {unit: 'week', plural: 'weeks', scale: 'duration', baseUnit: 'day', factor: 7},
  month: {unit: 'month', plural: 'months', scale: 'duration', baseUnit: 'day', factor: 30},
  months: {unit: 'month', plural: 'months', scale: 'duration', baseUnit: 'day', factor: 30},
  year: {unit: 'year', plural: 'years', scale: 'duration', baseUnit: 'day', factor: 365},
  years: {unit: 'year', plural: 'years', scale: 'duration', baseUnit: 'day', factor: 365},

  mm: {unit: 'mm', plural: 'mm', scale: 'length', baseUnit: 'm', factor: 0.001},
  cm: {unit: 'cm', plural: 'cm', scale: 'length', baseUnit: 'm', factor: 0.01},
  inch: {unit: 'inch', plural: 'inches', scale: 'length', baseUnit: 'm', factor: 0.0254},
  inches: {unit: 'inch', plural: 'inches', scale: 'length', baseUnit: 'm', factor: 0.0254},
  foot: {unit: 'foot', plural: 'feet', scale: 'length', baseUnit: 'm', factor: 0.3048},
  feet: {unit: 'foot', plural: 'feet', scale: 'length', baseUnit: 'm', factor: 0.3048},
  yard: {unit: 'yard', plural: 'yards', scale: 'length', baseUnit: 'm', factor: 0.9144},
  yards: {unit: 'yard', plural: 'yards', scale: 'length', baseUnit: 'm', factor: 0.9144},
  m: {unit: 'm', plural: 'm', scale: 'length', baseUnit: 'm', factor: 1},
  meter: {unit: 'meter', plural: 'meters', scale: 'length', baseUnit: 'm', factor: 1},
  meters: {unit: 'meter', plural: 'meters', scale: 'length', baseUnit: 'm', factor: 1},
  metre: {unit: 'metre', plural: 'metres', scale: 'length', baseUnit: 'm', factor: 1},
  metres: {unit: 'metre', plural: 'metres', scale: 'length', baseUnit: 'm', factor: 1},
  km: {unit: 'km', plural: 'km', scale: 'length', baseUnit: 'm', factor: 1000},
  kilometer: {unit: 'kilometer', plural: 'kilometers', scale: 'length', baseUnit: 'm', factor: 1000},
  kilometers: {unit: 'kilometer', plural: 'kilometers', scale: 'length', baseUnit: 'm', factor: 1000},
  mile: {unit: 'mile', plural: 'miles', scale: 'length', baseUnit: 'm', factor: 1609.344},
  miles: {unit: 'mile', plural: 'miles', scale: 'length', baseUnit: 'm', factor: 1609.344},

  g: {unit: 'g', plural: 'g', scale: 'mass', baseUnit: 'kg', factor: 0.001},
  gram: {unit: 'gram', plural: 'grams', scale: 'mass', baseUnit: 'kg', factor: 0.001},
  grams: {unit: 'gram', plural: 'grams', scale: 'mass', baseUnit: 'kg', factor: 0.001},
  oz: {unit: 'ounce', plural: 'ounces', scale: 'mass', baseUnit: 'kg', factor: 0.0283495},
  ounce: {unit: 'ounce', plural: 'ounces', scale: 'mass', baseUnit: 'kg', factor: 0.0283495},
  ounces: {unit: 'ounce', plural: 'ounces', scale: 'mass', baseUnit: 'kg', factor: 0.0283495},
  lb: {unit: 'pound', plural: 'pounds', scale: 'mass', baseUnit: 'kg', factor: 0.45359237},
  lbs: {unit: 'pound', plural: 'pounds', scale: 'mass', baseUnit: 'kg', factor: 0.45359237},
  pound: {unit: 'pound', plural: 'pounds', scale: 'mass', baseUnit: 'kg', factor: 0.45359237},
  pounds: {unit: 'pound', plural: 'pounds', scale: 'mass', baseUnit: 'kg', factor: 0.45359237},
  kg: {unit: 'kg', plural: 'kg', scale: 'mass', baseUnit: 'kg', factor: 1},
  kilogram: {unit: 'kilogram', plural: 'kilograms', scale: 'mass', baseUnit: 'kg', factor: 1},
  kilograms: {unit: 'kilogram', plural: 'kilograms', scale: 'mass', baseUnit: 'kg', factor: 1},

  ml: {unit: 'ml', plural: 'ml', scale: 'volume', baseUnit: 'liter', factor: 0.001},
  milliliter: {unit: 'milliliter', plural: 'milliliters', scale: 'volume', baseUnit: 'liter', factor: 0.001},
  milliliters: {unit: 'milliliter', plural: 'milliliters', scale: 'volume', baseUnit: 'liter', factor: 0.001},
  millilitre: {unit: 'millilitre', plural: 'millilitres', scale: 'volume', baseUnit: 'liter', factor: 0.001},
  millilitres: {unit: 'millilitre', plural: 'millilitres', scale: 'volume', baseUnit: 'liter', factor: 0.001},
  cup: {unit: 'cup', plural: 'cups', scale: 'volume', baseUnit: 'liter', factor: 0.25},
  cups: {unit: 'cup', plural: 'cups', scale: 'volume', baseUnit: 'liter', factor: 0.25},
  pint: {unit: 'pint', plural: 'pints', scale: 'volume', baseUnit: 'liter', factor: 0.5},
  pints: {unit: 'pint', plural: 'pints', scale: 'volume', baseUnit: 'liter', factor: 0.5},
  l: {unit: 'liter', plural: 'liters', scale: 'volume', baseUnit: 'liter', factor: 1},
  liter: {unit: 'liter', plural: 'liters', scale: 'volume', baseUnit: 'liter', factor: 1},
  liters: {unit: 'liter', plural: 'liters', scale: 'volume', baseUnit: 'liter', factor: 1},
  litre: {unit: 'litre', plural: 'litres', scale: 'volume', baseUnit: 'liter', factor: 1},
  litres: {unit: 'litre', plural: 'litres', scale: 'volume', baseUnit: 'liter', factor: 1},
  gallon: {unit: 'gallon', plural: 'gallons', scale: 'volume', baseUnit: 'liter', factor: 3.78541},
  gallons: {unit: 'gallon', plural: 'gallons', scale: 'volume', baseUnit: 'liter', factor: 3.78541},

  euro: {unit: 'euro', plural: 'euros', scale: 'money', baseUnit: 'euro', factor: 1},
  euros: {unit: 'euro', plural: 'euros', scale: 'money', baseUnit: 'euro', factor: 1},
  eur: {unit: 'euro', plural: 'euros', scale: 'money', baseUnit: 'euro', factor: 1},
  dollar: {unit: 'dollar', plural: 'dollars', scale: 'money', baseUnit: 'dollar', factor: 1},
  dollars: {unit: 'dollar', plural: 'dollars', scale: 'money', baseUnit: 'dollar', factor: 1},
  usd: {unit: 'dollar', plural: 'dollars', scale: 'money', baseUnit: 'dollar', factor: 1},
  cent: {unit: 'cent', plural: 'cents', scale: 'money', baseUnit: 'dollar', factor: 0.01},
  cents: {unit: 'cent', plural: 'cents', scale: 'money', baseUnit: 'dollar', factor: 0.01},
  gbp: {unit: 'pound', plural: 'pounds', scale: 'money', baseUnit: 'gbp', factor: 1},
  penny: {unit: 'penny', plural: 'pence', scale: 'money', baseUnit: 'gbp', factor: 0.01},
  pence: {unit: 'penny', plural: 'pence', scale: 'money', baseUnit: 'gbp', factor: 0.01},
  yen: {unit: 'yen', plural: 'yen', scale: 'money', baseUnit: 'yen', factor: 1},
  franc: {unit: 'franc', plural: 'francs', scale: 'money', baseUnit: 'franc', factor: 1},
  francs: {unit: 'franc', plural: 'francs', scale: 'money', baseUnit: 'franc', factor: 1},
  krona: {unit: 'krona', plural: 'kronor', scale: 'money', baseUnit: 'krona', factor: 1},
  kronor: {unit: 'krona', plural: 'kronor', scale: 'money', baseUnit: 'krona', factor: 1},
  krone: {unit: 'krone', plural: 'kroner', scale: 'money', baseUnit: 'krone', factor: 1},
  kroner: {unit: 'krone', plural: 'kroner', scale: 'money', baseUnit: 'krone', factor: 1},
  zloty: {unit: 'zloty', plural: 'zloty', scale: 'money', baseUnit: 'zloty', factor: 1},
  zlote: {unit: 'zloty', plural: 'zlote', scale: 'money', baseUnit: 'zloty', factor: 1},
  leu: {unit: 'leu', plural: 'lei', scale: 'money', baseUnit: 'leu', factor: 1},
  lei: {unit: 'leu', plural: 'lei', scale: 'money', baseUnit: 'leu', factor: 1},
  forint: {unit: 'forint', plural: 'forints', scale: 'money', baseUnit: 'forint', factor: 1},
  forints: {unit: 'forint', plural: 'forints', scale: 'money', baseUnit: 'forint', factor: 1},
  peso: {unit: 'peso', plural: 'pesos', scale: 'money', baseUnit: 'peso', factor: 1},
  pesos: {unit: 'peso', plural: 'pesos', scale: 'money', baseUnit: 'peso', factor: 1},
  rupee: {unit: 'rupee', plural: 'rupees', scale: 'money', baseUnit: 'rupee', factor: 1},
  rupees: {unit: 'rupee', plural: 'rupees', scale: 'money', baseUnit: 'rupee', factor: 1},

  mph: {unit: 'mph', plural: 'mph', scale: 'speed', baseUnit: 'm/s', factor: 0.44704},
  'km/h': {unit: 'km/h', plural: 'km/h', scale: 'speed', baseUnit: 'm/s', factor: 1 / 3.6},
  'm/s': {unit: 'm/s', plural: 'm/s', scale: 'speed', baseUnit: 'm/s', factor: 1},
  celsius: {unit: '°C', plural: '°C', scale: 'temperature', baseUnit: '°C', factor: 1},
  '°c': {unit: '°C', plural: '°C', scale: 'temperature', baseUnit: '°C', factor: 1},
  fahrenheit: {unit: '°F', plural: '°F', scale: 'temperature', baseUnit: '°F', factor: 1},
  '°f': {unit: '°F', plural: '°F', scale: 'temperature', baseUnit: '°F', factor: 1}
})

export const COMPARATIVE_TABLE = Object.freeze({
  longer: {label: 'longer', way: 'up', scales: ['duration', 'length']},
  longest: {label: 'longest', way: 'up', scales: ['duration', 'length'], superlative: true},
  shorter: {label: 'shorter', way: 'down', scales: ['duration', 'length']},
  shortest: {label: 'shortest', way: 'down', scales: ['duration', 'length'], superlative: true},
  briefer: {label: 'briefer', way: 'down', scales: ['duration']},
  taller: {label: 'taller', way: 'up', scales: ['length']},
  tallest: {label: 'tallest', way: 'up', scales: ['length'], superlative: true},
  wider: {label: 'wider', way: 'up', scales: ['length']},
  narrower: {label: 'narrower', way: 'down', scales: ['length']},
  deeper: {label: 'deeper', way: 'up', scales: ['length']},
  shallower: {label: 'shallower', way: 'down', scales: ['length']},
  more: {label: 'more', way: 'up', scales: ['duration', 'length', 'mass', 'volume', 'money', 'age', 'speed', 'temperature', 'amount']},
  most: {label: 'most', way: 'up', scales: ['duration', 'length', 'mass', 'volume', 'money', 'age', 'speed', 'temperature', 'amount'], superlative: true},
  less: {label: 'less', way: 'down', scales: ['duration', 'length', 'mass', 'volume', 'money', 'age', 'speed', 'temperature', 'amount']},
  fewer: {label: 'fewer', way: 'down', scales: ['duration', 'money', 'amount']},
  least: {label: 'least', way: 'down', scales: ['duration', 'length', 'mass', 'volume', 'money', 'age', 'speed', 'temperature', 'amount'], superlative: true},
  fewest: {label: 'fewest', way: 'down', scales: ['duration', 'money', 'amount'], superlative: true},
  larger: {label: 'larger', way: 'up', scales: ['length', 'mass', 'volume', 'amount']},
  largest: {label: 'largest', way: 'up', scales: ['length', 'mass', 'volume', 'amount'], superlative: true},
  bigger: {label: 'bigger', way: 'up', scales: ['length', 'mass', 'volume', 'amount']},
  biggest: {label: 'biggest', way: 'up', scales: ['length', 'mass', 'volume', 'amount'], superlative: true},
  smaller: {label: 'smaller', way: 'down', scales: ['length', 'mass', 'volume', 'amount']},
  smallest: {label: 'smallest', way: 'down', scales: ['length', 'mass', 'volume', 'amount'], superlative: true},
  higher: {label: 'higher', way: 'up', scales: ['length', 'money', 'temperature', 'amount']},
  lower: {label: 'lower', way: 'down', scales: ['length', 'money', 'temperature', 'amount']},
  heavier: {label: 'heavier', way: 'up', scales: ['mass']},
  heaviest: {label: 'heaviest', way: 'up', scales: ['mass'], superlative: true},
  lighter: {label: 'lighter', way: 'down', scales: ['mass']},
  lightest: {label: 'lightest', way: 'down', scales: ['mass'], superlative: true},
  faster: {label: 'faster', way: 'up', scales: ['speed']},
  fastest: {label: 'fastest', way: 'up', scales: ['speed'], superlative: true},
  quicker: {label: 'quicker', way: 'up', scales: ['speed', 'duration']},
  slower: {label: 'slower', way: 'down', scales: ['speed']},
  slowest: {label: 'slowest', way: 'down', scales: ['speed'], superlative: true},
  fuller: {label: 'fuller', way: 'up', scales: ['volume']},
  emptier: {label: 'emptier', way: 'down', scales: ['volume']},
  older: {label: 'older', way: 'up', scales: ['age', 'duration']},
  oldest: {label: 'oldest', way: 'up', scales: ['age', 'duration'], superlative: true},
  younger: {label: 'younger', way: 'down', scales: ['age', 'duration']},
  youngest: {label: 'youngest', way: 'down', scales: ['age', 'duration'], superlative: true},
  earlier: {label: 'earlier', way: 'down', scales: ['time']},
  earliest: {label: 'earliest', way: 'down', scales: ['time'], superlative: true},
  before: {label: 'before', way: 'down', scales: ['time']},
  later: {label: 'later', way: 'up', scales: ['time']},
  latest: {label: 'latest', way: 'up', scales: ['time'], superlative: true},
  after: {label: 'after', way: 'up', scales: ['time']},
  farther: {label: 'farther', way: 'up', scales: ['length']},
  further: {label: 'further', way: 'up', scales: ['length']},
  closer: {label: 'closer', way: 'down', scales: ['length']},
  nearer: {label: 'nearer', way: 'down', scales: ['length']},
  warmer: {label: 'warmer', way: 'up', scales: ['temperature']},
  hotter: {label: 'hotter', way: 'up', scales: ['temperature']},
  cooler: {label: 'cooler', way: 'down', scales: ['temperature']},
  colder: {label: 'colder', way: 'down', scales: ['temperature']},
  cheaper: {label: 'cheaper', way: 'down', scales: ['money']},
  cheapest: {label: 'cheapest', way: 'down', scales: ['money'], superlative: true},
  pricier: {label: 'pricier', way: 'up', scales: ['money']},
  priciest: {label: 'priciest', way: 'up', scales: ['money'], superlative: true},
  costlier: {label: 'costlier', way: 'up', scales: ['money']}
})

const SMALL_NUMBER_NAMES = Object.freeze({
  0: 'zero',
  1: 'one',
  2: 'two',
  3: 'three',
  4: 'four',
  5: 'five',
  6: 'six',
  7: 'seven',
  8: 'eight',
  9: 'nine',
  10: 'ten',
  11: 'eleven',
  12: 'twelve'
})

export function lookupUnit(word) {
  const k = String(word ?? '').trim().toLowerCase()
  return Object.hasOwn(UNIT_TABLE, k) ? UNIT_TABLE[k] : null
}

export function comparativeOf(word) {
  const k = String(word ?? '').trim().toLowerCase()
  return Object.hasOwn(COMPARATIVE_TABLE, k) ? COMPARATIVE_TABLE[k] : null
}

export function parseNumberToken(raw) {
  if (typeof raw === 'number') return Number.isFinite(raw) ? raw : null
  const s = String(raw ?? '').trim().toLowerCase().replace(/,/g, '')
  if (!s) return null
  if (/^[+-]?\d+(?:\.\d+)?$/.test(s)) {
    const n = Number(s)
    return Number.isFinite(n) ? n : null
  }
  if (Object.hasOwn(NUMBER_WORDS, s)) return NUMBER_WORDS[s]
  const parts = s.replace(/-/g, ' ').split(/\s+/).filter(Boolean)
  if (
    parts.length === 2 &&
    Object.hasOwn(NUMBER_WORDS, parts[0]) &&
    Object.hasOwn(NUMBER_WORDS, parts[1]) &&
    NUMBER_WORDS[parts[0]] >= 20 &&
    NUMBER_WORDS[parts[1]] < 10
  ) {
    return NUMBER_WORDS[parts[0]] + NUMBER_WORDS[parts[1]]
  }
  return null
}

export function parseClockTime(raw) {
  const s = String(raw ?? '')
    .trim()
    .toLowerCase()
    .replace(/^(?:at|from|until|by|around|about)\s+/, '')
    .replace(/[.,;!?]+$/g, '')
    .trim()
  if (!s) return null
  if (s === 'noon') return {hours: 12, minutes: 0, totalMinutes: 720, use12h: false, zeroPaddedHour: true, formatted: '12:00'}
  if (s === 'midnight') return {hours: 0, minutes: 0, totalMinutes: 0, use12h: false, zeroPaddedHour: true, formatted: '00:00'}
  const clock = s.match(/^(\d{1,2}):(\d{2})(?:\s*(am|pm))?$/)
  if (clock) {
    let h = Number(clock[1])
    const m = Number(clock[2])
    const zeroPaddedHour = clock[1].length === 2 && clock[1].startsWith('0')
    if (m >= 60 || h > 23) return null
    if (clock[3]) {
      if (h < 1 || h > 12) return null
      if (clock[3] === 'pm' && h !== 12) h += 12
      if (clock[3] === 'am' && h === 12) h = 0
    }
    return {
      hours: h,
      minutes: m,
      totalMinutes: h * 60 + m,
      use12h: Boolean(clock[3]),
      zeroPaddedHour,
      formatted: formatClockMinutes(h * 60 + m, {use12h: Boolean(clock[3]), zeroPaddedHour})
    }
  }
  const hourOnly = s.match(/^(\d{1,2})\s*(am|pm)$/)
  if (hourOnly) {
    let h = Number(hourOnly[1])
    if (h < 1 || h > 12) return null
    if (hourOnly[2] === 'pm' && h !== 12) h += 12
    if (hourOnly[2] === 'am' && h === 12) h = 0
    return {
      hours: h,
      minutes: 0,
      totalMinutes: h * 60,
      use12h: true,
      zeroPaddedHour: false,
      formatted: formatClockMinutes(h * 60, {use12h: true})
    }
  }
  // Spoken English clock phrases ("a quarter past 5 in the evening", "half past seven", "quarter to 8 in the morning")
  const spoken = s
    .replace(/^(?:a\s+)/, '')
    .replace(/,?\s*please$/i, '')
    .trim()
  const spokenMatch = spoken.match(
    /^(quarter\s+past|half\s+past|quarter\s+to)\s+([a-z0-9]+)(?:\s+in\s+the\s+(morning|afternoon|evening)|\s+at\s+(night))?$/i
  )
  if (spokenMatch) {
    let h = parseNumberToken(spokenMatch[2])
    if (h !== null && Number.isInteger(h) && h >= 1 && h <= 23) {
      const rel = spokenMatch[1].toLowerCase().replace(/\s+/g, ' ')
      const period = (spokenMatch[3] || spokenMatch[4] || '').toLowerCase()
      let m = 0
      if (rel === 'quarter past') m = 15
      else if (rel === 'half past') m = 30
      else if (rel === 'quarter to') {
        m = 45
        h = h === 1 ? 12 : h - 1
      }
      if ((period === 'afternoon' || period === 'evening' || period === 'night') && h < 12) h += 12
      if (period === 'morning' && h === 12) h = 0
      return {
        hours: h,
        minutes: m,
        totalMinutes: h * 60 + m,
        use12h: Boolean(period),
        zeroPaddedHour: false,
        spoken: true,
        rawSpoken: spoken,
        formatted: formatClockMinutes(h * 60 + m, {use12h: false, zeroPaddedHour: true})
      }
    }
  }
  return null
}

export function formatClockMinutes(totalMinutes, {use12h = false, zeroPaddedHour = false} = {}) {
  const mod = ((Math.round(totalMinutes) % 1440) + 1440) % 1440
  const h = Math.floor(mod / 60)
  const m = mod % 60
  const mm = String(m).padStart(2, '0')
  if (use12h) {
    const ap = h >= 12 ? 'pm' : 'am'
    const h12 = h % 12 === 0 ? 12 : h % 12
    return `${h12}:${mm} ${ap}`
  }
  const hh = zeroPaddedHour ? String(h).padStart(2, '0') : String(h)
  return `${hh}:${mm}`
}

export function parseEntityDesignator(raw) {
  const clean = String(raw ?? '')
    .trim()
    .replace(/^[.,;:!?()[\]{}"'“”‘’]+|[.,;:!?()[\]{}"'“”‘’]+$/g, '')
    .trim()
  if (!clean) return null
  const rawToks = clean.split(/\s+/).filter(Boolean)
  const toks = [...rawToks]
  while (toks.length > 2 && LEADING_ART.has(toks[0].toLowerCase())) {
    toks.shift()
  }
  if (toks.length < 2 || toks.length > 3) return null
  const idxTok = toks.at(-1)
  const idxLow = idxTok.toLowerCase()
  if (idxLow === 'am' || idxLow === 'pm') return null
  const isDigitIndex = /^\d{1,4}$/.test(idxTok)
  const isCodeIndex = /^[A-Z]\d{0,3}$/.test(idxTok)
  if (!isDigitIndex && !isCodeIndex) return null

  const headToks = toks.slice(0, -1)
  for (const ht of headToks) {
    const low = ht.toLowerCase()
    if (!/^[a-z][\p{L}-]{1,}$/iu.test(ht)) return null
    if (CLOSED_CLASS_WORDS.has(low)) return null
    if (isRegisteredCalendarTerm(low)) return null
    if (lookupUnit(low) || Object.hasOwn(CURRENCY_LEXICON, low)) return null
    if (low === 'aged' || parseNumberToken(low) !== null) return null
  }
  const head = headToks.join(' ')
  return {
    head,
    index: idxTok,
    label: `${head} ${idxTok}`,
    unitDim: 'designator'
  }
}

export function isEntityDesignator(raw) {
  return parseEntityDesignator(raw) !== null
}

const PHYSICAL_UNIT_DIMS = new Set(['duration', 'length', 'mass', 'volume', 'speed', 'temperature', 'age'])

export function unitDimensionOf({scale = '', unit = '', raw = '', countNoun = '', isDesignator = false} = {}) {
  if (isDesignator || (raw && isEntityDesignator(raw))) return 'designator'
  const sc = String(scale ?? '').trim().toLowerCase()
  const un = String(unit ?? '').trim().toLowerCase()
  if (sc === 'clock' || un === 'clock') return 'clock'
  if (sc === 'money' || (un && (lookupUnit(un)?.scale === 'money' || Object.hasOwn(CURRENCY_LEXICON, un)))) {
    return 'currency'
  }
  if (PHYSICAL_UNIT_DIMS.has(sc)) return sc
  const uInfo = un ? lookupUnit(un) : null
  if (uInfo && PHYSICAL_UNIT_DIMS.has(uInfo.scale)) return uInfo.scale
  if (sc === 'amount' || sc.startsWith('count:') || countNoun || (un && !uInfo)) return 'count'
  return 'none'
}

export function parseQuantityPhrase(raw) {
  const s = String(raw ?? '').trim()
  if (!s) return null
  if (isEntityDesignator(s)) return null

  const cleanNoTrail = s.replace(/[.,;!?]+$/g, '').trim()

  // Prefix currency symbol ("$20", "€12.50", "£45", "$12 an hour", "$18.00 per day")
  const symMatch = cleanNoTrail.match(/^([€$£])\s*(\d+(?:\.\d+)?)(?:\s+(?:per|a|an|every|each)\s+([a-z]+))?$/i)
  if (symMatch) {
    const curName = CURRENCY_LEXICON[symMatch[1]]
    const u = lookupUnit(curName) || {unit: curName, plural: curName + 's', scale: 'money', baseUnit: curName, factor: 1}
    const n = Number(symMatch[2])
    const rawPer = symMatch[3] ? symMatch[3].toLowerCase() : ''
    const perU = rawPer ? lookupUnit(rawPer) : null
    return {
      value: n,
      unit: u.unit,
      plural: u.plural,
      scale: 'money',
      canonicalValue: n * u.factor,
      baseUnit: u.baseUnit,
      ...(rawPer
        ? {
            perUnit: perU ? perU.unit : rawPer,
            perScale: perU ? perU.scale : 'count',
            isRate: true
          }
        : {}),
      raw: s
    }
  }

  // Hyphenated number-noun attributives ("120-page book", "a 120-page book", "4-star hotel")
  const hyphMatch = cleanNoTrail.replace(/^(?:a|an|the)\s+/i, '').match(/^(\d+(?:\.\d+)?)-([a-z]{2,})(?:\s+[a-z]+)?$/i)
  if (hyphMatch) {
    const n = Number(hyphMatch[1])
    const stem = hyphMatch[2].toLowerCase()
    const u = lookupUnit(stem)
    if (u) {
      return {value: n, unit: u.unit, plural: u.plural, scale: u.scale, canonicalValue: n * u.factor, baseUnit: u.baseUnit, raw: s}
    }
    const pluralNoun = stem.endsWith('s') ? stem : `${stem}s`
    return {
      value: n,
      unit: '',
      countNoun: pluralNoun,
      singularCount: stem,
      scale: 'amount',
      canonicalValue: n,
      baseUnit: 'count',
      raw: s
    }
  }

  const lowerClean = s.toLowerCase().replace(/[.,;!?]+$/g, '').trim()
  if (lowerClean === 'half an hour' || lowerClean === 'a half hour') {
    const u = UNIT_TABLE.minute
    return {value: 30, unit: u.unit, plural: u.plural, scale: 'duration', canonicalValue: 30 * u.factor, baseUnit: u.baseUnit, raw: s}
  }
  if (lowerClean === 'an hour and a half' || lowerClean === 'one hour and a half') {
    const u = UNIT_TABLE.minute
    return {value: 90, unit: u.unit, plural: u.plural, scale: 'duration', canonicalValue: 90 * u.factor, baseUnit: u.baseUnit, raw: s}
  }
  if (lowerClean === 'a quarter of an hour' || lowerClean === 'quarter of an hour') {
    const u = UNIT_TABLE.minute
    return {value: 15, unit: u.unit, plural: u.plural, scale: 'duration', canonicalValue: 15 * u.factor, baseUnit: u.baseUnit, raw: s}
  }

  // Age phrase ("7 years old", "nine years old", "aged 11", "6 months old")
  const ageSuffix = lowerClean.match(/^(.+?)\s+(years?|yrs?|months?)\s+old$/)
  if (ageSuffix) {
    const n = parseNumberToken(ageSuffix[1])
    if (n !== null) {
      const isMonths = ageSuffix[2].startsWith('month')
      return {
        value: n,
        unit: isMonths ? 'month' : 'year',
        plural: isMonths ? 'months' : 'years',
        scale: 'age',
        canonicalValue: isMonths ? n / 12 : n,
        baseUnit: 'year',
        isAge: true,
        raw: s
      }
    }
  }
  const agedPrefix = lowerClean.match(/^aged\s+(.+)$/)
  if (agedPrefix) {
    const n = parseNumberToken(agedPrefix[1])
    if (n !== null) {
      return {value: n, unit: 'year', plural: 'years', scale: 'age', canonicalValue: n, baseUnit: 'year', isAge: true, raw: s}
    }
  }

  // Compound same-scale quantity ("1 hour 15 minutes", "2 hours and 10 minutes", "1 m 50 cm")
  const compoundParts = lowerClean.split(/\s+(?:and\s+)?/)
  if (compoundParts.length === 4) {
    const n1 = parseNumberToken(compoundParts[0])
    const u1 = lookupUnit(compoundParts[1])
    const n2 = parseNumberToken(compoundParts[2])
    const u2 = lookupUnit(compoundParts[3])
    if (n1 !== null && u1 && n2 !== null && u2 && u1.scale === u2.scale) {
      const finer = u1.factor > u2.factor ? u2 : u1
      const c1 = (n1 * u1.factor) / finer.factor
      const c2 = (n2 * u2.factor) / finer.factor
      const totalInFiner = Math.round((c1 + c2) * 1e6) / 1e6
      return {
        value: totalInFiner,
        unit: finer.unit,
        plural: finer.plural,
        scale: finer.scale,
        canonicalValue: n1 * u1.factor + n2 * u2.factor,
        baseUnit: finer.baseUnit,
        compound: true,
        raw: s
      }
    }
  }

  const tokens = lowerClean.split(/\s+/).filter(Boolean)
  if (!tokens.length) return null

  if (tokens.length === 1) {
    const n = parseNumberToken(tokens[0])
    if (n !== null) return {value: n, unit: '', scale: 'amount', canonicalValue: n, baseUnit: '', raw: s}
    const u = lookupUnit(tokens[0])
    if (u) return {value: 1, unit: u.unit, plural: u.plural, scale: u.scale, canonicalValue: u.factor, baseUnit: u.baseUnit, raw: s}
    return null
  }

  // Strip trailing frequency/per-unit rate modifier ("850 euros a month" / "60 miles per hour" / "7 hours per room")
  // while preserving `perUnit` & `perScale` metadata for dimensional rate scaling!
  let coreTokens = tokens
  let rateMeta = null
  if (
    tokens.length >= 4 &&
    (tokens.at(-2) === 'per' || tokens.at(-2) === 'a' || tokens.at(-2) === 'an' || tokens.at(-2) === 'each' || tokens.at(-2) === 'every')
  ) {
    const rawDenom = tokens.at(-1)
    const denomU = lookupUnit(rawDenom)
    const maybeNumU = lookupUnit(tokens.at(-3))
    if (maybeNumU || denomU || tokens.at(-2) === 'per') {
      coreTokens = tokens.slice(0, -2)
      rateMeta = {
        perUnit: denomU ? denomU.unit : rawDenom,
        perScale: denomU ? denomU.scale : 'count',
        isRate: true
      }
    }
  }

  // e.g. "two nights", "a week", "25 days", "twenty-five km", "12 euros", "25 mph"
  const lastU = lookupUnit(coreTokens.at(-1))
  if (lastU) {
    const numPart = coreTokens.slice(0, -1).join(' ')
    const n = parseNumberToken(numPart)
    if (n !== null) {
      const speedRateMeta =
        !rateMeta && lastU.scale === 'speed'
          ? lastU.unit === 'mph'
            ? {perUnit: 'hour', perScale: 'duration', numUnit: 'mile', numScale: 'length', isRate: true}
            : lastU.unit === 'km/h'
              ? {perUnit: 'hour', perScale: 'duration', numUnit: 'km', numScale: 'length', isRate: true}
              : lastU.unit === 'm/s'
                ? {perUnit: 'second', perScale: 'duration', numUnit: 'm', numScale: 'length', isRate: true}
                : null
          : null
      return {
        value: n,
        unit: lastU.unit,
        plural: lastU.plural,
        scale: lastU.scale,
        canonicalValue: n * lastU.factor,
        baseUnit: lastU.baseUnit,
        ...(rateMeta ?? speedRateMeta ?? {}),
        raw: s
      }
    }
  }
  // Plain multi-token number ("twenty five") without unit
  const plainNum = parseNumberToken(coreTokens.join(' '))
  if (plainNum !== null) {
    return {value: plainNum, unit: '', scale: 'amount', canonicalValue: plainNum, baseUnit: '', ...(rateMeta ?? {}), raw: s}
  }
  // Counted noun phrase ("3 apples", "six pears") — discrete count (`scale: 'amount'`).
  // Note: indefinite articles "a"/"an" are only numeric 1 before genuine units ("a week", "an hour"),
  // NEVER before ordinary nouns ("a plumber", "an architect")!
  const tail = coreTokens.at(-1)
  if (tail && /^[a-z]{2,}$/.test(tail) && tail !== 'am' && tail !== 'pm') {
    const numPart = coreTokens.slice(0, -1).join(' ')
    if (numPart !== 'a' && numPart !== 'an') {
      const n = parseNumberToken(numPart)
      if (n !== null) {
        return {
          value: n,
          unit: '',
          countNoun: tail,
          scale: 'amount',
          canonicalValue: n,
          baseUnit: 'count',
          ...(rateMeta ?? {}),
          raw: s
        }
      }
    }
  }
  return null
}

const ORDINAL_DENOMINATORS = Object.freeze({
  half: 2,
  halves: 2,
  third: 3,
  thirds: 3,
  quarter: 4,
  quarters: 4,
  fourth: 4,
  fourths: 4,
  fifth: 5,
  fifths: 5,
  sixth: 6,
  sixths: 6,
  eighth: 8,
  eighths: 8,
  tenth: 10,
  tenths: 10
})

export function parseFractionPhrase(raw) {
  const s = String(raw ?? '')
    .trim()
    .toLowerCase()
    .replace(/[.,;!?]+$/g, '')
    .replace(/\s+of$/i, '')
    .trim()
  if (!s) return null
  const slash = s.match(/^(\d+)\s*\/\s*(\d+)$/)
  if (slash) {
    const num = Number(slash[1])
    const den = Number(slash[2])
    if (den > 0 && Number.isFinite(num)) return {numerator: num, denominator: den, factor: num / den, raw: s}
  }
  const toks = s.replace(/-/g, ' ').split(/\s+/).filter(Boolean)
  if (toks.length === 1 && Object.hasOwn(ORDINAL_DENOMINATORS, toks[0])) {
    const den = ORDINAL_DENOMINATORS[toks[0]]
    return {numerator: 1, denominator: den, factor: 1 / den, raw: s}
  }
  if (toks.length === 2 && Object.hasOwn(ORDINAL_DENOMINATORS, toks[1])) {
    const den = ORDINAL_DENOMINATORS[toks[1]]
    const num = toks[0] === 'a' || toks[0] === 'an' || toks[0] === 'one' ? 1 : parseNumberToken(toks[0])
    if (num !== null && den > 0) {
      return {numerator: num, denominator: den, factor: num / den, raw: s}
    }
  }
  return null
}

export function parsePercentagePhrase(raw) {
  const s = String(raw ?? '').trim().toLowerCase().replace(/[.,;!?]+$/g, '').trim()
  if (!s) return null
  const m = s.match(/^([+-]?\d+(?:\.\d+)?)\s*(?:%|\s+percent)\s*(more|higher|increase|extra|less|fewer|lower|off|discount|of|as\s+many|as\s+much)?$/i)
  if (!m) return null
  const pct = Number(m[1])
  if (!Number.isFinite(pct)) return null
  const mod = (m[2] || '').replace(/\s+/g, ' ').toLowerCase()
  const kind =
    mod === 'more' || mod === 'higher' || mod === 'increase' || mod === 'extra'
      ? 'more'
      : mod === 'less' || mod === 'fewer' || mod === 'lower' || mod === 'off' || mod === 'discount'
        ? 'less'
        : 'of'
  const factor = kind === 'more' ? 1 + pct / 100 : kind === 'less' ? 1 - pct / 100 : pct / 100
  return {percent: pct, kind, factor, raw: s}
}

export function parseMultiplierPhrase(raw) {
  const s = String(raw ?? '').trim().toLowerCase().replace(/[.,;!?]+$/g, '').trim()
  if (!s) return null
  if (s === 'twice' || s === 'double' || s === 'doubled') return {factor: 2, raw: s}
  if (s === 'thrice' || s === 'triple' || s === 'tripled') return {factor: 3, raw: s}
  const m = s.match(/^([a-z0-9-]+)\s+times(?:\s+as\s+(?:many|much))?$/i)
  if (m) {
    const n = parseNumberToken(m[1])
    if (n !== null) return {factor: n, raw: s}
  }
  return null
}

export function convertQuantity(value, fromUnit, toUnit) {
  const uFrom = lookupUnit(fromUnit)
  const uTo = lookupUnit(toUnit)
  if (!uFrom || !uTo || uFrom.scale !== uTo.scale) return null
  return (Number(value) * uFrom.factor) / uTo.factor
}

export function humanizeNumber(n, {prose = false} = {}) {
  const rounded = Math.round(Number(n) * 1e6) / 1e6
  if (prose && Number.isInteger(rounded) && Object.hasOwn(SMALL_NUMBER_NAMES, rounded)) {
    return SMALL_NUMBER_NAMES[rounded]
  }
  return String(rounded)
}

export function humanizeQuantity(value, unit, {prose = false} = {}) {
  const rounded = Math.round(Number(value) * 1e6) / 1e6
  const numText = humanizeNumber(rounded, {prose})
  if (!unit) return numText
  const info = lookupUnit(unit)
  if (!info) return rounded === 1 ? `${numText} ${unit}` : `${numText} ${unit}s`
  return Math.abs(rounded) === 1 ? `${numText} ${info.unit}` : `${numText} ${info.plural}`
}
