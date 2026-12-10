// Summarize final-answer judgments by the observable stopping point of a Node turn.
import {readFile} from 'node:fs/promises';
const [tracePath,chatPath,gptPath]=process.argv.slice(2);
if (!tracePath||!chatPath||!gptPath) throw Error('Pass the Circuit Chat turn traces, corresponding verdicts and matched GPT-2 verdicts.');
const [traces,chat,gpt]=await Promise.all([tracePath,chatPath,gptPath].map(async path=>JSON.parse(await readFile(path))));
if(chat.sampleSha256!==gpt.sampleSha256||chat.rubricSha256!==gpt.rubricSha256) throw Error('Mismatched cohorts or rubrics');
const labels=data=>new Map(data.rows.map(row=>[row.id,row.verdict]));
const chatLabels=labels(chat),gptLabels=labels(gpt),seen=new Set(),stages={};
for(const turn of traces) {
    if(seen.has(turn.key)||!chatLabels.has(turn.key)||!gptLabels.has(turn.key)||turn.failed) throw Error('Incomplete or duplicate trace');
    seen.add(turn.key);
    const stage=!turn.handlers.length?'before-first-call':turn.sources.length?'called-with-citation':'called-without-citation';
    const row=stages[stage]??={turns:0,chatAcceptable:0,gptAcceptable:0,chatOnly:0,gptOnly:0,chatUnanswered:0};
    const ours=chatLabels.get(turn.key)==='acceptable',theirs=gptLabels.get(turn.key)==='acceptable';
    row.turns++;
    row.chatAcceptable+=Number(ours);
    row.gptAcceptable+=Number(theirs);
    row.chatOnly+=Number(ours&&!theirs);
    row.gptOnly+=Number(theirs&&!ours);
    row.chatUnanswered+=Number(chatLabels.get(turn.key)==='unanswered');
}
if(seen.size!==chatLabels.size||seen.size!==gptLabels.size) throw Error('Missing traces');
console.log(JSON.stringify(stages,null,2));
