// Measure the visible workbench on one page and one continuous chat session.
// A browser-level CDP connection observes page and dedicated-worker requests.
import assert from 'node:assert/strict';
import {spawn} from 'node:child_process';
import {mkdtemp,readFile,rm,writeFile} from 'node:fs/promises';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
import {setTimeout as delay} from 'node:timers/promises';

const endpoint=process.argv[2]??'https://ml-circuits-research.github.io/nlu-demo/';
const output=process.argv[3]??'/tmp/nlu-live-latency.json';
const directory=await mkdtemp(join(tmpdir(),'nlu-latency-'));
const browser=spawn(process.env.CHROMIUM??'chromium',[
    '--headless','--disable-gpu','--no-sandbox','--no-first-run','--no-default-browser-check',
    '--disable-background-networking','--disable-component-update','--disable-quic',
    '--remote-debugging-port=0','--user-data-dir='+directory,'about:blank',
],{stdio:'ignore'});
let ws;
try {
    let port;
    for(let i=0;i<150&&!port;i++){
        try{port=(await readFile(join(directory,'DevToolsActivePort'),'utf8')).split('\n')[0];}catch{}
        if(!port)await delay(100);
    }
    assert.ok(port,'Chromium debugging port');
    const version=await (await fetch('http://127.0.0.1:'+port+'/json/version')).json();
    ws=new WebSocket(version.webSocketDebuggerUrl);
    await new Promise((resolve,reject)=>{ws.addEventListener('open',resolve,{once:true});ws.addEventListener('error',reject,{once:true});});

    let id=0, phase='page', page;
    const pending=new Map(),requests=new Map(),targets=[],targetKind=new Map(),captureErrors=[];
    const send=(method,params={},sessionId)=>new Promise((resolve,reject)=>{
        const call=++id;
        const timeout=setTimeout(()=>{pending.delete(call);reject(Error('CDP timed out: '+method));},65_000);
        pending.set(call,{resolve,reject,timeout});
        ws.send(JSON.stringify({id:call,method,params,...(sessionId&&{sessionId})}));
    });
    ws.addEventListener('message',event=>{
        const msg=JSON.parse(event.data);
        if(msg.id!==undefined){
            const job=pending.get(msg.id);
            if(job){
                pending.delete(msg.id);
                clearTimeout(job.timeout);
                if(msg.error)job.reject(Error(JSON.stringify(msg.error)));
                else job.resolve(msg.result);
            }
            return;
        }
        const {method,params,sessionId}=msg;
        if(method==='Target.attachedToTarget'){
            const {targetInfo,sessionId:child}=params;
            targetKind.set(child,targetInfo.type);
            targets.push({phase,type:targetInfo.type,url:targetInfo.url,targetId:targetInfo.targetId});
            if(targetInfo.type==='worker'){
                void send('Network.enable',{},child).then(()=>send('Runtime.runIfWaitingForDebugger',{},child))
                    .catch(error=>captureErrors.push(error.message));
            }
        }
        if(method==='Target.detachedFromTarget')targets.push({phase,detached:params.targetId,type:targetKind.get(params.sessionId)});
        const key=sessionId+':'+params?.requestId;
        if(method==='Network.requestWillBeSent'){
            requests.set(key,{phase,url:params.request.url,target:targetKind.get(sessionId)??'page',
                requestAt:params.timestamp,method:params.request.method,type:params.type});
        }
        const recorded=requests.get(key);
        if(!recorded)return;
        if(method==='Network.responseReceived'){
            const r=params.response;
            Object.assign(recorded,{status:r.status,cache:recorded.cache||r.fromDiskCache||r.fromServiceWorker||false,
                responseMs:Math.round((params.timestamp-recorded.requestAt)*1000),
                contentLength:Number(Object.entries(r.headers).find(([key])=>key.toLowerCase()==='content-length')?.[1])||null});
        }
        if(method==='Network.requestServedFromCache')recorded.cache=true;
        if(method==='Network.loadingFinished')Object.assign(recorded,{bytes:params.encodedDataLength,ms:Math.round((params.timestamp-recorded.requestAt)*1000)});
        if(method==='Network.loadingFailed')recorded.error=params.errorText;
    });

    // The worker target must pause on attachment so its large asset fetches
    // cannot race Network.enable.
    const {targetInfos}=await send('Target.getTargets');
    const target=targetInfos.find(other=>other.type==='page');
    ({sessionId:page}=await send('Target.attachToTarget',{targetId:target.targetId,flatten:true}));
    await send('Network.enable',{},page);
    await send('Page.enable',{},page);
    await send('Runtime.enable',{},page);
    await send('Target.setAutoAttach',{autoAttach:true,waitForDebuggerOnStart:true,flatten:true,
        filter:[{type:'worker'}]},page);
    await send('Page.addScriptToEvaluateOnNewDocument',{source:`
    (() => {
      const audit=window.__latencyAudit={workers:[],events:[],submits:[],boot:performance.now()};
      const OriginalWorker=window.Worker;
      window.Worker=new Proxy(OriginalWorker,{construct(target,args){
        const worker=Reflect.construct(target,args);
        audit.workers.push({url:String(args[0]),time:performance.now(),type:args[1]?.type});
        worker.addEventListener('message',({data})=>{
          audit.events.push({id:data.id,time:performance.now(),status:data.status,stage:data.stage,
              summary:data.summary,final:typeof data.answer==='string',failed:Boolean(data.failed)});
        });
        return worker;
      }});
    })();
    `},page);
    const navigation=send('Page.navigate',{url:endpoint},page).catch(error=>captureErrors.push(error.message));

    async function evaluate(expression){
        const value=await send('Runtime.evaluate',{expression,returnByValue:true},page);
        if(value.exceptionDetails)throw Error(JSON.stringify(value.exceptionDetails));
        return value.result.value;
    }
    async function until(expression,limit=90_000){
        const deadline=Date.now()+limit;
        while(Date.now()<deadline){
            try {const value=await evaluate(expression); if(value)return value;} catch (error){if(!String(error).includes('context'))throw error;}
            await delay(100);
        }
        throw Error('Timed out waiting for '+expression);
    }
    await until('document.readyState === "complete" && Boolean(document.querySelector("#send"))');
    await navigation;
    const pageMs=await evaluate('performance.now()');
    const spellingMode=process.argv[4];
    if (spellingMode) {
        assert.ok(['symbolic','browser','off'].includes(spellingMode));
        await evaluate('document.querySelector("#spell").value='+JSON.stringify(spellingMode)+'; document.querySelector("#spell").dispatchEvent(new Event("change"))');
    }
    const turns=[
      ['arithmetic-first','What is 12 plus 37?'],
      ['arithmetic-warm','What is 28 plus 16?'],
      ['encyclopedia-first','Who painted The Night Watch?'],
      ['encyclopedia-second','Who painted Starry Night?'],
      ['followup','When was it made?'],
    ];
    const measured=[];
    for(const [index,[name,text]] of turns.entries()){
        phase=name;
        const {time:start,startupStatus}=await evaluate(`(() => {
            const input=document.querySelector('#message');
            input.value=${JSON.stringify(text)};
            const time=performance.now();
            window.__latencyAudit.submits.push({time,id:${index+1}});
            document.querySelector('#composer').requestSubmit();
            return {time,startupStatus:document.querySelector('#status').textContent};
        })()`);
        const result=await until(`(() => {
            const events=window.__latencyAudit.events.filter(event=>event.id===${index+1});
            const latest=Array.from(document.querySelectorAll('.msg.agent')).at(-1);
            const final=events.find(event=>event.final);
            return final && latest && !document.querySelector('#send').disabled
              && {events,answer:latest.querySelector('p')?.textContent,citations:latest.querySelectorAll('details').length};
        })()`);
        const distinct=result.events.filter(event=>event.status||event.stage!==undefined||event.final)
            .map(({time,...event})=>({...event,ms:Math.round(time-start)}));
        measured.push({name,text,startupStatus,ms:distinct.at(-1).ms,answer:result.answer,citations:result.citations,events:distinct});
        console.error(name,distinct.at(-1).ms,result.answer.slice(0,120));
    }
    await delay(250);
    const pageState=await evaluate('({location:location.href, reader:document.querySelector("#reader").value, spell:document.querySelector("#spell").value, nativeSpelling:document.querySelector("#message").spellcheck, workers:window.__latencyAudit.workers, navigation:performance.getEntriesByType("navigation").length})');
    const relevant=[...requests.values()].filter(r=>r.url.startsWith(new URL(endpoint).origin));
    await writeFile(output,JSON.stringify({version:version.Browser,endpoint,pageMs:Math.round(pageMs),pageState,targets,captureErrors,
        turns:measured,requests:relevant},null,2)+'\n');
} finally {
    ws?.close();
    browser.kill();
    await new Promise(resolve=>browser.exitCode!==null||browser.signalCode!==null ? resolve() : browser.once('exit',resolve));
    await rm(directory,{recursive:true,force:true,maxRetries:5,retryDelay:150});
}
