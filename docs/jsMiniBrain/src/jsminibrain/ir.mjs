// Typed SOPLang Program Graph & Structural Edit Semantics (`src/jsminibrain/ir.mjs`) — jsMiniBrain.md §3 & §4.
// Browser-safe ES module (zero `node:` imports, zero open-class word lists).
//
// Holds the live project representation inside `sessionState.program` with stable handles:
//   - `@fn.1`, `@fn.2`, ...   (`js.fn` — entry or helper/recursive functions)
//   - `@var.1`, `@var.2`, ... (`js.param` — scoped typed parameters / lambda arguments)
//   - `@node.1`, `@node.2`, ... (`js.node` — typed expressions across pure core & 10 reusable library families)
//   - `@chk.last`, `@obs.*`, `@mis.*` (`js.check`, `js.trace`, `js.mismatch` — observed execution feedback)
// Keeps instructor names out of policy wires (`jsMiniBrain.md §3`).

import {wire, str, atom, ref} from '../vsa/wires.mjs'

export const JS_TYPES = Object.freeze([
  'type.any',
  'type.int',
  'type.num',
  'type.str',
  'type.bool',
  'type.null',
  'type.list',
  'type.record',
  'type.fn'
])

export const JS_FN_KINDS = Object.freeze(['fnkind.entry', 'fnkind.helper'])
export const JS_SLOTS = Object.freeze(['slot.a', 'slot.b', 'slot.c'])

export const JS_QKINDS = Object.freeze([
  'qkind.ambiguous_order',
  'qkind.missing_example',
  'qkind.input_shape',
  'qkind.duplicate_policy',
  'qkind.conflict_example'
])

export const JS_KB_DOMAINS = Object.freeze([
  'kbdom.all',
  'kbdom.collection',
  'kbdom.string',
  'kbdom.number',
  'kbdom.math',
  'kbdom.graph',
  'kbdom.record'
])

// Closed structural primitive constant handles (`js.const`) — strictly universal primitives (`0, 1, 2, -1, 10, 0.5, pi, booleans, null, "", " ", [], {}`).
// Arbitrary numbers, BigInts, strings, arrays, and records from the request or edits ALWAYS flow through typed `@code.*` (`code.span`) and `@lit.*` (`js.literal`) SOPLang wires!
export const JS_CONST_DEFS = Object.freeze([
  {id: 'const.0', ptype: 'type.int', value: 0, label: '0'},
  {id: 'const.1', ptype: 'type.int', value: 1, label: '1'},
  {id: 'const.2', ptype: 'type.int', value: 2, label: '2'},
  {id: 'const.3', ptype: 'type.int', value: 3, label: '3'},
  {id: 'const.neg1', ptype: 'type.int', value: -1, label: '-1'},
  {id: 'const.10', ptype: 'type.int', value: 10, label: '10'},
  {id: 'const.100', ptype: 'type.int', value: 100, label: '100'},
  {id: 'const.half', ptype: 'type.num', value: 0.5, label: '0.5'},
  {id: 'const.pi', ptype: 'type.num', value: Math.PI, label: 'Math.PI'},
  {id: 'const.true', ptype: 'type.bool', value: true, label: 'true'},
  {id: 'const.false', ptype: 'type.bool', value: false, label: 'false'},
  {id: 'const.null', ptype: 'type.null', value: null, label: 'null'},
  {id: 'const.empty_str', ptype: 'type.str', value: '', label: '""'},
  {id: 'const.space_str', ptype: 'type.str', value: ' ', label: '" "'},
  {id: 'const.comma_str', ptype: 'type.str', value: ',', label: '","'},
  {id: 'const.dot_str', ptype: 'type.str', value: '.', label: '"."'},
  {id: 'const.dash_str', ptype: 'type.str', value: '-', label: '"-"'},
  {id: 'const.under_str', ptype: 'type.str', value: '_', label: '"_"'},
  {id: 'const.newline_str', ptype: 'type.str', value: '\n', label: '"\\n"'},
  {id: 'const.empty_list', ptype: 'type.list', value: Object.freeze([]), label: '[]'},
  {id: 'const.empty_rec', ptype: 'type.record', value: Object.freeze({}), label: '{}'}
])

export const JS_CONST_BY_ID = new Map(JS_CONST_DEFS.map(c => [c.id, c]))

// 1-to-1 namespace dialect bridge between `soplang-nlu` (`js-ir.<type>`) and dotted runtime/wirevm wire names.
export const JS_IR_WIREVM_TYPE_BRIDGE = Object.freeze({
  'js-ir.module': 'js.module',
  'js-ir.fn': 'js.fn',
  'js-ir.param': 'js.param',
  'js-ir.const_prim': 'js.const',
  'js-ir.literal': 'js.literal',
  'js-ir.node': 'js.node',
  'js-ir.native': 'js.native',
  'js-ir.return': 'js.return',
  'js-ir.code_span': 'code.span',
  'js-ir.spec_in': 'spec.in',
  'js-ir.spec_out': 'spec.out',
  'js-ir.spec_constraint': 'spec.cond',
  'js-ir.spec_ex': 'spec.ex',
  'js-ir.check': 'js.check',
  'js-ir.trace': 'js.trace',
  'js-ir.mismatch': 'js.mismatch',
  'js-ir.wm_deduction': 'wm.js.deduction',
  'js-ir.wm_doubt': 'wm.js.doubt',
  'js-ir.wm_summary': 'wm.js.summary'
})

