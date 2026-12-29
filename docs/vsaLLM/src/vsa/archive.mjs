// Standalone ZIP archive unpacker & packer for vsaLLM policy archives.
// Uses Web standard DecompressionStream / CompressionStream ('deflate-raw') — works
// identically in browsers and Node >= 22 with zero dependencies.
// Strictly forbids shared WebMeet word-table references (e.g. starts162.zip).

const dec = new TextDecoder()
const enc = new TextEncoder()

const FORBIDDEN_ARCHIVES = new Set([
  'starts162.zip',
  'smalltalk.zip',
  'reasoning.zip',
  'rvss.zip',
  'brainvss.zip',
  'candidate.zip'
])

export async function unpack(zipBuffer) {
  const zip =
    zipBuffer instanceof ArrayBuffer
      ? zipBuffer
      : zipBuffer.buffer.slice(zipBuffer.byteOffset, zipBuffer.byteOffset + zipBuffer.byteLength)
  const view = new DataView(zip)
  const result = new Map()
  let p = 0
  while (p + 30 <= zip.byteLength && view.getUint32(p, true) === 0x04034b50) {
    const method = view.getUint16(p + 8, true)
    if (method !== 8 && method !== 0) throw Error('Unsupported ZIP compression method: ' + method)
    const compSize = view.getUint32(p + 18, true)
    const uncompSize = view.getUint32(p + 22, true)
    const nameLen = view.getUint16(p + 26, true)
    const extraLen = view.getUint16(p + 28, true)
    const key = dec.decode(new Uint8Array(zip, p + 30, nameLen))
    const begin = p + 30 + nameLen + extraLen
    const end = begin + compSize
    let content
    if (method === 0) {
      content = zip.slice(begin, end)
    } else {
      const stream = new Blob([zip.slice(begin, end)])
        .stream()
        .pipeThrough(new DecompressionStream('deflate-raw'))
      content = await new Response(stream).arrayBuffer()
    }
    if (content.byteLength !== uncompSize) throw Error('Incomplete archive entry: ' + key)
    result.set(key, key.endsWith('.json') ? JSON.parse(dec.decode(content)) : content)
    p = end
  }
  const manifest = result.get('manifest.json')
  if (!manifest) throw Error('Archive missing manifest.json')
  if (manifest.said?.shared || FORBIDDEN_ARCHIVES.has(String(manifest.said?.from ?? ''))) {
    throw Error('vsaLLM independence violation: archive attempts to borrow an external WebMeet word table')
  }
  if (!result.has('said') || !result.has('vocab.json')) {
    throw Error('vsaLLM archive must carry its own standalone said word table and vocab.json')
  }
  return result
}

const CRC_TABLE = new Uint32Array(256)
for (let i = 0; i < 256; i++) {
  let c = i
  for (let k = 0; k < 8; k++) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1
  CRC_TABLE[i] = c >>> 0
}
function crc32(bytes) {
  let c = 0xffffffff
  for (let i = 0; i < bytes.length; i++) c = CRC_TABLE[(c ^ bytes[i]) & 0xff] ^ (c >>> 8)
  return (c ^ 0xffffffff) >>> 0
}

export async function packArchive(entries) {
  const localParts = []
  const centralParts = []
  let localOffset = 0
  let count = 0

  for (const [name, rawValue] of Object.entries(entries)) {
    const nameBytes = enc.encode(name)
    const rawBytes =
      rawValue instanceof Uint8Array
        ? rawValue
        : rawValue instanceof ArrayBuffer
          ? new Uint8Array(rawValue)
          : ArrayBuffer.isView(rawValue)
            ? new Uint8Array(rawValue.buffer, rawValue.byteOffset, rawValue.byteLength)
            : typeof rawValue === 'string'
              ? enc.encode(rawValue)
              : enc.encode(JSON.stringify(rawValue))

    const compressedBuf = await new Response(
      new Blob([rawBytes]).stream().pipeThrough(new CompressionStream('deflate-raw'))
    ).arrayBuffer()
    const compBytes = new Uint8Array(compressedBuf)
    const checksum = crc32(rawBytes)

    const lh = new Uint8Array(30 + nameBytes.length)
    const lv = new DataView(lh.buffer)
    lv.setUint32(0, 0x04034b50, true)
    lv.setUint16(4, 20, true)
    lv.setUint16(8, 8, true)
    lv.setUint32(14, checksum, true)
    lv.setUint32(18, compBytes.length, true)
    lv.setUint32(22, rawBytes.length, true)
    lv.setUint16(26, nameBytes.length, true)
    lh.set(nameBytes, 30)

    const ch = new Uint8Array(46 + nameBytes.length)
    const cv = new DataView(ch.buffer)
    cv.setUint32(0, 0x02014b50, true)
    cv.setUint16(4, 20, true)
    cv.setUint16(6, 20, true)
    cv.setUint16(10, 8, true)
    cv.setUint32(16, checksum, true)
    cv.setUint32(20, compBytes.length, true)
    cv.setUint32(24, rawBytes.length, true)
    cv.setUint16(28, nameBytes.length, true)
    cv.setUint32(42, localOffset, true)
    ch.set(nameBytes, 46)

    localParts.push(lh, compBytes)
    centralParts.push(ch)
    localOffset += lh.length + compBytes.length
    count++
  }

  let centralSize = 0
  for (const c of centralParts) centralSize += c.length
  const eocd = new Uint8Array(22)
  const ev = new DataView(eocd.buffer)
  ev.setUint32(0, 0x06054b50, true)
  ev.setUint16(8, count, true)
  ev.setUint16(10, count, true)
  ev.setUint32(12, centralSize, true)
  ev.setUint32(16, localOffset, true)

  const total = localOffset + centralSize + eocd.length
  const out = new Uint8Array(total)
  let pos = 0
  for (const part of [...localParts, ...centralParts, eocd]) {
    out.set(part, pos)
    pos += part.length
  }
  return out.buffer
}

// Quantize Float32 weight matrices into vsaLLM's compact int8 + row-scale binary format.
export function quantizeTensors(weightMap) {
  const chunks = []
  const tensors = {}
  let offset = 0
  for (const [key, {shape, data}] of Object.entries(weightMap)) {
    tensors[key] = {offset, shape}
    if (shape.length === 1) {
      const f32 = Float32Array.from(data)
      const bytes = new Uint8Array(f32.buffer)
      chunks.push(bytes)
      offset += bytes.byteLength
    } else {
      const [n, d] = shape
      if ((n * d) % 4 !== 0) throw Error('Row size must align to 4 bytes for ' + key)
      const scales = new Float32Array(n)
      const q = new Int8Array(n * d)
      for (let i = 0; i < n; i++) {
        let maxAbs = 1e-12
        for (let j = 0; j < d; j++) {
          const a = Math.abs(data[i * d + j])
          if (a > maxAbs) maxAbs = a
        }
        const s = maxAbs / 127
        scales[i] = s
        for (let j = 0; j < d; j++) {
          q[i * d + j] = Math.max(-127, Math.min(127, Math.round(data[i * d + j] / s)))
        }
      }
      const sBytes = new Uint8Array(scales.buffer)
      const qBytes = new Uint8Array(q.buffer)
      chunks.push(sBytes, qBytes)
      offset += sBytes.byteLength + qBytes.byteLength
    }
  }
  const body = new Uint8Array(offset)
  let p = 0
  for (const c of chunks) {
    body.set(c, p)
    p += c.byteLength
  }
  return {tensors, body: body.buffer}
}
