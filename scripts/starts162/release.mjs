// Only Node built-ins are needed to verify a standalone Pages checkout.
import assert from 'node:assert/strict'
import {createHash} from 'node:crypto'
import {constants} from 'node:fs'
import {copyFile,mkdir,readFile,rename} from 'node:fs/promises'
import {dirname,join,resolve} from 'node:path'
import {inventory} from '../staging99/release.mjs'

const pages=resolve(import.meta.dirname,'../../docs')
// The build that was checked, the site it replaces, and the archive of the policy.
const version='c913fe8c5c31543c'
const site='1ec0ef221f15524792d98d5b185e8c4b9897af28f69e24a43a6327a08a67cb6e'
const baseline='b2b5a34caa5f99f11684037df1fdce7c03e2a593562d0c384d9450819a2d938d'
const sources='fd3f5fa9d346d526d5e4426a8569fa71748d3fe2bb89711141f10a42407e057d'
const weights='2682b616a8642f6741d72b2ba16376863b2c43ca9f7e44c5456acd5bbe9eb20e'
// The build of this release that the site may hold when this one is activated: the build of 13:56. Its own folder and worker are retired in place of those of the baseline.
const previous={site:'4f690a053d6bbd98008c0b55a4ceab7577ae41479ad80312399d13e982a3ce26',retired:['wire-0df08974cfd6800a','worker-0df08974cfd6800a.mjs','build/twice-wireVSS-d6169b057d4f.zip']}
const hash=value=>createHash('sha256').update(value).digest('hex')
const digest=map=>hash(JSON.stringify(map))
const json=async path=>JSON.parse(await readFile(path,'utf8'))

export async function verifyRelease(root,web){
  assert.equal(web.release,version)
  const {wireVSS,toolVSS}=web.active
  assert.equal(wireVSS.sha256,weights)
  assert.equal(toolVSS.sha256,'60b32da11e7cbb616bee0dc7c2d5133bcf1d92673663892a40dbb615b0676189')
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
