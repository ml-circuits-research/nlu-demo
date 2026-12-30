// Tool Family 4: Content Verbalization (`src/tools/render.mjs`) — vsaLLM-proposal.md §3.
// Verbalizes ONLY the solver verdict, calculation result, or `@wm.*` reference explicitly
// selected by `vsaLLM`. Never auto-picks the first conclusion, never substitutes an unrelated
// fact for an abstention, and strictly forbids `proof_graph` output.

import {humanizeQuantity} from '../kb/units.mjs'

const strip = (v, p) => {
  const s = String(v ?? '')
  return s.startsWith(p) ? s.slice(p.length) : s
}
const capFirst = s => {
  const t = String(s ?? '').trim()
  return t ? t[0].toUpperCase() + t.slice(1) : ''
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

  const targetId = String(call.args?.verdict ?? '')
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
        reply: nothing.detail || `I don't have enough evidence to establish ${nothing.spanLabel || 'that'}.`
      }
    }
    const doubt = (workingMemory?.doubts ?? []).find(d => d.id === targetId)
    if (doubt) {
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
      const reply = format === 'explain' && srcPhrase ? `${base.slice(0, -1)} (${srcPhrase}).` : base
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

  // 2. Check solver / calculator verdict stored in `reasonState.verdicts`
  const verdictObj = reasonState?.verdicts?.[targetId] ?? null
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
      reply: conc.explanation || `I don't know — the available facts do not establish that.`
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
        ? conc.explanation || `${conc.winner}. ${capFirst(winQty)} there, compared with ${runQty} in ${conc.runnerUp}.`
        : conc.shortAnswer || `${conc.winner}, by ${diffText}.`
    return {
      status: 'found',
      count: 1,
      items: [conc],
      selectedRef: conc.id,
      sources,
      origin: 'tool.reason-render',
      reply,
      detail: `${conc.winner} (${winQty}) vs ${conc.runnerUp} (${runQty})`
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
  if (v.kind === 'calc') {
    return {
      status: 'found',
      count: 1,
      items: [v],
      selectedRef: targetId,
      sources: v.sources ?? ['calculator'],
      origin: 'tool.reason-render',
      reply: v.text.endsWith('.') ? v.text : `${v.text}.`
    }
  }

  const stepsText = (v.steps ?? []).map(s => s.replace(/\s*\[[^\]]+\]$/, '')).join('; ')
  const srcPhrase = formatSourceTag(v.sources)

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
    let reply = `I don't have enough evidence to tell whether ${v.subject || 'that'} ${v.rel?.replaceAll('_', ' ') || 'is'} ${v.object || ''}.`.replace(/\s+\./, '.')
    if (v.partial && stepsText) {
      reply = `I can't be sure — the premise is not universal (${stepsText}).`
    } else if (v.knownValues?.length) {
      reply = `I know ${v.subject} is associated with ${v.knownValues.join(', ')}, which doesn't establish ${v.object}.`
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
    const base = `${capFirst(v.subject)} thinks the ${v.object} is in the ${v.believedLocation}.`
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
    const ans = v.values.join(', ')
    const base =
      v.rel === 'at_loc' || v.op === 'temporal'
        ? `The ${v.subject} is in the ${ans}.`
        : v.rel === 'used_for'
          ? `${capFirst(v.subject)} is used for ${ans}.`
          : v.rel === 'made_of'
            ? `${capFirst(v.subject)} is made of ${ans}.`
            : `${capFirst(ans)}.`
    const reply =
      format === 'explain' && stepsText
        ? `${base} (${stepsText}${srcPhrase ? ', ' + srcPhrase : ''}.)`
        : base
    return {
      status: 'found',
      count: v.values.length,
      items: v.values,
      selectedRef: targetId,
      sources: v.sources ?? [],
      focus: focus || v.subject,
      origin: 'tool.reason-render',
      reply
    }
  }

  const yn = v.verdict === 'yes' ? 'Yes' : 'No'
  let reply = `${yn}.`
  if (format === 'explain' && stepsText) {
    reply = `${yn} — ${stepsText}${srcPhrase ? ' (' + srcPhrase + ')' : ''}.`
  } else if (v.subject && v.object) {
    if (v.rel === 'capable_of') {
      reply = v.verdict === 'yes' ? `Yes, ${v.subject} can ${v.object}.` : `No, ${v.subject} cannot ${v.object}.`
    } else if (v.rel === 'is_a') {
      reply = v.verdict === 'yes' ? `Yes, ${v.subject} is a ${v.object}.` : `No, ${v.subject} is not a ${v.object}.`
    } else if (v.rel === 'at_loc') {
      reply = v.verdict === 'yes' ? `Yes, ${v.subject} is in ${v.object}.` : `No, ${v.subject} is not in ${v.object}.`
    } else if (v.rel === 'has_prop') {
      reply = v.verdict === 'yes' ? `Yes, ${v.subject} is ${v.object}.` : `No, ${v.subject} is not ${v.object}.`
    }
    if (format === 'explain' && stepsText) {
      reply = `${reply.slice(0, -1)} (${stepsText}).`
    }
  }

  return {
    status: 'found',
    count: 1,
    items: [v],
    selectedRef: targetId,
    sources: v.sources ?? [],
    focus: focus || v.subject,
    origin: 'tool.reason-render',
    reply
  }
}
