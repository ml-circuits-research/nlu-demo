// Pure Typed-Atom Replaceable `Deduction` Strategy Interface (`src/cognitive/deduction-strategy.mjs`).
// Approved boundary (`Opus §4`, `Astra §5`):
//   deriveConclusions({ facts, rules, declaredEntities, query, needs, options })
//     -> { conclusions, doubts, unknown, needs, trace }
//
// Contract guarantees:
//   1. Pure typed atoms ONLY (`{ id, pred, args, displayArgs, negated, kind, origin, turn, source, weight, quantifier }`)
//      — ZERO `partProjection` tokens, ZERO `sourceOrder`, and ZERO `kb` handle inside `Deduction`!
//      When an engine needs additional world knowledge, it returns `needs: [{ pred, term }]` and
//      the outer `Retrieval ↔ Deduction` loop retrieves typed KB atoms until fixed point.
//   2. Every conclusion carries explicit `truth: 'true' | 'false'` with minimal `premiseIds` and `ruleId`.
//      Open-world `unknown` (`unknown: true`) is strictly distinct from derived `truth: 'false'`.
//      Closed-world negation applies ONLY when `options.closedWorld === true`.
//   3. Shared path (`Astra §5`): BOTH automatic Step-3 `workingMemory` Deduction (`working-memory.mjs`)
//      AND Step-5 policy-selected `tool.reason-query` (`reasoning.mjs` / `executor.mjs`) invoke the
//      active `DeductionEngine`. When `enableDeduction === false` (`Deduction OFF`), automatic Step-3
//      `buildWorkingMemory` Deduction is skipped while Step-5 policy-selected `tool.reason-query`
//      remains active on this same engine.

import {datalogStrategy} from './datalog-strategy.mjs'
import {lookupComparativeAxis} from '../kb/lexicon.mjs'
import {SHELL_HEADS, INDEFINITES} from '../kb/grammar.mjs'

function parseGenericClassSubject(rawTerm) {
  const orig = String(rawTerm ?? '').trim()
  let hadClassMarker = false
  let cur = orig
  if (/^(?:all|every|each|any|no)\s+/i.test(cur)) {
    cur = cur.replace(/^(?:all|every|each|any|no)\s+/i, '').trim()
    hadClassMarker = true
  }
  const toks = cur.split(/\s+/).filter(Boolean)
  if (toks.length >= 2) {
    const tail = toks.at(-1).toLowerCase()
    if (SHELL_HEADS.has(tail) || INDEFINITES.has(tail)) {
      cur = toks.slice(0, -1).join(' ').trim()
      hadClassMarker = true
    }
  } else {
    cur = toks.join(' ').trim()
  }
  return {stripped: cur || orig, hadClassMarker}
}

function stripGenericClassShell(rawTerm) {
  return parseGenericClassSubject(rawTerm).stripped
}

export const isVar = x => typeof x === 'string' && x.startsWith('?')
export const normAtomId = x => String(x ?? '').trim().toLowerCase()
export const atomKey = (pred, args, neg) => `${neg ? '!' : ''}${pred}(${args.join('|')})`
export const NON_UNIVERSAL_QUANTS = new Set(['some', 'most', 'likely', 'default', 'few', 'many'])

export function assertPureDeductionInput(input = {}) {
  if (!input || typeof input !== 'object') {
    throw new Error('Deduction input must be a typed object')
  }
  if ('kb' in input || 'partProjection' in input || 'partReading' in input) {
    throw new Error('Deduction boundary violation: kb / partProjection / partReading handles are forbidden inside Deduction')
  }
}

export function formatProofStepText(step, dispOf) {
  if (step.meta?.stepText) return step.meta.stepText
  const dArgs = step.displayArgs?.length === step.args.length ? step.displayArgs : step.args.map(dispOf)
  const neg = step.negated
  if (step.pred === 'more_than' && dArgs.length === 3) {
    const [axis = '', high = '', low = ''] = dArgs
    const poleWord = axis.includes(':') ? axis.split(':')[0] : axis
    return `${high} is ${neg ? 'not ' : ''}more ${poleWord} than ${low}`.trim()
  }
  const [a = '', b = ''] = dArgs
  if (step.pred === 'is_a' || step.pred === 'has_prop') return `${a} is ${neg ? 'not ' : ''}${b}`
  if (step.pred === 'does_vp') {
    const isPluralOrClass =
      step.kind === 'class_fact' ||
      step.kind === 'universal_neg' ||
      (!/^[A-Z]/.test(a) && a.endsWith('s') && !a.endsWith('ss'))
    if (isPluralOrClass) return `${a} ${neg ? 'do not ' : ''}${b}`.trim()
    if (neg) return `${a} does not ${b}`.trim()
    const vpParts = String(b).trim().split(/\s+/).filter(Boolean)
    const v0 = (vpParts[0] || '').toLowerCase()
    const v3 =
      v0 === 'have' ? 'has'
      : v0 === 'be' ? 'is'
      : v0 === 'do' ? 'does'
      : v0 === 'go' ? 'goes'
      : /[^aeiou]y$/i.test(v0) ? `${v0.slice(0, -1)}ies`
      : /(?:s|sh|ch|x|z)$/i.test(v0) ? `${v0}es`
      : v0 && !v0.endsWith('s') ? `${v0}s` : v0
    return `${a} ${[v3, ...vpParts.slice(1)].join(' ')}`.trim()
  }
  if (step.pred === 'capable_of') return `${a} ${neg ? 'cannot' : 'can'} ${b}`
  if (step.pred === 'connected_to') return `${a} is ${neg ? 'not ' : ''}connected to ${b}`
  if (step.pred === 'reachable') return `${a} reaches ${b}`
  if (step.pred === 'antonym_of') return `${a} and ${b} are ${neg ? 'not ' : ''}opposites`
  return `${a} ${neg ? 'not ' : ''}${step.pred} ${b}`.trim()
}

