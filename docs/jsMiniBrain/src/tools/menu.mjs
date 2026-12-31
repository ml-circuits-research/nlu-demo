// Standalone tool menu contract for vsaLLM (vsaLLM-proposal.md §3).
// 100% free of diagram operations, story sketches, proof_graph outputs, and personality profiling.

import {wire, str, atom} from '../vsa/wires.mjs'
import {compileMenu} from '../vsa/contract.mjs'
import rawLabels from './labels.json' with {type: 'json'}

export const VSA_LLM_CONTRACT_VERSION = 'vsaLLM-v1'

export const KNOWLEDGE_SOURCES = Object.freeze([
  'knowledge.language',
  'knowledge.basics',
  'knowledge.general',
  'knowledge.taxonomy',
  'knowledge.places',
  'knowledge.biography',
  'knowledge.art',
  'knowledge.design',
  'knowledge.geometry',
  'knowledge.metadata',
  'knowledge.procedures'
])

export const KNOWLEDGE_FIELDS = Object.freeze([
  'kb.legs',
  'kb.eats',
  'kb.habitat',
  'kb.sound',
  'kb.baby',
  'kb.population',
  'kb.capital',
  'kb.country',
  'kb.next',
  'kb.currency',
  'kb.other'
])

export const KNOWLEDGE_DIRECTIONS = Object.freeze(['direction.out', 'direction.in', 'direction.value'])

export const REASON_RELS = Object.freeze([
  'is_a', 'has_prop', 'has_part', 'capable_of', 'at_loc', 'made_of', 'used_for',
  'causes', 'same_as', 'antonym_of', 'implies', 'before', 'after', 'during',
  'until', 'moves_to', 'holds_at', 'sees', 'told', 'requires', 'either_or',
  'more_than', 'less_than', 'connected_to'
])

export const WM_SEM_CATS = Object.freeze([
  'time', 'day', 'schedule', 'age', 'money', 'duration', 'quantity', 'work',
  'pet', 'vehicle', 'place', 'preference', 'hobby', 'name', 'goal', 'feeling',
  'kinship', 'spatial', 'connectivity', 'comparative', 'taxonomy', 'capability',
  'antonym', 'belief', 'other'
])

export const REASON_MODALITIES = Object.freeze([
  'pos', 'neg', 'must', 'may', 'must_not', 'can', 'cannot', 'always', 'none'
])

export const REASON_WEIGHTS = Object.freeze([
  'all', 'most', 'likely', 'even', 'some', 'rarely', 'never', 'explicit_pct'
])

export const REASON_SCOPES = Object.freeze([
  'world', 'believe', 'know', 'temporal', 'default_rule', 'none'
])

export const REASON_KB_DOMAINS = Object.freeze([
  'taxonomy', 'general', 'places', 'basics', 'none'
])

export const REASON_OPS = Object.freeze([
  'check', 'temporal', 'deontic', 'alethic', 'belief', 'prob', 'why'
])

// Note: proof_graph is strictly excluded per vsaLLM-proposal.md §1 & §3.
export const REASON_OUTPUTS = Object.freeze(['answer', 'explain'])

const LEGACY_REASON_CALC_OPS = Object.freeze([
  'add', 'sub', 'mul', 'div', 'compare', 'time_diff', 'time_add'
])

export const REASON_CALC_OPS = Object.freeze([
  ...LEGACY_REASON_CALC_OPS,
  'min',
  'max'
])

export const CORRECTION_KINDS = Object.freeze(['swap_recent', 'replace', 'retract'])
export const CONFIRM_DECISIONS = Object.freeze(['accept', 'reject'])

// Conversation-local session fact predicates (zero personality trait axes!).
const LEGACY_EXTRA_SESSION_FIELDS = [
  'stay', 'duration', 'schedule', 'day', 'time', 'event',
  'quantity', 'money', 'happiness', 'preference', 'location', 'place'
]
const EXTRA_SESSION_FIELDS = [...LEGACY_EXTRA_SESSION_FIELDS, 'pet']

