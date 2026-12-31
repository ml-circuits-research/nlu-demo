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

  return (state, keys, rep) => {
    const call = unit(ff('write', state))
    const logits = Float32Array.from(tools, (tool, o) =>
      rep.disabledOps?.has(config.ops[o]) ? -Infinity : dot(call, tool) * invSqrtDim
    )
    const op = peak(logits)
    const chosen = []
    const scores = []
    let curCall =
      successive && slots[op].length > 0
        ? unit(add(call.slice(), ff('arg_step', unitTools[op])))
        : call

    for (const [i, slot] of slots[op].entries()) {
      const asked = bind(curCall, slot)
      const near = {}
      let best = -1
      let most = -Infinity
      for (let j = 0; j < keys.length - 1; j++) {
        if (keys[j] && allowedPointer(config, op, i, rep.types, j)) {
          // Normalized cosine similarity in [-1, 1] between unbound role vector and wire code
          const like = (near[rep.handles[j]] = dot(asked, codeOf(keys[j])))
          if (like > most) {
            most = like
            best = j
          }
        }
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
