// Read only recorded outcomes and the locked board annotations. No model invocation.
import assert from 'node:assert/strict'
import {readFileSync, writeFileSync, existsSync} from 'node:fs'
import {cases, board} from '../clutter.mjs'
import {digest, fixtures} from '../clutter-meta.mjs'

const folder = new URL('../../../results/context/exchanges/', import.meta.url)
const partial = process.argv.includes('--partial')
const types = {
  colour: 'tool.draw-set', shape: 'tool.draw-set', rename: 'tool.draw-rename',
  connect: 'tool.draw-arrow', grow: 'tool.draw-scale', shrink: 'tool.draw-scale'
}
function compare(c, row) {
  assert.equal(c.id, row.id)
  assert.equal(c.group, row.group)
  for (const [field, value] of Object.entries(fixtures)) assert.equal(row[field], value)
  const start = board(c)
  assert.equal(digest(start), row.before)
  const ids = new Map(start.objects.map(o => [o.label, o.id]))
  const edits = c.expected
  assert(edits.length === 1 || edits.length === 2)
  // Both independent edits may arrive in either order. Use a single matching
  // permutation for all fields so a call cannot satisfy two edits.
  let orders = row.calls.length === edits.length ? [row.calls] : []
  if (edits.length === 2 && orders.length) orders.push([...row.calls].reverse())
  const match = test => {
    orders = orders.filter(order => edits.every((e, i) => test(e, order[i])))
    return orders.length > 0
  }
  const tools = match((e, call) => call.type === types[e.op])
  const fields = match(({op}, {args}) => {
    if (op === 'colour' || op === 'shape') return args.property === 'p.' + op
    if (op === 'grow' || op === 'shrink') return args.direction === 'p.' + op
    return true
  })
  const targets = match(({op, target, value}, {args}) => {
    assert(ids.has(target))
    if (op === 'connect') {
      assert(ids.has(value))
      return args.from === ids.get(target) && args.to === ids.get(value)
    }
    return args.target === ids.get(target)
  })
  return {tools, fields, targets, exact: row.pass}
}

const text = [
  '# How often did the policy point to the requested object?',
  '',
  'Exploratory analysis of saved [drawing cases](../../../cases/context/clutter/requests.jsonl). '
  + 'All cases start on six-node boards without preceding chat. Differences among full-world '
  + 'inputs on this panel therefore reflect training differences. No model reads this analysis.',
  '',
  'Tools requires exactly one direct call per requested edit and the expected tool types. '
  + 'Fields also requires the right colour or shape property, or the correct resize direction. '
  + 'Targets also requires the named objects, including both ordered endpoints of each arrow. '
  + 'Two edits can appear in either order. These counts include rejected attempts. Exact is the '
  + 'unchanged final-world grade. A different valid sequence can pass that grade.',
  ''
]
const details = {}
for (const [section, count] of [['single', 250], ['pair', 50]]) {
  text.push(section === 'single' ? '## One edit per message' : '## Two edits in one message', '',
    '| Model | Cases | Tools | Fields | Targets | Exact |', '|---|---:|---:|---:|---:|---:|')
  for (const [mode,variant] of [['toolVSS','sum'], ['wireVSS','copied']]) {
    for (const n of [1, 5, 4, 2, 3]) {
      const name = mode + '-input' + n + '-' + variant
      const file = new URL(name + '/diagram.jsonl', folder)
      if (partial && !existsSync(file)) continue
      const lines = readFileSync(file, 'utf8').trimEnd().split('\n')
      if (partial && lines.length < cases.length) continue
      assert.equal(lines.length, cases.length)
      const rows = lines.map(JSON.parse)
      const selected = cases.flatMap((c,i) => {
        if ((section === 'pair') !== (c.group === 'pair')) return []
        assert.equal(rows[i].mode, mode)
        assert.equal(rows[i].condition, 'input' + n)
        return [{id:c.id, ...compare(c,rows[i])}]
      })
      assert.equal(selected.length, count)
      const result = details[name] ??= {}
      result[section] = selected
      const totals = ['tools','fields','targets','exact'].map(k => selected.filter(r => r[k]).length)
      text.push('| [' + name + '](' + name + '/diagram.jsonl) | ' + count + ' | ' + totals.join(' | ') + ' |')
    }
  }
  text.push('')
}
text.push('[Per-case checks](drawing-arguments.json) · [Counting code](../../../scripts/context/exchanges/drawing-arguments.mjs)', '')
if (partial) console.log(text.join('\n'))
else for (const [ext, content] of [['md', text.join('\n')], ['json', JSON.stringify(details) + '\n']]) {
  const path = new URL('drawing-arguments.' + ext, folder)
  if (process.argv.includes('--check')) assert.equal(readFileSync(path, 'utf8'), content)
  else writeFileSync(path, content, {flag:'wx'})
}
