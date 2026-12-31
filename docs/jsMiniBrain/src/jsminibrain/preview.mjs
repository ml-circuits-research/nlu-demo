// Pure Typed Preview Interpreter for jsMiniBrain (`src/jsminibrain/preview.mjs`) — jsMiniBrain.md §3 & §4.
// Browser-safe ES module (zero `node:` imports, zero open-class word lists, zero `eval` / `new Function`).
//
// Demand-driven evaluator with inspectable call frames, lazy branch evaluation (`op.branch_if`,
// `op.logic_and`, `op.logic_or`), per-node intermediate observed values (`nodeValues` on top-level
// frame + call trace), explicit step & call-depth budgets, and deep input cloning (non-mutating).

import {JS_CONST_BY_ID, JS_OP_SPECS, findReturnNode, findUnfilledHoles} from './ir.mjs'

export function deepCloneValue(v) {
  if (v === null || v === undefined || typeof v !== 'object') return v
  if (Array.isArray(v)) return v.map(deepCloneValue)
  const out = {}
  for (const [k, val] of Object.entries(v)) out[k] = deepCloneValue(val)
  return out
}

export function deepEqualValues(a, b, {floatTol = 1e-7} = {}) {
  if (Object.is(a, b)) return true
  if (typeof a === 'bigint' && typeof b === 'number' && Number.isInteger(b)) return a === BigInt(b)
  if (typeof a === 'number' && typeof b === 'bigint' && Number.isInteger(a)) return BigInt(a) === b
  if (typeof a === 'number' && typeof b === 'number') {
    if (Number.isNaN(a) && Number.isNaN(b)) return true
    if (!Number.isFinite(a) || !Number.isFinite(b)) return false
    if (!Number.isInteger(a) || !Number.isInteger(b)) {
      return Math.abs(a - b) <= floatTol * Math.max(1, Math.abs(a), Math.abs(b))
    }
    return a === b
  }
  if (Array.isArray(a) && Array.isArray(b)) {
    if (a.length !== b.length) return false
    for (let i = 0; i < a.length; i++) {
      if (!deepEqualValues(a[i], b[i], {floatTol})) return false
    }
    return true
  }
  if (a && b && typeof a === 'object' && typeof b === 'object' && !Array.isArray(a) && !Array.isArray(b)) {
    const ka = Object.keys(a).sort()
    const kb = Object.keys(b).sort()
    if (ka.length !== kb.length) return false
    for (let i = 0; i < ka.length; i++) {
      if (ka[i] !== kb[i]) return false
      if (!deepEqualValues(a[ka[i]], b[kb[i]], {floatTol})) return false
    }
    return true
  }
  return false
}

export function compareTypedValues(a, b) {
  if ((typeof a === 'number' || typeof a === 'bigint') && (typeof b === 'number' || typeof b === 'bigint')) {
    const na = Number(a)
    const nb = Number(b)
    return na < nb ? -1 : na > nb ? 1 : 0
  }
  if (typeof a === 'string' && typeof b === 'string') {
    return a < b ? -1 : a > b ? 1 : 0
  }
  if (Array.isArray(a) && Array.isArray(b)) {
    const n = Math.min(a.length, b.length)
    for (let i = 0; i < n; i++) {
      const c = compareTypedValues(a[i], b[i])
      if (c !== 0) return c
    }
    return a.length - b.length
  }
  const sa = JSON.stringify(a) ?? ''
  const sb = JSON.stringify(b) ?? ''
  return sa < sb ? -1 : sa > sb ? 1 : 0
}

export function stableValueKey(v) {
  if (v === null) return 'null'
  if (typeof v === 'bigint') return `bi:${v.toString()}`
  if (typeof v !== 'object') return `${typeof v}:${String(v)}`
  if (Array.isArray(v)) return `[${v.map(stableValueKey).join(',')}]`
  const keys = Object.keys(v).sort()
  return `{${keys.map(k => `${JSON.stringify(k)}:${stableValueKey(v[k])}`).join(',')}}`
}

function exceedsValueTreeBudget(rootVal, maxNodes = 40000, maxDepth = 32) {
  let count = 0
  function walk(v, d) {
    if (v === null || v === undefined || typeof v !== 'object') return false
    if (d > maxDepth) return true
    if (++count > maxNodes) return true
    if (Array.isArray(v)) {
      for (let i = 0; i < v.length; i++) {
        if (walk(v[i], d + 1)) return true
      }
      return false
    }
    for (const val of Object.values(v)) {
      if (walk(val, d + 1)) return true
    }
    return false
  }
  return walk(rootVal, 0)
}

export function formatPreviewValue(v) {
  if (typeof v === 'bigint') return `${v.toString()}n`
  if (v && typeof v === 'object' && v.__fnRef) return `<fn @${v.__fnRef}>`
  if (exceedsValueTreeBudget(v, 40000, 32)) {
    return '<oversized_nested_structure>'.repeat(3000)
  }
  try {
    return JSON.stringify(v)
  } catch {
    return String(v)
  }
}

