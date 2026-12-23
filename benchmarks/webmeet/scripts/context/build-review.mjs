import {releasedLinks,writeLinks} from './learned-links.mjs'
import {checkReview} from './review-route.mjs'
// Generate a separate static tree. Never rewrite files in the public demo.
import {readFile,writeFile,mkdir,cp,copyFile} from 'node:fs/promises'
import {resolve,join,dirname} from 'node:path'
import {fileURLToPath} from 'node:url'
import {createHash} from 'node:crypto'
import {editorExecution,editorParameters} from '../../../../../wireVM-webmeet/models/common/editor-execution.mjs'
import {orderedBuild} from './ordered-build.mjs'
import release from '../../../../docs/build/manifest.mjs'
import assert from 'node:assert/strict'
import {unpack} from '../../../../../wireVM-webmeet/models/common/archive.mjs'
import {policyConfig} from '../../../../../wireVM-webmeet/models/profiling/interview/policy-config.mjs'
import {asset,manifest} from '../../../../../wireVM-webmeet/models/common/release.mjs'
const [mode,choice,name,first,cache]=process.argv.slice(2)
if(cache!==undefined)assert(mode==='wireVSS'&&cache==='exact-prefix','Expected wireVSS with exact-prefix')
const mixed=mode==='wireVSS'?['masked-copied','mixed-copied','mixed-relative','mixed-split']:['masked-sum','mixed-sum']
const agreed=['agreed','target','complete'].map(k=>k+(mode==='wireVSS'?'-copied':'-sum'))
const suffix=mode==='wireVSS'?'-copied':'-sum'
const newer=new Map([['previous'+suffix,'arguments-v1'],['uniform'+suffix,'history-v1'],['distinct'+suffix,'history-v1'],['repeated'+suffix,'paired-v1'],['pending'+suffix,'paired-v1'],
  ...['36','100'].map(n=>['refit'+n+suffix,'refit-'+n]),
  ...['solo16','wide16'].map(k=>[k+suffix,'role-fit-v1']),
  ['joint100'+suffix,'joint-100'],['binding16'+suffix,'binding-v1'],['gain100'+suffix,'gain-100'],['state100'+suffix,'state-100'],
  ['interleaved-split','latency-v1'],['control16-split','split-control'],
  ['finish16'+suffix,'finish-v1'],['refit16'+suffix,'refit-v1'],['control16'+suffix,'abstain-v1'],['abstain16'+suffix,'abstain-v1'],
  ['allscore'+suffix,'balance-v1'],['askedscore'+suffix,'balance-v1'],
  ['separate'+suffix,'interleaved-v1'],['interleaved'+suffix,'interleaved-v1'],
  ['before'+suffix,'return-v1'],['after'+suffix,'return-v1'],
  ['values'+suffix,'input-v1'],['pointer'+suffix,'input-v1'],
  ...['unused8','batch8','both8'].map(k=>[k+suffix,'boundary-v1']),
  ['constant'+suffix,'constant-v1'],['repeated8'+suffix,'combined-v1'],['pending8'+suffix,'combined-v1'],
  ['tables8'+suffix,'tables-v1'],['tables36'+suffix,'tables-36'],['tables100'+suffix,'tables-v2']])
const experiment=/^(fit31|web31|blend31)-(input[145])-(contrast|random|backward|replay)-(73[123])$/.exec(choice)
const explicit=/^references34-input4-(repeat|explicit)-(contrast)-(73[123])$/.exec(choice)
const studies=JSON.parse(await readFile(new URL('../../../../../wireVM-webmeet/tools/simulation/mass38/drawing-studies.json',import.meta.url)))
const studyKeys=Object.keys(studies)
const extension=/^mass38-([a-z0-9]+)-731$/.exec(choice)
const bulk=/^mass38-(initial|joint|query|pilot|pairs|arrows|names|lookup|authored|balanced45|mixed51|named51|relabel54|trunk59|align66|compose71|plain72|prefix73|base77|reading77|order74|segments81|intents85|opening86|blend86|endpoints91|units91|targets94|pairs96|position98)-731$/.exec(choice)
  ??(extension&&Object.hasOwn(studies,extension[1])?extension:null)
