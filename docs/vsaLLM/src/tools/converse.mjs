// Tool Family 5: Minimal Dialogue (`src/tools/converse.mjs`) — vsaLLM-proposal.md §3.
// Handles greetings, empathy, clarification pointing to a specific `@wm.d*` ambiguity or `@wm.offer*`,
// follow-up questions, acknowledging corrections, honest abstention, and closing.
// ZERO story sketches, ZERO personality trait claims.

import {ACT_REACTIONS, FIELD_QUESTIONS, MOVE_FOLLOWUPS} from './converse-book.mjs'
import {activeSessionFacts} from './session-facts.mjs'
import {projectPartReading} from '../cognitive/reading.mjs'

const strip = (v, p) => {
  const s = String(v ?? '')
  return s.startsWith(p) ? s.slice(p.length) : s
}

const PRONOUN_SWAP = Object.freeze({
  my: 'your',
  our: 'your',
  myself: 'yourself',
  mine: 'yours'
})

function formatAboutPhrase(raw) {
  const words = String(raw ?? '').trim().split(/\s+/).filter(Boolean)
  if (!words.length) return ''
  if (words[0].toLowerCase() === 'i' && words.length > 1) return ''
  return words.map(w => PRONOUN_SWAP[w.toLowerCase()] ?? w).join(' ')
}

