// Public exports for vsaLLM's standalone VSA layer.
export * from './wires.mjs'
export * from './contract.mjs'
export * from './encoder.mjs'
export * from './tensors.mjs'
export * from './attention.mjs'
export * from './propagation.mjs'
export * from './archive.mjs'
export * from './words.mjs'
export * from './calls.mjs'
export * from './metrics.mjs'
export * from './network.mjs'

import {seed} from './encoder.mjs'
import {packArchive, quantizeTensors} from './archive.mjs'
import {buildWireKeyList} from './network.mjs'

// Deterministic seeded PRNG (Mulberry32) for reproducible bootstrap/smoke-test weight initialization on CPU.
function mulberry32(a) {
  return function () {
    let t = (a += 0x6d2b79f5)
    t = Math.imul(t ^ (t >>> 15), t | 1)
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61)
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296
  }
}

// Build a valid, self-contained vsaLLM archive in memory (with its own vocabulary & quantized word table)
// for fast CPU unit tests or cold-boot smoke verification before a full GPU training run completes.
// Marked explicitly with `untrained: true` in manifest.json so it is NEVER mistaken for a trained model!
export async function buildBootstrapArchive(config, {
  vocab = ['[PAD]', '[UNK]', 'yes', 'no', 'i', 'you', 'what', 'which', 'where', 'when', 'who', 'how'],
  width = 192,
  layers = 2,
  ffWidth = 384,
  rngSeed = 20261229
} = {}) {
  const rng = mulberry32(rngSeed)
  const randMat = (n, d, scale = 0.04) => {
    const arr = new Float32Array(n * d)
    for (let i = 0; i < arr.length; i++) arr[i] = (rng() * 2 - 1) * scale
    return {shape: [n, d], data: arr}
  }
  const ones = n => ({shape: [n], data: new Float32Array(n).fill(1)})
  const zeros = n => ({shape: [n], data: new Float32Array(n)})

  const wireNames = buildWireKeyList(config)
  const roles = wireNames.map(name => seed('r' + JSON.stringify([...name, 0])))

  const weightMap = {
    'messages.weight': randMat(2 * (roles.length + 1), width, 0.02),
    'bundle.weight': randMat(width, config.dim, 0.03),
    'start.weight': ones(width),
    'start.bias': zeros(width),
    'keys.weight': randMat(width, width, 0.04),
    'keys.bias': zeros(width),
    'read.weight': ones(width),
    'read.bias': zeros(width),
    'write.0.weight': randMat(ffWidth, width, 0.04),
    'write.0.bias': zeros(ffWidth),
    'write.2.weight': randMat(config.dim, ffWidth, 0.04),
    'write.2.bias': zeros(config.dim),
    'point.weight': randMat(config.dim, width, 0.04),
    'point.bias': zeros(config.dim)
  }

  for (let l = 0; l < layers; l++) {
    const p = `blocks.${l}.`
    weightMap[p + 'ln1.weight'] = ones(width)
    weightMap[p + 'ln1.bias'] = zeros(width)
    weightMap[p + 'attn.weight'] = randMat(3 * width, width, 0.04)
    weightMap[p + 'attn.bias'] = zeros(3 * width)
    weightMap[p + 'proj.weight'] = randMat(width, width, 0.04)
    weightMap[p + 'proj.bias'] = zeros(width)
    weightMap[p + 'ln2.weight'] = ones(width)
    weightMap[p + 'ln2.bias'] = zeros(width)
    weightMap[p + 'mlp.0.weight'] = randMat(ffWidth, width, 0.04)
    weightMap[p + 'mlp.0.bias'] = zeros(ffWidth)
    weightMap[p + 'mlp.2.weight'] = randMat(width, ffWidth, 0.04)
    weightMap[p + 'mlp.2.bias'] = zeros(width)
  }

  const {tensors, body} = quantizeTensors(weightMap)

  // Own quantized word-meaning table (`said` + `vocab.json`)
  const piecesCount = vocab.length
  const saidBytes = new Uint8Array(piecesCount * (4 + width))
  const scales = new Float32Array(saidBytes.buffer, 0, piecesCount)
  const qVals = new Int8Array(saidBytes.buffer, 4 * piecesCount, piecesCount * width)
  for (let i = 0; i < piecesCount; i++) {
    scales[i] = 0.02
    for (let k = 0; k < width; k++) qVals[i * width + k] = Math.round((rng() * 2 - 1) * 60)
  }

  const manifest = {
    mode: config.mode ?? 'vsaLLM',
    contract: config.contractVersion ?? 'vsaLLM-v1',
    argConditioning: config.argConditioning ?? 'none',
    untrained: true,
    dataset: config.dataset,
    variant: 'twice',
    order: 'links',
    holes: true,
    wires: wireNames,
    roles,
    tensors,
    said: {
      pieces: piecesCount,
      width,
      shared: false,
      inferredSummary: true
    }
  }

  return packArchive({
    'manifest.json': manifest,
    weights: new Uint8Array(body),
    said: saidBytes,
    'vocab.json': vocab
  })
}
