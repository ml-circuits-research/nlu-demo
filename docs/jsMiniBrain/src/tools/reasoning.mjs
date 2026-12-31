// Tool Family 3: Symbolic Reasoning & Unit-Converting Calculator (`src/tools/reasoning.mjs`).
// Implements `tool.reason-scope`, `tool.reason-assert`, `tool.reason-kb`, `tool.reason-query`, `tool.reason-calc`.
// Hypothetical/scoped premises live strictly inside `reasonState` (never mutating confirmed visitor session facts!).
// Browser-bundleable: zero node: imports, zero diagram/proof-graph logic.

import {canonicalTerm, termForms, normalizeTerm, emptyCommonsense} from '../kb/commonsense.mjs'
import {
  parseQuantityPhrase,
  parseFractionPhrase,
  parsePercentagePhrase,
  parseMultiplierPhrase,
  parseEntityDesignator,
  parseNumberToken,
  parseClockTime,
  formatClockMinutes,
  convertQuantity,
  humanizeQuantity,
  humanizeNumber,
  lookupUnit,
  comparativeOf,
  extractComparativeMorph
} from '../kb/units.mjs'
import {
  lookupComparativeAxis,
  lookupKinshipTerm,
  inferKinshipClosure,
  canonicalizeSpatialEntity,
  lookupSpatialRelation,
  inferSpatialClosure,
  parseNarrativeTimeAnchor
} from '../kb/lexicon.mjs'
import {ANAPHOR_WORDS, WH_WORDS, INDEFINITES, SHELL_HEADS, FIRST_PERSON} from '../kb/grammar.mjs'
import {lemmatiseWord} from '../vendor/nlu/morph.mjs'
import {activeDeclaredEntities} from '../cognitive/state.mjs'
import {getActiveDeductionEngine, projectPremisesToTypedAtoms} from '../cognitive/deduction-strategy.mjs'
import {
  detectSentenceAct,
  extractReadingClauses,
  extractConjunctiveRulesFromReading,
  extractEmbeddedKinshipRelations,
  extractFramingAndRelationalTarget,
  projectPartReading
} from '../cognitive/reading.mjs'
import {get} from '../vsa/wires.mjs'
import {projectFactsAsPremises, activeSessionFacts} from './session-facts.mjs'

export const WEIGHT_VALUES = Object.freeze({
  all: 1.0,
  most: 0.85,
  likely: 0.70,
  even: 0.50,
  some: 0.35,
  rarely: 0.15,
  never: 0.0
})

const TIER_RANK = Object.freeze({session: 3, knowledge: 2, commonsense: 1})
const edgeTier = e => (e?.isUserPersonal ? 4 : TIER_RANK[e?.origin] ?? 1)
const NON_UNIVERSAL_WEIGHTS = new Set(['some', 'most', 'likely', 'even', 'rarely'])

const stripPrefix = (val, prefix) => {
  const s = String(val ?? '')
  return s.startsWith(prefix) ? s.slice(prefix.length) : s
}
const stripPrefixes = val => {
  const s = String(val ?? '')
  for (const p of ['rel.', 'mod.', 'wt.', 'scope.', 'kbdom.', 'rop.', 'rout.', 'calcop.']) {
    if (s.startsWith(p)) return s.slice(p.length)
  }
  return s
}

export function emptyReasonState() {
  return {
    premises: [],
    premiseKeys: [],
    scope: {mode: 'world', agent: null, anchor: null},
    kb: [],
    nextId: 1,
    lastSubject: null,
    verdicts: {},
    values: {}
  }
}

export function ensureReasonState(state) {
  const r = state?.reasonState ?? state?.reason ?? state
  if (!r || !Array.isArray(r.premises)) return emptyReasonState()
  return {
    premises: r.premises,
    premiseKeys: Array.isArray(r.premiseKeys) ? r.premiseKeys : r.premises.map(p => p.key).filter(Boolean),
    scope: r.scope ?? {mode: 'world', agent: null, anchor: null},
    kb: Array.isArray(r.kb) ? r.kb : [],
    nextId: Number(r.nextId ?? r.premises.length + 1) || 1,
    lastSubject: r.lastSubject ?? null,
    verdicts: {...(r.verdicts ?? {})},
    values: {...(r.values ?? {})}
  }
}

function normalizeModality(modArg) {
  const m = stripPrefix(modArg, 'mod.')
  switch (m) {
    case 'neg': return {modality: 'neg', polarity: -1, deontic: null, alethic: null}
    case 'must': return {modality: 'must', polarity: 1, deontic: 'must', alethic: null}
    case 'may': return {modality: 'may', polarity: 1, deontic: 'may', alethic: null}
    case 'must_not': return {modality: 'must_not', polarity: -1, deontic: 'must_not', alethic: null}
    case 'can': return {modality: 'can', polarity: 1, deontic: null, alethic: 'can'}
    case 'cannot': return {modality: 'cannot', polarity: -1, deontic: null, alethic: 'cannot'}
    case 'always': return {modality: 'always', polarity: 1, deontic: null, alethic: 'always'}
    default: return {modality: 'pos', polarity: 1, deontic: null, alethic: null}
  }
}

function parseWeight(weightArg, rawObj = '') {
  const w = stripPrefix(weightArg, 'wt.')
  if (w === 'explicit_pct') {
    const m = String(rawObj ?? '').trim().match(/^(\d+(?:\.\d+)?)\s*%?$/)
    if (m) {
      const n = Number(m[1])
      return {label: 'explicit_pct', value: Math.max(0, Math.min(1, n > 1 ? n / 100 : n))}
    }
    return {label: 'explicit_pct', value: 0.5}
  }
  return {label: Object.hasOwn(WEIGHT_VALUES, w) ? w : 'all', value: WEIGHT_VALUES[w] ?? 1.0}
}

function canonicalComparative(rawProp, rel = 'more_than') {
  const clean = normalizeTerm(rawProp ?? '')
  const info = lookupComparativeAxis(clean, rel)
  return {
    axis: info.primaryAxis,
    axes: info.axes,
    sign: info.sign,
    signByAxis: info.signByAxis,
    label: info.label || clean,
    inverse: info.inverse
  }
}

function premiseKeyOf(p) {
  const sc = p.scope ?? {mode: 'world', agent: null, anchor: null}
  return [
    sc.mode ?? 'world',
    normalizeTerm(sc.agent ?? ''),
    normalizeTerm(sc.anchor ?? ''),
    p.rel,
    p.polarity,
    p.weight ?? 1,
    normalizeTerm(p.subject ?? ''),
    normalizeTerm(p.object ?? ''),
    normalizeTerm(p.prop ?? ''),
    Array.isArray(p.antecedents) ? p.antecedents.map(normalizeTerm).sort().join('&') : '',
    normalizeTerm(p.targetEntity ?? '')
  ].join('|')
}

export function applyReasonScope(reasonState, args) {
  const rs = ensureReasonState(reasonState)
  const mode = stripPrefix(args.mode ?? 'scope.world', 'scope.') || 'world'
  const agent = args.agent ? canonicalTerm(args.agent) : null
  const anchor = args.anchor != null && String(args.anchor).trim() ? String(args.anchor).trim().toLowerCase() : null
  return {...rs, scope: {mode, agent, anchor}}
}

export function applyReasonAssert(reasonState, args, {cs = emptyCommonsense(), turn = 0} = {}) {
  const rs = ensureReasonState(reasonState)
  const rel = stripPrefix(args.rel, 'rel.')
  const mod = normalizeModality(args.polarity)
  let rawSubj = String(args.subject ?? '').trim()
  const rawObj = String(args.object ?? '').trim()
  const rawProp = String(args.prop ?? '').trim()
  if (ANAPHOR_WORDS.has(rawSubj.toLowerCase()) && rs.lastSubject) {
    rawSubj = rs.lastSubject
  }
  const inferredRuleQuant =
    args.ruleQuantifier ||
    (/^no\s+/i.test(rawSubj) ? 'no' : /^(?:all|every|each|any)\s+/i.test(rawSubj) ? 'all' : null)
  const cleanSubjDisplay =
    rawSubj.replace(/^(?:the|a|an|all|every|each|any|no)\s+/i, '').trim() || rawSubj
  let cleanObjDisplay = rawObj.replace(/^(?:the|a|an|to|with)\s+/i, '').trim() || rawObj

  // Extract optional numeric edge weight on `connected_to` ("node 1 with weight 4" or prop="weight 4" / "4")
  let edgeWeight = null
  if (rel === 'connected_to') {
    const inlineW = cleanObjDisplay.match(/^(.+?)\s+with\s+(?:a\s+)?(?:weight|cost|length|distance)(?:\s+of)?\s+([+-]?\d+(?:\.\d+)?)$/i)
    if (inlineW) {
      cleanObjDisplay = inlineW[1].trim()
      edgeWeight = Number(inlineW[2])
    }
    if (edgeWeight === null && rawProp) {
      const propW = rawProp.match(/^(?:(?:with\s+)?(?:weight|cost|length|distance)(?:\s+of)?\s+)?([+-]?\d+(?:\.\d+)?)$/i)
      if (propW) edgeWeight = Number(propW[1])
    }
  }

  const timeAnchor =
    ['moves_to', 'at_loc', 'holds_at'].includes(rel)
      ? parseNarrativeTimeAnchor(rawProp) || parseNarrativeTimeAnchor(args.scope?.anchor || rs.scope?.anchor || '')
      : null

  const weightInfo = parseWeight(args.weight, cleanObjDisplay)
  const subject = canonicalTerm(cleanSubjDisplay, cs?.terms)
  const object = canonicalTerm(cleanObjDisplay, cs?.terms)
  if (!subject || !object) return {reason: rs, added: false, duplicate: false}

  const comp = rel === 'more_than' || rel === 'less_than' ? canonicalComparative(rawProp, rel) : null
  const polarity = weightInfo.label === 'never' ? -1 : mod.polarity
  const scope = {...(args.scope ?? rs.scope ?? {mode: 'world', agent: null, anchor: null})}
  const isDefault = scope.mode === 'default_rule' || weightInfo.label === 'most' || weightInfo.label === 'likely'

  // Detect explicit or inline conjunctive antecedents ("All green, cold things are red", `subject="green", prop="cold"`)
  let antecedents = null
  if (Array.isArray(args.antecedents) && args.antecedents.length >= 1) {
    antecedents = [
      ...new Set(
        args.antecedents
          .map(a => {
            const rawA = String(a ?? '').trim()
            const isNegA = rawA.startsWith('!not:')
            const cleanA = canonicalTerm(isNegA ? rawA.slice(5).trim() : rawA, cs?.terms)
            return cleanA ? (isNegA ? `!not:${cleanA}` : cleanA) : ''
          })
          .filter(Boolean)
      )
    ]
  } else if (
    (rel === 'has_prop' || rel === 'implies' || rel === 'is_a') &&
    /,|\s+and\s+/i.test(cleanSubjDisplay)
  ) {
    let coreSubj = cleanSubjDisplay.replace(/^(?:all|every|each|any|no)\s+/i, '').trim()
    const toks = coreSubj.split(/\s+/)
    const tailLow = toks.at(-1)?.toLowerCase() ?? ''
    if (toks.length >= 2 && (INDEFINITES.has(tailLow) || SHELL_HEADS.has(tailLow) || tailLow === 'people' || tailLow === 'person' || tailLow === 'entity' || tailLow === 'entities' || tailLow === 'object' || tailLow === 'objects')) {
      coreSubj = toks.slice(0, -1).join(' ')
    }
    const splitAnts = coreSubj
      .split(/\s*(?:,|\band\b)\s*/i)
      .map(a => canonicalTerm(a.trim(), cs?.terms))
      .filter(Boolean)
    if (splitAnts.length >= 2) antecedents = [...new Set(splitAnts)]
  } else if (
    (rel === 'implies' || rel === 'has_prop') &&
    rawProp &&
    !comp &&
    !lookupKinshipTerm(rawProp) &&
    !lookupSpatialRelation(rawProp) &&
    !['age', 'before', 'after', 'directed', 'one_way', 'kinship', 'spatial'].includes(rawProp.toLowerCase()) &&
    !/^[A-Z]/.test(cleanSubjDisplay)
  ) {
    const a1 = canonicalTerm(stripGenericRuleSubject(cleanSubjDisplay), cs?.terms)
    const a2 = canonicalTerm(rawProp, cs?.terms)
    if (a1 && a2 && a1 !== a2) antecedents = [a1, a2]
  }

  const targetEntity = args.targetEntity ? canonicalTerm(String(args.targetEntity).trim(), cs?.terms) : null
  const premSpatial =
    rel === 'at_loc' && rawProp ? lookupSpatialRelation(rawProp) : null
  const premSpatialTarget =
    rel === 'at_loc' ? canonicalizeSpatialEntity(cleanObjDisplay) : ''

  const premise = {
    id: 'p' + rs.nextId,
    rel,
    ...(inferredRuleQuant ? {ruleQuantifier: inferredRuleQuant} : {}),
    ...(args.existentialObj ? {existentialObj: true} : {}),
    ...(args.binaryRel ? {binaryRel: String(args.binaryRel), binarySubj: String(args.binarySubj || cleanSubjDisplay), binaryObj: String(args.binaryObj || cleanObjDisplay)} : {}),
    ...(Array.isArray(args.relativeClauses) && args.relativeClauses.length ? {relativeClauses: args.relativeClauses} : {}),
    modality: mod.modality,
    deontic: mod.deontic,
    alethic: mod.alethic,
    polarity,
    weight: weightInfo.value,
    weightLabel: weightInfo.label,
    subject,
    rawSubject: cleanSubjDisplay,
    object,
    rawObject: cleanObjDisplay,
    ...(Number.isFinite(edgeWeight) ? {edgeWeight} : {}),
    ...(timeAnchor ? {timeAnchor} : {}),
    ...(args.fromGender ? {fromGender: args.fromGender} : {}),
    ...(args.toGender ? {toGender: args.toGender} : {}),
    ...(antecedents?.length ? {antecedents} : {}),
    ...(args.antecedentFreeVar ? {antecedentFreeVar: true} : {}),
    ...(targetEntity ? {targetEntity, rawTargetEntity: String(args.targetEntity).trim()} : {}),
    ...(comp
      ? {
          prop: comp.label || rawProp,
          compAxis: comp.axis,
          compAxes: comp.axes,
          compDir: comp.sign,
          compSignByAxis: comp.signByAxis
        }
      : rawProp && !antecedents && edgeWeight === null
        ? {prop: canonicalTerm(rawProp, cs?.terms) || rawProp}
        : {}),
    scope,
    isDefault,
    origin: 'session',
    source: 'session.premise',
    turn: Number(turn) || 0,
    order: rs.nextId
  }
  premise.key = premiseKeyOf(premise)
  const isChronologicalFluent = rel === 'moves_to' || rel === 'holds_at'
  if (!isChronologicalFluent && rs.premiseKeys.includes(premise.key)) {
    return {reason: rs, added: false, premise, duplicate: true}
  }
  if (isChronologicalFluent) {
    const latestSameFluent = [...rs.premises]
      .reverse()
      .find(p => p && !p.retracted && p.rel === rel && p.subject === subject && (p.scope?.mode ?? 'world') === (scope.mode ?? 'world'))
    if (latestSameFluent && latestSameFluent.key === premise.key) {
      return {reason: rs, added: false, premise, duplicate: true}
    }
  }
  let basePremises = rs.premises
  const extractPremiseSpatialKey = p => {
    if (!p || p.rel !== 'at_loc') return null
    const pSp = p.prop ? lookupSpatialRelation(p.prop) : null
    if (!pSp) return null
    const pTarget = canonicalizeSpatialEntity(p.rawObject || p.object || '')
    return {
      from: canonicalizeSpatialEntity(p.rawSubject || p.subject).toLowerCase(),
      to: pTarget.toLowerCase(),
      dir: pSp.canonical
    }
  }

  // Negative world-scope assertion retracts ONLY exact matching directional/relational positive premises (ZERO `.includes()` substring match!)
  // Note: chronological event transitions (`holds_at(item, agent, neg)` = dropped, `at_loc(agent, room, neg)` = left room) are narrative steps, not retractions!
  const isNarrativeFluentTransition = rel === 'holds_at' || rel === 'moves_to' || (rel === 'at_loc' && !premSpatial)
  if (polarity < 0 && scope.mode === 'world' && !isNarrativeFluentTransition) {
    const sSpat = canonicalizeSpatialEntity(cleanSubjDisplay).toLowerCase()
    const oSpat = premSpatialTarget ? premSpatialTarget.toLowerCase() : canonicalizeSpatialEntity(cleanObjDisplay).toLowerCase()
    basePremises = basePremises.map(p => {
      if (!p || p.retracted || p.polarity <= 0 || (p.scope?.mode ?? 'world') !== 'world' || p.rel !== rel) return p
      if (premSpatial) {
        const pk = extractPremiseSpatialKey(p)
        if (!pk) return p
        const exactSame = pk.from === sSpat && pk.to === oSpat && pk.dir === premSpatial.canonical
        const exactInv = Boolean(premSpatial.inverse && pk.from === oSpat && pk.to === sSpat && pk.dir === premSpatial.inverse)
        return exactSame || exactInv ? {...p, retracted: true, supersededBy: premise.id} : p
      }
      const exactNonSpatial = p.subject === subject && p.object === object && String(p.prop || '') === String(premise.prop || '')
      return exactNonSpatial ? {...p, retracted: true, supersededBy: premise.id} : p
    })
  }

  // Mark earlier positive world-scope `made_of`/`at_loc`/`holds_at` premises `superseded: true` rather than deleting them
  // so deductive state sees the latest fluent while temporal/belief solvers retain the full chronological history!
  // Note: 2D directional spatial relations (`A left of B` + `A above B` + `A left of BB`) hold simultaneously and do NOT supersede orthogonal/other edges!
  if (polarity > 0 && scope.mode === 'world' && (rel === 'made_of' || rel === 'at_loc' || rel === 'holds_at') && !premSpatial) {
    basePremises = basePremises.map(p => {
      if (p.turn < premise.turn && p.polarity > 0 && p.scope?.mode === 'world' && p.rel === rel && p.subject === subject) {
        if (rel === 'at_loc' && extractPremiseSpatialKey(p)) return p
        return {...p, superseded: true}
      }
      return p
    })
  }
  const nextSubj = !ANAPHOR_WORDS.has(cleanSubjDisplay.toLowerCase()) ? cleanSubjDisplay : rs.lastSubject
  return {
    reason: {
      ...rs,
      premises: [...basePremises, premise],
      premiseKeys: [...basePremises.map(p => p.key), premise.key],
      nextId: rs.nextId + 1,
      lastSubject: nextSubj
    },
    added: true,
    premise,
    duplicate: false
  }
}

export function applyReasonKb(reasonState, args, {cs = emptyCommonsense()} = {}) {
  const rs = ensureReasonState(reasonState)
  const domain = stripPrefix(args.domain ?? 'kbdom.general', 'kbdom.')
  const rel = stripPrefix(args.rel ?? 'rel.is_a', 'rel.')
  const rawSubj = String(args.subject ?? '').trim()
  const subject = canonicalTerm(rawSubj, cs?.terms)
  const matches = cs.lookup(subject, rel === 'none' ? null : rel).slice(0, 24)
  const entry = {domain, subject, rel, count: matches.length, triples: matches}
  const key = `${domain}|${subject}|${rel}`
  const exists = rs.kb.some(k => `${k.domain}|${k.subject}|${k.rel}` === key)
  const nextSubj = rawSubj && !ANAPHOR_WORDS.has(rawSubj.toLowerCase()) ? rawSubj : rs.lastSubject
  return {
    reason: {...rs, kb: exists ? rs.kb : [...rs.kb, entry], lastSubject: nextSubj},
    entry,
    matches
  }
}

function sameTerm(a, b, cs) {
  const fa = new Set(termForms(a))
  for (const fb of termForms(b)) if (fa.has(fb)) return true
  const ca = canonicalTerm(a, cs?.terms)
  const cb = canonicalTerm(b, cs?.terms)
  return Boolean(ca && cb && ca === cb)
}

function isSubkind(sub, sup, cs, maxHops = 4) {
  const start = canonicalTerm(sub, cs?.terms)
  const target = canonicalTerm(sup, cs?.terms)
  if (!start || !target) return false
  if (start === target || sameTerm(start, target, cs)) return true
  const q = [{term: start, d: 0}]
  const seen = new Set([start])
  while (q.length) {
    const cur = q.shift()
    if (cur.d >= maxHops) continue
    for (const e of cs?.bySubject?.get(cur.term) ?? []) {
      if (e.rel !== 'is_a' || e.polarity <= 0) continue
      const next = canonicalTerm(e.object, cs?.terms)
      if (!next || seen.has(next)) continue
      if (next === target || sameTerm(next, target, cs)) return true
      seen.add(next)
      q.push({term: next, d: cur.d + 1})
    }
  }
  return false
}

function sameLeafPlaceKind(a, b, cs) {
  if (sameTerm(a, b, cs)) return false
  const ca = canonicalTerm(a, cs?.terms)
  const cb = canonicalTerm(b, cs?.terms)
  if (!ca || !cb) return false
  return (
    (isSubkind(ca, 'room', cs, 3) && isSubkind(cb, 'room', cs, 3)) ||
    (isSubkind(ca, 'city', cs, 3) && isSubkind(cb, 'city', cs, 3)) ||
    (isSubkind(ca, 'country', cs, 3) && isSubkind(cb, 'country', cs, 3))
  )
}

function mutuallyExclusive(a, b, cs) {
  if (sameTerm(a, b, cs)) return false
  const ca = canonicalTerm(a, cs?.terms)
  const cb = canonicalTerm(b, cs?.terms)
  if (!ca || !cb) return false
  if (isSubkind(ca, cb, cs, 4) || isSubkind(cb, ca, cs, 4)) return false
  // Astra §5: An object can have two colors (e.g. red and blue) unless an explicit exclusion rule is stated!
  if (isSubkind(ca, 'color', cs, 3) && isSubkind(cb, 'color', cs, 3)) return false
  if (
    ca === `non${cb}` ||
    cb === `non${ca}` ||
    ca === `in${cb}` ||
    cb === `in${ca}` ||
    ca === `im${cb}` ||
    cb === `im${ca}`
  ) {
    return true
  }
  if (cs.antonymsOf(a).includes(b) || cs.areDisjoint(a, b)) return true
  return false
}

// Preserve told entity casing ("Hugo", "Turku", "Maelle") across solver steps and verdicts!
function resolveDisplayTerm(canon, rawFallback = '', facts = null, cs = null) {
  const rawClean = String(rawFallback ?? '').replace(/^(?:the|a|an)\s+/i, '').trim()
  if (rawClean && /[A-Z]/.test(rawClean) && !WH_WORDS.has(rawClean.toLowerCase())) {
    return rawClean
  }
  for (const e of facts?.sessionFacts ?? []) {
    if (e.rawSubject && /[A-Z]/.test(e.rawSubject) && sameTerm(e.subject, canon, cs)) {
      return e.rawSubject.replace(/^(?:the|a|an)\s+/i, '').trim()
    }
    if (e.rawObject && /[A-Z]/.test(e.rawObject) && sameTerm(e.object, canon, cs)) {
      return e.rawObject.replace(/^(?:the|a|an)\s+/i, '').trim()
    }
  }
  return rawClean || canon || ''
}

function stripGenericRuleSubject(raw, kb = null) {
  const s = String(raw ?? '').replace(/^(?:all|every|each|any|no|the|a|an)\s+/i, '').trim()
  const toks = s.split(/\s+/).filter(Boolean)
  const tailLow = toks.at(-1)?.toLowerCase() ?? ''
  if (
    toks.length >= 2 &&
    (INDEFINITES.has(tailLow) ||
      SHELL_HEADS.has(tailLow) ||
      Boolean(kb?.peekIsGenericTopNoun?.(tailLow)))
  ) {
    return toks.slice(0, -1).join(' ')
  }
  return s
}

