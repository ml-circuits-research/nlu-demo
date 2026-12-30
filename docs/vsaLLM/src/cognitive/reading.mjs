// Step 1 · Reading (`src/cognitive/reading.mjs`) — vsaLLM-proposal.md §2.
// Integrates `soplang-nlu` `syntacticChunker` identically across training, evaluation, and browser Chat.
// Tracks reader byte size and latency separately from the vsaLLM policy.
// Zero diagram books, zero syntax-reader (rVSS/brainVSS) dependencies.

import {loadChunker} from '../vendor/nlu/chunker.mjs'
import {readerInput} from '../vendor/nlu/reader-input.mjs'
import {classesOf, numberOf, baseForms} from '../vendor/nlu/words.mjs'
import {lemmatiseWord} from '../vendor/nlu/morph.mjs'

const stemMorphWord = w => {
  const forms = lemmatiseWord(w)
  return forms.length > 1 ? forms[1] : forms[0] ?? String(w ?? '').toLowerCase()
}
import {wire, str, atom, ref, handle} from '../vsa/wires.mjs'
import {
  FIRST_PERSON,
  SECOND_PERSON,
  THIRD_PERSON_ANAPHORS,
  DEMONSTRATIVES,
  ANAPHOR_FORMS,
  SHELL_HEADS,
  COORD_CONJUNCTIONS,
  SUBORDINATORS,
  CONTINUATION_ADVERBS,
  PP_MARKERS,
  NOMINAL_PP_MARKERS,
  REL_MARKERS,
  REL_ADVERB_MARKERS,
  EXCLUSIVE_WORDS,
  NEG_WORDS,
  COURTESY_PARTICLES,
  AFFIRMATIVE_PARTICLES,
  NEGATIVE_PARTICLES,
  REPORT_VERBS,
  WH_WORDS,
  CLOSED_CLASS_WORDS,
  NUMBER_WORDS
} from '../kb/grammar.mjs'

