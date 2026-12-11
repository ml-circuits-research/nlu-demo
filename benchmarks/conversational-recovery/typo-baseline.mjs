import {writeFile} from 'node:fs/promises';
import {pathToFileURL} from 'node:url';
const [host,toolkit,output]=process.argv.slice(2);
globalThis.fetch=async input=>{throw Error('Offline diagnostic blocked '+String(input));};
const {createWorkspacePipeline}=await import(pathToFileURL(host+'/scripts/node-pipeline.mjs'));
const p=createWorkspacePipeline({goalToToolRoot:pathToFileURL(toolkit+'/'),interpretationMode:'tolerant'});
const original='How much is 10 multipled 10 times?';
const start=performance.now(),events=[];
try{
    await p.handleTurn({id:1,text:original,reader:'auto',spellingMode:'off'},event=>events.push(event));
}finally{await p.close();}
await writeFile(output,JSON.stringify({original,precedingTurns:[],elapsedMs:performance.now()-start,events},null,2)+'\n',{flag:'wx'});
console.log(events.findLast(event=>typeof event.answer==='string')?.answer);
