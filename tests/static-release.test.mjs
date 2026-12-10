import {strict as assert} from 'node:assert';
import {mkdir, mkdtemp, readFile, readdir, rm, writeFile} from 'node:fs/promises';
import {tmpdir} from 'node:os';
import {dirname, join} from 'node:path';
import {test} from 'node:test';
import {buildStaticRelease, publishStaticBoots, releaseAliasPaths, retainPreviousRelease} from '../scripts/release.mjs';

test('release hashes select matching tools and retain only one predecessor', async () => {
  const work = await mkdtemp(join(tmpdir(), 'demo-release-test-'));
  const docs = join(work, 'docs');
  const oldBuild = join(work, 'first'), nextBuild = join(work, 'next');
  const read = file => readFile(file, 'utf8');

  async function populate(build, version) {
    for (const name of releaseAliasPaths) {
      const path = join(build, name);
      await mkdir(dirname(path), {recursive: true});
      await writeFile(path, name === 'agent/tools.mjs' ? 'tools ' + version : name);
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
    for (const name of ['index', 'guide', 'specifications']) {
      await writeFile(join(docs, name + '.html'), '<script src="./style.mjs"></script>' +
        (name === 'index' ? '<script src="./chat.mjs"></script>' : ''));
    }
    await populate(oldBuild, 'first');
    const first = await buildStaticRelease(docs, oldBuild);
    assert.equal(await buildStaticRelease(docs, oldBuild), first);
    await retainPreviousRelease(oldBuild, oldBuild, first);
    await publishStaticBoots(docs, first);
    assert.ok((await read(join(docs, 'index.html'))).includes('./build/web/' + first + '/chat.mjs'));

    await populate(nextBuild, 'second');
    const second = await buildStaticRelease(docs, nextBuild);
    assert.notEqual(first, second);
    await retainPreviousRelease(oldBuild, nextBuild, second);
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
    assert.ok((await read(join(docs, 'guide.html'))).includes('./build/web/' + third + '/style.mjs'));
  } finally {
    await rm(work, {recursive:true, force:true});
  }
});
