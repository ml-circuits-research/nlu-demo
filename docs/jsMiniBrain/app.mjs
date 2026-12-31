// Standalone Browser Workspace UI for `/nlu-demo/jsMiniBrain/` (`web-jsminibrain/app.mjs`) — Point B & C.
// Features:
//  1. Preset gallery + free prompt + editable function signature & I/O test table (`@ex.*`)
//  2. Clean Human-Readable JavaScript pane (copyable, editable, downloadable `.mjs`)
//  3. "Run JavaScript Independently" button executing the clean JavaScript standalone inside
//     `standalone-runner-worker.mjs` (zero SOPLang runtime imports, hard wall-clock timeout safeguard)
//  4. SOPLang `js-ir` Wires & Self-Repair Trace pane (live `@*` wires + direct SOPLang wire values,
//     raw `.sop` circuit, retrieved `k-js` algorithm cards, and autonomous `check -> repair -> submit` trace).

const statusBadge = document.getElementById('status-badge')
const assetBadge = document.getElementById('asset-badge')
const parityBadge = document.getElementById('parity-badge')
const standaloneBadge = document.getElementById('standalone-badge')
const resetBtn = document.getElementById('reset-btn')
const presetGallery = document.getElementById('preset-gallery')
const chatLog = document.getElementById('chat-log')
const requestForm = document.getElementById('request-form')
const fnNameInput = document.getElementById('fn-name-input')
const fnParamsInput = document.getElementById('fn-params-input')
const requestInput = document.getElementById('request-input')
const sendBtn = document.getElementById('send-btn')
const addExampleBtn = document.getElementById('add-example-btn')
const examplesList = document.getElementById('examples-list')

const copyJsBtn = document.getElementById('copy-js-btn')
const downloadJsBtn = document.getElementById('download-js-btn')
const runIndependentBtn = document.getElementById('run-independent-btn')
const codeView = document.getElementById('code-view')
const standaloneView = document.getElementById('standalone-view')

const tabWiresBtn = document.getElementById('tab-wires-btn')
const tabSopBtn = document.getElementById('tab-sop-btn')
const tabKbBtn = document.getElementById('tab-kb-btn')
const wiresPane = document.getElementById('wires-pane')
const sopPane = document.getElementById('sop-pane')
const kbPane = document.getElementById('kb-pane')
const checksSummary = document.getElementById('checks-summary')
const wiresTableWrap = document.getElementById('wires-table-wrap')
const kbCards = document.getElementById('kb-cards')
const decisionsList = document.getElementById('decisions-list')
const evidenceDetail = document.getElementById('evidence-detail')

