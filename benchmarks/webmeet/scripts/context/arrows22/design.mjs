import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {createHash} from 'node:crypto'
import {initial} from '../../../../../../wireVM-webmeet/wireVMTools/diagram/scene.mjs'
export const sha=v=>createHash('sha256').update(v).digest('hex')
export const results=new URL('../../../results/context/arrows22/',import.meta.url)
const design=readFileSync(new URL('../../../cases/context/arrows22/design.json',import.meta.url))
export const designHash=sha(design)
const forms=JSON.parse(design)
for(const k of [2,3])for(let i=0;i<6;i++)assert.equal(forms.filter(f=>f[k]===i).length,2)
const names=['Zavik','Qenor','Uldan','Mivek','Talun','Rovek']
export const cases=forms.flatMap(([form,labels,a,b],i)=>{
  const c=(b+1)%6===a?(b+2)%6:(b+1)%6
  const fixed=initial(labels.map(k=>[k,'grey']))
  const world={...fixed,layout:undefined}
  const changed=(key,mapping,from=a,to=b)=>{
    const scene={...world,objects:world.objects.map((o,k)=>({...o,label:mapping[k]}))}
    const source=mapping[from],dest=mapping[to]
    const say=form.replace('{a}',source).replace('{b}',dest)
    if(key==='order')scene.objects.reverse()
    if(key==='two')scene.objects=scene.objects.filter((o,k)=>k===a||k===b)
    const target=label=>scene.objects.find(o=>o.label===label).id
    return {i,key,say,scene,source,dest,from:target(source),to:target(dest)}
  }
  const swap=labels.slice()
  swap[a]=labels[b]
  swap[b]=labels[a]
  const novel=names.map((_,k)=>names[(k+i)%6]+String.fromCharCode(97+i))
  return [changed('base',labels),changed('reverse',labels,b,a),changed('dest',labels,a,c),
    changed('swap',swap,b,a),changed('order',labels),changed('two',labels),changed('names',novel)]
})
assert.equal(cases.length,84)
