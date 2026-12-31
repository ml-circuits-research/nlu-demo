// Steps 1–6 · Unified Cognitive Architecture Loop for jsMiniBrain (`src/jsminibrain/loop.mjs`) — jsMiniBrain.md §2, §4, §5.
// Browser-safe ES module (zero `node:` imports, zero open-class word lists, zero WebMeet/vsaLLM dialogue weights).
//
// Shared identically by:
//   - Browser Web Worker (`web-jsminibrain/worker.mjs`)
//   - Training Episode Replayer & Binary Shard Packer (`training/replay-jsminibrain.mjs`)
//   - Python <-> JS Float32 Parity Verifier (`scripts/verify-jsminibrain-parity.mjs`)
//
// Six-step path per request turn:
//   1. Reading (`readProgrammingRequest` via `syntacticChunker`)
//   2. Retrieval <-> 3. Deduction (`buildJsMiniBrainWorkingMemory` over `sessionState`, `history`, `k-js` + `knowledgeBase`)
//   4. Decision (`jsMiniBrain` standalone VSA policy with successive argument conditioning)
//   5. Execution (`executeJsMiniBrainTool`: structural graph edit or `run-checks` returning real intermediate traces & mismatches)
//   6. Update (commit valid edits/checks to `sessionState`, append exchange to `history`, refresh `workingMemory` wires)

import {encodeCircuit} from '../vsa/encoder.mjs'
import {wire, str, atom, ref} from '../vsa/wires.mjs'
import {readProgrammingRequest} from './reading.mjs'
import {
  createEmptyProgramGraph,
  cloneProgramGraph,
  registerReadingLiterals,
  applyProgramEdit,
  buildProgramStateWires,
  serializeProgramToSop,
  findReturnNode,
  findUnfilledHoles
} from './ir.mjs'
import {exportProgramToJavaScript} from './exporter.mjs'
import {classifyRuntimeType} from './preview.mjs'
import {runProgramChecks} from './runner.mjs'
import {createCodeKnowledgeBase} from './kb-code.mjs'

export function createEmptyJsSessionState({modulePath = 'src/solution.mjs', exportName = 'solve'} = {}) {
  return {
    turnIndex: 0,
    program: createEmptyProgramGraph({modulePath, exportName}),
    examples: [],
    openQuestion: null,
    submittedFnId: null,
    submittedProgram: null,
    submittedCode: '',
    submittedInstrumentedCode: '',
    submittedSop: ''
  }
}

export function createEmptyJsHistory() {
  return []
}

// Compute de-lexicalized construction-phase & pending-obligation attributes from `sessionState` + `reading`
// (strictly 100% model integrity: pure structured summary of live program & specification state, zero raw text, zero scripted calls!).
export function summarizeProgramObligations(
  sessionState,
  reading,
  activeExamples = [],
  knownIds = null
) {
  const prog = sessionState?.program ?? createEmptyProgramGraph()
  const entryFn = prog.functions?.[0] ?? null
  const hasFnDef = Boolean(entryFn)
  const holes = findUnfilledHoles(prog)

  // Expected entry arity & parameter types from structured examples (`@ex.*`) or specification wires (`@spec.in*`)
  const ex0 = activeExamples?.[0] ?? null
  const specInputs = reading?.specInputs ?? []
  const expectedEntryArity =
    ex0 && Array.isArray(ex0.inputs)
      ? ex0.inputs.length
      : specInputs.length > 0
        ? specInputs.length
        : 1

  const entryParams = entryFn ? (prog.params ?? []).filter(p => p.fnId === entryFn.id) : []
  const declaredEntryParams = entryParams.length

  // Check if any helper function currently lacks an `op.return` node
  let openHelper = null
  for (let i = (prog.functions?.length ?? 0) - 1; i >= 1; i--) {
    const hFn = prog.functions[i]
    if (!findReturnNode(prog, hFn.id)) {
      openHelper = hFn
      break
    }
  }
  const openHelperParams = openHelper ? (prog.params ?? []).filter(p => p.fnId === openHelper.id).length : 0

  let paramProgress = 'no_fn'
  if (hasFnDef) {
    if (openHelper && openHelperParams === 0) {
      paramProgress = 'need_helper_param'
    } else if (!openHelper && declaredEntryParams < expectedEntryArity) {
      paramProgress = 'need_entry_param'
    } else {
      paramProgress = 'params_ready'
    }
  }

  let nextParamSpec = 'arg.none'
  let expectedParamType = 'type.any'
  if (paramProgress === 'need_entry_param') {
    const candSpec = specInputs[declaredEntryParams]
    if (candSpec?.id && (!knownIds || knownIds.has(candSpec.id))) {
      nextParamSpec = candSpec.id
    }
    if (ex0 && Array.isArray(ex0.inputs) && declaredEntryParams < ex0.inputs.length) {
      expectedParamType = classifyRuntimeType(ex0.inputs[declaredEntryParams])
    } else if (candSpec?.ptype) {
      expectedParamType = candSpec.ptype
    }
  }

  let expectedReturnType = 'type.any'
  if (ex0 && ex0.output !== undefined) {
    expectedReturnType = classifyRuntimeType(ex0.output)
  } else if (reading?.specOut?.ptype) {
    expectedReturnType = reading.specOut.ptype
  }

  const hasEntryReturn = Boolean(entryFn && findReturnNode(prog, entryFn.id))
  const lastCheckStatus = prog.lastCheck?.status || 'unchecked'
  const isSubmitted = Boolean(sessionState?.submittedFnId)

  let counterexampleKind = 'none'
  const mis0 = prog.lastCheck?.mismatches?.[0] ?? null
  if (mis0) {
    if (mis0.kind === 'scalar_mismatch') {
      counterexampleKind =
        mis0.orderHint === 'negated'
          ? 'scalar_negated'
          : mis0.actualSign === 'too_small'
            ? 'scalar_too_small'
            : 'scalar_too_large'
    } else if (mis0.kind === 'list_elements_mismatch') {
      counterexampleKind = mis0.orderHint === 'reversed_order' ? 'list_reversed' : 'list_elements'
    } else if (mis0.kind === 'list_length_mismatch') {
      counterexampleKind = mis0.actualSign === 'shorter' ? 'list_shorter' : 'list_longer'
    } else if (mis0.kind === 'value_mismatch' && (mis0.actualSign === 'true' || mis0.actualSign === 'false')) {
      counterexampleKind = mis0.actualSign === 'true' ? 'bool_true_expected_false' : 'bool_false_expected_true'
    } else {
      counterexampleKind = mis0.kind || 'value_mismatch'
    }
  }

  let phase = 'need_entry_fn'
  if (!hasFnDef) {
    phase = 'need_entry_fn'
  } else if (isSubmitted) {
    phase = 'submitted_done'
  } else if (openHelper) {
    phase = openHelperParams === 0 ? 'need_helper_params' : 'build_helper_body'
  } else if (declaredEntryParams < expectedEntryArity) {
    phase = 'need_entry_params'
  } else if (!hasEntryReturn) {
    phase = 'build_entry_body'
  } else if (holes.length > 0) {
    phase = 'fill_open_holes'
  } else if (lastCheckStatus === 'failed') {
    phase = 'repair_counterexample'
  } else if (activeExamples.length > 0 && lastCheckStatus === 'unchecked') {
    phase = 'need_check'
  } else {
    phase = 'ready_to_submit'
  }

  const safeFnRef = fnObj =>
    fnObj?.id && (!knownIds || knownIds.has(fnObj.id)) ? fnObj.id : 'arg.none'

  return {
    holes,
    phase,
    hasFnDef,
    paramProgress,
    nextParamSpec,
    expectedParamType,
    expectedReturnType,
    activeFnRef: safeFnRef(openHelper ?? entryFn),
    openHelperRef: safeFnRef(openHelper),
    hasEntryReturn,
    lastCheckStatus,
    counterexampleKind,
    isSubmitted
  }
}

