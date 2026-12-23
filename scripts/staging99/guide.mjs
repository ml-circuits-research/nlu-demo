// Apply the two descriptive pages after runtime packaging. Neither HTML page
// imports code. The same JS and assets therefore retain their tested URLs.
import assert from 'node:assert/strict'
import {createHash} from 'node:crypto'
import {readFile,writeFile} from 'node:fs/promises'
import {join} from 'node:path'

const replacements={
  'guide.html':[
    ['Both local models use joint100.',[
      'New visitors start with wireVSS · blend86. Saved choices and explicit model links take priority. Choose toolVSS · joint100 in <a href="./settings.html">Settings</a> to try the other local model.',
      'wireVSS uses boundary92 to split a message into parts. The same wireVSS model chooses the tools for each part. Earlier edits can remain on the board if a later part fails. Open Inspect steps to see the calls and how the tools resolved their arguments.',
      'In Settings, adjust the context size and maximum number of calls. Start a new chat to apply your choices. On wireVSS the call limit applies to each part. Long exchanges can fill the context. Use full capacity restores the largest supported settings.'
    ]],
    ['Open the <a href="./?sample=1">sample board</a>',[
      'On a blank board, the model can miss steps, choose the wrong labels or create a different number of objects than you asked for. When a node is missing, a later connection can fail too. Give each node a distinct name and check the drawing after each request.',
      'To try an edit on an existing diagram, open the <a href="./?sample=1">sample board</a> and ask “Connect Client to API.” Then try “Make Client red.” For a simple fact, ask “What is a baby whale called?” Turn on sources in Settings to see supporting records.'
    ]]
  ],
  'specifications.html':[
    ['The workspace supports diagrams, profiles and public knowledge.',[
      'The workspace supports diagrams, profiles and public knowledge. Available tools depend on the selected model. The executor rejects disabled operations. Small talk is disabled.'
    ]],
    ['toolVSS combines the visible wires into one state.',[
      'toolVSS combines the visible wires into one state. wireVSS uses five Transformer layers to read a sequence of wires. Both select operations and references to live objects or values. Each decision can use the actual result of an earlier operation. The editor validates the references and the rendered SVG. Inspect steps shows the proposal and the execution.'
    ]],
    ['Settings shows both joint100 models',[
      'Settings lists wireVSS · blend86 and toolVSS · joint100. Each model uses a single tool menu for diagrams, profile observations, follow-up questions and knowledge. Compare models uses the same weights as the chat.',
      'For wireVSS, soplang-nlu provides syntax and word order. A learned model called boundary92 groups that reading into parts. wireVSS chooses the calls, their arguments and when to stop for each part. The input includes the current world, earlier requests and replies, and the current part. A successful part can update the state used by the next one.',
      'The selected drawing tool can use evidence from the reading and the board to refine a name, property, arrow, size or lookup argument. Inspect steps shows the original hints and the tool’s decision. An incorrect split can still lead to missing or extra actions.'
    ]],
    ['Both a typed drawing request and a board gesture',[
      'Typed requests and board gestures pass through the selected strategy. The client can reject a gesture prediction that does not match the intended change. A rejected transaction leaves its starting state intact. If wireVSS completes only part of a request, inspect the resulting board before continuing.',
      'Creating a diagram on a blank canvas remains unreliable. The model can miss nodes and arrows or misread quantities. A request for several objects does not guarantee the exact count, even when every proposed operation passes validation.'
    ]]
  ]
}
const sha=data=>createHash('sha256').update(data).digest('hex')
const digest=values=>sha(JSON.stringify(values))

export async function guideRevision(stage,base){
  const docs=join(stage,'docs')
  const report=structuredClone(base)
  const pages={}
  for(const [name,changes] of Object.entries(replacements)){
    const path=join(docs,name)
    const content=await readFile(path,'utf8')
    assert.equal(sha(content),base.files[name],name)
    const lines=content.split('\n')
    for(const [start,paragraphs] of changes){
      const matches=lines.filter(line=>line.startsWith('<p>'+start))
      assert.equal(matches.length,1,start)
      const original=matches[0]
      assert(original.endsWith('</p>'))
      lines[lines.indexOf(original)]=paragraphs.map(text=>'<p>'+text+'</p>').join('\n')
    }
    pages[name]=lines.join('\n')
    assert(!/<script\b/i.test(pages[name]))
    report.files[name]=sha(pages[name])
  }
  report.guide={generator:sha(await readFile(new URL(import.meta.url))),runtime:base.digest,
    previous:Object.fromEntries(Object.keys(pages).map(name=>[name,base.files[name]]))}
  assert.deepEqual(Object.keys(report.files).filter(k=>report.files[k]!==base.files[k]),Object.keys(pages))
  report.changed=Object.keys(report.before).filter(name=>report.before[name]!==report.files[name])
  report.digest=digest(report.files)
  return {pages,report}
}

export async function writeGuide(stage,base){
  const {pages,report}=await guideRevision(stage,base)
  for(const [file,html] of Object.entries(pages))await writeFile(join(stage,'docs',file),html)
  await writeFile(join(stage,'stage.json'),JSON.stringify(report,null,2)+'\n')
}
