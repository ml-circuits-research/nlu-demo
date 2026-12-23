// Only Node built-ins are needed to verify a standalone Pages checkout.
import assert from 'node:assert/strict'
import {createHash} from 'node:crypto'
import {constants} from 'node:fs'
import {copyFile,mkdir,readFile,rename} from 'node:fs/promises'
import {dirname,join,resolve} from 'node:path'
import {inventory} from '../staging99/release.mjs'

const pages=resolve(import.meta.dirname,'../../docs')
const version='ac1da401100a53bf'
const first='8052d30b974edd3dc443bae9848a7f24781905d4ba67c5c89d49651120c74348'
const previous='94608b948cf3e5d07108ebece7b260914f837072088e364cbff0c3f3c4031082'
const site='b2b5a34caa5f99f11684037df1fdce7c03e2a593562d0c384d9450819a2d938d'
const baseline='529700372d342dea0ba0165da799064e1dbc9a6956783f77a95585aee8cf7067'
const sources='df84ab89218aa1062dd8180e569ef4ac62c534e95115e51bba0287861f58477d'
const hash=value=>createHash('sha256').update(value).digest('hex')
const digest=map=>hash(JSON.stringify(map))
const json=async path=>JSON.parse(await readFile(path,'utf8'))

export async function verifyRelease(root,web){
  assert.equal(web.release,version)
  const {wireVSS,toolVSS}=web.active
  assert.equal(wireVSS.sha256,'850429283a01207bc0bfbac30364a723a9b910ab122e565f413335e5e8368a1b')
  assert.equal(toolVSS.sha256,'60b32da11e7cbb616bee0dc7c2d5133bcf1d92673663892a40dbb615b0676189')
  assert.equal(wireVSS.joint.reader.bundle,'99f4299344f3ea0e0e6b2a2d0281fd89b3b63afa6a4c730821d89e3f30143a0e')
  assert.equal(wireVSS.joint.trainingReader.bundle,'0ebcc5f74057f06b59b13b179a419dd2e52aab478b070652a4f1ce0e428cd93e')
  assert.equal(wireVSS.joint.partition.name,'boundary92')
  assert.equal(wireVSS.joint.inputCondition,'input4')
  assert.equal(wireVSS.joint.referenceSearch,'place111')
  assert.equal(web.joint.wireVSS.referenceSearch,wireVSS.joint.referenceSearch)
  assert.equal(digest(await inventory(root)),site,'Site differs from the browser-tested release')
}

export async function activate(stage,preview){
  const report=await json(join(stage,'stage.json'))
  const src=join(stage,'docs')
  assert.equal(report.release,version)
  assert.equal(digest(report.sources),sources)
  assert.equal(digest(report.before),baseline)
  assert.equal(digest(report.files),site)
  assert.equal(report.digest,site)
  const current=await inventory(pages)
  if(digest(current)===site){
    console.log('Release already active',version)
    return
  }
  const sameWeights=[first,previous].includes(digest(current))
  assert(sameWeights||digest(current)===baseline,'Refusing to replace a modified Pages checkout')
  const retired=sameWeights?
    ['model-comparison/wire-9a341ada715113d7','model-comparison/worker-9a341ada715113d7.mjs']:['model-comparison/wire-c4307b3d014008e0','model-comparison/worker-c4307b3d014008e0.mjs',
    'model-comparison/build/twice-wireVSS-acdc41676d8a.zip']
  const touched=Object.keys(report.files).filter(k=>report.files[k]!==current[k])
  for(const k of Object.keys(current))if(!Object.hasOwn(report.files,k))
    assert(retired.some(r=>k===r||k.startsWith(r+'/')),k)
  console.log(preview?'Preview':'Activating',version,touched.length,'updated files')
  if(preview)return
  // Retain the exact prior host outside docs, including its model and worker.
  // Back up by renaming on the same filesystem, even with a tmpfs build.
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
  console.log('Prior release changes retained at',saved)
}
