import assert from 'node:assert/strict'
import {readFileSync,writeFileSync,mkdirSync} from 'node:fs'
import {createHash} from 'node:crypto'
import {gzipSync} from 'node:zlib'
import {aligned,readerId,close} from '../../../../../../wireVM-webmeet/tools/simulation/contrasts74/reader.mjs'
const suite=process.argv[2]
assert(['independent','dependent','controls'].includes(suite))
const root=new URL('../../../cases/context/stability97/',import.meta.url)
const sha=b=>createHash('sha256').update(b).digest('hex')
const rows=readFileSync(new URL(suite+'.jsonl',root))
assert.equal(sha(rows),JSON.parse(readFileSync(new URL('design.json',root))).suites[suite].aliases)
const out=new URL('../../../results/context/stability97/reader/',import.meta.url)
mkdirSync(out,{recursive:true})
const log=[]
try{
  for(const {text,id} of rows.toString().trimEnd().split('\n').map(JSON.parse)){
    try{log.push({id,whole:await aligned(text)})}
    catch(error){log.push({id,whole:{error:error.message}})}
  }
}finally{await close()}
const body=log.map(item=>JSON.stringify(item)+'\n').join('')
const report={suite,reader:readerId,cases:sha(rows),raw:sha(body),n:log.length,errors:log.filter(t=>t.whole.error).length}
writeFileSync(new URL(suite+'.jsonl.gz',out),gzipSync(body),{flag:'wx'})
writeFileSync(new URL(suite+'.json',out),JSON.stringify(report,null,2)+'\n',{flag:'wx'})
console.log(report)
