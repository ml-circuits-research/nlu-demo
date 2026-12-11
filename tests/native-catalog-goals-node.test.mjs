import assert from 'node:assert/strict';
import {access} from 'node:fs/promises';
import test from 'node:test';
import {createWorkspacePipeline} from '../scripts/node-pipeline.mjs';

const liveSource=await access(new URL('../../goal-to-tool/tools/conversation-source.mjs',import.meta.url))
    .then(()=>true,()=>false);
async function chat(body,{interpretationMode='tolerant',readingText}={}) {
    const pipeline=createWorkspacePipeline({resources:{nativeCatalogGoals:true},interpretationMode,readingText});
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
test('named source fields use their original scope and unresolved owners do not create a rewrite', {
    skip:!liveSource&&'Requires the source toolkit checkout adjacent to the demo.',
},async()=>{
    for(const interpretationMode of ['tolerant','strict']){
        await chat(async send=>{
            const named=await send('What is the occupation of Ada Lovelace?');
            assert.match(named.answer,/Recorded occupation of Ada Lovelace: MATHEMATICIAN/u);
            assert.equal(named.sources[0].id,'974');
            assert.ok(route(named,'answer.named-source-field'));
            const pronoun=await send('Where was she born?');
            assert.equal(route(pronoun,'answer.focused-source-field'),undefined);
            assert.equal(route(pronoun,'answer.attested-source-field'),undefined);
            if(pronoun.sources?.some(row=>row.id==='974'))
                assert.match(pronoun.interpretation.description.circuits[0],/name="Ada".*name="Lovelace"/u);
            assert.equal(pronoun.interpretation.recoveryDescription?.kind==='reference-proposal',false);
            const explicit=await send('Where was Ada Lovelace born?');
            assert.match(explicit.answer,/London/u);
            assert.equal(explicit.sources[0].id,'974');
            const witness=route(explicit,'answer.named-source-field');
            assert.ok(witness);
            assert.match(explicit.interpretation.description.circuits[0],/name="Ada".*name="Lovelace"/u);
        },{interpretationMode});
    }
});
