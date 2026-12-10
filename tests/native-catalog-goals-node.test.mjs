import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import test from 'node:test';
import {createWorkspacePipeline} from '../scripts/node-pipeline.mjs';
import {loadToolZip} from '../docs/build/agent/tools.mjs';

const archive=await loadToolZip(await readFile(new URL('../docs/build/agent/conversation-tools.zip',import.meta.url)));
async function chat(body,{interpretationMode='tolerant'}={}) {
    const pipeline=createWorkspacePipeline({resources:{nativeCatalogGoals:true},interpretationMode});
    let sequence=0;
    try {
        await body(async text=>{
            let answer;
            const traces=[];
            await pipeline.handleTurn({id:++sequence,text,reader:'auto',spellingMode:'off'},event=>{
                if(event.stage===3)traces.push(...[JSON.parse(event.detail)].flat());
                if(event.answer)answer=event;
            });
            return {...answer,traces};
        });
    } finally {await pipeline.close();}
}
const route=(reply,concept)=>reply.traces.find(row=>row.request?.includes('concept="'+concept+'"'));
test('selected contract readers support a named question and successive source-bound fields', {
    skip:!archive.catalogGoalText,
},async()=>{
    await chat(async send=>{
        const named=await send('What is the occupation of Ada Lovelace?');
        assert.match(named.answer,/Recorded occupation of Ada Lovelace: MATHEMATICIAN/u);
        assert.equal(named.sources[0].id,'974');
        assert.equal(route(named,'answer.named-source-field').calls.length,1);
        const location=await send('Where was she born?');
        assert.match(location.answer,/Recorded birthplace of Ada Lovelace: London/u);
        assert.equal(location.sources[0].id,'974');
        const trace=route(location,'answer.focused-source-field');
        assert.match(trace.projection.originalSemanticGoal,/concept="bear"/u);
        assert.match(trace.request,/concept="source-focus"/u);
        assert.deepEqual(trace.calls.map(call=>call.args.input.record),['974']);
        const year=await send('What was their birth year?');
        assert.match(year.answer,/1815 CE/u);
        assert.equal(year.sources[0].id,'974');
        assert.ok(route(year,'answer.focused-source-field').calls.length);
        assert.match((await send('What is 7 plus 8?')).answer,/15/u);
        const stale=await send('Where was she born?');
        assert.equal(stale.sources?.some(row=>row.id==='974')??false,false);
    });
    await chat(async send=>{
        const absent=await send('What was their birth year?');
        assert.equal(absent.sources?.some(row=>row.id==='974')??false,false);
    });
    await chat(async send=>{
        await send('What is the occupation of Ada Lovelace?');
        const strict=await send('What was their birth year?');
        assert.equal(route(strict,'answer.focused-source-field'),undefined);
    },{interpretationMode:'strict'});
});
