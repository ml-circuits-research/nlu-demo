// Report current semantic readings; changed wires require meaning review, not snapshot equality.
import {readFile,writeFile} from 'node:fs/promises';
import {fileURLToPath} from 'node:url';
import {resolve} from 'node:path';
import {describePackagedNlu,importLocalNlu,offlineNluFetch,readNluConfig} from '../receipt-continuation/nlu-config.mjs';
const [output,descriptor,limitText]=process.argv.slice(2);
const limit=limitText===undefined?Infinity:Number(limitText);
if(!output||!(limit===Infinity||Number.isSafeInteger(limit)&&limit>0))
    throw Error('Usage: node replay-readers.mjs NEW_OUTPUT [LOCAL_NLU_CONFIG] [CASE_LIMIT]');
const host=fileURLToPath(new URL('../../',import.meta.url));
let config=await readNluConfig(descriptor);
if(!config){
    const provenance=await describePackagedNlu(host);
    if(!provenance.manifestMatches)throw Error('Packaged reader differs from its manifest');
    const directory=resolve(host,'docs/build/nlu');
    config={directory,modulePath:resolve(directory,'soplang-nlu.mjs'),
        files:Object.fromEntries(Object.keys(provenance.assetSha256).map(name=>[name,resolve(directory,name)])),provenance};
}
globalThis.fetch=offlineNluFetch(config);
const nlu=await importLocalNlu(config);
const corpus=JSON.parse(await readFile(new URL('../../fail-proposal/reader-cases.json',import.meta.url)));
const inputs=['cases','resolved','controls'].flatMap(group=>corpus[group].map(row=>({...row,priorGroup:group}))).slice(0,limit);
const rows=[];
for(const readerName of ['rvss','brainvss']){
    const reader=await nlu.createReader({strategy:nlu[readerName],readings:3});
    try{for(const row of inputs){
        const session=await nlu.createGoalSession({strategy:nlu.goalRules,reader});
        try{
            for(const message of row.context)await session.send(message);
            const packet=await session.send(row.input);
            rows.push({id:row.id,priorGroup:row.priorGroup,reader:readerName,input:row.input,
                context:row.context,goals:packet.goals.map(goal=>goal.sop),error:packet.error});
        }catch(error){rows.push({id:row.id,reader:readerName,exception:String(error)});}
        finally{await session.close();}
    }}finally{await reader.close();}
}
await writeFile(output,JSON.stringify({nlu:config.provenance,scope:'Diagnostic semantic replay only; no final-answer or held-out performance claim.',
    caseCount:inputs.length,rows},null,2)+'\n',{flag:'wx'});
console.log(JSON.stringify({requests:inputs.length,rows:rows.length,exceptions:rows.filter(row=>row.exception).length,
    unread:rows.filter(row=>row.error).length}));