export function collectProofChain(targetAtom, byId, dispOf) {
  const visited = new Set()
  const seenCanonIds = new Set()
  const proofSteps = []
  const ruleIds = []
  const basePremiseIds = []
  const walk = atom => {
    if (!atom || visited.has(atom.id)) return
    visited.add(atom.id)
    for (const pid of atom.premiseIds ?? []) {
      const parent = byId.get(pid)
      if (parent) walk(parent)
    }
    const canonId = atom.meta?.canonicalPremiseId || atom.id
    if (atom.status !== 'derived') basePremiseIds.push(canonId)
    else if (atom.ruleId) ruleIds.push(atom.ruleId)
    if (!seenCanonIds.has(canonId)) {
      seenCanonIds.add(canonId)
      proofSteps.push({
        id: canonId,
        status: atom.status,
        origin: atom.origin,
        pred: atom.pred,
        args: atom.args,
        displayArgs: atom.displayArgs,
        negated: atom.negated,
        ruleId: atom.ruleId ?? null,
        premiseIds: atom.premiseIds ?? [],
        text: formatProofStepText(atom, dispOf)
      })
    }
  }
  walk(targetAtom)
  const targetCanonId = targetAtom?.meta?.canonicalPremiseId || targetAtom?.id
  return {
    proofSteps,
    basePremiseIds: [...new Set(basePremiseIds)],
    allPremiseIds: proofSteps.filter(s => s.id !== targetCanonId || s.status !== 'derived').map(s => s.id),
    ruleIds: [...new Set(ruleIds)]
  }
}

export function verifyCitedPremiseIds(proofSteps = [], validPremiseIds = new Set()) {
  const validSet = validPremiseIds instanceof Set ? validPremiseIds : new Set(validPremiseIds ?? [])
  const baseSteps = (proofSteps ?? []).filter(st => st && st.status !== 'derived')
  const invalidStepIds = []
  const verifiedSteps = []
  const citedPremiseIds = []
  for (const st of baseSteps) {
    const cid = String(st.meta?.canonicalPremiseId || st.id || '').trim()
    if (!cid || !validSet.has(cid)) {
      invalidStepIds.push(cid || '<missing-id>')
    } else {
      verifiedSteps.push(st)
      if (!citedPremiseIds.includes(cid)) citedPremiseIds.push(cid)
    }
  }
  return {
    ok: invalidStepIds.length === 0,
    verifiedSteps,
    citedPremiseIds,
    invalidStepIds
  }
}

export function makeDeductionConclusion(id, pred, args, displayArgs, truth, verdict, extra = {}) {
  return {
    id,
    pred,
    args,
    displayArgs,
    truth,
    verdict,
    polarity: truth === 'true' ? 'pos' : truth === 'false' ? 'neg' : truth === 'contradiction' ? 'contradiction' : 'unknown',
    status: 'derived',
    premiseIds: [],
    ruleId: null,
    proofSteps: [],
    scope: 'told',
    sources: ['session'],
    ...extra
  }
}

export function mergeProofChains(chains) {
  const seenSteps = new Set()
  const proofSteps = []
  for (const ch of chains) {
    for (const st of ch?.proofSteps ?? []) {
      if (!seenSteps.has(st.id)) {
        seenSteps.add(st.id)
        proofSteps.push(st)
      }
    }
  }
  return {
    proofSteps,
    basePremiseIds: [...new Set(chains.flatMap(ch => ch?.basePremiseIds ?? []))],
    allPremiseIds: [...new Set(chains.flatMap(ch => ch?.allPremiseIds ?? []))],
    ruleIds: [...new Set(chains.flatMap(ch => ch?.ruleIds ?? []))]
  }
}

export function shortestGraphPath(adj, extraAdj, src, dst, blocked, nodes, weighted) {
  if (src === dst && nodes.has(src)) return {nodes: [src], edges: [], cost: 0, hops: 0}
  const dist = new Map([[src, 0]])
  const pq = [{node: src, nodes: [src], edges: [], cost: 0}]
  while (pq.length) {
    if (weighted) pq.sort((a, b) => a.cost - b.cost || a.edges.length - b.edges.length)
    const cur = pq.shift()
    if (cur.cost > (dist.get(cur.node) ?? Infinity)) continue
    if (cur.node === dst && cur.edges.length > 0) return {...cur, hops: cur.edges.length}
    const arcs = [...(adj.get(cur.node) ?? []), ...(extraAdj ? extraAdj.get(cur.node) ?? [] : [])]
    for (const {to, edge, weight, hasWeight} of arcs) {
      if (blocked.has(`${cur.node}|${to}`) || cur.nodes.includes(to)) continue
      if (weighted && (!hasWeight || !Number.isFinite(weight) || weight < 0)) continue
      const nextCost = Math.round((cur.cost + (weighted ? weight : 1)) * 1e6) / 1e6
      if (nextCost < (dist.get(to) ?? Infinity)) {
        dist.set(to, nextCost)
        pq.push({node: to, nodes: [...cur.nodes, to], edges: [...cur.edges, edge], cost: nextCost})
      }
    }
  }
  return null
}

