// Dedicated Browser Web Worker for `/nlu-demo/jsMiniBrain/` (`jsMiniBrain.md §2 & §9`, Point B & C).
// Strictly loads ONLY jsMiniBrain's own standalone archive (`./assets/jsminibrain.zip`),
// `syntacticChunker` (`./assets/chunker-i8.sc.gz`), optional `./assets/kernels.wasm`,
// and `k-js` SOPLang programming catalogue (`./src/jsminibrain/schemas/k-js/catalog.sop`).
// NEVER loads `vsaLLM`, WebMeet, or external LLM weights!

import {compileJsMiniBrainMenu} from './src/jsminibrain/menu.mjs'
import {createVsaModel, buildBootstrapArchive} from './src/vsa/index.mjs'
import {openSyntaxReader, readProgrammingRequest} from './src/jsminibrain/reading.mjs'
import {createJsMiniBrainSession, executeJsMiniBrainTool} from './src/jsminibrain/loop.mjs'
import {createCodeKnowledgeBase} from './src/jsminibrain/kb-code.mjs'
import {exportProgramToJavaScript} from './src/jsminibrain/exporter.mjs'
import {serializeProgramToSop, registerReadingLiterals} from './src/jsminibrain/ir.mjs'
import {runProgramChecks} from './src/jsminibrain/runner.mjs'

let session = null
let activeReader = null
let activeCodeKb = null
let activeSignature = {exportName: 'solve', paramNames: []}

async function tryFetchBytes(relUrl) {
  try {
    const res = await fetch(new URL(relUrl, import.meta.url))
    if (!res.ok) return null
    return await res.arrayBuffer()
  } catch {
    return null
  }
}

async function tryFetchText(relUrl) {
  try {
    const res = await fetch(new URL(relUrl, import.meta.url))
    if (!res.ok) return ''
    return await res.text()
  } catch {
    return ''
  }
}

function sanitizeIdent(raw, fallback) {
  const cleaned = String(raw ?? '')
    .trim()
    .replace(/[^A-Za-z0-9_$]/g, '')
  if (!cleaned) return fallback
  return /^[0-9]/.test(cleaned) ? `_${cleaned}` : cleaned
}

function applySignatureToProgram(prog, signature) {
  if (!prog) return prog
  const exportName = sanitizeIdent(signature?.exportName, prog.exportName || 'solve')
  const paramNames = Array.isArray(signature?.paramNames)
    ? signature.paramNames.map((p, idx) => sanitizeIdent(p, `arg${idx + 1}`)).filter(Boolean)
    : []
  prog.exportName = exportName
  if (Array.isArray(prog.functions) && prog.functions[0]) {
    prog.functions[0].name = exportName
    const entryFnId = prog.functions[0].id
    const entryParams = (prog.params ?? [])
      .filter(p => p.fnId === entryFnId)
      .sort((a, b) => a.index - b.index)
    for (let i = 0; i < entryParams.length; i++) {
      if (paramNames[i]) entryParams[i].name = paramNames[i]
    }
  }
  return prog
}

function summarizeProgramWires(prog, lastCheck) {
  if (!prog) return []
  const nodeValues = lastCheck?.exampleResults?.[0]?.nodeValues ?? {}
  const traceMap = new Map((lastCheck?.traces ?? []).map(t => [t.nodeId, t]))
  const wires = []

  for (const fn of prog.functions ?? []) {
    wires.push({
      handle: `@${fn.id}`,
      wireType: 'js.fn',
      detail: `kind=${fn.kind} name="${fn.name || prog.exportName}" returnType=${fn.returnType}`,
      valuePreview: '—',
      relation: fn.id === 'fn.1' ? 'entry' : 'helper'
    })
  }
  for (const p of prog.params ?? []) {
    wires.push({
      handle: `@${p.id}`,
      wireType: 'js.param',
      detail: `fn=@${p.fnId} index=${p.index + 1} name="${p.name || ''}" ptype=${p.ptype}`,
      valuePreview: '—',
      relation: 'input'
    })
  }
  for (const [litId, lit] of Object.entries(prog.literals ?? {})) {
    wires.push({
      handle: `@${litId}`,
      wireType: 'js.literal',
      detail: `ptype=${lit.ptype} value=${JSON.stringify(lit.value)}`,
      valuePreview: JSON.stringify(lit.value),
      relation: 'literal'
    })
  }
  for (const n of prog.nodes ?? []) {
    if (n.deleted) continue
    const argsStr = ['a', 'b', 'c']
      .filter(k => n.args?.[k] && n.args[k] !== 'arg.none')
      .map(k => `${k}=@${n.args[k]}`)
      .join(' ')
    const tr = traceMap.get(n.id)
    const hasVal = Object.hasOwn(nodeValues, n.id)
    wires.push({
      handle: `@${n.id}`,
      wireType: 'js.node',
      detail: `fn=@${n.fnId} op=${n.op} ${argsStr}`.trim(),
      valuePreview: tr
        ? tr.observedPreview
        : hasVal
          ? JSON.stringify(nodeValues[n.id])
          : '—',
      relation: tr?.relationToExpected ?? (n.op === 'op.return' ? 'return' : 'evaluated')
    })
  }
  return wires
}

const WORKER_SEARCH_CONFIG = Object.freeze({
  numCandidates: 1,
  maxRepairRounds: 0,
  maxDecisions: 64,
  note: 'Matches evaluate-jsminibrain.mjs K=1, R=0, maxDecisions=64 single-pass config (Astra Review 19 §4).'
})

