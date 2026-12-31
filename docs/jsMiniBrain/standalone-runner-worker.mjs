// Standalone Isolated JavaScript Sandbox Worker (`web-jsminibrain/standalone-runner-worker.mjs`) — Point C.
// Executes ONLY the clean, human-readable exported JavaScript string against the editable I/O test table
// with ZERO imports from `src/jsminibrain/` (`ir.mjs`, `preview.mjs`, `vsa/`, or `reading.mjs`).
// Proves that exported JavaScript runs 100% standalone as ordinary human-readable ES code.

function deepClone(v) {
  if (v === null || v === undefined || typeof v !== 'object') return v
  if (Array.isArray(v)) return v.map(deepClone)
  const out = {}
  for (const [k, val] of Object.entries(v)) out[k] = deepClone(val)
  return out
}

function deepEqual(a, b, floatTol = 1e-7) {
  if (Object.is(a, b)) return true
  if (typeof a === 'bigint' && typeof b === 'number' && Number.isInteger(b)) return a === BigInt(b)
  if (typeof a === 'number' && typeof b === 'bigint' && Number.isInteger(a)) return BigInt(a) === b
  if (typeof a === 'number' && typeof b === 'number') {
    if (Number.isNaN(a) && Number.isNaN(b)) return true
    if (!Number.isFinite(a) || !Number.isFinite(b)) return false
    if (!Number.isInteger(a) || !Number.isInteger(b)) {
      return Math.abs(a - b) <= floatTol * Math.max(1, Math.abs(a), Math.abs(b))
    }
    return a === b
  }
  if (Array.isArray(a) && Array.isArray(b)) {
    if (a.length !== b.length) return false
    for (let i = 0; i < a.length; i++) {
      if (!deepEqual(a[i], b[i], floatTol)) return false
    }
    return true
  }
  if (a && b && typeof a === 'object' && typeof b === 'object' && !Array.isArray(a) && !Array.isArray(b)) {
    const ka = Object.keys(a).sort()
    const kb = Object.keys(b).sort()
    if (ka.length !== kb.length) return false
    for (let i = 0; i < ka.length; i++) {
      if (ka[i] !== kb[i] || !deepEqual(a[ka[i]], b[kb[i]], floatTol)) return false
    }
    return true
  }
  return false
}

function formatVal(v) {
  if (v === undefined) return 'undefined'
  if (typeof v === 'bigint') return `${v.toString()}n`
  try {
    return JSON.stringify(v)
  } catch {
    return String(v)
  }
}

function detectExportedFnName(source, fallback = 'solve') {
  const mExport = /\bexport\s+function\s+([A-Za-z_$][A-Za-z0-9_$]*)\s*\(/.exec(source)
  if (mExport) return mExport[1]
  const allFns = [...source.matchAll(/\bfunction\s+([A-Za-z_$][A-Za-z0-9_$]*)\s*\(/g)]
  if (allFns.length > 0) return allFns[allFns.length - 1][1]
  return fallback
}

self.addEventListener('message', event => {
  const {runId, code, entryName, tests = []} = event.data ?? {}
  const tStart = performance.now()
  try {
    const rawSource = String(code ?? '').trim()
    if (!rawSource || rawSource.startsWith('//')) {
      throw new Error('No exported JavaScript function to execute yet.')
    }
    const targetName = detectExportedFnName(rawSource, entryName || 'solve')
    const runnableBody = rawSource.replace(/\bexport\s+function\s+/g, 'function ')

    const factory = new Function(
      'fetch',
      'XMLHttpRequest',
      'WebSocket',
      'EventSource',
      'Worker',
      'SharedWorker',
      'importScripts',
      `"use strict";\n${runnableBody}\nif (typeof ${targetName} !== "function") {\n  throw new Error("Exported function " + ${JSON.stringify(targetName)} + " was not found.");\n}\nreturn ${targetName};`
    )
    const fn = factory(undefined, undefined, undefined, undefined, undefined, undefined, undefined)

    let passedCount = 0
    let failedCount = 0
    const results = []

    for (let i = 0; i < tests.length; i++) {
      const tc = tests[i]
      const rawInputs = Array.isArray(tc.inputs) ? tc.inputs : [tc.inputs]
      const beforeSnap = deepClone(rawInputs)
      const callArgs = deepClone(rawInputs)
      const t0 = performance.now()
      try {
        const actual = fn(...callArgs)
        const elapsedMs = Number((performance.now() - t0).toFixed(3))
        const mutatedInput = !deepEqual(beforeSnap, callArgs)
        const passed = !mutatedInput && deepEqual(actual, tc.output)
        if (passed) passedCount++
        else failedCount++
        results.push({
          index: i + 1,
          inputsPreview: formatVal(rawInputs),
          expectedPreview: formatVal(tc.output),
          actualPreview: formatVal(actual),
          status: mutatedInput ? 'mutated_input' : 'ok',
          passed,
          elapsedMs
        })
      } catch (err) {
        const elapsedMs = Number((performance.now() - t0).toFixed(3))
        failedCount++
        results.push({
          index: i + 1,
          inputsPreview: formatVal(rawInputs),
          expectedPreview: formatVal(tc.output),
          actualPreview: '—',
          status: 'runtime_error',
          error: err?.message ?? String(err),
          passed: false,
          elapsedMs
        })
      }
    }

    self.postMessage({
      runId,
      ok: true,
      entryName: targetName,
      passedCount,
      failedCount,
      totalElapsedMs: Number((performance.now() - tStart).toFixed(2)),
      results
    })
  } catch (err) {
    self.postMessage({
      runId,
      ok: false,
      error: err?.message ?? String(err),
      totalElapsedMs: Number((performance.now() - tStart).toFixed(2)),
      results: []
    })
  }
})
