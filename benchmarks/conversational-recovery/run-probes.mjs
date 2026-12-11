import {readFile,writeFile} from 'node:fs/promises';
import {pathToFileURL} from 'node:url';
import {createHash} from 'node:crypto';
const [host,toolkit,freeze,output]=process.argv.slice(2);
globalThis.fetch=async input=>{throw Error('Offline diagnostic blocked '+String(input));};
const {createWorkspacePipeline}=await import(pathToFileURL(host+'/scripts/node-pipeline.mjs'));
const bytes=await readFile(freeze);
const {controls,regression,holdout}=JSON.parse(bytes);
const resources={readers:new Map()},conversations=[];
for(const group of [['regression',regression],['holdout',holdout]])
    for(const {id,turns} of group[1])
        for(const spellingMode of controls.spellingModes){
            const pipeline=createWorkspacePipeline({resources,goalToToolRoot:pathToFileURL(toolkit+'/'),
                interpretationMode:controls.interpretationMode});
            const outcomes=[];
            try{
                for(const [index,turn] of turns.entries()){
                    const start=performance.now(),events=[];
                    await pipeline.handleTurn({id:index+1,text:turn.text,reader:controls.reader,spellingMode},
                        event=>events.push(event));
                    const final=events.findLast(event=>typeof event.answer==='string');
                    if(!final)throw Error('No final answer for '+id+' turn '+(index+1));
                    outcomes.push({original:turn.text,elapsedMs:performance.now()-start,final,events});
                }
            }finally{await pipeline.close();}
            conversations.push({cohort:group[0],id,spellingMode,outcomes});
        }
await Promise.all([...resources.readers.values()].map(reader=>reader.close()));
await resources.passageQA?.close();
await (await resources.factualStore)?.close();
await writeFile(output,JSON.stringify({freezeSha256:createHash('sha256').update(bytes).digest('hex'),conversations}),{flag:'wx'});
console.log(conversations.length+' conversation runs complete');
