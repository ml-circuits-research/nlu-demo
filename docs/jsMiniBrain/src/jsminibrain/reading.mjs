// Step 1 · Reading for jsMiniBrain (`src/jsminibrain/reading.mjs`) — jsMiniBrain.md §1 & §2.
// Browser-safe ES module (zero `node:` imports, zero open-class word lists, zero second NL parser).
//
// `soplang-nlu` (`syntacticChunker`) owns all natural-language clause analysis, grammatical roles
// (`subject`, `complement`), prepositional `marker` links, and `negated` polarity.
// Before/alongside calling `syntacticChunker`, Reading preserves exact UTF-16 `[start, end]` source offsets,
// original casing, quotation boundaries, repeated occurrences, inline/fenced code spans, identifiers,
// numbers, booleans, null, arrays, records, file paths, and example I/O pairs (`lhs -> rhs` + structured
// example editor entries), substituting single nominal anchor tokens (`codetok0`, `codetok1`, ...) at their
// exact positions so `syntacticChunker` links every code/data span to its governing verb, role, and negation!

import {openSyntaxReader} from '../cognitive/reading.mjs'
import {readerInput, wordsOf} from '../vendor/nlu/reader-input.mjs'
import {NEG_WORDS, EXCLUSIVE_WORDS, PP_MARKERS, WH_WORDS} from '../kb/grammar.mjs'
import {wire, str, atom, ref} from '../vsa/wires.mjs'

export {openSyntaxReader}

const PLACEHOLDER_PREFIX = 'codetok'

function overlapsExisting(spans, start, end) {
  for (const s of spans) {
    if (start < s.end && s.start < end) return true
  }
  return false
}

