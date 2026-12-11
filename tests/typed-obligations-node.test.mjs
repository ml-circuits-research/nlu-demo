import assert from 'node:assert/strict';
import test from 'node:test';
import {createWorkspacePipeline} from '../scripts/node-pipeline.mjs';
import {evaluateArchive,fixtureFamily,fixtureQuestion,makeArchive} from '../../goal-to-tool/skills/typed-obligations/fixtures.mjs';

function controlledReader(circuit){
    return {readers:new Map([['rvss',{async propose(){return {candidates:[{sop:'fixture-syntax'}]};}}]]),
        nlu:{async createGoalSession(){return {
            async send(input){return {goals:typeof input==='string'?[{kind:'query',sop:circuit()}]:[]};},
            async close(){},
        };}}};
}
async function reply(pipeline,id,text){
    const traces=[];
    let final;
    await pipeline.handleTurn({id,text,reader:'rvss',spellingMode:'off'},event=>{
        if(event.stage===3)traces.push(...[JSON.parse(event.detail)].flat());
        if(typeof event.answer==='string')final=event;
    });
    const calls=traces.flatMap(row=>[...row.calls??[],...(row.priorNativeAttempts??[]).flatMap(attempt=>attempt.calls??[])]);
    return {final,calls,traces};
}

test('ordinary Node retains scope-qualified identity and runs a fresh goal after a revision change',async()=>{
    const first=makeArchive(7);
    const next={...first,revision:'r2',items:first.items.map((row,index)=>index===0?{...row,date:'2097-02-18'}:row)};
    let selected=first,query={};
    const providers=[...fixtureFamily(first,'archive-original'),...fixtureFamily(next,'archive-updated')];
    const pipeline=createWorkspacePipeline({resources:controlledReader(()=>fixtureQuestion(selected,query)),
        typedObligations:{providers,getScope:()=>({source:selected.source,revision:selected.revision})},
        interpretationMode:'strict'});
    try{
        const initial=await reply(pipeline,1,'Which report by Linden Research 1 is latest after January 1, 2020?');
        for(const winner of evaluateArchive(first).winners)assert.ok(initial.final.answer.includes(winner),initial.final.answer);
        assert.ok(initial.calls.some(row=>row.tool==='archive-original.identify'));
        assert.ok(initial.final.sources?.every(row=>row.sourceRevision===first.revision));
        query={comparison:'before',bound:'2027-01-01',order:'min'};
        const sameSource=await reply(pipeline,2,'Which report by Linden Research 1 is earliest before 2027?');
        for(const winner of evaluateArchive(first,query).winners)assert.ok(sameSource.final.answer.includes(winner),sameSource.final.answer);
        assert.ok(!sameSource.calls.some(row=>row.tool.endsWith('.identify')));
        selected=next;
        query={};
        const newer=await reply(pipeline,3,'Which report by Linden Research 1 is now latest after 2020?');
        for(const winner of evaluateArchive(next).winners)assert.ok(newer.final.answer.includes(winner),newer.final.answer);
        assert.ok(newer.calls.some(row=>row.tool==='archive-updated.identify'));
        assert.ok(newer.calls.every(row=>!row.tool.startsWith('archive-original.')));
        assert.ok(newer.final.sources?.every(row=>row.sourceRevision===next.revision));
        assert.equal(newer.final.interpretation.description.circuits[0],fixtureQuestion(next));
    }finally{await pipeline.close();}
});

test('a native incomplete source remains open and an unsupported original slot is retained',async()=>{
    const archive=makeArchive(7,{enumerationComplete:false});
    let circuit=fixtureQuestion(archive);
    const providers=fixtureFamily(archive,'incomplete-archive');
    const pipeline=createWorkspacePipeline({resources:controlledReader(()=>circuit),
        typedObligations:{providers,source:archive.source,revision:archive.revision},
        interpretationMode:'strict'});
    try{
        const incomplete=await reply(pipeline,1,'Which report by Linden Research 1 is latest after 2020?');
        assert.doesNotMatch(incomplete.final.answer,/at the requested extremum/u);
        assert.ok(incomplete.calls.some(row=>row.tool==='incomplete-archive.enumerate'));
        circuit=circuit.replace('time=$window','location="Rome" time=$window');
        const constrained=await reply(pipeline,2,'Which report was published in Rome?');
        assert.equal(constrained.final.interpretation.description.circuits[0],circuit);
        assert.ok(!constrained.calls.some(row=>row.tool.startsWith('incomplete-archive.')));
    }finally{await pipeline.close();}
});

test('ordinary Node keeps the original typed request while a scoped miss or partial read is replaced',async()=>{
    const archive=makeArchive(6);
    const original=fixtureQuestion(archive);
    for(const fail of ['miss','partial']){
        const path='limited-'+fail;
        const weak=fixtureFamily({...archive,enumerationComplete:fail!=='partial'},path,{cost:0,emptyRead:fail==='miss'});
        const strong=fixtureFamily(archive,'available');
        const pipe=createWorkspacePipeline({resources:controlledReader(()=>original),
            typedObligations:{source:archive.source,revision:archive.revision,providers:[weak[1],...strong]},
            interpretationMode:'strict'});
        try{
            const {final,calls,traces}=await reply(pipe,1,'Which qualifying report was published latest?');
            assert.ok(calls.some(call=>call.tool===path+'.enumerate'));
            assert.ok(calls.some(call=>call.tool==='available.enumerate'));
            assert.match(final.answer,/requested extremum/u);
            for(const winner of evaluateArchive(archive).winners)assert.ok(final.answer.includes(winner));
            const terminal=traces.find(row=>row.projection?.obligation);
            assert.equal(terminal.projection.originalSemanticGoal,original);
        }finally{await pipe.close();}
    }
});
