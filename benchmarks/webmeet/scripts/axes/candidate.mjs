// Offline candidate evaluation under pworker. Keep the published app and its test files unchanged.
import assert from 'node:assert/strict'
import {createHash} from 'node:crypto'
import {copyFile,cp,mkdir,readFile,symlink,writeFile} from 'node:fs/promises'
import {spawn} from 'node:child_process'
import {join,resolve} from 'node:path'
import {root,siteDir} from '../paths.mjs'
import current from '../../../../docs/model-comparison/webmeet.mjs'

const version=process.argv[2]
assert.match(version,/^v[0-9]+$/)
const source=resolve(process.argv[3])
const folder=resolve(process.argv[4])
const site=join(folder,'workspace/nlu-demo')
const out=join(root,'results/axes/interview-'+version)
const benchmark=join(site,'benchmarks/webmeet')
const models=join(site,'docs/model-comparison')
const data=join(root,'../../../sop-llm-dataset')
const digest=bytes=>createHash('sha256').update(bytes).digest('hex')
const bytes=await readFile(join(source,'training.json'))
const fits=JSON.parse(bytes)
assert.deepEqual(fits.map(r=>r.mode),['toolVSS','wireVSS'])
await mkdir(folder)
await mkdir(out)
await mkdir(join(site,'tests'),{recursive:true})
await symlink(data,join(site,'../sop-llm-dataset'),'dir')
await cp(siteDir,join(site,'docs'),{recursive:true})
await cp(join(root,'scripts'),join(benchmark,'scripts'),{recursive:true})
await cp(join(root,'cases/model-only'),join(benchmark,'cases/model-only'),{recursive:true})
for(const file of ['support.test.mjs','profile-chat-browser.mjs']){
  await copyFile(join(siteDir,'../tests',file),join(site,'tests',file))
}
const manifest=structuredClone(current)
for(const {mode,sha256,training} of fits){
  assert.equal(training.parent,current.interview[mode].parent)
  const name='interview-'+version
  const file='models/'+mode+'/weights/'+name+'.zip'
  const weight=await readFile(join(source,mode+'.zip'))
  assert.equal(digest(weight),sha256)
  await writeFile(join(models,file),weight)
  manifest.interview[mode]={version:name,file,sha256,bytes:weight.length,parent:training.parent}
}
const identity={host:current.build,interview:manifest.interview}
manifest.build=digest(JSON.stringify(identity)).slice(0,16)
await writeFile(join(models,'webmeet.mjs'),'export default '+JSON.stringify(manifest,null,2)+'\n')
await writeFile(join(out,'candidate.json'),JSON.stringify({...identity,candidate:manifest.build},null,2)+'\n')
await writeFile(join(out,'training.json'),bytes)
async function run(args,log){
  const proc=spawn(process.execPath,args,{cwd:site,env:{...process.env,PREVIEW:join(site,'docs')}})
  const output=[]
  for(const stream of [proc.stdout,proc.stderr])stream.on('data',chunk=>output.push(chunk))
  const status=await new Promise((resolve,reject)=>proc.on('error',reject).on('close',resolve))
  await writeFile(join(out,log),Buffer.concat(output),{flag:'wx'})
  console.log(version,log,status)
  return status
}
const tests={}
tests.support=await run(['--test','tests/support.test.mjs'],'support.tap')
tests.mobile=await run(['tests/profile-chat-browser.mjs'],'mobile.log')
await mkdir(join(out,'controls'))
tests.controls=await run(['benchmarks/webmeet/scripts/model-only/controls.mjs',join(out,'controls')],'controls.log')
tests.browser=await run(['benchmarks/webmeet/scripts/axes/browser-interview.mjs',join(out,'browser')],'browser.log')
await writeFile(join(out,'exits.json'),JSON.stringify(tests)+'\n')
if(Object.values(tests).some(status=>status!==0))process.exitCode=1
