// Structural VSA wire encoding: FNV-1a seeds, bipolar HRR/MAP atoms, address space, wireKeys, and holes.
// Matches Python training encoder byte-for-byte.

const utf8 = new TextEncoder()
const hashes = new Map()

export function seed(text) {
  const cached = hashes.get(text)
  if (cached !== undefined) return cached
  let h = 2166136261
  for (const b of utf8.encode(text)) h = Math.imul(h ^ b, 16777619) >>> 0
  if (hashes.size >= 65536) hashes.clear()
  const out = h || 1
  hashes.set(text, out)
  return out
}

export function hasher(bins) {
  if (!Number.isInteger(bins) || bins < 2) throw Error('Invalid learned table size')
  return (role, value) => {
    const r = seed('r' + role)
    const v = seed('v' + value)
    return [r, v, 1 + (seed(JSON.stringify([role, value])) % (bins - 1))]
  }
}

export function atomBytes(id, dim) {
  if (!Number.isSafeInteger(dim) || dim <= 0 || dim % 32) {
    throw Error('Expected complete 32-bit words for VSA dimension')
  }
  const bytes = new Uint8Array(dim / 8)
  const view = new DataView(bytes.buffer)
  if (id) {
    for (let j = 0; j < dim / 32; j++) {
      let u = id ^ Math.imul(j + 1, 0x9e3779b9)
      u = Math.imul(u ^ (u >>> 16), 0x7feb352d)
      u = Math.imul(u ^ (u >>> 15), 0x846ca68b)
      view.setUint32(4 * j, u ^ (u >>> 16), true)
    }
  }
  return bytes
}

export function atomVector(textOrId, dim) {
  const id = typeof textOrId === 'number' ? textOrId : seed(textOrId)
  const bytes = atomBytes(id, dim)
  const out = new Float32Array(dim)
  if (id) {
    for (let j = 0; j < dim; j++) out[j] = ((bytes[j >> 3] >>> (j & 7)) & 1) * 2 - 1
  }
  return out
}

export function bundle(pairs, dim, cache = new Map()) {
  function atom(id) {
    let bits = cache.get(id)
    if (!bits) {
      bits = new Int8Array(dim)
      if (id) {
        const bytes = atomBytes(id, dim)
        for (let j = 0; j < dim; j++) bits[j] = ((bytes[j >> 3] >>> (j & 7)) & 1) * 2 - 1
      }
      cache.set(id, bits)
    }
    return bits
  }
  const vec = new Float32Array(dim)
  for (const [r, v] of pairs) {
    const a = atom(r)
    const b = atom(v)
    for (let j = 0; j < dim; j++) vec[j] += a[j] * b[j]
  }
  return vec
}

function memory({bins, classes}) {
  const pair = hasher(bins)
  const handles = []
  const types = []
  const features = []
  const address = new Map()
  function reserve(rows) {
    for (const {id} of rows) {
      if (!id || address.has(id)) throw Error('Duplicate or absent wire ID: ' + String(id))
      address.set(id, handles.length)
      handles.push(id)
    }
  }
  function append(rows, origin) {
    reserve(rows)
    for (const {id, type, slots} of rows) {
      types.push(Math.max(0, classes.indexOf(type)))
      const f = [pair('type', type), pair('source', origin), pair('address', String(address.get(id)))]
      const seen = new Map()
      for (const [key, kind, value, code] of slots) {
        const ordinal = seen.get(key) ?? 0
        seen.set(key, ordinal + 1)
        const role = JSON.stringify([type, key, kind, ordinal])
        if (kind === 'ref') {
          if (!address.has(value)) throw Error('Missing wire reference ' + value + ' from ' + id)
          const target = String(address.get(value))
          f.push(pair(role, target), pair('address', target))
        } else {
          const text = String(code ?? value)
          f.push(pair(role, text), pair('value', text))
        }
      }
      features.push(f)
    }
  }
  function decision() {
    handles.push(null)
    types.push(0)
    features.push([pair('control', 'choose')])
  }
  return {handles, types, features, reserve, append, decision}
}

export function constantFeatures(config) {
  const m = memory(config)
  m.append(config.public, 'public')
  return m.features
}

export function encodeCircuit(config, state, inputs) {
  const m = memory(config)
  m.reserve(config.public)
  for (const w of config.public) m.types.push(Math.max(0, config.classes.indexOf(w.type)))
  m.append(state, 'state')
  const worldCount = m.features.length
  m.append(inputs, 'input')
  m.decision()
  return {
    worldCount,
    handles: m.handles,
    types: m.types,
    features: m.features,
    add(events) {
      m.append(events, 'execution')
      m.decision()
    }
  }
}

