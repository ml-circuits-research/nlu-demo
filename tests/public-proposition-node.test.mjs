import assert from 'node:assert/strict';
import {access} from 'node:fs/promises';
import test from 'node:test';
import {createWorkspacePipeline} from '../scripts/node-pipeline.mjs';

const live=await access(new URL('../../goal-to-tool/skills/public-proposition-evidence/index.mjs',import.meta.url))
    .then(()=>true,()=>false);
async function exchange(pipeline,text,id){
    let final, trace;
    await pipeline.handleTurn({text,id,reader:'auto',spellingMode:'off'},event=>{
        if(event.answer)final=event;
        if(event.stage===3&&event.detail)try{trace=JSON.parse(event.detail);}catch{}
    });
    return {final,trace};
}

test('optional public evidence returns attributable partials for original unsupported propositions',{skip:!live},async()=>{
    const pipeline=createWorkspacePipeline({publicPropositionEvidence:true});
    try{
        const comparative=await exchange(pipeline,'Is Lake Como larger than Lake Garda?',1);
        assert.equal(comparative.final.status,'partial');
        assert.equal(comparative.final.epistemic,'candidate');
        assert.equal(comparative.trace.openGoal,true);
        assert.equal(comparative.trace.status,'blocked');
        assert.match(comparative.trace.originalSemanticGoal,/standard=\$q/);
        assert.match(comparative.final.answer,/third largest lake in Italy/);
        assert.ok(comparative.final.sources.some(row=>row.title==='Lake Como'&&row.quote.includes('Lake Garda')&&
            row.text.slice(row.start,row.end)===row.quote));
        const authored=await exchange(pipeline,'Did Mary Shelley write Frankenstein?',2);
        assert.equal(authored.final.status,'partial');
        assert.match(authored.final.answer,/writing the novel Frankenstein/);
        assert.ok(authored.final.sources.some(row=>row.title==='Mary Shelley'&&row.sourceRevision&&row.version));
        const temporal=await exchange(pipeline,'Did Vaslav Nijinsky perform in Paris before 1915?',3);
        assert.ok(!temporal.final.sources?.length);
        assert.match(temporal.trace.originalSemanticGoal,/relation=before theme=1915/);
        assert.equal(temporal.trace.status,'blocked');
    }finally{await pipeline.close();}
});

test('ordinary and strict Node modes leave public proposition recovery off',{skip:!live},async()=>{
    for(const settings of [{},{interpretationMode:'strict',publicPropositionEvidence:true}]){
        const pipeline=createWorkspacePipeline(settings);
        try{
            const {final,trace}=await exchange(pipeline,'Is Lake Como larger than Lake Garda?',1);
            assert.notEqual(final.status,'partial');
            assert.equal(trace.calls?.length??0,0);
        }finally{await pipeline.close();}
    }
});
