// Generate static links at staging time so the menu works before any worker loads.
import assert from 'node:assert/strict'
import {createHash} from 'node:crypto'
import {readFileSync, writeFileSync} from 'node:fs'
import {join} from 'node:path'

const pages = [
  {name: 'Diagrams', path: '', title: 'Draw diagrams and chat', icon: 'M3 3h7v6H3zM14 15h7v6h-7zM10 6h7v6m-3-3 3 3 3-3'},
  {name: 'vsaLLM', path: 'vsaLLM/', title: 'Try conversation and reasoning', icon: 'M5 4h14a2 2 0 0 1 2 2v10a2 2 0 0 1-2 2h-9l-6 4v-4a2 2 0 0 1-2-2V6a2 2 0 0 1 2-2zM7 9h9M7 13h5'},
  {name: 'jsMiniBrain', path: 'jsMiniBrain/', title: 'Generate and repair JavaScript', icon: 'm7 6-6 6 6 6m10-12 6 6-6 6M14 4l-4 16'}
]

export function installDemoNav(directory, current) {
  const page = pages.find(item => item.name === current)
  assert(page, 'Unknown demo page')
  const root = page.path ? '../' : './'
  const file = join(directory, 'index.html')
  const html = readFileSync(file, 'utf8')
  const css = readFileSync(join(import.meta.dirname, '../docs/demo-nav.css'))
  const version = createHash('sha256').update(css).digest('hex').slice(0, 16)
  const style = '<link rel="stylesheet" href="' + root + 'demo-nav.css?v=' + version + '">'
  const links = pages.map(item => {
    const mark = item === page ? ' aria-current="page"' : ''
    const icon = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="' + item.icon + '"/></svg>'
    return '    <a href="' + root + item.path + '" title="' + item.title + '"' + mark + '>' + icon + item.name + '</a>'
  })
  const nav = ['<nav class="demo-nav" aria-label="Demos">', ...links, '  </nav>'].join('\n')
  const anchor = page.path ? '<header class="topbar">' : '<nav><a href="./model-comparison/"'
  assert(html.includes('</head>') && html.includes(anchor), 'Demo header missing')
  assert(!html.includes('class="demo-nav"'), 'Expected a fresh page template')
  if (!page.path) {
    assert.equal(version, 'e2602031980f0317', 'Unexpected demo navigation stylesheet for release 194')
    writeFileSync(join(directory, 'demo-nav.css'), css)
  }
  const indent = html.slice(0, html.indexOf(anchor)).split('\n').at(-1)
  writeFileSync(file, html.replace('</head>', '  ' + style + '\n</head>').replace(anchor, nav + '\n' + indent + anchor))
}
