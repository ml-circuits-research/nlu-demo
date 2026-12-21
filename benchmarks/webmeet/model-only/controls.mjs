// Small, disclosed diagnostics taken from the review and earlier chat logs.
import {readFile,writeFile} from 'node:fs/promises'
import assert from 'node:assert/strict'
import {createSession} from '../../../docs/session.mjs'
import release from '../../../docs/model-comparison/webmeet.mjs'
globalThis.fetch=async url=>{assert.equal(new URL(url).protocol,'file:');return new Response(await readFile(url))}
const prompts=[
  'Connect Client to API.', 'Add a node named Database.', 'Make Client red.',
  'Draw a flow from Start to Review to Finish.', 'Could you link the client with the API, please?',
  'Put a box for the database under the API and join them.',
  'My name is Alex.', 'What is my name?', 'What is a baby nightingale called?',
  'What does a canary eat?', 'What is a baby whale called?', 'What is the population of Ecuador?',
  'What is Paris?', 'Add a diagram with 5 nodes', 'create 5 random nodes',
  'creata a graph with 5 nodes', 'add a simple graph with 2 nodes one is a box and one a circle',
  'I like do do ML rseaerch, i\'m wroning with a small team'
]
for(const mode of ['wireVSS','toolVSS']){
  const chat=await createSession('rvss','browser',undefined,mode)
  const rows=[]
  try{
    for(const [i,say] of prompts.entries()){
      if(i!==7)chat.reset(i<6?[['Client','blue'],['API','teal']]:[])
      const {decision,decisions,status,program,text,board,knowledge,citations}=await chat.respond(say)
      rows.push({say,decision,decisions,status,program,text,knowledge,citations,objects:board.objects,facts:board.modules.profiling})
      console.log(mode,say,status,text)
    }
    await writeFile(new URL('controls-'+mode+'.json',import.meta.url),JSON.stringify({mode,build:release.build,rows},null,2)+'\n')
  }finally{await chat.close()}
}
