#!/usr/bin/env node
// Qwen3-1.7B-Q8_0 native-thinking baseline runner for cases/vsallm-dev/conversations.jsonl.
//
// - Runs llama-server on an isolated localhost port (default 127.0.0.1:8093) with GPU offload (-ngl 99),
//   native Qwen3 thinking ON (--reasoning on --reasoning-format deepseek), temperature: 0, max_tokens: 8192.
// - Sends ONLY conversation turns (zero system prompts, zero gold answers, zero hints/labels).
// - Strips any <think>...</think> blocks before scoring with score-vsallm-dev.mjs.
// - Writes resumable incremental checkpoints every 25 rows to:
//     nlu-demo/benchmarks/webmeet/results/vsallm-dev/qwen3-1.7b-thinking.predictions.jsonl
//     nlu-demo/benchmarks/webmeet/results/vsallm-dev/qwen3-1.7b-thinking.json
// - Checks pworker queue before starting and at every checkpoint so it yields immediately if any
//   fit_vsallm / vsallm-fit GPU training job is queued or running.
// - Unconditionally terminates llama-server on exit/SIGINT/SIGTERM/errors so the GPU lock is freed.

import {spawn, execFileSync} from 'node:child_process'
import {existsSync, mkdirSync, readFileSync, writeFileSync} from 'node:fs'
import {dirname, join, resolve} from 'node:path'
import {assertNoBannedDatasets, evaluatePredictions} from './score-vsallm-dev.mjs'

const HERE = dirname(resolve(process.argv[1]))
const SOPWORLDS = resolve(HERE, '../../../../..')
const CASES_PATH = join(HERE, 'conversations.jsonl')
const RESULTS_DIR = resolve(HERE, '../../results/vsallm-dev')
const PREDS_PATH = join(RESULTS_DIR, 'qwen3-1.7b-thinking.predictions.jsonl')
const REPORT_PATH = join(RESULTS_DIR, 'qwen3-1.7b-thinking.json')

const LLAMA_SERVER = join(SOPWORLDS, 'local-llm/llama.cpp/build/bin/llama-server')
const MODEL_GGUF = join(SOPWORLDS, 'local-llm/models/small/qwen3-1.7b/Qwen3-1.7B-Q8_0.gguf')
const PWORKER_BIN = join(SOPWORLDS, 'external/Ploinky-Worker/bin/pworker.mjs')
const PWORKER_HOME = join(SOPWORLDS, '.pworker-home')

const HOST = '127.0.0.1'
const PORT = Number(process.env.VSALLM_QWEN_PORT ?? 8093)
const CONCURRENCY = Number(process.env.VSALLM_QWEN_CONCURRENCY ?? 8)
const MAX_TOKENS = 8192
const CHECKPOINT_EVERY = 25
const PER_CONV_TIMEOUT_MS = Number(process.env.VSALLM_QWEN_TIMEOUT_MS ?? 90000)

function stripThink(raw) {
  let s = String(raw ?? '')
  s = s.replace(/<think>[\s\S]*?<\/think>/gi, '')
  if (/<think>/i.test(s)) s = s.split(/<think>/i)[0]
  return s.trim()
}

function activeTrainingJob() {
  try {
    const pg = execFileSync('pgrep', ['-af', 'fit_vsallm\\.py'], {encoding: 'utf8', timeout: 5000}).trim()
    const realLines = pg.split('\n').filter(l => l && !l.includes('pgrep'))
    if (realLines.length > 0) {
      return {id: 'proc', name: realLines[0].slice(0, 80)}
    }
  } catch {}
  try {
    const out = execFileSync(process.execPath, [PWORKER_BIN, 'gpu-job', 'list'], {
      env: {...process.env, PWORKER_HOME},
      encoding: 'utf8',
      timeout: 10000
    })
    const jobs = JSON.parse(out)
    return jobs.find(
      j =>
        j.name !== 'vsallm-dev-qwen3-1.7b-think' &&
        (j.state === 'running' || j.state === 'queued') &&
        /(?:fit[_-]?vsallm|vsallm[_-]?fit|vsallm[_-]?run|try[_-]?vsallm|starts162-policy)/i.test(String(j.name ?? ''))
    )
  } catch {
    return null
  }
}

async function sleep(ms) {
  return new Promise(r => setTimeout(r, ms))
}