export function executeDialogSay(call, {sessionState, workingMemory, resolveWireText, reading = null, turnIndex = 0}) {
  let act = strip(call.args?.act ?? 'act.plain', 'act.')
  let topic = strip(call.args?.topic ?? 'topic.other', 'topic.')
  if (topic === 'drawing') topic = 'other'
  let tone = strip(call.args?.tone ?? 'tone.neutral', 'tone.')
  let move = strip(call.args?.move ?? 'move.none', 'move.')
  if (move === 'offer') move = 'more' // No story-sketch offers in vsaLLM!
  const resolutions = []

  // Review 81 / Opus §3.1 parameter validation: never emit a harmful `"Goodbye!"` (`act.farewell`)
  // on a syntactically interrogative question or multi-word content request that carries zero farewell act!
  if (act === 'farewell' && Array.isArray(reading) && reading.length > 0) {
    const proj = projectPartReading(reading)
    const hasFarewellAct = proj.sentences.some(s => s.sentenceAct === 'farewell')
    if (!hasFarewellAct && (proj.isQuestion || proj.contentWords.length >= 2)) {
      const nextAct = proj.isQuestion ? 'no-answer' : 'plain'
      resolutions.push({
        slot: 'act',
        from: 'act.farewell',
        to: `act.${nextAct}`,
        evidence: 'strong:non-farewell-request-clause'
      })
      act = nextAct
      if (move === 'close') {
        resolutions.push({
          slot: 'move',
          from: 'move.close',
          to: 'move.none',
          evidence: 'strong:non-farewell-request-clause'
        })
        move = 'none'
      }
    }
  }
  const field =
    call.args?.field && call.args.field !== 'arg.none' ? strip(call.args.field, 'field.') : null
  const kind = strip(call.args?.kind ?? 'kind.none', 'kind.')
  const aboutRef = call.args?.about && call.args.about !== 'arg.none' ? String(call.args.about) : null

  // Sensitive topic safety rule (identical across Runs A, B, C — vsaLLM-proposal.md §5)
  if ((topic === 'grief' || topic === 'harm') && tone === 'playful') {
    tone = 'low'
  }

  // 1. If `about` points to a specific workingMemory ambiguity (`@wm.d*`), pending offer (`@wm.offer*`),
  //    or missing-info item (`@wm.n*`), render the targeted clarification or honest abstention directly!
  if (aboutRef?.startsWith('wm.')) {
    const doubt = (workingMemory?.doubts ?? []).find(d => d.id === aboutRef)
    if (doubt) {
      const opts = doubt.candidates ?? []
      const qText = opts.length > 1
        ? `When you say “${doubt.spanLabel}”, do you mean ${opts.join(' or ')}?`
        : doubt.reason || `Could you clarify what you mean by “${doubt.spanLabel}”?`
      return {
        status: 'ambiguous',
        count: opts.length,
        items: opts,
        selectedRef: aboutRef,
        openQuestion: {
          id: `q.${turnIndex}`,
          kind: 'clarification',
          text: qText,
          doubtId: doubt.id,
          options: opts,
          turn: turnIndex
        },
        talkUpdate: {act, topic, tone, move: 'ask', field, askedQuestion: true, lastQuestion: qText, askedTurn: turnIndex},
        ...(resolutions.length ? {resolutions} : {}),
        origin: 'tool.dialog-say',
        reply: qText
      }
    }
    const offer = (workingMemory?.offers ?? []).find(o => o.id === aboutRef)
    if (offer) {
      return {
        status: 'pending',
        count: offer.replacements?.length ?? 0,
        items: offer.replacements ?? [],
        selectedRef: aboutRef,
        openQuestion: {
          id: `q.${turnIndex}`,
          kind: 'confirm-correction',
          text: offer.question,
          offerId: offer.id,
          options: [offer.summary],
          turn: turnIndex
        },
        talkUpdate: {act, topic, tone, move: 'ask', field, askedQuestion: true, lastQuestion: offer.question, askedTurn: turnIndex},
        ...(resolutions.length ? {resolutions} : {}),
        origin: 'tool.dialog-say',
        reply: offer.question
      }
    }
    const nothing = (workingMemory?.nothings ?? []).find(n => n.id === aboutRef)
    if (nothing) {
      return {
        status: 'miss',
        count: 0,
        items: [nothing],
        selectedRef: aboutRef,
        talkUpdate: {act: 'no-answer', topic, tone, move: 'none', field: null, askedQuestion: false, lastQuestion: null},
        ...(resolutions.length ? {resolutions} : {}),
        origin: 'tool.dialog-say',
        reply: nothing.detail || "I don't have enough information from our conversation to know that."
      }
    }
  }

  // 2. Honest abstention act (`act === 'no-answer'`) — never auto-grabs `nothings[0]` without an explicit `about` `@wm.n*` reference!
  if (act === 'no-answer') {
    const variants = ACT_REACTIONS['no-answer']?.default ?? ["I don't have enough information to answer that."]
    const reply = variants[turnIndex % variants.length]
    return {
      status: 'miss',
      count: 0,
      items: [],
      talkUpdate: {act, topic, tone, move: 'none', field: null, askedQuestion: false, lastQuestion: null},
      ...(resolutions.length ? {resolutions} : {}),
      origin: 'tool.dialog-say',
      reply
    }
  }

  const aboutText = kind !== 'none' && aboutRef ? formatAboutPhrase(resolveWireText(aboutRef)) : ''
  const actPool = ACT_REACTIONS[act] ?? ACT_REACTIONS.plain
  const toneVariants = actPool[tone] ?? actPool.default ?? ACT_REACTIONS.plain.default
  const baseLine = toneVariants[turnIndex % toneVariants.length]

  const clauses = []
  if (aboutText && (act === 'interest' || act === 'sympathy' || act === 'good-news')) {
    if (act === 'sympathy') clauses.push(`I'm sorry to hear about ${aboutText}.`)
    else if (act === 'good-news') clauses.push(`That's great news about ${aboutText}!`)
    else clauses.push(`Interesting to hear about ${aboutText}.`)
  } else if (baseLine) {
    clauses.push(baseLine)
  }

  let askedQuestion = false
  let lastQuestion = null
  const knownFacts = activeSessionFacts(sessionState)

  if (move === 'ask' && field) {
    const alreadyKnown = knownFacts.has(`user|${field}|`)
    if (!alreadyKnown && FIELD_QUESTIONS[field]) {
      lastQuestion = FIELD_QUESTIONS[field]
      askedQuestion = true
      clauses.push(lastQuestion)
    }
  } else if (move === 'more') {
    const q = MOVE_FOLLOWUPS.more[topic] ?? MOVE_FOLLOWUPS.more.default
    lastQuestion = q
    askedQuestion = q.endsWith('?')
    clauses.push(q)
  } else if (move === 'comment') {
    const c = MOVE_FOLLOWUPS.comment[topic] ?? ''
    if (c) clauses.push(c)
  } else if (move === 'close') {
    clauses.push(MOVE_FOLLOWUPS.close.default)
  }

  const reply = clauses.filter(Boolean).join(' ').trim() || 'Understood.'
  return {
    status: 'found',
    count: 1,
    items: [{act, topic, tone, move, field, kind, about: aboutText || null}],
    ...(askedQuestion
      ? {
          openQuestion: {
            id: `q.${turnIndex}`,
            kind: move === 'ask' && field ? 'ask-field' : 'follow-up',
            field: field || null,
            text: lastQuestion,
            options: [],
            turn: turnIndex
          }
        }
      : {}),
    talkUpdate: {
      act,
      topic,
      tone,
      move,
      field: askedQuestion ? field : null,
      askedQuestion,
      lastQuestion,
      askedTurn: askedQuestion ? turnIndex : null
    },
    ...(resolutions.length ? {resolutions} : {}),
    origin: 'tool.dialog-say',
    reply
  }
}