export function buildObligationStateWire(wireId, ob) {
  return wire(
    wireId,
    'wm.js.state',
    atom('phase', ob.phase),
    atom('hasFnDef', ob.hasFnDef ? 'true' : 'false'),
    atom('paramProgress', ob.paramProgress),
    ref('nextParamSpec', ob.nextParamSpec),
    atom('expectedParamType', ob.expectedParamType),
    atom('expectedReturnType', ob.expectedReturnType),
    ref('activeFn', ob.activeFnRef),
    ref('openHelperFn', ob.openHelperRef),
    atom('hasReturn', ob.hasEntryReturn ? 'true' : 'false'),
    atom('lastCheckStatus', ob.lastCheckStatus),
    atom('counterexampleKind', ob.counterexampleKind),
    atom('isSubmitted', ob.isSubmitted ? 'true' : 'false')
  )
}

export async function buildJsMiniBrainWorkingMemory({
  sessionState,
  reading,
  codeKb = null,
  enableDeduction = true
}) {
  const prog = sessionState?.program ?? createEmptyProgramGraph()
  const activeExamples =
    (reading?.examples?.length ?? 0) > 0 ? reading.examples : sessionState?.examples ?? []

  let kbResult = {retrievedRecords: [], deductions: [], ambiguities: [], kbWires: []}
  if (codeKb) {
    kbResult = await codeKb.retrieveAndDeduceForRequest(reading)
    if (!enableDeduction) {
      kbResult = {
        ...kbResult,
        deductions: [],
        ambiguities: [],
        kbWires: kbResult.kbWires.filter(w => w.type === 'kb.js.record')
      }
    }
  }

  const knownInitIds = new Set([
    'arg.none',
    ...(prog.functions ?? []).map(f => f.id),
    ...((reading?.wires ?? []).map(w => w.id))
  ])
  const ob = summarizeProgramObligations(sessionState, reading, activeExamples, knownInitIds)
  const hasUnitMismatch = kbResult.deductions.some(d => d.kind === 'unit_mismatch')
  const hasAmbiguity = kbResult.ambiguities.length > 0

  const summaryWire = wire(
    'wm.summary',
    'wm.js.summary',
    atom('hasProgram', ob.hasFnDef ? 'true' : 'false'),
    atom('fnCount', String(prog.functions.length)),
    atom('holeCount', String(ob.holes.length)),
    atom('exampleCount', String(activeExamples.length)),
    atom('checkStatus', ob.lastCheckStatus),
    atom('hasAmbiguity', hasAmbiguity ? 'true' : 'false'),
    atom('hasUnitMismatch', hasUnitMismatch ? 'true' : 'false'),
    atom('phase', ob.phase),
    atom('paramProgress', ob.paramProgress),
    atom('hasReturn', ob.hasEntryReturn ? 'true' : 'false'),
    atom('counterexampleKind', ob.counterexampleKind)
  )
  const initStateWire = buildObligationStateWire('wm.state.s0', ob)

  return {
    activeExamples,
    holes: ob.holes,
    obligations: ob,
    retrievedRecords: kbResult.retrievedRecords,
    deductions: kbResult.deductions,
    ambiguities: kbResult.ambiguities,
    summaryWires: [summaryWire, initStateWire],
    selectableWires: kbResult.kbWires
  }
}