async function waitForServerHealth(url, serverProc, timeoutMs = 90000) {
  const t0 = Date.now()
  while (Date.now() - t0 < timeoutMs) {
    if (serverProc.exitCode !== null) {
      throw new Error(`llama-server exited prematurely with code ${serverProc.exitCode}`)
    }
    try {
      const res = await fetch(`${url}/health`)
      if (res.ok) return
    } catch {}
    await sleep(500)
  }
  throw new Error(`Timed out waiting for llama-server health at ${url}/health`)
}

async function inferSingleCase(baseUrl, c) {
  // Strictly send ONLY conversation turns (zero gold, zero rivals, zero hints/labels).
  const messages = c.turns.map(t => ({role: 'user', content: String(t)}))
  const t0 = performance.now()
  try {
    const resp = await fetch(`${baseUrl}/v1/chat/completions`, {
      method: 'POST',
      headers: {'Content-Type': 'application/json'},
      signal: AbortSignal.timeout(PER_CONV_TIMEOUT_MS),
      body: JSON.stringify({
        messages,
        temperature: 0,
        max_tokens: MAX_TOKENS
      })
    })
    if (!resp.ok) {
      const errTxt = await resp.text().catch(() => '')
      throw new Error(`HTTP ${resp.status} on ${c.id}: ${errTxt.slice(0, 200)}`)
    }
    const data = await resp.json()
    const ms = Number((performance.now() - t0).toFixed(1))
    const choice = data?.choices?.[0] ?? {}
    const content = choice?.message?.content ?? ''
    const reply = stripThink(content)
    return {
      id: c.id,
      kind: c.kind,
      reply,
      finishReason: choice?.finish_reason ?? null,
      completionTokens: data?.usage?.completion_tokens ?? null,
      ms
    }
  } catch (err) {
    const ms = Number((performance.now() - t0).toFixed(1))
    if (err?.name === 'TimeoutError' || err?.name === 'AbortError' || /aborted|timeout/i.test(String(err?.message ?? ''))) {
      console.error(`[run-qwen3-1.7b] ${c.id} (${c.kind}) hit ${PER_CONV_TIMEOUT_MS}ms AbortSignal timeout; recording empty/truncated reply cleanly`)
      return {
        id: c.id,
        kind: c.kind,
        reply: '',
        finishReason: `timeout_${Math.round(PER_CONV_TIMEOUT_MS / 1000)}s`,
        completionTokens: null,
        ms
      }
    }
    throw err
  }
}

function saveCheckpoint(cases, predMap, completedCount, partial = false) {
  mkdirSync(RESULTS_DIR, {recursive: true})
  const orderedPreds = []
  for (const c of cases) {
    if (predMap.has(c.id)) orderedPreds.push(predMap.get(c.id))
  }
  writeFileSync(
    PREDS_PATH,
    orderedPreds.map(p => JSON.stringify(p)).join('\n') + (orderedPreds.length ? '\n' : ''),
    'utf8'
  )
  const evalCases = partial ? cases.filter(c => predMap.has(c.id)) : cases
  const scored = evaluatePredictions(evalCases, orderedPreds)
  const report = {
    benchmark: 'vsallm-dev',
    model: 'Qwen3-1.7B-Q8_0.gguf',
    modelPath: MODEL_GGUF,
    runner: 'llama-server',
    settings: {
      temperature: 0,
      maxTokens: MAX_TOKENS,
      perConversationTimeoutMs: PER_CONV_TIMEOUT_MS,
      nativeThinking: true,
      thinkTagsStrippedBeforeScoring: true,
      inputPolicy: 'turns_only_zero_hints_zero_labels',
      parallelSlots: CONCURRENCY
    },
    status: partial ? 'in_progress' : 'completed',
    completedCases: completedCount,
    totalCases: cases.length,
    bannedDatasetsAssertion: 'PASS',
    ...scored
  }
  writeFileSync(REPORT_PATH, JSON.stringify(report, null, 2) + '\n', 'utf8')
  return report
}

