import {readFile,writeFile} from 'node:fs/promises';
import {createHash} from 'node:crypto';
import {execFileSync} from 'node:child_process';
import {isDeepStrictEqual} from 'node:util';
import {resolve} from 'node:path';
import {pathToFileURL} from 'node:url';
import {createWorkspacePipeline} from '../../scripts/node-pipeline.mjs';

const [goalPath,outPath] = process.argv.slice(2);
if (!goalPath || !outPath) throw Error('Pass goal-to-tool checkout and a new output JSON path.');
const goal = pathToFileURL(resolve(goalPath)+'/');
const get = path => import(new URL(path,goal));
const read = path => readFile(new URL(path,goal),'utf8');
const source = await readFile(new URL('./cases.json', import.meta.url));
const sha = bytes=>createHash('sha256').update(bytes).digest('hex');
const {cases,seed}=JSON.parse(source);
if (cases.length!==180 || new Set(cases.map(item=>item.id)).size!==cases.length) throw Error('Unexpected cohort');
const rows = [];
const [thinking,dialogue,contracts,simFile,simWorkspace,availability,defaults,roles] = await Promise.all([
    get('lib/thinking-session.mjs'),get('lib/dialogue.mjs'),get('lib/contracts.mjs'),get('lib/simulation.mjs'),
    get('lib/workspace-simulation.mjs'),get('examples/availability/register.mjs'), get('tools/default/index.mjs'),
    get('skills/agenda-routing/catalog.mjs'),
]);
const catalogs = {fs:await read('catalog/tools.sop'),activation:await read('examples/workspace/catalog.sop'),
    availability:await read('examples/availability/catalog.sop')};
const availabilityAdapter=await availability.registerAvailabilityTools(contracts.loadCatalog(catalogs.availability));
const toolDefinitions=(await get('tools/conversation-tools.mjs')).conversationToolDefinitions;
const definitions=defaults.defaultTools.filter(tool=>['math.rational.evaluate','math.statistics.describe','question.list',
    'task.list','task.suspend','task.progress','task.inspect','history.summarize','history.list-turns','history.get-task-status',
    'history.get-request'].includes(tool.name));
const shippedPolicy=(await read('catalog/default/intent-providers.sop')).split('\n');
const providers=shippedPolicy.filter(line=>line.includes('routing.effect')&&definitions.some(tool=>line.includes('tool="'+tool.name+'"')));
const policy=shippedPolicy.filter(line=>line.includes('routing.intent')&&providers.some(provider=>provider.includes('intent=$'+line.split(' ')[0].slice(1)+' '))).concat(providers).join('\n');
const compiled=roles.installIntentRoles(defaults.buildToolCatalog(definitions),policy);
const fetchBefore=globalThis.fetch;
globalThis.fetch=async ()=>{throw Error('Benchmark blocks external network access');};
const resources={readers:new Map()};
const rev=directory=>execFileSync('git',['-C',directory,'rev-parse','HEAD'],{encoding:'utf8'}).trim();
const stateEqual=(left,right)=>isDeepStrictEqual(left,right);
const visible=(text,item)=>typeof text==='string'&&item.visible.every(x=>new RegExp(x,'iu').test(text)) &&
    !(item.forbidden??[]).some(x=>new RegExp(x,'iu').test(text));
const at=(value,path)=>path.split('.').reduce((part,key)=>part?.[key],value);
const valueOkay=(value,item)=>item.fields?.every(rule=>Object.hasOwn(rule,'approx')
    ? typeof at(value,rule.path)==='number'&&Math.abs(at(value,rule.path)-rule.approx)<1e-9
    : isDeepStrictEqual(at(value,rule.path),rule.is))??true;
const positive=item=>!item.expectedStatus||item.expectedStatus==='solved';
function score(item, observed) {
    const expectedStatus=item.expectedStatus??'solved';
    const success=observed.status===expectedStatus;
    return {...observed,visible:visible(observed.text,item),success,
        pass:success&&observed.valueOK===true&&observed.stateOK===true&&visible(observed.text,item)};
}

async function runMvp(item) {
    const simulation=item.mvp==='fs'?simFile.createSimulation({stateText:item.stateText})
        :item.mvp==='activation'?simWorkspace.createWorkspaceSimulation({stateText:item.stateText}):null;
    const invoke=simulation?.invoke??availabilityAdapter.invoke;
    const before=simulation?.snapshot();
    const session=dialogue.createDialogue({catalogText:catalogs[item.mvp],invoke,contextText:item.context,
        sessionId:item.id.replaceAll('-','_'),runOptions:{limits:{maxSteps:25}}});
    const requestText=item.request??availability.availabilityRequest(item.windows,item.duration);
    const response=await session.submit({requestText});
    const after=simulation?.snapshot();
    let stateOK=stateEqual(before,after)&&(!simulation||simulation.effects.length===0);
    if(item.state==='copy'){
        const delta=after.files.filter(file=>!before.files.some(old=>old.path===file.path));
        stateOK=delta.length===1&&delta[0].path===item.target&&delta[0].text===item.payload &&
            stateEqual({...after,files:after.files.filter(file=>file.path!==item.target)},before)&&simulation.effects.length===1;
    }else if(item.state==='activate'){
        const old=before.resources.find(resource=>resource.name===item.target);
        const changed={...old,status:'active',version:old.version+1};
        stateOK=stateEqual(after,{...before,resources:before.resources.map(resource=>resource===old?changed:resource)})
            &&simulation.effects.length===1;
    }
    const facts=response.result?.facts??[];
    const witness=item.fact && facts.find(fact=>fact.concept===item.fact&&Object.entries(item.factFields)
        .every(([key,value])=>stateEqual(fact[key],value)));
    const valueOK= item.mvp==='availability'?Boolean(witness):item.fact?Boolean(witness)===positive(item):true;
    return score(item,{status:response.status,text:response.cnlText,valueOK,stateOK,calls:response.result?.calls?.length??0,
        witness:witness??null,effects:simulation?.effects.length??0});
}

