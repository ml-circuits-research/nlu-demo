import {readFile,writeFile} from 'node:fs/promises';
import {resolve} from 'node:path';
import {pathToFileURL,fileURLToPath} from 'node:url';
import {Worker,isMainThread,workerData,parentPort} from 'node:worker_threads';
import {execFileSync} from 'node:child_process';

const [path,channel,toolkit,output,host]=process.argv.slice(2);
if(!path||!['table','workspace','structured','selected','binding','evidence'].includes(channel)||!toolkit||!output)
    throw Error('Pass panel, source representation, toolkit checkout, new output path and optional host checkout.');
if(isMainThread){
    const {stories,...panel}=JSON.parse(await readFile(path));
    const revision=root=>execFileSync('git',['-C',root,'rev-parse','HEAD'],{encoding:'utf8'}).trim();
    const runtime={node:process.version,toolkit:revision(resolve(toolkit)),host:revision(host??fileURLToPath(new URL('../..',import.meta.url)))};
    const groups=Array.from({length:3},(_,i)=>stories.filter((_,j)=>j%3===i));
    const results=await Promise.all(groups.map(rows=>new Promise((res,rej)=>{
        const worker=new Worker(new URL(import.meta.url),{workerData:rows,argv:process.argv.slice(2)});
        worker.once('error',rej);worker.once('message',res);worker.on('exit',code=>{if(code)rej(Error('Worker exit '+code));});
    })));
    const rows=results.flat();
    if(rows.length!==stories.reduce((n,s)=>n+s.turns.length,0)||rows.some(r=>typeof r.answer!=='string'||r.failed))
        throw Error('Incomplete Node run. Inspect worker output.');
    await writeFile(output,JSON.stringify({...panel,channel,runtime,rows}),{flag:'wx'});
    console.log(rows.length,'visible replies');
}else{
    globalThis.fetch=async()=>{throw Error('Remote services are disabled in this study.');};
    const {createWorkspacePipeline}=await import(host?pathToFileURL(resolve(host,'scripts/node-pipeline.mjs')):new URL('../../scripts/node-pipeline.mjs',import.meta.url));
    const resources={readers:new Map()},rows=[];
    for(const {id,title,turns,items,domain,columns} of workerData){
        const table=items.length?items.map((row,i)=>'Record '+(i+1)+'. '+(columns??Object.keys(row)).filter(k=>Object.hasOwn(row,k)).map(k=>k.replaceAll('_',' ')+': '+row[k]).join('; ')+'.').join('\n'):'The '+title+' table has no supplied rows.';
        const facts=items.map((value,i)=>({id:'row_'+i,identity:'record '+(i+1),concept:String(title),value,source:'selected '+title+' table',status:'accepted'}));
        const structuredTable={id,title,record:columns[0].replaceAll('_',' '),identity:columns[0],
            columns:columns.map(key=>({id:key,label:key.replaceAll('_',' '),type:'text',
                ...(['binding','evidence'].includes(channel) && {bind:true,clarify:true})})),
            rows:items.map((cells,i)=>({id:'row_'+i,cells}))};
        const options=['structured','selected','binding','evidence'].includes(channel)?
            {structuredTable,allowSelectedSource:channel!=='structured',allowTableBinding:['binding','evidence'].includes(channel),
                ...(channel==='evidence' && {allowTableEvidence:true})}:
            channel==='table'?{readingText:table}:{workspace:{facts,questions:[],tasks:[]}};
        const session=createWorkspacePipeline({resources,...options,goalToToolRoot:pathToFileURL(resolve(toolkit)+'/')});
        try {
            for(const [i,{ordinal,request}] of turns.entries()){
                let final,trace,semantic;
                const start=performance.now();
                await session.handleTurn({id:i+1,text:request,reader:'auto',spellingMode:'off'},event=>{
                    if(event.stage===2) semantic=event.detail;
                    if(event.stage===3)trace=JSON.parse(event.detail);
                    if(typeof event.answer==='string')final=event;
                });
                const stages=[trace].flat().filter(Boolean);
                rows.push({id,ordinal,domain,answer:final?.answer,failed:Boolean(final?.failed),sources:final?.sources??[],
                    sourceEvidence:final?.sourceEvidence,epistemic:final?.epistemic,semantic,
                    status:stages.at(-1)?.status,handlers:stages.flatMap(s=>s.calls??[]).map(call=>call.handler??call.tool),elapsedMs:performance.now()-start});
            }
        } finally {await session.close();}
    }
    await Promise.all([...resources.readers.values()].map(r=>r.close?.()));
    await resources.passageQA?.close();await resources.factualStore?.close();
    parentPort.postMessage(rows);
}
