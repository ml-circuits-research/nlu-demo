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

        const compound=await turn(pipe,'What is the calling code of Iceland?',5);
        assert.match(compound.answer,/calling code.*\+354/iu);
        assert.ok(compound.attempts.every(row=>!row.originalSemanticGoal||!row.requestText?.includes('answer.composed-source-property')));
    }finally{await pipe.close();}
});

test('described relative-clause queries read an inverse relation and keep an unproved scope open',{
    skip:!graphDatabasePath
},async()=>{
    const pipe=createWorkspacePipeline({graphDatabasePath,compositionalGraphQueries:true,interpretationMode:'strict'});
    try{
        const films=await turn(pipe,'Which films did Akira Kurosawa direct?',1);
        assert.match(films.answer,/yōjimbō|Seven Samurai/iu);
        assert.match(films.answer,/remains open/u);
        assert.equal(films.status,'partial');
        assert.ok(films.attempts.some(row=>row.originalSemanticGoal?.includes('concept="direct"')));
        const edges=films.sources.filter(row=>row.predicate==='P57');
        assert.ok(edges.length&&edges.every(row=>row.object==='Q8006'&&row.candidateEvidence));
    }finally{await pipe.close();}
});

test('ordinary packaged data retains a related value after an unresolved use relation',async()=>{
    const pipe=createWorkspacePipeline({interpretationMode:'tolerant'});
    try{
        const used=await turn(pipe,'What currency does Japan use?',1);
        assert.match(used.answer,/Yen \(JPY\)/u);
        assert.match(used.answer,/scope remains unresolved/u);
        assert.equal(used.status,'partial');
        assert.ok(used.sources.some(row=>row.source==='GeoNames'));
        const purpose=await turn(pipe,'What is the phone code for Estonia?',2);
        assert.match(purpose.answer,/\+372/u);
        assert.match(purpose.answer,/scope remains unresolved/u);
        assert.ok(purpose.sources.some(row=>row.source==='GeoNames'));
    }finally{await pipe.close();}
});

test('an independently installed non-graph provider answers the same ordinary described-goal route',async()=>{
    const [{semanticTool},{field,result}]=await Promise.all([
        import('../../goal-to-tool/tools/default/semantic-tool.mjs'),
        import('../../goal-to-tool/tools/default/reasoning-common.mjs'),
    ]);
    const fields={criteria:'Record',subject:'Record',field:'string'};
    const build=(name,concept,parameters,output,run)=>semanticTool({
        name,kind:'read',family:'knowledge',description:'Read the independent source fixture.',
        parameterOnly:true,nativeParameters:true,continueOnMiss:true,inputFields:[],
        parameters:parameters.map(key=>field(key,fields[key])),
        outputs:[field(output,'Record')],
        observedFacts:[{concept,required:true,parameters:Object.fromEntries(parameters.map(key=>[key,key])),
            outputs:{[output]:output},fields:{...Object.fromEntries(parameters.map(key=>[key,fields[key]])),[output]:'Record'}}],
        async run(args){
            const outcome=run(args);
            return outcome?result({[output]:outcome.value},outcome.summary,{epistemic:'observed',evidence:outcome.citations,
                facts:[{concept,...args,[output]:outcome.value}]}):result({},'No independently verified match.',{status:'not-found'});
        },
    });
    for(const [suffix,titles] of [['west',['Ash Passage','Tide Marker']],['east',['Snow Bridge','Glass Orchard']]]){
        const identity={id:'writer-1',source:'independent-'+suffix};
        const citations=titles.map((title,index)=>({id:suffix+'-'+index,title,source:'Independent transcript ledger',
            url:'https://example.test/fixture/'+suffix+'/'+index}));
        const names=build('ledger.identity_'+suffix,'composed-query-identity',['criteria'],'identity',({criteria})=>
            criteria.selector==='Mina Lowell'&&!criteria.pending.length?{value:identity,citations:[],summary:'Identified writer.'}:null);
        const relation=build('ledger.inner_'+suffix,'composed-described-identity',['subject','field','criteria'],'identity',()=>null);
        const terminal=build('ledger.query_'+suffix,'verified-described-entity',['subject','field','criteria'],'answer',
            ({subject,field,criteria})=>{
                const {criterion,pending}=criteria;
                if(subject.id!==identity.id||subject.source!==identity.source||field!=='write'||criterion.className!=='play'||
                    criterion.anchorRole!=='agent'||criterion.answerRole!=='theme'||
                    criterion.frameSlots.some(slot=>slot.state==='pending'&&(slot.role!=='tense'||slot.value!=='past'))||
                    pending.some(slot=>slot.role!=='quantity'||slot.value!=='several'))return null;
                return {value:{values:titles.map(label=>({label})),citations},citations,summary:'The ledger records '+titles.join(' and ')+'.'};
            });
        const pipe=createWorkspacePipeline({interpretationMode:'strict',
            loadCompositionalProvider:async()=>({tools:[names,relation,terminal]})});
        try{
            const final=await turn(pipe,'Which plays did Mina Lowell write?',1);
            assert.equal(final.answer,'The ledger records '+titles.join(' and ')+'.');
            assert.deepEqual(final.sources.map(source=>source.id),citations.map(citation=>citation.id));
        }finally{await pipe.close();}
    }
});

test('ordinary asked event participants share a declared relation in opposite directions',{
    skip:!graphDatabasePath
},async()=>{
    const pipe=createWorkspacePipeline({graphDatabasePath,compositionalGraphQueries:true,interpretationMode:'strict'});
    try{
        const author=await turn(pipe,'Who wrote The Silmarillion?',1);
        assert.equal(author.status,'partial');
        assert.match(author.answer,/Q892.*tense/u);
        assert.ok(author.attempts.some(row=>row.originalSemanticGoal?.includes('agent=asked')));
        assert.ok(author.sources.some(row=>row.subject==='Q79762'&&row.predicate==='P50'&&row.object==='Q892'));
        const works=await turn(pipe,'What did J. R. R. Tolkien write?',2);
        assert.equal(works.status,'partial');
        assert.match(works.answer,/Q15228.*tense/u);
        assert.ok(works.attempts.some(row=>row.originalSemanticGoal?.includes('theme=asked')));
        const records=works.sources.filter(row=>row.predicate==='P50');
        assert.ok(records.length>1&&records.every(row=>row.object==='Q892'&&row.candidateEvidence));
    }finally{await pipe.close();}
});
