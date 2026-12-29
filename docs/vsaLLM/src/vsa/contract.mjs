// Action contract, domain masks, and target encoding for vsaLLM.
// Supports selectable workingMemory wires (@wm.c*, @wm.f*, @wm.d*, @wm.n*, @wm.r*, @wm.offer*)
// and explicit arg.none supervision for omitted optional slots.

export function argumentWidth(config) {
  const {slots, ops, domain} = config
  if (!slots?.length || slots.length !== ops.length || ops[0] !== null || slots[0].length) {
    throw Error('Incomplete operation table')
  }
  const width = Math.max(...slots.map(row => row.length))
  if (!width || domain?.length !== ops.length || domain.some(row => row.length !== width)) {
    throw Error('Inconsistent argument stride')
  }
  return width
}

export function compileMenu(config, operations, profile) {
  const ops = [null, ...operations]
  if (new Set(ops).size !== ops.length) throw Error('Duplicate operation in menu')
  const types = ops.map(op =>
    op
      ? Object.fromEntries(
          Object.entries(profile.fields[op]).map(([key, slot]) => {
            if (slot.to?.length !== 1 || slot.many || !slot.required) {
              throw Error('Need a single typed target for ' + op + '.' + key)
            }
            return [key, slot.to[0]]
          })
        )
      : {}
  )
  const slots = types.map(row => Object.keys(row))
  const width = Math.max(...slots.map(row => row.length))
  const classes = [...new Set([...config.classes, ...types.flatMap(Object.values)])]
  const domain = types.map(row =>
    Array.from({length: width}, (_, index) => {
      const target = Object.values(row)[index]
      return classes.map(t => Boolean(target && profile.bases[t]?.includes(target)))
    })
  )
  return {...config, constants: config.public.length, ops, slots, types, domain, classes}
}

export const allowedPointer = (config, op, slot, types, index) =>
  Boolean(config.domain[op]?.[slot]?.[types[index]])

export function checkAction(config, call) {
  if (!call) return 0
  const op = config.ops.indexOf(call.type)
  if (op <= 0) throw Error('Action outside vsaLLM contract: ' + String(call.type))
  const optSlots = new Set(config.optional?.[call.type] ?? [])
  for (const key of config.slots[op]) {
    const val = call.args?.[key]
    if ((val === undefined || val === null || val === '') && !optSlots.has(key)) {
      throw Error('Missing required slot ' + call.type + '.' + key)
    }
  }
  return op
}

export function vsaTarget(config, enc, call) {
  const width = argumentWidth(config)
  const step = enc.features.length - 1
  const result = [step, 0, ...Array(width).fill(-1)]
  if (!call) return result
  const op = checkAction(config, call)
  result[1] = op
  const noneAt = enc.handles.indexOf('arg.none')
  const optSlots = new Set(config.optional?.[call.type] ?? [])
  const isSay = call.type === 'tool.dialog-say'
  const skipField = isSay && call.args?.move !== 'move.ask'
  const skipAbout = isSay && (!call.args?.kind || call.args.kind === 'kind.none' || !call.args?.about || call.args.about === 'arg.none')

  for (const [i, key] of config.slots[op].entries()) {
    if (isSay && key === 'kind' && !call.args?.kind) {
      const kNone = enc.handles.indexOf('kind.none')
      if (kNone >= 0 && allowedPointer(config, op, i, enc.types, kNone)) {
        result[2 + i] = kNone
        continue
      }
    }
    if ((skipField && key === 'field') || (skipAbout && key === 'about')) {
      if (noneAt >= 0 && allowedPointer(config, op, i, enc.types, noneAt)) {
        result[2 + i] = noneAt
        continue
      }
    }
    const id = call.args?.[key]
    if ((id === undefined || id === null || id === '' || id === 'arg.none') && optSlots.has(key)) {
      if (noneAt >= 0 && allowedPointer(config, op, i, enc.types, noneAt)) {
        result[2 + i] = noneAt
      }
      continue
    }
    const at = enc.handles.indexOf(id)
    if (at < 0 || at >= enc.handles.length - 1 || !allowedPointer(config, op, i, enc.types, at)) {
      throw Error('Unreachable vsaLLM pointer ' + call.type + '.' + key + '=' + String(id))
    }
    result[2 + i] = at
  }
  return result
}
