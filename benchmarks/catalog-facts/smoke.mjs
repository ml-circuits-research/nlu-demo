import assert from 'node:assert/strict';
import {createWorkspacePipeline} from '../../scripts/node-pipeline.mjs';
import {pathToFileURL} from 'node:url';
import {resolve} from 'node:path';

const [toolkit,database]=process.argv.slice(2);
if(!toolkit||!database)throw Error('Usage: node smoke.mjs TOOLKIT_CHECKOUT DATABASE_DIRECTORY');
globalThis.fetch=async()=>{throw Error('Unexpected remote operation in biography smoke check');};
const root=pathToFileURL(resolve(toolkit)+'/');
const pipeline=createWorkspacePipeline({goalToToolRoot:root,catalogFactsDirectory:database});
async function enter(id,text) {
    let answer;
    await pipeline.handleTurn({id,text,reader:'auto',spellingMode:'off'},event=>{if(event.answer)answer=event;});
    return answer;
}
try {
    const ambiguity=await enter(1,'Where was Andrew Johnson born?');
    assert.match(ambiguity.answer,/Which record/u);
    assert.deepEqual(ambiguity.sources.map(row=>row.id).sort(),['1168272','1624']);
    const chosen=await enter(2,'2');
    assert.match(chosen.answer,/Recorded birthplace of Andrew Johnson: Raleigh/u);
    assert.equal(chosen.sources[0].id,'1624');
    const historical=await enter(3,'When was Aristotle born?');
    assert.match(historical.answer,/384 BCE/u);
    assert.equal(historical.sources[0].id,'308');
    const unrelated=await enter(4,'Where did Aristotle die?');
    assert.ok(!unrelated.sources?.some(cite=>cite.source==='pantheon-1 1.0'));
} finally {await pipeline.close();}