async function initializeWorker() {
  const config = await compileJsMiniBrainMenu()
  const [archiveBytes, wasmBytes, chunkerBytes, sopCatalogText] = await Promise.all([
    tryFetchBytes('./assets/jsminibrain.zip'),
    tryFetchBytes('./assets/kernels.wasm'),
    tryFetchBytes('./assets/chunker-i8.sc.gz'),
    tryFetchText('./src/jsminibrain/schemas/k-js/catalog.sop')
  ])

  if (!chunkerBytes) {
    throw Error('Missing required syntacticChunker asset (./assets/chunker-i8.sc.gz)')
  }

  const effectiveArchive = archiveBytes ?? (await buildBootstrapArchive(config))
  const policy = await createVsaModel({
    archiveBytes: effectiveArchive,
    wasmBytes,
    config
  })
  activeReader = await openSyntaxReader(chunkerBytes, {wasm: wasmBytes})
  activeCodeKb = createCodeKnowledgeBase({sopText: sopCatalogText})

  session = createJsMiniBrainSession({
    policy,
    reader: activeReader,
    codeKb: activeCodeKb,
    config,
    enableDeduction: true
  })
  return {
    ...session.getAssetReport(),
    searchConfig: WORKER_SEARCH_CONFIG
  }
}

self.addEventListener('message', async event => {
  const msg = event.data ?? {}
  try {
    if (msg.type === 'init') {
      const assets = await initializeWorker()
      self.postMessage({type: 'ready', assets})
    } else if (msg.type === 'send') {
      if (!session) await initializeWorker()
      if (msg.signature) activeSignature = msg.signature
      applySignatureToProgram(session.getState().program, activeSignature)

      const res = await session.send(msg.text, {
        examples: msg.examples ?? [],
        maxDecisions: WORKER_SEARCH_CONFIG.maxDecisions
      })
      const liveProg = applySignatureToProgram(
        res.exchange.finalProgram ?? session.getState().program,
        activeSignature
      )
      applySignatureToProgram(session.getState().program, activeSignature)
      const cleanExp = exportProgramToJavaScript(liveProg, {
        esModule: true,
        readable: true,
        instrumented: false
      })
      const sopText = serializeProgramToSop(liveProg, {reading: res.exchange.reading})
      const wireRows = summarizeProgramWires(liveProg, res.exchange.lastCheck)

      self.postMessage({
        type: 'turn-result',
        replyText: res.replyText,
        cleanJsCode: cleanExp.ok ? cleanExp.code : res.exchange.finalCode,
        entryName: cleanExp.ok ? cleanExp.entryName : activeSignature.exportName || 'solve',
        sopCircuit: sopText,
        wireRows,
        exchange: res.exchange
      })
    } else if (msg.type === 'seed-draft') {
      if (!session) await initializeWorker()
      session.reset()
      if (msg.signature) activeSignature = msg.signature
      const examples = Array.isArray(msg.examples) ? msg.examples : []
      const reading = readProgrammingRequest(msg.text || '', activeReader, {examples})
      let st = session.getState()
      st.examples = examples
      st.program = registerReadingLiterals(st.program, reading)
      applySignatureToProgram(st.program, activeSignature)

      const knownIds = new Set(reading.wires.map(w => w.id))
      let stepIdx = 0
      for (const call of msg.setupCalls ?? []) {
        stepIdx++
        const out = await executeJsMiniBrainTool(call, {
          stepNumber: stepIdx,
          sessionState: st,
          reading,
          workingMemory: {activeExamples: examples},
          codeKb: activeCodeKb,
          knownCircuitIds: knownIds
        })
        st = out.nextSessionState
        for (const w of out.wires) knownIds.add(w.id)
      }
      applySignatureToProgram(st.program, activeSignature)
      session.setState(st)
      const chk = session.setExamples(examples)
      const liveProg = applySignatureToProgram(session.getState().program, activeSignature)
      const cleanExp = exportProgramToJavaScript(liveProg, {
        esModule: true,
        readable: true,
        instrumented: false
      })
      const sopText = serializeProgramToSop(liveProg, {reading})
      self.postMessage({
        type: 'draft-seeded',
        cleanJsCode: cleanExp.ok ? cleanExp.code : '// Draft seeded.',
        entryName: cleanExp.ok ? cleanExp.entryName : activeSignature.exportName || 'solve',
        sopCircuit: sopText,
        lastCheck: chk,
        wireRows: summarizeProgramWires(liveProg, chk)
      })
    } else if (msg.type === 'recheck') {
      if (!session) await initializeWorker()
      if (msg.signature) activeSignature = msg.signature
      applySignatureToProgram(session.getState().program, activeSignature)
      const chk = session.setExamples(msg.examples ?? [])
      const liveProg = applySignatureToProgram(session.getState().program, activeSignature)
      const cleanExp = exportProgramToJavaScript(liveProg, {
        esModule: true,
        readable: true,
        instrumented: false
      })
      const sopText =
        liveProg.functions.length > 0 ? serializeProgramToSop(liveProg) : '# Empty SOPLang js-ir circuit.'
      self.postMessage({
        type: 'recheck-result',
        lastCheck: chk,
        cleanJsCode: cleanExp.ok ? cleanExp.code : '',
        entryName: cleanExp.ok ? cleanExp.entryName : activeSignature.exportName || 'solve',
        sopCircuit: sopText,
        wireRows: summarizeProgramWires(liveProg, chk)
      })
    } else if (msg.type === 'reset') {
      if (session) session.reset()
      if (msg.signature) activeSignature = msg.signature
      self.postMessage({type: 'reset-done'})
    }
  } catch (err) {
    self.postMessage({type: 'error', error: err?.message ?? String(err)})
  }
})
