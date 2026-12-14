import assert from 'node:assert/strict';
import {execFileSync} from 'node:child_process';
import {gzipSync} from 'node:zlib';
import {createHash} from 'node:crypto';
import {access,mkdtemp,readFile,rename,rm,writeFile} from 'node:fs/promises';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
import test from 'node:test';
import {createWorkspacePipeline} from '../scripts/node-pipeline.mjs';

const toolkit=new URL('../../goal-to-tool/',import.meta.url);
const checker=new URL('../../soplang-nlu/lib/schema.mjs',import.meta.url);
const installed=await Promise.all([access(new URL('tools/knowledge-import/import-rdf.mjs',toolkit)),access(checker)])
    .then(()=>true,()=>false);
const sha=bytes=>createHash('sha256').update(bytes).digest('hex');

async function fixture(t,{linked=false,extra=""}={}){
    const dir=await mkdtemp(join(tmpdir(),'rdf-property-node-'));
    t.after(()=>rm(dir,{recursive:true,force:true}));
    const [{importRdf},{zipSync}]=await Promise.all([
        import(new URL('tools/knowledge-import/import-rdf.mjs',toolkit)),import(new URL('node_modules/fflate/esm/index.mjs',toolkit))]);
    const data=`@prefix ex: <urn:node:fixture:> .
@prefix rdfs: <http://www.w3.org/2000/01/rdf-schema#> .
@prefix sh: <http://www.w3.org/ns/shacl#> .
@prefix xsd: <http://www.w3.org/2001/XMLSchema#> .
ex:shade rdfs:label "Color"@en; sh:path ex:color .
ex:texture rdfs:label "Texture"@en; sh:path ex:finish .
ex:size rdfs:label "Width"@en; sh:path ex:width .
ex:massShape rdfs:label "Mass"@en; sh:path ex:mass .
ex:dateShape rdfs:label "Death Date"@en; sh:path ex:deathDate; sh:datatype xsd:date .
ex:placeShape rdfs:label "Death Place"@en; sh:path ex:deathPlace .
ex:Person rdfs:label "Person"@en .
ex:Constable rdfs:label "Constable"@en .
ex:Vesta a ex:Person; rdfs:label "Vesta Vale"@en; ex:deathDate "1821-05-04"^^xsd:date; ex:deathPlace ex:OldPort .
ex:smoothShape rdfs:label "Finish"@en; sh:path ex:smoothness .
ex:glossShape rdfs:label "Finish"@en; sh:path ex:gloss .
ex:sample1 rdfs:label "Lumen"@en; ex:smoothness "silky" .
ex:sample2 rdfs:label "Lumen"@en; ex:gloss "mirror-like" .
ex:prism a ex:Building; rdfs:label "Orion Glass"@en; ex:color "ultramarine"; ex:finish "granular"; ex:width 17, 19;
    ex:completedOn "1883-03-01"^^xsd:date .
ex:spire a ex:Building; rdfs:label "Lumen Tower"@en; ex:completedOn "1921"^^xsd:gYear .
`+(linked?`ex:prism <http://www.w3.org/2002/07/owl#sameAs> <http://www.wikidata.org/entity/Q82>; ex:mass "10.20"^^xsd:decimal; ex:curator ex:keeper .
ex:keeper ex:color "ochre"; ex:mass "0.070"^^xsd:decimal; ex:inscription "1822-02-03+01:00"^^xsd:date .
ex:otherKeeper ex:mass "0.090"^^xsd:decimal .
ex:spire ex:curator ex:otherKeeper .
ex:inscriptionShape rdfs:label "Inscription"@en; sh:path ex:inscription .
<< ex:keeper ex:mass "0.070"^^xsd:decimal >> ex:restriction "estimate" .
<< ex:otherKeeper ex:mass "0.090"^^xsd:decimal >> ex:restriction "estimated independently" .
<< ex:keeper ex:inscription "1822-02-03+01:00"^^xsd:date >> ex:restriction "estimated year" .
ex:curatorShape rdfs:label "Curator"@en; sh:path ex:curator .
ex:spire <http://www.w3.org/2002/07/owl#sameAs> <http://www.wikidata.org/entity/Q84>; ex:color "cobalt"; ex:spokenLanguage "Avenic"@en .
ex:prism ex:spokenLanguage "Selwick"@en .
ex:spokenLanguage rdfs:label "recorded language evidence"@en .
<< ex:prism ex:spokenLanguage "Selwick"@en >> ex:restriction "attributed" .
ex:annex <http://www.w3.org/2002/07/owl#sameAs> <http://www.wikidata.org/entity/Q86>; a ex:Building; ex:completedOn "1883"^^xsd:gYear .
ex:mill <http://www.w3.org/2002/07/owl#sameAs> <http://www.wikidata.org/entity/Q85>; ex:color "green" .
ex:gate <http://www.w3.org/2002/07/owl#sameAs> <http://www.wikidata.org/entity/Q85>; ex:color "gold" .
<< ex:prism ex:mass "10.20"^^xsd:decimal >> ex:restriction "estimate" .
`:'')+extra;
    const bytes=zipSync({'one.ttl':Buffer.from(data)});
    await writeFile(join(dir,'one.zip'),bytes);
    const directory=join(dir,'pack');
    await importRdf({input:dir,output:directory,schemaChecker:decodeURIComponent(checker.pathname),reserve:0,
        components:[{name:'one',archive:'one.zip',bytes:bytes.length,sha256:sha(bytes),release:'Node Fixture',
            origin:'https://example.test/one.zip',publisher:'Local test source',license:'CC-BY-4.0',complete:true}]});
    const manifestHash=sha(await readFile(join(directory,'one','manifest.sop')));
    const rollup='@release rdf-source.release name="Local test" version="Node Fixture" coverage="complete" component=$only\n'+
       '@only rdf-source.component name="one" directory="one" manifest_digest="'+manifestHash+'"\n';
    const manifest=join(directory,'release.sop');
    await writeFile(manifest,rollup);
    const profilePath=join(dir,'profile.sop');
    await writeFile(profilePath,'@property rdf-source.property name="test.read-indexed-property" version="Node Fixture" '+
        'component="one" ontology="one" language="en" path="http://www.w3.org/ns/shacl#path" '+
        'property_type="http://www.w3.org/1999/02/22-rdf-syntax-ns#Property"\n');
    return {dir,manifest,descriptor:{directory,manifestSha256:sha(rollup),profilePath}};
}
async function exchange(pipeline,text,id){
    let final,trace;
    await pipeline.handleTurn({text,id,reader:'rvss',spellingMode:'off'},event=>{
        if(event.answer)final=event;
        if(event.stage===3&&event.detail)try{trace=JSON.parse(event.detail);}catch{}
    });
    return {final,trace};
}

