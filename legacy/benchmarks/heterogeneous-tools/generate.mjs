import {writeFileSync} from 'node:fs';
const seed = 108784, cases = [];
let state = seed;
const number = max => ((state = (Math.imul(state,1664525)+1013904223)>>>0)>>>8)%max;
const atom = (prefix,i) => prefix+'_'+i+'_'+number(10000);
const record = value => JSON.stringify(value);
const task = (verb,theme) => '@g semantic-goal.task concept='+record(verb)+' agent=assistant theme='+record(theme);
const add = (family,i,entry) => cases.push({id:family+'-'+String(i).padStart(2,'0'),family,...entry});
const wording=(options,i)=>options[i%options.length];
const n=(key,value)=>({path:key,is:value});
const regex=value=>value.replace(/[.*+?^${}()|[\]\\]/gu,'\\$&');
const numeric=value=>'(?<![0-9.-])'+regex(String(value))+'(?![0-9]|\\.[0-9])';
const time=minute=>String(Math.floor(minute/60)).padStart(2,'0')+':'+String(minute%60).padStart(2,'0');
for(let i=0;i<15;i++){
    const a=11+number(83),b=17+number(82), c=2*a+2*b;
    const odd=i%2===1, missing=i%5===4, relation=i%3, item=atom('record',i);
    const op=odd?'subtract':'add';
    const exact=odd?a-b:a+b;
    add('arithmetic',i,{english:odd?wording([`What is ${a} minus ${b}?`,`Subtract ${b} from ${a}.`,`Calculate ${a} less ${b}.`],i):
        wording([`What is ${a} plus ${b}?`,`Add ${a} and ${b}.`,`Compute the sum of ${a} and ${b}.`],i),
        intent:'answer.exact-rational-value',input:{expression:{op,args:[{value:a},{value:b}]}},
        visible:[numeric(exact)],fields:[n('exact',String(exact))]});
    add('statistics',i,{english:wording([`Calculate the average of ${a}, ${b}, and ${c}.`,`What is the mean of ${a}, ${b}, and ${c}?`,`Find the average of ${c}, ${a}, and ${b}.`],i),
        intent:'answer.descriptive-statistics',input:{values:[a,b,c]},visible:[numeric(Math.round((a+b+c)/3*1e6)/1e6)],
        fields:[{path:'mean',approx:(a+b+c)/3}]});
    const questionText='Which '+wording(['map','lever','pump','sensor','notebook'],i)+' is stamped '+item+'?';
    const questions=[{id:item,text:questionText,status:odd?'resolved':'open',...(odd?{answer:'north'}:{})},
        {id:'other_'+item,text:'Which cable was discarded?',status:odd?'open':'resolved',...(!odd?{answer:'south'}:{})}];
    const status=odd?'resolved':'open';
    add('questions',i,{english:wording([`Show only the ${status} questions in this workspace.`,`Which workspace questions are ${status}?`,`List our ${status} questions.`],i),
        workspace:{questions},intent:'answer.workspace-questions',input:{status},visible:[item],forbidden:['discarded'],
        fields:[n('total',1),n('rows.0.id',item)]});
    const taskId=atom('inspection',i);
    const tasks=[{id:taskId,status:odd?'suspended':'active',circuit:task('inspect',item),expected:['approval','inspection'],supported:['approval']}];
    add('tasks',i,{english:wording(['List the workspace tasks.','Show the tasks in our current workspace.','What tasks are in this workspace?'],i),
        workspace:{tasks},intent:'answer.workspace-tasks',input:{},visible:[taskId],fields:[n('total',1),n('rows.0.id',taskId)]});
    const history=Array.from({length:1+i%4},(_,j)=>({order:j+1,status:j%2?'blocked':'solved',text:'Review '+item+' part '+j,
        original:task('inspect',item),effective:task('inspect',item)}));
    add('history-summary',i,{english:wording(['Summarize this conversation.','Give me a recap of the conversation history.','Summarize the history of our conversation.'],i),
        history,intent:'answer.conversation-status-summary',input:{limit:1000},visible:[numeric(history.length),'solved'],
        fields:[n('turns',history.length),n('statusCounts.solved',Math.ceil(history.length/2))]});
    add('task-suspend',i,{english:wording([`Suspend the workspace task ${taskId}.`,`Put the task ${taskId} on hold.`,`Pause ${taskId} in this workspace.`],i),
        workspace:{tasks:[{...tasks[0],status:'active'}]},intent:'task.suspend',input:{taskId:missing?'absent_'+taskId:taskId,reason:'The user requested a hold.',expectedRevision:i%5===3?2:0},
        // Missing and wrong-revision controls use matching English input where representable.
        ...(missing&&{english:`Suspend the workspace task absent_${taskId}.`}),
        ...(i%5===3&&{english:null}),expectedStatus:missing||i%5===3?'tool_stopped':'solved',
        visible:missing?['not exist|not find|unknown|which task']:i%5===3?['revision']:['suspend|on hold'],state:missing||i%5===3?'unchanged':'suspend'});
    add('history-status',i,{history,intent:'history.get-task-status',input:{turn:missing?history.length+1:(odd?history.length:1)},
        expectedStatus:missing?'tool_stopped':'solved',visible:missing?['not in the conversation']:[odd?history.at(-1).status:'solved'],
        fields:missing?[]:[n('status',odd?history.at(-1).status:'solved')]});
    add('task-progress',i,{workspace:{tasks},intent:'task.progress',input:{taskId:missing?'absent_'+taskId:taskId},
        expectedStatus:missing?'tool_stopped':'solved',visible:missing?['does not exist']:['1 of 2'],
        fields:missing?[]:[n('supportedCount',1),n('total',2)]});
    const from='/docs/'+item+'.txt', to='/docs/'+item+'-copy.txt',text='Cargo seal '+item+' recorded.\n';
    const fixture='@d0 simulation.directory path="/"\n@d1 simulation.directory path="/docs"\n' +
        (missing?'':'@f simulation.file path='+record(from)+' text='+record(text)+' version=1\n');
    const context='@d0 semantic-goal.info concept="directory" location="/"\n@d1 semantic-goal.info concept="directory" location="/docs"\n';
    add('file-read',i,{mvp:'fs',stateText:fixture,context,request:task('read',from),state:'unchanged',fact:'content',factFields:{theme:from,property:text},
        ...(missing?{expectedStatus:'blocked',visible:['missing|not found|does not exist']}:{visible:[regex(text.trim())]})});
    add('file-copy',i,{mvp:'fs',stateText:fixture,context,request:task('copy',from)+' destination='+record(to),state:missing?'unchanged':'copy',target:to,payload:text,
        fact:'content',factFields:{theme:to,property:text},visible:missing?['missing|not found|does not exist']:['copy|copied'],
        ...(missing?{expectedStatus:'blocked'}:{})});
    const workspace=atom('workspace',i), account=atom('account',i);
    const initial=relation===1?'active':'draft', plan=relation===2?'basic':'pro', version=1+number(4);
    add('activation',i,{mvp:'activation',stateText:'@w workspace.resource name='+record(workspace)+' status='+record(initial)+' version='+version+' owner='+record(account)+'\n@a workspace.account name='+record(account)+' plan='+record(plan)+' version=1\n',
        context:initial==='active'?'@known semantic-goal.info concept="workspace" property="active" quantity='+version+' theme='+record(workspace)+' possessor='+record(account)+'\n':'',
        request:task('activate',workspace),state:relation===0?'activate':'unchanged',target:workspace,
        visible:relation===2?['blocked|not eligible|could not|no plan']:['activate|active'],
        ...(relation===2?{expectedStatus:'blocked'}:{})});
    const base=360+number(220), duration=relation===0?30:relation===1?60:100;
    const windows=[{begin:base+80,finish:base+120},{begin:base+10,finish:base+67},{begin:base,finish:base+38}];
    const nofit=relation===2;
    add('availability',i,{mvp:'availability',windows,duration,expectedStatus:nofit?'tool_stopped':'solved',state:'unchanged',
        visible:nofit?['no (?:continuous |fitting )?(?:slot|window|availability)']:[time(base),time(base+duration)],
        fact:nofit?'availability-problem':'availability-answer',
        factFields:nofit?{reason:'no-fitting-slot'}:{begin:base,finish:base+duration}});
}
writeFileSync(new URL('./cases.json',import.meta.url),JSON.stringify({seed,cases},null,2)+'\n');