const PRESETS = [
  {
    id: 'second-largest',
    title: 'Second Largest Distinct',
    exportName: 'secondLargest',
    params: 'nums',
    prompt:
      'Write a function that returns the second largest distinct number in nums, or null when fewer than two distinct values exist.',
    examples: [
      {inputs: '[[4, 9, 2, 9, 7]]', output: '7'},
      {inputs: '[[6, 6]]', output: 'null'},
      {inputs: '[[10, 20, 30]]', output: '20'}
    ]
  },
  {
    id: 'repair-sort-dir',
    title: 'Self-Repair: Wrong Sort Order',
    isRepair: true,
    exportName: 'secondLargest',
    params: 'nums',
    prompt:
      'Check the current program against the examples and repair the sort direction so it returns the second largest distinct number.',
    examples: [
      {inputs: '[[4, 9, 2, 9, 7]]', output: '7'},
      {inputs: '[[10, 20, 30]]', output: '20'}
    ],
    setupCalls: [
      {type: 'tool.js-fn-def', args: {kind: 'fnkind.entry', returnType: 'type.any'}},
      {type: 'tool.js-param-add', args: {fn: 'fn.1', hint: 'arg.none', ptype: 'type.list'}},
      {type: 'tool.js-node-add', args: {fn: 'fn.1', op: 'op.group_unique', a: 'var.1', b: 'arg.none', c: 'arg.none'}},
      // Buggy operator: `op.order_asc` instead of `op.order_desc`!
      {type: 'tool.js-node-add', args: {fn: 'fn.1', op: 'op.order_asc', a: 'node.1', b: 'arg.none', c: 'arg.none'}},
      {type: 'tool.js-node-add', args: {fn: 'fn.1', op: 'op.select_at', a: 'node.2', b: 'const.1', c: 'const.null'}},
      {type: 'tool.js-node-add', args: {fn: 'fn.1', op: 'op.return', a: 'node.3', b: 'arg.none', c: 'arg.none'}}
    ]
  },
  {
    id: 'sum-even',
    title: 'Sum Even Numbers',
    exportName: 'sumEven',
    params: 'nums',
    prompt: 'Return the sum of all even integers in nums.',
    examples: [
      {inputs: '[[1, 2, 3, 4, 6]]', output: '12'},
      {inputs: '[[3, 5, 7]]', output: '0'}
    ]
  },
  {
    id: 'euclidean-gcd',
    title: 'Greatest Common Divisor',
    exportName: 'computeGcd',
    params: 'a, b',
    prompt: 'Return the greatest common divisor of integers a and b.',
    examples: [
      {inputs: '[48, 18]', output: '6'},
      {inputs: '[35, 14]', output: '7'},
      {inputs: '[17, 13]', output: '1'}
    ]
  },
  {
    id: 'clean-words',
    title: 'Normalize & Split Words',
    exportName: 'normalizeWords',
    params: 'text',
    prompt: 'Trim whitespace, convert text to lowercase, and split on spaces.',
    examples: [
      {inputs: '["  Hello World  "]', output: '["hello","world"]'},
      {inputs: '["SOPLang Wires"]', output: '["soplang","wires"]'}
    ]
  },
  {
    id: 'repair-comparator',
    title: 'Self-Repair: Threshold Off-by-One',
    isRepair: true,
    exportName: 'isAtLeastLimit',
    params: 'value, limit',
    prompt: 'Run checks and fix the comparison operator so it returns true when value is greater than or equal to limit.',
    examples: [
      {inputs: '[10, 10]', output: 'true'},
      {inputs: '[8, 10]', output: 'false'},
      {inputs: '[12, 10]', output: 'true'}
    ],
    setupCalls: [
      {type: 'tool.js-fn-def', args: {kind: 'fnkind.entry', returnType: 'type.bool'}},
      {type: 'tool.js-param-add', args: {fn: 'fn.1', hint: 'arg.none', ptype: 'type.num'}},
      {type: 'tool.js-param-add', args: {fn: 'fn.1', hint: 'arg.none', ptype: 'type.num'}},
      // Buggy operator: strict `op.cmp_gt` fails boundary `[10, 10] -> false` vs expected `true`!
      {type: 'tool.js-node-add', args: {fn: 'fn.1', op: 'op.cmp_gt', a: 'var.1', b: 'var.2', c: 'arg.none'}},
      {type: 'tool.js-node-add', args: {fn: 'fn.1', op: 'op.return', a: 'node.1', b: 'arg.none', c: 'arg.none'}}
    ]
  }
]

const worker = new Worker(new URL('./worker.mjs', import.meta.url), {type: 'module'})

let latestSopText = '# Canonical SOPLang js-ir circuit (.sop) appears here.'
let latestExchange = null
let runSeq = 0

function escapeHtml(s) {
  return String(s ?? '')
    .replaceAll('&', '&amp;')
    .replaceAll('<', '&lt;')
    .replaceAll('>', '&gt;')
}

function readSignature() {
  const exportName = fnNameInput.value.trim() || 'solve'
  const paramNames = fnParamsInput.value
    .split(',')
    .map(s => s.trim())
    .filter(Boolean)
  return {exportName, paramNames}
}

function createExampleRow(inputsJson = '[[4, 9, 2, 9, 7]]', outputJson = '7') {
  const row = document.createElement('div')
  row.className = 'example-row'

  const inBox = document.createElement('input')
  inBox.type = 'text'
  inBox.value = inputsJson
  inBox.placeholder = 'Args JSON array, e.g. [[4, 9, 2]]'

  const outBox = document.createElement('input')
  outBox.type = 'text'
  outBox.value = outputJson
  outBox.placeholder = 'Expected JSON, e.g. 7'

  const triggerRecheck = () => {
    worker.postMessage({
      type: 'recheck',
      examples: readEditorExamples(),
      signature: readSignature()
    })
  }
  inBox.addEventListener('change', triggerRecheck)
  outBox.addEventListener('change', triggerRecheck)

  const delBtn = document.createElement('button')
  delBtn.type = 'button'
  delBtn.className = 'btn small'
  delBtn.textContent = '×'
  delBtn.title = 'Remove test row'
  delBtn.addEventListener('click', () => {
    row.remove()
    triggerRecheck()
  })

  row.append(inBox, outBox, delBtn)
  examplesList.appendChild(row)
}