// Pure core + 10 reusable library families (`jsMiniBrain.md §3`).
// `req` = minimum required operand slots (`0..3`); `max` = maximum active operand slots (`0..3`).
export const JS_OP_SPECS = Object.freeze({
  // Core values & constructors
  'op.lit': {family: 'compute', req: 1, max: 1, out: 'type.any'},
  'op.list_make': {family: 'combine', req: 0, max: 3, out: 'type.list'},
  'op.record_empty': {family: 'group', req: 0, max: 0, out: 'type.record'},
  'op.record_set': {family: 'group', req: 3, max: 3, out: 'type.record'},
  'op.return': {family: 'compute', req: 1, max: 1, out: 'type.any'},

  // 1. Select family
  'op.select_len': {family: 'select', req: 1, max: 1, out: 'type.int'},
  'op.select_at': {family: 'select', req: 2, max: 3, out: 'type.any'},
  'op.select_rank': {family: 'select', req: 2, max: 3, out: 'type.any'},
  'op.select_first': {family: 'select', req: 1, max: 2, out: 'type.any'},
  'op.select_last': {family: 'select', req: 1, max: 2, out: 'type.any'},
  'op.select_slice': {family: 'select', req: 2, max: 3, out: 'type.any'},
  'op.select_step': {family: 'select', req: 2, max: 2, out: 'type.any'},
  'op.select_field': {family: 'select', req: 2, max: 3, out: 'type.any'},
  'op.regex_match_all': {family: 'select', req: 2, max: 3, out: 'type.list'},

  // 2. Transform family
  'op.transform_map': {family: 'transform', req: 2, max: 2, out: 'type.list'},
  'op.transform_flat': {family: 'transform', req: 1, max: 2, out: 'type.list'},
  'op.list_reverse': {family: 'transform', req: 1, max: 1, out: 'type.list'},
  'op.list_set': {family: 'transform', req: 3, max: 3, out: 'type.list'},
  'op.str_reverse': {family: 'transform', req: 1, max: 1, out: 'type.str'},
  'op.str_lower': {family: 'transform', req: 1, max: 1, out: 'type.str'},
  'op.str_upper': {family: 'transform', req: 1, max: 1, out: 'type.str'},
  'op.str_trim': {family: 'transform', req: 1, max: 1, out: 'type.str'},
  'op.str_split': {family: 'transform', req: 1, max: 2, out: 'type.list'},
  'op.str_chars': {family: 'transform', req: 1, max: 1, out: 'type.list'},
  'op.str_join': {family: 'transform', req: 1, max: 2, out: 'type.str'},
  'op.str_replace': {family: 'transform', req: 3, max: 3, out: 'type.str'},
  'op.regex_replace': {family: 'transform', req: 3, max: 3, out: 'type.str'},
  'op.char_code': {family: 'transform', req: 1, max: 1, out: 'type.int'},
  'op.from_char_code': {family: 'transform', req: 1, max: 1, out: 'type.str'},
  'op.to_str': {family: 'transform', req: 1, max: 2, out: 'type.str'},
  'op.to_num': {family: 'transform', req: 1, max: 1, out: 'type.num'},
  'op.to_int': {family: 'transform', req: 1, max: 2, out: 'type.int'},
  'op.to_bigint': {family: 'transform', req: 1, max: 1, out: 'type.int'},

  // 3. Filter family
  'op.filter_keep': {family: 'filter', req: 2, max: 2, out: 'type.list'},
  'op.filter_reject': {family: 'filter', req: 2, max: 2, out: 'type.list'},

  // 4. Aggregate family
  'op.agg_count': {family: 'aggregate', req: 1, max: 2, out: 'type.int'},
  'op.agg_sum': {family: 'aggregate', req: 1, max: 3, out: 'type.num'},
  'op.agg_product': {family: 'aggregate', req: 1, max: 3, out: 'type.num'},
  'op.agg_avg': {family: 'aggregate', req: 1, max: 2, out: 'type.num'},
  'op.agg_min': {family: 'aggregate', req: 1, max: 3, out: 'type.any'},
  'op.agg_max': {family: 'aggregate', req: 1, max: 3, out: 'type.any'},
  'op.agg_every': {family: 'aggregate', req: 2, max: 2, out: 'type.bool'},
  'op.agg_some': {family: 'aggregate', req: 2, max: 2, out: 'type.bool'},
  'op.agg_find': {family: 'aggregate', req: 2, max: 3, out: 'type.any'},
  'op.agg_find_index': {family: 'aggregate', req: 2, max: 2, out: 'type.int'},

  // 5. Group family
  'op.group_unique': {family: 'group', req: 1, max: 2, out: 'type.list'},
  'op.group_freq': {family: 'group', req: 1, max: 2, out: 'type.record'},
  'op.group_by': {family: 'group', req: 2, max: 2, out: 'type.record'},
  'op.record_keys': {family: 'group', req: 1, max: 1, out: 'type.list'},
  'op.record_values': {family: 'group', req: 1, max: 1, out: 'type.list'},
  'op.record_entries': {family: 'group', req: 1, max: 1, out: 'type.list'},

  // 6. Order family
  'op.order_asc': {family: 'order', req: 1, max: 2, out: 'type.list'},
  'op.order_desc': {family: 'order', req: 1, max: 2, out: 'type.list'},

  // 7. Combine family
  'op.combine_concat': {family: 'combine', req: 2, max: 2, out: 'type.any'},
  'op.combine_append': {family: 'combine', req: 2, max: 2, out: 'type.list'},
  'op.combine_prepend': {family: 'combine', req: 2, max: 2, out: 'type.list'},
  'op.combine_repeat': {family: 'combine', req: 2, max: 2, out: 'type.any'},
  'op.combine_zip': {family: 'combine', req: 2, max: 3, out: 'type.list'},
  'op.combine_intersect': {family: 'combine', req: 2, max: 2, out: 'type.list'},
  'op.combine_union': {family: 'combine', req: 2, max: 2, out: 'type.list'},
  'op.combine_diff': {family: 'combine', req: 2, max: 2, out: 'type.list'},
  'op.combine_contains': {family: 'combine', req: 2, max: 2, out: 'type.bool'},
  'op.combine_index_of': {family: 'combine', req: 2, max: 2, out: 'type.int'},
  'op.combine_count_val': {family: 'combine', req: 2, max: 2, out: 'type.int'},

  // 8. Compute family (arithmetic, math, bitwise, comparisons, logic, type predicates, calls)
  'op.arith_add': {family: 'compute', req: 2, max: 2, out: 'type.num'},
  'op.arith_sub': {family: 'compute', req: 2, max: 2, out: 'type.num'},
  'op.arith_mul': {family: 'compute', req: 2, max: 2, out: 'type.num'},
  'op.arith_div': {family: 'compute', req: 2, max: 2, out: 'type.num'},
  'op.arith_idiv': {family: 'compute', req: 2, max: 2, out: 'type.int'},
  'op.arith_mod': {family: 'compute', req: 2, max: 2, out: 'type.int'},
  'op.arith_rem': {family: 'compute', req: 2, max: 2, out: 'type.num'},
  'op.arith_pow': {family: 'compute', req: 2, max: 2, out: 'type.num'},
  'op.arith_neg': {family: 'compute', req: 1, max: 1, out: 'type.num'},
  'op.arith_abs': {family: 'compute', req: 1, max: 1, out: 'type.num'},
  'op.math_floor': {family: 'compute', req: 1, max: 1, out: 'type.int'},
  'op.math_ceil': {family: 'compute', req: 1, max: 1, out: 'type.int'},
  'op.math_round': {family: 'compute', req: 1, max: 1, out: 'type.int'},
  'op.math_trunc': {family: 'compute', req: 1, max: 1, out: 'type.int'},
  'op.math_sqrt': {family: 'compute', req: 1, max: 1, out: 'type.num'},
  'op.math_min2': {family: 'compute', req: 2, max: 2, out: 'type.num'},
  'op.math_max2': {family: 'compute', req: 2, max: 2, out: 'type.num'},
  'op.math_gcd': {family: 'compute', req: 2, max: 2, out: 'type.int'},
  'op.math_lcm': {family: 'compute', req: 2, max: 2, out: 'type.int'},
  'op.math_sin': {family: 'compute', req: 1, max: 1, out: 'type.num'},
  'op.math_cos': {family: 'compute', req: 1, max: 1, out: 'type.num'},
  'op.math_tan': {family: 'compute', req: 1, max: 1, out: 'type.num'},
  'op.math_asin': {family: 'compute', req: 1, max: 1, out: 'type.num'},
  'op.math_acos': {family: 'compute', req: 1, max: 1, out: 'type.num'},
  'op.math_atan2': {family: 'compute', req: 2, max: 2, out: 'type.num'},
  'op.math_hypot': {family: 'compute', req: 2, max: 2, out: 'type.num'},
  'op.math_log': {family: 'compute', req: 1, max: 1, out: 'type.num'},
  'op.math_log2': {family: 'compute', req: 1, max: 1, out: 'type.num'},
  'op.math_log10': {family: 'compute', req: 1, max: 1, out: 'type.num'},
  'op.math_exp': {family: 'compute', req: 1, max: 1, out: 'type.num'},
  'op.math_sign': {family: 'compute', req: 1, max: 1, out: 'type.int'},
  'op.bit_and': {family: 'compute', req: 2, max: 2, out: 'type.int'},
  'op.bit_or': {family: 'compute', req: 2, max: 2, out: 'type.int'},
  'op.bit_xor': {family: 'compute', req: 2, max: 2, out: 'type.int'},
  'op.bit_not': {family: 'compute', req: 1, max: 1, out: 'type.int'},
  'op.bit_shl': {family: 'compute', req: 2, max: 2, out: 'type.int'},
  'op.bit_shr': {family: 'compute', req: 2, max: 2, out: 'type.int'},
  'op.bit_ushr': {family: 'compute', req: 2, max: 2, out: 'type.int'},
  'op.bit_popcount': {family: 'compute', req: 1, max: 1, out: 'type.int'},
  'op.cmp_eq': {family: 'compute', req: 2, max: 2, out: 'type.bool'},
  'op.cmp_neq': {family: 'compute', req: 2, max: 2, out: 'type.bool'},
  'op.cmp_lt': {family: 'compute', req: 2, max: 2, out: 'type.bool'},
  'op.cmp_lte': {family: 'compute', req: 2, max: 2, out: 'type.bool'},
  'op.cmp_gt': {family: 'compute', req: 2, max: 2, out: 'type.bool'},
  'op.cmp_gte': {family: 'compute', req: 2, max: 2, out: 'type.bool'},
  'op.logic_and': {family: 'compute', req: 2, max: 2, out: 'type.bool'},
  'op.logic_or': {family: 'compute', req: 2, max: 2, out: 'type.bool'},
  'op.logic_not': {family: 'compute', req: 1, max: 1, out: 'type.bool'},
  'op.type_is_int': {family: 'compute', req: 1, max: 1, out: 'type.bool'},
  'op.type_is_num': {family: 'compute', req: 1, max: 1, out: 'type.bool'},
  'op.type_is_str': {family: 'compute', req: 1, max: 1, out: 'type.bool'},
  'op.type_is_bool': {family: 'compute', req: 1, max: 1, out: 'type.bool'},
  'op.type_is_list': {family: 'compute', req: 1, max: 1, out: 'type.bool'},
  'op.type_is_record': {family: 'compute', req: 1, max: 1, out: 'type.bool'},
  'op.type_is_null': {family: 'compute', req: 1, max: 1, out: 'type.bool'},
  'op.str_starts_with': {family: 'compute', req: 2, max: 2, out: 'type.bool'},
  'op.str_ends_with': {family: 'compute', req: 2, max: 2, out: 'type.bool'},
  'op.str_is_digit': {family: 'compute', req: 1, max: 1, out: 'type.bool'},
  'op.str_is_alpha': {family: 'compute', req: 1, max: 1, out: 'type.bool'},
  'op.str_is_alnum': {family: 'compute', req: 1, max: 1, out: 'type.bool'},
  'op.str_is_space': {family: 'compute', req: 1, max: 1, out: 'type.bool'},
  'op.str_is_upper': {family: 'compute', req: 1, max: 1, out: 'type.bool'},
  'op.str_is_lower': {family: 'compute', req: 1, max: 1, out: 'type.bool'},
  'op.regex_test': {family: 'compute', req: 2, max: 3, out: 'type.bool'},
  'op.call': {family: 'compute', req: 1, max: 3, out: 'type.any'},
  'op.call_args': {family: 'compute', req: 2, max: 2, out: 'type.any'},

  // 9. Branch family (lazy evaluation of selected branch only)
  'op.branch_if': {family: 'branch', req: 3, max: 3, out: 'type.any'},

  // 10. Iterate family
  'op.iter_range': {family: 'iterate', req: 1, max: 3, out: 'type.list'},
  'op.iter_fold': {family: 'iterate', req: 3, max: 3, out: 'type.any'},
  'op.iter_while': {family: 'iterate', req: 3, max: 3, out: 'type.any'}
})

