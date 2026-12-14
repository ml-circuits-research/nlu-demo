import test,{after} from 'node:test';
import assert from 'node:assert/strict';
import {access,readFile} from 'node:fs/promises';
import {createHash} from 'node:crypto';
import {createNodePipeline,createWorkspacePipeline} from '../scripts/node-pipeline.mjs';
import {asset} from '../docs/build-paths.mjs';
import manifest from '../docs/build/manifest.mjs';

const available=await access(asset('agent/schema-vocabulary.sqlite.gz')).then(()=>true,()=>false);
const options={skip:!available&&'Run the normal goal-to-tool build and nlu-demo sync first'};
const initialFetch=globalThis.fetch;
after(()=>{globalThis.fetch=initialFetch;});
async function turn(session,id,text) {
  let answer, calls=[];
  await session.handleTurn({id,text,reader:'auto',spellingMode:'off'},event=>{
    if(event.stage===3) calls=[JSON.parse(event.detail)].flat().flatMap(trace=>trace.calls??[]);
    if(event.answer) answer=event.answer;
  });
  assert.ok(answer);
  return {answer,calls:calls.map(call=>call.handler??call.tool)};
}

test('the staged browser pipeline loads only gzip SQLite when a validated request selects Schema.org',options,async()=>{
  const requested=[];
  globalThis.fetch=async input=>{throw Error('Test is local: '+String(input));};
  const resources={readers:new Map()};
  const pipeline=createNodePipeline({resources});
  const read=globalThis.fetch;
  globalThis.fetch=(input,init)=>{
    requested.push(String(input));
    return read(input,init);
  };
  try {
    const normal=await turn(pipeline,1,'What is 13 plus 15?');
    assert.match(normal.answer,/28/u);
    assert.equal(requested.filter(url=>url.includes('schema-vocabulary')).length,0);
    assert.equal(resources.schemaVocabulary,undefined);
    const ontology=await turn(pipeline,2,'What is SoftwareApplication in Schema.org?');
    assert.match(ontology.answer,/software application/iu,JSON.stringify(ontology));
    assert.deepEqual(ontology.calls,['schema-vocabulary.read']);
    const open=resources.schemaVocabulary;
    assert.ok(open instanceof Promise);
    const next=await turn(pipeline,3,'What does Schema.org say about Movie?');
    assert.match(next.answer,/movie/iu);
    const strict=createNodePipeline({resources,interpretationMode:'strict'});
    try {
      const strictRead=await turn(strict,4,'What is SoftwareApplication in Schema.org?');
      assert.ok(!strictRead.calls.includes('schema-vocabulary.read'));
    } finally {await strict.close();}
    assert.equal(resources.schemaVocabulary,open);
    const ontologyRequests=requested.filter(url=>url.includes('schema-vocabulary'));
    assert.deepEqual(ontologyRequests,[asset('agent/schema-vocabulary.sqlite.gz').href]);
    const bytes=await readFile(asset('agent/schema-vocabulary.sqlite.gz'));
    assert.equal(createHash('sha256').update(bytes).digest('hex'),manifest.agent.files['schema-vocabulary.sqlite.gz']);
  } finally {
    await pipeline.close();
    (await resources.schemaVocabulary)?.close();
    await Promise.all([...resources.readers.values()].map(reader=>reader.close?.()));
    await resources.factualStore?.then(store=>store.close());
    globalThis.fetch=read;
  }
});

test('workspace Node opens the same staged database natively and reuses the source by resource owner',options,async()=>{
  const resources={readers:new Map()};
  const pipeline=createWorkspacePipeline({resources});
  try {
    const cold=await turn(pipeline,1,'What is 7 plus 8?');
    assert.match(cold.answer,/15/u);
    assert.equal(resources.schemaVocabulary,undefined);
    const ontology=await turn(pipeline,2,'List properties of SoftwareApplication in Schema.org.');
    assert.deepEqual(ontology.calls,['schema-vocabulary.read']);
    assert.match(ontology.answer,/softwareVersion/u,JSON.stringify(ontology));
    const store=await resources.schemaVocabulary;
    assert.ok(store);
    assert.equal(store.read({term:'SoftwareApplication'}).term.iri,'https://schema.org/SoftwareApplication');
  } finally {
    await pipeline.close();
    (await resources.schemaVocabulary)?.close();
    await Promise.all([...resources.readers.values()].map(reader=>reader.close?.()));
    await resources.factualStore?.then(store=>store.close());
  }
});
