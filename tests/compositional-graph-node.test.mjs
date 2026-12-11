import assert from 'node:assert/strict';
import test from 'node:test';
import {createWorkspacePipeline} from '../scripts/node-pipeline.mjs';

const graphDatabasePath=process.env.SOP_WIKIDATA5M_SQLITE;
async function turn(pipe,text,id){
    let final;
    const attempts=[];
    await pipe.handleTurn({id,text,reader:'auto',spellingMode:'off'},event=>{
        if(event.stage===3)attempts.push(...[JSON.parse(event.detail)].flat());
        if(event.answer)final=event;
    });
    assert.ok(final&&!final.failed);
    return {...final,attempts};
}

test('optional composition gives cited values and preserves ambiguous semantic owners in ordinary Node',{
    skip:!graphDatabasePath
},async()=>{
    const pipe=createWorkspacePipeline({graphDatabasePath,compositionalGraphQueries:true,interpretationMode:'strict'});
    try{
        const solved=await turn(pipe,'What is the occupation of the spouse of Marie Curie?',1);
        assert.match(solved.answer,/Physicist and Chemist/u);
        assert.ok(solved.sources.some(row=>row.subject==='Q7186'&&row.predicate==='P26'&&row.object==='Q37463'));
        assert.deepEqual(solved.sources.filter(row=>row.predicate==='P106').map(row=>row.object),['Q169470','Q593644']);
        assert.ok(solved.attempts.some(row=>row.originalSemanticGoal?.includes('concept="spouse"')));

        const ambiguous=await turn(pipe,'What is the citizenship of the author of Hamlet?',2);
        assert.match(ambiguous.answer,/possible matches/u);
        assert.match(ambiguous.answer,/Q41567/u);
        assert.match(ambiguous.answer,/Q3333989/u);
        assert.ok(ambiguous.sources.length>=2&&ambiguous.sources.every(row=>row.candidateEvidence));
        assert.equal(ambiguous.status,'partial');

        const retained=await turn(pipe,'What is the material of the sculpture The Thinker?',3);
        assert.match(retained.answer,/possible matches/u);
        assert.match(retained.answer,/did not establish the concept criteria/u);
        assert.equal(retained.status,'partial');
        assert.ok(retained.sources.every(row=>row.candidateEvidence));

        const single=await turn(pipe,'What is the capital of Vanuatu?',4);
        assert.match(single.answer,/Port Vila/u);
        assert.equal(single.sources[0].source,'GeoNames');
    }finally{await pipe.close();}
});