function readEditorExamples() {
  const out = []
  const rows = examplesList.querySelectorAll('.example-row')
  for (const row of rows) {
    const inputs = row.querySelectorAll('input')
    const inRaw = inputs[0]?.value?.trim() ?? ''
    const outRaw = inputs[1]?.value?.trim() ?? ''
    if (!inRaw) continue
    try {
      const parsedIn = JSON.parse(inRaw)
      const parsedOut = outRaw ? JSON.parse(outRaw) : null
      out.push({
        inputs: Array.isArray(parsedIn) ? parsedIn : [parsedIn],
        output: parsedOut
      })
    } catch {}
  }
  return out
}

function appendChatBubble(role, text) {
  const hint = chatLog.querySelector('.empty-hint')
  if (hint) hint.remove()
  const div = document.createElement('div')
  div.className = `msg ${role}`
  div.textContent = text
  chatLog.appendChild(div)
  chatLog.scrollTop = chatLog.scrollHeight
}

function switchRightTab(tab) {
  tabWiresBtn.classList.toggle('active', tab === 'wires')
  tabSopBtn.classList.toggle('active', tab === 'sop')
  tabKbBtn.classList.toggle('active', tab === 'kb')
  wiresPane.classList.toggle('hidden', tab !== 'wires')
  sopPane.classList.toggle('hidden', tab !== 'sop')
  kbPane.classList.toggle('hidden', tab !== 'kb')
}

function renderWiresAndChecks(lastCheck, wireRows = []) {
  if (!lastCheck) {
    parityBadge.textContent = 'SOPLang ↔ JS: —'
    parityBadge.className = 'badge neutral'
    checksSummary.textContent = 'No SOPLang wire execution yet.'
  } else {
    const allParity = Boolean(lastCheck.previewNativeParity && (lastCheck.readableJsParity ?? true))
    parityBadge.textContent = allParity ? 'SOPLang ↔ JS: 100% 3-Way Match' : 'SOPLang ↔ JS: Diverged'
    parityBadge.className = `badge ${allParity ? 'ok' : 'err'}`
    const misText =
      Array.isArray(lastCheck.mismatches) && lastCheck.mismatches.length > 0
        ? ` · Counterexample (${lastCheck.mismatches[0].kind}): observed ${lastCheck.mismatches[0].actualPreview} vs expected ${lastCheck.mismatches[0].expectedPreview}`
        : ''
    checksSummary.textContent = `Direct SOPLang check: ${lastCheck.status} (${lastCheck.passedCount ?? 0} passed, ${lastCheck.failedCount ?? 0} failed)${misText}`
  }

  if (!wireRows.length) {
    wiresTableWrap.innerHTML =
      '<div class="empty-hint">Live <code>@fn.*</code>, <code>@var.*</code>, and <code>@node.*</code> wires with direct SOPLang evaluated values appear here.</div>'
    return
  }

  const rowsHtml = wireRows
    .map(
      w =>
        `<tr><td><code>${escapeHtml(w.handle)}</code></td><td>${escapeHtml(w.wireType)}</td><td>${escapeHtml(w.detail)}</td><td><code>${escapeHtml(w.valuePreview)}</code></td><td>${escapeHtml(w.relation)}</td></tr>`
    )
    .join('')
  wiresTableWrap.innerHTML = `<table class="trace-table"><thead><tr><th>Wire</th><th>Type</th><th>SOPLang Slots</th><th>Direct Wire Value</th><th>Role</th></tr></thead><tbody>${rowsHtml}</tbody></table>`
}

function renderKbCards(exchange) {
  const recs = exchange?.workingMemory?.retrievedRecords ?? []
  if (!recs.length) {
    kbCards.innerHTML = '<div class="empty-hint">No <code>k-js</code> records retrieved for this turn.</div>'
    return
  }
  kbCards.innerHTML = recs
    .map(
      r =>
        `<div class="kb-card"><strong><code>${escapeHtml(r.id)}</code></strong> (${escapeHtml(r.type)}) · <em>${escapeHtml(r.fields?.name || r.fields?.api || '')}</em><br/><span>Source: ${escapeHtml(r.fields?.source || 'k-js')} · Trigger: ${escapeHtml(r.promptedBy || 'retrieval')}</span></div>`
    )
    .join('')
}

