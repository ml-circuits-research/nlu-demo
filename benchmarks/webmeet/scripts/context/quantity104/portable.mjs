// Public schemas and number facts only. The builder and browser use this
// exact projection. Application syntax and tool calls do not enter it.
export const menuDigest='b4843ac28818f404068c597249f6d36fec98260f1d8367556b29967114e6776f'
export const overlayDigest='437532734682a0142cf107b2fb13f63e31cf3ed8391358424e640451c4da1256'
export const menuName='quantity/menu.json'
export const names={grammar:'quantity/wirevm.sop',world:'quantity/number-schema.sop',facts:'quantity/number-words.sop'}
const ensure=(ok,issue)=>{if(!ok)throw Error(issue)}
const decode=bytes=>new TextDecoder('utf-8',{fatal:true}).decode(bytes)

// Match quantity100/sources.mjs. The general English schema includes an
// optional boolean for the separate misspelling shard. It is outside this
// grammar. Validation will reject any number record that uses that field.
export function materialize({grammar,world,facts},api){
  const {compileState,validateWire,parse,readValue,quantityContract,cardinalIndex}=api
  const numeric=compileState([grammar],{inputs:['vm.num']})
  const exact=parse(world,{ordered:true}).filter(w=>w.attrs.of?.[0]==='w.lang.en.number'&&
    w.attrs.key?.[0]!=='misspelled').map(w=>['@'+w.id,w.type,
    ...w.slots.map(([role,value])=>role+'='+value)].join(' ')).join('\n')
  const schema=compileState([exact],{facts:['w.lang.en.number']})
  const rows=[]
  for(const {id,type,slots} of parse(facts,{ordered:true})){
    if(type!=='w.lang.en.number')continue
    const row={id,type,slots:slots.filter(([key])=>key!=='core.source').map(([role,token])=>{
      const {kind,v}=readValue(token)
      return [role,kind==='string'?'str':kind,v]
    })}
    validateWire(schema,row,new Map())
    rows.push(row)
  }
  const index=cardinalIndex(rows),contract=quantityContract(numeric)
  ensure(index.size>0,'Missing positive cardinal facts')
  return {numeric,contract,index}
}

// load() checks the actual bytes against the review asset manifest.
// The frozen menu additionally fixes the source digests and runtime schema.
export async function activate(active,review,load,api){
  const {item,files,quantity:q}=review
  ensure(q&&item.mode==='wireVSS'&&review.mode===item.mode&&review.arm==='frozen'&&
    review.inputCondition==='input4'&&review.sourceOrder&&review.nominalSpans&&review.coordinates&&
    !review.segmentValues&&!review.endpointHints&&!review.targetHints&&!review.connectHints,
    'Wrong review quantity input')
  ensure(q.version===api.version&&review.menu===api.dataset&&q.menu===menuDigest&&
    q.overlay===overlayDigest&&files[menuName]===q.menu,'Wrong review quantity assets')
  const {checks,catalog,menu}=JSON.parse(decode(await load(menuName)))
  ensure(checks.runtime===files['runtime.zip']&&checks.previous===api.previous&&
    checks.version===q.version&&menu.dataset===review.menu,'Wrong review quantity parent')
  const texts={}
  for(const [key,name] of Object.entries(names)){
    ensure(files[name]===checks[key],'Wrong quantity source '+key)
    texts[key]=decode(await load(name))
  }
  const {contract,index}=materialize(texts,api)
  ensure(index.size===q.cardinals,'Different cardinal index')
  active.inputCondition=review.inputCondition
  await api.install(active,{checks,catalog,menu,contract,index})
  ensure(active.host.quantity&&active.lib.config.dataset===review.menu,'Quantity contract unavailable')
}
