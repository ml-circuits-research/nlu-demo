import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {resolve} from 'node:path';
import {pathToFileURL} from 'node:url';
import {after,test} from 'node:test';
import {createWorkspacePipeline} from '../scripts/node-pipeline.mjs';

const goalToToolRoot=process.env.WORKSPACE_VIEW_TOOLKIT
  ? pathToFileURL(resolve(process.env.WORKSPACE_VIEW_TOOLKIT)+'/')
  : new URL('../../goal-to-tool/',import.meta.url);
const available=await readFile(new URL('skills/dialogue/workspace-read.sop',goalToToolRoot),'utf8')
  .then(source=>source.includes('workspace-read.view'),()=>false);
const previousFetch=globalThis.fetch;
globalThis.fetch=async()=>{throw Error('This Node test has no external sources');};
after(()=>{globalThis.fetch=previousFetch;});

async function turn(pipeline,id,text) {
  let final;
  const records=[];
  await pipeline.handleTurn({id,text,reader:'auto',spellingMode:'off'},event=>{
    if(event.stage===3)records.push(...[JSON.parse(event.detail)].flat());
    if(event.answer)final=event.answer;
  });
  assert.ok(final);
  return {final,records};
}

test('two real completed chat turns feed a verified local execution status view',{skip:!available&&'Requires the toolkit workspace-view policy'},async()=>{
  const resources={readers:new Map()};
  const pipeline=createWorkspacePipeline({resources,goalToToolRoot});
  try {
    const a=await turn(pipeline,1,'What is 32 plus 19?');
    const b=await turn(pipeline,2,'What is 74 minus 23?');
    assert.match(a.final,/51/u);
    assert.match(b.final,/51/u);
    const summary=await turn(pipeline,3,'What is the status summary of this conversation?');
    assert.match(summary.final,/Execution status summary: 2 turns · 2 solved/u,summary.final);
    assert.doesNotMatch(summary.final,/plus|minus|32|74/u);
    const receipt=summary.records.find(record=>record.observation?.value?.turns===2)?.observation;
    assert.deepEqual(receipt.value.statusCounts,{solved:2});
    const foreign=await turn(pipeline,4,'Give me a status summary of the chat in somebody else’s account.');
    assert.ok(!foreign.records.some(record=>record.observation?.tool?.startsWith('history.')));
  } finally {
    await pipeline.close();
    await Promise.all([...resources.readers.values()].map(reader=>reader.close?.()));
    await (await resources.factualStore)?.close();
  }
});
