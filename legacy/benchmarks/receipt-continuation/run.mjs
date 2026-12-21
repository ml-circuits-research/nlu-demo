import {readFile,writeFile} from 'node:fs/promises';
import {dirname,resolve} from 'node:path';
import {pathToFileURL} from 'node:url';
import {Worker,isMainThread,parentPort,workerData} from 'node:worker_threads';
import {execFileSync} from 'node:child_process';
import {createHash} from 'node:crypto';
import {createReadStream} from 'node:fs';
import {checkTypedObligationProfile,readTypedObligationConfig} from './typed-obligation-config.mjs';
import {describePackagedNlu,importLocalNlu,offlineNluFetch,readNluConfig} from './nlu-config.mjs';

const [panelPath,host,toolkit,output,jobsText='4',modeText='tolerant',variant='baseline']=process.argv.slice(2);
const jobs=Number(jobsText);
if(!output||!Number.isInteger(jobs)||jobs<1||jobs>6||!['strict','tolerant'].includes(modeText)||
    !['baseline','candidate','default','native','attested','graph','graph-nested','graph-evidence'].includes(variant))throw Error('Usage: node run.mjs PANEL HOST TOOLKIT OUTPUT [WORKERS] [MODE] [baseline|candidate|default|native|attested|graph|graph-nested|graph-evidence]');

const graphDatabasePath=['graph','graph-nested','graph-evidence'].includes(variant)?process.env.SOP_WIKIDATA5M_SQLITE:undefined;
if(['graph','graph-nested','graph-evidence'].includes(variant)&&!graphDatabasePath)throw Error('Set SOP_WIKIDATA5M_SQLITE for graph mode.');
const graphRelationalQueries=variant==='graph-nested'||process.env.SOP_GRAPH_RELATIONAL_QUERIES==='1';
if(graphRelationalQueries&&!graphDatabasePath)throw Error('Graph relational queries require graph mode and a local database.');
const passageTitleIndexDirectory=variant==='graph-evidence'?process.env.SOP_PASSAGE_TITLE_INDEX_DIR:undefined;
const typedComparisons=process.env.SOP_TYPED_COMPARISONS==='1';
const compositionalGraphQueries=process.env.SOP_COMPOSITIONAL_GRAPH_QUERIES==='1';
const hypothesisMode=process.env.SOP_PROPERTY_HYPOTHESES;
if(hypothesisMode&&!['lexical','semantic'].includes(hypothesisMode))throw Error('Unknown property hypothesis strategy');
const propertyHypothesisAssets=hypothesisMode?{mode:hypothesisMode,
    vocabularyPath:process.env.SOP_PROPERTY_VOCABULARY_SQLITE,
    ...(hypothesisMode==='semantic'&&{modelPath:process.env.SOP_PROPERTY_ENCODER_ONNX,
        vectorDirectory:process.env.SOP_PROPERTY_VECTOR_DIR,
        manifestDigest:process.env.SOP_PROPERTY_VECTOR_MANIFEST_SHA256})}:undefined;
if(propertyHypothesisAssets&&Object.values(propertyHypothesisAssets).some(value=>!value))
    throw Error('Missing property vocabulary or semantic encoder/index configuration');
async function hashFile(path){
    const hash=createHash('sha256');
    for await(const bytes of createReadStream(path))hash.update(bytes);
    return hash.digest('hex');
}

