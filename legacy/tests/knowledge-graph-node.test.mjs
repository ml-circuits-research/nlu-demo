import assert from 'node:assert/strict';
import {access} from 'node:fs/promises';
import test from 'node:test';
import {createWorkspacePipeline} from '../scripts/node-pipeline.mjs';

async function exchange(pipeline,text,id) {
    const stages=[];
    let reply;
    await pipeline.handleTurn({id,text,reader:'auto',spellingMode:'off'},event=>{
        if(event.stage===3)stages.push(...[JSON.parse(event.detail)].flat());
        if(event.answer)reply=event;
    });
    return {...reply,stages,calls:stages.flatMap(row=>row.calls??[])};
}

const liveToolkit=await access(new URL('../../goal-to-tool/skills/knowledge-graph/tools.mjs',import.meta.url))
    .then(()=>true,()=>false);
test('workbench installs the optional capability without opening the database on arithmetic',{skip:!liveToolkit},async()=>{
    const pipeline=createWorkspacePipeline({graphDatabasePath:'/nonexistent-local-graph-fixture.sqlite'});
    try {
        const result=await exchange(pipeline,'What is 7 plus 8?',1);
        assert.equal(result.failed,undefined);
        assert.match(result.answer,/\b15\b/u);
        assert.ok(result.calls.length);
    } finally {await pipeline.close();}
});

const path=process.env.SOP_WIKIDATA5M_SQLITE;
test('ordinary Node chat cites exact graph rows and resumes source ambiguity via stable IDs',{skip:!path||!liveToolkit},async()=>{
    const pipeline=createWorkspacePipeline({graphDatabasePath:path,resources:{readers:new Map(),openCatalogFacts:async()=>
        ({lookup:()=>({status:'not-found'}),close(){}})}});
    try {
        const father=await exchange(pipeline,'Who is the father of Charles Darwin?',1);
        assert.match(father.answer,/Robert Waring Darwin/u);
        assert.deepEqual(father.sources.map(row=>[row.subject,row.predicate,row.object]),[['Q1035','P22','Q204473']]);
        assert.ok(father.sources[0].archiveUrl.endsWith('wikidata5m_all_triplet.txt.gz'));
        assert.equal(father.interpretation.description.complete,true);
        const occupations=await exchange(pipeline,'What was the occupation of Mary Shelley?',2);
        assert.deepEqual(new Set(occupations.sources.map(row=>row.object)),new Set(['Q36180','Q214917','Q6625963']));
        assert.ok(occupations.sources.every(row=>row.subject==='Q47152'&&row.predicate==='P106'));
        const ambiguous=await exchange(pipeline,'Who is the author of The Little Prince?',3);
        assert.match(ambiguous.answer,/“written by” \(P50\).*“lyrics by” \(P676\)/u);
        assert.equal(ambiguous.sources?.length??0,0);
        const cancelled=await exchange(pipeline,'Cancel',4);
        assert.match(cancelled.answer,/declined|cancelled/i);
        const subject=await exchange(pipeline,'Who is the author of Hamlet?',5);
        assert.match(subject.answer,/Q41567.*Q3333989/u);
        const invalid=await exchange(pipeline,'Q999',6);
        assert.deepEqual(invalid.calls,[]);
        const relation=await exchange(pipeline,'Q41567',7);
        assert.match(relation.answer,/P50.*P676/u);
        const resolved=await exchange(pipeline,'P50',8);
        assert.match(resolved.answer,/Shakspere, William \(Q692\)/u);
        assert.deepEqual(resolved.sources.map(row=>[row.subject,row.predicate,row.object]),[['Q41567','P50','Q692']]);
        const factual=await exchange(pipeline,'What is the capital of Vanuatu?',9);
        assert.match(factual.answer,/Port Vila/u);
        assert.equal(factual.sources[0].source,'GeoNames');
        assert.match(factual.sources[0].packageDigest,/^[a-f0-9]{64}$/u);
        assert.deepEqual(factual.sources[0].datasets,['countries.sop']);
        assert.match(factual.sources[0].url,/countryInfo\.txt$/u);
    } finally {await pipeline.close();}
});

