// Canonical Demand-Ordered Program Graph Decomposer, Replay Equivalence Verifier &
// Multi-Wire Draft-Check-Repair Trajectory Generator (`src/jsminibrain/decompose.mjs`) — jsMiniBrain.md §1, §3, §4, §7.
// Browser-safe ES module (zero `node:` imports, zero open-class word lists).
//
// 1. `decomposeProgramGraphToCalls(prog, {reading, visibleExamples, includeCheckAndSubmit})`:
//    Deterministically decomposes ANY verified `ProgramGraph` (or parsed SOPLang `js-ir` `.sop` circuit!)
//    into a phase-consistent sequence of typed `jsMiniBrain` tool calls:
//      - Step 1: `tool.js-fn-def(fnkind.entry, entryReturnType)`
//      - Steps 2..K+1: `tool.js-param-add(fn.1, paramType_i, @spec.in*)` for all entry parameters
//      - Demand-ordered body construction: emits `fn.1` expressions in topological order, defining any
//        helper/closure `@fn.M` (`fn-def(helper)` -> `param-add` -> helper body -> helper `op.return`)
//        right after its captured `fn.1` dependencies and right before its first consumer node!
//      - Final verification & export: `tool.js-run-checks(fn.1)` -> `tool.js-submit(fn.1)`.
// 2. `verifyDecompositionReplay(prog, allTests, {reading, visibleExamples})`:
//    Replays the canonical edit sequence step-by-step through `executeJsMiniBrainTool` from a blank
//    `sessionState` and verifies 100.00% 3-way behavioral equivalence (`SOPLang wires <-> readable JS <-> instrumented JS`).
// 3. `generateDraftCheckRepairTrajectories` & `generateSingleMutationRepairCases`:
//    Produces verified 1-to-3-wire draft-check-repair trajectories (where an imperfect draft fails `tool.js-run-checks`
//    on a visible counterexample and repairs 1–3 wires before re-checking and submitting) and standalone
//    continuation repair episodes!

import {
  JS_CONST_DEFS,
  JS_CONST_BY_ID,
  parseProgramFromSop
} from './ir.mjs'
import {deepEqualValues, classifyRuntimeType} from './preview.mjs'
import {runProgramChecks} from './runner.mjs'
import {
  createEmptyJsSessionState,
  buildJsMiniBrainWorkingMemory,
  encodeTurnStateForDecision,
  executeJsMiniBrainTool,
  appendJsStepResultWires
} from './loop.mjs'

export function findConstPrimitiveHandle(val) {
  for (const c of JS_CONST_DEFS) {
    if (typeof val === 'number' && typeof c.value === 'number' && Object.is(val, c.value)) return c.id
    if (typeof val === 'boolean' && c.value === val) return c.id
    if (val === null && c.value === null) return c.id
    if (typeof val === 'string' && c.value === val) return c.id
    if (Array.isArray(val) && val.length === 0 && c.id === 'const.empty_list') return c.id
    if (
      val &&
      typeof val === 'object' &&
      !Array.isArray(val) &&
      Object.keys(val).length === 0 &&
      c.id === 'const.empty_rec'
    ) {
      return c.id
    }
  }
  return null
}

const RATIONAL_DENOMINATORS = Object.freeze([2, 4, 5, 8, 10, 16, 20, 25, 40, 50, 100, 125, 200, 250, 500, 1000, 10000])

