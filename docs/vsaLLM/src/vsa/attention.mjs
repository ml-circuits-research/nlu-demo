// Causal Transformer KV cache and sequence layer for vsaLLM.
import {add, dot, vector} from './tensors.mjs'

export function attentionCache(width, head) {
  let capacity = 0
  let count = 0
  let buffer
  let scores
  const heads = width / head
  function reserve() {
    const next = capacity ? 2 * capacity : 32
    const expanded = new Float32Array(2 * width * next)
    for (let i = 0; i < heads * 2 && capacity; i++) {
      expanded.set(buffer.subarray(i * head * capacity, (i + 1) * head * capacity), i * head * next)
    }
    scores = new Float64Array(next)
    buffer = expanded
    capacity = next
  }
  function truncate(n) {
    if (n < 0 || n > count || !Number.isInteger(n)) throw Error('Invalid attention prefix')
    count = n
  }
  function step(z, readOnly) {
    if (count === capacity) reserve()
    const y = readOnly ? undefined : new Float32Array(width)
    for (let j = 0; j < width; j += head) {
      const key = 2 * j * capacity
      const value = key + head * capacity
      const place = count * head
      for (let i = 0; i < head; i++) {
        buffer[key + place + i] = z[width + j + i]
        buffer[value + place + i] = z[2 * width + j + i]
      }
      if (readOnly) continue
      let max = -Infinity
      for (let k = 0; k <= count; k++) {
        const at = key + head * k
        let s = 0
        for (let i = 0; i < head; i++) s += z[j + i] * buffer[at + i]
        s /= Math.sqrt(head)
        scores[k] = s
        if (s > max) max = s
      }
      let sum = 0
      for (let k = 0; k <= count; k++) sum += (scores[k] = Math.exp(scores[k] - max))
      for (let k = 0; k <= count; k++) {
        const at = value + head * k
        const weight = scores[k] / sum
        for (let i = 0; i < head; i++) y[j + i] += buffer[at + i] * weight
      }
    }
    count++
    return y
  }
  return {step, truncate}
}

export function sequence({width, layers, mat, row, norm, ff}, {context = 'copied', reusePrefix = true} = {}) {
  const head = 64
  if (!layers || width % head) throw Error('Invalid VSA transformer attention dimensions')
  function attention(name, x, kv, readOnly = false) {
    const z = mat(name + 'attn', norm(name + 'ln1', x))
    if (reusePrefix) {
      const y = kv.step(z, readOnly)
      if (readOnly) return x
      add(x, mat(name + 'proj', y))
      return add(x, ff(name + 'mlp', norm(name + 'ln2', x)))
    }
    kv.push(z)
    if (readOnly) return x
    const y = vector(width)
    for (let j = 0; j < width; j += head) {
      const q = z.subarray(j, j + head)
      const scores = kv.map(k => dot(q, k.subarray(width + j, width + j + head)) / Math.sqrt(head))
      const max = Math.max(...scores)
      let sum = 0
      scores.forEach((a, k) => {
        sum += scores[k] = Math.exp(a - max)
      })
      for (let k = 0; k < kv.length; k++) {
        for (let i = j; i < j + head; i++) y[i] += kv[k][2 * width + i] * (scores[k] / sum)
      }
    }
    add(x, mat(name + 'proj', y))
    return add(x, ff(name + 'mlp', norm(name + 'ln2', x)))
  }
  return function begin() {
    const kv = Array.from({length: layers}, () => (reusePrefix ? attentionCache(width, head) : []))
    const advance = (x, step, worldCount = 0, hasPos = false) => {
      const memory = step < worldCount
      if (hasPos) {
        if (context === 'copied') add(x, row('pos', step))
        else if (!memory) add(x, row('pos', step - worldCount))
      }
      for (let i = 0; i < layers; i++) {
        x = attention('blocks.' + i + '.', x, kv[i], memory && context === 'split')
      }
      return norm('read', x)
    }
    if (reusePrefix) {
      advance.truncate = n => {
        for (const layer of kv) layer.truncate(n)
      }
    }
    return advance
  }
}
