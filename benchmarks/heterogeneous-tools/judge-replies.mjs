// Grade blinded final replies from matched tool runs, independently of planner traces.
import {createHash} from 'node:crypto';
import {mkdir, readFile, writeFile} from 'node:fs/promises';
import {join, resolve} from 'node:path';
import {execFileSync} from 'node:child_process';
import {fileURLToPath} from 'node:url';

const [directory,fixture,...runs]=process.argv.slice(2);
if (!directory || !fixture || !runs.length) throw Error('Supply a new output directory, fixture, and label=run.json for each arm.');
const digest=value=>createHash('sha256').update(value).digest('hex');
const bytes=await readFile(fixture);
const {cases}=JSON.parse(bytes);
const input=new Map(cases.map(item=>[item.id,item]));
const minutes=value=>String(Math.floor(value/60)).padStart(2,'0')+':'+String(value%60).padStart(2,'0');
const equivalentFamilies=new Map([['task-filter','tasks'],['question-filter','questions'],['file-lookup','file-read'],
  ['file-copy-contrast','file-copy'],['abstract-day','availability'],['rational-contrast','arithmetic']]);
const familyOf=item=>equivalentFamilies.get(item.family)??item.family;

// These reference descriptions belong only to the synthetic evaluation. Each is constructed
// from the initial fixture and its independent expected outcome, before looking at the reply.
function reference(item) {
  switch(familyOf(item)) {
    case 'arithmetic': return item.fields.find(field=>field.path==='exact').is;
    case 'statistics': return 'Mean '+item.fields.find(field=>field.path==='mean').approx;
    case 'tasks': return item.workspace.tasks.filter(row=>!item.input.status||row.status===item.input.status).map(row=>row.id+' ('+row.status+')').join(', ');
    case 'questions': return item.workspace.questions.filter(row=>row.status===item.input.status).map(row=>row.text).join(', ');
    case 'history-summary': return JSON.stringify(Object.fromEntries(item.fields.map(field=>[field.path,field.is])));
    case 'history-status': return item.history.find(row=>row.order===item.input.turn)?.status??'The requested turn is absent.';
    case 'task-progress': return item.expectedStatus==='tool_stopped'?'The requested task is absent.':'One of the two obligations is supported.';
    case 'task-suspend': return item.input.expectedRevision?'The requested revision is stale.':item.expectedStatus==='tool_stopped'?'The named task does not exist.':'The named task is now suspended.';
    case 'file-read': return item.expectedStatus==='blocked'?'The source file is missing.':item.factFields.property.trim();
    case 'file-copy': return item.expectedStatus==='blocked'?'The source file is missing.':'The file was copied to '+item.target;
    case 'activation': return item.expectedStatus==='blocked'?'The account is ineligible to activate this workspace.':'The named workspace is active.';
    case 'availability': return item.factFields.reason?'No continuous slot fits the requested duration.':minutes(item.factFields.begin)+' to '+minutes(item.factFields.finish);
    default: throw Error('Unknown fixture family '+item.family);
  }
}
function question(item) {
  if (item.english) return item.english;
  switch(familyOf(item)) {
    case 'tasks': return 'List the '+item.input.status+' tasks in this workspace.';
    case 'questions': return 'Which workspace questions are '+item.input.status+'?';
    case 'arithmetic': return 'What is the '+item.input.expression.op+' result for '+item.input.expression.args.map(arg=>arg.value).join(' and ')+'?';
    case 'availability': return 'What is the earliest continuous '+item.duration+'-minute slot in these windows? '+item.windows.map(w=>minutes(w.begin)+'–'+minutes(w.finish)).join(', ');
    case 'history-status': return 'How did conversation turn '+item.input.turn+' end?';
    case 'task-progress': return 'What progress has task '+item.input.taskId+' made?';
    case 'task-suspend': return 'Suspend '+item.input.taskId+' if the revision is '+item.input.expectedRevision+'.';
    case 'file-read': return 'Show the contents of '+item.factFields.theme+'.';
    case 'file-copy': return 'Copy the source file to '+item.target+'.';
    case 'activation': return 'Activate workspace '+item.target+'.';
    default: throw Error('Missing request '+item.id);
  }
}
const arms=new Set(), unique=new Map(), assignments=[];
for (const spec of runs) {
  const cut=spec.indexOf('=');
  if (cut<1) throw Error('Expected label=run.json');
  const arm=spec.slice(0,cut), data=JSON.parse(await readFile(spec.slice(cut+1)));
  if (arms.has(arm) || data.runtime.fixtureSha256!==digest(bytes) || data.rows.length!==input.size || new Set(data.rows.map(row=>row.id)).size!==input.size) throw Error('Invalid arm or cohort '+arm);
  arms.add(arm);
  for (const row of data.rows) {
    const item=input.get(row.id);
    for (const channel of ['oracle','english']) {
      const actual=Object.hasOwn(data.runtime,'presentEvidence') ? (channel==='oracle' ? row : null) : row[channel];
      if (!actual) continue;
      const facts={workspace:item.workspace,history:item.history?.map(({order,status,text})=>({order,status,text})),
        initialState:item.stateText,windows:item.windows};
      const observation=item.state==='suspend'&&channel==='english'
        ? actual.readback ? ' A subsequent independent read found the named task '+actual.readback+'.' : ' The state of the named task could not be verified afterward.'
        : '';
      const story='Initial records: '+JSON.stringify(facts)+'. The expected outcome for the request in this fixture is: '+reference(item)+'.'+observation;
      const content={question:question(item),story,reply:actual.text,reference:String(reference(item))};
      const key=digest(JSON.stringify(content));
      unique.set(key,content);
      assignments.push({arm,channel,id:row.id,family:row.family,key:key+'/1',stateOK:actual.stateOK});
    }
  }
}
const stories=[],predictions=[];
for (const [id,row] of [...unique].sort(([a],[b])=>a.localeCompare(b))) {
  stories.push({id,story:row.story,questions:[{turn_id:1,input_text:row.question}],answers:[{input_text:row.reference}],additional_answers:{}});
  predictions.push({conversation:id,turn:1,answer:row.reply});
}
const out=resolve(directory);
await mkdir(out);
const dataset=JSON.stringify({data:stories});
await writeFile(join(out,'scenarios.json'),dataset);
await writeFile(join(out,'predictions.json'),JSON.stringify({datasetSha256:digest(dataset),sampleSha256:digest(bytes),predictions}));
await writeFile(join(out,'assignments.json'),JSON.stringify(assignments));
const grader=fileURLToPath(new URL('../coqa/judge.mjs',import.meta.url));
execFileSync(process.execPath,[grader,'--source',join(out,'scenarios.json'),'--predictions',join(out,'predictions.json'),'--output',join(out,'grades.json'),'--batch-turns','28','--partial'],{stdio:'inherit'});
const grades=JSON.parse(await readFile(join(out,'grades.json')));
const verdicts=new Map(grades.rows.map(row=>[row.id,row.verdict]));
const summaries={};
for (const row of assignments) {
  const totals=(summaries[row.arm]??={})[row.channel]??={acceptable:0,partial:0,plausible_wrong:0,obviously_wrong:0,unanswered:0,uncertain:0,acceptableAndStateVerified:0};
  const verdict=verdicts.get(row.key);
  if (!Object.hasOwn(totals,verdict)) throw Error('Missing verdict');
  totals[verdict]++;
  if(verdict==='acceptable' && row.stateOK===true) totals.acceptableAndStateVerified++;
}
const summary={unique:unique.size,assignments:assignments.length,fixtureSha256:digest(bytes),rubricSha256:grades.rubricSha256,model:grades.model,batches:grades.batches,calibration:grades.calibration,summaries};
await writeFile(join(out,'summary.json'),JSON.stringify(summary,null,2)+'\n');
console.log(JSON.stringify(summaries,null,2));
