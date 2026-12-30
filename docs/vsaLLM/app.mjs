// Minimal single-column chat client for `/nlu-demo/vsaLLM/` (`vsaLLM-proposal.md` §7).
// Zero diagram, zero profile, zero example buttons, zero model selector, zero debug clutter in transcript.
// Optional collapsible "How did you get that?" drawer under each reply exposes selected evidence,
// tool calls, decision origin, and VSA perplexity / resonance margin.

const transcriptEl = document.getElementById('transcript')
const emptyStateEl = document.getElementById('empty-state')
const composerEl = document.getElementById('composer')
const inputEl = document.getElementById('message-input')
const sendBtn = document.getElementById('send-btn')
const newChatBtn = document.getElementById('new-chat-btn')
const statusBadge = document.getElementById('status-badge')

const worker = new Worker(new URL('./worker.mjs', import.meta.url), {type: 'module'})
let ready = false
let busy = false

function updateControls() {
  sendBtn.disabled = !ready || busy || !inputEl.value.trim()
}

function appendBubble(role, text, exchange = null) {
  if (emptyStateEl && emptyStateEl.parentNode === transcriptEl) {
    emptyStateEl.remove()
  }
  const wrap = document.createElement('article')
  wrap.className = `turn ${role}`

  const bubble = document.createElement('div')
  bubble.className = text ? 'bubble' : 'bubble unanswered'
  bubble.textContent = text || '[No reply selected before STOP]'
  wrap.appendChild(bubble)

  if (role === 'assistant' && exchange) {
    wrap.appendChild(renderHowDrawer(exchange))
  }

  transcriptEl.appendChild(wrap)
  transcriptEl.scrollTop = transcriptEl.scrollHeight
  return wrap
}

function renderHowDrawer(exchange) {
  const details = document.createElement('details')
  details.className = 'how-drawer'

  const summary = document.createElement('summary')
  summary.textContent = 'How did you get that?'
  details.appendChild(summary)

  const panel = document.createElement('div')
  panel.className = 'how-panel'

  const addRow = (label, value) => {
    const div = document.createElement('div')
    div.className = 'how-row'
    const strong = document.createElement('strong')
    strong.textContent = label + ': '
    div.appendChild(strong)
    div.appendChild(document.createTextNode(value))
    panel.appendChild(div)
  }

  const prov = exchange.provenance ?? {}
  addRow(
    'Origin',
    `${prov.policyOrigin ?? 'vsaLLM'} · reader=${prov.readerName ?? 'syntacticChunker'} · deduction=${prov.deductionEnabled ? 'on' : 'off'}`
  )

  const calls = exchange.calls ?? []
  const outcomes = exchange.outcomes ?? []
  if (calls.length) {
    const formattedCalls = calls
      .map((c, idx) => {
        const args = Object.entries(c.args ?? {})
          .filter(([, v]) => v && v !== 'arg.none')
          .map(([k, v]) => `${k}=${v}`)
          .join(', ')
        const st = outcomes[idx]?.status ?? 'ok'
        return `${c.type}(${args}) -> ${st}`
      })
      .join(' | ')
    addRow('Selected calls', formattedCalls)
  } else {
    addRow('Selected calls', 'STOP (no tool called)')
  }

  const wmConcs = (exchange.partTraces ?? []).flatMap(p => p.workingMemory?.conclusions ?? [])
  if (wmConcs.length) {
    const ev = wmConcs
      .map(c => `${c.id}: ${c.answer} [${(c.premises ?? []).join('; ')}]`)
      .join(' | ')
    addRow('Working memory evidence', ev)
  }

  if (exchange.citations?.length) {
    addRow('Sources', exchange.citations.join(', '))
  }

  const m = exchange.metrics ?? {}
  addRow(
    'VSA diagnostics',
    `op_ppl=${m.opVsaPerplexity ?? m.vsaPerplexity ?? 1} · slot_ppl=${m.slotVsaPerplexity ?? 1} · ppl=${m.vsaPerplexity ?? 1} · margin=${m.meanResonanceMargin ?? 0} · entropy=${m.cleanupEntropy ?? 0} · coverage=${m.explanatoryCoverage ?? 1} · mdl=${m.totalMdlBits ?? 0} bits`
  )

  const t = exchange.timings ?? {}
  addRow(
    'Latency',
    `reading=${t.readingMs ?? 0}ms · memory=${t.workingMemoryMs ?? 0}ms · decision=${t.decisionMs ?? 0}ms · exec=${t.executionMs ?? 0}ms · total=${t.totalMs ?? 0}ms`
  )

  details.appendChild(panel)
  return details
}

worker.addEventListener('message', event => {
  const msg = event.data ?? {}
  if (msg.type === 'ready') {
    ready = true
    const a = msg.assets ?? {}
    if (a.policyUntrained) {
      statusBadge.textContent = 'Ready (untrained bootstrap policy)'
      statusBadge.classList.add('untrained')
    } else {
      statusBadge.textContent = 'Local model ready'
      statusBadge.classList.remove('untrained')
    }
    updateControls()
    inputEl.focus()
  } else if (msg.type === 'reply') {
    busy = false
    appendBubble('assistant', msg.replyText, msg.exchange)
    updateControls()
    inputEl.focus()
  } else if (msg.type === 'reset-done') {
    busy = false
    transcriptEl.innerHTML = ''
    transcriptEl.appendChild(emptyStateEl)
    updateControls()
    inputEl.focus()
  } else if (msg.type === 'error') {
    busy = false
    appendBubble('assistant', 'Local worker error: ' + String(msg.error ?? 'Unknown error'))
    updateControls()
  }
})

inputEl.addEventListener('input', () => {
  inputEl.style.height = 'auto'
  inputEl.style.height = Math.min(inputEl.scrollHeight, 140) + 'px'
  updateControls()
})

inputEl.addEventListener('keydown', e => {
  if (e.key === 'Enter' && !e.shiftKey) {
    e.preventDefault()
    if (!sendBtn.disabled) composerEl.requestSubmit()
  }
})

composerEl.addEventListener('submit', e => {
  e.preventDefault()
  const text = inputEl.value.trim()
  if (!text || !ready || busy) return
  busy = true
  appendBubble('visitor', text)
  inputEl.value = ''
  inputEl.style.height = 'auto'
  updateControls()
  worker.postMessage({type: 'send', text})
})

newChatBtn.addEventListener('click', () => {
  if (!ready || busy) return
  busy = true
  updateControls()
  worker.postMessage({type: 'reset'})
})

worker.postMessage({type: 'init'})