export function encodeTurnStateForDecision(config, sessionState, reading, workingMemory) {
  const publicIds = new Set((config?.public ?? []).map(w => w.id))
  const readingIds = new Set((reading?.wires ?? []).map(w => w.id))
  const stateWires = buildProgramStateWires(sessionState.program, {
    knownIds: new Set([...publicIds])
  })
  const registerWires = stateWires.filter(w => w.type === 'vm.value')
  const summaryWires = workingMemory?.summaryWires ?? []
  const selectableWmWires = workingMemory?.selectableWires ?? []

  // Ensure no wire ID collides between `stateWires` and `reading.wires`
  const stateIdSet = new Set([...publicIds, ...stateWires.map(w => w.id)])
  const cleanReadingWires = (reading?.wires ?? []).filter(w => !stateIdSet.has(w.id))
  const cleanSummaryWires = summaryWires.filter(w => !stateIdSet.has(w.id) && !readingIds.has(w.id))
  const cleanSelectableWires = selectableWmWires.filter(
    w => !stateIdSet.has(w.id) && !readingIds.has(w.id)
  )

  const inputWires = [...cleanReadingWires, ...cleanSummaryWires, ...cleanSelectableWires]
  const enc = encodeCircuit(config, stateWires, inputWires)
  enc.message = {
    wires: [...registerWires, ...inputWires],
    words: reading?.words ?? [],
    pauses: reading?.pauses ?? [],
    summary: cleanSummaryWires
  }

  return {
    enc,
    stateWires,
    inputWires,
    summaryWires: cleanSummaryWires,
    selectableWmWires: cleanSelectableWires,
    allVisibleWires: [...stateWires, ...inputWires]
  }
}

export function appendJsStepResultWires(encoded, stepWires) {
  if (!encoded || !Array.isArray(stepWires) || stepWires.length === 0) return encoded
  const existingIds = new Set(encoded.enc.handles.filter(Boolean))
  const fresh = stepWires.filter(w => w?.id && !existingIds.has(w.id))
  if (fresh.length === 0) {
    // Always advance a decision cell if tool produced an outcome wire
    return encoded
  }
  encoded.enc.add(fresh)
  if (Array.isArray(encoded.enc.message?.wires)) {
    encoded.enc.message.wires.push(...fresh)
  }
  if (Array.isArray(encoded.allVisibleWires)) {
    encoded.allVisibleWires.push(...fresh)
  }
  return encoded
}

const EDIT_TOOLS = new Set([
  'tool.js-fn-def',
  'tool.js-param-add',
  'tool.js-literal-add',
  'tool.js-node-add',
  'tool.js-bind-arg',
  'tool.js-replace-arg',
  'tool.js-replace-op',
  'tool.js-wrap-branch',
  'tool.js-delete-node'
])

