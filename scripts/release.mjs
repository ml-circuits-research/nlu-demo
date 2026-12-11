import {createHash} from 'node:crypto';
import {copyFile, mkdir, readFile, readdir, rename, rm, writeFile} from 'node:fs/promises';
import {basename, dirname, extname, join, resolve} from 'node:path';
import {fileURLToPath} from 'node:url';

const root = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const sha = content => createHash('sha256').update(content).digest('hex');
const htmlEntries = {
  'index.html': ['style', 'chat'],
  'guide.html': ['style'],
  'settings.html': ['style', 'settings'],
  'specifications.html': ['style'],
};
const nluModule = 'nlu/soplang-nlu.mjs';
const nluArchives = ['soplang-nlu-assets.zip', 'brainvss.zip', 'rvss.zip', 'goal-heads.zip']
  .map(name => 'nlu/' + name);
export const releaseAliasPaths = Object.freeze([
  'manifest.mjs',
  'spell/symbolic-spell.mjs', nluModule, ...nluArchives,
  'agent/runtime.mjs', 'agent/tools.mjs', 'agent/knowledge.mjs', 'agent/passage-qa.mjs',
  'agent/intuition-graph.mjs', 'agent/conversation-tools.zip', 'agent/conversation-knowledge.zip',
  'agent/factual-knowledge.zip', 'agent/world-facts.zip', 'agent/lexicon.zip', 'agent/proof-example.zip',
  'agent/intuition-relevance-v3.zip', 'agent/intuition-graph.zip', 'agent/sql-wasm-browser.wasm',
]);

const inventoryName = 'release-files.json';
const stateName = 'releases.json';
const isRevision = value => typeof value === 'string' && /^[a-f0-9]{24}$/u.test(value);
async function readJson(path, fallback) {
  try {
    return JSON.parse(await readFile(path, 'utf8'));
  } catch (error) {
    if (error.code !== 'ENOENT') throw error;
    return fallback;
  }
}

async function copyAlias(build, path, body) {
  body ??= await readFile(join(build, path));
  const ext = extname(path);
  const target = path.slice(0, -ext.length) + '.' + sha(body).slice(0, 24) + ext;
  await writeFile(join(build, target), body);
  return [path, target];
}

export async function buildStaticRelease(docs, build) {
  const contents = new Map();
  for (const name of (await readdir(docs)).sort()) {
    if (name.endsWith('.mjs')) contents.set(name, await readFile(join(docs, name)));
  }

  const table = Object.fromEntries(await Promise.all(
    releaseAliasPaths.filter(path => path !== nluModule).map(path => copyAlias(build, path))
  ));
  // Pin the module to its archived default dependencies before hashing the module.
  // The canonical portable distribution and the source manifest keep their original bytes.
  let reader = await readFile(join(build, nluModule), 'utf8');
  for (const path of nluArchives) {
    const from = './' + basename(path), to = './' + basename(table[path]);
    const original = reader;
    for (const quote of ['"', "'"])
      reader = reader.replaceAll(quote + from + quote, quote + to + quote);
    if (reader === original) throw Error('Missing default archive URL in reader module: ' + from);
  }
  const [, readerAlias] = await copyAlias(build, nluModule, reader);
  table[nluModule] = readerAlias;
  contents.set('build-paths.mjs',
    'const files = new Map(' + JSON.stringify(Object.entries(table), null, 2) + ');\n' +
    "export const asset = path => new URL('../../' + (files.get(path) ?? path), import.meta.url);\n");
  // Include asset bindings and every host-side module in the address of the module graph.
  const revision = sha(JSON.stringify([...contents].map(([name, content]) => [name, sha(content)]))).slice(0, 24);
  const snapshot = join(build, 'web', revision);
  await mkdir(snapshot, {recursive: true});
  await Promise.all([...contents].map(([name, content]) => writeFile(join(snapshot, name), content)));
  const manifest = (await readFile(join(build, 'manifest.mjs'), 'utf8')).trim();
  const packages = JSON.parse(manifest.replace(/^export default /u, '').replace(/;$/u, ''));
  const chunks = Object.keys(packages.agent.files).filter(name => name.startsWith('chunks/')).sort()
    .map(name => 'agent/' + name);
  await writeFile(join(snapshot, inventoryName),
    JSON.stringify({aliases: Object.values(table), chunks}, null, 2) + '\n');
  return revision;
}

export async function retainPreviousRelease(previousBuild, build, revision) {
  const previousWeb = join(previousBuild, 'web'), web = join(build, 'web');
  const state = await readJson(join(previousWeb, stateName), {});
  const predecessor = state.current === revision ? state.previous : state.current;
  const previous = isRevision(predecessor) && predecessor !== revision ? predecessor : null;
  const retain = new Set([revision, previous]);
  const all = (await readdir(previousWeb, {withFileTypes: true}).catch(error => {
    if (error.code !== 'ENOENT') throw error;
    return [];
  })).filter(entry => entry.isDirectory() && isRevision(entry.name)).map(entry => entry.name);
  if (previous && previousBuild !== build) {
    const from = join(previousWeb, previous), to = join(web, previous);
    const inventory = await readJson(join(from, inventoryName));
    await mkdir(to, {recursive: true});
    for (const name of await readdir(from)) await copyFile(join(from, name), join(to, name));
    for (const name of [...inventory.aliases, ...inventory.chunks])
      await copyFile(join(previousBuild, name), join(build, name));
  } else if (previousBuild === build) {
    const liveFiles = new Set();
    for (const name of [...retain].filter(Boolean)) {
      const inventory = await readJson(join(web, name, inventoryName));
      for (const file of inventory.aliases) liveFiles.add(file);
    }
    for (const expired of all.filter(name => !retain.has(name))) {
      const folder = join(web, expired);
      const inventory = await readJson(join(folder, inventoryName), {aliases: []});
      for (const file of inventory.aliases.filter(name => !liveFiles.has(name)))
        await rm(join(build, file), {force: true});
      await rm(folder, {recursive: true, force: true});
    }
  }
  await writeFile(join(web, stateName), JSON.stringify({current: revision, previous}) + '\n');
}

export async function publishStaticBoots(docs, revision) {
  for (const [name, modules] of Object.entries(htmlEntries)) {
    const path = join(docs, name);
    const original = await readFile(path, 'utf8');
    let html = original;
    for (const entry of modules) {
      const script = new RegExp('src="\\./(?:build/web/[a-f0-9]+/)?' + entry + '\\.mjs"', 'gu');
      if ([...html.matchAll(script)].length !== 1) throw Error('Expected a single ' + entry + ' boot in ' + name);
      html = html.replace(script, 'src="./build/web/' + revision + '/' + entry + '.mjs"');
    }
    if (html !== original) {
      const temporary = path + '.new';
      await writeFile(temporary, html);
      await rename(temporary, path);
    }
  }
}

// Leave previous snapshots available during host-only refreshes in the same checkout.
if (process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  const docs = join(root, 'docs');
  const build = join(docs, 'build');
  const revision = await buildStaticRelease(docs, build);
  await retainPreviousRelease(build, build, revision);
  await publishStaticBoots(docs, revision);
  console.log('Built static release ' + revision);
}