const QUOTES = /“[^”\n]+”|«[^»\n]+»|"(?:\\.|[^"\\\n])+"|‘(?:[^’\n]|’(?=[\p{L}\p{N}]))+’|(?<![\p{L}\p{N}])'(?:[^'\n]|'(?=[\p{L}\p{N}]))+'(?![\p{L}\p{N}])/gu
const COMPOUND = /\b\d{1,2}:\d{2}\b|[\p{L}\p{M}\p{N}_]+(?:[-‐‑][\p{L}\p{M}\p{N}_]+)+/gu
const SYMBOL = /^[\p{Sm}\u2190-\u21ff]+$/u
const CLAUSE_SLOT = new Set(['auxiliary', 'modifier', 'negation', 'discourse'])
const ADJ_WORD = /^[\p{L}\p{N}][\p{L}\p{N}'’&-]*$/u
const SAID_WORD = /^[\p{L}\p{N}][\p{L}\p{N}'’&.-]*$/u
const UPPER_LETTER = /^\p{Lu}$/u
const JOINING = new Set(['marker', 'conjunction', 'auxiliary', 'negation'])
const INTRODUCES = new Set(['with', 'as'])

export async function openSyntaxReader(chunkerBytes = null, {wasm = null, allowTestChunker = false} = {}) {
  if (chunkerBytes) {
    const byteLength =
      chunkerBytes instanceof ArrayBuffer ? chunkerBytes.byteLength : chunkerBytes.byteLength ?? 0
    const chunker = await loadChunker(chunkerBytes, wasm ? {wasm} : {})
    return {
      readerName: 'syntacticChunker',
      readerByteLength: byteLength,
      read: text => chunker.read(text),
      readWords: (text, words, gaps) => chunker.readWords(text, words, gaps)
    }
  }
  if (!allowTestChunker) {
    throw Error(
      'syntacticChunker weights (chunker-i8.sc.gz) are required; pass {allowTestChunker: true} only in isolated unit tests'
    )
  }
  // Lightweight closed-class grammar chunker strictly gated behind `{allowTestChunker: true}`.
  return createClosedClassFallbackChunker()
}

function createClosedClassFallbackChunker() {
  function classifyWord(w, idx, words) {
    const low = w.toLowerCase()
    if (COURTESY_PARTICLES.has(low) && (idx === 0 || words.length <= 2)) return {kind: 'discourse'}
    if (NEG_WORDS.has(low)) return {kind: 'negation', negated: true}
    if (COORD_CONJUNCTIONS.has(low) || SUBORDINATORS.has(low)) return {kind: 'conjunction'}
    if (PP_MARKERS.has(low)) return {kind: 'marker', marker: low}
    const cls = classesOf(low)
    if (cls.includes('auxiliary')) {
      const isQ = idx === 0 && (WH_WORDS.has(low) || !FIRST_PERSON.has(low))
      return {kind: 'verb', form: isQ ? 'interrogative' : 'declarative'}
    }
    if (WH_WORDS.has(low) && idx <= 1) return {kind: 'nominal', isWh: true}
    // Common closed-class / inflected verb detection
    if (
      idx > 0 &&
      !cls.includes('article') &&
      !cls.includes('possessive') &&
      !cls.includes('quantifier') &&
      !Object.hasOwn(NUMBER_WORDS, low) &&
      (REPORT_VERBS.has(low) ||
        ['got', 'leaves', 'leave', 'works', 'work', 'lives', 'live', 'put', 'puts', 'moved', 'moves', 'brings', 'brought', 'takes', 'took', 'carries', 'carried', 'am', 'is', 'was', 'are', 'were', 'did', 'do', 'does', 'can', 'mean'].includes(low))
    ) {
      return {kind: 'verb', form: 'declarative'}
    }
    return {kind: 'nominal'}
  }

  function read(text) {
    const {words, gaps} = readerInput(text)
    if (!words.length) return {text, words: [], spans: [], gaps: [''], chunks: [], wires: ''}
    let cursor = 0
    const spans = words.map(w => {
      const idx = text.indexOf(w, cursor)
      const s = idx >= 0 ? idx : cursor
      cursor = s + w.length
      return [s, cursor]
    })
    const chunks = []
    let req = 1
    let lastMarker = null
    let currentVerbId = null
    let seenVerbInSent = false

    for (let i = 0; i < words.length; i++) {
      const preGap = i > 0 ? text.slice(spans[i - 1][1], spans[i][0]) : ''
      if (i > 0 && /[.!?;\n]/.test(preGap)) {
        req++
        lastMarker = null
        currentVerbId = null
        seenVerbInSent = false
      }
      const info = classifyWord(words[i], i, words)
      const prev = chunks.at(-1)
      if (
        info.kind === 'nominal' &&
        prev &&
        prev.kind === 'nominal' &&
        prev.request === req &&
        !preGap.trim() &&
        !WH_WORDS.has(words[prev.first].toLowerCase()) &&
        !FIRST_PERSON.has(words[prev.first].toLowerCase()) &&
        !FIRST_PERSON.has(words[i].toLowerCase())
      ) {
        prev.last = i
        prev.text = words.slice(prev.first, prev.last + 1).join(' ')
        continue
      }
      const id = 'c' + (chunks.length + 1)
      const chunk = {
        id,
        first: i,
        last: i,
        kind: info.kind,
        request: req,
        text: words[i]
      }
      if (info.kind === 'marker') {
        lastMarker = words[i].toLowerCase()
      } else if (info.kind === 'verb') {
        const sentEnd = text.slice(spans[i][1]).split(/[.!?\n]/)[0]
        const hasQ = text.slice(spans[i][0]).includes('?') && !/[.!\n]/.test(sentEnd)
        chunk.form = hasQ && !seenVerbInSent && i <= 2 ? 'interrogative' : info.form || 'declarative'
        currentVerbId = id
        seenVerbInSent = true
        lastMarker = null
      } else if (info.kind === 'nominal') {
        if (lastMarker) {
          chunk.marker = lastMarker
          if (currentVerbId) chunk.verb = currentVerbId
          lastMarker = null
        } else if (!seenVerbInSent) {
          chunk.role = 'subject'
        } else if (currentVerbId) {
          chunk.verb = currentVerbId
          chunk.role = 'complement'
        }
      } else if (info.kind === 'negation' && currentVerbId) {
        chunk.verb = currentVerbId
      }
      chunks.push(chunk)
    }
    // Link pre-verbal subjects to the sentence's root verb
    const byReq = new Map()
    for (const c of chunks) {
      if (!byReq.has(c.request)) byReq.set(c.request, [])
      byReq.get(c.request).push(c)
    }
    for (const list of byReq.values()) {
      const rootV = list.find(c => c.kind === 'verb')
      if (rootV) {
        for (const c of list) {
          if (c.kind === 'nominal' && c.role === 'subject' && !c.verb) c.verb = rootV.id
        }
      }
    }
    return {text, words, spans, gaps, chunks, wires: chunks.map(c => `@${c.id} syntactic-chunk kind=${c.kind} text=${JSON.stringify(c.text)}`).join('\n')}
  }

  return {
    readerName: 'closed-class-test-chunker',
    readerByteLength: 0,
    read,
    readWords: text => read(text)
  }
}

function breakChunkCycles(chunks) {
  const byId = new Map(chunks.map(c => [c.id, c]))
  for (const c of chunks) {
    for (let g = byId.get(c.verb), n = chunks.length; g && n--; g = byId.get(g.verb)) {
      if (g === c) {
        delete c.verb
        break
      }
    }
  }
}

function repairNominalPP(chunks, parts = null) {
  const byId = new Map(chunks.map(c => [c.id, c]))
  const isAncestor = (anc, node) => {
    for (let g = byId.get(node?.verb), n = chunks.length; g && n--; g = byId.get(g.verb)) {
      if (g === anc) return true
    }
    return false
  }
  for (let i = 0; i < chunks.length; i++) {
    const c = chunks[i]
    if (!c.marker || c.role) continue
    const mLow = String(c.marker).trim().toLowerCase()
    if (!NOMINAL_PP_MARKERS.has(mLow)) continue
    if (c.kind !== 'nominal' && c.kind !== 'verb') continue
    const above = c.verb ? byId.get(c.verb) : undefined
    if (above?.kind === 'nominal') continue
    let j = i - 1
    while (j >= 0 && chunks[j].request === c.request) {
      const prev = chunks[j]
      if (prev.kind === 'nominal') {
        const prevWords = parts
          ? prev.parts.map(idx => String(parts[idx]?.value ?? '').toLowerCase())
          : String(prev.text ?? '').trim().toLowerCase().split(/\s+/)
        const isPron = prevWords.length === 1 && (FIRST_PERSON.has(prevWords[0]) || SECOND_PERSON.has(prevWords[0]))
        if (!isAncestor(c, prev) && !isPron) c.verb = prev.id
        break
      }
      if (prev.kind === 'verb') break
      j--
    }
  }
  breakChunkCycles(chunks)
}

function annotateChunkMeta(chunks, parts) {
  for (const c of chunks) {
    const words = c.parts.map(i => String(parts[i]?.value ?? '').toLowerCase())
    const meta = {}
    const mLow = c.marker ? String(c.marker).trim().toLowerCase() : ''
    if (mLow) {
      if (REL_ADVERB_MARKERS.has(mLow)) meta.clauseKind = 'rel-adverb'
      else if (REL_MARKERS.has(mLow)) meta.clauseKind = 'relative'
      else if (PP_MARKERS.has(mLow)) meta.clauseKind = 'pp'
    }
    if (c.kind === 'nominal') {
      let q = null
      for (const w of words) {
        if (/^\d+$/u.test(w)) {
          q = Number(w)
          break
        }
        if (Object.hasOwn(NUMBER_WORDS, w) && w !== 'a' && w !== 'an') {
          q = NUMBER_WORDS[w]
          break
        }
      }
      if (q !== null) meta.quantifier = q
      if (words.some(w => EXCLUSIVE_WORDS.has(w))) meta.exclusive = true
    }
    if (c.negated || words.some(w => NEG_WORDS.has(w))) meta.negated = true
    const p0 = c.parts.length ? parts[c.parts[0]] : null
    if ((p0?.sent ?? 0) > 0) meta.sent = p0.sent
    if (p0?.ask) meta.ask = true
    if (Object.keys(meta).length) c.meta = meta
  }
}

function literalSpans(text, words) {
  const spans = []
  function add(kind, start, end) {
    const first = words.findIndex(w => w.start >= start)
    if (first < 0 || words[first].end > end || (first && words[first - 1].end > start)) return
    let last = first
    while (last + 1 < words.length && words[last + 1].end <= end) last++
    if (words[last + 1]?.start < end) return
    if (kind === 'compound' && (words[first].start !== start || words[last].end !== end)) return
    spans.push({kind, start, end, first, last, text: text.slice(start, end)})
  }
  for (const m of text.matchAll(QUOTES)) add('quote', m.index + 1, m.index + m[0].length - 1)
  const quoted = spans.slice()
  for (const m of text.matchAll(COMPOUND)) {
    const start = m.index
    const end = start + m[0].length
    if (!quoted.some(q => q.start < end && start < q.end)) add('compound', start, end)
  }
  return spans.sort((a, b) => a.start - b.start)
}

function buildSourceOrder(text, words, spans) {
  const ws = words.map((w, i) => ({text: w, start: spans[i][0], end: spans[i][1]}))
  const protectedAt = new Map(literalSpans(text, ws).map(x => [x.first, x]))
  const isSym = i => SYMBOL.test(ws[i].text)
  const gap = i => (i === 0 ? '' : text.slice(ws[i - 1].end, ws[i].start))
  const parts = []
  let sent = 0
  const sentGaps = []
  for (let first = 0; first < ws.length; ) {
    const lit = protectedAt.get(first)
    const op = !lit && isSym(first)
    let last = lit?.last ?? first
    if (op) while (last + 1 < ws.length && !protectedAt.has(last + 1) && isSym(last + 1) && gap(last + 1) === '') last++
    const start = ws[first].start
    const end = ws[last].end
    const value = lit?.text ?? text.slice(start, end)
    const preGap = gap(first)
    if (parts.length && /[.!?;\n]/u.test(preGap)) {
      sentGaps[sent] = preGap
      sent++
    }
    const boundary = Boolean(parts.length && (preGap.trim() || /[\r\n]/u.test(preGap) || op || parts.at(-1).symbol))
    const entry = {
      value,
      first,
      last,
      wires: [],
      ...(op ? {symbol: true} : {}),
      ...(boundary ? {boundary: true} : {}),
      ...(lit ? {literal: lit.kind} : {})
    }
    Object.defineProperty(entry, 'sent', {value: sent, enumerable: false, configurable: true, writable: true})
    parts.push(entry)
    first = last + 1
  }
  if (parts.length) sentGaps[sent] = text.slice(ws.at(-1).end)
  for (const p of parts) {
    if (sentGaps[p.sent]?.includes('?')) {
      Object.defineProperty(p, 'ask', {value: true, enumerable: false, configurable: true, writable: true})
    }
  }
  return parts
}

function anchorWires(chunks, parts) {
  repairNominalPP(chunks, parts)
  const byId = new Map(chunks.map(c => [c.id, c]))
  const attached = new Map()
  for (const c of chunks) {
    if (CLAUSE_SLOT.has(c.kind) && c.verb && byId.get(c.verb)?.kind === 'verb') {
      if (!attached.has(c.verb)) attached.set(c.verb, [])
      attached.get(c.verb).push(c)
    }
  }
  const wireId = new Map()
  const rows = []
  for (const c of chunks) {
    if (CLAUSE_SLOT.has(c.kind) && c.verb && byId.get(c.verb)?.kind === 'verb') continue
    if (c.kind === 'conjunction' || c.kind === 'marker') continue
    const id = 'x' + rows.length
    wireId.set(c.id, id)
    rows.push({chunk: c, id})
  }
  for (const [vid, list] of attached) for (const c of list) wireId.set(c.id, wireId.get(vid))
  const wires = rows.map(({chunk: c, id}) => {
    const words = c.parts.map(i => parts[i].value)
    if (c.kind === 'nominal') {
      const slots =
        words.length > 1
          ? [...words.slice(0, -1).map(x => ['dependent', 'str', x]), ['head', 'str', words.at(-1)]]
          : [['head', 'str', words[0]]]
      return {id, type: 'syntax.nominal', slots}
    }
    if (c.kind === 'verb') {
      const slots = [
        ['form', 'atom', c.form || 'fragment'],
        ['verb', 'str', words.join(' ')]
      ]
      for (const a of attached.get(c.id) ?? []) {
        slots.push([a.kind, 'str', a.parts.map(i => parts[i].value).join(' ')])
      }
      if (c.negated && !slots.some(([k]) => k === 'negation')) slots.push(['negation', 'str', 'not'])
      return {id, type: 'syntax.clause', slots}
    }
    const slot = CLAUSE_SLOT.has(c.kind) ? c.kind : 'modifier'
    return {id, type: 'syntax.clause', slots: [['form', 'atom', 'fragment'], [slot, 'str', words.join(' ')]]}
  })
  for (const c of chunks) {
    if (!wireId.has(c.id)) {
      const id = 'x' + wires.length
      wireId.set(c.id, id)
      wires.push({
        id,
        type: 'syntax.clause',
        slots: [['form', 'atom', 'fragment'], ['modifier', 'str', c.parts.map(i => parts[i].value).join(' ')]]
      })
    }
  }
  return {wires, wireId}
}

export function chunkReading(text, chunked) {
  if (!chunked?.chunks?.length || !chunked.words?.length) return Object.assign([], {fromChunker: true})
  const spans =
    chunked.spans ??
    (() => {
      let at = 0
      return chunked.words.map(w => {
        const s = text.indexOf(w, at)
        const start = s >= 0 ? s : at
        at = start + w.length
        return [start, at]
      })
    })()
  const parts = buildSourceOrder(text, chunked.words, spans)
  const rawChunks = chunked.chunks.map(c => ({...c, parts: []}))
  const byWord = new Array(chunked.words.length)
  for (const c of rawChunks) for (let w = c.first; w <= c.last; w++) byWord[w] = c
  const remap = new Map()
  for (let i = 0; i < parts.length; i++) {
    const p = parts[i]
    const covered = []
    for (let w = p.first; w <= p.last; w++) {
      const c = byWord[w]
      if (c && !covered.includes(c)) covered.push(c)
    }
    const owner = covered.find(c => c.kind === 'nominal') ?? covered[0]
    owner.parts.push(i)
    p.wires = [owner.id]
    for (const c of covered) if (c !== owner && !c.parts.length) remap.set(c.id, owner.id)
  }
  const active = rawChunks.filter(c => c.parts.length)
  const alive = new Set(active.map(c => c.id))
  for (const c of active) {
    let v = c.verb
    while (v && remap.has(v)) v = remap.get(v)
    if (!v || v === c.id || !alive.has(v)) delete c.verb
    else c.verb = v
  }
  const byReq = new Map()
  for (const c of active) {
    const req = c.request ?? 1
    if (!byReq.has(req)) byReq.set(req, [])
    byReq.get(req).push(c)
  }
  const reading = []
  for (const reqChunks of byReq.values()) {
    const localIds = new Set(reqChunks.map(c => c.id))
    const partIndices = [...new Set(reqChunks.flatMap(c => c.parts))].sort((a, b) => a - b)
    const oldToNew = new Map(partIndices.map((old, idx) => [old, idx]))
    let cursor = 0
    const sentRemap = new Map()
    const localParts = partIndices.map((old, idx) => {
      const p = parts[old]
      const span = p.last - p.first + 1
      const first = cursor
      cursor += span
      const next = {...p, first, last: cursor - 1}
      if (idx === 0) delete next.boundary
      const rawSent = p.sent ?? 0
      if (!sentRemap.has(rawSent)) sentRemap.set(rawSent, sentRemap.size)
      Object.defineProperty(next, 'sent', {value: sentRemap.get(rawSent), enumerable: false, configurable: true, writable: true})
      if (p.ask) Object.defineProperty(next, 'ask', {value: true, enumerable: false, configurable: true, writable: true})
      return next
    })
    const localChunks = reqChunks.map(c => {
      const out = {...c, kind: c.kind === 'symbol' ? 'marker' : c.kind, parts: c.parts.map(i => oldToNew.get(i))}
      if (out.verb && !localIds.has(out.verb)) delete out.verb
      return out
    })
    for (const c of localChunks) {
      if (c.kind === 'verb' && c.form === 'interrogative' && c.parts.length) {
        const ls = localParts[c.parts[0]]?.sent ?? 0
        for (const lp of localParts) {
          if ((lp.sent ?? 0) === ls) Object.defineProperty(lp, 'ask', {value: true, enumerable: false, configurable: true, writable: true})
        }
      }
    }
    breakChunkCycles(localChunks)
    repairNominalPP(localChunks, localParts)
    annotateChunkMeta(localChunks, localParts)
    const {wires: rows, wireId} = anchorWires(localChunks, localParts)
    for (const c of localChunks) {
      c.wire = wireId.get(c.id)
      for (const i of c.parts) localParts[i].wires = [c.wire]
    }
    rows.sourceOrder = localParts
    rows.chunks = localChunks
    rows.fromChunker = true
    reading.push(rows)
  }
  reading.fromChunker = true
  return reading
}

const isShellWord = w => {
  const s = stemMorphWord(w)
  return SHELL_HEADS.has(w) || ANAPHOR_FORMS.has(w) || Boolean(numberOf(w)) || SHELL_HEADS.has(s)
}
const isStopToken = w => CLOSED_CLASS_WORDS.has(w) || COURTESY_PARTICLES.has(w) || Boolean(numberOf(w))
const hasVerb = list => list.some(x => x.kind === 'verb')
const hasFiniteVerb = list => list.some(x => x.kind === 'verb' && Boolean(x.form))
const hasPredicate = list => list.some(x => x.kind === 'verb' || x.kind === 'discourse')
const hasBoundary = gap => /[.!?;\n]/u.test(gap)
const hasStrongBoundary = gap => /[!?;\n]/u.test(gap)
const wordsOfSlice = (slice, words) =>
  slice.length ? words.slice(slice[0].first, slice.at(-1).last + 1).map(w => w.toLowerCase()) : []

function isStandaloneParticleSlice(slice, words) {
  const lWords = wordsOfSlice(slice, words)
  return (
    lWords.length >= 1 &&
    lWords.length <= 2 &&
    lWords.every(w => COURTESY_PARTICLES.has(w) || AFFIRMATIVE_PARTICLES.has(w) || NEGATIVE_PARTICLES.has(w))
  )
}

function isPureDiscourseOpener(left, rightIds, words) {
  if (hasVerb(left) || left.some(x => x.verb && rightIds.has(x.verb))) return false
  return left.some(x => x.kind === 'discourse') || isStandaloneParticleSlice(left, words)
}

function isDanglingCommand(right, words) {
  const verbs = right.filter(x => x.kind === 'verb')
  if (!verbs.length) return true
  const root = verbs.find(x => x.form === 'imperative' || x.form === 'interrogative' || x.form === 'declarative')
  if (!root) return true
  const low = wordsOfSlice(right, words)
  if (low.length === 1 && COURTESY_PARTICLES.has(low[0])) return false
  const after = right.filter(x => x.first > root.last)
  const hasArg = after.some(x => x.kind === 'nominal' || x.kind === 'modifier' || x.kind === 'verb')
  return !hasArg && root.form === 'imperative'
}

function hasLexicalOverlap(left, right, words) {
  const toks = slice => {
    const out = []
    for (const ch of slice) {
      if (ch.kind !== 'nominal' && ch.kind !== 'modifier') continue
      for (let k = ch.first; k <= ch.last; k++) {
        const w = String(words[k] ?? '').toLowerCase()
        if (w.length >= 3 && /^[a-z]/u.test(w) && !isStopToken(w)) out.push(stemMorphWord(w))
      }
    }
    return out
  }
  const lSet = new Set(toks(left))
  return lSet.size > 0 && toks(right).some(w => lSet.has(w))
}

function countNumbersInWords(wordList) {
  let n = 0
  for (const w of wordList) {
    if (/^\d+(?:\.\d+)?$/u.test(w) || (Object.hasOwn(NUMBER_WORDS, w) && w !== 'a' && w !== 'an')) n++
  }
  return n
}

function hasOpenContentToken(slice, words) {
  for (const ch of slice) {
    if (ch.kind !== 'nominal' && ch.kind !== 'modifier') continue
    for (let k = ch.first; k <= ch.last; k++) {
      const w = String(words[k] ?? '').toLowerCase()
      if (w.length >= 2 && /^[a-z]/u.test(w) && !isStopToken(w)) return true
    }
  }
  return false
}

function isAnaphoricContinuation(left, right, words, gap, rightIsQuestion, rightIsImperative) {
  const rWords = wordsOfSlice(right, words)
  if (!rWords.length) return false
  // Consecutive declarative clauses stay together unless opened by a pure courtesy/confirmation particle
  if (!rightIsQuestion && !rightIsImperative) return true
  if (!rightIsQuestion && CONTINUATION_ADVERBS.has(rWords[0])) return true

  const lWords = wordsOfSlice(left, words)
  const leftAll = new Set(lWords)
  const rightOpensCourtesy = COURTESY_PARTICLES.has(rWords[0])

  // Check nominal chunks in `right` for 3rd-person anaphors, demonstratives, or shell nouns referring to `left`
  for (const [nIdx, nom] of right.filter(x => x.kind === 'nominal').entries()) {
    const lw = words.slice(nom.first, nom.last + 1).map(w => w.toLowerCase())
    if (nIdx === 0 && ANAPHOR_FORMS.has(lw[0]) && !(lw.length === 1 && lw[0] === 'other')) return true
    if (lw.some(w => THIRD_PERSON_ANAPHORS.has(w) || DEMONSTRATIVES.has(w))) return true
    if (lw[0] === 'the' && lw.length >= 2 && (isShellWord(lw.at(-1)) || leftAll.has(lw.at(-1)))) return true
    if (lw.some(w => SHELL_HEADS.has(w))) return true
  }

  // Quantitative / comparative question over >= 2 quantities stated in `left`
  if (rightIsQuestion && countNumbersInWords(lWords) >= 2 && !rWords.some(w => SECOND_PERSON.has(w))) {
    if (rWords.some(w => WH_WORDS.has(w) || SHELL_HEADS.has(w))) return true
  }

  // Elliptical prompt tail with zero open-class content nouns and no WH-interrogative (e.g. "...Bolivia. Can you explain me?", "...Genoa. Fill me in?")
  if (!rWords.some(w => WH_WORDS.has(w)) && !hasOpenContentToken(right, words)) {
    return true
  }

  // Shared content-noun / modifier stem across premise and question (e.g. coat -> Where is the coat now?, Greta -> What is Greta's job?)
  if (!hasStrongBoundary(gap) && !rightOpensCourtesy && hasLexicalOverlap(left, right, words)) {
    return true
  }
  return false
}

// Partition a message into semantically independent parts (e.g. "Yes. So which was longer?" -> ["Yes.", "So which was longer?"]).
export function messageReading(text, chunked) {
  const {words = []} = chunked ?? {}
  if (!words.length || !chunked?.chunks?.length) return chunkReading(text, chunked)
  const spans =
    chunked.spans ??
    (() => {
      let at = 0
      return words.map(w => {
        const i = text.indexOf(w, at)
        const s = i >= 0 ? i : at
        at = s + w.length
        return [s, at]
      })
    })()
  const ordered = [...chunked.chunks].sort((a, b) => a.first - b.first)
  const gapBefore = i => (i > 0 ? text.slice(spans[ordered[i - 1].last][1], spans[ordered[i].first][0]) : '')
  const rightSlice = i => {
    const out = [ordered[i]]
    for (let j = i + 1; j < ordered.length; j++) {
      if (hasBoundary(gapBefore(j))) break
      out.push(ordered[j])
    }
    return out
  }
  const splits = new Set()
  let start = 0
  for (let i = 1; i < ordered.length; i++) {
    const c = ordered[i]
    const prev = ordered[i - 1]
    const gap = gapBefore(i)
    const left = ordered.slice(start, i)
    if (!hasPredicate(left) && !isStandaloneParticleSlice(left, words)) continue
    const right = rightSlice(i)
    if (
      !hasBoundary(gap) &&
      (prev.kind === 'conjunction' || prev.kind === 'marker' || prev.kind === 'auxiliary' || prev.kind === 'negation')
    ) {
      continue
    }
    if (!hasVerb(right)) continue
    const leftIds = new Set(left.map(x => x.id))
    const rightIds = new Set(right.map(x => x.id))
    if (left.some(x => x.verb && rightIds.has(x.verb))) continue
    const reqChanged = (c.request ?? 1) !== (prev.request ?? 1)
    if (hasBoundary(gap)) {
      let cut = false
      if (isPureDiscourseOpener(left, rightIds, words)) {
        cut = !isDanglingCommand(right, words)
      } else if (hasFiniteVerb(left) && !isDanglingCommand(right, words)) {
        const rootVerb = right.find(x => x.kind === 'verb' && (!x.verb || !leftIds.has(x.verb)))
        const rightIsQuestion = rootVerb?.form === 'interrogative' || wordsOfSlice(right, words).some(w => WH_WORDS.has(w))
        const rightIsImperative = rootVerb?.form === 'imperative'
        const isIndependentForm = Boolean(
          rootVerb &&
            (rightIsImperative ||
              rightIsQuestion ||
              right.some(x => x.kind === 'nominal' && x.role === 'subject' && x.verb === rootVerb.id))
        )
        if (
          (reqChanged || hasStrongBoundary(gap) || c.kind === 'discourse' || isIndependentForm) &&
          !isAnaphoricContinuation(left, right, words, gap, rightIsQuestion, rightIsImperative)
        ) {
          cut = true
        }
      }
      if (cut) {
        splits.add(i)
        start = i
      }
    }
  }
  let now = 1
  const chunks = ordered.map((c, i) => {
    if (splits.has(i)) now++
    return {...c, request: now}
  })
  return chunkReading(text, {...chunked, chunks})
}

export function chunkCandidates(sentences) {
  const offered = new Map()
  const fold = s => s.toLowerCase()
  const add = (value, ids) => {
    if (!value) return
    if (!offered.has(value)) offered.set(value, new Set())
    const set = offered.get(value)
    for (const id of ids) set.add(id)
  }

  for (const [s, rows] of sentences.entries()) {
    const parts = rows.sourceOrder ?? []
    const chunks = rows.chunks ?? []
    if (!parts.length) continue
    const wid = c => 'u' + s + '.' + (c?.wire ?? c?.id ?? 'x0')
    const chunkOf = new Array(parts.length)
    for (const c of chunks) for (const i of c.parts) chunkOf[i] = c
    const isGroup = i => {
      const k = chunkOf[i]?.kind
      return k === 'nominal' || k === 'marker'
    }

    for (let j = 0; j < parts.length; j++) {
      const p = parts[j]
      const cj = chunkOf[j]
      add(p.value, [wid(cj)])
      if (/\s/u.test(p.value)) {
        for (const w of p.value.split(/\s+/u)) {
          const clean = w.replace(/^[.,;:!?()[\]{}"‘’“”]+|[.,;:!?()[\]{}"‘’“”]+$/gu, '')
          if (clean) add(clean, [wid(cj)])
        }
      }
      if (p.symbol) continue
      const ids = new Set([wid(cj)])
      let value = p.value
      let nominal = isGroup(j)
      let sameChunk = true
      for (let next = j + 1; next < parts.length; next++) {
        const o = parts[next]
        const co = chunkOf[next]
        if (o.boundary || o.symbol) break
        ids.add(wid(co))
        value += ' ' + o.value
        nominal = nominal && isGroup(next)
        sameChunk = sameChunk && co === cj
        if (nominal || sameChunk) add(value, ids)
      }
    }
    for (const c of chunks) {
      if (c.kind !== 'nominal' || c.parts.length < 2) continue
      for (let a = 0; a < c.parts.length; a++) {
        for (let b = a + 2; b <= c.parts.length; b++) {
          add(c.parts.slice(a, b).map(i => parts[i].value).join(' '), [wid(c)])
        }
      }
    }
  }

  const seen = new Set([...offered.keys()].map(fold))
  const offer = (value, ids) => {
    const key = fold(value)
    if (seen.has(key)) return
    seen.add(key)
    offered.set(value, ids)
  }

  // Adjacent content-word runs & said-value runs
  for (const [s, rows] of sentences.entries()) {
    const parts = rows.sourceOrder ?? []
    const chunks = rows.chunks ?? []
    const chunkOf = new Array(parts.length)
    for (const c of chunks) for (const i of c.parts) chunkOf[i] = c
    const source = parts.flatMap((p, n) => {
      const c = chunkOf[n]
      return String(p.value)
        .split(/\s+/u)
        .filter(Boolean)
        .map((value, k) => ({...p, value, kind: c?.kind, cid: c?.wire ?? c?.id ?? 'x0', boundary: k ? false : p.boundary}))
    })
    const content = p =>
      p && !p.literal && ADJ_WORD.test(p.value) && !classesOf(p.value).length && !numberOf(p.value) && !JOINING.has(p.kind)
    const closing = p => p && !p.literal && (numberOf(p.value) !== null || UPPER_LETTER.test(p.value))
    const numericTok = p =>
      p && !p.literal && (numberOf(p.value) !== null || /^\d+(?:\.\d+)?(?::\d+)?$/u.test(p.value))
    for (let first = 0; first < source.length - 1; first++) {
      if (numericTok(source[first]) && !source[first + 1].boundary && ADJ_WORD.test(source[first + 1].value) && !JOINING.has(source[first + 1].kind)) {
        const cleanUnit = source[first + 1].value.replace(/[.,;:!?]+$/gu, '')
        if (cleanUnit) {
          offer(
            `${source[first].value} ${cleanUnit}`,
            new Set([`u${s}.${source[first].cid}`, `u${s}.${source[first + 1].cid}`])
          )
        }
      }
    }
    for (let first = 0; first < source.length; first++) {
      if (!content(source[first])) continue
      for (let last = first + 1; last < source.length && last - first <= 2; last++) {
        const p = source[last]
        if (p.boundary || (!content(p) && !closing(p)) || (last - first === 2 && !closing(p))) break
        const run = source.slice(first, last + 1)
        offer(run.map(x => x.value).join(' '), new Set(run.map(x => 'u' + s + '.' + x.cid)))
        if (!content(p)) break
      }
    }
    const plain = p => Boolean(p && !p.literal && SAID_WORD.test(p.value))
    const role = (p, ...kinds) => plain(p) && kinds.includes(p.kind)
    for (let first = 0; first < source.length; first++) {
      const before = source[first - 1]
      const infinitiveTo = Boolean(before && fold(before.value) === 'to' && role(source[first], 'verb'))
      const alone = (!before || (!plain(before) && !before.literal && before.value !== ',')) && !role(source[first], 'verb')
      if (
        !plain(source[first]) ||
        !(alone || infinitiveTo || role(before, 'verb') || (role(before, 'marker') && INTRODUCES.has(fold(before.value))))
      ) {
        continue
      }
      for (let last = first + 1; last < source.length && last - first < 5 && plain(source[last]); last++) {
        const next = source[last + 1]
        const ends = !plain(next)
        if (!ends && (alone || !role(next, 'marker', 'conjunction'))) continue
        const run = source.slice(first, last + 1)
        offer(run.map(p => p.value).join(' '), new Set(run.map(p => 'u' + s + '.' + p.cid)))
      }
    }
  }
  return offered
}

// Read a full message and produce its partitioned parts + latency measurement.
export function readVisitorMessage(text, reader) {
  const cleanText = String(text ?? '').trim()
  const t0 = performance.now()
  const chunked = reader.read(cleanText)
  const fullReading = messageReading(cleanText, chunked)
  const parts = fullReading.length
    ? fullReading.map(rows => {
        const single = [rows]
        single.fromChunker = true
        return single
      })
    : [fullReading]
  const readingMs = Number((performance.now() - t0).toFixed(3))
  return {
    text: cleanText,
    chunked,
    fullReading,
    parts,
    readingMs,
    readerName: reader.readerName ?? 'syntacticChunker',
    readerByteLength: reader.readerByteLength ?? 0
  }
}

export function buildPartInputWires(partReading) {
  const list = Array.isArray(partReading) ? partReading : []
  const offered = list.length ? chunkCandidates(list) : new Map()
  // Turn-index invariant channel wire: never expose raw turn index (0, 1, 2, ...) as a shortcut wire!
  const user = wire('user', 'channel.turn', atom('speaker', 'user'), atom('listener', 'assistant'))
  const wires = [user]
  for (const value of offered.keys()) {
    wires.push(wire('literal.' + handle(value), 'vm.value', str('text', value), ref('source', 'user')))
  }
  const order = list.flatMap(rows => (rows?.sourceOrder ?? []).map((o, k) => [String(o.value), !k || Boolean(o.boundary)]))
  return {
    wires,
    words: order.map(([w]) => w),
    pauses: order.map(([, p]) => p),
    reading: list,
    offered
  }
}
