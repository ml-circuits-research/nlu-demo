// Prepare runtime inputs independently from response labels or paraphrase annotations.
import {createHash} from 'node:crypto';
import {readFile,writeFile} from 'node:fs/promises';
const [release,output,roundText='1']=process.argv.slice(2);
if(!release||!output||!/^[1-9]\d*$/u.test(roundText)) throw Error('Pass the pinned KVRET development release, a new panel path and an optional positive round number.');
const round=Number(roundText);
const sha=value=>createHash('sha256').update(value).digest('hex');
const bytes=await readFile(release);
if(sha(bytes)!=='b043b02a2d553ffa59c6d0eafb1a3d5b085f28e4ca08b227992921d176fa455b') throw Error('Unexpected release');
const cohorts=new Map();
for(const {scenario,dialogue} of JSON.parse(bytes)){
    const {uuid:id,kb}=scenario;
    const turns=[];
    for(let i=0;i<dialogue.length;i++){
        if(dialogue[i].turn==='driver'&&dialogue[i+1]?.turn==='assistant')
            turns.push({ordinal:i,request:dialogue[i].data.utterance});
    }
    if(!turns.length) continue;
    const domain=scenario.task.intent;
    if(!cohorts.has(domain)) cohorts.set(domain,[]);
    cohorts.get(domain).push({id,domain,turns,title:kb.kb_title??domain,columns:kb.column_names,items:kb.items??[]});
}
const seed='workspace-table-transfer-v1';
const order=(a,b)=>sha(seed+a.id).localeCompare(sha(seed+b.id));
// Rotate by whole dialogue. Later rounds retain the shorter tail of each domain.
const stories=[...cohorts.values()].flatMap(rows=>rows.sort(order).slice((round-1)*30,round*30)).sort(order);
if(!stories.length||(round===1&&stories.length!==90)||new Set(stories.map(row=>row.id)).size!==stories.length) throw Error('Empty or unexpected cohort');
await writeFile(output,JSON.stringify({seed,...(round>1&&{round}),sourceSha256:sha(bytes),cohortSha256:sha(stories.map(s=>s.id).join('\n')),stories}),{flag:'wx'});
console.log(stories.length,'conversations,',stories.reduce((n,row)=>n+row.turns.length,0),'scored user turns');