export function space(config) {
  const {bins, positions} = config
  const count = config.public?.length ?? config.constants
  const pair = hasher(bins)
  const tag = seed('raddress')
  const physical = new Map()
  const local = []
  const linked = []
  for (let i = 0; i < count + positions; i++) {
    const a = pair('address', String(i))
    if (physical.has(a[1])) throw Error('Ambiguous address code')
    const name = i < count ? 'catalog' : 'session'
    const id = i < count ? i : i - count
    physical.set(a[1], {i, check: a[2], address: name + '/' + id})
    local.push(pair('address', name + '/' + id))
    linked.push(pair('address', name))
  }
  function number(t) {
    const found = physical.get(t[1])
    if (!found || t[0] !== tag || t[2] !== found.check) throw Error('Unknown structural address')
    return found
  }
  const roles = new Map()
  return f => {
    if (f.length === 1) return {separate: f, linked: f, edges: []}
    if (f.length < 3 || f.length % 2 === 0) throw Error('Invalid wire features')
    const self = number(f[2]).i
    const a = f.slice()
    const b = f.slice()
    const edges = []
    a[2] = local[self]
    b[2] = linked[self]
    for (let j = 4; j < f.length; j += 2) {
      if (f[j][0] !== tag) continue
      const ref = number(f[j])
      const role = f[j - 1][0]
      if (f[j - 1][1] !== f[j][1]) throw Error('Address tag without matching role')
      let map = roles.get(role)
      if (!map) {
        map = new Map()
        roles.set(role, map)
      }
      let item = map.get(ref.i)
      if (!item) {
        const bound = name => [role, seed('v' + name), pair(String(role), name)[2]]
        item = [bound(ref.address), bound('reference')]
        map.set(ref.i, item)
      }
      a[j - 1] = item[0]
      a[j] = local[ref.i]
      b[j - 1] = item[1]
      b[j] = linked[ref.i]
      edges.push([ref.i, role])
    }
    return {separate: a, linked: b, edges, self}
  }
}

export function wireKeys(names) {
  const one = new Map()
  for (const name of names) {
    const first = seed('r' + JSON.stringify([...name, 0]))
    for (let n = 0; n < 80; n++) one.set(seed('r' + JSON.stringify([...name, n])), first)
  }
  const address = seed('raddress')
  const reference = seed('vreference')
  const numbers = new Map()
  const number = n => numbers.get(n) ?? numbers.set(n, seed('vNUMBER ' + n)).get(n)
  const self = seed('rwire')
  return (pairs, edges, held, own) => {
    const out = []
    const count = new Map()
    const linked = new Set()
    for (const [i, [role, value]] of pairs.entries()) {
      if (role === address) continue
      const link = held && value === reference && pairs[i + 1]?.[0] === address
      const key = one.get(role)
      if (key === undefined) {
        if (!link) out.push([role, value])
        continue
      }
      count.set(key, (count.get(key) ?? 0) + 1)
      if (held ? link : value === reference) {
        if (held || linked.has(key)) continue
        linked.add(key)
      }
      out.push([key, value])
    }
    if (held) {
      for (const [to, role] of edges) out.push([one.get(role) ?? role, held[to]])
      if (own) out.push([self, own])
    }
    for (const [key, n] of count) if (n > 1) out.push([key, number(n)])
    return out
  }
}

export function holes(names, known) {
  const text = new Set(
    names
      .filter(([type, key]) => type === 'vm.value' && key === 'text')
      .map(name => seed('r' + JSON.stringify([...name, 0])))
  )
  const carried = w => {
    let own = 0
    for (const [role, value] of w) if (text.has(role)) own = value
    return own
  }
  const constants = known.map((w, k) => carried(w) || seed('vKNOWN ' + k))
  return {
    constants,
    begin() {
      const held = constants.slice()
      const own = held.map(() => true)
      const count = new Map()
      return rep => {
        while (held.length < constants.length + rep.features.length) {
          const at = held.length
          const value = carried(rep.features[at - constants.length])
          const type = rep.types[at]
          if (!value) count.set(type, (count.get(type) ?? 0) + 1)
          held.push(value || seed('vHOLE ' + type + ' ' + count.get(type)))
          own.push(!value)
        }
        return {held, own}
      }
    }
  }
}