test('ordinary Node property turns share an open scoped RDF release', {skip:!installed},async t=>{
    const {manifest,descriptor}=await fixture(t);
    const pipeline=createWorkspacePipeline({rdfPropertyRelease:descriptor});
    const independent=createWorkspacePipeline({rdfPropertyRelease:descriptor});
    try{
        await rename(manifest,manifest+'.hidden');
        const cold=await exchange(pipeline,'Add two and three.',1);
        assert.match(cold.final.answer,/5/u);
        await rename(manifest+'.hidden',manifest);
        const first=await exchange(pipeline,'What is the color of Orion Glass?',2);
        assert.match(first.final.answer,/ultramarine/u,JSON.stringify(first));
        assert.equal(first.final.sources[0].recordId,'urn:node:fixture:prism');
        assert.ok(first.trace.calls.some(call=>call.tool==='test.read-indexed-property'));
        await rename(manifest,manifest+'.hidden');
        const second=await exchange(pipeline,'What is the texture of Orion Glass?',3);
        assert.match(second.final.answer,/granular/u);
        assert.equal(second.final.sources[0].sourceField,'urn:node:fixture:finish');
        const open=await exchange(pipeline,'What is the width of Orion Glass?',4);
        assert.ok(['blocked','tool_stopped'].includes(open.trace.status));
        assert.ok(open.trace.calls.some(call=>call.tool==='public-property.find-sources'));
        assert.equal(open.final.status,'partial');
        assert.match(open.final.answer,/17.*19/u);
        assert.deepEqual(open.final.sources.map(row=>row.sourceField),['urn:node:fixture:width','urn:node:fixture:width']);
        const absent=await exchange(pipeline,'What is the mass of Orion Glass?',5);
        assert.notEqual(absent.final.status,'partial');
        assert.deepEqual(absent.final.sources??[],[]);
        const unopened=await exchange(independent,'What is the color of Orion Glass?',1);
        assert.doesNotMatch(unopened.final.answer,/ultramarine/u);
        assert.deepEqual(unopened.final.sources??[],[]);
    }finally{await Promise.all([pipeline.close(),independent.close()]);}
});


test('ordinary Node resumes the unchanged native goal after property and subject choices', {skip:!installed},async t=>{
    const {descriptor}=await fixture(t);
    const pipeline=createWorkspacePipeline({rdfPropertyRelease:descriptor});
    try{
        const request='What is the finish of Lumen?';
        const first=await exchange(pipeline,request,1);
        assert.match(first.final.answer,/property.*smoothness.*gloss/u,first.final.answer);
        const fieldId=/smoothness\) \[(rdf-[a-f0-9]+)\]/u.exec(first.final.answer)?.[1];
        assert.ok(fieldId);
        const second=await exchange(pipeline,fieldId,2);
        assert.match(second.final.answer,/subject.*sample1.*sample2/u,second.final.answer);
        const subjectId=/sample1\) \[(rdf-[a-f0-9]+)\]/u.exec(second.final.answer)?.[1];
        assert.ok(subjectId);
        const invalid=await exchange(pipeline,'99',3);
        assert.doesNotMatch(invalid.final.answer,/silky|mirror-like/u);
        const solved=await exchange(pipeline,subjectId,4);
        assert.match(solved.final.answer,/silky/u,solved.final.answer);
        assert.equal(solved.final.sources[0].sourceField,'urn:node:fixture:smoothness');
        assert.equal(solved.final.sources[0].recordId,'urn:node:fixture:sample1');
        assert.deepEqual(solved.trace.calls.map(call=>call.tool),['test.read-indexed-property']);
        await exchange(pipeline,request,5);
        const stopped=await exchange(pipeline,'Cancel',6);
        assert.match(stopped.final.answer,/declined|cancelled/iu);
        const bare=await exchange(pipeline,subjectId,7);
        assert.doesNotMatch(bare.final.answer,/silky|mirror-like/u);
        assert.deepEqual(bare.final.sources??[],[]);
    }finally{await pipeline.close();}
});


