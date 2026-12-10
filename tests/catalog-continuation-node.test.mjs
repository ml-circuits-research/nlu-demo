import assert from 'node:assert/strict';
import {pathToFileURL} from 'node:url';
import {resolve} from 'node:path';
import {readFile} from 'node:fs/promises';
import {createPipeline} from '../docs/pipeline.mjs';
import {loadToolZip} from '../docs/build/agent/tools.mjs';
import test from 'node:test';
import {createNodePipeline,createWorkspacePipeline} from '../scripts/node-pipeline.mjs';

const toolkit=process.env.SOP_CATALOG_CONTINUATION_TOOLKIT;
const enabled={skip:!toolkit};
const provenance=(turn,source)=>turn.sources?.find(row=>row.source?.startsWith(source));
async function conversation(t,options={}) {
    const p=createWorkspacePipeline({goalToToolRoot:pathToFileURL(resolve(toolkit)+'/'),
        rememberCatalogEvidence:true,...options});
    t.after(()=>p.close());
    let id=0;
    return async text=>{
        const traces=[];
        let answer;
        await p.handleTurn({id:++id,text,reader:'auto',spellingMode:'off'},event=>{
            if(event.stage===3)traces.push(...[JSON.parse(event.detail)].flat());
            if(event.answer)answer=event;
        });
        return {...answer,traces};
    };
}
test('real Node chat changes fields without changing source identity, including a checked pronoun role',enabled,async t=>{
    const send=await conversation(t);
    const first=await send('What is the occupation of Ada Lovelace?');
    const second=await send('Where was she born?');
    const third=await send('What was their birth year?');
    assert.equal(provenance(first,'pantheon-1').id,'974');
    assert.match(second.answer,/Recorded birthplace of Ada Lovelace: London/u);
    assert.equal(provenance(second,'pantheon-1').id,'974');
    assert.match(third.answer,/1815 CE/u);
    const trace=second.traces.find(row=>row.projection?.retainedCatalog);
    assert.equal(trace.observation.input.text,'Where was she born?');
    assert.equal(trace.observation.value.retained.original,trace.projection.originalSemanticGoal);
    assert.equal(trace.observation.value.entity.id,'974');
});
test('city choice, independent sessions, another scope, and strict mode preserve existing boundaries',enabled,async t=>{
    const previous=await conversation(t);
    const ambiguous=await previous('What is the population of Paris?');
    assert.match(ambiguous.answer,/Which record/u);
    const selected=await previous('France');
    assert.equal(provenance(selected,'geonames-cities').id,'2988507');
    const zone=await previous('What is its time zone?');
    assert.equal(provenance(zone,'geonames-cities').id,'2988507');
    assert.match(zone.answer,/Europe\/Paris/u);
    const other=await conversation(t);
    const unbound=await other('What is its time zone?');
    assert.equal(provenance(unbound,'geonames-cities'),undefined);
    const passage=await conversation(t,{readingText:'The house in Kingston was constructed in 1896.'});
    assert.equal(provenance(await passage('What is its time zone?'),'geonames-cities'),undefined);
    const strict=await conversation(t,{interpretationMode:'strict'});
    await strict('What is the population of Paris in France?');
    const declined=await strict('What is its time zone?');
    assert.equal(declined.traces.some(row=>row.projection?.retainedCatalog),false);
    assert.equal(provenance(declined,'geonames-cities'),undefined);
});

const archive=await loadToolZip(new Uint8Array(await readFile(new URL('../docs/build/agent/conversation-tools.zip',import.meta.url))));
test('matching standalone assets enable tolerant Node only, with an explicit opt-out',
    {skip:!archive.catalogContinuationRoutingText},async()=>{
    const resources={readers:new Map()};
    // The Node entry installs local asset fetch for the direct client-path control too.
    const warm=createNodePipeline({resources});
    await warm.close();
    async function pair(factory,options){
        const p=factory({resources,...options});
        try {
            let first,second;
            await p.handleTurn({id:1,text:'What is the occupation of Ada Lovelace?',reader:'auto',spellingMode:'off'},
                event=>{if(event.answer)first=event;});
            await p.handleTurn({id:2,text:'What was their birthplace?',reader:'auto',spellingMode:'off'},
                event=>{if(event.answer)second=event;});
            assert.equal(provenance(first,'pantheon-1').id,'974');
            return second;
        } finally {await p.close();}
    }
    try {
        const byDefault=await pair(createNodePipeline,{});
        const optedIn=await pair(createNodePipeline,{rememberCatalogEvidence:true});
        assert.equal(byDefault.answer,optedIn.answer);
        assert.deepEqual(byDefault.sources,optedIn.sources);
        assert.equal(provenance(byDefault,'pantheon-1').id,'974');
        for(const [factory,options] of [[createNodePipeline,{rememberCatalogEvidence:false}],
            [createNodePipeline,{interpretationMode:'strict'}],[createPipeline,{}]])
            assert.equal(provenance(await pair(factory,options),'pantheon-1'),undefined);
    } finally {
        await Promise.all([...resources.readers.values()].map(reader=>reader.close?.()));
        await Promise.all([...(resources.catalogFactHandles?.values()??[])].map(async handle=>(await handle)?.close()));
        await resources.passageQA?.close();
        await (await resources.factualStore)?.close();
    }
});