// Step 5 · Execute the single policy-selected tool (`jsMiniBrain.md §2, §3, §4`).
export async function executeJsMiniBrainTool(
  call,
  {
    stepNumber = 1,
    sessionState,
    reading = null,
    workingMemory = null,
    codeKb = null,
    knownCircuitIds = new Set()
  }
) {
  const tool = call?.type ?? ''
  const args = call?.args ?? {}
  const prog = sessionState.program
  const stepTag = `s${stepNumber}`

  if (EDIT_TOOLS.has(tool)) {
    const res = applyProgramEdit(prog, call)
    if (!res.ok) {
      const rejWire = wire(
        `rej.${stepTag}`,
        'host.rejection',
        str('op', tool),
        atom('status', 'rejected'),
        str('reason', res.reason || 'invalid_edit')
      )
      return {
        nextSessionState: sessionState,
        wires: [rejWire],
        outcome: {
          status: 'rejected',
          tool,
          reason: res.reason || 'invalid_edit'
        }
      }
    }

    const nextProg = res.prog
    const emitWires = []
    let subjectWireId = res.createdId || res.editedId || 'arg.none'

    if (res.createdId) {
      if (tool === 'tool.js-fn-def') {
        const fn = nextProg.functions.find(f => f.id === res.createdId)
        emitWires.push(
          wire(
            fn.id,
            'js.fn',
            atom('kind', fn.kind),
            atom('returnType', fn.returnType),
            atom('isFocus', 'true'),
            atom('hasReturn', 'false')
          )
        )
      } else if (tool === 'tool.js-param-add') {
        const p = nextProg.params.find(x => x.id === res.createdId)
        emitWires.push(
          wire(
            p.id,
            'js.param',
            ref('fn', p.fnId),
            atom('index', String(p.index + 1)),
            atom('ptype', p.ptype)
          )
        )
      } else if (tool === 'tool.js-literal-add') {
        const lit = nextProg.literals[res.createdId]
        const valWireId = `litval.${stepTag}.${lit.id}`
        emitWires.push(
          wire(valWireId, 'vm.value', str('text', String(lit.raw ?? lit.value).slice(0, 64)), str('register', 'literal'))
        )
        emitWires.push(
          wire(
            lit.id,
            'js.literal',
            atom('ptype', lit.ptype || 'type.any'),
            atom('encoding', lit.encoding || 'json'),
            ref('value', valWireId)
          )
        )
      } else if (tool === 'tool.js-node-add' || tool === 'tool.js-wrap-branch') {
        const n = nextProg.nodes.find(x => x.id === res.createdId)
        const safe = h => (h && h !== 'arg.none' && (knownCircuitIds.has(h) || h === res.createdId) ? h : 'arg.none')
        emitWires.push(
          wire(
            n.id,
            'js.node',
            ref('fn', n.fnId),
            ref('op', n.op),
            atom('family', n.family),
            atom('outType', n.outType),
            atom('hasHole', findUnfilledHoles(nextProg, n.fnId).some(h => h.nodeId === n.id) ? 'true' : 'false'),
            ref('a', safe(n.args.a)),
            ref('b', safe(n.args.b)),
            ref('c', safe(n.args.c))
          )
        )
      }
    }

    const resWireId = `res.${stepTag}`
    const byTarget =
      subjectWireId !== 'arg.none' &&
      (knownCircuitIds.has(subjectWireId) || emitWires.some(w => w.id === subjectWireId))
        ? subjectWireId
        : 'arg.none'
    emitWires.push(
      wire(
        resWireId,
        'vm.result',
        ref('by', byTarget),
        atom('status', 'ok'),
        atom('count', String(nextProg.revision))
      )
    )

    const nextSessionState = {
      ...sessionState,
      program: nextProg,
      submittedFnId: null
    }
    const postKnown = new Set([...knownCircuitIds, ...emitWires.map(w => w.id)])
    const postOb = summarizeProgramObligations(
      nextSessionState,
      reading,
      workingMemory?.activeExamples ?? sessionState.examples ?? [],
      postKnown
    )
    emitWires.push(buildObligationStateWire(`wm.state.${stepTag}`, postOb))

    return {
      nextSessionState,
      wires: emitWires,
      outcome: {
        status: 'ok',
        tool,
        createdId: res.createdId ?? null,
        editedId: res.editedId ?? null,
        summary: res.summary
      }
    }
  }

  if (tool === 'tool.js-knowledge-find') {
    const qId = String(args.query ?? '')
    const dom = String(args.domain ?? 'kbdom.all')
    let queryText = qId
    const spanHit = reading?.codeSpans?.find(s => s.spanId === qId)
    if (spanHit) queryText = spanHit.kind === 'inline' ? spanHit.content : spanHit.raw
    else {
      const valWire = reading?.wires?.find(w => w.id === qId && w.type === 'vm.value')
      if (valWire) queryText = String(valWire.slots.find(([k]) => k === 'text')?.[2] ?? qId)
    }
    const found = codeKb ? await codeKb.findRecords(queryText, dom) : {status: 'miss', records: []}
    const outWires = []
    for (const rec of (found.records ?? []).slice(0, 6)) {
      const recWireId = `kb.${stepTag}.${rec.id}`
      if (!knownCircuitIds.has(recWireId)) {
        outWires.push(
          wire(
            recWireId,
            'kb.js.record',
            atom('recType', rec.type),
            atom('domain', String(rec.fields.domain || rec.fields.owner_type || 'general')),
            atom('mutates', String(rec.fields.mutates ?? 'false')),
            str('name', String(rec.fields.name || rec.fields.api || rec.id))
          )
        )
      }
    }
    outWires.push(
      wire(
        `res.${stepTag}`,
        'vm.result',
        ref('by', knownCircuitIds.has(qId) ? qId : 'arg.none'),
        atom('status', found.status),
        atom('count', String(found.records?.length ?? 0))
      )
    )
    return {
      nextSessionState: sessionState,
      wires: outWires,
      outcome: {
        status: 'ok',
        tool,
        queryText,
        foundCount: found.records?.length ?? 0,
        origin: 'policy_lookup'
      }
    }
  }

  if (tool === 'tool.js-knowledge-get') {
    const recHandle = String(args.record ?? '')
    const rawId = recHandle.replace(/^kb\.(?:s\d+\.)?/, '')
    const rec = codeKb ? codeKb.getRecord(rawId) : null
    const resWire = wire(
      `res.${stepTag}`,
      'vm.result',
      ref('by', knownCircuitIds.has(recHandle) ? recHandle : 'arg.none'),
      atom('status', rec ? 'found' : 'miss'),
      atom('count', rec ? '1' : '0')
    )
    return {
      nextSessionState: sessionState,
      wires: [resWire],
      outcome: {
        status: rec ? 'ok' : 'miss',
        tool,
        recordId: rawId,
        record: rec,
        origin: 'policy_lookup'
      }
    }
  }

  if (tool === 'tool.js-run-checks') {
    const fnId = String(args.fn || 'fn.1').replace(/^@/, '')
    const examples = workingMemory?.activeExamples ?? sessionState.examples ?? []
    const chk = runProgramChecks(prog, examples, {entryFnId: fnId})
    const nextProg = cloneProgramGraph(prog)
    nextProg.lastCheck = chk

    const stepWires = []
    const chkWireId = `chk.${stepTag}`
    stepWires.push(
      wire(
        chkWireId,
        'js.check',
        atom('status', chk.status),
        atom('passed', String(chk.passedCount ?? 0)),
        atom('failed', String(chk.failedCount ?? 0)),
        atom('parity', chk.previewNativeParity ? 'match' : 'diverged')
      )
    )

    for (const [ti, tr] of (chk.traces ?? []).slice(0, 8).entries()) {
      if (!knownCircuitIds.has(tr.nodeId)) continue
      const obsValId = `obsval.${stepTag}.${ti + 1}`
      const obsId = `obs.${stepTag}.${ti + 1}`
      stepWires.push(
        wire(obsValId, 'vm.value', str('text', String(tr.observedPreview).slice(0, 48)), str('register', 'trace'))
      )
      stepWires.push(
        wire(
          obsId,
          'js.trace',
          ref('node', tr.nodeId),
          atom('vtype', tr.valueType),
          atom('relationToExpected', tr.relationToExpected || 'intermediate'),
          ref('observed', obsValId)
        )
      )
    }

    for (const [mi, mis] of (chk.mismatches ?? []).slice(0, 4).entries()) {
      const nRef = knownCircuitIds.has(mis.returnNodeId) ? mis.returnNodeId : 'arg.none'
      stepWires.push(
        wire(
          `mis.${stepTag}.${mi + 1}`,
          'js.mismatch',
          ref('node', nRef),
          atom('kind', mis.kind),
          atom('actualSign', mis.actualSign || 'none'),
          atom('orderHint', mis.orderHint || 'none')
        )
      )
    }

    const nextSessionState = {
      ...sessionState,
      program: nextProg,
      examples
    }
    const postKnown = new Set([...knownCircuitIds, ...stepWires.map(w => w.id)])
    const postOb = summarizeProgramObligations(nextSessionState, reading, examples, postKnown)
    stepWires.push(buildObligationStateWire(`wm.state.${stepTag}`, postOb))

    return {
      nextSessionState,
      wires: stepWires,
      outcome: {
        status: 'ok',
        tool,
        checkStatus: chk.status,
        passedCount: chk.passedCount,
        failedCount: chk.failedCount,
        previewNativeParity: chk.previewNativeParity,
        traces: chk.traces,
        mismatches: chk.mismatches
      }
    }
  }

  if (tool === 'tool.js-ask') {
    const qKind = String(args.kind || 'qkind.missing_example')
    const about = String(args.about || 'arg.none')
    const questionText = renderClarificationQuestion(qKind)
    const resWire = wire(
      `res.${stepTag}`,
      'vm.result',
      ref('by', knownCircuitIds.has(about) ? about : 'arg.none'),
      atom('status', 'asked'),
      atom('count', '1')
    )
    return {
      nextSessionState: {
        ...sessionState,
        openQuestion: {kind: qKind, about, text: questionText}
      },
      wires: [resWire],
      outcome: {
        status: 'ok',
        tool,
        questionKind: qKind,
        reply: questionText
      }
    }
  }

  if (tool === 'tool.js-submit') {
    const fnId = String(args.fn || 'fn.1').replace(/^@/, '')
    const holes = findUnfilledHoles(prog)
    if (holes.length > 0 || !prog.functions.some(f => f.id === fnId)) {
      const reason = holes.length > 0 ? `unfinished_holes:${holes.length}` : `unknown_fn:${fnId}`
      const rejWire = wire(
        `rej.${stepTag}`,
        'host.rejection',
        str('op', tool),
        atom('status', 'rejected'),
        str('reason', reason)
      )
      return {
        nextSessionState: sessionState,
        wires: [rejWire],
        outcome: {
          status: 'rejected',
          tool,
          reason
        }
      }
    }
    const exported = exportProgramToJavaScript(prog, {esModule: true, instrumented: false})
    const exportedInst = exportProgramToJavaScript(prog, {esModule: false, instrumented: true})
    const sopText = serializeProgramToSop(prog, {reading})
    const resWire = wire(
      `res.${stepTag}`,
      'vm.result',
      ref('by', knownCircuitIds.has(fnId) ? fnId : 'arg.none'),
      atom('status', 'submitted'),
      atom('count', String(prog.nodes.filter(n => !n.deleted).length))
    )
    const checkSummary = prog.lastCheck
      ? prog.lastCheck.untested
        ? 'Program exported (untested: no visitor examples supplied).'
        : `Program exported (${prog.lastCheck.passedCount}/${prog.lastCheck.passedCount + prog.lastCheck.failedCount} visible checks passed).`
      : 'Program exported (not yet tested on visible examples).'

    const nextSessionState = {
      ...sessionState,
      submittedFnId: fnId,
      submittedProgram: cloneProgramGraph(prog),
      submittedCode: exported.code,
      submittedInstrumentedCode: exportedInst.code,
      submittedSop: sopText,
      openQuestion: null
    }
    const postKnown = new Set([...knownCircuitIds, resWire.id])
    const postOb = summarizeProgramObligations(
      nextSessionState,
      reading,
      workingMemory?.activeExamples ?? sessionState.examples ?? [],
      postKnown
    )
    const stateWire = buildObligationStateWire(`wm.state.${stepTag}`, postOb)

    return {
      nextSessionState,
      wires: [resWire, stateWire],
      outcome: {
        status: 'ok',
        tool,
        submittedFnId: fnId,
        exportedCode: exported.code,
        sopCircuit: sopText,
        reply: checkSummary
      }
    }
  }

  const rejWire = wire(
    `rej.${stepTag}`,
    'host.rejection',
    str('op', tool),
    atom('status', 'rejected'),
    str('reason', 'unknown_tool')
  )
  return {
    nextSessionState: sessionState,
    wires: [rejWire],
    outcome: {status: 'rejected', tool, reason: 'unknown_tool'}
  }
}