// Parse a lightweight pure JSON/JS data literal (`[4, 9, 2]`, `"abc"`, `'abc'`, `-12.5`, `true`, `false`, `null`, `{a: 1}`)
// strictly as structured inert data (NEVER `eval` or `new Function`!).
export function tryParseDataLiteral(raw) {
  const s = String(raw ?? '').trim()
  if (!s) return {ok: false, kind: 'unknown', value: undefined}
  if (s === 'null') return {ok: true, kind: 'null', value: null}
  if (s === 'true') return {ok: true, kind: 'boolean', value: true}
  if (s === 'false') return {ok: true, kind: 'boolean', value: false}
  if (/^[+-]?\d+n$/.test(s)) {
    try {
      return {ok: true, kind: 'bigint', value: BigInt(s.slice(0, -1))}
    } catch {
      return {ok: false, kind: 'unknown', value: undefined}
    }
  }
  if (/^[+-]?(?:\d+\.?\d*|\.\d+)(?:e[+-]?\d+)?$/i.test(s)) {
    const num = Number(s)
    if (Number.isFinite(num)) {
      return {ok: true, kind: Number.isInteger(num) && !s.includes('.') ? 'integer' : 'number', value: num}
    }
  }
  if ((s.startsWith('"') && s.endsWith('"')) || (s.startsWith("'") && s.endsWith("'"))) {
    const quote = s[0]
    const inner = s.slice(1, -1)
    if (quote === '"') {
      try {
        return {ok: true, kind: 'string', value: JSON.parse(s)}
      } catch {}
    }
    return {
      ok: true,
      kind: 'string',
      value: inner.replace(/\\(['"\\nrt])/g, (_, ch) =>
        ch === 'n' ? '\n' : ch === 'r' ? '\r' : ch === 't' ? '\t' : ch
      )
    }
  }
  if ((s.startsWith('[') && s.endsWith(']')) || (s.startsWith('(') && s.endsWith(')'))) {
    const inner = s.slice(1, -1).trim()
    if (!inner) return {ok: true, kind: 'array', value: []}
    const parts = splitTopLevelCommas(inner)
    const out = []
    for (const p of parts) {
      if (!p.trim()) continue
      const sub = tryParseDataLiteral(p)
      if (!sub.ok) return {ok: false, kind: 'array', value: undefined}
      out.push(sub.value)
    }
    return {ok: true, kind: 'array', value: out}
  }
  if (s.startsWith('{') && s.endsWith('}')) {
    const inner = s.slice(1, -1).trim()
    if (!inner) return {ok: true, kind: 'record', value: {}}
    const parts = splitTopLevelCommas(inner)
    const obj = {}
    for (const p of parts) {
      if (!p.trim()) continue
      const colonIdx = findTopLevelColon(p)
      if (colonIdx < 0) return {ok: false, kind: 'record', value: undefined}
      const kRaw = p.slice(0, colonIdx).trim()
      const vRaw = p.slice(colonIdx + 1).trim()
      let keyStr = kRaw
      if ((kRaw.startsWith('"') && kRaw.endsWith('"')) || (kRaw.startsWith("'") && kRaw.endsWith("'"))) {
        const kp = tryParseDataLiteral(kRaw)
        if (!kp.ok) return {ok: false, kind: 'record', value: undefined}
        keyStr = String(kp.value)
      } else if (!/^[A-Za-z_$][A-Za-z0-9_$]*$/.test(kRaw)) {
        return {ok: false, kind: 'record', value: undefined}
      }
      const vp = tryParseDataLiteral(vRaw)
      if (!vp.ok) return {ok: false, kind: 'record', value: undefined}
      obj[keyStr] = vp.value
    }
    return {ok: true, kind: 'record', value: obj}
  }
  return {ok: false, kind: 'unknown', value: undefined}
}

function splitTopLevelCommas(strVal) {
  const parts = []
  let depth = 0
  let cur = ''
  let i = 0
  while (i < strVal.length) {
    const ch = strVal[i]
    if (ch === '"' || ch === "'") {
      const q = ch
      cur += ch
      i++
      while (i < strVal.length) {
        if (strVal[i] === '\\') {
          cur += strVal.slice(i, i + 2)
          i += 2
          continue
        }
        cur += strVal[i]
        if (strVal[i] === q) {
          i++
          break
        }
        i++
      }
      continue
    }
    if (ch === '[' || ch === '(' || ch === '{') depth++
    else if (ch === ']' || ch === ')' || ch === '}') depth = Math.max(0, depth - 1)
    if (ch === ',' && depth === 0) {
      parts.push(cur)
      cur = ''
      i++
      continue
    }
    cur += ch
    i++
  }
  if (cur.length > 0) parts.push(cur)
  return parts
}

function findTopLevelColon(strVal) {
  let depth = 0
  let i = 0
  while (i < strVal.length) {
    const ch = strVal[i]
    if (ch === '"' || ch === "'") {
      const q = ch
      i++
      while (i < strVal.length) {
        if (strVal[i] === '\\') {
          i += 2
          continue
        }
        if (strVal[i] === q) {
          i++
          break
        }
        i++
      }
      continue
    }
    if (ch === '[' || ch === '(' || ch === '{') depth++
    else if (ch === ']' || ch === ')' || ch === '}') depth = Math.max(0, depth - 1)
    else if (ch === ':' && depth === 0) return i
    i++
  }
  return -1
}

function classifyBacktickInner(innerText) {
  const s = innerText.trim()
  if (!s) return {subKind: 'empty', parsed: {ok: true, kind: 'string', value: ''}}
  const lit = tryParseDataLiteral(s)
  if (lit.ok) return {subKind: lit.kind, parsed: lit}
  if (/^(?:\.{0,2}\/)?[A-Za-z0-9_.-]+(?:\/[A-Za-z0-9_.-]+)+\.[A-Za-z0-9]+$/.test(s)) {
    return {subKind: 'path', parsed: {ok: false, kind: 'path', value: undefined}}
  }
  if (/^[A-Za-z_$][A-Za-z0-9_$]*(?:\.[A-Za-z_$][A-Za-z0-9_$]*)*$/.test(s)) {
    return {subKind: 'identifier', parsed: {ok: false, kind: 'identifier', value: undefined}}
  }
  return {subKind: 'snippet', parsed: {ok: false, kind: 'snippet', value: undefined}}
}

function scanOutermostCompoundLiterals(text, existing) {
  const found = []
  const matchingClose = ch => (ch === '[' ? ']' : ch === '{' ? '}' : ')')
  let i = 0
  while (i < text.length) {
    if (overlapsExisting(existing, i, i + 1)) {
      i++
      continue
    }
    const open = text[i]
    if (open === '[' || open === '{') {
      const stack = [matchingClose(open)]
      let j = i + 1
      let valid = true
      while (j < text.length && stack.length > 0) {
        if (overlapsExisting(existing, j, j + 1)) {
          valid = false
          break
        }
        const ch = text[j]
        if (ch === '"' || ch === "'") {
          const q = ch
          j++
          while (j < text.length) {
            if (text[j] === '\\') {
              j += 2
              continue
            }
            if (text[j] === q) {
              j++
              break
            }
            if (text[j] === '\n') {
              valid = false
              break
            }
            j++
          }
          if (!valid) break
          continue
        }
        if (ch === '[' || ch === '{' || ch === '(') {
          stack.push(matchingClose(ch))
        } else if (ch === ']' || ch === '}' || ch === ')') {
          if (stack.at(-1) !== ch) {
            valid = false
            break
          }
          stack.pop()
        }
        j++
      }
      if (valid && stack.length === 0) {
        const surface = text.slice(i, j)
        const kind = open === '[' ? 'array' : 'record'
        const parsed = tryParseDataLiteral(surface)
        found.push({
          kind,
          subKind: parsed.ok ? parsed.kind : kind,
          start: i,
          end: j,
          raw: surface,
          content: surface,
          parsedOk: parsed.ok,
          parsedValue: parsed.ok ? parsed.value : undefined
        })
        i = j
        continue
      }
    }
    i++
  }
  return found
}

// Scan non-NL code & literal spans with exact UTF-16 `[start, end]` offsets while leaving ALL NL words intact for syntacticChunker.
export function extractCodeAndLiteralSpans(rawText) {
  const text = String(rawText ?? '')
  const spans = []

  // 1. Fenced multiline code blocks (```lang\n...\n```)
  const fenceRe = /(`{3,}|~{3,})([^\n`]*)\n([\s\S]*?)\1/gu
  for (const m of text.matchAll(fenceRe)) {
    const start = m.index
    const end = start + m[0].length
    const incomplete = /(?:\.\.\.|…|\bTODO\b)/.test(m[3])
    spans.push({
      kind: 'fenced',
      subKind: 'snippet',
      lang: m[2].trim().toLowerCase() || 'js',
      start,
      end,
      raw: m[0],
      content: m[3],
      parsedOk: false,
      diagnostic: incomplete ? 'incomplete_snippet' : 'ok'
    })
  }
  // Unclosed trailing fence (retain exact characters and diagnostic per jsMiniBrain.md §2)
  const openFenceRe = /(?:^|\n)(`{3,}|~{3,})([^\n`]*)\n([\s\S]+)$/u
  const trailingM = openFenceRe.exec(text)
  if (trailingM) {
    const fStart = trailingM.index + (trailingM[0].startsWith('\n') ? 1 : 0)
    if (!overlapsExisting(spans, fStart, text.length)) {
      spans.push({
        kind: 'fenced',
        subKind: 'snippet',
        lang: trailingM[2].trim().toLowerCase() || 'js',
        start: fStart,
        end: text.length,
        raw: text.slice(fStart),
        content: trailingM[3],
        parsedOk: false,
        diagnostic: 'unclosed_fence'
      })
    }
  }

  // 2. Inline backtick code spans (`...`)
  const inlineRe = /(?<!`)(`+)(?!`)([^\n]*?)(?<!`)\1(?!`)/gu
  for (const m of text.matchAll(inlineRe)) {
    const start = m.index
    const end = start + m[0].length
    if (overlapsExisting(spans, start, end)) continue
    const inner = m[2]
    const cls = classifyBacktickInner(inner)
    spans.push({
      kind: 'inline',
      subKind: cls.subKind,
      start,
      end,
      raw: m[0],
      content: inner,
      parsedOk: cls.parsed.ok,
      parsedValue: cls.parsed.ok ? cls.parsed.value : undefined,
      diagnostic: 'ok'
    })
  }

  // 3. Outermost balanced `[...]` arrays and `{...}` record literals (preserving nested `{a: [1, 2]}` and `[]`/`{}`!)
  for (const compSpan of scanOutermostCompoundLiterals(text, spans)) {
    if (!overlapsExisting(spans, compSpan.start, compSpan.end)) spans.push(compSpan)
  }

  // 4. Quoted string literals (`"..."` and `'...'`, including empty `""` and `''`, excluding English contractions/possessives)
  const strRe = /"(?:\\.|[^"\\\n])*"|(?<![\p{L}\p{N}])'(?:\\.|[^'\\\n])*'(?![\p{L}\p{N}])/gu
  for (const m of text.matchAll(strRe)) {
    const start = m.index
    const end = start + m[0].length
    if (overlapsExisting(spans, start, end)) continue
    const parsed = tryParseDataLiteral(m[0])
    spans.push({
      kind: 'string',
      subKind: 'string',
      start,
      end,
      raw: m[0],
      content: parsed.ok ? String(parsed.value) : m[0].slice(1, -1),
      parsedOk: parsed.ok,
      parsedValue: parsed.ok ? parsed.value : m[0].slice(1, -1)
    })
  }

  // 5. File / module paths (`src/utils/date.js`, `./helper.mjs`, `lib/index.ts`)
  const pathRe = /(?<![A-Za-z0-9_])(?:\.{1,2}\/)?[A-Za-z0-9_.-]+(?:\/[A-Za-z0-9_.-]+)+\.[A-Za-z0-9]{1,6}(?![A-Za-z0-9_])/gu
  for (const m of text.matchAll(pathRe)) {
    const start = m.index
    const end = start + m[0].length
    if (overlapsExisting(spans, start, end)) continue
    spans.push({
      kind: 'path',
      subKind: 'path',
      start,
      end,
      raw: m[0],
      content: m[0],
      parsedOk: false
    })
  }
  const bareFileRe = /(?<![A-Za-z0-9_/.-])[A-Za-z0-9_-]+\.(?:mjs|cjs|js|ts|json|html|css)(?![A-Za-z0-9_])/gu
  for (const m of text.matchAll(bareFileRe)) {
    const start = m.index
    const end = start + m[0].length
    if (overlapsExisting(spans, start, end)) continue
    spans.push({
      kind: 'path',
      subKind: 'path',
      start,
      end,
      raw: m[0],
      content: m[0],
      parsedOk: false
    })
  }

  // 6. Unquoted code identifiers shaped unambiguously as code:
  //    - snake_case (`max_sum`, `k_th`), camelCase (`getUserById`, `loadUser`), PascalCase (`BigInt`, `TypeError`),
  //      dotted member chains (`city.lat`, `Math.PI`, `Array.isArray`), or call syntax (`foo(x)`).
  const dottedOrCodeIdRe =
    /(?<![A-Za-z0-9_$])(?:[A-Za-z_$][A-Za-z0-9_$]*\.[A-Za-z_$][A-Za-z0-9_$.]*|[A-Za-z_$][A-Za-z0-9_$]*_[A-Za-z0-9_$]+|[a-z][a-z0-9]*[A-Z][A-Za-z0-9]*|[A-Z][a-z0-9]+[A-Z][A-Za-z0-9]*)(?![A-Za-z0-9_$])/gu
  for (const m of text.matchAll(dottedOrCodeIdRe)) {
    const start = m.index
    const end = start + m[0].length
    if (overlapsExisting(spans, start, end)) continue
    spans.push({
      kind: 'identifier',
      subKind: 'identifier',
      start,
      end,
      raw: m[0],
      content: m[0],
      parsedOk: false
    })
  }

  // 7. Standalone boolean / null / numeric literals (`null`, `true`, `false`, `-5`, `3.14`, `0`, `2`, `100`)
  const litTokRe =
    /(?<![A-Za-z0-9_$.])(?:null|true|false|[+-]?(?:\d+\.\d+|\d+)(?:n)?)(?![A-Za-z0-9_$])/gu
  for (const m of text.matchAll(litTokRe)) {
    const start = m.index
    const end = start + m[0].length
    if (overlapsExisting(spans, start, end)) continue
    // Skip ordinal suffixes like `1st`, `2nd`, `3rd`, `4th` already guarded by lookahead, or hyphenated `1-based`
    if (text[end] === '-' && /^[A-Za-z]/.test(text.slice(end + 1))) continue
    const parsed = tryParseDataLiteral(m[0])
    if (!parsed.ok) continue
    spans.push({
      kind: parsed.kind === 'null' ? 'null' : parsed.kind === 'boolean' ? 'boolean' : 'number',
      subKind: parsed.kind,
      start,
      end,
      raw: m[0],
      content: m[0],
      parsedOk: true,
      parsedValue: parsed.value
    })
  }

  spans.sort((a, b) => a.start - b.start || b.end - a.end)
  return spans.map((s, idx) => ({
    ...s,
    spanId: `code.${idx + 1}`,
    placeholder: `${PLACEHOLDER_PREFIX}${idx}`
  }))
}

// Extract inline example I/O pairs written as `<spanA> -> <spanB>` or `<spanA> → <spanB>` or `<spanA> => <spanB>`
export function extractInlineExamplePairs(rawText, codeSpans) {
  const text = String(rawText ?? '')
  const pairs = []
  for (let i = 0; i + 1 < codeSpans.length; i++) {
    const left = codeSpans[i]
    const right = codeSpans[i + 1]
    const between = text.slice(left.end, right.start)
    if (/^\s*(?:->|→|=>|↦)\s*$/u.test(between)) {
      pairs.push({
        source: 'inline',
        inputSpanId: left.spanId,
        outputSpanId: right.spanId,
        inputs: left.parsedOk ? [left.parsedValue] : [left.content],
        output: right.parsedOk ? right.parsedValue : right.content,
        parsedOk: Boolean(left.parsedOk && right.parsedOk),
        start: left.start,
        end: right.end
      })
      i++
    }
  }
  return pairs
}

// Diagnostic audit of what unassisted `reader.read(rawText)` preserves vs loses on raw programming text (`jsMiniBrain.md §2`).
export function measureRawChunkerSurvival(rawText, reader, codeSpans) {
  const rawRead = reader.read(rawText)
  const rawWords = rawRead.words ?? []
  const rawWordSet = new Set(rawWords)
  let cursor = 0
  const wordOffsets = rawWords.map(w => {
    const at = rawText.indexOf(w, cursor)
    const s = at >= 0 ? at : cursor
    cursor = s + w.length
    return [s, cursor, w]
  })

  const losses = []
  let exactSurvived = 0
  for (const sp of codeSpans) {
    const target = sp.kind === 'inline' ? sp.content : sp.raw
    const covering = wordOffsets.filter(([ws, we]) => ws < sp.end && sp.start < we)
    if (!covering.length) {
      losses.push({spanId: sp.spanId, kind: sp.kind, raw: sp.raw, cause: 'dropped_zero_words_in_wordsOf'})
      continue
    }
    const joined = covering.map(([, , w]) => w).join('')
    if (covering.length === 1 && covering[0][2] === target) {
      exactSurvived++
    } else if (rawWordSet.has(target)) {
      exactSurvived++
    } else {
      losses.push({
        spanId: sp.spanId,
        kind: sp.kind,
        raw: sp.raw,
        chunkerTokens: covering.map(([, , w]) => w),
        joined,
        cause:
          sp.kind === 'array' || sp.kind === 'record'
            ? 'brackets_stripped_into_gaps'
            : sp.kind === 'path' || sp.content.includes('.')
              ? 'path_or_dot_split_across_words'
              : sp.kind === 'string'
                ? 'quotes_stripped_or_split'
                : 'multi_token_fragmentation'
      })
    }
  }
  return {
    totalSpans: codeSpans.length,
    rawChunkerExactSurvived: exactSurvived,
    rawChunkerLossCount: losses.length,
    losses
  }
}

// Run `syntacticChunker` on the request with single-token anchors (`codetokK`) at every code span so
// `soplang-nlu` determines all NL clauses, verbs, roles, prepositional markers, and negations/exclusions!
export function readProgrammingRequest(rawText, reader, {examples = []} = {}) {
  const text = String(rawText ?? '')
  const t0 = performance.now()
  const codeSpans = extractCodeAndLiteralSpans(text)

  // Build anchored text for `syntacticChunker` while tracking exact character offset mapping
  let anchoredText = ''
  let cursor = 0
  const byPlaceholder = new Map()
  for (const sp of codeSpans) {
    anchoredText += text.slice(cursor, sp.start)
    anchoredText += ` ${sp.placeholder} `
    byPlaceholder.set(sp.placeholder, sp)
    cursor = sp.end
  }
  anchoredText += text.slice(cursor)

  const chunked = reader.read(anchoredText)
  const chunks = chunked.chunks ?? []
  const words = chunked.words ?? []
  const chunkById = new Map(chunks.map(c => [c.id, c]))

  // Propagate coordination across `and` / `or` so coordinated exclusions/complements share verb & marker
  for (let i = 2; i < chunks.length; i++) {
    const cur = chunks[i]
    const conj = chunks[i - 1]
    const prev = chunks[i - 2]
    if (cur.kind === 'nominal' && conj.kind === 'conjunction' && prev.kind === 'nominal' && cur.request === prev.request) {
      if (prev.marker && !cur.marker) cur.marker = prev.marker
      if (prev.role && !cur.role && !cur.marker) cur.role = prev.role
      if (prev.verb && !cur.verb) cur.verb = prev.verb
    }
  }

  // Determine negated verbs and exclusion clauses strictly from `syntacticChunker` chunks & closed-class markers (`without`, `except`, `not`)
  const negatedVerbIds = new Set()
  for (const c of chunks) {
    const cWordsLow = words.slice(c.first, c.last + 1).map(w => w.toLowerCase())
    if (c.kind === 'verb' && (c.negated || cWordsLow.some(w => NEG_WORDS.has(w)))) {
      negatedVerbIds.add(c.id)
    }
    if (c.kind === 'negation' && c.verb) {
      negatedVerbIds.add(c.verb)
    }
  }

  // Attach syntacticChunker role, marker, governing verb text, and exclusion/preservation polarity to each `code.span`
  const enrichedSpans = codeSpans.map(sp => {
    const tokIdx = words.findIndex(w => w.toLowerCase() === sp.placeholder)
    const ownerChunk =
      tokIdx >= 0 ? chunks.find(c => tokIdx >= c.first && tokIdx <= c.last) ?? null : null
    const govVerb = ownerChunk?.verb ? chunkById.get(ownerChunk.verb) ?? null : null
    const marker = ownerChunk?.marker ? String(ownerChunk.marker).toLowerCase() : ''
    const role = ownerChunk?.role || (marker ? `pp:${marker}` : 'fragment')
    const govVerbWords = govVerb ? words.slice(govVerb.first, govVerb.last + 1).map(w => w.toLowerCase()) : []

    // Closed-class exclusion markers (`without`, `except`, `not`, `never`) or `syntacticChunker` verb negation
    // or reflexive/particle preservation (`alone` after complement in same request clause)
    const reqChunks = ownerChunk ? chunks.filter(c => c.request === ownerChunk.request) : []
    const afterChunkWords =
      ownerChunk && tokIdx >= 0
        ? reqChunks
            .filter(c => c.first > ownerChunk.last && (!govVerb || c.verb === govVerb.id || !c.verb))
            .flatMap(c => words.slice(c.first, c.last + 1).map(w => w.toLowerCase()))
        : []
    const govVerbMarker = govVerb?.marker ? String(govVerb.marker).toLowerCase() : ''
    const preVerbMarkerWord =
      govVerb && govVerb.first > 0 ? String(words[govVerb.first - 1] ?? '').toLowerCase() : ''
    const isNegatedBySyntax =
      Boolean(ownerChunk?.negated) ||
      Boolean(govVerb && negatedVerbIds.has(govVerb.id)) ||
      marker === 'without' ||
      marker === 'except' ||
      govVerbMarker === 'without' ||
      govVerbMarker === 'except' ||
      preVerbMarkerWord === 'without' ||
      preVerbMarkerWord === 'except' ||
      afterChunkWords.includes('alone')

    return {
      ...sp,
      chunkId: ownerChunk?.id ?? null,
      syntacticRole: role,
      marker,
      governingVerb: govVerbWords.join(' '),
      excludedOrPreserved: isNegatedBySyntax
    }
  })

  // Collect NL clauses from `syntacticChunker` with placeholders restored to exact original text for utterance word list
  const restoredWords = words.map(w => {
    const sp = byPlaceholder.get(w.toLowerCase())
    return sp ? (sp.kind === 'inline' ? sp.content : sp.raw) : w
  })
  const pauses = restoredWords.map((_, idx) => {
    const g = chunked.gaps?.[idx] ?? ''
    return idx === 0 || Boolean(g && g.trim())
  })
  pauses.push(true)

  const clauses = []
  const byReq = new Map()
  for (const c of chunks) {
    const req = c.request ?? 1
    if (!byReq.has(req)) byReq.set(req, [])
    byReq.get(req).push(c)
  }
  for (const [reqId, reqChunks] of byReq.entries()) {
    const rootVerb = reqChunks.find(c => c.kind === 'verb') ?? null
    const reqWordsLow = reqChunks.flatMap(c => words.slice(c.first, c.last + 1).map(w => w.toLowerCase()))
    const isQuestion =
      reqChunks.some(c => c.kind === 'verb' && c.form === 'interrogative') ||
      (reqWordsLow.length > 0 && WH_WORDS.has(reqWordsLow[0])) ||
      (chunked.gaps ?? []).some((g, gi) => {
        const firstIdx = reqChunks[0]?.first ?? 0
        const lastIdx = reqChunks.at(-1)?.last ?? -1
        return gi > firstIdx && gi <= lastIdx + 1 && String(g).includes('?')
      })
    const isNegated = reqChunks.some(
      c => c.negated || c.kind === 'negation' || (c.id && negatedVerbIds.has(c.id))
    )
    const hasExclusive = reqWordsLow.some(w => EXCLUSIVE_WORDS.has(w))
    clauses.push({
      requestId: reqId,
      form: rootVerb?.form || (isQuestion ? 'interrogative' : 'declarative'),
      isQuestion,
      isNegated,
      hasExclusive,
      chunks: reqChunks.map(c => ({
        id: c.id,
        kind: c.kind,
        role: c.role || '',
        marker: c.marker || '',
        verb: c.verb || '',
        negated: Boolean(c.negated),
        text: words
          .slice(c.first, c.last + 1)
          .map(w => byPlaceholder.get(w.toLowerCase())?.raw ?? w)
          .join(' ')
      }))
    })
  }

  // Build inline + structured examples (`@ex.1`, `@ex.2`, ...)
  const inlineExamples = extractInlineExamplePairs(text, enrichedSpans)
  const allExamples = []
  let exCounter = 0
  for (const ie of inlineExamples) {
    exCounter++
    allExamples.push({
      id: `ex.${exCounter}`,
      origin: 'inline',
      inputs: ie.inputs,
      output: ie.output,
      inputSpanId: ie.inputSpanId,
      outputSpanId: ie.outputSpanId,
      parsedOk: ie.parsedOk
    })
  }
  for (const se of Array.isArray(examples) ? examples : []) {
    if (!se || typeof se !== 'object') continue
    exCounter++
    const normInputs = Array.isArray(se.inputs) ? se.inputs : 'input' in se ? [se.input] : []
    allExamples.push({
      id: `ex.${exCounter}`,
      origin: 'editor',
      inputs: normInputs,
      output: se.output,
      parsedOk: true
    })
  }

  // Infer input/output type hints purely from examples and typed `code.span` evidence (`@spec.in1`, `@spec.out`, `@spec.cond*`)
  const inferValueTypeTag = val => {
    if (val === null) return 'type.null'
    if (typeof val === 'bigint') return 'type.int'
    if (typeof val === 'boolean') return 'type.bool'
    if (typeof val === 'number') return Number.isInteger(val) ? 'type.int' : 'type.num'
    if (typeof val === 'string') return 'type.str'
    if (Array.isArray(val)) return 'type.list'
    if (typeof val === 'object') return 'type.record'
    return 'type.any'
  }

  const maxArity = allExamples.reduce((m, e) => Math.max(m, e.inputs.length), 0)
  const specInputs = []
  for (let ai = 0; ai < maxArity; ai++) {
    const sampleVals = allExamples.filter(e => ai < e.inputs.length).map(e => e.inputs[ai])
    const tags = [...new Set(sampleVals.map(inferValueTypeTag))]
    const ptype =
      tags.length === 1
        ? tags[0]
        : tags.every(t => t === 'type.int' || t === 'type.num')
          ? 'type.num'
          : 'type.any'
    specInputs.push({
      id: `spec.in${ai + 1}`,
      index: ai + 1,
      ptype
    })
  }

  const outTags = [...new Set(allExamples.filter(e => e.parsedOk).map(e => inferValueTypeTag(e.output)))]
  const outType =
    outTags.length === 1
      ? outTags[0]
      : outTags.every(t => t === 'type.int' || t === 'type.num') && outTags.length > 0
        ? 'type.num'
        : 'type.any'
  const specOut = {
    id: 'spec.out',
    ptype: outType
  }

  const specConds = []
  let condIdx = 0
  for (const cl of clauses) {
    if (cl.isNegated || cl.hasExclusive) {
      condIdx++
      specConds.push({
        id: `spec.cond${condIdx}`,
        polarity: cl.isNegated ? 'neg' : 'exclusive',
        requestId: cl.requestId
      })
    }
  }

  // Construct typed SOPLang wires for `workingMemory` & VSA encoder (`vm.value`, `code.span`, `spec.in`, `spec.out`, `spec.cond`, `spec.ex`)
  const wires = []
  const valueWireByText = new Map()
  let valIdx = 0
  const ensureValueWire = txt => {
    const clean = String(txt ?? '')
    if (valueWireByText.has(clean)) return valueWireByText.get(clean)
    const id = `uval.${++valIdx}`
    wires.push(wire(id, 'vm.value', str('text', clean)))
    valueWireByText.set(clean, id)
    return id
  }

  // Emit utterance nominal/verb content wires so WordPiece encoder reads the full request wording
  for (const c of chunks) {
    if (c.kind !== 'nominal' && c.kind !== 'verb' && c.kind !== 'modifier') continue
    const phrase = words
      .slice(c.first, c.last + 1)
      .map(w => {
        const sp = byPlaceholder.get(w.toLowerCase())
        return sp ? (sp.kind === 'inline' ? sp.content : sp.raw) : w
      })
      .join(' ')
      .trim()
    if (phrase) ensureValueWire(phrase)
  }

  const spanWireIds = new Map()
  for (const sp of enrichedSpans) {
    const valText = sp.kind === 'inline' || sp.kind === 'string' ? sp.content : sp.raw
    const vId = ensureValueWire(valText)
    wires.push(
      wire(
        sp.spanId,
        'code.span',
        atom('kind', sp.kind),
        atom('subKind', sp.subKind),
        atom('role', sp.syntacticRole),
        atom('excluded', sp.excludedOrPreserved ? 'true' : 'false'),
        ref('value', vId)
      )
    )
    spanWireIds.set(sp.spanId, sp.spanId)
  }

  for (const sin of specInputs) {
    wires.push(wire(sin.id, 'spec.in', atom('index', String(sin.index)), atom('ptype', sin.ptype)))
  }
  wires.push(wire(specOut.id, 'spec.out', atom('ptype', specOut.ptype)))
  for (const sc of specConds) {
    wires.push(wire(sc.id, 'spec.cond', atom('polarity', sc.polarity)))
  }
  for (const ex of allExamples) {
    const outPreview = JSON.stringify(ex.output) ?? 'null'
    const outValId = ensureValueWire(outPreview.slice(0, 64))
    wires.push(
      wire(
        ex.id,
        'spec.ex',
        atom('origin', ex.origin),
        atom('arity', String(ex.inputs.length)),
        atom('outType', inferValueTypeTag(ex.output)),
        ref('expected', outValId)
      )
    )
  }

  const latencyMs = Number((performance.now() - t0).toFixed(3))
  return {
    originalLength: text.length,
    words: restoredWords,
    pauses,
    clauses,
    codeSpans: enrichedSpans,
    specInputs,
    specOut,
    specConds,
    examples: allExamples,
    wires,
    readerName: reader.readerName ?? 'syntacticChunker',
    latencyMs
  }
}
