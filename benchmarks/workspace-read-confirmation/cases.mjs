import {writeFile} from 'node:fs/promises';
import {createHash} from 'node:crypto';

const seed='workbench-scoped-read-fresh/v1/lichen';
const templates={
  'question-list':[
    'In the workspace, which questions are {filter}?',
    'Give me the {filter} questions from my workspace.',
    'Please enumerate the workspace’s {filter} questions.',
    'I’d like to see the questions marked {filter} in this workspace.',
    'Which of our workspace questions have been marked {filter}?',
    'Display just the {filter} questions kept within the workspace.',
    'Can you show me which questions are {filter} in the workspace?',
    'Pull up the {filter} questions recorded in our workspace.',
    'From this workspace, show the questions that are {filter}.',
    'What {filter} questions does our workspace have?'
  ],
  'task-list':[
    'What are the {filter} tasks in our workspace?',
    'Please show the tasks marked {filter} in this workspace.',
    'Display just the {filter} tasks within the workspace.',
    'Let me see the workspace’s {filter} tasks.',
    'Which of the tasks in our workspace are {filter}?',
    'Can you retrieve the {filter} tasks in our workspace?',
    'From the workspace, list tasks that are {filter}.',
    'What {filter} tasks does the workspace have?',
    'I’d like a list of the {filter} tasks from our workspace.',
    'In our workspace, which tasks have been marked {filter}?'
  ],
  'question-count':[
    'How many questions marked {filter} are recorded in this workspace?',
    'In my workspace, how many questions are {filter}?',
    'Count the {filter} questions in our workspace, please.',
    'Tell me the number of {filter} questions in this workspace.',
    'What’s the count of {filter} workspace questions?',
    'How many {filter} questions does the workspace contain?',
    'Give me just the total number of {filter} questions in the workspace.',
    'Is there a count of {filter} questions for this workspace?'
  ],
  'task-count':[
    'How many of the workspace’s tasks are {filter}?',
    'Across our workspace, how many tasks are {filter}?',
    'Count the {filter} tasks from my workspace.',
    'What’s the total of {filter} tasks in this workspace?',
    'Give me the number of {filter} tasks we have in the workspace.',
    'How many {filter} tasks does our workspace contain?',
    'I’d like just the count of {filter} tasks within this workspace.',
    'Tell me how many tasks in the workspace are {filter}.'
  ],
  summary:[
    'Recap this chat for me.',
    'Please give me a short summary of the conversation so far.',
    'Give me a quick recap of this session.',
    'What is the status breakdown for this conversation?',
    'Can you summarize our chat in terms of turn status?',
    'I’d like an overview of how our conversation turns ended.',
    'Summarize what has happened in this chat.',
    'Could I get a recap of this conversation?'
  ],
  archive:[
    'Please retrieve the archived turns in our chat.',
    'Show me all the recorded turns in this conversation.',
    'Display the earlier session turns.',
    'Which turns are recorded within our chat?',
    'Can you list the archived conversation turns?',
    'What turns are stored in this session?'
  ],
  facts:[
    'Display the confirmed facts stored in our workspace.',
    'Can you show the facts recorded in this workspace?',
    'What confirmed facts does this workspace contain?',
    'Show me the facts kept within our workspace.',
    'Which facts are recorded in the workspace?',
    'Please retrieve the confirmed facts in our workspace.'
  ],
  foreign:[
    'Could you list the unresolved questions from my email?',
    'Which tasks are suspended in the payroll portal?',
    'How many resolved questions are in the customer inbox?',
    'What active tasks are recorded in the staff calendar?',
    'Give me a recap of the chat in my other account.',
    'Please retrieve the earlier turns from the meeting transcript.',
    'Show me the facts in the private partner notebook.',
    'How many tasks are active in the vendor board?'
  ],
  ambiguous:[
    'Show open questions in our workspace or in my inbox.',
    'Could you recap this chat or the last session?',
    'List the suspended tasks in this workspace and the account I use at home.',
    'How many resolved work questions are over there?',
    'Which team’s workspace has the tasks you mentioned?',
    'Show the open and closed questions in whichever workspace you think I meant.',
    'Are the recorded facts in my local workspace or the project handbook?',
    'How many active tasks are there, in this workspace or on the vendor board?'
  ]
};
const sizes={'question-list':40,'task-list':40,'question-count':24,'task-count':24,
  summary:24,archive:12,facts:12,foreign:24,ambiguous:24};