// Construct an integer or exact decimal literal from closed structural primitives (`const.0/1/2/3/10/100/neg1/half`)
// when the request text itself did not write that literal in a `code.span`!
function emitConstructedNumberNodes(numVal, fnId, nextNodeIdFn, outCalls, memoByNum) {
  const prim = findConstPrimitiveHandle(numVal)
  if (prim) return prim
  if (memoByNum.has(numVal)) return memoByNum.get(numVal)

  if (typeof numVal === 'number' && Number.isFinite(numVal) && !Number.isInteger(numVal)) {
    for (const den of RATIONAL_DENOMINATORS) {
      const scaled = Math.round(numVal * den)
      if (Math.abs(scaled / den - numVal) <= 1e-9 && Math.abs(scaled) <= 1_000_000_000) {
        const numH = emitConstructedNumberNodes(scaled, fnId, nextNodeIdFn, outCalls, memoByNum)
        const denH = emitConstructedNumberNodes(den, fnId, nextNodeIdFn, outCalls, memoByNum)
        if (numH && denH) {
          const divId = nextNodeIdFn()
          outCalls.push({
            type: 'tool.js-node-add',
            args: {fn: fnId, op: 'op.arith_div', a: numH, b: denH, c: 'arg.none'}
          })
          memoByNum.set(numVal, divId)
          return divId
        }
      }
    }
    return null
  }

  if (Number.isInteger(numVal) && Math.abs(numVal) <= 1_000_000_000_000) {
    if (numVal < 0) {
      const posH = emitConstructedNumberNodes(-numVal, fnId, nextNodeIdFn, outCalls, memoByNum)
      if (!posH) return null
      const nid = nextNodeIdFn()
      outCalls.push({
        type: 'tool.js-node-add',
        args: {fn: fnId, op: 'op.arith_neg', a: posH, b: 'arg.none', c: 'arg.none'}
      })
      memoByNum.set(numVal, nid)
      return nid
    }
    if (numVal < 10) {
      // Compact decomposition using `const.3`, `const.2`, `const.1`
      if (numVal === 4) {
        const nid = nextNodeIdFn()
        outCalls.push({type: 'tool.js-node-add', args: {fn: fnId, op: 'op.arith_add', a: 'const.2', b: 'const.2', c: 'arg.none'}})
        memoByNum.set(numVal, nid)
        return nid
      }
      if (numVal === 5) {
        const nid = nextNodeIdFn()
        outCalls.push({type: 'tool.js-node-add', args: {fn: fnId, op: 'op.arith_add', a: 'const.3', b: 'const.2', c: 'arg.none'}})
        memoByNum.set(numVal, nid)
        return nid
      }
      if (numVal === 6) {
        const nid = nextNodeIdFn()
        outCalls.push({type: 'tool.js-node-add', args: {fn: fnId, op: 'op.arith_mul', a: 'const.3', b: 'const.2', c: 'arg.none'}})
        memoByNum.set(numVal, nid)
        return nid
      }
      if (numVal === 9) {
        const nid = nextNodeIdFn()
        outCalls.push({type: 'tool.js-node-add', args: {fn: fnId, op: 'op.arith_mul', a: 'const.3', b: 'const.3', c: 'arg.none'}})
        memoByNum.set(numVal, nid)
        return nid
      }
      const q = Math.floor(numVal / 2)
      const r = numVal % 2
      const qH = emitConstructedNumberNodes(q, fnId, nextNodeIdFn, outCalls, memoByNum)
      const mulId = nextNodeIdFn()
      outCalls.push({type: 'tool.js-node-add', args: {fn: fnId, op: 'op.arith_mul', a: qH, b: 'const.2', c: 'arg.none'}})
      if (r === 0) {
        memoByNum.set(numVal, mulId)
        return mulId
      }
      const addId = nextNodeIdFn()
      outCalls.push({type: 'tool.js-node-add', args: {fn: fnId, op: 'op.arith_add', a: mulId, b: 'const.1', c: 'arg.none'}})
      memoByNum.set(numVal, addId)
      return addId
    }
    if (numVal >= 100) {
      // Base-100 decomposition (`100 * q + r`) halves step count on multi-digit integers
      const q = Math.floor(numVal / 100)
      const r = numVal % 100
      const qH = emitConstructedNumberNodes(q, fnId, nextNodeIdFn, outCalls, memoByNum)
      const mulId = nextNodeIdFn()
      outCalls.push({type: 'tool.js-node-add', args: {fn: fnId, op: 'op.arith_mul', a: qH, b: 'const.100', c: 'arg.none'}})
      if (r === 0) {
        memoByNum.set(numVal, mulId)
        return mulId
      }
      const rH = emitConstructedNumberNodes(r, fnId, nextNodeIdFn, outCalls, memoByNum)
      const addId = nextNodeIdFn()
      outCalls.push({type: 'tool.js-node-add', args: {fn: fnId, op: 'op.arith_add', a: mulId, b: rH, c: 'arg.none'}})
      memoByNum.set(numVal, addId)
      return addId
    }
    const q = Math.floor(numVal / 10)
    const r = numVal % 10
    const qH = emitConstructedNumberNodes(q, fnId, nextNodeIdFn, outCalls, memoByNum)
    const mulId = nextNodeIdFn()
    outCalls.push({type: 'tool.js-node-add', args: {fn: fnId, op: 'op.arith_mul', a: qH, b: 'const.10', c: 'arg.none'}})
    if (r === 0) {
      memoByNum.set(numVal, mulId)
      return mulId
    }
    const rH = emitConstructedNumberNodes(r, fnId, nextNodeIdFn, outCalls, memoByNum)
    const addId = nextNodeIdFn()
    outCalls.push({type: 'tool.js-node-add', args: {fn: fnId, op: 'op.arith_add', a: mulId, b: rH, c: 'arg.none'}})
    memoByNum.set(numVal, addId)
    return addId
  }
  return null
}

function emitConstructedStringNodes(strVal, fnId, nextNodeIdFn, outCalls, memoByNum, memoByStr) {
  const prim = findConstPrimitiveHandle(strVal)
  if (prim) return prim
  if (memoByStr.has(strVal)) return memoByStr.get(strVal)
  const chars = [...String(strVal)]
  if (chars.length === 0) return 'const.empty_str'
  if (chars.length > 32) return null
  const charHandles = []
  for (const ch of chars) {
    const cPrim = findConstPrimitiveHandle(ch)
    if (cPrim) {
      charHandles.push(cPrim)
      continue
    }
    if (memoByStr.has(ch)) {
      charHandles.push(memoByStr.get(ch))
      continue
    }
    const cp = ch.codePointAt(0)
    const cpH = emitConstructedNumberNodes(cp, fnId, nextNodeIdFn, outCalls, memoByNum)
    if (!cpH) return null
    const chNode = nextNodeIdFn()
    outCalls.push({
      type: 'tool.js-node-add',
      args: {fn: fnId, op: 'op.from_char_code', a: cpH, b: 'arg.none', c: 'arg.none'}
    })
    memoByStr.set(ch, chNode)
    charHandles.push(chNode)
  }
  let acc = charHandles[0]
  for (let i = 1; i < charHandles.length; i++) {
    const catNode = nextNodeIdFn()
    outCalls.push({
      type: 'tool.js-node-add',
      args: {fn: fnId, op: 'op.combine_concat', a: acc, b: charHandles[i], c: 'arg.none'}
    })
    acc = catNode
  }
  memoByStr.set(strVal, acc)
  return acc
}

