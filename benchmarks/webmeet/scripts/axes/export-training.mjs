// Materialise the shared corpus once. The evaluation suites never enter the dataset.
import {root,resultDir} from '../paths.mjs'
import {readFile,mkdir,writeFile} from 'node:fs/promises'
import {join} from 'node:path'
import {createHash} from 'node:crypto'
import assert from 'node:assert/strict'
const version=process.env.AXES_VERSION??'v1'
const target=join(root,'../../../sop-llm-dataset/datasets/profiling/discovery/axes',version)
const {rows,labels}=JSON.parse(await readFile(join(process.argv[2],'manifest.json'),'utf8'))
const read=async(reader,name)=>(await readFile(join(resultDir,'syntax',reader,name+'.jsonl'),'utf8')).trim().split('\n').map(JSON.parse)
const maps={}
for(const [reader,version] of [['rvss','vsa2k2hmm-d22seg-e1'],['brainvss','v24-ka-c24-slim']]){
  const index=maps[reader]=new Map()
  for(const suite of new Set(rows.filter(r=>r.train).map(r=>r.suite))){
    const [meta,...sessions]=await read(version,suite)
    assert.equal(version,meta.reader)
    for(const c of sessions)index.set(suite+'/'+c.id,c.turns)
  }
}
const examples=rows.filter(r=>r.train&&!r.omit).map(({text,signals,suite,id,j},i)=>{
  const syntax=Object.fromEntries(Object.entries(maps).map(([k,v])=>[k,v.get(suite+'/'+id)[j]]))
  assert.ok(syntax.rvss&&syntax.brainvss)
  return {id:i+1,source:suite,text,signals,...syntax}
})
assert.equal(new Set(examples.map(r=>r.text)).size,examples.length)
await mkdir(target,{recursive:true})
const data=examples.map(r=>JSON.stringify(r)).join('\n')+'\n'
await writeFile(join(target,'train.jsonl'),data)
const hash=createHash('sha256').update(data).digest('hex')
await writeFile(join(target,'manifest.json'),JSON.stringify({version,rows:examples.length,sha256:hash,labels,rvss:'vsa2k2hmm-d22seg-e1',brainvss:'v24-ka-c24-slim'},null,2)+'\n')
console.log(hash,examples.length)