export function unweightedCouldAffectShortestCost(adj, blocked, nodes, src, dst, weightedRes) {
  if (!hasAnyReachablePath(adj, blocked, src, dst)) return false
  if (!weightedRes) return true
  if (src === dst && nodes.has(src)) return false
  const bestKey = (cost, usedUnw) => cost * 2 - (usedUnw ? 1e-4 : 0)
  const dist = new Map([[src, 0]])
  const pq = [{node: src, nodes: [src], cost: 0, usedUnweighted: false}]
  while (pq.length) {
    pq.sort((a, b) => bestKey(a.cost, a.usedUnweighted) - bestKey(b.cost, b.usedUnweighted))
    const cur = pq.shift()
    if (bestKey(cur.cost, cur.usedUnweighted) > (dist.get(cur.node) ?? Infinity) + 1e-7) continue
    if (cur.node === dst && cur.nodes.length > 1) {
      return Boolean(cur.usedUnweighted && cur.cost <= weightedRes.cost)
    }
    for (const {to, weight, hasWeight} of adj.get(cur.node) ?? []) {
      if (blocked.has(`${cur.node}|${to}`) || cur.nodes.includes(to)) continue
      if (hasWeight && (!Number.isFinite(weight) || weight < 0)) continue
      const stepCost = hasWeight ? weight : 0
      const nextCost = Math.round((cur.cost + stepCost) * 1e6) / 1e6
      if (nextCost > weightedRes.cost) continue
      const nextUnw = Boolean(cur.usedUnweighted || !hasWeight)
      const nk = bestKey(nextCost, nextUnw)
      if (nk < (dist.get(to) ?? Infinity) - 1e-7) {
        dist.set(to, nk)
        pq.push({node: to, nodes: [...cur.nodes, to], cost: nextCost, usedUnweighted: nextUnw})
      }
    }
  }
  return false
}

function hasAnyReachablePath(adj, blocked, src, dst) {
  if (src === dst) return true
  const seen = new Set([src])
  const q = [src]
  while (q.length) {
    const u = q.shift()
    for (const {to} of adj.get(u) ?? []) {
      if (blocked.has(`${u}|${to}`) || seen.has(to)) continue
      if (to === dst) return true
      seen.add(to)
      q.push(to)
    }
  }
  return false
}

export function resolveComparativeExtremum({ax, wantHigh, allFacts, factMap, byId, dispOf, trace}) {
  const axFacts = allFacts.filter(f => !f.negated && f.pred === 'more_than' && f.args.length === 3 && f.args[0] === ax)
  const axisNodes = [...new Set(axFacts.flatMap(f => [f.args[1], f.args[2]]))]
  if (axisNodes.length >= 2) {
    const winners = axisNodes.filter(cand =>
      axisNodes.every(other => {
        if (other === cand) return true
        return wantHigh
          ? factMap.has(atomKey('more_than', [ax, cand, other], false)) && !factMap.has(atomKey('more_than', [ax, other, cand], false))
          : factMap.has(atomKey('more_than', [ax, other, cand], false)) && !factMap.has(atomKey('more_than', [ax, cand, other], false))
      })
    )
    if (winners.length === 1) {
      const w = winners[0]
      const dispW = dispOf(w)
      const chains = axisNodes
        .filter(other => other !== w)
        .map(other => factMap.get(atomKey('more_than', wantHigh ? [ax, w, other] : [ax, other, w], false)))
        .filter(Boolean)
        .map(a => collectProofChain(a, byId, dispOf))
      const seenStepIds = new Set()
      const proofSteps = []
      for (const ch of chains) {
        for (const st of ch.proofSteps) {
          if (!seenStepIds.has(st.id)) {
            seenStepIds.add(st.id)
            proofSteps.push(st)
          }
        }
      }
      return {
        unknown: false,
        needs: [],
        doubts: [],
        trace,
        conclusions: [
          makeDeductionConclusion('dc.comp.ext', 'more_than', [ax, w, w], [ax, dispW, dispW], 'true', 'value', {
            value: dispW,
            values: [dispW],
            premiseIds: [...new Set(chains.flatMap(ch => ch.basePremiseIds))],
            ruleId: 'schema.comparative_extremum',
            proofSteps,
            scope: 'told',
            sources: ['session']
          })
        ]
      }
    }
  }
  return {conclusions: [], doubts: [], unknown: true, needs: [], trace}
}

