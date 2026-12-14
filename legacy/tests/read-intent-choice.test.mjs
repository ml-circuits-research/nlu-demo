import assert from 'node:assert/strict';
import test from 'node:test';
import {createThinkingSession} from '../docs/build/agent/runtime.mjs';
import {cognitiveRequest,createGoalConsumer} from '../docs/build/agent/tools.mjs';
import {choiceQuestion,selectChoice} from '../docs/record-choice.mjs';

const query='@goal semantic-goal.query concept="record"';
function read(name,description,reported){
    return {name,description,kind:'read',family:'workspace',inputFields:[{name:'scope',datatype:'string'}],
        run({scope}){
            return {status:'ok',complete:true,epistemic:'observed',value:{reported,scope},
                evidence:[],summary:reported};
        }};
}
const declarations=['@fact consumer.lowerer binding="fact" access="read"','@question consumer.lowerer binding="question" access="read"'];

test('opaque identifiers and registration order do not change labels or what a read option executes',async()=>{
    const messages=[];
    for(const [factName,questionName,reverse] of [['z9','a1',false],['a1','z9',true]]){
        const fact=read(factName,'List workspace facts.','facts');
        const question=read(questionName,'List workspace questions.','questions');
        const definitions=reverse?[question,fact]:[fact,question];
        const source=(reverse?[...declarations].reverse():declarations).join('\n');
        const target=(tool,scope)=>({status:'grounded',tool,requestText:cognitiveRequest(tool,{scope})});
        const consume=createGoalConsumer({source,definitions,lowerers:{
            fact:()=>target(factName,'confirmed'),question:()=>target(questionName,'open')
        }});
        const pending=consume(query,{});
        assert.equal(pending.kind,'read-intent');
        assert.equal(pending.semantic,query);
        const visible=choiceQuestion(pending);
        assert.match(visible,/List workspace facts \(scope "confirmed"\)/u);
        assert.match(visible,/List workspace questions \(scope "open"\)/u);
        assert.doesNotMatch(visible,/z9|a1/u);
        const session=createThinkingSession({definitions});
        assert.equal(session.registered.calls.length,0);
        const {plan}=selectChoice(pending,'option 2');
        assert.equal(plan,selectChoice(pending,pending.choices[1].label).plan);
        assert.deepEqual(selectChoice(pending,'cancel'),{cancel:true});
        assert.equal(selectChoice(pending,'9').pending,pending);
        assert.deepEqual(selectChoice(pending,'A different topic.'),{});
        const result=await session.submitText(plan.requestText);
        assert.equal(result.observation.tool,questionName);
        assert.deepEqual(result.observation.value,{reported:'questions',scope:'open'});
        assert.deepEqual(session.registered.calls.map(call=>call.tool),[questionName]);
        messages.push(visible);
    }
    assert.equal(messages[0],messages[1]);
});
