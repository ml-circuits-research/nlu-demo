import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';
import {execFileSync} from 'node:child_process';
import {mkdtemp,readFile,rm,writeFile} from 'node:fs/promises';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
import test from 'node:test';
import {gzipSync} from 'node:zlib';
import {createWorkspacePipeline,disposeWorkspacePropertyHypotheses} from '../scripts/node-pipeline.mjs';
import {leasePropertyHypotheses} from '../scripts/node-relation-hypotheses.mjs';
import {buildGraphDatabase} from '../../goal-to-tool/skills/knowledge-graph/build.mjs';

const vocabularyPath=process.env.SOP_PROPERTY_VOCABULARY_SQLITE;
const assets=process.env.SOP_PROPERTY_HYPOTHESIS_ASSETS;
const root=new URL('../../goal-to-tool/',import.meta.url);
const digest=bytes=>createHash('sha256').update(bytes).digest('hex');
async function fixture(t){
    const folder=await mkdtemp(join(tmpdir(),'property-hypotheses-node-'));
    t.after(()=>rm(folder,{recursive:true,force:true}));
    const graph=join(folder,'edges.gz'),archive=join(folder,'aliases.tar.gz'),destination=join(folder,'source.sqlite');
    await Promise.all([
        writeFile(graph,gzipSync('Q1\tP1303\tQ2\nQ3\tP1412\tQ4\nQ5\tP106\tQ6\n')),
        writeFile(join(folder,'wikidata5m_entity.txt'),'Q1\tDorian Field\nQ2\tGlass Harp\nQ3\tRhea Marlowe\nQ4\tEldish\nQ5\tAnya Fox\nQ6\tBaker\n'),
        writeFile(join(folder,'wikidata5m_relation.txt'),'P1303\tinstrument\nP1412\tlanguages spoken, written or signed\nP106\toccupation\n'),
    ]);
    execFileSync('tar',['-czf',archive,'-C',folder,'wikidata5m_entity.txt','wikidata5m_relation.txt']);
    await buildGraphDatabase({graph,archive,destination,
        expectedGraph:digest(await readFile(graph)),expectedAliases:digest(await readFile(archive))});
    return destination;
}

async function ask(pipe,id,text){
    let final;
    const attempts=[];
    await pipe.handleTurn({id,text,reader:'auto',spellingMode:'off'},event=>{
        if(event.stage===3)attempts.push(...[JSON.parse(event.detail)].flat());
        if(event.answer)final=event;
    });
    assert.ok(final&&!final.failed);
    const allCalls=rows=>[rows].flat().flatMap(row=>[...(row.calls??[]),...allCalls(row.recoveryTrace??[])]);
    return {...final,attempts,calls:allCalls(attempts)};
}

test('opt-in hypotheses do not open unavailable assets on an ordinary solved turn',async()=>{
    const pipe=createWorkspacePipeline({graphDatabasePath:'/no-such-source.sqlite',
        propertyHypothesisAssets:{mode:'lexical',vocabularyPath:'/no-such-vocabulary.sqlite'}});
    try{
        const solved=await ask(pipe,1,'What is 7 plus 8?');
        assert.match(solved.answer,/15/u);
        assert.ok(solved.calls.every(call=>!call.tool.includes('hypotheses')));
    }finally{await pipe.close();}
});

test('caller-owned sessions reuse an index after earlier pipeline disposal and can close the pool',
    {skip:!vocabularyPath},async()=>{
    const context={};
    const config={mode:'lexical',vocabularyPath};
    const first=leasePropertyHypotheses(context,root,config,{retain:true});
    const previous=await first.open();
    assert.ok(previous);
    await first.close();
    const second=leasePropertyHypotheses(context,root,config,{retain:true});
    assert.equal(await second.open(),previous);
    await second.close();
    await disposeWorkspacePropertyHypotheses(context,root);
    const third=leasePropertyHypotheses(context,root,config);
    assert.notEqual(await third.open(),previous);
    await third.close();
});