// Deterministically decompose a `ProgramGraph` (or `js-ir` `.sop` text) into phase-aligned `jsMiniBrain` calls!
export function decomposeProgramGraphToCalls(
  progOrSop,
  {
    reading = null,
    visibleExamples = null,
    includeCheckAndSubmit = true,
    hasVisibleExamples = true
  } = {}
) {
  const prog = typeof progOrSop === 'string' ? parseProgramFromSop(progOrSop) : progOrSop
  if (!prog.functions?.length) return {ok: false, reason: 'no_functions', calls: []}
  if ((prog.nodes ?? []).some(n => !n.deleted && n.isNative)) {
    return {ok: false, reason: 'contains_native_node', calls: []}
  }

  const activeEx =
    visibleExamples ??
    ((reading?.examples?.length ?? 0) > 0 ? reading.examples : [])
  const ex0 = activeEx?.[0] ?? null

  const calls = []
  const fnRemap = new Map()
  const paramRemap = new Map()
  const litRemap = new Map()
  const nodeRemap = new Map()

  let simFnSeq = 1
  let simVarSeq = 1
  let simLitSeq = 1
  let simNodeSeq = 1
  const nextNodeIdFn = () => `node.${simNodeSeq++}`

  const entryFn = prog.functions[0]
  const fnById = new Map(prog.functions.map(f => [f.id, f]))
  const activeNodes = (prog.nodes ?? []).filter(n => !n.deleted)
  const nodesByFn = new Map()
  for (const f of prog.functions) {
    nodesByFn.set(f.id, activeNodes.filter(n => n.fnId === f.id))
  }
  const entryNodeMap = new Map((nodesByFn.get(entryFn.id) ?? []).map(n => [n.id, n]))

  // Infer entry returnType & parameter types aligned with `summarizeProgramObligations` in `loop.mjs`
  const entryReturnType =
    entryFn.returnType && entryFn.returnType !== 'type.any'
      ? entryFn.returnType
      : ex0 && ex0.output !== undefined
        ? classifyRuntimeType(ex0.output)
        : reading?.specOut?.ptype || 'type.any'

  // 1. Step 1: ALWAYS define entry function `fn.1` first!
  const newEntryFnId = `fn.${simFnSeq++}`
  fnRemap.set(entryFn.id, newEntryFnId)
  calls.push({
    type: 'tool.js-fn-def',
    args: {
      kind: 'fnkind.entry',
      returnType: entryReturnType
    }
  })

  // 2. Steps 2..K+1: ALWAYS declare entry parameters of `fn.1` in index order!
  const entryParams = (prog.params ?? [])
    .filter(p => p.fnId === entryFn.id)
    .sort((a, b) => a.index - b.index)
  for (let idx = 0; idx < entryParams.length; idx++) {
    const p = entryParams[idx]
    const newVarId = `var.${simVarSeq++}`
    paramRemap.set(p.id, newVarId)
    const hintSpan = reading?.specInputs?.[idx]?.id ?? 'arg.none'
    const ptype =
      p.ptype && p.ptype !== 'type.any'
        ? p.ptype
        : ex0 && Array.isArray(ex0.inputs) && idx < ex0.inputs.length
          ? classifyRuntimeType(ex0.inputs[idx])
          : reading?.specInputs?.[idx]?.ptype || 'type.any'
    calls.push({
      type: 'tool.js-param-add',
      args: {
        fn: newEntryFnId,
        ptype,
        hint: hintSpan
      }
    })
  }

  // Index `code.span` literals available in `reading`
  const readingSpanByValue = []
  for (const sp of reading?.codeSpans ?? []) {
    if (sp.parsedOk) {
      readingSpanByValue.push({spanId: sp.spanId, value: sp.parsedValue})
    }
  }

  // Detect any mutually recursive helper pairs (rare; pre-declared only when a cycle between helpers exists)
  const helperGraph = new Map()
  for (const hFn of prog.functions.slice(1)) {
    const deps = new Set()
    for (const hn of nodesByFn.get(hFn.id) ?? []) {
      for (const sk of ['a', 'b', 'c']) {
        const r = hn.args[sk]
        if (r && r !== hFn.id && fnById.has(r) && r !== entryFn.id) deps.add(r)
      }
    }
    helperGraph.set(hFn.id, deps)
  }
  const helperReaches = (src, dst, seen = new Set()) => {
    if (src === dst) return true
    if (seen.has(src)) return false
    seen.add(src)
    for (const nxt of helperGraph.get(src) ?? []) {
      if (helperReaches(nxt, dst, seen)) return true
    }
    return false
  }
  const mutuallyRecursiveHelpers = new Set()
  for (const h1 of prog.functions.slice(1)) {
    for (const h2 of helperGraph.get(h1.id) ?? []) {
      if (helperReaches(h2, h1.id)) {
        mutuallyRecursiveHelpers.add(h1.id)
        mutuallyRecursiveHelpers.add(h2)
      }
    }
  }
  for (const mhId of mutuallyRecursiveHelpers) {
    const mh = fnById.get(mhId)
    const newId = `fn.${simFnSeq++}`
    fnRemap.set(mhId, newId)
    calls.push({
      type: 'tool.js-fn-def',
      args: {kind: 'fnkind.helper', returnType: mh.returnType || 'type.any'}
    })
    const hParams = (prog.params ?? []).filter(p => p.fnId === mhId).sort((a, b) => a.index - b.index)
    for (const p of hParams) {
      const nv = `var.${simVarSeq++}`
      paramRemap.set(p.id, nv)
      calls.push({
        type: 'tool.js-param-add',
        args: {fn: newId, ptype: p.ptype || 'type.any', hint: 'arg.none'}
      })
    }
  }

  const emittedHelperBodies = new Set()
  const emittingHelpersInProgress = new Set()
  const memoNumByFn = new Map()
  const memoStrByFn = new Map()
  const getMemoNum = fid => {
    if (!memoNumByFn.has(fid)) memoNumByFn.set(fid, new Map())
    return memoNumByFn.get(fid)
  }
  const getMemoStr = fid => {
    if (!memoStrByFn.has(fid)) memoStrByFn.set(fid, new Map())
    return memoStrByFn.get(fid)
  }

  function emitSingleNode(n, targetNewFnId) {
    if (nodeRemap.has(n.id)) return {ok: true, handle: nodeRemap.get(n.id)}

    // First ensure any in-function node dependencies or captured `entryFn` node dependencies are emitted!
    for (const sk of ['a', 'b', 'c']) {
      const depH = n.args[sk]
      if (!depH || depH === 'arg.none') continue
      if (entryNodeMap.has(depH) && !nodeRemap.has(depH)) {
        const er = emitSingleNode(entryNodeMap.get(depH), newEntryFnId)
        if (!er.ok) return er
      } else if (n.fnId !== entryFn.id) {
        const sameFnNode = (nodesByFn.get(n.fnId) ?? []).find(x => x.id === depH)
        if (sameFnNode && !nodeRemap.has(depH)) {
          const sr = emitSingleNode(sameFnNode, targetNewFnId)
          if (!sr.ok) return sr
        }
      }
      // If operand is an unemitted helper function, emit that helper function completely on demand right now!
      if (
        fnById.has(depH) &&
        depH !== entryFn.id &&
        !emittedHelperBodies.has(depH) &&
        !emittingHelpersInProgress.has(depH)
      ) {
        const hr = emitHelperFunctionComplete(depH)
        if (!hr.ok) return hr
      }
    }

    const resolveOperand = rawH => {
      if (!rawH || rawH === 'arg.none') return {ok: true, handle: 'arg.none'}
      if (JS_CONST_BY_ID.has(rawH)) return {ok: true, handle: rawH}
      if (fnRemap.has(rawH)) return {ok: true, handle: fnRemap.get(rawH)}
      if (paramRemap.has(rawH)) return {ok: true, handle: paramRemap.get(rawH)}
      if (nodeRemap.has(rawH)) return {ok: true, handle: nodeRemap.get(rawH)}
      if (litRemap.has(rawH)) return {ok: true, handle: litRemap.get(rawH)}

      const litObj = prog.literals?.[rawH]
      if (litObj) {
        const prim = findConstPrimitiveHandle(litObj.value)
        if (prim) return {ok: true, handle: prim}

        if (reading?.codeSpans?.some(s => s.spanId === rawH && s.parsedOk)) {
          const newLitId = `lit.${simLitSeq++}`
          calls.push({
            type: 'tool.js-literal-add',
            args: {source: rawH, ptype: litObj.ptype || 'type.any'}
          })
          litRemap.set(rawH, newLitId)
          return {ok: true, handle: newLitId}
        }
        const matchedSpan = readingSpanByValue.find(s => deepEqualValues(s.value, litObj.value))
        if (matchedSpan) {
          const newLitId = `lit.${simLitSeq++}`
          calls.push({
            type: 'tool.js-literal-add',
            args: {source: matchedSpan.spanId, ptype: litObj.ptype || 'type.any'}
          })
          litRemap.set(rawH, newLitId)
          return {ok: true, handle: newLitId}
        }

        if (typeof litObj.value === 'number' && Number.isFinite(litObj.value)) {
          const builtNum = emitConstructedNumberNodes(
            litObj.value,
            targetNewFnId,
            nextNodeIdFn,
            calls,
            getMemoNum(targetNewFnId)
          )
          if (builtNum) return {ok: true, handle: builtNum}
        }
        if (typeof litObj.value === 'string') {
          const builtStr = emitConstructedStringNodes(
            litObj.value,
            targetNewFnId,
            nextNodeIdFn,
            calls,
            getMemoNum(targetNewFnId),
            getMemoStr(targetNewFnId)
          )
          if (builtStr) return {ok: true, handle: builtStr}
        }
        return {ok: false, reason: `unconstructible_literal:${rawH}=${JSON.stringify(litObj.value)}`}
      }

      return {ok: false, reason: `unresolved_operand:${rawH}`}
    }

    const ra = resolveOperand(n.args.a)
    if (!ra.ok) return ra
    const rb = resolveOperand(n.args.b)
    if (!rb.ok) return rb
    const rc = resolveOperand(n.args.c)
    if (!rc.ok) return rc

    const newNodeId = nextNodeIdFn()
    nodeRemap.set(n.id, newNodeId)
    calls.push({
      type: 'tool.js-node-add',
      args: {
        fn: targetNewFnId,
        op: n.op,
        a: ra.handle,
        b: rb.handle,
        c: rc.handle
      }
    })
    return {ok: true, handle: newNodeId}
  }

  function emitHelperFunctionComplete(hFnId) {
    if (emittedHelperBodies.has(hFnId)) return {ok: true}
    emittingHelpersInProgress.add(hFnId)

    // Pre-emit any `entryFn` nodes captured by `hFnId` so they are in scope before `hFnId` begins!
    for (const hn of nodesByFn.get(hFnId) ?? []) {
      for (const sk of ['a', 'b', 'c']) {
        const r = hn.args[sk]
        if (r && entryNodeMap.has(r) && !nodeRemap.has(r)) {
          const er = emitSingleNode(entryNodeMap.get(r), newEntryFnId)
          if (!er.ok) return er
        }
      }
    }

    const hFn = fnById.get(hFnId)
    let newHelperId = fnRemap.get(hFnId)
    if (!newHelperId) {
      newHelperId = `fn.${simFnSeq++}`
      fnRemap.set(hFnId, newHelperId)
      calls.push({
        type: 'tool.js-fn-def',
        args: {
          kind: 'fnkind.helper',
          returnType: hFn.returnType || 'type.any'
        }
      })
      const hParams = (prog.params ?? []).filter(p => p.fnId === hFnId).sort((a, b) => a.index - b.index)
      for (const p of hParams) {
        const nv = `var.${simVarSeq++}`
        paramRemap.set(p.id, nv)
        calls.push({
          type: 'tool.js-param-add',
          args: {
            fn: newHelperId,
            ptype: p.ptype || 'type.any',
            hint: 'arg.none'
          }
        })
      }
    }

    for (const hn of nodesByFn.get(hFnId) ?? []) {
      const r = emitSingleNode(hn, newHelperId)
      if (!r.ok) return r
    }

    emittingHelpersInProgress.delete(hFnId)
    emittedHelperBodies.add(hFnId)
    return {ok: true}
  }

  // 3. Emit entry function `fn.1` body nodes (which demand-emits any referenced helpers!)
  for (const en of nodesByFn.get(entryFn.id) ?? []) {
    const r = emitSingleNode(en, newEntryFnId)
    if (!r.ok) return {ok: false, reason: r.reason, calls: []}
  }

  // Emit any remaining pre-declared mutually recursive helper bodies
  for (const mhId of mutuallyRecursiveHelpers) {
    if (!emittedHelperBodies.has(mhId)) {
      const r = emitHelperFunctionComplete(mhId)
      if (!r.ok) return {ok: false, reason: r.reason, calls: []}
    }
  }

  if (includeCheckAndSubmit) {
    if (hasVisibleExamples) {
      calls.push({
        type: 'tool.js-run-checks',
        args: {fn: newEntryFnId}
      })
    }
    calls.push({
      type: 'tool.js-submit',
      args: {fn: newEntryFnId}
    })
  }

  return {
    ok: true,
    calls,
    nodeRemap,
    fnRemap
  }
}

