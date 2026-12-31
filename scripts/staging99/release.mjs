// Release checks deliberately import only Node built-ins. A checkout of the
// static site can verify itself without training data or a sibling repository.
import assert from 'node:assert/strict'
import {execFileSync} from 'node:child_process'
import {createHash,randomUUID} from 'node:crypto'
import {constants} from 'node:fs'
import {copyFile,cp,lstat,mkdir,readFile,readdir,realpath,rename} from 'node:fs/promises'
import {basename,dirname,join,relative,resolve,sep} from 'node:path'

const scripts=resolve(import.meta.dirname,'..')
const review=resolve(scripts,'../../wireVM-webmeet/runs/review')
const pages=resolve(scripts,'../docs')
const previousVersion='c9ba01b3eb0c71af'
const version='16d493a53016ae83'
const baseline='84c6bc1e6bb98a5e70e2fce73c86d4e3e6fd2a6d3be5a3809fbd260caabe5cf2'
const runtime='716772bde68fa52c9f9414136084866836b6de49f3d65f3c04e9962c768da108'
const withGuide='4c6a84051717eec3dbf46844a7a31b481163cb912842c42c3f73be17eac503b8'
const published='529700372d342dea0ba0165da799064e1dbc9a6956783f77a95585aee8cf7067'
const provenance='26e8beb33b1395ee4126a118696f683203475c35857557ecad518b0df95cd113'
const sha=data=>createHash('sha256').update(data).digest('hex')
const digest=map=>sha(JSON.stringify(map))
const json=async file=>JSON.parse(await readFile(file,'utf8'))
const outside=(parent,child)=>relative(parent,child).split(sep)[0]==='..'

export async function inventory(root){
  const entries={}
  async function visit(dir){
    for(const item of await readdir(join(root,dir),{withFileTypes:true})){
      if(!dir&&(item.name==='vsaLLM'||item.name==='jsMiniBrain'))continue
      const key=join(dir,item.name)
      if(item.isDirectory())await visit(key)
      else{
        assert(item.isFile(),'Unexpected file type '+key)
        entries[key]=sha(await readFile(join(root,key)))
      }
    }
  }
  await visit('')
  return Object.fromEntries(Object.keys(entries).sort().map(key=>[key,entries[key]]))
}

export async function verifyMixed(site,web){
  assert([previousVersion,version].includes(web.release),'Unknown mixed WebMeet build')
  const {wireVSS,toolVSS}=web.active
  assert.equal(toolVSS.sha256,'60b32da11e7cbb616bee0dc7c2d5133bcf1d92673663892a40dbb615b0676189')
  assert.equal(wireVSS.sha256,'acdc41676d8abe9d8d7cc6b1192d003e8c325727df5829ad7e1ca92201ab16a9')
  assert.equal(wireVSS.joint.partition.name,'boundary92')
  assert.equal(wireVSS.joint.inputCondition,'input4')
  assert.deepEqual(wireVSS.joint.parameterRules,{name:true,property:true,arrow:true,size:true,lookup:true})
  const actual=digest(await inventory(site))
  assert(web.release===version?actual===published:actual===withGuide||actual===runtime,
    'Site differs from the reviewed static bundle')
}

export async function verifyStage(stage,expected=published){
  const report=await json(join(stage,'stage.json'))
  assert.equal(report.release,expected===published?version:previousVersion)
  assert.equal(report.baseline,'801f8b86c4969fb7dc07d95fa33271778206abb2')
  assert.equal(digest(report.sources),provenance,'Different release inputs')
  assert.equal(digest(report.before),baseline,'Different frozen host')
  assert.equal(digest(report.files),expected,'Different staged files')
  assert.equal(report.digest,expected)
  if(expected!==runtime){
    let guideFiles=report.files
    if(expected===published){
      const {verifyRetirement}=await import('./retire.mjs')
      assert.equal(report.retirement.site,withGuide)
      assert.equal(report.retirement.release,previousVersion)
      assert(outside(await realpath(pages),await realpath(stage)),'Stage must be outside public docs')
      guideFiles=await verifyRetirement(stage,report)
    }
    assert.equal(report.guide.generator,sha(await readFile(join(import.meta.dirname,'guide.mjs'))))
    assert.equal(report.guide.runtime,runtime)
    assert.deepEqual(Object.keys(report.guide.previous),['guide.html','specifications.html'])
    assert.equal(digest({...guideFiles,...report.guide.previous}),runtime,'Unexpected change outside the two guides')
  }
  return report
}

