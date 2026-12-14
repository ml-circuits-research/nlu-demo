// Adapt local distribution URLs for the same browser ESM entry used by Pages.
import {readFile,stat} from 'node:fs/promises';
import {fileURLToPath,pathToFileURL} from 'node:url';
import {resolve} from 'node:path';
import {asset} from '../docs/build-paths.mjs';
import {createPipeline} from '../docs/pipeline.mjs';
import {leasePropertyHypotheses,closePropertyHypothesisResources} from './node-relation-hypotheses.mjs';
import {prepareStructuredTable} from './structured-table.mjs';
import {leaseSourcePreparation,selectedPassageOptions,workspaceResources} from './node-passage-defaults.mjs';
const base = new URL('../docs/build/', import.meta.url);
let installed = false;
export function createNodePipeline(options={}) {
  if (!installed) {
    const fetchRemote = globalThis.fetch;
    globalThis.fetch = async (input, init) => {
      const href = input instanceof Request ? input.url : String(input);
      if (href.startsWith(base.href)) {
        const path = fileURLToPath(href);
        try {
          return new Response(await readFile(path, {signal: init?.signal ?? (input instanceof Request ? input.signal : undefined)}));
        } catch (error) {
          if (error.code === 'ENOENT') return new Response(null, {status: 404});
          throw error;
        }
      }
      return fetchRemote(input, init);
    };
    installed = true;
  }
  return createPipeline(options);
}