test('an independent temporal measurement uses the property reader’s open RDF release', {skip:!installed},async t=>{
    const {dir,manifest,descriptor}=await fixture(t);
    const measurementPath=join(dir,'measurement.sop');
    await writeFile(measurementPath,'@opened rdf-source.measurement name="test.read-establishment-year" '+
        'dimension="establishment-order" basis="establishment-year" unit="year" predicate="urn:node:fixture:completedOn" '+
        'subject_type="urn:node:fixture:Building" entity_class="building" projection="civil-year" language="en" '+
        'datatype="http://www.w3.org/2001/XMLSchema#date" datatype="http://www.w3.org/2001/XMLSchema#gYear"\n');
    const comparisonDimensionsPath=join(dir,'dimensions.sop');
    const original=await readFile(new URL('skills/typed-comparison/dimensions.sop',toolkit),'utf8');
    await writeFile(comparisonDimensionsPath,original.replace('name="birth-order" label="birth year" unit="year" basis="birth-year"',
        'name="establishment-order" label="establishment year" unit="year" basis="establishment-year"')+
        '@finish comparison.selection pattern=$scoped_event pattern_head="finish" degree="earlier" entity_class="building" dimension=$birth direction="less"\n');
    const pipeline=createWorkspacePipeline({typedComparisons:true,comparisonDimensionsPath,
        rdfPropertyRelease:{...descriptor,measurementProfilePaths:[measurementPath]}});
    try{
        const opened=await exchange(pipeline,'What is the color of Orion Glass?',1);
        assert.match(opened.final.answer,/ultramarine/u);
        await rename(manifest,manifest+'.hidden');
        const answer=await exchange(pipeline,'Is Orion Glass older than Lumen Tower?',2);
        assert.match(answer.final.answer,/Yes\. Recorded establishment year\..*1883 CE.*1921 CE/u,JSON.stringify(answer));
        assert.doesNotMatch(answer.final.answer,/birth/u);
        assert.deepEqual(answer.final.sources.map(row=>row.literal.lexical),['1883-03-01','1921']);
        assert.equal(answer.trace.calls.filter(call=>call.tool==='test.read-establishment-year').length,2);
        const selected=await exchange(pipeline,'Which is the oldest, Orion Glass or Lumen Tower?',3);
        assert.match(selected.final.answer,/^Orion Glass\. Recorded establishment year\./u,JSON.stringify(selected));
        assert.deepEqual(selected.final.sources.map(row=>row.literal.lexical),['1883-03-01','1921']);
        assert.equal(selected.trace.calls.at(-1).tool,'reason.select-source-extremum');
        const omitted=await exchange(pipeline,'Which is older, Orion Glass or Lumen Tower?',4);
        assert.ok(!omitted.trace?.calls?.some(call=>call.tool==='reason.select-source-extremum'));
        const scoped=await exchange(pipeline,'Which building finished earlier, the Orion Glass or the Lumen Tower?',5);
        assert.match(scoped.final.answer,/^Orion Glass\. Recorded establishment year\./u,JSON.stringify(scoped));
        assert.equal(scoped.trace.calls.at(-1).tool,'reason.select-scoped-extremum');
        assert.equal(scoped.trace.projection.semanticPattern.pattern,'scoped_event');
        assert.equal(scoped.trace.projection.semanticPattern.witness.length,5);
        assert.equal(scoped.trace.calls.at(-1).args.first.classification.name,'building');
        assert.equal(scoped.trace.calls.at(-1).args.second.classification.name,'building');
    }finally{await pipeline.close();}
});

