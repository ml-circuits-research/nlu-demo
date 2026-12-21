// Apply the existing stricter diagnostic from model-only/check.mjs to a new recording.
// Preserve the original grades including no-change credits. Read only stored results.
import {readFile,writeFile} from 'node:fs/promises'
import {join} from 'node:path'
import {gunzipSync} from 'node:zlib'
import assert from 'node:assert/strict'
import {resultDir} from '../paths.mjs'
import release from '../../../../docs/model-comparison/webmeet.mjs'
const shape=board=>JSON.stringify([board.objects,board.bars,board.layout])
for(const suite of ['transfer','drawing']){
  const folder=join(resultDir,'credibility',suite,release.build,'interview')
  for(const mode of ['toolVSS','wireVSS']){
    const {review,stats}=JSON.parse(await readFile(join(folder,mode+'-grade.json')))
    const [meta,...raw]=gunzipSync(await readFile(join(folder,mode+'.jsonl.gz'))).toString().trim().split('\n').map(JSON.parse)
    assert.equal(meta.build,release.build)
    assert.equal(meta.mode,mode)
    const stories=review.map(({id,turns},i)=>{
      assert.equal(id,raw[i].id)
      let before=raw[i].initial
      const checks=turns.map(({say,expect,errors},j)=>{
        const {reply,board}=raw[i].turns[j]
        const changed=board&&shape(before)!==shape(board)
        before=board
        return {say,status:reply.status,changed,errors,ok:!errors.length&&reply.decision===mode&&reply.decisions>0&&
          !['refused','error'].includes(reply.status)&&!!board&&
          (expect.same?!changed:changed&&reply.status==='changed')}
      })
      return {id,checks,ok:checks.every(r=>r.ok)}
    })
    const turns=stories.flatMap(c=>c.checks)
    const strict={turns:turns.length,passedTurns:turns.filter(t=>t.ok).length,stories:stories.length,passedStories:stories.filter(c=>c.ok).length}
    console.log(suite,mode,strict.passedTurns,strict.turns,strict.passedStories,strict.stories)
    await writeFile(join(folder,mode+'-verified.json'),JSON.stringify({model:release.interview[mode],meta,stats,strict,stories},null,2)+'\n',{flag:'wx'})
  }
}
