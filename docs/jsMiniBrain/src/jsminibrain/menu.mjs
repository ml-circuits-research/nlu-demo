// Standalone Tool Menu & Compiled VSA Contract for jsMiniBrain (`src/jsminibrain/menu.mjs`) — jsMiniBrain.md §2–§5.
// Browser-safe ES module (zero `node:` imports, zero WebMeet or vsaLLM dialogue weights/menus).

import {wire, str, atom} from '../vsa/wires.mjs'
import {compileMenu} from '../vsa/contract.mjs'
import {
  JS_TYPES,
  JS_FN_KINDS,
  JS_SLOTS,
  JS_QKINDS,
  JS_KB_DOMAINS,
  JS_CONST_DEFS,
  JS_OPS,
  JS_OP_SPECS
} from './ir.mjs'

export const JSMINIBRAIN_CONTRACT_VERSION = 'jsMiniBrain-v2'

export const JSMINIBRAIN_TOOLS = Object.freeze([
  'tool.js-fn-def',
  'tool.js-param-add',
  'tool.js-literal-add',
  'tool.js-node-add',
  'tool.js-bind-arg',
  'tool.js-replace-arg',
  'tool.js-replace-op',
  'tool.js-wrap-branch',
  'tool.js-delete-node',
  'tool.js-knowledge-find',
  'tool.js-knowledge-get',
  'tool.js-run-checks',
  'tool.js-ask',
  'tool.js-submit'
])

const BASE_CLASSES = Object.freeze([
  null,
  'talk.none',
  'vm.value',
  'js.fnkind',
  'js.type',
  'js.slot',
  'js.qkind',
  'js.kbdom',
  'js.const',
  'js.literal',
  'js.op',
  'js.fn',
  'js.param',
  'js.node',
  'js.native',
  'js.check',
  'js.trace',
  'js.mismatch',
  'code.span',
  'spec.in',
  'spec.out',
  'spec.cond',
  'spec.ex',
  'kb.js.record',
  'wm.js.deduction',
  'wm.js.doubt',
  'wm.js.summary',
  'wm.js.state',
  ...JSMINIBRAIN_TOOLS,
  'vm.result',
  'host.rejection'
])

export const JSMINIBRAIN_EXTRA_WIRE_KEYS = Object.freeze([
  ['js.fnkind', 'name', 'str'],
  ['js.type', 'name', 'str'],
  ['js.slot', 'name', 'str'],
  ['js.qkind', 'name', 'str'],
  ['js.kbdom', 'name', 'str'],
  ['js.const', 'name', 'str'],
  ['js.const', 'ptype', 'atom'],
  ['js.literal', 'ptype', 'atom'],
  ['js.literal', 'encoding', 'atom'],
  ['js.literal', 'value', 'ref'],
  ['js.op', 'name', 'str'],
  ['js.op', 'family', 'atom'],
  ['js.op', 'outType', 'atom'],
  ['js.fn', 'kind', 'atom'],
  ['js.fn', 'returnType', 'atom'],
  ['js.fn', 'isFocus', 'atom'],
  ['js.fn', 'hasReturn', 'atom'],
  ['js.param', 'fn', 'ref'],
  ['js.param', 'index', 'atom'],
  ['js.param', 'ptype', 'atom'],
  ['js.node', 'fn', 'ref'],
  ['js.node', 'op', 'ref'],
  ['js.node', 'family', 'atom'],
  ['js.node', 'outType', 'atom'],
  ['js.node', 'hasHole', 'atom'],
  ['js.node', 'a', 'ref'],
  ['js.node', 'b', 'ref'],
  ['js.node', 'c', 'ref'],
  ['js.native', 'fn', 'ref'],
  ['js.native', 'syntaxKind', 'atom'],
  ['js.native', 'requiresNative', 'atom'],
  ['js.native', 'a', 'ref'],
  ['js.native', 'b', 'ref'],
  ['js.check', 'status', 'atom'],
  ['js.check', 'passed', 'atom'],
  ['js.check', 'failed', 'atom'],
  ['js.check', 'parity', 'atom'],
  ['js.trace', 'node', 'ref'],
  ['js.trace', 'vtype', 'atom'],
  ['js.trace', 'relationToExpected', 'atom'],
  ['js.trace', 'observed', 'ref'],
  ['js.mismatch', 'node', 'ref'],
  ['js.mismatch', 'kind', 'atom'],
  ['js.mismatch', 'actualSign', 'atom'],
  ['js.mismatch', 'orderHint', 'atom'],
  ['code.span', 'kind', 'atom'],
  ['code.span', 'subKind', 'atom'],
  ['code.span', 'role', 'atom'],
  ['code.span', 'excluded', 'atom'],
  ['code.span', 'value', 'ref'],
  ['spec.in', 'index', 'atom'],
  ['spec.in', 'ptype', 'atom'],
  ['spec.out', 'ptype', 'atom'],
  ['spec.cond', 'polarity', 'atom'],
  ['spec.ex', 'origin', 'atom'],
  ['spec.ex', 'arity', 'atom'],
  ['spec.ex', 'outType', 'atom'],
  ['spec.ex', 'expected', 'ref'],
  ['kb.js.record', 'recType', 'atom'],
  ['kb.js.record', 'domain', 'atom'],
  ['kb.js.record', 'mutates', 'atom'],
  ['kb.js.record', 'name', 'str'],
  ['wm.js.deduction', 'kind', 'atom'],
  ['wm.js.deduction', 'actualUnit', 'atom'],
  ['wm.js.deduction', 'requiredUnit', 'atom'],
  ['wm.js.doubt', 'group', 'atom'],
  ['wm.js.doubt', 'candidateCount', 'atom'],
  ['wm.js.summary', 'hasProgram', 'atom'],
  ['wm.js.summary', 'fnCount', 'atom'],
  ['wm.js.summary', 'holeCount', 'atom'],
  ['wm.js.summary', 'exampleCount', 'atom'],
  ['wm.js.summary', 'checkStatus', 'atom'],
  ['wm.js.summary', 'hasAmbiguity', 'atom'],
  ['wm.js.summary', 'hasUnitMismatch', 'atom'],
  ['wm.js.summary', 'phase', 'atom'],
  ['wm.js.summary', 'paramProgress', 'atom'],
  ['wm.js.summary', 'hasReturn', 'atom'],
  ['wm.js.summary', 'counterexampleKind', 'atom'],
  ['wm.js.state', 'phase', 'atom'],
  ['wm.js.state', 'hasFnDef', 'atom'],
  ['wm.js.state', 'paramProgress', 'atom'],
  ['wm.js.state', 'nextParamSpec', 'ref'],
  ['wm.js.state', 'expectedParamType', 'atom'],
  ['wm.js.state', 'expectedReturnType', 'atom'],
  ['wm.js.state', 'activeFn', 'ref'],
  ['wm.js.state', 'openHelperFn', 'ref'],
  ['wm.js.state', 'hasReturn', 'atom'],
  ['wm.js.state', 'lastCheckStatus', 'atom'],
  ['wm.js.state', 'counterexampleKind', 'atom'],
  ['wm.js.state', 'isSubmitted', 'atom']
])

