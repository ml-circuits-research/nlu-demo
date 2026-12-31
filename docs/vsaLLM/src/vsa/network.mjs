// Standalone VSA policy network for vsaLLM.
// Zero diagram dependencies, zero interview/profiling extensions, zero shared starts162.zip loading.
// Built-in step-level research metrics on every Decision step.

import {constantFeatures, bundle, space, wireKeys, holes} from './encoder.mjs'
import {unpack} from './archive.mjs'
import {messages, apart, byDependency} from './propagation.mjs'
import {sequence} from './attention.mjs'
import {add, vector, tensorsFor} from './tensors.mjs'
import {createWordReader} from './words.mjs'
import {createCallWriter} from './calls.mjs'
import {computeStepMetrics} from './metrics.mjs'

function unchangedPrefix(previous, current, base, count, order) {
  if (!previous) return 0
  for (let n = 0; n < count; n++) {
    const i = base + (order ? order[n] : n)
    const a = previous.get(i)
    const b = current.get(i)
    if (a === b) continue
    if (!a || !b || a.length !== b.length) return n
    for (let j = 0; j < a.length; j++) if (!Object.is(a[j], b[j])) return n
  }
  return count
}

// Build canonical wire key table from vsaLLM's own menu & cognitive wires (zero diagram keys).
export function buildWireKeyList(config) {
  const list = [
    ['channel.turn', 'speaker', 'atom'],
    ['channel.turn', 'listener', 'atom'],
    ['channel.turn', 'index', 'atom'],
    ['channel.turn', 'member', 'ref'],
    ['vm.value', 'text', 'str'],
    ['vm.value', 'source', 'ref'],
    ['vm.value', 'register', 'str'],
    ['dialog.subject', 'key', 'str'],
    ['dialog.subject', 'category', 'str'],
    ['dialog.predicate', 'name', 'str'],
    ['talk.none', 'name', 'str'],
    ['talk.act', 'name', 'str'],
    ['talk.topic', 'name', 'str'],
    ['talk.topic', 'sensitive', 'atom'],
    ['talk.tone', 'name', 'str'],
    ['talk.move', 'name', 'str'],
    ['talk.kind', 'name', 'str'],
    ['talk.fact', 'subject', 'ref'],
    ['talk.fact', 'field', 'ref'],
    ['talk.fact', 'status', 'atom'],
    ['talk.fact', 'value', 'str'],
    ['talk.fact', 'role', 'str'],
    ['talk.fact', 'unit', 'str'],
    ['talk.state', 'askedQuestion', 'atom'],
    ['talk.state', 'hasOpenOffer', 'atom'],
    ['talk.state', 'premiseCount', 'atom'],
    ['talk.state', 'hasKnowledgeFocus', 'atom'],
    ['talk.state', 'assistantNamed', 'atom'],
    ['talk.state', 'topic', 'ref'],
    ['talk.state', 'lastAct', 'ref'],
    ['talk.state', 'lastMove', 'ref'],
    ['talk.state', 'askedField', 'ref'],
    ['talk.state', 'lastKbField', 'ref'],
    ['talk.state', 'lastKbSource', 'ref'],
    ['session.corr.kind', 'name', 'str'],
    ['session.confirm', 'name', 'str'],
    ['reason.rel', 'name', 'str'],
    ['reason.modality', 'name', 'str'],
    ['reason.weight', 'name', 'str'],
    ['reason.scope', 'name', 'str'],
    ['reason.kb', 'name', 'str'],
    ['reason.op', 'name', 'str'],
    ['reason.output', 'name', 'str'],
    ['reason.calc.op', 'name', 'str'],
    ['reason.verdict', 'by', 'ref'],
    ['reason.verdict', 'status', 'atom'],
    ['knowledge.source', 'name', 'str'],
    ['knowledge.field', 'name', 'str'],
    ['frames.direction', 'name', 'str'],
    ['knowledge.batch', 'by', 'ref'],
    ['knowledge.batch', 'total', 'atom'],
    ['vm.result', 'by', 'ref'],
    ['vm.result', 'status', 'atom'],
    ['vm.result', 'count', 'atom'],
    ['host.rejection', 'op', 'str'],
    ['host.rejection', 'status', 'atom'],
    ['host.rejection', 'reason', 'str'],
    ['inferred.summary', 'kind', 'atom'],
    ['inferred.summary', 'sentenceAct', 'atom'],
    ['inferred.summary', 'hasDesignator', 'atom'],
    ['inferred.summary', 'clauseCount', 'atom'],
    ['inferred.summary', 'op', 'atom'],
    ['inferred.summary', 'origin', 'atom'],
    ['inferred.summary', 'count', 'atom'],
    ['inferred.summary', 'confidence', 'atom'],
    ['inferred.summary', 'verdict', 'atom'],
    ['inferred.summary', 'scope', 'atom'],
    ['inferred.summary', 'reason', 'atom'],
    ['inferred.summary', 'knownKind', 'atom'],
    ['inferred.summary', 'calc', 'atom'],
    ['inferred.summary', 'hasDoubt', 'atom'],
    ['inferred.summary', 'hasOffer', 'atom'],
    ['inferred.summary', 'hasRef', 'atom'],
    ['inferred.summary', 'by', 'ref'],
    ['inferred.summary', 'targetRef', 'ref'],
    ['inferred.summary', 'status', 'atom'],
    ['inferred.summary', 'openResult', 'atom'],
    ['wm.conclusion', 'by', 'ref'],
    ['wm.conclusion', 'verdict', 'atom'],
    ['wm.conclusion', 'kind', 'atom'],
    ['wm.conclusion', 'subjRef', 'ref'],
    ['wm.conclusion', 'objRef', 'ref'],
    ['wm.conclusion', 'predRef', 'ref'],
    ['wm.conclusion', 'qRole', 'atom'],
    ['wm.conclusion', 'semCat', 'atom'],
    ['wm.conclusion', 'unitDim', 'atom'],
    ['wm.conclusion', 'polarity', 'atom'],
    ['wm.conclusion', 'hasDiff', 'atom'],
    ['wm.conclusion', 'tie', 'atom'],
    ['wm.conclusion', 'rank', 'atom'],
    ['wm.conclusion', 'scope', 'atom'],
    ['wm.fact', 'by', 'ref'],
    ['wm.fact', 'subjRef', 'ref'],
    ['wm.fact', 'objRef', 'ref'],
    ['wm.fact', 'predRef', 'ref'],
    ['wm.fact', 'slotRef', 'ref'],
    ['wm.fact', 'qRole', 'atom'],
    ['wm.fact', 'semCat', 'atom'],
    ['wm.fact', 'unitDim', 'atom'],
    ['wm.fact', 'polarity', 'atom'],
    ['wm.fact', 'quantifier', 'atom'],
    ['wm.fact', 'ownerKind', 'atom'],
    ['wm.fact', 'isCandidate', 'atom'],
    ['wm.fact', 'rank', 'atom'],
    ['wm.fact', 'origin', 'atom'],
    ['value.quantity', 'by', 'ref'],
    ['value.quantity', 'subjRef', 'ref'],
    ['value.quantity', 'objRef', 'ref'],
    ['value.quantity', 'predRef', 'ref'],
    ['value.quantity', 'qRole', 'atom'],
    ['value.quantity', 'semCat', 'atom'],
    ['value.quantity', 'unitDim', 'atom'],
    ['value.quantity', 'polarity', 'atom'],
    ['value.quantity', 'rank', 'atom'],
    ['value.quantity', 'op', 'atom'],
    ['value.quantity', 'left', 'ref'],
    ['value.quantity', 'right', 'ref'],
    ['value.quantity', 'tie', 'atom'],
    ['wm.doubt', 'by', 'ref'],
    ['wm.doubt', 'kind', 'atom'],
    ['wm.doubt', 'subjRef', 'ref'],
    ['wm.doubt', 'objRef', 'ref'],
    ['wm.doubt', 'predRef', 'ref'],
    ['wm.doubt', 'qRole', 'atom'],
    ['wm.doubt', 'semCat', 'atom'],
    ['wm.doubt', 'unitDim', 'atom'],
    ['wm.doubt', 'polarity', 'atom'],
    ['wm.doubt', 'rank', 'atom'],
    ['wm.nothing', 'by', 'ref'],
    ['wm.nothing', 'reason', 'atom'],
    ['wm.nothing', 'subjRef', 'ref'],
    ['wm.nothing', 'objRef', 'ref'],
    ['wm.nothing', 'predRef', 'ref'],
    ['wm.nothing', 'qRole', 'atom'],
    ['wm.nothing', 'semCat', 'atom'],
    ['wm.nothing', 'unitDim', 'atom'],
    ['wm.nothing', 'polarity', 'atom'],
    ['wm.nothing', 'rank', 'atom'],
    ['wm.offer', 'by', 'ref'],
    ['wm.offer', 'kind', 'atom'],
    ['wm.offer', 'subjRef', 'ref'],
    ['wm.offer', 'objRef', 'ref'],
    ['wm.offer', 'predRef', 'ref'],
    ['wm.offer', 'qRole', 'atom'],
    ['wm.offer', 'semCat', 'atom'],
    ['wm.offer', 'unitDim', 'atom'],
    ['wm.offer', 'polarity', 'atom'],
    ['wm.offer', 'rank', 'atom'],
    ['wm.referent', 'kind', 'atom'],
    ['wm.referent', 'subjRef', 'ref'],
    ['wm.referent', 'objRef', 'ref'],
    ['wm.referent', 'predRef', 'ref'],
    ['wm.referent', 'qRole', 'atom'],
    ['wm.referent', 'semCat', 'atom'],
    ['wm.referent', 'unitDim', 'atom'],
    ['wm.referent', 'polarity', 'atom'],
    ['wm.referent', 'rank', 'atom']
  ]
  for (const [o, op] of (config?.ops ?? []).entries()) {
    if (!op) continue
    for (const slot of config.slots[o] ?? []) {
      list.push([op, slot, 'ref'])
    }
  }
  const seen = new Set()
  const unique = []
  for (const triple of list) {
    const k = JSON.stringify(triple)
    if (!seen.has(k)) {
      seen.add(k)
      unique.push(triple)
    }
  }
  return unique
}