function classifyStepClass(d) {
  const t = d?.call?.type || ''
  if (t === 'tool.js-run-checks') return 'step-check'
  if (
    t === 'tool.js-replace-op' ||
    t === 'tool.js-replace-arg' ||
    t === 'tool.js-wrap-branch' ||
    t === 'tool.js-delete-node'
  ) {
    return 'step-repair'
  }
  if (t === 'tool.js-submit') return 'step-submit'
  return ''
}

function renderDecisionsPane(exchange) {
  decisionsList.innerHTML = ''
  renderKbCards(exchange)
  const decs = exchange?.decisions ?? []
  const outs = exchange?.outcomes ?? []
  decs.forEach((d, idx) => {
    const li = document.createElement('li')
    const cls = classifyStepClass(d)
    if (cls) li.classList.add(cls)
    const out = outs[idx]
    let suffix = `(${d.latencyMs}ms)`
    if (d.call?.type === 'tool.js-run-checks' && out) {
      suffix = `→ ${out.checkStatus} [${out.passedCount}/${(out.passedCount ?? 0) + (out.failedCount ?? 0)}] (${d.latencyMs}ms)`
    } else if (out?.createdId) {
      suffix = `→ @${out.createdId} (${d.latencyMs}ms)`
    } else if (out?.editedId) {
      suffix = `→ repaired @${out.editedId} (${d.latencyMs}ms)`
    }
    const label = d.stop
      ? `STOP (${d.latencyMs}ms)`
      : d.call
        ? `${d.call.type} ${JSON.stringify(d.call.args)} ${suffix}`
        : `incomplete (${d.latencyMs}ms)`
    li.textContent = label
    li.addEventListener('click', () => {
      for (const el of decisionsList.querySelectorAll('li')) el.classList.remove('selected')
      li.classList.add('selected')
      showDecisionEvidence(exchange, idx)
    })
    decisionsList.appendChild(li)
  })
  if (decs.length > 0) {
    decisionsList.querySelector('li')?.classList.add('selected')
    showDecisionEvidence(exchange, 0)
  }
}

function showDecisionEvidence(exchange, idx) {
  const dec = exchange?.decisions?.[idx] ?? null
  const out = exchange?.outcomes?.[idx] ?? null
  const payload = {
    decision: dec,
    outcome: out,
    readingCodeSpans: (exchange?.reading?.codeSpans ?? []).map(s => ({
      spanId: s.spanId,
      kind: s.kind,
      raw: s.raw,
      role: s.syntacticRole,
      preserved: s.excludedOrPreserved
    })),
    retrievedKbRecords: (exchange?.workingMemory?.retrievedRecords ?? []).map(r => ({
      id: r.id,
      type: r.type,
      promptedBy: r.promptedBy,
      source: r.fields?.source
    })),
    deductions: exchange?.workingMemory?.deductions ?? [],
    ambiguities: exchange?.workingMemory?.ambiguities ?? []
  }
  evidenceDetail.textContent = JSON.stringify(payload, null, 2)
}

