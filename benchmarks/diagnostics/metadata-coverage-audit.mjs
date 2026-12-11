import {readFile,writeFile} from 'node:fs/promises';
import {createHash} from 'node:crypto';
import {resolve} from 'node:path';
import {pathToFileURL} from 'node:url';
import {execFileSync} from 'node:child_process';
const [directory,output,toolkit]=process.argv.slice(2);
if(!directory||!output||!toolkit)throw Error('Usage: node metadata-coverage-audit.mjs PANEL OUTPUT_JSON TOOLKIT_ROOT');
const module=path=>import(pathToFileURL(resolve(toolkit,path)));
const [{parseSop},{decodeValueReference},{stableKey,unboxData},{checkSemanticGoal},{unresolvedRelation}]=await Promise.all([
    module('lib/sop.mjs'),module('lib/values.mjs'),module('lib/terms.mjs'),
    module('lib/semantic-goal.mjs'),module('skills/property-hypotheses/meaning.mjs')]);
const auditToolkit=execFileSync('git',['-C',resolve(toolkit),'rev-parse','HEAD'],{encoding:'utf8'}).trim();

const read=async name=>JSON.parse(await readFile(directory+'/'+name+'.json','utf8'));
const input=await read('input');
const arms={};
const metadata='knowledge.rank-relation-hypotheses', probe='graph.inspect-relation-hypothesis';
const tally=(counter,key)=>counter[key]=(counter[key]??0)+1;
function receipt(observation){
    const wires=parseSop(observation.text).wires;
    const root=wires[0];
    if(root.name!==observation.operation||root.agent!==observation.tool||root.concept!=='tool-result')
        throw Error('Misbound accepted operation');
    const rows=wires.filter(wire=>wire.concept==='typed-fact'&&wire.property==='cognition-result');
    if(rows.length!==1)throw Error('Missing native receipt');
    const payload=unboxData(decodeValueReference(rows[0].theme,wires).value);
    if(payload.tool!==observation.tool)throw Error('Receipt tool mismatch');
    return payload;
}
function constraints(checked){
    const roles=checked.wires?.flatMap(wire=>wire.slots)??[];
    const defined=(...keys)=>roles.some(row=>keys.includes(row.key));
    return [...new Set([
        ...(defined('tense')?['tense']:[]),
        ...(defined('time','duration','frequency')?['explicit-time-duration-frequency']:[]),
        ...(defined('more','less','most','least','standard','minimum','maximum')?['comparison-order-bound']:[]),
        ...(defined('either')?['explicit-alternatives']:[]),
        ...(defined('condition','exception','given','depends')?['conditional-exception-link']:[]),
        ...(roles.some(row=>row.key==='quantity'&&row.value==='asked')?['count-asked']:[]),
        ...(roles.some(row=>row.key==='quantity'&&row.value!=='asked')?['other-quantity']:[]),
        ...(roles.some(row=>row.key==='polarity'&&row.value==='asked')?['polar-question']:[]),
        ...(roles.some(row=>row.key==='polarity'&&row.value==='negative')?['negative']:[]),
    ])];
}
function traceStages(value,out){
    if(Array.isArray(value)){ for(const row of value)traceStages(row,out); return;}
    if(!value||typeof value!=='object')return;
    out.push(value);
    traceStages(value.priorNativeAttempts,out);
    traceStages(value.recoveryTrace,out);
}
for(const name of ['baseline','continuation','lexical','semantic']){
    const source=await read(name);
    const results=new Map();
    const counters={cases:0,failed:0,withAnyTool:0,withCitation:0,withExactlyOneOriginal:0,validExactlyOneOriginal:0,
        projectionCompilableOriginal:0,projectableOriginalShape:{},constraintsAllValidOriginal:{},constraintsProjectedOriginal:{},
        nativeRootShape:{},metadataTurns:0,metadataCalls:0,probeTurns:0,probeCalls:0,
        metadataDispositions:{},probeReasons:{},probeReasonsByTurn:{},probeDirections:{},directionsByReason:{},
        offeredPredicateCount:0,attemptedPredicateCount:0,offeredHypotheses:0,notProbedOffered:0,metadataConstraints:{},
        pendingRoles:{},probeConstraints:{},metadataOutcomes:{},positiveCandidateTurns:0,positiveRowsVisibleTurns:0,
        hypothesesSameNativeScope:0,metadataReceiptsMatched:0,probeReceiptsMatched:0,earlyDefinitiveVerifiedRootTurns:0};
    const offeredPredicates=new Set(), attemptedPredicates=new Set();
    for(const row of source.outcomes){
        const key=row.id+'|'+row.turn;
        if(results.has(key))throw Error('Duplicate turn key');
        counters.cases++; counters.failed+=Number(Boolean(row.failed));
        const stages=[];
        traceStages(row.stages,stages);
        const uniqueCalls=new Map(), observations=new Map(), owners=new Map(), roots=new Set();
        for(const stage of stages){
            const nativeGoal=stage.proof?.find(x=>x.objective?.goal)?.objective?.goal;
            if(nativeGoal?.concept)roots.add(nativeGoal.concept);
            for(const call of stage.calls??[]){
                const id=call.operation+'|'+call.tool;
                const existing=uniqueCalls.get(id);
                if(existing&&stableKey(existing.args)!==stableKey(call.args))throw Error('Conflicting saved calls');
                if(!existing)uniqueCalls.set(id,call);
                if(nativeGoal)owners.set(id,nativeGoal);
            }
            for(const row of stage.checkedObservations??[]){
                const id=row.operation+'|'+row.tool;
                if([metadata,probe].includes(row.tool)&&!observations.has(id))observations.set(id,receipt(row));
            }
        }
        for(const root of roots)tally(counters.nativeRootShape,root);
        const visibleIds=new Set(row.sources?.map(source=>source.id));
        counters.withAnyTool+=Number(uniqueCalls.size>0||row.handlers.length>0);
        counters.withCitation+=Number(Boolean(row.sources?.length));
        counters.earlyDefinitiveVerifiedRootTurns+=Number(stages.some(stage=>stage.status==='solved'&&stage.observation?.epistemic==='observed'&&!stage.openGoal));
        const original=row.interpretation?.description?.circuits??[];
        if(original.length===1){
            counters.withExactlyOneOriginal++;
            const read=checkSemanticGoal(original[0]);
            if(read.ok){
                counters.validExactlyOneOriginal++;
                for(const tag of constraints(read))tally(counters.constraintsAllValidOriginal,tag);
                const ground=unresolvedRelation(original[0]);
                if(ground){
                    counters.projectionCompilableOriginal++;
                    tally(counters.projectableOriginalShape,ground.asked+'/'+ground.answerRole);
                    for(const tag of constraints(read))tally(counters.constraintsProjectedOriginal,tag);
                }
            }
        }
        const caseMetadata=[],caseProbes=[],reasons=new Set(),countedPending=new Set();
        for(const [id,call] of uniqueCalls){
            if(![metadata,probe].includes(call.tool))continue;
            const observed=observations.get(id);
            if(observed&&stableKey(observed.input)!==stableKey(call.args))throw Error('Receipt has mismatched scoped arguments');
            const scope=call.args.request;
            const ground=unresolvedRelation(scope?.sop);
            const metadataContext=constraints(checkSemanticGoal(scope?.sop??''));
            for(const role of metadataContext)tally(call.tool===metadata?counters.metadataConstraints:counters.probeConstraints,role);
            for(const role of ground?.pending??[])countedPending.add(role.role);
            if(ground?.answerClass)countedPending.add('answer-class');
            if(ground?.asked==='count')countedPending.add('requested-count');
            const goal=owners.get(id);
            if(goal&&stableKey(unboxData(goal.input))===stableKey(scope)&&goal.entity===call.args.entity&&goal.field===call.args.field)
                counters.hypothesesSameNativeScope++;
            if(call.tool===metadata){
                counters.metadataCalls++; counters.metadataReceiptsMatched+=Number(Boolean(observed));
                const offered=observed?.value?.ranked??[];
                const disposition=observed?.value?.probe?.reason??(offered.length?'proposed':observed?.status??'unobserved');
                tally(counters.metadataDispositions,disposition);
                counters.offeredHypotheses+=offered.length;
                for(const candidate of offered)offeredPredicates.add(candidate.predicate);
                caseMetadata.push({scope:stableKey(scope),offered:offered.map(item=>item.predicate+'/'+item.direction),disposition});
                continue;
            }
            counters.probeCalls++; counters.probeReceiptsMatched+=Number(Boolean(observed));
            const hypothesis=call.args.hypothesis;
            const disposition=observed?.value?.probe?.reason??observed?.status??'unobserved';
            attemptedPredicates.add(hypothesis.predicate);
            tally(counters.probeReasons,disposition); reasons.add(disposition);
            tally(counters.probeDirections,hypothesis.direction);
            tally(counters.directionsByReason,hypothesis.direction+'/'+disposition);
            const proven=observed?.value?.probe;
            caseProbes.push({scope:stableKey(scope),id:hypothesis.predicate,direction:hypothesis.direction,disposition,
                positive:Boolean(proven?.values?.length),visible:Boolean(proven?.values?.length&&proven?.evidence?.some(e=>e.subject&&visibleIds.has(e.id)))});
        }
        for(const role of countedPending)tally(counters.pendingRoles,role);
        for(const reason of reasons)tally(counters.probeReasonsByTurn,reason);
        const positive=caseProbes.some(row=>row.positive),visible=caseProbes.some(row=>row.visible);
        counters.positiveCandidateTurns+=Number(positive);counters.positiveRowsVisibleTurns+=Number(visible);
        counters.metadataTurns+=Number(Boolean(caseMetadata.length));counters.probeTurns+=Number(Boolean(caseProbes.length));
        for(const m of caseMetadata){
            const probed=new Set(caseProbes.filter(p=>p.scope===m.scope).map(p=>p.id+'/'+p.direction));
            counters.notProbedOffered+=m.offered.filter(item=>!probed.has(item)).length;
        }
        results.set(key,{metadata:caseMetadata,probes:caseProbes,positive,visible,answer:row.answer,sources:row.sources});
    }
    if(results.size!==input.cases.length||input.cases.some(row=>![...results.keys()].some(key=>key.startsWith(row.id+'|'))))
        throw Error('Panel rows differ');
    counters.offeredPredicateCount=offeredPredicates.size;
    counters.attemptedPredicateCount=attemptedPredicates.size;
    arms[name]={counters,results};
}
const paired={};
for(const [name,arm] of Object.entries(arms).filter(([key])=>key!=='baseline')){
    const prior=arms.baseline.results;
    paired['baseline/'+name]={answerOrCitationChanged:[...arm.results].filter(([key,result])=>
        result.answer!==prior.get(key).answer||stableKey(result.sources)!==stableKey(prior.get(key).sources)).length};
}
const lexical=arms.lexical.results,semantic=arms.semantic.results;
paired.retriever={bothMetadata:0,bothProbes:0,onlyLexicalProbes:0,onlySemanticProbes:0,
    sameOrderedHypotheses:0,sameOrderedProbes:0,anySharedAttempt:0,positiveBoth:0,positiveLexicalOnly:0,
    positiveSemanticOnly:0,visibleBoth:0,visibleLexicalOnly:0,visibleSemanticOnly:0,
    changedAnswerOrSource:0};
