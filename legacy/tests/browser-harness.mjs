import {spawn} from 'node:child_process'
import {createReadStream} from 'node:fs'
import {mkdtemp, rm, stat} from 'node:fs/promises'
import {createServer} from 'node:http'
import {tmpdir} from 'node:os'
import {extname, join, resolve, sep} from 'node:path'
import {fileURLToPath} from 'node:url'

const here = fileURLToPath(new URL('.', import.meta.url))

export async function runBrowser({docs, readers, scenarios, chromePath, noSandbox, timeoutMs = 45000}) {
  const records = []
  const {promise: complete, resolve: finished, reject: rejected} = Promise.withResolvers()
  const mime = {'.mjs': 'text/javascript', '.zip': 'application/zip', '.wasm': 'application/wasm'}
  const html = '<!doctype html><meta charset="utf-8"><link rel="icon" href="data:,"><script type="module" src="./browser-probe.mjs"></script>'
  const server = createServer(async (req, res) => {
    try {
      const path = decodeURIComponent(new URL(req.url, 'http://localhost').pathname)
      if (path === '/__benchmark__/') {
        res.writeHead(200, {'Content-Type': 'text/html'}).end(html)
        return
      }
      if (path === '/__benchmark__/fixtures') {
        res.writeHead(200, {'Content-Type': 'application/json'}).end(JSON.stringify({readers, scenarios, timeoutMs}))
        return
      }
      if (req.method === 'POST' && ['/__benchmark__/record', '/__benchmark__/complete'].includes(path)) {
        const chunks = []
        for await (const chunk of req) chunks.push(chunk)
        const body = JSON.parse(Buffer.concat(chunks))
        if (path.endsWith('/record')) {
          records.push(body)
          if (body.transportError) process.stderr.write(body.reader + ' ' + body.scenario + ': ' + body.transportError + '\n')
        } else if (body.ok) finished()
        else rejected(Error(body.error))
        res.writeHead(204).end()
        return
      }
      const file = path === '/__benchmark__/browser-probe.mjs' ? join(here, 'browser-probe.mjs') : resolve(docs, '.' + path)
      if (!file.startsWith(docs + sep) && file !== join(here, 'browser-probe.mjs')) {
        res.writeHead(404).end()
        return
      }
      const info = await stat(file)
      if (!info.isFile()) {
        res.writeHead(404).end()
        return
      }
      const contentType = mime[extname(file)] ?? 'application/octet-stream'
      res.writeHead(200, {'Content-Type': contentType, 'Content-Length': info.size})
      createReadStream(file).on('error', () => res.destroy()).pipe(res)
    } catch (error) {
      res.writeHead(error.code === 'ENOENT' ? 404 : 500).end()
    }
  })

  const profile = await mkdtemp(join(tmpdir(), 'nlu-demo-benchmark-'))
  let chrome, timer, chromeLog = ''
  try {
    await new Promise((ok, fail) => server.once('error', fail).listen(0, '127.0.0.1', ok))
    chrome = spawn(chromePath, [
      '--headless', '--disable-gpu', '--disable-dev-shm-usage', '--no-first-run',
      ...(noSandbox ? ['--no-sandbox'] : []),
      '--user-data-dir=' + profile,
      'http://127.0.0.1:' + server.address().port + '/__benchmark__/',
    ], {stdio: ['ignore', 'ignore', 'pipe']})
    chrome.stderr.on('data', chunk => { chromeLog = (chromeLog + chunk).slice(-4000) })
    chrome.once('error', rejected)
    chrome.once('exit', code => rejected(Error('Chromium exited before the benchmark completed (code ' + code + ').\n' + chromeLog)))
    timer = setTimeout(() => rejected(Error('Chromium benchmark timed out.\n' + chromeLog)),
      timeoutMs * readers.length * scenarios.reduce((sum, item) => sum + item.turns.length, 1))
    await complete
  } finally {
    clearTimeout(timer)
    if (chrome?.pid && chrome.exitCode === null) {
      const exit = new Promise(ok => chrome.once('exit', ok))
      chrome.kill()
      await exit
    }
    server.closeAllConnections()
    await new Promise(ok => server.close(ok))
    await rm(profile, {recursive: true, force: true, maxRetries: 8, retryDelay: 100})
  }
  return records
}
