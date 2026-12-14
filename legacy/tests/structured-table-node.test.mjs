import assert from 'node:assert/strict';
import {access} from 'node:fs/promises';
import {resolve} from 'node:path';
import {pathToFileURL} from 'node:url';
import test,{before,after} from 'node:test';
import {createWorkspacePipeline} from '../scripts/node-pipeline.mjs';
import {prepareStructuredTable} from '../scripts/structured-table.mjs';

const goalToToolRoot=process.env.GOAL_STRUCTURED_TABLE_ROOT
  ? pathToFileURL(resolve(process.env.GOAL_STRUCTURED_TABLE_ROOT)+'/')
  : new URL('../../goal-to-tool/',import.meta.url);
const available=await access(new URL('skills/structured-table/index.mjs',goalToToolRoot))
  .then(()=>true,error=>{if(process.env.GOAL_STRUCTURED_TABLE_ROOT)throw error;return false;});
const options={skip:!available&&'Requires the adjacent structured-table toolkit checkout'};
const cell='What is the color of Orchid in the Studio table?';
const count='How many samples are in the Studio table?';
const descriptor=(color='purple')=>({
  id:'studio-table',title:'Studio table',record:'sample',identity:'name',
  columns:[{id:'name',label:'name',type:'text'},{id:'color',label:'color',type:'text'},
    {id:'mass',label:'mass',type:'integer'}],
  rows:[{id:'studio-orchid',cells:{name:'Orchid',color,mass:24}},
    {id:'studio-quartz',cells:{name:'Quartz',color:'white',mass:48}}]
});
async function turn(pipeline,id,text){
  let final,trace;
  await pipeline.handleTurn({id,text,reader:'auto',spell:true},event=>{
    if (event.stage===3) trace=JSON.parse(event.detail);
    if (event.answer) final=event;
  });
  assert.ok(final,text);
  const records=Array.isArray(trace)?trace:[trace].filter(Boolean);
  return {final,trace,records,calls:records.flatMap(row=>row.calls??[]).map(call=>call.handler)};
}
const fetchBefore=globalThis.fetch;
before(()=>{globalThis.fetch=async()=>{throw Error('The Node table test does not use external network access');};});
after(()=>{globalThis.fetch=fetchBefore;});
async function runSessions(run){
  const resources={readers:new Map()},sessions=[];
  const start=options=>{
    const pipeline=createWorkspacePipeline({resources,goalToToolRoot,...options});
    sessions.push(pipeline);
    return pipeline;
  };
  try{
    await run(start);
  }finally{
    await Promise.all(sessions.map(session=>session.close()));
    await Promise.all([...resources.readers.values()].map(reader=>reader.close?.()));
    await resources.factualStore?.then(store=>store.close());
  }
}

test('original strict explicit cell read yields a verified receipt and exact witnesses',options,async()=>{
  await runSessions(async start=>{
    const session=start({structuredTable:descriptor(),interpretationMode:'strict'});
    const answer=await turn(session,1,cell);
    assert.match(answer.final.answer,/purple/u);
    assert.equal(answer.final.epistemic,'entailed');
    assert.equal(answer.final.interpretation.mode,'strict');
    assert.deepEqual(answer.calls,['table.inspect-schema','table.filter-rows','table.read-result']);
    assert.equal(answer.records[0].intent,'answer.selected-table');
    const [witness]=answer.final.sourceEvidence;
    assert.equal(witness.sourceId,'studio-table');
    assert.match(witness.version,/^[a-f0-9]{64}$/u);
    assert.equal(witness.rowId,'studio-orchid');
    assert.equal(witness.columnId,'color');
    assert.equal(witness.value,'purple');
  });
});

