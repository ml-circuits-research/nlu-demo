import {readFile} from 'node:fs/promises';
import {fileURLToPath} from 'node:url';
import {parentPort,workerData} from 'node:worker_threads';
import {createLanguage} from '../docs/language.mjs';

const assets=new URL('../docs/build/',import.meta.url);
globalThis.fetch=async (input,init)=>{
  const url=new URL(input instanceof Request?input.url:String(input));
  if (url.protocol!=='file:' || !url.href.startsWith(assets.href)) throw Error('Source preparation uses only local reader assets.');
  const file=await readFile(fileURLToPath(url),{signal:init?.signal});
  return new Response(file);
};
const {checkSemanticGoal}=await import(new URL('lib/semantic-goal.mjs',workerData.goalToToolRoot));
const resources={readers:new Map()};

parentPort.on('message',async ({id,text,ranges,maxResultBytes})=>{
  try {
    const language=await createLanguage('rvss',resources);
    let resultBytes=4, limited=false;
    const assertions=[];
    try {
      for (const {start,end} of ranges) {
        const candidate=await language.preview(text.slice(start,end));
        try {
          const goals=!candidate.error&&!candidate.unread?.length
            ? candidate.goals.filter(goal=>checkSemanticGoal(goal.sop).ok).map(goal=>goal.sop)
            : [];
          const row={start,end,goals};
          resultBytes+=Buffer.byteLength(JSON.stringify(row),'utf16le')+2;
          if (resultBytes>maxResultBytes) {
            limited=true;
            break;
          }
          assertions.push(row);
        } finally {await candidate.close();}
      }
    } finally {await language.close();}
    parentPort.postMessage(limited?{id,status:'limit'}:{id,status:'ready',assertions});
  } catch {
    parentPort.postMessage({id,status:'error'});
  }
});
