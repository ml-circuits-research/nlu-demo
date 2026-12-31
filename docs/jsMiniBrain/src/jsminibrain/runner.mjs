// Direct SOPLang Wire Execution Primary & 3-Way Isolated Native JS Equivalence Checker (`src/jsminibrain/runner.mjs`) — jsMiniBrain.md §4 (Points B & C).
// Browser-safe ES module (zero `node:` imports, zero open-class word lists).
//
// 1. Direct SOPLang `js-ir` wire execution (`previewProgramOnInput`) is the PRIMARY runtime inside `runProgramChecks`,
//    `loop.mjs`, and `evaluate-jsminibrain.mjs` (Point B).
// 2. Every check cross-verifies 3-way equivalence (`previewNativeParity` + `readableJsParity`):
//    (a) Direct SOPLang wire execution (`preview.mjs`),
//    (b) Instrumented JavaScript (`exportProgramToJavaScript(prog, { readable: true, instrumented: true })` with step/time/output budgets), and
//    (c) Clean, human-readable, uninstrumented JavaScript (`exportProgramToJavaScript(prog, { readable: true, instrumented: false })`)
//        executed standalone in a fresh isolated scope once bounded termination is confirmed!

import {exportProgramToJavaScript, instrumentRawJsCode} from './exporter.mjs'
import {
  previewProgramOnInput,
  deepCloneValue,
  deepEqualValues,
  compareTypedValues,
  formatPreviewValue,
  classifyRuntimeType
} from './preview.mjs'
import {findReturnNode} from './ir.mjs'

// Execute clean, uninstrumented, human-readable JavaScript standalone in a fresh isolated scope
// (used by both the 3-way parity verifier once termination within `maxSteps` is proven, and the
// "Run JavaScript Independently" sandbox worker in `/nlu-demo/jsMiniBrain/`).
export function runCleanReadableJsStandalone(
  cleanSourceCode,
  inputArgs,
  {
    entryName = 'solve',
    maxOutputBytes = 65536
  } = {}
) {
  const code = String(cleanSourceCode ?? '').replace(/\bexport\s+function\s+/g, 'function ')
  const t0 = performance.now()
  try {
    const factory = new Function(
      'fetch',
      'XMLHttpRequest',
      'WebSocket',
      'Worker',
      'process',
      `"use strict";\n${code}\nreturn ${entryName};`
    )
    const fn = factory(undefined, undefined, undefined, undefined, undefined)
    const snapshotBefore = deepCloneValue(inputArgs)
    const liveInputs = deepCloneValue(inputArgs)
    const output = fn(...(Array.isArray(liveInputs) ? liveInputs : [liveInputs]))
    const elapsedMs = Number((performance.now() - t0).toFixed(3))
    const mutatedInput = !deepEqualValues(snapshotBefore, liveInputs)
    const serializedOut = formatPreviewValue(output) ?? ''
    if (serializedOut.length > maxOutputBytes) {
      return {
        status: 'interrupted',
        errorCode: 'output_budget_exceeded',
        errorMessage: `Output length ${serializedOut.length} exceeded ${maxOutputBytes} bytes`,
        output: undefined,
        elapsedMs,
        mutatedInput
      }
    }
    return {status: 'ok', output, elapsedMs, mutatedInput}
  } catch (err) {
    const elapsedMs = Number((performance.now() - t0).toFixed(3))
    const isStackOverflow = err instanceof RangeError && /call stack/i.test(String(err.message ?? ''))
    return {
      status: isStackOverflow ? 'interrupted' : 'runtime_error',
      errorCode: isStackOverflow ? 'call_depth_exceeded' : err.code || 'runtime_error',
      errorMessage: err.message || String(err),
      output: undefined,
      elapsedMs,
      mutatedInput: false
    }
  }
}

