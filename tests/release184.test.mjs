// Regression test for WebMeet 6.5.184 UI & release staging:
// - index.html, settings.html, guide.html, specifications.html show "AI Agents without LLMs" and zero "WebMeet Support"
// - model-comparison/manifest.json orders items starting with textVSA, wireVSS, toolVSS (and toolLLM if present)
// - model-comparison/app.mjs sorts by recommended rank and compare.css uses the 5-column mobile grid
import {test} from 'node:test'
import assert from 'node:assert/strict'
import {readFile} from 'node:fs/promises'
import {resolve} from 'node:path'

const stageDocs=resolve(process.env.STAGE_DOCS??resolve(import.meta.dirname,'../docs'))

test('release-184 branding uses AI Agents without LLMs with no leftover WebMeet Support',async()=>{
  for(const page of ['index.html','settings.html','guide.html','specifications.html']){
    const html=await readFile(resolve(stageDocs,page),'utf8')
    assert.ok(html.includes('AI Agents without LLMs'),page+' must contain "AI Agents without LLMs"')
    assert.ok(!html.includes('WebMeet Support'),page+' must not contain "WebMeet Support"')
  }
  const guide=await readFile(resolve(stageDocs,'guide.html'),'utf8')
  assert.ok(guide.includes('<title>Trying AI Agents without LLMs</title>'),'guide.html title must be cleaned')
})

test('release-184 model comparison orders recommended models and defines 5-column mobile grid',async()=>{
  const manifest=JSON.parse(await readFile(resolve(stageDocs,'model-comparison/manifest.json'),'utf8'))
  const modes=manifest.items.map(item=>item.mode)
  const expected=['textVSA','wireVSS','toolVSS',...(modes.includes('toolLLM')?['toolLLM']:[])]
  assert.deepEqual(modes.slice(0,expected.length),expected,'manifest.json items must start with '+expected.join(', '))

  const app=await readFile(resolve(stageDocs,'model-comparison/app.mjs'),'utf8')
  assert.ok(app.includes("const rank=['textVSA','wireVSS','toolVSS','toolLLM','wireVSA']"),'app.mjs must declare recommended rank')
  assert.ok(app.includes('rank.indexOf(a.mode)-rank.indexOf(b.mode)'),'app.mjs must sort local models by recommended rank')
  assert.ok(!app.includes('innerHTML'),'app.mjs must use DOM nodes, not innerHTML')

  const css=await readFile(resolve(stageDocs,'model-comparison/compare.css'),'utf8')
  assert.ok(css.includes('grid-template-columns:repeat(5,minmax(0,1fr))'),'compare.css must define 5-column mobile grid')
  assert.ok(css.includes('#models label .detail{display:none}'),'compare.css must hide .detail on mobile')
  assert.ok(css.includes('padding-inline:6px'),'compare.css must set 6px mobile side padding')

  const chatCss=await readFile(resolve(stageDocs,'chat.css'),'utf8')
  assert.ok(chatCss.includes('.brand{white-space:nowrap}'),'chat.css must keep .brand on a single line')
})

test('stage.mjs prepares reasoning.zip, commonsense.json.gz and resolveTalkMenu wiring alongside smallTalk',async()=>{
  const stageSrc=await readFile(resolve(import.meta.dirname,'../scripts/starts162/stage.mjs'),'utf8')
  assert.ok(stageSrc.includes("models/textVSA/weights/reasoning.zip"),'stage.mjs must load reasoning.zip when committed')
  assert.ok(stageSrc.includes("models/textVSA/weights/commonsense.json.gz"),'stage.mjs must load commonsense.json.gz when committed')
  assert.ok(stageSrc.includes('TRIAL_REASONING')&&stageSrc.includes('TRIAL_COMMONSENSE'),'stage.mjs must support trial overrides')
  assert.ok(stageSrc.includes('openReasoning')&&stageSrc.includes('resolveTalkMenu'),'stage.mjs must import/use openReasoning and resolveTalkMenu')
  assert.ok(stageSrc.includes('hideReasonState'),'stage.mjs must pass hideReasonState to smallTalk when reasoning is active')
  assert.ok(stageSrc.includes('loadCommonsense')&&stageSrc.includes('setDefaultCommonsense'),'stage.mjs must verify and inject commonsense.json.gz via load()')
  assert.ok(stageSrc.includes('runtime.dialog=[...(rsMod?[rsMod]:[]),...(stMod?[stMod]:[])'),'stage.mjs must order runtime.dialog = [reasoning, smallTalk, ...]')
  assert.ok(stageSrc.includes('smallTalk:false'),'Compare models worker must keep reasoning/smallTalk off')
  assert.ok(stageSrc.includes("manifest.reasoning=reasoningSpec")&&stageSrc.includes("manifest.commonsense=commonsenseSpec"),'stage.mjs must declare reasoning and commonsense outside web.active')
  assert.ok(!/web\.active\.(reasoning|commonsense|smallTalk)\s*=/.test(stageSrc),'reasoning/commonsense/smallTalk must not be inside web.active')
  assert.ok(stageSrc.includes("wireVMTools/misc/reasoning/commonsense.mjs")&&stageSrc.includes("'../../../../../build/nlu/morph.mjs'"),'stage.mjs must rewrite commonsense.mjs morph import to staged build/nlu/morph.mjs')
  assert.ok(stageSrc.includes("id=\"reasoning-size\"")&&stageSrc.includes("id=\"commonsense-size\""),'settings.html template must display reasoning and commonsense sizes')
})

test('settings.html model cards state delegation for textVSA and standalone baseline for comparison engines',async()=>{
  const html=await readFile(resolve(stageDocs,'settings.html'),'utf8')
  const card=heading=>{
    const start=html.indexOf(heading)
    assert.ok(start>=0,'settings.html must contain '+heading)
    const end=html.indexOf('</article>',start)
    assert.ok(end>start,'settings.html card must close for '+heading)
    return html.slice(start,end)
  }
  const standalone='Standalone comparison baseline: does not use the reasoning model, smallTalk or commonsense.'
  assert.ok(card('id="textVSA-name"').includes('In Chat it delegates non-drawing turns to reasoning and smallTalk (with commonsense).'),'textVSA card must state reasoning, smallTalk and commonsense delegation')
  assert.ok(card('id="wireVSS-name"').includes(standalone),'wireVSS card must state standalone comparison baseline')
  assert.ok(card('id="toolVSS-name"').includes(standalone),'toolVSS card must state standalone comparison baseline')
  assert.ok(card('<h4>toolLLM</h4>').includes(standalone),'toolLLM card must state standalone comparison baseline')
})
