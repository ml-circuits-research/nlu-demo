// Build new diagnostic copies of every already-visible development row.
// The original cases and their assigned effects remain immutable.
import assert from 'node:assert/strict'
import {readFileSync,writeFileSync} from 'node:fs'
import {createHash} from 'node:crypto'

const root=new URL('../../../cases/context/',import.meta.url)
const hash=b=>createHash('sha256').update(b).digest('hex')
const write=(name,s)=>writeFileSync(new URL('stability97/'+name,root),s,{flag:'wx'})
const report={source:hash(readFileSync(import.meta.filename)),suites:{}}
const word=c=>/[\p{Letter}\p{Number}_]/u.test(c??'')
function alter(q,labels){
  const candidates=Object.keys(labels).sort((a,b)=>b.length-a.length)
  const uses=Object.fromEntries(candidates.map(k=>[k,0]))
  const text=q.parts.join('')
  let renamed=''
  for(let i=0;i<text.length;){
    const name=candidates.find(k=>!word(text[i-1])&&text.startsWith(k,i)&&!word(text[i+k.length]))
    if(name){
      renamed+=labels[name]
      uses[name]++
      i+=name.length
    }else renamed+=text[i++]
  }
  const sub=k=>Object.hasOwn(labels,k)?labels[k]:k
  const effects=q.effects.map(([op,name,v])=>[op,sub(name),...v===undefined?[]:[op==='arrow'||op==='rename'?sub(v):v]])
  return {id:q.id,board:q.board.map(sub),text:renamed,effects,relation:q.relation,aliases:labels,uses,
    edited:renamed!==text}
}
for(const suite of ['independent','dependent','controls']){
  const b=readFileSync(new URL('decomposition90/'+suite+'.jsonl',root))
  const rows=b.toString().trimEnd().split('\n').map(JSON.parse)
  assert.equal(rows.length,100)
  const out=rows.map(q=>{
    const names=new Set(q.board)
    for(const [op,a,b] of q.effects){
      if(op==='node')names.add(a)
      if(op==='rename')names.add(b)
    }
    const replacement={}
    for(const name of names){
      const code=hash(q.id+'\0'+name)
      const syllable=k=>'bdgkmlnprstvwz'[Number.parseInt(code.slice(k,k+2),16)%14]+
        'aeiou'[Number.parseInt(code.slice(k+2,k+4),16)%5]
      const s=syllable(0)+syllable(4)+syllable(8)
      const alias=s[0].toUpperCase()+s.slice(1)
      assert(!names.has(alias)&&!Object.values(replacement).includes(alias)&&!q.parts.join('').includes(alias))
      replacement[name]=alias
    }
    const copy=alter(q,replacement)
    return copy
  })
  const data=out.map(item=>JSON.stringify(item)+'\n').join('')
  report.suites[suite]={original:hash(b),aliases:hash(data),n:out.length,textChanged:out.filter(q=>q.edited).length,
    substitutions:out.flatMap(q=>Object.values(q.uses)).reduce((a,b)=>a+b,0)}
  write(suite+'.jsonl',data)
}
write('design.json',JSON.stringify(report,null,2)+'\n')
console.log(report.suites)