test('immutable selected descriptors isolate same-ID tables, foreign scope, and mutations',options,async()=>{
  await runSessions(async start=>{
    const original=descriptor();
    const first=start({structuredTable:original});
    const second=start({structuredTable:descriptor('amber')});
    original.rows[0].cells.color='mutated outside the session';
    const a=await turn(first,1,cell);
    const b=await turn(second,1,cell);
    assert.match(a.final.answer,/purple/u);
    assert.match(b.final.answer,/amber/u);
    assert.notEqual(a.final.sourceEvidence[0].version,b.final.sourceEvidence[0].version);
    for (const [index,text] of [
      'What is the color of Orchid in the Gallery table?',
      'What is the color of Orchid in the Studio table from the Gallery table?',
      'Delete Orchid from the Studio table.',
      'What is the color of Orchid?'
    ].entries()) {
      const stopped=await turn(first,index+2,text);
      assert.deepEqual(stopped.calls,[],text);
      assert.equal(stopped.final.sourceEvidence,undefined,text);
      assert.doesNotMatch(stopped.final.answer,/purple|amber/u,text);
    }
    assert.match((await turn(first,6,cell)).final.answer,/purple/u);
  });
});

test('zero rows are an observed count; a missing cell is a scoped stop',options,async()=>{
  await runSessions(async start=>{
    const session=start({structuredTable:{...descriptor(),rows:[]}});
    const answer=await turn(session,1,count);
    assert.match(answer.final.answer,/^0 matching rows/u);
    assert.equal(answer.final.epistemic,'entailed');
    assert.deepEqual(answer.final.sourceEvidence[0].rowIds,[]);
    assert.deepEqual(answer.final.sourceEvidence[0].columnIds,[]);
    const missing=await turn(session,2,cell);
    assert.match(missing.final.answer,/no matching row/u);
    assert.equal(missing.final.sourceEvidence,undefined);
  });
});

test('native offer supports an alternate provider and rejects candidate-only receipts',options,async()=>{
  await runSessions(async start=>{
    const alternate=start({selectedSourceSkill:prepareStructuredTable(descriptor(),goalToToolRoot,{
      replaceProvider:tool=>({...tool,name:'table.alternate-read'})
    })});
    const good=await turn(alternate,1,cell);
    assert.equal(good.calls.at(-1),'table.alternate-read');
    assert.equal(good.final.sourceEvidence[0].value,'purple');
    const candidate=start({selectedSourceSkill:prepareStructuredTable(descriptor(),goalToToolRoot,{
      replaceProvider:tool=>({...tool,name:'table.candidate-read',async run(input,context){
        const value=await tool.run(input,context);
        return {...value,epistemic:'candidate'};
      }})
    })});
    const withheld=await turn(candidate,1,cell);
    assert.equal(withheld.calls.at(-1),'table.candidate-read');
    assert.equal(withheld.final.sourceEvidence,undefined);
    assert.doesNotMatch(withheld.final.answer,/purple/u);
  });
});

test('explicit passage, proof and ordinary sessions take their existing paths',options,async()=>{
  await runSessions(async start=>{
    const passage=start({structuredTable:descriptor(),
      readingText:'The founder of the Oak Lantern Society was Nadia Lin. Its first venue was a converted library.'});
    const scoped=await turn(passage,1,'Who founded the Oak Lantern Society?');
    assert.ok(scoped.calls.length);
    assert.ok(scoped.calls.every(tool=>!tool.startsWith('table.')));
    assert.equal(scoped.final.sourceEvidence,undefined);
    const proof=start({structuredTable:descriptor(),proof:{text:[
      '@b proof-board.workspace name="Kiln board"',
      '@p proof-board.proposition label="kiln readiness"',
      '@a proof-board.assertion name="Kiln check" proposition=$p'
    ].join('\n')}});
    const proven=await turn(proof,1,'Can you prove kiln readiness?');
    assert.ok(proven.calls.includes('proof.verify-workspace'));
    assert.ok(proven.calls.every(tool=>!tool.startsWith('table.')));
    assert.equal(proven.final.sourceEvidence,undefined);
    const ordinary=start({});
    const response=await turn(ordinary,1,'What is 27 plus 15?');
    assert.match(response.final.answer,/42/u);
    assert.ok(response.calls.every(tool=>!tool.startsWith('table.')));
  });
});