export function classifyRuntimeType(v) {
  if (v === null || v === undefined) return 'type.null'
  if (typeof v === 'bigint') return 'type.int'
  if (typeof v === 'boolean') return 'type.bool'
  if (typeof v === 'number') return Number.isInteger(v) ? 'type.int' : 'type.num'
  if (typeof v === 'string') return 'type.str'
  if (Array.isArray(v)) return 'type.list'
  if (v && typeof v === 'object' && v.__fnRef) return 'type.fn'
  if (typeof v === 'object') return 'type.record'
  return 'type.any'
}

function gcdInt(a, b) {
  let x = Math.abs(Math.trunc(Number(a)))
  let y = Math.abs(Math.trunc(Number(b)))
  while (y !== 0) {
    const t = x % y
    x = y
    y = t
  }
  return x
}

export function previewProgramOnInput(
  prog,
  inputArgs,
  {
    entryFnId = 'fn.1',
    maxSteps = 100000,
    maxCallDepth = 512,
    maxCollectionLen = 25000
  } = {}
) {
  const holes = findUnfilledHoles(prog)
  if (holes.length > 0) {
    return {
      status: 'incomplete_holes',
      holes,
      output: undefined,
      stepsUsed: 0,
      topNodeValues: {},
      callFrames: []
    }
  }

  const fnById = new Map((prog.functions ?? []).map(f => [f.id, f]))
  if (!fnById.has(entryFnId)) {
    return {
      status: 'missing_entry_fn',
      holes: [],
      output: undefined,
      stepsUsed: 0,
      topNodeValues: {},
      callFrames: []
    }
  }

  const paramsByFn = new Map()
  for (const p of prog.params ?? []) {
    if (!paramsByFn.has(p.fnId)) paramsByFn.set(p.fnId, [])
    paramsByFn.get(p.fnId).push(p)
  }
  for (const list of paramsByFn.values()) list.sort((a, b) => a.index - b.index)

  const nodeById = new Map()
  for (const n of prog.nodes ?? []) {
    if (!n.deleted) nodeById.set(n.id, n)
  }

  let stepsUsed = 0
  const callFrames = []
  let topFrameRecord = null

  const bumpStep = (cost = 1) => {
    stepsUsed += cost
    if (stepsUsed > maxSteps) {
      const err = new Error(`step_budget_exceeded:${maxSteps}`)
      err.code = 'step_budget_exceeded'
      throw err
    }
  }

  function invokeFn(fnId, rawArgs, depth, parentResolve = null) {
    bumpStep(1)
    if (depth > maxCallDepth) {
      const err = new Error(`call_depth_exceeded:${maxCallDepth}`)
      err.code = 'call_depth_exceeded'
      throw err
    }
    const fn = fnById.get(fnId)
    if (!fn) {
      const err = new Error(`unknown_fn:${fnId}`)
      err.code = 'unknown_fn'
      throw err
    }
    const retNode = findReturnNode(prog, fnId)
    if (!retNode) {
      const err = new Error(`missing_return:${fnId}`)
      err.code = 'missing_return'
      throw err
    }

    const fnParams = paramsByFn.get(fnId) ?? []
    const paramEnv = new Map()
    for (let i = 0; i < fnParams.length; i++) {
      paramEnv.set(fnParams[i].id, i < rawArgs.length ? rawArgs[i] : undefined)
    }

    const memo = new Map()
    const inProgress = new Set()
    const recordFrame = callFrames.length < 32 || (depth === 0 && !topFrameRecord)
    const safeClone = val => {
      if (exceedsValueTreeBudget(val, 40000, 32)) {
        const err = new Error('nested_value_budget_exceeded')
        err.code = 'step_budget_exceeded'
        throw err
      }
      return deepCloneValue(val)
    }
    const frameNodeValues = {}
    const frameRec = recordFrame
      ? {
          fnId,
          depth,
          args: rawArgs.map(safeClone),
          nodeValues: frameNodeValues
        }
      : null
    if (frameRec && callFrames.length < 32) callFrames.push(frameRec)
    if (depth === 0 && !topFrameRecord && frameRec) topFrameRecord = frameRec

    const resolveOuter = parentResolve

    const resolveRef = handle => {
      if (!handle || handle === 'arg.none') return undefined
      if (JS_CONST_BY_ID.has(handle)) {
        return deepCloneValue(JS_CONST_BY_ID.get(handle).value)
      }
      if (prog.literals?.[handle]) {
        return deepCloneValue(prog.literals[handle].value)
      }
      if (paramEnv.has(handle)) {
        return paramEnv.get(handle)
      }
      if (fnById.has(handle)) {
        const entryId = prog.functions?.[0]?.id
        const closure =
          fnId === entryId ? resolveRef : resolveOuter
        return {__fnRef: handle, __closure: closure}
      }
      if (nodeById.has(handle)) {
        const targetNode = nodeById.get(handle)
        if (targetNode.fnId === fnId) {
          return evalNode(handle)
        }
        if (resolveOuter) {
          return resolveOuter(handle)
        }
      }
      if (resolveOuter) {
        return resolveOuter(handle)
      }
      const err = new Error(`dangling_ref:${handle}`)
      err.code = 'dangling_ref'
      throw err
    }

    const callFnRef = (fnVal, argsList) => {
      const targetId = typeof fnVal === 'string' ? fnVal : fnVal?.__fnRef
      if (!targetId || !fnById.has(targetId)) {
        const err = new Error(`expected_fn_handle:${String(targetId)}`)
        err.code = 'type_error'
        throw err
      }
      const entryId = prog.functions?.[0]?.id
      const closure =
        targetId === entryId
          ? null
          : fnVal?.__closure ?? (fnId === entryId ? resolveRef : resolveOuter)
      return invokeFn(targetId, argsList, depth + 1, closure)
    }

    function evalNode(nodeId) {
      if (memo.has(nodeId)) return memo.get(nodeId)
      if (inProgress.has(nodeId)) {
        const err = new Error(`value_cycle:${nodeId}`)
        err.code = 'value_cycle'
        throw err
      }
      const node = nodeById.get(nodeId)
      if (!node || node.fnId !== fnId) {
        const err = new Error(`out_of_scope_node:${nodeId}`)
        err.code = 'scope_error'
        throw err
      }
      inProgress.add(nodeId)
      bumpStep(1)

      let result
      try {
        if (node.isNative && node.requiresNative !== false) {
          const err = new Error(`requires_native_execution:${nodeId}`)
          err.code = 'requires_native_execution'
          err.nodeId = nodeId
          throw err
        }
        const {op, args} = node
        // Lazy control-flow operators evaluate ONLY their taken branch!
        if (op === 'op.branch_if') {
          const cond = Boolean(resolveRef(args.a))
          result = cond ? resolveRef(args.b) : resolveRef(args.c)
        } else if (op === 'op.logic_and') {
          const left = Boolean(resolveRef(args.a))
          result = left ? Boolean(resolveRef(args.b)) : false
        } else if (op === 'op.logic_or') {
          const left = Boolean(resolveRef(args.a))
          result = left ? true : Boolean(resolveRef(args.b))
        } else {
          const a = args.a !== 'arg.none' ? resolveRef(args.a) : undefined
          const b = args.b !== 'arg.none' ? resolveRef(args.b) : undefined
          const c = args.c !== 'arg.none' ? resolveRef(args.c) : undefined
          result = evalEagerOp(op, a, b, c, args, callFnRef, bumpStep, maxCollectionLen)
        }
      } catch (err) {
        if (!err.nodeId) err.nodeId = nodeId
        throw err
      } finally {
        inProgress.delete(nodeId)
      }

      if (exceedsValueTreeBudget(result, 40000, 32)) {
        const err = new Error('nested_value_budget_exceeded')
        err.code = 'step_budget_exceeded'
        throw err
      }
      memo.set(nodeId, result)
      if (frameRec) frameNodeValues[nodeId] = deepCloneValue(result)
      return result
    }

    const out = evalNode(retNode.id)
    if (frameRec) frameRec.returnValue = deepCloneValue(out)
    return out
  }

  try {
    const clonedInputs = (Array.isArray(inputArgs) ? inputArgs : [inputArgs]).map(deepCloneValue)
    const output = invokeFn(entryFnId, clonedInputs, 0)
    return {
      status: 'ok',
      holes: [],
      output,
      stepsUsed,
      topNodeValues: topFrameRecord?.nodeValues ?? {},
      callFrames
    }
  } catch (err) {
    if (err.code === 'requires_native_execution') {
      return {
        status: 'requires_native_execution',
        errorCode: 'requires_native_execution',
        errorMessage: err.message,
        failedNodeId: err.nodeId ?? null,
        holes: [],
        output: undefined,
        stepsUsed,
        topNodeValues: topFrameRecord?.nodeValues ?? {},
        callFrames
      }
    }
    const isStackOverflow = err instanceof RangeError && /call stack/i.test(String(err.message ?? ''))
    const isInterrupted = isStackOverflow || err.code === 'step_budget_exceeded' || err.code === 'call_depth_exceeded'
    return {
      status: isInterrupted ? 'interrupted' : 'runtime_error',
      errorCode: isStackOverflow ? 'call_depth_exceeded' : err.code || 'runtime_error',
      errorMessage: err.message || String(err),
      failedNodeId: err.nodeId ?? null,
      holes: [],
      output: undefined,
      stepsUsed,
      topNodeValues: topFrameRecord?.nodeValues ?? {},
      callFrames
    }
  }
}