// Execute clean human-readable JavaScript completely independently inside `standalone-runner-worker.mjs`
// (dedicated isolated Worker with zero SOPLang runtime imports + 1500 ms wall-clock termination safeguard).
function runJavaScriptIndependently() {
  const jsSource = codeView.value
  const tests = readEditorExamples()
  const sig = readSignature()
  const myRunId = ++runSeq

  standaloneBadge.textContent = 'Standalone JS: Running…'
  standaloneBadge.className = 'badge pending'
  runIndependentBtn.disabled = true

  const sandbox = new Worker(new URL('./standalone-runner-worker.mjs', import.meta.url), {type: 'module'})
  let settled = false

  const timer = setTimeout(() => {
    if (settled) return
    settled = true
    sandbox.terminate()
    runIndependentBtn.disabled = false
    standaloneBadge.textContent = 'Standalone JS: Timed Out (1.5s)'
    standaloneBadge.className = 'badge err'
    standaloneView.innerHTML =
      '<div class="pill-fail">Standalone Worker terminated after 1,500 ms wall-clock timeout (possible infinite loop).</div>'
  }, 1500)

  sandbox.addEventListener('message', event => {
    if (settled) return
    const res = event.data ?? {}
    if (res.runId !== myRunId) return
    settled = true
    clearTimeout(timer)
    sandbox.terminate()
    runIndependentBtn.disabled = false

    if (!res.ok) {
      standaloneBadge.textContent = 'Standalone JS: Syntax/Load Error'
      standaloneBadge.className = 'badge err'
      standaloneView.innerHTML = `<div class="pill-fail">Error: ${escapeHtml(res.error)}</div>`
      return
    }

    const allPass = res.failedCount === 0 && res.results.length > 0
    standaloneBadge.textContent = allPass
      ? `Standalone JS: ${res.passedCount}/${res.results.length} Passed (${res.totalElapsedMs}ms)`
      : `Standalone JS: ${res.passedCount}/${res.results.length} Passed, ${res.failedCount} Failed`
    standaloneBadge.className = `badge ${allPass ? 'ok' : res.results.length === 0 ? 'warn' : 'err'}`

    if (res.results.length === 0) {
      standaloneView.innerHTML = '<div class="empty-hint">Add at least one row in the I/O Test Table to execute standalone checks.</div>'
      return
    }

    const rows = res.results
      .map(r => {
        const badge = r.passed
          ? '<span class="pill-pass">PASS</span>'
          : `<span class="pill-fail">FAIL${r.error ? ` (${escapeHtml(r.error)})` : ''}</span>`
        return `<tr><td>#${r.index}</td><td><code>${escapeHtml(r.inputsPreview)}</code></td><td><code>${escapeHtml(r.actualPreview)}</code></td><td><code>${escapeHtml(r.expectedPreview)}</code></td><td>${badge}</td><td>${r.elapsedMs}ms</td></tr>`
      })
      .join('')
    standaloneView.innerHTML =
      `<div>Executed standalone <code>${escapeHtml(res.entryName)}(...)</code> in isolated Worker (${res.totalElapsedMs}ms total):</div>` +
      `<table class="trace-table"><thead><tr><th>#</th><th>Inputs</th><th>Standalone JS Return</th><th>Expected</th><th>Result</th><th>Time</th></tr></thead><tbody>${rows}</tbody></table>`
  })

  sandbox.postMessage({
    runId: myRunId,
    code: jsSource,
    entryName: sig.exportName,
    tests
  })
}

function loadPreset(preset, chipEl = null) {
  for (const el of presetGallery.querySelectorAll('.preset-chip')) el.classList.remove('active')
  if (chipEl) chipEl.classList.add('active')

  fnNameInput.value = preset.exportName
  fnParamsInput.value = preset.params
  requestInput.value = preset.prompt
  examplesList.innerHTML = ''
  for (const ex of preset.examples) {
    createExampleRow(ex.inputs, ex.output)
  }

  standaloneBadge.textContent = 'Standalone JS: —'
  standaloneBadge.className = 'badge neutral'
  standaloneView.innerHTML =
    '<div class="empty-hint">Click <strong>▶ Run JavaScript Independently</strong> to run the exported JavaScript standalone in an isolated Worker.</div>'

  if (preset.setupCalls) {
    chatLog.innerHTML = ''
    appendChatBubble(
      'policy',
      `Seeded buggy draft for ${preset.exportName}(${preset.params}) — notice the failing check in Column 3. Click "Synthesize / Repair" to watch autonomous self-repair!`
    )
    worker.postMessage({
      type: 'seed-draft',
      text: preset.prompt,
      examples: readEditorExamples(),
      signature: readSignature(),
      setupCalls: preset.setupCalls
    })
  } else {
    worker.postMessage({type: 'reset', signature: readSignature()})
  }
}

function buildPresetGallery() {
  presetGallery.innerHTML = ''
  PRESETS.forEach((p, idx) => {
    const btn = document.createElement('button')
    btn.type = 'button'
    btn.className = `preset-chip${p.isRepair ? ' repair-chip' : ''}${idx === 0 ? ' active' : ''}`
    btn.textContent = p.title
    btn.addEventListener('click', () => loadPreset(p, btn))
    presetGallery.appendChild(btn)
  })
}

tabWiresBtn.addEventListener('click', () => switchRightTab('wires'))
tabSopBtn.addEventListener('click', () => switchRightTab('sop'))
tabKbBtn.addEventListener('click', () => switchRightTab('kb'))

copyJsBtn.addEventListener('click', async () => {
  try {
    await navigator.clipboard.writeText(codeView.value)
    copyJsBtn.textContent = 'Copied!'
    setTimeout(() => {
      copyJsBtn.textContent = 'Copy .js'
    }, 1200)
  } catch {}
})