function edgeText(f) {
  const neg = f.polarity < 0
  const rel = f.rel
  const s = f.rawSubject || f.subject
  const o = f.rawObject || f.object
  const tag = `[${f.origin === 'commonsense' ? f.source || 'commonsense' : f.origin}]`
  if (f.binaryRel) {
    const bs = f.binarySubj || s
    const bo = f.binaryObj || o
    return neg ? `${bs} does not ${f.binaryRel} ${bo} ${tag}` : `${bs} ${f.binaryRel}s ${bo} ${tag}`
  }
  if (Array.isArray(f.antecedents) && f.antecedents.length >= 2) {
    const antLabel = f.antecedents.join(' and ')
    const targetPrefix = f.rawTargetEntity || f.targetEntity ? `${f.rawTargetEntity || f.targetEntity}: ` : 'all '
    return `${targetPrefix}${antLabel} -> ${neg ? 'not ' : ''}${o} ${tag}`
  }
  if (f.deontic === 'must') return `${s} must ${o} ${tag}`
  if (f.deontic === 'may') return `${s} may ${o} ${tag}`
  if (f.deontic === 'must_not') return `${s} must not ${o} ${tag}`
  if (rel === 'is_a') {
    if (!neg && NON_UNIVERSAL_WEIGHTS.has(f.weightLabel)) {
      return `${f.weightLabel} ${s} are ${o} ${tag}`
    }
    return neg ? `${s} is not a ${o} ${tag}` : `${s} is a ${o} ${tag}`
  }
  if (rel === 'capable_of') return neg ? `${s} cannot ${o} ${tag}` : `${s} can ${o} ${tag}`
  if (rel === 'has_prop') {
    if (!neg && NON_UNIVERSAL_WEIGHTS.has(f.weightLabel)) return `${f.weightLabel} ${s} are ${o} ${tag}`
    return neg ? `${s} is not ${o} ${tag}` : `${s} is ${o} ${tag}`
  }
  if (rel === 'has_part') return neg ? `${s} lacks ${o} ${tag}` : `${s} has ${o} ${tag}`
  if (rel === 'at_loc') return neg ? `${s} is not in ${o} ${tag}` : `${s} is in ${o} ${tag}`
  if (rel === 'made_of') return neg ? `${s} is not made of ${o} ${tag}` : `${s} is made of ${o} ${tag}`
  if (rel === 'used_for') return neg ? `${s} is not used for ${o} ${tag}` : `${s} is used for ${o} ${tag}`
  if (rel === 'connected_to') return neg ? `${s} is not connected to ${o} ${tag}` : `${s} is connected to ${o} ${tag}`
  if (rel === 'same_as') return `${s} is ${o} ${tag}`
  if (rel === 'causes') return neg ? `${s} does not cause ${o} ${tag}` : `${s} causes ${o} ${tag}`
  if (rel === 'requires') return `${s} requires ${o} ${tag}`
  if (rel === 'moves_to') return `${s} moves to ${o} ${tag}`
  if (rel === 'holds_at') return `${s} is at ${o} ${tag}`
  if (rel === 'before') return `${s} is before ${o} ${tag}`
  if (rel === 'after') return `${s} is after ${o} ${tag}`
  if (rel === 'more_than' || rel === 'less_than') {
    const word = f.prop ? `${f.prop} than` : rel === 'less_than' ? 'less than' : 'more than'
    return neg ? `${s} is not ${word} ${o} ${tag}` : `${s} is ${word} ${o} ${tag}`
  }
  return `${s} ${neg ? 'is not related to ' : 'relates to '}${o} ${tag}`
}

const isUniversalEdge = e =>
  !NON_UNIVERSAL_WEIGHTS.has(e.weightLabel) &&
  e.alethic !== 'may' &&
  e.deontic !== 'may' &&
  ((e.weight ?? 1.0) >= 1.0 || (e.origin === 'commonsense' && !e.isDefault && (e.weight ?? 0) >= 0.8))

function collectFacts(reasonState, knowledgeFacts, cs, sessionState = null) {
  const rs = ensureReasonState(reasonState)
  const nonRetractedPremises = rs.premises.filter(p => p && !p.retracted)
  const activePremises = nonRetractedPremises.filter(p => !p.superseded)
  const projectedSession = sessionState ? projectFactsAsPremises(sessionState) : []
  const seenKeys = new Set(activePremises.map(p => `${p.rel}|${p.subject}|${p.object}|${p.polarity}`))
  const mergedSessionFacts = [...activePremises]
  const allChronologicalFacts = [...nonRetractedPremises]
  const seenChronKeys = new Set(nonRetractedPremises.map(p => `${p.rel}|${p.subject}|${p.object}|${p.polarity}`))
  for (const pf of projectedSession) {
    const k = `${pf.rel}|${pf.subject}|${pf.object}|${pf.polarity}`
    if (!seenKeys.has(k)) {
      seenKeys.add(k)
      mergedSessionFacts.push(pf)
    }
    if (!seenChronKeys.has(k)) {
      seenChronKeys.add(k)
      allChronologicalFacts.push(pf)
    }
  }
  const kbFacts = [
    ...(Array.isArray(knowledgeFacts) ? knowledgeFacts : []),
    ...rs.kb.flatMap(k => (k.triples ?? []).map(t => ({...t, origin: 'knowledge', scope: {mode: 'world'}})))
  ]
  const csFacts = (subject, rel) => {
    const canon = canonicalTerm(subject, cs?.terms)
    const forms = canon && cs?.bySubject?.has(canon) ? [canon] : termForms(subject)
    const out = []
    const seen = new Set()
    for (const f of forms) {
      for (const t of cs.bySubject.get(f) ?? []) {
        if (rel && t.rel !== rel) continue
        const k = `${t.subject}|${t.rel}|${t.object}|${t.polarity}`
        if (!seen.has(k)) {
          seen.add(k)
          out.push(t)
        }
      }
    }
    return out
  }
  return {sessionFacts: mergedSessionFacts, allChronologicalFacts, kbFacts, csFacts}
}

function getAncestors(subject, facts, cs, maxDepth = 6) {
  const best = new Map()
  const start = canonicalTerm(subject, cs?.terms)
  const queue = [{term: start, dist: 0, tier: TIER_RANK.session, universal: true, path: []}]
  best.set(start, queue[0])
  if (!cs?.hasTerm?.(start)) {
    for (const f of termForms(subject)) {
      if (!best.has(f)) {
        const entry = {term: f, dist: 0, tier: TIER_RANK.session, universal: true, path: []}
        best.set(f, entry)
        queue.push(entry)
      }
    }
  }
  while (queue.length) {
    const cur = queue.shift()
    if (cur.dist >= maxDepth) continue
    const edges = [
      ...facts.sessionFacts.filter(f => f.rel === 'is_a' && f.polarity > 0 && f.scope?.mode !== 'believe' && sameTerm(f.subject, cur.term, cs)),
      ...facts.kbFacts.filter(f => f.rel === 'is_a' && f.polarity > 0 && sameTerm(f.subject, cur.term, cs)),
      ...facts.csFacts(cur.term, 'is_a').filter(f => f.polarity > 0)
    ]
    for (const e of edges) {
      const edgeUniv = isUniversalEdge(e)
      if (!edgeUniv && (!cur.universal || cur.dist > 0)) continue
      const nextUniversal = cur.universal && edgeUniv
      const next = canonicalTerm(e.object, cs?.terms)
      if (!next || next === cur.term) continue
      const nextDist = cur.dist + 1
      const nextTier = Math.min(cur.tier, TIER_RANK[e.origin] ?? 1)
      const prev = best.get(next)
      if (prev && (Number(prev.universal) > Number(nextUniversal) || (prev.universal === nextUniversal && prev.dist <= nextDist))) {
        continue
      }
      const entry = {term: next, dist: nextDist, tier: nextTier, universal: nextUniversal, path: [...cur.path, e]}
      best.set(next, entry)
      queue.push(entry)
    }
  }
  return [...best.values()].sort((a, b) => a.dist - b.dist || Number(b.universal) - Number(a.universal) || b.tier - a.tier)
}

function getAllEdgesFor(term, rel, facts, cs) {
  return [
    ...facts.sessionFacts.filter(f => f.rel === rel && f.scope?.mode !== 'believe' && sameTerm(f.subject, term, cs)),
    ...facts.kbFacts.filter(f => f.rel === rel && sameTerm(f.subject, term, cs)),
    ...facts.csFacts(term, rel)
  ]
}

function chooseWinner(candidates) {
  if (!candidates.length) return {status: 'none', winner: null, conflicts: []}
  const ranked = [...candidates].sort((a, b) =>
    b.tier - a.tier ||
    a.dist - b.dist ||
    Number(a.isDefault) - Number(b.isDefault) ||
    (b.weight ?? 1) - (a.weight ?? 1)
  )
  const top = ranked[0]
  const peers = ranked.filter(c => c.tier === top.tier && c.dist === top.dist && Boolean(c.isDefault) === Boolean(top.isDefault))
  const pos = peers.find(c => c.polarity > 0)
  const neg = peers.find(c => c.polarity < 0)
  if (pos && neg) {
    return {status: top.isDefault ? 'conflict' : 'contradiction', winner: null, conflicts: [pos, neg]}
  }
  return {status: 'decided', winner: top, conflicts: []}
}

function parseAnchorStep(anchor) {
  if (!anchor) return null
  const m = String(anchor).trim().toLowerCase().match(/^(?:t|step|turn|time)?\s*(\d+)$/)
  return m ? Number(m[1]) : null
}

function solveTemporal(subject, rel, object, facts, cs, prop = '') {
  const s = canonicalTerm(subject, cs?.terms)
  const o = canonicalTerm(object, cs?.terms)
  const temporalEdges = facts.sessionFacts.filter(f => ['before', 'after', 'during', 'until'].includes(f.rel) && f.polarity > 0)
  const chronPool = facts.allChronologicalFacts ?? facts.sessionFacts
  const fluentEdges = chronPool.filter(f => ['moves_to', 'holds_at', 'at_loc'].includes(f.rel) && f.scope?.mode !== 'believe')

  if (rel === 'at_loc' || rel === 'holds_at' || rel === 'moves_to' || (!temporalEdges.length && fluentEdges.length)) {
    // Compute narrative chronological rank (`yesterday` < `this morning` < `this afternoon` < `this evening`, plus `"before that"`!)
    const byOrder = [...fluentEdges].sort((a, b) => (a.order ?? 0) - (b.order ?? 0))
    const hasAnyNarrativeAnchor = byOrder.some(e => Boolean(e.timeAnchor || parseNarrativeTimeAnchor(e.prop || '')))
    const narrativeScore = new Map()
    let prevScore = 25
    for (let i = 0; i < byOrder.length; i++) {
      const e = byOrder[i]
      const anc = e.timeAnchor ?? parseNarrativeTimeAnchor(e.prop || '')
      let sc
      if (anc?.rank !== undefined) {
        sc = anc.rank + i * 0.001
        prevScore = anc.rank
      } else if (anc?.relative === 'before_prev') {
        sc = prevScore - 0.5 + i * 0.0001
        prevScore = sc
      } else if (anc?.relative === 'after_prev') {
        sc = prevScore + 0.5 + i * 0.0001
        prevScore = sc
      } else {
        sc = hasAnyNarrativeAnchor ? prevScore + 0.01 * (i + 1) : i
      }
      narrativeScore.set(e, sc)
    }

    const sorted = [...byOrder].sort((a, b) => {
      const ta = parseAnchorStep(a.scope?.anchor)
      const tb = parseAnchorStep(b.scope?.anchor)
      if (ta != null && tb != null && ta !== tb) return ta - tb
      if (hasAnyNarrativeAnchor) {
        const diff = (narrativeScore.get(a) ?? 0) - (narrativeScore.get(b) ?? 0)
        if (Math.abs(diff) > 1e-9) return diff
      }
      return (a.order ?? 0) - (b.order ?? 0)
    })
    const moverAgents = new Set(sorted.filter(e => e.rel === 'moves_to' && e.polarity > 0).map(e => e.subject))
    const state = new Map()
    const locHistory = new Map()
    const trace = []

    const resolveTransitiveLoc = ent => {
      const entry = state.get(ent)
      if (!entry) return null
      let hops = 0
      let loc = entry.loc
      const visited = new Set([ent])
      while (hops < 4 && state.has(loc) && !visited.has(loc)) {
        visited.add(loc)
        loc = state.get(loc).loc
        hops++
      }
      return loc
    }
    const snapshotAllHistories = () => {
      for (const ent of state.keys()) {
        const effLoc = resolveTransitiveLoc(ent)
        if (!effLoc || moverAgents.has(effLoc)) continue
        const hist = locHistory.get(ent) ?? []
        if (hist.at(-1) !== effLoc) {
          hist.push(effLoc)
          locHistory.set(ent, hist)
        }
      }
    }

    for (const e of sorted) {
      // Support both `holds_at(object, carrier)` and `holds_at(carrierAgent, object)` (e.g. "Mary picked up the football")
      const isAgentHoldingObject =
        e.rel === 'holds_at' && moverAgents.has(e.subject) && !moverAgents.has(e.object)
      const itemKey = isAgentHoldingObject ? e.object : e.subject
      const targetLoc = isAgentHoldingObject ? e.subject : e.object

      if (e.polarity > 0) {
        state.set(itemKey, {loc: targetLoc, edge: e})
        trace.push(edgeText(e))
        snapshotAllHistories()
      } else if (state.get(itemKey) && sameTerm(state.get(itemKey).loc, targetLoc, cs)) {
        // bAbI Task 2: When a carrier drops an object (`holds_at(football, Mary, neg)`), leave it at the carrier's current location!
        const carrierPlace = resolveTransitiveLoc(targetLoc)
        if (carrierPlace && !sameTerm(carrierPlace, itemKey, cs)) {
          state.set(itemKey, {loc: carrierPlace, edge: e})
        } else {
          state.delete(itemKey)
        }
        trace.push(edgeText(e))
        snapshotAllHistories()
      }
    }

    // ToMi / Memory query: "Where was <subject> at the beginning / initially / originally?"
    const asksBeginning = normalizeTerm(prop) === 'beginning'
    if (asksBeginning && s) {
      const hist = locHistory.get(s) ?? []
      if (hist.length > 0) {
        const initLoc = hist[0]
        return {
          verdict: 'yes',
          openQuery: true,
          values: [initLoc],
          polarity: 1,
          op: 'temporal',
          rel,
          subject: s,
          object: initLoc,
          location: initLoc,
          steps: trace,
          sources: ['session']
        }
      }
    }

    // bAbI Task 3 & Task 14: "Where was/did <subject> [go] before <object>?" (`prop === 'before'` and `o` is a location)
    if (normalizeTerm(prop) === 'before' && s && o) {
      const hist = locHistory.get(s) ?? []
      let idx = -1
      for (let i = hist.length - 1; i >= 0; i--) {
        if (sameTerm(hist[i], o, cs)) {
          idx = i
          break
        }
      }
      if (idx > 0) {
        const prevLoc = hist[idx - 1]
        return {
          verdict: 'yes',
          openQuery: true,
          values: [prevLoc],
          polarity: 1,
          op: 'temporal',
          rel,
          subject: s,
          object: prevLoc,
          location: prevLoc,
          steps: trace,
          sources: ['session']
        }
      }
      return {verdict: 'unknown', polarity: 0, op: 'temporal', rel, subject: s, object: o, steps: trace, sources: ['session']}
    }

    const resolvedLoc = resolveTransitiveLoc(s)
    const found = state.get(s) && resolvedLoc ? {...state.get(s), loc: resolvedLoc} : null
    if (!found) {
      return {verdict: 'unknown', polarity: 0, op: 'temporal', rel, subject: s, object: o, steps: trace, sources: ['session']}
    }
    if (o && !sameTerm(s, o, cs)) {
      if (sameTerm(found.loc, o, cs)) {
        return {verdict: 'yes', polarity: 1, op: 'temporal', rel, subject: s, object: o, location: found.loc, steps: trace, sources: ['session']}
      }
      if (sameLeafPlaceKind(found.loc, o, cs) || sorted.some(e => sameTerm(e.object, o, cs))) {
        return {verdict: 'no', polarity: -1, op: 'temporal', rel, subject: s, object: o, location: found.loc, steps: trace, sources: ['session']}
      }
      return {verdict: 'unknown', polarity: 0, op: 'temporal', rel, subject: s, object: o, knownValues: [found.loc], steps: trace, sources: ['session']}
    }
    return {
      verdict: 'yes',
      openQuery: true,
      values: [found.loc],
      polarity: 1,
      op: 'temporal',
      rel,
      subject: s,
      object: found.loc,
      location: found.loc,
      steps: trace,
      sources: ['session']
    }
  }

  // Directed temporal "before" graph
  const adj = new Map()
  const addEdge = (a, b, e) => {
    if (!adj.has(a)) adj.set(a, [])
    adj.get(a).push({to: b, edge: e})
  }
  for (const e of temporalEdges) {
    if (e.rel === 'before') addEdge(e.subject, e.object, e)
    else if (e.rel === 'after') addEdge(e.object, e.subject, e)
  }
  const findPath = (src, dst) => {
    const q = [{node: src, path: []}]
    const seen = new Set([src])
    while (q.length) {
      const cur = q.shift()
      if (cur.node === dst && cur.path.length) return cur.path
      for (const {to, edge} of adj.get(cur.node) ?? []) {
        if (!seen.has(to)) {
          seen.add(to)
          q.push({node: to, path: [...cur.path, edge]})
        }
      }
    }
    return null
  }
  if (!s || !o) return {verdict: 'unknown', polarity: 0, op: 'temporal', rel, subject: s, object: o, steps: [], sources: ['session']}
  const fwd = findPath(s, o)
  const rev = findPath(o, s)
  if (fwd && rev) return {verdict: 'contradiction', polarity: 0, op: 'temporal', rel, subject: s, object: o, steps: [...fwd, ...rev].map(edgeText), sources: ['session']}
  const wantAfter = rel === 'after'
  if (wantAfter ? rev : fwd) {
    const p = wantAfter ? rev : fwd
    return {verdict: 'yes', polarity: 1, op: 'temporal', rel, subject: s, object: o, steps: p.map(edgeText), sources: ['session']}
  }
  if (wantAfter ? fwd : rev) {
    const p = wantAfter ? fwd : rev
    return {verdict: 'no', polarity: -1, op: 'temporal', rel, subject: s, object: o, steps: p.map(edgeText), sources: ['session']}
  }
  return {verdict: 'unknown', polarity: 0, op: 'temporal', rel, subject: s, object: o, steps: [], sources: ['session']}
}

function filterEventsObservedByAgent(sortedEvents, observerAgent, knownAgents, cs) {
  const worldState = new Map()
  const objectSceneRoom = new Map()
  const observerSeeing = new Map()
  let observerInitialRoom = null
  let observerCurrentRoom = null
  const observed = []

  const resolveWorldRoom = ent => {
    let cur = ent
    const seen = new Set()
    for (let h = 0; h < 4 && worldState.has(cur) && !seen.has(cur); h++) {
      seen.add(cur)
      cur = worldState.get(cur).loc
    }
    return cur
  }

  for (const e of sortedEvents) {
    const sc = e.scope ?? {mode: 'world'}
    if (e.rel === 'sees') {
      if (sameTerm(e.subject, observerAgent, cs)) {
        observerSeeing.set(e.object, e.polarity > 0)
        observed.push(e)
      } else if (observerCurrentRoom && observerCurrentRoom !== '__away__') {
        observed.push(e)
      }
      continue
    }
    if (e.rel === 'told') {
      if (
        sameTerm(e.subject, observerAgent, cs) ||
        sameTerm(e.object, observerAgent, cs) ||
        (observerCurrentRoom && observerCurrentRoom !== '__away__')
      ) {
        observed.push(e)
      }
      continue
    }
    if (['moves_to', 'holds_at', 'at_loc'].includes(e.rel)) {
      if (sc.mode === 'believe' || sc.mode === 'know') {
        if (!sc.agent || sameTerm(sc.agent, observerAgent, cs)) observed.push(e)
        continue
      }
      if (sameTerm(e.subject, observerAgent, cs)) {
        if (e.polarity > 0) {
          observerCurrentRoom = e.object
          if (!observerInitialRoom) observerInitialRoom = e.object
        } else if (observerCurrentRoom && sameTerm(observerCurrentRoom, e.object, cs)) {
          observerCurrentRoom = '__away__'
        }
        worldState.set(e.subject, {loc: e.object, edge: e})
        observed.push(e)
        continue
      }
      // Track another agent leaving/entering the room where `observerAgent` is currently present
      if (knownAgents.has(e.subject)) {
        const otherPrevRoom = worldState.get(e.subject)?.loc ?? null
        const visibleToObserver =
          !observerCurrentRoom ||
          (observerCurrentRoom !== '__away__' &&
            (sameTerm(e.object, observerCurrentRoom, cs) || (otherPrevRoom && sameTerm(otherPrevRoom, observerCurrentRoom, cs))))
        if (e.polarity > 0) worldState.set(e.subject, {loc: e.object, edge: e})
        if (visibleToObserver) observed.push(e)
        continue
      }
      if (e.polarity < 0) continue
      worldState.set(e.subject, {loc: e.object, edge: e})
      const containerRoom = worldState.has(e.object) ? resolveWorldRoom(e.object) : observerInitialRoom
      if (containerRoom && !objectSceneRoom.has(e.subject)) objectSceneRoom.set(e.subject, containerRoom)
      const sceneRoom = objectSceneRoom.get(e.subject) || containerRoom
      const observerAbsent =
        Boolean(observerCurrentRoom) &&
        (observerCurrentRoom === '__away__' || (sceneRoom && !sameTerm(observerCurrentRoom, sceneRoom, cs)))
      const explicitSee = observerSeeing.get(e.subject)
      if (
        explicitSee === true ||
        observerSeeing.get('all') === true ||
        (explicitSee !== false && !observerAbsent)
      ) {
        observed.push(e)
      }
    }
  }
  return observed
}

