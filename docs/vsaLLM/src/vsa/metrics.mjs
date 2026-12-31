// Research Instrumentation for vsaLLM:
//   1. Geometric VSA Decision Perplexity (`opVsaPerplexity` over discrete ops, `slotVsaPerplexity` over active role slots;
//      discrete VSA cleanup uncertainty — NOT comparable to token-level language-model perplexity!)
//   2. Cosine Resonance Margin (`resonanceMargin`: `top1 - top2`) per unbound tool/role head
//   3. Cleanup Entropy (`cleanupEntropy`)
//   4. Explanatory Coverage (`explanatoryCoverage`: per-part content-chunk & focus coverage aggregated across parts)
//   5. Step MDL (`stepMdl`: Minimum Description Length in bits under VSA cleanup)
// Zero ad-hoc word lists; pure spherical VSA geometry + syntactic-chunk wire structure.

import {get} from './wires.mjs'

export const DEFAULT_VSA_BETA = 32 // sqrt(1024) spherical concentration
const LN2 = Math.LN2

function normSpan(value) {
  return String(value ?? '').trim().toLowerCase().replace(/\s+/g, ' ')
}

function cleanHeadWord(value) {
  return String(value ?? '').replace(/^[^a-z0-9]+|[^a-z0-9]+$/gi, '').toLowerCase()
}

function cleanTokens(value) {
  return normSpan(value).split(' ').map(cleanHeadWord).filter(Boolean)
}

export function spansOverlap(valueA, valueB) {
  const a = normSpan(valueA)
  const b = normSpan(valueB)
  if (!a || !b) return false
  if (a === b) return true
  const ta = cleanTokens(a)
  const tb = cleanTokens(b)
  if (!ta.length || !tb.length) return false
  if (ta.at(-1) === tb.at(-1)) return true
  const [shortT, longT] = ta.length <= tb.length ? [ta, tb] : [tb, ta]
  if (longT.length <= 4 && shortT.every(t => t.length >= 3)) {
    for (let i = 0; i <= longT.length - shortT.length; i++) {
      let ok = true
      for (let j = 0; j < shortT.length; j++) {
        if (longT[i + j] !== shortT[j]) {
          ok = false
          break
        }
      }
      if (ok) return true
    }
  }
  return false
}

function wireTextMap(inputWires) {
  const map = new Map()
  if (!Array.isArray(inputWires)) return map
  for (const w of inputWires) {
    if (!w) continue
    if (w.type === 'vm.value') {
      map.set(w.id, String(get(w, 'text') ?? ''))
    } else if (w.type === 'value.quantity') {
      const p = w.payload
      const txt = p
        ? p.subject || [p.amount, p.unit].filter(Boolean).join(' ')
        : get(w, 'subject') || get(w, 'summary') || ''
      if (txt) map.set(w.id, String(txt))
    } else if (w.type?.startsWith('wm.')) {
      const p = w.payload
      const txt = p
        ? p.subject || p.owner || p.answer || p.value || p.spanLabel || p.summary || ''
        : get(w, 'subject') || get(w, 'answer') || get(w, 'spanLabel') || get(w, 'summary') || ''
      if (txt) map.set(w.id, String(txt))
    }
  }
  return map
}

