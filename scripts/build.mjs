// Copy only the reader, spell checker and neural chat dependencies of the static site.
import {copyFile, mkdir, readFile, writeFile} from 'node:fs/promises'
import {createHash} from 'node:crypto'
import {resolve} from 'node:path'
const root=resolve(import.meta.dirname,'..')
const vm=resolve(root,'../sop-wireVM')
const nlu=resolve(root,'../soplang-nlu')
const build=resolve(root,'docs/build')
const model=process.argv[2]??resolve(root,'../external-data/wirevm/models/social-browser.zip')
const meta=JSON.parse(await readFile(vm+'/experiments/e12_social/browser.json'))
const hash=buf=>createHash('sha256').update(buf).digest('hex')
if(hash(await readFile(model))!==meta.sha256)throw Error('Unexpected chat model')
const files={}
async function store(name,source) {
  const target=resolve(build,name)
  if(source)await copyFile(source,target)
  const data=await readFile(target)
  files[name]={bytes:data.length,sha256:hash(data)}
}
await mkdir(build+'/wire',{recursive:true})
for(const name of ['chat.mjs','repetition.mjs','points.mjs','network.mjs','kernels.wasm'])await store('wire/'+name,vm+'/browser/'+name)
await store('wire/social.zip',model)
for(const name of ['rvss.zip','brainvss.zip','soplang-nlu-assets.zip','soplang-nlu.mjs'])
  await store('nlu/'+name,nlu+'/portableLib/dist/'+name)
for(const name of ['symbolic-spell.mjs','spell-assets.zip'])await store('spell/'+name)
const versions=JSON.parse(await readFile(nlu+'/models/release/versions.json'))
const manifest={model:'wireVSS · social 17316',versions,files}
await writeFile(build+'/manifest.mjs','export default '+JSON.stringify(manifest,null,2)+'\n')
console.log('Packaged',Object.keys(files).length,'files,',Object.values(files).reduce((n,f)=>n+f.bytes,0),'bytes')
