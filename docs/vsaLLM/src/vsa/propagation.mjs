// Graph message propagation and dependency topological ordering over typed wires.

export function messages(input, rolesByCode, weights, passes = 2, late = Infinity) {
  if (passes !== 1 && passes !== 2) throw Error('Expected one or two graph passes')
  let prev
  for (let pass = 0; pass < passes; pass++) {
    const delta = new Map()
    function send(i, j, k) {
      const src = input[j]?.x
      if (!src) throw Error('Reference outside visible prefix')
      if (!delta.has(i)) delta.set(i, new Float32Array(src.length))
      const dst = delta.get(i)
      const m = weights(k)
      const prior = prev?.get(j)
      if (prior) {
        for (let l = 0; l < dst.length; l++) dst[l] += Math.fround(src[l] + prior[l]) * m[l]
      } else {
        for (let l = 0; l < dst.length; l++) dst[l] += src[l] * m[l]
      }
    }
    for (const [i, v] of input.entries()) {
      for (const [j, role] of v.edges) {
        const k = 2 * (rolesByCode.get(role) ?? 0)
        send(i, j, k)
        if (i < late) send(j, i, k + 1)
      }
    }
    prev = delta
  }
  return prev
}

export function apart(input, rolesByCode, weights) {
  const to = []
  const from = []
  const kind = []
  for (const [i, v] of input.entries()) {
    for (const [j, role] of v.edges) {
      if (!input[j]?.x) throw Error('Reference outside visible prefix')
      const k = 2 * (rolesByCode.get(role) ?? 0)
      to.push(i, j)
      from.push(j, i)
      kind.push(k, k + 1)
    }
  }
  const out = new Map()
  if (!to.length) return out
  const width = input[0].x.length
  const many = new Float32Array(input.length)
  for (const i of to) many[i]++
  for (let i = 0; i < many.length; i++) if (many[i]) many[i] = 1 / Math.sqrt(many[i])
  let said = new Float32Array(to.length * width)
  let before
  let heard
  for (const [level, weight] of weights.entries()) {
    if (level) {
      before = said
      said = new Float32Array(to.length * width)
    }
    const now = new Float32Array(input.length * width)
    for (let e = 0; e < to.length; e++) {
      const m = weight(kind[e])
      const at = e * width
      const here = to[e] * width
      if (level) {
        const there = from[e] * width
        const back = (e ^ 1) * width
        const share = many[from[e]]
        for (let l = 0; l < width; l++) {
          now[here + l] += said[at + l] = Math.fround(Math.fround(heard[there + l] - before[back + l]) * share) * m[l]
        }
      } else {
        const x = input[from[e]].x
        for (let l = 0; l < width; l++) now[here + l] += said[at + l] = x[l] * m[l]
      }
    }
    heard = now
    for (const i of new Set(to)) {
      let sum = out.get(i)
      if (!sum) out.set(i, (sum = new Float32Array(width)))
      for (let l = 0; l < width; l++) sum[l] += now[i * width + l] * many[i]
    }
  }
  return out
}

export function byDependency(input, base) {
  const n = input.length - base
  const need = new Array(n).fill(0)
  const used = Array.from({length: n}, () => [])
  for (let i = 0; i < n; i++) {
    const names = new Set()
    for (const [j, role] of input[base + i].edges) {
      if (role < 2 ** 32 && j >= base && j - base !== i) names.add(j - base)
    }
    for (const j of names) {
      need[i]++
      used[j].push(i)
    }
  }
  const order = []
  const done = new Array(n).fill(false)
  let first = 0
  const ready = new Set()
  for (let i = 0; i < n; i++) if (!need[i]) ready.add(i)
  while (ready.size) {
    while (first < n && done[first]) first++
    let i = first
    while (!ready.has(i)) i++
    ready.delete(i)
    done[i] = true
    order.push(i)
    for (const k of used[i]) if (!--need[k]) ready.add(k)
  }
  return order.length === n ? order : Array.from({length: n}, (_, i) => i)
}
