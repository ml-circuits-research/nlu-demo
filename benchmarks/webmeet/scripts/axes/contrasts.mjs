// Controlled intervention. Reset before each sentence, then test one explicit reversal.
import {caseDir,resultDir,siteDir} from '../paths.mjs'
import {readFile,writeFile,mkdir} from 'node:fs/promises'
import {join} from 'node:path'
import {openDiscovery} from '../../../../docs/model-comparison/wireVMTools/profiling/discovery/open.mjs'
import {sentenceEncoder} from '../../../../docs/model-comparison/models/profiling/encoder.mjs'
import {dot} from '../../../../docs/model-comparison/models/common/tensors.mjs'
import release from '../../../../docs/model-comparison/webmeet.mjs'
const load=async key=>Uint8Array.from(await readFile(join(siteDir,'model-comparison',key))).buffer
const pairs=JSON.parse(await readFile(join(caseDir,'axes','contrasts.json')))
const modes=['toolVSS','wireVSS']
const games=await Promise.all(modes.map(mode=>openDiscovery(load,()=>.25,mode)))
const embed=await sentenceEncoder(await load('models/profiling/weights/encoder.zip'),await load('build/kernels.wasm'))
const results=[]
for(const [axis,yes,no] of pairs){
  const sim=dot(embed(yes),embed(no))
  const entry={axis,yes,no,cosine:Math.round(10000*sim)/10000}
  for(const [i,g] of games.entries()){
    const clear=()=>g.control({action:'clear'})
    function sign(text){
      const record=g.respond(text)?.records?.find(r=>r.axis===axis)
      return record?Math.sign(record.value):0
    }
    clear()
    const positive=sign(yes)
    sign(no)
    const mixed=g.snapshot().groups.flatMap(g=>g.axes).find(a=>a.id===axis).mixed
    clear()
    const negative=sign(no)
    entry[modes[i]]={positive,negative,mixed}
  }
  results.push(entry)
  console.log(axis,entry.cosine,entry.toolVSS,entry.wireVSS)
}
const avg=results.reduce((n,r)=>n+r.cosine,0)/results.length
const report=['# Affirmations and negations · '+release.build,'','The shipped quantized MiniLM embeds each original sentence. Cosine similarity measures proximity. Each independent chat starts empty. A plus or minus marks the observed direction on the target axis. A dot marks no observation. The conflict check sends both sentences to the same chat in sequence.','','Mean cosine similarity was '+avg.toFixed(3)+'. These deliberately contrasting pairs are a diagnostic. Absence of a preference or experience need not imply a strong opposite preference.','','| Strategy | Correct opposite directions | Positive on both | No score on negation | Flagged conflict in one chat |','|---|---:|---:|---:|---:|']
for(const mode of modes){
  const all=results.map(r=>r[mode])
  const count=test=>all.filter(test).length+'/'+all.length
  report.push('| '+[mode,count(v=>v.positive===1&&v.negative===-1),count(v=>v.positive===1&&v.negative===1),count(v=>v.negative===0),count(v=>v.mixed)].join(' | ')+' |')
}
report.push('','| Axis | Affirmation | Contrast | Cosine | toolVSS | wireVSS |','|---|---|---|---:|---|---|')
const sym=n=>n>0?'+':n<0?'−':'·'
for(const r of results)report.push('| '+[r.axis,r.yes,r.no,r.cosine,...modes.map(m=>sym(r[m].positive)+' / '+sym(r[m].negative)+(r[m].mixed?' (mixed)':''))].join(' | ')+' |')
const out=join(resultDir,'axes',release.build)
await mkdir(out,{recursive:true})
await writeFile(join(out,'CONTRASTS.md'),report.join('\n')+'\n')
await writeFile(join(out,'contrasts.json'),JSON.stringify(results,null,2)+'\n')
console.log(report.slice(0,10).join('\n'))
