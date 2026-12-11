import assert from 'node:assert/strict';
import test from 'node:test';
import {createHash} from 'node:crypto';
import {execFileSync} from 'node:child_process';
import {mkdtemp,readFile,rm,writeFile} from 'node:fs/promises';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
import {gzipSync} from 'node:zlib';
import {buildGraphDatabase} from '../../goal-to-tool/skills/knowledge-graph/build.mjs';
import {createWorkspacePipeline} from '../scripts/node-pipeline.mjs';
import {field,result} from '../../goal-to-tool/tools/default/reasoning-common.mjs';
import {semanticTool} from '../../goal-to-tool/tools/default/semantic-tool.mjs';
import {nestedPropertyProbe,nestedRelationProbe} from '../../goal-to-tool/skills/compositional-query/nested-provider.mjs';

const keys={subject:'Record',field:'string',criteria:'Record'};
const original=(reverse=false)=>'@q semantic-goal.query concept="texture" possessor=$subject\n'+
    '@subject semantic-goal.query concept="vessel" property=$event identity=asked\n'+
    '@event semantic-goal.info concept="restore" polarity=negative '+(reverse?'agent=$subject theme=$person':'agent=$person theme=$subject')+
    ' time=1798\n@person semantic-goal.query name="Iven" name="Marr"';
const text='What is the texture of the vessel restored by Iven Marr?';
const anchor={id:'iv-21',source:'catalog',revision:'v1'};
const citation=(id)=>({id,url:'https://example.test/archive/'+id});

function fixture(sop){
    const name='rvss';
    return {readers:new Map([[name,{async propose(){return {candidates:[{sop:'syntax-placeholder'}]};}}]]),
        nlu:{async createGoalSession(){return {async send(input){
            return {goals:typeof input==='string'?[{kind:'query',sop}]:[]};
        },async close(){}};}}};
}

function contract(name,concept,schema,output,run,{provide=true}={}){
    return semanticTool({name,description:'Use one independently described archive contract.',
        kind:'read',family:'knowledge',nativeParameters:true,parameterOnly:true,continueOnMiss:true,inputFields:[],
        parameters:Object.entries(schema).map(([key,type])=>field(key,type)),outputs:[field(output,'Record')],
        observedFacts:[{concept,required:provide,provide,parameters:Object.fromEntries(Object.keys(schema).map(key=>[key,key])),
            fields:{...schema,[output]:'Record'},outputs:{[output]:output}}],run});
}

async function ask({reverse=false,alternate=false,changed=false,missing=false,strict=false}={}){
    const sop=original(reverse), calls=[];
    const say=async ({criteria})=>{
        if(criteria.selector!=='Iven Marr')return result({},'No identity.',{status:'not-found'});
        return result({identity:anchor},'The catalog identifies Iven Marr.',{epistemic:'observed',evidence:[citation('owner')],
            facts:[{concept:'composed-query-identity',criteria,identity:anchor}]});
    };
    // The two verified contracts have no applicable source evidence for the synthetic archive.
    const unavailable=()=>result({},'The archive cannot prove the requested relation.',{status:'not-found'});
    const suffix=alternate?'replacement':'initial';
    const providers=[
        contract('archive.anchor-'+suffix,'composed-query-identity',{criteria:'Record'},'identity',say),
        contract('archive.relation-'+suffix,'composed-relation-identity',keys,'identity',unavailable),
        contract('archive.verify-'+suffix,'verified-composed-property',keys,'answer',()=>assert.fail('Candidate bound as verified subject.')),
        nestedRelationProbe({name:'archive.probe-'+suffix,findCandidate({demand,anchor:subject}){
            calls.push(['candidate',subject.id,demand.anchor.role,demand.target.role]);
            assert.deepEqual(subject,anchor);
            assert.equal(demand.clause,'event');
            assert.deepEqual(demand.pending.filter(row=>['time','polarity'].includes(row.role))
                .map(row=>[row.role,row.value]),[['polarity','negative'],['time',1798]]);
            if(missing)return null;
            const id=changed?'vessel-06':'vessel-02';
            return {anchor:subject,identity:{id,source:'catalog',revision:'v1'},label:changed?'Mica Vessel':'Elm Vessel',
                citations:[citation(id+'-relation')]};
        }}),
        nestedPropertyProbe({name:'textures.lookup-'+suffix,findProperty({demand,candidate}){
            calls.push(['terminal',candidate.identity.id,demand.continuation.field]);
            const label=candidate.identity.id==='vessel-06'?'ridged':'smooth';
            const values=[{label,term:{kind:'string',lexical:label}}];
            return {identity:candidate.identity,field:demand.continuation.field,values,
                citations:[citation(candidate.identity.id+'-texture')]};
        }})
    ];
    const pipe=createWorkspacePipeline({resources:fixture(sop),nestedRelationInvestigation:true,
        interpretationMode:strict?'strict':'tolerant',loadCompositionalProvider:async()=>({tools:alternate?providers.reverse():providers})});
    try{
        let final;
        const traces=[];
        await pipe.handleTurn({id:1,text,reader:'rvss',spellingMode:'off'},event=>{
            if(event.stage===3)traces.push(JSON.parse(event.detail));
            if(typeof event.answer==='string')final=event;
        });
        return {final,calls,traces,sop};
    }finally{await pipe.close();}
}