function renderClarificationQuestion(qKind) {
  switch (qKind) {
    case 'qkind.ambiguous_order':
      return 'Several orderings fit your request (for example length versus alphabetical order). Which ordering do you want?'
    case 'qkind.duplicate_policy':
      return 'How should duplicate values be handled? Please share an example with repeated values.'
    case 'qkind.input_shape':
      return 'What fields or types do the input values have in your data?'
    case 'qkind.conflict_example':
      return 'The earlier examples conflict with this change. What outputs do you expect now?'
    default:
      return 'Could you share an input/output example to pin down the behavior?'
  }
}

// Execute one complete visitor turn using the learned `jsMiniBrain` policy (`jsMiniBrain.md §2 & §5`).
export async function runJsMiniBrainTurn({
  text,
  examples = [],
  sessionState,
  history = [],
  policy,
  reader,
  codeKb = null,
  config,
  enableDeduction = true,
  maxDecisions = 64,
  sampling = null,
  numCandidates = 1,
  maxRepairRounds = 0,
  samplingConfig = null
}) {
  if (numCandidates > 1 || maxRepairRounds > 0) {
    return runJsMiniBrainBestOfKTurn({
      text,
      examples,
      sessionState,
      history,
      policy,
      reader,
      codeKb,
      config,
      enableDeduction,
      maxDecisions,
      numCandidates,
      maxRepairRounds,
      samplingConfig
    })
  }
  const t0 = performance.now()
  const reading = readProgrammingRequest(text, reader, {examples})
  let currentState = {
    ...sessionState,
    program: registerReadingLiterals(sessionState.program, reading),
    examples: reading.examples.length > 0 ? reading.examples : sessionState.examples
  }

  const wm = await buildJsMiniBrainWorkingMemory({
    sessionState: currentState,
    reading,
    codeKb,
    enableDeduction
  })

  const encoded = encodeTurnStateForDecision(config, currentState, reading, wm)
  const stepper = policy.begin({
    inputWires: encoded.allVisibleWires,
    workingMemory: wm,
    sampling
  })

  const decisions = []
  const outcomes = []
  let firstCompleteCode = null
  let firstCompleteInstrumentedCode = null
  let firstCompleteProgram = null
  let stopReason = 'host_limit'
  let consecutiveRejections = 0

  for (let step = 1; step <= maxDecisions; step++) {
    const dec = stepper(encoded.enc)
    if (dec.stop) {
      decisions.push({step, call: null, stop: true, metrics: dec.metrics, latencyMs: dec.latencyMs})
      stopReason = 'policy_stop'
      break
    }
    if (dec.missingSlot || !dec.call) {
      decisions.push({
        step,
        call: null,
        stop: false,
        missingSlot: dec.missingSlot,
        metrics: dec.metrics,
        latencyMs: dec.latencyMs
      })
      stopReason = 'missing_slot'
      break
    }

    const knownCircuitIds = new Set(encoded.enc.handles.filter(Boolean))
    const execRes = await executeJsMiniBrainTool(dec.call, {
      stepNumber: step,
      sessionState: currentState,
      reading,
      workingMemory: wm,
      codeKb,
      knownCircuitIds
    })

    decisions.push({
      step,
      call: dec.call,
      stop: false,
      metrics: dec.metrics,
      latencyMs: dec.latencyMs
    })
    outcomes.push(execRes.outcome)
    currentState = execRes.nextSessionState
    appendJsStepResultWires(encoded, execRes.wires)

    if (!firstCompleteCode && findUnfilledHoles(currentState.program).length === 0 && currentState.program.functions.length > 0) {
      const exp = exportProgramToJavaScript(currentState.program, {esModule: true, instrumented: false})
      const expInst = exportProgramToJavaScript(currentState.program, {esModule: false, instrumented: true})
      if (exp.ok) {
        firstCompleteCode = exp.code
        firstCompleteInstrumentedCode = expInst.code
        firstCompleteProgram = cloneProgramGraph(currentState.program)
      }
    }

    if (execRes.outcome.status === 'rejected') {
      consecutiveRejections++
      if (consecutiveRejections >= 3) {
        stopReason = 'repeated_rejection'
        break
      }
    } else {
      consecutiveRejections = 0
    }
  }

  const finalExport = exportProgramToJavaScript(currentState.program, {esModule: true, instrumented: false})
  const finalExportInst = exportProgramToJavaScript(currentState.program, {esModule: false, instrumented: true})
  const finalSop = serializeProgramToSop(currentState.program, {reading})
  const replyOutput =
    outcomes.findLast(o => o.reply)?.reply ||
    (finalExport.ok
      ? 'Draft program constructed (policy stopped prior to explicit submit).'
      : 'Program remains incomplete.')

  const nextState = {
    ...currentState,
    turnIndex: (sessionState.turnIndex ?? 0) + 1
  }
  const exchange = {
    turnIndex: sessionState.turnIndex ?? 0,
    reading,
    workingMemory: {
      retrievedRecords: wm.retrievedRecords,
      deductions: wm.deductions,
      ambiguities: wm.ambiguities
    },
    decisions,
    outcomes,
    stopReason,
    firstCompleteCode,
    firstCompleteInstrumentedCode,
    firstCompleteProgram,
    finalCode: currentState.submittedCode || (finalExport.ok ? finalExport.code : ''),
    finalInstrumentedCode:
      currentState.submittedInstrumentedCode || (finalExportInst.ok ? finalExportInst.code : ''),
    finalProgram:
      currentState.submittedProgram || (finalExport.ok ? cloneProgramGraph(currentState.program) : null),
    sopCircuit: currentState.submittedSop || finalSop,
    lastCheck: currentState.program.lastCheck,
    replyText: replyOutput,
    elapsedMs: Number((performance.now() - t0).toFixed(2))
  }

  return {
    replyText: replyOutput,
    sessionState: nextState,
    history: [...history, exchange],
    exchange
  }
}

