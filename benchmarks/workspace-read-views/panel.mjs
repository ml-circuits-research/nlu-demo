import {createHash} from 'node:crypto';
const groups={
  'question-count':[
    'In our workspace, what is the count of {status} questions?',
    'How many {status} questions do we have in our workspace?',
    'Across this workspace, how many questions are {status}?',
    'How many {status} questions are currently in our workspace?',
    'How many questions are still {status} here in the workspace?',
    'Within our workspace, how many {status} questions are there?',
    'How many workspace questions have {status} status?',
    'How many questions in this workspace are {status}?'
  ],
  'task-count':[
    'How many {status} tasks are currently in the workspace?',
    'Within our workspace, how many tasks are {status}?',
    'How many tasks do we have in the workspace that are {status}?',
    'How many {status} tasks does our workspace contain?',
    'How many {status} tasks are there inside my workspace?',
    'In our workspace, the number of {status} tasks is what?',
    'Across my workspace, how many tasks are {status}?',
    'How many tasks with {status} status are in this workspace?'
  ],
  'question-list':[
    'Show me the {status} questions in our workspace.',
    'Which questions are {status} within this workspace?',
    'What are my {status} questions in the workspace?',
    'Can you list the {status} questions in this workspace for me?',
    'Display our workspace’s {status} questions.',
    'Which {status} questions do we have in this workspace?',
    'Which of the questions in our workspace are {status}?',
    'In our workspace, show the questions that are {status}.'
  ],
  'task-list':[
    'Within the workspace, what tasks are {status}?',
    'Show me which tasks are {status} in our workspace.',
    'Show me the {status} tasks in my workspace.',
    'Which {status} tasks do we have in this workspace?',
    'What are our {status} workspace tasks?',
    'Could you display the tasks in my workspace that are {status}?',
    'List the {status} tasks for me in this workspace.',
    'Tell me which of the workspace tasks are {status}.'
  ],
  facts:[
    'Which facts are stored in my workspace?',
    'Show me the facts in our workspace.',
    'List the stored facts within this workspace.',
    'Which facts are currently recorded in our workspace?',
    'What facts are in this workspace?',
    'Show our workspace facts and their values.'
  ],
  summary:[
    'What is the status summary of this conversation?',
    'Give me a status summary of this chat.',
    'Give us the summary of turn statuses in this chat.',
    'Summarize this conversation by execution status.',
    'What is the status breakdown of our session?',
    'Give me the status summary for our session.'
  ],
  archive:[
    'Show me the archived turns in our conversation.',
    'List the turns in this chat up to now.',
    'Which turns are recorded in our conversation?',
    'Display the turns from this conversation.'
  ],
  reject:[
    'Show the resolved questions in her workspace.',
    'How many active tasks are in the other workspace?',
    'List the facts in our workspace or the shared workspace.',
    'Show the facts in my workspace for my neighbour.',
    'Show me the open questions in our workspace from last year.',
    'What were the completed tasks in your workspace yesterday?',
    'Tell me whether I mean our chat or the last session.',
    'List the blocked tasks in my workspace.'
  ]
};
const seed='workspace-views-transfer-v1';
const hash=x=>createHash('sha256').update(x).digest('hex');
const marker=(key,prefix)=>prefix+hash(seed+'/'+key).slice(0,10);
const statuses={question:['open','resolved'],task:['active','suspended','completed','cancelled']};
const calc='@read semantic-goal.task concept="inspect" agent=assistant theme="inventory"';
export const cases=Object.entries(groups).flatMap(([family,templates])=>templates.flatMap((template,index)=>
  Array.from({length:4},(_,variant)=>{
    const id=family+'-'+index+'-'+variant;
    const records=family.startsWith('question')?'question':family.startsWith('task')?'task':null;
    const wanted=records && statuses[records][(index+variant)%statuses[records].length];
    const workspace={questions:[],tasks:[],facts:[]};
    const history=[];
    for(let i=0;i<5;i++) {
      const q=marker(id+'/'+i,'q'), t=marker(id+'/'+i,'t'), f=marker(id+'/'+i,'fact');
      const questionStatus=records==='question'?(i<variant?wanted:statuses.question.find(s=>s!==wanted)):statuses.question[i%2];
      const taskStatus=records==='task'?(i<variant?wanted:statuses.task.filter(s=>s!==wanted)[i%3]):statuses.task[i%4];
      workspace.questions.push({id:q,text:'Was the dispatch receipt '+q+' filed?',status:questionStatus,
        ...(questionStatus==='resolved'&&{answer:marker(id+'/'+i,'privateanswer')})});
      workspace.tasks.push({id:t,circuit:calc,status:taskStatus});
      workspace.facts.push({id:f,concept:'inventory',identity:marker(id+'/'+i,'parcel'),
        value:{condition:marker(id+'/'+i,'verifiedvalue')},source:'workspace transfer fixture',status:i>variant?'retracted':'accepted'});
      if(i<variant+1)history.push({order:31+i*7,status:['solved','blocked','needs_input'][(i+index)%3],
        original:calc,effective:calc,text:'Internal dispatch '+marker(id+'/'+i,'privatehistory')});
    }
    const rows=records?workspace[records+'s'].filter(row=>row.status===wanted):[];
    const facts=workspace.facts.filter(row=>row.status==='accepted');
    const kind=records?family.split('-')[1]:family;
    const visible=kind==='list'?rows.map(row=>row.id):kind==='facts'?facts.flatMap(row=>[row.identity,row.value.condition]):[];
    const forbidden=[...workspace.questions.flatMap(row=>[row.id,row.answer].filter(Boolean)),
      ...workspace.tasks.map(row=>row.id),...workspace.facts.flatMap(row=>[row.identity,row.value.condition]),
      ...history.map(row=>row.text.split(' ').at(-1))].filter(word=>!visible.includes(word));
    return {id,family,kind,text:template.replace('{status}',wanted??''),wanted,workspace,history,visible,forbidden,
      ids:rows.map(row=>row.id),factIds:facts.map(row=>row.id)};
  })
));
export const digest=hash(JSON.stringify(cases));
