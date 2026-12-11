import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';
import {execFileSync} from 'node:child_process';
import {mkdtemp,readFile,rm,writeFile} from 'node:fs/promises';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
import {gzipSync} from 'node:zlib';
import test from 'node:test';
import {createWorkspacePipeline} from '../scripts/node-pipeline.mjs';
import {buildGraphDatabase} from '../../goal-to-tool/skills/knowledge-graph/build.mjs';

async function graphFixture(t){
    const folder=await mkdtemp(join(tmpdir(),'node-cardinality-'));
    t.after(()=>rm(folder,{recursive:true,force:true}));
    const graph=join(folder,'edges.gz'),archive=join(folder,'aliases.tar.gz'),destination=join(folder,'source.sqlite');
    await Promise.all([
        writeFile(graph,gzipSync('Q2\tP50\tQ1\nQ3\tP50\tQ1\nQ4\tP50\tQ1\nQ2\tP31\tQ5\nQ3\tP31\tQ5\n')),
        writeFile(join(folder,'wikidata5m_entity.txt'),'Q1\tIris Thorne\nQ2\tGlass Meadow\nQ3\tQuiet Beacon\nQ4\tSkyward Post\nQ5\tpoem\n'),
        writeFile(join(folder,'wikidata5m_relation.txt'),'P50\tauthor\nP31\tinstance of\n'),
    ]);
    execFileSync('tar',['-czf',archive,'-C',folder,'wikidata5m_entity.txt','wikidata5m_relation.txt']);
    const digest=bytes=>createHash('sha256').update(bytes).digest('hex');
    await buildGraphDatabase({graph,archive,destination,
        expectedGraph:digest(await readFile(graph)),expectedAliases:digest(await readFile(archive))});
    return destination;
}

async function turn(pipe,id,text){
    let final;
    const attempts=[];
    await pipe.handleTurn({id,text,reader:'auto',spellingMode:'off'},event=>{
        if(event.stage===3)attempts.push(...[JSON.parse(event.detail)].flat());
        if(event.answer)final=event;
    });
    assert.ok(final&&!final.failed);
    return {...final,attempts};
}

test('ordinary Node reads exact relation and classification rows for a scoped lower bound',async t=>{
    const graphDatabasePath=await graphFixture(t);
    const pipe=createWorkspacePipeline({graphDatabasePath,compositionalGraphQueries:true,interpretationMode:'strict'});
    try{
        const result=await turn(pipe,1,'How many poems did Iris Thorne write?');
        assert.equal(result.status,'partial');
        assert.match(result.answer,/records at least 2 members.*poem.*scope .* remains open/iu);
        assert.deepEqual(new Set(result.sources.filter(row=>row.predicate==='P31').map(row=>row.subject)),new Set(['Q2','Q3']));
        const attempt=result.attempts.find(row=>row.originalSemanticGoal?.includes('quantity=asked'));
        assert.ok(attempt?.calls.some(call=>call.tool==='reason.count-recorded-class-members'));
        assert.ok(!attempt.calls.some(call=>call.tool==='reason.close-scoped-class-cardinality'));

        const qualified=await turn(pipe,2,'How many poems did Iris Thorne write after 1992?');
        assert.equal(qualified.status,'partial');
        assert.match(qualified.answer,/scope .* remains open/iu);
        assert.match(qualified.answer,/does not establish .*time/iu);
        assert.ok(qualified.attempts.some(row=>row.originalSemanticGoal?.includes('relation=after')));
        assert.ok(!qualified.attempts.flatMap(row=>row.calls??[]).some(call=>call.tool==='reason.close-scoped-class-cardinality'));

        const missing=await turn(pipe,3,'How many poems did Anton Fenn write?');
        assert.equal(missing.sources?.length??0,0);
        assert.doesNotMatch(missing.answer,/records (?:at least )?\d+/iu);
    }finally{await pipe.close();}
});