const entryValue = x => (typeof x === 'string' ? x : x.value)

export function normalizeDialogueLabels(raw = rawLabels) {
  const list = k => (raw?.[k] ?? []).map(entryValue)
  const baseFields = list('field')
  const field = [...new Set([...baseFields, ...EXTRA_SESSION_FIELDS])]
  const act = list('act')
  // Exclude 'drawing' topic promotion while keeping vocabulary closed-class clean
  const topic = list('topic').filter(t => t !== 'drawing')
  const tone = list('tone')
  // Exclude 'offer' sketch move if tied to drawing sketches; keep clean social moves
  const move = list('move')
  const kind = list('kind').length
    ? list('kind')
    : ['person', 'animal', 'place', 'thing', 'food', 'activity', 'event', 'work', 'subject', 'time', 'body', 'none']
  const sensitive = new Set(
    raw?.sensitiveTopics ?? (raw?.topic ?? []).filter(x => x?.sensitive).map(entryValue)
  )
  return {act, topic, tone, move, field, kind, sensitive, movesAfterAct: raw?.movesAfterAct ?? {}}
}

export const VSA_LLM_OPS = Object.freeze([
  'tool.session-remember',
  'tool.session-offer-correction',
  'tool.session-apply-correction',
  'tool.session-recall',
  'tool.knowledge-find',
  'tool.knowledge-get',
  'tool.reason-scope',
  'tool.reason-assert',
  'tool.reason-kb',
  'tool.reason-query',
  'tool.reason-calc',
  'tool.reason-render',
  'tool.dialog-say'
])

const BASE_CLASSES = Object.freeze([
  null,
  'channel.turn',
  'dialog.subject',
  'dialog.predicate',
  'vm.value',
  'talk.act',
  'talk.topic',
  'talk.tone',
  'talk.move',
  'talk.kind',
  'talk.fact',
  'talk.state',
  'talk.none',
  'session.corr.kind',
  'session.confirm',
  'reason.rel',
  'reason.modality',
  'reason.weight',
  'reason.scope',
  'reason.kb',
  'reason.op',
  'reason.output',
  'reason.calc.op',
  'reason.verdict',
  'knowledge.source',
  'knowledge.field',
  'frames.direction',
  'knowledge.batch',
  'inferred.summary',
  'wm.conclusion',
  'wm.fact',
  'wm.doubt',
  'wm.nothing',
  'wm.offer',
  'wm.referent',
  ...VSA_LLM_OPS,
  'vm.result',
  'host.rejection',
  'value.quantity'
])

async function sha256Json(value) {
  const bytes = new TextEncoder().encode(JSON.stringify(value))
  const digest = await crypto.subtle.digest('SHA-256', bytes)
  return Array.from(new Uint8Array(digest), b => b.toString(16).padStart(2, '0')).join('')
}

