// Compose the installed tool and knowledge packs inside a single local session.
export const asset = (path) => new URL('./build/' + path, import.meta.url);
async function bytes(path) {
  const response = await fetch(asset(path));
  if (!response.ok)
    throw Error('Could not load ' + path + ' (' + response.status + ').');
  return new Uint8Array(await response.arrayBuffer());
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
export async function startAgent(resources, workspace, historySource) {
  const [runtime, tools, knowledge] = await Promise.all([
    import('./build/agent/runtime.mjs'),
    import('./build/agent/tools.mjs'),
    import('./build/agent/knowledge.mjs')
  ]);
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
  const definitions = tools.conversationToolDefinitions;
  const claimMemory = tools.createClaimMemory();
  const claims = tools.createClaimGrounder({memory: claimMemory});
  const exact = tools.createSkillGrounder({
    catalogText: compiled.skillsText,
    definitions
  });
  const dialogue = tools.createDialogueGrounder({ground: exact});
  const math = tools.createArithmeticGrounder({
    grammarText: compiled.arithmeticText
  });
  const match = (sop, evidence) => {
    const common = dialogue.ground(sop, evidence);
    if (common.status !== 'unmatched') return common;
    const claim = claims(sop, evidence);
    if (claim.status !== 'unmatched') return claim;
    const arithmetic = math(sop, evidence);
    if (arithmetic.status !== 'unmatched') return arithmetic;
    const repeated = continuation.ground(sop, evidence);
    if (repeated.status === 'grounded') return repeated;
    const definition = tools.groundDefinition(sop, evidence);
    if (definition.status === 'grounded') return definition;
    if (tools.readFactualQuery(sop)) {
      const tool = 'knowledge.lookup-fact';
      return {
        status: 'grounded',
        tool,
        skill: 'entity-attribute',
        requestText: tools.cognitiveRequest(tool, {sop})
      };
    }
    return common;
  };
  const ground = (sop, evidence) => {
    const direct = match(sop, evidence);
    if (direct.status !== 'unmatched') return direct;
    const proven = claimMemory.resolveGivens(sop);
    if (!proven) return direct;
    const plan = match(proven.request, evidence);
    if (!['grounded', 'needs_input'].includes(plan.status)) return direct;
    const definition = definitions.find((d) => d.name === plan.tool);
    if (definition?.kind === 'write' && definition.family !== 'session-claims')
      return direct;
    return {
      ...plan,
      evidence: {...plan.evidence, satisfiedGivens: proven.used, original: sop}
    };
  };
  const session = runtime.createThinkingSession({
    sessionId: 'workbench',
    definitions,
    compiled,
    intuitionModel,
    historySource,
    ...workspace,
    context: {
      knowledgeStore: store,
      factualStore,
      claimMemory,
      lexicon: async () =>
        (resources.lexicon ??= await bytes('agent/lexicon.zip').then(
          tools.loadLexiconZip
        ))
    },
    runOptions: {knowledgeStore: store}
  });
  const continuation = tools.createContinuationGrounder({
    catalog: session.registered.catalog,
    ground: exact
  });
  return {
    ground,
    clearContinuation: () => continuation.observe(),
    observe(event) {
      dialogue.observe(event);
      continuation.observe(event);
    },
    session,
    store,
    checkGoal: runtime.checkSemanticGoal,
    questionText: (q) =>
      tools.renderInputClarification(q, {catalog: session.registered.catalog}),
    answerInput: (s, q) =>
      tools.interpretInputAnswer(s, q, {catalog: session.registered.catalog})
  };
}
