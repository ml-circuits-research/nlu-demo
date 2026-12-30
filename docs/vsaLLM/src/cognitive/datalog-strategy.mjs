// Compact Zero-Dependency Browser-Safe Datalog Strategy (`src/cognitive/datalog-strategy.mjs`).
// Pure typed-atom `Deduction` strategy: zero raw tokens, zero `partProjection`, zero `kb` handle.
import {
  isVar, normAtomId as normId, atomKey, NON_UNIVERSAL_QUANTS as NON_UNIVERSAL,
  assertPureDeductionInput, formatProofStepText as formatStepText,
  collectProofChain, mergeProofChains, makeDeductionConclusion as makeConc, resolveComparativeExtremum
} from './deduction-strategy.mjs'

const INHERITABLE_PREDS = new Set(['is_a', 'has_prop', 'capable_of', 'has_part', 'made_of', 'used_for'])
const KB_NEED_PREDS = new Set(['antonym_of', 'has_part', 'capable_of', 'used_for', 'made_of'])

function shortestGraphPath(adj, extraAdj, src, dst, blocked, nodes, weighted) {
  if (src === dst && nodes.has(src)) return {nodes: [src], edges: [], cost: 0, hops: 0}
  const dist = new Map([[src, 0]])
  const pq = [{node: src, nodes: [src], edges: [], cost: 0}]
  while (pq.length) {
    if (weighted) pq.sort((a, b) => a.cost - b.cost || a.edges.length - b.edges.length)
    const cur = pq.shift()
    if (cur.cost > (dist.get(cur.node) ?? Infinity)) continue
    if (cur.node === dst && cur.edges.length > 0) return {...cur, hops: cur.edges.length}
    const arcs = [...(adj.get(cur.node) ?? []), ...(extraAdj ? extraAdj.get(cur.node) ?? [] : [])]
    for (const {to, edge, weight} of arcs) {
      if (blocked.has(`${cur.node}|${to}`)) continue
      const nextCost = Math.round((cur.cost + (weighted ? weight : 1)) * 1e6) / 1e6
      if (nextCost < (dist.get(to) ?? Infinity)) {
        dist.set(to, nextCost)
        pq.push({node: to, nodes: [...cur.nodes, to], edges: [...cur.edges, edge], cost: nextCost})
      }
    }
  }
  return null
}