// Replay decomposed tool calls step-by-step through `executeJsMiniBrainTool` and verify 100% 3-way equivalence!
export async function verifyDecompositionReplay(
  progOrSop,
  allTests = [],
  {
    reading = null,
    visibleExamples = null,
    config = null
  } = {}
) {
  const visEx = visibleExamples ?? allTests.slice(0, Math.min(2, allTests.length))
  const decomp = decomposeProgramGraphToCalls(progOrSop, {
    reading,
    visibleExamples: visEx,
    includeCheckAndSubmit: true,
    hasVisibleExamples: visEx.length > 0
  })
  if (!decomp.ok) {
    return {ok: false, stage: 'decompose', reason: decomp.reason}
  }

  let state = createEmptyJsSessionState()
  if (reading) {
    const {registerReadingLiterals} = await import('./ir.mjs')
    state = {
      ...state,
      program: registerReadingLiterals(state.program, reading),
      examples: visEx
    }
  } else {
    state = {...state, examples: visEx}
  }

  const wm = await buildJsMiniBrainWorkingMemory({sessionState: state, reading})
  const encoded = config ? encodeTurnStateForDecision(config, state, reading ?? {wires: [], words: [], pauses: []}, wm) : null

  for (let i = 0; i < decomp.calls.length; i++) {
    const call = decomp.calls[i]
    const knownIds = encoded
      ? new Set(encoded.enc.handles.filter(Boolean))
      : new Set([
          'arg.none',
          ...JS_CONST_DEFS.map(c => c.id),
          ...Object.keys(state.program.literals),
          ...state.program.functions.map(f => f.id),
          ...state.program.params.map(p => p.id),
          ...state.program.nodes.map(n => n.id)
        ])
    const res = await executeJsMiniBrainTool(call, {
      stepNumber: i + 1,
      sessionState: state,
      reading,
      workingMemory: {...wm, activeExamples: visEx},
      knownCircuitIds: knownIds
    })
    if (res.outcome.status === 'rejected') {
      return {
        ok: false,
        stage: 'tool_replay',
        stepNumber: i + 1,
        call,
        reason: res.outcome.reason
      }
    }
    state = res.nextSessionState
    if (encoded) appendJsStepResultWires(encoded, res.wires)
  }

  if (!state.submittedCode) {
    return {ok: false, stage: 'missing_submission', reason: 'no_submitted_code'}
  }

  // Verify 100.00% 3-way behavioral equivalence (`SOPLang wires <-> clean readable JS <-> instrumented JS`) on ALL tests!
  const fullCheck = runProgramChecks(state.program, allTests)
  if (fullCheck.status !== 'all_passed' || !fullCheck.previewNativeParity || !fullCheck.readableJsParity) {
    return {
      ok: false,
      stage: 'behavioral_verification',
      checkStatus: fullCheck.status,
      passedCount: fullCheck.passedCount,
      failedCount: fullCheck.failedCount,
      previewNativeParity: fullCheck.previewNativeParity,
      readableJsParity: fullCheck.readableJsParity,
      firstFailure: fullCheck.exampleResults.find(r => !r.passed || !r.parityOk) ?? null
    }
  }

  return {
    ok: true,
    decisionCount: decomp.calls.length + 1,
    calls: decomp.calls,
    replayedProgram: state.program,
    submittedCode: state.submittedCode,
    submittedSop: state.submittedSop,
    passedTests: fullCheck.passedCount,
    previewNativeParity: fullCheck.previewNativeParity,
    readableJsParity: fullCheck.readableJsParity
  }
}