export const JS_OPS = Object.freeze(Object.keys(JS_OP_SPECS))

export function createEmptyProgramGraph({modulePath = 'src/solution.mjs', exportName = 'solve'} = {}) {
  return {
    revision: 0,
    modulePath,
    exportName,
    nextFnSeq: 1,
    nextVarSeq: 1,
    nextLitSeq: 1,
    nextNodeSeq: 1,
    nextNativeSeq: 1,
    functions: [],
    params: [],
    nodes: [],
    literals: {}, // handle (`code.1` / `lit.1`) -> {id, value, ptype, raw, encoding, originSpanId}
    focusFnId: null,
    submittedFnId: null,
    lastCheck: null
  }
}

export function inferLiteralTypeAndEncoding(val, isIdentifierHint = false) {
  if (isIdentifierHint) {
    return {ptype: 'type.str', encoding: 'ident', raw: String(val ?? '')}
  }
  if (val === null || val === undefined) {
    return {ptype: 'type.null', encoding: 'json', raw: 'null'}
  }
  if (typeof val === 'bigint') {
    return {ptype: 'type.int', encoding: 'bigint', raw: val.toString()}
  }
  if (typeof val === 'boolean') {
    return {ptype: 'type.bool', encoding: 'json', raw: val ? 'true' : 'false'}
  }
  if (typeof val === 'number') {
    return {
      ptype: Number.isInteger(val) ? 'type.int' : 'type.num',
      encoding: 'json',
      raw: JSON.stringify(val)
    }
  }
  if (typeof val === 'string') {
    return {ptype: 'type.str', encoding: 'string', raw: val}
  }
  if (Array.isArray(val)) {
    return {ptype: 'type.list', encoding: 'json', raw: JSON.stringify(val)}
  }
  return {ptype: 'type.record', encoding: 'json', raw: JSON.stringify(val)}
}

export function decodeLiteralEntry({encoding, raw}) {
  if (encoding === 'bigint') return BigInt(raw)
  if (encoding === 'string' || encoding === 'ident') return String(raw)
  return JSON.parse(raw)
}

export function addProgramLiteral(prog, value, {id = null, originSpanId = null, isIdentifierHint = false} = {}) {
  const next = cloneProgramGraph(prog)
  const meta = inferLiteralTypeAndEncoding(value, isIdentifierHint)
  // Reuse existing `lit.*` handle if identical `(ptype, encoding, raw)` already exists
  for (const existing of Object.values(next.literals)) {
    if (
      existing.id.startsWith('lit.') &&
      existing.ptype === meta.ptype &&
      existing.encoding === meta.encoding &&
      existing.raw === meta.raw &&
      !existing.isIdentifierHint === !isIdentifierHint
    ) {
      return {prog: next, literalId: existing.id}
    }
  }
  const litId = id || `lit.${next.nextLitSeq++}`
  next.literals[litId] = {
    id: litId,
    value,
    ptype: meta.ptype,
    encoding: meta.encoding,
    raw: meta.raw,
    originSpanId,
    isIdentifierHint
  }
  return {prog: next, literalId: litId}
}

export function addProgramNativeNode(
  prog,
  {fnId, syntaxKind = 'js_expr', sourceCode, sourceRange = '', requiresNative = true, a = 'arg.none', b = 'arg.none'}
) {
  const next = cloneProgramGraph(prog)
  const fn = next.functions.find(f => f.id === fnId)
  if (!fn) return {ok: false, prog, reason: `unknown_fn:${fnId}`}
  for (const refVal of [a, b]) {
    const chk = validateValueRefInScope(next, fnId, refVal)
    if (!chk.ok) return {ok: false, prog, reason: chk.reason}
  }
  const id = `native.${next.nextNativeSeq++}`
  next.nodes.push({
    id,
    fnId,
    op: 'op.native',
    isNative: true,
    syntaxKind,
    sourceCode: String(sourceCode ?? ''),
    sourceRange: String(sourceRange ?? ''),
    requiresNative: Boolean(requiresNative),
    family: 'compute',
    outType: 'type.any',
    args: {a: a || 'arg.none', b: b || 'arg.none', c: 'arg.none'},
    deleted: false
  })
  next.revision++
  next.lastCheck = null
  return {ok: true, prog: next, createdId: id}
}

function cloneJsonSafe(val, seen = new WeakSet()) {
  if (val === null || val === undefined) return val
  const t = typeof val
  if (t === 'function') return '[Function]'
  if (t !== 'object') return val
  if (seen.has(val)) return '[Circular]'
  seen.add(val)
  if (Array.isArray(val)) return val.map(x => cloneJsonSafe(x, seen))
  const out = {}
  for (const [k, v] of Object.entries(val)) {
    if (typeof v === 'function') continue
    out[k] = cloneJsonSafe(v, seen)
  }
  return out
}

export function cloneProgramGraph(prog) {
  return {
    ...prog,
    functions: (prog.functions ?? []).map(f => ({...f})),
    params: (prog.params ?? []).map(p => ({...p})),
    nodes: (prog.nodes ?? []).map(n => ({...n, args: {...n.args}})),
    literals: {...(prog.literals ?? {})},
    lastCheck: prog.lastCheck ? cloneJsonSafe(prog.lastCheck) : null
  }
}

