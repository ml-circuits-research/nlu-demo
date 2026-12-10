import assert from 'node:assert/strict';
import {test} from 'node:test';
import {existsSync} from 'node:fs';
import {pathToFileURL} from 'node:url';
import {resolve,sep} from 'node:path';
import {createWorkspacePipeline} from '../scripts/node-pipeline.mjs';

const checkout=process.env.SOP_ARTICLE_TOOLKIT;
const goalToToolRoot=checkout ? pathToFileURL(resolve(checkout)+sep) : new URL('../../goal-to-tool/',import.meta.url);
const missingWorkspace=!checkout && !existsSync(new URL('package.json',goalToToolRoot));
const readingText='Lina waited by the dock. Lina carried the sealed lantern to the village square. Rain fell in the afternoon. The baker closed the shop.';

test('the existing session keeps verified passage receipts separate from corroborated candidates',{
    skip:missingWorkspace && 'The standalone demo checkout has no sibling toolkit.'
},async()=>{
    const resources={readers:new Map(),passageQA:{
        async answer({question,passages}) {
            const [passage]=passages, first=question.includes('wait');
            const answer=first?'the dock':'the village square', start=passage.text.indexOf(answer);
            if (start<0 || !first&&passage.text===readingText) return {status:'abstained'};
            return {status:'answered',answer,margin:10,confidence:.97,
                evidence:{passageId:passage.id,text:answer,start,end:start+answer.length}};
        },
        async focusAnswer() {return {status:'abstained'};}
    }};
    const turns=['Where did Lina wait?','Where did Lina carry the sealed lantern?',
        'Where did Lina carry it?','Did Lina carry it?'];
    const session=createWorkspacePipeline({resources,goalToToolRoot,corroboratePassages:true,readingText});
    try {
        for (const [index,text] of turns.entries()) {
            const events=[];
            await session.handleTurn({id:index+1,text},event=>events.push(event));
            const last=events.at(-1), trace=JSON.parse(events.findLast(event=>event.stage===3).detail);
            if (index===0) {
                assert.equal(last.answer,'the dock');
                assert.ok(!JSON.stringify(trace).includes('knowledge.rank-semantic-evidence'));
            } else if (index<=2) {
                assert.equal(last.answer,'The passage suggests “the village square”.');
                const citation=last.sources[0];
                assert.equal(citation.text.slice(citation.start,citation.end),'the village square');
                assert.equal(citation.epistemic,'candidate');
                assert.ok(trace[0].calls.some(call=>call.handler==='knowledge.extract-selected-passage'));
                assert.deepEqual(trace[1].calls.map(call=>call.handler),[
                    'knowledge.rank-semantic-evidence','knowledge.corroborate-semantic-evidence',
                    'knowledge.validate-semantic-evidence-span'
                ]);
                const rank=trace[1].attempts.find(row=>row.tool==='knowledge.rank-semantic-evidence');
                assert.equal(rank.value.$data.priorReceipt.turn,1);
                assert.equal(rank.value.$data.priorReceipt.age,index);
            } else {
                assert.ok(!JSON.stringify(trace).includes('knowledge.rank-semantic-evidence'));
                assert.ok(!last.sources?.length);
            }
        }
    } finally {await session.close();}
});
