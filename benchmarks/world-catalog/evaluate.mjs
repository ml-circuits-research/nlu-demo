// Draw a reproducible, equal-world panel from the source projection and run the actual chat.
import {createHash} from 'node:crypto';
import {readFileSync, readdirSync} from 'node:fs';
import {resolve} from 'node:path';
import {pathToFileURL} from 'node:url';
import {gunzipSync} from 'node:zlib';
import {parseArgs} from 'node:util';

const {values} = parseArgs({options: {
  assets: {type: 'string'},
  compounds: {type: 'boolean', default: false},
  pipeline: {type: 'string'},
  reader: {type: 'string', default: 'rvss'}
}});
const directory = values.assets ?? new URL('../../docs/build/agent/world-catalog/', import.meta.url);
const root = typeof directory === 'string' ? pathToFileURL(resolve(directory) + '/') : directory;
const nodeHost = values.pipeline ? pathToFileURL(resolve(values.pipeline)) : new URL('../../scripts/node-pipeline.mjs', import.meta.url);
const {createNodePipeline} = await import(nodeHost);
const hash = text => createHash('sha256').update('world-sample-20261210\n' + text).digest('hex');
const read = path => JSON.parse(gunzipSync(readFileSync(new URL(path, root))));
const manifest = read('manifest.json.gz');
const selected = new Map();
for (const file of readdirSync(root).filter(f => /^facts-\d+\.json\.gz$/u.test(f))) {
  for (const [id, type, entity, , properties] of read(file)) {
    if (values.compounds && !entity.includes(' ')) continue;
    if (!/^[a-z]+(?: [a-z]+){0,2}$/u.test(entity)) continue;
    const world = manifest.types[type].world;
    for (const [slot, observations] of Object.entries(properties)) {
      if (!/^[a-z]+$/u.test(slot) || observations.length !== 1) continue;
      const [[answers, source, line]] = observations;
      if (answers.length !== 1 || !['string', 'number'].includes(typeof answers[0])) continue;
      const rank = hash((values.compounds ? 'compound-panel-2\n' : '') + id + '\n' + slot);
      if (selected.has(world) && selected.get(world).rank <= rank) continue;
      selected.set(world, {rank, world, entity, slot, expected: String(answers[0]),
        source: manifest.sources[source].path, line});
    }
  }
}

const resources = {readers: new Map()};
const results = [];
try {
  for (const row of [...selected.values()].sort((a,b) => a.world.localeCompare(b.world))) {
    const session = createNodePipeline({resources});
    try {
      const text = 'What is the ' + row.slot + ' of ' + row.entity + '?';
      let reply, stages = [];
      await session.handleTurn({id: 1, reader: values.reader, spell: false, text}, event => {
        if ('answer' in event) reply = event;
        if (event.stage !== undefined) stages[event.stage] = event.summary;
      });
      const cited = (reply.sources ?? []).some(s => String(s.url).includes(row.source + '#L' + row.line));
      const tokens = s => String(s).normalize('NFKC').toLowerCase().match(/[\p{L}\p{N}]+/gu) ?? [];
      const expected = tokens(row.expected);
      const response = tokens(reply.answer);
      const contains = expected.length > 0 && response.some((_, i) => expected.every((t, j) => response[i+j] === t));
      results.push({...row, question: text, answer: reply.answer, sources: reply.sources, stages, contains, cited});
    } finally { await session.close(); }
  }
} finally {
  await resources.factualStore?.close?.();
  for (const reader of resources.readers.values()) await reader.close?.();
}
console.log(JSON.stringify({reader: values.reader, turns: results.length,
  citedAndContains: results.filter(r => r.cited && r.contains).length,
  containsOnly: results.filter(r => r.contains).length, results}, null, 2));