async function readRdfConfig(path){
    if(!path)return {};
    const bytes=await readFile(path);
    const config=JSON.parse(bytes);
    const allowed=['directory','manifestSha256','coverage','profilePath','identityBridgePath','measurementProfilePaths',
        'fieldCapabilitiesPath','fieldCapabilitiesSha256','compositional','compositionFramesPath',
        'hypothesisPredicatesPath','hypothesisPredicatesSha256'];
    const isDigest=value=>typeof value==='string'&&/^[a-f0-9]{64}$/u.test(value);
    const isPath=value=>typeof value==='string'&&value.trim().length>0;
    if(!config||Array.isArray(config)||typeof config!=='object'||Object.keys(config).some(key=>!allowed.includes(key))||
        !isPath(config.directory)||!isDigest(config.manifestSha256)||
        config.coverage!==undefined&&!['complete','positive-subset'].includes(config.coverage)||
        ['profilePath','identityBridgePath','fieldCapabilitiesPath','compositionFramesPath','hypothesisPredicatesPath'].some(key=>config[key]!==undefined&&!isPath(config[key]))||
        config.compositional!==undefined&&typeof config.compositional!=='boolean'||
        config.compositionFramesPath!==undefined&&config.compositional!==true||
        config.compositional===true&&config.identityBridgePath===undefined||
        config.measurementProfilePaths!==undefined&&(!Array.isArray(config.measurementProfilePaths)||
            config.measurementProfilePaths.length>16||!config.measurementProfilePaths.every(isPath))||
        (config.hypothesisPredicatesPath===undefined)!==(config.hypothesisPredicatesSha256===undefined)||
        config.hypothesisPredicatesPath!==undefined&&(!config.identityBridgePath||!isDigest(config.hypothesisPredicatesSha256))||
        (config.fieldCapabilitiesPath===undefined)!==(config.fieldCapabilitiesSha256===undefined)||
        config.fieldCapabilitiesPath!==undefined&&!isDigest(config.fieldCapabilitiesSha256))
        throw Error('Invalid local RDF property descriptor');
    const local=file=>resolve(dirname(resolve(path)),file);
    const directory=local(config.directory);
    const coverage=config.coverage??(config.identityBridgePath?'positive-subset':'complete');
    const manifest=resolve(directory,coverage==='positive-subset'?'positive-scope.sop':'release.sop');
    const manifestText=await readFile(manifest,'utf8');
    const manifestSha256=createHash('sha256').update(manifestText).digest('hex');
    if(manifestSha256!==config.manifestSha256)throw Error('RDF property manifest digest mismatch');
    const {parseSop}=await import(pathToFileURL(resolve(toolkit,'lib/sop.mjs')));
    const [release]=parseSop(manifestText).wires;
    if(release?.type!=='rdf-source.release'||release.coverage!==coverage)
        throw Error('RDF property manifest coverage mismatch');
    const profilePath=config.profilePath?local(config.profilePath):resolve(toolkit,'skills/rdf-source/yago-property.sop');
    const identityBridgePath=config.identityBridgePath&&local(config.identityBridgePath);
    if(coverage==='positive-subset'&&(!config.profilePath||!identityBridgePath))
        throw Error('Positive-scope RDF requires an explicit property profile and identity bridge');
    const measurementProfilePaths=typedComparisons?(config.measurementProfilePaths?.map(local)??
        (config.profilePath||coverage==='positive-subset'?[]:[resolve(toolkit,'skills/rdf-source/yago-birth.sop')])):[];
    const fieldCapabilitiesPath=config.fieldCapabilitiesPath&&local(config.fieldCapabilitiesPath);
    const compositionFramesPath=config.compositionFramesPath&&local(config.compositionFramesPath);
    const hypothesisPredicatesPath=config.hypothesisPredicatesPath&&local(config.hypothesisPredicatesPath);
    const [profileSha256,identityBridgeSha256,measurementProfileSha256,fieldCapabilitiesSha256,compositionFramesSha256,hypothesisPredicatesSha256]=await Promise.all([
        hashFile(profilePath),identityBridgePath&&hashFile(identityBridgePath),
        Promise.all(measurementProfilePaths.map(hashFile)),fieldCapabilitiesPath&&hashFile(fieldCapabilitiesPath),
        compositionFramesPath&&hashFile(compositionFramesPath),hypothesisPredicatesPath&&hashFile(hypothesisPredicatesPath)
    ]);
    if(fieldCapabilitiesPath&&fieldCapabilitiesSha256!==config.fieldCapabilitiesSha256)
        throw Error('RDF field capability sidecar digest mismatch');
    if(hypothesisPredicatesPath&&hypothesisPredicatesSha256!==config.hypothesisPredicatesSha256)
        throw Error('RDF predicate hypothesis pack digest mismatch');
    const rdfPropertyRelease={directory,manifestSha256,...(config.coverage!==undefined&&{coverage}),profilePath,identityBridgePath,measurementProfilePaths,
        fieldCapabilitiesPath,fieldCapabilitiesSha256,compositional:config.compositional,compositionFramesPath,
        hypothesisPredicatesPath,hypothesisPredicatesSha256};
    return {rdfPropertyRelease,rdfProperty:{configSha256:createHash('sha256').update(bytes).digest('hex'),manifestSha256,coverage,
        profileSha256,identityBridgeSha256,measurementProfileSha256,fieldCapabilitiesSha256,
        ...(config.compositional!==undefined&&{compositional:config.compositional}),compositionFramesSha256,hypothesisPredicatesSha256}};
}

