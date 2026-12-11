import {readFile,writeFile} from 'node:fs/promises';
import {resolve} from 'node:path';
import {pathToFileURL} from 'node:url';
import {execFileSync} from 'node:child_process';

const [input,output,toolkit,...names]=process.argv.slice(2);
if(!input||!output||!toolkit||!names.length)
    throw Error('Usage: node rdf-receipt-audit.mjs RUN_JSON OUTPUT_JSON TOOLKIT_ROOT TOOL_NAME [...]');
const module=path=>import(pathToFileURL(resolve(toolkit,path)));
const [{parseSop},{decodeValueReference},{unboxData,stableKey}]=await Promise.all([
    module('lib/sop.mjs'),module('lib/values.mjs'),module('lib/terms.mjs')]);
const run=JSON.parse(await readFile(input,'utf8'));
const selected=new Set(names);
function* stages(value){
    if(Array.isArray(value)){for(const item of value)yield* stages(item);}
    else if(value&&typeof value==='object'){
        yield value;yield* stages(value.priorNativeAttempts);yield* stages(value.recoveryTrace);
    }
}
const tally={},rows=[];
for(const turn of run.outcomes){
    const seen=new Map();
    for(const stage of stages(turn.stages))for(const observation of stage.checkedObservations??[]){
        if(!selected.has(observation.tool))continue;
        const key=observation.operation+'|'+observation.tool;
        if(seen.has(key)){
            if(seen.get(key)!==observation.text)throw Error('Conflicting accepted operation');
            continue;
        }
        seen.set(key,observation.text);
        const wires=parseSop(observation.text).wires;
        const root=wires[0];
        const facts=wires.filter(wire=>wire.concept==='typed-fact'&&wire.property==='cognition-result');
        if(root.name!==observation.operation||root.agent!==observation.tool||root.concept!=='tool-result'||facts.length!==1)
            throw Error('Misbound source receipt');
        const receipt=unboxData(decodeValueReference(facts[0].theme,wires).value);
        if(receipt.tool!==observation.tool)throw Error('Receipt tool mismatch');
        const call=stage.calls?.find(row=>row.operation===observation.operation&&row.tool===observation.tool);
        if(!call||stableKey(receipt.input)!==stableKey(call.args.input??call.args))
            throw Error('Source receipt arguments differ');
        const payload=receipt.value?.probe??receipt.value;
        const reason=payload?.reason;
        const outcome=observation.tool+'/'+receipt.status+'/'+(reason??'');
        tally[outcome]=(tally[outcome]??0)+1;
        rows.push({id:turn.id,turn:turn.turn,tool:observation.tool,status:receipt.status,reason,
            valueKeys:Object.keys(receipt.value??{}),values:payload?.values?.length??0,
            ...(payload?.sourcePredicate&&{predicate:payload.sourcePredicate,
                direction:payload.hypothesis?.direction,
                predicateCovered:payload.predicateCovered,
                termKinds:(payload.values??[]).map(value=>value.term?.[0]).filter(Boolean)}),
            evidence:receipt.evidence?.length??0});
    }
}
await writeFile(output,JSON.stringify({auditToolkit:execFileSync('git',['-C',resolve(toolkit),'rev-parse','HEAD'],
    {encoding:'utf8'}).trim(),toolkit:run.toolkit,panelSha256:run.panelSha256,tally,rows},null,2)+'\n',{flag:'wx'});
console.log(JSON.stringify(tally));