export function runNativeExportOnInput(
  progOrSource,
  inputArgs,
  {
    entryName = null,
    maxSteps = 100000,
    maxTimeMs = 250,
    maxOutputBytes = 65536
  } = {}
) {
  let code = ''
  let resolvedEntry = entryName || 'solve'

  if (typeof progOrSource === 'string') {
    const stripped = progOrSource.replace(/\bexport\s+function\s+/g, 'function ')
    code = stripped.includes('__tick(') ? stripped : instrumentRawJsCode(stripped)
  } else {
    const exported = exportProgramToJavaScript(progOrSource, {
      esModule: false,
      readable: true,
      instrumented: true
    })
    if (!exported.ok) {
      return {
        status: exported.reason,
        holes: exported.holes,
        output: undefined,
        stepsUsed: 0,
        elapsedMs: 0,
        mutatedInput: false
      }
    }
    code = exported.code
    resolvedEntry = exported.entryName
  }

  const t0 = performance.now()
  let stepsUsed = 0
  const __tick = () => {
    stepsUsed++
    if (stepsUsed > maxSteps) {
      const e = new Error(`step_budget_exceeded:${maxSteps}`)
      e.code = 'step_budget_exceeded'
      throw e
    }
    if ((stepsUsed & 63) === 0 && performance.now() - t0 > maxTimeMs) {
      const e = new Error(`time_budget_exceeded:${maxTimeMs}ms`)
      e.code = 'time_budget_exceeded'
      throw e
    }
  }

  try {
    const factory = new Function(
      '__tick',
      'fetch',
      'XMLHttpRequest',
      'WebSocket',
      'Worker',
      'process',
      `"use strict";\n${code}\nreturn ${resolvedEntry};`
    )
    const fn = factory(__tick, undefined, undefined, undefined, undefined, undefined)
    const snapshotBefore = deepCloneValue(inputArgs)
    const liveInputs = deepCloneValue(inputArgs)
    const output = fn(...(Array.isArray(liveInputs) ? liveInputs : [liveInputs]))
    const elapsedMs = Number((performance.now() - t0).toFixed(3))
    const mutatedInput = !deepEqualValues(snapshotBefore, liveInputs)
    const serializedOut = formatPreviewValue(output) ?? ''
    if (serializedOut.length > maxOutputBytes) {
      return {
        status: 'interrupted',
        errorCode: 'output_budget_exceeded',
        errorMessage: `Output length ${serializedOut.length} exceeded ${maxOutputBytes} bytes`,
        output: undefined,
        stepsUsed,
        elapsedMs,
        mutatedInput
      }
    }
    return {
      status: 'ok',
      output,
      stepsUsed,
      elapsedMs,
      mutatedInput
    }
  } catch (err) {
    const elapsedMs = Number((performance.now() - t0).toFixed(3))
    const isStackOverflow = err instanceof RangeError && /call stack/i.test(String(err.message ?? ''))
    const interrupted =
      isStackOverflow || err.code === 'step_budget_exceeded' || err.code === 'time_budget_exceeded'
    return {
      status: interrupted ? 'interrupted' : 'runtime_error',
      errorCode: isStackOverflow ? 'call_depth_exceeded' : err.code || 'runtime_error',
      errorMessage: err.message || String(err),
      output: undefined,
      stepsUsed,
      elapsedMs,
      mutatedInput: false
    }
  }
}