const OP_MUTATION_PAIRS = Object.freeze([
  ['op.order_desc', 'op.order_asc'],
  ['op.order_asc', 'op.order_desc'],
  ['op.arith_add', 'op.arith_sub'],
  ['op.arith_sub', 'op.arith_add'],
  ['op.arith_mul', 'op.arith_add'],
  ['op.arith_idiv', 'op.arith_sub'],
  ['op.arith_mod', 'op.arith_idiv'],
  ['op.cmp_lt', 'op.cmp_gt'],
  ['op.cmp_lte', 'op.cmp_lt'],
  ['op.cmp_gt', 'op.cmp_lt'],
  ['op.cmp_gte', 'op.cmp_gt'],
  ['op.cmp_eq', 'op.cmp_neq'],
  ['op.cmp_neq', 'op.cmp_eq'],
  ['op.logic_and', 'op.logic_or'],
  ['op.logic_or', 'op.logic_and'],
  ['op.agg_max', 'op.agg_min'],
  ['op.agg_min', 'op.agg_max'],
  ['op.agg_sum', 'op.agg_product'],
  ['op.agg_every', 'op.agg_some'],
  ['op.agg_some', 'op.agg_every'],
  ['op.filter_keep', 'op.filter_reject'],
  ['op.filter_reject', 'op.filter_keep'],
  ['op.str_upper', 'op.str_lower'],
  ['op.str_lower', 'op.str_upper'],
  ['op.select_first', 'op.select_last'],
  ['op.select_last', 'op.select_first'],
  ['op.math_max2', 'op.math_min2'],
  ['op.math_min2', 'op.math_max2'],
  ['op.math_floor', 'op.math_ceil'],
  ['op.math_ceil', 'op.math_floor'],
  ['op.combine_intersect', 'op.combine_union'],
  ['op.combine_union', 'op.combine_intersect'],
  ['op.combine_append', 'op.combine_prepend']
])

