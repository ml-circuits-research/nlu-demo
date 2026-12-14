// Copy only the reader, spell checker and neural chat dependencies of the static site.
import {copyFile, mkdir, readFile, writeFile} from 'node:fs/promises'
import {createHash} from 'node:crypto'
import {resolve} from 'node:path'
const root=resolve(import.meta.dirname,'..')
const vm=resolve(root,'../sop-wireVM')
const nlu=resolve(root,'../soplang-nlu')
const build=resolve(root,'docs/build')
const model=process.argv[2]??resolve(vm,'models/chat-e17-10.zip')
const selector=resolve(vm,'models/search-e17.bin.gz')
const rank=JSON.parse(await readFile(vm+'/experiments/e17_review/selector.json'))
if(hashFile(await readFile(selector))!==rank.sha256)throw Error('Unexpected selector')
const meta=JSON.parse(await readFile(vm+'/experiments/e16_transfer/wave-10/focused/browser.json'))
function hashFile(buf){return createHash('sha256').update(buf).digest('hex')}
if(hashFile(await readFile(model))!==meta.sha256)throw Error('Unexpected chat model')
const files={}
async function store(name,source) {
  const target=resolve(build,name)
  if(source&&name.startsWith('wire/')&&name.endsWith('.mjs')){
    // Version transitive imports too. Pages may cache an older module at the unqualified URL.
    const js=await readFile(source,'utf8')
    await writeFile(target,js.replace(/from '([.][/][a-z-]+[.]mjs)'/g,"from '$1?v=e17b-3'"))
  }else if(source)await copyFile(source,target)
  const data=await readFile(target)
  files[name]={bytes:data.length,sha256:hashFile(data)}
}
await mkdir(build+'/wire',{recursive:true})
for(const name of ['chat.mjs','search.mjs','selector.mjs','relevance.mjs','repetition.mjs','points.mjs','network.mjs','kernels.wasm'])await store('wire/'+name,vm+'/browser/'+name)
await store('wire/chat-e17-10.zip',model)
await store('wire/search-e17.bin.gz',selector)
for(const name of ['rvss.zip','brainvss.zip','soplang-nlu-assets.zip','soplang-nlu.mjs'])
  await store('nlu/'+name,nlu+'/portableLib/dist/'+name)
for(const name of ['symbolic-spell.mjs','spell-assets.zip'])await store('spell/'+name)
const versions=JSON.parse(await readFile(nlu+'/models/release/versions.json'))
const manifest={model:'E17b · 10 focused',versions,files}
await writeFile(build+'/manifest.mjs','export default '+JSON.stringify(manifest,null,2)+'\n')
console.log('Packaged',Object.keys(files).length,'files,',Object.values(files).reduce((n,f)=>n+f.bytes,0),'bytes')
