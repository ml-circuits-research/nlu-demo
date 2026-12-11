import assert from 'node:assert/strict';
import test from 'node:test';
import {createNodePipeline} from '../scripts/node-pipeline.mjs';

const resources={readers:new Map()};
const cases=[
    ['What is 12 plus 37?','answer.exact-rational-value','math.rational.evaluate','solved',/49/u],
    ['What is 5 divided by 3?','answer.exact-rational-value','math.rational.evaluate','solved',/5\/3/u],
    ['What is 5 divided by 0?','answer.exact-rational-value','math.rational.evaluate','tool_stopped',/denominator cannot be zero/u],
    ['List open questions.','answer.workspace-questions','question.list','solved',/Which example/u],
    ['Compute the mean of 3, 15 and 24.','answer.descriptive-statistics','math.statistics.describe','solved',/Mean 14/u],
    ['Use 4 and 8 instead.','answer.descriptive-statistics','math.statistics.describe','solved',/Mean 6/u],
];

test('the released worker lowers closed English to intents and renders actual provider receipts',async()=>{
    const pipeline=createNodePipeline({resources});
    try{
        for(const [id,[text,intent,tool,status,answer]] of cases.entries()){
            const events=[];
            await pipeline.handleTurn({id,text,reader:'brainvss',spell:true},message=>events.push(message));
            const reply=events.findLast(message=>message.answer);
            const trace=events.findLast(message=>message.stage===3);
            assert.match(reply.answer,answer,text);
            const [plan]=[JSON.parse(trace.detail)].flat();
            assert.equal(plan.intent,intent,text);
            assert.match(plan.request.split('\n')[0],new RegExp('concept="'+intent+'"','u'),text);
            assert.equal(plan.status,status,text);
            assert.equal(plan.tool,tool,text);
            assert.equal(plan.observation.tool,tool,text);
            assert.deepEqual(plan.calls.map(call=>call.handler),[tool],text);
        }
    }finally{await pipeline.close();}
});
