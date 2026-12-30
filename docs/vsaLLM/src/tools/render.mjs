// Tool Family 4: Content Verbalization (`src/tools/render.mjs`) — vsaLLM-proposal.md §3.
// Verbalizes ONLY the solver verdict, calculation result, or `@wm.*` reference explicitly
// selected by `vsaLLM`. Never auto-picks the first conclusion, never substitutes an unrelated
// fact for an abstention, and strictly forbids `proof_graph` output.

import {humanizeQuantity, lookupUnit} from '../kb/units.mjs'
import {withIndefiniteArticle, formatSubjectWithArticle} from '../kb/lexicon.mjs'
import {PREPOSITIONS} from '../kb/grammar.mjs'

const strip = (v, p) => {
  const s = String(v ?? '')
  return s.startsWith(p) ? s.slice(p.length) : s
}
const capFirst = s => {
  const t = String(s ?? '').trim()
  return t ? t[0].toUpperCase() + t.slice(1) : ''
}

// Guard against leftover unit+preposition tokens ("km after", "leaves at") leaking into rendered winner names (Opus §3.5).
function cleanRenderedEntityName(raw) {
  const s = String(raw ?? '').trim()
  if (!s) return ''
  const toks = s.split(/\s+/).filter(Boolean)
  while (toks.length > 1 && lookupUnit(toks[0].toLowerCase()) && PREPOSITIONS.has(toks[1].toLowerCase())) {
    toks.shift()
  }
  while (toks.length > 1 && PREPOSITIONS.has(toks.at(-1).toLowerCase())) {
    toks.pop()
  }
  return toks.join(' ')
}

// Attach trailing parenthetical provenance/explanation cleanly without double periods `. (...).`
// or stacked colliding parentheticals `(...) (...)`.
export function appendCleanParenthetical(leadSentence, noteText) {
  const base = String(leadSentence ?? '').trim()
  const cleanNote = String(noteText ?? '').trim().replace(/^[.;,\s]+|[.\s]+$/g, '')
  if (!base) return cleanNote ? `${cleanNote}.` : ''
  if (!cleanNote) return /[.!?]$/.test(base) ? base : `${base}.`

  const withoutEndDot = base.replace(/\.\s*$/, '').trim()
  const trailingParen = withoutEndDot.match(/^(.*?\S)\s*\(([^()]+)\)$/)
  if (trailingParen) {
    const leadCore = trailingParen[1].trim()
    const existing = trailingParen[2].trim().replace(/\.\s*$/, '')
    if (existing.toLowerCase().includes(cleanNote.toLowerCase())) {
      return `${leadCore} (${existing}).`
    }
    return `${leadCore} (${existing}; ${cleanNote}).`
  }
  return `${withoutEndDot} (${cleanNote}).`
}

