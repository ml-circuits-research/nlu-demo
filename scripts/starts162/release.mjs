// Only Node built-ins are needed to verify a standalone Pages checkout.
import assert from 'node:assert/strict'
import {createHash} from 'node:crypto'
import {constants} from 'node:fs'
import {copyFile,mkdir,readFile,rename} from 'node:fs/promises'
import {dirname,join,resolve} from 'node:path'
import {inventory} from '../staging99/release.mjs'

const pages=resolve(import.meta.dirname,'../../docs')
// The build that was checked, the site it replaces, and the archive of the policy.
const version='b6037059d6701cd8'
const beforeNavigation='0255299aa3c1350182e0301a8bfcf1de79d8954d3a9d47ad75853099c1b9ec01'
const site='8610c3ced71037bb6c6c79f79422f577fb2e2bfd5f81ed5de9c614d78737fa2d'
const baseline='b2b5a34caa5f99f11684037df1fdce7c03e2a593562d0c384d9450819a2d938d'
const sources='dad38ce0df8f5f1fe50ffca1c1fc6672bb3cccb2f5d5ce6a37ae34b597e54122'
const weights='596a89a0a11468824915410b1b29bd84b4a35633be88fd56728f1d6d024d9643'
// toolVSS of the settings and of the comparison.
const toolWeights='bab9d03d9ab6b1360772a9318b685aa159adcde603eba039e1ef1a54251f4e9e'
// The models that write the call as one VSA vector: the hash of each one's weights.
const vectorWeights={textVSA:'91d91d95399bd1f04995a79f1e87539f405b60bc20c2946b6540c19c9c84b615'}
// The build that the site may hold when this one is activated: 6.14.193, of 29 December.
const previous={site:'1239f5f6e03d97a8fea879fbff7b0b5e458574f5a00dcb828f8da6d1c6f4b2bc',retired:['build/shown-words-09e293b8586c.json','build/twice-textVSA-aae3c58968ae.zip','wire-4315750bbcc1a2b6','worker-4315750bbcc1a2b6.mjs']}
const hash=value=>createHash('sha256').update(value).digest('hex')
const digest=map=>hash(JSON.stringify(map))
const json=async path=>JSON.parse(await readFile(path,'utf8'))

export async function verifyRelease(root,web){
  assert.equal(web.release,version)
  const {wireVSS,toolVSS}=web.active
  assert.equal(wireVSS.sha256,weights)
  assert.equal(toolVSS.sha256,toolWeights)
  assert.deepEqual(Object.fromEntries(Object.values(web.active).filter(i=>i.mode.endsWith('VSA')).map(i=>[i.mode,i.sha256])),vectorWeights)
  assert.equal(wireVSS.joint.version,'starts162')
  assert.equal(wireVSS.joint.inputCondition,'input4')
  assert.equal(wireVSS.joint.referenceSearch,'place111')
  assert.equal(web.joint.wireVSS.sha256,weights)
  assert.equal(digest(await inventory(root)),site,'Site differs from the checked release')
}

export async function activate(stage,preview){
  const report=await json(join(stage,'stage.json'))
  const src=join(stage,'docs')
  assert.equal(report.name,'starts162')
  assert.equal(report.release,version)
  assert.equal(report.weights,weights)
  assert.equal(digest(report.sources),sources)
  assert.equal(digest(report.before),baseline)
  assert.equal(digest(report.files),site)
  assert.equal(report.digest,site)
  const current=await inventory(pages)
  if(digest(current)===site){
    console.log('Release already active',version)
    return
  }
  const earlier=digest(current)===previous.site
  const menuOnly=digest(current)===beforeNavigation
  assert(menuOnly||earlier||digest(current)===baseline,'Refusing to replace a modified Pages checkout')
  const retired=menuOnly?[]:(earlier?previous.retired:report.retired).map(path=>join('model-comparison',path))
  const touched=Object.keys(report.files).filter(k=>report.files[k]!==current[k])
  for(const k of Object.keys(current))if(!Object.hasOwn(report.files,k))
    assert(retired.some(r=>k===r||k.startsWith(r+'/')),k)
  console.log(preview?'Preview':'Activating',version,touched.length,'updated files')
  if(preview)return
  // Retain the exact prior host outside docs, including its model and worker.
  const {execFileSync}=await import('node:child_process')
  const gitDir=execFileSync('git',['-C',dirname(pages),'rev-parse','--absolute-git-dir'],{encoding:'utf8'}).trim()
  const saved=join(gitDir,'retired-'+site.slice(0,16))
  await mkdir(saved)
  for(const k of touched){
    const to=join(pages,k),from=join(src,k)
    assert.equal(hash(await readFile(from)),report.files[k],k)
    if(current[k]){
      assert.equal(hash(await readFile(to)),current[k],k)
      await mkdir(dirname(join(saved,k)),{recursive:true})
      await copyFile(to,join(saved,k),constants.COPYFILE_EXCL)
    }
    await mkdir(dirname(to),{recursive:true})
    await copyFile(from,to,current[k]?0:constants.COPYFILE_EXCL)
  }
  for(const path of retired){
    await mkdir(dirname(join(saved,path)),{recursive:true})
    await rename(join(pages,path),join(saved,path))
  }
  assert.equal(digest(await inventory(pages)),site)
  console.log('Prior release retained at',saved)
}
