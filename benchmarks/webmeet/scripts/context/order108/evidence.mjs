// Post-run diagnostics. Inspect only exact writer spans and archived SOP
// coordinates. None of these functions is imported by the candidate process.
import assert from 'node:assert/strict'
import {sentences} from '../../../../../../wireVM-webmeet/models/common/training/translate.mjs'
import {get,handle} from '../../../../../../wireVM-webmeet/wireVMTools/common/wires.mjs'
import {alignment} from '../../../../../../wireVM-webmeet/tools/simulation/count104/transaction.mjs'

const normalized=t=>t.normalize('NFC').toLowerCase().replace(/\s+/gu,' ').trim()
const word=t=>/[\p{L}\p{N}_]/u.test(t??'')
function rawPositions(text,surface){
  const phrase=normalized(surface)
  const hits=[]
  for(let start=text.indexOf(phrase);start>=0;start=text.indexOf(phrase,start+1)){
    const end=start+phrase.length-1
    if(word(text[start-1])&&word(phrase[0])||word(text[end+1])&&word(phrase.at(-1)))continue
    hits.push({start,end})
  }
  return hits
}
function roles(p){
  const spans=p.orderCell[0]==='O'?p.mention:p.mention.slice().reverse()
  return spans.map((surface,i)=>({surface,goal:0,role:i?'value':'subject'}))
}
function orientation([a,b]){
  if(a.matches.length!==1||b.matches.length!==1)return '?'
  const [x,y]=[a.matches[0],b.matches[0]]
  return x.end<y.start?'O':y.end<x.start?'V':'?'
}

// Use the exact independently read suffix to locate the annotation. A
// different tokenization makes the marker unlocatable, never a guessed cut.
function marker(source,bare,aside){
  if(!aside)return 0
  if(!bare?.sourceOrder)return null
  const tail=bare.sourceOrder
  const n=source.length-tail.length
  return n>0&&tail.every((t,i)=>t.value===source[i+n].value)?n:null
}

const finite=new Set(['imperative','declarative','interrogative'])
function clauses(reading,items,cut){
  const [rows]=sentences(reading.syntax,reading.sourceOrder)
  const source=reading.sourceOrder
  const ids=new Map(rows.map(w=>[w.id,w.id]))
  function root(id){
    assert(ids.has(id))
    while(id!==ids.get(id))id=ids.get(id)
    return id
  }
  for(const w of rows)for(const [,type,v] of w.slots)if(type==='ref')ids.set(root(v),root(w.id))
  const main=new Set(rows.filter(w=>w.type==='syntax.clause'&&finite.has(get(w,'form'))).map(w=>w.id))
  const matched=items.every(x=>x.matches.length===1)
  const first=matched?Math.min(...items.map(x=>x.matches[0].start)):null
  const marks={}
  let markerStatus=cut===0?'absent':'unlocated',bothFinite=false
  const before=new Set()
  for(let split=1;split<source.length;split++){
    for(const id of source[split-1].wires)before.add(id)
    if(split!==cut&&(!matched||split>first))continue
    const prior=[...before].some(v=>main.has(v))
    const groups=new Set([...before].map(root))
    const after=source.slice(split).flatMap(t=>t.wires)
    const shared=after.some(w=>before.has(w))
    const linked=after.some(w=>groups.has(root(w)))
    const marked=!!source[split].boundary&&!source[split].symbol&&!source[split-1].symbol
    const reason=!prior?(marked&&!linked?'fragment':'none'):
      !marked?(!linked?'unmarked':'none'):shared?'shared':linked?'linked':'detached'
    if(matched&&split<=first)marks[reason]=split
    if(split===cut){
      markerStatus=reason
      bothFinite=prior&&after.some(w=>main.has(w))
    }
  }
  // Match order106's precedence for conservative preceding-clause counts.
  const prior=matched?(['detached','unmarked','linked','shared','fragment'].find(k=>marks[k])??'none'):'unknown'
  return {prior,split:prior==='none'?0:marks[prior]??null,markerStatus,bothFinite}
}