const counted=bulk?.[1]==='count104'
let quantityBuild,quantityAssets
const related=bulk?.[1]==='relation107'
let relationBuild,relationAssets
const scoreFit=choice==='profile43-lookup-731'
const pointer=choice==='profile37-pointer-731'
const balanced=/^balanced34-(repeat|scene)-(existing|expanded)-(73[123])$/.exec(choice)
const reference=explicit??/^references33-input4-(full|follow)-(contrast|random)-(73[123])$/.exec(choice)
const ordered=/^(order32|order33)-(repeat|scene|request)-(73[123])$/.exec(choice)
const transfer=/^transfer33-(order32|order33)-(73[123])$/.exec(choice)
const inputCondition=reference||bulk||scoreFit?'input4':ordered||transfer||balanced||pointer?'input1':experiment?.[2]??['input1','input4','input5'].find(k=>choice===k+suffix)
const cohort=inputCondition?'exchanges-v1':newer.get(choice)??(mixed.includes(choice)?'mixed-v1':agreed.includes(choice)?'consensus-v1':'lexical-v1')
let links
const arm=cohort==='lexical-v1'?choice:cohort==='history-v1'?choice.split('-')[0]:'frozen'
assert(['wireVSS','toolVSS'].includes(mode)&&['frozen','copy','categories','uniform','distinct'].includes(arm))
assert(/^[a-z0-9-]+$/.test(name))
if(first)assert(policyConfig.bank.some(a=>a.id===first))
const root=fileURLToPath(new URL('../../../../../',import.meta.url))
const app=join(root,'nlu-demo/docs')
const repo=join(root,'wireVM-webmeet')
const study=scoreFit?'profile43':bulk?'mass38':pointer?'profile37':balanced?'balanced34':explicit?'references34':reference?'references33':transfer?'transfer33':ordered?.[1]??experiment?.[1]??cohort
const filename=pointer?mode+'-pointer-731':reference?[mode,'input4',reference[2],reference[3]].join('-'):mode+'-'+(study==='fit31'?choice.slice(6):choice)
const suffixPath=reference?[study,reference[1],filename]:[study,filename]
const registered=pointer||reference||balanced||ordered||transfer||study==='blend31'
const candidate=registered?join(repo,'tests/lineage/simulation',...suffixPath):
  join(repo,'models',mode,'weights/candidates',...suffixPath)
const record=JSON.parse(await readFile(candidate+'.json'))
const bytes=await readFile((pointer?join(repo,'models',mode,'weights/candidates',study,filename):registered||experiment?join(repo,'runs',...suffixPath):candidate)+'.zip')
const hash=s=>createHash('sha256').update(s).digest('hex')
assert.equal(hash(bytes),record.sha256)
for(const kind of ['agreement','outcomes'])
  assert.equal(Object.hasOwn(record.params,kind),studies[bulk?.[1]]?.kind===kind)
