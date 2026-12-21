// Turn local Node traces into ordered, reference-free predictions for the shared verdict rubric.
import {readFile,writeFile} from 'node:fs/promises';
import {createHash} from 'node:crypto';
const [round,path,release,output]=process.argv.slice(2);
if(!output) throw Error('Pass round number, local traces, release name and output path.');
const {rounds}=JSON.parse(await readFile(new URL('../rounds.json',import.meta.url)));
const panel=rounds.find(p=>p.round===Number(round));
const rows=JSON.parse(await readFile(path));
const order=new Map(panel.ids.map((id,i)=>[id,i]));
if (createHash('sha256').update(panel.ids.join('\n')).digest('hex')!==panel.sampleSha256||
    rows.length!==panel.turns||rows.some(t=>!order.has(t.id)||typeof t.answer!=='string'||t.failed)||
    new Set(rows.map(t=>t.id+'/'+t.turn)).size!==panel.turns) throw Error('Incomplete or mismatched panel');
const predictions=rows.sort((a,b)=>order.get(a.id)-order.get(b.id)||a.turn-b.turn)
    .map(t=>({conversation:t.id,turn:t.turn,answer:t.answer}));
await writeFile(output,JSON.stringify({release,datasetSha256:'dfa367a9733ce53222918d0231d9b3bedc2b8ee831a2845f62dfc70701f2540a',
    sampleSha256:panel.sampleSha256,predictions}),{flag:'wx'});