export function registerReadingLiterals(prog, reading) {
  const next = cloneProgramGraph(prog)
  for (const sp of reading?.codeSpans ?? []) {
    if (sp.parsedOk) {
      const meta = inferLiteralTypeAndEncoding(sp.parsedValue, false)
      next.literals[sp.spanId] = {
        id: sp.spanId,
        value: sp.parsedValue,
        ptype: meta.ptype,
        encoding: meta.encoding,
        raw: meta.raw,
        originSpanId: sp.spanId,
        spanMeta: {
          kind: sp.kind,
          subKind: sp.subKind,
          role: sp.syntacticRole || 'fragment',
          excluded: Boolean(sp.excludedOrPreserved),
          start: sp.start ?? 0,
          end: sp.end ?? 0,
          rawText: sp.raw
        }
      }
    } else if (sp.kind === 'identifier' || (sp.kind === 'inline' && sp.subKind === 'identifier')) {
      const identName = sp.kind === 'inline' ? sp.content : sp.raw
      next.literals[sp.spanId] = {
        id: sp.spanId,
        value: identName,
        ptype: 'type.str',
        encoding: 'ident',
        raw: identName,
        originSpanId: sp.spanId,
        isIdentifierHint: true,
        spanMeta: {
          kind: sp.kind,
          subKind: sp.subKind,
          role: sp.syntacticRole || 'fragment',
          excluded: Boolean(sp.excludedOrPreserved),
          start: sp.start ?? 0,
          end: sp.end ?? 0,
          rawText: sp.raw
        }
      }
    }
  }
  return next
}

function normalizeHandle(h) {
  if (!h) return 'arg.none'
  const s = String(h).trim().replace(/^@/, '')
  return s || 'arg.none'
}

function slotKeyOf(slotArg) {
  const clean = normalizeHandle(slotArg)
  if (clean === 'slot.a' || clean === 'a') return 'a'
  if (clean === 'slot.b' || clean === 'b') return 'b'
  if (clean === 'slot.c' || clean === 'c') return 'c'
  return null
}

// Check whether `valId` is a valid in-scope reference for a node inside `fnId`
// (supports lexical closure capture from the enclosing entry function `fn.1` into helper functions,
// while blocking cross-helper local leaks, dangling refs, and direct/closure value cycles!).
export function validateValueRefInScope(prog, fnId, valId, {selfNodeId = null} = {}) {
  const clean = normalizeHandle(valId)
  if (clean === 'arg.none') return {ok: true, normalized: 'arg.none'}
  if (JS_CONST_BY_ID.has(clean)) return {ok: true, normalized: clean}
  if (prog.literals?.[clean]) return {ok: true, normalized: clean}

  const fnHit = prog.functions.find(f => f.id === clean)
  if (fnHit) return {ok: true, normalized: clean}

  const entryFnId = prog.functions[0]?.id ?? null
  const isHelperFn = entryFnId !== null && fnId !== entryFnId

  const paramHit = prog.params.find(p => p.id === clean)
  if (paramHit) {
    if (paramHit.fnId !== fnId && !(isHelperFn && paramHit.fnId === entryFnId)) {
      return {ok: false, reason: `param_out_of_scope:${clean}_belongs_to_${paramHit.fnId}_not_${fnId}`}
    }
    return {ok: true, normalized: clean}
  }

  const nodeHit = prog.nodes.find(n => n.id === clean && !n.deleted)
  if (nodeHit) {
    if (nodeHit.fnId !== fnId && !(isHelperFn && nodeHit.fnId === entryFnId)) {
      return {ok: false, reason: `node_out_of_scope:${clean}_belongs_to_${nodeHit.fnId}_not_${fnId}`}
    }
    if (nodeHit.op === 'op.return') {
      return {ok: false, reason: `cannot_reference_return_node:${clean}`}
    }
    if (selfNodeId && clean === selfNodeId) {
      return {ok: false, reason: `self_value_cycle:${clean}`}
    }
    if (selfNodeId && reachesNode(prog, clean, selfNodeId)) {
      return {ok: false, reason: `circular_value_dependency:${selfNodeId}->${clean}`}
    }
    if (isHelperFn && nodeHit.fnId === entryFnId && nodeDependsOnFn(prog, clean, fnId)) {
      return {ok: false, reason: `closure_cycle:${fnId}->${clean}`}
    }
    return {ok: true, normalized: clean}
  }

  return {ok: false, reason: `dangling_reference:${clean}`}
}

function nodeDependsOnFn(prog, startNodeId, targetFnId, seen = new Set()) {
  if (seen.has(startNodeId)) return false
  seen.add(startNodeId)
  const n = prog.nodes.find(x => x.id === startNodeId && !x.deleted)
  if (!n) return false
  for (const k of ['a', 'b', 'c']) {
    const sub = n.args?.[k]
    if (!sub || sub === 'arg.none') continue
    if (sub === targetFnId) return true
    if (sub.startsWith('fn.')) {
      const fnNodes = prog.nodes.filter(x => !x.deleted && x.fnId === sub)
      for (const fnNode of fnNodes) {
        if (nodeDependsOnFn(prog, fnNode.id, targetFnId, seen)) return true
      }
    }
    if (sub.startsWith('node.') && nodeDependsOnFn(prog, sub, targetFnId, seen)) {
      return true
    }
  }
  return false
}

function reachesNode(prog, startId, goalId, seen = new Set()) {
  if (startId === goalId) return true
  if (seen.has(startId)) return false
  seen.add(startId)
  const n = prog.nodes.find(x => x.id === startId && !x.deleted)
  if (!n) return false
  for (const k of ['a', 'b', 'c']) {
    const sub = n.args?.[k]
    if (sub && sub !== 'arg.none' && sub.startsWith('node.') && reachesNode(prog, sub, goalId, seen)) {
      return true
    }
  }
  return false
}

export function findReturnNode(prog, fnId) {
  const fnNodes = prog.nodes.filter(n => !n.deleted && n.fnId === fnId && n.op === 'op.return')
  return fnNodes.at(-1) ?? null
}

export function findUnfilledHoles(prog, fnId = null) {
  const holes = []
  const targetFns = fnId ? prog.functions.filter(f => f.id === fnId) : prog.functions
  for (const fn of targetFns) {
    const ret = findReturnNode(prog, fn.id)
    if (!ret) {
      holes.push({fnId: fn.id, nodeId: null, slot: 'return', reason: 'missing_return_node'})
    }
    for (const n of prog.nodes) {
      if (n.deleted || n.fnId !== fn.id || n.isNative) continue
      const spec = JS_OP_SPECS[n.op]
      if (!spec) continue
      const slotLetters = ['a', 'b', 'c']
      for (let i = 0; i < spec.req; i++) {
        const sk = slotLetters[i]
        const v = n.args?.[sk] || 'arg.none'
        if (v === 'arg.none') {
          holes.push({fnId: fn.id, nodeId: n.id, op: n.op, slot: `slot.${sk}`, reason: 'unfilled_required_slot'})
        }
      }
    }
  }
  return holes
}

