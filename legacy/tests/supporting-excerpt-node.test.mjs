import assert from 'node:assert/strict';
import {test} from 'node:test';
import {resolve,sep} from 'node:path';
import {pathToFileURL} from 'node:url';
import {createWorkspacePipeline} from '../scripts/node-pipeline.mjs';

const checkout=process.env.SOP_ARTICLE_TOOLKIT;
const goalToToolRoot=checkout && pathToFileURL(resolve(checkout)+sep);
const readingText='Lina carried the sealed lantern to the village square. Rain fell in the afternoon. The baker closed the shop.';
const hits=['Where did Lina carry the sealed lantern?','Did Lina carry the sealed lantern?'];
const tool='knowledge.verify-supporting-source-excerpt';

async function read(session,text,id) {
    const events=[];
    await session.handleTurn({id,text},event=>events.push(event));
    return {final:events.at(-1),trace:JSON.parse(events.findLast(event=>event.stage===3).detail)};
}

test('the Node option composes with existing corroboration and keeps quotations out of verified history',{
    skip:!checkout && 'Set SOP_ARTICLE_TOOLKIT to the toolkit source checkout.'
},async()=>{
    const resources={readers:new Map(),passageQA:{
        async answer(){return {status:'abstained'};},
        async focusAnswer(){return {status:'abstained'};}
    }};
    const session=createWorkspacePipeline({goalToToolRoot,resources,readingText,
        supportingExcerpts:true,corroboratePassages:true});
    try {
        for (const [index,text] of hits.entries()) {
            const {final,trace}=await read(session,text,index+1);
            assert.match(final.answer,/^The passage says, “Lina carried the sealed lantern/u);
            assert.equal(final.evidenceDisposition,'supporting-excerpt');
            const citation=final.sources[0];
            assert.equal(citation.epistemic,'candidate');
            assert.equal(citation.text.slice(citation.start,citation.end),citation.quote);
            const proposal=trace.at(-1);
            assert.equal(proposal.answerStatus,'supporting-excerpt');
            assert.deepEqual(proposal.calls.map(call=>call.handler),['knowledge.rank-semantic-evidence',tool]);
            assert.equal(proposal.calls[0].args.input.text,text);
            const ranking=proposal.attempts.find(row=>row.tool==='knowledge.rank-semantic-evidence');
            assert.equal(ranking.value.$data.priorReceipt,null);
            if (index===0) {
                assert.ok(trace[0].calls.some(call=>call.handler==='knowledge.extract-selected-passage'));
                assert.ok(trace[1].calls.some(call=>call.handler==='knowledge.corroborate-semantic-evidence'));
            } else assert.equal(trace.length,1);
        }
        const unrelated=await read(session,'Did Marco read the notice?',3);
        assert.equal(unrelated.final.evidenceDisposition,undefined);
        assert.ok(!unrelated.final.sources?.length);
    } finally {await session.close();}
});

test('a strict conversation does not run the optional excerpt intent',{
    skip:!checkout && 'Set SOP_ARTICLE_TOOLKIT to the toolkit source checkout.'
},async()=>{
    const session=createWorkspacePipeline({goalToToolRoot,readingText,supportingExcerpts:true,interpretationMode:'strict'});
    try {
        const {final,trace}=await read(session,hits[1],1);
        assert.equal(final.evidenceDisposition,undefined);
        assert.ok(!JSON.stringify(trace).includes(tool));
    } finally {await session.close();}
});
