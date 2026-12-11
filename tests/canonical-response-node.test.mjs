import assert from 'node:assert/strict';
import test from 'node:test';
import {createWorkspacePipeline} from '../scripts/node-pipeline.mjs';
import {readNluConfig,offlineNluFetch,importLocalNlu} from '../benchmarks/receipt-continuation/nlu-config.mjs';

const descriptor=process.env.SOP_LATEST_SEMANTIC_READER_CONFIG;
test('the actual canonical reader establishes a response referent before ordinary source verification',{skip:!descriptor},async()=>{
    const config=await readNluConfig(descriptor);
    const previousFetch=globalThis.fetch;
    globalThis.fetch=offlineNluFetch(config);
    const nlu=await importLocalNlu(config);
    const work={id:'fixture-work',title:'The Quartz Ledger',text:'Elin Voss wrote The Quartz Ledger.',
        source:'Independent authored archive',url:'https://example.test/work'};
    const birth={id:'fixture-person',title:'Elin Voss',text:'Elin Voss was born in Bellford.',
        source:'Independent authored archive',url:'https://example.test/person'};
    const searches=[];
    const resources={nlu,readers:new Map(),passageSearch:{async search(question){
        searches.push(question);
        return {complete:true,passages:[question.includes('born')?birth:work]};
    }},passageQA:{async answer({question,passages}){
        const answer=question.includes('born')?'Bellford':'Elin Voss';
        const [passage]=passages,start=passage.text.indexOf(answer);
        return {answer,status:'answered',confidence:1,evidence:{passageId:passage.id,start,end:start+answer.length}};
    }}};
    const pipe=createWorkspacePipeline({resources});
    async function ask(id,text){
        let final;
        await pipe.handleTurn({id,text,reader:'rvss',spellingMode:'off'},event=>{if(event.answer)final=event;});
        return final;
    }
    try{
        assert.equal((await ask(1,'Who wrote The Quartz Ledger?')).answer,'Elin Voss');
        const follow=await ask(2,'Where was she born?');
        assert.equal(follow.answer,'Bellford');
        assert.deepEqual(searches,['Who wrote The Quartz Ledger?','Where was she born?']);
        assert.match(follow.interpretation.description.circuits[0],/name="Elin" name="Voss" speaker=assistant/u);
        assert.equal(follow.interpretation.recoveryDescription,undefined);
        assert.equal(follow.sources[0].id,birth.id);
    }finally{
        await pipe.close();
        await Promise.all([...resources.readers.values()].map(reader=>reader.close()));
        // Node installs a local dispatch wrapper once per test process. Restore it only after
        // all work in this isolated test file is complete.
        globalThis.fetch=previousFetch;
    }
});
