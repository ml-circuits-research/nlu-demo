// Project the selected reading. Only the tolerant workspace adapter can consult its recorded syntax here.
const query = 'semantic-goal.query';
const task = 'semantic-goal.task';
const reportKinds = new Set(['semantic-goal.info','semantic-goal.profile']);
const sourceRoles = new Set(['agent','possessor','speaker']);
const guardedRoles = new Set(['condition','concession','exception','modality','given','depends']);
const surfaceVeto = /(?:\b(?:not|never|if|unless|assuming|except|without|or|currently|today|tomorrow|yesterday)\b|n['’]t\b)/iu;
const unmatched = reason => ({status:'unmatched',reason});
const questionRoles = new Set(['agent','theme','recipient','possessor','whole','location','time',
  'source','destination','instrument','manner','cause','purpose','beneficiary','topic','property']);

export function createSemanticProjector({
  runtime, tools, exact, claims, intents, definitions, reading, proofWorkspace, selectedPlan, worldFacts,
  workspaceRead, interpretationMode = 'tolerant', selectedSource
}) {
  const toolKinds = new Map(definitions.map(({name,kind}) => [name,kind]));
  const vocabularyIntent=typeof tools.schemaVocabularyIntent==='string' &&
    typeof intents?.compiled?.routingText==='string' &&
    runtime.parseSop(intents.compiled.routingText).wires.some(wire=>
      wire.type==='routing.intent'&&wire.name===tools.schemaVocabularyIntent);
  const readPlan = plan => plan?.status === 'grounded' &&
    ['pure','read'].includes(toolKinds.get(plan.tool)) && typeof plan.requestText === 'string';
  const annotated = (plan,sop) => ({...plan,evidence:{...plan.evidence,originalSemanticGoal:sop,
    projection:'semantic'}});

  function nativeFact(sop,text) {
    const intent='answer.source-question';
    const values=runtime.createValueWriter('semantic_source');
    const theme=values.lower('theme',{sop,text,syntax:''});
    const requestText=runtime.emitSemantic([{id:{$ref:'task'},type:task,concept:intent,agent:'assistant',theme},
      ...values.wires]);
    return annotated({status:'grounded',reference:true,intent,requestText},sop);
  }

  function passage({sop,root,wires},text) {
    const targets=new Map(wires.map(wire=>[wire.id,wire]));
    const args=root.slots.filter(slot=>questionRoles.has(slot.key));
    const asks=args.filter(slot=>slot.kind==='atom' && slot.value==='asked');
    const grounded=args.some(slot=>
      slot.kind==='string' && slot.value.trim() ||
      slot.kind==='integer' ||
      slot.kind==='ref' && targets.get(slot.value.$ref)?.slots.some(field=>
        ['concept','name'].includes(field.key) && field.kind==='string' && field.value.trim()));
    if (asks.length!==1 || !grounded) return null;
    // This tool pack requires a string in the syntax input port. An empty port
    // carries no syntax evidence. The question text is the reader's query.
    const plan = tools.groundPassageQuestion(sop,{
      text, syntax:[''], ...(reading && {sourceId:reading.id})
    });
    const scoped = reading ? selectedPlan(plan) : plan;
    return readPlan(scoped) ? annotated(scoped,sop) : null;
  }

  return async function projectSemantic(result,{text,originalText=text}={}) {
    if (result?.error || !Array.isArray(result?.unread) || result.unread.length ||
        !Array.isArray(result.goals) || !result.goals.length || result.goals.length>8)
      return unmatched('incomplete-reading');
    if (typeof text==='string' && surfaceVeto.test(text)) return unmatched('surface-scope');
    if (proofWorkspace) return unmatched('proof-scope-needs-projection');
    if (reading && result.goals.length!==1) return unmatched('multiple-supplied-questions');

    const goals=[];
    for (const entry of result.goals) {
      const sop=entry?.sop;
      if (typeof sop!=='string' || sop.length>8192) return unmatched('invalid-goal');
      const valid=runtime.checkSemanticGoal(sop);
      if (!valid.ok) return {...unmatched('invalid-semantic-goal'),findings:valid.findings};
      if (![query,task].includes(valid.wires[0]?.type) && !reportKinds.has(valid.wires[0]?.type)) return unmatched('unsupported-goal-kind');
      if (valid.wires.some(wire=>wire.type==='semantic-goal.preference' ||
          wire.slots.some(slot=>guardedRoles.has(slot.key) || slot.key==='polarity' && slot.value==='negative')))
        return unmatched('unmapped-scope');
      goals.push({sop,root:valid.wires[0],wires:valid.wires});
    }

    if (selectedSource) {
      const plan=goals.length===1 && text===originalText &&
        selectedSource.ground(goals[0].sop,{text,syntax:result.syntax});
      return readPlan(plan) ? {status:'grounded',plans:[annotated(plan,goals[0].sop)]} :
        unmatched('unsupported-selected-source-goal');
    }

    const plans=[];
    for (const goal of goals) {
      const {sop,root}=goal;
      if (reading) {
        const plan=root.type===query && passage(goal,text);
        if (!plan) return unmatched('unsupported-supplied-goal');
        plans.push(plan);
        continue;
      }
      const explicitReport=reportKinds.has(root.type) && goal.wires.some(wire=>
        wire.slots.some(slot=>sourceRoles.has(slot.key) && slot.kind==='atom' && slot.value==='user'));
      const retentionRequest=root.type===task && root.attrs.concept==='remember';
      if (explicitReport || retentionRequest) {
        const claimed=claims(sop,{text});
        if (goals.length!==1 || claimed?.status!=='grounded' || claimed.tool!=='claims.record' ||
            toolKinds.get(claimed.tool)!=='write') return unmatched('unconfirmed-claim');
        plans.push(annotated(claimed,sop));
        continue;
      }
      if (reportKinds.has(root.type)) return unmatched('unconfirmed-claim');
      if (workspaceRead && goals.length===1 && text===originalText) {
        const plan=workspaceRead(result,{text,mode:interpretationMode});
        if (readPlan(plan) && toolKinds.get(plan.tool)==='read') {
          plans.push(plan);
          continue;
        }
      }
      if (vocabularyIntent && goals.length===1 && text===originalText) {
        const vocabulary=tools.groundSchemaVocabulary?.(sop,{text,syntax:result.syntax});
        if (vocabulary?.status==='grounded' && vocabulary.reference===true) {
          plans.push(annotated(vocabulary,sop));
          continue;
        }
      }
      const topicRequest = goals.length === 1 && intents && intents.lowerReferenceRequest?.(sop,
        {text, wholeQuestion:true, allowSyntax:false});
      if (topicRequest) {
        plans.push(topicRequest);
        continue;
      }
      const declared=exact(sop);
      if (readPlan(declared)) {
        plans.push(annotated(declared,sop));
        continue;
      }
      if (declared?.status && declared.status!=='unmatched') return unmatched('incomplete-declared-goal');
      if (root.type!==query) return unmatched('unsupported-task');

      const recalled=claims(sop,{text});
      if (readPlan(recalled)) {
        plans.push(annotated(recalled,sop));
        continue;
      }
      const relational=intents && tools.lowerRelationalIntent?.(sop,{text,wholeQuestion:true,syntaxAssist:false});
      if (relational) {
        if (goals.length!==1) return unmatched('mixed-relational-goals');
        plans.push({status:'grounded',reference:true,intent:'answer.composed-property',...relational});
        continue;
      }
      const world=worldFacts && tools.groundWorldFact(sop,{
        store:worldFacts, ...(intents && {intent:'answer.typed-world-property'})
      });
      if (readPlan(world)) {
        plans.push(annotated(world,sop));
        continue;
      }
      const factual=tools.groundLegacyFactualQuery(sop);
      if (!readPlan(factual)) return unmatched('unsupported-goal');
      if (intents && typeof text==='string' && text.length<=900) {
        if (goals.length!==1) return unmatched('mixed-source-goals');
        plans.push(nativeFact(sop,text));
      } else plans.push(annotated(factual,sop));
    }
    return {status:'grounded',plans};
  };
}
