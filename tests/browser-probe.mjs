async function send(path, body) {
  const response = await fetch(path, {
    method: 'POST',
    headers: {'Content-Type': 'application/json'},
    body: JSON.stringify(body),
  })
  if (!response.ok) throw Error('Benchmark host returned ' + response.status)
}

function exchange(worker, input, timeoutMs) {
  return new Promise(resolve => {
    const stages = [], statuses = [], started = performance.now()
    const finish = output => {
      clearTimeout(timer)
      worker.removeEventListener('message', message)
      worker.removeEventListener('error', error)
      resolve({...output, stages, statuses, ms: performance.now() - started})
    }
    const error = event => finish({failed: true, transportError: event.message || 'Worker crashed'})
    const message = ({data}) => {
      if (data.id !== input.id) return
      if (data.stage !== undefined) stages[data.stage] = data
      if (data.status) statuses.push(data.status)
      if ('answer' in data) finish({answer: data.answer, failed: Boolean(data.failed)})
    }
    const timer = setTimeout(() => finish({failed: true, transportError: 'Worker timed out'}), timeoutMs)
    worker.addEventListener('message', message)
    worker.addEventListener('error', error)
    worker.postMessage(input)
  })
}

try {
  const {readers, scenarios, timeoutMs} = await fetch('./fixtures').then(r => r.json())
  for (const reader of readers) {
    for (const scenario of scenarios) {
      const worker = new Worker(new URL('../pipeline.mjs', import.meta.url), {type: 'module'})
      try {
        for (const [i, turn] of scenario.turns.entries()) {
          const output = await exchange(worker, {id: i + 1, reader, spell: Boolean(turn.spell), text: turn.text, readingText: scenario.readingText}, timeoutMs)
          await send('./record', {reader, scenario: scenario.id, turn: i, ...output})
          if (output.transportError) break
        }
      } finally {
        worker.terminate()
      }
    }
  }
  await send('./complete', {ok: true})
} catch (error) {
  await send('./complete', {ok: false, error: error.stack || String(error)})
}
