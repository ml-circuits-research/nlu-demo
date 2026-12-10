// Each workbench session owns its models, dialogue state and SQLite database.
const asset = path => new URL('./build/' + path, import.meta.url);
async function bytes(path) {
  const response = await fetch(asset(path));
  if (!response.ok) throw Error('Could not load ' + path + ' (' + response.status + ').');
  return new Uint8Array(await response.arrayBuffer());
}
let spellChecker, language, agent;
async function correct(text) {
  if (!spellChecker) {
    const {createSpellChecker} = await import('./build/spell/symbolic-spell.mjs');
    spellChecker = await createSpellChecker({assets: asset('spell/spell-assets.zip'), strategy: 'hybrid'});
  }
  return (await spellChecker.check(text)).cleanText;
}
async function startLanguage(name) {
  const nlu = await import('./build/nlu/soplang-nlu.mjs');
  const reader = await nlu.createReader({strategy:nlu[name]});
  const syntax = [];
  const observingReader = {async propose(text) {
    const reading = await reader.propose(text);
    if (reading.candidates[0]) syntax.push(reading.candidates[0].sop);
    return reading;
  }};
  const session = await nlu.createGoalSession({strategy:nlu.goalRules, reader:observingReader});
  return {session, syntax};
}
async function startAgent() {
  const [runtime,tools,knowledge] = await Promise.all([
    import('./build/agent/runtime.mjs'),import('./build/agent/tools.mjs'),import('./build/agent/knowledge.mjs')
  ]);
  const [compiled,pkg] = await Promise.all([
    bytes('agent/default-tools.zip').then(tools.loadToolZip),
    bytes('agent/default-knowledge.zip').then(knowledge.loadKnowledgeZip)
  ]);
  const store = await knowledge.openBrowserSqliteFactStore({catalog:pkg.catalog,wasmUrl:asset('agent/sql-wasm-browser.wasm')});
  await knowledge.importKnowledgeZip(pkg,{store});
  const ground = tools.createSkillGrounder({catalogText:compiled.skillsText});
  const session = runtime.createThinkingSession({
    sessionId:'workbench',definitions:tools.defaultTools,compiled,runOptions:{knowledgeStore:store},
    facts:[
      {id:'f1',concept:'project',identity:'name',value:{name:'Circuit Chat'},source:'sample workspace'},
      {id:'f2',concept:'language',identity:'input',value:{language:'English'},source:'sample workspace'}
    ],
    questions:[{id:'q1',text:'Which example should we explore next?',datatype:'string',options:['history','facts']}]
  });
  return {ground,session};
}
function describe(response) {
  const observation=response.observation?.value;
  if (!observation?.rows?.length) return response.cnlText || response.status;
  const rows=observation.rows.map(row=>row.text || (row.identity && row.value ? row.identity + ' · ' + JSON.stringify(row.value) : JSON.stringify(row)));
  return [response.cnlText,...rows].join('\n');
}
self.onmessage = async ({data:{id,text,reader,spell}}) => {
  const send = data => self.postMessage({id,...data});
  const stage = (stage,summary,detail) => send({stage,summary,detail});
  try {
    send({status:spell?'Loading spell checker and checking input…':'Reading input…'});
    const clean = spell ? await correct(text) : text;
    stage(0, spell ? clean === text ? 'Spelling preserved' : 'Correction applied' : 'Spell check off', clean);
    send({status:'Loading ' + reader + ' and reading the request…'});
    language ??= await startLanguage(reader);
    language.syntax.length = 0;
    const {goals,error} = await language.session.send(clean);
    stage(1, reader + ' · ' + language.syntax.length + ' syntax circuit(s)', language.syntax.join('\n\n'));
    if (error) throw Error(error);
    stage(2, goals.map(g=>g.kind).join(', ') || 'No goal returned', goals.map(g=>g.sop).join('\n\n'));
    if (!goals.length) throw Error('The reader could not establish a semantic goal for this request.');
    send({status:'Loading tool knowledge and planning…'});
    agent ??= await startAgent();
    const plans=goals.map(goal=>agent.ground(goal.sop));
    const missing=plans.find(p=>p.status!=='grounded');
    if (missing) {
      stage(3, 'Grounding · '+missing.status, JSON.stringify(missing,null,2));
      send({answer:missing.message || 'I read the request, but could not match all of its roles to an available skill. Inspect the semantic goal or try a workspace request.'});
      return;
    }
    const results=[],answers=[];
    for (const plan of plans) {
      const response = await agent.session.submit({requestText:plan.requestText});
      results.push({skill:plan.skill, tool:plan.tool, request:plan.requestText, status:response.status,
        calls:response.result?.calls, observation:response.observation, reply:response.responseText});
      answers.push(describe(response));
      if (response.status!=='solved') break;
    }
    stage(3,results.map(r=>r.tool+' · '+r.status).join(', '),JSON.stringify(results,null,2));
    send({answer:answers.join('\n\n')});
  } catch(error) {
    send({answer:error.message || String(error), failed:true});
  }
};
