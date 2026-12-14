import assert from 'node:assert/strict';
import {test} from 'node:test';
import {existsSync} from 'node:fs';
import {pathToFileURL} from 'node:url';
import {resolve,sep} from 'node:path';
import {createWorkspacePipeline} from '../scripts/node-pipeline.mjs';

const checkout=process.env.SOP_ARTICLE_TOOLKIT;
const goalToToolRoot=checkout ? pathToFileURL(resolve(checkout)+sep) : new URL('../../goal-to-tool/',import.meta.url);
const missingWorkspace=!checkout && !existsSync(new URL('package.json',goalToToolRoot));
const resources={readers:new Map()};
async function conversation(options,turns) {
    const session=createWorkspacePipeline({resources,goalToToolRoot,...options});
    try {
        const results=[];
        for (const [index,text] of turns.entries()) {
            const events=[];
            await session.handleTurn({id:index+1,text},event=>events.push(event));
            const receipt=events.findLast(event=>event.stage===3)?.detail;
            results.push({answer:events.at(-1)?.answer,sources:events.at(-1)?.sources,
                trace:receipt && JSON.parse(receipt)});
        }
        return results;
    } finally {await session.close();}
}

test('article choice retains its citation without substituting for an unresolved owner',{
    skip:missingWorkspace && 'The standalone demo checkout has no sibling toolkit.'
},async()=>{
    const rows=await conversation({},[
        'What do you know about Dune?', '2021 movie', 'Who directed it?'
    ]);
    assert.ok(rows[1].sources?.some(row=>row.title==='Dune (2021 movie)'));
    assert.ok(!JSON.stringify(rows[2].trace).includes('knowledge.verify-remembered-article'));
    assert.doesNotMatch(rows[2].answer,/Denis Villeneuve/u);
});
