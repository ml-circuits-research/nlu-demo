// Refresh cache keys from leaves to entry points after a WebMeet or UI build.
import {createHash} from 'node:crypto'
import {readFile,writeFile} from 'node:fs/promises'
const docs=new URL('../docs/',import.meta.url)
const hash=async url=>createHash('sha256').update(await readFile(url)).digest('hex').slice(0,16)
for(const path of ['model-comparison/loader.mjs','model-comparison/worker.mjs','model-comparison/app.mjs','model-comparison/index.html','settings.mjs','settings.html','model-comparison/studio.mjs','session.mjs','worker.mjs','handles.mjs','properties.mjs','board.mjs','chat.mjs','index.html','guide.html','benchmark/index.html','benchmark/stories/index.html','benchmark/model-only/index.html']){
  const url=new URL(path,docs)
  let source=await readFile(url,'utf8')
  for(const [,ref] of source.matchAll(/['"](\.\.?\/[\w./-]+\.(?:mjs|css))\?v=[a-f\d]+['"]/g)){
    const version=await hash(new URL(ref,url))
    source=source.replace(new RegExp(ref.replaceAll('.','\\.')+'\\?v=[a-f\\d]+','g'),ref+'?v='+version)
  }
  if(path==='chat.mjs')source=source.replace(/href\+'\?v=[a-f\d]+'/,"href+'?v="+await hash(new URL('settings.html',docs))+"'")
  await writeFile(url,source)
}
