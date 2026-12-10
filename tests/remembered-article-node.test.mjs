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

test('Node opt-in verifies new questions after disambiguating two different articles',{
    skip:missingWorkspace && 'The standalone demo checkout has no sibling toolkit.'
},async()=>{
    const samples=[
        ['Dune','2021 movie','Denis Villeneuve','Dune (2021 movie)'],
        ['Alien','movie','Ridley Scott','Alien (movie)']
    ];
    for (const [topic,choice,person,title] of samples) {
        const rows=await conversation({rememberArticle:true},[
            'What do you know about '+topic+'?', choice, 'Who directed it?', 'Who wrote it?'
        ]);
        assert.equal(rows[2].answer,person);
        assert.equal(rows[2].sources[0].title,title);
        assert.deepEqual(rows[2].trace.calls.map(call=>call.handler),[
            'knowledge.retrieve-remembered-article','knowledge.extract-remembered-article','knowledge.verify-remembered-article'
        ]);
        assert.equal(rows[2].trace.projection.retainedArticle.id,rows[2].sources[0].id);
        assert.ok(!rows[3].sources?.length);
    }
});

test('an intervening workspace question and the default setting disable the remembered article path',{
    skip:missingWorkspace && 'The standalone demo checkout has no sibling toolkit.'
},async()=>{
    const chapter=['What do you know about Dune?','2021 movie'];
    for (const [options,turns] of [[{rememberArticle:true},[...chapter,'List facts.','Who directed it?']],
        [{},[...chapter,'Who directed it?']]]) {
        const last=(await conversation(options,turns)).at(-1);
        assert.ok(!JSON.stringify(last.trace).includes('knowledge.verify-remembered-article'));
    }
});
