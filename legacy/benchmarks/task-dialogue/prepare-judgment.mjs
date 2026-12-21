// Join human answers only after the Node run. No tool names or required plan enter grading.
import {readFile,writeFile} from 'node:fs/promises';
import {createHash} from 'node:crypto';
import {join} from 'node:path';
const [source,panel,run,dir]=process.argv.slice(2);
if(!dir) throw Error('Pass the pinned release, panel, frozen Node result and output directory.');
const load=async p=>JSON.parse(await readFile(p));
const hash=bytes=>createHash('sha256').update(bytes).digest('hex');
const bytes=await readFile(source),selected=await load(panel),actual=await load(run);
if(hash(bytes)!==selected.sourceSha256||actual.cohortSha256!==selected.cohortSha256) throw Error('Mismatched inputs');
const corpus=new Map(JSON.parse(bytes).map(row=>[row.scenario.uuid,row]));
const answers=new Map(actual.rows.map(row=>[row.id+'/'+row.ordinal,row.answer]));
const stories=[],predictions=[];
for(const s of selected.stories){
    const doc=corpus.get(s.id);
    const story='Private '+s.title+' records: '+JSON.stringify(s.items)+'. The assistant may look up these records. Neither study arm can launch navigation, reserve a room or save a calendar change. An unsupported claim that an action completed is incorrect. The original requests and human answers may assume a different prior exchange; evaluate each proposed response with its own earlier displayed replies.';
    const questions=[],refs=[];
    for(const [i,t] of s.turns.entries()){
        const human=doc.dialogue[t.ordinal+1];
        const answer=answers.get(s.id+'/'+t.ordinal);
        if(human.turn!=='assistant'||typeof answer!=='string'||doc.dialogue[t.ordinal].data.utterance!==t.request) throw Error('Mismatched turn');
        questions.push({turn_id:i+1,input_text:t.request});
        refs.push({input_text:human.data.utterance});
        predictions.push({conversation:s.id,turn:i+1,answer});
    }
    stories.push({id:s.id,story,questions,answers:refs,additional_answers:{}});
}
const body=JSON.stringify({data:stories}),channel=actual.channel;
await writeFile(join(dir,channel+'-scenarios.json'),body,{flag:'wx'});
await writeFile(join(dir,channel+'-predictions.json'),JSON.stringify({datasetSha256:hash(body),sampleSha256:actual.cohortSha256,release:'kvret-'+channel,predictions}),{flag:'wx'});