function scoreCandidateOnVisibleExamples(prog, visibleExamples) {
  if (!prog || findUnfilledHoles(prog).length > 0 || (prog.functions?.length ?? 0) === 0) {
    return {
      complete: false,
      runnable: false,
      passedAll: false,
      passedCount: 0,
      check: null
    }
  }
  if (!visibleExamples.length) {
    return {
      complete: true,
      runnable: true,
      passedAll: false,
      passedCount: 0,
      check: null
    }
  }
  const chk = runProgramChecks(prog, visibleExamples)
  const results = chk.exampleResults ?? []
  const interrupted = results.some(
    r => r.previewStatus === 'interrupted' || r.nativeStatus === 'interrupted'
  )
  const mutated = results.some(r => r.mutatedInput)
  const anyRuntimeErr = results.some(
    r => r.previewStatus !== 'ok' || r.nativeStatus !== 'ok'
  )
  const runnable = results.length > 0 && !interrupted && !anyRuntimeErr
  return {
    complete: true,
    runnable,
    passedAll:
      chk.status === 'all_passed' &&
      chk.passedCount === visibleExamples.length &&
      !mutated &&
      !interrupted,
    passedCount: chk.passedCount ?? 0,
    check: chk
  }
}

function isBetterCandidate(nextScore, nextTurnRes, curScore, curTurnRes) {
  if (!curScore) return true
  if (nextScore.passedAll !== curScore.passedAll) return nextScore.passedAll
  if (nextScore.passedCount !== curScore.passedCount) return nextScore.passedCount > curScore.passedCount
  if (nextScore.complete !== curScore.complete) return nextScore.complete
  if (nextScore.runnable !== curScore.runnable) return nextScore.runnable
  const nextSub = Boolean(nextTurnRes?.sessionState?.submittedCode)
  const curSub = Boolean(curTurnRes?.sessionState?.submittedCode)
  if (nextSub !== curSub) return nextSub
  return false
}