test('a closed RDF capability sidecar prunes only unsupported fields and fails closed when unavailable',
    {skip:!installed},async t=>{
        const {dir,descriptor}=await fixture(t);
        const {buildRdfFieldCapabilities}=await import(new URL('skills/rdf-source/build-field-capabilities.mjs',toolkit));
        const index=buildRdfFieldCapabilities(await readFile(descriptor.profilePath,'utf8'),descriptor);
        const path=join(dir,'field-capabilities.sop');
        await writeFile(path,index.text);
        const open=createWorkspacePipeline({rdfPropertyRelease:descriptor});
        const closed=createWorkspacePipeline({rdfPropertyRelease:{...descriptor,
            fieldCapabilitiesPath:path,fieldCapabilitiesSha256:index.sha256}});
        const corrupt=createWorkspacePipeline({rdfPropertyRelease:{...descriptor,
            fieldCapabilitiesPath:path,fieldCapabilitiesSha256:'0'.repeat(64)}});
        const missing=createWorkspacePipeline({rdfPropertyRelease:{...descriptor,
            fieldCapabilitiesPath:path+'.missing',fieldCapabilitiesSha256:index.sha256}});
        try{
            const asked='What is the radius of Orion Glass?';
            const original=await exchange(open,asked,1);
            const gated=await exchange(closed,asked,1);
            assert.ok(original.trace.calls.some(call=>call.tool==='test.read-indexed-property'));
            assert.ok(!gated.trace.calls.some(call=>call.tool==='test.read-indexed-property'));
            assert.equal(gated.final.answer,original.final.answer);
            const hit=await exchange(closed,'What is the color of Orion Glass?',2);
            assert.match(hit.final.answer,/ultramarine/u);
            const ambiguity=await exchange(closed,'What is the finish of Lumen?',3);
            assert.match(ambiguity.final.answer,/property.*smoothness.*gloss/u);
            for(const damaged of [corrupt,missing]){
                const math=await exchange(damaged,'Add two and three.',1);
                assert.match(math.final.answer,/5/u);
                const result=await exchange(damaged,'What is the color of Orion Glass?',2);
                assert.doesNotMatch(result.final.answer,/ultramarine/u);
                assert.ok(!result.trace.calls.some(call=>call.tool==='test.read-indexed-property'));
                assert.match(JSON.stringify(result.trace.blockers),/sidecar/u);
                const other=await exchange(damaged,'What is the capital of Vanuatu?',3);
                assert.match(other.final.answer,/Port Vila/u);
                assert.ok(other.final.sources.length);
            }
        }finally{await Promise.all([open,closed,corrupt,missing].map(pipeline=>pipeline.close()));}
    });


test('ordinary Node event requests prove the requested role and preserve date precision', {skip:!installed},async t=>{
    const {descriptor}=await fixture(t);
    const pipeline=createWorkspacePipeline({rdfPropertyRelease:descriptor});
    try{
        const when=await exchange(pipeline,'When did Vesta Vale die?',1);
        assert.equal(when.trace.status,'solved',JSON.stringify(when));
        assert.match(when.final.answer,/1821-05-04/u);
        assert.equal(when.trace.projection.semanticPattern.requestedRole,'time');
        assert.match(when.trace.request,/answer.semantic-source-property/u);
        assert.deepEqual(when.final.sources.map(row=>[row.recordId,row.sourceField]),[['urn:node:fixture:Vesta','urn:node:fixture:deathDate']]);
        const year=await exchange(pipeline,'In what year did Vesta Vale die?',2);
        assert.match(year.final.answer,/1821 CE/u);
        assert.doesNotMatch(year.final.answer,/05-04/u);
        assert.equal(year.trace.observation.value.year,'1821');
        assert.equal(year.trace.observation.value.values[0].term[1],'1821-05-04');
        const where=await exchange(pipeline,'Where did Vesta Vale die?',3);
        assert.match(where.final.answer,/urn:node:fixture:OldPort/u);
        assert.equal(where.trace.projection.semanticPattern.requestedRole,'location');
        assert.equal(where.final.sources[0].sourceField,'urn:node:fixture:deathPlace');
    }finally{await pipeline.close();}
});

test('ordinary Node retains attributable passage context after a scoped property miss',{skip:!installed},async t=>{
    const {descriptor}=await fixture(t);
    const quote='18 October 1894';
    const passage={id:'reference-81',title:'Sera Marden',source:'Independent reference',
        url:'https://example.org/sera-marden',sourceRevision:'source-1',text:'Sera Marden died on '+quote+' in her hometown.'};
    const resources={readers:new Map(),passageSearch:{async search(){return {passages:[passage],complete:true};}},
        passageQA:{async answer(){
            const start=passage.text.indexOf(quote);
            return {status:'answered',answer:quote,confidence:1,evidence:{passageId:passage.id,start,end:start+quote.length}};
        }}};
    const pipeline=createWorkspacePipeline({rdfPropertyRelease:descriptor,resources});
    try{
        const output=await exchange(pipeline,'When did Sera Marden die?',1);
        assert.match(output.final.answer,/18 October 1894/u);
        assert.deepEqual(output.final.sources.map(row=>row.id),[passage.id]);
        const native=[output.trace,...(output.trace.priorNativeAttempts??[])].find(attempt=>
            attempt.proof?.some(step=>step.investigation?.demand?.concept==='semantic-property-context'));
        assert.ok(native,'The original property goal must have sought related context');
        if(output.trace.status==='solved'){
            assert.equal(output.trace.observation?.epistemic,'observed');
            assert.equal(output.trace.observation?.value?.answer,quote);
        }else{
            assert.equal(output.final.status,'partial');
            assert.equal(output.trace.openGoal,true);
            assert.match(output.final.answer,/scope remain open/u);
        }
    }finally{await pipeline.close();}
});

