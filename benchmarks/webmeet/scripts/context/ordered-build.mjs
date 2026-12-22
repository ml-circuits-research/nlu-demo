// Isolated builds need two extra pieces of information from the same validated
// reading. Pass its coordinates alongside its SOP, without a second parse.
import {readFile,writeFile} from 'node:fs/promises'
import {join} from 'node:path'
import assert from 'node:assert/strict'

function replaceOne(body,source,updated){
  assert.equal(body.split(source).length,2,'Unexpected session interface for '+source)
  return body.replace(source,updated)
}
export async function orderedBuild({root,target,hash,release,params}){
  const name='nlu/soplang-nlu.mjs'
  const spec=structuredClone(release)
  const bundle=await readFile(join(root,'soplang-nlu/portableLib/dist/soplang-nlu.mjs'))
  const sha256=hash(bundle)
  assert.equal(sha256,params.reader.bundle,'Build the pinned soplang-nlu portable bundle first')
  assert.equal(spec.files['nlu/rvss.zip'].sha256,params.reader.model)
  const file=join(target,'build',name)
  assert.equal(hash(await readFile(file)),spec.files[name].sha256)
  await writeFile(file,bundle)
  const session=join(target,'session.mjs')
  const studio=join(target,'model-comparison/studio.mjs')
  let code=await readFile(session,'utf8')
  code=replaceOne(code,name+'?v='+spec.files[name].sha256.slice(0,16),name+'?v='+sha256.slice(0,16))
  code=replaceOne(code,'strategy:nlu[reader],readings:1','strategy:nlu[reader],readings:1,includeSourceOrder:true')
  code=replaceOne(code,'input.push(prediction.candidates[0].sop)',
    'input.push(prediction.candidates[0].sop)\n        input.coordinates=[prediction.candidates[0].sourceOrder]')
  let user=replaceOne(await readFile(studio,'utf8'),'input.map(sop=>reading(parse,sop))',
    'input.map((sop,i)=>reading(parse,sop,input.coordinates?.[i]))')
  user=replaceOne(user,'apiLines:result.apiLines,program:calls',
    'receipts:result.receipts,apiLines:result.apiLines,program:calls')
  user=replaceOne(user,'apiLines:result?.apiLines,trace:[]',
    'receipts:result?.receipts,apiLines:result?.apiLines,trace:[]')
  user=replaceOne(user,"text:'No change. '+error.message",
    "text:result?.receipts?.some(r=>r.resolution?.decision==='ask')?result.response:'No change. '+error.message")
  user=replaceOne(user,'=committedReplies(result,{get,activeMemory,evidence,catalog:c.public})',
    '=result.circuits?result.presentation:committedReplies(result,{get,activeMemory,evidence,catalog:c.public})')
  user=replaceOne(user,'const citations=knowledge?', 'const citations=result.circuits?result.presentation.citations:knowledge?')
  user=replaceOne(user,'const readable=knowledge?', 'const readable=result.circuits?answer:knowledge?')
  user=replaceOne(user,'knowledge,citations,text,modelInvoked,',
    'knowledge,citations,text,modelInvoked,circuits:result.circuits,links:result.links,partial:result.partial,')
  user=replaceOne(user,'receipts:result?.receipts,apiLines:result?.apiLines,trace:[]',
    'circuits:result?.circuits,receipts:result?.receipts,apiLines:result?.apiLines,trace:[]')
  code=replaceOne(code,'studio.mjs?v='+hash(await readFile(studio)).slice(0,16),
    'studio.mjs?v='+hash(user).slice(0,16))
  await writeFile(session,code)
  await writeFile(studio,user)
  spec.files[name]={bytes:bundle.length,sha256}
  return {manifest:spec,session:hash(code),studio:hash(user)}
}