// Structural graph edits executed strictly by the selected tool (`jsMiniBrain.md §3 & §4`).
export function applyProgramEdit(prog, call) {
  const next = cloneProgramGraph(prog)
  const tool = call?.type ?? ''
  const args = call?.args ?? {}

  if (tool === 'tool.js-fn-def') {
    const kind = normalizeHandle(args.kind)
    const returnType = normalizeHandle(args.returnType)
    if (!JS_FN_KINDS.includes(kind)) {
      return {ok: false, prog, reason: `invalid_fn_kind:${kind}`}
    }
    if (!JS_TYPES.includes(returnType)) {
      return {ok: false, prog, reason: `invalid_return_type:${returnType}`}
    }
    const id = `fn.${next.nextFnSeq++}`
    const isEntry = kind === 'fnkind.entry' || next.functions.length === 0
    const fnRec = {
      id,
      kind: isEntry && next.functions.every(f => f.kind !== 'fnkind.entry') ? 'fnkind.entry' : kind,
      returnType,
      name: id === 'fn.1' ? next.exportName || 'solve' : `helper_${next.functions.length + 1}`
    }
    next.functions.push(fnRec)
    next.focusFnId = id
    next.revision++
    next.lastCheck = null
    return {ok: true, prog: next, createdId: id, summary: `Defined ${fnRec.kind} @${id} -> ${returnType}`}
  }

  if (tool === 'tool.js-param-add') {
    const fnId = normalizeHandle(args.fn)
    const ptype = normalizeHandle(args.ptype)
    const hint = normalizeHandle(args.hint)
    const fn = next.functions.find(f => f.id === fnId)
    if (!fn) return {ok: false, prog, reason: `unknown_fn:${fnId}`}
    if (!JS_TYPES.includes(ptype)) return {ok: false, prog, reason: `invalid_param_type:${ptype}`}
    const id = `var.${next.nextVarSeq++}`
    const existingCount = next.params.filter(p => p.fnId === fnId).length
    let paramName = `p${existingCount + 1}`
    if (hint !== 'arg.none' && next.literals[hint]?.isIdentifierHint) {
      const candidate = String(next.literals[hint].value)
      if (/^[A-Za-z_$][A-Za-z0-9_$]*$/.test(candidate) && !next.params.some(p => p.fnId === fnId && p.name === candidate)) {
        paramName = candidate
      }
    }
    next.params.push({
      id,
      fnId,
      index: existingCount,
      ptype,
      hint: hint === 'arg.none' ? null : hint,
      name: paramName
    })
    next.revision++
    next.lastCheck = null
    return {ok: true, prog: next, createdId: id, summary: `Added param @${id} (${ptype}) to @${fnId}`}
  }

  if (tool === 'tool.js-literal-add') {
    const srcId = normalizeHandle(args.source)
    const ptype = normalizeHandle(args.ptype)
    if (!JS_TYPES.includes(ptype)) return {ok: false, prog, reason: `invalid_literal_type:${ptype}`}
    const srcLit = next.literals?.[srcId]
    if (!srcLit) return {ok: false, prog, reason: `unknown_literal_source:${srcId}`}
    let val = srcLit.value
    if (ptype === 'type.int' && typeof val !== 'bigint') {
      const n = Number(val)
      if (!Number.isFinite(n)) return {ok: false, prog, reason: `cannot_coerce_int:${srcId}`}
      val = Math.trunc(n)
    } else if (ptype === 'type.num') {
      const n = Number(val)
      if (!Number.isFinite(n)) return {ok: false, prog, reason: `cannot_coerce_num:${srcId}`}
      val = n
    } else if (ptype === 'type.str') {
      val = String(val ?? '')
    } else if (ptype === 'type.bool') {
      val = Boolean(val)
    }
    const added = addProgramLiteral(next, val, {
      originSpanId: srcId.startsWith('code.') ? srcId : srcLit.originSpanId ?? null
    })
    added.prog.revision++
    added.prog.lastCheck = null
    return {
      ok: true,
      prog: added.prog,
      createdId: added.literalId,
      summary: `Bound literal @${added.literalId} (${ptype}) from @${srcId}`
    }
  }

  if (tool === 'tool.js-node-add') {
    const fnId = normalizeHandle(args.fn)
    const op = normalizeHandle(args.op)
    const fn = next.functions.find(f => f.id === fnId)
    if (!fn) return {ok: false, prog, reason: `unknown_fn:${fnId}`}
    const spec = JS_OP_SPECS[op]
    if (!spec) return {ok: false, prog, reason: `unknown_op:${op}`}

    const normArgs = {a: 'arg.none', b: 'arg.none', c: 'arg.none'}
    for (const [idx, k] of ['a', 'b', 'c'].entries()) {
      const rawV = normalizeHandle(args[k])
      if (rawV !== 'arg.none' && idx >= spec.max) {
        return {ok: false, prog, reason: `too_many_operands:${op}_slot_${k}`}
      }
      const check = validateValueRefInScope(next, fnId, rawV)
      if (!check.ok) return {ok: false, prog, reason: check.reason}
      normArgs[k] = check.normalized
    }

    const id = `node.${next.nextNodeSeq++}`
    next.nodes.push({
      id,
      fnId,
      op,
      family: spec.family,
      outType: spec.out,
      args: normArgs,
      deleted: false
    })
    next.focusFnId = fnId
    next.revision++
    next.lastCheck = null
    return {ok: true, prog: next, createdId: id, summary: `Added @${id} ${op} in @${fnId}`}
  }

  if (tool === 'tool.js-bind-arg' || tool === 'tool.js-replace-arg') {
    const targetId = normalizeHandle(args.target)
    const sk = slotKeyOf(args.slot)
    const valRaw = normalizeHandle(args.value)
    const node = next.nodes.find(n => n.id === targetId && !n.deleted)
    if (!node) return {ok: false, prog, reason: `unknown_node:${targetId}`}
    if (!sk) return {ok: false, prog, reason: `invalid_slot:${args.slot}`}
    const spec = JS_OP_SPECS[node.op]
    const slotIdx = ['a', 'b', 'c'].indexOf(sk)
    if (slotIdx >= spec.max) {
      return {ok: false, prog, reason: `slot_exceeds_arity:${node.op}.${sk}`}
    }
    if (tool === 'tool.js-bind-arg' && node.args[sk] !== 'arg.none') {
      return {ok: false, prog, reason: `slot_already_bound:${targetId}.${sk}`}
    }
    const check = validateValueRefInScope(next, node.fnId, valRaw, {selfNodeId: targetId})
    if (!check.ok) return {ok: false, prog, reason: check.reason}
    const prevVal = node.args[sk]
    node.args[sk] = check.normalized
    next.revision++
    next.lastCheck = null
    return {
      ok: true,
      prog: next,
      editedId: targetId,
      previousValue: prevVal,
      summary: `${tool === 'tool.js-bind-arg' ? 'Bound' : 'Replaced'} @${targetId}.${sk} = ${check.normalized}`
    }
  }

  if (tool === 'tool.js-replace-op') {
    const targetId = normalizeHandle(args.target)
    const newOp = normalizeHandle(args.op)
    const node = next.nodes.find(n => n.id === targetId && !n.deleted)
    if (!node) return {ok: false, prog, reason: `unknown_node:${targetId}`}
    const spec = JS_OP_SPECS[newOp]
    if (!spec) return {ok: false, prog, reason: `unknown_op:${newOp}`}
    if (node.op === 'op.return' || newOp === 'op.return') {
      return {ok: false, prog, reason: 'cannot_replace_return_op'}
    }
    const prevOp = node.op
    node.op = newOp
    node.family = spec.family
    node.outType = spec.out
    // Clear trailing slots beyond new op's max arity
    if (spec.max < 3) node.args.c = 'arg.none'
    if (spec.max < 2) node.args.b = 'arg.none'
    next.revision++
    next.lastCheck = null
    return {
      ok: true,
      prog: next,
      editedId: targetId,
      previousValue: prevOp,
      summary: `Replaced @${targetId} op ${prevOp} -> ${newOp}`
    }
  }

  if (tool === 'tool.js-wrap-branch') {
    const targetId = normalizeHandle(args.target)
    const condRaw = normalizeHandle(args.cond)
    const trueRaw = normalizeHandle(args.whenTrue)
    const falseRaw = normalizeHandle(args.whenFalse)
    const targetNode = next.nodes.find(n => n.id === targetId && !n.deleted)
    if (!targetNode) return {ok: false, prog, reason: `unknown_node:${targetId}`}

    for (const r of [condRaw, trueRaw, falseRaw]) {
      if (r === 'arg.none') return {ok: false, prog, reason: 'wrap_branch_missing_arg'}
      const check = validateValueRefInScope(next, targetNode.fnId, r)
      if (!check.ok) return {ok: false, prog, reason: check.reason}
    }

    const branchId = `node.${next.nextNodeSeq++}`
    const branchNode = {
      id: branchId,
      fnId: targetNode.fnId,
      op: 'op.branch_if',
      family: 'branch',
      outType: 'type.any',
      args: {a: condRaw, b: trueRaw, c: falseRaw},
      deleted: false
    }
    // Insert branch node immediately before `targetNode` if `targetNode` is `op.return`, else rewire consumers of `targetNode`
    const idx = next.nodes.findIndex(n => n.id === targetId)
    next.nodes.splice(idx, 0, branchNode)

    if (targetNode.op === 'op.return') {
      targetNode.args.a = branchId
    } else {
      for (const n of next.nodes) {
        if (n.deleted || n.id === branchId || n.fnId !== targetNode.fnId) continue
        for (const sk of ['a', 'b', 'c']) {
          if (n.args[sk] === targetId) n.args[sk] = branchId
        }
      }
    }
    next.revision++
    next.lastCheck = null
    return {
      ok: true,
      prog: next,
      createdId: branchId,
      editedId: targetId,
      summary: `Wrapped @${targetId} with @${branchId} branch_if(${condRaw}, ${trueRaw}, ${falseRaw})`
    }
  }

  if (tool === 'tool.js-delete-node') {
    const targetId = normalizeHandle(args.target)
    const node = next.nodes.find(n => n.id === targetId && !n.deleted)
    if (!node) return {ok: false, prog, reason: `unknown_node:${targetId}`}
    const consumers = next.nodes.filter(
      n =>
        !n.deleted &&
        n.id !== targetId &&
        n.fnId === node.fnId &&
        (n.args.a === targetId || n.args.b === targetId || n.args.c === targetId)
    )
    if (consumers.length > 0) {
      return {
        ok: false,
        prog,
        reason: `node_still_referenced_by:${consumers.map(c => c.id).join(',')}`
      }
    }
    node.deleted = true
    next.revision++
    next.lastCheck = null
    return {ok: true, prog: next, editedId: targetId, summary: `Deleted unused @${targetId}`}
  }

  return {ok: false, prog, reason: `unsupported_edit_tool:${tool}`}
}