function solveBelief(subject, rel, object, reasonState, facts, cs, {prop = '', nestedBeliefAgents = null} = {}) {
  const rs = ensureReasonState(reasonState)
  const activeAgent = rs.scope?.agent ? canonicalTerm(rs.scope.agent, cs?.terms) : null
  const anchorAgent = rs.scope?.anchor ? canonicalTerm(rs.scope.anchor, cs?.terms) : null
  const propTerm = prop ? canonicalTerm(prop, cs?.terms) : null
  const s = canonicalTerm(subject, cs?.terms)
  const o = canonicalTerm(object, cs?.terms)
  const chronPool = facts.allChronologicalFacts ?? facts.sessionFacts
  const fullSorted = [...chronPool].sort((a, b) => (a.order ?? 0) - (b.order ?? 0))

  // Identify known agents in the scene (anyone who `sees`, is `told`, has `believe` scope, or moves between rooms)
  const knownAgents = new Set([activeAgent, anchorAgent].filter(Boolean))
  const movedTargets = new Set(fullSorted.filter(e => ['at_loc', 'moves_to'].includes(e.rel) && e.polarity > 0).map(e => e.object))
  for (const e of fullSorted) {
    if (e.rel === 'sees' || e.rel === 'told') {
      knownAgents.add(e.subject)
      if (e.rel === 'told') knownAgents.add(e.object)
    }
    if (e.scope?.agent) knownAgents.add(canonicalTerm(e.scope.agent, cs?.terms))
    if (e.rel === 'holds_at') knownAgents.add(e.object)
    // Person in a room (not used as a container for another entity)
    if (['at_loc', 'moves_to'].includes(e.rel) && !movedTargets.has(e.subject) && isSubkind(e.object, 'room', cs, 3)) {
      knownAgents.add(e.subject)
    }
  }

  // Detect 2nd-order epistemic query ("Where does <outerAgent> think <innerAgent> thinks/will look for the <entity>?")
  let outerAgent = null
  let innerAgent = null
  if (activeAgent && anchorAgent && !sameTerm(activeAgent, anchorAgent, cs) && knownAgents.has(anchorAgent)) {
    outerAgent = activeAgent
    innerAgent = anchorAgent
  } else if (activeAgent && propTerm && !sameTerm(activeAgent, propTerm, cs) && knownAgents.has(propTerm)) {
    outerAgent = activeAgent
    innerAgent = propTerm
  } else if (Array.isArray(nestedBeliefAgents) && nestedBeliefAgents.length >= 2) {
    const candOuter = canonicalTerm(nestedBeliefAgents[0], cs?.terms)
    const candInner = canonicalTerm(nestedBeliefAgents[1], cs?.terms)
    if (candOuter && candInner && !sameTerm(candOuter, candInner, cs) && knownAgents.has(candOuter) && knownAgents.has(candInner)) {
      outerAgent = candOuter
      innerAgent = candInner
    }
  }

  const agent = innerAgent ?? activeAgent ?? s
  const entity = innerAgent
    ? (!knownAgents.has(s) ? s : !knownAgents.has(o) ? o : '')
    : activeAgent
      ? s
      : o
  const sorted =
    outerAgent && innerAgent
      ? filterEventsObservedByAgent(fullSorted, outerAgent, knownAgents, cs)
      : fullSorted

  const worldState = new Map()
  const agentBelief = new Map()
  const agentSeeing = new Map()
  const objectSceneRoom = new Map()
  let agentInitialRoom = null
  let agentCurrentRoom = null
  const steps = []

  const resolveWorldRoom = ent => {
    let cur = ent
    const seen = new Set()
    for (let h = 0; h < 4 && worldState.has(cur) && !seen.has(cur); h++) {
      seen.add(cur)
      cur = worldState.get(cur).loc
    }
    return cur
  }

  for (const e of sorted) {
    const sc = e.scope ?? {mode: 'world'}
    if (e.rel === 'sees') {
      if (sameTerm(e.subject, agent, cs)) {
        agentSeeing.set(e.object, e.polarity > 0)
        if (e.polarity > 0 && worldState.has(e.object)) {
          agentBelief.set(e.object, worldState.get(e.object))
        }
        steps.push(edgeText(e))
      }
      continue
    }
    if (e.rel === 'told') {
      // Support both `told(agent, object)` ("Sally is told about the coin") and `told(teller, agent)` ("Anne tells Sally")
      if (e.polarity > 0 && sameTerm(e.subject, agent, cs) && worldState.has(e.object)) {
        agentBelief.set(e.object, worldState.get(e.object))
        steps.push(edgeText(e))
      } else if (e.polarity > 0 && sameTerm(e.object, agent, cs)) {
        for (const [k, v] of worldState.entries()) {
          if (!knownAgents.has(k)) agentBelief.set(k, v)
        }
        steps.push(edgeText(e))
      }
      continue
    }
    if (['moves_to', 'holds_at', 'at_loc'].includes(e.rel)) {
      if (sc.mode === 'believe' || sc.mode === 'know') {
        if (!sc.agent || sameTerm(sc.agent, agent, cs)) {
          agentBelief.set(e.subject, {loc: e.object, edge: e})
          steps.push(edgeText(e))
        }
        continue
      }
      // Track `agent`'s own room presence (ToMi / Sally-Anne room departure & return)
      if (sameTerm(e.subject, agent, cs)) {
        if (e.polarity > 0) {
          agentCurrentRoom = e.object
          if (!agentInitialRoom) agentInitialRoom = e.object
        } else if (agentCurrentRoom && sameTerm(agentCurrentRoom, e.object, cs)) {
          agentCurrentRoom = '__away__'
        }
        worldState.set(e.subject, {loc: e.object, edge: e})
        steps.push(edgeText(e))
        continue
      }

      if (e.polarity < 0) continue
      worldState.set(e.subject, {loc: e.object, edge: e})
      steps.push(edgeText(e))

      // Record scene room of container/object when first placed while agent is present
      const containerRoom = worldState.has(e.object) ? resolveWorldRoom(e.object) : agentInitialRoom
      if (containerRoom && !objectSceneRoom.has(e.subject)) {
        objectSceneRoom.set(e.subject, containerRoom)
      }
      const sceneRoom = objectSceneRoom.get(e.subject) || containerRoom
      const agentAbsentFromRoom =
        Boolean(agentCurrentRoom) &&
        (agentCurrentRoom === '__away__' || (sceneRoom && !sameTerm(agentCurrentRoom, sceneRoom, cs)))

      const explicitSee = agentSeeing.get(e.subject)
      const saw =
        explicitSee === true ||
        agentSeeing.get('all') === true ||
        (explicitSee !== false && Boolean(agentCurrentRoom) && Boolean(sceneRoom) && sameTerm(agentCurrentRoom, sceneRoom, cs))

      if (!agentBelief.has(e.subject) && explicitSee !== false && !agentAbsentFromRoom) {
        agentBelief.set(e.subject, {loc: e.object, edge: e})
      } else if (saw) {
        agentBelief.set(e.subject, {loc: e.object, edge: e})
      }
    }
  }

  const nonAgentKeys = [...worldState.keys()].filter(k => !knownAgents.has(k))
  const fullWorldLocations = new Map()
  for (const e of fullSorted) {
    if (['moves_to', 'holds_at', 'at_loc'].includes(e.rel) && e.polarity > 0 && (e.scope?.mode ?? 'world') === 'world' && !knownAgents.has(e.subject)) {
      fullWorldLocations.set(e.subject, e.object)
    }
  }
  const target = entity || (nonAgentKeys.length === 1 ? nonAgentKeys[0] : fullWorldLocations.size === 1 ? [...fullWorldLocations.keys()][0] : '')
  const believed = agentBelief.get(target)
  const actualLoc = fullWorldLocations.get(target) ?? worldState.get(target)?.loc ?? null
  if (!believed) return {verdict: 'unknown', polarity: 0, op: 'belief', rel, subject: outerAgent || agent, ...(innerAgent ? {innerAgent} : {}), object: target, steps, sources: ['session']}
  const matchObj = o && (activeAgent || innerAgent) && !sameTerm(o, target, cs) && !knownAgents.has(o) ? o : null
  const verdict = matchObj ? (sameTerm(believed.loc, matchObj, cs) ? 'yes' : 'no') : 'yes'
  return {
    verdict,
    polarity: verdict === 'yes' ? 1 : -1,
    op: 'belief',
    rel,
    subject: outerAgent || agent,
    ...(innerAgent ? {outerAgent: resolveDisplayTerm(outerAgent, '', facts, cs), innerAgent: resolveDisplayTerm(innerAgent, '', facts, cs)} : {}),
    object: target,
    believedLocation: believed.loc,
    worldLocation: actualLoc,
    falseBelief: Boolean(actualLoc && !sameTerm(believed.loc, actualLoc, cs)),
    steps,
    sources: ['session']
  }
}

// Graph solver (`rel.connected_to`): transitive reachability, weighted Dijkstra & unweighted BFS shortest-path length,
// direct-edge adjacency, node degree / neighbor-count queries, and closed vertex-designator isolated nodes.
function solveConnected(
  subject,
  rel,
  object,
  facts,
  cs,
  {prop = '', graphObjective = '', declaredNodes = [], explicitStepsUnit = false, isWhQuestion = false} = {}
) {
  const s = canonicalTerm(subject, cs?.terms)
  const o = canonicalTerm(object, cs?.terms)
  const dispS = resolveDisplayTerm(s, subject, facts, cs)
  const dispO = resolveDisplayTerm(o, object, facts, cs)
  const connEdges = facts.sessionFacts.filter(f => f.rel === 'connected_to' && f.scope?.mode !== 'believe')

  const propLow = String(prop ?? '').trim().toLowerCase().replace(/\s+/g, '_')
  const rawObjMode = String(graphObjective ?? '').trim().toLowerCase().replace(/\s+/g, '_')
  const objMode = rawObjMode || propLow

  const asksDegree =
    objMode === 'neighbor_degree' ||
    objMode === 'degree'
  const asksShortestPath =
    !asksDegree &&
    (objMode === 'min_hops' ||
      objMode === 'min_weight' ||
      objMode === 'shortest_path' ||
      objMode === 'distance' ||
      Boolean(isWhQuestion && s && o) ||
      ['hops', 'hop', 'steps', 'step', 'shortest', 'edges', 'length'].includes(propLow))
  const asksDirectEdge =
    !asksShortestPath &&
    !asksDegree &&
    objMode === 'direct_edge'

  if (!s || (!o && !asksDegree) || !connEdges.length) {
    return {
      verdict: 'unknown',
      polarity: 0,
      op: 'check',
      rel: 'connected_to',
      subject: s,
      object: o,
      displaySubject: dispS,
      displayObject: dispO,
      steps: [],
      sources: []
    }
  }

  const graphNodes = new Set()
  const declaredNodeSet = new Set(
    (declaredNodes ?? [])
      .map(dn => canonicalTerm(String(dn ?? '').trim(), cs?.terms))
      .filter(Boolean)
  )
  const certainAdj = new Map()
  const uncertainAdj = new Map()
  const blockedDirect = new Set()

  const addAdj = (map, u, v, edge) => {
    if (!map.has(u)) map.set(u, [])
    map.get(u).push({to: v, edge, weight: Number.isFinite(edge.edgeWeight) ? Number(edge.edgeWeight) : 1})
  }

  for (const e of connEdges) {
    graphNodes.add(e.subject)
    graphNodes.add(e.object)
    const isDirected = e.prop === 'directed' || e.prop === 'one_way'
    if (e.polarity < 0) {
      blockedDirect.add(`${e.subject}|${e.object}`)
      if (!isDirected) blockedDirect.add(`${e.object}|${e.subject}`)
      continue
    }
    const targetMap = isUniversalEdge(e) ? certainAdj : uncertainAdj
    addAdj(targetMap, e.subject, e.object, e)
    if (!isDirected) addAdj(targetMap, e.object, e.subject, e)
  }

  // Strictly check seen `graphNodes` or explicitly `declaredNodes` — NEVER invent isolated nodes by prefix-matching!
  const isKnownOrDeclaredNode = term => Boolean(term && (graphNodes.has(term) || declaredNodeSet.has(term)))

  // Mode A: Node Degree / Neighbor-Count Query (`neighbor_degree`)
  if (asksDegree) {
    if (!isKnownOrDeclaredNode(s)) {
      return {verdict: 'unknown', polarity: 0, op: 'check', rel: 'connected_to', subject: s, object: '', displaySubject: dispS, displayObject: '', steps: [], sources: ['session']}
    }
    const uniqueNeighbors = new Set()
    const usedEdges = []
    for (const {to, edge} of certainAdj.get(s) ?? []) {
      if (!blockedDirect.has(`${s}|${to}`) && !uniqueNeighbors.has(to)) {
        uniqueNeighbors.add(to)
        usedEdges.push(edge)
      }
    }
    const deg = uniqueNeighbors.size
    return {
      verdict: 'yes',
      openQuery: true,
      values: [String(deg)],
      degree: deg,
      graphMode: 'degree',
      graphObjective: 'neighbor_degree',
      polarity: 1,
      op: 'check',
      rel: 'connected_to',
      subject: s,
      object: String(deg),
      displaySubject: dispS,
      displayObject: String(deg),
      steps: usedEdges.map(edgeText),
      sources: ['session']
    }
  }

  // Mode B: Direct-Edge Existence Query (`direct_edge`)
  if (asksDirectEdge) {
    const directHit = (certainAdj.get(s) ?? []).find(x => sameTerm(x.to, o, cs) && !blockedDirect.has(`${s}|${x.to}`))
    if (directHit) {
      return {
        verdict: 'yes',
        graphMode: 'direct_edge',
        graphObjective: 'direct_edge',
        polarity: 1,
        op: 'check',
        rel: 'connected_to',
        subject: s,
        object: o,
        displaySubject: dispS,
        displayObject: dispO,
        pathNodes: [dispS, dispO],
        hopCount: 1,
        steps: [edgeText(directHit.edge)],
        sources: ['session']
      }
    }
    if (isKnownOrDeclaredNode(s) && isKnownOrDeclaredNode(o)) {
      return {
        verdict: 'no',
        graphMode: 'direct_edge',
        graphObjective: 'direct_edge',
        polarity: -1,
        op: 'check',
        rel: 'connected_to',
        subject: s,
        object: o,
        displaySubject: dispS,
        displayObject: dispO,
        steps: connEdges.slice(0, 4).map(edgeText),
        sources: ['session']
      }
    }
    return {verdict: 'unknown', graphMode: 'direct_edge', graphObjective: 'direct_edge', polarity: 0, op: 'check', rel: 'connected_to', subject: s, object: o, displaySubject: dispS, displayObject: dispO, steps: [], sources: ['session']}
  }

  // Mode C: Dijkstra Weighted / Unweighted Shortest-Path & Reachability Solver (`min_hops` | `min_weight` | `reachable_path`)
  const dijkstra = includeUncertain => {
    if (sameTerm(s, o, cs) && isKnownOrDeclaredNode(s)) {
      return {node: s, nodes: [s], edges: [], cost: 0}
    }
    const dist = new Map([[s, 0]])
    const pq = [{node: s, nodes: [s], edges: [], cost: 0}]
    while (pq.length) {
      pq.sort((a, b) => a.cost - b.cost || a.edges.length - b.edges.length)
      const cur = pq.shift()
      if (cur.cost > (dist.get(cur.node) ?? Infinity)) continue
      if (sameTerm(cur.node, o, cs) && cur.edges.length > 0) return cur
      const neighbors = [
        ...(certainAdj.get(cur.node) ?? []),
        ...(includeUncertain ? uncertainAdj.get(cur.node) ?? [] : [])
      ]
      for (const {to, edge, weight} of neighbors) {
        if (blockedDirect.has(`${cur.node}|${to}`)) continue
        const stepCost = objMode === 'min_hops' ? 1 : weight
        const nextCost = Math.round((cur.cost + stepCost) * 1e6) / 1e6
        if (nextCost < (dist.get(to) ?? Infinity)) {
          dist.set(to, nextCost)
          pq.push({node: to, nodes: [...cur.nodes, to], edges: [...cur.edges, edge], cost: nextCost})
        }
      }
    }
    return null
  }

  const certainPath = dijkstra(false)
  if (certainPath) {
    const pathNodes = certainPath.nodes.map(n => resolveDisplayTerm(n, '', facts, cs))
    const hasWeights = objMode !== 'min_hops' && certainPath.edges.some(e => Number.isFinite(e.edgeWeight))
    const distanceVal = hasWeights ? certainPath.cost : certainPath.edges.length
    if (asksShortestPath) {
      const valStr = !hasWeights && explicitStepsUnit
        ? `${distanceVal} ${distanceVal === 1 ? 'step' : 'steps'}`
        : String(distanceVal)
      return {
        verdict: 'yes',
        openQuery: true,
        values: [valStr],
        asksDistance: true,
        graphMode: 'shortest_path',
        graphObjective: hasWeights ? 'min_weight' : 'min_hops',
        shortestDistance: distanceVal,
        hopCount: certainPath.edges.length,
        pathNodes,
        shortestPath: pathNodes.join(' → '),
        polarity: 1,
        op: 'check',
        rel: 'connected_to',
        subject: s,
        object: o,
        displaySubject: dispS,
        displayObject: dispO,
        steps: certainPath.edges.map(edgeText),
        sources: ['session']
      }
    }
    return {
      verdict: 'yes',
      polarity: 1,
      op: 'check',
      rel: 'connected_to',
      subject: s,
      object: o,
      displaySubject: dispS,
      displayObject: dispO,
      pathNodes,
      hopCount: certainPath.edges.length,
      shortestDistance: distanceVal,
      shortestPath: pathNodes.join(' → '),
      steps: certainPath.edges.map(edgeText),
      sources: ['session']
    }
  }

  const maybePath = dijkstra(true)
  if (maybePath) {
    return {
      verdict: 'unknown',
      partial: true,
      polarity: 0,
      op: 'check',
      rel: 'connected_to',
      subject: s,
      object: o,
      displaySubject: dispS,
      displayObject: dispO,
      steps: maybePath.edges.map(edgeText),
      sources: ['session']
    }
  }

  // If either endpoint was never mentioned in an open-world named graph (and not in `declaredNodes`), reachability is genuinely unknown!
  if (!isKnownOrDeclaredNode(s) || !isKnownOrDeclaredNode(o)) {
    return {
      verdict: 'unknown',
      polarity: 0,
      op: 'check',
      rel: 'connected_to',
      subject: s,
      object: o,
      displaySubject: dispS,
      displayObject: dispO,
      steps: [],
      sources: ['session']
    }
  }

  // Both endpoints belong to the graph (disconnected components or isolated designator vertex)
  const negStep = connEdges.find(
    e => e.polarity < 0 && ((e.subject === s && e.object === o) || (e.subject === o && e.object === s))
  )
  return {
    verdict: 'no',
    ...(asksShortestPath ? {asksDistance: true} : {}),
    polarity: -1,
    op: 'check',
    rel: 'connected_to',
    subject: s,
    object: o,
    displaySubject: dispS,
    displayObject: dispO,
    steps: negStep ? [edgeText(negStep)] : connEdges.slice(0, 4).map(edgeText),
    sources: ['session']
  }
}

function solveComparative(subject, rel, object, prop, facts, cs, isWhQuestion = false) {
  const rawSubjLow = normalizeTerm(subject)
  const rawObjLow = normalizeTerm(object)
  const subjIsWh = !rawSubjLow || WH_WORDS.has(rawSubjLow)
  const objIsWh = !rawObjLow || WH_WORDS.has(rawObjLow)
  const s = subjIsWh ? '' : canonicalTerm(subject, cs?.terms)
  const o = objIsWh ? '' : canonicalTerm(object, cs?.terms)
  const dispS = s ? resolveDisplayTerm(s, subject, facts, cs) : ''
  const dispO = o ? resolveDisplayTerm(o, object, facts, cs) : ''

  const compEdges = facts.sessionFacts.filter(
    f => (f.rel === 'more_than' || f.rel === 'less_than' || f.rel === 'before' || f.rel === 'after') && !f.retracted
  )
  if (!compEdges.length) {
    return {verdict: 'unknown', polarity: 0, op: 'check', rel, subject: s, object: o, displaySubject: dispS, displayObject: dispO, steps: [], sources: []}
  }

  const typed = projectPremisesToTypedAtoms({
    premises: compEdges,
    kbFacts: []
  })
  const compFacts = typed.facts.filter(f => f.pred === 'more_than' && f.args.length === 3)
  if (!compFacts.length) {
    return {verdict: 'unknown', polarity: 0, op: 'check', rel, subject: s, object: o, displaySubject: dispS, displayObject: dispO, steps: [], sources: []}
  }

  let qComp = canonicalComparative(prop, rel)
  const availableAxes = [...new Set(compFacts.map(f => f.args[0]))]
  if (!prop && availableAxes.length === 1) {
    qComp = {...qComp, axis: availableAxes[0], axes: [availableAxes[0]]}
  }
  const activeAxis = (qComp.axes ?? [qComp.axis]).map(a => a.toLowerCase()).find(ax => availableAxes.includes(ax)) ?? String(qComp.axis ?? 'degree').toLowerCase()
  const wantSign = qComp.signByAxis?.[activeAxis] ?? qComp.sign

  // Open WH comparative extremum query ("Who is younger?", "Who is taller?", "Who is shorter?") via shared Datalog solver (`Opus §2.1`)
  if ((isWhQuestion && (!s || !o)) || (!s && !o)) {
    const dRes = getActiveDeductionEngine().deriveConclusions({
      ...typed,
      query: {
        pred: 'more_than',
        args: [activeAxis, '?X', '?Y'],
        qualifiers: {extremum: wantSign >= 0 ? 'max' : 'min'}
      }
    })
    if (!dRes.unknown && dRes.conclusions.length > 0) {
      const c0 = dRes.conclusions[0]
      const winDisp = resolveDisplayTerm(canonicalTerm(c0.value, cs?.terms), c0.value, facts, cs)
      const baseSteps = c0.proofSteps.filter(st => st.status !== 'derived').map(st => st.text)
      return {
        verdict: 'yes',
        openQuery: true,
        values: [winDisp],
        polarity: 1,
        op: 'check',
        rel,
        subject: winDisp,
        object: winDisp,
        displaySubject: winDisp,
        displayObject: winDisp,
        prop: qComp.label,
        steps: baseSteps,
        premiseIds: c0.premiseIds,
        ruleId: c0.ruleId,
        sources: c0.sources ?? ['session']
      }
    }
    return {verdict: 'unknown', polarity: 0, op: 'check', rel, subject: s, object: o, displaySubject: dispS, displayObject: dispO, steps: [], sources: ['session']}
  }

  if (!s || !o) {
    return {verdict: 'unknown', polarity: 0, op: 'check', rel, subject: s, object: o, displaySubject: dispS, displayObject: dispO, steps: [], sources: []}
  }
  if (sameTerm(s, o, cs)) {
    return {
      verdict: 'no',
      polarity: -1,
      op: 'check',
      rel,
      subject: s,
      object: o,
      displaySubject: dispS,
      displayObject: dispO,
      prop: qComp.label,
      steps: [`${dispS} cannot be ${qComp.label || 'more'} than itself`],
      sources: ['solver']
    }
  }

  const [high, low] = wantSign >= 0 ? [s, o] : [o, s]
  const [dHigh, dLow] = wantSign >= 0 ? [dispS, dispO] : [dispO, dispS]
  const dRes = getActiveDeductionEngine().deriveConclusions({
    ...typed,
    query: {
      pred: 'more_than',
      args: [activeAxis, high, low],
      displayArgs: [activeAxis, dHigh, dLow],
      negated: false
    }
  })
  if (!dRes.unknown && dRes.conclusions.length > 0) {
    const c0 = dRes.conclusions[0]
    const baseSteps = c0.proofSteps.filter(st => st.status !== 'derived').map(st => st.text)
    if (c0.verdict === 'contradiction') {
      return {
        verdict: 'contradiction',
        polarity: 0,
        op: 'check',
        rel,
        subject: s,
        object: o,
        displaySubject: dispS,
        displayObject: dispO,
        prop: qComp.label,
        steps: baseSteps,
        premiseIds: c0.premiseIds,
        ruleId: c0.ruleId,
        sources: ['session']
      }
    }
    return {
      verdict: c0.verdict,
      polarity: c0.verdict === 'yes' ? 1 : -1,
      op: 'check',
      rel,
      subject: s,
      object: o,
      displaySubject: dispS,
      displayObject: dispO,
      prop: qComp.label,
      steps: baseSteps,
      premiseIds: c0.premiseIds,
      ruleId: c0.ruleId,
      sources: c0.sources ?? ['session']
    }
  }
  return {verdict: 'unknown', polarity: 0, op: 'check', rel, subject: s, object: o, displaySubject: dispS, displayObject: dispO, prop: qComp.label, steps: [], sources: []}
}