const LEGACY_COMPATIBLE_DATASETS = new Set([
  'c1310a01fc17459b20e5fdb953557d4df4972d15b4b7993179dc33a1c9f97670'
])

export async function createVsaModel({archiveBytes, wasmBytes = null, config, reusePrefix = true} = {}) {
  if (!archiveBytes) throw Error('createVsaModel requires archiveBytes')
  if (!config) throw Error('createVsaModel requires a compiled vsaLLM menu config')

  const files = await unpack(archiveBytes)
  const metadata = files.get('manifest.json')
  if (!['vsaLLM', 'textVSA'].includes(metadata.mode)) {
    throw Error('Unsupported policy archive mode: ' + String(metadata.mode))
  }
  if (metadata.dataset !== config.dataset && !LEGACY_COMPATIBLE_DATASETS.has(metadata.dataset)) {
    throw Error('Archive dataset contract mismatch: expected ' + config.dataset + ', got ' + metadata.dataset)
  }

  const body = files.get('weights')
  const {tensors, roles = [], links: reach, order: readingOrder = 'links', context = 'copied'} = metadata
  const writeTensor = tensors['write.weight'] ?? tensors['write.2.weight']
  if (!writeTensor || writeTensor.shape[0] !== config.dim) {
    throw Error('Call writer tensor dimension disagrees with VSA dim ' + config.dim)
  }

  const math = await tensorsFor(wasmBytes, tensors, body)
  const {width, mat, row, norm} = math
  const hasPos = Boolean(tensors['pos.weight'])
  const hasValueHead = Boolean(tensors['value_head.weight'])
  const beginSequence = sequence(math, {context, reusePrefix})
  const cache = new Map()

  function embed(pairs, held) {
    const allPairs = held?.places?.length ? pairs.concat(held.places) : pairs
    if (cache.size > 8192) cache.clear()
    const x = bundle(allPairs, config.dim, cache)
    const scale = 1 / Math.sqrt(Math.max(1, allPairs.length))
    const y = mat('bundle', x.map(v => v * scale))
    return norm('start', held ? add(y, held.meaning) : y)
  }

  const rolesByCode = new Map(roles.map((k, i) => [k, i + 1]))
  const transform = space(config)
  const keyNames = metadata.wires ?? buildWireKeyList(config)
  const form = wireKeys(keyNames)
  const inside = Boolean(metadata.holes ?? true)
  const write = createCallWriter({config, math, manifest: metadata})
  const read = createWordReader({files, math, manifest: metadata})

  const convert = (f, said, at, held) => {
    const z = transform(f)
    const pairs = form(
      z.linked,
      ...(inside ? [z.edges, said.held, said.own[at] ? said.held[at] : 0] : [])
    )
    return {x: embed(pairs, held), edges: z.edges}
  }

  const base = constantFeatures(config)
  const carried = inside ? holes(keyNames, base) : null
  const items = base.map((f, at) =>
    convert(f, {held: carried?.constants, own: carried?.constants.map(() => true)}, at)
  )
  const constants = items.map(r => mat('keys', r.x))
  const vocabList = files.get('vocab.json') ?? []
  const archiveByteLength =
    archiveBytes instanceof ArrayBuffer ? archiveBytes.byteLength : archiveBytes.byteLength ?? 0

  return {
    mode: 'vsaLLM',
    manifest: metadata,
    config,
    width,
    layers: math.layers,
    parameterCount: math.parameterCount,
    vocabSize: vocabList.length,
    archiveByteLength,
    untrained: Boolean(metadata.untrained),
    enableStepWmRefresh: Boolean(metadata.enableStepWmRefresh),
    hasValueHead,
    begin(contextMeta = {}) {
      let keys
      let input
      let advance = beginSequence()
      let step = 0
      let state
      let lastDelta
      let previousCount
      let order
      let told
      const say = carried?.begin()

      return rep => {
        const t0 = performance.now()
        if (!input) {
          keys = constants.slice()
          input = items.slice()
        }
        if (!told || told.wireCount !== (rep.message?.wires?.length ?? 0)) told = read(rep)
        const shown = rep.features.length - (told?.gone.size ?? 0)
        if (shown > config.positions) {
          throw Error('Decision requires ' + shown + ' positions (limit ' + config.positions + ')')
        }
        const said = say?.(rep)
        while (input.length < items.length + rep.features.length) {
          const cell = input.length - items.length
          if (told?.gone.has(cell)) {
            input.push({x: vector(width), edges: []})
            continue
          }
          input.push(convert(rep.features[cell], said, input.length, told?.held.get(cell)))
        }
        for (const [i, item] of input.entries()) {
          const edges = told.gone.has(i - items.length)
            ? []
            : item.edges.filter(([to]) => !told.gone.has(to - items.length))
          if (edges.length < item.edges.length) input[i] = {...item, edges}
        }

        const delta =
          reach === 'apart'
            ? apart(input, rolesByCode, [k => row('messages', k), k => row('further.0', k), k => row('further.1', k)])
            : messages(input, rolesByCode, k => row('messages', k), 2)

        if (readingOrder === 'links') {
          const now = byDependency(input, items.length).filter(cell => !told?.gone.has(cell))
          let same = 0
          while (same < step && now[same] === order?.[same]) same++
          step = same
          order = now
        }
        if (advance.truncate) {
          step =
            previousCount === rep.worldCount
              ? unchangedPrefix(lastDelta, delta, items.length, Math.min(step, shown - 1), order)
              : 0
          advance.truncate(step)
          lastDelta = delta
          previousCount = rep.worldCount
        } else {
          step = 0
          advance = beginSequence()
        }
        if (!order) keys.length = items.length + step
        for (let i = 0; i < items.length; i++) {
          const d = delta.get(i)
          if (!d) {
            keys[i] = constants[i]
            continue
          }
          const x = input[i].x.slice()
          add(x, d)
          keys[i] = mat('keys', x)
        }
        for (; step < shown; step++) {
          const at = items.length + (order ? order[step] : step)
          const x = input[at].x.slice()
          if (delta.has(at)) add(x, delta.get(at))
          state = advance(x, step, rep.worldCount, hasPos)
          keys[at] = mat('keys', x)
        }

        const {op, logits, chosen, scores, missing} = write(state, keys, rep)
        let valueEstimate = null
        if (hasValueHead) {
          const valLogit = mat('value_head', state)[0]
          valueEstimate = Number((1 / (1 + Math.exp(-valLogit))).toFixed(6))
        }
        const metrics = computeStepMetrics({
          config,
          op,
          logits,
          chosen,
          scores,
          handles: rep.handles,
          inputWires: contextMeta.inputWires ?? rep.message?.wires ?? [],
          reading: contextMeta.reading ?? [],
          focus: contextMeta.focus ?? null,
          workingMemory: contextMeta.workingMemory ?? null,
          dim: config.dim,
          valueEstimate
        })
        const latencyMs = Number((performance.now() - t0).toFixed(3))

        if (missing !== undefined) {
          const slot = config.slots[op][missing]
          const partialArgs = {}
          chosen.forEach((at, i) => {
            if (at >= 0) partialArgs[config.slots[op][i]] = rep.handles[at]
          })
          return {
            call: null,
            stop: false,
            missingSlot: {type: config.ops[op], args: partialArgs, slot},
            ...(valueEstimate !== null ? {valueEstimate} : {}),
            metrics,
            latencyMs
          }
        }

        if (op === 0) {
          return {
            call: null,
            stop: true,
            ...(valueEstimate !== null ? {valueEstimate} : {}),
            metrics,
            latencyMs
          }
        }
        const args = {}
        chosen.forEach((at, i) => {
          if (at >= 0) args[config.slots[op][i]] = rep.handles[at]
        })
        return {
          call: {type: config.ops[op], args},
          stop: false,
          ...(valueEstimate !== null ? {valueEstimate} : {}),
          metrics,
          latencyMs
        }
      }
    }
  }
}
