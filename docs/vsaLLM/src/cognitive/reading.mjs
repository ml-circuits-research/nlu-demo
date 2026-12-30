// Step 1 · Reading (`src/cognitive/reading.mjs`) — vsaLLM-proposal.md §2.
// Integrates `soplang-nlu` `syntacticChunker` identically across training, evaluation, and browser Chat.
// Tracks reader byte size and latency separately from the vsaLLM policy.
// Zero diagram books, zero syntax-reader (rVSS/brainVSS) dependencies.

import {loadChunker} from '../vendor/nlu/chunker.mjs'
import {readerInput} from '../vendor/nlu/reader-input.mjs'
import {classesOf, numberOf, baseForms, looksPlural} from '../vendor/nlu/words.mjs'
import {lemmatiseWord} from '../vendor/nlu/morph.mjs'

const pickOrthoLemma = forms => {
  if (!Array.isArray(forms) || !forms.length) return ''
  if (forms.length > 1) {
    const f1 = forms[1]
    if ((/([bgmnprt])\1$/u.test(f1) || /[aeiou][a-z]+ll$/u.test(f1)) && forms.includes(f1.slice(0, -1))) {
      return f1.slice(0, -1)
    }
    return f1
  }
  return forms[0] ?? ''
}

const stemMorphWord = w => {
  const forms = lemmatiseWord(w)
  return pickOrthoLemma(forms) || String(w ?? '').toLowerCase()
}
import {
  PERSONAL_ATTRIBUTE_NOUNS,
  CURRENCY_LEXICON,
  lookupKinshipTerm,
  canonicalizeSpatialEntity,
  clockHourToSpatialRelation,
  lookupSpatialRelation,
  parseSpatialComplement
} from '../kb/lexicon.mjs'
import {
  isEntityDesignator,
  parseEntityDesignator,
  lookupUnit,
  parseNumberToken,
  parseClockTime,
  parseQuantityPhrase,
  parseFractionPhrase,
  parseMultiplierPhrase
} from '../kb/units.mjs'
import {wire, str, atom, ref, handle} from '../vsa/wires.mjs'
import {
  FIRST_PERSON,
  SECOND_PERSON,
  FEMALE_PRONOUNS,
  MALE_PRONOUNS,
  PLURAL_PRONOUNS,
  THIRD_PERSON_ANAPHORS,
  DEMONSTRATIVES,
  ANAPHOR_WORDS,
  ANAPHOR_FORMS,
  ALL_POSSESSIVES,
  ARTICLES,
  LEADING_ART,
  QUANTIFIERS,
  INDEFINITES,
  SHELL_HEADS,
  AUXILIARIES,
  MODALS,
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
  CORRECTION_CUES,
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
    // Closed-class auxiliary/modal/report or morphological inflected verb detection (strictly for isolated `{allowTestChunker: true}` unit tests)
    if (
      idx > 0 &&
      !cls.includes('article') &&
      !cls.includes('possessive') &&
      !cls.includes('quantifier') &&
      !Object.hasOwn(NUMBER_WORDS, low) &&
      (AUXILIARIES.has(low) ||
        MODALS.has(low) ||
        REPORT_VERBS.has(low) ||
        (idx <= 2 && !cls.length && baseForms(low).some(f => f !== low)))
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
    // Propagate prepositional marker & verb across coordinated nominals ("connected to B and C") in fallback chunker
    for (let i = 2; i < chunks.length; i++) {
      const cur = chunks[i]
      const conj = chunks[i - 1]
      const prev = chunks[i - 2]
      if (
        cur.kind === 'nominal' &&
        conj.kind === 'conjunction' &&
        prev.kind === 'nominal' &&
        cur.request === prev.request
      ) {
        if (prev.marker && !cur.marker) {
          cur.marker = prev.marker
          delete cur.role
        } else if (prev.role && !cur.role && !cur.marker) {
          cur.role = prev.role
        }
        if (prev.verb && !cur.verb) cur.verb = prev.verb
        cur.coordinatedWith = prev.id
      }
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

function propagateCoordinatedMarkers(chunks, parts = null) {
  for (let i = 1; i < chunks.length; i++) {
    const cur = chunks[i]
    if (cur.kind !== 'nominal') continue
    let conjIdx = -1
    let anchor = null
    if (chunks[i - 1]?.kind === 'conjunction') {
      conjIdx = i - 1
      for (let j = conjIdx - 1; j >= 0 && chunks[j].request === cur.request; j--) {
        if (chunks[j].kind === 'nominal') {
          anchor = chunks[j]
          break
        }
        if (chunks[j].kind === 'verb' || chunks[j].kind === 'marker') break
      }
    }
    if (!anchor) continue
    const conjWords = parts
      ? (chunks[conjIdx].parts ?? []).map(idx => String(parts[idx]?.value ?? '').toLowerCase())
      : String(chunks[conjIdx].text ?? '').trim().toLowerCase().split(/\s+/)
    if (!conjWords.some(w => COORD_CONJUNCTIONS.has(w))) continue

    // Also include intermediate comma-separated nominals in `A, B, and C`
    const chain = []
    let validList = true
    for (let j = chunks.indexOf(anchor) + 1; j < conjIdx; j++) {
      if (chunks[j].kind === 'nominal') chain.push(chunks[j])
      else {
        validList = false
        break
      }
    }
    const targets = validList ? [...chain, cur] : [cur]
    for (const t of targets) {
      if (anchor.marker && !t.marker && t.role !== 'subject') {
        t.marker = anchor.marker
        if (t.role === 'complement') delete t.role
      } else if (anchor.role && !t.role && !t.marker) {
        t.role = anchor.role
      }
      if (anchor.verb && !t.verb) t.verb = anchor.verb
      t.coordinatedWith = anchor.id
    }
  }
}

function repairNominalPP(chunks, parts = null) {
  propagateCoordinatedMarkers(chunks, parts)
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

function mergeEntityDesignatorChunks(chunks, parts) {
  for (let i = 0; i < chunks.length - 1; i++) {
    const cur = chunks[i]
    const next = chunks[i + 1]
    if (cur.kind !== 'nominal' || next.kind !== 'nominal') continue
    if ((next.marker && next.marker !== cur.marker) || next.role === 'subject') continue
    if (!cur.parts?.length || !next.parts?.length) continue
    const lastCurPart = cur.parts.at(-1)
    const firstNextPart = next.parts[0]
    if (firstNextPart !== lastCurPart + 1) continue
    if ((parts[lastCurPart]?.sent ?? 0) !== (parts[firstNextPart]?.sent ?? 0)) continue
    if (parts[firstNextPart]?.listSep) continue
    const combinedText = [...cur.parts, ...next.parts].map(idx => String(parts[idx]?.value ?? '')).join(' ').trim()
    if (!isEntityDesignator(combinedText)) continue
    cur.parts = [...cur.parts, ...next.parts]
    if (typeof next.last === 'number') cur.last = Math.max(cur.last ?? 0, next.last)
    cur.text = combinedText
    const deadId = next.id
    for (const other of chunks) {
      if (other.verb === deadId) other.verb = cur.id
      if (other.coordinatedWith === deadId) other.coordinatedWith = cur.id
    }
    chunks.splice(i + 1, 1)
    i--
  }
}

function annotateChunkMeta(chunks, parts) {
  for (const c of chunks) {
    const rawWords = c.parts.map(i => String(parts[i]?.value ?? ''))
    const words = rawWords.map(w => w.toLowerCase())
    const meta = {}
    const mLow = c.marker ? String(c.marker).trim().toLowerCase() : ''
    if (mLow) {
      if (REL_ADVERB_MARKERS.has(mLow)) meta.clauseKind = 'rel-adverb'
      else if (REL_MARKERS.has(mLow)) meta.clauseKind = 'relative'
      else if (PP_MARKERS.has(mLow)) meta.clauseKind = 'pp'
    }
    if (c.kind === 'nominal') {
      if (isEntityDesignator(rawWords.join(' '))) {
        meta.designator = true
      } else {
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
      }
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
    if (parts.length && /[,:]/u.test(preGap)) {
      if (preGap === ',' && /^\d{1,3}$/.test(parts.at(-1).value) && /^\d{3}$/.test(value)) {
        Object.defineProperty(entry, 'thousandJoin', {value: true, enumerable: false, configurable: true, writable: true})
      } else {
        Object.defineProperty(entry, 'listSep', {value: preGap.includes(':') ? ':' : ',', enumerable: false, configurable: true, writable: true})
      }
    }
    if (parts.length && preGap.trim() === '/' && /^\d+$/.test(parts.at(-1).value) && /^\d+$/.test(value)) {
      Object.defineProperty(entry, 'slashSep', {value: true, enumerable: false, configurable: true, writable: true})
    }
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
      if (p.listSep) Object.defineProperty(next, 'listSep', {value: p.listSep, enumerable: false, configurable: true, writable: true})
      if (p.slashSep) Object.defineProperty(next, 'slashSep', {value: true, enumerable: false, configurable: true, writable: true})
      if (p.thousandJoin) Object.defineProperty(next, 'thousandJoin', {value: true, enumerable: false, configurable: true, writable: true})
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
    mergeEntityDesignatorChunks(localChunks, localParts)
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
    const designatorDigitParts = new Set()
    for (const c of chunks) {
      for (const i of c.parts) chunkOf[i] = c
      if (c.kind === 'nominal' && c.parts.length >= 2) {
        const cTxt = c.parts.map(i => parts[i]?.value ?? '').join(' ')
        const tailIdx = c.parts.at(-1)
        const tailVal = String(parts[tailIdx]?.value ?? '').trim()
        if ((c.meta?.designator || isEntityDesignator(cTxt)) && /^\d{1,4}$/.test(tailVal)) {
          designatorDigitParts.add(tailIdx)
        }
      }
    }
    const isGroup = i => {
      const k = chunkOf[i]?.kind
      return k === 'nominal' || k === 'marker'
    }

    for (let j = 0; j < parts.length; j++) {
      const p = parts[j]
      const cj = chunkOf[j]
      if (!designatorDigitParts.has(j)) {
        add(p.value, [wid(cj)])
      }
      if (/\s/u.test(p.value)) {
        const subToks = p.value.split(/\s+/u)
        const pIsDesig = isEntityDesignator(p.value)
        for (let si = 0; si < subToks.length; si++) {
          const clean = subToks[si].replace(/^[.,;:!?()[\]{}"‘’“”]+|[.,;:!?()[\]{}"‘’“”]+$/gu, '')
          if (pIsDesig && si === subToks.length - 1 && /^\d{1,4}$/.test(clean)) continue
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

export function detectSentenceAct(partReading) {
  let sawImperative = false
  for (const rows of Array.isArray(partReading) ? partReading : []) {
    const order = rows?.sourceOrder ?? []
    const chunks = rows?.chunks ?? []
    if (order.some(o => o?.ask || o?.value === '?')) return 'interrogative'
    if (chunks.some(c => c?.kind === 'verb' && c.form === 'interrogative')) return 'interrogative'

    // Check sentence-initial WH interrogative (skipping leading courtesy/continuation particles)
    const bySent = new Map()
    for (const o of order) {
      const s = o?.sent ?? 0
      if (!bySent.has(s)) bySent.set(s, [])
      bySent.get(s).push(String(o?.value ?? '').trim().toLowerCase())
    }
    for (const sWords of bySent.values()) {
      let wi = 0
      while (wi < sWords.length && (COURTESY_PARTICLES.has(sWords[wi]) || CONTINUATION_ADVERBS.has(sWords[wi]))) {
        wi++
      }
      if (wi < sWords.length && WH_WORDS.has(sWords[wi])) {
        // Distinguish interrogative WH ("who is...", "what time...", "how many...") from declarative relative/temporal ("when she babysits, ...")
        const nextW = sWords[wi + 1] ?? ''
        const isTemporalSubord =
          (sWords[wi] === 'when' || sWords[wi] === 'where') &&
          sWords.length >= 5 &&
          !['is', 'are', 'was', 'were', 'do', 'does', 'did', 'can', 'could', 'will', 'would', 'should'].includes(nextW)
        if (!isTemporalSubord) return 'interrogative'
      }
    }

    if (chunks.some(c => c?.kind === 'verb' && c.form === 'imperative' && !c.verb)) {
      sawImperative = true
    }
  }
  return sawImperative ? 'imperative' : 'declarative'
}

export function partHasEntityDesignator(partReading) {
  for (const rows of Array.isArray(partReading) ? partReading : []) {
    const order = rows?.sourceOrder ?? []
    for (const c of rows?.chunks ?? []) {
      if (c?.kind !== 'nominal') continue
      if (c.meta?.designator) return true
      const txt = (c.parts ?? []).map(i => String(order[i]?.value ?? '')).join(' ').trim()
      if (isEntityDesignator(txt)) return true
    }
  }
  return false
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

// Extract structured syntactic clauses `(subjectNP, verb, complements, PPs, modifiers, correctionCues)`
// from `partReading` (`syntacticChunker` output) for parameter resolution in tools and Deduction.
export function extractReadingClauses(partReading) {
  const clauses = []
  for (const rows of Array.isArray(partReading) ? partReading : []) {
    const order = rows?.sourceOrder ?? []
    const chunks = rows?.chunks ?? []
    if (!order.length || !chunks.length) continue

    const wordsOf = c => (c?.parts ?? []).map(i => String(order[i]?.value ?? '')).filter(Boolean)
    const textOf = c => wordsOf(c).join(' ').trim()
    const lowWords = order.map(o => String(o?.value ?? '').toLowerCase())

    const hasLeadingCorrectionParticle = chunks.some(
      (c, idx) =>
        idx <= 2 &&
        (c.kind === 'discourse' || c.kind === 'modifier' || c.kind === 'negation') &&
        wordsOf(c).some(w => CORRECTION_CUES.has(w.toLowerCase()) || NEGATIVE_PARTICLES.has(w.toLowerCase()))
    )

    const byId = new Map(chunks.map(c => [c.id, c]))
    const isDependentParticiple = c =>
      c.kind === 'verb' &&
      (!c.form || c.form === 'nonfinite') &&
      Boolean(c.verb && (byId.get(c.verb)?.kind === 'nominal' || byId.get(c.verb)?.kind === 'verb'))
    const verbs = chunks.filter(c => c.kind === 'verb' && !isDependentParticiple(c))
    if (!verbs.length) {
      const nomChunks = chunks.filter(
        c => c.kind === 'nominal' || (c.kind === 'modifier' && !CORRECTION_CUES.has(textOf(c).toLowerCase()))
      )
      // Check for verbless `[Subject NP] [PP]` ("Chess club on Thursdays.") or noun/verb chunker merge ("Our flight boards at 16:50.")
      if (nomChunks.length >= 2 && !nomChunks[0].marker && nomChunks.slice(1).some(c => Boolean(c.marker))) {
        const firstWords = wordsOf(nomChunks[0])
        const contentStart = firstWords.findIndex(
          w =>
            !ALL_POSSESSIVES.has(w.toLowerCase()) &&
            !ARTICLES.has(w.toLowerCase()) &&
            !LEADING_ART.has(w.toLowerCase()) &&
            !DEMONSTRATIVES.has(w.toLowerCase())
        )
        const contentCount = contentStart >= 0 ? firstWords.length - contentStart : firstWords.length
        const tailWord = (firstWords.at(-1) ?? '').toLowerCase()
        const prevContentWord = (firstWords.at(-2) ?? '').toLowerCase()
        const leadLow = (firstWords[0] ?? '').toLowerCase()
        const tailForms = tailWord ? baseForms(tailWord) : []
        const tailIsMergedVerb =
          contentStart > 0 &&
          contentCount >= 2 &&
          numberOf(leadLow) === null &&
          !QUANTIFIERS.has(leadLow) &&
          Boolean(prevContentWord) &&
          !looksPlural(prevContentWord) &&
          looksPlural(tailWord) &&
          !lookupKinshipTerm(tailWord) &&
          !Object.hasOwn(PERSONAL_ATTRIBUTE_NOUNS, tailWord) &&
          tailForms.some(f => f !== tailWord)
        const subjTokens = tailIsMergedVerb ? firstWords.slice(0, -1) : firstWords
        const vText = tailIsMergedVerb ? firstWords.at(-1) : ''
        const vLemma = tailIsMergedVerb ? tailForms.find(f => f !== tailWord) || tailWord : ''
        const lowToks = subjTokens.map(w => w.toLowerCase())
        const subjectNP = {
          chunkId: nomChunks[0].id,
          rawTokens: subjTokens,
          rawText: subjTokens.join(' '),
          appositiveTokens: [],
          isFirstPerson: lowToks.length === 1 && FIRST_PERSON.has(lowToks[0]),
          isSecondPerson: lowToks.length === 1 && SECOND_PERSON.has(lowToks[0]),
          isAnaphor: lowToks.length === 1 && ANAPHOR_WORDS.has(lowToks[0])
        }
        const restComps = nomChunks.slice(1).map(c => ({
          chunkId: c.id,
          kind: c.kind,
          role: c.role || (c.marker ? 'pp' : 'complement'),
          marker: c.marker ? String(c.marker).toLowerCase() : '',
          words: wordsOf(c),
          text: textOf(c),
          expandedText: textOf(c),
          trailingModifier: '',
          coordinatedWith: c.coordinatedWith || null
        }))
        clauses.push({
          isFragment: false,
          form: 'declarative',
          verbId: null,
          verbText: vText,
          verbLemma: vLemma,
          negated: chunks.some(c => c.kind === 'negation' && !NEGATIVE_PARTICLES.has(textOf(c).toLowerCase())),
          hasCorrectionCue: hasLeadingCorrectionParticle,
          isExplicitMeanCorrection: false,
          subjectNP,
          subjectInherited: false,
          complements: restComps
        })
        continue
      }

      // Verbless elliptical fragment (e.g. "No, 10:30.", "Actually, on Friday.")
      const fragComps = nomChunks.map(c => ({
        chunkId: c.id,
        kind: c.kind,
        role: c.role || 'complement',
        marker: c.marker ? String(c.marker).toLowerCase() : '',
        words: wordsOf(c),
        text: textOf(c),
        coordinatedWith: c.coordinatedWith || null
      }))
      if (fragComps.length) {
        clauses.push({
          isFragment: true,
          form: 'fragment',
          verbId: null,
          verbText: '',
          verbLemma: '',
          negated: chunks.some(c => c.kind === 'negation' && !NEGATIVE_PARTICLES.has(textOf(c).toLowerCase())),
          hasCorrectionCue: hasLeadingCorrectionParticle,
          isExplicitMeanCorrection: false,
          subjectNP: null,
          complements: fragComps
        })
      }
      continue
    }

    let lastSubjectNP = null
    for (let vi = 0; vi < verbs.length; vi++) {
      const v = verbs[vi]
      const vWords = wordsOf(v)
      const vText = vWords.join(' ').trim()
      const headV = (vWords.at(-1) || vText).toLowerCase()
      const vForms = baseForms(headV)
      const vLemma = pickOrthoLemma(vForms) || stemMorphWord(headV)
      const negated = Boolean(
        v.negated ||
          v.meta?.negated ||
          chunks.some(c => c.kind === 'negation' && c.verb === v.id)
      )

      const subjChunk = chunks.find(c => c.kind === 'nominal' && c.role === 'subject' && c.verb === v.id)
      const prevVerbPartEnd = vi > 0 ? (verbs[vi - 1].parts?.at(-1) ?? -1) : -1
      const subjSent = subjChunk?.parts?.length ? (order[subjChunk.parts[0]]?.sent ?? 0) : -1
      // Collect pre-verbal quantifier/modifier chunks attached to `v` immediately preceding `subjChunk` in the same sentence
      // (e.g. "All green, cold things are red." where k1=['All', 'green'] precedes k2=['cold', 'things']!).
      const subjIsPreVerbal = Boolean(subjChunk?.parts?.length && v.parts?.length && subjChunk.parts.at(-1) < v.parts[0])
      const preSubjChunks =
        subjChunk && subjIsPreVerbal && v.form !== 'interrogative'
          ? chunks.filter(
              c =>
                c.id !== subjChunk.id &&
                c.verb === v.id &&
                !c.marker &&
                (c.kind === 'nominal' || c.kind === 'modifier') &&
                c.parts?.length &&
                c.parts[0] > prevVerbPartEnd &&
                c.parts.at(-1) < subjChunk.parts[0] &&
                (order[c.parts[0]]?.sent ?? 0) === subjSent &&
                !wordsOf(c).some(w => WH_WORDS.has(w.toLowerCase())) &&
                !(c.kind === 'modifier' && CORRECTION_CUES.has(textOf(c).toLowerCase()))
            )
          : []
      const preSubjIds = new Set(preSubjChunks.map(c => c.id))
      let subjectNP = null
      let subjectInherited = false

      if (subjChunk) {
        // Include appositive nominal chunks attached directly to `subjChunk` without prepositional marker
        // (e.g. k1="My daughter", k2="Elena" with k2.verb === k1.id)
        const apposChildren = chunks.filter(
          c => c.kind === 'nominal' && !c.marker && c.verb === subjChunk.id && c.id !== subjChunk.id
        )
        const possessorChildren = chunks.filter(
          c => c.kind === 'nominal' && (c.marker === "'s" || c.marker === '’s') && c.verb === subjChunk.id
        )
        const ofChildren = chunks.filter(
          c => c.kind === 'nominal' && String(c.marker ?? '').toLowerCase() === 'of' && c.verb === subjChunk.id
        )
        const allSubjParts = [
          ...preSubjChunks.flatMap(p => p.parts ?? []),
          ...(subjChunk.parts ?? []),
          ...apposChildren.flatMap(a => a.parts ?? [])
        ].sort((a, b) => a - b)
        const rawTokens = allSubjParts.map(i => String(order[i]?.value ?? '')).filter(Boolean)
        const possessorTokens = possessorChildren.flatMap(wordsOf)
        const ofModifierTokens = ofChildren.flatMap(wordsOf)
        const lowToks = rawTokens.map(w => w.toLowerCase())
        const isFirstPerson = lowToks.length === 1 && FIRST_PERSON.has(lowToks[0])
        const isSecondPerson = lowToks.length === 1 && SECOND_PERSON.has(lowToks[0])
        const isAnaphor =
          lowToks.length === 1 &&
          (ANAPHOR_WORDS.has(lowToks[0]) || THIRD_PERSON_ANAPHORS.has(lowToks[0]) || DEMONSTRATIVES.has(lowToks[0]))
        const hasFirstPersonPossessive = Boolean(
          (lowToks[0] && (lowToks[0] === 'my' || lowToks[0] === 'our')) ||
            (possessorTokens[0] && ['my', 'our'].includes(possessorTokens[0].toLowerCase()))
        )

        // Extract pre-head conjunctive modifiers when 2+ modifiers precede a subject head noun ("All green, cold things", "Every big and furry animal")
        let conjunctiveModifiers = []
        if (rawTokens.length >= 3 && (preSubjChunks.length > 0 || lowToks.includes('and'))) {
          let mStart = 0
          while (
            mStart < rawTokens.length - 1 &&
            (QUANTIFIERS.has(lowToks[mStart]) ||
              LEADING_ART.has(lowToks[mStart]) ||
              ARTICLES.has(lowToks[mStart]) ||
              ['every', 'each', 'no', 'any'].includes(lowToks[mStart]))
          ) {
            mStart++
          }
          const modSlice = rawTokens
            .slice(mStart, -1)
            .map(w => w.replace(/^[,;]+|[,;]+$/g, '').trim())
            .filter(w => w && !COORD_CONJUNCTIONS.has(w.toLowerCase()))
          if (modSlice.length >= 2) {
            conjunctiveModifiers = modSlice
          }
        }

        const subjHeadLow = (rawTokens.at(-1) ?? '').toLowerCase()
        const attachOfToFull =
          ofModifierTokens.length > 0 &&
          !['session', 'part', 'edition', 'episode', 'meeting', 'relation', 'relationship', 'length', 'weight', 'opposite', 'antonym', 'kind', 'type', 'number', 'amount', 'total'].includes(subjHeadLow)
        const fullText = attachOfToFull
          ? `${rawTokens.join(' ')} of ${ofModifierTokens.join(' ')}`
          : rawTokens.join(' ')

        subjectNP = {
          chunkId: subjChunk.id,
          rawTokens,
          rawText: rawTokens.join(' '),
          fullText,
          appositiveTokens: apposChildren.flatMap(wordsOf),
          possessorTokens,
          ofModifierTokens,
          ...(conjunctiveModifiers.length ? {conjunctiveModifiers} : {}),
          hasFirstPersonPossessive,
          isFirstPerson,
          isSecondPerson,
          isAnaphor
        }
        lastSubjectNP = subjectNP
      } else if (vi > 0 && lastSubjectNP) {
        const prevVIdx = chunks.indexOf(verbs[vi - 1])
        const curVIdx = chunks.indexOf(v)
        const between = chunks.slice(prevVIdx + 1, curVIdx)
        if (between.some(c => c.kind === 'conjunction') && !between.some(c => c.role === 'subject')) {
          subjectNP = lastSubjectNP
          subjectInherited = true
        }
      }

      // Collect direct complements, PPs, and post-verbal modifiers attached to `v` (excluding merged pre-subject modifiers!)
      const rawAttached = chunks.filter(
        c =>
          c.id !== subjChunk?.id &&
          !preSubjIds.has(c.id) &&
          c.verb === v.id &&
          (c.kind === 'nominal' || c.kind === 'modifier')
      )

      const complements = []
      for (let ci = 0; ci < rawAttached.length; ci++) {
        const c = rawAttached[ci]
        const cWords = wordsOf(c)
        const cText = cWords.join(' ').trim()
        if (c.kind === 'modifier' && CORRECTION_CUES.has(cText.toLowerCase())) continue

        // Merge adjacent compound numeric measure complements of the same verb ("1 hour" + "15 minutes")
        const next = rawAttached[ci + 1]
        if (
          c.kind === 'nominal' &&
          !c.marker &&
          next?.kind === 'nominal' &&
          !next.marker &&
          !next.coordinatedWith &&
          /\d/.test(cText) &&
          /\d/.test(textOf(next))
        ) {
          const spanStart = c.parts[0]
          const spanEnd = next.parts.at(-1)
          const combinedWords = []
          for (let k = spanStart; k <= spanEnd; k++) {
            if (order[k]?.value) combinedWords.push(String(order[k].value))
          }
          complements.push({
            chunkId: c.id,
            kind: 'nominal',
            role: c.role || 'complement',
            marker: '',
            words: combinedWords,
            text: combinedWords.join(' '),
            trailingModifier: '',
            coordinatedWith: null
          })
          ci++
          continue
        }

        // Attach trailing adjective modifier like "old" onto "<N> years" ("9 years" + "old" -> trailingModifier: "old")
        let trailingModifier = ''
        if (
          c.kind === 'nominal' &&
          next?.kind === 'modifier' &&
          textOf(next).toLowerCase() === 'old'
        ) {
          trailingModifier = 'old'
          ci++
        }

        // Include nominal PP children attached to `c` (e.g. "on level B2", "850 euros per month")
        const unmarkedApposChildren = chunks.filter(
          ch => ch.kind === 'nominal' && !ch.marker && ch.verb === c.id && ch.id !== c.id
        )
        const designatorAppos = unmarkedApposChildren.filter(ch =>
          isEntityDesignator(`${cText} ${textOf(ch)}`)
        )
        const effCWords = designatorAppos.length
          ? [...cWords, ...designatorAppos.flatMap(wordsOf)]
          : cWords
        const effCText = effCWords.join(' ').trim()

        const ppChildren = chunks.filter(
          ch => ch.kind === 'nominal' && ch.verb === c.id && ch.marker !== "'s" && ch.marker !== '’s'
        )
        const compPossChildren = chunks.filter(
          ch => ch.kind === 'nominal' && (ch.marker === "'s" || ch.marker === '’s') && ch.verb === c.id
        )
        const compOfChildren = chunks.filter(
          ch => ch.kind === 'nominal' && String(ch.marker ?? '').toLowerCase() === 'of' && ch.verb === c.id
        )
        const namingParticiple = chunks.find(
          ch => ch.kind === 'verb' && ch.form === 'nonfinite' && ch.verb === c.id && /^(?:named|called)$/i.test(textOf(ch))
        )
        const namedComp = namingParticiple
          ? chunks.find(ch => ch.kind === 'nominal' && ch.verb === namingParticiple.id)
          : null
        const nonDesigAppos = unmarkedApposChildren.filter(ch => !designatorAppos.includes(ch))
        const descParticiples = chunks.filter(
          ch =>
            isDependentParticiple(ch) &&
            !/^(?:named|called)$/i.test(textOf(ch)) &&
            (ch.verb === c.id || (ch.verb === v.id && ch.parts?.[0] > (c.parts?.at(-1) ?? -1)))
        )
        const descPartIds = new Set(descParticiples.map(ch => ch.id))
        const descPartChildren = descParticiples.length
          ? chunks.filter(ch => descPartIds.has(ch.verb) && (ch.kind === 'nominal' || ch.kind === 'modifier'))
          : []
        const fullParts = [
          ...(c.parts ?? []),
          ...ppChildren.flatMap(ch => ch.parts ?? []),
          ...descParticiples.flatMap(ch => ch.parts ?? []),
          ...descPartChildren.flatMap(ch => ch.parts ?? [])
        ].sort((a, b) => a - b)
        const fullWords =
          fullParts.length > (c.parts?.length ?? 0) && fullParts.at(-1) - fullParts[0] <= 6
            ? Array.from({length: fullParts.at(-1) - fullParts[0] + 1}, (_, d) => String(order[fullParts[0] + d]?.value ?? '')).filter(Boolean)
            : effCWords

        complements.push({
          chunkId: c.id,
          kind: c.kind,
          role: c.role || (c.marker ? 'pp' : 'complement'),
          marker: c.marker ? String(c.marker).toLowerCase() : '',
          words: effCWords,
          text: effCText,
          expandedText: fullWords.join(' ').trim(),
          hasParticipialModifier: descParticiples.length > 0,
          possessorTokens: compPossChildren.flatMap(wordsOf),
          ofTokens: compOfChildren.flatMap(wordsOf),
          namedEntity: namedComp ? textOf(namedComp) : nonDesigAppos.length ? nonDesigAppos.map(textOf).join(' ') : '',
          trailingModifier,
          coordinatedWith: c.coordinatedWith || null
        })
      }

      // Copula auxiliary + gerund predicate on an attribute subject ("My hobby is cycling.", "My job is teaching.")
      let effVerbText = vText
      let effVerbLemma = vLemma
      if (complements.length === 0 && subjectNP && /ing$/i.test(headV)) {
        const copulaAux = chunks.find(
          ch => ch.kind === 'auxiliary' && ch.verb === v.id && /^(?:is|are|was|were)$/i.test(textOf(ch))
        )
        const sHeadLow = (subjectNP.rawTokens.at(-1) ?? '').toLowerCase()
        const sHasFavorite = subjectNP.rawTokens.some(t => /^(?:favorite|favourite)$/i.test(t))
        if (copulaAux && (Object.hasOwn(PERSONAL_ATTRIBUTE_NOUNS, sHeadLow) || sHasFavorite)) {
          effVerbText = textOf(copulaAux)
          effVerbLemma = 'be'
          complements.push({
            chunkId: v.id,
            kind: 'nominal',
            role: 'complement',
            marker: '',
            words: vWords,
            text: vText,
            expandedText: vText,
            possessorTokens: [],
            ofTokens: [],
            namedEntity: '',
            trailingModifier: '',
            coordinatedWith: null
          })
        }
      }

      const isExplicitMeanCorrection =
        Boolean(subjectNP?.isFirstPerson) &&
        (effVerbLemma === 'mean' || (hasLeadingCorrectionParticle && REPORT_VERBS.has(effVerbLemma)))

      const vSent = v.parts?.length ? (order[v.parts[0]]?.sent ?? 0) : 0
      const sentEntries = order.filter(o => (o?.sent ?? 0) === vSent)
      const sentFirstLow = String(sentEntries[0]?.value ?? '').toLowerCase()
      const sentHasAsk =
        v.form === 'interrogative' ||
        sentEntries.some(o => Boolean(o?.ask) || o?.value === '?') ||
        (WH_WORDS.has(sentFirstLow) &&
          chunks.some(c => c.kind === 'auxiliary' && c.verb === v.id && (c.parts?.[0] ?? 999) < (v.parts?.[0] ?? 0)))
      const allClauseParts = [
        ...(subjectNP?.chunkId ? (byId.get(subjectNP.chunkId)?.parts ?? []) : []),
        ...(v.parts ?? []),
        ...complements.flatMap(c => (c.chunkId ? (byId.get(c.chunkId)?.parts ?? []) : []))
      ].filter(Number.isInteger)
      const tokenSpan = allClauseParts.length
        ? [Math.min(...allClauseParts), Math.max(...allClauseParts)]
        : [v.parts?.[0] ?? 0, v.parts?.at(-1) ?? 0]

      // Extract relative clauses attached to the subject nominal chunk (`Every X [that chases a Y] sees a Z`)
      const relativeClauses = []
      if (subjectNP?.chunkId) {
        for (const rc of chunks) {
          if (rc.kind !== 'verb' || rc.verb !== subjectNP.chunkId) continue
          const rcWords = wordsOf(rc)
          const rcTail = (rcWords.at(-1) ?? '').toLowerCase()
          const rcForms = rcTail ? baseForms(rcTail) : []
          const rcLemma = rcForms.find(f => f !== rcTail) || rcTail
          const rcObjChunk = chunks.find(c => (c.kind === 'nominal' || c.kind === 'modifier') && c.verb === rc.id && c.role !== 'subject')
          const rcObjText = rcObjChunk ? textOf(rcObjChunk).replace(/^(?:the|a|an)\s+/i, '').trim() : ''
          const rcNeg = Boolean(rc.negated) || chunks.some(c => c.kind === 'negation' && c.verb === rc.id)
          if (rcLemma) {
            relativeClauses.push({
              verbId: rc.id,
              rel: rcLemma,
              marker: rc.marker ? String(rc.marker).toLowerCase() : 'that',
              varRole: 'subject',
              objectArg: rcObjText,
              polarity: rcNeg ? 'neg' : 'pos'
            })
          }
        }
      }

      // Build explicit binary / copular relational predicate (fixing the `be`/`!be` distinction & keeping `connected_to` distinct!)
      const comp0 = complements[0] ?? null
      const cleanSubjArg = String(subjectNP?.fullText || subjectNP?.rawText || '').replace(/^(?:the|a|an)\s+/i, '').trim()
      const cleanObjArg = comp0 ? String(comp0.expandedText || comp0.text || '').replace(/^(?:the|a|an)\s+/i, '').trim() : ''
      const polLabel = negated || /^no\s+/i.test(String(subjectNP?.rawText ?? '')) ? 'neg' : 'pos'
      const isConnClause =
        ['connect', 'link', 'join'].includes(effVerbLemma) ||
        (effVerbLemma === 'be' &&
          complements.some(c => /\b(?:connected|linked|joined)\b/i.test(c.text) || (['road', 'edge', 'link', 'bridge'].includes(c.text.replace(/^(?:a|an|the)\s+/i, '').toLowerCase()))))
      let predicate = null
      if (isConnClause) {
        predicate = {
          kind: 'binary_rel',
          rel: 'connected_to',
          symmetric: true,
          subjectArg: cleanSubjArg,
          objectArg: cleanObjArg,
          marker: comp0?.marker || '',
          polarity: polLabel,
          relativeClauses,
          sentIdx: vSent,
          tokenSpan
        }
      } else if (effVerbLemma === 'be') {
        predicate = {
          kind: 'copular',
          rel: comp0?.kind === 'modifier' ? 'has_prop' : 'is_a',
          symmetric: false,
          subjectArg: cleanSubjArg,
          objectArg: cleanObjArg,
          marker: comp0?.marker || '',
          polarity: polLabel,
          relativeClauses,
          sentIdx: vSent,
          tokenSpan
        }
      } else if (effVerbLemma) {
        predicate = {
          kind: 'binary_rel',
          rel: effVerbLemma,
          symmetric: false,
          subjectArg: cleanSubjArg,
          objectArg: cleanObjArg,
          marker: comp0?.marker || '',
          polarity: polLabel,
          relativeClauses,
          sentIdx: vSent,
          tokenSpan
        }
      }

      clauses.push({
        isFragment: false,
        form: sentHasAsk ? 'interrogative' : (v.form || 'declarative'),
        isQuestion: Boolean(sentHasAsk),
        sentIdx: vSent,
        tokenSpan,
        verbId: v.id,
        verbText: effVerbText,
        verbLemma: effVerbLemma,
        negated,
        hasCorrectionCue: hasLeadingCorrectionParticle || isExplicitMeanCorrection || lowWords.some(w => CORRECTION_CUES.has(w)),
        isExplicitMeanCorrection,
        subjectNP,
        subjectInherited,
        complements,
        relativeClauses,
        predicate
      })
    }
  }
  return clauses
}

// Extract coordinated endpoint nominals from `partReading` (e.g. "A is connected to B and C" -> ["B", "C"]).
export function extractCoordinatedEndpoints(partReading, rawObjText = '') {
  const cleanRaw = String(rawObjText ?? '').trim()
  const clauses = extractReadingClauses(partReading)
  for (const cl of clauses) {
    const groups = new Map()
    for (const comp of cl.complements) {
      if (comp.kind !== 'nominal') continue
      const rootId = comp.coordinatedWith || comp.chunkId
      if (!groups.has(rootId)) groups.set(rootId, [])
      groups.get(rootId).push(comp.text)
    }
    for (const list of groups.values()) {
      if (list.length >= 2) {
        if (
          !cleanRaw ||
          /\b(?:and|or)\b/i.test(cleanRaw) ||
          (list.every(item => cleanRaw.toLowerCase().includes(item.toLowerCase())))
        ) {
          return list
        }
      }
    }
  }
  if (/\s+and\s+/i.test(cleanRaw)) {
    const stripped = cleanRaw.replace(/^(?:to|with|between|from)\s+/i, '').trim()
    const parts = stripped
      .split(/\s*,\s*(?:and\s+)?|\s+and\s+/i)
      .map(s => s.replace(/^(?:to|with)\s+/i, '').trim())
      .filter(Boolean)
    if (parts.length >= 2) return parts
  }
  return cleanRaw ? [cleanRaw] : []
}

// Parse a subject NP's tokens into `{owner, aliases, isUser}` preserving multi-word event heads
// ("pottery class", "morning ferry") and splitting possessor + relational role + Proper Name appositions
// ("my cousin Ilario" -> owner "Ilario", aliases ["cousin"]; "my son Leo" -> owner "Leo", aliases ["son"]).
export function parseSubjectOwnerAndAliases(subjectNP) {
  if (!subjectNP || !subjectNP.rawTokens?.length) {
    return {owner: '', aliases: [], isUser: false, isAnaphor: false}
  }
  if (subjectNP.isFirstPerson) {
    return {owner: '', aliases: [], isUser: true, isAnaphor: false}
  }
  if (subjectNP.isSecondPerson) {
    return {owner: '', aliases: [], isAssistant: true, isUser: false, isAnaphor: false}
  }
  if (subjectNP.isAnaphor) {
    return {owner: '', aliases: [], isUser: false, isAnaphor: true, anaphor: subjectNP.rawText.toLowerCase()}
  }

  // Strip leading possessive / determiner ("my", "our", "the", "a", "an", "his", "her", "their", "this", "that", "each")
  const rawFirstLow = subjectNP.rawTokens[0]?.toLowerCase() ?? ''
  const hadFirstPersonPoss = rawFirstLow === 'my' || rawFirstLow === 'our'
  const tokens = [...subjectNP.rawTokens]
  const hadPossessive = tokens.length > 1 && ALL_POSSESSIVES.has(tokens[0].toLowerCase())
  while (
    tokens.length > 1 &&
    (ALL_POSSESSIVES.has(tokens[0].toLowerCase()) ||
      ARTICLES.has(tokens[0].toLowerCase()) ||
      LEADING_ART.has(tokens[0].toLowerCase()) ||
      DEMONSTRATIVES.has(tokens[0].toLowerCase()) ||
      tokens[0].toLowerCase() === 'each')
  ) {
    tokens.shift()
  }

  // Unwrap shell container subjects like "Each session of the woodwork evening course" -> "woodwork evening course"
  if (
    tokens.length === 1 &&
    ['session', 'part', 'edition', 'episode', 'meeting'].includes(tokens[0].toLowerCase()) &&
    subjectNP.ofModifierTokens?.length
  ) {
    return parseSubjectOwnerAndAliases({
      rawTokens: subjectNP.ofModifierTokens,
      rawText: subjectNP.ofModifierTokens.join(' '),
      appositiveTokens: [],
      possessorTokens: [],
      ofModifierTokens: [],
      isFirstPerson: false,
      isSecondPerson: false,
      isAnaphor: false
    })
  }

  // Check for attribute-slot subjects:
  //   (a) "My hobby" / "My name" / "My favorite food" / "My favorite color" -> owner is self (`isUser: true`), `attributeField` set
  //   (b) "My sister's hobby" / "Elena's job" -> owner is possessor ("sister" / "Elena"), `attributeField` set
  const headLow = (tokens.at(-1) ?? '').toLowerCase()
  const hasFavoriteModifier = tokens.length >= 2 && /^(?:favorite|favourite)$/i.test(tokens[0])
  const favoriteSubfield = hasFavoriteModifier
    ? ['food', 'foods', 'dish', 'meal'].includes(headLow)
      ? 'favorite_food'
      : ['color', 'colour', 'colors', 'colours'].includes(headLow)
        ? 'favorite_color'
        : ['drink', 'beverage'].includes(headLow)
          ? 'favorite_drink'
          : ['music', 'song', 'band'].includes(headLow)
            ? 'favorite_music'
            : 'preference'
    : null
  const attrField =
    tokens.length === 1 && Object.hasOwn(PERSONAL_ATTRIBUTE_NOUNS, headLow)
      ? PERSONAL_ATTRIBUTE_NOUNS[headLow]
      : favoriteSubfield

  if (attrField && subjectNP.possessorTokens?.length) {
    const possParsed = parseSubjectOwnerAndAliases({
      rawTokens: subjectNP.possessorTokens,
      rawText: subjectNP.possessorTokens.join(' '),
      appositiveTokens: [],
      possessorTokens: [],
      ofModifierTokens: [],
      isFirstPerson: false,
      isSecondPerson: false,
      isAnaphor: false
    })
    return {
      ...possParsed,
      attributeField: attrField,
      ...(hasFavoriteModifier ? {attributeQualifier: tokens.slice(1).join(' ')} : {})
    }
  }
  if (attrField && hadFirstPersonPoss) {
    return {
      owner: '',
      aliases: [],
      isUser: true,
      isAnaphor: false,
      attributeField: attrField,
      ...(hasFavoriteModifier ? {attributeQualifier: tokens.slice(1).join(' ')} : {})
    }
  }

  // Genitive possessor on non-attribute object ("Elena's train leaves at 14:30" -> owner "Elena's train", aliases ["train", "Elena"])
  if (subjectNP.possessorTokens?.length) {
    const possParsed = parseSubjectOwnerAndAliases({
      rawTokens: subjectNP.possessorTokens,
      rawText: subjectNP.possessorTokens.join(' '),
      appositiveTokens: [],
      possessorTokens: [],
      ofModifierTokens: [],
      isFirstPerson: false,
      isSecondPerson: false,
      isAnaphor: false
    })
    const objHead = tokens.join(' ').replace(/^[,;]+|[,;]+$/g, '').trim()
    if (possParsed.owner && objHead) {
      const fullGenitive = `${possParsed.owner}'s ${objHead}`
      const aliases = [...new Set([objHead, possParsed.owner, ...possParsed.aliases].filter(a => a && a.toLowerCase() !== fullGenitive.toLowerCase()))]
      return {owner: fullGenitive, aliases, isUser: false, isAnaphor: false}
    }
  }

  const isProperNameWord = w =>
    /^[A-Z][\p{L}'-]+$/u.test(w) &&
    !/^[A-Z0-9]+$/u.test(w) && // exclude all-caps codes like "B2", "TV", "ID"
    !CLOSED_CLASS_WORDS.has(w.toLowerCase())

  // Case 1: Explicit appositive chunks ("My daughter" + "Elena", or "Ilario" + "my cousin")
  if (tokens.length >= 2) {
    // Trailing Proper Name(s) after lowercase role noun(s): e.g. ["cousin", "Ilario"], ["older", "sister", "Zdenka"]
    let propStart = tokens.length
    while (propStart > 0 && (isProperNameWord(tokens[propStart - 1]) || /^(?:Dr|Mr|Mrs|Ms|Prof)\.?$/.test(tokens[propStart - 1]))) {
      propStart--
    }
    const rolePrefix = tokens.slice(0, propStart)
    const properSuffix = tokens.slice(propStart)
    if (
      rolePrefix.length >= 1 &&
      properSuffix.length >= 1 &&
      rolePrefix.every(w => /^[a-z]/u.test(w)) &&
      (hadPossessive || subjectNP.appositiveTokens?.length > 0)
    ) {
      const owner = properSuffix.join(' ')
      const fullRole = rolePrefix.join(' ')
      const headRole = rolePrefix.at(-1)
      const aliases = [...new Set([fullRole, headRole].filter(a => a && a.toLowerCase() !== owner.toLowerCase()))]
      return {owner, aliases, isUser: false, isAnaphor: false}
    }

    // Group/classifier prefix + Proper Name ("Team Iris" -> owner "Team Iris", aliases ["Iris"])
    // Note: never add the generic shared classifier ("team", "group") as an alias, or "Team Iris" and "Team Nuc" would collide!
    if (
      tokens.length === 2 &&
      /^(?:team|group|club|squad|crew|unit|house|camp)$/i.test(tokens[0]) &&
      isProperNameWord(tokens[1])
    ) {
      const owner = tokens.join(' ')
      return {owner, aliases: [tokens[1]], isUser: false, isAnaphor: false}
    }

    // Leading Proper Name followed by lowercase role apposition ("Ilario, my cousin")
    if (isProperNameWord(tokens[0]) && subjectNP.appositiveTokens?.length) {
      const appClean = subjectNP.appositiveTokens
        .map(w => w.replace(/^[,;]+|[,;]+$/g, ''))
        .filter(w => w && !ALL_POSSESSIVES.has(w.toLowerCase()) && !ARTICLES.has(w.toLowerCase()))
      const ownerToks = tokens.slice(0, tokens.length - subjectNP.appositiveTokens.length)
        .map(w => w.replace(/^[,;]+|[,;]+$/g, ''))
        .filter(Boolean)
      if (ownerToks.length && appClean.length && appClean.every(w => /^[a-z]/u.test(w))) {
        const owner = ownerToks.join(' ')
        const fullRole = appClean.join(' ')
        const headRole = appClean.at(-1)
        const aliases = [...new Set([fullRole, headRole].filter(a => a && a.toLowerCase() !== owner.toLowerCase()))]
        return {owner, aliases, isUser: false, isAnaphor: false}
      }
    }
  }

  // Case 2: Multi-word event/object/role NP ("pottery class", "Spanish lesson", "morning bus", "younger brother")
  const owner = tokens.join(' ').replace(/^[,;]+|[,;]+$/g, '').trim()
  const headNoun = tokens.length >= 2 ? tokens.at(-1).replace(/^[,;]+|[,;]+$/g, '') : ''
  const aliases =
    headNoun &&
    /^[a-z]{3,}$/u.test(headNoun) &&
    headNoun.toLowerCase() !== owner.toLowerCase() &&
    !CLOSED_CLASS_WORDS.has(headNoun.toLowerCase())
      ? [headNoun]
      : []
  return {owner, aliases, isUser: false, isAnaphor: false}
}

const isThirdPersonProperEntity = raw => {
  const s = String(raw ?? '').replace(/^[,;:]+|[,;:.?!]+$/g, '').trim()
  if (!s) return false
  const toks = s.split(/\s+/).filter(Boolean)
  if (!toks.length || toks.length > 3) return false
  const low0 = toks[0].toLowerCase()
  if (FIRST_PERSON.has(low0) || SECOND_PERSON.has(low0) || WH_WORDS.has(low0) || CLOSED_CLASS_WORDS.has(low0)) {
    return false
  }
  return toks.every(t => /^[A-Z][\p{L}'-]+$/u.test(t) && !CLOSED_CLASS_WORDS.has(t.toLowerCase()))
}

// Extract NP-internal possessive & appositive 3rd-person kinship triples from `partReading`
// ("Ashley's daughter, Lillian, asked...", "Ashley's brother Mark went... with his son Leo.",
//  "David and his sister Maya visited their grandfather Arthur.", "Martha, the mother of Daniel, ...").
export function extractEmbeddedKinshipRelations(partReading) {
  const rawOut = []
  const seen = new Set()
  const globalGenderByKey = new Map()
  const recordGlobalGender = (name, gender) => {
    const k = String(name ?? '').trim().toLowerCase()
    if (k && gender && !globalGenderByKey.has(k)) globalGenderByKey.set(k, gender)
  }
  const pushKin = (subj, obj, kinSpec, objGender = null) => {
    const cleanS = String(subj ?? '').replace(/^[,;:]+|[,;:.?!]+$/g, '').trim()
    const cleanO = String(obj ?? '').replace(/^[,;:]+|[,;:.?!]+$/g, '').trim()
    if (!isThirdPersonProperEntity(cleanS) || !isThirdPersonProperEntity(cleanO)) return
    if (cleanS.toLowerCase() === cleanO.toLowerCase()) return
    if (kinSpec.gender) recordGlobalGender(cleanS, kinSpec.gender)
    if (objGender) recordGlobalGender(cleanO, objGender)
    const key = `${cleanS.toLowerCase()}|${kinSpec.word}|${cleanO.toLowerCase()}`
    if (seen.has(key)) return
    seen.add(key)
    rawOut.push({
      subject: cleanS,
      object: cleanO,
      kinTerm: kinSpec.word,
      base: kinSpec.base,
      gender: kinSpec.gender,
      objectGender: objGender,
      summary: `${cleanS} is ${cleanO}'s ${kinSpec.word}`
    })
  }

  for (const rows of Array.isArray(partReading) ? partReading : []) {
    const order = rows?.sourceOrder ?? []
    const chunks = rows?.chunks ?? []
    if (!order.length || !chunks.length) continue
    const wordsOf = c => (c?.parts ?? []).map(i => String(order[i]?.value ?? '')).filter(Boolean)
    const textOf = c => wordsOf(c).join(' ').trim()
    const sentOf = c => (c?.parts?.length ? (order[c.parts[0]]?.sent ?? 0) : 0)

    // Group chunks by sentence index
    const bySent = new Map()
    for (const c of chunks) {
      const s = sentOf(c)
      if (!bySent.has(s)) bySent.set(s, [])
      bySent.get(s).push(c)
    }

    for (const [sIdx, sChunks] of bySent.entries()) {
      // Skip genuine interrogative sentences (do NOT skip declarative sentences containing embedded infinitival `"how to ..."`!)
      const sentTokens = order.filter(o => (o?.sent ?? 0) === sIdx)
      const firstSentWord = String(sentTokens[0]?.value ?? '').toLowerCase()
      const hasQuestionMark = sentTokens.some(o => o?.value === '?')
      const hasRootInterrogative = sChunks.some(c => c.kind === 'verb' && !c.verb && c.form === 'interrogative')
      if (hasQuestionMark || WH_WORDS.has(firstSentWord) || hasRootInterrogative) continue

      // Skip ONLY bare single-clause main copular kinship ("Alice is Bob's mother") that lacks any appositive or possessive-pronoun kinship
      const finiteVerbs = sChunks.filter(c => c.kind === 'verb' && c.form && c.form !== 'nonfinite')
      const hasPronounKinOrCoord = sChunks.some(c => {
        if (c.kind === 'conjunction') return true
        const cw = wordsOf(c).map(w => w.toLowerCase())
        return (cw[0] === 'his' || cw[0] === 'her' || cw[0] === 'their') && cw.some(w => Boolean(lookupKinshipTerm(w)))
      })
      if (
        !hasPronounKinOrCoord &&
        finiteVerbs.length === 1 &&
        sChunks.filter(c => c.kind === 'verb').length === 1 &&
        ['is', 'are', 'was', 'were'].includes(textOf(finiteVerbs[0]).toLowerCase())
      ) {
        const nomCount = sChunks.filter(c => c.kind === 'nominal').length
        if (nomCount <= 3) continue
      }

      const knownPeople = [] // { name, gender: 'F'|'M'|null, isSubject: boolean }
      const recordPerson = (name, gender = null, isSubject = false) => {
        if (!isThirdPersonProperEntity(name)) return
        const effG = gender || globalGenderByKey.get(name.toLowerCase()) || null
        if (effG) recordGlobalGender(name, effG)
        const ex = knownPeople.find(p => p.name.toLowerCase() === name.toLowerCase())
        if (ex) {
          if (effG && !ex.gender) ex.gender = effG
          if (isSubject) ex.isSubject = true
        } else {
          knownPeople.push({name, gender: effG, isSubject})
        }
      }

      const findAppositiveProperName = (c, idxInSent) => {
        // 1. Direct nominal child attached to `c` (e.g. k4=['Lillian'] with k4.verb === k3.id, or k8=['Heidi'] inheriting c.marker === 'of')
        const apposChild = sChunks.find(
          ch =>
            ch.kind === 'nominal' &&
            (!ch.marker || ch.marker === c.marker) &&
            ch.verb === c.id &&
            ch.id !== c.id &&
            isThirdPersonProperEntity(textOf(ch))
        )
        if (apposChild) return textOf(apposChild)
        // 2. Trailing proper-name tokens inside `c` itself (e.g. ['brother', 'Mark'], ['his', 'sister', 'Maya'], ['her', 'daughter', 'Heidi'])
        const cWords = wordsOf(c)
        let pStart = cWords.length
        while (pStart > 0 && isThirdPersonProperEntity(cWords[pStart - 1])) pStart--
        if (pStart > 0 && pStart < cWords.length) {
          const prefix = cWords.slice(0, pStart).join(' ')
          if (lookupKinshipTerm(prefix)) {
            return cWords.slice(pStart).join(' ')
          }
        }
        // 3. Immediately following unmarked proper-name chunk before the next verb/preposition (including coordinated subjects: "Dale and his sister Nancy")
        const nextC = sChunks[idxInSent + 1]
        if (
          nextC &&
          nextC.kind === 'nominal' &&
          (!nextC.marker || nextC.marker === c.marker) &&
          (nextC.role !== 'subject' || c.role === 'subject') &&
          isThirdPersonProperEntity(textOf(nextC)) &&
          nextC.parts?.[0] === (c.parts?.at(-1) ?? -2) + 1
        ) {
          return textOf(nextC)
        }
        return ''
      }

      const extractKinSpecFromChunk = c => {
        const cWords = wordsOf(c)
        if (!cWords.length) return null
        let end = cWords.length
        while (end > 1 && isThirdPersonProperEntity(cWords[end - 1])) end--
        const core = cWords.slice(0, end).join(' ')
        return lookupKinshipTerm(core)
      }

      for (let ci = 0; ci < sChunks.length; ci++) {
        const c = sChunks[ci]
        if (c.kind !== 'nominal') continue
        const cText = textOf(c)
        const cWords = wordsOf(c)
        const firstLow = (cWords[0] ?? '').toLowerCase()
        const isSubjRole = c.role === 'subject'

        // Case A: Explicit `'s` possessor child attached to `c` ("Ashley's daughter, Lillian", "Nicholas's sister Lillian")
        const possChild = sChunks.find(
          ch => ch.kind === 'nominal' && (ch.marker === "'s" || ch.marker === '’s') && ch.verb === c.id
        )
        const kinSpec = extractKinSpecFromChunk(c)
        if (possChild && kinSpec) {
          const possName = textOf(possChild)
          let targetName = findAppositiveProperName(c, ci)
          // Also check preceding appositive proper noun `<Y>, <X>'s <kin>, ...` ("Dale, Charlotte's father, ...")
          if (!targetName) {
            const possIdx = sChunks.indexOf(possChild)
            const prevChunk = possIdx >= 1 ? sChunks[possIdx - 1] : null
            if (prevChunk && prevChunk.kind === 'nominal' && !prevChunk.marker && isThirdPersonProperEntity(textOf(prevChunk))) {
              targetName = textOf(prevChunk)
            }
          }
          if (isThirdPersonProperEntity(possName)) recordPerson(possName, null, false)
          if (isThirdPersonProperEntity(targetName)) {
            recordPerson(targetName, kinSpec.gender, isSubjRole)
            pushKin(targetName, possName, kinSpec)
          }
          continue
        }

        // Case B: `<Y>, the <kin> of <X>, ...` where `c` is proper name `<Y>` and has appositive kinship child + `of <X>`
        if (isThirdPersonProperEntity(cText)) {
          recordPerson(cText, null, isSubjRole)
          const kinAppos = sChunks.find(
            ch => ch.kind === 'nominal' && !ch.marker && ch.verb === c.id && Boolean(extractKinSpecFromChunk(ch))
          )
          if (kinAppos) {
            const kSpec = extractKinSpecFromChunk(kinAppos)
            const ofChild = sChunks.find(
              ch => ch.kind === 'nominal' && String(ch.marker ?? '').toLowerCase() === 'of' && (ch.verb === kinAppos.id || ch.verb === c.id)
            )
            if (kSpec && ofChild && isThirdPersonProperEntity(textOf(ofChild))) {
              recordPerson(cText, kSpec.gender, isSubjRole)
              recordPerson(textOf(ofChild), null, false)
              pushKin(cText, textOf(ofChild), kSpec)
            }
          }
          continue
        }

        // Case C: 3rd-person possessive pronoun + kinship (+ optional appositive Proper Name)
        // ("David and his sister Maya...", "...cut the hair of her daughter Heidi", "...with his son Leo", "...raising her son Douglas", "...asked her mom")
        if (kinSpec && (firstLow === 'his' || firstLow === 'her' || firstLow === 'their')) {
          const targetName = findAppositiveProperName(c, ci)
          if (!isThirdPersonProperEntity(targetName)) {
            // Anaphoric kinship reference without new proper name ("Ashley's daughter, Lillian, asked her mom..."):
            // If `kinSpec.gender` is known (e.g. `mom` -> `F`, `dad` -> `M`) and there is a single ungendered person in `knownPeople`
            // matching that relation to the subject, record their gender!
            if (kinSpec.gender) {
              const ungendered = knownPeople.filter(p => !p.gender && !p.isSubject)
              if (ungendered.length === 1) {
                ungendered[0].gender = kinSpec.gender
                recordGlobalGender(ungendered[0].name, kinSpec.gender)
              }
            }
            continue
          }

          const pronGender = firstLow === 'his' ? 'M' : firstLow === 'her' ? 'F' : null
          // Check immediate `<Name> and his/her <kin> <Y>` coordination first!
          let anchors = []
          if (
            ci >= 2 &&
            sChunks[ci - 1]?.kind === 'conjunction' &&
            textOf(sChunks[ci - 1]).toLowerCase() === 'and' &&
            sChunks[ci - 2]?.kind === 'nominal' &&
            isThirdPersonProperEntity(textOf(sChunks[ci - 2]))
          ) {
            const leftConj = textOf(sChunks[ci - 2])
            recordPerson(leftConj, pronGender, isSubjRole)
            anchors = [{name: leftConj, gender: pronGender}]
          } else if (firstLow === 'their') {
            const subjPeople = knownPeople.filter(p => p.isSubject && p.name.toLowerCase() !== targetName.toLowerCase())
            anchors = (subjPeople.length ? subjPeople : knownPeople.filter(p => p.name.toLowerCase() !== targetName.toLowerCase())).map(p => ({name: p.name, gender: p.gender}))
          } else {
            const pool = knownPeople.filter(p => p.name.toLowerCase() !== targetName.toLowerCase())
            const genderSubj = pool.find(p => p.isSubject && p.gender === pronGender)
            const anySubj = pool.find(p => p.isSubject && (!p.gender || p.gender === pronGender))
            const genderAny = [...pool].reverse().find(p => p.gender === pronGender)
            const chosen = genderSubj || anySubj || genderAny || pool[0]
            if (chosen) {
              if (pronGender && !chosen.gender) {
                chosen.gender = pronGender
                recordGlobalGender(chosen.name, pronGender)
              }
              anchors = [{name: chosen.name, gender: chosen.gender}]
            }
          }

          recordPerson(targetName, kinSpec.gender, isSubjRole)
          for (const anc of anchors) {
            pushKin(targetName, anc.name, kinSpec, anc.gender)
          }
        }
      }

      // Pronominal gender back-fill within sentence ("Nicholas's sister Lillian asked him for some help..." -> Nicholas is 'M'!)
      const sentWordsLow = order
        .filter(o => (o?.sent ?? 0) === sIdx)
        .map(o => String(o?.value ?? '').toLowerCase())
      const ungenderedInSent = knownPeople.filter(p => !p.gender)
      if (ungenderedInSent.length === 1) {
        const hasMalePron = sentWordsLow.some(w => MALE_PRONOUNS.has(w))
        const hasFemOther = knownPeople.some(p => p !== ungenderedInSent[0] && p.gender === 'F')
        const hasMaleOther = knownPeople.some(p => p !== ungenderedInSent[0] && p.gender === 'M')
        if (hasMalePron && !hasMaleOther) {
          ungenderedInSent[0].gender = 'M'
          recordGlobalGender(ungenderedInSent[0].name, 'M')
        } else if (
          !hasFemOther &&
          sentWordsLow.some(w => w === 'she' || w === 'herself')
        ) {
          ungenderedInSent[0].gender = 'F'
          recordGlobalGender(ungenderedInSent[0].name, 'F')
        }
      }
    }
  }

  return rawOut.map(item => ({
    ...item,
    gender: item.gender || globalGenderByKey.get(item.subject.toLowerCase()) || null,
    objectGender: item.objectGender || globalGenderByKey.get(item.object.toLowerCase()) || null
  }))
}

// Extract conjunctive & conditional deduction rules from `partReading`:
//   - "All green, cold things are red." / "Every big and furry animal is gentle." / "No green, cold things are blue."
//   - "If someone is big and furry then they are nice." / "If Gary is green and cold, then Gary is red."
export function extractConjunctiveRulesFromReading(partReading, {isGenericHeadFn = null} = {}) {
  const rules = []
  const clauses = extractReadingClauses(partReading)
  if (!clauses.length) return rules
  const isGenericHead = w => {
    const low = String(w ?? '').trim().toLowerCase()
    if (!low) return false
    if (INDEFINITES.has(low) || SHELL_HEADS.has(low)) return true
    return typeof isGenericHeadFn === 'function' ? Boolean(isGenericHeadFn(low)) : false
  }

  const cleanPredObj = raw => String(raw ?? '').replace(/^(?:a|an|the)\s+/i, '').replace(/[.,;:!?]+$/g, '').trim()
  const formatClausePredicate = cl => {
    if (!cl.complements?.length) return ''
    const c0 = cl.complements[0]
    const objClean = cleanPredObj(c0.text)
    if (!objClean) return ''
    if (cl.verbLemma && !['be', 'have'].includes(cl.verbLemma) && !c0.marker) {
      return `${cl.verbLemma} ${objClean}`.trim()
    }
    return objClean
  }

  // 1. Quantified or generic-plural multi-modifier rules ("All green, cold things are red.", "Round, kind people are nice.", "Rough, big things chase the mouse.")
  for (const cl of clauses) {
    if (cl.form !== 'declarative' || cl.isFragment || !cl.subjectNP || !cl.complements.length) continue
    const mods = cl.subjectNP.conjunctiveModifiers ?? []
    if (mods.length < 2) continue
    const lowToks = cl.subjectNP.rawTokens.map(t => t.toLowerCase())
    const q0 = lowToks[0] ?? ''
    const headWord = cl.subjectNP.rawTokens.at(-1) ?? ''
    const headLow = headWord.toLowerCase()
    const isNegativeQuant = q0 === 'no' || q0 === 'none'
    const isUniversalQuant =
      isNegativeQuant ||
      ['all', 'every', 'each', 'any'].includes(q0) ||
      isGenericHead(headLow)
    if (!isUniversalQuant) continue

    const antecedents = [...mods.map(m => m.toLowerCase())]
    if (headLow && !isGenericHead(headLow)) {
      antecedents.push(headLow)
    }
    const comp0 = cl.complements[0]
    const consequent = formatClausePredicate(cl)
    if (!consequent || antecedents.length < 2) continue

    rules.push({
      kind: 'quantified-conjunctive',
      quantifier: isNegativeQuant ? 'never' : 'all',
      polarity: isNegativeQuant || cl.negated ? 'neg' : 'pos',
      antecedents,
      headNoun: isGenericHead(headLow) ? '' : headWord,
      consequent,
      rel: cl.verbLemma === 'be' ? (comp0.kind === 'modifier' ? 'has_prop' : 'is_a') : 'has_prop',
      consequentPredicate: cl.predicate || null,
      targetEntity: null
    })
  }

  // 1b. Relative-clause quantified rules (`Every X that chases a Y sees a Z`, `No cat that likes a mouse is mean`)
  for (const cl of clauses) {
    if (cl.form !== 'declarative' || cl.isFragment || !cl.subjectNP || !cl.complements.length) continue
    if (!cl.relativeClauses?.length) continue
    const lowToks = cl.subjectNP.rawTokens.map(t => t.toLowerCase())
    const q0 = lowToks[0] ?? ''
    const isNegativeQuant = q0 === 'no' || q0 === 'none'
    const isUniversalQuant = isNegativeQuant || ['all', 'every', 'each', 'any'].includes(q0)
    if (!isUniversalQuant) continue
    const headWord = cl.subjectNP.rawTokens.at(-1) ?? ''
    const headLow = headWord.toLowerCase()
    const antecedents = []
    for (const modTok of lowToks.slice(1, -1)) {
      if (!CLOSED_CLASS_WORDS.has(modTok)) antecedents.push(modTok)
    }
    if (headLow && !isGenericHead(headLow)) antecedents.push(headLow)
    for (const rc of cl.relativeClauses) {
      const predStr = rc.objectArg ? `${rc.rel} ${rc.objectArg}`.trim().toLowerCase() : rc.rel
      if (predStr) antecedents.push(rc.polarity === 'neg' ? `!not:${predStr}` : predStr)
    }
    const comp0 = cl.complements[0]
    const consequent = formatClausePredicate(cl)
    if (!consequent || !antecedents.length) continue
    rules.push({
      kind: 'relative-quantified',
      quantifier: isNegativeQuant ? 'never' : 'all',
      polarity: isNegativeQuant || cl.negated ? 'neg' : 'pos',
      variable: '?x',
      antecedents: [...new Set(antecedents)],
      headNoun: isGenericHead(headLow) ? '' : headWord,
      consequent,
      rel: cl.verbLemma === 'be' ? (comp0.kind === 'modifier' ? 'has_prop' : 'is_a') : 'has_prop',
      consequentPredicate: cl.predicate || null,
      targetEntity: null
    })
  }

  // 2. Conditional `If/When <X> is/verbs <A> [and <B>] [,] [then] <Y> is/verbs <C>` sentences
  for (const rows of Array.isArray(partReading) ? partReading : []) {
    const order = rows?.sourceOrder ?? []
    const chunks = rows?.chunks ?? []
    if (!order.length || !chunks.length) continue

    const bySent = new Map()
    for (let i = 0; i < order.length; i++) {
      const s = order[i]?.sent ?? 0
      if (!bySent.has(s)) bySent.set(s, [])
      bySent.get(s).push({idx: i, val: String(order[i]?.value ?? '')})
    }

    for (const [sIdx, sTokens] of bySent.entries()) {
      const lowSent = sTokens.map(t => t.val.toLowerCase())
      if (lowSent[0] !== 'if' && lowSent[0] !== 'when') continue
      const sentVerbIds = new Set(
        chunks
          .filter(c => c.kind === 'verb' && c.parts?.length && (order[c.parts[0]]?.sent ?? 0) === sIdx)
          .map(c => c.id)
      )
      const sClauses = clauses.filter(cl => cl.verbId && sentVerbIds.has(cl.verbId))
      if (sClauses.length < 2) continue

      const consCl = sClauses.at(-1)
      const antClauses = sClauses.slice(0, -1)
      if (!consCl.complements.length) continue

      const antMods = []
      let specificAntSubj = null
      for (const aCl of antClauses) {
        const rawFullSubj = String(aCl.subjectNP?.rawText ?? '').replace(/^(?:if|when|while)\s+/i, '').trim()
        const startsIndefinite = /^(?:a|an|any|every|each)\s+/i.test(rawFullSubj)
        const rawASubj = rawFullSubj.replace(/^(?:a|an|the|any|every|each)\s+/i, '').trim()
        const aSubjLow = rawASubj.toLowerCase()
        const aSubjToks = aSubjLow.split(/\s+/).filter(Boolean)
        const aHead = aSubjToks.at(-1) ?? ''
        const aIsGeneric =
          !rawASubj ||
          startsIndefinite ||
          isGenericHead(aSubjLow) ||
          isGenericHead(aHead) ||
          ANAPHOR_WORDS.has(aSubjLow) ||
          /^[xyz]$/i.test(rawASubj)
        if (!aIsGeneric && !specificAntSubj) {
          specificAntSubj = rawASubj
        } else if (aIsGeneric && aSubjToks.length >= 2) {
          // Pre-nominal modifiers on generic/indefinite rule variable ("If a green person is cold..." -> "green")
          const modSlice = isGenericHead(aHead) ? aSubjToks.slice(0, -1) : aSubjToks
          for (const modTok of modSlice) {
            if (!CLOSED_CLASS_WORDS.has(modTok)) antMods.push(modTok)
          }
        }

        if (aCl.verbLemma && !['be', 'have'].includes(aCl.verbLemma)) {
          const pred = formatClausePredicate(aCl)
          if (pred) antMods.push(aCl.negated ? `!not:${pred.toLowerCase()}` : pred.toLowerCase())
        } else {
          for (const c of aCl.complements.filter(x => !x.marker)) {
            const parts = String(c.text ?? '')
              .replace(/^(?:a|an|the)\s+/i, '')
              .split(/\s*(?:,|\band\b)\s*/i)
              .map(x => x.trim().toLowerCase())
              .filter(Boolean)
            for (const p of parts) {
              antMods.push(aCl.negated ? `!not:${p}` : p)
            }
          }
        }
      }
      if (!antMods.length) continue

      const consequent = formatClausePredicate(consCl)
      if (!consequent) continue

      const rawConsSubj = String(consCl.subjectNP?.rawText ?? '').replace(/^(?:then|a|an|the)\s+/i, '').trim()
      const consSubjLow = rawConsSubj.toLowerCase()
      const consIsAnaphorOrGeneric =
        !rawConsSubj ||
        ANAPHOR_WORDS.has(consSubjLow) ||
        isGenericHead(consSubjLow) ||
        /^[xyz]$/i.test(rawConsSubj)

      const targetEntity = !consIsAnaphorOrGeneric ? rawConsSubj : specificAntSubj

      rules.push({
        kind: 'conditional',
        quantifier: 'all',
        polarity: consCl.negated ? 'neg' : 'pos',
        antecedents: [...new Set(antMods)],
        headNoun: '',
        consequent,
        rel: 'has_prop',
        targetEntity: targetEntity || null
      })
    }
  }

  return rules
}

// Extract relational-noun endpoints (`between X and Y`, `from X to Y`, `of X to Y`) and
// meta-framed embedded target claims (`Based only on those facts and rules, is it true, false, or unknown that: Gary is red.`)
// strictly from `syntacticChunker` chunks & clauses for Review 79 parameter resolution and Deduction.
export function extractFramingAndRelationalTarget(partReading) {
  let relationalPair = null
  let embeddedClaim = null
  const clauses = extractReadingClauses(partReading)

  for (const rows of Array.isArray(partReading) ? partReading : []) {
    const order = rows?.sourceOrder ?? []
    const chunks = rows?.chunks ?? []
    if (!order.length || !chunks.length) continue
    const wordsOf = c => (c?.parts ?? []).map(i => String(order[i]?.value ?? '')).filter(Boolean)
    const textOf = c => wordsOf(c).join(' ').trim()
    const cleanEnt = s => String(s ?? '').replace(/^(?:the|a|an)\s+/i, '').replace(/[.,;:!?]+$/g, '').trim()

    // 1. Relational endpoints across BOTH verb-attached and nominal-attached PPs (`a path between Granite and Estuary`)
    //    In multi-sentence parts, prefer the final/interrogative sentence's relational endpoints!
    if (!relationalPair) {
      const maxSent = order.reduce((m, o) => Math.max(m, o?.sent ?? 0), 0)
      const askSents = new Set(order.filter(o => o?.ask || o?.value === '?').map(o => o?.sent ?? 0))
      const targetChunks =
        maxSent > 0
          ? chunks.filter(c => {
              const s = c.parts?.length ? (order[c.parts[0]]?.sent ?? 0) : 0
              return askSents.size ? askSents.has(s) : s === maxSent
            })
          : chunks
      const scanPool = targetChunks.length ? targetChunks : chunks

      const findPrecedingNominalHead = targetChunk => {
        const idx = scanPool.indexOf(targetChunk)
        for (let k = idx - 1; k >= 0; k--) {
          if (scanPool[k]?.kind === 'nominal' && !scanPool[k].marker) {
            return cleanEnt(textOf(scanPool[k])).toLowerCase()
          }
        }
        return ''
      }

      const betweenChunks = scanPool.filter(
        c => c.kind === 'nominal' && String(c.marker ?? '').toLowerCase() === 'between'
      )
      if (betweenChunks.length >= 2) {
        relationalPair = {
          endpointA: cleanEnt(textOf(betweenChunks[0])),
          endpointB: cleanEnt(textOf(betweenChunks[1])),
          headText: findPrecedingNominalHead(betweenChunks[0]),
          pattern: 'between-and'
        }
      } else if (betweenChunks.length === 1 && /\s+and\s+/i.test(textOf(betweenChunks[0]))) {
        const split = textOf(betweenChunks[0]).split(/\s+and\s+/i).map(cleanEnt).filter(Boolean)
        if (split.length >= 2) {
          relationalPair = {
            endpointA: split[0],
            endpointB: split[1],
            headText: findPrecedingNominalHead(betweenChunks[0]),
            pattern: 'between-and'
          }
        }
      }

      if (!relationalPair) {
        const fromC = scanPool.find(c => c.kind === 'nominal' && String(c.marker ?? '').toLowerCase() === 'from')
        const toC = scanPool.find(
          c => c.kind === 'nominal' && ['to', 'with', 'into'].includes(String(c.marker ?? '').toLowerCase()) && c !== fromC
        )
        if (fromC && toC) {
          relationalPair = {
            endpointA: cleanEnt(textOf(fromC)),
            endpointB: cleanEnt(textOf(toC)),
            headText: findPrecedingNominalHead(fromC),
            pattern: 'from-to'
          }
        }
      }

      if (!relationalPair) {
        const ofC = scanPool.find(c => c.kind === 'nominal' && String(c.marker ?? '').toLowerCase() === 'of')
        const toC = scanPool.find(c => c.kind === 'nominal' && String(c.marker ?? '').toLowerCase() === 'to' && c !== ofC)
        if (ofC && toC) {
          relationalPair = {
            endpointA: cleanEnt(textOf(ofC)),
            endpointB: cleanEnt(textOf(toC)),
            headText: findPrecedingNominalHead(ofC),
            pattern: 'of-to'
          }
        }
      }
    }

    // 2. Meta-framing prefix + embedded proposition clause (`...is it true, false, or unknown that: Gary is red.`, `True or false: Sally is mean.`)
    if (!embeddedClaim && clauses.length >= 1) {
      const lowOrder = order.map(o => String(o?.value ?? '').toLowerCase())
      const hasTruthWords = lowOrder.some(w => ['true', 'false', 'unknown', 'correct', 'accurate', 'valid', 'follow', 'follows'].includes(w))
      let boundaryPartIdx = -1
      let hasColonBoundary = false

      for (let i = 0; i < order.length; i++) {
        if (order[i]?.listSep === ':' && i > 0) {
          boundaryPartIdx = i
          hasColonBoundary = true
          break
        }
      }
      const hasMatrixSubordinator =
        clauses.length >= 2 &&
        (clauses[0].form === 'interrogative' || String(clauses[0].subjectNP?.rawText ?? '').toLowerCase() === 'it')
      if (boundaryPartIdx < 0 && clauses.length >= 2 && (hasTruthWords || hasMatrixSubordinator)) {
        const subIdx = lowOrder.findIndex((w, idx) => idx >= 2 && (w === 'that' || w === 'whether'))
        if (subIdx >= 0 && subIdx + 1 < order.length) {
          boundaryPartIdx = subIdx + 1
        }
      }

      if (boundaryPartIdx >= 0 && (hasTruthWords || hasColonBoundary || hasMatrixSubordinator)) {
        const targetCl = clauses.find(cl => {
          if (!cl.subjectNP || cl.isFragment) return false
          const sChunk = chunks.find(c => c.id === cl.subjectNP.chunkId)
          const firstPart = sChunk?.parts?.[0] ?? -1
          return firstPart >= boundaryPartIdx
        })
        if (targetCl && targetCl.subjectNP) {
          const vChunk = chunks.find(c => c.id === targetCl.verbId)
          const hasAuxCan = chunks.some(
            c => c.kind === 'auxiliary' && c.verb === targetCl.verbId && textOf(c).toLowerCase() === 'can'
          )
          const comp0 = targetCl.complements[0] ?? null
          const subjClean = cleanEnt(targetCl.subjectNP.fullText || targetCl.subjectNP.rawText)
          const isTransitiveAction =
            targetCl.verbLemma &&
            !['be', 'have'].includes(targetCl.verbLemma) &&
            !hasAuxCan &&
            Boolean(comp0 && !comp0.marker)
          const rawCompClean = comp0 ? cleanEnt(comp0.text) : ''
          const objClean = isTransitiveAction
            ? `${targetCl.verbLemma} ${rawCompClean}`.trim()
            : comp0
              ? rawCompClean
              : hasAuxCan && targetCl.verbLemma && targetCl.verbLemma !== 'be'
                ? targetCl.verbLemma
                : ''
          if (subjClean && (objClean || vChunk)) {
            const framingTokens = new Set(
              lowOrder.slice(0, boundaryPartIdx).map(w => w.replace(/[.,;:!?]+$/g, '')).filter(Boolean)
            )
            embeddedClaim = {
              isTruthFrame: hasTruthWords,
              subject: subjClean,
              object: objClean,
              rawObject: rawCompClean,
              verbLemma: targetCl.verbLemma,
              isTransitiveAction,
              negated: Boolean(targetCl.negated),
              compKind: comp0?.kind || '',
              marker: comp0?.marker || '',
              hasAuxCan,
              framingTokens
            }
          }
        }
      }
    }
  }

  // 3. Graph query target & objective (`direct_edge`, `reachable_path`, `neighbor_degree`, `min_hops`, `min_weight`)
  let graphQuery = null
  for (const rows of Array.isArray(partReading) ? partReading : []) {
    const order = rows?.sourceOrder ?? []
    const chunks = rows?.chunks ?? []
    const lowWords = order.map(o => String(o?.value ?? '').toLowerCase())
    const hasPair = (a, b) => lowWords.some((w, i) => w === a && lowWords[i + 1] === b)
    const hasWeightedCue = lowWords.includes('weight') || lowWords.includes('weighted') || lowWords.includes('cost')
    const asksShortest =
      hasPair('shortest', 'path') ||
      (lowWords.includes('minimum') && lowWords.some(w => ['weight', 'distance', 'cost', 'hops', 'steps', 'edges'].includes(w))) ||
      (hasPair('how', 'many') && lowWords.some(w => ['hops', 'steps', 'edges'].includes(w))) ||
      (lowWords.includes('distance') && Boolean(relationalPair || lowWords.includes('node') || lowWords.includes('vertex')))
    const asksDegree =
      hasPair('degree', 'of') ||
      (hasPair('how', 'many') && lowWords.some(w => ['neighbors', 'neighbours'].includes(w)))
    const asksDirectEdge =
      !asksShortest &&
      !asksDegree &&
      (hasPair('direct', 'edge') ||
        hasPair('an', 'edge') ||
        hasPair('directly', 'connected') ||
        lowWords.includes('adjacent') ||
        (!lowWords.some(w => ['path', 'route', 'get', 'travel', 'reach', 'reachable', 'walk', 'fly'].includes(w)) &&
          lowWords.includes('connected') &&
          chunks.some(c => c.meta?.designator)))

    if (asksShortest) {
      const objective = hasWeightedCue ? 'min_weight' : 'min_hops'
      graphQuery = {
        mode: 'shortest_path',
        objective,
        weighted: hasWeightedCue,
        explicitStepsUnit: !hasWeightedCue && (lowWords.includes('step') || lowWords.includes('steps')) && !hasPair('shortest', 'path'),
        endpointA: relationalPair?.endpointA || '',
        endpointB: relationalPair?.endpointB || ''
      }
      break
    }
    if (asksDegree) {
      const desigChunk = chunks.find(c => c.kind === 'nominal' && (c.meta?.designator || c.marker === 'of' || c.role === 'subject'))
      const nodeTarget = desigChunk
        ? (desigChunk.parts ?? []).map(i => String(order[i]?.value ?? '')).join(' ').replace(/^(?:the|a|an)\s+/i, '').trim()
        : ''
      graphQuery = {
        mode: 'degree',
        objective: 'neighbor_degree',
        nodeTarget
      }
      break
    }
    if (asksDirectEdge) {
      graphQuery = {
        mode: 'direct_edge',
        objective: 'direct_edge',
        endpointA: relationalPair?.endpointA || '',
        endpointB: relationalPair?.endpointB || ''
      }
      break
    }
    if (relationalPair && lowWords.some(w => ['path', 'route', 'reach', 'reachable', 'connected', 'get', 'travel'].includes(w))) {
      graphQuery = {
        mode: 'reachable_path',
        objective: 'reachable_path',
        endpointA: relationalPair.endpointA || '',
        endpointB: relationalPair.endpointB || ''
      }
      break
    }
  }

  return {relationalPair, embeddedClaim, graphQuery}
}

// Extract offered option lists & target concepts from `syntactic-chunk` wires across `partReading` + anaphoric `history`
// (`Among "A", "B", and "C", which ... of "X"`, `...: "A", "B", or "C"?`, or multi-turn 4-item odd-one-out).
export function extractChoiceListFrame(partReading, history = []) {
  const extractQuotedFromReading = reading => {
    const quotes = []
    for (const rows of Array.isArray(reading) ? reading : []) {
      const order = rows?.sourceOrder ?? []
      const chunks = rows?.chunks ?? []
      const chunkOfPart = new Map()
      for (const c of chunks) {
        for (const pi of c.parts ?? []) chunkOfPart.set(pi, c)
      }
      for (let i = 0; i < order.length; i++) {
        const o = order[i]
        if (o?.literal === 'quote' && o.value) {
          const ch = chunkOfPart.get(i)
          quotes.push({
            text: String(o.value).trim(),
            index: i,
            marker: ch?.marker ? String(ch.marker).toLowerCase() : '',
            afterColon: order.slice(0, i).some(prev => prev?.listSep === ':')
          })
        }
      }
    }
    return quotes
  }

  const allOrder = (Array.isArray(partReading) ? partReading : []).flatMap(r => r?.sourceOrder ?? [])
  const lowWords = allOrder.map(o => String(o?.value ?? '').toLowerCase()).filter(Boolean)
  const curQuotes = extractQuotedFromReading(partReading)

  // Prior history quoted lists strictly from `history[hi].reading` syntactic-chunk wires (NEVER `visitorText`!)
  const historyQuoteLists = []
  for (let hi = (history?.length ?? 0) - 1; hi >= 0; hi--) {
    const hRead = history[hi]?.reading
    if (!hRead) continue
    const hq = extractQuotedFromReading(hRead).map(q => q.text)
    const hLowWords = (Array.isArray(hRead) ? hRead : [])
      .flatMap(r => (r?.sourceOrder ?? []).map(o => String(o?.value ?? '').toLowerCase()))
    const hasSameKindOneNot =
      hLowWords.includes('same') &&
      hLowWords.includes('kind') &&
      hLowWords.includes('one') &&
      hLowWords.includes('not')
    if (hq.length >= 1) historyQuoteLists.push({turn: hi, terms: [...new Set(hq)], hasSameKindOneNot})
  }

  const asksAntonym = lowWords.some(w => ['antonym', 'antonyms', 'opposite', 'opposites'].includes(w))
  const asksOddOneOut =
    (lowWords.includes('odd') && lowWords.includes('out')) ||
    (lowWords.includes('not') && (lowWords.includes('belong') || lowWords.includes('belongs'))) ||
    lowWords.includes('outlier') ||
    (lowWords.includes('different') && lowWords.includes('rest')) ||
    historyQuoteLists.some(h => h.hasSameKindOneNot)
  const asksHypernym =
    lowWords.some(
      (w, idx) =>
        (['kind', 'type', 'sort', 'class'].includes(w) &&
          lowWords[idx + 1] === 'of' &&
          ['category', 'thing', 'class', 'group'].includes(lowWords[idx + 2] === 'what' ? lowWords[idx + 3] : lowWords[idx + 2])) ||
        (w === 'what' && ['category', 'kind', 'class', 'type'].includes(lowWords[idx + 1]))
    )

  let relationCue = asksOddOneOut
    ? 'odd_one_out'
    : asksAntonym
      ? 'antonym_of'
      : asksHypernym
        ? 'hypernym'
        : ''

  let options = []
  let targets = []

  if (curQuotes.length > 0) {
    const colonQuotes = curQuotes.filter(q => q.afterColon).map(q => q.text)
    const preColonQuotes = curQuotes.filter(q => !q.afterColon)
    if (colonQuotes.length >= 2) {
      options = [...new Set(colonQuotes)]
      targets = [...new Set(preColonQuotes.map(q => q.text))]
    } else {
      const ofTargets = curQuotes.filter(q => q.marker === 'of').map(q => q.text)
      if (ofTargets.length >= 1 && curQuotes.length - ofTargets.length >= 2) {
        targets = [...new Set(ofTargets)]
        options = [...new Set(curQuotes.filter(q => !targets.includes(q.text)).map(q => q.text))]
      } else if (curQuotes.length >= 3 && asksOddOneOut) {
        options = [...new Set(curQuotes.map(q => q.text))]
      } else if (curQuotes.length >= 2) {
        // Check if `among` / `between` precedes the first N-1 quotes and `of` precedes the last quote
        const ofIdx = lowWords.lastIndexOf('of')
        const afterOf = curQuotes.filter(q => q.index > ofIdx && ofIdx > 0).map(q => q.text)
        const beforeOf = curQuotes.filter(q => !(q.index > ofIdx && ofIdx > 0)).map(q => q.text)
        if (afterOf.length === 1 && beforeOf.length >= 2) {
          options = [...new Set(beforeOf)]
          targets = afterOf
        } else {
          options = [...new Set(curQuotes.map(q => q.text))]
        }
      }
    }
  } else {
    // Unquoted `Among/Between A, B, and C, ...` or `: A, B, or C?`
    const colonIdx = allOrder.findIndex(o => o?.listSep === ':')
    if (colonIdx >= 0) {
      const segs = []
      let cur = []
      for (let i = colonIdx; i < allOrder.length; i++) {
        const val = String(allOrder[i]?.value ?? '').trim()
        const lw = val.toLowerCase()
        if ((i > colonIdx && allOrder[i]?.listSep) || lw === 'or' || lw === 'and' || val === '?') {
          if (cur.length) {
            segs.push(cur.join(' '))
            cur = []
          }
          if (lw === 'or' || lw === 'and' || val === '?') continue
        }
        if (val) cur.push(val)
      }
      if (cur.length) segs.push(cur.join(' '))
      const cleanSegs = segs
        .map(s => s.replace(/^(?:the|a|an)\s+/i, '').replace(/[.,;:!?]+$/g, '').trim())
        .filter(s => s && !CLOSED_CLASS_WORDS.has(s.toLowerCase()) && !WH_WORDS.has(s.toLowerCase()))
      if (cleanSegs.length >= 2) options = [...new Set(cleanSegs)]
    }
  }

  // Backfill `options` or `targets` from anaphoric `history` turns!
  if (asksOddOneOut && options.length < 3) {
    const histList = historyQuoteLists.find(h => h.terms.length >= 3 && h.terms.length <= 6)
    if (histList) options = histList.terms
  } else if (options.length >= 2 && targets.length === 0 && historyQuoteLists.length > 0) {
    const optLowSet = new Set(options.map(o => o.toLowerCase()))
    const disjointHist = historyQuoteLists.find(h => h.terms.some(t => !optLowSet.has(t.toLowerCase())))
    if (disjointHist) {
      targets = disjointHist.terms.filter(t => !optLowSet.has(t.toLowerCase()))
    }
  }

  // Extract commonsense predicate `(predicateRel, predicateObject)` when asking `"Which of these is <pred>: A, B, or C?"`
  let predicateRel = ''
  let predicateObject = ''
  if (!relationCue && options.length >= 2) {
    const preColonOrder = (() => {
      const ci = allOrder.findIndex(o => o?.listSep === ':')
      return ci > 0 ? allOrder.slice(0, ci) : allOrder
    })()
    const preText = preColonOrder
      .filter(o => o?.literal !== 'quote')
      .map(o => String(o?.value ?? '').trim())
      .join(' ')
      .replace(/\s+/g, ' ')
      .trim()

    const patterns = [
      [/\bused\s+for\s+([a-z0-9\s'-]+)$/i, 'used_for'],
      [/\bcapable\s+of\s+([a-z0-9\s'-]+)$/i, 'capable_of'],
      [/\b(?:found|located)\s+(?:at\s+or\s+in|in\s+or\s+at|at|in|on|inside)\s+([a-z0-9\s'-]+)$/i, 'at_loc'],
      [/\bmade\s+(?:of|from)\s+([a-z0-9\s'-]+)$/i, 'made_of'],
      [/\bpart\s+of\s+([a-z0-9\s'-]+)$/i, 'has_part'],
      [/\b(?:causes?|leads?\s+to)\s+([a-z0-9\s'-]+)$/i, 'causes'],
      [/\b(?:requires?|needs?)\s+([a-z0-9\s'-]+)$/i, 'requires'],
      [/\b(?:a\s+)?(?:kind|type|form)\s+of\s+([a-z0-9\s'-]+)$/i, 'is_a'],
      [/\bcan\s+([a-z0-9\s'-]+)$/i, 'capable_of'],
      [/\bhas\s+([a-z0-9\s'-]+)$/i, 'has_part']
    ]
    for (const [re, relName] of patterns) {
      const m = preText.match(re)
      if (m) {
        predicateRel = relName
        predicateObject = m[1].replace(/^(?:the|a|an)\s+/i, '').replace(/[.,;:!?]+$/g, '').trim()
        relationCue = 'commonsense_pred'
        break
      }
    }
    if (!relationCue && /\b(?:is|are)\s+(?:typically\s+|usually\s+|commonly\s+|often\s+)?([a-z][a-z\s'-]*)$/i.test(preText)) {
      const m = preText.match(/\b(?:is|are)\s+(?:typically\s+|usually\s+|commonly\s+|often\s+)?([a-z][a-z\s'-]*)$/i)
      if (m) {
        predicateRel = 'has_prop'
        predicateObject = m[1].replace(/^(?:the|a|an)\s+/i, '').replace(/[.,;:!?]+$/g, '').trim()
        relationCue = 'commonsense_pred'
      }
    }
  }

  if (!options.length && !targets.length) return null
  return {
    options,
    targets,
    relationCue,
    predicateRel,
    predicateObject
  }
}

const CURRENCY_SYMBOL_TO_UNIT = Object.freeze({
  $: 'dollar',
  '€': 'euro',
  '£': 'pound'
})

// Reconstruct thousand-joined token sequence per sentence from `sourceOrder` (preserving `slashSep` & `listSep`).
function collectSentenceTokenStreams(partReading) {
  const sentences = []
  let globalSentOffset = 0
  for (const rows of Array.isArray(partReading) ? partReading : []) {
    const order = rows?.sourceOrder ?? []
    const chunks = rows?.chunks ?? []
    if (!order.length) continue
    const bySent = new Map()
    for (let idx = 0; idx < order.length; idx++) {
      const o = order[idx]
      const s = o?.sent ?? 0
      if (!bySent.has(s)) bySent.set(s, [])
      bySent.get(s).push({partIdx: idx, entry: o})
    }
    for (const [localSent, rawItems] of bySent.entries()) {
      const merged = []
      for (const item of rawItems) {
        const val = String(item.entry?.value ?? '')
        if (item.entry?.thousandJoin && merged.length > 0) {
          const prev = merged.at(-1)
          prev.text = `${prev.text}${val}`
          prev.low = prev.text.toLowerCase()
          prev.partIndices.push(item.partIdx)
          continue
        }
        merged.push({
          text: val,
          low: val.toLowerCase(),
          partIdx: item.partIdx,
          partIndices: [item.partIdx],
          ask: Boolean(item.entry?.ask),
          listSep: item.entry?.listSep || '',
          slashSep: Boolean(item.entry?.slashSep),
          literal: item.entry?.literal || ''
        })
      }
      const sentChunks = chunks.filter(c => c.parts?.some(pi => (order[pi]?.sent ?? 0) === localSent))
      const firstLow = merged[0]?.low ?? ''
      const isQuestion =
        merged.some(t => t.ask || t.text === '?') ||
        sentChunks.some(c => c.kind === 'verb' && c.form === 'interrogative') ||
        (WH_WORDS.has(firstLow) && sentChunks.some(c => c.kind === 'auxiliary'))
      sentences.push({
        sentIdx: globalSentOffset + localSent,
        localSent,
        tokens: merged,
        chunks: sentChunks,
        order,
        isQuestion
      })
    }
    globalSentOffset += bySent.size
  }
  return sentences
}

// Project member-listing framing clauses (`"Here is a network of the towns A, B, C and D"`,
// `"In a group of friends A, B and C"`, `"Consider a graph with nodes 0, 1, 2 and 3"`)
// from `syntactic-chunk` NP structure into `declaredEntities: [...]` with ZERO asserted `is_a` or edge facts.
export function extractDeclaredEntitiesFromReading(partReading) {
  const declared = []
  const declaredSentIndices = new Set()
  const addEntity = raw => {
    const clean = String(raw ?? '')
      .replace(/^(?:the|a|an)\s+/i, '')
      .replace(/^[.,;:!?()]+|[.,;:!?()]+$/g, '')
      .trim()
    if (!clean || CLOSED_CLASS_WORDS.has(clean.toLowerCase())) return
    if (!declared.some(x => x.toLowerCase() === clean.toLowerCase())) declared.push(clean)
  }

  const sents = collectSentenceTokenStreams(partReading)
  for (const s of sents) {
    if (s.isQuestion) continue
    const toks = s.tokens
    if (toks.length < 4) continue
    const w0 = toks[0]?.low ?? ''
    const w1 = toks[1]?.low ?? ''

    // Case 1: Presentational framing sentence (`"Here is/are a <collective> of/with [the <pluralNoun>] A, B, C and D."`,
    //         `"There are <N> <pluralNoun>: A, B, C and D."`, `"Consider a <collective> of/with <pluralNoun> A, B, C and D."`)
    const isPresentationalStart =
      ((w0 === 'here' || w0 === 'there') && ['is', 'are'].includes(w1)) ||
      ['consider', 'suppose', 'given', 'let'].includes(w0)
    const ofOrWithIdx = toks.findIndex((t, idx) => idx >= 1 && (t.low === 'of' || t.low === 'with' || t.listSep === ':'))

    if (isPresentationalStart && ofOrWithIdx >= 1) {
      const startIdx = toks[ofOrWithIdx].listSep === ':' ? ofOrWithIdx : ofOrWithIdx + 1
      const tail = toks.slice(startIdx).filter(t => t.text !== '.' && t.text !== '!')
      // Ensure no relational verb occurs in the tail (`connected`, `older`, etc.)
      const hasTailVerbChunk = s.chunks.some(
        c => c.kind === 'verb' && (c.parts?.[0] ?? 0) >= (toks[startIdx]?.partIdx ?? 999)
      )
      if (!hasTailVerbChunk && tail.length >= 2) {
        let cursor = 0
        if (tail[cursor] && ARTICLES.has(tail[cursor].low)) cursor++
        let designatorSingularHead = ''
        if (
          tail[cursor] &&
          looksPlural(tail[cursor].low) &&
          /^[a-z]{3,}$/.test(tail[cursor].text) &&
          cursor + 1 < tail.length
        ) {
          const sing = stemMorphWord(tail[cursor].low)
          if (/^\d+$/.test(tail[cursor + 1].text) && isEntityDesignator(`${sing} ${tail[cursor + 1].text}`)) {
            designatorSingularHead = sing
          }
          cursor++
        }
        const memberGroups = []
        let cur = []
        for (let k = cursor; k < tail.length; k++) {
          const tk = tail[k]
          if ((k > cursor && tk.listSep === ',') || tk.low === 'and' || tk.low === 'or') {
            if (cur.length) {
              memberGroups.push(cur.map(x => x.text).join(' '))
              cur = []
            }
            if (tk.low === 'and' || tk.low === 'or') continue
          }
          cur.push(tk)
        }
        if (cur.length) memberGroups.push(cur.map(x => x.text).join(' '))
        if (memberGroups.length >= 2) {
          for (const mg of memberGroups) {
            if (designatorSingularHead && /^\d+$/.test(mg.trim())) {
              addEntity(`${designatorSingularHead} ${mg.trim()}`)
            } else {
              addEntity(mg)
            }
          }
          declaredSentIndices.add(s.sentIdx)
          continue
        }
      }
    }

    // Case 2: Leading prepositional framing list (`"In a group of friends A, B and C, A is older than B."` or standalone `"In a group of friends A, B and C."`)
    if (w0 === 'in' || w0 === 'among' || w0 === 'within') {
      const ofPos = toks.findIndex((t, idx) => idx >= 2 && idx <= 5 && (t.low === 'of' || t.low === 'with'))
      if (ofPos >= 2) {
        // Find where the main clause verb starts (if any)
        const firstVerbPart = s.chunks
          .filter(c => c.kind === 'verb')
          .map(c => c.parts?.[0] ?? 999)
          .sort((a, b) => a - b)[0] ?? 999
        let endIdx = toks.length
        if (firstVerbPart < 999) {
          const vTokIdx = toks.findIndex(t => t.partIdx >= firstVerbPart)
          // Walk back 1 token for the main clause's subject NP (`... and Clara, Alice is older...` -> stop before `Alice`)
          if (vTokIdx >= 2) {
            let subjStart = vTokIdx - 1
            while (subjStart > ofPos + 1 && !toks[subjStart].listSep && ARTICLES.has(toks[subjStart - 1]?.low)) {
              subjStart--
            }
            endIdx = subjStart
          }
        }
        let cursor = ofPos + 1
        if (toks[cursor] && ARTICLES.has(toks[cursor].low)) cursor++
        let designatorSingularHead = ''
        if (
          toks[cursor] &&
          looksPlural(toks[cursor].low) &&
          /^[a-z]{3,}$/.test(toks[cursor].text) &&
          cursor + 1 < endIdx
        ) {
          const sing = stemMorphWord(toks[cursor].low)
          if (/^\d+$/.test(toks[cursor + 1].text) && isEntityDesignator(`${sing} ${toks[cursor + 1].text}`)) {
            designatorSingularHead = sing
          }
          cursor++
        }
        const memberGroups = []
        let cur = []
        for (let k = cursor; k < endIdx; k++) {
          const tk = toks[k]
          if (tk.text === '.' || tk.text === '!') continue
          if ((k > cursor && tk.listSep === ',') || tk.low === 'and' || tk.low === 'or') {
            if (cur.length) {
              memberGroups.push(cur.map(x => x.text).join(' '))
              cur = []
            }
            if (tk.low === 'and' || tk.low === 'or') continue
          }
          cur.push(tk)
        }
        if (cur.length) memberGroups.push(cur.map(x => x.text).join(' '))
        if (memberGroups.length >= 2) {
          for (const mg of memberGroups) {
            if (designatorSingularHead && /^\d+$/.test(mg.trim())) {
              addEntity(`${designatorSingularHead} ${mg.trim()}`)
            } else {
              addEntity(mg)
            }
          }
          if (firstVerbPart >= 999) declaredSentIndices.add(s.sentIdx)
        }
      }
    }
  }

  return {declaredEntities: declared, declaredSentIndices}
}

// Project structured numbers, currencies (`$12`), hyphenated capacities (`120-page`), percentages (`80%`),
// fractions (`2/5`, `"a third"`), multipliers (`twice`, `"three times"`), units, and clock times from a sentence's `sourceOrder` tokens.
function projectNumbersAndClocksFromTokens(tokens, chunks = []) {
  const numbers = []
  const clocks = []
  const multipliers = []
  const fractions = []
  const consumed = new Set()

  // Extract verb lemmas in this sentence so we don't drop `<verb> <number>` as a designator!
  const verbIndices = new Set(chunks.filter(c => c.kind === 'verb').flatMap(c => c.parts ?? []))

  for (let i = 0; i < tokens.length; i++) {
    if (consumed.has(i)) continue
    const t = tokens[i]
    const next1 = tokens[i + 1] ?? null
    const next2 = tokens[i + 2] ?? null
    const next3 = tokens[i + 3] ?? null

    // 0. Clock time (`17:15`, `7:30 pm`, `7 pm`, `half past 5 in the evening`)
    if (t.low === 'quarter' || t.low === 'half' || (t.low === 'a' && (next1?.low === 'quarter' || next1?.low === 'half'))) {
      for (const winLen of [6, 5, 4, 3]) {
        const spanText = tokens.slice(i, i + winLen).map(x => x.text).join(' ')
        const clk = parseClockTime(spanText)
        if (clk) {
          clocks.push({clock: clk, spanText, tokenIndex: i, endIndex: i + winLen - 1})
          for (let k = i; k < i + winLen; k++) consumed.add(k)
          break
        }
      }
      if (consumed.has(i)) continue
    }
    if (/^\d{1,2}:\d{2}$/.test(t.text)) {
      const withAp = next1 && ['am', 'pm'].includes(next1.low) ? `${t.text} ${next1.text}` : t.text
      const prevDaypart = i > 0 && ['morning', 'afternoon', 'evening'].includes(tokens[i - 1].low) ? `${tokens[i - 1].text} ${withAp}` : withAp
      const clk = parseClockTime(prevDaypart) || parseClockTime(withAp)
      if (clk) {
        clocks.push({clock: clk, spanText: prevDaypart, tokenIndex: i, endIndex: next1 && ['am', 'pm'].includes(next1.low) ? i + 1 : i})
        consumed.add(i)
        if (next1 && ['am', 'pm'].includes(next1.low)) consumed.add(i + 1)
        continue
      }
    }
    if (next1 && ['am', 'pm', "o'clock"].includes(next1.low)) {
      const nClock = parseNumberToken(t.low)
      if (nClock !== null && nClock >= 1 && nClock <= 12) {
        const spanText = `${t.text} ${next1.text}`
        const clk = parseClockTime(`${nClock} ${next1.low}`)
        if (clk && next1.low !== "o'clock") {
          clocks.push({clock: clk, spanText, tokenIndex: i, endIndex: i + 1})
        }
        consumed.add(i)
        consumed.add(i + 1)
        continue
      }
    }

    // 1. Explicit slash fraction (`2` + slashSep `5` -> `2/5`)
    if (/^\d+$/.test(t.text) && next1?.slashSep && /^\d+$/.test(next1.text) && Number(next1.text) > 0) {
      const num = Number(t.text)
      const den = Number(next1.text)
      const item = {
        value: num / den,
        numerator: num,
        denominator: den,
        isFraction: true,
        tokenIndex: i
      }
      numbers.push(item)
      fractions.push(item.value)
      consumed.add(i)
      consumed.add(i + 1)
      continue
    }

    // 2. Spoken fraction (`two fifths`, `a third`, `one half`, `a quarter`)
    if (next1) {
      const twoFrac = parseFractionPhrase(`${t.low} ${next1.low}`)
      if (twoFrac) {
        fractions.push(twoFrac.factor)
      }
    }
    const oneFrac = parseFractionPhrase(t.low)
    if (oneFrac) fractions.push(oneFrac.factor)

    // 3. Multiplier (`twice`, `double`, `three times`)
    if (next1?.low === 'times') {
      const twoMult = parseMultiplierPhrase(`${t.low} times`)
      if (twoMult) multipliers.push({factor: twoMult.factor, tokenIndex: i, hasAsMany: tokens.slice(i + 2, i + 5).some(x => x.low === 'as')})
    } else {
      const oneMult = parseMultiplierPhrase(t.low)
      if (oneMult) multipliers.push({factor: oneMult.factor, tokenIndex: i, hasAsMany: tokens.slice(i + 1, i + 4).some(x => x.low === 'as')})
    }

    // 4. Currency symbol + number (`$` + `12` [+ `an` + `hour`])
    if (Object.hasOwn(CURRENCY_SYMBOL_TO_UNIT, t.text) && next1 && /^\d+(?:\.\d+)?$/.test(next1.text)) {
      const curUnit = CURRENCY_SYMBOL_TO_UNIT[t.text]
      const val = Number(next1.text)
      let perUnit = ''
      let perScale = ''
      let isRate = false
      if (next2 && ['a', 'an', 'per', 'every', 'each'].includes(next2.low) && next3) {
        const pU = lookupUnit(next3.low)
        perUnit = pU?.unit || stemMorphWord(next3.low)
        perScale = pU?.scale || ''
        isRate = true
        consumed.add(i + 2)
        consumed.add(i + 3)
      }
      numbers.push({
        value: val,
        unit: curUnit,
        scale: 'money',
        perUnit,
        perScale,
        isRate,
        tokenIndex: i
      })
      consumed.add(i)
      consumed.add(i + 1)
      continue
    }

    // 5. Hyphenated capacity (`120-page`, `5-day`, `4-star`)
    const hyphM = t.text.match(/^(\d+(?:\.\d+)?|one|two|three|four|five)-([a-z]{2,})$/i)
    if (hyphM) {
      const val = parseNumberToken(hyphM[1].toLowerCase())
      if (val !== null) {
        const u = lookupUnit(hyphM[2].toLowerCase())
        numbers.push({
          value: val,
          unit: u?.unit || '',
          countNoun: u ? '' : stemMorphWord(hyphM[2].toLowerCase()),
          scale: u?.scale || 'amount',
          isHyphenCapacity: true,
          tokenIndex: i
        })
        consumed.add(i)
        continue
      }
    }

    // 6. Percentage (`80` + `%`)
    if (/^\d+(?:\.\d+)?$/.test(t.text) && next1?.text === '%') {
      const pctVal = Number(t.text)
      const afterLow = next2?.low ?? ''
      const mode = ['more', 'higher', 'greater', 'increase'].includes(afterLow)
        ? 'more'
        : ['less', 'off', 'discount', 'lower', 'fewer', 'decrease'].includes(afterLow)
          ? 'less'
          : 'of'
      numbers.push({
        value: pctVal,
        isPercent: true,
        percentMode: mode,
        factor: mode === 'more' ? 1 + pctVal / 100 : mode === 'less' ? 1 - pctVal / 100 : pctVal / 100,
        tokenIndex: i
      })
      consumed.add(i)
      consumed.add(i + 1)
      continue
    }

    // 7. Standard cardinal digit or number word (+ optional unit / rate / qualifier + countNoun)
    if (t.low === 'a' || t.low === 'an') continue
    const numVal = /^\d+(?:\.\d+)?$/.test(t.text) ? Number(t.text) : parseNumberToken(t.low)
    if (numVal === null) continue

    // Skip entity designators (`Node 1`, `Vertex 4`, `Room 204`) when `prev` is NOT a verb chunk!
    const prev = i > 0 ? tokens[i - 1] : null
    if (
      prev &&
      !verbIndices.has(prev.partIdx) &&
      (!next1 || CLOSED_CLASS_WORDS.has(next1.low) || ['.', ',', '?', '!'].includes(next1.text)) &&
      isEntityDesignator(`${prev.text} ${t.text}`)
    ) {
      continue
    }

    const n1Low = next1?.low ?? ''
    const n2Low = next2?.low ?? ''
    const n3Low = next3?.low ?? ''
    const threeUnit = n1Low && n2Low && n3Low ? lookupUnit(`${n1Low} ${n2Low} ${n3Low}`) : null
    if (threeUnit) {
      const pq = parseQuantityPhrase(`${numVal} ${n1Low} ${n2Low} ${n3Low}`)
      numbers.push({
        value: numVal,
        unit: threeUnit.unit,
        scale: threeUnit.scale,
        perUnit: pq?.perUnit || '',
        perScale: pq?.perScale || '',
        isRate: Boolean(pq?.isRate),
        tokenIndex: i
      })
      consumed.add(i)
      consumed.add(i + 1)
      consumed.add(i + 2)
      consumed.add(i + 3)
      continue
    }

    const u1 = n1Low ? lookupUnit(n1Low) : null
    const cur1 = !u1 && n1Low && Object.hasOwn(CURRENCY_LEXICON, n1Low) ? CURRENCY_LEXICON[n1Low] : ''
    let perUnit = ''
    let perScale = ''
    let isRate = false
    if ((u1 || cur1) && ['per', 'a', 'an', 'every', 'each'].includes(n2Low) && n3Low) {
      const uPer = lookupUnit(n3Low)
      perUnit = uPer?.unit || stemMorphWord(n3Low)
      perScale = uPer?.scale || ''
      isRate = true
    } else if ((u1 || cur1) && n2Low === 'each') {
      perUnit = 'item'
      isRate = true
    }

    let qualifier = ''
    let countNoun = ''
    if (!u1 && !cur1 && n1Low && !CLOSED_CLASS_WORDS.has(n1Low) && !/^\d/.test(n1Low) && /^[a-z'-]+$/.test(n1Low)) {
      if (n2Low && !CLOSED_CLASS_WORDS.has(n2Low) && !['per', 'each', 'every'].includes(n2Low) && /^[a-z'-]+$/.test(n2Low) && looksPlural(n2Low) && !looksPlural(n1Low)) {
        qualifier = stemMorphWord(n1Low)
        countNoun = stemMorphWord(n2Low)
      } else {
        countNoun = stemMorphWord(n1Low)
      }
    }

    const afterIdx = u1 || cur1 ? i + 2 : countNoun ? (qualifier ? i + 3 : i + 2) : i + 1
    const afterWindow = tokens.slice(afterIdx, afterIdx + 3).map(x => x.low)
    const isLeftover = afterWindow.some(w => ['left', 'remaining', 'over', 'change'].includes(w))

    numbers.push({
      value: numVal,
      unit: u1?.unit || cur1 || '',
      scale: u1?.scale || (cur1 ? 'money' : 'amount'),
      qualifier,
      countNoun,
      perUnit,
      perScale,
      isRate,
      isLeftover,
      tokenIndex: i
    })
  }

  return {numbers, clocks, multipliers, fractions}
}

// Project 2D / containment spatial edges from a sentence's `syntactic-chunk` chunks & `sourceOrder` tokens.
function projectSpatialEdgesFromSentence(sent, clausesInSent) {
  if (sent.isQuestion) return []
  const edges = []
  const toks = sent.tokens
  const low = toks.map(t => t.low)

  const addEdge = (fromRaw, toRaw, spatial) => {
    const f = canonicalizeSpatialEntity(fromRaw)
    const t = canonicalizeSpatialEntity(toRaw)
    if (f && t && f.toLowerCase() !== t.toLowerCase() && spatial) {
      edges.push({from: f, to: t, rawFrom: f, rawTo: t, spatial, sentIdx: sent.sentIdx})
    }
  }

  // 1. Clock-face conditional or existential center (`If O is [at] the center of a clock face, Z is ... between 4 and 5 / at 10`,
  //    or `U is there and B is at the 10 position of a clock face`)
  const clockIdx = low.indexOf('clock')
  if (clockIdx >= 0 && clausesInSent.length >= 2) {
    const c0 = clausesInSent[0]
    const c1 = clausesInSent[1]
    const centerEnt = c0?.subjectNP?.rawText ?? ''
    const targetEnt = c1?.subjectNP?.rawText ?? ''
    const c1Start = c1?.tokenSpan?.[0] ?? 0
    const tailNums = toks
      .filter(t => t.partIdx >= c1Start && /^\d{1,2}$/.test(t.text))
      .map(t => Number(t.text))
    if (centerEnt && targetEnt && tailNums.length >= 1) {
      const hasBetween = toks.some(t => t.partIdx >= c1Start && t.low === 'between')
      const sp = hasBetween && tailNums.length >= 2
        ? clockHourToSpatialRelation(tailNums[0], tailNums[1])
        : clockHourToSpatialRelation(tailNums[0])
      addEdge(targetEnt, centerEnt, sp)
      if (edges.length) return edges
    }
  }

  // 2. Two-clause relative anchor (`B is [over] there and I is on the left`, `Z is at the bottom and H is on the top`)
  if (clausesInSent.length === 2 && clausesInSent[0].verbLemma === 'be' && clausesInSent[1].verbLemma === 'be') {
    const aEnt = clausesInSent[0].subjectNP?.rawText ?? ''
    const bEnt = clausesInSent[1].subjectNP?.rawText ?? ''
    const compA = clausesInSent[0].complements.map(c => (c.marker ? `${c.marker} ${c.text}` : c.text)).join(' ').toLowerCase()
    const compB = clausesInSent[1].complements.map(c => (c.marker ? `${c.marker} ${c.text}` : c.text)).join(' ').toLowerCase()
    if (aEnt && bEnt && (compA === 'there' || compA === 'over there')) {
      const sp = lookupSpatialRelation(compB)
      if (sp) {
        addEdge(bEnt, aEnt, sp)
        return edges
      }
    }
    const spA = lookupSpatialRelation(compA)
    const spB = lookupSpatialRelation(compB)
    if (aEnt && bEnt && spA && spB && spA.inverse === spB.canonical && !clausesInSent[0].complements.some(c => c.marker === 'of')) {
      addEdge(aEnt, bEnt, spA)
      return edges
    }
  }

  // Helper: expand a nominal chunk with any attached participial designator (`k1:"The object" <- k2:"labeled"(nonfinite) <- k3:"K"`)
  const expandParticipialLabel = (baseText, anchorChunkId) => {
    if (!anchorChunkId) return baseText
    const partVerb = sent.chunks.find(
      ch => ch.kind === 'verb' && ch.form === 'nonfinite' && ch.verb === anchorChunkId
    )
    if (!partVerb) return baseText
    const labelNom = sent.chunks.find(
      ch => ch.kind === 'nominal' && ch.verb === partVerb.id
    )
    if (!labelNom) return baseText
    const vTxt = (partVerb.parts ?? []).map(pi => String(sent.order[pi]?.value ?? '')).join(' ').trim()
    const lTxt = (labelNom.parts ?? []).map(pi => String(sent.order[pi]?.value ?? '')).join(' ').trim()
    if (!vTxt || !lTxt) return baseText
    const suffix = `${vTxt} ${lTxt}`.toLowerCase()
    if (String(baseText ?? '').trim().toLowerCase().endsWith(suffix)) return baseText
    return `${baseText} ${vTxt} ${lTxt}`
  }

  // 3. Clause-based spatial extraction (`<Subj> is <spatialComplement>`, `<Subj> presents <dir> to/of <Obj>`, inverted `<PP> is <Subj>`)
  for (const cl of clausesInSent) {
    if (cl.isQuestion || cl.negated || !cl.subjectNP) continue
    const subjChunk = sent.chunks.find(
      ch => ch.kind === 'nominal' && ch.verb === cl.verbId && ch.role === 'subject'
    )
    const subjRaw = expandParticipialLabel(cl.subjectNP.fullText || cl.subjectNP.rawText, subjChunk?.id)
    if (cl.verbLemma === 'present' && cl.complements.length >= 1) {
      const unmarkeredDirText = cl.complements
        .filter(c => !c.marker)
        .map(c => c.text)
        .join(' ')
        .trim()
      const toComp = cl.complements.find(c => c.marker === 'to' || c.marker === 'of')
      const toChunk = sent.chunks.find(
        ch => ch.kind === 'nominal' && ch.verb === cl.verbId && (ch.marker === 'to' || ch.marker === 'of')
      )
      const sp = lookupSpatialRelation(unmarkeredDirText || cl.complements[0]?.text || '')
      if (sp && toComp) {
        const expandedTo = expandParticipialLabel(toComp.expandedText || toComp.text, toChunk?.id)
        addEdge(subjRaw, expandedTo, sp)
        continue
      }
    }
    if (cl.verbLemma === 'be' && cl.complements.length >= 1) {
      // Inverted PP-first (`To the south of X is Y` / `Behind X there is Y`)
      const firstChunk = sent.chunks[0]
      if (firstChunk?.marker && ['to', 'in', 'behind', 'above', 'below', 'over', 'under', 'inside', 'within'].includes(String(firstChunk.marker).toLowerCase())) {
        const leadParts = sent.chunks
          .filter(c => (c.parts?.at(-1) ?? 999) < (sent.chunks.find(v => v.id === cl.verbId)?.parts?.[0] ?? 0))
          .flatMap(c => c.parts ?? [])
        const leadText = leadParts.map(pi => String(sent.order[pi]?.value ?? '')).join(' ').trim()
        const parsedLead = parseSpatialComplement(leadText)
        const postVerbComp = cl.complements.find(c => !c.marker && c.text.toLowerCase() !== 'there')
        const invTarget = postVerbComp ? postVerbComp.expandedText || postVerbComp.text : subjRaw
        if (parsedLead && invTarget && invTarget.toLowerCase() !== 'there') {
          addEdge(invTarget, parsedLead.object, parsedLead.spatial)
          continue
        }
      }

      const fullPred = cl.complements
        .map(c => (c.marker ? `${c.marker} ${c.expandedText || c.text}` : c.expandedText || c.text))
        .join(' ')
      const parsed = parseSpatialComplement(fullPred)
      if (parsed) {
        addEdge(subjRaw, parsed.object, parsed.spatial)
      }
    }
  }

  return edges
}

const PROJECTION_CACHE = new WeakMap()

// Canonical structured projection of a `partReading` from `syntactic-chunk` wires (`chunks` + `sourceOrder`).
// ZERO `sourceText`, ZERO `visitorText`, ZERO raw-text re-parsing!
export function projectPartReading(partReading) {
  if (!Array.isArray(partReading) || !partReading.length) {
    return {
      isQuestion: false,
      hasDeclarativeClause: false,
      declaredEntities: [],
      sentences: [],
      clauses: [],
      numbers: [],
      clocks: [],
      spatialEdges: [],
      relationalPair: null,
      embeddedClaim: null,
      graphQuery: null
    }
  }
  if (partReading.length === 1 && typeof partReading[0] === 'object' && partReading[0] !== null && PROJECTION_CACHE.has(partReading[0])) {
    return PROJECTION_CACHE.get(partReading[0])
  }

  const clauses = extractReadingClauses(partReading)
  const {declaredEntities, declaredSentIndices} = extractDeclaredEntitiesFromReading(partReading)
  const rawSents = collectSentenceTokenStreams(partReading)
  const {relationalPair, embeddedClaim, graphQuery} = extractFramingAndRelationalTarget(partReading)

  for (const cl of clauses) {
    if (declaredSentIndices.has(cl.sentIdx ?? 0)) {
      cl.isEntityDeclaration = true
    }
  }

  const allNumbers = []
  const allClocks = []
  const allSpatialEdges = []
  const sentences = rawSents.map(s => {
    const sClauses = clauses.filter(c => (c.sentIdx ?? 0) === s.sentIdx)
    const {numbers, clocks, multipliers, fractions} = projectNumbersAndClocksFromTokens(s.tokens, s.chunks)
    const sSpatial = declaredSentIndices.has(s.sentIdx) ? [] : projectSpatialEdgesFromSentence(s, sClauses)
    const negatedSpatialEdges = []
    if (!declaredSentIndices.has(s.sentIdx)) {
      for (const cl of sClauses) {
        if (cl.isQuestion || !cl.negated || !cl.subjectNP) continue
        const subjRaw = cl.subjectNP.fullText || cl.subjectNP.rawText
        const fullPred = cl.complements
          .map(c => (c.marker ? `${c.marker} ${c.expandedText || c.text}` : c.expandedText || c.text))
          .join(' ')
        const parsed = parseSpatialComplement(fullPred)
        if (parsed) {
          negatedSpatialEdges.push({
            from: canonicalizeSpatialEntity(subjRaw),
            to: canonicalizeSpatialEntity(parsed.object),
            spatial: parsed.spatial
          })
        }
      }
    }
    for (const n of numbers) allNumbers.push({...n, sentIdx: s.sentIdx})
    for (const clk of clocks) allClocks.push({...clk, sentIdx: s.sentIdx})
    for (const sp of sSpatial) allSpatialEdges.push(sp)

    // Pre-extract content lemmas & subordinator markers (`before`/`after`, tense aspect) from `s.tokens` & `s.chunks`
    const subordinatorIdx = s.tokens.findIndex(t => t.low === 'before' || t.low === 'after')
    const subordinator = subordinatorIdx >= 0 ? s.tokens[subordinatorIdx].low : ''
    const hasPastPerfect = s.chunks.some(
      c => c.kind === 'auxiliary' && c.parts?.some(pi => String(s.order[pi]?.value ?? '').toLowerCase() === 'had')
    )
    const hasProgressive =
      s.chunks.some(c => c.kind === 'auxiliary' && c.parts?.some(pi => ['was', 'were'].includes(String(s.order[pi]?.value ?? '').toLowerCase()))) &&
      s.tokens.some(t => t.low.endsWith('ing'))

    return {
      sentIdx: s.sentIdx,
      isQuestion: s.isQuestion,
      isEntityDeclaration: declaredSentIndices.has(s.sentIdx),
      tokens: s.tokens,
      lowWords: s.tokens.map(t => t.low),
      clauses: sClauses,
      numbers,
      clocks,
      multipliers,
      fractions,
      spatialEdges: sSpatial,
      negatedSpatialEdges,
      subordinator,
      subordinatorIdx,
      hasPastPerfect,
      hasProgressive
    }
  })

  const isQuestion = sentences.some(s => s.isQuestion) || clauses.some(c => c.isQuestion) || detectSentenceAct(partReading) === 'interrogative'
  const hasDeclarativeClause =
    sentences.some(s => !s.isQuestion && !s.isEntityDeclaration) ||
    clauses.some(c => !c.isQuestion && !c.isEntityDeclaration && c.form === 'declarative')

  const projected = Object.freeze({
    isQuestion,
    hasDeclarativeClause,
    declaredEntities: Object.freeze(declaredEntities),
    sentences: Object.freeze(sentences),
    clauses: Object.freeze(clauses),
    numbers: Object.freeze(allNumbers),
    clocks: Object.freeze(allClocks),
    spatialEdges: Object.freeze(allSpatialEdges),
    relationalPair,
    embeddedClaim,
    graphQuery
  })

  if (partReading.length === 1 && typeof partReading[0] === 'object' && partReading[0] !== null) {
    PROJECTION_CACHE.set(partReading[0], projected)
  }
  return projected
}

export function isInterrogativePartReading(partReading) {
  const proj = projectPartReading(partReading)
  return Boolean(proj.isQuestion && !proj.hasDeclarativeClause)
}
