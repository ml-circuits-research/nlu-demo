import {readFile} from 'node:fs/promises';
import {createWriteStream} from 'node:fs';
import {once} from 'node:events';
import {pipeline} from 'node:stream/promises';
import {createGzip} from 'node:zlib';
import {pathToFileURL} from 'node:url';
const [dir,filename,arm,output]=process.argv.slice(2);
const {checkCircuit,checkSchema,loadSchema}=await import(pathToFileURL(dir+'/upstream/lib/schema.mjs'));
const text=await readFile(dir+'/trace-schema.sop','utf8');
const findings=checkSchema(text);
if(findings.length)throw Error(JSON.stringify(findings));
const schema=loadSchema(text);
const raw=JSON.parse(await readFile(filename,'utf8'));
const out=createGzip({level:6});
const finished=pipeline(out,createWriteStream(output,{flags:'wx'}));
const str=JSON.stringify;
for(const [index,row] of raw.outcomes.entries()){
    const {original,precedingTurns,events}=row.executionEnvelope;
    const root='case_'+String(index+1);
    const status=row.stages.at(-1)?.status??'not-emitted';
    const last=events.findLast(event=>typeof event.answer==='string');
    if(last?.answer!==row.answer)throw Error('Final event and flattened display disagree');
    const budget={boundBy:'unchanged released host and audit arm',observedSearch:'native events',unreported:'null',
        turnOptions:raw.nlu.turnOptions,mode:raw.mode};
    const header='@'+root+' replay.case identity='+str(row.id)+' arm='+str(arm)+' original='+str(original)+
        ' context='+str(str(precedingTurns))+' host='+str(raw.host)+' toolkit='+str(raw.toolkit)+
        ' reader='+str(str(raw.nlu))+' circuits='+str(str(row.interpretation.description.circuits))+
        ' budget='+str(str(budget))+' final='+str(last.answer)+' status='+str(status)+' elapsed_us='+Math.round(row.ms*1000);
    const body=events.map((event,i)=>{
        const channel=event.activity?'activity':event.stage!==undefined?'stage':event.answer!==undefined?'final':'lifecycle';
        return '@'+root+'_event_'+(i+1)+' replay.event case=$'+root+' ordinal='+(i+1)+
            ' channel='+str(channel)+' body='+str(str(event));
    });
    const circuit=[header,...body].join('\n')+'\n';
    const errors=checkCircuit(circuit,schema);
    if(errors.length)throw Error(row.id+' '+JSON.stringify(errors));
    if(!out.write(circuit))await once(out,'drain');
}
out.end();
await finished;
console.log('Validated '+raw.outcomes.length+' complete replay envelopes for '+arm);
