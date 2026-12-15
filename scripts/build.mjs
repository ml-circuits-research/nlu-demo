// Copy only the reader, spell checker and neural chat dependencies of the static site.
import {copyFile, mkdir, readFile, writeFile, rm} from 'node:fs/promises'
import {createHash} from 'node:crypto'
import {resolve} from 'node:path'
const root=resolve(import.meta.dirname,'..')
const vm=resolve(root,'../sop-wireVM')
const nlu=resolve(root,'../soplang-nlu')
const build=resolve(root,'docs/build')
const folder=process.argv[2]??resolve(vm,'models/e29')
const release=JSON.parse(await readFile(resolve(folder,'release.json')))
const modes=['wireVSS','pointVSA','circuitVSS']
function hashFile(buf){return createHash('sha256').update(buf).digest('hex')}
for(const mode of modes){
  const spec=release.models[mode]
  if(spec.name!==mode+'.zip'||hashFile(await readFile(resolve(folder,spec.name)))!==spec.sha256)
    throw Error('Unexpected model for '+mode)
}
const files={}
async function store(name,source) {
  const target=resolve(build,name)
  if(source&&name.startsWith('wire/')&&name.endsWith('.mjs')){
    // Version transitive imports too. Pages may cache an older module at the unqualified URL.
    const js=await readFile(source,'utf8')
    await writeFile(target,js.replace(/from '([.][/][a-z-]+[.]mjs)'/g,"from '$1?v=e29-1'"))
  }else if(source)await copyFile(source,target)
  const data=await readFile(target)
  files[name]={bytes:data.length,sha256:hashFile(data)}
}
await mkdir(build+'/wire',{recursive:true})
for(const name of ['chat.mjs','reply.mjs','repetition.mjs','points.mjs','network.mjs','kernels.wasm'])await store('wire/'+name,vm+'/browser/'+name)
for(const mode of modes)await store('wire/'+mode+'.zip',resolve(folder,release.models[mode].name))
for(const stale of ['chat-e18-22.zip','search-e17.bin.gz','search.mjs','selector.mjs','relevance.mjs'])
  await rm(resolve(build,'wire',stale),{force:true})
for(const name of ['rvss.zip','brainvss.zip','soplang-nlu-assets.zip','soplang-nlu.mjs'])
  await store('nlu/'+name,nlu+'/portableLib/dist/'+name)
for(const name of ['symbolic-spell.mjs','spell-assets.zip'])await store('spell/'+name)
const versions=JSON.parse(await readFile(nlu+'/models/release/versions.json'))
const manifest={model:release.label,versions,files}
await writeFile(build+'/manifest.mjs','export default '+JSON.stringify(manifest,null,2)+'\n')
console.log('Packaged',Object.keys(files).length,'files,',Object.values(files).reduce((n,f)=>n+f.bytes,0),'bytes')
