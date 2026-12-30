// `sessionState` & `history` schemas and state-wire encoder for vsaLLM (cognitive-architecture.md §1 & §3).
// ZERO drawing scene, ZERO personality profile scores, ZERO story sketches.

import {wire, str, atom, ref, handle} from '../vsa/wires.mjs'
import {emptyReasonState, ensureReasonState} from '../tools/reasoning.mjs'
import {activeSessionFacts, factSlotKey} from '../tools/session-facts.mjs'
import {KNOWLEDGE_FIELDS, KNOWLEDGE_SOURCES} from '../tools/menu.mjs'

export function createEmptySessionState() {
  return {
    turnIndex: 0,
    nextOfferSeq: 1,
    facts: [],
    openQuestion: null,
    pendingOffer: null,
    pendingOffers: [],
    knowledgeFocus: null,
    reasonState: emptyReasonState(),
    talk: {
      topic: null,
      lastAct: null,
      lastMove: null,
      lastField: null,
      lastQuestion: null,
      askedQuestion: false,
      askedTurn: null
    }
  }
}

export function createEmptyHistory() {
  return []
}

// Encode current `sessionState` and active open question / focus from `history` into typed state wires.
export function buildSessionStateWires(sessionState, history, labels) {
  const factsMap = activeSessionFacts(sessionState)
  const wires = []

  // 1. User primary facts & unknown field slots
  for (const f of labels.field) {
    const direct = factsMap.get(factSlotKey('user', f, ''))
    if (direct) {
      wires.push(
        wire(
          'talk.fact.' + f,
          'talk.fact',
          ref('subject', 'party.user'),
          ref('field', 'field.' + f),
          atom('status', 'known'),
          str('value', direct.value),
          ...(direct.unit ? [str('unit', direct.unit)] : [])
        )
      )
    } else {
      wires.push(
        wire(
          'talk.fact.' + f,
          'talk.fact',
          ref('subject', 'party.user'),
          ref('field', 'field.' + f),
          atom('status', 'unknown')
        )
      )
    }
  }

  // 2. Role-scoped session facts sorted canonically by slot handle so stateWires is invariant to turn order!
  const roleEntries = []
  for (const entry of factsMap.values()) {
    if (!entry.role && entry.subject === 'user') continue
    if (!labels.field.includes(entry.field)) continue
    const safeId = `talk.role.${entry.subject}.${entry.field}.${handle(entry.role || 'self')}`
    roleEntries.push({entry, safeId})
  }
  roleEntries.sort((a, b) => (a.safeId < b.safeId ? -1 : a.safeId > b.safeId ? 1 : 0))

  const roleValuesSeen = new Set()
  const canonicalRoles = []
  for (const {entry, safeId} of roleEntries) {
    const subjRef = entry.subject === 'assistant' ? 'party.assistant' : 'party.user'
    wires.push(
      wire(
        safeId,
        'talk.fact',
        ref('subject', subjRef),
        ref('field', 'field.' + entry.field),
        atom('status', 'known'),
        ...(entry.role ? [str('role', entry.role)] : []),
        str('value', entry.value),
        ...(entry.unit ? [str('unit', entry.unit)] : [])
      )
    )
    if (entry.role && !roleValuesSeen.has(entry.role.toLowerCase())) {
      roleValuesSeen.add(entry.role.toLowerCase())
      canonicalRoles.push(entry.role)
    }
  }

  // 3. Dialogue & open-question context wire (`talk.context`)
  const t = sessionState?.talk ?? {}
  const openQ = sessionState?.openQuestion ?? null
  const hasOffers =
    Boolean(sessionState?.pendingOffer) ||
    (Array.isArray(sessionState?.pendingOffers) && sessionState.pendingOffers.length > 0)
  const hasQuestion = Boolean(openQ || t.askedQuestion)
  const askedField = openQ?.field ?? (hasQuestion ? t.lastField : null)
  const rs = ensureReasonState(sessionState?.reasonState)
  const activePremises = rs.premises.filter(p => p && !p.retracted)
  const premiseCount = Math.min(Math.max(0, activePremises.length), 12)
  const kf = sessionState?.knowledgeFocus ?? null
  const assistantNamed = factsMap.has(factSlotKey('assistant', 'name', ''))

  const slots = [
    atom('askedQuestion', hasQuestion ? 'yes' : 'no'),
    atom('hasOpenOffer', hasOffers ? 'yes' : 'no'),
    atom('premiseCount', String(premiseCount)),
    atom('hasKnowledgeFocus', kf?.term ? 'yes' : 'no'),
    ...(assistantNamed ? [atom('assistantNamed', 'yes')] : [])
  ]
  if (t.topic && labels.topic.includes(t.topic)) slots.push(ref('topic', 'topic.' + t.topic))
  if (t.lastAct && labels.act.includes(t.lastAct)) slots.push(ref('lastAct', 'act.' + t.lastAct))
  if (t.lastMove && labels.move.includes(t.lastMove)) slots.push(ref('lastMove', 'move.' + t.lastMove))
  if (askedField && labels.field.includes(askedField)) slots.push(ref('askedField', 'field.' + askedField))
  if (kf?.field && KNOWLEDGE_FIELDS.includes(kf.field)) slots.push(ref('lastKbField', kf.field))
  if (kf?.source && KNOWLEDGE_SOURCES.includes(kf.source)) slots.push(ref('lastKbSource', kf.source))
  wires.push(wire('talk.context', 'talk.state', ...slots))

  // 4. Callable conversational register `vm.value` pointers from sessionState & history
  const registerSeen = new Set()
  const pushRegister = (id, text) => {
    const clean = String(text ?? '').trim()
    if (!clean) return
    const k = clean.toLowerCase()
    if (registerSeen.has(k)) return
    registerSeen.add(k)
    wires.push(
      wire(id, 'vm.value', str('text', clean), ref('source', 'talk.context'), str('register', 'talk.register'))
    )
  }

  if (kf?.term) pushRegister('register.kf.term', kf.term)
  if (rs.lastSubject) pushRegister('register.reason.subject', rs.lastSubject)
  for (let i = activePremises.length - 1, c = 0; i >= 0 && c < 2; i--) {
    const ps = activePremises[i]?.rawSubject ?? activePremises[i]?.subject
    if (ps) {
      pushRegister('register.reason.prev' + c, ps)
      c++
    }
  }
  let roleIdx = 0
  for (const orig of canonicalRoles) {
    if (roleIdx >= 4) break
    pushRegister('register.role.' + roleIdx++, orig)
  }
  if (openQ?.text) {
    pushRegister('register.open.question', openQ.text)
  }

  return wires
}