export function locate(p,reading,bare){
  const {body,aside}=p.message
  const expected=roles(p)
  const authored=expected.map(({role,surface})=>({role,matches:body?rawPositions(normalized(body),surface):[]}))
  const writerOrder=orientation(authored)
  const writerCell=body?writerOrder+(aside?'1':'0'):'??'
  const overlap=!!aside&&expected.some(x=>rawPositions(normalized(aside),x.surface).length)
  const meta={authored,writerCell,overlap,delivered:!overlap&&p.orderCell===writerCell}
  if(!reading?.syntax)return {...meta,structuralCell:'??',confirmedCell:'??'}
  const {items}=alignment(reading.sourceOrder,expected)
  const actual=orientation(items)
  const cut=marker(reading.sourceOrder,bare,aside)
  const evidence=clauses(reading,items,cut)
  const structuralCell=actual+(evidence.prior==='none'?'0':evidence.prior==='detached'?'1':'?')
  const confirmed=actual!=='?'&&writerCell===structuralCell&&!overlap&&
    (!aside||evidence.markerStatus==='detached'&&evidence.bothFinite&&cut<=Math.min(...items.map(r=>r.matches[0].start)))
  return {...meta,cut,items,...evidence,structuralCell,confirmedCell:confirmed?structuralCell:'??'}
}

function matches(source,query,regions){
  const hits=[]
  if(!query?.startsWith('literal.'))return hits
  for(let i=0;i<source.length;i++){
    let phrase=''
    for(let j=i;j<source.length;j++){
      if(j>i&&(source[j].boundary||source[j].symbol||source[i].symbol))break
      phrase+=(j>i?' ':'')+source[j].value
      const pointer='literal.'+handle(phrase)
      if(!query.startsWith(pointer))break
      if(query===pointer){
        const parts=source.slice(i,j+1)
        if(!regions.length||regions.some(group=>parts.every(p=>group.some(t=>
          t.value===p.value&&p.wires.some(w=>t.wires.includes(w))))))hits.push({start:i,end:j})
      }
    }
  }
  return hits
}

function location(span,markers){
  if(markers.cut!==null&&span.end<markers.cut)return 'aside'
  if(markers.cut===null)return 'unknownBoundary'
  if(span.start<markers.cut)return 'mixed'
  const touches=markers.items.filter(m=>m.matches.some(p=>!(span.end<p.start||span.start>p.end)))
  if(touches.length>1)return 'mixed'
  if(!touches.length)return 'other'
  const role=touches[0]
  const inside=role.matches.some(p=>p.start<=span.start&&span.end<=p.end)
  return inside?role.role:role.role+'Overlap'
}

export function lookups(reading,r,markers){
  const found=[]
  for(const [i,step] of (r.steps??[]).entries()){
    const rows=step.calls??[]
    for(const [j,c] of rows.entries()){
      if(c.type!=='tool.draw-find')continue
      const receipt=step.receipts?.find(t=>t.position===j+1&&t.type===c.type)
      const positions=matches(reading.sourceOrder,c.args.query,r.regions?.[i]??[])
      const origins=new Set(positions.map(p=>location(p,markers)))
      const origin=origins.size===1?[...origins][0]:origins.size?'ambiguous':'unmapped'
      const status=receipt?.status??'unreported'
      found.push({step:i,position:j+1,query:c.args.query,positions,origin,status,
        targets:receipt?.matches??[],corrected:!!receipt?.resolution?.overrode,
        failed:['missing','ambiguous','conflict','failed','skipped','incomplete'].includes(status)})
    }
    for(const t of step.receipts??[])if(t.type==='tool.draw-find'&&t.position>rows.length){
      found.push({step:i,position:t.position,positions:[],origin:'unmapped',status:t.status,
        targets:[],corrected:false,failed:!!t.issue})
    }
  }
  return found
}