// Compute exact raw cosine margin (top1 - top2), referent-grouped disjoint margin,
// spherical Boltzmann perplexity, normalized cleanup entropy, and selected item surprisal (MDL bits).
export function computeHeadMetrics(scoreMap, {selectedId = null, inputWires = null, beta = DEFAULT_VSA_BETA} = {}) {
  const raw = Array.isArray(scoreMap)
    ? scoreMap.map((s, i) => [String(i), Number(s)])
    : Object.entries(scoreMap ?? {}).map(([id, s]) => [id, Number(s)])
  const entries = raw.filter(([, s]) => Number.isFinite(s)).sort((a, b) => b[1] - a[1])
  if (entries.length === 0) {
    return {
      candidates: 0,
      clusters: 0,
      top1Score: 0,
      top2Score: 0,
      rawMargin: 0,
      disjointMargin: 0,
      vsaPerplexity: 1,
      cleanupEntropy: 0,
      topProb: 0,
      selectedProb: 0,
      mdlBits: 0,
      uniformBits: 0
    }
  }
  if (entries.length === 1) {
    return {
      candidates: 1,
      clusters: 1,
      top1Score: entries[0][1],
      top2Score: -Infinity,
      rawMargin: Infinity,
      disjointMargin: Infinity,
      vsaPerplexity: 1,
      cleanupEntropy: 0,
      topProb: 1,
      selectedProb: 1,
      mdlBits: 0,
      uniformBits: 0
    }
  }

  const top1Score = entries[0][1]
  const top2Score = entries[1][1]
  const rawMargin = top1Score - top2Score

  let z = 0
  const exps = entries.map(([, s]) => {
    const e = Math.exp(beta * (s - top1Score))
    z += e
    return e
  })

  const values = wireTextMap(inputWires)
  const clusters = []
  let selectedProb = 0
  for (let i = 0; i < entries.length; i++) {
    const [id, score] = entries[i]
    const prob = z > 0 ? exps[i] / z : 0
    if (selectedId !== null && String(selectedId) === id) {
      selectedProb = prob
    }
    const span = values.has(id) ? values.get(id) : null
    let target = null
    if (span !== null && span.length > 0) {
      for (const c of clusters) {
        if (c.span !== null && spansOverlap(c.span, span)) {
          target = c
          break
        }
      }
    }
    if (target) {
      target.prob += prob
      if (score > target.maxScore) target.maxScore = score
    } else {
      clusters.push({id, span, maxScore: score, prob})
    }
  }
  if (selectedId === null) selectedProb = z > 0 ? exps[0] / z : 1

  const disjointMargin = clusters.length > 1 ? clusters[0].maxScore - clusters[1].maxScore : Infinity
  let entropy = 0
  for (const c of clusters) {
    if (c.prob > 1e-12) entropy -= c.prob * Math.log(c.prob)
  }
  const vsaPerplexity = Math.exp(entropy)
  const cleanupEntropy = clusters.length > 1 ? entropy / Math.log(clusters.length) : 0
  const mdlBits = selectedProb > 1e-12 ? -Math.log(selectedProb) / LN2 : (-beta * (-2) / LN2)
  const uniformBits = Math.log(entries.length) / LN2

  return {
    candidates: entries.length,
    clusters: clusters.length,
    top1Score: Number(top1Score.toFixed(6)),
    top2Score: Number(top2Score.toFixed(6)),
    rawMargin: Number(rawMargin.toFixed(6)),
    disjointMargin: Number.isFinite(disjointMargin) ? Number(disjointMargin.toFixed(6)) : Infinity,
    vsaPerplexity: Number(vsaPerplexity.toFixed(4)),
    cleanupEntropy: Number(cleanupEntropy.toFixed(6)),
    topProb: Number(clusters[0].prob.toFixed(6)),
    selectedProb: Number(selectedProb.toFixed(6)),
    mdlBits: Number(mdlBits.toFixed(4)),
    uniformBits: Number(uniformBits.toFixed(4))
  }
}

// Compute content-chunk & active-focus coverage of the selected call(s).
export function computeExplanatoryCoverage({reading = [], calls = [], inputWires = [], focus = null, workingMemory = null} = {}) {
  const values = wireTextMap(inputWires)
  const boundTexts = []

  // Build map of @wm.* wires by ID for rich content attribution
  const wmById = new Map()
  for (const item of [
    ...(workingMemory?.conclusions ?? []),
    ...(workingMemory?.facts ?? []),
    ...(workingMemory?.doubts ?? []),
    ...(workingMemory?.nothings ?? []),
    ...(workingMemory?.referents ?? []),
    ...(workingMemory?.offers ?? [])
  ]) {
    if (item?.id) wmById.set(item.id, item)
  }

  for (const call of calls ?? []) {
    if (!call) continue
    for (const refId of Object.values(call.args ?? {})) {
      if (typeof refId !== 'string' || refId === 'arg.none') continue
      if (values.has(refId)) {
        const v = values.get(refId)
        if (v) boundTexts.push(v)
      }
      if (wmById.has(refId)) {
        const item = wmById.get(refId)
        for (const field of [item.subject, item.object, item.answer, item.spanLabel, item.value]) {
          if (field) boundTexts.push(String(field))
        }
        for (const p of item.premises ?? []) boundTexts.push(String(p))
      }
    }
  }

  let totalChunks = 0
  let coveredChunks = 0
  const nominalLabels = Array.isArray(reading?.nominalChunkLabels)
    ? reading.nominalChunkLabels
    : (Array.isArray(reading) ? reading : []).flatMap(rows => {
        if (Array.isArray(rows?.nominalChunkLabels)) return rows.nominalChunkLabels
        return (Array.isArray(rows?.chunks) ? rows.chunks : [])
          .filter(c => c?.kind === 'nominal')
          .map(c => String(c.value ?? c.text ?? '').trim())
          .filter(Boolean)
      })
  for (const label of nominalLabels) {
    const low = normSpan(label)
    if (['i', 'me', 'my', 'you', 'your', 'we', 'us', 'it', 'one', 'which', 'what', 'where', 'who'].includes(low)) {
      continue
    }
    totalChunks++
    if (boundTexts.some(v => spansOverlap(label, v))) coveredChunks++
  }

  const chunkCoverage = totalChunks > 0 ? coveredChunks / totalChunks : 1
  const focusTerm = typeof focus === 'string' ? focus.trim() : focus?.term ? String(focus.term).trim() : ''
  const focusCoverage = !focusTerm
    ? 1
    : boundTexts.some(v => spansOverlap(focusTerm, v))
      ? 1
      : 0
  const explanatoryCoverage = focusTerm ? 0.7 * chunkCoverage + 0.3 * focusCoverage : chunkCoverage

  return {
    explanatoryCoverage: Number(explanatoryCoverage.toFixed(4)),
    chunkCoverage: Number(chunkCoverage.toFixed(4)),
    focusCoverage: Number(focusCoverage.toFixed(4)),
    coveredChunks,
    totalChunks
  }
}

