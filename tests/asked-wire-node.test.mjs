import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {resolve} from 'node:path';
import {pathToFileURL} from 'node:url';
import test from 'node:test';
import {createWorkspacePipeline} from '../scripts/node-pipeline.mjs';

const portableDirectory=process.env.SOP_TEST_ASKED_WIRE_NLU_DIRECTORY;
const oldDirectory=new URL('../docs/build/nlu/',import.meta.url);
const upstream=new URL('../../goal-to-tool/lib/semantic-goal.mjs',import.meta.url);

test('the optional Node portable reader preserves the requested noun and verifies the year against the same passage',
    {skip:!portableDirectory}, async()=>{
        const portable=pathToFileURL(resolve(portableDirectory)+'/');
        const allowed=[portable.href,oldDirectory.href];
        const originalFetch=globalThis.fetch;
        globalThis.fetch=async input=>{
            const href=String(input instanceof Request?input.url:input);
            if(allowed.some(prefix=>href.startsWith(prefix)))return new Response(await readFile(new URL(href)));
            throw Error('Unexpected non-local asset request');
        };
        try{
            const [old,updated,{checkSemanticGoal}]=await Promise.all([
                import(new URL('soplang-nlu.mjs',oldDirectory)),import(new URL('soplang-nlu.mjs',portable)),import(upstream)
            ]);
            const text='In which year did Nola Mercer die?';
            const passage='Nola Mercer died on 18 October 1894. Her letters remained at the archive.';
            const literal='18 October 1894';
            async function run(nlu,question){
                const resources={readers:new Map(),nlu,passageQA:{async answer({passages}){
                    const selected=passages[0], start=selected.text.indexOf(literal);
                    return {status:'answered',answer:literal,confidence:1,evidence:{passageId:selected.id,start,end:start+literal.length}};
                }}};
                const pipe=createWorkspacePipeline({resources,readingText:passage,interpretationMode:'strict',
                    corroboratePassages:false,supportingExcerpts:false});
                try{
                    let final;
                    await pipe.handleTurn({id:1,text:question,reader:'rvss',spellingMode:'off'},event=>{
                        if(typeof event.answer==='string')final=event;
                    });
                    return final;
                }finally{
                    await pipe.close();
                    await Promise.all([...resources.readers.values()].map(reader=>reader.close()));
                }
            }
            const legacy=await run(old,text);
            assert.ok(legacy.interpretation.description.circuits.every(sop=>checkSemanticGoal(sop).ok));
            assert.ok(legacy.interpretation.description.circuits.some(sop=>sop.includes('time="year"')));
            const marked=await run(updated,text);
            assert.match(marked.interpretation.description.circuits[0],/concept="year" identity=asked/u);
            assert.equal(marked.answer,'1894');
            assert.equal(marked.sources[0].text.slice(marked.sources[0].start,marked.sources[0].end),literal);
            const bare=await run(old,'When did Nola Mercer die?');
            assert.match(bare.interpretation.description.circuits[0],/time=asked/u);
            assert.match(bare.answer,/1894/u);
        }finally{globalThis.fetch=originalFetch;}
    });