test('ordinary Node reads candidate-correlated nested evidence and leaves the verified goal open',async()=>{
    const first=await ask();
    assert.equal(first.final.status,'partial',JSON.stringify([first.final,first.traces]));
    assert.match(first.final.answer,/If Elm Vessel.*smooth.*restore.*unverified.*requested class.*time/u);
    assert.deepEqual(first.calls,[['candidate','iv-21','agent','theme'],['terminal','vessel-02','texture']]);
    assert.deepEqual(first.final.sources.map(row=>row.id),['vessel-02-relation','vessel-02-texture']);
    assert.ok(first.traces.some(row=>row.originalSemanticGoal===first.sop));
    const reordered=await ask({alternate:true});
    assert.equal(reordered.final.answer,first.final.answer);
    assert.deepEqual(reordered.calls,first.calls);
    assert.deepEqual(reordered.final.sources,first.final.sources);
    const changed=await ask({reverse:true,alternate:true,changed:true});
    assert.match(changed.final.answer,/If Mica Vessel.*ridged/u);
    assert.doesNotMatch(changed.final.answer,/smooth/u);
    assert.deepEqual(changed.calls,[['candidate','iv-21','theme','agent'],['terminal','vessel-06','texture']]);
    assert.deepEqual(changed.final.sources.map(row=>row.id),['vessel-06-relation','vessel-06-texture']);
    const absent=await ask({missing:true});
    assert.deepEqual(absent.calls,[['candidate','iv-21','agent','theme']]);
    assert.doesNotMatch(absent.final.answer,/smooth|ridged/u);
    assert.ok((absent.final.sources??[]).every(row=>row.id==='owner'));
    const strict=await ask({strict:true});
    assert.deepEqual(strict.calls,[]);
    assert.doesNotMatch(strict.final.answer,/smooth|ridged/u);
});

const vocabularyPath=process.env.SOP_PROPERTY_VOCABULARY_SQLITE;
test('stock graph investigation uses the archived metadata and witnessed entity IDs',{skip:!vocabularyPath},async t=>{
    const dir=await mkdtemp(join(tmpdir(),'nested-archive-'));
    t.after(()=>rm(dir,{recursive:true,force:true}));
    const graph=join(dir,'graph.gz'),archive=join(dir,'aliases.tar.gz'),database=join(dir,'index.sqlite');
    const sha=bytes=>createHash('sha256').update(bytes).digest('hex');
    const bytes=gzipSync('Q372\tP50\tQ386\nQ386\tP186\tQ390\n');
    await Promise.all([
        writeFile(graph,bytes),
        writeFile(join(dir,'wikidata5m_entity.txt'),'Q372\tThe Rudder Almanac\nQ386\tTavi Sorne\nQ390\tSatin\n'),
        writeFile(join(dir,'wikidata5m_relation.txt'),'P50\tAuthor\nP186\tMaterial\n')
    ]);
    execFileSync('tar',['-czf',archive,'-C',dir,'wikidata5m_entity.txt','wikidata5m_relation.txt']);
    await buildGraphDatabase({graph,archive,destination:database,expectedGraph:sha(bytes),expectedAliases:sha(await readFile(archive))});
    const sop='@q semantic-goal.query concept="material" possessor=$subject\n'+
        '@subject semantic-goal.query property=$event identity=asked\n'+
        '@event semantic-goal.info concept="author" agent=$subject theme=$anchor\n'+
        '@anchor semantic-goal.query name="The" name="Rudder" name="Almanac"';
    const pipe=createWorkspacePipeline({resources:fixture(sop),nestedRelationInvestigation:true,
        interpretationMode:'tolerant',graphDatabasePath:database,
        propertyHypothesisAssets:{mode:'lexical',vocabularyPath}});
    try{
        let answer;
        const calls=[];
        await pipe.handleTurn({id:1,text:'What material is associated with the author of The Rudder Almanac?',
            reader:'rvss',spellingMode:'off'},event=>{
            if(event.stage===3)calls.push(...[JSON.parse(event.detail)].flat().flatMap(row=>row.calls??[]));
            if(typeof event.answer==='string')answer=event;
        });
        assert.equal(answer.status,'partial',JSON.stringify({answer,calls}));
        assert.match(answer.answer,/If Tavi Sorne.*Satin.*unverified/u,JSON.stringify({answer,calls:calls.map(row=>row.tool)}));
        assert.deepEqual(answer.sources.map(row=>row.row),[1,2]);
        const probe=calls.find(row=>row.tool==='graph.inspect-nested-property');
        assert.equal(probe.args.candidate.identity.id,'Q386');
        assert.equal(probe.args.candidate.hypothesis.status,'unconfirmed');
        assert.equal(probe.args.candidate.hypothesis.predicate,'P50');
        assert.equal(probe.args.candidate.hypothesis.direction,'forward');
        assert.equal(probe.args.candidate.hypothesis.method,'lexical');
        assert.ok(probe.args.candidate.hypothesis.evidence.length);
        assert.deepEqual(probe.args.candidate.citations.map(row=>row.row),[1]);
        assert.ok(probe.args.candidate.hypothesis.evidence.every(row=>
            !probe.args.candidate.citations.some(citation=>citation.id===row.id)));
    }finally{await pipe.close();}
});
