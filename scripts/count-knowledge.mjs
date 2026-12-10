// Run with Node.js and Info-ZIP unzip from any directory.
import {execFileSync} from 'node:child_process';
import {createHash} from 'node:crypto';
import {readFileSync, readdirSync} from 'node:fs';
import {gunzipSync} from 'node:zlib';
import {fileURLToPath} from 'node:url';

const build = fileURLToPath(new URL('../docs/build/', import.meta.url));
const agent = build + 'agent/';
const seen = new Set();
const components = [];
const factualDeclarations = {'gtt-knowledge.kb-fact': 0, 'world.fact': 0};
function unzip(args) {
  return execFileSync('unzip', args, {maxBuffer: 64 * 1024 * 1024});
}
function countFile(bytes, bundle, totals) {
  const types = Array.from(bytes.toString().matchAll(/^\s*@\S+[ \t]+(\S+)/gm), m => m[1]);
  totals.wires += types.length;
  const digest = createHash('sha256').update(bytes).digest('hex');
  if (seen.has(digest)) return;
  seen.add(digest);
  totals.distinctFileWires += types.length;
  if (bundle === 'factual-knowledge.zip' || bundle === 'world-facts.zip')
    for (const type of types)
      if (Object.hasOwn(factualDeclarations, type)) factualDeclarations[type]++;
}
for (const bundle of readdirSync(agent).filter(name => name.endsWith('.zip')).sort()) {
  const files = unzip(['-Z1', agent + bundle]).toString().trim().split('\n');
  const totals = {bundle, wires: 0, distinctFileWires: 0};
  for (const path of files.filter(name => name.endsWith('.sop')))
    countFile(unzip(['-p', agent + bundle, path]), bundle, totals);
  if (totals.wires) components.push(totals);
}
const nluAssets = JSON.parse(unzip(['-p', build + 'nlu/soplang-nlu-assets.zip', 'assets.json']));
const grammar = {bundle: 'soplang-nlu-assets.zip', wires: 0, distinctFileWires: 0};
for (const [key, source] of nluAssets)
  if (key.startsWith('schema/') || key.endsWith('.sop'))
    countFile(Buffer.from(source), grammar.bundle, grammar);
components.push(grammar);
const dictionary = JSON.parse(unzip(['-p', agent + 'lexicon.zip', 'manifest.json']));
const encyclopedia = JSON.parse(gunzipSync(readFileSync(agent + 'passage-search/manifest.json.gz')));
const worlds = JSON.parse(gunzipSync(readFileSync(agent + 'world-catalog/manifest.json.gz')));
console.log(JSON.stringify({
  components,
  wires: components.reduce((n, row) => n + row.wires, 0),
  distinctFileWires: components.reduce((n, row) => n + row.distinctFileWires, 0),
  factualDeclarations,
  bulkWorldProjection: {
    revision: worlds.revision,
    upstreamWorlds: worlds.statistics.worlds,
    upstreamWires: worlds.statistics.wires,
    representedWorlds: Object.values(worlds.worldReport).filter(row => row.retainedWires > 0).length,
    representedSourceWires: worlds.statistics.retainedWires,
    entities: worlds.statistics.entities,
    values: worlds.statistics.values
  },
  encyclopediaLeads: encyclopedia.articles,
  wordNetHeadwords: dictionary.words,
  wordNetSenses: dictionary.senses
}, null, 2));
