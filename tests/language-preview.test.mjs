import assert from 'node:assert/strict';
import {test} from 'node:test';
import {createLanguage} from '../docs/language.mjs';

function fixture() {
  const loads = [], inferences = [], sessions = [];
  let sends = 0;
  const nlu = {
    rvss: 'rvss', brainvss: 'brainvss', goalRules: 'rule-test',
    async createReader({strategy}) {
      loads.push(strategy);
      return {async propose(text) {
        inferences.push([strategy, text]);
        const candidates = text === 'unread' ? [] : [
          {sop: strategy + ':' + text}, {sop: strategy + ':alternative:' + text}
        ];
        return {candidates, hints: 'original first candidate'};
      }};
    },
    async createGoalSession({reader}) {
      const history = [];
      const state = {history, closed: 0};
      sessions.push(state);
      return {
        async send(input) {
          assert.equal(state.closed, 0);
          sends++;
          const {text, role = 'request'} = typeof input === 'string' ? {text: input} : input;
          const reading = await reader.propose(text);
          history.push(reading.candidates[0]?.sop ?? '<unread>');
          if (text === 'throws') throw Error('goal-inference failure');
          return {goals: role === 'request' ? history.map(sop => ({kind: 'query', sop})) : [],
            error: reading.candidates.length ? null : 'Unread parts'};
        },
        async close() { state.closed++; }
      };
    }
  };
  return {resources: {nlu, readers: new Map()}, loads, inferences, sessions, sends: () => sends};
}

const goals = result => result.goals.map(goal => goal.sop);

test('two outstanding cross-reader previews are independent until one is selected', async () => {
  const state = fixture();
  const language = await createLanguage('rvss', state.resources);
  try {
    assert.deepEqual(state.loads, ['rvss']);
    await language.read('opening');
    const primary = await language.preview('follow-up');
    assert.deepEqual(goals(primary), ['rvss:opening', 'rvss:follow-up']);
    assert.deepEqual(primary.syntax, ['rvss:follow-up']);
    assert.deepEqual(state.loads, ['rvss']);

    const alternate = await language.preview('follow-up', 'brainvss');
    assert.deepEqual(state.loads, ['rvss', 'brainvss']);
    assert.deepEqual(goals(alternate), ['rvss:opening', 'brainvss:follow-up']);
    await primary.close();
    await alternate.select();
    await alternate.select();
    await alternate.close();

    const next = await language.read('next');
    assert.deepEqual(goals(next), ['rvss:opening', 'brainvss:follow-up', 'rvss:next']);
    assert.deepEqual(state.inferences, [
      ['rvss', 'opening'], ['rvss', 'follow-up'], ['brainvss', 'follow-up'], ['rvss', 'next']
    ]);
    await assert.rejects(primary.select(), /closed/);
  } finally {
    await language.close();
  }
  assert.ok(state.sessions.every(session => session.closed === 1));
});

test('unread and throwing previews never change committed context', async () => {
  const state = fixture();
  const language = await createLanguage('rvss', state.resources);
  try {
    await language.read('opening');
    const unread = await language.preview('unread');
    assert.equal(unread.error, 'Unread parts');
    assert.deepEqual(unread.unread, ['unread']);
    assert.deepEqual(unread.syntax, []);
    await unread.close();
    await assert.rejects(language.preview('throws'), /goal-inference failure/);
    const stale = await language.preview('stale');
    assert.deepEqual(goals(await language.read('fresh')), ['rvss:opening', 'rvss:fresh']);
    await assert.rejects(stale.select(), /stale/);
    assert.deepEqual(goals(await language.read('next')), ['rvss:opening', 'rvss:fresh', 'rvss:next']);
  } finally {
    await language.close();
  }
  assert.ok(state.sessions.every(session => session.closed === 1));
});

test('committed previews reuse a warm goal session and replay only the previous turn', async () => {
  const state = fixture();
  const language = await createLanguage('rvss', state.resources);
  try {
    for (let index = 0; index < 20; index++) {
      const option = await language.preview('turn ' + index);
      await option.select();
    }
    assert.equal(state.sessions.length, 2);
    assert.equal(state.sends(), 39);
    assert.equal(state.inferences.length, 20);
  } finally {
    await language.close();
  }
  assert.ok(state.sessions.every(session => session.closed === 1));
});

test('selected syntax and committed responses survive alternatives and spelling re-reads', async () => {
  const state = fixture();
  const language = await createLanguage('rvss', state.resources);
  try {
    const selected = await language.preview('first', 'brainvss');
    await selected.select();
    await language.observeResponse('verified answer');
    await language.read('corrected');
    const [alternate] = await language.alternatives();
    assert.deepEqual(goals(alternate), [
      'brainvss:first', 'brainvss:verified answer', 'rvss:alternative:corrected'
    ]);
    const original = await language.originalReading('original');
    assert.deepEqual(goals(original), ['brainvss:first', 'brainvss:verified answer', 'rvss:original']);
    await original.close();
    await alternate.select();
    const next = await language.preview('next');
    assert.deepEqual(goals(next), [
      'brainvss:first', 'brainvss:verified answer', 'rvss:alternative:corrected', 'rvss:next'
    ]);
    await next.close();
    assert.deepEqual(state.inferences, [
      ['brainvss', 'first'], ['brainvss', 'verified answer'], ['rvss', 'corrected'],
      ['rvss', 'original'], ['rvss', 'next']
    ]);
  } finally {
    await language.close();
  }
  assert.ok(state.sessions.every(session => session.closed === 1));
});

test('closing language closes outstanding and committed sessions once', async () => {
  const state = fixture();
  const language = await createLanguage('rvss', state.resources);
  const pending = await language.preview('question');
  await Promise.all([language.close(), language.close()]);
  await pending.close();
  await assert.rejects(pending.select(), /closed/);
  await assert.rejects(language.read('question'), /closed/);
  assert.ok(state.sessions.every(session => session.closed === 1));
});
