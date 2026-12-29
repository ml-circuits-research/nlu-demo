// Typed wire representation for vsaLLM.
// A wire has an id, a type, and ordered slots of the form [key, 'str'|'atom'|'ref', value].
// Zero diagram or profiling types exist here.

export const str = (k, v) => [k, 'str', String(v ?? '')]
export const ref = (k, v) => [k, 'ref', String(v)]
export const atom = (k, v) => [k, 'atom', String(v)]
export const wire = (id, type, ...slots) => ({id, type, slots})
export const get = (w, k, fallback = '') => w?.slots?.find(s => s[0] === k)?.[2] ?? fallback
export const all = (w, k) => (w?.slots ?? []).filter(s => s[0] === k).map(s => s[2])

export function serialize(w) {
  return [
    '@' + w.id,
    w.type,
    ...(w.slots ?? []).map(([k, t, v]) =>
      k + '=' + (t === 'ref' ? '$' + v : t === 'str' ? JSON.stringify(v) : v)
    )
  ].join(' ')
}

const ascii = new TextEncoder()
export function handle(v) {
  return [...ascii.encode(String(v ?? ''))].map(n => {
    const c = String.fromCharCode(n)
    return /[a-z0-9]/i.test(c) ? c : '_' + n.toString(16).padStart(2, '0')
  }).join('')
}