function solveGraphConnectivity({factList, declaredEntities, query, dispOf, closedWorld = false}) {
  const [src = '', dst = ''] = (query.args ?? []).map(normId)
  const [dispSrc, dispDst] = [query.displayArgs?.[0] || dispOf(src), query.displayArgs?.[1] || dispOf(dst)]
  const objMode = query.qualifiers?.objective || ''
  const explicitDirect = Boolean(query.qualifiers?.direct) || objMode === 'direct_edge'
  const explicitPath = Boolean(query.qualifiers?.path) || objMode === 'reachable_path'
  const explicitSteps = Boolean(query.qualifiers?.explicitStepsUnit)

  const nodes = new Set((declaredEntities ?? []).map(normId).filter(Boolean))
  const adj = new Map()
  const uncertainAdj = new Map()
  const blocked = new Set()
  const connFacts = factList.filter(f => f.pred === 'connected_to' && f.args.length >= 2)
  const addArc = (m, u, v, edge) => {
    if (!m.has(u)) m.set(u, [])
    m.get(u).push({to: v, edge, weight: Number.isFinite(edge.weight) ? edge.weight : 1})
  }

  for (const f of connFacts) {
    const [u, v] = f.args
    if (!u || !v) continue
    nodes.add(u); nodes.add(v)
    const dir = Boolean(f.meta?.directed)
    if (f.negated) {
      blocked.add(`${u}|${v}`); if (!dir) blocked.add(`${v}|${u}`)
      continue
    }
    const target = NON_UNIVERSAL.has(f.quantifier) ? uncertainAdj : adj
    addArc(target, u, v, f); if (!dir) addArc(target, v, u, f)
  }

  const stepsOf = edges => edges.map(e => ({...e, text: formatStepText(e, dispOf)}))
  const graphNo = (id, pred, ev, ruleId, extra = {}) => ({
    unknown: false, doubts: [],
    conclusions: [makeConc(id, pred, [src, dst], [dispSrc, dispDst], 'false', 'no', {premiseIds: ev.map(e => e.id), ruleId, proofSteps: stepsOf(ev), ...extra})]
  })

  if (objMode === 'neighbor_degree' || query.pred === 'neighbor_count') {
    if (!src || !nodes.has(src)) return {conclusions: [], doubts: [], unknown: true}
    const neigh = new Map()
    for (const {to, edge} of adj.get(src) ?? []) {
      if (to !== src && !blocked.has(`${src}|${to}`) && !neigh.has(to)) neigh.set(to, edge)
    }
    const used = [...neigh.values()]
    return {
      unknown: false, doubts: [],
      conclusions: [makeConc('dc.deg.1', 'neighbor_count', [src], [dispSrc], 'true', 'value', {
        value: neigh.size, values: [String(neigh.size)], neighbors: [...neigh.keys()].map(dispOf),
        premiseIds: used.map(e => e.id), ruleId: 'schema.neighbor_count', proofSteps: stepsOf(used)
      })]
    }
  }

  if (!src || !dst) return {conclusions: [], doubts: [], unknown: true}
  const bothInGraph = nodes.has(src) && nodes.has(dst)
  const directArc = (adj.get(src) ?? []).find(x => x.to === dst && !blocked.has(`${src}|${dst}`)) || null
  const hopRes = shortestGraphPath(adj, null, src, dst, blocked, nodes, false)
  const weightRes = shortestGraphPath(adj, null, src, dst, blocked, nodes, true)
  const hasAnyWeights = connFacts.some(f => !f.negated && Number.isFinite(f.weight))

  if (['min_hops', 'min_weight', 'shortest_path'].includes(objMode) || query.pred === 'min_hops' || query.pred === 'min_weight') {
    const asksWeight = objMode === 'min_weight' || query.pred === 'min_weight'
    if (asksWeight && !hasAnyWeights) {
      return {conclusions: [], unknown: true, doubts: [{id: 'dd.missing_weights.1', kind: 'missing_edge_weights', pred: 'min_weight', args: [src, dst], displayArgs: [dispSrc, dispDst], reason: `Edge weights are not specified between ${dispSrc} and ${dispDst}.`}]}
    }
    const useWeight = asksWeight || (objMode === 'shortest_path' && hasAnyWeights)
    const chosen = useWeight ? weightRes : hopRes
    if (chosen) {
      const numVal = useWeight ? chosen.cost : chosen.hops
      const dispPath = chosen.nodes.map(dispOf)
      const valStr = !useWeight && explicitSteps ? `${numVal} ${numVal === 1 ? 'step' : 'steps'}` : String(numVal)
      return {
        unknown: false, doubts: [],
        conclusions: [makeConc('dc.dist.1', useWeight ? 'min_weight' : 'min_hops', [src, dst], [dispSrc, dispDst], 'true', 'value', {
          value: numVal, values: [valStr], hopCount: hopRes?.hops ?? chosen.edges.length, weightCost: weightRes?.cost ?? numVal,
          path: dispPath, minHopPath: hopRes ? hopRes.nodes.map(dispOf) : dispPath, minWeightPath: weightRes ? weightRes.nodes.map(dispOf) : dispPath,
          premiseIds: chosen.edges.map(e => e.id), ruleId: useWeight ? 'schema.min_weight_dijkstra' : 'schema.min_hops_bfs', proofSteps: stepsOf(chosen.edges)
        })]
      }
    }
    const incEdges = connFacts.filter(f => f.args.includes(src) || f.args.includes(dst)).slice(0, 4)
    return bothInGraph
      ? graphNo('dc.dist.no', 'reachable', incEdges, 'schema.graph_disconnected', {asksDistance: true})
      : {conclusions: [], doubts: [], unknown: true}
  }

  const negDirect = connFacts.find(f => f.negated && ((f.args[0] === src && f.args[1] === dst) || (f.args[0] === dst && f.args[1] === src)))
  if (explicitDirect) {
    if (directArc) {
      const isOrig = directArc.edge.args[0] === src
      return {
        unknown: false, doubts: [],
        conclusions: [makeConc('dc.dir.yes', 'connected_to', [src, dst], [dispSrc, dispDst], 'true', 'yes', {
          status: isOrig ? 'said' : 'derived', hopCount: 1, path: [dispSrc, dispDst],
          premiseIds: [directArc.edge.id], ruleId: isOrig ? null : 'schema.connected_symmetric', proofSteps: stepsOf([directArc.edge])
        })]
      }
    }
    if (negDirect || (closedWorld && bothInGraph)) {
      const ev = negDirect ? [negDirect] : (hopRes?.edges ?? connFacts.filter(f => f.args.includes(src) || f.args.includes(dst)).slice(0, 4))
      return graphNo('dc.dir.no', 'connected_to', ev, negDirect ? null : 'schema.connected_non_transitive', {graphMode: 'direct_edge', status: negDirect ? 'said' : 'derived'})
    }
    return {conclusions: [], doubts: [], unknown: true}
  }

  if (directArc) {
    const isOrig = directArc.edge.args[0] === src
    const predOut = explicitPath || query.pred === 'reachable' ? 'reachable' : 'connected_to'
    return {
      unknown: false, doubts: [],
      conclusions: [makeConc('dc.conn.direct', predOut, [src, dst], [dispSrc, dispDst], 'true', 'yes', {
        status: isOrig ? 'said' : 'derived', hopCount: 1, weightCost: weightRes?.cost ?? directArc.weight,
        path: [dispSrc, dispDst], minHopPath: [dispSrc, dispDst], minWeightPath: weightRes ? weightRes.nodes.map(dispOf) : [dispSrc, dispDst],
        premiseIds: [directArc.edge.id], ruleId: isOrig ? null : 'schema.connected_symmetric', proofSteps: stepsOf([directArc.edge])
      })]
    }
  }

  if (hopRes && hopRes.hops >= 2) {
    const dispPath = hopRes.nodes.map(dispOf)
    const dispVia = dispPath.slice(1, -1)
    const [pIds, steps] = [hopRes.edges.map(e => e.id), stepsOf(hopRes.edges)]
    if (explicitPath || query.pred === 'reachable') {
      return {
        unknown: false, doubts: [],
        conclusions: [makeConc('dc.reach.yes', 'reachable', [src, dst], [dispSrc, dispDst], 'true', 'yes', {
          graphMode: 'reachable_path', hopCount: hopRes.hops, weightCost: weightRes?.cost ?? hopRes.hops,
          path: dispPath, via: dispVia, premiseIds: pIds, ruleId: 'schema.reachable_transitive', proofSteps: steps
        })]
      }
    }
    const isDirectFalse = closedWorld || Boolean(negDirect) || blocked.has(`${src}|${dst}`)
    const dirTruth = isDirectFalse ? 'false' : 'unknown'
    const twoReply = `Not directly; through ${dispVia.join(' → ')}, yes.`
    const cReach = makeConc('dc.two.reach', 'reachable', [src, dst], [dispSrc, dispDst], 'true', 'yes', {
      twoReadings: true, directTruth: dirTruth, reachableTruth: 'true', hopCount: hopRes.hops, weightCost: weightRes?.cost ?? hopRes.hops,
      path: dispPath, via: dispVia, renderedReply: twoReply, premiseIds: pIds, ruleId: 'schema.reachable_transitive', proofSteps: steps
    })
    const cDirect = makeConc('dc.two.direct', 'connected_to', [src, dst], [dispSrc, dispDst], dirTruth, isDirectFalse ? 'no' : 'unknown', {
      twoReadings: true, directTruth: dirTruth, reachableTruth: 'true', renderedReply: twoReply,
      graphMode: 'direct_edge', premiseIds: pIds, ruleId: 'schema.connected_non_transitive', proofSteps: steps
    })
    return {
      unknown: false, conclusions: [cReach, cDirect],
      doubts: [{
        id: 'dd.two_readings.1', kind: 'two_readings', pred: 'connected_to', args: [src, dst], displayArgs: [dispSrc, dispDst],
        directTruth: dirTruth, reachableTruth: 'true', via: dispVia, path: dispPath,
        directConclusionId: cDirect.id, reachableConclusionId: cReach.id,
        candidates: [isDirectFalse ? 'direct connection (no)' : 'direct connection (unknown)', `path through ${dispVia.join(' → ')} (yes)`], reply: twoReply
      }]
    }
  }

  const maybeHop = shortestGraphPath(adj, uncertainAdj, src, dst, blocked, nodes, false)
  if (maybeHop) {
    return {
      unknown: true, conclusions: [],
      doubts: [{id: 'dd.quant.conn', kind: 'non_universal_quantifier', pred: 'connected_to', args: [src, dst], displayArgs: [dispSrc, dispDst], premiseIds: maybeHop.edges.map(e => e.id), proofSteps: stepsOf(maybeHop.edges)}]
    }
  }

  if (!bothInGraph) return {conclusions: [], doubts: [], unknown: true}
  const ev = negDirect ? [negDirect] : connFacts.filter(f => f.args.includes(src) || f.args.includes(dst)).slice(0, 4)
  return graphNo('dc.conn.no', explicitPath || query.pred === 'reachable' ? 'reachable' : 'connected_to', ev, negDirect ? null : 'schema.graph_disconnected', {status: negDirect ? 'said' : 'derived'})
}

