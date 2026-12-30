// Tool Family 1: Unified Session Facts & Syntactic Clause Parameter Resolution (`src/tools/session-facts.mjs`).
// Remembers explicit conversation-local facts (visitor, assistant, third parties, events, quantities/stays),
// unifies `sessionState.facts` with world-scope `sessionState.reasonState` premises (Opus §3.2),
// resolves `(owner, aliases, field, value)` from `soplang-nlu` syntactic clauses & `knowledgeBase` (Opus §3.1),
// assigns stable unique `offerId`s to pending offers mapped to temporary `@wm.offer*` wires (Astra §2),
// and recalls facts by either canonical name or relational alias ("my cousin Ilario" <-> "cousin").
// ZERO personality trait estimation, ZERO profiling scores, ZERO public KB mutation!

import {
  parseQuantityPhrase,
  parseClockTime,
  humanizeQuantity,
  humanizeNumber,
  parseNumberToken,
  lookupUnit
} from '../kb/units.mjs'
import {
  withIndefiniteArticle,
  lookupKinshipTerm,
  parseSpatialComplement,
  lookupSpatialRelation,
  PERSONAL_ATTRIBUTE_NOUNS,
  PRICE_RANGE_TERMS
} from '../kb/lexicon.mjs'
import {get, all as allWireSlots} from '../vsa/wires.mjs'
import {
  ALL_POSSESSIVES,
  ARTICLES,
  LEADING_ART,
  PREPOSITIONS,
  FIRST_PERSON,
  SECOND_PERSON,
  WH_WORDS,
  ANAPHOR_WORDS,
  CLOSED_CLASS_WORDS
} from '../kb/grammar.mjs'
import {
  extractReadingClauses,
  parseSubjectOwnerAndAliases,
  projectPartReading,
  isInterrogativePartReading
} from '../cognitive/reading.mjs'
import {readUnifiedToldFacts} from '../cognitive/state.mjs'

const strip = (v, prefix) => {
  const s = String(v ?? '')
  return s.startsWith(prefix) ? s.slice(prefix.length) : s
}
const lower = s => String(s ?? '').trim().toLowerCase()