function asArray(v, opName) {
  if (Array.isArray(v)) return v
  if (typeof v === 'string') return [...v]
  const err = new Error(`${opName}_expected_list_got_${typeof v}`)
  err.code = 'type_error'
  throw err
}

function evalEagerOp(op, a, b, c, rawArgs, callFnRef, bumpStep, maxCollectionLen) {
  switch (op) {
    case 'op.lit':
    case 'op.return':
      return a

    case 'op.list_make': {
      const out = []
      if (rawArgs.a !== 'arg.none') out.push(a)
      if (rawArgs.b !== 'arg.none') out.push(b)
      if (rawArgs.c !== 'arg.none') out.push(c)
      return out
    }
    case 'op.record_empty':
      return {}
    case 'op.record_set': {
      const base = a && typeof a === 'object' && !Array.isArray(a) ? a : {}
      return {...base, [String(b)]: c}
    }

    // 1. Select
    case 'op.select_len': {
      if (Array.isArray(a) || typeof a === 'string') return a.length
      if (a && typeof a === 'object') return Object.keys(a).length
      return 0
    }
    case 'op.select_at': {
      const fallback = rawArgs.c !== 'arg.none' ? c : null
      if (!Array.isArray(a) && typeof a !== 'string') return fallback
      const idx = Math.trunc(Number(b))
      const realIdx = idx < 0 ? a.length + idx : idx
      return realIdx >= 0 && realIdx < a.length ? a[realIdx] : fallback
    }
    case 'op.select_rank': {
      const fallback = rawArgs.c !== 'arg.none' ? c : null
      if (!Array.isArray(a)) return fallback
      const rank = Math.trunc(Number(b))
      return rank >= 1 && rank <= a.length ? a[rank - 1] : fallback
    }
    case 'op.select_first': {
      const fallback = rawArgs.b !== 'arg.none' ? b : null
      if (!Array.isArray(a) && typeof a !== 'string') return fallback
      return a.length > 0 ? a[0] : fallback
    }
    case 'op.select_last': {
      const fallback = rawArgs.b !== 'arg.none' ? b : null
      if (!Array.isArray(a) && typeof a !== 'string') return fallback
      return a.length > 0 ? a[a.length - 1] : fallback
    }
    case 'op.select_slice': {
      if (!Array.isArray(a) && typeof a !== 'string') return []
      const start = Math.trunc(Number(b))
      return rawArgs.c !== 'arg.none' ? a.slice(start, Math.trunc(Number(c))) : a.slice(start)
    }
    case 'op.select_step': {
      const isStr = typeof a === 'string'
      const seq = asArray(a, op)
      const step = Math.trunc(Number(b))
      if (step === 0) throw Object.assign(new Error('slice_step_zero'), {code: 'domain_error'})
      const out = []
      if (step > 0) {
        for (let i = 0; i < seq.length; i += step) out.push(seq[i])
      } else {
        for (let i = seq.length - 1; i >= 0; i += step) out.push(seq[i])
      }
      return isStr ? out.join('') : out
    }
    case 'op.select_field': {
      const fallback = rawArgs.c !== 'arg.none' ? c : null
      if (!a || typeof a !== 'object') return fallback
      const k = String(b)
      return Object.hasOwn(a, k) && a[k] !== undefined ? a[k] : fallback
    }
    case 'op.regex_match_all': {
      const s = String(a ?? '')
      if (s.length > 16384) throw Object.assign(new Error('regex_input_too_long'), {code: 'step_budget_exceeded'})
      const flagsRaw = rawArgs.c !== 'arg.none' && c !== undefined ? String(c) : ''
      const cleanFlags = flagsRaw.replace(/[^gimsuy]/g, '')
      const flags = cleanFlags.includes('g') ? cleanFlags : `${cleanFlags}g`
      let re
      try {
        re = new RegExp(String(b ?? ''), flags)
      } catch (e) {
        throw Object.assign(new Error(`invalid_regex:${e.message}`), {code: 'domain_error'})
      }
      const out = []
      let m
      while ((m = re.exec(s)) !== null) {
        bumpStep(1)
        if (out.length >= maxCollectionLen) {
          throw Object.assign(new Error('collection_budget_exceeded'), {code: 'step_budget_exceeded'})
        }
        out.push(m.length === 2 ? m[1] : m.length > 2 ? Array.from(m.slice(1)) : m[0])
        if (m[0].length === 0) re.lastIndex++
      }
      return out
    }

    // 2. Transform
    case 'op.transform_map': {
      const list = asArray(a, op)
      return list.map((item, idx) => {
        bumpStep(1)
        return callFnRef(b, [item, idx])
      })
    }
    case 'op.transform_flat': {
      const list = asArray(a, op)
      if (rawArgs.b !== 'arg.none') {
        return list.flatMap((item, idx) => {
          bumpStep(1)
          return callFnRef(b, [item, idx])
        })
      }
      return list.flat(1)
    }
    case 'op.list_reverse':
      return [...asArray(a, op)].reverse()
    case 'op.list_set': {
      const arr = [...asArray(a, op)]
      const idx = Math.trunc(Number(b))
      const realIdx = idx < 0 ? arr.length + idx : idx
      if (realIdx >= 0 && realIdx < arr.length) {
        arr[realIdx] = deepCloneValue(c)
      }
      return arr
    }
    case 'op.str_reverse':
      return [...String(a ?? '')].reverse().join('')
    case 'op.str_lower':
      return String(a ?? '').toLowerCase()
    case 'op.str_upper':
      return String(a ?? '').toUpperCase()
    case 'op.str_trim':
      return String(a ?? '').trim()
    case 'op.str_split': {
      const s = String(a ?? '')
      if (rawArgs.b === 'arg.none' || b === undefined || b === null) {
        const trimmed = s.trim()
        return trimmed ? trimmed.split(/\s+/) : []
      }
      return s.split(String(b))
    }
    case 'op.str_chars':
      return [...String(a ?? '')]
    case 'op.str_join': {
      const sep = rawArgs.b !== 'arg.none' && b !== undefined ? String(b) : ''
      return asArray(a, op).map(x => String(x ?? '')).join(sep)
    }
    case 'op.str_replace':
      return String(a ?? '').replaceAll(String(b ?? ''), String(c ?? ''))
    case 'op.regex_replace': {
      const s = String(a ?? '')
      if (s.length > 16384) throw Object.assign(new Error('regex_input_too_long'), {code: 'step_budget_exceeded'})
      let re
      try {
        re = new RegExp(String(b ?? ''), 'g')
      } catch (e) {
        throw Object.assign(new Error(`invalid_regex:${e.message}`), {code: 'domain_error'})
      }
      return s.replace(re, String(c ?? ''))
    }
    case 'op.char_code': {
      const s = String(a ?? '')
      return s.length > 0 ? s.codePointAt(0) : -1
    }
    case 'op.from_char_code':
      return String.fromCodePoint(Math.trunc(Number(a)))
    case 'op.to_str': {
      if (rawArgs.b !== 'arg.none' && b !== undefined && (typeof a === 'number' || typeof a === 'bigint')) {
        return Math.trunc(Number(a)).toString(Math.trunc(Number(b)))
      }
      return String(a ?? '')
    }
    case 'op.to_num':
      return Number(a)
    case 'op.to_int': {
      if (rawArgs.b !== 'arg.none' && b !== undefined) {
        return Number.parseInt(String(a), Math.trunc(Number(b)))
      }
      return typeof a === 'string' ? Number.parseInt(a, 10) : Math.trunc(Number(a))
    }
    case 'op.to_bigint':
      return BigInt(a)

    // 3. Filter
    case 'op.filter_keep': {
      const list = asArray(a, op)
      return list.filter((item, idx) => {
        bumpStep(1)
        return Boolean(callFnRef(b, [item, idx]))
      })
    }
    case 'op.filter_reject': {
      const list = asArray(a, op)
      return list.filter((item, idx) => {
        bumpStep(1)
        return !callFnRef(b, [item, idx])
      })
    }

    // 4. Aggregate
    case 'op.agg_count': {
      const list = asArray(a, op)
      if (rawArgs.b === 'arg.none') return list.length
      let cnt = 0
      for (let i = 0; i < list.length; i++) {
        bumpStep(1)
        if (callFnRef(b, [list[i], i])) cnt++
      }
      return cnt
    }
    case 'op.agg_sum': {
      const list = asArray(a, op)
      const emptyVal = rawArgs.c !== 'arg.none' ? c : 0
      if (list.length === 0) return emptyVal
      let total = 0
      for (let i = 0; i < list.length; i++) {
        bumpStep(1)
        const v = rawArgs.b !== 'arg.none' ? callFnRef(b, [list[i], i]) : list[i]
        total += Number(v)
      }
      return total
    }
    case 'op.agg_product': {
      const list = asArray(a, op)
      const emptyVal = rawArgs.c !== 'arg.none' ? c : 1
      if (list.length === 0) return emptyVal
      let prod = 1
      for (let i = 0; i < list.length; i++) {
        bumpStep(1)
        const v = rawArgs.b !== 'arg.none' ? callFnRef(b, [list[i], i]) : list[i]
        prod *= Number(v)
      }
      return prod
    }
    case 'op.agg_avg': {
      const list = asArray(a, op)
      const emptyVal = rawArgs.b !== 'arg.none' ? b : null
      if (list.length === 0) return emptyVal
      let total = 0
      for (const item of list) total += Number(item)
      return total / list.length
    }
    case 'op.agg_min':
    case 'op.agg_max': {
      const list = asArray(a, op)
      const emptyVal = rawArgs.c !== 'arg.none' ? c : null
      if (list.length === 0) return emptyVal
      const wantMax = op === 'op.agg_max'
      let bestItem = list[0]
      let bestKey = rawArgs.b !== 'arg.none' ? callFnRef(b, [list[0], 0]) : list[0]
      for (let i = 1; i < list.length; i++) {
        bumpStep(1)
        const k = rawArgs.b !== 'arg.none' ? callFnRef(b, [list[i], i]) : list[i]
        const cmp = compareTypedValues(k, bestKey)
        if ((wantMax && cmp > 0) || (!wantMax && cmp < 0)) {
          bestKey = k
          bestItem = list[i]
        }
      }
      return bestItem
    }
    case 'op.agg_every': {
      const list = asArray(a, op)
      for (let i = 0; i < list.length; i++) {
        bumpStep(1)
        if (!callFnRef(b, [list[i], i])) return false
      }
      return true
    }
    case 'op.agg_some': {
      const list = asArray(a, op)
      for (let i = 0; i < list.length; i++) {
        bumpStep(1)
        if (callFnRef(b, [list[i], i])) return true
      }
      return false
    }
    case 'op.agg_find': {
      const list = asArray(a, op)
      const fallback = rawArgs.c !== 'arg.none' ? c : null
      for (let i = 0; i < list.length; i++) {
        bumpStep(1)
        if (callFnRef(b, [list[i], i])) return list[i]
      }
      return fallback
    }
    case 'op.agg_find_index': {
      const list = asArray(a, op)
      for (let i = 0; i < list.length; i++) {
        bumpStep(1)
        if (callFnRef(b, [list[i], i])) return i
      }
      return -1
    }

    // 5. Group
    case 'op.group_unique': {
      const list = asArray(a, op)
      const seen = new Set()
      const out = []
      for (let i = 0; i < list.length; i++) {
        bumpStep(1)
        const kVal = rawArgs.b !== 'arg.none' ? callFnRef(b, [list[i], i]) : list[i]
        const key = stableValueKey(kVal)
        if (!seen.has(key)) {
          seen.add(key)
          out.push(list[i])
        }
      }
      return out
    }
    case 'op.group_freq': {
      const list = asArray(a, op)
      const counts = {}
      for (let i = 0; i < list.length; i++) {
        bumpStep(1)
        const kVal = rawArgs.b !== 'arg.none' ? callFnRef(b, [list[i], i]) : list[i]
        const k = String(kVal)
        counts[k] = (counts[k] ?? 0) + 1
      }
      return counts
    }
    case 'op.group_by': {
      const list = asArray(a, op)
      const groups = {}
      for (let i = 0; i < list.length; i++) {
        bumpStep(1)
        const k = String(callFnRef(b, [list[i], i]))
        if (!Object.hasOwn(groups, k)) groups[k] = []
        groups[k].push(list[i])
      }
      return groups
    }
    case 'op.record_keys':
      return a && typeof a === 'object' ? Object.keys(a) : []
    case 'op.record_values':
      return a && typeof a === 'object' ? Object.values(a) : []
    case 'op.record_entries':
      return a && typeof a === 'object' ? Object.entries(a) : []

    // 6. Order
    case 'op.order_asc':
    case 'op.order_desc': {
      const list = [...asArray(a, op)]
      const dir = op === 'op.order_desc' ? -1 : 1
      const keyed = list.map((item, idx) => {
        bumpStep(1)
        return {
          item,
          idx,
          key: rawArgs.b !== 'arg.none' ? callFnRef(b, [item, idx]) : item
        }
      })
      keyed.sort((x, y) => {
        const cmp = compareTypedValues(x.key, y.key) * dir
        return cmp !== 0 ? cmp : x.idx - y.idx
      })
      return keyed.map(x => x.item)
    }

    // 7. Combine
    case 'op.combine_concat': {
      if (typeof a === 'string' || typeof b === 'string') {
        const sa = String(a ?? '')
        const sb = String(b ?? '')
        if (sa.length + sb.length > 262144) {
          throw Object.assign(new Error('collection_budget_exceeded'), {code: 'step_budget_exceeded'})
        }
        return sa + sb
      }
      const la = asArray(a, op)
      const lb = asArray(b, op)
      if (la.length + lb.length > maxCollectionLen) {
        throw Object.assign(new Error('collection_budget_exceeded'), {code: 'step_budget_exceeded'})
      }
      return [...la, ...lb]
    }
    case 'op.combine_append': {
      const la = asArray(a, op)
      if (la.length + 1 > maxCollectionLen) {
        throw Object.assign(new Error('collection_budget_exceeded'), {code: 'step_budget_exceeded'})
      }
      return [...la, b]
    }
    case 'op.combine_prepend': {
      const lb = asArray(b, op)
      if (lb.length + 1 > maxCollectionLen) {
        throw Object.assign(new Error('collection_budget_exceeded'), {code: 'step_budget_exceeded'})
      }
      return [a, ...lb]
    }
    case 'op.combine_repeat': {
      const times = Math.max(0, Math.trunc(Number(b)))
      if (times > maxCollectionLen) throw Object.assign(new Error('collection_budget_exceeded'), {code: 'step_budget_exceeded'})
      if (typeof a === 'string') {
        if (a.length * times > 262144) {
          throw Object.assign(new Error('collection_budget_exceeded'), {code: 'step_budget_exceeded'})
        }
        return a.repeat(times)
      }
      const base = asArray(a, op)
      if (base.length * times > maxCollectionLen) {
        throw Object.assign(new Error('collection_budget_exceeded'), {code: 'step_budget_exceeded'})
      }
      const out = []
      for (let i = 0; i < times; i++) out.push(...deepCloneValue(base))
      return out
    }
    case 'op.combine_zip': {
      const l1 = asArray(a, op)
      const l2 = asArray(b, op)
      const n = Math.min(l1.length, l2.length)
      const out = []
      for (let i = 0; i < n; i++) {
        bumpStep(1)
        out.push(rawArgs.c !== 'arg.none' ? callFnRef(c, [l1[i], l2[i], i]) : [l1[i], l2[i]])
      }
      return out
    }
    case 'op.combine_intersect': {
      const l1 = asArray(a, op)
      const l2Keys = new Set(asArray(b, op).map(stableValueKey))
      const seen = new Set()
      const out = []
      for (const item of l1) {
        const k = stableValueKey(item)
        if (l2Keys.has(k) && !seen.has(k)) {
          seen.add(k)
          out.push(item)
        }
      }
      return out
    }
    case 'op.combine_union': {
      const seen = new Set()
      const out = []
      for (const item of [...asArray(a, op), ...asArray(b, op)]) {
        const k = stableValueKey(item)
        if (!seen.has(k)) {
          seen.add(k)
          out.push(item)
        }
      }
      return out
    }
    case 'op.combine_diff': {
      const l1 = asArray(a, op)
      const l2Keys = new Set(asArray(b, op).map(stableValueKey))
      return l1.filter(item => !l2Keys.has(stableValueKey(item)))
    }
    case 'op.combine_contains': {
      if (typeof a === 'string') return a.includes(String(b ?? ''))
      if (Array.isArray(a)) return a.some(item => deepEqualValues(item, b))
      if (a && typeof a === 'object') return Object.hasOwn(a, String(b))
      return false
    }
    case 'op.combine_index_of': {
      if (typeof a === 'string') return a.indexOf(String(b ?? ''))
      if (Array.isArray(a)) return a.findIndex(item => deepEqualValues(item, b))
      return -1
    }
    case 'op.combine_count_val': {
      if (typeof a === 'string') {
        const needle = String(b ?? '')
        if (!needle) return 0
        let cnt = 0
        let pos = 0
        while ((pos = a.indexOf(needle, pos)) !== -1) {
          cnt++
          pos += needle.length
        }
        return cnt
      }
      const list = asArray(a, op)
      let cnt = 0
      for (const item of list) if (deepEqualValues(item, b)) cnt++
      return cnt
    }

    // 8. Compute
    case 'op.arith_add':
      return typeof a === 'bigint' || typeof b === 'bigint' ? BigInt(a) + BigInt(b) : Number(a) + Number(b)
    case 'op.arith_sub':
      return typeof a === 'bigint' || typeof b === 'bigint' ? BigInt(a) - BigInt(b) : Number(a) - Number(b)
    case 'op.arith_mul':
      return typeof a === 'bigint' || typeof b === 'bigint' ? BigInt(a) * BigInt(b) : Number(a) * Number(b)
    case 'op.arith_div':
      return Number(a) / Number(b)
    case 'op.arith_idiv': {
      if (typeof a === 'bigint' || typeof b === 'bigint') return BigInt(a) / BigInt(b)
      return Math.floor(Number(a) / Number(b))
    }
    case 'op.arith_mod': {
      if (typeof a === 'bigint' || typeof b === 'bigint') {
        const ba = BigInt(a)
        const bb = BigInt(b)
        return ((ba % bb) + bb) % bb
      }
      const na = Number(a)
      const nb = Number(b)
      return ((na % nb) + nb) % nb
    }
    case 'op.arith_rem':
      return typeof a === 'bigint' || typeof b === 'bigint' ? BigInt(a) % BigInt(b) : Number(a) % Number(b)
    case 'op.arith_pow':
      return typeof a === 'bigint' || typeof b === 'bigint' ? BigInt(a) ** BigInt(b) : Number(a) ** Number(b)
    case 'op.arith_neg':
      return typeof a === 'bigint' ? -a : -Number(a)
    case 'op.arith_abs':
      return typeof a === 'bigint' ? (a < 0n ? -a : a) : Math.abs(Number(a))

    case 'op.math_floor':
      return Math.floor(Number(a))
    case 'op.math_ceil':
      return Math.ceil(Number(a))
    case 'op.math_round':
      return Math.round(Number(a))
    case 'op.math_trunc':
      return Math.trunc(Number(a))
    case 'op.math_sqrt':
      return Math.sqrt(Number(a))
    case 'op.math_min2':
      return Math.min(Number(a), Number(b))
    case 'op.math_max2':
      return Math.max(Number(a), Number(b))
    case 'op.math_gcd':
      return gcdInt(a, b)
    case 'op.math_lcm': {
      const x = Math.abs(Math.trunc(Number(a)))
      const y = Math.abs(Math.trunc(Number(b)))
      return x === 0 || y === 0 ? 0 : (x / gcdInt(x, y)) * y
    }
    case 'op.math_sin':
      return Math.sin(Number(a))
    case 'op.math_cos':
      return Math.cos(Number(a))
    case 'op.math_tan':
      return Math.tan(Number(a))
    case 'op.math_asin':
      return Math.asin(Number(a))
    case 'op.math_acos':
      return Math.acos(Number(a))
    case 'op.math_atan2':
      return Math.atan2(Number(a), Number(b))
    case 'op.math_hypot':
      return Math.hypot(Number(a), Number(b))
    case 'op.math_log':
      return Math.log(Number(a))
    case 'op.math_log2':
      return Math.log2(Number(a))
    case 'op.math_log10':
      return Math.log10(Number(a))
    case 'op.math_exp':
      return Math.exp(Number(a))
    case 'op.math_sign':
      return Math.sign(Number(a))

    case 'op.bit_and':
      return Math.trunc(Number(a)) & Math.trunc(Number(b))
    case 'op.bit_or':
      return Math.trunc(Number(a)) | Math.trunc(Number(b))
    case 'op.bit_xor':
      return Math.trunc(Number(a)) ^ Math.trunc(Number(b))
    case 'op.bit_not':
      return ~Math.trunc(Number(a))
    case 'op.bit_shl':
      return Math.trunc(Number(a)) << Math.trunc(Number(b))
    case 'op.bit_shr':
      return Math.trunc(Number(a)) >> Math.trunc(Number(b))
    case 'op.bit_ushr':
      return Math.trunc(Number(a)) >>> Math.trunc(Number(b))
    case 'op.bit_popcount': {
      let v = Math.abs(Math.trunc(Number(a)))
      let cnt = 0
      while (v > 0) {
        cnt += v & 1
        v = Math.floor(v / 2)
      }
      return cnt
    }

    case 'op.cmp_eq':
      return deepEqualValues(a, b)
    case 'op.cmp_neq':
      return !deepEqualValues(a, b)
    case 'op.cmp_lt':
      return compareTypedValues(a, b) < 0
    case 'op.cmp_lte':
      return compareTypedValues(a, b) <= 0
    case 'op.cmp_gt':
      return compareTypedValues(a, b) > 0
    case 'op.cmp_gte':
      return compareTypedValues(a, b) >= 0
    case 'op.logic_not':
      return !a

    case 'op.type_is_int':
      return typeof a === 'bigint' || (typeof a === 'number' && Number.isInteger(a))
    case 'op.type_is_num':
      return typeof a === 'number' && Number.isFinite(a)
    case 'op.type_is_str':
      return typeof a === 'string'
    case 'op.type_is_bool':
      return typeof a === 'boolean'
    case 'op.type_is_list':
      return Array.isArray(a)
    case 'op.type_is_record':
      return Boolean(a && typeof a === 'object' && !Array.isArray(a) && !a.__fnRef)
    case 'op.type_is_null':
      return a === null || a === undefined

    case 'op.str_starts_with':
      return String(a ?? '').startsWith(String(b ?? ''))
    case 'op.str_ends_with':
      return String(a ?? '').endsWith(String(b ?? ''))
    case 'op.str_is_digit':
      return /^\d+$/.test(String(a ?? ''))
    case 'op.str_is_alpha':
      return /^[A-Za-z]+$/.test(String(a ?? ''))
    case 'op.str_is_alnum':
      return /^[A-Za-z0-9]+$/.test(String(a ?? ''))
    case 'op.str_is_space':
      return /^\s+$/.test(String(a ?? ''))
    case 'op.str_is_upper': {
      const s = String(a ?? '')
      return s.length > 0 && /[A-Z]/.test(s) && s === s.toUpperCase()
    }
    case 'op.str_is_lower': {
      const s = String(a ?? '')
      return s.length > 0 && /[a-z]/.test(s) && s === s.toLowerCase()
    }
    case 'op.regex_test': {
      const s = String(a ?? '')
      if (s.length > 16384) throw Object.assign(new Error('regex_input_too_long'), {code: 'step_budget_exceeded'})
      const flags = rawArgs.c !== 'arg.none' && c !== undefined ? String(c).replace(/[^gimsuy]/g, '') : ''
      let re
      try {
        re = new RegExp(String(b ?? ''), flags)
      } catch (e) {
        throw Object.assign(new Error(`invalid_regex:${e.message}`), {code: 'domain_error'})
      }
      return re.test(s)
    }

    case 'op.call': {
      const callArgs = []
      if (rawArgs.b !== 'arg.none') callArgs.push(b)
      if (rawArgs.c !== 'arg.none') callArgs.push(c)
      return callFnRef(a, callArgs)
    }
    case 'op.call_args':
      return callFnRef(a, asArray(b, op))

    // 10. Iterate
    case 'op.iter_range': {
      let start = 0
      let stop = 0
      let step = 1
      if (rawArgs.b === 'arg.none') {
        stop = Math.trunc(Number(a))
      } else {
        start = Math.trunc(Number(a))
        stop = Math.trunc(Number(b))
        if (rawArgs.c !== 'arg.none') step = Math.trunc(Number(c))
      }
      if (step === 0) throw Object.assign(new Error('range_step_zero'), {code: 'domain_error'})
      const out = []
      if (step > 0) {
        for (let i = start; i < stop; i += step) {
          bumpStep(1)
          if (out.length >= maxCollectionLen) {
            throw Object.assign(new Error('collection_budget_exceeded'), {code: 'step_budget_exceeded'})
          }
          out.push(i)
        }
      } else {
        for (let i = start; i > stop; i += step) {
          bumpStep(1)
          if (out.length >= maxCollectionLen) {
            throw Object.assign(new Error('collection_budget_exceeded'), {code: 'step_budget_exceeded'})
          }
          out.push(i)
        }
      }
      return out
    }
    case 'op.iter_fold': {
      const list = asArray(a, op)
      let acc = deepCloneValue(c)
      for (let i = 0; i < list.length; i++) {
        bumpStep(1)
        acc = callFnRef(b, [acc, list[i], i])
      }
      return acc
    }
    case 'op.iter_while': {
      let state = deepCloneValue(a)
      while (callFnRef(b, [state])) {
        bumpStep(1)
        state = callFnRef(c, [state])
      }
      return state
    }

    default: {
      if (!JS_OP_SPECS[op]) {
        const err = new Error(`unimplemented_op:${op}`)
        err.code = 'feature_not_implemented'
        throw err
      }
      throw new Error(`unhandled_op:${op}`)
    }
  }
}