const ARG_MUTATION_PAIRS = Object.freeze([
  ['const.1', 'const.2'],
  ['const.2', 'const.1'],
  ['const.2', 'const.3'],
  ['const.3', 'const.2'],
  ['const.0', 'const.1'],
  ['const.1', 'const.0'],
  ['const.true', 'const.false'],
  ['const.false', 'const.true']
])

const NON_COMMUTATIVE_BINARY_OPS = new Set([
  'op.arith_sub',
  'op.arith_div',
  'op.arith_idiv',
  'op.arith_mod',
  'op.arith_pow',
  'op.cmp_lt',
  'op.cmp_lte',
  'op.cmp_gt',
  'op.cmp_gte',
  'op.combine_diff',
  'op.str_starts_with',
  'op.str_ends_with'
])

// Generate verified 1-to-3-wire Draft -> Check (counterexample failure) -> Repair -> Check (pass) -> Submit trajectories!
export async function generateDraftCheckRepairTrajectories(
  progOrSop,
  visibleExamples,
  {
    reading = null,
    maxVariants = 3
  } = {}
) {
  if (!Array.isArray(visibleExamples) || visibleExamples.length === 0) return []
  const baseDecomp = decomposeProgramGraphToCalls(progOrSop, {
    reading,
    visibleExamples,
    includeCheckAndSubmit: false,
    hasVisibleExamples: true
  })
  if (!baseDecomp.ok) return []

  const constructionCalls = baseDecomp.calls
  const entryFnId = 'fn.1'
  const variants = []

  let nodeCounter = 0
  const nodeAddSites = []
  for (let idx = 0; idx < constructionCalls.length; idx++) {
    const c = constructionCalls[idx]
    if (c.type === 'tool.js-node-add') {
      nodeCounter++
      nodeAddSites.push({callIdx: idx, nodeId: `node.${nodeCounter}`, call: c})
    }
  }

  const opCandidates = []
  for (const site of nodeAddSites) {
    const origOp = site.call.args.op
    const pair = OP_MUTATION_PAIRS.find(([from]) => from === origOp)
    if (pair) opCandidates.push({site, origOp, spoiledOp: pair[1]})
  }

  const argCandidates = []
  for (const site of nodeAddSites) {
    if (site.call.args.op === 'op.return') continue
    for (const sk of ['a', 'b', 'c']) {
      const origArg = site.call.args[sk]
      const argPair = ARG_MUTATION_PAIRS.find(([from]) => from === origArg)
      if (argPair) {
        argCandidates.push({site, slotKey: sk, origArg, spoiledArg: argPair[1]})
      }
    }
  }

  // Collect balanced draft-check-repair variants across 1-wire (`replace-op`, `replace-arg`)
  // and 2-wire (`swap-args-2wire`, `compound-op-and-arg-2wire`) bug classes!
  const perClassCap = Math.max(1, Math.ceil(maxVariants / 3))

  // 1. Single-operator draft bug (`replace-op`)
  let opAdded = 0
  for (const cand of opCandidates) {
    if (variants.length >= maxVariants || opAdded >= perClassCap) break
    const spoiledCalls = constructionCalls.map((c, idx) =>
      idx === cand.site.callIdx ? {type: c.type, args: {...c.args, op: cand.spoiledOp}} : c
    )
    const repairCalls = [{type: 'tool.js-replace-op', args: {target: cand.site.nodeId, op: cand.origOp}}]
    const fullCalls = [
      ...spoiledCalls,
      {type: 'tool.js-run-checks', args: {fn: entryFnId}},
      ...repairCalls,
      {type: 'tool.js-run-checks', args: {fn: entryFnId}},
      {type: 'tool.js-submit', args: {fn: entryFnId}}
    ]
    const verified = await verifyRepairTrajectory(fullCalls, visibleExamples, reading)
    if (verified.ok) {
      opAdded++
      variants.push({
        mutationKind: 'replace-op',
        repairSteps: 1,
        targetNodeId: cand.site.nodeId,
        spoiledOp: cand.spoiledOp,
        repairedOp: cand.origOp,
        calls: fullCalls,
        failedObservedCount: verified.firstCheckFailed
      })
    }
  }

  // 2. Single-argument off-by-one / polarity draft bug (`replace-arg`)
  let argAdded = 0
  for (const cand of argCandidates) {
    if (variants.length >= maxVariants || argAdded >= perClassCap) break
    const spoiledCalls = constructionCalls.map((c, idx) =>
      idx === cand.site.callIdx ? {type: c.type, args: {...c.args, [cand.slotKey]: cand.spoiledArg}} : c
    )
    const repairCalls = [
      {
        type: 'tool.js-replace-arg',
        args: {target: cand.site.nodeId, slot: `slot.${cand.slotKey}`, value: cand.origArg}
      }
    ]
    const fullCalls = [
      ...spoiledCalls,
      {type: 'tool.js-run-checks', args: {fn: entryFnId}},
      ...repairCalls,
      {type: 'tool.js-run-checks', args: {fn: entryFnId}},
      {type: 'tool.js-submit', args: {fn: entryFnId}}
    ]
    const verified = await verifyRepairTrajectory(fullCalls, visibleExamples, reading)
    if (verified.ok) {
      argAdded++
      variants.push({
        mutationKind: 'replace-arg',
        repairSteps: 1,
        targetNodeId: cand.site.nodeId,
        slot: `slot.${cand.slotKey}`,
        spoiledArg: cand.spoiledArg,
        repairedArg: cand.origArg,
        calls: fullCalls,
        failedObservedCount: verified.firstCheckFailed
      })
    }
  }

  // 3. 2-wire non-commutative operand swap (`a <-> b` on `sub`, `idiv`, `mod`, `<`, `>`, `diff`)
  for (const site of nodeAddSites) {
    if (variants.length >= maxVariants) break
    const op = site.call.args.op
    const a = site.call.args.a
    const b = site.call.args.b
    if (!NON_COMMUTATIVE_BINARY_OPS.has(op) || !a || !b || a === 'arg.none' || b === 'arg.none' || a === b) {
      continue
    }
    const spoiledCalls = constructionCalls.map((c, idx) =>
      idx === site.callIdx ? {type: c.type, args: {...c.args, a: b, b: a}} : c
    )
    const repairCalls = [
      {type: 'tool.js-replace-arg', args: {target: site.nodeId, slot: 'slot.a', value: a}},
      {type: 'tool.js-replace-arg', args: {target: site.nodeId, slot: 'slot.b', value: b}}
    ]
    const fullCalls = [
      ...spoiledCalls,
      {type: 'tool.js-run-checks', args: {fn: entryFnId}},
      ...repairCalls,
      {type: 'tool.js-run-checks', args: {fn: entryFnId}},
      {type: 'tool.js-submit', args: {fn: entryFnId}}
    ]
    const verified = await verifyRepairTrajectory(fullCalls, visibleExamples, reading)
    if (verified.ok) {
      variants.push({
        mutationKind: 'swap-args-2wire',
        repairSteps: 2,
        targetNodeId: site.nodeId,
        calls: fullCalls,
        failedObservedCount: verified.firstCheckFailed
      })
    }
  }

  // 4. 2-wire compound draft bug (1 wrong operator + 1 wrong constant argument on distinct nodes)
  if (variants.length < maxVariants && opCandidates.length > 0 && argCandidates.length > 0) {
    const oc = opCandidates[0]
    const ac = argCandidates.find(x => x.site.callIdx !== oc.site.callIdx)
    if (ac) {
      const spoiledCalls = constructionCalls.map((c, idx) => {
        if (idx === oc.site.callIdx) return {type: c.type, args: {...c.args, op: oc.spoiledOp}}
        if (idx === ac.site.callIdx) return {type: c.type, args: {...c.args, [ac.slotKey]: ac.spoiledArg}}
        return c
      })
      const repairCalls = [
        {type: 'tool.js-replace-op', args: {target: oc.site.nodeId, op: oc.origOp}},
        {type: 'tool.js-replace-arg', args: {target: ac.site.nodeId, slot: `slot.${ac.slotKey}`, value: ac.origArg}}
      ]
      const fullCalls = [
        ...spoiledCalls,
        {type: 'tool.js-run-checks', args: {fn: entryFnId}},
        ...repairCalls,
        {type: 'tool.js-run-checks', args: {fn: entryFnId}},
        {type: 'tool.js-submit', args: {fn: entryFnId}}
      ]
      const verified = await verifyRepairTrajectory(fullCalls, visibleExamples, reading)
      if (verified.ok) {
        variants.push({
          mutationKind: 'compound-op-and-arg-2wire',
          repairSteps: 2,
          targetNodeId: `${oc.site.nodeId}+${ac.site.nodeId}`,
          calls: fullCalls,
          failedObservedCount: verified.firstCheckFailed
        })
      }
    }
  }

  return variants
}

