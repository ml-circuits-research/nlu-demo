// Equivalence check only. No new grades and no alternative actions on failure.
import {readFile} from 'node:fs/promises'
import assert from 'node:assert/strict'
import {createSession} from '../../../../docs/session.mjs'
import release from '../../../../docs/model-comparison/webmeet.mjs'
const docs=new URL('../../../../docs/',import.meta.url)
globalThis.fetch=async url=>{
  const file=new URL(url)
  assert(file.href.startsWith(docs.href))
  return new Response(await readFile(file))
}
const read=path=>readFile(new URL('../../'+path,import.meta.url),'utf8')
const cases=JSON.parse(await read('cases/clarifications/branches.json'))
for(const reader of ['rvss','brainvss'])for(const mode of ['toolVSS','wireVSS']){
  const sessions=(await read('results/clarifications/current/'+reader+'-'+mode+'.jsonl')).trim().split('\n').map(JSON.parse)
  const session=await createSession(reader,'browser',()=>{},mode)
  let turns=0
  try{
    for(const test of sessions){
      const {nodes=[]}=cases.find(c=>c.id===test.id)
      session.reset(nodes.map(n=>[n,'grey']))
      for(const expected of test.turns){
        const observed=await session.respond(expected.text)
        assert.equal(observed.modelInvoked,true)
        assert.equal(observed.decisions,expected.decisions)
        assert.equal(observed.status==='refused',!!expected.error)
        if(expected.error)assert(observed.text.endsWith(expected.error))
        else assert.equal(observed.rawResponse,expected.response)
        const program=expected.calls.map(({type,args},i)=>'@t'+(i+1)+' '+type+' '+
          Object.entries(args).map(([k,v])=>k+'=$'+v).join(' ')).join('\n')
        assert.equal(observed.program,program)
        const objects=observed.board.objects.map(({extent,primitive,...o})=>o)
        assert.deepEqual(objects,expected.scene.objects)
        assert.equal(observed.board.pending,expected.pending?.[0]??'')
        turns++
      }
    }
    console.log(release.release,reader,mode,turns,'matching programs, outcomes and board objects')
  }finally{await session.close()}
}
