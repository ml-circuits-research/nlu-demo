// `sessionState` & `history` schemas, canonical unified `toldFacts` store, and state-wire encoder for vsaLLM.
// ZERO drawing scene, ZERO personality profile scores, ZERO story sketches, ZERO dual mutable stores.

import {wire, str, atom, ref, handle} from '../vsa/wires.mjs'
import {emptyReasonState, ensureReasonState} from '../tools/reasoning.mjs'
import {activeSessionFacts, factSlotKey} from '../tools/session-facts.mjs'
import {KNOWLEDGE_FIELDS, KNOWLEDGE_SOURCES} from '../tools/menu.mjs'
import {FIRST_PERSON} from '../kb/grammar.mjs'
import {PERSONAL_ATTRIBUTE_NOUNS, canonicalizeSpatialEntity, lookupSpatialRelation} from '../kb/lexicon.mjs'

export function createEmptySessionState() {
  return {
    turnIndex: 0,
    nextOfferSeq: 1,
    nextFactSeq: 1,
    toldFacts: [],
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

function inferPremiseKindAndOwner(p) {
  const rawSubj = String(p?.rawSubject || p?.subject || '').trim()
  const lowSubj = rawSubj.toLowerCase()
  if (
    (Array.isArray(p?.antecedents) && p.antecedents.length > 0) ||
    /^(?:all|every|each|any|no)\s+/i.test(rawSubj)
  ) {
    return {kind: 'rule', owner: 'world', isVisitorSelf: false}
  }
  const strippedPoss = rawSubj.replace(/^(?:my|our)\s+/i, '').trim()
  const strippedLow = strippedPoss.toLowerCase()
  const hadFirstPoss = strippedPoss.length < rawSubj.length
  const isSelf =
    FIRST_PERSON.has(lowSubj) ||
    lowSubj === 'visitor' ||
    lowSubj === 'user' ||
    (hadFirstPoss &&
      Boolean(strippedLow) &&
      (Object.hasOwn(PERSONAL_ATTRIBUTE_NOUNS, strippedLow) || /^(?:favourite|favorite)\b/.test(strippedLow)))
  if (isSelf) {
    return {kind: 'personal', owner: 'user', isVisitorSelf: true}
  }
  if (hadFirstPoss && strippedPoss) {
    return {kind: 'personal', owner: strippedPoss, isVisitorSelf: false}
  }
  return {kind: 'story', owner: rawSubj || 'world', isVisitorSelf: false}
}

export function factRecordToToldFact(f, factSeq, originTool = 'tool.session-remember') {
  const isUserSelf = (f.subject || 'user') === 'user' && !f.role
  const isPersonal =
    !f.isRemarkStory &&
    (isUserSelf || f.subject === 'assistant' || f.role === 'booking' || (f.subject || 'user') === 'user')
  const owner = f.role ? f.role : f.subject === 'assistant' ? 'assistant' : 'user'
  const id = f.toldFactId || `tf.${factSeq}`
  const subj = f.role || (f.subject === 'assistant' ? 'assistant' : 'visitor')
  const obj = String(f.value ?? '')
  const turn = Number(f.turnIndex ?? f.turn ?? 0)
  return {
    id,
    legacyId: f.id,
    kind: isPersonal ? 'personal' : 'story',
    owner,
    author: f.author || 'visitor',
    isVisitorSelf: isUserSelf && isPersonal,
    subject: subj,
    subjectParty: f.subject || 'user',
    rel: f.field || '',
    args: [subj, obj],
    direction: '',
    object: obj,
    unit: f.unit || '',
    polarity: 1,
    turn,
    turnIndex: turn,
    factSeq,
    active: !f.retracted,
    supersededBy: f.supersededBy ?? null,
    originTool,
    factRecord: {
      ...f,
      toldFactId: id,
      turn,
      turnIndex: turn,
      factSeq
    }
  }
}

export function extractPremiseDirectionAndArgs(p) {
  if (p?.binaryRel) {
    return {
      args: [
        String(p.binarySubj || p.rawSubject || p.subject || '').trim(),
        String(p.binaryObj || p.rawObject || p.object || '').trim()
      ],
      direction: ''
    }
  }
  const rawSubj = String(p?.rawSubject || p?.subject || '').trim()
  const rawObj = String(p?.rawObject || p?.object || '').trim()
  const rawProp = String(p?.prop || '').trim()
  const spFromProp = rawProp ? lookupSpatialRelation(rawProp) : null
  if (spFromProp) {
    return {
      args: [canonicalizeSpatialEntity(rawSubj) || rawSubj, canonicalizeSpatialEntity(rawObj) || rawObj],
      direction: spFromProp.canonical
    }
  }
  return {
    args: [rawSubj, rawObj],
    direction: rawProp ? rawProp.toLowerCase() : ''
  }
}

export function premiseRecordToToldFact(p, factSeq, originTool = 'tool.reason-assert') {
  const {kind, owner, isVisitorSelf} = inferPremiseKindAndOwner(p)
  const id = p.toldFactId || `tf.${factSeq}`
  const {args, direction} = extractPremiseDirectionAndArgs(p)
  const turn = Number(p.turnIndex ?? p.turn ?? 0)
  const author = p.author || p.scope?.agent || 'visitor'
  return {
    id,
    legacyId: p.id,
    kind,
    owner,
    author,
    isVisitorSelf,
    subject: String(p.binarySubj || p.rawSubject || p.subject || ''),
    rel: String(p.binaryRel || p.rel || ''),
    args,
    direction,
    object: String(p.binaryObj || p.rawObject || p.object || ''),
    unit: '',
    polarity: Number(p.polarity ?? 1) < 0 ? -1 : 1,
    turn,
    turnIndex: turn,
    factSeq,
    active: !p.retracted,
    fluentSuperseded: Boolean(p.superseded && !p.retracted),
    supersededBy: p.supersededBy ?? null,
    originTool,
    premiseRecord: {
      ...p,
      toldFactId: id,
      args,
      direction,
      author,
      turn,
      turnIndex: turn,
      factSeq
    }
  }
}

// Read the single canonical `toldFacts` store (also adapting ad-hoc `{facts, reasonState}` unit-test fixtures seamlessly).
export function readUnifiedToldFacts(sessionState) {
  if (!sessionState) return []
  const base = Array.isArray(sessionState.toldFacts) ? [...sessionState.toldFacts] : []
  const seenFactLegacy = new Set(base.filter(x => x.factRecord).map(x => x.legacyId || x.factRecord?.id))
  const seenPremLegacy = new Set(base.filter(x => x.premiseRecord).map(x => x.legacyId || x.premiseRecord?.id))
  let seq = base.reduce((m, x) => Math.max(m, Number(x.factSeq ?? 0)), 0) + 1

  for (const f of sessionState.facts ?? []) {
    if (!f || seenFactLegacy.has(f.id)) continue
    seenFactLegacy.add(f.id)
    base.push(factRecordToToldFact(f, Number(f.factSeq ?? seq++), f.originTool || 'tool.session-remember'))
  }
  for (const p of sessionState.reasonState?.premises ?? []) {
    if (!p || seenPremLegacy.has(p.id)) continue
    seenPremLegacy.add(p.id)
    base.push(premiseRecordToToldFact(p, Number(p.factSeq ?? seq++), p.originTool || 'tool.reason-assert'))
  }
  return base
}

export function projectFactsFromToldFacts(toldFacts) {
  const out = []
  for (const tf of toldFacts ?? []) {
    if (!tf?.factRecord) continue
    out.push({
      ...tf.factRecord,
      toldFactId: tf.id,
      turnIndex: tf.turnIndex,
      factSeq: tf.factSeq,
      retracted: tf.active === false,
      ...(tf.supersededBy ? {supersededBy: tf.supersededBy} : {})
    })
  }
  return out
}

export function projectPremisesFromToldFacts(toldFacts) {
  const out = []
  for (const tf of toldFacts ?? []) {
    if (!tf?.premiseRecord || tf.active === false) continue
    out.push({
      ...tf.premiseRecord,
      toldFactId: tf.id,
      turn: tf.turn ?? tf.turnIndex,
      turnIndex: tf.turnIndex,
      factSeq: tf.factSeq,
      retracted: false,
      superseded: Boolean(tf.fluentSuperseded)
    })
  }
  return out
}

export function activeDeclaredEntities(sessionState, extraEntities = []) {
  const out = []
  const add = raw => {
    const s = String(raw ?? '').trim()
    if (s && !out.some(x => x.toLowerCase() === s.toLowerCase())) out.push(s)
  }
  for (const tf of readUnifiedToldFacts(sessionState)) {
    if (tf.active === false || tf.kind !== 'entities') continue
    for (const e of tf.declaredEntities ?? []) add(e)
  }
  for (const e of extraEntities ?? []) add(e)
  return out
}

export function activeCompleteDeclaredNetwork(sessionState, inlineComplete = false) {
  if (inlineComplete) return true
  for (const tf of readUnifiedToldFacts(sessionState)) {
    if (tf.active === false || tf.kind !== 'entities') continue
    if (tf.isCompleteDeclaration) return true
  }
  return false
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