async function main() {
  const cases = readFileSync(CASES_PATH, 'utf8')
    .split('\n')
    .map(l => l.trim())
    .filter(Boolean)
    .map(JSON.parse)
  assertNoBannedDatasets(cases, CASES_PATH)
  mkdirSync(RESULTS_DIR, {recursive: true})

  const predMap = new Map()
  if (existsSync(PREDS_PATH)) {
    const existing = readFileSync(PREDS_PATH, 'utf8')
      .split('\n')
      .map(l => l.trim())
      .filter(Boolean)
      .map(JSON.parse)
    for (const p of existing) {
      if (p?.id) predMap.set(p.id, p)
    }
  }

  const remaining = cases.filter(c => !predMap.has(c.id))
  console.log(
    JSON.stringify({
      event: 'start',
      total: cases.length,
      alreadyCompleted: predMap.size,
      remaining: remaining.length,
      progress: predMap.size
    })
  )

  if (remaining.length === 0) {
    const finalRep = saveCheckpoint(cases, predMap, cases.length, false)
    console.log(JSON.stringify({event: 'done', progress: cases.length, overall: finalRep.overall}))
    return
  }

  const trainJob = activeTrainingJob()
  if (trainJob) {
    console.log(
      JSON.stringify({
        event: 'yield_to_training',
        trainingJobId: trainJob.id,
        trainingJobName: trainJob.name,
        progress: predMap.size
      })
    )
    process.exit(75) // Yield cleanly so training gets 100% of GPU
  }

  const serverArgs = [
    '-m', MODEL_GGUF,
    '--host', HOST,
    '--port', String(PORT),
    '-ngl', '99',
    '-np', String(CONCURRENCY),
    '--kv-unified-per-slot', '10240',
    '--reasoning', 'on',
    '--reasoning-format', 'deepseek',
    '--no-webui'
  ]

  const serverProc = spawn(LLAMA_SERVER, serverArgs, {
    stdio: ['ignore', 'ignore', 'pipe']
  })
  let stderrTail = ''
  serverProc.stderr.on('data', chunk => {
    stderrTail = (stderrTail + chunk.toString()).slice(-2000)
  })

  const killServer = () => {
    if (serverProc && serverProc.exitCode === null && !serverProc.killed) {
      try {
        serverProc.kill('SIGTERM')
      } catch {}
      setTimeout(() => {
        try {
          if (serverProc.exitCode === null) serverProc.kill('SIGKILL')
        } catch {}
      }, 1500).unref()
    }
  }

  process.on('exit', killServer)
  process.on('SIGINT', () => {
    killServer()
    process.exit(130)
  })
  process.on('SIGTERM', () => {
    killServer()
    process.exit(143)
  })

  const baseUrl = `http://${HOST}:${PORT}`
  try {
    await waitForServerHealth(baseUrl, serverProc)
    console.log(JSON.stringify({event: 'server_ready', port: PORT, concurrency: CONCURRENCY, progress: predMap.size}))

    // Process in checkpoint waves of 25 rows with CONCURRENCY parallel workers
    for (let waveStart = 0; waveStart < remaining.length; waveStart += CHECKPOINT_EVERY) {
      const tJob = activeTrainingJob()
      if (tJob) {
        saveCheckpoint(cases, predMap, predMap.size, true)
        console.log(
          JSON.stringify({
            event: 'yield_to_training_midrun',
            trainingJobId: tJob.id,
            trainingJobName: tJob.name,
            progress: predMap.size
          })
        )
        killServer()
        process.exit(75)
      }

      const wave = remaining.slice(waveStart, waveStart + CHECKPOINT_EVERY)
      let cursor = 0
      const workers = Array.from({length: Math.min(CONCURRENCY, wave.length)}, async () => {
        while (cursor < wave.length) {
          const item = wave[cursor++]
          const res = await inferSingleCase(baseUrl, item)
          predMap.set(item.id, res)
        }
      })
      await Promise.all(workers)

      const isDone = predMap.size === cases.length
      const rep = saveCheckpoint(cases, predMap, predMap.size, !isDone)
      console.log(
        JSON.stringify({
          event: 'checkpoint',
          progress: predMap.size,
          total: cases.length,
          rightPctSoFar: rep.overall.rightPct,
          medianMsSoFar: rep.overall.medianMs
        })
      )
    }

    const finalRep = saveCheckpoint(cases, predMap, cases.length, false)
    console.log(JSON.stringify({event: 'completed', progress: cases.length, overall: finalRep.overall}))
  } catch (err) {
    console.error('Runner error:', err?.message || err, '\nllama-server stderr tail:', stderrTail)
    if (predMap.size > 0) saveCheckpoint(cases, predMap, predMap.size, true)
    throw err
  } finally {
    killServer()
  }
}

main().catch(err => {
  console.error(err)
  process.exit(1)
})
