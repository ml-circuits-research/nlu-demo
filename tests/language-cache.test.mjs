import assert from 'node:assert/strict';
import {test} from 'node:test';
import {createLanguage} from '../docs/language.mjs';
import {createNodePipeline} from '../scripts/node-pipeline.mjs';

test('exact syntax proposals are reused across open language sessions and released on last close', async () => {
  let calls = 0;
  const resources = {
    readers: new Map([['brainvss', {
      async propose(text) {
        calls++;
        if (text.startsWith('Unread'))
          return {candidates: [], error: 'no syntax'};
        return {candidates: [{sop: [
          '@c syntax.clause form=imperative verb="Name" complement=$n',
          '@n syntax.nominal dependent="the" head="lantern"'
        ].join('\n')}], error: null};
      }
    }]])
  };
  const pipeline = createNodePipeline({resources});
  const first = await createLanguage('brainvss', resources);
  const second = await createLanguage('brainvss', resources);
  try {
    const original = await first.read('Name the lantern.');
    assert.deepEqual(await second.read('Name the lantern.'), original);
    assert.equal(calls, 1);
    await first.close();
    await second.read('Name the lantern.');
    assert.equal(calls, 1);

    await second.read('name the lantern.');
    assert.equal(calls, 2);
    for (let read = 0; read < 2; read++)
      assert.match((await second.read('Unread syntax.')).error, /no syntax/u);
    assert.equal(calls, 4);
  } finally {
    await first.close();
    await second.close();
    await pipeline.close();
  }
  const fresh = await createLanguage('brainvss', resources);
  try {
    await fresh.read('Name the lantern.');
    assert.equal(calls, 5);
  } finally {
    await fresh.close();
  }
});
