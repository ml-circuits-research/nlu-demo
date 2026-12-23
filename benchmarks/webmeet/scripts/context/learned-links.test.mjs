import test from 'node:test'
import assert from 'node:assert/strict'
import {readFile} from 'node:fs/promises'
import {join} from 'node:path'
import {fileURLToPath} from 'node:url'
import {createHash} from 'node:crypto'
import {releasedLinks} from './learned-links.mjs'

const root=fileURLToPath(new URL('../../../../../wireVM-webmeet/',import.meta.url))
const digest=bytes=>createHash('sha256').update(bytes).digest('hex')
const data=async dir=>JSON.parse(await readFile(join(root,'tests/lineage/simulation',dir)))

test('ordinary policies have no extra graph projection',async()=>{
  assert.equal(await releasedLinks(root,{kind:'contrast'},null,null),undefined)
})
for(const [stage,control,kind,field] of [['refer116','paths100','agreement','roles'],
                                         ['outcomes118','pairs96','outcomes','features']]){
  test(stage+' binds model metadata, original grouped order and a single release asset',async()=>{
    const schedule=await data(stage+'/schedule.json')
    const doc=await data(stage+'/packs.json')
    const study={control,kind}
    const metadata={registry:digest(JSON.stringify(doc)),version:doc.version,[field]:doc[field]}
    const roles=kind==='agreement'?[1234,...doc.roles]:doc.roles
    const tensors={
      'messages.weight':{shape:[2*(roles.length+1),32]},
      'op.weight':{shape:[25,32]},
      'role.weight':{shape:[100,32]},
      'keys.weight':{shape:[32,32]}
    }
    if(kind==='outcomes')tensors['outcomes.weight']={shape:[doc.features.length+3,32]}
    const joint={source:doc.parent,schedule:schedule[kind].epochs,[kind]:metadata}
    const info={mode:'wireVSS',variant:'twice',simulation:{joint,[kind]:metadata},tensors,roles}
    const released=await releasedLinks(root,study,schedule,info)
    assert.equal(digest(released.bytes),schedule[kind].runtime)
    assert.match(released.path,/^tools\/simulation\/(match110|outcomes118)\/runtime\.mjs$/)
    const bad=structuredClone(info)
    bad.simulation[kind].registry='substitution'
    await assert.rejects(releasedLinks(root,study,schedule,bad))
    await assert.rejects(releasedLinks(root,{...study,control:'wrong'},schedule,info))
    const shuffled=structuredClone(info)
    shuffled.simulation.joint.schedule.reverse()
    await assert.rejects(releasedLinks(root,study,schedule,shuffled))
  })
}
