import test from 'node:test';
import assert from 'node:assert/strict';
import {checkSemanticGoal,emitSemantic} from '../docs/build/agent/runtime.mjs';
import {describeSemanticGoals,semanticDescriptionEntries} from '../docs/semantic-description.mjs';
import {createWorkspacePipeline} from '../scripts/node-pipeline.mjs';

const ref=id=>({$ref:id});
const row=(id,kind,fields)=>({id:ref(id),type:'semantic-goal.'+kind,...fields});
const render=(goals,options={})=>describeSemanticGoals(goals,{checkGoal:checkSemanticGoal,...options});
const transfer=({actor='left',object='right'}={})=>emitSemantic([
    row('q','query',{concept:'transfer',tense:'past',modality:'possibility',polarity:'negative',
        agent:ref(actor),theme:ref(object),recipient:'asked',condition:ref('if'),given:ref('assumption')}),
    row('left','query',{name:'Arun'}),
    row('right','query',{name:'Miro'}),
    row('if','info',{concept:'allow',agent:ref('left')}),
    row('assumption','info',{concept:'test',mood:'hypothetical',theme:'signal'})
]);

test('role reversal, scope and modality remain visible in the validated English reading',()=>{
    const original=transfer();
    const forward=render(original);
    assert.equal(forward.complete,true,JSON.stringify(forward.issues));
    assert.deepEqual(forward.circuits,[original]);
    assert.match(forward.text,/Question about “transfer” \(negated, possible, past tense/u);
    assert.match(forward.text,/actor “Arun”, object or topic “Miro”/u);
    assert.match(forward.text,/recipient requested/u);
    assert.match(forward.text,/if Statement about “allow” \(actor the same “Arun”\)/u);
    assert.match(forward.text,/given Statement about “test” \(mood hypothetical/u);
    assert.match(render(transfer({actor:'right',object:'left'})).text,/actor “Miro”, object or topic “Arun”/u);
});

test('asks, literal spelling and an open owner remain distinguishable',()=>{
    const original='@q semantic-goal.query concept="inquire" agent=$owner theme="asked" location=asked\n'+
        '@owner semantic-goal.query quantity=1 animacy=human';
    const result=render(original);
    assert.equal(result.complete,true);
    assert.match(result.text,/actor an unspecified referent \(quantity 1, kind human\)/u);
    assert.match(result.text,/object or topic “asked”/u);
    assert.match(result.text,/place requested/u);
    assert.doesNotMatch(result.text,/undefined/u);
    const truncated=render('@a semantic-goal.attachment concept="text" text="'+('fragment '.repeat(100))+'"');
    assert.equal(truncated.complete,false);
    assert.match(truncated.issues.join(' '),/shortened/u);
    const invalid=render('@a invalid.value');
    assert.equal(invalid.complete,false);
    assert.equal(invalid.text,'');
});

test('a distinct owner proposal displays separately and leaves the original available',()=>{
    const original='@q semantic-goal.query concept="inquire" agent=$owner\n'+
        '@owner semantic-goal.query quantity=1 animacy=human';
    const recovery='@q semantic-goal.query concept="inquire" agent=$owner\n'+
        '@owner semantic-goal.query name="Miro" quantity=1 animacy=human';
    const interpretation={description:render(original),recoveryDescription:render(recovery)};
    const entries=semanticDescriptionEntries(interpretation);
    assert.equal(entries.length,2);
    assert.match(entries[0].line,/^Understood as .*unspecified referent/u);
    assert.match(entries[1].line,/^Recovery proposal .*“Miro”/u);
    assert.deepEqual(interpretation.description.circuits,[original]);
    assert.deepEqual(interpretation.recoveryDescription.circuits,[recovery]);
});

test('normal Node preserves the original circuit without adding a downstream proposed person',async()=>{
    const resources={nativeCatalogGoals:true,readers:new Map()};
    const pipeline=createWorkspacePipeline({resources});
    let id=0;
    async function send(text) {
        let final;
        await pipeline.handleTurn({id:++id,text,reader:'auto',spellingMode:'off'},event=>{if(event.answer)final=event;});
        return final;
    }
    try {
        const first=await send('How did Michael Faraday develop his ideas?');
        assert.match(first.interpretation.description.text,/develop/u);
        const answer=await send('Where was he born?');
        assert.match(answer.interpretation.description.text,/Question about “bear”.*place requested/u);
        assert.equal(answer.interpretation.recoveryDescription,undefined);
        assert.equal(answer.interpretation.description.circuits.length,1);
        if(answer.sources?.some(row=>row.id==='19727'))
            assert.match(answer.interpretation.description.circuits[0],/name="Michael".*name="Faraday"/u);
    } finally {
        await pipeline.close();
        await Promise.all([...resources.readers.values()].map(reader=>reader.close?.()));
        await Promise.all([...(resources.catalogFactHandles?.values()??[])].map(async handle=>(await handle)?.close()));
    }
});

test('reader date, measurement and result slots display as complete role labels',async()=>{
    const {checkSemanticGoal:checkGoal}=await import('../../goal-to-tool/lib/semantic-goal.mjs');
    const circuits=[
        '@g1 semantic-goal.query concept="book" property=$q1 quantity=several\n'+
        '@q1 semantic-goal.query concept="publish" tense=past agent=$q2 theme=$g1 time=$i1\n'+
        '@q2 semantic-goal.query name="Elin" name="Voss"\n'+
        '@i1 semantic-goal.info concept="date" year=2020 month=1 day=1 relation=after',
        '@g1 semantic-goal.task concept="use" agent=assistant theme=$t1\n'+
        '@t1 semantic-goal.task concept="liter" measure=2.5 possessor="water"',
        '@g1 semantic-goal.info concept="elect" theme="Norah" result="president"'
    ];
    for (const [circuit,expected] of circuits.map((text,i)=>[text,[
        /year 2020, month 1, day 1, relation after/u,/measured amount 2.5/u,/result “president”/u
    ][i]])) {
        const description=describeSemanticGoals(circuit,{checkGoal});
        assert.equal(description.complete,true,JSON.stringify(description.issues));
        assert.match(description.text,expected);
        assert.deepEqual(description.circuits,[circuit]);
    }
});
