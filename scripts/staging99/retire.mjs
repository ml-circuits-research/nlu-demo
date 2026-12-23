// Remove one inactive checkpoint from the final distribution. The immutable
// host still supplies that exact file to the intermediate historical build.
import assert from 'node:assert/strict'
import {execFileSync} from 'node:child_process'
import {createHash} from 'node:crypto'
import {lstat,mkdir,readFile,realpath,rename,unlink,writeFile} from 'node:fs/promises'
import {join,resolve} from 'node:path'

const demo=resolve(import.meta.dirname,'../..')
const revision='015fc3e87dce5cc24e6f8003030d293a685bd30e'
const name='twice-wireVSS-f5691a0bbea6.zip'
const checksum='f5691a0bbea6711449b616ac7cf7b76d93264b9cb1952477a46c35acba46c852'
const archive='model-comparison/build/'+name
const backup='retired/'+name
const original=revision+':docs/'+archive
const sha=data=>createHash('sha256').update(data).digest('hex')
const digest=object=>sha(JSON.stringify(object))
const serialize=object=>JSON.stringify(object,null,2)+'\n'
const moduleJSON=object=>'export default '+serialize(object)
const ordered=table=>Object.fromEntries(Object.keys(table).sort().map(key=>[key,table[key]]))
const release=files=>digest(Object.fromEntries(Object.entries(files).filter(([key])=>key!=='webmeet.mjs'))).slice(0,16)

async function checked(file){
  assert((await lstat(file)).isFile(),'Expected a regular archive at '+file)
  const bytes=await readFile(file)
  assert.equal(sha(bytes),checksum,'Unexpected retired archive bytes at '+file)
  return bytes
}

export async function retirementPlan(stage,base){
  const docs=join(stage,'docs')
  const report=structuredClone(base),edits={}
  assert.equal(base.previous.name+'.zip',name)
  assert.equal(base.previous.sha256,checksum)
  assert.equal(base.files[archive],checksum)
  assert.equal(base.before[archive],checksum)
  await checked(join(docs,archive))
  const load=async key=>{
    const text=await readFile(join(docs,key),'utf8')
    assert.equal(sha(text),base.files[key],key)
    return text
  }
  const put=(key,text)=>{
    assert(!text.includes(name)&&!text.includes(checksum),key)
    edits[key]=text
    report.files[key]=sha(text)
  }
  const comparison='model-comparison/'
  const catalog=JSON.parse(await load(comparison+'manifest.json'))
  const web=JSON.parse(await load(comparison+'webmeet.json'))
  const client=JSON.parse((await load(comparison+'webmeet.mjs')).slice('export default '.length))
  const host=JSON.parse((await load('build/manifest.mjs')).slice('export default '.length))
  assert.deepEqual(web.active,base.selected)
  assert.deepEqual(catalog.items,Object.values(base.selected))
  assert.deepEqual(host.active,base.selected)
  assert(!catalog.items.some(item=>item.name+'.zip'===name))
  assert.equal(catalog.files[name],checksum)
  assert.equal(web.files['build/'+name],checksum)
  assert.equal(release(web.files),base.release)
  delete catalog.files[name]
  delete web.files['build/'+name]
  delete report.files[archive]
  report.release=client.build=host.release=web.release=release(web.files)
  put(comparison+'webmeet.mjs',moduleJSON(client))
  web.files['webmeet.mjs']=report.files[comparison+'webmeet.mjs']
  put(comparison+'manifest.json',serialize(catalog))
  put(comparison+'webmeet.json',serialize(web))
  put('build/manifest.mjs',moduleJSON(host))

  // Every replacement below updates only a content-addressed cache key.
  for(const [key,imports] of [
    ['session.mjs',['build/manifest.mjs']],['worker.mjs',['session.mjs']],
    ['settings.mjs',['model-comparison/webmeet.mjs','build/manifest.mjs']],
    ['settings.html',['settings.mjs']],
    ['chat.mjs',['model-comparison/webmeet.mjs','build/manifest.mjs','worker.mjs','settings.html']],
    ['index.html',['chat.mjs']]
  ]){
    let text=await load(key)
    for(const dependency of imports){
      const previous='?v='+base.files[dependency].slice(0,16)
      const next='?v='+report.files[dependency].slice(0,16)
      assert.notEqual(previous,next,dependency)
      assert.equal(text.split(previous).length,2,key+' → '+dependency)
      text=text.replace(previous,next)
    }
    put(key,text)
  }
  const previous=Object.fromEntries([archive,...Object.keys(edits)].map(key=>[key,base.files[key]]))
  report.retirement={archive,checksum,original,backup,previous,release:base.release,site:base.digest,
    generator:sha(await readFile(new URL(import.meta.url)))}
  report.changed=Object.keys(report.before).filter(key=>report.files[key]&&report.before[key]!==report.files[key])
  report.removed=[archive]
  report.digest=digest(report.files)
  return {report,edits}
}

export async function retireFromStage(stage,base){
  const {report,edits}=await retirementPlan(stage,base)
  await mkdir(join(stage,'retired'))
  await rename(join(stage,'docs',archive),join(stage,backup))
  for(const [file,text] of Object.entries(edits))await writeFile(join(stage,'docs',file),text)
  await writeFile(join(stage,'stage.json'),serialize(report))
}

export async function verifyRetirement(stage,report){
  const record=report.retirement
  assert.deepEqual(report.removed,[archive])
  for(const [key,value] of Object.entries({archive,checksum,original,backup}))
    assert.equal(record[key],value,key)
  assert.equal(record.generator,sha(await readFile(new URL(import.meta.url))))
  assert.equal(record.previous[archive],checksum)
  assert.equal(report.before[archive],checksum)
  assert(!Object.hasOwn(report.files,archive))
  const former=ordered({...report.files,...record.previous})
  assert.equal(digest(former),record.site,'Unexpected changes to historical files')
  const actual=await realpath(join(stage,backup))
  assert.equal(actual,join(await realpath(stage),backup),'Unexpected backup location')
  const bytes=await checked(actual)
  const historical=execFileSync('git',['-C',demo,'show',original],{maxBuffer:bytes.length+1})
  assert(bytes.equals(historical),'Retired archive differs from the original Git blob')
  return former
}

// Activation only. The caller has validated every file and every manifest.
// Recheck the public file and its independent backup just before removal.
export async function retireFromPages(stage,report){
  await verifyRetirement(stage,report)
  const path=join(demo,'docs',archive)
  const bytes=await checked(path)
  const saved=await checked(join(stage,backup))
  assert(bytes.equals(saved),'The archive backup does not match the public file')
  const a=await lstat(path),b=await lstat(join(stage,backup))
  assert(a.isFile()&&b.isFile()&&(a.dev!==b.dev||a.ino!==b.ino),'Expected an independent backup')
  await unlink(path)
}
