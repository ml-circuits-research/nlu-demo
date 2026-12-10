// Stage a complete set of sibling build outputs before replacing the public copy.
import {execFileSync} from 'node:child_process';
import {
  stat,
  cp,
  mkdir,
  mkdtemp,
  readFile,
  readdir,
  rename,
  rm,
  writeFile
} from 'node:fs/promises';
import {dirname, join, resolve} from 'node:path';
import {fileURLToPath} from 'node:url';
import {createHash} from 'node:crypto';
const root = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const components = [
  [
    'spell',
    'symbolic-spell',
    'dist/browser',
    ['symbolic-spell.mjs', 'spell-assets.zip']
  ],
  [
    'nlu',
    'soplang-nlu',
    'portableLib/dist',
    [
      'soplang-nlu.mjs',
      'rvss.zip',
      'brainvss.zip',
      'soplang-nlu-assets.zip',
      'goal-heads.zip'
    ]
  ],
  [
    'agent',
    'goal-to-tool',
    'dist',
    [
      'runtime.mjs',
      'knowledge.mjs',
      'tools.mjs',
      'passage-qa.mjs',
      'passage-qa-assets.zip',
      'conversation-tools.zip',
      'conversation-knowledge.zip',
      'factual-knowledge.zip',
      'world-facts.zip',
      'lexicon.zip',
      'intuition-relevance-v3.zip',
      'intuition-graph.mjs',
      'intuition-graph.zip',
      'proof-example.zip',
      'sql-wasm-browser.wasm'
    ]
  ]
];
const temp = await mkdtemp(join(root, '.sync-'));
const target = join(root, 'docs', 'build');
const manifest = {};
async function inventory(dir, base = '') {
  const files = {};
  for (const entry of (await readdir(dir, {withFileTypes: true})).sort((a, b) =>
    a.name.localeCompare(b.name)
  )) {
    const name = base + entry.name;
    if (entry.isDirectory())
      Object.assign(files, await inventory(join(dir, entry.name), name + '/'));
    else
      files[name] = createHash('sha256')
        .update(await readFile(join(dir, entry.name)))
        .digest('hex');
  }
  return files;
}
try {
  for (const [name, repo, out, required] of components) {
    const checkout = join(root, '..', repo),
      dir = join(checkout, out);
    for (const file of required) {
      const info = await stat(join(dir, file));
      if (!info.isFile() || !info.size)
        throw Error('Empty or missing build artifact: ' + join(dir, file));
    }
    const staged = join(temp, 'build', name);
    await mkdir(staged, {recursive: true});
    for (const file of required) await cp(join(dir, file), join(staged, file));
    if (name === 'agent') {
      for (const folder of ['chunks', 'passage-search', 'world-catalog'])
        await cp(join(dir, folder), join(staged, folder), {recursive: true});
      const grammar = join(checkout, 'skills', 'source-dialogue-grammar', 'grammar');
      const grammarTarget = join(staged, 'source-dialogue-grammar');
      await mkdir(grammarTarget);
      for (const filename of await readdir(grammar))
        if (filename.endsWith('.sop')) await cp(join(grammar, filename), join(grammarTarget, filename));
    }
    manifest[name] = {
      repo,
      revision: execFileSync('git', ['rev-parse', 'HEAD'], {
        cwd: checkout,
        encoding: 'utf8'
      }).trim(),
      files: await inventory(staged)
    };
  }
  await writeFile(
    join(temp, 'build', 'manifest.mjs'),
    'export default ' + JSON.stringify(manifest, null, 2) + ';\n'
  );
  await mkdir(dirname(target), {recursive: true});
  let previous = false;
  try {
    await rename(target, join(temp, 'previous'));
    previous = true;
  } catch (e) {
    if (e.code !== 'ENOENT') throw e;
  }
  try {
    await rename(join(temp, 'build'), target);
  } catch (e) {
    if (previous) await rename(join(temp, 'previous'), target);
    throw e;
  }
  console.log('Updated ' + target);
} finally {
  await rm(temp, {recursive: true, force: true});
}
