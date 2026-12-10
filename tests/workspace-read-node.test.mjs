import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {existsSync} from 'node:fs';
import {test} from 'node:test';
import {createNodePipeline,createWorkspacePipeline} from '../scripts/node-pipeline.mjs';
import {createSemanticProjector} from '../docs/semantic-projector.mjs';
import * as runtime from '../docs/build/agent/runtime.mjs';
import * as tools from '../docs/build/agent/tools.mjs';

const circuit='@q semantic-goal.query concept="question" property="workspace"';
const reading={goals:[{sop:circuit}],unread:[],syntax:[]};
const scoped='Which workspace questions are resolved?';
const workspacePlan={status:'grounded',tool:'question.list',requestText:'typed request',evidence:{projection:'semantic'}};

test('workspace projection uses confirmed, single original input and only a read provider',async()=>{
  const received=[];
  const setup={runtime,tools:{groundLegacyFactualQuery:()=>null},exact:()=>null,claims:()=>null,
    workspaceRead:(candidate,evidence)=>{
      received.push([candidate,evidence]);
      return workspacePlan;
    },definitions:[{name:'question.list',kind:'read'}]};
  const project=createSemanticProjector({...setup,interpretationMode:'strict'});
  const accepted=await project(reading,{text:scoped,originalText:scoped});
  assert.deepEqual(accepted,{status:'grounded',plans:[workspacePlan]});
  assert.deepEqual(received,[[reading,{text:scoped,mode:'strict'}]]);
  await project(reading,{text:scoped,originalText:'Unrelated text'});
  await project({...reading,goals:[...reading.goals,...reading.goals]},{text:scoped});
  await project({...reading,unread:['other scope']},{text:scoped});
  assert.equal(received.length,1);
  const denied=await createSemanticProjector({...setup,definitions:[{name:'question.list',kind:'write'}]})(
    reading,{text:scoped});
  assert.equal(denied.status,'unmatched');
  await createSemanticProjector({...setup,proofWorkspace:{}})(reading,{text:scoped});
  await createSemanticProjector({...setup,reading:{}})(reading,{text:scoped});
  assert.equal(received.length,2,'Supplied passage and proof must bypass local read recovery');
});

const optionalPack=typeof tools.createWorkspaceReadProjector==='function' && Boolean((await tools.loadToolZip(
  new Uint8Array(await readFile(new URL('../docs/build/agent/conversation-tools.zip',import.meta.url))))).workspaceReadText);

test('workspace Node reads the local policy before the next distribution build',
  {skip:!existsSync(new URL('../../goal-to-tool/skills/dialogue/workspace-read.sop',import.meta.url))},async t=>{
    const resources={readers:new Map()};
    const pipeline=createWorkspacePipeline({resources,workspace:{questions:[
      {id:'closed',text:'Who reviewed the map?',status:'resolved',answer:'The surveyor.'},
      {id:'pending',text:'Where is the new lock?',status:'open'}
    ]}});
    t.after(async()=>{
      await pipeline.close();
      await Promise.all([...resources.readers.values()].map(reader=>reader.close()));
      await resources.passageQA?.close();
    });
    let answer;
    await pipeline.handleTurn({id:1,text:'Which workspace questions are open?',reader:'auto',spellingMode:'off'},event=>{
      if(typeof event.answer==='string') answer=event.answer;
    });
    assert.match(answer,/Where is the new lock/u);
    assert.doesNotMatch(answer,/map/u);
  });

test('ordinary packaged Node chat retains workspace filters, scope and mode',
  {skip:!optionalPack && 'Packaged workspace read projector arrives on the next toolkit build'},async t=>{
  const resources={readers:new Map()};
  const workspace={
    questions:[
      {id:'which-lock',text:'Which spare lock fits?',status:'open'},
      {id:'which-poster',text:'Where was the poster put?',status:'resolved',answer:'Upstairs'}
    ],
    tasks:[
      {id:'audit-lighting',status:'suspended',
        circuit:'@g semantic-goal.task concept="inspect" agent=assistant theme="lantern"'},
      {id:'label-shelves',status:'active',
        circuit:'@g semantic-goal.task concept="inspect" agent=assistant theme="shelves"'}
    ]
  };
  t.after(async()=>{
    await Promise.all([...resources.readers.values()].map(reader=>reader.close()));
    await resources.passageQA?.close();
    await resources.factualStore?.close();
  });
  async function ask(text,options={}){
    const pipeline=createNodePipeline({resources,workspace:structuredClone(workspace),...options});
    let answer;
    const trace=[];
    try{
      await pipeline.handleTurn({id:1,text,reader:'auto',spellingMode:'off'},event=>{
        if(event.stage===3) trace.push(...[JSON.parse(event.detail)].flat());
        if(typeof event.answer==='string') answer=event.answer;
      });
    }finally{await pipeline.close();}
    return {answer,trace,record:trace.find(row=>row.skill==='workspace-read')};
  }
  const filtered=await ask('Which workspace tasks are suspended?');
  assert.equal(filtered.record.evidence.projection,'semantic');
  assert.match(filtered.record.evidence.originalSemanticGoal,/semantic-goal[.]query concept="suspend"/u);
  assert.deepEqual(filtered.record.calls.map(call=>call.handler),['task.list']);
  assert.deepEqual(filtered.record.calls[0].args.input,{status:'suspended'});
  assert.match(filtered.answer,/audit-lighting · suspended/u);
  assert.doesNotMatch(filtered.answer,/label-shelves|\{"id"/u);

  const questions=await ask('Which workspace questions are open?');
  assert.equal(questions.record.evidence.projection,'syntax-corroborated');
  assert.doesNotMatch(questions.record.evidence.originalSemanticGoal,/open/u);
  assert.deepEqual(questions.record.calls[0].args.input,{status:'open'});
  assert.match(questions.answer,/Which spare lock fits/u);
  assert.doesNotMatch(questions.answer,/poster/u);

  for(const interpretationMode of ['strict','tolerant']){
    const count=await ask('How many open questions are in our workspace?',{interpretationMode});
    assert.equal(count.answer,'1 matching record.');
    assert.equal(count.record.observation.value.total,1);
    assert.equal(count.record.evidence.projection,'semantic');
  }
  const strict=await ask('Which workspace tasks are suspended?',{interpretationMode:'strict'});
  assert.equal(strict.record.evidence.projection,'semantic');
  assert.deepEqual(strict.record.calls[0].args.input,{status:'suspended'});
  assert.equal(strict.answer,filtered.answer);
  const strictOpen=await ask('Which workspace questions are open?',{interpretationMode:'strict'});
  assert.equal(strictOpen.record,undefined);
  assert.doesNotMatch(strictOpen.answer,/spare lock|poster/u);

  const controls=[
    ['Which tasks are suspended in my email?'],
    ['Show only the open questions in this workspace and in my email.'],
    ['Which workspace tasks were suspended yesterday?'],
    ['Suspend the workspace task audit-lighting.'],
    ['Which workspace tasks are suspended?',{readingText:'The memo says the parks team suspended the dock inspection.'}],
    ['Which workspace tasks are suspended?',{proof:{text:
      '@board proof-board.workspace name="Repair board"\n@goal proof-board.proposition label="roof repaired"\n'+
      '@receipt proof-board.assertion name="Repair log" proposition=$goal'}}],
  ];
  for(const [text,options] of controls){
    const result=await ask(text,options);
    assert.equal(result.record,undefined,text);
    assert.doesNotMatch(result.answer,/label-shelves|audit-lighting/u);
  }
});
