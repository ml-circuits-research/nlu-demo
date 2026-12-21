// Small, disclosed diagnostics taken from the review and earlier chat logs.
import {caseDir,resultDir} from '../paths.mjs'
import {join} from 'node:path'
import {readFile,writeFile} from 'node:fs/promises'
import assert from 'node:assert/strict'
import {createSession} from '../../../../docs/session.mjs'
import release from '../../../../docs/model-comparison/webmeet.mjs'
globalThis.fetch=async url=>{assert.equal(new URL(url).protocol,'file:');return new Response(await readFile(url))}
const cases=JSON.parse(await readFile(join(caseDir,'model-only','controls.json')))
const output=process.argv[2]??join(resultDir,'model-only')
for(const mode of ['wireVSS','toolVSS']){
  const chat=await createSession('rvss','browser',undefined,mode)
  const rows=[]
  try{
    for(const scenario of cases){
      chat.reset(scenario.board)
      for(const say of scenario.messages){
        const {decision,decisions,status,program,text,board,knowledge,citations}=await chat.respond(say)
        rows.push({say,decision,decisions,status,program,text,knowledge,citations,objects:board.objects,facts:board.modules.profiling})
        console.log(mode,say,status,text)
      }
    }
    await writeFile(join(output,'controls-'+mode+'.json'),JSON.stringify({mode,build:release.build,rows},null,2)+'\n')
  }finally{await chat.close()}
}
