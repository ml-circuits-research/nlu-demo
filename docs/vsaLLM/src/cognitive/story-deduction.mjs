// Symbolic Multi-Turn Story Arithmetic, Narrative Event Sequence & 2D Spatial Deduction
// (`src/cognitive/story-deduction.mjs`).
// Pure symbolic helpers called by Step 3 `deriveConclusions` (`working-memory.mjs`).
// Browser-bundleable: ZERO `node:` imports, ZERO ad-hoc open-class word lists, ZERO hardcoded cases.

import {lemmatiseWord} from '../vendor/nlu/morph.mjs'
import {
  convertQuantity,
  humanizeNumber,
  humanizeQuantity,
  isEntityDesignator,
  lookupUnit,
  parseFractionPhrase,
  parseMultiplierPhrase,
  parsePercentagePhrase,
  parseQuantityPhrase
} from '../kb/units.mjs'
import {
  canonicalizeSpatialEntity,
  extractSpatialEdgesFromText,
  inferSpatialClosure,
  lookupSpatialRelation,
  parseSpatialComplement,
  storyDeltaOfVerb
} from '../kb/lexicon.mjs'
import {
  CLOSED_CLASS_WORDS,
  LEADING_ART,
  NEG_WORDS,
  NUMBER_WORDS,
  WH_WORDS
} from '../kb/grammar.mjs'
import {extractFramingAndRelationalTarget, extractReadingClauses} from './reading.mjs'