// Run Direct SOPLang Wire Execution (`preview.mjs` — PRIMARY runtime, Point B) AND cross-check against
// BOTH Instrumented JS and Clean Human-Readable Standalone JS (`exporter.mjs` — Point C) on visible examples (`@ex.*`),
// producing intermediate expression traces (`@obs.*`) and output mismatch diagnostics (`@mis.*`) for `workingMemory`.
export function runProgramChecks(
  prog,
  examples = [],
  {
    entryFnId = 'fn.1',
    maxSteps = 100000,
    maxTimeMs = 250
  } = {}
) {
  const exportedClean = exportProgramToJavaScript(prog, {
    esModule: true,
    readable: true,
    instrumented: false
  })
  if (!exportedClean.ok) {
    return {
      status: 'incomplete',
      reason: exportedClean.reason,
      holes: exportedClean.holes,
      passedCount: 0,
      failedCount: 0,
      untested: examples.length === 0,
      previewNativeParity: true,
      readableJsParity: true,
      previewNativeDisagreements: [],
      exampleResults: [],
      traces: [],
      mismatches: [],
      exportedCode: ''
    }
  }

  if (!examples.length) {
    return {
      status: 'untested_no_examples',
      holes: [],
      passedCount: 0,
      failedCount: 0,
      untested: true,
      previewNativeParity: true,
      readableJsParity: true,
      previewNativeDisagreements: [],
      exampleResults: [],
      traces: [],
      mismatches: [],
      exportedCode: exportedClean.code
    }
  }

  let passedCount = 0
  let failedCount = 0
  const previewNativeDisagreements = []
  let readableAllMatch = true
  const exampleResults = []
  const traces = []
  const mismatches = []
  const retNode = findReturnNode(prog, entryFnId)

  for (let ei = 0; ei < examples.length; ei++) {
    const ex = examples[ei]
    const inputs = Array.isArray(ex.inputs) ? ex.inputs : [ex.input]
    const expected = ex.output

    // 1. Primary execution: direct SOPLang `js-ir` wire execution (`preview.mjs`)
    const prevRes = previewProgramOnInput(prog, inputs, {entryFnId, maxSteps})
    // 2. Step-budgeted exported JS execution
    const natRes = runNativeExportOnInput(prog, inputs, {maxSteps, maxTimeMs})
    // 3. Clean human-readable standalone JS execution (safe to run without `__tick` whenever neither `prevRes` nor `natRes` was interrupted)
    const cleanRes =
      natRes.status !== 'interrupted' && prevRes.status !== 'interrupted'
        ? runCleanReadableJsStandalone(exportedClean.code, inputs, {entryName: exportedClean.entryName})
        : natRes

    const cleanMatchesInst =
      natRes.status === 'interrupted' ||
      prevRes.status === 'interrupted' ||
      (cleanRes.status === natRes.status &&
        cleanRes.mutatedInput === natRes.mutatedInput &&
        (cleanRes.status !== 'ok' || deepEqualValues(cleanRes.output, natRes.output)))
    if (!cleanMatchesInst) readableAllMatch = false

    const parityOk =
      cleanMatchesInst &&
      (prevRes.status === 'requires_native_execution' ||
        (prevRes.status === natRes.status &&
          (prevRes.status !== 'ok' || deepEqualValues(prevRes.output, natRes.output))))
    if (!parityOk) {
      previewNativeDisagreements.push({
        exampleId: ex.id || `ex.${ei + 1}`,
        previewStatus: prevRes.status,
        nativeStatus: natRes.status,
        cleanReadableStatus: cleanRes.status,
        previewOutput: prevRes.output,
        nativeOutput: natRes.output,
        cleanReadableOutput: cleanRes.output
      })
    }

    // Primary verdict comes from direct SOPLang wire execution (`prevRes`), falling back to `natRes` ONLY for `js.native` wires!
    const primaryRes = prevRes.status === 'requires_native_execution' ? natRes : prevRes
    const passed =
      primaryRes.status === 'ok' &&
      !natRes.mutatedInput &&
      !cleanRes.mutatedInput &&
      deepEqualValues(primaryRes.output, expected)

    if (passed) passedCount++
    else failedCount++

    exampleResults.push({
      exampleId: ex.id || `ex.${ei + 1}`,
      inputs,
      expected,
      previewStatus: prevRes.status,
      previewOutput: prevRes.output,
      nativeStatus: natRes.status,
      nativeOutput: natRes.output,
      cleanReadableStatus: cleanRes.status,
      cleanReadableOutput: cleanRes.output,
      mutatedInput: natRes.mutatedInput || cleanRes.mutatedInput,
      passed,
      parityOk,
      nodeValues: prevRes.topNodeValues
    })

    if ((!passed && mismatches.length < 4) || (ei === 0 && traces.length === 0)) {
      if (!passed) {
        const mismatchInfo = diagnoseValueMismatch(
          primaryRes,
          natRes.mutatedInput || cleanRes.mutatedInput,
          expected,
          retNode?.id ?? 'arg.none',
          mismatches.length + 1
        )
        mismatches.push(mismatchInfo)
      }
      if (traces.length === 0) {
        let obsSeq = 0
        for (const [nodeId, obsVal] of Object.entries(prevRes.topNodeValues ?? {})) {
          if (nodeId === retNode?.id) continue
          obsSeq++
          let relationToExpected = 'intermediate'
          if (deepEqualValues(obsVal, expected)) {
            relationToExpected = 'equals_expected'
          } else if (Array.isArray(obsVal) && !Array.isArray(expected) && obsVal.some(item => deepEqualValues(item, expected))) {
            relationToExpected = 'contains_expected'
          } else if (Array.isArray(obsVal) && Array.isArray(expected) && obsVal.length === expected.length) {
            const rev = [...obsVal].reverse()
            if (deepEqualValues(rev, expected)) relationToExpected = 'reversed_expected'
          }
          traces.push({
            id: `obs.${obsSeq}`,
            exampleId: ex.id || `ex.${ei + 1}`,
            nodeId,
            observedValue: obsVal,
            observedPreview: formatPreviewValue(obsVal),
            valueType: classifyRuntimeType(obsVal),
            relationToExpected
          })
        }
      }
    }
  }

  return {
    status: failedCount === 0 ? 'all_passed' : 'failed',
    holes: [],
    passedCount,
    failedCount,
    untested: false,
    previewNativeParity: previewNativeDisagreements.length === 0,
    readableJsParity: readableAllMatch,
    previewNativeDisagreements,
    exampleResults,
    traces,
    mismatches,
    exportedCode: exportedClean.code
  }
}