for(const [key,l] of lexical){
    const s=semantic.get(key);
    const p=paired.retriever;
    if(l.metadata.length&&s.metadata.length){
        p.bothMetadata++;
        p.sameOrderedHypotheses+=Number(stableKey(l.metadata.flatMap(row=>row.offered))===stableKey(s.metadata.flatMap(row=>row.offered)));
    }
    const list=row=>row.probes.map(probe=>probe.id+'/'+probe.direction);
    if(l.probes.length&&s.probes.length){
        p.bothProbes++;
        p.sameOrderedProbes+=Number(stableKey(list(l))===stableKey(list(s)));
        p.anySharedAttempt+=Number(list(l).some(item=>list(s).includes(item)));
    }
    p.onlyLexicalProbes+=Number(Boolean(l.probes.length&&!s.probes.length));
    p.onlySemanticProbes+=Number(Boolean(s.probes.length&&!l.probes.length));
    for(const field of ['positive','visible']){
        if(l[field]&&s[field])p[field+'Both']++;
        if(l[field]&&!s[field])p[field+'LexicalOnly']++;
        if(!l[field]&&s[field])p[field+'SemanticOnly']++;
    }
    p.changedAnswerOrSource+=Number(l.answer!==s.answer||stableKey(l.sources)!==stableKey(s.sources));
}
const report={auditToolkit,inputs:Object.fromEntries(await Promise.all(['input','baseline','continuation','lexical','semantic'].map(async name=>
    [name,createHash('sha256').update(await readFile(directory+'/'+name+'.json')).digest('hex')]))),
    arms:Object.fromEntries(Object.entries(arms).map(([name,arm])=>[name,arm.counters])),paired};
await writeFile(output,JSON.stringify(report,null,2)+'\n',{flag:'wx'});
console.log(report.paired);