test('actual semantic metadata retrieval binds an independently loaded graph through ordinary Node',
    {skip:!vocabularyPath||!assets},async t=>{
    const graphDatabasePath=await fixture(t);
    const vectorDirectory=join(assets,'source-assets');
    const manifestDigest=digest(await readFile(join(vectorDirectory,'vectors.metadata')));
    const config={vocabularyPath,vectorDirectory,manifestDigest,modelPath:join(assets,'model_qint8_arm64.onnx')};
    const resources={readers:new Map()};
    const pipe=createWorkspacePipeline({resources,graphDatabasePath,propertyHypothesisAssets:config});
    try{
        const shared=await ask(pipe,1,'Which instrument did Dorian Field play?');
        assert.match(shared.answer,/Glass Harp.*remains unconfirmed/u);
        assert.equal(shared.status,'partial');
        const changed=await ask(pipe,2,'Which languages did Rhea Marlowe speak?');
        assert.match(changed.answer,/Eldish.*remains unconfirmed/u);
        assert.equal(changed.status,'partial');
        assert.ok(changed.sources.some(row=>row.subject==='Q3'&&row.predicate==='P1412'&&row.object==='Q4'));
        assert.ok(changed.calls.some(call=>call.tool==='graph.inspect-relation-hypothesis'));
        const unrelated=await ask(pipe,3,'Who mentored Anya Fox?');
        assert.doesNotMatch(unrelated.answer,/Baker/u);
        assert.ok(!unrelated.calls.some(call=>call.tool==='graph.inspect-relation-hypothesis'));
        const nominal=await ask(pipe,4,'What is the language of Rhea Marlowe?');
        assert.match(nominal.answer,/Eldish.*remains unconfirmed/u);
        const originalRun=nominal.attempts.find(row=>row.calls?.some(call=>call.tool==='graph.inspect-relation-hypothesis'));
        assert.ok(originalRun);
        assert.match(originalRun.request,/concept="answer.named-source-field"/u);
        assert.match(originalRun.originalSemanticGoal,/possessor=/u);
        assert.ok(originalRun.calls.some(call=>call.tool==='public-property.find-sources'));
        for(const call of originalRun.calls.filter(call=>
            ['knowledge.rank-relation-hypotheses','graph.inspect-relation-hypothesis'].includes(call.tool))){
            assert.equal(call.args.request.sop,originalRun.originalSemanticGoal);
        }
        assert.ok(originalRun.calls.some(call=>call.tool==='knowledge.rank-relation-hypotheses'));
        const traceRows=rows=>[rows].flat().flatMap(row=>[row,...traceRows(row.recoveryTrace??[])]);
        for(const row of traceRows(nominal.attempts)){
            assert.ok(!row.request?.includes('investigate.scoped-relation'));
            if(row.calls?.some(call=>call.tool==='knowledge.rank-relation-hypotheses'))
                assert.equal(row.request,originalRun.request);
        }
        const qualified=await ask(pipe,5,'What is the principal instrument of Dorian Field?');
        assert.match(qualified.answer,/Glass Harp.*did not establish property modifier/u);
        const verified=await ask(pipe,6,'What is the occupation of Anya Fox?');
        assert.match(verified.answer,/Baker/u);
        assert.ok(verified.sources.some(row=>row.subject==='Q5'&&row.predicate==='P106'&&row.object==='Q6'));
        assert.ok(!verified.calls.some(call=>call.tool==='knowledge.rank-relation-hypotheses'));
    }finally{await pipe.close();await disposeWorkspacePropertyHypotheses(resources,root);}
    for(const [mode,interpretationMode] of [['lexical','tolerant'],['semantic','strict']]){
        const baseline=createWorkspacePipeline({graphDatabasePath,interpretationMode,propertyHypothesisAssets:{...config,mode}});
        try{
            const same=await ask(baseline,1,'Which languages did Rhea Marlowe speak?');
            assert.doesNotMatch(same.answer,/Eldish/u);
            assert.ok(!same.calls.some(call=>call.tool==='graph.inspect-relation-hypothesis'));
            if(interpretationMode==='strict')assert.ok(!same.calls.some(call=>call.tool==='knowledge.rank-relation-hypotheses'));
        }finally{await baseline.close();}
    }
});
