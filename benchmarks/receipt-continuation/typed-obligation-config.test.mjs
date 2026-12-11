import assert from 'node:assert/strict';
import {execFile} from 'node:child_process';
import {createHash} from 'node:crypto';
import {access,mkdtemp,readFile,rm,writeFile} from 'node:fs/promises';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
import {fileURLToPath} from 'node:url';
import {promisify} from 'node:util';
import test from 'node:test';
import {checkTypedObligationProfile,readTypedObligationConfig} from './typed-obligation-config.mjs';

const exec=promisify(execFile);
const host=fileURLToPath(new URL('../../',import.meta.url));
const toolkit=fileURLToPath(new URL('../../../goal-to-tool/',import.meta.url));
const checker=fileURLToPath(new URL('../../../soplang-nlu/lib/schema.mjs',import.meta.url));
const importer=new URL('../../../goal-to-tool/tools/knowledge-import/import-rdf.mjs',import.meta.url);
const present=await Promise.all([access(checker),access(importer)]).then(()=>true,()=>false);
const sha=value=>createHash('sha256').update(value).digest('hex');

async function fixture(t){
    const dir=await mkdtemp(join(tmpdir(),'typed-obligation-replay-'));
    t.after(()=>rm(dir,{recursive:true,force:true}));
    const [{importRdf},{zipSync}]=await Promise.all([
        import(importer),import(new URL('../../../goal-to-tool/node_modules/fflate/esm/index.mjs',import.meta.url))
    ]);
    const ttl=`@prefix ex: <urn:fixture:publication:> .
@prefix rdfs: <http://www.w3.org/2000/01/rdf-schema#> .
@prefix xsd: <http://www.w3.org/2001/XMLSchema#> .
ex:archive rdfs:label "Selwick Archive"@en .
ex:digest a ex:Report; ex:publisher ex:archive; ex:publicationDay "2021-05-05"^^xsd:date .
ex:ledger a ex:Report; ex:publisher ex:archive; ex:publicationDay "2022-02-03"^^xsd:date .
ex:announcement a ex:Report; ex:publisher ex:archive; ex:publicationDay "2017-04-03"^^xsd:date .
`;
    const zip=zipSync({'source.ttl':Buffer.from(ttl)});
    await writeFile(join(dir,'source.zip'),zip);
    const directory=join(dir,'archive');
    await importRdf({input:dir,output:directory,schemaChecker:checker,reserve:0,
        components:[{name:'facts',archive:'source.zip',bytes:zip.length,sha256:sha(zip),entry:'source.ttl',
            release:'Authored Source v1',publisher:'Independent fixture',origin:'https://example.test/source.zip',
            license:'CC-BY-4.0',complete:true}]});
    const componentDigest=sha(await readFile(join(directory,'facts','manifest.sop')));
    const manifest=`@release rdf-source.release name="Publication Fixture" version="Authored Source v1" coverage="complete" component=$facts
@facts rdf-source.component name="facts" directory="facts" manifest_digest="${componentDigest}"
`;
    const profile=`@profile rdf-obligation.profile name="fixture-publications" component="facts" language="en" limit=12
@relation rdf-obligation.relation predicate="urn:fixture:publication:publisher" orientation="inverse"
@class rdf-obligation.class iri="urn:fixture:publication:Report"
@date rdf-obligation.date predicate="urn:fixture:publication:publicationDay" datatype="http://www.w3.org/2001/XMLSchema#date" basis="gregorian-civil-day"
`;
    const vocabulary=`@frame qo.frame predicate="publish" anchor_role="agent" answer_role="theme" relation="urn:fixture:publication:publisher" orientation="inverse" date_field="urn:fixture:publication:publicationDay"
@class qo.class term="report" class_key="urn:fixture:publication:Report"
@order qo.order key="most" term="late" direction="max"
@after qo.temporal relation="after" comparison="after"
`;
    await Promise.all([writeFile(join(directory,'release.sop'),manifest),
        writeFile(join(dir,'profile.sop'),profile),writeFile(join(dir,'vocabulary.sop'),vocabulary)]);
    const config={directory:'archive',manifestSha256:sha(manifest),profilePath:'profile.sop',vocabularyPath:'vocabulary.sop'};
    const descriptor=join(dir,'config.json');
    const writeConfig=async value=>writeFile(descriptor,JSON.stringify(value));
    await writeConfig(config);
    return {dir,directory,descriptor,config,manifest,profile,vocabulary,writeConfig};
}