// Pre-Datalog baseline strategy on the exact same typed-atom contract (`Opus §4` Replaceability Parity Test).
// Supports unary `is_a` / `has_prop` / `capable_of` forward chaining + single-mode BFS reachability on `connected_to`,
// without binary relational Horn multi-variable joins, Modus Tollens contrapositive chaining, or `two_readings` separation.
export const legacyStrategy = Object.freeze({
  name: 'legacy',
  deriveConclusions(input = {}) {
    assertPureDeductionInput(input)
    const displayMap = new Map(Object.entries(input.options?.displayLabels ?? {}).map(([k, v]) => [normAtomId(k), String(v)]))
    const dispOf = k => displayMap.get(normAtomId(k)) || k
    const factMap = new Map()
    const byId = new Map()
    const nonUnivFacts = []
    let seq = 0

    for (let i = 0; i < (input.facts ?? []).length; i++) {
      const rf = input.facts[i]
      if (!rf?.pred) continue
      const pred = normAtomId(rf.pred)
      const args = (rf.args ?? []).map(normAtomId)
      const dArgs = Array.isArray(rf.displayArgs) ? rf.displayArgs.map(String) : args.map(String)
      args.forEach((a, idx) => {
        if (a && dArgs[idx] && !displayMap.has(a)) displayMap.set(a, dArgs[idx])
      })
      const rec = {
        id: String(rf.id || `f${i + 1}`),
        pred,
        args,
        displayArgs: args.map(dispOf),
        negated: Boolean(rf.negated),
        kind: rf.kind || 'fact',
        origin: rf.origin || 'said',
        status: rf.origin === 'derived' ? 'derived' : rf.origin === 'kb' ? 'kb' : 'said',
        quantifier: normAtomId(rf.quantifier || 'all'),
        weight: rf.weight,
        source: rf.source || (rf.origin === 'kb' ? 'knowledge' : 'session'),
        premiseIds: [],
        ruleId: null
      }
      byId.set(rec.id, rec)
      if (NON_UNIVERSAL_QUANTS.has(rec.quantifier)) {
        nonUnivFacts.push(rec)
        continue
      }
      const k = atomKey(pred, args, rec.negated)
      if (!factMap.has(k)) factMap.set(k, rec)
    }

    // Legacy unary-only forward rules (skips multi-variable binary Horn rules with >1 distinct variables)
    const unaryRules = (input.rules ?? []).filter(r => {
      if (!r?.head || !Array.isArray(r.body) || !r.body.length) return false
      if (NON_UNIVERSAL_QUANTS.has(normAtomId(r.quantifier || 'all'))) return false
      const vars = new Set([...(r.head.args ?? []), ...r.body.flatMap(b => b.args ?? [])].filter(isVar))
      return vars.size <= 1 && !r.head.existentialClass
    })

    let iterations = 0
    while (iterations < 12) {
      iterations++
      let changed = false
      const snap = [...factMap.values()]
      for (const r of unaryRules) {
        const hPred = normAtomId(r.head.pred)
        const hArgs = (r.head.args ?? []).map(a => (isVar(a) ? a : normAtomId(a)))
        const bLits = r.body.map(b => ({
          pred: normAtomId(b.pred),
          args: (b.args ?? []).map(a => (isVar(a) ? a : normAtomId(a))),
          negated: Boolean(b.negated)
        }))
        const candidates = new Set(snap.flatMap(f => f.args))
        for (const c of candidates) {
          const matched = []
          let ok = true
          for (const bl of bLits) {
            const instArgs = bl.args.map(a => (isVar(a) ? c : a))
            const hit = factMap.get(atomKey(bl.pred, instArgs, bl.negated))
            if (!hit) {
              ok = false
              break
            }
            matched.push(hit)
          }
          if (!ok) continue
          const outArgs = hArgs.map(a => (isVar(a) ? c : a))
          const k = atomKey(hPred, outArgs, Boolean(r.head.negated))
          if (!factMap.has(k)) {
            const rec = {
              id: `ld${++seq}`,
              pred: hPred,
              args: outArgs,
              displayArgs: outArgs.map(dispOf),
              negated: Boolean(r.head.negated),
              kind: 'derived',
              origin: 'derived',
              status: 'derived',
              quantifier: 'all',
              source: 'session',
              premiseIds: matched.map(m => m.id),
              ruleId: String(r.id || 'r')
            }
            factMap.set(k, rec)
            byId.set(rec.id, rec)
            changed = true
          }
        }
      }
      if (!changed) break
    }

    const allFacts = [...factMap.values()]
    const trace = {strategy: 'legacy', iterations, derivedCount: seq, capped: false, derivedFacts: allFacts.filter(f => f.status === 'derived')}
    const q = input.query
    if (!q?.pred) return {conclusions: [], doubts: [], unknown: false, needs: [], trace}
    const qPred = normAtomId(q.pred)
    const qArgs = (q.args ?? []).map(a => (isVar(a) ? a : normAtomId(a)))

    // Legacy transitive `connected_to` BFS (conflated direct edge with transitive reachability)
    if (qPred === 'connected_to' && qArgs.length === 2 && !isVar(qArgs[0]) && !isVar(qArgs[1])) {
      const [src, dst] = qArgs
      const conn = allFacts.filter(f => f.pred === 'connected_to' && !f.negated && f.args.length >= 2)
      const nodes = new Set([...(input.declaredEntities ?? []).map(normAtomId), ...conn.flatMap(f => f.args)])
      const adj = new Map()
      for (const f of conn) {
        const [u, v] = f.args
        if (!adj.has(u)) adj.set(u, [])
        if (!adj.has(v)) adj.set(v, [])
        adj.get(u).push({to: v, edge: f})
        adj.get(v).push({to: u, edge: f})
      }
      const seen = new Set([src])
      const queue = [{node: src, nodes: [src], edges: []}]
      let found = null
      while (queue.length) {
        const cur = queue.shift()
        for (const {to, edge} of adj.get(cur.node) ?? []) {
          if (seen.has(to)) continue
          const nn = [...cur.nodes, to]
          const ne = [...cur.edges, edge]
          if (to === dst) {
            found = {nodes: nn, edges: ne}
            break
          }
          seen.add(to)
          queue.push({node: to, nodes: nn, edges: ne})
        }
        if (found) break
      }
      if (found) {
        return {
          unknown: false,
          doubts: [],
          needs: [],
          trace,
          conclusions: [makeDeductionConclusion('lc.conn.1', 'connected_to', qArgs, qArgs.map(dispOf), 'true', 'yes', {
            path: found.nodes.map(dispOf),
            hopCount: found.edges.length,
            premiseIds: found.edges.map(e => e.id),
            ruleId: 'legacy.connected_bfs'
          })]
        }
      }
      if (!nodes.has(src) || !nodes.has(dst)) return {conclusions: [], doubts: [], unknown: true, needs: [], trace}
      return {
        unknown: false,
        doubts: [],
        needs: [],
        trace,
        conclusions: [makeDeductionConclusion('lc.conn.no', 'connected_to', qArgs, qArgs.map(dispOf), 'false', 'no', {
          ruleId: 'legacy.connected_bfs'
        })]
      }
    }

    const openIdx = Number.isInteger(q.openVarIndex) ? q.openVarIndex : qArgs.findIndex(isVar)
    if (openIdx >= 0) {
      const hit = allFacts.find(f => !f.negated && f.pred === qPred && f.args.length === qArgs.length && qArgs.every((qa, idx) => idx === openIdx || qa === f.args[idx]))
      if (hit) {
        const chain = collectProofChain(hit, byId, dispOf)
        const val = hit.displayArgs[openIdx] || dispOf(hit.args[openIdx])
        return {
          unknown: false,
          doubts: [],
          needs: [],
          trace,
          conclusions: [makeDeductionConclusion('lc.open.1', qPred, hit.args, hit.displayArgs, 'true', 'value', {
            status: hit.status,
            value: val,
            values: [val],
            premiseIds: chain.basePremiseIds,
            ruleId: hit.ruleId,
            proofSteps: chain.proofSteps
          })]
        }
      }
      return {conclusions: [], doubts: [], unknown: true, needs: [], trace}
    }

    const posHit = factMap.get(atomKey(qPred, qArgs, false))
    const negHit = factMap.get(atomKey(qPred, qArgs, true))
    const decided = q.negated
      ? (negHit ? {hit: negHit, truth: 'true'} : posHit ? {hit: posHit, truth: 'false'} : null)
      : (posHit ? {hit: posHit, truth: 'true'} : negHit ? {hit: negHit, truth: 'false'} : null)
    if (decided) {
      const chain = collectProofChain(decided.hit, byId, dispOf)
      return {
        unknown: false,
        doubts: [],
        needs: [],
        trace,
        conclusions: [makeDeductionConclusion('lc.polar.1', qPred, qArgs, qArgs.map(dispOf), decided.truth, decided.truth === 'true' ? 'yes' : 'no', {
          status: decided.hit.status,
          premiseIds: chain.basePremiseIds,
          ruleId: decided.hit.ruleId,
          proofSteps: chain.proofSteps
        })]
      }
    }
    if (nonUnivFacts.some(f => f.pred === qPred && f.args.every((a, i) => a === qArgs[i]))) {
      return {conclusions: [], doubts: [{id: 'ld.quant.1', kind: 'non_universal_quantifier', pred: qPred, args: qArgs}], unknown: true, needs: [], trace}
    }
    return {conclusions: [], doubts: [], unknown: true, needs: [], trace}
  }
})