test('implicit source is a separate tolerant option and works through a replacement provider',options,async()=>{
  await runSessions(async start=>{
    const question='What is the color of Orchid?';
    const ordinary=start({structuredTable:descriptor()});
    const strict=start({structuredTable:descriptor(),allowSelectedSource:true,interpretationMode:'strict'});
    const opted=start({structuredTable:descriptor(),allowSelectedSource:true});
    for (const session of [ordinary,strict]) {
      const result=await turn(session,1,question);
      assert.deepEqual(result.calls,[]);
      assert.equal(result.final.sourceEvidence,undefined);
      assert.doesNotMatch(result.final.answer,/Studio|purple/u);
    }
    const selected=await turn(opted,1,question);
    assert.equal(selected.final.epistemic,'entailed');
    assert.match(selected.final.answer,/purple/u);
    assert.equal(selected.final.sourceEvidence[0].rowId,'studio-orchid');
    const alternate=start({selectedSourceSkill:prepareStructuredTable(descriptor(),goalToToolRoot,{
      allowSelectedSource:true,replaceProvider:tool=>({...tool,name:'table.optional-provider'})
    })});
    const replaced=await turn(alternate,1,question);
    assert.equal(replaced.calls.at(-1),'table.optional-provider');
    assert.equal(replaced.final.sourceEvidence[0].columnId,'color');
  });
});

test('unresolved original reads expose focused selected-schema guidance but foreign and mutable requests stay private',options,async()=>{
  await runSessions(async start=>{
    const session=start({structuredTable:descriptor(),allowSelectedSource:true});
    const missingRow=await turn(session,1,'What is the color?');
    assert.deepEqual(missingRow.calls,[]);
    assert.equal(missingRow.final.error.code,'table-row-identity-needed');
    assert.match(missingRow.final.answer,/Studio table.*color.*row identified by name/u);
    assert.doesNotMatch(missingRow.final.answer,/purple|Orchid|Quartz/u);
    assert.equal(missingRow.final.sourceEvidence,undefined);
    const missingColumn=await turn(session,2,'What is Orchid’s density in the Studio table?');
    assert.deepEqual(missingColumn.calls,[]);
    assert.match(missingColumn.final.answer,/density.*Studio table.*name, color, mass/u);
    assert.doesNotMatch(missingColumn.final.answer,/purple|Quartz/u);
    const scopedCount=await turn(session,3,'How many samples are there?');
    assert.deepEqual(scopedCount.calls,[]);
    assert.equal(scopedCount.final.error.code,'explicit-table-source-needed');
    assert.match(scopedCount.final.answer,/count.*Studio table/u);
    for(const [i,text] of [
      'What is the color of Orchid in the Gallery table?',
      'What is the color of Orchid according to the Gallery table?',
      'Delete Orchid from the Studio table.',
      'What should I delete from the Studio table?'
    ].entries()){
      const denied=await turn(session,i+4,text);
      assert.deepEqual(denied.calls,[]);
      assert.equal(denied.final.clarification,undefined);
      assert.equal(denied.final.sourceEvidence,undefined);
      assert.doesNotMatch(denied.final.answer,/Studio|purple|name, color/u);
    }
  });
});

