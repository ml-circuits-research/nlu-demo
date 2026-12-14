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

test('ordinary chat streams checked native circuits before the final reply', {
    skip:!liveSource&&'Requires the source toolkit checkout adjacent to the demo.',
},async()=>{
    const pipeline=createWorkspacePipeline({resources:{nativeCatalogGoals:true},interpretationMode:'strict'});
    const events=[];
    try {
        await pipeline.handleTurn({id:1,text:'What is the occupation of Ada Lovelace?',reader:'auto',spellingMode:'off'},
            event=>events.push(event));
    } finally {await pipeline.close();}
    const reply=events.findIndex(event=>/MATHEMATICIAN/u.test(event.answer??''));
    assert.ok(reply>0);
    const steps=events.slice(0,reply).map(event=>event.activity).filter(event=>event?.live);
    const planned=steps.findIndex(step=>step.method==='native.planned');
    const observed=steps.findIndex(step=>step.method==='native.observed');
    assert.ok(planned>0&&observed>planned);
    assert.ok(steps.some(step=>step.method==='native.assessed'&&step.elapsedMs>=0));
    assert.ok(steps.some(step=>step.method==='native.execution_result'&&step.outcome==='solved'));
    assert.ok(steps[planned].elapsedMs>=0&&steps[observed].elapsedMs>=0);
    assert.equal(steps[observed].operation,steps[planned].operation);
    assert.match(JSON.parse(steps[planned].detail).planSop,/agent\.plan/u);
    assert.match(JSON.parse(steps[observed].detail).observationSop,/observe/u);
});

test('default Node chat streams native steps for an arithmetic reply', {
    skip:!liveSource&&'Requires the source toolkit checkout adjacent to the demo.',
},async()=>{
    const pipeline=createWorkspacePipeline();
    const events=[];
    try {
        await pipeline.handleTurn({id:1,text:'What is 37 plus 26?',reader:'auto',spellingMode:'off'},
            event=>events.push(event));
    } finally {await pipeline.close();}
    const reply=events.findIndex(event=>/\b63\b/u.test(event.answer??''));
    assert.ok(reply>0,events.findLast(event=>event.answer)?.answer);
    const steps=events.slice(0,reply).map(event=>event.activity).filter(event=>event?.live);
    const indexes=['native.assessed','native.planned','native.observed','native.execution_result'].map(method=>
        steps.findIndex(step=>step.method===method));
    assert.ok(indexes.every((index,offset)=>index>(indexes[offset-1]??-1)));
    assert.match(JSON.parse(steps[indexes[1]].detail).planSop,/agent\.plan/u);
    assert.match(JSON.parse(steps[indexes[2]].detail).observationSop,/tool-result|observe/u);
});
