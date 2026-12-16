// Copy only the reader, spell checker and neural chat dependencies of the static site.
import {copyFile, mkdir, readFile, writeFile, rm} from 'node:fs/promises'
import {createHash} from 'node:crypto'
import {resolve} from 'node:path'
const root=resolve(import.meta.dirname,'..')
const vm=resolve(root,'../sop-wireVM')
const nlu=resolve(root,'../soplang-nlu')
const build=resolve(root,'docs/build')
function hashFile(buf){return createHash('sha256').update(buf).digest('hex')}
const editor=resolve(vm,'models/editor')
const info=JSON.parse(await readFile(resolve(editor,'release.json')))
for(const mode of ['toolVSS','wireVSS','catalog']){
  const spec=info.archives[mode]
  if(spec.name!==mode+'.zip'||hashFile(await readFile(resolve(editor,spec.name)))!==spec.sha256)
    throw Error('Unexpected archive for '+mode)
}
const files={}
async function store(name,source) {
  const target=resolve(build,name)
  if(source&&name.startsWith('wire/')&&name.endsWith('.mjs')){
    // Version transitive imports too. Pages may cache an older module at the unqualified URL.
    const js=await readFile(source,'utf8')
    const rev='studio4'
    await writeFile(target,js.replace(/from '([.][/][a-z-]+[.]mjs)'/g,"from '$1?v="+rev+"'"))
  }else if(source)await copyFile(source,target)
  const data=await readFile(target)
  files[name]={bytes:data.length,sha256:hashFile(data)}
}
await mkdir(build+'/wire',{recursive:true})
await store('wire/kernels.wasm',vm+'/browser/kernels.wasm')
for(const name of ['editor.mjs','editor-controls.mjs','editor-dialogue.mjs','editor-guide.mjs','editor-geometry.mjs','editor-intent.mjs','editor-network.mjs','editor-scene.mjs','editor-svg.mjs','editor-vm.mjs','editor-wires.mjs',
                   'drawing-hashes.mjs','drawing-hashes.LICENSE'])
  await store('wire/'+name,resolve(vm,'browser',name))
for(const name of ['catalog','toolVSS','wireVSS'])await store('wire/'+name+'.zip',resolve(editor,name+'.zip'))
for(const name of ['rvss.zip','brainvss.zip','soplang-nlu-assets.zip','soplang-nlu.mjs'])
  await store('nlu/'+name,nlu+'/portableLib/dist/'+name)
for(const name of ['symbolic-spell.mjs','spell-assets.zip'])await store('spell/'+name)
const versions=JSON.parse(await readFile(nlu+'/models/release/versions.json'))
const gemma=JSON.parse(await readFile(resolve(build,'gemma/model.json')))
if(gemma.dataset!==info.dataset)throw Error('Gemma is from a different editor data release')
for(const f of gemma.parts){
  await store('gemma/'+f.name)
  if(files['gemma/'+f.name].sha256!==f.sha256)throw Error('Invalid GGUF part')
}
for(const file of ['model.json','wllama.wasm','wllama.mjs','wllama.LICENSE','llama.cpp.LICENSE','Notice.txt','Terms.txt','Prohibited-Use.txt'])
  await store('gemma/'+file)
const manifest={gemma,dataset:info.dataset,drawing:'Chat + diagram',versions,files}
await writeFile(build+'/manifest.mjs','export default '+JSON.stringify(manifest,null,2)+'\n')
console.log('Packaged',Object.keys(files).length,'files,',Object.values(files).reduce((n,f)=>n+f.bytes,0),'bytes')