// Serialize a `ProgramGraph` (plus optional Reading specification, execution check feedback, and tool calls)
// to a formal closed SOPLang `js-ir` circuit text (`src/jsminibrain/schemas/js-ir/schema.sop`),
// guaranteed to pass `soplang-nlu/lib/schema.mjs` `checkCircuit(..., {order: true, complete: true})` with 0 findings
// and round-trip losslessly via `parseProgramFromSop(sopText)`!
export function serializeProgramToSop(prog, {reading = null, checkResult = null} = {}) {
  const lines = []
  const modId = 'mod.1'
  const modPath = prog?.modulePath || 'src/solution.mjs'
  const rev = Number.isInteger(prog?.revision) ? prog.revision : 0
  lines.push(`@${modId} js-ir.module path=${JSON.stringify(modPath)} revision=${rev}`)

  // Emit referenced `const.*` structural primitives as `js-ir.const_prim` wires
  const activeNodes = (prog?.nodes ?? []).filter(n => !n.deleted)
  const usedRefs = new Set()
  for (const n of activeNodes) {
    for (const sk of ['a', 'b', 'c']) {
      const r = n.args?.[sk]
      if (r && r !== 'arg.none') usedRefs.add(r)
    }
  }
  for (const cDef of JS_CONST_DEFS) {
    if (usedRefs.has(cDef.id)) {
      lines.push(`@${cDef.id} js-ir.const_prim cname=${cDef.id.slice(6)} ptype=${cDef.ptype.slice(5)}`)
    }
  }

  // Emit `code_span` wires from `reading` or `prog.literals`
  const emittedCodeSpans = new Set()
  for (const sp of reading?.codeSpans ?? []) {
    emittedCodeSpans.add(sp.spanId)
    lines.push(
      `@${sp.spanId} js-ir.code_span kind=${sp.kind} sub_kind=${sp.subKind} role=${JSON.stringify(sp.syntacticRole || 'fragment')} excluded=${sp.excludedOrPreserved ? 'true' : 'false'} start=${sp.start ?? 0} end=${sp.end ?? 0} raw_text=${JSON.stringify(sp.raw)}`
    )
  }

  // Emit `code.*` and `lit.*` entries stored in `prog.literals`
  for (const lit of Object.values(prog?.literals ?? {})) {
    if (lit.id.startsWith('code.') && !emittedCodeSpans.has(lit.id)) {
      if (lit.spanMeta) {
        const sm = lit.spanMeta
        emittedCodeSpans.add(lit.id)
        lines.push(
          `@${lit.id} js-ir.code_span kind=${sm.kind} sub_kind=${sm.subKind} role=${JSON.stringify(sm.role)} excluded=${sm.excluded ? 'true' : 'false'} start=${sm.start} end=${sm.end} raw_text=${JSON.stringify(sm.rawText)}`
        )
      }
    }
  }
  for (const lit of Object.values(prog?.literals ?? {})) {
    if (lit.id.startsWith('code.') && emittedCodeSpans.has(lit.id) && !usedRefs.has(lit.id)) continue
    if (lit.id.startsWith('code.') && emittedCodeSpans.has(lit.id)) {
      // If `code.K` is referenced directly as a value, `js-ir.code_span` already extends `js-ir.value`!
      // Emit a companion `lit.from_code_K` only if needed, or keep `code.K` + decoded metadata in `js-ir.literal` when no `spanMeta` was present.
      continue
    }
    const meta = lit.encoding ? lit : {...lit, ...inferLiteralTypeAndEncoding(lit.value, Boolean(lit.isIdentifierHint))}
    const ptypeAtom = String(meta.ptype || 'type.any').replace(/^type\./, '')
    const originPart =
      meta.originSpanId && emittedCodeSpans.has(meta.originSpanId) ? ` origin_span=$${meta.originSpanId}` : ''
    lines.push(
      `@${lit.id} js-ir.literal ptype=${ptypeAtom} encoding=${meta.encoding} raw=${JSON.stringify(String(meta.raw ?? ''))}${originPart}`
    )
  }

  // Emit optional specification wires (`spec_in`, `spec_out`, `spec_constraint`, `spec_ex`)
  const emittedExIds = new Set()
  if (reading) {
    for (const sin of reading.specInputs ?? []) {
      lines.push(`@${sin.id} js-ir.spec_in index=${sin.index} ptype=${String(sin.ptype).replace(/^type\./, '')}`)
    }
    if (reading.specOut) {
      lines.push(`@${reading.specOut.id} js-ir.spec_out ptype=${String(reading.specOut.ptype).replace(/^type\./, '')}`)
    }
    for (const sc of reading.specConds ?? []) {
      const pol = ['neg', 'exclusive', 'preserve', 'pos'].includes(sc.polarity) ? sc.polarity : 'neg'
      lines.push(`@${sc.id} js-ir.spec_constraint polarity=${pol}`)
    }
    for (const ex of reading.examples ?? []) {
      const orig = ['inline', 'editor', 'dataset'].includes(ex.origin) ? ex.origin : 'dataset'
      emittedExIds.add(ex.id)
      lines.push(
        `@${ex.id} js-ir.spec_ex origin=${orig} arity=${ex.inputs?.length ?? 1} out_type=any inputs_json=${JSON.stringify(JSON.stringify(ex.inputs ?? []))} expected_json=${JSON.stringify(JSON.stringify(ex.output ?? null))}`
      )
    }
  }

  // Emit functions, parameters, computation/native nodes, and return wires
  const returnWireByNodeId = new Map()
  for (let fi = 0; fi < (prog?.functions ?? []).length; fi++) {
    const fn = prog.functions[fi]
    const kindAtom = fn.kind === 'fnkind.helper' ? 'helper' : 'entry'
    const retTypeAtom = String(fn.returnType || 'type.any').replace(/^type\./, '')
    const expName = fi === 0 ? prog.exportName || fn.name || 'solve' : fn.name || `fn_${fi + 1}`
    lines.push(
      `@${fn.id} js-ir.fn module=$${modId} kind=${kindAtom} return_type=${retTypeAtom} export_name=${JSON.stringify(expName)}`
    )

    const fParams = (prog.params ?? []).filter(p => p.fnId === fn.id).sort((a, b) => a.index - b.index)
    for (const p of fParams) {
      const ptAtom = String(p.ptype || 'type.any').replace(/^type\./, '')
      const hintPart = p.name ? ` hint_name=${JSON.stringify(p.name)}` : ''
      lines.push(`@${p.id} js-ir.param fn=$${fn.id} index=${p.index + 1} ptype=${ptAtom}${hintPart}`)
    }

    const fnNodes = activeNodes.filter(n => n.fnId === fn.id)
    for (const n of fnNodes) {
      if (n.op === 'op.return') {
        const retId = `ret.${fn.id.split('.')[1]}`
        returnWireByNodeId.set(n.id, retId)
        lines.push(`@${retId} js-ir.return fn=$${fn.id} value=$${n.args.a}`)
        continue
      }
      if (n.isNative) {
        const slotParts = []
        if (n.args.a && n.args.a !== 'arg.none') slotParts.push(`a=$${n.args.a}`)
        if (n.args.b && n.args.b !== 'arg.none') slotParts.push(`b=$${n.args.b}`)
        const rangePart = n.sourceRange ? ` source_range=${JSON.stringify(n.sourceRange)}` : ''
        const tail = slotParts.length ? ' ' + slotParts.join(' ') : ''
        lines.push(
          `@${n.id} js-ir.native fn=$${fn.id} syntax_kind=${n.syntaxKind || 'js_expr'} source_code=${JSON.stringify(n.sourceCode || '')}${rangePart} requires_native=${n.requiresNative !== false ? 'true' : 'false'}${tail}`
        )
        continue
      }
      const opAtom = String(n.op).replace(/^op\./, '')
      const outTypeAtom = String(n.outType || 'type.any').replace(/^type\./, '')
      const slotParts = []
      for (const sk of ['a', 'b', 'c']) {
        if (n.args[sk] && n.args[sk] !== 'arg.none') {
          slotParts.push(`${sk}=$${n.args[sk]}`)
        }
      }
      const tail = slotParts.length ? ' ' + slotParts.join(' ') : ''
      lines.push(
        `@${n.id} js-ir.node fn=$${fn.id} op=${opAtom} family=${n.family} out_type=${outTypeAtom}${tail}`
      )
    }
  }

  // Emit optional execution feedback wires (`check`, `trace`, `mismatch`)
  const chk = checkResult ?? prog?.lastCheck
  if (chk && chk.status) {
    lines.push(
      `@chk.last js-ir.check status=${chk.status} passed=${chk.passedCount ?? 0} failed=${chk.failedCount ?? 0} parity=${chk.previewNativeParity !== false ? 'match' : 'diverged'}`
    )
    for (const tr of (chk.traces ?? []).slice(0, 12)) {
      const exPart = tr.exampleId && emittedExIds.has(tr.exampleId) ? ` example=$${tr.exampleId}` : ''
      lines.push(
        `@${tr.id} js-ir.trace node=$${tr.nodeId}${exPart} vtype=${String(tr.valueType || 'type.any').replace(/^type\./, '')} relation_to_expected=${tr.relationToExpected || 'intermediate'} observed_json=${JSON.stringify(String(tr.observedPreview ?? 'null'))}`
      )
    }
    for (const mis of (chk.mismatches ?? []).slice(0, 6)) {
      const retWire = returnWireByNodeId.get(mis.returnNodeId)
      const nPart = retWire ? ` node=$${retWire}` : ''
      const exPart = mis.exampleId && emittedExIds.has(mis.exampleId) ? ` example=$${mis.exampleId}` : ''
      lines.push(
        `@${mis.id} js-ir.mismatch${nPart}${exPart} kind=${mis.kind} actual_sign=${mis.actualSign || 'none'} order_hint=${mis.orderHint || 'none'} actual_json=${JSON.stringify(String(mis.actualPreview ?? ''))} expected_json=${JSON.stringify(String(mis.expectedPreview ?? ''))}`
      )
    }
  }

  return lines.join('\n')
}