assert.equal(record.params.arm,arm)
for(const key of ['quantityMenu','quantityOverlay'])assert.equal(Object.hasOwn(record.params,key),counted)
for(const key of ['relationMenu','relationOverlay'])assert.equal(Object.hasOwn(record.params,key),related)
assert.equal(pointer?record.params.mode:record.mode,mode)
if(inputCondition){
  assert.equal(record.params.inputCondition,inputCondition)
  assert.equal(record.params.context,suffix.slice(1))
  if(scoreFit){
    assert.equal(record.name,filename)
    assert.equal(record.params.corpus,study)
    assert.equal(record.params.seed,731)
    assert.equal(record.params.frozen,true)
    assert.equal(record.params.inputProjection,'pointer')
    assert.deepEqual(record.params.scoreSlots,[269,273])
    const parent=join(repo,'models',mode,'weights/candidates/mass38',mode+'-mass38-lookup-731.zip')
    assert.equal(record.params.source,hash(await readFile(parent)))
  }else if(bulk){
    assert.equal(record.name,filename)
    assert.equal(record.params.seed,731)
    const jointOnly=bulk[1]==='plain72'
    assert.equal(record.params.corpus,'mass38-'+(jointOnly?'compose71':bulk[1]))
    if(bulk[1]==='prefix73'){
      assert.equal(mode,'wireVSS')
      const ref=JSON.parse(await readFile(join(repo,'models/wireVSS/weights/candidates/mass38/wireVSS-mass38-plain72-731.json')))
      assert.deepEqual(record.params,{...ref.params,corpus:'mass38-prefix73',argumentContext:'prefix',matchedControl:ref.sha256})
      assert.deepEqual(record.coverage,ref.coverage)
      const manifest=(await unpack(Uint8Array.from(bytes).buffer)).get('manifest.json')
      assert.deepEqual(manifest.simulation,record.params)
      assert.equal(manifest.argumentContext,'prefix')
      assert.equal(manifest.inputProjection,undefined)
      for(const key of ['previous.weight','earlier.0.weight','earlier.1.weight'])assert(manifest.tensors[key])
    }else if(jointOnly){
      assert.equal(mode,'wireVSS')
      const parent=JSON.parse(await readFile(join(repo,'models/wireVSS/weights/candidates/mass38/wireVSS-mass38-compose71-731.json')))
      assert.equal(parent.params.source,record.sha256)
      assert.deepEqual(record.params,parent.params.joint)
      const manifest=(await unpack(Uint8Array.from(bytes).buffer)).get('manifest.json')
      assert.deepEqual(manifest.simulation,record.params)
      assert.equal(manifest.inputProjection,undefined)
      assert(!manifest.tensors['current.weight']&&!manifest.tensors['gain.weight'])
    }else if(['trunk59','align66','compose71','base77','reading77','order74','segments81','intents85','opening86','blend86',...studyKeys].includes(bulk[1])){
      const p=record.params
      const schedule=await readFile(join(repo,'tests/lineage/simulation',bulk[1],'schedule.json'))
      const parent=JSON.parse(schedule).parents[mode]
      assert.equal(p.relabel,hash(schedule))
      assert.equal(p.parent,parent)
      assert.equal(p.joint.source,parent)
      assert.equal(p.joint.relabel,p.relabel)
      assert.equal(p.joint.passes,3)
      assert.equal(p.joint.corpus,p.corpus)
      assert.equal(p.joint.inputCondition,inputCondition)
      assert.equal(p.joint.nominalSpans,true)
      assert.equal(p.nominalSpans,true)
      assert.equal(p.acknowledgement,true)
      assert.equal(p.profileTraining,'profile43')
      assert.equal(p.frozen,true)
      assert.equal(p.inputProjection,'pointer')
      assert.deepEqual(p.scoreSlots,[269,273])
      const info=(await unpack(Uint8Array.from(bytes).buffer)).get('manifest.json')
      assert.equal(info.mode,mode)
      assert.deepEqual(info.simulation,p)
      for(const tensor of ['current.weight','gain.weight'])assert(info.tensors[tensor])
      if(['base77','reading77','order74','segments81','intents85','opening86','blend86',...studyKeys].includes(bulk[1])){
        assert.equal(mode,'wireVSS')
        assert.equal(info.argumentContext,'prefix')
        assert.equal(p.sourceOrder,bulk[1]!=='base77')
        assert.equal(!!p.segmentValues,['segments81','intents85'].includes(bulk[1]))
        assert.equal(!!info.intentTable,bulk[1]==='intents85')
        assert.equal(!!p.composeKnowledge,['blend86',...studyKeys].includes(bulk[1]))
        assert.equal(!!p.endpointHints,bulk[1]==='endpoints91')
        assert.equal(!!p.targetHints,bulk[1]==='targets94')
        if(p.endpointHints||p.targetHints){
          const role=p.endpointHints?'endpoint':'target'
          const key=role+'Menu'
          const menu=await readFile(join(repo,'tests/lineage/simulation',bulk[1],'menu.json'))
          assert.equal(hash(menu),p[key])
          assert.equal(p.joint[key],p[key])
          assert.equal(p.menu,JSON.parse(menu).menu.dataset)
          assert(p.joint[role+'Hints'])
        }
        const study=studies[bulk[1]]
        if(study){
          links=await releasedLinks(repo,study,JSON.parse(schedule),info)
          const log=join(repo,'tests/lineage/simulation')
          assert.equal(JSON.parse(schedule).control,hash(await readFile(join(log,study.control,'schedule.json'))))
          if(['contrast','position','history'].includes(study.kind))
            assert.equal(JSON.parse(schedule)[study.kind].selection,hash(await readFile(join(log,bulk[1],'packs.json'))))
          if(related){
            relationBuild=await import('./relation107/build.mjs')
            relationAssets=await relationBuild.registerRelation({info,schedule:JSON.parse(schedule),study})
          }
          if(counted){
            quantityBuild=await import('./quantity104/build.mjs')
            quantityAssets=await quantityBuild.registerCount({info,schedule:JSON.parse(schedule),study})
          }
        }
        if(bulk[1]==='units91')assert.equal(p.unitCases,JSON.parse(schedule).units.manifest)
        if(p.composeKnowledge){
          assert(p.inheritedPrefix&&p.joint.inheritedPrefix&&p.joint.composeKnowledge)
          const prior=JSON.parse(schedule).parent
          assert(bulk[1]==='blend86'?prior==='order74':['order74','blend86'].includes(prior))
          // A parent archive may be kept outside the repository. Its record, with the hash, stays in git.
          assert.equal(parent,JSON.parse(await readFile(join(repo,'models/wireVSS/weights/candidates/mass38/wireVSS-mass38-'+prior+'-731.json'))).sha256)
        }
        if(info.intentTable){
          const folder=join(repo,'tests/lineage/simulation',bulk[1])
          const table=await readFile(join(folder,'menu.json'))
          assert.equal(hash(table),p.intentTable)
          assert.equal(hash(await readFile(join(folder,'forms.bin.gz'))),p.intentLabels)
          assert.deepEqual(info.intentTable,JSON.parse(table))
          assert.equal(info.tensors['intent.goal.weight'].shape[0],info.intentTable.intents.length)
        }
        assert.equal(p.partialResults,true)
        assert.equal(p.discussionFocus,true)
        assert.deepEqual(p.reader,JSON.parse(schedule).reader)
        for(const key of ['previous.weight','earlier.0.weight','earlier.1.weight'])assert(info.tensors[key])
      }
    }else assert.equal(record.params.passes,['initial','pilot'].includes(bulk[1])?1:3)
  }else if(pointer){
    assert.equal(record.name,filename)
    assert.equal(record.params.seed,731)
    assert.equal(record.params.corpus,study)
    assert.equal(record.params.fit,'pointer')
  }else if(reference){
    assert.equal(record.params.study,study)
    assert.equal(record.params.supervision,explicit?'full':reference[1])
    if(explicit)assert.equal(record.params.allocation,explicit[1])
    assert.equal(record.params.projection,reference[2])
    assert.equal(record.params.seed,Number(reference[3]))
    assert.equal(record.params.corpus,'fit31')
  }else if(balanced){
    assert.equal(record.name,filename)
    assert.equal(record.params.study,study)
    assert.equal(record.params.corpus,balanced[1])
    assert.equal(record.params.pointer,balanced[2])
    assert.equal(record.params.seed,Number(balanced[3]))
    assert.equal(record.params.projection,'linked')
  }else if(ordered){
    assert.equal(record.name,filename)
    assert.equal(record.params.corpus,ordered[2])
    assert.equal(record.params.seed,Number(ordered[3]))
  }else if(transfer){
    assert.equal(record.name,filename)
    assert.equal(record.params.seed,Number(transfer[2]))
    assert.equal(record.params.projection,'linked')
  }else if(experiment){
    assert.equal(record.params.seed,Number(experiment[4]))
    assert.equal(study==='fit31'?record.params.projection:record.params.corpus,experiment[3])
    if(study==='blend31')assert.equal(record.params.projection,'contrast')
  }else assert.equal(record.params.corpus,'interleaved')
  assert(!cache,'These exchange fits were evaluated without a prefix cache')
}else if(cohort!=='lexical-v1')assert.equal(record.params.corpus+'-'+record.params.context,choice)
assert.equal(!!quantityAssets,counted,'Unregistered quantity contract')
assert.equal(!!relationAssets,related,'Unregistered relation contract')
const out=resolve(process.env.WEBMEET_REVIEW_DIR||resolve(repo,'runs','review'),name)
await mkdir(dirname(out),{recursive:true})
await mkdir(out)
const target=join(out,'docs'),studio=join(target,'model-comparison')
await mkdir(join(studio,'build'),{recursive:true})
// The public host selects a versioned wireVSS subtree. A review build
// has exactly one local candidate. Require the same generic host bytes
// as the original pre-release control and never load the public policy.
const controlSession='9d3ac5a2c75a8b8fc26dc27cfaa1d30dc6fbd5b75d597fb722033734405957b3'
const host=await readFile(join(app,'session.mjs'),'utf8')
const sessionSource=host
  .replace(/^import manifest from '\.\/build\/manifest\.mjs\?v=[a-f0-9]{16}'/,"import manifest from './build/manifest.mjs?v=f8f599c001cc1238'")
  .replace(/  if\(mode==='wireVSS'\)\{\n    const candidate=await import\('\.\/model-comparison\/wire-[a-f0-9]+\/session\.mjs\?v=[a-f0-9]+'\)\n    return candidate\.createSession\(reader,spelling,stage,mode,api,limits\)\n  \}\n/,'')