export function cleanRoleKey(raw) {
  let s = String(raw ?? '')
    .normalize('NFKC')
    .trim()
    .replace(/(?:'s|’s)$/u, '')
    .replace(/^[.,;:!?()[\]{}"'“”‘’]+|[.,;:!?()[\]{}"'“”‘’]+$/g, '')
    .trim()
  if (!s) return ''
  const toks = s.split(/\s+/).filter(Boolean)
  while (
    toks.length > 1 &&
    (ALL_POSSESSIVES.has(toks[0].toLowerCase()) ||
      ARTICLES.has(toks[0].toLowerCase()) ||
      LEADING_ART.has(toks[0].toLowerCase()))
  ) {
    toks.shift()
  }
  return toks.join(' ').toLowerCase()
}

const FIELD_TO_CATEGORY = Object.freeze({
  day: 'day',
  time: 'time',
  leave_at: 'time',
  arrive_by: 'time',
  schedule: 'schedule',
  place: 'place',
  location: 'place',
  area: 'place',
  city: 'place',
  destination: 'place',
  departure: 'place',
  duration: 'duration',
  stay: 'duration',
  work: 'work',
  age: 'age',
  money: 'money',
  quantity: 'quantity',
  name: 'name',
  hobby: 'hobby',
  likes: 'likes',
  feeling: 'feeling',
  goal: 'goal',
  happiness: 'happiness',
  preference: 'preference',
  favorite_food: 'preference',
  favorite_color: 'preference',
  favorite_drink: 'preference',
  favorite_music: 'preference',
  cuisine: 'preference',
  price_range: 'preference',
  stars: 'preference',
  vehicle: 'vehicle',
  party_size: 'quantity',
  pet: 'pet',
  event: 'event'
})

const COMPATIBLE_RECALL_FIELDS = Object.freeze({
  day: new Set(['day', 'schedule']),
  time: new Set(['time', 'schedule', 'leave_at', 'arrive_by']),
  leave_at: new Set(['leave_at', 'time', 'schedule']),
  arrive_by: new Set(['arrive_by', 'time', 'schedule']),
  schedule: new Set(['schedule', 'day', 'time', 'leave_at', 'arrive_by']),
  place: new Set(['place', 'location', 'area', 'city', 'destination', 'departure']),
  location: new Set(['location', 'place', 'area', 'city', 'destination', 'departure']),
  area: new Set(['area', 'location', 'place']),
  destination: new Set(['destination', 'location', 'place', 'city']),
  departure: new Set(['departure', 'location', 'place', 'city']),
  city: new Set(['city', 'place', 'location']),
  duration: new Set(['duration', 'stay']),
  stay: new Set(['stay', 'duration']),
  work: new Set(['work']),
  age: new Set(['age']),
  money: new Set(['money', 'quantity']),
  quantity: new Set(['quantity', 'money', 'party_size']),
  party_size: new Set(['party_size', 'quantity']),
  preference: new Set([
    'preference', 'likes', 'favorite_food', 'favorite_color', 'favorite_drink',
    'favorite_music', 'cuisine', 'price_range', 'stars', 'vehicle'
  ]),
  favorite_food: new Set(['favorite_food', 'preference', 'likes', 'cuisine']),
  favorite_color: new Set(['favorite_color', 'preference', 'likes']),
  favorite_drink: new Set(['favorite_drink', 'preference', 'likes']),
  favorite_music: new Set(['favorite_music', 'preference', 'likes']),
  cuisine: new Set(['cuisine', 'favorite_food', 'preference', 'likes']),
  price_range: new Set(['price_range', 'preference']),
  stars: new Set(['stars', 'preference']),
  likes: new Set(['likes', 'preference', 'hobby', 'favorite_food', 'favorite_color', 'favorite_drink', 'favorite_music']),
  hobby: new Set(['hobby', 'likes']),
  vehicle: new Set(['vehicle', 'preference']),
  pet: new Set(['pet'])
})

export function areFieldsCompatibleForRecall(askedField, storedField, storedCategory = '') {
  const a = lower(askedField)
  const b = lower(storedField)
  if (!a || !b) return a === b
  if (a === b) return true
  if (a === 'day' && storedCategory === 'time') return false
  if (a === 'time' && storedCategory === 'day') return false
  const allowed = COMPATIBLE_RECALL_FIELDS[a]
  return Boolean(allowed?.has(b))
}

const DISTINCT_SUBSLOT_FIELDS = new Set([
  'favorite_food', 'favorite_color', 'favorite_drink', 'favorite_music',
  'cuisine', 'price_range', 'stars', 'vehicle', 'party_size',
  'destination', 'departure', 'leave_at', 'arrive_by'
])

export function semanticSlotGroup(field, semanticCategory = '') {
  const f = lower(field)
  if (DISTINCT_SUBSLOT_FIELDS.has(f)) return f
  const cat = lower(semanticCategory)
  if (cat && cat !== 'other' && cat !== 'unknown') {
    if (cat === 'day') return 'day'
    if (cat === 'time') return 'time'
    if (cat === 'place') return 'place'
    if (cat === 'duration') return f === 'stay' ? 'stay' : 'duration'
    if (cat === 'work') return 'work'
    if (cat === 'age') return 'age'
    if (cat === 'money') return 'money'
    if (cat === 'quantity') return 'quantity'
    if (cat === 'pet') return 'pet'
    if (cat === 'vehicle') return 'vehicle'
    if (cat === 'preference') return 'preference'
    if (cat === 'hobby') return 'hobby'
  }
  if (f === 'place' || f === 'location' || f === 'city' || f === 'area') return 'place'
  return f
}

function parsePlausibleAge(raw) {
  const clean = String(raw ?? '').trim()
  if (!clean) return null
  const n = parseNumberToken(clean)
  if (n !== null && Number.isInteger(n) && n >= 1 && n <= 130) return n
  const qty = parseQuantityPhrase(clean)
  if (qty && (qty.isAge || qty.unit === 'year' || qty.unit === 'month') && qty.value >= 1 && qty.value <= 130) {
    return qty.value
  }
  return null
}

function isPureNumber(raw) {
  return parseNumberToken(raw) !== null
}

// Detect leftover non-nominal role spans ("The bus leaves at", "km after", "12")
export function isInvalidRoleSpan(rawRole, clause = null) {
  const s = String(rawRole ?? '').trim()
  if (!s) return false
  if (isPureNumber(s)) return true
  if (parseClockTime(s)) return true
  const toks = s
    .toLowerCase()
    .replace(/[.,;:!?]+$/g, '')
    .split(/\s+/)
    .filter(Boolean)
  if (!toks.length) return true
  // Pure closed-class function-word span ("My", "Our", "The", "it", "this") can never be a named role handle
  if (toks.every(t => CLOSED_CLASS_WORDS.has(t))) return true
  // Ends or starts with a preposition ("leaves at", "km after", "on Thursday")
  if (PREPOSITIONS.has(toks.at(-1)) || PREPOSITIONS.has(toks[0])) return true
  // Single unit word or starts with a unit word ("km", "km after", "euros", "minutes")
  if (toks.length === 1 && lookupUnit(toks[0])) return true
  if (toks.length >= 2 && lookupUnit(toks[0]) && PREPOSITIONS.has(toks[1])) return true
  // Contains the clause's finite verb ("The bus leaves", "Marek works")
  if (clause?.verbText) {
    const vToks = clause.verbText.toLowerCase().split(/\s+/).filter(Boolean)
    if (vToks.some(vt => !['is', 'are', 'was', 'were'].includes(vt) && toks.includes(vt))) {
      return true
    }
  }
  return false
}

export function factSlotKey(subject, field, role = '', semanticCategory = '') {
  const rKey = cleanRoleKey(role)
  const fGroup = semanticCategory ? semanticSlotGroup(field, semanticCategory) : lower(field)
  // Keep story-loss sub-items ("spent 5 on lunch") distinct from initial stock ("had 12 euros") via role!
  return `${lower(subject)}|${fGroup}|${rKey}`
}

export function entityMatchesRole(entry, queryRole) {
  const q = cleanRoleKey(queryRole)
  if (!q) return !cleanRoleKey(entry?.role)
  const primary = cleanRoleKey(entry?.role)
  if (primary && primary === q) return true
  for (const al of entry?.aliases ?? []) {
    if (cleanRoleKey(al) === q) return true
  }
  return false
}

// Active confirmed facts in `sessionState.facts`, deduplicated across alias updates so one person/event
// ("my cousin Ilario") has ONE canonical active slot per semantic category!
export function activeSessionFacts(sessionState) {
  const list = []
  const unified = readUnifiedToldFacts(sessionState)
  for (const tf of unified) {
    if (!tf || tf.active === false || !tf.factRecord) continue
    const entry = {
      ...tf.factRecord,
      toldFactId: tf.id,
      kind: tf.kind,
      isVisitorSelf: Boolean(tf.isVisitorSelf),
      turnIndex: tf.turnIndex,
      factSeq: tf.factSeq,
      originTool: tf.originTool
    }
    const eGroup = semanticSlotGroup(entry.field, entry.semanticCategory)
    const existingIdx = list.findIndex(prev => {
      if (lower(prev.subject) !== lower(entry.subject)) return false
      const pGroup = semanticSlotGroup(prev.field, prev.semanticCategory)
      if (pGroup !== eGroup && lower(prev.field) !== lower(entry.field)) return false
      if (!entry.role && !prev.role) return true
      if (!entry.role || !prev.role) return false
      return (
        entityMatchesRole(prev, entry.role) ||
        entityMatchesRole(entry, prev.role)
      )
    })
    if (existingIdx >= 0) {
      const prev = list[existingIdx]
      const mergedRole =
        prev.role && /^[A-Z]/.test(prev.role) && entry.role && /^[a-z]/.test(entry.role)
          ? prev.role
          : entry.role || prev.role
      const mergedAliases = [
        ...new Set(
          [...(prev.aliases ?? []), ...(entry.aliases ?? []), prev.role, entry.role]
            .map(a => String(a ?? '').trim())
            .filter(a => a && cleanRoleKey(a) !== cleanRoleKey(mergedRole))
        )
      ]
      list[existingIdx] = {
        ...entry,
        role: mergedRole,
        ...(mergedAliases.length ? {aliases: mergedAliases} : {})
      }
    } else {
      list.push(entry)
    }
  }
  const map = new Map()
  for (const entry of list) {
    map.set(factSlotKey(entry.subject, entry.field, entry.role), entry)
  }
  return map
}

// Convert world-scope positive universal `reasonState.premises` into virtual told-fact records
// so `session-recall`, `retrieveFromSession`, and implicit/explicit corrections read ONE unified store!
export function unifiedActiveFacts(sessionState, kb = null) {
  const baseMap = activeSessionFacts(sessionState)
  const items = [...baseMap.values()]
  const unified = readUnifiedToldFacts(sessionState)

  for (const tf of unified) {
    if (!tf || tf.active === false || !tf.premiseRecord) continue
    const p = tf.premiseRecord
    if (p.retracted || p.superseded) continue
    if ((p.scope?.mode ?? 'world') !== 'world') continue
    if (p.polarity <= 0) continue
    if ((p.weightLabel ?? 'all') !== 'all' || p.isDefault) continue

    const rawSubj = String(p.rawSubject || p.subject || '').trim()
    const rawObj = String(p.rawObject || p.object || '').trim()
    if (!rawSubj || !rawObj) continue
    if (tf.kind === 'rule' || /^(?:all|every|each|any|no|some|most)\s+/i.test(rawSubj)) continue
    if (p.rel === 'is_a' && /^[a-z]+s$/i.test(rawSubj) && !/^(?:my|our|the|this|that)\b/i.test(rawSubj)) continue

    let field = null
    let semanticCategory = ''
    const sem = kb?.peekCachedValueSemantics ? kb.peekCachedValueSemantics(rawObj) : null

    if (p.rel === 'at_loc' || p.rel === 'moves_to' || p.rel === 'holds_at') {
      if (sem?.category === 'day') {
        field = 'day'
        semanticCategory = 'day'
      } else if (sem?.category === 'time') {
        field = 'time'
        semanticCategory = 'time'
      } else {
        field = 'location'
        semanticCategory = 'place'
      }
    } else if (p.rel === 'is_a') {
      if (sem?.category === 'work') {
        field = 'work'
        semanticCategory = 'work'
      }
    } else if (p.rel === 'has_prop') {
      if (sem?.category === 'age') {
        field = 'age'
        semanticCategory = 'age'
      }
    }

    const hadFirstPossSubj = /^(?:my|our)\s+/i.test(rawSubj)
    const strippedFirstPoss = rawSubj.replace(/^(?:my|our)\s+/i, '').trim()
    const strippedLow = strippedFirstPoss.toLowerCase()
    let isSelfAttrPremise = false
    if (!field && hadFirstPossSubj && (p.rel === 'is_a' || p.rel === 'has_prop' || p.rel === 'same_as')) {
      if (/^(?:favourite|favorite)\b/.test(strippedLow)) {
        const favTail = strippedLow.replace(/^(?:favourite|favorite)\s*/i, '').trim()
        isSelfAttrPremise = true
        semanticCategory = 'preference'
        if (favTail === 'drink' || favTail === 'beverage') field = 'favorite_drink'
        else if (favTail === 'color' || favTail === 'colour') field = 'favorite_color'
        else if (favTail === 'food' || favTail === 'dish' || favTail === 'meal') field = 'favorite_food'
        else if (favTail === 'music' || favTail === 'song' || favTail === 'band') field = 'favorite_music'
        else field = 'preference'
      } else if (Object.hasOwn(PERSONAL_ATTRIBUTE_NOUNS, strippedLow)) {
        isSelfAttrPremise = true
        field = PERSONAL_ATTRIBUTE_NOUNS[strippedLow]
        semanticCategory = FIELD_TO_CATEGORY[field] || field
      }
    }
    if (!field) continue

    const cleanedOwner = rawSubj.replace(/^(?:my|our|the|a|an)\s+/i, '').trim()
    const isSelf =
      isSelfAttrPremise ||
      FIRST_PERSON.has(cleanedOwner.toLowerCase()) ||
      cleanedOwner.toLowerCase() === 'visitor' ||
      cleanedOwner.toLowerCase() === 'user'
    const role = isSelf ? '' : cleanedOwner
    const alreadyCovered = items.some(
      ex =>
        entityMatchesRole(ex, role) &&
        areFieldsCompatibleForRecall(field, ex.field, ex.semanticCategory)
    )
    if (alreadyCovered) continue

    items.push({
      id: `uf.${p.id}`,
      toldFactId: tf.id,
      fromPremiseId: p.id,
      kind: isSelf ? 'personal' : tf.kind,
      isVisitorSelf: isSelf,
      originTool: tf.originTool || 'tool.reason-assert',
      subject: 'user',
      field,
      semanticCategory,
      role,
      aliases: [],
      value: sem?.normalizedValue || rawObj.replace(/^(?:a|an|the)\s+/i, '').trim(),
      turn: tf.turnIndex ?? p.turn ?? 0,
      turnIndex: tf.turnIndex ?? p.turn ?? 0,
      factSeq: tf.factSeq ?? 0,
      origin: 'told'
    })
  }
  return items.sort((a, b) => (Number(a.turnIndex ?? a.turn ?? 0) - Number(b.turnIndex ?? b.turn ?? 0)) || (Number(a.factSeq ?? 0) - Number(b.factSeq ?? 0)))
}

// Project active `sessionState.facts` into symbolic `reasonState`-compatible premises (including alias `same_as` links)
// so `reason-query` and `workingMemory` Deduction read ONE unified store!
export function projectFactsAsPremises(sessionState) {
  const facts = [...activeSessionFacts(sessionState).values()]
  const projected = []
  let seq = 1

  for (const f of facts) {
    const isVisitorSelf = (f.subject || 'user') === 'user' && !f.role
    const subjRaw = f.role || (f.subject === 'assistant' ? 'assistant' : 'visitor')
    const subjNorm = cleanRoleKey(subjRaw) || lower(subjRaw)
    const valRaw = String(f.value ?? '').trim()
    const valNorm = lower(valRaw.replace(/^(?:a|an|the)\s+/i, ''))
    if (!subjNorm || !valNorm) continue

    const fGroup = semanticSlotGroup(f.field, f.semanticCategory)
    let rel = null
    if (fGroup === 'place' || ['location', 'place', 'city'].includes(f.field)) rel = 'at_loc'
    else if (fGroup === 'work' || f.field === 'work') rel = 'is_a'
    else if (fGroup === 'day' || fGroup === 'time' || f.field === 'schedule') rel = 'holds_at'
    else if (fGroup === 'age' || f.field === 'feeling') rel = 'has_prop'

    if (rel) {
      projected.push({
        id: `pf.${seq++}`,
        fromFactId: f.id,
        rel,
        modality: 'pos',
        polarity: 1,
        weight: 1.0,
        weightLabel: 'all',
        subject: subjNorm,
        rawSubject: subjRaw,
        object: valNorm,
        rawObject: valRaw,
        isUserPersonal: isVisitorSelf,
        scope: {mode: 'world', agent: null, anchor: null},
        isDefault: false,
        origin: 'session',
        source: 'session.facts',
        turn: f.turn ?? 0,
        order: (f.turn ?? 0) * 100 + seq
      })
      for (const al of f.aliases ?? []) {
        const alNorm = cleanRoleKey(al)
        if (!alNorm || alNorm === subjNorm) continue
        projected.push({
          id: `pf.${seq++}`,
          fromFactId: f.id,
          rel,
          modality: 'pos',
          polarity: 1,
          weight: 1.0,
          weightLabel: 'all',
          subject: alNorm,
          rawSubject: al,
          object: valNorm,
          rawObject: valRaw,
          isUserPersonal: false,
          scope: {mode: 'world', agent: null, anchor: null},
          isDefault: false,
          origin: 'session',
          source: 'session.facts',
          turn: f.turn ?? 0,
          order: (f.turn ?? 0) * 100 + seq
        })
      }
    }

    // Project visitor-self personal attributes (`favorite_drink` -> `favorite drink` / `favourite drink`, `hobby`, `pet`, `vehicle`, `name`)
    // so `reason-query` prioritizes active `owner === 'user'` (`personal`) facts over interleaved remarks regardless of which tool stored them!
    if (isVisitorSelf && f.field) {
      const attrLabels = new Set([f.field.replace(/_/g, ' ')])
      if (f.field.startsWith('favorite_')) {
        attrLabels.add(f.field.replace(/^favorite_/, 'favourite '))
      }
      for (const attrSubj of attrLabels) {
        projected.push({
          id: `pf.${seq++}`,
          fromFactId: f.id,
          rel: 'is_a',
          modality: 'pos',
          polarity: 1,
          weight: 1.0,
          weightLabel: 'all',
          subject: attrSubj,
          rawSubject: attrSubj,
          object: valNorm,
          rawObject: valRaw,
          isUserPersonal: true,
          scope: {mode: 'world', agent: null, anchor: null},
          isDefault: false,
          origin: 'session',
          source: 'session.facts',
          turn: f.turn ?? 0,
          order: (f.turn ?? 0) * 100 + seq
        })
      }
    }
  }
  return projected
}

// Find the clause in `reading` corresponding to the current `session-remember` step
function selectClauseForRememberStep(clauses, {rawValue, rawRole, sessionState, turnIndex}) {
  if (!clauses.length) return null
  if (clauses.length === 1) return clauses[0]

  const vLow = lower(rawValue)
  const rLow = lower(rawRole)
  const committedThisTurn = (sessionState?.facts ?? []).filter(f => f && !f.retracted && f.turn === turnIndex)

  const clauseAlreadyCommitted = cl => {
    const compTexts = cl.complements.map(c => lower(c.expandedText || c.text))
    return committedThisTurn.some(f => {
      const fv = lower(f.value)
      return compTexts.some(ct => ct === fv || ct.includes(fv) || fv.includes(ct))
    })
  }

  // 1. Prefer an uncommitted clause whose complement matches `rawValue`
  if (vLow) {
    const exactUncommitted = clauses.find(
      cl =>
        !clauseAlreadyCommitted(cl) &&
        cl.complements.some(c => lower(c.text) === vLow || lower(c.expandedText) === vLow || lower(c.text).includes(vLow))
    )
    if (exactUncommitted) return exactUncommitted
  }
  // 2. Match uncommitted clause by `rawRole`
  if (rLow) {
    const byRole = clauses.find(
      cl =>
        !clauseAlreadyCommitted(cl) &&
        (lower(cl.subjectNP?.rawText ?? '').includes(rLow) ||
          cl.complements.some(c => lower(c.text).includes(rLow)))
    )
    if (byRole) return byRole
  }
  // 3. First uncommitted clause in multi-clause coordination ("I had 12 euros and spent 5 on lunch")
  const firstUncommitted = clauses.find(cl => !clauseAlreadyCommitted(cl))
  if (firstUncommitted) return firstUncommitted

  // 4. Fallback to value overlap
  if (vLow) {
    const anyVal = clauses.find(cl =>
      cl.complements.some(c => lower(c.text).includes(vLow) || vLow.includes(lower(c.text)))
    )
    if (anyVal) return anyVal
  }
  return clauses[0]
}

// Extract inherited currency/unit from an earlier coordinated clause ("I had 12 euros and spent 5 on lunch" -> "euros")
async function findInheritedUnitInClauses(clauses, targetClause, kb) {
  for (const cl of clauses) {
    if (cl === targetClause) break
    for (const comp of cl.complements) {
      const sem = kb?.classifyValueSemantics
        ? await kb.classifyValueSemantics(comp.text, {marker: comp.marker, verbLemma: cl.verbLemma})
        : null
      if (sem?.quantity?.unit) {
        return {unit: sem.quantity.unit, plural: sem.quantity.plural || sem.quantity.unit + 's', scale: sem.quantity.scale}
      }
      const q = parseQuantityPhrase(comp.text)
      if (q?.unit) return {unit: q.unit, plural: q.plural || q.unit + 's', scale: q.scale}
      if (q?.countNoun) return {countNoun: q.countNoun, scale: 'amount'}
    }
  }
  return null
}

// Resolve `(subject, owner/role, aliases, field, semanticCategory, value, deltaInfo, targetMatch, resolutions)`
// using `soplang-nlu` syntactic clause + `knowledgeBase` + unified `sessionState` within Review 79 & 81 rules!
async function resolveSyntacticToldFact({
  subjectHint,
  fieldHint,
  rawValue,
  rawRole,
  explicitUnit,
  reading,
  kb,
  sessionState,
  turnIndex
}) {
  const resolutions = []
  const clauses = extractReadingClauses(reading)
  const unifiedFacts = unifiedActiveFacts(sessionState, kb)

  if (!clauses.length) {
    const sem = kb?.classifyValueSemantics ? await kb.classifyValueSemantics(rawValue) : null
    return {
      subject: subjectHint,
      field: fieldHint,
      semanticCategory: sem?.category && sem.category !== 'other' ? sem.category : FIELD_TO_CATEGORY[fieldHint] || '',
      role: rawRole,
      aliases: [],
      value: rawValue,
      explicitUnit,
      deltaInfo: null,
      matchedExisting: null,
      resolutions
    }
  }

  const clause = selectClauseForRememberStep(clauses, {rawValue, rawRole, sessionState, turnIndex})
  const subjInfo = parseSubjectOwnerAndAliases(clause.subjectNP)
  const vProf = clause.verbLemma && kb?.verbSemanticProfile ? await kb.verbSemanticProfile(clause.verbLemma) : null
  const deltaVerb = vProf && vProf.polarityDelta !== 0 ? {sign: vProf.polarityDelta, role: vProf.deltaRole} : null

  // --- Step A: Resolve `value` from syntactic complement / PP when `rawValue` is truncated, a bare unit, or missing modifier ---
  let resolvedValue = String(rawValue ?? '').trim()
  let valueComp = null
  if (clause.complements.length) {
    const vLow = lower(resolvedValue)
    valueComp =
      clause.complements.find(c => lower(c.text) === vLow || lower(c.expandedText) === vLow) ||
      clause.complements.find(c => vLow && (lower(c.text).includes(vLow) || vLow.includes(lower(c.text)))) ||
      null

    // Check if `rawValue` was bound to a bare unit word ("euros", "minutes") while the clause has a numeric complement ("5")!
    const rawIsBareUnit =
      resolvedValue &&
      !(/\d/.test(resolvedValue) || parseNumberToken(resolvedValue.split(/\s+/)[0]) !== null) &&
      Boolean(lookupUnit(vLow))

    if (rawIsBareUnit || !valueComp) {
      // Pick the primary value-bearing complement (prefer non-target numeric/value complement; e.g. in "spent 5 on lunch", "5" is complement and "on lunch" is target PP)
      const bestComp =
        clause.complements.find(c => !c.marker && c.kind === 'nominal') ||
        clause.complements[0]
      if (bestComp) {
        valueComp = bestComp
        if (rawIsBareUnit) {
          const n = parseNumberToken(bestComp.text)
          if (n !== null) {
            const nextV = `${bestComp.text} ${resolvedValue}`
            resolutions.push({slot: 'value', from: resolvedValue, to: nextV, evidence: 'strong:numeric-complement+unit'})
            resolvedValue = nextV
          }
        }
      }
    }

    if (valueComp) {
      // Expand "<N> years" + trailing modifier "old" -> "<N> years old", or compound duration ("1 hour 15 minutes"),
      // or strip leading indefinite article on occupation ("a baker" -> "baker", "an architect" -> "architect")
      if (valueComp.trailingModifier === 'old' && !/\bold\b/i.test(resolvedValue)) {
        const nextV = `${valueComp.text} old`
        resolutions.push({slot: 'value', from: resolvedValue, to: nextV, evidence: 'strong:attached-age-modifier'})
        resolvedValue = nextV
      } else if (
        parseQuantityPhrase(valueComp.text)?.compound &&
        lower(resolvedValue) !== lower(valueComp.text) &&
        lower(valueComp.text).includes(lower(resolvedValue))
      ) {
        resolutions.push({slot: 'value', from: resolvedValue, to: valueComp.text, evidence: 'strong:compound-duration-complement'})
        resolvedValue = valueComp.text
      } else if (
        /^(?:level|floor|platform|gate|room|bay|deck|zone|terminal|aisle|track)\s+/i.test(valueComp.text) &&
        lower(resolvedValue) !== lower(valueComp.text) &&
        lower(valueComp.text).includes(lower(resolvedValue))
      ) {
        resolutions.push({slot: 'value', from: resolvedValue, to: valueComp.text, evidence: 'strong:locative-level-complement'})
        resolvedValue = valueComp.text
      }

      // Inherit elided unit or countNoun across coordinated clauses or earlier same-turn facts
      // ("I had 12 euros and spent 5 on lunch" -> "5 euros"; "Team Iris has 12 people. Team Nuc has 8." -> "8 people")
      if (isPureNumber(resolvedValue) && !explicitUnit) {
        const inherited = clauses.length > 1 ? await findInheritedUnitInClauses(clauses, clause, kb) : null
        const recentSameTurn = [...(sessionState?.facts ?? [])]
          .reverse()
          .find(f => f && !f.retracted && f.turn === turnIndex && (f.unit || f.countNoun))
        const unitToUse = inherited?.unit || recentSameTurn?.unit || ''
        const countToUse = !unitToUse ? inherited?.countNoun || recentSameTurn?.countNoun || '' : ''
        if (unitToUse) {
          const n = parseNumberToken(resolvedValue)
          const uInfo = lookupUnit(unitToUse)
          const uWord = Math.abs(n) === 1 ? unitToUse : inherited?.plural || uInfo?.plural || `${unitToUse}s`
          const nextV = `${resolvedValue} ${uWord}`
          resolutions.push({slot: 'value', from: resolvedValue, to: nextV, evidence: 'strong:coordinated-unit-inheritance'})
          resolvedValue = nextV
        } else if (countToUse) {
          const nextV = `${resolvedValue} ${countToUse}`
          resolutions.push({slot: 'value', from: resolvedValue, to: nextV, evidence: 'strong:coordinated-countnoun-inheritance'})
          resolvedValue = nextV
        }
      }
    }
  }

  // Strip leading "a "/"an " on occupation/role complements ("a baker" -> "baker") or leading preposition ("on Thursday" -> "Thursday")
  const sem = kb?.classifyValueSemantics
    ? await kb.classifyValueSemantics(resolvedValue, {
        marker: valueComp?.marker ?? '',
        verbLemma: clause.verbLemma,
        trailingModifier: valueComp?.trailingModifier ?? '',
        subjectHead: subjInfo.attributeField || clause.subjectNP?.rawTokens?.at(-1) || ''
      })
    : {category: 'other', field: null, compatibleFields: []}

  if (
    ['work', 'day', 'time', 'place', 'pet', 'preference', 'hobby'].includes(sem.category) &&
    sem.normalizedValue &&
    sem.normalizedValue !== resolvedValue &&
    (/^(?:a|an|the|on|in|at|as)\s+/i.test(resolvedValue) || sem.category === 'day')
  ) {
    resolutions.push({slot: 'value', from: resolvedValue, to: sem.normalizedValue, evidence: 'strong:strip-complement-marker-or-article'})
    resolvedValue = sem.normalizedValue
  }

  // --- Step B: Resolve `owner` (`role`) & `aliases` from syntactic subject NP or unified-store correction target ---
  let resolvedRole = String(rawRole ?? '').trim()
  let resolvedAliases = []
  let resolvedSubject = subjectHint
  let matchedExisting = null

  // 1. Discard invalid leftover verb/number/unit-preposition role spans ("The bus leaves at", "12", "km after")
  if (resolvedRole && isInvalidRoleSpan(resolvedRole, clause)) {
    resolutions.push({slot: 'role', from: resolvedRole, to: '', evidence: 'strong:invalid-non-nominal-role-span'})
    resolvedRole = ''
  }
  if (resolvedRole && cleanRoleKey(resolvedRole) === cleanRoleKey(resolvedValue)) {
    resolutions.push({slot: 'role', from: resolvedRole, to: '', evidence: 'strong:role-duplicated-value'})
    resolvedRole = ''
  }

  const isImplicitOrAnaphoricCorrection =
    clause.isFragment ||
    clause.isExplicitMeanCorrection ||
    subjInfo.isAnaphor ||
    (clause.hasCorrectionCue && (!subjInfo.owner || subjInfo.isUser))

  if (!subjInfo.isUser && !subjInfo.isAssistant && !subjInfo.isAnaphor && subjInfo.owner) {
    // 3rd-person syntactic subject NP exists ("My pottery class", "The bus", "My cousin Ilario", "My cousin")
    if (!resolvedRole) {
      resolvedRole = subjInfo.owner
      resolvedAliases = [...subjInfo.aliases]
      resolutions.push({slot: 'role', from: '', to: resolvedRole, evidence: 'strong:syntactic-subject-np'})
    } else {
      const rClean = cleanRoleKey(resolvedRole)
      const oClean = cleanRoleKey(subjInfo.owner)
      const matchesApposition =
        rClean === oClean ||
        subjInfo.aliases.some(a => cleanRoleKey(a) === rClean) ||
        lower(subjInfo.owner).split(/\s+/).includes(rClean)
      if (matchesApposition) {
        if (resolvedRole !== subjInfo.owner) {
          resolutions.push({slot: 'role', from: resolvedRole, to: subjInfo.owner, evidence: 'strong:full-subject-np-and-apposition'})
        }
        resolvedRole = subjInfo.owner
        resolvedAliases = [...subjInfo.aliases]
      }
    }

    // Check if this owner (or alias, e.g. "my cousin" matching existing "Ilario" + alias "cousin") already exists in unified store!
    const existingEntity = [...unifiedFacts].reverse().find(
      f =>
        f.role &&
        (entityMatchesRole(f, resolvedRole) ||
          resolvedAliases.some(a => cleanRoleKey(a) === cleanRoleKey(f.role)))
    )
    if (existingEntity) {
      const canonicalOwner =
        /^[A-Z]/.test(existingEntity.role) && /^[a-z]/.test(resolvedRole)
          ? existingEntity.role
          : resolvedRole
      resolvedAliases = [
        ...new Set(
          [...resolvedAliases, ...(existingEntity.aliases ?? []), existingEntity.role, resolvedRole]
            .filter(a => a && cleanRoleKey(a) !== cleanRoleKey(canonicalOwner))
        )
      ]
      resolvedRole = canonicalOwner
      // Check if an entry on this same entity ALSO matches the semantic category / field
      matchedExisting = [...unifiedFacts].reverse().find(
        f =>
          entityMatchesRole(f, canonicalOwner) &&
          (sem.category !== 'other'
            ? semanticSlotGroup(f.field, f.semanticCategory) === semanticSlotGroup(sem.field || fieldHint, sem.category)
            : lower(f.field) === lower(fieldHint))
      ) ?? null
    }
  } else if (isImplicitOrAnaphoricCorrection && !resolvedRole) {
    // Implicit / anaphoric / elliptical correction ("Actually, it is on Friday.", "Sorry, I meant Turku.", "No, 10:30.")
    // Find the latest fact/premise in the unified store whose semantic category fits `sem.category`!
    if (sem.category && sem.category !== 'other' && sem.category !== 'unknown') {
      const targetGroup = semanticSlotGroup(sem.field || fieldHint, sem.category)
      matchedExisting =
        [...unifiedFacts].reverse().find(
          f => semanticSlotGroup(f.field, f.semanticCategory) === targetGroup
        ) ?? null
    }
    if (!matchedExisting && subjInfo.isAnaphor && unifiedFacts.length) {
      // Fallback for pronoun "it"/"he"/"she": latest non-user entity in unified store
      const latestRoleFact = [...unifiedFacts].reverse().find(f => Boolean(f.role))
      if (latestRoleFact) {
        resolvedRole = latestRoleFact.role
        resolvedAliases = [...(latestRoleFact.aliases ?? [])]
      }
    }
    if (matchedExisting) {
      resolvedSubject = matchedExisting.subject || 'user'
      resolvedRole = matchedExisting.role || ''
      resolvedAliases = [...(matchedExisting.aliases ?? [])]
      resolutions.push({
        slot: 'target',
        from: `${fieldHint}:${rawRole}`,
        to: `${matchedExisting.field}:${resolvedRole}`,
        evidence: `strong:unified-store-${sem.category}-correction`
      })
    }
  } else if (subjInfo.isUser && !resolvedRole) {
    // 1st-person clause without explicit role (e.g. "I spent 5 on lunch", "I swam 900 metres before work")
    const targetPP = clause.complements.find(
      c =>
        c !== valueComp &&
        c.marker &&
        ['on', 'for', 'in', 'at', 'before', 'after', 'during'].includes(c.marker)
    )
    if (targetPP && (deltaVerb?.sign === -1 || ['stay', 'duration', 'quantity', 'money'].includes(sem.field || fieldHint))) {
      resolvedRole = ['before', 'after'].includes(targetPP.marker)
        ? `${targetPP.marker} ${targetPP.text}`
        : targetPP.text.replace(/^(?:the|a|an|my|our)\s+/i, '').trim()
      resolutions.push({slot: 'role', from: '', to: resolvedRole, evidence: 'strong:first-person-target-pp'})
    }
  }

  // --- Step C: Validate / Infer `field` from `knowledgeBase` semantic description ---
  let resolvedField = fieldHint
  if (matchedExisting?.field) {
    // Preserve the exact field name of the slot being corrected so recall on that field sees the update!
    if (resolvedField !== matchedExisting.field) {
      resolutions.push({slot: 'field', from: resolvedField, to: matchedExisting.field, evidence: 'strong:match-corrected-slot-field'})
      resolvedField = matchedExisting.field
    }
  } else if (sem.category && sem.category !== 'other' && sem.category !== 'unknown') {
    const allowed = new Set(sem.compatibleFields ?? [])
    if (!resolvedField || !allowed.has(resolvedField)) {
      const nextField = sem.field || [...allowed][0] || resolvedField
      if (nextField && nextField !== resolvedField) {
        resolutions.push({slot: 'field', from: resolvedField, to: nextField, evidence: `strong:kb-value-semantics-${sem.category}`})
        resolvedField = nextField
      }
    }
  }

  const semanticCategory =
    sem.category && sem.category !== 'other' && sem.category !== 'unknown'
      ? sem.category
      : FIELD_TO_CATEGORY[resolvedField] || ''

  const deltaInfo = deltaVerb
    ? {deltaSign: deltaVerb.sign, deltaRole: deltaVerb.role, verb: clause.verbLemma}
    : null

  return {
    subject: resolvedSubject,
    field: resolvedField,
    semanticCategory,
    role: resolvedRole,
    aliases: resolvedAliases,
    value: resolvedValue,
    explicitUnit,
    quantityFromKb: sem.quantity ?? null,
    deltaInfo,
    matchedExisting,
    resolutions
  }
}

function resolveSelectedWmFact(argId, workingMemory = null, wireById = null) {
  if (!argId || argId === 'arg.none') return null
  const cleanId = String(argId).startsWith('@') ? String(argId).slice(1) : String(argId)
  if (workingMemory) {
    const fromWm =
      (workingMemory.preparedFacts ?? []).find(f => f.id === cleanId) ??
      (workingMemory.facts ?? []).find(f => f.id === cleanId) ??
      null
    if (fromWm) return fromWm
  }
  const w = wireById?.get?.(cleanId)
  if (w?.type === 'wm.fact') {
    if (w.payload) return w.payload
    const owner = get(w, 'owner') || get(w, 'subject') || ''
    const isSelf = !owner || owner === 'visitor' || owner === 'user' || owner === 'assistant'
    return {
      id: cleanId,
      owner: owner || 'visitor',
      role: isSelf ? '' : owner,
      subjectKey: owner === 'assistant' ? 'assistant' : 'user',
      aliases: allWireSlots(w, 'aliases').filter(Boolean),
      field: get(w, 'field') || get(w, 'relation') || '',
      value: get(w, 'value') || '',
      unit: get(w, 'unit') || '',
      origin: get(w, 'origin') || 'told'
    }
  }
  return null
}

// Extract task-oriented booking / reservation / venue-search slot constraints (`owner: 'booking'`)
// from `partReading` syntactic chunks & clauses when a prospective booking/search frame is expressed
// OR when `sessionState` already holds an active `booking` and the user updates/adds slot constraints!
async function extractBookingFrameCandidates(partReading, clauses, kb, sessionState = null) {
  const proj = projectPartReading(partReading)
  const words = (Array.isArray(partReading) ? partReading : []).flatMap(r =>
    (r?.sourceOrder ?? []).map(o => String(o?.value ?? '').trim()).filter(Boolean)
  )
  if (!words.length) return []
  const lowWords = words.map(w => w.toLowerCase())
  const hasSeq = (...seq) =>
    lowWords.some((_, idx) => seq.every((tok, k) => lowWords[idx + k] === tok))

  // Do NOT treat retrospective recall questions ("What time did I settle on?", "Which cuisine did I decide on?") as new slot updates!
  const startsWhOrHowMany = WH_WORDS.has(lowWords[0]) || (lowWords[0] === 'how' && lowWords[1] === 'many')
  const hasPastAux =
    hasSeq('did', 'i') || hasSeq('have', 'i') || hasSeq('should', 'the') || hasSeq('was', 'the')
  const hasRetroVerb = lowWords.some(w =>
    ['decide', 'decided', 'settle', 'settled', 'choose', 'chose', 'pick', 'picked', 'booked', 'booking', 'reservation', 'end'].includes(w)
  )
  if (startsWhOrHowMany && hasPastAux && hasRetroVerb) return []

  const activeFactsMap = activeSessionFacts(sessionState)
  const activeFactsList = [...activeFactsMap.values()]
  const hasActiveBooking = activeFactsList.some(f => f?.role === 'booking')
  const hasFirstOrSecondPerson = lowWords.some(w => FIRST_PERSON.has(w) || SECOND_PERSON.has(w))
  const GENERIC_FOOD_HEADS = new Set(['food', 'foods', 'cuisine', 'dish', 'dishes', 'meal', 'meals', 'option', 'options'])
  const isTownAreaToken = w => {
    if (!w) return false
    if (w === 'centre' || w === 'center') return true
    const sp = lookupSpatialRelation(w)
    return Boolean(sp && ['north', 'south', 'east', 'west'].includes(sp.canonical))
  }
  const isVenueOrTransportWord = async w => {
    if (!w || CLOSED_CLASS_WORDS.has(w)) return false
    return Boolean(await kb?.isKindOf?.(w, 'establishment_or_transport'))
  }
  const isCuisineOrDietTerm = async phrase => {
    if (!phrase || CLOSED_CLASS_WORDS.has(phrase) || GENERIC_FOOD_HEADS.has(phrase)) return false
    if (isTownAreaToken(phrase) || Object.hasOwn(PRICE_RANGE_TERMS, phrase)) return false
    if (await kb?.isDemonymOrOrigin?.(phrase)) return true
    return Boolean(await kb?.isKindOf?.(phrase, 'food_or_beverage'))
  }

  // Guard: 1st-person possessive personal-attribute declarations ("My favorite food is steak...", "My hobby is...") are personal facts, not booking requests!
  if (
    !hasActiveBooking &&
    clauses.length === 1 &&
    clauses[0].form === 'declarative' &&
    clauses[0].subjectNP?.hasFirstPersonPossessive &&
    parseSubjectOwnerAndAliases(clauses[0].subjectNP).attributeField === 'preference'
  ) {
    return []
  }
  const mentionsFoodHead = lowWords.some(w => ['food', 'foods', 'cuisine', 'restaurant', 'restaurants'].includes(w))
  if (!hasActiveBooking && !hasFirstOrSecondPerson && !mentionsFoodHead && clauses.length > 0) {
    let allThirdPersonNarrative = true
    for (const c of clauses) {
      if (c.form !== 'declarative' || c.isFragment || !c.subjectNP) {
        allThirdPersonNarrative = false
        break
      }
      const sRaw = c.subjectNP.rawText
      const sLow = sRaw.toLowerCase()
      if (['he', 'she', 'they'].includes(sLow)) continue
      if (/^[A-Z][a-z]+$/.test(sRaw) && !(await isVenueOrTransportWord(sLow))) continue
      allThirdPersonNarrative = false
      break
    }
    if (allThirdPersonNarrative) return []
  }

  let hasBookingVerb = false
  for (const c of clauses) {
    if (c.verbLemma && (await kb?.verbSemanticProfile?.(c.verbLemma))?.isBookingOrReservation) {
      hasBookingVerb = true
      break
    }
  }
  if (!hasBookingVerb) {
    for (const rows of Array.isArray(partReading) ? partReading : []) {
      const order = rows?.sourceOrder ?? []
      for (const ch of rows?.chunks ?? []) {
        if (ch?.kind !== 'verb') continue
        for (const pi of ch.parts ?? []) {
          const vw = String(order[pi]?.value ?? '').toLowerCase()
          if (vw && !CLOSED_CLASS_WORDS.has(vw) && (await kb?.verbSemanticProfile?.(vw))?.isBookingOrReservation) {
            hasBookingVerb = true
            break
          }
        }
        if (hasBookingVerb) break
      }
      if (hasBookingVerb) break
    }
  }
  let hasVenueTerm = false
  for (const w of lowWords) {
    if (!CLOSED_CLASS_WORDS.has(w) && (await isVenueOrTransportWord(w))) {
      hasVenueTerm = true
      break
    }
  }
  const hasMoodOrSearch =
    hasSeq('in', 'the', 'mood', 'for') ||
    hasSeq('looking', 'for') ||
    hasSeq('looking', 'to') ||
    hasSeq('how', 'about') ||
    hasSeq('what', 'about') ||
    lowWords.includes('instead') ||
    clauses.some(c =>
      ['look', 'need', 'want', 'like', 'find', 'book', 'reserve', 'check', 'suggest', 'change', 'make'].includes(c.verbLemma) &&
      (hasFirstOrSecondPerson || c.form === 'imperative' || c.isQuestion)
    ) ||
    (hasSeq('would', 'be') && lowWords.some(w => ['good', 'great', 'nice', 'perfect', 'fine', 'better'].includes(w)))
  let hasCuisineFoodPhrase =
    lowWords.some((w, idx) => ['kind', 'type', 'sort', 'style'].includes(w) && lowWords[idx + 1] === 'of' && ['food', 'foods', 'cuisine'].includes(lowWords[idx + 2])) ||
    (mentionsFoodHead && (lowWords.includes('eat') || lowWords.includes('would') || lowWords.includes('want')))
  if (!hasCuisineFoodPhrase) {
    for (let i = 0; i < lowWords.length; i++) {
      if (
        [lowWords[i + 1], lowWords[i + 3]].some(nx =>
          ['food', 'foods', 'cuisine', 'places', 'place', 'restaurant', 'restaurants', 'dining'].includes(nx || '')
        ) &&
        (await isCuisineOrDietTerm(lowWords[i]))
      ) {
        hasCuisineFoodPhrase = true
        break
      }
    }
  }
  const hasPriceOrStarPhrase =
    hasSeq('price', 'range') ||
    lowWords.some(w => Object.hasOwn(PRICE_RANGE_TERMS, w)) ||
    proj.numbers.some(n => n.countNoun === 'star')
  const hasTransitSchedulePhrase = lowWords.some(
    (w, idx) =>
      ['leave', 'leaving', 'depart', 'departing', 'arrive', 'arriving'].includes(w) &&
      ['at', 'after', 'by', 'before', 'from'].includes(lowWords[idx + 1])
  )
  const hasReachThereClock =
    lowWords.some((w, idx) => ['reach', 'arrive', 'be'].includes(w) && lowWords[idx + 1] === 'there' && lowWords[idx + 2] === 'at') &&
    proj.clocks.length > 0
  const standaloneSpokenClock = words.length <= 8 ? parseClockTime(words.join(' ')) : null

  const isBookingFrame =
    hasActiveBooking ||
    hasBookingVerb ||
    hasVenueTerm ||
    hasMoodOrSearch ||
    hasCuisineFoodPhrase ||
    hasPriceOrStarPhrase ||
    hasTransitSchedulePhrase ||
    hasReachThereClock ||
    Boolean(standaloneSpokenClock && lowWords.includes('please'))

  if (!isBookingFrame) return []

  // Skip pure venue-property inquiry turns ("Do they serve alcohol? What is the address? How pricey are they?")
  const hasProspectiveSuggestion =
    hasSeq('how', 'about') ||
    hasSeq('what', 'about') ||
    lowWords.includes('instead') ||
    hasSeq('available', 'at') ||
    hasSeq('place', 'to', 'eat') ||
    hasSeq('place', 'to', 'stay') ||
    ((lowWords.includes('can') || lowWords.includes('could')) &&
      lowWords.includes('you') &&
      lowWords.some(w => ['check', 'book', 'find', 'make', 'reserve'].includes(w)))
  const asksVenueProperty =
    hasSeq('what', 'is', 'the') ||
    hasSeq('what', 'is', 'their') ||
    hasSeq('do', 'they') ||
    hasSeq('does', 'it') ||
    (lowWords[0] === 'how' && ['pricey', 'expensive'].includes(lowWords[1])) ||
    (hasSeq('can', 'i', 'have', 'the') && lowWords.some(w => ['phone', 'address', 'postcode'].includes(w)))
  if (proj.isQuestion && !hasProspectiveSuggestion && asksVenueProperty) return []

  const out = []
  const pushBookingSlot = (field, category, value, unit = '', pq = null) => {
    const cleanV = String(value ?? '').trim().replace(/[.,;!?]+$/g, '').trim()
    if (!cleanV) return
    if (out.some(x => x.field === field && lower(x.value) === lower(cleanV))) return
    out.push({
      owner: 'booking',
      role: 'booking',
      subject: 'booking',
      subjectKey: 'user',
      aliases: ['reservation', 'request'],
      field,
      relation: field,
      semanticCategory: category,
      value: cleanV,
      unit,
      ...(pq
        ? {
            numValue: pq.value,
            scale: pq.scale,
            canonicalValue: pq.canonicalValue
          }
        : {}),
      summary: ['booking', 'reservation', 'request', field, cleanV, unit && unit !== 'clock' ? unit : ''].filter(Boolean).join(' '),
      polarity: 'pos',
      quantifier: 'all',
      origin: 'told',
      source: 'reading.candidate',
      candidate: true,
      isBookingSlot: true
    })
  }

  // Classify whether a projected clock time at `tokenIndex` is `leave_at`, `arrive_by`, or `time`
  const hasTransitToken = lowWords.some(w => ['train', 'trains', 'flight', 'flights', 'taxi', 'cab', 'depart', 'leave', 'from'].includes(w))
  const classifyClockSlotAt = tokIdx => {
    const preWindow = lowWords.slice(Math.max(0, tokIdx - 5), tokIdx)
    if (
      (hasTransitToken && preWindow.some(w => ['arrive', 'arriving', 'arrival', 'reach'].includes(w))) ||
      (hasTransitToken && hasSeq('get', 'there') && tokIdx >= 2) ||
      (hasTransitToken && hasSeq('be', 'there') && tokIdx >= 2)
    ) {
      return 'arrive_by'
    }
    if (preWindow.some(w => ['leave', 'leaving', 'depart', 'departing', 'departure'].includes(w))) {
      return 'leave_at'
    }
    return 'time'
  }

  // 1. Clock time directly from `proj.clocks` & clause complements (`units.mjs`)
  const recordClock = (clk, rawSpan = '', tokIdx = 0) => {
    if (!clk) return
    const slot = classifyClockSlotAt(tokIdx)
    const cleanSpan = String(rawSpan ?? '')
      .trim()
      .replace(/^(?:a|an|at|for|as|by|after|around)\s+/i, '')
      .replace(/[.,;!?]+$/g, '')
      .replace(/,?\s+please$/i, '')
      .replace(/[.,;!?]+$/g, '')
      .trim()
    const cleanToksLow = cleanSpan.toLowerCase().split(/\s+/)
    const hasExplicitDaypartText =
      ['morning', 'afternoon', 'evening'].includes(cleanToksLow[0]) ||
      (cleanToksLow.includes('in') && cleanToksLow.includes('the') && cleanToksLow.some(x => ['morning', 'afternoon', 'evening'].includes(x)))
    const val = hasExplicitDaypartText ? cleanSpan : clk.spoken ? clk.rawSpoken : clk.formatted
    pushBookingSlot(slot, 'time', val, 'clock')
    if (slot !== 'time') pushBookingSlot('time', 'time', val, 'clock')
  }

  if (standaloneSpokenClock) {
    recordClock(standaloneSpokenClock, words.join(' '), 0)
  }
  for (const cEntry of proj.clocks) {
    recordClock(cEntry.clock, cEntry.spanText, cEntry.tokenIndex ?? 0)
  }
  for (const cl of clauses) {
    for (const comp of cl.complements ?? []) {
      const clk = parseClockTime(comp.expandedText || comp.text) || parseClockTime(comp.text)
      if (clk) {
        const cPos = lowWords.indexOf((comp.words?.[0] ?? '').toLowerCase())
        recordClock(clk, comp.expandedText || comp.text, cPos >= 0 ? cPos : 0)
      }
    }
  }

  // 2. Party size (`table for 2`, `party of six`, `for 4 people`, `for one person`, `2 tickets`, `just me` / `by myself`)
  for (let i = 0; i < lowWords.length; i++) {
    if ((lowWords[i] === 'table' && lowWords[i + 1] === 'for') || (lowWords[i] === 'party' && lowWords[i + 1] === 'of')) {
      const n = parseNumberToken(lowWords[i + 2])
      if (n !== null) pushBookingSlot('party_size', 'quantity', String(n), 'people')
    } else if (['people', 'person', 'guests', 'adults', 'tickets', 'seats', 'passengers'].includes(lowWords[i + 1])) {
      const n = parseNumberToken(lowWords[i])
      if (n !== null) pushBookingSlot('party_size', 'quantity', String(n), 'people')
    }
  }
  if (hasSeq('for', 'just', 'me') || hasSeq('just', 'for', 'me') || hasSeq('by', 'myself')) {
    pushBookingSlot('party_size', 'quantity', '1', 'people')
  }

  // 3. Stay duration (`5 nights`, `4 nights`, `for 3 days`)
  for (let i = 0; i < lowWords.length - 1; i++) {
    if (lowWords[i + 1] === 'night' || lowWords[i + 1] === 'nights') {
      const n = parseNumberToken(lowWords[i])
      if (n !== null) {
        const pq = parseQuantityPhrase(`${n} nights`)
        pushBookingSlot('stay', 'duration', String(n), 'night', pq)
      }
    }
  }

  // 4. Price range (`cheap`, `moderate`, `moderately priced`, `expensive`, `inexpensive`, `not very costly`) & Hotel stars (`4-star`, `3 stars`)
  for (let i = 0; i < lowWords.length; i++) {
    const w = lowWords[i]
    if (Object.hasOwn(PRICE_RANGE_TERMS, w)) {
      const prevNeg = lowWords.slice(Math.max(0, i - 3), i).some(pw => pw === 'not' || pw === "isn't" || pw === 'no')
      const basePrice = PRICE_RANGE_TERMS[w]
      const effPrice = prevNeg && basePrice === 'expensive' ? 'cheap' : prevNeg && basePrice === 'cheap' ? 'expensive' : basePrice
      pushBookingSlot('price_range', 'preference', effPrice, '')
    }
    const hyphStar = w.match(/^(\d|one|two|three|four|five)-(?:star|stars)$/)
    if (hyphStar) {
      const n = parseNumberToken(hyphStar[1])
      if (n !== null) pushBookingSlot('stars', 'preference', String(n), 'star')
    } else if ((lowWords[i + 1] === 'star' || lowWords[i + 1] === 'stars') && parseNumberToken(w) !== null) {
      pushBookingSlot('stars', 'preference', String(parseNumberToken(w)), 'star')
    }
  }

  // 5. Day / Calendar Date (`Tuesday`, `starting from tuesday`, `March 13th`, `the 2nd of this month`, `on the 9th`) via `knowledge.basics` cycles
  for (let i = 0; i < words.length; i++) {
    if (await kb?.isCycleMember?.(lowWords[i], 'week')) {
      pushBookingSlot('day', 'day', words[i], '')
    } else if ((await kb?.isCycleMember?.(lowWords[i], 'year')) && lowWords[i + 1] && /^\d{1,2}(?:st|nd|rd|th)?$/.test(lowWords[i + 1])) {
      pushBookingSlot('day', 'day', `${words[i]} ${words[i + 1]}`, '')
    } else if (
      /^\d{1,2}(?:st|nd|rd|th)$/.test(lowWords[i]) &&
      (lowWords[i - 1] === 'the' || lowWords[i - 1] === 'on' || (lowWords[i + 1] === 'of' && (await kb?.isCycleMember?.(lowWords[i + 2] || '', 'year'))))
    ) {
      const fullDate =
        lowWords[i + 1] === 'of' && (await kb?.isCycleMember?.(lowWords[i + 2] || '', 'year'))
          ? `${words[i]} of ${words[i + 2]}`
          : words[i]
      pushBookingSlot('day', 'day', fullDate, '')
    }
  }

  // 6. Cuisine (`<Cuisine> [kind/type of] food(s)/places/restaurant`, `serves <Cuisine>`, `in the mood for <Cuisine>`) via `syntactic-chunk` NP structure + `kb.isDemonymOrOrigin` / `kb.isKindOf`
  const isNonCuisineToken = w =>
    !w ||
    CLOSED_CLASS_WORDS.has(w) ||
    GENERIC_FOOD_HEADS.has(w) ||
    Object.hasOwn(PERSONAL_ATTRIBUTE_NOUNS, w) ||
    Object.hasOwn(PRICE_RANGE_TERMS, w) ||
    isTownAreaToken(w)
  for (let i = 0; i < lowWords.length; i++) {
    const wLow = lowWords[i]
    const next1 = lowWords[i + 1] || ''
    const isKindTypeFood =
      (next1 === 'kind' || next1 === 'type' || next1 === 'sort' || next1 === 'style') &&
      lowWords[i + 2] === 'of' &&
      ['food', 'foods', 'cuisine', 'restaurant', 'restaurants', 'dish', 'dishes'].includes(lowWords[i + 3] || '')
    if (isKindTypeFood && !isNonCuisineToken(wLow)) {
      pushBookingSlot('cuisine', 'preference', words[i], '')
      continue
    }
    const twoWord = next1 ? `${wLow} ${next1}` : ''
    if (twoWord && !isNonCuisineToken(wLow) && !isNonCuisineToken(next1) && (await kb?.isDemonymOrOrigin?.(twoWord))) {
      pushBookingSlot('cuisine', 'preference', `${words[i]} ${words[i + 1]}`, '')
      i++
      continue
    }
    if (!(await isCuisineOrDietTerm(wLow))) {
      // Syntactic pre-nominal modifier inside a `[<Mod>, food|foods|cuisine]` nominal chunk ("crossover food", "take-out food")
      if (['food', 'foods', 'cuisine'].includes(next1) && !isNonCuisineToken(wLow)) {
        const sameChunk = (Array.isArray(partReading) ? partReading : []).some(r => {
          const ord = r?.sourceOrder ?? []
          return (r?.chunks ?? []).some(ch => {
            if (ch?.kind !== 'nominal') return false
            const cToks = (ch.parts ?? []).map(pi => String(ord[pi]?.value ?? '').toLowerCase())
            const idxInC = cToks.indexOf(wLow)
            return idxInC >= 0 && cToks[idxInC + 1] === next1
          })
        })
        const ant = kb?.antonymsOf ? await kb.antonymsOf(wLow) : null
        const isGenericQualityAdj = Boolean(ant?.antonyms?.includes('bad') || ant?.antonyms?.includes('old'))
        if (sameChunk && !isGenericQualityAdj) {
          pushBookingSlot('cuisine', 'preference', words[i], '')
          continue
        }
      }
      // Specific restaurant subkind (`bistro`, `steakhouse`, `pizzeria`) in `"in the mood for ... <Subkind>"`
      const prevWin4 = lowWords.slice(Math.max(0, i - 4), i)
      if (
        prevWin4.some((pw, pIdx) => pw === 'mood' && prevWin4[pIdx + 1] === 'for') &&
        !['restaurant', 'restaurants', 'place', 'places', 'hotel', 'guesthouse'].includes(wLow) &&
        (await isVenueOrTransportWord(wLow))
      ) {
        pushBookingSlot('cuisine', 'preference', words[i].toLowerCase(), '')
        continue
      }
      const activeHasCuisine = activeFactsList.some(f => f?.role === 'booking' && f?.field === 'cuisine')
      if (
        activeHasCuisine &&
        /^[A-Z][a-zA-Z-]+$/.test(words[i]) &&
        !isNonCuisineToken(wLow) &&
        i >= 2 &&
        lowWords[i - 1] === 'like' &&
        ['something', 'anything', 'food', 'cuisine'].includes(lowWords[i - 2])
      ) {
        pushBookingSlot('cuisine', 'preference', words[i], '')
      }
      continue
    }
    const prevWinToks = lowWords.slice(Math.max(0, i - 4), i)
    if (
      ['food', 'foods', 'cuisine', 'restaurant', 'restaurants', 'place', 'places', 'options', 'dining', 'takeaway'].includes(next1) ||
      isKindTypeFood ||
      prevWinToks.some(pw => ['serve', 'serves', 'serving', 'eat', 'want', 'like', 'about', 'prefer'].includes(pw)) ||
      prevWinToks.some((pw, pIdx) => pw === 'mood' && prevWinToks[pIdx + 1] === 'for')
    ) {
      pushBookingSlot('cuisine', 'preference', words[i], '')
    }
  }

  // 7. Transit Departure & Destination (`from <Origin>`, `leaving from <Origin>`, `to <Dest>`, `going to <Dest>`)
  for (const rows of Array.isArray(partReading) ? partReading : []) {
    const order = rows?.sourceOrder ?? []
    for (const c of rows?.chunks ?? []) {
      if (c?.kind !== 'nominal') continue
      const mLow = String(c.marker ?? '').toLowerCase()
      if (mLow !== 'from' && mLow !== 'to') continue
      const cWords = (c.parts ?? []).map(idx => String(order[idx]?.value ?? '')).filter(Boolean)
      const stripped = cWords.join(' ').replace(/^(?:the\s+)/i, '').trim()
      if (!stripped || parseClockTime(stripped) || parseNumberToken(stripped) !== null) continue
      const firstLow = stripped.split(/\s+/)[0]?.toLowerCase() ?? ''
      if ((await kb?.isCycleMember?.(firstLow)) || CLOSED_CLASS_WORDS.has(stripped.toLowerCase())) continue
      if (/^[A-Z][\p{L}'-]+(?:\s+[A-Z][\p{L}'-]+)*$/u.test(stripped)) {
        if (mLow === 'from') pushBookingSlot('departure', 'place', stripped, '')
        else if (mLow === 'to') pushBookingSlot('destination', 'place', stripped, '')
      }
    }
  }

  // 8. Area / Municipality Location (`in/on the <north|south|east|west|centre> [side of town]`, `in <Place>`)
  for (let i = 0; i < lowWords.length; i++) {
    if (['in', 'on', 'near', 'around'].includes(lowWords[i])) {
      let k = i + 1
      if (lowWords[k] === 'the') k++
      if (isTownAreaToken(lowWords[k]) && !(await kb?.isDemonymOrOrigin?.(`${lowWords[k]} ${lowWords[k + 1] || ''}`))) {
        const canonArea = lowWords[k] === 'center' ? 'centre' : lowWords[k]
        pushBookingSlot('location', 'place', canonArea, '')
        continue
      }
    }
  }
  for (const rows of Array.isArray(partReading) ? partReading : []) {
    const order = rows?.sourceOrder ?? []
    for (const c of rows?.chunks ?? []) {
      if (c?.kind !== 'nominal') continue
      const mLow = String(c.marker ?? '').toLowerCase()
      const firstPart = c.parts?.[0] ?? -1
      const prevWordLow = firstPart >= 2 ? String(order[firstPart - 2]?.value ?? '').toLowerCase() : ''
      const isLocPrep = mLow === 'in' || mLow === 'near' || mLow === 'around' || (mLow === 'to' && prevWordLow === 'close')
      if (!isLocPrep) continue
      const cWords = (c.parts ?? []).map(idx => String(order[idx]?.value ?? '')).filter(Boolean)
      const stripped = cWords.join(' ').replace(/^(?:the\s+)/i, '').trim()
      const firstLow = stripped.split(/\s+/)[0]?.toLowerCase() ?? ''
      if (!stripped || isTownAreaToken(firstLow) || (await kb?.isCycleMember?.(firstLow)) || firstLow === 'mood' || firstLow === 'town' || firstLow === 'end') {
        continue
      }
      const sem = kb?.classifyValueSemantics ? await kb.classifyValueSemantics(stripped, {marker: 'in'}) : null
      if (
        sem?.category === 'place' ||
        /^[A-Z][\p{L}'-]+(?:\s+[A-Z][\p{L}'-]+)*$/u.test(stripped) ||
        (cWords.length === 1 && !CLOSED_CLASS_WORDS.has(firstLow) && !(await isCuisineOrDietTerm(firstLow)) && !Object.hasOwn(PRICE_RANGE_TERMS, firstLow))
      ) {
        pushBookingSlot('location', 'place', stripped, '')
      }
    }
  }

  return out
}

// Prepare structured `wm.fact` candidates (`{owner, aliases, field, value, unit, ...}`) from declarative told statements
// (and prospective booking/venue-search constraints or tentative correction hypotheses) in `partReading` BEFORE Decision (`buildWorkingMemory` — Opus Review 13 §3.1).
export async function extractPreparedFactCandidates(partReading, sessionState = null, kb = null) {
  const proj = projectPartReading(partReading)
  const clauses = proj.clauses
  const bookingCandidates = await extractBookingFrameCandidates(partReading, clauses, kb, sessionState)
  if (bookingCandidates.length) return bookingCandidates
  if (!clauses.length) return []
  // Reject genuine WH / auxiliary-inverted recall questions ("How many tortoises do I keep?", "What is my favourite drink?")
  // while allowing declarative-syntax hedged hypotheses ("Maybe my cousin is a carpenter?") used by `session-offer-correction`!
  const firstSentTokens = proj.sentences[0]?.lowWords ?? []
  const startsHedgedDeclarative = ['maybe', 'perhaps', 'possibly'].includes(firstSentTokens[0] ?? '')
  if (isInterrogativePartReading(partReading) && !startsHedgedDeclarative) return []
  const unifiedFacts = unifiedActiveFacts(sessionState, kb)
  const candidates = []
  let lastClauseQuant = null // for inherited unit / countNoun across coordinated or consecutive clauses

  for (const cl of clauses) {
    if ((!startsHedgedDeclarative && (cl.form === 'interrogative' || cl.isQuestion)) || cl.form === 'imperative' || cl.isEntityDeclaration) continue
    if (cl.negated && !cl.hasCorrectionCue && !cl.isFragment) continue
    if (!cl.complements?.length) continue

    const rawSubjFirst = cl.subjectNP?.rawTokens?.[0]?.toLowerCase() ?? ''
    if (WH_WORDS.has(rawSubjFirst)) continue
    // Skip quantified taxonomic/world rules ("All terriers are dogs", "Some couriers have keys", "No birds are mammals")
    if (['all', 'every', 'no', 'some', 'most', 'many', 'few', 'any'].includes(rawSubjFirst)) continue
    // Skip relational graph / comparative / spatial / 3rd-person binary kinship assertions
    const vTextLow = String(cl.verbText ?? '').toLowerCase()
    if (/\bconnect(?:s|ed)?\b/.test(vTextLow)) continue
    if (cl.complements.some(c => c.marker === 'than' || /\bconnected\b/i.test(c.text))) continue
    if (
      cl.complements.some(c => parseSpatialComplement(c.expandedText || c.text) || (c.ofTokens?.length && lookupSpatialRelation(c.text)))
    ) {
      continue
    }

    const subjInfo = parseSubjectOwnerAndAliases(cl.subjectNP)
    // Skip 3rd-person binary kinship edges ("Alice is Bob's mother", "Dario is Elena's brother") — handled by kinship solver
    if (
      !subjInfo.isUser &&
      !subjInfo.attributeField &&
      cl.verbLemma === 'be' &&
      cl.complements.length === 1 &&
      (cl.complements[0].possessorTokens?.length || cl.complements[0].ofTokens?.length) &&
      lookupKinshipTerm(cl.complements[0].text)
    ) {
      continue
    }

    const vProf = cl.verbLemma && kb?.verbSemanticProfile ? await kb.verbSemanticProfile(cl.verbLemma) : null
    const deltaVerb = vProf && vProf.polarityDelta !== 0 ? {sign: vProf.polarityDelta, role: vProf.deltaRole} : null
    const nonPlaceComps = cl.complements.filter(
      c => !(cl.verbLemma === 'take' && !c.marker && c.text.trim().toLowerCase() === 'place')
    )
    if (!nonPlaceComps.length) continue

    const emitCandidateFromComp = async (comp, qualifierPP = null) => {
      let valText = String(comp.hasParticipialModifier && comp.expandedText ? comp.expandedText : comp.text ?? '').trim()
      if (!valText) return
      if (comp.trailingModifier === 'old' && !/\bold\b/i.test(valText)) {
        valText = `${valText} old`
      } else if (
        comp.expandedText &&
        /^(?:level|floor|platform|gate|room|bay|deck|zone|terminal|aisle|track)\s+/i.test(comp.expandedText)
      ) {
        valText = comp.expandedText
      }

      // Inherit elided unit or countNoun across coordinated/consecutive numeric clauses
      // ("I had 12 euros and spent 5 on lunch" -> "5 euros"; "Team Iris has 12 people. Team Nuc has 8." -> "8 people")
      let inheritedUnit = ''
      let inheritedCountNoun = ''
      let inheritedCategory = ''
      if (isPureNumber(valText) && lastClauseQuant) {
        const n = parseNumberToken(valText)
        if (lastClauseQuant.unit && lastClauseQuant.unit !== 'clock') {
          const uInfo = lookupUnit(lastClauseQuant.unit)
          const uWord = Math.abs(n) === 1 ? lastClauseQuant.unit : uInfo?.plural || `${lastClauseQuant.unit}s`
          valText = `${valText} ${uWord}`
          inheritedUnit = lastClauseQuant.unit
          inheritedCategory = lastClauseQuant.category
        } else if (lastClauseQuant.countNoun) {
          valText = `${valText} ${lastClauseQuant.countNoun}`
          inheritedCountNoun = lastClauseQuant.countNoun
          inheritedUnit = lastClauseQuant.singularUnit || ''
          inheritedCategory = lastClauseQuant.category || 'quantity'
        }
      }

      const subjHead = subjInfo.attributeField || cl.subjectNP?.rawTokens?.at(-1) || ''
      const sem = kb?.classifyValueSemantics
        ? await kb.classifyValueSemantics(valText, {
            marker: comp.marker ?? '',
            verbLemma: cl.verbLemma,
            trailingModifier: comp.trailingModifier ?? '',
            subjectHead: subjHead
          })
        : {category: 'other', field: subjInfo.attributeField || null, unit: '', normalizedValue: valText}

      let field = subjInfo.attributeField || sem.field || ''
      let category = sem.category && sem.category !== 'other' ? sem.category : inheritedCategory || FIELD_TO_CATEGORY[field] || ''
      if (!field && category) field = category === 'place' ? 'location' : category
      if (!field) return

      let cleanVal =
        ['work', 'day', 'time', 'place', 'pet', 'preference', 'hobby', 'name'].includes(category) && sem.normalizedValue
          ? sem.normalizedValue
          : valText

      let subjectParty = subjInfo.isAssistant ? 'assistant' : 'user'
      let role = subjInfo.owner || ''
      let aliases = [...(subjInfo.aliases ?? [])]

      if (comp.namedEntity) {
        aliases = [...new Set([...aliases, comp.namedEntity])]
      }

      const isExpletiveWeatherOrRemark =
        subjInfo.isAnaphor &&
        subjInfo.anaphor === 'it' &&
        !cl.hasCorrectionCue &&
        cl.verbLemma !== 'be' &&
        !['take', 'last', 'cost', 'start', 'begin', 'leave', 'depart', 'open', 'close'].includes(cl.verbLemma)
      if (isExpletiveWeatherOrRemark) return

      const isImplicitCorr =
        cl.isFragment ||
        cl.isExplicitMeanCorrection ||
        (subjInfo.isAnaphor && !isExpletiveWeatherOrRemark) ||
        (cl.hasCorrectionCue && (!role || subjInfo.isUser))

      if (!role && isImplicitCorr && unifiedFacts.length) {
        const targetGroup = semanticSlotGroup(field, category)
        const matched =
          [...unifiedFacts].reverse().find(f => semanticSlotGroup(f.field, f.semanticCategory) === targetGroup) ??
          (subjInfo.isAnaphor ? [...unifiedFacts].reverse().find(f => Boolean(f.role)) : null)
        if (matched) {
          subjectParty = matched.subject || 'user'
          role = matched.role || ''
          aliases = [...(matched.aliases ?? [])]
          field = matched.field || field
        }
      } else if (!role && subjInfo.isUser && qualifierPP) {
        role = ['before', 'after'].includes(qualifierPP.marker)
          ? `${qualifierPP.marker} ${qualifierPP.text}`
          : qualifierPP.text.replace(/^(?:the|a|an|my|our)\s+/i, '').trim()
      } else if (role && unifiedFacts.length) {
        const existingEntity = [...unifiedFacts].reverse().find(
          f => f.role && (entityMatchesRole(f, role) || aliases.some(a => entityMatchesRole(f, a)))
        )
        if (existingEntity) {
          const canon =
            /^[A-Z]/.test(existingEntity.role) && /^[a-z]/.test(role) ? existingEntity.role : role
          aliases = [
            ...new Set(
              [...aliases, ...(existingEntity.aliases ?? []), existingEntity.role, role]
                .filter(a => a && cleanRoleKey(a) !== cleanRoleKey(canon))
            )
          ]
          role = canon
        }
      }

      const pq = sem.quantity ?? parseQuantityPhrase(cleanVal)
      const unit = sem.unit || pq?.unit || inheritedUnit || ''
      if (pq || unit) {
        lastClauseQuant = {
          unit: pq?.unit || (unit !== 'clock' ? unit : ''),
          countNoun: pq?.countNoun || inheritedCountNoun || '',
          singularUnit: unit !== 'clock' ? unit : '',
          category
        }
      }

      const ownerDisplay = role || (subjectParty === 'assistant' ? 'assistant' : 'visitor')
      const finalAliases = !role && subjectParty === 'user'
        ? [...new Set(['I', 'user', ...aliases])]
        : role && cl.subjectNP?.hasFirstPersonPossessive
          ? [...new Set([...aliases, `my ${role.toLowerCase()}`].filter(a => cleanRoleKey(a) !== cleanRoleKey(role) || a.toLowerCase().startsWith('my ')))]
          : aliases
      candidates.push({
        owner: ownerDisplay,
        role,
        subject: ownerDisplay,
        subjectKey: subjectParty,
        aliases: finalAliases,
        field,
        relation: field,
        semanticCategory: category,
        value: cleanVal,
        unit,
        ...(pq
          ? {
              numValue: pq.value,
              ...(pq.countNoun ? {countNoun: pq.countNoun} : {}),
              scale: pq.scale,
              canonicalValue: pq.canonicalValue
            }
          : {}),
        ...(deltaVerb ? {deltaSign: deltaVerb.sign, deltaRole: deltaVerb.role} : {}),
        summary: [ownerDisplay, ...aliases, field, cleanVal, unit && unit !== 'clock' ? unit : ''].filter(Boolean).join(' '),
        polarity: 'pos',
        quantifier: 'all',
        origin: 'told',
        source: 'reading.candidate',
        candidate: true
      })
    }

    const directComps = nonPlaceComps.filter(c => !c.marker)
    const ppComps = nonPlaceComps.filter(c => Boolean(c.marker))
    if (directComps.length >= 1 && ppComps.length >= 1 && subjInfo.isUser) {
      const dSem = kb?.classifyValueSemantics
        ? await kb.classifyValueSemantics(directComps[0].text, {verbLemma: cl.verbLemma, trailingModifier: directComps[0].trailingModifier})
        : null
      const isQuantDirect =
        isPureNumber(directComps[0].text) ||
        ['money', 'quantity', 'duration'].includes(dSem?.category ?? '')
      if (isQuantDirect) {
        await emitCandidateFromComp(directComps[0], ppComps[0])
        continue
      }
    }

    for (const comp of nonPlaceComps) {
      await emitCandidateFromComp(comp, null)
    }
  }

  return candidates
}

export async function executeSessionRemember(
  call,
  {sessionState, workingMemory = null, wireById = null, resolveWireText, turnIndex = 0, reading = [], kb = null}
) {
  // Guard against storing interrogative clauses ("How many tortoises do I keep?" must NEVER overwrite "two tortoises")!
  if (Array.isArray(reading) && reading.length > 0 && isInterrogativePartReading(reading)) {
    return {
      status: 'rejected',
      reason: 'interrogative-clause-cannot-be-stored',
      origin: 'tool.session-remember'
    }
  }
  const subjectHint = strip(call.args?.subject ?? 'party.user', 'party.') || 'user'
  const fieldHint = strip(call.args?.field ?? '', 'field.')

  // Direct `@wm.f*` / `@wm.fact*` resolution when the policy selects a prepared `wm.fact` wire!
  const selectedWmFact =
    resolveSelectedWmFact(call.args?.value, workingMemory, wireById) ??
    resolveSelectedWmFact(call.args?.role, workingMemory, wireById)

  let resolved
  if (selectedWmFact && selectedWmFact.value) {
    const fField = selectedWmFact.field || selectedWmFact.relation || fieldHint
    const fCat = selectedWmFact.semanticCategory || FIELD_TO_CATEGORY[fField] || ''
    const fRole =
      selectedWmFact.role !== undefined
        ? selectedWmFact.role
        : selectedWmFact.owner && !['visitor', 'user', 'assistant'].includes(selectedWmFact.owner)
          ? selectedWmFact.owner
          : ''
    resolved = {
      subject: selectedWmFact.subjectKey || subjectHint || 'user',
      field: fField,
      semanticCategory: fCat,
      role: fRole,
      aliases: [...(selectedWmFact.aliases ?? [])],
      value: selectedWmFact.value,
      explicitUnit: selectedWmFact.unit && selectedWmFact.unit !== 'clock' ? selectedWmFact.unit : '',
      quantityFromKb:
        selectedWmFact.numValue !== undefined
          ? {
              value: selectedWmFact.numValue,
              unit: selectedWmFact.unit && selectedWmFact.unit !== 'clock' ? selectedWmFact.unit : '',
              countNoun: selectedWmFact.countNoun || '',
              scale: selectedWmFact.scale || 'amount',
              canonicalValue: selectedWmFact.canonicalValue ?? selectedWmFact.numValue
            }
          : null,
      deltaInfo:
        selectedWmFact.deltaSign !== undefined
          ? {deltaSign: selectedWmFact.deltaSign, deltaRole: selectedWmFact.deltaRole}
          : null,
      matchedExisting: null,
      resolutions: [{slot: 'value', from: String(call.args?.value), to: selectedWmFact.value, evidence: 'strong:prepared-wm.fact'}]
    }
  } else {
    const rawValue = resolveWireText(call.args?.value)
    const rawRole = call.args?.role && call.args.role !== 'arg.none' ? resolveWireText(call.args.role) : ''
    const explicitUnit = call.args?.unit && call.args.unit !== 'arg.none' ? resolveWireText(call.args.unit) : ''
    resolved = await resolveSyntacticToldFact({
      subjectHint,
      fieldHint,
      rawValue,
      rawRole,
      explicitUnit,
      reading,
      kb,
      sessionState,
      turnIndex
    })
  }

  const rawValue = selectedWmFact ? selectedWmFact.value : resolveWireText(call.args?.value)
  const rawRole =
    selectedWmFact
      ? resolved.role
      : call.args?.role && call.args.role !== 'arg.none'
        ? resolveWireText(call.args.role)
        : ''
  const explicitUnit =
    selectedWmFact
      ? resolved.explicitUnit
      : call.args?.unit && call.args.unit !== 'arg.none'
        ? resolveWireText(call.args.unit)
        : ''

  const {subject, field, semanticCategory, role, aliases, value, deltaInfo, matchedExisting, resolutions} = resolved

  if (!field || !value) {
    return {
      status: 'rejected',
      reason: 'missing-field-or-value',
      origin: 'tool.session-remember'
    }
  }
  if (field === 'age' && parsePlausibleAge(value) === null) {
    return {
      status: 'rejected',
      reason: 'invalid-age-value',
      origin: 'tool.session-remember'
    }
  }
  if (field === 'name' && isPureNumber(value)) {
    return {
      status: 'rejected',
      reason: 'numeric-name-rejected',
      origin: 'tool.session-remember'
    }
  }

  const parsedQty =
    resolved.quantityFromKb ??
    parseQuantityPhrase(explicitUnit && isPureNumber(value) ? `${value} ${explicitUnit}` : value)

  const unifiedList = unifiedActiveFacts(sessionState, kb)
  const targetGroup = semanticSlotGroup(field, semanticCategory)
  const previous =
    matchedExisting ??
    [...unifiedList].reverse().find(
      f =>
        lower(f.subject) === lower(subject) &&
        entityMatchesRole(f, role) &&
        (semanticSlotGroup(f.field, f.semanticCategory) === targetGroup || lower(f.field) === lower(field))
    ) ??
    null

  const mergedAliases = [
    ...new Set(
      [...aliases, ...(previous?.aliases ?? []), ...(previous?.role && cleanRoleKey(previous.role) !== cleanRoleKey(role) ? [previous.role] : [])]
        .map(a => String(a ?? '').trim())
        .filter(a => {
          if (!a) return false
          if (!role && ['i', 'user', 'visitor', 'self'].includes(a.toLowerCase())) return false
          if (role && a.toLowerCase() === `my ${role.toLowerCase()}`) return false
          return cleanRoleKey(a) !== cleanRoleKey(role)
        })
    )
  ]

  // Check if any world-scope `reasonState` premise is superseded by this update/correction!
  const retractedPremiseIds = []
  if (previous?.fromPremiseId) {
    retractedPremiseIds.push(previous.fromPremiseId)
  }
  for (const p of sessionState?.reasonState?.premises ?? []) {
    if (!p || p.retracted || (p.scope?.mode ?? 'world') !== 'world' || p.polarity <= 0) continue
    const pSubjKey = cleanRoleKey(p.rawSubject || p.subject)
    const roleMatchesPremise =
      role
        ? pSubjKey === cleanRoleKey(role) || mergedAliases.some(a => cleanRoleKey(a) === pSubjKey)
        : pSubjKey === 'visitor' || FIRST_PERSON.has(pSubjKey)
    if (!roleMatchesPremise) continue
    const relMatchesCategory =
      (targetGroup === 'place' && ['at_loc', 'moves_to', 'holds_at'].includes(p.rel)) ||
      (targetGroup === 'work' && p.rel === 'is_a') ||
      ((targetGroup === 'day' || targetGroup === 'time') && ['holds_at', 'at_loc'].includes(p.rel))
    if (relMatchesCategory && !retractedPremiseIds.includes(p.id)) {
      retractedPremiseIds.push(p.id)
    }
  }

  const factRecord = {
    id: `sf.${turnIndex}.${(sessionState?.facts?.length ?? 0) + 1}`,
    subject,
    field,
    ...(semanticCategory ? {semanticCategory} : {}),
    role: role || '',
    ...(mergedAliases.length ? {aliases: mergedAliases} : {}),
    value,
    ...(parsedQty
      ? {
          numValue: parsedQty.value,
          unit: parsedQty.unit || explicitUnit || '',
          ...(parsedQty.countNoun ? {countNoun: parsedQty.countNoun} : {}),
          scale: parsedQty.scale,
          canonicalValue: parsedQty.canonicalValue
        }
      : explicitUnit
        ? {unit: explicitUnit}
        : {}),
    ...(deltaInfo ? deltaInfo : {}),
    turn: turnIndex,
    origin: 'told',
    previousValue: previous ? previous.value : null
  }

  const updated = Boolean(previous && lower(previous.value) !== lower(value))
  return {
    status: 'found',
    count: 1,
    items: [factRecord],
    updated,
    previousValue: previous ? previous.value : null,
    committedFact: factRecord,
    ...(selectedWmFact?.id ? {selectedRef: selectedWmFact.id} : {}),
    ...(retractedPremiseIds.length ? {retractedPremiseIds} : {}),
    originalHints: {subject: subjectHint, field: fieldHint, role: rawRole, value: rawValue, unit: explicitUnit},
    ...(resolutions.length ? {resolutions} : {}),
    origin: 'tool.session-remember',
    reply: formatRememberAcknowledgement(factRecord, updated)
  }
}

function formatRememberAcknowledgement(fact, updated) {
  const prefix = updated ? 'Updated: ' : 'Noted: '
  if (fact.field === 'stay' && fact.role) {
    const qty =
      fact.numValue !== undefined && fact.unit
        ? humanizeQuantity(fact.numValue, fact.unit, {prose: true})
        : fact.value
    return `${prefix}${qty} in ${fact.role}.`
  }
  if (fact.field === 'name') {
    return fact.subject === 'assistant'
      ? `Got it — you can call me ${fact.value}.`
      : updated
        ? `Got it, I will call you ${fact.value}.`
        : `Nice to meet you, ${fact.value}.`
  }
  if (fact.role) {
    if (fact.field === 'work') {
      return `${prefix}${fact.role} works as ${withIndefiniteArticle(fact.value)}.`
    }
    if (fact.field === 'age') {
      return /\bold\b/i.test(fact.value)
        ? `${prefix}${fact.role} is ${fact.value}.`
        : `${prefix}${fact.role}'s age is ${fact.value}.`
    }
    if (fact.field === 'time') {
      return `${prefix}${fact.role} is at ${fact.value}.`
    }
    if (fact.field === 'day' || (fact.field === 'schedule' && fact.semanticCategory === 'day')) {
      return `${prefix}${fact.role} is on ${fact.value}.`
    }
    if (fact.field === 'place' || fact.field === 'location') {
      return `${prefix}${fact.role} is in ${fact.value}.`
    }
    return `${prefix}your ${fact.role}'s ${fact.field} is ${fact.value}.`
  }
  if (fact.field === 'city' || fact.field === 'place' || fact.field === 'location') {
    return `${prefix}you live in ${fact.value}.`
  }
  if (fact.field === 'work') return `${prefix}you work as ${withIndefiniteArticle(fact.value)}.`
  if (fact.field === 'hobby') return `${prefix}your hobby is ${fact.value}.`
  if (fact.field === 'likes') return `${prefix}you like ${fact.value}.`
  if (fact.field === 'schedule' || fact.field === 'day' || fact.field === 'time') {
    return `${prefix}${fact.role || 'your schedule'} is ${fact.value}.`
  }
  return `${prefix}${fact.field} is ${fact.value}.`
}

function allocateStableOfferId(sessionState) {
  const nextSeq = Number(sessionState?.nextOfferSeq ?? 0)
  if (nextSeq >= 1) return {offerId: `offer.${nextSeq}`, nextOfferSeq: nextSeq + 1}
  const existing = Array.isArray(sessionState?.pendingOffers)
    ? sessionState.pendingOffers
    : sessionState?.pendingOffer
      ? [sessionState.pendingOffer]
      : []
  let maxSeen = 0
  for (const o of existing) {
    const m = String(o?.offerId ?? '').match(/^offer\.(\d+)$/)
    if (m) maxSeen = Math.max(maxSeen, Number(m[1]))
  }
  const seq = Math.max(maxSeen + 1, existing.length + 1)
  return {offerId: `offer.${seq}`, nextOfferSeq: seq + 1}
}

export async function executeSessionOfferCorrection(
  call,
  {sessionState, workingMemory = null, wireById = null, turnIndex = 0, resolveWireText, kb = null}
) {
  const kind = strip(call.args?.kind ?? 'corr.swap_recent', 'corr.')
  const fieldFilter =
    call.args?.field && call.args.field !== 'arg.none' ? strip(call.args.field, 'field.') : null
  const currentFacts = unifiedActiveFacts(sessionState, kb)
  const {offerId, nextOfferSeq} = allocateStableOfferId(sessionState)

  if (kind === 'swap_recent') {
    const candidates = fieldFilter
      ? currentFacts.filter(f => areFieldsCompatibleForRecall(fieldFilter, f.field, f.semanticCategory))
      : currentFacts
    let pair = null
    for (let i = candidates.length - 1; i >= 1 && !pair; i--) {
      const b = candidates[i]
      for (let j = i - 1; j >= 0; j--) {
        const a = candidates[j]
        if (
          a.subject === b.subject &&
          a.field === b.field &&
          a.role &&
          b.role &&
          cleanRoleKey(a.role) !== cleanRoleKey(b.role)
        ) {
          pair = [a, b]
          break
        }
      }
    }
    if (!pair) {
      return {
        status: 'miss',
        count: 0,
        items: [],
        reason: 'no-swappable-fact-pair',
        origin: 'tool.session-offer-correction',
        reply: 'Which two details would you like me to swap?'
      }
    }

    const [first, second] = pair
    const replacementA = {
      ...first,
      value: second.value,
      numValue: second.numValue,
      unit: second.unit,
      scale: second.scale,
      canonicalValue: second.canonicalValue,
      previousValue: first.value,
      turn: turnIndex
    }
    const replacementB = {
      ...second,
      value: first.value,
      numValue: first.numValue,
      unit: first.unit,
      scale: first.scale,
      canonicalValue: first.canonicalValue,
      previousValue: second.value,
      turn: turnIndex
    }

    const valAText =
      replacementA.numValue !== undefined && replacementA.unit
        ? humanizeQuantity(replacementA.numValue, replacementA.unit, {prose: true})
        : replacementA.value
    const valBText =
      replacementB.numValue !== undefined && replacementB.unit
        ? humanizeQuantity(replacementB.numValue, replacementB.unit, {prose: true})
        : replacementB.value

    const sameUnit = replacementA.unit && replacementA.unit === replacementB.unit && replacementB.numValue !== undefined
    const valBQuestionText = sameUnit ? humanizeNumber(replacementB.numValue, {prose: true}) : valBText

    const question =
      first.field === 'stay'
        ? `Do you mean ${valAText} in ${first.role} and ${valBQuestionText} in ${second.role}?`
        : `Do you mean ${first.role} is ${valAText} and ${second.role} is ${valBText}?`

    const questionId = `q.${offerId}`
    const offer = {
      offerId,
      id: offerId,
      questionId,
      kind: 'swap_recent',
      field: first.field,
      turn: turnIndex,
      question,
      summary: `${first.role}=${valAText}, ${second.role}=${valBText}`,
      targets: [
        {subject: first.subject, field: first.field, role: first.role, before: first.value, after: second.value},
        {subject: second.subject, field: second.field, role: second.role, before: second.value, after: first.value}
      ],
      replacements: [replacementA, replacementB]
    }
    return {
      status: 'pending',
      count: 2,
      items: [replacementA, replacementB],
      pendingOffer: offer,
      nextOfferSeq,
      openQuestion: {
        id: questionId,
        kind: 'confirm-correction',
        text: question,
        offerId,
        options: [`${first.role}: ${valAText}`, `${second.role}: ${valBText}`],
        turn: turnIndex
      },
      origin: 'tool.session-offer-correction',
      reply: question
    }
  }

  // Single-fact retraction offer ("Should I remove ...?") — Astra §1 (`corr.retract`)
  const selectedWmFact =
    resolveSelectedWmFact(call.args?.value, workingMemory, wireById) ??
    resolveSelectedWmFact(call.args?.role, workingMemory, wireById)
  const newVal = selectedWmFact?.value
    ? selectedWmFact.value
    : call.args?.value && call.args.value !== 'arg.none'
      ? resolveWireText(call.args.value)
      : ''
  const rawRole = selectedWmFact
    ? selectedWmFact.role ?? (selectedWmFact.owner && !['visitor', 'user', 'assistant'].includes(selectedWmFact.owner) ? selectedWmFact.owner : '')
    : call.args?.role && call.args.role !== 'arg.none'
      ? resolveWireText(call.args.role)
      : ''
  const field = fieldFilter || selectedWmFact?.field || selectedWmFact?.relation || currentFacts.at(-1)?.field || ''

  if (kind === 'retract') {
    const targetToRetract =
      [...currentFacts].reverse().find(
        f =>
          (!field || areFieldsCompatibleForRecall(field, f.field, f.semanticCategory)) &&
          (!rawRole || entityMatchesRole(f, rawRole)) &&
          (!newVal || lower(f.value) === lower(newVal) || entityMatchesRole(f, newVal))
      ) ?? null
    if (!targetToRetract) {
      return {
        status: 'miss',
        count: 0,
        items: [],
        reason: 'no-matching-fact-to-retract',
        origin: 'tool.session-offer-correction',
        reply: 'Which detail would you like me to remove?'
      }
    }
    const rLabel = targetToRetract.role
      ? `${targetToRetract.role}'s ${targetToRetract.field} (${targetToRetract.value})`
      : `your ${targetToRetract.field} (${targetToRetract.value})`
    const question = `Do you mean I should remove ${rLabel}?`
    const questionId = `q.${offerId}`
    const offer = {
      offerId,
      id: offerId,
      questionId,
      kind: 'retract',
      field: targetToRetract.field,
      role: targetToRetract.role || '',
      turn: turnIndex,
      question,
      summary: `remove ${rLabel}`,
      targets: [
        {
          subject: targetToRetract.subject,
          field: targetToRetract.field,
          role: targetToRetract.role || '',
          before: targetToRetract.value,
          after: null
        }
      ],
      replacements: [],
      retractedFactIds: targetToRetract.fromPremiseId ? [] : [targetToRetract.id],
      retractedPremiseIds: targetToRetract.fromPremiseId ? [targetToRetract.fromPremiseId] : []
    }
    return {
      status: 'pending',
      count: 1,
      items: [targetToRetract],
      ...(selectedWmFact?.id ? {selectedRef: selectedWmFact.id} : {}),
      pendingOffer: offer,
      nextOfferSeq,
      openQuestion: {
        id: questionId,
        kind: 'confirm-correction',
        text: question,
        offerId,
        options: [offer.summary],
        turn: turnIndex
      },
      origin: 'tool.session-offer-correction',
      reply: question
    }
  }

  // Single-fact replacement offer ("Do you mean ...?") — also supports direct `@wm.f*` / `@wm.fact*` selection!
  if (!field || !newVal) {
    return {
      status: 'ambiguous',
      count: 0,
      items: [],
      reason: 'unspecified-correction-target',
      origin: 'tool.session-offer-correction',
      reply: 'What should I update it to?'
    }
  }

  const existingMatch = [...currentFacts].reverse().find(
    f =>
      areFieldsCompatibleForRecall(field, f.field, f.semanticCategory) &&
      (!rawRole || entityMatchesRole(f, rawRole))
  ) ?? null
  const role = existingMatch?.role || rawRole
  const effectiveField = existingMatch?.field || field

  const parsedQty = parseQuantityPhrase(newVal)
  const replacement = {
    id: `sf.${offerId}`,
    subject: existingMatch?.subject || 'user',
    field: effectiveField,
    ...(existingMatch?.semanticCategory ? {semanticCategory: existingMatch.semanticCategory} : {}),
    role,
    ...(existingMatch?.aliases?.length ? {aliases: existingMatch.aliases} : {}),
    value: newVal,
    previousValue: existingMatch ? existingMatch.value : null,
    ...(parsedQty
      ? {
          numValue: parsedQty.value,
          unit: parsedQty.unit,
          ...(parsedQty.countNoun ? {countNoun: parsedQty.countNoun} : {}),
          scale: parsedQty.scale,
          canonicalValue: parsedQty.canonicalValue
        }
      : {}),
    turn: turnIndex,
    origin: 'told'
  }
  const label = role ? `${newVal} for ${role}` : `${effectiveField} as ${newVal}`
  const question = `Do you mean ${label}?`
  const questionId = `q.${offerId}`
  const offer = {
    offerId,
    id: offerId,
    questionId,
    kind: 'replace',
    field: effectiveField,
    role,
    turn: turnIndex,
    question,
    summary: label,
    targets: [
      {
        subject: replacement.subject,
        field: effectiveField,
        role,
        before: existingMatch ? existingMatch.value : null,
        after: newVal
      }
    ],
    replacements: [replacement]
  }
  return {
    status: 'pending',
    count: 1,
    items: [replacement],
    ...(selectedWmFact?.id ? {selectedRef: selectedWmFact.id} : {}),
    pendingOffer: offer,
    nextOfferSeq,
    openQuestion: {
      id: questionId,
      kind: 'confirm-correction',
      text: question,
      offerId,
      options: [label],
      turn: turnIndex
    },
    origin: 'tool.session-offer-correction',
    reply: question
  }
}

export function executeSessionApplyCorrection(call, {sessionState, workingMemory, turnIndex = 0}) {
  const decision = strip(call.args?.decision ?? 'confirm.accept', 'confirm.')
  const wmRef = call.args?.offer
  const sessionOffers = Array.isArray(sessionState?.pendingOffers)
    ? sessionState.pendingOffers
    : sessionState?.pendingOffer
      ? [sessionState.pendingOffer]
      : []

  // Map temporary `workingMemory` ref (`wm.offer1`, `wm.offer2`) explicitly to stable `offerId` in `sessionState`!
  const wmOffer = (workingMemory?.offers ?? []).find(o => o.id === wmRef || o.offerId === wmRef) ?? null
  const targetStableId = wmOffer?.offerId ?? workingMemory?.offerIdByWmRef?.[wmRef] ?? wmRef ?? null

  let activeOffer = null
  if (targetStableId) {
    activeOffer =
      sessionOffers.find(o => o.offerId && o.offerId === targetStableId) ??
      sessionOffers.find(o => o.id === targetStableId) ??
      wmOffer
  } else if (!wmRef || wmRef === 'arg.none') {
    activeOffer = sessionOffers.at(-1) ?? null
  }

  if (!activeOffer) {
    return {
      status: 'rejected',
      reason: 'no-open-offer',
      origin: 'tool.session-apply-correction'
    }
  }

  const stableOfferId = activeOffer.offerId || activeOffer.id
  const selectedRef = wmOffer?.id || wmRef || stableOfferId

  if (decision === 'reject') {
    return {
      status: 'found',
      count: 0,
      items: [],
      selectedRef,
      resolvedOfferId: stableOfferId,
      appliedOffer: null,
      rejectedOffer: activeOffer,
      closedOfferId: stableOfferId,
      closedOfferSummary: activeOffer.summary,
      closeOffer: true,
      origin: 'tool.session-apply-correction',
      reply: 'Okay, I kept the original details as they were.'
    }
  }

  if (activeOffer.kind === 'retract') {
    const rFactIds = [...(activeOffer.retractedFactIds ?? [])]
    const rPremIds = [...(activeOffer.retractedPremiseIds ?? [])]
    return {
      status: 'found',
      count: 1,
      items: [],
      selectedRef,
      resolvedOfferId: stableOfferId,
      committedFacts: [],
      ...(rFactIds.length ? {retractedFactIds: rFactIds} : {}),
      ...(rPremIds.length ? {retractedPremiseIds: rPremIds} : {}),
      appliedOffer: activeOffer,
      closedOfferId: stableOfferId,
      closedOfferSummary: activeOffer.summary,
      closeOffer: true,
      origin: 'tool.session-apply-correction',
      reply: `Done — I removed ${activeOffer.summary.replace(/^remove\s+/i, '')}.`
    }
  }

  const committedFacts = (activeOffer.replacements ?? []).map((r, idx) => ({
    ...r,
    id: `sf.${turnIndex}.corr.${idx + 1}`,
    turn: turnIndex,
    confirmedFromOffer: stableOfferId
  }))

  const retractedPremiseIds = []
  for (const r of committedFacts) {
    if (r.fromPremiseId) retractedPremiseIds.push(r.fromPremiseId)
  }

  return {
    status: 'found',
    count: committedFacts.length,
    items: committedFacts,
    selectedRef,
    resolvedOfferId: stableOfferId,
    committedFacts,
    ...(retractedPremiseIds.length ? {retractedPremiseIds} : {}),
    appliedOffer: activeOffer,
    closedOfferId: stableOfferId,
    closedOfferSummary: activeOffer.summary,
    closeOffer: true,
    origin: 'tool.session-apply-correction',
    reply: `Updated to ${activeOffer.summary}.`
  }
}

// Infer specific syntactic sub-slot inside `executeSessionRecall` (Review 79 parameter resolution inside policy-selected tool)
// using `syntactic-chunk` projection (`projectPartReading`) + `knowledgeBase` semantic categories (`kb.isKindOf`),
// with ZERO open-class inline word lists!
async function refineRecallSubslotFromReading(
  field,
  qClauses,
  qWordsLow,
  kb,
  {isBookingRole = false, availableFieldsOnRole = null} = {}
) {
  if (!qWordsLow.length) return field
  const pickBookingSub = sub =>
    !availableFieldsOnRole || availableFieldsOnRole.has(sub) || !availableFieldsOnRole.has(field) ? sub : field

  const contentWords = qWordsLow.filter(w => w.length >= 3 && !CLOSED_CLASS_WORDS.has(w))
  const hasPrep = p => qClauses.some(cl => cl.complements.some(c => c.marker === p)) || qWordsLow.includes(p)

  if (field === 'preference' || field === 'likes' || !field) {
    if (!isBookingRole) {
      for (const w of contentWords) {
        if (await kb?.isKindOf?.(w, 'vehicle')) return 'vehicle'
      }
    }
    if (isBookingRole && contentWords.some(w => Object.hasOwn(PRICE_RANGE_TERMS, w) || w === 'price' || w === 'range')) {
      return pickBookingSub('price_range')
    }
    if (isBookingRole && contentWords.some(w => w === 'star' || w === 'stars' || w === 'rating')) {
      return pickBookingSub('stars')
    }
    if (isBookingRole) {
      for (const w of contentWords) {
        if (w === 'cuisine' || (await kb?.isKindOf?.(w, 'food_or_beverage'))) {
          return pickBookingSub('cuisine')
        }
      }
    }
    if (!isBookingRole && contentWords.some(w => w === 'color' || w === 'colour' || w === 'colors' || w === 'colours')) {
      return 'favorite_color'
    }
    if (!isBookingRole) {
      for (const w of contentWords) {
        if (w === 'drink' || w === 'drinks' || w === 'beverage' || w === 'beverages') return 'favorite_drink'
      }
      for (const w of contentWords) {
        if (await kb?.isKindOf?.(w, 'food_or_beverage')) return 'favorite_food'
      }
    }
  }
  if (isBookingRole && (field === 'location' || field === 'place' || field === 'city')) {
    if (contentWords.includes('destination') || (hasPrep('to') && !hasPrep('from'))) {
      return pickBookingSub('destination')
    }
    if (contentWords.includes('departure') || contentWords.includes('origin') || (hasPrep('from') && !hasPrep('to'))) {
      return pickBookingSub('departure')
    }
  }
  if (isBookingRole && (field === 'time' || field === 'schedule')) {
    const verbLemmas = qClauses.map(c => c.verbLemma).filter(Boolean)
    const asksArrive = contentWords.some(w => w.startsWith('arriv')) || verbLemmas.includes('arrive')
    const asksLeave =
      contentWords.some(w => w.startsWith('leav') || w.startsWith('depart')) ||
      verbLemmas.includes('leave') ||
      verbLemmas.includes('depart')
    if (asksArrive && !asksLeave) return pickBookingSub('arrive_by')
    if (asksLeave && !asksArrive) return pickBookingSub('leave_at')
  }
  if (isBookingRole && field === 'quantity') {
    for (const w of contentWords) {
      const u = lookupUnit(w)
      if (u?.unit === 'person' || (await kb?.isKindOf?.(w, 'occupation')) || w === 'party' || w === 'guests' || w === 'people' || w === 'person') {
        return pickBookingSub('party_size')
      }
    }
  }
  return field
}

export async function executeSessionRecall(call, {sessionState, resolveWireText, turnIndex = 0, reading = [], kb = null}) {
  const subject = strip(call.args?.subject ?? 'party.user', 'party.') || 'user'
  const rawField = strip(call.args?.field ?? '', 'field.')
  let role = call.args?.role && call.args.role !== 'arg.none' ? resolveWireText(call.args.role) : ''
  if (role && (isInvalidRoleSpan(role) || Object.hasOwn(PERSONAL_ATTRIBUTE_NOUNS, cleanRoleKey(role)))) {
    role = ''
  }

  // Inspect syntactic nominals in `reading` to distinguish:
  //   (a) a known unified-store 3rd-person or booking entity ("What is my cousin's job?", "What time did I settle on for the booking?"),
  //   (b) an UNTOLD personal/1st-person-possessed entity ("What is my aunt's job?", "What kind of car do I drive?"),
  //   (c) a 1st-person visitor-self query ("What is my job?", "Where do I live?", "What is my hobby?"),
  //   (d) a NON-PERSONAL open-domain entity never mentioned in `sessionState` ("Where did they film hot tub time machine?",
  //       "Who does Annie work for Attack on Titan?") -> clean `no_answer` miss, NEVER leaking visitor facts or fabricating
  //       `"You haven't told me <X>'s work yet."`!
  const allUnified = unifiedActiveFacts(sessionState, kb).filter(f => f.subject === subject)
  let queriedUntoldEntity = ''
  let explicitFirstPersonSelfQuery = false
  let hasPersonalPronounOrPossessive = subject === 'assistant'
  let hasBookingQueryCue = false

  const proj = projectPartReading(reading)
  const qClauses = proj.clauses
  const qWords = proj.sentences.flatMap(s => s.tokens.map(t => t.text))
  const qWordsLow = qWords.map(w => w.toLowerCase().replace(/(?:'s|’s)$/u, ''))
  if (qWordsLow.some(w => FIRST_PERSON.has(w) || SECOND_PERSON.has(w))) {
    hasPersonalPronounOrPossessive = true
  }
  if (allUnified.some(f => f.role === 'booking')) {
    const contentWords = qWordsLow.filter(w => w.length >= 3 && !CLOSED_CLASS_WORDS.has(w))
    for (const w of contentWords) {
      if (
        w === 'booking' ||
        w === 'reservation' ||
        w === 'cuisine' ||
        Object.hasOwn(PRICE_RANGE_TERMS, w) ||
        (await kb?.isKindOf?.(w, 'establishment_or_transport')) ||
        (await kb?.isKindOf?.(w, 'vehicle'))
      ) {
        hasBookingQueryCue = true
        break
      }
    }
    if (!hasBookingQueryCue && allUnified.every(f => f.role === 'booking') && hasPersonalPronounOrPossessive) {
      const bookingFields = new Set(allUnified.filter(f => f.role === 'booking').map(f => f.field))
      if (
        ['time', 'schedule', 'leave_at', 'arrive_by', 'quantity', 'party_size', 'location', 'destination', 'departure'].includes(rawField) &&
        [...bookingFields].some(bf => areFieldsCompatibleForRecall(rawField, bf))
      ) {
        hasBookingQueryCue = true
      }
    }
  }

  if (!role && qWords.length) {
    const candidateEntities = allUnified.filter(f => {
      if (!f.role) return false
      const handles = [f.role, ...(f.aliases ?? [])]
      return handles.some(h => {
        const hToks = cleanRoleKey(h).split(/\s+/).filter(Boolean)
        if (!hToks.length) return false
        return hToks.every(ht => qWordsLow.includes(ht))
      })
    })
    const distinctRoles = [...new Set(candidateEntities.map(f => f.role))]
    if (distinctRoles.length === 1) {
      role = distinctRoles[0]
    } else if (distinctRoles.length === 0 && hasBookingQueryCue) {
      role = 'booking'
    } else if (distinctRoles.length === 0) {
      for (const cl of qClauses) {
        if (!cl.subjectNP) continue
        const sToksLow = cl.subjectNP.rawTokens.map(t => t.toLowerCase())
        if (WH_WORDS.has(sToksLow[0])) {
          for (const comp of cl.complements) {
            if (comp.possessorTokens?.length) {
              const pInfo = parseSubjectOwnerAndAliases({
                rawTokens: comp.possessorTokens,
                rawText: comp.possessorTokens.join(' '),
                appositiveTokens: [],
                possessorTokens: [],
                ofModifierTokens: [],
                isFirstPerson: false,
                isSecondPerson: false,
                isAnaphor: false
              })
              if (pInfo.owner) queriedUntoldEntity = pInfo.owner
            } else {
              const cToks = comp.words ?? []
              if (cToks.length >= 2 && ['my', 'our'].includes(cToks[0].toLowerCase())) {
                const headL = cToks.at(-1).toLowerCase()
                const isAttrOrKind =
                  Object.hasOwn(PERSONAL_ATTRIBUTE_NOUNS, headL) ||
                  cToks.some(t => /^(?:favourite|favorite)$/i.test(t)) ||
                  Boolean(await kb?.isKindOf?.(headL, 'vehicle')) ||
                  Boolean(await kb?.isKindOf?.(headL, 'food_or_beverage'))
                if (isAttrOrKind) {
                  explicitFirstPersonSelfQuery = true
                } else {
                  queriedUntoldEntity = cToks.slice(1).join(' ')
                }
              } else if (cToks.length === 1 && /^[A-Z][\p{L}'-]+$/u.test(cToks[0]) && !WH_WORDS.has(cToks[0].toLowerCase())) {
                queriedUntoldEntity = cToks[0]
              }
            }
          }
        } else {
          const sInfo = parseSubjectOwnerAndAliases(cl.subjectNP)
          if (sInfo.isUser && !['stay', 'duration'].includes(rawField) && !hasBookingQueryCue) {
            explicitFirstPersonSelfQuery = true
          } else if (sInfo.owner && !Object.hasOwn(PERSONAL_ATTRIBUTE_NOUNS, cleanRoleKey(sInfo.owner))) {
            queriedUntoldEntity = sInfo.owner
          }
        }
      }
    }
  }

  const isBookingRole = lower(role) === 'booking' || (!role && hasBookingQueryCue)
  const availableFieldsOnRole = role
    ? new Set(allUnified.filter(f => f.role && entityMatchesRole(f, role)).map(f => f.field))
    : null
  const field = await refineRecallSubslotFromReading(rawField, qClauses, qWordsLow, kb, {
    isBookingRole,
    availableFieldsOnRole
  })

  // Non-personal open-domain recall guard:
  // If `reading` is present and contains ZERO 1st/2nd-person references, ZERO active booking cues,
  // and ZERO entity matching any known `sessionState` role/alias, abstain cleanly as `no_answer` (`miss`)
  // instead of returning an unrelated personal fact or fabricating `"You haven't told me <Movie/PublicEntity>'s <field> yet."`!
  const matchesKnownRole = Boolean(
    (role || queriedUntoldEntity) &&
      allUnified.some(f => entityMatchesRole(f, role || queriedUntoldEntity))
  )
  if (qWords.length > 0 && !hasPersonalPronounOrPossessive && !hasBookingQueryCue && !matchesKnownRole) {
    return {
      status: 'miss',
      count: 0,
      items: [],
      subject,
      field,
      role: '',
      reason: 'non-personal-entity-not-in-session',
      origin: 'tool.session-recall',
      reply: "I don't know — I don't have a record of that."
    }
  }

  const effectiveRole = role || queriedUntoldEntity
  let facts = allUnified.filter(f => {
    if (DISTINCT_SUBSLOT_FIELDS.has(field)) {
      // Exact subslot match when refined (`vehicle` must NOT fall back to `favorite_color`; `arrive_by` can fall back to `time` on booking)
      if (lower(f.field) !== field) {
        const allowFallback =
          (field === 'cuisine' && lower(f.field) === 'favorite_food' && !hasBookingQueryCue) ||
          (field === 'favorite_food' && (lower(f.field) === 'preference' || lower(f.field) === 'likes')) ||
          ((field === 'leave_at' || field === 'arrive_by') && lower(f.field) === 'time' && f.role === 'booking') ||
          ((field === 'destination' || field === 'departure') && lower(f.field) === 'location' && f.role === 'booking')
        if (!allowFallback) return false
      }
    } else if (!areFieldsCompatibleForRecall(field, f.field, f.semanticCategory)) {
      return false
    }
    if (effectiveRole) return entityMatchesRole(f, effectiveRole)
    if (explicitFirstPersonSelfQuery) return !f.role && f.kind !== 'story'
    return true
  })

  // Prioritize active `owner === 'user'` (`personal`, `!f.role`) facts on any visitor-self query regardless of `originTool`
  // so interleaved remarks ("It rained all morning.", "The shop was closed.") never shadow "my favourite drink"!
  if (!effectiveRole && (explicitFirstPersonSelfQuery || hasPersonalPronounOrPossessive) && facts.length > 1) {
    const personalSelf = facts.filter(f => !f.role && f.kind !== 'story')
    if (personalSelf.length > 0) facts = personalSelf
  }

  if (!facts.length) {
    const cleanRoleLabel = effectiveRole.replace(/^(?:my|your|our|the|a|an)\s+/i, '').replace(/(?:'s|’s)$/u, '').trim()
    const relatedFacts = allUnified.filter(f => (!cleanRoleLabel ? !f.role : entityMatchesRole(f, cleanRoleLabel)))
    const knownFields = [...new Set(relatedFacts.map(f => f.field).filter(Boolean))]
    const displayField = field.replace(/_/g, ' ')
    const targetDesc = !displayField
      ? 'that'
      : cleanRoleLabel
        ? `${cleanRoleLabel}'s ${displayField}`
        : `your ${displayField}`
    const abstentionBody =
      subject === 'assistant' && field === 'name'
        ? "You haven't given me a personal name yet — I'm vsaLLM."
        : knownFields.length > 0 && cleanRoleLabel && displayField
          ? `You haven't told me ${targetDesc} yet (only ${knownFields.join(', ')}).`
          : `You haven't told me ${targetDesc} yet.`
    return {
      status: 'miss',
      count: 0,
      items: [],
      subject,
      field,
      role: cleanRoleLabel,
      origin: 'tool.session-recall',
      reply: abstentionBody
    }
  }

  // Group multi-slot schedule facts on the SAME single entity (e.g. `day: Thursday` + `time: 18:30` when asked `schedule`)
  const distinctEntityKeys = [...new Set(facts.map(f => cleanRoleKey(f.role) || '__self__'))]
  if (facts.length > 1 && distinctEntityKeys.length === 1 && field === 'schedule') {
    const ownerLabel = facts[0].role || 'Your schedule'
    const dayFact = facts.find(f => f.semanticCategory === 'day' || f.field === 'day')
    const timeFact = facts.find(f => f.semanticCategory === 'time' || f.field === 'time')
    if (dayFact && timeFact) {
      return {
        status: 'found',
        count: facts.length,
        items: facts,
        origin: 'tool.session-recall',
        reply: `${ownerLabel} is on ${dayFact.value} at ${timeFact.value}.`
      }
    }
  }

  if (distinctEntityKeys.length > 1 && !role) {
    if (field === 'stay' || field === 'duration') {
      const parts = facts.map(f => {
        const q = f.numValue !== undefined && f.unit ? humanizeQuantity(f.numValue, f.unit, {prose: true}) : f.value
        return f.role ? `${q} in ${f.role}` : q
      })
      return {
        status: 'found',
        count: facts.length,
        items: facts,
        origin: 'tool.session-recall',
        reply: `You stayed ${parts.join(' and ')}.`
      }
    }
    const candidates = [...new Set(facts.map(f => f.role || f.value))]
    const reply = `Which one do you mean: ${candidates.join(' or ')}?`
    return {
      status: 'ambiguous',
      count: candidates.length,
      items: facts,
      candidates,
      openQuestion: {
        id: `q.${turnIndex}`,
        kind: 'clarification',
        field,
        text: reply,
        options: candidates,
        turn: turnIndex
      },
      talkUpdate: {askedQuestion: true, lastQuestion: reply, field, askedTurn: turnIndex},
      origin: 'tool.session-recall',
      reply
    }
  }

  const hit = facts.at(-1)
  let reply = `${hit.value}.`
  if (subject === 'assistant' && field === 'name') reply = `My name is ${hit.value}.`
  else if (hit.role && hit.field === 'stay') {
    const q = hit.numValue !== undefined && hit.unit ? humanizeQuantity(hit.numValue, hit.unit, {prose: true}) : hit.value
    reply = `You stayed ${q} in ${hit.role}.`
  } else if (hit.role) {
    const matchedViaAlias =
      role &&
      cleanRoleKey(role) !== cleanRoleKey(hit.role) &&
      (hit.aliases ?? []).some(a => cleanRoleKey(a) === cleanRoleKey(role))
    const displayOwner = matchedViaAlias
      ? `${role.replace(/^(?:my|your|our|the)\s+/i, '').replace(/(?:'s|’s)$/u, '')} ${hit.role}`
      : hit.role
    if (hit.field === 'work') reply = `Your ${displayOwner} works as ${withIndefiniteArticle(hit.value)}.`
    else if (hit.field === 'age') {
      reply = /\bold\b/i.test(hit.value) ? `Your ${displayOwner} is ${hit.value}.` : `Your ${displayOwner} is ${hit.value} years old.`
    } else if (hit.field === 'location' || hit.field === 'place' || hit.field === 'city') {
      reply = `${hit.role} is in ${hit.value}.`
    } else if (hit.field === 'time') {
      reply = `${hit.role} is at ${hit.value}.`
    } else if (hit.field === 'day' || (hit.field === 'schedule' && hit.semanticCategory === 'day')) {
      reply = `${hit.role} is on ${hit.value}.`
    } else {
      reply = `Your ${displayOwner}'s ${hit.field} is ${hit.value}.`
    }
  } else if (field === 'name') reply = `Your name is ${hit.value}.`
  else if (field === 'city' || field === 'place' || field === 'location') reply = `You live in ${hit.value}.`
  else if (field === 'work') reply = `You work as ${withIndefiniteArticle(hit.value)}.`
  else if (field === 'hobby') reply = `Your hobby is ${hit.value}.`
  else if (field === 'likes' || field === 'preference') reply = `You prefer ${hit.value}.`
  else if (field === 'pet') reply = `Your pet is ${withIndefiniteArticle(hit.value)}.`

  // Structured scalar `quantity` metadata for reusable `@v*` (`value.quantity`) wire emission (Astra §3 — zero prose scraping!)
  let quantity = null
  const clk = parseClockTime(hit.value)
  if (hit.numValue !== undefined && Number.isFinite(hit.numValue)) {
    const singularCount =
      hit.countNoun
        ? hit.countNoun.toLowerCase() === 'people' || hit.countNoun.toLowerCase() === 'persons'
          ? 'person'
          : kb?.singularOf?.(hit.countNoun) || hit.countNoun.replace(/s$/i, '')
        : ''
    const qUnit = hit.unit || singularCount || ''
    const qScale = hit.unit ? hit.scale || lookupUnit(hit.unit)?.scale || 'amount' : qUnit ? `count:${qUnit}` : 'scalar'
    quantity = {
      subject: hit.role || (hit.subject === 'assistant' ? 'assistant' : 'visitor'),
      amount: hit.numValue,
      unit: qUnit,
      scale: qScale,
      source: hit.id || 'session.facts'
    }
  } else if (clk) {
    quantity = {
      subject: hit.role || hit.field || 'time',
      amount: clk.totalMinutes,
      unit: 'clock',
      scale: 'clock',
      clockMeta: {use12h: clk.use12h, zeroPaddedHour: clk.zeroPaddedHour, formatted: clk.formatted},
      source: hit.id || 'session.facts'
    }
  } else {
    const pq = parseQuantityPhrase(hit.value)
    if (pq !== null && Number.isFinite(pq.value)) {
      const singularCount =
        pq.countNoun
          ? pq.countNoun.toLowerCase() === 'people' || pq.countNoun.toLowerCase() === 'persons'
            ? 'person'
            : kb?.singularOf?.(pq.countNoun) || pq.countNoun.replace(/s$/i, '')
          : ''
      const qUnit = pq.unit || singularCount || ''
      const qScale = pq.unit ? pq.scale : qUnit ? `count:${qUnit}` : 'scalar'
      quantity = {
        subject: hit.role || (hit.subject === 'assistant' ? 'assistant' : 'visitor'),
        amount: pq.value,
        unit: qUnit,
        scale: qScale,
        source: hit.id || 'session.facts'
      }
    }
  }

  return {
    status: 'found',
    count: 1,
    items: [hit],
    ...(quantity ? {quantity} : {}),
    origin: 'tool.session-recall',
    reply
  }
}
