// Post-hoc attribution. The policy receives no reference, label or future state.
import {createInterface} from 'node:readline'
import assert from 'node:assert/strict'
import {createHash} from 'node:crypto'
import {openModel,manifest,asset} from '../../../../../wireVM-webmeet/models/common/release.mjs'
import {openStrategy} from '../../../../../wireVM-webmeet/models/index.mjs'
import {parseProgram} from '../../../../../wireVM-webmeet/wireVMTools/common/vm.mjs'
import {request} from '../../../../../wireVM-webmeet/wireVMTools/common/inference.mjs'
import {wireTarget} from '../../../../../wireVM-webmeet/wireVMTools/common/policy-contract.mjs'
import {sentences} from '../../../../../wireVM-webmeet/models/common/training/translate.mjs'
import {initial,start} from '../../../../../wireVM-webmeet/wireVMTools/diagram/scene.mjs'
import {registry} from '../../../../../wireVM-webmeet/wireVMTools/common/registry.mjs'
import diagram from '../../../../../wireVM-webmeet/wireVMTools/diagram/index.mjs'
import profiling from '../../../../../wireVM-webmeet/wireVMTools/profiling/index.mjs'
import knowledge from '../../../../../wireVM-webmeet/wireVMTools/knowledge/index.mjs'
import misc from '../../../../../wireVM-webmeet/wireVMTools/misc/index.mjs'
const mode=process.argv[2]
assert(['toolVSS','wireVSS'].includes(mode))
const tools=registry([diagram,profiling,knowledge,misc])
const {runtime}=await openModel(mode,{weights:false,tools})
const config=runtime.lib.config
const operations=[]
const trace=({logits})=>operations.push(config.ops[logits.indexOf(Math.max(...logits))])
const {model}=await openStrategy(mode,{runtime,item:manifest.active[mode],load:asset,trace})
const digest=x=>createHash('sha256').update(JSON.stringify(x)).digest('hex')

function firstDifference(expected,predicted,choices,ok,missing){
  if(ok)return {category:'correct'}
  if(missing.length)return {category:'missingLiteral',missing}
  for(let index=0;index<expected.length;index++){
    const gold=expected[index],got=predicted[index],choice=choices[index]
    const row={index,expected:gold.type,chosen:choice}
    if(choice===null)return {...row,category:'earlyStop'}
    if(choice===undefined)return {...row,category:'executionOrHistory'}
    if(choice!==gold.type)return {...row,category:'operation'}
    if(!got)return {...row,category:'argument',slot:'unavailable'}
    for(const [slot,value] of Object.entries(gold.args)){
      if(got.args[slot]!==value)return {...row,category:'argument',slot,needed:value,selected:got.args[slot]}
    }
  }
  if(choices[expected.length])return {category:'lateStop',index:expected.length,chosen:choices[expected.length]}
  return {category:'executionOrHistory'}
}
async function session(rows){
  let gold=start(initial([])),state=gold
  const out=[]
  for(const [i,{r,saved}] of rows.entries()){
    const reading=sentences(r.syntax)
    operations.length=0
    const inputs=[]
    const tx=request(runtime,state,reading)
    const actual=await tx.predict({begin(){
      const choose=model.begin()
      return enc=>{
        inputs.push(digest([enc.features,enc.types,enc.handles]))
        return choose(enc)
      }
    }})
    assert.deepEqual(actual.calls,saved.calls)
    assert.equal(actual.response,saved.response)
    assert.equal(actual.error,saved.error)
    assert.deepEqual(inputs,saved.inputs)
    const expected=parseProgram(r.calls)
    const ref=request(runtime,gold,reading)
    const missing=expected.flatMap(c=>Object.values(c.args).filter(v=>v.startsWith('literal.')&&!ref.enc.handles.includes(v)))
    const pointerProblems=[]
    for(const item of expected){
      try{wireTarget(config,ref.enc,item)}catch(e){pointerProblems.push(e.message)}
      await ref.step(item)
    }
    const result=ref.finish()
    assert.equal(result.response,r.expected)
    const owners=[...new Set(expected.map(c=>tools.owner(c.type)))]
    if(r.example==='target'){
      assert(owners.length===1&&owners[0])
      out.push({session:r.session,originalTurn:r.originalTurn,turn:i,text:r.text,kind:owners[0],
        expected,actual:actual.calls,error:actual.error,choices:[...operations],ok:saved.ok,
        preparedOK:saved.prepared.ok,pointerProblems,
        first:firstDifference(expected,actual.calls,operations,saved.ok,missing)})
    }
    state=actual.session
    gold=result.session
  }
  return out
}
try{
  for await(const line of createInterface({input:process.stdin})){
    console.log(JSON.stringify(await session(JSON.parse(line))))
  }
}finally{await runtime.lib.close()}
