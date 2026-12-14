import {strict as assert} from 'node:assert';
import {createHash} from 'node:crypto';
import {mkdir, mkdtemp, readFile, readdir, rm, writeFile} from 'node:fs/promises';
import {tmpdir} from 'node:os';
import {basename, dirname, join} from 'node:path';
import {test} from 'node:test';
import {buildStaticRelease, publishStaticBoots, releaseAliasPaths, retainPreviousRelease} from '../scripts/release.mjs';

test('release hashes select matching tools and retain only one predecessor', async () => {
  const work = await mkdtemp(join(tmpdir(), 'demo-release-test-'));
  const docs = join(work, 'docs');
  const oldBuild = join(work, 'first'), nextBuild = join(work, 'next');
  const read = file => readFile(file, 'utf8');
  const originalReader = await readFile(new URL('../docs/build/nlu/soplang-nlu.mjs', import.meta.url));
  const canonicalReader = 'nlu/soplang-nlu.mjs';
  const sharedArchive = 'nlu/soplang-nlu-assets.zip';
  const archives = releaseAliasPaths.filter(name => name.startsWith('nlu/') && name.endsWith('.zip'));
  const digest = value => createHash('sha256').update(value).digest('hex').slice(0, 24);
  const pathAlias = (path, value) => path.replace(/(\.[^.]+)$/u, '.' + digest(value) + '$1');

  async function readerAssets(build, revision, version) {
    const inventory = JSON.parse(await read(join(build, 'web', revision, 'release-files.json')));
    const module = inventory.aliases.find(path => /^nlu\/soplang-nlu\.[a-f0-9]+\.mjs$/u.test(path));
    const text = await read(join(build, module));
    assert.equal(module, pathAlias(canonicalReader, text));
    const archived = [];
    assert.equal(archives.length, 4);
    for (const path of archives) {
      const bytes = path === sharedArchive ? version : path;
      const alias = pathAlias(path, bytes);
      assert.ok(inventory.aliases.includes(alias));
      assert.ok(text.includes('"./' + basename(alias) + '"') || text.includes("'./" + basename(alias) + "'"));
      assert.ok(!text.includes('"./' + basename(path) + '"') && !text.includes("'./" + basename(path) + "'"));
      assert.equal(await read(join(build, alias)), bytes);
      archived.push(alias);
    }
    return {module, archived};
  }

  async function populate(build, version) {
    for (const name of releaseAliasPaths) {
      const path = join(build, name);
      await mkdir(dirname(path), {recursive: true});
      const content = name === canonicalReader ? originalReader :
        name === sharedArchive ? version : name === 'agent/tools.mjs' ? 'tools ' + version : name;
      await writeFile(path, content);
    }
    const chunk = 'chunks/release-' + version + '.mjs';
    await mkdir(join(build, 'agent/chunks'), {recursive: true});
    await writeFile(join(build, 'agent', chunk), version);
    await writeFile(join(build, 'manifest.mjs'),
      'export default ' + JSON.stringify({agent:{files:{[chunk]:version}}}) + ';\n');
  }
  try {
    await mkdir(docs);
    await writeFile(join(docs, 'chat.mjs'), 'import "./build-paths.mjs";');
    await writeFile(join(docs, 'settings.mjs'), 'import "./chat-preferences.mjs";');
    for (const name of ['index', 'guide', 'specifications', 'settings']) {
      await writeFile(join(docs, name + '.html'), '<script src="./style.mjs"></script>' +
        (name === 'index' ? '<script src="./chat.mjs"></script>' : name === 'settings'
          ? '<script src="./settings.mjs"></script>' : ''));
    }
    await populate(oldBuild, 'first');
    const first = await buildStaticRelease(docs, oldBuild);
    assert.equal(await buildStaticRelease(docs, oldBuild), first);
    await retainPreviousRelease(oldBuild, oldBuild, first);
    const firstReader = await readerAssets(oldBuild, first, 'first');
    assert.deepEqual(await readFile(join(oldBuild, canonicalReader)), originalReader);
    await publishStaticBoots(docs, first);
    assert.ok((await read(join(docs, 'index.html'))).includes('./build/web/' + first + '/chat.mjs'));

    await populate(nextBuild, 'second');
    const second = await buildStaticRelease(docs, nextBuild);
    assert.notEqual(first, second);
    const secondReader = await readerAssets(nextBuild, second, 'second');
    assert.notEqual(firstReader.module, secondReader.module);
    assert.deepEqual(await readFile(join(nextBuild, canonicalReader)), originalReader);
    assert.equal(await read(join(nextBuild, sharedArchive)), 'second');
    await retainPreviousRelease(oldBuild, nextBuild, second);
    assert.deepEqual(await readerAssets(nextBuild, first, 'first'), firstReader);
    const snapshot = join(nextBuild, 'web', first);
    const inventory = JSON.parse(await read(join(snapshot, 'release-files.json')));
    const previousTools = inventory.aliases.find(path => /^agent\/tools\.[a-f0-9]+\.mjs$/u.test(path));
    assert.equal(await read(join(nextBuild, previousTools)), 'tools first');
    assert.equal(await read(join(nextBuild, 'agent/chunks/release-first.mjs')), 'first');
    await publishStaticBoots(docs, second);

    await writeFile(join(docs, 'chat.mjs'), 'import "./build-paths.mjs"; // third revision');
    const third = await buildStaticRelease(docs, nextBuild);
    await retainPreviousRelease(nextBuild, nextBuild, third);
    await publishStaticBoots(docs, third);
    assert.deepEqual((await readdir(join(nextBuild, 'web'))).sort(), [second, third, 'releases.json'].sort());
    await assert.rejects(read(join(nextBuild, previousTools)), {code:'ENOENT'});
    await assert.rejects(read(join(nextBuild, firstReader.module)), {code:'ENOENT'});
    await assert.rejects(read(join(nextBuild, pathAlias(sharedArchive, 'first'))), {code:'ENOENT'});
    assert.deepEqual(await readerAssets(nextBuild, third, 'second'), secondReader);
    assert.ok((await read(join(docs, 'guide.html'))).includes('./build/web/' + third + '/style.mjs'));
    assert.ok((await read(join(docs, 'settings.html'))).includes('./build/web/' + third + '/settings.mjs'));
  } finally {
    await rm(work, {recursive:true, force:true});
  }
});
