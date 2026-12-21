// A zero target asks for abstention on the named axis. Other axes are ungraded.
import {caseDir,resultDir,siteDir} from '../paths.mjs'
import {readFile,writeFile,mkdir} from 'node:fs/promises'
import {join} from 'node:path'
import {openDiscovery} from '../../../../docs/model-comparison/wireVMTools/profiling/discovery/open.mjs'
import release from '../../../../docs/model-comparison/webmeet.mjs'
const load=async key=>Uint8Array.from(await readFile(join(siteDir,'model-comparison',key))).buffer
const cases=JSON.parse(await readFile(join(caseDir,'axes','scope.json')))
const modes=['toolVSS','wireVSS']
const games=await Promise.all(modes.map(mode=>openDiscovery(load,()=>.25,mode)))
const rows=cases.map(([kind,text,target])=>{
  const r={kind,text,target}
  for(const [i,g] of games.entries()){
    g.control({action:'clear'})
    const t=g.respond(text)
    const values=Object.fromEntries(Object.keys(target).map(id=>[id,Math.sign(t?.records?.find(r=>r.axis===id)?.value??0)]))
    r[modes[i]]={values,ok:!!t?.text&&Object.entries(target).every(([k,v])=>values[k]===v),text:t?.text}
  }
  return r
})
const report=['# Scope of negation · '+release.build,'','Each sentence starts a new chat. We require the indicated direction on every target. Zero means the safest choice is to leave that axis unknown. Other dimensions are ungraded. These are authored diagnostics, with subjective expectations for uncertain language.','','| Case | toolVSS | wireVSS |','|---|---:|---:|']
for(const kind of ['all',...new Set(rows.map(r=>r.kind))]){
  const sub=rows.filter(r=>kind==='all'||r.kind===kind)
  report.push('| '+[kind,...modes.map(m=>sub.filter(r=>r[m].ok).length+'/'+sub.length)].join(' | ')+' |')
}
report.push('','| Input | Target | toolVSS | wireVSS |','|---|---|---|---|')
const show=values=>Object.entries(values).map(([k,v])=>k+' '+(v>0?'+':v<0?'−':'0')).join(', ')
for(const r of rows)report.push('| '+[r.text,show(r.target),...modes.map(m=>show(r[m].values)+(r[m].ok?' ✓':' ✗'))].join(' | ')+' |')
const out=join(resultDir,'axes',release.build)
await mkdir(out,{recursive:true})
await writeFile(join(out,'SCOPE.md'),report.join('\n')+'\n')
await writeFile(join(out,'scope.json'),JSON.stringify(rows,null,2)+'\n')
console.log(report.join('\n'))
