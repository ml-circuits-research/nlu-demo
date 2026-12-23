// Run exclusively on complete archived predictions, assignments and scores.
import assert from 'node:assert/strict'
import {join,resolve} from 'node:path'
import {mkdirSync,readFileSync,writeFileSync} from 'node:fs'
import {gzipSync,gunzipSync} from 'node:zlib'
import {fileURLToPath} from 'node:url'
import {hash,sha,collection} from '../networks115/io.mjs'
import {compareSources,inputProof,joinRuns} from './archive.mjs'
import {tables,paired} from './tables.mjs'
import {markdown} from './report.mjs'

const predefinition='a8ab108c29f23f358d7b7e6f9a813add093cc16b55fa6b1ced5997e894965b31'
const helpers={
  '../networks115/io.mjs':'71f604b6a3f0f9130939fb11cd26883116d412f9afe453753b28dee2f55351f9',
  '../networks115/aggregate.mjs':'19313cef149a08c176e8a0f58f0c422472c6cfd2be36af2d97c213ade7f0d101',
  '../order108/io.mjs':'f74c205c9eebad6795ffc392c2e24953b226f652b9bb9464f0c56c27fba9ff0f',
  '../capacity117/trace.mjs':'ffb14017a7c20a8c573fbe00e9cd1defa91a632bd6fed8757889003b209c97c7',
  '../../../../../../wireVM-webmeet/wireVMTools/common/wires.mjs':
    '4f36b8fcf5adab58333347e9ec5e88c50cb831bbd86663e805eab7cb16f32016'
}

function pins(){
  assert.equal(hash(new URL('./PREDEFINITION.md',import.meta.url)),predefinition)
  for(const [k,v] of Object.entries(helpers))assert.equal(hash(new URL(k,import.meta.url)),v,k)
  return Object.fromEntries(['audit','archive','trace','tables','report'].map(k=>
    [k+'.mjs',hash(new URL('./'+k+'.mjs',import.meta.url))]))
}

export function analyze(root,names){
  const code=pins()
  const data=joinRuns(root,names)
  const doc={study:'first145',visibility:'development',panel:'networks115',model:'wireVSS',
    condition:'input4',variant:'joint93',collection,inputProof,predefinition,code,helpers,
    stages:{},paired:{}}
  for(const {meta,rows} of data){
    const aggregate=tables(rows)
    assert.equal(aggregate.turns.all.assigned,2307)
    assert.equal(aggregate.edges.all.assigned,4148)
    doc.stages[meta.name]={meta,...aggregate}
  }
  for(const [i,before] of data.entries())for(const after of data.slice(i+1)){
    const diff=compareSources(before.meta,after.meta)
    assert(diff.matchingSettings)
    doc.paired[before.meta.name+' to '+after.meta.name]={diff,...paired(before.rows,after.rows)}
  }
  const raw=data[0].rows.map(({assignment},i)=>{
    const outcomes=Object.fromEntries(data.map(item=>[item.meta.name,item.rows[i].result]))
    return JSON.stringify({assignment,outcomes})+'\n'
  }).join('')
  doc.rows={n:data[0].rows.length,raw:sha(raw)}
  const report=markdown(doc)
  doc.markdown=sha(report)
  assert.deepEqual(pins(),code)
  return {doc,raw,report}
}

function main(){
  const [root,out,...names]=process.argv.slice(2)
  const verify=names.at(-1)==='--verify'
  if(verify)names.pop()
  assert(root&&out&&names.length&&names.every(k=>!k.startsWith('--')),
    'Usage: node audit.mjs ROOT OUTPUT RUN[=REPORT] [SECOND ...] [--verify]')
  const {doc,raw,report}=analyze(root,names)
  const body=JSON.stringify(doc,null,2)+'\n'
  const summary=join(out,'summary.json'),details=join(out,'rows.jsonl.gz'),md=join(out,'report.md')
  if(verify){
    assert.equal(hash(summary),sha(body))
    assert.equal(sha(gunzipSync(readFileSync(details))),doc.rows.raw)
    assert.equal(hash(md),doc.markdown)
  }else{
    mkdirSync(out)
    writeFileSync(details,gzipSync(raw,{level:9}),{flag:'wx'})
    writeFileSync(md,report,{flag:'wx'})
    writeFileSync(summary,body,{flag:'wx'})
  }
  console.log({out,verify,stages:Object.keys(doc.stages),assigned:doc.rows.n,raw:doc.rows.raw,summary:sha(body)})
}

if(process.argv[1]&&resolve(process.argv[1])===fileURLToPath(import.meta.url))main()
