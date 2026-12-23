// Test the final review host as written, after source-order adaptation.
// Read static manifests as JSON. Never evaluate a failed build while auditing it.
import assert from 'node:assert/strict'
import {readFile,readdir} from 'node:fs/promises'
import {createHash} from 'node:crypto'
import {join} from 'node:path'
const sha=value=>createHash('sha256').update(value).digest('hex')
const exported=text=>{
  assert(text.startsWith('export default '))
  return JSON.parse(text.slice('export default '.length))
}
export function checkHost(session,studio){
  const imports=[...session.matchAll(/\bimport\s*\(\s*'([^']+)'\s*\)/g)].map(x=>x[1].split('?')[0])
  assert.deepEqual(imports,['./build/nlu/soplang-nlu.mjs','./model-comparison/studio.mjs',
    './build/spell/symbolic-spell.mjs'],'Only the review studio can receive this session')
  assert.equal((session.match(/\bimport\s*\(/g)??[]).length,imports.length,'Unexpected session import')
  assert.equal((session.match(/\bcreateSession\b/g)??[]).length,1,'A review session cannot delegate')
  assert(session.includes('manifest.active[mode]')&&session.includes('await createStudio({active,'))
  assert.equal(studio.split("from './loader.mjs?").length,2)
  assert.equal(studio.split('await loadPolicy(active.name,').length,2)
  assert(!studio.includes('/wire-')&&!session.includes('/wire-'),'Published policy route in review')
}
export async function checkReview(target,mode,expected){
  const base=join(target,'model-comparison')
  const [host,studio,loader,reference,raw,manifest,weights,entries]=await Promise.all([
    readFile(join(target,'session.mjs'),'utf8'),readFile(join(base,'studio.mjs'),'utf8'),
    readFile(join(base,'loader.mjs')),readFile(new URL('./review-loader.mjs',import.meta.url)),
    readFile(join(base,'review.mjs'),'utf8'),readFile(join(target,'build/manifest.mjs'),'utf8'),
    readFile(join(base,'build/candidate.zip')),readdir(base)])
  checkHost(host,studio)
  assert(!entries.some(e=>/^wire-[a-f0-9]/.test(e)),'Public wireVSS subtree in review')
  assert.equal(sha(loader),sha(reference),'Unexpected strategy loader')
  const spec=exported(raw),{active}=exported(manifest)
  assert.equal(spec.mode,mode)
  assert.equal(spec.item.mode,mode)
  assert.deepEqual(Object.keys(active),[mode])
  assert.equal(spec.item.name,active[mode].name)
  assert.equal(expected,active[mode].sha256)
  assert.equal(expected,spec.files['candidate.zip'])
  assert.equal(expected,sha(weights),'Wrong candidate bytes')
  return {mode,weights:expected,session:sha(host),studio:sha(studio),loader:sha(loader),review:sha(raw)}
}