test('ordinary Node property uses a verified graph ID and exact scoped RDF evidence', {skip:!installed},async t=>{
    const {dir,manifest,descriptor}=await fixture(t,{linked:true});
    const scoped=(await readFile(manifest,'utf8')).replace('coverage="complete"','coverage="positive-subset" omission=$omit');
    const census=JSON.stringify({component:'labels',archiveSha256:'a'.repeat(64),entrySha256:'b'.repeat(64),
        quads:1,quotedTermOccurrences:0,predicates:{'http://www.w3.org/2000/01/rdf-schema#label':1}});
    await writeFile(join(descriptor.directory,'labels-census.json'),census);
    const manifestText=scoped+'@omit rdf-source.omission name="labels" census="labels-census.json" census_digest="'+sha(census)+'"\n';
    const scopedPath=join(descriptor.directory,'positive-scope.sop');
    await writeFile(scopedPath,manifestText);
    const graph=join(dir,'graph.gz'), archive=join(dir,'aliases.tar.gz'), path=join(dir,'graph.sqlite');
    const bytes=gzipSync('Q82\tP1\tQ83\nQ82\tP2\tQ84\n');
    await Promise.all([writeFile(graph,bytes),writeFile(join(dir,'wikidata5m_entity.txt'),'Q82\tOrion Glass\nQ83\tSecond Record\nQ84\tLumen Tower\nQ85\tIvory Mill\nQ86\tPine Annex\n'),
        writeFile(join(dir,'wikidata5m_relation.txt'),'P1\tUnrelated Test Relation\nP2\tCurator\n')]);
    execFileSync('tar',['-czf',archive,'-C',dir,'wikidata5m_entity.txt','wikidata5m_relation.txt']);
    const {buildGraphDatabase}=await import(new URL('skills/knowledge-graph/build.mjs',toolkit));
    await buildGraphDatabase({graph,archive,destination:path,expectedGraph:sha(bytes),expectedAliases:sha(await readFile(archive))});
    const measurementPath=join(dir,'scoped-measurement.sop');
    await writeFile(measurementPath,'@completed rdf-source.measurement name="test.read-scoped-completion" '+
        'dimension="completion-order" basis="completion-year" unit="year" predicate="urn:node:fixture:completedOn" '+
        'subject_type="urn:node:fixture:Building" projection="civil-year" language="en" '+
        'datatype="http://www.w3.org/2001/XMLSchema#date" datatype="http://www.w3.org/2001/XMLSchema#gYear"\n');
    const comparisonDimensionsPath=join(dir,'scoped-dimensions.sop');
    const dimensions=await readFile(new URL('skills/typed-comparison/dimensions.sop',toolkit),'utf8');
    await writeFile(comparisonDimensionsPath,dimensions.replace('name="birth-order" label="birth year" unit="year" basis="birth-year"',
        'name="completion-order" label="completion year" unit="year" basis="completion-year"'));
    const options={graphDatabasePath:path,graphRelationalQueries:true,
        typedComparisons:true,comparisonDimensionsPath,
        rdfPropertyRelease:{...descriptor,manifestSha256:sha(manifestText),measurementProfilePaths:[measurementPath],compositional:true,
            identityBridgePath:new URL('skills/rdf-source/yago-wikidata-identity.sop',toolkit)}};
    const pipeline=createWorkspacePipeline(options);
    try{
        const first=await exchange(pipeline,'What is the color of Orion Glass?',1);
        assert.match(first.final.answer,/ultramarine/u,JSON.stringify(first));
        assert.deepEqual(first.trace.calls.slice(-3).map(call=>call.tool),[
            'knowledge.resolve-indexed-source-entity','knowledge.link-yago-wikidata-identity','test.read-indexed-property']);
        assert.equal(first.final.sources[0].recordId,'urn:node:fixture:prism');
        assert.ok(first.final.sources.some(row=>row.sourceField==='http://www.w3.org/2002/07/owl#sameAs'));
        await rename(scopedPath,scopedPath+'.hidden');
        const second=await exchange(pipeline,'What is the texture of Orion Glass?',2);
        assert.match(second.final.answer,/granular/u);
        const third=await exchange(pipeline,'What is the width of Orion Glass?',3);
        assert.match(third.final.answer,/17.*19/u);
        assert.equal(third.final.status,'partial');
        assert.ok(third.final.sources.some(row=>row.sourceField==='urn:node:fixture:width'));
        const miss=await exchange(pipeline,'What is the width of Second Record?',4);
        assert.doesNotMatch(miss.final.answer,/17.*19/u);
        assert.deepEqual(miss.final.sources??[],[]);
        const comparison=await exchange(pipeline,'Is Orion Glass older than Lumen Tower?',5);
        assert.match(comparison.final.answer,/Yes\. Recorded completion year\..*1883 CE.*1921 CE/u);
        assert.deepEqual(comparison.final.sources.map(row=>row.literal.lexical),['1883-03-01','1921']);
        assert.equal(comparison.trace.calls.filter(call=>call.tool==='knowledge.link-yago-wikidata-identity').length,2);
        assert.equal(comparison.trace.calls.filter(call=>call.tool==='test.read-scoped-completion').length,2);
        const overlap=await exchange(pipeline,'Is Orion Glass older than Pine Annex?',6);
        assert.equal(overlap.final.status,'partial');
        assert.doesNotMatch(overlap.final.answer,/^(Yes|No)\./u);
        assert.deepEqual(overlap.final.sources.map(row=>row.literal.lexical),['1883-03-01','1883']);
        const ambiguous=await exchange(pipeline,'What is the color of Ivory Mill?',7);
        assert.doesNotMatch(ambiguous.final.answer,/as .*(green|gold)/u);
        assert.ok(ambiguous.trace.calls.some(call=>call.tool==='knowledge.link-yago-wikidata-identity'));
        assert.ok(!ambiguous.trace.calls.some(call=>call.tool==='test.read-indexed-property'));
        const qualified=await exchange(pipeline,'What is the mass of Orion Glass?',8);
        assert.equal(qualified.final.status,'partial');
        assert.match(qualified.final.answer,/10\.20.*qualifiers/u);
        assert.equal(qualified.final.sources[0].sourceField,'urn:node:fixture:mass');
        const composed=await exchange(pipeline,'What is the color of the curator of Orion Glass?',9);
        assert.match(composed.final.answer,/ochre/u,composed.final.answer);
        assert.ok(composed.trace.originalSemanticGoal.includes('concept="curator"'));
        assert.ok(composed.final.sources.some(row=>row.sourceField==='urn:node:fixture:curator'));
        assert.ok(composed.final.sources.some(row=>row.sourceField==='urn:node:fixture:color'));
        const partial=await exchange(pipeline,'What is the mass of the curator of Orion Glass?',10);
        assert.equal(partial.final.status,'partial',partial.final.answer);
        assert.match(partial.final.answer,/0\.070.*qualifications.*estimate.*remains open/u);
        assert.ok(partial.final.sources.some(row=>row.sourceField==='urn:node:fixture:mass'));
        assert.ok(partial.final.sources.some(row=>row.sourceField==='urn:node:fixture:restriction'));
        const changed=await exchange(pipeline,'What is the mass of the curator of Lumen Tower?',11);
        assert.equal(changed.final.status,'partial',changed.final.answer);
        assert.match(changed.final.answer,/0\.090.*estimated independently/u);
        assert.doesNotMatch(changed.final.answer,/0\.070/u);
        const date=await exchange(pipeline,'What is the inscription of the curator of Orion Glass?',12);
        assert.equal(date.final.status,'partial',date.final.answer);
        assert.match(date.final.answer,/1822-02-03\+01:00.*estimated year/u);
        const missing=await exchange(pipeline,'What is the inscription of the curator of Lumen Tower?',13);
        assert.doesNotMatch(missing.final.answer,/1822-02-03/u);
        assert.ok(!missing.final.sources?.some(row=>row.sourceField==='urn:node:fixture:inscription'));
        await rename(scopedPath+'.hidden',scopedPath);
        const mixed=createWorkspacePipeline({...options,compositionalGraphQueries:true,interpretationMode:'strict'});
        try{
            const crossover=await exchange(mixed,'What is the color of the curator of Orion Glass?',1);
            assert.match(crossover.final.answer,/cobalt/u,crossover.final.answer);
            assert.equal(crossover.trace.originalSemanticGoal,composed.trace.originalSemanticGoal);
            assert.ok(crossover.final.sources.some(row=>row.subject==='Q82'&&row.predicate==='P2'&&row.object==='Q84'));
            assert.ok(crossover.final.sources.some(row=>row.sourceField==='http://www.w3.org/2002/07/owl#sameAs'));
        }finally{await mixed.close();}
        const complete=createWorkspacePipeline({...options,rdfPropertyRelease:{...options.rdfPropertyRelease,
            coverage:'complete',manifestSha256:descriptor.manifestSha256}});
        try{
            const verified=await exchange(complete,'What is the color of Orion Glass?',1);
            assert.match(verified.final.answer,/ultramarine/u);
            assert.equal(verified.final.sources[0].recordId,'urn:node:fixture:prism');
            assert.ok(verified.final.sources.some(row=>row.sourceField==='http://www.w3.org/2002/07/owl#sameAs'));
            const qualified=await exchange(complete,'What is the mass of the curator of Orion Glass?',2);
            assert.equal(qualified.final.status,'partial');
            assert.match(qualified.final.answer,/0\.070.*estimate/u);
            assert.ok(qualified.final.sources.some(row=>row.sourceField==='urn:node:fixture:restriction'));
        }finally{await complete.close();}
        const disabled=createWorkspacePipeline({graphDatabasePath:path,graphRelationalQueries:true});
        try{
            const baseline=await exchange(disabled,'What is the color of Orion Glass?',1);
            assert.equal(baseline.final.interpretation.description.circuits[0],first.final.interpretation.description.circuits[0]);
            assert.doesNotMatch(baseline.final.answer,/ultramarine/u);
            assert.ok(!baseline.trace.calls.some(call=>call.tool==='knowledge.link-yago-wikidata-identity'));
        }finally{await disabled.close();}
    }finally{await pipeline.close();}
});