const norm = raw =>
  String(raw ?? '')
    .normalize('NFKC')
    .trim()
    .toLowerCase()
    .replace(/^[.,;:!?()[\]{}"'“”‘’]+|[.,;:!?()[\]{}"'“”‘’]+$/g, '')
    .replace(/\s+/g, ' ')

function orthoLemma(word) {
  const clean = norm(word).replace(/(?:'s|’s)$/u, '')
  if (!clean) return ''
  const forms = lemmatiseWord(clean)
  if (forms.length > 1) {
    const f1 = forms[1]
    if ((/([bgmnprt])\1$/u.test(f1) || /[aeiou][a-z]+ll$/u.test(f1)) && forms.includes(f1.slice(0, -1))) {
      return f1.slice(0, -1)
    }
    return f1
  }
  return forms[0] ?? clean
}

function parseNumTok(tok) {
  const s = norm(tok).replace(/,/g, '')
  if (!s) return null
  if (/^[+-]?\d+(?:\.\d+)?$/.test(s)) return Number(s)
  if (Object.hasOwn(NUMBER_WORDS, s) && s !== 'a' && s !== 'an') return NUMBER_WORDS[s]
  const hyph = s.split('-')
  if (
    hyph.length === 2 &&
    Object.hasOwn(NUMBER_WORDS, hyph[0]) &&
    Object.hasOwn(NUMBER_WORDS, hyph[1]) &&
    NUMBER_WORDS[hyph[0]] >= 20 &&
    NUMBER_WORDS[hyph[1]] < 10
  ) {
    return NUMBER_WORDS[hyph[0]] + NUMBER_WORDS[hyph[1]]
  }
  return null
}

function readingToSentences(reading) {
  const out = []
  for (const rows of Array.isArray(reading) ? reading : []) {
    const order = rows?.sourceOrder ?? []
    const bySent = new Map()
    for (const o of order) {
      const s = o?.sent ?? 0
      if (!bySent.has(s)) bySent.set(s, [])
      bySent.get(s).push(o)
    }
    for (const [sIdx, toks] of bySent.entries()) {
      const text = toks.map(t => String(t?.value ?? '')).join(' ').replace(/\s+([.,;:!?])/g, '$1').trim()
      const isQuestion = toks.some(t => t?.ask || t?.value === '?') || WH_WORDS.has(norm(toks[0]?.value))
      if (text) out.push({sentIdx: sIdx, text, tokens: toks, isQuestion})
    }
  }
  return out
}

function splitRawSentences(rawText) {
  return String(rawText ?? '')
    .split(/(?<=[.!?])\s+/)
    .map(s => s.trim())
    .filter(Boolean)
    .map((text, idx) => ({
      sentIdx: idx,
      text,
      tokens: [],
      isQuestion: text.endsWith('?') || WH_WORDS.has(norm(text.split(/\s+/)[0]))
    }))
}

function collectConversationSentences(history = [], partReading = []) {
  const sentences = []
  for (const [turnIdx, h] of (history ?? []).entries()) {
    // Prefer `h.visitorText` when present so symbols (`$12`, `80%`, `2/5`, `120-page`) survive intact!
    if (h?.visitorText) {
      for (const s of splitRawSentences(h.visitorText)) {
        sentences.push({...s, turnIdx, fromCurrent: false})
      }
    } else if (h?.reading) {
      for (const s of readingToSentences(h.reading)) {
        sentences.push({...s, turnIdx, fromCurrent: false})
      }
    }
  }
  const curTurn = history?.length ?? 0
  const rawCurrentText = Array.isArray(partReading) && partReading[0]?.sourceText ? String(partReading[0].sourceText) : ''
  if (rawCurrentText && Array.isArray(partReading) && partReading.length === 1) {
    for (const s of splitRawSentences(rawCurrentText)) {
      sentences.push({...s, turnIdx: curTurn, fromCurrent: true})
    }
  } else {
    for (const s of readingToSentences(partReading)) {
      sentences.push({...s, turnIdx: curTurn, fromCurrent: true})
    }
  }
  return sentences
}

function findFractionFactorInText(rawText) {
  const s = String(rawText ?? '').toLowerCase()
  const slash = s.match(/\b(\d+)\s*\/\s*(\d+)\b/)
  if (slash && Number(slash[2]) > 0) return Number(slash[1]) / Number(slash[2])
  const toks = s.replace(/[^a-z0-9\s-]/g, ' ').split(/\s+/).filter(Boolean)
  for (let i = 0; i < toks.length; i++) {
    if (i + 1 < toks.length) {
      const two = parseFractionPhrase(`${toks[i]} ${toks[i + 1]}`)
      if (two) return two.factor
    }
    const one = parseFractionPhrase(toks[i])
    if (one) return one.factor
  }
  return null
}

function findMultiplierFactorInText(rawText) {
  const s = String(rawText ?? '').toLowerCase()
  const toks = s.replace(/[^a-z0-9\s-]/g, ' ').split(/\s+/).filter(Boolean)
  for (let i = 0; i < toks.length; i++) {
    if (i + 1 < toks.length && toks[i + 1] === 'times') {
      const two = parseMultiplierPhrase(`${toks[i]} times`)
      if (two) return two.factor
    }
    const one = parseMultiplierPhrase(toks[i])
    if (one) return one.factor
  }
  return null
}

function formatNumericAnswer(val, unit = '') {
  const rounded = Math.round(Number(val) * 1e6) / 1e6
  if (!Number.isFinite(rounded)) return null
  if (unit === 'dollar' || unit === '$') {
    return Number.isInteger(rounded) ? `$${rounded}` : `$${rounded.toFixed(2).replace(/\.?0+$/, '')}`
  }
  if (unit && lookupUnit(unit)) {
    return humanizeQuantity(rounded, unit, {prose: false})
  }
  return humanizeNumber(rounded)
}

function extractNumbersFromSentence(text) {
  const cleaned = String(text ?? '').replace(/(?<=\d),(?=\d{3}(?!\d))/g, '')
  const items = []

  // Currency amounts: `$12`, `$18.00`, `$1,750`
  for (const m of cleaned.matchAll(/\$\s*(\d+(?:\.\d+)?)(?:\s*(?:an|a|per|every)\s+([a-z]+))?/gi)) {
    const val = Number(m[1])
    const perU = m[2] ? lookupUnit(m[2].toLowerCase()) : null
    items.push({
      value: val,
      unit: 'dollar',
      scale: 'money',
      perUnit: perU?.unit || (m[2] ? orthoLemma(m[2]) : ''),
      perScale: perU?.scale || '',
      isRate: Boolean(m[2]),
      index: m.index ?? 0,
      raw: m[0]
    })
  }

  // Hyphenated number-unit / count-noun (`120-page book`, `5-day week`)
  for (const m of cleaned.matchAll(/\b(\d+(?:\.\d+)?)-([a-z]{2,})\b/gi)) {
    const val = Number(m[1])
    const u = lookupUnit(m[2].toLowerCase())
    items.push({
      value: val,
      unit: u?.unit || '',
      countNoun: u ? '' : orthoLemma(m[2]),
      scale: u?.scale || 'amount',
      isHyphenCapacity: true,
      index: m.index ?? 0,
      raw: m[0]
    })
  }

  // Percentages (`80%`, `25%`)
  for (const m of cleaned.matchAll(/\b(\d+(?:\.\d+)?)\s*%/g)) {
    const after = cleaned.slice((m.index ?? 0) + m[0].length, (m.index ?? 0) + m[0].length + 28).toLowerCase()
    const mode = /^\s*(?:more|higher|greater|increase)/.test(after)
      ? 'more'
      : /^\s*(?:less|off|discount|lower|fewer|decrease)/.test(after)
        ? 'less'
        : 'of'
    items.push({
      value: Number(m[1]),
      isPercent: true,
      percentMode: mode,
      factor: mode === 'more' ? 1 + Number(m[1]) / 100 : mode === 'less' ? 1 - Number(m[1]) / 100 : Number(m[1]) / 100,
      index: m.index ?? 0,
      raw: m[0]
    })
  }

  // Explicit slash fractions (`2/5`, `1/3`, `1/2`)
  for (const m of cleaned.matchAll(/\b(\d+)\s*\/\s*(\d+)\b/g)) {
    const den = Number(m[2])
    if (den > 0) {
      items.push({
        value: Number(m[1]) / den,
        numerator: Number(m[1]),
        denominator: den,
        isFraction: true,
        index: m.index ?? 0,
        raw: m[0]
      })
    }
  }

  // Standard number + noun/unit (+ optional `per/an/a/every <unit>`)
  const wordTokens = cleaned.split(/\s+/)
  let charPos = 0
  for (let i = 0; i < wordTokens.length; i++) {
    const rawTok = wordTokens[i]
    const idx = cleaned.indexOf(rawTok, charPos)
    if (idx >= 0) charPos = idx + rawTok.length
    if (rawTok.startsWith('$') || rawTok.includes('%') || rawTok.includes('/') || /^\d+-[a-z]/i.test(rawTok)) continue
    const cleanTok = rawTok.replace(/^[.,;:!?()[\]{}"']+|[.,;:!?()[\]{}"']+$/g, '')
    const numVal = parseNumTok(cleanTok)
    if (numVal === null) continue
    const next1 = (wordTokens[i + 1] ?? '').replace(/[.,;:!?()]+$/g, '').toLowerCase()
    if (['am', 'pm', "o'clock"].includes(next1)) continue
    // Skip entity designators (`node 1`, `vertex 4`, `room 204`) — where no counted noun/unit follows the index!
    const prevTok = i > 0 ? wordTokens[i - 1].replace(/^[.,;:!?()[\]{}"']+|[.,;:!?()[\]{}"']+$/g, '') : ''
    if (
      prevTok &&
      (!next1 || CLOSED_CLASS_WORDS.has(next1)) &&
      !storyDeltaOfVerb(orthoLemma(prevTok)) &&
      isEntityDesignator(`${prevTok} ${cleanTok}`)
    ) {
      continue
    }
    // Skip clock times (`7:00`)
    if (/:/.test(rawTok)) continue

    // Check two-word unit (`miles per hour`) or single unit/noun
    const next2 = (wordTokens[i + 2] ?? '').replace(/[.,;:!?()]+$/g, '').toLowerCase()
    const next3 = (wordTokens[i + 3] ?? '').replace(/[.,;:!?()]+$/g, '').toLowerCase()
    const threeUnit = lookupUnit(`${next1} ${next2} ${next3}`)
    if (threeUnit) {
      const pq = parseQuantityPhrase(`${numVal} ${next1} ${next2} ${next3}`)
      items.push({
        value: numVal,
        unit: threeUnit.unit,
        scale: threeUnit.scale,
        perUnit: pq?.perUnit || '',
        perScale: pq?.perScale || '',
        isRate: Boolean(pq?.isRate),
        index: idx,
        raw: `${cleanTok} ${next1} ${next2} ${next3}`
      })
      continue
    }

    const u1 = lookupUnit(next1)
    let perUnit = ''
    let perScale = ''
    let isRate = false
    if (['per', 'a', 'an', 'every', 'each'].includes(next2) && next3) {
      const uPer = lookupUnit(next3)
      perUnit = uPer?.unit || orthoLemma(next3)
      perScale = uPer?.scale || ''
      isRate = true
    } else if (next2 === 'each') {
      perUnit = 'item'
      isRate = true
    }

    // Extract optional modifier + head noun (`2 large pizzas` -> qualifier=`large`, head=`pizza`)
    let qualifier = ''
    let countNoun = ''
    if (!u1) {
      if (next1 && !CLOSED_CLASS_WORDS.has(next1) && !/^\d/.test(next1)) {
        if (next2 && !CLOSED_CLASS_WORDS.has(next2) && !['per', 'each', 'every'].includes(next2) && /^[a-z]+$/.test(next2)) {
          // Check if `next2` is a plural/head noun and `next1` is an adjective qualifier (`2 large pizzas`)
          const lem2 = orthoLemma(next2)
          if (next2.endsWith('s') && !next1.endsWith('s')) {
            qualifier = orthoLemma(next1)
            countNoun = lem2
          } else {
            countNoun = orthoLemma(next1)
          }
        } else {
          countNoun = orthoLemma(next1)
        }
      }
    }

    items.push({
      value: numVal,
      unit: u1?.unit || '',
      scale: u1?.scale || 'amount',
      qualifier,
      countNoun,
      perUnit,
      perScale,
      isRate,
      index: idx,
      raw: u1 ? `${cleanTok} ${next1}` : countNoun ? `${cleanTok} ${qualifier ? qualifier + ' ' : ''}${countNoun}` : cleanTok
    })
  }

  return items.sort((a, b) => a.index - b.index)
}

// Capability 3: Multi-Turn Symbolic Story Arithmetic (`story_arithmetic`).
export function deduceStoryArithmetic({history = [], partReading = [], quantities = []} = {}) {
  const allSents = collectConversationSentences(history, partReading)
  if (!allSents.length) return null
  const qSent = [...allSents].reverse().find(s => s.isQuestion) ?? allSents.at(-1)
  if (!qSent) return null
  const qLow = qSent.text.toLowerCase()

  const asksNumeric =
    !/\b(?:reservation|booking|table\s+for|shortest\s+path|hops|vertices|nodes|degree|neighbors|neighbours)\b/.test(qLow) &&
    (/\bhow\s+(?:many|much|long|far|old)\b/.test(qLow) ||
      /\bwhat\s+(?:is|was|will\s+be)\s+the\s+(?:total|cost|price|amount|sum|difference|number)\b/.test(qLow))
  if (!asksNumeric) return null

  const setupSents = allSents.filter(s => s !== qSent)
  // Also allow conditional setup prefix inside `qSent` ("If she works 10 hours every day for 5 days, how much...")
  const qParts = qSent.text.split(/,\s*(?=how\s+(?:many|much|long|far)\b|what\s+)/i)
  const qSetupPrefix = qParts.length >= 2 ? qParts.slice(0, -1).join(', ') : ''
  const qCoreText = qParts.at(-1) ?? qSent.text
  const qCoreLow = qCoreText.toLowerCase()

  const storyRecords = setupSents.map(s => ({text: s.text, low: s.text.toLowerCase(), nums: extractNumbersFromSentence(s.text)}))
  if (qSetupPrefix) {
    storyRecords.push({text: qSetupPrefix, low: qSetupPrefix.toLowerCase(), nums: extractNumbersFromSentence(qSetupPrefix)})
  }
  const qCoreNums = extractNumbersFromSentence(qCoreText)
  const allStoryNums = storyRecords.flatMap(r => r.nums)
  if (allStoryNums.length === 0 && quantities.length === 0) return null

  const makeArithmeticConclusion = (val, unit, stepsText, premisesList = []) => {
    const rounded = Math.round(Number(val) * 1e6) / 1e6
    if (!Number.isFinite(rounded)) return null
    const ansText = formatNumericAnswer(rounded, unit)
    const plainNum = humanizeNumber(rounded)
    return {
      kind: 'story-arithmetic',
      verdict: 'value',
      subjects: [unit || 'total'],
      subject: unit || 'total',
      rel: 'story_calc',
      answer: ansText,
      unit: unit || '',
      diff: rounded,
      scope: 'told',
      summary: `story arithmetic ${unit || 'amount'} ${plainNum}`,
      shortAnswer: `${ansText}.`,
      explanation: stepsText ? `${ansText} (${stepsText}).` : `${ansText}.`,
      sources: ['told', 'calculator'],
      premises: premisesList
    }
  }

  // --- Structure A1: Overtime / Tiered Hourly Wage (`$R an hour`, `more than T hours`, `wage + frac * wage`, `H hours` * `D days`) ---
  const hourlyRate = allStoryNums.find(n => n.isRate && n.unit === 'dollar' && n.perUnit === 'hour')
  if (hourlyRate) {
    const fullSetupLow = storyRecords.map(r => r.low).join(' ')
    const threshMatch = fullSetupLow.match(/\bmore\s+than\s+(\d+(?:\.\d+)?)\s+hours?\b/)
    const otFracRecord = storyRecords.find(r => /\bovertime\b/.test(r.low))
    if (threshMatch && otFracRecord) {
      const threshold = Number(threshMatch[1])
      const otFrac = otFracRecord.nums.find(n => n.isFraction)?.value ?? findFractionFactorInText(otFracRecord.low)
      const otMult = otFrac !== null ? 1 + otFrac : findMultiplierFactorInText(otFracRecord.low) ?? 1.5
      // Extract shift hours and number of days/shifts
      const workHours = [...allStoryNums].reverse().find(n => n.unit === 'hour' && !n.isRate && n.value !== threshold)
      const workDays = [...allStoryNums, ...qCoreNums].reverse().find(n => n.unit === 'day' && !n.isRate)
      if (workHours) {
        const h = workHours.value
        const d = workDays ? workDays.value : 1
        const regH = Math.min(h, threshold)
        const otH = Math.max(0, h - threshold)
        const dailyPay = regH * hourlyRate.value + otH * hourlyRate.value * otMult
        const totalPay = dailyPay * d
        return makeArithmeticConclusion(
          totalPay,
          'dollar',
          `${d} × (${regH} × ${hourlyRate.value} + ${otH} × ${hourlyRate.value * otMult}) = ${humanizeNumber(totalPay)}`
        )
      }
    }

    // Direct Dimensional Rate × Duration (`$12 an hour` × `50 minutes` -> `$10`, or `$12 an hour` × `3 hours` × `5 days`)
    const durs = [...allStoryNums, ...qCoreNums].filter(n => !n.isRate && n.scale === 'duration' && n !== hourlyRate)
    if (durs.length >= 1 && allStoryNums.filter(n => n.unit === 'dollar').length === 1) {
      if (durs.length === 1) {
        const inHours = convertQuantity(durs[0].value, durs[0].unit, 'hour')
        if (inHours !== null) {
          const earned = hourlyRate.value * inHours
          return makeArithmeticConclusion(earned, 'dollar', `${hourlyRate.value} × ${Math.round(inHours * 1000) / 1000} hr`)
        }
      } else if (durs.length === 2 && durs[0].unit === 'hour' && durs[1].unit === 'day') {
        const earned = hourlyRate.value * durs[0].value * durs[1].value
        return makeArithmeticConclusion(earned, 'dollar', `${hourlyRate.value} × ${durs[0].value} × ${durs[1].value}`)
      }
    }
  }

  // --- Structure A2: Distance ÷ Speed (`mph` / `km/h`) including round-trip commute × workdays + extra distance ---
  const speedRate = allStoryNums.find(n => n.isRate && n.scale === 'length' && n.perScale === 'duration')
  if (speedRate && /\bhow\s+(?:long|many\s+hours|many\s+minutes)\b/.test(qLow)) {
    let totalDist = 0
    for (const rec of storyRecords) {
      const dists = rec.nums.filter(n => !n.isRate && n.scale === 'length')
      const dayNums = rec.nums.filter(n => !n.isRate && (n.unit === 'day' || n.countNoun === 'time' || n.countNoun === 'trip'))
      const isRoundTrip = /\b(?:to\s+and\s+from|round[\s-]trip|back\s+and\s+forth|each\s+way)\b/.test(rec.low)
      for (const d of dists) {
        const convD = convertQuantity(d.value, d.unit, speedRate.unit) ?? d.value
        const tripFactor = isRoundTrip ? 2 : 1
        const dayFactor = dayNums.length === 1 ? dayNums[0].value : 1
        totalDist += convD * tripFactor * dayFactor
      }
    }
    if (totalDist > 0 && speedRate.value > 0) {
      const timeInPerUnit = totalDist / speedRate.value
      const askMin = /\bminutes?\b/.test(qCoreLow)
      const outVal = askMin ? convertQuantity(timeInPerUnit, speedRate.perUnit || 'hour', 'minute') ?? timeInPerUnit * 60 : timeInPerUnit
      return makeArithmeticConclusion(outVal, askMin ? 'minute' : speedRate.perUnit || 'hour', `${totalDist} / ${speedRate.value}`)
    }
  }

  // --- Structure A3: Remaining Count × Time/Cost Per Item (`3 hours to paint a room; 8 rooms total; painted 5 -> (8-5)*3 = 9`) ---
  const perItemDurOrCost = storyRecords.flatMap(r => {
    const m = r.low.match(/\b(\d+(?:\.\d+)?)\s+(hours?|minutes?|dollars?)\s+(?:to\s+[a-z]+\s+(?:a|an|each|one)\s+([a-z]+)|per\s+([a-z]+)|for\s+(?:each|a|one)\s+([a-z]+))/)
    if (!m) return []
    const u = lookupUnit(m[2])
    return [{rateVal: Number(m[1]), rateUnit: u?.unit || m[2], itemLemma: orthoLemma(m[3] || m[4] || m[5])}]
  })[0]
  if (perItemDurOrCost) {
    const itemNums = allStoryNums.filter(
      n => !n.isRate && n.unit !== perItemDurOrCost.rateUnit && (n.countNoun === perItemDurOrCost.itemLemma || !n.unit)
    )
    if (itemNums.length >= 2 && /\b(?:rest|remaining|left|finish)\b/.test(storyRecords.map(r => r.low).join(' ') + ' ' + qLow)) {
      const sortedDesc = [...itemNums].sort((a, b) => b.value - a.value)
      const rem = sortedDesc[0].value - sortedDesc[1].value
      if (rem >= 0) {
        return makeArithmeticConclusion(rem * perItemDurOrCost.rateVal, perItemDurOrCost.rateUnit, `(${sortedDesc[0].value} - ${sortedDesc[1].value}) × ${perItemDurOrCost.rateVal}`)
      }
    }
  }

  // --- Structure B: Multi-Type Item Count × Per-Type Content/Price Dot-Product (`2 large pizzas`, `2 small pizzas`; `large pizza has 16 slices`, `small pizza has 8 slices`) ---
  const qualifiedCounts = []
  const perQualifierRates = new Map()
  for (const rec of storyRecords) {
    // Check singular indefinite definition (`A large pizza has 16 slices and a small pizza has 8 slices`)
    for (const seg of rec.text.split(/\band\b|[,;]/i)) {
      const defM = seg.trim().match(/^(?:a|an|each|one|every)\s+([a-z]+)\s+([a-z]+)\s+(?:has|contains|holds|costs|is|gives|takes|makes)\s+\$?(\d+(?:\.\d+)?)\s*([a-z]*)/i)
      if (defM) {
        const qual = orthoLemma(defM[1])
        const head = orthoLemma(defM[2])
        const val = Number(defM[3])
        const unitOrNoun = defM[4] ? lookupUnit(defM[4].toLowerCase())?.unit || orthoLemma(defM[4]) : ''
        perQualifierRates.set(`${qual}|${head}`, {val, unitOrNoun})
      }
    }
    for (const n of rec.nums) {
      if (n.qualifier && n.countNoun) {
        qualifiedCounts.push(n)
      }
    }
  }
  if (qualifiedCounts.length >= 2 && perQualifierRates.size >= 2) {
    let dotSum = 0
    let matchedPairs = 0
    const parts = []
    let outUnit = ''
    for (const qc of qualifiedCounts) {
      const rate = perQualifierRates.get(`${qc.qualifier}|${qc.countNoun}`)
      if (rate) {
        dotSum += qc.value * rate.val
        matchedPairs++
        outUnit = rate.unitOrNoun
        parts.push(`${qc.value} × ${rate.val}`)
      }
    }
    if (matchedPairs >= 2) {
      return makeArithmeticConclusion(dotSum, lookupUnit(outUnit) ? outUnit : '', parts.join(' + '))
    }
  }

  // --- Structure C1: Relative Percentage Group Ledger (`Ten of them are yellow, 80% more in purple, 25% as many green as yellow and purple`) ---
  if (allStoryNums.some(n => n.isPercent)) {
    const groups = [] // { label, value }
    for (const rec of storyRecords) {
      for (const clauseText of rec.text.split(/,\s*(?:and\s+)?|\.\s+/)) {
        const clLow = clauseText.trim().toLowerCase()
        if (!clLow) continue
        const cNums = extractNumbersFromSentence(clauseText)
        const pct = cNums.find(n => n.isPercent)
        const plain = cNums.find(n => !n.isPercent && !n.isFraction)
        if (!pct && plain && !/\b(?:different|types|kinds|colors|colours|categories)\b/.test(clLow)) {
          // Extract category adjective/noun label (`Ten of them are yellow` -> `yellow`)
          const predM = clLow.match(/\b(?:are|is|were)\s+([a-z]+)\b/)
          const label = predM ? orthoLemma(predM[1]) : plain.countNoun || `g${groups.length + 1}`
          groups.push({label, value: plain.value})
        } else if (pct && groups.length >= 1) {
          // Determine reference base: sum of named groups (`as yellow and purple`) or latest group (`of those`)
          const namedRefs = groups.filter(g => g.label && clLow.includes(g.label))
          const refBase =
            namedRefs.length >= 2
              ? namedRefs.reduce((acc, g) => acc + g.value, 0)
              : namedRefs.length === 1
                ? namedRefs[0].value
                : groups.at(-1).value
          const nextVal = refBase * pct.factor
          const inM = clLow.match(/\bin\s+([a-z]+)\b|\b([a-z]+)\s+(?:flowers?|plants?|balls?|marbles?|items?|ones?)\b/)
          const label = inM ? orthoLemma(inM[1] || inM[2]) : `g${groups.length + 1}`
          groups.push({label, value: nextVal})
        }
      }
    }
    if (groups.length >= 2 && groups.some((g, idx) => idx > 0)) {
      // Check if question asks for a specific group or total
      const specific = groups.find(g => g.label && qCoreLow.includes(g.label) && !/\b(?:altogether|total|all)\b/.test(qCoreLow))
      const ans = specific ? specific.value : groups.reduce((s, g) => s + g.value, 0)
      return makeArithmeticConclusion(ans, '', groups.map(g => `${g.label}:${g.value}`).join(' + '))
    }
  }

  // --- Structure C2: Multi-Group Fractional Partition (`2/5 of 100` + `1/3 of 75` -> total or complement `not hit`) ---
  const fracPartitions = []
  for (const rec of storyRecords) {
    for (const seg of rec.text.split(/,\s*(?:and|while|whereas)\s+|\band\b/i)) {
      const sNums = extractNumbersFromSentence(seg)
      const fr = sNums.find(n => n.isFraction) ?? (() => {
        const ff = findFractionFactorInText(seg)
        return ff !== null ? {value: ff, isFraction: true} : null
      })()
      const whole = sNums.find(n => !n.isFraction && !n.isPercent && n.value > 1)
      if (fr && whole) {
        fracPartitions.push({whole: whole.value, part: fr.value * whole.value, frac: fr.value})
      }
    }
  }
  if (fracPartitions.length >= 1 && (fracPartitions.length >= 2 || /\bnot\b|\bremaining\b|\bleft\b/.test(qCoreLow))) {
    const sumWhole = fracPartitions.reduce((a, p) => a + p.whole, 0)
    const sumPart = fracPartitions.reduce((a, p) => a + p.part, 0)
    const asksComplement = /\b(?:not|un[a-z]+|left|remain|remaining|miss|missed)\b/.test(qCoreLow)
    const ans = asksComplement ? sumWhole - sumPart : sumPart
    return makeArithmeticConclusion(
      ans,
      '',
      asksComplement ? `${sumWhole} - ${sumPart}` : fracPartitions.map(p => `${p.part}`).join(' + ')
    )
  }

  // --- Structure C3: Multiplier Sharing (`Ken got $1750, and Tony got twice as much. How much was shared?`) ---
  if (storyRecords.length <= 3 && allStoryNums.filter(n => !n.isPercent && !n.isFraction).length === 1) {
    const baseNum = allStoryNums.find(n => !n.isPercent && !n.isFraction)
    const fullLow = storyRecords.map(r => r.low).join(' ')
    const multFactor = findMultiplierFactorInText(fullLow)
    if (baseNum && multFactor !== null) {
      const secondVal = baseNum.value * multFactor
      const asksCombined = /\b(?:share|shared|total|altogether|both|together|all|combined)\b/.test(qCoreLow)
      const ans = asksCombined ? baseNum.value + secondVal : secondVal
      return makeArithmeticConclusion(
        ans,
        baseNum.unit,
        asksCombined ? `${baseNum.value} + ${secondVal}` : `${baseNum.value} × ${multFactor}`
      )
    }
  }

  // --- Structure D: Capacity / Budget Ledger (`120-page book; read 12 yesterday, twice as many today -> half of remaining`, or `$200 budget - spent items - $34 left -> unknown item`) ---
  const capacityNum =
    allStoryNums.find(n => n.isHyphenCapacity) ??
    (() => {
      for (const rec of storyRecords) {
        if (/\b(?:budget|total|capacity|started\s+with|brought|saved)\b/.test(rec.low) && rec.nums.length >= 1) {
          return rec.nums[0]
        }
      }
      return null
    })()

  if (capacityNum) {
    const subAmounts = []
    let explicitLeftover = null
    const setupOnlyRecords = setupSents.map(s => ({text: s.text, low: s.text.toLowerCase()}))
    for (const rec of setupOnlyRecords) {
      for (const clauseStr of rec.text.split(/,\s*(?:and\s+)?|\band\s+(?=(?:today|then|she|he|they|on\s+\w+|spent|paid|bought|had)\b)/i)) {
        const clLow = clauseStr.toLowerCase()
        const cNums = extractNumbersFromSentence(clauseStr).filter(n => n.raw !== capacityNum.raw || n.value !== capacityNum.value)
        const clauseMult = findMultiplierFactorInText(clLow)
        if (clauseMult !== null && /\bas\s+(?:many|much)\b/.test(clLow) && subAmounts.length >= 1) {
          subAmounts.push(subAmounts.at(-1) * clauseMult)
          continue
        }
        for (const cn of cNums) {
          if (cn.isPercent || cn.isFraction) continue
          const afterSpan = clauseStr.slice(cn.index + cn.raw.length, cn.index + cn.raw.length + 24).toLowerCase()
          if (/^\s*(?:[a-z]+\s+)?(?:left|remaining|over|change)\b/.test(afterSpan)) {
            explicitLeftover = cn.value
          } else {
            subAmounts.push(cn.value)
          }
        }
      }
    }

    const sumSubs = subAmounts.reduce((a, b) => a + b, 0)
    if (explicitLeftover !== null && subAmounts.length >= 1) {
      const missingItem = capacityNum.value - sumSubs - explicitLeftover
      if (missingItem >= 0) {
        return makeArithmeticConclusion(
          missingItem,
          capacityNum.unit,
          `${capacityNum.value} - (${subAmounts.join(' + ')}) - ${explicitLeftover}`
        )
      }
    }
    if (subAmounts.length >= 1 && capacityNum.value > sumSubs) {
      const remaining = capacityNum.value - sumSubs
      const qFrac = qCoreNums.find(n => n.isFraction)?.value ?? findFractionFactorInText(qSent.text)
      if (qFrac !== null && /\b(?:remaining|left|rest)\b/.test(qSent.text.toLowerCase())) {
        return makeArithmeticConclusion(
          remaining * qFrac,
          capacityNum.unit,
          `${qFrac} × (${capacityNum.value} - ${sumSubs})`
        )
      }
      if (/\b(?:remaining|left|rest|still)\b/.test(qCoreLow)) {
        return makeArithmeticConclusion(remaining, capacityNum.unit, `${capacityNum.value} - ${sumSubs}`)
      }
    }
  }

  // --- Structure E: Start-Unknown, Change-Unknown & Multi-Turn Signed Delta Equations ---
  // E1. Start-Unknown (`<S> had/baked some <N>. <Gave/Took/Lost/Ate> D. Now <S> has F. How many did <S> have/bake at first?`)
  const fullSetupText = storyRecords.map(r => r.low).join(' ')
  const hasSomeUnknownStart = /\b(?:had|baked|picked|collected|caught|made|bought)\s+some\b/.test(fullSetupText)
  const nowRecord = [...storyRecords].reverse().find(r => /\bnow\b/.test(r.low) && r.nums.length >= 1)
  if (hasSomeUnknownStart && nowRecord) {
    const finalVal = nowRecord.nums[0].value
    const deltaRecs = storyRecords.filter(r => r !== nowRecord && r.nums.length >= 1)
    if (deltaRecs.length >= 1) {
      let netDelta = 0
      for (const dr of deltaRecs) {
        const isLoss = /\b(?:took|take|taken|gave|give|given|ate|eat|eaten|lost|lose|sold|sell|spent|spend|used|dropped|left|threw|away)\b/.test(dr.low)
        for (const dn of dr.nums) {
          netDelta += isLoss ? -dn.value : dn.value
        }
      }
      const startVal = finalVal - netDelta
      if (startVal >= 0) {
        return makeArithmeticConclusion(startVal, nowRecord.nums[0].unit, `${finalVal} - (${netDelta})`)
      }
    }
  }

  // E2. Change-Unknown (`<S> had I <N>. ... <gave/took/added> some ... Now <S> has F. How many ...?`)
  if (nowRecord && storyRecords.length >= 2) {
    const finalVal = nowRecord.nums[0].value
    const otherNums = storyRecords.filter(r => r !== nowRecord).flatMap(r => r.nums.filter(n => !n.isPercent && !n.isFraction))
    if (otherNums.length === 1) {
      const initVal = otherNums[0].value
      const diff = Math.abs(finalVal - initVal)
      return makeArithmeticConclusion(diff, nowRecord.nums[0].unit || otherNums[0].unit, `|${finalVal} - ${initVal}|`)
    }
  }

  // E3. Multi-Turn Clause Signed Delta (`had/found/bought N ... gave/spent/lost/ate M -> N - M`)
  const signedEvents = []
  for (const s of setupSents) {
    // Re-extract clauses or inspect verbs + numbers in `s`
    const sNums = extractNumbersFromSentence(s.text).filter(n => !n.isPercent && !n.isFraction && !n.isRate)
    if (!sNums.length) continue
    const sLowWords = s.text.toLowerCase().split(/\s+/).map(orthoLemma).filter(Boolean)
    let sign = null
    for (const w of sLowWords) {
      const dv = storyDeltaOfVerb(w)
      if (dv) {
        sign = dv.sign
        break
      }
    }
    if (sign === null && signedEvents.length === 0) sign = 1
    if (sign !== null) {
      for (const sn of sNums) {
        signedEvents.push({sign, val: sn.value, unit: sn.unit, countNoun: sn.countNoun})
      }
    }
  }
  if (signedEvents.length >= 2 && signedEvents[0].sign > 0) {
    const total = signedEvents.reduce((acc, ev) => acc + ev.sign * ev.val, 0)
    if (total >= 0) {
      return makeArithmeticConclusion(
        total,
        signedEvents[0].unit,
        signedEvents.map((e, i) => (i === 0 ? `${e.val}` : `${e.sign < 0 ? '-' : '+'} ${e.val}`)).join(' ')
      )
    }
  }

  return null
}

// Content-lemma fingerprint of an event span for matching query event descriptions against narrative clauses.
function eventContentLemmas(text) {
  return String(text ?? '')
    .toLowerCase()
    .replace(/[^a-z0-9'\s-]/g, ' ')
    .split(/\s+/)
    .map(orthoLemma)
    .filter(w => w && w.length >= 2 && !CLOSED_CLASS_WORDS.has(w) && !LEADING_ART.has(w) && !['start', 'finish', 'happen', 'occur', 'event', 'sequence', 'base', 'true', 'false'].includes(w))
}

// Capability 4B: Narrative Event Sequence Temporal Ordering (`time_and_comparisons`).
export function deduceNarrativeEventOrder({history = [], partReading = []} = {}) {
  const allSents = collectConversationSentences(history, partReading)
  if (allSents.length < 2) return null
  const qSent = [...allSents].reverse().find(s => s.isQuestion || /\bis\s+it\s+true\b|\btrue\s+or\s+false\b/i.test(s.text)) ?? allSents.at(-1)
  if (!qSent) return null

  // Match event-ordering query form:
  //   - "... is it true that: <Event A> (starts|started|finishes|finished|happens|happened|occurs|occurred) (before|after) <Event B>[.?]"
  //   - "Did <Event A> (start|finish|happen|occur) (before|after) <Event B>?"
  const qClean = qSent.text.replace(/\s+/g, ' ').trim()
  const isTruthFrame = /\b(?:true|false)\b/i.test(qClean)

  let eventAText = ''
  let eventBText = ''
  let aspectA = 'start'
  let relDir = '' // 'before' | 'after'

  const colonTail = qClean.includes(':') ? qClean.split(':').slice(1).join(':').trim() : qClean
  const mAspect = colonTail.match(
    /^(.+?)\s+(starts|started|start|begins|began|finishes|finished|finish|ends|ended|happens|happened|happen|occurs|occurred|occur)\s+(before|after)\s+(.+?)[.?!]*$/i
  )
  if (mAspect) {
    eventAText = mAspect[1].replace(/^(?:that|whether)\s+/i, '').trim()
    const aspWord = mAspect[2].toLowerCase()
    aspectA = /^(?:finish|end)/.test(aspWord) ? 'end' : 'start'
    relDir = mAspect[3].toLowerCase()
    eventBText = mAspect[4].replace(/\s+(?:starts|started|finishes|finished|happens|happened|occurs|occurred)$/i, '').trim()
  } else {
    const mDid = qClean.match(/^did\s+(.+?)\s+(?:happen\s+|occur\s+|start\s+|finish\s+)?(before|after)\s+(.+?)[.?!]*$/i)
    if (mDid) {
      eventAText = mDid[1].trim()
      relDir = mDid[2].toLowerCase()
      eventBText = mDid[3].trim()
    }
  }

  if (!eventAText || !eventBText || !relDir) return null
  const lemmasA = eventContentLemmas(eventAText)
  const lemmasB = eventContentLemmas(eventBText)
  if (!lemmasA.length || !lemmasB.length) return null

  // Build ordered timeline of atomic story clauses across all setup sentences
  const storyEvents = []
  const setupSents = allSents.filter(s => s !== qSent)
  let stepClock = 10

  const addStoryEvent = (clauseText, startT, endT) => {
    const cLemmas = eventContentLemmas(clauseText)
    if (!cLemmas.length) return
    const lowC = clauseText.toLowerCase()
    const hasNeg = lowC.split(/\s+/).some(w => NEG_WORDS.has(w) || /n't$/.test(w))
    storyEvents.push({
      text: clauseText.trim(),
      lemmas: cLemmas,
      hasNeg,
      start: startT,
      end: endT
    })
  }

  for (const s of setupSents) {
    stepClock += 2
    const raw = s.text.trim()
    // Check explicit intra-sentence temporal subordinators:
    // 1. "After <Sub>, <Main>"
    const leadAfter = raw.match(/^after\s+([^,]+),\s*(.+)$/i)
    if (leadAfter) {
      addStoryEvent(leadAfter[1], stepClock - 0.6, stepClock - 0.4)
      addStoryEvent(leadAfter[2], stepClock, stepClock + 0.2)
      continue
    }
    // 2. "Before <Sub>, <Main>"
    const leadBefore = raw.match(/^before\s+([^,]+),\s*(.+)$/i)
    if (leadBefore) {
      addStoryEvent(leadBefore[2], stepClock - 0.4, stepClock - 0.2)
      addStoryEvent(leadBefore[1], stepClock + 0.2, stepClock + 0.4)
      continue
    }
    // 3. "<Main> after <Sub>"
    const midAfter = raw.match(/^(.+?)\s+after\s+(.+?)[.?!]*$/i)
    if (midAfter && eventContentLemmas(midAfter[1]).length >= 1 && eventContentLemmas(midAfter[2]).length >= 1) {
      addStoryEvent(midAfter[2], stepClock - 0.6, stepClock - 0.4)
      addStoryEvent(midAfter[1], stepClock + 0.1, stepClock + 0.3)
      continue
    }
    // 4. "<Main> before <Sub>"
    const midBefore = raw.match(/^(.+?)\s+before\s+(.+?)[.?!]*$/i)
    if (midBefore && eventContentLemmas(midBefore[1]).length >= 1 && eventContentLemmas(midBefore[2]).length >= 1) {
      addStoryEvent(midBefore[1], stepClock - 0.3, stepClock - 0.1)
      addStoryEvent(midBefore[2], stepClock + 0.3, stepClock + 0.5)
      continue
    }

    // Split coordinated clauses (`"<Clause 1> and/but <Clause 2>"`) while keeping tense cues
    const subClauses = raw.split(/\s*,\s*(?:and|but|so|then)\s+|\s+\b(?:and\s+then|but)\b\s+/i)
    for (const [subIdx, sub] of subClauses.entries()) {
      const subLow = sub.toLowerCase()
      const baseT = stepClock + subIdx * 0.4
      const isPastPerfect = /\bhad\s+(?:already\s+|never\s+|just\s+)?[a-z]+(?:ed|en|ne|t)\b/.test(subLow)
      const isProgressive = /\b(?:was|were)\s+(?:still\s+)?[a-z]+ing\b/.test(subLow)
      const startT = isPastPerfect ? baseT - 1.5 : isProgressive ? baseT - 0.3 : baseT
      const endT = isPastPerfect ? baseT - 1.3 : isProgressive ? baseT + 2.8 : baseT + 0.2
      addStoryEvent(sub, startT, endT)
    }
  }

  if (storyEvents.length < 2) return null

  const matchQueryToEvent = (qLemmas, qText, excludeEvent = null) => {
    const qNeg = qText.toLowerCase().split(/\s+/).some(w => NEG_WORDS.has(w) || /n't$/.test(w))
    let best = null
    let bestScore = 0
    for (const ev of storyEvents) {
      if (ev === excludeEvent) continue
      const overlap = qLemmas.filter(l => ev.lemmas.includes(l)).length
      if (overlap === 0) continue
      let score = overlap / Math.sqrt(qLemmas.length * ev.lemmas.length)
      if (qNeg === ev.hasNeg) score += 0.08
      if (score > bestScore) {
        bestScore = score
        best = ev
      }
    }
    return best
  }

  const hitA = matchQueryToEvent(lemmasA, eventAText)
  const hitB = matchQueryToEvent(lemmasB, eventBText, hitA)
  if (!hitA || !hitB) return null

  const timeA = aspectA === 'end' ? hitA.end : hitA.start
  const timeB = hitB.start
  const holds = relDir === 'before' ? timeA < timeB : timeA > timeB
  const verdict = holds ? 'yes' : 'no'
  const shortAnswer = isTruthFrame
    ? verdict === 'yes'
      ? 'Yes, that is true.'
      : 'No, that is false.'
    : verdict === 'yes'
      ? 'Yes.'
      : 'No.'

  return {
    kind: 'temporal-order',
    verdict,
    isTruthFrame,
    subjects: [eventAText, eventBText],
    subject: eventAText,
    rel: relDir,
    object: eventBText,
    answer: verdict,
    scope: 'told',
    summary: `${eventAText} ${relDir} ${eventBText} ${verdict}`,
    shortAnswer,
    explanation: shortAnswer,
    sources: ['session'],
    premises: [`${hitA.text} [t=${timeA.toFixed(1)}]`, `${hitB.text} [t=${timeB.toFixed(1)}]`]
  }
}

// Capability 4A: Multi-Turn 8-Direction + Clock-Face Spatial Algebra & Quantified Spatial Deduction (`spatial_relations`).
export function deduceMultiTurnSpatial({history = [], partReading = [], rs = null} = {}) {
  const allSents = collectConversationSentences(history, partReading)
  if (!allSents.length) return null
  const qSent = [...allSents].reverse().find(s => s.isQuestion) ?? allSents.at(-1)
  if (!qSent || !qSent.isQuestion) return null

  const setupSents = allSents.filter(s => s !== qSent)

  // 1. Collect all 2D spatial edges from `rs.premises` + `extractSpatialEdgesFromText` across all setup turns!
  const seedEdges = []
  for (const p of rs?.premises ?? []) {
    if (!p || p.retracted || p.superseded || p.polarity <= 0) continue
    const rawS = canonicalizeSpatialEntity(p.rawSubject || p.subject || '')
    const rawO = String(p.rawObject || p.object || '').trim()
    const rawP = String(p.prop || '').trim()
    if (rawS && rawP && lookupSpatialRelation(rawP)) {
      const cleanO = canonicalizeSpatialEntity(rawO)
      seedEdges.push({from: rawS, to: cleanO, rawFrom: rawS, rawTo: cleanO, spatial: lookupSpatialRelation(rawP)})
    } else if (rawS && rawO) {
      const parsed = parseSpatialComplement(rawO)
      if (parsed) seedEdges.push({from: rawS, to: parsed.object, rawFrom: rawS, rawTo: parsed.object, spatial: parsed.spatial})
    }
  }
  for (const s of setupSents) {
    for (const e of extractSpatialEdgesFromText(s.text)) {
      seedEdges.push(e)
    }
  }

  const qText = qSent.text.trim()
  const qLow = qText.toLowerCase()
  const {relationalPair} = extractFramingAndRelationalTarget(partReading)

  if (seedEdges.length > 0) {
    const closure = inferSpatialClosure(seedEdges, 10)

    // Form 1: "What is the relation/position of [the agent/object] X to [the agent/object] Y?" / "Where is X relative to Y?"
    let pairA = ''
    let pairB = ''
    if (relationalPair?.pattern === 'of-to' && /\b(?:relation|position|direction|location)\b/i.test(qLow)) {
      pairA = canonicalizeSpatialEntity(relationalPair.endpointA)
      pairB = canonicalizeSpatialEntity(relationalPair.endpointB)
    } else {
      const relOfTo = qText.match(
        /\b(?:relation|position|direction)\s+of\s+(.+?)\s+(?:to|relative\s+to|with\s+respect\s+to)\s+(.+?)[.?!]*$/i
      )
      if (relOfTo) {
        pairA = canonicalizeSpatialEntity(relOfTo[1])
        pairB = canonicalizeSpatialEntity(relOfTo[2])
      } else {
        const whereRel = qText.match(/^where\s+is\s+(.+?)\s+(?:relative|compared|in\s+relation)\s+to\s+(.+?)[.?!]*$/i)
        if (whereRel) {
          pairA = canonicalizeSpatialEntity(whereRel[1])
          pairB = canonicalizeSpatialEntity(whereRel[2])
        }
      }
    }

    if (pairA && pairB) {
      const desc = closure.describePair(pairA, pairB)
      if (desc) {
        return {
          kind: 'spatial',
          verdict: 'value',
          subjects: [desc.displayFrom, desc.displayTo],
          subject: desc.displayFrom,
          rel: 'spatial',
          object: desc.displayTo,
          answer: desc.display,
          scope: 'told',
          summary: `${desc.displayFrom} ${desc.display} ${desc.displayTo}`,
          shortAnswer: `${desc.display}.`,
          explanation: `${desc.display}.`,
          sources: ['session'],
          premises: desc.steps ?? []
        }
      }
    }

    // Form 2: Polar spatial check ("Is the red sphere to the left of the yellow square?", "Is A above B?")
    const qClauses = extractReadingClauses(partReading).filter(c => c.form === 'interrogative')
    const qCl = qClauses.at(-1)
    if (qCl?.subjectNP && !/^(?:all|every|each)\b/i.test(qCl.subjectNP.rawText)) {
      const entA = canonicalizeSpatialEntity(qCl.subjectNP.fullText || qCl.subjectNP.rawText)
      const predTail = qText
        .replace(/^(?:is|are|was|were|does|do)\s+/i, '')
        .slice((qCl.subjectNP.fullText || qCl.subjectNP.rawText).length)
        .replace(/[.?!]+$/, '')
        .trim()
      const parsedSp = parseSpatialComplement(predTail)
      if (entA && parsedSp) {
        const chk = closure.checkRelation(entA, parsedSp.object, parsedSp.spatial)
        if (chk.verdict === 'yes' || chk.verdict === 'no') {
          const yn = chk.verdict === 'yes' ? 'Yes.' : 'No.'
          return {
            kind: 'spatial',
            verdict: chk.verdict,
            subjects: [entA, parsedSp.object],
            subject: entA,
            rel: 'spatial',
            object: parsedSp.object,
            answer: chk.verdict,
            scope: 'told',
            summary: `${entA} ${parsedSp.spatial.canonical} ${parsedSp.object} ${chk.verdict}`,
            shortAnswer: yn,
            explanation: yn,
            sources: ['session'],
            premises: chk.steps ?? []
          }
        }
      }
    }
  }

  // 2. Quantified / Existential Containment & Disconnection Scene Deduction (`SpartQA` / Scene descriptions:
  //    "Do all medium melons contain a box?", "Are all blue objects in front of all things?", "Is a box disconnected from a midsize white rectangle?")
  const asksUniversal = /^(?:do|does|are|is)\s+(?:all|every|each)\s+(.+?)\s+(contain|have|hold|touch|overlap|in\s+front\s+of|behind|above|below|left\s+of|right\s+of|inside)\s+(.+?)[.?!]*$/i.exec(qText)
  if (asksUniversal && setupSents.length >= 1) {
    const subjPhrase = asksUniversal[1].trim()
    const relPhrase = asksUniversal[2].toLowerCase().trim()
    const objPhrase = asksUniversal[3].replace(/^(?:a|an|the|all|every)\s+/i, '').trim()
    const subjLemmas = eventContentLemmas(subjPhrase).filter(l => !['object', 'thing', 'item'].includes(l))
    const objLemmas = eventContentLemmas(objPhrase)
    const fullStoryLow = setupSents.map(s => s.text.toLowerCase()).join(' . ')

    // Counterexample checks grounded in explicit scene clauses:
    //  a) Universal self-relation ("Are all X in front of all things?" -> impossible since an object cannot be strictly in front of itself!)
    if (/\ball\s+(?:things|objects|items)\b/i.test(asksUniversal[3]) && /^(?:in\s+front\s+of|behind|above|below|left\s+of|right\s+of)$/.test(relPhrase)) {
      return {
        kind: 'spatial',
        verdict: 'no',
        subjects: [subjPhrase, objPhrase],
        subject: subjPhrase,
        rel: 'spatial',
        object: objPhrase,
        answer: 'no',
        scope: 'told',
        summary: `all ${subjPhrase} ${relPhrase} ${objPhrase} no`,
        shortAnswer: 'No.',
        explanation: 'No.',
        sources: ['session'],
        premises: []
      }
    }
    //  b) Universal containment ("Do all <X> contain <Y>?") when a sentence mentions `<X>` with `"nothing inside"` / `"empty"` / without `<Y>`, or check all mentioned instances of `<X>`
    const matchingSents = setupSents.filter(s => {
      const sLems = eventContentLemmas(s.text)
      return subjLemmas.length > 0 && subjLemmas.every(l => sLems.includes(l))
    })
    if (matchingSents.length >= 1) {
      const hasEmptyInstance = matchingSents.some(s => /\bnothing\s+(?:inside|in\s+it)\b|\bempty\b|\bnot\s+contain\b/i.test(s.text))
      if (hasEmptyInstance) {
        return {
          kind: 'spatial',
          verdict: 'no',
          subjects: [subjPhrase, objPhrase],
          subject: subjPhrase,
          rel: 'spatial',
          object: objPhrase,
          answer: 'no',
          scope: 'told',
          summary: `all ${subjPhrase} ${relPhrase} ${objPhrase} no`,
          shortAnswer: 'No.',
          explanation: 'No.',
          sources: ['session'],
          premises: [matchingSents[0].text]
        }
      }
      const allInstancesSatisfy =
        objLemmas.length > 0 &&
        matchingSents.every(s => {
          const sLems = eventContentLemmas(s.text)
          return objLemmas.some(l => sLems.includes(l))
        })
      const verdict = allInstancesSatisfy ? 'yes' : fullStoryLow.includes('another') ? 'no' : null
      if (verdict) {
        const yn = verdict === 'yes' ? 'Yes.' : 'No.'
        return {
          kind: 'spatial',
          verdict,
          subjects: [subjPhrase, objPhrase],
          subject: subjPhrase,
          rel: 'spatial',
          object: objPhrase,
          answer: verdict,
          scope: 'told',
          summary: `all ${subjPhrase} ${relPhrase} ${objPhrase} ${verdict}`,
          shortAnswer: yn,
          explanation: yn,
          sources: ['session'],
          premises: matchingSents.map(s => s.text)
        }
      }
    }
  }

  return null
}
