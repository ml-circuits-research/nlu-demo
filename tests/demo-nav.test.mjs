import {test} from 'node:test'
import assert from 'node:assert/strict'
import {createHash} from 'node:crypto'
import {readFile} from 'node:fs/promises'

const root = new URL('../docs/', import.meta.url)
const hash = body => createHash('sha256').update(body).digest('hex')
const routes = ['', 'vsaLLM/', 'jsMiniBrain/']

test('each demo links directly to every demo with the shared style and correct active page', async () => {
  const version = hash(await readFile(new URL('demo-nav.css', root))).slice(0, 16)
  const base = 'https://example.org/nlu-demo/'
  for (const route of routes) {
    const page = new URL(route, root)
    const html = await readFile(new URL('index.html', page))
    const source = html.toString()
    const menus = [...source.matchAll(/<nav class="demo-nav"[^>]*>([\s\S]*?)<\/nav>/g)]
    assert.equal(menus.length, 1)
    const links = [...menus[0][1].matchAll(/<a href="([^"]+)"([^>]*)>/g)]
    const destinations = items => items.map(([, href]) => new URL(href, base + route).href)
    assert.deepEqual(destinations(links), routes.map(path => base + path))
    assert.deepEqual(destinations(links.filter(([, , attrs]) => attrs.includes('aria-current="page"'))), [base + route])
    const css = source.match(/href="([^"]*demo-nav\.css\?v=[a-f0-9]+)"/)
    assert.equal(new URL(css[1], base + route).href, base + 'demo-nav.css?v=' + version)
    if (!route) continue
    const manifest = JSON.parse(await readFile(new URL('stage-manifest.json', page)))
    assert.deepEqual(manifest.files['index.html'], {bytes: html.length, sha256: hash(html)})
    assert.equal(manifest.totalBytes, Object.values(manifest.files).reduce((n, entry) => n + entry.bytes, 0))
  }
})