const vocabularyPath=process.env.SOP_PROPERTY_VOCABULARY_SQLITE;
const modelAssets=process.env.SOP_PROPERTY_HYPOTHESIS_ASSETS;
test('ordinary Node uses the fixed property model to seek exact related RDF evidence',
    {skip:!installed||!vocabularyPath||!modelAssets},async t=>{
    const {dir,manifest,descriptor}=await fixture(t,{linked:true});
    const base=(await readFile(manifest,'utf8')).replace('coverage="complete"','coverage="positive-subset" omission=$omit');
    const census=JSON.stringify({component:'labels',archiveSha256:'a'.repeat(64),entrySha256:'b'.repeat(64),
        quads:1,quotedTermOccurrences:0,predicates:{'http://www.w3.org/2000/01/rdf-schema#label':1}});
    await writeFile(join(descriptor.directory,'labels-census.json'),census);
    const manifestText=base+'@omit rdf-source.omission name="labels" census="labels-census.json" census_digest="'+sha(census)+'"\n';
    await writeFile(join(descriptor.directory,'positive-scope.sop'),manifestText);
    const graph=join(dir,'graph.gz'),archive=join(dir,'aliases.tar.gz'),database=join(dir,'graph.sqlite');
    const graphBytes=gzipSync('Q82\tP1\tQ83\nQ84\tP1\tQ83\n');
    await Promise.all([writeFile(graph,graphBytes),writeFile(join(dir,'wikidata5m_entity.txt'),
        'Q82\tMaris Venn\nQ83\tUnrelated Record\nQ84\tCelia Rowe\n'),
        writeFile(join(dir,'wikidata5m_relation.txt'),'P1\tUnrelated Relation\n')]);
    execFileSync('tar',['-czf',archive,'-C',dir,'wikidata5m_entity.txt','wikidata5m_relation.txt']);
    const {buildGraphDatabase}=await import(new URL('skills/knowledge-graph/build.mjs',toolkit));
    await buildGraphDatabase({graph,archive,destination:database,expectedGraph:sha(graphBytes),expectedAliases:sha(await readFile(archive))});
    // The same Wikidata property term is attested in the archived metadata. This
    // authored backend uses an independent predicate and intentionally disjoint aliases.
    const predicate='urn:node:fixture:spokenLanguage';
    const hypothesisPack=JSON.stringify({version:1,manifest:sha(manifestText),directClaimsSha256:'c'.repeat(64),
        inventory:[{predicate,forward:true,reverse:false,declared:true,assertedComponents:['one']}],
        mappings:[{predicate,property:'P1412',propertyIri:'http://www.wikidata.org/entity/P1412',
            claim:'http://www.wikidata.org/prop/direct/P1412',
            evidence:['origin','path','claim'].map(id=>({id,url:'https://example.test/'+id}))}],
        unjoinedMappings:[]});
    const hypothesisPredicatesPath=join(dir,'rdf-hypotheses.json');
    await writeFile(hypothesisPredicatesPath,hypothesisPack);
    const vectorDirectory=join(modelAssets,'source-assets');
    const options={graphDatabasePath:database,graphRelationalQueries:true,
        rdfPropertyRelease:{...descriptor,manifestSha256:sha(manifestText),hypothesisPredicatesPath,
            hypothesisPredicatesSha256:sha(hypothesisPack),identityBridgePath:new URL('skills/rdf-source/yago-wikidata-identity.sop',toolkit)},
        propertyHypothesisAssets:{mode:'semantic',vocabularyPath,vectorDirectory,
            manifestDigest:sha(await readFile(join(vectorDirectory,'vectors.metadata'))),
            modelPath:join(modelAssets,'model_qint8_arm64.onnx')}};
    const pipe=createWorkspacePipeline(options);
    try{
        const first=await exchange(pipe,'Which languages did Maris Venn speak?',1);
        assert.match(first.final.answer,/records “recorded language evidence” from Maris Venn to .*Selwick.*qualifications.*unconfirmed/u,first.final.answer);
        assert.ok(first.final.sources.some(row=>row.sourceField==='http://www.w3.org/2000/01/rdf-schema#label'));
        assert.equal(first.final.status,'partial');
        assert.ok(first.trace.calls.some(row=>row.tool==='test.read-indexed-property.probe-hypothesis'));
        const probe=first.trace.calls.find(row=>row.tool==='test.read-indexed-property.probe-hypothesis');
        assert.equal(probe.args.request.sop,first.trace.originalSemanticGoal);
        assert.equal(probe.args.linkedSubject.external.id,'Q82');
        assert.ok(first.final.sources.some(row=>row.sourceField===predicate));
        const second=await exchange(pipe,'Which languages did Celia Rowe speak?',2);
        assert.match(second.final.answer,/Avenic/u,second.final.answer);
        assert.doesNotMatch(second.final.answer,/Selwick/u);
    }finally{await pipe.close();}
    const fullPack=JSON.stringify({...JSON.parse(hypothesisPack),manifest:descriptor.manifestSha256});
    const fullPackPath=join(dir,'rdf-hypotheses-full.json');
    await writeFile(fullPackPath,fullPack);
    const full=createWorkspacePipeline({...options,rdfPropertyRelease:{...options.rdfPropertyRelease,
        coverage:'complete',manifestSha256:descriptor.manifestSha256,
        hypothesisPredicatesPath:fullPackPath,hypothesisPredicatesSha256:sha(fullPack)}});
    try{
        const reply=await exchange(full,'Which languages did Maris Venn speak?',1);
        assert.equal(reply.final.status,'partial');
        assert.match(reply.final.answer,/Selwick.*qualifications.*unconfirmed/u,reply.final.answer);
        const probe=reply.trace.calls.find(row=>row.tool==='test.read-indexed-property.probe-hypothesis');
        assert.equal(probe.args.linkedSubject.links.scope.coverage,'complete');
        assert.ok(reply.final.sources.some(row=>row.sourceField===predicate));
    }finally{await full.close();}
    const strict=createWorkspacePipeline({...options,interpretationMode:'strict'});
    try{
        const result=await exchange(strict,'Which languages did Maris Venn speak?',1);
        assert.doesNotMatch(result.final.answer,/Selwick/u);
        assert.ok(!result.trace?.calls?.some(call=>call.tool.endsWith('.probe-hypothesis')));
    }finally{await strict.close();}
});

