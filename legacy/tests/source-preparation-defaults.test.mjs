import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';
import {existsSync} from 'node:fs';
import {mkdir,mkdtemp,rm,symlink,writeFile} from 'node:fs/promises';
import {tmpdir} from 'node:os';
import {join,resolve,sep} from 'node:path';
import {fileURLToPath,pathToFileURL} from 'node:url';
import {setTimeout} from 'node:timers/promises';
import {test} from 'node:test';
import {createWorkspacePipeline} from '../scripts/node-pipeline.mjs';
import {leaseSourcePreparation} from '../scripts/node-passage-defaults.mjs';

const checkout=process.env.SOP_SOURCE_PREPARATION_TOOLKIT;
const goalToToolRoot=checkout?pathToFileURL(resolve(checkout)+sep):new URL('../../goal-to-tool/',import.meta.url);
const realReader=existsSync(new URL('skills/semantic-evidence-search/supporting-excerpt-tool.mjs',goalToToolRoot));
const skip=!realReader && 'Set SOP_SOURCE_PREPARATION_TOOLKIT to the matching toolkit checkout.';
const passage='Lina carried the sealed lantern to the village square. Rain fell in the afternoon.';
const replacement=passage.replace('village square','old observatory');
const prompt='Did Lina carry the sealed lantern?';
const resources={readers:new Map()};
const selected=text=>({text,id:'user-passage:sha256:'+createHash('sha256').update(text).digest('hex')});
async function turn(host,text,id) {
  let final;
  await host.handleTurn({id,text},event=>{if (typeof event.answer==='string') final=event;});
  assert.ok(final?.answer&&!final.failed);
  return final;
}
async function waitForExcerpt(host,id=1) {
  const until=performance.now()+16_000;
  do {
    const final=await turn(host,prompt,id++);
    if(final.evidenceDisposition==='supporting-excerpt') return final;
    await setTimeout(50);
  } while(performance.now()<until);
  assert.fail('The nonblocking Node option did not produce a prepared excerpt.');
}
function checkCitation(reply,text) {
  assert.equal(reply.evidenceDisposition,'supporting-excerpt');
  const citation=reply.sources[0];
  assert.equal(citation.text,text);
  assert.equal(citation.id,selected(text).id);
  assert.equal(citation.quote,text.slice(citation.start,citation.end));
  assert.equal(citation.epistemic,'candidate');
}

test('default Node reads prepare one source and an inline session reuses it before switching',{skip},async()=>{
  const options={resources,goalToToolRoot};
  const initial=createWorkspacePipeline({...options,readingText:passage});
  const inline=createWorkspacePipeline(options);
  // A separate lease over the same server resources must share the identical prepared source.
  const lease=leaseSourcePreparation(resources,goalToToolRoot);
  const helper=lease.openSession();
  try {
    checkCitation(await waitForExcerpt(initial),passage);
    const start=performance.now();
    assert.equal((await helper.prepare(selected(passage))).status,'ready');
    assert.ok(performance.now()-start<500,'shared leases should receive the warm result rather than spawning a second worker');
    checkCitation(await turn(inline,'> '+passage+'\n\n'+prompt,1),passage);
    assert.equal((await helper.prepare(selected(replacement))).status,'ready');
    checkCitation(await turn(inline,'> '+replacement+'\n\n'+prompt,2),replacement);
    await initial.close();
    assert.equal(helper.get(selected(passage)),undefined);
    assert.ok(helper.get(selected(replacement))?.length);
  } finally {
    helper.dispose();
    await initial.close();
    await inline.close();
    await lease.close();
  }
});

test('strict mode and explicit false skip default preparation, and explicit readings take priority',{skip},async()=>{
  let opened=0,provided=0;
  const sourcePreparationQueue={openSession(){opened++;throw Error('This test should use no queue.');}};
  const assertionText=passage.slice(0,passage.indexOf('.')+1);
  const supplied=[
    {start:0,end:assertionText.length,text:assertionText,goals:[
      '@g1 semantic-goal.info concept="carry" tense=past agent="Lina" theme=$q1\n@q1 semantic-goal.query concept="lantern" property="sealed"']},
    {start:assertionText.length+1,end:passage.length,text:passage.slice(assertionText.length+1),goals:[]}
  ];
  const options={resources,goalToToolRoot,readingText:passage,sourcePreparationQueue};
  const strict=createWorkspacePipeline({...options,interpretationMode:'strict'});
  const disabled=createWorkspacePipeline({...options,supportingExcerpts:false});
  const override=createWorkspacePipeline({...options,corroboratePassages:true,supportingExcerpts:true,
    corroborationReadings:async ()=>{provided++;return supplied;}});
  try {
    assert.equal((await turn(strict,prompt,1)).evidenceDisposition,undefined);
    assert.equal((await turn(disabled,prompt,1)).evidenceDisposition,undefined);
    checkCitation(await turn(override,prompt,1),passage);
    assert.equal(opened,0);
    assert.equal(provided,1);
  } finally {
    await strict.close();
    await disabled.close();
    await override.close();
  }
});

test('non-passage sessions never load optional passage modules, and older toolkits retain a fallback',{skip},async()=>{
  const folder=await mkdtemp(join(tmpdir(),'node-optional-passage-'));
  const root=pathToFileURL(folder+sep);
  const optional=join(folder,'skills','semantic-evidence-search');
  try {
    await mkdir(optional,{recursive:true});
    for (const name of ['lib','knowledge','tools','skills/dialogue']) {
      await symlink(fileURLToPath(new URL(name,goalToToolRoot)),join(folder,name),'dir');
    }
    for (const [file,policy] of [['window-tool.mjs','window-intent.sop'],
      ['supporting-excerpt-tool.mjs','supporting-excerpt-intent.sop']]) {
      await writeFile(join(optional,file),"throw Error('A non-passage session must not load this module.');");
      await writeFile(join(optional,policy),'');
    }
    const ordinary=createWorkspacePipeline({resources,goalToToolRoot:root});
    try {assert.match((await turn(ordinary,'List facts.',1)).answer,/workspace|project|facts/iu);}
    finally {await ordinary.close();}
    await rm(optional,{recursive:true});
    const older=createWorkspacePipeline({resources,goalToToolRoot:root,readingText:passage});
    try {assert.equal((await turn(older,prompt,1)).evidenceDisposition,undefined);}
    finally {await older.close();}
  } finally {await rm(folder,{recursive:true});}
});
