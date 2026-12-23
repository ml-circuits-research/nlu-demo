// Read-only delivery parity gate. Uses only archived recordings, never goals.
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {join,resolve} from 'node:path'
import {gunzipSync} from 'node:zlib'
import {parse} from '../../../../../../wireVM-webmeet/wireVMTools/common/parser.mjs'
import {inputs,hash,sha,read,checked,checkPin,receipt,control,validatePrefixes,modes,lines} from './inputs.mjs'

export const parseHash=sha(read('../../../../../../wireVM-webmeet/wireVMTools/common/parser.mjs'))
const timingFree=({readingMs,generationMs,...r})=>r
export function verify(name,directory,conditions=modes){
  const frozen=receipt(name)
  const {info,rows}=inputs()
  const cert=validatePrefixes(rows,parse)
  const runs={},evidence={}
  for(const mode of conditions){
    assert(modes.includes(mode))
    const path=join(directory,name,mode)
    const header=readFileSync(path+'.json')
    const rec=JSON.parse(header)
    assert.deepEqual([rec.name,rec.mode,rec.n,rec.invocations],[name,mode,84,84])
    assert.equal(rec.archiveHeader,frozen.header)
    assert.equal(rec.checks,checkPin)
    assert.equal(rec.weights,frozen.data.weights)
    assert.equal(rec.menu,info.checks.input4.menu)
    assert.equal(rec.inputCondition,'input4')
    assert.equal(rec.splitter,frozen.data.splitter)
    assert.deepEqual(rec.parameterRules,frozen.data.interpreter)
    assert.equal(rec.certificates,hash(cert))
    assert.equal(rec.modules,frozen.modules)
    assert.equal(hash(rec.scripts),frozen.modules)
    assert.equal(rec.scripts['model-comparison/wireVMTools/common/parser.mjs'],parseHash)
    // The portable reader initializes its static assets once per JS module
    // import. In a single process the second arm reuses that exact module.
    // checkSite verifies the file on disk at both ends of each arm.
    const reused=[]
    for(const [asset,wanted] of Object.entries(frozen.data.assets)){
      if(asset==='build/nlu/soplang-nlu-assets.zip'&&mode==='certified'&&rec.assets[asset]===undefined){
        assert.equal(evidence.own?.readerAssets,wanted)
        reused.push(asset)
      }else assert.equal(rec.assets[asset],wanted)
    }
    for(const file of ['inputs.mjs','observe.mjs','record.mjs'])checked(read(file),rec.code[file],file)
    const data=checked(readFileSync(path+'.jsonl.gz'),rec.raw,'inference archive')
    const actual=lines(gunzipSync(data))
    assert.equal(actual.length,84)
    for(const [i,{raw:r,audit:a}] of actual.entries()){
      const {id,story,say,at,syntax,prefix}=rows[i]
      const prior=actual[i-1]
      assert.deepEqual([r.id,r.story,r.say,r.input,a.at,a.mode],[id,story,say,[syntax],at,mode])
      assert(r.invoked&&r.decision==='wireVSS')
      assert.equal(r.clean,r.invoked&&!r.approval.length&&!r.partial&&r.status!=='refused'&&!r.pending)
      assert.equal(a.hashes.say,sha(say))
      assert.equal(a.hashes.world,sha(a.world))
      assert.equal(a.hashes.sop,sha(syntax))
      assert(a.sourceOrder.length)
      assert.equal(a.hashes.sourceOrder,hash(a.sourceOrder))
      assert.equal(a.hashes.input,hash({sop:syntax,sourceOrder:a.sourceOrder}))
      assert.equal(a.hashes.outcome,hash(r))
      assert.equal(a.prior.transcriptHash,hash(a.prior.transcript))
      assert.equal(a.prior.historyHash,hash(a.prior.interviewHistory))
      if(mode==='own'&&at){
        assert.deepEqual(r.before,prior.raw.scene)
        assert.equal(a.priorFocus,prior.raw.focus)
        assert.equal(a.priorPending,prior.raw.pending)
        assert.equal(a.hashes.world,prior.audit.next.world)
        assert.equal(a.prior.transcriptHash,prior.audit.next.transcriptHash)
        assert.equal(a.prior.historyHash,prior.audit.next.historyHash)
      }else{
        assert.equal(a.world,prefix.sop)
        assert.deepEqual(a.prior.transcript,mode==='certified'?prefix.transcript??[]:[])
        assert.deepEqual(a.prior.interviewHistory,mode==='certified'?prefix.history??[]:[])
      }
      if(mode!=='loadWorld'){
        const {projections,afterExchanges}=a.detail
        assert(projections.length)
        assert.equal(hash([...a.prior.transcript,...afterExchanges]),a.next.transcriptHash)
        if(r.status==='refused'){
          assert.equal(afterExchanges.length,0)
          assert.equal(a.hashes.world,a.next.world)
        }
        assert.equal(projections[0].context.history,a.prior.transcript.reduce(
          (n,t)=>n+t.request.length+t.reply.length,0))
        assert.equal(projections.length,a.detail.circuits?.length??1)
      }
      if(runs.own)assert.equal(a.hashes.input,runs.own[i].audit.hashes.input)
      if(mode==='loadWorld'&&runs.certified){
        const b=runs.certified[i]
        assert.equal(a.world,b.audit.world)
        assert.deepEqual(r.before,b.raw.before)
        assert.equal(a.priorFocus,b.audit.priorFocus)
        assert.equal(a.priorPending,b.audit.priorPending)
      }
    }
    runs[mode]=actual
    evidence[mode]={header:sha(header),raw:rec.raw,inputs:hash(actual.map(r=>r.audit.hashes.input)),
      readerAssets:rec.assets['build/nlu/soplang-nlu-assets.zip'],reused}
  }
  const archived=checked(gunzipSync(read('stories.jsonl.gz',control(name))),frozen.data.raw,'delivery99 own')
  const expected=lines(archived).map(timingFree)
  assert.equal(expected.length,84)
  if(runs.own){
    for(const [i,r] of runs.own.entries())assert.deepEqual(r.raw,expected[i],'Archive mismatch '+r.raw.id)
  }
  return {info,rows,cert,runs,evidence,source:{archive:frozen.header,archiveRaw:frozen.data.raw,parser:parseHash,
    modules:frozen.modules,weights:frozen.data.weights,check:checkPin,inputs:hash(cert),compare:sha(read('verify.mjs'))}}
}

if(import.meta.filename===resolve(process.argv[1]??'')){
  const [name,directory]=process.argv.slice(2)
  const {evidence}=verify(name,directory,['own'])
  console.log(name,'All 84 own turns identical to delivery99 except time.',evidence.own)
}
