import {createLanguage} from './language.mjs';

// Each workbench session owns its models, dialogue state and SQLite database.
const asset = path => new URL('./build/' + path, import.meta.url);
async function bytes(path) {
  const response = await fetch(asset(path));
  if (!response.ok) throw Error('Could not load ' + path + ' (' + response.status + ').');
  return new Uint8Array(await response.arrayBuffer());
}
// Share immutable build resources and one sequential inference engine across
// isolated evaluations. Semantic and dialogue memory belong to each session.
export function createPipeline({resources = {readers:new Map()}} = {}) {
let language, agent, choices=[];
async function correct(text) {
  if (!resources.spellChecker) {
    const {createSpellChecker} = await import('./build/spell/symbolic-spell.mjs');
    resources.spellChecker = await createSpellChecker({assets: asset('spell/spell-assets.zip'), strategy: 'hybrid'});
  }
  return (await resources.spellChecker.check(text)).cleanText;
}
async function startAgent() {
  const [runtime,tools,knowledge] = await Promise.all([
    import('./build/agent/runtime.mjs'),import('./build/agent/tools.mjs'),import('./build/agent/knowledge.mjs')
  ]);
  resources.knowledge ??= await Promise.all([
    bytes('agent/conversation-tools.zip').then(tools.loadToolZip),
    bytes('agent/conversation-knowledge.zip').then(knowledge.loadKnowledgeZip)
  ]);
  const [compiled,pkg] = resources.knowledge;
  const store = await knowledge.openBrowserSqliteFactStore({catalog:pkg.catalog,wasmBinary:await bytes('agent/sql-wasm-browser.wasm')});
  await knowledge.importKnowledgeZip(pkg,{store});
  const definitions=[...tools.defaultTools,...tools.knowledgeTools];
  const strict=tools.createSkillGrounder({catalogText:compiled.skillsText,definitions});
  const math=tools.createArithmeticGrounder({grammarText:compiled.arithmeticText});
  const ground=(sop,evidence)=>{
    const candidate=strict(sop);
    return candidate.status==='unmatched'?math(sop,evidence):candidate;
  };
  resources.intuitionModel ??= runtime.loadModel(new TextDecoder().decode(await bytes('agent/intuition-relevance-v2.sop')));
  const session = runtime.createThinkingSession({
    sessionId:'workbench',definitions,compiled,intuitionModel:resources.intuitionModel,context:{knowledgeStore:store},runOptions:{knowledgeStore:store},
    facts:[
      {id:'f1',concept:'project',identity:'name',value:{name:'Circuit Chat'},source:'sample workspace'},
      {id:'f2',concept:'language',identity:'input',value:{language:'English'},source:'sample workspace'}
    ],
    questions:[{id:'q1',text:'Which example should we explore next?',datatype:'string',options:['history','facts']}]
  });
  return {ground,session,store};
}
function describe(response) {
  const observation=response.observation?.value;
  if (!observation?.rows?.length) return response.cnlText || response.status;
  const rows=observation.rows.map(row=>row.text || (row.identity && row.value ? row.identity + ' · ' + JSON.stringify(row.value) : JSON.stringify(row)));
  return [response.cnlText,...rows].join('\n');
}
async function handleTurn({id,text,reader,spell}, emit) {
  const send = data => emit({id,...data});
  const stage = (stage,summary,detail) => send({stage,summary,detail});
  async function execute(plans){
    const results=[],answers=[];
    for(const plan of plans){
      const response=await agent.session.submit({requestText:plan.requestText});
      results.push({skill:plan.skill,tool:plan.tool,request:plan.requestText,status:response.status,
        evidence:plan.evidence,calls:response.result?.calls,observation:response.observation,reply:response.responseText});
      answers.push(describe(response));
      if(response.status!=='solved')break;
    }
    stage(3,results.map(r=>r.tool+' · '+r.status).join(', '),JSON.stringify(results,null,2));
    send({answer:answers.join('\n\n')});
  }
  try {
    if(choices.length){
      const index=/^(?:choose\s+)?([1-9]\d*)[.]?$/iu.exec(text.trim());
      const pick=choices[index?Number(index[1])-1:/^yes[.!]?$/iu.test(text.trim())&&choices.length===1?0:-1];
      if(pick){
        for(const other of choices)if(other!==pick)await other.close();
        choices=[];await pick.select();
        stage(1,'Confirmed reading',pick.syntax.join('\n'));
        stage(2,'Confirmed semantic goal',pick.goals.map(g=>g.sop).join('\n'));
        await execute(pick.plans);return;
      }
      for(const option of choices)await option.close();
      choices=[];
      if(/^(?:no|cancel|stop)[.!]?$/iu.test(text.trim())){send({answer:'Interpretation cancelled.'});return}
    }
    const pending=agent?.session.dialogue.pendingQuestion;
    const resume=agent?.session.activeJob && /^Continue[.]?$/iu.test(text.trim());
    if(pending || resume || agent?.session.dialogue.suspendedExecution && /^Resume[.]?$/iu.test(text.trim())){
      stage(0,'Dialogue control',text);
      stage(2,pending?'Clarification reply':'Continue retained work',pending?.cnl || text);
      const response=await agent.session.submitText(text);
      stage(3,response.status,JSON.stringify({status:response.status,calls:response.result?.calls,observation:response.observation,reply:response.responseText},null,2));
      send({answer:describe(response)});
      return;
    }
    send({status:spell?'Loading spell checker and checking input…':'Reading input…'});
    const clean = spell ? await correct(text) : text;
    stage(0, spell ? clean === text ? 'Spelling preserved' : 'Correction applied' : 'Spell check off', clean);
    send({status:'Loading ' + reader + ' and reading the request…'});
    language ??= await createLanguage(reader,resources);
    const {goals,error,syntax} = await language.read(clean);
    stage(1, reader + ' · ' + syntax.length + ' syntax circuit(s)', syntax.join('\n\n'));
    if (error) throw Error(error);
    stage(2, goals.map(g=>g.kind).join(', ') || 'No goal returned', goals.map(g=>g.sop).join('\n\n'));
    if (!goals.length) throw Error('The reader could not establish a semantic goal for this request.');
    send({status:'Loading tool knowledge and planning…'});
    agent ??= await startAgent();
    const plans=goals.map(goal=>agent.ground(goal.sop,{text:clean,syntax}));
    const missing=plans.find(p=>!['grounded','needs_input'].includes(p.status));
    if (missing) {
      for(const alt of await language.alternatives()){
        const plans=alt.goals.map(goal=>agent.ground(goal.sop,{text:clean,syntax:alt.syntax}));
        if(!alt.error && plans.length && plans.every(p=>p.status==='grounded') &&
            !choices.some(c=>JSON.stringify(c.plans.map(p=>p.requestText))===JSON.stringify(plans.map(p=>p.requestText)))) {
          choices.push({...alt,plans});
        } else await alt.close();
      }
      if(choices.length){
        const labels=choices.map((c,i)=>(i+1)+'. '+c.plans.map(p=>p.skill??p.tool).join(', '));
        stage(3,'Confirm a reading',JSON.stringify({status:'needs_input',choices:labels}));
        send({answer:'I found another reading. Which action did you mean?\n'+labels.join('\n')+'\nReply with the number or rephrase the request.'});
        return;
      }
      stage(3, 'Grounding · '+missing.status, JSON.stringify(missing,null,2));
      send({answer:missing.message || 'I could not match this request to an available skill. Its reading is in the execution trace.'});
      return;
    }
    await execute(plans);
  } catch(error) {
    send({answer:error.message || String(error), failed:true});
  }
}
return {handleTurn,async close(){for(const choice of choices)await choice.close();await language?.close();await agent?.store.close();}};
}

if(typeof WorkerGlobalScope!=='undefined' && self instanceof WorkerGlobalScope){
  const pipeline=createPipeline();
  self.onmessage=({data})=>pipeline.handleTurn(data,msg=>self.postMessage(msg));
}
