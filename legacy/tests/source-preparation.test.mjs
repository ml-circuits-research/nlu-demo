import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';
import {existsSync} from 'node:fs';
import {resolve,sep} from 'node:path';
import {pathToFileURL} from 'node:url';
import {test} from 'node:test';
import {createSourcePreparationQueue} from '../scripts/source-preparation.mjs';

const checkout=process.env.SOP_SOURCE_PREPARATION_TOOLKIT;
const goalToToolRoot=checkout?pathToFileURL(resolve(checkout)+sep):new URL('../../goal-to-tool/',import.meta.url);
const realReader=existsSync(new URL('lib/semantic-goal.mjs',goalToToolRoot));
const make=(overrides={})=>createSourcePreparationQueue({
  goalToToolRoot,readerRevision:'reader-test',packageRevision:'runtime-test',...overrides
});
const source=text=>Object.freeze({text,id:'user-passage:sha256:'+createHash('sha256').update(text).digest('hex')});
const first=source('Nora repaired the lamp. The bulb turned on.');
const second=source('Mina watered the garden. The dry soil absorbed it.');
const long=source(Array.from({length:49},()=> 'The radio was quiet.').join(' '));

test('one real worker coalesces owned sources, publishes complete ranges, and evicts old data',{
  skip:!realReader && 'Set SOP_SOURCE_PREPARATION_TOOLKIT to the pinned toolkit checkout.'
},async()=>{
  const queue=make({maxCacheEntries:1});
  const a=queue.openSession(), b=queue.openSession(), unaffiliated=queue.openSession();
  try {
    const pending=a.prepare(first);
    assert.equal(a.prepare(first),pending);
    const shared=b.prepare(first);
    assert.equal(queue.stats().pending,1);
    assert.equal(b.get(first),undefined);
    assert.equal(unaffiliated.get(first),undefined);
    a.dispose();
    assert.deepEqual(await pending,{status:'cancelled'});
    assert.deepEqual(await shared,{status:'ready'});
    assert.equal(a.get(first),undefined);
    assert.equal(unaffiliated.get(first),undefined);
    const annotations=b.get(first);
    assert.equal(annotations.length,2);
    assert.ok(annotations[0].goals.some(goal=>goal.includes('concept="repair"')));
    assert.ok(Object.isFrozen(annotations)&&Object.isFrozen(annotations[0].goals));
    assert.ok(annotations.every(row=>row.text===first.text.slice(row.start,row.end)));
    assert.equal(queue.stats().cached,1);
    assert.equal(b.get(second),undefined);
    assert.deepEqual(await unaffiliated.prepare(first),{status:'ready'});
    assert.deepEqual(await b.prepare(second),{status:'ready'});
    assert.equal(unaffiliated.get(first),undefined);
    assert.equal(b.get(first),undefined);
    assert.ok(b.get(second).some(row=>row.goals.length));
    assert.equal(queue.stats().cached,1);
  } finally {await queue.close();}
  const stats=queue.stats();
  assert.deepEqual([stats.pending,stats.pendingBytes,stats.sessions,stats.cached,stats.cacheBytes,stats.worker],
    [0,0,0,0,0,false]);
  assert.throws(()=>queue.openSession());
});

test('worker deadlines and release prevent publication or leaked ownership',async()=>{
  const queue=make({workTimeoutMs:75,queueTimeoutMs:10,maxJobs:2});
  const a=queue.openSession(), b=queue.openSession(), blocked=queue.openSession();
  try {
    const running=a.prepare(first), waiting=b.prepare(second);
    assert.equal(queue.stats().running,true);
    assert.deepEqual(await blocked.prepare(source('Another selected passage.')),{status:'busy'});
    assert.deepEqual(await waiting,{status:'timeout'});
    assert.deepEqual(await running,{status:'timeout'});
    assert.equal(a.get(first),undefined);
    assert.equal(b.get(second),undefined);
    assert.equal(queue.stats().cached,0);
    const retry=a.prepare(first);
    a.release();
    assert.deepEqual(await retry,{status:'cancelled'});
    assert.equal(queue.stats().pendingBytes,0);
  } finally {await queue.close();}
  assert.equal(queue.stats().worker,false);
});

test('forged, capped, and oversized sources do not create workers',async()=>{
  const queue=make({maxPendingBytes:2,maxSessions:1});
  const session=queue.openSession();
  try {
    assert.throws(()=>queue.openSession());
    assert.deepEqual(await session.prepare({...first,id:second.id}),{status:'invalid'});
    assert.deepEqual(await session.prepare(long),{status:'limit'});
    assert.deepEqual(await session.prepare(first),{status:'busy'});
    assert.deepEqual(await session.prepare(source('x'.repeat(10_001))),{status:'invalid'});
    assert.equal(queue.stats().worker,false);
    assert.equal(session.get(first),undefined);
  } finally {await queue.close();}
});

test('a worker over the result budget never publishes partial sentence ranges',{
  skip:!realReader && 'Set SOP_SOURCE_PREPARATION_TOOLKIT to the pinned toolkit checkout.'
},async()=>{
  const queue=make({maxCacheBytes:32,maxResultBytes:32});
  const session=queue.openSession();
  try {
    assert.deepEqual(await session.prepare(first),{status:'limit'});
    assert.equal(session.get(first),undefined);
    assert.equal(queue.stats().cacheBytes,0);
  } finally {await queue.close();}
});