// Compute the full 5-metric research instrumentation bundle for a single Decision step.
export function computeStepMetrics({
  config,
  op,
  logits,
  chosen = [],
  scores = [],
  handles = [],
  inputWires = [],
  reading = [],
  focus = null,
  workingMemory = null,
  dim = 1024,
  valueEstimate = null
} = {}) {
  const beta = Math.sqrt(dim)
  const opHead = computeHeadMetrics(logits, {selectedId: String(op), inputWires: null, beta})
  const slotNames = config?.slots?.[op] ?? []
  const roleHeads = {}
  const roleMargins = {}
  const disjointMargins = {}
  const rolePerplexities = {}
  const roleEntropies = {}

  let roleBitsSum = 0
  let roleUniformSum = 0
  const activeSlotPerplexities = []
  const activePerplexities = [opHead.vsaPerplexity]
  const activeEntropies = [opHead.cleanupEntropy]
  const activeMargins = Number.isFinite(opHead.rawMargin) ? [opHead.rawMargin] : []

  for (let i = 0; i < scores.length; i++) {
    const slot = slotNames[i] ?? 'slot_' + i
    const selectedHandle = chosen[i] >= 0 ? handles[chosen[i]] : null
    const hm = computeHeadMetrics(scores[i], {selectedId: selectedHandle, inputWires, beta})
    roleHeads[slot] = hm
    roleMargins[slot] = hm.rawMargin
    disjointMargins[slot] = hm.disjointMargin
    rolePerplexities[slot] = hm.vsaPerplexity
    roleEntropies[slot] = hm.cleanupEntropy
    roleBitsSum += hm.mdlBits
    roleUniformSum += hm.uniformBits
    if (hm.candidates > 1) {
      activeSlotPerplexities.push(hm.vsaPerplexity)
      activePerplexities.push(hm.vsaPerplexity)
      activeEntropies.push(hm.cleanupEntropy)
      if (Number.isFinite(hm.rawMargin)) activeMargins.push(hm.rawMargin)
    }
  }

  const opVsaPerplexity = Number(opHead.vsaPerplexity.toFixed(4))
  const slotVsaPerplexity = activeSlotPerplexities.length
    ? Number(
        Math.exp(
          activeSlotPerplexities.reduce((acc, p) => acc + Math.log(Math.max(1, p)), 0) /
            activeSlotPerplexities.length
        ).toFixed(4)
      )
    : 1
  const logPplMean =
    activePerplexities.reduce((acc, p) => acc + Math.log(Math.max(1, p)), 0) / activePerplexities.length
  const vsaPerplexity = Number(Math.exp(logPplMean).toFixed(4))
  const cleanupEntropy = Number(
    (activeEntropies.reduce((a, b) => a + b, 0) / activeEntropies.length).toFixed(6)
  )
  const minMargin = activeMargins.length ? Number(Math.min(...activeMargins).toFixed(6)) : Infinity
  const meanMargin = activeMargins.length
    ? Number((activeMargins.reduce((a, b) => a + b, 0) / activeMargins.length).toFixed(6))
    : Infinity

  const callObj =
    op > 0
      ? {
          type: config.ops[op],
          args: Object.fromEntries(
            chosen.map((at, i) => [slotNames[i], at >= 0 ? handles[at] : null]).filter(([, v]) => v !== null)
          )
        }
      : null
  const cov = computeExplanatoryCoverage({
    reading,
    calls: callObj ? [callObj] : [],
    inputWires,
    focus,
    workingMemory
  })

  const totalBits = Number((opHead.mdlBits + roleBitsSum).toFixed(4))
  const uniformBits = Number((opHead.uniformBits + roleUniformSum).toFixed(4))

  return {
    vsaPerplexity,
    opVsaPerplexity,
    slotVsaPerplexity,
    hasActiveSlots: activeSlotPerplexities.length > 0,
    resonanceMargin: {
      opMargin: opHead.rawMargin,
      roleMargins,
      disjointMargins,
      minMargin,
      meanMargin
    },
    cleanupEntropy,
    opEntropy: opHead.cleanupEntropy,
    roleEntropies,
    rolePerplexities,
    explanatoryCoverage: cov.explanatoryCoverage,
    coverageDetail: cov,
    ...(valueEstimate !== null ? {valueEstimate} : {}),
    stepMdl: {
      opBits: opHead.mdlBits,
      roleBits: Number(roleBitsSum.toFixed(4)),
      totalBits,
      uniformBits,
      compressionGainBits: Number((uniformBits - totalBits).toFixed(4))
    }
  }
}

