import {createHash} from 'node:crypto'
import {readFile, stat, writeFile} from 'node:fs/promises'
import {join} from 'node:path'
import {fileURLToPath, pathToFileURL} from 'node:url'
import {parseArgs} from 'node:util'
import {createNodePipeline} from '../scripts/node-pipeline.mjs'
import {runBrowser} from './browser-harness.mjs'
import {scoreTurn, summarize} from './score.mjs'

const here = fileURLToPath(new URL('.', import.meta.url))
const {values: options} = parseArgs({options: {
  reader: {type: 'string', multiple: true},
  out: {type: 'string'},
  fixtures: {type: 'string'},
  'browser-smoke': {type: 'boolean', default: false},
  chrome: {type: 'string', default: process.env.CHROMIUM ?? 'chromium'},
  'no-sandbox': {type: 'boolean', default: false},
}})
const docs = fileURLToPath(new URL('../docs', import.meta.url))
const readers = options.reader ?? (options['browser-smoke'] ? ['rvss'] : ['rvss', 'brainvss'])
if (readers.some(reader => !['rvss', 'brainvss'].includes(reader))) throw Error('Use --reader rvss or --reader brainvss')
const fixturePaths = options.fixtures ? [options.fixtures] : [
  join(here, 'fixtures/authored.json'),
  join(here, 'fixtures/sgd/scenarios.json'),
]
const fixtures = (await Promise.all(fixturePaths.map(file => readFile(file, 'utf8'))))
  .flatMap(source => JSON.parse(source))
if (options.fixtures && options['browser-smoke']) throw Error('Custom fixtures apply only to the Node benchmark')
const scenarios = options['browser-smoke'] ? [{
  id: 'browser-integration',
  source: 'authored',
  turns: [
    fixtures.find(scenario => scenario.id === 'conversational-bookkeeping').turns[0],
    fixtures.find(scenario => scenario.id === 'calculations-and-context').turns[2],
  ],
}] : fixtures

await Promise.all([
  'pipeline.mjs',
  'build/spell/symbolic-spell.mjs',
  'build/spell/spell-assets.zip',
  'build/nlu/soplang-nlu.mjs',
  'build/agent/runtime.mjs',
  ...readers.map(reader => 'build/nlu/' + reader + '.zip'),
].map(file => stat(join(docs, file))))

async function runNode() {
  const records = []
  const resources = {readers: new Map()}
  try {
    for (const reader of readers) {
      for (const scenario of scenarios) {
        const session = createNodePipeline({resources, workspace: scenario.workspace, history: scenario.history, proof: scenario.proof, readingText: scenario.readingText})
        try {
          for (const [i, turn] of scenario.turns.entries()) {
            const started = performance.now(), stages = [], statuses = []
            let result = {}
            await session.handleTurn({id: i + 1, reader, spell: Boolean(turn.spell), text: turn.text}, data => {
              if (data.stage !== undefined) stages[data.stage] = data
              if (data.status) statuses.push(data.status)
              if ('answer' in data) result = {answer: data.answer, failed: Boolean(data.failed)}
            })
            records.push({reader, scenario: scenario.id, turn: i, ...result, stages, statuses, ms: performance.now() - started})
          }
        } finally {
          await session.close()
        }
        process.stderr.write(reader + ' ' + scenario.id + '\n')
      }
    }
    return records
  } finally {
    await Promise.all([...resources.readers.values()].map(reader => reader.close?.()))
    await resources.spellChecker?.close()
  }
}

const records = options['browser-smoke']
  ? await runBrowser({docs, readers, scenarios, chromePath: options.chrome, noSandbox: options['no-sandbox']})
  : await runNode()

const results = readers.flatMap(reader => scenarios.flatMap(scenario => scenario.turns.map((turn, i) => {
  const output = records.find(row => row.reader === reader && row.scenario === scenario.id && row.turn === i)
  return {reader, scenario: scenario.id, turn: i + 1, source: scenario.source, domain: turn.domain,
    expected: turn.expected.outcome, ...scoreTurn(turn, output)}
})))
const summary = summarize(results)
const runtime = options['browser-smoke'] ? 'Chromium worker' : `Node ${process.version}`
const source = await readFile(join(docs, 'pipeline.mjs'))
const pipelineSha256 = createHash('sha256').update(source).digest('hex')
let build
try {
  build = (await import(pathToFileURL(join(docs, 'build/manifest.mjs')))).default
} catch (error) {
  if (error.code !== 'ERR_MODULE_NOT_FOUND') throw error
}
if (options.out) {
  await writeFile(options.out, JSON.stringify({runtime, pipelineSha256, build, summary, results, records}, null, 2) + '\n')
}
console.log(JSON.stringify(summary, null, 2))
for (const row of results.filter(row => !row.pass)) {
  console.log(row.reader + ' ' + row.scenario + '/' + row.turn + ' expected ' + row.expected + ', observed ' + row.observed)
}

if (options['browser-smoke'] && results.some(row => !row.pass)) {
  process.exitCode = 1
}