function ensureAbstentionPrefix(text) {
  const s = String(text ?? '').trim()
  if (!s) return "I don't know — I don't have enough evidence to determine that."
  if (/^I don't know\b/i.test(s)) return s
  return `I don't know — ${s}`
}

function formatUnknownRelationSentence(v, subj, obj) {
  const isVisitor = ['visitor', 'user', 'i'].includes(String(subj ?? '').trim().toLowerCase())
  const dispSubj = isVisitor ? 'you' : subj
  if (!dispSubj || !obj) {
    return `I don't know — I don't have enough evidence to determine that${dispSubj ? ` about ${dispSubj}` : ''}.`
  }
  switch (v.rel) {
    case 'is_a':
      return `I don't know — I don't have enough evidence to tell whether ${dispSubj} ${isVisitor ? 'are' : 'is'} ${withIndefiniteArticle(obj)}.`
    case 'has_prop':
      return `I don't know — I don't have enough evidence to tell whether ${dispSubj} ${isVisitor ? 'are' : 'is'} ${obj}.`
    case 'capable_of':
      return `I don't know — I don't have enough evidence to tell whether ${dispSubj} can ${obj}.`
    case 'has_part':
      return `I don't know — I don't have enough evidence to tell whether ${dispSubj} ${isVisitor ? 'have' : 'has'} ${withIndefiniteArticle(obj)}.`
    case 'at_loc':
    case 'holds_at':
      return `I don't know — I don't have enough evidence to tell whether ${subj} is in ${obj}.`
    case 'moves_to':
      return `I don't know — I don't have enough evidence to tell whether ${subj} moved to ${obj}.`
    case 'connected_to':
      return `I don't know — I don't have enough evidence to tell whether there is a path between ${subj} and ${obj}.`
    case 'more_than':
    case 'less_than':
      return v.prop
        ? `I don't know — I don't have enough evidence to tell whether ${subj} is ${v.prop} than ${obj}.`
        : `I don't know — I don't have enough evidence to compare ${subj} and ${obj}.`
    case 'before':
    case 'after':
      return `I don't know — I don't have enough evidence to tell whether ${subj} comes ${v.rel} ${obj}.`
    case 'used_for':
      return `I don't know — I don't have enough evidence to tell whether ${subj} is used for ${obj}.`
    case 'made_of':
      return `I don't know — I don't have enough evidence to tell whether ${subj} is composed of ${obj}.`
    default:
      return `I don't know — I don't have enough evidence to determine that about ${subj} and ${obj}.`
  }
}

function formatSourceTag(sources = []) {
  const list = [...new Set((sources ?? []).filter(Boolean))]
  if (!list.length) return ''
  const labels = list.map(s => {
    if (s === 'told' || s === 'session' || s.startsWith('session.')) return 'from what you told me'
    if (s === 'knowledge' || s === 'public') return 'from public records'
    if (s === 'commonsense' || s.startsWith('commonsense')) return 'from commonsense'
    return `from ${s}`
  })
  return [...new Set(labels)].join(' and ')
}

export function executeReasonRender(call, {reasonState, workingMemory, resolveWireText, turnIndex = 0}) {
  const rawFormat = String(call.args?.format ?? 'rout.answer')
  const format = strip(rawFormat, 'rout.')
  if (format === 'proof_graph') {
    return {
      status: 'rejected',
      reason: 'proof-graph-disabled-in-vsallm',
      origin: 'tool.reason-render'
    }
  }
  if (format !== 'answer' && format !== 'explain') {
    return {
      status: 'rejected',
      reason: 'invalid-render-format:' + rawFormat,
      origin: 'tool.reason-render'
    }
  }

  const rawTargetId = String(call.args?.verdict ?? '')
  const targetId = rawTargetId.startsWith('@') ? rawTargetId.slice(1) : rawTargetId
  if (!targetId || targetId === 'arg.none') {
    return {
      status: 'rejected',
      reason: 'missing-selected-result-reference',
      origin: 'tool.reason-render'
    }
  }

  const focus =
    call.args?.focus && call.args.focus !== 'arg.none' ? resolveWireText(call.args.focus) : ''

  // 1. Check selectable workingMemory items (@wm.c*, @wm.n*, @wm.f*, @wm.d*)
  if (targetId.startsWith('wm.')) {
    const conc = (workingMemory?.conclusions ?? []).find(c => c.id === targetId)
    if (conc) {
      return renderWorkingMemoryConclusion(conc, format, focus)
    }
    const nothing = (workingMemory?.nothings ?? []).find(n => n.id === targetId)
    if (nothing) {
      return {
        status: 'miss',
        count: 0,
        items: [nothing],
        selectedRef: targetId,
        sources: nothing.source ? [nothing.source] : [],
        origin: 'tool.reason-render',
        reply: ensureAbstentionPrefix(nothing.detail || `I don't have enough evidence to establish ${nothing.spanLabel || 'that'}.`)
      }
    }
    const doubt = (workingMemory?.doubts ?? []).find(d => d.id === targetId)
    if (doubt) {
      if (doubt.kind === 'two_readings') {
        const reply = format === 'explain' && doubt.explanation ? doubt.explanation : doubt.reply || `Not directly; through ${(doubt.via ?? []).join(' → ')}, yes.`
        return {
          status: 'found',
          count: 2,
          items: [doubt],
          selectedRef: targetId,
          sources: ['session'],
          origin: 'tool.reason-render',
          reply
        }
      }
      if (doubt.kind === 'multi_holder') {
        const opts = doubt.candidates ?? []
        const reply = doubt.reply || `Multiple valid records found: ${opts.join('; ')}.`
        return {
          status: 'found',
          count: opts.length,
          items: opts,
          selectedRef: targetId,
          sources: ['knowledge'],
          origin: 'tool.reason-render',
          reply
        }
      }
      if (doubt.kind === 'unused_quantity') {
        const reply = ensureAbstentionPrefix(
          doubt.reply || doubt.reason || "I don't have enough evidence to combine all of those quantities cleanly."
        )
        return {
          status: 'miss',
          count: 0,
          items: [doubt],
          selectedRef: targetId,
          sources: ['workingMemory.doubt'],
          origin: 'tool.reason-render',
          reply
        }
      }
      const opts = doubt.candidates ?? []
      const cands = opts.join(' or ')
      const reply = cands
        ? `“${doubt.spanLabel}” is ambiguous between ${cands}. Which one do you mean?`
        : doubt.reason || 'Could you clarify which one you mean?'
      return {
        status: 'ambiguous',
        count: opts.length,
        items: opts,
        selectedRef: targetId,
        openQuestion: {
          id: `q.${turnIndex}`,
          kind: 'clarification',
          text: reply,
          doubtId: doubt.id,
          options: opts,
          turn: turnIndex
        },
        talkUpdate: {askedQuestion: true, lastQuestion: reply, askedTurn: turnIndex},
        sources: ['workingMemory.doubt'],
        origin: 'tool.reason-render',
        reply
      }
    }
    const fact = (workingMemory?.facts ?? []).find(f => f.id === targetId)
    if (fact) {
      const neg = fact.polarity === 'neg' ? 'not ' : ''
      const valText =
        fact.numValue !== undefined && fact.unit
          ? humanizeQuantity(fact.numValue, fact.unit, {prose: true})
          : fact.value
      const srcPhrase = formatSourceTag([fact.origin])
      const base = `${capFirst(fact.subject)}: ${neg}${valText}.`
      const reply = format === 'explain' && srcPhrase ? appendCleanParenthetical(base, srcPhrase) : base
      return {
        status: 'found',
        count: 1,
        items: [fact],
        selectedRef: targetId,
        sources: [fact.origin || fact.source || 'session'],
        origin: 'tool.reason-render',
        reply
      }
    }
    return {
      status: 'rejected',
      reason: 'unknown-working-memory-reference:' + targetId,
      origin: 'tool.reason-render'
    }
  }

  // 2. Check solver / calculator verdict or reusable `@v*` (`value.quantity`) stored in `reasonState`
  const verdictObj = reasonState?.verdicts?.[targetId] ?? reasonState?.values?.[targetId] ?? null
  if (!verdictObj) {
    return {
      status: 'rejected',
      reason: 'unknown-verdict-reference:' + targetId,
      origin: 'tool.reason-render'
    }
  }

  return renderSolverVerdict(verdictObj, targetId, format, focus)
}

function renderWorkingMemoryConclusion(conc, format, focus) {
  const sources = conc.sources ?? []
  if (conc.verdict === 'unknown') {
    return {
      status: 'miss',
      count: 0,
      items: [conc],
      selectedRef: conc.id,
      sources,
      origin: 'tool.reason-render',
      reply: ensureAbstentionPrefix(conc.explanation || `I don't have enough evidence — the available facts do not establish that.`)
    }
  }
  if (conc.verdict === 'contradiction' || conc.verdict === 'conflict') {
    return {
      status: 'contradiction',
      count: 0,
      items: [conc],
      selectedRef: conc.id,
      sources,
      origin: 'tool.reason-render',
      reply: conc.explanation || 'The stated facts contradict each other.'
    }
  }
  if (conc.verdict === 'tie') {
    return {
      status: 'found',
      count: 1,
      items: [conc],
      selectedRef: conc.id,
      sources,
      origin: 'tool.reason-render',
      reply: conc.explanation || `It is a tie between ${conc.subject}.`
    }
  }

  if (conc.kind === 'polar-comparative' || conc.kind === 'difference') {
    const reply =
      format === 'explain'
        ? conc.explanation || conc.shortAnswer || `${capFirst(conc.answer)}.`
        : conc.shortAnswer || conc.explanation || `${capFirst(conc.answer)}.`
    return {
      status: 'found',
      count: 1,
      items: [conc],
      selectedRef: conc.id,
      sources,
      focus: focus || conc.subject || '',
      origin: 'tool.reason-render',
      reply
    }
  }

  // Comparative quantity / stay duration / counted-item conclusions
  if (conc.winner && conc.runnerUp && Number.isFinite(conc.diff)) {
    const cleanWinner = cleanRenderedEntityName(conc.winner)
    const cleanRunnerUp = cleanRenderedEntityName(conc.runnerUp)
    const diffText = conc.unit
      ? humanizeQuantity(conc.diff, conc.unit, {prose: true})
      : humanizeQuantity(conc.diff, '', {prose: true})
    const winQty =
      conc.surfaceWinnerQty ||
      (conc.unit ? humanizeQuantity(conc.winnerValue, conc.unit, {prose: true}) : String(conc.winnerValue))
    const runQty =
      conc.surfaceRunnerUpQty ||
      (conc.unit
        ? humanizeQuantity(conc.runnerUpValue, conc.runnerUpUnit || conc.unit, {prose: true})
        : String(conc.runnerUpValue))
    const reply =
      format === 'explain'
        ? conc.explanation || `${cleanWinner}. ${capFirst(winQty)} there, compared with ${runQty} in ${cleanRunnerUp}.`
        : conc.shortAnswer || `${cleanWinner}, by ${diffText}.`
    return {
      status: 'found',
      count: 1,
      items: [conc],
      selectedRef: conc.id,
      sources,
      origin: 'tool.reason-render',
      reply,
      detail: `${cleanWinner} (${winQty}) vs ${cleanRunnerUp} (${runQty})`
    }
  }

  const reply =
    format === 'explain' && conc.explanation
      ? conc.explanation
      : conc.shortAnswer || conc.explanation || `${capFirst(conc.answer)}.`

  return {
    status: 'found',
    count: 1,
    items: [conc],
    selectedRef: conc.id,
    sources,
    focus: focus || conc.subject || '',
    origin: 'tool.reason-render',
    reply
  }
}

function renderSolverVerdict(v, targetId, format, focus) {
  if (v.kind === 'calc' || v.kind === 'value') {
    const body = format === 'explain' && v.explainText ? v.explainText : v.text || String(v.amount ?? v.value ?? '')
    return {
      status: 'found',
      count: 1,
      items: [v],
      selectedRef: targetId,
      sources: v.sources ?? ['calculator'],
      ...(v.citations?.length ? {citations: v.citations} : {}),
      origin: 'tool.reason-render',
      reply: body.endsWith('.') ? body : `${body}.`
    }
  }

  const stepsText = (v.steps ?? []).map(s => s.replace(/\s*\[[^\]]+\]$/, '')).join('; ')
  const srcPhrase = formatSourceTag(v.sources)
  const subj = cleanRenderedEntityName(v.displaySubject || v.subject || '')
  const obj = cleanRenderedEntityName(v.displayObject || v.object || '')

  if (v.verdict === 'contradiction' || v.verdict === 'conflict') {
    const reply = stepsText
      ? `Those premises conflict: ${stepsText}.`
      : 'Those premises contradict each other.'
    return {
      status: 'contradiction',
      count: 0,
      items: [v],
      selectedRef: targetId,
      sources: v.sources ?? [],
      origin: 'tool.reason-render',
      reply
    }
  }

  if (v.verdict === 'unknown') {
    let reply = formatUnknownRelationSentence(v, subj, obj)
    if (v.partial && stepsText) {
      reply = `I don't know — I don't have enough evidence because the premise is not universal (${stepsText}).`
    } else if (v.knownValues?.length) {
      reply = `I don't know — I don't have enough evidence to establish ${obj} (${subj || 'that'} is associated with ${v.knownValues.join(', ')}).`
    }
    return {
      status: 'miss',
      count: 0,
      items: [v],
      selectedRef: targetId,
      sources: v.sources ?? [],
      origin: 'tool.reason-render',
      reply
    }
  }

  if (v.op === 'belief' && v.believedLocation) {
    const outer = capFirst(v.outerAgent || subj)
    const base = v.innerAgent
      ? `${outer} thinks ${capFirst(v.innerAgent)} thinks the ${obj} is in the ${v.believedLocation}.`
      : `${outer} thinks the ${obj} is in the ${v.believedLocation}.`
    const tail =
      format === 'explain' && v.falseBelief && v.worldLocation
        ? ` (In reality it was moved to the ${v.worldLocation}.)`
        : ''
    return {
      status: 'found',
      count: 1,
      items: [v],
      selectedRef: targetId,
      sources: v.sources ?? ['session'],
      origin: 'tool.reason-render',
      reply: base + tail
    }
  }

  if (v.openQuery && v.values?.length) {
    const ans = v.multiHolder && v.values.length > 1 ? v.values.join('; ') : v.values.join(', ')
    const isProperSubj = /^[A-Z]/.test(subj)
    const base =
      v.multiHolder && v.values.length > 1
        ? `Multiple valid records found${subj ? ` for ${subj}` : ''}: ${ans}.`
        : v.rel === 'at_loc' || v.op === 'temporal'
          ? isProperSubj
            ? `${subj} is in ${/^[A-Z]/.test(ans) ? ans : 'the ' + ans}.`
            : `The ${subj} is in ${/^[A-Z]/.test(ans) ? ans : 'the ' + ans}.`
          : v.rel === 'used_for'
            ? `${formatSubjectWithArticle(subj, {isProper: isProperSubj})} is used for ${ans}.`
            : v.rel === 'made_of'
              ? `${formatSubjectWithArticle(subj, {isProper: isProperSubj})} is composed of ${ans}.`
              : `${capFirst(ans)}.`
    const reply =
      format === 'explain' && stepsText
        ? appendCleanParenthetical(base, `${stepsText}${srcPhrase ? ', ' + srcPhrase : ''}`)
        : base
    return {
      status: 'found',
      count: v.values.length,
      items: v.values,
      selectedRef: targetId,
      sources: v.sources ?? [],
      focus: focus || subj,
      origin: 'tool.reason-render',
      reply
    }
  }

  if (v.twoReadings && Array.isArray(v.viaNodes) && v.viaNodes.length > 0 && v.graphMode !== 'direct_edge' && v.graphMode !== 'reachable_path') {
    const lead = v.renderedReply || `Not directly; through ${v.viaNodes.join(' → ')}, yes.`
    const reply = format === 'explain' && stepsText ? appendCleanParenthetical(lead, stepsText) : lead
    return {
      status: 'found',
      count: 2,
      items: [v],
      selectedRef: targetId,
      sources: v.sources ?? ['session'],
      focus: focus || subj,
      origin: 'tool.reason-render',
      reply
    }
  }

  const yn = v.verdict === 'yes' ? 'Yes' : 'No'
  let reply = `${yn}.`
  if (v.negatedClaimEvaluated && subj && obj) {
    const objLabel = v.rel === 'is_a' ? withIndefiniteArticle(obj) : obj
    const base =
      v.verdict === 'yes'
        ? `Yes, that is true (${subj} is not ${objLabel}).`
        : `No, that is false (${subj} is ${objLabel}).`
    reply = format === 'explain' && stepsText ? appendCleanParenthetical(base, stepsText) : base
  } else if (format === 'explain' && stepsText) {
    reply = `${yn} — ${stepsText}${srcPhrase ? ' (' + srcPhrase + ')' : ''}.`
  } else if (subj && obj) {
    if (v.rel === 'capable_of') {
      reply = v.verdict === 'yes' ? `Yes, ${subj} can ${obj}.` : `No, ${subj} cannot ${obj}.`
    } else if (v.rel === 'is_a') {
      const artObj = withIndefiniteArticle(obj)
      reply = v.verdict === 'yes' ? `Yes, ${subj} is ${artObj}.` : `No, ${subj} is not ${artObj}.`
    } else if (v.rel === 'at_loc' || v.rel === 'holds_at') {
      reply = v.verdict === 'yes' ? `Yes, ${subj} is in ${obj}.` : `No, ${subj} is not in ${obj}.`
    } else if (v.rel === 'has_prop') {
      reply = v.verdict === 'yes' ? `Yes, ${subj} is ${obj}.` : `No, ${subj} is not ${obj}.`
    } else if (v.rel === 'connected_to') {
      if (v.verdict === 'yes') {
        reply =
          Array.isArray(v.pathNodes) && v.pathNodes.length > 2
            ? `Yes, there is a path from ${subj} to ${obj} (${v.pathNodes.join(' → ')}).`
            : `Yes, ${subj} is connected to ${obj}.`
      } else if (v.graphMode === 'direct_edge') {
        reply = `No, ${subj} is not directly connected to ${obj}.`
      } else {
        reply = v.asksDistance
          ? `No, there is no path between ${subj} and ${obj} (unreachable).`
          : `No, there is no path between ${subj} and ${obj}.`
      }
    } else if (v.rel === 'kinship') {
      const roleWord = v.prop || 'related'
      reply =
        v.verdict === 'yes'
          ? `Yes, ${subj} is ${obj}'s ${roleWord}.`
          : `No, ${subj} is not ${obj}'s ${roleWord}${v.actualRelation ? ` (${subj} is ${obj}'s ${v.actualRelation})` : ''}.`
    } else if (v.rel === 'spatial') {
      const spWord = v.prop || 'there'
      reply =
        v.verdict === 'yes'
          ? `Yes, ${subj} is ${spWord} ${obj}.`
          : `No, ${subj} is not ${spWord} ${obj}${v.actualSpatial ? ` (${subj} is ${v.actualSpatial} ${obj})` : ''}.`
    } else if (v.rel === 'antonym_of') {
      reply = v.verdict === 'yes' ? `Yes, ${subj} and ${obj} are opposites.` : `No, ${subj} and ${obj} are not opposites.`
    } else if (v.rel === 'more_than' || v.rel === 'less_than') {
      const compWord = v.prop ? `${v.prop} than` : v.rel === 'less_than' ? 'less than' : 'more than'
      reply = v.verdict === 'yes' ? `Yes, ${subj} is ${compWord} ${obj}.` : `No, ${subj} is not ${compWord} ${obj}.`
    }
    if (format === 'explain' && stepsText) {
      reply = appendCleanParenthetical(reply, stepsText)
    }
  }

  return {
    status: 'found',
    count: 1,
    items: [v],
    selectedRef: targetId,
    sources: v.sources ?? [],
    focus: focus || subj,
    origin: 'tool.reason-render',
    reply
  }
}
