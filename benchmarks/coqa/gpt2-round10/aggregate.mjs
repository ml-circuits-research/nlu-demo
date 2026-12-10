import {readFile} from 'node:fs/promises';
import {createHash} from 'node:crypto';
import {resolve} from 'node:path';

const [run, circuit]=process.argv.slice(2);
if(!run||!circuit)throw Error('Supply the local GPT-2 run directory and the frozen Circuit Chat R10 directory.');
const load=async (dir,name)=>{
    const bytes=await readFile(resolve(dir,name));
    return {sha256:createHash('sha256').update(bytes).digest('hex'),data:JSON.parse(bytes)};
};
const judgeNames=['semantic.json','r10-base-verdicts.json','r10-final-verdicts.json'];
const graded=await Promise.all(judgeNames.map((name,index)=>load(index===0?run:circuit,name)));
const [gpt,base,candidate]=graded.map(file=>file.data);
const model=await load(run,'official.json');
const chats=await Promise.all(['baseline','candidate'].map(arm=>load(circuit,'round10-'+arm+'-turns.json')));
for (const arm of [gpt,base,candidate]) {
    if(arm.model!==gpt.model || arm.sampleSha256!==gpt.sampleSha256 || arm.rubricSha256!==gpt.rubricSha256 ||
        arm.questions!==257 || arm.rows.length!==257 || arm.batches!==8 ||
        arm.rows.some((row,index)=>row.id!==gpt.rows[index].id))
        throw Error('Judgments do not describe the same panel, grader and rubric.');
}
for (const arm of chats) {
    if (arm.data.length!==257 || arm.data.some(row=>row.failed) ||
        new Set(arm.data.map(row=>row.key)).size!==257) throw Error('Incomplete actual chat traces');
}
const mean=(rows,metric)=>100*rows.reduce((total,row)=>total+row.official[metric],0)/rows.length;
function summarize(arm,trace) {
    const groups={all:arm.rows,first:arm.rows.filter(row=>row.id.endsWith('/1')),
        later:arm.rows.filter(row=>!row.id.endsWith('/1'))};
    const officials=Object.fromEntries(Object.entries(groups).map(([name,rows])=>[name,{
        turns:rows.length,em:mean(rows,'em'),f1:mean(rows,'f1'),
        acceptable:rows.filter(row=>row.verdict==='acceptable').length
    }]));
    return {officials, semantic:arm.totals, categories:arm.categories, referenceDisagreements:arm.referenceDisagreements,
        controlTriples:arm.calibration.filter(row=>row.paraphrase==='acceptable'&&
            row.wrongEntity==='plausible_wrong'&&row.wrongType==='obviously_wrong').length,
        trace:trace && {visibleCitations:trace.filter(row=>row.sources?.length).length,
            verified:trace.filter(row=>row.verified?.length).length,
            candidateCitations:trace.filter(row=>row.sources?.some(citation=>citation.quote)).length,
            turnsWithReportedCalls:trace.filter(row=>row.handlers?.length).length}};
}
function paired(a,b,metric){
    const value=row=>metric==='semantic'?Number(row.verdict==='acceptable'):row.official[metric];
    const differences=a.rows.map((row,index)=>value(row)-value(b.rows[index]));
    return {aWins:differences.filter(x=>x>0).length, bWins:differences.filter(x=>x<0).length,
        tied:differences.filter(x=>x===0).length,
        differencePp:100*differences.reduce((sum,value)=>sum+value,0)/differences.length};
}
const compare=(a,b)=>Object.fromEntries(['em','f1','semantic'].map(metric=>[metric,paired(a,b,metric)]));
console.log(JSON.stringify({panel:gpt.sampleSha256,rubric:gpt.rubricSha256,judgeModel:gpt.model,
    inputs:{graded:graded.map(file=>file.sha256),actualCircuitTraces:chats.map(file=>file.sha256),generation:model.sha256},
    generation:model.data, arms:{gpt:summarize(gpt), circuitBaseline:summarize(base,chats[0].data),
    circuitCandidate:summarize(candidate,chats[1].data)},paired:{gptVsCircuitBaseline:compare(gpt,base),
    gptVsCircuitCandidate:compare(gpt,candidate),circuitCandidateVsBaseline:compare(candidate,base)}},null,2));
