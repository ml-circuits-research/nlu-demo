// A read-only audit of what reached the policy. Use the prior six predictions
// to reconstruct the original world and verify the recorded input fingerprint.
import assert from 'node:assert/strict'
import {readFile} from 'node:fs/promises'
import {gunzipSync} from 'node:zlib'
import {createHash} from 'node:crypto'
import {asset,openModel} from '../../../../../wireVM-webmeet/models/common/release.mjs'
import {unpack} from '../../../../../wireVM-webmeet/models/common/archive.mjs'
import {hasher} from '../../../../../wireVM-webmeet/models/common/encoder.mjs'
import {space} from '../../../../../wireVM-webmeet/models/common/space.mjs'
import {sentences} from '../../../../../wireVM-webmeet/models/common/training/translate.mjs'
import {restore} from '../../../../../wireVM-webmeet/wireVMTools/common/state.mjs'
import {request} from '../../../../../wireVM-webmeet/wireVMTools/common/inference.mjs'
import {registry} from '../../../../../wireVM-webmeet/wireVMTools/common/registry.mjs'
import diagram from '../../../../../wireVM-webmeet/wireVMTools/diagram/index.mjs'
import profiling from '../../../../../wireVM-webmeet/wireVMTools/profiling/index.mjs'
import knowledge from '../../../../../wireVM-webmeet/wireVMTools/knowledge/index.mjs'
import misc from '../../../../../wireVM-webmeet/wireVMTools/misc/index.mjs'

const home=new URL('../../',import.meta.url)
const raw=path=>readFile(new URL(path,home))
const rows=buffer=>buffer.toString().trim().split('\n').map(JSON.parse)
const cases=new Map(rows(await raw('cases/continuity/paired.jsonl')).map(c=>[c.key+'/'+c.side,c]))
const tools=registry([diagram,profiling,knowledge,misc])
const menu=(await unpack(await asset('runtime.zip'))).get('menu')
const frozen=JSON.parse(new TextDecoder().decode(menu),(_,v)=>v?.__map?new Map(v.__map):v?.__set?new Set(v.__set):v)
for(const mode of ['toolVSS','wireVSS']){
  const {runtime}=await openModel(mode,{weights:false,tools})
  runtime.host.sessionProfile=frozen.host.sessionProfile
  const config=runtime.lib.config
  const transform=space(config),hash=hasher(config.bins)
  try{
    for(const saved of rows(gunzipSync(await raw('results/continuity/full-state/paired-'+mode+'.jsonl.gz')))){
      if(!saved.turns.slice(0,6).every(t=>t.ok))continue
      const c=cases.get(saved.session+'/'+saved.side)
      let state=restore(runtime.host,c.initial_world)
      for(let i=0;i<6;i++){
        const tx=request(runtime,state,sentences(c.syntax[i]))
        for(const call of saved.turns[i].calls)await tx.step(call)
        const actual=tx.finish()
        assert.equal(actual.response,saved.turns[i].response)
        state=actual.session
      }
      const {enc}=request(runtime,state,sentences(c.syntax[6]))
      const digest=createHash('sha256').update(JSON.stringify([enc.features,enc.types,enc.handles])).digest('hex')
      assert.equal(digest,saved.turns[6].inputs[0])
      const features=enc.features.map(f=>transform(f).linked)
      const offset=enc.handles.length-features.length
      const contains=(f,triple)=>f.some(t=>t.every((v,i)=>v===triple[i]))
      const addresses=c.labels.map(label=>{
        const tag=hash('value',label)
        const node=state.scene.objects.find(o=>o.label===label)
        const index=enc.handles.indexOf(node.id)
        assert(index>=offset)
        const inputHits=features.filter(f=>contains(f,hash('source','input'))&&contains(f,tag)).length
        return {label,id:node.id,visible:contains(features[index-offset],tag),inputHits}
      })
      console.log(JSON.stringify({mode,session:saved.session,side:saved.side,digest,addresses,
        requested:[c.a,c.b],chosen:saved.turns[6].calls}))
    }
  }finally{await runtime.lib.close()}
}
