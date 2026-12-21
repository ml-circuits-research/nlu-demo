// Standalone offline judge. Never load browser state, real chat logs or training data.
import {readFile,writeFile,mkdir} from 'node:fs/promises'
import {spawnSync} from 'node:child_process'
import {join,basename} from 'node:path'
import {createHash} from 'node:crypto'
import assert from 'node:assert/strict'
const build=process.argv[2],file=process.env.JUDGE_GGUF,cli=process.env.LLAMA_CLI??'llama-cli'
assert.match(build,/^[a-f0-9]{16}$/)
assert.ok(file,'Set JUDGE_GGUF to the first model shard')
const read=key=>readFile(join(import.meta.dirname,key),'utf8')
const lines=async key=>(await read(key)).trim().split('\n').map(JSON.parse)
const prompt=await read('judge.txt'),root='results/'+build
const sha=s=>createHash('sha256').update(s).digest('hex')
const examples=[]
const suites=['discovery','mixed','challenge']
if(build!=='56532ffc285a545f')suites.push('unseen')
if(!['56532ffc285a545f','8bc3ac69643d330c'].includes(build))suites.splice(0,suites.length,'unseen','reserve','mixed')
for(const suite of suites){
  const source='cases/'+suite+'.jsonl',cases=await lines(source)
  const responses={}
  for(const mode of ['toolVSS','wireVSS']){
    const [meta,...rows]=await lines(root+'/'+mode+'/'+suite+'.jsonl')
    assert.equal(meta.sha256,sha(await read(source)))
    assert.equal(meta.build,build)
    assert.equal(meta.mode,mode)
    assert.deepEqual(rows.map(x=>x.id),cases.map(x=>x.id))
    responses[mode]=rows
  }
  for(const [i,c] of cases.entries()){
    const turns=c.turns.map(({say},j)=>({user:say,...Object.fromEntries(Object.entries(responses).map(([mode,rows])=>[mode,rows[i].turns[j].text]))}))
    examples.push({suite,id:c.id,turns})
  }
}
const folder=join(import.meta.dirname,root,'judge')
await mkdir(folder,{recursive:true})
const flags=['--no-display-prompt','--no-show-timings','--log-disable','--simple-io','--single-turn','--reasoning','off','-c','8192','-ngl','99','--temp','0','--seed','47','-n','1800']
const meta={model:basename(file),flags,promptSHA:sha(prompt),inputSHA:sha(JSON.stringify(examples))}
const axes=['natural','listens','grounded','inviting']
async function grade(start,batch,round){
  const key=batch.map((c,i)=>(start+i+round)%2?['wireVSS','toolVSS']:['toolVSS','wireVSS'])
  const input=batch.map((c,i)=>({id:i+1,turns:c.turns.map((t,j)=>({turn:j+1,user:t.user,A:t[key[i][0]],B:t[key[i][1]]}))}))
  const request=prompt+'\n'+JSON.stringify(input)
  const out=join(folder,'order-'+round+'-'+String(start).padStart(2,'0')+'.json')
  try{if(JSON.parse(await readFile(out,'utf8')).requestSHA===sha(request))return}catch{}
  const child=spawnSync(cli,['-m',file,...flags,'-p',request],{encoding:'utf8',timeout:240000,maxBuffer:1e7})
  if(child.status!==0)throw Error(child.error?.message??child.stderr)
  const response=child.stdout.trim().replace(/Exiting\.\.\.\s*$/,'').trim()
  try{
    const last=[...response.matchAll(/\[\s*\{\s*"id"\s*:\s*1\s*,\s*"A"\s*:/g)].at(-1)
    assert.ok(last,'Incomplete judge output')
    const verdict=JSON.parse(response.slice(last.index,response.lastIndexOf(']')+1))
    assert.equal(verdict.length,batch.length)
    const scores=verdict.map((r,i)=>{
      assert.equal(r.id,i+1)
      for(const side of ['A','B']){
        assert.ok(r[side]?.reason?.length>=4)
        for(const k of axes)assert.ok(Number.isInteger(r[side][k])&&r[side][k]>=1&&r[side][k]<=5)
      }
      return {suite:batch[i].suite,id:batch[i].id,A:key[i][0],B:key[i][1],verdict:r}
    })
    await writeFile(out,JSON.stringify({...meta,round,requestSHA:sha(request),scores},null,2)+'\n')
    console.log(round,start,scores.length)
  }catch(e){
    if(batch.length===1)throw Error(e.message+'\n'+response.slice(-750))
    const mid=Math.floor(batch.length/2)
    await grade(start,batch.slice(0,mid),round)
    await grade(start+mid,batch.slice(mid),round)
  }
}
for(const round of process.argv[3]?[Number(process.argv[3])]:[0,1])for(let i=0;i<examples.length;i+=4)await grade(i,examples.slice(i,i+4),round)
