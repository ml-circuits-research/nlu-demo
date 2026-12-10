import assert from 'node:assert/strict';
import {access} from 'node:fs/promises';
import test from 'node:test';
import {createWorkspacePipeline} from '../scripts/node-pipeline.mjs';

const liveSource=await access(new URL('../../goal-to-tool/tools/conversation-source.mjs',import.meta.url))
    .then(()=>true,()=>false);
async function chat(body,{interpretationMode='tolerant',attestedSourceGoals=false,readingText}={}) {
    const pipeline=createWorkspacePipeline({resources:{nativeCatalogGoals:true,attestedSourceGoals},interpretationMode,readingText});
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
    skip:!liveSource&&'Requires the source toolkit checkout adjacent to the demo.',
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

test('user-attested context seeks a source even when the preceding question yielded no fact', {
    skip:!liveSource&&'Requires the source toolkit checkout adjacent to the demo.',
},async()=>{
    await chat(async send=>{
        const initial=await send('How did Michael Faraday develop his ideas?');
        assert.equal(initial.sources?.length??0,0);
        const born=await send('Where was he born?');
        assert.match(born.answer,/Recorded birthplace of Michael Faraday: Newington Butts/u);
        assert.equal(born.sources[0].id,'19727');
        const trace=route(born,'answer.attested-source-field');
        assert.match(trace.request,/concept="eligible-source-attestation"/u);
        assert.equal(trace.projection.attestedDemand.field,'birthplace');
        assert.equal(trace.observation.value.recovery.epistemic,'hypothesis');
        assert.equal(trace.observation.value.recovery.original,trace.projection.originalSemanticGoal);
        assert.ok(trace.proof.some(row=>row.objective.trace.some(proof=>proof.concept==='eligible-source-attestation'&&
            proof.support?.length)));
    },{attestedSourceGoals:true});
    await chat(async send=>{
        const withoutMention=await send('Where was he born?');
        assert.equal(withoutMention.sources?.length??0,0);
    },{attestedSourceGoals:true});
    await chat(async send=>{
        await send('How did Michael Faraday develop his ideas?');
        await send('How did Charles Darwin develop his ideas?');
        const ambiguous=await send('Where was he born?');
        assert.equal(ambiguous.sources?.length??0,0);
        assert.equal(route(ambiguous,'answer.attested-source-field')?.calls.length??0,0);
    },{attestedSourceGoals:true});
    await chat(async send=>{
        await send('How did Michael Faraday develop his ideas?');
        const strict=await send('Where was he born?');
        assert.equal(route(strict,'answer.attested-source-field'),undefined);
        assert.equal(strict.sources?.some(source=>source.id==='19727')??false,false);
    },{attestedSourceGoals:true,interpretationMode:'strict'});
});
