import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';
import {existsSync} from 'node:fs';
import {resolve,sep} from 'node:path';
import {pathToFileURL} from 'node:url';
import {test} from 'node:test';
import {createSourcePreparationQueue} from '../scripts/source-preparation.mjs';
import {createWorkspacePipeline} from '../scripts/node-pipeline.mjs';

const checkout=process.env.SOP_SOURCE_PREPARATION_TOOLKIT;
const goalToToolRoot=checkout?pathToFileURL(resolve(checkout)+sep):new URL('../../goal-to-tool/',import.meta.url);
const realReader=existsSync(new URL('skills/semantic-evidence-search/supporting-excerpt-tool.mjs',goalToToolRoot));
const passage='Lina carried the sealed lantern to the village square. Rain fell in the afternoon.';
const replaced=passage.replace('village square','old observatory');
const question='Did Lina carry the sealed lantern?';
const source=text=>({text,id:'user-passage:sha256:'+createHash('sha256').update(text).digest('hex')});
const read=async (host,text,id)=>{
  let final,trace;
  await host.handleTurn({text,id},event=>{
    if (event.answer) final=event;
    if (event.stage===3) trace=JSON.parse(event.detail);
  });
  return {final,trace};
};
const resources={readers:new Map()};
const evidenceOptions={goalToToolRoot,resources,supportingExcerpts:true,corroboratePassages:true};

test('an unfinished real worker leaves the ordinary Node reply available, then supplies later evidence',{
  skip:!realReader && 'Set SOP_SOURCE_PREPARATION_TOOLKIT to the matching toolkit checkout.'
},async t=>{
  const warming=createWorkspacePipeline(evidenceOptions);
  try {await read(warming,'List facts.',1);}
  finally {await warming.close();}
  const queue=createSourcePreparationQueue({goalToToolRoot,readerRevision:'rVSS-test',packageRevision:'toolkit-test'});
  const blocker=queue.openSession(), observer=queue.openSession();
  const long=Array.from({length:48},(_,i)=>'The courier brought crate '+(i+1)+' to the station.').join(' ');
  const occupied=blocker.prepare(source(long));
  const host=createWorkspacePipeline({...evidenceOptions,readingText:passage,sourcePreparationQueue:queue});
  try {
    const started=performance.now();
    const initial=await read(host,question,1);
    const firstReplyMs=performance.now()-started;
    assert.equal(initial.final.evidenceDisposition,undefined);
    assert.ok(initial.final.answer&&!initial.final.failed);
    assert.equal(observer.get(source(passage)),undefined);
    assert.ok(queue.stats().pending>=1,'at least the selected source is still preparing after the visible reply');
    const ready=observer.prepare(source(passage));
    blocker.release();
    assert.ok(['cancelled','ready'].includes((await occupied).status));
    assert.equal((await ready).status,'ready');
    const preparedMs=performance.now()-started;
    const next=await read(host,'Did Lina carry the lantern to the village square?',2);
    t.diagnostic(JSON.stringify({firstReplyMs,preparedMs}));
    assert.equal(next.final.evidenceDisposition,'supporting-excerpt');
    assert.equal(next.final.sources[0].id,source(passage).id);
    assert.equal(next.final.sources[0].epistemic,'candidate');
  } finally {
    blocker.dispose();
    observer.dispose();
    await host.close();
    assert.equal(queue.stats().sessions,0);
    await queue.close();
    assert.equal(queue.stats().worker,false);
  }
});

test('explicit callbacks, strict mode, and source switching preserve their ownership and reading scopes',{
  skip:!realReader && 'Set SOP_SOURCE_PREPARATION_TOOLKIT to the matching toolkit checkout.'
},async()=>{
  const queue=createSourcePreparationQueue({goalToToolRoot,readerRevision:'rVSS-test',packageRevision:'toolkit-test'});
  const warm=queue.openSession();
  const sources=[source(passage),source(replaced)];
  try {
    for(const item of sources) assert.equal((await warm.prepare(item)).status,'ready');
    const explicit=createWorkspacePipeline({...evidenceOptions,readingText:passage,sourcePreparationQueue:queue,
      supportingExcerptReadings:selection=>warm.get(selection)});
    try {
      warm.release();
      assert.equal((await warm.prepare(sources[0])).status,'ready');
      const {final}=await read(explicit,question,1);
      assert.equal(final.evidenceDisposition,'supporting-excerpt');
      assert.equal(queue.stats().sessions,1);
    } finally {await explicit.close();}
    const strict=createWorkspacePipeline({...evidenceOptions,readingText:passage,sourcePreparationQueue:queue,
      interpretationMode:'strict'});
    try {
      const {final}=await read(strict,question,1);
      assert.equal(final.evidenceDisposition,undefined);
      assert.equal(queue.stats().sessions,1);
    } finally {await strict.close();}
    const switched=createWorkspacePipeline({...evidenceOptions,sourcePreparationQueue:queue});
    try {
      for(const [index,item] of sources.entries()){
        const {final}=await read(switched,'> '+item.text+'\n\n'+question,index+1);
        assert.equal(final.evidenceDisposition,'supporting-excerpt');
        assert.equal(final.sources[0].id,item.id);
        assert.equal(final.sources[0].text,item.text);
        assert.equal(queue.stats().sessions,2);
      }
      await read(switched,'List facts.',3);
      assert.equal(queue.stats().sessions,1,'leaving the selected passage also releases preparation ownership');
    } finally {await switched.close();}
  } finally {
    warm.dispose();
    await queue.close();
  }
});
