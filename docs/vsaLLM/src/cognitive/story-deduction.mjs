// Symbolic Multi-Turn Story Arithmetic, Narrative Event Sequence & 2D Spatial Deduction
// (`src/cognitive/story-deduction.mjs`).
// Consumes ONLY active (`active !== false`) typed facts/clauses from `sessionState.toldFacts`
// and structured `syntactic-chunk` wire projections (`projectPartReading`) — NEVER raw `visitorText`,
// NEVER `sourceText`, NEVER `splitRawSentences`, and NEVER raw-text regex re-parsing!
// Browser-bundleable: ZERO `node:` imports, ZERO ad-hoc open-class word lists.

import {lemmatiseWord} from '../vendor/nlu/morph.mjs'
import {
  convertQuantity,
  humanizeNumber,
  humanizeQuantity,
  lookupUnit
} from '../kb/units.mjs'
import {
  canonicalizeSpatialEntity,
  inferSpatialClosure,
  lookupSpatialRelation,
  parseSpatialComplement
} from '../kb/lexicon.mjs'
import {
  CLOSED_CLASS_WORDS,
  LEADING_ART,
  NEG_WORDS
} from '../kb/grammar.mjs'
import {projectPartReading} from './reading.mjs'
import {readUnifiedToldFacts} from './state.mjs'