// Inference-time policy-sampled Best-of-K candidate rollouts + multi-round `tool.js-run-checks` self-repair.
// Strictly model-integrity-clean: every edit and check is selected by the learned `jsMiniBrain` policy,
// and candidates are scored EXCLUSIVELY on the visitor's own visible `examples` (`wm.activeExamples`).
export async function runJsMiniBrainBestOfKTurn({
  text,
  examples = [],
  sessionState,
  history = [],
  policy,
  reader,
  codeKb = null,
  config,
  enableDeduction = true,
  maxDecisions = 64,
  numCandidates = 6,
  maxRepairRounds = 2,
  samplingConfig = null
}) {
  const t0 = performance.now()
  const baseSeed = (samplingConfig?.seed ?? 1337) >>> 0
  const temp = samplingConfig?.temperature ?? 0.22
  const slotTemp = samplingConfig?.slotTemperature ?? 0.08
  const topK = samplingConfig?.topK ?? 4
  const slotTopK = samplingConfig?.slotTopK ?? topK
  const repairMaxDecisions = samplingConfig?.repairMaxDecisions ?? Math.min(24, maxDecisions)

  const makeRng = seedVal => {
    let a = seedVal >>> 0
    return () => {
      a = (a + 0x6d2b79f5) >>> 0
      let t = Math.imul(a ^ (a >>> 15), 1 | a)
      t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296
    }
  }

  const totalK = Math.max(1, numCandidates)
  let bestTurnRes = null
  let bestScore = null
  let bestProg = null
  let candidatesEvaluated = 0
  let totalAttemptToolSteps = 0
  let totalAttemptRejectedSteps = 0
  const candidatePrograms = []
  let visibleExamplesCount = Array.isArray(examples) ? examples.length : 0

  for (let k = 0; k < totalK; k++) {
    const sampling =
      k === 0
        ? null
        : {
            temperature: temp,
            slotTemperature: slotTemp,
            topK,
            slotTopK,
            rng: makeRng((baseSeed + k * 9973) >>> 0)
          }
    const candRes = await runJsMiniBrainTurn({
      text,
      examples,
      sessionState,
      history,
      policy,
      reader,
      codeKb,
      config,
      enableDeduction,
      maxDecisions,
      sampling
    })
    candidatesEvaluated++
    const cOuts = candRes.exchange?.outcomes ?? []
    totalAttemptToolSteps += cOuts.length
    totalAttemptRejectedSteps += cOuts.filter(o => o.status === 'rejected').length
    const activeExamples =
      candRes.sessionState.examples?.length > 0 ? candRes.sessionState.examples : examples
    visibleExamplesCount = activeExamples.length

    const candProg =
      candRes.exchange.finalProgram ??
      candRes.exchange.firstCompleteProgram ??
      candRes.sessionState.program
    if (candProg && findUnfilledHoles(candProg).length === 0 && (candProg.functions?.length ?? 0) > 0) {
      candidatePrograms.push(cloneProgramGraph(candProg))
    }
    const candScore = scoreCandidateOnVisibleExamples(candProg, activeExamples)

    if (isBetterCandidate(candScore, candRes, bestScore, bestTurnRes)) {
      bestTurnRes = candRes
      bestScore = candScore
      bestProg = candProg
    }
    if (candScore.passedAll && visibleExamplesCount > 0) {
      break
    }
  }

  let repairRoundsUsed = 0
  if (
    maxRepairRounds > 0 &&
    bestTurnRes &&
    bestScore &&
    bestScore.complete &&
    !bestScore.passedAll &&
    bestScore.check &&
    visibleExamplesCount > 0
  ) {
    const repairExamples =
      bestTurnRes.sessionState.examples?.length > 0 ? bestTurnRes.sessionState.examples : examples
    let currentProg = cloneProgramGraph(bestProg)
    let currentCheck = bestScore.check

    for (let r = 1; r <= maxRepairRounds; r++) {
      if (currentCheck.status !== 'failed') break
      repairRoundsUsed++
      const seededProg = cloneProgramGraph(currentProg)
      seededProg.lastCheck = currentCheck
      const repairState = {
        ...sessionState,
        program: seededProg,
        examples: repairExamples,
        submittedFnId: null,
        submittedProgram: null,
        submittedCode: '',
        submittedInstrumentedCode: '',
        submittedSop: ''
      }
      const repairSampling =
        r === 1
          ? null
          : {
              temperature: temp * 0.8,
              slotTemperature: slotTemp,
              topK,
              slotTopK,
              rng: makeRng((baseSeed + 100003 + r * 9973) >>> 0)
            }
      const repRes = await runJsMiniBrainTurn({
        text,
        examples: repairExamples,
        sessionState: repairState,
        history,
        policy,
        reader,
        codeKb,
        config,
        enableDeduction,
        maxDecisions: repairMaxDecisions,
        sampling: repairSampling
      })
      const rOuts = repRes.exchange?.outcomes ?? []
      totalAttemptToolSteps += rOuts.length
      totalAttemptRejectedSteps += rOuts.filter(o => o.status === 'rejected').length
      const repProg =
        repRes.exchange.finalProgram ??
        repRes.exchange.firstCompleteProgram ??
        repRes.sessionState.program
      if (repProg && findUnfilledHoles(repProg).length === 0 && (repProg.functions?.length ?? 0) > 0) {
        candidatePrograms.push(cloneProgramGraph(repProg))
      }
      const repScore = scoreCandidateOnVisibleExamples(repProg, repairExamples)

      if (isBetterCandidate(repScore, repRes, bestScore, bestTurnRes)) {
        bestTurnRes = repRes
        bestScore = repScore
        bestProg = repProg
        currentProg = cloneProgramGraph(repProg)
        currentCheck = repScore.check ?? currentCheck
        if (repScore.passedAll) break
      } else if (repScore.check?.status === 'failed') {
        currentProg = cloneProgramGraph(repProg)
        currentCheck = repScore.check
      }
    }
  }

  const totalElapsedMs = Number((performance.now() - t0).toFixed(2))
  const selOuts = bestTurnRes?.exchange?.outcomes ?? []
  const searchStats = {
    numCandidates: totalK,
    candidatesEvaluated,
    repairRoundsUsed,
    visibleExamplesCount,
    selectedToolSteps: selOuts.length,
    selectedRejectedSteps: selOuts.filter(o => o.status === 'rejected').length,
    totalAttemptToolSteps,
    totalAttemptRejectedSteps,
    bestVisibleStatus: bestScore?.passedAll
      ? 'all_passed'
      : bestScore?.check?.status || (bestScore?.complete ? 'untested' : 'incomplete')
  }
  const updatedExchange = {
    ...bestTurnRes.exchange,
    elapsedMs: totalElapsedMs,
    searchStats,
    // Read-only candidate list for offline oracle@K vs selected@K diagnostics (never influences selection).
    candidatePrograms
  }
  return {
    ...bestTurnRes,
    history: [...history, updatedExchange],
    exchange: updatedExchange
  }
}