export function summarizeTurnMetrics(
  stepMetricsList = [],
  {reading = [], calls = [], inputWires = [], focus = null, workingMemory = null, partCoverages = null} = {}
) {
  if (!stepMetricsList.length) {
    return {
      steps: 0,
      vsaPerplexity: 1,
      opVsaPerplexity: 1,
      slotVsaPerplexity: 1,
      minResonanceMargin: 0,
      meanResonanceMargin: 0,
      cleanupEntropy: 0,
      explanatoryCoverage: 1,
      totalMdlBits: 0
    }
  }
  const logPpl =
    stepMetricsList.reduce((s, m) => s + Math.log(Math.max(1, m.vsaPerplexity ?? 1)), 0) / stepMetricsList.length
  const logOpPpl =
    stepMetricsList.reduce((s, m) => s + Math.log(Math.max(1, m.opVsaPerplexity ?? m.vsaPerplexity ?? 1)), 0) /
    stepMetricsList.length
  const slotSteps = stepMetricsList.filter(m => m.hasActiveSlots)
  const logSlotPpl = slotSteps.length
    ? slotSteps.reduce((s, m) => s + Math.log(Math.max(1, m.slotVsaPerplexity ?? 1)), 0) / slotSteps.length
    : 0
  const finiteMargins = stepMetricsList
    .map(m => m.resonanceMargin?.minMargin)
    .filter(x => Number.isFinite(x))
  const meanMargins = stepMetricsList
    .map(m => m.resonanceMargin?.meanMargin)
    .filter(x => Number.isFinite(x))
  const meanEntropy =
    stepMetricsList.reduce((s, m) => s + (m.cleanupEntropy ?? 0), 0) / stepMetricsList.length
  const totalMdlBits = stepMetricsList.reduce((s, m) => s + (m.stepMdl?.totalBits ?? 0), 0)
  const valEstList = stepMetricsList
    .map(m => m.valueEstimate)
    .filter(v => typeof v === 'number' && Number.isFinite(v))

  let turnCov
  if (Array.isArray(partCoverages) && partCoverages.length > 0) {
    const coveredChunks = partCoverages.reduce((s, c) => s + (c.coveredChunks ?? 0), 0)
    const totalChunks = partCoverages.reduce((s, c) => s + (c.totalChunks ?? 0), 0)
    const chunkCoverage = totalChunks > 0 ? coveredChunks / totalChunks : 1
    const focusedParts = partCoverages.filter(c => c.hadFocus)
    const focusCoverage = focusedParts.length
      ? focusedParts.reduce((s, c) => s + (c.focusCoverage ?? 1), 0) / focusedParts.length
      : 1
    const explanatoryCoverage = focusedParts.length ? 0.7 * chunkCoverage + 0.3 * focusCoverage : chunkCoverage
    turnCov = {
      explanatoryCoverage: Number(explanatoryCoverage.toFixed(4)),
      chunkCoverage: Number(chunkCoverage.toFixed(4)),
      focusCoverage: Number(focusCoverage.toFixed(4)),
      coveredChunks,
      totalChunks
    }
  } else {
    turnCov = computeExplanatoryCoverage({reading, calls, inputWires, focus, workingMemory})
  }

  return {
    steps: stepMetricsList.length,
    vsaPerplexity: Number(Math.exp(logPpl).toFixed(4)),
    opVsaPerplexity: Number(Math.exp(logOpPpl).toFixed(4)),
    slotVsaPerplexity: Number(Math.exp(logSlotPpl).toFixed(4)),
    minResonanceMargin: finiteMargins.length ? Number(Math.min(...finiteMargins).toFixed(6)) : 0,
    meanResonanceMargin: meanMargins.length
      ? Number((meanMargins.reduce((a, b) => a + b, 0) / meanMargins.length).toFixed(6))
      : 0,
    cleanupEntropy: Number(meanEntropy.toFixed(6)),
    explanatoryCoverage: turnCov.explanatoryCoverage,
    coverageDetail: turnCov,
    ...(valEstList.length
      ? {meanValueEstimate: Number((valEstList.reduce((a, b) => a + b, 0) / valEstList.length).toFixed(6))}
      : {}),
    totalMdlBits: Number(totalMdlBits.toFixed(4))
  }
}