export function createDeductionEngine(strategy = datalogStrategy) {
  if (!strategy || typeof strategy.deriveConclusions !== 'function') {
    throw new Error('Invalid DeductionStrategy: must implement deriveConclusions(input)')
  }
  const deriveConclusions = (input = {}) => {
    assertPureDeductionInput(input)
    return strategy.deriveConclusions(input)
  }
  const runDeduction = (input = {}) => {
    const mapped = input.queries && !input.query
      ? {...input, query: input.queries[0] ?? null}
      : input
    const res = deriveConclusions(mapped)
    return {
      ...res,
      derivedFacts: res.trace?.derivedFacts ?? [],
      queryVerdicts: res.conclusions
    }
  }
  return Object.freeze({
    name: strategy.name || 'custom',
    strategy,
    deriveConclusions,
    runDeduction
  })
}

let activeDeductionEngine = null

export function getActiveDeductionEngine() {
  if (!activeDeductionEngine) activeDeductionEngine = createDeductionEngine(datalogStrategy)
  return activeDeductionEngine
}

export function setActiveDeductionEngine(engineOrStrategy) {
  activeDeductionEngine =
    typeof engineOrStrategy?.deriveConclusions === 'function' && engineOrStrategy?.strategy
      ? engineOrStrategy
      : createDeductionEngine(engineOrStrategy || datalogStrategy)
  return activeDeductionEngine
}