// Forward-chaining Horn-clause property & conjunctive-rule closure for entity `s` (`All green, cold things are red`, `If X is big and furry then X is nice`).
function deriveForwardRuleFacts(s, ancestors, facts, cs, maxRounds = 6) {
  const knownPos = new Map() // canonProp -> { polarity: 1, dist, tier, universal, isDefault, path }
  const knownNeg = new Map() // canonProp -> { polarity: -1, dist, tier, universal, isDefault, path }
  const derivedEdges = [] // { rel, object, polarity, weight, tier, dist, isDefault, universal, path }

  for (const anc of ancestors) {
    knownPos.set(anc.term, {
      polarity: 1,
      dist: anc.dist,
      tier: anc.tier,
      universal: anc.universal,
      isDefault: false,
      path: anc.path
    })
    for (const e of facts.sessionFacts) {
      if (e.scope?.mode === 'believe' || (Array.isArray(e.antecedents) && e.antecedents.length >= 2)) continue
      if (e.targetEntity && !sameTerm(e.targetEntity, s, cs)) continue
      if (!sameTerm(e.subject, anc.term, cs)) continue
      if (e.rel === 'has_prop' || e.rel === 'is_a') {
        const objCanon = canonicalTerm(e.object, cs?.terms)
        if (!objCanon) continue
        const universal = anc.universal && isUniversalEdge(e)
        const nextDist = anc.dist + 1
        const nextTier = Math.min(anc.tier, TIER_RANK[e.origin] ?? 1)
        const nextPath = [...anc.path, e]
        if (e.polarity > 0 && universal && !knownPos.has(objCanon)) {
          knownPos.set(objCanon, {
            polarity: 1,
            dist: nextDist,
            tier: nextTier,
            universal,
            isDefault: Boolean(e.isDefault),
            path: nextPath
          })
        } else if (e.polarity < 0 && universal && !knownNeg.has(objCanon)) {
          knownNeg.set(objCanon, {
            polarity: -1,
            dist: nextDist,
            tier: nextTier,
            universal,
            isDefault: Boolean(e.isDefault),
            path: nextPath
          })
        }
      }
    }
  }

  const ruleEdges = facts.sessionFacts.filter(e => {
    if (e.scope?.mode === 'believe') return false
    if (Array.isArray(e.antecedents) && e.antecedents.length >= 1) return true
    if (!['has_prop', 'implies', 'is_a', 'capable_of'].includes(e.rel)) return false
    // A single-antecedent rule has a non-entity property/category subject ("green", "green things", "cold things")
    return !sameTerm(e.subject, s, cs)
  })

  if (!ruleEdges.length) return derivedEdges

  const firedRuleIds = new Set()
  for (let round = 0; round < maxRounds; round++) {
    let changed = false
    for (const rule of ruleEdges) {
      const ruleKey = rule.id || rule.key || `${rule.rel}|${rule.subject}|${rule.object}|${rule.polarity}`
      if (firedRuleIds.has(ruleKey)) continue
      if (rule.targetEntity && !sameTerm(rule.targetEntity, s, cs)) continue

      let reqAntecedents = []
      if (Array.isArray(rule.antecedents) && rule.antecedents.length >= 1) {
        reqAntecedents = rule.antecedents
          .map(a => {
            const rawA = String(a ?? '').trim()
            if (rawA.startsWith('!not:')) {
              const inner = canonicalTerm(rawA.slice(5), cs?.terms)
              return inner ? `!not:${inner}` : ''
            }
            return canonicalTerm(rawA, cs?.terms)
          })
          .filter(Boolean)
      } else {
        const strippedSubj = stripGenericRuleSubject(rule.rawSubject || rule.subject)
        const antCanon = canonicalTerm(strippedSubj, cs?.terms)
        if (antCanon) reqAntecedents = [antCanon]
      }
      if (!reqAntecedents.length) continue

      const matchedEntries = []
      let allSatisfied = true
      for (const ant of reqAntecedents) {
        const wantNeg = ant.startsWith('!not:')
        const cleanAnt = wantNeg ? ant.slice(5) : ant
        const pool = wantNeg ? knownNeg : knownPos
        let hit = pool.get(cleanAnt)
        if (!hit) {
          for (const [kp, val] of pool.entries()) {
            if (sameTerm(kp, cleanAnt, cs)) {
              hit = val
              break
            }
          }
        }
        if (!hit) {
          allSatisfied = false
          break
        }
        matchedEntries.push(hit)
      }
      if (!allSatisfied) continue

      firedRuleIds.add(ruleKey)
      const objCanon = canonicalTerm(rule.object, cs?.terms)
      if (!objCanon) continue
      const universal = matchedEntries.every(m => m.universal) && isUniversalEdge(rule)
      const maxDist = Math.max(...matchedEntries.map(m => m.dist)) + 1
      const minTier = Math.min(...matchedEntries.map(m => m.tier), TIER_RANK[rule.origin] ?? 3)
      const isDefault = matchedEntries.some(m => m.isDefault) || Boolean(rule.isDefault)
      const mergedPath = []
      const seenStep = new Set()
      for (const m of matchedEntries) {
        for (const st of m.path) {
          const sk = st.id || st.key || JSON.stringify(st)
          if (!seenStep.has(sk)) {
            seenStep.add(sk)
            mergedPath.push(st)
          }
        }
      }
      mergedPath.push(rule)

      const outRel = rule.rel === 'implies' ? 'has_prop' : rule.rel
      derivedEdges.push({
        rel: outRel,
        object: objCanon,
        polarity: rule.polarity,
        weight: rule.weight ?? 1,
        tier: minTier,
        dist: maxDist,
        isDefault,
        universal,
        path: mergedPath
      })
      if (rule.polarity > 0 && universal && (outRel === 'has_prop' || outRel === 'is_a') && !knownPos.has(objCanon)) {
        knownPos.set(objCanon, {
          polarity: 1,
          dist: maxDist,
          tier: minTier,
          universal,
          isDefault,
          path: mergedPath
        })
        changed = true
      } else if (rule.polarity < 0 && universal && (outRel === 'has_prop' || outRel === 'is_a') && !knownNeg.has(objCanon)) {
        knownNeg.set(objCanon, {
          polarity: -1,
          dist: maxDist,
          tier: minTier,
          universal,
          isDefault,
          path: mergedPath
        })
        changed = true
      }
    }
    if (!changed) break
  }

  return derivedEdges
}

function solveDeductive(subject, rel, object, facts, cs, isWhQuestion = false, {prop = '', strictRuleWorld = false} = {}) {
  const rawCleanSubj = String(subject ?? '').replace(/^(?:my|our)\s+/i, '').trim()
  const s = canonicalTerm(rawCleanSubj || subject, cs?.terms)
  const o = canonicalTerm(object, cs?.terms)
  const ancestors = getAncestors(s, facts, cs, 6)
  const forwardDerived = deriveForwardRuleFacts(s, ancestors, facts, cs)
  const sessionNamedOnly = facts.sessionFacts.some(f => sameTerm(f.subject, s, cs)) && !cs.hasTerm(s)
  const sessionStoryParticipant = facts.sessionFacts.some(
    f =>
      sameTerm(f.subject, s, cs) ||
      sameTerm(f.object, s, cs) ||
      (f.binaryObj && sameTerm(f.binaryObj, s, cs)) ||
      (f.rel === 'negated_event' && String(f.rawObject || f.object || '').toLowerCase().includes(s))
  )
  const isGeoPlace = ancestors.some(
    a =>
      Boolean(cs?.capitalCityOf?.(a.term) || cs?.capitalCountryOf?.(a.term)) ||
      ['location', 'region', 'municipality', 'country', 'city'].includes(a.term)
  )

  if (rel === 'at_loc' && facts.sessionFacts.some(f => f.rel === 'moves_to' && f.polarity > 0 && sameTerm(f.subject, s, cs))) {
    return solveTemporal(s, rel, o, facts, cs, prop)
  }

  // Open WH query ("What is a seat used for?", "Where is the flowerpot?", "What is my favourite drink?")
  const openObj = !o || sameTerm(s, o, cs)
  if (openObj && ['used_for', 'at_loc', 'made_of', 'capable_of', 'has_part', 'has_prop', 'is_a'].includes(rel)) {
    const hits = []
    for (const anc of ancestors) {
      if (rel === 'is_a' && anc.dist > 0) continue
      if (anc.dist > 2) continue
      for (const e of getAllEdgesFor(anc.term, rel, facts, cs)) {
        if (e.polarity <= 0) continue
        if (rel === 'at_loc' && e.origin === 'commonsense' && (sessionStoryParticipant || (anc.dist > 0 && (sessionNamedOnly || isGeoPlace)))) continue
        hits.push({val: String(e.rawObject || e.object || '').trim(), tier: edgeTier(e), dist: anc.dist, weight: e.weight ?? 1, edge: e})
      }
    }
    if (hits.length) {
      hits.sort((a, b) => b.tier - a.tier || a.dist - b.dist || b.weight - a.weight)
      const uniqueVals = []
      const topEdges = []
      for (const h of hits) {
        if (h.val && !uniqueVals.some(x => x.toLowerCase() === h.val.toLowerCase())) {
          uniqueVals.push(h.val)
          topEdges.push(h.edge)
          if (uniqueVals.length >= 3) break
        }
      }
      return {
        verdict: 'yes',
        openQuery: true,
        values: uniqueVals,
        polarity: 1,
        op: 'check',
        rel,
        subject: s,
        object: uniqueVals[0],
        steps: topEdges.map(edgeText),
        sources: [...new Set(topEdges.map(e => e.origin))]
      }
    }
  }

  if (rel === 'is_a') {
    const directNeg = []
    for (const anc of ancestors) {
      for (const e of getAllEdgesFor(anc.term, 'is_a', facts, cs)) {
        if (e.polarity < 0 && sameTerm(e.object, o, cs)) {
          directNeg.push({polarity: -1, weight: e.weight ?? 1, tier: TIER_RANK[e.origin] ?? 1, dist: anc.dist, isDefault: Boolean(e.isDefault), path: [...anc.path, e]})
        }
      }
      // Symmetric universal disjointness (`No Y is an X`: `is_a(o, anc.term, polarity < 0, universal)` => `s` (an `X`) is NOT a `Y`!)
      for (const e of [...facts.sessionFacts, ...facts.kbFacts]) {
        if (e.rel === 'is_a' && e.polarity < 0 && isUniversalEdge(e) && sameTerm(e.subject, o, cs) && sameTerm(e.object, anc.term, cs)) {
          directNeg.push({polarity: -1, weight: e.weight ?? 1, tier: TIER_RANK[e.origin] ?? 1, dist: anc.dist, isDefault: Boolean(e.isDefault), path: [...anc.path, e]})
        }
      }
    }
    const posMatch = ancestors.find(a => a.dist > 0 && sameTerm(a.term, o, cs))
    for (const anc of ancestors) {
      if (cs.areDisjoint(anc.term, o)) {
        if (posMatch) {
          return {verdict: 'contradiction', polarity: 0, op: 'check', rel, subject: s, object: o, steps: [...anc.path.map(edgeText), `${anc.term} is disjoint from ${o}`], sources: ['session', 'commonsense']}
        }
        return {verdict: 'no', polarity: -1, op: 'check', rel, subject: s, object: o, steps: [...anc.path.map(edgeText), `${anc.term} is disjoint from ${o}`], sources: ['commonsense']}
      }
    }
    if (posMatch) {
      if (!posMatch.universal) {
        return {verdict: 'unknown', partial: true, polarity: 0, op: 'check', rel, subject: s, object: o, steps: posMatch.path.map(edgeText), sources: [...new Set(posMatch.path.map(e => e.origin))]}
      }
      return {verdict: 'yes', polarity: 1, op: 'check', rel, subject: s, object: o, steps: posMatch.path.map(edgeText), sources: [...new Set(posMatch.path.map(e => e.origin))]}
    }
    if (directNeg.length) {
      const w = chooseWinner(directNeg).winner
      return {verdict: 'no', polarity: -1, op: 'check', rel, subject: s, object: o, steps: w.path.map(edgeText), sources: [...new Set(w.path.map(e => e.origin))]}
    }
    // Modus Tollens: All O are P, S is not P => S is not O
    for (const rule of [...facts.sessionFacts, ...facts.kbFacts]) {
      if (rule.polarity > 0 && isUniversalEdge(rule) && sameTerm(rule.subject, o, cs)) {
        const negS = facts.sessionFacts.find(f => f.polarity < 0 && f.rel === rule.rel && sameTerm(f.subject, s, cs) && sameTerm(f.object, rule.object, cs))
        if (negS) {
          return {verdict: 'no', polarity: -1, op: 'check', rel, subject: s, object: o, steps: [edgeText(rule), edgeText(negS)], sources: ['session']}
        }
      }
    }
    return {verdict: 'unknown', polarity: 0, op: 'check', rel, subject: s, object: o, steps: [], sources: []}
  }

  const hasExplicitPositiveRuleDerivation = forwardDerived.some(
    d => (d.rel === rel || (rel === 'has_prop' && d.rel === 'is_a')) && d.polarity > 0 && d.universal && sameTerm(d.object, o, cs)
  )
  const isStrictFormalRuleWorld =
    Boolean(strictRuleWorld) ||
    facts.sessionFacts.some(
      f =>
        (Array.isArray(f.antecedents) && f.antecedents.length >= 1) ||
        (isUniversalEdge(f) && !sameTerm(f.subject, s, cs) && /^(?:all|every|each|any|no)\b/i.test(String(f.rawSubject || '')))
    )

  const candidates = []
  const partialCandidates = []
  for (const anc of ancestors) {
    for (const e of getAllEdgesFor(anc.term, rel, facts, cs)) {
      // Skip multi-antecedent conjunctive rules during single-ancestor lookup (evaluated strictly via `forwardDerived`!)
      if (Array.isArray(e.antecedents) && e.antecedents.length >= 2) continue
      if (e.targetEntity && !sameTerm(e.targetEntity, s, cs)) continue
      const eObj = canonicalTerm(e.object, cs?.terms)
      const isPartial = !anc.universal || NON_UNIVERSAL_WEIGHTS.has(e.weightLabel)
      if (sameTerm(eObj, o, cs)) {
        const cand = {polarity: e.polarity, weight: e.weight ?? 1, tier: TIER_RANK[e.origin] ?? 1, dist: anc.dist, isDefault: Boolean(e.isDefault), path: [...anc.path, e]}
        if (isPartial) partialCandidates.push(cand)
        else candidates.push(cand)
      } else if (e.polarity > 0 && !isStrictFormalRuleWorld && !hasExplicitPositiveRuleDerivation && mutuallyExclusive(eObj, o, cs)) {
        // Mutual exclusion (e.g. green != red) is a default world heuristic; never overrides an explicit universal session rule (`All green, cold things are red`)!
        const cand = {polarity: -1, weight: e.weight ?? 1, tier: TIER_RANK[e.origin] ?? 1, dist: anc.dist + 2, isDefault: true, excludedBy: eObj, path: [...anc.path, e]}
        if (isPartial) partialCandidates.push(cand)
        else candidates.push(cand)
      }
    }
  }

  for (const d of forwardDerived) {
    if (d.rel !== rel && !(rel === 'has_prop' && d.rel === 'is_a')) continue
    if (sameTerm(d.object, o, cs)) {
      const cand = {polarity: d.polarity, weight: d.weight, tier: d.tier, dist: d.dist, isDefault: d.isDefault, path: d.path}
      if (!d.universal) partialCandidates.push(cand)
      else candidates.push(cand)
    } else if (d.polarity > 0 && !hasExplicitPositiveRuleDerivation && mutuallyExclusive(d.object, o, cs)) {
      const cand = {polarity: -1, weight: d.weight, tier: d.tier, dist: d.dist + 2, isDefault: true, excludedBy: d.object, path: d.path}
      if (!d.universal) partialCandidates.push(cand)
      else candidates.push(cand)
    }
  }

  const pick = chooseWinner(candidates)
  if (pick.status === 'contradiction' || pick.status === 'conflict') {
    return {verdict: pick.status, polarity: 0, op: 'check', rel, subject: s, object: o, steps: pick.conflicts.flatMap(c => c.path.map(edgeText)), sources: ['session']}
  }
  if (pick.status === 'decided' && pick.winner) {
    const w = pick.winner
    return {verdict: w.polarity > 0 ? 'yes' : 'no', polarity: w.polarity, op: 'check', rel, subject: s, object: o, steps: w.path.map(edgeText), sources: [...new Set(w.path.map(e => e.origin))]}
  }
  if (partialCandidates.length) {
    const pw = partialCandidates[0]
    return {verdict: 'unknown', partial: true, polarity: 0, op: 'check', rel, subject: s, object: o, steps: pw.path.map(edgeText), sources: [...new Set(pw.path.map(e => e.origin))]}
  }
  return {verdict: 'unknown', polarity: 0, op: 'check', rel, subject: s, object: o, steps: [], sources: []}
}

