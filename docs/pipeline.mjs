import {conversationWithTextSources, refersToPassage} from './text-context.mjs';
import {choiceQuestion, selectChoice} from './record-choice.mjs';
import {interpretTurn, readerOrder} from './interpretation.mjs';
import {createLanguage} from './language.mjs';
import {describeSemanticGoals} from './semantic-description.mjs';
import {renderProgress} from './progress.mjs';

import {startAgent, sampleWorkspace} from './agent.mjs';
import {asset} from './build-paths.mjs';
// Share immutable build resources and one sequential inference engine across
// isolated evaluations. Semantic and dialogue memory belong to each session.
const engineOwner = new WeakMap();
function createScopedPipeline({
  resources = {readers: new Map()},
  workspace = sampleWorkspace,
  readingText,
  proof,
  symbolicReference = true,
  reader = 'auto',
  interpretationMode = 'tolerant',
  retryUnchanged = interpretationMode === 'tolerant',
  nativeRecoveryLimits = {maxSteps:40,maxCost:40,timeBudgetMs:12000},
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
  loadRdfProperty,
  loadRelationHypotheses,
} = {}, archive = []) {
  if(!Number.isSafeInteger(nativeRecoveryLimits?.maxSteps)||nativeRecoveryLimits.maxSteps<0||
    !Number.isFinite(nativeRecoveryLimits.maxCost)||nativeRecoveryLimits.maxCost<0||
    !Number.isSafeInteger(nativeRecoveryLimits.timeBudgetMs)||nativeRecoveryLimits.timeBudgetMs<1||nativeRecoveryLimits.timeBudgetMs>2147483647)
    throw new RangeError('Invalid native recovery budget');
  if (!['tolerant', 'strict'].includes(interpretationMode))
    throw new RangeError('Unknown interpretation mode: ' + interpretationMode);
  readerOrder(reader, retryUnchanged);
  const strict = interpretationMode === 'strict';
  const sourceContext = readingText ? 'passage' : undefined;
  const selectedSourceOnly = selectedSourceSkill && !readingText && !proof;
  const owner = {};
  const localEngineRow = row => !engineOwner.has(row) || engineOwner.get(row) === owner;
  const historyForAgent = () => archive.map(row => {
    if (localEngineRow(row)) return row;
    const {engineTurn, engineTurns, ...transcript} = row;
    return transcript;
  });
  let reportStatus, executionScope;
  let pendingRecord;
  let language,
    agent,
    choices = [];
  async function correct(text) {
    if (!resources.spellChecker) {
      const {createSpellChecker} = await import(asset('spell/symbolic-spell.mjs').href);
      resources.spellChecker = await createSpellChecker({
        assets: asset('spell/spell-assets.zip'),
        strategy: 'hybrid'
      });
    }
    return (await resources.spellChecker.check(text)).cleanText;
  }
  function stoppedRead(response) {
    if (response.status !== 'tool_stopped') return null;
    const handler = response.result?.calls?.at(-1)?.handler;
    return response.result?.facts?.findLast(
      (fact) =>
        fact.concept === 'cognition-result' &&
        fact.tool === handler &&
        fact.status !== 'ok'
    );
  }
  function describe(response) {
    if (response.presentedEvidence === true) return response.cnlText;
    const observation = response.observation?.value;
    if (
      observation?.records?.length &&
      observation.records.every((row) => row.name && row.family)
    ) {
      const families = new Map();
      for (const row of observation.records) {
        if (!families.has(row.family)) families.set(row.family, []);
        families.get(row.family).push(row.name);
      }
      return [
        response.cnlText,
        ...Array.from(
          families,
          ([family, names]) => family + ' · ' + names.join(', ')
        )
      ].join('\n');
    }
    if (!observation?.rows?.length) {
      return response.cnlText || response.status;
    }
    const rows = observation.rows.map(
      (row) =>
        row.text ||
        (row.identity && row.value
          ? row.identity + ' · ' + JSON.stringify(row.value)
          : JSON.stringify(row))
    );
    return [response.cnlText, ...rows].join('\n');
  }
  function describeWorkspaceRead(plan, response) {
    if (plan.evidence?.view && agent?.describeWorkspaceView) return agent.describeWorkspaceView(plan,response);
    if (plan.skill!=='workspace-read' || response.status!=='solved') return undefined;
    const observation=response.observation;
    const {total,rows}=observation?.value ?? {};
    if (observation?.status!=='ok' || !observation.complete || !Number.isSafeInteger(total) || total<0)
      return undefined;
    const count=total+(total===1 ? ' matching record.' : ' matching records.');
    if (plan.evidence?.requestedView==='count') return count;
    if (!Array.isArray(rows)) return undefined;
    const shown=rows.map(row=>typeof row?.text==='string' && row.text || (
      typeof row?.id==='string' && typeof row.status==='string' ? row.id+' · '+row.status : null));
    if (shown.some(row=>!row)) return undefined;
    return [count, ...(total>rows.length ? ['Showing the first '+rows.length+'.'] : []), ...shown].join('\n');
  }
  async function handleTurn({id, text, reader: turnReader = reader, spell, spellingMode, activity, signal}, emit, supplied) {
    const turn = {
      order: (archive.at(-1)?.order ?? 0) + 1,
      text: supplied?.originalInput ?? text,
      status: 'unmatched'
    };
    let interpretation = {mode: interpretationMode, path: 'dialogue-control', attempts: []};
    let started = false;
    function beginTurn() {
      if (!started && agent) {
        agent.beginTurn(turn.order);
        started = true;
      }
    }
    let articleStarted=false;
    function beginArticleTurn() {
      if (!articleStarted && agent) {
        agent.beginArticleTurn(turn.order);
        articleStarted=true;
      }
    }
    let semantic, attestedOriginal, corroborationInput, supportingExcerptInput;
    const nativeAttempts=new Map();
    const nativeMisses=[];
    let recoveryStarted, recoveryDeadline, recoverySteps=0, recoveryCost=0;
    let supportedNativePartial, partialNativeTrace;
    function remainingRecoveryLimits(){
      return {readOnly:true,maxSteps:Math.max(0,nativeRecoveryLimits.maxSteps-recoverySteps),
        maxCost:Math.max(0,nativeRecoveryLimits.maxCost-recoveryCost),
        timeBudgetMs:Math.max(1,nativeRecoveryLimits.timeBudgetMs-
          Math.ceil(performance.now()-recoveryStarted))};
    }
    const eligibleMiss=response=>!response.question&&!agent.session.dialogue.pendingQuestion&&
      !agent.session.dialogue.suspendedExecution&&agent.acceptedReadOnly(response)&&
      response.result?.failure?.kind!=='forbidden_tool'&&
      !response.result?.diagnosis?.issues?.some(row=>row.kind==='forbidden_tool')&&
      (response.status==='blocked'||response.status==='tool_stopped'&&
        response.result?.diagnosis?.issues?.some(row=>row.category==='scoped-source-miss'));
    function describeReading(goals,incomplete=false) {
      return describeSemanticGoals(goals,{checkGoal:sop=>agent.checkGoal(sop),incomplete});
    }
    function describeRecovery(sop,kind,incomplete=false) {
      const description=describeReading(sop,incomplete);
      interpretation={...interpretation,recoveryDescription:{kind,reader:interpretation.reader,
        ...(kind==='reference-proposal'&&{epistemic:'hypothesis'}),...description}};
    }
    const send = (data) => {
      if (data.answer) {
        if(supportedNativePartial&&!data.failed&&!data.sources?.length&&
          ['blocked','tool_stopped','unmatched'].includes(turn.status)&&!agent.session.dialogue.pendingQuestion&&
          !agent.session.dialogue.suspendedExecution)
          data={...data,...supportedNativePartial};
        if (data.failed) turn.status = 'error';
        const original=nativeMisses.length&&interpretation.description?.circuits?.length===1
          ?interpretation.description.circuits[0]:semantic;
        if (original && agent?.checkGoal(original).ok) turn.original = original;
        if(attestedOriginal&&!data.failed)agent.recordOriginalSourceMentions?.(attestedOriginal);
        engineOwner.set(turn, owner);
        archive.push(turn);
      }
      emit({id, ...(data.answer && {interpretation}), ...data});
    };
    reportStatus = (status) => send({status});
    function rememberExecutionTurn() {
      const row = agent.session.dialogue.history.at(-1);
      if (
        row &&
        row.status !== 'running' &&
        !archive.some(
          (r) =>
            localEngineRow(r) && (r.engineTurn === row.order || r.engineTurns?.includes(row.order))
        )
      ) {
        turn.engineTurns ??= [];
        if (!turn.engineTurns.includes(row.order))
          turn.engineTurns.push(row.order);
      }
    }
    function recordResponse(plan, response, selectionEligible = false) {
      rememberExecutionTurn();
      turn.status = response.status;
      agent.observe({plan, response, turn: turn.order, selectionEligible});
    }
    let lastExecutionKey;
    const stage = (stage, summary, detail, activityKey = stage === 3 ? lastExecutionKey : activity.key) => {
      if(stage===3&&nativeMisses.length){
        try{
          const parsed=JSON.parse(detail);
          const rows=[parsed].flat();
          const unresolved=['blocked','tool_stopped','unmatched'].includes(turn.status);
          const primary=partialNativeTrace??nativeMisses[0];
          const chosen=unresolved&&!rows.some(row=>row.status==='solved'||row.status==='needs_input')?primary:undefined;
          const priorNativeAttempts=nativeMisses.filter(miss=>miss!==chosen&&!rows.some(row=>row.request===miss.request));
          detail=JSON.stringify(chosen?{...chosen,priorNativeAttempts,...(!rows.some(row=>row.request===chosen.request)&&{recoveryTrace:parsed})}:
            Array.isArray(parsed)?{attempts:parsed,priorNativeAttempts}:{...parsed,priorNativeAttempts},null,2);
        }catch{/* Human-only stage details are left intact. */}
      }
      send({stage, summary, detail, activityKey:activityKey ?? activity.key});
    };
    function askForRecord(pending, previous = []) {
      pendingRecord = pending.choices?.length ? pending : undefined;
      turn.status = 'needs_input';
      const summary = pending.kind === 'read-intent' ? 'Clarify the requested read' : 'Clarify the source record';
      stage(3, summary, JSON.stringify({
        status: turn.status, previous, choices: pending.choices?.map(c => c.label) ?? []
      }));
      send({answer: choiceQuestion(pending), sources:pending.citations ?? []});
    }
    function progress(options = {}) {
      return renderProgress({
        text,
        checked: semantic && agent?.checkGoal(semantic),
        context: sourceContext,
        ...options
      });
    }
    function describeResponse(response, stopped, priorCalls) {
      if (response.question) return agent.questionText(response.question);
      if (response.status === 'solved') return describe(response);
      if (response.presentedFailure === true) return response.cnlText;
      const observation = response.observation;
      return progress({
        response,
        stopped: stopped ?? (observation?.status === 'invalid' ? observation : undefined),
        priorCalls
      });
    }
    function submit(method, request) {
      return activity.measure('Plan, execute and check the result', 'ThinkingSession.' + method,
        async scope => {
          executionScope = scope;
          lastExecutionKey = scope.key;
          try { return await agent.session[method](request); }
          finally { executionScope = undefined; }
        }, response => ({outcome: response.status,...(!selectedSourceOnly && {detail:response.cnlText})}));
    }
    function openAgent() {
      return activity.measure('Prepare the tool catalog and session knowledge', 'startAgent',
        () => startAgent(resources, workspace, historyForAgent, readingText, proof,
          status => reportStatus(status), symbolicReference, interpretationMode, () => executionScope, articleSkill, corroborationSkill, supportingExcerptSkill, selectedSourceSkill, sourcePreparationQueue, loadSelectedPassageOptions, catalogEvidenceSkill, rememberCatalogEvidence, loadGraphKnowledge,
          loadCompositionalQueries, loadCompositionalProvider, loadPropositionEvidence, loadPassageTitleShard, loadTypedComparison, loadRdfProperty,loadRelationHypotheses));
    }
    async function tryCorroboration() {
      if (!corroborationInput || agent.session.dialogue.pendingQuestion) return null;
      const requestText=agent.corroboratePassage(corroborationInput);
      corroborationInput=undefined;
      if (!requestText) return null;
      try {
        const response=await submit('submit',{requestText,signal:AbortSignal.timeout(8000)});
        const {observation,stopped}=agent.referenceResult(response);
        return {trace:{request:requestText,status:response.status,calls:response.result?.calls??[],
          observation,stopped,attempts:response.result?.facts?.filter(fact=>fact.concept==='cognition-result')},
          candidate:agent.candidateSpan(response)};
      } catch (error) {
        const status=['AbortError','TimeoutError'].includes(error?.name)?'budget':'error';
        return {trace:{request:requestText,status,calls:[]}};
      }
    }
    async function trySupportingExcerpt() {
      if (!supportingExcerptInput || agent.session.dialogue.pendingQuestion) return null;
      const requestText=agent.supportingExcerpt(supportingExcerptInput);
      supportingExcerptInput=undefined;
      if (!requestText) return null;
      try {
        const response=await submit('submit',{requestText,signal:AbortSignal.timeout(8000)});
        const {observation,stopped}=agent.referenceResult(response);
        const candidate=agent.supportingExcerptCitation(response);
        return {candidate,trace:{request:requestText,status:response.status,
          ...(candidate && {answerStatus:'supporting-excerpt',epistemic:'candidate'}),
          calls:response.result?.calls??[],observation,stopped,
          attempts:response.result?.facts?.filter(fact=>fact.concept==='cognition-result')}};
      } catch (error) {
        const status=['AbortError','TimeoutError'].includes(error?.name)?'budget':'error';
        return {trace:{request:requestText,status,calls:[]}};
      }
    }
    function sendSupportingExcerpt(candidate,traces) {
      turn.status='needs_input';
      stage(3,'Supporting excerpt from the selected passage',JSON.stringify(traces,null,2));
      send({answer:candidate.summary,sources:[candidate.citation],evidenceDisposition:'supporting-excerpt',epistemic:'candidate'});
    }
    function sendCandidate(candidate, traces) {
      turn.status='needs_input';
      stage(3,'Candidate evidence from the selected passage',JSON.stringify(traces,null,2));
      send({answer:'The passage suggests “'+candidate.quote+'”.',sources:[candidate]});
    }
    function nativeTrace(plan,response,source) {
      const {observation,stopped,supplied,openGoal}=source;
      return {request:plan.requestText,status:response.status,calls:response.result?.calls??[],
        ...(openGoal&&{openGoal:true}),
        ...(plan.evidence?.originalSemanticGoal&&{originalSemanticGoal:plan.evidence.originalSemanticGoal}),
        ...((plan.evidence?.retainedArticle||plan.evidence?.retainedCatalog||plan.evidence?.catalogFocus||plan.evidence?.attestedDemand||plan.evidence?.semanticPattern||plan.evidence?.queryGraph)&&{projection:plan.evidence}),
        observation,stopped,...(supplied?.length&&{supplied}),proof:response.result?.assessments,
        ...(response.result?.diagnosis?.issues?.some(issue=>issue.category)&&{blockers:response.result.diagnosis.issues.filter(issue=>issue.category)}),
        attempts:response.result?.facts?.filter(fact=>fact.concept==='cognition-result')};
    }
    async function runRecoveryPlan(plan){
      if(signal?.aborted)return {response:{status:'cancelled',cnlText:'The execution was cancelled.'}};
      const prior=nativeAttempts.get(plan.requestText);
      if(prior)return prior;
      if(recoveryStarted===undefined){
        recoveryStarted=performance.now();
        recoveryDeadline=AbortSignal.timeout(nativeRecoveryLimits.timeBudgetMs);
      }
      if(recoveryDeadline.aborted||performance.now()-recoveryStarted>=nativeRecoveryLimits.timeBudgetMs)
        return {response:{status:'budget',cnlText:'The recovery search reached its time budget.'}};
      const executionSignal=signal?AbortSignal.any([signal,recoveryDeadline]):recoveryDeadline;
      let response=await submit('submit',{requestText:plan.requestText,signal:executionSignal,executionConstraints:remainingRecoveryLimits()});
      const turnUsage=agent.session.dialogue.history.at(-1);
      const usage=turnUsage?.order===response.turn?turnUsage:response.result;
      recoverySteps+=usage?.steps??0;
      recoveryCost+=usage?.spentCost??0;
      if(response.status==='cancelled'&&recoveryDeadline.aborted&&!signal?.aborted)
        response={...response,status:'budget',cnlText:'The recovery search reached its time budget.'};
      const source=plan.reference?agent.referenceResult(response):null;
      const attempt={response,source};
      nativeAttempts.set(plan.requestText,attempt);
      return attempt;
    }
    async function attemptNative(plans){
      const [plan]=plans??[];
      if(!plan?.reference||plans.length!==1)return 'untried';
      beginTurn();
      const {response,source}=await runRecoveryPlan(plan);
      rememberExecutionTurn();
      if(response.status==='cancelled')return 'cancelled';
      if(!eligibleMiss(response)||source?.stopped?.value?.question)return 'conclusive';
      if(!nativeMisses.some(row=>row.request===plan.requestText))
        nativeMisses.push({...nativeTrace(plan,response,source),disposition:'unsolved-native-attempt',
          checkedObservations:agent.checkedReadObservations(response)});
      if(source?.openGoal&&source.presentation&&source.citations?.length&&!supportedNativePartial){
        supportedNativePartial={answer:source.presentation,sources:source.citations,status:'partial',epistemic:'candidate'};
        partialNativeTrace=nativeMisses.find(row=>row.request===plan.requestText);
      }
      return 'miss';
    }
    async function execute(plans, {replan} = {}) {
      beginTurn();
      beginArticleTurn();
      const results = [],
        answers = [];
      const queue = [...plans],
        sources = [];
      let selectedResult;
      for (const plan of queue) {
        send({status: 'Running ' + (plan.intent ?? plan.tool ?? plan.skill ?? 'the tool plan') + '…'});
        const previous=!signal?.aborted&&nativeAttempts.get(plan.requestText);
        const {response:initial,source:cached}=previous??(nativeMisses.length||recoveryStarted!==undefined?await runRecoveryPlan(plan):
          {response:await submit('submit',{requestText:plan.requestText,signal,
            ...(plan.reference&&{executionConstraints:{readOnly:true}})})});
        let response=initial;
        if (plan.reference) {
          const source=cached??agent.referenceResult(response);
          const {observation, dialogueObservation, stopped, presentation, citations, openGoal}=source;
          const recovery=observation?.value?.recovery;
          if(typeof recovery?.proposed==='string')
            describeRecovery(recovery.proposed,'reference-proposal');
          const trace=nativeTrace(plan,response,source);
          if (response.question?.kind === 'observed-choice') {
            turn.status = 'needs_input';
            stage(3, 'Clarify the source record', JSON.stringify(trace));
            send({answer: agent.questionText(response.question)});
            return;
          }
          if (stopped?.value?.question) {
            agent.observe();
            askForRecord(stopped.value, [trace]);
            return;
          }
          recordResponse(
            {tool: dialogueObservation?.tool, requestText: plan.requestText},
            {...response, observation: dialogueObservation},
            Boolean(dialogueObservation)&&!openGoal
          );
          let fallback;
          if (!response.question && response.status==='tool_stopped' && stopped?.status==='not-found') {
            fallback=await tryCorroboration();
            if (fallback?.candidate) {
              sendCandidate(fallback.candidate,[trace,fallback.trace]);
              return;
            }
          }
          const excerpt=!response.question && response.status==='tool_stopped' ? await trySupportingExcerpt() : null;
          const traces=[trace,...(fallback?[fallback.trace]:[]),...(excerpt?[excerpt.trace]:[])];
          if (excerpt?.candidate) {
            sendSupportingExcerpt(excerpt.candidate,traces);
            return;
          }
          const original=interpretation?.description?.circuits;
          if(!strict&&queue.length===1&&eligibleMiss(response)&&!response.question&&
              !observation?.value?.citations?.length&&!citations?.length&&!stopped?.value?.citations?.length&&
              original?.length===1&&plan.evidence?.originalSemanticGoal===original[0]){
            const investigation=agent.groundRelationHypothesis?.(original[0]);
            if(investigation&&investigation.requestText!==plan.requestText&&!nativeAttempts.has(investigation.requestText)){
              const {response:examined,source:observed}=await runRecoveryPlan(investigation);
              if(examined.status==='cancelled'){
                send({answer:'The execution was cancelled.',status:'cancelled'});
                return;
              }
              traces.push(nativeTrace(investigation,examined,observed));
              if(observed?.openGoal&&observed.presentation&&observed.citations?.length){
                stage(3,'Symbolic investigation · '+examined.status,JSON.stringify(traces,null,2));
                send({answer:observed.presentation,sources:observed.citations,status:'partial',epistemic:'candidate'});
                return;
              }
            }
          }
          stage(3,'Symbolic intent · '+response.status,JSON.stringify(traces.length>1?traces:trace,null,2));
          const supportedPartial = stopped?.status === 'partial' && stopped.value?.citations?.length
            ? stopped.summary : '';
          send({
            answer: response.status === 'solved' && observation?.summary
              ? observation.summary
              : presentation || supportedPartial || describeResponse(response, stopped, results.flatMap((result) => result.calls ?? [])),
            sources: observation?.value?.citations ?? citations ?? stopped?.value?.citations ?? [],
            ...(openGoal&&{status:'partial',epistemic:'candidate'})
          });
          return;
        }
        const carried =
          !strict && !nativeMisses.length && plans.length === 1 && agent.takePending({plan, response});
        if (carried?.ok && carried.questionId === response.question?.id) {
          recordResponse(plan, response);
          response = await submit('submitText', carried.sop);
        }
        selectedResult=agent.presentSelectedSource?.(plan,response);
        const surfaced=selectedResult
          ? {...response,status:selectedResult.status??response.status,observation:selectedResult.observation}:response;
        recordResponse(
          carried?.ok
            ? {...plan, requestText: response.effectiveRequestText}
            : plan,
          surfaced,
          queue.length === 1 && !carried?.ok && !selectedResult?.status
        );
        const stopped = selectedResult ? null : stoppedRead(response);
        results.push({
          skill: plan.skill,
          tool: plan.intent ? response.observation?.tool ??
            response.result?.calls?.at(-1)?.handler : plan.tool,
          ...(plan.intent && {intent: plan.intent}),
          request: plan.requestText,
          status: surfaced.status,
          evidence: carried?.ok
            ? {...plan.evidence, carried: carried.evidence, answer: carried.sop}
            : plan.evidence,
          calls: response.result?.calls,
          observation: surfaced.observation,
          ...(selectedResult?.clarification && {clarification:selectedResult.clarification}),
          ...(agent.isPassageVerification(plan.tool) && {
            sourceObservations: response.result?.facts
              ?.filter(
                (fact) =>
                  fact.concept === 'cognition-result' &&
                  [
                    'knowledge.search-passages',
                    'knowledge.extract-passage-answer',
                    'knowledge.extract-selected-passage',
                    'knowledge.focus-selected-passage'
                  ].includes(fact.tool)
              )
              .map(({tool, status, value, summary}) => ({
                tool,
                status,
                value: value?.$data,
                summary
              }))
          }),
          ...(stopped && {
            stopped: {
              tool: stopped.tool,
              status: stopped.status,
              summary: stopped.summary
            }
          }),
          ...(!selectedResult && {reply:response.responseText})
        });
        if (replan && queue.length === 1 && stopped?.status === 'not-found') {
          const next = await replan();
          if (next?.status === 'needs_input' && next.question) {
            askForRecord(next, results);
            return;
          }
          if (next?.status === 'grounded') {
            queue.push({
              ...next,
              evidence: {...next.evidence, previousLookup: plan.tool}
            });
            continue;
          }
        }
        if (queue.length===1 && !response.question && response.status==='tool_stopped' && stopped?.status==='not-found') {
          const fallback=await tryCorroboration();
          if (fallback?.candidate) {
            sendCandidate(fallback.candidate,[...results,fallback.trace]);
            return;
          }
          if (fallback) results.push(fallback.trace);
        }
        if (queue.length===1 && !response.question && response.status==='tool_stopped') {
          const excerpt=await trySupportingExcerpt();
          if (excerpt) results.push(excerpt.trace);
          if (excerpt?.candidate) {
            sendSupportingExcerpt(excerpt.candidate,results);
            return;
          }
        }
        const citations = response.observation?.value?.citations;
        if (response.status === 'solved' && Array.isArray(citations))
          sources.push(...citations);
        answers.push(selectedResult?.answer ?? describeWorkspaceRead(plan,response) ??
          describeResponse(response, stopped, results.slice(0,-1).flatMap(result=>result.calls??[])));
      }
      if (plans.length > 1) agent.clearContinuation();
      stage(
        3,
        results.map((r) => (r.tool ?? r.intent) + ' · ' + r.status).join(', '),
        JSON.stringify(results, null, 2)
      );
      send({answer: answers.join('\n\n'), sources,
        ...(selectedResult?.sourceEvidence && {sourceEvidence:selectedResult.sourceEvidence,epistemic:selectedResult.epistemic}),
        ...(selectedResult?.status==='needs_input' && {status:'needs_input',epistemic:'candidate',
          ...(selectedResult.clarification && {clarification:selectedResult.clarification})})});
    }
    try {
      beginArticleTurn();
      if (pendingRecord) {
        const retained = pendingRecord;
        const selection = selectChoice(retained, text);
        pendingRecord = undefined;
        if (selection.cancel) {
          send({answer: retained.kind === 'read-intent' ? 'Read cancelled.' : 'Lookup cancelled.'});
          return;
        }
        if (selection.pending) {
          askForRecord(selection.pending);
          return;
        }
        if (selection.plan) {
          if (retained.kind === 'read-intent' && !agent.isReadOnly(selection.plan)) {
            turn.status = 'needs_input';
            send({answer: 'That read choice is no longer available. Ask the full question again.'});
            return;
          }
          semantic = selection.plan.evidence?.originalSemanticGoal ?? retained.semantic;
          stage(2, retained.kind === 'read-intent' ? 'Selected read' : 'Selected source record',
            semantic ?? selection.plan.requestText);
          await execute([selection.plan]);
          return;
        }
      }
      if (choices.length) {
        const index = /^(?:choose\s+)?(\d+)[.]?$/iu.exec(text.trim());
        const pick =
          choices[
            index
              ? Number(index[1]) - 1
              : /^yes[.!]?$/iu.test(text.trim()) && choices.length === 1
                ? 0
                : -1
          ];
        if (pick) {
          for (const other of choices) if (other !== pick) await other.close();
          choices = [];
          await pick.select();
          semantic = pick.goals.length === 1 ? pick.goals[0].sop : undefined;
          stage(1, 'Confirmed reading', pick.syntax.join('\n'));
          stage(
            2,
            'Confirmed semantic goal',
            pick.goals.map((g) => g.sop).join('\n')
          );
          await execute(pick.plans);
          return;
        }
        if (index || /^yes[.!]?$/iu.test(text.trim())) {
          turn.status = 'needs_input';
          const labels = choices.map(
            (choice, i) =>
              i +
              1 +
              '. ' +
              choice.plans.map((plan) => agent.describePlan(plan)).join(', ')
          );
          stage(
            3,
            'Confirm a reading',
            JSON.stringify({status: 'needs_input', choices: labels, calls: []})
          );
          send({
            answer:
              'Please choose one of the listed actions.\n' +
              labels.join('\n') +
              '\nReply with its number, or rephrase the request.'
          });
          return;
        }
        for (const option of choices) await option.close();
        choices = [];
        if (/^(?:no|cancel|stop)[.!]?$/iu.test(text.trim())) {
          send({answer: 'Interpretation cancelled.'});
          return;
        }
      }
      const pending = agent?.session.dialogue.pendingQuestion;
      const resume =
        agent?.session.activeJob && /^Continue[.]?$/iu.test(text.trim());
      if (
        pending ||
        resume ||
        (agent?.session.dialogue.suspendedExecution &&
          /^Resume[.]?$/iu.test(text.trim()))
      ) {
        stage(0, 'Dialogue control', text);
        stage(
          2,
          pending ? 'Clarification reply' : 'Continue retained work',
          pending?.cnl || text
        );
        let reply = text;
        if (
          pending &&
          !/^(?:@|(?:cancel|stop|no|yes|choose|set)\b)/iu.test(text.trim())
        ) {
          const adapted = agent.answerInput(text, pending);
          if (adapted.ok && adapted.questionId === pending.id)
            reply = adapted.sop;
          else if (adapted.handled) {
            turn.status = 'needs_input';
            stage(
              3,
              'Clarification · waiting',
              JSON.stringify({
                status: 'needs_input',
                question: pending.id,
                calls: []
              })
            );
            send({answer: adapted.reason});
            return;
          }
        }
        if (strict && pending && pending.kind !== 'observed-choice' && reply === text && !/^(?:cancel|stop)[.!]?$/iu.test(text.trim())) {
          turn.status = 'needs_input';
          interpretation = {...interpretation, reason: 'invalid-clarification-reply'};
          send({answer: agent.questionText(pending)});
          return;
        }
        beginTurn();
        const response = await submit('submitText', reply);
        if (pending?.kind === 'observed-choice') {
          const {observation, dialogueObservation, stopped} = agent.referenceResult(response);
          recordResponse({tool: dialogueObservation?.tool, requestText:response.effectiveRequestText},
            {...response,observation:dialogueObservation});
          stage(3, response.status, JSON.stringify({status:response.status, calls:response.result?.calls??[],
            request:response.effectiveRequestText,originalRequest:response.originalRequestText,observation,stopped,
            proof:response.result?.assessments,question:response.question}));
          send({answer:observation?.summary??describeResponse(response,stopped),
            sources:observation?.value?.citations??[]});
          return;
        }
        recordResponse(
          {
            tool: response.observation?.tool,
            requestText: response.effectiveRequestText
          },
          response
        );
        stage(
          3,
          response.status,
          JSON.stringify(
            {
              tool: response.observation?.tool,
              status: response.status,
              calls: response.result?.calls,
              observation: response.observation,
              reply: response.responseText
            },
            null,
            2
          )
        );
        send({
          answer: describeResponse(response, stoppedRead(response))
        });
        return;
      }
      if (supplied?.board) {
        const board = supplied.board;
        agent = await openAgent();
        interpretation = {mode:interpretationMode, path:'semantic-goal', reader:board.reader, attempts:board.attempts};
        stage(0, 'Bound premises, rules and conclusion', text);
        const readings = board.readings ?? [];
        interpretation={...interpretation,description:describeReading(readings.flatMap(row=>row.goals??[]))};
        stage(1, 'Proposition readings', readings.flatMap(row => row.syntax ?? []).join('\n\n'));
        stage(2, 'Formalized propositions and proof board',
          [...readings.flatMap(row => row.goals ?? []), board.proof.text].join('\n\n'));
        await execute([board.plan]);
        return;
      }
      const readers = readerOrder(turnReader, retryUnchanged);
      // The syntax reader and tool catalog share no mutable session state.
      // Retain either successful initialization if its sibling fails.
      if (!language || !agent) {
        send({status: 'Preparing the chat session…'});
        const setup = [];
        if (!language) setup.push(activity.measure('Open the language reader', 'createLanguage',
          () => createLanguage(readers[0], resources)).then(value => { language = value; }));
        if (!agent) setup.push(openAgent().then(value => { agent = value; }));
        const results = await Promise.allSettled(setup);
        const failure = results.find(result => result.status === 'rejected');
        if (failure) throw failure.reason;
      }
      beginArticleTurn();
      send({status: 'Interpreting the request…'});
      const decision = await interpretTurn({
        text, language, readers, activity, mode: interpretationMode,
        onAttempt: ({reader, phase}) => send({status:
          (phase === 'spelling' ? 'Reading corrected input with ' : 'Reading original input with ') + reader + '…'}),
        project: (reading, evidence) => agent.projectSemantic(reading, {...evidence, originalText:text,turn:turn.order}),
        attemptNative: !strict&&!selectedSourceOnly&&!readingText&&!proof ? attemptNative : undefined,
        correct: spell && !strict && !selectedSourceOnly ? correct : undefined
      });
      interpretation = decision.interpretation;
      if(decision.originalReading)interpretation={...interpretation,
        description:{reader:decision.originalReading.reader,
          ...describeReading(decision.originalReading.goals,decision.originalReading.incomplete)}};
      if(decision.reading&&nativeMisses.length&&decision.interpretation.reader!==decision.originalReading?.reader)
        describeRecovery(decision.reading.goals.map(goal=>goal.sop),'execution-recovery');
      if(decision.reading&&decision.text!==text)
        describeRecovery(decision.reading.goals.map(goal=>goal.sop),'spelling',
          Boolean(decision.reading.error||decision.reading.unread?.length));
      if(interpretation.path==='cancelled'){
        turn.status='cancelled';
        stage(3,'Execution cancelled',JSON.stringify({status:'cancelled',calls:[]}));
        send({answer:'The execution was cancelled.',status:'cancelled'});
        return;
      }
      if (!decision.reading) {
        turn.status = 'needs_input';
        stage(3, 'Semantic interpretation unresolved', JSON.stringify({...interpretation, calls: []}));
        send({answer: progress({unread: interpretation.attempts.flatMap(a => a.unread ?? [])}),
          error: {code: interpretation.reason}, calls: []});
        return;
      }
      beginTurn();
      const clean = decision.text;
      const selectedReader = interpretation.reader;
      const {goals, error, syntax, unread} = decision.reading;
      if(clean===text&&!error&&!unread.length&&goals.length===1){
        const original=nativeMisses.length?decision.originalReading?.goals:goals.map(goal=>goal.sop);
        if(original?.length===1)attestedOriginal={sop:original[0],text,turn:turn.order};
      }
      if (agent.corroboratesPassages && readingText && clean===text && !error && !unread.length && goals.length===1)
        corroborationInput={sop:goals[0].sop,text};
      if (agent.supportsPassageExcerpts && readingText && clean===text && !error && goals.length===1)
        supportingExcerptInput={sop:goals[0].sop,text};
      stage(0, clean !== text ? 'Correction applied' : spellingMode === 'browser'
        ? 'Submitted from the browser editor' : 'Original input', clean);
      stage(
        1,
        selectedReader + ' · ' + syntax.length + ' syntax circuit(s)',
        syntax.join('\n\n'), decision.readingKey
      );
      stage(
        2,
        goals.map((g) => g.kind).join(', ') || 'No goal returned',
        [...goals.map((g) => g.sop), ...(error ? [error] : [])].join('\n\n'), decision.readingKey
      );
      if (error && error.includes('Unread parts:')) {
        agent?.observe();
        turn.status = 'needs_input';
        stage(
          3,
          'Incomplete reading',
          JSON.stringify({
            status: 'needs_input',
            reason: 'incomplete-reading',
            unread,
            diagnostic: error,
            calls: []
          })
        );
        send({answer: progress({unread})});
        return;
      }
      if (error) throw Error(error);

      semantic = goals.length === 1 ? goals[0].sop : undefined;
      send({status: 'Planning the response…'});
      async function groundReference() {
        // Preserve the spelling of names in independent source lookups. A correction
        // to an unfamiliar title or surname can otherwise change the requested subject.
        if (
          clean === text ||
          !/^(?:who|what|which|where|when|whose|whom|why|how)\b/iu.test(
            text.trim()
          )
        ) {
          return agent.groundReference(goals[0].sop, {text: clean, syntax});
        }
        const original = await createLanguage(selectedReader, resources);
        try {
          const reading = await original.read(text);
          if (reading.error || reading.goals.length !== 1)
            return {status: 'unmatched'};
          const plan = await agent.groundReference(reading.goals[0].sop, {
            text,
            syntax: reading.syntax
          });
          if (plan.status === 'grounded')
            plan.evidence = {
              ...plan.evidence,
              originalInput: text,
              correctedInput: clean,
              originalSyntax: reading.syntax
            };
          return plan;
        } finally {
          await original.close();
        }
      }
      if (decision.plans?.length) {
        if (interpretation.path === 'recovery' && !nativeMisses.length && !decision.plans.every(plan => agent.isReadOnly(plan))) {
          turn.status = supportedNativePartial ? 'blocked' : 'needs_input';
          stage(3,'Clarify the recovered operation',JSON.stringify({status:turn.status,calls:[]}));
          send({answer: 'Please confirm the intended operation by restating it with its exact arguments.'});
          return;
        }
        await execute(decision.plans);
        return;
      }
      if (selectedSourceOnly) {
        agent.observe();
        turn.status = 'needs_input';
        const clarification=agent.clarifySelectedSource?.(decision.reading,{text:clean,originalText:text});
        const reason=clarification?.code??'unsupported-selected-source-goal';
        stage(3,'Clarify the selected source request',JSON.stringify({status:turn.status,reason,calls:[]}));
        send({answer:clarification?.answer??'Ask a read-only question that names the selected source and the records or columns you want.',
          error:{code:reason},...(clarification&&{clarification:clarification.evidence})});
        return;
      }
      if (proof) {
        const plan =
          goals.length === 1 &&
          !unread.length &&
          agent.checkGoal(goals[0].sop).ok
            ? agent.groundProof(goals[0].sop, {text, syntax})
            : {status: 'unmatched'};
        if (plan.status === 'grounded') await execute([plan]);
        else {
          turn.status = 'needs_input';
          stage(
            3,
            'Clarify the proof target',
            JSON.stringify({status: turn.status, calls: []})
          );
          send({
            answer:
              plan.message ||
              'Which conclusion in your workspace would you like me to prove?'
          });
        }
        return;
      }
      if (symbolicReference && !readingText && !proof && text === clean && !error && !unread.length && goals.length) {
        const original = goals.length === 1 ? goals[0].sop : goals.map(goal => goal.sop);
        const assisted = !strict && agent.assistedReferenceRequest(original, {text, syntax});
        if (assisted&&!nativeAttempts.has(assisted.requestText)) {
          await execute([assisted]);
          return;
        }
        const reference = goals.length === 1 && agent.referencePlan(goals[0].sop, {text, syntax});
        if (reference&&!nativeAttempts.has(reference.requestText)) {
          await execute([reference]);
          return;
        }
      }
      if (!nativeMisses.length && !readingText && text === clean && goals.length === 1 && !unread.length) {
        const cursor = agent.groundRelational(goals[0].sop, text);
        if (cursor) {
          try {
            let request;
            while ((request = cursor.next())) {
              const response = await submit('submit', {requestText: request.requestText, signal: cursor.signal});
              recordResponse(request, response);
              await cursor.observe(response);
            }
          } finally {
            cursor.dispose();
          }
          agent.clearContinuation();
          const outcome = cursor.outcome();
          if (!outcome) throw Error('The relational proof did not reach a terminal disposition.');
          turn.status = outcome.status === 'proved' ? 'solved' : 'needs_input';
          stage(3, 'Relational proof · ' + outcome.status, JSON.stringify(outcome, null, 2));
          const answer = outcome.status === 'proved'
            ? 'The cited records give ' + outcome.values.join(', ') + '.'
            : progress({
                response: {status: outcome.reason === 'budget' ? 'budget' : 'tool_stopped'},
                priorCalls: outcome.steps.flatMap((step) => step.calls),
                verifiedStep: outcome.steps.findLast((step) => step.citations?.length)
              });
          send({answer, sources: outcome.citations});
          return;
        }
      }
      if (readingText) {
        if (
          goals.length === 1 &&
          !unread.length &&
          agent.checkGoal(goals[0].sop).ok
        ) {
          const prior = agent.previousSource(goals[0].sop, {text, syntax});
          if (prior.status === 'grounded') {
            await execute([prior]);
            return;
          }
          if (prior.reason === 'missing-verified-source') {
            const excerpt=await trySupportingExcerpt();
            if (excerpt?.candidate) {
              sendSupportingExcerpt(excerpt.candidate,[excerpt.trace]);
              return;
            }
            turn.status = 'needs_input';
            stage(
              3,
              'No earlier verified passage answer',
              JSON.stringify({status: turn.status, calls: [],...(excerpt && {supportingExcerpt:excerpt.trace})})
            );
            send({answer: progress({context: 'missing-verified-source'})});
            return;
          }
        }
        async function selectPlan(reading) {
          if (reading.error || reading.unread?.length)
            return {status: 'unmatched'};
          const direct =
            reading.goals.length === 1
              ? agent.groundPassage(reading.goals[0].sop, {
                  text,
                  syntax: reading.syntax
                })
              : {status: 'unmatched'};
          if (direct.status === 'grounded') return direct;
          return agent.recoverReading({
            text,
            syntax: reading.syntax,
            goals: reading.goals,
            unread: reading.unread
          });
        }
        let plan;
        if (clean === text)
          plan = await selectPlan({goals, syntax, unread, error});
        else {
          const rawLanguage = await createLanguage(selectedReader, resources);
          try {
            const original = await rawLanguage.read(text);
            plan = await selectPlan(original);
            if (plan.status === 'grounded')
              plan.evidence = {
                ...plan.evidence,
                originalInput: text,
                correctedInput: clean,
                originalSyntax: original.syntax
              };
          } finally {
            await rawLanguage.close();
          }
          // When the raw text has a misspelled question word the corrected reading can
          // still establish an ordinary goal. Source-bound repairs use the raw text only.
          if (
            plan.status !== 'grounded' &&
            goals.length === 1 &&
            !/^(?:who|whom|whose|what|which|when|where|how|why)\b/iu.test(
              text.trim()
            )
          )
            plan = agent.groundPassage(goals[0].sop, {text: clean, syntax});
        }
        if (plan.status === 'grounded') await execute([plan]);
        else {
          const fallback=await tryCorroboration();
          if (fallback?.candidate) {
            sendCandidate(fallback.candidate,[fallback.trace]);
            return;
          }
          const excerpt=await trySupportingExcerpt();
          if (excerpt?.candidate) {
            sendSupportingExcerpt(excerpt.candidate,[...(fallback?[fallback.trace]:[]),excerpt.trace]);
            return;
          }
          turn.status = 'needs_input';
          stage(
            3,
            'Clarify the passage question',
            JSON.stringify({status: 'needs_input', calls: [],...(fallback && {corroboration:fallback.trace}),
              ...(excerpt && {supportingExcerpt:excerpt.trace})})
          );
          send({answer: progress({unread})});
        }
        return;
      }
      if (!goals.length && clean === text) {
        const recovered = agent.recoverFragment({text, syntax, unread, goals});
        if (recovered.status === 'grounded' && agent.isReadOnly(recovered)) {
          semantic = recovered.evidence.semanticGoal;
          stage(2, 'Recovered from a complete expression', semantic);
          await execute([recovered]);
          return;
        }
      }
      const findings = goals.flatMap(
        (goal) => agent.checkGoal(goal.sop).findings
      );
      const rejected = !goals.length || findings.length > 0;
      const plans = rejected
        ? []
        : goals.map((goal) =>
            agent.ground(goal.sop, {
              text: clean,
              syntax,
              turn: turn.order,
              wholeQuestion: goals.length === 1 && clean === text
            })
          );
      const clarification = plans.find(
        (plan) => plan.status === 'needs_input' && !plan.requestText
      );
      if (clarification?.kind === 'read-intent' && plans.length === 1) {
        agent.observe();
        askForRecord(clarification);
        return;
      }
      if (
        clarification &&
        plans.length === 1 &&
        (agent.retainPending(clarification) ||
          [
            'missing-verified-source',
            'missing-history-selection',
            'unresolved-encyclopedia-reference',
            'conflicting-goal-projections',
            'competing-grounding-issues'
          ].includes(clarification.reason))
      ) {
        turn.status = 'needs_input';
        agent.observe();
        stage(
          3,
          'Clarify the operation',
          JSON.stringify({
            status: 'needs_input',
            reason: clarification.reason,
            calls: []
          })
        );
        send({answer: clarification.message});
        return;
      }
      const missing = rejected
        ? {
            status: 'needs_input',
            reason: goals.length
              ? 'invalid-semantic-reading'
              : 'missing-semantic-reading',
            findings,
            calls: []
          }
        : plans.find(
            (p) =>
              !p.requestText || !['grounded', 'needs_input'].includes(p.status)
          );
      if (missing) {
        if (rejected && clean !== text) {
          const raw = await language.originalReading(text);
          if (raw) {
            let selected = false;
            try {
              if (
                !raw.error &&
                !raw.unread.length &&
                raw.goals.length === 1 &&
                agent.checkGoal(raw.goals[0].sop).ok
              ) {
                const sop = raw.goals[0].sop;
                const evidence = {
                  text,
                  syntax: raw.syntax,
                  turn: turn.order,
                  wholeQuestion: true
                };
                let plan = agent.ground(sop, evidence);
                if (plan.status === 'unmatched')
                  plan = await agent.groundReference(sop, evidence);
                if (plan.status === 'grounded' && agent.isReadOnly(plan)) {
                  await raw.select();
                  selected = true;
                  semantic = sop;
                  plan.evidence = {
                    ...plan.evidence,
                    originalInput: text,
                    correctedInput: clean,
                    rejectedSemanticGoals: goals.map((goal) => goal.sop),
                    findings,
                    originalSyntax: raw.syntax
                  };
                  stage(
                    2,
                    'Recovered from the original spelling',
                    sop +
                      '\n\nEarlier reading: ' +
                      (goals.map((goal) => goal.sop).join('\n') ||
                        'No semantic goal')
                  );
                  await execute([plan]);
                  return;
                }
              }
            } finally {
              if (!selected) await raw.close();
            }
          }
        }
        for (const alt of await language.alternatives()) {
          if (
            alt.error ||
            alt.unread?.length ||
            !alt.goals.length ||
            alt.goals.some((goal) => !agent.checkGoal(goal.sop).ok)
          ) {
            await alt.close();
            continue;
          }
          const plans = alt.goals.map((goal) =>
            agent.ground(goal.sop, {
              text: alt.text,
              syntax: alt.syntax,
              wholeQuestion: alt.goals.length === 1 && alt.text === text,
              turn: turn.order
            })
          );
          if (
            !alt.error &&
            plans.length &&
            plans.every((p) => p.status === 'grounded' && agent.isReadOnly(p)) &&
            !choices.some(
              (c) =>
                JSON.stringify(c.plans.map((p) => p.requestText)) ===
                JSON.stringify(plans.map((p) => p.requestText))
            )
          ) {
            choices.push({...alt, plans});
          } else await alt.close();
        }
        agent.observe({plan: missing});
        if (choices.length) {
          turn.status = 'needs_input';
          const labels = choices.map(
            (c, i) =>
              i +
              1 +
              '. ' +
              c.plans.map((p) => agent.describePlan(p)).join(', ')
          );
          stage(
            3,
            'Confirm a reading',
            JSON.stringify({status: 'needs_input', choices: labels})
          );
          send({
            answer:
              'I found another reading. Which action did you mean?\n' +
              labels.join('\n') +
              '\nReply with the number or rephrase the request.'
          });
          return;
        }
        if (rejected) {
          turn.status = 'needs_input';
          stage(3, 'Clarify the reading', JSON.stringify(missing, null, 2));
          send({answer: progress({unread})});
          return;
        }
        if (goals.length === 1 && missing.status === 'unmatched') {
          const passage = await groundReference();
          if (passage.status === 'needs_input' && passage.question) {
            askForRecord(passage);
            return;
          }
          if (passage.status === 'grounded'&&!nativeAttempts.has(passage.requestText)) {
            await execute([passage]);
            return;
          }
        }
        if(!strict&&missing.status==='unmatched'&&clean===text&&goals.length===1&&!unread.length&&
            goals[0].sop===decision.originalReading?.goals[0]){
          const evidence=agent.groundPropositionEvidence({text,sop:goals[0].sop,syntax});
          if(evidence&&agent.isReadOnly(evidence)&&!nativeAttempts.has(evidence.requestText)){
            await execute([evidence]);
            return;
          }
        }
        stage(
          3,
          'Grounding · ' + missing.status,
          JSON.stringify(missing, null, 2)
        );
        send({
          answer: missing.status !== 'ambiguous' && missing.message ||
            progress({unread, disposition: missing})
        });
        return;
      }
      const replan =
        plans.length === 1 && plans[0].referenceOnMiss
          ? groundReference
          : undefined;
      await execute(plans, {replan});
    } catch (error) {
      agent?.observe();
      stage(3, 'Turn interrupted', JSON.stringify({reason: error.message || String(error)}));
      send({answer: 'This turn stopped unexpectedly before I could report a result.', failed: true});
    }
  }
  return {
    handleTurn,
    async acceptsFollowup({text, reader: turnReader = reader}) {
      if (pendingRecord || choices.length || agent?.session.dialogue.pendingQuestion) return true;
      if (!agent || (!proof && !readingText)) return false;
      const [name] = readerOrder(turnReader, retryUnchanged);
      language ??= await createLanguage(name, resources);
      const probe = await language.preview(text, name);
      try {
        if (probe.error || probe.unread.length || probe.goals.length !== 1 ||
            !agent.checkGoal(probe.goals[0].sop).ok) return false;
        const sop = probe.goals[0].sop;
        const evidence = {text, syntax:probe.syntax};
        if (proof) return !strict && agent.groundProof(sop,evidence).status === 'grounded';
        if (!strict && agent.previousSource(sop,evidence).status === 'grounded') return true;
        const {wires} = agent.checkGoal(sop);
        return refersToPassage(wires, readingText) &&
          (await agent.projectSemantic(probe,{text})).status === 'grounded';
      } finally { await probe.close(); }
    },
    releaseSourcePreparation() {
      agent?.releaseSourcePreparation();
    },
    async close() {
      agent?.releaseSourcePreparation();
      for (const choice of choices) await choice.close();
      await language?.close();
      await agent?.store.close();
    }
  };
}

export function createPipeline(options) {
  return conversationWithTextSources(createScopedPipeline, options);
}

if (
  typeof WorkerGlobalScope !== 'undefined' &&
  self instanceof WorkerGlobalScope
) {
  let pipeline;
  self.onmessage = ({data}) => {
    pipeline ??= createPipeline({
      readingText: data.readingText,
      proof: data.proof
    });
    return pipeline.handleTurn(data, (msg) => self.postMessage(msg));
  };
}