function diagnoseValueMismatch(primaryRes, mutatedInput, expected, returnNodeId, seq) {
  if (primaryRes.status !== 'ok') {
    return {
      id: `mis.${seq}`,
      returnNodeId,
      kind: primaryRes.status,
      actualSign: 'error',
      orderHint: 'none',
      actualPreview: primaryRes.errorMessage || primaryRes.status,
      expectedPreview: formatPreviewValue(expected)
    }
  }
  if (mutatedInput) {
    return {
      id: `mis.${seq}`,
      returnNodeId,
      kind: 'input_mutated',
      actualSign: 'mutated',
      orderHint: 'none',
      actualPreview: formatPreviewValue(primaryRes.output),
      expectedPreview: formatPreviewValue(expected)
    }
  }
  const actual = primaryRes.output
  const tAct = classifyRuntimeType(actual)
  const tExp = classifyRuntimeType(expected)
  if (tAct !== tExp && !(tAct.startsWith('type.num') || tAct === 'type.int' ? tExp === 'type.num' || tExp === 'type.int' : false)) {
    return {
      id: `mis.${seq}`,
      returnNodeId,
      kind: 'type_mismatch',
      actualSign: tAct,
      orderHint: 'none',
      actualPreview: formatPreviewValue(actual),
      expectedPreview: formatPreviewValue(expected)
    }
  }
  if ((typeof actual === 'number' || typeof actual === 'bigint') && (typeof expected === 'number' || typeof expected === 'bigint')) {
    const cmp = compareTypedValues(actual, expected)
    return {
      id: `mis.${seq}`,
      returnNodeId,
      kind: 'scalar_mismatch',
      actualSign: cmp < 0 ? 'too_small' : 'too_large',
      orderHint: Number(actual) === -Number(expected) ? 'negated' : 'none',
      actualPreview: formatPreviewValue(actual),
      expectedPreview: formatPreviewValue(expected)
    }
  }
  if (Array.isArray(actual) && Array.isArray(expected)) {
    const sameLen = actual.length === expected.length
    const isReversed = sameLen && actual.length >= 2 && deepEqualValues([...actual].reverse(), expected)
    return {
      id: `mis.${seq}`,
      returnNodeId,
      kind: sameLen ? 'list_elements_mismatch' : 'list_length_mismatch',
      actualSign: actual.length < expected.length ? 'shorter' : actual.length > expected.length ? 'longer' : 'same_len',
      orderHint: isReversed ? 'reversed_order' : 'none',
      actualPreview: formatPreviewValue(actual),
      expectedPreview: formatPreviewValue(expected)
    }
  }
  return {
    id: `mis.${seq}`,
    returnNodeId,
    kind: 'value_mismatch',
    actualSign: typeof actual === 'boolean' ? String(actual) : 'other',
    orderHint: 'none',
    actualPreview: formatPreviewValue(actual),
    expectedPreview: formatPreviewValue(expected)
  }
}
