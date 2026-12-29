// Browser & Node tensor kernels for vsaLLM.
// Uses WebAssembly linear kernel when wasmBytes are provided, with an exact Float32 pure-JS
// fallback so standalone tests and lightweight environments require zero binary files.

export const vector = n => new Float32Array(n)
export const add = (a, b) => {
  for (let i = 0; i < a.length; ++i) a[i] += b[i]
  return a
}
export function addScaled(a, b, gain = 1) {
  for (let i = 0; i < a.length; ++i) a[i] += gain * b[i]
  return a
}
export const join = (a, b) => {
  const c = vector(a.length + b.length)
  c.set(a)
  c.set(b, a.length)
  return c
}
export const dot = (a, b) => {
  let sum = 0
  for (let i = 0; i < a.length; ++i) sum += a[i] * b[i]
  return sum
}
export function gelu(row) {
  return row.map(x => {
    const z = Math.abs(x) * Math.SQRT1_2
    const t = 1 / (1 + 0.3275911 * z)
    const v =
      ((((1.061405429 * t - 1.453152027) * t + 1.421413741) * t - 0.284496736) * t + 0.254829592) * t
    return x * 0.5 * (1 + Math.sign(x) * (1 - v * Math.exp(-z * z)))
  })
}

export async function matrices(wasm, tensors, body, epsilon = 1e-5) {
  if (wasm) {
    const {memory, linear, __heap_base: heap} = (await WebAssembly.instantiate(wasm)).instance.exports
    const index = {}
    const base = Number(heap)
    const scratch = 2048 * 4
    const need = base + 3 * scratch + 4 * body.byteLength
    if (need > memory.buffer.byteLength) {
      memory.grow(Math.ceil((need - memory.buffer.byteLength) / 65536))
    }
    const input = new Float32Array(memory.buffer, base, 2048)
    const output = new Float32Array(memory.buffer, base + scratch, 2048)
    const zero = base + 2 * scratch
    let p = base + 3 * scratch
    for (const [key, {offset, shape: [n, d]}] of Object.entries(tensors)) {
      const size = n * (d ?? 1)
      const w = new Float32Array(memory.buffer, p, size)
      const values = new Float32Array(body, offset, n)
      if (!d) w.set(values)
      else {
        const q = new Int8Array(body, offset + 4 * n, size)
        for (let i = 0; i < n; i++) for (let j = 0; j < d; j++) w[i * d + j] = q[i * d + j] * values[i]
      }
      index[key] = {n, d, w, p}
      p += size * 4
    }
    return buildOps(index, epsilon, (n, d, weightEntry, biasEntry, x) => {
      if (x.length !== d || d % 8) throw Error('Incompatible tensor dimension')
      input.set(x)
      linear(base + scratch, weightEntry.p, base, biasEntry?.p ?? zero, n, d)
      return output.slice(0, n)
    })
  }

  // Pure-JS Float32 linear kernel (exact Float32 parity without external WASM binary).
  const index = {}
  for (const [key, {offset, shape: [n, d]}] of Object.entries(tensors)) {
    const size = n * (d ?? 1)
    const w = new Float32Array(size)
    const values = new Float32Array(body, offset, n)
    if (!d) w.set(values)
    else {
      const q = new Int8Array(body, offset + 4 * n, size)
      for (let i = 0; i < n; i++) {
        const scale = values[i]
        for (let j = 0; j < d; j++) w[i * d + j] = Math.fround(q[i * d + j] * scale)
      }
    }
    index[key] = {n, d, w}
  }
  return buildOps(index, epsilon, (n, d, weightEntry, biasEntry, x) => {
    if (x.length !== d) throw Error('Incompatible tensor dimension')
    const out = new Float32Array(n)
    const w = weightEntry.w
    const b = biasEntry?.w
    for (let i = 0; i < n; i++) {
      let acc = b ? b[i] : 0
      const base = i * d
      for (let j = 0; j < d; j++) acc = Math.fround(acc + Math.fround(w[base + j] * x[j]))
      out[i] = acc
    }
    return out
  })
}

function buildOps(index, epsilon, runMat) {
  function mat(key, x) {
    const wEntry = index[key + '.weight']
    if (!wEntry) throw Error('Missing tensor ' + key + '.weight')
    return runMat(wEntry.n, wEntry.d, wEntry, index[key + '.bias'], x)
  }
  function row(key, j) {
    const {w, d} = index[key + '.weight']
    return w.subarray(j * d, j * d + d)
  }
  function norm(key, x) {
    const a = index[key + '.weight'].w
    const b = index[key + '.bias'].w
    const avg = x.reduce((t, z) => t + z, 0) / x.length
    const inv = 1 / Math.sqrt(epsilon + x.reduce((t, z) => t + (z - avg) ** 2, 0) / x.length)
    return x.map((v, j) => (v - avg) * inv * a[j] + b[j])
  }
  function ff(key, x, start = 0) {
    return mat(key + '.' + (start + 2), gelu(mat(key + '.' + start, x)))
  }
  return {mat, row, norm, ff}
}

export async function tensorsFor(wasm, tensors, body) {
  const ops = await matrices(wasm, tensors, body)
  const width = (tensors['op.weight'] ?? tensors['keys.weight']).shape[1]
  const layers = Object.keys(tensors).filter(k => k.endsWith('.attn.weight')).length
  let parameterCount = 0
  for (const {shape} of Object.values(tensors)) {
    parameterCount += shape.reduce((a, b) => a * b, 1)
  }
  return {...ops, width, layers, parameterCount}
}
