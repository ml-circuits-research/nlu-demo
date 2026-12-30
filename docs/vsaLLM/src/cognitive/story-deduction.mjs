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
  parseFractionPhrase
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

  const qLemmas = qSent.contentLemmas ?? []
  const qArithConcepts = kb?.arithmeticQueryConceptsOf ? await kb.arithmeticQueryConceptsOf(qLemmas) : new Set()
  const hasQuantInquiry =
    Boolean(qSent.howDegree) ||
    (qSent.whWord === 'what' && (qArithConcepts.has('aggregate') || qArithConcepts.has('difference')))
  if (!hasQuantInquiry) return null

  const setupSents = allSents.filter(s => s !== qSent)
  const qSubs = qSent.subclauses ?? []
  const qQuestionSubIdx = qSubs.findIndex(sub => sub.isQuestionPart)
  const qSetupSubs = qQuestionSubIdx > 0 ? qSubs.slice(0, qQuestionSubIdx) : []
  const qCoreLemmas =
    qQuestionSubIdx >= 0
      ? qSubs.slice(qQuestionSubIdx).flatMap(sub => sub.contentLemmas ?? [])
      : qLemmas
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
          ? `${humanizeNumber(rounded)} ${Math.abs(rounded) === 1 ? cleanNoun : (cleanNoun === 'box' ? 'boxes' : `${cleanNoun}s`)}`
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
    let threshold = null
    for (const rec of storyRecords) {
      const mt = rec.comparators.find(c => c.kind === 'more_than')
      if (mt) {
        const hitN = rec.nums.find(n => n.unit === 'hour' && !n.isRate && n.tokenIndex >= mt.tokenIndex)
        if (hitN) threshold = hitN.value
      }
    }
    const otRecord = storyRecords.find(r => r.contentLemmas.includes('overtime'))
    if (threshold !== null && otRecord) {
      const otFrac = otRecord.nums.find(n => n.isFraction)?.value ?? otRecord.fractions[0] ?? null
      const otMult = otFrac !== null ? 1 + otFrac : otRecord.multipliers[0]?.factor ?? null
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
  let capacityNum = allStoryNums.find(n => n.isHyphenCapacity) ?? null
  if (!capacityNum && setupSents.length >= 2 && setupSents[0].numbers?.length === 1) {
    const firstCl = setupSents[0].clauses?.[0]
    const firstVp = firstCl?.verbLemma && kb?.verbSemanticProfile ? await kb.verbSemanticProfile(firstCl.verbLemma) : null
    if (
      firstVp?.isPossessionOrKeeping ||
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

  // --- Structure E: Start-Unknown, Change-Unknown & Multi-Turn Signed Delta Equations via `kb.verbSemanticProfile` ---
  const nowRecord = [...storyRecords].reverse().find(r => r.hasNowTemporal && r.nums.length >= 1)
  const hasSomeUnknownStart = storyRecords.some(r => r !== nowRecord && r.hasSomeIndefinite && r.nums.length === 0)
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

  // --- Structure E2: Per-`(Owner, Item, Unit)` Ledgers (`set` vs `delta`), Per-Clause `N containers of M`,
  //     Anaphoric Fractions (`a quarter of them`), & Mandatory `unused_quantity` Abstention (`Astra §3`, `Opus §3`) ---
  const qAskedUnitObj = qCoreLemmas.map(l => lookupUnit(l)).find(Boolean) ?? null
  const qAskedCountNoun = !qAskedUnitObj
    ? qCoreLemmas.map(singularNoun).find(l => l && !CLOSED_CLASS_WORDS.has(l) && plainStoryNums.some(n => singularNoun(n.countNoun) === l)) || ''
    : ''

  const normalizeOwnerKey = rawText => {
    const toks = String(rawText ?? '')
      .trim()
      .split(/\s+/)
      .map(t => t.replace(/^[.,;:!?]+|[.,;:!?]+$/g, ''))
      .filter(Boolean)
    while (toks.length > 1 && LEADING_ART.has(toks[0].toLowerCase())) toks.shift()
    const clean = toks.join(' ').trim()
    const low = clean.toLowerCase()
    if (!low || low === 'there' || toks.some(t => WH_WORDS.has(t.toLowerCase())) || /^\d/.test(low)) return ''
    if (FIRST_PERSON.has(low)) return 'visitor'
    if (ANAPHOR_WORDS.has(low) || CLOSED_CLASS_WORDS.has(low)) return ''
    return low
  }

  let qAskedOwner = ''
  for (const qCl of qSent.clauses ?? []) {
    const candOwner = normalizeOwnerKey(qCl.subjectNP?.rawText)
    if (candOwner && singularNoun(candOwner) !== qAskedCountNoun) {
      qAskedOwner = candOwner
      break
    }
  }

  const consumedNums = new Set()
  const ledgers = new Map() // `${ownerKey}|${itemKey}|${scaleKey}` -> { ownerKey, itemNoun, unit, scale, value, hasStock, steps, stepCount }
  let activeOwner = '__shared__'

  const getOrCreateLedger = (ownerKey, rawUnit, rawScale, rawNoun) => {
    let unit = ''
    let scale = rawScale || 'amount'
    let itemNoun = ''
    if (rawUnit && lookupUnit(rawUnit)) {
      const uInfo = lookupUnit(rawUnit)
      scale = uInfo.scale
      unit = qAskedUnitObj?.scale === uInfo.scale ? qAskedUnitObj.unit : uInfo.unit
    } else if (rawNoun) {
      itemNoun = singularNoun(rawNoun)
    }
    const effOwner = ownerKey || '__shared__'
    const key = `${effOwner}|${unit || itemNoun || 'scalar'}|${scale}`
    if (!ledgers.has(key)) {
      ledgers.set(key, {ownerKey: effOwner, itemNoun, unit, scale, value: null, hasStock: false, steps: [], stepCount: 0})
    }
    return ledgers.get(key)
  }

  const applyLedgerOp = (ownerKey, opKind, sign, rawVal, rawUnit, rawScale, rawNoun, stepExpr) => {
    if (sign === 0) return true
    let convVal = rawVal
    const ledger = getOrCreateLedger(ownerKey, rawUnit, rawScale, rawNoun)
    if (rawUnit && lookupUnit(rawUnit)) {
      const uInfo = lookupUnit(rawUnit)
      if (ledger.scale && ledger.scale !== uInfo.scale) return false
      const c = convertQuantity(rawVal, uInfo.unit, ledger.unit || uInfo.unit)
      if (c === null) return false
      convVal = c
    }
    const expr = stepExpr ?? String(convVal)
    if (opKind === 'set' && !ledger.hasStock && ledger.stepCount === 0) {
      ledger.value = sign * convVal
      ledger.hasStock = true
      ledger.steps.push(sign < 0 ? `- ${expr}` : `${expr}`)
    } else {
      ledger.value = (ledger.value ?? 0) + sign * convVal
      ledger.steps.push(ledger.steps.length === 0 && sign > 0 ? `${expr}` : `${sign < 0 ? '-' : '+'} ${expr}`)
    }
    ledger.stepCount++
    return true
  }

  const resolveClauseOperation = async (cl, clNums, fallbackInitial = false) => {
    if (!cl?.verbLemma) return fallbackInitial ? {kind: 'set', sign: 1, vp: null} : null
    const vp = kb?.verbSemanticProfile ? await kb.verbSemanticProfile(cl.verbLemma) : null

    // Intransitive change-of-state spoilage/loss on a counted item subject (`"7 lemons went bad"`)
    const subjStartsNumeric = /^\d/.test(String(cl.subjectNP?.rawText ?? '').trim()) || clNums.some(n => (cl.tokenSpan?.[0] ?? 0) >= n.tokenIndex - 1 && (cl.tokenSpan?.[0] ?? 0) <= n.tokenIndex + 1 && !cl.complements?.some(c => c.text?.includes(String(n.value))))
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
    }

    // Per-frame VerbNet transfer direction (`from` vs `to`/`for`)
    const hasFromPrep = (cl.complements ?? []).some(c => c.marker === 'from')
    const hasToOrForPrep = (cl.complements ?? []).some(c => c.marker === 'to' || c.marker === 'for')
    if (vp?.vnFrames?.length) {
      const outFrame = hasToOrForPrep && vp.vnFrames.find(fr => fr.effects.includes('transfer_out') && (fr.preps.includes('to') || fr.preps.includes('for')))
      const inFrame = hasFromPrep && vp.vnFrames.find(fr => fr.effects.includes('transfer_in') && fr.preps.includes('from'))
      if (outFrame && !inFrame) return {kind: 'delta', sign: cl.negated ? 0 : -1, vp}
      if (inFrame && !outFrame) return {kind: 'delta', sign: cl.negated ? 0 : 1, vp}
    }

    if (vp?.deltaRole === 'stock') return {kind: 'set', sign: cl.negated ? 0 : 1, vp}
    if (vp && vp.polarityDelta !== 0) return {kind: 'delta', sign: cl.negated ? 0 : vp.polarityDelta, vp}
    if (vp?.isPossessionOrKeeping) return {kind: 'set', sign: cl.negated ? 0 : 1, vp}
    if (vp && (vp.takesExtentOrMeasure || vp.isScheduleOrMotion)) {
      return {kind: 'delta', sign: cl.negated ? 0 : 1, vp}
    }
    return fallbackInitial ? {kind: 'set', sign: 1, vp} : null
  }

  const tryContainerGroupPair = async (n0, n1) => {
    if (!n0 || !n1 || n0.unit || n1.unit) return null
    const c1 = singularNoun(n0.countNoun)
    const c2 = singularNoun(n1.countNoun)
    const ok =
      Boolean(c1 && c2 && c1 !== c2) &&
      (c2 === qAskedCountNoun ||
        Boolean(await kb?.isKindOf?.(c1, 'container')) ||
        Boolean(await kb?.isMetaOrRelationalNoun?.(c1)))
    return ok ? {prod: n0.value * n1.value, itemNoun: c2, expr: `${n0.value} × ${n1.value}`} : null
  }

  for (const rec of storyRecords) {
    const recPlain = rec.nums.filter(n => !n.isPercent && !n.isFraction && !n.isRate && !n.isDesignator)

    // (a) Verbless / single-clause Group × Per-Group multiplication (`4 boxes of 8 crayons`)
    if (recPlain.length === 2 && rec.clauses.length === 0) {
      const grp = await tryContainerGroupPair(recPlain[0], recPlain[1])
      if (grp && applyLedgerOp(activeOwner, 'set', 1, grp.prod, '', 'amount', grp.itemNoun, grp.expr)) {
        consumedNums.add(recPlain[0])
        consumedNums.add(recPlain[1])
        continue
      }
    }

    // (b) Clause-aligned numbers, per-clause `N containers of M`, per-owner ledgers & anaphoric fractions
    if (rec.clauses.length >= 1) {
      const sentBase = Math.min(...rec.clauses.map(c => c.tokenSpan?.[0] ?? 0))
      const numToClause = new Map()
      for (const n of recPlain) {
        let bestCl = null
        let bestSpan = Infinity
        for (const cl of rec.clauses) {
          const [rawS0 = 0, rawS1 = 999] = cl.tokenSpan ?? [0, 999]
          const s0 = Math.max(0, rawS0 - sentBase)
          const s1 = Math.max(s0, rawS1 - sentBase)
          const spanLen = Math.max(0, s1 - s0)
          if (n.tokenIndex >= s0 && n.tokenIndex <= s1 + 1 && spanLen < bestSpan) {
            bestCl = cl
            bestSpan = spanLen
          }
        }
        if (!bestCl) {
          const preceding = rec.clauses.filter(cl => Math.max(0, (cl.tokenSpan?.[0] ?? 0) - sentBase) <= n.tokenIndex)
          bestCl = preceding.at(-1) ?? rec.clauses[0]
        }
        numToClause.set(n, bestCl)
      }

      for (const cl of rec.clauses) {
        const clNums = recPlain.filter(n => numToClause.get(n) === cl)
        const candSubjOwner = normalizeOwnerKey(cl.subjectNP?.rawText)
        const isCountedItemSubject =
          candSubjOwner && clNums.some(cn => singularNoun(cn.countNoun) && candSubjOwner.includes(singularNoun(cn.countNoun)))
        if (candSubjOwner && !isCountedItemSubject) {
          activeOwner = candSubjOwner
        }
        const clauseOwner = activeOwner
        const op = await resolveClauseOperation(cl, clNums, ledgers.size === 0 && cl === rec.clauses[0] && Boolean(cl.verbLemma))

        if (clNums.length === 2 && op !== null) {
          const grp = await tryContainerGroupPair(clNums[0], clNums[1])
          if (grp) {
            if (applyLedgerOp(clauseOwner, op.kind, op.sign, grp.prod, '', 'amount', grp.itemNoun, grp.expr)) {
              consumedNums.add(clNums[0])
              consumedNums.add(clNums[1])
              continue
            }
          }
        }

        if (clNums.length > 0) {
          if (op === null) continue
          // Check VerbNet transfer counterparty (`gave 2 apples to Dan` / `took 2 apples from Ana`)
          const toComp = op.sign < 0 ? (cl.complements ?? []).find(c => c.marker === 'to' || c.marker === 'for') : null
          const fromComp = op.sign > 0 ? (cl.complements ?? []).find(c => c.marker === 'from') : null
          const counterOwner = normalizeOwnerKey(toComp?.text || fromComp?.text || '')

          for (const cn of clNums) {
            const rawCN = singularNoun(cn.countNoun)
            const cNoun = isClosedQuantModifier(rawCN) ? '' : rawCN
            if (qAskedCountNoun && cNoun && cNoun !== qAskedCountNoun) continue
            const targetNoun = cNoun || qAskedCountNoun
            if (applyLedgerOp(clauseOwner, op.kind, op.sign, cn.value, cn.unit, cn.scale, targetNoun, null)) {
              consumedNums.add(cn)
              if (counterOwner && counterOwner !== clauseOwner && op.kind === 'delta') {
                applyLedgerOp(counterOwner, 'delta', -op.sign, cn.value, cn.unit, cn.scale, targetNoun, null)
              }
            }
          }
        } else if (op !== null && op.sign !== 0) {
          // Anaphoric fraction complement (`"and gave a quarter of them away"` -> `0.25 * currentStock`)
          const ownerLedgers = [...ledgers.values()].filter(l => l.ownerKey === clauseOwner && l.value !== null && l.value > 0)
          const activeLedger =
            ownerLedgers.find(l => (qAskedCountNoun && l.itemNoun === qAskedCountNoun) || (qAskedUnitObj && l.scale === qAskedUnitObj.scale)) ??
            ownerLedgers.at(-1) ??
            null
          if (activeLedger) {
            let fracVal = null
            for (const comp of cl.complements ?? []) {
              const pf = parseFractionPhrase(comp.expandedText || comp.text) || parseFractionPhrase(comp.text)
              if (pf && pf.factor > 0 && pf.factor < 1) {
                fracVal = pf.factor
                break
              }
            }
            if (fracVal === null && rec.fractions.length >= 1 && recPlain.length <= 1) {
              const f0 = rec.fractions[0]
              if (f0 > 0 && f0 < 1) fracVal = f0
            }
            if (fracVal !== null) {
              const delta = activeLedger.value * fracVal
              applyLedgerOp(
                clauseOwner,
                'delta',
                op.sign,
                delta,
                activeLedger.unit,
                activeLedger.scale,
                activeLedger.itemNoun,
                `${fracVal} × ${activeLedger.value}`
              )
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
      if (sign !== null) {
        for (const sn of recPlain) {
          const rawCN = singularNoun(sn.countNoun)
          const cNoun = isClosedQuantModifier(rawCN) ? '' : rawCN
          if (qAskedCountNoun && cNoun && cNoun !== qAskedCountNoun) continue
          if (applyLedgerOp(activeOwner, 'delta', sign, sn.value, sn.unit, sn.scale, cNoun || qAskedCountNoun, null)) {
            consumedNums.add(sn)
          }
        }
      }
    }
  }

  const allLedgers = [...ledgers.values()].filter(l => l.value !== null)
  const matchingItemLedgers = allLedgers.filter(l => {
    if (qAskedUnitObj) return l.scale === qAskedUnitObj.scale
    if (qAskedCountNoun) return !l.itemNoun || l.itemNoun === qAskedCountNoun
    return true
  })
  const distinctOwnersOnItem = new Set(matchingItemLedgers.map(l => l.ownerKey))

  // Mandatory `unused_quantity` abstention check:
  // Every relevant problem number on the queried dimension/item must enter a valid `(owner, item, unit)` ledger!
  const relevantProblemNums = plainStoryNums.filter(n => {
    const rawCN = singularNoun(n.countNoun)
    const cNoun = isClosedQuantModifier(rawCN) ? '' : rawCN
    if (qAskedUnitObj && n.scale && n.scale !== 'amount') return n.scale === qAskedUnitObj.scale
    if (qAskedCountNoun && cNoun) {
      return cNoun === qAskedCountNoun || (!consumedNums.has(n) && matchingItemLedgers.length > 0 && !plainStoryNums.some(o => o !== n && singularNoun(o.countNoun) === cNoun))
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

  if (qAskedOwner) {
    const ownerLedger = matchingItemLedgers.find(l => l.ownerKey === qAskedOwner)
    if (ownerLedger && ownerLedger.value >= 0 && (ownerLedger.stepCount >= 2 || distinctOwnersOnItem.size >= 2)) {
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

  if (!qAskedOwner && matchingItemLedgers.length === 1 && matchingItemLedgers[0].stepCount >= 2 && matchingItemLedgers[0].value >= 0) {
    const chosen = matchingItemLedgers[0]
    return makeArithmeticConclusion(chosen.value, chosen.unit, chosen.steps.join(' '), [], chosen.unit ? '' : chosen.itemNoun)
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
