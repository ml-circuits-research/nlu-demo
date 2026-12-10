// Run with Node.js 22+ and Info-ZIP unzip from any directory.
import {execFileSync} from 'node:child_process';
import {createHash} from 'node:crypto';
import {readFileSync} from 'node:fs';
import {DatabaseSync} from 'node:sqlite';
import manifest from '../docs/build/manifest.mjs';
import {gunzipSync} from 'node:zlib';
import {fileURLToPath} from 'node:url';

const build = fileURLToPath(new URL('../docs/build/', import.meta.url));
const sha = bytes => createHash('sha256').update(bytes).digest('hex');
function canonical(component,name) {
  const digest=manifest[component]?.files?.[name];
  if (!digest) throw Error('The release does not declare '+component+'/'+name);
  const path=build+component+'/'+name, bytes=readFileSync(path);
  if(sha(bytes)!==digest) throw Error('Unexpected bytes for '+component+'/'+name);
  return {path,bytes,digest};
}
const seen = new Set();
const components = [];
const factualDeclarations = {'gtt-knowledge.kb-fact': 0, 'world.fact': 0};
function unzip(args) {
  return execFileSync('unzip', args, {maxBuffer: 64 * 1024 * 1024});
}
function countFile(bytes, bundle, totals) {
  const types = Array.from(bytes.toString().matchAll(/^\s*@\S+[ \t]+(\S+)/gm), m => m[1]);
  totals.wires += types.length;
  const digest = sha(bytes);
  if ((bundle === 'factual-knowledge.zip' || bundle === 'world-facts.zip') && !totals.factFiles?.has(digest)) {
    (totals.factFiles ??= new Set()).add(digest);
    for (const type of types)
      if (Object.hasOwn(factualDeclarations,type)) factualDeclarations[type]++;
  }
  if (seen.has(digest)) return;
  seen.add(digest);
  totals.distinctFileWires += types.length;
}
for (const bundle of Object.keys(manifest.agent.files).filter(name => name.endsWith('.zip')).sort()) {
  const {path}=canonical('agent',bundle);
  const files = unzip(['-Z1',path]).toString().trim().split('\n');
  const totals = {bundle, wires: 0, distinctFileWires: 0};
  for (const member of files.filter(name => name.endsWith('.sop')))
    countFile(unzip(['-p',path,member]), bundle, totals);
  if (totals.wires) {
    const {factFiles,...counts}=totals;
    components.push(counts);
  }
}
const nluAssets = JSON.parse(unzip(['-p', canonical('nlu','soplang-nlu-assets.zip').path, 'assets.json']));
const grammar = {bundle: 'soplang-nlu-assets.zip', wires: 0, distinctFileWires: 0};
for (const [key, source] of nluAssets)
  if (key.startsWith('schema/') || key.endsWith('.sop'))
    countFile(Buffer.from(source), grammar.bundle, grammar);
components.push(grammar);
const dictionary = JSON.parse(unzip(['-p', canonical('agent','lexicon.zip').path, 'manifest.json']));
const encyclopedia = JSON.parse(gunzipSync(canonical('agent','passage-search/manifest.json.gz').bytes));
const worlds = JSON.parse(gunzipSync(canonical('agent','world-catalog/manifest.json.gz').bytes));
const assetNames=Object.keys(manifest.agent.files);
const sqlite=assetNames.filter(name=>name.endsWith('.sqlite')).sort().map(asset=>{
  const raw=canonical('agent',asset);
  const compressed=assetNames.includes(asset+'.gz')?canonical('agent',asset+'.gz'):undefined;
  if(compressed&&sha(gunzipSync(compressed.bytes))!==raw.digest)
    throw Error('The compressed database differs from '+asset);
  const db=new DatabaseSync(raw.path,{readOnly:true});
  try {
    const metadata=Object.fromEntries(db.prepare('SELECT key,value FROM metadata').all().map(row=>[row.key,row.value]));
    const accounting=JSON.parse(metadata.accounting);
    if(asset.startsWith('catalog-facts/')) {
      const count=table=>db.prepare('SELECT count(*) AS n FROM '+table).get().n;
      if(count('entity')!==accounting.entities||count('assertion')!==accounting.assertions)
        throw Error('Mismatched SQLite accounting for '+asset);
      accounting.indexedNameRecordPairs=count('alias');
    }
    return {asset,source:metadata.source??'Schema.org',revision:metadata.revision??metadata.release,
      ...(metadata.sopSha256&&{sourceSopSha256:metadata.sopSha256}),accounting,rawBytes:raw.bytes.length,
      ...(compressed&&{gzipBytes:compressed.bytes.length}),sha256:raw.digest};
  } finally {db.close();}
});
console.log(JSON.stringify({
  revisions:{agent:manifest.agent.revision,nlu:manifest.nlu.revision},
  components,
  wires: components.reduce((n, row) => n + row.wires, 0),
  distinctFileWires: components.reduce((n, row) => n + row.distinctFileWires, 0),
  factualDeclarations,
  sqlite,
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
