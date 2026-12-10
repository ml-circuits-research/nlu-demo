import {instrumentTools} from './activity.mjs';
// Compose the installed tool and knowledge packs inside a single local session.
import {createSemanticProjector} from './semantic-projector.mjs';
import {asset} from './build-paths.mjs';
export {asset};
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
  articleSkill
) {
  if (!['tolerant','strict'].includes(interpretationMode)) throw Error('Unknown interpretation mode.');
  const [runtime, tools, knowledge] = await (resources.agentModules ?? Promise.all([
    import(asset('agent/runtime.mjs').href),
    import(asset('agent/tools.mjs').href),
    import(asset('agent/knowledge.mjs').href)
  ]));
  resources.knowledge ??= await Promise.all([
    bytes('agent/conversation-tools.zip').then(tools.loadToolZip),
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
  const worldFacts =
    reading || proofWorkspace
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
  const article = interpretationMode==='tolerant' && symbolicReference && !reading && !proofWorkspace
    ? await articleSkill : undefined;
  const rememberedArticle=article?.createRememberedArticle();
  const intents = article ? tools.prepareReferenceIntents(
    [...tools.conversationToolDefinitions,...article.rememberedArticleTools],
    compiled.routingText+'\n'+article.routingText,compiled
  ) : symbolicReference && resources.referenceIntents;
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
  const agentContext = {
    knowledgeStore: store,
    factualStore,
    worldFacts,
    worldCatalog,
    proofWorkspace,
    passageDialogue,
    rememberedArticle,
    historySelection,
    readingSource,
    passageSearch: () =>
      (resources.passageSearch ??= tools.createPassageSearch({
        loadShard: (path) => fetch(asset('agent/passage-search/' + path))
      })),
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
    const observation = tools.readReferenceIntentResult(response);
    return {
      observation,
      dialogueObservation: tools.referenceObservationForDialogue(observation),
      stopped: tools.readReferenceIntentStop(response)
    };
  }
  function referencePlan(sop,{text,syntax,allowPassage=false}) {
    if (!intents) return null;
    const requestText = tools.lowerReferenceIntent(sop,{
      text, syntax: Array.isArray(syntax) ? syntax.join('\n') : syntax,
      wholeQuestion:true, allowPassage
    });
    if (!requestText) return null;
    return {status:'grounded', reference:true, requestText,
      intent:runtime.parseSop(requestText).wires[0].concept, evidence:{originalSemanticGoal:sop}};
  }
  const session = runtime.createThinkingSession({
    sessionId: 'workbench',
    definitions: instrumentTools(definitions, currentExecution),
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
  const project=createSemanticProjector({
    runtime, tools, exact, claims, intents, definitions, reading, proofWorkspace, selectedPlan, worldFacts
  });
  const continuation = tools.createContinuationGrounder({
    catalog: session.registered.catalog,
    ground: exact
  });
  return {
    ground,
    async projectSemantic(reading,evidence) {
      const base=await project(reading,evidence);
      if (base.status==='grounded' || reading.error || reading.unread?.length || reading.goals.length!==1)
        return base;
      const plan=evidence.text===evidence.originalText && rememberedArticle?.ground(reading.goals[0].sop,{text:evidence.text,syntax:reading.syntax});
      return plan ? {status:'grounded',plans:[plan]} : base;
    },
    beginArticleTurn: order=>rememberedArticle?.beginTurn(order),
    referencePlan,
    assistedReferenceRequest(sop, evidence) {
      if (!intents || reading || proofWorkspace) return null;
      if (Array.isArray(sop)) {
        const linked = tools.lowerRelationalIntent?.(sop, {...evidence, wholeQuestion:true});
        return linked && {status:'grounded', reference:true, intent:'answer.composed-property', ...linked};
      }
      return intents.lowerReferenceRequest?.(sop, {...evidence, wholeQuestion:true, allowSyntax:true});
    },
    referenceResult,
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
      continuation.beginTurn();
      historySelection.beginTurn(turn);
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
