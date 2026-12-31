// Symbolic Multi-Turn Story Arithmetic, Narrative Event Sequence & 2D Spatial Deduction
// (`src/cognitive/story-deduction.mjs`).
// Consumes ONLY active (`active !== false`) typed facts/clauses from `sessionState.toldFacts`
// and structured `syntactic-chunk` wire projections (`projectPartReading`) — NEVER raw `visitorText`,
// NEVER `sourceText`, NEVER `sourceOrder`, NEVER `lowWords`, and NEVER downstream complement regex re-parsing!
// Browser-bundleable: ZERO `node:` imports, ZERO ad-hoc open-class word lists.

import {lemmatiseWord} from '../vendor/nlu/morph.mjs'
import {irregular as IRREGULAR_EN_FORMS} from '../vendor/nlu/english-forms.mjs'
import {
  convertQuantity,
  humanizeNumber,
  humanizeQuantity,
  lookupUnit,
  parseFractionPhrase,
  parseNumberToken
} from '../kb/units.mjs'
import {
  canonicalizeSpatialEntity,
  inferSpatialClosure,
  lookupSpatialRelation
} from '../kb/lexicon.mjs'
import {
  CLOSED_CLASS_WORDS,
  CLOSED_COMPARATIVES,
  LEADING_ART,
  WH_WORDS,
  ANAPHOR_WORDS,
  FIRST_PERSON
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

const isClosedQuantModifier = w => !w || CLOSED_CLASS_WORDS.has(w) || Object.hasOwn(CLOSED_COMPARATIVES, w)

function singularNoun(word) {
  const clean = String(word ?? '').trim().toLowerCase()
  if (!clean) return ''
  if (Object.hasOwn(IRREGULAR_EN_FORMS, clean)) {
    const hitPl = IRREGULAR_EN_FORMS[clean].find(([, kind]) => kind === 'plural')
    if (hitPl?.[0]) return hitPl[0]
  }
  if (clean.endsWith('ies') && clean.length > 4) return `${clean.slice(0, -3)}y`
  if (clean.endsWith('xe') && clean.length === 4) return clean.slice(0, -1)
  if (clean.endsWith('es') && /(?:shes|ches|xes|zes|sses)$/.test(clean)) return clean.slice(0, -2)
  if (clean.endsWith('s') && !clean.endsWith('ss') && clean.length > 3) return clean.slice(0, -1)
  return clean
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
function collectActiveProjectedSentences(sessionState = null, history = [], partReading = []) {
  const out = []
  const unified = readUnifiedToldFacts(sessionState)
  const historyFromLiveLoop = Array.isArray(history) && history.some(h => Array.isArray(h?.calls) && !h?.sameTurnPrefix)
  if (unified.length > 0 || historyFromLiveLoop) {
    for (const tf of unified) {
      if (tf.active === false) continue
      if (tf.kind === 'story' && tf.sentenceProjection) {
        out.push({...tf.sentenceProjection, turnIdx: tf.turnIndex, fromCurrent: false})
      }
    }
    for (const h of Array.isArray(history) ? history : []) {
      if (!h?.sameTurnPrefix || !h?.reading) continue
      const hProj = projectPartReading(h.reading)
      for (const s of hProj.sentences ?? []) {
        if (s.isEntityDeclaration) continue
        const dup = out.some(
          prev =>
            prev.turnIdx === h.turn &&
            JSON.stringify(prev.contentLemmas) === JSON.stringify(s.contentLemmas) &&
            (prev.numbers?.length ?? 0) === (s.numbers?.length ?? 0)
        )
        if (!dup) out.push({...s, turnIdx: h.turn, fromCurrent: false})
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

  const qClauseVerbs = (qSent.clauses ?? [])
    .filter(c => c.verbLemma && !CLOSED_CLASS_WORDS.has(c.verbLemma))
    .map(c => c.verbLemma)
  const qLemmas = [...new Set([...(qSent.contentLemmas ?? []), ...qClauseVerbs])]
  const qArithConcepts = kb?.arithmeticQueryConceptsOf ? await kb.arithmeticQueryConceptsOf(qLemmas) : new Set()
  const hasQuantInquiry =
    Boolean(qSent.howDegree) ||
    (qSent.whWord === 'what' && (qArithConcepts.has('aggregate') || qArithConcepts.has('difference')))
  if (!hasQuantInquiry) return null

  const setupSents = allSents.filter(s => s !== qSent)
  const qSubs = qSent.subclauses ?? []
  const qQuestionSubIdx = qSubs.findIndex(sub => sub.isQuestionPart)
  const qSetupSubs = qQuestionSubIdx > 0 ? qSubs.slice(0, qQuestionSubIdx) : []
  const qQuestionVerbs = (qSent.clauses ?? [])
    .filter(c => c.isQuestion && c.verbLemma && !CLOSED_CLASS_WORDS.has(c.verbLemma))
    .map(c => c.verbLemma)
  const qCoreLemmas = [
    ...new Set([
      ...(qQuestionSubIdx >= 0
        ? qSubs.slice(qQuestionSubIdx).flatMap(sub => sub.contentLemmas ?? [])
        : qLemmas),
      ...qQuestionVerbs
    ])
  ]
  const qCoreConcepts = kb?.arithmeticQueryConceptsOf ? await kb.arithmeticQueryConceptsOf(qCoreLemmas) : qArithConcepts
  const qCoreNums =
    qQuestionSubIdx >= 0
      ? qSubs.slice(qQuestionSubIdx).flatMap(sub => sub.numbers ?? [])
      : qSent.numbers ?? []

  const storyRecords = [
    ...setupSents.map(s => ({
      clauses: s.clauses ?? [],
      nums: s.numbers ?? [],
      multipliers: s.multipliers ?? [],
      fractions: s.fractions ?? [],
      comparators: s.comparators ?? [],
      hasRoundTrip: Boolean(s.hasRoundTrip),
      hasNowTemporal: Boolean(s.hasNowTemporal),
      hasSomeIndefinite: Boolean(s.hasSomeIndefinite),
      contentLemmas: s.contentLemmas ?? [],
      subclauses: s.subclauses ?? []
    })),
    ...qSetupSubs.map(sub => ({
      clauses: [],
      nums: sub.numbers ?? [],
      multipliers: sub.multipliers ?? [],
      fractions: sub.fractions ?? [],
      comparators: [],
      hasRoundTrip: false,
      hasNowTemporal: false,
      hasSomeIndefinite: false,
      contentLemmas: sub.contentLemmas ?? [],
      subclauses: [sub]
    }))
  ]

  const allStoryNums = storyRecords.flatMap(r => r.nums)
  if (allStoryNums.length === 0 && quantities.length === 0) return null

  const makeUnusedQuantityDoubt = (unusedList, reasonText) => ({
    isDoubt: true,
    kind: 'unused_quantity',
    spanLabel: 'unused or incompatible quantities',
    candidates: unusedList.map(u => String(u)),
    unusedNumbers: unusedList,
    reason: reasonText,
    reply: `I can't safely compute a single answer: ${reasonText}`
  })

  // Mandatory incompatible-dimension abstention (`Opus §3.4, §3.5`):
  // When multiple physical dimensions appear without a connecting rate (`isRate` / `perQualifierRates`), emit `unused_quantity` doubt!
  const plainStoryNums = allStoryNums.filter(n => !n.isPercent && !n.isFraction && !n.isRate && !n.isDesignator)
  const hasAnyRate =
    allStoryNums.some(n => Boolean(n.isRate)) ||
    storyRecords.some(r => r.nums.some(n => Boolean(n.qualifier && n.countNoun)))
  const distinctPhysScales = [
    ...new Set(plainStoryNums.map(n => n.scale).filter(sc => sc && sc !== 'amount' && sc !== 'scalar'))
  ]
  const hasUnlinkedCountAndPhys =
    distinctPhysScales.length === 1 &&
    plainStoryNums.some(n => (!n.scale || n.scale === 'amount') && n.countNoun && !lookupUnit(n.countNoun) && n.countNoun !== 'time' && n.countNoun !== 'trip')
  if (!hasAnyRate && plainStoryNums.length >= 2 && (distinctPhysScales.length >= 2 || hasUnlinkedCountAndPhys)) {
    return makeUnusedQuantityDoubt(
      plainStoryNums.map(n => `${n.value} ${n.unit || n.countNoun || n.scale}`.trim()),
      'stated quantities measure incompatible units without a connecting rate.'
    )
  }

  const makeArithmeticConclusion = (val, unit, stepsText, premisesList = [], countNoun = '') => {
    const rounded = Math.round(Number(val) * 1e6) / 1e6
    if (!Number.isFinite(rounded)) return null
    const cleanNoun = singularNoun(countNoun)
    const ansText =
      unit && lookupUnit(unit)
        ? formatNumericAnswer(rounded, unit)
        : cleanNoun
          ? `${humanizeNumber(rounded)} ${Math.abs(rounded) === 1 ? cleanNoun : /(?:s|sh|ch|x|z)$/i.test(cleanNoun) ? `${cleanNoun}es` : `${cleanNoun}s`}`
          : formatNumericAnswer(rounded, unit)
    const plainNum = humanizeNumber(rounded)
    return {
      kind: 'story-arithmetic',
      verdict: 'value',
      subjects: [unit || cleanNoun || 'total'],
      subject: unit || cleanNoun || 'total',
      rel: 'story_calc',
      answer: ansText,
      unit: unit || cleanNoun || '',
      diff: rounded,
      scope: 'told',
      summary: `story arithmetic ${unit || cleanNoun || 'amount'} ${plainNum}`,
      shortAnswer: `${ansText}.`,
      explanation: stepsText ? `${ansText} (${stepsText}).` : `${ansText}.`,
      sources: ['told', 'calculator'],
      premises: premisesList
    }
  }

  // --- Structure A1: Hourly Wage / Dimensional Rate × Duration (+ Overtime Threshold) ---
  const hourlyRate = allStoryNums.find(n => n.isRate && n.unit === 'dollar' && n.perUnit === 'hour')
  if (hourlyRate) {
    const allRecsWithQ = [...storyRecords, ...(qSent ? [{
      clauses: qSent.clauses ?? [],
      nums: qCoreNums,
      multipliers: qSent.multipliers ?? [],
      fractions: qSent.fractions ?? [],
      comparators: qSent.comparators ?? [],
      contentLemmas: qSent.contentLemmas ?? []
    }] : [])]
    let threshold = null
    for (const rec of allRecsWithQ) {
      const mt = (rec.comparators ?? []).find(c => c.kind === 'more_than')
      if (mt) {
        const hitN = (rec.nums ?? []).find(n => n.unit === 'hour' && (!n.isRate || n.perUnit === 'day') && n !== hourlyRate && n.tokenIndex >= mt.tokenIndex)
        if (hitN) threshold = hitN.value
      }
    }
    const otRecord = allRecsWithQ.find(r => (r.contentLemmas ?? []).includes('overtime'))
    if (threshold !== null && otRecord) {
      const otFrac =
        otRecord.nums.find(n => n.isFraction)?.value ??
        otRecord.fractions[0] ??
        allRecsWithQ.flatMap(r => r.fractions ?? [])[0] ??
        null
      const otTimeCountNum = otRecord.nums.find(n => !n.isRate && !n.unit && n.countNoun === 'time' && n.value > 1)?.value ?? null
      const otMult =
        otFrac !== null
          ? 1 + otFrac
          : otRecord.multipliers[0]?.factor ??
            allRecsWithQ.flatMap(r => r.multipliers ?? [])[0]?.factor ??
            otTimeCountNum ??
            null
      if (otMult === null) {
        return {
          kind: 'missing-rate',
          verdict: 'unknown',
          subjects: ['overtime'],
          subject: 'overtime',
          rel: 'story_calc',
          answer: 'unknown',
          unit: 'dollar',
          scope: 'told',
          summary: 'overtime rate multiplier missing',
          shortAnswer: "I don't know — the overtime pay multiplier is not stated.",
          explanation: "I don't know — the overtime pay rate or multiplier is not stated in the premises.",
          sources: ['told'],
          premises: []
        }
      }
      // Astra Review 19 §3: Search BOTH story premises AND the question turn for worked hours (`10 hours a day` has `perUnit === 'day'`) & days!
      const workHours = [...allStoryNums, ...qCoreNums].reverse().find(n => n.unit === 'hour' && (!n.isRate || n.perUnit === 'day') && n !== hourlyRate && n.value !== threshold)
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
    (qSent.howDegree === 'long' ||
      (qSent.howDegree === 'many' && qCoreLemmas.some(l => lookupUnit(l)?.scale === 'duration')))
  ) {
    let totalDist = 0
    for (const rec of storyRecords) {
      const dists = rec.nums.filter(n => !n.isRate && n.scale === 'length')
      const dayNums = rec.nums.filter(n => !n.isRate && (n.unit === 'day' || n.countNoun === 'time' || n.countNoun === 'trip'))
      for (const d of dists) {
        const convD = convertQuantity(d.value, d.unit, speedRate.unit) ?? d.value
        const tripFactor = rec.hasRoundTrip ? 2 : 1
        const dayFactor = dayNums.length === 1 ? dayNums[0].value : 1
        totalDist += convD * tripFactor * dayFactor
      }
    }
    if (totalDist > 0 && speedRate.value > 0) {
      const timeInPerUnit = totalDist / speedRate.value
      const askMin = qCoreLemmas.includes('minute')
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
    const sentBase = rec.clauses.length ? Math.min(...rec.clauses.map(c => c.tokenSpan?.[0] ?? 0)) : 0
    for (const cl of rec.clauses) {
      if (!cl.subjectNP || !cl.complements?.length) continue
      const sToks = cl.subjectNP.rawTokens.map(w => w.toLowerCase())
      if (['a', 'an', 'each', 'one', 'every'].includes(sToks[0]) && sToks.length >= 3) {
        const qual = sToks.slice(1, -1).map(orthoLemma).filter(Boolean).join(' ')
        const head = orthoLemma(sToks.at(-1))
        const relS0 = Math.max(0, (cl.tokenSpan?.[0] ?? 0) - sentBase)
        const relS1 = Math.max(relS0, (cl.tokenSpan?.[1] ?? 999) - sentBase)
        const compNum = rec.nums.find(n => n.tokenIndex >= relS0 && n.tokenIndex <= relS1 + 1) ?? (rec.clauses.length === 1 ? rec.nums[0] : null)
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
        const isMetaCount = Boolean(plain?.countNoun && (await kb?.isMetaOrRelationalNoun?.(plain.countNoun)))
        if (!pct && plain && !isMetaCount && sub.copulaPredLemma) {
          groups.push({label: sub.copulaPredLemma, value: plain.value})
        } else if (pct && groups.length >= 1) {
          const namedRefs = groups.filter(g => g.label && sub.contentLemmas.includes(g.label))
          const refBase =
            namedRefs.length >= 2
              ? namedRefs.reduce((acc, g) => acc + g.value, 0)
              : namedRefs.length === 1
                ? namedRefs[0].value
                : groups.at(-1).value
          const nextVal = refBase * pct.factor
          const label = sub.inPrepLemma || `g${groups.length + 1}`
          groups.push({label, value: nextVal})
        }
      }
    }
    if (groups.length >= 2) {
      const specific = groups.find(g => g.label && qCoreLemmas.includes(g.label))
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
  const asksComplement =
    qSent.clauses?.some(c => c.negated) ||
    qCoreConcepts.has('remainder')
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
      const asksCombined = qCoreConcepts.has('aggregate')
      const ans = asksCombined ? baseNum.value + secondVal : secondVal
      return makeArithmeticConclusion(
        ans,
        baseNum.unit,
        asksCombined ? `${baseNum.value} + ${secondVal}` : `${baseNum.value} × ${multFactor}`
      )
    }
  }

  // --- Structure D: Capacity / Budget Ledger (`90-page notebook; Monday 10, Tuesday twice as many -> a third of remaining = 20`) ---
  // Restricted strictly to genuine `isHyphenCapacity` or explicit `budget`/`total` capacity frames so possession stories route through `Structure E2`!
  let capacityNum = allStoryNums.find(n => n.isHyphenCapacity) ?? null
  if (!capacityNum && setupSents.length >= 2 && setupSents[0].numbers?.length === 1) {
    if (
      setupSents[0].contentLemmas?.includes('budget') ||
      setupSents[0].contentLemmas?.includes('total')
    ) {
      capacityNum = setupSents[0].numbers[0]
    }
  }

  if (capacityNum) {
    const subAmounts = []
    let explicitLeftover = null
    for (const s of setupSents) {
      for (const sub of s.subclauses ?? []) {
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
    const qAsksRemaining = qArithConcepts.has('remainder') || qCoreConcepts.has('remainder')
    if (subAmounts.length >= 1 && capacityNum.value > sumSubs && qAsksRemaining) {
      const remaining = capacityNum.value - sumSubs
      const qFrac = qCoreNums.find(n => n.isFraction)?.value ?? qSent.fractions?.[0] ?? null
      if (qFrac !== null) {
        return makeArithmeticConclusion(
          remaining * qFrac,
          capacityNum.unit,
          `${qFrac} × (${capacityNum.value} - ${sumSubs})`
        )
      }
      return makeArithmeticConclusion(remaining, capacityNum.unit, `${capacityNum.value} - ${sumSubs}`)
    }
  }

  // --- Structure E2: Unified Typed Story Operations (`set`, `add`, `remove`, `multiply`, `fraction`)
  //     Keyed by `(ownerKey, itemNoun, unit, timeStep)` (`Opus §2`, `Astra §3`) ---
  const qAskedUnitObj = qCoreLemmas.map(l => lookupUnit(l)).find(Boolean) ?? null
  const storyItemCandidates = new Set(
    plainStoryNums
      .flatMap(n => [singularNoun(n.itemNoun), singularNoun(n.countNoun)])
      .filter(x => x && !isClosedQuantModifier(x))
  )
  const qAskedItemNoun =
    qCoreLemmas
      .map(singularNoun)
      .find(l => l && !CLOSED_CLASS_WORDS.has(l) && (!qAskedUnitObj || l !== qAskedUnitObj.unit) && storyItemCandidates.has(l)) || ''
  const qAskedCountNoun = !qAskedUnitObj ? qAskedItemNoun : ''

  const normalizeOwnerKey = rawText => {
    const toks = String(rawText ?? '')
      .trim()
      .split(/\s+/)
      .map(t => t.replace(/^[.,;:!?]+|[.,;:!?]+$/g, ''))
      .filter(Boolean)
    if (!toks.length || toks.some(t => WH_WORDS.has(t.toLowerCase()))) return ''
    while (
      toks.length > 1 &&
      (LEADING_ART.has(toks[0].toLowerCase()) ||
        CLOSED_CLASS_WORDS.has(toks[0].toLowerCase()) ||
        ['now', 'today', 'then', 'currently', 'originally', 'initially'].includes(toks[0].toLowerCase()))
    ) {
      toks.shift()
    }
    const clean = toks.join(' ').trim()
    const low = clean.toLowerCase()
    if (!low || low === 'there' || toks.some(t => WH_WORDS.has(t.toLowerCase())) || /^\d/.test(low)) return ''
    if (parseNumberToken(toks[0]?.toLowerCase() ?? '') !== null) return ''
    if (FIRST_PERSON.has(low)) return 'visitor'
    if (ANAPHOR_WORDS.has(low) || CLOSED_CLASS_WORDS.has(low)) return ''
    return low
  }

  const isValidAskedOwner = candOwner => {
    if (!candOwner) return false
    const sing = singularNoun(candOwner)
    if (sing === qAskedItemNoun) return false
    if (lookupUnit(sing) || lookupUnit(candOwner)) return false
    return true
  }

  let qAskedOwner = ''
  for (const qCl of qSent.clauses ?? []) {
    const candOwner = normalizeOwnerKey(qCl.subjectNP?.rawText)
    if (isValidAskedOwner(candOwner)) {
      qAskedOwner = candOwner
      break
    }
    for (const qc of qCl.complements ?? []) {
      if (qc.marker === 'for' || qc.marker === 'with') {
        const ppOwner = normalizeOwnerKey(qc.expandedText || qc.text)
        if (isValidAskedOwner(ppOwner)) {
          qAskedOwner = ppOwner
          break
        }
      }
    }
    if (qAskedOwner) break
  }

  // --- Structure E: Start-Unknown, Change-Unknown & Multi-Turn Signed Delta Equations via `kb.verbSemanticProfile` ---
  // Astra Review 18 §4.4: Filter `nowRecord` and `deltaRecs` by per-clause owner & item/unit (never mix Dan's purchase into Ana's balance!).
  const recordOwnerOf = r =>
    (r.clauses ?? []).map(c => normalizeOwnerKey(c.subjectNP?.rawText)).find(Boolean) || ''
  const distinctOwnersE = new Set(storyRecords.map(recordOwnerOf).filter(Boolean))
  const nowRecord = [...storyRecords]
    .reverse()
    .find(r => {
      const rOwn = recordOwnerOf(r)
      return r.hasNowTemporal && r.nums.length >= 1 && (!qAskedOwner || !rOwn || rOwn === qAskedOwner)
    })
  const hasSomeUnknownStart = storyRecords.some(r => {
    const rOwn = recordOwnerOf(r)
    return (
      r !== nowRecord &&
      r.hasSomeIndefinite &&
      (r.nums.length === 0 || (r.clauses?.length >= 2 && r.clauses[0]?.verbLemma === 'have')) &&
      (!qAskedOwner || !rOwn || rOwn === qAskedOwner)
    )
  })
  if (hasSomeUnknownStart && nowRecord && (distinctOwnersE.size <= 1 || Boolean(qAskedOwner))) {
    const targetOwnerE = qAskedOwner || recordOwnerOf(nowRecord) || ''
    const targetUnitE = nowRecord.nums[0].unit || ''
    const targetItemE = singularNoun(nowRecord.nums[0].itemNoun || nowRecord.nums[0].countNoun || '')
    const finalVal = nowRecord.nums[0].value
    const deltaRecs = storyRecords.filter(r => {
      if (r === nowRecord || r.nums.length < 1) return false
      const rOwn = recordOwnerOf(r)
      return !targetOwnerE || (distinctOwnersE.size <= 1 ? (!rOwn || rOwn === targetOwnerE) : rOwn === targetOwnerE)
    })
    if (deltaRecs.length >= 1) {
      let netDelta = 0
      let matchedAnyDelta = false
      for (const dr of deltaRecs) {
        const allClauses = (dr.clauses ?? []).filter(
          c => !(c.verbLemma === 'have' && dr.hasSomeIndefinite && c === dr.clauses[0])
        )
        // Astra Review 19 §3: Bind EACH quantity `dn` to its own enclosing syntactic clause
        // (inheriting the prior clause's subject only when absent in a coordinated VP like `"Ana received 3 and gave 2"`!).
        const usedCompKeys = new Set()
        const findClauseForNum = (dn, numIdx, cls, dnItem) => {
          if (!cls.length) return null
          const valStr = String(dn.value).toLowerCase()
          for (let ci = 0; ci < cls.length; ci++) {
            const c = cls[ci]
            const comps = c.complements ?? []
            for (let ki = 0; ki < comps.length; ki++) {
              const ck = `${ci}|${ki}`
              if (usedCompKeys.has(ck)) continue
              const t = String(comps[ki].expandedText || comps[ki].text || '').toLowerCase()
              if (t && t.includes(valStr) && (!dnItem || t.includes(dnItem))) {
                usedCompKeys.add(ck)
                return c
              }
            }
          }
          return cls[Math.min(numIdx, cls.length - 1)]
        }
        let carriedOwner = recordOwnerOf(dr) || targetOwnerE
        const clauseOwnerByObj = new Map()
        for (const cl of allClauses) {
          const own = normalizeOwnerKey(cl.subjectNP?.rawText)
          if (own) carriedOwner = own
          clauseOwnerByObj.set(cl, carriedOwner)
        }
        for (let ni = 0; ni < dr.nums.length; ni++) {
          const dn = dr.nums[ni]
          const dnItem = singularNoun(dn.itemNoun || dn.countNoun || '')
          if (targetUnitE && dn.unit && dn.unit !== targetUnitE) continue
          if (targetItemE && dnItem && dnItem !== targetItemE) continue
          const owningCl = findClauseForNum(dn, ni, allClauses, dnItem)
          const clOwner = owningCl ? clauseOwnerByObj.get(owningCl) || '' : ''
          if (targetOwnerE && distinctOwnersE.size > 1 && clOwner && clOwner !== targetOwnerE) continue
          let deltaSign = 1
          if (owningCl) {
            const vp =
              (owningCl.verbText || owningCl.verbLemma) && kb?.verbSemanticProfile
                ? await kb.verbSemanticProfile(owningCl.verbText || owningCl.verbLemma)
                : null
            if (vp && vp.polarityDelta !== 0) deltaSign = vp.polarityDelta
          }
          netDelta += deltaSign * dn.value
          matchedAnyDelta = true
        }
      }
      const startVal = finalVal - netDelta
      if (matchedAnyDelta && startVal >= 0) {
        return makeArithmeticConclusion(startVal, nowRecord.nums[0].unit, `${finalVal} - (${netDelta})`)
      }
    }
  }

  const consumedNums = new Set()
  const ledgers = new Map()
  let activeOwner = '__shared__'
  let timeStep = 0

  const getOrCreateLedger = (ownerKey, rawUnit, rawScale, rawNoun) => {
    let unit = ''
    let scale = rawScale || 'amount'
    if (rawUnit && lookupUnit(rawUnit)) {
      const uInfo = lookupUnit(rawUnit)
      scale = uInfo.scale
      unit = qAskedUnitObj?.scale === uInfo.scale ? qAskedUnitObj.unit : uInfo.unit
    }
    const cleanRawNoun = singularNoun(rawNoun)
    const itemNoun = cleanRawNoun && (!unit || cleanRawNoun !== unit) ? cleanRawNoun : ''
    const effOwner = ownerKey || '__shared__'
    // Keep `itemNoun` separate from `unit` so `"liters of milk"` !== `"liters of water"` (`Astra §3`)!
    const key = `${effOwner}|${itemNoun || '_'}|${scale}|${unit && !lookupUnit(unit) ? unit : ''}`
    if (!ledgers.has(key)) {
      ledgers.set(key, {
        ownerKey: effOwner,
        itemNoun,
        unit,
        scale,
        initialBalance: null,
        value: null,
        hasStock: false,
        setUpdates: 0,
        events: [],
        steps: [],
        stepCount: 0
      })
    }
    return ledgers.get(key)
  }

  const recordTypedEvent = (ownerKey, ev) => {
    // ev: { op: 'set' | 'add' | 'remove' | 'multiply' | 'fraction', amount, rawUnit, rawScale, itemNoun, expr, isObservedStateUpdate, numerator, denominator, groups, perGroup }
    const ledger = getOrCreateLedger(ownerKey, ev.rawUnit, ev.rawScale, ev.itemNoun)
    let convVal = ev.amount
    if (ev.rawUnit && lookupUnit(ev.rawUnit)) {
      const uInfo = lookupUnit(ev.rawUnit)
      if (ledger.scale && ledger.scale !== uInfo.scale) return false
      const c = convertQuantity(ev.amount, uInfo.unit, ledger.unit || uInfo.unit)
      if (c === null) return false
      convVal = c
    }
    const t = ++timeStep
    const expr = ev.expr ?? String(Math.round(convVal * 1e6) / 1e6)
    if (ev.op === 'set' || ev.op === 'multiply') {
      if (!ledger.hasStock && ledger.stepCount === 0) {
        ledger.initialBalance = convVal
        ledger.value = convVal
        ledger.hasStock = true
        ledger.setUpdates = 1
        ledger.steps.push(`${expr}`)
      } else if (ev.op === 'set' && ev.isObservedStateUpdate) {
        if (ledger.initialBalance === null) ledger.initialBalance = ledger.value ?? convVal
        ledger.value = convVal
        ledger.hasStock = true
        ledger.setUpdates++
        ledger.steps.push(`-> ${expr}`)
      } else {
        ledger.value = (ledger.value ?? 0) + convVal
        ledger.steps.push(`${ledger.steps.length === 0 ? '' : '+ '}${expr}`.trim())
      }
    } else if (ev.op === 'add') {
      ledger.value = (ledger.value ?? 0) + convVal
      ledger.steps.push(`${ledger.steps.length === 0 ? '' : '+ '}${expr}`.trim())
    } else if (ev.op === 'remove') {
      ledger.value = (ledger.value ?? 0) - convVal
      ledger.steps.push(`- ${expr}`)
    } else if (ev.op === 'fraction') {
      const sgn = ev.sign ?? -1
      ledger.value = (ledger.value ?? 0) + sgn * convVal
      ledger.steps.push(`${sgn < 0 ? '-' : '+'} ${expr}`)
    }
    ledger.events.push({...ev, amount: convVal, timeStep: t})
    ledger.stepCount++
    return true
  }

  const resolveClauseOperation = async (cl, clNums, fallbackInitial = false, hasNowTemporal = false) => {
    if (!cl?.verbLemma) return fallbackInitial ? {kind: 'set', sign: 1, vp: null, isObservedStateUpdate: hasNowTemporal} : null
    const vp = kb?.verbSemanticProfile ? await kb.verbSemanticProfile(cl.verbText || cl.verbLemma) : null

    // Intransitive / unaccusative change-of-state or breakage on a counted item subject (`"7 lemons went bad"`, `"5 candles broke"`)
    const rawSubjWords = String(cl.subjectNP?.rawText ?? '').trim().split(/\s+/).filter(Boolean)
    const subjStartsNumeric =
      /^\d/.test(rawSubjWords[0] || '') ||
      parseNumberToken((rawSubjWords[0] || '').toLowerCase()) !== null ||
      clNums.some(
        n =>
          (cl.tokenSpan?.[0] ?? 0) >= n.tokenIndex - 1 &&
          (cl.tokenSpan?.[0] ?? 0) <= n.tokenIndex + 1 &&
          !cl.complements?.some(c => c.text?.includes(String(n.value)))
      )
    const hasUnmarkedNominalObj = (cl.complements ?? []).some(c => !c.marker && c.kind === 'nominal')
    if (subjStartsNumeric && !hasUnmarkedNominalObj && vp && vp.polarityDelta < 0) {
      return {kind: 'delta', sign: cl.negated ? 0 : -1, vp, isItemStateChange: true}
    }
    if (subjStartsNumeric && (vp?.isInchoativeState || cl.verbLemma === 'be')) {
      const modComp = (cl.complements ?? []).find(c => c.kind === 'modifier' && !c.marker)
      const adjLem = modComp ? orthoLemma(modComp.text) : ''
      if (adjLem && kb?.antonymsOf) {
        const antRes = await kb.antonymsOf(adjLem)
        const contrastsQuery = (antRes?.antonyms ?? []).some(a => qCoreLemmas.includes(orthoLemma(a)))
        if (contrastsQuery || qCoreConcepts.has('remainder') || qArithConcepts.has('remainder')) {
          return {kind: 'delta', sign: cl.negated ? 0 : -1, vp, isItemStateChange: true}
        }
      }
      if (modComp && !hasUnmarkedNominalObj) return null
    }

    // Per-frame VerbNet transfer direction (`from` vs `to`/`for`, or owner as `source` losing possession)
    const hasFromPrep = (cl.complements ?? []).some(c => c.marker === 'from')
    const hasToOrForPrep = (cl.complements ?? []).some(c => c.marker === 'to' || c.marker === 'for')
    if (vp?.vnFrames?.length) {
      const outFrame = hasToOrForPrep && vp.vnFrames.find(fr => fr.effects.includes('transfer_out') && (fr.preps.includes('to') || fr.preps.includes('for')))
      const inFrame = hasFromPrep && vp.vnFrames.find(fr => fr.effects.includes('transfer_in') && fr.preps.includes('from'))
      if (outFrame && !inFrame) return {kind: 'delta', sign: cl.negated ? 0 : -1, vp}
      if (inFrame && !outFrame) return {kind: 'delta', sign: cl.negated ? 0 : 1, vp}
    }

    if (vp?.deltaRole === 'stock') {
      return {kind: 'set', sign: cl.negated ? 0 : 1, vp, isObservedStateUpdate: hasNowTemporal}
    }
    if (vp && vp.polarityDelta !== 0) return {kind: 'delta', sign: cl.negated ? 0 : vp.polarityDelta, vp}
    if (vp?.isPossessionOrKeeping) {
      return {kind: 'set', sign: cl.negated ? 0 : 1, vp, isObservedStateUpdate: hasNowTemporal}
    }
    if (vp && (vp.takesExtentOrMeasure || vp.isScheduleOrMotion)) {
      return {kind: 'delta', sign: cl.negated ? 0 : 1, vp}
    }
    return fallbackInitial ? {kind: 'set', sign: 1, vp, isObservedStateUpdate: hasNowTemporal} : null
  }

  const tryContainerGroupPair = async (n0, n1) => {
    if (!n0 || !n1 || n0.unit || n1.unit) return null
    const c1 = singularNoun(n0.countNoun)
    const c2 = singularNoun(n1.countNoun)
    const ok =
      Boolean(c1 && c2 && c1 !== c2) &&
      (c2 === qAskedItemNoun ||
        Boolean(await kb?.isKindOf?.(c1, 'container')) ||
        Boolean(await kb?.isMetaOrRelationalNoun?.(c1)))
    return ok ? {prod: n0.value * n1.value, groups: n0.value, perGroup: n1.value, itemNoun: c2, expr: `${n0.value} × ${n1.value}`} : null
  }

  for (const rec of storyRecords) {
    const recPlain = rec.nums.filter(n => !n.isPercent && !n.isFraction && !n.isRate && !n.isDesignator)
    const recFracNums = rec.nums.filter(n => n.isFraction && Number.isFinite(n.value) && n.value > 0 && n.value < 1)

    // (a) Verbless Group × Per-Group multiplication (`4 boxes of 8 crayons`)
    if (recPlain.length === 2 && rec.clauses.length === 0) {
      const grp = await tryContainerGroupPair(recPlain[0], recPlain[1])
      if (
        grp &&
        recordTypedEvent(activeOwner, {
          op: 'multiply',
          amount: grp.prod,
          groups: grp.groups,
          perGroup: grp.perGroup,
          rawUnit: '',
          rawScale: 'amount',
          itemNoun: grp.itemNoun,
          expr: grp.expr
        })
      ) {
        consumedNums.add(recPlain[0])
        consumedNums.add(recPlain[1])
        continue
      }
    }

    // (b) Clause-aligned typed events (`set`, `multiply`, `add`, `remove`, `fraction`)
    if (rec.clauses.length >= 1) {
      const sentBase = Math.min(...rec.clauses.map(c => c.tokenSpan?.[0] ?? 0))
      const clauseIntervals = rec.clauses.map((cl, ci) => {
        const [rawS0 = 0, rawS1 = 999] = cl.tokenSpan ?? [0, 999]
        let s0 = Math.max(0, rawS0 - sentBase)
        const s1 = Math.max(s0, rawS1 - sentBase)
        if (ci > 0 && cl.subjectInherited) {
          const prevEnd = Math.max(0, (rec.clauses[ci - 1].tokenSpan?.[1] ?? 0) - sentBase)
          const compPositions = (cl.complements ?? [])
            .map(c => (typeof c.tokenPos === 'number' ? c.tokenPos - sentBase : NaN))
            .filter(Number.isFinite)
          const minCompPos = compPositions.length > 0 ? Math.min(...compPositions) : prevEnd + 1
          s0 = Math.max(s0, prevEnd + 1, minCompPos - 1)
        }
        return {cl, s0, s1: Math.max(s0, s1)}
      })
      // Allow a clause's post-nominal PP modifiers (`"5 crates [of 6 apricots]"`) before the next clause's start to attach to it
      for (let ci = 0; ci + 1 < clauseIntervals.length; ci++) {
        if (clauseIntervals[ci + 1].s0 > clauseIntervals[ci].s1 + 1) {
          clauseIntervals[ci].s1 = clauseIntervals[ci + 1].s0 - 1
        }
      }
      const assignNumsToClauses = numList => {
        const map = new Map()
        for (const n of numList) {
          let bestCl = null
          let bestSpan = Infinity
          for (const iv of clauseIntervals) {
            const spanLen = Math.max(0, iv.s1 - iv.s0)
            if (n.tokenIndex >= iv.s0 && n.tokenIndex <= iv.s1 + 1 && spanLen < bestSpan) {
              bestCl = iv.cl
              bestSpan = spanLen
            }
          }
          if (!bestCl) {
            const preceding = clauseIntervals.filter(iv => iv.s0 <= n.tokenIndex)
            bestCl = (preceding.at(-1) ?? clauseIntervals[0]).cl
          }
          map.set(n, bestCl)
        }
        return map
      }
      const numToClause = assignNumsToClauses(recPlain)
      const fracToClause = assignNumsToClauses(recFracNums)

      for (const cl of rec.clauses) {
        const clNums = recPlain.filter(n => numToClause.get(n) === cl)
        const clFracs = recFracNums.filter(n => fracToClause.get(n) === cl)
        const candSubjOwner = normalizeOwnerKey(cl.subjectNP?.rawText)
        const isCountedItemSubject =
          candSubjOwner &&
          clNums.some(cn => {
            const sn = singularNoun(cn.itemNoun || cn.countNoun)
            return Boolean(sn && candSubjOwner.includes(sn))
          })
        if (candSubjOwner && !isCountedItemSubject) {
          activeOwner = candSubjOwner
        }
        const clauseOwner = activeOwner
        const hasInitialFallback =
          (ledgers.size === 0 && cl === rec.clauses[0] && Boolean(cl.verbLemma)) ||
          (clNums.length === 2 && Boolean(cl.verbLemma))
        const op = await resolveClauseOperation(cl, clNums, hasInitialFallback, rec.hasNowTemporal)

        if (clNums.length === 2 && op !== null) {
          const grp = await tryContainerGroupPair(clNums[0], clNums[1])
          if (grp) {
            if (op.sign === 0) {
              consumedNums.add(clNums[0])
              consumedNums.add(clNums[1])
              continue
            }
            const evOp = op.kind === 'delta' && op.sign < 0 ? 'remove' : ledgers.size === 0 || op.kind === 'set' ? 'multiply' : 'add'
            if (
              recordTypedEvent(clauseOwner, {
                op: evOp,
                amount: grp.prod,
                groups: grp.groups,
                perGroup: grp.perGroup,
                rawUnit: '',
                rawScale: 'amount',
                itemNoun: grp.itemNoun,
                expr: grp.expr
              })
            ) {
              consumedNums.add(clNums[0])
              consumedNums.add(clNums[1])
              continue
            }
          }
        }

        // Astra Review 18 §4.4: `"for"` after a sale introduces a price, NOT a recipient account!
        const toComp = op && op.sign < 0 ? (cl.complements ?? []).find(c => c.marker === 'to') : null
        const fromComp = op && op.sign > 0 ? (cl.complements ?? []).find(c => c.marker === 'from') : null
        const rawCounterText = String(toComp?.text || fromComp?.text || '').trim()
        const counterOwner =
          rawCounterText && !/[\d$€£%]/.test(rawCounterText)
            ? normalizeOwnerKey(rawCounterText)
            : ''

        if (clNums.length > 0) {
          if (op === null) continue
          if (op.sign === 0) {
            for (const cn of clNums) consumedNums.add(cn)
            continue
          }
          for (const cn of clNums) {
            const rawCN = singularNoun(cn.itemNoun || cn.countNoun)
            const cNoun = isClosedQuantModifier(rawCN) ? '' : rawCN
            const targetNoun = cNoun || qAskedItemNoun
            const evOp =
              op.kind === 'set'
                ? 'set'
                : op.sign < 0
                  ? 'remove'
                  : 'add'
            if (
              recordTypedEvent(clauseOwner, {
                op: evOp,
                amount: cn.value,
                rawUnit: cn.unit,
                rawScale: cn.scale,
                itemNoun: targetNoun,
                isObservedStateUpdate: Boolean(
                  op.isObservedStateUpdate &&
                    !['more', 'extra', 'additional'].includes(String(cn.qualifier || '').toLowerCase())
                )
              })
            ) {
              consumedNums.add(cn)
              if (counterOwner && counterOwner !== clauseOwner && op.kind === 'delta') {
                recordTypedEvent(counterOwner, {
                  op: op.sign < 0 ? 'add' : 'remove',
                  amount: cn.value,
                  rawUnit: cn.unit,
                  rawScale: cn.scale,
                  itemNoun: targetNoun
                })
              }
            }
          }
        } else if (op !== null && op.sign !== 0) {
          // Rational `fraction(num, den)` applied to current stock — including two-person fractional transfers (`Astra §3`, `Opus §2`)!
          const ownerLedgers = [...ledgers.values()].filter(l => l.ownerKey === clauseOwner && l.value !== null && l.value > 0)
          const activeLedger =
            ownerLedgers.find(
              l =>
                (qAskedItemNoun && l.itemNoun === qAskedItemNoun) ||
                (qAskedUnitObj && l.scale === qAskedUnitObj.scale && (!qAskedItemNoun || l.itemNoun === qAskedItemNoun))
            ) ??
            ownerLedgers.at(-1) ??
            null
          if (activeLedger) {
            let fracSpec = null
            for (const comp of cl.complements ?? []) {
              const pf = parseFractionPhrase(comp.expandedText || comp.text) || parseFractionPhrase(comp.text)
              if (pf && pf.numerator > 0 && pf.denominator > 0 && pf.numerator < pf.denominator) {
                fracSpec = {numerator: pf.numerator, denominator: pf.denominator}
                break
              }
            }
            if (!fracSpec && clFracs.length >= 1) {
              const f0 = clFracs[0]
              if (f0.numerator && f0.denominator) {
                fracSpec = {numerator: f0.numerator, denominator: f0.denominator}
              } else {
                fracSpec = {numerator: f0.value, denominator: 1}
              }
            } else if (!fracSpec && rec.fractions.length >= 1 && recPlain.length <= 1) {
              const fv = rec.fractions[0]
              if (fv > 0 && fv < 1) fracSpec = {numerator: fv, denominator: 1}
            }
            if (fracSpec) {
              const baseStock = activeLedger.value
              const delta = (baseStock * fracSpec.numerator) / fracSpec.denominator
              const fracLabel =
                Number.isInteger(fracSpec.numerator) && fracSpec.denominator > 1
                  ? `${fracSpec.numerator}/${fracSpec.denominator}`
                  : String(Math.round((fracSpec.numerator / fracSpec.denominator) * 1e6) / 1e6)
              recordTypedEvent(clauseOwner, {
                op: 'fraction',
                sign: op.sign,
                amount: delta,
                numerator: fracSpec.numerator,
                denominator: fracSpec.denominator,
                rawUnit: activeLedger.unit,
                rawScale: activeLedger.scale,
                itemNoun: activeLedger.itemNoun,
                expr: `(${fracLabel} × ${baseStock})`
              })
              if (counterOwner && counterOwner !== clauseOwner) {
                recordTypedEvent(counterOwner, {
                  op: op.sign < 0 ? 'add' : 'remove',
                  amount: delta,
                  rawUnit: activeLedger.unit,
                  rawScale: activeLedger.scale,
                  itemNoun: activeLedger.itemNoun,
                  expr: `(${fracLabel} × ${baseStock})`
                })
              }
            }
          }
        }
      }
      continue
    }

    // (c) Verbless subclause continuation (`... and 5 more`)
    if (recPlain.length > 0) {
      let sign = null
      for (const lem of rec.contentLemmas) {
        if (!lem || CLOSED_CLASS_WORDS.has(lem)) continue
        const vp = kb?.verbSemanticProfile ? await kb.verbSemanticProfile(lem) : null
        if (vp && vp.polarityDelta !== 0) {
          sign = vp.polarityDelta
          break
        }
      }
      if (sign !== null && sign !== 0) {
        for (const sn of recPlain) {
          const rawCN = singularNoun(sn.itemNoun || sn.countNoun)
          const cNoun = isClosedQuantModifier(rawCN) ? '' : rawCN
          if (
            recordTypedEvent(activeOwner, {
              op: sign < 0 ? 'remove' : 'add',
              amount: sn.value,
              rawUnit: sn.unit,
              rawScale: sn.scale,
              itemNoun: cNoun || qAskedItemNoun
            })
          ) {
            consumedNums.add(sn)
          }
        }
      }
    }
  }

  const allLedgers = [...ledgers.values()].filter(l => l.value !== null)
  const matchingItemLedgers = allLedgers.filter(l => {
    if (qAskedUnitObj && l.scale !== qAskedUnitObj.scale) return false
    if (qAskedItemNoun && l.itemNoun && l.itemNoun !== qAskedItemNoun) return false
    return true
  })
  const distinctOwnersOnItem = new Set(matchingItemLedgers.map(l => l.ownerKey))

  // Mandatory `unused_quantity` abstention check:
  // Every relevant problem number on the queried `(itemNoun, unit/scale)` must enter a valid ledger!
  const relevantProblemNums = plainStoryNums.filter(n => {
    const rawCN = singularNoun(n.itemNoun || n.countNoun)
    const cNoun = isClosedQuantModifier(rawCN) ? '' : rawCN
    if (qAskedUnitObj && n.scale && n.scale !== 'amount' && n.scale !== qAskedUnitObj.scale) return false
    if (qAskedItemNoun && cNoun) {
      if (cNoun === qAskedItemNoun) return true
      // Unrelated distinct item ledger (e.g. `"3 liters of water"` when asking `"How many liters of milk?"`) is NOT an unused milk quantity
      if (consumedNums.has(n)) return false
      return matchingItemLedgers.length > 0 && !plainStoryNums.some(o => o !== n && singularNoun(o.itemNoun || o.countNoun) === cNoun)
    }
    return true
  })
  const unusedRelevant = relevantProblemNums.filter(n => !consumedNums.has(n))
  if (unusedRelevant.length > 0 && plainStoryNums.length >= 2) {
    return makeUnusedQuantityDoubt(
      unusedRelevant.map(n => `${n.value} ${n.unit || n.countNoun || ''}`.trim()),
      `unused problem quantity (${unusedRelevant.map(n => `${n.value} ${n.countNoun || n.unit || ''}`.trim()).join(', ')}) on the queried story.`
    )
  }

  // Question-driven readout over the unified typed ledgers (`Astra §3`):
  //   1. Difference / comparative delta ("How many more...?", "How many fewer...?", "What is the difference?")
  //   2. Owner-specific current balance ("How many apples does Ana have?")
  //   3. Multi-owner plural aggregate ("How many do they have altogether?")
  //   4. Single-ledger current balance ("How many are left?")
  const qHasDegComparator =
    (qSent.comparators ?? []).some(c => ['more_than', 'less_than', 'fewer_than'].includes(c.kind)) ||
    Boolean(
      (qSent.howDegree === 'many' || qSent.howDegree === 'much') &&
        (qSent.clauses ?? []).some(
          cl =>
            (cl.complements ?? []).some(c =>
              String(c.text || '')
                .toLowerCase()
                .split(/\s+/)
                .some(w => ['more', 'fewer', 'less'].includes(w))
            ) ||
            cl.subjectNP?.rawTokens?.some(rt => ['more', 'fewer', 'less'].includes(rt.toLowerCase()))
        )
    )
  const qAsksChangeAction =
    matchingItemLedgers.length === 1 &&
    matchingItemLedgers[0].initialBalance !== null &&
    matchingItemLedgers[0].setUpdates >= 2 &&
    qQuestionVerbs.some(v => !['have', 'be', 'remain', 'leave'].includes(v))
  const qAsksDifference = qCoreConcepts.has('difference') || qHasDegComparator || qAsksChangeAction

  if (qAsksDifference) {
    // (a) Single-owner initial-vs-updated balance difference ("Ana had 4 apples and now has 7. How many more does Ana have?")
    const singleTarget =
      qAskedOwner && !qAsksChangeAction
        ? matchingItemLedgers.find(l => l.ownerKey === qAskedOwner)
        : matchingItemLedgers.length === 1
          ? matchingItemLedgers[0]
          : null
    const thanCompOwner = (() => {
      for (const qCl of qSent.clauses ?? []) {
        const tc = (qCl.complements ?? []).find(c => c.marker === 'than')
        const ow = normalizeOwnerKey(tc?.text)
        if (ow) return ow
      }
      return ''
    })()

    if (qAskedOwner && thanCompOwner) {
      const lA = matchingItemLedgers.find(l => l.ownerKey === qAskedOwner)
      const lB = matchingItemLedgers.find(l => l.ownerKey === thanCompOwner)
      if (lA && lB) {
        const diff = Math.abs(lA.value - lB.value)
        return makeArithmeticConclusion(
          diff,
          lA.unit || lB.unit,
          `|${lA.value} - ${lB.value}|`,
          [],
          lA.unit || lB.unit ? '' : lA.itemNoun || lB.itemNoun
        )
      }
    }
    if (singleTarget && singleTarget.initialBalance !== null && singleTarget.setUpdates >= 2 && !thanCompOwner) {
      const diff = Math.abs(singleTarget.value - singleTarget.initialBalance)
      return makeArithmeticConclusion(
        diff,
        singleTarget.unit,
        `|${singleTarget.value} - ${singleTarget.initialBalance}|`,
        [],
        singleTarget.unit ? '' : singleTarget.itemNoun
      )
    }
    if (matchingItemLedgers.length === 2) {
      const [l0, l1] = matchingItemLedgers
      const diff = Math.abs(l0.value - l1.value)
      return makeArithmeticConclusion(
        diff,
        l0.unit || l1.unit,
        `|${l0.value} - ${l1.value}|`,
        [],
        l0.unit || l1.unit ? '' : l0.itemNoun || l1.itemNoun
      )
    }
  }

  if (qAskedOwner) {
    const ownerLedger = matchingItemLedgers.find(l => l.ownerKey === qAskedOwner)
    if (ownerLedger && ownerLedger.value >= 0 && (ownerLedger.stepCount >= 1 && (ownerLedger.stepCount >= 2 || distinctOwnersOnItem.size >= 2))) {
      return makeArithmeticConclusion(
        ownerLedger.value,
        ownerLedger.unit,
        ownerLedger.steps.join(' '),
        [],
        ownerLedger.unit ? '' : ownerLedger.itemNoun
      )
    }
  }

  const asksPluralTotal =
    qCoreConcepts.has('aggregate') ||
    Boolean(qSent.clauses?.some(c => String(c.subjectNP?.rawText ?? '').trim().toLowerCase() === 'they'))
  if (!qAskedOwner && matchingItemLedgers.length >= 2 && asksPluralTotal) {
    const totalVal = matchingItemLedgers.reduce((acc, l) => acc + l.value, 0)
    if (totalVal >= 0) {
      const u0 = matchingItemLedgers[0].unit
      const n0 = matchingItemLedgers[0].itemNoun
      return makeArithmeticConclusion(
        totalVal,
        u0,
        matchingItemLedgers.map(l => `${l.ownerKey}:${l.value}`).join(' + '),
        [],
        u0 ? '' : n0
      )
    }
  }

  if (
    !qAskedOwner &&
    matchingItemLedgers.length === 1 &&
    matchingItemLedgers[0].value >= 0 &&
    (matchingItemLedgers[0].stepCount >= 2 || (matchingItemLedgers[0].stepCount >= 1 && allLedgers.length >= 2))
  ) {
    const chosen = matchingItemLedgers[0]
    return makeArithmeticConclusion(chosen.value, chosen.unit, chosen.steps.join(' '), [], chosen.unit ? '' : chosen.itemNoun)
  }

  // Single stock-originating protagonist ledger when other ledgers on the item are pure transfer targets (`!hasStock`)
  // e.g. `"Nora packed 5 crates of 6 apricots and gave 4 apricots to Leo. How many apricots are left / How many good apricots are there?"`
  if (!qAskedOwner && matchingItemLedgers.length >= 2) {
    const stockHolders = matchingItemLedgers.filter(l => l.hasStock)
    if (stockHolders.length === 1 && stockHolders[0].stepCount >= 2 && stockHolders[0].value >= 0) {
      const chosen = stockHolders[0]
      return makeArithmeticConclusion(chosen.value, chosen.unit, chosen.steps.join(' '), [], chosen.unit ? '' : chosen.itemNoun)
    }
  }

  return null
}

// Capability 4B: Narrative Event Sequence Temporal Ordering (`time_and_comparisons`) over projected wires.
export function deduceNarrativeEventOrder({sessionState = null, history = [], partReading = []} = {}) {
  const {sentences: allSents} = collectActiveProjectedSentences(sessionState, history, partReading)
  if (allSents.length < 2) return null
  const qSent = [...allSents].reverse().find(s => Boolean(s.temporalProposition)) ?? null
  if (!qSent?.temporalProposition) return null

  const tp = qSent.temporalProposition
  const setupSents = allSents.filter(s => s !== qSent)
  const storyEvents = []
  let stepClock = 10

  for (const s of setupSents) {
    stepClock += 2
    for (const ev of s.narrativeEvents ?? []) {
      storyEvents.push({
        text: ev.text,
        lemmas: ev.lemmas,
        hasNeg: ev.hasNeg,
        start: stepClock + ev.relStart,
        end: stepClock + ev.relEnd
      })
    }
  }
  if (storyEvents.length < 2) return null

  const matchQueryToEvent = (qLemmas, qNeg, excludeEvent = null) => {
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

  const hitA = matchQueryToEvent(tp.eventALemmas, tp.eventANeg)
  const hitB = matchQueryToEvent(tp.eventBLemmas, tp.eventBNeg, hitA)
  if (!hitA || !hitB) return null

  const timeA = tp.aspectA === 'end' ? hitA.end : hitA.start
  const timeB = hitB.start
  const holds = tp.rel === 'before' ? timeA < timeB : timeA > timeB
  const verdict = holds ? 'yes' : 'no'
  const shortAnswer = tp.isTruthFrame
    ? verdict === 'yes'
      ? 'Yes, that is true.'
      : 'No, that is false.'
    : verdict === 'yes'
      ? 'Yes.'
      : 'No.'

  return {
    kind: 'temporal-order',
    verdict,
    isTruthFrame: tp.isTruthFrame,
    subjects: [tp.eventAText, tp.eventBText],
    subject: tp.eventAText,
    rel: tp.rel,
    object: tp.eventBText,
    answer: verdict,
    scope: 'told',
    summary: `${tp.eventAText} ${tp.rel} ${tp.eventBText} ${verdict}`,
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
    const sp = rawP ? lookupSpatialRelation(rawP) : null
    if (rawS && rawO && sp) {
      const cleanO = canonicalizeSpatialEntity(rawO)
      seedEdges.push({from: rawS, to: cleanO, rawFrom: rawS, rawTo: cleanO, spatial: sp})
    }
  }
  for (const s of setupSents) {
    for (const e of s.spatialEdges ?? []) {
      seedEdges.push(e)
    }
  }

  if (seedEdges.length === 0) return null
  const closure = inferSpatialClosure(seedEdges, 10)
  const relationalPair = currentProjection.relationalPair

  // Form 1: "What is the relation/position/direction of X to Y?" / "Where is X relative to Y?"
  let pairA = ''
  let pairB = ''
  if (relationalPair?.pattern === 'of-to' && qSent.whWord === 'what') {
    pairA = canonicalizeSpatialEntity(relationalPair.endpointA)
    pairB = canonicalizeSpatialEntity(relationalPair.endpointB)
  } else if (qSent.whWord === 'where' && qSent.hasToPrep) {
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
    const parsedSp = qCl.spatialPredicate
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
