import assert from 'node:assert/strict';
import test from 'node:test';
import {importLocalNlu,offlineNluFetch,readNluConfig} from '../benchmarks/receipt-continuation/nlu-config.mjs';
import {createWorkspacePipeline} from '../scripts/node-pipeline.mjs';
import {evaluateArchive,fixtureFamily,fixtureQuestion,makeArchive} from '../../goal-to-tool/skills/typed-obligations/fixtures.mjs';

function controlledReader(circuit){
    return {readers:new Map([['rvss',{async propose(){return {candidates:[{sop:'fixture-syntax'}]};}}]]),
        nlu:{async createGoalSession(){return {
            async send(input){return {goals:typeof input==='string'?[{kind:'query',sop:circuit()}]:[]};},
            async close(){},
        };}}};
}
async function reply(pipeline,id,text,reader='rvss'){
    const traces=[];
    let final;
    await pipeline.handleTurn({id,text,reader,spellingMode:'off'},event=>{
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
        assert.ok(!initial.calls.some(row=>row.tool==='reason.calendar-day'));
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

test('the pinned actual formalizer supplies a calendar bound to ordinary strict Node chat',{
    skip:!process.env.SOP_NLU_CONFIG,
},async()=>{
    const config=await readNluConfig(process.env.SOP_NLU_CONFIG);
    const priorFetch=globalThis.fetch;
    const offline=offlineNluFetch(config);
    const packaged=new URL('../docs/build/',import.meta.url).href;
    globalThis.fetch=(input,init)=>{
        const href=input instanceof Request?input.url:String(input);
        return href.startsWith(packaged)?priorFetch(input,init):offline(input,init);
    };
    const archive={...makeArchive(7),label:'Linden Research'};
    const resources={readers:new Map(),nlu:await importLocalNlu(config)};
    const variants=[
        {text:'What is the latest report published by Linden Research after January 1, 2020?',bound:'2020-01-01',comparison:'after'},
        {text:'Which is the latest report published by Linden Research until March 14, 2022?',bound:'2022-03-14',comparison:'until'}
    ];
    try{
        for(const reader of ['rvss','brainvss']){
            const revised={...archive,revision:'r2',
                items:archive.items.map((item,index)=>index===0?{...item,date:'2035-07-01'}:item)};
            let source=archive;
            const pipe=createWorkspacePipeline({resources,typedObligations:{
                providers:[...fixtureFamily(archive,'calendar-archive'),...fixtureFamily(revised,'revised-calendar-archive')],
                getScope:()=>({source:source.source,revision:source.revision})},interpretationMode:'strict'});
            try{
                for(const [id,variant] of [variants[0],variants[0],{...variants[0],revision:'r2'},{...variants[1],revision:'r2'}].entries()){
                    source=variant.revision?revised:archive;
                    const {final,calls,traces}=await reply(pipe,id+1,variant.text,reader);
                    const expected=evaluateArchive(source,variant);
                    assert.ok(calls.some(row=>row.tool==='reason.calendar-day'),JSON.stringify({final,calls,traces}));
                    assert.ok(final.sources?.length,final.answer);
                    assert.ok(final.sources.every(row=>row.sourceRevision===source.revision));
                    if(expected.empty)assert.match(final.answer,/no qualifying records/u);
                    else {
                        assert.match(final.answer,/requested extremum/u);
                        for(const winner of expected.winners)assert.ok(final.answer.includes(winner),final.answer);
                    }
                    const projection=traces.find(row=>row.projection?.obligation)?.projection;
                    assert.equal(projection.originalSemanticGoal,final.interpretation.description.circuits[0]);
                    assert.deepEqual(projection.pending,[]);
                }
            }finally{await pipe.close();}
            const scalarArchive={...makeArchive(7,{seed:19}),label:'Dunlow'};
            const scalarPipe=createWorkspacePipeline({resources,interpretationMode:'strict',typedObligations:{
                providers:fixtureFamily(scalarArchive,'scalar-owner-archive'),
                source:scalarArchive.source,revision:scalarArchive.revision
            }});
            try{
                const window={bound:'1900-01-01',comparison:'after'};
                const {final,calls,traces}=await reply(scalarPipe,1,
                    'What is the latest report published by Dunlow after January 1, 1900?',reader);
                const expected=evaluateArchive(scalarArchive,window);
                assert.match(final.answer,/requested extremum/u);
                for(const winner of expected.winners)assert.ok(final.answer.includes(winner),final.answer);
                assert.ok(final.answer.includes(expected.bestDate));
                assert.ok(final.sources?.length);
                const identity=calls.find(row=>row.tool==='scalar-owner-archive.identify');
                assert.equal(identity?.args.label,'Dunlow');
                const projection=traces.find(row=>row.projection?.obligation)?.projection;
                assert.equal(projection.originalSemanticGoal,final.interpretation.description.circuits[0]);
                assert.ok(projection.consumed.some(row=>row.role==='agent'&&row.kind==='string'&&row.value==='Dunlow'));
                assert.deepEqual(projection.pending,[]);
            }finally{await scalarPipe.close();}

        }
    }finally{globalThis.fetch=priorFetch;}
});