// Parse a kinship edge from a `reasonState` premise (supports `prop="mother"`, `"Bob's mother"`, or `"mother of Bob"`).
function extractKinshipSeedEdges(sessionFacts) {
  const edges = []
  for (const f of sessionFacts ?? []) {
    if (f.polarity <= 0 || f.scope?.mode === 'believe') continue
    const rawS = String(f.rawSubject || f.subject || '').trim()
    const rawO = String(f.rawObject || f.object || '').trim()
    const rawP = String(f.prop || '').trim()
    if (!rawS || !rawO) continue

    if (rawP) {
      const k = lookupKinshipTerm(rawP)
      if (k) {
        edges.push({
          from: rawS,
          to: rawO,
          rawFrom: rawS,
          rawTo: rawO,
          base: k.base,
          fromGender: f.fromGender || k.gender,
          toGender: f.toGender || null,
          step: `${rawS} is ${k.word} of ${rawO}`
        })
        continue
      }
    }
    // Check `"Bob's mother"` or `"the mother of Bob"` in `rawO` ("Alice is Bob's mother")
    const genMatch = rawO.match(/^(.+?)(?:'s|’s)\s+([a-z\s-]+)$/i)
    if (genMatch) {
      const k = lookupKinshipTerm(genMatch[2])
      if (k) {
        const target = genMatch[1].trim()
        edges.push({from: rawS, to: target, rawFrom: rawS, rawTo: target, base: k.base, fromGender: k.gender, step: `${rawS} is ${target}'s ${k.word}`})
        continue
      }
    }
    const ofMatch = rawO.match(/^(?:the\s+|a\s+|an\s+)?([a-z\s-]+?)\s+of\s+(.+)$/i)
    if (ofMatch) {
      const k = lookupKinshipTerm(ofMatch[1])
      if (k) {
        const target = ofMatch[2].trim()
        edges.push({from: rawS, to: target, rawFrom: rawS, rawTo: target, base: k.base, fromGender: k.gender, step: `${rawS} is ${k.word} of ${target}`})
        continue
      }
    }
    // Check `"Bob's mother"` in `rawS` ("Bob's mother is Alice")
    const subjGen = rawS.match(/^(.+?)(?:'s|’s)\s+([a-z\s-]+)$/i)
    if (subjGen) {
      const k = lookupKinshipTerm(subjGen[2])
      if (k) {
        const target = subjGen[1].trim()
        edges.push({from: rawO, to: target, rawFrom: rawO, rawTo: target, base: k.base, fromGender: k.gender, step: `${rawO} is ${target}'s ${k.word}`})
      }
    }
  }
  return edges
}

function solveKinship(subject, rel, object, prop, facts, isWhQuestion = false) {
  const seedEdges = extractKinshipSeedEdges(facts.sessionFacts)
  if (!seedEdges.length) return null
  const closure = inferKinshipClosure(seedEdges, 5)

  // Unpack `object` if given as `"Clara's grandmother"` or `"grandmother of Clara"`
  let effObj = String(object ?? '').trim()
  let effRole = String(prop ?? '').trim()
  const objGen = effObj.match(/^(.+?)(?:'s|’s)\s+([a-z\s-]+)$/i)
  if (objGen && lookupKinshipTerm(objGen[2])) {
    effObj = objGen[1].trim()
    effRole = objGen[2].trim()
  } else {
    const objOf = effObj.match(/^(?:the\s+|a\s+|an\s+)?([a-z\s-]+?)\s+of\s+(.+)$/i)
    if (objOf && lookupKinshipTerm(objOf[1])) {
      effRole = objOf[1].trim()
      effObj = objOf[2].trim()
    }
  }
  const subjGen = String(subject ?? '').trim().match(/^(.+?)(?:'s|’s)\s+([a-z\s-]+)$/i)
  let effSubj = String(subject ?? '').trim()
  if (subjGen && lookupKinshipTerm(subjGen[2]) && (!effObj || WH_WORDS.has(effObj.toLowerCase()))) {
    effObj = subjGen[1].trim()
    effRole = subjGen[2].trim()
    effSubj = ''
  }

  const subjIsEmptyOrWh = !effSubj || WH_WORDS.has(effSubj.toLowerCase())
  const roleSpec = lookupKinshipTerm(effRole)

  // 1. Entity WH-query: "Who is Clara's grandmother?" (`subj='', effObj='Clara', effRole='grandmother'`)
  if ((isWhQuestion || subjIsEmptyOrWh) && subjIsEmptyOrWh && effObj && roleSpec) {
    const hits = closure.findRelativesOf(effObj, effRole)
    if (hits.length) {
      return {
        verdict: 'yes',
        openQuery: true,
        values: hits.map(h => h.displayFrom),
        polarity: 1,
        op: 'check',
        rel: 'kinship',
        subject: hits[0].displayFrom,
        object: hits[0].displayTo,
        prop: hits[0].label,
        steps: hits[0].steps,
        sources: ['session']
      }
    }
    return {verdict: 'unknown', polarity: 0, op: 'check', rel: 'kinship', subject: '', object: effObj, prop: effRole, steps: [], sources: ['session']}
  }

  // 2. Relation WH-query: "How is Alice related to Clara?" (`effSubj='Alice', effObj='Clara', !roleSpec`)
  if (effSubj && effObj && !roleSpec && (isWhQuestion || ['kinship', 'related', 'relation'].includes(effRole.toLowerCase()))) {
    const hit = closure.queryPair(effSubj, effObj)
    if (hit) {
      return {
        verdict: 'yes',
        openQuery: true,
        values: [hit.label],
        polarity: 1,
        op: 'check',
        rel: 'kinship',
        subject: hit.displayFrom,
        object: hit.displayTo,
        prop: hit.label,
        steps: hit.steps,
        sources: ['session']
      }
    }
    return {verdict: 'unknown', polarity: 0, op: 'check', rel: 'kinship', subject: effSubj, object: effObj, steps: [], sources: ['session']}
  }

  // 3. Polar kinship check: "Is Alice Clara's grandmother?" (`effSubj='Alice', effObj='Clara', roleSpec`)
  if (effSubj && effObj && roleSpec) {
    const m = closure.matchesRole(effSubj, effObj, effRole)
    if (!m.matched) {
      return {verdict: 'unknown', polarity: 0, op: 'check', rel: 'kinship', subject: effSubj, object: effObj, prop: effRole, steps: [], sources: ['session']}
    }
    return {
      verdict: m.verdict,
      polarity: m.verdict === 'yes' ? 1 : -1,
      op: 'check',
      rel: 'kinship',
      subject: m.actual.displayFrom,
      object: m.actual.displayTo,
      prop: effRole,
      actualRelation: m.actual.label,
      steps: m.actual.steps,
      sources: ['session']
    }
  }
  return null
}

function extractSpatialSeedEdges(sessionFacts) {
  const edges = []
  for (const f of sessionFacts ?? []) {
    if (f.polarity <= 0 || f.scope?.mode === 'believe') continue
    const rawS = canonicalizeSpatialEntity(f.rawSubject || f.subject || '')
    const rawO = String(f.rawObject || f.object || '').trim()
    const rawP = String(f.prop || '').trim()
    if (!rawS || !rawO) continue

    if (rawP) {
      const sp = lookupSpatialRelation(rawP)
      if (sp) {
        const cleanO = canonicalizeSpatialEntity(rawO)
        edges.push({from: rawS, to: cleanO, rawFrom: rawS, rawTo: cleanO, spatial: sp})
      }
    }
  }
  return edges
}

function solveSpatial(subject, rel, object, prop, facts, isWhQuestion = false) {
  const seedEdges = extractSpatialSeedEdges(facts.sessionFacts)
  if (!seedEdges.length) return null
  const closure = inferSpatialClosure(seedEdges, 8)

  let effSubj = canonicalizeSpatialEntity(subject)
  let effObj = canonicalizeSpatialEntity(String(object ?? '').trim())
  let effSpat = lookupSpatialRelation(prop) || lookupSpatialRelation(effObj)
  if (effSpat && lookupSpatialRelation(effObj)) effObj = ''
  const subjIsEmptyOrWh = !effSubj || WH_WORDS.has(effSubj.toLowerCase())

  // 1. Entity WH-query: "What is to the right of the cup?" (`subj='', effObj='cup', effSpat='right'`)
  if ((isWhQuestion || subjIsEmptyOrWh) && subjIsEmptyOrWh && effObj && effSpat) {
    const hits = closure.findEntitiesAtRelationTo(effObj, effSpat)
    if (hits.length) {
      return {
        verdict: 'yes',
        openQuery: true,
        values: hits.map(h => h.entity),
        polarity: 1,
        op: 'check',
        rel: 'spatial',
        subject: hits[0].entity,
        object: effObj,
        prop: effSpat.display,
        steps: hits[0].steps,
        sources: ['session']
      }
    }
    return {verdict: 'unknown', polarity: 0, op: 'check', rel: 'spatial', subject: '', object: effObj, prop: effSpat.display, steps: [], sources: ['session']}
  }

  // 2. Direction WH-query: "Where is A relative to C?" / "What is the relation of A to C?" (`effSubj='A', effObj='C', !effSpat`)
  if (effSubj && effObj && !effSpat && (isWhQuestion || ['spatial', 'direction', 'relative', 'relation', 'position'].includes(String(prop ?? '').toLowerCase()))) {
    const desc = closure.describePair(effSubj, effObj)
    if (desc) {
      return {
        verdict: 'yes',
        openQuery: true,
        values: [desc.display],
        polarity: 1,
        op: 'check',
        rel: 'spatial',
        subject: desc.displayFrom,
        object: desc.displayTo,
        prop: desc.display,
        steps: desc.steps,
        sources: ['session']
      }
    }
    return {verdict: 'unknown', polarity: 0, op: 'check', rel: 'spatial', subject: effSubj, object: effObj, steps: [], sources: ['session']}
  }

  // 3. Polar spatial check: "Is A northwest of C?", "Is C to the right of A?", "Is coin inside box?"
  if (effSubj && effObj && effSpat) {
    const chk = closure.checkRelation(effSubj, effObj, effSpat)
    return {
      verdict: chk.verdict,
      polarity: chk.verdict === 'yes' ? 1 : chk.verdict === 'no' ? -1 : 0,
      op: 'check',
      rel: 'spatial',
      subject: effSubj,
      object: effObj,
      prop: effSpat.display,
      ...(chk.actual ? {actualSpatial: chk.actual} : {}),
      steps: chk.steps,
      sources: ['session']
    }
  }
  return null
}

function solveAntonym(subject, object, facts, cs, isWhQuestion = false) {
  const s = canonicalTerm(subject, cs?.terms)
  const o = canonicalTerm(object, cs?.terms)
  if (!s) return {verdict: 'unknown', polarity: 0, op: 'check', rel: 'antonym_of', subject: s, object: o, steps: [], sources: []}
  const ants = new Set(cs?.antonymsOf?.(s) ?? [])
  const sources = new Set(ants.size ? ['commonsense'] : [])
  for (const kf of [...facts.sessionFacts, ...facts.kbFacts]) {
    if (kf.rel === 'antonym_of' && kf.polarity > 0) {
      if (sameTerm(kf.subject, s, cs)) {
        ants.add(kf.object)
        sources.add(kf.source || kf.origin || 'knowledge')
      } else if (sameTerm(kf.object, s, cs)) {
        ants.add(kf.subject)
        sources.add(kf.source || kf.origin || 'knowledge')
      }
    }
  }
  const invComp = lookupComparativeAxis(s)?.inverse
  if (invComp) {
    ants.add(invComp)
    sources.add('lexicon.comparatives')
  }
  const antList = [...ants]
  if ((isWhQuestion && (!o || sameTerm(s, o, cs))) || !o) {
    if (!antList.length) return {verdict: 'unknown', polarity: 0, op: 'check', rel: 'antonym_of', subject: s, object: '', steps: [], sources: []}
    return {
      verdict: 'yes',
      openQuery: true,
      values: antList.slice(0, 3),
      polarity: 1,
      op: 'check',
      rel: 'antonym_of',
      subject: s,
      object: antList[0],
      steps: [`${s} is opposite to ${antList[0]}`],
      sources: [...sources]
    }
  }
  const isAnt = antList.some(a => sameTerm(a, o, cs))
  if (isAnt) {
    return {
      verdict: 'yes',
      polarity: 1,
      op: 'check',
      rel: 'antonym_of',
      subject: s,
      object: o,
      steps: [`${s} and ${o} are antonyms`],
      sources: [...sources]
    }
  }
  if (sameTerm(s, o, cs)) {
    return {verdict: 'no', polarity: -1, op: 'check', rel: 'antonym_of', subject: s, object: o, steps: [`${s} is identical to ${o}`], sources: ['solver']}
  }
  return {verdict: 'unknown', polarity: 0, op: 'check', rel: 'antonym_of', subject: s, object: o, steps: [], sources: [...sources]}
}

function collectLiveEntityTerms(reasonState, sessionState, cs) {
  const rs = ensureReasonState(reasonState)
  const terms = new Set()
  const add = raw => {
    const clean = String(raw ?? '').replace(/^(?:the|a|an)\s+/i, '').trim()
    if (!clean) return
    terms.add(clean.toLowerCase())
    const canon = canonicalTerm(clean, cs?.terms)
    if (canon) terms.add(canon)
  }
  for (const p of rs.premises) {
    if (!p || p.retracted) continue
    add(p.rawSubject || p.subject)
    add(p.rawObject || p.object)
    if (p.rawTargetEntity || p.targetEntity) add(p.rawTargetEntity || p.targetEntity)
  }
  for (const f of activeSessionFacts(sessionState).values()) {
    if (f.role) add(f.role)
    for (const a of f.aliases ?? []) add(a)
    if (f.value) add(f.value)
  }
  return terms
}

// Review 79 & 81 clause-grounded parameter resolution inside `tool.reason-assert`
// (conjunctive antecedents, embedded NP kinship, and relational shell nouns).
export async function resolveReasonAssertFromClause({
  rel,
  polarity,
  weight,
  subject,
  object,
  prop,
  reading = [],
  reasonState = null,
  sessionState = null,
  cs = emptyCommonsense(),
  kb = null
}) {
  const resolutions = []
  let resolvedRel = rel
  let resolvedPolarity = polarity
  let resolvedWeight = weight
  let resolvedSubject = String(subject ?? '').trim()
  let resolvedObject = String(object ?? '').trim()
  let resolvedProp = String(prop ?? '').trim()
  let antecedents = null
  let antecedentFreeVar = false
  let targetEntity = null
  let fromGender = null
  let toGender = null

  let binaryRel = null
  let binarySubj = null
  let binaryObj = null
  let relativeClauses = null
  let ruleQuantifier = null
  let existentialObj = false
  let siblingAssertions = []

  if (!Array.isArray(reading) || !reading.length) {
    return {
      rel: resolvedRel,
      polarity: resolvedPolarity,
      weight: resolvedWeight,
      subject: resolvedSubject,
      object: resolvedObject,
      prop: resolvedProp,
      antecedents,
      antecedentFreeVar,
      targetEntity,
      fromGender,
      toGender,
      binaryRel,
      binarySubj,
      binaryObj,
      relativeClauses,
      ruleQuantifier,
      existentialObj,
      siblingAssertions,
      resolutions
    }
  }

  const proj = projectPartReading(reading)
  if (kb?.isGenericTopNoun) {
    for (const lem of proj.contentLemmas) {
      await kb.isGenericTopNoun(lem)
    }
  }

  const {relationalPair, embeddedClaim} = extractFramingAndRelationalTarget(reading)
  const isMetaSpan = async val => {
    const clean = String(val ?? '').replace(/^(?:the|a|an|those|these|this|that)\s+/i, '').trim().toLowerCase()
    if (!clean) return true
    if (relationalPair?.headText && clean === relationalPair.headText) return true
    if (embeddedClaim?.framingTokens?.has(clean)) return true
    return Boolean(await kb?.isMetaOrRelationalNoun?.(clean))
  }

  // 1. Conjunctive / conditional rule antecedent recovery ("All green, cold things are red.", "If X is big and furry then X is nice.", "If someone likes the bald eagle then they need the bald eagle.")
  // Do NOT squash universal binary relational Horn clauses with relative clauses ("Every cat that chases a mouse sees a dog" — Astra §5)!
  const hasBinaryRelativeHornClause = extractReadingClauses(reading).some(
    cl => cl.form === 'declarative' && cl.predicate?.kind === 'binary_rel' && cl.verbLemma !== 'be' && cl.relativeClauses?.length > 0
  )
  const conjRules = hasBinaryRelativeHornClause
    ? []
    : extractConjunctiveRulesFromReading(reading, {isGenericHeadFn: kb?.peekIsGenericTopNoun})
  if (conjRules.length) {
    const subjLooksSpecificProper =
      Boolean(resolvedSubject) &&
      /^[A-Z][\p{L}'-]+$/u.test(resolvedSubject) &&
      !(await isMetaSpan(resolvedSubject))
    const cleanResObjLow = resolvedObject.replace(/^(?:the|a|an)\s+/i, '').trim().toLowerCase()
    const matchedRule = conjRules.find(
      r =>
        resolvedObject &&
        (sameTerm(r.consequent, resolvedObject, cs) ||
          (cleanResObjLow && r.consequent.toLowerCase().endsWith(' ' + cleanResObjLow))) &&
        (!subjLooksSpecificProper || (r.targetEntity && sameTerm(r.targetEntity, resolvedSubject, cs)))
    ) || null
    if (matchedRule && (matchedRule.kind === 'conditional' || matchedRule.antecedents?.length >= 2) && matchedRule.antecedents?.length >= 1) {
      antecedents = [...matchedRule.antecedents]
      antecedentFreeVar = Boolean(matchedRule.antecedentFreeVar)
      targetEntity = matchedRule.targetEntity || null
      const wantRuleRel = 'rel.' + (matchedRule.rel || 'has_prop')
      if (resolvedRel !== wantRuleRel) {
        resolutions.push({
          slot: 'rel',
          from: resolvedRel,
          to: wantRuleRel,
          evidence: 'strong:conjunctive-rule-rel'
        })
        resolvedRel = wantRuleRel
      }
      const joinedAnt = matchedRule.antecedents.join(', ')
      const cleanSubj = stripGenericRuleSubject(resolvedSubject, kb).toLowerCase()
      if (!cleanSubj || cleanSubj !== joinedAnt.toLowerCase()) {
        resolutions.push({
          slot: 'subject',
          from: resolvedSubject,
          to: joinedAnt,
          evidence: 'strong:conjunctive-rule-antecedents'
        })
        resolvedSubject = joinedAnt
      }
      if (!resolvedObject || (await isMetaSpan(resolvedObject)) || !sameTerm(resolvedObject, matchedRule.consequent, cs)) {
        resolutions.push({
          slot: 'object',
          from: resolvedObject,
          to: matchedRule.consequent,
          evidence: 'strong:conjunctive-rule-consequent'
        })
        resolvedObject = matchedRule.consequent
      }
      resolvedProp = ''
      if (matchedRule.polarity === 'neg' && stripPrefix(resolvedPolarity, 'mod.') === 'pos') {
        resolvedPolarity = 'mod.neg'
      }
    }
  }

  // 2. Embedded NP kinship triple normalization ("Ashley's daughter, Lillian, asked...")
  if (!antecedents) {
    const embKin = extractEmbeddedKinshipRelations(reading)
    if (embKin.length) {
      const hitKin =
        embKin.find(
          k =>
            (sameTerm(k.subject, resolvedSubject, cs) && sameTerm(k.object, resolvedObject, cs)) ||
            (sameTerm(k.subject, resolvedObject, cs) && sameTerm(k.object, resolvedSubject, cs)) ||
            (resolvedSubject.toLowerCase().includes(k.object.toLowerCase()) && sameTerm(k.subject, resolvedObject, cs)) ||
            ((sameTerm(k.subject, resolvedSubject, cs) || sameTerm(k.object, resolvedSubject, cs)) &&
              lookupKinshipTerm(resolvedObject)?.word === k.kinTerm)
        ) ||
        (embKin.length === 1 &&
        (lookupKinshipTerm(resolvedProp) ||
          lookupKinshipTerm(resolvedObject) ||
          lookupKinshipTerm(resolvedSubject) ||
          stripPrefix(resolvedRel, 'rel.') === 'has_prop')
          ? embKin[0]
          : null)

      if (hitKin) {
        fromGender = hitKin.gender || null
        toGender = hitKin.objectGender || null
        if (!sameTerm(resolvedSubject, hitKin.subject, cs) || !sameTerm(resolvedObject, hitKin.object, cs) || resolvedProp.toLowerCase() !== hitKin.kinTerm) {
          resolutions.push({
            slot: 'kinship',
            from: `${resolvedSubject}|${resolvedObject}|${resolvedProp}`,
            to: `${hitKin.subject}|${hitKin.object}|${hitKin.kinTerm}`,
            evidence: 'strong:embedded-np-kinship'
          })
          resolvedRel = 'rel.has_prop'
          resolvedSubject = hitKin.subject
          resolvedObject = hitKin.object
          resolvedProp = hitKin.kinTerm
        }
      }
    }
  }

  // 2b. Resolve 2D spatial clauses ("A is to the left of B.", "Crate B is not to the left of Crate C.") BEFORE shell-noun `of-to` fallback
  // so `"A"` and `"to the left of B"` are never mistaken for a shell noun `"A"` + `relationalPair('left', 'B')`!
  const allReadingClauses = extractReadingClauses(reading).filter(
    cl => cl.form === 'declarative' && !cl.isQuestion && !cl.isEntityDeclaration && !cl.isFragment && cl.subjectNP
  )
  const cleanQuantSubj = raw => String(raw ?? '').replace(/^(?:all|every|each|any|no|the|a|an)\s+/i, '').trim()
  const cleanConnObj = raw => String(raw ?? '').replace(/^[a-z]+ed\s+(?:to|with)\s+/i, '').replace(/^(?:to|with|the|a|an)\s+/i, '').trim()
  let handledSpatialClause = false

  if (!antecedents && allReadingClauses.length > 0) {
    for (const cl of allReadingClauses) {
      if (cl.verbLemma !== 'be') continue
      const parsedSp = cl.spatialPredicate
      if (!parsedSp) continue
      const spSubj = canonicalizeSpatialEntity(cl.subjectNP.rawText)
      const spObj = canonicalizeSpatialEntity(parsedSp.object)
      if (!spSubj || !spObj) continue
      if (allReadingClauses.length === 1 || (sameTerm(spSubj, canonicalizeSpatialEntity(resolvedSubject), cs) && (!resolvedObject || sameTerm(spObj, canonicalizeSpatialEntity(resolvedObject), cs)))) {
        const spDir = parsedSp.spatial.canonical
        const spPol = cl.negated ? 'mod.neg' : 'mod.pos'
        if (stripPrefix(resolvedRel, 'rel.') !== 'at_loc') {
          resolutions.push({slot: 'rel', from: resolvedRel, to: 'rel.at_loc', evidence: 'strong:clause-spatial-at_loc'})
          resolvedRel = 'rel.at_loc'
        }
        if (spSubj !== resolvedSubject) {
          resolutions.push({slot: 'subject', from: resolvedSubject, to: spSubj, evidence: 'strong:clause-spatial-subject'})
          resolvedSubject = spSubj
        }
        if (spObj !== resolvedObject) {
          resolutions.push({slot: 'object', from: resolvedObject, to: spObj, evidence: 'strong:clause-spatial-object'})
          resolvedObject = spObj
        }
        if (!lookupSpatialRelation(resolvedProp) || lookupSpatialRelation(resolvedProp)?.canonical !== spDir) {
          resolutions.push({slot: 'prop', from: resolvedProp, to: spDir, evidence: 'strong:clause-spatial-direction'})
          resolvedProp = spDir
        }
        if (stripPrefix(resolvedPolarity, 'mod.') !== stripPrefix(spPol, 'mod.')) {
          resolutions.push({slot: 'polarity', from: resolvedPolarity, to: spPol, evidence: 'strong:clause-spatial-polarity'})
          resolvedPolarity = spPol
        }
        handledSpatialClause = true
        break
      }
    }
  }

  // 3. Framing / relational shell noun fallback on binary assertion ("There is a path between Granite and Harbor.")
  if (!antecedents && !handledSpatialClause) {
    const liveTerms = collectLiveEntityTerms(reasonState, sessionState, cs)
    const isShell = async val => {
      const trimmed = String(val ?? '').trim()
      if (/^[A-Z]$/.test(trimmed)) return false
      const clean = trimmed.replace(/^(?:the|a|an)\s+/i, '').trim().toLowerCase()
      return !clean || ANAPHOR_WORDS.has(clean) || (!liveTerms.has(clean) && (await isMetaSpan(clean)))
    }
    const subjIsShell = await isShell(resolvedSubject)
    const objIsShell = await isShell(resolvedObject)
    if (subjIsShell || objIsShell) {
      if (relationalPair?.endpointA && relationalPair?.endpointB) {
        if (subjIsShell) {
          resolutions.push({
            slot: 'subject',
            from: resolvedSubject,
            to: relationalPair.endpointA,
            evidence: `strong:relational-noun-${relationalPair.pattern}`
          })
          resolvedSubject = relationalPair.endpointA
        }
        if (objIsShell || sameTerm(resolvedObject, resolvedSubject, cs)) {
          const nextObj = sameTerm(resolvedSubject, relationalPair.endpointA, cs)
            ? relationalPair.endpointB
            : relationalPair.endpointA
          resolutions.push({
            slot: 'object',
            from: resolvedObject,
            to: nextObj,
            evidence: `strong:relational-noun-${relationalPair.pattern}`
          })
          resolvedObject = nextObj
        }
      }
    }
  }

  // 3a-clause. Clause-grounded relation, negative quantifier ("No X is a Y"), `connected_to` restoration,
  // negated action event guard ("Ana did not pick up the key"), and Review 79 sibling premise fallback!
  const condSentSet = new Set((proj.sentences ?? []).filter(s => s.startsConditional).map(s => s.sentIdx))
  const nonCondDeclClauses = allReadingClauses.filter(cl => !condSentSet.has(cl.sentIdx ?? 0))
  const groundDeclPool = nonCondDeclClauses.length > 0 ? nonCondDeclClauses : allReadingClauses

  const objectAppearsInAnotherClause = Boolean(
    resolvedObject &&
      groundDeclPool.some(cl =>
        cl.complements.some(c => {
          const cClean = cleanConnObj(c.expandedText || c.text)
          return Boolean(cClean && sameTerm(cClean, cleanConnObj(resolvedObject), cs))
        }) && !sameTerm(cleanQuantSubj(cl.subjectNP.rawText), resolvedSubject, cs)
      )
  )

  if (!antecedents && !handledSpatialClause && allReadingClauses.length > 0) {
    const extractClauseComparativeMod = cl =>
      cl.complements.find(c => !c.marker && (comparativeOf(c.text) || extractComparativeMorph(c.text))) || null
    const isComparativeClause = cl =>
      Boolean(cl.complements.some(c => c.marker === 'than') && extractClauseComparativeMod(cl))
    const clauseTargetComp = cl => {
      if (cl.predicate?.rel === 'connected_to') {
        return cl.complements.find(c => c.marker === 'to' || c.marker === 'with') || cl.complements.at(-1) || null
      }
      if (isComparativeClause(cl) || ['more_than', 'less_than'].includes(stripPrefix(resolvedRel, 'rel.'))) {
        const thanC = cl.complements.find(c => c.marker === 'than')
        if (thanC) return thanC
      }
      return cl.complements.find(c => c.kind === 'nominal' && !c.marker) || cl.complements[0] || null
    }

    const matchedDeclClause =
      groundDeclPool.find(cl => {
        const csClean = cleanQuantSubj(cl.subjectNP.rawText)
        const tc = clauseTargetComp(cl)
        const coClean = tc ? cleanConnObj(tc.expandedText || tc.text) : ''
        return sameTerm(csClean, resolvedSubject, cs) && Boolean(coClean && resolvedObject && sameTerm(coClean, cleanConnObj(resolvedObject), cs))
      }) ||
      (!objectAppearsInAnotherClause && groundDeclPool.filter(cl => sameTerm(cleanQuantSubj(cl.subjectNP.rawText), resolvedSubject, cs)).length === 1
        ? groundDeclPool.find(cl => sameTerm(cleanQuantSubj(cl.subjectNP.rawText), resolvedSubject, cs))
        : null)

    if (matchedDeclClause) {
      const rawS = matchedDeclClause.subjectNP.rawText || ''
      const isNoQuant = /^no\s+/i.test(rawS)
      const isAllQuant = /^(?:all|every|each|any)\s+/i.test(rawS)
      if (isNoQuant) ruleQuantifier = 'no'
      else if (isAllQuant) ruleQuantifier = 'all'
      const clauseIsNeg = Boolean(matchedDeclClause.negated || isNoQuant || matchedDeclClause.predicate?.polarity === 'neg')

      // Restore negative quantifier / clause negation ("No grelp is a vonn." -> mod.neg + wt.never),
      // and restore positive polarity when matched clause is affirmative ("Harry is not big. Harry is white." -> mod.pos on "white")
      if (clauseIsNeg && stripPrefix(resolvedPolarity, 'mod.') !== 'neg') {
        resolutions.push({
          slot: 'polarity',
          from: resolvedPolarity,
          to: 'mod.neg',
          evidence: isNoQuant ? 'strong:clause-negative-quantifier-no' : 'strong:clause-syntactic-negation'
        })
        resolvedPolarity = 'mod.neg'
        if (isNoQuant && resolvedWeight !== 'wt.never') {
          resolutions.push({slot: 'weight', from: resolvedWeight, to: 'wt.never', evidence: 'strong:clause-negative-quantifier-no'})
          resolvedWeight = 'wt.never'
        }
      } else if (!clauseIsNeg && stripPrefix(resolvedPolarity, 'mod.') === 'neg') {
        resolutions.push({
          slot: 'polarity',
          from: resolvedPolarity,
          to: 'mod.pos',
          evidence: 'strong:clause-affirmative-copula'
        })
        resolvedPolarity = 'mod.pos'
        if (resolvedWeight === 'wt.never') {
          resolvedWeight = 'wt.all'
        }
      }
      const strippedS = cleanQuantSubj(rawS)
      if (isNoQuant && strippedS && /^no\s+/i.test(resolvedSubject)) {
        resolutions.push({slot: 'subject', from: resolvedSubject, to: strippedS, evidence: 'strong:strip-negative-quantifier'})
        resolvedSubject = strippedS
      }

      // Align object to the matched clause's own complement ONLY when `resolvedObject` does not match another clause's complement
      if (!objectAppearsInAnotherClause && allReadingClauses.length > 1 && matchedDeclClause.complements.length > 0) {
        const toOrFirst = clauseTargetComp(matchedDeclClause)
        const ownObj = toOrFirst ? cleanConnObj(toOrFirst.expandedText || toOrFirst.text) : ''
        if (ownObj && !sameTerm(ownObj, cleanConnObj(resolvedObject), cs)) {
          resolutions.push({slot: 'object', from: resolvedObject, to: ownObj, evidence: 'strong:align-same-clause-complement'})
          resolvedObject = ownObj
        }
      }

      // Align comparative relation & modifier `prop` when matched clause is a `than`-comparative ("Mabli is taller than Iorwerth")
      if (isComparativeClause(matchedDeclClause)) {
        const compMod = extractClauseComparativeMod(matchedDeclClause)
        const modText = compMod?.text?.trim() || ''
        if (!['more_than', 'less_than'].includes(stripPrefix(resolvedRel, 'rel.'))) {
          resolutions.push({slot: 'rel', from: resolvedRel, to: 'rel.more_than', evidence: 'strong:clause-comparative-than'})
          resolvedRel = 'rel.more_than'
        }
        if (modText && !resolvedProp) {
          resolutions.push({slot: 'prop', from: resolvedProp, to: modText, evidence: 'strong:clause-comparative-modifier'})
          resolvedProp = modText
        }
        if (resolvedProp && kb?.warmComparativeTerm) {
          await kb.warmComparativeTerm(resolvedProp)
        }
      }

      // Restore `rel.connected_to` when clause predicate is `connected_to` ("Kessel is connected to Dorsk.")
      if (matchedDeclClause.predicate?.rel === 'connected_to') {
        if (stripPrefix(resolvedRel, 'rel.') !== 'connected_to') {
          resolutions.push({slot: 'rel', from: resolvedRel, to: 'rel.connected_to', evidence: 'strong:clause-connected-to-predicate'})
          resolvedRel = 'rel.connected_to'
        }
        const toC = matchedDeclClause.complements.find(c => c.marker === 'to' || c.marker === 'with') || matchedDeclClause.complements.at(-1)
        const cleanEp = toC ? cleanConnObj(toC.expandedText || toC.text) : cleanConnObj(resolvedObject)
        if (cleanEp && cleanEp !== resolvedObject && !/\s+and\s+/i.test(resolvedObject)) {
          resolutions.push({slot: 'object', from: resolvedObject, to: cleanEp, evidence: 'strong:strip-connected-to-complement'})
          resolvedObject = cleanEp
        }
      }

      // Astra §2: Negated action events ("Ana did not pick up the key", "Ana did not go to the garden")
      // MUST NOT assert `holds_at` or `moves_to` or update object location state!
      const mVp = matchedDeclClause.verbLemma && kb?.verbSemanticProfile
        ? await kb.verbSemanticProfile(matchedDeclClause.verbLemma)
        : null
      if (
        matchedDeclClause.negated &&
        matchedDeclClause.verbLemma &&
        !['be', 'have'].includes(matchedDeclClause.verbLemma) &&
        Boolean(
          mVp?.isScheduleOrMotion ||
            mVp?.polarityDelta !== 0 ||
            mVp?.vnEffects?.includes('transfer_in') ||
            mVp?.vnEffects?.includes('transfer_out')
        )
      ) {
        const itemComp =
          matchedDeclClause.complements.find(c => c.kind === 'nominal' && !c.marker) ||
          matchedDeclClause.complements.find(c => c.kind === 'nominal') ||
          matchedDeclClause.complements[0]
        const itemClean = itemComp ? cleanQuantSubj(itemComp.text) : cleanQuantSubj(resolvedObject)
        const negPred = `${matchedDeclClause.verbLemma} ${itemClean}`.trim()
        resolutions.push({
          slot: 'rel',
          from: resolvedRel,
          to: 'rel.has_prop',
          evidence: 'strong:negated-action-event-does-not-mutate-location'
        })
        resolvedRel = 'rel.has_prop'
        resolvedPolarity = 'mod.neg'
        resolvedSubject = strippedS || resolvedSubject
        resolvedObject = negPred
        resolvedProp = ''
        binaryRel = matchedDeclClause.verbLemma
        binarySubj = resolvedSubject
        binaryObj = itemClean
      }
    }

    // Review 79 rest-of-request sibling premise fallback inside policy-selected `tool.reason-assert`
    // for multi-sentence universal/conditional/taxonomic/named-graph premise turns ("No grelp is a vonn. Every tusk is a grelp.",
    // "Smart, cold people are red. If someone is round then they are cold.", "Kessel is connected to Dorsk. Dorsk is connected to Ostrow.")
    for (const cr of conjRules) {
      if (!cr.antecedents?.length || !cr.consequent) continue
      if (antecedents && sameTerm(cr.consequent, resolvedObject, cs) && JSON.stringify(cr.antecedents) === JSON.stringify(antecedents)) {
        continue
      }
      siblingAssertions.push({
        rel: 'rel.' + (cr.rel || 'has_prop'),
        polarity: cr.polarity === 'neg' ? 'mod.neg' : 'mod.pos',
        weight: cr.quantifier === 'never' ? 'wt.never' : 'wt.all',
        subject: cr.antecedents.join(', '),
        object: cr.consequent,
        antecedents: cr.antecedents,
        ...(cr.antecedentFreeVar ? {antecedentFreeVar: true} : {}),
        ...(cr.targetEntity ? {targetEntity: cr.targetEntity} : {}),
        ruleQuantifier: cr.quantifier === 'never' ? 'no' : 'all'
      })
      resolutions.push({
        slot: 'sibling_rule',
        from: '',
        to: `${cr.antecedents.join('&')} -> ${cr.consequent}`,
        evidence: 'fallback:rest-of-request-sibling-rule'
      })
    }

    if (allReadingClauses.length > 1) {
      for (const sib of allReadingClauses) {
        if (sib === matchedDeclClause) continue
        if (condSentSet.has(sib.sentIdx ?? 0)) continue
        if (sib.subjectNP.isFirstPerson || sib.subjectNP.isSecondPerson || sib.subjectNP.isExpletive) continue
        if (sib.subjectNP.conjunctiveModifiers?.length >= 2) continue
        const sibRawS = sib.subjectNP.rawText || ''
        const sibHead = sib.subjectNP.rawTokens?.at(-1) || ''
        const sibIsPluralGeneric =
          Boolean(sib.subjectNP.isPlural) &&
          sib.verbText?.toLowerCase() === 'are' &&
          !/^[A-Z]/.test(sibHead)
        const sibIsNo = /^no\s+/i.test(sibRawS)
        const sibIsUniv = /^(?:all|every|each|any)\s+/i.test(sibRawS) || sibIsNo || sibIsPluralGeneric
        const sibIsConn = sib.predicate?.rel === 'connected_to' && !/\d/.test(sibRawS)
        let sibSubj = cleanQuantSubj(sibRawS)
        if (sibIsPluralGeneric && sib.subjectNP.rawTokens?.length >= 2 && Boolean(kb?.peekIsGenericTopNoun?.(sibHead.toLowerCase()))) {
          sibSubj = sib.subjectNP.rawTokens.slice(0, -1).join(' ').trim()
        }
        const sibIsComp =
          !sibIsUniv &&
          !sibIsConn &&
          sib.verbLemma === 'be' &&
          !sib.spatialPredicate &&
          isComparativeClause(sib)
        const sibIsGroundProperCopula =
          !sibIsUniv &&
          !sibIsConn &&
          !sibIsComp &&
          sib.verbLemma === 'be' &&
          !sib.spatialPredicate &&
          /^[A-Z][\p{L}'-]+$/u.test(sibSubj) &&
          sib.complements.length === 1 &&
          !sib.complements[0].marker &&
          !/\d/.test(sib.complements[0].text || '')
        if (!sibIsUniv && !sibIsConn && !sibIsComp && !sibIsGroundProperCopula) {
          continue
        }
        if (!sibSubj) continue
        if (sibIsComp) {
          const thanC = sib.complements.find(c => c.marker === 'than')
          const compMod = extractClauseComparativeMod(sib)
          const sibObj = thanC ? cleanQuantSubj(thanC.expandedText || thanC.text) : ''
          const sibProp = compMod?.text?.trim() || ''
          if (sibObj && sibProp) {
            if (sameTerm(sibSubj, resolvedSubject, cs) && sameTerm(sibObj, resolvedObject, cs)) {
              continue
            }
            if (kb?.warmComparativeTerm) await kb.warmComparativeTerm(sibProp)
            const sibPol = sib.negated || sibIsNo ? 'mod.neg' : 'mod.pos'
            siblingAssertions.push({
              rel: 'rel.more_than',
              polarity: sibPol,
              weight: 'wt.all',
              subject: sibSubj,
              object: sibObj,
              prop: sibProp
            })
            resolutions.push({
              slot: 'sibling_clause',
              from: '',
              to: `rel.more_than(${sibSubj}, ${sibObj}, ${sibProp})`,
              evidence: 'fallback:rest-of-request-sibling-comparative'
            })
          }
          continue
        }
        if (sibIsConn) {
          const toC = sib.complements.find(c => c.marker === 'to' || c.marker === 'with') || sib.complements.at(-1)
          const weightC = sib.complements.find(c => c.marker === 'with' && /\b(?:weight|cost|length|distance)\b.*[+-]?\d|^[+-]?\d+(?:\.\d+)?$/i.test(c.expandedText || c.text))
          const ep = toC ? cleanConnObj(toC.expandedText || toC.text) : ''
          if (ep && !/\bconnected\b/i.test(ep)) {
            siblingAssertions.push({
              rel: 'rel.connected_to',
              polarity: sib.negated || sibIsNo ? 'mod.neg' : 'mod.pos',
              weight: sibIsNo ? 'wt.never' : 'wt.all',
              subject: sibSubj,
              object: ep,
              ...(weightC ? {prop: weightC.expandedText || weightC.text} : {})
            })
            resolutions.push({slot: 'sibling_clause', from: '', to: `connected_to(${sibSubj}, ${ep})`, evidence: 'fallback:rest-of-request-sibling-clause'})
          }
        } else if (sib.complements[0]) {
          const c0 = sib.complements[0]
          const sibObj = cleanQuantSubj(c0.text)
          if (sibIsGroundProperCopula && sameTerm(sibSubj, resolvedSubject, cs) && sameTerm(sibObj, resolvedObject, cs)) {
            continue
          }
          const sibRel = c0.kind === 'modifier' ? 'rel.has_prop' : 'rel.is_a'
          const sibPol = sib.negated || sibIsNo ? 'mod.neg' : 'mod.pos'
          if (sibObj) {
            siblingAssertions.push({
              rel: sibRel,
              polarity: sibPol,
              weight: sibIsNo ? 'wt.never' : 'wt.all',
              subject: sibSubj,
              object: sibObj,
              ...(sibIsUniv ? {ruleQuantifier: sibIsNo ? 'no' : 'all'} : {})
            })
            resolutions.push({slot: 'sibling_clause', from: '', to: `${sibRel}(${sibSubj}, ${sibObj}, ${sibPol})`, evidence: 'fallback:rest-of-request-sibling-clause'})
          }
        }
      }
    }
  }

  // 3b. Weighted graph edge weight recovery on `connected_to` ("Node 0 is connected to node 2 with weight 3")
  if (stripPrefix(resolvedRel, 'rel.') === 'connected_to' && resolvedSubject && resolvedObject && !/[+-]?\d/.test(resolvedProp)) {
    const clauses = extractReadingClauses(reading)
    const hitGraphCl = clauses.find(cl => {
      if (!cl.subjectNP || !cl.complements?.length) return false
      const toC = cl.complements.find(c => c.marker === 'to' || c.marker === 'with') || cl.complements[0]
      return sameTerm(cl.subjectNP.rawText, resolvedSubject, cs) && toC && sameTerm(toC.expandedText || toC.text, resolvedObject, cs)
    })
    const weightC = hitGraphCl?.complements?.find(
      c => c.marker === 'with' && /\b(?:weight|cost|length|distance)\b.*[+-]?\d|^[+-]?\d+(?:\.\d+)?$/i.test(c.expandedText || c.text)
    )
    if (weightC) {
      const nextP = weightC.expandedText || weightC.text
      resolutions.push({
        slot: 'prop',
        from: resolvedProp,
        to: nextP,
        evidence: 'strong:clause-edge-weight'
      })
      resolvedProp = nextP
    }
  }

  // 4. Binary transitive relation preservation on `has_prop`/`is_a` assertions ("The rabbit needs the bald eagle", "Every cat that chases a mouse sees a dog")
  if (!antecedents && !binaryRel && ['has_prop', 'is_a'].includes(stripPrefix(resolvedRel, 'rel.')) && resolvedSubject && resolvedObject) {
    const wantNeg = stripPrefix(resolvedPolarity, 'mod.') === 'neg'
    const clauses = extractReadingClauses(reading)
    let hitActionClause = null
    for (const cl of clauses) {
      if (cl.form !== 'declarative' || cl.isFragment || !cl.subjectNP || !cl.complements.length) continue
      if (!cl.verbLemma || cl.verbLemma === 'be' || cl.verbLemma === 'have' || cl.predicate?.rel === 'connected_to') continue
      if (Boolean(cl.negated) !== wantNeg) continue
      const c0 = cl.complements[0]
      if (c0.marker) continue
      const sClean = cl.subjectNP.rawText.replace(/^(?:the|a|an|all|every|each|no)\s+/i, '').trim()
      const oClean = c0.text.replace(/^(?:the|a|an)\s+/i, '').trim()
      if (!sameTerm(sClean, resolvedSubject, cs) || !sameTerm(oClean, resolvedObject, cs)) continue
      if (resolvedProp && !sameTerm(cl.verbLemma, resolvedProp, cs) && cl.verbText.toLowerCase() !== resolvedProp.toLowerCase()) {
        continue
      }
      hitActionClause = cl
      break
    }
    if (hitActionClause) {
      const rawHitS = hitActionClause.subjectNP.rawText || ''
      if (/^no\s+/i.test(rawHitS)) ruleQuantifier = 'no'
      else if (/^(?:all|every|each|any)\s+/i.test(rawHitS)) ruleQuantifier = 'all'
      existentialObj = /^(?:a|an)\s+/i.test(String(hitActionClause.complements[0].text ?? '').trim())
      const sClean = rawHitS.replace(/^(?:the|a|an|all|every|each|any|no)\s+/i, '').trim()
      const oClean = hitActionClause.complements[0].text.replace(/^(?:the|a|an)\s+/i, '').trim()
      const actionPred = `${hitActionClause.verbLemma} ${oClean}`.trim()
      binaryRel = hitActionClause.verbLemma
      binarySubj = sClean
      binaryObj = oClean
      relativeClauses = hitActionClause.relativeClauses?.length ? hitActionClause.relativeClauses : null
      resolutions.push({
        slot: 'binary_rel',
        from: `${resolvedRel}(${resolvedSubject}, ${resolvedObject})`,
        to: `${binaryRel}(${binarySubj}, ${binaryObj})`,
        evidence: 'strong:transitive-clause-binary-rel-predicate'
      })
      resolvedRel = 'rel.has_prop'
      resolvedSubject = sClean
      resolvedObject = actionPred
      resolvedProp = ''
    }
  }

  return {
    rel: resolvedRel,
    polarity: resolvedPolarity,
    weight: resolvedWeight,
    subject: resolvedSubject,
    object: resolvedObject,
    prop: resolvedProp,
    antecedents,
    antecedentFreeVar,
    targetEntity,
    fromGender,
    toGender,
    binaryRel,
    binarySubj,
    binaryObj,
    relativeClauses,
    ruleQuantifier,
    existentialObj,
    siblingAssertions,
    resolutions
  }
}

// Review 79 & 81 framing & relational-noun parameter resolution inside `tool.reason-query`.
export async function resolveReasonQueryFromClause({
  op,
  rel,
  subject,
  object,
  prop,
  reading = [],
  reasonState = null,
  sessionState = null,
  cs = emptyCommonsense(),
  kb = null
}) {
  const resolutions = []
  let resolvedOp = op
  let resolvedRel = rel
  let resolvedSubject = String(subject ?? '').trim()
  let resolvedObject = String(object ?? '').trim()
  let resolvedProp = String(prop ?? '').trim()
  let queryNegated = false

  if (!Array.isArray(reading) || !reading.length) {
    return {op: resolvedOp, rel: resolvedRel, subject: resolvedSubject, object: resolvedObject, prop: resolvedProp, queryNegated, resolutions}
  }

  const liveTerms = collectLiveEntityTerms(reasonState, sessionState, cs)
  const matchesLive = val => {
    const clean = String(val ?? '').replace(/^(?:the|a|an)\s+/i, '').trim().toLowerCase()
    if (!clean) return false
    const canon = canonicalTerm(clean, cs?.terms)
    return liveTerms.has(clean) || (canon ? liveTerms.has(canon) : false)
  }

  const proj = projectPartReading(reading)
  const {relationalPair, embeddedClaim} = extractFramingAndRelationalTarget(reading)
  const isMetaSpan = async val => {
    const clean = String(val ?? '').replace(/^(?:the|a|an|those|these|this|that)\s+/i, '').trim().toLowerCase()
    if (!clean) return true
    if (relationalPair?.headText && clean === relationalPair.headText) return true
    if (embeddedClaim?.framingTokens?.has(clean)) return true
    return Boolean(await kb?.isMetaOrRelationalNoun?.(clean))
  }
  const isFramingOrInvalid = async val => {
    const clean = String(val ?? '').replace(/^(?:the|a|an|those|these|this|that)\s+/i, '').trim().toLowerCase()
    if (!clean) return true
    if (ANAPHOR_WORDS.has(clean) || WH_WORDS.has(clean)) return true
    if (!matchesLive(clean) && (await isMetaSpan(clean))) return true
    return false
  }

  // 1. Meta-framing embedded target claim ("Based only on those facts and rules, is it true, false, or unknown that: Gary is red.")
  if (embeddedClaim?.subject) {
    queryNegated = Boolean(embeddedClaim.isTruthFrame && embeddedClaim.negated)
    const subjBad =
      (await isFramingOrInvalid(resolvedSubject)) ||
      ((await isMetaSpan(resolvedSubject)) && !sameTerm(resolvedSubject, embeddedClaim.subject, cs))
    if (subjBad) {
      resolutions.push({
        slot: 'subject',
        from: resolvedSubject,
        to: embeddedClaim.subject,
        evidence: 'strong:framing-embedded-clause-subject'
      })
      resolvedSubject = embeddedClaim.subject
    }
    if (
      embeddedClaim.object &&
      ((await isFramingOrInvalid(resolvedObject)) ||
        sameTerm(resolvedObject, resolvedSubject, cs) ||
        ((await isMetaSpan(resolvedObject)) && !sameTerm(resolvedObject, embeddedClaim.object, cs)))
    ) {
      resolutions.push({
        slot: 'object',
        from: resolvedObject,
        to: embeddedClaim.object,
        evidence: 'strong:framing-embedded-clause-object'
      })
      resolvedObject = embeddedClaim.object
    }
    if (resolvedProp && !matchesLive(resolvedProp) && (await isMetaSpan(resolvedProp))) {
      resolutions.push({
        slot: 'prop',
        from: resolvedProp,
        to: '',
        evidence: 'strong:clear-framing-prop'
      })
      resolvedProp = ''
    }
    if (embeddedClaim.hasAuxCan && stripPrefixes(resolvedRel) !== 'capable_of') {
      resolutions.push({
        slot: 'rel',
        from: resolvedRel,
        to: 'rel.capable_of',
        evidence: 'strong:embedded-clause-modal-can'
      })
      resolvedRel = 'rel.capable_of'
    }
  }

  // 2. Relational noun + `between X and Y` / `from X to Y` / `of X to Y` ("Is there a path between Granite and Estuary?")
  if (relationalPair?.endpointA && relationalPair?.endpointB) {
    const cleanRel = stripPrefixes(resolvedRel)
    const needsBinaryEndpoints = [
      'connected_to', 'more_than', 'less_than', 'before', 'after', 'same_as', 'antonym_of'
    ].includes(cleanRel) || relationalPair.pattern === 'of-to'

    if (await isFramingOrInvalid(resolvedSubject)) {
      const nextSubj =
        resolvedObject && sameTerm(resolvedObject, relationalPair.endpointA, cs)
          ? relationalPair.endpointB
          : relationalPair.endpointA
      resolutions.push({
        slot: 'subject',
        from: resolvedSubject,
        to: nextSubj,
        evidence: `strong:relational-noun-${relationalPair.pattern}`
      })
      resolvedSubject = nextSubj
    }
    const objInvalid = await isFramingOrInvalid(resolvedObject)
    if (
      (needsBinaryEndpoints || objInvalid) &&
      (objInvalid || sameTerm(resolvedObject, resolvedSubject, cs))
    ) {
      const nextObj = sameTerm(resolvedSubject, relationalPair.endpointA, cs)
        ? relationalPair.endpointB
        : relationalPair.endpointA
      if (!sameTerm(nextObj, resolvedSubject, cs)) {
        resolutions.push({
          slot: 'object',
          from: resolvedObject,
          to: nextObj,
          evidence: `strong:relational-noun-${relationalPair.pattern}`
        })
        resolvedObject = nextObj
      }
    }
    if (relationalPair.pattern === 'of-to' && !resolvedProp && (await isMetaSpan(subject))) {
      resolvedProp = 'kinship'
    }
  }

  if (
    !relationalPair &&
    stripPrefixes(resolvedRel) === 'connected_to' &&
    (!resolvedSubject || (await isFramingOrInvalid(resolvedSubject)))
  ) {
    const nodeMention = proj.nominalMentions.find(
      m => !m.isWh && (matchesLive(m.cleanText) || parseEntityDesignator(m.cleanText))
    )
    if (nodeMention?.cleanText) {
      resolutions.push({
        slot: 'subject',
        from: resolvedSubject,
        to: nodeMention.cleanText,
        evidence: 'strong:graph-single-node-target'
      })
      resolvedSubject = nodeMention.cleanText
    }
  }

  // Project initial-location temporal anchor (`at the beginning` / `initially` / `originally` / `where ... first`)
  // and 2nd-order epistemic clause subjects strictly from `syntactic-chunk` clauses in `reading` (zero raw `readingWords` forwarding!).
  const rClauses = extractReadingClauses(reading)
  const qCl = [...rClauses].reverse().find(c => c.isQuestion || c.form === 'interrogative') || null
  const qVerbProf = qCl?.verbLemma && kb?.verbSemanticProfile ? await kb.verbSemanticProfile(qCl.verbLemma) : null
  const rsEnsure = ensureReasonState(reasonState)
  const hasConnPremises = rsEnsure.premises.some(p => p && !p.retracted && p.rel === 'connected_to')
  let binaryQueryRel = null
  let graphObjective = ''
  let explicitStepsUnit = false

  // Block `rel.antonym_of` on possession queries ("I have a sister called Brindle. Do I have a brother?" — Opus §2.5)
  if (stripPrefixes(resolvedRel) === 'antonym_of' && qCl?.verbLemma === 'have') {
    const nextSubj = qCl.subjectNP?.isFirstPerson ? 'visitor' : (qCl.subjectNP?.rawText?.replace(/^(?:the|a|an)\s+/i, '').trim() || resolvedSubject)
    const nextObj = qCl.complements?.[0]?.text?.replace(/^(?:the|a|an|any)\s+/i, '').trim() || resolvedObject
    resolutions.push({
      slot: 'rel',
      from: resolvedRel,
      to: 'rel.has_part',
      evidence: 'strong:possession-clause-blocks-antonym-fallback'
    })
    resolvedRel = 'rel.has_part'
    resolvedSubject = nextSubj
    resolvedObject = nextObj
  }

  // Restore `rel.antonym_of` + `rop.check` when an interrogative copular clause explicitly asks for the `opposite`/`antonym`
  // of a target word ("What is the opposite of generous?" — `Opus §3`), and warm comparative terms on comparative queries.
  for (const ct of proj.comparativeTokens ?? []) {
    if (kb?.warmComparativeTerm) await kb.warmComparativeTerm(ct.word)
  }
  if (resolvedProp && kb?.warmComparativeTerm) {
    await kb.warmComparativeTerm(resolvedProp)
  }
  if (qCl && qCl.verbLemma !== 'have' && kb?.relationConceptOf) {
    const relConcepts = (await Promise.all(proj.contentLemmas.map(w => kb.relationConceptOf(w)))).filter(Boolean)
    const asksAntonymInClause = relConcepts.some(rc => rc.concept === 'antonym') || Boolean(proj.quoteFrame?.asksAntonym)
    if (asksAntonymInClause && (qCl.verbLemma === 'be' || !qCl.verbLemma)) {
      if (stripPrefixes(resolvedRel) !== 'antonym_of') {
        resolutions.push({
          slot: 'rel',
          from: resolvedRel,
          to: 'rel.antonym_of',
          evidence: 'strong:interrogative-clause-antonym-relation'
        })
        resolvedRel = 'rel.antonym_of'
      }
      if (stripPrefixes(resolvedOp) !== 'check') {
        resolutions.push({
          slot: 'op',
          from: resolvedOp,
          to: 'rop.check',
          evidence: 'strong:interrogative-clause-antonym-relation'
        })
        resolvedOp = 'rop.check'
      }
      const ofNom =
        proj.nominalMentions.find(m => m.marker === 'of' && m.cleanText) ||
        (qCl.complements?.find(c => c.ofTokens?.length) ? {cleanText: qCl.complements.find(c => c.ofTokens?.length).ofTokens.join(' ')} : null) ||
        (qCl.subjectNP?.ofModifierTokens?.length ? {cleanText: qCl.subjectNP.ofModifierTokens.join(' ')} : null)
      const subjRc = resolvedSubject ? await kb.relationConceptOf(resolvedSubject) : null
      if (ofNom?.cleanText && (!resolvedSubject || WH_WORDS.has(resolvedSubject.toLowerCase()) || subjRc?.concept === 'antonym')) {
        const cleanTarget = ofNom.cleanText.replace(/^(?:the|a|an)\s+/i, '').trim()
        if (cleanTarget) {
          resolutions.push({
            slot: 'subject',
            from: resolvedSubject,
            to: cleanTarget,
            evidence: 'strong:interrogative-clause-antonym-target'
          })
          resolvedSubject = cleanTarget
        }
      }
    }
  }

  // Motion-verb reachability query over active `connected_to` graph ("Can you travel from Tarvik to Ospra?" — Opus §3.3)
  if (hasConnPremises && qVerbProf?.isScheduleOrMotion && qCl) {
    const fromC = qCl.complements.find(c => c.marker === 'from')
    const toC = qCl.complements.find(c => c.marker === 'to') || qCl.complements.find(c => !c.marker && c.kind === 'nominal')
    if (fromC && toC) {
      const fClean = fromC.text.replace(/^(?:the|a|an)\s+/i, '').trim()
      const tClean = toC.text.replace(/^(?:the|a|an)\s+/i, '').trim()
      if (fClean && tClean) {
        if (stripPrefixes(resolvedRel) !== 'connected_to') {
          resolutions.push({slot: 'rel', from: resolvedRel, to: 'rel.connected_to', evidence: 'strong:motion-verb-from-to-over-graph'})
          resolvedRel = 'rel.connected_to'
        }
        resolvedSubject = fClean
        resolvedObject = tClean
        graphObjective = 'reachable_path'
      }
    }
  }

  // Restore `rel.connected_to` when interrogative clause predicate is `connected_to` ("Is Kessel connected to Ostrow?" — Opus §3.3)
  if (qCl?.predicate?.rel === 'connected_to') {
    if (stripPrefixes(resolvedRel) !== 'connected_to') {
      resolutions.push({
        slot: 'rel',
        from: resolvedRel,
        to: 'rel.connected_to',
        evidence: 'strong:interrogative-connected-to-predicate'
      })
      resolvedRel = 'rel.connected_to'
    }
    const qSubjClean = String(qCl.subjectNP?.rawText ?? '').replace(/^(?:the|a|an)\s+/i, '').trim()
    const toC = qCl.complements.find(c => c.marker === 'to' || c.marker === 'with') || qCl.complements.at(-1)
    const qObjClean = toC
      ? String(toC.expandedText || toC.text).replace(/^[a-z]+ed\s+(?:to|with)\s+/i, '').replace(/^(?:to|with|the|a|an)\s+/i, '').trim()
      : String(resolvedObject).replace(/^[a-z]+ed\s+(?:to|with)\s+/i, '').trim()
    if (qSubjClean && !WH_WORDS.has(qSubjClean.toLowerCase()) && !ANAPHOR_WORDS.has(qSubjClean.toLowerCase()) && !sameTerm(qSubjClean, resolvedSubject, cs)) {
      resolutions.push({slot: 'subject', from: resolvedSubject, to: qSubjClean, evidence: 'strong:interrogative-connected-to-subject'})
      resolvedSubject = qSubjClean
    }
    if (qObjClean && !sameTerm(qObjClean, resolvedObject, cs)) {
      resolutions.push({slot: 'object', from: resolvedObject, to: qObjClean, evidence: 'strong:interrogative-connected-to-object'})
      resolvedObject = qObjClean
    }
  }

  if (stripPrefixes(resolvedRel) === 'connected_to' && !graphObjective) {
    const hasWhOrHowMany = proj.sentences.some(s => s.howDegree === 'many' || s.isWhQuestion)
    if (resolvedSubject && !resolvedObject) {
      graphObjective = 'neighbor_degree'
    } else if (hasWhOrHowMany) {
      graphObjective = proj.contentLemmas.includes('weight') || proj.contentLemmas.includes('cost') ? 'min_weight' : 'min_hops'
      explicitStepsUnit = graphObjective === 'min_hops' && proj.contentLemmas.includes('step') && !proj.contentLemmas.includes('path')
    } else if (proj.contentLemmas.includes('directly') || proj.contentLemmas.includes('adjacent')) {
      graphObjective = 'direct_edge'
    } else if (proj.contentLemmas.includes('path') || proj.contentLemmas.includes('route') || Boolean(qVerbProf?.isScheduleOrMotion)) {
      graphObjective = 'reachable_path'
    }
  }

  // Binary relational query preservation ("Does Tom see a dog?" -> `binaryQueryRel: 'see'`)
  if (
    qCl?.predicate?.kind === 'binary_rel' &&
    qCl.predicate.rel !== 'connected_to' &&
    qCl.verbLemma !== 'be' &&
    qCl.verbLemma !== 'have' &&
    rsEnsure.premises.some(p => p && !p.retracted && p.binaryRel === qCl.predicate.rel)
  ) {
    binaryQueryRel = qCl.predicate.rel
    if (qCl.predicate.subjectArg && !WH_WORDS.has(qCl.predicate.subjectArg.toLowerCase())) {
      resolvedSubject = qCl.predicate.subjectArg
    }
    if (qCl.predicate.objectArg && !WH_WORDS.has(qCl.predicate.objectArg.toLowerCase())) {
      resolvedObject = qCl.predicate.objectArg
    }
  }

  // Resolve stale register subject when the interrogative copular clause has its own explicit non-anaphoric, non-WH subject
  // ("Is a tusk a vonn?" where `register.reason.subject` held `"grelp"` from the prior turn! — Opus §3.4)
  if (
    !embeddedClaim?.subject &&
    !relationalPair &&
    qCl &&
    qCl.verbLemma === 'be' &&
    qCl.subjectNP &&
    !qCl.subjectNP.isAnaphor &&
    !qCl.subjectNP.isExpletive &&
    !qCl.subjectNP.isFirstPerson &&
    !qCl.subjectNP.isSecondPerson &&
    qCl.complements?.length === 1 &&
    !qCl.complements[0].marker
  ) {
    const qSubj = qCl.subjectNP.rawText.replace(/^(?:the|a|an)\s+/i, '').trim()
    const qObj = qCl.complements[0].text.replace(/^(?:the|a|an)\s+/i, '').trim()
    if (
      qSubj &&
      qObj &&
      !WH_WORDS.has(qSubj.toLowerCase()) &&
      !WH_WORDS.has(qObj.toLowerCase()) &&
      !sameTerm(qSubj, qObj, cs) &&
      sameTerm(qObj, resolvedObject, cs) &&
      !sameTerm(qSubj, resolvedSubject, cs)
    ) {
      resolutions.push({
        slot: 'subject',
        from: resolvedSubject,
        to: qSubj,
        evidence: 'strong:interrogative-explicit-subject-overrides-stale-register'
      })
      resolvedSubject = qSubj
      if (qCl.complements[0].kind === 'nominal' && /^(?:a|an)\s+/i.test(qCl.complements[0].text) && stripPrefixes(resolvedRel) !== 'is_a') {
        resolutions.push({slot: 'rel', from: resolvedRel, to: 'rel.is_a', evidence: 'strong:interrogative-indefinite-nominal-is_a'})
        resolvedRel = 'rel.is_a'
      }
    }
  }

  if (!resolvedProp && proj.sentences.some(s => s.asksInitialTime)) {
    resolvedProp = 'beginning'
  }
  const epistemicSubjects = []
  for (const cl of rClauses) {
    const vProf = cl.verbLemma && kb?.verbSemanticProfile ? await kb.verbSemanticProfile(cl.verbLemma) : null
    const isEpistemicOrSearch =
      Boolean(vProf?.isEpistemicOrBelief) ||
      (proj.sentences.some(s => s.whWord === 'where') && cl.complements?.some(c => c.marker === 'for'))
    if (isEpistemicOrSearch && cl.subjectNP) {
      const sRaw = cl.subjectNP.rawText?.trim() ?? ''
      if (sRaw && !WH_WORDS.has(sRaw.toLowerCase()) && !epistemicSubjects.some(x => x.toLowerCase() === sRaw.toLowerCase())) {
        epistemicSubjects.push(sRaw)
      }
    }
  }

  return {
    op: resolvedOp,
    rel: resolvedRel,
    subject: resolvedSubject,
    object: resolvedObject,
    prop: resolvedProp,
    ...(binaryQueryRel ? {binaryQueryRel} : {}),
    ...(graphObjective ? {graphObjective} : {}),
    ...(explicitStepsUnit ? {explicitStepsUnit} : {}),
    nestedBeliefAgents: epistemicSubjects.length >= 2 ? epistemicSubjects.slice(0, 2) : null,
    strictRuleWorld: Boolean(embeddedClaim?.isTruthFrame),
    queryNegated,
    resolutions
  }
}

export function solveReasonQuery(
  reasonState,
  args,
  {
    cs = emptyCommonsense(),
    knowledgeFacts = [],
    isWhQuestion = false,
    sessionState = null,
    graphObjective = '',
    declaredNodes = null,
    explicitStepsUnit = false,
    nestedBeliefAgents = null,
    strictRuleWorld = false,
    queryNegated = false
  } = {}
) {
  const op = stripPrefixes(args.op ?? 'rop.check')
  const rel = stripPrefixes(args.rel ?? 'rel.is_a')
  const subject = args.subject ?? ''
  const object = args.object ?? ''
  const prop = args.prop ?? ''
  const facts = collectFacts(reasonState, knowledgeFacts, cs, sessionState)
  const effDeclaredNodes = Array.isArray(declaredNodes) ? declaredNodes : activeDeclaredEntities(sessionState)

  const finalizeVerdict = res => {
    if (!res) return res
    const dispS = res.displaySubject || resolveDisplayTerm(res.subject, subject, facts, cs)
    const dispO = res.displayObject || resolveDisplayTerm(res.object, object, facts, cs)
    const casedValues = Array.isArray(res.values)
      ? res.values.map(v => resolveDisplayTerm(canonicalTerm(v, cs?.terms), v, facts, cs))
      : undefined
    let out = {
      ...res,
      displaySubject: dispS,
      displayObject: dispO,
      ...(casedValues ? {values: casedValues} : {})
    }
    if (queryNegated && !out.openQuery) {
      if (out.verdict === 'yes') {
        out = {...out, verdict: 'no', polarity: -1, negatedClaimEvaluated: true}
      } else if (out.verdict === 'no') {
        out = {...out, verdict: 'yes', polarity: 1, negatedClaimEvaluated: true}
      }
    }
    return out
  }

  if (rel === 'connected_to') {
    const rawGraphObj = graphObjective || args.graphObjective || ''
    const propLow = String(prop ?? '').trim().toLowerCase()
    const effGraphObj =
      rawGraphObj ||
      (subject && !object && (isWhQuestion || propLow === 'degree' || propLow === 'neighbor' || propLow === 'neighbors')
        ? 'neighbor_degree'
        : propLow === 'direct_edge' || propLow === 'direct' || propLow === 'directly' || propLow === 'adjacent'
          ? 'direct_edge'
          : propLow === 'min_weight' || propLow === 'weight' || propLow === 'cost'
            ? 'min_weight'
            : propLow === 'min_hops' || propLow === 'hops' || propLow === 'distance' || propLow === 'shortest' || isWhQuestion
              ? 'min_hops'
              : propLow === 'reachable_path' || propLow === 'path' || propLow === 'reachable'
                ? 'reachable_path'
                : '')
    const sCanon = subject ? canonicalTerm(subject, cs?.terms) : ''
    const oCanon = object ? canonicalTerm(object, cs?.terms) : ''
    const dispS = sCanon ? resolveDisplayTerm(sCanon, subject, facts, cs) : ''
    const dispO = oCanon ? resolveDisplayTerm(oCanon, object, facts, cs) : ''
    const typed = projectPremisesToTypedAtoms({
      premises: facts.sessionFacts,
      kbFacts: facts.kbFacts,
      declaredEntities: effDeclaredNodes
    })
    const dRes = getActiveDeductionEngine().deriveConclusions({
      ...typed,
      query: {
        pred: 'connected_to',
        args: [sCanon, oCanon],
        displayArgs: [dispS, dispO],
        qualifiers: {
          objective: effGraphObj,
          direct: effGraphObj === 'direct_edge',
          path: effGraphObj === 'reachable_path',
          explicitStepsUnit: Boolean(explicitStepsUnit || args.explicitStepsUnit)
        }
      }
    })
    if (dRes.unknown) {
      const quantDoubt = dRes.doubts.find(d => d.kind === 'non_universal_quantifier')
      return finalizeVerdict({
        verdict: 'unknown',
        ...(quantDoubt ? {partial: true} : {}),
        ...(effGraphObj ? {graphMode: effGraphObj, graphObjective: effGraphObj} : {}),
        polarity: 0,
        op: 'check',
        rel: 'connected_to',
        subject: sCanon,
        object: oCanon,
        displaySubject: dispS,
        displayObject: dispO,
        steps: quantDoubt?.proofSteps?.map(st => st.text) ?? [],
        sources: ['session']
      })
    }
    const c0 = dRes.conclusions[0]
    if (c0.pred === 'neighbor_count') {
      return finalizeVerdict({
        verdict: 'yes',
        openQuery: true,
        values: c0.values,
        degree: c0.value,
        graphMode: 'neighbor_degree',
        graphObjective: 'neighbor_degree',
        polarity: 1,
        op: 'check',
        rel: 'connected_to',
        subject: sCanon,
        object: oCanon,
        displaySubject: dispS,
        displayObject: dispO,
        steps: c0.proofSteps.map(st => st.text),
        premiseIds: c0.premiseIds,
        ruleId: c0.ruleId,
        sources: c0.sources
      })
    }
    if (c0.pred === 'min_hops' || c0.pred === 'min_weight') {
      return finalizeVerdict({
        verdict: 'yes',
        openQuery: true,
        values: c0.values,
        asksDistance: true,
        graphMode: 'shortest_path',
        graphObjective: c0.pred,
        shortestDistance: c0.value,
        hopCount: c0.hopCount,
        weightCost: c0.weightCost,
        pathNodes: c0.path,
        minHopPath: c0.minHopPath,
        minWeightPath: c0.minWeightPath,
        shortestPath: (c0.path ?? []).join(' → '),
        polarity: 1,
        op: 'check',
        rel: 'connected_to',
        subject: sCanon,
        object: oCanon,
        displaySubject: dispS,
        displayObject: dispO,
        steps: c0.proofSteps.map(st => st.text),
        premiseIds: c0.premiseIds,
        ruleId: c0.ruleId,
        sources: c0.sources
      })
    }
    return finalizeVerdict({
      verdict: c0.verdict,
      polarity: c0.truth === 'true' ? 1 : -1,
      ...(c0.twoReadings
        ? {
            twoReadings: true,
            directConnected: false,
            reachable: true,
            viaNodes: c0.via,
            renderedReply: c0.renderedReply,
            doubts: dRes.doubts,
            allConclusions: dRes.conclusions
          }
        : {}),
      ...(c0.graphMode || effGraphObj ? {graphMode: c0.graphMode || effGraphObj} : {}),
      ...(c0.asksDistance ? {asksDistance: true} : {}),
      op: 'check',
      rel: 'connected_to',
      subject: sCanon,
      object: oCanon,
      displaySubject: dispS,
      displayObject: dispO,
      ...(c0.path ? {pathNodes: c0.path, hopCount: c0.hopCount, shortestDistance: c0.hopCount, shortestPath: c0.path.join(' → ')} : {}),
      steps: c0.proofSteps.map(st => st.text),
      premiseIds: c0.premiseIds,
      ruleId: c0.ruleId,
      sources: c0.sources
    })
  }
  if (rel === 'antonym_of') return finalizeVerdict(solveAntonym(subject, object, facts, cs, isWhQuestion))

  // Check kinship & 2D spatial composition when premises + query carry kinship or spatial structure
  const kinSolved = solveKinship(subject, rel, object, prop, facts, isWhQuestion)
  if (kinSolved) return finalizeVerdict(kinSolved)
  const spatSolved = solveSpatial(subject, rel, object, prop, facts, isWhQuestion)
  if (spatSolved) return finalizeVerdict(spatSolved)

  if (rel === 'more_than' || rel === 'less_than') {
    return finalizeVerdict(solveComparative(subject, rel, object, prop, facts, cs, isWhQuestion))
  }
  // Opus §3.5: If an open WH comparative question ("Who is younger?") was routed to `has_prop` with `object: "young"/"younger"`
  // while comparative premises exist on that axis and zero named entities appear in the question, redirect cleanly to `solveComparative`!
  if (
    isWhQuestion &&
    rel === 'has_prop' &&
    (object || prop) &&
    facts.sessionFacts.some(f => f.rel === 'more_than' || f.rel === 'less_than')
  ) {
    const candComp = lookupComparativeAxis(object || prop)
    const subjClean = String(subject ?? '').trim().toLowerCase()
    const hasNamedEntityInQuery =
      Boolean(subjClean) &&
      !WH_WORDS.has(subjClean) &&
      facts.sessionFacts.some(f => sameTerm(subjClean, f.subject, cs) || sameTerm(subjClean, f.object, cs))
    if (candComp && candComp.primaryAxis !== 'degree' && !hasNamedEntityInQuery) {
      return finalizeVerdict(solveComparative('', 'more_than', '', object || prop, facts, cs, true))
    }
  }

  if (op === 'temporal') return finalizeVerdict(solveTemporal(subject, rel, object, facts, cs, prop))
  if (op === 'belief') return finalizeVerdict(solveBelief(subject, rel, object, reasonState, facts, cs, {prop, nestedBeliefAgents}))
  if (op === 'deontic') {
    const s = canonicalTerm(subject, cs?.terms)
    const o = canonicalTerm(object, cs?.terms)
    const hits = facts.sessionFacts.filter(f => f.deontic && sameTerm(f.subject, s, cs) && (!o || sameTerm(f.object, o, cs)))
    if (!hits.length) return finalizeVerdict({verdict: 'unknown', polarity: 0, op: 'deontic', rel, subject: s, object: o, steps: [], sources: []})
    const pos = hits.some(h => h.deontic !== 'must_not')
    const neg = hits.some(h => h.deontic === 'must_not')
    if (pos && neg) return finalizeVerdict({verdict: 'contradiction', polarity: 0, op: 'deontic', rel, subject: s, object: o, steps: hits.map(edgeText), sources: ['session']})
    return finalizeVerdict({verdict: pos ? 'yes' : 'no', polarity: pos ? 1 : -1, deontic: hits[0].deontic, op: 'deontic', rel, subject: s, object: o, steps: hits.map(edgeText), sources: ['session']})
  }
  // Shared replaceable `DeductionEngine` path (`Opus §4`, `Astra §5`) for binary relational Horn rules,
  // negated syllogisms / contrapositives, conjunctive rules, and multi-holder open queries!
  const binPred = args.binaryQueryRel ? String(args.binaryQueryRel).trim().toLowerCase() : ''
  const isDatalogEligible =
    Boolean(binPred) ||
    (['is_a', 'has_prop', 'capable_of', 'has_part', 'made_of', 'used_for'].includes(rel) &&
      facts.sessionFacts.length > 0)
  if (isDatalogEligible) {
    const rawCleanSubj = String(subject ?? '').replace(/^(?:my|our)\s+/i, '').trim()
    const sCanon = canonicalTerm(rawCleanSubj || subject, cs?.terms)
    const oCanon = canonicalTerm(object, cs?.terms)
    const dispS = sCanon ? resolveDisplayTerm(sCanon, subject, facts, cs) : ''
    const dispO = oCanon ? resolveDisplayTerm(oCanon, object, facts, cs) : ''
    const openObj = !binPred && (!oCanon || (isWhQuestion && sameTerm(sCanon, oCanon, cs)))
    const typed = projectPremisesToTypedAtoms({
      premises: facts.sessionFacts,
      kbFacts: facts.kbFacts,
      declaredEntities: effDeclaredNodes
    })
    const qPred = binPred || rel
    const dRes = getActiveDeductionEngine().deriveConclusions({
      ...typed,
      query: {
        pred: qPred,
        args: openObj ? [sCanon, '?X'] : [sCanon, oCanon],
        displayArgs: openObj ? [dispS, '?X'] : [dispS, dispO],
        openVarIndex: openObj ? 1 : -1,
        negated: false
      }
    })
    if (!dRes.unknown && dRes.conclusions.length > 0) {
      const c0 = dRes.conclusions[0]
      const explainSteps = (c0.proofSteps.length > 1 && c0.status === 'derived'
        ? c0.proofSteps.slice(0, -1)
        : c0.proofSteps
      ).map(st => st.text)
      if (c0.verdict === 'value') {
        return finalizeVerdict({
          verdict: 'yes',
          openQuery: true,
          values: c0.values,
          ...(c0.multiHolder ? {multiHolder: true, doubts: dRes.doubts} : {}),
          polarity: 1,
          op,
          rel: qPred,
          ...(binPred ? {binaryRel: binPred} : {}),
          subject: sCanon,
          object: c0.values?.[0] || '',
          displaySubject: dispS,
          steps: explainSteps,
          premiseIds: c0.premiseIds,
          ruleId: c0.ruleId,
          sources: c0.sources
        })
      }
      return finalizeVerdict({
        verdict: c0.verdict,
        polarity: c0.verdict === 'yes' ? 1 : c0.verdict === 'no' ? -1 : 0,
        op,
        rel: qPred,
        ...(binPred ? {binaryRel: binPred} : {}),
        subject: sCanon,
        object: oCanon,
        displaySubject: dispS,
        displayObject: dispO,
        steps: explainSteps,
        premiseIds: c0.premiseIds,
        ruleId: c0.ruleId,
        sources: c0.sources
      })
    }
    if (dRes.unknown && dRes.doubts.some(d => d.kind === 'non_universal_quantifier')) {
      return finalizeVerdict({
        verdict: 'unknown',
        partial: true,
        polarity: 0,
        op,
        rel: qPred,
        ...(binPred ? {binaryRel: binPred} : {}),
        subject: sCanon,
        object: oCanon,
        displaySubject: dispS,
        displayObject: dispO,
        steps: [],
        sources: ['session']
      })
    }
    if (binPred) {
      return finalizeVerdict({
        verdict: 'unknown',
        polarity: 0,
        op,
        rel: binPred,
        binaryRel: binPred,
        subject: sCanon,
        object: oCanon,
        displaySubject: dispS,
        displayObject: dispO,
        steps: [],
        sources: ['session']
      })
    }
  }

  return finalizeVerdict({...solveDeductive(subject, rel, object, facts, cs, isWhQuestion, {prop, strictRuleWorld}), op})
}

function parseClockOrDurationOperand(opnd) {
  if (opnd && typeof opnd === 'object' && opnd.isStructuredQuantity) {
    if (opnd.unit === 'clock' || opnd.scale === 'clock') {
      return {
        kind: 'clock',
        minutes: Number(opnd.value),
        use12h: Boolean(opnd.clockMeta?.use12h),
        zeroPaddedHour: Boolean(opnd.clockMeta?.zeroPaddedHour)
      }
    }
    const uInfo = opnd.unit ? lookupUnit(opnd.unit) : null
    if (uInfo?.scale === 'duration' || opnd.scale === 'duration') {
      const mins = convertQuantity(opnd.value, opnd.unit || 'minute', 'minute')
      if (mins !== null) return {kind: 'duration', minutes: mins}
    }
    return null
  }
  const s = String(opnd ?? '').trim().toLowerCase().replace(/^(?:at|from|until|by|for|about|in|after)\s+/, '')
  if (!s) return null
  const clock = parseClockTime(s)
  if (clock) {
    return {
      kind: 'clock',
      minutes: clock.totalMinutes,
      use12h: clock.use12h,
      zeroPaddedHour: clock.zeroPaddedHour
    }
  }
  const qty = parseQuantityPhrase(s)
  if (qty && qty.scale === 'duration') {
    const mins = convertQuantity(qty.value, qty.unit || 'minute', 'minute')
    if (mins !== null) return {kind: 'duration', minutes: mins}
  }
  return null
}

function fmtClock(totalMinutes, use12h = false, zeroPaddedHour = false) {
  return formatClockMinutes(totalMinutes, {use12h, zeroPaddedHour})
}

function fmtMinutes(mins) {
  const abs = Math.abs(Math.round(mins))
  const h = Math.floor(abs / 60)
  const m = abs % 60
  const sign = mins < 0 ? '-' : ''
  if (h && m) return `${sign}${h} ${h === 1 ? 'hour' : 'hours'} ${m} ${m === 1 ? 'minute' : 'minutes'}`
  if (h) return `${sign}${h} ${h === 1 ? 'hour' : 'hours'}`
  return `${sign}${m} ${m === 1 ? 'minute' : 'minutes'}`
}

function normalizeCalcOperand(raw) {
  if (raw && typeof raw === 'object' && raw.isStructuredQuantity) {
    const val = Number(raw.value ?? raw.amount)
    if (!Number.isFinite(val)) return null
    const rawUnit = String(raw.unit ?? '').trim()
    if (rawUnit === 'clock') return null // handled by clock path
    const uInfo = rawUnit ? lookupUnit(rawUnit) : null
    const unit = uInfo ? uInfo.unit : rawUnit
    const scale = uInfo ? uInfo.scale : unit ? `count:${unit.toLowerCase()}` : 'scalar'
    const canonicalValue = uInfo ? val * uInfo.factor : val
    return {
      isStructured: true,
      wireId: raw.wireId || '',
      value: val,
      unit,
      countNoun: '',
      scale,
      isScalar: !unit,
      canonicalValue,
      ...(raw.perUnit ? {perUnit: raw.perUnit, perScale: raw.perScale || lookupUnit(raw.perUnit)?.scale || 'count'} : {}),
      subject: String(raw.subject ?? '').trim(),
      source: String(raw.source ?? 'calculator').trim(),
      citations: Array.isArray(raw.citations) ? [...raw.citations] : raw.source ? [String(raw.source)] : []
    }
  }
  const pct = parsePercentagePhrase(raw)
  if (pct) {
    return {
      isStructured: false,
      wireId: '',
      value: pct.factor,
      percentValue: pct.percent,
      percentKind: pct.kind,
      isPercentage: true,
      unit: '',
      countNoun: '',
      scale: 'scalar',
      isScalar: true,
      canonicalValue: pct.factor,
      subject: '',
      source: 'utterance',
      citations: []
    }
  }
  const frac = parseFractionPhrase(raw)
  if (frac) {
    return {
      isStructured: false,
      wireId: '',
      value: frac.factor,
      isFraction: true,
      unit: '',
      countNoun: '',
      scale: 'scalar',
      isScalar: true,
      canonicalValue: frac.factor,
      subject: '',
      source: 'utterance',
      citations: []
    }
  }
  const mult = parseMultiplierPhrase(raw)
  if (mult) {
    return {
      isStructured: false,
      wireId: '',
      value: mult.factor,
      unit: '',
      countNoun: '',
      scale: 'scalar',
      isScalar: true,
      canonicalValue: mult.factor,
      subject: '',
      source: 'utterance',
      citations: []
    }
  }
  const pq = parseQuantityPhrase(raw)
  if (!pq || !Number.isFinite(pq.value)) return null
  const singularCount =
    pq.countNoun
      ? pq.countNoun === 'people'
        ? 'person'
        : pq.countNoun.endsWith('s') && pq.countNoun.length > 3
          ? pq.countNoun.slice(0, -1)
          : pq.countNoun
      : ''
  const unit = pq.unit || ''
  const effUnit = unit || singularCount
  const scale = unit ? pq.scale : singularCount ? `count:${singularCount.toLowerCase()}` : 'scalar'
  return {
    isStructured: false,
    wireId: '',
    value: pq.value,
    unit: effUnit,
    countNoun: pq.countNoun || '',
    scale,
    isScalar: !effUnit,
    canonicalValue: pq.canonicalValue ?? pq.value,
    ...(pq.perUnit ? {perUnit: pq.perUnit, perScale: pq.perScale || 'count', ...(pq.numUnit ? {numUnit: pq.numUnit, numScale: pq.numScale} : {})} : {}),
    subject: '',
    source: 'utterance',
    citations: []
  }
}

function formatQuantityWithEntityUnit(val, unit, fallbackCountNoun = '') {
  if (unit) {
    if (lookupUnit(unit)) return humanizeQuantity(val, unit)
    const rounded = Math.round(Number(val) * 1e6) / 1e6
    const numStr = humanizeNumber(rounded)
    const plural =
      unit === 'person'
        ? 'people'
        : unit === 'child'
          ? 'children'
          : unit === 'foot'
            ? 'feet'
            : unit.endsWith('s')
              ? unit
              : `${unit}s`
    return `${numStr} ${Math.abs(rounded) === 1 ? unit : plural}`
  }
  if (fallbackCountNoun) {
    const singular =
      fallbackCountNoun.endsWith('s') && fallbackCountNoun.length > 3
        ? fallbackCountNoun.slice(0, -1)
        : fallbackCountNoun
    return `${humanizeNumber(val)} ${Math.abs(val) === 1 ? singular : fallbackCountNoun}`
  }
  return humanizeNumber(val)
}

// Refuse binding both `a` and `b` of `tool.reason-calc` to the exact same single numeric mention from a declarative
// statement ("$12" + "12" on "Weng earns $12 an hour for babysitting.") unless explicitly triggered by a self-op request.
export function validateReasonCalcBinding({
  opRaw,
  rawIdA = '',
  rawIdB = '',
  opA,
  opB,
  wireById = null,
  reading = []
} = {}) {
  const op = stripPrefixes(opRaw)
  const idA = String(rawIdA ?? '').replace(/^@/, '')
  const idB = String(rawIdB ?? '').replace(/^@/, '')

  const aIsStruct = Boolean(opA && typeof opA === 'object' && opA.isStructuredQuantity)
  const bIsStruct = Boolean(opB && typeof opB === 'object' && opB.isStructuredQuantity)

  // Two distinct structured `@v*` wires (`v1` vs `v2`) are always valid distinct tool results
  if (aIsStruct && bIsStruct && idA !== idB) return {ok: true}

  const proj = Array.isArray(reading) && reading.length ? projectPartReading(reading) : null
  const sentenceAct = proj ? proj.sentenceAct : 'interrogative'
  const hasSelfOpCue = Boolean(proj?.hasSelfMultiplierCue)

  // Same structured `@v1` bound to both `a` and `b` on a declarative statement without a self-op cue
  if (aIsStruct && bIsStruct && idA === idB) {
    if (sentenceAct === 'declarative' && !hasSelfOpCue) {
      return {ok: false, error: 'declarative-self-operand-calc-rejected'}
    }
    return {ok: true}
  }

  // When both `a` and `b` come from utterance `vm.value` (`literal.*`) spans (not structured `@v*` wires):
  if (!aIsStruct && !bIsStruct && proj) {
    const wA = wireById?.get?.(idA)
    const wB = wireById?.get?.(idB)
    const isRegA = Boolean(wA?.slots?.some(([k]) => k === 'register'))
    const isRegB = Boolean(wB?.slots?.some(([k]) => k === 'register'))
    if (!isRegA && !isRegB) {
      const spA = wA?.spanMeta?.spans ?? []
      const spB = wB?.spanMeta?.spans ?? []

      if (spA.length > 0 && spB.length > 0) {
        let hasDisjointPair = false
        for (const sa of spA) {
          const na = new Set(sa.numericIndices)
          for (const sb of spB) {
            if (sb.numericIndices.every(idx => !na.has(idx))) {
              hasDisjointPair = true
              break
            }
          }
          if (hasDisjointPair) break
        }

        if (!hasDisjointPair) {
          const allowSelfOp = hasSelfOpCue && (sentenceAct !== 'declarative' || op === 'mul')
          if (!allowSelfOp) {
            return {ok: false, error: 'single-mention-self-calc-rejected'}
          }
        }
      } else if (idA && idA === idB) {
        const allowSelfOp = hasSelfOpCue && (sentenceAct !== 'declarative' || op === 'mul')
        if (!allowSelfOp) {
          return {ok: false, error: 'single-mention-self-calc-rejected'}
        }
      }
    }
  }

  return {ok: true}
}

export function computeReasonCalc(opRaw, aRaw, bRaw) {
  const op = stripPrefixes(opRaw)
  const mergeCitations = (oa, ob) => [...new Set([...(oa?.citations ?? []), ...(ob?.citations ?? [])].filter(Boolean))]
  const mergeSources = (oa, ob) => {
    const list = [oa?.source, ob?.source].filter(x => x && x !== 'utterance')
    return [...new Set([...list, 'calculator'])]
  }

  const oaTime = parseClockOrDurationOperand(aRaw)
  const obTime = parseClockOrDurationOperand(bRaw)

  if (op === 'time_diff') {
    if (!oaTime || !obTime || oaTime.kind !== obTime.kind) return {ok: false, error: 'incompatible-time-operands'}
    let diff = obTime.minutes - oaTime.minutes
    if (diff < 0 && oaTime.kind === 'clock') diff += 1440
    return {
      ok: true,
      op,
      value: diff,
      unit: 'minute',
      scale: 'duration',
      text: fmtMinutes(diff),
      quantity: {subject: '', amount: diff, unit: 'minute', scale: 'duration', source: 'calculator'}
    }
  }
  if (op === 'time_add' || (op === 'add' && (oaTime?.kind === 'clock' || obTime?.kind === 'clock'))) {
    let oa = oaTime
    let ob = obTime
    if (op === 'time_add' && !oa && ob?.kind === 'duration') {
      const hrA = typeof aRaw === 'object' ? Number(aRaw.value) : parseNumberToken(aRaw)
      if (hrA !== null && Number.isInteger(hrA) && hrA >= 0 && hrA <= 23) {
        oa = {kind: 'clock', minutes: (hrA % 24) * 60, use12h: false, zeroPaddedHour: false}
      }
    } else if (op === 'time_add' && !ob && oa?.kind === 'duration') {
      const hrB = typeof bRaw === 'object' ? Number(bRaw.value) : parseNumberToken(bRaw)
      if (hrB !== null && Number.isInteger(hrB) && hrB >= 0 && hrB <= 23) {
        oa = {kind: 'clock', minutes: (hrB % 24) * 60, use12h: false, zeroPaddedHour: false}
        ob = oaTime
      }
    }
    if (oa?.kind === 'clock' && !ob) {
      const bareB = typeof bRaw === 'object' ? Number(bRaw.value) : parseNumberToken(bRaw)
      if (bareB !== null && Number.isFinite(bareB)) ob = {kind: 'duration', minutes: bareB}
    } else if (ob?.kind === 'clock' && !oa) {
      const bareA = typeof aRaw === 'object' ? Number(aRaw.value) : parseNumberToken(aRaw)
      if (bareA !== null && Number.isFinite(bareA)) oa = {kind: 'duration', minutes: bareA}
    }
    if (oa?.kind === 'clock' && ob?.kind === 'duration') {
      const total = oa.minutes + ob.minutes
      const formatted = fmtClock(total, oa.use12h, oa.zeroPaddedHour)
      return {
        ok: true,
        op: 'time_add',
        value: total,
        unit: 'clock',
        scale: 'clock',
        text: formatted,
        quantity: {
          subject: '',
          amount: total,
          unit: 'clock',
          scale: 'clock',
          clockMeta: {use12h: oa.use12h, zeroPaddedHour: oa.zeroPaddedHour, formatted},
          source: 'calculator'
        }
      }
    }
    if (ob?.kind === 'clock' && oa?.kind === 'duration') {
      const total = ob.minutes + oa.minutes
      const formatted = fmtClock(total, ob.use12h, ob.zeroPaddedHour)
      return {
        ok: true,
        op: 'time_add',
        value: total,
        unit: 'clock',
        scale: 'clock',
        text: formatted,
        quantity: {
          subject: '',
          amount: total,
          unit: 'clock',
          scale: 'clock',
          clockMeta: {use12h: ob.use12h, zeroPaddedHour: ob.zeroPaddedHour, formatted},
          source: 'calculator'
        }
      }
    }
    if (oa?.kind === 'duration' && ob?.kind === 'duration') {
      const sum = oa.minutes + ob.minutes
      return {
        ok: true,
        op: 'time_add',
        value: sum,
        unit: 'minute',
        scale: 'duration',
        text: fmtMinutes(sum),
        quantity: {subject: '', amount: sum, unit: 'minute', scale: 'duration', source: 'calculator'}
      }
    }
    return {ok: false, error: 'invalid-time-add-operands'}
  }
  if (op === 'sub' && (oaTime?.kind === 'clock' || obTime?.kind === 'clock')) {
    if (oaTime?.kind === 'clock' && obTime?.kind === 'clock') {
      let diff = oaTime.minutes - obTime.minutes
      if (diff < 0) diff += 1440
      return {
        ok: true,
        op: 'time_diff',
        value: diff,
        unit: 'minute',
        scale: 'duration',
        text: fmtMinutes(diff),
        quantity: {subject: '', amount: diff, unit: 'minute', scale: 'duration', source: 'calculator'}
      }
    }
    if (oaTime?.kind === 'clock' && obTime?.kind === 'duration') {
      const total = oaTime.minutes - obTime.minutes
      const formatted = fmtClock(total, oaTime.use12h, oaTime.zeroPaddedHour)
      return {
        ok: true,
        op: 'time_sub',
        value: total,
        unit: 'clock',
        scale: 'clock',
        text: formatted,
        quantity: {
          subject: '',
          amount: total,
          unit: 'clock',
          scale: 'clock',
          clockMeta: {use12h: oaTime.use12h, zeroPaddedHour: oaTime.zeroPaddedHour, formatted},
          source: 'calculator'
        }
      }
    }
    return {ok: false, error: 'incompatible-time-operands'}
  }

  const qa = normalizeCalcOperand(aRaw)
  const qb = normalizeCalcOperand(bRaw)
  if (!qa || !qb) return {ok: false, error: 'invalid-numeric-operands'}

  const citations = mergeCitations(qa, qb)
  const sources = mergeSources(qa, qb)

  // `mul` and `div`: handle scalar counts, fractions, percentages, AND dimensional rate × duration/count conversion
  // (e.g. `$12 an hour × 50 minutes = 10 dollars`, `25 mph × 30 minutes = 12.5 miles`, `half × 84 pages = 42 pages`, `25% × 28 = 7`).
  if (op === 'mul') {
    const tryRateProduct = (rateOp, argOp) => {
      if (!rateOp.perUnit) return null
      const perInfo = lookupUnit(rateOp.perUnit)
      const argInfo = argOp.unit ? lookupUnit(argOp.unit) : null
      if (perInfo && argInfo && perInfo.scale === argInfo.scale) {
        const convertedArg = convertQuantity(argOp.value, argOp.unit, perInfo.unit)
        if (convertedArg === null) return null
        const outVal = Math.round(rateOp.value * convertedArg * 1e6) / 1e6
        const outUnit = rateOp.numUnit || rateOp.unit
        const outScale = rateOp.numScale || rateOp.scale
        return {val: outVal, outUnit, outScale}
      }
      if (!perInfo && (argOp.isScalar || argOp.scale.startsWith('count:') || argOp.unit === rateOp.perUnit)) {
        const outVal = Math.round(rateOp.value * argOp.value * 1e6) / 1e6
        return {val: outVal, outUnit: rateOp.numUnit || rateOp.unit, outScale: rateOp.numScale || rateOp.scale}
      }
      return null
    }

    const rateRes = tryRateProduct(qa, qb) ?? tryRateProduct(qb, qa)
    if (rateRes) {
      const carriedSubj = qa.subject && !qb.subject ? qa.subject : qb.subject && !qa.subject ? qb.subject : ''
      const text = formatQuantityWithEntityUnit(rateRes.val, rateRes.outUnit)
      return {
        ok: true,
        op,
        value: rateRes.val,
        amount: rateRes.val,
        unit: rateRes.outUnit,
        scale: rateRes.outScale,
        subject: carriedSubj,
        citations,
        sources,
        text,
        quantity: {
          subject: carriedSubj,
          amount: rateRes.val,
          unit: rateRes.outUnit,
          scale: rateRes.outScale,
          source: citations[0] || sources[0] || 'calculator',
          citations,
          op
        }
      }
    }

    if (!qa.isScalar && !qb.isScalar && !qa.scale.startsWith('count:') && !qb.scale.startsWith('count:')) {
      return {ok: false, error: `incompatible-multiply-dimensions:${qa.unit}-by-${qb.unit}`}
    }
    const val = Math.round(qa.value * qb.value * 1e6) / 1e6
    let outUnit = ''
    let outScale = 'scalar'
    if (qa.isScalar && !qb.isScalar) {
      outUnit = qb.unit
      outScale = qb.scale
    } else if (qb.isScalar && !qa.isScalar) {
      outUnit = qa.unit
      outScale = qa.scale
    } else if (qa.scale.startsWith('count:') && !qb.isScalar) {
      outUnit = qb.unit
      outScale = qb.scale
    } else if (qb.scale.startsWith('count:') && !qa.isScalar) {
      outUnit = qa.unit
      outScale = qa.scale
    }
    const carriedSubj = qa.subject && !qb.subject ? qa.subject : qb.subject && !qa.subject ? qb.subject : ''
    const text = formatQuantityWithEntityUnit(val, outUnit, qa.countNoun || qb.countNoun)
    return {
      ok: true,
      op,
      value: val,
      amount: val,
      unit: outUnit,
      scale: outScale,
      subject: carriedSubj,
      citations,
      sources,
      text,
      quantity: {
        subject: carriedSubj,
        amount: val,
        unit: outUnit,
        scale: outScale,
        source: citations[0] || sources[0] || 'calculator',
        citations,
        op
      }
    }
  }

  if (op === 'div') {
    if (qb.value === 0) return {ok: false, error: 'division-by-zero'}
    // Dimensional rate division (`200 miles / 25 mph = 8 hours`, `$90 / $18 an hour = 5 hours`)
    if (qb.perUnit && !qa.isScalar) {
      const rateNumUnit = qb.numUnit || qb.unit
      const numInfo = rateNumUnit ? lookupUnit(rateNumUnit) : null
      const qaInfo = qa.unit ? lookupUnit(qa.unit) : null
      if (numInfo && qaInfo && numInfo.scale === qaInfo.scale) {
        const convA = convertQuantity(qa.value, qa.unit, numInfo.unit)
        if (convA !== null) {
          const val = Math.round((convA / qb.value) * 1e6) / 1e6
          const outUnit = qb.perUnit
          const outScale = qb.perScale || lookupUnit(outUnit)?.scale || 'scalar'
          const text = formatQuantityWithEntityUnit(val, outUnit)
          return {
            ok: true,
            op,
            value: val,
            unit: outUnit,
            scale: outScale,
            subject: qa.subject || '',
            citations,
            sources,
            text,
            quantity: {
              subject: qa.subject || '',
              amount: val,
              unit: outUnit,
              scale: outScale,
              source: citations[0] || sources[0] || 'calculator',
              citations,
              op
            }
          }
        }
      }
    }
    let va = qa.value
    let vb = qb.value
    let outUnit = ''
    let outScale = 'scalar'
    if (!qa.isScalar && qb.isScalar) {
      outUnit = qa.unit
      outScale = qa.scale
    } else if (!qa.isScalar && !qb.isScalar) {
      if (qa.scale !== qb.scale) return {ok: false, error: `incompatible-units:${qa.unit}-vs-${qb.unit}`}
      if (qa.unit !== qb.unit && lookupUnit(qa.unit) && lookupUnit(qb.unit)) {
        const convB = convertQuantity(qb.value, qb.unit, qa.unit)
        if (convB === null) return {ok: false, error: 'unit-conversion-failed'}
        vb = convB
      }
      outUnit = ''
      outScale = 'scalar'
    }
    const val = Math.round((va / vb) * 1e6) / 1e6
    const carriedSubj = qa.subject && !qb.subject ? qa.subject : ''
    const text = formatQuantityWithEntityUnit(val, outUnit)
    return {
      ok: true,
      op,
      value: val,
      amount: val,
      unit: outUnit,
      scale: outScale,
      subject: carriedSubj,
      citations,
      sources,
      text,
      quantity: {
        subject: carriedSubj,
        amount: val,
        unit: outUnit,
        scale: outScale,
        source: citations[0] || sources[0] || 'calculator',
        citations,
        op
      }
    }
  }

  // Percentage add/sub (`10 + 80% -> 18`, `40 - 25% -> 30`)
  if ((op === 'add' || op === 'sub') && qb.isPercentage && !qa.isPercentage) {
    const pctFrac = (qb.percentValue ?? 0) / 100
    const factor = op === 'add' ? 1 + pctFrac : 1 - pctFrac
    const val = Math.round(qa.value * factor * 1e6) / 1e6
    const outUnit = qa.unit || ''
    const outScale = qa.scale || 'scalar'
    const text = formatQuantityWithEntityUnit(val, outUnit, qa.countNoun)
    return {
      ok: true,
      op,
      value: val,
      amount: val,
      unit: outUnit,
      scale: outScale,
      subject: qa.subject || '',
      citations,
      sources,
      text,
      quantity: {
        subject: qa.subject || '',
        amount: val,
        unit: outUnit,
        scale: outScale,
        source: citations[0] || sources[0] || 'calculator',
        citations,
        op
      }
    }
  }

  // `add`, `sub`, `compare`, `min`, `max` require compatible physical/count dimensions whenever both carry units!
  if (!qa.isScalar && !qb.isScalar && qa.scale !== qb.scale) {
    return {ok: false, error: `incompatible-units:${qa.unit}-vs-${qb.unit}`}
  }
  // Also reject mixing a typed `@v*` measured quantity with a typed `@v*` dimensionless scalar from a different property
  if (qa.isStructured && qb.isStructured && qa.isScalar !== qb.isScalar) {
    return {ok: false, error: `incompatible-units:${qa.unit || 'scalar'}-vs-${qb.unit || 'scalar'}`}
  }

  let va = qa.value
  let vb = qb.value
  let outUnit = qa.unit || qb.unit || ''
  let outScale = !qa.isScalar ? qa.scale : !qb.isScalar ? qb.scale : 'scalar'
  const outCountNoun = !outUnit ? qa.countNoun || qb.countNoun || '' : ''

  if (!qa.isScalar && !qb.isScalar && qa.unit !== qb.unit) {
    const convB = convertQuantity(qb.value, qb.unit, qa.unit)
    if (convB === null) return {ok: false, error: `incompatible-units:${qa.unit}-vs-${qb.unit}`}
    if (qa.canonicalValue / Math.max(1e-9, qa.value) > qb.canonicalValue / Math.max(1e-9, qb.value)) {
      va = convertQuantity(qa.value, qa.unit, qb.unit)
      vb = qb.value
      outUnit = qb.unit
    } else {
      vb = convB
      outUnit = qa.unit
    }
  }

  if (op === 'add' || op === 'sub') {
    const val = Math.round((op === 'add' ? va + vb : va - vb) * 1e6) / 1e6
    const sameEntity = qa.subject && qb.subject && qa.subject === qb.subject ? qa.subject : ''
    const singleEntity = !qa.subject && qb.subject ? qb.subject : qa.subject && !qb.subject ? qa.subject : sameEntity
    const text = formatQuantityWithEntityUnit(val, outUnit, outCountNoun)
    return {
      ok: true,
      op,
      value: val,
      amount: val,
      unit: outUnit,
      scale: outScale,
      subject: singleEntity,
      citations,
      sources,
      text,
      quantity: {
        subject: singleEntity,
        amount: val,
        unit: outUnit,
        scale: outScale,
        source: citations[0] || sources[0] || 'calculator',
        citations,
        op
      }
    }
  }

  if (op === 'min' || op === 'max') {
    const tie = Math.abs(va - vb) < 1e-9
    const aWins = op === 'min' ? va <= vb : va >= vb
    const val = Math.round((aWins ? va : vb) * 1e6) / 1e6
    const winOp = aWins ? qa : qb
    const loseOp = aWins ? qb : qa
    const winnerSubject = tie
      ? [qa.subject, qb.subject].filter(Boolean).join('=')
      : winOp.subject || ''
    const tiedSubjects = tie ? [qa.subject, qb.subject].filter(Boolean) : []
    const valText = formatQuantityWithEntityUnit(val, outUnit, outCountNoun)
    const text =
      tie && tiedSubjects.length === 2
        ? `${valText} (tie between ${tiedSubjects[0]} and ${tiedSubjects[1]})`
        : winnerSubject
          ? `${valText} (${winnerSubject})`
          : valText
    return {
      ok: true,
      op,
      value: val,
      amount: val,
      unit: outUnit,
      scale: outScale,
      tie,
      subject: winnerSubject,
      winnerSubject: tie ? '' : winOp.subject || '',
      runnerUpSubject: tie ? '' : loseOp.subject || '',
      ...(tiedSubjects.length ? {tiedSubjects} : {}),
      citations,
      sources,
      text,
      quantity: {
        subject: winnerSubject,
        amount: val,
        unit: outUnit,
        scale: outScale,
        source: (!tie && winOp.source && winOp.source !== 'utterance' ? winOp.source : citations[0] || sources[0]) || 'calculator',
        citations,
        op,
        tie
      }
    }
  }

  if (op === 'compare') {
    const tie = Math.abs(va - vb) < 1e-9
    const diff = Math.round(Math.abs(va - vb) * 1e6) / 1e6
    const diffText = formatQuantityWithEntityUnit(diff, outUnit, outCountNoun)
    const aText = formatQuantityWithEntityUnit(qa.value, qa.unit || outUnit, outCountNoun)
    const bText = formatQuantityWithEntityUnit(qb.value, qb.unit || outUnit, outCountNoun)
    const relation = tie ? 'equal' : va < vb ? 'less' : 'greater'
    const winnerSubject = tie ? '' : va > vb ? qa.subject : qb.subject
    const text =
      relation === 'equal'
        ? `${aText} equals ${bText}.`
        : relation === 'greater'
          ? `${aText} is more than ${bText} (by ${diffText}).`
          : `${bText} is more than ${aText} (by ${diffText}).`
    return {
      ok: true,
      op,
      value: Math.round((va - vb) * 1e6) / 1e6,
      diff,
      tie,
      unit: outUnit,
      scale: outScale,
      relation,
      subject: winnerSubject,
      citations,
      sources,
      text,
      quantity: {
        subject: winnerSubject,
        amount: diff,
        unit: outUnit,
        scale: outScale,
        source: citations[0] || sources[0] || 'calculator',
        citations,
        op,
        tie
      }
    }
  }
  return {ok: false, error: 'unsupported-calc-op:' + op}
}
