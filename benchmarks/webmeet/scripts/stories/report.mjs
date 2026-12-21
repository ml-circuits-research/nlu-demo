// Static inspection data, separate from the demo's input-only files.
import {caseDir,resultDir} from '../paths.mjs'
import {join} from 'node:path'
import {readFile,writeFile} from 'node:fs/promises'
import assert from 'node:assert/strict'
import {createHash} from 'node:crypto'
import {examples,tours} from './sources.mjs'
import {graphScore} from './grade.mjs'
const bytes=path=>readFile(path.startsWith('results/')
  ?join(resultDir,'stories',path.slice('results/'.length))
  :join(caseDir,'stories',path))
const hash=async path=>createHash('sha256').update(await bytes(path)).digest('hex')
const report={files:{},suites:{}}
async function add(name,suite,models,prefix=suite){
  const cases=suite==='tours'?await tours():await examples(suite)
  const runs={}
  for(const model of models){
    const path='results/'+prefix+(model?'-'+model:'')+'.json'
    const run=JSON.parse(await bytes(path))
    assert.equal(run.suite,suite)
    assert.deepEqual(run.rows.map(r=>r.id),cases.map(c=>c.id))
    if(suite==='tours')for(const [i,c] of cases.entries())assert.equal(run.rows[i].turns.length,c.turns.length)
    if(cases[0].expected)run.score=graphScore(cases,run.rows)
    report.files[path]=await hash(path)
    runs[model||'shared']=run
  }
  report.suites[name]={cases,runs}
}
const three=['mini','toolVSS','wireVSS'],both=three.slice(1)
await add('tours','tours',three,'current-tours')
await add('profiling','profiling',three,'current-profiling')
await add('knowledge','knowledge',[''],'current-knowledge')
await add('diagram','diagram',both,'after-diagram')
await add('unseen','unseen',both)
await add('retest','unseen',both,'retest')
await add('transfer','transfer',both)
for(const file of ['diagram.jsonl','knowledge.jsonl','profiling.jsonl','unseen.jsonl','edits.json','tours.json','transfer.jsonl']){
  report.files[file]=await hash(file)
}
const base=new URL('../../../../docs/benchmark/stories/',import.meta.url)
await writeFile(new URL('data.json',base),JSON.stringify(report)+'\n')