test('opt-in graph strategy executes nested goals from the ordinary Node reader',{skip:!path||!liveToolkit},async()=>{
    const pipeline=createWorkspacePipeline({graphDatabasePath:path,graphRelationalQueries:true,interpretationMode:'strict'});
    try{
        const occupation=await exchange(pipeline,'What is the occupation of the spouse of Marie Curie?',1);
        assert.ok(occupation.stages.some(row=>row.originalSemanticGoal?.includes('concept="spouse"')));
        assert.match(occupation.answer,/Q169470/);
        assert.ok(occupation.sources.some(row=>row.subject==='Q7186'&&row.predicate==='P26'&&row.object==='Q37463'));
        assert.deepEqual(occupation.sources.filter(row=>row.predicate==='P106').map(row=>row.object),['Q169470','Q593644']);

        const father=await exchange(pipeline,'What is the father of the spouse of Mary Shelley?',2);
        assert.match(father.answer,/Q7807514/);
        assert.ok(father.sources.some(row=>row.subject==='Q47152'&&row.predicate==='P26'));
        assert.ok(father.sources.some(row=>row.predicate==='P22'&&row.object==='Q7807514'));

        const capital=await exchange(pipeline,'What is the capital of Vanuatu?',3);
        assert.match(capital.answer,/Port Vila/u);
        assert.equal(capital.sources[0].source,'GeoNames');
    }finally{await pipeline.close();}
});

test('nested graph questions show unresolved candidates and only actually verified progress',{skip:!path||!liveToolkit},async()=>{
    const pipeline=createWorkspacePipeline({graphDatabasePath:path,graphRelationalQueries:true,interpretationMode:'strict'});
    try{
        const ambiguous=await exchange(pipeline,'What is the citizenship of the author of Hamlet?',1);
        assert.match(ambiguous.answer,/Q41567.*Q3333989/u);
        assert.match(ambiguous.answer,/Ask the full question again/u);
        assert.match(ambiguous.answer,/straight play/u);
        assert.ok(ambiguous.sources.some(row=>row.subject==='Q41567'&&row.predicate==='P31'&&row.candidateEvidence));
        assert.ok(ambiguous.sources.every(row=>row.candidateEvidence&&(!row.subject||row.predicate==='P31')));
        assert.ok(ambiguous.stages.some(row=>row.proof?.some(step=>step.investigation?.role==='identity')));
        const bare=await exchange(pipeline,'Q41567',2);
        assert.equal(bare.calls.length,0);
        const relation=await exchange(pipeline,'What is the country of the capital of France?',3);
        assert.match(relation.answer,/capital.*France.*Paris.*P17.*P3005/u);
        assert.ok(relation.sources.some(row=>row.subject==='Q142'&&row.predicate==='P36'&&row.object==='Q90'));
        assert.ok(relation.sources.every(row=>row.predicate!=='P17'&&row.predicate!=='P3005'));
        const multiple=await exchange(pipeline,'What is the country of the occupation of Mary Shelley?',4);
        assert.match(multiple.answer,/occupation.*Mary Shelley.*A single value.*occupation/u);
        assert.ok(multiple.sources.some(row=>row.subject==='Q47152'&&row.predicate==='P106'));
        assert.ok(multiple.sources.every(row=>row.predicate!=='P17'&&row.predicate!=='P3005'));
        const conditional=await exchange(pipeline,'What is the father of the spouse of Mary Shelley if she remarried?',5);
        assert.equal(conditional.calls.length,0);
        assert.equal(conditional.sources?.length??0,0);
    }finally{await pipeline.close();}
});

test('the graph provider verifies the same typed location role as the shared property projector',{skip:!path||!liveToolkit},async()=>{
    const pipeline=createWorkspacePipeline({graphDatabasePath:path});
    try{
        const reply=await exchange(pipeline,'Where did Galileo Galilei die?',1);
        assert.match(reply.answer,/Arcetri/iu);
        const trace=reply.stages.find(row=>row.projection?.semanticPattern?.requestedRole==='location');
        assert.ok(trace);
        assert.match(trace.request,/answer.semantic-source-property/u);
        assert.deepEqual(reply.sources.map(row=>[row.subject,row.predicate,row.object]),[['Q307','P20','Q2031761']]);
    }finally{await pipeline.close();}
});