async function runOracle(item) {
    const session=thinking.createThinkingSession({definitions,compiled,...structuredClone(item.workspace??{}),
        historySource:()=>structuredClone(item.history??[])});
    const before=session.workspace.view();
    const response=await session.submitText(defaults.cognitiveRequest(item.intent,item.input));
    const after=session.workspace.view();
    let stateOK=stateEqual(before,after);
    if(item.state==='suspend'){
        const old=before.tasks.find(task=>task.id===item.input.taskId);
        stateOK=after.revision===before.revision+1&&after.events.length===before.events.length+1&&
            after.tasks.find(task=>task.id===old.id)?.status==='suspended'&&
            stateEqual(after.tasks.filter(row=>row.id!==old.id),before.tasks.filter(row=>row.id!==old.id))&&
            stateEqual(after.facts,before.facts)&&stateEqual(after.questions,before.questions);
    }
    return score(item,{status:response.status,text:response.cnlText,valueOK:valueOkay(response.observation?.value,item),
        stateOK,calls:response.result?.calls?.length??0,effects:after.events.length-before.events.length,
        witness:response.observation?.value??null});
}

async function runEnglish(item){
    const pipeline=createWorkspacePipeline({goalToToolRoot:goal,resources,workspace:structuredClone(item.workspace??{facts:[],tasks:[],questions:[]}),
        history:structuredClone(item.history??[])});
    async function send(id,text){
        let final={},trace=null,semantic=null;
        await pipeline.handleTurn({id,text,reader:'auto',spell:false},event=>{
            if (event.stage===2) semantic=event.detail;
            if (event.stage===3) {
                try { trace=JSON.parse(event.detail); } catch { trace=null; }
            }
            if('answer' in event)final=event;
        });
        return {...final,trace,semantic};
    }
    try {
        const response=await send(1,item.english);
        const trace=Array.isArray(response.trace)?response.trace:[response.trace].filter(Boolean);
        const calls=trace.flatMap(row=>row.calls??[]);
        const values=trace.flatMap(row=>[row.observation?.value,row.result?.observation?.value,...(row.sourceObservations??[]).map(obs=>obs.value)]).filter(Boolean);
        const stateWitness = item.state==='suspend' ? await send(2,'List the workspace tasks.') : null;
        const afterTrace = stateWitness && (Array.isArray(stateWitness.trace)?stateWitness.trace:[stateWitness.trace]);
        const taskRows = afterTrace?.map(x=>x?.observation?.value?.rows).find(Array.isArray);
        const requestedTask = item.workspace?.tasks?.[0];
        const readback = taskRows?.find(row=>row.id===requestedTask?.id)?.status ?? null;
        const stateOK = item.state==='suspend' ? (readback===null?null:readback==='suspended')
            : !calls.some(call=>['write','effect','external'].includes(call.kind)||toolDefinitions.some(tool=>tool.kind==='write'&&[call.tool,call.handler].includes(tool.name)));
        const status=response.failed?'error':trace.at(-1)?.status??'no-trace';
        const valueOK=item.fields?.length ? values.some(value=>valueOkay(value,item)) : true;
        return score(item,{status,text:response.answer??'',failed:Boolean(response.failed),valueOK,stateOK,
            stateCheck:item.state==='suspend'?'observed-readback':'trace-guard-only',readback,calls:calls.length,
            handlers:calls.map(call=>call.tool??call.handler),semantic:response.semantic,attempts:response.interpretation?.attempts??[]});
    } finally {await pipeline.close();}
}

const start=performance.now();
try {
    for(const [index,item] of cases.entries()){
        const begin=performance.now();
        const oracle=await (item.mvp?runMvp(item):runOracle(item));
        const oracleMs=performance.now()-begin, liveStart=performance.now();
        const english=item.english?await runEnglish(item):null;
        rows.push({id:item.id,family:item.family,expectedStatus:item.expectedStatus??'solved',
            oracle,oracleMs,english,englishMs:english?performance.now()-liveStart:null});
        if(index%24===23) console.error(index+1,'/',cases.length);
    }
}finally{
    await Promise.all([...resources.readers.values()].map(reader=>reader.close?.()));
    globalThis.fetch=fetchBefore;
}
function total(items){
    return {n:items.length,completed:items.filter(row=>row.success).length,
        useful:items.filter(row=>row.visible).length,receipt:items.filter(row=>row.valueOK).length,
        state:items.filter(row=>row.stateOK===true).length,verifiedSideEffectMiss:items.filter(row=>row.stateOK===false).length,
        unknownState:items.filter(row=>row.stateOK===null).length,pass:items.filter(row=>row.pass).length};
}
const summarize=items=>({oracle:total(items.map(row=>row.oracle)),english:total(items.map(row=>row.english).filter(Boolean))});
const summary={all:summarize(rows),families:Object.fromEntries([...new Set(rows.map(row=>row.family))]
    .map(family=>[family,summarize(rows.filter(row=>row.family===family))]))};
const runtime={node:process.version,goal:rev(goalPath),demo:rev(new URL('../..',import.meta.url).pathname),
    fixtureSha256:sha(source),seed,ms:performance.now()-start};
await writeFile(outPath,JSON.stringify({runtime,summary,rows},null,2)+'\n',{flag:'wx'});
console.log(JSON.stringify({runtime,summary},null,2));
