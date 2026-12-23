// Run from a disposable paired checkout prepared by decoder123/install.mjs.
// The candidate receives only the input packets. Numeric taps cannot change
// a decision. Group them after inference using the original trace counters.
import assert from 'node:assert/strict'
import {existsSync} from 'node:fs'
import {join} from 'node:path'
import {base,packets,json,header,hash,load,store} from '../networks115/io.mjs'
import {subscribe} from '../../../../../../wireVM-webmeet/tools/simulation/decoder123/runtime.mjs'
const [cache,output,stage,variant,...span]=process.argv.slice(2)
assert(cache&&output&&stage&&variant)
const contract=json(join(base,'../decoder.json'))
assert.equal(contract.network,hash(join(base,'models/common/network.mjs')))
assert.equal(contract.runtime,hash(join(base,'tools/simulation/decoder123/runtime.mjs')))
const indices=packets(...span)
for(const i of indices){
  assert(existsSync(header(cache,i,'input')))
  assert(!existsSync(header(output,i,'actual'))&&!existsSync(header(output,i,'trace')))
}
const events=[]
const stop=subscribe(item=>{
  assert.equal(item.mode,contract.mode)
  assert.equal(item.version,contract.version)
  assert.deepEqual(item.emitted,contract.mode==='audit'?item.greedy:item.joint)
  assert(!item.changed||item.gain>0)
  events.push(item)
})
try{await import('../networks115/run.mjs')}finally{stop()}
let offset=0
for(const i of indices){
  const {rows,meta}=load(output,i,'actual')
  assert.equal(meta.policy.sources['models/common/network.mjs'],contract.network)
  const grouped=[]
  for(const {id,whole} of rows){
    const first=offset
    offset+=whole.observed??0
    assert(offset<=events.length)
    grouped.push({id,events:events.slice(first,offset)})
  }
  store(output,i,'trace',{contract,script:hash(import.meta.filename),actual:hash(header(output,i,'actual'))},grouped)
}
assert.equal(events.length,offset)
console.log('Captured',offset,'choices with',events.filter(t=>t.changed).length,'different tuples')
