import test from 'node:test';
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {parseSop} from '../docs/build/agent/runtime.mjs';
import {createNodePipeline} from '../scripts/node-pipeline.mjs';

const source=await readFile(new URL('./fixtures/relational-resume.sop',import.meta.url),'utf8');
const {wires}=parseSop(source);
const resources={readers:new Map()};
const catalog='knowledge.lookup-world-catalog';
const traceOf=messages=>{
    const stage=messages.findLast(x=>x.stage===3&&x.summary?.startsWith('Relational proof'));
    return stage&&JSON.parse(stage.detail);
};

test('frozen two-turn chat controls use fresh record-bound operations after selection',async()=>{
    for(const scenario of wires){
        const pipeline=createNodePipeline({resources});
        const label=scenario.id.$ref;
        try{
            const turns=[];
            for(const [i,text] of [scenario.question,scenario.reply].entries()){
                const messages=[];
                await pipeline.handleTurn({id:i,text,reader:'brainvss',spell:true},message=>messages.push(message));
                turns.push(messages);
            }
            const [first,second]=turns.map(traceOf);
            const [ask,reply]=turns.map(messages=>messages.findLast(x=>x.answer));
            assert.equal(first?.status,'paused',label);
            assert.equal(first.steps.length,2,label);
            assert.match(ask.answer,/Which record for “Santiago”/u,label);
            assert.match(ask.answer,/country Panama/u,label);
            assert.ok(ask.sources.some(row=>row.value==='Santiago'),label);
            assert.equal(second.status,scenario.status==='topic-switch'?'proved':scenario.status,label);
            const independent=scenario.status==='topic-switch';
            const steps=independent?[...first.steps,...second.steps]:second.steps;
            const calls=steps.flatMap(step=>step.calls);
            assert.equal(calls.length,scenario.operations,label);
            assert.equal(new Set(calls.map(call=>call.operation)).size,calls.length,label);
            assert.ok(calls.every(call=>call.handler===catalog),label);
            if(scenario.reason)assert.equal(second.reason,scenario.reason,label);
            if(scenario.answer)assert.equal(String(second.values[0]),scenario.answer,label);
            if(scenario.status==='proved'){
                assert.equal(steps.at(-1).phase,'selected',label);
                assert.match(steps.at(-1).input.record,/Chile/u,label);
                assert.equal(reply.sources.length,2,label);
                assert.match(reply.answer,/5720000/u,label);
                assert.ok(reply.sources.every(row=>row.url.startsWith('https://')),label);
            }else assert.equal(steps.some(step=>step.phase==='selected'),false,label);
        }finally{await pipeline.close();}
    }
});