// Parse a `js-ir` SOPLang `.sop` circuit text back into an executable `ProgramGraph` with zero sideband state!
export function parseProgramFromSop(sopText) {
  const prog = createEmptyProgramGraph()
  let maxFn = 0
  let maxVar = 0
  let maxLit = 0
  let maxNode = 0
  let maxNative = 0
  const pendingReturns = []

  for (const rawLine of String(sopText ?? '').split('\n')) {
    const line = rawLine.trim()
    if (!line || line.startsWith('#')) continue
    const head = /^@([A-Za-z0-9_.-]+)\s+([A-Za-z][A-Za-z0-9_.-]*)(?=\s|$)/u.exec(line)
    if (!head) continue
    const id = head[1]
    const type = head[2]
    const rest = line.slice(head[0].length)
    const slots = {}
    for (const m of rest.matchAll(/\s+([a-z_]+)=("(?:[^"\\]|\\.)*"|[^\s"]+)/gu)) {
      const k = m[1]
      const rv = m[2]
      slots[k] = rv.startsWith('"')
        ? JSON.parse(rv)
        : rv.startsWith('$')
          ? rv.slice(1)
          : /^-?\d+$/.test(rv)
            ? Number(rv)
            : rv
    }

    if (type === 'js-ir.module') {
      prog.modulePath = String(slots.path || 'src/solution.mjs')
      prog.revision = Number(slots.revision ?? 0)
    } else if (type === 'js-ir.code_span') {
      const rawText = String(slots.raw_text ?? '')
      let parsedVal = rawText
      let ptype = 'type.str'
      let encoding = 'string'
      let isIdent = false
      if (slots.sub_kind === 'identifier' || slots.kind === 'identifier') {
        isIdent = true
        parsedVal = slots.kind === 'inline' ? rawText.replace(/^`+|`+$/g, '') : rawText
        encoding = 'ident'
      } else {
        const inner = slots.kind === 'inline' ? rawText.replace(/^`+|`+$/g, '') : rawText
        try {
          if (inner === 'null') {
            parsedVal = null
            ptype = 'type.null'
            encoding = 'json'
          } else if (inner === 'true' || inner === 'false') {
            parsedVal = inner === 'true'
            ptype = 'type.bool'
            encoding = 'json'
          } else if (/^[+-]?\d+n$/.test(inner)) {
            parsedVal = BigInt(inner.slice(0, -1))
            ptype = 'type.int'
            encoding = 'bigint'
          } else {
            parsedVal = JSON.parse(inner.startsWith("'") && inner.endsWith("'") ? JSON.stringify(inner.slice(1, -1)) : inner)
            const inf = inferLiteralTypeAndEncoding(parsedVal, false)
            ptype = inf.ptype
            encoding = inf.encoding
          }
        } catch {
          parsedVal = inner
        }
      }
      prog.literals[id] = {
        id,
        value: parsedVal,
        ptype,
        encoding,
        raw:
          typeof parsedVal === 'bigint'
            ? parsedVal.toString()
            : typeof parsedVal === 'string'
              ? parsedVal
              : JSON.stringify(parsedVal),
        originSpanId: id,
        isIdentifierHint: isIdent,
        spanMeta: {
          kind: slots.kind,
          subKind: slots.sub_kind,
          role: slots.role,
          excluded: slots.excluded === 'true',
          start: Number(slots.start ?? 0),
          end: Number(slots.end ?? 0),
          rawText
        }
      }
    } else if (type === 'js-ir.literal') {
      const encoding = String(slots.encoding || 'json')
      const raw = String(slots.raw ?? 'null')
      const val = decodeLiteralEntry({encoding, raw})
      const ptype = `type.${slots.ptype || 'any'}`
      const numSeq = Number(id.split('.')[1] ?? 0)
      if (numSeq > maxLit) maxLit = numSeq
      prog.literals[id] = {
        id,
        value: val,
        ptype,
        encoding,
        raw,
        originSpanId: slots.origin_span || null,
        isIdentifierHint: encoding === 'ident'
      }
    } else if (type === 'js-ir.fn') {
      const numSeq = Number(id.split('.')[1] ?? 0)
      if (numSeq > maxFn) maxFn = numSeq
      const expName = String(slots.export_name || 'solve')
      if (prog.functions.length === 0) prog.exportName = expName
      prog.functions.push({
        id,
        kind: `fnkind.${slots.kind || 'entry'}`,
        returnType: `type.${slots.return_type || 'any'}`,
        name: expName
      })
      prog.focusFnId = id
    } else if (type === 'js-ir.param') {
      const numSeq = Number(id.split('.')[1] ?? 0)
      if (numSeq > maxVar) maxVar = numSeq
      const idx = Math.max(0, Number(slots.index ?? 1) - 1)
      prog.params.push({
        id,
        fnId: String(slots.fn),
        index: idx,
        ptype: `type.${slots.ptype || 'any'}`,
        hint: null,
        name: slots.hint_name ? String(slots.hint_name) : `p${idx + 1}`
      })
    } else if (type === 'js-ir.node') {
      const numSeq = Number(id.split('.')[1] ?? 0)
      if (numSeq > maxNode) maxNode = numSeq
      const op = `op.${slots.op}`
      prog.nodes.push({
        id,
        fnId: String(slots.fn),
        op,
        family: String(slots.family || JS_OP_SPECS[op]?.family || 'compute'),
        outType: `type.${slots.out_type || 'any'}`,
        args: {
          a: slots.a ? String(slots.a) : 'arg.none',
          b: slots.b ? String(slots.b) : 'arg.none',
          c: slots.c ? String(slots.c) : 'arg.none'
        },
        deleted: false
      })
    } else if (type === 'js-ir.native') {
      const numSeq = Number(id.split('.')[1] ?? 0)
      if (numSeq > maxNative) maxNative = numSeq
      prog.nodes.push({
        id,
        fnId: String(slots.fn),
        op: 'op.native',
        isNative: true,
        syntaxKind: String(slots.syntax_kind || 'js_expr'),
        sourceCode: String(slots.source_code || ''),
        sourceRange: String(slots.source_range || ''),
        requiresNative: slots.requires_native !== 'false',
        family: 'compute',
        outType: 'type.any',
        args: {
          a: slots.a ? String(slots.a) : 'arg.none',
          b: slots.b ? String(slots.b) : 'arg.none',
          c: 'arg.none'
        },
        deleted: false
      })
    } else if (type === 'js-ir.return') {
      pendingReturns.push({fnId: String(slots.fn), value: String(slots.value)})
    }
  }

  for (const ret of pendingReturns) {
    maxNode++
    prog.nodes.push({
      id: `node.${maxNode}`,
      fnId: ret.fnId,
      op: 'op.return',
      family: 'compute',
      outType: 'type.any',
      args: {a: ret.value, b: 'arg.none', c: 'arg.none'},
      deleted: false
    })
  }

  prog.nextFnSeq = maxFn + 1
  prog.nextVarSeq = maxVar + 1
  prog.nextLitSeq = maxLit + 1
  prog.nextNodeSeq = maxNode + 1
  prog.nextNativeSeq = maxNative + 1
  return prog
}