async function sha256Json(value) {
  const bytes = new TextEncoder().encode(JSON.stringify(value))
  const digest = await crypto.subtle.digest('SHA-256', bytes)
  return Array.from(new Uint8Array(digest), b => b.toString(16).padStart(2, '0')).join('')
}

export async function compileJsMiniBrainMenu({
  positions = 4096,
  bins = 16384,
  dim = 1024,
  limit = 64
} = {}) {
  const constants = [
    wire('arg.none', 'talk.none', str('name', 'none')),
    ...JS_FN_KINDS.map(k => wire(k, 'js.fnkind', str('name', k.slice(7)))),
    ...JS_TYPES.map(t => wire(t, 'js.type', str('name', t.slice(5)))),
    ...JS_SLOTS.map(s => wire(s, 'js.slot', str('name', s.slice(5)))),
    ...JS_QKINDS.map(q => wire(q, 'js.qkind', str('name', q.slice(6)))),
    ...JS_KB_DOMAINS.map(d => wire(d, 'js.kbdom', str('name', d.slice(6)))),
    ...JS_CONST_DEFS.map(c => wire(c.id, 'js.const', str('name', c.label), atom('ptype', c.ptype))),
    ...JS_OPS.map(op => {
      const sp = JS_OP_SPECS[op]
      return wire(op, 'js.op', str('name', op.slice(3)), atom('family', sp.family), atom('outType', sp.out))
    })
  ]

  const refSlot = to => ({kind: ['ref'], to: [to], required: ['true']})

  const bases = Object.fromEntries(BASE_CLASSES.filter(Boolean).map(t => [t, [t]]))
  // Abstract union supertypes for typed pointer domains:
  //   - `js.val`: any value/function/literal/constant handle usable as an operand (`@var.*`, `@node.*`, `@fn.*`, `const.*`, `@code.*`)
  //   - `js.opt_val`: `js.val` or `arg.none`
  //   - `js.hint_target`: `@spec.in*`, `@code.*`, or `arg.none`
  //   - `js.query_target`: `vm.value`, `@code.*`, `js.fn`, `js.node`, `kb.js.record`
  //   - `js.about_target`: `@spec.*`, `@ex.*`, `@code.*`, `js.node`, `js.mismatch`, `wm.js.doubt`, `kb.js.record`, or `arg.none`
  bases['talk.none'] = ['talk.none', 'js.opt_val', 'js.hint_target', 'js.about_target']
  bases['js.const'] = ['js.const', 'js.val', 'js.opt_val']
  bases['js.literal'] = ['js.literal', 'js.val', 'js.opt_val', 'js.about_target']
  bases['js.param'] = ['js.param', 'js.val', 'js.opt_val']
  bases['js.node'] = ['js.node', 'js.val', 'js.opt_val', 'js.query_target', 'js.about_target']
  bases['js.native'] = ['js.native', 'js.val', 'js.opt_val', 'js.about_target']
  bases['js.fn'] = ['js.fn', 'js.val', 'js.opt_val', 'js.query_target']
  bases['code.span'] = ['code.span', 'js.val', 'js.opt_val', 'js.lit_source', 'js.hint_target', 'js.query_target', 'js.about_target']
  bases['vm.value'] = ['vm.value', 'js.query_target']
  bases['spec.in'] = ['spec.in', 'js.hint_target', 'js.about_target']
  bases['spec.out'] = ['spec.out', 'js.about_target']
  bases['spec.cond'] = ['spec.cond', 'js.about_target']
  bases['spec.ex'] = ['spec.ex', 'js.about_target']
  bases['js.mismatch'] = ['js.mismatch', 'js.about_target']
  bases['js.trace'] = ['js.trace', 'js.about_target']
  bases['wm.js.doubt'] = ['wm.js.doubt', 'js.about_target']
  bases['wm.js.deduction'] = ['wm.js.deduction', 'js.about_target']
  bases['kb.js.record'] = ['kb.js.record', 'js.query_target', 'js.about_target']

  const profile = {
    fields: {
      'tool.js-fn-def': {
        kind: refSlot('js.fnkind'),
        returnType: refSlot('js.type')
      },
      'tool.js-param-add': {
        fn: refSlot('js.fn'),
        ptype: refSlot('js.type'),
        hint: refSlot('js.hint_target')
      },
      'tool.js-literal-add': {
        source: refSlot('js.lit_source'),
        ptype: refSlot('js.type')
      },
      'tool.js-node-add': {
        fn: refSlot('js.fn'),
        op: refSlot('js.op'),
        a: refSlot('js.opt_val'),
        b: refSlot('js.opt_val'),
        c: refSlot('js.opt_val')
      },
      'tool.js-bind-arg': {
        target: refSlot('js.node'),
        slot: refSlot('js.slot'),
        value: refSlot('js.val')
      },
      'tool.js-replace-arg': {
        target: refSlot('js.node'),
        slot: refSlot('js.slot'),
        value: refSlot('js.val')
      },
      'tool.js-replace-op': {
        target: refSlot('js.node'),
        op: refSlot('js.op')
      },
      'tool.js-wrap-branch': {
        target: refSlot('js.node'),
        cond: refSlot('js.val'),
        whenTrue: refSlot('js.val'),
        whenFalse: refSlot('js.val')
      },
      'tool.js-delete-node': {
        target: refSlot('js.node')
      },
      'tool.js-knowledge-find': {
        query: refSlot('js.query_target'),
        domain: refSlot('js.kbdom')
      },
      'tool.js-knowledge-get': {
        record: refSlot('kb.js.record')
      },
      'tool.js-run-checks': {
        fn: refSlot('js.fn')
      },
      'tool.js-ask': {
        kind: refSlot('js.qkind'),
        about: refSlot('js.about_target')
      },
      'tool.js-submit': {
        fn: refSlot('js.fn')
      }
    },
    bases
  }

  const optional = {
    'tool.js-param-add': ['hint'],
    'tool.js-node-add': ['a', 'b', 'c'],
    'tool.js-ask': ['about']
  }

  const compiled = compileMenu(
    {bins, dim, positions, limit, classes: [...BASE_CLASSES], public: constants},
    [...JSMINIBRAIN_TOOLS],
    profile
  )

  const dataset = await sha256Json({
    version: JSMINIBRAIN_CONTRACT_VERSION,
    ops: compiled.ops,
    slots: compiled.slots,
    classes: compiled.classes,
    public: compiled.public,
    optional,
    positions,
    dim,
    bins,
    limit
  })

  return {
    ...compiled,
    mode: 'jsMiniBrain',
    dataset,
    contractVersion: JSMINIBRAIN_CONTRACT_VERSION,
    argConditioning: 'successive',
    hasArgNone: true,
    inferredSummary: true,
    optional,
    extraWireKeys: JSMINIBRAIN_EXTRA_WIRE_KEYS
  }
}