test('typed-obligation replay validates closed local descriptors and a complete pinned archive',{skip:!present},async t=>{
    assert.deepEqual(await readTypedObligationConfig(undefined,toolkit),{});
    const f=await fixture(t);
    const {typedObligations,typedObligationProvenance}=await readTypedObligationConfig(f.descriptor,toolkit);
    assert.equal(typedObligations.rdfRelease.directory,f.directory);
    assert.equal(typedObligations.vocabularyText,f.vocabulary);
    assert.deepEqual(typedObligationProvenance,{coverage:'complete',configSha256:sha(await readFile(f.descriptor)),
        manifestSha256:sha(f.manifest),profileSha256:sha(f.profile),vocabularySha256:sha(f.vocabulary)});
    await writeFile(join(f.dir,'profile.sop'),f.profile+'\n');
    await assert.rejects(checkTypedObligationProfile(typedObligations,typedObligationProvenance),/profile changed/u);
    for(const rejected of [{extra:'field'},{profilePath:'https://example.test/profile'},{vocabularyPath:'file:///tmp/vocabulary.sop'}]){
        await f.writeConfig({...f.config,...rejected});
        await assert.rejects(readTypedObligationConfig(f.descriptor,toolkit),/Invalid local typed obligation descriptor/u);
    }
    await f.writeConfig({...f.config,manifestSha256:'0'.repeat(64)});
    await assert.rejects(readTypedObligationConfig(f.descriptor,toolkit),/manifest checksum mismatch/u);
    const incomplete=f.manifest.replace('coverage="complete"','coverage="positive-subset"');
    await writeFile(join(f.directory,'release.sop'),incomplete);
    await f.writeConfig({...f.config,manifestSha256:sha(incomplete)});
    await assert.rejects(readTypedObligationConfig(f.descriptor,toolkit),/Invalid or incomplete RDF release manifest/u);
});

test('strict benchmark runner passes RDF obligations to ordinary Node with the pinned actual reader',{
    skip:(!present||!process.env.SOP_NLU_CONFIG)&&'Pinned NLU descriptor and toolkit checkout are required'
},async t=>{
    const f=await fixture(t);
    const panel=join(f.dir,'authored-panel.json'),output=join(f.dir,'outcomes.json');
    await writeFile(panel,JSON.stringify({partition:'authored-control',cases:[{id:'finite-rdf',domain:'authored',
        turns:[{question:'What is the latest report published by Selwick Archive after March 1, 2020?'}]}]}));
    const env=Object.fromEntries(Object.entries(process.env).filter(([key])=>!key.startsWith('SOP_')));
    await exec(process.execPath,[fileURLToPath(new URL('run.mjs',import.meta.url)),panel,host,toolkit,output,'1','strict','default'],{
        env:{...env,SOP_NLU_CONFIG:process.env.SOP_NLU_CONFIG,SOP_TYPED_OBLIGATION_CONFIG:f.descriptor}
    });
    const replay=JSON.parse(await readFile(output,'utf8'));
    assert.equal(replay.typedObligations.manifestSha256,sha(f.manifest));
    assert.equal(replay.typedObligations.configSha256,sha(await readFile(f.descriptor)));
    assert.equal(replay.typedObligations.profileSha256,sha(f.profile));
    assert.equal(replay.typedObligations.vocabularySha256,sha(f.vocabulary));
    assert.equal(replay.outcomes.length,1);
    const [turn]=replay.outcomes;
    assert.equal(turn.failed,false);
    assert.match(turn.answer,/urn:fixture:publication:ledger.*2022-02-03/u);
    assert.ok(turn.sources.some(citation=>citation.sourceField==='urn:fixture:publication:publicationDay'));
    assert.ok(turn.handlers.includes('reason.calendar-day'));
    assert.ok(turn.handlers.includes('fixture-publications.enumerate'));
});