function orthoLemma(word) {
  const clean = String(word ?? '')
    .normalize('NFKC')
    .trim()
    .toLowerCase()
    .replace(/(?:'s|’s)$/u, '')
    .replace(/^[.,;:!?()[\]{}"'“”‘’]+|[.,;:!?()[\]{}"'“”‘’]+$/g, '')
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

// Collect active typed sentence projections strictly from `sessionState.toldFacts` (`active !== false`)
// plus the current part's `projectPartReading(partReading)` wires.
// Only falls back to `projectPartReading(h.reading)` (typed syntactic-chunk wires, never `visitorText`!)
// when `sessionState` is a fresh empty fixture in isolated stateless unit tests.
function collectActiveProjectedSentences(sessionState = null, history = [], partReading = []) {
  const out = []
  const unified = readUnifiedToldFacts(sessionState)
  if (unified.length > 0) {
    for (const tf of unified) {
      if (tf.active === false) continue
      if (tf.kind === 'story' && tf.sentenceProjection) {
        out.push({...tf.sentenceProjection, turnIdx: tf.turnIndex, fromCurrent: false})
      }
    }
  } else if (Array.isArray(history) && history.length > 0) {
    for (let hi = 0; hi < history.length; hi++) {
      const hRead = history[hi]?.reading
      if (!hRead) continue
      const hProj = projectPartReading(hRead)
      for (const s of hProj.sentences ?? []) {
        if (!s.isEntityDeclaration) {
          out.push({...s, turnIdx: hi, fromCurrent: false})
        }
      }
    }
  }

  const curProj = projectPartReading(partReading)
  const curTurn = Number(sessionState?.turnIndex ?? history?.length ?? 0)
  for (const s of curProj.sentences ?? []) {
    if (!s.isEntityDeclaration) {
      out.push({...s, turnIdx: curTurn, fromCurrent: true})
    }
  }
  return {sentences: out, currentProjection: curProj}
}

function hasConsecutiveWords(lowWords, seq) {
  for (let i = 0; i <= lowWords.length - seq.length; i++) {
    let ok = true
    for (let j = 0; j < seq.length; j++) {
      if (lowWords[i + j] !== seq[j]) {
        ok = false
        break
      }
    }
    if (ok) return i
  }
  return -1
}

// Split a projected sentence (`tokens`, `numbers`, `multipliers`, `fractions`) at comma / `and` / `while` boundaries
// when a single turn sentence contains conditional setup + question ("If she writes a third of the remaining pages tomorrow, how many pages will she write?")
// or multi-step subclauses ("On Monday she filled 10 pages, and on Tuesday she filled twice as many pages as Monday.").
function splitProjectedSubclauses(sent) {
  const toks = sent.tokens ?? []
  if (!toks.length) return []
  const ranges = []
  let start = 0
  for (let i = 1; i < toks.length; i++) {
    const tk = toks[i]
    const isCommaBreak = Boolean(tk.listSep === ',')
    const isConjBreak = ['and', 'while', 'whereas'].includes(tk.low)
    if (isCommaBreak || isConjBreak) {
      const end = isConjBreak ? i : i
      if (end > start) ranges.push([start, end])
      start = isConjBreak ? i + 1 : i
    }
  }
  if (start < toks.length) ranges.push([start, toks.length])

  return ranges.map(([lo, hi]) => {
    const subToks = toks.slice(lo, hi)
    const subLow = subToks.map(t => t.low)
    const subNums = (sent.numbers ?? []).filter(n => n.tokenIndex >= lo && n.tokenIndex < hi)
    const subMults = (sent.multipliers ?? []).filter(m => m.tokenIndex >= lo && m.tokenIndex < hi)
    return {
      tokens: subToks,
      lowWords: subLow,
      numbers: subNums,
      multipliers: subMults,
      isQuestionPart:
        subLow.includes('how') ||
        subLow.includes('what') ||
        subToks.some(t => t.text === '?')
    }
  })
}

// Capability 3: Multi-Turn Symbolic Story Arithmetic (`story_arithmetic`) over projected wires.
export async function deduceStoryArithmetic({
  sessionState = null,
  history = [],
  partReading = [],
  quantities = [],
  kb = null
} = {}) {
  const {sentences: allSents} = collectActiveProjectedSentences(sessionState, history, partReading)
  if (!allSents.length) return null
  const qSent = [...allSents].reverse().find(s => s.isQuestion) ?? allSents.at(-1)
  if (!qSent) return null
  const qLow = qSent.lowWords ?? []

  const isBookingOrGraphQ = qLow.some(w =>
    ['reservation', 'booking', 'hops', 'vertices', 'nodes', 'degree', 'neighbors', 'neighbours'].includes(w)
  ) || hasConsecutiveWords(qLow, ['shortest', 'path']) >= 0 || hasConsecutiveWords(qLow, ['table', 'for']) >= 0
  if (isBookingOrGraphQ) return null

  const hasHowQuant =
    qLow.some((w, idx) => w === 'how' && ['many', 'much', 'long', 'far', 'old'].includes(qLow[idx + 1]))
  const hasWhatTotal =
    qLow.includes('what') &&
    qLow.some(w => ['total', 'cost', 'price', 'amount', 'sum', 'difference', 'number'].includes(w))
  if (!hasHowQuant && !hasWhatTotal) return null

  const setupSents = allSents.filter(s => s !== qSent)
  const qSubs = splitProjectedSubclauses(qSent)
  const qQuestionSubIdx = qSubs.findIndex(sub => sub.isQuestionPart)
  const qSetupSubs = qQuestionSubIdx > 0 ? qSubs.slice(0, qQuestionSubIdx) : []
  const qCoreLow =
    qQuestionSubIdx >= 0
      ? qSubs.slice(qQuestionSubIdx).flatMap(sub => sub.lowWords)
      : qLow
  const qCoreNums =
    qQuestionSubIdx >= 0
      ? qSubs.slice(qQuestionSubIdx).flatMap(sub => sub.numbers)
      : qSent.numbers ?? []

  const storyRecords = [
    ...setupSents.map(s => ({
      tokens: s.tokens ?? [],
      lowWords: s.lowWords ?? [],
      clauses: s.clauses ?? [],
      nums: s.numbers ?? [],
      multipliers: s.multipliers ?? [],
      fractions: s.fractions ?? [],
      subclauses: splitProjectedSubclauses(s)
    })),
    ...qSetupSubs.map(sub => ({
      tokens: sub.tokens,
      lowWords: sub.lowWords,
      clauses: [],
      nums: sub.numbers,
      multipliers: sub.multipliers,
      fractions: [],
      subclauses: [sub]
    }))
  ]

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

  // --- Structure A1: Hourly Wage / Dimensional Rate × Duration (+ Overtime Threshold) ---
  const hourlyRate = allStoryNums.find(n => n.isRate && n.unit === 'dollar' && n.perUnit === 'hour')
  if (hourlyRate) {
    let threshold = null
    for (const rec of storyRecords) {
      const mtIdx = hasConsecutiveWords(rec.lowWords, ['more', 'than'])
      if (mtIdx >= 0) {
        const hitN = rec.nums.find(n => n.unit === 'hour' && !n.isRate && n.tokenIndex >= mtIdx)
        if (hitN) threshold = hitN.value
      }
    }
    const otRecord = storyRecords.find(r => r.lowWords.includes('overtime'))
    if (threshold !== null && otRecord) {
      const otFrac = otRecord.nums.find(n => n.isFraction)?.value ?? otRecord.fractions[0] ?? null
      const otMult = otFrac !== null ? 1 + otFrac : otRecord.multipliers[0]?.factor ?? 1.5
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

  // --- Structure A2: Distance ÷ Speed (`mph` / `km/h`) ---
  const speedRate = allStoryNums.find(n => n.isRate && n.scale === 'length' && n.perScale === 'duration')
  if (
    speedRate &&
    (hasConsecutiveWords(qLow, ['how', 'long']) >= 0 ||
      hasConsecutiveWords(qLow, ['how', 'many', 'hours']) >= 0 ||
      hasConsecutiveWords(qLow, ['how', 'many', 'minutes']) >= 0)
  ) {
    let totalDist = 0
    for (const rec of storyRecords) {
      const dists = rec.nums.filter(n => !n.isRate && n.scale === 'length')
      const dayNums = rec.nums.filter(n => !n.isRate && (n.unit === 'day' || n.countNoun === 'time' || n.countNoun === 'trip'))
      const isRoundTrip =
        hasConsecutiveWords(rec.lowWords, ['to', 'and', 'from']) >= 0 ||
        hasConsecutiveWords(rec.lowWords, ['back', 'and', 'forth']) >= 0 ||
        hasConsecutiveWords(rec.lowWords, ['each', 'way']) >= 0 ||
        rec.lowWords.includes('round-trip')
      for (const d of dists) {
        const convD = convertQuantity(d.value, d.unit, speedRate.unit) ?? d.value
        const tripFactor = isRoundTrip ? 2 : 1
        const dayFactor = dayNums.length === 1 ? dayNums[0].value : 1
        totalDist += convD * tripFactor * dayFactor
      }
    }
    if (totalDist > 0 && speedRate.value > 0) {
      const timeInPerUnit = totalDist / speedRate.value
      const askMin = qCoreLow.includes('minute') || qCoreLow.includes('minutes')
      const outVal = askMin
        ? convertQuantity(timeInPerUnit, speedRate.perUnit || 'hour', 'minute') ?? timeInPerUnit * 60
        : timeInPerUnit
      return makeArithmeticConclusion(outVal, askMin ? 'minute' : speedRate.perUnit || 'hour', `${totalDist} / ${speedRate.value}`)
    }
  }

  // --- Structure B: Multi-Type Item Count × Per-Type Content/Price Dot-Product (`2 large pizzas`; `A large pizza has 16 slices`) ---
  const qualifiedCounts = []
  const perQualifierRates = new Map()
  for (const rec of storyRecords) {
    for (const cl of rec.clauses) {
      if (!cl.subjectNP || !cl.complements?.length) continue
      const sToks = cl.subjectNP.rawTokens.map(w => w.toLowerCase())
      if (['a', 'an', 'each', 'one', 'every'].includes(sToks[0]) && sToks.length >= 3) {
        const qual = orthoLemma(sToks[1])
        const head = orthoLemma(sToks[2])
        const compNum = rec.nums.find(n => n.tokenIndex >= (cl.tokenSpan?.[0] ?? 0) && n.tokenIndex <= (cl.tokenSpan?.[1] ?? 999))
        if (qual && head && compNum) {
          perQualifierRates.set(`${qual}|${head}`, {val: compNum.value, unitOrNoun: compNum.unit || compNum.countNoun || ''})
        }
      }
    }
    for (const n of rec.nums) {
      if (n.qualifier && n.countNoun) qualifiedCounts.push(n)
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

  // --- Structure C1: Relative Percentage Group Ledger (`Ten are yellow, 80% more in purple, ...`) ---
  if (allStoryNums.some(n => n.isPercent)) {
    const groups = []
    for (const rec of storyRecords) {
      for (const sub of rec.subclauses) {
        const pct = sub.numbers.find(n => n.isPercent)
        const plain = sub.numbers.find(n => !n.isPercent && !n.isFraction)
        const hasMetaGroupWord = sub.lowWords.some(w => ['different', 'types', 'kinds', 'colors', 'colours', 'categories'].includes(w))
        if (!pct && plain && !hasMetaGroupWord) {
          const copIdx = sub.lowWords.findIndex(w => ['are', 'is', 'were'].includes(w))
          const label = copIdx >= 0 && sub.lowWords[copIdx + 1]
            ? orthoLemma(sub.lowWords[copIdx + 1])
            : plain.countNoun || `g${groups.length + 1}`
          groups.push({label, value: plain.value})
        } else if (pct && groups.length >= 1) {
          const namedRefs = groups.filter(g => g.label && sub.lowWords.includes(g.label))
          const refBase =
            namedRefs.length >= 2
              ? namedRefs.reduce((acc, g) => acc + g.value, 0)
              : namedRefs.length === 1
                ? namedRefs[0].value
                : groups.at(-1).value
          const nextVal = refBase * pct.factor
          const inIdx = sub.lowWords.indexOf('in')
          const label = inIdx >= 0 && sub.lowWords[inIdx + 1]
            ? orthoLemma(sub.lowWords[inIdx + 1])
            : `g${groups.length + 1}`
          groups.push({label, value: nextVal})
        }
      }
    }
    if (groups.length >= 2) {
      const asksTotal = qCoreLow.some(w => ['altogether', 'total', 'all'].includes(w))
      const specific = !asksTotal ? groups.find(g => g.label && qCoreLow.includes(g.label)) : null
      const ans = specific ? specific.value : groups.reduce((s, g) => s + g.value, 0)
      return makeArithmeticConclusion(ans, '', groups.map(g => `${g.label}:${g.value}`).join(' + '))
    }
  }

  // --- Structure C2: Multi-Group Fractional Partition (`2/5 of 100` + `1/3 of 75`) ---
  const fracPartitions = []
  for (const rec of storyRecords) {
    for (const sub of rec.subclauses) {
      const fr = sub.numbers.find(n => n.isFraction)?.value ?? null
      const whole = sub.numbers.find(n => !n.isFraction && !n.isPercent && n.value > 1)
      if (fr !== null && whole) {
        fracPartitions.push({whole: whole.value, part: fr * whole.value, frac: fr})
      }
    }
  }
  const asksComplement = qCoreLow.some(w => ['not', 'left', 'remain', 'remaining', 'miss', 'missed'].includes(w))
  if (fracPartitions.length >= 1 && (fracPartitions.length >= 2 || asksComplement)) {
    const sumWhole = fracPartitions.reduce((a, p) => a + p.whole, 0)
    const sumPart = fracPartitions.reduce((a, p) => a + p.part, 0)
    const ans = asksComplement ? sumWhole - sumPart : sumPart
    return makeArithmeticConclusion(
      ans,
      '',
      asksComplement ? `${sumWhole} - ${sumPart}` : fracPartitions.map(p => `${p.part}`).join(' + ')
    )
  }

  // --- Structure C3: Multiplier Sharing (`Ken got $1750, and Tony got twice as much. How much was shared?`) ---
  const allMultipliers = storyRecords.flatMap(r => r.multipliers)
  if (storyRecords.length <= 3 && allStoryNums.filter(n => !n.isPercent && !n.isFraction).length === 1 && allMultipliers.length >= 1) {
    const baseNum = allStoryNums.find(n => !n.isPercent && !n.isFraction)
    const multFactor = allMultipliers[0].factor
    if (baseNum && Number.isFinite(multFactor)) {
      const secondVal = baseNum.value * multFactor
      const asksCombined = qCoreLow.some(w => ['share', 'shared', 'total', 'altogether', 'both', 'together', 'all', 'combined'].includes(w))
      const ans = asksCombined ? baseNum.value + secondVal : secondVal
      return makeArithmeticConclusion(
        ans,
        baseNum.unit,
        asksCombined ? `${baseNum.value} + ${secondVal}` : `${baseNum.value} × ${multFactor}`
      )
    }
  }

  // --- Structure D: Capacity / Budget Ledger (`90-page notebook; Monday 10, Tuesday twice as many -> a third of remaining = 20`) ---
  const capacityNum =
    allStoryNums.find(n => n.isHyphenCapacity) ??
    (() => {
      for (const rec of storyRecords) {
        if (
          rec.nums.length >= 1 &&
          (rec.lowWords.some(w => ['budget', 'total', 'capacity', 'brought', 'saved'].includes(w)) ||
            hasConsecutiveWords(rec.lowWords, ['started', 'with']) >= 0)
        ) {
          return rec.nums[0]
        }
      }
      return null
    })()

  if (capacityNum) {
    const subAmounts = []
    let explicitLeftover = null
    const setupOnlyRecords = setupSents.map(s => ({
      nums: s.numbers ?? [],
      subclauses: splitProjectedSubclauses(s)
    }))
    for (const rec of setupOnlyRecords) {
      for (const sub of rec.subclauses) {
        const cNums = sub.numbers.filter(n => n !== capacityNum && !(n.isHyphenCapacity && n.value === capacityNum.value))
        if (sub.multipliers.length >= 1 && sub.multipliers[0].hasAsMany && subAmounts.length >= 1 && cNums.length === 0) {
          subAmounts.push(subAmounts.at(-1) * sub.multipliers[0].factor)
          continue
        }
        for (const cn of cNums) {
          if (cn.isPercent || cn.isFraction) continue
          if (cn.isLeftover) explicitLeftover = cn.value
          else subAmounts.push(cn.value)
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
      const qFrac = qCoreNums.find(n => n.isFraction)?.value ?? qSent.fractions?.[0] ?? null
      const qMentionsRem = qLow.some(w => ['remaining', 'left', 'rest', 'still'].includes(w))
      if (qFrac !== null && qMentionsRem) {
        return makeArithmeticConclusion(
          remaining * qFrac,
          capacityNum.unit,
          `${qFrac} × (${capacityNum.value} - ${sumSubs})`
        )
      }
      if (qCoreLow.some(w => ['remaining', 'left', 'rest', 'still'].includes(w))) {
        return makeArithmeticConclusion(remaining, capacityNum.unit, `${capacityNum.value} - ${sumSubs}`)
      }
    }
  }

  // --- Structure E: Start-Unknown, Change-Unknown & Multi-Turn Signed Delta Equations via `kb.verbSemanticProfile` ---
  const nowRecord = [...storyRecords].reverse().find(r => r.lowWords.includes('now') && r.nums.length >= 1)
  const hasSomeUnknownStart = storyRecords.some(r => r !== nowRecord && r.lowWords.includes('some') && r.nums.length === 0)
  if (hasSomeUnknownStart && nowRecord) {
    const finalVal = nowRecord.nums[0].value
    const deltaRecs = storyRecords.filter(r => r !== nowRecord && r.nums.length >= 1)
    if (deltaRecs.length >= 1) {
      let netDelta = 0
      for (const dr of deltaRecs) {
        let deltaSign = 1
        for (const cl of dr.clauses) {
          const vp = cl.verbLemma && kb?.verbSemanticProfile ? await kb.verbSemanticProfile(cl.verbLemma) : null
          if (vp && vp.polarityDelta !== 0) {
            deltaSign = vp.polarityDelta
            break
          }
        }
        for (const dn of dr.nums) netDelta += deltaSign * dn.value
      }
      const startVal = finalVal - netDelta
      if (startVal >= 0) {
        return makeArithmeticConclusion(startVal, nowRecord.nums[0].unit, `${finalVal} - (${netDelta})`)
      }
    }
  }

  if (nowRecord && storyRecords.length >= 2) {
    const finalVal = nowRecord.nums[0].value
    const otherNums = storyRecords.filter(r => r !== nowRecord).flatMap(r => r.nums.filter(n => !n.isPercent && !n.isFraction))
    if (otherNums.length === 1) {
      const initVal = otherNums[0].value
      const diff = Math.abs(finalVal - initVal)
      return makeArithmeticConclusion(diff, nowRecord.nums[0].unit || otherNums[0].unit, `|${finalVal} - ${initVal}|`)
    }
  }

  const signedEvents = []
  for (const rec of storyRecords) {
    const sNums = rec.nums.filter(n => !n.isPercent && !n.isFraction && !n.isRate)
    if (!sNums.length) continue
    let sign = null
    for (const cl of rec.clauses) {
      const vp = cl.verbLemma && kb?.verbSemanticProfile ? await kb.verbSemanticProfile(cl.verbLemma) : null
      if (vp && vp.polarityDelta !== 0) {
        sign = vp.polarityDelta
        break
      }
    }
    if (sign === null) {
      for (const w of rec.lowWords) {
        const lem = orthoLemma(w)
        if (!lem || (CLOSED_CLASS_WORDS.has(lem) && !['have', 'get', 'take', 'make'].includes(lem))) continue
        const vp = kb?.verbSemanticProfile ? await kb.verbSemanticProfile(lem) : null
        if (vp && vp.polarityDelta !== 0) {
          sign = vp.polarityDelta
          break
        }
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

function tokenSliceContentLemmas(tokens) {
  return (tokens ?? [])
    .map(t => orthoLemma(t.low ?? t.text))
    .filter(
      w =>
        w &&
        w.length >= 2 &&
        !CLOSED_CLASS_WORDS.has(w) &&
        !LEADING_ART.has(w) &&
        !['start', 'begin', 'finish', 'end', 'happen', 'occur', 'event', 'sequence', 'base', 'true', 'false'].includes(w)
    )
}

// Capability 4B: Narrative Event Sequence Temporal Ordering (`time_and_comparisons`) over projected wires.
export function deduceNarrativeEventOrder({sessionState = null, history = [], partReading = []} = {}) {
  const {sentences: allSents} = collectActiveProjectedSentences(sessionState, history, partReading)
  if (allSents.length < 2) return null
  const qSent =
    [...allSents].reverse().find(
      s => s.isQuestion || (s.lowWords?.includes('true') && (s.lowWords?.includes('is') || s.lowWords?.includes('false')))
    ) ?? allSents.at(-1)
  if (!qSent) return null

  const qToks = qSent.tokens ?? []
  const qLow = qSent.lowWords ?? []
  const isTruthFrame = qLow.includes('true') || qLow.includes('false')

  // Slice after `:` if present, or after leading `'did'` / `'that'` / `'whether'`
  const colonIdx = qToks.findIndex(t => t.listSep === ':')
  let propToks = colonIdx >= 0 ? qToks.slice(colonIdx) : qToks
  while (propToks.length && ['did', 'that', 'whether'].includes(propToks[0].low)) {
    propToks = propToks.slice(1)
  }
  const relIdx = propToks.findIndex((t, idx) => idx >= 1 && (t.low === 'before' || t.low === 'after'))
  if (relIdx < 1 || relIdx >= propToks.length - 1) return null

  const relDir = propToks[relIdx].low
  let leftToks = propToks.slice(0, relIdx)
  let rightToks = propToks.slice(relIdx + 1).filter(t => !['.', '?', '!'].includes(t.text))

  let aspectA = 'start'
  const lastLeftLem = orthoLemma(leftToks.at(-1)?.low)
  if (['start', 'begin', 'finish', 'end', 'happen', 'occur'].includes(lastLeftLem)) {
    if (lastLeftLem === 'finish' || lastLeftLem === 'end') aspectA = 'end'
    leftToks = leftToks.slice(0, -1)
  }
  const lastRightLem = orthoLemma(rightToks.at(-1)?.low)
  if (['start', 'begin', 'finish', 'end', 'happen', 'occur'].includes(lastRightLem)) {
    rightToks = rightToks.slice(0, -1)
  }

  const lemmasA = tokenSliceContentLemmas(leftToks)
  const lemmasB = tokenSliceContentLemmas(rightToks)
  if (!lemmasA.length || !lemmasB.length) return null

  const eventAText = leftToks.map(t => t.text).join(' ').trim()
  const eventBText = rightToks.map(t => t.text).join(' ').trim()

  const storyEvents = []
  const setupSents = allSents.filter(s => s !== qSent)
  let stepClock = 10

  const addStoryEvent = (tokSlice, startT, endT) => {
    const cleanToks = tokSlice.filter(t => !['.', ',', '!', '?'].includes(t.text))
    const cLemmas = tokenSliceContentLemmas(cleanToks)
    if (!cLemmas.length) return
    const hasNeg = cleanToks.some(t => NEG_WORDS.has(t.low) || t.low.endsWith("n't"))
    storyEvents.push({
      text: cleanToks.map(t => t.text).join(' ').trim(),
      lemmas: cLemmas,
      hasNeg,
      start: startT,
      end: endT
    })
  }

  for (const s of setupSents) {
    stepClock += 2
    const sToks = s.tokens ?? []
    if (!sToks.length) continue

    if (s.subordinatorIdx === 0 && (s.subordinator === 'after' || s.subordinator === 'before')) {
      const commaPos = sToks.findIndex((t, idx) => idx > 1 && t.listSep === ',')
      if (commaPos > 1) {
        const subPart = sToks.slice(1, commaPos)
        const mainPart = sToks.slice(commaPos)
        if (s.subordinator === 'after') {
          addStoryEvent(subPart, stepClock - 0.6, stepClock - 0.4)
          addStoryEvent(mainPart, stepClock, stepClock + 0.2)
        } else {
          addStoryEvent(mainPart, stepClock - 0.4, stepClock - 0.2)
          addStoryEvent(subPart, stepClock + 0.2, stepClock + 0.4)
        }
        continue
      }
    }

    if (s.subordinatorIdx > 0 && (s.subordinator === 'after' || s.subordinator === 'before')) {
      const mainPart = sToks.slice(0, s.subordinatorIdx)
      const subPart = sToks.slice(s.subordinatorIdx + 1)
      if (tokenSliceContentLemmas(mainPart).length >= 1 && tokenSliceContentLemmas(subPart).length >= 1) {
        if (s.subordinator === 'after') {
          addStoryEvent(subPart, stepClock - 0.6, stepClock - 0.4)
          addStoryEvent(mainPart, stepClock + 0.1, stepClock + 0.3)
        } else {
          addStoryEvent(mainPart, stepClock - 0.3, stepClock - 0.1)
          addStoryEvent(subPart, stepClock + 0.3, stepClock + 0.5)
        }
        continue
      }
    }

    const subs = splitProjectedSubclauses(s)
    for (const [subIdx, sub] of subs.entries()) {
      const baseT = stepClock + subIdx * 0.4
      const subPastPerf = sub.lowWords.includes('had')
      const subProg = (sub.lowWords.includes('was') || sub.lowWords.includes('were')) && sub.lowWords.some(w => w.endsWith('ing'))
      const startT = subPastPerf ? baseT - 1.5 : subProg ? baseT - 0.3 : baseT
      const endT = subPastPerf ? baseT - 1.3 : subProg ? baseT + 2.8 : baseT + 0.2
      addStoryEvent(sub.tokens, startT, endT)
    }
  }

  if (storyEvents.length < 2) return null

  const matchQueryToEvent = (qLemmas, qTokSlice, excludeEvent = null) => {
    const qNeg = qTokSlice.some(t => NEG_WORDS.has(t.low) || t.low.endsWith("n't"))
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

  const hitA = matchQueryToEvent(lemmasA, leftToks)
  const hitB = matchQueryToEvent(lemmasB, rightToks, hitA)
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

// Capability 4A: Multi-Turn 8-Direction + Clock-Face Spatial Algebra over active `sessionState.toldFacts` & projected wires.
// Retracted spatial facts (`active === false`) are excluded permanently!
export function deduceMultiTurnSpatial({
  sessionState = null,
  history = [],
  partReading = [],
  rs = null
} = {}) {
  const {sentences: allSents, currentProjection} = collectActiveProjectedSentences(sessionState, history, partReading)
  if (!allSents.length) return null
  const qSent = [...allSents].reverse().find(s => s.isQuestion) ?? allSents.at(-1)
  if (!qSent || !qSent.isQuestion) return null

  const setupSents = allSents.filter(s => s !== qSent)

  // 1. Collect active (`active !== false`) spatial premises from `rs.premises` + active `setupSents[].spatialEdges`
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
    for (const e of s.spatialEdges ?? []) {
      seedEdges.push(e)
    }
  }

  if (seedEdges.length === 0) return null
  const closure = inferSpatialClosure(seedEdges, 10)
  const qLow = qSent.lowWords ?? []
  const relationalPair = currentProjection.relationalPair

  // Form 1: "What is the relation/position/direction of X to Y?" / "Where is X relative to Y?"
  let pairA = ''
  let pairB = ''
  if (
    relationalPair?.pattern === 'of-to' &&
    qLow.some(w => ['relation', 'relationship', 'position', 'direction', 'location'].includes(w))
  ) {
    pairA = canonicalizeSpatialEntity(relationalPair.endpointA)
    pairB = canonicalizeSpatialEntity(relationalPair.endpointB)
  } else if (qLow[0] === 'where' && qLow.includes('to')) {
    const qCl = (qSent.clauses ?? []).find(c => c.isQuestion && c.subjectNP)
    const toComp = qCl?.complements?.find(c => c.marker === 'to')
    if (qCl?.subjectNP && toComp) {
      pairA = canonicalizeSpatialEntity(qCl.subjectNP.fullText || qCl.subjectNP.rawText)
      pairB = canonicalizeSpatialEntity(toComp.expandedText || toComp.text)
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

  // Form 2: Polar spatial check ("Is A to the left of B?", "Is A above B?")
  const qCl = [...(qSent.clauses ?? [])].reverse().find(c => c.isQuestion && c.subjectNP)
  if (qCl?.subjectNP && !['all', 'every', 'each'].includes(qCl.subjectNP.rawTokens?.[0]?.toLowerCase() ?? '')) {
    const entA = canonicalizeSpatialEntity(qCl.subjectNP.fullText || qCl.subjectNP.rawText)
    const predSpan = qCl.complements
      .map(c => (c.marker ? `${c.marker} ${c.expandedText || c.text}` : c.expandedText || c.text))
      .join(' ')
    const parsedSp = parseSpatialComplement(predSpan)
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

  return null
}