if(isMainThread){
    const {rdfPropertyRelease,rdfProperty}=await readRdfConfig(process.env.SOP_RDF_PROPERTY_CONFIG);
    const {typedObligations,typedObligationProvenance}=await readTypedObligationConfig(process.env.SOP_TYPED_OBLIGATION_CONFIG,toolkit);
    const nluConfig=await readNluConfig(process.env.SOP_NLU_CONFIG);
    const nlu={...(nluConfig?.provenance??await describePackagedNlu(host)),turnOptions:{reader:"auto",spellingMode:"off"}};
    const bytes=await readFile(panelPath),{partition,cases}=JSON.parse(bytes);
    const usable=cases.map(({id,domain,table,turns})=>({id,domain,table,questions:turns.map(turn=>turn.question)}));
    const outcomes=(await Promise.all(Array.from({length:jobs},(_,slot)=>new Promise((yes,no)=>{
        const worker=new Worker(new URL(import.meta.url),{argv:process.argv.slice(2),workerData:{cases:usable.filter((_,i)=>i%jobs===slot),rdfPropertyRelease,nluConfig,typedObligations,typedObligationProvenance}});
        worker.once('message',yes);worker.once('error',no);
        worker.once('exit',code=>{if(code!==0)no(Error('Dialogue worker exited '+code));});
    })))).flat();
    if(outcomes.length!==usable.reduce((n,row)=>n+row.questions.length,0)||
        new Set(outcomes.map(row=>row.id+'#'+row.turn)).size!==outcomes.length||
        outcomes.some(row=>typeof row.answer!=='string'))throw Error('Incomplete dialogue outcomes');
    const revision=path=>execFileSync('git',['-C',resolve(path),'rev-parse','HEAD'],{encoding:'utf8'}).trim();
    const titleIndex=passageTitleIndexDirectory?{manifestSha256:createHash('sha256').update(
        await readFile(resolve(passageTitleIndexDirectory,'titles-manifest.json.gz'))).digest('hex')}:undefined;
    let propertyHypotheses;
    if(propertyHypothesisAssets){
        propertyHypotheses={mode:hypothesisMode,vocabularySha256:await hashFile(propertyHypothesisAssets.vocabularyPath)};
        if(hypothesisMode==='semantic'){
            const manifest=await readFile(resolve(propertyHypothesisAssets.vectorDirectory,'vectors.metadata'));
            const digest=createHash('sha256').update(manifest).digest('hex');
            if(digest!==propertyHypothesisAssets.manifestDigest)throw Error('Property vector manifest differs');
            const index=JSON.parse(manifest);
            const [modelSha256,vectorSha256,scalesSha256]=await Promise.all([
                hashFile(propertyHypothesisAssets.modelPath),
                hashFile(resolve(propertyHypothesisAssets.vectorDirectory,'vectors.i8')),
                hashFile(resolve(propertyHypothesisAssets.vectorDirectory,'vectors.scales'))]);
            if(vectorSha256!==index.index||scalesSha256!==index.scales)throw Error('Property vector bytes differ');
            Object.assign(propertyHypotheses,{modelSha256,manifestSha256:digest,
                vocabularyRelease:index.revision,vectorSha256,scalesSha256});
        }
    }
    await checkTypedObligationProfile(typedObligations,typedObligationProvenance);
    await writeFile(output,JSON.stringify({partition,variant,mode:modeText,host:revision(host),toolkit:revision(toolkit),
        ...(titleIndex&&{titleIndex}),
        ...(typedComparisons&&{typedComparisons:true}),
        ...(graphRelationalQueries&&{graphRelationalQueries:true}),
        ...(rdfProperty&&{rdfProperty}),
        ...(typedObligationProvenance&&{typedObligations:typedObligationProvenance}),
        nlu,
        ...(compositionalGraphQueries&&{compositionalGraphQueries:true}),
        ...(propertyHypotheses&&{propertyHypotheses}),
        panelSha256:createHash('sha256').update(bytes).digest('hex'),outcomes}),{flag:'wx'});
    console.log(partition,variant,modeText,outcomes.length);
}else{
    await checkTypedObligationProfile(workerData.typedObligations,workerData.typedObligationProvenance);
    globalThis.fetch=offlineNluFetch(workerData.nluConfig);
    const nlu=await importLocalNlu(workerData.nluConfig);
    const {createWorkspacePipeline,disposeWorkspacePropertyHypotheses}=await import(pathToFileURL(resolve(host,'scripts/node-pipeline.mjs')));
    const resources={readers:new Map(),...(nlu&&{nlu}),...(['native','attested','graph','graph-nested','graph-evidence'].includes(variant)&&{nativeCatalogGoals:true}),
        ...(variant==='attested'&&{attestedSourceGoals:true})};
    const outcomes=[];
    for(const {id,domain,table,questions} of workerData.cases) {
        const selected=table&&{id,title:table.title,record:table.columns[0].replaceAll('_',' '),identity:table.columns[0],
            columns:table.columns.map(key=>({id:key,label:key.replaceAll('_',' '),type:'text',bind:true,clarify:true})),
            rows:table.items.map((cells,i)=>({id:'row_'+i,cells}))};
        const p=createWorkspacePipeline({resources,...(graphDatabasePath&&{graphDatabasePath,graphRelationalQueries,
            publicPropositionEvidence:variant==='graph-evidence'}),typedComparisons,compositionalGraphQueries,
            ...(propertyHypothesisAssets&&{propertyHypothesisAssets}),
            ...(workerData.rdfPropertyRelease&&{rdfPropertyRelease:workerData.rdfPropertyRelease}),
            ...(workerData.typedObligations&&{typedObligations:workerData.typedObligations}),
            ...(passageTitleIndexDirectory&&{passageTitleIndexDirectory}),
            goalToToolRoot:pathToFileURL(resolve(toolkit)+'/'),
            ...(selected&&{structuredTable:selected,allowSelectedSource:true,allowTableBinding:true,allowTableEvidence:true}),
            interpretationMode:modeText,...(variant==='candidate'&&{rememberCatalogEvidence:true})});
        try {
            for(const [index,text] of questions.entries()) {
                const stages=[], readings=[];
                let final;
                const start=performance.now();
                await p.handleTurn({id:index+1,text,reader:'auto',spellingMode:'off'},event=>{
                    if(event.stage===2)readings.push(event.detail);
                    if(event.stage===3)stages.push(...[JSON.parse(event.detail)].flat());
                    if(typeof event.answer==='string')final=event;
                });
                outcomes.push({id,domain,turn:index+1,answer:final?.answer,sources:final?.sources??[],
                    interpretation:final?.interpretation,failed:!!final?.failed,stages,readings,
                    handlers:stages.flatMap(stage=>(stage.calls??stage.previous?.flatMap(row=>row.calls??[])??[])
                        .map(call=>call.handler??call.tool)),ms:performance.now()-start});
            }
        } finally {await p.close();}
    }
    await Promise.all([...resources.readers.values()].map(reader=>reader.close?.()));
    await Promise.all([...(resources.catalogFactHandles?.values()??[])].map(async handle=>(await handle)?.close()));
    await resources.passageQA?.close();await (await resources.factualStore)?.close();
    if(propertyHypothesisAssets)await disposeWorkspacePropertyHypotheses(resources,pathToFileURL(resolve(toolkit)+'/'));
    parentPort.postMessage(outcomes);
}
