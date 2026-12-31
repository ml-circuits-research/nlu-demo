// Clean, Human-Readable, Standalone-Runnable JavaScript Exporter (`src/jsminibrain/exporter.mjs`) — jsMiniBrain.md §1, §3, §4 (Point C).
// Browser-safe ES module (zero `node:` imports, zero open-class word lists).
//
// Translates the typed SOPLang program graph (`sessionState.program`) into clean, idiomatic JavaScript
// written like a human engineer (`{ readable: true, instrumented: false }` by default):
//   - ZERO `_m` memo tables, ZERO `_h___n1` thunk wrappers, ZERO double-underscore mangled variable names!
//   - Precedence-aware expression printing: inlines single-use pure subexpressions with minimal parentheses
//     and binds multi-use or complex nodes to meaningful role-derived `const` variable names.
//   - Real `if (...) { ... } else { ... }` blocks for `op.branch_if` (evaluating branch-exclusive subgraphs
//     strictly inside the taken arm — 100% lazy branch semantics without thunks!).
//   - Real `for` and `while` loops for `op.iter_fold` / `op.iter_while` and inline arrow callbacks `(item => ...)`
//     for single-use non-recursive helper functions, plus lexically nested helper `function` declarations inside
//     the entry function so outer parameter & local captures work natively!
//   - Optional `{ instrumented: true }` step-budget mode injecting `__tick()` at every function entry, loop body,
//     and higher-order callback while preserving 100.00% input/output equivalence with `preview.mjs` and readable JS.

import {JS_CONST_BY_ID, findReturnNode, findUnfilledHoles} from './ir.mjs'

const PREC = Object.freeze({
  COMMA: 1,
  ASSIGN: 2,
  TERNARY: 3,
  OR: 4,
  AND: 5,
  BIT_OR: 6,
  BIT_XOR: 7,
  BIT_AND: 8,
  EQ: 9,
  CMP: 10,
  SHIFT: 11,
  ADD: 12,
  MUL: 13,
  EXP: 14,
  UNARY: 15,
  CALL: 17,
  MEMBER: 18,
  ATOM: 20
})

function exprOf(code, prec = PREC.ATOM) {
  return {code, prec}
}

function wrapPrec(e, minPrec) {
  if (!e) return 'undefined'
  return e.prec < minPrec ? `(${e.code})` : e.code
}

function jsLiteral(val) {
  if (val === null || val === undefined) return 'null'
  if (typeof val === 'bigint') return `${val.toString()}n`
  if (typeof val === 'number') {
    if (Object.is(val, -0)) return '-0'
    if (!Number.isFinite(val)) return String(val)
    return String(val)
  }
  if (typeof val === 'boolean') return val ? 'true' : 'false'
  if (typeof val === 'string') return JSON.stringify(val)
  if (Array.isArray(val)) return `[${val.map(jsLiteral).join(', ')}]`
  if (typeof val === 'object') {
    const pairs = Object.entries(val).map(([k, v]) => `${JSON.stringify(k)}: ${jsLiteral(v)}`)
    return `{${pairs.join(', ')}}`
  }
  return 'null'
}

const identValidityCache = new Map()

function isValidJsBindingIdent(name) {
  if (!/^[A-Za-z_$][A-Za-z0-9_$]*$/.test(name)) return false
  if (identValidityCache.has(name)) return identValidityCache.get(name)
  let ok = false
  try {
    new Function(`"use strict"; let ${name};`)
    ok = true
  } catch {
    ok = false
  }
  identValidityCache.set(name, ok)
  return ok
}

function sanitizeIdent(raw, fallback = 'val') {
  const cleaned = String(raw ?? '').replace(/[^A-Za-z0-9_$]/g, '_')
  if (!cleaned) return fallback
  const prefixed = /^[0-9]/.test(cleaned) ? `_${cleaned}` : cleaned
  return isValidJsBindingIdent(prefixed) ? prefixed : `${prefixed}Val`
}

function roleStemForOp(op) {
  switch (op) {
    case 'op.select_len': return 'len'
    case 'op.select_at': return 'itemAt'
    case 'op.select_rank': return 'rankedItem'
    case 'op.select_first': return 'firstItem'
    case 'op.select_last': return 'lastItem'
    case 'op.select_slice': return 'sliceVal'
    case 'op.select_step': return 'stepped'
    case 'op.select_field': return 'fieldVal'
    case 'op.regex_match_all': return 'matches'
    case 'op.transform_map': return 'mapped'
    case 'op.transform_flat': return 'flattened'
    case 'op.list_reverse': return 'reversedList'
    case 'op.list_set': return 'updatedList'
    case 'op.str_reverse': return 'reversedStr'
    case 'op.str_lower': return 'lowerStr'
    case 'op.str_upper': return 'upperStr'
    case 'op.str_trim': return 'trimmed'
    case 'op.str_split': return 'parts'
    case 'op.str_chars': return 'chars'
    case 'op.str_join': return 'joined'
    case 'op.str_replace':
    case 'op.regex_replace': return 'replaced'
    case 'op.char_code': return 'codeVal'
    case 'op.from_char_code': return 'ch'
    case 'op.to_str': return 'textVal'
    case 'op.to_num': return 'numVal'
    case 'op.to_int': return 'intVal'
    case 'op.to_bigint': return 'bigVal'
    case 'op.filter_keep':
    case 'op.filter_reject': return 'filtered'
    case 'op.agg_count': return 'countVal'
    case 'op.agg_sum': return 'total'
    case 'op.agg_product': return 'prodVal'
    case 'op.agg_avg': return 'avgVal'
    case 'op.agg_min': return 'minItem'
    case 'op.agg_max': return 'maxItem'
    case 'op.agg_every': return 'allMatch'
    case 'op.agg_some': return 'anyMatch'
    case 'op.agg_find': return 'foundItem'
    case 'op.agg_find_index': return 'foundIdx'
    case 'op.group_unique': return 'uniqueList'
    case 'op.group_freq': return 'freqMap'
    case 'op.group_by': return 'grouped'
    case 'op.record_keys': return 'keyList'
    case 'op.record_values': return 'valList'
    case 'op.record_entries': return 'entryList'
    case 'op.record_empty':
    case 'op.record_set': return 'rec'
    case 'op.order_asc':
    case 'op.order_desc': return 'sortedList'
    case 'op.list_make': return 'tuple'
    case 'op.combine_concat': return 'combined'
    case 'op.combine_append':
    case 'op.combine_prepend': return 'nextList'
    case 'op.combine_repeat': return 'repeated'
    case 'op.combine_zip': return 'zipped'
    case 'op.combine_intersect': return 'commonList'
    case 'op.combine_union': return 'unionList'
    case 'op.combine_diff': return 'diffList'
    case 'op.combine_contains': return 'hasVal'
    case 'op.combine_index_of': return 'posIdx'
    case 'op.combine_count_val': return 'occCount'
    case 'op.arith_add': return 'sumVal'
    case 'op.arith_sub': return 'diffVal'
    case 'op.arith_mul': return 'prod'
    case 'op.arith_div':
    case 'op.arith_idiv': return 'quot'
    case 'op.arith_mod':
    case 'op.arith_rem': return 'rem'
    case 'op.arith_pow': return 'powVal'
    case 'op.arith_neg': return 'negVal'
    case 'op.arith_abs': return 'absVal'
    case 'op.math_gcd': return 'gcdVal'
    case 'op.math_lcm': return 'lcmVal'
    case 'op.math_sqrt': return 'rootVal'
    case 'op.math_min2': return 'smaller'
    case 'op.math_max2': return 'larger'
    case 'op.cmp_eq':
    case 'op.cmp_neq':
    case 'op.cmp_lt':
    case 'op.cmp_lte':
    case 'op.cmp_gt':
    case 'op.cmp_gte':
    case 'op.logic_and':
    case 'op.logic_or':
    case 'op.logic_not':
    case 'op.regex_test': return 'cond'
    case 'op.branch_if': return 'branchVal'
    case 'op.iter_range': return 'seqRange'
    case 'op.iter_fold': return 'acc'
    case 'op.iter_while': return 'state'
    case 'op.call':
    case 'op.call_args': return 'callVal'
    default: return 'val'
  }
}

const GUARANTEED_ARRAY_OPS = new Set([
  'op.list_make',
  'op.list_reverse',
  'op.list_set',
  'op.regex_match_all',
  'op.transform_map',
  'op.transform_flat',
  'op.str_split',
  'op.str_chars',
  'op.filter_keep',
  'op.filter_reject',
  'op.group_unique',
  'op.record_keys',
  'op.record_values',
  'op.record_entries',
  'op.order_asc',
  'op.order_desc',
  'op.combine_append',
  'op.combine_prepend',
  'op.combine_zip',
  'op.combine_intersect',
  'op.combine_union',
  'op.combine_diff',
  'op.iter_range'
])

const GUARANTEED_NUMBER_OPS = new Set([
  'op.select_len',
  'op.char_code',
  'op.to_num',
  'op.to_int',
  'op.agg_count',
  'op.agg_sum',
  'op.agg_product',
  'op.agg_find_index',
  'op.combine_index_of',
  'op.combine_count_val',
  'op.arith_add',
  'op.arith_sub',
  'op.arith_mul',
  'op.arith_div',
  'op.arith_idiv',
  'op.arith_mod',
  'op.arith_rem',
  'op.arith_pow',
  'op.arith_neg',
  'op.arith_abs',
  'op.math_floor',
  'op.math_ceil',
  'op.math_round',
  'op.math_trunc',
  'op.math_sqrt',
  'op.math_min2',
  'op.math_max2',
  'op.math_gcd',
  'op.math_lcm',
  'op.math_sin',
  'op.math_cos',
  'op.math_tan',
  'op.math_asin',
  'op.math_acos',
  'op.math_atan2',
  'op.math_hypot',
  'op.math_log',
  'op.math_log2',
  'op.math_log10',
  'op.math_exp',
  'op.math_sign',
  'op.bit_and',
  'op.bit_or',
  'op.bit_xor',
  'op.bit_not',
  'op.bit_shl',
  'op.bit_shr',
  'op.bit_ushr',
  'op.bit_popcount'
])

const GUARANTEED_BOOL_OPS = new Set([
  'op.agg_every',
  'op.agg_some',
  'op.combine_contains',
  'op.cmp_eq',
  'op.cmp_neq',
  'op.cmp_lt',
  'op.cmp_lte',
  'op.cmp_gt',
  'op.cmp_gte',
  'op.logic_and',
  'op.logic_or',
  'op.logic_not',
  'op.type_is_int',
  'op.type_is_num',
  'op.type_is_str',
  'op.type_is_bool',
  'op.type_is_list',
  'op.type_is_record',
  'op.type_is_null',
  'op.str_starts_with',
  'op.str_ends_with',
  'op.str_is_digit',
  'op.str_is_alpha',
  'op.str_is_alnum',
  'op.str_is_space',
  'op.str_is_upper',
  'op.str_is_lower',
  'op.regex_test'
])

const GUARANTEED_STRING_OPS = new Set([
  'op.str_reverse',
  'op.str_lower',
  'op.str_upper',
  'op.str_trim',
  'op.str_join',
  'op.str_replace',
  'op.regex_replace',
  'op.from_char_code',
  'op.to_str'
])

// Lexer-aware JS block-entry instrumenter for `js.native` expressions and raw JS strings in `runner.mjs`.
// Injects `__tick();` immediately after the opening `{` of every `function`, `=> {`, `while`, `for`, and `do`
// block while skipping string/template literals and comments.
export function instrumentRawJsCode(source) {
  const src = String(source ?? '')
  if (!src) return ''
  const n = src.length
  let out = ''
  let i = 0
  let awaitParenThenBrace = false
  let awaitDirectBrace = false
  let parenDepth = 0
  let seenParen = false

  const isIdentStart = c => (c >= 'a' && c <= 'z') || (c >= 'A' && c <= 'Z') || c === '_' || c === '$'
  const isIdentPart = c => isIdentStart(c) || (c >= '0' && c <= '9')

  while (i < n) {
    const ch = src[i]
    const next = src[i + 1] ?? ''

    if (ch === '/' && next === '/') {
      const start = i
      i += 2
      while (i < n && src[i] !== '\n') i++
      out += src.slice(start, i)
      continue
    }
    if (ch === '/' && next === '*') {
      const start = i
      i += 2
      while (i < n && !(src[i] === '*' && src[i + 1] === '/')) i++
      if (i < n) i += 2
      out += src.slice(start, i)
      continue
    }
    if (ch === "'" || ch === '"' || ch === '`') {
      const q = ch
      const start = i
      i++
      while (i < n) {
        if (src[i] === '\\') {
          i += 2
          continue
        }
        if (src[i] === q) {
          i++
          break
        }
        i++
      }
      out += src.slice(start, i)
      continue
    }

    if (ch === '=' && next === '>') {
      out += '=>'
      i += 2
      let k = i
      while (k < n && /\s/.test(src[k])) k++
      if (src[k] === '{') {
        awaitDirectBrace = true
      }
      continue
    }

    if (awaitParenThenBrace) {
      if (ch === '(') {
        parenDepth++
        seenParen = true
        out += ch
        i++
        continue
      }
      if (ch === ')' && parenDepth > 0) {
        parenDepth--
        out += ch
        i++
        if (seenParen && parenDepth === 0) {
          awaitParenThenBrace = false
          seenParen = false
          let k = i
          while (k < n && /\s/.test(src[k])) k++
          if (src[k] === '{') awaitDirectBrace = true
        }
        continue
      }
    }

    if (ch === '{') {
      if (awaitDirectBrace) {
        out += '{ __tick(); '
        awaitDirectBrace = false
      } else {
        out += '{'
      }
      i++
      continue
    }

    if (awaitDirectBrace && !/\s/.test(ch)) {
      awaitDirectBrace = false
    }

    if (isIdentStart(ch)) {
      const prev = i > 0 ? src[i - 1] : ''
      const start = i
      i++
      while (i < n && isIdentPart(src[i])) i++
      const word = src.slice(start, i)
      out += word
      if (prev !== '.' && parenDepth === 0) {
        if (word === 'function' || word === 'while' || word === 'for') {
          awaitParenThenBrace = true
          parenDepth = 0
          seenParen = false
        } else if (word === 'do') {
          let k = i
          while (k < n && /\s/.test(src[k])) k++
          if (src[k] === '{') awaitDirectBrace = true
        }
      }
      continue
    }

    out += ch
    i++
  }
  return out
}