// Engine-agnostic translator from `reasonState.premises` + retrieved `kbFacts` into pure typed `{ facts, rules, declaredEntities, options }`.
export function projectPremisesToTypedAtoms({premises = [], kbFacts = [], declaredEntities = [], closedWorld = false} = {}) {
  const facts = []
  const rules = []
  const validBaseIds = new Set()
  const displayLabels = {}
  const recordDisp = (canon, raw) => {
    const k = normAtomId(canon)
    const v = String(raw || canon || '').trim()
    if (k && v && !displayLabels[k]) displayLabels[k] = v
  }
  for (const d of declaredEntities ?? []) recordDisp(d, d)

  // Identify class terms that appear as the target of `is_a(*, C)` or carry explicit universal quantifiers (`Every X`, `No X`)
  const classTerms = new Set()
  for (const p of premises) {
    if (!p || p.retracted || p.superseded) continue
    if (p.rel === 'is_a' && p.object) classTerms.add(normAtomId(stripGenericClassShell(p.object)))
    if (p.ruleQuantifier === 'all' || p.ruleQuantifier === 'no' || p.weightLabel === 'never') {
      classTerms.add(normAtomId(stripGenericClassShell(p.binarySubj || p.subject)))
    }
  }

  const binaryPreds = new Set(
    premises.filter(p => p && !p.retracted && !p.superseded && p.binaryRel).map(p => normAtomId(p.binaryRel))
  )
  let ruleSeq = 0
  for (let i = 0; i < premises.length; i++) {
    const p = premises[i]
    if (!p || p.retracted || p.superseded || p.scope?.mode === 'believe') continue
    const pid = String(p.id || `p${i + 1}`)
    validBaseIds.add(pid)
    const quant = p.ruleQuantifier || (p.weightLabel === 'never' ? 'no' : p.isDefault ? 'most' : p.weightLabel || 'all')
    const negated = Number(p.polarity ?? 1) < 0 || quant === 'no'

    // 1. Binary relational Horn rule with relative clause(s) ("Every cat that chases a mouse sees a dog")
    if (p.binaryRel && (Array.isArray(p.relativeClauses) && p.relativeClauses.length > 0 || p.ruleQuantifier === 'all' || p.ruleQuantifier === 'no')) {
      const sClass = normAtomId(p.binarySubj || p.subject)
      const oClass = normAtomId(p.binaryObj || p.object)
      recordDisp(sClass, p.binarySubj || p.rawSubject || sClass)
      recordDisp(oClass, p.binaryObj || p.rawObject || oClass)
      const body = [{pred: 'is_a', args: ['?X', sClass], negated: false}]
      let varIdx = 1
      for (const rc of p.relativeClauses ?? []) {
        const yVar = `?Y${varIdx++}`
        const rcRel = normAtomId(rc.rel)
        const rcObj = normAtomId(rc.objectArg)
        if (rcObj) recordDisp(rcObj, rc.objectArg)
        body.push({pred: rcRel, args: ['?X', yVar], negated: rc.polarity === 'neg'})
        if (rcObj) body.push({pred: 'is_a', args: [yVar, rcObj], negated: false})
      }
      const isExist = Boolean(p.existentialObj) || (Array.isArray(p.relativeClauses) && p.relativeClauses.length > 0 && !negated)
      rules.push({
        id: `r.${pid}.${++ruleSeq}`,
        kind: 'binary_horn',
        quantifier: quant,
        origin: 'said',
        source: p.source || 'session',
        turn: p.turn ?? 0,
        body,
        head: isExist
          ? {pred: normAtomId(p.binaryRel), args: ['?X', '?W'], negated, existentialClass: oClass, displayExistential: displayLabels[oClass] || oClass}
          : {pred: normAtomId(p.binaryRel), args: ['?X', oClass], negated}
      })
      continue
    }

    // 2. Conjunctive / conditional rule (`antecedents` -> `consequent`)
    if (Array.isArray(p.antecedents) && p.antecedents.length >= 1) {
      const outPred = p.rel === 'implies' ? 'has_prop' : normAtomId(p.rel || 'has_prop')
      const rawCons = normAtomId(p.object)
      recordDisp(rawCons, p.rawObject || p.object)
      const cleanTarget = p.targetEntity ? normAtomId(String(p.targetEntity).replace(/^(?:the|a|an)\s+/i, '')) : ''
      const headEnt = cleanTarget || '?X'
      const bodyEnt = p.antecedentFreeVar && cleanTarget ? '?Y' : headEnt
      if (cleanTarget) recordDisp(cleanTarget, String(p.rawTargetEntity || p.targetEntity).replace(/^(?:the|a|an)\s+/i, ''))

      const splitBin = strVal => {
        const sp = strVal.indexOf(' ')
        if (sp <= 0) return null
        const vHead = strVal.slice(0, sp).trim()
        const vTail = strVal.slice(sp + 1).replace(/^(?:the|a|an)\s+/i, '').trim()
        return vHead && vTail && binaryPreds.has(vHead) ? {pred: vHead, obj: vTail} : null
      }

      const body = p.antecedents.map(ant => {
        const isNegAnt = String(ant).startsWith('!not:')
        const cleanAnt = normAtomId(isNegAnt ? String(ant).slice(5) : ant)
        const binAnt = splitBin(cleanAnt)
        if (binAnt) {
          recordDisp(binAnt.obj, binAnt.obj)
          return {pred: binAnt.pred, args: [bodyEnt, binAnt.obj], negated: isNegAnt}
        }
        recordDisp(cleanAnt, cleanAnt)
        return {pred: 'has_prop', args: [bodyEnt, cleanAnt], negated: isNegAnt}
      })
      const binCons = splitBin(rawCons)
      const head = binCons
        ? {pred: binCons.pred, args: [headEnt, binCons.obj], negated}
        : {pred: outPred, args: [headEnt, rawCons], negated}
      rules.push({
        id: `r.${pid}.${++ruleSeq}`,
        kind: 'conjunctive',
        quantifier: quant,
        origin: 'said',
        source: p.source || 'session',
        turn: p.turn ?? 0,
        body,
        head
      })
      // Also allow `is_a(?X, ant)` to satisfy `has_prop(?X, ant)` on noun+modifier antecedents ("Round, cold people -> smart")
      if (body.some(b => b.pred === 'has_prop') && classTerms.size > 0) {
        const altBody = body.map(b => (b.pred === 'has_prop' && classTerms.has(b.args[1]) ? {...b, pred: 'is_a'} : b))
        if (altBody.some((b, bi) => b.pred !== body[bi].pred)) {
          rules.push({
            id: `r.${pid}.${++ruleSeq}c`,
            kind: 'conjunctive',
            quantifier: quant,
            origin: 'said',
            source: p.source || 'session',
            turn: p.turn ?? 0,
            body: altBody,
            head
          })
        }
      }
      continue
    }

    // 3. Ground binary relational fact ("Tom chases Jerry", "Ana did not pick key")
    if (p.binaryRel) {
      const bPred = normAtomId(p.binaryRel)
      const bSubj = normAtomId(p.binarySubj || p.subject)
      const bObj = normAtomId(p.binaryObj || p.object)
      recordDisp(bSubj, p.binarySubj || p.rawSubject || bSubj)
      recordDisp(bObj, p.binaryObj || p.rawObject || bObj)
      facts.push({
        id: pid,
        pred: bPred,
        args: [bSubj, bObj],
        displayArgs: [displayLabels[bSubj] || bSubj, displayLabels[bObj] || bObj],
        negated,
        kind: 'binary_rel',
        origin: 'said',
        quantifier: quant,
        turn: p.turn ?? 0,
        source: p.source || 'session'
      })
      continue
    }

    const pred = p.rel === 'implies' ? 'has_prop' : normAtomId(p.rel)
    const parsedRawSubj = parseGenericClassSubject(p.rawSubject || p.subject)
    const canStripSubj = parsedRawSubj.hadClassMarker || !/^[A-Z]/.test(String(p.rawSubject || '').trim())
    const rawStrippedSubj = canStripSubj ? stripGenericClassShell(p.subject) : p.subject
    const s = normAtomId(rawStrippedSubj)
    const o = normAtomId(p.object)
    if (!pred || !s || !o) continue
    recordDisp(s, canStripSubj ? parsedRawSubj.stripped : (p.rawSubject || p.subject))
    recordDisp(o, p.rawObject || p.object)

    // 3b. Canonical 3-arg comparative premise `more_than(Axis, High, Low)` (`Opus §2.1`)
    if (['more_than', 'less_than', 'before', 'after'].includes(pred)) {
      const dispS = displayLabels[s] || p.rawSubject || s
      const dispO = displayLabels[o] || p.rawObject || o
      let axes = []
      let signByAxis = {}
      if (pred === 'before') {
        axes = ['time']
        signByAxis = {time: 1}
      } else if (pred === 'after') {
        axes = ['time']
        signByAxis = {time: -1}
      } else {
        // Re-evaluate `lookupComparativeAxis` dynamically so KB-warmed opposite pairs (`strong <-> weak`)
        // unify comparative premises asserted on earlier turns onto the shared `A:B` axis (`Opus §3.1`)!
        const compInfo = lookupComparativeAxis(p.prop || '', pred)
        axes = [...compInfo.axes]
        signByAxis = {...compInfo.signByAxis}
        for (const ax of p.compAxes ?? []) {
          if (!axes.includes(ax)) axes.push(ax)
          if (signByAxis[ax] === undefined && p.compSignByAxis?.[ax] !== undefined) {
            signByAxis[ax] = p.compSignByAxis[ax]
          }
        }
      }
      const stepWord =
        pred === 'before' || pred === 'after'
          ? pred
          : p.prop
            ? `${p.prop} than`
            : pred === 'less_than'
              ? 'less than'
              : 'more than'
      const stepText = `${dispS} is ${negated ? 'not ' : ''}${stepWord} ${dispO}`
      for (let ai = 0; ai < axes.length; ai++) {
        const ax = normAtomId(axes[ai])
        if (!ax) continue
        const sgn = signByAxis[axes[ai]] ?? signByAxis[ax] ?? p.compDir ?? 1
        const [high, low] = sgn >= 0 ? [s, o] : [o, s]
        const [dHigh, dLow] = sgn >= 0 ? [dispS, dispO] : [dispO, dispS]
        facts.push({
          id: ai === 0 ? pid : `${pid}#${ax}`,
          pred: 'more_than',
          args: [ax, high, low],
          displayArgs: [ax, dHigh, dLow],
          negated,
          kind: 'comparative',
          origin: 'said',
          quantifier: quant,
          meta: {canonicalPremiseId: pid, stepText, compLabel: p.prop || pred},
          turn: p.turn ?? 0,
          source: p.source || 'session'
        })
      }
      continue
    }

    const isClassSubject =
      p.ruleQuantifier === 'all' ||
      p.ruleQuantifier === 'no' ||
      p.weightLabel === 'never' ||
      parsedRawSubj.hadClassMarker ||
      (!/^[A-Z]/.test(String(p.rawSubject || '').trim()) && (classTerms.has(s) || pred === 'is_a'))

    // 4. Universal / Disjoint class rule ("Every frib is a stell", "No stell is a wump", "All red things are bright", "All glassblowers work at night")
    if (isClassSubject && ['is_a', 'has_prop', 'capable_of', 'has_part', 'made_of', 'used_for', 'does_vp'].includes(pred)) {
      const isDisjoint = negated && pred === 'is_a' && (quant === 'no' || p.ruleQuantifier === 'no' || p.weightLabel === 'never' || classTerms.has(s))
      rules.push({
        id: `r.${pid}.${++ruleSeq}`,
        kind: isDisjoint ? 'disjoint' : 'universal',
        quantifier: isDisjoint ? 'no' : quant,
        origin: 'said',
        source: p.source || 'session',
        turn: p.turn ?? 0,
        body: [
          {pred: 'is_a', args: ['?X', s], negated: false}
        ],
        head: {pred, args: ['?X', o], negated}
      })
      // When `pred === 'has_prop'` or `'is_a'` ("All red things are bright", "Round things are green"),
      // also bridge `has_prop(?X, s)` and `has_prop(?X, o)` so property queries & assertions join regardless of copular `is_a` vs `has_prop`!
      if (pred === 'has_prop' || p.rel === 'implies') {
        rules.push({
          id: `r.${pid}.${++ruleSeq}p`,
          kind: 'universal',
          quantifier: quant,
          origin: 'said',
          source: p.source || 'session',
          turn: p.turn ?? 0,
          body: [{pred: 'has_prop', args: ['?X', s], negated: false}],
          head: {pred, args: ['?X', o], negated}
        })
      } else if (pred === 'is_a' && !negated && !NON_UNIVERSAL_QUANTS.has(quant)) {
        rules.push({
          id: `r.${pid}.${++ruleSeq}hp`,
          kind: 'universal',
          quantifier: quant,
          origin: 'said',
          source: p.source || 'session',
          turn: p.turn ?? 0,
          body: [{pred: 'is_a', args: ['?X', s], negated: false}],
          head: {pred: 'has_prop', args: ['?X', o], negated: false}
        })
        rules.push({
          id: `r.${pid}.${++ruleSeq}hpp`,
          kind: 'universal',
          quantifier: quant,
          origin: 'said',
          source: p.source || 'session',
          turn: p.turn ?? 0,
          body: [{pred: 'has_prop', args: ['?X', s], negated: false}],
          head: {pred: 'has_prop', args: ['?X', o], negated: false}
        })
      }
      // Also emit class fact for direct schema queries ("Is a frib a stell?")
      facts.push({
        id: pid,
        pred,
        args: [s, o],
        displayArgs: [displayLabels[s] || s, displayLabels[o] || o],
        negated,
        kind: isDisjoint ? 'universal_neg' : 'class_fact',
        origin: 'said',
        quantifier: quant,
        turn: p.turn ?? 0,
        source: p.source || 'session'
      })
      continue
    }

    // 5. Ground fact / graph edge ("Zorla is a frib", "Kessel is connected to Dorsk", "A is connected to B with weight 9")
    facts.push({
      id: pid,
      pred,
      args: [s, o],
      displayArgs: [displayLabels[s] || s, displayLabels[o] || o],
      negated,
      kind: pred === 'connected_to' ? 'edge' : 'fact',
      origin: 'said',
      quantifier: quant,
      ...(Number.isFinite(p.edgeWeight) ? {weight: p.edgeWeight} : {}),
      ...(p.prop === 'directed' || p.prop === 'one_way' ? {meta: {directed: true}} : {}),
      turn: p.turn ?? 0,
      source: p.source || 'session'
    })
    // Bridge copular `is_a` / `has_prop` on ground adjectives/nouns so `has_prop(?X, s)` rules fire smoothly
    if (pred === 'is_a' && !negated && !NON_UNIVERSAL_QUANTS.has(quant)) {
      // already `is_a(s, o)`
    }
  }

  for (let i = 0; i < (kbFacts ?? []).length; i++) {
    const kf = kbFacts[i]
    if (!kf?.rel && !kf?.pred) continue
    const pred = normAtomId(kf.pred || kf.rel)
    const s = normAtomId(kf.args?.[0] ?? kf.subject)
    const o = normAtomId(kf.args?.[1] ?? kf.object)
    if (!pred || !s || !o) continue
    recordDisp(s, kf.displayArgs?.[0] || kf.rawSubject || s)
    recordDisp(o, kf.displayArgs?.[1] || kf.rawObject || o)
    const negated = kf.negated !== undefined ? Boolean(kf.negated) : Number(kf.polarity ?? 1) < 0
    const kbId = String(kf.id || `kb.${i + 1}`)
    validBaseIds.add(kbId)
    facts.push({
      id: kbId,
      pred,
      args: [s, o],
      displayArgs: [displayLabels[s] || s, displayLabels[o] || o],
      negated,
      kind: negated && pred === 'is_a' ? 'universal_neg' : 'kb',
      origin: 'kb',
      quantifier: normAtomId(kf.isDefault ? 'most' : (kf.quantifier || kf.weightLabel || 'all')),
      source: kf.source || kf.origin || 'knowledge'
    })
  }

  return {
    facts,
    rules,
    declaredEntities: (declaredEntities ?? []).map(normAtomId).filter(Boolean),
    validBaseIds,
    options: {closedWorld: Boolean(closedWorld), displayLabels, validBaseIds: [...validBaseIds]}
  }
}
