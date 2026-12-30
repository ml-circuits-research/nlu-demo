// Dedicated Browser Web Worker for `/nlu-demo/vsaLLM/` (`vsaLLM-proposal.md` §7).
// Loads ONLY vsaLLM's own standalone archive (`./assets/vsallm.zip`), `syntacticChunker`
// (`./assets/chunker-i8.sc.gz`), optional `./assets/kernels.wasm`, and `./assets/commonsense.json.gz`.
// Uses the exact same `createCognitiveSession` entry point as `eval/harness.mjs`.
// NEVER loads `starts162.zip`, `smalltalk.zip`, `reasoning.zip`, `rvss.zip`, `brainvss.zip`, `toolVSS`, or `wireVSS`!

import {compileVsaLlmMenu} from './src/tools/menu.mjs'
import {createVsaModel, buildBootstrapArchive} from './src/vsa/index.mjs'
import {openSyntaxReader} from './src/cognitive/reading.mjs'
import {createCognitiveSession} from './src/cognitive/loop.mjs'
import {
  createKnowledgeBase,
  createBrowserCatalog,
  loadCommonsense,
  emptyCommonsense
} from './src/kb/index.mjs'

let session = null

async function tryFetchBytes(relUrl) {
  try {
    const res = await fetch(new URL(relUrl, import.meta.url))
    if (!res.ok) return null
    return await res.arrayBuffer()
  } catch {
    return null
  }
}

async function initializeWorker() {
  const config = await compileVsaLlmMenu()
  const [archiveBytes, wasmBytes, chunkerBytes, commonsenseBytes] = await Promise.all([
    tryFetchBytes('./assets/vsallm.zip'),
    tryFetchBytes('./assets/kernels.wasm'),
    tryFetchBytes('./assets/chunker-i8.sc.gz'),
    tryFetchBytes('./assets/commonsense.json.gz')
  ])

  if (!chunkerBytes) {
    throw Error('Missing required syntacticChunker asset (./assets/chunker-i8.sc.gz) — refusing fallback chunker in Chat')
  }
  const effectiveArchive = archiveBytes ?? (await buildBootstrapArchive(config))
  const policy = await createVsaModel({
    archiveBytes: effectiveArchive,
    wasmBytes,
    config
  })
  const reader = await openSyntaxReader(chunkerBytes, {wasm: wasmBytes})
  const cs = commonsenseBytes ? await loadCommonsense(new Uint8Array(commonsenseBytes)) : emptyCommonsense()
  const catalog = createBrowserCatalog({
    commonsense: cs,
    shardBaseUrl: new URL('./assets/knowledge/', import.meta.url).href
  })
  const kb = createKnowledgeBase({commonsense: cs, catalog})

  session = createCognitiveSession({
    policy,
    reader,
    kb,
    config,
    enableDeduction: true
  })
  return session.getAssetReport()
}

self.addEventListener('message', async event => {
  const msg = event.data ?? {}
  try {
    if (msg.type === 'init') {
      const assets = await initializeWorker()
      self.postMessage({type: 'ready', assets})
    } else if (msg.type === 'send') {
      if (!session) await initializeWorker()
      const res = await session.send(msg.text)
      self.postMessage({type: 'reply', replyText: res.replyText, exchange: res.exchange})
    } else if (msg.type === 'reset') {
      if (session) session.reset()
      self.postMessage({type: 'reset-done'})
    }
  } catch (err) {
    self.postMessage({type: 'error', error: err?.message ?? String(err)})
  }
})
