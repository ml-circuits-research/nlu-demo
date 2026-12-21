/** Read saved Node traces only. Findings describe explored branches, not global impossibility. */
import {readFile,writeFile} from 'node:fs/promises';
import {createHash} from 'node:crypto';

const [output,...inputs]=process.argv.slice(2);
if(!output||!inputs.length)throw Error('Usage: node native-gap-audit.mjs OUTPUT_JSON SAVED_RUN_JSON...');
const increment=(map,key)=>map[key]=(map[key]??0)+1;
const hash=value=>createHash('sha256').update(value).digest('hex');
function stages(rows){
    const found=[];
    const visit=row=>{
        if(!row||typeof row!=='object')return;
        if(Array.isArray(row)){row.forEach(visit);return;}
        if(row.status||row.calls||row.proof)found.push(row);
        for(const key of ['previous','priorNativeAttempts','recoveryTrace','checkedObservations'])visit(row[key]);
    };
    visit(rows);
    return found;
}
const reports=[];
for(const input of inputs){
    const bytes=await readFile(input),run=JSON.parse(bytes);
    if(!Array.isArray(run.outcomes))throw Error('Expected saved Node outcomes: '+input);
    const totals={},categories={},searchRejections={},pendingRoles={},records=[];
    for(const turn of run.outcomes){
        const trace=stages(turn.stages),issues=new Set(),rejections=new Set(),pending=new Set();
        const calls=new Map(),receipts=new Map();
        let boundedSearch=false,incompleteSearch=false,hasCandidate=false,hasObserved=false,hasProof=false;
        for(const step of trace){
            for(const call of step.calls??[])calls.set(JSON.stringify([call.operation,call.tool,call.args]),call);
            for(const receipt of step.attempts??[]){
                receipts.set(JSON.stringify(receipt),receipt);
                if(receipt.status==='ok'&&receipt.usable===true){
                    hasCandidate ||= receipt.epistemic==='candidate';
                    hasObserved ||= receipt.epistemic==='observed';
                }
            }
            for(const issue of step.blockers??[])if(issue.category)issues.add(issue.category);
            for(const node of step.projection?.queryGraph?.nodes??[]){
                for(const slot of node.pending??[])pending.add(slot.role);
                for(const slot of node.criterion?.frameSlots??[])if(slot.state==='pending')pending.add(slot.role);
            }
            const latest=step.proof?.at(-1);
            hasProof ||= Boolean(latest);
            const search=latest?.search;
            boundedSearch ||= search?.status==='budget'||search?.complete===false||search?.failure?.truncated===true;
            incompleteSearch ||= Boolean(search)&&search.complete!==true;
            for(const failure of search?.failure?.events??[])rejections.add(failure.kind);
        }
        issues.forEach(key=>increment(categories,key));
        rejections.forEach(key=>increment(searchRejections,key));
        pending.forEach(key=>increment(pendingRoles,key));
        const record={id:turn.id,turn:turn.turn,actualCalls:calls.size,retainedReceipts:receipts.size,
            hasCandidateReceipt:hasCandidate,hasObservedReceipt:hasObserved,hasPlannerAssessment:hasProof,
            hasCategorizedBlocker:issues.size>0,boundedSearch,incompleteSearch,
            blockerCategories:[...issues].sort(),searchRejectionKinds:[...rejections].sort(),
            unimplementedQueryRoles:[...pending].sort(),citedFinal:(turn.sources?.length??0)>0,
            finalExecutionFailure:turn.failed===true};
        for(const [key,value]of Object.entries(record))if(typeof value==='boolean'&&value)increment(totals,key);
        records.push(record);
    }
    reports.push({inputSha256:hash(bytes),host:run.host,toolkit:run.toolkit,turns:run.outcomes.length,
        totals,blockerCategoryTurns:categories,searchRejectionTurns:searchRejections,pendingRoleTurns:pendingRoles,records});
}
await writeFile(output,JSON.stringify({scope:'Saved attempts only; all counters count turns, not causal prevalence.',
    limits:['A candidate receipt does not establish that it answers the question.',
        'A scoped source miss is not proof of missing knowledge.',
        'Absence of a recorded missing-capability finding is not evidence that all needed operators exist.',
        'Pending roles describe retained query obligations, not adjudicated reader errors.',
        'Candidate and observed receipts can coexist in the same turn; categories overlap.',
        'No automatic acceptable-answer labels or global impossibility conclusions are assigned.'],reports},null,2)+'\n',{flag:'wx'});
console.log(JSON.stringify(reports.map(({records,...summary})=>summary),null,2));