// Single-mutation repair generator (used for held-out single-mutation repair suite & continuation episodes)
export async function generateSingleMutationRepairCases(
  progOrSop,
  visibleExamples,
  {
    reading = null,
    maxVariants = 2
  } = {}
) {
  const all = await generateDraftCheckRepairTrajectories(progOrSop, visibleExamples, {
    reading,
    maxVariants: maxVariants + 2
  })
  return all.filter(v => v.repairSteps === 1).slice(0, maxVariants)
}

async function verifyRepairTrajectory(calls, visibleExamples, reading) {
  let state = createEmptyJsSessionState()
  if (reading) {
    const {registerReadingLiterals} = await import('./ir.mjs')
    state = {
      ...state,
      program: registerReadingLiterals(state.program, reading),
      examples: visibleExamples
    }
  } else {
    state = {...state, examples: visibleExamples}
  }
  const wm = await buildJsMiniBrainWorkingMemory({sessionState: state, reading})
  let checkIdx = 0
  let firstCheckFailed = 0
  let secondCheckPassed = false

  for (let i = 0; i < calls.length; i++) {
    const call = calls[i]
    const knownIds = new Set([
      'arg.none',
      ...JS_CONST_DEFS.map(c => c.id),
      ...Object.keys(state.program.literals),
      ...state.program.functions.map(f => f.id),
      ...state.program.params.map(p => p.id),
      ...state.program.nodes.filter(n => !n.deleted).map(n => n.id)
    ])
    const res = await executeJsMiniBrainTool(call, {
      stepNumber: i + 1,
      sessionState: state,
      reading,
      workingMemory: {...wm, activeExamples: visibleExamples},
      knownCircuitIds: knownIds
    })
    if (res.outcome.status === 'rejected') return {ok: false}
    state = res.nextSessionState
    if (call.type === 'tool.js-run-checks') {
      checkIdx++
      if (checkIdx === 1) {
        if (res.outcome.checkStatus !== 'failed' || !(res.outcome.failedCount >= 1)) return {ok: false}
        firstCheckFailed = res.outcome.failedCount
      } else if (checkIdx === 2) {
        if (res.outcome.checkStatus !== 'all_passed') return {ok: false}
        secondCheckPassed = true
      }
    }
  }
  return {
    ok: Boolean(firstCheckFailed >= 1 && secondCheckPassed && state.submittedCode),
    firstCheckFailed
  }
}
