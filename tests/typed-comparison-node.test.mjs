import assert from 'node:assert/strict';
import {access} from 'node:fs/promises';
import test from 'node:test';
import {createWorkspacePipeline} from '../scripts/node-pipeline.mjs';

const live=await access(new URL('../../goal-to-tool/skills/typed-comparison/index.mjs',import.meta.url))
    .then(()=>true,()=>false);
async function exchange(pipeline,text,id){
    let final,trace;
    await pipeline.handleTurn({text,id,reader:'rvss',spellingMode:'off'},event=>{
        if(event.answer)final=event;
        if(event.stage===3&&event.detail)try{trace=JSON.parse(event.detail);}catch{}
    });
    return {final,trace};
}

test('live ordinary Node queries compare supplied source values and cite both records',{skip:!live},async()=>{
    const pipeline=createWorkspacePipeline({typedComparisons:true});
    try{
        const cases=[
            ['Is Germany larger in area than Poland?','Yes.',/357021.*312685/u,'area'],
            ['Does Norway have a smaller population than Spain?','Yes.',/5610870.*49355143/u,'population'],
            ['Is Marie Curie older than Albert Einstein?','Yes.',/1867 CE.*1879 CE/u,'birth_year'],
            ['Is Albert Einstein older than Marie Curie?','No.',/1879 CE.*1867 CE/u,'birth_year']
        ];
        for(const [index,[question,answer,values,field]] of cases.entries()){
            const {final,trace}=await exchange(pipeline,question,index+1);
            assert.ok(final.answer.startsWith(answer),final.answer);
            assert.match(final.answer,values);
            assert.equal(final.sources.length,2);
            assert.ok(final.sources.every(row=>row.recordId&&row.sourceField===field));
            assert.match(trace.originalSemanticGoal,/polarity=asked/u);
            assert.equal(trace.calls.length,3);
        }
        const time=await exchange(pipeline,'Was Ada Lovelace older than Florence Nightingale in 1900?',5);
        assert.ok(!time.trace?.calls?.some(call=>call.tool.includes('measurement')));
        const bare=await exchange(pipeline,'Is Poland larger than Germany?',6);
        assert.ok(!bare.trace?.calls?.some(call=>call.tool.includes('measurement')));
        for(const [index,text] of ['Is Marie Curie older than Freya Zinn?',
            'Is Freya Zinn older than Marie Curie?'].entries()){
            const {final,trace}=await exchange(pipeline,text,index+7);
            assert.equal(final.status,'partial');
            assert.match(final.answer,/Marie Curie.*1867 CE.*Freya Zinn/u);
            assert.deepEqual(final.sources.map(row=>row.recordId),['20408']);
            assert.equal(trace.openGoal,true);
            assert.equal(trace.calls.length,2);
        }
    }finally{await pipeline.close();}
});

test('ordinary nominal sibling questions retain the city class and use actual elevation records',{skip:!live},async()=>{
    const pipeline=createWorkspacePipeline({typedComparisons:true});
    try{
        const solved=await exchange(pipeline,'Which city has the highest elevation, Kathmandu or Flagstaff?',1);
        assert.match(solved.final.answer,/^Flagstaff\. Recorded elevation.*1317 m.*2104 m/u);
        assert.deepEqual(solved.final.sources.map(row=>row.recordId),['1283240','5294810']);
        assert.equal(solved.trace.projection.semanticPattern.pattern,'scoped_have_max');
        assert.equal(solved.trace.calls.at(-1).args.entityClass,'city');
        const partial=await exchange(pipeline,'Which city has the greatest elevation, Kathmandu or Nairobi?',2);
        assert.equal(partial.final.status,'partial');
        assert.match(partial.final.answer,/Kathmandu.*1317 m.*Nairobi/u);
        assert.deepEqual(partial.final.sources.map(row=>row.recordId),['1283240']);
    }finally{await pipeline.close();}
});