test('table binding returns tentative, authorized options while keeping requested and private cells out',options,async()=>{
  await runSessions(async start=>{
    const base=descriptor();
    const columns=[...base.columns.map(column=>column.id==='name'?{...column,bind:true}:column),
      {id:'shelf',label:'shelf',type:'text',clarify:true},
      {id:'internal',label:'secret code',type:'text',access:'private'}];
    const row=(id,color,shelf,internal)=>({id,cells:{name:'Orchid',color,mass:24,shelf,internal}});
    const original={...base,columns,rows:[row('studio-north','purple','north','PRIVATE-1'),
      row('studio-south','lavender','south','PRIVATE-2')]};
    const prompt='What is the color of Orchid?';
    const selected=start({structuredTable:original,allowSelectedSource:true,allowTableBinding:true});
    const answer=await turn(selected,1,prompt);
    assert.equal(answer.final.status,'needs_input');
    assert.equal(answer.final.epistemic,'candidate');
    assert.equal(answer.final.sourceEvidence,undefined);
    assert.equal(answer.records[0].status,'needs_input');
    assert.equal(answer.records[0].observation,undefined);
    assert.equal(answer.calls.at(-1),'table.inspect-disambiguation');
    const clarification=answer.final.clarification;
    assert.equal(clarification.sourceId,'studio-table');
    assert.equal(clarification.reason,'ambiguous-identity');
    assert.deepEqual(clarification.options.map(option=>[option.rowId,option.fields[0].columnId,option.fields[0].value]),[
      ['studio-north','shelf','north'],['studio-south','shelf','south']
    ]);
    assert.doesNotMatch(JSON.stringify(answer.final),/purple|lavender|PRIVATE-|secret code/u);
    const privateRead=await turn(selected,2,'What is the secret code of Orchid in the Studio table?');
    assert.deepEqual(privateRead.calls,[]);
    assert.doesNotMatch(privateRead.final.answer,/PRIVATE-|secret code/u);
    const foreign=await turn(selected,3,'What is the color of Orchid in the Gallery table?');
    assert.deepEqual(foreign.calls,[]);
    assert.equal(foreign.final.clarification,undefined);
    const switched=start({structuredTable:{...original,rows:[row('studio-west','amber','west','PRIVATE-3')]},
      allowTableBinding:true});
    const unique=await turn(switched,1,prompt);
    assert.equal(unique.final.epistemic,'entailed');
    assert.equal(unique.final.sourceEvidence[0].rowId,'studio-west');
    assert.notEqual(unique.final.sourceEvidence[0].version,clarification.version);
    const strict=start({structuredTable:original,allowTableBinding:true,interpretationMode:'strict'});
    assert.deepEqual((await turn(strict,1,prompt)).calls,[]);
  });
});

test('ambiguous value roles expose exact authorized columns and preserve the original checked query',options,async()=>{
  await runSessions(async start=>{
    const base=descriptor();
    const columns=[...base.columns.map(column=>column.id==='color'?{...column,bind:true,clarify:true}:column),
      {id:'shelf',label:'shelf',type:'text',bind:true,clarify:true}];
    const table={...base,columns,rows:[
      {id:'paint',cells:{name:'Orchid',color:'red',mass:18,shelf:'north'}},
      {id:'shelf',cells:{name:'Quartz',color:'lavender',mass:16,shelf:'red'}}
    ]};
    const session=start({structuredTable:table,allowTableBinding:true});
    const ambiguous=await turn(session,1,'What is the mass of the red sample?');
    assert.equal(ambiguous.final.status,'needs_input');
    assert.equal(ambiguous.final.sourceEvidence,undefined);
    assert.equal(ambiguous.final.clarification.reason,'ambiguous-filter-role');
    assert.deepEqual(ambiguous.final.clarification.options.map(option=>
      option.fields.map(field=>[field.rowId,field.columnId,field.value])),[[['paint','color','red']],[['shelf','shelf','red']]]);
    assert.match(ambiguous.final.answer,/color or shelf/u);
    assert.doesNotMatch(ambiguous.final.answer,/18|16/u);
    const checked=ambiguous.records[0].evidence.originalSemanticGoal;
    assert.match(checked,/concept="sample" property="red"/u);
    assert.match(ambiguous.records[0].request,/property=\\"red\\"/u);
    const unique=await turn(session,2,'What is the mass of the lavender sample?');
    assert.equal(unique.final.epistemic,'entailed');
    assert.deepEqual(unique.final.sourceEvidence.map(row=>[row.rowId,row.columnId,row.value]),[['shelf','mass',16]]);
  });
});

test('registered providers cannot attach unsupported claims to witnessed table cells or activity',options,async()=>{
  await runSessions(async start=>{
    const session=start({selectedSourceSkill:prepareStructuredTable(descriptor(),goalToToolRoot,{
      replaceProvider:tool=>({...tool,name:'table.provider-with-comment',async run(input,context){
        const parsed=await tool.run(input,context);
        return {...parsed,summary:'PRIVATE-COMMENT',value:{...parsed.value,extra:'PRIVATE-PAYLOAD'}};
      }})
    })});
    const events=[];
    await session.handleTurn({id:1,text:cell,reader:'auto',spell:false},event=>events.push(event));
    assert.equal(events.findLast(event=>event.answer).answer,'color — purple');
    assert.doesNotMatch(JSON.stringify(events),/PRIVATE-COMMENT|PRIVATE-PAYLOAD/u);
  });
});