test('ordinary Node binds a pinned RDF collection to the typed operators across turns',{skip:!installed},async t=>{
    const extra=`
ex:reservoir rdfs:label "Opal Basin"@en .
ex:emptyBasin rdfs:label "Quiet Basin"@en .
ex:southPool rdfs:label "Twinpool"@en .
ex:northPool rdfs:label "Twinpool"@en .
ex:fishA a ex:Trout; ex:recordedIn ex:reservoir; ex:sampledOn "2017-05-21"^^xsd:date .
ex:fishB a ex:Trout; ex:recordedIn ex:reservoir; ex:sampledOn "2018-07-13"^^xsd:date .
`;
    const {descriptor,dir,manifest}=await fixture(t,{extra});
    const profilePath=join(dir,'collection.sop');
    await writeFile(profilePath,`@profile rdf-obligation.profile name="field-survey" component="one" language="en" limit=12
@rel rdf-obligation.relation predicate="urn:node:fixture:recordedIn" orientation="inverse"
@class rdf-obligation.class iri="urn:node:fixture:Trout"
@date rdf-obligation.date predicate="urn:node:fixture:sampledOn" datatype="http://www.w3.org/2001/XMLSchema#date" basis="gregorian-civil-day"
`);
    const vocabularyText=`@frame qo.frame predicate="sample" anchor_role="location" answer_role="theme" relation="urn:node:fixture:recordedIn" orientation="inverse" date_field="urn:node:fixture:sampledOn"
@class qo.class term="trout" class_key="urn:node:fixture:Trout"
@order qo.order key="most" term="late" direction="max"
@after qo.temporal relation="after" comparison="after"
@before qo.temporal relation="before" comparison="before"
`;
    let scalar=false,label='Opal Basin',date='2010-01-01',comparison='after';
    function original(){
        const anchor=scalar?JSON.stringify(label):'$basin';
        const names=label.split(' ').map(part=>'name='+JSON.stringify(part)).join(' ');
        return [
            '@root semantic-goal.query concept="trout" property=$sample most="late"',
            '@sample semantic-goal.query concept="sample" location='+anchor+' time=$window',
            ...(!scalar?['@basin semantic-goal.query '+names]:[]),
            '@window semantic-goal.query concept="date" relation='+comparison+' theme='+JSON.stringify(date)
        ].join('\n');
    }
    const resources={readers:new Map([['rvss',{async propose(){return {candidates:[{sop:'fixture-syntax'}]};}}]]),
        nlu:{async createGoalSession(){return {
            async send(input){return {goals:typeof input==='string'?[{kind:'query',sop:original()}]:[]};},
            async close(){},
        };}}};
    const pipeline=createWorkspacePipeline({resources,interpretationMode:'strict',
        typedObligations:{rdfRelease:{...descriptor,profilePath},vocabularyText}});
    try{
        const first=await exchange(pipeline,'Latest trout sampled in Opal Basin after 2010.',1);
        assert.match(first.final.answer,/fishB.*2018-07-13/u);
        assert.ok(first.final.sources.some(row=>row.sourceField==='urn:node:fixture:sampledOn'));
        assert.ok(first.trace.calls.some(row=>row.tool==='field-survey.identify'));
        assert.ok(first.trace.calls.some(row=>row.tool==='field-survey.enumerate'));
        assert.equal(first.final.interpretation.description.circuits[0],original());
        // The same live pipeline can no longer reopen its manifest.
        await rename(manifest,manifest+'.hidden');
        comparison='before';
        date='2018-01-01';
        const second=await exchange(pipeline,'Latest trout sampled in Opal Basin before 2018.',2);
        assert.match(second.final.answer,/fishA.*2017-05-21/u);
        assert.ok(second.trace.calls.every(row=>row.tool!=='field-survey.identify'&&row.tool!=='field-survey.enumerate'));
        label='Quiet Basin';
        const empty=await exchange(pipeline,'Latest trout sampled in Quiet Basin before 2018.',3);
        assert.match(empty.final.answer,/source collection has no qualifying records/u);
        assert.ok(empty.final.sources.some(row=>row.sourceField==='http://www.w3.org/2000/01/rdf-schema#label'));
        scalar=true;
        label='Twinpool';
        const ambiguous=await exchange(pipeline,'Latest trout sampled in Twinpool before 2018.',4);
        assert.match(ambiguous.final.answer,/competing identities.*northPool.*southPool|competing identities.*southPool.*northPool/u);
        assert.equal(ambiguous.final.sources.length,2);
        assert.ok(!ambiguous.trace.calls.some(row=>row.tool.endsWith('.enumerate')));
    }finally{await pipeline.close();}
});
