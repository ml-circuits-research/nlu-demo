import assert from 'node:assert/strict';
import {pathToFileURL} from 'node:url';
import {resolve} from 'node:path';
import test from 'node:test';
import {createWorkspacePipeline} from '../scripts/node-pipeline.mjs';

const toolkit=process.env.SOP_CATALOG_CONTINUATION_TOOLKIT;
const enabled={skip:!toolkit};
const provenance=(turn,source)=>turn.sources?.find(row=>row.source?.startsWith(source));
async function conversation(t,options={}) {
    const p=createWorkspacePipeline({goalToToolRoot:pathToFileURL(resolve(toolkit)+'/'),
        ...options});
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
test('city choice validates its source record without completing a later unresolved reading',enabled,async t=>{
    const send=await conversation(t);
    const ambiguous=await send('What is the population of Paris?');
    assert.match(ambiguous.answer,/Which record/u);
    const selected=await send('France');
    assert.equal(provenance(selected,'geonames-cities').id,'2988507');
    const zone=await send('What is its time zone?');
    assert.equal(provenance(zone,'geonames-cities'),undefined);
    assert.ok(!zone.traces.some(row=>row.projection?.retainedCatalog));
});