assert.equal(hash(sessionSource),controlSession,'Unknown generic session. Review the host before loading a candidate.')
await writeFile(join(target,'session.mjs'),sessionSource,{flag:'wx'})
for(const f of ['build/nlu','build/spell',
                 'model-comparison/studio.mjs','model-comparison/committed-replies.mjs','model-comparison/reset-consent.mjs'])
  await cp(join(app,f),join(target,f),{recursive:true})
for(const f of ['wireVMTools','models']){
  await cp(join(repo,f),join(studio,f),{recursive:true,filter:p=>
    !/\/(?:assets|training|weights|archive|__pycache__)$/.test(p)&&(!/\.[^/]+$/.test(p)||p.endsWith('.mjs'))})
}
if(links)await writeLinks(studio,links)
// Opt-in tool comparison. Both builds use the same policy, schema and reader.
// The reserved terms belong only to the isolated review directory.
const vocabulary=process.env.WEBMEET_REVIEW_BOOK??'base'
assert(['base','extended'].includes(vocabulary))
const bookPath=join(studio,'wireVMTools/diagram/lookup-book.mjs')
const book=structuredClone((await import('../../../../../wireVM-webmeet/wireVMTools/diagram/lookup-book.mjs')).default)
if(vocabulary==='extended'){
  const dataset=resolve(process.env.SOP_LLM_DATASET??join(root,'sop-llm-dataset'))
  const more=JSON.parse(await readFile(join(dataset,'worlds/diagram/editor/lookup-extension.json')))
  assert.equal(hash(JSON.stringify(more)),'215110162149e2b4fcb5580108d2b483bbb455139dd6ce549b75a3628b4457d0')
  for(const [field,entries] of Object.entries(more))if(entries&&typeof entries==='object'){
    for(const key of Object.keys(entries))assert(!Object.hasOwn(book[field],key))
    Object.assign(book[field],entries)
  }
  await writeFile(bookPath,'export default '+JSON.stringify(book,null,2)+'\n')
}
const item={...manifest.active[mode]}
const roles=Object.values(manifest.active).find(x=>x.roleOptions)
if(arm==='categories'){
  item.roleOptions=roles.roleOptions
  item.dataset=roles.dataset
}else{
  delete item.roleOptions
  item.dataset=roles.roleOptions.sourceMenu
}
// Identify the isolated model by its own catalog key even after a Pages upgrade.
const active={[mode]:{...item,sha256:record.sha256}}
// An explicit empty string is the diagnostic run without parameter correction.
const current=mode==='wireVSS'&&bulk&&record.params.nominalSpans
const override=process.env.WEBMEET_REVIEW_PARAMETERS
const providers=override===undefined?(current?editorParameters:[]):override.split(',').filter(Boolean)
assert(providers.every(k=>['size','property','name','lookup','arrow'].includes(k)))
if(providers.length)assert(mode==='wireVSS'&&bulk&&record.params.nominalSpans)
const reader=record.params.reader??(providers.length?JSON.parse(await readFile(join(root,'soplang-nlu/tests/fixtures/webmeet/source-order.json'))):null)
const orderedFiles=record.params.sourceOrder||providers.length?
  await orderedBuild({root,target,hash,release,params:{reader}}):null
