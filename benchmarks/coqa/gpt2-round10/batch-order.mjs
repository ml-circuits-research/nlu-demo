import {readFile,writeFile} from 'node:fs/promises';
const [modelFile,circuitFile,out]=process.argv.slice(2);
const load=async name=>JSON.parse(await readFile(name,'utf8'));
const prediction=await load(modelFile), paired=await load(circuitFile);
const id=row=>row.conversation+'/'+row.turn;
if(prediction.datasetSha256!==paired.datasetSha256 || prediction.sampleSha256!==paired.sampleSha256)
    throw Error('The panels are not identical');
const byId=new Map(prediction.predictions.map(row=>[id(row),row]));
const ordered=paired.predictions.map(row=>byId.get(id(row)));
if (ordered.length!==257 || ordered.some(row=>!row) || new Set(ordered.map(id)).size!==257 || byId.size!==257)
    throw Error('Incomplete matched predictions');
await writeFile(out,JSON.stringify({...prediction,predictions:ordered},null,2)+'\n');