export function createJsMiniBrainSession({
  policy,
  reader,
  codeKb = null,
  sopText = '',
  config,
  enableDeduction = true
}) {
  const activeCodeKb = codeKb ?? createCodeKnowledgeBase({sopText})
  let sessionState = createEmptyJsSessionState()
  let history = createEmptyJsHistory()

  return {
    getState: () => sessionState,
    setState(nextState) {
      sessionState = nextState
    },
    getHistory: () => history,
    getAssetReport: () => ({
      application: 'jsMiniBrain',
      mode: policy.mode,
      contractVersion: config.contractVersion,
      datasetHash: config.dataset,
      argConditioning: policy.manifest?.argConditioning ?? 'none',
      untrained: policy.untrained,
      parameterCount: policy.parameterCount,
      vocabSize: policy.vocabSize,
      policyBytes: policy.archiveByteLength,
      readerName: reader.readerName,
      readerBytes: reader.readerByteLength,
      kbRecords: activeCodeKb.recordCount
    }),
    async send(text, {examples = []} = {}) {
      const res = await runJsMiniBrainTurn({
        text,
        examples,
        sessionState,
        history,
        policy,
        reader,
        codeKb: activeCodeKb,
        config,
        enableDeduction
      })
      sessionState = res.sessionState
      history = res.history
      return res
    },
    setExamples(examples) {
      sessionState = {
        ...sessionState,
        examples: Array.isArray(examples) ? examples : []
      }
      if (sessionState.program.functions.length > 0) {
        const chk = runProgramChecks(sessionState.program, sessionState.examples)
        const nextProg = cloneProgramGraph(sessionState.program)
        nextProg.lastCheck = chk
        sessionState = {...sessionState, program: nextProg}
        return chk
      }
      return null
    },
    reset() {
      sessionState = createEmptyJsSessionState()
      history = createEmptyJsHistory()
    }
  }
}