// Reproduce the same frozen generator in a new location. Never use a previous
// stage to satisfy a build. This command writes no files under Pages.
export async function rebuild(target){
  const output=resolve(target)
  const existing=await lstat(output).catch(e=>{if(e.code!=='ENOENT')throw e})
  assert(!existing,'A rebuild requires a fresh output directory')
  if(dirname(output)===review)await mkdir(review,{recursive:true})
  const parent=await realpath(dirname(output))
  assert(outside(await realpath(pages),join(parent,basename(output))),'Choose a path outside docs')
  const direct=parent===review&&/^staged99(?:-[a-z0-9]+)*$/.test(basename(output))
  const slug=direct?basename(output):'staged99-'+randomUUID()
  execFileSync(process.execPath,[join(scripts,'stage-blend86.mjs'),slug],{stdio:['ignore','pipe','inherit']})
  const generated=join(review,slug)
  const {writeGuide}=await import('./guide.mjs')
  await writeGuide(generated,await verifyStage(generated,runtime))
  const {retireFromStage}=await import('./retire.mjs')
  await retireFromStage(generated,await verifyStage(generated,withGuide))
  await verifyStage(generated)
  console.log('WebMeet runtime',version,'complete site',published)
  if(!direct){
    await mkdir(output)
    for(const file of ['docs','retired','stage.json']){
      const from=join(generated,file),to=join(output,file)
      try{await rename(from,to)}
      catch(error){
        if(error.code!=='EXDEV')throw error
        await cp(from,to,{recursive:true,force:false,errorOnExist:true})
      }
    }
  }
  return output
}

// Only the explicit activation command writes to docs. Check both the full
// source and the live host before adding any files. A retry is safe after an
// interrupted copy if every existing byte belongs to one of the two versions.
export async function activate(stage,{checkOnly=false}={}){
  const report=await verifyStage(stage)
  const {before,files,retirement}=report
  const src=join(stage,'docs')
  assert.equal(digest(await inventory(src)),published,'Wrong source site')
  const current=await inventory(pages)
  for(const [name,value] of Object.entries(current))
    assert(value===before[name]||value===files[name],'Local Pages changes at '+name)
  for(const name of Object.keys(before)){
    if(name!==retirement.archive)assert(current[name],'Missing baseline file '+name)
  }
  const changed=Object.keys(files).filter(name=>current[name]!==files[name])
  const priority=path=>path.endsWith('.html')?3:path.endsWith('manifest.json')?2:before[path]?1:0
  changed.sort((a,b)=>priority(a)-priority(b))
  const added=changed.filter(name=>!before[name]).length
  const retiring=Object.hasOwn(current,retirement.archive)
  if(retiring)assert.equal(current[retirement.archive],retirement.checksum)
  console.log('Pages activation',checkOnly?'preview':'requested',added,'new files,',changed.length-added,'updates')
  if(retiring)console.log('Retire',retirement.archive,'verified backup',join(stage,retirement.backup))
  if(checkOnly)return
  for(const name of changed){
    const from=join(src,name),to=join(pages,name)
    assert.equal(sha(await readFile(from)),files[name],name)
    if(before[name])assert.equal(sha(await readFile(to)),before[name],name)
    await mkdir(dirname(to),{recursive:true})
    await copyFile(from,to,before[name]?0:constants.COPYFILE_EXCL)
  }
  if(retiring){
    const {retireFromPages}=await import('./retire.mjs')
    await retireFromPages(stage,report)
  }
}
