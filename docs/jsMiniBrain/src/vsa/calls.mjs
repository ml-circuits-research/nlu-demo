// Single-vector VSA call prediction & spherical unbinding cleanup for vsaLLM.
// Predicts one call wire vector:
//   TYPE * tool + SLOT_1 * code(arg_1) + ... + SLOT_k * code(arg_k)
// Then unbinds the tool head and each typed argument role head against allowed candidate wires.

import {atomVector} from './encoder.mjs'
import {allowedPointer} from './contract.mjs'
import {add, dot} from './tensors.mjs'

const peak = x => {
  let j = 0
  for (let i = 1; i < x.length; i++) if (x[i] > x[j]) j = i
  return j
}

export function mulberry32(seed) {
  let a = seed >>> 0
  return () => {
    a = (a + 0x6d2b79f5) >>> 0
    let t = Math.imul(a ^ (a >>> 15), 1 | a)
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296
  }
}

export function sampleTopKSoftmax(entries, temperature, topK, rng) {
  if (!entries.length) return -1
  if (entries.length === 1 || !(temperature > 0) || !rng) {
    let best = entries[0]
    for (let i = 1; i < entries.length; i++) if (entries[i].score > best.score) best = entries[i]
    return best.index
  }
  const sorted = [...entries].sort((a, b) => b.score - a.score)
  const k = Math.max(1, Math.min(topK > 0 ? topK : sorted.length, sorted.length))
  const top = sorted.slice(0, k)
  const maxS = top[0].score
  const weights = new Float64Array(k)
  let sum = 0
  for (let i = 0; i < k; i++) {
    const w = Math.exp((top[i].score - maxS) / temperature)
    weights[i] = w
    sum += w
  }
  if (!(sum > 0) || !Number.isFinite(sum)) return top[0].index
  let r = rng() * sum
  for (let i = 0; i < k; i++) {
    r -= weights[i]
    if (r <= 0) return top[i].index
  }
  return top[k - 1].index
}

const bind = (a, b) => a.map((x, i) => x * b[i])
const unit = x => {
  const size = Math.sqrt(dot(x, x)) || 1e-12
  return x.map(v => v / size)
}

export function createCallWriter({config, math, manifest = null}) {
  const {mat, ff} = math
  const dim = config.dim
  const invSqrtDim = 1 / Math.sqrt(dim)
  const kind = atomVector('rtype', dim)
  const tools = config.ops.map(o => bind(kind, atomVector('v' + (o || 'STOP'), dim)))
  const unitTools = tools.map(t => t.map(v => v * invSqrtDim))
  const slots = config.slots.map((keys, o) =>
    keys.map(key => atomVector('r' + JSON.stringify([config.ops[o], key, 'ref', 0]), dim))
  )
  const successive = manifest?.argConditioning === 'successive'

  const codes = new WeakMap()
  const codeOf = key => {
    let code = codes.get(key)
    if (!code) codes.set(key, (code = unit(mat('point', key))))
    return code
  }

  return (state, keys, rep, sampling = null) => {
    const call = unit(ff('write', state))
    const logits = Float32Array.from(tools, (tool, o) =>
      rep.disabledOps?.has(config.ops[o]) ? -Infinity : dot(call, tool) * invSqrtDim
    )
    const useSampling = Boolean(sampling && sampling.temperature > 0 && sampling.rng)
    let op = 0
    if (useSampling) {
      const opEntries = []
      for (let o = 0; o < logits.length; o++) {
        if (logits[o] > -Infinity) opEntries.push({index: o, score: logits[o]})
      }
      op = opEntries.length
        ? sampleTopKSoftmax(opEntries, sampling.temperature, sampling.topK ?? 4, sampling.rng)
        : peak(logits)
    } else {
      op = peak(logits)
    }
    const chosen = []
    const scores = []
    let curCall =
      successive && slots[op].length > 0
        ? unit(add(call.slice(), ff('arg_step', unitTools[op])))
        : call

    const slotTemp = useSampling ? (sampling.slotTemperature ?? sampling.temperature * 0.35) : 0
    const slotTopK = useSampling ? (sampling.slotTopK ?? sampling.topK ?? 4) : 1

    for (const [i, slot] of slots[op].entries()) {
      const asked = bind(curCall, slot)
      const near = {}
      const slotEntries = useSampling ? [] : null
      let best = -1
      let most = -Infinity
      for (let j = 0; j < keys.length - 1; j++) {
        if (keys[j] && allowedPointer(config, op, i, rep.types, j)) {
          // Normalized cosine similarity in [-1, 1] between unbound role vector and wire code
          const like = (near[rep.handles[j]] = dot(asked, codeOf(keys[j])))
          if (slotEntries) slotEntries.push({index: j, score: like})
          if (like > most) {
            most = like
            best = j
          }
        }
      }
      if (slotEntries && slotEntries.length > 1 && slotTemp > 0) {
        best = sampleTopKSoftmax(slotEntries, slotTemp, slotTopK, sampling.rng)
      }
      scores.push(near)
      if (best < 0) {
        if (config.optional?.[config.ops[op]]?.includes(config.slots[op][i])) {
          chosen.push(-1)
          continue
        }
        return {op, logits, chosen, scores, missing: i, callVector: call}
      }
      chosen.push(best)
      if (successive && i + 1 < slots[op].length) {
        const boundArg = bind(slot, codeOf(keys[best]))
        curCall = unit(add(curCall.slice(), ff('arg_step', boundArg)))
      }
    }
    return {op, logits, chosen, scores, callVector: call}
  }
}