export async function compileVsaLlmMenu({
  positions = 4096,
  bins = 16384,
  dim = 1024,
  limit = 12,
  labels: customLabels = rawLabels
} = {}) {
  const labels = normalizeDialogueLabels(customLabels)
  const legacyFields = labels.field.filter(f => f !== 'pet')
  const appendedFields = labels.field.filter(f => f === 'pet')
  const appendedCalcOps = REASON_CALC_OPS.filter(v => !LEGACY_REASON_CALC_OPS.includes(v))

  // Keep indices `0..oldConstantsCount-1` invariant for legacy Round-1 archives (`vKNOWN k` seed parity),
  // appending new Round-2 constants (`field.pet`, `calcop.min`, `calcop.max`) cleanly at the tail!
  const constants = [
    wire('party.user', 'dialog.subject', str('key', 'user'), str('category', 'person')),
    wire('party.assistant', 'dialog.subject', str('key', 'assistant'), str('category', 'person')),
    wire('arg.none', 'talk.none', str('name', 'none')),
    ...legacyFields.map(f => wire('field.' + f, 'dialog.predicate', str('name', f))),
    ...labels.act.map(a => wire('act.' + a, 'talk.act', str('name', a))),
    ...labels.topic.map(t =>
      wire('topic.' + t, 'talk.topic', str('name', t), ...(labels.sensitive.has(t) ? [atom('sensitive', 'true')] : []))
    ),
    ...labels.tone.map(o => wire('tone.' + o, 'talk.tone', str('name', o))),
    ...labels.move.map(m => wire('move.' + m, 'talk.move', str('name', m))),
    ...labels.kind.map(k => wire('kind.' + k, 'talk.kind', str('name', k))),
    ...CORRECTION_KINDS.map(k => wire('corr.' + k, 'session.corr.kind', str('name', k))),
    ...CONFIRM_DECISIONS.map(d => wire('confirm.' + d, 'session.confirm', str('name', d))),
    ...REASON_RELS.map(v => wire('rel.' + v, 'reason.rel', str('name', v))),
    ...REASON_MODALITIES.map(v => wire('mod.' + v, 'reason.modality', str('name', v))),
    ...REASON_WEIGHTS.map(v => wire('wt.' + v, 'reason.weight', str('name', v))),
    ...REASON_SCOPES.map(v => wire('scope.' + v, 'reason.scope', str('name', v))),
    ...REASON_KB_DOMAINS.map(v => wire('kbdom.' + v, 'reason.kb', str('name', v))),
    ...REASON_OPS.map(v => wire('rop.' + v, 'reason.op', str('name', v))),
    ...REASON_OUTPUTS.map(v => wire('rout.' + v, 'reason.output', str('name', v))),
    ...LEGACY_REASON_CALC_OPS.map(v => wire('calcop.' + v, 'reason.calc.op', str('name', v))),
    ...KNOWLEDGE_SOURCES.map(v => wire(v, 'knowledge.source', str('name', v.slice(10)))),
    ...KNOWLEDGE_FIELDS.map(v => wire(v, 'knowledge.field', str('name', v.slice(3)))),
    ...KNOWLEDGE_DIRECTIONS.map(v => wire(v, 'frames.direction', str('name', v.slice(10)))),
    ...appendedFields.map(f => wire('field.' + f, 'dialog.predicate', str('name', f))),
    ...appendedCalcOps.map(v => wire('calcop.' + v, 'reason.calc.op', str('name', v)))
  ]

  const refSlot = to => ({kind: ['ref'], to: [to], required: ['true']})
  const sessionValueSlot = () => ({kind: ['ref'], to: ['session.value'], required: ['true']})
  const optValueSlot = () => ({kind: ['ref'], to: ['opt.value'], required: ['true']})
  const optPredicateSlot = () => ({kind: ['ref'], to: ['opt.predicate'], required: ['true']})
  const aboutTargetSlot = () => ({kind: ['ref'], to: ['dialog.about'], required: ['true']})
  const renderTargetSlot = () => ({kind: ['ref'], to: ['reason.target'], required: ['true']})
  const offerTargetSlot = () => ({kind: ['ref'], to: ['session.offer'], required: ['true']})

  const bases = Object.fromEntries(BASE_CLASSES.filter(Boolean).map(t => [t, [t]]))
  bases['vm.value'] = ['vm.value', 'session.value', 'opt.value', 'dialog.about']
  bases['value.quantity'] = ['value.quantity', 'vm.value', 'session.value', 'opt.value', 'reason.target', 'dialog.about']
  bases['dialog.predicate'] = ['dialog.predicate', 'opt.predicate']
  bases['talk.none'] = ['talk.none', 'opt.value', 'opt.predicate', 'dialog.about']
  // Selectable workingMemory wires (@wm.*) for Decision & Execution!
  bases['reason.verdict'] = ['reason.verdict', 'reason.target']
  bases['wm.conclusion'] = ['wm.conclusion', 'reason.target', 'dialog.about']
  bases['wm.fact'] = ['wm.fact', 'reason.target', 'session.value', 'opt.value', 'dialog.about']
  bases['wm.nothing'] = ['wm.nothing', 'reason.target', 'dialog.about']
  bases['wm.doubt'] = ['wm.doubt', 'reason.target', 'dialog.about']
  bases['wm.offer'] = ['wm.offer', 'session.offer', 'dialog.about']
  bases['wm.referent'] = ['wm.referent', 'opt.value', 'dialog.about']

  const profile = {
    fields: {
      'tool.session-remember': {
        subject: refSlot('dialog.subject'),
        field: refSlot('dialog.predicate'),
        value: sessionValueSlot(),
        role: optValueSlot(),
        unit: optValueSlot()
      },
      'tool.session-offer-correction': {
        kind: refSlot('session.corr.kind'),
        field: optPredicateSlot(),
        value: optValueSlot(),
        role: optValueSlot()
      },
      'tool.session-apply-correction': {
        decision: refSlot('session.confirm'),
        offer: offerTargetSlot()
      },
      'tool.session-recall': {
        subject: refSlot('dialog.subject'),
        field: refSlot('dialog.predicate'),
        role: optValueSlot()
      },
      'tool.knowledge-find': {
        query: refSlot('vm.value'),
        source: refSlot('knowledge.source')
      },
      'tool.knowledge-get': {
        batch: refSlot('knowledge.batch'),
        field: refSlot('knowledge.field'),
        direction: refSlot('frames.direction')
      },
      'tool.reason-scope': {
        mode: refSlot('reason.scope'),
        agent: optValueSlot(),
        anchor: optValueSlot()
      },
      'tool.reason-assert': {
        rel: refSlot('reason.rel'),
        polarity: refSlot('reason.modality'),
        weight: refSlot('reason.weight'),
        subject: refSlot('vm.value'),
        object: refSlot('vm.value'),
        prop: optValueSlot()
      },
      'tool.reason-kb': {
        domain: refSlot('reason.kb'),
        subject: refSlot('vm.value'),
        rel: refSlot('reason.rel')
      },
      'tool.reason-query': {
        op: refSlot('reason.op'),
        rel: refSlot('reason.rel'),
        subject: refSlot('vm.value'),
        object: optValueSlot(),
        prop: optValueSlot()
      },
      'tool.reason-calc': {
        op: refSlot('reason.calc.op'),
        a: refSlot('vm.value'),
        b: refSlot('vm.value')
      },
      'tool.reason-render': {
        format: refSlot('reason.output'),
        verdict: renderTargetSlot(),
        focus: optValueSlot()
      },
      'tool.dialog-say': {
        act: refSlot('talk.act'),
        topic: refSlot('talk.topic'),
        tone: refSlot('talk.tone'),
        move: refSlot('talk.move'),
        field: optPredicateSlot(),
        kind: refSlot('talk.kind'),
        about: aboutTargetSlot()
      }
    },
    bases
  }

  const optional = {
    'tool.session-remember': ['role', 'unit'],
    'tool.session-offer-correction': ['field', 'value', 'role'],
    'tool.session-recall': ['role'],
    'tool.reason-scope': ['agent', 'anchor'],
    'tool.reason-assert': ['prop'],
    'tool.reason-query': ['object', 'prop'],
    'tool.reason-render': ['focus'],
    'tool.dialog-say': ['field', 'about']
  }

  const compiled = compileMenu(
    {bins, dim, positions, limit, classes: [...BASE_CLASSES], public: constants},
    [...VSA_LLM_OPS],
    profile
  )

  const dataset = await sha256Json({
    version: VSA_LLM_CONTRACT_VERSION,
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
    dataset,
    contractVersion: VSA_LLM_CONTRACT_VERSION,
    hasArgNone: true,
    inferredSummary: true,
    optional,
    labels
  }
}