function buildCleanHelperDeclarations(neededHelpers, instrumented) {
  const lines = []
  const tickCall = instrumented ? '__tick(); ' : ''

  if (neededHelpers.has('toList')) {
    lines.push(
      `function toList(value) {\n  ${tickCall}if (Array.isArray(value)) return value;\n  if (typeof value === "string") return [...value];\n  throw new TypeError("Expected an array or string");\n}`
    )
  }
  if (neededHelpers.has('isEqual')) {
    lines.push(
      `function isEqual(a, b) {\n  ${tickCall}if (Object.is(a, b)) return true;\n  if (typeof a === "bigint" && typeof b === "number" && Number.isInteger(b)) return a === BigInt(b);\n  if (typeof a === "number" && typeof b === "bigint" && Number.isInteger(a)) return BigInt(a) === b;\n  if (typeof a === "number" && typeof b === "number") {\n    if (Number.isNaN(a) && Number.isNaN(b)) return true;\n    if (!Number.isFinite(a) || !Number.isFinite(b)) return false;\n    if (!Number.isInteger(a) || !Number.isInteger(b)) {\n      return Math.abs(a - b) <= 1e-7 * Math.max(1, Math.abs(a), Math.abs(b));\n    }\n    return a === b;\n  }\n  if (Array.isArray(a) && Array.isArray(b)) {\n    return a.length === b.length && a.every((v, i) => isEqual(v, b[i]));\n  }\n  if (a && b && typeof a === "object" && typeof b === "object" && !Array.isArray(a) && !Array.isArray(b)) {\n    const ka = Object.keys(a).sort();\n    const kb = Object.keys(b).sort();\n    return ka.length === kb.length && ka.every((k, i) => k === kb[i] && isEqual(a[k], b[k]));\n  }\n  return false;\n}`
    )
  }
  if (neededHelpers.has('valueKey')) {
    lines.push(
      `function valueKey(v) {\n  ${tickCall}if (v === null) return "null";\n  if (typeof v === "bigint") return "bi:" + v;\n  if (typeof v !== "object") return typeof v + ":" + String(v);\n  if (Array.isArray(v)) return "[" + v.map(valueKey).join(",") + "]";\n  return "{" + Object.keys(v).sort().map(k => JSON.stringify(k) + ":" + valueKey(v[k])).join(",") + "}";\n}`
    )
  }
  if (neededHelpers.has('compareValues')) {
    lines.push(
      `function compareValues(a, b) {\n  ${tickCall}if ((typeof a === "number" || typeof a === "bigint") && (typeof b === "number" || typeof b === "bigint")) {\n    const na = Number(a);\n    const nb = Number(b);\n    return na < nb ? -1 : na > nb ? 1 : 0;\n  }\n  if (typeof a === "string" && typeof b === "string") return a < b ? -1 : a > b ? 1 : 0;\n  if (Array.isArray(a) && Array.isArray(b)) {\n    const n = Math.min(a.length, b.length);\n    for (let i = 0; i < n; i++) {\n      ${tickCall}const c = compareValues(a[i], b[i]);\n      if (c !== 0) return c;\n    }\n    return a.length - b.length;\n  }\n  const sa = JSON.stringify(a) ?? "";\n  const sb = JSON.stringify(b) ?? "";\n  return sa < sb ? -1 : sa > sb ? 1 : 0;\n}`
    )
  }
  if (neededHelpers.has('gcd')) {
    lines.push(
      `function gcd(a, b) {\n  let x = Math.abs(Math.trunc(Number(a)));\n  let y = Math.abs(Math.trunc(Number(b)));\n  while (y !== 0) {\n    ${tickCall}const t = x % y;\n    x = y;\n    y = t;\n  }\n  return x;\n}`
    )
  }
  if (neededHelpers.has('range')) {
    const capCheck = instrumented
      ? 'if (out.length >= 25000) throw Object.assign(new Error("collection_budget_exceeded"), {code: "step_budget_exceeded"}); '
      : ''
    lines.push(
      `function range(a, b, hasB = false, c = 1, hasC = false) {\n  const start = hasB ? Math.trunc(Number(a)) : 0;\n  const stop = hasB ? Math.trunc(Number(b)) : Math.trunc(Number(a));\n  const step = hasC ? Math.trunc(Number(c)) : 1;\n  if (step === 0) throw new Error("range_step_zero");\n  const out = [];\n  if (step > 0) {\n    for (let i = start; i < stop; i += step) {\n      ${tickCall}${capCheck}out.push(i);\n    }\n  } else {\n    for (let i = start; i > stop; i += step) {\n      ${tickCall}${capCheck}out.push(i);\n    }\n  }\n  return out;\n}`
    )
  }
  if (neededHelpers.has('stepSlice')) {
    lines.push(
      `function stepSlice(seq, rawStep) {\n  const isStr = typeof seq === "string";\n  const arr = toList(seq);\n  const step = Math.trunc(Number(rawStep));\n  if (step === 0) throw new Error("slice_step_zero");\n  const out = [];\n  if (step > 0) {\n    for (let i = 0; i < arr.length; i += step) {\n      ${tickCall}out.push(arr[i]);\n    }\n  } else {\n    for (let i = arr.length - 1; i >= 0; i += step) {\n      ${tickCall}out.push(arr[i]);\n    }\n  }\n  return isStr ? out.join("") : out;\n}`
    )
  }
  if (neededHelpers.has('matchAllRegex')) {
    lines.push(
      `function matchAllRegex(text, pattern, rawFlags = "") {\n  const s = String(text ?? "");\n  if (s.length > 16384) throw new Error("regex_input_too_long");\n  const clean = String(rawFlags ?? "").replace(/[^gimsuy]/g, "");\n  const re = new RegExp(String(pattern ?? ""), clean.includes("g") ? clean : clean + "g");\n  const out = [];\n  let m;\n  while ((m = re.exec(s)) !== null) {\n    ${tickCall}out.push(m.length === 2 ? m[1] : m.length > 2 ? Array.from(m.slice(1)) : m[0]);\n    if (m[0].length === 0) re.lastIndex++;\n  }\n  return out;\n}`
    )
  }
  return lines
}

