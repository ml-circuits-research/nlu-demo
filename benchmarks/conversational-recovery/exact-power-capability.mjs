import assert from 'node:assert/strict';
import {pathToFileURL} from 'node:url';
import {writeFile} from 'node:fs/promises';
const [dir,output]=process.argv.slice(2);
const root=pathToFileURL(dir+'/');
const {createThinkingSession}=await import(new URL('lib/thinking-session.mjs',root));
const {cognitiveRequest}=await import(new URL('tools/default/catalog.mjs',root));
const session=createThinkingSession();
const answers=[];
for(const exponent of [10,11]){
    const expression={op:'power',args:[{value:'10'},{value:String(exponent)}]};
    const requestText=cognitiveRequest('math.rational.evaluate',{expression});
    const response=await session.submitText(requestText);
    assert.equal(response.status,'solved');
    const result=response.result.facts.find(fact=>fact.concept==='rational-evaluation'&&fact.exact===String(10n**BigInt(exponent)));
    assert.ok(result);
    answers.push({exponent,requestText,response});
}
await writeFile(output,JSON.stringify({label:'positive operator control; not an A/B conversation',answers}),{flag:'wx'});
console.log('Both exact power controls verified by native rational-evaluation observations');
