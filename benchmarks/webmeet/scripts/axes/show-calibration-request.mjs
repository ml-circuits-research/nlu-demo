// Reconstruct the actual request body before pworker, without credentials or transport headers.
import assert from 'node:assert/strict'
import {readFile} from 'node:fs/promises'
import {requestFor,definitions,home,digest} from '../../../../../wireVM-webmeet/tools/interview/sol.mjs'
const file='calibration/job-f84c2020046f'
const meta=JSON.parse(await readFile(home+'/'+file+'.json'))
const say=definitions[0].lowExamples[0]
const find=async path=>(await readFile(home+'/'+path+'.jsonl','utf8')).trim().split('\n').map(JSON.parse).find(t=>t.input===digest(say))
const row=await find(file)
const sol=await find('sol-calibration/job-9f192aa6e5fe')
const {system}=requestFor(say,row.example)
assert.equal(row.systemHash,digest(system))
assert.equal(sol.systemHash,row.systemHash)
assert(!system.includes(say))
const payload={temperature:meta.temperature,seed:meta.seed,
  messages:[{role:'system',content:system},{role:'user',content:say}],max_tokens:meta.maxTokens,
  response_format:{type:'json_schema',json_schema:{name:'evaluation',strict:true,schema:meta.schema}},
  model:meta.model,stream:false,chat_template_kwargs:{enable_thinking:false}}
const body=JSON.stringify(payload,null,2)
if(process.argv.includes('--json'))console.log(body)
else console.log([
  '# An actual profile annotation request','',
  'This is an offline calibration example from the public axes, not a visitor message from the demo. Each request has just one visitor statement and no prior conversation. The VSS strategies never receive this prompt. The message hashes match both raw logs. The transport body is reconstructed before pworker, without authentication headers.','',
  '[Complete JSON request](request.json) · [Qwen result](https://github.com/ml-circuits-research/sop-llm-dataset/blob/9e99851f/datasets/profiling/interview-v6/calibration/job-f84c2020046f.jsonl) · [SOL result](https://github.com/ml-circuits-research/sop-llm-dataset/blob/9e99851f/datasets/profiling/interview-v6/sol-calibration/job-9f192aa6e5fe.jsonl)','',
  '## Visitor message','',say,'','## Qwen response','', '```json',row.raw,'```','',
  '## SOL response','', '```json',sol.raw,'```','',
  '## Complete system message','', '```text',system,'```','',
  '## Qwen response format','', '```json',JSON.stringify(payload.response_format,null,2),'```','',
  'The SOL endpoint used the same text and polarity order, with the result array under an observations key. The presence of an extra observation is not verified by this single calibration target.',''
].join('\n'))