export function exportProgramToJavaScript(
  prog,
  {
    esModule = true,
    readable = true,
    instrumented = false
  } = {}
) {
  const holes = findUnfilledHoles(prog)
  if (holes.length > 0) {
    return {
      ok: false,
      reason: 'incomplete_holes',
      holes,
      code: '',
      files: {}
    }
  }
  if (!prog.functions?.length) {
    return {
      ok: false,
      reason: 'no_functions_defined',
      holes: [],
      code: '',
      files: {}
    }
  }

  const activeNodes = (prog.nodes ?? []).filter(n => !n.deleted)
  const usesBigInt =
    activeNodes.some(n => n.op === 'op.to_bigint') ||
    Object.values(prog.literals ?? {}).some(l => typeof l.value === 'bigint')

  const reservedHelperNames = new Set([
    'toList', 'isEqual', 'valueKey', 'compareValues', 'gcd', 'range', 'stepSlice', 'matchAllRegex', '__tick'
  ])

  const entryFn = prog.functions[0]
  const fnNames = new Map()
  const usedGlobalNames = new Set(reservedHelperNames)
  for (let i = 0; i < prog.functions.length; i++) {
    const fn = prog.functions[i]
    let base =
      i === 0
        ? sanitizeIdent(prog.exportName || fn.name || 'solve', 'solve')
        : sanitizeIdent(fn.name && !/^fn_\d+$/.test(fn.name) ? fn.name : `helper${i}`, `helper${i}`)
    if (i > 0 && usedGlobalNames.has(base)) {
      let sfx = 2
      while (usedGlobalNames.has(`${base}${sfx}`)) sfx++
      base = `${base}${sfx}`
    }
    usedGlobalNames.add(base)
    fnNames.set(fn.id, base)
  }

  const paramsByFn = new Map()
  const paramById = new Map()
  for (const p of prog.params ?? []) {
    if (!paramsByFn.has(p.fnId)) paramsByFn.set(p.fnId, [])
    paramsByFn.get(p.fnId).push(p)
    paramById.set(p.id, p)
  }

  const paramNames = new Map()
  for (const fn of prog.functions) {
    const list = (paramsByFn.get(fn.id) ?? []).sort((a, b) => a.index - b.index)
    const takenInFn = new Set([...usedGlobalNames])
    if (fn.id !== entryFn.id) {
      // Avoid shadowing entry function parameter names inside nested helper closures!
      for (const ep of paramsByFn.get(entryFn.id) ?? []) {
        if (paramNames.has(ep.id)) takenInFn.add(paramNames.get(ep.id))
      }
    }
    list.forEach((p, idx) => {
      const defaultStem =
        fn.id !== entryFn.id
          ? idx === 0
            ? 'item'
            : idx === 1
              ? 'idx'
              : `arg${idx + 1}`
          : p.ptype === 'type.list'
            ? 'items'
            : p.ptype === 'type.str'
              ? 'text'
              : p.ptype === 'type.int' || p.ptype === 'type.num'
                ? list.length === 1
                  ? 'n'
                  : `n${idx + 1}`
                : `arg${idx + 1}`
      const rawHint = p.name && !/^p\d+$/.test(p.name) ? p.name : defaultStem
      let cand = sanitizeIdent(rawHint, defaultStem)
      if (takenInFn.has(cand)) {
        let sfx = 2
        while (takenInFn.has(`${cand}${sfx}`)) sfx++
        cand = `${cand}${sfx}`
      }
      takenInFn.add(cand)
      paramNames.set(p.id, cand)
    })
  }

  const allNodesById = new Map(activeNodes.map(n => [n.id, n]))
  const nodesByFn = new Map()
  for (const fn of prog.functions) {
    nodesByFn.set(
      fn.id,
      activeNodes.filter(n => n.fnId === fn.id)
    )
  }

  // Analyze helper function usage & outer captures (`fn.2`, `fn.3`, ...)
  const fnUseSites = new Map() // fnId -> [{consumerNodeId, consumerFnId, op, slot}]
  const fnIsRecursive = new Map()
  const fnCapturedEntryNodes = new Map() // helperFnId -> Set<entryNodeId>
  for (const fn of prog.functions) {
    fnUseSites.set(fn.id, [])
    fnIsRecursive.set(fn.id, false)
    fnCapturedEntryNodes.set(fn.id, new Set())
  }

  for (const n of activeNodes) {
    for (const sk of ['a', 'b', 'c']) {
      const refH = n.args?.[sk]
      if (!refH || refH === 'arg.none') continue
      if (fnUseSites.has(refH)) {
        fnUseSites.get(refH).push({consumerNodeId: n.id, consumerFnId: n.fnId, op: n.op, slot: sk})
        if (n.fnId === refH) fnIsRecursive.set(refH, true)
      }
      if (n.fnId !== entryFn.id && allNodesById.has(refH)) {
        const targetN = allNodesById.get(refH)
        if (targetN.fnId === entryFn.id) {
          fnCapturedEntryNodes.get(n.fnId)?.add(refH)
        }
      }
    }
  }
  // Also mark mutual recursion among helpers conservatively AND propagate transitive `fn.1` captures (`helperA -> helperB -> entryNode`)!
  for (let pass = 0; pass < prog.functions.length; pass++) {
    for (const fn of prog.functions.slice(1)) {
      for (const n of nodesByFn.get(fn.id) ?? []) {
        for (const sk of ['a', 'b', 'c']) {
          const r = n.args?.[sk]
          if (r && fnCapturedEntryNodes.has(r) && r !== entryFn.id) {
            for (const capId of fnCapturedEntryNodes.get(r)) {
              fnCapturedEntryNodes.get(fn.id).add(capId)
            }
          }
        }
      }
    }
  }
  for (const fn of prog.functions.slice(1)) {
    const visitedFns = new Set()
    const dfsFn = fid => {
      if (visitedFns.has(fid)) return
      visitedFns.add(fid)
      for (const n of nodesByFn.get(fid) ?? []) {
        for (const sk of ['a', 'b', 'c']) {
          const r = n.args?.[sk]
          if (r && fnUseSites.has(r)) {
            if (r === fn.id) fnIsRecursive.set(fn.id, true)
            else dfsFn(r)
          }
        }
      }
    }
    dfsFn(fn.id)
  }

  const INLINE_ARROW_OPS = new Set([
    'op.transform_map',
    'op.transform_flat',
    'op.filter_keep',
    'op.filter_reject',
    'op.agg_every',
    'op.agg_some',
    'op.agg_find_index'
  ])

  const canInlineHelper = fnId => {
    if (!readable || fnId === entryFn.id) return false
    if (fnIsRecursive.get(fnId)) return false
    const sites = fnUseSites.get(fnId) ?? []
    return sites.length === 1
  }

  const neededHelpers = new Set()
  const needHelper = name => {
    neededHelpers.add(name)
    if (name === 'stepSlice') neededHelpers.add('toList')
  }

  // Proven static runtime JS types (strictly sound even on arbitrary policy-generated graphs!)
  const isProvablyArray = handle => {
    if (handle === 'const.empty_list') return true
    if (prog.literals?.[handle] && Array.isArray(prog.literals[handle].value)) return true
    const n = allNodesById.get(handle)
    return Boolean(n && !n.isNative && GUARANTEED_ARRAY_OPS.has(n.op))
  }
  const isProvablyNumber = handle => {
    if (usesBigInt) return false
    if (JS_CONST_BY_ID.has(handle)) return typeof JS_CONST_BY_ID.get(handle).value === 'number'
    if (prog.literals?.[handle]) return typeof prog.literals[handle].value === 'number'
    const n = allNodesById.get(handle)
    return Boolean(n && !n.isNative && GUARANTEED_NUMBER_OPS.has(n.op))
  }
  const isProvablyBool = handle => {
    if (handle === 'const.true' || handle === 'const.false') return true
    if (prog.literals?.[handle]) return typeof prog.literals[handle].value === 'boolean'
    const n = allNodesById.get(handle)
    return Boolean(n && !n.isNative && GUARANTEED_BOOL_OPS.has(n.op))
  }
  const isProvablyString = handle => {
    if (JS_CONST_BY_ID.has(handle)) return typeof JS_CONST_BY_ID.get(handle).value === 'string'
    if (prog.literals?.[handle]) return typeof prog.literals[handle].value === 'string'
    const n = allNodesById.get(handle)
    return Boolean(n && !n.isNative && GUARANTEED_STRING_OPS.has(n.op))
  }
  const isProvablyIntOrBoolOrStrOrNull = handle => {
    if (handle === 'const.null' || isProvablyBool(handle) || isProvablyString(handle)) return true
    if (JS_CONST_BY_ID.has(handle)) {
      const v = JS_CONST_BY_ID.get(handle).value
      return typeof v === 'number' && Number.isInteger(v)
    }
    if (prog.literals?.[handle]) {
      const v = prog.literals[handle].value
      return v === null || typeof v === 'boolean' || typeof v === 'string' || (typeof v === 'number' && Number.isInteger(v))
    }
    const n = allNodesById.get(handle)
    if (!n || n.isNative) return false
    return (
      !usesBigInt &&
      [
        'op.select_len',
        'op.char_code',
        'op.agg_count',
        'op.agg_find_index',
        'op.combine_index_of',
        'op.combine_count_val',
        'op.math_floor',
        'op.math_ceil',
        'op.math_round',
        'op.math_trunc',
        'op.math_gcd',
        'op.math_lcm',
        'op.math_sign',
        'op.bit_and',
        'op.bit_or',
        'op.bit_xor',
        'op.bit_not',
        'op.bit_shl',
        'op.bit_shr',
        'op.bit_ushr',
        'op.bit_popcount'
      ].includes(n.op)
    )
  }

  // Track which non-inlined nested helpers have already been emitted inside `entryFn`
  const inlinedHelperIds = new Set()
  for (const fn of prog.functions.slice(1)) {
    if (!canInlineHelper(fn.id)) continue
    const site = fnUseSites.get(fn.id)[0]
    if (
      INLINE_ARROW_OPS.has(site.op) &&
      site.slot === 'b'
    ) {
      inlinedHelperIds.add(fn.id)
    } else if (site.op === 'op.iter_fold' && site.slot === 'b') {
      inlinedHelperIds.add(fn.id)
    } else if (site.op === 'op.iter_while' && (site.slot === 'b' || site.slot === 'c')) {
      const wNode = allNodesById.get(site.consumerNodeId)
      const condId = wNode?.args?.b
      const stepId = wNode?.args?.c
      if (
        condId &&
        stepId &&
        condId !== stepId &&
        canInlineHelper(condId) &&
        canInlineHelper(stepId) &&
        isSingleExpressionFunction(condId)
      ) {
        inlinedHelperIds.add(fn.id)
      }
    }
  }

  function isSingleExpressionFunction(fnId) {
    const ret = findReturnNode(prog, fnId)
    if (!ret) return false
    const fnNodes = nodesByFn.get(fnId) ?? []
    const map = new Map(fnNodes.map(n => [n.id, n]))
    const seen = new Set()
    let hasControlStmt = false
    const walk = hid => {
      if (!hid || seen.has(hid) || !map.has(hid)) return
      seen.add(hid)
      const nd = map.get(hid)
      if (nd.op === 'op.branch_if' || nd.op === 'op.iter_fold' || nd.op === 'op.iter_while') {
        hasControlStmt = true
      }
      for (const sk of ['a', 'b', 'c']) walk(nd.args?.[sk])
    }
    walk(ret.args.a)
    return !hasControlStmt && seen.size <= 6
  }

  // Entry nodes captured by ANY nested helper MUST be materialized to `const` variables in `entryFn`!
  const forcedConstEntryNodes = new Set()
  for (const [hId, capSet] of fnCapturedEntryNodes.entries()) {
    for (const nid of capSet) forcedConstEntryNodes.add(nid)
    // Even if `hId` is inlined, materializing captured outer expressions avoids recomputing inside loop iterations!
    void hId
  }

  function compileFunctionBody(fn, indent, outerBindings = new Map(), outerTakenNames = new Set()) {
    const fnNodeList = nodesByFn.get(fn.id) ?? []
    const fnNodeMap = new Map(fnNodeList.map(n => [n.id, n]))
    const retNode = findReturnNode(prog, fn.id)
    const takenNames = new Set([...usedGlobalNames, ...outerTakenNames])
    for (const p of paramsByFn.get(fn.id) ?? []) {
      takenNames.add(paramNames.get(p.id))
    }

    const allocVar = stem => {
      let base = sanitizeIdent(stem, 'val')
      if (!takenNames.has(base)) {
        takenNames.add(base)
        return base
      }
      let sfx = 2
      while (takenNames.has(`${base}${sfx}`)) sfx++
      const chosen = `${base}${sfx}`
      takenNames.add(chosen)
      return chosen
    }

    // Track non-inlined nested helpers to emit inside `entryFn` once all their captured `entryFn` nodes are bound
    const pendingNestedHelpers =
      fn.id === entryFn.id
        ? prog.functions.slice(1).filter(h => !inlinedHelperIds.has(h.id) && (fnUseSites.get(h.id)?.length ?? 0) > 0)
        : []
    const emittedNestedHelpers = new Set()

    const flushReadyNestedHelpers = (stmts, currentBindings, curIndent) => {
      if (fn.id !== entryFn.id) return
      for (const hFn of pendingNestedHelpers) {
        if (emittedNestedHelpers.has(hFn.id)) continue
        const caps = fnCapturedEntryNodes.get(hFn.id) ?? new Set()
        let allReady = true
        for (const capId of caps) {
          if (!currentBindings.has(capId)) {
            allReady = false
            break
          }
        }
        if (allReady) {
          emittedNestedHelpers.add(hFn.id)
          const hParams = (paramsByFn.get(hFn.id) ?? [])
            .sort((a, b) => a.index - b.index)
            .map(p => paramNames.get(p.id))
          const hBody = compileFunctionBody(hFn, `${curIndent}  `, currentBindings, takenNames)
          stmts.push(`${curIndent}function ${fnNames.get(hFn.id)}(${hParams.join(', ')}) {\n${hBody}\n${curIndent}}`)
        }
      }
    }

    const resolveAtomicOrBound = (handle, bindings) => {
      if (!handle || handle === 'arg.none') return exprOf('undefined', PREC.ATOM)
      if (bindings.has(handle)) return bindings.get(handle)
      if (outerBindings.has(handle)) return outerBindings.get(handle)
      if (JS_CONST_BY_ID.has(handle)) {
        const c = JS_CONST_BY_ID.get(handle)
        if (c.id === 'const.pi') return exprOf('Math.PI', PREC.MEMBER)
        const code = jsLiteral(c.value)
        return exprOf(code, typeof c.value === 'number' && c.value < 0 ? PREC.UNARY : PREC.ATOM)
      }
      if (prog.literals?.[handle]) {
        const v = prog.literals[handle].value
        const code = jsLiteral(v)
        return exprOf(code, typeof v === 'number' && v < 0 ? PREC.UNARY : PREC.ATOM)
      }
      if (paramNames.has(handle)) return exprOf(paramNames.get(handle), PREC.ATOM)
      if (fnNames.has(handle)) return exprOf(fnNames.get(handle), PREC.ATOM)
      return null
    }

    // Helper returning direct + closure-captured `fn` dependencies of an operand handle
    const operandDepsInFn = refH => {
      if (!refH || refH === 'arg.none') return []
      if (fnNodeMap.has(refH)) return [refH]
      if (fn.id === entryFn.id && fnCapturedEntryNodes.has(refH)) {
        return [...fnCapturedEntryNodes.get(refH)].filter(cid => fnNodeMap.has(cid))
      }
      return []
    }

    // Compute nodes guaranteed to execute unconditionally when evaluating `rootH` (stopping at `boundMap`)
    function computeUnconditionalSet(rootH, boundMap, memoUncond = new Map()) {
      if (!rootH || rootH === 'arg.none' || boundMap.has(rootH) || !fnNodeMap.has(rootH)) {
        return new Set()
      }
      if (memoUncond.has(rootH)) return memoUncond.get(rootH)
      const node = fnNodeMap.get(rootH)
      const res = new Set([rootH])
      if (node.op === 'op.branch_if') {
        for (const d of operandDepsInFn(node.args.a)) {
          for (const x of computeUnconditionalSet(d, boundMap, memoUncond)) res.add(x)
        }
        const armB = new Set()
        for (const d of operandDepsInFn(node.args.b)) {
          for (const x of computeUnconditionalSet(d, boundMap, memoUncond)) armB.add(x)
        }
        const armC = new Set()
        for (const d of operandDepsInFn(node.args.c)) {
          for (const x of computeUnconditionalSet(d, boundMap, memoUncond)) armC.add(x)
        }
        for (const x of armB) if (armC.has(x)) res.add(x)
      } else if (node.op === 'op.logic_and' || node.op === 'op.logic_or') {
        for (const d of operandDepsInFn(node.args.a)) {
          for (const x of computeUnconditionalSet(d, boundMap, memoUncond)) res.add(x)
        }
      } else {
        for (const sk of ['a', 'b', 'c']) {
          for (const d of operandDepsInFn(node.args[sk])) {
            for (const x of computeUnconditionalSet(d, boundMap, memoUncond)) res.add(x)
          }
        }
      }
      memoUncond.set(rootH, res)
      return res
    }

    function countSubgraphUses(rootH, boundMap) {
      const counts = new Map()
      const visited = new Set()
      const walk = hid => {
        if (!hid || hid === 'arg.none' || boundMap.has(hid) || !fnNodeMap.has(hid)) return
        counts.set(hid, (counts.get(hid) ?? 0) + 1)
        if (visited.has(hid)) return
        visited.add(hid)
        const nd = fnNodeMap.get(hid)
        for (const sk of ['a', 'b', 'c']) {
          for (const d of operandDepsInFn(nd.args[sk])) walk(d)
        }
      }
      walk(rootH)
      return counts
    }

    function topoOrderSubset(rootH, subset, boundMap) {
      const order = []
      const seen = new Set()
      const visit = hid => {
        if (!hid || hid === 'arg.none' || boundMap.has(hid) || seen.has(hid) || !fnNodeMap.has(hid)) return
        if (!subset.has(hid)) return
        seen.add(hid)
        const nd = fnNodeMap.get(hid)
        if (nd.op === 'op.branch_if') {
          for (const d of operandDepsInFn(nd.args.a)) visit(d)
          for (const d of operandDepsInFn(nd.args.b)) visit(d)
          for (const d of operandDepsInFn(nd.args.c)) visit(d)
        } else if (nd.op === 'op.logic_and' || nd.op === 'op.logic_or') {
          for (const d of operandDepsInFn(nd.args.a)) visit(d)
        } else {
          for (const sk of ['a', 'b', 'c']) {
            for (const d of operandDepsInFn(nd.args[sk])) visit(d)
          }
        }
        order.push(nd)
      }
      visit(rootH)
      return order
    }

    function subtreeNeedsStatements(rootH, boundMap) {
      const seen = new Set()
      const counts = countSubgraphUses(rootH, boundMap)
      let needsStmt = false
      const walk = hid => {
        if (!hid || hid === 'arg.none' || boundMap.has(hid) || seen.has(hid) || !fnNodeMap.has(hid)) return
        seen.add(hid)
        const nd = fnNodeMap.get(hid)
        if (
          nd.op === 'op.branch_if' ||
          (nd.op === 'op.iter_fold' && inlinedHelperIds.has(nd.args.b)) ||
          (nd.op === 'op.iter_while' && inlinedHelperIds.has(nd.args.b) && inlinedHelperIds.has(nd.args.c)) ||
          (counts.get(hid) ?? 0) >= 2 ||
          forcedConstEntryNodes.has(hid)
        ) {
          needsStmt = true
        }
        for (const sk of ['a', 'b', 'c']) {
          for (const d of operandDepsInFn(nd.args[sk])) walk(d)
        }
      }
      walk(rootH)
      return needsStmt
    }

    function renderInlineCallback(helperFnId, curBindings, curIndent) {
      const hFn = prog.functions.find(f => f.id === helperFnId)
      const hParams = (paramsByFn.get(helperFnId) ?? []).sort((a, b) => a.index - b.index)
      const hRet = findReturnNode(prog, helperFnId)
      // Only include trailing index parameter in arrow signature if the helper body actually uses it!
      const hNodes = nodesByFn.get(helperFnId) ?? []
      const usedParamIds = new Set()
      for (const hn of hNodes) {
        for (const sk of ['a', 'b', 'c']) {
          if (hn.args[sk]) usedParamIds.add(hn.args[sk])
        }
      }
      let activeParams = hParams
      while (activeParams.length > 1 && !usedParamIds.has(activeParams.at(-1).id)) {
        activeParams = activeParams.slice(0, -1)
      }
      const pNames = activeParams.map(p => paramNames.get(p.id))
      const sig = pNames.length === 1 ? pNames[0] : `(${pNames.join(', ')})`

      if (!instrumented && isSingleExpressionFunction(helperFnId)) {
        const subBody = compileSingleExprHelper(hFn, hRet.args.a, curBindings)
        if (subBody) {
          const needsParens = subBody.code.trim().startsWith('{')
          return `${sig} => ${needsParens ? `(${subBody.code})` : subBody.code}`
        }
      }
      const blockBody = compileFunctionBody(hFn, `${curIndent}  `, curBindings, takenNames)
      return `${sig} => {\n${blockBody}\n${curIndent}}`
    }

    function compileSingleExprHelper(hFn, targetH, outerMap) {
      const hNodes = nodesByFn.get(hFn.id) ?? []
      const hNodeMap = new Map(hNodes.map(n => [n.id, n]))
      const localEval = hid => {
        const atom = resolveAtomicOrBound(hid, outerMap)
        if (atom) return atom
        const nd = hNodeMap.get(hid)
        if (!nd) return exprOf('null', PREC.ATOM)
        return renderNodeExpression(nd, localEval, outerMap, indent)
      }
      return localEval(targetH)
    }

    function emitForFoldStatement(node, targetVar, stmts, bindings, curIndent, declareLet = true) {
      const seqExpr = evalExprInBlock(node.args.a, stmts, bindings, curIndent)
      const initExpr = evalExprInBlock(node.args.c, stmts, bindings, curIndent)
      const helperId = node.args.b
      const hParams = (paramsByFn.get(helperId) ?? []).sort((a, b) => a.index - b.index)
      const hRet = findReturnNode(prog, helperId)

      let listCode = seqExpr.code
      if (!isProvablyArray(node.args.a)) {
        needHelper('toList')
        listCode = `toList(${seqExpr.code})`
      }
      const listVar = /^[A-Za-z_$][A-Za-z0-9_$]*$/.test(listCode) ? listCode : allocVar('items')
      if (listVar !== listCode) {
        stmts.push(`${curIndent}const ${listVar} = ${listCode};`)
      }
      const accVar = declareLet ? allocVar(targetVar || 'acc') : targetVar
      if (declareLet) {
        stmts.push(`${curIndent}let ${accVar} = ${initExpr.code};`)
      } else {
        stmts.push(`${curIndent}${accVar} = ${initExpr.code};`)
      }

      const idxVar = hParams[2] ? paramNames.get(hParams[2].id) : allocVar('i')
      const itemVar = hParams[1] ? paramNames.get(hParams[1].id) : allocVar('item')
      const loopBindings = new Map(bindings)
      if (hParams[0]) loopBindings.set(hParams[0].id, exprOf(accVar, PREC.ATOM))
      if (hParams[1]) loopBindings.set(hParams[1].id, exprOf(itemVar, PREC.ATOM))
      if (hParams[2]) loopBindings.set(hParams[2].id, exprOf(idxVar, PREC.ATOM))

      const innerIndent = `${curIndent}  `
      const bodyLines = []
      if (instrumented) bodyLines.push(`${innerIndent}__tick();`)
      bodyLines.push(`${innerIndent}const ${itemVar} = ${listVar}[${idxVar}];`)

      const hFn = prog.functions.find(f => f.id === helperId)
      const stepBody = compileHelperAssignTarget(hFn, hRet.args.a, accVar, innerIndent, loopBindings)
      bodyLines.push(...stepBody)

      stmts.push(
        `${curIndent}for (let ${idxVar} = 0; ${idxVar} < ${listVar}.length; ${idxVar}++) {\n${bodyLines.join('\n')}\n${curIndent}}`
      )
      return accVar
    }

    function emitWhileStatement(node, targetVar, stmts, bindings, curIndent, declareLet = true) {
      const initExpr = evalExprInBlock(node.args.a, stmts, bindings, curIndent)
      const condFnId = node.args.b
      const stepFnId = node.args.c
      const stateVar = declareLet ? allocVar(targetVar || 'state') : targetVar
      if (declareLet) {
        stmts.push(`${curIndent}let ${stateVar} = ${initExpr.code};`)
      } else {
        stmts.push(`${curIndent}${stateVar} = ${initExpr.code};`)
      }

      const condFn = prog.functions.find(f => f.id === condFnId)
      const condParams = (paramsByFn.get(condFnId) ?? []).sort((a, b) => a.index - b.index)
      const condRet = findReturnNode(prog, condFnId)
      const condBindings = new Map(bindings)
      if (condParams[0]) condBindings.set(condParams[0].id, exprOf(stateVar, PREC.ATOM))
      const condExpr = compileSingleExprHelper(condFn, condRet.args.a, condBindings) ?? exprOf('false', PREC.ATOM)

      const stepFn = prog.functions.find(f => f.id === stepFnId)
      const stepParams = (paramsByFn.get(stepFnId) ?? []).sort((a, b) => a.index - b.index)
      const stepRet = findReturnNode(prog, stepFnId)
      const stepBindings = new Map(bindings)
      if (stepParams[0]) stepBindings.set(stepParams[0].id, exprOf(stateVar, PREC.ATOM))

      const innerIndent = `${curIndent}  `
      const bodyLines = []
      if (instrumented) bodyLines.push(`${innerIndent}__tick();`)
      bodyLines.push(...compileHelperAssignTarget(stepFn, stepRet.args.a, stateVar, innerIndent, stepBindings))

      stmts.push(`${curIndent}while (${condExpr.code}) {\n${bodyLines.join('\n')}\n${curIndent}}`)
      return stateVar
    }

    function compileHelperAssignTarget(hFn, retValHandle, assignTargetVar, innerIndent, loopBindings) {
      const hBody = compileFunctionBodyWithMode(hFn, retValHandle, {kind: 'assign', varName: assignTargetVar}, innerIndent, loopBindings)
      return hBody
    }

    function compileFunctionBodyWithMode(targetFn, rootHandle, mode, curIndent, inheritedBindings) {
      const savedFn = fn
      return (() => {
        const subLines = []
        const subFnNodes = nodesByFn.get(targetFn.id) ?? []
        const subMap = new Map(subFnNodes.map(n => [n.id, n]))
        const localBindings = new Map(inheritedBindings)

        const evalSub = (hid, outStmts, bMap, ind) => {
          const at = resolveAtomicOrBound(hid, bMap)
          if (at) return at
          const nd = subMap.get(hid)
          if (!nd) return exprOf('null', PREC.ATOM)
          if (nd.op === 'op.branch_if') {
            const condE = evalSub(nd.args.a, outStmts, bMap, ind)
            const tmpV = allocVar('nextVal')
            outStmts.push(`${ind}let ${tmpV};`)
            const tLines = []
            const tMap = new Map(bMap)
            const tE = evalSub(nd.args.b, tLines, tMap, `${ind}  `)
            tLines.push(`${ind}  ${tmpV} = ${tE.code};`)
            const fLines = []
            const fMap = new Map(bMap)
            const fE = evalSub(nd.args.c, fLines, fMap, `${ind}  `)
            fLines.push(`${ind}  ${tmpV} = ${fE.code};`)
            outStmts.push(`${ind}if (${condE.code}) {\n${tLines.join('\n')}\n${ind}} else {\n${fLines.join('\n')}\n${ind}}`)
            const bound = exprOf(tmpV, PREC.ATOM)
            bMap.set(hid, bound)
            return bound
          }
          const subCounts = new Map()
          const seenC = new Set()
          const countWalk = x => {
            if (!x || x === 'arg.none' || bMap.has(x) || !subMap.has(x)) return
            subCounts.set(x, (subCounts.get(x) ?? 0) + 1)
            if (seenC.has(x)) return
            seenC.add(x)
            const xn = subMap.get(x)
            for (const sk of ['a', 'b', 'c']) countWalk(xn.args[sk])
          }
          countWalk(hid)
          const e = renderNodeExpression(nd, x => evalSub(x, outStmts, bMap, ind), bMap, ind)
          if ((subCounts.get(hid) ?? 0) >= 2 || e.code.length > 72) {
            const v = allocVar(roleStemForOp(nd.op))
            outStmts.push(`${ind}const ${v} = ${e.code};`)
            const bound = exprOf(v, PREC.ATOM)
            bMap.set(hid, bound)
            return bound
          }
          return e
        }

        const rootNode = subMap.get(rootHandle)
        if (rootNode && rootNode.op === 'op.branch_if' && mode.kind === 'assign') {
          const condE = evalSub(rootNode.args.a, subLines, localBindings, curIndent)
          const tLines = compileFunctionBodyWithMode(targetFn, rootNode.args.b, mode, `${curIndent}  `, new Map(localBindings))
          const fLines = compileFunctionBodyWithMode(targetFn, rootNode.args.c, mode, `${curIndent}  `, new Map(localBindings))
          subLines.push(
            `${curIndent}if (${condE.code}) {\n${tLines.join('\n')}\n${curIndent}} else {\n${fLines.join('\n')}\n${curIndent}}`
          )
          void savedFn
          return subLines
        }

        const finalE = evalSub(rootHandle, subLines, localBindings, curIndent)
        subLines.push(`${curIndent}${mode.varName} = ${finalE.code};`)
        return subLines
      })()
    }

    function materializeUnconditionalBefore(rootH, stmts, bindings, curIndent, includeRoot = false) {
      flushReadyNestedHelpers(stmts, bindings, curIndent)
      const uncond = computeUnconditionalSet(rootH, bindings)
      const counts = countSubgraphUses(rootH, bindings)
      const ordered = topoOrderSubset(rootH, uncond, bindings).filter(
        nd => includeRoot || nd.id !== rootH
      )

      for (const nd of ordered) {
        if (bindings.has(nd.id)) continue
        flushReadyNestedHelpers(stmts, bindings, curIndent)

        if (nd.op === 'op.branch_if') {
          const vName = allocVar(roleStemForOp(nd.op))
          stmts.push(`${curIndent}let ${vName};`)
          emitBranchStatement(nd, {kind: 'assign', varName: vName}, stmts, bindings, curIndent)
          bindings.set(nd.id, exprOf(vName, PREC.ATOM))
          flushReadyNestedHelpers(stmts, bindings, curIndent)
          continue
        }

        if (nd.op === 'op.iter_fold' && inlinedHelperIds.has(nd.args.b)) {
          const accVar = emitForFoldStatement(nd, 'acc', stmts, bindings, curIndent, true)
          bindings.set(nd.id, exprOf(accVar, PREC.ATOM))
          flushReadyNestedHelpers(stmts, bindings, curIndent)
          continue
        }

        if (
          nd.op === 'op.iter_while' &&
          inlinedHelperIds.has(nd.args.b) &&
          inlinedHelperIds.has(nd.args.c)
        ) {
          const stVar = emitWhileStatement(nd, 'state', stmts, bindings, curIndent, true)
          bindings.set(nd.id, exprOf(stVar, PREC.ATOM))
          flushReadyNestedHelpers(stmts, bindings, curIndent)
          continue
        }

        if (
          (nd.op === 'op.logic_and' || nd.op === 'op.logic_or') &&
          subtreeNeedsStatements(nd.args.b, bindings)
        ) {
          const leftE = evalExprInBlock(nd.args.a, stmts, bindings, curIndent)
          const isAnd = nd.op === 'op.logic_and'
          const flagVar = allocVar('cond')
          stmts.push(`${curIndent}let ${flagVar} = ${isAnd ? 'false' : 'true'};`)
          const condGuard = isAnd
            ? isProvablyBool(nd.args.a)
              ? leftE.code
              : `Boolean(${leftE.code})`
            : isProvablyBool(nd.args.a)
              ? `!${wrapPrec(leftE, PREC.UNARY)}`
              : `!${wrapPrec(leftE, PREC.UNARY)}`
          const innerLines = []
          const innerBindings = new Map(bindings)
          const rightE = evalExprInBlock(nd.args.b, innerLines, innerBindings, `${curIndent}  `)
          const rightBool = isProvablyBool(nd.args.b) ? rightE.code : `Boolean(${rightE.code})`
          innerLines.push(`${curIndent}  ${flagVar} = ${rightBool};`)
          stmts.push(`${curIndent}if (${condGuard}) {\n${innerLines.join('\n')}\n${curIndent}}`)
          bindings.set(nd.id, exprOf(flagVar, PREC.ATOM))
          flushReadyNestedHelpers(stmts, bindings, curIndent)
          continue
        }

        const multiUse = (counts.get(nd.id) ?? 0) >= 2 || forcedConstEntryNodes.has(nd.id) || !readable
        if (multiUse) {
          const e = renderNodeExpression(nd, x => evalExprInBlock(x, stmts, bindings, curIndent), bindings, curIndent)
          const vName = allocVar(roleStemForOp(nd.op))
          stmts.push(`${curIndent}const ${vName} = ${e.code};`)
          bindings.set(nd.id, exprOf(vName, PREC.ATOM))
          flushReadyNestedHelpers(stmts, bindings, curIndent)
        }
      }
    }

    function evalExprInBlock(handle, stmts, bindings, curIndent) {
      const atom = resolveAtomicOrBound(handle, bindings)
      if (atom) return atom
      const nd = fnNodeMap.get(handle)
      if (!nd) return exprOf('null', PREC.ATOM)

      materializeUnconditionalBefore(handle, stmts, bindings, curIndent, false)
      flushReadyNestedHelpers(stmts, bindings, curIndent)
      if (bindings.has(handle)) return bindings.get(handle)

      if (nd.op === 'op.branch_if') {
        const vName = allocVar(roleStemForOp(nd.op))
        stmts.push(`${curIndent}let ${vName};`)
        emitBranchStatement(nd, {kind: 'assign', varName: vName}, stmts, bindings, curIndent)
        const bound = exprOf(vName, PREC.ATOM)
        bindings.set(handle, bound)
        return bound
      }

      if (nd.op === 'op.iter_fold' && inlinedHelperIds.has(nd.args.b)) {
        const accVar = emitForFoldStatement(nd, 'acc', stmts, bindings, curIndent, true)
        const bound = exprOf(accVar, PREC.ATOM)
        bindings.set(handle, bound)
        return bound
      }

      if (
        nd.op === 'op.iter_while' &&
        inlinedHelperIds.has(nd.args.b) &&
        inlinedHelperIds.has(nd.args.c)
      ) {
        const stVar = emitWhileStatement(nd, 'state', stmts, bindings, curIndent, true)
        const bound = exprOf(stVar, PREC.ATOM)
        bindings.set(handle, bound)
        return bound
      }

      if (
        (nd.op === 'op.logic_and' || nd.op === 'op.logic_or') &&
        subtreeNeedsStatements(nd.args.b, bindings)
      ) {
        const leftE = evalExprInBlock(nd.args.a, stmts, bindings, curIndent)
        const isAnd = nd.op === 'op.logic_and'
        const flagVar = allocVar('cond')
        stmts.push(`${curIndent}let ${flagVar} = ${isAnd ? 'false' : 'true'};`)
        const condGuard = isAnd
          ? isProvablyBool(nd.args.a)
            ? leftE.code
            : `Boolean(${leftE.code})`
          : `!${wrapPrec(leftE, PREC.UNARY)}`
        const innerLines = []
        const innerBindings = new Map(bindings)
        const rightE = evalExprInBlock(nd.args.b, innerLines, innerBindings, `${curIndent}  `)
        const rightBool = isProvablyBool(nd.args.b) ? rightE.code : `Boolean(${rightE.code})`
        innerLines.push(`${curIndent}  ${flagVar} = ${rightBool};`)
        stmts.push(`${curIndent}if (${condGuard}) {\n${innerLines.join('\n')}\n${curIndent}}`)
        const bound = exprOf(flagVar, PREC.ATOM)
        bindings.set(handle, bound)
        return bound
      }

      const rendered = renderNodeExpression(
        nd,
        x => evalExprInBlock(x, stmts, bindings, curIndent),
        bindings,
        curIndent
      )
      if (rendered.code.length > 76 && nd.id !== retNode.args.a) {
        const vName = allocVar(roleStemForOp(nd.op))
        stmts.push(`${curIndent}const ${vName} = ${rendered.code};`)
        const bound = exprOf(vName, PREC.ATOM)
        bindings.set(handle, bound)
        return bound
      }
      return rendered
    }

    function emitBranchStatement(branchNode, mode, stmts, bindings, curIndent) {
      const condE = evalExprInBlock(branchNode.args.a, stmts, bindings, curIndent)
      const condCode = condE.code

      const thenLines = []
      const thenBindings = new Map(bindings)
      emitTargetWithMode(branchNode.args.b, mode, thenLines, thenBindings, `${curIndent}  `)

      // Support clean `else if (...)` chaining in assignment mode ONLY when the else-branch actually starts with `if (`!
      const elseNode = !bindings.has(branchNode.args.c) ? fnNodeMap.get(branchNode.args.c) : null
      if (mode.kind !== 'return' && elseNode && elseNode.op === 'op.branch_if') {
        const elseLines = []
        const elseBindings = new Map(bindings)
        emitBranchStatement(elseNode, mode, elseLines, elseBindings, curIndent)
        if (elseLines.length > 0 && elseLines[0].trimStart().startsWith('if (')) {
          const joinedElse = elseLines.join('\n').trimStart()
          stmts.push(`${curIndent}if (${condCode}) {\n${thenLines.join('\n')}\n${curIndent}} else ${joinedElse}`)
          return
        }
      }

      if (mode.kind === 'return') {
        // Idiomatic human early-return: `if (cond) { return a; }\n...\nreturn b;`
        stmts.push(`${curIndent}if (${condCode}) {\n${thenLines.join('\n')}\n${curIndent}}`)
        emitTargetWithMode(branchNode.args.c, mode, stmts, new Map(bindings), curIndent)
        return
      }

      const elseLines = []
      const elseBindings = new Map(bindings)
      emitTargetWithMode(branchNode.args.c, mode, elseLines, elseBindings, `${curIndent}  `)
      stmts.push(
        `${curIndent}if (${condCode}) {\n${thenLines.join('\n')}\n${curIndent}} else {\n${elseLines.join('\n')}\n${curIndent}}`
      )
    }

    function emitTargetWithMode(targetH, mode, stmts, bindings, curIndent) {
      materializeUnconditionalBefore(targetH, stmts, bindings, curIndent, false)
      flushReadyNestedHelpers(stmts, bindings, curIndent)

      const targetNode = !bindings.has(targetH) ? fnNodeMap.get(targetH) : null
      if (targetNode && targetNode.op === 'op.branch_if') {
        emitBranchStatement(targetNode, mode, stmts, bindings, curIndent)
        return
      }

      if (targetNode && targetNode.op === 'op.iter_fold' && inlinedHelperIds.has(targetNode.args.b)) {
        const v = emitForFoldStatement(
          targetNode,
          mode.kind === 'assign' ? mode.varName : 'acc',
          stmts,
          bindings,
          curIndent,
          mode.kind === 'return'
        )
        if (mode.kind === 'return') stmts.push(`${curIndent}return ${v};`)
        return
      }

      if (
        targetNode &&
        targetNode.op === 'op.iter_while' &&
        inlinedHelperIds.has(targetNode.args.b) &&
        inlinedHelperIds.has(targetNode.args.c)
      ) {
        const v = emitWhileStatement(
          targetNode,
          mode.kind === 'assign' ? mode.varName : 'state',
          stmts,
          bindings,
          curIndent,
          mode.kind === 'return'
        )
        if (mode.kind === 'return') stmts.push(`${curIndent}return ${v};`)
        return
      }

      const valExpr = evalExprInBlock(targetH, stmts, bindings, curIndent)
      flushReadyNestedHelpers(stmts, bindings, curIndent)
      if (mode.kind === 'return') {
        stmts.push(`${curIndent}return ${valExpr.code};`)
      } else {
        stmts.push(`${curIndent}${mode.varName} = ${valExpr.code};`)
      }
    }

    function asListCode(handle, evalFn) {
      const e = evalFn(handle)
      if (isProvablyArray(handle)) return wrapPrec(e, PREC.MEMBER)
      needHelper('toList')
      return `toList(${e.code})`
    }

    function renderCallbackRef(handle, evalFn, curBindings, curIndent) {
      if (inlinedHelperIds.has(handle)) {
        return renderInlineCallback(handle, curBindings, curIndent)
      }
      return wrapPrec(evalFn(handle), PREC.CALL)
    }

    function renderNodeExpression(node, evalFn, curBindings, curIndent) {
      if (node.isNative) {
        const hasA = node.args.a && node.args.a !== 'arg.none'
        const hasB = node.args.b && node.args.b !== 'arg.none'
        const argA = hasA ? evalFn(node.args.a).code : 'undefined'
        const argB = hasB ? evalFn(node.args.b).code : 'undefined'
        const bodySrc = instrumented ? instrumentRawJsCode(node.sourceCode) : node.sourceCode
        const tickPrefix = instrumented ? '__tick(), ' : ''
        return exprOf(`(($a, $b) => (${tickPrefix}(${bodySrc})))(${argA}, ${argB})`, PREC.CALL)
      }

      const {op, args} = node
      const hasA = args.a && args.a !== 'arg.none'
      const hasB = args.b && args.b !== 'arg.none'
      const hasC = args.c && args.c !== 'arg.none'
      const A = () => evalFn(args.a)
      const B = () => evalFn(args.b)
      const C = () => evalFn(args.c)
      const tickExpr = instrumented ? '__tick(), ' : ''
      const tickStmt = instrumented ? '__tick(); ' : ''

      switch (op) {
        case 'op.lit':
        case 'op.return':
          return A()
        case 'op.list_make': {
          const items = []
          if (hasA) items.push(A().code)
          if (hasB) items.push(B().code)
          if (hasC) items.push(C().code)
          return exprOf(`[${items.join(', ')}]`, PREC.ATOM)
        }
        case 'op.record_empty':
          return exprOf('{}', PREC.ATOM)
        case 'op.record_set':
          return exprOf(`{...(${A().code} || {}), [String(${B().code})]: ${C().code}}`, PREC.ATOM)

        // 1. Select
        case 'op.select_len': {
          if (isProvablyArray(args.a) || isProvablyString(args.a)) {
            return exprOf(`${wrapPrec(A(), PREC.MEMBER)}.length`, PREC.MEMBER)
          }
          const av = A().code
          return exprOf(
            `(Array.isArray(${av}) || typeof ${av} === "string" ? ${av}.length : (${av} && typeof ${av} === "object" ? Object.keys(${av}).length : 0))`,
            PREC.ATOM
          )
        }
        case 'op.select_at': {
          const fb = hasC ? C().code : 'null'
          const s = A()
          const idx = B()
          return exprOf(
            `((s, i, fb) => { if (!Array.isArray(s) && typeof s !== "string") return fb; const k = i < 0 ? s.length + Math.trunc(i) : Math.trunc(i); return k >= 0 && k < s.length ? s[k] : fb; })(${s.code}, Number(${idx.code}), ${fb})`,
            PREC.CALL
          )
        }
        case 'op.select_rank': {
          const fb = hasC ? C().code : 'null'
          if (isProvablyArray(args.a) && args.b.startsWith('const.') && Number(JS_CONST_BY_ID.get(args.b)?.value) >= 1) {
            const rIdx = Math.trunc(Number(JS_CONST_BY_ID.get(args.b).value)) - 1
            const arrCode = wrapPrec(A(), PREC.MEMBER)
            if (/^[A-Za-z_$][A-Za-z0-9_$]*$/.test(arrCode)) {
              return exprOf(`${arrCode}.length > ${rIdx} ? ${arrCode}[${rIdx}] : ${fb}`, PREC.TERNARY)
            }
          }
          return exprOf(
            `((s, r, fb) => Array.isArray(s) && r >= 1 && r <= s.length ? s[Math.trunc(r) - 1] : fb)(${A().code}, Number(${B().code}), ${fb})`,
            PREC.CALL
          )
        }
        case 'op.select_first': {
          const fb = hasB ? B().code : 'null'
          if (isProvablyArray(args.a) || isProvablyString(args.a)) {
            const sc = wrapPrec(A(), PREC.MEMBER)
            if (/^[A-Za-z_$][A-Za-z0-9_$]*$/.test(sc)) {
              return exprOf(`${sc}.length > 0 ? ${sc}[0] : ${fb}`, PREC.TERNARY)
            }
          }
          return exprOf(
            `((s, fb) => (Array.isArray(s) || typeof s === "string") && s.length > 0 ? s[0] : fb)(${A().code}, ${fb})`,
            PREC.CALL
          )
        }
        case 'op.select_last': {
          const fb = hasB ? B().code : 'null'
          if (isProvablyArray(args.a) || isProvablyString(args.a)) {
            const sc = wrapPrec(A(), PREC.MEMBER)
            if (/^[A-Za-z_$][A-Za-z0-9_$]*$/.test(sc)) {
              return exprOf(`${sc}.length > 0 ? ${sc}[${sc}.length - 1] : ${fb}`, PREC.TERNARY)
            }
          }
          return exprOf(
            `((s, fb) => (Array.isArray(s) || typeof s === "string") && s.length > 0 ? s[s.length - 1] : fb)(${A().code}, ${fb})`,
            PREC.CALL
          )
        }
        case 'op.select_slice': {
          const bCode = isProvablyIntOrBoolOrStrOrNull(args.b) && isProvablyNumber(args.b) ? B().code : `Math.trunc(Number(${B().code}))`
          const cCode = hasC
            ? isProvablyIntOrBoolOrStrOrNull(args.c) && isProvablyNumber(args.c)
              ? C().code
              : `Math.trunc(Number(${C().code}))`
            : null
          if (isProvablyArray(args.a) || isProvablyString(args.a)) {
            return exprOf(
              hasC
                ? `${wrapPrec(A(), PREC.MEMBER)}.slice(${bCode}, ${cCode})`
                : `${wrapPrec(A(), PREC.MEMBER)}.slice(${bCode})`,
              PREC.CALL
            )
          }
          return exprOf(
            hasC
              ? `(s => Array.isArray(s) || typeof s === "string" ? s.slice(${bCode}, ${cCode}) : [])(${A().code})`
              : `(s => Array.isArray(s) || typeof s === "string" ? s.slice(${bCode}) : [])(${A().code})`,
            PREC.CALL
          )
        }
        case 'op.select_step':
          needHelper('stepSlice')
          return exprOf(`stepSlice(${A().code}, ${B().code})`, PREC.CALL)
        case 'op.select_field': {
          const fb = hasC ? C().code : 'null'
          return exprOf(
            `((o, k, fb) => o && typeof o === "object" && Object.hasOwn(o, String(k)) && o[String(k)] !== undefined ? o[String(k)] : fb)(${A().code}, ${B().code}, ${fb})`,
            PREC.CALL
          )
        }
        case 'op.regex_match_all':
          needHelper('matchAllRegex')
          return exprOf(
            hasC ? `matchAllRegex(${A().code}, ${B().code}, ${C().code})` : `matchAllRegex(${A().code}, ${B().code})`,
            PREC.CALL
          )

        // 2. Transform
        case 'op.transform_map': {
          const listCode = asListCode(args.a, evalFn)
          if (!instrumented && inlinedHelperIds.has(args.b)) {
            return exprOf(`${listCode}.map(${renderInlineCallback(args.b, curBindings, curIndent)})`, PREC.CALL)
          }
          const cb = renderCallbackRef(args.b, evalFn, curBindings, curIndent)
          return exprOf(`${listCode}.map((item, idx) => (${tickExpr}(${cb})(item, idx)))`, PREC.CALL)
        }
        case 'op.transform_flat': {
          const listCode = asListCode(args.a, evalFn)
          if (!hasB) return exprOf(`${listCode}.flat(1)`, PREC.CALL)
          if (!instrumented && inlinedHelperIds.has(args.b)) {
            return exprOf(`${listCode}.flatMap(${renderInlineCallback(args.b, curBindings, curIndent)})`, PREC.CALL)
          }
          const cb = renderCallbackRef(args.b, evalFn, curBindings, curIndent)
          return exprOf(`${listCode}.flatMap((item, idx) => (${tickExpr}(${cb})(item, idx)))`, PREC.CALL)
        }
        case 'op.list_reverse':
          return exprOf(`[...${asListCode(args.a, evalFn)}].reverse()`, PREC.CALL)
        case 'op.list_set': {
          const listCode = asListCode(args.a, evalFn)
          return exprOf(
            `((arr, idx, val) => { const copy = [...arr]; const k = idx < 0 ? copy.length + Math.trunc(idx) : Math.trunc(idx); if (k >= 0 && k < copy.length) copy[k] = val; return copy; })(${listCode}, Number(${B().code}), ${C().code})`,
            PREC.CALL
          )
        }
        case 'op.str_reverse': {
          const sCode = isProvablyString(args.a) ? A().code : `String(${A().code} ?? "")`
          return exprOf(`[...${sCode}].reverse().join("")`, PREC.CALL)
        }
        case 'op.str_lower': {
          const sCode = isProvablyString(args.a) ? wrapPrec(A(), PREC.MEMBER) : `String(${A().code} ?? "")`
          return exprOf(`${sCode}.toLowerCase()`, PREC.CALL)
        }
        case 'op.str_upper': {
          const sCode = isProvablyString(args.a) ? wrapPrec(A(), PREC.MEMBER) : `String(${A().code} ?? "")`
          return exprOf(`${sCode}.toUpperCase()`, PREC.CALL)
        }
        case 'op.str_trim': {
          const sCode = isProvablyString(args.a) ? wrapPrec(A(), PREC.MEMBER) : `String(${A().code} ?? "")`
          return exprOf(`${sCode}.trim()`, PREC.CALL)
        }
        case 'op.str_split': {
          const sCode = isProvablyString(args.a) ? wrapPrec(A(), PREC.MEMBER) : `String(${A().code} ?? "")`
          if (hasB) {
            const sepCode = isProvablyString(args.b) ? B().code : `String(${B().code})`
            return exprOf(`${sCode}.split(${sepCode})`, PREC.CALL)
          }
          return exprOf(`(s => { const t = String(s ?? "").trim(); return t ? t.split(/\\s+/) : []; })(${A().code})`, PREC.CALL)
        }
        case 'op.str_chars': {
          const sCode = isProvablyString(args.a) ? A().code : `String(${A().code} ?? "")`
          return exprOf(`[...${sCode}]`, PREC.ATOM)
        }
        case 'op.str_join': {
          const listCode = asListCode(args.a, evalFn)
          const sepCode = hasB ? (isProvablyString(args.b) ? B().code : `String(${B().code})`) : '""'
          return exprOf(`${listCode}.map(x => String(x ?? "")).join(${sepCode})`, PREC.CALL)
        }
        case 'op.str_replace': {
          const sCode = isProvablyString(args.a) ? wrapPrec(A(), PREC.MEMBER) : `String(${A().code} ?? "")`
          const patCode = isProvablyString(args.b) ? B().code : `String(${B().code} ?? "")`
          const repCode = isProvablyString(args.c) ? C().code : `String(${C().code} ?? "")`
          return exprOf(`${sCode}.replaceAll(${patCode}, ${repCode})`, PREC.CALL)
        }
        case 'op.regex_replace': {
          const sCode = isProvablyString(args.a) ? wrapPrec(A(), PREC.MEMBER) : `String(${A().code} ?? "")`
          return exprOf(`${sCode}.replace(new RegExp(String(${B().code} ?? ""), "g"), String(${C().code} ?? ""))`, PREC.CALL)
        }
        case 'op.char_code':
          return exprOf(`(s => s.length > 0 ? s.codePointAt(0) : -1)(String(${A().code} ?? ""))`, PREC.CALL)
        case 'op.from_char_code':
          return exprOf(`String.fromCodePoint(Math.trunc(Number(${A().code})))`, PREC.CALL)
        case 'op.to_str':
          return exprOf(
            hasB
              ? `Math.trunc(Number(${A().code})).toString(Math.trunc(Number(${B().code})))`
              : `String(${A().code} ?? "")`,
            PREC.CALL
          )
        case 'op.to_num':
          return isProvablyNumber(args.a) ? A() : exprOf(`Number(${A().code})`, PREC.CALL)
        case 'op.to_int':
          return exprOf(
            hasB
              ? `Number.parseInt(String(${A().code}), Math.trunc(Number(${B().code})))`
              : `(v => typeof v === "string" ? Number.parseInt(v, 10) : Math.trunc(Number(v)))(${A().code})`,
            PREC.CALL
          )
        case 'op.to_bigint':
          return exprOf(`BigInt(${A().code})`, PREC.CALL)

        // 3. Filter
        case 'op.filter_keep': {
          const listCode = asListCode(args.a, evalFn)
          if (!instrumented && inlinedHelperIds.has(args.b)) {
            return exprOf(`${listCode}.filter(${renderInlineCallback(args.b, curBindings, curIndent)})`, PREC.CALL)
          }
          const cb = renderCallbackRef(args.b, evalFn, curBindings, curIndent)
          return exprOf(`${listCode}.filter((item, idx) => (${tickExpr}Boolean((${cb})(item, idx))))`, PREC.CALL)
        }
        case 'op.filter_reject': {
          const listCode = asListCode(args.a, evalFn)
          const cb = renderCallbackRef(args.b, evalFn, curBindings, curIndent)
          return exprOf(`${listCode}.filter((item, idx) => (${tickExpr}!((${cb})(item, idx))))`, PREC.CALL)
        }

        // 4. Aggregate
        case 'op.agg_count': {
          const listCode = asListCode(args.a, evalFn)
          if (!hasB) return exprOf(`${listCode}.length`, PREC.MEMBER)
          const cb = renderCallbackRef(args.b, evalFn, curBindings, curIndent)
          return exprOf(
            `${listCode}.reduce((acc, item, idx) => (${tickExpr}acc + ((${cb})(item, idx) ? 1 : 0)), 0)`,
            PREC.CALL
          )
        }
        case 'op.agg_sum': {
          const listCode = asListCode(args.a, evalFn)
          const emp = hasC ? C().code : '0'
          if (!hasB && emp === '0') {
            return exprOf(`${listCode}.reduce((acc, item) => (${tickExpr}acc + Number(item)), 0)`, PREC.CALL)
          }
          const cb = hasB ? renderCallbackRef(args.b, evalFn, curBindings, curIndent) : null
          const mapExpr = hasB ? `Number((${cb})(item, idx))` : 'Number(item)'
          return exprOf(
            `(arr => arr.length === 0 ? ${emp} : arr.reduce((acc, item, idx) => (${tickExpr}acc + ${mapExpr}), 0))(${listCode})`,
            PREC.CALL
          )
        }
        case 'op.agg_product': {
          const listCode = asListCode(args.a, evalFn)
          const emp = hasC ? C().code : '1'
          if (!hasB && emp === '1') {
            return exprOf(`${listCode}.reduce((acc, item) => (${tickExpr}acc * Number(item)), 1)`, PREC.CALL)
          }
          const cb = hasB ? renderCallbackRef(args.b, evalFn, curBindings, curIndent) : null
          const mapExpr = hasB ? `Number((${cb})(item, idx))` : 'Number(item)'
          return exprOf(
            `(arr => arr.length === 0 ? ${emp} : arr.reduce((acc, item, idx) => (${tickExpr}acc * ${mapExpr}), 1))(${listCode})`,
            PREC.CALL
          )
        }
        case 'op.agg_avg': {
          const listCode = asListCode(args.a, evalFn)
          const emp = hasB ? B().code : 'null'
          return exprOf(
            `(arr => arr.length === 0 ? ${emp} : arr.reduce((s, x) => (${tickExpr}s + Number(x)), 0) / arr.length)(${listCode})`,
            PREC.CALL
          )
        }
        case 'op.agg_min':
        case 'op.agg_max': {
          needHelper('compareValues')
          const listCode = asListCode(args.a, evalFn)
          const emp = hasC ? C().code : 'null'
          const cmpSign = op === 'op.agg_max' ? '> 0' : '< 0'
          const cb = hasB ? renderCallbackRef(args.b, evalFn, curBindings, curIndent) : null
          const keyFn = hasB ? `(${cb})(arr[i], i)` : 'arr[i]'
          const key0 = hasB ? `(${cb})(arr[0], 0)` : 'arr[0]'
          return exprOf(
            `(arr => { if (arr.length === 0) return ${emp}; let best = arr[0], bestKey = ${key0}; for (let i = 1; i < arr.length; i++) { ${tickStmt}const k = ${keyFn}; if (compareValues(k, bestKey) ${cmpSign}) { bestKey = k; best = arr[i]; } } return best; })(${listCode})`,
            PREC.CALL
          )
        }
        case 'op.agg_every': {
          const listCode = asListCode(args.a, evalFn)
          if (!instrumented && inlinedHelperIds.has(args.b)) {
            return exprOf(`${listCode}.every(${renderInlineCallback(args.b, curBindings, curIndent)})`, PREC.CALL)
          }
          const cb = renderCallbackRef(args.b, evalFn, curBindings, curIndent)
          return exprOf(`${listCode}.every((item, idx) => (${tickExpr}Boolean((${cb})(item, idx))))`, PREC.CALL)
        }
        case 'op.agg_some': {
          const listCode = asListCode(args.a, evalFn)
          if (!instrumented && inlinedHelperIds.has(args.b)) {
            return exprOf(`${listCode}.some(${renderInlineCallback(args.b, curBindings, curIndent)})`, PREC.CALL)
          }
          const cb = renderCallbackRef(args.b, evalFn, curBindings, curIndent)
          return exprOf(`${listCode}.some((item, idx) => (${tickExpr}Boolean((${cb})(item, idx))))`, PREC.CALL)
        }
        case 'op.agg_find': {
          const listCode = asListCode(args.a, evalFn)
          const fb = hasC ? C().code : 'null'
          const cb = renderCallbackRef(args.b, evalFn, curBindings, curIndent)
          return exprOf(
            `(arr => { for (let i = 0; i < arr.length; i++) { ${tickStmt}if ((${cb})(arr[i], i)) return arr[i]; } return ${fb}; })(${listCode})`,
            PREC.CALL
          )
        }
        case 'op.agg_find_index': {
          const listCode = asListCode(args.a, evalFn)
          if (!instrumented && inlinedHelperIds.has(args.b)) {
            return exprOf(`${listCode}.findIndex(${renderInlineCallback(args.b, curBindings, curIndent)})`, PREC.CALL)
          }
          const cb = renderCallbackRef(args.b, evalFn, curBindings, curIndent)
          return exprOf(`${listCode}.findIndex((item, idx) => (${tickExpr}Boolean((${cb})(item, idx))))`, PREC.CALL)
        }

        // 5. Group
        case 'op.group_unique': {
          needHelper('valueKey')
          const listCode = asListCode(args.a, evalFn)
          const cb = hasB ? renderCallbackRef(args.b, evalFn, curBindings, curIndent) : null
          const kExpr = hasB ? `(${cb})(arr[i], i)` : 'arr[i]'
          return exprOf(
            `(arr => { const seen = new Set(), out = []; for (let i = 0; i < arr.length; i++) { ${tickStmt}const k = valueKey(${kExpr}); if (!seen.has(k)) { seen.add(k); out.push(arr[i]); } } return out; })(${listCode})`,
            PREC.CALL
          )
        }
        case 'op.group_freq': {
          const listCode = asListCode(args.a, evalFn)
          const cb = hasB ? renderCallbackRef(args.b, evalFn, curBindings, curIndent) : null
          const kExpr = hasB ? `(${cb})(arr[i], i)` : 'arr[i]'
          return exprOf(
            `(arr => { const out = {}; for (let i = 0; i < arr.length; i++) { ${tickStmt}const k = String(${kExpr}); out[k] = (out[k] ?? 0) + 1; } return out; })(${listCode})`,
            PREC.CALL
          )
        }
        case 'op.group_by': {
          const listCode = asListCode(args.a, evalFn)
          const cb = renderCallbackRef(args.b, evalFn, curBindings, curIndent)
          return exprOf(
            `(arr => { const out = {}; for (let i = 0; i < arr.length; i++) { ${tickStmt}const k = String((${cb})(arr[i], i)); if (!Object.hasOwn(out, k)) out[k] = []; out[k].push(arr[i]); } return out; })(${listCode})`,
            PREC.CALL
          )
        }
        case 'op.record_keys':
          return exprOf(`(o => o && typeof o === "object" ? Object.keys(o) : [])(${A().code})`, PREC.CALL)
        case 'op.record_values':
          return exprOf(`(o => o && typeof o === "object" ? Object.values(o) : [])(${A().code})`, PREC.CALL)
        case 'op.record_entries':
          return exprOf(`(o => o && typeof o === "object" ? Object.entries(o) : [])(${A().code})`, PREC.CALL)

        // 6. Order
        case 'op.order_asc':
        case 'op.order_desc': {
          needHelper('compareValues')
          const listCode = asListCode(args.a, evalFn)
          const dir = op === 'op.order_desc' ? ' * -1' : ''
          if (!hasB) {
            return exprOf(
              `${listCode}.map((x, i) => (${tickExpr}{x, i})).sort((a, b) => compareValues(a.x, b.x)${dir} || a.i - b.i).map(e => e.x)`,
              PREC.CALL
            )
          }
          const cb = renderCallbackRef(args.b, evalFn, curBindings, curIndent)
          return exprOf(
            `${listCode}.map((x, i) => (${tickExpr}{x, i, k: (${cb})(x, i)})).sort((a, b) => compareValues(a.k, b.k)${dir} || a.i - b.i).map(e => e.x)`,
            PREC.CALL
          )
        }

        // 7. Combine
        case 'op.combine_concat': {
          if (!instrumented) {
            if (isProvablyString(args.a) || isProvablyString(args.b)) {
              const sa = isProvablyString(args.a) ? wrapPrec(A(), PREC.ADD) : `String(${A().code} ?? "")`
              const sb = isProvablyString(args.b) ? wrapPrec(B(), PREC.ADD + 1) : `String(${B().code} ?? "")`
              return exprOf(`${sa} + ${sb}`, PREC.ADD)
            }
            if (isProvablyArray(args.a) && isProvablyArray(args.b)) {
              return exprOf(`[...${A().code}, ...${B().code}]`, PREC.ATOM)
            }
            needHelper('toList')
            return exprOf(
              `((x, y) => typeof x === "string" || typeof y === "string" ? String(x ?? "") + String(y ?? "") : [...toList(x), ...toList(y)])(${A().code}, ${B().code})`,
              PREC.CALL
            )
          }
          needHelper('toList')
          return exprOf(
            `((x, y) => { if (typeof x === "string" || typeof y === "string") { const sx = String(x ?? ""), sy = String(y ?? ""); if (sx.length + sy.length > 262144) throw Object.assign(new Error("collection_budget_exceeded"), {code: "step_budget_exceeded"}); return sx + sy; } const lx = toList(x), ly = toList(y); if (lx.length + ly.length > 25000) throw Object.assign(new Error("collection_budget_exceeded"), {code: "step_budget_exceeded"}); return [...lx, ...ly]; })(${A().code}, ${B().code})`,
            PREC.CALL
          )
        }
        case 'op.combine_append':
          if (!instrumented) {
            return exprOf(`[...${asListCode(args.a, evalFn)}, ${B().code}]`, PREC.ATOM)
          }
          return exprOf(
            `((la, v) => { if (la.length + 1 > 25000) throw Object.assign(new Error("collection_budget_exceeded"), {code: "step_budget_exceeded"}); return [...la, v]; })(${asListCode(args.a, evalFn)}, ${B().code})`,
            PREC.CALL
          )
        case 'op.combine_prepend':
          if (!instrumented) {
            return exprOf(`[${A().code}, ...${asListCode(args.b, evalFn)}]`, PREC.ATOM)
          }
          return exprOf(
            `((v, lb) => { if (lb.length + 1 > 25000) throw Object.assign(new Error("collection_budget_exceeded"), {code: "step_budget_exceeded"}); return [v, ...lb]; })(${A().code}, ${asListCode(args.b, evalFn)})`,
            PREC.CALL
          )
        case 'op.combine_repeat': {
          if (!instrumented && isProvablyString(args.a)) {
            return exprOf(`${wrapPrec(A(), PREC.MEMBER)}.repeat(Math.max(0, Math.trunc(Number(${B().code}))))`, PREC.CALL)
          }
          needHelper('toList')
          const capGuard = instrumented
            ? 'if (t > 25000) throw Object.assign(new Error("collection_budget_exceeded"), {code: "step_budget_exceeded"}); '
            : ''
          const strCap = instrumented
            ? 'if (s.length * t > 262144) throw Object.assign(new Error("collection_budget_exceeded"), {code: "step_budget_exceeded"}); '
            : ''
          const arrCap = instrumented
            ? 'if (b.length * t > 25000) throw Object.assign(new Error("collection_budget_exceeded"), {code: "step_budget_exceeded"}); '
            : ''
          return exprOf(
            `((s, n) => { const t = Math.max(0, Math.trunc(Number(n))); ${capGuard}if (typeof s === "string") { ${strCap}return s.repeat(t); } const b = toList(s), out = []; ${arrCap}for (let i = 0; i < t; i++) { ${tickStmt}out.push(...b); } return out; })(${A().code}, ${B().code})`,
            PREC.CALL
          )
        }
        case 'op.combine_zip': {
          const l1Code = asListCode(args.a, evalFn)
          const l2Code = asListCode(args.b, evalFn)
          const cb = hasC ? renderCallbackRef(args.c, evalFn, curBindings, curIndent) : null
          const pairExpr = hasC ? `(${cb})(l1[i], l2[i], i)` : '[l1[i], l2[i]]'
          return exprOf(
            `((l1, l2) => { const n = Math.min(l1.length, l2.length), out = []; for (let i = 0; i < n; i++) { ${tickStmt}out.push(${pairExpr}); } return out; })(${l1Code}, ${l2Code})`,
            PREC.CALL
          )
        }
        case 'op.combine_intersect': {
          needHelper('valueKey')
          const l1Code = asListCode(args.a, evalFn)
          const l2Code = asListCode(args.b, evalFn)
          return exprOf(
            `((l1, l2) => { const s2 = new Set(l2.map(valueKey)), seen = new Set(), out = []; for (const x of l1) { ${tickStmt}const k = valueKey(x); if (s2.has(k) && !seen.has(k)) { seen.add(k); out.push(x); } } return out; })(${l1Code}, ${l2Code})`,
            PREC.CALL
          )
        }
        case 'op.combine_union': {
          needHelper('valueKey')
          const l1Code = asListCode(args.a, evalFn)
          const l2Code = asListCode(args.b, evalFn)
          return exprOf(
            `((l1, l2) => { const seen = new Set(), out = []; for (const x of [...l1, ...l2]) { ${tickStmt}const k = valueKey(x); if (!seen.has(k)) { seen.add(k); out.push(x); } } return out; })(${l1Code}, ${l2Code})`,
            PREC.CALL
          )
        }
        case 'op.combine_diff': {
          needHelper('valueKey')
          const l1Code = asListCode(args.a, evalFn)
          const l2Code = asListCode(args.b, evalFn)
          return exprOf(
            `((l1, l2) => { const s2 = new Set(l2.map(valueKey)); return l1.filter(x => (${tickExpr}!s2.has(valueKey(x)))); })(${l1Code}, ${l2Code})`,
            PREC.CALL
          )
        }
        case 'op.combine_contains': {
          if (isProvablyString(args.a)) {
            return exprOf(`${wrapPrec(A(), PREC.MEMBER)}.includes(String(${B().code} ?? ""))`, PREC.CALL)
          }
          needHelper('isEqual')
          return exprOf(
            `((s, v) => typeof s === "string" ? s.includes(String(v ?? "")) : Array.isArray(s) ? s.some(x => isEqual(x, v)) : Boolean(s && typeof s === "object" && Object.hasOwn(s, String(v))))(${A().code}, ${B().code})`,
            PREC.CALL
          )
        }
        case 'op.combine_index_of': {
          if (isProvablyString(args.a)) {
            return exprOf(`${wrapPrec(A(), PREC.MEMBER)}.indexOf(String(${B().code} ?? ""))`, PREC.CALL)
          }
          needHelper('isEqual')
          return exprOf(
            `((s, v) => typeof s === "string" ? s.indexOf(String(v ?? "")) : Array.isArray(s) ? s.findIndex(x => isEqual(x, v)) : -1)(${A().code}, ${B().code})`,
            PREC.CALL
          )
        }
        case 'op.combine_count_val': {
          needHelper('isEqual')
          needHelper('toList')
          return exprOf(
            `((s, v) => { if (typeof s === "string") { const nd = String(v ?? ""); if (!nd) return 0; let c = 0, p = 0; while ((p = s.indexOf(nd, p)) !== -1) { ${tickStmt}c++; p += nd.length; } return c; } let c = 0; for (const x of toList(s)) { ${tickStmt}if (isEqual(x, v)) c++; } return c; })(${A().code}, ${B().code})`,
            PREC.CALL
          )
        }

        // 8. Compute
        case 'op.arith_add': {
          if (usesBigInt) {
            return exprOf(
              `((x, y) => typeof x === "bigint" || typeof y === "bigint" ? BigInt(x) + BigInt(y) : Number(x) + Number(y))(${A().code}, ${B().code})`,
              PREC.CALL
            )
          }
          const ae = A()
          const be = B()
          const lhs = isProvablyNumber(args.a) || isProvablyBool(args.a) ? wrapPrec(ae, PREC.ADD) : `Number(${ae.code})`
          const rhs = isProvablyNumber(args.b) || isProvablyBool(args.b) ? wrapPrec(be, PREC.ADD + 1) : `Number(${be.code})`
          return exprOf(`${lhs} + ${rhs}`, PREC.ADD)
        }
        case 'op.arith_sub': {
          if (usesBigInt) {
            return exprOf(
              `((x, y) => typeof x === "bigint" || typeof y === "bigint" ? BigInt(x) - BigInt(y) : Number(x) - Number(y))(${A().code}, ${B().code})`,
              PREC.CALL
            )
          }
          return exprOf(`${wrapPrec(A(), PREC.ADD)} - ${wrapPrec(B(), PREC.ADD + 1)}`, PREC.ADD)
        }
        case 'op.arith_mul': {
          if (usesBigInt) {
            return exprOf(
              `((x, y) => typeof x === "bigint" || typeof y === "bigint" ? BigInt(x) * BigInt(y) : Number(x) * Number(y))(${A().code}, ${B().code})`,
              PREC.CALL
            )
          }
          return exprOf(`${wrapPrec(A(), PREC.MUL)} * ${wrapPrec(B(), PREC.MUL + 1)}`, PREC.MUL)
        }
        case 'op.arith_div':
          return exprOf(`${wrapPrec(A(), PREC.MUL)} / ${wrapPrec(B(), PREC.MUL + 1)}`, PREC.MUL)
        case 'op.arith_idiv': {
          if (usesBigInt) {
            return exprOf(
              `((x, y) => typeof x === "bigint" || typeof y === "bigint" ? BigInt(x) / BigInt(y) : Math.floor(Number(x) / Number(y)))(${A().code}, ${B().code})`,
              PREC.CALL
            )
          }
          return exprOf(`Math.floor(${wrapPrec(A(), PREC.MUL)} / ${wrapPrec(B(), PREC.MUL + 1)})`, PREC.CALL)
        }
        case 'op.arith_mod': {
          if (usesBigInt) {
            return exprOf(
              `((x, y) => typeof x === "bigint" || typeof y === "bigint" ? ((BigInt(x) % BigInt(y)) + BigInt(y)) % BigInt(y) : ((Number(x) % Number(y)) + Number(y)) % Number(y))(${A().code}, ${B().code})`,
              PREC.CALL
            )
          }
          const ac = wrapPrec(A(), PREC.MUL)
          const bc = wrapPrec(B(), PREC.MUL + 1)
          const bcAdd = wrapPrec(B(), PREC.ADD + 1)
          return exprOf(`((${ac} % ${bc}) + ${bcAdd}) % ${bc}`, PREC.MUL)
        }
        case 'op.arith_rem': {
          if (usesBigInt) {
            return exprOf(
              `((x, y) => typeof x === "bigint" || typeof y === "bigint" ? BigInt(x) % BigInt(y) : Number(x) % Number(y))(${A().code}, ${B().code})`,
              PREC.CALL
            )
          }
          return exprOf(`${wrapPrec(A(), PREC.MUL)} % ${wrapPrec(B(), PREC.MUL + 1)}`, PREC.MUL)
        }
        case 'op.arith_pow': {
          if (usesBigInt) {
            return exprOf(
              `((x, y) => typeof x === "bigint" || typeof y === "bigint" ? BigInt(x) ** BigInt(y) : Number(x) ** Number(y))(${A().code}, ${B().code})`,
              PREC.CALL
            )
          }
          // Right-associative in JS (`a ** b ** c`), and unary `-x` cannot appear unparenthesized on LHS of `**`!
          const ae = A()
          const lhs = ae.prec <= PREC.UNARY && ae.prec !== PREC.ATOM && ae.prec !== PREC.CALL && ae.prec !== PREC.MEMBER
            ? `(${ae.code})`
            : wrapPrec(ae, PREC.EXP + 1)
          return exprOf(`${lhs} ** ${wrapPrec(B(), PREC.EXP)}`, PREC.EXP)
        }
        case 'op.arith_neg':
          return usesBigInt
            ? exprOf(`(v => typeof v === "bigint" ? -v : -Number(v))(${A().code})`, PREC.CALL)
            : exprOf(`-(${A().code})`, PREC.UNARY)
        case 'op.arith_abs':
          return usesBigInt
            ? exprOf(`(v => typeof v === "bigint" ? (v < 0n ? -v : v) : Math.abs(Number(v)))(${A().code})`, PREC.CALL)
            : exprOf(`Math.abs(${A().code})`, PREC.CALL)

        case 'op.math_floor':
          return exprOf(`Math.floor(${A().code})`, PREC.CALL)
        case 'op.math_ceil':
          return exprOf(`Math.ceil(${A().code})`, PREC.CALL)
        case 'op.math_round':
          return exprOf(`Math.round(${A().code})`, PREC.CALL)
        case 'op.math_trunc':
          return exprOf(`Math.trunc(${A().code})`, PREC.CALL)
        case 'op.math_sqrt':
          return exprOf(`Math.sqrt(${A().code})`, PREC.CALL)
        case 'op.math_min2':
          return exprOf(`Math.min(${A().code}, ${B().code})`, PREC.CALL)
        case 'op.math_max2':
          return exprOf(`Math.max(${A().code}, ${B().code})`, PREC.CALL)
        case 'op.math_gcd':
          needHelper('gcd')
          return exprOf(`gcd(${A().code}, ${B().code})`, PREC.CALL)
        case 'op.math_lcm':
          needHelper('gcd')
          return exprOf(
            `((x, y) => { const ax = Math.abs(Math.trunc(Number(x))), ay = Math.abs(Math.trunc(Number(y))); return ax === 0 || ay === 0 ? 0 : (ax / gcd(ax, ay)) * ay; })(${A().code}, ${B().code})`,
            PREC.CALL
          )
        case 'op.math_sin':
          return exprOf(`Math.sin(${A().code})`, PREC.CALL)
        case 'op.math_cos':
          return exprOf(`Math.cos(${A().code})`, PREC.CALL)
        case 'op.math_tan':
          return exprOf(`Math.tan(${A().code})`, PREC.CALL)
        case 'op.math_asin':
          return exprOf(`Math.asin(${A().code})`, PREC.CALL)
        case 'op.math_acos':
          return exprOf(`Math.acos(${A().code})`, PREC.CALL)
        case 'op.math_atan2':
          return exprOf(`Math.atan2(${A().code}, ${B().code})`, PREC.CALL)
        case 'op.math_hypot':
          return exprOf(`Math.hypot(${A().code}, ${B().code})`, PREC.CALL)
        case 'op.math_log':
          return exprOf(`Math.log(${A().code})`, PREC.CALL)
        case 'op.math_log2':
          return exprOf(`Math.log2(${A().code})`, PREC.CALL)
        case 'op.math_log10':
          return exprOf(`Math.log10(${A().code})`, PREC.CALL)
        case 'op.math_exp':
          return exprOf(`Math.exp(${A().code})`, PREC.CALL)
        case 'op.math_sign':
          return exprOf(`Math.sign(${A().code})`, PREC.CALL)

        case 'op.bit_and':
          return exprOf(`${wrapPrec(A(), PREC.BIT_AND)} & ${wrapPrec(B(), PREC.BIT_AND + 1)}`, PREC.BIT_AND)
        case 'op.bit_or':
          return exprOf(`${wrapPrec(A(), PREC.BIT_OR)} | ${wrapPrec(B(), PREC.BIT_OR + 1)}`, PREC.BIT_OR)
        case 'op.bit_xor':
          return exprOf(`${wrapPrec(A(), PREC.BIT_XOR)} ^ ${wrapPrec(B(), PREC.BIT_XOR + 1)}`, PREC.BIT_XOR)
        case 'op.bit_not':
          return exprOf(`~${wrapPrec(A(), PREC.UNARY)}`, PREC.UNARY)
        case 'op.bit_shl':
          return exprOf(`${wrapPrec(A(), PREC.SHIFT)} << ${wrapPrec(B(), PREC.SHIFT + 1)}`, PREC.SHIFT)
        case 'op.bit_shr':
          return exprOf(`${wrapPrec(A(), PREC.SHIFT)} >> ${wrapPrec(B(), PREC.SHIFT + 1)}`, PREC.SHIFT)
        case 'op.bit_ushr':
          return exprOf(`${wrapPrec(A(), PREC.SHIFT)} >>> ${wrapPrec(B(), PREC.SHIFT + 1)}`, PREC.SHIFT)
        case 'op.bit_popcount':
          return exprOf(
            `(v => { let x = Math.abs(Math.trunc(Number(v))), c = 0; while (x > 0) { ${tickStmt}c += x & 1; x = Math.floor(x / 2); } return c; })(${A().code})`,
            PREC.CALL
          )

        case 'op.cmp_eq':
        case 'op.cmp_neq': {
          const isEq = op === 'op.cmp_eq'
          if (isProvablyIntOrBoolOrStrOrNull(args.a) && isProvablyIntOrBoolOrStrOrNull(args.b)) {
            return exprOf(`${wrapPrec(A(), PREC.EQ)} ${isEq ? '===' : '!=='} ${wrapPrec(B(), PREC.EQ + 1)}`, PREC.EQ)
          }
          needHelper('isEqual')
          return isEq
            ? exprOf(`isEqual(${A().code}, ${B().code})`, PREC.CALL)
            : exprOf(`!isEqual(${A().code}, ${B().code})`, PREC.UNARY)
        }
        case 'op.cmp_lt':
        case 'op.cmp_lte':
        case 'op.cmp_gt':
        case 'op.cmp_gte': {
          const sym =
            op === 'op.cmp_lt' ? '<' : op === 'op.cmp_lte' ? '<=' : op === 'op.cmp_gt' ? '>' : '>='
          if (
            (isProvablyNumber(args.a) && isProvablyNumber(args.b)) ||
            (isProvablyString(args.a) && isProvablyString(args.b))
          ) {
            return exprOf(`${wrapPrec(A(), PREC.CMP)} ${sym} ${wrapPrec(B(), PREC.CMP + 1)}`, PREC.CMP)
          }
          needHelper('compareValues')
          return exprOf(`compareValues(${A().code}, ${B().code}) ${sym} 0`, PREC.CMP)
        }

        case 'op.logic_and': {
          const lhs = isProvablyBool(args.a) ? wrapPrec(A(), PREC.AND) : `Boolean(${A().code})`
          const rhs = isProvablyBool(args.b) ? wrapPrec(B(), PREC.AND + 1) : `Boolean(${B().code})`
          return exprOf(`${lhs} && ${rhs}`, PREC.AND)
        }
        case 'op.logic_or': {
          const lhs = isProvablyBool(args.a) ? wrapPrec(A(), PREC.OR) : `Boolean(${A().code})`
          const rhs = isProvablyBool(args.b) ? wrapPrec(B(), PREC.OR + 1) : `Boolean(${B().code})`
          return exprOf(`${lhs} || ${rhs}`, PREC.OR)
        }
        case 'op.logic_not':
          return exprOf(`!${wrapPrec(A(), PREC.UNARY)}`, PREC.UNARY)

        case 'op.type_is_int':
          return exprOf(`(v => typeof v === "bigint" || (typeof v === "number" && Number.isInteger(v)))(${A().code})`, PREC.CALL)
        case 'op.type_is_num':
          return exprOf(`(v => typeof v === "number" && Number.isFinite(v))(${A().code})`, PREC.CALL)
        case 'op.type_is_str':
          return exprOf(`typeof ${wrapPrec(A(), PREC.UNARY)} === "string"`, PREC.EQ)
        case 'op.type_is_bool':
          return exprOf(`typeof ${wrapPrec(A(), PREC.UNARY)} === "boolean"`, PREC.EQ)
        case 'op.type_is_list':
          return exprOf(`Array.isArray(${A().code})`, PREC.CALL)
        case 'op.type_is_record':
          return exprOf(`(v => Boolean(v && typeof v === "object" && !Array.isArray(v)))(${A().code})`, PREC.CALL)
        case 'op.type_is_null':
          return exprOf(`(${wrapPrec(A(), PREC.EQ)} === null || ${wrapPrec(A(), PREC.EQ)} === undefined)`, PREC.OR)

        case 'op.str_starts_with': {
          const sc = isProvablyString(args.a) ? wrapPrec(A(), PREC.MEMBER) : `String(${A().code} ?? "")`
          return exprOf(`${sc}.startsWith(String(${B().code} ?? ""))`, PREC.CALL)
        }
        case 'op.str_ends_with': {
          const sc = isProvablyString(args.a) ? wrapPrec(A(), PREC.MEMBER) : `String(${A().code} ?? "")`
          return exprOf(`${sc}.endsWith(String(${B().code} ?? ""))`, PREC.CALL)
        }
        case 'op.str_is_digit':
          return exprOf(`/^\\d+$/.test(String(${A().code} ?? ""))`, PREC.CALL)
        case 'op.str_is_alpha':
          return exprOf(`/^[A-Za-z]+$/.test(String(${A().code} ?? ""))`, PREC.CALL)
        case 'op.str_is_alnum':
          return exprOf(`/^[A-Za-z0-9]+$/.test(String(${A().code} ?? ""))`, PREC.CALL)
        case 'op.str_is_space':
          return exprOf(`/^\\s+$/.test(String(${A().code} ?? ""))`, PREC.CALL)
        case 'op.str_is_upper':
          return exprOf(`(s => s.length > 0 && /[A-Z]/.test(s) && s === s.toUpperCase())(String(${A().code} ?? ""))`, PREC.CALL)
        case 'op.str_is_lower':
          return exprOf(`(s => s.length > 0 && /[a-z]/.test(s) && s === s.toLowerCase())(String(${A().code} ?? ""))`, PREC.CALL)
        case 'op.regex_test': {
          const fl = hasC ? `String(${C().code} ?? "").replace(/[^gimsuy]/g, "")` : '""'
          return exprOf(`new RegExp(String(${B().code} ?? ""), ${fl}).test(String(${A().code} ?? ""))`, PREC.CALL)
        }

        case 'op.call': {
          const callArgs = []
          if (hasB) callArgs.push(B().code)
          if (hasC) callArgs.push(C().code)
          const callee = fnNames.has(args.a) ? fnNames.get(args.a) : `(${A().code})`
          return exprOf(`${callee}(${callArgs.join(', ')})`, PREC.CALL)
        }
        case 'op.call_args': {
          const callee = fnNames.has(args.a) ? fnNames.get(args.a) : `(${A().code})`
          const argListNode = !curBindings.has(args.b) ? fnNodeMap.get(args.b) : null
          if (argListNode && argListNode.op === 'op.list_make') {
            const directArgs = []
            for (const sk of ['a', 'b', 'c']) {
              if (argListNode.args[sk] && argListNode.args[sk] !== 'arg.none') {
                directArgs.push(evalFn(argListNode.args[sk]).code)
              }
            }
            return exprOf(`${callee}(${directArgs.join(', ')})`, PREC.CALL)
          }
          return exprOf(`${callee}(...${asListCode(args.b, evalFn)})`, PREC.CALL)
        }

        case 'op.branch_if':
          return exprOf(
            `${wrapPrec(A(), PREC.TERNARY + 1)} ? ${wrapPrec(B(), PREC.TERNARY)} : ${wrapPrec(C(), PREC.TERNARY)}`,
            PREC.TERNARY
          )

        // 10. Iterate
        case 'op.iter_range':
          needHelper('range')
          if (!hasB) return exprOf(`range(${A().code})`, PREC.CALL)
          if (!hasC) return exprOf(`range(${A().code}, ${B().code}, true)`, PREC.CALL)
          return exprOf(`range(${A().code}, ${B().code}, true, ${C().code}, true)`, PREC.CALL)
        case 'op.iter_fold': {
          const listCode = asListCode(args.a, evalFn)
          const cb = renderCallbackRef(args.b, evalFn, curBindings, curIndent)
          return exprOf(
            `${listCode}.reduce((acc, item, idx) => (${tickExpr}(${cb})(acc, item, idx)), ${C().code})`,
            PREC.CALL
          )
        }
        case 'op.iter_while': {
          const condCb = renderCallbackRef(args.b, evalFn, curBindings, curIndent)
          const stepCb = renderCallbackRef(args.c, evalFn, curBindings, curIndent)
          return exprOf(
            `(initState => { let state = initState; while ((${condCb})(state)) { ${tickStmt}state = (${stepCb})(state); } return state; })(${A().code})`,
            PREC.CALL
          )
        }

        default:
          throw new Error(`exporter_unhandled_op:${op}`)
      }
    }

    const stmts = []
    if (instrumented) stmts.push(`${indent}__tick();`)
    const bindings = new Map()
    flushReadyNestedHelpers(stmts, bindings, indent)
    emitTargetWithMode(retNode.args.a, {kind: 'return'}, stmts, bindings, indent)
    return stmts.join('\n')
  }

  const entryParams = (paramsByFn.get(entryFn.id) ?? [])
    .sort((a, b) => a.index - b.index)
    .map(p => paramNames.get(p.id))
  const entryName = fnNames.get(entryFn.id)
  const entryBody = compileFunctionBody(entryFn, '  ')
  const exportPrefix = esModule ? 'export ' : ''
  const entryBlock = `${exportPrefix}function ${entryName}(${entryParams.join(', ')}) {\n${entryBody}\n}`

  const helperDecls = buildCleanHelperDeclarations(neededHelpers, instrumented)
  const parts = []
  if (helperDecls.length > 0) parts.push(helperDecls.join('\n\n'))
  parts.push(entryBlock)
  const code = parts.join('\n\n') + '\n'
  const modPath = prog.modulePath || 'src/solution.mjs'

  return {
    ok: true,
    entryName,
    modulePath: modPath,
    code,
    files: {[modPath]: code}
  }
}