// Compact addressable state wires fed into the VSA encoder (`js.fn`, `js.param`, `js.node`, `js.check`, `js.trace`, `js.mismatch`).
// Strictly omits instructor names (`jsMiniBrain.md §3`).
export function buildProgramStateWires(prog, {knownIds = new Set()} = {}) {
  const stateWires = []
  const validIds = new Set(knownIds)

  // Emit `js.literal` (`@lit.*`) wires stored in `prog.literals` as selectable typed values!
  for (const lit of Object.values(prog?.literals ?? {})) {
    if (lit.id.startsWith('lit.')) {
      const valRegId = `litval.${lit.id}`
      stateWires.push(wire(valRegId, 'vm.value', str('text', String(lit.raw ?? lit.value).slice(0, 64)), str('register', 'literal')))
      validIds.add(valRegId)
      stateWires.push(
        wire(
          lit.id,
          'js.literal',
          atom('ptype', lit.ptype || 'type.any'),
          atom('encoding', lit.encoding || 'json'),
          ref('value', valRegId)
        )
      )
      validIds.add(lit.id)
      continue
    }
    if (!validIds.has(lit.id)) {
      const regId = `reg.${lit.id}`
      stateWires.push(wire(regId, 'vm.value', str('text', String(lit.raw ?? lit.value).slice(0, 64)), str('register', 'literal')))
      validIds.add(regId)
    }
  }

  for (const fn of prog?.functions ?? []) {
    stateWires.push(
      wire(
        fn.id,
        'js.fn',
        atom('kind', fn.kind),
        atom('returnType', fn.returnType),
        atom('isFocus', prog.focusFnId === fn.id ? 'true' : 'false'),
        atom('hasReturn', findReturnNode(prog, fn.id) ? 'true' : 'false')
      )
    )
    validIds.add(fn.id)
  }

  for (const p of prog?.params ?? []) {
    if (!validIds.has(p.fnId)) continue
    stateWires.push(
      wire(
        p.id,
        'js.param',
        ref('fn', p.fnId),
        atom('index', String(p.index + 1)),
        atom('ptype', p.ptype)
      )
    )
    validIds.add(p.id)
  }

  const safeRef = target => {
    if (!target || target === 'arg.none') return 'arg.none'
    if (validIds.has(target)) return target
    if (validIds.has(`reg.${target}`)) return `reg.${target}`
    return 'arg.none'
  }

  for (const n of prog?.nodes ?? []) {
    if (n.deleted || !validIds.has(n.fnId)) continue
    if (n.isNative) {
      stateWires.push(
        wire(
          n.id,
          'js.native',
          ref('fn', n.fnId),
          atom('syntaxKind', n.syntaxKind || 'js_expr'),
          atom('requiresNative', n.requiresNative !== false ? 'true' : 'false'),
          ref('a', safeRef(n.args.a)),
          ref('b', safeRef(n.args.b))
        )
      )
      validIds.add(n.id)
      continue
    }
    const spec = JS_OP_SPECS[n.op] ?? {req: 0}
    const unfilled =
      (spec.req >= 1 && (!n.args.a || n.args.a === 'arg.none')) ||
      (spec.req >= 2 && (!n.args.b || n.args.b === 'arg.none')) ||
      (spec.req >= 3 && (!n.args.c || n.args.c === 'arg.none'))
    stateWires.push(
      wire(
        n.id,
        'js.node',
        ref('fn', n.fnId),
        ref('op', n.op),
        atom('family', n.family),
        atom('outType', n.outType),
        atom('hasHole', unfilled ? 'true' : 'false'),
        ref('a', safeRef(n.args.a)),
        ref('b', safeRef(n.args.b)),
        ref('c', safeRef(n.args.c))
      )
    )
    validIds.add(n.id)
  }

  if (prog?.lastCheck) {
    const lc = prog.lastCheck
    stateWires.push(
      wire(
        'chk.last',
        'js.check',
        atom('status', lc.status),
        atom('passed', String(lc.passedCount ?? 0)),
        atom('failed', String(lc.failedCount ?? 0)),
        atom('parity', lc.previewNativeParity ? 'match' : 'diverged')
      )
    )
    validIds.add('chk.last')

    for (const tr of (lc.traces ?? []).slice(0, 12)) {
      if (!validIds.has(tr.nodeId)) continue
      const obsValId = `obsval.${tr.id}`
      stateWires.push(wire(obsValId, 'vm.value', str('text', String(tr.observedPreview).slice(0, 48)), str('register', 'trace')))
      validIds.add(obsValId)
      stateWires.push(
        wire(
          tr.id,
          'js.trace',
          ref('node', tr.nodeId),
          atom('vtype', tr.valueType),
          atom('relationToExpected', tr.relationToExpected || 'intermediate'),
          ref('observed', obsValId)
        )
      )
      validIds.add(tr.id)
    }

    for (const mis of (lc.mismatches ?? []).slice(0, 6)) {
      const nRef = validIds.has(mis.returnNodeId) ? mis.returnNodeId : 'arg.none'
      stateWires.push(
        wire(
          mis.id,
          'js.mismatch',
          ref('node', nRef),
          atom('kind', mis.kind),
          atom('actualSign', mis.actualSign || 'none'),
          atom('orderHint', mis.orderHint || 'none')
        )
      )
      validIds.add(mis.id)
    }
  }

  return stateWires
}