const built=orderedFiles?.manifest??release
await writeFile(join(target,'build/manifest.mjs'),'export default '+JSON.stringify({...built,active})+'\n',{flag:'wx'})
const files={}
async function put(k,v){
  const path=join(studio,'build',k)
  await mkdir(dirname(path),{recursive:true})
  await writeFile(path,v,{flag:'wx'})
  files[k]=hash(v)
}
for(const k of Object.keys(manifest.files)){
  if(k.endsWith('.zip')&&k!=='runtime.zip')continue
  await put(k,new Uint8Array(await asset(k)))
}
const settings=cohort==='history-v1'
  ?(await import('../../../../../wireVM-webmeet/tools/simulation/history.mjs')).historySettings:policyConfig
await put('policy.json',JSON.stringify(settings))
await put('candidate.zip',bytes)
files[item.name+'.zip']=manifest.files[item.name+'.zip']
const spec={mode,arm,item,menu:record.params.menu,fixture:first??null,files,...(cache?{reusePrefix:true}:{})}
if(process.env.WEBMEET_REVIEW_CIRCUITS){
  assert(['1','linked','boundary92'].includes(process.env.WEBMEET_REVIEW_CIRCUITS))
  assert(current&&record.params.sourceOrder&&inputCondition==='input4'&&orderedFiles)
  spec.circuits=process.env.WEBMEET_REVIEW_CIRCUITS==='1'?'components':process.env.WEBMEET_REVIEW_CIRCUITS
  if(spec.circuits==='boundary92'){
    const {sources}=await import('../../../../../wireVM-webmeet/tools/simulation/boundary92/project.mjs')
    const module='tools/simulation/boundary92/'
    for(const name of ['scorer.mjs','features.mjs']){
      const source=await readFile(join(repo,module,name))
      assert.equal(hash(source),sources[module+name])
      await mkdir(join(studio,module),{recursive:true})
      await writeFile(join(studio,module,name),source,{flag:'wx'})
    }
    const weights='tests/lineage/simulation/boundary92/weights.json'
    await put('boundary92.json',await readFile(join(repo,weights)))
    assert.equal(files['boundary92.json'],sources[weights])
    spec.partition={name:spec.circuits,sources}
  }
}
if(inputCondition){
  for(const key of ['nominalSpans','sourceOrder','segmentValues','discussionFocus','partialResults','composeKnowledge','endpointHints','targetHints']){
    if(record.params[key])spec[key]=true
  }
  if(current){
    Object.assign(spec,editorExecution(providers))
    if(!providers.length)delete spec.parameterRules
  }
  if(orderedFiles)spec.coordinates={reader:built.files['nlu/soplang-nlu.mjs'].sha256,session:orderedFiles.session,studio:orderedFiles.studio}
  if(record.params.scoreSlots)spec.scoreSlots=record.params.scoreSlots
  if(record.params.acknowledgement)spec.acknowledgement=true
  spec.inputCondition=inputCondition
  spec.reusePrefix=false
  spec.rvss=release.files['nlu/rvss.zip'].sha256
  assert.equal(spec.rvss,'23342f01014c631b3e9fc6275711ea44344f70e47f6b5e6bf7aa76facdc66f1c')
}
if(counted)await quantityBuild.putCount(studio,spec,quantityAssets,put)
if(related)await relationBuild.putRelation(studio,spec,relationAssets,put)
await writeFile(join(studio,'review.mjs'),'export default '+JSON.stringify(spec)+'\n')
await writeFile(join(studio,'webmeet.mjs'),'export default {}\n')
await copyFile(new URL('./review-loader.mjs',import.meta.url),join(studio,'loader.mjs'))
const session=await readFile(join(target,'session.mjs'))
assert.equal(hash(session),orderedFiles?.session??controlSession)
const route=await checkReview(target,mode,record.sha256)
if(counted)await quantityBuild.verifyCount(studio,spec,quantityAssets)
if(related)await relationBuild.verifyRelation(studio,spec,relationAssets)
console.log(JSON.stringify({target,mode,arm,route,cache,circuits:spec.circuits,boundary:spec.partition?.name,vocabulary,book:hash(JSON.stringify(book)),bookFile:hash(await readFile(bookPath)),first:spec.fixture,weights:record.sha256,session:hash(session),menu:spec.menu}))