downloadJsBtn.addEventListener('click', () => {
  const sig = readSignature()
  const blob = new Blob([codeView.value], {type: 'text/javascript;charset=utf-8'})
  const url = URL.createObjectURL(blob)
  const a = document.createElement('a')
  a.href = url
  a.download = `${sig.exportName || 'solution'}.mjs`
  a.click()
  URL.revokeObjectURL(url)
})

runIndependentBtn.addEventListener('click', runJavaScriptIndependently)
addExampleBtn.addEventListener('click', () => createExampleRow('', ''))

fnNameInput.addEventListener('change', () => {
  worker.postMessage({type: 'recheck', examples: readEditorExamples(), signature: readSignature()})
})
fnParamsInput.addEventListener('change', () => {
  worker.postMessage({type: 'recheck', examples: readEditorExamples(), signature: readSignature()})
})

requestForm.addEventListener('submit', ev => {
  ev.preventDefault()
  const text = requestInput.value.trim()
  if (!text) return
  sendBtn.disabled = true
  appendChatBubble('visitor', text)
  worker.postMessage({
    type: 'send',
    text,
    examples: readEditorExamples(),
    signature: readSignature()
  })
})

resetBtn.addEventListener('click', () => {
  worker.postMessage({type: 'reset', signature: readSignature()})
})

worker.addEventListener('message', event => {
  const msg = event.data ?? {}
  if (msg.type === 'ready') {
    const a = msg.assets
    statusBadge.textContent = a.untrained ? 'Ready (Bootstrap Untrained Archive)' : 'Ready (Trained jsMiniBrain)'
    statusBadge.className = `badge ${a.untrained ? 'warn' : 'ok'}`
    assetBadge.textContent = `${a.contractVersion} · ${(a.policyBytes / 1024).toFixed(0)} KB · ${a.kbRecords} k-js records`
  } else if (msg.type === 'turn-result') {
    sendBtn.disabled = false
    latestExchange = msg.exchange
    appendChatBubble('policy', msg.replyText)
    codeView.value = msg.cleanJsCode || '// Program incomplete (no exportable body yet).'
    latestSopText = msg.sopCircuit || '# Empty SOPLang js-ir circuit.'
    sopPane.textContent = latestSopText
    renderWiresAndChecks(msg.exchange.lastCheck, msg.wireRows ?? [])
    renderDecisionsPane(msg.exchange)
    if (msg.cleanJsCode && !msg.cleanJsCode.startsWith('//')) {
      runJavaScriptIndependently()
    }
  } else if (msg.type === 'draft-seeded') {
    codeView.value = msg.cleanJsCode || '// Seeded draft.'
    latestSopText = msg.sopCircuit || '# Empty SOPLang js-ir circuit.'
    sopPane.textContent = latestSopText
    renderWiresAndChecks(msg.lastCheck, msg.wireRows ?? [])
    decisionsList.innerHTML = ''
    runJavaScriptIndependently()
  } else if (msg.type === 'recheck-result') {
    if (msg.cleanJsCode) codeView.value = msg.cleanJsCode
    if (msg.sopCircuit) {
      latestSopText = msg.sopCircuit
      sopPane.textContent = latestSopText
    }
    renderWiresAndChecks(msg.lastCheck, msg.wireRows ?? [])
  } else if (msg.type === 'reset-done') {
    chatLog.innerHTML = '<div class="empty-hint">Project reset. Pick a preset or enter a request below.</div>'
    codeView.value = '// Clean human-readable JavaScript appears here when synthesized or edited.'
    latestSopText = '# Canonical SOPLang js-ir circuit (.sop) appears here.'
    sopPane.textContent = latestSopText
    latestExchange = null
    renderWiresAndChecks(null, [])
    decisionsList.innerHTML = ''
    kbCards.innerHTML = ''
    evidenceDetail.textContent = 'Project reset.'
  } else if (msg.type === 'error') {
    sendBtn.disabled = false
    statusBadge.textContent = 'Worker Error'
    statusBadge.className = 'badge err'
    appendChatBubble('policy', `Error: ${msg.error}`)
  }
})

buildPresetGallery()
loadPreset(PRESETS[0], presetGallery.querySelector('.preset-chip'))
worker.postMessage({type: 'init'})
