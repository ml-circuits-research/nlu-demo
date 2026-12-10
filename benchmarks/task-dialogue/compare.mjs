// Compare two frozen structured arms by their final visible replies and cited cells.
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {resolve} from 'node:path';
import {pathToFileURL} from 'node:url';
const [panelFile,toolkit,beforeRun,beforeGrades,afterRun,afterGrades]=process.argv.slice(2);
if (!afterGrades) throw Error('Pass panel, toolkit, baseline run and verdicts, and candidate run and verdicts.');
const load=async path=>JSON.parse(await readFile(path));
const {createTableSource}=await import(new URL('skills/structured-table/source.mjs',pathToFileURL(resolve(toolkit)+'/')));
const [panel,before,left,after,right]=await Promise.all([panelFile,beforeRun,beforeGrades,afterRun,afterGrades].map(load));
assert.ok([before,after].every(arm=>arm.cohortSha256===panel.cohortSha256&&arm.sourceSha256===panel.sourceSha256));
assert.ok([left,right].every(arm=>arm.sampleSha256===panel.cohortSha256));
assert.equal(left.rubricSha256,right.rubricSha256);
assert.equal(left.model,right.model);
for (const [run,grade] of [[before,left],[after,right]]) {
    assert.equal(grade.release,'kvret-'+run.channel);
    assert.ok(grade.batches>0&&grade.calibration.length===grade.batches);
    assert.ok(grade.calibration.every(batch=>batch.paraphrase==='acceptable'&&
        batch.wrongEntity==='plausible_wrong'&&batch.wrongType==='obviously_wrong'));
}
const index=(rows,key)=>new Map(rows.map(row=>[key(row),row]));
const runKey=row=>row.id+'/'+row.ordinal;
const runs=[before,after].map(arm=>index(arm.rows,runKey));
const grades=[left,right].map(arm=>index(arm.rows,row=>row.id));
const useful=label=>['acceptable','partial'].includes(label);
const wrong=label=>['obviously_wrong','plausible_wrong'].includes(label);
const paired={unchanged:0,unchangedVerdictChanged:0,identicalHistoryVerdictChanged:0,changed:0,changedUsefulGains:0,changedUsefulLosses:0,
    changedNewErrors:0,changedRemovedErrors:0};
const evidence=runs.map(()=>({turnsWithCells:0,cells:0,unmatchedCells:0,nonCellWitnesses:0,acceptableWithCells:0,partialWithCells:0}));
const sharedHistoryCounts={...right.totals};
let turns=0;
for (const story of panel.stories) {
    const {id,title,columns,items}=story;
    const table=await createTableSource({id,title,record:columns[0].replaceAll('_',' '),identity:columns[0],
        columns:columns.map(id=>({id,label:id.replaceAll('_',' '),type:'text',bind:true,clarify:true})),
        rows:items.map((cells,i)=>({id:'row_'+i,cells}))});
    let sameHistory=true;
    for (const [i,turn] of story.turns.entries()) {
        turns++;
        const responses=runs.map(map=>map.get(id+'/'+turn.ordinal));
        const labels=grades.map(map=>map.get(id+'/'+(i+1))?.verdict);
        assert.ok(responses.every(row=>typeof row?.answer==='string'&&!row.failed)&&labels.every(Boolean));
        if (responses[0].answer===responses[1].answer) {
            paired.unchanged++;
            if (labels[0]!==labels[1]) {
                paired.unchangedVerdictChanged++;
                if (sameHistory) {
                    paired.identicalHistoryVerdictChanged++;
                    sharedHistoryCounts[labels[1]]--;
                    sharedHistoryCounts[labels[0]]++;
                }
            }
        } else {
            sameHistory=false;
            paired.changed++;
            if (!useful(labels[0])&&useful(labels[1])) paired.changedUsefulGains++;
            if (useful(labels[0])&&!useful(labels[1])) paired.changedUsefulLosses++;
            if (!wrong(labels[0])&&wrong(labels[1])) paired.changedNewErrors++;
            if (wrong(labels[0])&&!wrong(labels[1])) paired.changedRemovedErrors++;
        }
        for (const [arm,response] of responses.entries()) {
            const out=evidence[arm];
            let backed=false;
            for (const w of response.sourceEvidence??[]) {
                if (!Object.hasOwn(w,'rowId')&&!Object.hasOwn(w,'columnId')) {out.nonCellWitnesses++;continue;}
                const actual=table.rows.find(row=>row.id===w.rowId);
                if (w.sourceId!==id||w.version!==table.version||!actual||!columns.includes(w.columnId)||
                    !Object.hasOwn(w,'value')||!Object.is(actual.cells[w.columnId],w.value)) {out.unmatchedCells++;continue;}
                out.cells++;
                backed=true;
            }
            if (backed) {
                out.turnsWithCells++;
                if(labels[arm]==='acceptable') out.acceptableWithCells++;
                if(labels[arm]==='partial') out.partialWithCells++;
            }
        }
    }
}
assert.ok([...runs,...grades].every(map=>map.size===turns));
assert.ok([before,after,left,right].every(file=>file.rows.length===turns));
console.log(JSON.stringify({panel:panel.cohortSha256,turns,baseline:{verdicts:left.totals,evidence:evidence[0]},
    candidate:{verdicts:right.totals,sharedHistoryCounts,evidence:evidence[1]},paired},null,2));
