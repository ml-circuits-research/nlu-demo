// Only Node built-ins are needed to verify a standalone Pages checkout.
import assert from 'node:assert/strict'
import {createHash} from 'node:crypto'
import {constants} from 'node:fs'
import {copyFile,mkdir,readFile,rename} from 'node:fs/promises'
import {dirname,join,resolve} from 'node:path'
import {inventory} from '../staging99/release.mjs'

const pages=resolve(import.meta.dirname,'../../docs')
// The build that was checked, the site it replaces, and the archive of the policy.
const version='33be00b17bdc16bd'
const site='af3b6dd528af959dda4bfbedde2e36ab749b5359a143b9da17d1389dcedb348b'
const baseline='b2b5a34caa5f99f11684037df1fdce7c03e2a593562d0c384d9450819a2d938d'
const sources='8d0fffdb3d1ad45268e12639e187b3c732fe426593ad4cb6f302bec118d203e3'
const weights='79d008e7f030040f5e20269f07d7a7968c898175f916569511d958ef98e3b111'
// toolVSS of the settings and of the comparison.
const toolWeights='60b32da11e7cbb616bee0dc7c2d5133bcf1d92673663892a40dbb615b0676189'
// The build that the site may hold when this one is activated: 4.0.175, of 26 December, 06:57, with the settings and the comparison page of `1e3722aa` built in. Its own folder, worker and archive are retired in place of those of the baseline.
const previous={site:'c30e89460d8b46751fa6ff804dd3c4d5672e6e9b2f2f7776d236f0ac0e37733c',retired:['wire-9cfcd350c8987292','worker-9cfcd350c8987292.mjs','build/twice-wireVSS-d9aa192020ea.zip']}
const hash=value=>createHash('sha256').update(value).digest('hex')
const digest=map=>hash(JSON.stringify(map))
const json=async path=>JSON.parse(await readFile(path,'utf8'))

export async function verifyRelease(root,web){
  assert.equal(web.release,version)
  const {wireVSS,toolVSS}=web.active
  assert.equal(wireVSS.sha256,weights)
  assert.equal(toolVSS.sha256,toolWeights)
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
  assert(earlier||digest(current)===baseline,'Refusing to replace a modified Pages checkout')
  const retired=(earlier?previous.retired:report.retired).map(path=>'model-comparison/'+path)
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