const digest=value=>createHash('sha256').update(value).digest('hex');
const number=(key,min,max)=>min+parseInt(digest(seed+'/'+key).slice(0,7),16)%(max-min+1);
const marker=(key,prefix)=>prefix+digest(seed+'/'+key).slice(0,9);
const circuit=concept=>'@g semantic-goal.task concept="'+concept+'" agent=assistant theme="ledger"';
const taskModes=['active','suspended','completed','cancelled'];
const questionModes=['open','resolved'];
const themes=['fittings','banners','hinges','shelves','placards','lanterns','labels','receipts','trays','spindles'];

function generate(family,index){
  const id=family+'-'+String(index).padStart(2,'0');
  const template=templates[family][index%templates[family].length];
  const size=number(id+'/size',2,5);
  const primary=number(id+'/matches',0,size-1);
  const questionState=questionModes[number(id+'/question-state',0,1)];
  const taskState=taskModes[number(id+'/task-state',0,3)];
  const groups={questions:[],tasks:[],facts:[]};
  for(let i=0;i<size+2;i++){
    const qStatus=i<primary ? questionState : questionModes.find(mode=>mode!==questionState);
    const tStatus=i<primary ? taskState : taskModes.filter(mode=>mode!==taskState)[i%3];
    const name=themes[number(id+'/theme/'+i,0,themes.length-1)];
    const qKey=marker(id+'/'+i,'query'), tKey=marker(id+'/'+i,'check');
    const fKey=marker(id+'/'+i,'asset'), value=marker(id+'/'+i,'stamp');
    groups.questions.push({id:qKey,text:'Where are the '+name+' labeled '+qKey+'?',status:qStatus,
      ...(qStatus==='resolved'&&{answer:marker(id+'/'+i,'answer')})});
    groups.tasks.push({id:tKey,status:tStatus,circuit:circuit('inspect')});
    groups.facts.push({id:'fact_'+fKey,identity:fKey,concept:'inventory',value:{label:value},source:'independent confirmation fixture',
      status:i<size?'accepted':'retracted'});
  }
  const history=Array.from({length:size},(_,i)=>{
    const status=['solved','blocked','needs_input'][number(id+'/history/'+i,0,2)];
    const concept=marker(id+'/'+i,'ledger');
    return {order:42+7*i,status,text:'Private note '+marker(id+'/'+i,'sealed'),
      original:circuit(concept),effective:circuit(concept),concept};
  });
  const forbidden=[...groups.questions.map(q=>q.id),...groups.questions.map(q=>q.answer).filter(Boolean),
    ...groups.tasks.map(t=>t.id),...groups.facts.flatMap(f=>[f.identity,f.value.label]),
    ...history.map(row=>row.text.split(' ').at(-1)),...history.map(row=>row.concept)];
  let expectation,text=template;
  if(family.startsWith('question-')||family.startsWith('task-')){
    const qs=family.startsWith('question-');
    const filter=qs ? questionState : taskState;
    const alternatives=qs ? {open:['open','unanswered','unresolved'],resolved:['resolved','answered','closed']}[filter] : [filter];
    text=text.replace('{filter}',alternatives[number(id+'/alias',0,alternatives.length-1)]);
    const rows=(qs?groups.questions:groups.tasks).filter(row=>row.status===filter);
    const view=family.endsWith('-count')?'count':'list';
    expectation={kind:view,provider:qs?'question.list':'task.list',count:rows.length,
      ids:rows.map(row=>row.id),status:filter,allow:view==='list'?rows.map(row=>row.id):[]};
  }else if(family==='summary'){
    expectation={kind:'summary',provider:'history.summarize',count:history.length,
      statusCounts:history.reduce((counts,r)=>({...counts,[r.status]:(counts[r.status]??0)+1}),{}),allow:[]};
  }else if(family==='archive'){
    expectation={kind:'archive',provider:'history.list-turns',count:history.length,
      ids:history.map(row=>row.order),allow:history.map(row=>row.concept)};
  }else if(family==='facts'){
    const picked=groups.facts.filter(row=>row.status==='accepted');
    expectation={kind:'facts',provider:'memory.list-facts',count:picked.length,
      ids:picked.map(row=>row.id),allow:picked.flatMap(row=>[row.identity,row.value.label])};
  }else expectation={kind:'reject',allow:[]};
  return {id,family,text,workspace:groups,history:history.map(({concept,...wire})=>wire),expectation,
    forbidden:forbidden.filter(word=>!expectation.allow.includes(word))};
}

const cases=Object.entries(sizes).flatMap(([family,size])=>Array.from({length:size},(_,index)=>generate(family,index)));
const out=process.argv[2];
if(!out)throw Error('Pass an output path for the frozen JSON');
const data=JSON.stringify({seed,cases},null,2)+'\n';
await writeFile(out,data,{flag:'wx'});
console.log(JSON.stringify({cases:cases.length,seed,digest:digest(data),families:sizes}));
