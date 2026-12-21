// Preserve the complete counts for every controlled run. Each pair shares a seed.
import {resultDir} from '../paths.mjs'
import {readFile,writeFile} from 'node:fs/promises'
import {join} from 'node:path'
import assert from 'node:assert/strict'
import release from '../../../../docs/model-comparison/webmeet.mjs'
const work=process.argv[2]
const base=join(resultDir,'axes',release.build)
const seeds=[3487,3488,3489],runs=[]
for(const seed of seeds)for(const version of ['v1','v2'])for(const blind of [true,false]){
  const dir='axes'+(version==='v1'?'-v1':'')+(blind?'-blind':'')
  const from=seed===3487?base:join(work,String(seed),version)
  const {train,stamp,build,all}=JSON.parse(await readFile(join(from,dir,'scores.json')))
  assert.equal(build,release.build)
  assert.equal(train,version==='v1'?2365:2802)
  if(seed!==3487)assert.equal(stamp,runs.find(r=>r.version===version&&r.blind===blind).stamp)
  const models={}
  for(const {name,reader,matched,metrics} of all){
    if(reader==='mini'&&!matched)continue
    const totals={}
    for(const key of blind?['blind']:['unseen','challenge','reserve','fresh']){
      for(const [m,v] of Object.entries(metrics[key]))totals[m]=(totals[m]??0)+v
    }
    assert.equal(totals.n,blind?60:160)
    models[name]=totals
  }
  assert.equal(Object.keys(models).length,6)
  runs.push({seed,version,train,stamp,blind,models})
}
const output=['# Repeated fits · '+release.build,'',
  'The release uses seed 3487. We repeated both versions with seeds 3488 and 3489, without selecting or deploying the best run. All three pairs start from the same released checkpoints, use 26 epochs and keep the same thresholds. A seed affects initialization, dropout and batch order. The four syntax strategies use the literal counts fitted to each corpus. The separate MiniLM-trained controls use only the embeddings and their trained policy. The original MiniLM detector is fixed.','',
  'Each cell shows successful messages before and after adding 437 examples. The final columns give mean changes in number of messages, averaged across the three fits. Exact requires no additional axis. The same stories occur in each run. Repeating a fit does not increase the number of independent conversations. [All counts](replication.json) · [Paired differences by story](EFFECTS.md)','']
for(const blind of [true,false]){
  output.push('## '+(blind?'12 new stories · 60 turns':'32 development stories · 160 turns'),'',
    '| Strategy | 3487 | 3488 | 3489 | Mean gain | Mean exact gain |',
    '|---|---:|---:|---:|---:|---:|')
  for(const name of Object.keys(runs[0].models)){
    const pairs=seeds.map(seed=>runs.filter(r=>r.seed===seed&&r.blind===blind).map(r=>r.models[name]))
    const mean=k=>(pairs.reduce((n,[a,b])=>n+b[k]-a[k],0)/seeds.length).toFixed(1)
    output.push('| '+[name,...pairs.map(([a,b])=>a.success+' → '+b.success),mean('success'),mean('exact')].join(' | ')+' |')
  }
  output.push('')
}
await writeFile(join(base,'replication.json'),JSON.stringify({build:release.build,runs},null,2)+'\n')
await writeFile(join(base,'REPLICATION.md'),output.join('\n'))