export const datalogStrategy = Object.freeze({
  name: 'datalog',
  deriveConclusions(input = {}) {
    assertPureDeductionInput(input)
    const maxIterations = Math.max(1, Number(input.options?.maxIterations ?? 24))
    const maxDerivedFacts = Math.max(16, Number(input.options?.maxDerivedFacts ?? 512))
    const closedWorld = Boolean(input.options?.closedWorld)
    const fulfilled = new Set((input.needs ?? []).map(n => (typeof n === 'string' ? n : `${n.pred}:${normId(n.term)}`)))
    const displayMap = new Map(Object.entries(input.options?.displayLabels ?? {}).map(([k, v]) => [normId(k), String(v)]))
    const dispOf = k => displayMap.get(normId(k)) || k

    const factMap = new Map()
    const byId = new Map()
    const nonUnivFacts = []
    let derivedSeq = 0

    for (let i = 0; i < (input.facts ?? []).length; i++) {
      const rf = input.facts[i]
      if (!rf?.pred) continue
      const pred = normId(rf.pred)
      const args = (rf.args ?? []).map(normId)
      const dArgs = Array.isArray(rf.displayArgs) ? rf.displayArgs.map(String) : args.map(String)
      args.forEach((a, idx) => { if (a && dArgs[idx] && !displayMap.has(a)) displayMap.set(a, dArgs[idx]) })
      const rec = {
        id: String(rf.id || `f${i + 1}`), pred, args, displayArgs: args.map(dispOf),
        negated: Boolean(rf.negated), kind: rf.kind || 'fact', origin: rf.origin || 'said',
        status: rf.origin === 'derived' ? 'derived' : rf.origin === 'kb' ? 'kb' : 'said',
        quantifier: normId(rf.quantifier || 'all'), weight: rf.weight,
        source: rf.source || (rf.origin === 'kb' ? 'knowledge' : 'session'),
        turn: rf.turn ?? 0, meta: rf.meta ?? null, depth: 0, premiseIds: [], ruleId: null
      }
      byId.set(rec.id, rec)
      if (NON_UNIVERSAL.has(rec.quantifier)) nonUnivFacts.push(rec)
      else if (!factMap.has(atomKey(pred, args, rec.negated))) factMap.set(atomKey(pred, args, rec.negated), rec)
    }

    const univRules = []
    const nonUnivRules = []
    for (let i = 0; i < (input.rules ?? []).length; i++) {
      const r = input.rules[i]
      if (!r?.head || !Array.isArray(r.body) || !r.body.length) continue
      const q = normId(r.quantifier || 'all')
      const normHead = {
        pred: normId(r.head.pred), args: (r.head.args ?? []).map(a => (isVar(a) ? a : normId(a))),
        negated: Boolean(r.head.negated), existentialClass: r.head.existentialClass ? normId(r.head.existentialClass) : ''
      }
      if (r.head.existentialClass && r.head.displayExistential && !displayMap.has(normHead.existentialClass)) {
        displayMap.set(normHead.existentialClass, String(r.head.displayExistential))
      }
      const normBody = r.body.map(b => ({pred: normId(b.pred), args: (b.args ?? []).map(a => (isVar(a) ? a : normId(a))), negated: Boolean(b.negated)}))
      const baseRule = {id: String(r.id || `r${i + 1}`), kind: r.kind || 'universal', head: normHead, body: normBody, origin: r.origin || 'said', source: r.source || 'session'}
      if (NON_UNIVERSAL.has(q) || r.kind === 'default') { nonUnivRules.push(baseRule); continue }
      univRules.push(baseRule)
      if ((r.kind === 'disjoint' || q === 'no') && normBody.length === 1 && !normBody[0].negated && normHead.negated && normHead.pred === 'is_a' && normBody[0].pred === 'is_a') {
        univRules.push({
          id: `${baseRule.id}:contrapositive`, kind: 'disjoint_contrapositive',
          head: {pred: 'is_a', args: [normBody[0].args[0], normBody[0].args[1]], negated: true, existentialClass: ''},
          body: [{pred: 'is_a', args: [normHead.args[0], normHead.args[1]], negated: false}],
          origin: baseRule.origin, source: baseRule.source
        })
      } else if (!normHead.negated && !normHead.existentialClass && normBody.length === 1 && !normBody[0].negated && isVar(normHead.args[0]) && normHead.args[0] === normBody[0].args[0]) {
        univRules.push({
          id: `${baseRule.id}:contrapositive`, kind: 'modus_tollens',
          head: {pred: normBody[0].pred, args: normBody[0].args, negated: true, existentialClass: ''},
          body: [{pred: normHead.pred, args: normHead.args, negated: true}],
          origin: baseRule.origin, source: baseRule.source
        })
      }
    }

    const addDerived = (pred, args, negated, parents, ruleId) => {
      if (derivedSeq >= maxDerivedFacts || args.some(a => !a || isVar(a))) return false
      const k = atomKey(pred, args, negated)
      if (factMap.has(k)) return false
      const rec = {
        id: `d${++derivedSeq}`, pred, args, displayArgs: args.map(dispOf),
        negated, kind: 'derived', origin: 'derived', status: 'derived', quantifier: 'all',
        ...(parents.length === 1 && Number.isFinite(parents[0].weight) ? {weight: parents[0].weight} : {}),
        source: parents.some(p => p.source === 'session') ? 'session' : (parents[0]?.source || 'solver'),
        depth: Math.max(0, ...parents.map(p => p.depth ?? 0)) + 1,
        premiseIds: [...new Set(parents.map(p => p.id))], ruleId
      }
      factMap.set(k, rec); byId.set(rec.id, rec); return true
    }

    let iterations = 0, capped = false
    while (iterations < maxIterations) {
      iterations++
      let changed = false
      const snapshot = [...factMap.values()]

      for (const f1 of snapshot) {
        if (f1.pred !== 'is_a' || f1.negated || f1.args.length !== 2) continue
        const [x, y] = f1.args
        for (const f2 of snapshot) {
          if (f2.args.length !== 2 || f2.pred === 'connected_to' || f2.pred === 'antonym_of') continue
          if (f2.args[0] === y && f2.args[1] !== x) {
            if (!f2.negated && INHERITABLE_PREDS.has(f2.pred) && addDerived(f2.pred, [x, f2.args[1]], false, [f1, f2], 'schema.isa_inheritance')) changed = true
            else if (f2.negated && f2.kind === 'universal_neg' && INHERITABLE_PREDS.has(f2.pred) && addDerived(f2.pred, [x, f2.args[1]], true, [f1, f2], 'schema.disjoint_inheritance')) changed = true
          } else if (f2.negated && f2.kind === 'universal_neg' && f2.pred === 'is_a' && f2.args[1] === y && f2.args[0] !== x) {
            if (addDerived('is_a', [x, f2.args[0]], true, [f1, f2], 'schema.disjoint_contrapositive')) changed = true
          }
        }
      }
      for (const f of snapshot) {
        if (!f.negated && f.args.length === 2 && (f.pred === 'antonym_of' || (f.pred === 'connected_to' && !f.meta?.directed))) {
          if (addDerived(f.pred, [f.args[1], f.args[0]], false, [f], `schema.${f.pred}_symmetric`)) changed = true
        }
      }
      for (const f1 of snapshot) {
        if (f1.pred !== 'more_than' || f1.negated || f1.args.length !== 3) continue
        const [ax, a, b] = f1.args
        if (a !== b && addDerived('more_than', [ax, b, a], true, [f1], 'schema.comparative_asymmetric')) changed = true
        for (const f2 of snapshot) {
          if (f2.pred === 'more_than' && !f2.negated && f2.args.length === 3 && f2.args[0] === ax && f2.args[1] === b && f2.args[2] !== a) {
            if (addDerived('more_than', [ax, a, f2.args[2]], false, [f1, f2], 'schema.comparative_transitive')) changed = true
          }
        }
      }

      for (const rule of univRules) {
        const matchBody = (idx, subst, matched) => {
          if (derivedSeq >= maxDerivedFacts) return
          if (idx === rule.body.length) {
            if (rule.head.existentialClass) {
              const xVal = isVar(rule.head.args[0]) ? subst.get(rule.head.args[0]) : rule.head.args[0]
              const cls = rule.head.existentialClass
              if (!xVal || !cls) return
              const sk = `sk_${rule.id}_${xVal}`
              if (!displayMap.has(sk)) displayMap.set(sk, dispOf(cls))
              if (addDerived('is_a', [sk, cls], false, matched, rule.id)) changed = true
              if (addDerived(rule.head.pred, [xVal, sk], rule.head.negated, matched, rule.id)) changed = true
              return
            }
            const hArgs = rule.head.args.map(a => (isVar(a) ? subst.get(a) : a))
            if (addDerived(rule.head.pred, hArgs, rule.head.negated, matched, rule.id)) changed = true
            return
          }
          const lit = rule.body[idx]
          for (const cand of snapshot) {
            if (cand.pred !== lit.pred || cand.negated !== lit.negated || cand.args.length !== lit.args.length) continue
            let ok = true
            const nextSubst = new Map(subst)
            for (let ai = 0; ai < lit.args.length; ai++) {
              const [pat, val] = [lit.args[ai], cand.args[ai]]
              if (isVar(pat)) {
                if (nextSubst.has(pat) && nextSubst.get(pat) !== val) { ok = false; break }
                nextSubst.set(pat, val)
              } else if (pat !== val) { ok = false; break }
            }
            if (ok) matchBody(idx + 1, nextSubst, [...matched, cand])
          }
        }
        matchBody(0, new Map(), [])
      }

      if (derivedSeq >= maxDerivedFacts) { capped = true; break }
      if (!changed) break
      if (iterations >= maxIterations) { capped = true; break }
    }

    const allFacts = [...factMap.values()]
    const trace = {strategy: 'datalog', iterations, derivedCount: derivedSeq, capped, derivedFacts: allFacts.filter(f => f.status === 'derived')}
    const q = input.query
    if (!q?.pred) return {conclusions: [], doubts: [], unknown: false, needs: [], trace}

    const qPred = normId(q.pred)
    if (['connected_to', 'reachable', 'neighbor_count', 'min_hops', 'min_weight'].includes(qPred)) {
      return {...solveGraphConnectivity({factList: [...allFacts, ...nonUnivFacts], declaredEntities: input.declaredEntities, query: {...q, pred: qPred}, dispOf, closedWorld}), needs: [], trace}
    }

    const qArgs = (q.args ?? []).map(a => (isVar(a) ? a : normId(a)))
    if (qPred === 'more_than' && qArgs.length === 3 && q.qualifiers?.extremum) {
      return resolveComparativeExtremum({ax: qArgs[0], wantHigh: q.qualifiers.extremum !== 'min', allFacts, factMap, byId, dispOf, trace})
    }
    const openIdx = Number.isInteger(q.openVarIndex) ? q.openVarIndex : qArgs.findIndex(isVar)

    if (openIdx >= 0) {
      const hits = allFacts.filter(f => !f.negated && f.pred === qPred && f.args.length === qArgs.length && qArgs.every((qa, idx) => idx === openIdx || qa === f.args[idx]))
      if (hits.length > 0) {
        const byVal = new Map()
        for (const h of hits) if (!byVal.has(h.args[openIdx])) byVal.set(h.args[openIdx], h)
        const distinctAtoms = [...byVal.values()]
        const distinctVals = distinctAtoms.map(h => h.displayArgs[openIdx] || dispOf(h.args[openIdx]))
        const primaryChain = collectProofChain(distinctAtoms[0], byId, dispOf)
        const doubts = distinctVals.length > 1 ? [{
          id: 'dd.multi_holder.1', kind: 'multi_holder', pred: qPred, args: qArgs, spanLabel: q.displayArgs?.[1 - openIdx] || dispOf(qArgs[1 - openIdx] || ''),
          candidates: distinctVals, holders: distinctAtoms.map(a => ({value: a.displayArgs[openIdx] || dispOf(a.args[openIdx]), source: a.source, id: a.id})),
          reply: `Multiple valid records found: ${distinctVals.join('; ')}.`
        }] : []
        return {
          unknown: false, needs: [], doubts, trace,
          conclusions: [makeConc('dc.open.1', qPred, distinctAtoms[0].args, distinctAtoms[0].displayArgs, 'true', 'value', {
            status: distinctAtoms[0].status, value: distinctVals[0], values: distinctVals, multiHolder: distinctVals.length > 1,
            premiseIds: [...new Set(distinctAtoms.flatMap(a => collectProofChain(a, byId, dispOf).basePremiseIds))],
            ruleId: distinctAtoms[0].ruleId ?? null, ruleIds: primaryChain.ruleIds,
            proofSteps: distinctAtoms.flatMap(a => collectProofChain(a, byId, dispOf).proofSteps),
            scope: distinctAtoms.some(a => a.origin === 'said') ? 'told' : 'public', sources: [...new Set(distinctAtoms.map(a => a.source))]
          })]
        }
      }
    } else {
      const [posHit, negHit] = [factMap.get(atomKey(qPred, qArgs, false)), factMap.get(atomKey(qPred, qArgs, true))]
      const dispQArgs = qArgs.map((a, i) => q.displayArgs?.[i] || dispOf(a))
      if (posHit && negHit) {
        const [cPos, cNeg] = [collectProofChain(posHit, byId, dispOf), collectProofChain(negHit, byId, dispOf)]
        return {
          unknown: false, needs: [], trace, doubts: [{id: 'dd.contradiction.1', kind: 'contradiction', pred: qPred, args: qArgs, candidates: ['true', 'false']}],
          conclusions: [makeConc('dc.contra.1', qPred, qArgs, dispQArgs, 'contradiction', 'contradiction', {
            premiseIds: [...new Set([...cPos.basePremiseIds, ...cNeg.basePremiseIds])], ruleId: posHit.ruleId || negHit.ruleId || 'schema.contradiction',
            proofSteps: [...cPos.proofSteps, ...cNeg.proofSteps], sources: [...new Set([posHit.source, negHit.source])]
          })]
        }
      }
      let exChain = null
      if (!posHit && !negHit && qArgs.length === 2) {
        const witness = allFacts.find(f => !f.negated && f.pred === qPred && f.args.length === 2 && f.args[0] === qArgs[0] && factMap.has(atomKey('is_a', [f.args[1], qArgs[1]], false)))
        if (witness) exChain = {status: witness.status, chain: mergeProofChains([collectProofChain(witness, byId, dispOf), collectProofChain(factMap.get(atomKey('is_a', [witness.args[1], qArgs[1]], false)), byId, dispOf)])}
      }
      const decided = q.negated ? (negHit ? {hit: negHit, truth: 'true'} : posHit ? {hit: posHit, truth: 'false'} : exChain ? {ex: exChain, truth: 'false'} : null) : (posHit ? {hit: posHit, truth: 'true'} : negHit ? {hit: negHit, truth: 'false'} : exChain ? {ex: exChain, truth: 'true'} : null)
      if (decided) {
        const chain = decided.ex ? decided.ex.chain : collectProofChain(decided.hit, byId, dispOf)
        const stStatus = decided.ex ? decided.ex.status : decided.hit.status
        return {
          unknown: false, needs: [], doubts: [], trace,
          conclusions: [makeConc('dc.polar.1', qPred, qArgs, dispQArgs, decided.truth, decided.truth === 'true' ? 'yes' : 'no', {
            status: stStatus, premiseIds: chain.basePremiseIds, allPremiseIds: chain.allPremiseIds,
            ruleId: decided.hit?.ruleId ?? (chain.ruleIds.at(-1) || null), ruleIds: chain.ruleIds, proofSteps: chain.proofSteps,
            scope: chain.proofSteps.some(s => s.origin === 'said') ? 'told' : 'public', sources: [...new Set(chain.proofSteps.map(s => byId.get(s.id)?.source || 'session'))]
          })]
        }
      }
    }
    const partialAtom = nonUnivFacts.find(f => f.pred === qPred && f.args.every((a, idx) => idx === openIdx || a === qArgs[idx]))
    const partialRule = !partialAtom && nonUnivRules.find(r => r.head.pred === qPred && (openIdx >= 0 || r.head.args[1] === qArgs[1]) && r.body.every(b => !qArgs[0] || isVar(qArgs[0]) || factMap.has(atomKey(b.pred, b.args.map(a => (isVar(a) ? qArgs[0] : a)), b.negated))))
    if (partialAtom || partialRule) {
      return {unknown: true, needs: [], trace, conclusions: [], doubts: [{id: 'dd.quant.1', kind: 'non_universal_quantifier', pred: qPred, args: qArgs, premiseIds: partialAtom ? [partialAtom.id] : [], ruleId: partialRule ? partialRule.id : null}]}
    }
    if (closedWorld && openIdx < 0) {
      const truth = q.negated ? 'true' : 'false'
      return {unknown: false, needs: [], doubts: [], trace, conclusions: [makeConc('dc.cwa.1', qPred, qArgs, qArgs.map((a, i) => q.displayArgs?.[i] || dispOf(a)), truth, truth === 'true' ? 'yes' : 'no', {ruleId: 'schema.closed_world_negation', sources: ['closed_world']})]}
    }
    const needs = []
    const wantPreds = qPred === 'is_a' ? ['is_a'] : ['is_a', ...(KB_NEED_PREDS.has(qPred) ? [qPred] : [])]
    const candidateTerms = new Set(qArgs.filter(a => a && !isVar(a)))
    for (const f of allFacts) if (f.pred === 'is_a' && !f.negated && f.args[0] === qArgs[0] && f.args[1]) candidateTerms.add(f.args[1])
    for (const wp of wantPreds) for (const t of candidateTerms) if (!fulfilled.has(`${wp}:${t}`)) needs.push({pred: wp, term: t})
    return {conclusions: [], doubts: [], unknown: true, needs, trace}
  }
})
