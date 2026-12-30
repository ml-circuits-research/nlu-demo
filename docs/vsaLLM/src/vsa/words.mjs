// Standalone WordPiece lookup and word-position binding for vsaLLM.
// Strictly loads vsaLLM's own vocabulary (`vocab.json`) and quantized word table (`said`)
// from its own archive — never shared from starts162.zip or any WebMeet archive.
// Keeps workingMemory summary & selectable @wm.* wires visible to the policy while
// omitting internal syntax.* anchor wires.
import {seed} from './encoder.mjs'
import {vector} from './tensors.mjs'
import mentionTokensList from './mention-tokens.json' with {type: 'json'}

const MOST = 2048
export const MAX_WORD_PIECES = 16

export const takenOut = type => type === 'vm.evidence' || type.startsWith('syntax.')

export function spans(words, text) {
  const want = String(text ?? '').split(/\s+/u).join('')
  const out = []
  const parts = (words ?? []).flatMap((w, k) =>
    String(w ?? '')
      .split(/\s+/u)
      .filter(Boolean)
      .map(part => [part, k])
  )
  if (want) {
    for (let i = 0; i < parts.length; i++) {
      let got = ''
      for (let j = i; j < parts.length; j++) {
        got += parts[j][0]
        if (!want.startsWith(got)) break
        if (got === want) {
          out.push([parts[i][1], parts[j][1]])
          break
        }
      }
    }
  }
  return out
}

export function pieces(word, vocab) {
  const plain = String(word ?? '')
    .replace(/[\u0000\ufffd]/gu, '')
    .toLowerCase()
    .normalize('NFD')
    .replace(/\p{Mn}/gu, '')
  const out = []
  const unk = vocab.get('[UNK]') ?? 0
  for (const run of plain.match(/[\p{P}$+<=>^`|~]|[\u4e00-\u9fff]|[^\s\p{C}\p{P}$+<=>^`|~\u4e00-\u9fff]+/gu) ?? []) {
    const chars = [...run]
    const cut = []
    if (chars.length > 100) {
      out.push(unk)
      continue
    }
    for (let i = 0; i < chars.length; ) {
      let j = chars.length
      let id
      for (; j > i; j--) {
        id = vocab.get((i ? '##' : '') + chars.slice(i, j).join(''))
        if (id !== undefined) break
      }
      if (id === undefined) {
        cut.splice(0, cut.length, unk)
        break
      }
      cut.push(id)
      i = j
    }
    out.push(...cut)
  }
  return out
}

export function weightedWordPieces(text, vocab, maxPieces = MAX_WORD_PIECES) {
  const own = String(text ?? '').split(/\s+/u).filter(Boolean)
  if (!own.length) return []
  const raw = []
  for (const word of own) {
    const cut = pieces(word, vocab)
    if (!cut.length) continue
    const w = 1 / cut.length
    for (const id of cut) {
      raw.push([id, w])
      if (raw.length >= maxPieces) break
    }
    if (raw.length >= maxPieces) break
  }
  if (!raw.length) return []
  let sum = 0
  for (const [, w] of raw) sum += w
  const inv = sum > 0 ? 1 / sum : 0
  return raw.map(([id, w]) => [id, Math.fround(w * inv)])
}

export function createWordReader({files, math, manifest}) {
  if (manifest.said?.shared || manifest.said?.from) {
    throw Error('vsaLLM independence violation: external shared word tables are forbidden')
  }
  const {width} = math
  const {pieces: count, width: wide} = manifest.said ?? {}
  const body = files.get('said')
  const rawVocab = files.get('vocab.json')
  const vocab = new Map((rawVocab ?? []).map((piece, i) => [piece, i]))
  if (wide !== width || vocab.size !== count || body?.byteLength !== count * (4 + width)) {
    throw Error('Mismatched vsaLLM word table dimensions')
  }
  const scales = new Float32Array(body, 0, count)
  const values = new Int8Array(body, 4 * count, count * width)
  const known = new Map()

  function meaning(text) {
    let sum = known.get(text)
    if (sum) return sum
    sum = vector(width)
    const pairs = weightedWordPieces(text, vocab, MAX_WORD_PIECES)
    for (const [id, weight] of pairs) {
      const share = scales[id] * weight
      for (let k = 0; k < width; k++) sum[k] += values[id * width + k] * share
    }
    if (known.size > 8192) known.clear()
    known.set(text, sum)
    return sum
  }

  const position = seed('rposition')
  const before = [seed('rpause'), seed('vbefore')]
  const after = [seed('rpause'), seed('vafter')]
  const mentionTokens = mentionTokensList.filter(t => vocab.has(t))

  return rep => {
    const first = rep.handles.length - rep.features.length
    const at = new Map(rep.handles.map((h, i) => [h, i - first]))
    const gone = new Set()
    const held = new Map()
    const msg = rep.message ?? {}
    const {wires = [], words: said = [], pauses = [], quotedWords, quoted} = msg

    for (const {id, type, slots} of wires) {
      const cell = at.get(id)
      if (!(cell >= 0)) continue
      if (takenOut(type)) {
        gone.add(cell)
        continue
      }
      if (type === 'vm.value') {
        const text = String(slots.find(([key]) => key === 'text')?.[2] ?? '')
        const isRegister = slots.some(([key]) => key === 'register')
        const places = []
        const found = isRegister ? [] : spans(said, text)
        for (const [from, to] of found) {
          for (let k = from; k <= to; k++) places.push([position, seed('vPLACE ' + Math.min(k, MOST - 1))])
          if (pauses[from]) places.push(before)
          if (pauses[to + 1] ?? true) places.push(after)
        }
        const allQuoted =
          Array.isArray(quoted) &&
          quoted.length === said.length &&
          found.length > 0 &&
          found.every(([from, to]) => {
            for (let k = from; k <= to; k++) if (!quoted[k]) return false
            return true
          })
        const isMention = Boolean(quotedWords?.has(text)) && (Array.isArray(quoted) && quoted.length === said.length ? allQuoted : true)
        const semanticText =
          isMention && mentionTokens.length ? mentionTokens[seed(text.toLowerCase()) % mentionTokens.length] : text
        held.set(cell, {places, meaning: meaning(semanticText)})
      } else if (type.startsWith('wm.')) {
        // Semantic meaning vector for selectable workingMemory wires (@wm.c*, @wm.f*, @wm.d*, @wm.n*, @wm.offer*)
        const label =
          slots.find(([k]) => k === 'summary' || k === 'answer' || k === 'spanLabel' || k === 'subject')?.[2] ?? ''
        if (label) held.set(cell, {places: [], meaning: meaning(String(label))})
      }
    }
    return {gone, held, vocabSize: vocab.size}
  }
}
