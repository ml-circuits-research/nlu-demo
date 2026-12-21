import assert from 'node:assert/strict'
const signed=(key,value)=>(value===-1?'-':'')+key
export function score(inputs,output){
  assert.equal(inputs.length,output.length)
  let hits=0,targets=0,extra=0,wrong=0,pass=0,exact=0,missing=0,quiet=0,silent=0,count=0,complete=0
  const stories=inputs.map(({id,turns},i)=>{
    assert.equal(output[i].id,id)
    assert.equal(output[i].turns.length,turns.length)
    const expected=new Set(),observed=new Set()
    let ok=true,controls=0,kept=0
    for(const [j,t] of turns.entries()){
      const r=output[i].turns[j],labels=t.signals??[]
      const actual=Object.entries(r.actual).map(([k,v])=>signed(k,v))
      const right=labels.filter(x=>actual.includes(x)).length
      const success=!r.missing&&(labels.length?right===labels.length:!actual.length)
      if(!labels.length){quiet++;controls++;if(success){kept++;silent++}}
      if(r.missing)missing++
      count++
      if(success)pass++
      else ok=false
      if(success&&actual.length===labels.length)exact++
      targets+=labels.length
      hits+=right
      extra+=actual.length-right
      for(const a of labels){
        expected.add(a)
        if(actual.includes(a.startsWith('-')?a.slice(1):'-'+a))wrong++
      }
      for(const a of actual)observed.add(a)
    }
    if(ok)complete++
    const matched=[...expected].filter(x=>observed.has(x)).length
    return {id,matched,found:observed.size,target:expected.size,controls,kept,
      f1:expected.size+observed.size?2*matched/(expected.size+observed.size):Number(ok)}
  })
  const f1=stories.reduce((n,r)=>n+r.f1,0)/stories.length
  return {stories,summary:{count,pass,exact,hits,targets,extra,wrong,quiet,silent,missing,complete,f1}}
}
