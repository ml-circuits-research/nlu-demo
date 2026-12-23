// Run the byte-identical Pages test against a candidate site before public
// activation. The original paths are untouched, including the test runner.
import {mkdtempSync,readFileSync,writeFileSync,mkdirSync,symlinkSync,existsSync} from 'node:fs'
import {join,resolve} from 'node:path'
import {tmpdir} from 'node:os'
import {spawnSync} from 'node:child_process'
import assert from 'node:assert/strict'
import {createHash} from 'node:crypto'

const [site,mode,suite]=process.argv.slice(2)
assert(/^staged[0-9]+(?:-[a-z0-9]+)*$/.test(site))
assert(['wireVSS','toolVSS'].includes(mode)&&['controls','independent','dependent'].includes(suite))
const actual=resolve(import.meta.dirname,'../../..')
const source=resolve(actual,'../../../wireVM-webmeet')
const dir=join(source,'runs/review',site)
const docs=join(dir,'docs')
const receipt=join(dir,'stage.json')
const sha=p=>createHash('sha256').update(readFileSync(p)).digest('hex')
assert(existsSync(receipt)&&!existsSync(join(docs,'model-comparison/review.mjs')))
const key=sha(receipt)
const tmp=mkdtempSync(join(tmpdir(),'pages-'))
const page=join(tmp,'nlu-demo'),root=join(page,'benchmarks/webmeet')
const where=join(root,'scripts/context/delivery99')
mkdirSync(where,{recursive:true})
for(const [from,to] of [[source,join(tmp,'wireVM-webmeet')],[docs,join(page,'docs')],
  ...['results','cases','scripts/context/decomposition90','scripts/context/tolerance93']
    .map(path=>[join(actual,path),join(root,path)])])symlinkSync(from,to,'dir')
for(const name of ['run.mjs','README.md']){
  const path=join(where,name)
  writeFileSync(path,readFileSync(join(import.meta.dirname,name)),{flag:'wx'})
  assert.equal(sha(path),sha(join(import.meta.dirname,name)))
}
const check=spawnSync(process.execPath,['--preserve-symlinks',join(where,'run.mjs'),'pages',mode,suite,site,'full'],{stdio:'inherit'})
assert.equal(check.status,0)
assert.equal(key,sha(receipt))
console.log('Staged asset inventory',key)