// Use sibling checkout sources for server development while retaining the
// packaged knowledge and trained assets. A standalone demo uses createNodePipeline.
export function createWorkspacePipeline({resources, goalToToolRoot =
  new URL('../../goal-to-tool/', import.meta.url), corroboratePassages,
  supportingExcerpts, corroborationReadings, supportingExcerptReadings, sourcePreparationQueue, structuredTable, schemaVocabularyPath, catalogFactsDirectory, graphDatabasePath, graphRelationalQueries=false, compositionalGraphQueries=false, nestedRelationInvestigation=false, rdfPropertyRelease, publicPropositionEvidence=false, typedComparisons=false, comparisonDimensionsPath, typedObligations, passageTitleIndexDirectory, propertyHypothesisAssets, sourceToolCatalog=true, allowSelectedSource = false, allowTableBinding = false, ...options} = {}) {
  const ownsResources=resources===undefined;
  resources??={readers:new Map()};
  goalToToolRoot=new URL(goalToToolRoot);
  resources=workspaceResources(resources,goalToToolRoot);
  resources.agentModules ??= Promise.all([
    import(new URL('lib/index.mjs', goalToToolRoot)),
    import(new URL('tools/index.mjs', goalToToolRoot)),
    import(new URL('knowledge/browser.mjs', goalToToolRoot))
  ]);
  if(sourceToolCatalog) {
    const entry=new URL('tools/conversation-source.mjs',goalToToolRoot);
    let compiled;
    resources.loadToolCatalog ??= () => compiled ??= import(entry).then(
      ({loadConversationToolSource})=>loadConversationToolSource(),
      error=>{
        if(error.code==='ERR_MODULE_NOT_FOUND'&&error.url===entry.href)return undefined;
        throw error;
      });
  }
  resources.loadSchemaVocabulary ??= async () => {
    const {openNodeSchemaVocabulary}=await import(new URL('skills/schema-vocabulary/node.mjs',goalToToolRoot));
    return openNodeSchemaVocabulary(schemaVocabularyPath??asset('agent/schema-vocabulary.sqlite'));
  };
  let catalogPolicy;
  resources.loadCatalogReadPolicy ??= () => catalogPolicy ??= (async () => {
    const folder=new URL('skills/catalog-read/',goalToToolRoot);
    let policies;
    try {
      const metadata=await import(new URL('sources.mjs',folder));
      policies=metadata.catalogFactPolicies??['pantheon.sop'];
    } catch(error) {
      if (error.code==='ERR_MODULE_NOT_FOUND') return undefined;
      throw error;
    }
    return (await Promise.all(policies.map(name=>readFile(new URL(name,folder),'utf8')))).join('\n');
  })();
  resources.openCatalogFacts ??= async source => {
    const {catalogFactSources}=await import(new URL('skills/catalog-read/sources.mjs',goalToToolRoot));
    const spec=catalogFactSources[source];
    if (!spec) return undefined;
    const {openNodeCatalogFacts}=await import(new URL('skills/catalog-read/node.mjs',goalToToolRoot));
    const database=catalogFactsDirectory ? pathToFileURL(resolve(catalogFactsDirectory,source+'.sqlite')) :
      asset('agent/catalog-facts/'+source+'.sqlite');
    return openNodeCatalogFacts(database,{source,revision:spec.revision});
  };
  let workspacePolicy;
  resources.loadWorkspaceReadPolicy ??= ()=>
    workspacePolicy ??= readFile(new URL('skills/dialogue/workspace-read.sop',goalToToolRoot),'utf8');
  const loadSelectedPassageOptions=selectedPassageOptions(goalToToolRoot,{corroboratePassages,supportingExcerpts,
    corroborationReadings,supportingExcerptReadings,sourcePreparationQueue});
  const defaultPassageReads=corroboratePassages===undefined&&supportingExcerpts===undefined;
  const lease=sourcePreparationQueue===undefined&&defaultPassageReads
    ? leaseSourcePreparation(resources,goalToToolRoot):undefined;
  const selectedSourceSkill=structuredTable===undefined ? options.selectedSourceSkill : prepareStructuredTable(structuredTable,goalToToolRoot,{allowSelectedSource,allowTableBinding});
  const allowNestedInvestigation=nestedRelationInvestigation&&options.interpretationMode!=='strict';
  let compositionalSkill;
  const loadCompositionalQueries=compositionalGraphQueries||allowNestedInvestigation||rdfPropertyRelease?.compositional===true||options.loadCompositionalProvider?()=>compositionalSkill??=Promise.all([
    import(new URL('skills/compositional-query/strategy.mjs',goalToToolRoot)),
    ...['roles.sop','identity-goals.sop','native-goals.sop','described-goals.sop','cardinality-goals.sop']
      .map(path=>readFile(new URL('skills/compositional-query/'+path,goalToToolRoot),'utf8')),
    loadRdfProperty?.().then(source=>source.presentComposed),
    ...(allowNestedInvestigation?['nested-investigation.sop','nested-identity.sop']
      .map(path=>readFile(new URL('skills/compositional-query/'+path,goalToToolRoot),'utf8')):[]),
  ]).then(([skill,rolesText,identityText,nativeText,describedText,cardinalityText,presentPartial,nestedText,nestedIdentityText])=>
    skill.createCompositionalStrategy({rolesText,identityText,nativeText,describedText,cardinalityText,presentPartial,nestedText,nestedIdentityText})) : options.loadCompositionalQueries;
  const hypothesisLease=propertyHypothesisAssets&&(graphDatabasePath||rdfPropertyRelease?.hypothesisPredicatesPath)&&
    options.interpretationMode!=='strict'?
    leasePropertyHypotheses(resources,goalToToolRoot,propertyHypothesisAssets,{retain:!ownsResources}):undefined;
  let graphStore, graphSkill;
  const loadGraphKnowledge=graphDatabasePath===undefined?undefined:()=>graphSkill??=(async()=>{
    const [{graphCatalogTools},{openGraphStore},{structuredPropertyTools}]=await Promise.all([
      import(new URL('skills/knowledge-graph/tools.mjs',goalToToolRoot)),
      import(new URL('skills/knowledge-graph/store.mjs',goalToToolRoot)),
      import(new URL('skills/catalog-read/structured-property.mjs',goalToToolRoot))
    ]);
    const relational=graphRelationalQueries ? await Promise.all([
      import(new URL('skills/knowledge-graph/relational-strategy.mjs',goalToToolRoot)),
      readFile(new URL('skills/knowledge-graph/relational-goals.sop',goalToToolRoot),'utf8'),
      readFile(new URL('skills/knowledge-graph/alias-investigation.sop',goalToToolRoot),'utf8')
    ]).then(([skill,catalogText,investigationText])=>skill.createGraphRelationalStrategy(catalogText,{investigationText})) : undefined;
    const compositional=compositionalGraphQueries||allowNestedInvestigation ? await Promise.all([
      import(new URL('skills/knowledge-graph/compositional.mjs',goalToToolRoot)),
      ...['compositional-query/roles.sop','knowledge-graph/compositional-source.sop',
        'knowledge-graph/compositional-contract.sop']
        .map(path=>readFile(new URL('skills/'+path,goalToToolRoot),'utf8'))
    ]).then(([skill,rolesText,sourceText,contractText])=>skill.createGraphCompositionalStrategy({rolesText,sourceText,contractText})) : undefined;
    const open=()=>graphStore??=openGraphStore(graphDatabasePath);
    const store={
      lookup:(...args)=>open().lookup(...args),
      resolveEntity:(...args)=>open().resolveEntity(...args),
      inspectEntityAliases:(...args)=>open().inspectEntityAliases(...args),
      propertyCapabilities:(...args)=>open().propertyCapabilities(...args),
      get snapshot(){return open().snapshot;}
    };
    const nested=allowNestedInvestigation&&hypothesisLease?await Promise.all([
      import(new URL('skills/knowledge-graph/nested-investigation.mjs',goalToToolRoot)),
      import(new URL('skills/knowledge-graph/hypotheses.mjs',goalToToolRoot)),
      readFile(new URL('skills/knowledge-graph/hypothesis-source.sop',goalToToolRoot),'utf8')
    ]).then(([skill,source,sourceText])=>skill.createNestedGraphInvestigation({store,
      backend:source.createGraphHypothesisBackend({store,sourceText}),openIndex:hypothesisLease.open})):undefined;
    return {
      tools:[...graphCatalogTools,...structuredPropertyTools,...(relational?.tools??[]),...(compositional?.tools??[]),...(nested??[])],
      projectRelational:relational?.project,
      catalogExtensions:[relational?.catalogText,compositional?.catalogText].filter(Boolean),
      readResult:relational?.readResult,
      store,
    };
  })();
  let hypotheses;
  const loadRelationHypotheses=hypothesisLease?()=>hypotheses??=(async()=>{
    const [skill,catalogText,graphBackend,rdfBackend]=await Promise.all([
      import(new URL('skills/property-hypotheses/strategy.mjs',goalToToolRoot)),
      readFile(new URL('skills/property-hypotheses/goal.sop',goalToToolRoot),'utf8'),
      graphDatabasePath?Promise.all([
        import(new URL('skills/knowledge-graph/hypotheses.mjs',goalToToolRoot)),
        readFile(new URL('skills/knowledge-graph/hypothesis-source.sop',goalToToolRoot),'utf8'),
        loadGraphKnowledge(),
      ]).then(([source,sourceText,graph])=>source.createGraphHypothesisBackend({store:graph.store,sourceText})):undefined,
      loadRdfProperty?.().then(source=>source.hypothesisBackend),
    ]);
    return skill.createRelationHypothesisStrategy({
      catalogText,openIndex:hypothesisLease.open,backends:[graphBackend,rdfBackend].filter(Boolean)
    });
  })():options.loadRelationHypotheses;
  let rdfSkill;
  const loadRdfProperty=rdfPropertyRelease===undefined?undefined:()=>rdfSkill??=(async()=>{
    const coverage=rdfPropertyRelease.coverage??(rdfPropertyRelease.identityBridgePath===undefined?'complete':'positive-subset');
    const paths=typedComparisons?(rdfPropertyRelease.measurementProfilePaths??(rdfPropertyRelease.profilePath||coverage==='positive-subset'?[]:[
      new URL('skills/rdf-source/yago-birth.sop',goalToToolRoot)])):[];
    if(!Array.isArray(paths)||paths.length>16)throw new TypeError('Expected a bounded list of RDF measurement profiles.');
    const [{createRdfPropertySource},{structuredPropertyTools},profile,measurements,capabilities,identityBridgeText]=await Promise.all([
      import(new URL('skills/rdf-source/property.mjs',goalToToolRoot)),
      import(new URL('skills/catalog-read/structured-property.mjs',goalToToolRoot)),
      readFile(rdfPropertyRelease.profilePath??new URL('skills/rdf-source/yago-property.sop',goalToToolRoot),'utf8'),
      paths.length?Promise.all([
        import(new URL('skills/rdf-source/measurement.mjs',goalToToolRoot)),
        Promise.all(paths.map(path=>readFile(path,'utf8')))
      ]).then(([skill,profiles])=>profiles.flatMap(text=>skill.createRdfMeasurementTools(text,
        rdfPropertyRelease.identityBridgePath===undefined?{}:{linkedManifest:rdfPropertyRelease.manifestSha256}))):[],
      rdfPropertyRelease.fieldCapabilitiesPath===undefined&&rdfPropertyRelease.fieldCapabilitiesSha256===undefined?undefined:
        stat(rdfPropertyRelease.fieldCapabilitiesPath).then(info=>info.size<=1_000_000?
          readFile(rdfPropertyRelease.fieldCapabilitiesPath,'utf8'):null)
          .catch(()=>null).then(text=>({text,sha256:rdfPropertyRelease.fieldCapabilitiesSha256})),
      rdfPropertyRelease.identityBridgePath===undefined?undefined:readFile(rdfPropertyRelease.identityBridgePath,'utf8')
    ]);
    const release=createRdfPropertySource(profile,{...rdfPropertyRelease,coverage,identityBridgeText},capabilities);
    let composition=[], presentComposed;
    if(rdfPropertyRelease.compositional===true){
      if(!release.bridge)throw new TypeError('RDF composition requires an exact identity bridge.');
      const [{createRdfCompositionalTools},{createRdfCompositionalPresenter},rolesText,framesText]=await Promise.all([
        import(new URL('skills/rdf-source/compositional.mjs',goalToToolRoot)),
        import(new URL('skills/rdf-source/compositional-presentation.mjs',goalToToolRoot)),
        readFile(new URL('skills/compositional-query/roles.sop',goalToToolRoot),'utf8'),
        rdfPropertyRelease.compositionFramesPath===undefined?undefined:readFile(rdfPropertyRelease.compositionFramesPath,'utf8')
      ]);
      const source={...release,rolesText,framesText,manifest:rdfPropertyRelease.manifestSha256};
      composition=createRdfCompositionalTools(source);
      presentComposed=createRdfCompositionalPresenter(source);
    }
    let hypothesisBackend;
    if(hypothesisLease&&rdfPropertyRelease.hypothesisPredicatesPath!==undefined){
      const [{createRdfHypothesisBackend},pack]=await Promise.all([
        import(new URL('skills/rdf-source/hypotheses.mjs',goalToToolRoot)),
        stat(rdfPropertyRelease.hypothesisPredicatesPath).then(info=>{
          if(info.size>2_000_000)throw new Error('RDF predicate hypothesis pack exceeds the supported size');
          return readFile(rdfPropertyRelease.hypothesisPredicatesPath,'utf8');
        }),
      ]);
      hypothesisBackend=createRdfHypothesisBackend({source:release,manifest:rdfPropertyRelease.manifestSha256,
        pack:{text:pack,sha256:rdfPropertyRelease.hypothesisPredicatesSha256}});
    }
    return {...release,hypothesisBackend,presentComposed,tools:[...release.tools,...structuredPropertyTools,...measurements,...composition]};
  })();
  const loadPropositionEvidence=publicPropositionEvidence?()=>Promise.all([
    import(new URL('skills/public-proposition-evidence/index.mjs',goalToToolRoot)),
    readFile(new URL('skills/public-proposition-evidence/goal.sop',goalToToolRoot),'utf8')
  ]).then(([skill,catalog])=>skill.createPublicPropositionStrategy(catalog)):undefined;
  const titleDirectory=passageTitleIndexDirectory===undefined?undefined:resolve(passageTitleIndexDirectory);
  const loadPassageTitleShard=titleDirectory===undefined?undefined:path=>readFile(resolve(titleDirectory,path));
  let comparison;
  const loadTypedComparison=typedComparisons?()=>comparison??=Promise.all([
    import(new URL('skills/typed-comparison/index.mjs',goalToToolRoot)),
    readFile(new URL('skills/typed-comparison/goal.sop',goalToToolRoot),'utf8'),
    readFile(comparisonDimensionsPath??new URL('skills/typed-comparison/dimensions.sop',goalToToolRoot),'utf8')
  ]).then(([skill,catalogText,dimensionText])=>skill.createTypedComparisonStrategy({catalogText,dimensionText})):undefined;
  let obligationSkill,rdfObligationSource;
  const loadTypedObligations=typedObligations===undefined?undefined:()=>obligationSkill??=(async()=>{
    const {providers=[],vocabularyText:configuredVocabulary,source,revision,getScope,rdfRelease}=typedObligations;
    if(!Array.isArray(providers)||!providers.length&&!rdfRelease||getScope!==undefined&&typeof getScope!=='function'||
        rdfRelease&&(source!==undefined||revision!==undefined||getScope!==undefined||configuredVocabulary===undefined))
      throw new TypeError('Typed obligations require registered providers and a selected snapshot, or a pinned RDF release and explicit vocabulary.');
    const folder=new URL('skills/typed-obligations/',goalToToolRoot);
    const [skill,typesText,goalsText,vocabularyText,calendarMonthsText,calendarQueryText,rdf]=await Promise.all([
      import(new URL('index.mjs',folder)),
      ...['types.sop','goals.sop'].map(file=>readFile(new URL(file,folder),'utf8')),
      configuredVocabulary??readFile(new URL('vocabulary.sop',folder),'utf8'),
      ...['months.sop','query.sop'].map(file=>readFile(new URL('../calendar-day/'+file,folder),'utf8')),
      rdfRelease&&Promise.all([import(new URL('skills/rdf-source/typed-obligations.mjs',goalToToolRoot)),
        readFile(rdfRelease.profilePath,'utf8')])
    ]);
    if(rdf)rdfObligationSource=rdf[0].openRdfObligationSource({
      directory:rdfRelease.directory,manifestSha256:rdfRelease.manifestSha256,profileText:rdf[1]
    });
    const strategy=skill.createTypedObligationStrategy({typesText,goalsText,vocabularyText,
      source:rdfObligationSource?.source??source,revision:rdfObligationSource?.revision??revision,getScope,
      calendarMonthsText,calendarQueryText});
    return {...strategy,tools:[...providers,...(rdfObligationSource?.tools??[]),...strategy.tools]};
  })();
  const pipeline=createNodePipeline({resources,...options,selectedSourceSkill,loadSelectedPassageOptions,
    loadGraphKnowledge,loadCompositionalQueries,loadPropositionEvidence,loadPassageTitleShard,loadTypedComparison,loadRdfProperty,loadRelationHypotheses,loadTypedObligations,
    sourcePreparationQueue:lease??sourcePreparationQueue});
  if (!lease&&!ownsResources&&!loadGraphKnowledge&&!loadRdfProperty&&!typedObligations?.rdfRelease) return pipeline;
  let closing;
  return {...pipeline,close() {
    return closing??=(async()=>{
      try {await pipeline.close();}
      finally {
        graphStore?.close();
        (await rdfSkill?.catch(()=>undefined))?.close();
        await obligationSkill?.catch(()=>undefined);
        rdfObligationSource?.close();
        await lease?.close();
        await hypothesisLease?.close();
        if(ownsResources) {
          const vocabulary=await resources.schemaVocabulary?.catch(()=>undefined);
          vocabulary?.close();
          resources.schemaVocabulary=undefined;
          const catalogs=await Promise.allSettled(resources.catalogFactHandles?.values()??[]);
          for (const catalog of catalogs) if (catalog.status==='fulfilled') catalog.value?.close();
          resources.catalogFactHandles?.clear();
        }
      }
    })();
  }};
}

/** Dispose retained metadata caches associated with caller-owned workspace resources. */
export function disposeWorkspacePropertyHypotheses(resources,goalToToolRoot=new URL('../../goal-to-tool/',import.meta.url)){
  return closePropertyHypothesisResources(workspaceResources(resources,new URL(goalToToolRoot)));
}
