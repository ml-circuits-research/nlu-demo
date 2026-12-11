import {createLanguage} from './language.mjs';
import {instrumentTools} from './activity.mjs';
// Compose the installed tool and knowledge packs inside a single local session.
import {createSemanticProjector} from './semantic-projector.mjs';
import {asset} from './build-paths.mjs';
export {asset};
const factualProvenance = new WeakMap();
const titleSearchByResources = new WeakMap();
async function bytes(path) {
  const response = await fetch(asset(path));
  if (!response.ok)
    throw Error('Could not load ' + path + ' (' + response.status + ').');
  return new Uint8Array(await response.arrayBuffer());
}
export async function exampleProof() {
  const tools = await import(asset('agent/tools.mjs').href);
  return tools.loadProofExampleZip(await bytes('agent/proof-example.zip'));
}
export const sampleWorkspace = {
  facts: [
    {
      id: 'f1',
      concept: 'project',
      identity: 'name',
      value: {name: 'Circuit Chat'},
      source: 'sample workspace'
    },
    {
      id: 'f2',
      concept: 'language',
      identity: 'input',
      value: {language: 'English'},
      source: 'sample workspace'
    }
  ],
  questions: [
    {
      id: 'q1',
      text: 'Which example should we explore next?',
      datatype: 'string',
      options: ['history', 'facts']
    }
  ]
};
export async function startAgent(
  resources,
  workspace,
  historySource,
  readingText,
  proof,
  reportStatus = () => {},
  symbolicReference = true,
  interpretationMode = 'tolerant',
  currentExecution = () => undefined,
  articleSkill,
  corroborationSkill,
  supportingExcerptSkill,
  selectedSourceSkill,
  sourcePreparationQueue,
  loadSelectedPassageOptions,
  catalogEvidenceSkill,
  rememberCatalogEvidence=false,
  loadGraphKnowledge,
  loadCompositionalQueries,
  loadCompositionalProvider,
  loadPropositionEvidence,
  loadPassageTitleShard,
  loadTypedComparison,
  loadRdfProperty
) {
  if (!['tolerant','strict'].includes(interpretationMode)) throw Error('Unknown interpretation mode.');
  const [runtime, tools, knowledge] = await (resources.agentModules ?? Promise.all([
    import(asset('agent/runtime.mjs').href),
    import(asset('agent/tools.mjs').href),
    import(asset('agent/knowledge.mjs').href)
  ]));
  resources.knowledge ??= await Promise.all([
    Promise.resolve(resources.loadToolCatalog?.()).then(source =>
      source ?? bytes('agent/conversation-tools.zip').then(tools.loadToolZip)),
    bytes('agent/conversation-knowledge.zip').then(knowledge.loadKnowledgeZip),
    bytes('agent/intuition-relevance-v3.zip').then(runtime.loadIntuitionZip),
    bytes('agent/sql-wasm-browser.wasm')
  ]);
  const [compiled, pkg, intuitionModel, wasmBinary] = resources.knowledge;
  const store = await knowledge.openBrowserSqliteFactStore({
    catalog: pkg.catalog,
    wasmBinary,
    database: resources.catalogSnapshot
  });
  if (!resources.catalogSnapshot) {
    await knowledge.importKnowledgeZip(pkg, {store});
    resources.catalogSnapshot = store.exportDatabase();
  }
  async function openFacts() {
    reportStatus('Opening the fact database…');
    const facts = await knowledge.loadKnowledgeZip(
      await bytes('agent/factual-knowledge.zip')
    );
    const sqlite = await knowledge.openBrowserSqliteFactStore({
      catalog: facts.catalog,
      wasmBinary
    });
    try {
      await knowledge.importKnowledgeZip(facts, {store: sqlite});
      const sources = new Map([...facts.manifest.sources.values()].map(source => [source.name, {
        url: source.uri, license: source.license, packageDigest: facts.digest, packageVersion: facts.manifest.version,
        datasets: facts.manifest.datasets.filter(dataset => dataset.source.name === source.name).map(dataset => dataset.path)
      }]));
      factualProvenance.set(sqlite, sources);
      return sqlite;
    } catch (error) {
      sqlite.close();
      throw error;
    }
  }
  // The fact package is immutable. Share its read-only handle across sequential
  // Node evaluations; browser sessions own a worker and release it on restart.
  const factualStore = {
    async query(...args) {
      resources.factualStore ??= await openFacts();
      return resources.factualStore.query(...args);
    },
    async describeSource(name) {
      const store = await resources.factualStore;
      return factualProvenance.get(store)?.get(name) ?? await store?.describeSource?.(name);
    }
  };
  async function openWorldCatalog(signal) {
    if (resources.worldCatalog) return resources.worldCatalog;
    const opened = await tools.openWorldCatalog({
      loadShard: (path, options) => fetch(asset('agent/world-catalog/' + path), options),
      signal
    });
    return (resources.worldCatalog ??= opened);
  }
  const worldCatalog = {
    async lookup(input, options) {
      return (await openWorldCatalog(options?.signal)).lookup(input, options);
    },
    async find(entity, options) {
      return (await openWorldCatalog(options?.signal)).find(entity, options);
    }
  };
  const readingSource = tools.createReadingSource();
  const reading = readingText ? await readingSource.set(readingText) : null;
  const proofWorkspace = proof
    ? await tools.loadProofWorkspace(proof.text)
    : null;
  const selectedSource = !reading && !proofWorkspace ? await selectedSourceSkill?.({mode:interpretationMode}) : undefined;
  const worldFacts =
    reading || proofWorkspace || selectedSource
      ? undefined
      : (resources.worldFacts ??= await bytes('agent/world-facts.zip').then(
          tools.loadWorldFactsZip
        ));
  let intuitionRanker;
  if (proof?.ranker === 'graph') {
    const {loadGraphZip, rankGraphCandidates} = await import(asset('agent/intuition-graph.mjs').href);
    resources.graphModel ??= await loadGraphZip(
      await bytes('agent/intuition-graph.zip')
    );
    intuitionRanker = (input) =>
      rankGraphCandidates({...input, model: resources.graphModel});
  }
  if (symbolicReference && compiled.routingText && !resources.referenceIntents) {
    resources.referenceIntents = tools.prepareReferenceIntents(
      tools.conversationToolDefinitions,
      compiled.routingText,
      compiled
    );
  }
  const article = interpretationMode==='tolerant' && symbolicReference && !reading && !proofWorkspace && !selectedSource
    ? await articleSkill : undefined;
  const rememberedArticle=article?.createRememberedArticle();
  const graphKnowledge=compiled.catalogGoalText&&compiled.routingText&&symbolicReference&&!reading&&!proofWorkspace&&!selectedSource
    ? await loadGraphKnowledge?.() : undefined;
  const compositionalProvider=symbolicReference&&!reading&&!proofWorkspace&&!selectedSource
    ? await loadCompositionalProvider?.() : undefined;
  const rdfProperty=compiled.catalogGoalText&&compiled.routingText&&symbolicReference&&!reading&&!proofWorkspace&&!selectedSource
    ? await loadRdfProperty?.() : undefined;
  const propositionEvidence=interpretationMode==='tolerant'&&symbolicReference&&compiled.routingText&&
    !reading&&!proofWorkspace&&!selectedSource ? await loadPropositionEvidence?.() : undefined;
  const typedComparison=symbolicReference&&compiled.routingText&&!reading&&!proofWorkspace&&!selectedSource
    ? await loadTypedComparison?.() : undefined;
  const nativeCatalog=Boolean(compiled.catalogGoalText)&&(resources.nativeCatalogGoals===true||Boolean(graphKnowledge||rdfProperty))&&symbolicReference;
  const attestedCatalog=nativeCatalog&&Boolean(compiled.catalogAttestationText)&&resources.attestedSourceGoals===true&&
    typeof tools.collectSourceMentions==='function'&&interpretationMode==='tolerant';
  const catalogEvidence=rememberCatalogEvidence&&interpretationMode==='tolerant'&&symbolicReference&&!reading&&!proofWorkspace&&!selectedSource
    ? await catalogEvidenceSkill?.() ?? (tools.retainedCatalogTools?.length && compiled.catalogContinuationRoutingText &&
      compiled.catalogReferenceGrammarText ? {tools:tools.retainedCatalogTools,routingText:compiled.catalogContinuationRoutingText,
        referenceGrammar:compiled.catalogReferenceGrammarText} : undefined)
    : undefined;
  const canReadPassage=interpretationMode==='tolerant' && symbolicReference && reading &&
    compiled.routingText && typeof tools.prepareReferenceIntents==='function';
  const passageOptions=canReadPassage ? await loadSelectedPassageOptions?.() : undefined;
  const corroboration=canReadPassage
    ? passageOptions?.corroboration ?? await corroborationSkill : undefined;
  const supporting=canReadPassage
    ? passageOptions?.supporting ?? await supportingExcerptSkill : undefined;
  const evidenceReadings=corroboration?.readings ?? supporting?.readings;
  const queuedSource=sourcePreparationQueue && (corroboration||supporting) && !evidenceReadings;
  let sourcePreparation;
  function prepareSelectedSource() {
    if (!queuedSource) return;
    try {
      sourcePreparation ??= sourcePreparationQueue.openSession();
      void sourcePreparation.prepare(reading);
    } catch {
      // Optional preparation capacity must not delay an ordinary answer.
      sourcePreparation?.dispose();
      sourcePreparation=undefined;
    }
  }
  function releaseSourcePreparation() {
    sourcePreparation?.dispose();
    sourcePreparation=undefined;
  }
  const extras=[...(article?.rememberedArticleTools??[]),...(corroboration?.corroborateEvidenceSearchTools??[]),
    ...(supporting?.supportingExcerptTools??[]),...(selectedSource?.tools??[]),...(graphKnowledge?.tools??[]),...(compositionalProvider?.tools??[]),...(rdfProperty?.tools??[]),...(propositionEvidence?.tools??[]),...(typedComparison?.tools??[]),...(!nativeCatalog?catalogEvidence?.tools??[]:[])];
  const extraTools=[...new Map(extras.map(tool=>[tool.name,tool])).values()];
  const hasPublicPropertyProvider=extraTools.some(tool=>tool.observedFacts?.some(effect=>
    effect.concept==='verified-source-property'&&effect.provide!==false));
  const hasEffect=concept=>extraTools.some(tool=>tool.observedFacts?.some(effect=>effect.concept===concept&&effect.provide!==false));
  const compositional=hasEffect('composed-query-identity')&&await loadCompositionalQueries?.();
  const compositionCatalog=compositional?[compositional.identityText,hasEffect('verified-composed-property')&&compositional.nativeText,
    hasEffect('verified-described-entity')&&compositional.describedText].filter(Boolean):[];
  const extraRouting=[article?.routingText,corroboration?.routingText,supporting?.routingText,selectedSource?.routingText,(!nativeCatalog&&catalogEvidence?.routingText)].filter(Boolean);
  const intents = extraTools.length||extraRouting.length ? tools.prepareReferenceIntents(
    [...tools.conversationToolDefinitions,...extraTools],
    [compiled.routingText,...extraRouting].join('\n'),compiled,{
      catalogExtensions:[...compositionCatalog,...(compositionalProvider?.catalogExtensions??[]),...(graphKnowledge?.catalogExtensions??[]),...(propositionEvidence?[propositionEvidence.catalogText]:[]),
        ...(typedComparison?[typedComparison.catalogText]:[])]
    }
  ) : symbolicReference && resources.referenceIntents;
  const priorReceipts=[];
  let corroborationTurn, sentenceReadings;
  async function readSentenceGoals(source,signal,{includeSyntax=false,limit=48}={}) {
    const sentences=[...new Intl.Segmenter('en',{granularity:'sentence'}).segment(source.text)]
      .filter(row=>row.segment.trim()).map(row=>{
        const start=row.index+row.segment.search(/\S/u), text=row.segment.trim();
        return {start,end:start+text.length,text};
      });
    if (sentences.length>limit) return undefined;
    if (evidenceReadings) return evidenceReadings(source,{signal});
    const independent=await createLanguage('rvss',resources);
    try {
      for (const sentence of sentences) {
        signal?.throwIfAborted();
        const preview=await independent.preview(sentence.text);
        try {
          sentence.goals=!preview.error&&!preview.unread?.length?
            preview.goals.filter(goal=>runtime.checkSemanticGoal(goal.sop).ok).map(goal=>goal.sop):[];
          if(includeSyntax){
            sentence.syntax=preview.syntax;
            sentence.unread=preview.unread??[];
          }
        } finally {await preview.close();}
      }
      return sentences;
    } finally {await independent.close();}
  }
  const definitions = intents?.definitions ?? tools.conversationToolDefinitions;
  const selectedVerifier = definitions.find(definition => definition.name === tools.selectedVerifier)?.name;
  const selectedPlan = plan => selectedVerifier && reading ? tools.selectedPassagePlan(plan, reading.id) : plan;
  const passageDialogue = tools.createPassageDialogue({
    readingSource,
    knowledgeText: compiled.passageDialogueText,
    additionalVerifiers: selectedVerifier ? [selectedVerifier] : []
  });
  const claimMemory = tools.createClaimMemory();
  const claims = tools.createClaimGrounder({memory: claimMemory});
  const exact = tools.createSkillGrounder({
    catalogText: compiled.skillsText,
    nativeIntents: Boolean(intents),
    definitions
  });
  const historySelection = tools.createHistorySelection();
  const dialogue = tools.createDialogueGrounder({
    ground: exact,
    historySelection
  });
  const math = tools.createArithmeticGrounder({
    grammarText: compiled.arithmeticText,
    nativeIntents: Boolean(intents)
  });
  const ground = tools.createGoalConsumer({
    source: compiled.consumerText,
    nativeIntents: Boolean(intents),
    intentSource: compiled.routingText,
    definitions,
    resolveGivens: claimMemory.resolveGivens,
    lowerers: {
      'prior-source': passageDialogue.ground,
      workspace: dialogue.ground,
      'session-claims': claims,
      arithmetic: math,
      continuation: (sop, evidence) => continuation.ground(sop, evidence),
      'typed-world': (sop, evidence, {intent}) => worldFacts && evidence?.wholeQuestion
        ? tools.groundWorldFact(sop, {store: worldFacts, intent}) : null,
      definition: (sop, evidence, {intent}) => tools.groundDefinition(sop, {...evidence, intent}),
      'legacy-factual': tools.groundLegacyFactualQuery
    }
  });
  function openSchemaVocabulary() {
    const open = resources.loadSchemaVocabulary ?? (async () => {
      const module = await import(asset('agent/schema-vocabulary.mjs').href);
      return module.openBrowserSchemaVocabulary({
        database: await bytes('agent/schema-vocabulary.sqlite.gz'),
        wasmUrl: asset('agent/sql-wasm-browser.wasm').href
      });
    });
    return resources.schemaVocabulary ??= open().catch(error => {
      resources.schemaVocabulary = undefined;
      throw error;
    });
  }
  const catalogPolicy=tools.createCatalogFactReader && !reading && !proofWorkspace && !selectedSource &&
    await (resources.loadCatalogReadPolicy?.() ?? compiled.catalogReadText);
  function openCatalogFactSource(name) {
      const handles=resources.catalogFactHandles ??= new Map();
      if (!handles.has(name)) {
        const open=resources.openCatalogFacts ?? (async source => {
          const module=await import(asset('agent/catalog-facts.mjs').href);
          const spec=module.catalogFactSources[source];
          if (!spec) return undefined;
          return module.openBrowserCatalogFacts({
            database:await bytes('agent/catalog-facts/'+source+'.sqlite.gz'),
            wasmUrl:asset('agent/sql-wasm-browser.wasm').href
          },{source,revision:spec.revision});
        });
        handles.set(name,open(name).catch(() => {
          handles.delete(name);
          return undefined;
        }));
      }
      return handles.get(name);
  }
  const catalogFacts=catalogPolicy ? tools.createCatalogFactReader({
    source:catalogPolicy,referenceGrammar:catalogEvidence?.referenceGrammar,open:openCatalogFactSource
  }) : undefined;
  function passageSearch() {
    const loadShard=path=>fetch(asset('agent/passage-search/' + path));
    if(!loadPassageTitleShard)return resources.passageSearch ??= tools.createPassageSearch({loadShard});
    let searches=titleSearchByResources.get(resources);
    if(!searches) {
      searches=new WeakMap();
      titleSearchByResources.set(resources,searches);
    }
    if(!searches.has(loadPassageTitleShard))
      searches.set(loadPassageTitleShard,tools.createPassageSearch({loadShard,loadTitleShard:loadPassageTitleShard}));
    return searches.get(loadPassageTitleShard);
  }
  const agentContext = {
    catalogFacts,
    graphStore:graphKnowledge?.store,
    ...compositionalProvider?.context,
    ...(rdfProperty&&{openRdfSource:rdfProperty.open}),
    ...(typedComparison&&{openMeasurementCatalog:openCatalogFactSource}),
    ...selectedSource?.context,
    schemaVocabulary: {
      async read(input) {
        let vocabulary;
        try { vocabulary = await openSchemaVocabulary(); }
        catch { return {status:'invalid',complete:false,reason:'source-unavailable'}; }
        return vocabulary.read(input);
      }
    },
    knowledgeStore: store,
    factualStore,
    worldFacts,
    worldCatalog,
    proofWorkspace,
    passageDialogue,
    rememberedArticle,
    ...((corroboration||supporting) && {
      semanticEvidenceContext: async (source,{signal}={})=>{
        if (queuedSource) return {assertions:sourcePreparation?.get(source),turn:corroborationTurn,priorReceipts:[...priorReceipts]};
        sentenceReadings ??= readSentenceGoals(source,signal).catch(error=>{
          sentenceReadings=undefined;
          throw error;
        });
        const assertions=await sentenceReadings;
        return {assertions,turn:corroborationTurn,priorReceipts:[...priorReceipts]};
      },
      semanticEvidenceReader: ()=>agentContext.passageQA()
    }),
    ...(propositionEvidence&&{
      preparePropositionSource:(source,{signal}={})=>readSentenceGoals(source,signal,{includeSyntax:true,limit:24})
    }),
    historySelection,
    readingSource,
    passageSearch,
    async passageQA() {
      if (!resources.passageQA) {
        reportStatus('Opening the passage reader…');
        const {openPassageQA} = await import(asset('agent/passage-qa.mjs').href);
        resources.passageQA = await openPassageQA({
          assets: await bytes('agent/passage-qa-assets.zip')
        });
      }
      reportStatus('Reading passages…');
      return resources.passageQA;
    },
    claimMemory,
    lexicon: async () =>
      (resources.lexicon ??= await bytes('agent/lexicon.zip').then(
        tools.loadLexiconZip
      ))
  };
  function referenceResult(response) {
    const context={catalog:session.registered.catalog};
    const sourced=(compositional?compositional.present(response,context):null)??typedComparison?.present(response,context)??propositionEvidence?.present(response,context)??graphKnowledge?.readResult?.(response,context)??rdfProperty?.present(response,context)??tools.readRelatedSemanticProperty?.(response,context);
    if(sourced)return sourced;
    const observation = tools.readReferenceIntentResult(response);
    return {
      observation,
      dialogueObservation: tools.referenceObservationForDialogue(observation),
      stopped: tools.readReferenceIntentStop(response)
    };
  }
  function referencePlan(sop,{text,syntax,allowPassage=false}) {
    if (!intents) return null;
    const requestText = catalogFacts?.lower(sop,{text,syntax,native:nativeCatalog}) ?? tools.lowerReferenceIntent(sop,{
      text, syntax: Array.isArray(syntax) ? syntax.join('\n') : syntax,
      wholeQuestion:true, allowPassage
    });
    if (!requestText) return null;
    return {status:'grounded', reference:true, requestText,
      intent:runtime.parseSop(requestText).wires[0].concept, evidence:{originalSemanticGoal:sop}};
  }
  const session = runtime.createThinkingSession({
    sessionId: 'workbench',
    presentEvidence: true,
    definitions: instrumentTools(definitions,currentExecution,{hideDetail:Boolean(selectedSource)}),
    compiled: intents?.compiled ?? compiled,
    intuitionModel,
    intuitionRanker,
    historySource: () =>
      historySource()
        .slice(-1000)
        .map((row) => {
          if (!row.original || runtime.checkSemanticGoal(row.original).ok)
            return row;
          // Keep the human turn visible when an imported research annotation is invalid.
          const {original, ...visible} = row;
          return visible;
        }),
    ...workspace,
    context: agentContext,
    runOptions: {knowledgeStore: store}
  });
  if (interpretationMode==='strict')
    session.dialogue.remember({contextText:'@mode semantic-goal.preference concept="interpretation" property="mode" theme="strict"\n'});
  const workspaceReadPolicy = intents && !reading && !proofWorkspace &&
    typeof tools.createWorkspaceReadProjector === 'function'
    ? await (resources.loadWorkspaceReadPolicy?.() ?? compiled.workspaceReadText) : undefined;
  const workspaceRead = workspaceReadPolicy
    ? tools.createWorkspaceReadProjector({source:workspaceReadPolicy,
      routingText:compiled.routingText,definitions})
    : undefined;
  const project=createSemanticProjector({
    runtime, tools, exact, claims, intents, definitions, reading, proofWorkspace, selectedPlan, worldFacts,
    workspaceRead, interpretationMode, selectedSource
  });
  const continuation = tools.createContinuationGrounder({
    catalog: session.registered.catalog,
    ground: exact
  });
  const selectedProviders=selectedSource && new Map(selectedSource.intents.map(intent=>[intent,
    new Set(session.registered.catalog.tools.filter(tool=>tool.kind==='read'&&(runtime.providesIntent?.(session.registered.catalog,tool.name,intent) ??
      tool.provides.some(pattern=>pattern.concept==='intent-result'&&pattern.intent===intent))).map(tool=>tool.name))]));
  prepareSelectedSource();
  return {
    ground,
    describeWorkspaceView:tools.describeWorkspaceView,
    releaseSourcePreparation,
    corroboratesPassages:Boolean(corroboration),
    supportsPassageExcerpts:Boolean(supporting),
    ...(selectedSource && {
      presentSelectedSource:(plan,response)=>selectedProviders.has(plan.intent)
        ? selectedSource.present(plan,response,{providers:selectedProviders.get(plan.intent)}) : null,
      clarifySelectedSource(reading,{text,originalText}){
        if (text!==originalText||reading.error||reading.unread?.length||reading.goals.length!==1) return null;
        return selectedSource.clarify?.(reading.goals[0].sop,{text,syntax:reading.syntax});
      }
    }),
    async projectSemantic(reading,evidence) {
      const comparison=typedComparison&&intents&&!reading.error&&!reading.unread?.length&&reading.goals.length===1&&
        evidence.text===evidence.originalText&&typedComparison.project(reading.goals[0].sop);
      if(comparison)return {status:'grounded',plans:[comparison]};
      const catalog=reading.goals.length===1 && !reading.error && !reading.unread?.length &&
        evidence.text===evidence.originalText && catalogFacts?.lower(reading.goals[0].sop,{text:evidence.text,syntax:reading.syntax,native:nativeCatalog});
      if (catalog && intents) return {status:'grounded',plans:[{status:'grounded',reference:true,
        requestText:catalog,intent:runtime.parseSop(catalog).wires[0].concept,evidence:{originalSemanticGoal:reading.goals[0].sop}}]};
      const attested=attestedCatalog&&reading.goals.length===1&&!reading.error&&!reading.unread?.length&&
        evidence.text===evidence.originalText&&catalogFacts?.lowerAttested?.(reading.goals[0].sop,
          {text:evidence.text,syntax:reading.syntax,turn:evidence.turn});
      if(attested)return {status:'grounded',plans:[{status:'grounded',reference:true,
        intent:runtime.parseSop(attested.requestText).wires[0].concept,...attested}]};
      const focused=nativeCatalog&&interpretationMode==='tolerant'&&rememberCatalogEvidence&&
        reading.goals.length===1&&!reading.error&&!reading.unread?.length&&evidence.text===evidence.originalText&&
        catalogFacts?.lowerFocused?.(reading.goals[0].sop,{text:evidence.text,syntax:reading.syntax,turn:evidence.turn});
      if(focused)return {status:'grounded',plans:[{status:'grounded',reference:true,
        intent:runtime.parseSop(focused.requestText).wires[0].concept,...focused}]};
      const bound=!nativeCatalog&&reading.goals.length===1&&!reading.error&&!reading.unread?.length&&evidence.text===evidence.originalText
        && catalogFacts?.context?.lower(reading.goals[0].sop,{text:evidence.text,syntax:reading.syntax});
      if(bound&&intents)return {status:'grounded',plans:[bound]};
      const publicProperty=intents&&reading.goals.length===1&&!reading.error&&!reading.unread?.length&&
        evidence.text===evidence.originalText&&(
          (compositional?compositional.project(reading.goals[0].sop,{catalog:session.registered.catalog}):null)??
          graphKnowledge?.projectRelational?.(reading.goals[0].sop)??
          ((hasPublicPropertyProvider||interpretationMode==='tolerant')&&tools.projectNamedProperty?.(reading.goals[0].sop,
            {text:evidence.text,syntax:reading.syntax,relatedOnly:!hasPublicPropertyProvider})));
      if(publicProperty&&session.registered.catalog.intents.has(publicProperty.intent))
        return {status:'grounded',plans:[publicProperty]};
      const base=await project(reading,evidence);
      if (base.status==='grounded' || reading.error || reading.unread?.length || reading.goals.length!==1)
        return base;
      const plan=evidence.text===evidence.originalText && rememberedArticle?.ground(reading.goals[0].sop,{text:evidence.text,syntax:reading.syntax});
      return plan ? {status:'grounded',plans:[plan]} : base;
    },
    recordOriginalSourceMentions(original) {
      if(!attestedCatalog||!catalogFacts)return;
      const facts=tools.collectSourceMentions({...original,scope:tools.mentionScope});
      if(facts.length)session.dialogue.remember({domainContextText:tools.sourceMentionFacts(facts)});
    },
    beginArticleTurn(order) {
      rememberedArticle?.beginTurn(order);
      if(!nativeCatalog)catalogFacts?.context?.beginTurn(order);
    },
    referencePlan,
    groundPropositionEvidence:input=>propositionEvidence?.project(input),
    assistedReferenceRequest(sop, evidence) {
      if (!intents || reading || proofWorkspace || selectedSource) return null;
      if (Array.isArray(sop)) {
        const linked = tools.lowerRelationalIntent?.(sop, {...evidence, wholeQuestion:true});
        return linked && {status:'grounded', reference:true, intent:'answer.composed-property', ...linked};
      }
      const hasVocabulary=typeof tools.schemaVocabularyIntent==='string'&&
        typeof intents.compiled.routingText==='string'&&runtime.parseSop(intents.compiled.routingText).wires.some(wire=>
          wire.type==='routing.intent'&&wire.name===tools.schemaVocabularyIntent);
      return (hasVocabulary&&tools.groundSchemaVocabulary?.(sop,evidence))||
        intents.lowerReferenceRequest?.(sop, {...evidence, wholeQuestion:true, allowSyntax:true});
    },
    referenceResult,
    corroboratePassage(reading) {
      return corroboration && !session.dialogue.pendingQuestion
        ? corroboration.groundWhEvidenceIntent(reading, readingSource.current()?.id) : null;
    },
    supportingExcerpt(reading) {
      return supporting && !session.dialogue.pendingQuestion
        ? supporting.groundSupportingExcerpt(reading,readingSource.current()?.id) : null;
    },
    supportingExcerptCitation(response) {
      if (!supporting) return null;
      const observed=tools.readReferenceIntentResult(response);
      const value=observed?.value;
      const citation=value?.citations?.[0];
      if (observed?.tool!==supporting.supportingExcerptTool || observed.epistemic!=='candidate' ||
          value?.disposition!=='supporting-excerpt' || !citation || citation.id!==reading.id ||
          citation.text!==reading.text || reading.text.slice(citation.start,citation.end)!==citation.quote) return null;
      return {citation,summary:observed.summary};
    },
    candidateSpan(response) {
      const observed=corroboration && tools.readReferenceIntentResult(response);
      const span=observed?.value?.proposal;
      if (observed?.tool!==corroboration?.validateEvidenceSpanTool || observed?.epistemic!=='candidate' ||
          !span || span.id!==reading.id || reading.text.slice(span.start,span.end)!==span.text) return null;
      return {...reading,start:span.start,end:span.end,quote:span.text,epistemic:'candidate'};
    },
    recoverFragment: math.recover,
    groundRelational(sop, text) {
      const plan = tools.groundRelationalProof(sop, {text});
      if (plan.status !== 'grounded') return null;
      return tools.createRelationalCursor(plan, {
        async resolveTargets(entity, targets, options) {
          const found = await worldCatalog.find(entity, {limit: 64, ...options});
          return {...found, candidates: (found.candidates ?? []).filter(row => targets.includes(row.type))};
        }
      });
    },
    groundProof(sop, evidence) {
      return tools.groundProofQuery(sop, {
        ...evidence,
        workspace: proofWorkspace
      });
    },
    canAttemptNativeRead(plan) {
      if (!intents || !runtime.checkSemanticGoal(plan.requestText).ok) return false;
      const catalog=session.registered.catalog;
      const {wires}=runtime.parseSop(plan.requestText);
      const wanted=new Set();
      for(const wire of wires){
        if(wire.type==='semantic-goal.task'){
          const intent=catalog.intents.get(wire.concept);
          if(!intent)return false;
          for(const condition of intent.wants)wanted.add(condition.concept);
        }else if(wire.type==='semantic-goal.query'){
          if(!catalog.facts.has(wire.concept))return false;
          wanted.add(wire.concept);
        }
      }
      // A conservative transitive check includes every declared producer by fact
      // kind, even those the planner will later reject for their bindings.
      for(const concept of wanted){
        for(const tool of catalog.tools.filter(row=>row.provides.some(effect=>effect.concept===concept))){
          if(!['read','pure'].includes(tool.kind))return false;
          for(const need of tool.needs)wanted.add(need.concept);
        }
        for(const rule of catalog.rules.filter(row=>row.head.concept===concept))
          for(const need of rule.needs)wanted.add(need.concept);
      }
      return wanted.size>0;
    },
    checkedReadObservations(response) {
      const run=response.result;
      const events=runtime.parseSop(run?.traceText??'').wires.filter(row=>row.kind==='observed');
      return (run?.observations??[]).filter(receipt=>events.some(row=>
        row.operation===receipt.operation&&row.tool===receipt.tool));
    },
    acceptedReadOnly(response) {
      const catalog=session.registered.catalog;
      return response?.result?.calls?.every(call=>catalog.tools.some(tool=>
        tool.name===call.tool&&['read','pure'].includes(tool.kind)))===true;
    },
    isReadOnly(plan) {
      return (
        Boolean(plan.reference && intents) ||
        ['read', 'pure'].includes(definitions.find((tool) => tool.name === plan.tool)?.kind)
      );
    },
    async groundReference(sop, evidence) {
      if (intents) return referencePlan(sop,{...evidence,allowPassage:true}) ?? {status:'unmatched'};
      const catalog = await tools.groundWorldCatalogFact(sop, {
        text: evidence.text,
        syntax: evidence.syntax,
        store: worldCatalog
      });
      if (catalog.status !== 'unmatched') return catalog;
      return tools.groundPassageQuestion(sop, evidence);
    },
    groundPassage(sop, evidence) {
      return selectedPlan(tools.groundPassageQuestion(sop, {
        ...evidence,
        ...(reading && {sourceId: reading.id})
      }));
    },
    previousSource: (sop,evidence) => selectedPlan(passageDialogue.ground(sop,evidence)),
    isPassageVerification: tool => tool === 'knowledge.verify-passage-answer' || Boolean(selectedVerifier && tool === selectedVerifier),
    recoverReading(input) {
      return selectedPlan(tools.recoverSuppliedPassageQuestion({
        ...input,
        sourceId: reading?.id
      }));
    },
    beginTurn(turn) {
      prepareSelectedSource();
      corroborationTurn=turn;
      continuation.beginTurn();
      historySelection.beginTurn(turn);
      catalogFacts?.beginTurn?.(turn);
      if(attestedCatalog&&catalogFacts)session.dialogue.remember({
        domainContextText:tools.sourceMentionFacts([tools.sourceAttestationWindow(turn)])
      });
    },
    retainPending: continuation.retainPending,
    takePending: continuation.takePending,
    clearContinuation: () => continuation.observe(),
    describePlan(plan) {
      const definition = definitions.find((tool) => tool.name === plan.tool);
      const {wires} = runtime.parseSop(plan.requestText);
      const values = wires.flatMap((wire) => {
        if (!['value-field', 'value-item'].includes(wire.concept)) return [];
        const term = wire.theme;
        if (!['string', 'number', 'boolean'].includes(typeof term)) return [];
        if (typeof term === 'string' && term.startsWith('@')) {
          const checked = runtime.checkSemanticGoal(term);
          if (checked.ok)
            return checked.wires.flatMap((w) =>
              w.slots
                .filter(
                  (s) =>
                    ['concept', 'property', 'possessor', 'theme'].includes(
                      s.key
                    ) && typeof s.value === 'string'
                )
                .map((s) => s.value)
            );
        }
        return [String(term)];
      });
      return (
        (definition?.description ?? plan.intent ?? plan.tool).replace(/[.]$/u, '') +
        (values.length ? ' (' + values.join(', ') + ')' : '')
      );
    },
    observe(event) {
      rememberedArticle?.observe(event);
      if(!nativeCatalog)catalogFacts?.context?.observe(event);
      const observed=event?.response?.observation;
      if ((corroboration||supporting) && event.selectionEligible && event.response.status==='solved' &&
          selectedVerifier===observed?.tool && observed.complete && observed.epistemic==='observed') {
        const citations=observed.value?.citations;
        const citation=citations?.length===1 && citations[0];
        if (citation && citation.id===reading.id && citation.text===reading.text &&
            Number.isInteger(citation.start) && Number.isInteger(citation.end) && citation.start>=0 &&
            citation.start<citation.end && citation.end<=reading.text.length &&
            reading.text.slice(citation.start,citation.end)===observed.value.answer) {
          priorReceipts.push({id:citation.id,start:citation.start,end:citation.end,turn:event.turn,
            text:observed.value.answer,verified:true});
          if (priorReceipts.length>4) priorReceipts.shift();
        }
      }
      passageDialogue.observe(event);
      dialogue.observe(event);
      continuation.observe(event);
    },
    session,
    store,
    checkGoal: runtime.checkSemanticGoal,
    clarifyReading: tools.clarifySemanticReading,
    questionText: (q) =>
      tools.renderInputClarification(q, {catalog: session.registered.catalog}),
    answerInput: (s, q) =>
      tools.interpretInputAnswer(s, q, {catalog: session.registered.catalog})
  };
}
