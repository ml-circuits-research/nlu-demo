import assert from 'node:assert/strict';
import {pathToFileURL} from 'node:url';
import {resolve} from 'node:path';
import {createWorkspacePipeline} from '../../scripts/node-pipeline.mjs';

const [toolkit,database]=process.argv.slice(2);
if(!database)throw Error('Usage: node geonames-smoke.mjs TOOLKIT_CHECKOUT DATABASE_DIRECTORY');
globalThis.fetch=async()=>{throw Error('Unexpected remote request');};
const root=pathToFileURL(resolve(toolkit)+'/');
const p=createWorkspacePipeline({goalToToolRoot:root,catalogFactsDirectory:database});
const isGeo=row=>row.source==='geonames-cities 2026-12-10';
async function run(id,text) {
    let reply;
    await p.handleTurn({id,text,reader:'auto',spellingMode:'off'},event=>{if(event.answer)reply=event;});
    return reply;
}
try {
    const ambiguity=await run(1,'What is the population of Paris?');
    assert.match(ambiguity.answer,/Which record/u);
    assert.deepEqual(ambiguity.sources.filter(isGeo).map(row=>row.id).sort(),['2988507','4717560','966166']);
    const chosen=await run(2,'France');
    assert.match(chosen.answer,/Recorded population of Paris: \d+\. Source: GeoNames cities15000, snapshot 2026-12-10/u);
    assert.deepEqual(chosen.sources.filter(isGeo).map(row=>row.id),['2988507']);
    const explicit=await run(3,'What is the population of Paris in France?');
    assert.equal(explicit.answer,chosen.answer);
    const current=await run(4,'What is the current population of Paris?');
    assert.ok(!current.sources?.some(isGeo));
    const nonexistent=await run(5,'What is the population of Paris in Madagascar?');
    assert.match(nonexistent.answer,/no source record/u);
    assert.equal(nonexistent.sources.filter(isGeo)[0].id,'geonames-cities');
    const crowd=await run(6,'What is the population of Santa Cruz?');
    assert.match(crowd.answer,/More than sixteen records/u);
    assert.equal(crowd.sources.filter(isGeo)[0].id,'geonames-cities');
    const scoped=await run(7,'What is the population of Santa Cruz in Aruba?');
    assert.match(scoped.answer,/Recorded population of Santa Cruz:/u);
    assert.equal(scoped.sources.filter(isGeo)[0].id,'3577102');
} finally {
    await p.close();
}
